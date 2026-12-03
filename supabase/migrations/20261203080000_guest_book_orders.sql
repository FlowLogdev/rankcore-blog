-- Only the payment backend can record orders. Claiming requires inbox authentication.
create table public.guest_book_orders (
  session_id text primary key,
  email text not null,
  course_id uuid references public.courses(id),
  handbook boolean not null,
  amount_cents integer not null,
  currency text not null,
  email_started_at timestamptz,
  email_sent boolean not null default false,
  claimed_by uuid references auth.users(id) on delete set null,
  check (handbook or course_id is not null)
);
alter table public.guest_book_orders enable row level security;
revoke all on public.guest_book_orders from public, anon, authenticated;
grant select, insert, update on public.guest_book_orders to service_role;
create index guest_book_orders_pending on public.guest_book_orders(email) where claimed_by is null;

create function public.claim_guest_books() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  buyer uuid := auth.uid();
  address text;
  item public.guest_book_orders%rowtype;
  claimed integer := 0;
begin
  if buyer is null or not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]'::jsonb)) m
    where m->>'method' in ('otp','magiclink')
  ) then return 0; end if;
  select lower(trim(email)) into address from auth.users
    where id=buyer and email_confirmed_at is not null
    and lower(trim(email))=lower(trim(auth.jwt()->>'email'));
  for item in select * from public.guest_book_orders
    where email=address and claimed_by is null order by session_id for update
  loop
    if item.course_id is not null then
      insert into public.enrollments(user_id, course_id, source, stripe_session_id, amount_cents, currency)
        values(buyer,item.course_id,'stripe',item.session_id,item.amount_cents,item.currency)
        on conflict(user_id,course_id) do nothing;
    end if;
    if item.handbook then
      insert into public.linux_handbook_copies(order_ref,purchased_by,access_code)
        values('stripe:' || item.session_id,buyer,'RCL-' ||
          regexp_replace(upper(left(replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-',''),24)),
            '(.{4})(?=.)','\1-','g'))
        on conflict(order_ref) do nothing;
    end if;
    update public.guest_book_orders set claimed_by=buyer where session_id=item.session_id;
    claimed := claimed+1;
  end loop;
  return claimed;
end $$;
revoke all on function public.claim_guest_books() from public, anon;
grant execute on function public.claim_guest_books() to authenticated;
