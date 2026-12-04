import { ideaCategories, ideaStatuses } from './IdeaStatus.jsx'

function IdeaFilters({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  status,
  onStatusChange,
  project,
  onProjectChange,
  sort,
  onSortChange,
  projects,
  isAdmin,
}) {
  return (
    <section className="ideas-filters wood-panel" aria-label="Поиск и фильтрация идей">
      <label className="ideas-filters__search">
        Поиск
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Название или описание…"
        />
      </label>
      <label>
        Категория
        <select value={category} onChange={(event) => onCategoryChange(event.target.value)}>
          <option value="all">Все категории</option>
          {ideaCategories.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
        </select>
      </label>
      <label>
        Статус
        <select value={status} onChange={(event) => onStatusChange(event.target.value)}>
          <option value="all">Все статусы</option>
          {ideaStatuses
            .filter((item) => isAdmin || item.value !== 'new' && item.value !== 'rejected')
            .map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
        </select>
      </label>
      <label>
        Проект
        <select value={project} onChange={(event) => onProjectChange(event.target.value)}>
          <option value="all">Все проекты</option>
          {projects.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label>
        Сортировка
        <select value={sort} onChange={(event) => onSortChange(event.target.value)}>
          <option value="newest">Сначала новые</option>
          <option value="oldest">Сначала старые</option>
          <option value="popular">По популярности</option>
        </select>
      </label>
    </section>
  )
}

export default IdeaFilters
