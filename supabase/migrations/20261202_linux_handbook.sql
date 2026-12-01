-- Only server code can read an unredeemed book code, allocate a copy, or bind it.
create table public.linux_handbook_copies (
  id uuid primary key default gen_random_uuid(),
  order_ref text not null unique,
  access_code text not null unique,
  purchased_by uuid references auth.users(id) on delete set null,
  activated_by uuid references auth.users(id) on delete set null,
  activated_at timestamptz,
  expires_at timestamptz,
  issued_at timestamptz not null default now(),
  check ((activated_at is null and expires_at is null) or
         (activated_at is not null and expires_at > activated_at))
);
alter table public.linux_handbook_copies enable row level security;
revoke all on public.linux_handbook_copies from public, anon, authenticated;
grant select, insert, update on public.linux_handbook_copies to service_role;
create index linux_handbook_buyer on public.linux_handbook_copies(purchased_by);
create index linux_handbook_expiry on public.linux_handbook_copies(activated_by, expires_at);

create function public.activate_linux_handbook(p_code text, p_user uuid)
returns timestamptz language sql security invoker set search_path = '' as $$
 update public.linux_handbook_copies
 set activated_by=p_user, activated_at=coalesce(activated_at, now()),
     expires_at=coalesce(expires_at, now() + interval '720 hours')
 where access_code=p_code and p_user is not null
 and (activated_at is null or (activated_by=p_user and expires_at>now()))
 and (purchased_by is null or purchased_by=p_user)
 returning expires_at
$$;
revoke all on function public.activate_linux_handbook(text, uuid) from public, anon, authenticated;
grant execute on function public.activate_linux_handbook(text, uuid) to service_role;

insert into storage.buckets (id, name, public) values ('linux-handbook','linux-handbook', false)
on conflict (id) do nothing;
