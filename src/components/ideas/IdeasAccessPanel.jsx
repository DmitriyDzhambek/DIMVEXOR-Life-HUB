/**
 * Сообщение о состоянии сообщества.
 *
 * Вход владельца сюда не входит: он живёт в кабинете /studio.
 * Здесь посетитель видит только то, что касается его самого —
 * доступно ли предложение идей и голосование.
 */
function IdeasAccessPanel({ access }) {
  if (access.localMode) {
    return (
      <section className="ideas-access surface" aria-label="Состояние сообщества">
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
      <p className="ui-notice ui-notice--error" role="alert">
        Проверьте конфигурацию Supabase: VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.
      </p>
    )
  }

  if (!access.authReady) {
    return <p className="ui-notice" role="status">Проверяем доступ к сообществу…</p>
  }

  if (access.isAdmin) {
    return (
      <section className="ideas-access surface" aria-label="Режим модерации">
        <div className="ideas-access__signed-in">
          <p>
            <strong>Режим модерации включён</strong>
            <span>{access.session?.user?.email}</span>
          </p>
          <button className="ui-button ui-button--quiet" type="button" disabled={access.authBusy} onClick={access.signOut}>
            Выйти
          </button>
        </div>
      </section>
    )
  }

  return (
    <p className="ideas-access__intro ideas-access__intro--plain">
      {access.session?.user?.is_anonymous
        ? 'Вы вошли как посетитель. Предлагайте идеи и голосуйте — учётная запись не нужна.'
        : 'Участие свободное: защищённая анонимная сессия создаётся автоматически при отправке идеи или голоса.'}
    </p>
  )
}

export default IdeasAccessPanel
