import { createClient } from '@supabase/supabase-js'
import {
  isSupabaseConfigured,
  supabaseConfigError,
  supabaseKey,
  supabaseUrl,
} from './supabaseConfig.js'

export { isSupabaseConfigured, supabaseConfigError }

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey)
  : null
