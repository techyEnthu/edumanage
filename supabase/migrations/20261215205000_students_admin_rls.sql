alter table public.students enable row level security;

revoke all on table public.students from public, anon, authenticated;

grant select (id, institute_id, full_name, email, phone, admission_number, created_at)
  on table public.students to authenticated;
grant insert (institute_id, full_name, email, phone, admission_number)
  on table public.students to authenticated;
grant update (full_name, email, phone, admission_number)
  on table public.students to authenticated;

drop policy if exists edumanage_students_select_admin on public.students;
create policy edumanage_students_select_admin
  on public.students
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
        and p.institute_id = students.institute_id
    )
  );

drop policy if exists edumanage_students_select_admin_guard on public.students;
create policy edumanage_students_select_admin_guard
  on public.students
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
        and p.institute_id = students.institute_id
    )
  );

drop policy if exists edumanage_students_insert_admin on public.students;
create policy edumanage_students_insert_admin
  on public.students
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
        and p.institute_id = students.institute_id
    )
  );

drop policy if exists edumanage_students_insert_admin_guard on public.students;
create policy edumanage_students_insert_admin_guard
  on public.students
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
        and p.institute_id = students.institute_id
    )
  );

drop policy if exists edumanage_students_update_admin on public.students;
create policy edumanage_students_update_admin
  on public.students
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
        and p.institute_id = students.institute_id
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
        and p.institute_id = students.institute_id
    )
  );

drop policy if exists edumanage_students_update_admin_guard on public.students;
create policy edumanage_students_update_admin_guard
  on public.students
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
        and p.institute_id = students.institute_id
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
        and p.institute_id = students.institute_id
    )
  );
