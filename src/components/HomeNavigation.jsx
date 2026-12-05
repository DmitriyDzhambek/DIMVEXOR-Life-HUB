import { Link, NavLink, useLocation } from 'react-router-dom'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { getTelegramChannelUrl } from '../utils/socialLinks.js'
import EditableText from './EditableText.jsx'

/*
 * Иконки разделов: тонкие линии одного веса вместо эмодзи.
 * Так навигация читается как интерфейс, а не как набор стикеров.
 */
const icons = {
  home: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9.5V20h13V9.5" />
    </svg>
  ),
  development: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M4 12h16M4 17h10" />
    </svg>
  ),
  roadmap: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v3M16 3v3" />
    </svg>
  ),
  implementation: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v18M4.5 7.5 12 12l7.5-4.5M4.5 16.5 12 12l7.5 4.5" />
    </svg>
  ),
  updates: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 5.5h13a3 3 0 0 1 3 3V19H7a3 3 0 0 1-3-3z" />
      <path d="M8 9.5h8M8 13.5h5" />
    </svg>
  ),
  ideas: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.4.3.5.7.5 1.1h6c0-.4.1-.8.5-1.1A6 6 0 0 0 12 3z" />
    </svg>
  ),
}

const links = [
  { key: 'tabHome', to: '/', icon: 'home', end: true },
  { key: 'tabDevelopment', to: '/development', icon: 'development' },
  { key: 'tabRoadmap', to: '/roadmap', icon: 'roadmap' },
  { key: 'tabImplementation', to: '/implementation', icon: 'implementation' },
  { key: 'tabUpdates', to: '/roadmap#publications', icon: 'updates', hash: '#publications' },
  { key: 'tabIdeas', to: '/ideas', icon: 'ideas' },
]

function HomeNavigation() {
  const { content, updateContent, isEditing } = useBlogEditor()
  const { pathname, hash } = useLocation()
  const telegramUrl = getTelegramChannelUrl(content.telegram.url)

  function labelFor(key) {
    const raw = content[key] || ''
    const clean = raw.replace(/^\d+\.\s*/, '')
    if (key === 'tabRoadmap' && clean === 'Дорожная карта') return 'План'
    return clean
  }

  return (
    <nav className="home-navigation" aria-label="Разделы DIMVEXOR LIFE">
      <div className="home-navigation__links">
        {links.map(({ key, to, icon, end, hash: linkHash }) => {
          const label = labelFor(key)
          const inner = (
            <>
              <span className="home-navigation__icon" aria-hidden="true">{icons[icon]}</span>
              <EditableText
                value={label}
                onSave={(value) => updateContent(key, value)}
                label={`Название раздела «${label}»`}
              />
            </>
          )

          // «Обновления» ведут на якорь внутри плана: подсвечиваем их только
          // когда открыт именно этот якорь, иначе активными были бы две вкладки.
          if (linkHash) {
            const isActive = pathname === '/roadmap' && hash === linkHash
            return (
              <Link
                className="home-navigation__link"
                key={key}
                to={to}
                aria-current={isActive ? 'page' : undefined}
              >
                {inner}
              </Link>
            )
          }

          return (
            <NavLink className="home-navigation__link" end={end} key={key} to={to}>
              {inner}
            </NavLink>
          )
        })}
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
          <span className="home-navigation__telegram is-unconfigured" aria-label="Ссылка на Telegram не указана" title="Добавьте ссылку на канал в кабинете владельца">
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
