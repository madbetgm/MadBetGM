-- BetMG Builder : cotes calculées par la base. Rejouable, après 30-plus.sql (et après tout INSTALL.sql).
begin;
create or replace function public.mb_leg(k text,h int,a int) returns boolean language sql immutable set search_path='' as $f$
 select case
  when k='1' then h>a when k='X' then h=a when k='2' then h<a
  when k='1X' then h>=a when k='12' then h<>a when k='X2' then h<=a
  when k~'^\+[0-5]\.5$' then h+a>substr(k,2)::numeric when k~'^-[0-5]\.5$' then h+a<substr(k,2)::numeric
  when k~'^D\+[0-2]\.5$' then h>substr(k,3)::numeric when k~'^D-[0-2]\.5$' then h<substr(k,3)::numeric
  when k~'^E\+[0-2]\.5$' then a>substr(k,3)::numeric when k~'^E-[0-2]\.5$' then a<substr(k,3)::numeric
  when k='BTTS oui' then h>0 and a>0 when k='BTTS non' then h=0 or a=0
  when k='PAIR' then (h+a)%2=0 when k='IMPAIR' then (h+a)%2=1
  when k='HD-1' then h-a>1 when k='HE-1' then a-h>1
  when k='WN1' then h>a and a=0 when k='WN2' then a>h and h=0
  when k='CL1' then a=0 when k='CL2' then h=0
  when k~'^MG [0-9]-[0-9]$' then h+a between substr(k,4,1)::int and substr(k,6,1)::int
  when k~'^CS [0-9]-[0-9]$' then h=substr(k,4,1)::int and a=substr(k,6,1)::int
 end $f$;

-- Grille des scores (Poisson) ajustée sur les cotes 1X2 et 2,5 buts.
create or replace function public.mb_grid(o jsonb) returns table(h int,a int,p float8) language plpgsql immutable set search_path='' as $f$
declare q float8:=0.5; d float8; t float8; s float8:=0.5; lo float8:=0.3; hi float8:=7; r float8;
begin
  if o?'+2.5' and o?'-2.5' then q:=(1/(o->>'+2.5')::float8)/(1/(o->>'+2.5')::float8+1/(o->>'-2.5')::float8); end if;
  for i in 1..25 loop t:=(lo+hi)/2; if 1-exp(-t)*(1+t+t*t/2)<q then lo:=t; else hi:=t; end if; end loop;
  d:=(1/(o->>'1')::float8-1/(o->>'2')::float8)/(1/(o->>'1')::float8+1/(o->>'X')::float8+1/(o->>'2')::float8);
  lo:=0.05; hi:=0.95;
  for i in 1..14 loop
    s:=(lo+hi)/2;
    select sum(case when x>y then 1 when x<y then -1 else 0 end * power(t*s,x)/factorial(x)*power(t*(1-s),y)/factorial(y))*exp(-t) into r
      from generate_series(0,10) x, generate_series(0,10) y;
    if r<d then lo:=s; else hi:=s; end if;
  end loop;
  return query with g as (select x,y,(power(t*s,x)/factorial(x)*power(t*(1-s),y)/factorial(y))::float8 v
    from generate_series(0,10) x, generate_series(0,10) y) select x,y,v/sum(v) over() from g;
end $f$;

-- pick = une ou plusieurs clés séparées par « & » (même match).
create or replace function public.mb_odd(o jsonb,pick text) returns numeric language plpgsql immutable set search_path='' as $f$
declare k text[]:=string_to_array(pick,'&'); pr float8;
begin
  if k is null or cardinality(k)>10 or exists(select 1 from unnest(k) x where public.mb_leg(x,0,0) is null) then return null; end if;
  if cardinality(k)=1 and o?pick then return (o->>pick)::numeric; end if;
  select sum(g.p) into pr from public.mb_grid(o) g where (select bool_and(public.mb_leg(x,g.h,g.a)) from unnest(k) x);
  if pr is null or pr<0.005 or 0.90/pr<1.01 then return null; end if;
  return least(round((0.90/pr)::numeric,2),150);
