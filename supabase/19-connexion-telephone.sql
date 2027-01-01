begin;
create or replace function public.mb_norm_phone(p text) returns text language sql immutable set search_path='' as
$f$ select regexp_replace(regexp_replace(coalesce(p,''),'[^0-9]','','g'),'^(261|0)','') $f$;
create table if not exists public.mb_phones(phone text primary key, user_id uuid not null references auth.users on delete cascade);
alter table public.mb_phones enable row level security;
revoke all on public.mb_phones from public, anon, authenticated;
insert into public.mb_phones select public.mb_norm_phone(raw_user_meta_data->>'phone'), id from auth.users
 where public.mb_norm_phone(raw_user_meta_data->>'phone')<>'' order by created_at on conflict do nothing;
create or replace function public.mb_phone_save() returns trigger language plpgsql security definer set search_path='' as $f$
begin
  if public.mb_norm_phone(new.raw_user_meta_data->>'phone') !~ '^3[0-9]{8}$' then raise exception 'Numéro invalide'; end if;
  insert into public.mb_phones values(public.mb_norm_phone(new.raw_user_meta_data->>'phone'), new.id);
  return new;
end $f$;
drop trigger if exists mb_phone_after_signup on auth.users;
create trigger mb_phone_after_signup after insert on auth.users for each row execute function public.mb_phone_save();
create or replace function public.mb_phone_email(p_phone text) returns text language sql security definer set search_path='' as
$f$ select u.email::text from public.mb_phones p join auth.users u on u.id=p.user_id where p.phone=public.mb_norm_phone(p_phone) $f$;
revoke all on function public.mb_phone_email(text) from public, anon, authenticated;
grant execute on function public.mb_phone_email(text) to service_role;
commit;
