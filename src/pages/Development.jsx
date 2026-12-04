import { Link } from 'react-router-dom'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import EditableText from '../components/EditableText.jsx'
import ProjectCard from '../components/ProjectCard.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function Development() {
  const { content, updateContent, isEditing, removeMedia } = useBlogEditor()
  const projects = content.projects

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
        progress: 0,
        stages: [],
        gallery: [],
        videos: [],
      },
    ])
  }

  function deleteProject(project) {
    if (!window.confirm(`Удалить проект «${project.title}»?`)) return

    const nextProjects = projects.filter((item) => item.id !== project.id)
    if (!updateContent('projects', nextProjects)) return

    const mediaIds = [project.cover, ...project.gallery].filter(Boolean)
    void Promise.all(mediaIds.map(removeMedia))
  }

  return (
    <DevelopmentShell>
      <main className="development-page">
        <header className="development-header wood-panel">
          <EditableText
            as="span"
            className="development-kicker"
            value={content.development.kicker}
            onSave={(value) => updateContent('development.kicker', value)}
            label="Подпись раздела разработки"
          />
          <EditableText
            as="h1"
            value={content.development.title}
            onSave={(value) => updateContent('development.title', value)}
            label="Название раздела разработки"
          />
          <EditableText
            as="p"
            value={content.development.intro}
            onSave={(value) => updateContent('development.intro', value)}
            label="Описание раздела разработки"
            multiline
          />
        </header>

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
