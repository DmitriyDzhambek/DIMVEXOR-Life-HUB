import { Link } from 'react-router-dom'
import gameplayImage from '../assets/dimvexor-gameplay.png'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'
import EditableText from './EditableText.jsx'
import { getTelegramChannelUrl } from '../utils/socialLinks.js'

function CommunityPanel() {
  const { content, updateContent } = useBlogEditor()
  const revealRef = useScrollReveal()
  const telegramUrl = getTelegramChannelUrl(content.telegram.url)

  return (
    <section
      ref={revealRef}
      className="home-community home-panel reveal-on-scroll"
      aria-labelledby="community-title"
      style={{ '--community-image': `url("${gameplayImage}")` }}
    >
      <span className="home-community__rocket" aria-hidden="true">🚀</span>
      <div className="home-community__copy">
        <h2 id="community-title">
          <EditableText
            value={content.home.feedbackTitle}
            onSave={(value) => updateContent('home.feedbackTitle', value)}
            label="Заголовок сообщества"
          />
        </h2>
        <EditableText
          as="p"
          value={content.home.feedbackText}
          onSave={(value) => updateContent('home.feedbackText', value)}
          label="Описание сообщества"
          multiline
        />
      </div>
      {telegramUrl ? (
        <a className="home-community__button" href={telegramUrl} target="_blank" rel="noreferrer">
          <span aria-hidden="true">➤</span>
          <EditableText
            value={content.telegram.subscribeLabel}
            onSave={(value) => updateContent('telegram.subscribeLabel', value)}
            label="Текст кнопки сообщества"
          />
          <span aria-hidden="true">→</span>
        </a>
      ) : (
        <Link className="home-community__button" to="/ideas">
          <span aria-hidden="true">✦</span>
          <span>Предложить идею</span>
          <span aria-hidden="true">→</span>
        </Link>
      )}
    </section>
  )
}

export default CommunityPanel
