import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabaseClient.js'

const publicIdeaStatuses = ['under_review', 'approved', 'planned', 'in_development', 'implemented']

function requireSupabase() {
  if (supabaseConfigError) {
    throw new Error('Проверьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в конфигурации.')
  }
  if (!supabase) throw new Error('Сервис идей Supabase не настроен.')
  return supabase
}

function requireCloudIdeas() {
  if (!isSupabaseConfigured) {
    throw new Error('Для предложений, голосов и комментариев необходимо подключить Supabase.')
  }
  return requireSupabase()
}

async function ensureIdeaSession(client) {
  const { data: sessionData, error: sessionError } = await client.auth.getSession()
  if (sessionError) throw sessionError
  if (sessionData.session) return sessionData.session

  const { data, error } = await client.auth.signInAnonymously()
  if (error) {
    throw new Error(`Не удалось создать защищённую сессию посетителя: ${error.message}. Проверьте, что в Supabase включён Anonymous Sign-Ins.`)
  }
  return data.session
}

function mapIdea(row, counts, comments) {
  const vote = counts.find((item) => item.idea_id === row.id)
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    projectId: row.project_id,
    projectName: row.project_name,
    authorName: row.author_name,
    status: row.status,
    pinned: row.pinned,
    links: row.links || [],
    roadmapTaskId: row.roadmap_task_id || '',
    implementationId: row.implementation_id || '',
    createdAt: row.created_at,
    voteCount: Number(vote?.vote_count || 0),
    hasVoted: Boolean(vote?.has_voted),
    comments: comments.filter((comment) => comment.idea_id === row.id).map((comment) => ({
      id: comment.id,
      authorName: comment.author_name,
      body: comment.body,
      status: comment.status,
      createdAt: comment.created_at,
    })),
  }
}

export async function loadIdeas() {
  if (supabaseConfigError) throw new Error('Проверьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в конфигурации.')
  if (!isSupabaseConfigured) return []

  const client = requireSupabase()
  const { data: rows, error: ideaError } = await client
    .from('ideas')
    .select('id, title, description, category, project_id, project_name, author_name, status, pinned, links, roadmap_task_id, implementation_id, created_at')
    .order('pinned', { ascending: false })
    .order('created_at', { ascending: false })
  if (ideaError) throw ideaError
  if (!rows.length) return []

  const ids = rows.map((row) => row.id)
  const [voteResult, commentsResult] = await Promise.all([
    client.rpc('get_idea_vote_counts', { p_idea_ids: ids }),
    client
      .from('idea_comments')
      .select('id, idea_id, author_name, body, status, created_at')
      .in('idea_id', ids)
      .order('created_at', { ascending: true }),
  ])
  if (voteResult.error) throw voteResult.error
  if (commentsResult.error) throw commentsResult.error

  return rows.map((row) => mapIdea(row, voteResult.data, commentsResult.data))
}

export async function submitIdea(idea) {
  const client = requireCloudIdeas()
  await ensureIdeaSession(client)
  const { data, error } = await client.rpc('submit_idea', {
    p_title: idea.title,
    p_description: idea.description,
    p_category: idea.category,
    p_project_id: idea.projectId || '',
    p_project_name: idea.projectName || '',
    p_author_name: idea.authorName,
    p_links: idea.links,
    p_website: idea.website || '',
  })
  if (error) throw error
  return data
}

export async function toggleIdeaVote(ideaId) {
  const client = requireCloudIdeas()
  await ensureIdeaSession(client)
  const { data, error } = await client.rpc('toggle_idea_vote', { p_idea_id: ideaId })
  if (error) throw error
  return Array.isArray(data) ? data[0] : data
}

export async function submitIdeaComment(comment) {
  const client = requireCloudIdeas()
  await ensureIdeaSession(client)
  const { data, error } = await client.rpc('submit_idea_comment', {
    p_idea_id: comment.ideaId,
    p_author_name: comment.authorName,
    p_body: comment.body,
    p_website: comment.website || '',
  })
  if (error) throw error
  return data
}

export async function updateIdea(idea) {
  const { error } = await requireCloudIdeas()
    .from('ideas')
    .update({
      title: idea.title,
      description: idea.description,
      category: idea.category,
      project_id: idea.projectId || '',
      project_name: idea.projectName || '',
      author_name: idea.authorName,
      links: idea.links,
      status: idea.status,
      pinned: idea.pinned,
      implementation_id: idea.implementationId || null,
    })
    .eq('id', idea.id)
  if (error) throw error
}

export async function deleteIdea(ideaId) {
  const { error } = await requireCloudIdeas().from('ideas').delete().eq('id', ideaId)
  if (error) throw error
}

export async function updateIdeaCommentStatus(commentId, status) {
  const { error } = await requireCloudIdeas()
    .from('idea_comments')
    .update({ status })
    .eq('id', commentId)
  if (error) throw error
}

export async function createRoadmapTaskFromIdea(ideaId) {
  const { data, error } = await requireCloudIdeas()
    .rpc('create_roadmap_task_from_idea', { p_idea_id: ideaId })
  if (error) throw error
  return data
}

export { publicIdeaStatuses }
