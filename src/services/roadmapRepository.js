import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabaseClient.js'

const localStorageKey = 'dimvexor-life-roadmap-v1'
const imageBucket = 'roadmap-images'

function createConfigurationError() {
  return new Error('Для облачного режима заполните VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.')
}

function readLocalData() {
  const saved = localStorage.getItem(localStorageKey)
  if (!saved) return { tasks: [], posts: [] }

  const parsed = JSON.parse(saved)
  if (!parsed || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.posts)) {
    throw new Error('Локальные данные дорожной карты имеют неверный формат.')
  }

  return parsed
}

function writeLocalData(data) {
  localStorage.setItem(localStorageKey, JSON.stringify(data))
}

function requireSupabase() {
  if (supabaseConfigError) throw createConfigurationError()
  if (!supabase) throw new Error('Облачное хранилище Supabase не настроено.')
  return supabase
}

function mapTask(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    status: row.status,
    priority: row.priority,
    progress: row.progress,
    createdAt: row.created_at,
    plannedEndDate: row.planned_end_date || '',
    completedAt: row.completed_at || '',
    notes: row.notes,
  }
}

function mapPost(row) {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    publishedAt: row.published_at ? row.published_at.slice(0, 10) : '',
    taskId: row.task_id || '',
    blocks: Array.isArray(row.blocks) ? row.blocks : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function taskToRow(task) {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    category: task.category,
    status: task.status,
    priority: task.priority,
    progress: task.progress,
    created_at: task.createdAt,
    planned_end_date: task.plannedEndDate || null,
    completed_at: task.completedAt || null,
    notes: task.notes,
  }
}

function postToRow(post) {
  return {
    id: post.id,
    title: post.title,
    status: post.status,
    published_at: post.publishedAt ? `${post.publishedAt}T12:00:00Z` : null,
    task_id: post.taskId || null,
    blocks: post.blocks,
  }
}

function replaceRecord(collection, record) {
  const records = collection.filter((item) => item.id !== record.id)
  return [...records, record]
}

export async function loadRoadmapData() {
  if (supabaseConfigError) throw createConfigurationError()

  if (!isSupabaseConfigured) return readLocalData()

  const client = requireSupabase()
  const [tasksResult, postsResult] = await Promise.all([
    client.from('roadmap_tasks').select('*').order('created_at', { ascending: false }),
    client.from('roadmap_posts').select('*').order('created_at', { ascending: false }),
  ])

  if (tasksResult.error) throw tasksResult.error
  if (postsResult.error) throw postsResult.error

  return {
    tasks: tasksResult.data.map(mapTask),
    posts: postsResult.data.map(mapPost),
  }
}

export async function saveRoadmapTask(task) {
  if (supabaseConfigError) throw createConfigurationError()

  if (isSupabaseConfigured) {
    const { error } = await requireSupabase().from('roadmap_tasks').upsert(taskToRow(task))
    if (error) throw error
    return
  }

  const data = readLocalData()
  writeLocalData({ ...data, tasks: replaceRecord(data.tasks, task) })
}

export async function deleteRoadmapTask(taskId) {
  if (supabaseConfigError) throw createConfigurationError()

  if (isSupabaseConfigured) {
    const { error } = await requireSupabase().from('roadmap_tasks').delete().eq('id', taskId)
    if (error) throw error
    return
  }

  const data = readLocalData()
  writeLocalData({
    tasks: data.tasks.filter((task) => task.id !== taskId),
    posts: data.posts.map((post) => (post.taskId === taskId ? { ...post, taskId: '' } : post)),
  })
}

export async function saveRoadmapPost(post) {
  if (supabaseConfigError) throw createConfigurationError()

  if (isSupabaseConfigured) {
    const { error } = await requireSupabase().from('roadmap_posts').upsert(postToRow(post))
    if (error) throw error
    return
  }

  const data = readLocalData()
  writeLocalData({ ...data, posts: replaceRecord(data.posts, post) })
}

export async function deleteRoadmapPost(postId) {
  if (supabaseConfigError) throw createConfigurationError()

  if (isSupabaseConfigured) {
    const { error } = await requireSupabase().from('roadmap_posts').delete().eq('id', postId)
    if (error) throw error
    return
  }

  const data = readLocalData()
  writeLocalData({ ...data, posts: data.posts.filter((post) => post.id !== postId) })
}

export async function isRoadmapAdmin(userId) {
  if (!isSupabaseConfigured || !userId) return false

  const { data, error } = await requireSupabase()
    .from('roadmap_admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  return Boolean(data)
}

export async function uploadRoadmapImage(file, userId) {
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
  if (!allowedTypes.has(file.type)) {
    throw new Error('Поддерживаются изображения JPEG, PNG, WEBP, GIF и AVIF.')
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Размер изображения не должен превышать 10 МБ.')
  }

  const client = requireSupabase()
  const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'image'
  const imagePath = `${userId}/${crypto.randomUUID()}.${extension}`
  const { error } = await client.storage.from(imageBucket).upload(imagePath, file, {
    cacheControl: '3600',
    contentType: file.type || undefined,
    upsert: false,
  })

  if (error) throw error

  const { data } = client.storage.from(imageBucket).getPublicUrl(imagePath)
  return { imagePath, imageUrl: data.publicUrl }
}

export async function deleteRoadmapImages(imagePaths) {
  if (!imagePaths.length || !isSupabaseConfigured) return

  const { error } = await requireSupabase().storage.from(imageBucket).remove(imagePaths)
  if (error) throw error
}
