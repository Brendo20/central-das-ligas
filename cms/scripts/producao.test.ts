import assert from 'node:assert/strict';
import {
  configuracaoDeMidia,
  configuracaoDoBanco,
  emProducao,
  normalizarUrl,
  origensPermitidas,
  problemasDoAmbienteDeProducao,
  remetenteDeEmail,
  segredoDaFila,
} from '../lib/ambiente';
import { consumirLimite, ipDoPedido, limparLimites } from '../lib/limite-de-taxa';

let verificacoes = 0;
const teste = (nome: string, fn: () => void | Promise<void>) => {
  const resultado = fn();
  if (resultado instanceof Promise) {
    return resultado.then(() => {
      verificacoes += 1;
      console.log(`ok - ${nome}`);
    });
  }
  verificacoes += 1;
  console.log(`ok - ${nome}`);
};

const ambienteProducaoValido = {
  NODE_ENV: 'production',
  PAYLOAD_SECRET: 'x'.repeat(40),
  PUBLIC_URL: 'https://admin.centraldasligas.com.br',
  PORTAL_URL: 'https://centraldasligas.com.br',
  DATABASE_URL: 'postgres://usuario:senha@db:5432/central',
  PAYLOAD_PUSH: 'false',
  FILA_SECRET: 'y'.repeat(24),
  EMAIL_FROM: 'Central das Ligas <nao-responda@centraldasligas.com.br>',
  S3_BUCKET: 'central-midia',
  S3_ACCESS_KEY_ID: 'chave',
  S3_SECRET_ACCESS_KEY: 'segredo',
  S3_REGION: 'auto',
};

const executar = async () => {
  await teste('produção só é reconhecida com NODE_ENV=production', () => {
    assert.equal(emProducao({ NODE_ENV: 'production' }), true);
    assert.equal(emProducao({ NODE_ENV: 'development' }), false);
  });

  await teste('URL é normalizada sem barra final', () => {
    assert.equal(normalizarUrl('https://site.com.br/'), 'https://site.com.br');
  });

  await teste('sem DATABASE_URL o banco é SQLite com push ligado', () => {
    const banco = configuracaoDoBanco({});
    assert.equal(banco.tipo, 'sqlite');
    assert.equal(banco.push, true);
  });

  await teste('com DATABASE_URL o banco é PostgreSQL e push fica desligado por padrão', () => {
    const banco = configuracaoDoBanco({ DATABASE_URL: 'postgres://x' });
    assert.equal(banco.tipo, 'postgres');
    assert.equal(banco.push, false);
    assert.equal(banco.ssl, true);
  });

  await teste('produção válida não gera problemas de ambiente', () => {
    assert.deepEqual(problemasDoAmbienteDeProducao(ambienteProducaoValido), []);
  });

  await teste('produção sem Postgres, sem segredo de cron e sem storage é bloqueada', () => {
    const problemas = problemasDoAmbienteDeProducao({
      NODE_ENV: 'production',
      PAYLOAD_SECRET: 'curto',
      PUBLIC_URL: 'http://admin.local',
      FILA_SECRET: 'curto',
    });
    assert.ok(problemas.some(p => p.includes('PAYLOAD_SECRET')));
    assert.ok(problemas.some(p => p.includes('https://')));
    assert.ok(problemas.some(p => p.includes('DATABASE_URL')));
    assert.ok(problemas.some(p => p.includes('FILA_SECRET')));
    assert.ok(problemas.some(p => p.includes('S3_BUCKET')));
  });

  await teste('build de produção não exige variáveis de runtime', () => {
    assert.deepEqual(
      problemasDoAmbienteDeProducao({
        NODE_ENV: 'production',
        NEXT_PHASE: 'phase-production-build',
      }),
      [],
    );
  });

  await teste('CORS não inclui localhost em produção', () => {
    const origens = origensPermitidas(ambienteProducaoValido);
    assert.ok(!origens.some(origem => origem.includes('localhost')));
    assert.ok(origens.includes('https://admin.centraldasligas.com.br'));
  });

  await teste('CORS inclui os endereços locais em desenvolvimento', () => {
    const origens = origensPermitidas({ NODE_ENV: 'development' });
    assert.ok(origens.includes('http://localhost:4321'));
  });

  await teste('storage exige bucket e credenciais completas', () => {
    assert.equal(configuracaoDeMidia({ S3_BUCKET: 'bucket' }), null);
    const midia = configuracaoDeMidia(ambienteProducaoValido);
    assert.ok(midia);
    assert.equal(midia?.prefix, 'midia');
  });

  await teste('segredo da fila aceita CRON_SECRET como alternativa', () => {
    assert.equal(segredoDaFila({ CRON_SECRET: 'abc' }), 'abc');
    assert.equal(segredoDaFila({ FILA_SECRET: 'def', CRON_SECRET: 'abc' }), 'def');
  });

  await teste('remetente tem um padrão seguro', () => {
    assert.ok(remetenteDeEmail({}).includes('@'));
  });

  await teste('IP vem do primeiro item de x-forwarded-for', () => {
    const cabecalhos = new Headers({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' });
    assert.equal(ipDoPedido(cabecalhos), '203.0.113.9');
    assert.equal(ipDoPedido(new Headers()), 'desconhecido');
  });

  process.env.LIMITE_DE_TAXA = 'true';
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  limparLimites();

  await teste('limite bloqueia depois do máximo e libera na janela seguinte', async () => {
    const inicio = 1_000_000;
    const opcoes = { maximo: 2, janelaSegundos: 60, agora: inicio };
    assert.equal((await consumirLimite('teste', opcoes)).permitido, true);
    assert.equal((await consumirLimite('teste', opcoes)).permitido, true);
    const bloqueado = await consumirLimite('teste', opcoes);
    assert.equal(bloqueado.permitido, false);
    assert.equal(bloqueado.restantes, 0);
    const depois = await consumirLimite('teste', { ...opcoes, agora: inicio + 61_000 });
    assert.equal(depois.permitido, true);
  });

  await teste('limite é isolado por chave', async () => {
    limparLimites();
    const opcoes = { maximo: 1, janelaSegundos: 60 };
    assert.equal((await consumirLimite('a', opcoes)).permitido, true);
    assert.equal((await consumirLimite('b', opcoes)).permitido, true);
    assert.equal((await consumirLimite('a', opcoes)).permitido, false);
  });

  await teste('limite desligado permite tudo', async () => {
    process.env.LIMITE_DE_TAXA = 'false';
    const opcoes = { maximo: 1, janelaSegundos: 60 };
    assert.equal((await consumirLimite('livre', opcoes)).permitido, true);
    assert.equal((await consumirLimite('livre', opcoes)).permitido, true);
    process.env.LIMITE_DE_TAXA = 'true';
  });

  console.log(`\n${verificacoes} verificações de produção passaram.`);
};

await executar();