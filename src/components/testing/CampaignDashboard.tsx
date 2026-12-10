'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { INTEREST_LABELS, TASK_RESULT_LABELS, type ApplicationStatus, type CampaignStatus, type Interest, type TaskResult } from '@/lib/testing/constants'
import { isCampaignEditable } from '@/lib/testing/campaign'
import type { ValidationSummary } from '@/lib/testing/validation-report'
import { GradeBadge, ApplicationStatusBadge, Badge, CampaignStatusBadge, ErrorNote, Loading, PageHeader, cardClass, formatDate, inputClass, primaryButton, secondaryButton, sendJson, useApi } from './ui'

type Tester = { display_name: string; grade: any; digital_level: string; devices: string[]; browsers: string[]; specializations: string[]; validated_reports: number } | null
type Detail = {
  campaign: { id: string; name: string; status: CampaignStatus; rejection_reason: string | null; saas_url: string; testers_wanted: number; perk_text: string | null; published_at: string | null; invite_token: string }
  tasks: Array<{ id: string; title: string }>
  applications: Array<{ id: string; status: ApplicationStatus; motivation: string | null; created_at: string; tester: Tester }>
  reports: Array<{
    id: string; browser: string; device: string; overall_rating: number | null; liked: string | null; general_impression: string | null; interest: Interest; validation_status: 'pending' | 'validated' | 'flagged'
    validated_by: string | null; flag_reason: string | null; created_at: string; tester: Tester
    tasks: Array<{ task_id: string; result: TaskResult; difficulty: number | null; issues: string | null; repro_steps: string | null; expected: string | null; actual: string | null; suggestion: string | null; attachment_url: string | null }>
  }>
  validation: { summary: ValidationSummary; narrative: { summary: string; priorities: string[]; source: string } | null; reports_count: number; recommendations_created: number; generated_at: string } | null
  plan: { id: string; label: string; aiValidationReport: boolean; leadsExport: boolean }
  leads: { count: number; items: Array<{ report_id: string; tester: Tester; interest: Interest }> }
}

const SEAT = ['accepted', 'in_progress', 'submitted', 'validated', 'flagged']
const TABS = [['candidatures', 'Candidatures'], ['rapports', 'Rapports'], ['validation', 'Rapport de validation'], ['leads', 'Testeurs intéressés']] as const

