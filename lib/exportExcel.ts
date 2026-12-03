// Export Excel mis en forme : structure de la fiche
// « Synthese_Analyse_Inventaire_iLead_Global.xlsx » et thème de l'application
// (bleu nuit + accent bleu) : bandeau sombre + filet bleu, cartes de chiffres clés, en-têtes sombres
// soulignés de bleu, lignes zébrées, volets figés et filtres automatiques.
import ExcelJS from 'exceljs';
import { LOGO_PNG_BASE64 } from './logoBase64';
import { QUESTIONS } from './inventory';
import { analyze, type Analysis, type Entry, type GroupStat, type ToolStat } from './analysis';

type Ws = ExcelJS.Worksheet;
type Opts = {
  size?: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  fill?: string;
  h?: 'left' | 'center' | 'right';
  v?: 'top' | 'middle' | 'bottom';
  wrap?: boolean;
  numFmt?: string;
  bottom?: [ExcelJS.BorderStyle, string];
};

// ── Palette (identique à la fiche de synthèse) ─────────────────────────────
const C = {
  dark: 'FF0B1220', // fond de l'application (bandeau)
  head: 'FF1A293D', // en-têtes de tableaux (th)
  slate: 'FF1C3454',
  slateLight: 'FF2F4A70',
  accent: 'FF3479E8', // bleu d'accent de l'application
  accentDark: 'FF2468D3',
  accentLight: 'FF79AAFF', // bleu clair sur fond sombre
  white: 'FFFFFFFF',
  gray: 'FF6B7280',
  grayLight: 'FF9AA9BD',
  text: 'FF1F2A3A',
  line: 'FFD9E2EE',
  zebra: 'FFF5F8FC',
  kpi: 'FFEDF3FB',
  warnBg: 'FFFFF7ED',
  warnText: 'FF9A3412',
  okBg: 'FFDCFAE6',
  okText: 'FF067647',
  amberBg: 'FFFEF0C7',
  amberText: 'FFB54708',
};
const FONT = 'Arial';
const COUNT = '#,##0';
const MONEY = '#,##0.00';

// ── Helpers de mise en forme ───────────────────────────────────────────────
function applyStyle(cell: ExcelJS.Cell, o: Opts) {
  cell.font = { name: FONT, size: o.size ?? 12, bold: o.bold ?? false, italic: o.italic ?? false, color: { argb: o.color ?? C.text } };
  if (o.fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: o.fill } };
  cell.alignment = { horizontal: o.h, vertical: o.v ?? 'middle', wrapText: o.wrap ?? false };
  if (o.numFmt) cell.numFmt = o.numFmt;
  if (o.bottom) cell.border = { bottom: { style: o.bottom[0], color: { argb: o.bottom[1] } } };
}

function styleRange(ws: Ws, r1: number, c1: number, r2: number, c2: number, o: Opts) {
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) applyStyle(ws.getCell(r, c), o);
}

/** Écrit une valeur (fusionnée si r2/c2 fournis) en appliquant le style à toute la plage. */
function put(ws: Ws, r: number, c: number, value: ExcelJS.CellValue, o: Opts, r2 = r, c2 = c) {
  if (r2 !== r || c2 !== c) ws.mergeCells(r, c, r2, c2);
  styleRange(ws, r, c, r2, c2, o);
  ws.getCell(r, c).value = value;
}

function setWidths(ws: Ws, widths: number[]) {
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
}

function newSheet(wb: ExcelJS.Workbook, name: string, tab: string, freeze?: { x: number; y: number }): Ws {
  const ws = wb.addWorksheet(name, {
    properties: { tabColor: { argb: tab } },
    views: freeze
      ? [{ state: 'frozen', xSplit: freeze.x, ySplit: freeze.y, showGridLines: false }]
      : [{ showGridLines: false }],
  });
  ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };
  return ws;
}

