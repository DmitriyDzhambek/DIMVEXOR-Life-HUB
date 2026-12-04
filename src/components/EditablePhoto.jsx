import { useRef, useState } from 'react'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function EditablePhoto({ id, alt, label = 'фото', onChange, emptyLabel = 'Добавить изображение', className = '' }) {
  const { isEditing, media, mediaReady, addSiteMedia, removeSiteMedia } = useBlogEditor()
  const inputRef = useRef(null)
  const [saving, setSaving] = useState(false)
  const image = id ? media[id] : null

  async function handleSelection(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setSaving(true)
    const newId = await addSiteMedia(file).catch(() => null)
    if (newId) {
      if (onChange(newId) === false) {
        await removeSiteMedia(newId)
      } else if (id) {
        await removeSiteMedia(id)
      }
    }
    setSaving(false)
  }

  async function handleRemove() {
    if (onChange(null) !== false && id) await removeSiteMedia(id)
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
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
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
