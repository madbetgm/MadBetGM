-- MadBetMG : à exécuter après les scripts 1 à 14, jeux désactivés (aucun tour en cours).
begin;
-- Attente avant décollage et vitesse propres à chaque jeu.
alter table public.mb_crash_games add column if not exists bet_seconds int not null default 8 check (bet_seconds between 3 and 30);
update public.mb_crash_games g set bet_seconds=v.s, rate=v.r from (values
 ('aviad',5,0.06),('jetav',6,0.08),('skyme',9,0.045),('oriz',7,0.07),('protex',10,0.04),
 ('splix',8,0.09),('rocketa',5,0.11),('balona',11,0.05),('helika',12,0.035),('kintana',7,0.1)) v(id,s,r) where g.game=v.id;
do $$ begin
  execute replace(pg_get_functiondef('public.mb_crash_advance(text)'::regprocedure), 'interval ''8 seconds''', 'make_interval(secs=>g.bet_seconds)');
end $$;
-- Chaque joueur ne lit que ses propres lignes.
do $$ declare t text; begin
  foreach t in array array['mb_casino_plays','mb_scratch_plays','cash_wallets','cash_transactions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists mbmg_own_read on public.%I', t);
    execute format('create policy mbmg_own_read on public.%I for select to authenticated using (user_id=auth.uid())', t);
  end loop;
end $$;
commit;
