import type { Payload } from 'payload';
import { provedorDeEmail } from './email';
import { CHAVES_DE_FLAG, flagAtiva } from './flags';

export const MAX_TENTATIVAS = 5;
const LOTE_PADRAO = 20;

export interface ResultadoDaFila {
  analisados: number;
  enviados: number;
  falhas: number;
  ignorados: number;
  erros: string[];
}

interface RegistroDaCaixa {
  id: number | string;
  para: string;
  assunto: string;
  html: string;
  modelo?: string | null;
  status?: string | null;
  tentativas?: number | null;
  proximaTentativa?: string | null;
  entrega?: number | string | { id: number | string } | null;
}

const idDe = (valor: unknown): number | string | null => {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'object') return (valor as { id: number | string }).id;
  return valor as number | string;
};

const esperaEmMinutos = (tentativas: number): number => Math.min(60, 2 ** tentativas);

/**
 * Processa a fila de e-mail fora do fluxo da requisição de origem.
 *
 * - Uma mensagem por execução, com tentativas limitadas e espera exponencial.
 * - Deduplicação já garantida na criação (chave única).
 * - Sem a flag de e-mail, nada é enviado de verdade.
 */
export const processarCaixaDeSaida = async (
  payload: Payload,
  opcoes: { limite?: number; agora?: Date } = {},
): Promise<ResultadoDaFila> => {
  const agora = opcoes.agora ?? new Date();
  const limite = opcoes.limite ?? LOTE_PADRAO;
  const resultado: ResultadoDaFila = { analisados: 0, enviados: 0, falhas: 0, ignorados: 0, erros: [] };

  const envioReal = await flagAtiva(payload, CHAVES_DE_FLAG.notificacoesEmail);
  const provedor = provedorDeEmail();

  if (!envioReal && provedor.nome !== 'registro-local') {
    resultado.ignorados = 0;
    resultado.erros.push('Flag "notificacoes-email" desligada: nenhum e-mail real foi enviado.');
    return resultado;
  }

  const pendentes = await payload.find({
    collection: 'caixa-de-saida-de-email',
    where: {
      and: [
        { status: { in: ['pendente', 'falhou'] } },
        { tentativas: { less_than: MAX_TENTATIVAS } },
      ],
    },
    sort: 'createdAt',
    limit: limite,
    depth: 0,
    overrideAccess: true,
  });

  for (const documento of pendentes.docs as RegistroDaCaixa[]) {
    if (documento.proximaTentativa && Date.parse(documento.proximaTentativa) > agora.getTime()) {
      resultado.ignorados += 1;
      continue;
    }

    resultado.analisados += 1;
    const tentativas = (documento.tentativas ?? 0) + 1;

    await payload.update({
      collection: 'caixa-de-saida-de-email',
      id: documento.id,
      overrideAccess: true,
      depth: 0,
      data: { status: 'enviando', tentativas },
    });

    try {
      const resposta = await provedor.enviar({
        para: documento.para,
        assunto: documento.assunto,
        html: documento.html,
      });

      await payload.update({
        collection: 'caixa-de-saida-de-email',
        id: documento.id,
        overrideAccess: true,
        depth: 0,
        data: {
          status: 'enviado',
          enviadoEm: new Date().toISOString(),
          erro: null,
          proximaTentativa: null,
          provedor: provedor.nome,
          referenciaDoProvedor: resposta.id ?? null,
        },
      });

      const entregaId = idDe(documento.entrega);
      if (entregaId !== null) {
        await payload.update({
          collection: 'entregas-de-notificacao',
          id: entregaId,
          overrideAccess: true,
          depth: 0,
          data: { status: 'enviada', tentativas, enviadaEm: new Date().toISOString(), erro: null },
        });
      }

      resultado.enviados += 1;
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : 'Falha desconhecida no provedor.';
      const proxima = new Date(agora.getTime() + esperaEmMinutos(tentativas) * 60_000);

      await payload.update({
        collection: 'caixa-de-saida-de-email',
        id: documento.id,
        overrideAccess: true,
        depth: 0,
        data: {
          status: tentativas >= MAX_TENTATIVAS ? 'falhou' : 'pendente',
          erro: mensagem,
          proximaTentativa: tentativas >= MAX_TENTATIVAS ? null : proxima.toISOString(),
        },
      });

      const entregaId = idDe(documento.entrega);
      if (entregaId !== null && tentativas >= MAX_TENTATIVAS) {
        await payload.update({
          collection: 'entregas-de-notificacao',
          id: entregaId,
          overrideAccess: true,
          depth: 0,
          data: { status: 'falhou', tentativas, erro: mensagem },
        });
      }

      resultado.falhas += 1;
      resultado.erros.push(`${documento.id}: ${mensagem}`);
    }
  }

  return resultado;
};