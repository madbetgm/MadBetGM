-- MadBetMG foot virtuel complet (10 compétitions, 17 marchés). Après le script 16.
begin;
create table if not exists public.mb_v_leagues(id int primary key, teams text[] not null);
insert into public.mb_v_leagues values
(0,string_to_array('Arsenal,Aston Villa,Bournemouth,Brentford,Brighton,Burnley,Chelsea,Crystal Palace,Everton,Fulham,Leeds,Liverpool,Man City,Man United,Newcastle,N. Forest,Sunderland,Tottenham,West Ham,Wolves',',')),
(1,string_to_array('Real Madrid,Man City,Bayern,PSG,Inter,Arsenal,Barcelona,Liverpool,Dortmund,Juventus,Atlético,Benfica,Porto,Milan,Napoli,Ajax',',')),
(2,string_to_array('Tana,Toamasina,Mahajanga,Fianarantsoa,Toliara,Antsiranana,Antsirabe,Morondava,Sambava,Manakara,Ambositra,Nosy Be',',')),
(3,string_to_array('France,Brésil,Argentine,Espagne,Angleterre,Allemagne,Portugal,Pays-Bas,Maroc,Japon,Belgique,Croatie,Uruguay,États-Unis,Mexique,Sénégal',',')),
(4,string_to_array('Maroc,Sénégal,Égypte,Nigeria,Algérie,Cameroun,Côte d’Ivoire,Ghana,Tunisie,Mali,Madagascar,Afrique du Sud,RD Congo,Burkina,Guinée,Zambie',',')),
(5,string_to_array('Inter,Milan,Juventus,Napoli,Roma,Lazio,Atalanta,Fiorentina,Bologna,Torino,Udinese,Genoa,Cagliari,Parma,Como,Lecce,Verona,Sassuolo,Pisa,Cremonese',',')),
(6,string_to_array('Barcelona,Real Madrid,Atlético,Athletic,Villarreal,Betis,Sevilla,Valencia,Sociedad,Celta,Osasuna,Getafe,Girona,Rayo,Mallorca,Espanyol,Alavés,Elche,Levante,Oviedo',',')),
(7,string_to_array('PSG,Marseille,Monaco,Lyon,Lille,Nice,Lens,Rennes,Strasbourg,Toulouse,Brest,Nantes,Auxerre,Angers,Le Havre,Metz,Lorient,Paris FC',',')),
(8,string_to_array('Bayern,Dortmund,Leverkusen,Leipzig,Stuttgart,Francfort,Fribourg,Mayence,Wolfsburg,Gladbach,Brême,Augsbourg,Hoffenheim,Union Berlin,St. Pauli,Heidenheim,Cologne,Hambourg',',')),
(9,string_to_array('Benfica,Porto,Sporting,Braga,Guimarães,Famalicão,Gil Vicente,Moreirense,Rio Ave,Arouca,Estoril,Casa Pia,Santa Clara,Nacional,Estrela,AVS,Tondela,Alverca',',')) on conflict(id) do update set teams=excluded.teams;
create table if not exists public.mb_v_matches(l int, r bigint, i int, h text, a text, x float8, y float8,
  s int[], hg int[], ag int[], odds jsonb, primary key(l,r,i));
create table if not exists public.mb_v_tickets(id bigint generated always as identity primary key, user_id uuid not null,
  legs jsonb not null, stake bigint not null, total numeric not null, payout bigint not null default 0,
  status text not null default 'pending', created_at timestamptz not null default now());
alter table public.mb_v_leagues enable row level security;
alter table public.mb_v_matches enable row level security;
alter table public.mb_v_tickets enable row level security;
revoke all on public.mb_v_leagues, public.mb_v_matches, public.mb_v_tickets from public, anon, authenticated;

