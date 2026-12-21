import type { Payload } from 'payload';
import { idsDasLigasDoUsuario, type UsuarioDeLiga } from './liga-admin';
import {
  mapearJogoPublico,
  montarCompeticaoPublica,
  type CompeticaoPublica,
  type JogoPublico,
} from './competicao-publica';

export interface ResumoDeCampeonato {
  id: number;
  nome: string;
  slug: string;
  temporada: string;
  formato: string;
  tabelaFonte: string;
  ativa: boolean;
  nomeLiga: string;
  jogos: number;
  encerrados: number;
}

export interface CampeonatoParaGestao {
  id: number;
  nome: string;
  slug: string;
  temporada: string;
  formato: string;
  tabelaFonte: 'sistema' | 'externa';
  tabelaUrl: string | null;
  faseAtual: string | null;
  descricao: string | null;
  ativa: boolean;
  ligaId: number;
  nomeLiga: string;
  modalidade: string | null;
  categoriaNome: string | null;
  pontuacao: { vitoria: number; empate: number; derrota: number };
  grupos: Array<{ indice: number; nome: string; equipes: Array<{ id: number; nome: string }> }>;
  equipes: Array<{ id: number; nome: string }>;
  jogos: JogoPublico[];
  publica: CompeticaoPublica;
}

const idDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id?: unknown }).id : valor;
  const numero = Number(id);
  return Number.isNaN(numero) ? null : numero;
};

const nomeDe = (valor: unknown): string | null =>
  valor && typeof valor === 'object' && 'nome' in valor
    ? String((valor as { nome?: unknown }).nome ?? '') || null
    : null;

export const podeGerenciarLiga = (usuario: UsuarioDeLiga, ligaId: number): boolean =>
  usuario.papel === 'superadmin' || idsDasLigasDoUsuario(usuario).includes(ligaId);

export const listarCampeonatosParaGestao = async (
  payload: Payload,
  usuario: UsuarioDeLiga,
): Promise<ResumoDeCampeonato[]> => {
  const superadmin = usuario.papel === 'superadmin';
  const ids = idsDasLigasDoUsuario(usuario);
  if (!superadmin && ids.length === 0) return [];

  const competicoes = await payload.find({
    collection: 'competicoes',
    where: superadmin ? {} : { liga: { in: ids } },
    sort: '-temporada',
    limit: 300,
    depth: 1,
    overrideAccess: true,
  });

  if (competicoes.docs.length === 0) return [];

  const idsDasCompeticoes = competicoes.docs.map(doc => Number(doc.id));
  const jogos = await payload.find({
    collection: 'jogos',
    where: { competicao: { in: idsDasCompeticoes } },
    limit: 5000,
    depth: 0,
    overrideAccess: true,
  });

  const contagem = new Map<number, { jogos: number; encerrados: number }>();
  for (const jogo of jogos.docs as unknown as Array<Record<string, unknown>>) {
    const competicaoId = idDe(jogo.competicao);
    if (!competicaoId) continue;
    const atual = contagem.get(competicaoId) ?? { jogos: 0, encerrados: 0 };
    atual.jogos += 1;
    if (jogo.status === 'encerrado') atual.encerrados += 1;
    contagem.set(competicaoId, atual);
  }

  return (competicoes.docs as unknown as Array<Record<string, unknown>>).map(competicao => {
    const id = Number(competicao.id);
    const numeros = contagem.get(id) ?? { jogos: 0, encerrados: 0 };
    return {
      id,
      nome: String(competicao.nome ?? 'Campeonato'),
      slug: String(competicao.slug ?? ''),
      temporada: String(competicao.temporada ?? ''),
      formato: String(competicao.formato ?? 'pontos-corridos'),
      tabelaFonte: String(competicao.tabelaFonte ?? 'externa'),
      ativa: competicao.ativa === true,
      nomeLiga: nomeDe(competicao.liga) ?? 'Liga',
      jogos: numeros.jogos,
      encerrados: numeros.encerrados,
    };
  });
};

export const carregarCampeonatoParaGestao = async (
  payload: Payload,
  usuario: UsuarioDeLiga,
  id: number,
): Promise<CampeonatoParaGestao | null> => {
  let competicao: Record<string, unknown>;
  try {
    competicao = (await payload.findByID({
      collection: 'competicoes',
      id,
      depth: 2,
      overrideAccess: true,
    })) as unknown as Record<string, unknown>;
  } catch {
    return null;
  }

  const ligaId = idDe(competicao.liga);
  if (!ligaId || !podeGerenciarLiga(usuario, ligaId)) return null;

  const [equipes, jogos] = await Promise.all([
    payload.find({
      collection: 'equipes',
      where: { liga: { equals: ligaId } },
      sort: 'nome',
      limit: 200,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'jogos',
      where: { competicao: { equals: id } },
      sort: 'dataHora',
      limit: 2000,
      depth: 1,
      overrideAccess: true,
    }),
  ]);

  const jogosPublicos = (jogos.docs as unknown as Array<Record<string, unknown>>).map(mapearJogoPublico);
  const publica = montarCompeticaoPublica(competicao, jogosPublicos);

  const pontuacao = competicao.pontuacao && typeof competicao.pontuacao === 'object'
    ? (competicao.pontuacao as { vitoria?: number; empate?: number; derrota?: number })
    : {};

  const gruposBrutos = Array.isArray(competicao.grupos) ? competicao.grupos : [];

  return {
    id,
    nome: publica.nome,
    slug: publica.slug,
    temporada: publica.temporada,
    formato: publica.formato ?? 'pontos-corridos',
    tabelaFonte: publica.tabelaFonte,
    tabelaUrl: publica.tabelaUrl,
    faseAtual: publica.faseAtual,
    descricao: publica.descricao,
    ativa: competicao.ativa === true,
    ligaId,
    nomeLiga: publica.liga?.nome ?? 'Liga',
    modalidade: publica.modalidade,
    categoriaNome: publica.categoria,
    pontuacao: {
      vitoria: Number.isFinite(pontuacao.vitoria) ? Number(pontuacao.vitoria) : 3,
      empate: Number.isFinite(pontuacao.empate) ? Number(pontuacao.empate) : 1,
      derrota: Number.isFinite(pontuacao.derrota) ? Number(pontuacao.derrota) : 0,
    },
    grupos: gruposBrutos.map((item, indice) => {
      const registro = item as { nome?: string; equipes?: unknown[] };
      return {
        indice,
        nome: String(registro.nome ?? `Grupo ${indice + 1}`),
        equipes: (registro.equipes ?? [])
          .map(equipe => {
            const equipeId = idDe(equipe);
            const nome = nomeDe(equipe);
            return equipeId && nome ? { id: equipeId, nome } : null;
          })
          .filter((equipe): equipe is { id: number; nome: string } => equipe !== null),
      };
    }),
    equipes: (equipes.docs as unknown as Array<{ id: number; nome: string }>).map(equipe => ({
      id: Number(equipe.id),
      nome: equipe.nome,
    })),
    jogos: jogosPublicos,
    publica,
  };
};