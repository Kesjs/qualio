/**
 * Layout pour l'espace Client
 * Navigation et structure pour les développeurs/entrepreneurs
 */

import { redirect } from 'next/navigation'
import { AppShell, type NavItem } from '@/components/shell'
import { getUser, getUserProfile } from '@/lib/supabase/server'
import {
  LayoutGrid,
  Zap,
  FileText,
  Wallet,
  Settings,
  TrendingUp,
  Users,
} from 'lucide-react'

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  // Vérifier que l'utilisateur est un client
  const user = await getUser()
  const profile = await getUserProfile()

  if (!user || profile?.role !== 'client') {
    redirect('/login')
  }

  const navigationItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/client',
      icon: LayoutGrid,
      exact: true,
    },
    {
      label: 'Campagnes',
      href: '/client/campaigns',
      icon: Zap,
    },
    {
      label: 'Rapports',
      href: '/client/reports',
      icon: FileText,
    },
    {
      label: 'Portefeuille',
      href: '/client/billing',
      icon: Wallet,
    },
    {
      label: 'Paramètres',
      href: '/client/settings',
      icon: Settings,
    },
  ]

  return (
    <AppShell nav={navigationItems} role="client">
      {children}
    </AppShell>
  )
}