create or replace function public.mb_v_res(h int,a int) returns int language sql immutable as $$ select case when h>a then 0 when h<a then 2 else 1 end $$;
create or replace function public.mb_v_win(g int,j int,h int,a int,x int,y int) returns boolean language sql immutable as $$
select case
 when g in (0,1,4,13,14) then j=case g when 0 then public.mb_v_res(h,a) when 1 then public.mb_v_res(x,y) when 4 then public.mb_v_res(h-x,a-y)
   when 13 then public.mb_v_res(h-1,a) else public.mb_v_res(h,a-1) end
 when g in (2,3) then (case when g=2 then public.mb_v_res(h,a) else public.mb_v_res(x,y) end) <> (array[2,1,0])[j+1]
 when g between 5 and 10 then (case g when 8 then x+y when 9 then h when 10 then a else h+a end > case g when 6 then 2.5 when 7 then 3.5 else 1.5 end) = (j=0)
 when g=11 then (h>0 and a>0) = (j=0)
 when g=12 then ((h+a)%2=0) = (j=0)
 when g=15 then public.mb_v_res(x,y)=j/3 and public.mb_v_res(h,a)=j%3
 else h||'-'||a = (array['0-0','1-0','0-1','1-1','2-0','0-2','2-1','1-2','2-2','3-0','0-3','3-1','1-3','3-2','2-3'])[j+1]
end $$;

create or replace function public.mb_v_goals(lambda float8) returns int language plpgsql volatile set search_path='' as $f$
declare u float8:=public.mb_rand(); k int:=0; p float8:=exp(-lambda); c float8:=exp(-lambda);
begin while u>c and k<5 loop k:=k+1; p:=p*lambda/k; c:=c+p; end loop; return k; end $f$;

create or replace function public.mb_v_fill(p_l int, p_r bigint) returns void language plpgsql security definer set search_path='' as $f$
declare t text[]; n int; k int; o text[]; i int; x float8; y float8; h1 int; a1 int; h2 int; a2 int;
begin
  perform pg_advisory_xact_lock(hashtext('mbv'), p_l);
  if exists(select 1 from public.mb_v_matches where l=p_l and r=p_r) then return; end if;
  select teams into t from public.mb_v_leagues where id=p_l; n:=array_length(t,1); k:=p_r%(n-1); o:=array[t[1]];
  for i in 0..n-2 loop o:=o||t[2+((i-k+n-1)%(n-1))]; end loop;
  for i in 0..n/2-1 loop
    x:=0.8+public.mb_rand()*1.1; y:=0.6+public.mb_rand();
    h1:=public.mb_v_goals(x*0.45); a1:=public.mb_v_goals(y*0.45); h2:=public.mb_v_goals(x*0.55); a2:=public.mb_v_goals(y*0.55);
    insert into public.mb_v_matches values(p_l,p_r,i,o[i+1],o[n-i],x,y,array[h1+h2,a1+a2,h1,a1],
      array(select 1+floor(public.mb_rand()*44)::int from generate_series(1,h1)) || array(select 46+floor(public.mb_rand()*44)::int from generate_series(1,h2)),
      array(select 1+floor(public.mb_rand()*44)::int from generate_series(1,a1)) || array(select 46+floor(public.mb_rand()*44)::int from generate_series(1,a2)), null);
  end loop;
end $f$;

create or replace function public.mb_v_price(p_l int, p_r bigint) returns void language plpgsql security definer set search_path='' as $f$
declare m record;
begin
  for m in select * from public.mb_v_matches where l=p_l and r=p_r and odds is null for update loop
    with p as (select k, exp(-m.x*0.45)*power(m.x*0.45,k)/factorial(k) a, exp(-m.y*0.45)*power(m.y*0.45,k)/factorial(k) b,
        exp(-m.x*0.55)*power(m.x*0.55,k)/factorial(k) c, exp(-m.y*0.55)*power(m.y*0.55,k)/factorial(k) d from generate_series(0,5) k),
    grid as materialized (select p1.a*p2.b*p3.c*p4.d w, p1.k+p3.k h, p2.k+p4.k a, p1.k x, p2.k y from p p1, p p2, p p3, p p4),
    keys as (select g-1 g, j from unnest(array[3,3,3,3,3,2,2,2,2,2,2,2,2,3,3,9,15]) with ordinality u(c,g), generate_series(0,c-1) j),
    q as (select g,j, coalesce(sum(w) filter(where public.mb_v_win(g::int,j,h,a,x,y)),0)/sum(w) pr from keys, grid group by g,j)
    update public.mb_v_matches set odds=(select jsonb_object_agg(g||'|'||j, least(100,greatest(1.01,floor(92/greatest(pr,0.0001)::numeric)/100))) from q)
      where l=m.l and r=m.r and i=m.i;
  end loop;
