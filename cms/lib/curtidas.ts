import type { Payload, Where } from 'payload';
import { ehElegivelPublico, perfilPublico, type PerfilParaExibicao } from './elegibilidade';

export const QUERY_ELEGIVEIS: Where = {
  and: [
    { publicado: { equals: true } },
    { verificado: { equals: true } },
    { visibilidade: { equals: 'publico' } },
  ],
};

const idDe = (valor: unknown): number => {
  if (valor === null || valor === undefined) return 0;
  return Number(typeof valor === 'object' ? (valor as { id: number }).id : valor);
};

export const contarCurtidas = async (
  payload: Payload,
  alvoIds: number[],
): Promise<Map<number, number>> => {
  const contagem = new Map<number, number>();
  if (alvoIds.length === 0) return contagem;

  const curtidas = await payload.find({
    collection: 'curtidas',
    where: { alvo: { in: alvoIds } },
    limit: 5000,
    depth: 0,
    overrideAccess: true,
  });

  for (const curtida of curtidas.docs as Array<{ alvo: unknown }>) {
    const id = idDe(curtida.alvo);
    contagem.set(id, (contagem.get(id) ?? 0) + 1);
  }

  return contagem;
};

export interface Destaque {
  atleta: ReturnType<typeof perfilPublico>;
  curtidas: number;
}

/** Os mais curtidos entre os perfis elegíveis. Sem dislike, apenas likes. */
export const destaques = async (payload: Payload, limite = 12): Promise<Destaque[]> => {
  const atletas = await payload.find({
    collection: 'atletas',
    where: QUERY_ELEGIVEIS,
    sort: 'nomeEsportivo',
    limit: 200,
    depth: 1,
    overrideAccess: true,
  });

  const docs = (atletas.docs as unknown as PerfilParaExibicao[]).filter(ehElegivelPublico);
  const contagem = await contarCurtidas(payload, docs.map(atleta => atleta.id));

  return docs
    .map(atleta => ({ atleta: perfilPublico(atleta), curtidas: contagem.get(atleta.id) ?? 0 }))
    .sort(
      (a, b) =>
        b.curtidas - a.curtidas ||
        String(a.atleta.nomeEsportivo ?? '').localeCompare(String(b.atleta.nomeEsportivo ?? ''), 'pt-BR'),
    )
    .slice(0, limite);
};

export interface PerfilComCurtida {
  id: number;
  publicado?: boolean | null;
  verificado?: boolean | null;
  visibilidade?: string | null;
}

export const perfilDoUsuario = async (
  payload: Payload,
  usuarioId: number | string,
): Promise<PerfilComCurtida | null> => {
  const resultado = await payload.find({
    collection: 'atletas',
    where: { usuario: { equals: usuarioId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  return (resultado.docs[0] as unknown as PerfilComCurtida | undefined) ?? null;
};

/** Ids de perfis que a conta já curtiu. */
export const curtidasDoUsuario = async (
  payload: Payload,
  perfilId: number,
  alvoIds: number[],
): Promise<Set<number>> => {
  if (alvoIds.length === 0) return new Set();

  const curtidas = await payload.find({
    collection: 'curtidas',
    where: {
      and: [{ quem: { equals: perfilId } }, { alvo: { in: alvoIds } }],
    },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  });

  return new Set((curtidas.docs as Array<{ alvo: unknown }>).map(curtida => idDe(curtida.alvo)));
};