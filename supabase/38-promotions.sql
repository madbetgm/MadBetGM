-- À exécuter une fois dans Supabase (SQL Editor), après 30-plus.sql.
-- Active la promotion de bienvenue seulement si elle est désactivée : 1 000 Ar offerts
-- pour un premier dépôt validé de plus de 5 000 Ar. Modifiable ensuite dans l'application (Promotions, compte admin).
update public.mb_promo set min_deposit=5000, bonus=1000 where id=1 and bonus=0;