end $f$;

create or replace function public.mb_v_settle() returns void language plpgsql security definer set search_path='' as $f$
declare t record; g jsonb; m public.mb_v_matches%rowtype; cur bigint:=floor(extract(epoch from now())/120); won boolean; legs jsonb; pay bigint;
begin
  for t in select * from public.mb_v_tickets where status='pending' for update skip locked loop
    continue when exists(select 1 from jsonb_array_elements(t.legs) e where (e->>'r')::bigint>=cur);
    won:=true; legs:='[]';
    for g in select * from jsonb_array_elements(t.legs) loop
      select * into m from public.mb_v_matches where l=(g->>'l')::int and r=(g->>'r')::bigint and i=(g->>'i')::int;
      won:=won and public.mb_v_win((g->>'g')::int,(g->>'j')::int,m.s[1],m.s[2],m.s[3],m.s[4]);
      legs:=legs||(g||jsonb_build_object('s',to_jsonb(m.s)));
    end loop;
    pay:=case when won then least(floor(t.stake*t.total),10000000) else 0 end;
    update public.mb_v_tickets set status=case when won then 'won' else 'lost' end, payout=pay, legs=mb_v_settle.legs where id=t.id;
    if pay>0 then update public.cash_wallets set balance=balance+pay, updated_at=now() where user_id=t.user_id; end if;
  end loop;
end $f$;

create or replace function public.mb_v_state(p_league int, p_slot bigint default null) returns jsonb language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); e float8:=extract(epoch from clock_timestamp()); cur bigint; minute int; k int;
begin
  if u is null then raise exception 'Authentification requise.'; end if;
  cur:=floor(e/120); minute:=least(90,floor((e-cur*120)*0.82));
  if p_league between 0 and 9 then
    for k in 0..6 loop perform public.mb_v_fill(p_league,cur+k); end loop;
    if p_slot between cur+1 and cur+6 then perform public.mb_v_price(p_league,p_slot); end if;
  end if;
  perform public.mb_v_settle();
  return jsonb_build_object('now',e*1000,
   'bal',(select coalesce(balance,0) from public.cash_wallets where user_id=u),
   'matches',(select coalesce(jsonb_agg(jsonb_build_object('id',l||'|'||r||'|'||i,'r',r,'h',h,'a',a,
       'odds',case when r>cur then odds end,
       's',case when r<cur then to_jsonb(s) end,
       'hg',case when r<=cur then to_jsonb(array(select t from unnest(hg) t where r<cur or t<=minute order by t)) end,
       'ag',case when r<=cur then to_jsonb(array(select t from unnest(ag) t where r<cur or t<=minute order by t)) end) order by r,i),'[]')
     from public.mb_v_matches where l=p_league and r>=cur-20),
   'tickets',(select coalesce(jsonb_agg(to_jsonb(z)),'[]') from (select id,legs,stake,total,payout,status from public.mb_v_tickets where user_id=u order by id desc limit 30) z));
end $f$;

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
    if not found or m.r*120<=extract(epoch from clock_timestamp())+3 then raise exception 'Un match a déjà commencé.'; end if;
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

revoke all on function public.mb_v_fill(int,bigint), public.mb_v_price(int,bigint), public.mb_v_settle(), public.mb_v_state(int,bigint), public.mb_v_bet(jsonb,bigint) from public, anon, authenticated;
grant execute on function public.mb_v_state(int,bigint), public.mb_v_bet(jsonb,bigint) to authenticated;
commit;
