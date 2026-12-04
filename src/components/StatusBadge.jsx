import EditableSelect from './EditableSelect.jsx'

const statusLabels = {
  planned: 'Запланирован',
  'in-progress': 'В разработке',
  testing: 'На тестировании',
  completed: 'Завершён',
}

const statusOptions = Object.entries(statusLabels).map(([value, label]) => ({ value, label }))

function StatusBadge({ status, onChange }) {
  const isKnownStatus = Object.prototype.hasOwnProperty.call(statusLabels, status)
  const statusClass = isKnownStatus ? status : 'unknown'
  const label = isKnownStatus ? statusLabels[status] : 'Статус не указан'

  if (onChange) {
    return (
      <EditableSelect
        value={status}
        options={statusOptions}
        onSave={onChange}
        className={`status-badge status-${statusClass}`}
      />
    )
  }

  return <span className={`status-badge status-${statusClass}`}>{label}</span>
}

export default StatusBadge
