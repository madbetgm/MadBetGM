-- Signaux restants. Relançable. Après 39 et 40.
do $$ declare t text; op text; begin
  foreach t in array array['mb_instant_games','cash_wallets','profiles'] loop
    foreach op in array array['insert','update','delete'] loop
      continue when t='profiles' and op='update';
      execute format('drop trigger if exists mb_rt_%s on public.%I', op, t);
      execute format('create trigger mb_rt_%s after %s on public.%I referencing %s table as changed for each statement execute function public.mb_rt_signal()',
        op, op, t, case when op='delete' then 'old' else 'new' end);
    end loop;
  end loop;
end $$;
-- Profils : seulement quand le rôle ou la suspension change.
create or replace function public.mb_rt_profile() returns trigger
language plpgsql security definer set search_path='' as $f$
begin
  begin perform realtime.send('{}'::jsonb, 'profiles', 'mb', false); exception when others then null; end;
  return null;
end $f$;
drop trigger if exists mb_rt_update on public.profiles;
create trigger mb_rt_update after update on public.profiles for each row
  when (old.role is distinct from new.role or old.is_suspended is distinct from new.is_suspended)
  execute function public.mb_rt_profile();
