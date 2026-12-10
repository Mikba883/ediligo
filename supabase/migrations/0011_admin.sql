-- Area admin: CRM dei contatti e chat dell'area riservata salvata sul server.

-- Stato del contatto nel CRM. "contact" è l'id dell'account, oppure l'id del lead se non ha un account.
-- tag: da_lavorare | da_ricontattare | win | lost (chi è Premium risulta sempre win).
create table if not exists public.crm_contacts (
  contact uuid primary key,
  tag text not null default 'da_lavorare' check (tag in ('da_lavorare', 'da_ricontattare', 'win', 'lost')),
  recall_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Note interne: le vede solo l'admin.
create table if not exists public.crm_notes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  contact uuid not null,
  text text not null,
  author text
);
create index if not exists crm_notes_contact_idx on public.crm_notes (contact, created_at desc);

-- Chat dell'area riservata: cliente, assistente, operatore e messaggi di sistema.
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  account_id uuid not null references public.accounts (id) on delete cascade,
  property_id uuid references public.properties (id) on delete set null,
  role text not null check (role in ('user', 'bot', 'operator', 'system')),
  text text not null
);
create index if not exists chat_messages_account_idx on public.chat_messages (account_id, created_at);

-- Solo il server del sito legge e scrive (service role).
alter table public.crm_contacts enable row level security;
alter table public.crm_notes enable row level security;
alter table public.chat_messages enable row level security;
revoke all on table public.crm_contacts from anon, authenticated;
revoke all on table public.crm_notes from anon, authenticated;
revoke all on table public.chat_messages from anon, authenticated;
grant select, insert, update, delete on table public.crm_contacts to service_role;
grant select, insert, update, delete on table public.crm_notes to service_role;
grant select, insert, update, delete on table public.chat_messages to service_role;
