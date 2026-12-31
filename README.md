# DUO 2027 — v1.0.1

Next.js 16 / React 19 / TypeScript 5. App web installable, en français, utilisable hors ligne. La v1.0 renouvelle l’identité visuelle et simplifie la navigation. Toutes les fonctionnalités de v0.9 sont conservées.

## Correctif v1.0.1

Les noms affichés sont harmonisés : Monsieur (A) et Madame (B), dans la séance, le mode Ensemble et les autres vues. Copier les fichiers de cette archive par-dessus la v1.0. Les identifiants A/B, sauvegardes, comptes, programme et données restent identiques. Aucun changement Supabase ou Vercel.

## Mise à jour initiale depuis v0.9

1. Sur chaque iPhone connecté, vérifier **Compte → Synchronisé**, puis exporter les données depuis **Programme → Exporter mes données**. Conserver les JSON privés hors du dépôt.
2. Décompresser l'archive de mise à jour et copier **son contenu** à la racine du dépôt actuel, en remplaçant les fichiers homonymes et en ajoutant les nouveaux. Remplacer aussi les trois PNG dans `public/icons/`. Conserver tous les autres fichiers.
3. Valider en un seul commit. Garder la même URL Vercel, le même projet Supabase, les deux comptes, les variables et la configuration Vercel. Aucun SQL à exécuter.
4. Attendre le déploiement, ouvrir DUO en ligne et toucher Recharger si le bandeau de mise à jour apparaît. Vérifier v1.0.1 en haut de l'application. Si nécessaire, fermer puis rouvrir l'application.
5. L'ancienne icône iOS peut rester en cache malgré la mise à jour. Elle n'empêche pas d'utiliser la v1.0. Si vous voulez actualiser l'icône de l'écran d'accueil, ne retirez pas l'ancien raccourci avant d'avoir vérifié la synchronisation et conservé les sauvegardes des deux appareils. Ouvrir ensuite l'URL de production dans Safari et utiliser Ajouter à l'écran d'accueil si nécessaire.
6. Vérifier Historique, Bilan et Compte. Ne pas restaurer de sauvegarde simplement pour actualiser l'application.

## Nouveauté v1.0 — accueil et navigation

- **Accueil** : date du jour, séance prévue, durée indicative, accès direct à votre profil et au mode ensemble. Les deux états du jour affichent seulement les séries réellement cochées, sans classement. Une séance enregistrée conserve son état; un brouillon peut être repris. Avant le 1er janvier 2027, l'accueil propose seulement la séance de référence.
- **Séance**, **Calendrier**, **Bilan** : mêmes fonctions qu'en v0.9. La barre inférieure facilite la navigation à une main.
- **Plus** : Historique, Mesures, Progression, Exercices, Programme (sauvegardes), Compte.
- **Compte** : accessible également en haut de l'écran. Le bandeau de synchronisation distingue les états existants. La copie locale, les clés de stockage, le format JSON et les règles Supabase ne changent pas.
- Nouvelle icône originale : deux figurines sans visage, une en étirement et l'autre en squat; fond vert forêt, accents sauge et ivoire. Palette claire, cibles tactiles d'au moins 44 px, barre de navigation compatible avec les marges de sécurité iPhone.

### Validation sur vos deux iPhone

1. Vérifier v1.0, le logo interne, cinq onglets, les anciennes données et le compte.
2. Depuis Accueil, vérifier la séance du jour et le profil associé au compte; revenir au calendrier puis à l'accueil. Vérifier le mode Ensemble, sans créer de résultats fictifs.
3. Tester les six entrées de Plus, et les quatre rubriques du Bilan.
4. Après mise en cache, ouvrir en mode avion; vérifier la présence du logo, la séance et les données. Revenir en ligne et vérifier Synchronisé.
5. L'icône de l'écran d'accueil peut être mise à jour plus tard. Ce n'est pas un blocage de fonctionnalité.

### Configuration Vercel conservée

