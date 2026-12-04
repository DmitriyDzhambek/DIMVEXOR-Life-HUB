import EditableText from './EditableText.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function Roadmap() {
  const { content, updateContent, isEditing } = useBlogEditor()
  const currentPlans = content.home.plans

  return (
    <aside className="right-column">
      <section className={`wood-panel roadmap-panel${isEditing ? ' is-editing' : ''}`} id="plans" aria-labelledby="plans-title">
        <h2 className="panel-title roadmap-title" id="plans-title">
          <span aria-hidden="true">🗓️</span>
          <EditableText
            value={content.home.roadmapTitle}
            onSave={(value) => updateContent('home.roadmapTitle', value)}
            label="Заголовок планов"
          />
        </h2>
        <ol className="roadmap-list">
          {currentPlans.map((plan, index) => (
            <li className={`roadmap-item${plan.active ? ' is-active' : ''}`} key={plan.title}>
              <span className={`timeline-node${plan.active ? ' is-active' : ''}`} aria-hidden="true" />
              <span className={`roadmap-icon roadmap-icon-${index}`} aria-hidden="true">{plan.icon}</span>
              <span className="roadmap-copy">
                <EditableText
                  as="strong"
                  value={plan.title}
                  onSave={(value) => updateContent(['home', 'plans', index, 'title'], value)}
                  label="Название плана"
                />
                <EditableText
                  as="small"
                  value={plan.detail}
                  onSave={(value) => updateContent(['home', 'plans', index, 'detail'], value)}
                  label="Описание плана"
                />
                {isEditing && (
                  <button
                    className="editor-action editor-action--danger roadmap-remove"
                    type="button"
                    aria-label={`Удалить план ${plan.title}`}
                    onClick={() => updateContent('home.plans', currentPlans.filter((_, planIndex) => planIndex !== index))}
                  >
                    Удалить план
                  </button>
                )}
              </span>
              <EditableText
                as="span"
                className={`roadmap-status${plan.active ? ' is-active' : ''}`}
                value={plan.status}
                onSave={(value) => updateContent(['home', 'plans', index, 'status'], value)}
                label="Статус плана"
              />
            </li>
          ))}
        </ol>
        {isEditing && (
          <button
            className="editor-action"
            type="button"
            onClick={() => updateContent('home.plans', [
              ...currentPlans,
              { icon: '✨', title: 'Новый план', detail: 'Добавьте описание', status: 'Скоро', active: false },
            ])}
          >
            + Добавить план
          </button>
        )}
      </section>

      <section className="wood-panel feedback-panel" id="feedback" aria-labelledby="feedback-title">
        <span className="feedback-rocket" aria-hidden="true">🚀</span>
        <div className="feedback-copy">
          <EditableText
            as="h2"
            value={content.home.feedbackTitle}
            onSave={(value) => updateContent('home.feedbackTitle', value)}
            label="Заголовок блока обратной связи"
          />
          <EditableText
            as="p"
            value={content.home.feedbackText}
            onSave={(value) => updateContent('home.feedbackText', value)}
            label="Описание блока обратной связи"
            multiline
          />
        </div>
        <a className="subscribe-button" href={content.telegram.url} target="_blank" rel="noreferrer">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="22" fill="#168bc7" />
            <path d="m10 23 25-10-6 25-8-7-5 5 1-9z" fill="#fff" />
            <path d="m17 27 13-10-9 14" fill="none" stroke="#c6f0ff" strokeWidth="1.5" />
          </svg>
          <EditableText
            as="span"
            value={content.telegram.subscribeLabel}
            onSave={(value) => updateContent('telegram.subscribeLabel', value)}
            label="Текст кнопки Telegram"
          />
        </a>
      </section>
    </aside>
  )
}

export default Roadmap
