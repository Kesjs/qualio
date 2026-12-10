'use client'

import Link from 'next/link'
import { CATEGORY_LABELS, type CampaignStatus } from '@/lib/testing/constants'
import { Badge, CampaignStatusBadge, ErrorNote, Loading, PageHeader, cardClass, primaryButton, useApi } from '@/components/testing/ui'

type Row = {
  id: string; name: string; category: string; status: CampaignStatus; testers_wanted: number; counts: Record<string, number>
  site: { name: string | null; url: string | null } | { name: string | null; url: string | null }[] | null
}

export default function CampaignsPage() {
  const { data, error, loading } = useApi<{ campaigns: Row[] }>('/api/testing/campaigns', 20_000)
  if (loading && !data) return <Loading />
  const campaigns = data?.campaigns ?? []
  return (
    <section className="space-y-6">
      <PageHeader eyebrow="Avant le lancement" title="Campagnes de test" subtitle="Faites tester votre SaaS par de vrais utilisateurs, recevez des rapports structurés et trouvez vos premiers clients." action={<Link href="/dashboard/campaigns/new" className={primaryButton}>Nouvelle campagne</Link>} />
      {error && <ErrorNote>{error}</ErrorNote>}
      {campaigns.length === 0 && !error && (
        <div className={cardClass}>
          <h2 className="font-semibold">Lancez votre première campagne</h2>
          <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-zinc-300">Décrivez votre produit, listez 3 à 5 parcours à tester et fixez le nombre de testeurs. Qualio synthétise ensuite les retours et vous dit quoi corriger en premier.</p>
          <Link href="/dashboard/campaigns/new" className={`${primaryButton} mt-4`}>Créer une campagne</Link>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {campaigns.map((c) => {
          const total = Object.values(c.counts).reduce((a, b) => a + b, 0)
          const done = (c.counts.submitted ?? 0) + (c.counts.validated ?? 0) + (c.counts.flagged ?? 0)
          return (
            <Link key={c.id} href={`/dashboard/campaigns/${c.id}`} className={`${cardClass} block hover:border-[#ee6018]/60`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><Badge tone="orange">{CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category}</Badge><CampaignStatusBadge status={c.status} /></div>
              <h2 className="mt-3 text-lg font-semibold text-gray-950 dark:text-white">{c.name}</h2>
              <p className="mt-2 text-xs text-gray-500 dark:text-zinc-400">{total} candidature(s) · {done}/{c.testers_wanted} rapport(s) reçu(s)</p>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
