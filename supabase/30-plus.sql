-- 30 : code coupon, promotions, service client, opérateur du dépôt, état des jeux. Après 29, rejouable.
begin;
create table if not exists public.mb_coupons(code text primary key, user_id uuid not null, picks jsonb not null, created_at timestamptz not null default now());
create table if not exists public.mb_promo(id int primary key check(id=1), min_deposit bigint not null default 5000, bonus bigint not null default 0);
insert into public.mb_promo(id) values(1) on conflict do nothing;
create table if not exists public.mb_welcome(user_id uuid primary key, amount bigint not null, created_at timestamptz not null default now());
create table if not exists public.mb_support(id bigint generated always as identity primary key, user_id uuid not null, from_admin boolean not null,
  body text not null, image text, seen boolean not null default false, created_at timestamptz not null default now());
alter table public.mb_coupons enable row level security; alter table public.mb_promo enable row level security;
alter table public.mb_welcome enable row level security; alter table public.mb_support enable row level security;
revoke all on public.mb_coupons, public.mb_promo, public.mb_welcome, public.mb_support from public, anon, authenticated;

create or replace function public.mb_coupon_create(p_picks jsonb) returns text language plpgsql security definer set search_path='' as $f$
declare c text;
begin
  if auth.uid() is null or jsonb_array_length(p_picks) not between 1 and 15 then raise exception 'Compte : 1 à 15 sélections.'; end if;
  if (select count(*) from public.mb_coupons where user_id=auth.uid() and created_at>now()-interval '1 hour')>=20 then raise exception 'Compte : trop de codes, réessayez plus tard.'; end if;
  c:='MB'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
  insert into public.mb_coupons(code,user_id,picks) values(c,auth.uid(),p_picks); return c;
end $f$;
-- Les matchs déjà commencés sont retirés ; les cotes sont celles du moment.
create or replace function public.mb_coupon_load(p_code text) returns jsonb language sql security definer set search_path='' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'pick',e->>'pick','league',m.league,'home',m.home,'away',m.away,'odds',m.odds)),'[]')
  from public.mb_coupons c, jsonb_array_elements(c.picks) e join public.mb_matches m on m.id=(e->>'id')::bigint
  where auth.uid() is not null and c.code=upper(btrim(p_code)) and m.starts>now() and not m.void and m.odds ? (e->>'pick') $f$;

create or replace function public.mb_promo_get() returns jsonb language sql security definer set search_path='' as $f$
  select jsonb_build_object('min',min_deposit,'bonus',bonus,
   'got',(select amount from public.mb_welcome where user_id=auth.uid()),
   'first',not exists(select 1 from public.cash_transactions where user_id=auth.uid() and kind='deposit' and status='approved')) from public.mb_promo $f$;
create or replace function public.mb_promo_set(p_min bigint,p_bonus bigint) returns void language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  if p_min is null or p_bonus is null or p_min<1000 or p_bonus<0 or p_bonus>2000000 then raise exception 'Montant invalide.'; end if;
  update public.mb_promo set min_deposit=p_min, bonus=p_bonus where id=1;
end $f$;
-- Bonus de bienvenue : premier dépôt validé, strictement supérieur au minimum, une seule fois.
create or replace function public.mb_welcome_apply() returns trigger language plpgsql security definer set search_path='' as $f$
declare p public.mb_promo%rowtype;
begin
  select * into p from public.mb_promo where id=1;
  if new.kind='deposit' and new.status='approved' and old.status<>'approved' and p.bonus>0 and new.amount>p.min_deposit
     and not exists(select 1 from public.cash_transactions where user_id=new.user_id and kind='deposit' and status='approved' and id<>new.id) then
    insert into public.mb_welcome(user_id,amount) values(new.user_id,p.bonus) on conflict do nothing;
    if found then
      update public.cash_wallets set balance=balance+p.bonus, updated_at=now() where user_id=new.user_id;
      insert into public.mb_bonus(user_id,title,amount) values(new.user_id,'Bonus de bienvenue',p.bonus);
    end if;
  end if;
  return new;
end $f$;
drop trigger if exists mb_welcome on public.cash_transactions;
create trigger mb_welcome after update on public.cash_transactions for each row execute function public.mb_welcome_apply();

