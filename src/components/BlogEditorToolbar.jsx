import { useBlogEditor } from '../context/BlogEditorContext.jsx'

function BlogEditorToolbar() {
  const { isEditing, setIsEditing, storageError, mediaError } = useBlogEditor()

  return (
    <div
      className={`blog-editor-toolbar${isEditing ? ' is-editing' : ''}`}
      role="group"
      aria-label="Редактор блога"
    >
      <button
        className="blog-editor-toolbar__toggle"
        type="button"
        aria-pressed={isEditing}
        title="Включает изменение текстов, фотографий и списков блога"
        onClick={() => setIsEditing(!isEditing)}
      >
        {isEditing ? 'Готово' : '✎ Редактировать блог'}
      </button>
      {isEditing && (
        <p className="blog-editor-toolbar__hint">
          Нажми на текст или фото, чтобы изменить. Всё сохраняется в этом браузере.
        </p>
      )}
      {storageError && <p className="blog-editor-toolbar__error" role="alert">{storageError}</p>}
      {mediaError && <p className="blog-editor-toolbar__error" role="alert">{mediaError}</p>}
    </div>
  )
}

export default BlogEditorToolbar
