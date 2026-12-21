import type { Payload } from 'payload';
import {
  calcularClassificacao,
  type CriterioDeDesempate,
  type EquipeClassificavel,
  type JogoClassificavel,
  type LinhaDaClassificacao,
} from './classificacao';

export interface JogoPublico {
  id: number;
  descricao: string;
  rodada: number | null;
  fase: string | null;
  grupo: string | null;
  mandante: string;
  visitante: string;
  equipeMandanteId: number | null;
  equipeVisitanteId: number | null;
  golsMandante: number | null;
  golsVisitante: number | null;
  vencedorPorWo: 'mandante' | 'visitante' | null;
  status: string;
  dataHora: string | null;
  local: string | null;
}

export interface GrupoPublico {
  nome: string;
  equipes: Array<{ id: number; nome: string }>;
  classificacao: LinhaDaClassificacao[];
}

export interface CompeticaoPublica {
  id: number;
  nome: string;
  slug: string;
  temporada: string;
  tabelaFonte: 'sistema' | 'externa';
  tabelaUrl: string | null;
  faseAtual: string | null;
  formato: string | null;
  descricao: string | null;
  logo: string | null;
  liga: { id: number; nome: string | null; slug: string | null } | null;
  categoria: string | null;
  modalidade: string | null;
  grupos: GrupoPublico[];
  classificacao: LinhaDaClassificacao[];
  jogos: JogoPublico[];
}

const idDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id?: unknown }).id : valor;
  const numero = Number(id);
  return Number.isNaN(numero) ? null : numero;
};

const nomeDe = (valor: unknown): string | null => {
  if (valor && typeof valor === 'object' && 'nome' in valor) {
    return String((valor as { nome?: unknown }).nome ?? '') || null;
  }
  return null;
};

const idDoJogo = (jogo: Record<string, unknown>, campo: string): number | null => idDe(jogo[campo]);

const normalizarGrupo = (valor: unknown): string =>
  String(valor ?? '').trim().toLowerCase();

const criteriosDe = (competicao: Record<string, unknown>): CriterioDeDesempate[] => {
  const lista = Array.isArray(competicao.criteriosDeDesempate) ? competicao.criteriosDeDesempate : [];
  return lista
    .map(item => (item && typeof item === 'object' ? String((item as { criterio?: unknown }).criterio ?? '') : ''))
    .filter((criterio): criterio is CriterioDeDesempate => criterio.length > 0);
};

const pontuacaoDe = (competicao: Record<string, unknown>) => {
  const grupo = competicao.pontuacao && typeof competicao.pontuacao === 'object'
    ? (competicao.pontuacao as { vitoria?: number; empate?: number; derrota?: number })
    : {};
  return {
    pontosVitoria: Number.isFinite(grupo.vitoria) ? Number(grupo.vitoria) : 3,
    pontosEmpate: Number.isFinite(grupo.empate) ? Number(grupo.empate) : 1,
    pontosDerrota: Number.isFinite(grupo.derrota) ? Number(grupo.derrota) : 0,
  };
};

export const mapearJogoPublico = (jogo: Record<string, unknown>): JogoPublico => {
  const mandanteRel = jogo.equipeMandante;
  const visitanteRel = jogo.equipeVisitante;
  const mandanteId = idDe(mandanteRel);
  const visitanteId = idDe(visitanteRel);
  const mandanteNome = nomeDe(mandanteRel) ?? String(jogo.mandante ?? 'Mandante');
  const visitanteNome = nomeDe(visitanteRel) ?? String(jogo.visitante ?? 'Visitante');
  const rodada = Number(jogo.rodada);

  return {
    id: Number(jogo.id),
    descricao: String(jogo.descricao ?? ''),
    rodada: Number.isFinite(rodada) && rodada > 0 ? rodada : null,
    fase: (jogo.fase as string | null) ?? null,
    grupo: (jogo.grupo as string | null) ?? null,
    mandante: mandanteNome,
    visitante: visitanteNome,
    equipeMandanteId: mandanteId,
    equipeVisitanteId: visitanteId,
    golsMandante: jogo.placarMandante === null || jogo.placarMandante === undefined ? null : Number(jogo.placarMandante),
    golsVisitante: jogo.placarVisitante === null || jogo.placarVisitante === undefined ? null : Number(jogo.placarVisitante),
    vencedorPorWo: (jogo.vencedorPorWo as 'mandante' | 'visitante' | null) ?? null,
    status: String(jogo.status ?? 'agendado'),
    dataHora: (jogo.dataHora as string | null) ?? null,
    local: (jogo.local as string | null) ?? null,
  };
};

