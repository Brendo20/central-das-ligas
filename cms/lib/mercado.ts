import type { Payload } from 'payload';
import { QUERY_ELEGIVEIS } from './curtidas';
import { ehElegivelPublico, type PerfilParaExibicao } from './elegibilidade';

export interface FiltrosDoMercado {
  modalidade?: string;
  categoria?: string;
  posicao?: string;
  dia?: string;
  periodo?: string;
  busca?: string;
}

export interface Disponibilidade {
  dia: string;
  periodo: string;
}

export interface AtletaDoMercado {
  id: number;
  nome: string;
  slug: string | null;
  modalidade: string | null;
  posicoes: string[];
  categoria: string | null;
  cidade: string | null;
  regiao: string | null;
  selo: 'central' | 'liga' | 'ambos' | null;
  ligaVerificadora: string | null;
  disponibilidade: Disponibilidade[];
}

export interface PreferenciasDoAtleta {
  id: number | null;
  interesseEmOportunidades: boolean;
  modalidades: string[];
  categorias: number[];
  posicoes: string[];
  cidade: string | null;
  regiao: string | null;
  visibilidade: string;
  exibirContato: boolean;
  disponibilidade: Disponibilidade[];
}

const idDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id: number | string }).id : valor;
  const numero = Number(id);
  return Number.isNaN(numero) ? null : numero;
};

const seloDoAtleta = (atleta: {
  verificadoPelaCentral?: boolean | null;
  verificadoPelaLiga?: boolean | null;
}): 'central' | 'liga' | 'ambos' | null => {
  if (atleta.verificadoPelaCentral && atleta.verificadoPelaLiga) return 'ambos';
  if (atleta.verificadoPelaCentral) return 'central';
  if (atleta.verificadoPelaLiga) return 'liga';
  return null;
};

export const carregarMercado = async (
  payload: Payload,
  filtros: FiltrosDoMercado = {},
): Promise<AtletaDoMercado[]> => {
  const atletas = await payload.find({
    collection: 'atletas',
    where: {
      and: [
        QUERY_ELEGIVEIS,
        { menorDeIdade: { equals: false } },
      ],
    },
    sort: 'nomeEsportivo',
    limit: 200,
    depth: 1,
    overrideAccess: true,
  });

  const docs = (atletas.docs as unknown as PerfilParaExibicao[]).filter(ehElegivelPublico);
  if (docs.length === 0) return [];

  const ids = docs.map(atleta => atleta.id);

  const [preferencias, disponibilidades] = await Promise.all([
    payload.find({
      collection: 'preferencias',
      where: {
        and: [
          { atleta: { in: ids } },
          { interesseEmOportunidades: { equals: true } },
          { visibilidade: { not_equals: 'privado' } },
        ],
      },
      limit: 300,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'disponibilidades',
      where: { and: [{ atleta: { in: ids } }, { ativo: { equals: true } }] },
      limit: 2000,
      depth: 0,
      overrideAccess: true,
    }),
  ]);

  const prefPorAtleta = new Map<number, {
    modalidades?: string[] | null;
    categorias?: Array<number | { id: number }> | null;
    posicoes?: string[] | null;
    cidade?: string | null;
    regiao?: string | null;
    visibilidade?: string | null;
  }>();

  for (const preferencia of preferencias.docs as unknown as Array<{
    atleta: number | { id: number };
    modalidades?: string[] | null;
    categorias?: Array<number | { id: number }> | null;
    posicoes?: string[] | null;
    cidade?: string | null;
    regiao?: string | null;
    visibilidade?: string | null;
  }>) {
    const atletaId = idDe(preferencia.atleta);
    if (atletaId) prefPorAtleta.set(atletaId, preferencia);
  }

  const dispPorAtleta = new Map<number, Disponibilidade[]>();
  for (const disponibilidade of disponibilidades.docs as unknown as Array<{
    atleta: number | { id: number };
    diaDaSemana?: string | null;
    periodo?: string | null;
  }>) {
    const atletaId = idDe(disponibilidade.atleta);
    if (!atletaId || !disponibilidade.diaDaSemana || !disponibilidade.periodo) continue;
    const lista = dispPorAtleta.get(atletaId) ?? [];
    lista.push({ dia: disponibilidade.diaDaSemana, periodo: disponibilidade.periodo });
    dispPorAtleta.set(atletaId, lista);
  }

  const termo = filtros.busca?.trim().toLowerCase();

  return docs
    .filter(atleta => prefPorAtleta.has(atleta.id))
    .map(atleta => {
      const preferencia = prefPorAtleta.get(atleta.id);
      const categorias = (preferencia?.categorias ?? [])
        .map(categoria => idDe(categoria))
        .filter((id): id is number => id !== null);
      const verificado = atleta as unknown as {
        verificadoPelaCentral?: boolean | null;
        verificadoPelaLiga?: boolean | null;
        ligaVerificadora?: { nome?: string | null } | number | null;
      };

      return {
        id: atleta.id,
        nome: atleta.nomeEsportivo ?? 'Atleta',
        slug: atleta.slug ?? null,
        modalidade: atleta.modalidade ?? null,
        posicoes: preferencia?.posicoes ?? atleta.posicoes ?? [],
        categoria: atleta.categoria && typeof atleta.categoria === 'object' ? atleta.categoria.nome ?? null : null,
        cidade: preferencia?.cidade ?? null,
        regiao: preferencia?.regiao ?? null,
        selo: seloDoAtleta(verificado),
        ligaVerificadora:
          verificado.ligaVerificadora && typeof verificado.ligaVerificadora === 'object'
            ? verificado.ligaVerificadora.nome ?? null
            : null,
        disponibilidade: dispPorAtleta.get(atleta.id) ?? [],
        _categorias: categorias,
      } as AtletaDoMercado & { _categorias: number[] };
    })
    .filter(atleta => {
      const item = atleta as AtletaDoMercado & { _categorias: number[] };
      if (filtros.modalidade && item.modalidade !== filtros.modalidade) return false;
      if (filtros.categoria && !item._categorias.map(String).includes(filtros.categoria)) return false;
      if (filtros.posicao && !item.posicoes.includes(filtros.posicao)) return false;
      if (filtros.dia && !item.disponibilidade.some(disp => disp.dia === filtros.dia)) return false;
      if (filtros.periodo && !item.disponibilidade.some(disp => disp.periodo === filtros.periodo)) return false;
      if (termo) {
        const texto = `${item.nome} ${item.cidade ?? ''} ${item.regiao ?? ''}`.toLowerCase();
        if (!texto.includes(termo)) return false;
      }
      return true;
    })
    .map(({ _categorias, ...atleta }) => atleta as AtletaDoMercado);
};

