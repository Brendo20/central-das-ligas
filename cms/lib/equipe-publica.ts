import type { Payload } from 'payload';
import { ehElegivelPublico, perfilPublico, type PerfilParaExibicao } from './elegibilidade';

export interface JogadaDaEquipe {
  id: number;
  descricao?: string | null;
  mandante?: string | null;
  visitante?: string | null;
  dataHora?: string | null;
  local?: string | null;
}

export interface NoticiaDaEquipe {
  id: number;
  titulo?: string | null;
  slug?: string | null;
  foto?: string | null;
  foco?: {
    desktop?: { x?: number | null; y?: number | null } | null;
    mobile?: { x?: number | null; y?: number | null } | null;
    card?: { x?: number | null; y?: number | null } | null;
  } | null;
  publicadoEm?: string | null;
}

export interface AtletaDaEquipe {
  id: number;
  nomeEsportivo?: string | null;
  slug?: string | null;
  posicoes?: string[] | null;
  selo: 'central' | 'liga' | 'ambos' | null;
  ligaVerificadora?: string | null;
}

export interface EquipePublica {
  id: number;
  nome: string;
  slug: string;
  modalidade?: string | null;
  categoria?: string | null;
  cidade?: string | null;
  regiao?: string | null;
  cores?: { primaria?: string | null; secundaria?: string | null } | null;
  escudo?: string | null;
  tabelaUrl?: string | null;
  ficticia?: boolean | null;
  liga: { id: number; nome?: string | null; slug?: string | null; tabelaUrl?: string | null } | null;
  elenco: AtletaDaEquipe[];
  jogos: JogadaDaEquipe[];
  noticias: NoticiaDaEquipe[];
}

const seloDoAtleta = (atleta: {
  verificadoPelaCentral?: boolean | null;
  verificadoPelaLiga?: boolean | null;
}): 'central' | 'liga' | 'ambos' | null => {
  if (atleta.verificadoPelaCentral && atleta.verificadoPelaLiga) return 'ambos';
  if (atleta.verificadoPelaCentral) return 'central';
  if (atleta.verificadoPelaLiga) return 'liga';
  return null;
};

