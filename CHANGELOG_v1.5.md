# iLead Global — version 1.5

## Back-office (`/admin`)
- Nouvelle présentation inspirée de la fiche `Synthese_Analyse_Inventaire_iLead_Global.xlsx` : bandeau sombre avec filet orange, cartes de chiffres clés, en-têtes de tableaux soulignés d'orange, lignes zébrées.
- Onglets : Synthèse (12 chiffres clés, 7 questions clés, tops 10, graphiques), Par outil, Par département, Par pays, Par catégorie, Données, Déclarations.
- Signaux d'analyse par outil : Doublon possible, Plus utilisé, Peu utilisé, Souhait de retrait, À sécuriser, Coût à confirmer.
- Filtres département / pays appliqués à tous les onglets et à l'export, recherche dans Par outil, Données et Déclarations.
- Suppression d'un outil (onglet Données) ou d'une déclaration complète (onglet Déclarations), avec confirmation. Supprimer le dernier outil d'une déclaration supprime la déclaration.
- Export Excel généré côté serveur (`/api/admin/export`) avec la même mise en forme que la fiche : Guide, Synthèse, Par outil, Par département, Par pays, Par catégorie, Données.

## Page d'identification (`/login`)
- Département et pays : listes déroulantes (`lib/lists.ts`), validées aussi côté serveur.

## Page d'inventaire (`/inventory`)
- Texte agrandi (tableau, champs, titres, boutons) et sélecteur de taille du texte (A / A / A / A) mémorisé dans le navigateur.

## Technique
- Dépendance `exceljs` ajoutée, `xlsx` retirée. Lancer `npm install` après mise à jour.
