-- Koordinat GPS opsional dari form laporan kerusakan.
alter table public.facility_reports
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'facility_reports_coordinates_check'
      and conrelid = 'public.facility_reports'::regclass
  ) then
    alter table public.facility_reports
      add constraint facility_reports_coordinates_check
      check (
        (latitude is null and longitude is null)
        or (latitude between -90 and 90 and longitude between -180 and 180)
      );
  end if;
end
$$;
