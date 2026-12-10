'use client'

import { useRouter } from 'next/navigation'
import { TesterProfileForm } from '@/components/testing/TesterProfileForm'
import { PageHeader, cardClass } from '@/components/testing/ui'

export default function TesterOnboardingPage() {
  const router = useRouter()
  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <PageHeader eyebrow="Espace testeur" title="Créez votre profil testeur" subtitle="Testez des applications web avant leur lancement, rendez des rapports précis et progressez de grade pour accéder à de meilleures missions. Gratuit." />
      <div className={cardClass}>
        <TesterProfileForm submitLabel="Commencer à tester" onSaved={() => {
          // Retour à la page demandée (ex. une invitation), uniquement si c'est un chemin interne de l'espace testeur.
          const next = new URLSearchParams(window.location.search).get('next') ?? ''
          const safe = next.startsWith('/tester') && !next.startsWith('//') && !next.startsWith('/tester/onboarding') ? next : '/tester'
          router.replace(safe)
          router.refresh()
        }} />
      </div>
    </section>
  )
}
