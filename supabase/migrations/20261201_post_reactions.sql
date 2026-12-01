-- Anonymous reactions on blog posts (thumbs up, thumbs down, heart).
-- Production already has this table. This file keeps repo migrations in sync.
-- All reads and writes go through the server service role. RLS is on with no
-- policies, and anon/authenticated have no privileges, so the Data API cannot
-- read or write voter rows.

create table public.post_reactions (
  id bigserial primary key,
  post_id uuid not null references public.posts(id) on delete cascade,
  reaction text not null check (reaction in ('up', 'down', 'heart')),
  voter_hash text not null,
  created_at timestamptz not null default now(),
  unique (post_id, reaction, voter_hash)
);

alter table public.post_reactions enable row level security;

revoke all on table public.post_reactions from PUBLIC, anon, authenticated;
revoke all on sequence public.post_reactions_id_seq from PUBLIC, anon, authenticated;

grant select, insert, delete on table public.post_reactions to service_role;
grant usage, select on sequence public.post_reactions_id_seq to service_role;
