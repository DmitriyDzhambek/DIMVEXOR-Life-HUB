import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { defaultSiteContent } from '../data/siteContent.js'
import useImplementationAccess from '../hooks/useImplementationAccess.js'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import {
  deleteSiteMedia,
  getSiteMediaUrl,
  getSiteMediaDetails,
  loadSiteContent,
  saveSiteContent,
  uploadSiteMedia,
} from '../services/siteContentRepository.js'
import { deleteMedia as deleteMediaRecord, readAllMedia, writeMedia } from '../storage/mediaStore.js'

const storageKey = 'dimvexor-life-blog-content-v1'
const pendingCloudKey = 'dimvexor-life-cloud-content-pending-v1'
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

function validateLocalVideo(file) {
  const supportedTypes = new Set(['video/mp4', 'video/webm', 'video/quicktime'])
  if (!supportedTypes.has(file.type)) {
    return Promise.reject(new Error('Поддерживаются видео MP4, WEBM и MOV.'))
  }
  if (file.size > 50 * 1024 * 1024) {
    return Promise.reject(new Error('Размер видео не должен превышать 50 МБ.'))
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url)
      resolve()
    }
    video.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`Браузер не смог открыть «${file.name}» как видео.`))
    }
    video.src = url
  })
}

function createMediaId() {
  const uniquePart = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : Math.random().toString(36).slice(2)

  return `photo-${Date.now()}-${uniquePart}`
}

function collectStrings(value, result = new Set()) {
  if (typeof value === 'string') {
    result.add(value)
  } else if (Array.isArray(value)) {
    value.forEach((item) => collectStrings(item, result))
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => collectStrings(item, result))
  }
  return result
}

function replaceMediaReferences(value, references) {
  if (typeof value === 'string') return references.get(value) || value
  if (Array.isArray(value)) return value.map((item) => replaceMediaReferences(item, references))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [
      key,
      replaceMediaReferences(item, references),
    ]))
  }
  return value
}

function remoteMediaRecord(id, name = '') {
  const isVideo = id.startsWith('video/')
  const path = id.slice(isVideo ? 'video/'.length : 'image/'.length)
  return {
    id,
    name: name || path.split('/').pop() || 'Медиафайл',
    url: getSiteMediaUrl(id),
    path,
    bucket: isVideo ? 'site-videos' : 'site-images',
    mediaType: isVideo ? 'video' : 'image',
  }
}

