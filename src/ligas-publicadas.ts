import { ligas as ligasDemo } from './ligas.js';
import { noticias as noticiasDemo } from './noticias.js';

import { origemDoCmsPublica } from './cms-url.ts';

const cms = import.meta.env.CMS_URL;

const urlAbsoluta = (caminho?: string | null): string | null => {
  if (!caminho) return null;
  return caminho.startsWith('http') ? caminho : `${origemDoCmsPublica()}${caminho}`;
};

export interface LigaResumo {
  id: number;
  nome: string;
  slug: string;
  descricao: string | null;
  cidade: string | null;
  escudo: string | null;
  cor: string;
  tabelaUrl: string | null;
  ficticia: boolean;
  totalEquipes: number;
  totalCompeticoes: number;
  totalNoticias: number;
}

export interface EquipeDaLiga {
  id: number;
  nome: string;
  slug: string;
  modalidade: string | null;
  categoria: string | null;
  cidade: string | null;
  escudo: string | null;
  cores: { primaria?: string | null; secundaria?: string | null } | null;
}

export interface NoticiaDaLiga {
  id: number;
  titulo: string;
  slug: string;
  texto: string | null;
  foto: string | null;
  fotoUpload: { url?: string | null } | null;
  foco: {
    desktop?: { x?: number | null; y?: number | null } | null;
    mobile?: { x?: number | null; y?: number | null } | null;
    card?: { x?: number | null; y?: number | null } | null;
  } | null;
  publicadoEm: string | null;
}

export interface CompeticaoDaLiga {
  id: number;
  nome: string;
  slug: string;
  temporada: string;
  formato: string | null;
  tabelaFonte: 'sistema' | 'externa';
  tabelaUrl: string | null;
  faseAtual: string | null;
}

export interface LigaDetalhe extends LigaResumo {
  equipes: EquipeDaLiga[];
  competicoes: CompeticaoDaLiga[];
  noticias: NoticiaDaLiga[];
}

const demoResumo = (): LigaResumo[] =>
  ligasDemo.map((liga, indice) => ({
    id: indice + 1,
    nome: liga.nome,
    slug: liga.slug,
    descricao: null,
    cidade: null,
    escudo: null,
    cor: '#281044',
    tabelaUrl: liga.tabela ?? null,
    ficticia: liga.ficticia === true,
    totalEquipes: 0,
    totalCompeticoes: 0,
    totalNoticias: 0,
  }));

const normalizarLiga = (liga: LigaResumo): LigaResumo => ({
  ...liga,
  escudo: urlAbsoluta(liga.escudo),
  cor: liga.cor || '#281044',
});

const carregarLigas = async (): Promise<LigaResumo[]> => {
  if (!cms) return demoResumo();

  try {
    const resposta = await fetch(new URL('/api/portal/ligas', cms), {
      signal: AbortSignal.timeout(20000),
    });
    if (!resposta.ok) throw new Error(`Ligas responderam ${resposta.status}.`);
    const dados = (await resposta.json()) as { ligas?: LigaResumo[] };
    return (dados.ligas ?? []).map(normalizarLiga);
  } catch (erro) {
    console.warn('Ligas indisponíveis no build:', erro instanceof Error ? erro.message : erro);
    return [];
  }
};

export const ligas = await carregarLigas();

export const carregarLiga = async (slug: string): Promise<LigaDetalhe | null> => {
  if (!cms) {
    const ligaDemo = demoResumo().find(liga => liga.slug === slug);
    if (!ligaDemo) return null;
    return {
      ...ligaDemo,
      equipes: [],
      competicoes: [],
      noticias: noticiasDemo
        .filter(noticia => noticia.ligas?.includes(slug))
        .map((noticia, indice) => ({
          id: indice + 1,
          titulo: noticia.titulo,
          slug: noticia.slug,
          texto: noticia.texto,
          foto: noticia.foto ?? null,
          fotoUpload: null,
          foco: null,
          publicadoEm: null,
        })),
    };
  }

  try {
    const resposta = await fetch(new URL(`/api/portal/ligas/${encodeURIComponent(slug)}`, cms), {
      signal: AbortSignal.timeout(20000),
    });
    if (!resposta.ok) return null;
    const dados = (await resposta.json()) as { liga?: LigaDetalhe };
    const liga = dados.liga;
    if (!liga) return null;

    return {
      ...normalizarLiga(liga),
      equipes: (liga.equipes ?? []).map(equipe => ({
        ...equipe,
        escudo: urlAbsoluta(equipe.escudo),
      })),
      competicoes: liga.competicoes ?? [],
      noticias: liga.noticias ?? [],
    };
  } catch (erro) {
    console.warn(`Liga ${slug} indisponível no build:`, erro instanceof Error ? erro.message : erro);
    return null;
  }
};