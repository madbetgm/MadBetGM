-- Replay de l'accueil : un seul gain par compte (le plus élevé), 5 comptes différents. Rejouable.
do $do$
declare src text:=pg_get_functiondef('public.mb_home()'::regprocedure);
begin
  if position('distinct on (user_id)' in src)>0 then return; end if;
  src:=replace(src,'top as (select * from w where created_at>now()-interval ''7 days'' and stake>0 order by payout desc limit 5)',
    'top as (select * from (select distinct on (user_id) * from w where created_at>now()-interval ''7 days'' and stake>0 order by user_id, payout desc) u order by payout desc limit 5)');
  if position('distinct on (user_id)' in src)=0 then raise exception 'mb_home inattendue'; end if;
  execute src;
end $do$;
