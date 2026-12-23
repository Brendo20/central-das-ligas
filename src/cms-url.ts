/**
 * Origem pública do CMS usada em URLs de imagens no HTML.
 *
 * `CMS_URL` é usado nas chamadas de build (pode apontar para um hostname
 * interno, ex.: http://cms:3000 no Docker). `PUBLIC_CMS_URL` é o endereço que
 * o navegador do visitante enxerga (ex.: http://ip-da-vm:3000). Sem
 * `PUBLIC_CMS_URL`, cai para `CMS_URL`.
 */
const urlPublica = (import.meta.env.PUBLIC_CMS_URL ?? import.meta.env.CMS_URL ?? '').replace(/\/+$/, '');

export const origemDoCmsPublica = (): string => {
  if (!urlPublica) return '';
  try {
    return new URL(urlPublica).origin;
  } catch {
    return '';
  }
};