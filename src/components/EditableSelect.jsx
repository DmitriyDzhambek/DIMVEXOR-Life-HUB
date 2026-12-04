import { useState } from 'react'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function EditableSelect({ value, options, onSave, className = '' }) {
  const { isEditing } = useBlogEditor()
  const [editing, setEditing] = useState(false)

  if (!isEditing || !editing) {
    return (
      <span
        className={`${className}${isEditing ? ' editable-text' : ''}`}
        tabIndex={isEditing ? 0 : undefined}
        onClick={() => isEditing && setEditing(true)}
        onKeyDown={(event) => {
          if (isEditing && (event.key === 'Enter' || event.key === ' ')) setEditing(true)
        }}
        title={isEditing ? 'Нажмите, чтобы изменить статус' : undefined}
      >
        {options.find((option) => option.value === value)?.label || value}
      </span>
    )
  }

  return (
    <select
      autoFocus
      className="inline-edit-input inline-edit-select"
      aria-label="Статус проекта"
      value={value}
      onChange={(event) => {
        onSave(event.target.value)
        setEditing(false)
      }}
      onBlur={() => setEditing(false)}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  )
}

export default EditableSelect
