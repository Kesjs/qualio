/**
 * Page: Campagnes en Attente (Admin)
 * Affiche les campagnes à vérifier et approuver/rejeter
 */

import Link from 'next/link'
import { CheckCircle, XCircle, Eye } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { btnPrimary } from '@/lib/ui'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'

export default async function AdminCampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; sort?: string }>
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

  // Récupérer les campagnes
  let query = supabase
    .from('campaigns')
    .select(
      `
      *,
      creator:user_profiles(display_name),
      applications:campaign_applications(count),
      tasks:campaign_tasks(count)
    `
    )

  if (params.status === 'pending') {
    query = query.eq('status', 'pending_review')
  } else if (params.status === 'active') {
    query = query.eq('status', 'active')
  } else if (params.status === 'rejected') {
    query = query.eq('status', 'rejected')
  }

  const { data: campaigns } = await query.order('created_at', { ascending: false })

  const totalCampaigns = campaigns?.length || 0
  const pendingReview = campaigns?.filter((c) => c.status === 'pending_review').length || 0
  const approved = campaigns?.filter((c) => c.status === 'active').length || 0
  const rejected = campaigns?.filter((c) => c.status === 'rejected').length || 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Gestion des Campagnes"
        description="Vérifiez et approuvez les nouvelles campagnes"
      />

      {/* Stats */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total"
          value={totalCampaigns}
          icon={Eye}
          description="Campagnes"
        />
        <StatsCard
          title="En attente"
          value={pendingReview}
          icon={Eye}
          description="À vérifier"
        />
        <StatsCard
          title="Approuvées"
          value={approved}
          icon={CheckCircle}
          description="Actives"
        />
        <StatsCard
          title="Rejetées"
          value={rejected}
          icon={XCircle}
          description="Refusées"
        />
      </section>

      {/* Filtres */}
      <section className="flex gap-2">
        <Link
          href="/admin/campaigns"
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            !params.status
              ? 'bg-brand text-white'
              : 'border border-border bg-surface text-ink-primary hover:bg-elevated'
          }`}
        >
          Toutes
        </Link>
        <Link
          href="/admin/campaigns?status=pending"
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            params.status === 'pending'
              ? 'bg-brand text-white'
              : 'border border-border bg-surface text-ink-primary hover:bg-elevated'
          }`}
        >
          En attente
        </Link>
        <Link
          href="/admin/campaigns?status=active"
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            params.status === 'active'
              ? 'bg-brand text-white'
              : 'border border-border bg-surface text-ink-primary hover:bg-elevated'
          }`}
        >
          Approuvées
        </Link>
        <Link
          href="/admin/campaigns?status=rejected"
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            params.status === 'rejected'
              ? 'bg-brand text-white'
              : 'border border-border bg-surface text-ink-primary hover:bg-elevated'
          }`}
        >
          Rejetées
        </Link>
      </section>

      {/* Liste des campagnes */}
      {!campaigns || campaigns.length === 0 ? (
        <Empty title="Aucune campagne">
          Aucune campagne trouvée avec ce filtre
        </Empty>
      ) : (
        <div className="space-y-4">
          {campaigns.map((campaign) => {
            const applicantsCount = campaign.applications?.[0]?.count || 0
            const tasksCount = campaign.tasks?.[0]?.count || 0

            const statusColor: Record<string, string> = {
              draft: 'bg-gray-100 text-gray-700',
              pending_review: 'bg-yellow-100 text-yellow-700',
              active: 'bg-green-100 text-green-700',
              rejected: 'bg-red-100 text-red-700',
            }

            return (
              <Link
                key={campaign.id}
                href={`/admin/campaigns/${campaign.id}`}
                className="rounded-lg border border-border bg-elevated p-6 hover:shadow-md transition"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-bold text-lg text-ink-primary">
                        {campaign.name}
                      </h3>
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${
                          statusColor[campaign.status] || 'bg-gray-100'
                        }`}
                      >
                        {campaign.status.replace(/_/g, ' ').toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm text-ink-secondary">
                      Par {campaign.creator?.display_name}
                    </p>
                  </div>
                  <Eye className="h-5 w-5 text-ink-secondary/50" />
                </div>

                <p className="text-sm text-ink-secondary mb-4 line-clamp-2">
                  {campaign.description}
                </p>

                <div className="flex gap-6 mb-4 text-sm">
                  <div>
                    <span className="text-ink-secondary">URL:</span>
                    <a
                      href={campaign.saas_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand hover:underline block truncate"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {campaign.saas_url}
                    </a>
                  </div>
                  <div>
                    <span className="text-ink-secondary">Catégorie:</span>
                    <span className="font-medium text-ink-primary">{campaign.category}</span>
                  </div>
                  <div>
                    <span className="text-ink-secondary">Tâches:</span>
                    <span className="font-medium text-ink-primary">{tasksCount}</span>
                  </div>
                  <div>
                    <span className="text-ink-secondary">Testeurs voulus:</span>
                    <span className="font-medium text-ink-primary">
                      {campaign.testers_wanted}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <div className="flex gap-4 text-xs text-ink-secondary">
                    <span>Créée le {formatDate(campaign.created_at)}</span>
                    {campaign.published_at && (
                      <span>Publiée le {formatDate(campaign.published_at)}</span>
                    )}
                  </div>
                  {campaign.status === 'pending_review' && (
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          // Handle approve
                        }}
                        className="px-3 py-1 rounded-lg bg-green-100 text-green-700 text-xs font-semibold hover:bg-green-200"
                      >
                        ✓ Approuver
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          // Handle reject
                        }}
                        className="px-3 py-1 rounded-lg bg-red-100 text-red-700 text-xs font-semibold hover:bg-red-200"
                      >
                        ✕ Rejeter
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
