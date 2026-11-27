-- Comments (threaded), moderation log, downloadable attachments, extra admin.

-- ---------- second admin mailbox ----------
create or replace function public.grant_owner_admin()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null
     and lower(new.email) in ('support@rankcore.ai', 'support@flowlog.dev') then
    insert into public.profiles (id, email, full_name, is_admin)
    values (new.id, new.email, new.raw_user_meta_data ->> 'full_name', true)
    on conflict (id) do update set is_admin = true;
  end if;
  return new;
end;
$$;
revoke execute on function public.grant_owner_admin() from public, anon, authenticated;

-- ---------- attachments ----------
-- [{ "name": "...", "path": "...", "url": "...", "size": 123, "type": "application/pdf" }]
alter table public.posts add column attachments jsonb not null default '[]'::jsonb;
alter table public.lessons add column attachments jsonb not null default '[]'::jsonb;

-- Public downloads for the free blog (any file type; size bounded by the project's global limit).
insert into storage.buckets (id, name, public)
values ('files', 'files', true)
on conflict (id) do nothing;

-- Private course resources: served only through short-lived signed URLs from the server.
insert into storage.buckets (id, name, public)
values ('course-files', 'course-files', false)
on conflict (id) do nothing;

create policy "files: admin upload" on storage.objects
  for insert to authenticated with check (bucket_id in ('files', 'course-files') and private.is_admin());
create policy "files: admin update" on storage.objects
  for update to authenticated using (bucket_id in ('files', 'course-files') and private.is_admin());
create policy "files: admin delete" on storage.objects
  for delete to authenticated using (bucket_id in ('files', 'course-files') and private.is_admin());
-- Resumable (tus) uploads need the uploader to be able to read its own in-progress object.
create policy "files: admin read" on storage.objects
  for select to authenticated using (bucket_id in ('files', 'course-files') and private.is_admin());

-- ---------- comments ----------
-- All writes go through server actions (secret key) so the moderation bot can't be bypassed.
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  body text check (body is null or char_length(body) between 1 and 5000),
  deleted_at timestamptz,
  deleted_by text check (deleted_by in ('author', 'admin', 'bot')),
  created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id, created_at);
create index comments_parent_idx on public.comments (parent_id);
create index comments_user_idx on public.comments (user_id, created_at desc);

alter table public.comments enable row level security;
create policy "comments: public read on published posts" on public.comments
  for select to anon, authenticated using (
    private.is_admin()
    or exists (select 1 from public.posts p where p.id = post_id and p.status = 'published')
  );

-- ---------- moderation log (what the bot blocked) ----------
create table public.moderation_log (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  author_email text,
  body text not null,
  verdict text not null,          -- blocked | allowed_unchecked
  category text,
  reason text,
  created_at timestamptz not null default now()
);
create index moderation_log_created_idx on public.moderation_log (created_at desc);
create index moderation_log_post_idx on public.moderation_log (post_id);
create index moderation_log_user_idx on public.moderation_log (user_id);
alter table public.moderation_log enable row level security;
create policy "moderation_log: admin read" on public.moderation_log
  for select to authenticated using (private.is_admin());
