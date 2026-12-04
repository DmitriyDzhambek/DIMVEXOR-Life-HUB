import { Link } from 'react-router-dom'
import IdeaComments from './IdeaComments.jsx'

const dateFormatter = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' })

function formatIdeaDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Дата не указана' : dateFormatter.format(date)
}

function IdeaDetails({
  idea,
  isAdmin,
  enabled,
  busy,
  onComment,
  onModerateComment,
}) {
  return (
    <div className="idea-details">
      <p className="idea-details__description">{idea.description}</p>
      {idea.links.length > 0 && (
        <div className="idea-details__links">
          <strong>Материалы:</strong>
          {idea.links.map((link, index) => (
            <a href={link} target="_blank" rel="noreferrer" key={`${link}-${index}`}>
              Ссылка {index + 1}
            </a>
          ))}
        </div>
      )}
      {idea.roadmapTaskId && (
        <Link className="idea-related-link" to={`/roadmap#task-${encodeURIComponent(idea.roadmapTaskId)}`}>
          Открыть задачу дорожной карты
        </Link>
      )}
      {idea.implementationId && (
        <Link className="idea-related-link" to={`/implementation/${encodeURIComponent(idea.implementationId)}`}>
          Посмотреть реализацию
        </Link>
      )}
      <IdeaComments
        idea={idea}
        isAdmin={isAdmin}
        enabled={enabled}
        busy={busy}
        onSubmit={onComment}
        onModerate={onModerateComment}
      />
    </div>
  )
}

export { formatIdeaDate }
export default IdeaDetails
