/**
 * Page: Rapports en Attente (Admin)
 * Affiche les rapports de test à valider
 */

import Link from 'next/link'
import { CheckCircle, Flag, Eye } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const params = await searchParams
  const supabase = await getSupabaseServerClient()

  // Vérifier que c'est un admin
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('user_id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return <div>Accès refusé</div>
  }

  // Récupérer les rapports
  let query = supabase
    .from('test_reports')
    .select(
      `
      *,
      application:campaign_applications(
        campaign:campaigns(name),
        tester:auth.users(id, email),
        tester_profile:tester_profiles(display_name, grade)
      )
    `
    )

  if (params.status === 'pending') {
    query = query.eq('validation_status', 'pending')
  } else if (params.status === 'validated') {
    query = query.eq('validation_status', 'validated')
  } else if (params.status === 'flagged') {
    query = query.eq('validation_status', 'flagged')
  }

  const { data: reports } = await query
    .order('created_at', { ascending: false })
    .limit(50)

  const totalReports = reports?.length || 0
  const pending = reports?.filter((r) => r.validation_status === 'pending').length || 0
  const validated = reports?.filter((r) => r.validation_status === 'validated').length || 0
  const flagged = reports?.filter((r) => r.validation_status === 'flagged').length || 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Gestion des Rapports"
        description="Validez ou flaggez les rapports de test soumis"
      />

      {/* Stats */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total"
          value={totalReports}
          icon={Eye}
          description="Rapports"
        />
        <StatsCard
          title="En attente"
          value={pending}
          icon={Eye}
          description="À valider"
        />
        <StatsCard
          title="Validés"
          value={validated}
          icon={CheckCircle}
          description="Approuvés"
        />
        <StatsCard
          title="Flaggés"
          value={flagged}
          icon={Flag}
          description="Problématiques"
        />
      </section>

      {/* Filtres */}
      <section className="flex gap-2">
        <Link
          href="/admin/reports"
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            !params.status
              ? 'bg-brand text-white'
              : 'border border-border bg-surface text-ink-primary hover:bg-elevated'
          }`}
        >
          Tous
        </Link>
        <Link
          href="/admin/reports?status=pending"
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            params.status === 'pending'
              ? 'bg-brand text-white'
              : 'border border-border bg-surface text-ink-primary hover:bg-elevated'
          }`}
        >
          En attente
        </Link>
        <Link
          href="/admin/reports?status=validated"
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            params.status === 'validated'
              ? 'bg-brand text-white'
              : 'border border-border bg-surface text-ink-primary hover:bg-elevated'
          }`}
        >
          Validés
        </Link>
        <Link
          href="/admin/reports?status=flagged"
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            params.status === 'flagged'
              ? 'bg-brand text-white'
              : 'border border-border bg-surface text-ink-primary hover:bg-elevated'
          }`}
        >
          Flaggés
        </Link>
      </section>

      {/* Liste des rapports */}
      {!reports || reports.length === 0 ? (
        <Empty title="Aucun rapport">
          Aucun rapport trouvé avec ce filtre
        </Empty>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const statusColor: Record<string, string> = {
              pending: 'bg-yellow-100 text-yellow-700',
              validated: 'bg-green-100 text-green-700',
              flagged: 'bg-red-100 text-red-700',
            }

            const ratingColor =
              report.overall_rating && report.overall_rating >= 4
                ? 'text-green-600'
                : report.overall_rating && report.overall_rating >= 3
                ? 'text-yellow-600'
                : 'text-red-600'

            return (
              <Link
                key={report.id}
                href={`/admin/reports/${report.id}`}
                className="rounded-lg border border-border bg-elevated p-6 hover:shadow-md transition"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-bold text-lg text-ink-primary">
                        {report.application?.campaign?.name}
                      </h3>
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${
                          statusColor[report.validation_status] || 'bg-gray-100'
                        }`}
                      >
                        {report.validation_status.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm text-ink-secondary">
                      Par {report.application?.tester_profile?.display_name} (
                      {report.application?.tester_profile?.grade})
                    </p>
                  </div>
                  {report.overall_rating && (
                    <div className={`text-3xl font-bold ${ratingColor}`}>
                      {report.overall_rating}★
                    </div>
                  )}
                </div>

                <p className="text-sm text-ink-secondary mb-4 line-clamp-2">
                  {report.general_impression}
                </p>

                <div className="flex gap-6 mb-4 text-sm">
                  <div>
                    <span className="text-ink-secondary">Navigateur:</span>
                    <span className="font-medium text-ink-primary ml-1">{report.browser}</span>
                  </div>
                  <div>
                    <span className="text-ink-secondary">Appareil:</span>
                    <span className="font-medium text-ink-primary ml-1">{report.device}</span>
                  </div>
                  <div>
                    <span className="text-ink-secondary">Intérêt contact:</span>
                    <span className="font-medium text-ink-primary ml-1 capitalize">
                      {report.interest}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <div className="flex gap-4 text-xs text-ink-secondary">
                    <span>Soumis le {formatDate(report.created_at)}</span>
                    {report.validated_at && (
                      <span>Validé le {formatDate(report.validated_at)}</span>
                    )}
                  </div>
                  {report.validation_status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          // Handle validate
                        }}
                        className="px-3 py-1 rounded-lg bg-green-100 text-green-700 text-xs font-semibold hover:bg-green-200"
                      >
                        ✓ Valider
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          // Handle flag
                        }}
                        className="px-3 py-1 rounded-lg bg-red-100 text-red-700 text-xs font-semibold hover:bg-red-200"
                      >
                        ✕ Flagger
                      </button>
                    </div>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
