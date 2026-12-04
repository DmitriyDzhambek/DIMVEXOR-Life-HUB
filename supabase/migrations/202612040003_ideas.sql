create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 5 and 120),
  description text not null check (char_length(btrim(description)) between 20 and 4000),
  category text not null check (category in ('features', 'design', 'gameplay', 'automation', 'improvements', 'other')),
  project_id text not null default '',
  project_name text not null default '',
  author_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null check (char_length(btrim(author_name)) between 2 and 40),
  status text not null default 'new'
    check (status in ('new', 'under_review', 'approved', 'planned', 'in_development', 'implemented', 'rejected')),
  pinned boolean not null default false,
  links text[] not null default '{}',
  roadmap_task_id uuid unique references public.roadmap_tasks (id) on delete set null,
  implementation_id uuid references public.implementations (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (cardinality(links) <= 3)
);

create table if not exists public.idea_votes (
  idea_id uuid not null references public.ideas (id) on delete cascade,
  voter_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (idea_id, voter_id)
);

create table if not exists public.idea_comments (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null check (char_length(btrim(author_name)) between 2 and 40),
  body text not null check (char_length(btrim(body)) between 2 and 1000),
  status text not null default 'pending' check (status in ('pending', 'visible', 'hidden')),
  created_at timestamptz not null default now()
);

create index if not exists ideas_public_order_idx on public.ideas (pinned desc, created_at desc);
create index if not exists ideas_filters_idx on public.ideas (category, status, project_id);
create index if not exists idea_comments_idea_date_idx on public.idea_comments (idea_id, created_at);

drop trigger if exists ideas_set_updated_at on public.ideas;
create trigger ideas_set_updated_at
before update on public.ideas
for each row execute function public.set_roadmap_updated_at();

alter table public.ideas enable row level security;
alter table public.idea_votes enable row level security;
alter table public.idea_comments enable row level security;

drop policy if exists "Visible ideas are publicly readable" on public.ideas;
create policy "Visible ideas are publicly readable"
on public.ideas for select to anon, authenticated
using (status in ('under_review', 'approved', 'planned', 'in_development', 'implemented'));

drop policy if exists "Idea admins can read all ideas" on public.ideas;
create policy "Idea admins can read all ideas"
on public.ideas for select to authenticated
using (public.is_roadmap_admin());

drop policy if exists "Idea admins manage ideas" on public.ideas;
create policy "Idea admins manage ideas"
on public.ideas for all to authenticated
using (public.is_roadmap_admin())
with check (public.is_roadmap_admin());

drop policy if exists "Visible idea comments are publicly readable" on public.idea_comments;
create policy "Visible idea comments are publicly readable"
on public.idea_comments for select to anon, authenticated
using (
  status = 'visible'
  and exists (
    select 1 from public.ideas
    where id = idea_id
      and status in ('under_review', 'approved', 'planned', 'in_development', 'implemented')
  )
);

drop policy if exists "Idea admins can read all comments" on public.idea_comments;
create policy "Idea admins can read all comments"
on public.idea_comments for select to authenticated
using (public.is_roadmap_admin());

drop policy if exists "Idea admins manage comments" on public.idea_comments;
create policy "Idea admins manage comments"
on public.idea_comments for all to authenticated
using (public.is_roadmap_admin())
with check (public.is_roadmap_admin());

revoke all on public.idea_votes from public, anon, authenticated;
revoke all on public.ideas, public.idea_comments from public, anon, authenticated;
grant select (
  id, title, description, category, project_id, project_name, author_name,
  status, pinned, links, roadmap_task_id, implementation_id, created_at, updated_at
) on public.ideas to anon, authenticated;
grant select (id, idea_id, author_name, body, status, created_at)
on public.idea_comments to anon, authenticated;
grant insert, update, delete on public.ideas, public.idea_comments to authenticated;

create or replace function public.submit_idea(
  p_title text,
  p_description text,
  p_category text,
  p_project_id text,
  p_project_name text,
  p_author_name text,
  p_links text[] default '{}',
  p_website text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_idea_id uuid;
begin
  if v_user_id is null then
    raise exception 'Anonymous sign-in is required to submit an idea.';
  end if;
  if coalesce(btrim(p_website), '') <> '' then
    raise exception 'Submission rejected.';
  end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 5 and 120 then
    raise exception 'Idea title must contain between 5 and 120 characters.';
  end if;
  if char_length(btrim(coalesce(p_description, ''))) not between 20 and 4000 then
    raise exception 'Idea description must contain between 20 and 4000 characters.';
  end if;
  if char_length(btrim(coalesce(p_author_name, ''))) not between 2 and 40 then
    raise exception 'Author name must contain between 2 and 40 characters.';
  end if;
  if coalesce(p_category, '') not in ('features', 'design', 'gameplay', 'automation', 'improvements', 'other') then
    raise exception 'Unknown idea category.';
  end if;
  if cardinality(coalesce(p_links, '{}'::text[])) > 3 then
    raise exception 'At most three links may be attached.';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_links, '{}'::text[])) as submitted_links(link)
    where coalesce(btrim(link), '') !~* '^https?://[^[:space:]]+$'
  ) then
    raise exception 'Attached links must use http or https.';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_user_id::text));
  if (
    select count(*) from public.ideas
    where author_id = v_user_id and created_at > now() - interval '24 hours'
  ) >= 3 then
    raise exception 'Idea submission rate limit reached. Try again later.';
  end if;

  insert into public.ideas (
    title, description, category, project_id, project_name, author_id, author_name, links, status
  ) values (
    btrim(p_title), btrim(p_description), p_category, coalesce(p_project_id, ''),
    coalesce(p_project_name, ''), v_user_id, btrim(p_author_name),
    coalesce(p_links, '{}'::text[]), 'new'
  )
  returning id into v_idea_id;

  return v_idea_id;
