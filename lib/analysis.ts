// Analyse de l'inventaire : calculs partagés entre le back-office (navigateur)
// et l'export Excel (serveur). Reprend la logique de la fiche
// « Synthese_Analyse_Inventaire_iLead_Global.xlsx » (Par outil, Par département,
// Par pays, Par catégorie, signaux d'analyse).
import { monthlyCost } from './inventory';

export type Entry = {
  id: string;
  department: string;
  countryOffice: string;
  respondentName: string;
  position: string;
  completedAt: string;
  createdAt: string;
  tools: string[][];
};

export type YesNo = 'Oui' | 'Non' | '?';

/** Une ligne = un outil déclaré dans une déclaration (équivalent de l'onglet « Données »). */
export type Line = {
  key: string;
  entryId: string;
  index: number; // position de l'outil dans la déclaration (utilisée pour la suppression)
  country: string;
  department: string;
  respondent: string;
  position: string;
  date: string;
  v: string[]; // les 15 réponses du formulaire
  toolKey: string;
  toolName: string;
  category: string;
  paid: YesNo;
  monthly: number;
  once: number;
  costMissing: boolean;
  essential: boolean;
  sensitive: boolean;
  secure: boolean; // à sécuriser : confidentiel et hors compte professionnel
  remove: boolean;
  discuss: boolean;
  used: boolean | null;
  frequency: 'frequent' | 'rare' | 'unknown';
};

export type ToolStat = {
  key: string;
  name: string;
  category: string;
  lines: number;
  teams: number;
  departments: string[];
  countries: string[];
  paid: YesNo;
  monthly: number;
  essential: boolean;
  sensitive: boolean;
  secure: boolean;
  remove: number;
  discuss: number;
  sameCategory: number;
  signals: string[];
};

export type GroupStat = {
  name: string;
  others: number; // pays répondants (pour un département) ou départements répondants (pour un pays)
  lines: number;
  tools: number;
  paidLines: number;
  monthly: number;
  costMissing: number;
  essentialLines: number;
  sensitiveLines: number;
};

export type CategoryStat = { name: string; lines: number; tools: number; monthly: number; signal: string };

export type Kpis = {
  forms: number;
  countries: number;
  tools: number;
  lines: number;
  paidTools: number;
  monthly: number;
  yearly: number;
  once: number;
  costMissing: number;
  essentialTools: number;
  secureTools: number;
  removeLines: number;
};

export type TabId = 'synthese' | 'outils' | 'departements' | 'pays' | 'categories' | 'donnees' | 'declarations';

export type Question = { q: string; a: string; tab: TabId; where: string };

export type Analysis = {
  kpis: Kpis;
  lines: Line[];
  tools: ToolStat[];
  departments: GroupStat[];
  countries: GroupStat[];
  categories: CategoryStat[];
  topUsed: ToolStat[];
  topCost: ToolStat[];
  questions: Question[];
};

const strip = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const normalize = (s: string) => strip(s).toLowerCase().replace(/\s+/g, ' ').trim();
const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const UNCLASSIFIED = '(non classé)';
const FREQUENT = ['Tous les jours', 'Plusieurs fois par semaine', 'Une fois par semaine'];
const RARE = ['Rarement', 'Quelques fois par mois'];
const KNOWN_PAYMENTS = ['Abonnement mensuel', 'Abonnement annuel', 'Paiement unique'];

const yesNo = (v: string): YesNo => (v === 'Oui' ? 'Oui' : v === 'Non' ? 'Non' : '?');
const pad = (row: string[]) => Array.from({ length: 15 }, (_, i) => (row[i] ?? '').trim());
const unique = (arr: string[]) => Array.from(new Set(arr));
const byFr = (a: string, b: string) => a.localeCompare(b, 'fr');

