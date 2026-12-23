import type { Payload, Where } from 'payload';
import { listarCompeticoesPublicas, type CompeticaoPublica } from './competicao-publica';

export interface NoticiaDaLiga {
  id: number;
  titulo: string;
  slug: string;
  texto: string | null;
  foto: string | null;
  fotoUpload: { url?: string | null } | null;
  foco: {
    desktop?: { x?: number | null; y?: number | null } | null;
    mobile?: { x?: number | null; y?: number | null } | null;
    card?: { x?: number | null; y?: number | null } | null;
  } | null;
  publicadoEm: string | null;
}

export interface EquipeDaLiga {
  id: number;
  nome: string;
  slug: string;
  modalidade: string | null;
  categoria: string | null;
  cidade: string | null;
  escudo: string | null;
  cores: { primaria?: string | null; secundaria?: string | null } | null;
}

export interface LigaPublicaResumo {
  id: number;
  nome: string;
  slug: string;
  descricao: string | null;
  cidade: string | null;
  escudo: string | null;
  cor: string;
  tabelaUrl: string | null;
  ficticia: boolean;
  totalEquipes: number;
  totalCompeticoes: number;
  totalNoticias: number;
}

export interface LigaPublicaDetalhe extends LigaPublicaResumo {
  equipes: EquipeDaLiga[];
  competicoes: CompeticaoPublica[];
  noticias: NoticiaDaLiga[];
}

const idDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id?: unknown }).id : valor;
  const numero = Number(id);
  return Number.isNaN(numero) ? null : numero;
};

const mapearResumo = (liga: Record<string, unknown>): LigaPublicaResumo => {
  const escudo = liga.escudo && typeof liga.escudo === 'object'
    ? (liga.escudo as { url?: string | null }).url ?? null
    : null;

  return {
    id: Number(liga.id),
    nome: String(liga.nome ?? 'Liga'),
    slug: String(liga.slug ?? ''),
    descricao: (liga.descricao as string | null) ?? null,
    cidade: (liga.cidade as string | null) ?? null,
    escudo,
    cor: (liga.cor as string | null) || '#281044',
    tabelaUrl: (liga.tabelaUrl as string | null) ?? null,
    ficticia: liga.ficticia === true,
    totalEquipes: 0,
    totalCompeticoes: 0,
    totalNoticias: 0,
  };
};

export const listarLigasPublicas = async (payload: Payload): Promise<LigaPublicaResumo[]> => {
  const ligas = await payload.find({
    collection: 'ligas',
    sort: 'nome',
    limit: 300,
    depth: 1,
    overrideAccess: true,
  });

  if (ligas.docs.length === 0) return [];

  const ids = ligas.docs.map(doc => Number(doc.id));

  const equipes = await payload.find({
    collection: 'equipes',
    where: { and: [{ ativo: { equals: true } }, { liga: { in: ids } }] },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  });

  const ligaDaEquipe = new Map<number, number>();
  for (const equipe of equipes.docs as unknown as Array<Record<string, unknown>>) {
    const equipeId = Number(equipe.id);
    const ligaId = idDe(equipe.liga);
    if (Number.isFinite(equipeId) && ligaId) ligaDaEquipe.set(equipeId, ligaId);
  }

  const filtrosDeNoticia: Where[] = [{ ligas: { in: ids } }];
  if (ligaDaEquipe.size > 0) {
    filtrosDeNoticia.push({ equipes: { in: Array.from(ligaDaEquipe.keys()) } });
  }

  const [competicoes, noticias] = await Promise.all([
    payload.find({
      collection: 'competicoes',
      where: { and: [{ ativa: { equals: true } }, { liga: { in: ids } }] },
      limit: 500,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'noticias',
      where: { and: [{ _status: { equals: 'published' } }, { or: filtrosDeNoticia }] },
      limit: 1000,
      depth: 0,
      overrideAccess: true,
    }),
  ]);

  const contar = (docs: Array<Record<string, unknown>>, campo: string) => {
    const mapa = new Map<number, number>();
    for (const doc of docs) {
      const ligaId = idDe(doc[campo]);
      if (!ligaId) continue;
      mapa.set(ligaId, (mapa.get(ligaId) ?? 0) + 1);
    }
    return mapa;
  };

  const equipesPorLiga = contar(equipes.docs as unknown as Array<Record<string, unknown>>, 'liga');
  const competicoesPorLiga = contar(competicoes.docs as unknown as Array<Record<string, unknown>>, 'liga');

  const noticiasPorLiga = new Map<number, number>();
  for (const noticia of noticias.docs as unknown as Array<Record<string, unknown>>) {
    const ligasDaNoticia = new Set<number>();
    const ligasDiretas = Array.isArray(noticia.ligas) ? noticia.ligas : [];
    for (const ligaId of ligasDiretas.map(idDe)) {
      if (ligaId) ligasDaNoticia.add(ligaId);
    }
    const equipesDaNoticia = Array.isArray(noticia.equipes) ? noticia.equipes : [];
    for (const equipeId of equipesDaNoticia.map(idDe)) {
      const ligaId = equipeId ? ligaDaEquipe.get(equipeId) : null;
      if (ligaId) ligasDaNoticia.add(ligaId);
    }
    for (const ligaId of ligasDaNoticia) {
      noticiasPorLiga.set(ligaId, (noticiasPorLiga.get(ligaId) ?? 0) + 1);
    }
  }

  return (ligas.docs as unknown as Array<Record<string, unknown>>).map(liga => {
    const resumo = mapearResumo(liga);
    return {
      ...resumo,
      totalEquipes: equipesPorLiga.get(resumo.id) ?? 0,
      totalCompeticoes: competicoesPorLiga.get(resumo.id) ?? 0,
      totalNoticias: noticiasPorLiga.get(resumo.id) ?? 0,
    };
  });
};

