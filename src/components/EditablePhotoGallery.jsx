import { useRef, useState } from 'react'
import EditableText from './EditableText.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function EditablePhotoGallery({
  ids,
  onChange,
  label = 'Фотографии проекта',
  emptyText = 'Фотографии появятся здесь.',
  onEmptyTextChange,
}) {
  const { isEditing, media, mediaReady, addMedia, removeMedia } = useBlogEditor()
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleFiles(event) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return

    setBusy(true)
    setError('')
    const added = []

    try {
      for (const file of files) added.push(await addMedia(file))
      const saved = onChange([...ids, ...added])
      if (saved === false) {
        await Promise.all(added.map(removeMedia))
        setError('Не удалось сохранить список фотографий.')
      }
    } catch (uploadError) {
      await Promise.all(added.map(removeMedia))
      setError(uploadError.message || 'Не удалось добавить фотографию.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove(id) {
    const nextIds = ids.filter((item) => item !== id)
    if (onChange(nextIds) !== false) await removeMedia(id)
  }

  return (
    <div className="editable-photo-gallery">
      {ids.length > 0 ? (
        <div className="project-gallery">
          {ids.map((id) => {
            const image = media[id]

            return (
              <figure className="editable-photo-gallery__item" key={id}>
                {image ? (
                  <img src={image.url} alt={image.name || label} />
                ) : (
                  <div className="editable-photo__empty">
                    {mediaReady ? 'Фото не найдено' : 'Загрузка фото…'}
                  </div>
                )}
                {isEditing && (
                  <button type="button" onClick={() => handleRemove(id)}>
                    Удалить
                  </button>
                )}
              </figure>
            )
          })}
        </div>
      ) : (
        onEmptyTextChange ? (
          <EditableText
            as="p"
            className="project-media-empty"
            value={emptyText}
            onSave={onEmptyTextChange}
            label="Описание пустой галереи"
          />
        ) : (
          <p className="project-media-empty">{emptyText}</p>
        )
      )}

      {isEditing && (
        <div className="editable-photo-gallery__controls">
          <input
            ref={inputRef}
            className="photo-file-input"
            type="file"
            multiple
            onChange={handleFiles}
            aria-label={`Выбрать ${label.toLowerCase()}`}
          />
          <button type="button" onClick={() => inputRef.current?.click()} disabled={busy}>
            {busy ? 'Сохранение…' : 'Добавить фотографии'}
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </div>
  )
}

export default EditablePhotoGallery
