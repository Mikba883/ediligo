-- Home B: richieste di consulenza gratuita. Le risposte al questionario si salvano anche nel contatto.
-- Senza questa migrazione il contatto si salva lo stesso, senza le risposte (che restano nella casa).
alter table public.leads add column if not exists survey jsonb;
