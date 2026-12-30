# Validation technique — DUO 0.8

## Périmètre

Paquets v0.4 à v0.7 intégrés et mise à jour v0.8. Next.js statique (Vercel Other), Supabase JS 2.121.0, projet Supabase à créer par l'utilisateur. Aucun changement de programme sportif, de logo, de manifeste ou de vercel.json. Protection supplémentaire dans next.config.ts contre les clés secrètes.

## Vérifications réalisées

- Compilation production Next.js 16.5.3, TypeScript et export statique : réussis avec variables absentes (mode local) et variables publiques synthétiques (mode connecté simulé). Le build refuse une clé sb_secret_ synthétique.
- Tests unitaires : 30/30 (23 précédents + 7 tests de fusion, de conservation du calendrier et des anciennes données, conflit atomique, suppression, progression, révisions et cache).
- PostgreSQL WASM/PGlite : SQL d'installation et de rattachement exécuté avec une simulation auth.uid() ; 2 comptes autorisés, interdiction de lecture/écriture visiteur anonyme et compte tiers, rattachement non modifiable par le client, écriture atomique compare-and-swap par RPC, refus de révision obsolète, données mal formées refusées, révocation d'adhésion vérifiée. Ce test ne constitue pas une vérification de votre projet hébergé.
- Chromium : 8/8 scénarios de non-régression (calendrier, progression, liste complète, mode guidé aux deux tailles 375×812 et 390×844).
- Migration locale réelle de la PWA v0.7 vers v0.8 sur la même origine en test : nouveau cache, données v0.7 identiques octet par octet, brouillon et calendrier conservés, aucune liaison cloud implicite.
- Deux contextes mobiles Chromium 375×812 et 390×844, SDK Supabase réel et API HTTP Supabase simulée : authentification, partage volontaire, aucune transmission avant confirmation, conservation exacte de la copie v0.7, données du duo sur l'autre appareil, travail hors ligne et réouverture, fusion de profils distincts, conflit sur même profil/date signalé, résolution choisie, compte tiers non rattaché refusé, déconnexion et retour à la copie originale. Aucun débordement horizontal constaté. Tests exécutés avec des identités/données synthétiques.
- Les PNG de test dans les builds locaux sont des substituts temporaires. Aucun fichier de votre dossier public n'est remplacé.

## Limites et validation à réaliser

Pas de connexion à un projet Supabase réel ni déploiement Vercel effectué par l'assistant. Le client utilise le SDK officiel et le SQL a été testé sur PostgreSQL, mais l'authentification/RLS doivent être vérifiées sur le projet créé, avec les vrais comptes et les deux Safari iOS. Tests simulés, pas de garantie de fonctionnement sur chaque configuration Supabase. La v0.8 utilise une ligne JSONB versionnée par duo et une table relationnelle d'adhésions; aucune normalisation par exercice à ce stade. Synchronisation foreground/polling, pas de Realtime ni d'envois arrière-plan. Les deux comptes accèdent à toutes les données du couple; copie locale non chiffrée par DUO. Gestion des mots de passe via Dashboard.
