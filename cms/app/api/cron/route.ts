import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { processarCaixaDeSaida } from '../../../lib/fila';
import { expurgarErrosAntigos } from '../../../lib/observabilidade';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const confere = (recebido: string | null, esperado: string): boolean => {
  if (!esperado || !recebido) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
};

/**
 * Cron da fila de e-mail e da manutenção.
 *
 * Vercel Cron chama com GET + `Authorization: Bearer $CRON_SECRET`.
 * Em host próprio, use POST com `x-fila-secret` (npm run fila não precisa disto).
 */
const executar = async (request: Request) => {
  const esperado = process.env.CRON_SECRET ?? process.env.FILA_SECRET ?? '';
  if (!esperado) {
    return NextResponse.json({ erro: 'CRON_SECRET/FILA_SECRET não configurado.' }, { status: 503 });
  }

  const bearer = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const cabecalho = request.headers.get('x-fila-secret');
  if (!confere(bearer, esperado) && !confere(cabecalho, esperado)) {
    return NextResponse.json({ erro: 'Não autorizado.' }, { status: 401 });
  }

  const payload = await getPayload({ config });
  const fila = await processarCaixaDeSaida(payload, { limite: 50 });
  const erros = await expurgarErrosAntigos(payload);

  return NextResponse.json({ ...fila, errosRemovidos: erros.removidos });
};

export const GET = executar;
export const POST = executar;