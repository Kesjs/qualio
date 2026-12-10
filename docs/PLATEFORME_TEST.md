# Plateforme de test (fusion Qualio)

Qualio couvre désormais tout le cycle : **tester** (avant le lancement) → **structurer** → **synthétiser et décider** → **convertir et prouver** (avis, widget, mur d'avis).

## Mise en ligne : l'ordre compte

1. **Exécuter les deux migrations, dans l'ordre**, dans le SQL Editor de Supabase (ou `supabase db push`) :
   - `20261208100000_testing_platform.sql` : 7 tables avec contraintes et RLS (lecture seule côté client, écritures par les routes serveur) ;
   - `20261210100000_testing_invites_rewards.sql` : lien d'invitation, code de récompense, et suppression de la lecture directe des campagnes par les testeurs (l'adresse du SaaS, l'accès de démo, le lien d'invitation et la récompense ne sortent que par l'API).
2. Vérifier que `CRON_SECRET` existe déjà dans Vercel (utilisé par les autres crons). Le nouveau cron `/api/cron/test-reports` (13 h UTC, déclaré dans `vercel.json`) valide automatiquement les rapports restés sans réponse du créateur depuis 7 jours.
3. Pousser le code sur `main`. Aucune nouvelle variable d'environnement n'est requise (la synthèse IA réutilise `OPENAI_API_KEY` / `GEMINI_API_KEY`).

## Parcours

| Rôle | Entrée | Ce qui existe |
|---|---|---|
| Créateur | `/dashboard/campaigns` | création/édition de campagne (tâches, grade minimum, bêta privée, récompense + code révélé à la validation), **lien d'invitation** (copie, WhatsApp, régénération), envoi en modération, pause/reprise/clôture, candidatures, rapports (valider / signaler), rapport final de validation, testeurs intéressés + export CSV |
| Testeur | `/tester` | onboarding profil, catalogue filtré par grade, candidature, mission (démarrer, rapport structuré), suivi, profil et progression, récompense révélée une fois le rapport validé |
| Public | `/testeurs`, `/test/<lien>` | page de recrutement des testeurs (à envoyer dans vos messages) et page d'invitation d'une campagne (sans révéler l'adresse du produit) |
| Admin | `/admin/campaigns` | modération des campagnes, rapports signalés, suspension de testeurs, statistiques |

## Lien d'invitation

Chaque campagne a un lien `/test/<jeton>`. Un testeur invité s'inscrit (profil testeur, puis retour automatique sur la campagne) et est **accepté d'emblée** tant qu'il reste des places ; sinon sa candidature reste en attente. L'invitation ignore le grade minimum, la bêta privée et la fenêtre de priorité de 24 h, mais jamais la suspension d'un testeur ni la règle « on ne teste pas sa propre campagne ». Le créateur peut régénérer le lien (l'ancien cesse de fonctionner).

## E-mails de notification

Envoyés après la réponse (jamais bloquants), idempotents via `email_log`, mêmes réglages que les autres e-mails de service (Resend ou SMTP) : candidature acceptée, rapport validé (avec la récompense), rapport signalé (avec le motif), campagne approuvée ou refusée, nouveau rapport reçu.

## Règles métier (testées)

- **Grades** : Explorateur → Confirmé (3 rapports validés sur 2 catégories) → Spécialiste (10 validés, fiabilité ≥ 80 %, 3 dans une catégorie) → Auditeur Élite (25 validés, fiabilité ≥ 90 %, ≤ 2 signalés). Seuils dans `src/lib/testing/grades.ts` (`GRADE_RULES`).
- **Avantages** : les campagnes publiques sont réservées 24 h aux Confirmé et plus ; les bêtas privées aux Spécialistes et plus ; chaque campagne peut exiger un grade minimum.
- **Validation** : jamais de progression sans jugement. Le créateur valide ou signale ; sans réponse sous 7 jours, validation automatique.
- **Confidentialité** : l'adresse du SaaS, l'accès de démonstration et les consignes détaillées ne sont visibles qu'après acceptation. Le créateur ne voit nom et e-mail d'un testeur que s'il a choisi d'être recontacté.
- **Plans** (`src/lib/billing/plans.ts`, clé `testing`) : Gratuit 1 campagne / 5 testeurs ; Pro 5 / 30 + ciblage par grade + synthèse IA + leads ; Agence 20 / 100 + bêtas privées.
- **Rapport final → suivi Qualio** : les parcours fragiles deviennent des recommandations (« Test bêta ») dans « Cette semaine », de façon idempotente.

## Vérifications à faire à la main après la migration

Les tests automatisés utilisent une base simulée ; les règles RLS ne peuvent être prouvées que sur Supabase. Avec deux comptes testeurs A et B et un créateur C :

1. A ne voit pas les rapports de B (`select * from test_reports` avec la session de A).
2. A ne voit pas une campagne `draft`, `pending_review` ou `rejected`.
3. Un créateur autre que C ne voit ni les candidatures ni les rapports de C.
4. Aucun utilisateur connecté ne peut écrire directement dans ces tables (insert/update refusés).

## Ce qui n'est pas inclus (volontairement)

- Campagnes rémunérées (Stripe Connect), classement public, badges graphiques : à ouvrir quand la communauté tourne.
- Envoi de captures : lien http(s) (Loom, Drive…) plutôt que téléversement, pour éviter un stockage non sécurisé.
- Notification d'une nouvelle candidature au créateur : volontairement absente pour éviter le bruit (les statuts se rafraîchissent toutes les 15 s sur le tableau de bord).
- La page `/produit` décrit toujours le produit côté avis : elle reste exacte, mais n'a pas été réécrite.
- `database.types.ts` n'est pas régénéré : les nouvelles tables passent par un client non typé, comme les modules existants.