/** Bandeau sombre (lignes 1 à 5) + filet bleu (ligne 6), avec logo, surtitre, titre et sous-titre. */
function banner(wb: ExcelJS.Workbook, ws: Ws, cols: number, textCol: number, title: string, subtitle: string) {
  [18, 22, 40, 24, 24, 4].forEach((h, i) => { ws.getRow(i + 1).height = h; });
  for (let c = 1; c <= cols; c++) {
    for (let r = 1; r <= 5; r++) ws.getCell(r, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.dark } };
    ws.getCell(6, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.accent } };
  }
  put(ws, 2, textCol, "IT DEPARTMENT  ·  ANALYSE DE L'INVENTAIRE DES OUTILS", { size: 10, bold: true, color: C.accentLight, fill: C.dark });
  put(ws, 3, textCol, title, { size: 25, bold: true, color: C.white, fill: C.dark });
  put(ws, 4, textCol, subtitle, { size: 11.5, color: C.grayLight, fill: C.dark });
  const logo = wb.addImage({ base64: `data:image/png;base64,${LOGO_PNG_BASE64}`, extension: 'png' });
  ws.addImage(logo, { tl: { col: 0.15, row: 1.15 }, ext: { width: 128, height: 65 } });
}

function sectionTitle(ws: Ws, r: number, c1: number, c2: number, text: string) {
  ws.getRow(r).height = 30;
  for (let c = c1; c <= c2; c++) applyStyle(ws.getCell(r, c), { size: 13.5, bold: true, color: C.dark, bottom: ['medium', C.accent] });
  ws.getCell(r, c1).value = text;
}

function headerRow(ws: Ws, r: number, c: number, labels: string[], height = 66, fills: Record<number, string> = {}) {
  ws.getRow(r).height = height;
  labels.forEach((label, i) => {
    put(ws, r, c + i, label, { size: 11.5, bold: true, color: C.white, fill: fills[i] ?? C.head, h: 'center', wrap: true, bottom: ['thick', C.accent] });
  });
}

const zebra = (i: number) => (i % 2 === 1 ? C.zebra : C.white);
const line = (extra: Opts = {}, i = 0): Opts => ({ size: 12.5, color: C.text, fill: zebra(i), bottom: ['thin', C.line], ...extra });

function flagOpts(value: string, danger: 'Oui' | 'Non' | 'none', i: number): Opts {
  // danger = valeur qui doit attirer l'attention (ambre) ; l'autre valeur est en vert.
  if (danger === 'none' || (value !== 'Oui' && value !== 'Non')) return line({ h: 'center' }, i);
  const warn = value === danger;
  return line({ h: 'center', bold: true, fill: warn ? C.amberBg : C.okBg, color: warn ? C.amberText : C.okText }, i);
}

const yn = (b: boolean) => (b ? 'Oui' : '—');

