import { defineConfig } from 'astro/config';

// O `astro preview` usa o verificador de Host do Vite. Sem esta lista, o
// container atrás do Caddy recebe 403 ("Blocked request. This host is not allowed").
const hostPublico = (() => {
  try {
    return process.env.PUBLIC_SITE_URL ? new URL(process.env.PUBLIC_SITE_URL).hostname : '';
  } catch {
    return '';
  }
})();

export default defineConfig({
  server: {
    allowedHosts: [
      '.estacaolab.com.br',
      'central-das-ligas-portal-hml',
      'central-das-ligas-portal-prod',
      ...(hostPublico ? [hostPublico] : []),
    ],
  },
});
