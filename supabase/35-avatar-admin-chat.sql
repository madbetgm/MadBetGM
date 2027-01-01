begin;
create or replace function public.mb_avatar_get() returns int language sql stable security definer set search_path='' as $f$
  select avatar from public.mb_avatars where user_id=auth.uid();
$f$;
create or replace function public.mb_admin_chat(p_before bigint default null) returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(y) order by y.id desc),'[]') from (
    select c.id,c.game,c.body,c.card,c.created_at,p.full_name,public.mb_public_id(c.user_id) as player,coalesce(a.avatar,0) as avatar
    from public.mb_crash_chat c left join public.profiles p on p.user_id=c.user_id left join public.mb_avatars a on a.user_id=c.user_id
    where p_before is null or c.id<p_before order by c.id desc limit 50) y);
end $f$;
revoke all on function public.mb_avatar_get(), public.mb_admin_chat(bigint) from public, anon;
grant execute on function public.mb_avatar_get(), public.mb_admin_chat(bigint) to authenticated;
commit;
