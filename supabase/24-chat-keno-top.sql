-- À exécuter une fois dans Supabase (SQL Editor), après les scripts précédents (dont 13-id-masque et 23).
-- Chat complet (avatar, ID, date, ticket vérifié) et Top 5 du Keno.
begin;
create table if not exists public.mb_avatars(user_id uuid primary key, avatar int not null check (avatar between 0 and 19));
alter table public.mb_avatars enable row level security;
revoke all on public.mb_avatars from public, anon, authenticated;
alter table public.mb_crash_chat add column if not exists card jsonb;

create or replace function public.mb_avatar_set(p_avatar int) returns void
language plpgsql security definer set search_path='' as $f$
begin
  if auth.uid() is null then raise exception 'Authentification requise.'; end if;
  insert into public.mb_avatars(user_id,avatar) values(auth.uid(),p_avatar)
  on conflict (user_id) do update set avatar=excluded.avatar;
end $f$;

create or replace function public.mb_chat_list(p_game text) returns jsonb
language plpgsql security definer set search_path='' as $f$
begin
  if auth.uid() is null then raise exception 'Authentification requise.'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(y) order by y.id),'[]') from (
    select c.id, public.mb_public_id(c.user_id) as player, coalesce(a.avatar,0) as avatar, c.body, c.card,
           c.created_at as at, c.user_id=auth.uid() as mine
    from public.mb_crash_chat c left join public.mb_avatars a on a.user_id=c.user_id
    where c.game=p_game order by c.id desc limit 30) y);
end $f$;

-- Partage d'un ticket : le serveur relit la mise, le texte envoyé par le joueur n'est jamais cru.
create or replace function public.mb_chat_ticket(p_game text,p_bet uuid) returns void
language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); v jsonb;
begin
  if not exists(select 1 from public.profiles where user_id=u and coalesce(is_suspended,false)=false) then
    raise exception 'Compte introuvable ou suspendu.'; end if;
  select jsonb_build_object('game',r.game,'round_no',r.round_no,'stake',b.stake,'status',b.status,'multiplier',b.multiplier,
           'payout',b.payout,'point',case when r.settled then r.point end,'at',b.created_at) into v
    from public.mb_crash_bets b join public.mb_crash_rounds r on r.id=b.round_id
   where b.id=p_bet and b.user_id=u and b.status in ('won','lost');
  if v is null then raise exception 'Ticket introuvable dans votre historique, ou tour pas encore terminé.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('mb-chat:'||u,0));
  if exists(select 1 from public.mb_crash_chat where user_id=u and created_at>clock_timestamp()-interval '3 seconds') then
    raise exception 'Patientez avant d’envoyer un autre message.'; end if;
  insert into public.mb_crash_chat(game,user_id,body,card,created_at) values(p_game,u,'Ticket vérifié',v,clock_timestamp());
end $f$;

-- « Mes mises » avec la référence du ticket, la date réelle et la fin du tour (si terminé).
create or replace function public.mb_crash_lists(p_game text) returns jsonb
language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid();
begin
  if u is null then raise exception 'Authentification requise.'; end if;
  return jsonb_build_object(
   'mine',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select b.id as bet_id,b.created_at as at,r.round_no,b.stake,b.status,b.multiplier,b.payout,
       case when r.settled then r.point end as point
     from public.mb_crash_bets b join public.mb_crash_rounds r on r.id=b.round_id
     where b.user_id=u and r.game=p_game order by b.created_at desc limit 30) x),
   'top',(select coalesce(jsonb_agg(to_jsonb(y)),'[]') from (select public.mb_public_id(b.user_id) as player,b.stake,b.multiplier,b.payout
     from public.mb_crash_bets b join public.mb_crash_rounds r on r.id=b.round_id
     where r.game=p_game and b.status='won' and b.created_at>now()-interval '1 day' order by b.payout desc limit 20) y));
end $f$;

-- Les 5 meilleurs d'un tirage Keno déjà effectué (un ticket par joueur, ID masqué).
create or replace function public.mb_keno_top(p_no bigint) returns jsonb
language plpgsql security definer set search_path='' as $f$
begin
  if auth.uid() is null then raise exception 'Connectez-vous.'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by t.hits desc,t.payout desc),'[]') from (
    select * from (
      select distinct on (k.user_id) k.user_id, public.mb_public_id(k.user_id) as player, coalesce(a.avatar,0) as avatar,
             k.picks, k.hits, k.payout
      from public.mb_keno_bets k left join public.mb_avatars a on a.user_id=k.user_id
      where k.no=p_no and k.hits is not null
      order by k.user_id, k.hits desc, k.payout desc) best
    order by hits desc, payout desc limit 5) t);
end $f$;

revoke all on function public.mb_avatar_set(int), public.mb_chat_list(text), public.mb_chat_ticket(text,uuid), public.mb_crash_lists(text), public.mb_keno_top(bigint) from public, anon;
grant execute on function public.mb_avatar_set(int), public.mb_chat_list(text), public.mb_chat_ticket(text,uuid), public.mb_crash_lists(text), public.mb_keno_top(bigint) to authenticated;
commit;
