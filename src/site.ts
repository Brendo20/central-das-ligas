import { lerEnv } from './ambiente.ts';

/** Endereço público do portal, usado em canonical, sitemap e Open Graph. */
export const site = lerEnv('PUBLIC_SITE_URL', 'http://localhost:4321').replace(/\/+$/, '');

export const nomeDoSite = 'Central das Ligas';

export const descricaoPadrao =
  'Notícias, ligas, equipes e ranking verificado do futebol amador. Acompanhe o Fut7 com informação de verdade.';

export const imagemPadrao = `${site}/og-padrao.png`;

/** Garante URL absoluta para metatags (redes sociais exigem domínio completo). */
export const urlAbsoluta = (caminhoOuUrl?: string | null): string => {
  if (!caminhoOuUrl) return imagemPadrao;
  if (/^https?:\/\//i.test(caminhoOuUrl)) return caminhoOuUrl;
  return `${site}${caminhoOuUrl.startsWith('/') ? '' : '/'}${caminhoOuUrl}`;
};

/** Dados institucionais das páginas legais. Sobrescreva por ambiente. */
export const dadosLegais = {
  empresa: lerEnv('PUBLIC_EMPRESA', 'Central das Ligas'),
  cnpj: lerEnv('PUBLIC_CNPJ', 'a informar'),
  contato: lerEnv('PUBLIC_CONTATO', 'contato@centraldasligas.com.br'),
  encarregado: lerEnv('PUBLIC_ENCARREGADO', 'privacidade@centraldasligas.com.br'),
  foro: lerEnv('PUBLIC_FORO', 'comarca da sede da empresa'),
  atualizadoEm: lerEnv('PUBLIC_LEGAL_ATUALIZADO_EM', '18 de dezembro de 2026'),
};
