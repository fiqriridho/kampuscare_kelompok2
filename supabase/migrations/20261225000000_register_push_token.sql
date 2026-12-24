-- Claims a device token for the calling user, even if another account
-- registered it before on the same device (RLS update would block that).
create or replace function public.register_push_token(
  p_token text,
  p_platform text default 'unknown',
  p_device_name text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  insert into public.push_tokens (user_id, expo_push_token, platform, device_name)
  values (auth.uid(), p_token, p_platform, p_device_name)
  on conflict (expo_push_token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        device_name = excluded.device_name;
end;
$$;

revoke all on function public.register_push_token(text, text, text) from public;
grant execute on function public.register_push_token(text, text, text) to authenticated;
