import { statuses } from './ImplementationStatus.jsx'

function ImplementationFilters({
  query,
  onQueryChange,
  project,
  onProjectChange,
  status,
  onStatusChange,
  sort,
  onSortChange,
  projects,
}) {
  return (
    <section className="implementation-filters wood-panel" aria-label="Поиск и фильтрация реализаций">
      <label className="implementation-filters__search">
        Поиск
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Название, описание, проект…"
        />
      </label>
      <label>
        Проект
        <select value={project} onChange={(event) => onProjectChange(event.target.value)}>
          <option value="all">Все проекты</option>
          {projects.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label>
        Статус
        <select value={status} onChange={(event) => onStatusChange(event.target.value)}>
          <option value="all">Все статусы</option>
          {Object.entries(statuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </label>
      <label>
        Сортировка
        <select value={sort} onChange={(event) => onSortChange(event.target.value)}>
          <option value="newest">Сначала новые</option>
          <option value="oldest">Сначала старые</option>
        </select>
      </label>
    </section>
  )
}

export default ImplementationFilters
