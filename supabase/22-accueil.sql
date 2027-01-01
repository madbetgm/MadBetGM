create table if not exists public.mb_news(id bigint generated always as identity primary key, title text not null, body text not null default '', created_at timestamptz not null default now());
create table if not exists public.mb_bonus(id bigint generated always as identity primary key, user_id uuid not null, title text not null, amount bigint not null default 0, created_at timestamptz not null default now());
alter table public.mb_news enable row level security; alter table public.mb_bonus enable row level security;
drop policy if exists r on public.mb_news; create policy r on public.mb_news for select using (true);
drop policy if exists r on public.mb_bonus; create policy r on public.mb_bonus for select using (user_id=auth.uid());
grant select on public.mb_news to anon, authenticated; grant select on public.mb_bonus to authenticated;
-- Vitrine publique : uniquement des gains et des choix réels, numéros masqués.
create or replace function public.mb_home() returns jsonb language sql security definer set search_path='' as $f$
with w as (
  select user_id,'Football' game,stake,payout,created_at,(select string_agg((e->>'match')||' : '||(e->>'pick')||' @'||(e->>'odd'),' · ') from jsonb_array_elements(picks) e) detail from public.mb_tickets where status='won'
  union all select user_id,'Virtuel',stake,payout,created_at,null from public.mb_v_tickets where status='won'
  union all select user_id,'Crash',stake,payout,created_at,null from public.mb_crash_bets where status='won'
  union all select user_id,game,stake,payout,created_at,null from public.mb_casino_plays where payout>stake),
top as (select * from w where created_at>now()-interval '7 days' and stake>0 order by payout desc limit 5),
p as (select e->>'id' id, e->>'pick' pick, count(distinct user_id) n from public.mb_tickets, jsonb_array_elements(picks) e where status='pending' group by 1,2),
c as (select legs, count(distinct user_id) n from (select user_id,(select jsonb_agg(jsonb_build_object('id',e->>'id','pick',e->>'pick') order by (e->>'id')::bigint) from jsonb_array_elements(picks) e) legs from public.mb_tickets where status='pending' and jsonb_array_length(picks)>1) t
  where not exists(select 1 from jsonb_array_elements(legs) l where not exists(select 1 from public.mb_matches m where m.id=(l->>'id')::bigint and m.starts>now()))
  group by legs having count(distinct user_id)>1 order by n desc limit 10)
select jsonb_build_object(
 'winners',(select coalesce(jsonb_agg(jsonb_build_object('num','+261'||substr(d,1,2)||'****'||right(d,2),'game',game,'stake',stake,'payout',payout,'detail',detail,'odd',round(payout::numeric/stake,2)) order by payout desc),'[]')
   from top join lateral (select regexp_replace(regexp_replace(coalesce(u.raw_user_meta_data->>'phone',''),'\D','','g'),'^(261|0)','') d from auth.users u where u.id=top.user_id) x on length(d)=9),
 'picks',(select coalesce(jsonb_agg(to_jsonb(p)),'[]') from p),
 'combos',(select coalesce(jsonb_agg(to_jsonb(c) order by n desc),'[]') from c))
$f$;
grant execute on function public.mb_home() to anon, authenticated;
