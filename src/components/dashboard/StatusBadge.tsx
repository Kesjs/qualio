'use client'

import { Status, STATUS } from '@/lib/pricing'

interface StatusBadgeProps {
  status: Status
  size?: 'sm' | 'md'
}

/**
 * Badge de statut pour les campagnes et tests
 * Affiche le statut avec la couleur appropriée
 */
export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const statusStyles: Record<Status, string> = {
    draft: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    pending: 'bg-warning/10 text-warning dark:bg-warning/20 dark:text-warning',
    live: 'bg-success/10 text-success dark:bg-success/20 dark:text-success',
    paused: 'bg-info/10 text-info dark:bg-info/20 dark:text-info',
    done: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
  }

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs font-medium',
    md: 'px-2.5 py-1 text-sm font-medium',
  }

  return (
    <span className={`inline-flex rounded-full ${statusStyles[status]} ${sizeClasses[size]}`}>
      {STATUS[status]}
    </span>
  )
}

/**
 * Badge générique pour les tags
 */
export function Tag({ label, onRemove, variant = 'default' }: { label: string; onRemove?: () => void; variant?: 'default' | 'brand' }) {
  const variants = {
    default: 'bg-elevated text-ink-primary',
    brand: 'bg-brand/10 text-brand',
  }

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${variants[variant]}`}>
      {label}
      {onRemove && (
        <button
          onClick={onRemove}
          className="ml-1 inline-flex hover:opacity-70 transition"
          title="Supprimer"
        >
          ✕
        </button>
      )}
    </span>
  )
}
