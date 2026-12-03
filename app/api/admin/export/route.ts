import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAdminRequest } from '@/lib/adminAuth';
import { filterEntries, type Entry } from '@/lib/analysis';
import { buildWorkbook } from '@/lib/exportExcel';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Export Excel mis en forme (même présentation que la fiche de synthèse iLead Global).
// Filtres optionnels : ?department=...&country=...
export async function GET(req: Request) {
  if (!isAdminRequest(req)) return NextResponse.json({ error: 'Accès refusé.' }, { status: 401 });
  try {
    const url = new URL(req.url);
    const department = url.searchParams.get('department') ?? '';
    const country = url.searchParams.get('country') ?? '';

    const rows = await prisma.inventorySubmission.findMany({ orderBy: { createdAt: 'desc' } });
    const entries: Entry[] = rows.map((r) => ({
      id: r.id,
      department: r.department,
      countryOffice: r.countryOffice,
      respondentName: r.respondentName,
      position: r.position,
      completedAt: r.completedAt.toISOString(),
      createdAt: r.createdAt.toISOString(),
      tools: Array.isArray(r.tools) ? (r.tools as unknown as string[][]) : [],
    }));

    const filtered = filterEntries(entries, department, country);
    const buffer = await buildWorkbook(filtered, { department, country });

    const stamp = new Date().toISOString().slice(0, 10);
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="Inventaire_iLead_Global_${stamp}.xlsx"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    console.error('[api/admin/export] erreur :', e);
    return NextResponse.json({ error: 'Export impossible pour le moment.' }, { status: 500 });
  }
}
