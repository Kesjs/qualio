import type { Metadata } from 'next'
import { getAdminContext } from '@/lib/admin/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { AdminTestingActions } from '@/components/admin/AdminTestingActions'
import { Badge, EmptyState, PageHeader } from '@/components/admin/ui'
import { CAMPAIGN_STATUSES, CAMPAIGN_STATUS_LABELS, CATEGORY_LABELS } from '@/lib/testing/constants'
import { GRADES, GRADE_LABELS } from '@/lib/testing/grades'

export const metadata: Metadata = { title: 'Campagnes de test' }
export const dynamic = 'force-dynamic'

const CARD = 'rounded-xl border border-gray-200/80 bg-white p-4 dark:border-white/[0.08] dark:bg-[#111216]'

async function count(client: any, table: string, filter?: (query: any) => any) {
  let query = client.from(table).select('*', { count: 'exact', head: true })
  if (filter) query = filter(query)
  const { count: total } = await query
  return total ?? 0
}

export default async function AdminCampaignsPage() {
  await getAdminContext()
  const client = getSupabaseAdminClient() as any

  const [pending, flagged, testers, campaignCounts, gradeCounts, reportsTotal, leadsTotal] = await Promise.all([
    client.from('campaigns').select('id, name, category, saas_url, description, testers_wanted, min_grade, visibility, created_at').eq('status', 'pending_review').order('created_at'),
    client.from('test_reports').select('id, flag_reason, created_at, tester_id, campaign:campaigns(name)').eq('validation_status', 'flagged').order('created_at', { ascending: false }).limit(50),
    client.from('tester_profiles').select('user_id, display_name, grade, reliability_points, validated_reports, flagged_reports, suspended_at').order('reliability_points', { ascending: false }).limit(50),
    Promise.all(CAMPAIGN_STATUSES.map(async (status) => [status, await count(client, 'campaigns', (q) => q.eq('status', status))] as const)),
    Promise.all(GRADES.map(async (grade) => [grade, await count(client, 'tester_profiles', (q) => q.eq('grade', grade))] as const)),
    count(client, 'test_reports'),
    count(client, 'test_reports', (q) => q.eq('contact_consent', true)),
  ])

  const pendingRows = (pending.data ?? []) as Array<{ id: string; name: string; category: string; saas_url: string; description: string; testers_wanted: number; min_grade: string; visibility: string; created_at: string }>
  const flaggedRows = (flagged.data ?? []) as Array<{ id: string; flag_reason: string | null; created_at: string; campaign: { name: string } | { name: string }[] | null }>
  const testerRows = (testers.data ?? []) as Array<{ user_id: string; display_name: string; grade: keyof typeof GRADE_LABELS; reliability_points: number; validated_reports: number; flagged_reports: number; suspended_at: string | null }>
  const activeCount = campaignCounts.find(([s]) => s === 'active')?.[1] ?? 0
  const completedCount = campaignCounts.find(([s]) => s === 'completed')?.[1] ?? 0

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader eyebrow="Plateforme de test" title="Campagnes de test" description="Modération des campagnes, signalements de rapports et suivi des testeurs." />

      <section aria-label="Statistiques" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className={CARD}><p className="text-xs text-gray-500">Campagnes en cours</p><p className="mt-1 text-2xl font-semibold">{activeCount}</p></div>
        <div className={CARD}><p className="text-xs text-gray-500">Taux de complétion</p><p className="mt-1 text-2xl font-semibold">{activeCount + completedCount ? Math.round((completedCount / (activeCount + completedCount)) * 100) : 0} %</p></div>
        <div className={CARD}><p className="text-xs text-gray-500">Rapports reçus</p><p className="mt-1 text-2xl font-semibold">{reportsTotal}</p></div>
        <div className={CARD}><p className="text-xs text-gray-500">Testeurs intéressés (leads)</p><p className="mt-1 text-2xl font-semibold">{leadsTotal}{reportsTotal ? <span className="ml-2 text-sm font-normal text-gray-500">({Math.round((leadsTotal / reportsTotal) * 100)} %)</span> : null}</p></div>
      </section>

      <section aria-label="Répartition" className="grid gap-3 md:grid-cols-2">
        <div className={CARD}><h2 className="text-sm font-semibold">Campagnes par statut</h2><ul className="mt-3 flex flex-wrap gap-2">{campaignCounts.map(([status, total]) => <li key={status}><Badge>{CAMPAIGN_STATUS_LABELS[status]} : {total}</Badge></li>)}</ul></div>
        <div className={CARD}><h2 className="text-sm font-semibold">Testeurs par grade</h2><ul className="mt-3 flex flex-wrap gap-2">{gradeCounts.map(([grade, total]) => <li key={grade}><Badge>{GRADE_LABELS[grade]} : {total}</Badge></li>)}</ul></div>
      </section>

      <section aria-labelledby="moderation" className="space-y-3">
        <h2 id="moderation" className="text-lg font-semibold">À modérer ({pendingRows.length})</h2>
        {pendingRows.length === 0 ? <EmptyState title="Aucune campagne en attente" /> : pendingRows.map((c) => (
          <article key={c.id} className={`${CARD} space-y-3`}>
            <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{c.name}</h3><Badge>{CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category}</Badge>{c.visibility === 'private' && <Badge tone="accent">Bêta privée</Badge>}</div>
            <p className="text-sm text-gray-600 dark:text-zinc-300">{c.description}</p>
            <p className="break-all text-xs text-gray-500">{c.saas_url} · {c.testers_wanted} testeur(s) · grade minimum : {GRADE_LABELS[c.min_grade as keyof typeof GRADE_LABELS] ?? c.min_grade}</p>
            <p className="text-xs text-gray-500">À vérifier : lien fonctionnel, pas de demande de données sensibles, produit légitime.</p>
            <AdminTestingActions kind="campaign" id={c.id} />
          </article>
        ))}
      </section>

      <section aria-labelledby="signalements" className="space-y-3">
        <h2 id="signalements" className="text-lg font-semibold">Rapports signalés ({flaggedRows.length})</h2>
        {flaggedRows.length === 0 ? <EmptyState title="Aucun signalement" /> : flaggedRows.map((r) => {
          const campaign = Array.isArray(r.campaign) ? r.campaign[0] : r.campaign
          return (
            <article key={r.id} className={`${CARD} space-y-2`}>
              <p className="text-sm font-semibold">{campaign?.name ?? 'Campagne'}</p>
              <p className="text-sm text-gray-600 dark:text-zinc-300">Motif : {r.flag_reason ?? '—'}</p>
              <AdminTestingActions kind="report" id={r.id} />
            </article>
          )
        })}
      </section>

      <section aria-labelledby="testeurs" className="space-y-3">
        <h2 id="testeurs" className="text-lg font-semibold">Testeurs ({testerRows.length})</h2>
        {testerRows.length === 0 ? <EmptyState title="Aucun testeur inscrit" /> : (
          <ul className="space-y-2">
            {testerRows.map((t) => (
              <li key={t.user_id} className={`${CARD} flex flex-wrap items-center justify-between gap-3`}>
                <div><p className="text-sm font-semibold">{t.display_name} {t.suspended_at && <Badge tone="danger">Suspendu</Badge>}</p><p className="text-xs text-gray-500">{GRADE_LABELS[t.grade]} · {t.validated_reports} validé(s) · {t.flagged_reports} signalé(s) · {t.reliability_points} pts</p></div>
                <AdminTestingActions kind="tester" id={t.user_id} suspended={Boolean(t.suspended_at)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
