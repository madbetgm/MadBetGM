-- Mises refusées dans les 10 dernières secondes (virtuel et keno). Après les scripts 17 et 20.
begin;
create or replace function public.mb_v_bet(p_picks jsonb, p_stake bigint) returns jsonb language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); p jsonb; m public.mb_v_matches%rowtype; odd numeric; total numeric:=1; legs jsonb:='[]'; seen text[]:='{}'; part text[];
begin
  if u is null then raise exception 'Authentification requise.'; end if;
  if exists(select 1 from public.profiles where user_id=u and is_suspended) then raise exception 'Compte suspendu.'; end if;
  if p_stake is null or p_stake<1000 or p_stake>500000 then raise exception 'La mise doit être entre 1 000 et 500 000 Ar.'; end if;
  if jsonb_array_length(p_picks) not between 1 and 15 then raise exception '1 à 15 sélections.'; end if;
  for p in select * from jsonb_array_elements(p_picks) loop
    part:=string_to_array(p->>'id','|');
    select * into m from public.mb_v_matches where l=part[1]::int and r=part[2]::bigint and i=part[3]::int;
    if not found or m.r*120<=extract(epoch from clock_timestamp())+10 then raise exception 'Mises fermées 10 s avant le départ.'; end if;
    odd:=(m.odds->>((p->>'g')||'|'||(p->>'j')))::numeric;
    if odd is null or (p->>'id')=any(seen) then raise exception 'Sélection indisponible.'; end if;
    seen:=seen||(p->>'id'); total:=total*odd;
    legs:=legs||jsonb_build_object('id',p->>'id','l',m.l,'r',m.r,'i',m.i,'g',(p->>'g')::int,'j',(p->>'j')::int,'c',odd,'h',m.h,'a',m.a);
  end loop;
  update public.cash_wallets set balance=balance-p_stake, updated_at=now() where user_id=u and balance>=p_stake;
  if not found then raise exception 'Solde insuffisant.'; end if;
  insert into public.mb_v_tickets(user_id,legs,stake,total) values(u,legs,p_stake,least(total,9999999));
  return jsonb_build_object('ok',true);
end $f$;

create or replace function public.mb_keno_bet(p_no bigint,p_picks int[],p_stake bigint) returns void language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); c bigint:=floor(extract(epoch from clock_timestamp())/60); n int:=cardinality(p_picks);
begin
  if not exists(select 1 from public.profiles where user_id=u and coalesce(is_suspended,false)=false) then raise exception 'Compte introuvable ou suspendu.'; end if;
  if p_no is null or p_no*60-extract(epoch from clock_timestamp())<=10 or p_no>c+3 then raise exception 'Mise fermée pour ce tirage.'; end if;
  if p_stake is null or p_stake<1000 or p_stake>100000 then raise exception 'Mise autorisée : 1 000 à 100 000 MGA.'; end if;
  if n is null or n<1 or n>10 or (select count(distinct x) from unnest(p_picks) x where x between 1 and 80)<>n then raise exception 'Choix invalide.'; end if;
  update public.cash_wallets set balance=balance-p_stake, updated_at=now() where user_id=u and balance>=p_stake;
  if not found then raise exception 'Solde insuffisant.'; end if;
  insert into public.mb_keno_bets(user_id,no,picks,stake) values(u,p_no,p_picks,p_stake);
end $f$;
commit;
