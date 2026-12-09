create table public.free_lab_registrations (
  email text primary key check (length(email) between 3 and 254 and email = lower(btrim(email))),
  registered_at timestamptz not null default now(),
  marketing_opted_in_at timestamptz
);
alter table public.free_lab_registrations enable row level security;
revoke all on public.free_lab_registrations from public, anon, authenticated;
grant select on public.free_lab_registrations to authenticated;
grant select, insert, update on public.free_lab_registrations to service_role;
create policy "Academy staff can read lab registrations"
  on public.free_lab_registrations for select to authenticated
  using ((select private.is_admin()));

create table public.free_lab_submission_limits (
  period timestamptz not null,
  fingerprint text not null,
  attempts integer not null,
  primary key (period, fingerprint)
);
alter table public.free_lab_submission_limits enable row level security;
revoke all on public.free_lab_submission_limits from public, anon, authenticated;
grant select, insert, update, delete on public.free_lab_submission_limits to service_role;

create function public.register_free_lab_learner(
  p_email text,
  p_marketing_opt_in boolean,
  p_fingerprint text
) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  window_start timestamptz := date_bin(interval '15 minutes', now(), '2000-01-01 00:00:00+00');
  accepted integer;
begin
  delete from public.free_lab_submission_limits where period < window_start - interval '1 hour';
  insert into public.free_lab_submission_limits (period, fingerprint, attempts)
    values (window_start, p_fingerprint, 1)
    on conflict (period, fingerprint) do update
      set attempts = public.free_lab_submission_limits.attempts + 1
      where public.free_lab_submission_limits.attempts < 15
    returning attempts into accepted;
  if accepted is null then
    return false;
  end if;
  insert into public.free_lab_registrations (email, marketing_opted_in_at)
    values (p_email, case when p_marketing_opt_in then now() end)
    on conflict (email) do update
      set marketing_opted_in_at = coalesce(
        public.free_lab_registrations.marketing_opted_in_at, excluded.marketing_opted_in_at
      )
      where excluded.marketing_opted_in_at is not null
        and public.free_lab_registrations.marketing_opted_in_at is null;
  return true;
end;
$$;
revoke all on function public.register_free_lab_learner(text, boolean, text) from public, anon, authenticated;
grant execute on function public.register_free_lab_learner(text, boolean, text) to service_role;
