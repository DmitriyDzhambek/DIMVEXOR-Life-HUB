import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabaseClient.js'
import { isRoadmapAdmin } from '../services/roadmapRepository.js'

function useImplementationAccess() {
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthReady(true)
      return undefined
    }

    let active = true
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) setAuthError(error.message)
        setSession(data.session)
        setAuthReady(true)
      })
      .catch((error) => {
        if (!active) return
        setAuthError(`Не удалось проверить вход администратора: ${error.message}`)
        setAuthReady(true)
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setIsAdmin(false)
      setSession(nextSession)
      setAuthReady(true)
      setAuthError('')
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !session?.user) {
      setIsAdmin(false)
      return undefined
    }

    let active = true
    isRoadmapAdmin(session.user.id)
      .then((result) => {
        if (active) setIsAdmin(result)
      })
      .catch((error) => {
        if (active) setAuthError(`Не удалось проверить права администратора: ${error.message}`)
      })

    return () => {
      active = false
    }
  }, [session])

  async function signIn(email, password) {
    if (!supabase) return
    setAuthBusy(true)
    setAuthError('')
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    } catch (error) {
      setAuthError(`Не удалось войти: ${error.message}`)
    } finally {
      setAuthBusy(false)
    }
  }

  async function signOut() {
    if (!supabase) return
    setAuthBusy(true)
    setAuthError('')
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } catch (error) {
      setAuthError(`Не удалось выйти: ${error.message}`)
    } finally {
      setAuthBusy(false)
    }
  }

  return {
    session,
    isAdmin,
    authReady,
    authBusy,
    authError,
    setAuthError,
    signIn,
    signOut,
    localMode: !isSupabaseConfigured && !supabaseConfigError,
    configurationError: supabaseConfigError,
  }
}

export default useImplementationAccess