export const detalheDaLiga = async (payload: Payload, slug: string): Promise<LigaPublicaDetalhe | null> => {
  const encontrada = await payload.find({
    collection: 'ligas',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  });

  const liga = encontrada.docs[0] as unknown as Record<string, unknown> | undefined;
  if (!liga) return null;

  const ligaId = Number(liga.id);

  const [equipes, competicoes] = await Promise.all([
    payload.find({
      collection: 'equipes',
      where: { and: [{ ativo: { equals: true } }, { liga: { equals: ligaId } }] },
      sort: 'nome',
      limit: 300,
      depth: 2,
      overrideAccess: true,
    }),
    listarCompeticoesPublicas(payload),
  ]);

  const equipesDaLiga: EquipeDaLiga[] = (equipes.docs as unknown as Array<Record<string, unknown>>).map(equipe => ({
    id: Number(equipe.id),
    nome: String(equipe.nome ?? 'Equipe'),
    slug: String(equipe.slug ?? ''),
    modalidade: (equipe.modalidade as string | null) ?? null,
    categoria: equipe.categoria && typeof equipe.categoria === 'object'
      ? (equipe.categoria as { nome?: string | null }).nome ?? null
      : null,
    cidade: (equipe.cidade as string | null) ?? null,
    escudo: equipe.escudo && typeof equipe.escudo === 'object'
      ? (equipe.escudo as { url?: string | null }).url ?? null
      : null,
    cores: equipe.cores && typeof equipe.cores === 'object'
      ? (equipe.cores as { primaria?: string | null; secundaria?: string | null })
      : null,
  }));

  const competicoesDaLiga = competicoes.filter(competicao => competicao.liga?.id === ligaId);

  const idsDasEquipes = equipesDaLiga.map(equipe => equipe.id).filter(id => Number.isFinite(id));
  const filtrosDeNoticia: Where[] = [{ ligas: { in: [ligaId] } }];
  if (idsDasEquipes.length > 0) {
    filtrosDeNoticia.push({ equipes: { in: idsDasEquipes } });
  }

  const noticias = await payload.find({
    collection: 'noticias',
    where: {
      and: [
        { _status: { equals: 'published' } },
        { or: filtrosDeNoticia },
      ],
    },
    sort: '-createdAt',
    limit: 60,
    depth: 1,
    overrideAccess: true,
  });

  const noticiasDaLiga: NoticiaDaLiga[] = (noticias.docs as unknown as Array<Record<string, unknown>>).map(noticia => {
    const upload = noticia.fotoUpload && typeof noticia.fotoUpload === 'object'
      ? (noticia.fotoUpload as { url?: string | null })
      : null;

    return {
      id: Number(noticia.id),
      titulo: String(noticia.titulo ?? ''),
      slug: String(noticia.slug ?? ''),
      texto: (noticia.texto as string | null) ?? null,
      foto: (noticia.foto as string | null) ?? null,
      fotoUpload: upload ? { url: upload.url ?? null } : null,
      foco: (noticia.foco as NoticiaDaLiga['foco']) ?? null,
      publicadoEm: (noticia.createdAt as string | null) ?? null,
    };
  });

  const resumo = mapearResumo(liga);

  return {
    ...resumo,
    totalEquipes: equipesDaLiga.length,
    totalCompeticoes: competicoesDaLiga.length,
    totalNoticias: noticiasDaLiga.length,
    equipes: equipesDaLiga,
    competicoes: competicoesDaLiga,
    noticias: noticiasDaLiga,
  };
};