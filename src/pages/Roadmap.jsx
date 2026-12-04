import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import DirectionStatus from '../components/directions/DirectionStatus.jsx'
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabaseClient.js'
import { confirmTelegramAction } from '../lib/telegramWebApp.js'
import {
  deleteRoadmapImages,
  deleteRoadmapPost,
  deleteRoadmapTask,
  isRoadmapAdmin,
  loadRoadmapData,
  saveRoadmapPost,
  saveRoadmapTask,
  uploadRoadmapImage,
} from '../services/roadmapRepository.js'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { loadImplementations } from '../services/implementationRepository.js'
import { loadIdeas } from '../services/ideasRepository.js'

const taskStatuses = [
  { value: 'planned', label: 'Запланировано' },
  { value: 'in_progress', label: 'В разработке' },
  { value: 'review', label: 'На проверке' },
  { value: 'completed', label: 'Завершено' },
]

const priorities = [
  { value: 'low', label: 'Низкий' },
  { value: 'medium', label: 'Средний' },
  { value: 'high', label: 'Высокий' },
  { value: 'critical', label: 'Критический' },
]

const blockTypes = [
  { value: 'paragraph', label: 'Текст' },
  { value: 'heading', label: 'Подзаголовок' },
  { value: 'list', label: 'Список' },
  { value: 'link', label: 'Ссылка' },
  { value: 'image', label: 'Изображение' },
]

function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const randomValue = Math.floor(Math.random() * 16)
    const value = character === 'x' ? randomValue : (randomValue & 0x3) | 0x8
    return value.toString(16)
  })
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function formatDate(value) {
  if (!value) return 'Не указана'
  const date = new Date(value.includes('T') ? value : `${value}T12:00:00`)
  if (Number.isNaN(date.getTime())) return 'Не указана'
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(date)
}

