-- Mahika Jewellery - Supabase privileges
--
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> Run.
-- Safe to re-run (grants are idempotent).
--
-- Why this is needed: schema.sql created the 18 tables inside a DO block and
-- enabled RLS on them, but the tables were created without table privileges for
-- `service_role`. Postgres therefore rejects every read and write from the
-- server with `42501 permission denied`, even though service_role bypasses RLS.
--
-- `anon` and `authenticated` are deliberately granted NOTHING. RLS alone would
-- already deny them, but withholding the grant means they cannot even see the
-- tables - defense in depth. The browser uses Supabase only to sign in.

-- The server role needs to reach the schema and everything already in it.
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- ...and anything created in this schema later.
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant all on sequences to service_role;

-- Make sure the anon/authenticated roles really do hold nothing, in case an
-- earlier run or a Supabase default handed them access.
revoke all privileges on all tables in schema public from anon, authenticated;

-- Tell PostgREST to pick up the new privileges immediately rather than waiting
-- for its next cache refresh.
notify pgrst, 'reload schema';