const jogosClassificaveis = (jogos: JogoPublico[]): JogoClassificavel[] =>
  jogos
    .filter(jogo => jogo.status === 'encerrado' && jogo.equipeMandanteId !== null && jogo.equipeVisitanteId !== null)
    .map(jogo => ({
      mandanteId: jogo.equipeMandanteId as number,
      visitanteId: jogo.equipeVisitanteId as number,
      golsMandante: jogo.golsMandante ?? 0,
      golsVisitante: jogo.golsVisitante ?? 0,
      vencedorPorWo: jogo.vencedorPorWo,
    }));

const montarClassificacao = (
  competicao: Record<string, unknown>,
  jogos: JogoPublico[],
  grupos: Array<{ nome: string; equipes: Array<{ id: number; nome: string }> }>,
): { classificacao: LinhaDaClassificacao[]; grupos: GrupoPublico[] } => {
  const formato = String(competicao.formato ?? 'pontos-corridos');
  const fonte = String(competicao.tabelaFonte ?? 'externa');
  const gruposPublicos = grupos.map(grupo => ({ ...grupo, classificacao: [] as LinhaDaClassificacao[] }));

  if (fonte !== 'sistema' || formato === 'mata-mata') {
    return { classificacao: [], grupos: gruposPublicos };
  }

  const opcoes = { ...pontuacaoDe(competicao), criterios: criteriosDe(competicao) };

  if (formato === 'grupos') {
    const atualizados = gruposPublicos.map(grupo => {
      const chave = normalizarGrupo(grupo.nome);
      const doGrupo = jogos.filter(jogo => normalizarGrupo(jogo.grupo) === chave);
      const equipes: EquipeClassificavel[] = grupo.equipes.map(equipe => ({ id: equipe.id, nome: equipe.nome }));
      return {
        ...grupo,
        classificacao: calcularClassificacao(jogosClassificaveis(doGrupo), equipes, opcoes),
      };
    });
    return { classificacao: [], grupos: atualizados };
  }

  const equipes = new Map<number, string>();
  for (const jogo of jogos) {
    if (jogo.equipeMandanteId) equipes.set(jogo.equipeMandanteId, jogo.mandante);
    if (jogo.equipeVisitanteId) equipes.set(jogo.equipeVisitanteId, jogo.visitante);
  }

  return {
    classificacao: calcularClassificacao(
      jogosClassificaveis(jogos),
      Array.from(equipes, ([id, nome]) => ({ id, nome })),
      opcoes,
    ),
    grupos: gruposPublicos,
  };
};

