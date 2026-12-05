-- DIMVEXOR LIFE — полная схема базы данных.
--
-- Как применить:
--   1. Откройте https://supabase.com/dashboard/project/tlqznkpygumqjnquwnyx/sql/new
--   2. Вставьте ВСЁ содержимое этого файла.
--   3. Нажмите Run.
--
-- Скрипт идемпотентен: повторный запуск не удаляет данные и не падает
-- на уже созданных таблицах, политиках и функциях.
--
-- После применения назначьте владельца сайта (email, с которым входите через Яндекс):
--   insert into public.owner_allowlist (email, note)
--   values ('you@yandex.ru', 'владелец сайта')
--   on conflict (email) do nothing;
--   select public.sync_owners_from_allowlist();
--
-- Дальше вход на /owner через Яндекс выдаст права автоматически.
--
-- ============================================================
-- Файл: 202612040001_roadmap.sql
-- ============================================================

create table if not exists public.roadmap_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.roadmap_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null default 'РћР±С‰РµРµ',
  status text not null default 'planned'
    check (status in ('planned', 'in_progress', 'review', 'completed')),
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'critical')),
  progress integer not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now(),
  planned_end_date date,
  completed_at date,
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.roadmap_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  task_id uuid references public.roadmap_tasks (id) on delete set null,
  blocks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_roadmap_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.roadmap_admins
    where user_id = auth.uid()
  );
$$;

create or replace function public.set_roadmap_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists roadmap_tasks_set_updated_at on public.roadmap_tasks;
create trigger roadmap_tasks_set_updated_at
before update on public.roadmap_tasks
for each row execute function public.set_roadmap_updated_at();

drop trigger if exists roadmap_posts_set_updated_at on public.roadmap_posts;
create trigger roadmap_posts_set_updated_at
before update on public.roadmap_posts
for each row execute function public.set_roadmap_updated_at();

alter table public.roadmap_admins enable row level security;
alter table public.roadmap_tasks enable row level security;
alter table public.roadmap_posts enable row level security;

drop policy if exists "Admins can read their own roadmap membership" on public.roadmap_admins;
create policy "Admins can read their own roadmap membership"
on public.roadmap_admins for select to authenticated
using (user_id = auth.uid());

drop policy if exists "Roadmap tasks are publicly readable" on public.roadmap_tasks;
create policy "Roadmap tasks are publicly readable"
on public.roadmap_tasks for select to anon, authenticated
using (true);

drop policy if exists "Roadmap admins manage tasks" on public.roadmap_tasks;
create policy "Roadmap admins manage tasks"
on public.roadmap_tasks for all to authenticated
using (public.is_roadmap_admin())
with check (public.is_roadmap_admin());

drop policy if exists "Published roadmap posts are publicly readable" on public.roadmap_posts;
create policy "Published roadmap posts are publicly readable"
on public.roadmap_posts for select to anon, authenticated
using (status = 'published');

drop policy if exists "Roadmap admins can read drafts" on public.roadmap_posts;
create policy "Roadmap admins can read drafts"
on public.roadmap_posts for select to authenticated
using (status = 'draft' and public.is_roadmap_admin());

drop policy if exists "Roadmap admins manage posts" on public.roadmap_posts;
create policy "Roadmap admins manage posts"
on public.roadmap_posts for all to authenticated
using (public.is_roadmap_admin())
with check (public.is_roadmap_admin());

revoke all on function public.is_roadmap_admin() from public, anon;
grant execute on function public.is_roadmap_admin() to authenticated;
grant select on public.roadmap_admins to authenticated;
grant select on public.roadmap_tasks, public.roadmap_posts to anon, authenticated;
grant insert, update, delete on public.roadmap_tasks, public.roadmap_posts to authenticated;

