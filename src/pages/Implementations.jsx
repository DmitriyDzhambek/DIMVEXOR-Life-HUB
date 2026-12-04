import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import ImplementationAccessPanel from '../components/ImplementationAccessPanel.jsx'
import ImplementationCard from '../components/ImplementationCard.jsx'
import ImplementationFilters from '../components/ImplementationFilters.jsx'
import ImplementationForm from '../components/ImplementationForm.jsx'
import ImplementationStatus from '../components/ImplementationStatus.jsx'
import useImplementationAccess from '../hooks/useImplementationAccess.js'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import { confirmTelegramAction } from '../lib/telegramWebApp.js'
import { loadRoadmapData } from '../services/roadmapRepository.js'
import {
  deleteImplementation,
  deleteImplementationImages,
  getImplementationImagePaths,
  getImplementationMediaIds,
  loadImplementations,
  saveImplementation,
  uploadImplementationImage,
} from '../services/implementationRepository.js'

function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `implementation-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function emptyDraft(projects, taskIds = []) {
  return {
    id: createId(),
    title: '',
    projectId: projects[0]?.id || '',
    projectName: projects[0]?.title || '',
    summary: '',
    details: '',
    cover: null,
    features: [],
    technologies: [],
    createdAt: new Date().toISOString(),
    completedAt: '',
    status: '',
    visibility: 'draft',
    gallery: [],
    videoUrls: [],
    roadmapTaskIds: taskIds,
    notes: '',
  }
}

function CatalogResultCard({ direction, device }) {
  const status = device.status === 'completed' ? 'completed' : 'partial'

  return (
    <article className="implementation-card wood-panel">
      <div className="implementation-card__cover implementation-catalog-card__cover" aria-hidden="true">
        <span>{direction.icon || '⚒'}</span>
      </div>
      <div className="implementation-card__body">
        <div className="implementation-card__meta">
          <span className="implementation-status is-catalog">Из энциклопедии</span>
          <ImplementationStatus status={status} />
        </div>
        <p className="implementation-card__project">{direction.title}</p>
        <h2>{device.title}</h2>
        <p className="implementation-card__summary">{device.summary}</p>
        {device.features.length > 0 && (
          <ul className="implementation-card__features">
            {device.features.slice(0, 4).map((feature, index) => (
              <li key={`${feature}-${index}`}>{feature}</li>
            ))}
          </ul>
        )}
        <div className="implementation-card__footer">
          <Link className="roadmap-action roadmap-action--primary" to={`/development/direction/${direction.slug}`}>
            История и подробности
          </Link>
        </div>
      </div>
    </article>
  )
}

function Implementations() {
  const { content, isEditing, setIsEditing, addMedia, media, removeMedia } = useBlogEditor()
  const access = useImplementationAccess()
  const [searchParams, setSearchParams] = useSearchParams()
  const [records, setRecords] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState(null)
  const [suggestedTask, setSuggestedTask] = useState(null)
  const [pendingLocalMediaIds, setPendingLocalMediaIds] = useState([])
  const [pendingRemoteImagePaths, setPendingRemoteImagePaths] = useState([])
  const [query, setQuery] = useState('')
  const [projectFilter, setProjectFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sort, setSort] = useState('newest')

  const canEdit = access.localMode ? isEditing : access.isAdmin
  const projects = content.projects || []
  const catalogResults = useMemo(() => {
    const journalTitles = new Set(records.map((record) => record.title.trim().toLocaleLowerCase('ru')))
    return (content.directions || []).flatMap((direction) => (direction.devices || [])
      .filter((device) => ['completed', 'partial', 'verified'].includes(device.status))
      .filter((device) => !journalTitles.has(device.title.trim().toLocaleLowerCase('ru')))
      .map((device) => ({ direction, device })))
  }, [content.directions, records])

  useEffect(() => {
    if (!access.authReady) return undefined

    let active = true
    setLoading(true)
    setPageError('')
    Promise.all([loadImplementations(), loadRoadmapData()])
      .then(([implementationRecords, roadmapData]) => {
        if (!active) return
        setRecords(implementationRecords)
        setTasks(roadmapData.tasks)
      })
      .catch((error) => {
        if (active) setPageError(error.message || 'Не удалось загрузить журнал реализаций.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [access.authReady, access.isAdmin, access.session?.user?.id])

  useEffect(() => {
    if (loading || !canEdit) return
    const editId = searchParams.get('edit')
    const taskId = searchParams.get('task')

    if (editId) {
      const record = records.find((item) => item.id === editId)
      if (record) setDraft(record)
      setSearchParams({}, { replace: true })
      return
    }

    if (taskId) {
      const task = tasks.find((item) => item.id === taskId && item.status === 'completed')
      if (task) setSuggestedTask(task)
      setSearchParams({}, { replace: true })
    }
  }, [canEdit, loading, records, searchParams, setSearchParams, tasks])

  const visibleRecords = useMemo(() => records
    .filter((record) => canEdit || record.visibility === 'published')
    .filter((record) => statusFilter === 'all' || record.status === statusFilter)
    .filter((record) => projectFilter === 'all' || record.projectId === projectFilter)
    .filter((record) => {
      const term = query.trim().toLocaleLowerCase('ru')
      return !term || [
        record.title,
        record.projectName,
        record.summary,
        record.details,
        ...record.features,
        ...record.technologies,
      ].some((value) => value.toLocaleLowerCase('ru').includes(term))
    })
    .sort((first, second) => {
      const dateOrder = (first.createdAt || '').localeCompare(second.createdAt || '')
      return sort === 'oldest' ? dateOrder : -dateOrder
    }), [canEdit, projectFilter, query, records, sort, statusFilter])

  const projectOptions = useMemo(() => {
    const options = new Map()
    for (const project of projects) options.set(project.id, { id: project.id, name: project.title })
    for (const record of records) {
      if (record.projectId && !options.has(record.projectId)) {
        options.set(record.projectId, { id: record.projectId, name: record.projectName || 'Проект' })
      }
    }
    return [...options.values()]
  }, [projects, records])

  async function uploadImage(file) {
    if (!file.type.startsWith('image/')) {
      const error = new Error('Выберите файл изображения.')
      setActionError(error.message)
      throw error
    }

    setBusy(true)
    setActionError('')
    try {
      if (access.localMode) {
        const mediaId = await addMedia(file)
        setPendingLocalMediaIds((current) => [...current, mediaId])
        return { mediaId }
      }

      const image = await uploadImplementationImage(file, access.session.user.id)
      setPendingRemoteImagePaths((current) => [...current, image.imagePath])
      return image
    } catch (error) {
      setActionError(`Не удалось загрузить изображение: ${error.message}`)
      throw error
    } finally {
      setBusy(false)
    }
  }

  async function cleanPendingUploads() {
    const localIds = pendingLocalMediaIds
    const remotePaths = pendingRemoteImagePaths
    setPendingLocalMediaIds([])
    setPendingRemoteImagePaths([])

    const failures = []
    for (const mediaId of localIds) {
      if (!(await removeMedia(mediaId))) failures.push('локальное фото')
    }
    try {
      await deleteImplementationImages(remotePaths)
    } catch (error) {
      failures.push(error.message)
    }
    return failures
  }

  async function closeForm() {
    setDraft(null)
    const failures = await cleanPendingUploads()
    if (failures.length) setActionError(`Не удалось очистить временные изображения: ${failures.join(', ')}.`)
  }

  async function handleSubmit(nextRecord) {
    if (!nextRecord.title.trim()) {
      setActionError('Укажите название реализации.')
      return
    }
    if (!nextRecord.status) {
      setActionError('Выберите статус реализации.')
      return
    }
    const invalidVideo = nextRecord.videoUrls.find((value) => {
      try {
        return !['http:', 'https:'].includes(new URL(value).protocol)
      } catch {
        return true
      }
    })
    if (invalidVideo) {
      setActionError('Ссылки на видео должны начинаться с https:// или http://.')
      return
    }

    const previousRecord = records.find((record) => record.id === nextRecord.id)
    const record = {
      ...nextRecord,
      title: nextRecord.title.trim(),
      summary: nextRecord.summary.trim(),
      details: nextRecord.details.trim(),
      features: nextRecord.features,
      technologies: nextRecord.technologies,
      notes: nextRecord.notes.trim(),
      roadmapTaskIds: nextRecord.roadmapTaskIds.filter((taskId) => tasks.some((task) => task.id === taskId)),
    }
    setBusy(true)
    setActionError('')
    try {
      await saveImplementation(record)
      setRecords((current) => [record, ...current.filter((item) => item.id !== record.id)])
      setDraft(null)

      const retainedLocalIds = new Set(getImplementationMediaIds(record))
      const otherLocalIds = new Set(records.filter((item) => item.id !== record.id).flatMap(getImplementationMediaIds))
      const mediaIdsToRemove = [
        ...getImplementationMediaIds(previousRecord || { cover: null, gallery: [] }),
        ...pendingLocalMediaIds,
      ].filter((id, index, ids) => (
        !retainedLocalIds.has(id) && !otherLocalIds.has(id) && ids.indexOf(id) === index
      ))
      const retainedPaths = new Set(getImplementationImagePaths(record))
      const removedPaths = [
        ...getImplementationImagePaths(previousRecord || { cover: null, gallery: [] }),
        ...pendingRemoteImagePaths,
      ].filter((path, index, paths) => !retainedPaths.has(path) && paths.indexOf(path) === index)
      setPendingLocalMediaIds([])
      setPendingRemoteImagePaths([])

      const cleanupErrors = []
      for (const mediaId of mediaIdsToRemove) {
        if (!(await removeMedia(mediaId))) cleanupErrors.push('локальное фото')
      }
      try {
        await deleteImplementationImages(removedPaths)
      } catch (error) {
        cleanupErrors.push(error.message)
      }
      if (cleanupErrors.length) {
        setActionError(`Запись сохранена, но неиспользуемые фото не удалось полностью удалить: ${cleanupErrors.join(', ')}.`)
      }
    } catch (error) {
      setActionError(`Не удалось сохранить реализацию: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(record) {
    if (!(await confirmTelegramAction(`Удалить запись «${record.title}»?`))) return

    setBusy(true)
    setActionError('')
    try {
      await deleteImplementation(record.id)
      setRecords((current) => current.filter((item) => item.id !== record.id))
      const otherRecords = records.filter((item) => item.id !== record.id)
      const localIds = getImplementationMediaIds(record).filter(
        (id) => !otherRecords.some((item) => getImplementationMediaIds(item).includes(id)),
      )
      const imagePaths = getImplementationImagePaths(record).filter(
        (path) => !otherRecords.some((item) => getImplementationImagePaths(item).includes(path)),
      )
      const cleanupErrors = []
      for (const mediaId of localIds) {
        if (!(await removeMedia(mediaId))) cleanupErrors.push('локальное фото')
      }
      try {
        await deleteImplementationImages(imagePaths)
      } catch (error) {
        cleanupErrors.push(error.message)
      }
      if (cleanupErrors.length) setActionError(`Запись удалена, но часть изображений не удалось очистить: ${cleanupErrors.join(', ')}.`)
    } catch (error) {
      setActionError(`Не удалось удалить реализацию: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  function createForTask(task) {
    const nextDraft = emptyDraft(projects, [task.id])
    nextDraft.title = `Результат: ${task.title}`
    setDraft(nextDraft)
    setSuggestedTask(null)
  }

  return (
    <DevelopmentShell>
      <main className="implementation-page">
        <header className="implementation-header wood-panel">
          <span className="development-kicker">DIMVEXOR LIFE • DEV HUB • 04</span>
          <h1>Реализация</h1>
          <p>Публичный журнал созданных функций, модулей, исправлений и проверенных результатов.</p>
        </header>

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

        {suggestedTask && canEdit && (
          <section className="implementation-suggestion wood-panel" role="status">
            <div>
              <strong>Задача завершена: «{suggestedTask.title}»</strong>
              <p>Можно оформить отдельную запись о результате. Статус задачи не изменится.</p>
            </div>
            <button className="roadmap-action roadmap-action--primary" type="button" onClick={() => createForTask(suggestedTask)}>
              Создать запись
            </button>
            <button className="roadmap-action" type="button" onClick={() => setSuggestedTask(null)}>Позже</button>
          </section>
        )}

        <div className="implementation-section-heading">
          <div>
            <span>ЖУРНАЛ РЕЗУЛЬТАТОВ</span>
            <h2>Что создано</h2>
          </div>
          {canEdit && (
            <button className="roadmap-action roadmap-action--primary" type="button" onClick={() => setDraft(emptyDraft(projects))}>
              + Добавить реализацию
            </button>
          )}
        </div>

        {catalogResults.length > 0 && (
          <section className="implementation-catalog" aria-labelledby="implementation-catalog-title">
            <div className="implementation-section-heading">
              <div>
                <span>ФАКТЫ ИЗ ЭНЦИКЛОПЕДИИ</span>
                <h2 id="implementation-catalog-title">Реализовано и проверено</h2>
              </div>
              <span className="implementation-catalog__note">Статусы основаны на данных направлений проекта</span>
            </div>
            <div className="implementation-grid">
              {catalogResults.map(({ direction, device }) => (
                <CatalogResultCard key={`${direction.slug}-${device.id}`} direction={direction} device={device} />
              ))}
            </div>
          </section>
        )}

        <ImplementationFilters
          query={query}
          onQueryChange={setQuery}
          project={projectFilter}
          onProjectChange={setProjectFilter}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          sort={sort}
          onSortChange={setSort}
          projects={projectOptions}
        />

        {pageError && <p className="roadmap-notice roadmap-notice--error" role="alert">{pageError}</p>}
        {actionError && <p className="roadmap-notice roadmap-notice--error" role="alert">{actionError}</p>}

        {loading
          ? <p className="implementation-empty wood-panel" role="status">Загружаем записи…</p>
          : visibleRecords.length
            ? (
              <>
                <p className="implementation-result-count">
                  Показано записей: <strong>{visibleRecords.length}</strong>
                </p>
                <section className="implementation-grid" aria-label="Результаты реализации">
                  {visibleRecords.map((record) => (
                    <ImplementationCard
                      key={record.id}
                      record={record}
                      media={media}
                      canEdit={canEdit}
                      busy={busy}
                      onEdit={setDraft}
                      onDelete={handleDelete}
                    />
                  ))}
                </section>
              </>
            )
            : (
              <section className="implementation-empty wood-panel">
                <span aria-hidden="true">⚒</span>
                <h2>{records.length ? 'Ничего не найдено' : 'Записей пока нет'}</h2>
                <p>
                  {records.length
                    ? 'Измените поиск или фильтры.'
                    : canEdit
                      ? 'Добавьте первую запись, когда появится результат разработки.'
                      : 'Опубликованные результаты появятся здесь после добавления владельцем блога.'}
                </p>
                {!records.length && !canEdit && isSupabaseConfigured && (
                  <Link className="roadmap-action" to="/development">Посмотреть проекты</Link>
                )}
              </section>
            )}

        <div className="implementation-page__links">
          <Link className="project-back-link" to="/development">← К проектам</Link>
          <Link className="project-back-link" to="/roadmap#publications">Обновления проекта →</Link>
        </div>
      </main>

      {draft && (
        <ImplementationForm
          record={draft}
          isNew={!records.some((record) => record.id === draft.id)}
          projects={projects}
          tasks={tasks}
          media={media}
          busy={busy}
          error={actionError}
          onUploadImage={uploadImage}
          onCancel={() => void closeForm()}
          onSubmit={handleSubmit}
        />
      )}
    </DevelopmentShell>
  )
}

export default Implementations
