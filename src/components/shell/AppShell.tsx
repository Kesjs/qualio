'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { ComponentType, ReactNode } from 'react'
import { LogOut } from 'lucide-react'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { AnimatedThemeToggle } from '@/components/ui/animated-theme-toggle'
import { BRAND } from '@/lib/brand'
import { btnSecondary, focusRing } from '@/lib/ui'

export interface NavItem {
  label: string
  href: string
  icon: ComponentType<{ className?: string }>
  exact?: boolean
}

interface AppShellProps {
  nav: NavItem[]
  children: ReactNode
  role?: 'client' | 'tester' | 'admin'
}

export function AppShell({ nav, children, role = 'client' }: AppShellProps) {
  const path = usePathname()
  const router = useRouter()

  const isActive = (item: NavItem) => {
    return item.exact ? path === item.href : path.startsWith(item.href)
  }

  async function handleSignOut() {
    await getSupabaseBrowserClient().auth.signOut()
    router.replace('/login')
  }

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_1fr]">
      {/* Sidebar - Desktop */}
      <aside className="hidden border-r border-border bg-surface p-3 md:flex md:flex-col">
        {/* Brand */}
        <Link href={role === 'admin' ? '/admin' : role === 'tester' ? '/tester' : '/client'} className="px-3 py-3">
          <p className="text-base font-semibold tracking-tight">{BRAND.name}</p>
          {role && <p className="text-xs text-ink-secondary capitalize">{role === 'admin' ? 'Administration' : role === 'tester' ? 'Testeur' : 'Client'}</p>}
        </Link>

        {/* Navigation */}
        <nav aria-label="Navigation principale" className="mt-4 flex-1 space-y-0.5">
          {nav.map((item) => {
            const active = isActive(item)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-elevated text-ink-primary'
                    : 'text-ink-secondary hover:bg-elevated hover:text-ink-primary'
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Footer - Theme toggle & Logout */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
          <AnimatedThemeToggle className="h-9 w-9" />
          <button
            onClick={handleSignOut}
            className={`${btnSecondary} flex-1 h-9 min-h-9`}
            title="Se déconnecter"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="px-4 pb-24 pt-6 md:px-10 md:pb-10">{children}</main>

      {/* Mobile Bottom Navigation */}
      <nav aria-label="Navigation mobile" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {nav.map((item) => {
          const active = isActive(item)
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active ? 'text-brand' : 'text-ink-secondary'
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

/**
 * En-tête de page réutilisable
 */
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-xl text-sm text-ink-secondary">{description}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </header>
  )
}

/**
 * État vide - à afficher quand aucune donnée
 */
export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border-strong p-8">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 max-w-md text-sm text-ink-secondary">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
