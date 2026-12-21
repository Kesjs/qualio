/**
 * Layout pour l'espace Admin
 * Navigation pour la modération et gestion de la plateforme
 */

import { redirect } from 'next/navigation'
import { AppShell, type NavItem } from '@/components/shell'
import { getUser, getUserProfile } from '@/lib/supabase/server'
import { LayoutGrid, Users, Zap, FileText, AlertCircle, Settings, BarChart3 } from 'lucide-react'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Vérifier que l'utilisateur est un admin
  const user = await getUser()
  const profile = await getUserProfile()

  if (!user || profile?.role !== 'admin') {
    redirect('/login')
  }

  const navigationItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/admin',
      icon: LayoutGrid,
      exact: true,
    },
    {
      label: 'Utilisateurs',
      href: '/admin/users',
      icon: Users,
    },
    {
      label: 'Campagnes',
      href: '/admin/campaigns',
      icon: Zap,
    },
    {
      label: 'Rapports',
      href: '/admin/reports',
      icon: FileText,
    },
    {
      label: 'Litiges',
      href: '/admin/disputes',
      icon: AlertCircle,
    },
    {
      label: 'Transactions',
      href: '/admin/transactions',
      icon: BarChart3,
    },
    {
      label: 'Paramètres',
      href: '/admin/settings',
      icon: Settings,
    },
  ]

  return (
    <AppShell nav={navigationItems} role="admin">
      {children}
    </AppShell>
  )
}
