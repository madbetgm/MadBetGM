-- Dépôt et retrait manuels (MVola, Orange Money, Airtel Money). Après INSTALL.sql. Rejouable.
begin;
create table if not exists public.mb_pay_methods(method text primary key check (method in ('mvola','orange','airtel')),
  number text not null default '', holder text not null default '');
insert into public.mb_pay_methods(method) values ('mvola'),('orange'),('airtel') on conflict do nothing;
alter table public.mb_pay_methods enable row level security;
revoke all on public.mb_pay_methods from public, anon, authenticated;
alter table public.cash_transactions add column if not exists phone text;

create or replace function public.mb_cash_methods() returns jsonb language sql stable security definer set search_path='' as
$f$ select coalesce(jsonb_agg(to_jsonb(m) order by m.method),'[]') from public.mb_pay_methods m where auth.uid() is not null $f$;

create or replace function public.mb_cash_request(p_kind text,p_method text,p_amount bigint,p_reference text default null) returns void
language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); ref text; tel text;
begin
  if not exists(select 1 from public.profiles where user_id=u and not is_suspended) then raise exception 'Compte introuvable ou suspendu.'; end if;
  if p_kind is null or p_kind not in ('deposit','withdrawal') then raise exception 'Demande invalide.'; end if;
  if not exists(select 1 from public.mb_pay_methods where method=p_method and number<>'') then raise exception 'Moyen de paiement indisponible.'; end if;
  if p_amount is null or p_amount>2000000 or p_amount<(case when p_kind='deposit' then 1000 else 5000 end) then
    raise exception 'Montant : dépôt dès 1 000 Ar, retrait dès 5 000 Ar, maximum 2 000 000 Ar.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('mb-cash:'||u,0));
  if (select count(*) from public.cash_transactions where user_id=u and status='pending')>=3 then raise exception 'Vous avez déjà 3 demandes en attente.'; end if;
  select phone into tel from public.mb_phones where user_id=u limit 1;
  if p_kind='deposit' then
    ref:=upper(btrim(coalesce(p_reference,'')));
    if ref !~ '^[A-Z0-9._-]{6,40}$' then raise exception 'Référence de transaction invalide.'; end if;
    if exists(select 1 from public.cash_transactions where reference=ref) then raise exception 'Cette référence a déjà été utilisée.'; end if;
  else
    if tel is null then raise exception 'Aucun numéro sur ce compte.'; end if;
    ref:='RET-'||upper(replace(gen_random_uuid()::text,'-',''));
    update public.cash_wallets set balance=balance-p_amount, updated_at=now() where user_id=u and balance>=p_amount;
    if not found then raise exception 'Solde insuffisant.'; end if;
  end if;
  insert into public.cash_transactions(user_id,reference,kind,method,amount,phone) values(u,ref,p_kind,p_method,p_amount,'0'||tel);
end $f$;

create or replace function public.mb_cash_admin_list() returns jsonb language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at),'[]') from (
    select t.id,t.kind,t.method,t.amount,t.reference,t.phone,t.created_at,p.full_name
    from public.cash_transactions t join public.profiles p using(user_id) where t.status='pending' order by t.created_at limit 100) x);
end $f$;

create or replace function public.mb_cash_admin_decide(p_id bigint,p_ok boolean) returns void language plpgsql security definer set search_path='' as $f$
declare t public.cash_transactions%rowtype;
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  if p_ok is null then raise exception 'Décision manquante.'; end if;
  select * into t from public.cash_transactions where id=p_id and status='pending' for update;
  if not found then raise exception 'Demande déjà traitée.'; end if;
  -- Crédit : dépôt accepté, ou retrait refusé (remboursement).
  if (t.kind='deposit')=p_ok then
    update public.cash_wallets set balance=balance+t.amount, updated_at=now() where user_id=t.user_id;
    if not found then raise exception 'Portefeuille introuvable.'; end if;
  end if;
  -- Un dépôt refusé libère la référence.
  update public.cash_transactions set status=case when p_ok then 'approved' else 'rejected' end,
    reference=case when not p_ok and kind='deposit' then reference||'#'||id else reference end, updated_at=now() where id=p_id;
end $f$;

create or replace function public.mb_pay_admin_set(p_method text,p_number text,p_holder text) returns void language plpgsql security definer set search_path='' as $f$
begin
  if not public.klsbet_cash_is_admin() then raise exception 'Accès administrateur requis.'; end if;
  update public.mb_pay_methods set number=btrim(coalesce(p_number,'')), holder=btrim(coalesce(p_holder,'')) where method=p_method;
end $f$;

revoke all on function public.mb_cash_methods(), public.mb_cash_request(text,text,bigint,text), public.mb_cash_admin_list(),
  public.mb_cash_admin_decide(bigint,boolean), public.mb_pay_admin_set(text,text,text) from public, anon;
grant execute on function public.mb_cash_methods(), public.mb_cash_request(text,text,bigint,text), public.mb_cash_admin_list(),
  public.mb_cash_admin_decide(bigint,boolean), public.mb_pay_admin_set(text,text,text) to authenticated;
commit;
