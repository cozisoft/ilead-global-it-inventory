// Listes de référence utilisées par la page d'identification (listes déroulantes)
// et validées côté serveur. Pour ajouter un département ou un pays/bureau,
// il suffit de modifier ce fichier.

export const DEPARTMENTS = [
  'Ressources humaines',
  'Finance',
  'Comptabilité',
  'Administration',
  'Direction générale',
  'IT',
  'Marketing',
  'Communication',
  'Commercial / Ventes',
  'Service client',
  'Opérations',
  'Logistique',
  'Achats / Approvisionnement',
  'Juridique',
  'Audit et conformité',
  'Qualité',
  'Projets',
  'Programmes',
  'Suivi et évaluation',
  'Recherche et développement',
  'Formation',
  'Partenariats',
  'Sécurité',
] as const;

export const COUNTRIES = [
  'Afghanistan', 'Afrique du Sud', 'Albanie', 'Algérie', 'Allemagne',
  'Andorre', 'Angola', 'Antigua-et-Barbuda', 'Arabie saoudite', 'Argentine',
  'Arménie', 'Australie', 'Autriche', 'Azerbaïdjan', 'Bahamas',
  'Bahreïn', 'Bangladesh', 'Barbade', 'Belgique', 'Belize',
  'Bénin', 'Bhoutan', 'Biélorussie', 'Birmanie', 'Bolivie',
  'Bosnie-Herzégovine', 'Botswana', 'Brésil', 'Brunéi', 'Bulgarie',
  'Burkina Faso', 'Burundi', 'Cambodge', 'Cameroun', 'Canada',
  'Cap-Vert', 'Centrafrique', 'Chili', 'Chine', 'Chypre',
  'Colombie', 'Comores', 'Congo (Brazzaville)', 'Congo (RDC)', 'Corée du Nord',
  'Corée du Sud', 'Costa Rica', 'Côte d\'Ivoire', 'Croatie', 'Cuba',
  'Danemark', 'Djibouti', 'Dominique', 'Égypte', 'Émirats arabes unis',
  'Équateur', 'Érythrée', 'Espagne', 'Estonie', 'Eswatini',
  'États-Unis', 'Éthiopie', 'Fidji', 'Finlande', 'France',
  'Gabon', 'Gambie', 'Géorgie', 'Ghana', 'Grèce',
  'Grenade', 'Guatemala', 'Guinée', 'Guinée équatoriale', 'Guinée-Bissau',
  'Guyana', 'Haïti', 'Honduras', 'Hongrie', 'Inde',
  'Indonésie', 'Irak', 'Iran', 'Irlande', 'Islande',
  'Israël', 'Italie', 'Jamaïque', 'Japon', 'Jordanie',
  'Kazakhstan', 'Kenya', 'Kirghizistan', 'Kiribati', 'Koweït',
  'Laos', 'Lesotho', 'Lettonie', 'Liban', 'Liberia',
  'Libye', 'Liechtenstein', 'Lituanie', 'Luxembourg', 'Macédoine du Nord',
  'Madagascar', 'Malaisie', 'Malawi', 'Maldives', 'Mali',
  'Malte', 'Maroc', 'Marshall (Îles)', 'Maurice', 'Mauritanie',
  'Mexique', 'Micronésie', 'Moldavie', 'Monaco', 'Mongolie',
  'Monténégro', 'Mozambique', 'Namibie', 'Nauru', 'Népal',
  'Nicaragua', 'Niger', 'Nigeria', 'Norvège', 'Nouvelle-Zélande',
  'Oman', 'Ouganda', 'Ouzbékistan', 'Pakistan', 'Palaos',
  'Palestine', 'Panama', 'Papouasie-Nouvelle-Guinée', 'Paraguay', 'Pays-Bas',
  'Pérou', 'Philippines', 'Pologne', 'Portugal', 'Qatar',
  'République dominicaine', 'République tchèque', 'Roumanie', 'Royaume-Uni', 'Russie',
  'Rwanda', 'Saint-Christophe-et-Niévès', 'Saint-Marin', 'Saint-Vincent-et-les-Grenadines', 'Sainte-Lucie',
  'Salomon (Îles)', 'Salvador', 'Samoa', 'Sao Tomé-et-Principe', 'Sénégal',
  'Serbie', 'Seychelles', 'Sierra Leone', 'Singapour', 'Slovaquie',
  'Slovénie', 'Somalie', 'Soudan', 'Soudan du Sud', 'Sri Lanka',
  'Suède', 'Suisse', 'Suriname', 'Syrie', 'Tadjikistan',
  'Tanzanie', 'Tchad', 'Thaïlande', 'Timor oriental', 'Togo',
  'Tonga', 'Trinité-et-Tobago', 'Tunisie', 'Turkménistan', 'Turquie',
  'Tuvalu', 'Ukraine', 'Uruguay', 'Vanuatu', 'Vatican',
  'Venezuela', 'Viêt Nam', 'Yémen', 'Zambie', 'Zimbabwe',
] as const;

export type Country = (typeof COUNTRIES)[number];

// Un département peut venir de la liste ou être saisi librement (option « Autre »).
export const OTHER_DEPARTMENT = '__autre__';
export const normalizeDepartment = (v: string) => {
  const clean = v.trim().replace(/\s+/g, ' ');
  // Évite les doublons dans les statistiques : « finance » devient « Finance ».
  return DEPARTMENTS.find(d => d.toLocaleLowerCase('fr') === clean.toLocaleLowerCase('fr')) ?? clean;
};
export const isDepartment = (v: unknown): v is string =>
  typeof v === 'string' && v !== OTHER_DEPARTMENT && v.trim().length >= 2 && v.trim().length <= 100;
export const isCountry = (v: string): v is Country => (COUNTRIES as readonly string[]).includes(v);
