import { useRef, useState } from 'react'
import { useBlogEditor } from '../../context/BlogEditorContext.jsx'

/**
 * Управление обложкой и фотографиями главной.
 *
 * Раньше эти кнопки висели на публичной главной странице и попадались
 * читателю. Теперь они собраны здесь — в кабинете владельца, за входом.
 */
function StudioMediaPanel() {
  const {
    content,
    updateContentAndWait,
    media,
    isEditing,
    cloudStatus,
    addSiteMedia,
    removeSiteMedia,
  } = useBlogEditor()
  const heroInput = useRef(null)
  const galleryInput = useRef(null)
  const replaceGallery = useRef(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const canManage = isEditing
  const heroImage = media[content.home.heroImage]
  const photos = content.home.photos || []
  const galleryImages = photos
    .map((id) => ({ id, ...media[id] }))
    .filter((item) => item.url)

  async function replaceCover(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setBusy('cover')
    setError('')
    setNotice('')
    let uploadedId = ''
    try {
      uploadedId = await addSiteMedia(file)
      if (!(await updateContentAndWait('home.heroImage', uploadedId))) {
        await removeSiteMedia(uploadedId)
        setError('Не удалось сохранить обложку.')
        return
      }
      if (content.home.heroImage) await removeSiteMedia(content.home.heroImage)
      setNotice('Обложка обновлена.')
    } catch (uploadError) {
      setError(
        uploadedId
          ? `Изображение загружено, но сохранение не подтверждено: ${uploadError.message}`
          : uploadError.message || 'Не удалось загрузить обложку.',
      )
    } finally {
      setBusy('')
    }
  }

  async function addPhotos(event) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return

    setBusy('gallery')
    setError('')
    setNotice('')
    const added = []
    try {
      for (const file of files) added.push(await addSiteMedia(file))
    } catch (uploadError) {
      await Promise.all(added.map(removeSiteMedia))
      setError(uploadError.message || 'Не удалось загрузить фотографии.')
      setBusy('')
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
          setError('Фото сохранены, но часть старых файлов удалить не удалось.')
        }
      }
      setNotice(replaceGallery.current ? 'Галерея заменена.' : 'Фотографии добавлены.')
    } catch (saveError) {
      setError(`Фото загружены, но сохранение списка не подтверждено: ${saveError.message}`)
    } finally {
      replaceGallery.current = false
      setBusy('')
    }
  }

  async function removePhoto(id) {
    setError('')
    setNotice('')
    try {
      if (await updateContentAndWait('home.photos', photos.filter((photoId) => photoId !== id))) {
        if (!(await removeSiteMedia(id))) setError('Фото убрано из списка, но файл удалить не удалось.')
        else setNotice('Фотография удалена.')
      }
    } catch (saveError) {
      setError(`Не удалось подтвердить удаление: ${saveError.message}`)
    }
  }

  if (!canManage) {
    return (
      <section className="studio-media surface" aria-label="Обложка и фотографии">
        <h2>Обложка и фотографии</h2>
        <p className="studio-media__hint">
          Включите редактирование кнопкой выше — здесь появятся загрузка обложки
          и управление галереей главной страницы.
        </p>
      </section>
    )
  }

  const storageText = cloudStatus === 'saved'
    ? 'Изменения синхронизированы с Supabase.'
    : cloudStatus === 'error'
      ? 'Облачное хранилище недоступно — загрузка не подтверждена.'
      : cloudStatus === 'saving'
        ? 'Сохраняем…'
        : 'Локальный режим: файлы останутся в этом браузере.'

  return (
    <section className="studio-media surface" aria-label="Обложка и фотографии">
      <div className="studio-media__head">
        <h2>Обложка и фотографии</h2>
        <span className={`studio-media__status is-${cloudStatus}`}>{storageText}</span>
      </div>

      <div className="studio-media__block">
        <span className="studio-media__label">Обложка главной</span>
        <div className="studio-media__cover">
          {heroImage?.url
            ? <img src={heroImage.url} alt="Текущая обложка главной страницы" />
            : <span>Обложка по умолчанию</span>}
          <div className="studio-media__cover-actions">
            <input
              ref={heroInput}
              className="photo-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={(event) => void replaceCover(event)}
              aria-label="Загрузить обложку главной страницы"
            />
            <button
              className="ui-button"
              type="button"
              disabled={busy === 'cover'}
              onClick={() => heroInput.current?.click()}
            >
              {busy === 'cover' ? 'Сохраняем…' : 'Заменить обложку'}
            </button>
            {content.home.heroImage && (
              <button
                className="ui-button ui-button--quiet"
                type="button"
                disabled={busy === 'cover'}
                onClick={async () => {
                  const current = content.home.heroImage
                  if (!(await updateContentAndWait('home.heroImage', ''))) return
                  await removeSiteMedia(current)
                  setNotice('Обложка возвращена к изображению по умолчанию.')
                }}
              >
                Сбросить
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="studio-media__block">
        <span className="studio-media__label">Фотографии проекта · {photos.length}</span>
        <div className="studio-media__gallery">
          {galleryImages.length ? galleryImages.map((photo) => (
            <figure key={photo.id}>
              <img src={photo.url} alt={photo.name || 'Фотография проекта'} loading="lazy" />
              <button
                type="button"
                aria-label={`Удалить фотографию ${photo.name || ''}`}
                onClick={() => void removePhoto(photo.id)}
              >
                ×
              </button>
            </figure>
          )) : <p className="studio-media__empty">Фотографий пока нет.</p>}
        </div>
        <div className="studio-media__actions">
          <input
            ref={galleryInput}
            className="photo-file-input"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            onChange={(event) => void addPhotos(event)}
            aria-label="Добавить фотографии проекта"
          />
          <button
            className="ui-button"
            type="button"
            disabled={busy === 'gallery'}
            onClick={() => {
              replaceGallery.current = false
              galleryInput.current?.click()
            }}
          >
            {busy === 'gallery' ? 'Сохраняем…' : 'Добавить фотографии'}
          </button>
          {photos.length > 0 && (
            <button
              className="ui-button ui-button--quiet"
              type="button"
              disabled={busy === 'gallery'}
              onClick={() => {
                replaceGallery.current = true
                galleryInput.current?.click()
              }}
            >
              Заменить всю галерею
            </button>
          )}
        </div>
      </div>

      {notice && <p className="ui-notice ui-notice--ok" role="status">{notice}</p>}
      {error && <p className="ui-notice ui-notice--error" role="alert">{error}</p>}
    </section>
  )
}

export default StudioMediaPanel
