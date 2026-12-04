import { Link } from 'react-router-dom'
import EditableText from './EditableText.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function Sidebar() {
  const { content, updateContent, isEditing } = useBlogEditor()

  return (
    <aside className="sidebar">
      <nav className="side-nav" aria-label="Разделы дневника">
        {content.navigation.map((item, index) => {
          const copy = (
            <>
              <span className="side-nav-icon" aria-hidden="true">{item.icon}</span>
              <span className="side-nav-copy">
                <EditableText
                  as="strong"
                  value={item.title}
                  onSave={(value) => updateContent(['navigation', index, 'title'], value)}
                  label="Название пункта меню"
                />
                <EditableText
                  as="small"
                  value={item.subtitle}
                  onSave={(value) => updateContent(['navigation', index, 'subtitle'], value)}
                  label="Подпись пункта меню"
                />
              </span>
            </>
          )

          return item.route ? (
            <Link className="side-nav-link development-nav-link" to={item.href} key={item.title}>
              {copy}
            </Link>
          ) : (
            <a
              className={`side-nav-link${item.active ? ' is-active' : ''}`}
              href={item.href}
              key={item.title}
              aria-current={item.active ? 'page' : undefined}
            >
              {copy}
            </a>
          )
        })}
      </nav>

      <a className="telegram-card" href={content.telegram.url} target="_blank" rel="noreferrer">
        <span className="telegram-icon" aria-hidden="true">
          <svg viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="22" fill="#27a9e8" />
            <path d="m10 23 25-10-6 25-8-7-5 5 1-9z" fill="#fff" />
            <path d="m17 27 13-10-9 14" fill="none" stroke="#c6f0ff" strokeWidth="1.5" />
          </svg>
        </span>
        <span>
          <EditableText
            as="strong"
            value={content.telegram.title}
            onSave={(value) => updateContent('telegram.title', value)}
            label="Название Telegram-блока"
          />
          <EditableText
            as="em"
            value={content.telegram.name}
            onSave={(value) => updateContent('telegram.name', value)}
            label="Название канала"
          />
          {isEditing && (
            <EditableText
              as="small"
              value={content.telegram.url}
              onSave={(value) => updateContent('telegram.url', value)}
              label="Ссылка на Telegram"
            />
          )}
        </span>
      </a>
    </aside>
  )
}

export default Sidebar
