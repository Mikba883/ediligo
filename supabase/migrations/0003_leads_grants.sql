-- Permessi espliciti sulla tabella dei contatti.
-- Il progetto Supabase è creato senza "Grant API access to new tables automatically":
-- nessun ruolo ha accesso alla tabella finché non lo diamo noi.
-- Solo il server (service role) scrive i contatti; i visitatori (anon) e gli utenti loggati non leggono e non scrivono nulla.
revoke all on table public.leads from anon, authenticated;
grant insert, select on table public.leads to service_role;
