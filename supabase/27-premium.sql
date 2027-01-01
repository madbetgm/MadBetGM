-- Après 26. Rejouable. ID masqué, chat (15 + réactions + modération), résultats virtuels paginés, admin complet.
begin;
create or replace function public.mb_public_id(u uuid) returns text language sql immutable set search_path='' as
$f$ select substr(n,1,1)||'*****'||substr(n,7,1) from
  (select '1'||lpad((((('x'||substr(md5(u::text),1,12))::bit(48)::bigint) % 1000000))::text,6,'0') as n) x $f$;
revoke all on function public.mb_public_id(uuid) from public, anon, authenticated;
create or replace function public.mb_my_id() returns text language sql stable security definer set search_path='' as
$f$ select public.mb_public_id(auth.uid()) $f$;

create table if not exists public.mb_chat_reactions(message_id bigint not null references public.mb_crash_chat on delete cascade,
  user_id uuid not null, emoji text not null check (emoji in ('👍','❤️','😂','🔥','👏','🎉')), primary key(message_id,user_id,emoji));
alter table public.mb_chat_reactions enable row level security;
revoke all on public.mb_chat_reactions from public, anon, authenticated;

create or replace function public.mb_chat_list(p_game text) returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if auth.uid() is null then raise exception 'Authentification requise.'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(y) order by y.id),'[]') from (
    select c.id, public.mb_public_id(c.user_id) as player, coalesce(a.avatar,0) as avatar, c.body, c.card,
      c.created_at as at, c.user_id=auth.uid() as mine,
      (select coalesce(jsonb_object_agg(r.emoji,r.n),'{}') from (select emoji,count(*) n from public.mb_chat_reactions where message_id=c.id group by emoji) r) as reactions,
      (select coalesce(jsonb_agg(emoji),'[]') from public.mb_chat_reactions where message_id=c.id and user_id=auth.uid()) as myr
    from public.mb_crash_chat c left join public.mb_avatars a on a.user_id=c.user_id
    where c.game=p_game order by c.id desc limit 15) y);
end $f$;

create or replace function public.mb_chat_react(p_game text,p_id bigint,p_emoji text) returns void language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid();
begin
  if not exists(select 1 from public.profiles where user_id=u and not is_suspended) then raise exception 'Compte introuvable ou suspendu.'; end if;
  if p_id not in (select id from public.mb_crash_chat where game=p_game order by id desc limit 15) then raise exception 'Message indisponible.'; end if;
  delete from public.mb_chat_reactions where message_id=p_id and user_id=u and emoji=p_emoji;
  if not found then insert into public.mb_chat_reactions values(p_id,u,p_emoji); end if;
end $f$;

-- L'ancienne liste renvoyait 30 messages : 15 aussi.
do $$ begin execute replace(pg_get_functiondef('public.mb_crash_extra(text)'::regprocedure),'limit 30) y','limit 15) y'); end $$;
do $$ begin execute replace(pg_get_functiondef('public.mb_sport_list(text)'::regprocedure),'limit 60) x','limit 500) x'); end $$;

create or replace function public.mb_v_results(p_league int,p_page int default 0,p_date date default null,p_time time default null)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare cur bigint:=floor(extract(epoch from now())/120); lo bigint:=0; hi bigint; k int; v jsonb; more boolean;
begin
  if auth.uid() is null then raise exception 'Authentification requise.'; end if;
  if p_league is null or p_league not between 0 and 9 then raise exception 'Compétition inconnue.'; end if;
  hi:=cur-1;
  if p_date is not null then
    lo:=ceil(extract(epoch from (p_date::timestamp at time zone 'Indian/Antananarivo'))/120);
    hi:=least(hi, floor(extract(epoch from ((p_date+coalesce(p_time,time '23:59')) at time zone 'Indian/Antananarivo'))/120)::bigint);
  elsif coalesce(p_page,0)=0 then
    for k in 1..5 loop perform public.mb_v_fill(p_league,cur-k); end loop;
  end if;
  with r as (select distinct r from public.mb_v_matches where l=p_league and r between lo and hi
             order by r desc offset greatest(coalesce(p_page,0),0)*5 limit 6),
       n as (select r, row_number() over(order by r desc) i from r)
  select coalesce(jsonb_agg(jsonb_build_object('r',n.r,'matches',(select jsonb_agg(jsonb_build_object('h',m.h,'a',m.a,'s',m.s) order by m.i)
           from public.mb_v_matches m where m.l=p_league and m.r=n.r)) order by n.r desc) filter (where n.i<=5),'[]'),
         count(*)>5 into v,more from n;
  return jsonb_build_object('rounds',v,'more',more);
end $f$;

create or replace function public.mb_admin_chat(p_before bigint default null) returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(y) order by y.id desc),'[]') from (
    select c.id,c.game,c.body,c.card,c.created_at,p.full_name,public.mb_public_id(c.user_id) as player
    from public.mb_crash_chat c left join public.profiles p on p.user_id=c.user_id
    where p_before is null or c.id<p_before order by c.id desc limit 50) y);
end $f$;
create or replace function public.mb_admin_chat_delete(p_id bigint) returns void language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  delete from public.mb_crash_chat where id=p_id;
end $f$;
create or replace function public.mb_admin_bonus(p_user uuid,p_title text,p_amount bigint) returns void language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  if p_amount is null or p_amount<=0 or p_amount>2000000 or btrim(coalesce(p_title,''))='' then raise exception 'Titre et montant (1 à 2 000 000 Ar) obligatoires.'; end if;
  update public.cash_wallets set balance=balance+p_amount, updated_at=now() where user_id=p_user;
  if not found then raise exception 'Joueur introuvable.'; end if;
  insert into public.mb_bonus(user_id,title,amount) values(p_user,btrim(p_title),p_amount);
end $f$;
create or replace function public.mb_admin_news_list() returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(n) order by n.id desc),'[]') from (select * from public.mb_news order by id desc limit 30) n);
end $f$;
create or replace function public.mb_admin_news_delete(p_id bigint) returns void language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  delete from public.mb_news where id=p_id;
end $f$;

revoke all on function public.mb_my_id(), public.mb_chat_list(text), public.mb_chat_react(text,bigint,text), public.mb_v_results(int,int,date,time),
  public.mb_admin_chat(bigint), public.mb_admin_chat_delete(bigint), public.mb_admin_bonus(uuid,text,bigint), public.mb_admin_news_list(), public.mb_admin_news_delete(bigint) from public, anon;
grant execute on function public.mb_my_id(), public.mb_chat_list(text), public.mb_chat_react(text,bigint,text), public.mb_v_results(int,int,date,time),
  public.mb_admin_chat(bigint), public.mb_admin_chat_delete(bigint), public.mb_admin_bonus(uuid,text,bigint), public.mb_admin_news_list(), public.mb_admin_news_delete(bigint) to authenticated;
commit;