-- Dépôt et retrait : seulement l'opérateur du numéro du compte.
create or replace function public.mb_op_guard() returns trigger language plpgsql security definer set search_path='' as $f$
declare tel text;
begin
  select phone into tel from public.mb_phones where user_id=new.user_id limit 1;
  if new.method is distinct from (case left(tel,2) when '34' then 'mvola' when '38' then 'mvola' when '33' then 'airtel' when '32' then 'orange' when '37' then 'orange' end)
    then raise exception 'Numéro du compte incompatible avec cet opérateur.'; end if;
  return new;
end $f$;
drop trigger if exists mb_op on public.cash_transactions;
create trigger mb_op before insert on public.cash_transactions for each row execute function public.mb_op_guard();

create or replace function public.mb_support_send(p_body text,p_image text default null,p_user uuid default null) returns void language plpgsql security definer set search_path='' as $f$
declare a boolean:=p_user is not null; u uuid:=coalesce(p_user,auth.uid());
begin
  if auth.uid() is null or (a and not public.klsbet_cash_is_admin()) then raise exception 'Compte non autorisé.'; end if;
  if btrim(coalesce(p_body,''))='' and p_image is null or length(coalesce(p_body,''))>1000 then raise exception 'Compte : écrivez un message (1000 caractères max).'; end if;
  if p_image is not null and (p_image !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or length(p_image)>700000) then raise exception 'Compte : image invalide.'; end if;
  if not a and (select count(*) from public.mb_support where user_id=u and not from_admin and created_at>now()-interval '1 hour')>=20 then raise exception 'Compte : trop de messages, patientez.'; end if;
  insert into public.mb_support(user_id,from_admin,body,image) values(u,a,btrim(coalesce(p_body,'')),p_image);
end $f$;
create or replace function public.mb_support_list(p_user uuid default null) returns jsonb language plpgsql security definer set search_path='' as $f$
declare a boolean:=p_user is not null; u uuid:=coalesce(p_user,auth.uid()); r jsonb;
begin
  if a and not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  update public.mb_support set seen=true where user_id=u and from_admin<>a and not seen;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.id),'[]') into r from (select * from public.mb_support where user_id=u order by id desc limit 30) x;
  return r;
end $f$;
create or replace function public.mb_support_threads() returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.last desc),'[]') from (
    select s.user_id, p.full_name, max(s.id) last, count(*) filter(where not s.seen and not s.from_admin) unread
    from public.mb_support s join public.profiles p using(user_id) group by 1,2 order by 3 desc limit 50) x);
end $f$;
create or replace function public.mb_support_unread() returns bigint language sql security definer set search_path='' as $f$
  select count(*) from public.mb_support where not seen and case when public.klsbet_cash_is_admin() then not from_admin else user_id=auth.uid() and from_admin end $f$;

-- Les « nouveaux jeux » deviennent pilotables ; les lignes existantes ne changent pas.
insert into public.mb_instant_games(game) values ('pf'),('roue'),('mines'),('plinko'),('hilo'),('dragon'),('andar'),('bacc'),('sicbo'),('craps'),('rus'),('slot3'),('slot5'),('loto'),('bingo'),('poker3') on conflict do nothing;
create or replace function public.mb_games_status() returns jsonb language sql security definer set search_path='' as $f$
  select coalesce(jsonb_object_agg(game,active),'{}') from (select game,active from public.mb_crash_games union all select game,active from public.mb_instant_games) g $f$;

revoke all on function public.mb_coupon_create(jsonb), public.mb_coupon_load(text), public.mb_promo_get(), public.mb_promo_set(bigint,bigint),
  public.mb_support_send(text,text,uuid), public.mb_support_list(uuid), public.mb_support_threads(), public.mb_support_unread(), public.mb_games_status() from public, anon;
grant execute on function public.mb_coupon_create(jsonb), public.mb_coupon_load(text), public.mb_promo_get(), public.mb_promo_set(bigint,bigint),
  public.mb_support_send(text,text,uuid), public.mb_support_list(uuid), public.mb_support_threads(), public.mb_support_unread() to authenticated;
grant execute on function public.mb_games_status() to anon, authenticated;
commit;
