-- DIMVEXOR LIFE — доступ владельца.
--
-- Задача: редактирование включает только владелец. Читатель может войти
-- (в том числе через Яндекс), но остаётся читателем: он видит сайт, голосует
-- и предлагает идеи, а прав на правку контента у него нет.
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

-- Читать allowlist может только действующий владелец. Записывать — только
-- через SQL Editor под service_role, поэтому insert/update политик нет.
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

-- Выполните один раз после добавления своего email в allowlist:
--   select public.sync_owners_from_allowlist();

-- Читателю эта функция не нужна и недоступна: её может вызвать только
-- анонимный ключ в рамках RLS-политик, а запись в roadmap_admins закрыта.
revoke all on function public.sync_owners_from_allowlist() from public, anon, authenticated;
revoke all on function public.grant_owner_from_allowlist() from public, anon, authenticated;
