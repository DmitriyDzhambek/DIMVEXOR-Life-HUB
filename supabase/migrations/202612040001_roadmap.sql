create table if not exists public.roadmap_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.roadmap_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null default 'Общее',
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