function getSafeLink(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

function getTaskDraft(task) {
  if (!task) {
    return {
      id: createId(),
      title: '',
      description: '',
      category: '',
      status: 'planned',
      priority: 'medium',
      progress: '',
      createdAt: new Date().toISOString(),
      plannedEndDate: '',
      completedAt: '',
      notes: '',
      isNew: true,
    }
  }

  return { ...task, progress: String(task.progress), isNew: false }
}

function createBlock(type = 'paragraph') {
  return { id: createId(), type, text: '', url: '', alt: '', mediaId: '', imageUrl: '', imagePath: '' }
}

function getPostDraft(post) {
  if (!post) {
    return {
      id: createId(),
      title: '',
      status: 'draft',
      publishedAt: '',
      taskId: '',
      blocks: [createBlock()],
      createdAt: new Date().toISOString(),
      isNew: true,
    }
  }

  return { ...post, blocks: post.blocks.map((block) => ({ ...block })), isNew: false }
}

function getPostDraftFromImplementation(implementation) {
  const post = getPostDraft()
  post.title = `Результат: ${implementation.title}`
  post.taskId = implementation.roadmapTaskIds[0] || ''
  const summary = implementation.summary || implementation.details
  post.blocks = summary
    ? [{ ...createBlock('paragraph'), text: summary }]
    : [createBlock('paragraph')]
  return post
}

function getPostDraftFromIdea(idea) {
  const post = getPostDraft()
  post.title = `Обновление: ${idea.title}`
  post.taskId = idea.roadmapTaskId || ''
  post.blocks = [{ ...createBlock('paragraph'), text: idea.description }]
  return post
}

function getPostImagePaths(post) {
  return post.blocks.filter((block) => block.imagePath).map((block) => block.imagePath)
}

function getPostMediaIds(post) {
  return post.blocks.filter((block) => block.mediaId).map((block) => block.mediaId)
}

function replaceById(records, record) {
  return [...records.filter((item) => item.id !== record.id), record]
}

function TaskCard({ task, canEdit, onEdit, onDelete, onStatusChange, busy }) {
  const statusLabel = taskStatuses.find((status) => status.value === task.status)?.label || task.status
  const priorityLabel = priorities.find((priority) => priority.value === task.priority)?.label || task.priority

  return (
    <article className={`roadmap-task priority-${task.priority}`} id={`task-${task.id}`}>
      <div className="roadmap-task__badges">
        <span className="roadmap-task__category">{task.category}</span>
        <span className={`roadmap-priority is-${task.priority}`}>{priorityLabel}</span>
      </div>
      <h3>{task.title}</h3>
      {task.description && <p className="roadmap-task__description">{task.description}</p>}

      <div className="roadmap-task__progress">
        <div className="roadmap-task__progress-label">
          <span>Выполнение</span>
          <strong>{task.progress}%</strong>
        </div>
        <div
          className="roadmap-progress-track"
          role="progressbar"
          aria-label={`Выполнение задачи «${task.title}»`}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={task.progress}
        >
          <span style={{ width: `${task.progress}%` }} />
        </div>
      </div>

      <dl className="roadmap-task__dates">
        <div><dt>Создано</dt><dd>{formatDate(task.createdAt)}</dd></div>
        <div><dt>Плановый срок</dt><dd>{formatDate(task.plannedEndDate)}</dd></div>
        {task.completedAt && <div><dt>Завершено</dt><dd>{formatDate(task.completedAt)}</dd></div>}
      </dl>
      {task.notes && <p className="roadmap-task__notes"><strong>Заметки:</strong> {task.notes}</p>}

      {canEdit && (
        <div className="roadmap-task__actions">
          <label className="roadmap-task__status">
            <span className="sr-only">Статус задачи «{task.title}»</span>
            <select
              value={task.status}
              disabled={busy}
              onChange={(event) => onStatusChange(task, event.target.value)}
            >
              {taskStatuses.map((status) => (
                <option key={status.value} value={status.value}>{status.label}</option>
              ))}
            </select>
          </label>
          <button className="roadmap-action" type="button" disabled={busy} onClick={() => onEdit(task)}>
            Изменить
          </button>
          <button
            className="roadmap-action roadmap-action--danger"
            type="button"
            disabled={busy}
            onClick={() => onDelete(task)}
          >
            Удалить
          </button>
          {task.status === 'completed' && (
            <Link className="roadmap-action" to={`/implementation?task=${encodeURIComponent(task.id)}`}>
              Оформить результат
            </Link>
          )}
        </div>
      )}
      {!canEdit && <span className="roadmap-task__status-label">{statusLabel}</span>}
    </article>
  )
}

function ArticleContent({ post, tasks, media }) {
  const linkedTask = tasks.find((task) => task.id === post.taskId)

  return (
    <div className="roadmap-post__body">
      {linkedTask && (
        <a className="roadmap-post__task-link" href={`#task-${linkedTask.id}`}>
          Задача: {linkedTask.title}
        </a>
      )}
      {post.blocks.map((block) => {
        if (block.type === 'heading') return <h3 key={block.id}>{block.text}</h3>
        if (block.type === 'list') {
          const items = block.text.split('\n').map((item) => item.trim()).filter(Boolean)
          return (
            <ul key={block.id}>
              {items.map((item, index) => <li key={`${block.id}-${index}`}>{item}</li>)}
            </ul>
          )
        }
        if (block.type === 'link') {
          const safeUrl = getSafeLink(block.url)
          return (
            <p key={block.id}>
              {safeUrl
                ? <a href={safeUrl} target={safeUrl.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer">{block.text || safeUrl}</a>
                : block.text || block.url}
            </p>
          )
        }
        if (block.type === 'image') {
          const source = block.imageUrl || media[block.mediaId]?.url
          return source
            ? <figure key={block.id}><img src={source} alt={block.alt || post.title} /></figure>
            : <p className="roadmap-post__image-missing" key={block.id}>Изображение недоступно в этом браузере.</p>
        }
        return <p key={block.id}>{block.text}</p>
      })}
    </div>
  )
}

function Roadmap() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { addMedia, content, media, removeMedia } = useBlogEditor()
  const [roadmapData, setRoadmapData] = useState({ tasks: [], posts: [] })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [taskDraft, setTaskDraft] = useState(null)
  const [postDraft, setPostDraft] = useState(null)
  const [pendingLocalMediaIds, setPendingLocalMediaIds] = useState([])
  const [pendingRemoteImagePaths, setPendingRemoteImagePaths] = useState([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [sortBy, setSortBy] = useState('created_desc')

  const canEdit = (!isSupabaseConfigured && !supabaseConfigError) || isAdmin
  const { tasks, posts } = roadmapData
  const implementationId = searchParams.get('implementation')
  const ideaId = searchParams.get('idea')

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthReady(true)
      return undefined
    }

    let active = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) setActionError(error.message)
      setSession(data.session)
      setAuthReady(true)
    }).catch((error) => {
      if (!active) return
      setActionError(`Не удалось проверить вход администратора: ${error.message}`)
      setAuthReady(true)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setIsAdmin(false)
      setSession(nextSession)
      setAuthReady(true)
      setActionError('')
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !session?.user) {
      setIsAdmin(false)
      return undefined
    }

    let active = true
    isRoadmapAdmin(session.user.id)
      .then((result) => {
        if (active) setIsAdmin(result)
      })
      .catch((error) => {
        if (active) setActionError(`Не удалось проверить права администратора: ${error.message}`)
      })

    return () => {
      active = false
    }
  }, [session])

  useEffect(() => {
    if (!authReady) return undefined

    let active = true
    setLoading(true)
    setLoadError('')
    loadRoadmapData()
      .then((data) => {
        if (active) setRoadmapData(data)
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Не удалось загрузить дорожную карту.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authReady, isAdmin, session?.user?.id])

  useEffect(() => {
    if ((!implementationId && !ideaId) || loading || !canEdit) return undefined

    let active = true
    setBusy(true)
    setActionError('')
    const loadPrefill = implementationId
      ? loadImplementations().then((implementations) => {
        const implementation = implementations.find((item) => item.id === implementationId)
        if (!implementation) throw new Error('Реализация недоступна или была удалена.')
        return getPostDraftFromImplementation(implementation)
      })
      : loadIdeas().then((ideas) => {
        const idea = ideas.find((item) => item.id === ideaId)
        if (!idea) throw new Error('Идея недоступна или была удалена.')
        return getPostDraftFromIdea(idea)
      })

    loadPrefill
      .then((draft) => {
        if (!active) return
        setPendingLocalMediaIds([])
        setPendingRemoteImagePaths([])
        setPostDraft(draft)
        setBusy(false)
        navigate({ pathname: '/roadmap', search: '', hash: '#publications' }, { replace: true })
      })
      .catch((error) => {
        if (active) {
          setActionError(`Не удалось подготовить публикацию: ${error.message}`)
          setBusy(false)
          navigate({ pathname: '/roadmap', search: '', hash: '#publications' }, { replace: true })
        }
      })
      .finally(() => {
        if (active) setBusy(false)
      })

    return () => {
      active = false
    }
  }, [canEdit, ideaId, implementationId, loading, navigate])

  const filteredTasks = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase('ru')
    const result = tasks.filter((task) => {
      const matchesQuery = !searchTerm
        || [task.title, task.description, task.category, task.notes]
          .some((value) => value.toLocaleLowerCase('ru').includes(searchTerm))
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter
      return matchesQuery && matchesStatus && matchesPriority
    })

    const priorityRank = { low: 1, medium: 2, high: 3, critical: 4 }
    return result.sort((first, second) => {
      if (sortBy === 'priority') return priorityRank[second.priority] - priorityRank[first.priority]
      if (sortBy === 'created_asc') return first.createdAt.localeCompare(second.createdAt)
      if (sortBy === 'due_date') {
        if (!first.plannedEndDate) return 1
        if (!second.plannedEndDate) return -1
        return first.plannedEndDate.localeCompare(second.plannedEndDate)
      }
      return second.createdAt.localeCompare(first.createdAt)
    })
  }, [priorityFilter, query, sortBy, statusFilter, tasks])

  const statusCounts = useMemo(
    () => Object.fromEntries(taskStatuses.map(({ value }) => [
      value,
      tasks.filter((task) => task.status === value).length,
    ])),
    [tasks],
  )
  const overallProgress = tasks.length
    ? Math.round(tasks.reduce((total, task) => total + task.progress, 0) / tasks.length)
    : null
  const visiblePosts = posts
    .filter((post) => canEdit || post.status === 'published')
    .sort((first, second) => (second.publishedAt || second.createdAt).localeCompare(first.publishedAt || first.createdAt))
  const catalogPlans = (content.directions || [])
    .map((direction) => ({
      direction,
      items: (direction.devices || []).flatMap((device) => [
        ...(['planned', 'in_progress', 'concept'].includes(device.status)
          ? [{ id: device.id, title: device.title, status: device.status, summary: device.summary || '' }]
          : []),
        ...(device.plans || []).map((plan, index) => ({
          id: `${device.id}-plan-${index}`,
          deviceId: device.id,
          title: plan,
          status: 'planned',
          summary: device.title,
        })),
      ]),
    }))
    .filter(({ items }) => items.length)
  async function handleSignIn(event) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setActionError('')
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: adminEmail, password: adminPassword })
      if (error) throw error
      setAdminPassword('')
    } catch (error) {
      setActionError(`Не удалось войти: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function handleSignOut() {
    if (!supabase) return
    setBusy(true)
    setActionError('')
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } catch (error) {
      setActionError(`Не удалось выйти: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function persistTask(task) {
    setBusy(true)
    setActionError('')
    try {
      await saveRoadmapTask(task)
      setRoadmapData((current) => ({ ...current, tasks: replaceById(current.tasks, task) }))
      setTaskDraft(null)
    } catch (error) {
      setActionError(`Не удалось сохранить задачу: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function handleTaskSubmit(event) {
    event.preventDefault()
    const progress = taskDraft.status === 'completed' ? 100 : Number(taskDraft.progress)
    if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
      setActionError('Укажите процент выполнения от 0 до 100.')
      return
    }

    await persistTask({
      id: taskDraft.id,
      title: taskDraft.title.trim(),
      description: taskDraft.description.trim(),
      category: taskDraft.category.trim(),
      status: taskDraft.status,
      priority: taskDraft.priority,
      progress,
      createdAt: taskDraft.createdAt,
      plannedEndDate: taskDraft.plannedEndDate,
      completedAt: taskDraft.status === 'completed' ? taskDraft.completedAt || today() : '',
      notes: taskDraft.notes.trim(),
    })
  }

  async function handleStatusChange(task, status) {
    const isComplete = status === 'completed'
    await persistTask({
      ...task,
      status,
      progress: isComplete ? 100 : task.progress,
      completedAt: isComplete ? task.completedAt || today() : '',
    })
  }

  async function handleTaskDelete(task) {
    if (!(await confirmTelegramAction(`Удалить задачу «${task.title}»?`))) return

    setBusy(true)
    setActionError('')
    try {
      await deleteRoadmapTask(task.id)
      setRoadmapData((current) => ({
        tasks: current.tasks.filter((item) => item.id !== task.id),
        posts: current.posts.map((post) => (
          post.taskId === task.id ? { ...post, taskId: '' } : post
        )),
      }))
    } catch (error) {
      setActionError(`Не удалось удалить задачу: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  function updateBlock(blockId, changes) {
    setPostDraft((current) => ({
      ...current,
      blocks: current.blocks.map((block) => (
        block.id === blockId ? { ...block, ...changes } : block
      )),
    }))
  }

  async function handleArticleImage(blockId, file) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setActionError('Выберите файл изображения.')
      return
    }

    setBusy(true)
    setActionError('')
    try {
      if (isSupabaseConfigured) {
        const { imagePath, imageUrl } = await uploadRoadmapImage(file, session.user.id)
        setPendingRemoteImagePaths((current) => [...current, imagePath])
        updateBlock(blockId, { imageUrl, imagePath, mediaId: '', alt: file.name })
      } else {
        const mediaId = await addMedia(file)
        setPendingLocalMediaIds((current) => [...current, mediaId])
        updateBlock(blockId, { mediaId, imageUrl: '', imagePath: '', alt: file.name })
      }
    } catch (error) {
      setActionError(`Не удалось загрузить изображение: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function closePostEditor() {
    setPostDraft(null)
    setActionError('')
    const localIds = pendingLocalMediaIds
    const remotePaths = pendingRemoteImagePaths
    setPendingLocalMediaIds([])
    setPendingRemoteImagePaths([])

    const cleanupErrors = []
    for (const mediaId of localIds) {
      if (!(await removeMedia(mediaId))) cleanupErrors.push('локальное изображение')
    }
    try {
      await deleteRoadmapImages(remotePaths)
    } catch (error) {
      cleanupErrors.push(error.message)
    }
    if (cleanupErrors.length) {
      setActionError(`Не удалось удалить временные файлы: ${cleanupErrors.join(', ')}.`)
    }
  }

  async function handlePostSubmit(event) {
    event.preventDefault()
    if (!postDraft.title.trim()) {
      setActionError('Укажите заголовок публикации.')
      return
    }

    const publicationDate = postDraft.status === 'published'
      ? postDraft.publishedAt || today()
      : postDraft.publishedAt
    const hasContent = postDraft.blocks.some((block) => (
      block.type === 'image'
        ? Boolean(block.imageUrl || block.mediaId)
        : block.type === 'link'
          ? Boolean(block.url.trim())
          : Boolean(block.text.trim())
    ))
    if (postDraft.status === 'published' && !hasContent) {
      setActionError('Добавьте содержимое перед публикацией.')
      return
    }
    if (postDraft.blocks.some((block) => block.type === 'link' && !getSafeLink(block.url))) {
      setActionError('Используйте безопасную ссылку, начинающуюся с https://, http:// или mailto:.')
      return
    }

    const post = {
      id: postDraft.id,
      title: postDraft.title.trim(),
      status: postDraft.status,
      publishedAt: publicationDate,
      taskId: postDraft.taskId,
      blocks: postDraft.blocks,
      createdAt: postDraft.createdAt,
      updatedAt: new Date().toISOString(),
    }
    const previousPost = posts.find((item) => item.id === post.id)
    const retainedImagePaths = new Set(getPostImagePaths(post))
    const removedImagePaths = [
      ...getPostImagePaths(previousPost || { blocks: [] }),
      ...pendingRemoteImagePaths,
    ].filter((path, index, paths) => !retainedImagePaths.has(path) && paths.indexOf(path) === index)
    const retainedMediaIds = new Set(getPostMediaIds(post))
    const mediaReferencedElsewhere = new Set(
      posts
        .filter((item) => item.id !== post.id)
        .flatMap(getPostMediaIds),
    )
    const mediaIdsToRemove = [
      ...pendingLocalMediaIds,
      ...getPostMediaIds(previousPost || { blocks: [] }),
    ].filter((id, index, ids) => (
      !retainedMediaIds.has(id)
      && !mediaReferencedElsewhere.has(id)
      && ids.indexOf(id) === index
    ))

    setBusy(true)
    setActionError('')
    try {
      await saveRoadmapPost(post)
      setRoadmapData((current) => ({ ...current, posts: replaceById(current.posts, post) }))
      setPostDraft(null)
      setPendingLocalMediaIds([])
      setPendingRemoteImagePaths([])

      for (const mediaId of mediaIdsToRemove) {
        if (!(await removeMedia(mediaId))) {
          setActionError('Публикация сохранена, но неиспользуемое фото не удалось удалить.')
        }
      }
      try {
        await deleteRoadmapImages(removedImagePaths)
      } catch (error) {
        setActionError(`Публикация сохранена, но старое фото не удалось удалить: ${error.message}`)
      }
    } catch (error) {
      setActionError(`Не удалось сохранить публикацию: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function handlePostDelete(post) {
    if (!(await confirmTelegramAction(`Удалить публикацию «${post.title}»?`))) return

    setBusy(true)
    setActionError('')
    try {
      await deleteRoadmapPost(post.id)
      setRoadmapData((current) => ({
        ...current,
        posts: current.posts.filter((item) => item.id !== post.id),
      }))
    } catch (error) {
      setActionError(`Не удалось удалить публикацию: ${error.message}`)
      setBusy(false)
      return
    }

    try {
      if (isSupabaseConfigured) {
        await deleteRoadmapImages(getPostImagePaths(post))
      } else {
        const referencedMediaIds = new Set(
          roadmapData.posts
            .filter((item) => item.id !== post.id)
            .flatMap(getPostMediaIds),
        )
        for (const mediaId of getPostMediaIds(post)) {
          if (!referencedMediaIds.has(mediaId) && !(await removeMedia(mediaId))) {
            throw new Error('Не удалось удалить связанное фото из IndexedDB.')
          }
        }
      }
    } catch (error) {
      setActionError(`Публикация удалена, но её изображения не удалось полностью очистить: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  function renderTaskForm() {
    if (!taskDraft) return null

    return (
      <div className="roadmap-modal-backdrop" role="presentation">
        <form className="roadmap-modal roadmap-form" role="dialog" aria-modal="true" aria-labelledby="task-form-title" onSubmit={handleTaskSubmit}>
          <div className="roadmap-modal__header">
            <h2 id="task-form-title">{taskDraft.isNew ? 'Новая задача' : 'Редактировать задачу'}</h2>
            <button type="button" aria-label="Закрыть" onClick={() => setTaskDraft(null)}>×</button>
          </div>
          <label>Название
            <input autoFocus required maxLength={160} value={taskDraft.title} onChange={(event) => setTaskDraft({ ...taskDraft, title: event.target.value })} />
          </label>
          <label>Описание
            <textarea rows="3" value={taskDraft.description} onChange={(event) => setTaskDraft({ ...taskDraft, description: event.target.value })} />
          </label>
          <div className="roadmap-form__grid">
            <label>Категория
              <input required maxLength={80} value={taskDraft.category} onChange={(event) => setTaskDraft({ ...taskDraft, category: event.target.value })} placeholder="Например: Solar Miner" />
            </label>
            <label>Статус
              <select value={taskDraft.status} onChange={(event) => {
                const status = event.target.value
                setTaskDraft({
                  ...taskDraft,
                  status,
                  progress: status === 'completed' ? '100' : taskDraft.progress,
                  completedAt: status === 'completed' ? taskDraft.completedAt || today() : '',
                })
              }}>
                {taskStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
              </select>
            </label>
            <label>Приоритет
              <select value={taskDraft.priority} onChange={(event) => setTaskDraft({ ...taskDraft, priority: event.target.value })}>
                {priorities.map((priority) => <option key={priority.value} value={priority.value}>{priority.label}</option>)}
              </select>
            </label>
            <label>Выполнено, %
              <input
                required
                type="number"
                min="0"
                max="100"
                step="1"
                value={taskDraft.progress}
                disabled={taskDraft.status === 'completed'}
                onChange={(event) => setTaskDraft({ ...taskDraft, progress: event.target.value })}
              />
            </label>
            <label>Плановая дата завершения
              <input type="date" value={taskDraft.plannedEndDate} onChange={(event) => setTaskDraft({ ...taskDraft, plannedEndDate: event.target.value })} />
            </label>
            <label>Фактическая дата завершения
              <input type="date" disabled={taskDraft.status !== 'completed'} value={taskDraft.completedAt} onChange={(event) => setTaskDraft({ ...taskDraft, completedAt: event.target.value })} />
            </label>
          </div>
          <label>Заметки
            <textarea rows="3" value={taskDraft.notes} onChange={(event) => setTaskDraft({ ...taskDraft, notes: event.target.value })} />
          </label>
          <div className="roadmap-form__actions">
            <button className="roadmap-action" type="button" disabled={busy} onClick={() => setTaskDraft(null)}>Отмена</button>
            <button className="roadmap-action roadmap-action--primary" type="submit" disabled={busy}>Сохранить задачу</button>
          </div>
        </form>
      </div>
    )
  }

  function renderPostForm() {
    if (!postDraft) return null

    return (
      <div className="roadmap-modal-backdrop" role="presentation">
        <form className="roadmap-modal roadmap-form roadmap-post-form" role="dialog" aria-modal="true" aria-labelledby="post-form-title" onSubmit={handlePostSubmit}>
          <div className="roadmap-modal__header">
            <h2 id="post-form-title">{postDraft.isNew ? 'Новая публикация' : 'Редактировать публикацию'}</h2>
            <button type="button" aria-label="Закрыть" disabled={busy} onClick={() => void closePostEditor()}>×</button>
          </div>
          <label>Заголовок
            <input autoFocus required maxLength={180} value={postDraft.title} onChange={(event) => setPostDraft({ ...postDraft, title: event.target.value })} />
          </label>
          <div className="roadmap-form__grid">
            <label>Состояние материала
              <select value={postDraft.status} onChange={(event) => setPostDraft({ ...postDraft, status: event.target.value })}>
                <option value="draft">Черновик</option>
                <option value="published">Опубликован</option>
              </select>
            </label>
            <label>Дата публикации
              <input type="date" value={postDraft.publishedAt} onChange={(event) => setPostDraft({ ...postDraft, publishedAt: event.target.value })} />
            </label>
            <label>Связанная задача
              <select value={postDraft.taskId} onChange={(event) => setPostDraft({ ...postDraft, taskId: event.target.value })}>
                <option value="">Не связывать с задачей</option>
                {tasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
              </select>
            </label>
          </div>

          <div className="roadmap-blocks-heading">
            <h3>Содержимое публикации</h3>
            <span>Добавляйте текстовые блоки, списки, ссылки и изображения.</span>
          </div>
          {postDraft.blocks.map((block, index) => (
            <fieldset className="roadmap-content-block" key={block.id}>
              <legend>Блок {index + 1}</legend>
              <div className="roadmap-content-block__toolbar">
                <label>Тип
                  <select value={block.type} onChange={(event) => updateBlock(block.id, { type: event.target.value })}>
                    {blockTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                </label>
                <button
                  className="roadmap-action roadmap-action--danger"
                  type="button"
                  disabled={postDraft.blocks.length === 1 || busy}
                  onClick={() => setPostDraft({
                    ...postDraft,
                    blocks: postDraft.blocks.filter((item) => item.id !== block.id),
                  })}
                >
                  Удалить блок
                </button>
              </div>
              {block.type === 'image' ? (
                <div className="roadmap-image-editor">
                  {(block.imageUrl || media[block.mediaId]?.url) && (
                    <img src={block.imageUrl || media[block.mediaId]?.url} alt={block.alt || ''} />
                  )}
                  <label>Файл изображения
                    <input type="file" accept="image/*" disabled={busy} onChange={(event) => {
                      void handleArticleImage(block.id, event.target.files?.[0])
                      event.currentTarget.value = ''
                    }} />
                  </label>
                  <label>Описание изображения
                    <input value={block.alt} maxLength="180" onChange={(event) => updateBlock(block.id, { alt: event.target.value })} />
                  </label>
                </div>
              ) : (
                <label>{block.type === 'heading' ? 'Подзаголовок' : block.type === 'link' ? 'Текст ссылки' : block.type === 'list' ? 'Элементы списка — по одному на строку' : 'Текст'}
                  <textarea
                    rows={block.type === 'heading' ? 2 : 4}
                    required={block.type !== 'list'}
                    value={block.text}
                    onChange={(event) => updateBlock(block.id, { text: event.target.value })}
                  />
                </label>
              )}
              {block.type === 'link' && (
                <label>Адрес ссылки
                  <input type="url" required placeholder="https://example.com" value={block.url} onChange={(event) => updateBlock(block.id, { url: event.target.value })} />
                </label>
              )}
            </fieldset>
          ))}
          <div className="roadmap-block-actions">
            {blockTypes.map((type) => (
              <button
                className="roadmap-action"
                key={type.value}
                type="button"
                disabled={busy}
                onClick={() => setPostDraft({ ...postDraft, blocks: [...postDraft.blocks, createBlock(type.value)] })}
              >
                + {type.label}
              </button>
            ))}
          </div>
          <div className="roadmap-form__actions">
            <button className="roadmap-action" type="button" disabled={busy} onClick={() => void closePostEditor()}>Отмена</button>
            <button className="roadmap-action roadmap-action--primary" type="submit" disabled={busy}>
              {busy ? 'Сохранение…' : postDraft.status === 'published' ? 'Сохранить публикацию' : 'Сохранить черновик'}
            </button>
          </div>
        </form>
      </div>
    )
  }

  return (
    <DevelopmentShell>
      <main className="roadmap-page">
        <header className="roadmap-page__header wood-panel">
          <span>DIMVEXOR LIFE • DEV HUB</span>
          <h1>03. Дорожная карта</h1>
          <p>Планы, текущие задачи и публикации о ходе разработки.</p>
        </header>

        {isSupabaseConfigured && (
          <section className="roadmap-auth wood-panel" aria-label="Доступ администратора">
            {session ? (
              <div className="roadmap-auth__signed-in">
                <p>
                  {isAdmin ? 'Вы вошли как администратор' : 'Вы вошли, но аккаунт не добавлен в список администраторов'}
                  <strong>{session.user.email}</strong>
                </p>
                <button className="roadmap-action" type="button" disabled={busy} onClick={handleSignOut}>Выйти</button>
              </div>
            ) : (
              <form className="roadmap-auth__form" onSubmit={handleSignIn}>
                <label>Email администратора
                  <input type="email" autoComplete="username" required value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} />
                </label>
                <label>Пароль
                  <input type="password" autoComplete="current-password" required value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} />
                </label>
                <button className="roadmap-action roadmap-action--primary" type="submit" disabled={busy}>Войти</button>
                <small>Администраторские аккаунты создаются через Supabase Authentication.</small>
              </form>
            )}
          </section>
        )}

        {supabaseConfigError && (
          <p className="roadmap-notice roadmap-notice--error" role="alert">
            Указана только часть настроек Supabase. Заполните оба значения из .env.example или удалите их, чтобы продолжить в локальном режиме.
          </p>
        )}
        {!isSupabaseConfigured && !supabaseConfigError && (
          <p className="roadmap-notice">
            Локальное сохранение включено: задачи, публикации и фото переживают перезагрузку в этом браузере. Для синхронизации между устройствами подключите Supabase.
          </p>
        )}

        <section className="roadmap-stat-grid" aria-label="Сводка дорожной карты">
          <article className="roadmap-stat"><span>Всего задач</span><strong>{tasks.length}</strong></article>
          <article className="roadmap-stat"><span>Запланировано</span><strong>{statusCounts.planned}</strong></article>
          <article className="roadmap-stat"><span>В разработке</span><strong>{statusCounts.in_progress}</strong></article>
          <article className="roadmap-stat"><span>На проверке</span><strong>{statusCounts.review}</strong></article>
          <article className="roadmap-stat"><span>Завершено</span><strong>{statusCounts.completed}</strong></article>
          <article className="roadmap-stat roadmap-stat--progress">
            <span>Общий прогресс</span>
            <strong>{overallProgress === null ? '—' : `${overallProgress}%`}</strong>
            <div className="roadmap-progress-track" role="progressbar" aria-label="Общий прогресс дорожной карты" aria-valuemin="0" aria-valuemax="100" aria-valuenow={overallProgress ?? 0}>
              <span style={{ width: `${overallProgress ?? 0}%` }} />
            </div>
          </article>
        </section>

        <section className="roadmap-controls wood-panel" aria-label="Поиск и управление задачами">
          <label className="roadmap-search">Поиск по задачам
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Название, описание, заметки…" />
          </label>
          <label>Статус
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">Все статусы</option>
              {taskStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
          </label>
          <label>Приоритет
            <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
              <option value="all">Любой</option>
              {priorities.map((priority) => <option key={priority.value} value={priority.value}>{priority.label}</option>)}
            </select>
          </label>
          <label>Сортировка
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="created_desc">Сначала новые</option>
              <option value="created_asc">Сначала старые</option>
              <option value="due_date">По плановой дате</option>
              <option value="priority">По приоритету</option>
            </select>
          </label>
          {canEdit && (
            <button className="roadmap-action roadmap-action--primary" type="button" onClick={() => {
              setActionError('')
              setTaskDraft(getTaskDraft())
            }}>
              + Новая задача
            </button>
          )}
        </section>

        {loadError && <p className="roadmap-notice roadmap-notice--error" role="alert">{loadError}</p>}
        {actionError && <p className="roadmap-notice roadmap-notice--error" role="alert">{actionError}</p>}
        {loading ? (
          <p className="roadmap-empty wood-panel" role="status">Загружаю дорожную карту…</p>
        ) : !loadError && (
          <section className="roadmap-board" aria-label="Задачи дорожной карты">
            {taskStatuses.map((status) => {
              const columnTasks = filteredTasks.filter((task) => task.status === status.value)
              return (
                <section className={`roadmap-column is-${status.value}`} key={status.value}>
                  <h2><span>{status.label}</span><strong>{columnTasks.length}</strong></h2>
                  <div className="roadmap-column__tasks">
                    {columnTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        canEdit={canEdit}
                        busy={busy}
                        onEdit={(item) => {
                          setActionError('')
                          setTaskDraft(getTaskDraft(item))
                        }}
                        onDelete={handleTaskDelete}
                        onStatusChange={handleStatusChange}
                      />
                    ))}
                    {!columnTasks.length && <p className="roadmap-column__empty">Нет задач</p>}
                  </div>
                </section>
              )
            })}
          </section>
        )}

        <section className="roadmap-catalog" aria-labelledby="roadmap-catalog-title">
          <div className="roadmap-section-heading">
            <div>
              <span>ИЗ ЭНЦИКЛОПЕДИИ SOLAR FARMER</span>
              <h2 id="roadmap-catalog-title">Планы направлений</h2>
              <p>Будущие устройства и следующие шаги, указанные для каждого направления. Сроки и приоритеты не задаются без подтверждения.</p>
            </div>
            <Link className="roadmap-action" to="/development">Открыть энциклопедию</Link>
          </div>
          <div className="roadmap-catalog__grid">
            {catalogPlans.map(({ direction, items }) => (
              <article className="roadmap-catalog__direction wood-panel" key={direction.slug}>
                <header>
                  <span>{direction.number} · {direction.title}</span>
                  <DirectionStatus status={direction.status} />
                </header>
                <ul>
                  {items.map((item) => (
                    <li key={item.id}>
                      <div>
                        <strong>{item.title}</strong>
                        {item.summary && <small>{item.summary}</small>}
                      </div>
                      <DirectionStatus status={item.status} />
                      <Link
                        to={`/development/direction/${direction.slug}#device-${encodeURIComponent(item.deviceId || item.id)}`}
                        aria-label={`Подробнее: ${item.title}`}
                      >
                        →
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="roadmap-publications" id="publications" aria-labelledby="roadmap-publications-title">
          <div className="roadmap-section-heading">
            <div>
              <span>DEV LOG</span>
              <h2 id="roadmap-publications-title">Публикации разработки</h2>
            </div>
            {canEdit && (
              <button className="roadmap-action roadmap-action--primary" type="button" onClick={() => {
                setActionError('')
                setPendingLocalMediaIds([])
                setPendingRemoteImagePaths([])
                setPostDraft(getPostDraft())
              }}>
                + Новая публикация
              </button>
            )}
          </div>
          {visiblePosts.length ? (
            <div className="roadmap-post-list">
              {visiblePosts.map((post) => (
                <article className="roadmap-post wood-panel" key={post.id}>
                  <div className="roadmap-post__meta">
                    <span className={`roadmap-post__state is-${post.status}`}>
                      {post.status === 'published' ? 'Опубликовано' : 'Черновик'}
                    </span>
                    <time dateTime={post.publishedAt || post.createdAt}>
                      {formatDate(post.publishedAt || post.createdAt)}
                    </time>
                  </div>
                  <h2>{post.title}</h2>
                  <ArticleContent post={post} tasks={tasks} media={media} />
                  {canEdit && (
                    <div className="roadmap-post__actions">
                      <button className="roadmap-action" type="button" disabled={busy} onClick={() => {
                        setActionError('')
                        setPendingLocalMediaIds([])
                        setPendingRemoteImagePaths([])
                        setPostDraft(getPostDraft(post))
                      }}>
                        Изменить
                      </button>
                      <button className="roadmap-action roadmap-action--danger" type="button" disabled={busy} onClick={() => handlePostDelete(post)}>
                        Удалить
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="roadmap-empty wood-panel">
              {canEdit ? 'Публикаций пока нет. Создайте первую запись о ходе разработки.' : 'Опубликованных материалов пока нет.'}
            </p>
          )}
        </section>
      </main>
      {renderTaskForm()}
      {renderPostForm()}
    </DevelopmentShell>
  )
}

export default Roadmap
