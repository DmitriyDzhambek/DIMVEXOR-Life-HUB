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
