import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://oewvlzeedpsrwudtizxh.supabase.co'
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_atWnRgq1CN841T3m3k3DAA_Q7gq0qcc'

export const supabase = createClient(supabaseUrl, supabaseKey)