-- MadBetMG : matchs en double et codes coupon fixes. À exécuter une fois dans Supabase (SQL Editor), après le script 35.
begin;
-- Nom d'équipe simplifié : « Arsenal FC » et « Arsenal » désignent la même équipe.
create or replace function public.mb_team_key(t text) returns text language sql immutable set search_path='' as $f$
  select regexp_replace(regexp_replace(regexp_replace(
    translate(lower(coalesce(t,'')),'àáâãäåçèéêëìíîïñòóôõöùúûüýÿ','aaaaaaceeeeiiiinooooouuuuyy'),
    '\mutd\M','united','g'),'\m(fc|afc|cf|sc|ac|as|club)\M','','g'),'[^a-z0-9]+','','g') $f$;

-- La liste n'affiche qu'une fois chaque match réel (la fiche la plus récente).
create or replace function public.mb_sport_list(p_kind text) returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if auth.uid() is null then raise exception 'Authentification requise.'; end if;
  if p_kind='virtual' then perform public.mb_virtual_fill(); end if;
  perform public.mb_sport_settle();
  return jsonb_build_object(
   'open',(select coalesce(jsonb_agg(to_jsonb(x) order by x.starts,x.league),'[]') from (
     select id,league,home,away,starts,odds from public.mb_matches m
     where m.kind=p_kind and m.starts>now() and not m.void and (p_kind<>'foot' or not exists(
       select 1 from public.mb_matches d where d.kind=m.kind and d.id>m.id and not d.void
         and d.starts between m.starts-interval '12 hours' and m.starts+interval '12 hours'
         and public.mb_team_key(d.home)=public.mb_team_key(m.home) and public.mb_team_key(d.away)=public.mb_team_key(m.away)))
     order by m.starts limit 500) x),
   'results',(select coalesce(jsonb_agg(to_jsonb(y)),'[]') from (select home,away,sh,sa from public.mb_matches
     where kind=p_kind and case when kind='virtual' then now()>=starts+interval '60 seconds' else done end order by starts desc limit 8) y));
end $f$;

-- La synchronisation met à jour le match existant au lieu d'en créer un second.
create or replace function public.mb_foot_sync(p_rows jsonb) returns void language plpgsql security definer set search_path='' as $f$
declare r jsonb; e bigint;
begin
  for r in select * from jsonb_array_elements(p_rows) loop
    e:=(r->>'ext')::bigint;
    if not exists(select 1 from public.mb_matches where ext=e) then
      select m.ext into e from public.mb_matches m where m.kind='foot' and m.ext is not null
        and m.starts between (r->>'starts')::timestamptz-interval '12 hours' and (r->>'starts')::timestamptz+interval '12 hours'
        and public.mb_team_key(m.home)=public.mb_team_key(r->>'home') and public.mb_team_key(m.away)=public.mb_team_key(r->>'away')
        order by m.id desc limit 1;
      e:=coalesce(e,(r->>'ext')::bigint);
    end if;
    if r->'odds' is not null and r->'odds'<>'null'::jsonb then
      insert into public.mb_matches(kind,ext,league,home,away,starts,odds)
      values('foot',e,r->>'league',r->>'home',r->>'away',(r->>'starts')::timestamptz,r->'odds')
      on conflict(ext) do update set odds=excluded.odds, starts=excluded.starts where public.mb_matches.starts>now();
    end if;
    update public.mb_matches set starts=(r->>'starts')::timestamptz, sh=(r->>'sh')::int, sa=(r->>'sa')::int,
      done=(r->>'done')::boolean, void=(r->>'void')::boolean where ext=e and not done;
  end loop;
  perform public.mb_sport_settle();
end $f$;

-- Code coupon : même joueur + mêmes choix = même code. Un autre joueur reçoit son propre code.
create or replace function public.mb_coupon_create(p_picks jsonb) returns text language plpgsql security definer set search_path='' as $f$
declare c text; u uuid:=auth.uid(); n jsonb;
begin
  if u is null or jsonb_array_length(p_picks) not between 1 and 15 then raise exception 'Compte : 1 à 15 sélections.'; end if;
  select jsonb_agg(jsonb_build_object('id',(e->>'id')::bigint,'pick',e->>'pick') order by (e->>'id')::bigint, e->>'pick')
    into n from jsonb_array_elements(p_picks) e;
  perform pg_advisory_xact_lock(hashtext('mb_coupon'||u::text));
  select code into c from public.mb_coupons where user_id=u and picks=n order by created_at limit 1;
  if c is not null then return c; end if;
  if (select count(*) from public.mb_coupons where user_id=u and created_at>now()-interval '1 hour')>=20 then raise exception 'Compte : trop de codes, réessayez plus tard.'; end if;
  loop
    c:='MB'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
    insert into public.mb_coupons(code,user_id,picks) values(c,u,n) on conflict(code) do nothing;
    exit when found;
  end loop;
  return c;
end $f$;

-- Un code émis ne peut plus être modifié.
create or replace function public.mb_coupon_fixed() returns trigger language plpgsql set search_path='' as $f$
begin raise exception 'Un code coupon ne peut pas être modifié.'; end $f$;
drop trigger if exists mb_coupon_fixed on public.mb_coupons;
create trigger mb_coupon_fixed before update on public.mb_coupons for each row execute function public.mb_coupon_fixed();

revoke all on function public.mb_team_key(text), public.mb_coupon_fixed() from public, anon, authenticated;
revoke all on function public.mb_sport_list(text), public.mb_coupon_create(jsonb) from public, anon;
grant execute on function public.mb_sport_list(text), public.mb_coupon_create(jsonb) to authenticated;
revoke all on function public.mb_foot_sync(jsonb) from public, anon, authenticated;
grant execute on function public.mb_foot_sync(jsonb) to service_role;
commit;
