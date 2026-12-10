/** Textes de la landing (document de lancement V1, chapitre 4). Rien ici qui ne soit branché. */

export const REASSURANCE = ['Prêt en quelques minutes', 'Vos testeurs ou ceux de Qualio', 'Rapports précis, priorités claires', 'Testeurs → premiers utilisateurs', 'Sans carte bancaire']

export const PROBLEMS = [
  ['Des retours trop tardifs', 'Les premiers avis arrivent après le lancement, quand le mal est fait : un bug d’inscription, un paiement qui échoue, et l’utilisateur est parti.'],
  ['Des « c’est bien » qui n’aident pas', 'Un ami qui dit « pas mal » ne vous dit pas où il a bloqué, ni comment reproduire le problème.'],
  ['Personne pour essayer', 'Sans premiers utilisateurs, impossible de savoir si votre produit tient la route, et encore moins de trouver vos premiers clients.'],
] as const

/** Comment ça marche, avant le lancement (landing). */
export const TEST_STEPS = [
  { n: '01', title: 'Décrivez ce qu’il faut tester', text: 'L’adresse de votre SaaS, 3 à 5 parcours (s’inscrire, créer un client, générer une facture) et le profil de testeurs souhaité.' },
  { n: '02', title: 'De vrais testeurs les essaient', text: 'Invitez les vôtres avec un lien, ou ouvrez la campagne aux testeurs Qualio. Chacun rend un rapport structuré.' },
  { n: '03', title: 'Qualio vous dit quoi corriger', text: 'Taux de réussite par tâche, problèmes classés, étapes pour reproduire, puis des recommandations ajoutées à votre suivi.' },
] as const

/** Les choix de fin de mission d'un testeur : jamais de contact sans son accord. */
export const CONSENT_OPTIONS = ['Continuer à découvrir le produit', 'Bénéficier d’un essai gratuit', 'Obtenir une démonstration', 'Recevoir des informations sur les offres', 'Ne pas être recontacté'] as const

export const TESTER_STEPS = [
  { n: '01', title: 'Créez votre profil', text: 'Vos centres d’intérêt, vos appareils et vos navigateurs, pour recevoir des missions adaptées.' },
  { n: '02', title: 'Choisissez une mission', text: 'Un produit, quelques tâches, environ 15 minutes. L’adresse du produit vous est donnée une fois accepté.' },
  { n: '03', title: 'Rendez un rapport précis', text: 'Ce qui a marché, ce qui a bloqué, comment reproduire, ce que vous attendiez.' },
  { n: '04', title: 'Montez en grade', text: 'Chaque rapport validé vous rapproche du grade suivant et de campagnes plus intéressantes.' },
] as const

export const STEPS = [
  {
    n: '01',
    tag: 'Avis existants',
    title: 'Importez ou collez vos avis existants.',
    body: 'App Store iOS, export CSV ou simple copier-coller depuis Google, Trustpilot ou votre support : l’historique est classé dès la première minute.',
  },
  {
    n: '02',
    tag: 'Collecte continue',
    title: 'Posez le widget sur votre site ou app (optionnel).',
    body: 'Copiez un script léger. Vos utilisateurs laissent leur retour sans quitter leur parcours, et il arrive directement dans le même espace.',
  },
  {
    n: '03',
    tag: 'Synthèse IA',
    title: 'Repérez ce qui revient, avec les citations à l’appui.',
    body: 'Qualio regroupe les thèmes récurrents et affiche, pour chaque priorité, le nombre exact d’avis concernés et les verbatims qui la prouvent.',
  },
  {
    n: '04',
    tag: 'Décision & suivi',
    title: 'Votre équipe décide et suit l’effet dans le temps.',
    body: 'Rien n’est appliqué automatiquement : vous acceptez, reportez ou écartez chaque piste, puis suivez l’évolution des retours après vos correctifs.',
  },
] as const

export const AUDIENCES = [
  {
    tag: 'SaaS, apps & produit',
    title: 'Vos avis dictent la prochaine priorité.',
    body: 'Avis App Store, CSV support ou widget in-app : réunissez tous vos retours pour savoir quoi corriger en premier, citations clients à l’appui.',
    chips: ['App Store & CSV', 'Widget in-app', 'Priorités hebdo'],
  },
  {
    tag: 'Boutiques en ligne',
    title: 'Voyez la friction avant qu’elle ne coûte des ventes.',
    body: 'Livraison, paiement, retours : collez vos avis existants ou posez le widget pour traiter d’abord les sujets qui bloquent le plus de clients.',
    chips: ['Avis collés & CSV', 'Widget site', 'Suivi des frictions'],
  },
  {
    tag: 'Agences et freelances',
    title: 'Un espace clair par client.',
    body: 'Chaque client a son projet avec ses sources, ses synthèses et un rapport partageable par lien pour montrer ce qui remonte et ce qui progresse.',
    chips: ['Multi-projets', 'Rapport client', 'Recommandations'],
  },
] as const