| Réglage | Valeur |
|---|---|
| Framework | Other |
| Root Directory | Racine |
| Install | `npm ci` |
| Build | `npm run build` |
| Output | `out` |
| Node | 22.x ou 24.x |
| Variables d'environnement | NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (optionnelles en mode local) |

Next.js compile en export statique. Le service worker est généré dans `out/sw.js` à chaque compilation, avec cache identifié par le contenu.

## Nouveauté v0.9 : tableau de bord

Dans le nouvel onglet **Bilan**, choisir le profil puis une rubrique :

- **Synthèse** : bilans complets/partiels, séries validées, brouillons, jours avec signal explicite d'inconfort, assiduité et dernières mesures. Les bilans semaine/mois couvrent la semaine civile (lundi) et le mois civil en cours. L'assiduité est le nombre de jours planifiés de renforcement/cardio avec un bilan enregistré (même partiel), sur les jours prévus du programme 2027 jusqu'à aujourd'hui. Récupérations exclues du dénominateur, futur exclu; pas de score comparant les conjoints.
- **Mesures** : courbes de poids et de tour de taille, dates réelles, dernière valeur valide de chaque mesure pour une date donnée (une mesure vide n'efface pas l'autre). Pas de calcul d'écart avec moins de deux dates. Aucune estimation de composition corporelle.
- **Exercices** : meilleure série chiffrée explicitement validée par date et variante exacte, dans les bilans enregistrés. Les séries passées, non validées, sans valeur ou dont le statut est inconnu ne sont pas comptées. Les variantes ambigües ne sont pas combinées. La courbe ne mesure pas la force maximale.
- **Tests** : importer le fichier JSON privé de repères initiaux (fourni séparément de l'archive, **ne jamais le mettre dans Git**). Vérifier les deux profils. L'import en mode connecté partage les repères avec le duo. Les tests de suivi sont facultatifs, uniquement à conditions comparables et sans douleur, jamais un objectif de performance maximale. Les anciennes observations aux genoux sont archivées sans demander de nouveau test. Les tests ne changent ni les objectifs de progression automatique, ni les bilans quotidiens.

Filtres: 7, 30 ou 90 derniers jours ou année 2027 (jusqu'à la date du jour). Les mesures vides, inconnues, futures ou hors plage du formulaire ne deviennent jamais des zéros. Les dernières mensurations de la synthèse sont les dernières disponibles à ce jour, indépendamment du filtre. Un changement de poids isolé n'établit pas une modification de la masse grasse. Aucun objectif de perte de poids chiffré n'est imposé.

Le format JSON v0.8 est compatible; deux champs optionnels nouveaux, initialTests et retests, sont stockés et fusionnés par profil (et date pour les suivis) dans le JSONB existant. Les données des tests initiaux ne figurent pas dans le code, le bundle JavaScript ni le ZIP de mise à jour. Importer une seule fois depuis l'un des appareils connectés après que les deux ont reçu v0.9. Exporter ensuite une sauvegarde incluant vos repères. Il n'est pas nécessaire de recréer les comptes, de relancer les SQL ni de modifier Vercel.

### Validation iPhone v0.9

1. Sur les deux appareils, exporter avant la mise à jour; vérifier v0.9 et la connexion existante au duo.
2. Ouvrir Bilan → Synthèse. Vérifier les deux profils, les périodes, les données anciennes, les états vides.
3. Ouvrir Bilan → Mesures puis Exercices. Vérifier les courbes lorsque des relevés authentiques sont disponibles.
4. Sur un seul appareil connecté, Bilan → Tests → Importer les repères initiaux (JSON). Attendre Synchronisé. Sur l'autre iPhone, synchroniser et vérifier les deux profils.
5. Tester l'accès hors ligne au bilan. N'inscrire aucun résultat fictif dans l'espace réel; les tests de suivi seront facultatifs et effectués en conditions comparables.

## Espace Supabase (v0.8 et suivantes)

Suivre **supabase/README.md** et les scripts 01-schema.sql puis 02-link-couple.sql. Deux comptes distincts accèdent aux données des deux profils du même couple. Le serveur applique RLS et une comparaison de révision atomique. Une copie locale reste disponible hors ligne. L'ancienne clé v0.7 est indépendante et n'est jamais remplacée par la synchronisation. L'activation de l'espace cloud demande de choisir entre fusionner les données de cet appareil ou récupérer uniquement les données du duo.

Le format JSON historique reste intact, en base JSONB versionnée, pour éviter une migration destructive. Le partage des deux profils est volontaire; un administrateur Supabase garde accès à la base. Ne jamais saisir de clé secrète dans une variable NEXT_PUBLIC. La restauration-remplacement est bloquée en mode connecté.

## Calendrier 2027 (v0.7 et suivantes)

- Les 365 dates du 1er janvier au 31 décembre donnent accès aux séances des deux profils, à leur statut et à la phase du programme. En dehors de 2027, la semaine de référence reste disponible.
- Les 1er–3 janvier servent de démarrage. À partir du lundi 4 janvier : cycles continus de quatre semaines, trois normales et une allégée (une série de moins par exercice de renforcement, minimum une; samedi cardio doux). Les cycles traversent les frontières des mois.
- Certaines autres séances du samedi privilégient cardio et mobilité selon la phase. Les six phases bimestrielles indiquent les priorités, sans imposer une hausse de difficulté. Les exercices et variantes individuels déjà validés constituent la base de travail.
- Les objectifs de répétitions/durée de la v0.6 restent applicables après accord. Une semaine allégée ne fournit pas une preuve suffisante pour augmenter; les signaux de difficulté et d’inconfort restent pris en compte.
- Un point de chaque profil indique séance complète, partielle, commencée ou non enregistrée. Le compteur mensuel inclut les bilans complets et partiels. Le dernier dimanche du mois propose un bilan facultatif vers Mesures.
- Le calendrier ne réécrit ni séances commencées, ni anciennes prescriptions, ni bilans. Une séance nouvelle en 2027 mémorise la version du calendrier dans le champ facultatif schedule, ainsi que sa prescription exacte.
- Les durées sont des repères, non des obligations. Repos le dimanche; pas de rattrapage des séances manquées.

### Tests de la v0.7 sur vos iPhone

1. Ouvrir Calendrier, aller à février puis revenir à janvier. Vérifier les dates et la distinction des deux points.
2. Sélectionner le lundi 4 janvier : séance régulière. Comparer au lundi 25 janvier : une série de moins par exercice de renforcement. Ne pas enregistrer de séances fictives.
3. Sélectionner le samedi 30 janvier : Cardio doux; ouvrir la séance et vérifier la même date dans le mode Ensemble. Le dimanche 31 janvier affiche le bilan mensuel facultatif.
4. Vérifier Historique et Progression; passer en mode avion après mise en cache, rouvrir Calendrier.

## Onglet Progression (v0.6 et suivantes)

Sélectionner Monsieur ou Madame. Les recommandations sont propres au profil et à la variante exacte de l'exercice. Les données proviennent uniquement de vos bilans réellement enregistrés. Au début, « À observer » est normal.

| État | Signification |
|---|---|
| Progression possible | Deux dates distinctes hors semaine allégée dans les 28 derniers jours au même niveau, séries intégralement validées, objectif haut atteint, ressenti Facile, technique Propre, sans inconfort global ou par exercice. |
| Allègement proposé | Dernière séance comparable explicitement difficile ou technique à améliorer. |
| Maintien | Pas de justification pour changer, ou plafond de progression atteint. |
| À observer | Pas encore assez de données (résultats, technique, ressenti ou niveau actuel). |
| À réévaluer | Inconfort signalé : ne pas poursuivre un mouvement douloureux; pas de hausse proposée. |
| Progression manuelle | Cardio, mobilité, respiration ou variante non identifiée de façon certaine. |
| Modification planifiée | Décision confirmée, en attente de sa date d'effet. |

Le moteur ne modifie que le nombre de répétitions (+/−1) ou le temps d'un gainage (+/−2 secondes) à la fois. Il conserve les séries, les variantes et les familles de mouvement; le calendrier réduit indépendamment les séries lors des semaines allégées. Il plafonne les exercices éligibles à 15 répétitions ou 30 secondes, avec un minimum de 1 répétition ou 5 secondes. Les objectifs en fourchette sont déplacés de la même quantité, dans ces limites. Ce sont des seuils internes de conception prudents, pas un protocole médical universel. Une variante plus difficile devra être appréciée séparément.

- Le bouton de confirmation prend effet à partir du lendemain, uniquement sur les nouvelles séances. Vous pouvez annuler une modification avant sa prise d'effet. Une séance déjà commencée, même programmée dans le futur, garde son ancienne prescription.
- Les objectifs sont fixés dès la première inscription de données d'un profil pour cette séance, puis conservés dans le bilan. Pas de réécriture de l'historique.
- Le même ancien bilan ne permet pas d'enchaîner les hausses. Après une modification, il faut de nouvelles observations à cette prescription.
- Les bilans v0.5 avec ressentis, technique et résultats de séries sont exploitables lorsque l'objectif d'origine est connu. Les sauvegardes plus anciennes restent lisibles mais moins informatives.
- En cas d'inconfort, la proposition de hausse est bloquée et une hausse déjà confirmée est suspendue dans les nouvelles séances tant que l'inconfort reste le dernier signal explicite. Les séances commencées ne sont pas modifiées. Ne pas forcer un mouvement douloureux. Si la gêne persiste ou augmente, faire évaluer le problème.
- L'onglet fonctionne hors ligne. En mode connecté, les données de progression se synchronisent avec le duo.

### Tests complémentaires

- Ouvrir Progression et changer de profil : les états sont distincts.
- Enregistrer les résultats réellement réalisés et le ressenti/technique par mouvement; enregistrer le bilan.
- Une séance sans résultat ou sans technique ne doit jamais générer une hausse. Lorsque deux séances comparables sont réellement faciles, vérifier la proposition, son explication et ses dates.
- Confirmer une proposition seulement si vous souhaitez la suivre; vérifier sa date d'effet et l'objectif dans une future séance. Tester l'annulation si elle n'est pas encore active.
- L'historique conserve les objectifs des séances démarrées en v0.6; les anciennes entrées restent intactes.
- Ne pas créer de faux bilans dans votre historique réel pour tester le moteur. Les tests automatisés utilisent des données synthétiques isolées.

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

- v1.0.1 visible après actualisation.
- Historiques et mensurations des versions précédentes encore présents.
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

Tests navigateur facultatifs (Python Playwright + Chromium) : `python tests/guided_browser.py` et `python tests/browser_smoke.py` et `python tests/progression_browser.py` et `python tests/design_browser.py` lorsque le serveur `npm run preview` est démarré. Voir docs/VALIDATION.md.

## Données et limites

La clé locale `duo2027-v1` et les champs `sessions`, `actual`, `completed`, `measures` sont maintenus. Les champs optionnels `skipped`, `exerciseFeedback`, `sessionFeels`, `prescriptions` et `progressionChanges` sont conservés ou ajoutés sans réécriture systématique du passé; les nouveaux bilans intègrent aussi la prescription exacte (séries et objectif). Les sauvegardes des anciennes versions restent importables. Une sauvegarde invalide n'écrase pas les données.

Les 7 journées types, les deux prescriptions et les 17 fiches techniques restent identiques. Il n’y a pas de changement automatique de difficulté sans confirmation. En mode local, deux téléphones conservent des données distinctes; en mode connecté, les deux membres partagent les données du duo. Le mode couple est un écran commun sur un même appareil. Exporter régulièrement, car le stockage local peut être effacé par le système ou une suppression des données du site.
