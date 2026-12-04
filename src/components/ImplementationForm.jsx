import { useState } from 'react'
import { getImageSource } from './ImplementationGallery.jsx'
import { statuses } from './ImplementationStatus.jsx'

function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `implementation-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function inputDate(value) {
  return value ? value.slice(0, 10) : ''
}

function ImplementationForm({
  record,
  isNew,
  projects,
  tasks,
  media,
  busy,
  error,
  onUploadImage,
  onCancel,
  onSubmit,
}) {
  const [form, setForm] = useState(() => record ? {
    ...record,
    createdDate: inputDate(record.createdAt),
    completedAt: inputDate(record.completedAt),
    featuresText: record.features.join('\n'),
    technologiesText: record.technologies.join(', '),
    videoUrlsText: record.videoUrls.join('\n'),
  } : {
    id: createId(),
    title: '',
    projectId: projects[0]?.id || '',
    projectName: projects[0]?.title || '',
    summary: '',
    details: '',
    cover: null,
    features: [],
    technologies: [],
    createdDate: new Date().toISOString().slice(0, 10),
    completedAt: '',
    status: '',
    visibility: 'draft',
    gallery: [],
    videoUrls: [],
    roadmapTaskIds: [],
    notes: '',
    featuresText: '',
    technologiesText: '',
    videoUrlsText: '',
  })

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function uploadCover(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const image = await onUploadImage(file)
      setForm((current) => ({ ...current, cover: { ...image, alt: file.name } }))
    } catch {
      // The parent surfaces storage errors beside the form.
    }
  }

  async function uploadGallery(event) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    for (const file of files) {
      try {
        const image = await onUploadImage(file)
        setForm((current) => ({
          ...current,
          gallery: [...current.gallery, { ...image, alt: file.name }],
        }))
      } catch {
        // The parent surfaces storage errors beside the form.
      }
    }
  }

  function toggleTask(taskId) {
    setForm((current) => ({
      ...current,
      roadmapTaskIds: current.roadmapTaskIds.includes(taskId)
        ? current.roadmapTaskIds.filter((id) => id !== taskId)
        : [...current.roadmapTaskIds, taskId],
    }))
  }

  function submit(event) {
    event.preventDefault()
    const project = projects.find((item) => item.id === form.projectId)
    onSubmit({
      ...form,
      projectName: project?.title || '',
      createdAt: `${form.createdDate}T12:00:00.000Z`,
      completedAt: form.completedAt,
      features: form.featuresText.split('\n').map((item) => item.trim()).filter(Boolean),
      technologies: form.technologiesText.split(',').map((item) => item.trim()).filter(Boolean),
      videoUrls: form.videoUrlsText.split('\n').map((item) => item.trim()).filter(Boolean),
      roadmapTaskIds: form.roadmapTaskIds.filter((taskId) => tasks.some((task) => task.id === taskId)),
    })
  }

  return (
    <div className="implementation-modal-backdrop" role="presentation">
      <form
        className="implementation-form wood-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="implementation-form-title"
        onSubmit={submit}
      >
        <div className="implementation-form__header">
          <div>
            <span>ЖУРНАЛ РЕАЛИЗАЦИИ</span>
            <h2 id="implementation-form-title">{isNew ? 'Новая реализация' : 'Редактировать результат'}</h2>
          </div>
          <button className="roadmap-action" type="button" disabled={busy} onClick={onCancel} aria-label="Закрыть форму">
            Закрыть
          </button>
        </div>

        {error && <p className="roadmap-notice roadmap-notice--error" role="alert">{error}</p>}

        <div className="implementation-form__grid">
          <label>
            Название реализации *
            <input autoFocus required maxLength={160} value={form.title} onChange={(event) => updateField('title', event.target.value)} />
          </label>
          <label>
            Проект
            <select value={form.projectId} onChange={(event) => updateField('projectId', event.target.value)}>
              <option value="">Не связывать с проектом</option>
              {projects.map((project) => <option value={project.id} key={project.id}>{project.title}</option>)}
            </select>
          </label>
          <label className="implementation-form__wide">
            Краткое описание
            <textarea rows="2" maxLength={500} value={form.summary} onChange={(event) => updateField('summary', event.target.value)} />
          </label>
          <label className="implementation-form__wide">
            Подробный результат
            <textarea rows="5" value={form.details} onChange={(event) => updateField('details', event.target.value)} />
          </label>

          <label>
            Статус
            <select required value={form.status} onChange={(event) => updateField('status', event.target.value)}>
              <option value="">Выберите статус</option>
              {Object.entries(statuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Видимость
            <select value={form.visibility} onChange={(event) => updateField('visibility', event.target.value)}>
              <option value="draft">Черновик</option>
              <option value="published">Опубликовано</option>
            </select>
          </label>
          <label>
            Дата создания
            <input type="date" required value={form.createdDate} onChange={(event) => updateField('createdDate', event.target.value)} />
          </label>
          <label>
            Дата завершения
            <input type="date" value={form.completedAt} onChange={(event) => updateField('completedAt', event.target.value)} />
          </label>

          <label className="implementation-form__wide">
            Реализованные функции <span className="implementation-form__hint">Каждый пункт с новой строки</span>
            <textarea rows="4" value={form.featuresText} onChange={(event) => updateField('featuresText', event.target.value)} />
          </label>
          <label className="implementation-form__wide">
            Использованные технологии <span className="implementation-form__hint">Разделите запятыми</span>
            <input value={form.technologiesText} onChange={(event) => updateField('technologiesText', event.target.value)} />
          </label>

          <fieldset className="implementation-form__media implementation-form__wide">
            <legend>Обложка</legend>
            {form.cover && getImageSource(form.cover, media) && (
              <div className="implementation-form__cover-preview">
                <img src={getImageSource(form.cover, media)} alt={form.cover.alt || 'Обложка'} />
                <button className="roadmap-action roadmap-action--danger" type="button" disabled={busy} onClick={() => updateField('cover', null)}>
                  Удалить обложку
                </button>
              </div>
            )}
            <label className="implementation-file-button">
              <span>{form.cover ? 'Заменить обложку' : 'Выбрать обложку'}</span>
              <input type="file" accept="image/*" onChange={uploadCover} disabled={busy} />
            </label>
          </fieldset>

          <fieldset className="implementation-form__media implementation-form__wide">
            <legend>Галерея</legend>
            {form.gallery.length > 0 && (
              <div className="implementation-form__gallery">
                {form.gallery.map((image, index) => {
                  const source = getImageSource(image, media)
                  return (
                    <figure key={image.imagePath || image.mediaId || `${image.alt}-${index}`}>
                      {source && <img src={source} alt={image.alt || `Фото ${index + 1}`} />}
                      <button
                        className="roadmap-action roadmap-action--danger"
                        type="button"
                        disabled={busy}
                        onClick={() => updateField('gallery', form.gallery.filter((_, imageIndex) => imageIndex !== index))}
                      >
                        Удалить
                      </button>
                    </figure>
                  )
                })}
              </div>
            )}
            <label className="implementation-file-button">
              <span>Добавить фото в галерею</span>
              <input type="file" accept="image/*" multiple onChange={uploadGallery} disabled={busy} />
            </label>
          </fieldset>

          <label className="implementation-form__wide">
            Ссылки на видео или демонстрации <span className="implementation-form__hint">Каждая ссылка с новой строки</span>
            <textarea rows="3" placeholder="https://…" value={form.videoUrlsText} onChange={(event) => updateField('videoUrlsText', event.target.value)} />
          </label>

          <fieldset className="implementation-form__tasks implementation-form__wide">
            <legend>Связанные задачи дорожной карты</legend>
            {tasks.length
              ? <div className="implementation-form__task-list">
                {tasks.map((task) => (
                  <label key={task.id}>
                    <input
                      type="checkbox"
                      checked={form.roadmapTaskIds.includes(task.id)}
                      onChange={() => toggleTask(task.id)}
                    />
                    <span>{task.title} <small>{task.category || 'Без категории'}</small></span>
                  </label>
                ))}
              </div>
              : <p>Пока нет задач для связи.</p>}
          </fieldset>

          <label className="implementation-form__wide">
            Дополнительные заметки
            <textarea rows="3" value={form.notes} onChange={(event) => updateField('notes', event.target.value)} />
          </label>
        </div>

        <div className="implementation-form__actions">
          <button className="roadmap-action" type="button" disabled={busy} onClick={onCancel}>Отмена</button>
          <button className="roadmap-action roadmap-action--primary" type="submit" disabled={busy}>
            {busy ? 'Сохраняем…' : form.visibility === 'published' ? 'Сохранить публикацию' : 'Сохранить черновик'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default ImplementationForm
