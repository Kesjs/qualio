# Phase 2 - Checklist de Développement

## 🎯 Objectif
Implémenter l'authentification, les dashboards de base, et brancher la base de données Supabase.

---

## 🔐 Authentification (3-4 jours)

### Supabase Setup
- [ ] Créer un projet Supabase
- [ ] Configurer l'authentification par email
- [ ] Créer les tables `users`, `user_profiles`, `tester_profiles`, `company_profiles`
- [ ] Configurer les RLS policies
- [ ] Générer les migrations SQL

### Pages Authentification
- [ ] `src/app/(auth)/login/page.tsx`
- [ ] `src/app/(auth)/register/page.tsx`
- [ ] `src/app/(auth)/register/client/page.tsx`
- [ ] `src/app/(auth)/register/tester/page.tsx`
- [ ] `src/app/(auth)/forgot-password/page.tsx`
- [ ] `src/app/(auth)/reset-password/[token]/page.tsx`

### Logic Authentification
- [ ] Créer `src/lib/supabase/client.ts` si absent
- [ ] Créer `src/lib/supabase/server.ts` pour les Server Components
- [ ] Implémenter Server Actions pour login/register
- [ ] Créer `src/middleware.ts` pour protéger les routes
- [ ] Ajouter Logout functionality

### Configuration
- [ ] `.env.local` - Variables d'environnement Supabase
- [ ] `src/lib/supabase/config.ts` - Configuration initiale

---

## 📱 Dashboards de Base (3-5 jours)

### Dashboard Client
- [ ] `src/app/(authenticated)/(client)/layout.tsx`
- [ ] `src/app/(authenticated)/(client)/page.tsx` (dashboard principal)
- [ ] `src/app/(authenticated)/(client)/campaigns/page.tsx`
- [ ] `src/app/(authenticated)/(client)/campaigns/new/page.tsx`
- [ ] `src/app/(authenticated)/(client)/campaigns/[id]/page.tsx`
- [ ] `src/app/(authenticated)/(client)/reports/page.tsx`
- [ ] `src/app/(authenticated)/(client)/billing/page.tsx`

### Dashboard Testeur
- [ ] `src/app/(authenticated)/(tester)/layout.tsx`
- [ ] `src/app/(authenticated)/(tester)/page.tsx` (dashboard principal)
- [ ] `src/app/(authenticated)/(tester)/campaigns/page.tsx`
- [ ] `src/app/(authenticated)/(tester)/campaigns/[id]/page.tsx`
- [ ] `src/app/(authenticated)/(tester)/missions/page.tsx`
- [ ] `src/app/(authenticated)/(tester)/missions/[id]/submit/page.tsx`
- [ ] `src/app/(authenticated)/(tester)/rewards/page.tsx`

### Dashboard Admin
- [ ] `src/app/(authenticated)/(admin)/layout.tsx`
- [ ] `src/app/(authenticated)/(admin)/page.tsx`
- [ ] `src/app/(authenticated)/(admin)/users/page.tsx`
- [ ] `src/app/(authenticated)/(admin)/campaigns/page.tsx`
- [ ] `src/app/(authenticated)/(admin)/reports/page.tsx`

---

## 💾 Base de Données (2-3 jours)

### Tables principales
- [ ] `users` table
- [ ] `user_profiles` table
- [ ] `tester_profiles` table
- [ ] `company_profiles` table
- [ ] `products` table
- [ ] `campaigns` table
- [ ] `campaign_tasks` table
- [ ] `campaign_audience` table
- [ ] `test_assignments` table
- [ ] `test_reports` table
- [ ] `report_evidence` table
- [ ] `wallets` table
- [ ] `wallet_transactions` table
- [ ] `payouts` table

### Relations & Indexes
- [ ] Créer toutes les foreign keys
- [ ] Ajouter les indexes sur les colonnes fréquemment recherchées
- [ ] Configurer les cascades appropriées

### RLS Policies
- [ ] Policies pour les users
- [ ] Policies pour les campaigns
- [ ] Policies pour les reports
- [ ] Policies pour les wallets

### Migrations
- [ ] Exporter les migrations depuis Supabase
- [ ] Stocker dans `supabase/migrations/`
- [ ] Documenter les changements

---

## 🔗 API Routes (3-4 jours)

### Campagnes
- [ ] `POST /api/campaigns` - Créer une campagne
- [ ] `GET /api/campaigns` - Lister les campagnes de l'utilisateur
- [ ] `GET /api/campaigns/[id]` - Détail d'une campagne
- [ ] `PUT /api/campaigns/[id]` - Éditer une campagne
- [ ] `DELETE /api/campaigns/[id]` - Supprimer une campagne

### Rapports
- [ ] `POST /api/reports` - Soumettre un rapport
- [ ] `GET /api/reports` - Lister les rapports
- [ ] `GET /api/reports/[id]` - Détail d'un rapport
- [ ] `PATCH /api/reports/[id]/validate` - Valider un rapport

### Wallets
- [ ] `GET /api/wallets` - Consulter le portefeuille
- [ ] `GET /api/wallets/transactions` - Lister les transactions
- [ ] `POST /api/wallets/payout` - Demander un retrait

