import { noticias as demonstracao } from './noticias.js';
import { urlDoCmsInterno } from './cms-url.ts';

/** Busca todas as notícias publicadas no CMS (SSR: consultado a cada requisição). */
export async function carregarNoticias() {
  const cms = urlDoCmsInterno();
  if (!cms) return demonstracao;

  try {
    const url = new URL('/api/noticias', cms);
    url.searchParams.set('sort', '-createdAt');
    url.searchParams.set('where[_status][equals]', 'published');
    url.searchParams.set('depth', '2');
    const noticias = [];
    for (let page = 1; ; page++) {
      url.searchParams.set('page', String(page));
      const resposta = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!resposta.ok) throw new Error(`Falha ao consultar notícias do Payload (${resposta.status}).`);
      const dados = await resposta.json();
      noticias.push(...(dados.docs ?? []));
      if (!dados.hasNextPage) return noticias;
    }
  } catch (erro) {
    console.error('Notícias indisponíveis no CMS:', erro instanceof Error ? erro.message : erro);
    return [];
  }
}

/** Busca uma notícia publicada pelo slug. */
export async function carregarNoticia(slug) {
  const cms = urlDoCmsInterno();
  if (!cms) return demonstracao.find(noticia => noticia.slug === slug) ?? null;

  try {
    const url = new URL('/api/noticias', cms);
    url.searchParams.set('where[slug][equals]', slug);
    url.searchParams.set('where[_status][equals]', 'published');
    url.searchParams.set('depth', '2');
    url.searchParams.set('limit', '1');
    const resposta = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!resposta.ok) throw new Error(`Falha ao consultar notícia do Payload (${resposta.status}).`);
    const dados = await resposta.json();
    return dados.docs?.[0] ?? null;
  } catch (erro) {
    console.error(`Notícia ${slug} indisponível no CMS:`, erro instanceof Error ? erro.message : erro);
    return null;
  }
}
