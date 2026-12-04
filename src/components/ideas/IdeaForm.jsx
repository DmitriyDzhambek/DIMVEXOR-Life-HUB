import { useState } from 'react'
import { ideaCategories } from './IdeaStatus.jsx'

function IdeaForm({ idea, projects, busy, error, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => ({
    title: idea?.title || '',
    description: idea?.description || '',
    category: idea?.category || '',
    projectId: idea?.projectId || '',
    projectName: idea?.projectName || '',
    authorName: idea?.authorName || '',
    linksText: idea?.links.join('\n') || '',
    website: '',
  }))

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  function submit(event) {
    event.preventDefault()
    const project = projects.find((item) => item.id === form.projectId)
    onSubmit({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      authorName: form.authorName.trim(),
      projectName: project?.title || '',
      links: form.linksText.split('\n').map((link) => link.trim()).filter(Boolean),
      id: idea?.id,
    })
  }

  return (
    <div className="ideas-modal-backdrop" role="presentation">
      <form className="idea-form wood-panel" role="dialog" aria-modal="true" aria-labelledby="idea-form-title" onSubmit={submit}>
        <header className="idea-form__header">
          <div>
            <span>ПРЕДЛОЖЕНИЯ СООБЩЕСТВА</span>
            <h2 id="idea-form-title">{idea ? 'Редактировать идею' : 'Предложить идею'}</h2>
          </div>
          <button className="roadmap-action" type="button" disabled={busy} onClick={onCancel} aria-label="Закрыть форму">
            Закрыть
          </button>
        </header>

        {error && <p className="roadmap-notice roadmap-notice--error" role="alert">{error}</p>}

        <label>
          Название идеи *
          <input required minLength="5" maxLength="120" value={form.title} onChange={(event) => update('title', event.target.value)} />
        </label>
        <label>
          Подробное описание *
          <textarea required minLength="20" maxLength="4000" rows="6" value={form.description} onChange={(event) => update('description', event.target.value)} />
          <small>{form.description.length}/4000 символов (минимум 20)</small>
        </label>
        <div className="idea-form__grid">
          <label>
            Категория *
            <select required value={form.category} onChange={(event) => update('category', event.target.value)}>
              <option value="">Выберите категорию</option>
              {ideaCategories.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label>
            Связанный проект
            <select value={form.projectId} onChange={(event) => update('projectId', event.target.value)}>
              <option value="">Без привязки</option>
              {projects.map((project) => <option value={project.id} key={project.id}>{project.title}</option>)}
            </select>
          </label>
        </div>
        <label>
          Публичный псевдоним *
          <input required minLength="2" maxLength="40" value={form.authorName} onChange={(event) => update('authorName', event.target.value)} />
        </label>
        <label>
          Полезные ссылки <span className="idea-form__hint">Не более 3 ссылок, каждая с новой строки (http/https)</span>
          <textarea rows="3" value={form.linksText} onChange={(event) => update('linksText', event.target.value)} placeholder="https://…" />
        </label>

        <div className="idea-form__honeypot" aria-hidden="true">
          <label>
            Не заполняйте это поле
            <input
              tabIndex="-1"
              autoComplete="off"
              value={form.website}
              onChange={(event) => update('website', event.target.value)}
            />
          </label>
        </div>
        {!idea && <p className="idea-form__moderation-note">Предложение попадёт на модерацию и станет публичным после проверки владельцем блога.</p>}

        <footer className="idea-form__actions">
          <button className="roadmap-action" type="button" disabled={busy} onClick={onCancel}>Отмена</button>
          <button className="roadmap-action roadmap-action--primary" type="submit" disabled={busy}>
            {busy ? 'Отправляем…' : idea ? 'Сохранить изменения' : 'Отправить на модерацию'}
          </button>
        </footer>
      </form>
    </div>
  )
}

export default IdeaForm
