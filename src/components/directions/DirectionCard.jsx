import { Link } from 'react-router-dom'
import { directionStatuses } from '../../data/solarFarmerDirections.js'
import { useBlogEditor } from '../../context/BlogEditorContext.jsx'
import EditableSelect from '../EditableSelect.jsx'
import EditableText from '../EditableText.jsx'

const statusOptions = Object.entries(directionStatuses).map(([value, label]) => ({ value, label }))

function formatDeviceCount(count) {
  const lastDigit = count % 10
  const lastTwoDigits = count % 100
  const unit = lastDigit === 1 && lastTwoDigits !== 11
    ? 'устройство'
    : [2, 3, 4].includes(lastDigit) && (lastTwoDigits < 12 || lastTwoDigits > 14)
      ? 'устройства'
      : 'устройств'
  return `${count} ${unit}`
}

function DirectionCard({ direction, index }) {
  const { updateContent, isEditing } = useBlogEditor()
  const deviceCount = direction.devices?.length || 0

  return (
    <article className="direction-card wood-panel">
      <div className="direction-card__top">
        <span className="direction-card__icon" aria-hidden="true">{direction.icon || '✦'}</span>
        <span className="direction-card__number">{direction.number}</span>
        <EditableSelect
          value={direction.status}
          options={statusOptions}
          onSave={(value) => updateContent(['directions', index, 'status'], value)}
          className={`direction-status is-${direction.status}`}
        />
      </div>
      <h2>
        <Link to={`/development/direction/${direction.slug}`}>
          <EditableText
            value={direction.title}
            onSave={(value) => updateContent(['directions', index, 'title'], value)}
            label={`Название направления ${direction.number}`}
          />
        </Link>
      </h2>
      <p className="direction-card__summary">
        {direction.summary || isEditing ? (
          <EditableText
            as="span"
            value={direction.summary || ''}
            onSave={(value) => updateContent(['directions', index, 'summary'], value)}
            label={`Описание направления ${direction.number}`}
            placeholder="Добавьте описание направления"
          />
        ) : 'Подробное описание пока не добавлено.'}
      </p>
      <div className="direction-card__footer">
        <span>{deviceCount ? formatDeviceCount(deviceCount) : 'Сведения готовятся'}</span>
        <Link to={`/development/direction/${direction.slug}`}>Открыть направление <span aria-hidden="true">→</span></Link>
      </div>
      {isEditing && !direction.slug && (
        <p className="direction-card__warning">Укажите короткий адрес направления, чтобы открыть страницу.</p>
      )}
    </article>
  )
}

export default DirectionCard
