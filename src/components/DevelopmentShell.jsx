import { Link, NavLink } from 'react-router-dom'
import EditableText from './EditableText.jsx'
import Footer from './Footer.jsx'
import Header from './Header.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function DevelopmentShell({ children }) {
  const { content, updateContent } = useBlogEditor()

  return (
    <div className="app development-app" id="top">
      <Header />

      <nav className="development-topnav" aria-label="Разделы сайта">
        <NavLink to="/" end>
          <EditableText
            value={content.tabHome}
            onSave={(value) => updateContent('tabHome', value)}
            label="Подпись вкладки главной"
          />
        </NavLink>
        <NavLink to="/development">
          <EditableText
            value={content.tabDevelopment}
            onSave={(value) => updateContent('tabDevelopment', value)}
            label="Подпись вкладки разработки"
          />
        </NavLink>
        <NavLink to="/roadmap">
          <EditableText
            value={content.tabRoadmap}
            onSave={(value) => updateContent('tabRoadmap', value)}
            label="Подпись вкладки дорожной карты"
          />
        </NavLink>
        <NavLink to="/implementation">
          <EditableText
            value={content.tabImplementation}
            onSave={(value) => updateContent('tabImplementation', value)}
            label="Подпись вкладки реализации"
          />
        </NavLink>
        <Link to="/roadmap#publications">
          <EditableText
            value={content.tabUpdates}
            onSave={(value) => updateContent('tabUpdates', value)}
            label="Подпись вкладки обновлений"
          />
        </Link>
        <NavLink to="/ideas">
          <EditableText
            value={content.tabIdeas}
            onSave={(value) => updateContent('tabIdeas', value)}
            label="Подпись вкладки идей"
          />
        </NavLink>
      </nav>

      {children}

      <Footer />
    </div>
  )
}

export default DevelopmentShell
