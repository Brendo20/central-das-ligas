import path from 'node:path';
import { promises as fs } from 'node:fs';
import satori from 'satori';
import sharp from 'sharp';
import QRCode from 'qrcode';
import type { Payload, Where } from 'payload';
import { criaErroDeCard } from './erros';
import { podeExportarCard } from './atletas';
import { ehElegivelPublico, type PerfilParaExibicao } from './elegibilidade';
import type { Metricas } from './estatisticas';

export type FormatoDeCard = 'feed' | 'stories';

export const DIMENSOES: Record<FormatoDeCard, { largura: number; altura: number }> = {
  feed: { largura: 1080, altura: 1350 },
  stories: { largura: 1080, altura: 1920 },
};

const ROXO = '#281044';
const VIOLETA = '#6422ab';
const LILAS = '#dfbfff';
const PAPEL = '#faf7fc';

const portalDoAtleta = (): string =>
  (process.env.PUBLIC_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');

type PesoDaFonte = 400 | 700 | 800;

const cacheDeFontes = new Map<PesoDaFonte, Buffer>();

const carregarFonte = async (peso: PesoDaFonte): Promise<Buffer> => {
  const emCache = cacheDeFontes.get(peso);
  if (emCache) return emCache;

  const caminho = path.join(
    process.cwd(),
    'node_modules',
    '@fontsource',
    'inter',
    'files',
    `inter-latin-${peso}-normal.woff`,
  );
  const dados = await fs.readFile(caminho);
  cacheDeFontes.set(peso, dados);
  return dados;
};

const iniciais = (nome: string): string =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(parte => parte[0]?.toUpperCase() ?? '')
    .join('');

/** Métricas verificadas do atleta, agregadas ou filtradas por competição. */
const metricasVerificadas = async (
  payload: Payload,
  atletaId: number,
  competicao?: number,
): Promise<{ metricas: Metricas; selo: string; temporada: string | null; quantidade: number }> => {
  const where: Where = {
    and: [
      { atleta: { equals: atletaId } },
      { selo: { in: ['revisado-pela-liga', 'revisado-pelo-scout', 'revisado-por-ambos'] } },
      ...(competicao ? [{ competicao: { equals: competicao } }] : []),
    ],
  };

  const envios = await payload.find({
    collection: 'envios-de-estatistica',
    where,
    limit: 200,
    depth: 0,
    overrideAccess: true,
  });

  const soma: Metricas = {
    jogos: 0,
    gols: 0,
    assistencias: 0,
    defesas: 0,
    cartoesAmarelos: 0,
    cartoesVermelhos: 0,
  };

  let selo = 'revisado-pela-liga';
  let temporada: string | null = null;

  for (const envio of envios.docs as Array<{ metricas?: Metricas | null; selo?: string; temporada?: string }>) {
    soma.jogos = (soma.jogos ?? 0) + (envio.metricas?.jogos ?? 0);
    soma.gols = (soma.gols ?? 0) + (envio.metricas?.gols ?? 0);
    soma.assistencias = (soma.assistencias ?? 0) + (envio.metricas?.assistencias ?? 0);
    soma.defesas = (soma.defesas ?? 0) + (envio.metricas?.defesas ?? 0);
    soma.cartoesAmarelos = (soma.cartoesAmarelos ?? 0) + (envio.metricas?.cartoesAmarelos ?? 0);
    soma.cartoesVermelhos = (soma.cartoesVermelhos ?? 0) + (envio.metricas?.cartoesVermelhos ?? 0);
    if (envio.selo === 'revisado-por-ambos') selo = 'revisado-por-ambos';
    else if (envio.selo === 'revisado-pelo-scout' && selo !== 'revisado-por-ambos') selo = 'revisado-pelo-scout';
    temporada = envio.temporada ?? temporada;
  }

  return { metricas: soma, selo, temporada, quantidade: envios.docs.length };
};

const rotuloDaFonte = (selo: string): string =>
  selo === 'revisado-por-ambos'
    ? 'Revisado pela liga e pela equipe de scout'
    : selo === 'revisado-pelo-scout'
      ? 'Revisado pela equipe de scout'
      : 'Revisado pela liga responsável';

const midiaRemota = (): boolean =>
  Boolean(process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY);

const lerFotoOriginal = async (foto: { url?: string | null; filename?: string | null }): Promise<Buffer | null> => {
  if (midiaRemota()) {
    if (!foto.url) return null;
    const endereco = /^https?:\/\//i.test(foto.url)
      ? foto.url
      : new URL(foto.url, portalDoAtleta()).toString();
    const resposta = await fetch(endereco, { signal: AbortSignal.timeout(10_000) });
    if (!resposta.ok) return null;
    return Buffer.from(await resposta.arrayBuffer());
  }

  if (!foto.filename) return null;
  return fs.readFile(path.join(process.cwd(), 'midia', foto.filename));
};

const fotoEmBase64 = async (atleta: PerfilParaExibicao): Promise<string | null> => {
  if (!atleta.foto || typeof atleta.foto !== 'object') return null;

  try {
    const original = await lerFotoOriginal(atleta.foto);
    if (!original) return null;
    const recortada = await sharp(original)
      .resize(640, 640, { fit: 'cover', position: 'centre' })
      .png()
      .toBuffer();
    return `data:image/png;base64,${recortada.toString('base64')}`;
  } catch {
    return null;
  }
};

const numero = (valor?: number | null): string => String(valor ?? 0);

export interface CardGerado {
  png: Buffer;
  nomeDoArquivo: string;
  largura: number;
  altura: number;
}

export const gerarCard = async (
  payload: Payload,
  { atletaId, formato = 'feed', competicao }: { atletaId: number; formato?: FormatoDeCard; competicao?: number },
): Promise<CardGerado> => {
  const atleta = (await payload.findByID({
    collection: 'atletas',
    id: atletaId,
    depth: 2,
    overrideAccess: true,
  })) as unknown as PerfilParaExibicao;

  if (!ehElegivelPublico(atleta)) {
    throw criaErroDeCard('Perfil não publicado ou não verificado não gera card público.', 403);
  }

  const permissao = await podeExportarCard(payload, {
    id: atleta.id,
    dataNascimento: (atleta as unknown as { dataNascimento?: string }).dataNascimento,
    visibilidade: (atleta.visibilidade as 'publico' | 'ligas-autorizadas' | 'privado') ?? 'privado',
  });
  if (!permissao.permitido) {
    throw criaErroDeCard(permissao.motivo ?? 'Card não permitido para este perfil.', 403);
  }

  const { metricas, selo, temporada, quantidade } = await metricasVerificadas(payload, atleta.id, competicao);
  const { largura, altura } = DIMENSOES[formato === 'stories' ? 'stories' : 'feed'];

  const nome = atleta.nomeEsportivo ?? 'Atleta';
  const ehStories = formato === 'stories';
  const tamanhoDoNome = (nome.length > 22 ? 78 : nome.length > 14 ? 96 : 116) + (ehStories ? 16 : 0);
  const posicoes = (atleta.posicoes ?? []).join(' · ') || atleta.modalidade?.toUpperCase() || 'FUT7';
  const categoria = atleta.categoria && typeof atleta.categoria === 'object' ? atleta.categoria.nome : null;

  const foto = await fotoEmBase64(atleta);
  const urlDoPerfil = `${portalDoAtleta()}/atleta/${atleta.slug ?? atleta.id}`;
  const qr = await QRCode.toBuffer(urlDoPerfil, {
    type: 'png',
    margin: 1,
    width: 260,
    color: { dark: '#281044', light: '#ffffff' },
  });
  const qrBase64 = `data:image/png;base64,${qr.toString('base64')}`;

  const caixaDeMetrica = (rotulo: string, valor: string) => ({
    type: 'div',
    props: {
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        padding: '18px 0',
        borderRadius: 18,
        boxSizing: 'border-box',
        backgroundColor: '#ffffff14',
      },
      children: [
        { type: 'div', props: { style: { fontSize: 52, fontWeight: 800, color: '#ffffff', lineHeight: 1 }, children: valor } },
        { type: 'div', props: { style: { fontSize: 22, fontWeight: 700, color: LILAS, letterSpacing: 2, marginTop: 10, textTransform: 'uppercase' }, children: rotulo } },
      ],
    },
  });

  const alturaDaFoto = ehStories ? 760 : 520;

  const elemento = {
    type: 'div',
    props: {
      style: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: ehStories ? 72 : 64,
        boxSizing: 'border-box',
        backgroundColor: ROXO,
        backgroundImage: `linear-gradient(160deg, ${ROXO} 0%, #43175f 55%, ${VIOLETA} 130%)`,
        color: '#ffffff',
        fontFamily: 'Inter',
      },
      children: [
        // Cabeçalho
        {
          type: 'div',
          props: {
            style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
            children: [
              {
                type: 'div',
                props: {
                  style: { display: 'flex', alignItems: 'baseline', gap: 14 },
                  children: [
                    { type: 'div', props: { style: { fontSize: 44, fontWeight: 800, fontStyle: 'italic', letterSpacing: -2 }, children: 'Central' } },
                    { type: 'div', props: { style: { fontSize: 44, fontWeight: 800, fontStyle: 'italic', letterSpacing: -2, color: LILAS }, children: 'das Ligas' } },
                  ],
                },
              },
              { type: 'div', props: { style: { fontSize: 22, fontWeight: 700, letterSpacing: 5, color: LILAS }, children: 'FUT7 AMADOR' } },
            ],
          },
        },

        // Nome, posição e foto
        {
          type: 'div',
          props: {
            style: { display: 'flex', alignItems: 'stretch', gap: 44, marginTop: 24 },
            children: [
              {
                type: 'div',
                props: {
                  style: { display: 'flex', flexDirection: 'column', justifyContent: 'center', flex: 1 },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: { fontSize: 24, fontWeight: 700, letterSpacing: 4, color: LILAS, textTransform: 'uppercase' },
                        children: [posicoes, categoria].filter(Boolean).join(' · '),
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: { display: 'flex', fontSize: tamanhoDoNome, fontWeight: 800, lineHeight: 1.02, letterSpacing: -4, marginTop: 14 },
                        children: nome,
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: { display: 'flex', fontSize: 26, fontWeight: 400, color: '#efe6fa', marginTop: 18 },
                        children: `${temporada ?? 'Temporada atual'} · ${atleta.modalidade?.toUpperCase() ?? 'FUT7'}`,
                      },
                    },
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    width: 360,
                    height: alturaDaFoto,
                    borderRadius: 28,
                    overflow: 'hidden',
                    backgroundColor: '#ffffff1a',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  },
                  children: foto
                    ? { type: 'img', props: { src: foto, width: 360, height: alturaDaFoto, style: { objectFit: 'cover' } } }
                    : {
                        type: 'div',
                        props: {
                          style: { fontSize: 120, fontWeight: 800, color: LILAS },
                          children: iniciais(nome),
                        },
                      },
                },
              },
            ],
          },
        },

        // Métricas
        {
          type: 'div',
          props: {
            style: { display: 'flex', gap: 16, marginTop: 16 },
            children: [
              caixaDeMetrica('Jogos', numero(metricas.jogos)),
              caixaDeMetrica('Gols', numero(metricas.gols)),
              caixaDeMetrica('Assist.', numero(metricas.assistencias)),
              caixaDeMetrica('Amarelos', numero(metricas.cartoesAmarelos)),
              caixaDeMetrica('Vermelhos', numero(metricas.cartoesVermelhos)),
            ],
          },
        },

        // Origem e QR
        {
          type: 'div',
          props: {
            style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, marginTop: 8 },
            children: [
              {
                type: 'div',
                props: {
                  style: { display: 'flex', flexDirection: 'column', gap: 8 },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: { display: 'flex', alignItems: 'center', gap: 10, fontSize: 24, fontWeight: 700, color: '#ffffff' },
                        children: [
                          {
                            type: 'div',
                            props: {
                              style: { display: 'flex', width: 14, height: 14, borderRadius: 99, backgroundColor: '#7be0a5' },
                            },
                          },
                          'Estatísticas verificadas',
                        ],
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: { fontSize: 21, color: '#e6d8f5', maxWidth: 560 },
                        children: quantidade > 0 ? rotuloDaFonte(selo) : 'Aguardando estatística verificada',
                      },
                    },
                    {
                      type: 'div',
                      props: { style: { fontSize: 19, color: LILAS }, children: 'Fonte: Central das Ligas · scout' },
                    },
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: { display: 'flex', padding: 12, borderRadius: 18, backgroundColor: '#ffffff' },
                        children: [{ type: 'img', props: { src: qrBase64, width: 150, height: 150 } }],
                      },
                    },
                    { type: 'div', props: { style: { fontSize: 17, color: '#e6d8f5' }, children: 'centraldasligas.com.br' } },
                  ],
                },
              },
            ],
          },
        },
      ],
    },
  };

  const svg = await satori(comoNoSatori(elemento), {
    width: largura,
    height: altura,
    fonts: [
      { name: 'Inter', data: await carregarFonte(400), weight: 400, style: 'normal' },
      { name: 'Inter', data: await carregarFonte(700), weight: 700, style: 'normal' },
      { name: 'Inter', data: await carregarFonte(800), weight: 800, style: 'normal' },
    ],
  });

  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const nomeDoArquivo = `${atleta.slug ?? 'atleta'}-${formato}-${largura}x${altura}.png`;

  return { png, nomeDoArquivo, largura, altura };
};

/** Satori tipa o elemento como ReactNode; aqui o objeto é montado manualmente. */
const comoNoSatori = (valor: unknown): never => valor as never;