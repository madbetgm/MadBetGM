-- Contrôle en lecture seule des RPC indispensables aux jeux connectés au portefeuille MGA.
-- Ne modifie aucune donnée.
with required(name) as (values
 ('klsbet_aviator_state'),('klsbet_aviator_place_bet'),('klsbet_aviator_cashout'),
 ('klsbet_jetx_live'),('klsbet_jetx_place_bet'),('klsbet_jetx_cashout'),
 ('klsbet_virtual_v5_place_bet_service'),('klsbet_virtual_v6_settle_ticket_service'),
 ('madbet_roulette_spin'),('madbet_blackjack_action'),('madbet_baccarat_bet'),
 ('madbet_dice_roll'),('madbet_plinko_drop'),('madbet_slots_spin'),('madbet_lucky_wheel_spin'),
 ('klsbet_create_cash_request'),('madbet_game_is_enabled')
)
select r.name as fonction_requise,
       exists(select 1 from information_schema.routines i
              where i.routine_schema='public' and i.routine_name=r.name) as installee
from required r order by r.name;

select t.table_name,
       exists(select 1 from information_schema.tables i
              where i.table_schema='public' and i.table_name=t.table_name) as presente
from (values ('profiles'),('cash_wallets'),('cash_transactions')) as t(table_name)
order by t.table_name;
