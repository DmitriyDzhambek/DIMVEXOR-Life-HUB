import { useState } from 'react'

function IdeasAccessPanel({ access }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  if (access.localMode) {
    return (
      <section className="ideas-access wood-panel" aria-label="Настройка сообщества">
        <strong>Сообщество ожидает подключения</strong>
        <p>
          Для общих предложений, защищённого голосования и модерируемых комментариев настройте
          Supabase. Локальное хранилище намеренно не используется для голосов или публичных идей.
        </p>
      </section>
    )
  }

  if (access.configurationError) {
    return (
      <p className="roadmap-notice roadmap-notice--error" role="alert">
        Проверьте конфигурацию Supabase: VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.
      </p>
    )
  }

  if (!access.authReady) {
    return <p className="roadmap-notice" role="status">Проверяем права владельца блога…</p>
  }

  return (
    <section className="ideas-access wood-panel" aria-label="Вход владельца блога">
      {access.isAdmin
        ? (
          <div className="ideas-access__signed-in">
            <p><strong>Управление сообществом</strong><span>{access.session?.user?.email}</span></p>
            <button className="roadmap-action" type="button" disabled={access.authBusy} onClick={access.signOut}>Выйти</button>
          </div>
        )
        : (
          <>
            <p className="ideas-access__intro">
              {access.session?.user?.is_anonymous
                ? 'Вы вошли как посетитель. Владелец блога может войти ниже для модерации.'
                : 'Посетителям не нужно регистрироваться: защищённая анонимная сессия создаётся при отправке идеи или голоса.'}
            </p>
            <form
              className="ideas-access__form"
              onSubmit={(event) => {
                event.preventDefault()
                void access.signIn(email, password)
                setPassword('')
              }}
            >
              <label>
                Email владельца
                <input autoComplete="username" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
              </label>
              <label>
                Пароль
                <input autoComplete="current-password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} />
              </label>
              <button className="roadmap-action" type="submit" disabled={access.authBusy}>Вход владельца</button>
            </form>
          </>
        )}
      {access.authError && <p className="roadmap-notice roadmap-notice--error" role="alert">{access.authError}</p>}
    </section>
  )
}

export default IdeasAccessPanel
