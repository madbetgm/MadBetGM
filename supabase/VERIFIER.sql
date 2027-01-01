-- Liste ce qui manque dans la base. Toutes les lignes doivent afficher « ok ».
select f as fonction, case when exists(select 1 from pg_proc where pronamespace='public'::regnamespace and proname=f) then 'ok' else 'MANQUANT' end as etat
from unnest(array['mb_support_send','mb_support_list','mb_support_unread','mb_games_status','mb_coupon_create','mb_promo_get','mb_live_bet','mb_round_bet','mb_round_settle','mb_support_inbox']) f;
