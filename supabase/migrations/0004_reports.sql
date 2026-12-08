-- Report di valutazione scritti con l'AI.
-- Le foto non vengono salvate: servono solo per scrivere il report.
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  phone text not null,
  input jsonb not null,
  comparables text,
  report jsonb,
  photo_count integer not null default 0,
  status text not null default 'started' check (status in ('started', 'searched', 'done', 'failed'))
);

create index if not exists reports_phone_created_idx on public.reports (phone, created_at desc);

-- Nessun accesso pubblico: solo il server del sito legge e scrive.
alter table public.reports enable row level security;
revoke all on table public.reports from anon, authenticated;
grant select, insert, update on table public.reports to service_role;
