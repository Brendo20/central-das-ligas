import type { Payload } from 'payload';
import { erroDeRegra } from './erros';

/**
 * Flags de recurso. Ausência de registro na coleção significa desligado:
 * o sistema falha fechado para qualquer fluxo sensível.
 */
export const CHAVES_DE_FLAG = {
  autocadastroAtleta: 'autocadastro-atleta',
  perfilDeMenores: 'perfil-de-menores',
  cardsDeMenores: 'cards-de-menores',
  mercadoDeAtletas: 'mercado-de-atletas',
  notificacoesEmail: 'notificacoes-email',
} as const;

export type ChaveDeFlag = (typeof CHAVES_DE_FLAG)[keyof typeof CHAVES_DE_FLAG];

export const FLAGS_RECOMENDADAS: Array<{ chave: ChaveDeFlag; descricao: string; ativo: boolean }> = [
  {
    chave: CHAVES_DE_FLAG.autocadastroAtleta,
    descricao: 'Permite que o próprio atleta crie conta e perfil. Desligada até validação do fluxo.',
    ativo: false,
  },
  {
    chave: CHAVES_DE_FLAG.perfilDeMenores,
    descricao: 'Permite publicar perfis de atletas menores de 18 anos.',
    ativo: false,
  },
  {
    chave: CHAVES_DE_FLAG.cardsDeMenores,
    descricao: 'Permite gerar cards de atletas menores de 18 anos.',
    ativo: false,
  },
  {
    chave: CHAVES_DE_FLAG.mercadoDeAtletas,
    descricao: 'Habilita o Mercado de Atletas no módulo Scout.',
    ativo: false,
  },
  {
    chave: CHAVES_DE_FLAG.notificacoesEmail,
    descricao: 'Habilita o envio real de e-mail pelo provedor configurado.',
    ativo: false,
  },
];

export const flagAtiva = async (payload: Payload, chave: ChaveDeFlag): Promise<boolean> => {
  try {
    const resultado = await payload.find({
      collection: 'sinalizadores',
      where: { chave: { equals: chave } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    const registro = resultado.docs[0] as { ativo?: boolean } | undefined;
    return registro?.ativo === true;
  } catch {
    return false;
  }
};

export const exigirFlag = async (payload: Payload, chave: ChaveDeFlag): Promise<void> => {
  if (!(await flagAtiva(payload, chave))) {
    throw erroDeRegra(`Recurso indisponível: a flag "${chave}" está desligada.`);
  }
};
