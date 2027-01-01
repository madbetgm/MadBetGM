-- 33 : Roulette, Dés et Grattage passent aussi par les tours partagés. Après 32, rejouable.
begin;
alter table public.mb_rounds add column if not exists result int not null default 0;
drop function if exists public.mb_round_bet(uuid,text,bigint,text,bigint,bigint);
create or replace function public.mb_round_bet(p_user uuid,p_game text,p_no bigint,p_choice text,p_stake bigint,p_payout bigint,p_result int) returns bigint language plpgsql security definer set search_path='' as $f$
declare i bigint; old boolean:=p_game in ('roulette','dice','scratch');
begin
  if not exists(select 1 from public.profiles where user_id=p_user and not is_suspended) then raise exception 'Compte introuvable ou suspendu.'; end if;
  if not coalesce((select active from public.mb_instant_games where game=p_game),false) then raise exception 'Jeu désactivé.'; end if;
  if p_stake is null or p_stake<(case when old then 100 else 1000 end) or p_stake>(case when old then 500000 else 100000 end)
     or p_payout<0 or p_no<>floor(extract(epoch from clock_timestamp())/30) then raise exception 'Mise refusée.'; end if;
  update public.cash_wallets set balance=balance-p_stake, updated_at=now() where user_id=p_user and balance>=p_stake;
  if not found then raise exception 'Solde insuffisant.'; end if;
  insert into public.mb_rounds(user_id,game,no,choice,stake,payout,result) values(p_user,p_game,p_no,p_choice,p_stake,p_payout,p_result) returning id into i; return i;
end $f$;
create or replace function public.mb_round_settle() returns void language plpgsql security definer set search_path='' as $f$
declare r public.mb_rounds%rowtype;
begin
  perform set_config('mb.settle','1',true);
  for r in select * from public.mb_rounds where not paid and (no+1)*30<=extract(epoch from now()) for update skip locked loop
    update public.mb_rounds set paid=true where id=r.id;
    update public.cash_wallets set balance=balance+r.payout, updated_at=now() where user_id=r.user_id;
    if r.game='scratch' then insert into public.mb_scratch_plays(user_id,stake,multiplier,payout) values(r.user_id,r.stake,r.payout/r.stake,r.payout);
    else insert into public.mb_casino_plays(user_id,game,choice,stake,result,payout) values(r.user_id,r.game,r.choice,r.stake,r.result,r.payout); end if;
  end loop;
end $f$;
revoke all on function public.mb_round_bet(uuid,text,bigint,text,bigint,bigint,int), public.mb_round_settle() from public, anon, authenticated;
grant execute on function public.mb_round_bet(uuid,text,bigint,text,bigint,bigint,int), public.mb_round_settle() to service_role;
-- Plus aucun tirage individuel possible en appelant la base directement.
revoke execute on function public.mb_casino_play(text,text,bigint), public.mb_scratch_play(bigint) from public, anon, authenticated;
commit;
