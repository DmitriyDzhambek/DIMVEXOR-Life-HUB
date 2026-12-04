import { useState } from 'react'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function EditableNumber({ value, onSave, min = 0, max = 100, className = '', label = 'Изменить значение' }) {
  const { isEditing } = useBlogEditor()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value == null ? '' : String(value))

  function save() {
    const parsed = Number(draft)
    if (!draft.trim() || !Number.isFinite(parsed)) return
    if (onSave(Math.min(max, Math.max(min, parsed))) === false) return
    setEditing(false)
  }

  if (!isEditing || !editing) {
    return (
      <span
        className={`${className}${isEditing ? ' editable-text' : ''}`}
        tabIndex={isEditing ? 0 : undefined}
        onKeyDown={(event) => {
          if (isEditing && (event.key === 'Enter' || event.key === ' ')) {
            setDraft(value == null ? '' : String(value))
            setEditing(true)
          }
        }}
        onClick={() => {
          if (!isEditing) return
          setDraft(value == null ? '' : String(value))
          setEditing(true)
        }}
        title={isEditing ? 'Нажмите, чтобы изменить число' : undefined}
      >
        {value ?? '—'}
      </span>
    )
  }

  return (
    <input
      autoFocus
      className="inline-edit-input inline-edit-number"
      type="number"
      aria-label={label}
      min={min}
      max={max}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={save}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Enter') event.currentTarget.blur()
        if (event.key === 'Escape') {
          setDraft(value == null ? '' : String(value))
          setEditing(false)
        }
      }}
    />
  )
}

export default EditableNumber
