/**
 * Layout pour toutes les pages authentifiées
 * Protège les routes et charge les informations utilisateur
 */

import { redirect } from 'next/navigation'
import { getUser } from '@/lib/supabase/server'

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  // Vérifier que l'utilisateur est authentifié
  const user = await getUser()

  if (!user) {
    redirect('/login')
  }

  return <>{children}</>
}
