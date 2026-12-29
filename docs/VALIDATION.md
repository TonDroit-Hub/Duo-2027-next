# Validation technique de DUO 0.4

## Périmètre

Migration à partir des trois fichiers transmis de DUO 0.3. Les trois PNG d'origine n'étaient pas fournis.

## Tests effectués

- Installation des dépendances et création de package-lock.json : réussies.
- Compilation Next.js de production, TypeScript et export statique : réussis.
- Tests unitaires Node : 5/5 réussis.
- Test de fumée navigateur Chromium aux résolutions 375 × 812 et 390 × 844 : 2/2 réussis.
  - Restauration d'une sauvegarde synthétique compatible v0.3 et vérification de son contenu.
  - Deux profils, séries cochées, résultats numériques, navigation et retour depuis une fiche.
  - Historique distinct pour les deux profils, mensurations, chronomètre.
  - Affichage de 17 entrées bibliothèque, export JSON, rejet d'un JSON invalide.
  - Réouverture en mode hors ligne dans un nouvel onglet avec la session de stockage existante et les résultats conservés.
  - Aucun débordement horizontal sur la séance testée, aucune exception JavaScript détectée.
- Inspection visuelle de la séance sur écran 390 × 844.

Le test PWA s'est déroulé avec des PNG de test dans le dossier de sortie généré pour vérifier la précache et reproduire le déploiement avec les chemins attendus. Ces PNG temporaires ne figurent pas dans le projet livré; remettre les trois icônes d'origine dans public/icons avant le déploiement.

## À confirmer

- Installation et stockage Safari/écran d'accueil sur les iPhone 11 Pro et 12 réels.
- Import des véritables sauvegardes de chaque appareil.
- Comportement du service worker sous HTTPS Vercel et lors d'une mise à jour réelle.
- Aucune synchronisation distante ni authentification en 0.4.

Les données de test sont fictives; aucun export de performances personnelles n'est inclus dans ce projet.
