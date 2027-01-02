-- Le serveur fait avancer les tours. Relançable. À exécuter après 39-realtime.sql.
create or replace function public.mb_crash_tick_rt() returns int
language plpgsql security definer set search_path='' as $f$
declare g text; r public.mb_crash_rounds; due timestamptz; nxt timestamptz;
begin
  for g in select game from public.mb_crash_games where active
           union select game from public.mb_crash_rounds where not settled order by 1 loop
    begin
      r:=public.mb_crash_advance(g);
      due:=case when r.settled then r.ends_at+interval '5 seconds'
                when clock_timestamp()<r.starts_at then r.starts_at else r.ends_at end;
      nxt:=least(coalesce(nxt,due),due);
    exception when others then raise warning 'tick %: %',g,sqlerrm; end;
  end loop;
  -- Purge occasionnelle des tours sans aucune mise, vieux de plus d'un jour.
  if random()<0.002 then
    delete from public.mb_crash_rounds x where x.settled and x.ends_at<now()-interval '1 day'
      and not exists(select 1 from public.mb_crash_bets b where b.round_id=x.id);
  end if;
  return greatest(50,least(500,coalesce(extract(epoch from (nxt-clock_timestamp()))*1000,500)))::int;
end $f$;
revoke all on function public.mb_crash_tick_rt() from public, anon, authenticated;
grant execute on function public.mb_crash_tick_rt() to service_role;
do $$ declare t text; op text; begin
  foreach t in array array['mb_chat_reactions','mb_news','mb_promo'] loop
    foreach op in array array['insert','update','delete'] loop
      execute format('drop trigger if exists mb_rt_%s on public.%I', op, t);
      execute format('create trigger mb_rt_%s after %s on public.%I referencing %s table as changed for each statement execute function public.mb_rt_signal()',
        op, op, t, case when op='delete' then 'old' else 'new' end);
    end loop;
  end loop;
end $$;
