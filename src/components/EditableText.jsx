import { useEffect, useState } from 'react'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function EditableText({
  value = '',
  onSave,
  as: Element = 'span',
  multiline = false,
  className = '',
  label,
  placeholder = 'Нажмите, чтобы добавить текст',
}) {
  const { isEditing } = useBlogEditor()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  useEffect(() => {
    if (!editing) setDraft(value)
  }, [editing, value])

  function openEditor(event) {
    if (!isEditing) return
    event.preventDefault()
    event.stopPropagation()
    setDraft(value)
    setEditing(true)
  }

  function handleDisplayKeyDown(event) {
    if (isEditing && (event.key === 'Enter' || event.key === ' ')) openEditor(event)
  }

  function save() {
    if (draft !== value && onSave(draft) === false) return
    setEditing(false)
  }

  function handleKeyDown(event) {
    event.stopPropagation()
    if (event.key === 'Escape') {
      setDraft(value)
      setEditing(false)
    }
    if (event.key === 'Enter' && !multiline) event.currentTarget.blur()
  }

  if (!editing) {
    return (
      <Element
        className={`${className}${isEditing ? ' editable-text' : ''}`}
        tabIndex={isEditing ? 0 : undefined}
        aria-label={isEditing ? `${label || value || placeholder}. Нажмите Enter, чтобы изменить.` : undefined}
        onClick={openEditor}
        onKeyDown={handleDisplayKeyDown}
        title={isEditing ? `Нажмите, чтобы изменить: ${label || value}` : undefined}
      >
        {value || (isEditing ? placeholder : '')}
      </Element>
    )
  }

  const Input = multiline ? 'textarea' : 'input'

  return (
    <Input
      autoFocus
      className={`inline-edit-input${multiline ? ' is-multiline' : ''} ${className}`}
      aria-label={label || 'Редактировать текст'}
      value={draft}
      placeholder={placeholder}
      rows={multiline ? 3 : undefined}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={save}
      onKeyDown={handleKeyDown}
      onClick={(event) => event.stopPropagation()}
    />
  )
}

export default EditableText
