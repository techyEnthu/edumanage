alter table public.courses enable row level security;
alter table public.batches enable row level security;
alter table public.attendance enable row level security;
alter table public.enrollments enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'enrollments_student_id_batch_id_key'
      and conrelid = 'public.enrollments'::regclass
  ) then
    alter table public.enrollments
      add constraint enrollments_student_id_batch_id_key
      unique (student_id, batch_id);
  end if;
end
$$;

revoke all on table public.courses, public.batches, public.attendance, public.enrollments
  from public, anon, authenticated;

grant select (id, institute_id, name, description, created_at)
  on table public.courses to authenticated;
grant insert (institute_id, name, description)
  on table public.courses to authenticated;
grant update (name, description)
  on table public.courses to authenticated;

grant select (id, institute_id, course_id, teacher_id, name, start_date, end_date, created_at)
  on table public.batches to authenticated;
grant insert (institute_id, course_id, teacher_id, name, start_date, end_date)
  on table public.batches to authenticated;
grant update (course_id, teacher_id, name, start_date, end_date)
  on table public.batches to authenticated;

grant select (id, student_id, batch_id, attendance_date, status, created_at)
  on table public.attendance to authenticated;
grant insert (student_id, batch_id, attendance_date, status)
  on table public.attendance to authenticated;
grant update (student_id, batch_id, attendance_date, status)
  on table public.attendance to authenticated;

grant select (id, student_id, batch_id, enrolled_at)
  on table public.enrollments to authenticated;
grant insert (student_id, batch_id)
  on table public.enrollments to authenticated;
grant delete on table public.enrollments to authenticated;

drop policy if exists edumanage_courses_select_admin on public.courses;
create policy edumanage_courses_select_admin
  on public.courses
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
        and p.institute_id = courses.institute_id
    )
  );

drop policy if exists edumanage_courses_select_admin_guard on public.courses;
create policy edumanage_courses_select_admin_guard
  on public.courses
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
        and p.institute_id = courses.institute_id
    )
  );

drop policy if exists edumanage_courses_insert_admin on public.courses;
create policy edumanage_courses_insert_admin
  on public.courses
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
        and p.institute_id = courses.institute_id
    )
  );

drop policy if exists edumanage_courses_insert_admin_guard on public.courses;
create policy edumanage_courses_insert_admin_guard
  on public.courses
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
        and p.institute_id = courses.institute_id
    )
  );

drop policy if exists edumanage_courses_update_admin on public.courses;
create policy edumanage_courses_update_admin
  on public.courses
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
        and p.institute_id = courses.institute_id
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
        and p.institute_id = courses.institute_id
    )
  );

drop policy if exists edumanage_courses_update_admin_guard on public.courses;
create policy edumanage_courses_update_admin_guard
  on public.courses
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
        and p.institute_id = courses.institute_id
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
        and p.institute_id = courses.institute_id
    )
  );

drop policy if exists edumanage_batches_select_admin on public.batches;
create policy edumanage_batches_select_admin
  on public.batches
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
        and p.institute_id = batches.institute_id
    )
    and (
      batches.course_id is null
      or exists (
        select 1
        from public.courses as c
        where c.id = batches.course_id
          and c.institute_id = batches.institute_id
      )
    )
    and (
      batches.teacher_id is null
      or exists (
        select 1
        from public.teachers as t
        where t.id = batches.teacher_id
          and t.institute_id = batches.institute_id
      )
    )
  );

drop policy if exists edumanage_batches_select_admin_guard on public.batches;
create policy edumanage_batches_select_admin_guard
  on public.batches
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
        and p.institute_id = batches.institute_id
    )
    and (
      batches.course_id is null
      or exists (
        select 1
        from public.courses as c
        where c.id = batches.course_id
          and c.institute_id = batches.institute_id
      )
    )
    and (
      batches.teacher_id is null
      or exists (
        select 1
        from public.teachers as t
        where t.id = batches.teacher_id
          and t.institute_id = batches.institute_id
      )
    )
  );

drop policy if exists edumanage_batches_insert_admin on public.batches;
create policy edumanage_batches_insert_admin
  on public.batches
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
        and p.institute_id = batches.institute_id
    )
    and (
      batches.course_id is null
      or exists (
        select 1
        from public.courses as c
        where c.id = batches.course_id
          and c.institute_id = batches.institute_id
      )
    )
    and (
      batches.teacher_id is null
      or exists (
        select 1
        from public.teachers as t
        where t.id = batches.teacher_id
          and t.institute_id = batches.institute_id
      )
    )
  );

drop policy if exists edumanage_batches_insert_admin_guard on public.batches;
create policy edumanage_batches_insert_admin_guard
  on public.batches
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
        and p.institute_id = batches.institute_id
    )
    and (
      batches.course_id is null
      or exists (
        select 1
        from public.courses as c
        where c.id = batches.course_id
          and c.institute_id = batches.institute_id
      )
    )
    and (
      batches.teacher_id is null
      or exists (
        select 1
        from public.teachers as t
        where t.id = batches.teacher_id
          and t.institute_id = batches.institute_id
      )
    )
  );

