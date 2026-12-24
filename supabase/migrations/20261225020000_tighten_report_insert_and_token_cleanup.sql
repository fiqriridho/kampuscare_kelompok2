-- Laporan baru wajib berstatus awal; hanya admin yang boleh mengubah status
-- (lihat policy "facility reports update admin").
drop policy if exists "facility reports insert own"
  on public.facility_reports;
create policy "facility reports insert own"
  on public.facility_reports
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'dikirim'
    and status_note is null
  );

-- Pembersihan token tidak valid hanya untuk token milik sendiri, atau oleh admin.
create or replace function public.delete_invalid_push_tokens(tokens text[])
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  delete from public.push_tokens
  where expo_push_token = any(tokens)
    and (
      user_id = auth.uid()
      or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'mahasiswa') = 'admin'
    );
$$;
