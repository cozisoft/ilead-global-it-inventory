'use client';
import { useEffect, useState } from 'react';
import InventoryForm from '@/components/InventoryForm';

type Profile = { name: string; department: string; position: string; country: string };

export default function InventoryAccess() {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem('ilead-collaborator');
    if (!raw) { window.location.replace('/login'); return; }
    try {
      const p = JSON.parse(raw);
      if (!p?.name || !p?.department || !p?.position || !p?.country) { window.location.replace('/login'); return; }
      setProfile({ name: p.name, department: p.department, position: p.position, country: p.country });
      setReady(true);
    } catch {
      window.location.replace('/login');
    }
  }, []);

  if (!ready || !profile) return <main className="auth-page"><p>Préparation de votre espace…</p></main>;

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="/"><img src="/ilead-logo.png" alt="iLead Global" /></a>
        <nav><span className="nav-current">Mon inventaire</span></nav>
        <span className="top-pill">INVENTAIRE IT</span>
      </header>
      <div className="content inventory-content">
        <div className="breadcrumb"><a href="/">Accueil</a>　/　Inventaire IT</div>
        <div className="page-heading">
          <div>
            <div className="eyebrow">IT DEPARTMENT · ILEAD GLOBAL</div>
            <h1>Inventaire des outils informatiques</h1>
            <p>Bonjour {profile.name}, renseignez les applications, logiciels, plateformes et services utilisés dans votre département.</p>
          </div>
          <span className="status"><i /> Brouillon</span>
        </div>
        <InventoryForm initialProfile={profile} />
      </div>
    </main>
  );
}