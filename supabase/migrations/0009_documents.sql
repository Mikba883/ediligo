-- Documenti della casa caricati dal venditore (piano Essenziale o Assistito) e verificati con l'AI.
-- I file stanno nel bucket privato "documenti" di Supabase Storage; qui ci sono i dati e l'esito della verifica.
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  account_id uuid not null references public.accounts (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  kind text not null,
  path text not null,
  filename text not null,
  mime text not null,
  size integer not null,
  -- caricamento | verifica | ok | attenzione | illeggibile | errore | caricato
  status text not null default 'caricamento',
  "check" jsonb,
  error text
);
create index if not exists documents_property_idx on public.documents (property_id, kind, created_at desc);

-- Solo il server del sito legge e scrive (service role).
alter table public.documents enable row level security;
revoke all on table public.documents from anon, authenticated;
grant select, insert, update, delete on table public.documents to service_role;

-- Bucket privato: niente accesso pubblico, file fino a 10 MB, solo PDF e foto.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documenti', 'documenti', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
