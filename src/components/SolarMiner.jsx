import { Link } from 'react-router-dom'
import gameplayImage from '../assets/dimvexor-gameplay.png'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'
import EditableText from './EditableText.jsx'

/**
 * Главный блок проекта.
 * Обложку здесь не меняют: посетитель только читает.
 * Замена обложки — в кабинете владельца (/studio), вместе с остальным управлением.
 */
function SolarMiner() {
  const { content, updateContent, media } = useBlogEditor()
  const revealRef = useScrollReveal()
  const heroImage = media[content.home.heroImage]?.url || gameplayImage

  const heroTitle = content.home.heroTitle || 'Создаём мир.'
  const heroSubtitle = content.home.heroSubtitle || 'Который становится реальностью.'
  const heroText = content.home.heroText || 'Следи за развитием DIMVEXOR LIFE, открывай новые возможности и наблюдай за созданием проекта.'
  const primaryLabel = content.home.heroPrimaryLabel || 'Исследовать проект'

  return (
    <section ref={revealRef} className="home-hero reveal-on-scroll" aria-labelledby="home-hero-title">
      <img
        className="home-hero__image"
        src={heroImage}
        alt="Оригинальный игровой мир DIMVEXOR LIFE в Minecraft"
        fetchPriority="high"
        decoding="async"
      />
      <div className="home-hero__shade" />
      <div className="home-hero__content">
        <span className="home-hero__eyebrow">DIMVEXOR LIFE • SOLAR FARMER</span>
        <h1 id="home-hero-title">
          <EditableText
            as="span"
            value={heroTitle}
            onSave={(value) => updateContent('home.heroTitle', value)}
            label="Главный заголовок"
          />
          <EditableText
            as="span"
            className="home-hero__highlight"
            value={heroSubtitle}
            onSave={(value) => updateContent('home.heroSubtitle', value)}
            label="Вторая строка главного заголовка"
          />
        </h1>
        <EditableText
          as="p"
          className="home-hero__description"
          value={heroText}
          onSave={(value) => updateContent('home.heroText', value)}
          label="Описание главного блока"
          multiline
        />
        <div className="home-hero__actions">
          <Link className="home-button home-button--primary" to="/development">
            <EditableText
              value={primaryLabel}
              onSave={(value) => updateContent('home.heroPrimaryLabel', value)}
              label="Текст основной кнопки"
            />
            <span aria-hidden="true">→</span>
          </Link>
          <Link className="home-button home-button--quiet" to="/ideas">
            Предложить идею
          </Link>
        </div>
      </div>
    </section>
  )
}

export default SolarMiner
