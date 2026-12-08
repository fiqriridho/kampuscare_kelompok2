alter table public.facility_reports
  add column if not exists building text,
  add column if not exists room text,
  add column if not exists damage_type text,
  add column if not exists severity text,
  add column if not exists photo_urls text[] not null default '{}',
  add column if not exists document_url text,
  add column if not exists document_name text,
  add column if not exists document_size integer;

alter table public.facility_reports enable row level security;

drop policy if exists "facility reports select authenticated"
  on public.facility_reports;
create policy "facility reports select authenticated"
  on public.facility_reports
  for select
  to authenticated
  using (true);

drop policy if exists "facility reports insert own"
  on public.facility_reports;
create policy "facility reports insert own"
  on public.facility_reports
  for insert
  to authenticated
  with check (auth.uid() = user_id);

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'report-attachments',
  'report-attachments',
  false,
  10485760,
  array[
    'image/jpeg',
    'image/png',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "report attachments insert own folder"
  on storage.objects;
create policy "report attachments insert own folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'report-attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "report attachments read own folder"
  on storage.objects;
create policy "report attachments read own folder"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'report-attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "report attachments delete own folder"
  on storage.objects;
create policy "report attachments delete own folder"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'report-attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
