import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  // Lecture au moment de la requête (et non au build) : on passe par une variable
  // pour que Next n'intègre pas les valeurs dans le code à la compilation.
  const names = ['TURNSTILE_SITE_KEY', 'NEXT_PUBLIC_TURNSTILE_SITE_KEY'];
  const siteKey = names.map(n => process.env[n]).find(v => v && v.trim())?.trim() || null;
  const secret = process.env['TURNSTILE_SECRET_KEY'] || '';
  return NextResponse.json(
    {
      siteKey,
      secret: { set: secret.length > 0, hasWhitespace: secret !== secret.trim() },
      vercelEnv: process.env['VERCEL_ENV'] || 'local',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
