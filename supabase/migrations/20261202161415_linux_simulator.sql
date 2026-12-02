begin;

create table public.linux_simulator_trials (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days')
);

create table public.linux_simulator_passes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  distro text not null check (distro in ('debian', 'ubuntu', 'slackware', 'kali')),
  disk_id uuid not null unique default gen_random_uuid(),
  expires_at timestamptz not null,
  seconds_left integer not null check (seconds_left >= 0)
);

create table public.linux_simulator_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  distro text not null check (distro in ('debian', 'ubuntu', 'slackware', 'kali')),
  checkout_until timestamptz not null,
  session_id text unique
);
create index linux_simulator_orders_user on public.linux_simulator_orders (user_id, checkout_until desc);

create table public.linux_simulator_leases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  disk_id uuid not null,
  ticket text not null unique,
  started_at timestamptz not null,
  seconds integer not null check (seconds between 1 and 7200),
  finished_at timestamptz
);
create index linux_simulator_leases_active
  on public.linux_simulator_leases (user_id, started_at desc) where finished_at is null;

alter table public.linux_simulator_trials enable row level security;
alter table public.linux_simulator_passes enable row level security;
alter table public.linux_simulator_orders enable row level security;
alter table public.linux_simulator_leases enable row level security;
revoke all on public.linux_simulator_trials, public.linux_simulator_passes,
  public.linux_simulator_orders, public.linux_simulator_leases from anon, authenticated;
grant select, insert on public.linux_simulator_trials to service_role;
grant select, insert, update on public.linux_simulator_passes, public.linux_simulator_orders,
  public.linux_simulator_leases to service_role;

create function public.reserve_linux_simulator_checkout(p_user uuid, p_distro text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  pending public.linux_simulator_orders%rowtype;
  pass public.linux_simulator_passes%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 318));
  select * into pass from public.linux_simulator_passes where user_id = p_user;
  if found and pass.expires_at + interval '7 days' > now() and pass.distro <> p_distro then
    return null;
  end if;
  select * into pending from public.linux_simulator_orders
    where user_id = p_user and checkout_until > now() and session_id is null
    order by checkout_until desc limit 1;
  if found then
    if pending.distro <> p_distro then return null; end if;
  else
    insert into public.linux_simulator_orders(user_id, distro, checkout_until)
      values (p_user, p_distro, date_trunc('second', now()) + interval '40 minutes')
      returning * into pending;
  end if;
  return jsonb_build_object('id', pending.id, 'until', extract(epoch from pending.checkout_until)::bigint);
end;
$$;

create function public.apply_linux_simulator_payment(p_session text, p_order uuid, p_user uuid, p_distro text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  pass public.linux_simulator_passes%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 318));
  if exists (select 1 from public.linux_simulator_orders where session_id = p_session) then return true; end if;
  if not exists (select 1 from public.linux_simulator_orders
    where id = p_order and user_id = p_user and distro = p_distro and session_id is null) then
    return false;
  end if;
  select * into pass from public.linux_simulator_passes where user_id = p_user for update;
  if found and pass.expires_at + interval '7 days' > now() and pass.distro <> p_distro then
    raise exception 'Existing machine has a different distro';
  end if;
  insert into public.linux_simulator_passes (user_id, distro, expires_at, seconds_left)
    values (p_user, p_distro, now() + interval '30 days', 144000)
    on conflict (user_id) do update set
      distro = excluded.distro,
      disk_id = case when linux_simulator_passes.expires_at + interval '7 days' > now()
        then linux_simulator_passes.disk_id else excluded.disk_id end,
      expires_at = greatest(linux_simulator_passes.expires_at, now()) + interval '30 days',
      seconds_left = 144000 + case when linux_simulator_passes.expires_at > now()
        then linux_simulator_passes.seconds_left else 0 end;
  update public.linux_simulator_orders set session_id = p_session where id = p_order;
  return true;
end;
$$;

create function public.reserve_linux_simulator_term(p_user uuid, p_ticket text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  pass public.linux_simulator_passes%rowtype;
  allowed integer;
  lease uuid;
  started timestamptz := clock_timestamp();
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 318));
  select * into pass from public.linux_simulator_passes where user_id = p_user for update;
  if not found or pass.expires_at <= started then return null; end if;
  if exists (select 1 from public.linux_simulator_leases where user_id = p_user and
    (ticket = p_ticket or (finished_at is null and started_at + make_interval(secs => seconds) > started))) then
    return null;
  end if;
  allowed := least(7200, pass.seconds_left, floor(extract(epoch from pass.expires_at - started))::integer);
  if allowed < 1 then return null; end if;
  insert into public.linux_simulator_leases(user_id, disk_id, ticket, started_at, seconds)
    values (p_user, pass.disk_id, p_ticket, started, allowed) returning id into lease;
  update public.linux_simulator_passes set seconds_left = seconds_left - allowed where user_id = p_user;
  return jsonb_build_object('lease', lease, 'disk', pass.disk_id, 'distro', pass.distro,
    'ends', extract(epoch from started + make_interval(secs => allowed)) * 1000);
end;
$$;

create function public.finish_linux_simulator_term(p_lease uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  term public.linux_simulator_leases%rowtype;
  ended timestamptz := clock_timestamp();
begin
  select * into term from public.linux_simulator_leases where id = p_lease;
  if not found then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(term.user_id::text, 318));
  update public.linux_simulator_leases set finished_at = ended
    where id = p_lease and finished_at is null returning * into term;
  if not found then return true; end if;
  update public.linux_simulator_passes
    set seconds_left = seconds_left + greatest(0, term.seconds - ceil(extract(epoch from ended - term.started_at))::integer)
    where user_id = term.user_id and disk_id = term.disk_id;
  return true;
end;
$$;

create function public.retain_linux_simulator_disk(p_disk uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select exists (
    select 1 from public.linux_simulator_passes
    where disk_id = p_disk and expires_at + interval '7 days' > now()
  );
$$;

revoke execute on function public.reserve_linux_simulator_checkout(uuid, text),
  public.apply_linux_simulator_payment(text, uuid, uuid, text),
  public.reserve_linux_simulator_term(uuid, text), public.finish_linux_simulator_term(uuid),
  public.retain_linux_simulator_disk(uuid) from public, anon, authenticated;
grant execute on function public.reserve_linux_simulator_checkout(uuid, text),
  public.apply_linux_simulator_payment(text, uuid, uuid, text),
  public.reserve_linux_simulator_term(uuid, text), public.finish_linux_simulator_term(uuid),
  public.retain_linux_simulator_disk(uuid) to service_role;

commit;