// ── Onglet « Guide » ───────────────────────────────────────────────────────
function guideSheet(wb: ExcelJS.Workbook, filters: { department: string; country: string }) {
  const ws = newSheet(wb, 'Guide', C.accent);
  setWidths(ws, [30, 120]);
  banner(wb, ws, 2, 2, "Analyse de l'inventaire des outils", 'iLead Global  ·  Fichier de synthèse réservé à l’équipe IT');

  let r = 8;
  const title = (t: string) => { sectionTitle(ws, r, 1, 2, t); r++; };
  const row = (label: string, text: string, warn = false) => {
    const h = Math.max(30, Math.ceil(text.length / 105) * 19 + 12);
    ws.getRow(r).height = h;
    put(ws, r, 1, label, { size: 12.5, bold: true, color: C.accentDark, fill: warn ? C.warnBg : undefined, v: 'top' });
    put(ws, r, 2, text, { size: 12.5, bold: warn, color: warn ? C.warnText : C.text, fill: warn ? C.warnBg : undefined, wrap: true, v: 'top' });
    r++;
  };
  const gap = () => { ws.getRow(r).height = 12; r++; };

  title('OBJECTIF');
  row('', "Rassembler les inventaires d'outils informatiques déclarés dans tous les départements et pays d'iLead Global, puis répondre aux questions clés : combien d'outils, qui les utilise, lesquels sont payants, lesquels font doublon, lesquels sont indispensables, lesquels présentent un risque et lesquels pourraient être regroupés ou remplacés.");
  gap();
  title('LES ONGLETS');
  row('Synthèse', 'Chiffres clés, réponses aux 7 questions clés, tops 10 des outils les plus utilisés et les plus coûteux.');
  row('Par outil', "Une ligne par outil distinct : équipes, départements, pays, coût, indicateurs et signaux d'analyse. Filtrez la colonne « Signaux d'analyse ».");
  row('Par département', 'Les mêmes indicateurs pour chaque département.');
  row('Par pays', 'Les mêmes indicateurs pour chaque pays ou bureau.');
  row('Par catégorie', "Nombre d'outils par usage (« À quoi sert-il ? ») : plusieurs outils distincts dans une même catégorie indiquent un doublon possible.");
  row('Données', 'Toutes les lignes déclarées dans le formulaire, avec le coût mensuel calculé.');
  gap();
  title("POINTS D'ATTENTION");
  row('Coûts', "Un abonnement déclaré par plusieurs équipes est compté plusieurs fois dans le coût mensuel déclaré. Les abonnements annuels sont divisés par 12 ; les paiements uniques ne sont pas inclus dans le coût mensuel et sont indiqués à part.", true);
  row('Nom des outils', "Un même outil doit s'écrire de la même façon pour être compté une seule fois. Les majuscules, les accents et les espaces en trop sont ignorés ; les fautes de frappe ne le sont pas.");
  row('Signaux', "« Doublon possible » : au moins 2 outils distincts dans la même catégorie. « Plus utilisé » : déclaré comme n'étant plus utilisé. « Peu utilisé » : utilisé seulement rarement ou quelques fois par mois. « Souhait de retrait » : au moins une équipe ne souhaite pas le conserver. « À sécuriser » : contient des informations confidentielles et n'est pas accédé via un compte professionnel. « Coût à confirmer » : outil payant sans coût ou type de paiement exploitable.");
  row('Périmètre', `Export généré le ${new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}. Filtres appliqués : département = ${filters.department || 'tous'} ; pays / bureau = ${filters.country || 'tous'}.`);
}

