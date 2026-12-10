'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CAMPAIGN_CATEGORIES, CATEGORY_LABELS, STAGE_LABELS, type CampaignStage } from '@/lib/testing/constants'
import { GRADE_LABELS, type Grade } from '@/lib/testing/grades'
import { ApplicationStatusBadge, Badge, ErrorNote, GradeBadge, Loading, PageHeader, cardClass, inputClass, useApi } from '@/components/testing/ui'

type CatalogCampaign = {
  id: string; name: string; description: string; category: string; stage: CampaignStage; min_grade: Grade; visibility: string; perk_text: string | null
  tasks_count: number; seats_left: number; my_status: string | null; can_apply: boolean; reason: string | null
}

export default function TesterCatalogPage() {
  const router = useRouter()
  const [category, setCategory] = useState('')
  const { data, error, code, loading } = useApi<{ grade: Grade; campaigns: CatalogCampaign[] }>(`/api/testing/tester/campaigns${category ? `?category=${category}` : ''}`, 30_000)

  useEffect(() => { if (code === 'no_profile') router.replace('/tester/onboarding') }, [code, router])

  if (loading && !data) return <Loading />
  if (code === 'no_profile') return <Loading label="Redirection…" />
  return (
    <section className="space-y-6">
      <PageHeader eyebrow="Catalogue" title="Campagnes ouvertes" subtitle="Choisissez un produit à tester. L’adresse du SaaS est révélée une fois votre candidature acceptée." action={data ? <GradeBadge grade={data.grade} /> : undefined} />
      <label className="block max-w-xs text-sm font-semibold">Catégorie
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
          <option value="">Toutes</option>
          {CAMPAIGN_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
        </select>
      </label>
      {error && <ErrorNote>{error}</ErrorNote>}
      {data && data.campaigns.length === 0 && <div className={cardClass}><p className="text-sm text-gray-600 dark:text-zinc-300">Aucune campagne disponible pour le moment. Revenez bientôt : les nouvelles campagnes sont ouvertes aux testeurs Confirmé et au-dessus 24 h avant les Explorateurs.</p></div>}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.campaigns.map((c) => (
          <Link key={c.id} href={`/tester/campaigns/${c.id}`} className={`${cardClass} block transition-colors hover:border-[#ee6018]/60`}>
            <div className="flex flex-wrap items-center gap-2"><Badge tone="orange">{CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category}</Badge><Badge>{STAGE_LABELS[c.stage]}</Badge>{c.visibility === 'private' && <Badge tone="blue">Bêta privée</Badge>}{c.my_status && <ApplicationStatusBadge status={c.my_status as never} />}</div>
            <h2 className="mt-3 text-lg font-semibold text-gray-950 dark:text-white">{c.name}</h2>
            <p className="mt-1 line-clamp-3 text-sm leading-6 text-gray-600 dark:text-zinc-300">{c.description}</p>
            {c.perk_text && <p className="mt-3 rounded-lg bg-emerald-50 p-2.5 text-xs font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">Récompense : {c.perk_text}</p>}
            <p className="mt-3 text-xs text-gray-500 dark:text-zinc-400">{c.tasks_count} tâche(s) · {c.seats_left} place(s) restante(s){c.min_grade !== 'explorer' ? ` · ${GRADE_LABELS[c.min_grade]} minimum` : ''}</p>
            {!c.can_apply && !c.my_status && c.reason && <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400">{c.reason}</p>}
          </Link>
        ))}
      </div>
    </section>
  )
}
