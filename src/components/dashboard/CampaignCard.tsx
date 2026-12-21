'use client'

import Link from 'next/link'
import { ChevronRight, Clock, Users } from 'lucide-react'
import { money, Status, KINDS, Kind } from '@/lib/pricing'
import { badge, panel, textSmall } from '@/lib/ui'

interface CampaignCardProps {
  id: string
  title: string
  productName: string
  kind: Kind
  status: Status
  testersNeeded: number
  testersAssigned: number
  budget: number
  spent: number
  daysLeft?: number
  href?: string
}

/**
 * Carte d'aperçu d'une campagne
 * Affiche les infos principales, le budget, et l'état
 */
export function CampaignCard({
  id,
  title,
  productName,
  kind,
  status,
  testersNeeded,
  testersAssigned,
  budget,
  spent,
  daysLeft,
  href = `/client/campaigns/${id}`,
}: CampaignCardProps) {
  const budgetPercent = budget > 0 ? Math.round((spent / budget) * 100) : 0

  const statusColors: Record<Status, string> = {
    draft: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    pending: 'bg-warning/10 text-warning dark:bg-warning/20',
    live: 'bg-success/10 text-success dark:bg-success/20',
    paused: 'bg-info/10 text-info dark:bg-info/20',
    done: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
  }

  return (
    <Link href={href}>
      <article className={`${panel} group overflow-hidden transition hover:border-border-strong cursor-pointer`}>
        {/* En-tête */}
        <div className="border-b border-border p-4">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-ink-primary group-hover:text-brand transition truncate">{title}</h3>
              <p className={`${textSmall} text-ink-secondary`}>{productName}</p>
            </div>
            <span className={`${badge} ${statusColors[status]}`}>{status}</span>
          </div>
          <span className="inline-block text-xs font-medium text-ink-secondary bg-elevated px-2 py-1 rounded">
            {KINDS[kind]}
          </span>
        </div>

        {/* Contenu */}
        <div className="p-4 space-y-3">
          {/* Testeurs */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-ink-secondary">
              <Users className="h-4 w-4" />
              <span className="text-xs font-medium">Testeurs</span>
            </div>
            <span className="text-sm font-semibold text-ink-primary">
              {testersAssigned} / {testersNeeded}
            </span>
          </div>

          {/* Budget */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-secondary">Budget</span>
              <span className="text-xs font-semibold text-ink-primary">
                {money(spent)} / {money(budget)}
              </span>
            </div>
            <div className="h-2 rounded-full bg-elevated overflow-hidden">
              <div
                className={`h-full transition-all ${
                  budgetPercent > 90 ? 'bg-danger' : budgetPercent > 70 ? 'bg-warning' : 'bg-success'
                }`}
                style={{ width: `${Math.min(budgetPercent, 100)}%` }}
              />
            </div>
            <p className={`${textSmall} text-ink-muted`}>{budgetPercent}% utilisé</p>
          </div>

          {/* Jours restants */}
          {daysLeft !== undefined && daysLeft >= 0 && (
            <div className="flex items-center gap-2 pt-2 border-t border-border">
              <Clock className="h-4 w-4 text-ink-secondary" />
              <span className={`text-xs font-medium ${daysLeft === 0 ? 'text-danger' : 'text-ink-secondary'}`}>
                {daysLeft === 0 ? 'Expire aujourd\'hui' : `${daysLeft} jour${daysLeft > 1 ? 's' : ''} restant${daysLeft > 1 ? 's' : ''}`}
              </span>
            </div>
          )}
        </div>

        {/* Footer - Lien */}
        <div className="border-t border-border px-4 py-3 flex items-center justify-between bg-elevated/30 text-brand text-sm font-medium group-hover:bg-elevated/60 transition">
          <span>Voir détails</span>
          <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
        </div>
      </article>
    </Link>
  )
}
