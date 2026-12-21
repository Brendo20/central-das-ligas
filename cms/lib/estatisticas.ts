export type Trilha = 'liga' | 'scout';

export type Selo =
  | 'autodeclarado'
  | 'revisado-pela-liga'
  | 'revisado-pelo-scout'
  | 'revisado-por-ambos'
  | 'em-revisao';

export type DecisaoDeRevisao = 'aprovado' | 'rejeitado' | 'correcao-solicitada';

export interface Metricas {
  jogos?: number | null;
  gols?: number | null;
  assistencias?: number | null;
  defesas?: number | null;
  cartoesAmarelos?: number | null;
  cartoesVermelhos?: number | null;
}

export interface EnvioDeEstatistica {
  id: number | string;
  atleta: number | string | { id: number | string };
  versao: number;
  statusOperacional?: string | null;
  metricas?: Metricas | null;
}

export interface RevisaoDeEstatistica {
  envio: number | string | { id: number | string };
  trilha: Trilha;
  decisao: DecisaoDeRevisao;
  versaoDosDados?: number | null;
  revisadoEm?: string | null;
}

export interface MetricasCalculadas {
  jogos: number;
  gols: number;
  assistencias: number;
  defesas: number;
  cartoesAmarelos: number;
  cartoesVermelhos: number;
}

export interface LinhaDeRanking {
  atleta: number | string;
  selo: Selo;
  metricas: MetricasCalculadas;
  envios: number;
}

const idDe = (valor: unknown): number | string | null => {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'object') return (valor as { id: number | string }).id;
  return valor as number | string;
};

const zero = (): MetricasCalculadas => ({
  jogos: 0,
  gols: 0,
  assistencias: 0,
  defesas: 0,
  cartoesAmarelos: 0,
  cartoesVermelhos: 0,
});

const somar = (base: MetricasCalculadas, extra?: Metricas | null): MetricasCalculadas => ({
  jogos: base.jogos + (extra?.jogos ?? 0),
  gols: base.gols + (extra?.gols ?? 0),
  assistencias: base.assistencias + (extra?.assistencias ?? 0),
  defesas: base.defesas + (extra?.defesas ?? 0),
  cartoesAmarelos: base.cartoesAmarelos + (extra?.cartoesAmarelos ?? 0),
  cartoesVermelhos: base.cartoesVermelhos + (extra?.cartoesVermelhos ?? 0),
});

/** Selo público derivado apenas das trilhas que aprovaram a versão vigente. */
export const calcularSelo = (trilhasAprovadas: Trilha[]): Selo => {
  const liga = trilhasAprovadas.includes('liga');
  const scout = trilhasAprovadas.includes('scout');
  if (liga && scout) return 'revisado-por-ambos';
  if (scout) return 'revisado-pelo-scout';
  if (liga) return 'revisado-pela-liga';
  return 'autodeclarado';
};

/**
 * Consolida envios e revisões em uma linha por envio.
 *
 * Regras:
 * - Só entram revisões da versão vigente do envio.
 * - A revisão mais recente de cada trilha prevalece sobre as anteriores.
 * - Rejeição ou pedido de correção em qualquer trilha tira o envio do ranking.
 * - As duas trilhas nunca somam métricas: o envio é contado uma única vez.
 */
export const consolidarRanking = (
  envios: EnvioDeEstatistica[],
  revisoes: RevisaoDeEstatistica[],
): Array<LinhaDeRanking & { envioOriginal: number | string }> => {
  const porEnvio = new Map<string, RevisaoDeEstatistica[]>();

  for (const revisao of revisoes) {
    const envioId = idDe(revisao.envio);
    if (envioId === null) continue;
    const chave = `${envioId}:${revisao.versaoDosDados ?? 0}`;
    const atual = porEnvio.get(chave) ?? [];
    atual.push(revisao);
    porEnvio.set(chave, atual);
  }

  const linhas: Array<LinhaDeRanking & { envioOriginal: number | string }> = [];

  for (const envio of envios) {
    const chave = `${envio.id}:${envio.versao}`;
    const revisoesDaVersao = porEnvio.get(chave) ?? [];

    const ultimaPorTrilha = new Map<Trilha, RevisaoDeEstatistica>();
    for (const revisao of revisoesDaVersao) {
      const anterior = ultimaPorTrilha.get(revisao.trilha);
      const dataAtual = revisao.revisadoEm ? Date.parse(revisao.revisadoEm) : 0;
      const dataAnterior = anterior?.revisadoEm ? Date.parse(anterior.revisadoEm) : -Infinity;
      if (!anterior || dataAtual >= dataAnterior) ultimaPorTrilha.set(revisao.trilha, revisao);
    }

    const bloqueado = [...ultimaPorTrilha.values()].some(
      revisao => revisao.decisao === 'rejeitado' || revisao.decisao === 'correcao-solicitada',
    );
    if (bloqueado) continue;

    const aprovadas = [...ultimaPorTrilha.values()]
      .filter(revisao => revisao.decisao === 'aprovado')
      .map(revisao => revisao.trilha);

    // Ranking oficial usa apenas estatística verificada.
    if (aprovadas.length === 0) continue;

    const atleta = idDe(envio.atleta);
    if (atleta === null) continue;

    const existente = linhas.find(linha => String(linha.atleta) === String(atleta));

    if (existente) {
      existente.metricas = somar(existente.metricas, envio.metricas);
      existente.envios += 1;
      if (aprovadas.length > 1) existente.selo = 'revisado-por-ambos';
      continue;
    }

    linhas.push({
      atleta,
      selo: calcularSelo(aprovadas),
      metricas: somar(zero(), envio.metricas),
      envios: 1,
      envioOriginal: envio.id,
    });
  }

  return linhas.sort((a, b) => b.metricas.gols - a.metricas.gols || b.metricas.assistencias - a.metricas.assistencias);
};