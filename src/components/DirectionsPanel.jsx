import { Link } from 'react-router-dom'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { directionStatuses } from '../data/solarFarmerDirections.js'
import useScrollReveal from '../hooks/useScrollReveal.js'

function DirectionsPanel() {
  const { content } = useBlogEditor()
  const directions = content.directions || []
  const revealRef = useScrollReveal()
  const devices = directions.flatMap((direction) => (direction.devices || [])
    .map((device) => ({ ...device, direction })))
  const completed = devices.filter((device) => device.status === 'completed')
  const partiallyVerified = devices.filter((device) => device.status === 'partial')
  const inProgress = devices.filter((device) => device.status === 'in_progress')

  return (
    <section ref={revealRef} className="home-directions home-panel reveal-on-scroll" aria-labelledby="home-directions-title">
      <header className="home-panel__heading">
        <h2 id="home-directions-title">
          <span className="home-panel__icon home-panel__icon--gold" aria-hidden="true">☀</span>
          Основные направления
        </h2>
        <Link to="/development">Открыть энциклопедию <span aria-hidden="true">→</span></Link>
      </header>

      <div className="home-directions__grid">
        {directions.map((direction) => (
          <Link className="home-direction" to={`/development/direction/${direction.slug}`} key={direction.slug}>
            <span className="home-direction__icon" aria-hidden="true">{direction.icon || '✦'}</span>
            <span className="home-direction__copy">
              <small>НАПРАВЛЕНИЕ {direction.number}</small>
              <strong>{direction.title}</strong>
            </span>
            <span className={`home-direction__status is-${direction.status}`}>
              {directionStatuses[direction.status] || directionStatuses.unspecified}
            </span>
          </Link>
        ))}
      </div>

      <div className="home-directions__results">
        <div>
          <span>УЖЕ РЕАЛИЗОВАНО ПО ДАННЫМ ПРОЕКТА</span>
          <strong>{completed.length}</strong>
          <small>{completed.length ? completed.map((device) => device.title).join(' • ') : 'Подтверждённые результаты появятся здесь.'}</small>
        </div>
        <div>
          <span>БАЗОВЫЕ МЕХАНИКИ ПРОВЕРЕНЫ</span>
          <strong>{partiallyVerified.length}</strong>
          <small>{partiallyVerified.length ? partiallyVerified.map((device) => device.title).join(' • ') : 'Проверенные механики появятся здесь.'}</small>
        </div>
        <div>
          <span>СЕЙЧАС В РАЗРАБОТКЕ</span>
          <strong>{inProgress.length}</strong>
          <small>{inProgress.length ? inProgress.map((device) => device.title).join(' • ') : 'Активные устройства пока не указаны.'}</small>
        </div>
      </div>
    </section>
  )
}

export default DirectionsPanel
