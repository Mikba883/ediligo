-- Fase 2: chi compra. Profilo di chi cerca casa, case viste con il codice e richieste di visita.

-- Profilo di chi compra: una riga per account (lo stesso account può anche vendere).
create table if not exists public.buyer_profiles (
  account_id uuid primary key references public.accounts (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  email text,
  budget text,
  mutuo text,
  tempi text,
  zona text,
  note text
);

-- Le case che chi compra ha aperto con il codice. Se chiede la visita, il venditore lo vede tra i visitatori
-- e scrive stato, voto e note (solo lui le vede).
create table if not exists public.house_views (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.accounts (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  views integer not null default 1,
  visit_requested_at timestamptz,
  visit_message text,
  seller_status text not null default 'nuovo'
    check (seller_status in ('nuovo', 'contattato', 'visita_fissata', 'visita_fatta', 'interessato', 'non_interessato')),
  seller_rating smallint check (seller_rating between 1 and 5),
  seller_feedback text,
  seller_updated_at timestamptz,
  unique (buyer_id, property_id)
);
create index if not exists house_views_property_idx on public.house_views (property_id, visit_requested_at desc);
create index if not exists house_views_buyer_idx on public.house_views (buyer_id, viewed_at desc);

-- Il codice dell'annuncio sta in properties.house->>'codice': un indice per trovarlo subito.
create index if not exists properties_codice_idx on public.properties ((house ->> 'codice'));

-- Solo il server del sito legge e scrive (service role).
alter table public.buyer_profiles enable row level security;
alter table public.house_views enable row level security;
revoke all on table public.buyer_profiles from anon, authenticated;
revoke all on table public.house_views from anon, authenticated;
grant select, insert, update, delete on table public.buyer_profiles to service_role;
grant select, insert, update, delete on table public.house_views to service_role;
