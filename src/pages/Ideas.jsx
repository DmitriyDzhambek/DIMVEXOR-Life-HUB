import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import IdeaCard from '../components/ideas/IdeaCard.jsx'
import IdeaFilters from '../components/ideas/IdeaFilters.jsx'
import IdeaForm from '../components/ideas/IdeaForm.jsx'
import IdeasAccessPanel from '../components/ideas/IdeasAccessPanel.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { ideaCategories } from '../components/ideas/IdeaStatus.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import useImplementationAccess from '../hooks/useImplementationAccess.js'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import { confirmTelegramAction } from '../lib/telegramWebApp.js'
import {
  createRoadmapTaskFromIdea,
  deleteIdea,
  loadIdeas,
  publicIdeaStatuses,
  submitIdea,
  submitIdeaComment,
  toggleIdeaVote,
  updateIdea,
  updateIdeaCommentStatus,
} from '../services/ideasRepository.js'
import { loadImplementations } from '../services/implementationRepository.js'
import '../styles/ideas.css'

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Дата не указана'
    : new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(date)
}

function normalizeIdea(idea) {
  const category = ideaCategories.find((item) => item.value === idea.category)
  return {
    ...idea,
    categoryLabel: category?.label || 'Другие предложения',
    createdAtLabel: formatDate(idea.createdAt),
  }
}

function validateIdeaLinks(links) {
  if (links.length > 3) return 'Можно прикрепить не более трёх ссылок.'
  for (const link of links) {
    try {
      if (!['http:', 'https:'].includes(new URL(link).protocol)) {
        return 'Ссылки должны начинаться с http:// или https://.'
      }
    } catch {
      return 'Проверьте формат прикреплённых ссылок.'
    }
  }
  return ''
}

