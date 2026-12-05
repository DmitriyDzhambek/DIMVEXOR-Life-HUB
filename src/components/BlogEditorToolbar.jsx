import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { supabase } from '../lib/supabaseClient.js'
import { signInWithYandex } from '../lib/yandexAuth.js'

function BlogEditorToolbar() {
  const {
    isEditing,
    setIsEditing,
    canEdit,
    access,
    cloudReady,
    cloudHasContent,
    cloudStatus,
    cloudVersion,
    cloudError,
    hasPendingCloudContent,
    importBrowserContent,
    retryPendingCloudSave,
    storageError,
    mediaError,
  } = useBlogEditor()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const panelId = useId()
  const isBusy = busy || access.authBusy

  async function signIn(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await access.signIn(email.trim(), password)
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  async function handleYandex() {
    setBusy(true)
    try {
      const result = await signInWithYandex(supabase)
      if (result.error) access.setAuthError(result.error)
    } finally {
      setBusy(false)
    }
  }

  async function importContent() {
    setBusy(true)
    try {
      await importBrowserContent()
    } finally {
      setBusy(false)
    }
  }

  async function retrySave() {
    setBusy(true)
    try {
      await retryPendingCloudSave()
    } finally {
      setBusy(false)
    }
  }

  const cloudStatusLabel = {
    loading: 'Загрузка из Supabase…',
    saving: 'Сохраняем в Supabase…',
    saved: `Сохранено в Supabase · версия ${cloudVersion}`,
    'not-initialized': 'Облачное содержимое ещё не создано',
    error: 'Ошибка облачного сохранения',
  }[cloudStatus]
  const setupErrorMessage = 'Схема базы сайта ещё не установлена. Примените SQL-миграции из папки supabase/migrations, затем повторите вход.'
  const authErrorMessage = access.authError?.toLowerCase().includes('schema cache')
    ? setupErrorMessage
    : access.authError
  const cloudErrorMessage = cloudError?.toLowerCase().includes('schema cache')
    ? setupErrorMessage
    : cloudError
  const accessLabel = access.localMode
    ? 'Редактор блога'
    : isEditing
      ? 'Редактирование включено'
      : access.isAdmin
        ? 'Кабинет владельца'
        : 'Вход владельца'

  return (
    <div
      className={`blog-editor-toolbar${isEditing ? ' is-editing' : ''}`}
    >
      <button
        className="blog-editor-toolbar__access"
        type="button"
        aria-expanded={panelOpen}
        aria-controls={panelId}
        onClick={() => setPanelOpen((open) => !open)}
      >
        <span>{accessLabel}</span>
        <span className="blog-editor-toolbar__chevron" aria-hidden="true">{panelOpen ? '▴' : '▾'}</span>
      </button>
      {!access.localMode && cloudStatus && (
        <p
          className={`blog-editor-toolbar__sync${cloudStatus === 'error' ? ' is-error' : ''}`}
          role="status"
          aria-live="polite"
        >
          {cloudStatusLabel}
        </p>
      )}

      {panelOpen && (
        <section className="blog-editor-toolbar__panel wood-panel" id={panelId} aria-label="Панель владельца блога">
          <div className="blog-editor-toolbar__panel-header">
            <div>
              <span>DIMVEXOR LIFE • DEV HUB</span>
              <h3>{access.isAdmin ? 'Кабинет владельца' : 'Вход в редактор блога'}</h3>
            </div>
            <button
              className="blog-editor-toolbar__close"
              type="button"
              aria-label="Закрыть панель"
              onClick={() => setPanelOpen(false)}
            >
              ×
            </button>
          </div>

          {access.localMode ? (
            <div className="blog-editor-toolbar__local">
              <p>Локальный режим: изменения доступны только в этом браузере и не защищены авторизацией.</p>
              <button
                className="blog-editor-toolbar__action"
                type="button"
                aria-pressed={isEditing}
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? 'Выключить редактирование' : 'Включить редактирование'}
              </button>
            </div>
          ) : access.configurationError ? (
            <p className="blog-editor-toolbar__error" role="alert">
              Supabase не настроен. Проверьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.
            </p>
          ) : !access.authReady ? (
            <p className="blog-editor-toolbar__hint" role="status">Проверяем вход владельца…</p>
          ) : access.isAdmin ? (
            <div className="blog-editor-toolbar__admin">
              <p className="blog-editor-toolbar__identity">
                <strong>Вы вошли как владелец</strong>
                <span>{access.session?.user?.email}</span>
              </p>
              <button
                className="blog-editor-toolbar__action blog-editor-toolbar__action--primary"
                type="button"
                aria-pressed={isEditing}
                disabled={!canEdit}
                title={!canEdit ? 'Дождитесь загрузки или перенесите содержимое в Supabase.' : undefined}
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? 'Завершить редактирование' : 'Включить редактирование'}
              </button>
              <nav className="blog-editor-toolbar__links" aria-label="Управление разделами">
                <Link to="/roadmap">Планы и обновления</Link>
                <Link to="/implementation">Реализация</Link>
                <Link to="/ideas">Модерация идей</Link>
              </nav>
              <button
                className="blog-editor-toolbar__action"
                type="button"
                disabled={isBusy}
                onClick={() => void access.signOut()}
              >
                {access.authBusy ? 'Выходим…' : 'Выйти из кабинета'}
              </button>
            </div>
          ) : access.session ? (
            <div className="blog-editor-toolbar__access-denied">
              <p className="blog-editor-toolbar__hint">
                Вы вошли как {access.session.user.email}, но эта учётная запись ещё не назначена владельцем блога.
              </p>
              <p className="blog-editor-toolbar__hint">
                Добавьте её UUID в <code>public.roadmap_admins</code> в Supabase, затем выйдите и войдите снова.
              </p>
              <code className="blog-editor-toolbar__user-id">{access.session.user.id}</code>
              <button
                className="blog-editor-toolbar__action"
                type="button"
                disabled={isBusy}
                onClick={() => void access.signOut()}
              >
                Выйти из этой учётной записи
              </button>
            </div>
          ) : (
            <div className="blog-editor-toolbar__login">
              <p>
                Вход только для владельца. Права выдаёт база: аккаунт должен быть
                в <code>public.roadmap_admins</code>. Читателям вход не нужен.
              </p>
              <button
                className="owner-yandex"
                type="button"
                disabled={isBusy}
                onClick={() => void handleYandex()}
              >
                <span className="owner-yandex__mark" aria-hidden="true">Я</span>
                {isBusy ? 'Переходим к Яндексу…' : 'Войти через Яндекс'}
              </button>
              <Link className="ui-link" to="/owner">
                Открыть отдельную страницу входа
              </Link>
              <details className="blog-editor-toolbar__fallback">
                <summary>Вход по email и паролю</summary>
                <form className="blog-editor-toolbar__login" onSubmit={signIn}>
                  <label>
                    Email
                    <input
                      type="email"
                      autoComplete="username"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </label>
                  <label>
                    Пароль
                    <input
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                  </label>
                  <button className="blog-editor-toolbar__action blog-editor-toolbar__action--primary" type="submit" disabled={isBusy}>
                    {isBusy ? 'Входим…' : 'Войти в кабинет'}
                  </button>
                </form>
              </details>
            </div>
          )}

          {!access.localMode && access.isAdmin && cloudReady && !cloudHasContent && (
            <div className="blog-editor-toolbar__cloud-actions">
              <p>Перед первым редактированием перенесите тексты и фото из этого браузера в Supabase.</p>
              <button
                className="blog-editor-toolbar__action blog-editor-toolbar__action--primary"
                type="button"
                disabled={isBusy}
                onClick={() => void importContent()}
              >
                {busy ? 'Переносим…' : 'Перенести данные этого браузера'}
              </button>
            </div>
          )}
          {!access.localMode && hasPendingCloudContent && access.isAdmin && (
            <button
              className="blog-editor-toolbar__action"
              type="button"
              disabled={isBusy}
              onClick={() => void retrySave()}
            >
              {busy ? 'Повторяем…' : 'Повторить сохранение локальной копии'}
            </button>
          )}
          {isEditing && (
            <p className="blog-editor-toolbar__hint">
              Нажимайте на текст или фото, чтобы изменить. Изменения сохраняются в облаке.
            </p>
          )}
          {authErrorMessage && <p className="blog-editor-toolbar__error" role="alert">{authErrorMessage}</p>}
          {storageError && <p className="blog-editor-toolbar__error" role="alert">{storageError}</p>}
          {mediaError && <p className="blog-editor-toolbar__error" role="alert">{mediaError}</p>}
          {cloudErrorMessage && <p className="blog-editor-toolbar__error" role="alert">{cloudErrorMessage}</p>}
        </section>
      )}
    </div>
  )
}

export default BlogEditorToolbar
