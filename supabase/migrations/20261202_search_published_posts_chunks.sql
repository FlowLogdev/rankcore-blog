-- Improve RankCore Assistant retrieval:
-- * weighted FTS (title A, excerpt B, content C)
-- * OR / literal / operator fallback when AND websearch matches nothing
-- * relevant chunks of long posts instead of left(content, 2500)
-- * optional p_slug so the current page's published post is always included
-- SECURITY INVOKER, published-only; 2-arg calls still work via default p_slug.

drop function if exists public.search_published_posts(text, integer);
drop function if exists public.search_published_posts(text, integer, text);

create or replace function public.search_published_posts(
  p_query text,
  p_limit integer default 5,
  p_slug text default null
)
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
as $fn$
declare
  lim integer;
  raw_q text;
  slug_key text;
  tsq_and tsquery := ''::tsquery;
  tsq_or tsquery := ''::tsquery;
  or_sql text;
  ops text[];
  lexemes text[];
  learning_hint boolean := false;
  rec record;
  cleaned text;
  assembled text;
  opening text;
  best_parts text;
  max_snip integer;
begin
  lim := greatest(1, least(coalesce(p_limit, 5), 8));
  raw_q := left(trim(coalesce(p_query, '')), 200);
  slug_key := lower(left(trim(coalesce(p_slug, '')), 200));
  if slug_key !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    slug_key := '';
  end if;

  begin
    tsq_and := websearch_to_tsquery('english', raw_q);
  exception
    when others then
      begin
        tsq_and := plainto_tsquery('english', raw_q);
      exception
        when others then
          tsq_and := ''::tsquery;
      end;
  end;

  -- English lexemes drop stop words like "use"/"how"; keep non-stop simple tokens (mcp, sha, cuda).
  select array_agg(distinct s.lexeme)
  into lexemes
  from (
    select unnest(tsvector_to_array(to_tsvector('english', raw_q))) as lexeme
    union
    select unnest(tsvector_to_array(to_tsvector('simple', raw_q))) as lexeme
  ) s
  where s.lexeme ~ '^[a-z0-9]{2,}$'
    and to_tsvector('english', s.lexeme) <> ''::tsvector;

  if lexemes is not null then
    or_sql := array_to_string(lexemes, ' | ');
    begin
      tsq_or := to_tsquery('simple', or_sql);
    exception
      when others then
        tsq_or := ''::tsquery;
    end;
  end if;

  select coalesce(array_agg(distinct m[1]), array[]::text[])
  into ops
  from regexp_matches(raw_q, '([=!<>/*+]{2,})', 'g') as m;

  learning_hint :=
    raw_q ~* '(start|beginner|learn|background|roadmap|phase|hour|project|fase|hora|proyecto|projeto)'
    and raw_q ~* '(ai|agent|ml|mcp|rag|llm|agente)';

  for rec in
    with posts_pub as (
      select
        p.slug as post_slug,
        p.title as post_title,
        p.excerpt as post_excerpt,
        p.content as post_content,
        p.published_at,
        regexp_replace(
          regexp_replace(
            regexp_replace(coalesce(p.content, ''), '!\[[^\]]*\]\([^)]+\)', ' ', 'g'),
            '\*Slide [0-9]+ of [0-9]+\.\*',
            ' ',
            'g'
          ),
          '[[:space:]]+',
          ' ',
          'g'
        ) as cleaned,
        (
          setweight(to_tsvector('english', coalesce(p.title, '')), 'A')
          || setweight(to_tsvector('english', coalesce(p.excerpt, '')), 'B')
          || setweight(to_tsvector('english', coalesce(p.content, '')), 'C')
        ) as wvec
      from public.posts p
      where p.status = 'published'
    ),
    scored as (
      select
        s.*,
        (
          case when tsq_and::text <> '' then ts_rank_cd(s.wvec, tsq_and, 1) else 0 end * 3.0
          + case when tsq_or::text <> '' then ts_rank_cd(s.wvec, tsq_or, 1) else 0 end
          + case when slug_key <> '' and s.post_slug = slug_key then 12.0 else 0 end
          + case
              when learning_hint
                and (
                  s.post_slug like '%agentic-ai-roadmap%'
                  or s.post_title ~* 'agentic ai roadmap'
                )
              then 5.0
              else 0
            end
          + (
            select coalesce(sum(
              case
                when position(lower(tok) in lower(s.post_title)) > 0 and length(tok) >= 4 then 1.6
                when position(lower(tok) in lower(s.post_title)) > 0 then 0.8
                when position(lower(tok) in lower(coalesce(s.post_excerpt, ''))) > 0 and length(tok) >= 4 then 0.7
                when position(lower(tok) in lower(coalesce(s.post_excerpt, ''))) > 0 then 0.3
                when position(lower(tok) in lower(s.cleaned)) > 0 and length(tok) >= 4 then 0.9
                when position(lower(tok) in lower(s.cleaned)) > 0 then 0.2
                else 0
              end
            ), 0)
            from unnest(coalesce(lexemes, array[]::text[])) as tok
          )
          + (
            select coalesce(sum(
              case
                when position(op in coalesce(s.post_title, '') || coalesce(s.post_content, '')) > 0 then 2.5
                else 0
              end
            ), 0)
            from unnest(ops) as op
          )
        )::real as score
      from posts_pub s
    ),
    picked as (
      select *
      from scored
      where score > 0.001
         or (slug_key <> '' and post_slug = slug_key)
      order by score desc, published_at desc
      limit lim
    ),
    fallback as (
      select s.*, 0::real as score
      from posts_pub s
      where not exists (select 1 from picked)
      order by s.published_at desc
      limit lim
    )
    select * from picked
    union all
    select * from fallback
    order by score desc, published_at desc
  loop
    slug := rec.post_slug;
    title := rec.post_title;
    excerpt := rec.post_excerpt;
    rank := rec.score;

    if rec.score = 0 and slug_key = '' then
      snippet := '';
      return next;
      continue;
    end if;

    cleaned := rec.cleaned;
    opening := left(trim(cleaned), 1200);
    max_snip := case when rec.post_slug = slug_key then 5500 else 3600 end;

    select string_agg(piece, ' ... ' order by ord)
    into best_parts
    from (
      select
        t.ord,
        left(trim(t.piece), 1600) as piece,
        (
          select count(*)
          from unnest(coalesce(lexemes, array[]::text[])) lex
          where position(lex in lower(t.piece)) > 0
        )
        + (
          select count(*) * 3
          from unnest(ops) as op
          where position(op in t.piece) > 0
        ) as hit
      from regexp_split_to_table(
        regexp_replace(cleaned, '[[:space:]]*#{1,3}[[:space:]]+', ' <<<H>>> ', 'g'),
        ' <<<H>>> '
      ) with ordinality as t(piece, ord)
      where length(trim(t.piece)) > 80
        and t.ord > 1
      order by hit desc, t.ord
      limit case when rec.post_slug = slug_key then 5 else 3 end
    ) ranked
    where hit > 0
       or (tsq_and::text = '' and tsq_or::text = '' and slug_key = rec.post_slug);

    assembled := trim(both ' ' from concat_ws(' ... ', nullif(opening, ''), nullif(best_parts, '')));
    if assembled is null or assembled = '' then
      assembled := opening;
    end if;
    snippet := left(assembled, max_snip);
    return next;
  end loop;
end;
$fn$;

revoke all on function public.search_published_posts(text, integer, text) from public;
grant execute on function public.search_published_posts(text, integer, text) to anon, authenticated;

comment on function public.search_published_posts(text, integer, text) is
  'FTS plus chunked snippets over published posts for the RankCore Assistant. Invoker rights; RLS applies. Optional p_slug always includes that published post.';

notify pgrst, 'reload schema';

-- Remove the temporary preview function if it was left from a rehearsal.
drop function if exists public.search_published_posts_preview(text, integer, text);
