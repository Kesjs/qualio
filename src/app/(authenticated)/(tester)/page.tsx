/**
 * Dashboard Testeur - Page d'accueil
 * Affiche les missions disponibles, récompenses, et stats
 */

import Link from 'next/link'
import { Plus, Zap, Gift, TrendingUp, AlertCircle } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { StatsCard, WalletSummary } from '@/components/dashboard'
import { btnPrimary } from '@/lib/ui'
import { getSupabaseServerClient } from '@/lib/supabase/server'

export default async function TesterDashboard() {
  const supabase = await getSupabaseServerClient()

  // Récupérer l'utilisateur
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Récupérer les missions
  const { data: assignments } = await supabase
    .from('test_assignments')
    .select(
      `
      *,
      campaigns(title, price_per_test, kind)
    `
    )
    .eq('tester_id', user.id)

  // Récupérer le portefeuille
  const { data: wallet } = await supabase
    .from('wallets')
    .select('*')
    .eq('user_id', user.id)
    .single()

  // Récupérer le profil testeur
  const { data: testerProfile } = await supabase
    .from('tester_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  // Stats
  const inProgressMissions =
    assignments?.filter((a) => a.status === 'in_progress').length || 0
  const completedTests = testerProfile?.tests_completed || 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Dashboard Testeur"
        description="Trouvez des missions de test et gagnez des récompenses"
        actions={
          <Link href="/tester/campaigns" className={btnPrimary}>
            <Zap className="h-4 w-4" />
            <span>Trouver des missions</span>
          </Link>
        }
      />

      {/* Stats Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Missions en cours"
          value={inProgressMissions}
          icon={Zap}
          description="À compléter"
        />
        <StatsCard
          title="Tests complétés"
          value={completedTests}
          icon={TrendingUp}
          description="Au total"
        />
        <StatsCard
          title="Réputation"
          value={`${testerProfile?.reputation_score || 5.0}★`}
          icon={AlertCircle}
          description="Basée sur vos rapports"
        />
        <StatsCard
          title="Récompenses"
          value={`${(wallet?.balance_cents || 0) / 100}$`}
          icon={Gift}
          description="Disponible"
        />
      </section>

      {/* Main Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Missions en Cours */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold">Mes Missions</h2>

          {inProgressMissions === 0 ? (
            <Empty title="Aucune mission en cours">
              Trouvez et acceptez des missions pour commencer à gagner des récompenses.
              <Link href="/tester/campaigns" className={`${btnPrimary} mt-4 inline-flex`}>
                Voir les campagnes disponibles
              </Link>
            </Empty>
          ) : (
            <div className="space-y-3">
              {assignments
                ?.filter((a) => a.status === 'in_progress')
                .map((assignment) => (
                  <Link
                    key={assignment.id}
                    href={`/tester/missions/${assignment.id}`}
                    className="block p-4 rounded-lg border border-border hover:bg-elevated transition"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-ink-primary">
                        {assignment.campaigns?.title || 'Mission'}
                      </h3>
                      <span className="text-sm font-semibold text-success">
                        ${(assignment.campaigns?.price_per_test / 100).toFixed(2)}
                      </span>
                    </div>
                    <div className="text-sm text-ink-secondary">
                      Type: {assignment.campaigns?.kind || 'Test'}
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
            earned={completedTests * 150} // Estimation
            spent={0}
            role="tester"
          />
        </div>
      </section>

      {/* Conseils */}
      <section className="rounded-lg border border-border bg-elevated p-6">
        <h3 className="font-semibold mb-4">💡 Conseils pour réussir</h3>
        <ul className="space-y-2 text-sm text-ink-secondary">
          <li>✓ Complétez votre profil avec vos compétences</li>
          <li>✓ Répondez attentivement aux questions de test</li>
          <li>✓ Ajoutez des preuves (screenshots) si demandé</li>
          <li>✓ Soyez honnête dans vos rapports</li>
          <li>✓ Répondez rapidement pour garder une bonne réputation</li>
        </ul>
      </section>
    </div>
  )
}
