-- MadBetMG sport : foot virtuel et foot réel, cotes et règlement côté base. Après le script 15.
begin;
create table if not exists public.mb_matches(id bigint generated always as identity primary key, kind text not null, ext bigint unique,
  league text not null, home text not null, away text not null, starts timestamptz not null, odds jsonb not null,
  sh int, sa int, done boolean not null default false, void boolean not null default false);
create index if not exists mb_matches_kind on public.mb_matches(kind,starts);
create table if not exists public.mb_tickets(id bigint generated always as identity primary key, user_id uuid not null,
  picks jsonb not null, stake bigint not null, total numeric(12,2) not null, payout bigint not null default 0,
  status text not null default 'pending', created_at timestamptz not null default now());
alter table public.mb_matches enable row level security;
alter table public.mb_tickets enable row level security;
revoke all on public.mb_matches, public.mb_tickets from public, anon, authenticated;

create or replace function public.mb_rand() returns float8 language sql volatile set search_path='' as
$$ select ('x'||encode(extensions.gen_random_bytes(6),'hex'))::bit(48)::bigint / 281474976710656.0 $$;

-- Crée les deux prochaines journées virtuelles (une toutes les 2 minutes).
create or replace function public.mb_virtual_fill() returns void language plpgsql security definer set search_path='' as $f$
declare t timestamptz; k int; l record; i int; teams text[]; lh float8; la float8; o jsonb; s record; x float8;
begin
  perform pg_advisory_xact_lock(hashtext('mb-virtual'));
  for k in 1..2 loop
    t:=to_timestamp((floor(extract(epoch from now())/120)+k)*120);
    continue when exists(select 1 from public.mb_matches where kind='virtual' and starts=t);
    for l in select * from (values
      ('English League','Arsenal,Aston Villa,Chelsea,Everton,Liverpool,Man City,Man United,Newcastle,Tottenham,West Ham'),
      ('Champions League','Real Madrid,Bayern,PSG,Inter,Barcelona,Dortmund,Juventus,Benfica,Porto,Napoli'),
      ('Madagascar League','Tana,Toamasina,Mahajanga,Fianarantsoa,Toliara,Antsiranana,Antsirabe,Morondava'),
      ('Coupe d’Afrique','Maroc,Sénégal,Égypte,Nigeria,Algérie,Cameroun,Ghana,Madagascar')) v(name,list) loop
      select array_agg(n order by public.mb_rand()) into teams from unnest(string_to_array(l.list,',')) n;
      for i in 0..3 loop
        lh:=0.6+public.mb_rand()*1.6; la:=0.4+public.mb_rand()*1.3;
        with g as (select h,a, power(lh,h)/factorial(h)*power(la,a)/factorial(a) p from generate_series(0,7) h, generate_series(0,7) a),
        n as (select h,a,p/sum(p) over() p from g),
        m as (select sum(p) filter(where h>a) p1, sum(p) filter(where h=a) px, sum(p) filter(where h<a) p2,
              sum(p) filter(where h+a>2) po, sum(p) filter(where h>0 and a>0) pb from n)
        select jsonb_build_object('1',round((0.92/p1)::numeric,2),'X',round((0.92/px)::numeric,2),'2',round((0.92/p2)::numeric,2),
          '+2.5',round((0.92/po)::numeric,2),'-2.5',round((0.92/(1-po))::numeric,2),
          'BTTS oui',round((0.92/pb)::numeric,2),'BTTS non',round((0.92/(1-pb))::numeric,2)) into o from m;
        x:=public.mb_rand();
        with g as (select h,a, power(lh,h)/factorial(h)*power(la,a)/factorial(a) p from generate_series(0,7) h, generate_series(0,7) a),
        c as (select h,a, sum(p) over(order by h,a)/sum(p) over() c from g)
        select h,a into s from c where c.c>=x order by c.c limit 1;
        insert into public.mb_matches(kind,league,home,away,starts,odds,sh,sa)
        values('virtual',l.name,teams[2*i+1],teams[2*i+2],t,o,s.h,s.a);
      end loop;
    end loop;
  end loop;
end $f$;

create or replace function public.mb_sport_settle() returns void language plpgsql security definer set search_path='' as $f$
declare t record; p jsonb; m public.mb_matches%rowtype; lost boolean; pending boolean; mult numeric; ok boolean; pay bigint;
begin
  for t in select * from public.mb_tickets where status='pending' for update skip locked loop
    lost:=false; pending:=false; mult:=1;
    for p in select * from jsonb_array_elements(t.picks) loop
      select * into m from public.mb_matches where id=(p->>'id')::bigint;
      if m.void then continue; end if;
      if not (case when m.kind='virtual' then now()>=m.starts+interval '60 seconds' else m.done end) then pending:=true; continue; end if;
      ok:=case p->>'pick' when '1' then m.sh>m.sa when 'X' then m.sh=m.sa when '2' then m.sh<m.sa
        when '+2.5' then m.sh+m.sa>2 when '-2.5' then m.sh+m.sa<3
        when 'BTTS oui' then m.sh>0 and m.sa>0 else m.sh=0 or m.sa=0 end;
      if ok then mult:=mult*(p->>'odd')::numeric; else lost:=true; end if;
    end loop;
    if lost then update public.mb_tickets set status='lost' where id=t.id;
    elsif not pending then
      pay:=least(floor(t.stake*mult),10000000);
      update public.mb_tickets set status='won', payout=pay where id=t.id;
      update public.cash_wallets set balance=balance+pay, updated_at=now() where user_id=t.user_id;
    end if;
  end loop;
