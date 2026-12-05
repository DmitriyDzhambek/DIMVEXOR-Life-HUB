import { Link } from 'react-router-dom'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { directionStatuses } from '../data/solarFarmerDirections.js'
import useScrollReveal from '../hooks/useScrollReveal.js'

function Roadmap({ tasks = [], directions = [], loading = false, error = '' }) {
  const { content, isEditing } = useBlogEditor()
  const revealRef = useScrollReveal()
  const roadmapItems = tasks
    .filter((task) => task.status === 'planned' || task.status === 'in_progress')
    .sort((first, second) => Number(second.status === 'in_progress') - Number(first.status === 'in_progress'))
    .slice(0, 4)
  const directionItems = roadmapItems.length ? [] : directions
    .flatMap((direction) => (direction.devices || [])
      .filter((device) => device.status === 'planned' || device.status === 'in_progress')
      .map((device) => ({ ...device, direction })))
    .slice(0, 4)
  const items = roadmapItems.length ? roadmapItems : directionItems

  function getStatusLabel(status) {
    if (status === 'in_progress') return 'В процессе'
    if (status === 'planned') return 'Скоро'
    return directionStatuses[status] || 'Статус не указан'
  }

  return (
    <section ref={revealRef} className="home-plans-panel home-panel reveal-on-scroll" id="plans" aria-labelledby="plans-title">
      <header className="home-panel__heading">
        <h2 id="plans-title">
          <span className="home-panel__icon" aria-hidden="true">▦</span>
          <span>{content.home.roadmapTitle || 'Планы на ближайшее время'}</span>
        </h2>
        <Link to="/roadmap">Все планы <span aria-hidden="true">→</span></Link>
      </header>

      <ol className="home-plans-list">
        {loading && !items.length && (
          <li className="home-plans-empty" role="status">Загружаем направления и задачи…</li>
        )}
        {!loading && !items.length && (
          <li className="home-plans-empty">
            <span aria-hidden="true">⌁</span>
            <p>Планы проекта появятся здесь.</p>
          </li>
        )}
        {items.map((item, index) => {
          const title = item.title
          const detail = item.description || item.summary || item.direction?.title || ''
          const status = item.status
          return (
            <li className={`home-plan${status === 'in_progress' ? ' is-active' : ''}`} key={item.id}>
              <span className={`home-plan__visual home-plan__visual--${index % 4}`} aria-hidden="true">
                {item.direction?.icon || ['☀', '⚡', '⚒', '✦'][index % 4]}
              </span>
              <div className="home-plan__copy">
                <strong>{title}</strong>
                <small>{detail}</small>
              </div>
              <span className={`home-plan__status${status === 'in_progress' ? ' is-active' : ''}`}>
                {getStatusLabel(status)}
              </span>
            </li>
          )
        })}
      </ol>
      {error && isEditing && <p className="home-inline-error" role="alert">Не удалось загрузить задачи дорожной карты: {error}</p>}
      <Link className="home-roadmap-manage" to="/roadmap">Открыть задачи и публикации</Link>
    </section>
  )
}

export default Roadmap
