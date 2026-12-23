-- Pulizia automatica: le richieste si cancellano 12 mesi dopo l'ultimo contatto, come dice l'informativa privacy.
-- Per vedere cosa verrebbe cancellato, senza cancellare niente: select * from public.richieste_scadute();

-- L'elenco di quello che è scaduto. Solo lettura.
-- Restano: chi ha una casa con un pacchetto (cliente) e chi ha dato il consenso agli aggiornamenti (fino alla revoca).
create or replace function public.richieste_scadute()
returns table (tabella text, id uuid, ultimo_contatto timestamptz)
language sql
stable
set search_path = ''
as $$
  -- Richieste dai moduli del sito. Nel CRM un contatto è l'account, oppure la richiesta stessa se non c'è un account.
  -- Contano come contatto: ogni sua richiesta, l'ultimo accesso, la chat, le note, lo stato e il richiamo fissato.
  select 'leads', l.id, u.quando
  from public.leads l
  cross join lateral (
    select greatest(
      l.created_at,
      (select max(x.created_at) from public.leads x where x.account_id = l.account_id),
      (select a.last_login_at from public.accounts a where a.id = l.account_id),
      (select max(m.created_at) from public.chat_messages m where m.account_id = l.account_id),
      (select max(n.created_at) from public.crm_notes n where n.contact = coalesce(l.account_id, l.id)),
      (select greatest(c.updated_at, c.recall_at) from public.crm_contacts c where c.contact = coalesce(l.account_id, l.id))
    ) as quando
  ) u
  where not l.marketing_consent
    and not exists (select 1 from public.properties p where p.account_id = l.account_id and p.package is not null)
    and u.quando < now() - interval '12 months'
  union all
  -- Telefonate alla segretaria virtuale.
  select 'phone_requests', r.id, greatest(r.created_at, r.seller_updated_at)
  from public.phone_requests r
  where greatest(r.created_at, r.seller_updated_at) < now() - interval '12 months'
  union all
  -- Case viste e visite chieste dall'app.
  select 'house_views', v.id, greatest(v.viewed_at, v.visit_requested_at, v.seller_updated_at)
  from public.house_views v
  where greatest(v.viewed_at, v.visit_requested_at, v.seller_updated_at) < now() - interval '12 months'
$$;

-- Cancella quello che è nell'elenco. Con una richiesta senza account se ne vanno anche il suo stato e le sue note nel CRM.
create or replace function public.pulisci_richieste()
returns table (tabella text, cancellate bigint)
language plpgsql
set search_path = ''
as $$
declare
  via uuid[];
begin
  select coalesce(array_agg(s.id), '{}') into via from public.richieste_scadute() s where s.tabella = 'leads';
  delete from public.crm_notes n where n.contact = any (via);
  delete from public.crm_contacts c where c.contact = any (via);
  delete from public.leads l where l.id = any (via);
  tabella := 'leads'; get diagnostics cancellate = row_count; return next;

  delete from public.phone_requests r using public.richieste_scadute() s where s.tabella = 'phone_requests' and s.id = r.id;
  tabella := 'phone_requests'; get diagnostics cancellate = row_count; return next;

  delete from public.house_views v using public.richieste_scadute() s where s.tabella = 'house_views' and s.id = v.id;
  tabella := 'house_views'; get diagnostics cancellate = row_count; return next;
end;
$$;

-- Nessuno le chiama dal sito: le usa solo il database.
revoke all on function public.richieste_scadute() from public, anon, authenticated, service_role;
revoke all on function public.pulisci_richieste() from public, anon, authenticated, service_role;

-- Ogni notte alle 3:17 (ora UTC). Per fermarla: select cron.unschedule('pulizia-richieste');
create extension if not exists pg_cron;
select cron.schedule('pulizia-richieste', '17 3 * * *', 'select * from public.pulisci_richieste()');
