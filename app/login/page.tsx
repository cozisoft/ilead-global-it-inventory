'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { useSiteKey } from '@/lib/useSiteKey';
import { COUNTRIES, DEPARTMENTS, OTHER_DEPARTMENT, isCountry, isDepartment, normalizeDepartment } from '@/lib/lists';
import './login.css';

export default function Login() {
  const { loading: keyLoading, siteKey: SITE_KEY } = useSiteKey();
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [otherDepartment, setOtherDepartment] = useState('');
  const [country, setCountry] = useState('');
  const [position, setPosition] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const tsRef = useRef<TurnstileInstance>(null);

  // Retour sur la page avec le bouton « Précédent » : le navigateur peut restaurer un ancien jeton
  // déjà consommé. On repart d'une vérification neuve pour éviter l'erreur « déjà utilisé ».
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) { setCaptcha(''); tsRef.current?.reset(); }
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  async function enter() {
    setError('');
    const profile = { name: name.trim(), department: normalizeDepartment(department === OTHER_DEPARTMENT ? otherDepartment : department), country: country.trim(), position: position.trim() };
    if (profile.name.length < 2 || profile.position.length < 2) {
      setError('Veuillez renseigner votre nom et votre fonction (2 caractères minimum chacun).');
      return;
    }
    if (!isDepartment(profile.department) || !isCountry(profile.country)) {
      setError('Veuillez choisir ou saisir votre département (2 caractères minimum) et sélectionner votre pays.');
      return;
    }
    if (SITE_KEY && !captcha) {
      setError('Veuillez valider la vérification anti-robot.');
      return;
    }
    setBusy(true);
    try {
      const r = await fetch('/api/verify-captcha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: captcha || undefined }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Vérification anti-robot échouée.');
      sessionStorage.setItem('ilead-collaborator', JSON.stringify(profile));
      window.location.href = '/inventory';
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de vérification.');
      setCaptcha('');
      tsRef.current?.reset();
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <a className="auth-back" href="/">← Retour à l’accueil</a>
      <section className="auth-card">
        <Image src="/ilead-logo.png" alt="iLead Global" width={160} height={85} />
        <div className="eyebrow">INVENTAIRE INFORMATIQUE · iLEAD GLOBAL</div>
        <h1>Avant toute chose, veuillez vous identifier.</h1>
        <p className="identification-intro">Renseignez vos informations personnelles et professionnelles afin d’associer votre déclaration à votre département. Elles ne pourront plus être modifiées sur le formulaire.</p>
        <label>Nom et prénom<input value={name} onChange={e => setName(e.target.value)} placeholder="Ex. : Marie Dupont" autoComplete="name" maxLength={120} /></label>
        <label>Département
          <select value={department} onChange={e => setDepartment(e.target.value)} className={department ? '' : 'placeholder'} required>
            <option value="">Sélectionnez votre département</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            <option value={OTHER_DEPARTMENT}>Autre (à préciser)</option>
          </select>
        </label>
        {department === OTHER_DEPARTMENT && (
          <label>Nom de votre département<input value={otherDepartment} onChange={e => setOtherDepartment(e.target.value)} placeholder="Saisissez le nom de votre département" maxLength={100} autoFocus /></label>
        )}
        <label>Pays
          <select value={country} onChange={e => setCountry(e.target.value)} className={country ? '' : 'placeholder'} autoComplete="country-name" required>
            <option value="">Sélectionnez votre pays</option>
            {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>Fonction / Poste<input value={position} onChange={e => setPosition(e.target.value)} placeholder="Votre fonction" maxLength={120} /></label>
        {SITE_KEY && (
          <div className="captcha-box">
            <Turnstile ref={tsRef} siteKey={SITE_KEY} options={{ theme: 'dark' }} onSuccess={(t) => { setCaptcha(t); setError(''); }} onExpire={() => setCaptcha('')} onError={(code) => { setCaptcha(''); setError(`Le widget Cloudflare a signalé une erreur (code ${code}). Rechargez la page ; si elle persiste, vérifiez les domaines autorisés du widget dans Cloudflare.`); }} />
          </div>
        )}
        {!keyLoading && !SITE_KEY && <div className="error" role="alert">Le CAPTCHA n’est pas configuré sur ce déploiement (clé publique Turnstile absente).</div>}
        {error && <div className="error" role="alert">{error}</div>}
        <button className="primary auth-submit" onClick={enter} disabled={busy || keyLoading || (!!SITE_KEY && !captcha)}>
          {busy ? 'Vérification…' : <>Commencer <span>→</span></>}
        </button>
        <small>Vos informations seront associées à la déclaration de votre département.</small>
      </section>
    </main>
  );
}