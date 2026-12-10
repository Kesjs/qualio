'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { TesterProfileForm } from '@/components/testing/TesterProfileForm'
import { CATEGORY_LABELS, type CampaignCategory } from '@/lib/testing/constants'
import { GRADES, GRADE_LABELS, GRADE_PERKS, gradeRank, type Grade, type TesterProgress } from '@/lib/testing/grades'
import { Badge, GradeBadge, Loading, PageHeader, cardClass, useApi } from '@/components/testing/ui'

type ProfilePayload = {
  profile: { display_name: string; interests: string[]; categories: string[]; digital_level: string; devices: string[]; browsers: string[]; country: string | null; grade: Grade; reliability_points: number; suspended_at: string | null } | null
  progress?: TesterProgress
  goal?: { next: Grade; remaining: string[] } | null
}

export default function TesterProfilePage() {
  const router = useRouter()
  const { data, loading, reload } = useApi<ProfilePayload>('/api/testing/tester/profile')
  const [saved, setSaved] = useState(false)
  useEffect(() => { if (data && !data.profile) router.replace('/tester/onboarding') }, [data, router])
  if (loading || !data?.profile || !data.progress) return <Loading />
  const { profile, progress, goal } = data
  return (
    <section className="space-y-8">
      <PageHeader eyebrow="Progression" title={profile.display_name} subtitle="Votre grade dépend du nombre et de la qualité de vos rapports validés par les créateurs, et de la variété des applications testées." action={<GradeBadge grade={profile.grade} />} />
      {profile.suspended_at && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-300">Votre compte testeur est suspendu. Contactez le support pour en savoir plus.</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className={cardClass}><p className="text-xs text-gray-500">Rapports validés</p><p className="mt-1 text-2xl font-semibold">{progress.validated}</p></div>
        <div className={cardClass}><p className="text-xs text-gray-500">Fiabilité</p><p className="mt-1 text-2xl font-semibold">{Math.round(progress.reliability * 100)} %</p></div>
        <div className={cardClass}><p className="text-xs text-gray-500">Points</p><p className="mt-1 text-2xl font-semibold">{progress.points}</p></div>
      </div>
      {goal && <div className={cardClass}><h2 className="font-semibold">Prochain palier : {GRADE_LABELS[goal.next]}</h2>{goal.remaining.length > 0 ? <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600 dark:text-zinc-300">{goal.remaining.map((r) => <li key={r}>{r}</li>)}</ul> : <p className="mt-2 text-sm text-gray-600 dark:text-zinc-300">Vous remplissez les critères : le grade passe dès la validation de votre prochain rapport.</p>}</div>}
      {progress.specializations.length > 0 && <div className={cardClass}><h2 className="font-semibold">Spécialisations</h2><div className="mt-3 flex flex-wrap gap-2">{progress.specializations.map((s: CampaignCategory) => <Badge key={s} tone="blue">{CATEGORY_LABELS[s]}</Badge>)}</div></div>}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Les grades et leurs avantages</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {GRADES.map((g) => (
            <div key={g} className={`${cardClass} ${g === profile.grade ? 'ring-2 ring-[#ee6018]' : ''} ${gradeRank(g) > gradeRank(profile.grade) ? 'opacity-70' : ''}`}>
              <div className="flex items-center justify-between"><h3 className="font-semibold">{GRADE_LABELS[g]}</h3>{g === profile.grade && <Badge tone="orange">Votre grade</Badge>}</div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600 dark:text-zinc-300">{GRADE_PERKS[g].map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </div>
      <div className={cardClass}>
        <h2 className="mb-4 text-lg font-semibold">Modifier mon profil</h2>
        {saved && <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">Profil enregistré.</p>}
        <TesterProfileForm initial={profile} submitLabel="Enregistrer" onSaved={() => { setSaved(true); reload() }} />
      </div>
    </section>
  )
}
