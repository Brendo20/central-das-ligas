export const REGRA_DE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const validarSlug = (valor?: string | null): true | string =>
  (typeof valor === 'string' && REGRA_DE_SLUG.test(valor)) || 'Use letras minúsculas, números e hífens.';

export const validarUrl = (valor?: string | null): true | string => {
  if (!valor) return true;
  try {
    const url = new URL(valor);
    return ['http:', 'https:'].includes(url.protocol) || 'Use um endereço HTTP ou HTTPS.';
  } catch {
    return 'Informe uma URL válida.';
  }
};

/** Converte o retorno de um campo de URL em erro legível no painel. */
export const normalizarUrl = (valor?: string | null): string | null =>
  valor && valor.trim().length > 0 ? valor.trim() : null;