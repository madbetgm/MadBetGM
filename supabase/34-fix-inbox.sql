-- 34 : corrige la boîte de réception (colonne user_id ambiguë). Rejouable.
begin;
create or replace function public.mb_support_inbox(p_page int default 0) returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  return jsonb_build_object('total',(select count(distinct user_id) from public.mb_support),'items',(select coalesce(jsonb_agg(to_jsonb(x) order by x.last desc),'[]') from (
    select t.*, p.full_name, h.phone, m.body, m.created_at as "at",
      '1'||lpad((('x'||substr(md5(t.user_id::text),1,12))::bit(48)::bigint % 1000000)::text,6,'0') code
    from (select user_id, max(id) last, count(*) filter(where not seen and not from_admin) unread from public.mb_support group by 1 order by 2 desc limit 10 offset greatest(p_page,0)*10) t
    join public.mb_support m on m.id=t.last left join public.profiles p on p.user_id=t.user_id left join public.mb_phones h on h.user_id=t.user_id) x));
end $f$;
revoke all on function public.mb_support_inbox(int) from public, anon;
grant execute on function public.mb_support_inbox(int) to authenticated;
commit;
