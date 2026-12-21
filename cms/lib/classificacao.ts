/**
 * Cálculo de classificação de campeonatos.
 *
 * Função pura: recebe jogos já normalizados e devolve a tabela ordenada.
 * Serve pontos corridos (uma tabela), grupos (uma tabela por grupo) e
 * mata-mata (a tabela não é usada; os confrontos vêm dos jogos).
 */

export type CriterioDeDesempate =
  | 'vitorias'
  | 'saldo-gols'
  | 'gols-pro'
  | 'menos-derrotas'
  | 'confronto-direto';

export interface JogoClassificavel {
  mandanteId: number;
  visitanteId: number;
  golsMandante: number;
  golsVisitante: number;
  /** W.O. define placar 3×0 para o vencedor, independentemente dos gols lançados. */
  vencedorPorWo?: 'mandante' | 'visitante' | null;
}

export interface EquipeClassificavel {
  id: number;
  nome: string;
}

export interface LinhaDaClassificacao {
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

export interface OpcoesDaClassificacao {
  pontosVitoria?: number;
  pontosEmpate?: number;
  pontosDerrota?: number;
  criterios?: CriterioDeDesempate[];
}

export const CRITERIOS_PADRAO: CriterioDeDesempate[] = [
  'vitorias',
  'saldo-gols',
  'gols-pro',
  'confronto-direto',
];

export const ROTULOS_DE_CRITERIO: Record<CriterioDeDesempate, string> = {
  vitorias: 'Vitórias',
  'saldo-gols': 'Saldo de gols',
  'gols-pro': 'Gols pró',
  'menos-derrotas': 'Menos derrotas',
  'confronto-direto': 'Confronto direto',
};

const normalizar = (jogo: JogoClassificavel) => {
  if (!Number.isFinite(jogo.mandanteId) || !Number.isFinite(jogo.visitanteId)) return null;
  if (jogo.mandanteId === jogo.visitanteId) return null;

  if (jogo.vencedorPorWo === 'mandante') {
    return { mandanteId: jogo.mandanteId, visitanteId: jogo.visitanteId, golsMandante: 3, golsVisitante: 0 };
  }
  if (jogo.vencedorPorWo === 'visitante') {
    return { mandanteId: jogo.mandanteId, visitanteId: jogo.visitanteId, golsMandante: 0, golsVisitante: 3 };
  }

  if (!Number.isFinite(jogo.golsMandante) || !Number.isFinite(jogo.golsVisitante)) return null;
  if (jogo.golsMandante < 0 || jogo.golsVisitante < 0) return null;

  return jogo;
};

export const calcularClassificacao = (
  jogos: JogoClassificavel[],
  equipes: EquipeClassificavel[],
  opcoes: OpcoesDaClassificacao = {},
): LinhaDaClassificacao[] => {
  const pontosVitoria = opcoes.pontosVitoria ?? 3;
  const pontosEmpate = opcoes.pontosEmpate ?? 1;
  const pontosDerrota = opcoes.pontosDerrota ?? 0;
  const criterios = opcoes.criterios?.length ? opcoes.criterios : CRITERIOS_PADRAO;

  const nomes = new Map<number, string>(equipes.map(equipe => [equipe.id, equipe.nome]));
  const tabela = new Map<number, LinhaDaClassificacao>();

  const garantir = (equipeId: number): LinhaDaClassificacao => {
    const existente = tabela.get(equipeId);
    if (existente) return existente;
    const linha: LinhaDaClassificacao = {
      posicao: 0,
      equipeId,
      nome: nomes.get(equipeId) ?? `Equipe ${equipeId}`,
      pontos: 0,
      jogos: 0,
      vitorias: 0,
      empates: 0,
      derrotas: 0,
      golsPro: 0,
      golsContra: 0,
      saldo: 0,
      aproveitamento: 0,
    };
    tabela.set(equipeId, linha);
    return linha;
  };

  for (const equipe of equipes) garantir(equipe.id);

  const validos = jogos.map(normalizar).filter((jogo): jogo is NonNullable<typeof jogo> => jogo !== null);

  for (const jogo of validos) {
    const mandante = garantir(jogo.mandanteId);
    const visitante = garantir(jogo.visitanteId);

    mandante.jogos += 1;
    visitante.jogos += 1;
    mandante.golsPro += jogo.golsMandante;
    mandante.golsContra += jogo.golsVisitante;
    visitante.golsPro += jogo.golsVisitante;
    visitante.golsContra += jogo.golsMandante;

    if (jogo.golsMandante > jogo.golsVisitante) {
      mandante.vitorias += 1;
      mandante.pontos += pontosVitoria;
      visitante.derrotas += 1;
      visitante.pontos += pontosDerrota;
    } else if (jogo.golsMandante < jogo.golsVisitante) {
      visitante.vitorias += 1;
      visitante.pontos += pontosVitoria;
      mandante.derrotas += 1;
      mandante.pontos += pontosDerrota;
    } else {
      mandante.empates += 1;
      visitante.empates += 1;
      mandante.pontos += pontosEmpate;
      visitante.pontos += pontosEmpate;
    }
  }

  for (const linha of tabela.values()) {
    linha.saldo = linha.golsPro - linha.golsContra;
    linha.aproveitamento = linha.jogos === 0
      ? 0
      : Math.round((linha.pontos / (linha.jogos * pontosVitoria)) * 1000) / 10;
  }

  // Confronto direto: pontos conquistados apenas nos jogos entre equipes que
  // terminaram com a mesma pontuação. Evita depender da ordem do array.
  const pontosNoConfronto = new Map<number, number>();
  const porPontuacao = new Map<number, number[]>();
  for (const linha of tabela.values()) {
    const grupo = porPontuacao.get(linha.pontos) ?? [];
    grupo.push(linha.equipeId);
    porPontuacao.set(linha.pontos, grupo);
  }
  if (criterios.includes('confronto-direto')) {
    for (const grupo of porPontuacao.values()) {
      if (grupo.length < 2) continue;
      const membros = new Set(grupo);
      for (const jogo of validos) {
        if (!membros.has(jogo.mandanteId) || !membros.has(jogo.visitanteId)) continue;
        const atualMandante = pontosNoConfronto.get(jogo.mandanteId) ?? 0;
        const atualVisitante = pontosNoConfronto.get(jogo.visitanteId) ?? 0;
        if (jogo.golsMandante > jogo.golsVisitante) {
          pontosNoConfronto.set(jogo.mandanteId, atualMandante + pontosVitoria);
          pontosNoConfronto.set(jogo.visitanteId, atualVisitante + pontosDerrota);
        } else if (jogo.golsMandante < jogo.golsVisitante) {
          pontosNoConfronto.set(jogo.mandanteId, atualMandante + pontosDerrota);
          pontosNoConfronto.set(jogo.visitanteId, atualVisitante + pontosVitoria);
        } else {
          pontosNoConfronto.set(jogo.mandanteId, atualMandante + pontosEmpate);
          pontosNoConfronto.set(jogo.visitanteId, atualVisitante + pontosEmpate);
        }
      }
    }
  }

  const comparar = (a: LinhaDaClassificacao, b: LinhaDaClassificacao): number => {
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;

    for (const criterio of criterios) {
      let diferenca = 0;
      switch (criterio) {
        case 'vitorias':
          diferenca = b.vitorias - a.vitorias;
          break;
        case 'saldo-gols':
          diferenca = b.saldo - a.saldo;
          break;
        case 'gols-pro':
          diferenca = b.golsPro - a.golsPro;
          break;
        case 'menos-derrotas':
          diferenca = a.derrotas - b.derrotas;
          break;
        case 'confronto-direto':
          diferenca = (pontosNoConfronto.get(b.equipeId) ?? 0) - (pontosNoConfronto.get(a.equipeId) ?? 0);
          break;
      }
      if (diferenca !== 0) return diferenca;
    }

    return a.nome.localeCompare(b.nome, 'pt-BR');
  };

  return Array.from(tabela.values())
    .sort(comparar)
    .map((linha, indice) => ({ ...linha, posicao: indice + 1 }));
};