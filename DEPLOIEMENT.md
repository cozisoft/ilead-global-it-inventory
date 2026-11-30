# Fiche de validation avant mise en production

## Décisions confirmées

- Next.js : interface et API intégrée
- PostgreSQL via Neon Marketplace de Vercel
- Hébergement Vercel
- Cloudflare Turnstile
- Back-office protégé, filtres, export Excel et graphiques simples
- Référence visuelle : Baserow

## Points à confirmer avec Dany / Amel

1. Liste officielle des départements et pays/bureaux.
2. Valeurs exactes de chaque liste déroulante, à extraire/valider avec l'onglet `Listes` du classeur.
3. Règle comptable du coût mensuel pour un paiement unique (actuellement affiché à 0 car non récurrent).
4. Comptes nominatifs et rôles des administrateurs.
5. Politique de conservation, accès aux données et sauvegardes PostgreSQL.
6. Qui peut consulter/exporter les données globales.

## Sécurité à finaliser

- Authentification nominative et rôles (pas de mot de passe partagé).
- CAPTCHA actif et domaines autorisés configurés dans Cloudflare.
- Secrets uniquement dans les variables d'environnement Vercel.
- HTTPS, sauvegardes et procédure de restauration Neon.
- Validation fonctionnelle et tests sur données fictives avant import réel.