export const detalheDaEquipe = async (
  payload: Payload,
  slug: string,
): Promise<EquipePublica | null> => {
  const resultado = await payload.find({
    collection: 'equipes',
    where: { and: [{ slug: { equals: slug } }, { ativo: { equals: true } }] },
    limit: 1,
    depth: 2,
    overrideAccess: true,
  });

  const equipe = resultado.docs[0] as unknown as
    | {
        id: number;
        nome: string;
        slug: string;
        modalidade?: string | null;
        cidade?: string | null;
        regiao?: string | null;
        tabelaUrl?: string | null;
        ficticia?: boolean | null;
        cores?: { primaria?: string | null; secundaria?: string | null } | null;
        escudo?: { url?: string | null } | number | null;
        categoria?: { nome?: string | null } | number | null;
        liga?: { id: number; nome?: string | null; slug?: string | null; tabelaUrl?: string | null } | number | null;
      }
    | undefined;

  if (!equipe) return null;

  const liga = equipe.liga && typeof equipe.liga === 'object' ? equipe.liga : null;

  const vinculos = await payload.find({
    collection: 'vinculos',
    where: { and: [{ equipe: { equals: equipe.id } }, { status: { equals: 'ativo' } }] },
    limit: 100,
    depth: 3,
    overrideAccess: true,
  });

  const elenco: AtletaDaEquipe[] = [];
  for (const vinculo of vinculos.docs as Array<{ atleta?: PerfilParaExibicao | number }>) {
    const atleta = vinculo.atleta && typeof vinculo.atleta === 'object' ? vinculo.atleta : null;
    if (!atleta) continue;

    const verificado = atleta as unknown as {
      verificadoPelaCentral?: boolean | null;
      verificadoPelaLiga?: boolean | null;
      ligaVerificadora?: { nome?: string | null } | number | null;
    };

    if (!ehElegivelPublico(atleta)) continue;

    elenco.push({
      id: atleta.id,
      nomeEsportivo: atleta.nomeEsportivo ?? null,
      slug: atleta.slug ?? null,
      posicoes: atleta.posicoes ?? [],
      selo: seloDoAtleta(verificado),
      ligaVerificadora:
        verificado.ligaVerificadora && typeof verificado.ligaVerificadora === 'object'
          ? verificado.ligaVerificadora.nome ?? null
          : null,
    });
  }

  elenco.sort((a, b) =>
    String(a.nomeEsportivo ?? '').localeCompare(String(b.nomeEsportivo ?? ''), 'pt-BR'),
  );

  const jogos = await payload.find({
    collection: 'jogos',
    where: {
      or: [
        { equipeMandante: { equals: equipe.id } },
        { equipeVisitante: { equals: equipe.id } },
      ],
    },
    sort: 'dataHora',
    limit: 20,
    depth: 0,
    overrideAccess: true,
  });

  const noticias = await payload.find({
    collection: 'noticias',
    where: {
      and: [
        { equipes: { in: [equipe.id] } },
        { _status: { equals: 'published' } },
      ],
    },
    sort: '-createdAt',
    limit: 10,
    depth: 1,
    overrideAccess: true,
  });

  return {
    id: equipe.id,
    nome: equipe.nome,
    slug: equipe.slug,
    modalidade: equipe.modalidade ?? null,
    categoria: equipe.categoria && typeof equipe.categoria === 'object' ? equipe.categoria.nome ?? null : null,
    cidade: equipe.cidade ?? null,
    regiao: equipe.regiao ?? null,
    cores: equipe.cores ?? null,
    escudo: equipe.escudo && typeof equipe.escudo === 'object' ? equipe.escudo.url ?? null : null,
    tabelaUrl: equipe.tabelaUrl ?? liga?.tabelaUrl ?? null,
    ficticia: equipe.ficticia ?? false,
    liga: liga ? { id: liga.id, nome: liga.nome ?? null, slug: liga.slug ?? null, tabelaUrl: liga.tabelaUrl ?? null } : null,
    elenco,
    jogos: (jogos.docs as unknown as JogadaDaEquipe[]).map(jogo => ({
      id: jogo.id,
      descricao: jogo.descricao,
      mandante: jogo.mandante,
      visitante: jogo.visitante,
      dataHora: jogo.dataHora,
      local: jogo.local,
    })),
    noticias: (noticias.docs as unknown as Array<{
      id: number;
      titulo?: string;
      slug?: string;
      foto?: string;
      fotoUpload?: { url?: string } | number | null;
      foco?: {
        desktop?: { x?: number; y?: number } | null;
        mobile?: { x?: number; y?: number } | null;
        card?: { x?: number; y?: number } | null;
      } | null;
      createdAt?: string;
    }>).map(noticia => {
      const upload = noticia.fotoUpload && typeof noticia.fotoUpload === 'object' ? noticia.fotoUpload.url : null;
      return {
        id: noticia.id,
        titulo: noticia.titulo ?? null,
        slug: noticia.slug ?? null,
        foto: upload ?? noticia.foto ?? null,
        foco: noticia.foco ?? null,
        publicadoEm: noticia.createdAt ?? null,
      };
    }),
  };
};

/** Lista pública para montar a aba de equipes e as rotas estáticas. */
export const listarEquipes = async (payload: Payload): Promise<Array<{
  id: number;
  nome: string;
  slug: string;
  modalidade?: string | null;
  categoria?: string | null;
  cidade?: string | null;
  liga?: string | null;
  escudo?: string | null;
  cores?: { primaria?: string | null; secundaria?: string | null } | null;
}>> => {
  const resultado = await payload.find({
    collection: 'equipes',
    where: { ativo: { equals: true } },
    sort: 'nome',
    limit: 300,
    depth: 2,
    overrideAccess: true,
  });

  return (resultado.docs as unknown as Array<{
    id: number;
    nome: string;
    slug: string;
    modalidade?: string | null;
    cidade?: string | null;
    cores?: { primaria?: string | null; secundaria?: string | null } | null;
    escudo?: { url?: string | null } | number | null;
    categoria?: { nome?: string | null } | number | null;
    liga?: { nome?: string | null } | number | null;
  }>).map(equipe => ({
    id: equipe.id,
    nome: equipe.nome,
    slug: equipe.slug,
    modalidade: equipe.modalidade ?? null,
    categoria: equipe.categoria && typeof equipe.categoria === 'object' ? equipe.categoria.nome ?? null : null,
    cidade: equipe.cidade ?? null,
    liga: equipe.liga && typeof equipe.liga === 'object' ? equipe.liga.nome ?? null : null,
    escudo: equipe.escudo && typeof equipe.escudo === 'object' ? equipe.escudo.url ?? null : null,
    cores: equipe.cores ?? null,
  }));
};