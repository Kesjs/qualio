/**
 * Page: Facturation (Client)
 * Affiche l'historique de paiement et les options pour ajouter des crédits
 */

import Link from 'next/link'
import { CreditCard, TrendingDown, Download, Plus } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { btnPrimary, btnSecondary } from '@/lib/ui'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { formatCurrency, formatDate } from '@/lib/utils'

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>
}) {
  const params = await searchParams
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Récupérer les paiements
  const { data: payments } = await supabase
    .from('payments')
    .select(
      `
      *,
      campaign:campaigns(name)
    `
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50)

  // Récupérer les campagnes du client pour les budgets
  const { data: campaigns } = await supabase
    .from('campaigns')
    .select('id, name, budget_total, budget_spent')
    .eq('creator_id', user.id)

  // Stats
  const totalSpent = payments?.reduce((sum, p) => sum + (p.amount_cents || 0), 0) || 0
  const completedPayments = payments?.filter((p) => p.status === 'completed').length || 0
  const failedPayments = payments?.filter((p) => p.status === 'failed').length || 0
  const totalBudget = campaigns?.reduce((sum, c) => sum + (c.budget_total || 0), 0) || 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Facturation"
        description="Gérez votre budget de test et vos paiements"
        actions={
          <Link href="/client/billing/add-credit" className={btnPrimary}>
            <Plus className="h-4 w-4" />
            Ajouter des crédits
          </Link>
        }
      />

      {/* Stats */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total investi"
          value={formatCurrency(totalSpent)}
          icon={CreditCard}
          description="Tous les paiements"
        />
        <StatsCard
          title="Budget total"
          value={formatCurrency(totalBudget)}
          icon={CreditCard}
          description="Alloué aux campagnes"
        />
        <StatsCard
          title="Paiements"
          value={completedPayments}
          icon={CreditCard}
          description="Réussis"
        />
        <StatsCard
          title="Paiements échoués"
          value={failedPayments}
          icon={TrendingDown}
          description="À recommencer"
        />
      </section>

      {/* Success message */}
      {params.session_id && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
          <p className="font-semibold">✓ Paiement réussi!</p>
          <p className="text-sm">Les crédits ont été ajoutés à votre compte.</p>
        </div>
      )}

      {/* Main Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Historique des paiements */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Historique des paiements</h2>
            {payments && payments.length > 0 && (
              <button className={btnSecondary}>
                <Download className="h-4 w-4" />
                Exporter
              </button>
            )}
          </div>

          {!payments || payments.length === 0 ? (
            <Empty title="Aucun paiement">
              Vous n'avez pas encore ajouté de crédits. Commencez maintenant pour financer vos campagnes de test.
              <Link href="/client/billing/add-credit" className={`${btnPrimary} mt-4 inline-flex`}>
                Ajouter des crédits
              </Link>
            </Empty>
          ) : (
            <div className="space-y-2">
              {payments.map((payment) => {
                const statusColor: Record<string, string> = {
                  completed: 'bg-green-100 text-green-700',
                  processing: 'bg-blue-100 text-blue-700',
                  failed: 'bg-red-100 text-red-700',
                  refunded: 'bg-gray-100 text-gray-700',
                }

                return (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-elevated transition"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="p-2 rounded-full bg-brand/10">
                        <CreditCard className="h-5 w-5 text-brand" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-ink-primary">
                          {payment.campaign?.name || 'Crédits généraux'}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {formatDate(payment.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-ink-primary">
                        {formatCurrency(payment.amount_cents)}
                      </p>
                      <span
                        className={`text-xs font-semibold px-2 py-1 rounded inline-block mt-1 ${
                          statusColor[payment.status] || 'bg-gray-100'
                        }`}
                      >
                        {payment.status === 'completed'
                          ? 'Payé'
                          : payment.status === 'processing'
                          ? 'En cours'
                          : payment.status === 'failed'
                          ? 'Échoué'
                          : 'Remboursé'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Résumé du compte */}
        <div className="space-y-6">
          {/* Budgets par campagne */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Budgets des campagnes</h2>
            {!campaigns || campaigns.length === 0 ? (
              <p className="text-sm text-ink-secondary">Aucune campagne active</p>
            ) : (
              <div className="space-y-3">
                {campaigns.map((campaign) => (
                  <Link
                    key={campaign.id}
                    href={`/client/campaigns/${campaign.id}`}
                    className="block p-3 rounded-lg border border-border hover:bg-surface transition"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-medium text-sm text-ink-primary truncate">
                        {campaign.name}
                      </p>
                      <p className="text-xs font-semibold text-brand">
                        {formatCurrency(campaign.budget_total || 0)}
                      </p>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-brand h-2 rounded-full"
                        style={{
                          width: `${
                            campaign.budget_total
                              ? ((campaign.budget_spent || 0) / campaign.budget_total) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <p className="text-xs text-ink-secondary mt-2">
                      {formatCurrency(campaign.budget_spent || 0)} dépensés
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Méthodes de paiement */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Méthodes de paiement</h2>
            <div className="space-y-3">
              <div className="p-3 rounded-lg border border-border bg-surface">
                <p className="font-medium text-sm text-ink-primary">Carte bancaire</p>
                <p className="text-xs text-ink-secondary mt-1">Via Stripe</p>
              </div>
              <p className="text-xs text-ink-secondary">
                D'autres méthodes seront disponibles bientôt
              </p>
            </div>
          </div>

          {/* Factures */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Factures</h2>
            <p className="text-sm text-ink-secondary mb-3">
              Téléchargez vos factures pour votre comptabilité
            </p>
            <button className={btnSecondary + ' w-full justify-center'}>
              <Download className="h-4 w-4" />
              Télécharger les factures
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
