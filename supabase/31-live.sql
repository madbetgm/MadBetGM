-- 31 : paris live (réservé au serveur) et fermeture du Keno. Après 30, rejouable.
begin;
insert into public.mb_instant_games(game,active) values('keno',true) on conflict do nothing;
create or replace function public.mb_keno_guard() returns trigger language plpgsql security definer set search_path='' as $f$
begin
  if not coalesce((select active from public.mb_instant_games where game='keno'),false) then raise exception 'Jeu désactivé.'; end if;
  return new;
end $f$;
drop trigger if exists mb_guard on public.mb_keno_bets;
create trigger mb_guard before insert on public.mb_keno_bets for each row execute function public.mb_keno_guard();

create or replace function public.mb_live_bet(p_user uuid,p_ext bigint,p_league text,p_home text,p_away text,p_starts timestamptz,p_pick text,p_odd numeric,p_stake bigint)
returns void language plpgsql security definer set search_path='' as $f$
declare m public.mb_matches%rowtype;
begin
  if not exists(select 1 from public.profiles where user_id=p_user and not is_suspended) then raise exception 'Compte introuvable ou suspendu.'; end if;
  if p_stake is null or p_stake<500 or p_stake>50000 then raise exception 'Mise live : 500 à 50 000 Ar.'; end if;
  if p_pick not in ('1','X','2','+2.5','-2.5') or p_odd is null or p_odd<=1 or p_odd>30 then raise exception 'Cote indisponible.'; end if;
  insert into public.mb_matches(kind,ext,league,home,away,starts,odds) values('foot',p_ext,p_league,p_home,p_away,p_starts,'{}') on conflict(ext) do nothing;
  select * into m from public.mb_matches where ext=p_ext;
  if m.done or m.void then raise exception 'Match terminé.'; end if;
  update public.cash_wallets set balance=balance-p_stake, updated_at=now() where user_id=p_user and balance>=p_stake;
  if not found then raise exception 'Solde insuffisant.'; end if;
  if (select count(*) from public.mb_tickets where user_id=p_user and status='pending' and picks->0->>'id'=m.id::text and picks->0->>'live'='1')>=3
    then raise exception 'Mise limitée : 3 paris live par match.'; end if;
  insert into public.mb_tickets(user_id,picks,stake,total)
  values(p_user,jsonb_build_array(jsonb_build_object('id',m.id,'pick',p_pick,'odd',p_odd,'live','1','match',p_home||' – '||p_away||' (live)')),p_stake,p_odd);
end $f$;
revoke all on function public.mb_live_bet(uuid,bigint,text,text,text,timestamptz,text,numeric,bigint) from public, anon, authenticated;
grant execute on function public.mb_live_bet(uuid,bigint,text,text,text,timestamptz,text,numeric,bigint) to service_role;
commit;
