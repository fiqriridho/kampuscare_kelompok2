drop policy if exists "facility reports select admin"
  on public.facility_reports;
create policy "facility reports select admin"
  on public.facility_reports
  for select
  to authenticated
  using (
    exists (
      select 1
      from auth.users u
      where u.id = auth.uid()
        and coalesce(u.raw_app_meta_data ->> 'role', 'mahasiswa') = 'admin'
    )
  );

drop policy if exists "facility reports update admin"
  on public.facility_reports;
create policy "facility reports update admin"
  on public.facility_reports
  for update
  to authenticated
  using (
    exists (
      select 1
      from auth.users u
      where u.id = auth.uid()
        and coalesce(u.raw_app_meta_data ->> 'role', 'mahasiswa') = 'admin'
    )
  )
  with check (
    exists (
      select 1
      from auth.users u
      where u.id = auth.uid()
        and coalesce(u.raw_app_meta_data ->> 'role', 'mahasiswa') = 'admin'
    )
  );

drop policy if exists "report status history select admin"
  on public.report_status_history;
create policy "report status history select admin"
  on public.report_status_history
  for select
  to authenticated
  using (
    exists (
      select 1
      from auth.users u
      where u.id = auth.uid()
        and coalesce(u.raw_app_meta_data ->> 'role', 'mahasiswa') = 'admin'
    )
  );
