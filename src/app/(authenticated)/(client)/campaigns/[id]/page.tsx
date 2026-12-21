/**
 * Page: Détail d'une Campagne (Client)
 * Affiche les informations complètes d'une campagne, les testeurs, et les rapports
 */

import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, Edit, Download, Trash2, CheckCircle, AlertCircle, Clock } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { btnPrimary, btnSecondary, btnDanger } from '@/lib/ui'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { formatCurrency, formatDate } from '@/lib/utils'

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await getSupabaseServerClient()

  // Récupérer l'utilisateur
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Récupérer la campagne
  const { data: campaign } = await supabase
    .from('campaigns')
    .select('*')
    .eq('id', id)
    .eq('creator_id', user.id)
    .single()

  if (!campaign) {
    notFound()
  }

  // Récupérer les candidatures
  const { data: applications } = await supabase
    .from('campaign_applications')
    .select(
      `
      *,
      tester:auth.users(id, email),
      tester_profile:tester_profiles(display_name, grade, reliability_points)
    `
    )
    .eq('campaign_id', id)
    .order('created_at', { ascending: false })

  // Récupérer les rapports
  const { data: reports } = await supabase
    .from('test_reports')
    .select(
      `
      *,
      application:campaign_applications(
        tester:auth.users(id, email),
        tester_profile:tester_profiles(display_name, grade)
      )
    `
    )
    .eq('campaign_id', id)
    .order('created_at', { ascending: false })

  // Récupérer les tâches
  const { data: tasks } = await supabase
    .from('campaign_tasks')
    .select('*')
    .eq('campaign_id', id)
    .order('position', { ascending: true })

  // Stats
  const applied = applications?.length || 0
  const accepted = applications?.filter((a) => a.status === 'accepted').length || 0
  const submitted = reports?.length || 0
  const validated = reports?.filter((r) => r.validation_status === 'validated').length || 0
  const flagged = reports?.filter((r) => r.validation_status === 'flagged').length || 0

  // Budget calculé
  const budgetSpent = submitted * campaign.perk_text // Rough estimate
  const budgetRemaining = (campaign.testers_wanted * campaign.perk_text) - budgetSpent

  const statusColor: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-700',
    pending_review: 'bg-yellow-100 text-yellow-700',
    active: 'bg-green-100 text-green-700',
    paused: 'bg-orange-100 text-orange-700',
    completed: 'bg-blue-100 text-blue-700',
    rejected: 'bg-red-100 text-red-700',
  }

  return (
    <div className="space-y-8">
      {/* Header avec retour */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/client/campaigns" className="text-ink-secondary hover:text-ink-primary">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-ink-primary">{campaign.name}</h1>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${statusColor[campaign.status] || 'bg-gray-100'}`}>
              {campaign.status.replace(/_/g, ' ').toUpperCase()}
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">{campaign.description}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/client/campaigns/${id}/edit`} className={btnSecondary}>
            <Edit className="h-4 w-4" />
          </Link>
          <button className={btnDanger}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Stats de la campagne */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          title="Testeurs voulus"
          value={campaign.testers_wanted}
          icon={Clock}
          description="Inscriptions attendues"
        />
        <StatsCard
          title="Candidatures"
          value={applied}
          icon={Clock}
          description={`${accepted} acceptées`}
        />
        <StatsCard
          title="Rapports"
          value={submitted}
          icon={CheckCircle}
          description={`${validated} validés`}
        />
        <StatsCard
          title="Flaggés"
          value={flagged}
          icon={AlertCircle}
          description="À vérifier"
        />
        <StatsCard
          title="Budget restant"
          value={formatCurrency(budgetRemaining || 0)}
          icon={Clock}
          description="Disponible"
        />
      </section>

      {/* Détails de la campagne */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Informations principales */}
        <div className="lg:col-span-2 space-y-6">
          {/* Vue d'ensemble */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Vue d'ensemble</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-secondary">Créée le:</span>
                <span className="font-medium text-ink-primary">{formatDate(campaign.created_at)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Statut:</span>
                <span className="font-medium text-ink-primary">{campaign.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Catégorie:</span>
                <span className="font-medium text-ink-primary">{campaign.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">URL SaaS:</span>
                <a href={campaign.saas_url} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">
                  {campaign.saas_url}
                </a>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Récompense par testeur:</span>
                <span className="font-medium text-ink-primary">{campaign.perk_text}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Profil cible:</span>
                <span className="font-medium text-ink-primary">{campaign.target_profile || 'Tous les testeurs'}</span>
              </div>
            </div>
          </div>

          {/* Tâches de la campagne */}
          {tasks && tasks.length > 0 && (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <h2 className="text-lg font-semibold mb-4">Tâches de test</h2>
              <div className="space-y-3">
                {tasks.map((task, index) => (
                  <div key={task.id} className="flex gap-3 p-3 rounded border border-border bg-surface">
                    <span className="font-semibold text-brand bg-brand/10 w-8 h-8 rounded flex items-center justify-center text-sm flex-shrink-0">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="font-medium text-ink-primary">{task.title}</p>
                      {task.instructions && (
                        <p className="text-sm text-ink-secondary mt-1">{task.instructions}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rapports soumis */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Rapports soumis ({submitted})</h2>
              {submitted > 0 && (
                <button className={btnSecondary}>
                  <Download className="h-4 w-4" />
                  Exporter
                </button>
              )}
            </div>

            {!reports || reports.length === 0 ? (
              <Empty title="Aucun rapport reçu">Attendez que les testeurs soumettent leurs rapports</Empty>
            ) : (
              <div className="space-y-3">
                {reports.map((report) => (
                  <Link
                    key={report.id}
                    href={`/client/campaigns/${id}/reports/${report.id}`}
                    className="block p-4 rounded-lg border border-border hover:bg-elevated transition"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-semibold text-ink-primary">
                          {report.application?.tester_profile?.display_name || 'Testeur anonyme'}
                        </h3>
                        <p className="text-xs text-ink-secondary mt-1">
                          Soumis le {formatDate(report.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {report.overall_rating && (
                          <span className="text-sm font-semibold text-brand">
                            {report.overall_rating}★ / 5
                          </span>
                        )}
                        <span className={`text-xs font-semibold px-2 py-1 rounded ${
                          report.validation_status === 'validated'
                            ? 'bg-green-100 text-green-700'
                            : report.validation_status === 'flagged'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {report.validation_status}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-ink-secondary">{report.general_impression?.substring(0, 100)}...</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Candidatures */}
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Candidatures ({applied})</h2>

            {!applications || applications.length === 0 ? (
              <Empty title="Aucune candidature">Les testeurs intéressés s'afficheront ici</Empty>
            ) : (
              <div className="space-y-3">
                {applications.map((app) => (
                  <div key={app.id} className="p-3 rounded-lg border border-border bg-surface">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-semibold text-sm text-ink-primary">
                          {app.tester_profile?.display_name || 'Testeur'}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {app.tester_profile?.grade || 'explorer'}
                        </p>
                      </div>
                      <span className={`text-xs font-semibold px-2 py-1 rounded ${
                        app.status === 'accepted'
                          ? 'bg-green-100 text-green-700'
                          : app.status === 'rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {app.status}
                      </span>
                    </div>
                    {app.motivation && (
                      <p className="text-xs text-ink-secondary mb-2">{app.motivation}</p>
                    )}
                    <div className="flex gap-2">
                      <button className="flex-1 px-2 py-1 text-xs rounded bg-brand/10 text-brand hover:bg-brand/20">
                        Accepter
                      </button>
                      <button className="flex-1 px-2 py-1 text-xs rounded bg-red-100/50 text-red-700 hover:bg-red-100">
                        Refuser
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Actions</h2>
            <div className="space-y-2">
              <Link href={`/client/campaigns/${id}/edit`} className={btnPrimary + ' w-full justify-center'}>
                <Edit className="h-4 w-4" />
                Modifier
              </Link>
              <button className="w-full px-4 py-2 rounded-lg border border-border bg-elevated text-ink-primary text-sm font-medium hover:bg-surface">
                Mettre en pause
              </button>
              <button className={btnDanger + ' w-full justify-center'}>
                Supprimer
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
