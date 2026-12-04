import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabaseClient.js'

const localStorageKey = 'dimvexor-life-implementations-v1'
const imageBucket = 'implementation-images'

function configurationError() {
  return new Error('Для облачного режима заполните VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.')
}

function requireSupabase() {
  if (supabaseConfigError) throw configurationError()
  if (!supabase) throw new Error('Облачное хранилище Supabase не настроено.')
  return supabase
}

function readLocalRecords() {
  const saved = localStorage.getItem(localStorageKey)
  if (!saved) return []

  const records = JSON.parse(saved)
  if (!Array.isArray(records)) throw new Error('Локальные записи реализации имеют неверный формат.')
  return records
}

function writeLocalRecords(records) {
  localStorage.setItem(localStorageKey, JSON.stringify(records))
}

function fromDatabaseRow(row, taskLinks) {
  return {
    id: row.id,
    title: row.title,
    projectId: row.project_id,
    projectName: row.project_name,
    summary: row.summary,
    details: row.details,
    cover: row.cover && Object.keys(row.cover).length ? row.cover : null,
    features: row.features,
    technologies: row.technologies,
    createdAt: row.created_at,
    completedAt: row.completed_at || '',
    status: row.status,
    visibility: row.visibility,
    gallery: row.gallery,
    videoUrls: row.video_urls,
    roadmapTaskIds: taskLinks
      .filter((link) => link.implementation_id === row.id)
      .map((link) => link.task_id),
    notes: row.notes,
  }
}

function toDatabaseRow(record) {
  return {
    id: record.id,
    title: record.title,
    project_id: record.projectId,
    project_name: record.projectName,
    summary: record.summary,
    details: record.details,
    cover: record.cover || {},
    features: record.features,
    technologies: record.technologies,
    created_at: record.createdAt,
    completed_at: record.completedAt || null,
    status: record.status,
    visibility: record.visibility,
    gallery: record.gallery,
    video_urls: record.videoUrls,
    notes: record.notes,
  }
}

export async function loadImplementations() {
  if (supabaseConfigError) throw configurationError()
  if (!isSupabaseConfigured) return readLocalRecords()

  const client = requireSupabase()
  const [recordsResult, linksResult] = await Promise.all([
    client.from('implementations').select('*').order('created_at', { ascending: false }),
    client.from('implementation_task_links').select('implementation_id, task_id'),
  ])
  if (recordsResult.error) throw recordsResult.error
  if (linksResult.error) throw linksResult.error

  return recordsResult.data.map((record) => fromDatabaseRow(record, linksResult.data))
}

export async function saveImplementation(record) {
  if (supabaseConfigError) throw configurationError()
  if (!isSupabaseConfigured) {
    const records = readLocalRecords().filter((item) => item.id !== record.id)
    writeLocalRecords([record, ...records])
    return
  }

  const client = requireSupabase()
  const { error: saveError } = await client.from('implementations').upsert(toDatabaseRow(record))
  if (saveError) throw saveError

  const { error: removeLinksError } = await client
    .from('implementation_task_links')
    .delete()
    .eq('implementation_id', record.id)
  if (removeLinksError) throw removeLinksError

  if (record.roadmapTaskIds.length) {
    const links = record.roadmapTaskIds.map((taskId) => ({
      implementation_id: record.id,
      task_id: taskId,
    }))
    const { error: linkError } = await client.from('implementation_task_links').insert(links)
    if (linkError) throw linkError
  }
}

export async function deleteImplementation(id) {
  if (supabaseConfigError) throw configurationError()
  if (!isSupabaseConfigured) {
    writeLocalRecords(readLocalRecords().filter((record) => record.id !== id))
    return
  }

  const { error } = await requireSupabase().from('implementations').delete().eq('id', id)
  if (error) throw error
}

export async function uploadImplementationImage(file, userId) {
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
  if (!allowedTypes.has(file.type)) {
    throw new Error('Поддерживаются изображения JPEG, PNG, WEBP, GIF и AVIF.')
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Размер изображения не должен превышать 10 МБ.')
  }

  const client = requireSupabase()
  const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'image'
  const path = `${userId}/${crypto.randomUUID()}.${extension}`
  const { error } = await client.storage.from(imageBucket).upload(path, file, {
    cacheControl: '3600',
    contentType: file.type || undefined,
    upsert: false,
  })
  if (error) throw error

  const { data } = client.storage.from(imageBucket).getPublicUrl(path)
  return { imagePath: path, imageUrl: data.publicUrl }
}

export async function deleteImplementationImages(paths) {
  if (!paths.length || !isSupabaseConfigured) return
  const { error } = await requireSupabase().storage.from(imageBucket).remove(paths)
  if (error) throw error
}

export function getImplementationImagePaths(record) {
  return [record.cover?.imagePath, ...record.gallery.map((image) => image.imagePath)].filter(Boolean)
}

export function getImplementationMediaIds(record) {
  return [record.cover?.mediaId, ...record.gallery.map((image) => image.mediaId)].filter(Boolean)
}
