'use client'

import { use, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ReportForm } from '@/components/testing/ReportForm'
import { ApplicationStatusBadge, Badge, ErrorNote, Loading, PageHeader, cardClass, formatDate, inputClass, primaryButton, secondaryButton, sendJson, useApi } from '@/components/testing/ui'
import { CATEGORY_LABELS, STAGE_LABELS, type ApplicationStatus, type CampaignStage } from '@/lib/testing/constants'
import { GRADE_LABELS, type Grade } from '@/lib/testing/grades'

type Detail = {
  campaign: { id: string; name: string; description: string; category: string; stage: CampaignStage; status: string; testers_wanted: number; min_grade: Grade; perk_text: string | null; perk_reveal?: string; target_profile: string | null; saas_url?: string; demo_access?: string | null }
  tasks: Array<{ id: string; position: number; title: string; instructions: string | null }>
  application: { id: string; status: ApplicationStatus; motivation: string | null; created_at: string } | null
  report: { id: string; validation_status: string; flag_reason: string | null; created_at: string } | null
  unlocked: boolean
  invited?: boolean
  can_apply: boolean
  reason: string | null
}

export default function TesterCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [invite, setInvite] = useState('')
  useEffect(() => { setInvite(new URLSearchParams(window.location.search).get('invite') ?? '') }, [])
  const { data, error, code, loading, reload } = useApi<Detail>(`/api/testing/tester/campaigns/${id}${invite ? `?invite=${encodeURIComponent(invite)}` : ''}`, 15_000)
  const profile = useApi<{ profile: { browsers: string[]; devices: string[] } | null }>('/api/testing/tester/profile')
  const [motivation, setMotivation] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => { if (code === 'no_profile') router.replace('/tester/onboarding') }, [code, router])

  async function act(url: string, body?: unknown) {
    setBusy(true)
    setActionError(null)
    const result = await sendJson(url, 'POST', body)
    setBusy(false)
    if (!result.ok) setActionError(result.error)
    reload()
  }

  if (loading && !data) return <Loading />
  if (!data) return <div className="space-y-4"><ErrorNote>{error ?? 'Campagne introuvable.'}</ErrorNote><Link href="/tester" className={secondaryButton}>Retour au catalogue</Link></div>
  const { campaign, tasks, application, report, unlocked } = data
  const status = application?.status

  return (
    <section className="space-y-6">
      <PageHeader eyebrow={CATEGORY_LABELS[campaign.category as keyof typeof CATEGORY_LABELS] ?? campaign.category} title={campaign.name} subtitle={campaign.description} action={status ? <ApplicationStatusBadge status={status} /> : undefined} />
      <div className="flex flex-wrap gap-2"><Badge>{STAGE_LABELS[campaign.stage]}</Badge>{campaign.min_grade !== 'explorer' && <Badge tone="blue">{GRADE_LABELS[campaign.min_grade]} minimum</Badge>}<Badge>{campaign.testers_wanted} testeur(s) recherché(s)</Badge></div>
      {data.invited && <p role="status" className="rounded-lg bg-sky-50 p-3 text-sm font-medium text-sky-900 dark:bg-sky-500/10 dark:text-sky-200">Le créateur vous a invité à tester ce produit : votre candidature est acceptée d’emblée.</p>}
      {campaign.perk_text && <p className="rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">Récompense pour les rapports validés : {campaign.perk_text}</p>}
      {campaign.target_profile && <p className="text-sm text-gray-600 dark:text-zinc-300"><span className="font-semibold">Profil recherché :</span> {campaign.target_profile}</p>}
      {(error || actionError) && <ErrorNote>{actionError ?? error}</ErrorNote>}

      {!application && (
        <div className={`${cardClass} space-y-4`}>
          <h2 className="font-semibold">Candidater</h2>
          {data.can_apply ? (
            <>
              <label className="block text-sm font-semibold">Message au créateur <span className="font-normal text-gray-500">(facultatif)</span>
                <textarea rows={3} maxLength={500} value={motivation} onChange={(e) => setMotivation(e.target.value)} placeholder="Pourquoi ce produit vous intéresse, votre expérience du sujet…" className={inputClass} />
              </label>
              <button disabled={busy} onClick={() => act(`/api/testing/tester/campaigns/${id}/apply`, { motivation, invite })} className={primaryButton}>{busy ? 'Envoi…' : data.invited ? 'Rejoindre ce test' : 'Envoyer ma candidature'}</button>
            </>
          ) : <p className="text-sm text-amber-700 dark:text-amber-400">{data.reason ?? 'Candidature impossible pour le moment.'}</p>}
        </div>
      )}

      {status === 'applied' && <div className={cardClass}><p className="text-sm text-gray-600 dark:text-zinc-300">Candidature envoyée le {formatDate(application?.created_at)}. Le créateur vous répondra bientôt : cette page se met à jour automatiquement.</p></div>}
      {status === 'rejected' && <div className={cardClass}><p className="text-sm text-gray-600 dark:text-zinc-300">Votre candidature n’a pas été retenue pour cette campagne. D’autres missions vous attendent dans le catalogue.</p></div>}

      <div className={cardClass}>
        <h2 className="font-semibold">Tâches à tester</h2>
        <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm">
          {tasks.map((t) => <li key={t.id}><span className="font-medium text-gray-900 dark:text-zinc-100">{t.title}</span>{unlocked && t.instructions && <p className="mt-0.5 text-gray-600 dark:text-zinc-300">{t.instructions}</p>}</li>)}
        </ol>
        {!unlocked && <p className="mt-3 text-xs text-gray-500">Les consignes détaillées et l’adresse du produit sont visibles après acceptation.</p>}
      </div>

      {unlocked && (
        <div className={`${cardClass} space-y-3`}>
          <h2 className="font-semibold">Accès au produit</h2>
          <p className="text-sm"><a href={campaign.saas_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#ee6018] underline">{campaign.saas_url}</a> <span className="text-gray-500">(s’ouvre dans un nouvel onglet, puis revenez ici pour votre rapport)</span></p>
          {campaign.demo_access && <p className="whitespace-pre-line rounded-lg bg-gray-50 p-3 text-sm dark:bg-white/[0.04]"><span className="font-semibold">Accès de démonstration :</span> {campaign.demo_access}</p>}
          <p className="text-xs text-gray-500">N’utilisez jamais de vraies données personnelles ou sensibles pendant un test.</p>
        </div>
      )}

      {status === 'accepted' && (
        <div className={cardClass}><p className="mb-3 text-sm text-gray-600 dark:text-zinc-300">Vous avez été accepté. Démarrez la mission quand vous êtes prêt.</p><button disabled={busy} onClick={() => act(`/api/testing/tester/applications/${application!.id}/start`)} className={primaryButton}>{busy ? '…' : 'Démarrer la mission'}</button></div>
      )}

      {status === 'in_progress' && application && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Votre rapport</h2>
          <ReportForm applicationId={application.id} tasks={tasks} defaults={{ browser: profile.data?.profile?.browsers?.[0] ?? '', device: profile.data?.profile?.devices?.[0] ?? '' }} onSent={reload} />
        </div>
      )}

      {status === 'validated' && campaign.perk_reveal && (
        <div className={`${cardClass} space-y-2 !border-emerald-300 !bg-emerald-50 dark:!bg-emerald-500/10`}>
          <h2 className="font-semibold text-emerald-900 dark:text-emerald-200">Votre récompense</h2>
          <p className="select-all break-all text-sm font-medium text-emerald-900 dark:text-emerald-100">{campaign.perk_reveal}</p>
        </div>
      )}

      {(status === 'submitted' || status === 'validated' || status === 'flagged') && (
        <div className={cardClass}>
          <h2 className="font-semibold">Rapport envoyé</h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-zinc-300">
            {status === 'submitted' && 'Merci ! Le créateur va examiner votre rapport. Sans réponse de sa part sous 7 jours, il est validé automatiquement.'}
            {status === 'validated' && 'Votre rapport a été validé : il compte pour votre progression de grade.'}
            {status === 'validated' && !campaign.perk_reveal && campaign.perk_text && ' Le créateur vous remettra votre récompense directement.'}
            {status === 'flagged' && `Votre rapport a été signalé${report?.flag_reason ? ` : ${report.flag_reason}` : ''}. Soignez les descriptions pour vos prochains rapports.`}
          </p>
        </div>
      )}
    </section>
  )
}
