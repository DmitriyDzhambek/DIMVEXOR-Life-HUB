import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { defaultSiteContent } from '../data/siteContent.js'
import { deleteMedia as deleteMediaRecord, readAllMedia, writeMedia } from '../storage/mediaStore.js'

const storageKey = 'dimvexor-life-blog-content-v1'
const BlogEditorContext = createContext(null)

function mergeDefaults(defaultValue, savedValue) {
  if (Array.isArray(defaultValue)) {
    return Array.isArray(savedValue) ? savedValue : defaultValue
  }

  if (defaultValue && typeof defaultValue === 'object') {
    const saved = savedValue && typeof savedValue === 'object' && !Array.isArray(savedValue)
      ? savedValue
      : {}

    return Object.fromEntries(
      Object.entries(defaultValue).map(([key, value]) => [
        key,
        mergeDefaults(value, saved[key]),
      ]),
    )
  }

  return savedValue === undefined ? defaultValue : savedValue
}

function loadContent() {
  try {
    const saved = localStorage.getItem(storageKey)
    if (!saved) return { content: defaultSiteContent, error: '' }

    const parsed = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Сохранённые данные блога имеют неверный формат.')
    }

    return { content: mergeDefaults(defaultSiteContent, parsed), error: '' }
  } catch (error) {
    console.error('Не удалось загрузить сохранённое содержимое блога.', error)
    return {
      content: defaultSiteContent,
      error: 'Не удалось прочитать сохранённый текст. Проверьте настройки хранения браузера.',
    }
  }
}

function updateAtPath(source, path, value) {
  const [key, ...remaining] = Array.isArray(path) ? path : path.split('.')
  const copy = Array.isArray(source) ? [...source] : { ...source }

  if (remaining.length === 0) {
    copy[key] = value
    return copy
  }

  copy[key] = updateAtPath(source[key], remaining, value)
  return copy
}

function validateImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve()
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`Браузер не смог открыть «${file.name}» как изображение.`))
    }
    image.src = url
  })
}

function createMediaId() {
  const uniquePart = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : Math.random().toString(36).slice(2)

  return `photo-${Date.now()}-${uniquePart}`
}

function BlogEditorProvider({ children }) {
  const [initialState] = useState(loadContent)
  const [content, setContent] = useState(initialState.content)
  const [isEditing, setIsEditing] = useState(false)
  const [storageError, setStorageError] = useState(initialState.error)
  const [mediaError, setMediaError] = useState('')
  const [media, setMedia] = useState({})
  const [mediaReady, setMediaReady] = useState(false)
  const contentRef = useRef(content)
  const mediaRef = useRef(media)

  useEffect(() => {
    let active = true

    readAllMedia()
      .then((records) => {
        if (!active) return

        const restoredMedia = Object.fromEntries(records.map((record) => [
          record.id,
          {
            id: record.id,
            name: record.name,
            url: URL.createObjectURL(record.blob),
          },
        ]))
        mediaRef.current = restoredMedia
        setMedia(restoredMedia)
        setMediaReady(true)
      })
      .catch((error) => {
        if (!active) return
        console.error('Не удалось восстановить фотографии блога.', error)
        setMediaError(error.message || 'Не удалось загрузить фотографии блога.')
        setMediaReady(true)
      })

    return () => {
      active = false
      Object.values(mediaRef.current).forEach((item) => URL.revokeObjectURL(item.url))
    }
  }, [])

  function updateContent(path, value) {
    const nextContent = updateAtPath(contentRef.current, path, value)

    try {
      localStorage.setItem(storageKey, JSON.stringify(nextContent))
    } catch (error) {
      console.error('Не удалось сохранить содержимое блога.', error)
      setStorageError('Не удалось сохранить текст. Освободите место в браузере и попробуйте снова.')
      return false
    }

    contentRef.current = nextContent
    setContent(nextContent)
    setStorageError('')
    return true
  }

  async function addMedia(file) {
    try {
      await validateImage(file)
      const record = {
        id: createMediaId(),
        name: file.name || 'Изображение',
        blob: file,
      }
      await writeMedia(record)

      const nextMedia = {
        ...mediaRef.current,
        [record.id]: {
          id: record.id,
          name: record.name,
          url: URL.createObjectURL(file),
        },
      }
      mediaRef.current = nextMedia
      setMedia(nextMedia)
      setMediaError('')
      return record.id
    } catch (error) {
      console.error('Не удалось сохранить фотографию блога.', error)
      setMediaError(error.message || 'Не удалось сохранить фотографию.')
      throw error
    }
  }

  async function removeMedia(id) {
    try {
      await deleteMediaRecord(id)
      const existing = mediaRef.current[id]
      if (existing) URL.revokeObjectURL(existing.url)

      const nextMedia = { ...mediaRef.current }
      delete nextMedia[id]
      mediaRef.current = nextMedia
      setMedia(nextMedia)
      setMediaError('')
      return true
    } catch (error) {
      console.error('Не удалось удалить фотографию блога.', error)
      setMediaError(error.message || 'Не удалось удалить фотографию.')
      return false
    }
  }

  return (
    <BlogEditorContext.Provider
      value={{
        content,
        updateContent,
        isEditing,
        setIsEditing,
        storageError,
        media,
        mediaReady,
        mediaError,
        setMediaError,
        addMedia,
        removeMedia,
      }}
    >
      {children}
    </BlogEditorContext.Provider>
  )
}

function useBlogEditor() {
  const context = useContext(BlogEditorContext)
  if (!context) throw new Error('useBlogEditor должен использоваться внутри BlogEditorProvider.')
  return context
}

export { BlogEditorProvider, useBlogEditor }