// ── Onglet « Synthèse » ────────────────────────────────────────────────────
function synthSheet(wb: ExcelJS.Workbook, a: Analysis, filters: { department: string; country: string }) {
  const ws = newSheet(wb, 'Synthèse', C.accent);
  setWidths(ws, [4, ...Array(12).fill(15), 4]);
  banner(wb, ws, 14, 4, "Synthèse de l'analyse", "Chiffres clés calculés à partir des inventaires déclarés dans l'application");

  sectionTitle(ws, 8, 2, 13, 'CHIFFRES CLÉS');
  const k = a.kpis;
  const card = (r: number, c: number, label: string, value: number, sub: string, fmt = COUNT) => {
    ws.getRow(r).height = 24; ws.getRow(r + 1).height = 46; ws.getRow(r + 2).height = 22;
    put(ws, r, c, label, { size: 10, bold: true, color: C.gray, fill: C.kpi, h: 'left' }, r, c + 2);
    put(ws, r + 1, c, value, { size: 26, bold: true, color: C.dark, fill: C.white, h: 'left', numFmt: fmt }, r + 1, c + 2);
    put(ws, r + 2, c, sub, { size: 10.5, color: C.gray, fill: C.white, h: 'left', bottom: ['thin', C.line] }, r + 2, c + 2);
    styleRange(ws, r + 2, c, r + 2, c + 2, { size: 10.5, color: C.gray, fill: C.white, h: 'left', bottom: ['thin', C.line] });
  };
  card(9, 2, 'DÉCLARATIONS REÇUES', k.forms, 'formulaires envoyés');
  card(9, 5, 'PAYS RÉPONDANTS', k.countries, 'pays ou bureaux');
  card(9, 8, 'OUTILS DISTINCTS', k.tools, "dans toute l'entreprise");
  card(9, 11, 'LIGNES D’OUTILS', k.lines, "lignes d'outils déclarées");
  ws.getRow(12).height = 12;
  card(13, 2, 'OUTILS PAYANTS', k.paidTools, 'outils distincts payants');
  card(13, 5, 'COÛT MENSUEL DÉCLARÉ', k.monthly, 'USD par mois, tel que déclaré', MONEY);
  card(13, 8, 'COÛT ANNUEL ESTIMÉ', k.yearly, 'USD par an (mensuel × 12)', MONEY);
  card(13, 11, 'PAIEMENTS UNIQUES', k.once, 'USD déclarés, une seule fois', MONEY);
  ws.getRow(16).height = 12;
  card(17, 2, 'COÛTS À CONFIRMER', k.costMissing, 'lignes payantes sans coût exploitable');
  card(17, 5, 'OUTILS INDISPENSABLES', k.essentialTools, "outils dont l'arrêt bloque le travail");
  card(17, 8, 'OUTILS À SÉCURISER', k.secureTools, 'confidentiels, hors compte professionnel');
  card(17, 11, 'SOUHAITS DE RETRAIT', k.removeLines, 'lignes que les équipes ne veulent pas garder');
  ws.getRow(21).height = 10;

  sectionTitle(ws, 22, 2, 13, 'LES QUESTIONS CLÉS');
  ws.getRow(23).height = 28;
  const qh: Opts = { size: 11.5, bold: true, color: C.white, fill: C.head, h: 'center', bottom: ['thick', C.accent] };
  put(ws, 23, 2, 'Question', qh, 23, 8);
  put(ws, 23, 9, 'Réponse', qh, 23, 10);
  put(ws, 23, 11, 'Où voir le détail', qh, 23, 13);
  a.questions.forEach((q, i) => {
    const r = 24 + i;
    ws.getRow(r).height = 30;
    put(ws, r, 2, q.q, line({}, i), r, 8);
    put(ws, r, 9, q.a, line({ size: 13, bold: true, color: C.accentDark, h: 'center' }, i), r, 10);
    put(ws, r, 11, q.where, line({ size: 11, color: C.gray }, i), r, 13);
  });
  ws.getRow(31).height = 10; ws.getRow(32).height = 10;

  sectionTitle(ws, 33, 2, 7, 'TOP 10 · OUTILS LES PLUS UTILISÉS');
  sectionTitle(ws, 33, 9, 13, 'TOP 10 · OUTILS LES PLUS COÛTEUX (PAR MOIS)');
  ws.getRow(34).height = 28;
  put(ws, 34, 2, '#', qh); put(ws, 34, 3, 'Outil', qh, 34, 5); put(ws, 34, 6, 'Équipes', qh); put(ws, 34, 7, 'Payant ?', qh);
  put(ws, 34, 9, '#', qh); put(ws, 34, 10, 'Outil', qh, 34, 12); put(ws, 34, 13, 'USD / mois', qh);
  for (let i = 0; i < 10; i++) {
    const r = 35 + i;
    ws.getRow(r).height = 28;
    const u: ToolStat | undefined = a.topUsed[i];
    const m: ToolStat | undefined = a.topCost[i];
    put(ws, r, 2, i + 1, line({ size: 11, bold: true, color: C.gray, h: 'center' }, i));
    put(ws, r, 3, u?.name ?? '', line({}, i), r, 5);
    put(ws, r, 6, u ? u.teams : '', line({ h: 'center', numFmt: COUNT }, i));
    put(ws, r, 7, u ? (u.paid === '?' ? '—' : u.paid) : '', flagOpts(u?.paid ?? '', 'Oui', i));
    put(ws, r, 9, i + 1, line({ size: 11, bold: true, color: C.gray, h: 'center' }, i));
    put(ws, r, 10, m?.name ?? '', line({}, i), r, 12);
    put(ws, r, 13, m ? m.monthly : '', line({ h: 'center', numFmt: MONEY }, i));
  }
  ws.getRow(45).height = 10;
  put(ws, 46, 2,
    `Généré le ${new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}  ·  Département : ${filters.department || 'tous'}  ·  Pays / bureau : ${filters.country || 'tous'}`,
    { size: 10, italic: true, color: C.gray, h: 'left' }, 46, 13);
}

