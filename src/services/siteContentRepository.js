import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabaseClient.js'

const imageBucket = 'site-images'
const videoBucket = 'site-videos'
const imageLimit = 10 * 1024 * 1024
const videoLimit = 50 * 1024 * 1024
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
const videoTypes = new Set(['video/mp4', 'video/webm', 'video/quicktime'])

function requireSupabase() {
  if (supabaseConfigError) {
    throw new Error('Проверьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в конфигурации.')
  }
  if (!supabase) throw new Error('Supabase не настроен.')
  return supabase
}

function requireCloudStorage() {
  if (!isSupabaseConfigured) throw new Error('Для постоянного хранения подключите Supabase.')
  return requireSupabase()
}

function fileDetails(file) {
  if (imageTypes.has(file.type)) {
    if (file.size > imageLimit) throw new Error('Размер изображения не должен превышать 10 МБ.')
    return { bucket: imageBucket, mediaType: 'image' }
  }
  if (videoTypes.has(file.type)) {
    if (file.size > videoLimit) throw new Error('Размер видео не должен превышать 50 МБ.')
    return { bucket: videoBucket, mediaType: 'video' }
  }
  throw new Error('Поддерживаются изображения JPG, PNG, WEBP, GIF, AVIF и видео MP4, WEBM, MOV.')
}

function safeExtension(file) {
  const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '')
  return extension || (file.type.startsWith('video/') ? 'mp4' : 'jpg')
}

export async function loadSiteContent() {
  if (supabaseConfigError) throw new Error('Проверьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в конфигурации.')
  if (!isSupabaseConfigured) return null

  const client = requireSupabase()
  const [settingsResult, projectsResult] = await Promise.all([
    client.from('site_settings').select('content, version, updated_at').eq('id', 'primary').maybeSingle(),
    client.from('site_projects').select('id, data, sort_order').order('sort_order', { ascending: true }),
  ])
  if (settingsResult.error) throw settingsResult.error
  if (projectsResult.error) throw projectsResult.error
  if (!settingsResult.data) {
    if (projectsResult.data.length) throw new Error('В Supabase найдены проекты без настроек сайта. Проверьте миграцию данных.')
    return null
  }

  return {
    content: {
      ...settingsResult.data.content,
      projects: projectsResult.data.map((project) => project.data),
    },
    version: settingsResult.data.version,
    updatedAt: settingsResult.data.updated_at,
  }
}

export async function saveSiteContent(content, expectedVersion) {
  const { data, error } = await requireCloudStorage().rpc('save_site_content', {
    p_content: content,
    p_expected_version: expectedVersion,
  })
  if (error) throw error
  return Number(data)
}

async function ensureVisitorSession(client) {
  const { data: sessionData, error: sessionError } = await client.auth.getSession()
  if (sessionError) throw sessionError
  if (sessionData.session) return sessionData.session

  const { data, error } = await client.auth.signInAnonymously()
  if (error) {
    throw new Error(`Не удалось создать сессию для обращения: ${error.message}. Проверьте Anonymous Sign-Ins в Supabase Auth.`)
  }
  return data.session
}

export async function submitContactSubmission(submission) {
  const client = requireCloudStorage()
  await ensureVisitorSession(client)
  const { data, error } = await client.rpc('submit_contact_submission', {
    p_name: submission.name,
    p_email: submission.email,
    p_message: submission.message,
    p_website: submission.website || '',
  })
  if (error) throw error
  return data
}

export async function loadContactSubmissions() {
  const { data, error } = await requireCloudStorage()
    .from('contact_submissions')
    .select('id, name, email, message, status, created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function updateContactSubmissionStatus(id, status) {
  const allowedStatuses = new Set(['new', 'in_review', 'answered', 'closed'])
  if (!allowedStatuses.has(status)) throw new Error('Недопустимый статус обращения.')
  const { error } = await requireCloudStorage()
    .from('contact_submissions')
    .update({ status })
    .eq('id', id)
  if (error) throw error
}

export function getSiteMediaUrl(path) {
  if (!path) return ''
  const isVideo = path.startsWith('video/')
  const bucket = isVideo ? videoBucket : imageBucket
  const objectPath = path.replace(/^(image|video)\//, '')
  return requireSupabase().storage.from(bucket).getPublicUrl(objectPath).data.publicUrl
}

export async function uploadSiteMedia(file, ownerId) {
  if (!ownerId) throw new Error('Войдите как администратор для загрузки файла.')
  const { bucket, mediaType } = fileDetails(file)
  const client = requireCloudStorage()
  const path = `${ownerId}/${crypto.randomUUID()}.${safeExtension(file)}`
  const { error: uploadError } = await client.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    contentType: file.type,
    upsert: false,
  })
  if (uploadError) throw uploadError

  const { error: metadataError } = await client.from('site_media').insert({
    bucket_id: bucket,
    object_path: path,
    media_type: mediaType,
    visibility: 'public',
    content_type: file.type,
    file_size: file.size,
    original_name: file.name || '',
    created_by: ownerId,
  })
  if (metadataError) {
    const { error: cleanupError } = await client.storage.from(bucket).remove([path])
    if (cleanupError) {
      throw new Error(`Не удалось сохранить описание файла: ${metadataError.message}. Также не удалось удалить загруженный объект: ${cleanupError.message}`)
    }
    throw metadataError
  }

  return {
    id: `${mediaType === 'video' ? 'video' : 'image'}/${path}`,
    name: file.name || 'Медиафайл',
    url: client.storage.from(bucket).getPublicUrl(path).data.publicUrl,
    path,
    bucket,
    mediaType,
  }
}

export async function deleteSiteMedia(media) {
  const client = requireCloudStorage()
  const bucket = media.bucket || (media.mediaType === 'video' ? videoBucket : imageBucket)
  const path = media.path || media.id?.replace(/^(image|video)\//, '')
  if (!path) throw new Error('У медиафайла отсутствует путь в Supabase Storage.')

  const { error: storageError } = await client.storage.from(bucket).remove([path])
  if (storageError) throw storageError

  const { error: metadataError } = await client.from('site_media').delete().eq('object_path', path)
  if (metadataError) throw metadataError
}

export function getSiteMediaDetails(file) {
  return fileDetails(file)
}