export function flatten(entries: Entry[]): Line[] {
  const out: Line[] = [];
  for (const e of entries) {
    e.tools.forEach((row, index) => {
      const v = pad(row);
      const name = v[0];
      if (!name) return;
      const paid = yesNo(v[5]);
      const amount = Number(v[9]);
      const catKey = normalize(v[1]);
      out.push({
        key: `${e.id}:${index}`,
        entryId: e.id,
        index,
        country: e.countryOffice,
        department: e.department,
        respondent: e.respondentName,
        position: e.position,
        date: e.completedAt,
        v,
        toolKey: normalize(name),
        toolName: name,
        category: catKey ? cap(v[1]) : UNCLASSIFIED,
        paid,
        monthly: monthlyCost(v[8], v[9]),
        once: v[8].toLowerCase().includes('unique') && Number.isFinite(amount) && amount > 0 ? amount : 0,
        costMissing: paid === 'Oui' && (!(amount > 0) || !KNOWN_PAYMENTS.includes(v[8])),
        essential: v[12] === 'Arrêt du travail' || v[12] === 'Travail bloqué',
        sensitive: v[11] === 'Oui',
        secure: v[11] === 'Oui' && v[10] !== '' && v[10] !== 'Compte professionnel' && v[10] !== 'Je ne sais pas',
        remove: v[13] === 'Non',
        discuss: v[13] === 'À évaluer' || v[13] === 'À discuter',
        used: v[3] === 'Oui' ? true : v[3] === 'Non' ? false : null,
        frequency: FREQUENT.includes(v[4]) ? 'frequent' : RARE.includes(v[4]) ? 'rare' : 'unknown',
      });
    });
  }
  return out;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const round2 = (n: number) => Math.round(n * 100) / 100;
const teamKey = (l: Line) => `${l.country}|${l.department}`;
const isClassified = (c: string) => c !== UNCLASSIFIED && normalize(c) !== 'autre';

function groupBy<T>(items: T[], key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it);
    const a = m.get(k);
    if (a) a.push(it);
    else m.set(k, [it]);
  }
  return m;
}

