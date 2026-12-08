-- Letture di annunci e documenti con l'AI, prima della verifica del cellulare.
-- Serve solo a limitare quante letture fa ogni connessione al giorno: niente documenti, niente IP in chiaro.
create table if not exists public.extractions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  ip_hash text not null,
  kind text not null check (kind in ('link', 'documenti')),
  ok boolean not null default false
);

create index if not exists extractions_ip_created_idx on public.extractions (ip_hash, created_at desc);

alter table public.extractions enable row level security;
revoke all on table public.extractions from anon, authenticated;
grant select, insert on table public.extractions to service_role;
grant usage on sequence public.extractions_id_seq to service_role;
