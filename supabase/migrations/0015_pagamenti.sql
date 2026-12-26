-- Pagamenti: i 300 € anticipati da chi vende ("anticipo") e, più avanti, i 500 € di chi compra ("quota").
-- La riga resta anche se la casa o l'account vengono cancellati: serve per la contabilità e per i rimborsi.
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  property_id uuid references public.properties (id) on delete set null,
  account_id uuid references public.accounts (id) on delete set null,
  kind text not null check (kind in ('anticipo', 'quota')),
  method text not null check (method in ('stripe', 'bonifico')),
  amount_cents integer not null check (amount_cents > 0),
  status text not null default 'in_attesa'
    check (status in ('in_attesa', 'pagato', 'scaduto', 'annullato', 'rimborsato')),
  -- false = modalità di prova di Stripe, nessun soldo vero.
  live boolean not null default false,
  stripe_session_id text unique,
  stripe_payment_intent text unique,
  paid_at timestamptz,
  refunded_at timestamptz,
  -- Chi dell'admin ha segnato il bonifico.
  recorded_by text
);

-- Un solo pagamento aperto per casa: due tocchi sul bottone non aprono due pagamenti.
create unique index if not exists payments_one_open_idx
  on public.payments (property_id, kind, live) where status = 'in_attesa';
create index if not exists payments_property_idx on public.payments (property_id, created_at desc);
create index if not exists payments_account_idx on public.payments (account_id);

-- Solo il server del sito legge e scrive (service role).
alter table public.payments enable row level security;
revoke all on table public.payments from anon, authenticated;
grant select, insert, update, delete on table public.payments to service_role;