export const preferenciasDoAtleta = async (
  payload: Payload,
  atletaId: number,
): Promise<PreferenciasDoAtleta> => {
  const [preferencias, disponibilidades] = await Promise.all([
    payload.find({
      collection: 'preferencias',
      where: { atleta: { equals: atletaId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'disponibilidades',
      where: { and: [{ atleta: { equals: atletaId } }, { ativo: { equals: true } }] },
      limit: 100,
      depth: 0,
      overrideAccess: true,
    }),
  ]);

  const preferencia = preferencias.docs[0] as unknown as {
    id: number;
    interesseEmOportunidades?: boolean;
    modalidades?: string[] | null;
    categorias?: Array<number | { id: number }> | null;
    posicoes?: string[] | null;
    cidade?: string | null;
    regiao?: string | null;
    visibilidade?: string | null;
    exibirContato?: boolean | null;
  } | undefined;

  return {
    id: preferencia?.id ?? null,
    interesseEmOportunidades: preferencia?.interesseEmOportunidades === true,
    modalidades: preferencia?.modalidades ?? [],
    categorias: (preferencia?.categorias ?? [])
      .map(categoria => idDe(categoria))
      .filter((id): id is number => id !== null),
    posicoes: preferencia?.posicoes ?? [],
    cidade: preferencia?.cidade ?? null,
    regiao: preferencia?.regiao ?? null,
    visibilidade: preferencia?.visibilidade ?? 'ligas-autorizadas',
    exibirContato: preferencia?.exibirContato === true,
    disponibilidade: (disponibilidades.docs as unknown as Array<{
      diaDaSemana?: string | null;
      periodo?: string | null;
    }>)
      .filter(disp => disp.diaDaSemana && disp.periodo)
      .map(disp => ({ dia: disp.diaDaSemana as string, periodo: disp.periodo as string })),
  };
};