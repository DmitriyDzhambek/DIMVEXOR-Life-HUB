import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gameplayImage from '../assets/dimvexor-gameplay.png'
import PhotoLightbox from './PhotoLightbox.jsx'
import EditableText from './EditableText.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'

function VisualHistoryPanel() {
  const {
    content,
    updateContent,
    updateContentAndWait,
    media,
    access,
    isEditing,
    cloudStatus,
    addSiteMedia,
    removeSiteMedia,
  } = useBlogEditor()
  const inputRef = useRef(null)
  const replaceGallery = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const photos = content.home.photos
  const canManage = access.localMode || isEditing
  const revealRef = useScrollReveal()
  const galleryImages = photos
    .map((id) => ({ id, url: media[id]?.url, alt: media[id]?.name || 'Фото DIMVEXOR LIFE' }))
    .filter((image) => image.url)
  const storageText = access.localMode
    ? 'Фото доступны только в этом браузере.'
    : cloudStatus === 'saved'
      ? 'Фото синхронизируются с Supabase.'
      : cloudStatus === 'error'
        ? 'Облачное хранилище недоступно — загрузка не подтверждена.'
        : 'Загрузка облачного хранилища…'

  async function handleUpload(event) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return
    if (!canManage) {
      setError('Войдите как администратор и включите редактирование.')
      return
    }

    setBusy(true)
    setError('')
    const added = []
    try {
      for (const file of files) added.push(await addSiteMedia(file))
    } catch (uploadError) {
      await Promise.all(added.map(removeSiteMedia))
      setError(uploadError.message || 'Не удалось загрузить фотографии.')
      setBusy(false)
      return
    }

    const nextPhotos = replaceGallery.current ? added : [...photos, ...added]
    try {
      if (!(await updateContentAndWait('home.photos', nextPhotos))) {
        await Promise.all(added.map(removeSiteMedia))
        setError('Не удалось сохранить список фотографий.')
        return
      }

      if (replaceGallery.current) {
        const removed = await Promise.all(photos.map(removeSiteMedia))
        if (removed.some((result) => !result)) {
          setError('Фото сохранены, но некоторые старые файлы не удалось удалить.')
        }
      }
    } catch (saveError) {
      setError(`Фото загружены, но сохранение списка не подтверждено: ${saveError.message}`)
    } finally {
      replaceGallery.current = false
      setBusy(false)
    }
  }

  async function removePhoto(id) {
    setError('')
    setLightboxIndex(null)
    try {
      if (await updateContentAndWait('home.photos', photos.filter((photoId) => photoId !== id))) {
        if (!(await removeSiteMedia(id))) setError('Фото убрано из списка, но файл не удалось удалить.')
      }
    } catch (saveError) {
      setError(`Не удалось подтвердить удаление фотографии: ${saveError.message}`)
    }
  }

  return (
    <section ref={revealRef} className="home-history home-panel reveal-on-scroll" aria-labelledby="history-title">
      <header className="home-panel__heading">
        <h2 id="history-title">
          <span className="home-panel__icon home-panel__icon--cube" aria-hidden="true">◆</span>
          <EditableText
            value={content.home.photoTitle}
            onSave={(value) => updateContent('home.photoTitle', value)}
            label="Заголовок фотогалереи"
          />
        </h2>
        <Link className="home-text-link" to="/development/solar-miner">
          {photos.length > 4 ? `Все фото (+${photos.length - 4})` : 'Все фото'} <span aria-hidden="true">→</span>
        </Link>
      </header>

      <div className={`home-history__grid${photos.length ? '' : ' is-empty'}`}>
        {photos.length ? photos.slice(0, 4).map((id) => {
          const photo = media[id]
          const lightboxImageIndex = galleryImages.findIndex((image) => image.id === id)
          return (
            <figure className="home-history__photo" key={id}>
              {photo
                ? (
                  <button
                    className="home-history__open"
                    type="button"
                    aria-label={`Увеличить фотографию ${photo.name || 'проекта'}`}
                    onClick={() => setLightboxIndex(lightboxImageIndex)}
                  >
                    <img src={photo.url} alt={photo.name || 'Фото DIMVEXOR LIFE'} loading="lazy" decoding="async" />
                  </button>
                )
                : <div className="home-history__missing">Фото загружается…</div>}
              {photos.length > 4 && id === photos[0] && (
                <span className="home-history__more">+{photos.length - 4}</span>
              )}
              {canManage && (
                <button className="home-history__remove" type="button" aria-label="Удалить фотографию" onClick={() => void removePhoto(id)}>×</button>
              )}
            </figure>
          )
        }) : (
          <figure className="home-history__photo home-history__photo--feature">
            <img src={gameplayImage} alt="Оригинальный игровой мир DIMVEXOR LIFE в Minecraft" loading="lazy" decoding="async" />
            <figcaption>Ваши фотографии проекта появятся здесь</figcaption>
          </figure>
        )}
      </div>

      {canManage && (
        <>
          <input
            ref={inputRef}
            id="photo-upload"
            className="photo-file-input"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            onChange={(event) => void handleUpload(event)}
            aria-label="Загрузить фотографии проекта"
          />
          <div className="home-history__actions">
            <button type="button" disabled={busy} onClick={() => {
              replaceGallery.current = false
              inputRef.current?.click()
            }}>
              {busy ? 'Сохраняем…' : '+ Добавить фото'}
            </button>
            {photos.length > 0 && (
              <button type="button" disabled={busy} onClick={() => {
                replaceGallery.current = true
                inputRef.current?.click()
              }}>
                Заменить галерею
              </button>
            )}
          </div>
        </>
      )}
      <p className={`home-history__storage is-${cloudStatus}`}>{storageText}</p>
      {error && <p className="home-inline-error" role="alert">{error}</p>}
      {lightboxIndex !== null && galleryImages.length > 0 && (
        <PhotoLightbox
          images={galleryImages}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      )}
    </section>
  )
}