end $f$;

create or replace function public.mb_sport_list(p_kind text) returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if auth.uid() is null then raise exception 'Authentification requise.'; end if;
  if p_kind='virtual' then perform public.mb_virtual_fill(); end if;
  perform public.mb_sport_settle();
  return jsonb_build_object(
   'open',(select coalesce(jsonb_agg(to_jsonb(x) order by x.starts,x.league),'[]') from (select id,league,home,away,starts,odds
     from public.mb_matches where kind=p_kind and starts>now() and not void order by starts limit 60) x),
   'results',(select coalesce(jsonb_agg(to_jsonb(y)),'[]') from (select home,away,sh,sa from public.mb_matches
     where kind=p_kind and case when kind='virtual' then now()>=starts+interval '60 seconds' else done end order by starts desc limit 8) y));
end $f$;

-- Les cotes viennent toujours de la base, jamais du téléphone.
create or replace function public.mb_sport_bet(p_picks jsonb, p_stake bigint) returns jsonb language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); p jsonb; m public.mb_matches%rowtype; odd numeric; list jsonb:='[]'; total numeric:=1; seen bigint[]:='{}';
begin
  if u is null then raise exception 'Authentification requise.'; end if;
  if exists(select 1 from public.profiles where user_id=u and is_suspended) then raise exception 'Compte suspendu.'; end if;
  if p_stake is null or p_stake<500 or p_stake>500000 then raise exception 'Mise entre 500 et 500 000 Ar.'; end if;
  if jsonb_array_length(p_picks) not between 1 and 15 then raise exception '1 à 15 sélections.'; end if;
  for p in select * from jsonb_array_elements(p_picks) loop
    select * into m from public.mb_matches where id=(p->>'id')::bigint;
    if not found or m.void or m.starts<=now()+interval '3 seconds' then raise exception 'Un match a déjà commencé. Retirez-le.'; end if;
    if m.id=any(seen) then raise exception 'Une seule sélection par match.'; end if;
    odd:=(m.odds->>(p->>'pick'))::numeric;
    if odd is null then raise exception 'Cote indisponible.'; end if;
    if odd<>(p->>'odd')::numeric then raise exception 'Une cote a changé. Resélectionnez-la.'; end if;
    seen:=seen||m.id; total:=total*odd;
    list:=list||jsonb_build_object('id',m.id,'pick',p->>'pick','odd',odd,'match',m.home||' – '||m.away);
  end loop;
  update public.cash_wallets set balance=balance-p_stake, updated_at=now() where user_id=u and balance>=p_stake;
  if not found then raise exception 'Solde insuffisant.'; end if;
  insert into public.mb_tickets(user_id,picks,stake,total) values(u,list,p_stake,least(total,9999999));
  return jsonb_build_object('ok',true);
end $f$;

create or replace function public.mb_sport_tickets() returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if auth.uid() is null then raise exception 'Authentification requise.'; end if;
  perform public.mb_sport_settle();
  return (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select * from public.mb_tickets where user_id=auth.uid() order by id desc limit 40) x);
end $f$;

-- Réservé au serveur : matchs réels, cotes et scores venant d'API-Football.
create or replace function public.mb_foot_sync(p_rows jsonb) returns void language plpgsql security definer set search_path='' as $f$
declare r jsonb;
begin
  for r in select * from jsonb_array_elements(p_rows) loop
    if r->'odds' is not null and r->'odds'<>'null'::jsonb then
      insert into public.mb_matches(kind,ext,league,home,away,starts,odds)
      values('foot',(r->>'ext')::bigint,r->>'league',r->>'home',r->>'away',(r->>'starts')::timestamptz,r->'odds')
      on conflict(ext) do update set odds=excluded.odds, starts=excluded.starts where public.mb_matches.starts>now();
    end if;
    update public.mb_matches set starts=(r->>'starts')::timestamptz, sh=(r->>'sh')::int, sa=(r->>'sa')::int,
      done=(r->>'done')::boolean, void=(r->>'void')::boolean where ext=(r->>'ext')::bigint and not done;
  end loop;
  perform public.mb_sport_settle();
end $f$;

revoke all on function public.mb_virtual_fill(), public.mb_sport_settle(), public.mb_foot_sync(jsonb) from public, anon, authenticated;
revoke all on function public.mb_sport_list(text), public.mb_sport_bet(jsonb,bigint), public.mb_sport_tickets() from public, anon;
grant execute on function public.mb_sport_list(text), public.mb_sport_bet(jsonb,bigint), public.mb_sport_tickets() to authenticated;
grant execute on function public.mb_foot_sync(jsonb), public.mb_sport_settle() to service_role;
commit;
