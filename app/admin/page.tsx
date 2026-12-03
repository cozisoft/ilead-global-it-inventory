'use client';
import './admin.css';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  analyze, filterEntries, fmtDate, fmtInt, fmtUsd, normalize,
  type Entry, type Line, type TabId, type ToolStat,
} from '@/lib/analysis';

type Session = { username: string; password: string };
type DeleteTarget = { entryId: string; toolIndex?: number; toolName?: string; title: string; detail: string };
type Toast = { kind: 'ok' | 'err'; text: string } | null;

const TABS: { id: TabId; label: string }[] = [
  { id: 'synthese', label: 'Synthèse' },
  { id: 'outils', label: 'Par outil' },
  { id: 'departements', label: 'Par département' },
  { id: 'pays', label: 'Par pays' },
  { id: 'categories', label: 'Par catégorie' },
  { id: 'donnees', label: 'Données' },
  { id: 'declarations', label: 'Déclarations' },
];
const PAGE = 200;

// ── Petits composants d'affichage ──────────────────────────────────────────
function Pill({ kind, children }: { kind: 'ok' | 'warn' | 'bad' | 'gray' | 'blue'; children: ReactNode }) {
  return <span className={`adm-pill ${kind}`}>{children}</span>;
}
const Dash = () => <span className="adm-dash">—</span>;
const signalKind = (s: string) =>
  s === 'À sécuriser' || s === 'Souhait de retrait' ? 'bad' : s === 'Doublon possible' ? 'blue' : s === 'Coût à confirmer' ? 'warn' : 'gray';

