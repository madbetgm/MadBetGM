begin;
create function public.mb_jeu_regler(p_user uuid,p_game text,p_choice text,p_stake bigint,p_payout bigint) returns bigint
language plpgsql security definer set search_path='' as $f$
declare v_bal bigint;
begin
  if not exists(select 1 from public.profiles where user_id=p_user and coalesce(is_suspended,false)=false) then raise exception 'Compte introuvable ou suspendu.'; end if;
  if p_stake is null or p_stake<1000 or p_stake>100000 or p_payout is null or p_payout<0 then raise exception 'Mise invalide.'; end if;
  update public.cash_wallets set balance=balance-p_stake+p_payout, updated_at=now() where user_id=p_user and balance>=p_stake returning balance into v_bal;
  if not found then raise exception 'Solde insuffisant.'; end if;
  insert into public.mb_casino_plays(user_id,game,choice,stake,result,payout) values(p_user,p_game,p_choice,p_stake,0,p_payout);
  return v_bal;
end $f$;
revoke all on function public.mb_jeu_regler(uuid,text,text,bigint,bigint) from public, anon, authenticated;
grant execute on function public.mb_jeu_regler(uuid,text,text,bigint,bigint) to service_role;
commit;
