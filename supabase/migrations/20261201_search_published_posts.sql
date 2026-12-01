-- Full-text search over published blog posts for the RankCore Assistant.
-- SECURITY INVOKER so RLS still applies (anon can only see published rows).

create or replace function public.search_published_posts(p_query text, p_limit integer default 5)
returns table (
  slug text,
  title text,
  excerpt text,
  snippet text,
  rank real
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  tsq tsquery;
  lim integer;
  needle text;
begin
  lim := greatest(1, least(coalesce(p_limit, 5), 8));
  needle := left(trim(coalesce(p_query, '')), 80);

  begin
    tsq := websearch_to_tsquery('english', left(trim(coalesce(p_query, '')), 200));
  exception
    when others then
      tsq := plainto_tsquery('english', left(trim(coalesce(p_query, '')), 200));
  end;

  if tsq is not null and tsq::text <> '' then
    return query
    select
      p.slug,
      p.title,
      p.excerpt,
      left(p.content, 2500) as snippet,
      ts_rank(
        to_tsvector(
          'english',
          coalesce(p.title, '') || ' ' || coalesce(p.excerpt, '') || ' ' || coalesce(p.content, '')
        ),
        tsq
      ) as rank
    from public.posts p
    where p.status = 'published'
      and to_tsvector(
        'english',
        coalesce(p.title, '') || ' ' || coalesce(p.excerpt, '') || ' ' || coalesce(p.content, '')
      ) @@ tsq
    order by rank desc, p.published_at desc
    limit lim;

    if found then
      return;
    end if;
  end if;

  if needle <> '' then
    return query
    select
      p.slug,
      p.title,
      p.excerpt,
      left(p.content, 2500) as snippet,
      0.01::real as rank
    from public.posts p
    where p.status = 'published'
      and (
        position(lower(needle) in lower(p.title)) > 0
        or position(lower(needle) in lower(coalesce(p.excerpt, ''))) > 0
      )
    order by p.published_at desc
    limit lim;

    if found then
      return;
    end if;
  end if;

  -- Catalog fallback so "what do you cover?" can list recent titles only.
  return query
  select
    p.slug,
    p.title,
    p.excerpt,
    ''::text as snippet,
    0::real as rank
  from public.posts p
  where p.status = 'published'
  order by p.published_at desc
  limit lim;
end;
$$;

revoke all on function public.search_published_posts(text, integer) from public;
grant execute on function public.search_published_posts(text, integer) to anon, authenticated;

comment on function public.search_published_posts(text, integer) is
  'FTS over published posts for the RankCore Assistant. Invoker rights; RLS applies.';