function CurrentProjectPanel({ tasks = [], directions = [] }) {
  const { content, media, isEditing } = useBlogEditor()
  const project = content.projects[0]
  const projectImage = media[project?.cover]?.url || gameplayImage
  const progressValues = tasks.map((task) => task.progress).filter(Number.isFinite)
  const progress = progressValues.length
    ? Math.round(progressValues.reduce((total, value) => total + value, 0) / progressValues.length)
    : null
  const activeTasks = tasks.filter((task) => task.status === 'in_progress' || task.status === 'review')
  const developingDevices = directions.flatMap((direction) => (direction.devices || [])
    .filter((device) => device.status === 'in_progress')
    .map((device) => ({ ...device, direction })))
  const stages = activeTasks.length ? activeTasks : developingDevices
  const currentItem = stages[0]
  const revealRef = useScrollReveal()

  return (
    <section ref={revealRef} className="home-current home-panel reveal-on-scroll" aria-labelledby="current-title">
      <header className="home-panel__heading home-panel__heading--dark">
        <h2 id="current-title"><span aria-hidden="true">ϟ</span> Сейчас создаём</h2>
        {project && <Link to={`/development/${project.id}`}>Подробнее <span aria-hidden="true">→</span></Link>}
      </header>
      <div className="home-current__main">
        <img src={projectImage} alt={project?.title || 'DIMVEXOR LIFE'} loading="lazy" decoding="async" />
        <div className="home-current__copy">
          <h3>{currentItem?.title || project?.title || 'SOLAR FARMER'}</h3>
          <p>{currentItem?.description || currentItem?.summary || currentItem?.direction?.title || 'Данные о текущем этапе пока не добавлены.'}</p>
          <div className="home-current__progress">
            {progress !== null && (
              <div className="home-progress-track" role="progressbar" aria-label="Прогресс проекта" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}>
                <span style={{ width: `${progress}%` }} />
              </div>
            )}
            <strong aria-label={progress === null ? 'Прогресс проекта не указан' : `Прогресс проекта ${progress}%`}>
              {progress === null ? '—' : `${progress}%`}
            </strong>
          </div>
        </div>
      </div>
      <ol className="home-current__stages">
        {stages.length ? stages.slice(0, 5).map((stage, index) => (
          <li className={`is-${stage.status === 'in_progress' ? 'in-progress' : stage.status}`} key={`${stage.id || stage.title}-${index}`}>
            <span aria-hidden="true">{stage.status === 'completed' ? '✓' : stage.status === 'in_progress' || stage.status === 'review' ? '●' : '○'}</span>
            <span>{stage.title}</span>
          </li>
        )) : <li className="home-current__stages-empty">Этапы пока не добавлены.</li>}
      </ol>
      {isEditing && (
        <Link className="home-current__edit-link" to="/roadmap">Редактировать задачи</Link>
      )}
    </section>
  )
}

