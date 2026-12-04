import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gameplayImage from '../assets/dimvexor-gameplay.png'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'
import EditableText from './EditableText.jsx'

function SolarMiner() {
  const {
    content,
    updateContent,
    updateContentAndWait,
    media,
    isEditing,
    access,
    addSiteMedia,
    removeSiteMedia,
  } = useBlogEditor()
  const [imageBusy, setImageBusy] = useState(false)
  const [imageError, setImageError] = useState('')
  const imageInput = useRef(null)
  const revealRef = useScrollReveal()
  const heroImage = media[content.home.heroImage]?.url || gameplayImage
  const canEditHero = access.localMode || isEditing
  const heroTitle = content.home.heroTitle || 'Создаём мир.'
  const heroSubtitle = content.home.heroSubtitle || 'Который становится реальностью.'
  const heroText = content.home.heroText || 'Следи за развитием DIMVEXOR LIFE, открывай новые возможности и наблюдай за созданием проекта.'
  const primaryLabel = content.home.heroPrimaryLabel || 'Исследовать проект'
  const secondaryLabel = content.home.heroSecondaryLabel || 'Следить за разработкой'

  async function handleImageChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setImageBusy(true)
    setImageError('')
    let uploadedId = ''
    try {
      uploadedId = await addSiteMedia(file)
      if (!(await updateContentAndWait('home.heroImage', uploadedId))) {
        await removeSiteMedia(uploadedId)
        setImageError('Не удалось сохранить обложку.')
        return
      }
      if (content.home.heroImage) await removeSiteMedia(content.home.heroImage)
    } catch (error) {
      setImageError(
        uploadedId
          ? `Изображение загружено, но его сохранение не подтверждено: ${error.message}`
          : error.message || 'Не удалось загрузить обложку.',
      )
    } finally {
      setImageBusy(false)
    }
  }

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
            <span aria-hidden="true">🚀</span>
            <EditableText
              value={primaryLabel}
              onSave={(value) => updateContent('home.heroPrimaryLabel', value)}
              label="Текст основной кнопки"
            />
            <span aria-hidden="true">→</span>
          </Link>
          <Link className="home-button home-button--dark" to="/roadmap">
            <span aria-hidden="true">🔔</span>
            <EditableText
              value={secondaryLabel}
              onSave={(value) => updateContent('home.heroSecondaryLabel', value)}
              label="Текст второй кнопки"
            />
          </Link>
        </div>
      </div>
      {canEditHero && (
        <div className="home-hero__edit">
          <input
            ref={imageInput}
            className="photo-file-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            onChange={(event) => void handleImageChange(event)}
            aria-label="Загрузить обложку главной страницы"
          />
          <button type="button" disabled={imageBusy} onClick={() => imageInput.current?.click()}>
            {imageBusy ? 'Сохраняем…' : 'Изменить обложку'}
          </button>
          {imageError && <p role="alert">{imageError}</p>}
        </div>
      )}
    </section>
  )
}

export default SolarMiner
