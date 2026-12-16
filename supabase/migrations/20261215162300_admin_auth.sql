-- Keep client access read-only; role and membership writes are handled by this trigger.
revoke all on table public.institutes, public.profiles, public.institute_members
  from public, anon, authenticated;
grant select on table public.institutes, public.profiles, public.institute_members
  to authenticated;

-- Each SELECT scope is repeated as a restrictive policy so older permissive
-- policies cannot expand access. Membership checks never query profiles/institutes
-- from the institute_members policy, avoiding recursive RLS evaluation.
drop policy if exists edumanage_profiles_select_self on public.profiles;
create policy edumanage_profiles_select_self
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()));

drop policy if exists edumanage_profiles_select_self_guard on public.profiles;
create policy edumanage_profiles_select_self_guard
  on public.profiles
  as restrictive
  for select
  to authenticated
  using (id = (select auth.uid()));

drop policy if exists edumanage_institutes_select_member on public.institutes;
create policy edumanage_institutes_select_member
  on public.institutes
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.institute_members as im
      where im.institute_id = institutes.id
        and im.user_id = (select auth.uid())
    )
  );

drop policy if exists edumanage_institutes_select_member_guard on public.institutes;
create policy edumanage_institutes_select_member_guard
  on public.institutes
  as restrictive
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.institute_members as im
      where im.institute_id = institutes.id
        and im.user_id = (select auth.uid())
    )
  );

drop policy if exists edumanage_institute_members_select_self on public.institute_members;
create policy edumanage_institute_members_select_self
  on public.institute_members
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists edumanage_institute_members_select_self_guard on public.institute_members;
create policy edumanage_institute_members_select_self_guard
  on public.institute_members
  as restrictive
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.create_admin_records_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_institute_name text;
  v_institute_id uuid;
begin
  if jsonb_typeof(new.raw_user_meta_data -> 'full_name') is distinct from 'string'
    or jsonb_typeof(new.raw_user_meta_data -> 'institute_name') is distinct from 'string' then
    raise exception using
      errcode = '22023',
      message = 'Valid admin name and institute name metadata are required';
  end if;

  v_full_name := nullif(btrim(new.raw_user_meta_data ->> 'full_name'), '');
  v_institute_name := nullif(btrim(new.raw_user_meta_data ->> 'institute_name'), '');

  if v_full_name is null or char_length(v_full_name) not between 2 and 100 then
    raise exception using errcode = '22023', message = 'Invalid admin name metadata';
  end if;

  if v_institute_name is null or char_length(v_institute_name) not between 2 and 120 then
    raise exception using errcode = '22023', message = 'Invalid institute name metadata';
  end if;

  if new.email is null or char_length(btrim(new.email)) = 0 then
    raise exception using errcode = '22023', message = 'An email address is required';
  end if;

  insert into public.institutes (id, name, created_at)
  values (gen_random_uuid(), v_institute_name, now())
  returning id into v_institute_id;

  insert into public.profiles (id, full_name, email, role, institute_id, created_at)
  values (new.id, v_full_name, lower(btrim(new.email)), 'admin', v_institute_id, now());

  insert into public.institute_members (id, institute_id, user_id, created_at)
  values (gen_random_uuid(), v_institute_id, new.id, now());

  return new;
end;
$$;

revoke all on function public.create_admin_records_for_auth_user()
  from public, anon, authenticated;

drop trigger if exists on_auth_user_created_create_admin_records on auth.users;
create trigger on_auth_user_created_create_admin_records
  after insert on auth.users
  for each row execute function public.create_admin_records_for_auth_user();