end;
$$;

create or replace function public.get_idea_vote_counts(p_idea_ids uuid[])
returns table (idea_id uuid, vote_count bigint, has_voted boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select requested.idea_id,
    count(votes.voter_id)::bigint,
    coalesce(bool_or(votes.voter_id = auth.uid()), false)
  from unnest(coalesce(p_idea_ids, '{}'::uuid[])) as requested(idea_id)
  left join public.idea_votes as votes on votes.idea_id = requested.idea_id
  where exists (
    select 1
    from public.ideas as idea
    where idea.id = requested.idea_id
      and (
        idea.status in ('under_review', 'approved', 'planned', 'in_development', 'implemented')
        or public.is_roadmap_admin()
      )
  )
  group by requested.idea_id;
$$;

create or replace function public.toggle_idea_vote(p_idea_id uuid)
returns table (has_voted boolean, vote_count bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_has_voted boolean;
  v_vote_count bigint;
begin
  if v_user_id is null then
    raise exception 'Anonymous sign-in is required to vote.';
  end if;

  perform 1
  from public.ideas
  where id = p_idea_id
    and status in ('under_review', 'approved', 'planned', 'in_development', 'implemented')
  for update;
  if not found then
    raise exception 'Idea is not available for voting.';
  end if;

  select exists (
    select 1 from public.idea_votes
    where idea_id = p_idea_id and voter_id = v_user_id
  ) into v_has_voted;

  if v_has_voted then
    delete from public.idea_votes
    where idea_id = p_idea_id and voter_id = v_user_id;
  else
    insert into public.idea_votes (idea_id, voter_id) values (p_idea_id, v_user_id);
  end if;

  select count(*) into v_vote_count
  from public.idea_votes where idea_id = p_idea_id;

  return query select not v_has_voted, v_vote_count;
end;
$$;

create or replace function public.submit_idea_comment(
  p_idea_id uuid,
  p_author_name text,
  p_body text,
  p_website text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_comment_id uuid;
begin
  if v_user_id is null then
    raise exception 'Anonymous sign-in is required to comment.';
  end if;
  if coalesce(btrim(p_website), '') <> '' then
    raise exception 'Submission rejected.';
  end if;
  if char_length(btrim(coalesce(p_author_name, ''))) not between 2 and 40 then
    raise exception 'Author name must contain between 2 and 40 characters.';
  end if;
  if char_length(btrim(coalesce(p_body, ''))) not between 2 and 1000 then
    raise exception 'Comment must contain between 2 and 1000 characters.';
  end if;
  if not exists (
    select 1 from public.ideas
    where id = p_idea_id
      and status in ('under_review', 'approved', 'planned', 'in_development', 'implemented')
  ) then
    raise exception 'Idea is not available for comments.';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_user_id::text));
  if (
    select count(*) from public.idea_comments
    where author_id = v_user_id and created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'Comment rate limit reached. Try again later.';
  end if;

  insert into public.idea_comments (idea_id, author_id, author_name, body, status)
  values (p_idea_id, v_user_id, btrim(p_author_name), btrim(p_body), 'pending')
  returning id into v_comment_id;

  return v_comment_id;
end;
$$;

create or replace function public.create_roadmap_task_from_idea(p_idea_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_idea public.ideas%rowtype;
  v_task_id uuid;
begin
  if not public.is_roadmap_admin() then
    raise exception 'Roadmap administrator access is required.';
  end if;

  select * into v_idea from public.ideas where id = p_idea_id for update;
  if not found then
    raise exception 'Idea was not found.';
  end if;
  if v_idea.roadmap_task_id is not null then
    return v_idea.roadmap_task_id;
  end if;
  if v_idea.status not in ('approved', 'planned') then
    raise exception 'Only approved ideas can be added to the roadmap.';
  end if;

  insert into public.roadmap_tasks (
    title, description, category, status, priority, progress, notes
  ) values (
    v_idea.title, v_idea.description,
    case v_idea.category
      when 'features' then 'Новые функции'
      when 'design' then 'Дизайн'
      when 'gameplay' then 'Игровые механики'
      when 'automation' then 'Автоматизация'
      when 'improvements' then 'Улучшения'
      else 'Другие предложения'
    end,
    'planned', 'medium', 0,
    'Создано из идеи сообщества ' || v_idea.id::text
  )
  returning id into v_task_id;

  update public.ideas
  set roadmap_task_id = v_task_id, status = 'planned'
  where id = v_idea.id;

  return v_task_id;
end;
$$;

revoke all on function public.submit_idea(text, text, text, text, text, text, text[], text) from public;
revoke all on function public.get_idea_vote_counts(uuid[]) from public;
revoke all on function public.toggle_idea_vote(uuid) from public;
revoke all on function public.submit_idea_comment(uuid, text, text, text) from public;
revoke all on function public.create_roadmap_task_from_idea(uuid) from public;

grant execute on function public.submit_idea(text, text, text, text, text, text, text[], text) to anon, authenticated;
grant execute on function public.get_idea_vote_counts(uuid[]) to anon, authenticated;
grant execute on function public.toggle_idea_vote(uuid) to anon, authenticated;
grant execute on function public.submit_idea_comment(uuid, text, text, text) to anon, authenticated;
grant execute on function public.create_roadmap_task_from_idea(uuid) to authenticated;
