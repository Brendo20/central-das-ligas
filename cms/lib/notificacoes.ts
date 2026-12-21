import { createHash } from 'node:crypto';
import type { Payload } from 'payload';
import type { DadosDoEmail, EventoEmail } from './email-templates';
import { montarEmail } from './email-templates';
import { provedorDeEmail } from './email';

export interface PedidoDeNotificacao {
  payload: Payload;
  /** Conta que recebe a notificação. */
  usuario: number | string;
  evento: EventoEmail;
  titulo: string;
  corpo: string;
  referencia?: { colecao: string; id: number | string };
  email?: { para?: string | null; dados?: DadosDoEmail };
  /** Sobrescreve a chave automática de deduplicação. */
  chaveDeDeduplicacao?: string;
}

export interface ResultadoDaNotificacao {
  notificacaoId?: number | string;
  entregaInternaId?: number | string;
  emailEnfileirado: boolean;
  deduplicado: boolean;
  erro?: string;
}

const hashDe = (...partes: Array<string | number | null | undefined>): string =>
  createHash('sha256').update(partes.filter(Boolean).join('|')).digest('hex');

/**
 * Ponto único de notificação do domínio.
 *
 * - Registra a notificação interna do usuário.
 * - Cria uma entrega por canal (interno e e-mail).
 * - Enfileira o e-mail com chave de deduplicação.
 *
 * Falha de notificação nunca derruba a operação de origem: o erro volta no
 * resultado para ser registrado pelo chamador.
 */
export const notificar = async (pedido: PedidoDeNotificacao): Promise<ResultadoDaNotificacao> => {
  const { payload } = pedido;
  const resultado: ResultadoDaNotificacao = { emailEnfileirado: false, deduplicado: false };

  try {
    const notificacao = await payload.create({
      collection: 'notificacoes',
      overrideAccess: true,
      depth: 0,
      data: {
        usuario: Number(pedido.usuario),
        evento: pedido.evento,
        titulo: pedido.titulo,
        corpo: pedido.corpo,
        referencia: pedido.referencia
          ? { colecao: pedido.referencia.colecao, id: String(pedido.referencia.id) }
          : undefined,
      },
    });
    resultado.notificacaoId = notificacao.id;

    const entregaInterna = await payload.create({
      collection: 'entregas-de-notificacao',
      overrideAccess: true,
      depth: 0,
      data: {
        notificacao: notificacao.id,
        canal: 'interno',
        status: 'enviada',
        tentativas: 1,
        enviadaEm: new Date().toISOString(),
        chaveDeIdempotencia: hashDe('interno', notificacao.id),
      },
    });
    resultado.entregaInternaId = entregaInterna.id;

    const para = pedido.email?.para;
    if (!para) return resultado;

    const chave =
      pedido.chaveDeDeduplicacao ??
      hashDe(pedido.evento, pedido.usuario, pedido.referencia?.colecao, pedido.referencia?.id, para);

    const existente = await payload.find({
      collection: 'caixa-de-saida-de-email',
      where: { chaveDeDeduplicacao: { equals: chave } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });

    if (existente.docs.length > 0) {
      resultado.deduplicado = true;
      return resultado;
    }

    const entrega = await payload.create({
      collection: 'entregas-de-notificacao',
      overrideAccess: true,
      depth: 0,
      data: {
        notificacao: notificacao.id,
        canal: 'email',
        status: 'pendente',
        tentativas: 0,
        chaveDeIdempotencia: hashDe('email', chave),
      },
    });

    const { assunto, html } = montarEmail(pedido.evento, pedido.email?.dados ?? {});

    await payload.create({
      collection: 'caixa-de-saida-de-email',
      overrideAccess: true,
      depth: 0,
      data: {
        para,
        assunto,
        html,
        modelo: pedido.evento,
        provedor: provedorDeEmail().nome,
        status: 'pendente',
        tentativas: 0,
        entrega: entrega.id,
        chaveDeDeduplicacao: chave,
      },
    });

    resultado.emailEnfileirado = true;
    return resultado;
  } catch (erro) {
    resultado.erro = erro instanceof Error ? erro.message : 'Falha desconhecida ao notificar.';
    return resultado;
  }
};