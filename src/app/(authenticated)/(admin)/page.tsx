/**
 * Dashboard Admin - Page d'accueil
 * Vue d'ensemble de la plateforme, stats, et actions de modération
 */

import { PageHeader } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { Users, Zap, FileText, TrendingUp, AlertCircle } from 'lucide-react'
import { getSupabaseServerClient } from '@/lib/supabase/server'

export default async function AdminDashboard() {
  const supabase = await getSupabaseServerClient()

  // Récupérer les stats
  const { count: usersCount } = await supabase
    .from('user_profiles')
    .select('id', { count: 'exact' })

  const { count: campaignsCount } = await supabase
    .from('campaigns')
    .select('id', { count: 'exact' })
    .eq('status', 'live')

  const { count: reportsCount } = await supabase
    .from('test_reports')
    .select('id', { count: 'exact' })
    .eq('validation_status', 'pending')

  const { count: disputesCount } = await supabase
    .from('disputes')
    .select('id', { count: 'exact' })
    .eq('status', 'open')

  // Récupérer les transactions du jour
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const { data: todaysTransactions } = await supabase
    .from('wallet_transactions')
    .select('amount_cents')
    .gte('created_at', today.toISOString())

  const totalTransactions =
    todaysTransactions?.reduce((sum, t) => sum + t.amount_cents, 0) || 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Dashboard Admin"
        description="Vue d'ensemble et modération de la plateforme Qualio"
      />

      {/* Stats Principales */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          title="Utilisateurs"
          value={usersCount || 0}
          icon={Users}
          description="Total sur la plateforme"
        />
        <StatsCard
          title="Campagnes actives"
          value={campaignsCount || 0}
          icon={Zap}
          description="En cours d'exécution"
        />
        <StatsCard
          title="Rapports en attente"
          value={reportsCount || 0}
          icon={FileText}
          description="À valider"
        />
        <StatsCard
          title="Litiges ouverts"
          value={disputesCount || 0}
          icon={AlertCircle}
          description="À traiter"
        />
        <StatsCard
          title="Transactions (jour)"
          value={`$${(totalTransactions / 100).toFixed(2)}`}
          icon={TrendingUp}
          description="Volume total"
        />
      </section>

      {/* Sections de modération */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Rapports en attente */}
        <div className="rounded-lg border border-border p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5 text-brand" />
            Rapports à valider
          </h3>
          <p className="text-2xl font-bold text-ink-primary mb-2">{reportsCount || 0}</p>
          <p className="text-sm text-ink-secondary">
            Cliquez pour examiner les rapports en attente de validation.
          </p>
        </div>

        {/* Litiges ouverts */}
        <div className="rounded-lg border border-border p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-danger" />
            Litiges ouverts
          </h3>
          <p className="text-2xl font-bold text-ink-primary mb-2">{disputesCount || 0}</p>
          <p className="text-sm text-ink-secondary">
            Litiges entre clients et testeurs à arbitrer.
          </p>
        </div>
      </section>

      {/* Actions rapides */}
      <section className="rounded-lg border border-border bg-elevated p-6">
        <h3 className="font-semibold mb-4">🔧 Actions rapides</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <a
            href="/admin/reports"
            className="p-3 rounded-lg border border-border hover:bg-surface transition"
          >
            <p className="font-medium">Valider les rapports</p>
            <p className="text-xs text-ink-secondary mt-1">Examiner {reportsCount} rapports</p>
          </a>
          <a
            href="/admin/disputes"
            className="p-3 rounded-lg border border-border hover:bg-surface transition"
          >
            <p className="font-medium">Gérer les litiges</p>
            <p className="text-xs text-ink-secondary mt-1">Résoudre {disputesCount} litiges</p>
          </a>
          <a
            href="/admin/users"
            className="p-3 rounded-lg border border-border hover:bg-surface transition"
          >
            <p className="font-medium">Vérifier les utilisateurs</p>
            <p className="text-xs text-ink-secondary mt-1">{usersCount} utilisateurs</p>
          </a>
          <a
            href="/admin/transactions"
            className="p-3 rounded-lg border border-border hover:bg-surface transition"
          >
            <p className="font-medium">Voir les transactions</p>
            <p className="text-xs text-ink-secondary mt-1">Volume du jour</p>
          </a>
        </div>
      </section>
    </div>
  )
}
