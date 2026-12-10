'use client'

import { useRouter } from 'next/navigation'
import { CampaignForm } from '@/components/testing/CampaignForm'
import { PageHeader } from '@/components/testing/ui'

export default function NewCampaignPage() {
  const router = useRouter()
  return (
    <section className="max-w-3xl space-y-6 pb-16">
      <PageHeader eyebrow="Nouvelle campagne" title="Décrivez ce que vous voulez faire tester" subtitle="Vous pourrez relire et envoyer la campagne en modération depuis son tableau de bord." />
      <CampaignForm onDone={(id) => router.push(`/dashboard/campaigns/${id}`)} />
    </section>
  )
}
