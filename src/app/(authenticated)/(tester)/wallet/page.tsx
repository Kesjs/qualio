/**
 * Page: Portefeuille et Récompenses (Tester)
 * Affiche le solde, l'historique des transactions, et les options de retrait
 */

import Link from 'next/link'
import { TrendingUp, TrendingDown, Wallet, ArrowRight, Download } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { btnPrimary, btnSecondary } from '@/lib/ui'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { formatCurrency, formatDate } from '@/lib/utils'

export default async function WalletPage() {
  const supabase = await getSupabaseServerClient()

  // Récupérer l'utilisateur
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Récupérer le portefeuille
  const { data: wallet } = await supabase
    .from('wallets')
    .select('*')
    .eq('user_id', user.id)
    .single()

  // Récupérer l'historique des transactions
  const { data: transactions } = await supabase
    .from('wallet_transactions')
    .select(
      `
      *,
      report:test_reports(
        campaign:campaigns(name)
      )
    `
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50)

  // Récupérer les retraits
  const { data: payouts } = await supabase
    .from('payouts')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(20)

  const balance = wallet?.balance_cents || 0
  const pending = wallet?.pending_cents || 0
  const earned = transactions
    ?.filter((t) => t.type === 'credit')
    .reduce((sum, t) => sum + (t.amount_cents || 0), 0) || 0
  const spent = transactions
    ?.filter((t) => t.type === 'debit')
    .reduce((sum, t) => sum + (t.amount_cents || 0), 0) || 0

  const minimumPayout = 1000 // 10$
  const canPayout = balance >= minimumPayout

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Portefeuille & Récompenses"
        description="Gérez vos gains et effectuez vos retraits"
      />

      {/* Stats Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Solde actuel"
          value={formatCurrency(balance)}
          icon={Wallet}
          description="Disponible pour retrait"
        />
        <StatsCard
          title="En attente"
          value={formatCurrency(pending)}
          icon={TrendingUp}
          description="Rapports en validation"
        />
        <StatsCard
          title="Total gagné"
          value={formatCurrency(earned)}
          icon={TrendingUp}
          description="Tous les temps"
        />
        <StatsCard
          title="Retraits"
          value={payouts?.length || 0}
          icon={Download}
          description="Transactions complétées"
        />
      </section>

      {/* Main Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transactions et retraits */}
        <div className="lg:col-span-2 space-y-6">
          {/* Historique des transactions */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Historique des transactions</h2>
              <button className={btnSecondary}>
                <Download className="h-4 w-4" />
                Exporter
              </button>
            </div>

            {!transactions || transactions.length === 0 ? (
              <Empty title="Aucune transaction">
                Vos transactions apparaîtront ici quand vous complèterez des missions
              </Empty>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-surface transition"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      {tx.type === 'credit' ? (
                        <div className="p-2 rounded-full bg-green-100">
                          <TrendingUp className="h-5 w-5 text-green-600" />
                        </div>
                      ) : (
                        <div className="p-2 rounded-full bg-red-100">
                          <TrendingDown className="h-5 w-5 text-red-600" />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-ink-primary">
                          {tx.type === 'credit' ? 'Rapport validé' : 'Retrait'}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {tx.report?.campaign?.name || tx.description}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-semibold ${
                          tx.type === 'credit' ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {tx.type === 'credit' ? '+' : '-'}
                        {formatCurrency(Math.abs(tx.amount_cents || 0))}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {formatDate(tx.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Historique des retraits */}
          {payouts && payouts.length > 0 && (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <h2 className="text-lg font-semibold mb-4">Historique des retraits</h2>
              <div className="space-y-2">
                {payouts.map((payout) => {
                  const statusColor: Record<string, string> = {
                    pending: 'bg-yellow-100 text-yellow-700',
                    processing: 'bg-blue-100 text-blue-700',
                    completed: 'bg-green-100 text-green-700',
                    failed: 'bg-red-100 text-red-700',
                  }

                  return (
                    <div
                      key={payout.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-border"
                    >
                      <div>
                        <p className="font-medium text-ink-primary">
                          {formatCurrency(payout.amount_cents || 0)}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {payout.payout_method} • {formatDate(payout.created_at)}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${
                          statusColor[payout.status] || 'bg-gray-100'
                        }`}
                      >
                        {payout.status.toUpperCase()}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Actions de retrait */}
        <div className="space-y-6">
          {/* Bouton de retrait */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Retrait</h2>

            {!canPayout ? (
              <div className="text-center py-6">
                <Wallet className="h-12 w-12 text-ink-secondary/30 mx-auto mb-3" />
                <p className="text-sm text-ink-secondary mb-2">
                  Minimum {formatCurrency(minimumPayout)} requis
                </p>
                <p className="text-xs text-ink-secondary">
                  Vous avez {formatCurrency(minimumPayout - balance)} de plus à gagner
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3 rounded-lg bg-brand/10 text-sm text-brand">
                  💰 Vous pouvez retirer jusqu'à {formatCurrency(balance)}
                </div>
                <Link href="/tester/wallet/payout" className={btnPrimary + ' w-full justify-center'}>
                  <Download className="h-4 w-4" />
                  Effectuer un retrait
                </Link>
              </div>
            )}
          </div>

          {/* Méthodes de paiement */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Méthodes de paiement</h2>
            <div className="space-y-3">
              <div className="p-3 rounded-lg border border-border bg-surface">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-ink-primary">Virement bancaire</p>
                    <p className="text-xs text-ink-secondary">Délai: 2-5 jours</p>
                  </div>
                  <input type="radio" name="payout-method" value="bank_transfer" defaultChecked />
                </div>
              </div>
              <div className="p-3 rounded-lg border border-border bg-surface">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-ink-primary">PayPal</p>
                    <p className="text-xs text-ink-secondary">Délai: 1-3 jours</p>
                  </div>
                  <input type="radio" name="payout-method" value="paypal" />
                </div>
              </div>
              <div className="p-3 rounded-lg border border-border bg-surface">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-ink-primary">Wise</p>
                    <p className="text-xs text-ink-secondary">Délai: 1-2 jours</p>
                  </div>
                  <input type="radio" name="payout-method" value="wise" />
                </div>
              </div>
            </div>
          </div>

          {/* FAQ */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Questions?</h2>
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-medium text-ink-primary mb-1">Délai de retrait?</p>
                <p className="text-xs text-ink-secondary">
                  Entre 2 et 5 jours selon votre méthode de paiement
                </p>
              </div>
              <div>
                <p className="font-medium text-ink-primary mb-1">Frais?</p>
                <p className="text-xs text-ink-secondary">
                  Gratuit pour les virements bancaires. Frais Wise appliqués pour Wise
                </p>
              </div>
              <div>
                <p className="font-medium text-ink-primary mb-1">TVA?</p>
                <p className="text-xs text-ink-secondary">
                  Incluse dans les montants affichés. Vous recevez le montant net
                </p>
              </div>
              <Link href="/help/payments" className="text-brand text-xs font-semibold hover:underline">
                Lire plus →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
