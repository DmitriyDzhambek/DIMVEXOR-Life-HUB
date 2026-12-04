import { useRef, useState } from 'react'
import EditableText from './EditableText.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function SolarMiner() {
  const { content, updateContent, media, mediaReady, isEditing, addMedia, removeMedia } = useBlogEditor()
  const [isDragging, setIsDragging] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const inputRef = useRef(null)
  const pickerMode = useRef('add')
  const photos = content.home.photos

  async function addFiles(fileList, replace = false) {
    const files = Array.from(fileList)
    if (!files.length) return

    setUploadError('')
    const addedIds = []

    try {
      for (const file of files) addedIds.push(await addMedia(file))

      const nextPhotos = replace ? addedIds : [...photos, ...addedIds]
      if (!updateContent(['home', 'photos'], nextPhotos)) {
        await Promise.all(addedIds.map(removeMedia))
        setUploadError('Не удалось сохранить список фотографий.')
        return
      }

      if (replace) await Promise.all(photos.map(removeMedia))
    } catch (error) {
      await Promise.all(addedIds.map(removeMedia))
      setUploadError(error.message || 'Не удалось добавить выбранные фотографии.')
    }
  }

  function handleInputChange(event) {
    void addFiles(event.target.files, pickerMode.current === 'replace')
    pickerMode.current = 'add'
    event.target.value = ''
  }

  function openPicker(mode = 'add') {
    pickerMode.current = mode
    inputRef.current?.click()
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    void addFiles(event.dataTransfer.files)
  }

  async function removePhoto(id) {
    const nextPhotos = photos.filter((photoId) => photoId !== id)
    if (updateContent(['home', 'photos'], nextPhotos)) await removeMedia(id)
  }

  return (
    <section className="miner-panel" id="miner" aria-labelledby="miner-title">
      <h2 className="panel-title" id="miner-title">
        <EditableText
          value={content.home.photoTitle}
          onSave={(value) => updateContent('home.photoTitle', value)}
          label="Заголовок фотогалереи"
        />
      </h2>

      <div
        className={`photo-workspace${isDragging ? ' is-dragging' : ''}${photos.length ? ' has-photos' : ''}`}
        onDragEnter={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false)
        }}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          className="photo-input"
          type="file"
          multiple
          onChange={handleInputChange}
          aria-label="Добавить фото к этапу Solar Miner"
        />

        {photos.length === 0 ? (
          <div className="photo-empty-state">
            <svg className="photo-camera-icon" viewBox="0 0 64 64" aria-hidden="true">
              <path d="M8 19h12l5-7h14l5 7h12a4 4 0 0 1 4 4v27a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V23a4 4 0 0 1 4-4Z" />
              <circle cx="32" cy="35" r="12" />
              <circle cx="32" cy="35" r="6" />
              <path d="M48 27h5" />
            </svg>
            <EditableText
              as="strong"
              value={content.home.photoPrompt}
              onSave={(value) => updateContent('home.photoPrompt', value)}
              label="Подсказка для пустой галереи"
            />
            <EditableText
              as="span"
              value={content.home.photoHint}
              onSave={(value) => updateContent('home.photoHint', value)}
              label="Инструкция загрузки фото"
            />
            <button
              className="photo-add-button"
              type="button"
              onClick={() => {
                if (!isEditing) openPicker()
              }}
            >
              <EditableText
                as="span"
                value={content.home.photoButton}
                onSave={(value) => updateContent('home.photoButton', value)}
                label="Текст кнопки выбора фото"
              />
            </button>
            <EditableText
              as="small"
              value={content.home.photoStorageNote}
              onSave={(value) => updateContent('home.photoStorageNote', value)}
              label="Примечание о хранении фотографий"
            />
          </div>
        ) : (
          <div className="photo-gallery">
            {!mediaReady && <p>Загрузка сохранённых фотографий…</p>}
            {photos.map((id) => {
              const photo = media[id]

              return (
                <figure className="photo-card" key={id}>
                  {photo ? (
                    <img src={photo.url} alt={photo.name} />
                  ) : (
                    <div className="editable-photo__empty">
                      {mediaReady ? 'Фото не найдено' : 'Загрузка фото…'}
                    </div>
                  )}
                  <figcaption title={photo?.name}>{photo?.name || 'Фото проекта'}</figcaption>
                  <button
                    type="button"
                    className="photo-remove-button"
                    onClick={() => void removePhoto(id)}
                    aria-label={`Удалить фото ${photo?.name || 'проекта'}`}
                  >
                    ×
                  </button>
                </figure>
              )
            })}
            <div className="photo-gallery-actions">
              <button className="photo-add-button photo-add-more" type="button" onClick={() => openPicker()}>
                + Добавить фото
              </button>
              <button className="photo-add-button photo-replace-all" type="button" onClick={() => openPicker('replace')}>
                Заменить все фото
              </button>
            </div>
          </div>
        )}

        {uploadError && <p className="upload-error" role="alert">{uploadError}</p>}
      </div>

      <div className="miner-caption">
        <span className="caption-gear" aria-hidden="true">⚙</span>
        <EditableText
          as="p"
          value={content.home.minerCaption}
          onSave={(value) => updateContent('home.minerCaption', value)}
          label="Подпись о цикле работы"
          multiline
        />
      </div>
    </section>
  )
}

export default SolarMiner
