import { NextRequest, NextResponse } from 'next/server';
import { evaluateEmailWithDecisionsApi } from '@/lib/gemini-decisions';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body.email !== 'string' || !body.email.includes('@')) {
      return NextResponse.json(
        { error: 'กรุณาใส่อีเมลให้ถูกต้องก่อนตรวจ' },
        { status: 400 }
      );
    }

    const evaluation = await evaluateEmailWithDecisionsApi({
      email: body.email.slice(0, 200),
      service: typeof body.service === 'string' ? body.service.slice(0, 100) : 'Custom',
      pattern: typeof body.pattern === 'string' ? body.pattern.slice(0, 50) : 'random',
      status: typeof body.status === 'string' ? body.status.slice(0, 30) : 'pending',
      proxyUsed: typeof body.proxyUsed === 'string' ? body.proxyUsed.slice(0, 120) : 'Direct',
      note: typeof body.note === 'string' ? body.note.slice(0, 300) : undefined,
    });

    return NextResponse.json({ ok: true, evaluation });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'ไม่สามารถตรวจอีเมลได้ในขณะนี้';

    if (message === 'GEMINI_API_KEY_MISSING') {
      return NextResponse.json(
        {
          error: 'ระบบตรวจชื่ออีเมลยังไม่พร้อมใช้งานในขณะนี้ กรุณาลองใหม่ภายหลัง',
          code: 'SERVICE_UNAVAILABLE',
        },
        { status: 503 }
      );
    }

    if (message.startsWith('DECISION_BLOCKED_OR_EMPTY')) {
      return NextResponse.json(
        {
          error: 'ไม่สามารถตรวจชื่ออีเมลนี้ได้ กรุณาลองเปลี่ยนชื่ออื่น',
          code: 'VALIDATION_BLOCKED',
        },
        { status: 400 }
      );
    }

    const statusCode =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : 502;

    return NextResponse.json(
      {
        error: 'เกิดข้อผิดพลาดระหว่างตรวจชื่ออีเมล กรุณาลองใหม่อีกครั้ง',
        code: 'EVALUATION_ERROR',
      },
      { status: statusCode >= 400 && statusCode < 600 ? statusCode : 502 }
    );
  }
}
