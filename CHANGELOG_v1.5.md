# iLead Global — version 1.5

## Back-office (`/admin`)
- Nouvelle présentation : structure inspirée de la fiche `Synthese_Analyse_Inventaire_iLead_Global.xlsx` (cartes de chiffres clés, tableaux à en-tête marqué, lignes alternées) avec le même thème que les pages d'identification et d'inventaire (barre du haut, bleu nuit, accent bleu).
- Onglets : Synthèse (12 chiffres clés, 7 questions clés, tops 10, graphiques), Par outil, Par département, Par pays, Par catégorie, Données, Déclarations.
- Signaux d'analyse par outil : Doublon possible, Plus utilisé, Peu utilisé, Souhait de retrait, À sécuriser, Coût à confirmer.
- Filtres département / pays appliqués à tous les onglets et à l'export, recherche dans Par outil, Données et Déclarations.
- Suppression d'un outil (onglet Données) ou d'une déclaration complète (onglet Déclarations), avec confirmation. Supprimer le dernier outil d'une déclaration supprime la déclaration.
- Export Excel généré côté serveur (`/api/admin/export`) avec la structure de la fiche et le thème bleu nuit de l'application : Guide, Synthèse, Par outil, Par département, Par pays, Par catégorie, Données.

## Page d'identification (`/login`)
- Département et pays : listes déroulantes (`lib/lists.ts`), validées aussi côté serveur.

## Page d'inventaire (`/inventory`)
- Texte agrandi (tableau, champs, titres, boutons) et sélecteur de taille du texte (A / A / A / A) mémorisé dans le navigateur.

## Technique
- Dépendance `exceljs` ajoutée, `xlsx` retirée. Lancer `npm install` après mise à jour.

## CAPTCHA (Cloudflare Turnstile)
- Nouvelle vérification serveur partagée (`lib/turnstile.ts`) : clé secrète nettoyée, code d'erreur réel de Cloudflare journalisé (Vercel > Logs), un nouvel essai automatique en cas de panne passagère, messages d'erreur précis (jeton expiré ou déjà utilisé, clé secrète invalide, Cloudflare injoignable).
- `/api/captcha-config?check=1` : diagnostic (clé secrète valide ?, deux clés publiques en conflit ?). La variable `NEXT_PUBLIC_TURNSTILE_SITE_KEY` est maintenant prioritaire.
- Page de connexion : le widget est relancé au retour avec « Précédent » et affiche le code d'erreur Cloudflare s'il échoue.
