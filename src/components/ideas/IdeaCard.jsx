import { Link } from 'react-router-dom'
import IdeaAdminPanel from './IdeaAdminPanel.jsx'
import IdeaDetails from './IdeaDetails.jsx'
import IdeaStatus from './IdeaStatus.jsx'
import IdeaVoting from './IdeaVoting.jsx'

function IdeaCard({
  idea,
  isAdmin,
  enabled,
  implementations,
  busy,
  onVote,
  onComment,
  onModerateComment,
  onStatusChange,
  onPin,
  onEdit,
  onDelete,
  onCreateTask,
  onImplementationChange,
}) {
  const authorText = idea.authorName || 'Автор сообщества'

  return (
    <article className={`idea-card wood-panel${idea.pinned ? ' is-pinned' : ''}`} id={`idea-${idea.id}`}>
      <div className="idea-card__topline">
        {idea.pinned && <span className="idea-card__pinned">★ Важная идея</span>}
        <IdeaStatus status={idea.status} />
      </div>
      <header className="idea-card__header">
        <div>
          <p className="idea-card__category">{idea.categoryLabel}</p>
          <h2>{idea.title}</h2>
          <div className="idea-card__meta">
            <span>От {authorText}</span>
            <time dateTime={idea.createdAt}>{idea.createdAtLabel}</time>
            {idea.projectName && (
              idea.projectId
                ? <Link to={`/development/${encodeURIComponent(idea.projectId)}`}>{idea.projectName}</Link>
                : <span>{idea.projectName}</span>
            )}
          </div>
        </div>
        <IdeaVoting idea={idea} disabled={!enabled} busy={busy} onVote={onVote} />
      </header>

      {idea.status === 'new' && isAdmin && <p className="idea-card__moderation">Новая идея — ожидает решения модератора.</p>}

      <details className="idea-card__details">
        <summary>Описание и обсуждение</summary>
        <IdeaDetails
          idea={idea}
          isAdmin={isAdmin}
          enabled={enabled}
          busy={busy}
          onComment={onComment}
          onModerateComment={onModerateComment}
        />
      </details>

      {isAdmin && (
        <IdeaAdminPanel
          idea={idea}
          implementations={implementations}
          busy={busy}
          onStatusChange={onStatusChange}
          onPin={onPin}
          onEdit={onEdit}
          onDelete={onDelete}
          onCreateTask={onCreateTask}
          onImplementationChange={onImplementationChange}
        />
      )}
    </article>
  )
}

export default IdeaCard
