-- Apply to each site's own Supabase project only after approval.
create table public.public_form_attempts (
  key text primary key check (key ~ '^[0-9a-f]{64}$'),
  attempts timestamptz[] not null default '{}',
  expires_at timestamptz not null
);
create index public_form_attempts_expiry on public.public_form_attempts(expires_at);

create table public.public_form_claims (
  key text primary key check (key ~ '^[0-9a-f]{64}$'),
  owner uuid not null,
  kind text not null check (kind in ('token', 'submission')),
  expires_at timestamptz not null
);
create index public_form_claims_expiry on public.public_form_claims(expires_at);

alter table public.public_form_attempts enable row level security;
alter table public.public_form_claims enable row level security;
revoke all on public.public_form_attempts, public.public_form_claims from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.public_form_attempts, public.public_form_claims to service_role;

create function public.public_form_limit(p_key text) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  saved timestamptz[];
  current_time_at_lock timestamptz;
begin
  insert into public.public_form_attempts as a (key, expires_at) values (p_key, clock_timestamp())
    on conflict (key) do update set expires_at = a.expires_at
    returning a.attempts into saved;
  current_time_at_lock := clock_timestamp();
  select array(select t from unnest(saved) t where t > current_time_at_lock - interval '15 minutes' order by t) into saved;
  if cardinality(saved) >= 3 then
    return greatest(1, ceil(extract(epoch from saved[1] + interval '15 minutes' - current_time_at_lock))::integer);
  end if;
  update public.public_form_attempts
    set attempts = array_append(saved, current_time_at_lock), expires_at = current_time_at_lock + interval '15 minutes'
    where key = p_key;
  return 0;
end;
$$;

create function public.public_form_claim(p_key text, p_owner uuid, p_kind text) returns boolean
language sql security invoker set search_path = '' as $$
  with claimed as (
    insert into public.public_form_claims as c (key, owner, kind, expires_at)
    values (p_key, p_owner, p_kind, clock_timestamp() +
      case p_kind when 'token' then interval '6 minutes' else interval '24 hours' end)
    on conflict (key) do update set owner = excluded.owner, kind = excluded.kind, expires_at = excluded.expires_at
    where c.expires_at <= clock_timestamp()
    returning 1
  )
  select exists(select 1 from claimed);
$$;

create function public.public_form_release(p_key text, p_owner uuid) returns void
language sql security invoker set search_path = '' as $$
  delete from public.public_form_claims where key = p_key and owner = p_owner and kind = 'submission';
$$;

revoke execute on function public.public_form_limit(text), public.public_form_claim(text, uuid, text),
  public.public_form_release(text, uuid) from public, anon, authenticated;
grant execute on function public.public_form_limit(text), public.public_form_claim(text, uuid, text),
  public.public_form_release(text, uuid) to service_role;

-- Run from a trusted scheduled database job. The grace period avoids racing active requests.
create function public.public_form_prune() returns void
language sql security invoker set search_path = '' as $$
  delete from public.public_form_attempts where expires_at < now() - interval '1 hour';
  delete from public.public_form_claims where expires_at < now() - interval '1 hour';
$$;
revoke execute on function public.public_form_prune() from public, anon, authenticated;
grant execute on function public.public_form_prune() to service_role;
