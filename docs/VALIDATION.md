# Validation technique — DUO 1.0.1

## Correctif v1.0.1

Harmonisation des libellés Monsieur (A) et Madame (B). Les identifiants, données, fonctions sportives, comptes et règles de synchronisation restent intacts. Build statique et 37 tests unitaires réussis; validation de la sélection des deux profils, du mode Ensemble, des rubriques et de la reprise hors ligne aux deux tailles mobiles.

## Périmètre v1.0

Mise à jour incrémentale depuis v0.9. Nouveau logo original, palette vert forêt/sauge, écran d'accueil, barre de navigation à cinq entrées, page Plus et en-tête de séance compact. Les comptes, le programme annuel, les clés locales, la fusion Supabase, les règles SQL, les repères privés, les données et la configuration Vercel restent inchangés.

## Vérifications réalisées

- Compilation Next.js 16.5.3, TypeScript, export statique : réussis en mode local et en mode connecté avec seules variables publiques synthétiques.
- 37 tests unitaires existants réussis.
- Chromium mobile aux deux formats 375 × 812 et 390 × 844 : 12 parcours réussis (l'accueil et sa reprise hors ligne, la liste complète, le mode guidé, la progression, le calendrier annuel et le bilan, aux deux tailles). Aucun débordement horizontal dans les scénarios et contrôle visuel des écrans d'accueil et séance. La barre inférieure laisse une réserve de défilement.
- PWA : trois PNG originaux, dimensions 192, 512 et 180 px; manifeste et apple-touch-icon conservés aux mêmes chemins; nouveau cache par contenu. L'icône de marque est accessible hors ligne.
- SDK Supabase réel et API HTTP simulée dans deux contextes mobiles : rattachement volontaire, modifications hors ligne, fusion d'éditions sur les deux profils, résolution de conflits, import privé des repères, fusion des suivis, tiers refusé, déconnexion. Données de test exclusivement synthétiques.
- Migration même origine v0.9 → v1.0 : copie locale, métadonnées et enveloppe du duo (révision + modifications en attente) préservées exactement; séance et bilan accessibles hors ligne après rechargement.
- Aucun fichier de configuration secret, fichier JSON personnel, résultat de test personnel, dossier node_modules, out ou .next n'est livré dans l'archive. Les PNG livrés sont les nouveaux visuels de production, non des substituts de test.

## Limites

Déploiement Vercel et vérification Safari/iOS sur les deux iPhone à effectuer par l'utilisateur. Le projet Supabase réel n'a pas été interrogé : les essais cloud utilisent une simulation HTTP. Les applications installées sur iPhone peuvent garder leur ancienne icône en cache. Vérifier la synchronisation et sauvegarder les données avant toute suppression de raccourci ou opération sur le stockage. La copie locale demeure non chiffrée par DUO et la synchronisation fonctionne lorsque l'application est ouverte et en ligne.

Le programme et les critères d'adaptation restent ceux des versions validées. Les graphes sont descriptifs, la régularité n'est pas un score comparatif et aucun objectif de perte de poids chiffré n'est imposé.