### Notifications
- [ ] `GET /api/notifications` - Lister les notifications
- [ ] `PATCH /api/notifications` - Marquer comme lu

### Utilisateurs
- [ ] `GET /api/users/profile` - Profil de l'utilisateur
- [ ] `PUT /api/users/profile` - Mettre à jour le profil

---

## 🎮 Workflows (2-3 jours)

### Création Campagne
- [ ] Validation du formulaire côté client
- [ ] Validation côté serveur
- [ ] Création dans la DB
- [ ] Mise à jour du statut (draft → pending)
- [ ] Notification admin

### Candidature Testeur
- [ ] Afficher les campagnes disponibles
- [ ] Filtrer selon le profil du testeur
- [ ] Enregistrer la candidature
- [ ] Notification au client

### Soumission Rapport
- [ ] Afficher la mission
- [ ] Formulaire de soumission (réponses, screenshots)
- [ ] Upload des preuves (Supabase Storage)
- [ ] Enregistrer le rapport
- [ ] Notification au client

### Validation Rapport
- [ ] Admin vérifie les rapports en attente
- [ ] Validation auto si critères OK
- [ ] Mise à jour du solde testeur
- [ ] Notification testeur

### Paiement Testeur
- [ ] Testeur demande un retrait
- [ ] Vérification du solde
- [ ] Intégration Stripe/Mobile Money
- [ ] Mise à jour du statut
- [ ] Confirmation

---

## 🔧 Intégrations Tierces (2-3 jours)

### Stripe (Paiements)
- [ ] Créer compte Stripe
- [ ] Implémenter `.env.local` variables
- [ ] Server Actions pour créer checkout sessions
- [ ] Webhook pour confirmer les paiements
- [ ] Tests avec Stripe Test Mode

### Resend (Email)
- [ ] Créer compte Resend
- [ ] Implémenter `.env.local` variables
- [ ] Templates email (confirmation, notifications)
- [ ] Server Actions pour envoyer les emails
- [ ] Tests en développement

### Supabase Storage (Fichiers)
- [ ] Configurer les buckets
- [ ] Implémenter les upload handlers
- [ ] Générer les signed URLs
- [ ] Implémenter la suppression de fichiers

---

## ✅ Tests (1-2 jours)

### Unit Tests
- [ ] Tests des Server Actions
- [ ] Tests des utilitaires (pricing, formatting)
- [ ] Tests des composants

### Integration Tests
- [ ] Tests du flux d'authentification
- [ ] Tests du flux de création campagne
- [ ] Tests du flux de soumission rapport

### E2E Tests
- [ ] Tests complets des workflows principaux

---

## 📱 Responsive & Polishing (1-2 jours)

- [ ] Vérifier tous les breakpoints
- [ ] Tester le mode sombre sur toutes les pages
- [ ] Vérifier l'accessibilité (WCAG)
- [ ] Ajouter les loading states
- [ ] Ajouter les error boundaries
- [ ] Implémenter les animations (Framer Motion)

---

## 📊 Monitoring & Performance (1 jour)

- [ ] Ajouter Sentry pour les erreurs
- [ ] Implémenter les analytics
- [ ] Vérifier les Core Web Vitals
- [ ] Optimiser les images
- [ ] Vérifier les bundle sizes

---

## 📝 Documentation & Deployment (1-2 jours)

### Documentation
- [ ] README.md à jour
- [ ] Architecture docs
- [ ] API docs (OpenAPI/Swagger)
- [ ] Guide de contribution

### Deployment
- [ ] Configuration Vercel
- [ ] Variables d'environnement production
- [ ] Migrations DB production
- [ ] Tests en production staging
- [ ] Deployment checklist

---

## 🚨 Points d'attention

- **Sécurité**: RLS policies bien configurées
- **Données**: Validations côté serveur strictes
- **UX**: States de chargement et erreurs partout
- **Performance**: Pagination sur les listes
- **Accessibilité**: ARIA labels sur les composants
- **Testing**: Tests des workflows critiques

---

## 📅 Timeline estimée

- **Authentification**: 3-4 jours ⏰
- **Dashboards**: 3-5 jours ⏰
- **Base de données**: 2-3 jours ⏰
- **API routes**: 3-4 jours ⏰
- **Workflows**: 2-3 jours ⏰
- **Intégrations**: 2-3 jours ⏰
- **Tests**: 1-2 jours ⏰
- **Polishing**: 1-2 jours ⏰
- **Monitoring & Docs**: 2-3 jours ⏰

**Total estimé: 20-30 jours** (4-6 semaines avec 1 dev full-time)

---

## 🎯 Priorités

1. **MVP Critique**: Auth → Dashboards → DB → API Campagnes/Rapports
2. **Essential**: Wallets → Notifications
3. **Nice to have**: Analytics → Advanced Features

---

## 📞 Notes

Utilisez `COMPOSANTS_QUALIO.md` comme référence pour tous les composants disponibles.
Consultez les patterns dans `EXEMPLE_PAGE_CLIENT.tsx` pour construire les pages.

Prêt à commencer? 🚀
