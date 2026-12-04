import EditableText from './EditableText.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function Footer() {
  const { content, updateContent } = useBlogEditor()

  return (
    <footer className="footer wood-frame">
      <span className="footer-arrows" aria-hidden="true">»»»</span>
      <EditableText
        as="strong"
        value={content.footer.text}
        onSave={(value) => updateContent('footer.text', value)}
        label="Текст нижнего баннера"
      />
      <span className="footer-arrows footer-arrows-right" aria-hidden="true">«««</span>
    </footer>
  )
}

export default Footer
