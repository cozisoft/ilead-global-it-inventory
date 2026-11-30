# iLead Global — Inventaire IT

Application web Next.js reprenant le principe du tableau Excel d'inventaire iLead Global, avec une interface de saisie en lignes/colonnes, stockage PostgreSQL, back-office protégé, filtres, graphique et export Excel.

## Stack validée

- Next.js (interface + API intégrée)
- PostgreSQL hébergé sur Neon via Vercel Marketplace
- Hébergement Vercel
- Cloudflare Turnstile pour le CAPTCHA
- Recharts pour les graphiques
- SheetJS (`xlsx`) pour l'export Excel
- Prisma comme ORM

## Prérequis sur la machine

- Node.js 20.9 ou supérieur (Node 22 LTS conseillé)
- npm
- Une base PostgreSQL Neon pour conserver les données entre les redémarrages

## Version 1.2 — séparation stricte des accès

- La page d’accueil propose deux entrées indépendantes : `/login` pour les collaborateurs et `/admin/login` pour les administrateurs.
- Le parcours collaborateur suit `/login` → `/inventory` ; l’identification est effectuée avant l’ouverture du tableau d’inventaire.
- Le parcours administrateur suit `/admin/login` → `/admin` ; l’écran de connexion valide le mot de passe sans charger les données de l’inventaire.
- Les pages inventaire et back-office ne proposent pas de lien de navigation croisé.
- Le cahier des charges consolidé est disponible dans `CAHIER_DES_CHARGES_v1.2.md`.

## Version 1.1 — accueil et thèmes

- `/` : page de présentation iLead Global avec le logo officiel.
- `/login` : identification du collaborateur (nom, département et fonction).
- `/inventory` : formulaire d’inventaire, accessible après identification dans le navigateur. Les champs d’identification sont préremplis.
- `/admin/login` : point d’entrée administrateur, redirigeant vers `/admin`.
- `/admin` : back-office protégé par `ADMIN_PASSWORD`.
- Thème sombre exclusif appliqué à toutes les pages de la plateforme ; aucun mode clair ni bouton de bascule n’est proposé.

**Important — sécurité :** l’identification collaborateur de cette version est une étape de préremplissage côté navigateur, et non une authentification par compte. Elle ne doit pas être considérée comme un contrôle d’accès sécurisé. L’accès administrateur conserve le mécanisme par mot de passe partagé déjà présent dans le projet. Les comptes nominatifs Amel et Dany, les rôles et les permissions individuelles ne sont pas encore configurés.

## Lancer en local

1. Décompresser l'archive puis ouvrir un terminal dans le dossier `inventaire-ilead`.
2. Installer les dépendances :

   ```bash
   npm install
   ```

3. Créer le fichier d'environnement :

   ```bash
   cp .env.example .env
   ```

4. Renseigner `DATABASE_URL` avec l'URL PostgreSQL Neon. Renseigner aussi `ADMIN_PASSWORD`.
5. Créer les tables dans PostgreSQL :

   ```bash
   npx prisma generate
   npx prisma db push
   ```

6. Démarrer l'application :

   ```bash
   npm run dev
   ```

7. Ouvrir [http://localhost:3000](http://localhost:3000).
   - Accueil et choix des deux accès : `/`
   - Identification collaborateur : `/login`
   - Formulaire inventaire : `/inventory`
   - Connexion administrateur : `/admin/login`
   - Back-office : `/admin`

## CAPTCHA Cloudflare Turnstile

Créer un widget Turnstile dans le tableau de bord Cloudflare, puis configurer :

- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET_KEY`

Le composant Turnstile est affiché automatiquement lorsque la clé publique existe. L'API vérifie le jeton auprès de Cloudflare. En production, si la clé secrète n'est pas définie, les soumissions sont refusées.

Pour tester en local sans CAPTCHA, laisser les deux clés vides : le contrôle est volontairement désactivé uniquement en environnement `development`.

## Back-office

L'URL `/admin` demande le mot de passe défini par `ADMIN_PASSWORD`. La page permet de filtrer les soumissions par département et pays/bureau, consulter les totaux, visualiser les outils déclarés par département et exporter les lignes visibles en `.xlsx`.

**Note de sécurité avant mise en production :** ce premier socle utilise un mot de passe partagé transmis depuis le navigateur. Pour une utilisation réelle par plusieurs responsables (Amel, Dany et autres administrateurs), remplacer ce mécanisme par une authentification nominative (par exemple Auth.js), des rôles et une journalisation. Ne pas exposer le back-office publiquement sans cette étape.

## Déploiement Vercel + Neon

1. Créer un dépôt Git et y pousser le contenu du projet.
2. Importer le dépôt dans Vercel.
3. Depuis Vercel Marketplace, provisionner une base Neon PostgreSQL et l'associer au projet.
4. Définir dans Vercel les variables `DATABASE_URL`, `ADMIN_PASSWORD`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` et `TURNSTILE_SECRET_KEY`.
5. Exécuter `npx prisma db push` depuis un terminal configuré avec la même `DATABASE_URL` (ou ajouter une étape de migration maîtrisée au pipeline).
6. Déployer puis tester une soumission et l'accès `/admin`.

## Fonctionnalités et règles métier reprises du classeur

- Identification : département, pays/bureau, nom, fonction et date.
- Une ligne par outil, jusqu'à 60 lignes (comme le formulaire Excel fourni).
- 15 questions par outil : nom, utilité, utilisateurs, statut d'utilisation, fréquence, paiement, responsable du paiement, connaissance du coût, type de paiement, montant USD, accès, données importantes/confidentielles, impact d'une indisponibilité, souhait de conservation et remarque.
- Le coût mensuel est calculé à partir du montant : mensuel = montant, annuel = montant / 12, paiement unique = 0 (non récurrent).
- Le montant doit être positif ou nul ; le nom de l'outil est requis sur chaque ligne utilisée.
- Ne jamais saisir de mot de passe, code d'accès ou information confidentielle dans le formulaire.

## Limites connues de cette première version

- Les listes déroulantes sont un premier jeu de choix métier construit à partir des libellés et exemples visibles dans le classeur. Elles devront être validées avec l'équipe IT avant la mise en production.
- Le champ département et le pays/bureau sont en texte libre pour permettre de démarrer sans référentiel validé.
- L'export est un fichier Excel de données tabulaires, pas une copie visuelle du classeur original.
- Le back-office ne propose pas encore la modification/suppression des déclarations.
- L'authentification nominative, les permissions par rôle, les tests automatisés et les migrations Prisma de production sont des étapes recommandées avant ouverture à toute l'organisation.

## Structure

- `app/` : pages Next.js et API Routes
- `components/` : tableau de saisie
- `lib/` : Prisma et règles métier
- `prisma/schema.prisma` : modèle PostgreSQL
