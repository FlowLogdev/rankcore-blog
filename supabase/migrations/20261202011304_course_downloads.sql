create table public.course_downloads (
  course_id uuid primary key references public.courses(id) on delete cascade,
  attachments jsonb not null default '[]'::jsonb
    check (jsonb_typeof(attachments) = 'array')
);

alter table public.course_downloads enable row level security;
revoke all on table public.course_downloads from public, anon, authenticated;
grant select, insert, update on table public.course_downloads to authenticated;

create policy "Students and admins can read course downloads"
  on public.course_downloads for select to authenticated
  using ((select private.is_admin()) or exists (
    select 1 from public.enrollments
    where enrollments.course_id = course_downloads.course_id
      and enrollments.user_id = (select auth.uid())
  ));

create policy "Admins can add course downloads"
  on public.course_downloads for insert to authenticated
  with check ((select private.is_admin()));

create policy "Admins can update course downloads"
  on public.course_downloads for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
