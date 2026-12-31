import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// Portal em SSR: as páginas consultam o CMS a cada requisição, então conteúdo
// publicado no Payload aparece imediatamente (sem rebuild).
export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: {
    // Usado por `astro dev` / `astro preview`; o adapter Node em produção não
    // aplica esta lista.
    allowedHosts: [
      '.estacaolab.com.br',
      'central-das-ligas-portal-hml',
      'central-das-ligas-portal-prod',
      'centraldasligas.com.br',
      'localhost',
    ],
  },
});
