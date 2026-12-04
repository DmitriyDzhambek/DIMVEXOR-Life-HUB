import { Link } from 'react-router-dom'
import { ideaStatuses } from './IdeaStatus.jsx'

function IdeaAdminPanel({
  idea,
  implementations,
  busy,
  onStatusChange,
  onPin,
  onEdit,
  onDelete,
  onCreateTask,
  onImplementationChange,
}) {
  const canCreateTask = ['approved', 'planned'].includes(idea.status)
  return (
    <section className="idea-admin-panel" aria-label={`Управление идеей ${idea.title}`}>
      <label>
        Статус
        <select value={idea.status} disabled={busy} onChange={(event) => onStatusChange(idea, event.target.value)}>
          {ideaStatuses.map((status) => <option value={status.value} key={status.value}>{status.label}</option>)}
        </select>
      </label>
      <label className="idea-admin-panel__implementation">
        Связанная реализация
        <select
          value={idea.implementationId}
          disabled={busy}
          onChange={(event) => onImplementationChange(idea, event.target.value)}
        >
          <option value="">Не связывать</option>
          {implementations.map((implementation) => (
            <option value={implementation.id} key={implementation.id}>{implementation.title}</option>
          ))}
        </select>
      </label>
      <button className="roadmap-action" type="button" disabled={busy} onClick={() => onPin(idea)}>
        {idea.pinned ? 'Открепить' : 'Закрепить'}
      </button>
      <button className="roadmap-action" type="button" disabled={busy} onClick={() => onEdit(idea)}>
        Изменить
      </button>
      <button className="roadmap-action roadmap-action--danger" type="button" disabled={busy} onClick={() => onDelete(idea)}>
        Удалить
      </button>
      {idea.roadmapTaskId
        ? <Link className="roadmap-action" to={`/roadmap#task-${encodeURIComponent(idea.roadmapTaskId)}`}>Задача создана</Link>
        : (
          <button
            className="roadmap-action roadmap-action--primary"
            type="button"
            disabled={busy || !canCreateTask}
            title={!canCreateTask ? 'Сначала одобрите идею' : undefined}
            onClick={() => onCreateTask(idea)}
          >
            Добавить в дорожную карту
          </button>
        )}
      <Link className="roadmap-action" to={`/roadmap?idea=${encodeURIComponent(idea.id)}#publications`}>
        Создать обновление
      </Link>
    </section>
  )
}

export default IdeaAdminPanel
