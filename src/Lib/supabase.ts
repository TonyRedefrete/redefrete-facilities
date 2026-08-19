import { createClient } from '@supabase/supabase-js'

// ⚠️ Asegúrate de que esta URL sea correcta
const supabaseUrl = 'https://oewvlzeedpsrwudtizxh.supabase.co'

// ⚠️ PEGA AQUÍ TU CLAVE "publishable" COMPLETA (la que empieza con eyJ... o sb_publishable...)
const supabaseKey = 'sb_publishable_atWnRgq1CN841T3m3k3DAA_Q7gq0qcc' 

export const supabase = createClient(supabaseUrl, supabaseKey)