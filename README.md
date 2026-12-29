# DUO 2027 — v0.5.0

Next.js 16 / React 19 / TypeScript 5. App web installable, en français, utilisable hors ligne. La v0.5 ajoute le **mode couple hybride** sans changer les prescriptions de fondations de v0.4.

## Mise à jour depuis v0.4

1. Sur les deux iPhone, exporter les données depuis **Programme → Exporter mes données**. Conserver les JSON dans Fichiers, séparément; ne jamais les verser au dépôt.
2. Décompresser l'archive de mise à jour; copier **son contenu** à la racine du dépôt existant `duo-2027-next`, en remplaçant les fichiers de même nom et en ajoutant les nouveaux. Conserver tous les autres fichiers (en particulier `public/icons/*.png`, le manifeste, `next.config.ts`, `vercel.json`).
3. Valider le tout dans **un seul commit**. Aucun nouveau dépôt, projet Vercel, compte ou variable d'environnement.
4. Attendre le déploiement de production Vercel. Garder la même URL et le même écran d'accueil.
5. Ouvrir DUO en ligne. Si l'application affiche « Une mise à jour est prête », toucher Recharger. Au besoin fermer puis rouvrir l'application en ligne; vérifier le numéro v0.5 avant de commencer les tests.
6. Vérifier les anciennes entrées dans Historique et Mesures. La clé locale `duo2027-v1` demeure inchangée; l'import n'est nécessaire qu'en cas de perte ou de changement d'origine. Il remplace le contenu du stockage, ne fusionne pas les sauvegardes.

### Configuration Vercel conservée

| Réglage | Valeur |
|---|---|
| Framework | Other |
| Root Directory | Racine |
| Install | `npm ci` |
| Build | `npm run build` |
| Output | `out` |
| Node | 22.x ou 24.x |
| Variables d'environnement | Aucune |

Next.js compile en export statique. Le service worker est généré dans `out/sw.js` à chaque compilation, avec cache identifié par le contenu.

## Mode couple hybride

Choisir **Séance → jour → Ensemble**. Le mode guidé s'affiche. « Liste complète » reste disponible.

- Les mouvements de même famille sont associés en conservant l'ordre et les index de chaque prescription. Les séries supplémentaires d'un seul profil laissent l'autre en récupération.
- Chaque bloc possède plusieurs séries (tours). Saisir le nombre réellement effectué, puis valider **individuellement**, ou passer la série. Une série passée n'est pas comptée comme validée. On peut annuler ce statut.
- Chaque compteur de travail est indépendant. Pour un exercice à répétitions, le compteur indique le temps écoulé. Pour un exercice chronométré, le compte à rebours utilise la durée prescrite ou la borne basse d'un intervalle (par ex. 15 s sur 15–20 s). « Reporter » inscrit les secondes mesurées sans valider la série. Les durées ne sont pas imposées; ne pas chercher à terminer à tout prix.
- Le repos commun 60/90 s est manuel et peut être mis en pause, repris ou arrêté.
- Le ressenti et la qualité technique sont facultatifs et rattachés à chaque exercice, pas à chaque série. En cas d'inconfort, l'application affiche l'arrêt du mouvement et permet de passer les séries restantes sans toucher au programme du partenaire. Les séries déjà validées sont conservées.
- La suite du tour se débloque quand les deux séries prévues ont été validées ou passées. « Plan » permet de revenir à un tour précis. « Bilan » permet de terminer même partiellement. L'application demande confirmation si des séries restent à faire.
- Le bilan peut être enregistré par profil ou en une seule action pour les deux. Une séance par date et profil : si elle existe déjà, l'application demande confirmation avant de la mettre à jour.
- Lors de la réouverture du mode guidé, DUO reprend au premier tour non traité; les résultats, ressentis et séries passées sont enregistrés immédiatement. Les chronomètres de travail sont réinitialisés si l'on quitte le tour; un rechargement réinitialise aussi le repos. Il n'y a pas de déclenchement ou validation automatique.

### Checklist iPhone

- v0.5 visible après actualisation.
- Historiques et mensurations de v0.4 encore présents.
- Lundi, Ensemble : 12 pompes murales pour A, 8 pour B. Validation A seule ne valide pas B.
- Passer une série, annuler, passer à la suivante.
- Sur un mouvement supplémentaire, l'autre profil affiche Récupération.
- Lancer les deux chronomètres indépendamment, tester pause et reprise; vérifier le repos commun.
- Choisir un ressenti et une technique, signaler un inconfort sur un test fictif, vérifier la possibilité de passer les séries restantes.
- Enregistrer le bilan des deux profils; vérifier historique distinct, ressenti et séries passées.
- Switcher en Liste complète et en profil individuel : données identiques.
- Après mise en cache, mode avion, fermeture puis réouverture, reprise au premier tour non traité.
- Restaurer éventuellement le JSON sauvegardé pour retirer les données de test, seulement si aucune nouvelle donnée réelle ne serait perdue.

## Développement

```sh
npm ci
npm run dev
npm test
npm run build
npm run typecheck
npm run preview
```

Tests navigateur facultatifs (Python Playwright + Chromium) : `python tests/guided_browser.py` et `python tests/browser_smoke.py` lorsque le serveur `npm run preview` est démarré. Voir docs/VALIDATION.md.

## Données et limites

La clé locale `duo2027-v1` et les champs `sessions`, `actual`, `completed`, `measures` sont maintenus. Les champs optionnels `skipped`, `exerciseFeedback` et `sessionFeels` sont ajoutés sans réécriture systématique du passé; les bilans nouvellement enregistrés intègrent les séries validées/passées et le ressenti par exercice. Les sauvegardes des anciennes versions restent importables. Une sauvegarde invalide n'écrase pas les données.

Les 7 journées types, les deux prescriptions et les 17 fiches techniques restent identiques. Il n'y a ni progression automatique, ni calendrier annuel dynamique, ni authentification, ni synchronisation Supabase. Deux téléphones conservent des données distinctes; le mode couple est un écran commun sur un même appareil. Exporter régulièrement, car le stockage local peut être effacé par le système ou une suppression des données du site.
