/**
 * Состояние обратной связи.
 *
 * Вход владельца показывается только владельцу в кабинете /studio.
 * Посетителю достаточно знать, можно ли отправить сообщение.
 */
function ContactAccessPanel({ access }) {
  if (access.localMode) {
    return (
      <section className="contact-access surface" aria-label="Состояние обращений">
        <strong>Обращения ожидают подключения</strong>
        <p>
          Для защищённой отправки обращений и панели входящих подключите Supabase.
          Локальное хранилище не используется для обращений.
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
    return <p className="ui-notice" role="status">Проверяем доступ к обращениям…</p>
  }

  if (access.isAdmin) {
    return (
      <section className="contact-access surface" aria-label="Режим модерации обращений">
        <div className="contact-access__signed-in">
          <p>
            <strong>Панель обращений открыта</strong>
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
    <p className="contact-access__intro">
      {access.session?.user?.is_anonymous
        ? 'Вы вошли как посетитель. Сообщение можно отправить без регистрации.'
        : 'Регистрация не нужна: защищённая анонимная сессия создаётся автоматически при отправке.'}
    </p>
  )
}

export default ContactAccessPanel
