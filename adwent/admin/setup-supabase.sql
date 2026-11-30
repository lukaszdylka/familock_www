-- Familock Adwent 2026. Osobna tabela, bez zmian istniejących obiektów.
begin;
create table public.familock_adwent_entries (
  id uuid primary key default gen_random_uuid(),
  day smallint not null check (day in (2,6,15,24)),
  email text not null check (
    email=lower(btrim(email)) and char_length(email) between 3 and 254
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ),
  answer text,
  consent boolean not null check (consent=true),
  privacy_version text not null check (privacy_version='adwent-2026-v1'),
  created_at timestamptz not null default now(),
  constraint familock_adwent_answer_check check (
    (day=24 and answer is not null and answer='ZEFLIK') or
    (day in (2,6,15) and answer is null)
  ),
  constraint familock_adwent_unique_entry unique (day,email)
);
alter table public.familock_adwent_entries enable row level security;
revoke all on table public.familock_adwent_entries from public, anon, authenticated;
grant insert (day,email,answer,consent,privacy_version) on table public.familock_adwent_entries to anon, authenticated;
grant select,insert,update,delete on table public.familock_adwent_entries to service_role;
create policy "adwent_final_insert_2026" on public.familock_adwent_entries
  for insert to anon, authenticated
  with check (
    day=24 and (now() at time zone 'Europe/Warsaw')::date
      between date '2026-12-24' and date '2026-12-31'
  );
-- Brak polityk SELECT, UPDATE, DELETE dla użytkowników publicznych.
commit;
