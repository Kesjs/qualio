'use client'

import { use } from 'react'
import { CampaignDashboard } from '@/components/testing/CampaignDashboard'

export default function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return <CampaignDashboard id={id} />
}