export function LatestPanel({ posts = [], loading = false, error = '' }) {
  const { content, updateContent, media } = useBlogEditor()
  const revealRef = useScrollReveal()
  const latestPost = posts
    .filter((post) => post.status === 'published')
    .sort((first, second) => (second.publishedAt || second.createdAt || '').localeCompare(first.publishedAt || first.createdAt || ''))[0] || null

  const title = content.home.updatesTitle || 'Что нового?'
  const postBlocks = latestPost?.blocks || []
  const updateImage = postBlocks.find((block) => block.type === 'image')
  const imageUrl = updateImage?.imageUrl || media[updateImage?.mediaId]?.url || ''
  const summary = postBlocks.find((block) => block.text?.trim())?.text?.trim()
  const date = latestPost?.publishedAt || latestPost?.createdAt
  const formattedDate = date && !Number.isNaN(new Date(date).getTime())
    ? new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(new Date(date))
    : ''

  return (
    <section ref={revealRef} className="home-latest home-panel reveal-on-scroll" id="updates" aria-labelledby="latest-title">
      <header className="home-panel__heading">
        <h2 id="latest-title">
          <span className="home-panel__icon home-panel__icon--gold" aria-hidden="true">✦</span>
          <EditableText
            value={title}
            onSave={(value) => updateContent('home.updatesTitle', value)}
            label="Заголовок обновлений"
          />
        </h2>
        <Link to="/roadmap#publications">Все обновления <span aria-hidden="true">→</span></Link>
      </header>
      {latestPost ? (
        <Link className="home-latest__post" to="/roadmap#publications">
          {imageUrl
            ? <img src={imageUrl} alt="" loading="lazy" decoding="async" />
            : <span className="home-latest__placeholder" aria-hidden="true">◷</span>}
          <span className="home-latest__post-copy">
            <strong>{latestPost.title}</strong>
            <small>{summary || 'Откройте публикацию, чтобы узнать подробности.'}</small>
            {formattedDate && <time dateTime={date}>{formattedDate}</time>}
          </span>
        </Link>
      ) : (
        <p className="home-latest__empty" role={error ? 'alert' : 'status'}>
          {loading ? 'Загружаем обновления…' : error ? `Журнал обновлений недоступен: ${error}` : 'Опубликованные обновления появятся здесь.'}
        </p>
      )}
    </section>
  )
}

export function HomeStats({ implementations = [], implementationsError = '' }) {
  const { content } = useBlogEditor()
  const revealRef = useScrollReveal()
  const directions = content.directions || []
  const deviceCount = directions.reduce((total, direction) => total + (direction.devices?.length || 0), 0)
  const completedCount = directions.reduce((total, direction) => (
    total + (direction.devices || []).filter((device) => device.status === 'completed').length
  ), 0)
  const publishedImplementationCount = implementations.filter((record) => record.visibility === 'published').length
  const stats = [
    { icon: '☀', value: directions.length, label: 'Направлений' },
    { icon: '⚙', value: publishedImplementationCount, label: 'Опубликованных результатов' },
    { icon: '✓', value: completedCount, label: 'Устройств реализовано' },
  ]

  return (
    <section ref={revealRef} className="home-stats reveal-on-scroll" aria-label="Краткая статистика проекта">
      {stats.map((stat) => (
        <article className="home-stats__item" key={stat.label}>
          <span aria-hidden="true">{stat.icon}</span>
          <strong>{stat.value}</strong>
          <small>{stat.label}</small>
        </article>
      ))}
      {implementationsError && (
        <p className="home-stats__error" role="alert">Не удалось загрузить журнал реализаций: {implementationsError}</p>
      )}
      <span className="home-stats__catalog-count">{deviceCount} устройств описано в каталоге</span>
    </section>
  )
}

function ProjectCards({ tasks = [], directions = [] }) {
  return (
    <>
      <VisualHistoryPanel />
      <CurrentProjectPanel tasks={tasks} directions={directions} />
    </>
  )
}

export default ProjectCards
