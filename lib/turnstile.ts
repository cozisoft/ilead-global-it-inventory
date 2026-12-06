// Vérification Cloudflare Turnstile côté serveur (partagée par /api/verify-captcha et /api/submissions).
//
// Points importants (documentation Cloudflare) :
//  - un jeton est valable 300 secondes et ne peut servir qu'UNE seule fois
//    (réutilisé ou expiré => code « timeout-or-duplicate ») ;
//  - la clé secrète doit être celle du MÊME widget que la clé publique ;
//  - Cloudflare renvoie la vraie raison de l'échec dans « error-codes » : on la journalise
//    (Vercel > Logs) au lieu de la jeter.

export type TurnstileStatus = 'ok' | 'missing-token' | 'expired' | 'config' | 'rejected' | 'unreachable';
export type TurnstileResult = { ok: boolean; status: TurnstileStatus; codes: string[] };

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Clé secrète nettoyée (un espace ou un retour à la ligne collé avec la clé la rend invalide). */
export const turnstileSecret = () => (process.env.TURNSTILE_SECRET_KEY ?? '').trim();

export function classify(codes: string[]): TurnstileStatus {
  if (codes.some((c) => c === 'invalid-input-secret' || c === 'missing-input-secret')) return 'config';
  if (codes.some((c) => c === 'timeout-or-duplicate' || c === 'invalid-input-response')) return 'expired';
  if (codes.some((c) => c === 'missing-input-response')) return 'missing-token';
  if (codes.some((c) => c === 'internal-error')) return 'unreachable';
  return 'rejected';
}

export async function verifyTurnstile(token: string | undefined, ip?: string | null): Promise<TurnstileResult> {
  const secret = turnstileSecret();
  if (!secret) {
    // Sans clé secrète : accepté uniquement en développement local.
    if (process.env.NODE_ENV !== 'production') return { ok: true, status: 'ok', codes: [] };
    console.error('[turnstile] TURNSTILE_SECRET_KEY est absente de cet environnement.');
    return { ok: false, status: 'config', codes: ['missing-input-secret'] };
  }
  if (!token) return { ok: false, status: 'missing-token', codes: ['missing-input-response'] };

  const body = new URLSearchParams({ secret, response: token, idempotency_key: crypto.randomUUID() });
  if (ip) body.set('remoteip', ip);

  // Deux essais maximum : l'idempotency_key rend le second essai sans risque (pas de « doublon »).
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(SITEVERIFY, { method: 'POST', body, cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (r.status >= 500) continue;
      const j = (await r.json()) as { success?: boolean; 'error-codes'?: string[]; hostname?: string };
      if (j.success === true) return { ok: true, status: 'ok', codes: [] };
      const codes = Array.isArray(j['error-codes']) ? j['error-codes'] : [];
      console.error('[turnstile] vérification refusée :', codes.join(', ') || '(aucun code)', '| hostname :', j.hostname ?? '?');
      return { ok: false, status: classify(codes), codes };
    } catch (e) {
      console.error(`[turnstile] appel à siteverify impossible (essai ${attempt + 1}) :`, e);
    }
  }
  return { ok: false, status: 'unreachable', codes: ['internal-error'] };
}

export function turnstileMessage(r: TurnstileResult): string {
  // Le code Cloudflare (sans danger, ce n'est pas un secret) est ajouté pour faciliter le diagnostic.
  const code = r.codes.length ? ` [code Cloudflare : ${r.codes.join(', ')}]` : '';
  switch (r.status) {
    case 'expired':
      return `La vérification anti-robot a expiré ou a déjà été utilisée. Elle vient d’être relancée : attendez qu’elle se valide puis réessayez.${code}`;
    case 'config':
      return `Le CAPTCHA est mal configuré : la clé secrète est absente, invalide, ou ne correspond pas à la clé publique du widget. Prévenez l’administrateur.${code}`;
    case 'unreachable':
      return `Le service de vérification Cloudflare est injoignable pour le moment. Réessayez dans un instant.${code}`;
    case 'missing-token':
      return 'Veuillez valider la vérification anti-robot.';
    default:
      return `Vérification anti-robot refusée. Veuillez réessayer.${code}`;
  }
}

export const turnstileHttpStatus = (r: TurnstileResult) => (r.status === 'config' ? 500 : r.status === 'unreachable' ? 503 : 403);

/** Adresse IP du visiteur (transmise à Cloudflare pour renforcer la vérification). */
export function clientIp(req: Request): string | null {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd ? fwd.split(',')[0].trim() : req.headers.get('x-real-ip')) || null;
}
