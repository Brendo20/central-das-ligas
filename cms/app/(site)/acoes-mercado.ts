'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../lib/sessao';
import { CHAVES_DE_FLAG, flagAtiva } from '../../lib/flags';
import type { DiaDaSemana, Modalidade, Periodo, Posicao } from '../../lib/dominio';

export interface EstadoDoMercado {
  erro?: string;
  ok?: string;
}

const texto = (formData: FormData, campo: string): string => String(formData.get(campo) ?? '').trim();

const mensagem = (erro: unknown): string =>
  erro && typeof erro === 'object' && 'message' in erro
    ? String((erro as { message: string }).message)
    : 'Não foi possível concluir.';

export const salvarMercado = async (
  _anterior: EstadoDoMercado,
  formData: FormData,
): Promise<EstadoDoMercado> => {
  const { usuario } = await sessaoAtual();
  if (!usuario) return { erro: 'Entre para editar o mercado.' };

  const payload = await obterPayload();
  if (!(await flagAtiva(payload, CHAVES_DE_FLAG.mercadoDeAtletas))) {
    return { erro: 'O Mercado de Atletas está desligado por feature flag.' };
  }

  const perfilResultado = await payload.find({
    collection: 'atletas',
    where: { usuario: { equals: usuario.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const atleta = perfilResultado.docs[0] as { id: number; menorDeIdade?: boolean } | undefined;
  if (!atleta) return { erro: 'Crie ou reivindique um perfil antes de usar o mercado.' };
  if (atleta.menorDeIdade) {
    return { erro: 'Atletas menores não participam do Mercado de Atletas.' };
  }

  const interesse = formData.get('interesse') === 'on';
  const modalidades = formData.getAll('modalidades').map(String) as Modalidade[];
  const categorias = formData.getAll('categorias').map(Number).filter(Boolean);
  const posicoes = formData.getAll('posicoes').map(String) as Posicao[];
  const visibilidade = (texto(formData, 'visibilidade') || 'ligas-autorizadas') as
    | 'publico'
    | 'ligas-autorizadas'
    | 'privado';
  const exibirContato = formData.get('exibirContato') === 'on';

  const dados = {
    atleta: atleta.id,
    interesseEmOportunidades: interesse,
    modalidades,
    categorias,
    posicoes,
    cidade: texto(formData, 'cidade') || null,
    regiao: texto(formData, 'regiao') || null,
    visibilidade,
    exibirContato,
  };

  try {
    const existentes = await payload.find({
      collection: 'preferencias',
      where: { atleta: { equals: atleta.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    const preferencia = existentes.docs[0] as { id: number } | undefined;

    if (preferencia) {
      await payload.update({
        collection: 'preferencias',
        id: preferencia.id,
        data: dados,
        user: usuario as never,
        overrideAccess: false,
      });
    } else {
      await payload.create({
        collection: 'preferencias',
        data: dados,
        user: usuario as never,
        overrideAccess: false,
      });
    }

    // Disponibilidade: substitui a grade inteira.
    const antigas = await payload.find({
      collection: 'disponibilidades',
      where: { atleta: { equals: atleta.id } },
      limit: 200,
      depth: 0,
      overrideAccess: true,
    });
    for (const disponibilidade of antigas.docs as Array<{ id: number }>) {
      await payload.delete({
        collection: 'disponibilidades',
        id: disponibilidade.id,
        user: usuario as never,
        overrideAccess: false,
      });
    }

    const marcadas = formData.getAll('disponibilidade').map(String);
    for (const marcada of marcadas) {
      const [dia, periodo] = marcada.split(':') as [DiaDaSemana, Periodo];
      if (!dia || !periodo) continue;
      await payload.create({
        collection: 'disponibilidades',
        data: { atleta: atleta.id, diaDaSemana: dia, periodo, ativo: true },
        user: usuario as never,
        overrideAccess: false,
      });
    }
  } catch (erro) {
    return { erro: mensagem(erro) };
  }

  revalidatePath('/mercado/perfil');
  revalidatePath('/mercado');
  return { ok: 'Preferências e disponibilidade atualizadas.' };
};

export const convidarDoMercado = async (formData: FormData): Promise<void> => {
  const { usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');

  const atleta = Number(formData.get('atleta'));
  const equipe = Number(formData.get('equipe'));
  const mensagemDoConvite = texto(formData, 'mensagem');

  if (!atleta || !equipe) redirect('/mercado?erro=Escolha%20atleta%20e%20equipe.');

  try {
    const payload = await obterPayload();
    if (!(await flagAtiva(payload, CHAVES_DE_FLAG.mercadoDeAtletas))) {
      throw new Error('O Mercado de Atletas está desligado por feature flag.');
    }

    const equipeDoc = await payload.findByID({
      collection: 'equipes',
      id: equipe,
      depth: 0,
      overrideAccess: true,
    });
    const ligaDaEquipe = (equipeDoc as { liga?: number | { id: number } }).liga;
    const ligaId = typeof ligaDaEquipe === 'object' && ligaDaEquipe ? ligaDaEquipe.id : (ligaDaEquipe as number);

    await payload.create({
      collection: 'convites',
      data: {
        atleta,
        equipe,
        liga: ligaId,
        status: 'enviado',
        mensagem: mensagemDoConvite || null,
      },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    redirect(`/mercado?erro=${encodeURIComponent(mensagem(erro))}`);
  }

  revalidatePath('/mercado');
  redirect('/mercado?ok=' + encodeURIComponent('Convite enviado ao atleta.'));
};