import { Link, useParams } from 'react-router-dom'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import EditablePhoto from '../components/EditablePhoto.jsx'
import EditablePhotoGallery from '../components/EditablePhotoGallery.jsx'
import EditableSelect from '../components/EditableSelect.jsx'
import EditableText from '../components/EditableText.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

const projectStatuses = [
  { value: 'planned', label: 'Запланирован' },
  { value: 'in-progress', label: 'В разработке' },
  { value: 'testing', label: 'На тестировании' },
  { value: 'completed', label: 'Завершён' },
]

function validVideoUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

function ProjectDetails() {
  const { projectId } = useParams()
  const { content, updateContent, isEditing } = useBlogEditor()
  const projectIndex = content.projects.findIndex((item) => item.id === projectId)
  const project = content.projects[projectIndex]

  if (!project) {
    return (
      <DevelopmentShell>
        <main className="development-page project-not-found">
          <section className="wood-panel project-section">
            <EditableText
              as="h1"
              value={content.labels.projectNotFound}
              onSave={(value) => updateContent('labels.projectNotFound', value)}
              label="Сообщение о ненайденном проекте"
            />
            <Link className="project-card__link" to="/development">
              ← Вернуться к разработке
            </Link>
          </section>
        </main>
      </DevelopmentShell>
    )
  }

  function updateProjectField(field, value) {
    return updateContent(['projects', projectIndex, field], value)
  }

  function updateStage(stageIndex, field, value) {
    return updateContent(['projects', projectIndex, 'stages', stageIndex, field], value)
  }

  function updateTechnology(technologyIndex, value) {
    return updateContent(['projects', projectIndex, 'technologies', technologyIndex], value)
  }

  function addTechnology() {
    updateProjectField('technologies', [...project.technologies, 'Новая технология'])
  }

  function addStage() {
    updateProjectField('stages', [...project.stages, { title: 'Новый этап', status: 'planned' }])
  }

  function addVideo() {
    updateProjectField('videos', [...project.videos, { title: 'Новое видео', url: '' }])
  }

  return (
    <DevelopmentShell>
      <main className="development-page project-details">
        <Link className="project-back-link" to="/development">
          <EditableText
            value={content.labels.projectBack}
            onSave={(value) => updateContent('labels.projectBack', value)}
            label="Ссылка на список проектов"
          />
        </Link>

        <section className="project-details__hero wood-panel">
          <EditablePhoto
            id={project.cover}
            alt={project.title}
            label={`обложку проекта ${project.title}`}
            emptyLabel="Добавить обложку"
            className="project-details__cover"
            onChange={(value) => updateProjectField('cover', value)}
          />
          <div className="project-details__intro">
            <StatusBadge
              status={project.status}
              onChange={(value) => updateProjectField('status', value)}
            />
            <EditableText
              as="h1"
              value={project.title}
              onSave={(value) => updateProjectField('title', value)}
              label="Название проекта"
            />
            <EditableText
              as="p"
              value={project.description}
              onSave={(value) => updateProjectField('description', value)}
              label="Описание проекта"
              multiline
            />
            <div className="project-card__tags" aria-label="Технологии проекта">
              {project.technologies.map((technology, index) => (
                <span className="project-technology" key={`${technology}-${index}`}>
                  <EditableText
                    value={technology}
                    onSave={(value) => updateTechnology(index, value)}
                    label="Технология"
                  />
                  {isEditing && (
                    <button
                      className="editor-action editor-action--danger"
                      type="button"
                      aria-label={`Удалить технологию ${technology}`}
                      onClick={() => updateProjectField(
                        'technologies',
                        project.technologies.filter((_, itemIndex) => itemIndex !== index),
                      )}
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
              {isEditing && (
                <button className="editor-action" type="button" onClick={addTechnology}>
                  + Технология
                </button>
              )}
            </div>
            <ProgressBar
              value={project.progress}
              onChange={(value) => updateProjectField('progress', value)}
            />
          </div>
        </section>

        <div className="project-details__sections">
          <section className="wood-panel project-section">
            <h2>
              <EditableText
                value={content.labels.projectGoal}
                onSave={(value) => updateContent('labels.projectGoal', value)}
                label="Заголовок цели проекта"
              />
            </h2>
            <EditableText
              as="p"
              value={project.goal}
              onSave={(value) => updateProjectField('goal', value)}
              label="Цель проекта"
              multiline
            />
          </section>

          <section className="wood-panel project-section">
            <h2>
              <EditableText
                value={content.labels.projectStages}
                onSave={(value) => updateContent('labels.projectStages', value)}
                label="Заголовок этапов"
              />
            </h2>
            <ul className="project-stages">
              {project.stages.map((stage, index) => (
                <li key={`${stage.title}-${index}`}>
                  <EditableSelect
                    value={stage.status}
                    options={projectStatuses}
                    onSave={(value) => updateStage(index, 'status', value)}
                    className="status-badge"
                  />
                  <EditableText
                    as="span"
                    value={stage.title}
                    onSave={(value) => updateStage(index, 'title', value)}
                    label="Название этапа"
                  />
                  {isEditing && (
                    <button
                      className="editor-action editor-action--danger"
                      type="button"
                      aria-label={`Удалить этап ${stage.title}`}
                      onClick={() => updateProjectField(
                        'stages',
                        project.stages.filter((_, stageIndex) => stageIndex !== index),
                      )}
                    >
                      ×
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {isEditing && (
              <button className="editor-action" type="button" onClick={addStage}>
                + Добавить этап
              </button>
            )}
          </section>

          <section className="wood-panel project-section">
            <h2>
              <EditableText
                value={content.labels.projectGallery}
                onSave={(value) => updateContent('labels.projectGallery', value)}
                label="Заголовок галереи"
              />
            </h2>
            <EditablePhotoGallery
              ids={project.gallery}
              onChange={(value) => updateProjectField('gallery', value)}
              label="Галерея проекта"
              emptyText={content.labels.galleryEmpty}
              onEmptyTextChange={(value) => updateContent('labels.galleryEmpty', value)}
            />
          </section>

          <section className="wood-panel project-section">
            <h2>
              <EditableText
                value={content.labels.projectVideos}
                onSave={(value) => updateContent('labels.projectVideos', value)}
                label="Заголовок видео"
              />
            </h2>
            {project.videos.map((video, index) => {
              const videoUrl = validVideoUrl(video.url)

              return (
                <div className="project-video-item" key={`${video.url}-${index}`}>
                  {videoUrl ? (
                    <a href={videoUrl} target="_blank" rel="noreferrer">
                      <EditableText
                        as="span"
                        value={video.title}
                        onSave={(value) => updateContent(['projects', projectIndex, 'videos', index, 'title'], value)}
                        label="Название видео"
                      />
                    </a>
                  ) : (
                    <EditableText
                      as="strong"
                      value={video.title}
                      onSave={(value) => updateContent(['projects', projectIndex, 'videos', index, 'title'], value)}
                      label="Название видео"
                    />
                  )}
                  {isEditing && (
                    <>
                      <EditableText
                        as="small"
                        value={video.url}
                        onSave={(value) => updateContent(['projects', projectIndex, 'videos', index, 'url'], value)}
                        label="Ссылка на видео"
                      />
                      <button
                        className="editor-action editor-action--danger"
                        type="button"
                        onClick={() => updateProjectField(
                          'videos',
                          project.videos.filter((_, videoIndex) => videoIndex !== index),
                        )}
                      >
                        Удалить видео
                      </button>
                    </>
                  )}
                </div>
              )
            })}
            {!project.videos.length && (
              <EditableText
                as="p"
                className="project-media-empty"
                value={content.labels.videosEmpty}
                onSave={(value) => updateContent('labels.videosEmpty', value)}
                label="Сообщение пустого списка видео"
              />
            )}
            {isEditing && (
              <button className="editor-action" type="button" onClick={addVideo}>
                + Добавить видео
              </button>
            )}
          </section>
        </div>
      </main>
    </DevelopmentShell>
  )
}

export default ProjectDetails
