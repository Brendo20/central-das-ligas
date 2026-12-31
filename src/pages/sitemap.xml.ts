import type { APIRoute } from 'astro';
import { carregarLigas } from '../ligas-publicadas.ts';
import { carregarNoticias } from '../noticias-publicadas.js';
import { listarEquipesPublicas } from '../equipes-publicadas.ts';
import { listarTabelasPublicas } from '../tabelas-publicadas.ts';
import { site } from '../site.ts';

interface Entrada {
  url: string;
  lastmod?: string;
  changefreq?: 'daily' | 'weekly' | 'monthly';
  priority?: number;
}

const escapar = (valor: string): string =>
  valor.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = async () => {
  const [ligas, noticias, equipes, tabelas] = await Promise.all([
    carregarLigas(),
    carregarNoticias(),
    listarEquipesPublicas(),
    listarTabelasPublicas(),
  ]);

  const entradas: Entrada[] = [
    { url: '/', changefreq: 'daily', priority: 1 },
    { url: '/ligas/', changefreq: 'weekly', priority: 0.9 },
    { url: '/equipes/', changefreq: 'weekly', priority: 0.9 },
    { url: '/tabelas/', changefreq: 'weekly', priority: 0.9 },
    { url: '/scout/', changefreq: 'daily', priority: 0.8 },
    { url: '/minha-liga/', changefreq: 'monthly', priority: 0.5 },
    { url: '/termos/', changefreq: 'monthly', priority: 0.2 },
    { url: '/privacidade/', changefreq: 'monthly', priority: 0.2 },
    { url: '/cookies/', changefreq: 'monthly', priority: 0.2 },
  ];

  for (const liga of ligas) {
    entradas.push({ url: `/ligas/${liga.slug}/`, changefreq: 'weekly', priority: 0.7 });
  }

  for (const noticia of noticias) {
    entradas.push({
      url: `/materias/${noticia.slug}/`,
      lastmod: noticia.updatedAt ?? noticia.createdAt ?? undefined,
      changefreq: 'monthly',
      priority: 0.8,
    });
  }

  for (const equipe of equipes) {
    entradas.push({ url: `/equipes/${equipe.slug}/`, changefreq: 'weekly', priority: 0.7 });
  }

  for (const tabela of tabelas) {
    entradas.push({ url: `/tabelas/${tabela.slug}/`, changefreq: 'weekly', priority: 0.6 });
  }

  const corpo = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entradas
  .map(entrada => {
    const partes = [`    <loc>${escapar(`${site}${entrada.url}`)}</loc>`];
    if (entrada.lastmod) {
      const data = new Date(entrada.lastmod);
      if (!Number.isNaN(data.getTime())) partes.push(`    <lastmod>${data.toISOString()}</lastmod>`);
    }
    if (entrada.changefreq) partes.push(`    <changefreq>${entrada.changefreq}</changefreq>`);
    if (entrada.priority !== undefined) partes.push(`    <priority>${entrada.priority.toFixed(1)}</priority>`);
    return `  <url>\n${partes.join('\n')}\n  </url>`;
  })
  .join('\n')}
</urlset>
`;

  return new Response(corpo, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
    },
  });
};
