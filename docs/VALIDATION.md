# Validation technique — DUO 0.9

## Périmètre

Sources v0.4 à v0.8 intégrées puis mise à jour v0.9. Le programme sportif, la logique de progression, les comptes, le SQL et la configuration Supabase/Vercel existante ne changent pas. Les repères initiaux personnels sont fournis par un fichier JSON séparé, importable depuis Bilan → Tests. Aucun repère personnel n'est livré dans le dépôt ou le bundle.

## Vérifications réalisées

- Compilation Next.js 16.5.3, TypeScript, export statique : réussis en mode local sans variables, et avec variables publiques synthétiques pour tests du mode connecté.
- Tests unitaires : 37/37 (30 précédents + 7 tests des calculs, fenêtres temporelles, profils, assiduité sans jours futurs/repos, inconfort sans dédoublonnage, mesures vides/virgules/doublons, séries validées/variantes, repères privés/tests/fusion).
- Chromium aux deux formats 375 × 812 et 390 × 844 : 10/10 scénarios (tableau de bord, calendrier, progression, liste complète et mode guidé aux deux tailles). Calculs et graphiques, profil, périodes, import des repères avec données synthétiques, tests de suivi, ajout préservant les observations du jour, export JSON et reprise hors ligne. Contrôle visuel du tableau de bord et des courbes sur écran mobile; aucun débordement horizontal.
- SDK Supabase réel avec API HTTP simulée et deux contextes mobiles : scénario v0.8 de migration volontaire, fusion, conflit, accès tiers refusé et déconnexion, prolongé par l'import de repères sur un appareil et leur récupération sur l'autre, tests de suivi hors ligne sur deux profils à la même date puis fusion sans perte.
- Mise à jour v0.8 → v0.9 de la PWA sur la même origine locale : données v0.8 et enveloppe du duo (révision et modifications en attente) identiques octet par octet, nouveau cache et tableau de bord accessible hors ligne.
- Les PNG de test utilisés dans les builds locaux sont des substituts temporaires; aucun PNG ni manifeste livré dans ce paquet. Les données synthétiques ne sont pas injectées dans les données de production.

## Limites

Déploiement réel Vercel et contrôle Safari sur les deux iPhone à réaliser par l'utilisateur. Pas de connexion au projet Supabase réel par l'assistant; scénario réseau validé avec API simulée. La synchronisation reprend les garanties et limites de v0.8 (partage des données des deux profils, copie locale non chiffrée par DUO, pas de synchronisation iOS en arrière-plan). Les nouveaux champs JSON sont rétrocompatibles avec la forme versionnée, mais mettre à jour les deux appareils avant d'importer pour bénéficier de la fusion granulaire des tests.

Les graphes sont descriptifs. L'assiduité est un décompte des bilans et ne constitue pas un score de santé. Une variation de meilleure série ne correspond pas nécessairement à un changement de force; le test initial de décembre 2026 n'était pas un protocole maximal standardisé. Aucun conseil de perte pondérale ni ajustement automatique ne repose sur les repères du tableau de bord.
