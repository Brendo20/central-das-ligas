/**
 * Limite de taxa para os fluxos sensíveis (login, cadastro, curtidas e
 * endpoints públicos caros).
 *
 * - Padrão: janela fixa em memória, suficiente para uma instância.
 * - Produção com várias instâncias: configure `UPSTASH_REDIS_REST_URL` e
 *   `UPSTASH_REDIS_REST_TOKEN` para contar de forma distribuída.
 * - Se o contador distribuído falhar, cai para a memória local em vez de
 *   bloquear todo mundo (fail-open controlado e registrado).
 */
import { limiteDeTaxa } from './ambiente';

export interface ResultadoDoLimite {
  permitido: boolean;
  restantes: number;
  reiniciaEmSegundos: number;
}

interface Balde {
  contagem: number;
  reiniciaEm: number;
}

const baldes = new Map<string, Balde>();

export const limparLimites = (): void => {
  baldes.clear();
};

const emMemoria = (chave: string, maximo: number, janelaSegundos: number, agora: number): ResultadoDoLimite => {
  const atual = baldes.get(chave);
  const janela = janelaSegundos * 1000;

  if (!atual || atual.reiniciaEm <= agora) {
    baldes.set(chave, { contagem: 1, reiniciaEm: agora + janela });
    return { permitido: true, restantes: maximo - 1, reiniciaEmSegundos: janelaSegundos };
  }

  atual.contagem += 1;
  const restantes = Math.max(0, maximo - atual.contagem);
  return {
    permitido: atual.contagem <= maximo,
    restantes,
    reiniciaEmSegundos: Math.max(0, Math.ceil((atual.reiniciaEm - agora) / 1000)),
  };
};

const upstash = (): { url: string; token: string } | null => {
  const url = (process.env.UPSTASH_REDIS_REST_URL ?? '').replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? '';
  return url && token ? { url, token } : null;
};

const emRedis = async (
  chave: string,
  maximo: number,
  janelaSegundos: number,
  agora: number,
): Promise<ResultadoDoLimite | null> => {
  const destino = upstash();
  if (!destino) return null;

  try {
    const resposta = await fetch(`${destino.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${destino.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', `limite:${chave}`],
        ['PEXPIRE', `limite:${chave}`, janelaSegundos * 1000, 'NX'],
      ]),
      cache: 'no-store',
    });

    if (!resposta.ok) return null;
    const corpo = (await resposta.json()) as Array<{ result?: number }>;
    const contagem = Number(corpo?.[0]?.result ?? 0);
    if (!Number.isFinite(contagem) || contagem <= 0) return null;

    return {
      permitido: contagem <= maximo,
      restantes: Math.max(0, maximo - contagem),
      reiniciaEmSegundos: Math.max(0, janelaSegundos - Math.floor((agora % (janelaSegundos * 1000)) / 1000)),
    };
  } catch {
    return null;
  }
};

export const consumirLimite = async (
  chave: string,
  opcoes: { maximo?: number; janelaSegundos?: number; agora?: number } = {},
): Promise<ResultadoDoLimite> => {
  const configuracao = limiteDeTaxa();
  const maximo = opcoes.maximo ?? configuracao.maximo;
  const janelaSegundos = opcoes.janelaSegundos ?? configuracao.janelaSegundos;
  const agora = opcoes.agora ?? Date.now();

  if (!configuracao.ativo) {
    return { permitido: true, restantes: maximo, reiniciaEmSegundos: janelaSegundos };
  }

  return (
    (await emRedis(chave, maximo, janelaSegundos, agora)) ??
    emMemoria(chave, maximo, janelaSegundos, agora)
  );
};

/** IP do cliente a partir dos cabeçalhos usuais de proxy. */
export const ipDoPedido = (cabecalhos: Headers): string => {
  const encaminhado = cabecalhos.get('x-forwarded-for') ?? '';
  const primeiro = encaminhado.split(',')[0]?.trim();
  return primeiro || cabecalhos.get('x-real-ip') || 'desconhecido';
};

export const chaveDoPedido = (cabecalhos: Headers, rota: string, identificador?: string): string => {
  const ip = ipDoPedido(cabecalhos);
  return identificador ? `${rota}:${ip}:${identificador.toLowerCase()}` : `${rota}:${ip}`;
};