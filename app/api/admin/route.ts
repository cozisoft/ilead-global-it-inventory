import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { checkCredentials, isAdminRequest } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

// Connexion : vérifie les identifiants
export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!checkCredentials(body.username, body.password)) {
      return NextResponse.json({ error: 'Identifiant ou mot de passe incorrect.' }, { status: 401 });
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Requête de connexion invalide.' }, { status: 400 });
  }
}

// Liste de toutes les déclarations
export async function GET(req: Request) {
  if (!isAdminRequest(req)) return NextResponse.json({ error: 'Accès refusé.' }, { status: 401 });
  try {
    const rows = await prisma.inventorySubmission.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(rows);
  } catch (e) {
    console.error('[api/admin] erreur base de données :', e);
    return NextResponse.json({ error: 'Base de données indisponible.' }, { status: 500 });
  }
}

const deleteSchema = z.object({
  id: z.string().min(1),
  // Sans toolIndex : suppression de toute la déclaration. Avec toolIndex : suppression d'un seul outil.
  toolIndex: z.number().int().min(0).optional(),
  // Nom de l'outil tel qu'affiché : sécurité pour ne pas supprimer une mauvaise ligne si les données ont changé.
  toolName: z.string().optional(),
});

// Suppression d'un outil (une ligne) ou d'une déclaration complète
export async function DELETE(req: Request) {
  if (!isAdminRequest(req)) return NextResponse.json({ error: 'Accès refusé.' }, { status: 401 });

  const parsed = deleteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Requête de suppression invalide.' }, { status: 400 });
  const { id, toolIndex, toolName } = parsed.data;

  try {
    // Suppression de toute la déclaration
    if (toolIndex === undefined) {
      const { count } = await prisma.inventorySubmission.deleteMany({ where: { id } });
      if (count === 0) return NextResponse.json({ error: 'Déclaration introuvable (déjà supprimée ?).' }, { status: 404 });
      return NextResponse.json({ ok: true, deletedSubmission: true });
    }

    // Suppression d'un seul outil
    const result = await prisma.$transaction(async (tx) => {
      const row = await tx.inventorySubmission.findUnique({ where: { id } });
      if (!row) return { status: 404 as const, error: 'Déclaration introuvable (déjà supprimée ?).' };

      const tools = Array.isArray(row.tools) ? (row.tools as unknown as string[][]) : [];
      const target = tools[toolIndex];
      if (!target) return { status: 404 as const, error: 'Outil introuvable (déjà supprimé ?). Actualisez la page.' };
      if (toolName !== undefined && (target[0] ?? '').trim() !== toolName.trim()) {
        return { status: 409 as const, error: 'Les données ont changé entre-temps. Actualisez la page puis réessayez.' };
      }

      const remaining = tools.filter((_, i) => i !== toolIndex);
      if (remaining.length === 0) {
        // Dernier outil de la déclaration : on supprime la déclaration vide
        await tx.inventorySubmission.delete({ where: { id } });
        return { status: 200 as const, deletedSubmission: true };
      }
      await tx.inventorySubmission.update({ where: { id }, data: { tools: remaining } });
      return { status: 200 as const, deletedSubmission: false };
    });

    if (result.status !== 200) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true, deletedSubmission: result.deletedSubmission });
  } catch (e) {
    console.error('[api/admin] erreur de suppression :', e);
    return NextResponse.json({ error: 'Suppression impossible : base de données indisponible.' }, { status: 500 });
  }
}
