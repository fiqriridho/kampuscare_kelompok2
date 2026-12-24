create or replace function public.get_admin_push_tokens()
returns table (expo_push_token text)
language sql
security definer
set search_path = public, auth, pg_temp
as $$
  select pt.expo_push_token
  from public.push_tokens pt
  join auth.users u on u.id = pt.user_id
  where coalesce(u.raw_app_meta_data ->> 'role', 'mahasiswa') = 'admin';
$$;

create or replace function public.get_user_push_tokens(target_user_id uuid)
returns table (expo_push_token text)
language sql
security definer
set search_path = public, auth, pg_temp
as $$
  select pt.expo_push_token
  from public.push_tokens pt
  where pt.user_id = target_user_id
    and (
      auth.uid() = target_user_id
      or exists (
        select 1
        from auth.users u
        where u.id = auth.uid()
          and coalesce(u.raw_app_meta_data ->> 'role', 'mahasiswa') = 'admin'
      )
    );
$$;

create or replace function public.delete_invalid_push_tokens(tokens text[])
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  delete from public.push_tokens
  where expo_push_token = any(tokens);
$$;

revoke all on function public.get_admin_push_tokens() from public;
grant execute on function public.get_admin_push_tokens() to authenticated;

revoke all on function public.get_user_push_tokens(uuid) from public;
grant execute on function public.get_user_push_tokens(uuid) to authenticated;

revoke all on function public.delete_invalid_push_tokens(text[]) from public;
grant execute on function public.delete_invalid_push_tokens(text[]) to authenticated;
