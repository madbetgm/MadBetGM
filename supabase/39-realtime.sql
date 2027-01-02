-- Temps réel : signal vide (aucune donnée) quand des lignes changent. Relançable.
create or replace function public.mb_rt_signal() returns trigger
language plpgsql security definer set search_path='' as $f$
begin
  if exists(select 1 from changed) then
    begin perform realtime.send('{}'::jsonb, tg_table_name, 'mb', false);
    exception when others then null; end; -- un signal raté ne bloque jamais une mise
  end if;
  return null;
end $f$;
do $$ declare t text; op text; begin
  foreach t in array array['mb_crash_bets','mb_crash_rounds','mb_crash_chat','mb_crash_games','mb_matches','mb_support','mb_keno_bets','mb_keno_rounds','mb_v_matches','mb_v_tickets','cash_transactions'] loop
    if to_regclass('public.'||t) is null then continue; end if;
    foreach op in array array['insert','update','delete'] loop
      execute format('drop trigger if exists mb_rt_%s on public.%I', op, t);
      execute format('create trigger mb_rt_%s after %s on public.%I referencing %s table as changed for each statement execute function public.mb_rt_signal()',
        op, op, t, case when op='delete' then 'old' else 'new' end);
    end loop;
  end loop;
end $$;
