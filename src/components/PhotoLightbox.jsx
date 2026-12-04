import { useEffect } from 'react'
import { createPortal } from 'react-dom'

function PhotoLightbox({ images, index, onClose, onIndexChange }) {
  const image = images[index]

  function showPrevious() {
    onIndexChange((index - 1 + images.length) % images.length)
  }

  function showNext() {
    onIndexChange((index + 1) % images.length)
  }

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft' && images.length > 1) showPrevious()
      if (event.key === 'ArrowRight' && images.length > 1) showNext()
    }

    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [images.length, index, onClose, onIndexChange])

  if (!image) return null

  return createPortal(
    <div
      className="photo-lightbox"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="photo-lightbox__dialog" role="dialog" aria-modal="true" aria-label="Просмотр фотографии">
        <button className="photo-lightbox__close" type="button" onClick={onClose} aria-label="Закрыть просмотр">×</button>
        {images.length > 1 && (
          <button className="photo-lightbox__arrow is-previous" type="button" onClick={showPrevious} aria-label="Предыдущая фотография">
            ‹
          </button>
        )}
        <img src={image.url} alt={image.alt} />
        {images.length > 1 && (
          <button className="photo-lightbox__arrow is-next" type="button" onClick={showNext} aria-label="Следующая фотография">
            ›
          </button>
        )}
        <p className="photo-lightbox__caption">
          <span>{image.alt}</span>
          <span>{index + 1} / {images.length}</span>
        </p>
      </section>
    </div>,
    document.body,
  )
}

export default PhotoLightbox
