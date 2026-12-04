import { NavLink } from 'react-router-dom'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { getTelegramChannelUrl } from '../utils/socialLinks.js'
import EditableText from './EditableText.jsx'

const links = [
  { key: 'tabHome', to: '/', icon: '⌂', end: true },
  { key: 'tabDevelopment', to: '/development', icon: '⚒' },
  { key: 'tabRoadmap', to: '/roadmap', icon: '▦' },
  { key: 'tabImplementation', to: '/implementation', icon: '⚙' },
  { key: 'tabUpdates', to: '/roadmap#publications', icon: '◷' },
  { key: 'tabIdeas', to: '/ideas', icon: '♡' },
]

function HomeNavigation() {
  const { content, updateContent, isEditing } = useBlogEditor()
  const telegramUrl = getTelegramChannelUrl(content.telegram.url)

  return (
    <nav className="home-navigation" aria-label="Разделы DIMVEXOR LIFE">
      <div className="home-navigation__links">
        {links.map(({ key, to, icon, end }) => (
          <NavLink
            className="home-navigation__link"
            end={end}
            key={key}
            to={to}
          >
            <span className="home-navigation__icon" aria-hidden="true">{icon}</span>
            <EditableText
              value={key === 'tabRoadmap' && content[key].replace(/^\d+\.\s*/, '') === 'Дорожная карта'
                ? 'План'
                : content[key].replace(/^\d+\.\s*/, '')}
              onSave={(value) => updateContent(key, value)}
              label={`Название раздела «${content[key]}»`}
            />
          </NavLink>
        ))}
      </div>
      <div className="home-navigation__actions">
        {telegramUrl ? (
          <a className="home-navigation__telegram" href={telegramUrl} target="_blank" rel="noreferrer" aria-label="Telegram">
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="22" fill="currentColor" />
              <path d="m10 23 25-10-6 25-8-7-5 5 1-9z" fill="#fff" />
            </svg>
          </a>
        ) : (
          <span className="home-navigation__telegram is-unconfigured" aria-label="Ссылка на Telegram не указана" title="Добавьте ссылку на канал в режиме редактирования">
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="22" fill="currentColor" />
              <path d="m10 23 25-10-6 25-8-7-5 5 1-9z" fill="#fff" />
            </svg>
          </span>
        )}
        {isEditing && (
          <EditableText
            className="home-navigation__telegram-edit"
            value={content.telegram.url || ''}
            onSave={(value) => updateContent('telegram.url', value.trim())}
            label="Ссылка на Telegram-канал"
            placeholder="Указать канал"
          />
        )}
      </div>
    </nav>
  )
}

export default HomeNavigation
