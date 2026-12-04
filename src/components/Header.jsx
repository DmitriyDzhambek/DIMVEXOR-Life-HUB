import { Link } from 'react-router-dom'
import BlogEditorToolbar from './BlogEditorToolbar.jsx'
import EditableText from './EditableText.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function Header() {
  const { content, updateContent } = useBlogEditor()

  return (
    <header className="header">
      <Link className="brand wood-frame" to="/" aria-label="DIMVEXOR LIFE — на главную">
        <svg className="diver-mark" viewBox="0 0 90 76" role="img" aria-label="Логотип DIMVEXOR">
          <path d="M22 9 10 5 5 12l9 17" fill="#087db1" stroke="#142c38" strokeWidth="5" strokeLinejoin="round" />
          <path d="M17 25 9 18" fill="none" stroke="#77eaff" strokeWidth="4" />
          <path d="M18 29c0-17 13-27 31-27s31 10 31 27v18c0 12-10 21-23 21H40c-13 0-22-9-22-21z" fill="#0ab4ed" stroke="#142b39" strokeWidth="5" />
          <path d="M24 28c0-9 7-15 17-15s17 6 17 15v16c0 8-6 14-14 14h-6c-8 0-14-6-14-14z" fill="#61e2ff" stroke="#162d3d" strokeWidth="4" />
          <path d="M58 28c0-9 7-15 17-15s17 6 17 15v16c0 8-6 14-14 14h-6c-8 0-14-6-14-14z" fill="#46cffa" stroke="#162d3d" strokeWidth="4" />
          <path d="M57 31h5M26 31h29" stroke="#fff" strokeWidth="3" />
          <path d="M39 59v8c0 5 5 7 11 7h8" fill="none" stroke="#172c3c" strokeWidth="6" strokeLinecap="round" />
          <path d="M43 61v5c0 3 4 4 9 4" fill="none" stroke="#e0a72b" strokeWidth="3" />
          <path d="M78 11 75 4h8l4 14" fill="none" stroke="#182e3c" strokeWidth="5" strokeLinejoin="round" />
          <path d="m79 8 3 9" fill="none" stroke="#55e4ff" strokeWidth="3" />
        </svg>
        <div className="brand-copy">
          <h1>
            <EditableText
              as="span"
              value={content.header.brand}
              onSave={(value) => updateContent('header.brand', value)}
              label="Название DIMVEXOR"
            />
            <EditableText
              as="em"
              value={content.header.life}
              onSave={(value) => updateContent('header.life', value)}
              label="Название LIFE"
            />
          </h1>
          <EditableText
            as="p"
            value={content.header.tagline}
            onSave={(value) => updateContent('header.tagline', value)}
            label="Подпись логотипа"
          />
        </div>
        <span className="brand-glint" aria-hidden="true">✦</span>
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
