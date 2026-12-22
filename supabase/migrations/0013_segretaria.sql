-- Segretaria virtuale: le richieste di chi chiama. Chi chiama non ha un account e il suo numero non è verificato,
-- quindi stanno qui e non in accounts / house_views. Il venditore le vede in "Chi è interessato alla tua casa".
create table if not exists public.phone_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties (id) on delete cascade,
  -- La conversazione su ElevenLabs: se la segretaria manda due volte la stessa richiesta, si aggiorna la riga.
  conversation_id text not null,
  name text not null,
  phone text not null,
  budget text,
  mutuo text,
  tempi text,
  availability text,
  questions text,
  offer text,
  seller_status text not null default 'nuovo'
    check (seller_status in ('nuovo', 'contattato', 'visita_fissata', 'visita_fatta', 'interessato', 'non_interessato')),
  seller_rating smallint check (seller_rating between 1 and 5),
  seller_feedback text,
  seller_updated_at timestamptz,
  unique (conversation_id, property_id)
);
create index if not exists phone_requests_property_idx on public.phone_requests (property_id, created_at desc);

-- Solo il server del sito legge e scrive (service role).
alter table public.phone_requests enable row level security;
revoke all on table public.phone_requests from anon, authenticated;
grant select, insert, update, delete on table public.phone_requests to service_role;