// ── Onglet « Par outil » ───────────────────────────────────────────────────
function toolsSheet(wb: ExcelJS.Workbook, a: Analysis) {
  const ws = newSheet(wb, 'Par outil', C.dark, { x: 2, y: 8 });
  const labels = ['N°', 'Outil', 'Catégorie', 'Déclarations', 'Équipes', 'Départements', 'Pays', 'Payant ?', 'Coût mensuel déclaré (USD)', 'Indispensable ?', 'Données sensibles ?', 'À sécuriser ?', 'Veulent le retirer', 'À discuter', 'Outils de même catégorie', "Signaux d'analyse"];
  setWidths(ws, [8, 28, 30, 15, 12, 36, 10, 12, 20, 16, 17, 16, 16, 14, 18, 62]);
  banner(wb, ws, labels.length, 3, 'Analyse par outil', "Une ligne par outil distinct  ·  filtrez la colonne « Signaux d'analyse » pour repérer doublons, outils peu utilisés ou à sécuriser");
  ws.getRow(7).height = 24;
  headerRow(ws, 8, 1, labels);
  a.tools.forEach((t, i) => {
    const r = 9 + i;
    const deps = t.departments.join(', ');
    const sig = t.signals.join(' · ');
    ws.getRow(r).height = Math.max(28, Math.ceil(deps.length / 34) * 16 + 10, Math.ceil(sig.length / 52) * 16 + 10);
    const cells: [ExcelJS.CellValue, Opts][] = [
      [i + 1, line({ size: 11, bold: true, color: C.gray, h: 'center' }, i)],
      [t.name, line({ bold: true }, i)],
      [t.category, line({ wrap: true }, i)],
      [t.lines, line({ h: 'center', numFmt: COUNT }, i)],
      [t.teams, line({ h: 'center', numFmt: COUNT }, i)],
      [deps, line({ wrap: true, size: 11.5 }, i)],
      [t.countries.length, line({ h: 'center', numFmt: COUNT }, i)],
      [t.paid === '?' ? '—' : t.paid, flagOpts(t.paid, 'Oui', i)],
      [t.monthly, line({ h: 'center', numFmt: MONEY }, i)],
      [yn(t.essential), t.essential ? line({ h: 'center', bold: true, fill: C.okBg, color: C.okText }, i) : line({ h: 'center', color: C.gray }, i)],
      [yn(t.sensitive), t.sensitive ? line({ h: 'center', bold: true, fill: C.amberBg, color: C.amberText }, i) : line({ h: 'center', color: C.gray }, i)],
      [yn(t.secure), t.secure ? line({ h: 'center', bold: true, fill: C.amberBg, color: C.amberText }, i) : line({ h: 'center', color: C.gray }, i)],
      [t.remove, line({ h: 'center', numFmt: COUNT }, i)],
      [t.discuss, line({ h: 'center', numFmt: COUNT }, i)],
      [t.sameCategory, line({ h: 'center', numFmt: COUNT }, i)],
      [sig || '—', line({ size: 12, color: t.signals.length ? C.accentDark : C.gray, bold: t.signals.length > 0, wrap: true }, i)],
    ];
    cells.forEach(([v, o], c) => put(ws, r, c + 1, v, o));
  });
  ws.autoFilter = { from: { row: 8, column: 1 }, to: { row: 8 + a.tools.length, column: labels.length } };
}

