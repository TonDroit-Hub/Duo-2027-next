# Validation technique — DUO 0.7

## Périmètre

Paquets v0.4 + v0.5 + v0.6 intégrés, puis mise à jour v0.7. Aucun changement de dépôt, de configuration Vercel, de logo ou de dépendances. Les données de test sont fictives et isolées de votre application réelle.

## Vérifications

- Compilation Next.js 16.5.3, TypeScript et export statique réussis.
- Tests unitaires : 23/23 (5 compatibilité, 6 couple, 8 progression, 4 calendrier).
- Couverture sans trou des 365 dates et des deux profils, 12 bilans mensuels, transition phase et cycle, réduction de séries, samedi allégé, conservation des brouillons et prescriptions historiques, validation stricte des sauvegardes, statut de séance et titre historique, inconfort dans le calendrier annuel, absence de hausse basée sur les seules séances allégées.
- Chromium aux dimensions 375 × 812 et 390 × 844 : 8/8 scénarios (calendrier, progression, régression liste complète, régression mode guidé, aux deux tailles). Navigation du calendrier, février 28 jours, sélection exacte de la date, mode duo et semaine allégée, enregistrement et historique, bilan mensuel, export/import, données anciennes et reprise hors ligne. Vérification visuelle du calendrier mobile et absence de débordement horizontal en test.
- Mise à jour v0.6 → v0.7 sur la même origine locale : brouillon de samedi avec ancienne prescription, données locales identiques octet par octet, notification de mise à jour, nouveau cache et accès hors ligne : réussis.
- Les icônes PNG de test dans les builds locaux sont des substituts temporaires. Ce paquet ne remplace aucun des PNG d'origine.

## Limites

Validation finale sur Safari iPhone 11 Pro et iPhone 12 et déploiement réel chez Vercel à exécuter par l'utilisateur. Le programme annuel est une structure conservatrice : objectifs adaptés à partir des bilans réels, pas de passage automatique à une variante plus difficile. Le calendrier ne représente pas une prescription médicale individualisée. Aucune synchronisation entre appareils.
