/**
 * Lê variáveis de ambiente em tempo de execução (SSR).
 * Em produção o container recebe as variáveis via Docker Compose; no build
 * elas não são congeladas no bundle.
 */
type Ambiente = Record<string, string | undefined>;

const ambienteAtual = (): Ambiente => {
  const doProcesso = (globalThis as { process?: { env?: Ambiente } }).process?.env;
  if (doProcesso) return doProcesso;
  return (import.meta.env ?? {}) as unknown as Ambiente;
};

export const lerEnv = (chave: string, padrao = ''): string => {
  const valor = ambienteAtual()[chave];
  return typeof valor === 'string' && valor.length > 0 ? valor : padrao;
};
