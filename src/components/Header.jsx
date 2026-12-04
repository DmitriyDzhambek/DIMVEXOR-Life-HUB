import { Link } from 'react-router-dom'
import profileBanner from '../assets/dimvexor-profile-banner.png'
import BlogEditorToolbar from './BlogEditorToolbar.jsx'
import EditableText from './EditableText.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function Header() {
  const { content, updateContent } = useBlogEditor()

  return (
    <header className="header">
      <Link className="brand brand--profile" to="/" aria-label="DIMVEXOR LIFE — на главную">
        <img
          className="brand__image"
          src={profileBanner}
          alt="DIMVEXOR LIFE — Дубай, майнинг, выживание и быт"
        />
        <span className="brand-profile__sheen" aria-hidden="true" />
        <span className="brand-profile__glint brand-profile__glint--upper" aria-hidden="true" />
        <span className="brand-profile__glint brand-profile__glint--lower" aria-hidden="true" />
      </Link>

      <div className="diary-banner wood-frame">
        <span className="gear-icon" aria-hidden="true">⚙</span>
        <div>
          <EditableText
            as="h2"
            value={content.header.diaryTitle}
            onSave={(value) => updateContent('header.diaryTitle', value)}
            label="Заголовок дневника"
          />
          <EditableText
            as="p"
            value={content.header.diarySubtitle}
            onSave={(value) => updateContent('header.diarySubtitle', value)}
            label="Подзаголовок дневника"
          />
          <BlogEditorToolbar />
        </div>
      </div>
    </header>
  )
}

export default Header
