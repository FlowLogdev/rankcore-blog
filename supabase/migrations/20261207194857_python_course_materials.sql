create table public.python_course_materials (
  course_id uuid primary key references public.courses(id) on delete cascade,
  content jsonb not null check (
    jsonb_typeof(content) = 'object'
    and content ? 'lessons' and jsonb_typeof(content->'lessons') = 'object'
    and content ? 'projects' and jsonb_typeof(content->'projects') = 'object'
  )
);

alter table public.python_course_materials enable row level security;
revoke all on table public.python_course_materials from public, anon, authenticated;
grant select on table public.python_course_materials to authenticated;
grant select, insert, update on table public.python_course_materials to service_role;

create policy "Python materials: enrolled students and staff"
on public.python_course_materials for select to authenticated
using (
  (select private.is_admin())
  or exists (
    select 1 from public.enrollments e
    where e.course_id = python_course_materials.course_id
      and e.user_id = (select auth.uid())
  )
);
