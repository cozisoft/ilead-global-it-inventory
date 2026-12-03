import { NextResponse } from 'next/server';

async function verifyTurnstile(token?: string) {
  if (!process.env.TURNSTILE_SECRET_KEY) return process.env.NODE_ENV !== 'production';
  if (!token) return false;
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: token });
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, cache: 'no-store' });
    const j = await r.json();
    return j.success === true;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const { token } = await req.json();
    const ok = await verifyTurnstile(typeof token === 'string' ? token : undefined);
    if (!ok) return NextResponse.json({ error: 'Vérification anti-robot échouée. Veuillez réessayer.' }, { status: 403 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
}