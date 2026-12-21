/** Endereço público do portal, usado em canonical, sitemap e Open Graph. */
export const site = (import.meta.env.PUBLIC_SITE_URL ?? 'http://localhost:4321').replace(/\/+$/, '');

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
  empresa: import.meta.env.PUBLIC_EMPRESA ?? 'Central das Ligas',
  cnpj: import.meta.env.PUBLIC_CNPJ ?? 'a informar',
  contato: import.meta.env.PUBLIC_CONTATO ?? 'contato@centraldasligas.com.br',
  encarregado: import.meta.env.PUBLIC_ENCARREGADO ?? 'privacidade@centraldasligas.com.br',
  foro: import.meta.env.PUBLIC_FORO ?? 'comarca da sede da empresa',
  atualizadoEm: import.meta.env.PUBLIC_LEGAL_ATUALIZADO_EM ?? '18 de dezembro de 2026',
};