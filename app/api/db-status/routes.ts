import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Route de diagnostic TEMPORAIRE : à supprimer une fois la base fonctionnelle.
export async function GET() {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
  try {
    const submissions = await prisma.inventorySubmission.count();
    return NextResponse.json({ ok: true, hasDatabaseUrl, submissions });
  } catch (e) {
    const err = e as { name?: string; code?: string; message?: string };
    const lastLine = String(err.message || '').split('\n').map(l => l.trim()).filter(Boolean).pop() || '';
    const detail = lastLine
      .replace(/postgres(ql)?:\/\/\S+/gi, '[url masquée]')
      .replace(/[a-z0-9.-]+\.neon\.tech/gi, '[hôte masqué]')
      .slice(0, 300);
    return NextResponse.json({ ok: false, hasDatabaseUrl, name: err.name || 'Error', code: err.code || null, detail }, { status: 500 });
  }
}