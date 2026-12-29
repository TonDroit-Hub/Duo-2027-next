# Validation technique — DUO 0.5

## Périmètre

Source de départ : archive v0.4 Next.js précédemment livrée et validée par les utilisateurs. Aucun accès ni publication directe sur leur dépôt ou domaine. Prescriptions, bibliothèque, icônes à conserver et configuration Vercel inchangées.

## Vérifications réalisées

- Compilation de production Next.js : réussie, TypeScript compris.
- Tests unitaires : **11/11** (5 compatibilité v0.3/v0.4 et 6 nouveaux tests de mode couple ; vérification des 7 jours pour les deux profils).
- Tests Chromium mode guidé : deux tailles d'écran, 375 × 812 et 390 × 844.
  - Appariement et récupération du partenaire quand aucune série n'est prévue.
  - Statuts indépendants, passer/annuler, blocage du tour jusqu'à résolution, ressenti, technique et arrêt en cas d'inconfort.
  - Chronomètres individuels avec pause, compte à rebours seconds, inscription explicite de la durée, repos commun.
  - Bilan partiel des deux profils, sauvegarde locale et historique, export/import sans perte.
  - Après fermeture de l'onglet et réouverture hors ligne, reprise au premier tour non traité.
- Tests Chromium de non-régression : les deux tailles précédentes (séances en liste, profils, fiches, mensurations, historique, ancien import JSON, chronomètre, export, rejet de JSON invalide, hors ligne).
- Test de mise à jour sur **la même origine locale** : v0.4 ouverte avec une série enregistrée ; publication simulée v0.5 ; notification et rechargement ; remplacement du cache ; sauvegarde identique octet pour octet ; réouverture hors ligne.
- Inspection visuelle du mode guidé sur écran mobile.

Pour les tests PWA, les PNG temporaires utilisés dans les builds locaux ne sont pas livrés dans l'archive. Les trois véritables icônes restent dans le dépôt de l'utilisateur.

## Reste à confirmer par l'utilisateur

Comportement sur le domaine Vercel réel et sur Safari des iPhone 11 Pro et 12. Le projet stable n'a pas été modifié. Les chronomètres actifs ne survivent pas à un rechargement; les performances, ressentis et séries passées sont persistants. La collecte ne déclenche pas de progression automatique. Pas de synchronisation entre téléphones.
