import EditableNumber from './EditableNumber.jsx'
import EditableText from './EditableText.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function ProjectCards() {
  const { content, updateContent, isEditing } = useBlogEditor()
  const tasks = content.home.completedTasks

  return (
    <div className={`project-panels${isEditing ? ' is-editing' : ''}`}>
      <section className="wood-panel done-panel" id="done" aria-labelledby="done-title">
        <h2 className="mini-panel-title" id="done-title">
          <span className="title-icon check-icon" aria-hidden="true">✓</span>
          <EditableText
            value={content.home.completedTitle}
            onSave={(value) => updateContent('home.completedTitle', value)}
            label="Заголовок выполненных задач"
          />
        </h2>
        <ul className="task-list">
          {tasks.map((task, index) => (
            <li key={`${task}-${index}`}>
              <span className="task-check" aria-hidden="true">✓</span>
              <EditableText
                as="span"
                value={task}
                onSave={(value) => updateContent(['home', 'completedTasks', index], value)}
                label="Описание выполненной задачи"
              />
              {isEditing && (
                <button
                  className="editor-action editor-action--danger"
                  type="button"
                  aria-label="Удалить выполненную задачу"
                  onClick={() => updateContent('home.completedTasks', tasks.filter((_, itemIndex) => itemIndex !== index))}
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
        {isEditing && (
          <button
            className="editor-action"
            type="button"
            onClick={() => updateContent('home.completedTasks', [...tasks, 'Новая выполненная задача'])}
          >
            + Добавить пункт
          </button>
        )}
        {!isEditing && <span className="mini-rover" aria-hidden="true">🤖</span>}
      </section>

      <section className="wood-panel progress-panel" id="roadmap" aria-labelledby="progress-title">
        <h2 className="mini-panel-title" id="progress-title">
          <span className="title-icon tool-icon" aria-hidden="true">⚒</span>
          <EditableText
            value={content.home.progressTitle}
            onSave={(value) => updateContent('home.progressTitle', value)}
            label="Заголовок текущей разработки"
          />
        </h2>
        <div className="progress-task">
          <span className="map-icon" aria-hidden="true">🗺️</span>
          <span>
            <EditableText
              as="strong"
              value={content.home.progressTask}
              onSave={(value) => updateContent('home.progressTask', value)}
              label="Название текущей задачи"
            />
            <EditableText
              as="small"
              value={content.home.progressDetail}
              onSave={(value) => updateContent('home.progressDetail', value)}
              label="Описание текущей задачи"
            />
          </span>
        </div>
        <div
          className="progress-line"
          role="progressbar"
          aria-label={content.home.progressTask}
          aria-valuenow={content.home.progressValue}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <span style={{ width: `${content.home.progressValue}%` }} />
        </div>
        <strong className="progress-value">
          <EditableNumber
            value={content.home.progressValue}
            onSave={(value) => updateContent('home.progressValue', value)}
            label="Прогресс текущей задачи в процентах"
          />%
        </strong>
      </section>
    </div>
  )
}

export default ProjectCards
