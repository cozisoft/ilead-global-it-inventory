import { NextResponse } from 'next/server';
import { classify, turnstileSecret } from '@/lib/turnstile';

export const dynamic = 'force-dynamic';

// Clé publique du widget + diagnostic de configuration.
//   /api/captcha-config          -> clé publique et état des variables d'environnement
//   /api/captcha-config?check=1  -> teste en plus la clé secrète auprès de Cloudflare
export async function GET(req: Request) {
  // La variable NEXT_PUBLIC_… est celle documentée dans le README : elle est prioritaire.
  // Lecture dynamique (process.env[nom]) : Next.js ne la fige donc PAS à la compilation, la clé
  // publique vient du même environnement d'exécution que la clé secrète.
  const read = (name: string) => (process.env[name] ?? '').trim();
  const candidates = [
    { name: 'NEXT_PUBLIC_TURNSTILE_SITE_KEY', value: read('NEXT_PUBLIC_TURNSTILE_SITE_KEY') },
    { name: 'TURNSTILE_SITE_KEY', value: read('TURNSTILE_SITE_KEY') },
  ].filter((c) => c.value);
  const chosen = candidates[0] ?? null;
  const rawSecret = process.env.TURNSTILE_SECRET_KEY ?? '';

  const body: Record<string, unknown> = {
    siteKey: chosen?.value ?? null,
    siteKeySource: chosen?.name ?? null,
    // Deux clés publiques différentes définies en même temps = source classique d'erreurs
    siteKeyConflict: candidates.length > 1 && candidates[0].value !== candidates[1].value,
    secret: { set: rawSecret.trim().length > 0, hasWhitespace: rawSecret !== rawSecret.trim() },
    vercelEnv: process.env.VERCEL_ENV || 'local',
  };

  if (new URL(req.url).searchParams.get('check') === '1') {
    // Avec un faux jeton : une clé secrète valide répond « invalid-input-response »,
    // une clé secrète fausse répond « invalid-input-secret ».
    let secretCheck: 'valid' | 'invalid' | 'missing' | 'unknown' = 'unknown';
    const secret = turnstileSecret();
    if (!secret) secretCheck = 'missing';
    else {
      try {
        const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          body: new URLSearchParams({ secret, response: 'diagnostic' }),
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        });
        const j = (await r.json()) as { 'error-codes'?: string[] };
        const status = classify(Array.isArray(j['error-codes']) ? j['error-codes'] : []);
        secretCheck = status === 'config' ? 'invalid' : status === 'expired' ? 'valid' : 'unknown';
      } catch {
        secretCheck = 'unknown';
      }
    }
    body.secretCheck = secretCheck;
  }

  return NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } });
}
