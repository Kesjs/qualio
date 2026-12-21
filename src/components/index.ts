/**
 * Index d'exports principaux pour les composants
 * Facilite les imports depuis @/components
 */

// Shell & Layout
export { AppShell, PageHeader, Empty } from './shell'
export type { NavItem } from './shell'

// Dashboard
export {
  CampaignForm,
  CopyButton,
  NotificationBell,
  StatsCard,
  CampaignCard,
  WalletSummary,
  FilterBar,
  StatusBadge,
  Tag,
} from './dashboard'

// UI Components
export { AnimatedThemeToggle } from './ui/animated-theme-toggle'

// Providers
export { Providers } from './Providers'
