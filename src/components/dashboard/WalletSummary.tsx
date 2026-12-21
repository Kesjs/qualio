'use client'

import Link from 'next/link'
import { TrendingUp, Wallet, ArrowUpRight, ArrowDownLeft } from 'lucide-react'
import { money } from '@/lib/pricing'
import { panel, btnSecondary, textSmall } from '@/lib/ui'

interface WalletSummaryProps {
  balance: number
  pending: number
  earned: number
  spent: number
  role: 'client' | 'tester'
}

/**
 * Résumé du portefeuille
 * Affiche le solde disponible, les montants en attente, et les transactions
 */
export function WalletSummary({ balance, pending, earned, spent, role }: WalletSummaryProps) {
  return (
    <div className={`${panel} p-5 space-y-4`}>
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-brand/10 text-brand">
            <Wallet className="h-5 w-5" />
          </div>
          <h3 className="font-semibold text-ink-primary">Portefeuille</h3>
        </div>
        <Link href="/wallet" className={btnSecondary}>
          Gérer
        </Link>
      </div>

      {/* Solde principal */}
      <div className="space-y-1">
        <p className={`${textSmall} text-ink-secondary`}>Solde disponible</p>
        <p className="text-3xl font-bold text-ink-primary">{money(balance)}</p>
        {pending > 0 && (
          <p className={`${textSmall} text-info`}>
            {money(pending)} en attente de paiement
          </p>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border">
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-success">
            <ArrowDownLeft className="h-4 w-4" />
            <span className={`${textSmall} font-medium`}>Reçu</span>
          </div>
          <p className="font-semibold text-ink-primary">{money(earned)}</p>
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-danger">
            <ArrowUpRight className="h-4 w-4" />
            <span className={`${textSmall} font-medium`}>Dépensé</span>
          </div>
          <p className="font-semibold text-ink-primary">{money(spent)}</p>
        </div>
      </div>

      {/* Lien d'action selon le rôle */}
      <div className="pt-3 border-t border-border">
        {role === 'tester' ? (
          <Link href="/tester/withdraw" className="text-sm font-semibold text-brand hover:text-brand-hover transition">
            Demander un retrait →
          </Link>
        ) : (
          <Link href="/client/billing" className="text-sm font-semibold text-brand hover:text-brand-hover transition">
            Ajouter des fonds →
          </Link>
        )}
      </div>
    </div>
  )
}
