import { timingSafeEqual } from 'node:crypto';
import { buildConfig } from 'payload';
import { postgresAdapter } from '@payloadcms/db-postgres';
import { sqliteAdapter } from '@payloadcms/db-sqlite';
import { s3Storage } from '@payloadcms/storage-s3';
import sharp from 'sharp';
import { collections } from './collections';
import { criarAdapterEmail } from './lib/email';
import { processarCaixaDeSaida } from './lib/fila';
import { rankingOficial } from './lib/scout';
import { destaques } from './lib/curtidas';
import { gerarCard, type FormatoDeCard } from './lib/cards';
import { detalheDaEquipe, listarEquipes } from './lib/equipe-publica';
import { listarAtletasDaBusca } from './lib/portal-atletas';
import { detalheDaCompeticao, listarCompeticoesPublicas } from './lib/competicao-publica';
import { detalheDaLiga, listarLigasPublicas } from './lib/liga-publica';
import {
  configuracaoDeMidia,
  configuracaoDoBanco,
  emHomologacao,
  emProducao,
  origensPermitidas,
  problemasDoAmbienteDeProducao,
  segredoDaFila,
  urlDoPainel,
} from './lib/ambiente';
import { expurgarErrosAntigos, registrarErro } from './lib/observabilidade';
import { consumirLimite, ipDoPedido } from './lib/limite-de-taxa';

if (!process.env.PAYLOAD_SECRET) throw new Error('Configure PAYLOAD_SECRET no ambiente local.');

const banco = configuracaoDoBanco();
const midia = configuracaoDeMidia();

const bancoConfigurado = () => {
  if (banco.tipo === 'postgres') {
    return postgresAdapter({
      pool: {
        connectionString: banco.url,
        max: banco.poolMax,
        ssl: banco.ssl ? { rejectUnauthorized: false } : false,
      },
      push: banco.push,
      migrationDir: 'migrations',
    });
  }

  return sqliteAdapter({ client: { url: banco.url }, push: banco.push });
};

/** Comparação de segredo sem vazar tempo por tamanho. */
const segredoConfere = (recebido: string | null, esperado: string): boolean => {
  if (!esperado || !recebido) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
};

