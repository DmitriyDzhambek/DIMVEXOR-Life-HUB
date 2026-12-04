function getImageSource(image, media) {
  return image?.imageUrl || (image?.mediaId ? media[image.mediaId]?.url : '')
}

function ImplementationGallery({ images, media, title }) {
  const availableImages = images
    .map((image, index) => ({ ...image, source: getImageSource(image, media), index }))
    .filter((image) => image.source)

  if (!availableImages.length) return null

  return (
    <div className="implementation-gallery" aria-label={`Фотографии: ${title}`}>
      {availableImages.map((image) => (
        <a
          className="implementation-gallery__item"
          href={image.source}
          target="_blank"
          rel="noreferrer"
          key={image.imagePath || image.mediaId || `${image.source}-${image.index}`}
          aria-label={`Открыть изображение ${image.alt || image.index + 1}`}
        >
          <img src={image.source} alt={image.alt || `${title} — фото ${image.index + 1}`} loading="lazy" />
        </a>
      ))}
    </div>
  )
}

export { getImageSource }
export default ImplementationGallery