type Column<T> = { label: string; cls?: string; render: (row: T, index: number) => ReactNode };
function Grid<T>({ columns, rows, rowKey, empty = 'Aucune donnée à afficher.' }: { columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string; empty?: string }) {
  if (!rows.length) return <div className="adm-table-wrap"><p className="adm-empty">{empty}</p></div>;
  return (
    <div className="adm-table-wrap">
      <table>
        <thead><tr>{columns.map((c) => <th key={c.label}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={rowKey(row)}>{columns.map((c) => <td key={c.label} className={c.cls}>{c.render(row, i)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Kpi = ({ label, value, sub }: { label: string; value: string; sub: string }) => (
  <div className="adm-kpi">
    <div className="adm-kpi-label">{label}</div>
    <div className="adm-kpi-value">{value}</div>
    <div className="adm-kpi-sub">{sub}</div>
  </div>
);

// ── Page ───────────────────────────────────────────────────────────────────
export default function Admin() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<TabId>('synthese');
  const [department, setDepartment] = useState('');
  const [country, setCountry] = useState('');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [confirm, setConfirm] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const authHeaders = (s: Session) => ({ 'x-admin-username': s.username, 'x-admin-password': s.password });

  const load = useCallback(async (s: Session) => {
    setError('');
    const r = await fetch('/api/admin', { headers: authHeaders(s), cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (r.status === 401) {
        sessionStorage.removeItem('ilead-admin-session');
        router.replace('/admin/login');
      }
      setError(j.error || 'Accès refusé.');
      return;
    }
    setSession(s);
    setEntries(j as Entry[]);
    setLoaded(true);
  }, [router]);

  useEffect(() => {
    const raw = sessionStorage.getItem('ilead-admin-session');
    if (!raw) { router.replace('/admin/login'); return; }
    try { void load(JSON.parse(raw)); } catch { sessionStorage.removeItem('ilead-admin-session'); router.replace('/admin/login'); }
  }, [load, router]);

  useEffect(() => { setLimit(PAGE); }, [tab, department, country, search]);

  const filtered = useMemo(() => filterEntries(entries, department, country), [entries, department, country]);
  const a = useMemo(() => analyze(filtered), [filtered]);
  const departmentOptions = useMemo(() => Array.from(new Set(entries.map((e) => e.department))).sort((x, y) => x.localeCompare(y, 'fr')), [entries]);
  const countryOptions = useMemo(() => Array.from(new Set(entries.map((e) => e.countryOffice))).sort((x, y) => x.localeCompare(y, 'fr')), [entries]);

  const q = normalize(search);
  const tools = useMemo(() => (q ? a.tools.filter((t) => normalize(`${t.name} ${t.category}`).includes(q)) : a.tools), [a.tools, q]);
  const lines = useMemo(() => (q ? a.lines.filter((l) => normalize(`${l.toolName} ${l.respondent} ${l.department} ${l.country}`).includes(q)) : a.lines), [a.lines, q]);
  const submissions = useMemo(() => (q ? filtered.filter((e) => normalize(`${e.respondentName} ${e.department} ${e.countryOffice} ${e.position}`).includes(q)) : filtered), [filtered, q]);

  function logout() { sessionStorage.removeItem('ilead-admin-session'); router.replace('/admin/login'); }

  async function exportExcel() {
    if (!session) return;
    setExporting(true); setToast(null);
    try {
      const params = new URLSearchParams();
      if (department) params.set('department', department);
      if (country) params.set('country', country);
      const r = await fetch(`/api/admin/export?${params}`, { headers: authHeaders(session), cache: 'no-store' });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || 'Export impossible.');
      }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Inventaire_iLead_Global_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link); link.click(); link.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setToast({ kind: 'err', text: e instanceof Error ? e.message : 'Export impossible.' });
    } finally {
      setExporting(false);
    }
  }

  async function runDelete() {
    if (!session || !confirm) return;
    setDeleting(true);
    try {
      const r = await fetch('/api/admin', {
        method: 'DELETE',
        headers: { ...authHeaders(session), 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: confirm.entryId, toolIndex: confirm.toolIndex, toolName: confirm.toolName }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Suppression impossible.');
      setToast({ kind: 'ok', text: confirm.toolIndex === undefined ? 'Déclaration supprimée.' : j.deletedSubmission ? 'Outil supprimé (c’était le dernier : la déclaration vide a été supprimée).' : 'Outil supprimé.' });
      setConfirm(null);
      await load(session);
    } catch (e) {
      setToast({ kind: 'err', text: e instanceof Error ? e.message : 'Suppression impossible.' });
      setConfirm(null);
    } finally {
      setDeleting(false);
    }
  }

  const askDeleteTool = (l: Line) => setConfirm({
    entryId: l.entryId, toolIndex: l.index, toolName: l.v[0],
    title: 'Supprimer cet outil ?',
    detail: `${l.toolName} — ${l.respondent} · ${l.department} · ${l.country}`,
  });
  const askDeleteSubmission = (e: Entry) => setConfirm({
    entryId: e.id,
    title: 'Supprimer toute la déclaration ?',
    detail: `${e.respondentName} · ${e.department} · ${e.countryOffice} — ${e.tools.length} outil(s)`,
  });

  // ── Contenu des onglets ──────────────────────────────────────────────────
  const k = a.kpis;
  const chartTip = { contentStyle: { background: '#121d2d', border: '1px solid #29384d', borderRadius: 8, color: '#edf3fb' }, cursor: { fill: '#ffffff10' } };
  const axis = { stroke: '#29384d', tick: { fill: '#9aa9bd', fontSize: 12 } };

  const synthese = (
    <>
      <div className="adm-section">Chiffres clés</div>
      <div className="adm-kpis">
        <Kpi label="Déclarations reçues" value={fmtInt(k.forms)} sub="formulaires envoyés" />
        <Kpi label="Pays répondants" value={fmtInt(k.countries)} sub="pays ou bureaux" />
        <Kpi label="Outils distincts" value={fmtInt(k.tools)} sub="dans toute l’entreprise" />
        <Kpi label="Lignes d’outils" value={fmtInt(k.lines)} sub="lignes d’outils déclarées" />
        <Kpi label="Outils payants" value={fmtInt(k.paidTools)} sub="outils distincts payants" />
        <Kpi label="Coût mensuel déclaré" value={fmtUsd(k.monthly)} sub="USD par mois, tel que déclaré" />
        <Kpi label="Coût annuel estimé" value={fmtUsd(k.yearly)} sub="USD par an (mensuel × 12)" />
        <Kpi label="Paiements uniques" value={fmtUsd(k.once)} sub="USD déclarés, une seule fois" />
        <Kpi label="Coûts à confirmer" value={fmtInt(k.costMissing)} sub="lignes payantes sans coût exploitable" />
        <Kpi label="Outils indispensables" value={fmtInt(k.essentialTools)} sub="leur arrêt bloque le travail" />
        <Kpi label="Outils à sécuriser" value={fmtInt(k.secureTools)} sub="confidentiels, hors compte professionnel" />
        <Kpi label="Souhaits de retrait" value={fmtInt(k.removeLines)} sub="lignes que les équipes ne veulent pas garder" />
      </div>

      <div className="adm-section">Les questions clés</div>
      <Grid
        rows={a.questions}
        rowKey={(x) => x.q}
        columns={[
          { label: 'Question', render: (x) => x.q },
          { label: 'Réponse', cls: 'adm-answer', render: (x) => x.a },
          { label: 'Où voir le détail', render: (x) => <button className="adm-link" onClick={() => setTab(x.tab)}>{x.where}</button> },
        ]}
      />

      <div className="adm-two">
        <div>
          <div className="adm-section">Top 10 · outils les plus utilisés</div>
          <Grid<ToolStat>
            rows={a.topUsed}
            rowKey={(t) => t.key}
            columns={[
              { label: '#', cls: 'n', render: (_, i) => i + 1 },
              { label: 'Outil', cls: 'b', render: (t) => t.name },
              { label: 'Équipes', cls: 'num', render: (t) => t.teams },
              { label: 'Payant ?', cls: 'c', render: (t) => (t.paid === 'Oui' ? <Pill kind="warn">Oui</Pill> : t.paid === 'Non' ? <Pill kind="ok">Non</Pill> : <Dash />) },
            ]}
          />
        </div>
        <div>
          <div className="adm-section">Top 10 · outils les plus coûteux (par mois)</div>
          <Grid<ToolStat>
            rows={a.topCost}
            rowKey={(t) => t.key}
            empty="Aucun coût déclaré."
            columns={[
              { label: '#', cls: 'n', render: (_, i) => i + 1 },
              { label: 'Outil', cls: 'b', render: (t) => t.name },
              { label: 'USD / mois', cls: 'num', render: (t) => fmtUsd(t.monthly) },
            ]}
          />
        </div>
      </div>

      <div className="adm-section">Graphiques par département</div>
      <div className="adm-two">
        <div className="adm-chart">
          <p className="adm-chart-title">Outils déclarés (lignes)</p>
          {a.departments.length ? (
            <ResponsiveContainer width="100%" height="88%">
              <BarChart data={a.departments}>
                <CartesianGrid stroke="#29384d" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" {...axis} />
                <YAxis allowDecimals={false} {...axis} />
                <Tooltip {...chartTip} />
                <Bar dataKey="lines" name="Outils déclarés" fill="#3978e8" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="adm-empty">Aucune donnée à afficher.</p>}
        </div>
        <div className="adm-chart">
          <p className="adm-chart-title">Coût mensuel déclaré (USD)</p>
          {a.departments.length ? (
            <ResponsiveContainer width="100%" height="88%">
              <BarChart data={a.departments}>
                <CartesianGrid stroke="#29384d" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" {...axis} />
                <YAxis {...axis} />
                <Tooltip {...chartTip} />
                <Bar dataKey="monthly" name="USD / mois" fill="#79aaff" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="adm-empty">Aucune donnée à afficher.</p>}
        </div>
      </div>
    </>
  );

  const outils = (
    <Grid<ToolStat>
      rows={tools}
      rowKey={(t) => t.key}
      columns={[
        { label: 'N°', cls: 'n', render: (_, i) => i + 1 },
        { label: 'Outil', cls: 'b', render: (t) => t.name },
        { label: 'Catégorie', cls: 'wrap', render: (t) => t.category },
        { label: 'Déclarations', cls: 'num', render: (t) => t.lines },
        { label: 'Équipes', cls: 'num', render: (t) => t.teams },
        { label: 'Départements', cls: 'wrap', render: (t) => t.departments.join(', ') },
        { label: 'Pays', cls: 'num', render: (t) => t.countries.length },
        { label: 'Payant ?', cls: 'c', render: (t) => (t.paid === 'Oui' ? <Pill kind="warn">Oui</Pill> : t.paid === 'Non' ? <Pill kind="ok">Non</Pill> : <Dash />) },
        { label: 'Coût mensuel (USD)', cls: 'num', render: (t) => fmtUsd(t.monthly) },
        { label: 'Indispensable ?', cls: 'c', render: (t) => (t.essential ? <Pill kind="ok">Oui</Pill> : <Dash />) },
        { label: 'Données sensibles ?', cls: 'c', render: (t) => (t.sensitive ? <Pill kind="warn">Oui</Pill> : <Dash />) },
        { label: 'Veulent le retirer', cls: 'num', render: (t) => t.remove },
        { label: 'À discuter', cls: 'num', render: (t) => t.discuss },
        { label: 'Signaux d’analyse', cls: 'wrap', render: (t) => (t.signals.length ? <div className="adm-pills">{t.signals.map((s) => <Pill key={s} kind={signalKind(s)}>{s}</Pill>)}</div> : <Dash />) },
      ]}
    />
  );

  const groupGrid = (rows: typeof a.departments, nameLabel: string, othersLabel: string) => (
    <Grid
      rows={rows}
      rowKey={(g) => g.name}
      columns={[
        { label: 'N°', cls: 'n', render: (_, i) => i + 1 },
        { label: nameLabel, cls: 'b', render: (g) => g.name },
        { label: othersLabel, cls: 'num', render: (g) => g.others },
        { label: 'Déclarations', cls: 'num', render: (g) => g.lines },
        { label: 'Outils distincts', cls: 'num', render: (g) => g.tools },
        { label: 'Déclarations payantes', cls: 'num', render: (g) => g.paidLines },
        { label: 'Coût mensuel déclaré (USD)', cls: 'num', render: (g) => fmtUsd(g.monthly) },
        { label: 'Coûts à confirmer (lignes)', cls: 'c', render: (g) => (g.costMissing ? <Pill kind="warn">{g.costMissing}</Pill> : <Dash />) },
        { label: 'Outils indispensables (lignes)', cls: 'num', render: (g) => g.essentialLines },
        { label: 'Données sensibles (lignes)', cls: 'c', render: (g) => (g.sensitiveLines ? <Pill kind="warn">{g.sensitiveLines}</Pill> : <Dash />) },
      ]}
    />
  );

  const categories = (
    <Grid
      rows={a.categories}
      rowKey={(c) => c.name}
      columns={[
        { label: 'N°', cls: 'n', render: (_, i) => i + 1 },
        { label: 'Catégorie (à quoi sert l’outil)', cls: 'b', render: (c) => c.name },
        { label: 'Déclarations', cls: 'num', render: (c) => c.lines },
        { label: 'Outils distincts', cls: 'num', render: (c) => c.tools },
        { label: 'Coût mensuel déclaré (USD)', cls: 'num', render: (c) => fmtUsd(c.monthly) },
        { label: 'Signal', render: (c) => (c.signal === '—' ? <Dash /> : <Pill kind="blue">{c.signal}</Pill>) },
      ]}
    />
  );

  const donnees = (
    <>
      <Grid<Line>
        rows={lines.slice(0, limit)}
        rowKey={(l) => l.key}
        columns={[
          { label: 'Pays / bureau', render: (l) => l.country },
          { label: 'Département', render: (l) => l.department },
          { label: 'Responsable', render: (l) => l.respondent },
          { label: 'Date', cls: 'c', render: (l) => fmtDate(l.date) },
          { label: 'Outil', cls: 'b', render: (l) => l.toolName },
          { label: 'À quoi sert-il ?', cls: 'wrap', render: (l) => l.v[1] || <Dash /> },
          { label: 'Encore utilisé ?', cls: 'c', render: (l) => l.v[3] || <Dash /> },
          { label: 'Fréquence', render: (l) => l.v[4] || <Dash /> },
          { label: 'Payant ?', cls: 'c', render: (l) => (l.paid === 'Oui' ? <Pill kind="warn">Oui</Pill> : l.paid === 'Non' ? <Pill kind="ok">Non</Pill> : <Dash />) },
          { label: 'Type de paiement', render: (l) => l.v[8] || <Dash /> },
          { label: 'Coût (USD)', cls: 'num', render: (l) => (l.v[9] ? l.v[9] : <Dash />) },
          { label: 'Coût / mois (USD)', cls: 'num', render: (l) => fmtUsd(l.monthly) },
          { label: 'Confidentiel ?', cls: 'c', render: (l) => l.v[11] || <Dash /> },
          { label: 'Si l’outil s’arrêtait', render: (l) => l.v[12] || <Dash /> },
          { label: 'À conserver ?', cls: 'c', render: (l) => l.v[13] || <Dash /> },
          { label: 'Remarque', cls: 'wrap muted', render: (l) => l.v[14] || <Dash /> },
          { label: 'Action', cls: 'c', render: (l) => <button className="adm-del" onClick={() => askDeleteTool(l)}>🗑 Supprimer</button> },
        ]}
      />
      {lines.length > limit && (
        <div className="adm-more"><button className="adm-btn" onClick={() => setLimit((n) => n + PAGE)}>Afficher plus ({lines.length - limit} restantes)</button></div>
      )}
    </>
  );

  const declarations = (
    <>
      <Grid<Entry>
        rows={submissions.slice(0, limit)}
        rowKey={(e) => e.id}
        columns={[
          { label: 'Date', cls: 'c', render: (e) => fmtDate(e.completedAt) },
          { label: 'Département', cls: 'b', render: (e) => e.department },
          { label: 'Pays / bureau', render: (e) => e.countryOffice },
          { label: 'Responsable', render: (e) => e.respondentName },
          { label: 'Fonction', render: (e) => e.position },
          { label: 'Outils', cls: 'num', render: (e) => e.tools.length },
          { label: 'Envoyée le', cls: 'c', render: (e) => fmtDate(e.createdAt) },
          { label: 'Action', cls: 'c', render: (e) => <button className="adm-del" onClick={() => askDeleteSubmission(e)}>🗑 Supprimer</button> },
        ]}
      />
      {submissions.length > limit && (
        <div className="adm-more"><button className="adm-btn" onClick={() => setLimit((n) => n + PAGE)}>Afficher plus ({submissions.length - limit} restantes)</button></div>
      )}
    </>
  );

  const counts: Partial<Record<TabId, number>> = {
    outils: a.tools.length, departements: a.departments.length, pays: a.countries.length,
    categories: a.categories.length, donnees: a.lines.length, declarations: filtered.length,
  };
  const searchable = tab === 'outils' || tab === 'donnees' || tab === 'declarations';

  return (
    <div className="adm-root">
      <header className="topbar">
        <a className="brand" href="/"><img src="/ilead-logo.png" alt="iLead Global" /></a>
        <nav><span className="nav-current">Back-office</span></nav>
        <span className="top-pill">ESPACE ADMINISTRATEUR</span>
      </header>

      <div className="adm-shell">
        <div className="breadcrumb"><a href="/">Accueil</a>　/　Espace administrateur　/　Tableau de bord</div>
        <div className="page-heading">
          <div>
            <div className="eyebrow">IT DEPARTMENT · ILEAD GLOBAL</div>
            <h1>Analyse de l’inventaire des outils</h1>
            <p>Vue consolidée des déclarations de tous les départements.</p>
          </div>
          <div className="adm-heading-actions">
            <button className="adm-btn" onClick={() => session && load(session)} disabled={!session}>↻ Actualiser</button>
            <button className="adm-btn primary" onClick={exportExcel} disabled={!loaded || exporting}>{exporting ? 'Génération…' : '↓ Exporter Excel'}</button>
            <button className="adm-btn" onClick={logout}>Déconnexion</button>
          </div>
        </div>

        {!loaded ? (
          <div className="adm-loading">
            <p>Chargement sécurisé du back-office…</p>
            {error && <div className="adm-toast err">{error}</div>}
          </div>
        ) : (
          <>
            {toast && <div className={`adm-toast ${toast.kind}`} role="status">{toast.text}</div>}

            <div className="adm-toolbar">
              <label>Département
                <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                  <option value="">Tous les départements</option>
                  {departmentOptions.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label>Pays / bureau
                <select value={country} onChange={(e) => setCountry(e.target.value)}>
                  <option value="">Tous les pays</option>
                  {countryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              {searchable && (
                <label>Recherche
                  <input type="search" placeholder="Outil, responsable, pays…" value={search} onChange={(e) => setSearch(e.target.value)} />
                </label>
              )}
              <span className="adm-spacer" />
            </div>

            <div className="adm-tabs" role="tablist">
              {TABS.map((t) => (
                <button key={t.id} role="tab" aria-selected={tab === t.id} className={`adm-tab${tab === t.id ? ' active' : ''}`} onClick={() => setTab(t.id)}>
                  {t.label}{counts[t.id] !== undefined && <small>{counts[t.id]}</small>}
                </button>
              ))}
            </div>

            {tab === 'synthese' && synthese}
            {tab === 'outils' && outils}
            {tab === 'departements' && groupGrid(a.departments, 'Département', 'Pays répondants')}
            {tab === 'pays' && groupGrid(a.countries, 'Pays / bureau', 'Départements répondants')}
            {tab === 'categories' && categories}
            {tab === 'donnees' && (<><p className="adm-hint">Une ligne par outil déclaré. Le bouton « Supprimer » retire uniquement cet outil de la déclaration.</p>{donnees}</>)}
            {tab === 'declarations' && (<><p className="adm-hint">Une ligne par formulaire envoyé. « Supprimer » retire la déclaration complète avec tous ses outils.</p>{declarations}</>)}
          </>
        )}
      </div>

      {confirm && (
        <div className="adm-modal-back" role="dialog" aria-modal="true" onClick={() => !deleting && setConfirm(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{confirm.title}</h3>
            <p>Cette action est définitive : les données supprimées ne pourront pas être récupérées.</p>
            <div className="detail">{confirm.detail}</div>
            <div className="adm-modal-actions">
              <button className="adm-btn" onClick={() => setConfirm(null)} disabled={deleting}>Annuler</button>
              <button className="adm-btn danger" onClick={runDelete} disabled={deleting}>{deleting ? 'Suppression…' : 'Supprimer définitivement'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
