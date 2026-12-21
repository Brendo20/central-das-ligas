import { NextResponse, type NextRequest } from 'next/server';
import { consumirLimite, ipDoPedido } from './lib/limite-de-taxa';

/**
 * Limite de taxa nas rotas de autenticação antes de chegarem ao Payload.
 * Protege contra força bruta e abuso de redefinição de senha.
 */
const ROTAS: Record<string, { maximo: number; janelaSegundos: number }> = {
  '/api/usuarios/login': { maximo: 10, janelaSegundos: 60 },
  '/api/usuarios/forgot-password': { maximo: 5, janelaSegundos: 300 },
  '/api/usuarios/reset-password': { maximo: 10, janelaSegundos: 300 },
};

export async function proxy(request: NextRequest) {
  const regra = ROTAS[request.nextUrl.pathname];
  if (!regra) return NextResponse.next();

  const limite = await consumirLimite(
    `auth:${request.nextUrl.pathname}:${ipDoPedido(request.headers)}`,
    regra,
  );

  if (!limite.permitido) {
    return NextResponse.json(
      {
        errors: [
          {
            message: 'Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.',
          },
        ],
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(limite.reiniciaEmSegundos),
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/usuarios/login', '/api/usuarios/forgot-password', '/api/usuarios/reset-password'],
};