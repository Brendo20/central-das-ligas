import { origemDoCmsPublica, urlDoCmsInterno } from './cms-url.ts';

const cms = urlDoCmsInterno();

export interface LinhaClassificacaoPublica {
  posicao: number;
  equipeId: number;
  nome: string;
  pontos: number;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  saldo: number;
  aproveitamento: number;
}

export interface GrupoPublico {
  nome: string;
  equipes: Array<{ id: number; nome: string }>;
  classificacao: LinhaClassificacaoPublica[];
}

export interface JogoPublico {
  id: number;
  descricao: string;
  rodada: number | null;
  fase: string | null;
  grupo: string | null;
  mandante: string;
  visitante: string;
  golsMandante: number | null;
  golsVisitante: number | null;
  vencedorPorWo: 'mandante' | 'visitante' | null;
  status: string;
  dataHora: string | null;
  local: string | null;
}

export interface TabelaPublica {
  id: number;
  nome: string;
  slug: string;
  temporada: string;
  tabelaUrl: string | null;
  tabelaFonte: 'sistema' | 'externa';
  faseAtual: string | null;
  formato: string | null;
  descricao: string | null;
  logo: string | null;
  liga: { id: number; nome?: string | null; slug?: string | null } | null;
  categoria: string | null;
  modalidade: string | null;
  grupos: GrupoPublico[];
  classificacao: LinhaClassificacaoPublica[];
  jogos: JogoPublico[];
}

const urlAbsoluta = (caminho?: string | null): string | null =>
  caminho ? (caminho.startsWith('http') ? caminho : `${origemDoCmsPublica()}${caminho}`) : null;

const normalizarTabela = (competicao: TabelaPublica): TabelaPublica => ({
  ...competicao,
  logo: urlAbsoluta(competicao.logo),
  grupos: competicao.grupos ?? [],
  classificacao: competicao.classificacao ?? [],
  jogos: competicao.jogos ?? [],
});

const doPortal = async (): Promise<TabelaPublica[] | null> => {
  if (!cms) return null;

  try {
    const url = new URL('/api/portal/competicoes', cms);
    const resposta = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!resposta.ok) throw new Error(`Competições responderam ${resposta.status}.`);
    const dados = (await resposta.json()) as { competicoes?: TabelaPublica[] };
    if (!Array.isArray(dados.competicoes)) throw new Error('Resposta sem lista de competições.');

    return dados.competicoes.map(normalizarTabela);
  } catch (erro) {
    console.warn('Classificação no sistema indisponível, tentando rota antiga:', erro instanceof Error ? erro.message : erro);
    return null;
  }
};

/** Compatibilidade com uma API anterior, que só devolvia o link oficial. */
const daApiAntiga = async (): Promise<TabelaPublica[]> => {
  if (!cms) return [];

  const url = new URL('/api/competicoes', cms);
  url.searchParams.set('where[ativa][equals]', 'true');
  url.searchParams.set('depth', '2');
  url.searchParams.set('limit', '300');
  url.searchParams.set('sort', '-temporada');

  const resposta = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!resposta.ok) throw new Error(`Competições responderam ${resposta.status}.`);
  const dados = (await resposta.json()) as { docs?: Array<Record<string, unknown>> };

  return (dados.docs ?? []).map(registro => {
    const liga = registro.liga && typeof registro.liga === 'object' ? registro.liga as { id: number; nome?: string; slug?: string } : null;
    const categoria = registro.categoria && typeof registro.categoria === 'object' ? registro.categoria as { nome?: string } : null;
    const logo = registro.logo && typeof registro.logo === 'object' ? registro.logo as { url?: string } : null;

    return {
      id: Number(registro.id),
      nome: String(registro.nome ?? 'Campeonato'),
      slug: String(registro.slug ?? ''),
      temporada: String(registro.temporada ?? ''),
      tabelaUrl: (registro.tabelaUrl as string | null) ?? null,
      tabelaFonte: 'externa' as const,
      faseAtual: (registro.faseAtual as string | null) ?? null,
      formato: (registro.formato as string | null) ?? null,
      descricao: (registro.descricao as string | null) ?? null,
      logo: urlAbsoluta(logo?.url),
      liga: liga ? { id: liga.id, nome: liga.nome ?? null, slug: liga.slug ?? null } : null,
      categoria: categoria?.nome ?? null,
      modalidade: (registro.modalidade as string | null) ?? null,
      grupos: [],
      classificacao: [],
      jogos: [],
    } satisfies TabelaPublica;
  });
};

const lista = async (): Promise<TabelaPublica[]> => {
  try {
    return (await doPortal()) ?? (await daApiAntiga());
  } catch (erro) {
    console.warn('Tabelas indisponíveis no build:', erro instanceof Error ? erro.message : erro);
    return [];
  }
};

export const listarTabelasPublicas = (): Promise<TabelaPublica[]> => lista();

export const carregarTabela = async (slug: string): Promise<TabelaPublica | null> => {
  if (!cms) return null;

  try {
    const resposta = await fetch(new URL(`/api/portal/competicoes/${encodeURIComponent(slug)}`, cms), {
      signal: AbortSignal.timeout(20000),
    });
    if (!resposta.ok) return null;
    const dados = (await resposta.json()) as { competicao?: TabelaPublica };
    return dados.competicao ? normalizarTabela(dados.competicao) : null;
  } catch (erro) {
    console.warn(`Competição ${slug} indisponível no CMS:`, erro instanceof Error ? erro.message : erro);
    return null;
  }
};

export const rotuloDoFormato: Record<string, string> = {
  'pontos-corridos': 'Pontos corridos',
  'mata-mata': 'Mata-mata',
  grupos: 'Grupos + mata-mata',
};

export const rotuloDaFase: Record<string, string> = {
  'pontos-corridos': 'Pontos corridos',
  grupos: 'Fase de grupos',
  oitavas: 'Oitavas de final',
  quartas: 'Quartas de final',
  semifinal: 'Semifinal',
  terceira: 'Disputa de terceiro lugar',
  final: 'Final',
};