function BlogEditorProvider({ children }) {
  const access = useImplementationAccess()
  const [initialState] = useState(loadContent)
  const [content, setContent] = useState(initialState.content)
  const [isEditingState, setIsEditingState] = useState(false)
  const [storageError, setStorageError] = useState(initialState.error)
  const [mediaError, setMediaError] = useState('')
  const [media, setMedia] = useState({})
  const [mediaReady, setMediaReady] = useState(false)
  const [cloudReady, setCloudReady] = useState(!isSupabaseConfigured)
  const [cloudHasContent, setCloudHasContent] = useState(false)
  const [cloudVersion, setCloudVersion] = useState(0)
  const [cloudStatus, setCloudStatus] = useState(isSupabaseConfigured ? 'loading' : 'local')
  const [cloudError, setCloudError] = useState('')
  const [hasPendingCloudContent, setHasPendingCloudContent] = useState(
    Boolean(localStorage.getItem(pendingCloudKey)),
  )
  const contentRef = useRef(content)
  const mediaRef = useRef(media)
  const cloudVersionRef = useRef(0)
  const cloudSaveRef = useRef(Promise.resolve())

  const isEditing = access.localMode ? isEditingState : access.isAdmin && isEditingState
  const canEdit = access.localMode
    || (access.isAdmin && cloudReady && cloudHasContent)

  function setIsEditing(nextValue) {
    const next = typeof nextValue === 'function' ? nextValue(isEditingState) : nextValue
    if (next && !canEdit) return false
    setIsEditingState(Boolean(next))
    return true
  }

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
            mediaType: record.blob.type.startsWith('video/') ? 'video' : 'image',
          },
        ]))
        const nextMedia = { ...mediaRef.current, ...restoredMedia }
        mediaRef.current = nextMedia
        setMedia(nextMedia)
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
      Object.values(mediaRef.current)
        .filter((item) => item.url.startsWith('blob:'))
        .forEach((item) => URL.revokeObjectURL(item.url))
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined

    let active = true
    setCloudStatus('loading')
    loadSiteContent()
      .then((record) => {
        if (!active) return
        if (!record) {
          setCloudHasContent(false)
          setCloudVersion(0)
          cloudVersionRef.current = 0
          setCloudStatus('not-initialized')
          return
        }

        const nextContent = mergeDefaults(defaultSiteContent, record.content)
        const ids = [...collectStrings(nextContent)]
          .filter((value) => value.startsWith('image/') || value.startsWith('video/'))
        const remoteMedia = Object.fromEntries(ids.map((id) => [id, remoteMediaRecord(id)]))
        const nextMedia = { ...mediaRef.current, ...remoteMedia }
        contentRef.current = nextContent
        mediaRef.current = nextMedia
        setContent(nextContent)
        setMedia(nextMedia)
        cloudVersionRef.current = record.version
        setCloudVersion(record.version)
        setCloudHasContent(true)
        setCloudStatus('saved')
      })
      .catch((error) => {
        if (!active) return
        setCloudError(error.message || 'Не удалось загрузить содержимое из Supabase.')
        setCloudStatus('error')
      })
      .finally(() => {
        if (active) setCloudReady(true)
      })

    return () => {
      active = false
    }
  }, [])

  function updateContent(path, value) {
    if (!canEdit) return false
    const nextContent = updateAtPath(contentRef.current, path, value)

    try {
      localStorage.setItem(storageKey, JSON.stringify(nextContent))
    } catch (error) {
      console.error('Не удалось сохранить содержимое блога.', error)
      if (access.localMode) {
        setStorageError('Не удалось сохранить текст. Освободите место в браузере и попробуйте снова.')
        return false
      }
      setStorageError('Локальная копия недоступна; сохранение выполняется непосредственно в Supabase.')
    }

    contentRef.current = nextContent
    setContent(nextContent)
    if (access.localMode) setStorageError('')
    if (isSupabaseConfigured) {
      const snapshot = JSON.stringify(nextContent)
      setCloudError('')
      try {
        localStorage.setItem(pendingCloudKey, snapshot)
        setHasPendingCloudContent(true)
      } catch (error) {
        setCloudError(`Локальная копия несохранённых изменений не поместилась в хранилище браузера: ${error.message}`)
      }

      setCloudStatus('saving')
      const save = cloudSaveRef.current
        .catch(() => {})
        .then(async () => {
          const version = await saveSiteContent(nextContent, cloudVersionRef.current)
          cloudVersionRef.current = version
          setCloudVersion(version)
          setCloudHasContent(true)
          if (JSON.stringify(contentRef.current) === snapshot) {
            localStorage.removeItem(pendingCloudKey)
            setHasPendingCloudContent(false)
            setCloudStatus('saved')
          }
        })
      cloudSaveRef.current = save
      save.catch((error) => {
        setCloudStatus('error')
        setCloudError(error.message || 'Не удалось сохранить содержимое в Supabase.')
      })
    }
    return true
  }

  async function updateContentAndWait(path, value) {
    if (!updateContent(path, value)) return false
    if (access.localMode) return true

    await cloudSaveRef.current
    return true
  }

  async function addMedia(file) {
    try {
      if (getSiteMediaDetails(file).mediaType !== 'image') {
        throw new Error('В эту галерею можно добавлять только изображения.')
      }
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

  async function addSiteMedia(file) {
    try {
      if (access.localMode && file.type.startsWith('video/')) {
        await validateLocalVideo(file)
        const record = {
          id: createMediaId(),
          name: file.name || 'Видео',
          blob: file,
        }
        await writeMedia(record)
        const nextMedia = {
          ...mediaRef.current,
          [record.id]: {
            id: record.id,
            name: record.name,
            url: URL.createObjectURL(file),
            mediaType: 'video',
          },
        }
        mediaRef.current = nextMedia
        setMedia(nextMedia)
        setMediaError('')
        return record.id
      }
      if (access.localMode) return await addMedia(file)
      if (!canEdit || !access.session?.user?.id) {
        throw new Error('Войдите как администратор для загрузки файла в облако.')
      }

      const { mediaType } = getSiteMediaDetails(file)
      if (mediaType === 'image') await validateImage(file)
      else await validateLocalVideo(file)
      const record = await uploadSiteMedia(file, access.session.user.id)
      const nextMedia = { ...mediaRef.current, [record.id]: record }
      mediaRef.current = nextMedia
      setMedia(nextMedia)
      setMediaError('')
      return record.id
    } catch (error) {
      setMediaError(error.message || 'Не удалось сохранить медиафайл.')
      throw error
    }
  }

  async function removeSiteMedia(id) {
    if (access.localMode) return removeMedia(id)
    const record = mediaRef.current[id]
    if (!record) return true

    try {
      await cloudSaveRef.current
      await deleteSiteMedia(record)
      if (record.url.startsWith('blob:')) URL.revokeObjectURL(record.url)
      const nextMedia = { ...mediaRef.current }
      delete nextMedia[id]
      mediaRef.current = nextMedia
      setMedia(nextMedia)
      setMediaError('')
      return true
    } catch (error) {
      setMediaError(error.message || 'Не удалось удалить медиафайл из Supabase.')
      return false
    }
  }

  async function importBrowserContent() {
    if (!access.isAdmin || !cloudReady || cloudHasContent) return false
    setCloudStatus('saving')
    setCloudError('')
    const uploads = []

    try {
      const localState = loadContent()
      if (localState.error) throw new Error(localState.error)
      const imported = localState.content
      const referencedStrings = collectStrings(imported)
      const localMediaIds = new Set([...referencedStrings].filter((value) => /^photo-\d+-/.test(value)))
      const mediaRecords = localMediaIds.size ? await readAllMedia() : []
      const recordsById = new Map(mediaRecords.map((record) => [record.id, record]))
      const missingMedia = [...localMediaIds].filter((id) => !recordsById.has(id))
      if (missingMedia.length) {
        throw new Error(`Не найдены локальные файлы для переноса: ${missingMedia.length}. Данные сайта не изменены.`)
      }

      const references = new Map()
      for (const record of mediaRecords) {
        if (!localMediaIds.has(record.id)) continue
        const uploaded = await uploadSiteMedia(record.blob, access.session.user.id)
        uploads.push(uploaded)
        references.set(record.id, uploaded.id)
      }

      const migratedContent = replaceMediaReferences(imported, references)
      const version = await saveSiteContent(migratedContent, 0)
      const nextMedia = {
        ...mediaRef.current,
        ...Object.fromEntries(uploads.map((record) => [record.id, record])),
      }
      contentRef.current = migratedContent
      mediaRef.current = nextMedia
      cloudVersionRef.current = version
      setContent(migratedContent)
      setMedia(nextMedia)
      setCloudVersion(version)
      setCloudHasContent(true)
      setCloudStatus('saved')
      setCloudError('')
      setHasPendingCloudContent(false)
      localStorage.removeItem(pendingCloudKey)
      return true
    } catch (error) {
      const cleanupErrors = []
      for (const uploaded of uploads) {
        try {
          await deleteSiteMedia(uploaded)
        } catch (cleanupError) {
          cleanupErrors.push(cleanupError.message)
        }
      }
      setCloudStatus('error')
      setCloudError(cleanupErrors.length
        ? `${error.message} Не удалось удалить часть загруженных файлов: ${cleanupErrors.join('; ')}`
        : error.message || 'Не удалось перенести локальные данные в Supabase.')
      return false
    }
  }

  async function retryPendingCloudSave() {
    if (!access.isAdmin || !hasPendingCloudContent || !cloudReady) return false
    let pending
    try {
      pending = JSON.parse(localStorage.getItem(pendingCloudKey) || 'null')
      if (!pending || typeof pending !== 'object') throw new Error('Локальная копия не найдена.')
      const nextContent = mergeDefaults(defaultSiteContent, pending)
      const version = await saveSiteContent(nextContent, cloudVersionRef.current)
      const remoteIds = [...collectStrings(nextContent)]
        .filter((value) => value.startsWith('image/') || value.startsWith('video/'))
      const nextMedia = {
        ...mediaRef.current,
        ...Object.fromEntries(remoteIds.map((id) => [id, remoteMediaRecord(id)])),
      }
      contentRef.current = nextContent
      mediaRef.current = nextMedia
      setContent(nextContent)
      setMedia(nextMedia)
      cloudVersionRef.current = version
      setCloudVersion(version)
      setCloudHasContent(true)
      setCloudStatus('saved')
      setCloudError('')
      localStorage.removeItem(pendingCloudKey)
      setHasPendingCloudContent(false)
      return true
    } catch (error) {
      setCloudStatus('error')
      setCloudError(error.message || 'Не удалось повторить сохранение.')
      return false
    }
  }

  return (
    <BlogEditorContext.Provider
      value={{
        content,
        updateContent,
        updateContentAndWait,
        isEditing,
        setIsEditing,
        canEdit,
        access,
        cloudReady,
        cloudHasContent,
        cloudStatus,
        cloudVersion,
        cloudError,
        hasPendingCloudContent,
        importBrowserContent,
        retryPendingCloudSave,
        storageError,
        media,
        mediaReady,
        mediaError,
        setMediaError,
        addMedia,
        removeMedia,
        addSiteMedia,
        removeSiteMedia,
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
