import { Link } from 'react-router-dom'
import EditablePhoto from './EditablePhoto.jsx'
import EditableText from './EditableText.jsx'
import ProgressBar from './ProgressBar.jsx'
import StatusBadge from './StatusBadge.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function ProjectCard({ project, index, onDelete }) {
  const { content, updateContent, isEditing } = useBlogEditor()

  return (
    <article className="project-card">
      <EditablePhoto
        id={project.cover}
        alt={project.title}
        label={`обложку проекта ${project.title}`}
        emptyLabel="Обложка проекта"
        className="project-card__cover"
        onChange={(value) => updateContent(['projects', index, 'cover'], value)}
      />

      <div className="project-card__content">
        <StatusBadge
          status={project.status}
          onChange={(value) => updateContent(['projects', index, 'status'], value)}
        />
        <EditableText
          as="h2"
          value={project.title}
          onSave={(value) => updateContent(['projects', index, 'title'], value)}
          label="Название проекта"
        />
        <EditableText
          as="p"
          value={project.description}
          onSave={(value) => updateContent(['projects', index, 'description'], value)}
          label="Описание проекта"
          multiline
        />

        <div className="project-card__tags" aria-label="Технологии проекта">
          {project.technologies.map((technology, technologyIndex) => (
            <EditableText
              as="span"
              key={`${technology}-${technologyIndex}`}
              value={technology}
              onSave={(value) => updateContent(['projects', index, 'technologies', technologyIndex], value)}
              label="Технология"
            />
          ))}
          {isEditing && (
            <button
              className="editor-action"
              type="button"
              onClick={() => updateContent(['projects', index, 'technologies'], [...project.technologies, 'Новая технология'])}
            >
              + Технология
            </button>
          )}
        </div>

        <ProgressBar
          value={project.progress}
          onChange={(value) => updateContent(['projects', index, 'progress'], value)}
        />

        <Link className="project-card__link" to={`/development/${project.id}`}>
          <EditableText
            as="span"
            value={content.labels.projectLink}
            onSave={(value) => updateContent('labels.projectLink', value)}
            label="Текст ссылки на проект"
          />
          <span aria-hidden="true">→</span>
        </Link>
        {isEditing && (
          <button
            className="editor-action editor-action--danger project-card__delete"
            type="button"
            onClick={() => onDelete(project)}
          >
            Удалить проект
          </button>
        )}
      </div>
    </article>
  )
}

export default ProjectCard
