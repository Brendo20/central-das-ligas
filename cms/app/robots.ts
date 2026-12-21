import type { MetadataRoute } from 'next';
import { urlDoPortal } from '../lib/ambiente';

/**
 * O CMS não deve ser indexado: o conteúdo público vive no portal Astro.
 * Apenas perfis de atleta continuam abertos.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/atleta/'],
        disallow: ['/admin', '/api', '/painel', '/cadastro', '/entrar', '/estatisticas', '/revisao', '/liga', '/mercado'],
      },
    ],
    sitemap: `${urlDoPortal()}/sitemap.xml`,
  };
}