// ── Onglets « Par département » et « Par pays » ───────────────────────────
function groupSheet(wb: ExcelJS.Workbook, name: string, title: string, subtitle: string, nameLabel: string, othersLabel: string, rows: GroupStat[]) {
  const ws = newSheet(wb, name, C.dark, { x: 2, y: 8 });
  const labels = ['N°', nameLabel, othersLabel, 'Déclarations', 'Outils distincts', 'Déclarations payantes', 'Coût mensuel déclaré (USD)', 'Coûts à confirmer (lignes)', 'Outils indispensables (lignes)', 'Données sensibles (lignes)'];
  setWidths(ws, [8, 32, 18, 15, 15, 17, 20, 18, 20, 18]);
  banner(wb, ws, labels.length, 3, title, subtitle);
  ws.getRow(7).height = 24;
  headerRow(ws, 8, 1, labels);
  rows.forEach((g, i) => {
    const r = 9 + i;
    ws.getRow(r).height = 28;
    const n = (v: number, extra: Opts = {}) => line({ h: 'center', numFmt: COUNT, ...extra }, i);
    const vals: [ExcelJS.CellValue, Opts][] = [
      [i + 1, line({ size: 11, bold: true, color: C.gray, h: 'center' }, i)],
      [g.name, line({ bold: true }, i)],
      [g.others, n(g.others)],
      [g.lines, n(g.lines)],
      [g.tools, n(g.tools)],
      [g.paidLines, n(g.paidLines)],
      [g.monthly, line({ h: 'center', numFmt: MONEY }, i)],
      [g.costMissing, g.costMissing > 0 ? n(g.costMissing, { bold: true, fill: C.amberBg, color: C.amberText }) : n(g.costMissing)],
      [g.essentialLines, n(g.essentialLines)],
      [g.sensitiveLines, g.sensitiveLines > 0 ? n(g.sensitiveLines, { bold: true, fill: C.amberBg, color: C.amberText }) : n(g.sensitiveLines)],
    ];
    vals.forEach(([v, o], c) => put(ws, r, c + 1, v, o));
  });
  ws.autoFilter = { from: { row: 8, column: 1 }, to: { row: 8 + rows.length, column: labels.length } };
}

// ── Onglet « Par catégorie » ───────────────────────────────────────────────
function categorySheet(wb: ExcelJS.Workbook, a: Analysis) {
  const ws = newSheet(wb, 'Par catégorie', C.dark, { x: 2, y: 8 });
  const labels = ['N°', "Catégorie (à quoi sert l'outil)", 'Déclarations', 'Outils distincts', 'Coût mensuel déclaré (USD)', 'Signal'];
  setWidths(ws, [8, 46, 16, 16, 22, 42]);
  banner(wb, ws, labels.length, 3, 'Analyse par catégorie', "Plusieurs outils distincts dans une même catégorie indiquent un doublon possible");
  ws.getRow(7).height = 24;
  headerRow(ws, 8, 1, labels);
  a.categories.forEach((c, i) => {
    const r = 9 + i;
    ws.getRow(r).height = 28;
    const dup = c.signal !== '—';
    const vals: [ExcelJS.CellValue, Opts][] = [
      [i + 1, line({ size: 11, bold: true, color: C.gray, h: 'center' }, i)],
      [c.name, line({ bold: true, wrap: true }, i)],
      [c.lines, line({ h: 'center', numFmt: COUNT }, i)],
      [c.tools, line({ h: 'center', numFmt: COUNT }, i)],
      [c.monthly, line({ h: 'center', numFmt: MONEY }, i)],
      [c.signal, dup ? line({ bold: true, color: C.amberText, fill: C.amberBg }, i) : line({ color: C.gray }, i)],
    ];
    vals.forEach(([v, o], k) => put(ws, r, k + 1, v, o));
  });
  ws.autoFilter = { from: { row: 8, column: 1 }, to: { row: 8 + a.categories.length, column: labels.length } };
}

