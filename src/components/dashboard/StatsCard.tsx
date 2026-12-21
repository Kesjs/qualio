'use client'

import { ReactNode } from 'react'
import { LucideIcon } from 'lucide-react'

interface StatsCardProps {
  title: string
  value: string | number
  icon?: LucideIcon
  trend?: {
    value: number
    direction: 'up' | 'down'
  }
  description?: string
  onClick?: () => void
}

/**
 * Carte de statistiques pour les dashboards
 * Affiche un KPI avec icône, valeur, et tendance optionnelle
 */
export function StatsCard({ title, value, icon: Icon, trend, description, onClick }: StatsCardProps) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-lg border border-border bg-surface p-4 transition hover:bg-elevated disabled:opacity-50"
      disabled={!onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-secondary">{title}</p>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-2xl font-semibold text-ink-primary">{value}</p>
            {trend && (
              <span
                className={`text-xs font-semibold ${
                  trend.direction === 'up' ? 'text-success' : 'text-danger'
                }`}
              >
                {trend.direction === 'up' ? '↑' : '↓'} {Math.abs(trend.value)}%
              </span>
            )}
          </div>
          {description && <p className="mt-1 text-xs text-ink-secondary">{description}</p>}
        </div>
        {Icon && (
          <div className="shrink-0 rounded-lg bg-elevated p-2 text-brand">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </button>
  )
}
