import { origemDoCmsPublica } from './cms-url.ts';

const cms = import.meta.env.CMS_URL;
export { portalDoAtleta } from './portal-url.ts';

export interface EquipeResumo {
  id: number;
  nome: string;
  slug: string;
  modalidade?: string | null;
  categoria?: string | null;
  cidade?: string | null;
  liga?: string | null;
  escudo?: string | null;
  cores?: { primaria?: string | null; secundaria?: string | null } | null;
}

export interface AtletaDaEquipe {
  id: number;
  nomeEsportivo?: string | null;
  slug?: string | null;
  posicoes?: string[] | null;
  selo: 'central' | 'liga' | 'ambos' | null;
  ligaVerificadora?: string | null;
}

export interface JogoDaEquipe {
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

export interface EquipeDetalhe {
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
  liga?: { id: number; nome?: string | null; slug?: string | null } | null;
  elenco: AtletaDaEquipe[];
  jogos: JogoDaEquipe[];
  noticias: NoticiaDaEquipe[];
}

const origem = origemDoCmsPublica;

const urlAbsoluta = (caminho?: string | null): string | null =>
  caminho ? (caminho.startsWith('http') ? caminho : `${origem()}${caminho}`) : null;

const normalizarResumo = (equipe: EquipeResumo): EquipeResumo => ({
  ...equipe,
  escudo: urlAbsoluta(equipe.escudo),
});

export async function listarEquipesPublicas(): Promise<EquipeResumo[]> {
  if (!cms) return [];

  try {
    const resposta = await fetch(new URL('/api/portal/equipes', cms), {
      signal: AbortSignal.timeout(15000),
    });
    if (!resposta.ok) throw new Error(`Equipes responderam ${resposta.status}.`);
    const dados = (await resposta.json()) as { equipes?: EquipeResumo[] };
    return (dados.equipes ?? []).map(normalizarResumo);
  } catch (erro) {
    console.warn('Equipes indisponíveis no build:', erro instanceof Error ? erro.message : erro);
    return [];
  }
}

export async function carregarEquipe(slug: string): Promise<EquipeDetalhe | null> {
  if (!cms) return null;

  try {
    const resposta = await fetch(new URL(`/api/portal/equipes/${encodeURIComponent(slug)}`, cms), {
      signal: AbortSignal.timeout(15000),
    });
    if (!resposta.ok) return null;
    const dados = (await resposta.json()) as {
      equipe?: Omit<EquipeDetalhe, 'escudo' | 'noticias'> & {
        escudo?: string | null;
        noticias?: NoticiaDaEquipe[];
      };
    };
    if (!dados.equipe) return null;

    return {
      ...dados.equipe,
      escudo: urlAbsoluta(dados.equipe.escudo),
      noticias: (dados.equipe.noticias ?? []).map(noticia => ({
        ...noticia,
        foto: urlAbsoluta(noticia.foto),
      })),
    };
  } catch (erro) {
    console.warn(`Equipe ${slug} indisponível no build:`, erro instanceof Error ? erro.message : erro);
    return null;
  }
}

export const equipes = await listarEquipesPublicas();