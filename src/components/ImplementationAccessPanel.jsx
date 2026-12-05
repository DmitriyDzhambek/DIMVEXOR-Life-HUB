/**
 * Доступ к журналу реализаций.
 *
 * Вход владельца убран с публичной страницы: он живёт в кабинете /studio.
 * Здесь показываем только то, что важно читателю — состояние журнала
 * и доступность локального режима.
 */
function ImplementationAccessPanel({
  localMode,
  configurationError,
  authReady,
  authBusy,
  session,
  isAdmin,
  isEditing,
  setIsEditing,
  onSignOut,
  error,
}) {
  if (localMode) {
    return (
      <section className="implementation-access surface" aria-label="Локальный режим">
        <div className="implementation-access__local">
          <div>
            <strong>Локальный режим</strong>
            <p>
              Записи и фото хранятся только в этом браузере. Режим редактирования здесь не является
              авторизацией и не защищает данные на общем устройстве.
            </p>
          </div>
          <button
            className="ui-button ui-button--primary"
            type="button"
            aria-pressed={isEditing}
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? 'Выключить редактирование' : 'Включить редактирование'}
          </button>
        </div>
      </section>
    )
  }

  if (configurationError) {
    return (
      <p className="ui-notice ui-notice--error" role="alert">
        Облачная конфигурация заполнена не полностью. Проверьте VITE_SUPABASE_URL и
        VITE_SUPABASE_ANON_KEY.
      </p>
    )
  }

  if (!authReady) {
    return <p className="ui-notice" role="status">Проверяем права доступа…</p>
  }

  if (isAdmin) {
    return (
      <section className="implementation-access surface" aria-label="Режим модерации">
        <div className="implementation-access__local">
          <div>
            <strong>Режим модерации включён</strong>
            <p>{session?.user?.email}</p>
          </div>
          <button className="ui-button ui-button--quiet" type="button" disabled={authBusy} onClick={onSignOut}>
            Выйти
          </button>
        </div>
      </section>
    )
  }

  return (
    <>
      {session && <p className="ui-notice">У этой учётной записи нет прав владельца блога.</p>}
      {error && <p className="ui-notice ui-notice--error" role="alert">{error}</p>}
    </>
  )
}

export default ImplementationAccessPanel
