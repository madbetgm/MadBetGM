begin;
create or replace function public.mb_keno_play(p_picks int[],p_stake bigint) returns jsonb
language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); n int:=cardinality(p_picks); d int[]; h int; v_pay bigint; v_bal bigint;
begin
  if not exists(select 1 from public.profiles where user_id=u and coalesce(is_suspended,false)=false) then raise exception 'Compte introuvable ou suspendu.'; end if;
  if p_stake is null or p_stake<1000 or p_stake>100000 then raise exception 'Mise autorisée : 1 000 à 100 000 MGA.'; end if;
  if n is null or n<1 or n>10 or (select count(distinct x) from unnest(p_picks) x where x between 1 and 80)<>n then raise exception 'Choix invalide.'; end if;
  select array_agg(x) into d from (select x from generate_series(1,80) x order by extensions.gen_random_bytes(8) limit 20) s;
  select count(*) into h from unnest(p_picks) x where x=any(d);
  v_pay:=floor(p_stake*('{"1":[0.0,3.68],"2":[0.0,0.0,15.3],"3":[0.0,0.0,2.21,44.2],"4":[0.0,0.0,1.5,7.5,90.09],"5":[0.0,0.0,0.0,3.39,25.42,508.53],"6":[0.0,0.0,0.0,1.74,6.97,87.16,1743.28],"7":[0.0,0.0,0.0,0.0,4.41,33.09,330.95,6619.04],"8":[0.0,0.0,0.0,0.0,0.0,16.89,126.74,1478.73,16899.82],"9":[0.0,0.0,0.0,0.0,0.0,7.65,47.87,382.97,4787.13,19148.53],"10":[0.0,0.0,0.0,0.0,0.0,3.91,23.47,156.51,1173.88,5869.4,19564.67]}'::jsonb->n::text->>h)::numeric);
  update public.cash_wallets set balance=balance-p_stake+v_pay, updated_at=now() where user_id=u and balance>=p_stake returning balance into v_bal;
  if not found then raise exception 'Solde insuffisant.'; end if;
  insert into public.mb_casino_plays(user_id,game,choice,stake,result,payout) values(u,'keno',array_to_string(p_picks,','),p_stake,h,v_pay);
  return jsonb_build_object('draw',d,'hits',h,'payout',v_pay,'balance',v_bal);
end $f$;
revoke all on function public.mb_keno_play(int[],bigint) from public, anon;
grant execute on function public.mb_keno_play(int[],bigint) to authenticated;
create or replace function public.mb_casino_play(p_game text,p_choice text,p_stake bigint) returns jsonb
language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); d bytea; n int; size int; m int:=0; v_pay bigint; v_bal bigint;
  red int[]:=array[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
begin
  if not exists(select 1 from public.profiles where user_id=u and coalesce(is_suspended,false)=false) then
    raise exception 'Compte introuvable ou suspendu.'; end if;
  if p_stake is null or p_stake<1000 or p_stake>100000 then raise exception 'Mise autorisée : 1 000 à 100 000 MGA.'; end if;
  if p_game='roulette' and p_choice ~ '^(red|black|even|odd|low|high|d[123]|c[123]|([0-9]|[12][0-9]|3[0-6]))$' then size:=37;
  elsif p_game='dice' and p_choice in ('48','32','12') then size:=100;
  else raise exception 'Choix invalide.'; end if;
  loop d:=extensions.gen_random_bytes(2); n:=get_byte(d,0)*256+get_byte(d,1); exit when n<(65536/size)*size; end loop;
  n:=n%size;
  if p_game='dice' then
    if n<p_choice::int then m:=96/p_choice::int; end if;
  elsif p_choice='red' then if n=any(red) then m:=2; end if;
  elsif p_choice='black' then if n>0 and not n=any(red) then m:=2; end if;
  elsif p_choice='even' then if n>0 and n%2=0 then m:=2; end if;
  elsif p_choice='odd' then if n%2=1 then m:=2; end if;
  elsif p_choice='low' then if n between 1 and 18 then m:=2; end if;
  elsif p_choice='high' then if n>18 then m:=2; end if;
  elsif p_choice like 'd_' then if n>0 and (n-1)/12+1=right(p_choice,1)::int then m:=3; end if;
  elsif p_choice like 'c_' then if n>0 and (n-1)%3+1=right(p_choice,1)::int then m:=3; end if;
  elsif n=p_choice::int then m:=36; end if;
  v_pay:=p_stake*m;
  update public.cash_wallets set balance=balance-p_stake+v_pay, updated_at=now()
    where user_id=u and balance>=p_stake returning balance into v_bal;
  if not found then raise exception 'Solde insuffisant.'; end if;
  insert into public.mb_casino_plays(user_id,game,choice,stake,result,payout) values(u,p_game,p_choice,p_stake,n,v_pay);
  return jsonb_build_object('result',n,'payout',v_pay,'balance',v_bal);
end $f$;
commit;
