const ideaStatuses = [
  { value: 'new', label: 'Новая идея' },
  { value: 'under_review', label: 'На рассмотрении' },
  { value: 'approved', label: 'Одобрена' },
  { value: 'planned', label: 'Запланирована' },
  { value: 'in_development', label: 'В разработке' },
  { value: 'implemented', label: 'Реализована' },
  { value: 'rejected', label: 'Отклонена' },
]

const ideaCategories = [
  { value: 'features', label: 'Новые функции' },
  { value: 'design', label: 'Дизайн' },
  { value: 'gameplay', label: 'Игровые механики' },
  { value: 'automation', label: 'Автоматизация' },
  { value: 'improvements', label: 'Улучшения' },
  { value: 'other', label: 'Другие предложения' },
]

function IdeaStatus({ status }) {
  const label = ideaStatuses.find((item) => item.value === status)?.label || 'Статус не указан'
  return <span className={`idea-status is-${status}`}>{label}</span>
}

export { ideaCategories, ideaStatuses }
export default IdeaStatus
