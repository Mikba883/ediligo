-- Account dei venditori: il cellulare verificato è la chiave (niente password).
-- Ogni account ha una o più case, con i dati e le valutazioni salvati, per riprendere un altro giorno.
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  phone text not null unique,
  name text,
  last_login_at timestamptz not null default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  address text,
  mode text,
  house jsonb not null,
  valuation jsonb
);
create index if not exists properties_account_idx on public.properties (account_id, created_at desc);

alter table public.reports add column if not exists property_id uuid references public.properties (id) on delete set null;
alter table public.leads add column if not exists account_id uuid references public.accounts (id) on delete set null;

-- Solo il server del sito legge e scrive (service role).
alter table public.accounts enable row level security;
alter table public.properties enable row level security;
revoke all on table public.accounts from anon, authenticated;
revoke all on table public.properties from anon, authenticated;
grant select, insert, update, delete on table public.accounts to service_role;
grant select, insert, update, delete on table public.properties to service_role;
