'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ITEMS = [
  { href: '/tester', label: 'Campagnes', exact: true },
  { href: '/tester/missions', label: 'Mes missions' },
  { href: '/tester/profile', label: 'Mon profil' },
]

export function TesterShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? ''
  const hideNav = pathname.startsWith('/tester/onboarding')
  return (
    <div className="min-h-dvh bg-white text-gray-900 antialiased dark:bg-[#0B0C0E] dark:text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/95 backdrop-blur dark:border-white/[0.08] dark:bg-[#0B0C0E]/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/tester" className="flex items-center gap-2 text-sm font-bold">
            <img src="/qualio-logo/export/mark/monogram-orange.svg" alt="" className="h-7 w-7" />
            <span>Qualio <span className="font-medium text-gray-500 dark:text-zinc-400">testeur</span></span>
          </Link>
          <Link href="/dashboard" className="text-xs font-semibold text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white">Espace créateur →</Link>
        </div>
        {!hideNav && (
          <nav aria-label="Navigation testeur" className="mx-auto flex max-w-5xl gap-1 px-3">
            {ITEMS.map((item) => {
              const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
              return <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={`min-h-11 border-b-2 px-3 py-3 text-sm font-semibold ${active ? 'border-[#ee6018] text-[#c2410c] dark:text-orange-400' : 'border-transparent text-gray-500 dark:text-zinc-400'}`}>{item.label}</Link>
            })}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 pb-24 md:py-8">{children}</main>
    </div>
  )
}
