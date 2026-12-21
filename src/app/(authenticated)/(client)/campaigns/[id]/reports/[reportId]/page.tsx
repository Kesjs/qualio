/**
 * Page: Détail d'un Rapport de Test (Client)
 * Affiche les réponses du testeur et permet la validation/flagging
 */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Flag, CheckCircle, MessageSquare } from 'lucide-react'
import { PageHeader } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { btnPrimary, btnSecondary, btnDanger } from '@/lib/ui'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string; reportId: string }>
}) {
  const { id, reportId } = await params
  const supabase = await getSupabaseServerClient()

  // Récupérer l'utilisateur
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Vérifier que c'est bien la campagne du client
  const { data: campaign } = await supabase
    .from('campaigns')
    .select('id, name')
    .eq('id', id)
    .eq('creator_id', user.id)
    .single()

  if (!campaign) {
    notFound()
  }

  // Récupérer le rapport
  const { data: report } = await supabase
    .from('test_reports')
    .select(
      `
      *,
      application:campaign_applications(
        tester:auth.users(id, email),
        tester_profile:tester_profiles(display_name, grade, reliability_points, validated_reports, flagged_reports)
      ),
      tasks:test_report_tasks(*)
    `
    )
    .eq('id', reportId)
    .eq('campaign_id', id)
    .single()

  if (!report) {
    notFound()
  }

  const testerProfile = report.application?.tester_profile
  const testerEmail = report.application?.tester?.email

  const validationStatusColor: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    validated: 'bg-green-100 text-green-700',
    flagged: 'bg-red-100 text-red-700',
  }

  const taskResultColor: Record<string, string> = {
    success: 'bg-green-100 text-green-700',
    difficult: 'bg-orange-100 text-orange-700',
    impossible: 'bg-red-100 text-red-700',
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href={`/client/campaigns/${id}`}
          className="text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-ink-primary">Rapport de Test</h1>
          <p className="text-sm text-ink-secondary mt-1">Campagne: {campaign.name}</p>
        </div>
        <span
          className={`text-xs font-semibold px-3 py-1 rounded-full ${
            validationStatusColor[report.validation_status] || 'bg-gray-100'
          }`}
        >
          {report.validation_status.toUpperCase()}
        </span>
      </div>

      {/* Profil du testeur */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Testeur"
          value={testerProfile?.display_name || 'Anonyme'}
          icon={CheckCircle}
          description={`${testerProfile?.grade || 'explorer'} grade`}
        />
        <StatsCard
          title="Rapports validés"
          value={testerProfile?.validated_reports || 0}
          icon={CheckCircle}
          description="Au total"
        />
        <StatsCard
          title="Rapports flaggés"
          value={testerProfile?.flagged_reports || 0}
          icon={Flag}
          description="Au total"
        />
        <StatsCard
          title="Crédibilité"
          value={`${testerProfile?.reliability_points || 0}pts`}
          icon={MessageSquare}
          description="Points de confiance"
        />
      </section>

      {/* Contenu du rapport */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Rapport principal */}
        <div className="lg:col-span-2 space-y-6">
          {/* Vue d'ensemble */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Vue d'ensemble</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-ink-secondary uppercase">
                  Rating global
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-3xl font-bold text-brand">{report.overall_rating || '—'}</span>
                  <span className="text-ink-secondary">/ 5</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                  Navigateur & Appareil
                </label>
                <p className="text-sm text-ink-primary">
                  {report.browser} sur {report.device}
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                  Ce qu'il a aimé
                </label>
                <p className="text-sm text-ink-primary">{report.liked || '(non rempli)'}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                  Impression générale
                </label>
                <p className="text-sm text-ink-primary">{report.general_impression || '(non rempli)'}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                  Intérêt pour contact
                </label>
                <p className="text-sm text-ink-primary">
                  {report.interest} {report.contact_consent && '✓ Consentement donné'}
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                  Soumis le
                </label>
                <p className="text-sm text-ink-primary">{formatDate(report.created_at)}</p>
              </div>
            </div>
          </div>

          {/* Résultats des tâches */}
          {report.tasks && report.tasks.length > 0 && (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <h2 className="text-lg font-semibold mb-4">Résultats des tâches</h2>
              <div className="space-y-4">
                {report.tasks.map((task, index) => (
                  <div key={task.id} className="p-4 rounded-lg border border-border bg-surface">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-ink-primary">Tâche {index + 1}</p>
                        <p className="text-sm text-ink-secondary">Résultat: </p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2 py-1 rounded ${
                          taskResultColor[task.result] || 'bg-gray-100'
                        }`}
                      >
                        {task.result.toUpperCase()}
                      </span>
                    </div>

                    {task.difficulty && (
                      <div className="mb-3">
                        <label className="text-xs font-semibold text-ink-secondary">
                          Difficulté: {task.difficulty}/5
                        </label>
                      </div>
                    )}

                    {task.issues && (
                      <div className="mb-3">
                        <label className="text-xs font-semibold text-ink-secondary block mb-1">
                          Problèmes rencontrés:
                        </label>
                        <p className="text-sm text-ink-primary">{task.issues}</p>
                      </div>
                    )}

                    {task.repro_steps && (
                      <div className="mb-3">
                        <label className="text-xs font-semibold text-ink-secondary block mb-1">
                          Étapes de reproduction:
                        </label>
                        <p className="text-sm text-ink-primary whitespace-pre-wrap">{task.repro_steps}</p>
                      </div>
                    )}

                    {task.expected && (
                      <div className="mb-3">
                        <label className="text-xs font-semibold text-ink-secondary block mb-1">
                          Résultat attendu:
                        </label>
                        <p className="text-sm text-ink-primary">{task.expected}</p>
                      </div>
                    )}

                    {task.actual && (
                      <div className="mb-3">
                        <label className="text-xs font-semibold text-ink-secondary block mb-1">
                          Résultat réel:
                        </label>
                        <p className="text-sm text-ink-primary">{task.actual}</p>
                      </div>
                    )}

                    {task.suggestion && (
                      <div>
                        <label className="text-xs font-semibold text-ink-secondary block mb-1">
                          Suggestion:
                        </label>
                        <p className="text-sm text-ink-primary">{task.suggestion}</p>
                      </div>
                    )}

                    {task.attachment_url && (
                      <div className="mt-3">
                        <a
                          href={task.attachment_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-brand hover:underline"
                        >
                          📎 Pièce jointe
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-6">
          {/* Validation */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Validation</h2>
            {report.validation_status === 'pending' ? (
              <div className="space-y-3">
                <button className={btnPrimary + ' w-full justify-center'}>
                  <CheckCircle className="h-4 w-4" />
                  Valider
                </button>
                <button className={btnDanger + ' w-full justify-center'}>
                  <Flag className="h-4 w-4" />
                  Flagger
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-surface text-sm text-ink-secondary">
                <p className="font-medium text-ink-primary mb-1">
                  {report.validation_status === 'validated' ? '✓ Validé' : '✗ Flaggé'}
                </p>
                {report.validated_at && (
                  <p className="text-xs">{formatDate(report.validated_at)}</p>
                )}
                {report.validated_by && (
                  <p className="text-xs">Par: {report.validated_by}</p>
                )}
                {report.flag_reason && (
                  <p className="text-xs mt-2">Raison: {report.flag_reason}</p>
                )}
              </div>
            )}
          </div>

          {/* Infos testeur */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Profil du testeur</h2>
            <div className="space-y-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-ink-secondary">Email</label>
                <p className="text-ink-primary">{testerEmail}</p>
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-secondary">Grade</label>
                <p className="text-ink-primary capitalize">{testerProfile?.grade || 'explorer'}</p>
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-secondary">Rapports validés</label>
                <p className="text-ink-primary">{testerProfile?.validated_reports || 0}</p>
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-secondary">Points de fiabilité</label>
                <p className="text-ink-primary">{testerProfile?.reliability_points || 0}</p>
              </div>
            </div>
          </div>

          {/* Paiement */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Paiement</h2>
            <div className="p-3 rounded-lg bg-surface text-sm">
              <p className="text-ink-secondary">
                Sera payé après validation du rapport
              </p>
            </div>
            <button className={btnSecondary + ' w-full justify-center mt-4'}>
              Payer manuellement
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