export function CampaignDashboard({ id }: { id: string }) {
  const router = useRouter()
  const { data, error, loading, reload } = useApi<Detail>(`/api/testing/campaigns/${id}`, 15_000)
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('candidatures')
  const [busy, setBusy] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  async function run(key: string, url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown, after?: () => void) {
    setBusy(key)
    setActionError(null)
    const result = await sendJson(url, method, body)
    setBusy(null)
    if (!result.ok) setActionError(result.error)
    else after?.()
    reload()
    return result
  }

  if (loading && !data) return <Loading />
  if (!data) return <div className="space-y-4"><ErrorNote>{error ?? 'Campagne introuvable.'}</ErrorNote><Link href="/dashboard/campaigns" className={secondaryButton}>Retour aux campagnes</Link></div>

  const { campaign, applications, reports, tasks } = data
  const status = campaign.status
  const seats = applications.filter((a) => SEAT.includes(a.status)).length
  const started = applications.filter((a) => ['in_progress', 'submitted', 'validated', 'flagged'].includes(a.status)).length
  const finished = reports.length
  const problems = reports.filter((r) => r.validation_status !== 'flagged').reduce((sum, r) => sum + r.tasks.filter((t) => t.result !== 'success').length, 0)
  const metrics: Array<[string, number]> = [['Candidatures', applications.length], ['Acceptés', seats], ['Tests commencés', started], ['Tests terminés', finished], ['Rapports reçus', reports.length], ['Problèmes signalés', problems], ['Testeurs intéressés', data.leads.count]]
  const patch = (action: string, key = action) => run(key, `/api/testing/campaigns/${id}`, 'PATCH', { action })

  return (
    <section className="space-y-6 pb-16">
      <PageHeader eyebrow="Campagne de test" title={campaign.name} subtitle={campaign.saas_url} action={<CampaignStatusBadge status={status} />} />
      {status === 'rejected' && campaign.rejection_reason && <ErrorNote>Campagne refusée en modération : {campaign.rejection_reason}</ErrorNote>}
      {status === 'pending_review' && <p role="status" className="rounded-lg bg-orange-50 p-3 text-sm text-orange-900 dark:bg-orange-500/10 dark:text-orange-200">Votre campagne est en cours de modération. Elle sera visible des testeurs dès son approbation.</p>}
      {(error || actionError) && <ErrorNote>{actionError ?? error}</ErrorNote>}

      <div className="flex flex-wrap gap-2">
        {isCampaignEditable(status) && <Link href={`/dashboard/campaigns/${id}/edit`} className={secondaryButton}>Modifier</Link>}
        {isCampaignEditable(status) && <button disabled={!!busy} onClick={() => patch('submit')} className={primaryButton}>{busy === 'submit' ? '…' : 'Envoyer en modération'}</button>}
        {status === 'pending_review' && <button disabled={!!busy} onClick={() => patch('withdraw')} className={secondaryButton}>Retirer de la modération</button>}
        {status === 'active' && <button disabled={!!busy} onClick={() => patch('pause')} className={secondaryButton}>Mettre en pause</button>}
        {status === 'paused' && <button disabled={!!busy} onClick={() => patch('resume')} className={primaryButton}>Reprendre</button>}
        {(status === 'active' || status === 'paused') && <button disabled={!!busy} onClick={() => { if (window.confirm('Terminer la campagne ? Les testeurs ne pourront plus envoyer de rapport.')) void patch('complete') }} className={secondaryButton}>Terminer</button>}
        {isCampaignEditable(status) && <button disabled={!!busy} onClick={() => { if (window.confirm('Supprimer définitivement cette campagne ?')) void run('delete', `/api/testing/campaigns/${id}`, 'DELETE', undefined, () => router.push('/dashboard/campaigns')) }} className="min-h-11 rounded-lg px-4 text-sm font-semibold text-red-600">Supprimer</button>}
      </div>

      {status !== 'completed' && <InviteCard token={campaign.invite_token} name={campaign.name} live={status === 'active'} busy={busy === 'invite'} onRegenerate={() => run('invite', `/api/testing/campaigns/${id}`, 'PATCH', { action: 'regenerate_invite' })} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map(([label, value]) => <div key={label} className={`${cardClass} !p-4`}><p className="text-xs text-gray-500 dark:text-zinc-400">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p></div>)}
      </div>

      <div role="tablist" aria-label="Sections de la campagne" className="flex gap-1 overflow-x-auto border-b border-gray-200/80 dark:border-white/[0.08]">
        {TABS.map(([key, label]) => <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`min-h-11 shrink-0 border-b-2 px-3 text-sm font-semibold ${tab === key ? 'border-[#ee6018] text-[#c2410c] dark:text-orange-400' : 'border-transparent text-gray-500 dark:text-zinc-400'}`}>{label}</button>)}
      </div>

      {tab === 'candidatures' && (
        <div className="space-y-3">
          {applications.length === 0 && <div className={cardClass}><p className="text-sm text-gray-600 dark:text-zinc-300">Aucune candidature pour le moment. Une fois la campagne en ligne, les testeurs peuvent candidater depuis leur catalogue.</p></div>}
          {applications.map((a) => (
            <div key={a.id} className={`${cardClass} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2"><p className="font-semibold">{a.tester?.display_name ?? 'Testeur'}</p>{a.tester && <GradeBadge grade={a.tester.grade} />}</div>
                <ApplicationStatusBadge status={a.status} />
              </div>
              {a.tester && <p className="text-xs text-gray-500 dark:text-zinc-400">{a.tester.validated_reports} rapport(s) validé(s) · {a.tester.devices.join(', ')} · {a.tester.browsers.join(', ')}</p>}
              {a.motivation && <p className="rounded-lg bg-gray-50 p-3 text-sm dark:bg-white/[0.04]">{a.motivation}</p>}
              {a.status === 'applied' && (
                <div className="flex gap-2">
                  <button disabled={!!busy} onClick={() => run(`acc-${a.id}`, `/api/testing/campaigns/${id}/applications/${a.id}`, 'PATCH', { action: 'accept' })} className={primaryButton}>Accepter</button>
                  <button disabled={!!busy} onClick={() => run(`rej-${a.id}`, `/api/testing/campaigns/${id}/applications/${a.id}`, 'PATCH', { action: 'reject' })} className={secondaryButton}>Refuser</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'rapports' && (
        <div className="space-y-3">
          {reports.length === 0 && <div className={cardClass}><p className="text-sm text-gray-600 dark:text-zinc-300">Aucun rapport reçu pour le moment.</p></div>}
          {reports.map((r) => <ReportCard key={r.id} report={r} tasks={tasks} busy={busy} onJudge={(action, reason) => run(`rep-${r.id}`, `/api/testing/reports/${r.id}`, 'PATCH', { action, reason })} />)}
        </div>
      )}

      {tab === 'validation' && <ValidationTab data={data} busy={busy === 'gen'} onGenerate={() => run('gen', `/api/testing/campaigns/${id}/validation-report`, 'POST')} />}

      {tab === 'leads' && (
        <div className={`${cardClass} space-y-4`}>
          <h2 className="font-semibold">{data.leads.count} testeur(s) intéressé(s)</h2>
          <p className="text-sm text-gray-600 dark:text-zinc-300">Seuls les testeurs qui ont choisi d’être recontactés apparaissent ici, avec leur consentement.</p>
          {data.plan.leadsExport ? (
            <>
              <ul className="divide-y divide-gray-200/80 dark:divide-white/[0.08]">{data.leads.items.map((l) => <li key={l.report_id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span className="font-medium">{l.tester?.display_name ?? 'Testeur'}</span><Badge tone="green">{INTEREST_LABELS[l.interest]}</Badge></li>)}</ul>
              {data.leads.count > 0 && <a href={`/api/testing/campaigns/${id}/leads`} className={secondaryButton}>Exporter en CSV (noms et e-mails)</a>}
            </>
          ) : (
            <p className="rounded-lg bg-orange-50 p-3 text-sm text-orange-900 dark:bg-orange-500/10 dark:text-orange-200">Les noms et e-mails des testeurs intéressés sont disponibles à partir du plan Pro. <Link href="/pricing" className="font-semibold underline">Voir les offres</Link></p>
          )}
        </div>
      )}
    </section>
  )
}

function ReportCard({ report, tasks, busy, onJudge }: { report: Detail['reports'][number]; tasks: Detail['tasks']; busy: string | null; onJudge: (action: 'validate' | 'flag', reason?: string) => Promise<unknown> }) {
  const [flagging, setFlagging] = useState(false)
  const [reason, setReason] = useState('')
  const title = (taskId: string) => tasks.find((t) => t.id === taskId)?.title ?? 'Tâche'
  return (
    <details className={`${cardClass} group`}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">{report.tester?.display_name ?? 'Testeur'} <span className="font-normal text-gray-500">· {formatDate(report.created_at)}</span></span>
        <span className="flex items-center gap-2">
          {report.overall_rating && <Badge>{report.overall_rating}/5</Badge>}
          <Badge tone={report.validation_status === 'validated' ? 'green' : report.validation_status === 'flagged' ? 'red' : 'orange'}>{report.validation_status === 'validated' ? 'Validé' : report.validation_status === 'flagged' ? 'Signalé' : 'À examiner'}</Badge>
        </span>
      </summary>
      <div className="mt-4 space-y-4 text-sm">
        <p className="text-xs text-gray-500">{report.browser} · {report.device}</p>
        {report.tasks.map((t) => (
          <div key={t.task_id} className="rounded-xl border border-gray-200/80 p-3 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{title(t.task_id)}</p><Badge tone={t.result === 'success' ? 'green' : t.result === 'difficult' ? 'orange' : 'red'}>{TASK_RESULT_LABELS[t.result]}</Badge></div>
            {t.difficulty && <p className="mt-1 text-xs text-gray-500">Difficulté {t.difficulty}/5</p>}
            {t.issues && <p className="mt-2"><span className="font-semibold">Problème :</span> {t.issues}</p>}
            {t.repro_steps && <p className="mt-1 whitespace-pre-line"><span className="font-semibold">Pour reproduire :</span> {t.repro_steps}</p>}
            {(t.expected || t.actual) && <p className="mt-1"><span className="font-semibold">Attendu :</span> {t.expected ?? '—'} · <span className="font-semibold">Obtenu :</span> {t.actual ?? '—'}</p>}
            {t.suggestion && <p className="mt-1"><span className="font-semibold">Suggestion :</span> {t.suggestion}</p>}
            {t.attachment_url && <p className="mt-1"><a href={t.attachment_url} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-[#ee6018] underline">Capture ou vidéo</a></p>}
          </div>
        ))}
        {report.liked && <p><span className="font-semibold">Apprécié :</span> {report.liked}</p>}
        {report.general_impression && <p><span className="font-semibold">Impression générale :</span> {report.general_impression}</p>}
        {report.validation_status === 'flagged' && report.flag_reason && <p className="text-red-700 dark:text-red-400">Motif du signalement : {report.flag_reason}</p>}
        {report.validation_status === 'pending' && (
          <div className="space-y-3 border-t border-gray-200/80 pt-3 dark:border-white/[0.08]">
            <p className="text-xs text-gray-500">Sans réponse de votre part, le rapport est validé automatiquement après 7 jours.</p>
            {!flagging ? (
              <div className="flex gap-2"><button disabled={!!busy} onClick={() => onJudge('validate')} className={primaryButton}>Valider comme utile</button><button onClick={() => setFlagging(true)} className={secondaryButton}>Signaler</button></div>
            ) : (
              <div className="space-y-2"><label className="block text-sm font-semibold">Motif du signalement<input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="Rapport vide, hors sujet…" className={inputClass} /></label><div className="flex gap-2"><button disabled={!!busy || reason.trim().length < 3} onClick={() => onJudge('flag', reason)} className={primaryButton}>Confirmer le signalement</button><button onClick={() => setFlagging(false)} className={secondaryButton}>Annuler</button></div></div>
            )}
          </div>
        )}
      </div>
    </details>
  )
}

function ValidationTab({ data, busy, onGenerate }: { data: Detail; busy: boolean; onGenerate: () => Promise<unknown> }) {
  const v = data.validation
  const summary = v?.summary
  return (
    <div className="space-y-4">
      <div className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
        <div><h2 className="font-semibold">Rapport final de validation</h2><p className="mt-1 text-sm text-gray-600 dark:text-zinc-300">{data.plan.aiValidationReport ? 'Synthèse rédigée par l’IA, taux de réussite par tâche et recommandations ajoutées à votre suivi.' : 'Taux de réussite par tâche et recommandations. La synthèse rédigée par l’IA est incluse à partir du plan Pro.'}</p></div>
        <button disabled={busy || data.reports.filter((r) => r.validation_status !== 'flagged').length === 0} onClick={() => onGenerate()} className={primaryButton}>{busy ? 'Analyse…' : v ? 'Mettre à jour le rapport' : 'Générer le rapport'}</button>
      </div>
      {!v && <p className="text-sm text-gray-500">Le rapport est disponible dès qu’un rapport de testeur a été reçu.</p>}
      {v && summary && (
        <>
          <p className="text-xs text-gray-500">Généré le {formatDate(v.generated_at)} à partir de {v.reports_count} rapport(s). Les rapports signalés sont exclus.</p>
          {summary.lowSample && <p role="note" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">Échantillon réduit : moins de 5 rapports. Lisez ces résultats comme des indices, pas comme des certitudes.</p>}
          <div className={`${cardClass} space-y-3`}>
            <div className="flex flex-wrap gap-6"><div><p className="text-xs text-gray-500">Réussite globale</p><p className="text-3xl font-semibold">{summary.overallSuccessRate} %</p></div>{summary.avgRating !== null && <div><p className="text-xs text-gray-500">Note moyenne</p><p className="text-3xl font-semibold">{summary.avgRating}/5</p></div>}</div>
            {v.narrative && <p className="text-sm leading-6">{v.narrative.summary}</p>}
            {v.narrative && v.narrative.priorities.length > 0 && <div><p className="text-sm font-semibold">À traiter en priorité</p><ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">{v.narrative.priorities.map((p) => <li key={p}>{p}</li>)}</ol></div>}
            {v.recommendations_created > 0 && <p className="text-sm"><Link href="/dashboard" className="font-semibold text-[#ee6018] underline">{v.recommendations_created} recommandation(s) ajoutée(s) à votre suivi « Cette semaine »</Link></p>}
          </div>
          <div className={`${cardClass} space-y-4`}>
            <h3 className="font-semibold">Réussite par tâche</h3>
            {summary.taskStats.map((t) => (
              <div key={t.taskId}>
                <div className="flex items-center justify-between gap-2 text-sm"><span className="font-medium">{t.title}</span><span className="flex items-center gap-2">{t.severity && <Badge tone={t.severity === 'high' ? 'red' : t.severity === 'medium' ? 'orange' : 'gray'}>{t.severity === 'high' ? 'Prioritaire' : t.severity === 'medium' ? 'À surveiller' : 'Mineur'}</Badge>}<span className="font-semibold">{t.successRate} %</span></span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.08]" role="img" aria-label={`${t.successRate} % de réussite`}><div className="h-full rounded-full bg-[#ee6018]" style={{ width: `${t.successRate}%` }} /></div>
                <p className="mt-1 text-xs text-gray-500">{t.success} réussi · {t.difficult} avec difficulté · {t.impossible} impossible</p>
                {t.issues.length > 0 && <ul className="mt-1 list-disc pl-5 text-xs text-gray-600 dark:text-zinc-300">{t.issues.map((i) => <li key={i}>{i}</li>)}</ul>}
              </div>
            ))}
          </div>
          {(summary.liked.length > 0 || summary.impressions.length > 0) && (
            <div className={`${cardClass} space-y-3 text-sm`}>
              {summary.liked.length > 0 && <div><h3 className="font-semibold">Ce qui a plu</h3><ul className="mt-1 list-disc pl-5">{summary.liked.map((l) => <li key={l}>{l}</li>)}</ul></div>}
              {summary.impressions.length > 0 && <div><h3 className="font-semibold">Impressions générales</h3><ul className="mt-1 list-disc pl-5">{summary.impressions.map((l) => <li key={l}>{l}</li>)}</ul></div>}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function InviteCard({ token, name, live, busy, onRegenerate }: { token: string; name: string; live: boolean; busy: boolean; onRegenerate: () => Promise<unknown> }) {
  const [copied, setCopied] = useState(false)
  const url = typeof window === 'undefined' ? `/test/${token}` : `${window.location.origin}/test/${token}`
  const message = `Je lance une campagne de test pour « ${name} ». Votre avis m’aiderait beaucoup, ça prend environ 15 minutes : ${url}`
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copiez ce lien :', url)
    }
  }
  return (
    <div className={`${cardClass} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Inviter vos propres testeurs</h2>{!live && <Badge tone="orange">Actif dès la mise en ligne</Badge>}</div>
      <p className="text-sm text-gray-600 dark:text-zinc-300">Envoyez ce lien à vos amis, clients ou à votre communauté. Ils sont acceptés d’emblée et leurs rapports arrivent ici, sans attendre le catalogue.</p>
      <input readOnly aria-label="Lien d’invitation" value={url} onFocus={(e) => e.currentTarget.select()} className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/[0.04]" />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={primaryButton}>{copied ? 'Lien copié' : 'Copier le lien'}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={secondaryButton}>Partager sur WhatsApp</a>
        <button type="button" disabled={busy} onClick={() => { if (window.confirm('Régénérer le lien ? L’ancien lien cessera de fonctionner.')) void onRegenerate() }} className="min-h-11 rounded-lg px-4 text-sm font-semibold text-gray-500">Régénérer</button>
      </div>
    </div>
  )
}
