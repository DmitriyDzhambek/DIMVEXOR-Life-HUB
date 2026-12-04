import { Link } from 'react-router-dom'
import { getImageSource } from './ImplementationGallery.jsx'
import ImplementationStatus from './ImplementationStatus.jsx'

function formatDate(value) {
  if (!value) return 'Дата не указана'
  const date = new Date(value.includes('T') ? value : `${value}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? 'Дата не указана'
    : new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(date)
}

function ImplementationCard({ record, media, canEdit, onEdit, onDelete, busy }) {
  const cover = getImageSource(record.cover, media)

  return (
    <article className="implementation-card wood-panel">
      <Link
        className="implementation-card__cover"
        to={`/implementation/${encodeURIComponent(record.id)}`}
        aria-label={`Открыть реализацию «${record.title}»`}
      >
        {cover
          ? <img src={cover} alt={record.cover?.alt || record.title} loading="lazy" />
          : <span aria-hidden="true">⚒</span>}
      </Link>
      <div className="implementation-card__body">
        <div className="implementation-card__meta">
          <ImplementationStatus status={record.status} />
          <time dateTime={record.createdAt}>{formatDate(record.createdAt)}</time>
        </div>
        <p className="implementation-card__project">{record.projectName || 'Проект не указан'}</p>
        <h2><Link to={`/implementation/${encodeURIComponent(record.id)}`}>{record.title}</Link></h2>
        <p className="implementation-card__summary">{record.summary || 'Описание результата не добавлено.'}</p>
        {record.features.length > 0 && (
          <ul className="implementation-card__features">
            {record.features.slice(0, 3).map((feature, index) => <li key={`${feature}-${index}`}>{feature}</li>)}
          </ul>
        )}
        {record.visibility === 'draft' && <span className="implementation-draft">Черновик</span>}
        <div className="implementation-card__footer">
          <Link className="roadmap-action roadmap-action--primary" to={`/implementation/${encodeURIComponent(record.id)}`}>
            Подробнее
          </Link>
          {canEdit && (
            <div className="implementation-card__actions">
              <button className="roadmap-action" type="button" disabled={busy} onClick={() => onEdit(record)}>
                Изменить
              </button>
              <button className="roadmap-action roadmap-action--danger" type="button" disabled={busy} onClick={() => onDelete(record)}>
                Удалить
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

export { formatDate }
export default ImplementationCard
