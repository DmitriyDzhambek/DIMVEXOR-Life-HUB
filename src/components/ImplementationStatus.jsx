const statuses = {
  completed: 'Выполнено',
  partial: 'Частично реализовано',
  needs_work: 'Требует доработки',
}

function ImplementationStatus({ status }) {
  return (
    <span className={`implementation-status is-${status}`}>
      {statuses[status] || 'Статус не указан'}
    </span>
  )
}

export { statuses }
export default ImplementationStatus
