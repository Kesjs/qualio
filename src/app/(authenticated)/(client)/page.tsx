/**
 * Dashboard Client - Page d'accueil
 * Affiche un résumé des campagnes, stats, et actions rapides
 */

import Link from 'next/link'
import { Plus, TrendingUp, Users, Zap, BarChart3 } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { StatsCard, WalletSummary } from '@/components/dashboard'
import { btnPrimary } from '@/lib/ui'
import { getSupabaseServerClient } from '@/lib/supabase/server'

export default async function ClientDashboard() {
  const supabase = await getSupabaseServerClient()

  // Récupérer les données du client
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Récupérer les campagnes
  const { data: campaigns } = await supabase
    .from('campaigns')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  // Récupérer le portefeuille
  const { data: wallet } = await supabase
    .from('wallets')
    .select('*')
    .eq('user_id', user.id)
    .single()

  // Stats
  const activeCampaigns = campaigns?.filter((c) => c.status === 'live').length || 0
  const totalTests = campaigns?.reduce((sum, c) => sum + (c.testers_assigned || 0), 0) || 0
  const totalSpent = campaigns?.reduce((sum, c) => sum + (c.budget_spent || 0), 0) || 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Dashboard Client"
        description="Bienvenue sur Qualio! Gérez vos campagnes de test."
        actions={
          <Link href="/client/campaigns/new" className={btnPrimary}>
            <Plus className="h-4 w-4" />
            <span>Nouvelle campagne</span>
          </Link>
        }
      />

      {/* Stats Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Campagnes actives"
          value={activeCampaigns}
          icon={Zap}
          description="En cours d'exécution"
        />
        <StatsCard
          title="Tests en cours"
          value={totalTests}
          icon={Users}
          description="Testeurs engagés"
        />
        <StatsCard
          title="Dépensé ce mois"
          value={`${(totalSpent / 100).toFixed(2)}$`}
          icon={BarChart3}
          description="Budget consumé"
        />
        <StatsCard
          title="Rapports reçus"
          value="0"
          icon={TrendingUp}
          description="Rapports validés"
        />
      </section>

      {/* Main Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Campagnes Actives */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold">Campagnes Actives</h2>

          {activeCampaigns === 0 ? (
            <Empty title="Aucune campagne active">
              Créez votre première campagne pour commencer à tester vos produits.
              <Link href="/client/campaigns/new" className={`${btnPrimary} mt-4 inline-flex`}>
                Créer une campagne
              </Link>
            </Empty>
          ) : (
            <div className="space-y-3">
              {campaigns
                ?.filter((c) => c.status === 'live')
                .map((campaign) => (
                  <Link
                    key={campaign.id}
                    href={`/client/campaigns/${campaign.id}`}
                    className="block p-4 rounded-lg border border-border hover:bg-elevated transition"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-ink-primary">{campaign.title}</h3>
                      <span className="text-xs bg-brand/10 text-brand px-2 py-1 rounded">
                        {campaign.testers_assigned}/{campaign.testers_needed}
                      </span>
                    </div>
                    <div className="flex gap-4 text-sm text-ink-secondary">
                      <span>Budget: ${(campaign.budget_spent / 100).toFixed(2)}</span>
                      <span>Testeurs: {campaign.testers_assigned}</span>
                    </div>
                  </Link>
                ))}
            </div>
          )}
        </div>

        {/* Portefeuille */}
        <div>
          <WalletSummary
            balance={wallet?.balance_cents || 0}
            pending={wallet?.pending_cents || 0}
            earned={0}
            spent={totalSpent}
            role="client"
          />
        </div>
      </section>

      {/* Prochaines étapes */}
      <section className="rounded-lg border border-border bg-elevated p-6">
        <h3 className="font-semibold mb-4">🚀 Prochaines étapes</h3>
        <ul className="space-y-2 text-sm text-ink-secondary">
          <li>✓ Créez une nouvelle campagne</li>
          <li>✓ Ajoutez votre produit à tester</li>
          <li>✓ Définissez vos missions et objectifs</li>
          <li>✓ Configurez votre budget</li>
          <li>✓ Recevez les rapports des testeurs</li>
          <li>✓ Validez et payez les testeurs</li>
        </ul>
      </section>
    </div>
  )
}
