'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import { CampaignForm } from '@/components/testing/CampaignForm'
import { ErrorNote, Loading, PageHeader, useApi } from '@/components/testing/ui'

export default function EditCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { data, error, loading } = useApi<{ campaign: Record<string, any>; tasks: Array<{ title: string; instructions: string | null }> }>(`/api/testing/campaigns/${id}`)
  if (loading) return <Loading />
  if (!data) return <ErrorNote>{error ?? 'Campagne introuvable.'}</ErrorNote>
  const c = data.campaign
  return (
    <section className="max-w-3xl space-y-6 pb-16">
      <PageHeader eyebrow="Modifier" title={c.name} />
      <CampaignForm
        campaignId={id}
        initial={{ name: c.name, saas_url: c.saas_url, description: c.description, category: c.category, stage: c.stage, testers_wanted: c.testers_wanted, min_grade: c.min_grade, visibility: c.visibility, target_profile: c.target_profile ?? '', perk_text: c.perk_text ?? '', perk_reveal: c.perk_reveal ?? '', demo_access: c.demo_access ?? '', tasks: data.tasks.map((t) => ({ title: t.title, instructions: t.instructions ?? '' })) }}
        onDone={() => router.push(`/dashboard/campaigns/${id}`)}
      />
    </section>
  )
}
