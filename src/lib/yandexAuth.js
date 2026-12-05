/*
 * Вход через Яндекс ID.
 *
 * Устройство:
 * 1. Пользователь жмёт «Войти через Яндекс» — Supabase уводит его на
 *    oauth.yandex.ru и возвращает обратно с кодом.
 * 2. Supabase сам обменивает код на токен и создаёт запись в auth.users.
 * 3. Роль решает не Яндекс, а наша база: владелец — тот, кто попал в
 *    public.roadmap_admins. Остальные остаются обычными читателями.
 *
 * Провайдер заводится в Supabase один раз (Dashboard → Authentication →
 * Sign In / Providers → New Provider → Manual configuration), потому что
 * Яндекс не отдаёт OIDC-discovery документ:
 *   identifier        custom:yandex
 *   authorization URL https://oauth.yandex.ru/authorize
 *   token URL         https://oauth.yandex.ru/token
 *   userinfo URL      https://login.yandex.ru/info?format=json
 *   scopes            login:email login:info
 * Подробная инструкция — в docs/yandex-auth.md.
 */

export const YANDEX_PROVIDER_ID = 'custom:yandex'

/** Куда вернуть пользователя после Яндекса. */
export function ownerRedirectUrl() {
  const origin = globalThis.location?.origin || ''
  return `${origin}/owner`
}

/**
 * Запускает вход через Яндекс.
 * Возвращает { error } либо { redirected: true } — дальше страницу
 * отрисует уже сам Supabase после возврата с oauth.yandex.ru.
 */
export async function signInWithYandex(supabase, redirectTo = ownerRedirectUrl()) {
  if (!supabase) {
    return { error: 'Облачное хранилище не подключено.' }
  }

  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: YANDEX_PROVIDER_ID,
      options: {
        redirectTo,
        scopes: 'login:email login:info',
      },
    })
    if (error) throw error
    return { redirected: true }
  } catch (error) {
    const message = String(error?.message || error || '')
    // Самая частая причина на старте — провайдер ещё не создан в Supabase.
    if (/provider is not enabled|not enabled|unsupported provider/i.test(message)) {
      return {
        error:
          'Вход через Яндекс ещё не включён в Supabase. Добавьте провайдер custom:yandex '
          + '(Authentication → Sign In / Providers → New Provider → Manual configuration).',
      }
    }
    return { error: `Не удалось начать вход через Яндекс: ${message}` }
  }
}
