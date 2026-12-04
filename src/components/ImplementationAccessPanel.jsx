import { useState } from 'react'

function ImplementationAccessPanel({
  localMode,
  configurationError,
  authReady,
  authBusy,
  session,
  isAdmin,
  isEditing,
  setIsEditing,
  onSignIn,
  onSignOut,
  error,
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  return (
    <section className="implementation-access wood-panel" aria-label="Доступ владельца блога">
      {localMode && (
        <div className="implementation-access__local">
          <div>
            <strong>Локальный режим</strong>
            <p>
              Записи и фото хранятся только в этом браузере. Режим редактирования здесь не является
              авторизацией и не защищает данные на общем устройстве.
            </p>
          </div>
          <button
            className="roadmap-action roadmap-action--primary"
            type="button"
            aria-pressed={isEditing}
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? 'Выключить редактирование' : 'Включить редактирование'}
          </button>
        </div>
      )}

      {configurationError && (
        <p className="roadmap-notice roadmap-notice--error" role="alert">
          Облачная конфигурация заполнена не полностью. Проверьте VITE_SUPABASE_URL и
          VITE_SUPABASE_ANON_KEY.
        </p>
      )}

      {!localMode && !configurationError && !authReady && (
        <p className="roadmap-notice" role="status">Проверяем права администратора…</p>
      )}

      {!localMode && !configurationError && authReady && isAdmin && (
        <div className="roadmap-auth__signed-in">
          <p><strong>Владелец блога</strong><span>{session?.user?.email}</span></p>
          <button className="roadmap-action" type="button" disabled={authBusy} onClick={onSignOut}>
            Выйти
          </button>
        </div>
      )}

      {!localMode && !configurationError && authReady && !isAdmin && (
        session
          ? <p className="roadmap-notice">У этой учётной записи нет прав владельца блога.</p>
          : (
            <form
              className="roadmap-auth__form"
              onSubmit={(event) => {
                event.preventDefault()
                void onSignIn(email, password)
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
              <button className="roadmap-action roadmap-action--primary" type="submit" disabled={authBusy}>
                Войти
              </button>
              <small>Доступ определяется Supabase Authentication и политиками базы данных.</small>
            </form>
          )
      )}

      {error && <p className="roadmap-notice roadmap-notice--error" role="alert">{error}</p>}
    </section>
  )
}

export default ImplementationAccessPanel
