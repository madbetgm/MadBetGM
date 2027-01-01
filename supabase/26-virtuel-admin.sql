-- Après 25. Rejouable. Cotes virtuelles rapides + tableau de bord admin + compte admin.
begin;
-- Cotes : on regroupe la grille des scores au lieu de la parcourir pour chaque choix.
create or replace function public.mb_v_price(p_l int, p_r bigint) returns void language plpgsql security definer set search_path='' as $f$
declare m record;
begin
  for m in select * from public.mb_v_matches where l=p_l and r=p_r and odds is null for update loop
    with p as (select k, exp(-m.x*0.45)*power(m.x*0.45,k)/factorial(k) a, exp(-m.y*0.45)*power(m.y*0.45,k)/factorial(k) b,
        exp(-m.x*0.55)*power(m.x*0.55,k)/factorial(k) c, exp(-m.y*0.55)*power(m.y*0.55,k)/factorial(k) d from generate_series(0,5) k),
    grid as materialized (select p1.a*p2.b*p3.c*p4.d w, p1.k+p3.k h, p2.k+p4.k a, p1.k x, p2.k y from p p1, p p2, p p3, p p4),
    src as materialized (
      select 0 t, h, a, 0 x, 0 y, sum(w) w from grid group by h,a
      union all select 1, 0, 0, x, y, sum(w) from grid group by x,y
      union all select 2, h-x, a-y, 0, 0, sum(w) from grid group by h-x,a-y),
    keys as (select g-1 g, j from unnest(array[3,3,3,3,3,2,2,2,2,2,2,2,2,3,3,9,15]) with ordinality u(c,g), generate_series(0,c-1) j),
    q as (
      select k.g, k.j, coalesce(sum(s.w) filter(where public.mb_v_win(k.g::int,k.j,s.h,s.a,s.x,s.y)),0)/sum(s.w) pr
        from keys k join src s on s.t=case when k.g in (1,3,8) then 1 when k.g=4 then 2 else 0 end
        where k.g<>15 group by k.g,k.j
      union all
      select k.g, k.j, coalesce(sum(s.w) filter(where public.mb_v_res(s.x,s.y)=k.j/3 and public.mb_v_res(s.h,s.a)=k.j%3),0)/sum(s.w)
        from keys k cross join grid s where k.g=15 group by k.g,k.j)
    update public.mb_v_matches set odds=(select jsonb_object_agg(g||'|'||j, least(100,greatest(1.01,floor(92/greatest(pr,0.0001)::numeric)/100))) from q)
      where l=m.l and r=m.r and i=m.i;
  end loop;
end $f$;

create or replace function public.mb_admin_dashboard() returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  return jsonb_build_object(
   'totals',(select jsonb_build_object(
      'Joueurs',(select count(*) from public.profiles),
      'Soldes des joueurs (Ar)',(select coalesce(sum(balance),0) from public.cash_wallets),
      'Dépôts validés (Ar)',(select coalesce(sum(amount),0) from public.cash_transactions where kind='deposit' and status='approved'),
      'Retraits validés (Ar)',(select coalesce(sum(amount),0) from public.cash_transactions where kind='withdrawal' and status='approved'))),
   'games',(select coalesce(jsonb_agg(to_jsonb(g)),'[]') from (
      select name, count(*) bets, sum(stake) staked, sum(payout) paid from (
        select 'Crash' name, stake, payout from public.mb_crash_bets
        union all select 'Casino', stake, payout from public.mb_casino_plays
        union all select 'Grattage', stake, payout from public.mb_scratch_plays
        union all select 'Keno', stake, coalesce(payout,0) from public.mb_keno_bets
        union all select 'Virtuel', stake, payout from public.mb_v_tickets
        union all select 'Football', stake, payout from public.mb_tickets) b group by name order by name) g),
   'players',(select coalesce(jsonb_agg(to_jsonb(p)),'[]') from (
      select pr.user_id id, pr.full_name, ph.phone, w.balance, pr.is_suspended, pr.role, pr.created_at
      from public.profiles pr left join public.cash_wallets w using(user_id) left join public.mb_phones ph using(user_id)
      order by pr.created_at desc limit 200) p),
   'history',(select coalesce(jsonb_agg(to_jsonb(h)),'[]') from (
      select t.kind, t.method, t.amount, t.status, t.reference, t.created_at, p.full_name
      from public.cash_transactions t join public.profiles p using(user_id) order by t.id desc limit 50) h),
   'switches',(select coalesce(jsonb_agg(to_jsonb(s) order by s.game),'[]') from (
      select game, active from public.mb_crash_games union all select game, active from public.mb_instant_games) s));
end $f$;

create or replace function public.mb_admin_suspend(p_user uuid,p_on boolean) returns void language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  update public.profiles set is_suspended=p_on where user_id=p_user and role<>'admin';
end $f$;
create or replace function public.mb_admin_game(p_game text,p_on boolean) returns void language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  update public.mb_crash_games set active=p_on where game=p_game;
  update public.mb_instant_games set active=p_on where game=p_game;
end $f$;
create or replace function public.mb_admin_news(p_title text,p_body text) returns void language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  if btrim(coalesce(p_title,''))='' then raise exception 'Titre obligatoire.'; end if;
  insert into public.mb_news(title,body) values(btrim(p_title),coalesce(p_body,''));
end $f$;
revoke all on function public.mb_admin_dashboard(), public.mb_admin_suspend(uuid,boolean), public.mb_admin_game(text,boolean), public.mb_admin_news(text,text) from public, anon;
grant execute on function public.mb_admin_dashboard(), public.mb_admin_suspend(uuid,boolean), public.mb_admin_game(text,boolean), public.mb_admin_news(text,text) to authenticated;

-- Compte admin : +261 38 39 551 05 (le compte doit déjà être inscrit).
update public.profiles set role='admin', is_suspended=false
 where user_id=(select user_id from public.mb_phones where phone='383955105');
commit;
-- Doit afficher une ligne.
select p.full_name, p.role from public.profiles p join public.mb_phones t using(user_id) where t.phone='383955105';
