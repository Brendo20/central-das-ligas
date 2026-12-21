import type { Payload } from 'payload';
import { QUERY_ELEGIVEIS } from './curtidas';
import { perfilPublico, type PerfilParaExibicao } from './elegibilidade';

export interface UsuarioDeLiga {
  id: number;
  papel?: string | null;
  ligas?: Array<number | string | { id: number | string }>;
}

export interface SolicitacaoPendente {
  id: number;
  nomeAtleta: string;
  slugAtleta: string | null;
  nomeEquipe: string;
  nomeLiga: string;
  status: string;
  solicitadoEm?: string | null;
}

export interface AtletaDoElenco {
  vinculoId: number;
  atletaId: number;
  nome: string;
  slug: string | null;
  posicoes: string[];
  verificadoPelaCentral: boolean;
  verificadoPelaLiga: boolean;
}

export interface EquipeDoAdmin {
  id: number;
  nome: string;
  slug: string;
  nomeLiga: string;
  elenco: AtletaDoElenco[];
}

export interface CandidatoAConvite {
  id: number;
  nome: string;
  posicoes: string[];
  modalidade: string | null;
}

export interface ContextoDaLiga {
  ligas: Array<{ id: number; nome: string }>;
  equipes: EquipeDoAdmin[];
  solicitacoes: SolicitacaoPendente[];
  candidatos: CandidatoAConvite[];
}

const idDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id: number | string }).id : valor;
  const numero = Number(id);
  return Number.isNaN(numero) ? null : numero;
};

export const idsDasLigasDoUsuario = (usuario: UsuarioDeLiga): number[] =>
  (usuario.ligas ?? [])
    .map(liga => idDe(liga))
    .filter((id): id is number => id !== null);

export const carregarContextoDaLiga = async (
  payload: Payload,
  usuario: UsuarioDeLiga,
): Promise<ContextoDaLiga> => {
  const ids = idsDasLigasDoUsuario(usuario);
  if (ids.length === 0) return { ligas: [], equipes: [], solicitacoes: [], candidatos: [] };

  const [ligas, equipes, solicitacoes, vinculos, candidatos] = await Promise.all([
    payload.find({
      collection: 'ligas',
      where: { id: { in: ids } },
      limit: 20,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'equipes',
      where: { liga: { in: ids } },
      sort: 'nome',
      limit: 100,
      depth: 1,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'solicitacoes-de-vinculo',
      where: { and: [{ liga: { in: ids } }, { status: { equals: 'pendente' } }] },
      sort: 'createdAt',
      limit: 100,
      depth: 2,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'vinculos',
      where: { and: [{ liga: { in: ids } }, { status: { equals: 'ativo' } }] },
      limit: 300,
      depth: 3,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'atletas',
      where: QUERY_ELEGIVEIS,
      sort: 'nomeEsportivo',
      limit: 100,
      depth: 0,
      overrideAccess: true,
    }),
  ]);

  const elencos = new Map<number, AtletaDoElenco[]>();

  for (const vinculo of vinculos.docs as unknown as Array<{
    id: number;
    equipe: { id: number } | number;
    atleta: PerfilParaExibicao | number;
  }>) {
    const equipeId = idDe(vinculo.equipe);
    const atleta = vinculo.atleta && typeof vinculo.atleta === 'object' ? vinculo.atleta : null;
    if (!equipeId || !atleta) continue;

    const lista = elencos.get(equipeId) ?? [];
    lista.push({
      vinculoId: vinculo.id,
      atletaId: atleta.id,
      nome: atleta.nomeEsportivo ?? 'Atleta',
      slug: atleta.slug ?? null,
      posicoes: atleta.posicoes ?? [],
      verificadoPelaCentral: (atleta as unknown as { verificadoPelaCentral?: boolean }).verificadoPelaCentral === true,
      verificadoPelaLiga: (atleta as unknown as { verificadoPelaLiga?: boolean }).verificadoPelaLiga === true,
    });
    elencos.set(equipeId, lista);
  }

  return {
    ligas: (ligas.docs as unknown as Array<{ id: number; nome: string }>).map(liga => ({
      id: liga.id,
      nome: liga.nome,
    })),
    equipes: (equipes.docs as unknown as Array<{
      id: number;
      nome: string;
      slug: string;
      liga?: { nome?: string } | number | null;
    }>).map(equipe => ({
      id: equipe.id,
      nome: equipe.nome,
      slug: equipe.slug,
      nomeLiga: equipe.liga && typeof equipe.liga === 'object' ? equipe.liga.nome ?? 'Liga' : 'Liga',
      elenco: (elencos.get(equipe.id) ?? []).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    })),
    solicitacoes: (solicitacoes.docs as unknown as Array<{
      id: number;
      status: string;
      solicitadoEm?: string | null;
      atleta?: { nomeEsportivo?: string; slug?: string } | number;
      equipe?: { nome?: string } | number;
      liga?: { nome?: string } | number;
    }>).map(solicitacao => ({
      id: solicitacao.id,
      status: solicitacao.status,
      solicitadoEm: solicitacao.solicitadoEm ?? null,
      nomeAtleta: solicitacao.atleta && typeof solicitacao.atleta === 'object' ? solicitacao.atleta.nomeEsportivo ?? 'Atleta' : 'Atleta',
      slugAtleta: solicitacao.atleta && typeof solicitacao.atleta === 'object' ? solicitacao.atleta.slug ?? null : null,
      nomeEquipe: solicitacao.equipe && typeof solicitacao.equipe === 'object' ? solicitacao.equipe.nome ?? 'Equipe' : 'Equipe',
      nomeLiga: solicitacao.liga && typeof solicitacao.liga === 'object' ? solicitacao.liga.nome ?? 'Liga' : 'Liga',
    })),
    candidatos: (candidatos.docs as unknown as PerfilParaExibicao[]).map(atleta => ({
      id: atleta.id,
      nome: atleta.nomeEsportivo ?? 'Atleta',
      posicoes: atleta.posicoes ?? [],
      modalidade: atleta.modalidade ?? null,
    })),
  };
};

export const convitesPendentesDoAtleta = async (
  payload: Payload,
  contaId: number,
): Promise<Array<{
  id: number;
  nomeEquipe: string;
  nomeLiga: string;
  mensagem?: string | null;
  expiraEm?: string | null;
}>> => {
  const convites = await payload.find({
    collection: 'convites',
    where: { and: [{ conta: { equals: contaId } }, { status: { equals: 'enviado' } }] },
    sort: '-createdAt',
    limit: 20,
    depth: 2,
    overrideAccess: true,
  });

  return (convites.docs as unknown as Array<{
    id: number;
    mensagem?: string | null;
    expiraEm?: string | null;
    equipe?: { nome?: string } | number;
    liga?: { nome?: string } | number;
  }>).map(convite => ({
    id: convite.id,
    mensagem: convite.mensagem ?? null,
    expiraEm: convite.expiraEm ?? null,
    nomeEquipe: convite.equipe && typeof convite.equipe === 'object' ? convite.equipe.nome ?? 'Equipe' : 'Equipe',
    nomeLiga: convite.liga && typeof convite.liga === 'object' ? convite.liga.nome ?? 'Liga' : 'Liga',
  }));
};

export const ehAdminDeLiga = (usuario: { papel?: string | null } | null): boolean =>
  usuario?.papel === 'admin-liga' || usuario?.papel === 'superadmin';