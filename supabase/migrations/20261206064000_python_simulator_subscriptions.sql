create table public.python_simulator_customers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text not null unique
);
create table public.python_simulator_subscriptions (
  stripe_subscription_id text primary key,
  stripe_customer_id text not null references public.python_simulator_customers(stripe_customer_id) on delete cascade,
  ended_at timestamptz
);
create table public.python_simulator_paid_periods (
  stripe_invoice_id text primary key,
  stripe_subscription_id text not null references public.python_simulator_subscriptions(stripe_subscription_id) on delete cascade,
  period_start timestamptz not null,
  paid_through timestamptz not null,
  blocked boolean not null default false,
  check (paid_through > period_start)
);
create index python_simulator_subscriptions_customer on public.python_simulator_subscriptions(stripe_customer_id);
create index python_simulator_periods_subscription on public.python_simulator_paid_periods(stripe_subscription_id);

alter table public.python_simulator_customers enable row level security;
alter table public.python_simulator_subscriptions enable row level security;
alter table public.python_simulator_paid_periods enable row level security;
revoke all on public.python_simulator_customers, public.python_simulator_subscriptions, public.python_simulator_paid_periods
  from public, anon, authenticated;
grant select, insert, update on public.python_simulator_customers, public.python_simulator_subscriptions, public.python_simulator_paid_periods
  to service_role;

create function public.python_simulator_paid_until(p_user_id uuid) returns timestamptz
language sql stable set search_path = '' as $$
  select max(least(p.paid_through, coalesce(s.ended_at, p.paid_through)))
  from public.python_simulator_customers c
  join public.python_simulator_subscriptions s using (stripe_customer_id)
  join public.python_simulator_paid_periods p using (stripe_subscription_id)
  where c.user_id = p_user_id and not p.blocked and p.period_start <= now()
    and p.paid_through > now() and (s.ended_at is null or s.ended_at > now());
$$;

create function public.sync_python_simulator_subscription(
  p_customer text, p_subscription text, p_ended_at timestamptz,
  p_invoice text default null, p_start timestamptz default null,
  p_end timestamptz default null, p_blocked boolean default false
) returns void language plpgsql set search_path = '' as $$
begin
  insert into public.python_simulator_subscriptions as s (stripe_subscription_id, stripe_customer_id, ended_at)
  values (p_subscription, p_customer, p_ended_at)
  on conflict (stripe_subscription_id) do update
    set ended_at = least(s.ended_at, excluded.ended_at)
    where s.stripe_customer_id = excluded.stripe_customer_id;
  if not found then raise insufficient_privilege; end if;

  if p_invoice is not null then
    insert into public.python_simulator_paid_periods as p
      (stripe_invoice_id, stripe_subscription_id, period_start, paid_through, blocked)
    values (p_invoice, p_subscription, p_start, p_end, p_blocked)
    on conflict (stripe_invoice_id) do update
      set blocked = p.blocked or excluded.blocked
      where p.stripe_subscription_id = excluded.stripe_subscription_id;
    if not found then raise insufficient_privilege; end if;
  end if;
end;
$$;

revoke execute on function public.python_simulator_paid_until(uuid),
  public.sync_python_simulator_subscription(text, text, timestamptz, text, timestamptz, timestamptz, boolean)
from public, anon, authenticated;
grant execute on function public.python_simulator_paid_until(uuid),
  public.sync_python_simulator_subscription(text, text, timestamptz, text, timestamptz, timestamptz, boolean)
to service_role;
notify pgrst, 'reload schema';
