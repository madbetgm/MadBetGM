begin;
drop function if exists public.mb_keno_play(int[],bigint);
create table public.mb_keno_rounds(no bigint primary key, draw int[] not null);
create table public.mb_keno_bets(id bigint generated always as identity primary key, user_id uuid not null, no bigint not null, picks int[] not null, stake bigint not null, hits int, payout bigint, created_at timestamptz not null default now());
alter table public.mb_keno_rounds enable row level security; alter table public.mb_keno_bets enable row level security;
revoke all on public.mb_keno_rounds, public.mb_keno_bets from public, anon, authenticated;
-- Tirage n° r à l'instant r*60 s. Il n'est créé qu'après la fermeture des mises.
create function public.mb_keno_state() returns jsonb language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); t numeric:=extract(epoch from clock_timestamp()); c bigint:=floor(t/60); r bigint; b record; h int; g bigint;
begin
  if u is null then raise exception 'Connectez-vous.'; end if;
  for r in select x from (select generate_series(c-7,c) union select no from public.mb_keno_bets where payout is null and no<=c) s(x) loop
    insert into public.mb_keno_rounds select r, array(select x from generate_series(1,80) x order by extensions.gen_random_bytes(8) limit 20) on conflict do nothing;
  end loop;
  for b in select k.*, d.draw from public.mb_keno_bets k join public.mb_keno_rounds d using(no) where k.payout is null for update of k skip locked loop
    select count(*) into h from unnest(b.picks) x where x=any(b.draw);
    g:=floor(b.stake*('{"1":[0.0,3.68],"2":[0.0,0.0,15.3],"3":[0.0,0.0,2.21,44.2],"4":[0.0,0.0,1.5,7.5,90.09],"5":[0.0,0.0,0.0,3.39,25.42,508.53],"6":[0.0,0.0,0.0,1.74,6.97,87.16,1743.28],"7":[0.0,0.0,0.0,0.0,4.41,33.09,330.95,6619.04],"8":[0.0,0.0,0.0,0.0,0.0,16.89,126.74,1478.73,16899.82],"9":[0.0,0.0,0.0,0.0,0.0,7.65,47.87,382.97,4787.13,19148.53],"10":[0.0,0.0,0.0,0.0,0.0,3.91,23.47,156.51,1173.88,5869.4,19564.67]}'::jsonb->cardinality(b.picks)::text->>h)::numeric);
    update public.mb_keno_bets set hits=h, payout=g where id=b.id;
    update public.cash_wallets set balance=balance+g, updated_at=now() where user_id=b.user_id;
  end loop;
  return jsonb_build_object('now',t,
    'history',(select jsonb_agg(jsonb_build_object('no',no,'draw',draw) order by no desc) from public.mb_keno_rounds where no between c-7 and c),
    'bets',(select coalesce(jsonb_agg(x order by x.id desc),'[]') from (select id,no,picks,stake,hits,payout from public.mb_keno_bets where user_id=u order by id desc limit 10) x),
    'balance',(select balance from public.cash_wallets where user_id=u));
end $f$;
create function public.mb_keno_bet(p_no bigint,p_picks int[],p_stake bigint) returns void language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); c bigint:=floor(extract(epoch from clock_timestamp())/60); n int:=cardinality(p_picks);
begin
  if not exists(select 1 from public.profiles where user_id=u and coalesce(is_suspended,false)=false) then raise exception 'Compte introuvable ou suspendu.'; end if;
  if p_no is null or p_no<=c or p_no>c+3 then raise exception 'Mise fermée pour ce tirage.'; end if;
  if p_stake is null or p_stake<1000 or p_stake>100000 then raise exception 'Mise autorisée : 1 000 à 100 000 MGA.'; end if;
  if n is null or n<1 or n>10 or (select count(distinct x) from unnest(p_picks) x where x between 1 and 80)<>n then raise exception 'Choix invalide.'; end if;
  update public.cash_wallets set balance=balance-p_stake, updated_at=now() where user_id=u and balance>=p_stake;
  if not found then raise exception 'Solde insuffisant.'; end if;
  insert into public.mb_keno_bets(user_id,no,picks,stake) values(u,p_no,p_picks,p_stake);
end $f$;
revoke all on function public.mb_keno_state(), public.mb_keno_bet(bigint,int[],bigint) from public, anon;
grant execute on function public.mb_keno_state(), public.mb_keno_bet(bigint,int[],bigint) to authenticated;
commit;
