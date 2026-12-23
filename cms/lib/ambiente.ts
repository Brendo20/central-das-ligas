/**
 * Configuração por ambiente.
 *
 * Regra geral: em desenvolvimento nada é obrigatório além de `PAYLOAD_SECRET`.
 * Em produção a ausência de banco gerenciado, segredo de cron e URLs públicas
 * impede o boot — falhar cedo é melhor do que subir uma instância insegura.
 */

export type VariaveisDeAmbiente = Record<string, string | undefined>;

const ler = (env: VariaveisDeAmbiente, chave: string, padrao = ''): string =>
  (env[chave] ?? padrao).trim();

export const normalizarUrl = (url: string): string => url.replace(/\/+$/, '');

export const emProducao = (env: VariaveisDeAmbiente = process.env): boolean =>
  ler(env, 'NODE_ENV') === 'production';

/** Homologação: roda em produção, mas aceita HTTP/IP e storage local. */
export const emHomologacao = (env: VariaveisDeAmbiente = process.env): boolean =>
  ler(env, 'AMBIENTE').toLowerCase() === 'homologacao';

export const urlDoPainel = (env: VariaveisDeAmbiente = process.env): string =>
  normalizarUrl(ler(env, 'PUBLIC_URL', 'http://127.0.0.1:3000'));

export const urlDoPortal = (env: VariaveisDeAmbiente = process.env): string =>
  normalizarUrl(ler(env, 'PORTAL_URL', ler(env, 'PUBLIC_PORTAL_URL', 'http://localhost:4321')));

const listaDeUrls = (valor: string): string[] =>
  valor
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)
    .map(normalizarUrl);

const unicos = (valores: string[]): string[] => Array.from(new Set(valores));

/**
 * Origens aceitas em CORS/CSRF. Em produção só entram as declaradas; em
 * desenvolvimento os endereços locais entram automaticamente para não travar
 * o painel quando o navegador alterna entre `localhost` e `127.0.0.1`.
 */
export const origensPermitidas = (env: VariaveisDeAmbiente = process.env): string[] => {
  const declaradas = [urlDoPainel(env), urlDoPortal(env), ...listaDeUrls(ler(env, 'CORS_ORIGINS'))];
  const locais = emProducao(env)
    ? []
    : ['http://127.0.0.1:3000', 'http://localhost:3000', 'http://127.0.0.1:4321', 'http://localhost:4321'];
  return unicos([...declaradas, ...locais]);
};

export interface ConfiguracaoDeBanco {
  tipo: 'postgres' | 'sqlite';
  url: string;
  /** Cria/ajusta o schema automaticamente. Sempre falso com migrações. */
  push: boolean;
  poolMax: number;
  ssl: boolean;
}

export const configuracaoDoBanco = (env: VariaveisDeAmbiente = process.env): ConfiguracaoDeBanco => {
  const postgres = ler(env, 'DATABASE_URL');
  if (postgres) {
    return {
      tipo: 'postgres',
      url: postgres,
      // Em produção o schema só muda por migração versionada.
      push: ler(env, 'PAYLOAD_PUSH') === 'true',
      poolMax: Number(ler(env, 'DATABASE_POOL_MAX', '10')) || 10,
      ssl: ler(env, 'DATABASE_SSL', 'true') !== 'false',
    };
  }

  return {
    tipo: 'sqlite',
    url: ler(env, 'SQLITE_URL', 'file:giro7.db'),
    push: ler(env, 'PAYLOAD_PUSH', 'true') !== 'false',
    poolMax: 1,
    ssl: false,
  };
};

export interface ConfiguracaoDeMidia {
  bucket: string;
  region: string;
  endpoint?: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl?: string;
  prefix: string;
  forcePathStyle: boolean;
}

/**
 * Storage S3/R2. Sem bucket e credenciais, o upload continua no disco local
 * (`cms/midia`), que serve para desenvolvimento mas não para produção.
 */
export const configuracaoDeMidia = (
  env: VariaveisDeAmbiente = process.env,
): ConfiguracaoDeMidia | null => {
  const bucket = ler(env, 'S3_BUCKET');
  const accessKeyId = ler(env, 'S3_ACCESS_KEY_ID');
  const secretAccessKey = ler(env, 'S3_SECRET_ACCESS_KEY');

  if (!bucket || !accessKeyId || !secretAccessKey) return null;

  return {
    bucket,
    region: ler(env, 'S3_REGION', 'auto'),
    endpoint: ler(env, 'S3_ENDPOINT') || undefined,
    accessKeyId,
    secretAccessKey,
    publicUrl: ler(env, 'S3_PUBLIC_URL') || undefined,
    prefix: ler(env, 'S3_PREFIX', 'midia'),
    forcePathStyle: ler(env, 'S3_FORCE_PATH_STYLE', 'true') !== 'false',
  };
};

export const segredoDaFila = (env: VariaveisDeAmbiente = process.env): string =>
  ler(env, 'FILA_SECRET') || ler(env, 'CRON_SECRET');

export const remetenteDeEmail = (env: VariaveisDeAmbiente = process.env): string =>
  ler(env, 'EMAIL_FROM', 'Central das Ligas <nao-responda@centraldasligas.com.br>');

export const limiteDeTaxa = (env: VariaveisDeAmbiente = process.env) => ({
  ativo: ler(env, 'LIMITE_DE_TAXA', 'true') !== 'false',
  janelaSegundos: Number(ler(env, 'LIMITE_JANELA_SEGUNDOS', '60')) || 60,
  maximo: Number(ler(env, 'LIMITE_MAXIMO', '60')) || 60,
});

/**
 * Problemas que impedem uma instância de produção. Lista vazia = pronto.
 * Exportado para ser testável sem subir o Payload.
 */
export const problemasDoAmbienteDeProducao = (env: VariaveisDeAmbiente = process.env): string[] => {
  if (!emProducao(env)) return [];
  // Durante `next build` o NODE_ENV já é "production", mas o servidor ainda não
  // vai atender: validar aqui impediria o build de quem só tem as variáveis
  // injetadas no runtime (Vercel, Docker, etc.).
  if (env.NEXT_PHASE === 'phase-production-build') return [];

  const problemas: string[] = [];
  const segredo = ler(env, 'PAYLOAD_SECRET');
  const painel = urlDoPainel(env);
  const banco = configuracaoDoBanco(env);

  if (segredo.length < 32) {
    problemas.push('PAYLOAD_SECRET precisa ter ao menos 32 caracteres.');
  }
  if (!painel.startsWith('https://')) {
    problemas.push('PUBLIC_URL precisa usar https:// em produção.');
  }
  if (banco.tipo !== 'postgres') {
    problemas.push('DATABASE_URL (PostgreSQL) é obrigatório em produção.');
  }
  if (banco.push) {
    problemas.push('PAYLOAD_PUSH precisa ser "false" em produção; use migrações.');
  }
  if (segredoDaFila(env).length < 16) {
    problemas.push('FILA_SECRET/CRON_SECRET precisa ter ao menos 16 caracteres.');
  }
  if (origensPermitidas(env).includes('*')) {
    problemas.push('CORS_ORIGINS não pode usar curinga.');
  }
  if (!ler(env, 'EMAIL_FROM')) {
    problemas.push('EMAIL_FROM precisa apontar para um domínio verificado.');
  }
  if (configuracaoDeMidia(env) === null) {
    problemas.push('S3_BUCKET + S3_ACCESS_KEY_ID + S3_SECRET_ACCESS_KEY são obrigatórios em produção.');
  }

  return problemas;
};