insert into storage.buckets (id, name, public)
values ('roadmap-images', 'roadmap-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Roadmap images are publicly readable" on storage.objects;
create policy "Roadmap images are publicly readable"
on storage.objects for select to anon, authenticated
using (bucket_id = 'roadmap-images');

drop policy if exists "Roadmap admins upload images" on storage.objects;
create policy "Roadmap admins upload images"
on storage.objects for insert to authenticated
with check (bucket_id = 'roadmap-images' and public.is_roadmap_admin());

drop policy if exists "Roadmap admins update images" on storage.objects;
create policy "Roadmap admins update images"
on storage.objects for update to authenticated
using (bucket_id = 'roadmap-images' and public.is_roadmap_admin())
with check (bucket_id = 'roadmap-images' and public.is_roadmap_admin());

drop policy if exists "Roadmap admins delete images" on storage.objects;
create policy "Roadmap admins delete images"
on storage.objects for delete to authenticated
using (bucket_id = 'roadmap-images' and public.is_roadmap_admin());


-- ============================================================
-- Файл: 202612040002_implementations.sql
-- ============================================================

create table if not exists public.implementations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  project_id text not null default '',
  project_name text not null default '',
  summary text not null default '',
  details text not null default '',
  cover jsonb not null default '{}'::jsonb,
  features text[] not null default '{}',
  technologies text[] not null default '{}',
  created_at timestamptz not null default now(),
  completed_at date,
  status text not null
    check (status in ('completed', 'partial', 'needs_work')),
  visibility text not null default 'draft'
    check (visibility in ('draft', 'published')),
  gallery jsonb not null default '[]'::jsonb,
  video_urls text[] not null default '{}',
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.implementation_task_links (
  implementation_id uuid not null references public.implementations (id) on delete cascade,
  task_id uuid not null references public.roadmap_tasks (id) on delete cascade,
  primary key (implementation_id, task_id)
);

drop trigger if exists implementations_set_updated_at on public.implementations;
create trigger implementations_set_updated_at
before update on public.implementations
for each row execute function public.set_roadmap_updated_at();

alter table public.implementations enable row level security;
alter table public.implementation_task_links enable row level security;

drop policy if exists "Published implementations are publicly readable" on public.implementations;
create policy "Published implementations are publicly readable"
on public.implementations for select to anon, authenticated
using (visibility = 'published');

drop policy if exists "Implementation admins can read drafts" on public.implementations;
create policy "Implementation admins can read drafts"
on public.implementations for select to authenticated
using (visibility = 'draft' and public.is_roadmap_admin());

drop policy if exists "Implementation admins manage records" on public.implementations;
create policy "Implementation admins manage records"
on public.implementations for all to authenticated
using (public.is_roadmap_admin())
with check (public.is_roadmap_admin());

drop policy if exists "Published implementation task links are publicly readable" on public.implementation_task_links;
create policy "Published implementation task links are publicly readable"
on public.implementation_task_links for select to anon, authenticated
using (
  exists (
    select 1
    from public.implementations
    where id = implementation_id and visibility = 'published'
  )
);

drop policy if exists "Implementation admins can read all task links" on public.implementation_task_links;
create policy "Implementation admins can read all task links"
on public.implementation_task_links for select to authenticated
using (public.is_roadmap_admin());

drop policy if exists "Implementation admins manage task links" on public.implementation_task_links;
create policy "Implementation admins manage task links"
on public.implementation_task_links for all to authenticated
using (public.is_roadmap_admin())
with check (public.is_roadmap_admin());

grant select on public.implementations, public.implementation_task_links to anon, authenticated;
grant insert, update, delete on public.implementations, public.implementation_task_links to authenticated;

insert into storage.buckets (id, name, public)
values ('implementation-images', 'implementation-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Implementation images are publicly readable" on storage.objects;
create policy "Implementation images are publicly readable"
on storage.objects for select to anon, authenticated
using (bucket_id = 'implementation-images');

drop policy if exists "Implementation admins upload images" on storage.objects;
create policy "Implementation admins upload images"
on storage.objects for insert to authenticated
with check (bucket_id = 'implementation-images' and public.is_roadmap_admin());

drop policy if exists "Implementation admins update images" on storage.objects;
create policy "Implementation admins update images"
on storage.objects for update to authenticated
using (bucket_id = 'implementation-images' and public.is_roadmap_admin())
with check (bucket_id = 'implementation-images' and public.is_roadmap_admin());

drop policy if exists "Implementation admins delete images" on storage.objects;
create policy "Implementation admins delete images"
on storage.objects for delete to authenticated
using (bucket_id = 'implementation-images' and public.is_roadmap_admin());


-- ============================================================
-- Файл: 202612040003_ideas.sql
-- ============================================================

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
      when 'features' then 'РќРѕРІС‹Рµ С„СѓРЅРєС†РёРё'
      when 'design' then 'Р”РёР·Р°Р№РЅ'
      when 'gameplay' then 'РРіСЂРѕРІС‹Рµ РјРµС…Р°РЅРёРєРё'
      when 'automation' then 'РђРІС‚РѕРјР°С‚РёР·Р°С†РёСЏ'
      when 'improvements' then 'РЈР»СѓС‡С€РµРЅРёСЏ'
      else 'Р”СЂСѓРіРёРµ РїСЂРµРґР»РѕР¶РµРЅРёСЏ'
    end,
    'planned', 'medium', 0,
    'РЎРѕР·РґР°РЅРѕ РёР· РёРґРµРё СЃРѕРѕР±С‰РµСЃС‚РІР° ' || v_idea.id::text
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


-- ============================================================
-- Файл: 202612040004_persistent_site_storage.sql
-- ============================================================

create table if not exists public.site_settings (
  id text primary key default 'primary' check (id = 'primary'),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create table if not exists public.site_projects (
  id text primary key,
  title text not null,
  sort_order integer not null default 0,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_content_revisions (
  version integer primary key,
  settings jsonb not null,
  projects jsonb not null,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

create table if not exists public.site_media (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null check (bucket_id in ('site-images', 'site-videos', 'private-uploads')),
  object_path text not null unique,
  media_type text not null check (media_type in ('image', 'video', 'attachment')),
  visibility text not null check (visibility in ('public', 'private')),
  content_type text not null,
  file_size bigint not null check (file_size > 0),
  original_name text not null default '',
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  check (
    (bucket_id = 'site-images' and media_type = 'image' and visibility = 'public'
      and file_size <= 10485760
      and content_type in ('image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'))
    or
    (bucket_id = 'site-videos' and media_type = 'video' and visibility = 'public'
      and file_size <= 52428800
      and content_type in ('video/mp4', 'video/webm', 'video/quicktime'))
    or
    (bucket_id = 'private-uploads' and media_type = 'attachment' and visibility = 'private'
      and file_size <= 10485760
      and content_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf'))
  )
);

create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  email text not null check (char_length(btrim(email)) between 5 and 254),
  message text not null check (char_length(btrim(message)) between 10 and 4000),
  status text not null default 'new' check (status in ('new', 'in_review', 'answered', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists site_projects_order_idx on public.site_projects (sort_order, id);
create index if not exists site_media_visibility_idx on public.site_media (visibility, created_at desc);
create index if not exists contact_submissions_status_idx on public.contact_submissions (status, created_at desc);

alter table public.site_settings enable row level security;
alter table public.site_projects enable row level security;
alter table public.site_content_revisions enable row level security;
alter table public.site_media enable row level security;
alter table public.contact_submissions enable row level security;

drop policy if exists "Site settings are publicly readable" on public.site_settings;
create policy "Site settings are publicly readable"
on public.site_settings for select to anon, authenticated
using (id = 'primary');

drop policy if exists "Site projects are publicly readable" on public.site_projects;
create policy "Site projects are publicly readable"
on public.site_projects for select to anon, authenticated
using (true);

drop policy if exists "Site projects are managed by admins" on public.site_projects;
create policy "Site projects are managed by admins"
on public.site_projects for all to authenticated
using (public.is_roadmap_admin())
with check (public.is_roadmap_admin());

drop policy if exists "Site revisions are admin only" on public.site_content_revisions;
create policy "Site revisions are admin only"
on public.site_content_revisions for all to authenticated
using (public.is_roadmap_admin())
with check (public.is_roadmap_admin());

drop policy if exists "Public site media is readable" on public.site_media;
create policy "Public site media is readable"
on public.site_media for select to anon, authenticated
using (visibility = 'public');

drop policy if exists "Admins manage site media metadata" on public.site_media;
create policy "Admins manage site media metadata"
on public.site_media for all to authenticated
using (public.is_roadmap_admin())
with check (public.is_roadmap_admin());

drop policy if exists "Admins manage contact submissions" on public.contact_submissions;
create policy "Admins manage contact submissions"
on public.contact_submissions for all to authenticated
using (public.is_roadmap_admin())
with check (public.is_roadmap_admin());

revoke all on public.site_settings, public.site_projects, public.site_content_revisions,
  public.site_media, public.contact_submissions from public, anon, authenticated;

grant select (id, content, version, updated_at) on public.site_settings to anon, authenticated;
grant select (id, title, sort_order, data, updated_at) on public.site_projects to anon, authenticated;
grant select on public.site_content_revisions to authenticated;
grant select (id, bucket_id, object_path, media_type, visibility, content_type, file_size, original_name, created_at)
  on public.site_media to anon, authenticated;
grant insert, update, delete on public.site_projects, public.site_media to authenticated;
grant select, update, delete on public.contact_submissions to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('roadmap-images', 'roadmap-images', true, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']),
  ('implementation-images', 'implementation-images', true, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']),
  ('site-images', 'site-images', true, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']),
  ('site-videos', 'site-videos', true, 52428800,
    array['video/mp4', 'video/webm', 'video/quicktime']),
  ('private-uploads', 'private-uploads', false, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Site media objects are admin managed" on storage.objects;
create policy "Site media objects are admin managed"
on storage.objects for all to authenticated
using (
  bucket_id in ('site-images', 'site-videos', 'private-uploads')
  and public.is_roadmap_admin()
)
with check (
  bucket_id in ('site-images', 'site-videos', 'private-uploads')
  and public.is_roadmap_admin()
);

create or replace function public.save_site_content(p_content jsonb, p_expected_version integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current public.site_settings%rowtype;
  v_next_version integer;
begin
  if not public.is_roadmap_admin() then
    raise exception 'Site administrator access is required.';
  end if;
  if p_expected_version is null or p_expected_version < 0 then
    raise exception 'A valid expected content version is required.';
  end if;
  if jsonb_typeof(p_content) is distinct from 'object'
    or jsonb_typeof(p_content -> 'projects') is distinct from 'array' then
    raise exception 'Site content must include a projects array.';
  end if;
  if pg_column_size(p_content) > 1048576 then
    raise exception 'Site content is larger than the 1 MB limit.';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(p_content -> 'projects') as project(data)
    where nullif(btrim(project.data ->> 'id'), '') is null
      or nullif(btrim(project.data ->> 'title'), '') is null
  ) then
    raise exception 'Every project must have an id and title.';
  end if;

  select * into v_current
  from public.site_settings
  where id = 'primary'
  for update;

  if not found then
    if p_expected_version <> 0 then
      raise exception 'Site content changed in another session. Reload before saving.';
    end if;
    v_next_version := 1;
    insert into public.site_settings (id, content, version, updated_by)
    values ('primary', p_content - 'projects', v_next_version, auth.uid());
  else
    if v_current.version <> p_expected_version then
      raise exception 'Site content changed in another session. Reload before saving.';
    end if;

    insert into public.site_content_revisions (version, settings, projects, created_by)
    values (
      v_current.version,
      v_current.content,
      coalesce((
        select jsonb_agg(project.data order by project.sort_order)
        from public.site_projects as project
      ), '[]'::jsonb),
      v_current.updated_by
    )
    on conflict (version) do nothing;

    v_next_version := v_current.version + 1;
    update public.site_settings
    set content = p_content - 'projects',
        version = v_next_version,
        updated_at = now(),
        updated_by = auth.uid()
    where id = 'primary';
  end if;

  delete from public.site_projects
  where not exists (
    select 1
    from jsonb_array_elements(p_content -> 'projects') as project(data)
    where project.data ->> 'id' = public.site_projects.id
  );

  insert into public.site_projects (id, title, sort_order, data, updated_at)
  select
    btrim(project.data ->> 'id'),
    btrim(project.data ->> 'title'),
    project.ordinality::integer,
    project.data,
    now()
  from jsonb_array_elements(p_content -> 'projects') with ordinality as project(data, ordinality)
  on conflict (id) do update
  set title = excluded.title,
      sort_order = excluded.sort_order,
      data = excluded.data,
      updated_at = excluded.updated_at;

  return v_next_version;
end;
$$;

create or replace function public.submit_contact_submission(
  p_name text,
  p_email text,
  p_message text,
  p_website text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_submission_id uuid;
begin
  if v_user_id is null then
    raise exception 'A visitor session is required to send a message.';
  end if;
  if coalesce(btrim(p_website), '') <> '' then
    raise exception 'Submission rejected.';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 80 then
    raise exception 'Name must contain between 2 and 80 characters.';
  end if;
  if char_length(btrim(coalesce(p_email, ''))) not between 5 and 254
    or btrim(p_email) !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then
    raise exception 'Enter a valid email address.';
  end if;
  if char_length(btrim(coalesce(p_message, ''))) not between 10 and 4000 then
    raise exception 'Message must contain between 10 and 4000 characters.';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text));
  if (
    select count(*) from public.contact_submissions
    where author_id = v_user_id and created_at > now() - interval '24 hours'
  ) >= 3 then
    raise exception 'Message rate limit reached. Try again later.';
  end if;

  insert into public.contact_submissions (author_id, name, email, message)
  values (v_user_id, btrim(p_name), btrim(p_email), btrim(p_message))
  returning id into v_submission_id;

  return v_submission_id;
end;
$$;

revoke all on function public.save_site_content(jsonb, integer) from public;
revoke all on function public.submit_contact_submission(text, text, text, text) from public;
grant execute on function public.save_site_content(jsonb, integer) to authenticated;
grant execute on function public.submit_contact_submission(text, text, text, text) to anon, authenticated;

-- ============================================================
-- ВЛАДЕЛЕЦ САЙТА (202612040005_owner_access.sql)
-- ============================================================
-- Редактирование включает только владелец. Читатель может войти (в том
-- числе через Яндекс), но остаётся читателем: видит сайт, голосует и
-- предлагает идеи, а прав на правку контента у него нет.
--
-- Роль определяется не провайдером входа, а этой базой:
--   public.owner_allowlist  — список email, которым разрешено стать владельцем;
--   public.roadmap_admins   — фактический список владельцев (по user_id).
--
-- При первом входе пользователя с email из allowlist триггер автоматически
-- добавляет его в roadmap_admins. Повторный вход ничего не дублирует.

create table if not exists public.owner_allowlist (
  email text primary key,
  note text not null default '',
  created_at timestamptz not null default now()
);

comment on table public.owner_allowlist is
  'Email владельцев сайта. Строки добавляются вручную в SQL Editor; чтение закрыто.';

alter table public.owner_allowlist enable row level security;

drop policy if exists "Owners can read the owner allowlist" on public.owner_allowlist;
create policy "Owners can read the owner allowlist"
on public.owner_allowlist for select to authenticated
using (public.is_roadmap_admin());

/* Автоматическая выдача прав владельца при входе.
   Срабатывает на создание пользователя и на смену email. */
create or replace function public.grant_owner_from_allowlist()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  matched boolean;
begin
  if new.email is null then
    return new;
  end if;

  select exists (
    select 1 from public.owner_allowlist
    where lower(email) = lower(new.email)
  ) into matched;

  if matched then
    insert into public.roadmap_admins (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists grant_owner_from_allowlist on auth.users;
create trigger grant_owner_from_allowlist
after insert or update of email on auth.users
for each row execute function public.grant_owner_from_allowlist();

/* Приводит уже существующих пользователей к правам владельца.
   Полезно, если вход через Яндекс случился до добавления email в allowlist. */
create or replace function public.sync_owners_from_allowlist()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  inserted integer := 0;
begin
  with matched as (
    select u.id
    from auth.users u
    join public.owner_allowlist a on lower(a.email) = lower(u.email)
  ), added as (
    insert into public.roadmap_admins (user_id)
    select id from matched
    on conflict (user_id) do nothing
    returning 1
  )
  select count(*) into inserted from added;

  return inserted;
end;
$$;

revoke all on function public.sync_owners_from_allowlist() from public, anon, authenticated;
revoke all on function public.grant_owner_from_allowlist() from public, anon, authenticated;

-- После применения назначьте владельца (замените email на свой):
--   insert into public.owner_allowlist (email, note)
--   values ('you@yandex.ru', 'владелец сайта')
--   on conflict (email) do nothing;
--   select public.sync_owners_from_allowlist();


