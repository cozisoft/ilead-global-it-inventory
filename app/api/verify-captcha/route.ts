import { NextResponse } from 'next/server';
import { clientIp, turnstileHttpStatus, turnstileMessage, verifyTurnstile } from '@/lib/turnstile';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { token } = await req.json();
    const result = await verifyTurnstile(typeof token === 'string' ? token : undefined, clientIp(req));
    if (!result.ok) {
      return NextResponse.json(
        { error: turnstileMessage(result), code: result.status, codes: result.codes },
        { status: turnstileHttpStatus(result) },
      );
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
}
