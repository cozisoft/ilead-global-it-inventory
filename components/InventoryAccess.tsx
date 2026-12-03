'use client';
import './inventory.css';
import { useEffect, useState } from 'react';
import InventoryForm from '@/components/InventoryForm';
import { isCountry, isDepartment } from '@/lib/lists';

type Profile = { name: string; department: string; position: string; country: string };
type Size = 'sm' | 'md' | 'lg' | 'xl';

const SIZES: { id: Size; label: string; px: number; title: string }[] = [
  { id: 'sm', label: 'A', px: 13, title: 'Texte petit' },
  { id: 'md', label: 'A', px: 16, title: 'Texte normal' },
  { id: 'lg', label: 'A', px: 19, title: 'Texte grand' },
  { id: 'xl', label: 'A', px: 22, title: 'Texte très grand' },
];
const SIZE_KEY = 'ilead-inventory-font-size';

export default function InventoryAccess() {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [size, setSize] = useState<Size>('md');

  useEffect(() => {
    const raw = sessionStorage.getItem('ilead-collaborator');
    if (!raw) { window.location.replace('/login'); return; }
    try {
      const p = JSON.parse(raw);
      // Le département et le pays doivent provenir des listes déroulantes de l'identification
      if (!p?.name || !p?.position || !isDepartment(p?.department) || !isCountry(p?.country)) { window.location.replace('/login'); return; }
      setProfile({ name: p.name, department: p.department, position: p.position, country: p.country });
      setReady(true);
    } catch {
      window.location.replace('/login');
    }
    try {
      const saved = localStorage.getItem(SIZE_KEY);
      if (saved === 'sm' || saved === 'md' || saved === 'lg' || saved === 'xl') setSize(saved);
    } catch { /* stockage indisponible : on garde la taille par défaut */ }
  }, []);

  function chooseSize(s: Size) {
    setSize(s);
    try { localStorage.setItem(SIZE_KEY, s); } catch { /* ignoré */ }
  }

  if (!ready || !profile) return <main className="auth-page"><p>Préparation de votre espace…</p></main>;

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="/"><img src="/ilead-logo.png" alt="iLead Global" /></a>
        <nav><span className="nav-current">Mon inventaire</span></nav>
        <span className="top-pill">INVENTAIRE IT</span>
      </header>
      <div className="content inventory-content" data-size={size}>
        <div className="breadcrumb"><a href="/">Accueil</a>　/　Inventaire IT</div>
        <div className="page-heading">
          <div>
            <div className="eyebrow">IT DEPARTMENT · ILEAD GLOBAL</div>
            <h1>Inventaire des outils informatiques</h1>
            <p>Bonjour {profile.name}, renseignez les applications, logiciels, plateformes et services utilisés dans votre département.</p>
          </div>
          <div className="heading-tools">
            <span className="status"><i /> Brouillon</span>
            <div className="font-size-ctl" role="group" aria-label="Taille du texte">
              <span>Taille du texte</span>
              {SIZES.map(s => (
                <button key={s.id} type="button" title={s.title} aria-label={s.title} aria-pressed={size === s.id}
                  className={size === s.id ? 'active' : ''} style={{ fontSize: s.px }} onClick={() => chooseSize(s.id)}>{s.label}</button>
              ))}
            </div>
          </div>
        </div>
        <InventoryForm initialProfile={profile} />
      </div>
    </main>
  );
}
