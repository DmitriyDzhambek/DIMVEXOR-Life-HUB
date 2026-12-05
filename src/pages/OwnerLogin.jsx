import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { supabase } from '../lib/supabaseClient.js'
import { signInWithYandex } from '../lib/yandexAuth.js'

/**
 * Отдельный вход владельца.
 *
 * Читателю эта страница не нужна: он читает сайт, голосует и предлагает идеи
 * без учётной записи. Здесь входят только для того, чтобы редактировать.
 * Права выдаёт база (public.roadmap_admins), а не сам факт входа через Яндекс:
 * любой может войти как читатель, но редактировать будет только владелец.
 */
function OwnerLogin() {
  const { access } = useBlogEditor()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const isOwner = Boolean(access.isAdmin)

  // Владельца сразу отправляем в кабинет: ему здесь делать нечего.
  useEffect(() => {
    if (isOwner) navigate('/studio', { replace: true })
  }, [isOwner, navigate])

  async function handleYandex() {
    setBusy(true)
    setError('')
    const result = await signInWithYandex(supabase)
    if (result.error) {
      setError(result.error)
      setBusy(false)
    }
    // При успехе браузер уходит на oauth.yandex.ru — сбрасывать busy не нужно.
  }

  async function handleSignOut() {
    setBusy(true)
    setError('')
    await access.signOut()
    setBusy(false)
  }

  return (
    <DevelopmentShell>
      <main className="owner-page">
        <header className="owner-card">
          <span className="owner-card__kicker">СЛУЖЕБНЫЙ ВХОД</span>
          <h1>Вход владельца</h1>
          <p className="owner-card__intro">
            Редактирование сайта доступно только владельцу. Войдите тем аккаунтом
            Яндекса, чей email указан в списке владельцев проекта.
          </p>

          {access.authReady && access.session && (
            <p className={`owner-card__status${isOwner ? ' is-owner' : ''}`} role="status">
              {isOwner
                ? 'Вы вошли как владелец.'
                : `Вы вошли как читатель (${access.session.user.email || 'без email'}). Редактирование недоступно.`}
            </p>
          )}

          <div className="owner-card__actions">
            <button
              className="owner-yandex"
              type="button"
              disabled={busy || !access.authReady}
              onClick={() => void handleYandex()}
            >
              <span className="owner-yandex__mark" aria-hidden="true">Я</span>
              {busy ? 'Переходим к Яндексу…' : 'Войти через Яндекс'}
            </button>

            {access.session && (
              <button className="ui-button ui-button--quiet" type="button" disabled={busy} onClick={() => void handleSignOut()}>
                Выйти из аккаунта
              </button>
            )}
          </div>

          {error && <p className="ui-notice ui-notice--error" role="alert">{error}</p>}

          <p className="owner-card__note">
            Читателям вход не требуется: идеи и голоса работают без учётной записи.
            Если вы просто читаете блог, вернитесь <Link to="/">на главную</Link>.
          </p>
        </header>
      </main>
    </DevelopmentShell>
  )
}

export default OwnerLogin
