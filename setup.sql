-- Visitor / sign-up log table used by index.html
create table if not exists jakdf_events (
  id bigint generated always as identity primary key,
  type text, username text, t bigint, lang text
);
alter table jakdf_events enable row level security;
create policy "anyone can log" on jakdf_events for insert to anon with check (true);
-- reading is NOT public: view it in the Supabase dashboard (or via a service-role function)
