/**
 * Supabase Client pour les Server Components et Server Actions
 * À utiliser dans les Server Components et API routes
 */

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function getSupabaseServerClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Handle error when setting cookies
          }
        },
      },
    }
  )
}

/**
 * Helper pour vérifier l'authentification en Server Component
 */
export async function getUser() {
  const supabase = await getSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

/**
 * Helper pour récupérer le profil utilisateur avec le rôle
 */
export async function getUserProfile() {
  const supabase = await getSupabaseServerClient()
  const user = await getUser()

  if (!user) {
    return null
  }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  return profile
}

/**
 * Helper pour vérifier que l'utilisateur a un rôle spécifique
 */
export async function hasRole(role: 'client' | 'tester' | 'admin') {
  const profile = await getUserProfile()
  return profile?.role === role
}

/**
 * Vérifier si l'utilisateur est authentifié, sinon rediriger
 */
export async function requireAuth() {
  const user = await getUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  return user
}
