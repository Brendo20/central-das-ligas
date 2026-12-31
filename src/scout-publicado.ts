import { origemDoCmsPublica, urlDoCmsInterno } from './cms-url.ts';

const cms = urlDoCmsInterno();

export { portalDoAtleta } from './portal-url.ts';

export interface LinhaDeRankingPublica {
  posicao: number;
  atleta: {
    id: number;
    nomeEsportivo?: string | null;
    slug?: string | null;
    modalidade?: string | null;
  } | null;
  selo: string;
  metricas: {
    jogos: number;
    gols: number;
    assistencias: number;
    defesas: number;
    cartoesAmarelos: number;
    cartoesVermelhos: number;
  };
  envios: number;
}

export interface AtletaPublico {
  id: number;
  nomeEsportivo?: string | null;
  slug?: string | null;
  modalidade?: string | null;
  posicoes?: string[] | null;
  categoria?: string | null;
  foto?: string | null;
}

export interface DestaquePublico {
  atleta: AtletaPublico;
  curtidas: number;
}

interface RankingPublico {
  linhas: LinhaDeRankingPublica[];
  atualizadoEm: string | null;
  fonte: 'cms' | 'sem-cms' | 'indisponivel';
}

interface DestaquesPublicos {
  lista: DestaquePublico[];
  fonte: 'cms' | 'sem-cms' | 'indisponivel';
}

const origemDoCms = origemDoCmsPublica;

const comFotoAbsoluta = (atleta: AtletaPublico): AtletaPublico => ({
  ...atleta,
  foto: atleta.foto
    ? atleta.foto.startsWith('http')
      ? atleta.foto
      : `${origemDoCms()}${atleta.foto}`
    : null,
});

async function carregarRanking(): Promise<RankingPublico> {
  if (!cms) return { linhas: [], atualizadoEm: null, fonte: 'sem-cms' };

  try {
    const resposta = await fetch(new URL('/api/ranking', cms), { signal: AbortSignal.timeout(10000) });
    if (!resposta.ok) throw new Error(`Ranking respondeu ${resposta.status}.`);
    const dados = (await resposta.json()) as { linhas?: LinhaDeRankingPublica[]; atualizadoEm?: string };
    return { linhas: dados.linhas ?? [], atualizadoEm: dados.atualizadoEm ?? null, fonte: 'cms' };
  } catch (erro) {
    console.warn('Ranking indisponível no build:', erro instanceof Error ? erro.message : erro);
    return { linhas: [], atualizadoEm: null, fonte: 'indisponivel' };
  }
}

async function carregarDestaques(): Promise<DestaquesPublicos> {
  if (!cms) return { lista: [], fonte: 'sem-cms' };

  try {
    const resposta = await fetch(new URL('/api/destaques', cms), { signal: AbortSignal.timeout(10000) });
    if (!resposta.ok) throw new Error(`Destaques respondeu ${resposta.status}.`);
    const dados = (await resposta.json()) as { destaques?: DestaquePublico[] };
    return {
      lista: (dados.destaques ?? []).map(item => ({ ...item, atleta: comFotoAbsoluta(item.atleta) })),
      fonte: 'cms',
    };
  } catch (erro) {
    console.warn('Destaques indisponíveis no build:', erro instanceof Error ? erro.message : erro);
    return { lista: [], fonte: 'indisponivel' };
  }
}

export interface AtletaDaBusca {
  id: number;
  nome: string;
  slug: string | null;
  modalidade: string | null;
  posicoes: string[];
  categoria: string | null;
  selo: 'central' | 'liga' | 'ambos' | null;
  ligaVerificadora: string | null;
  equipe: string | null;
  liga: string | null;
  foto: string | null;
}

interface AtletasDaBusca {
  lista: AtletaDaBusca[];
  fonte: 'cms' | 'sem-cms' | 'indisponivel';
}

async function carregarAtletas(): Promise<AtletasDaBusca> {
  if (!cms) return { lista: [], fonte: 'sem-cms' };

  try {
    const resposta = await fetch(new URL('/api/portal/atletas', cms), { signal: AbortSignal.timeout(15000) });
    if (!resposta.ok) throw new Error(`Atletas responderam ${resposta.status}.`);
    const dados = (await resposta.json()) as { atletas?: AtletaDaBusca[] };
    return {
      lista: (dados.atletas ?? []).map(atleta => ({
        ...atleta,
        foto: atleta.foto
          ? atleta.foto.startsWith('http') ? atleta.foto : `${origemDoCms()}${atleta.foto}`
          : null,
      })),
      fonte: 'cms',
    };
  } catch (erro) {
    console.warn('Atletas indisponíveis no build:', erro instanceof Error ? erro.message : erro);
    return { lista: [], fonte: 'indisponivel' };
  }
}

export const carregarScout = async () => {
  const [ranking, destaques, atletasDaBusca] = await Promise.all([
    carregarRanking(),
    carregarDestaques(),
    carregarAtletas(),
  ]);
  return { ranking, destaques, atletasDaBusca };
};