drop policy if exists edumanage_batches_update_admin on public.batches;
create policy edumanage_batches_update_admin
  on public.batches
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
        and p.institute_id = batches.institute_id
    )
    and (
      batches.course_id is null
      or exists (
        select 1
        from public.courses as c
        where c.id = batches.course_id
          and c.institute_id = batches.institute_id
      )
    )
    and (
      batches.teacher_id is null
      or exists (
        select 1
        from public.teachers as t
        where t.id = batches.teacher_id
          and t.institute_id = batches.institute_id
      )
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
        and p.institute_id = batches.institute_id
    )
    and (
      batches.course_id is null
      or exists (
        select 1
        from public.courses as c
        where c.id = batches.course_id
          and c.institute_id = batches.institute_id
      )
    )
    and (
      batches.teacher_id is null
      or exists (
        select 1
        from public.teachers as t
        where t.id = batches.teacher_id
          and t.institute_id = batches.institute_id
      )
    )
  );

drop policy if exists edumanage_batches_update_admin_guard on public.batches;
create policy edumanage_batches_update_admin_guard
  on public.batches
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
        and p.institute_id = batches.institute_id
    )
    and (
      batches.course_id is null
      or exists (
        select 1
        from public.courses as c
        where c.id = batches.course_id
          and c.institute_id = batches.institute_id
      )
    )
    and (
      batches.teacher_id is null
      or exists (
        select 1
        from public.teachers as t
        where t.id = batches.teacher_id
          and t.institute_id = batches.institute_id
      )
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
        and p.institute_id = batches.institute_id
    )
    and (
      batches.course_id is null
      or exists (
        select 1
        from public.courses as c
        where c.id = batches.course_id
          and c.institute_id = batches.institute_id
      )
    )
    and (
      batches.teacher_id is null
      or exists (
        select 1
        from public.teachers as t
        where t.id = batches.teacher_id
          and t.institute_id = batches.institute_id
      )
    )
  );

drop policy if exists edumanage_attendance_select_admin on public.attendance;
create policy edumanage_attendance_select_admin
  on public.attendance
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = attendance.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = attendance.batch_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_attendance_select_admin_guard on public.attendance;
create policy edumanage_attendance_select_admin_guard
  on public.attendance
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
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = attendance.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = attendance.batch_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_attendance_insert_admin on public.attendance;
create policy edumanage_attendance_insert_admin
  on public.attendance
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = attendance.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = attendance.batch_id
      join public.enrollments as e
        on e.student_id = s.id
       and e.batch_id = b.id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_attendance_insert_admin_guard on public.attendance;
create policy edumanage_attendance_insert_admin_guard
  on public.attendance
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
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = attendance.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = attendance.batch_id
      join public.enrollments as e
        on e.student_id = s.id
       and e.batch_id = b.id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_attendance_update_admin on public.attendance;
create policy edumanage_attendance_update_admin
  on public.attendance
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = attendance.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = attendance.batch_id
      join public.enrollments as e
        on e.student_id = s.id
       and e.batch_id = b.id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = attendance.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = attendance.batch_id
      join public.enrollments as e
        on e.student_id = s.id
       and e.batch_id = b.id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_attendance_update_admin_guard on public.attendance;
create policy edumanage_attendance_update_admin_guard
  on public.attendance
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
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = attendance.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = attendance.batch_id
      join public.enrollments as e
        on e.student_id = s.id
       and e.batch_id = b.id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = attendance.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = attendance.batch_id
      join public.enrollments as e
        on e.student_id = s.id
       and e.batch_id = b.id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_enrollments_select_admin on public.enrollments;
create policy edumanage_enrollments_select_admin
  on public.enrollments
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = enrollments.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = enrollments.batch_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_enrollments_select_admin_guard on public.enrollments;
create policy edumanage_enrollments_select_admin_guard
  on public.enrollments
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
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = enrollments.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = enrollments.batch_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_enrollments_insert_admin on public.enrollments;
create policy edumanage_enrollments_insert_admin
  on public.enrollments
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = enrollments.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = enrollments.batch_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_enrollments_insert_admin_guard on public.enrollments;
create policy edumanage_enrollments_insert_admin_guard
  on public.enrollments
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
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = enrollments.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = enrollments.batch_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_enrollments_delete_admin on public.enrollments;
create policy edumanage_enrollments_delete_admin
  on public.enrollments
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = enrollments.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = enrollments.batch_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );

drop policy if exists edumanage_enrollments_delete_admin_guard on public.enrollments;
create policy edumanage_enrollments_delete_admin_guard
  on public.enrollments
  as restrictive
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.profiles as p
      join public.institute_members as im
        on im.user_id = p.id
       and im.institute_id = p.institute_id
      join public.students as s
        on s.institute_id = p.institute_id
       and s.id = enrollments.student_id
      join public.batches as b
        on b.institute_id = p.institute_id
       and b.id = enrollments.batch_id
      where p.id = (select auth.uid())
        and p.role = 'admin'
    )
  );
