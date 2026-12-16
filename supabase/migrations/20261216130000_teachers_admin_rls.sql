alter table public.teachers enable row level security;

revoke all on table public.teachers from public, anon, authenticated;

grant select (id, institute_id, full_name, email, phone, specialization, created_at)
  on table public.teachers to authenticated;
grant insert (institute_id, full_name, email, phone, specialization)
  on table public.teachers to authenticated;
grant update (full_name, email, phone, specialization)
  on table public.teachers to authenticated;

drop policy if exists edumanage_teachers_select_admin on public.teachers;
create policy edumanage_teachers_select_admin
  on public.teachers
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.institute_id = teachers.institute_id
    )
  );

drop policy if exists edumanage_teachers_select_admin_guard on public.teachers;
create policy edumanage_teachers_select_admin_guard
  on public.teachers
  as restrictive
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.institute_id = teachers.institute_id
    )
  );

drop policy if exists edumanage_teachers_insert_admin on public.teachers;
create policy edumanage_teachers_insert_admin
  on public.teachers
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.institute_id = teachers.institute_id
    )
  );

drop policy if exists edumanage_teachers_insert_admin_guard on public.teachers;
create policy edumanage_teachers_insert_admin_guard
  on public.teachers
  as restrictive
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.institute_id = teachers.institute_id
    )
  );

drop policy if exists edumanage_teachers_update_admin on public.teachers;
create policy edumanage_teachers_update_admin
  on public.teachers
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.institute_id = teachers.institute_id
    )
  )
  with check (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.institute_id = teachers.institute_id
    )
  );

drop policy if exists edumanage_teachers_update_admin_guard on public.teachers;
create policy edumanage_teachers_update_admin_guard
  on public.teachers
  as restrictive
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.institute_id = teachers.institute_id
    )
  )
  with check (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.institute_id = teachers.institute_id
    )
  );
