import type { Payload, Where } from 'payload';
import { consolidarRanking, type Metricas, type Selo } from './estatisticas';
import { QUERY_ELEGIVEIS } from './curtidas';

export interface AtletaResumo {
  id: number;
  nomeEsportivo?: string | null;
  slug?: string | null;
  modalidade?: string | null;
}

export interface EnvioNaTela {
  id: number;
  atleta?: AtletaResumo | number | null;
  liga?: { id: number; nome?: string } | number | null;
  competicao?: { id: number; nome?: string; temporada?: string } | number | null;
  temporada?: string | null;
  partida?: string | null;
  metricas?: Metricas | null;
  versao?: number | null;
  selo?: string | null;
  statusOperacional?: string | null;
  createdAt?: string | null;
}

export interface RevisaoNaTela {
  id: number;
  envio?: number | { id: number } | null;
  trilha?: string | null;
  decisao?: string | null;
  observacoes?: string | null;
  revisadoEm?: string | null;
}

export interface EvidenciaNaTela {
  id: number;
  envio?: number | { id: number } | null;
  tipo?: string | null;
  url?: string | null;
  status?: string | null;
}

export interface ItemDaFila {
  envio: EnvioNaTela;
  atleta: AtletaResumo | null;
  revisoes: RevisaoNaTela[];
  evidencias: EvidenciaNaTela[];
}

export interface UsuarioRevisor {
  id: number;
  papel?: string | null;
  ligas?: Array<number | string | { id: number | string }>;
}

const idDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id: number | string }).id : valor;
  const numero = Number(id);
  return Number.isNaN(numero) ? null : numero;
};

export const trilhaDoUsuario = (usuario: UsuarioRevisor): 'liga' | 'scout' =>
  usuario.papel === 'scout' ? 'scout' : 'liga';

export const podeRevisar = (usuario: UsuarioRevisor | null): boolean =>
  Boolean(usuario && ['scout', 'admin-liga', 'superadmin'].includes(usuario.papel ?? ''));

const ligasDoUsuario = (usuario: UsuarioRevisor): Array<number | string> =>
  (usuario.ligas ?? []).map(liga => (typeof liga === 'object' ? liga.id : liga));

/** Envios aguardando a revisão da trilha do usuário, na versão vigente. */
export const filaDeRevisao = async (payload: Payload, usuario: UsuarioRevisor): Promise<ItemDaFila[]> => {
  const trilha = trilhaDoUsuario(usuario);
  const status: Array<string> = ['pendente', 'em-analise', 'aprovado'];

  const where: Where =
    usuario.papel === 'admin-liga'
      ? {
          and: [
            { liga: { in: ligasDoUsuario(usuario) } },
            { statusOperacional: { in: status } },
          ],
        }
      : { statusOperacional: { in: status } };

  const envios = await payload.find({
    collection: 'envios-de-estatistica',
    where,
    sort: 'createdAt',
    limit: 50,
    depth: 2,
    overrideAccess: true,
  });

  const docs = envios.docs as unknown as EnvioNaTela[];
  if (docs.length === 0) return [];

  const ids = docs.map(envio => envio.id);

  const revisoes = await payload.find({
    collection: 'revisoes-de-estatistica',
    where: { envio: { in: ids } },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  });

  const evidencias = await payload.find({
    collection: 'evidencias',
    where: { envio: { in: ids } },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  });

  const todasRevisoes = revisoes.docs as unknown as RevisaoNaTela[];
  const todasEvidencias = evidencias.docs as unknown as EvidenciaNaTela[];

  return docs
    .filter(envio => {
      const jaRevisado = todasRevisoes.some(
        revisao =>
          idDe(revisao.envio) === envio.id &&
          revisao.trilha === trilha &&
          Number((revisao as { versaoDosDados?: number }).versaoDosDados ?? 0) === Number(envio.versao ?? 0),
      );
      return !jaRevisado;
    })
    .map(envio => ({
      envio,
      atleta: envio.atleta && typeof envio.atleta === 'object' ? envio.atleta : null,
      revisoes: todasRevisoes.filter(revisao => idDe(revisao.envio) === envio.id),
      evidencias: todasEvidencias.filter(evidencia => idDe(evidencia.envio) === envio.id),
    }));
};

