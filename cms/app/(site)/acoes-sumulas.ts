'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../lib/sessao';
import { idsDasLigasDoUsuario, type UsuarioDeLiga } from '../../lib/liga-admin';

const texto = (formData: FormData, campo: string): string =>
  String(formData.get(campo) ?? '').trim();

const numero = (formData: FormData, campo: string): number | null => {
  const bruto = String(formData.get(campo) ?? '').trim();
  if (!bruto) return null;
  const convertido = Number(bruto);
  return Number.isFinite(convertido) ? convertido : null;
};

const marcado = (formData: FormData, campo: string): boolean =>
  formData.get(campo) === 'on' || formData.get(campo) === 'true';

const mensagem = (erro: unknown): string => {
  if (erro && typeof erro === 'object' && 'message' in erro) {
    return String((erro as { message: string }).message);
  }
  return 'Não foi possível concluir.';
};

function voltar(caminho: string, tipo: 'ok' | 'erro', aviso: string): never {
  redirect(`${caminho}?${tipo}=${encodeURIComponent(aviso)}`);
}

const idDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id?: unknown }).id : valor;
  const convertido = Number(id);
  return Number.isNaN(convertido) ? null : convertido;
};

const lerLado = (formData: FormData, prefixo: 'm' | 'v') => {
  const padrao = new RegExp(`^${prefixo}\\.(\\d+)\\.convocado$`);
  const jogadores: Array<Record<string, unknown>> = [];

  for (const chave of formData.keys()) {
    const encontrado = padrao.exec(chave);
    if (!encontrado) continue;
    const atletaId = Number(encontrado[1]);
    if (!Number.isFinite(atletaId)) continue;
    if (!marcado(formData, `${prefixo}.${atletaId}.convocado`)) continue;

    jogadores.push({
      atleta: atletaId,
      numero: numero(formData, `${prefixo}.${atletaId}.numero`),
      titular: marcado(formData, `${prefixo}.${atletaId}.titular`),
      capitao: marcado(formData, `${prefixo}.${atletaId}.capitao`),
      gols: numero(formData, `${prefixo}.${atletaId}.gols`) ?? 0,
      assistencias: numero(formData, `${prefixo}.${atletaId}.assistencias`) ?? 0,
      cartaoAmarelo: numero(formData, `${prefixo}.${atletaId}.cartaoAmarelo`) ?? 0,
      cartaoVermelho: numero(formData, `${prefixo}.${atletaId}.cartaoVermelho`) ?? 0,
      cartaoAzul: numero(formData, `${prefixo}.${atletaId}.cartaoAzul`) ?? 0,
      entrouEm: numero(formData, `${prefixo}.${atletaId}.entrouEm`),
      saiuEm: numero(formData, `${prefixo}.${atletaId}.saiuEm`),
    });
  }

  return {
    tecnico: texto(formData, `${prefixo}.tecnico`),
    capitao: texto(formData, `${prefixo}.capitao`),
    faltas: {
      primeiro: numero(formData, `${prefixo}.faltasPrimeiro`) ?? 0,
      segundo: numero(formData, `${prefixo}.faltasSegundo`) ?? 0,
    },
    pedidosDeTempo: {
      primeiro: numero(formData, `${prefixo}.tempoPrimeiro`) ?? 0,
      segundo: numero(formData, `${prefixo}.tempoSegundo`) ?? 0,
    },
    jogadores,
  };
};

export const salvarSumula = async (formData: FormData): Promise<void> => {
  const { payload, usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');
  if (usuario.papel !== 'admin-liga' && usuario.papel !== 'superadmin') redirect('/painel');

  const jogoId = Number(formData.get('jogo'));
  if (!Number.isFinite(jogoId) || jogoId <= 0) redirect('/liga/campeonatos');
  const caminho = `/liga/jogos/${jogoId}/sumula`;

  let jogo: Record<string, unknown>;
  try {
    jogo = (await payload.findByID({
      collection: 'jogos',
      id: jogoId,
      depth: 0,
      overrideAccess: true,
    })) as unknown as Record<string, unknown>;
  } catch {
    voltar(caminho, 'erro', 'Jogo não encontrado.');
  }

  const ligaId = idDe(jogo.liga);
  const permitido = usuario.papel === 'superadmin'
    || (ligaId !== null && idsDasLigasDoUsuario(usuario as unknown as UsuarioDeLiga).includes(ligaId));
  if (!permitido) voltar(caminho, 'erro', 'Você só pode salvar súmulas das suas ligas.');

  const status = String(formData.get('status') ?? 'rascunho') === 'publicada' ? 'publicada' : 'rascunho';

  const dados = {
    jogo: jogoId,
    arbitragem: {
      arbitro: texto(formData, 'arbitro'),
      auxiliar1: texto(formData, 'auxiliar1'),
      auxiliar2: texto(formData, 'auxiliar2'),
      mesario: texto(formData, 'mesario'),
    },
    tempos: {
      inicioPrimeiro: texto(formData, 'inicioPrimeiro'),
      fimPrimeiro: texto(formData, 'fimPrimeiro'),
      acrescimoPrimeiro: numero(formData, 'acrescimoPrimeiro'),
      inicioSegundo: texto(formData, 'inicioSegundo'),
      fimSegundo: texto(formData, 'fimSegundo'),
      acrescimoSegundo: numero(formData, 'acrescimoSegundo'),
    },
    mandante: lerLado(formData, 'm'),
    visitante: lerLado(formData, 'v'),
    observacoes: texto(formData, 'observacoes') || null,
    status,
  };

  try {
    const existente = await payload.find({
      collection: 'sumulas',
      where: { jogo: { equals: jogoId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });

    if (existente.docs[0]) {
      await payload.update({
        collection: 'sumulas',
        id: existente.docs[0].id,
        data: dados as never,
        user: usuario as never,
        overrideAccess: false,
      });
    } else {
      await payload.create({
        collection: 'sumulas',
        data: dados as never,
        user: usuario as never,
        overrideAccess: false,
      });
    }
  } catch (erro) {
    voltar(caminho, 'erro', mensagem(erro));
  }

  revalidatePath(caminho);
  revalidatePath(`${caminho}/imprimir`);
  voltar(caminho, 'ok', status === 'publicada' ? 'Súmula publicada.' : 'Súmula salva como rascunho.');
};