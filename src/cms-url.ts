import { lerEnv } from './ambiente.ts';

/**
 * Origem pública do CMS usada em URLs de imagens no HTML.
 *
 * `CMS_URL` é usado nas chamadas do servidor (SSR) e pode apontar para um
 * hostname interno (ex.: http://cms:3000 no Docker). `PUBLIC_CMS_URL` é o
 * endereço que o navegador do visitante enxerga. Sem `PUBLIC_CMS_URL`, cai
 * para `CMS_URL`.
 */
const semBarraFinal = (valor: string): string => valor.replace(/\/+$/, '');

export const urlDoCmsInterno = (): string => semBarraFinal(lerEnv('CMS_URL'));

export const origemDoCmsPublica = (): string => {
  const urlPublica = semBarraFinal(lerEnv('PUBLIC_CMS_URL') || lerEnv('CMS_URL'));
  if (!urlPublica) return '';
  try {
    return new URL(urlPublica).origin;
  } catch {
    return '';
  }
};
