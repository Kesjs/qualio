'use client'

import { Search, X } from 'lucide-react'
import { input, btnSecondary } from '@/lib/ui'
import { ReactNode } from 'react'

interface FilterBarProps {
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  filters?: ReactNode
  onReset?: () => void
  children?: ReactNode
}

/**
 * Barre de filtres réutilisable
 * Inclut une recherche et des filtres personnalisés
 */
export function FilterBar({
  searchPlaceholder = 'Rechercher...',
  searchValue = '',
  onSearchChange,
  filters,
  onReset,
  children,
}: FilterBarProps) {
  const hasFilters = searchValue || filters

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      {/* Search */}
      <div className="relative flex-1 md:max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted pointer-events-none" />
        <input
          type="text"
          placeholder={searchPlaceholder}
          value={searchValue}
          onChange={(e) => onSearchChange?.(e.target.value)}
          className={`${input} pl-9`}
        />
      </div>

      {/* Filters & Reset */}
      <div className="flex flex-wrap gap-2">
        {filters}
        {hasFilters && onReset && (
          <button onClick={onReset} className={btnSecondary}>
            <X className="h-4 w-4" />
            <span>Réinitialiser</span>
          </button>
        )}
        {children}
      </div>
    </div>
  )
}
