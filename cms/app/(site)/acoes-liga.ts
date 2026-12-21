'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../lib/sessao';
import { idsDasLigasDoUsuario, type UsuarioDeLiga } from '../../lib/liga-admin';

const mensagem = (erro: unknown): string => {
  if (erro && typeof erro === 'object' && 'message' in erro) {
    return String((erro as { message: string }).message);
  }
  return 'Não foi possível concluir.';
};

const exigirAdmin = (usuario: { papel?: string | null } | null) => {
  if (!usuario) redirect('/entrar');
  if (usuario.papel !== 'admin-liga' && usuario.papel !== 'superadmin') redirect('/painel');
};

export const aprovarSolicitacao = async (formData: FormData): Promise<void> => {
  const { usuario } = await sessaoAtual();
  exigirAdmin(usuario);

  const id = Number(formData.get('solicitacao'));
  if (!id) redirect('/liga?erro=Solicita%C3%A7%C3%A3o%20inv%C3%A1lida.');

  try {
    const payload = await obterPayload();
    await payload.update({
      collection: 'solicitacoes-de-vinculo',
      id,
      data: { status: 'aprovada' },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    redirect(`/liga?erro=${encodeURIComponent(mensagem(erro))}`);
  }

  revalidatePath('/liga');
  redirect('/liga?ok=' + encodeURIComponent('Vínculo aprovado e atleta adicionado ao elenco.'));
};

export const recusarSolicitacao = async (formData: FormData): Promise<void> => {
  const { usuario } = await sessaoAtual();
  exigirAdmin(usuario);

  const id = Number(formData.get('solicitacao'));
  if (!id) redirect('/liga?erro=Solicita%C3%A7%C3%A3o%20inv%C3%A1lida.');

  try {
    const payload = await obterPayload();
    await payload.update({
      collection: 'solicitacoes-de-vinculo',
      id,
      data: { status: 'recusada', observacoes: String(formData.get('observacoes') ?? '') || null },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    redirect(`/liga?erro=${encodeURIComponent(mensagem(erro))}`);
  }

  revalidatePath('/liga');
  redirect('/liga?ok=' + encodeURIComponent('Solicitação recusada.'));
};

export const encerrarVinculo = async (formData: FormData): Promise<void> => {
  const { usuario } = await sessaoAtual();
  exigirAdmin(usuario);

  const id = Number(formData.get('vinculo'));
  if (!id) redirect('/liga?erro=V%C3%ADnculo%20inv%C3%A1lido.');

  try {
    const payload = await obterPayload();
    await payload.update({
      collection: 'vinculos',
      id,
      data: { status: 'encerrado' },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    redirect(`/liga?erro=${encodeURIComponent(mensagem(erro))}`);
  }

  revalidatePath('/liga');
  redirect('/liga?ok=' + encodeURIComponent('Vínculo encerrado. O selo da liga foi removido, se aplicável.'));
};

export const aplicarSeloDaLiga = async (formData: FormData): Promise<void> => {
  const { usuario } = await sessaoAtual();
  exigirAdmin(usuario);

  const atleta = Number(formData.get('atleta'));
  if (!atleta) redirect('/liga?erro=Atleta%20inv%C3%A1lido.');

  try {
    const payload = await obterPayload();
    await payload.update({
      collection: 'atletas',
      id: atleta,
      data: { verificadoPelaLiga: true },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    redirect(`/liga?erro=${encodeURIComponent(mensagem(erro))}`);
  }

  revalidatePath('/liga');
  redirect('/liga?ok=' + encodeURIComponent('Perfil verificado pela liga.'));
};

export const removerSeloDaLiga = async (formData: FormData): Promise<void> => {
  const { usuario } = await sessaoAtual();
  exigirAdmin(usuario);

  const atleta = Number(formData.get('atleta'));
  if (!atleta) redirect('/liga?erro=Atleta%20inv%C3%A1lido.');

  try {
    const payload = await obterPayload();
    await payload.update({
      collection: 'atletas',
      id: atleta,
      data: { verificadoPelaLiga: false },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    redirect(`/liga?erro=${encodeURIComponent(mensagem(erro))}`);
  }

  revalidatePath('/liga');
  redirect('/liga?ok=' + encodeURIComponent('Selo da liga removido.'));
};

export const convidarAtleta = async (formData: FormData): Promise<void> => {
  const { usuario } = await sessaoAtual();
  exigirAdmin(usuario);

  const atleta = Number(formData.get('atleta'));
  const equipe = Number(formData.get('equipe'));
  const texto = String(formData.get('mensagem') ?? '').trim();

  if (!atleta || !equipe) redirect('/liga?erro=Escolha%20atleta%20e%20equipe.');

  try {
    const payload = await obterPayload();
    const ids = idsDasLigasDoUsuario(usuario as unknown as UsuarioDeLiga);
    const equipeDoc = await payload.findByID({
      collection: 'equipes',
      id: equipe,
      depth: 0,
      overrideAccess: true,
    });
    const ligaDaEquipe = (equipeDoc as { liga?: number | { id: number } }).liga;
    const ligaId = typeof ligaDaEquipe === 'object' && ligaDaEquipe ? ligaDaEquipe.id : (ligaDaEquipe as number);

    if (usuario?.papel === 'admin-liga' && !ids.map(String).includes(String(ligaId))) {
      throw new Error('Você só convida atletas para equipes da sua liga.');
    }

    await payload.create({
      collection: 'convites',
      data: {
        atleta,
        equipe,
        liga: ligaId,
        status: 'enviado',
        mensagem: texto || null,
      },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    redirect(`/liga?erro=${encodeURIComponent(mensagem(erro))}`);
  }

  revalidatePath('/liga');
  redirect('/liga?ok=' + encodeURIComponent('Convite enviado ao atleta.'));
};

export const aceitarConvite = async (formData: FormData): Promise<void> => {
  const { usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');

  const id = Number(formData.get('convite'));
  if (!id) redirect('/painel?erro=Convite%20inv%C3%A1lido.');

  try {
    const payload = await obterPayload();
    const perfil = await payload.find({
      collection: 'atletas',
      where: { usuario: { equals: usuario.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    const atleta = perfil.docs[0] as { menorDeIdade?: boolean } | undefined;
    if (atleta?.menorDeIdade) {
      throw new Error('Convite de atleta menor precisa do aceite do responsável legal.');
    }

    await payload.update({
      collection: 'convites',
      id,
      data: { status: 'aceito' },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    redirect(`/painel?erro=${encodeURIComponent(mensagem(erro))}`);
  }

  revalidatePath('/painel');
  redirect('/painel?ok=' + encodeURIComponent('Convite aceito. Você entrou no elenco da equipe.'));
};

export const recusarConvite = async (formData: FormData): Promise<void> => {
  const { usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');

  const id = Number(formData.get('convite'));
  if (!id) redirect('/painel?erro=Convite%20inv%C3%A1lido.');

  try {
    const payload = await obterPayload();
    await payload.update({
      collection: 'convites',
      id,
      data: { status: 'recusado' },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    redirect(`/painel?erro=${encodeURIComponent(mensagem(erro))}`);
  }

  revalidatePath('/painel');
  redirect('/painel?ok=' + encodeURIComponent('Convite recusado.'));
};