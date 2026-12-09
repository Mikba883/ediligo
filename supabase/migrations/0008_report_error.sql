-- Motivo tecnico dell'errore quando un report non riesce (solo per il debug, non si mostra all'utente).
alter table public.reports add column if not exists error text;
