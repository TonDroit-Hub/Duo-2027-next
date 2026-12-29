# DUO 2027 — v0.4.0

Migration de la v0.3 fournie vers **Next.js 16 / React 19 / TypeScript 5**. Interface en français, mobile et hors ligne. Cette version vise la parité fonctionnelle, pas encore un nouveau programme sportif.

## 1. Préparer le nouveau dépôt (sans modifier la v0.3)

1. Sur chacun des iPhone, dans DUO 0.3 : **Programme → Exporter mes données**. Enregistrer le fichier JSON dans Fichiers avec un nom distinct par appareil. Ne pas publier ces sauvegardes dans GitHub.
2. Décompresser le ZIP. Les fichiers `package.json`, `package-lock.json`, `app/`, `components/`, `lib/`, `public/`, `scripts/` sont directement à la racine de ce dossier.
3. Copier les **trois PNG originaux** depuis le dossier `icons/` du dépôt stable dans `public/icons/` : `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`. Les images n'ont pas été fournies avec les sources; aucun remplacement graphique n'est imposé. Le fichier texte situé dans ce dossier peut être supprimé.
4. Créer un dépôt privé indépendant, par exemple `duo-2027-next`. Importer le contenu décompressé (pas le ZIP ni le dossier englobant). Ne pas supprimer le dépôt stable ni son déploiement Vercel.
5. Créer un nouveau projet Vercel depuis ce nouveau dépôt. Ne pas modifier le domaine ou le projet de la v0.3.

## 2. Réglages Vercel

Les réglages figurent déjà dans `vercel.json`. Vérifier ces valeurs dans la configuration du nouveau projet.

| Réglage | Valeur |
|---|---|
| Framework Preset | Other |
| Root Directory | racine du dépôt |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `out` |
| Node.js | 22.x ou 24.x |
| Environment Variables | aucune |

**Other est volontaire.** DUO est bien compilé par Next.js; cette version utilise l'export statique de Next.js pour permettre la précache intégrale de ses ressources. Le script de production génère `out/sw.js` à partir de la liste des fichiers compilés. Vercel doit servir le résultat `out/`, non le dossier `public/`. Le dossier `out/` n'est pas à téléverser dans GitHub : il est créé au moment de la compilation. Quand DUO aura besoin de routes côté serveur, nous pourrons passer à un déploiement Next.js dynamique et revoir le mode hors ligne.

## 3. Validation sur vos téléphones

- Attendre un déploiement Vercel réussi. Ouvrir **la nouvelle URL HTTPS** dans Safari.
- Installer la nouvelle version depuis Partager → Sur l'écran d'accueil; l'ancienne doit rester installée. Si nécessaire sélectionner Ouvrir comme app web (selon iOS).
- Ouvrir DUO depuis l'icône de la nouvelle version. Le stockage de la nouvelle URL est distinct : un historique vide est normal avant import.
- Programme → Restaurer une sauvegarde JSON. Choisir la sauvegarde de cet appareil. Confirmer le remplacement des données locales de la **nouvelle** version. Vérifier les données, notamment l'historique et les mensurations. Attention : l'import remplace, il ne fusionne pas.
- Effectuer les tests ci-dessous. Conserver le JSON original et l'ancienne version jusqu'à validation sur les deux appareils.

### Checklist de validation

1. Onglets Séance, Historique, Mesures, Exercices, Programme visibles.
2. Chaque profil et mode Ensemble affichent les mêmes prescriptions qu'en 0.3.
3. Fiches techniques et variantes accessibles (17 entrées d'origine, y compris deux libellés du gainage).
4. Cocher des séries et saisir des résultats; ouvrir une fiche, revenir : les changements restent présents.
5. Chronomètre 60/90 secondes, arrêt, passage à un autre onglet.
6. Valider les séances de test séparément; historique, ressenti, performances.
7. Ajouter une mesure de test et vérifier l'ancienne sauvegarde importée.
8. Exporter une sauvegarde de la v0.4 et vérifier sa présence dans Fichiers.
9. Dans Programme, attendre que l'état du hors-ligne soit prêt. Fermer complètement l'app; activer le mode avion; rouvrir, ouvrir les exercices et l'historique; saisir une série et vérifier qu'elle reste après réouverture.
10. Retourner en ligne. Confirmer la version affichée v0.4. Conserver v0.3 jusqu'à validation des deux téléphones.

Les tests peuvent modifier des données. Après validation, restaurer la sauvegarde d'origine dans la v0.4 si l'on souhaite supprimer les entrées de test. Ne pas écraser des séances réelles nouvelles.

## 4. Exécution locale (facultatif)

Node 22 ou 24 + npm. Depuis la racine :

```sh
npm ci
npm run dev       # développement (pas de service worker)
npm test          # tests de compatibilité du stockage et du programme
npm run build     # compilation + export + précache PWA
npm run typecheck # vérification TypeScript après build
npm run preview  # serveur de l'export de production, port 4173
```

Les tests navigateur facultatifs dans `tests/browser_smoke.py` nécessitent Playwright Python et Chromium. Par exemple, après installation de Playwright et de son navigateur : `python tests/browser_smoke.py` pendant que `npm run preview` est en cours. Les données utilisées sont synthétiques.

## 5. Architecture

- `app/` : App Router, layout et page, CSS original adapté aux zones sûres iOS.
- `components/` : navigation/orchestration, séance, chronomètre, historique, mesures, détails des exercices et programme.
- `lib/` : prescriptions d'origine, fiches techniques, types métier, dates/identifiants et stockage.
- `public/` : manifeste original et emplacement des icônes.
- `scripts/` : génération du service worker à chaque compilation; cache distinct par empreinte des ressources. Les données sportives ne sont pas stockées dans ce cache.
- `tests/` : vérifications du format de sauvegarde, dates et prescriptions, plus test d'interaction facultatif.

## 6. Données et limites

Clé locale conservée : `duo2027-v1`. Les champs `sessions`, `actual`, `completed` et `measures` gardent leur structure 0.3. Les champs supplémentaires sont conservés. Une ancienne sauvegarde sans `actual` ou `completed` reçoit des objets vides. Un JSON invalide est refusé; un contenu local illisible n'est pas écrasé automatiquement. La clé date + profil + index des exercices reste compatible. La semaine de la v0.3 démarre le dimanche; la migration ne modifie pas cette convention.

Le programme est toujours celui de la v0.3 : sept jours types, deux prescriptions, 17 fiches, six phases indicatives. Objectifs annuels adaptatifs, comptes, IndexedDB, Supabase et sync ne sont pas implémentés. La logique de données est désormais séparée pour les préparer. Les résultats de bilan initiaux ne sont pas des entrées historiques de la v0.3 et n'ont pas été inventés dans la migration.

Les applications web peuvent perdre leurs données locales (suppression des données du site, changement d'origine, comportement iOS). Exporter régulièrement. Avant ajout de Supabase, concevoir l'authentification, l'autorisation par profil et une stratégie de synchronisation avec résolution des conflits. Le site statique ne comporte pas d'authentification et peut être accessible à qui connaît son adresse selon les réglages d'hébergement; les données saisies restent sur l'appareil, elles ne sont pas envoyées à un serveur. Les données corporelles et sportives sont personnelles : ne jamais envoyer les sauvegardes dans le dépôt.
