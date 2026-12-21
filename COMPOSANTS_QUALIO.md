# Guide Rapide - Composants Qualio

## 📦 Composants Disponibles

Tous les composants sont importables depuis `@/components/dashboard` ou `@/components/shell`.

### Layout & Shell

```tsx
import { AppShell, PageHeader, Empty } from '@/components/shell'

// Utilisation
<AppShell nav={navigationItems} role="client">
  <PageHeader 
    title="Mes Campagnes"
    description="Gérez vos campagnes de tests"
    actions={<button>Nouvelle</button>}
  />
  <Empty title="Aucune campagne">
    Commencez par créer votre première campagne.
  </Empty>
</AppShell>
```

---

## 📋 Formulaires & Entrées

### CampaignForm
Formulaire complet pour créer/éditer une campagne.

```tsx
import { CampaignForm } from '@/components/dashboard'

<CampaignForm 
  products={[{ id: '1', name: 'MonApp' }]}
  onSubmit={async (formData) => {
    // Soumettre au serveur
  }}
/>
```

**Champs inclus:**
- Produit (existant ou nouveau)
- Type de test
- Objectif et description
- Missions (une par ligne)
- Prix par test, budget (quotidien/total/combiné)
- Calcul automatique des récompenses

---

## 📊 Cartes & Statistiques

### StatsCard
Affiche un KPI avec tendance.

```tsx
import { StatsCard } from '@/components/dashboard'
import { Users } from 'lucide-react'

<StatsCard
  title="Testeurs actifs"
  value={24}
  icon={Users}
  trend={{ value: 12, direction: 'up' }}
  description="Cette semaine"
/>
```

### CampaignCard
Aperçu d'une campagne avec budget et statut.

```tsx
import { CampaignCard } from '@/components/dashboard'

<CampaignCard
  id="camp-123"
  title="Tester le formulaire d'inscription"
  productName="MonApp"
  kind="functional"
  status="live"
  testersNeeded={50}
  testersAssigned={23}
  budget={10000} // cents
  spent={4500}
  daysLeft={5}
/>
```

### WalletSummary
Résumé du portefeuille avec actions.

```tsx
import { WalletSummary } from '@/components/dashboard'

<WalletSummary
  balance={15000}
  pending={2000}
  earned={50000}
  spent={35000}
  role="client" // ou "tester"
/>
```

---

## 🏷️ Badges & Statuts

### StatusBadge
Affiche le statut d'une campagne.

```tsx
import { StatusBadge, Tag } from '@/components/dashboard'

<StatusBadge status="live" size="md" />
<StatusBadge status="draft" size="sm" />

<Tag label="UX Research" />
<Tag label="Urgent" variant="brand" onRemove={() => {}} />
```

---

## 🔧 Utilitaires

### CopyButton
Bouton pour copier du texte.

```tsx
import { CopyButton } from '@/components/dashboard'

<CopyButton 
  text="https://qualio.test/campaign/abc"
  label="Copier le lien"
/>
```

### FilterBar
Barre de filtres avec recherche.

```tsx
import { FilterBar } from '@/components/dashboard'

<FilterBar
  searchPlaceholder="Rechercher une campagne..."
  searchValue={search}
  onSearchChange={setSearch}
  onReset={() => setSearch('')}
  filters={
    <>
      <select>
        <option>Tous les statuts</option>
        <option>En cours</option>
      </select>
    </>
  }
>
  <button>Exporter</button>
</FilterBar>
```

### NotificationBell
Cloche de notifications.

```tsx
import { NotificationBell } from '@/components/dashboard'

// À inclure dans le header
<NotificationBell />
```

---

## 🎨 Classes Réutilisables

Importez depuis `@/lib/ui`:

```tsx
import { 
  btnPrimary, btnSecondary, btnSmall, btnDanger,
  input, inputSmall,
  panel, card, badge,
  heading1, heading2, heading3,
  textMuted, textSmall
} from '@/lib/ui'

// Utilisation
<button className={btnPrimary}>Soumettre</button>
<input className={input} placeholder="..." />
<div className={`${panel} p-5`}>
  <h2 className={heading2}>Titre</h2>
  <p className={textMuted}>Description</p>
</div>
```

---

## 💰 Utilitaires Pricing

Importez depuis `@/lib/pricing`:

```tsx
import { 
  KINDS, 
  STATUS, 
  money, 
  rewardFor, 
  platformCommission 
} from '@/lib/pricing'

// Types disponibles
KINDS.functional    // "Tests fonctionnels"
KINDS.ux            // "Expérience utilisateur (UX)"
KINDS.ui            // "Interface utilisateur (UI)"
KINDS.journey       // "Tests de parcours"
KINDS.prelaunch     // "Tests avant lancement"
KINDS.postupdate    // "Tests après mise à jour"

STATUS.draft        // "Brouillon"
STATUS.pending      // "En vérification"
STATUS.live         // "En cours"
STATUS.paused       // "En pause"
STATUS.done         // "Terminée"

// Utilitaires
money(2500)                 // "25,00 $"
rewardFor(2500)             // 1875 (75% de 2500)
platformCommission(2500)    // 625 (25% de 2500)
```

---

## 🌙 Thème Sombre

Automatique grâce à `next-themes`. Le switch est inclus dans `AppShell`.

```tsx
import { useTheme } from 'next-themes'

export function MyComponent() {
  const { theme, setTheme } = useTheme()
  
  return (
    <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      Basculer le thème
    </button>
  )
}
```

---

## 📐 Patterns Courants

### Grille de cartes
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {campaigns.map(campaign => (
    <CampaignCard key={campaign.id} {...campaign} />
  ))}
</div>
```

### Section avec header
```tsx
<section className="space-y-4">
  <PageHeader title="Section" />
  <div className="grid gap-4">
    {/* Contenu */}
  </div>
</section>
```

### Formulaire avec sections
```tsx
<form className="max-w-2xl space-y-8">
  <section className={`${panel} space-y-5 p-5`}>
    <label>Champ 1</label>
    <input className={input} />
  </section>
  
  <div className="flex gap-3">
    <button type="submit" className={btnPrimary}>Valider</button>
    <button type="reset" className={btnSecondary}>Annuler</button>
  </div>
</form>
```

---

## 📚 Ressources

- **Design System**: `src/lib/ui.ts`
- **Configuration de Marque**: `src/lib/brand.ts`
- **Modèle Économique**: `src/lib/pricing.ts`
- **CSS Global**: `src/app/globals.css`
- **Tokens de Couleur**: Variables CSS dans `globals.css`

---

## 🚀 Prochaines Étapes

1. Créer les pages d'authentification
2. Implémenter les dashboards (client, testeur, admin)
3. Brancher les API
4. Ajouter les workflows
5. Tester et déployer