end $f$;

create or replace function public.mb_markets(p_id bigint) returns jsonb language sql security definer set search_path='' as $f$
 with m as (select odds from public.mb_matches where id=p_id and starts>now() and not void),
 k as (select unnest(array['1','X','2','1X','12','X2','BTTS oui','BTTS non','PAIR','IMPAIR','HD-1','HE-1','WN1','WN2','CL1','CL2','MG 1-2','MG 1-3','MG 2-3','MG 2-4','MG 3-5']) k
   union all select s||n||'.5' from unnest(array['+','-']) s, generate_series(0,5) n
   union all select t||s||n||'.5' from unnest(array['D','E']) t, unnest(array['+','-']) s, generate_series(0,2) n
   union all select 'CS '||x||'-'||y from generate_series(0,4) x, generate_series(0,4) y),
 g as materialized (select g.* from m, public.mb_grid(m.odds) g),
 pr as (select k.k, sum(g.p) p from k, g where public.mb_leg(k.k,g.h,g.a) group by k.k)
 select coalesce(jsonb_object_agg(pr.k, coalesce((m.odds->>pr.k)::numeric, least(round((0.90/pr.p)::numeric,2),150))),'{}')
 from pr, m where pr.p>=0.005 and (m.odds?pr.k or 0.90/pr.p>=1.01) $f$;

create or replace function public.mb_quote(p_id bigint,p_pick text) returns numeric language sql security definer set search_path='' as $f$
 select public.mb_odd(odds,p_pick) from public.mb_matches where id=p_id and starts>now() and not void $f$;

-- Règlement, pari, liste et codes coupon.
do $do$
declare src text;
begin
  select pg_get_functiondef('public.mb_sport_settle()'::regprocedure) into src;
  if position('mb_leg' in src)=0 then
    src:=regexp_replace(src,'ok:=case p->>''pick''.*?end;',
      'ok:=(select bool_and(public.mb_leg(x,m.sh,m.sa)) from unnest(string_to_array(p->>''pick'',''&'')) x);');
    if position('mb_leg' in src)=0 then raise exception 'mb_sport_settle inattendue'; end if;
    execute src;
  end if;
  select pg_get_functiondef('public.mb_sport_bet(jsonb,bigint)'::regprocedure) into src;
  src:=replace(src,'(m.odds->>(p->>''pick''))::numeric','public.mb_odd(m.odds,p->>''pick'')');
  if position('mb_odd' in src)=0 then raise exception 'mb_sport_bet inattendue'; end if;
  execute src;
  select pg_get_functiondef('public.mb_sport_list(text)'::regprocedure) into src;
  src:=replace(replace(src,'select id,league,home','select id,ext,league,home'),'limit 60','limit 250');
  if position('select id,ext,' in src)=0 then raise exception 'mb_sport_list inattendue'; end if;
  execute replace(src,'select id,ext,ext,','select id,ext,');
end $do$;

create or replace function public.mb_coupon_load(p_code text) returns jsonb language sql security definer set search_path='' as $f$
 select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'pick',e->>'pick','league',m.league,'home',m.home,'away',m.away,
   'odds',m.odds||jsonb_build_object(e->>'pick',public.mb_odd(m.odds,e->>'pick')))),'[]')
 from public.mb_coupons c, jsonb_array_elements(c.picks) e join public.mb_matches m on m.id=(e->>'id')::bigint
 where auth.uid() is not null and c.code=upper(btrim(p_code)) and m.starts>now() and not m.void and public.mb_odd(m.odds,e->>'pick') is not null $f$;

revoke all on function public.mb_markets(bigint), public.mb_quote(bigint,text) from public, anon;
grant execute on function public.mb_markets(bigint), public.mb_quote(bigint,text) to authenticated;
commit;
