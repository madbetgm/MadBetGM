-- Correctif : règlement des tickets virtuels. Rejouable.
create or replace function public.mb_v_settle() returns void language plpgsql security definer set search_path='' as $f$
declare t record; g jsonb; m public.mb_v_matches%rowtype; cur bigint:=floor(extract(epoch from now())/120); won boolean; v_legs jsonb; pay bigint;
begin
  for t in select * from public.mb_v_tickets where status='pending' for update skip locked loop
    continue when exists(select 1 from jsonb_array_elements(t.legs) e where (e->>'r')::bigint>=cur);
    won:=true; v_legs:='[]';
    for g in select * from jsonb_array_elements(t.legs) loop
      select * into m from public.mb_v_matches where l=(g->>'l')::int and r=(g->>'r')::bigint and i=(g->>'i')::int;
      won:=won and public.mb_v_win((g->>'g')::int,(g->>'j')::int,m.s[1],m.s[2],m.s[3],m.s[4]);
      v_legs:=v_legs||(g||jsonb_build_object('s',to_jsonb(m.s)));
    end loop;
    pay:=case when won then least(floor(t.stake*t.total),10000000) else 0 end;
    update public.mb_v_tickets set status=case when won then 'won' else 'lost' end, payout=pay, legs=v_legs where id=t.id;
    if pay>0 then update public.cash_wallets set balance=balance+pay, updated_at=now() where user_id=t.user_id; end if;
  end loop;
end $f$;
-- Règle tout de suite les tickets en attente.
select public.mb_v_settle();
