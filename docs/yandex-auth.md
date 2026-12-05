# Вход владельца через Яндекс ID

Редактирование сайта доступно только владельцу. Читателям вход не нужен:
они читают, голосуют и предлагают идеи без учётной записи.

Роль определяет **база**, а не провайдер входа. Поэтому войти через Яндекс
может любой, но редактировать будет только тот, кто попал в
`public.roadmap_admins`.

## Как это устроено

```
Читатель  → читает сайт, голосует, предлагает идеи (анонимная сессия)
Владелец  → /owner → Яндекс ID → Supabase создаёт пользователя
          → триггер сверяет email с owner_allowlist
          → добавляет в roadmap_admins → открывается /studio
```

Точка входа — **/owner**. Ссылки в публичном меню нет.
Кабинет — **/studio**, закрыт от поисковых систем.

## Шаг 1. Приложение в Яндексе

1. Откройте <https://oauth.yandex.ru/client/new>.
2. Заполните:
   - **Название** — DIMVEXOR LIFE;
   - **Платформа** — Веб-сервисы;
   - **Redirect URI** — `https://tlqznkpygumqjnquwnyx.supabase.co/auth/v1/callback`
3. В разделе «Доступ к данным» добавьте:
   - `login:email` — чтобы получить email владельца;
   - `login:info` — имя и аватар.
4. Сохраните и скопируйте **ClientID** и **Client secret**.

> Redirect URI указывает на Supabase, а не на ваш домен: код обменивает
> Supabase, а сайт получает уже готовую сессию.

## Шаг 2. Провайдер в Supabase

У Яндекса **нет** OIDC-discovery документа (`/.well-known/openid-configuration`
отдаёт 404), поэтому нужен ручной OAuth2-провайдер, а не auto-discovery.

Dashboard → **Authentication** → **Sign In / Providers** →
**New Provider** → **Manual configuration**:

| Поле | Значение |
| --- | --- |
| Identifier | `custom:yandex` |
| Client ID | из шага 1 |
| Client Secret | из шага 1 |
| Authorization URL | `https://oauth.yandex.ru/authorize` |
| Token URL | `https://oauth.yandex.ru/token` |
| UserInfo URL | `https://login.yandex.ru/info?format=json` |
| Scopes | `login:email login:info` |

После создания включите провайдер.

## Шаг 3. Разрешённые адреса возврата

Dashboard → **Authentication** → **URL Configuration**:

- **Site URL** — `https://dimvexor-life-hub-hbem.vercel.app`
- **Redirect URLs** — добавьте:
  - `https://dimvexor-life-hub-hbem.vercel.app/owner`
  - `https://dimvexor-life-hub-hbem.vercel.app/studio`
  - `http://127.0.0.1:5190/owner` (для локальной проверки)

## Шаг 4. Схема базы

В SQL Editor примените файлы из `supabase/migrations/` по порядку либо
готовый `supabase/apply_all.sql`. Он идемпотентен — повторный запуск безопасен.

## Шаг 5. Назначить владельца

```sql
-- 1. Разрешить этот email стать владельцем
insert into public.owner_allowlist (email, note)
values ('you@yandex.ru', 'владелец сайта')
on conflict (email) do nothing;

-- 2. Выдать права уже существующему пользователю (если он входил раньше)
select public.sync_owners_from_allowlist();
```

Дальше достаточно войти через Яндекс на `/owner`: триггер сам добавит
пользователя в `roadmap_admins`.

Проверить, кто владелец:

```sql
select a.user_id, u.email, a.created_at
from public.roadmap_admins a
join auth.users u on u.id = a.user_id;
```

## Что защищает от лишних прав

- **RLS.** Запись в таблицы контента разрешена только `is_roadmap_admin()`.
  Читатель с валидной сессией получает ошибку записи, а не доступ.
- **Интерфейс.** Редактор включается только при `isAdmin`; у читателя
  кнопки правки не отображаются вовсе.
- **Allowlist.** Сам факт успешного входа через Яндекс прав не даёт —
  нужен email из списка.

## Если вход не срабатывает

| Симптом | Причина |
| --- | --- |
| «Провайдер не включён» | шаг 2 не завершён или провайдер выключен |
| Возврат на главную без сессии | `/owner` нет в Redirect URLs (шаг 3) |
| Вход есть, правки нет | email не в `owner_allowlist` или не вызван `sync_owners_from_allowlist()` |
| `redirect_uri` mismatch на Яндексе | Redirect URI в приложении не совпадает с Supabase-адресом из шага 1 |
