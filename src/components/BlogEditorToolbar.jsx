import { useState } from 'react'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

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

  async function signIn(event) {
    event.preventDefault()
    setBusy(true)
    await access.signIn(email, password)
    setBusy(false)
  }

  async function importContent() {
    setBusy(true)
    await importBrowserContent()
    setBusy(false)
  }

  async function retrySave() {
    setBusy(true)
    await retryPendingCloudSave()
    setBusy(false)
  }

  const cloudStatusLabel = {
    loading: 'Загрузка из Supabase…',
    saving: 'Сохраняем в Supabase…',
    saved: `Сохранено в Supabase · версия ${cloudVersion}`,
    'not-initialized': 'Облачное содержимое ещё не создано',
    error: 'Ошибка облачного сохранения',
  }[cloudStatus]

  return (
    <div
      className={`blog-editor-toolbar${isEditing ? ' is-editing' : ''}`}
      role="group"
      aria-label="Редактор блога"
    >
      {access.localMode ? (
        <button
          className="blog-editor-toolbar__toggle"
          type="button"
          aria-pressed={isEditing}
          title="Локальный редактор доступен только в этом браузере и не является авторизацией."
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? 'Готово' : '✎ Редактировать блог'}
        </button>
      ) : access.isAdmin ? (
        <>
          <button
            className="blog-editor-toolbar__toggle"
            type="button"
            aria-pressed={isEditing}
            disabled={!canEdit}
            title={!canEdit ? 'Дождитесь загрузки или перенесите содержимое в Supabase.' : undefined}
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? 'Готово' : '✎ Редактировать блог'}
          </button>
          <button className="blog-editor-toolbar__toggle" type="button" disabled={busy} onClick={() => void access.signOut()}>
            Выйти
          </button>
        </>
      ) : access.configurationError ? (
        <p className="blog-editor-toolbar__error" role="alert">
          Проверьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.
        </p>
      ) : (
        <form className="blog-editor-toolbar__login" onSubmit={signIn}>
          <label>
            Email администратора
            <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Пароль
            <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <button className="blog-editor-toolbar__toggle" type="submit" disabled={busy || !access.authReady}>
            {busy ? 'Входим…' : 'Войти'}
          </button>
        </form>
      )}

      {access.localMode && (
        <p className="blog-editor-toolbar__hint">Локальный режим: данные доступны только в этом браузере.</p>
      )}
      {!access.localMode && access.isAdmin && cloudReady && !cloudHasContent && (
        <div className="blog-editor-toolbar__cloud-actions">
          <p>Перед первым редактированием перенесите тексты и фото этого браузера в Supabase.</p>
          <button className="blog-editor-toolbar__toggle" type="button" disabled={busy} onClick={() => void importContent()}>
            {busy ? 'Переносим…' : 'Перенести данные этого браузера'}
          </button>
        </div>
      )}
      {!access.localMode && cloudStatus && (
        <p className="blog-editor-toolbar__sync" role="status" aria-live="polite">
          {cloudStatusLabel}
        </p>
      )}
      {!access.localMode && hasPendingCloudContent && access.isAdmin && (
        <button className="blog-editor-toolbar__toggle" type="button" disabled={busy} onClick={() => void retrySave()}>
          Повторить сохранение локальной копии
        </button>
      )}
      {isEditing && (
        <p className="blog-editor-toolbar__hint">
          Нажмите на текст или фото, чтобы изменить. Изменения сохраняются в облаке.
        </p>
      )}
      {access.authError && <p className="blog-editor-toolbar__error" role="alert">{access.authError}</p>}
      {storageError && <p className="blog-editor-toolbar__error" role="alert">{storageError}</p>}
      {mediaError && <p className="blog-editor-toolbar__error" role="alert">{mediaError}</p>}
      {cloudError && <p className="blog-editor-toolbar__error" role="alert">{cloudError}</p>}
    </div>
  )
}

export default BlogEditorToolbar
