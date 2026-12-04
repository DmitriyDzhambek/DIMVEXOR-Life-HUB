import { useRef, useState } from 'react'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function EditablePhoto({ id, alt, label = 'фото', onChange, emptyLabel = 'Добавить изображение', className = '' }) {
  const { isEditing, media, mediaReady, addMedia, removeMedia } = useBlogEditor()
  const inputRef = useRef(null)
  const [saving, setSaving] = useState(false)
  const image = id ? media[id] : null

  async function handleSelection(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setSaving(true)
    const newId = await addMedia(file).catch(() => null)
    if (newId) {
      if (onChange(newId) === false) {
        await removeMedia(newId)
      } else if (id) {
        await removeMedia(id)
      }
    }
    setSaving(false)
  }

  async function handleRemove() {
    if (onChange(null) !== false && id) await removeMedia(id)
  }

  return (
    <div className={`editable-photo ${className}`}>
      {image ? (
        <img src={image.url} alt={alt} />
      ) : (
        <div className="editable-photo__empty">
          {id && mediaReady ? 'Фото не найдено' : emptyLabel}
        </div>
      )}

      {isEditing && (
        <div className="editable-photo__actions">
          <input
            ref={inputRef}
            className="photo-file-input"
            type="file"
            onChange={handleSelection}
            aria-label={`Выбрать ${label}`}
          />
          <button type="button" onClick={() => inputRef.current?.click()} disabled={saving}>
            {saving ? 'Сохранение…' : id ? 'Заменить фото' : 'Добавить фото'}
          </button>
          {id && (
            <button type="button" onClick={handleRemove} disabled={saving}>
              Удалить фото
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default EditablePhoto
