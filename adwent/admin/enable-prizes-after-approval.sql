-- URUCHOM WYŁĄCZNIE po ustaleniu regulaminu i zgodności zasad nagradzania.
-- Po aktywacji w bazie ustaw prizeEntriesEnabled: true i termsUrl w js/config.js.
create policy "adwent_prize_insert_2026" on public.familock_adwent_entries
  for insert to anon, authenticated
  with check (
    day in (2,6,15)
    and (now() at time zone 'Europe/Warsaw')::date
      between make_date(2026,12,day::int) and date '2026-12-24'
  );