const autorizadoNaFila = (req: { headers: Headers }): boolean => {
  const esperado = segredoDaFila();
  const cabecalho = req.headers.get('x-fila-secret');
  const bearer = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  return segredoConfere(cabecalho, esperado) || segredoConfere(bearer, esperado);
};

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET,
  serverURL: urlDoPainel(),
  cors: origensPermitidas(),
  csrf: origensPermitidas(),
  admin: { user: 'usuarios' },
  db: bancoConfigurado(),
  sharp,
  email: criarAdapterEmail(),
  collections,
  plugins: midia
    ? [
        s3Storage({
          enabled: true,
          bucket: midia.bucket,
          collections: {
            midia: {
              prefix: midia.prefix,
              ...(midia.publicUrl
                ? {
                    generateFileURL: ({ filename, prefix }) =>
                      `${midia.publicUrl}/${[prefix, filename].filter(Boolean).join('/')}`,
                  }
                : {}),
            },
          },
          config: {
            region: midia.region,
            credentials: {
              accessKeyId: midia.accessKeyId,
              secretAccessKey: midia.secretAccessKey,
            },
            ...(midia.endpoint ? { endpoint: midia.endpoint, forcePathStyle: midia.forcePathStyle } : {}),
            // R2/S3 compatíveis rejeitam o checksum CRC32 automático das versões
            // novas do @aws-sdk/client-s3 ("x-amz-checksum-* not implemented").
            requestChecksumCalculation: 'WHEN_REQUIRED',
            responseChecksumValidation: 'WHEN_REQUIRED',
          },
        }),
      ]
    : [],
  hooks: {
    afterError: [
      async ({ error, req, result, collection }) => {
        const status =
          (result as { status?: number } | undefined)?.status ??
          (error as { status?: number }).status;
        // Erros de permissão e validação não são incidentes de operação.
        if (typeof status === 'number' && status < 500) return;
        if (collection?.slug === 'registros-de-erro') return;

        const url = req?.url ? new URL(req.url, 'http://local') : null;
        await registrarErro(req?.payload ?? null, {
          mensagem: error.message || 'Erro sem mensagem',
          origem: url?.pathname.startsWith('/admin') ? 'admin' : 'api',
          rota: url ? `${url.pathname}${url.search}` : undefined,
          metodo: req?.method ?? undefined,
          status,
          pilha: error.stack,
          contexto: {
            colecao: collection?.slug,
            ip: req?.headers ? ipDoPedido(req.headers) : undefined,
          },
        });
      },
    ],
  },
  onInit: async payload => {
    const homologacao = emHomologacao();
    const problemas = homologacao ? [] : problemasDoAmbienteDeProducao();
    if (problemas.length > 0) {
      // Falha cedo: uma instância de produção incompleta não deve atender.
      throw new Error(`Configuração de produção inválida:\n- ${problemas.join('\n- ')}`);
    }

    if (homologacao) {
      payload.logger.warn('AMBIENTE=homologacao: validação estrita de produção desativada (HTTP/IP e mídia local permitidos).');
    }

    payload.logger.info(
      `Banco: ${banco.tipo} · mídia: ${midia ? `S3 (${midia.bucket})` : 'disco local'} · ambiente: ${
        homologacao ? 'homologação' : emProducao() ? 'produção' : 'desenvolvimento'
      }`,
    );
  },
  endpoints: [
    {
      path: '/tarefas/processar-emails',
      method: 'post',
      handler: async req => {
        if (!segredoDaFila()) {
          return Response.json({ erro: 'FILA_SECRET/CRON_SECRET não configurado.' }, { status: 503 });
        }
        if (!autorizadoNaFila(req)) {
          return Response.json({ erro: 'Não autorizado.' }, { status: 401 });
        }
        const resultado = await processarCaixaDeSaida(req.payload);
        return Response.json(resultado);
      },
    },
    {
      path: '/tarefas/manutencao',
      method: 'post',
      handler: async req => {
        if (!autorizadoNaFila(req)) return Response.json({ erro: 'Não autorizado.' }, { status: 401 });
        const erros = await expurgarErrosAntigos(req.payload);
        const fila = await processarCaixaDeSaida(req.payload, { limite: 40 });
        return Response.json({ ...fila, errosRemovidos: erros.removidos });
      },
    },
    {
      path: '/saude',
      method: 'get',
      handler: async req => {
        const inicio = Date.now();
        try {
          const usuarios = await req.payload.count({ collection: 'usuarios', overrideAccess: true });
          const pendentes = await req.payload.count({
            collection: 'caixa-de-saida-de-email',
            where: { status: { in: ['pendente', 'falhou'] } },
            overrideAccess: true,
          });

          return Response.json({
            ok: true,
            versao: process.env.VERSAO ?? 'dev',
            banco: banco.tipo,
            midia: midia ? 's3' : 'local',
            usuarios: usuarios.totalDocs,
            emailsPendentes: pendentes.totalDocs,
            latenciaMs: Date.now() - inicio,
            em: new Date().toISOString(),
          });
        } catch (erro) {
          await registrarErro(req.payload, {
            mensagem: erro instanceof Error ? erro.message : 'Falha na verificação de saúde',
            origem: 'tarefa',
            rota: '/api/saude',
            status: 503,
            pilha: erro instanceof Error ? erro.stack : undefined,
          });
          return Response.json({ ok: false, banco: banco.tipo }, { status: 503 });
        }
      },
    },
    {
      path: '/ranking',
      method: 'get',
      handler: async req => {
        const linhas = await rankingOficial(req.payload);
        return Response.json({ linhas, atualizadoEm: new Date().toISOString() });
      },
    },
    {
      path: '/destaques',
      method: 'get',
      handler: async req => {
        const lista = await destaques(req.payload);
        return Response.json({ destaques: lista, atualizadoEm: new Date().toISOString() });
      },
    },
    {
      path: '/cards/:id',
      method: 'get',
      handler: async req => {
        const limite = await consumirLimite(`cards:${ipDoPedido(req.headers)}`, {
          maximo: 30,
          janelaSegundos: 60,
        });
        if (!limite.permitido) {
          return Response.json(
            { erro: 'Muitas solicitações de card. Tente novamente em instantes.' },
            { status: 429, headers: { 'Retry-After': String(limite.reiniciaEmSegundos) } },
          );
        }

        const id = Number(req.routeParams?.id);
        if (!Number.isFinite(id) || id <= 0) {
          return Response.json({ erro: 'Atleta inválido.' }, { status: 400 });
        }

        const url = new URL(req.url ?? 'http://localhost');
        const formato: FormatoDeCard = url.searchParams.get('formato') === 'stories' ? 'stories' : 'feed';
        const competicao = Number(url.searchParams.get('competicao'));

        try {
          const card = await gerarCard(req.payload, {
            atletaId: id,
            formato,
            competicao: Number.isFinite(competicao) && competicao > 0 ? competicao : undefined,
          });

          return new Response(new Uint8Array(card.png), {
            headers: {
              'Content-Type': 'image/png',
              'Content-Disposition': `inline; filename="${card.nomeDoArquivo}"`,
              'Cache-Control': 'public, max-age=300',
            },
          });
        } catch (erro) {
          const status = (erro as { status?: number }).status ?? 400;
          const mensagem = erro instanceof Error ? erro.message : 'Não foi possível gerar o card.';
          return Response.json({ erro: mensagem }, { status });
        }
      },
    },
    {
      path: '/portal/ligas',
      method: 'get',
      handler: async req => {
        const ligas = await listarLigasPublicas(req.payload);
        return Response.json({ ligas });
      },
    },
    {
      path: '/portal/ligas/:slug',
      method: 'get',
      handler: async req => {
        const slug = String(req.routeParams?.slug ?? '');
        const liga = await detalheDaLiga(req.payload, slug);
        if (!liga) return Response.json({ erro: 'Liga não encontrada.' }, { status: 404 });
        return Response.json({ liga });
      },
    },
    {
      path: '/portal/competicoes',
      method: 'get',
      handler: async req => {
        const competicoes = await listarCompeticoesPublicas(req.payload);
        return Response.json({ competicoes });
      },
    },
    {
      path: '/portal/competicoes/:slug',
      method: 'get',
      handler: async req => {
        const slug = String(req.routeParams?.slug ?? '');
        const competicao = await detalheDaCompeticao(req.payload, slug);
        if (!competicao) return Response.json({ erro: 'Competição não encontrada.' }, { status: 404 });
        return Response.json({ competicao });
      },
    },
    {
      path: '/portal/equipes',
      method: 'get',
      handler: async req => {
        const equipes = await listarEquipes(req.payload);
        return Response.json({ equipes });
      },
    },
    {
      path: '/portal/equipes/:slug',
      method: 'get',
      handler: async req => {
        const slug = String(req.routeParams?.slug ?? '');
        const equipe = await detalheDaEquipe(req.payload, slug);
        if (!equipe) return Response.json({ erro: 'Equipe não encontrada.' }, { status: 404 });
        return Response.json({ equipe });
      },
    },
    {
      path: '/portal/atletas',
      method: 'get',
      handler: async req => {
        const atletas = await listarAtletasDaBusca(req.payload);
        return Response.json({ atletas });
      },
    },
  ],
});