import { supabase } from '@/lib/supabase'

function generateUsername(email?: string) {
  if (!email) return `user_${crypto.randomUUID().slice(0, 8)}`
  return email.split('@')[0] + '_' + Math.floor(Math.random() * 1000)
}

export async function getOrCreateProfile(userId: string) {
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (profile) return profile

  const username = generateUsername(user?.email)

  const { data: newProfile, error } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      username,              // ✅ REQUIRED
      current_level: 1,
      xp: 0,
      last_quiz_date: null,
      last_topics: ''
    })
    .select()
    .single()

  if (error) throw error

  return newProfile
}
