alter table public.facility_reports
  add column if not exists status text not null default 'dikirim',
  add column if not exists ticket_code text,
  add column if not exists status_note text;

alter table public.facility_reports
  alter column ticket_code set default
    ('KC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)));

update public.facility_reports
set ticket_code = 'KC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
where ticket_code is null;

alter table public.facility_reports
  alter column ticket_code set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'facility_reports_status_check'
      and conrelid = 'public.facility_reports'::regclass
  ) then
    alter table public.facility_reports
      add constraint facility_reports_status_check
      check (status in ('dikirim', 'diterima', 'diproses', 'selesai', 'ditolak'));
  end if;
end
$$;

create unique index if not exists facility_reports_ticket_code_key
  on public.facility_reports (ticket_code);

create table if not exists public.report_status_history (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.facility_reports(id) on delete cascade,
  status text not null
    check (status in ('dikirim', 'diterima', 'diproses', 'selesai', 'ditolak')),
  note text,
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

insert into public.report_status_history (report_id, status, note, created_at)
select report.id, report.status, report.status_note, report.created_at
from public.facility_reports report
where not exists (
  select 1
  from public.report_status_history history
  where history.report_id = report.id
);

create or replace function public.record_report_status_history()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.report_status_history (report_id, status, note, changed_by)
    values (new.id, new.status, new.status_note, auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.report_status_history (report_id, status, note, changed_by)
    values (new.id, new.status, new.status_note, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists report_status_history_after_insert
  on public.facility_reports;
create trigger report_status_history_after_insert
  after insert on public.facility_reports
  for each row execute function public.record_report_status_history();

drop trigger if exists report_status_history_after_update
  on public.facility_reports;
create trigger report_status_history_after_update
  after update of status on public.facility_reports
  for each row
  when (new.status is distinct from old.status)
  execute function public.record_report_status_history();

drop policy if exists "facility reports select authenticated"
  on public.facility_reports;
drop policy if exists "facility reports select own"
  on public.facility_reports;
create policy "facility reports select own"
  on public.facility_reports
  for select
  to authenticated
  using (auth.uid() = user_id);

alter table public.report_status_history enable row level security;
drop policy if exists "report status history select own"
  on public.report_status_history;
create policy "report status history select own"
  on public.report_status_history
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.facility_reports report
      where report.id = report_id
        and report.user_id = auth.uid()
    )
  );