export interface LinhaRanking {
  posicao: number;
  atleta: AtletaResumo | null;
  selo: Selo;
  metricas: Metricas;
  envios: number;
}

/** Ranking oficial: apenas envios com revisão aprovada, sem duplicidade entre trilhas. */
export const rankingOficial = async (payload: Payload): Promise<LinhaRanking[]> => {
  const envios = await payload.find({
    collection: 'envios-de-estatistica',
    where: {
      selo: { in: ['revisado-pela-liga', 'revisado-pelo-scout', 'revisado-por-ambos'] },
    },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  });

  const docs = envios.docs as unknown as Array<{
    id: number;
    atleta: number | { id: number };
    versao: number;
    metricas?: Metricas | null;
  }>;
  if (docs.length === 0) return [];

  const revisoes = await payload.find({
    collection: 'revisoes-de-estatistica',
    where: { envio: { in: docs.map(envio => envio.id) } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  });

  const linhas = consolidarRanking(
    docs.map(envio => ({ ...envio, atleta: idDe(envio.atleta) ?? 0 })),
    (revisoes.docs as unknown as RevisaoNaTela[]).map(revisao => ({
      envio: idDe(revisao.envio) ?? 0,
      trilha: (revisao.trilha as 'liga' | 'scout') ?? 'liga',
      decisao: (revisao.decisao as 'aprovado' | 'rejeitado' | 'correcao-solicitada') ?? 'aprovado',
      versaoDosDados: (revisao as { versaoDosDados?: number }).versaoDosDados,
      revisadoEm: revisao.revisadoEm,
    })),
  );

  const atletas = await payload.find({
    collection: 'atletas',
    where: {
      and: [
        { id: { in: linhas.map(linha => Number(linha.atleta)) } },
        QUERY_ELEGIVEIS,
      ],
    },
    limit: 100,
    depth: 0,
    overrideAccess: true,
  });

  const porId = new Map<number, AtletaResumo>(
    (atletas.docs as unknown as AtletaResumo[]).map(atleta => [
      atleta.id,
      {
        id: atleta.id,
        nomeEsportivo: atleta.nomeEsportivo ?? null,
        slug: atleta.slug ?? null,
        modalidade: atleta.modalidade ?? null,
      },
    ]),
  );

  return linhas
    .filter(linha => porId.has(Number(linha.atleta)))
    .map((linha, indice) => ({
      posicao: indice + 1,
      atleta: porId.get(Number(linha.atleta)) ?? null,
      selo: linha.selo,
    metricas: linha.metricas,
    envios: linha.envios,
  }));
};

/** Envios do próprio atleta com o histórico de revisões. */
export const enviosDoAtleta = async (
  payload: Payload,
  atletaId: number,
): Promise<Array<{ envio: EnvioNaTela; revisoes: RevisaoNaTela[]; evidencias: EvidenciaNaTela[] }>> => {
  const envios = await payload.find({
    collection: 'envios-de-estatistica',
    where: { atleta: { equals: atletaId } },
    sort: '-createdAt',
    limit: 50,
    depth: 2,
    overrideAccess: true,
  });

  const docs = envios.docs as unknown as EnvioNaTela[];
  if (docs.length === 0) return [];

  const ids = docs.map(envio => envio.id);

  const revisoes = await payload.find({
    collection: 'revisoes-de-estatistica',
    where: { envio: { in: ids } },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  });
  const evidencias = await payload.find({
    collection: 'evidencias',
    where: { envio: { in: ids } },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  });

  const todasRevisoes = revisoes.docs as unknown as RevisaoNaTela[];
  const todasEvidencias = evidencias.docs as unknown as EvidenciaNaTela[];

  return docs.map(envio => ({
    envio,
    revisoes: todasRevisoes.filter(revisao => idDe(revisao.envio) === envio.id),
    evidencias: todasEvidencias.filter(evidencia => idDe(evidencia.envio) === envio.id),
  }));
};