import type { Payload } from 'payload';
import { ehMenorDeIdade } from './dominio';
import { CHAVES_DE_FLAG, flagAtiva } from './flags';

export interface AtletaBasico {
  id: number | string;
  usuario?: number | string | { id: number | string } | null;
  dataNascimento?: string | null;
  visibilidade?: 'publico' | 'ligas-autorizadas' | 'privado';
  publicado?: boolean | null;
}

const idDe = (valor: unknown): number | string | null => {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'object') return (valor as { id: number | string }).id;
  return valor as number | string;
};

export const atletaDoUsuario = async (
  payload: Payload,
  usuarioId: number | string,
): Promise<AtletaBasico | null> => {
  const resultado = await payload.find({
    collection: 'atletas',
    where: { usuario: { equals: usuarioId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  return (resultado.docs[0] as AtletaBasico | undefined) ?? null;
};

export const usuarioDoAtleta = (atleta: AtletaBasico | null): number | string | null =>
  idDe(atleta?.usuario);

/** Conta dona do perfil, usada para autorizar coleções filhas do atleta. */
export const contaDoAtleta = async (
  payload: Payload,
  atletaId: number | string,
): Promise<number | string | null> => {
  const atleta = await payload.findByID({
    collection: 'atletas',
    id: atletaId,
    depth: 0,
    overrideAccess: true,
  });
  return usuarioDoAtleta(atleta as AtletaBasico);
};

export const ehMenor = async (
  payload: Payload,
  atletaId: number | string,
): Promise<boolean> => {
  const atleta = await payload.findByID({
    collection: 'atletas',
    id: atletaId,
    depth: 0,
    overrideAccess: true,
  });
  return ehMenorDeIdade((atleta as AtletaBasico).dataNascimento);
};

export const temConsentimentoAtivo = async (
  payload: Payload,
  atletaId: number | string,
  tipo: string,
): Promise<boolean> => {
  const resultado = await payload.find({
    collection: 'consentimentos',
    where: {
      and: [
        { atleta: { equals: atletaId } },
        { tipo: { equals: tipo } },
        { status: { equals: 'concedido' } },
      ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  return resultado.docs.length > 0;
};

export const temResponsavelAutorizado = async (
  payload: Payload,
  atletaId: number | string,
): Promise<boolean> => {
  const resultado = await payload.find({
    collection: 'responsaveis',
    where: {
      and: [{ atleta: { equals: atletaId } }, { status: { equals: 'autorizado' } }],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  return resultado.docs.length > 0;
};

/**
 * Publicação de menor exige flag ligada, responsável autorizado e consentimento
 * de publicação. Qualquer ausência rebaixa o perfil para privado.
 */
export const podePublicarPerfil = async (
  payload: Payload,
  atleta: AtletaBasico,
): Promise<{ permitido: boolean; motivo?: string }> => {
  if (!ehMenorDeIdade(atleta.dataNascimento)) return { permitido: true };

  if (!(await flagAtiva(payload, CHAVES_DE_FLAG.perfilDeMenores))) {
    return { permitido: false, motivo: 'A publicação de perfis de menores está desligada.' };
  }
  if (!(await temResponsavelAutorizado(payload, atleta.id))) {
    return { permitido: false, motivo: 'Perfil de menor exige responsável legal autorizado.' };
  }
  if (!(await temConsentimentoAtivo(payload, atleta.id, 'publicacao-perfil'))) {
    return { permitido: false, motivo: 'Perfil de menor exige consentimento de publicação.' };
  }
  return { permitido: true };
};

export const podeExportarCard = async (
  payload: Payload,
  atleta: AtletaBasico,
): Promise<{ permitido: boolean; motivo?: string }> => {
  if (atleta.visibilidade === 'privado') {
    return { permitido: false, motivo: 'Perfil privado não gera card público.' };
  }
  if (!ehMenorDeIdade(atleta.dataNascimento)) return { permitido: true };

  if (!(await flagAtiva(payload, CHAVES_DE_FLAG.cardsDeMenores))) {
    return { permitido: false, motivo: 'Cards de menores estão desligados por flag.' };
  }
  if (!(await temConsentimentoAtivo(payload, atleta.id, 'imagem-e-cards'))) {
    return { permitido: false, motivo: 'Falta consentimento para uso de imagem e cards.' };
  }
  return { permitido: true };
};