export const montarCompeticaoPublica = (
  competicao: Record<string, unknown>,
  jogos: JogoPublico[],
): CompeticaoPublica => {
  const liga = competicao.liga && typeof competicao.liga === 'object'
    ? (competicao.liga as { id: number; nome?: string; slug?: string })
    : null;
  const categoria = nomeDe(competicao.categoria);
  const logo = competicao.logo && typeof competicao.logo === 'object'
    ? ((competicao.logo as { url?: string }).url ?? null)
    : null;

  const gruposBrutos = Array.isArray(competicao.grupos) ? competicao.grupos : [];
  const grupos = gruposBrutos.map(item => {
    const registro = item as { nome?: string; equipes?: unknown[] };
    return {
      nome: String(registro.nome ?? 'Grupo'),
      equipes: (registro.equipes ?? [])
        .map(equipe => {
          const id = idDe(equipe);
          const nome = nomeDe(equipe);
          return id && nome ? { id, nome } : null;
        })
        .filter((equipe): equipe is { id: number; nome: string } => equipe !== null),
    };
  });

  const { classificacao, grupos: gruposComTabela } = montarClassificacao(competicao, jogos, grupos);

  return {
    id: Number(competicao.id),
    nome: String(competicao.nome ?? 'Campeonato'),
    slug: String(competicao.slug ?? ''),
    temporada: String(competicao.temporada ?? ''),
    tabelaFonte: String(competicao.tabelaFonte ?? 'externa') === 'sistema' ? 'sistema' : 'externa',
    tabelaUrl: (competicao.tabelaUrl as string | null) ?? null,
    faseAtual: (competicao.faseAtual as string | null) ?? null,
    formato: (competicao.formato as string | null) ?? null,
    descricao: (competicao.descricao as string | null) ?? null,
    logo,
    liga: liga ? { id: liga.id, nome: liga.nome ?? null, slug: liga.slug ?? null } : null,
    categoria,
    modalidade: (competicao.modalidade as string | null) ?? null,
    grupos: gruposComTabela,
    classificacao,
    jogos: jogos.filter(jogo => jogo.status !== 'cancelado').sort((a, b) => {
      const dataA = a.dataHora ? Date.parse(a.dataHora) : Number.MAX_SAFE_INTEGER;
      const dataB = b.dataHora ? Date.parse(b.dataHora) : Number.MAX_SAFE_INTEGER;
      return dataA - dataB;
    }),
  };
};

export const listarCompeticoesPublicas = async (payload: Payload): Promise<CompeticaoPublica[]> => {
  const competicoes = await payload.find({
    collection: 'competicoes',
    where: { ativa: { equals: true } },
    sort: '-temporada',
    limit: 300,
    depth: 2,
    overrideAccess: true,
  });

  if (competicoes.docs.length === 0) return [];

  const ids = competicoes.docs.map(doc => Number(doc.id));
  const jogos = await payload.find({
    collection: 'jogos',
    where: { competicao: { in: ids } },
    sort: 'dataHora',
    limit: 5000,
    depth: 1,
    overrideAccess: true,
  });

  const porCompeticao = new Map<number, JogoPublico[]>();
  for (const jogo of jogos.docs as unknown as Array<Record<string, unknown>>) {
    const competicaoId = idDe(jogo.competicao);
    if (!competicaoId) continue;
    const lista = porCompeticao.get(competicaoId) ?? [];
    lista.push(mapearJogoPublico(jogo));
    porCompeticao.set(competicaoId, lista);
  }

  return (competicoes.docs as unknown as Array<Record<string, unknown>>).map(competicao =>
    montarCompeticaoPublica(competicao, porCompeticao.get(Number(competicao.id)) ?? []),
  );
};

export const detalheDaCompeticao = async (payload: Payload, slug: string): Promise<CompeticaoPublica | null> => {
  const encontrada = await payload.find({
    collection: 'competicoes',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    overrideAccess: true,
  });

  const competicao = encontrada.docs[0] as unknown as Record<string, unknown> | undefined;
  if (!competicao) return null;

  const jogos = await payload.find({
    collection: 'jogos',
    where: { competicao: { equals: Number(competicao.id) } },
    sort: 'dataHora',
    limit: 2000,
    depth: 1,
    overrideAccess: true,
  });

  return montarCompeticaoPublica(competicao, (jogos.docs as unknown as Array<Record<string, unknown>>).map(mapearJogoPublico));
};

export const ROTULOS_DE_FASE_PUBLICOS: Record<string, string> = {
  'pontos-corridos': 'Pontos corridos',
  grupos: 'Fase de grupos',
  oitavas: 'Oitavas de final',
  quartas: 'Quartas de final',
  semifinal: 'Semifinal',
  terceira: 'Disputa de terceiro lugar',
  final: 'Final',
};