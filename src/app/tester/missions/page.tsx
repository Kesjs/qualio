'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { CATEGORY_LABELS, type ApplicationStatus } from '@/lib/testing/constants'
import { ApplicationStatusBadge, Badge, ErrorNote, Loading, PageHeader, cardClass, formatDate, useApi } from '@/components/testing/ui'

type Mission = {
  id: string; status: ApplicationStatus; created_at: string; submitted_at: string | null
  campaign: { id: string; name: string; category: string; status: string; perk_text: string | null } | null
  report: { validation_status: string; flag_reason: string | null } | null
}

export default function MissionsPage() {
  const router = useRouter()
  const { data, error, code, loading } = useApi<{ applications: Mission[] }>('/api/testing/tester/applications', 15_000)
  useEffect(() => { if (code === 'no_profile') router.replace('/tester/onboarding') }, [code, router])
  if (loading && !data) return <Loading />
  const missions = data?.applications ?? []
  const active = missions.filter((m) => ['applied', 'accepted', 'in_progress'].includes(m.status))
  const done = missions.filter((m) => ['submitted', 'validated', 'flagged'].includes(m.status))
  const closed = missions.filter((m) => m.status === 'rejected')
  const renderList = (list: Mission[]) => list.map((m) => (
    <Link key={m.id} href={m.campaign ? `/tester/campaigns/${m.campaign.id}` : '/tester'} className={`${cardClass} block hover:border-[#ee6018]/60`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-gray-950 dark:text-white">{m.campaign?.name ?? 'Campagne supprimée'}</h3>
        <ApplicationStatusBadge status={m.status} />
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-zinc-400">
        {m.campaign && <Badge>{CATEGORY_LABELS[m.campaign.category as keyof typeof CATEGORY_LABELS] ?? m.campaign.category}</Badge>}
        Candidature du {formatDate(m.created_at)}
      </p>
      {m.status === 'flagged' && m.report?.flag_reason && <p className="mt-2 text-xs text-red-700 dark:text-red-400">Motif du signalement : {m.report.flag_reason}</p>}
      {m.status === 'validated' && m.campaign?.perk_text && <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">Récompense disponible : ouvrez la mission pour la retrouver.</p>}
    </Link>
  ))
  return (
    <section className="space-y-8">
      <PageHeader eyebrow="Suivi" title="Mes missions" subtitle="Les statuts se mettent à jour automatiquement quand le créateur traite votre candidature ou valide votre rapport." />
      {error && code !== 'no_profile' && <ErrorNote>{error}</ErrorNote>}
      {missions.length === 0 && <div className={cardClass}><p className="text-sm text-gray-600 dark:text-zinc-300">Vous n’avez encore candidaté à aucune campagne. <Link href="/tester" className="font-semibold text-[#ee6018]">Parcourir les campagnes</Link></p></div>}
      {active.length > 0 && <div className="space-y-3"><h2 className="text-lg font-semibold">En cours</h2>{renderList(active)}</div>}
      {done.length > 0 && <div className="space-y-3"><h2 className="text-lg font-semibold">Produits découverts</h2>{renderList(done)}</div>}
      {closed.length > 0 && <div className="space-y-3"><h2 className="text-lg font-semibold">Non retenues</h2>{renderList(closed)}</div>}
    </section>
  )
}
