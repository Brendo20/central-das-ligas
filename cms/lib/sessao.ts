import { getPayload } from 'payload';
import { cookies, headers } from 'next/headers';
import config from '@payload-config';

export interface UsuarioSessao {
  id: number;
  nome?: string | null;
  email?: string | null;
  papel?: string | null;
}

export const obterPayload = () => getPayload({ config });

export const NOME_DO_COOKIE = 'payload-token';

/**
 * Sessão do portal do atleta. Lê o cookie `payload-token` explicitamente,
 * porque server actions não repassam o cookie para a API local do Payload.
 */
export const sessaoAtual = async (): Promise<{
  payload: Awaited<ReturnType<typeof obterPayload>>;
  usuario: UsuarioSessao | null;
}> => {
  const payload = await obterPayload();

  const jar = await cookies();
  const token = jar.get(NOME_DO_COOKIE)?.value;

  const cabecalhos = token
    ? new Headers({ cookie: `${NOME_DO_COOKIE}=${token}`, authorization: `JWT ${token}` })
    : (await headers());

  const { user } = await payload.auth({ headers: cabecalhos });
  return { payload, usuario: (user as UsuarioSessao | null) ?? null };
};