export function analyze(entries: Entry[]): Analysis {
  const lines = flatten(entries);

  // Catégories : nombre d'outils distincts par catégorie
  const byCategory = groupBy(lines, (l) => normalize(l.category));
  const catTools = new Map<string, number>();
  for (const [k, ls] of byCategory) catTools.set(k, new Set(ls.map((l) => l.toolKey)).size);

  // Outils
  const tools: ToolStat[] = [];
  for (const [toolKey, ls] of groupBy(lines, (l) => l.toolKey)) {
    const first = ls[0];
    const category = first.category;
    const paid: YesNo = ls.some((l) => l.paid === 'Oui') ? 'Oui' : ls.some((l) => l.paid === 'Non') ? 'Non' : '?';
    const sameCategory = isClassified(category) ? catTools.get(normalize(category)) ?? 1 : 1;
    const remove = ls.filter((l) => l.remove).length;
    const hasFrequent = ls.some((l) => l.frequency === 'frequent');
    const hasRare = ls.some((l) => l.frequency === 'rare');
    const notUsed = ls.every((l) => l.used === false);
    const sensitive = ls.some((l) => l.sensitive);
    const secure = ls.some((l) => l.secure);
    const signals: string[] = [];
    if (isClassified(category) && sameCategory >= 2) signals.push('Doublon possible');
    if (notUsed) signals.push('Plus utilisé');
    else if (!hasFrequent && hasRare) signals.push('Peu utilisé');
    if (remove > 0) signals.push('Souhait de retrait');
    if (secure) signals.push('À sécuriser');
    if (ls.some((l) => l.costMissing)) signals.push('Coût à confirmer');
    tools.push({
      key: toolKey,
      name: first.toolName,
      category,
      lines: ls.length,
      teams: new Set(ls.map(teamKey)).size,
      departments: unique(ls.map((l) => l.department)).sort(byFr),
      countries: unique(ls.map((l) => l.country)).sort(byFr),
      paid,
      monthly: round2(sum(ls.map((l) => l.monthly))),
      essential: ls.some((l) => l.essential),
      sensitive,
      secure,
      remove,
      discuss: ls.filter((l) => l.discuss).length,
      sameCategory,
      signals,
    });
  }
  tools.sort((a, b) => b.teams - a.teams || b.lines - a.lines || byFr(a.name, b.name));

  // Départements et pays
  const groupStats = (key: (l: Line) => string, other: (l: Line) => string): GroupStat[] =>
    Array.from(groupBy(lines, key)).map(([name, ls]) => ({
      name,
      others: new Set(ls.map(other)).size,
      lines: ls.length,
      tools: new Set(ls.map((l) => l.toolKey)).size,
      paidLines: ls.filter((l) => l.paid === 'Oui').length,
      monthly: round2(sum(ls.map((l) => l.monthly))),
      costMissing: ls.filter((l) => l.costMissing).length,
      essentialLines: ls.filter((l) => l.essential).length,
      sensitiveLines: ls.filter((l) => l.sensitive).length,
    })).sort((a, b) => b.lines - a.lines || byFr(a.name, b.name));
  const departments = groupStats((l) => l.department, (l) => l.country);
  const countries = groupStats((l) => l.country, (l) => l.department);

  // Catégories
  const categories: CategoryStat[] = Array.from(byCategory).map(([k, ls]) => {
    const name = ls[0].category;
    const n = catTools.get(k) ?? 0;
    return {
      name,
      lines: ls.length,
      tools: n,
      monthly: round2(sum(ls.map((l) => l.monthly))),
      signal: n >= 2 && isClassified(name) ? `Doublons possibles : ${n} outils` : '—',
    };
  }).sort((a, b) => b.tools - a.tools || b.lines - a.lines || byFr(a.name, b.name));

  const paidTools = tools.filter((t) => t.paid === 'Oui');
  const monthly = round2(sum(lines.map((l) => l.monthly)));
  const kpis: Kpis = {
    forms: entries.length,
    countries: countries.length,
    tools: tools.length,
    lines: lines.length,
    paidTools: paidTools.length,
    monthly,
    yearly: round2(monthly * 12),
    once: round2(sum(lines.map((l) => l.once))),
    costMissing: lines.filter((l) => l.costMissing).length,
    essentialTools: tools.filter((t) => t.essential).length,
    secureTools: tools.filter((t) => t.secure).length,
    removeLines: lines.filter((l) => l.remove).length,
  };

  const dup = tools.filter((t) => t.signals.includes('Doublon possible')).length;
  const replaceable = tools.filter((t) => t.signals.includes('Doublon possible') || t.signals.includes('Souhait de retrait') || t.signals.includes('Plus utilisé')).length;
  const questions: Question[] = [
    { q: "1. Combien d'outils sont utilisés dans l'entreprise ?", a: `${kpis.tools} outils`, tab: 'outils', where: 'Par outil' },
    { q: '2. Quels départements utilisent chaque outil ?', a: `${departments.length} départements`, tab: 'outils', where: 'Par outil (colonne Départements)' },
    { q: '3. Quels outils sont payants ?', a: `${kpis.paidTools} outils`, tab: 'outils', where: 'Par outil (Payant = Oui)' },
    { q: '4. Quels outils font la même chose ?', a: `${dup} outils`, tab: 'categories', where: 'Par catégorie, et Par outil (Signaux)' },
    { q: '5. Quels outils sont indispensables ?', a: `${kpis.essentialTools} outils`, tab: 'outils', where: 'Par outil (Indispensable = Oui)' },
    { q: '6. Quels outils présentent des risques ?', a: `${kpis.secureTools} à sécuriser`, tab: 'outils', where: 'Par outil (Signaux : À sécuriser)' },
    { q: '7. Quels outils pourraient être remplacés ou regroupés ?', a: `${replaceable} outils`, tab: 'outils', where: 'Par outil (Doublon, Retrait, Plus utilisé)' },
  ];

  return {
    kpis,
    lines,
    tools,
    departments,
    countries,
    categories,
    topUsed: tools.slice(0, 10),
    topCost: [...tools].filter((t) => t.monthly > 0).sort((a, b) => b.monthly - a.monthly || byFr(a.name, b.name)).slice(0, 10),
    questions,
  };
}

export const fmtUsd = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtInt = (n: number) => n.toLocaleString('fr-FR');
export const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR');
};

/** Filtre les déclarations par département et par pays/bureau (valeurs exactes). */
export function filterEntries(entries: Entry[], department: string, country: string): Entry[] {
  return entries.filter((e) => (!department || e.department === department) && (!country || e.countryOffice === country));
}
