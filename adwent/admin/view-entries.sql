-- Uruchamia właściciel przez SQL Editor. Nie udostępniaj uczestnikom.
select day,count(*) as liczba_zgloszen
from public.familock_adwent_entries group by day order by day;
-- Dane kontaktowe:
select day,email,created_at,privacy_version
from public.familock_adwent_entries order by day,created_at;
