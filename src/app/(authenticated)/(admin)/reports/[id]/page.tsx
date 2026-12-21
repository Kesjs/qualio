/**
 * Page: Détail d'un Rapport (Admin)
 * Page de validation/flagging d'un rapport par un admin
 */

'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, CheckCircle, Flag } from 'lucide-react'
import { PageHeader } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils'

export default function AdminReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [reportId, setReportId] = useState('')
  const [report, setReport] = useState<any>(null)
  const [tasks, setTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [flagReason, setFlagReason] = useState('')
  const router = useRouter()

  useEffect(() => {
    const initData = async () => {
      const p = await params
      setReportId(p.id)

      const supabase = getSupabaseBrowserClient()

      // Get report
      const { data: reportData } = await supabase
        .from('test_reports')
        .select(
          `
          *,
          application:campaign_applications(
            campaign:campaigns(name),
            tester:auth.users(id, email),
            tester_profile:tester_profiles(display_name, grade, reliability_points, validated_reports, flagged_reports)
          ),
          tasks:test_report_tasks(*)
        `
        )
        .eq('id', p.id)
        .single()

      setReport(reportData)

      if (reportData?.tasks) {
        setTasks(reportData.tasks)
      }
    }

    initData()
  }, [params])

  async function handleValidate() {
    setLoading(true)
    const supabase = getSupabaseBrowserClient()

    try {
      const { error } = await supabase
        .from('test_reports')
        .update({
          validation_status: 'validated',
          validated_at: new Date(),
          validated_by: 'admin',
        })
        .eq('id', reportId)

      if (error) {
        toast.error('Erreur lors de la validation')
        return
      }

      toast.success('Rapport validé!')
      router.push('/admin/reports')
    } catch (error) {
      toast.error('Une erreur est survenue')
    } finally {
      setLoading(false)
    }
  }

  async function handleFlag() {
    if (!flagReason.trim()) {
      toast.error('Veuillez indiquer la raison du flagging')
      return
    }

    setLoading(true)
    const supabase = getSupabaseBrowserClient()

    try {
      const { error } = await supabase
        .from('test_reports')
        .update({
          validation_status: 'flagged',
          validated_at: new Date(),
          validated_by: 'admin',
          flag_reason: flagReason,
        })
        .eq('id', reportId)

      if (error) {
        toast.error('Erreur lors du flagging')
        return
      }

      toast.success('Rapport flaggé!')
      router.push('/admin/reports')
    } catch (error) {
      toast.error('Une erreur est survenue')
    } finally {
      setLoading(false)
    }
  }

  if (!report) return null

  const testerProfile = report.application?.tester_profile
  const testerEmail = report.application?.tester?.email
  const campaignName = report.application?.campaign?.name

  const statusColor: Record<string, string> = {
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
          href="/admin/reports"
          className="text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-ink-primary">Validation du Rapport</h1>
          <p className="text-sm text-ink-secondary mt-1">
            {campaignName} • {testerProfile?.display_name}
          </p>
        </div>
        <span
          className={`text-xs font-semibold px-3 py-1 rounded-full ${
            statusColor[report.validation_status] || 'bg-gray-100'
          }`}
        >
          {report.validation_status.toUpperCase()}
        </span>
      </div>

      {/* Stats testeur */}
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
          icon={CheckCircle}
          description="Points de confiance"
        />
      </section>

      {/* Contenu */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Rapport */}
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
                <p className="text-sm text-ink-primary whitespace-pre-wrap">
                  {report.general_impression || '(non rempli)'}
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                  Intérêt contact
                </label>
                <p className="text-sm text-ink-primary">
                  {report.interest} {report.contact_consent && '✓ Consentement donné'}
                </p>
              </div>
            </div>
          </div>

          {/* Résultats des tâches */}
          {tasks.length > 0 && (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <h2 className="text-lg font-semibold mb-4">Résultats des tâches ({tasks.length})</h2>
              <div className="space-y-4">
                {tasks.map((task, idx) => (
                  <div key={task.id} className="p-4 rounded-lg border border-border bg-surface">
                    <div className="flex items-start justify-between mb-3">
                      <p className="font-semibold text-ink-primary">Tâche {idx + 1}</p>
                      <span
                        className={`text-xs font-semibold px-2 py-1 rounded ${
                          taskResultColor[task.result] || 'bg-gray-100'
                        }`}
                      >
                        {task.result.toUpperCase()}
                      </span>
                    </div>

                    {task.difficulty && (
                      <div className="mb-3 text-sm">
                        <label className="text-xs font-semibold text-ink-secondary">
                          Difficulté: {task.difficulty}/5
                        </label>
                      </div>
                    )}

                    {task.issues && (
                      <div className="mb-3">
                        <label className="text-xs font-semibold text-ink-secondary block mb-1">
                          Problèmes:
                        </label>
                        <p className="text-sm text-ink-primary">{task.issues}</p>
                      </div>
                    )}

                    {task.expected && task.actual && (
                      <div className="mb-3 grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-ink-secondary block mb-1">
                            Attendu:
                          </label>
                          <p className="text-sm text-ink-primary">{task.expected}</p>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-ink-secondary block mb-1">
                            Réel:
                          </label>
                          <p className="text-sm text-ink-primary">{task.actual}</p>
                        </div>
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
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Infos testeur */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Profil du Testeur</h2>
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
                <label className="text-xs font-semibold text-ink-secondary">Points de fiabilité</label>
                <p className="text-ink-primary">{testerProfile?.reliability_points || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-6">
          {report.validation_status === 'pending' ? (
            <>
              {/* Valider */}
              <div className="rounded-lg border border-green-200 bg-green-50 p-6">
                <h2 className="text-lg font-semibold mb-4 text-green-900">Validation</h2>
                <button
                  onClick={handleValidate}
                  disabled={loading}
                  className="w-full px-4 py-2 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 disabled:opacity-50"
                >
                  <CheckCircle className="h-4 w-4 inline mr-2" />
                  Valider le rapport
                </button>
              </div>

              {/* Flagger */}
              <div className="rounded-lg border border-red-200 bg-red-50 p-6">
                <h2 className="text-lg font-semibold mb-4 text-red-900">Flagging</h2>
                <div className="space-y-3">
                  <textarea
                    value={flagReason}
                    onChange={(e) => setFlagReason(e.target.value)}
                    placeholder="Raison du flagging (qualité insuffisante, contenu problématique, etc.)..."
                    className="w-full px-3 py-2 rounded-lg border border-red-200 bg-white text-ink-primary placeholder:text-ink-secondary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-600"
                    rows={3}
                  />
                  <button
                    onClick={handleFlag}
                    disabled={loading || !flagReason.trim()}
                    className="w-full px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 disabled:opacity-50"
                  >
                    <Flag className="h-4 w-4 inline mr-2" />
                    Flagger le rapport
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <div className={`text-center py-6 ${
                report.validation_status === 'validated' ? 'text-green-700' : 'text-red-700'
              }`}>
                {report.validation_status === 'validated' ? (
                  <>
                    <CheckCircle className="h-12 w-12 mx-auto mb-3" />
                    <p className="font-semibold">Validé</p>
                    <p className="text-sm">{formatDate(report.validated_at)}</p>
                  </>
                ) : (
                  <>
                    <Flag className="h-12 w-12 mx-auto mb-3" />
                    <p className="font-semibold">Flaggé</p>
                    {report.flag_reason && (
                      <p className="text-sm mt-2">{report.flag_reason}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Checklist */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Vérification</h2>
            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-ink-secondary">Réponses pertinentes</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-ink-secondary">Pas de spam</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-ink-secondary">Pas de contenu offensant</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded" />
                <span className="text-ink-secondary">Détails suffisants</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded" />
                <span className="text-ink-secondary">Preuves fournies si nécessaire</span>
              </label>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
