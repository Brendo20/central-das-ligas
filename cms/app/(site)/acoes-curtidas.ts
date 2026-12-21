'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { obterPayload, sessaoAtual } from '../../lib/sessao';
import { chaveDoPedido, consumirLimite } from '../../lib/limite-de-taxa';

export interface EstadoDaCurtida {
  erro?: string;
  ok?: string;
}

export const curtirAtleta = async (
  _anterior: EstadoDaCurtida,
  formData: FormData,
): Promise<EstadoDaCurtida> => {
  const { usuario } = await sessaoAtual();
  if (!usuario) return { erro: 'Entre para curtir.' };

  const alvo = Number(formData.get('alvo'));
  if (!alvo) return { erro: 'Atleta não identificado.' };

  const cabecalhos = await headers();
  const limite = await consumirLimite(chaveDoPedido(cabecalhos, 'curtir', String(usuario.id)), {
    maximo: 30,
    janelaSegundos: 60,
  });
  if (!limite.permitido) return { erro: 'Muitas curtidas em pouco tempo. Aguarde um instante.' };

  try {
    const payload = await obterPayload();
    const perfil = await payload.find({
      collection: 'atletas',
      where: { usuario: { equals: usuario.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    const quem = Number((perfil.docs[0] as { id?: number } | undefined)?.id ?? 0);

    await payload.create({
      collection: 'curtidas',
      data: { alvo, quem },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    const mensagem = erro && typeof erro === 'object' && 'message' in erro
      ? String((erro as { message: string }).message)
      : 'Não foi possível curtir.';
    return { erro: mensagem };
  }

  revalidatePath('/destaques');
  revalidatePath('/atleta/[slug]', 'page');
  return { ok: 'Curtida registrada.' };
};