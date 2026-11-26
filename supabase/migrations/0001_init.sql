-- RankCore Blog & Academy schema
-- Tables: profiles, posts, courses, lessons, enrollments, lesson_progress
-- Plus a public "media" storage bucket for cover images (admin-only writes).

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select is_admin from public.profiles where id = (select auth.uid())), false);
$$;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or public.is_admin());

-- Users may only change their display name; is_admin can never be self-granted.
revoke update on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;
create policy "profiles: update own name" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- updated_at helper ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

-- ---------- posts ----------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  excerpt text,
  content text not null default '',
  cover_image_url text,
  video_uid text,
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_published_idx on public.posts (status, published_at desc);
create index posts_author_idx on public.posts (author_id);
create trigger posts_touch before update on public.posts
  for each row execute function public.touch_updated_at();

alter table public.posts enable row level security;
create policy "posts: public reads published" on public.posts
  for select to anon, authenticated using (status = 'published' or public.is_admin());
create policy "posts: admin insert" on public.posts
  for insert to authenticated with check (public.is_admin());
create policy "posts: admin update" on public.posts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "posts: admin delete" on public.posts
  for delete to authenticated using (public.is_admin());

-- ---------- courses ----------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  subtitle text,
  description text not null default '',
  cover_image_url text,
  trailer_video_uid text,
  price_cents integer not null default 0 check (price_cents >= 0),
  currency text not null default 'usd',
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger courses_touch before update on public.courses
  for each row execute function public.touch_updated_at();

alter table public.courses enable row level security;
create policy "courses: public reads published" on public.courses
  for select to anon, authenticated using (status = 'published' or public.is_admin());
create policy "courses: admin insert" on public.courses
  for insert to authenticated with check (public.is_admin());
create policy "courses: admin update" on public.courses
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "courses: admin delete" on public.courses
  for delete to authenticated using (public.is_admin());

-- ---------- lessons ----------
-- Lesson metadata (titles, order) is public for the curriculum page.
-- Video playback is gated server-side: video UIDs require signed tokens that
-- the app only issues to enrolled students (or for is_preview lessons).
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  video_uid text,
  duration_seconds integer,
  position integer not null default 0,
  is_preview boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lessons_course_idx on public.lessons (course_id, position);
create trigger lessons_touch before update on public.lessons
  for each row execute function public.touch_updated_at();

alter table public.lessons enable row level security;
create policy "lessons: public reads lessons of published courses" on public.lessons
  for select to anon, authenticated using (
    public.is_admin()
    or exists (select 1 from public.courses c where c.id = course_id and c.status = 'published')
  );
create policy "lessons: admin insert" on public.lessons
  for insert to authenticated with check (public.is_admin());
create policy "lessons: admin update" on public.lessons
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "lessons: admin delete" on public.lessons
  for delete to authenticated using (public.is_admin());

-- ---------- enrollments ----------
-- Written only by the server (Stripe webhook / free enroll / admin grant) using the secret key.
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  source text not null default 'stripe' check (source in ('stripe', 'free', 'admin')),
  stripe_session_id text unique,
  amount_cents integer not null default 0,
  currency text not null default 'usd',
  created_at timestamptz not null default now(),
  unique (user_id, course_id)
);
create index enrollments_course_idx on public.enrollments (course_id);

alter table public.enrollments enable row level security;
create policy "enrollments: read own" on public.enrollments
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "enrollments: admin insert" on public.enrollments
  for insert to authenticated with check (public.is_admin());
create policy "enrollments: admin delete" on public.enrollments
  for delete to authenticated using (public.is_admin());

-- ---------- lesson progress ----------
create table public.lesson_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create index lesson_progress_lesson_idx on public.lesson_progress (lesson_id);
alter table public.lesson_progress enable row level security;
create policy "progress: own rows" on public.lesson_progress
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.lessons l
      join public.enrollments e on e.course_id = l.course_id
      where l.id = lesson_id and e.user_id = (select auth.uid())
    )
  );

-- ---------- storage: public media bucket ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/png','image/jpeg','image/webp','image/gif','image/avif'])
on conflict (id) do nothing;

create policy "media: admin upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "media: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy "media: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- ---------- admin bootstrap ----------
-- Grant admin to the owner mailbox only once its email is confirmed.
create or replace function public.grant_owner_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null and lower(new.email) in ('support@rankcore.ai') then
    insert into public.profiles (id, email, full_name, is_admin)
    values (new.id, new.email, new.raw_user_meta_data ->> 'full_name', true)
    on conflict (id) do update set is_admin = true;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_confirmed_admin
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.grant_owner_admin();

-- Trigger functions must not be callable through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.grant_owner_admin() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
