create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null,
  platform text not null default 'unknown'
    check (platform in ('android', 'ios', 'web', 'unknown')),
  device_name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists push_tokens_expo_push_token_key
  on public.push_tokens (expo_push_token);

create index if not exists push_tokens_user_id_idx
  on public.push_tokens (user_id);

create or replace function public.set_push_tokens_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists push_tokens_before_update
  on public.push_tokens;
create trigger push_tokens_before_update
  before update on public.push_tokens
  for each row execute function public.set_push_tokens_updated_at();

alter table public.push_tokens enable row level security;

drop policy if exists "push tokens select own" on public.push_tokens;
create policy "push tokens select own"
  on public.push_tokens
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "push tokens insert own" on public.push_tokens;
create policy "push tokens insert own"
  on public.push_tokens
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "push tokens update own" on public.push_tokens;
create policy "push tokens update own"
  on public.push_tokens
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "push tokens delete own" on public.push_tokens;
create policy "push tokens delete own"
  on public.push_tokens
  for delete
  to authenticated
  using (auth.uid() = user_id);