/** Chaque ligne doit rester vraie : si une fonction n'est pas branchée, on retire la ligne. */
export const COMPARISON = [
  ['Lien de collecte + QR code', 'Non', 'Oui, inclus dès le Gratuit'],
  ['Badge de note & mur d’avis sur votre site', 'Non', 'Oui (3 avis en Gratuit, 12 en Pro)'],
  ['Avis cités à l’appui de chaque conseil', 'Selon ce que vous lui demandez', 'Oui, toujours'],
  ['Réponses IA prêtes à envoyer aux avis', 'À rédiger et recopier', 'Oui, en 1 clic (10 à 500/mois)'],
  ['Mémoire des avis d’une semaine à l’autre', 'Non, il faut tout recoller', 'Oui'],
  ['Collecte continue sur votre site', 'Non', 'Oui, avec le widget'],
  ['Rappel chaque semaine & alerte de hausse', 'Non', 'Oui, par email (Pro et Agence)'],
  ['Effet de vos décisions sur les avis', 'Non', 'Oui, avec le suivi des tendances'],
  ['Partage d’une tâche avec ses avis à l’appui', 'À recopier à la main', 'Oui : copie, e-mail, CSV ; lien et PDF avec Pro'],
] as const

export const FAQ = [
  {
    q: 'Comment fonctionne une campagne de test ?',
    a: 'Vous décrivez votre SaaS et les parcours à tester, puis vous invitez vos propres testeurs avec un lien ou vous ouvrez la campagne aux testeurs Qualio. Chaque testeur rend un rapport structuré, et Qualio en tire un rapport de validation avec le taux de réussite par tâche et les priorités à corriger.',
  },
  {
    q: 'Les testeurs peuvent-ils devenir mes clients ?',
    a: 'Ils peuvent devenir vos premiers utilisateurs, s’ils le souhaitent. À la fin de chaque test, le testeur choisit : essai gratuit, démonstration, informations, ou aucun contact. Vous ne recevez que les personnes qui ont dit oui. Qualio ne promet pas de clients : ce sont de vraies personnes, déjà familières avec votre produit, qui ont demandé à en savoir plus.',
  },
  {
    q: 'Qui sont les testeurs ?',
    a: 'Ceux que vous invitez vous-même avec votre lien, et des testeurs inscrits sur Qualio qui progressent par grades selon la qualité de leurs rapports. Un rapport n’améliore le grade d’un testeur que s’il est validé : le vôtre ou, sans réponse sous 7 jours, automatiquement.',
  },
  {
    q: 'Mes données ou celles de mes utilisateurs sont-elles exposées ?',
    a: 'Utilisez un compte de démonstration, jamais de vraies données sensibles. L’adresse de votre produit n’est révélée qu’aux testeurs acceptés. Le testeur garde la main sur ses informations : vous ne voyez son e-mail que s’il choisit d’être recontacté.',
  },
  {
    q: 'Faut-il installer quelque chose sur mon site ?',
    a: 'Non pour commencer : vous pouvez partager votre lien de collecte / QR code, importer un CSV ou analyser une app App Store. Pour afficher le widget ou le mur d’avis sur votre site, il suffit de coller une ligne de script.',
  },
  {
    q: 'Puis-je afficher mes avis sur mon site ?',
    a: 'Oui. Vous choisissez les avis à mettre en avant (uniquement ceux dont l’auteur a donné son accord), et vous collez un badge de note moyenne et/ou un mur d’avis sur votre site. Le badge affiche toujours la vraie moyenne de toutes vos notes.',
  },
  {
    q: 'Puis-je importer mes anciens avis ?',
    a: 'Oui, par import CSV, recherche App Store iOS ou copier-coller. Vos avis passés gardent leur date et sont analysés avec les nouveaux.',
  },
  {
    q: 'Comment savoir d’où vient une synthèse ?',
    a: 'Chaque thème renvoie aux avis qui le justifient. Les faits et les éléments incertains sont séparés, pour que vous puissiez vérifier.',
  },
  {
    q: 'L’IA décide-t-elle à ma place ?',
    a: 'Non. Qualio propose des recommandations sourcées et des brouillons de réponses. Votre équipe garde toujours la main.',
  },
  {
    q: 'Combien coûte le plan gratuit ?',
    a: 'Rien, sans limite de durée. Il inclut 1 projet, 50 avis analysés, le lien de collecte + QR code, le badge de note + mur de 3 avis, 10 réponses IA/mois et 2 synthèses manuelles sur 30 jours.',
  },
  {
    q: 'Que se passe-t-il si je dépasse 50 avis ?',
    a: 'Les avis reçus restent conservés. Ce qui dépasse la capacité analysée du plan Gratuit passe en lecture seule jusqu’à votre changement de plan. Rien n’est perdu.',
  },
  {
    q: 'Mes avis restent-ils privés ?',
    a: 'Vos avis ne sont visibles que de vous, sauf ceux que vous choisissez explicitement d’afficher sur votre site après accord de leur auteur.',
  },
  {
    q: 'Que se passe-t-il si je quitte Pro ?',
    a: 'Vos données restent. Ce qui dépasse la limite du plan Gratuit passe en lecture seule. Vous pouvez gérer ou arrêter votre abonnement depuis vos réglages.',
  },
] as const

/**
 * Témoignages : remplissez ce tableau avec de vrais retours (avec accord écrit, section 4.9).
 * Tant qu'il est vide, la bande « Bêta ouverte » prend sa place.
 */
export const TESTIMONIALS: { quote: string; name: string; role: string }[] = []
