drop policy if exists "facility reports select admin"
  on public.facility_reports;
create policy "facility reports select admin"
  on public.facility_reports
  for select
  to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'mahasiswa') = 'admin'
  );

drop policy if exists "facility reports update admin"
  on public.facility_reports;
create policy "facility reports update admin"
  on public.facility_reports
  for update
  to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'mahasiswa') = 'admin'
  )
  with check (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'mahasiswa') = 'admin'
  );

drop policy if exists "report status history select admin"
  on public.report_status_history;
create policy "report status history select admin"
  on public.report_status_history
  for select
  to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'mahasiswa') = 'admin'
  );

drop policy if exists "report attachments read admin"
  on storage.objects;
create policy "report attachments read admin"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'report-attachments'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'mahasiswa') = 'admin'
  );