// ── Onglet « Données » ─────────────────────────────────────────────────────
function dataSheet(wb: ExcelJS.Workbook, a: Analysis) {
  const ws = newSheet(wb, 'Données', C.accent, { x: 3, y: 8 });
  const ident = ['Pays / bureau', 'Département', 'Responsable', 'Fonction', 'Date inventaire', 'N° outil'];
  const answers = QUESTIONS.map((q, i) => `${i + 1}. ${q}`);
  const calc = ['Coût par mois (USD)'];
  const labels = [...ident, ...answers, ...calc];
  setWidths(ws, [20, 22, 24, 22, 16, 10, 28, 34, 24, 16, 24, 14, 22, 16, 24, 14, 24, 24, 26, 16, 40, 20]);
  banner(wb, ws, labels.length, 3, 'Données déclarées', 'Toutes les lignes saisies dans le formulaire d’inventaire, une ligne par outil');
  ws.getRow(7).height = 24;
  const grp = (c1: number, c2: number, text: string, fill: string) =>
    put(ws, 7, c1, text, { size: 10, bold: true, color: C.white, fill, h: 'left' }, 7, c2);
  grp(1, ident.length, 'IDENTIFICATION', C.slate);
  grp(ident.length + 1, ident.length + answers.length, 'RÉPONSES DU FORMULAIRE', C.accentDark);
  grp(labels.length, labels.length, 'CALCUL', C.gray);
  headerRow(ws, 8, 1, labels, 66, { [labels.length - 1]: C.slateLight });

  a.lines.forEach((l, i) => {
    const r = 9 + i;
    ws.getRow(r).height = 26;
    const base = line({}, i);
    const date = new Date(l.date);
    put(ws, r, 1, l.country, base);
    put(ws, r, 2, l.department, base);
    put(ws, r, 3, l.respondent, base);
    put(ws, r, 4, l.position, base);
    put(ws, r, 5, Number.isNaN(date.getTime()) ? '' : date, { ...base, h: 'center', numFmt: 'dd/mm/yyyy' });
    put(ws, r, 6, l.index + 1, { ...base, h: 'center' });
    l.v.forEach((val, k) => {
      const col = ident.length + 1 + k;
      if (k === 9) {
        const n = Number(val);
        put(ws, r, col, val !== '' && Number.isFinite(n) ? n : val, { ...base, h: 'center', numFmt: MONEY });
      } else if (k === 0) {
        put(ws, r, col, val, { ...base, bold: true });
      } else if (k === 14) {
        put(ws, r, col, val, { ...base, wrap: true });
      } else {
        put(ws, r, col, val, base);
      }
    });
    put(ws, r, labels.length, l.monthly, { ...base, h: 'center', numFmt: MONEY, fill: i % 2 === 1 ? 'FFF3F4F6' : 'FFFAFBFC' });
  });
  ws.autoFilter = { from: { row: 8, column: 1 }, to: { row: 8 + a.lines.length, column: labels.length } };
}

// ── Point d'entrée ─────────────────────────────────────────────────────────
export async function buildWorkbook(entries: Entry[], filters: { department: string; country: string }): Promise<Uint8Array> {
  const a = analyze(entries);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'iLead Global';
  wb.title = "Analyse de l'inventaire des outils";
  wb.created = new Date();

  guideSheet(wb, filters);
  synthSheet(wb, a, filters);
  toolsSheet(wb, a);
  groupSheet(wb, 'Par département', 'Analyse par département', 'Les mêmes indicateurs pour chaque département', 'Département', 'Pays répondants', a.departments);
  groupSheet(wb, 'Par pays', 'Analyse par pays / bureau', 'Les mêmes indicateurs pour chaque pays ou bureau', 'Pays / bureau', 'Départements répondants', a.countries);
  categorySheet(wb, a);
  dataSheet(wb, a);

  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf as ArrayBuffer);
}
