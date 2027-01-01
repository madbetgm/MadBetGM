-- 29 : dépôt par étapes avec preuve, limites, retrait par opérateur, notifications admin, historique. Rejouable, après 25-28.
begin;
create table if not exists public.mb_proofs(tx_id bigint primary key references public.cash_transactions(id) on delete cascade, data text not null);
alter table public.mb_proofs enable row level security;
revoke all on public.mb_proofs from public, anon, authenticated;

drop function if exists public.mb_cash_request(text,text,bigint,text);
create or replace function public.mb_cash_request(p_kind text,p_method text,p_amount bigint,p_reference text default null,p_proof text default null) returns void
language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); ref text; tel text; op text; tid bigint;
begin
  if not exists(select 1 from public.profiles where user_id=u and not is_suspended) then raise exception 'Compte introuvable ou suspendu.'; end if;
  if p_kind is null or p_kind not in ('deposit','withdrawal') then raise exception 'Demande invalide.'; end if;
  if not exists(select 1 from public.mb_pay_methods where method=p_method and number<>'') then raise exception 'Moyen de paiement indisponible : numéro non enregistré.'; end if;
  if p_kind='deposit' and (p_amount is null or p_amount not between 1000 and 1000000) then raise exception 'Montant du dépôt : de 1 000 Ar à 1 000 000 Ar.'; end if;
  if p_kind='withdrawal' and (p_amount is null or p_amount not between 5000 and 500000) then raise exception 'Montant du retrait : de 5 000 Ar à 500 000 Ar.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('mb-cash:'||u,0));
  select phone into tel from public.mb_phones where user_id=u limit 1;
  if p_kind='deposit' then
    ref:=upper(btrim(coalesce(p_reference,'')));
    if ref !~ '^[A-Z0-9._-]{6,40}$' then raise exception 'Référence de transaction invalide.'; end if;
    if exists(select 1 from public.cash_transactions where reference=ref) then raise exception 'Référence déjà utilisée (numéro de transaction).'; end if;
    if p_proof is null or p_proof !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or length(p_proof)>700000 then raise exception 'Montant non envoyé : ajoutez la photo de la preuve.'; end if;
  else
    if tel is null then raise exception 'Numéro absent sur ce compte.'; end if;
    op:=case left(tel,2) when '34' then 'mvola' when '38' then 'mvola' when '33' then 'airtel' when '32' then 'orange' when '37' then 'orange' end;
    if op is distinct from p_method then raise exception 'Numéro du compte incompatible avec cet opérateur.'; end if;
    -- Deux retraits par 24 heures ; un retrait refusé ne compte pas.
    if (select count(*) from public.cash_transactions where user_id=u and kind='withdrawal' and status<>'rejected' and status<>'cancelled' and created_at>now()-interval '24 hours')>=2 then
      raise exception 'Limite atteinte : 2 retraits par période de 24 heures.'; end if;
    ref:='RET-'||upper(replace(gen_random_uuid()::text,'-',''));
    update public.cash_wallets set balance=balance-p_amount, updated_at=now() where user_id=u and balance>=p_amount;
    if not found then raise exception 'Solde insuffisant.'; end if;
  end if;
  insert into public.cash_transactions(user_id,reference,kind,method,amount,phone) values(u,ref,p_kind,p_method,p_amount,'0'||tel) returning id into tid;
  if p_kind='deposit' then insert into public.mb_proofs values(tid,p_proof); end if;
end $f$;

create or replace function public.mb_admin_proof(p_id bigint) returns text language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  return (select data from public.mb_proofs where tx_id=p_id);
end $f$;

create or replace function public.mb_admin_pending() returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.id),'[]') from (
    select t.id,t.kind,t.method,t.amount,p.full_name from public.cash_transactions t join public.profiles p using(user_id) where t.status='pending') x);
end $f$;

create or replace function public.mb_history(p_days int) returns jsonb language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); since timestamptz;
begin
  if u is null then raise exception 'Compte requis.'; end if;
  since:=now()-make_interval(days=>case when p_days in (1,7,30) then p_days else 30 end);
  perform public.mb_v_settle();
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc),'[]') from (select * from (
    select 'bet' cat,'Crash '||r.game as type,r.round_no::text ref,b.status,b.stake,b.multiplier odd,b.payout,b.created_at "at",'[]'::jsonb lines
      from public.mb_crash_bets b join public.mb_crash_rounds r on r.id=b.round_id where b.user_id=u and b.created_at>since
    union all select 'bet','Football',id::text,status,stake,total,payout,created_at,
      (select coalesce(jsonb_agg((e->>'match')||' · '||(e->>'pick')||' @'||(e->>'odd')),'[]') from jsonb_array_elements(picks) e) from public.mb_tickets where user_id=u and created_at>since
    union all select 'bet','Virtuel',id::text,status,stake,total,payout,created_at,
      (select coalesce(jsonb_agg((e->>'h')||' – '||(e->>'a')),'[]') from jsonb_array_elements(legs) e) from public.mb_v_tickets where user_id=u and created_at>since
    union all select 'game',game,id::text,case when payout>0 then 'won' else 'lost' end,stake,null,payout,created_at,'[]' from public.mb_casino_plays where user_id=u and created_at>since
    union all select 'game','Grattage',id::text,case when payout>0 then 'won' else 'lost' end,stake,null,payout,created_at,'[]' from public.mb_scratch_plays where user_id=u and created_at>since
    union all select 'game','Keno',id::text,case when extract(epoch from now())<no*60+30 or payout is null then 'pending' when payout>0 then 'won' else 'lost' end,stake,null,
      case when extract(epoch from now())<no*60+30 then 0 else coalesce(payout,0) end,created_at,'[]' from public.mb_keno_bets where user_id=u and created_at>since
    ) a order by "at" desc limit 1000) x);
end $f$;

revoke all on function public.mb_cash_request(text,text,bigint,text,text), public.mb_admin_proof(bigint), public.mb_admin_pending(), public.mb_history(int) from public, anon;
grant execute on function public.mb_cash_request(text,text,bigint,text,text), public.mb_admin_proof(bigint), public.mb_admin_pending(), public.mb_history(int) to authenticated;
commit;
