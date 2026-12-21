import type { Payload } from 'payload';
import { QUERY_ELEGIVEIS } from './curtidas';
import { ehElegivelPublico, seloDeVerificacao, type PerfilParaExibicao } from './elegibilidade';

export interface AtletaDaBusca {
  id: number;
  nome: string;
  slug: string | null;
  modalidade: string | null;
  posicoes: string[];
  categoria: string | null;
  selo: 'central' | 'liga' | 'ambos' | null;
  ligaVerificadora: string | null;
  equipe: string | null;
  liga: string | null;
  foto: string | null;
}

/** Perfis públicos para a busca da aba Scout. */
export const listarAtletasDaBusca = async (payload: Payload): Promise<AtletaDaBusca[]> => {
  const atletas = await payload.find({
    collection: 'atletas',
    where: QUERY_ELEGIVEIS,
    sort: 'nomeEsportivo',
    limit: 300,
    depth: 2,
    overrideAccess: true,
  });

  const docs = (atletas.docs as unknown as PerfilParaExibicao[]).filter(ehElegivelPublico);
  if (docs.length === 0) return [];

  const vinculos = await payload.find({
    collection: 'vinculos',
    where: {
      and: [
        { atleta: { in: docs.map(atleta => atleta.id) } },
        { status: { equals: 'ativo' } },
      ],
    },
    limit: 500,
    depth: 2,
    overrideAccess: true,
  });

  const equipePorAtleta = new Map<number, { equipe: string; liga: string }>();
  for (const vinculo of vinculos.docs as Array<{
    atleta: number | { id: number };
    equipe?: { nome?: string; liga?: { nome?: string } | number } | number;
    liga?: { nome?: string } | number;
  }>) {
    const atletaId = typeof vinculo.atleta === 'object' ? vinculo.atleta.id : vinculo.atleta;
    if (!atletaId || equipePorAtleta.has(atletaId)) continue;

    const equipe = vinculo.equipe && typeof vinculo.equipe === 'object' ? vinculo.equipe : null;
    const liga = vinculo.liga && typeof vinculo.liga === 'object' ? vinculo.liga : null;
    equipePorAtleta.set(atletaId, {
      equipe: equipe?.nome ?? 'Equipe',
      liga: liga?.nome ?? 'Liga',
    });
  }

  return docs.map(atleta => {
    const verificado = atleta as unknown as {
      verificadoPelaCentral?: boolean | null;
      verificadoPelaLiga?: boolean | null;
      ligaVerificadora?: { nome?: string | null } | number | null;
    };
    const vinculo = equipePorAtleta.get(atleta.id);

    return {
      id: atleta.id,
      nome: atleta.nomeEsportivo ?? 'Atleta',
      slug: atleta.slug ?? null,
      modalidade: atleta.modalidade ?? null,
      posicoes: atleta.posicoes ?? [],
      categoria: atleta.categoria && typeof atleta.categoria === 'object' ? atleta.categoria.nome ?? null : null,
      selo: seloDeVerificacao(verificado),
      ligaVerificadora:
        verificado.ligaVerificadora && typeof verificado.ligaVerificadora === 'object'
          ? verificado.ligaVerificadora.nome ?? null
          : null,
      equipe: vinculo?.equipe ?? null,
      liga: vinculo?.liga ?? null,
      foto: atleta.foto && typeof atleta.foto === 'object' ? atleta.foto.url ?? null : null,
    };
  });
};