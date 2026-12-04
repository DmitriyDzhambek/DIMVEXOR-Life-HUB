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
