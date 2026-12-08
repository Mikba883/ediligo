-- Pacchetto scelto per ogni casa. Per ora si attiva al click su "Sblocca" a prezzo intero;
-- il pagamento (Stripe) arriva dopo: paid_at resta vuoto finché non è incassato.
alter table public.properties add column if not exists package text check (package in ('base', 'completo'));
alter table public.properties add column if not exists package_at timestamptz;
alter table public.properties add column if not exists package_price integer;
alter table public.properties add column if not exists paid_at timestamptz;
