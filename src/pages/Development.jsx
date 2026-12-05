import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import EditableText from '../components/EditableText.jsx'
import ProjectCard from '../components/ProjectCard.jsx'
import DirectionCard from '../components/directions/DirectionCard.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { directionStatuses } from '../data/solarFarmerDirections.js'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { confirmTelegramAction } from '../lib/telegramWebApp.js'

function Development() {
  const { content, updateContent, isEditing, removeMedia } = useBlogEditor()
  const projects = content.projects
  const directions = content.directions || []
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const visibleDirections = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('ru')
    return directions.filter((direction) => {
      const matchesStatus = statusFilter === 'all' || direction.status === statusFilter
      const searchable = [
        direction.number,
        direction.title,
        direction.summary,
        ...(direction.devices || []).flatMap((device) => [
          device.title,
          device.summary,
          ...(device.features || []),
        ]),
      ].join(' ').toLocaleLowerCase('ru')
      return matchesStatus && (!term || searchable.includes(term))
    })
  }, [directions, query, statusFilter])

  function addProject() {
    const id = `project-${Date.now()}`
    updateContent('projects', [
      ...projects,
      {
        id,
        title: 'Новый проект',
        cover: null,
        description: 'Добавьте описание проекта.',
        goal: 'Опишите цель проекта.',
        technologies: [],
        status: 'planned',
        progress: null,
        stages: [],
        gallery: [],
        videos: [],
      },
    ])
  }

  async function deleteProject(project) {
    if (!(await confirmTelegramAction(`Удалить проект «${project.title}»?`))) return

    const nextProjects = projects.filter((item) => item.id !== project.id)
    if (!updateContent('projects', nextProjects)) return

    const mediaIds = [project.cover, ...project.gallery].filter(Boolean)
    void Promise.all(mediaIds.map(removeMedia))
  }

  return (
    <DevelopmentShell>
      <main className="development-page">
        <PageHeader
          kicker={
            <EditableText
              as="span"
              value={content.development.kicker}
              onSave={(value) => updateContent('development.kicker', value)}
              label="Подпись раздела разработки"
            />
          }
          title={
            <EditableText
              as="span"
              value={content.development.title}
              onSave={(value) => updateContent('development.title', value)}
              label="Название раздела разработки"
            />
          }
          intro={
            <EditableText
              as="span"
              value={content.development.intro}
              onSave={(value) => updateContent('development.intro', value)}
              label="Описание раздела разработки"
              multiline
            />
          }
        />


        <section className="directions-catalog" aria-labelledby="directions-title">
          <div className="directions-catalog__heading">
            <div>
              <span className="development-kicker">ТЕХНОЛОГИЧЕСКАЯ ЭКОСИСТЕМА</span>
              <h2 id="directions-title">11 направлений SOLAR FARMER</h2>
              <p>Устройства, энергетика, транспорт и технологии проекта в одном каталоге.</p>
            </div>
            <span className="directions-catalog__count">{directions.length} направлений</span>
          </div>

          <div className="directions-catalog__filters">
            <label>
              <span className="sr-only">Поиск по направлениям</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Найти направление или устройство"
              />
            </label>
            <label>
              <span className="sr-only">Фильтр по статусу</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="all">Все статусы</option>
                {Object.entries(directionStatuses).map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          {visibleDirections.length ? (
            <div className="directions-grid">
              {visibleDirections.map((direction) => (
                <DirectionCard
                  key={direction.slug}
                  direction={direction}
                  index={directions.findIndex((item) => item.slug === direction.slug)}
                />
              ))}
            </div>
          ) : (
            <p className="direction-empty wood-panel" role="status">
              По этому запросу направления не найдены.
            </p>
          )}
        </section>

        <section className="development-projects" aria-labelledby="projects-title">
          <div className="directions-catalog__heading">
            <div>
              <span className="development-kicker">РАБОЧИЕ ПРОЕКТЫ</span>
              <h2 id="projects-title">Проекты и прототипы</h2>
              <p>Подробные страницы проектов и их галереи.</p>
            </div>
          </div>
        <section className="projects-grid" aria-label="Проекты в разработке">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              onDelete={deleteProject}
            />
          ))}
        </section>

        {isEditing && (
          <button className="editor-action editor-action--primary" type="button" onClick={addProject}>
            + Добавить проект
          </button>
        )}
        </section>

        <Link className="development-home-link" to="/">
          <EditableText
            value={content.labels.homeLink}
            onSave={(value) => updateContent('labels.homeLink', value)}
            label="Ссылка на главную"
          />
        </Link>
      </main>
    </DevelopmentShell>
  )
}

export default Development
