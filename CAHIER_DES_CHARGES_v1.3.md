# iLead Global — Cahier des charges consolidé (v1.2)

## 1. Objectif
Créer une application web d'inventaire IT pour collecter les outils, applications, logiciels, plateformes et services utilisés dans les départements iLead Global. Les réponses sont stockées dans une base de données et exploitées par l'équipe autorisée.

## 2. Deux parcours indépendants

### 2.1 Collaborateurs — inventaire
- Lien d'accès : `/login`.
- Identification distincte avant la saisie : département, nom et prénom, fonction (ainsi que pays/bureau dans le formulaire de recensement).
- Après validation des informations, redirection vers `/inventory`.
- Le formulaire d'inventaire est une grille en lignes et colonnes, inspirée du classeur Excel de référence, et non une succession de champs verticaux.
- Contrôles : champs obligatoires, choix guidés, limites numériques et montant positif ou nul, maximum de 60 lignes, nom obligatoire pour chaque ligne utilisée.
- CAPTCHA Cloudflare Turnstile à activer en production.
- Soumission et enregistrement dans PostgreSQL.
- Le parcours collaborateur ne contient pas de lien de navigation vers le back-office.

### 2.2 Administrateurs — back-office
- Lien d'accès : `/admin/login`.
- Authentification sur une page indépendante de l'identification collaborateur.
- Après validation, redirection vers `/admin`.
- Espace réservé aux administrateurs autorisés, notamment Amel et Dany.
- Consultation de toutes les déclarations, filtres département et pays/bureau, indicateurs, graphique par département et export Excel.
- Déconnexion et retour à l'écran de connexion administrateur.
- Aucun lien de navigation vers le formulaire collaborateur dans le back-office.
- Les comptes nominatifs, rôles et permissions individuelles Amel/Dany restent à finaliser avant production. Le mot de passe partagé actuel est une étape provisoire et ne constitue pas la cible de sécurité.

### 2.3 Page d'accueil
La page d'accueil présente iLead Global et offre deux entrées distinctes : « Accès inventaire » et « Connexion administrateur ». Ces deux liens ne partagent ni formulaire ni parcours après leur sélection.

## 3. Données et analyse
- Les informations soumises sont persistées dans PostgreSQL via Prisma.
- L'interface de saisie reprend le principe du tableau Excel fourni : une ligne par outil, jusqu'à 60 lignes.
- Les champs et choix métier sont documentés dans `README.md` et `lib/options.json`.
- Le back-office permet le filtrage, la visualisation des déclarations et l'export `.xlsx`.
- Les analyses détaillées du classeur de synthèse (coûts confirmés Finance, doublons, signaux, catégories et vues pays/département) devront faire l'objet d'une validation métier et d'une évolution dédiée.

## 4. Stack technique proposée dans le projet
- Next.js 15 / React 19 : application web et API.
- TypeScript : typage.
- PostgreSQL (Neon envisagé) : stockage relationnel.
- Prisma : accès aux données et schéma.
- Cloudflare Turnstile : CAPTCHA.
- Recharts : graphiques.
- SheetJS (`xlsx`) : export Excel.
- Vercel : hébergement envisagé.

## 5. Validation et déploiement — points ouverts
- Dany doit confirmer la compatibilité de la stack avec l'environnement de déploiement et les contraintes IT.
- Valider les choix de listes, les départements, les pays/bureaux et les règles de coût.
- Définir l'authentification nominative et les permissions de Amel et Dany.
- Configurer PostgreSQL et les clés Turnstile de production.
- Créer le dépôt Git une fois la stack validée.
- Effectuer les tests de sécurité, de validation, de sauvegarde et de déploiement avant ouverture aux collaborateurs.

## 6. Outil IA
Cette version du projet est préparée avec ChatGPT (GPT-6), et non Claude. Claude n'a pas été utilisé pour produire ou valider cette proposition technique.


## Modification n°3 — parcours et libellés

- Retirer la mention visible « Espace collaborateur » de l’expérience d’accueil et d’identification.
- Remplacer les appels génériques par un appel d’accueil plus engageant : « Commençons ensemble ».
- Présenter l’identification avec une phrase d’introduction claire avant le formulaire.
- Conserver un accès Administration distinct, menant à une page de connexion dédiée.
- Présenter le formulaire administrateur comme une connexion classique avec identifiant et mot de passe.
- Configurer `ADMIN_USERNAME` et `ADMIN_PASSWORD` dans l’environnement de déploiement.


## Ajustements de l’expérience utilisateur

- Conserver uniquement le thème sombre sur toutes les pages.
- Ne pas afficher la mention « Espace collaborateur ».
- Éviter le libellé « Se connecter » dans le parcours de recensement : le CTA de l’accueil est « Lancer l’inventaire », puis « Commencer » après identification.
- Page d’identification : titre « Avant toute chose, veuillez vous identifier. » et introduction concise demandant de renseigner les informations personnelles et professionnelles.
- Le parcours d’inventaire et le back-office sont deux accès distincts, proposés séparément depuis l’accueil, sans navigation croisée.
- Le back-office dispose de sa page de connexion classique (identifiant et mot de passe) sur `/admin/login`.
