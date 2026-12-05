/*
 * Публичная конфигурация Supabase.
 *
 * Здесь лежит только публикуемый ключ (sb_publishable_…). Такой ключ по
 * определению попадает в браузерный бандл и не является секретом: доступ к
 * данным ограничивают политики RLS, а не скрытность ключа. Секретный ключ
 * (service_role / sb_secret_…) сюда класть нельзя никогда.
 *
 * Переменные окружения имеют приоритет. Запасные значения нужны, чтобы
 * production-сборка без настроенного окружения не превращалась в «локальный
 * режим» и не блокировала кабинет владельца.
 */
const FALLBACK_URL = 'https://tlqznkpygumqjnquwnyx.supabase.co'
const FALLBACK_KEY = 'sb_publishable_5HeCdeu43h1FZzpizpVgNg_msPA6wre'

const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || ''
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || ''

// Если задана только часть переменных — это ошибка конфигурации, а не повод
// подставлять запасные значения: иначе рассинхрон ключа и адреса не заметят.
export const supabaseConfigError = Boolean(envUrl) !== Boolean(envKey)

export const supabaseUrl = supabaseConfigError ? '' : envUrl || FALLBACK_URL
export const supabaseKey = supabaseConfigError ? '' : envKey || FALLBACK_KEY

// Запасная пара всегда полная, поэтому без ошибки конфигурации клиент готов.
export const isSupabaseConfigured = !supabaseConfigError
