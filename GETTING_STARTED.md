# Getting Started - Qualio Development

Bienvenue! Ce guide te aide à démarrer le développement de Qualio.

---

## 📚 Documentation

Lis **en priorité**:

1. **[PHASE_1_SUMMARY.md](./PHASE_1_SUMMARY.md)** - Résumé de ce qui existe
2. **[COMPOSANTS_QUALIO.md](./COMPOSANTS_QUALIO.md)** - Comment utiliser les composants
3. **[PHASE_2_CHECKLIST.md](./PHASE_2_CHECKLIST.md)** - Prochaines étapes

---

## 🚀 Setup Initial

### 1. Installer les dépendances
```bash
npm install
# ou
pnpm install
```

### 2. Configuration d'environnement
```bash
# Copier le fichier d'exemple
cp .env.example .env.local

# Ajouter les variables Supabase (à partir de Supabase dashboard)
# NEXT_PUBLIC_SUPABASE_URL=...
# NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

### 3. Lancer le serveur de développement
```bash
npm run dev
# Ouvre http://localhost:3000
```

---

## 📂 Structure du Projet

```
src/
├── app/                    # Pages et routes Next.js
│   ├── (public)/          # Pages publiques
│   ├── (auth)/            # Pages d'authentification
│   ├── (authenticated)/   # Pages protégées par authentification
│   │   ├── (client)/
│   │   ├── (tester)/
│   │   └── (admin)/
│   ├── api/               # API routes
│   └── globals.css        # Design system (tokens de couleur)
│
├── components/
│   ├── dashboard/         # 🆕 Composants dashboard (CampaignForm, etc.)
│   ├── shell/             # 🆕 Layout principal (AppShell, PageHeader)
│   ├── ui/                # Composants UI basiques
│   ├── auth/              # Composants d'authentification
│   ├── landing/           # Composants landing page
│   ├── marketing/         # Composants marketing
│   └── ...
│
├── lib/
│   ├── brand.ts           # 🆕 Configuration marque
│   ├── ui.ts              # 🆕 Design system (classes Tailwind)
│   ├── pricing.ts         # 🆕 Modèle économique
│   ├── supabase/          # Configuration Supabase
│   └── utils.ts           # Utilitaires généraux
│
├── hooks/
├── context/
└── types/
```

---

## 🎨 Utiliser les Composants

### Importer depuis @/components
```tsx
// Shell & Layout
import { AppShell, PageHeader, Empty } from '@/components'

// Dashboard
import { CampaignForm, CampaignCard, StatsCard } from '@/components'

// Design System
import { btnPrimary, panel, input } from '@/lib/ui'
import { money, KINDS } from '@/lib/pricing'
```

### Exemple complet
```tsx
'use client'

import { AppShell, PageHeader } from '@/components'
import { CampaignCard } from '@/components'
import { btnPrimary } from '@/lib/ui'

export default function CampaignsPage() {
  const navigationItems = [
    { label: 'Dashboard', href: '/client', icon: HomeIcon },
    { label: 'Campaigns', href: '/client/campaigns', icon: Zap },
  ]

  return (
    <AppShell nav={navigationItems} role="client">
      <PageHeader
        title="Mes Campagnes"
        actions={<button className={btnPrimary}>Nouvelle</button>}
      />
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {campaigns.map(campaign => (
          <CampaignCard key={campaign.id} {...campaign} />
        ))}
      </div>
    </AppShell>
  )
}
```

---

## 🎨 Design System

### Tokens de Couleur
Définis dans `src/app/globals.css`:

```css
--color-brand: #ee6018        /* Orange Signal */
--color-surface: #FFFFFF      /* Blanc */
--color-elevated: #F3F4F6     /* Gris clair */
--color-text-primary: #111827 /* Noir */
```

Utilisables partout avec des classes Tailwind:
```tsx
<button className="bg-brand text-white">Cliquer</button>
<div className="bg-surface text-ink-primary">Contenu</div>
```

### Classes Réutilisables
```tsx
import { btnPrimary, btnSecondary, input, panel } from '@/lib/ui'

// Boutons
<button className={btnPrimary}>Action</button>
<button className={btnSecondary}>Secondaire</button>

// Inputs
<input className={input} />

// Conteneurs
<div className={panel}>Contenu</div>
```

---

## 🔐 Authentification

### À implémenter en Phase 2

Pour l'instant, les routes d'authentification sont protégées par:
- `src/middleware.ts` (à créer)
- Supabase Auth (à configurer)

### Setup Supabase
1. Créer un projet Supabase
2. Copier les clés d'authentification
3. Ajouter les variables d'environnement
4. Implémenter les migrations DB

---

## 💾 Base de Données

### Tables à créer (Phase 2)
- users, user_profiles, tester_profiles, company_profiles
- products, campaigns, campaign_tasks
- test_assignments, test_reports
- wallets, wallet_transactions

Voir `PHASE_2_CHECKLIST.md` pour le détail.

---

## 🧪 Tests

### Lancer les tests
```bash
npm run test
```

### Tests à ajouter
- Unit tests des composants
- Integration tests des workflows
- E2E tests avec Playwright

---

## 📦 Build & Deployment

### Build local
```bash
npm run build
npm run start
```

### Deployment sur Vercel
```bash
# Vercel détecte automatiquement Next.js
# Ajouter les variables d'environnement dans Vercel dashboard
# Déployer avec: git push
```

---

## 🐛 Debugging

### Mode Dev
```bash
npm run dev
```

Accéder à http://localhost:3000

### Logs
- Browser console: `F12`
- Terminal: Regarde la sortie du serveur Next.js

### Erreurs courantes

**"Module not found"**
- Vérifier que l'import path est correct (utiliser @/ alias)

**"Supabase not configured"**
- Vérifier que `.env.local` a les bonnes variables

**"Tailwind not working"**
- Vérifier que les classes Tailwind sont utilisées (pas de styles inline)

---

## 📋 Workflow de développement

1. **Créer une branche**
   ```bash
   git checkout -b feature/ma-feature
   ```

2. **Faire les changements**
   - Utiliser les composants existants
   - Consulter le design system
   - Écrire des tests

3. **Tester localement**
   ```bash
   npm run dev
   ```

4. **Commit & Push**
   ```bash
   git add .
   git commit -m "feat: description claire"
   git push origin feature/ma-feature
   ```

5. **Pull Request**
   - Lier les issues
   - Décrire les changements
   - Demander une review

---

## 🎓 Ressources

- **Next.js**: https://nextjs.org/docs
- **Tailwind CSS**: https://tailwindcss.com/docs
- **Supabase**: https://supabase.com/docs
- **React**: https://react.dev
- **TypeScript**: https://www.typescriptlang.org/docs/

---

## 📞 Questions?

- Lire `COMPOSANTS_QUALIO.md` pour les exemples
- Consulter `EXEMPLE_PAGE_CLIENT.tsx`
- Vérifier les fichiers sources (bien commentés)

---

## ✅ Checklist avant de commencer

- [ ] Dépendances installées
- [ ] `.env.local` configuré
- [ ] `npm run dev` fonctionne
- [ ] Tu as lu `PHASE_1_SUMMARY.md`
- [ ] Tu as lu `COMPOSANTS_QUALIO.md`

**Prêt à coder? Let's go! 🚀**
