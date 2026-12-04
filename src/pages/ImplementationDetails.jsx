import { Link, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import ImplementationAccessPanel from '../components/ImplementationAccessPanel.jsx'
import ImplementationGallery, { getImageSource } from '../components/ImplementationGallery.jsx'
import ImplementationStatus from '../components/ImplementationStatus.jsx'
import { formatDate } from '../components/ImplementationCard.jsx'
import useImplementationAccess from '../hooks/useImplementationAccess.js'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { loadImplementations } from '../services/implementationRepository.js'
import { loadRoadmapData } from '../services/roadmapRepository.js'

function safeVideoUrl(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

function ImplementationDetails() {
  const { implementationId } = useParams()
  const { content, isEditing, setIsEditing, media } = useBlogEditor()
  const access = useImplementationAccess()
  const canEdit = access.localMode ? isEditing : access.isAdmin
  const [record, setRecord] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!access.authReady) return undefined
    let active = true
    setLoading(true)
    setError('')
    Promise.all([loadImplementations(), loadRoadmapData()])
      .then(([records, roadmapData]) => {
        if (!active) return
        setRecord(records.find((item) => item.id === implementationId) || null)
        setTasks(roadmapData.tasks)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Не удалось загрузить запись.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [access.authReady, access.isAdmin, access.session?.user?.id, implementationId])

  const visibleRecord = record && (canEdit || record.visibility === 'published') ? record : null
  const project = content.projects.find((item) => item.id === visibleRecord?.projectId)
  const cover = getImageSource(visibleRecord?.cover, media)
  const linkedTasks = (visibleRecord?.roadmapTaskIds || [])
    .map((taskId) => tasks.find((task) => task.id === taskId))
    .filter(Boolean)

  return (
    <DevelopmentShell>
      <main className="implementation-page implementation-details-page">
        <ImplementationAccessPanel
          localMode={access.localMode}
          configurationError={access.configurationError}
          authReady={access.authReady}
          authBusy={access.authBusy}
          session={access.session}
          isAdmin={access.isAdmin}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          onSignIn={access.signIn}
          onSignOut={access.signOut}
          error={access.authError}
        />

        {error && <p className="roadmap-notice roadmap-notice--error" role="alert">{error}</p>}
        {loading
          ? <p className="implementation-empty wood-panel" role="status">Загружаем запись…</p>
          : visibleRecord
            ? (
              <article className="implementation-details wood-panel">
                <Link className="project-back-link" to="/implementation">← Все реализации</Link>
                {visibleRecord.visibility === 'draft' && <p className="implementation-draft">Черновик — виден только владельцу</p>}
                {cover && (
                  <div className="implementation-details__cover">
                    <img src={cover} alt={visibleRecord.cover?.alt || visibleRecord.title} />
                  </div>
                )}
                <header className="implementation-details__header">
                  <div className="implementation-card__meta">
                    <ImplementationStatus status={visibleRecord.status} />
                    <time dateTime={visibleRecord.createdAt}>{formatDate(visibleRecord.createdAt)}</time>
                    {visibleRecord.completedAt && <span>Завершено: {formatDate(visibleRecord.completedAt)}</span>}
                  </div>
                  <p className="implementation-card__project">{visibleRecord.projectName || 'Проект не указан'}</p>
                  <h1>{visibleRecord.title}</h1>
                  {visibleRecord.summary && <p className="implementation-details__summary">{visibleRecord.summary}</p>}
                </header>

                {visibleRecord.details && (
                  <section className="implementation-details__section">
                    <h2>О результате</h2>
                    <p className="implementation-details__text">{visibleRecord.details}</p>
                  </section>
                )}
                {visibleRecord.features.length > 0 && (
                  <section className="implementation-details__section">
                    <h2>Реализованные функции</h2>
                    <ul className="implementation-details__list">
                      {visibleRecord.features.map((feature, index) => <li key={`${feature}-${index}`}>{feature}</li>)}
                    </ul>
                  </section>
                )}
                {visibleRecord.technologies.length > 0 && (
                  <section className="implementation-details__section">
                    <h2>Технологии</h2>
                    <div className="implementation-details__tags">
                      {visibleRecord.technologies.map((technology, index) => <span key={`${technology}-${index}`}>{technology}</span>)}
                    </div>
                  </section>
                )}
                {visibleRecord.gallery.length > 0 && (
                  <section className="implementation-details__section">
                    <h2>Галерея</h2>
                    <ImplementationGallery images={visibleRecord.gallery} media={media} title={visibleRecord.title} />
                  </section>
                )}
                {visibleRecord.videoUrls.length > 0 && (
                  <section className="implementation-details__section">
                    <h2>Видео и демонстрации</h2>
                    <ul className="implementation-details__list">
                      {visibleRecord.videoUrls.map((value, index) => {
                        const url = safeVideoUrl(value)
                        return url
                          ? <li key={`${url}-${index}`}><a href={url} target="_blank" rel="noreferrer">{url}</a></li>
                          : null
                      })}
                    </ul>
                  </section>
                )}
                {linkedTasks.length > 0 && (
                  <section className="implementation-details__section">
                    <h2>Связанные задачи</h2>
                    <ul className="implementation-details__list">
                      {linkedTasks.map((task) => (
                        <li key={task.id}>
                          <Link to={`/roadmap#task-${encodeURIComponent(task.id)}`}>{task.title}</Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {visibleRecord.notes && (
                  <section className="implementation-details__section">
                    <h2>Заметки</h2>
                    <p className="implementation-details__text">{visibleRecord.notes}</p>
                  </section>
                )}

                <footer className="implementation-details__actions">
                  {project && <Link className="roadmap-action" to={`/development/${encodeURIComponent(project.id)}`}>Открыть проект</Link>}
                  {canEdit
                    ? (
                      <Link
                        className="roadmap-action roadmap-action--primary"
                        to={`/roadmap?implementation=${encodeURIComponent(visibleRecord.id)}#publications`}
                      >
                        Создать публикацию об этом результате
                      </Link>
                    )
                    : (
                      <Link className="roadmap-action roadmap-action--primary" to="/roadmap#publications">
                        Обновления проекта
                      </Link>
                    )}
                  {canEdit && (
                    <Link
                      className="roadmap-action"
                      to={`/implementation?edit=${encodeURIComponent(visibleRecord.id)}`}
                    >
                      Редактировать запись
                    </Link>
                  )}
                </footer>
              </article>
            )
            : (
              <section className="implementation-empty wood-panel">
                <span aria-hidden="true">⚒</span>
                <h1>Запись не найдена</h1>
                <p>Она могла быть снята с публикации или удалена.</p>
                <Link className="roadmap-action roadmap-action--primary" to="/implementation">К реализациям</Link>
              </section>
            )}
      </main>
    </DevelopmentShell>
  )
}

export default ImplementationDetails
