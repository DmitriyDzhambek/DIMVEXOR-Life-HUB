import { useState } from 'react'

function formatIdeaDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Дата не указана'
    : new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(date)
}

function IdeaComments({ idea, isAdmin, enabled, busy, onSubmit, onModerate }) {
  const [authorName, setAuthorName] = useState('')
  const [body, setBody] = useState('')
  const [website, setWebsite] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await onSubmit({ ideaId: idea.id, authorName: authorName.trim(), body: body.trim(), website })
      setBody('')
      setWebsite('')
      setMessage('Комментарий отправлен на модерацию.')
    } catch (submitError) {
      setError(submitError.message)
    }
  }

  return (
    <details className="idea-comments">
      <summary>Обсуждение <span>{idea.comments.length}</span></summary>
      <div className="idea-comments__body">
        {idea.comments.length
          ? (
            <ul className="idea-comments__list">
              {idea.comments.map((comment) => (
                <li className={`idea-comment${comment.status === 'pending' ? ' is-pending' : ''}`} key={comment.id}>
                  <div className="idea-comment__meta">
                    <strong>{comment.authorName}</strong>
                    <time dateTime={comment.createdAt}>{formatIdeaDate(comment.createdAt)}</time>
                    {isAdmin && comment.status === 'pending' && <span>На модерации</span>}
                  </div>
                  <p>{comment.body}</p>
                  {isAdmin && comment.status !== 'hidden' && (
                    <button
                      className="roadmap-action roadmap-action--danger"
                      type="button"
                      disabled={busy}
                      onClick={() => onModerate(comment, 'hidden')}
                    >
                      Скрыть комментарий
                    </button>
                  )}
                  {isAdmin && comment.status === 'pending' && (
                    <button
                      className="roadmap-action roadmap-action--primary"
                      type="button"
                      disabled={busy}
                      onClick={() => onModerate(comment, 'visible')}
                    >
                      Одобрить комментарий
                    </button>
                  )}
                  {isAdmin && comment.status === 'hidden' && (
                    <button
                      className="roadmap-action roadmap-action--primary"
                      type="button"
                      disabled={busy}
                      onClick={() => onModerate(comment, 'visible')}
                    >
                      Показать комментарий
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )
          : <p className="idea-comments__empty">Комментариев пока нет.</p>}

        {enabled
          ? (
            <form className="idea-comments__form" onSubmit={submit}>
              <label>
                Псевдоним
                <input required minLength="2" maxLength="40" value={authorName} onChange={(event) => setAuthorName(event.target.value)} />
              </label>
              <label>
                Комментарий
                <textarea required minLength="2" maxLength="1000" rows="3" value={body} onChange={(event) => setBody(event.target.value)} />
                <small>{body.length}/1000 символов</small>
              </label>
              <div className="idea-form__honeypot" aria-hidden="true">
                <label>Не заполняйте<input tabIndex="-1" autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} /></label>
              </div>
              {error && <p className="roadmap-notice roadmap-notice--error" role="alert">{error}</p>}
              {message && <p className="roadmap-notice" role="status">{message}</p>}
              <button className="roadmap-action roadmap-action--primary" type="submit" disabled={busy}>
                Отправить комментарий
              </button>
            </form>
          )
          : (
            <p className="idea-comments__notice">
              {['new', 'rejected'].includes(idea.status)
                ? 'Обсуждение откроется, когда идея будет опубликована.'
                : 'Для обсуждения подключите облачный сервис Supabase.'}
            </p>
          )}
      </div>
    </details>
  )
}

export default IdeaComments