function Ideas() {
  const { content } = useBlogEditor()
  const access = useImplementationAccess()
  const canEdit = access.isAdmin
  const communityEnabled = isSupabaseConfigured && !access.configurationError
  const [ideas, setIdeas] = useState([])
  const [implementations, setImplementations] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [formDraft, setFormDraft] = useState(undefined)
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [projectFilter, setProjectFilter] = useState('all')
  const [sort, setSort] = useState('newest')

  async function refreshIdeas() {
    const records = await loadIdeas()
    setIdeas(records.map(normalizeIdea))
  }

  useEffect(() => {
    if (!access.authReady) return undefined

    let active = true
    setLoading(true)
    setLoadError('')
    Promise.all([
      loadIdeas(),
      isSupabaseConfigured ? loadImplementations() : Promise.resolve([]),
    ])
      .then(([ideaRecords, implementationRecords]) => {
        if (!active) return
        setIdeas(ideaRecords.map(normalizeIdea))
        setImplementations(implementationRecords)
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Не удалось загрузить предложения.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [access.authReady, access.isAdmin, access.session?.user?.id])

  const visibleIdeas = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('ru')
    return ideas
      .filter((idea) => categoryFilter === 'all' || idea.category === categoryFilter)
      .filter((idea) => statusFilter === 'all' || idea.status === statusFilter)
      .filter((idea) => projectFilter === 'all' || idea.projectId === projectFilter)
      .filter((idea) => !term || [idea.title, idea.description].some(
        (value) => value.toLocaleLowerCase('ru').includes(term),
      ))
      .sort((first, second) => {
        if (first.pinned !== second.pinned) return first.pinned ? -1 : 1
        if (sort === 'popular') return second.voteCount - first.voteCount
        const order = first.createdAt.localeCompare(second.createdAt)
        return sort === 'oldest' ? order : -order
      })
  }, [categoryFilter, ideas, projectFilter, query, sort, statusFilter])

  const projectOptions = useMemo(() => {
    const options = new Map()
    for (const project of content.projects || []) {
      options.set(project.id, { id: project.id, name: project.title })
    }
    for (const idea of ideas) {
      if (idea.projectId && !options.has(idea.projectId)) {
        options.set(idea.projectId, { id: idea.projectId, name: idea.projectName || 'Проект' })
      }
    }
    return [...options.values()]
  }, [content.projects, ideas])

  const popularIdeas = useMemo(
    () => [...visibleIdeas].sort((first, second) => (
      Number(second.pinned) - Number(first.pinned) || second.voteCount - first.voteCount
    )).slice(0, 3),
    [visibleIdeas],
  )

  async function handleFormSubmit(payload) {
    const linkError = validateIdeaLinks(payload.links)
    if (linkError) {
      setActionError(linkError)
      return
    }

    setBusy(true)
    setActionError('')
    setSuccessMessage('')
    try {
      if (formDraft) {
        const current = ideas.find((idea) => idea.id === formDraft.id)
        await updateIdea({ ...current, ...payload })
        await refreshIdeas()
        setSuccessMessage('Изменения идеи сохранены.')
      } else {
        await submitIdea(payload)
        setSuccessMessage('Идея отправлена на модерацию. Она появится в списке после проверки.')
      }
      setFormDraft(undefined)
    } catch (error) {
      setActionError(`Не удалось сохранить идею: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function handleVote(idea) {
    setBusy(true)
    setActionError('')
    try {
      const result = await toggleIdeaVote(idea.id)
      setIdeas((current) => current.map((item) => item.id === idea.id
        ? { ...item, hasVoted: result.has_voted, voteCount: Number(result.vote_count) }
        : item))
    } catch (error) {
      setActionError(`Не удалось учесть голос: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function handleComment(comment) {
    setBusy(true)
    try {
      await submitIdeaComment(comment)
      if (canEdit) await refreshIdeas()
    } finally {
      setBusy(false)
    }
  }

  async function handleCommentModeration(comment, status) {
    setBusy(true)
    setActionError('')
    try {
      await updateIdeaCommentStatus(comment.id, status)
      await refreshIdeas()
    } catch (error) {
      setActionError(`Не удалось изменить комментарий: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function saveIdeaChanges(idea, changes) {
    setBusy(true)
    setActionError('')
    try {
      await updateIdea({ ...idea, ...changes })
      await refreshIdeas()
    } catch (error) {
      setActionError(`Не удалось обновить идею: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(idea) {
    if (!(await confirmTelegramAction(`Удалить идею «${idea.title}» и её комментарии?`))) return

    setBusy(true)
    setActionError('')
    try {
      await deleteIdea(idea.id)
      setIdeas((current) => current.filter((item) => item.id !== idea.id))
    } catch (error) {
      setActionError(`Не удалось удалить идею: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function handleCreateRoadmapTask(idea) {
    if (!(await confirmTelegramAction(`Добавить идею «${idea.title}» в дорожную карту? Идея будет помечена как запланированная.`))) return

    setBusy(true)
    setActionError('')
    try {
      await createRoadmapTaskFromIdea(idea.id)
      await refreshIdeas()
      setSuccessMessage('Задача создана и связана с идеей. Повторный запуск не создаст дубликат.')
    } catch (error) {
      setActionError(`Не удалось добавить идею в дорожную карту: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  const editDraft = formDraft && typeof formDraft === 'object' ? formDraft : null

  return (
    <DevelopmentShell>
      <main className="ideas-page">
        <PageHeader
          kicker="DIMVEXOR LIFE • DEV HUB • 06"
          title="Идеи сообщества"
          intro="Предлагайте улучшения, обсуждайте проекты и помогайте выбирать, что появится в разработке дальше."
          actions={
            <button
              className="roadmap-action roadmap-action--primary"
              type="button"
              disabled={!communityEnabled}
              title={!communityEnabled ? 'Подключите Supabase, чтобы отправлять идеи и голоса безопасно.' : undefined}
              onClick={() => {
                setActionError('')
                setFormDraft(null)
              }}
            >
              + Предложить идею
            </button>
          }
        />

        <IdeasAccessPanel access={access} />

        <section className="ideas-intro wood-panel">
          <div>
            <strong>Как это работает</strong>
            <p>Новые предложения проходят модерацию. Голос засчитывается для текущей Supabase-учётной записи; повторно проголосовать можно только после отмены предыдущего голоса.</p>
          </div>
        </section>


        {successMessage && <p className="roadmap-notice" role="status">{successMessage}</p>}
        {actionError && <p className="roadmap-notice roadmap-notice--error" role="alert">{actionError}</p>}
        {loadError && <p className="roadmap-notice roadmap-notice--error" role="alert">{loadError}</p>}

        <IdeaFilters
          query={query}
          onQueryChange={setQuery}
          category={categoryFilter}
          onCategoryChange={setCategoryFilter}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          project={projectFilter}
          onProjectChange={setProjectFilter}
          sort={sort}
          onSortChange={setSort}
          projects={projectOptions}
          isAdmin={canEdit}
        />

        {!loading && popularIdeas.some((idea) => idea.voteCount > 0) && (
          <section className="ideas-popular wood-panel" aria-labelledby="ideas-popular-title">
            <div className="ideas-section-heading">
              <span>СООБЩЕСТВО ВЫБИРАЕТ</span>
              <h2 id="ideas-popular-title">Популярные идеи</h2>
            </div>
            <ol>
              {popularIdeas.filter((idea) => idea.voteCount > 0).map((idea) => (
                <li key={idea.id}>
                  <a href={`#idea-${idea.id}`}>{idea.title}</a>
                  <strong>{idea.voteCount}</strong>
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="ideas-section-heading ideas-section-heading--list">
          <div>
            <span>ПРЕДЛОЖЕНИЯ</span>
            <h2>Идеи проекта</h2>
          </div>
          <p>{visibleIdeas.length} {visibleIdeas.length === 1 ? 'идея' : 'идей'}</p>
        </div>

        {loading
          ? <p className="ideas-empty wood-panel" role="status">Загружаем предложения…</p>
          : visibleIdeas.length
            ? (
              <section className="ideas-list" aria-label="Идеи сообщества">
                {visibleIdeas.map((idea) => (
                  <IdeaCard
                    key={idea.id}
                    idea={idea}
                    isAdmin={canEdit}
                    enabled={communityEnabled && publicIdeaStatuses.includes(idea.status)}
                    implementations={implementations}
                    busy={busy}
                    onVote={handleVote}
                    onComment={handleComment}
                    onModerateComment={handleCommentModeration}
                    onStatusChange={(item, status) => void saveIdeaChanges(item, { status })}
                    onPin={(item) => void saveIdeaChanges(item, { pinned: !item.pinned })}
                    onEdit={setFormDraft}
                    onDelete={handleDelete}
                    onCreateTask={handleCreateRoadmapTask}
                    onImplementationChange={(item, implementationId) => void saveIdeaChanges(item, { implementationId })}
                  />
                ))}
              </section>
            )
            : (
              <section className="ideas-empty wood-panel">
                <span aria-hidden="true">💡</span>
                <h2>{ideas.length ? 'Подходящих идей нет' : 'Пока нет опубликованных идей'}</h2>
                <p>
                  {ideas.length
                    ? 'Измените запрос или фильтры.'
                    : canEdit
                      ? 'Когда появятся предложения, они будут собраны здесь после модерации.'
                      : 'Поделитесь предложением — новые идеи станут видны сообществу после проверки.'}
                </p>
                {!ideas.length && (
                  <button
                    className="roadmap-action roadmap-action--primary"
                    type="button"
                    disabled={!communityEnabled}
                    onClick={() => setFormDraft(null)}
                  >
                    Предложить идею
                  </button>
                )}
              </section>
            )}

        <div className="ideas-page__links">
          <Link className="project-back-link" to="/development">← К проектам</Link>
          <Link className="project-back-link" to="/roadmap">Дорожная карта →</Link>
        </div>
      </main>

      {formDraft !== undefined && communityEnabled && (
        <IdeaForm
          idea={editDraft}
          projects={content.projects || []}
          busy={busy}
          error={actionError}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setFormDraft(undefined)
            setActionError('')
          }}
        />
      )}
    </DevelopmentShell>
  )
}

export default Ideas
