import { Link } from 'react-router-dom'
import profileBanner from '../assets/dimvexor-profile-banner.png'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import useScrollProgress from '../hooks/useScrollProgress.js'
import '../styles/site-header.css'

function Header() {
  const { content } = useBlogEditor()
  const { scrolled, progress } = useScrollProgress(32)

  return (
    <header className="site-header" data-scrolled={scrolled}>
      <div className="site-header__top">
        <Link className="site-brand" to="/" aria-label="DIMVEXOR LIFE — на главную">
          <img
            className="site-brand__logo"
            src={profileBanner}
            alt="DIMVEXOR LIFE — Дубай, майнинг, выживание и быт"
          />
          <div className="site-brand__copy">
            <span className="site-brand__name">
              {content.header.brand} <span className="site-brand__name-highlight">{content.header.life}</span>
            </span>
            <span className="site-brand__tagline">{content.header.tagline}</span>
          </div>
        </Link>

        <div className="site-header__actions">
          <span className="site-header__status" aria-label="Проект активен">
            <span className="site-status-indicator" aria-hidden="true">
              <span className="site-status-indicator__dot" />
            </span>
            <span className="site-header__status-text">Проект активен</span>
          </span>
          <Link className="site-header__contact" to="/contact">
            <span aria-hidden="true">✉</span> Связаться
          </Link>
        </div>
      </div>

      <div className="site-progress-bar" aria-hidden="true">
        <div className="site-progress-bar__fill" style={{ width: `${(progress * 100).toFixed(2)}%` }} />
      </div>
    </header>
  )
}

export default Header


