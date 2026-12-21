/**
 * Layout pour l'espace Testeur
 * Navigation et structure pour les testeurs
 */

import { redirect } from 'next/navigation'
import { AppShell, type NavItem } from '@/components/shell'
import { getUser, getUserProfile } from '@/lib/supabase/server'
import { LayoutGrid, Zap, CheckCircle, Gift, User, Briefcase } from 'lucide-react'

export default async function TesterLayout({ children }: { children: React.ReactNode }) {
  // Vérifier que l'utilisateur est un testeur
  const user = await getUser()
  const profile = await getUserProfile()

  if (!user || profile?.role !== 'tester') {
    redirect('/login')
  }

  const navigationItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/tester',
      icon: LayoutGrid,
      exact: true,
    },
    {
      label: 'Campagnes',
      href: '/tester/campaigns',
      icon: Zap,
    },
    {
      label: 'Mes Missions',
      href: '/tester/missions',
      icon: CheckCircle,
    },
    {
      label: 'Récompenses',
      href: '/tester/rewards',
      icon: Gift,
    },
    {
      label: 'Profil',
      href: '/tester/profile',
      icon: User,
    },
  ]

  return (
    <AppShell nav={navigationItems} role="tester">
      {children}
    </AppShell>
  )
}
