import { Link } from 'react-router-dom'
import gameplayImage from '../assets/dimvexor-gameplay.png'
import useScrollReveal from '../hooks/useScrollReveal.js'
import EditableText from './EditableText.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function Footer() {
  const { content, updateContent } = useBlogEditor()
  const revealRef = useScrollReveal()

  return (
    <footer ref={revealRef} className="home-footer reveal-on-scroll" style={{ '--footer-image': `url("${gameplayImage}")` }}>
      <span className="footer-arrows" aria-hidden="true">»»»</span>
      <EditableText
        as="strong"
        value={content.footer.text}
        onSave={(value) => updateContent('footer.text', value)}
        label="Текст нижнего баннера"
      />
      <span className="footer-arrows footer-arrows-right" aria-hidden="true">«««</span>
      {/* Вход владельца. Права проверяет база: чужой аккаунт останется читателем. */}
      <Link className="home-footer__owner" to="/owner" aria-label="Служебный вход владельца сайта">
        Вход владельца
      </Link>
    </footer>
  )
}

export default Footer
