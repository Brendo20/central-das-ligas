'use server';

import { revalidatePath } from 'next/cache';
import { obterPayload, sessaoAtual } from '../../lib/sessao';
import { podeRevisar, trilhaDoUsuario, type UsuarioRevisor } from '../../lib/scout';

export interface EstadoDoFormulario {
  erro?: string;
  ok?: string;
}

const texto = (formData: FormData, campo: string): string => String(formData.get(campo) ?? '').trim();

const numero = (formData: FormData, campo: string): number => {
  const valor = Number(texto(formData, campo) || 0);
  return Number.isFinite(valor) && valor >= 0 ? Math.trunc(valor) : 0;
};

const mensagemDeErro = (erro: unknown): string => {
  if (erro && typeof erro === 'object' && 'message' in erro) {
    return String((erro as { message: string }).message);
  }
  return 'Não foi possível concluir. Tente novamente.';
};

const perfilDaSessao = async () => {
  const { usuario } = await sessaoAtual();
  if (!usuario) return { usuario: null, atleta: null, payload: null };

  const payload = await obterPayload();
  const resultado = await payload.find({
    collection: 'atletas',
    where: { usuario: { equals: usuario.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });

  return { usuario, atleta: (resultado.docs[0] as { id: number } | undefined) ?? null, payload };
};

export const enviarEstatistica = async (
  _anterior: EstadoDoFormulario,
  formData: FormData,
): Promise<EstadoDoFormulario> => {
  const { usuario, atleta, payload } = await perfilDaSessao();
  if (!usuario || !payload) return { erro: 'Entre para enviar estatísticas.' };
  if (!atleta) return { erro: 'Crie ou reivindique um perfil antes de enviar estatísticas.' };

  const competicaoId = Number(texto(formData, 'competicao'));
  if (!competicaoId) return { erro: 'Escolha a competição.' };

  const partida = texto(formData, 'partida');
  const evidenciaUrl = texto(formData, 'evidenciaUrl');
  if (evidenciaUrl && !/^https?:\/\//i.test(evidenciaUrl)) {
    return { erro: 'A evidência precisa ser um link HTTP ou HTTPS.' };
  }

  try {
    const competicao = await payload.findByID({
      collection: 'competicoes',
      id: competicaoId,
      depth: 0,
      overrideAccess: true,
    });
    const ligaId = (competicao as { liga?: number | { id: number } }).liga;
    const temporada = (competicao as { temporada?: string }).temporada ?? '';

    const envio = await payload.create({
      collection: 'envios-de-estatistica',
      overrideAccess: false,
      user: usuario as never,
      depth: 0,
      data: {
        atleta: atleta.id,
        liga: typeof ligaId === 'object' ? ligaId.id : (ligaId as number),
        competicao: competicaoId,
        temporada,
        partida: partida || null,
        versao: 1,
        selo: 'autodeclarado',
        statusOperacional: 'pendente',
        autodeclarado: true,
        metricas: {
          jogos: numero(formData, 'jogos'),
          gols: numero(formData, 'gols'),
          assistencias: numero(formData, 'assistencias'),
          defesas: numero(formData, 'defesas'),
          cartoesAmarelos: numero(formData, 'cartoesAmarelos'),
          cartoesVermelhos: numero(formData, 'cartoesVermelhos'),
        },
      },
    });

    if (evidenciaUrl) {
      await payload.create({
        collection: 'evidencias',
        overrideAccess: false,
        user: usuario as never,
        depth: 0,
        data: {
          envio: envio.id,
          tipo: 'link',
          url: evidenciaUrl,
          status: 'pendente',
        },
      });
    }
  } catch (erro) {
    return { erro: mensagemDeErro(erro) };
  }

  revalidatePath('/estatisticas');
  revalidatePath('/revisao');
  return { ok: 'Estatística enviada. Ela entra na fila da liga e da equipe de scout com o selo autodeclarado.' };
};

export const revisarEstatistica = async (
  _anterior: EstadoDoFormulario,
  formData: FormData,
): Promise<EstadoDoFormulario> => {
  const { usuario } = await sessaoAtual();
  if (!usuario) return { erro: 'Entre para revisar estatísticas.' };

  const revisor = usuario as unknown as UsuarioRevisor;
  if (!podeRevisar(revisor)) return { erro: 'Sua conta não revisa estatísticas.' };

  const envioId = Number(texto(formData, 'envio'));
  const decisao = texto(formData, 'decisao');
  const observacoes = texto(formData, 'observacoes');

  if (!envioId) return { erro: 'Envio não identificado.' };
  if (!['aprovado', 'rejeitado', 'correcao-solicitada'].includes(decisao)) {
    return { erro: 'Escolha uma decisão.' };
  }
  if (observacoes.length < 5) return { erro: 'Descreva a revisão em pelo menos 5 caracteres.' };

  const pedido = texto(formData, 'trilha');
  const trilha = revisor.papel === 'superadmin' && ['liga', 'scout'].includes(pedido)
    ? (pedido as 'liga' | 'scout')
    : trilhaDoUsuario(revisor);

  try {
    const payload = await obterPayload();
    const envio = await payload.findByID({
      collection: 'envios-de-estatistica',
      id: envioId,
      depth: 0,
      overrideAccess: true,
    });

    await payload.create({
      collection: 'revisoes-de-estatistica',
      overrideAccess: false,
      user: usuario as never,
      depth: 0,
      data: {
        envio: envioId,
        trilha,
        decisao: decisao as 'aprovado' | 'rejeitado' | 'correcao-solicitada',
        observacoes,
        revisor: usuario.id,
        revisadoEm: new Date().toISOString(),
        versaoDosDados: (envio as { versao?: number }).versao ?? 1,
      },
    });
  } catch (erro) {
    return { erro: mensagemDeErro(erro) };
  }

  revalidatePath('/revisao');
  revalidatePath('/estatisticas');
  revalidatePath('/ranking');
  return { ok: 'Revisão registrada com responsável, data, observação e versão dos dados.' };
};