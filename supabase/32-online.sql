-- 32 : tours partagés, Crash permanent, correction Grattage, boîte de réception. Après 31, rejouable.
create extension if not exists pg_cron;
begin;
-- Correction : les seuils du Grattage sont sur 1000, le tirage allait jusqu’à 65000.
do $$ declare s text:=pg_get_functiondef('public.mb_scratch_play(bigint)'::regprocedure); begin
  if s not like '%n:=n\%1000%' then execute regexp_replace(s,'(exit when n<65000;\s*end loop;)','\1 n:=n%1000;'); end if; end $$;

create table if not exists public.mb_rounds(id bigint generated always as identity primary key, user_id uuid not null, game text not null,
  no bigint not null, choice text not null, stake bigint not null, payout bigint not null, paid boolean not null default false, created_at timestamptz not null default now());
alter table public.mb_rounds enable row level security; revoke all on public.mb_rounds from public, anon, authenticated;
create or replace function public.mb_round_bet(p_user uuid,p_game text,p_no bigint,p_choice text,p_stake bigint,p_payout bigint) returns bigint language plpgsql security definer set search_path='' as $f$
declare i bigint;
begin
  if not exists(select 1 from public.profiles where user_id=p_user and not is_suspended) then raise exception 'Compte introuvable ou suspendu.'; end if;
  if not coalesce((select active from public.mb_instant_games where game=p_game),false) then raise exception 'Jeu désactivé.'; end if;
  if p_stake is null or p_stake<1000 or p_stake>100000 or p_payout<0 or p_no<>floor(extract(epoch from clock_timestamp())/30) then raise exception 'Mise refusée.'; end if;
  update public.cash_wallets set balance=balance-p_stake, updated_at=now() where user_id=p_user and balance>=p_stake;
  if not found then raise exception 'Solde insuffisant.'; end if;
  insert into public.mb_rounds(user_id,game,no,choice,stake,payout) values(p_user,p_game,p_no,p_choice,p_stake,p_payout) returning id into i; return i;
end $f$;
create or replace function public.mb_round_settle() returns void language plpgsql security definer set search_path='' as $f$
declare r public.mb_rounds%rowtype;
begin
  perform set_config('mb.settle','1',true);
  for r in select * from public.mb_rounds where not paid and (no+1)*30<=extract(epoch from now()) for update skip locked loop
    update public.mb_rounds set paid=true where id=r.id;
    update public.cash_wallets set balance=balance+r.payout, updated_at=now() where user_id=r.user_id;
    insert into public.mb_casino_plays(user_id,game,choice,stake,result,payout) values(r.user_id,r.game,r.choice,r.stake,0,r.payout);
  end loop;
end $f$;
-- Un jeu fermé après la mise ne doit pas bloquer le paiement.
create or replace function public.mb_instant_guard() returns trigger language plpgsql security definer set search_path='' as $f$
begin
  if current_setting('mb.settle',true) is distinct from '1'
     and not coalesce((select active from public.mb_instant_games where game=coalesce(to_jsonb(new)->>'game','scratch')),false) then raise exception 'Jeu désactivé.'; end if;
  return new;
end $f$;

create or replace function public.mb_support_inbox(p_page int default 0) returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  return jsonb_build_object('total',(select count(distinct user_id) from public.mb_support),'items',(select coalesce(jsonb_agg(to_jsonb(x) order by x.last desc),'[]') from (
    select t.*, p.full_name, h.phone, m.body, m.created_at at,
      '1'||lpad((('x'||substr(md5(t.user_id::text),1,12))::bit(48)::bigint % 1000000)::text,6,'0') code
    from (select user_id, max(id) last, count(*) filter(where not seen and not from_admin) unread from public.mb_support group by 1 order by 2 desc limit 10 offset greatest(p_page,0)*10) t
    join public.mb_support m on m.id=t.last left join public.profiles p using(user_id) left join public.mb_phones h using(user_id)) x));
end $f$;
revoke all on function public.mb_round_bet(uuid,text,bigint,text,bigint,bigint), public.mb_round_settle(), public.mb_support_inbox(int) from public, anon, authenticated;
grant execute on function public.mb_round_bet(uuid,text,bigint,text,bigint,bigint), public.mb_round_settle() to service_role;
grant execute on function public.mb_support_inbox(int) to authenticated;
commit;
-- La base fait tourner les jeux, même sans joueur et même si Render dort.
select cron.schedule('mb-crash','1 seconds','select public.mb_crash_tick()');
select cron.schedule('mb-rounds','5 seconds','select public.mb_round_settle()');
select cron.schedule('mb-clean','0 3 * * *',$$delete from cron.job_run_details where end_time<now()-interval '1 day'$$);
