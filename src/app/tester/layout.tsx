import type { Metadata } from 'next'
import { TesterShell } from '@/components/testing/TesterShell'

export const metadata: Metadata = {
  title: { template: '%s · Espace testeur Qualio', default: 'Espace testeur Qualio' },
  robots: { index: false, follow: false },
}

export default function TesterLayout({ children }: { children: React.ReactNode }) {
  return <TesterShell>{children}</TesterShell>
}
