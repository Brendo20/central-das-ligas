'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { NOME_DO_COOKIE, obterPayload, sessaoAtual } from '../../lib/sessao';
import { CHAVES_DE_FLAG, exigirFlag } from '../../lib/flags';
import { slugDeNome } from '../../lib/dominio';
import { chaveDoPedido, consumirLimite } from '../../lib/limite-de-taxa';

export interface EstadoDoFormulario {
  erro?: string;
  ok?: string;
}

const aplicarLimite = async (
  rota: string,
  identificador: string | undefined,
  maximo: number,
  janelaSegundos: number,
): Promise<boolean> => {
  const cabecalhos = await headers();
  const resultado = await consumirLimite(chaveDoPedido(cabecalhos, rota, identificador), {
    maximo,
    janelaSegundos,
  });
  return resultado.permitido;
};

const mensagemDeLimite = 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.';

const texto = (formData: FormData, campo: string): string =>
  String(formData.get(campo) ?? '').trim();

const mensagemDeErro = (erro: unknown): string => {
  if (erro && typeof erro === 'object' && 'message' in erro) {
    const mensagem = String((erro as { message: string }).message);
    if (mensagem.includes('verify') || mensagem.includes('verified')) {
      return 'Confirme seu e-mail antes de entrar. O link está na caixa de saída do painel.';
    }
    return mensagem;
  }
  return 'Não foi possível concluir. Tente novamente.';
};

export const entrar = async (_anterior: EstadoDoFormulario, formData: FormData): Promise<EstadoDoFormulario> => {
  const email = texto(formData, 'email').toLowerCase();
  const senha = String(formData.get('senha') ?? '');

  if (!email || !senha) return { erro: 'Informe e-mail e senha.' };
  if (!(await aplicarLimite('entrar', email, 10, 60))) return { erro: mensagemDeLimite };

  try {
    const payload = await obterPayload();
    const resultado = await payload.login({
      collection: 'usuarios',
      data: { email, password: senha },
    });

    if (!resultado.token) return { erro: 'E-mail ou senha inválidos.' };

    const jar = await cookies();
    jar.set(NOME_DO_COOKIE, resultado.token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production' && process.env.AMBIENTE !== 'homologacao',
      maxAge: 60 * 60 * 2,
    });
  } catch (erro) {
    return { erro: mensagemDeErro(erro) };
  }

  redirect('/painel');
};

export const sair = async (): Promise<void> => {
  const jar = await cookies();
  jar.delete(NOME_DO_COOKIE);
  redirect('/');
};

export const registrarAtleta = async (_anterior: EstadoDoFormulario, formData: FormData): Promise<EstadoDoFormulario> => {
  const nome = texto(formData, 'nome');
  const email = texto(formData, 'email').toLowerCase();
  const senha = String(formData.get('senha') ?? '');
  const nomeEsportivo = texto(formData, 'nomeEsportivo');
  const nomeCompleto = texto(formData, 'nomeCompleto');
  const dataNascimento = texto(formData, 'dataNascimento');
  const modalidade = (texto(formData, 'modalidade') || 'fut7') as 'fut7' | 'campo' | 'futsal';

  if (!nome || !email || !senha || !nomeEsportivo || !nomeCompleto || !dataNascimento) {
    return { erro: 'Preencha todos os campos obrigatórios.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: 'Informe um e-mail válido.' };
  if (senha.length < 8) return { erro: 'A senha precisa de pelo menos 8 caracteres.' };
  if (nomeEsportivo.length < 2 || nomeEsportivo.length > 60) {
    return { erro: 'O nome esportivo deve ter entre 2 e 60 caracteres.' };
  }
  if (!(await aplicarLimite('cadastro', email, 5, 600))) return { erro: mensagemDeLimite };

  const payload = await obterPayload();

  try {
    await exigirFlag(payload, CHAVES_DE_FLAG.autocadastroAtleta);
  } catch {
    return { erro: 'O autocadastro de atletas está desligado no momento.' };
  }

  const existente = await payload.find({
    collection: 'usuarios',
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (existente.docs.length > 0) {
    return {
      erro: 'Este e-mail já tem conta. Entre no painel e use a reivindicação de perfil se o cadastro esportivo já existir.',
    };
  }

  const dataIso = (() => {
    const convertida = new Date(dataNascimento);
    return Number.isNaN(convertida.getTime()) ? dataNascimento : convertida.toISOString();
  })();

  const perfilExistente = await payload.find({
    collection: 'atletas',
    where: {
      and: [{ nomeCompleto: { equals: nomeCompleto } }, { dataNascimento: { equals: dataIso } }],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (perfilExistente.docs.length > 0) {
    return {
      erro: 'Já existe um perfil com este nome e data de nascimento. Entre na sua conta e use a reivindicação de perfil.',
    };
  }

  const slugBase = slugDeNome(nomeEsportivo);
  const slugOcupado = await payload.find({
    collection: 'atletas',
    where: { slug: { equals: slugBase } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const slug = slugOcupado.docs.length > 0
    ? slugDeNome(nomeEsportivo, Date.now().toString(36).slice(-4))
    : slugBase;

  let contaCriada: number | null = null;

  try {
    const usuario = await payload.create({
      collection: 'usuarios',
      overrideAccess: true,
      depth: 0,
      data: { nome, email, password: senha, papel: 'atleta' },
    });
    contaCriada = usuario.id as number;

    await payload.create({
      collection: 'atletas',
      overrideAccess: true,
      depth: 0,
      data: {
        slug,
        usuario: usuario.id,
        nomeEsportivo,
        nomeCompleto,
        dataNascimento: dataIso,
        modalidade,
        publicado: false,
        visibilidade: 'ligas-autorizadas',
      },
    });
  } catch (erro) {
    // Cadastro é atômico na intenção: tentamos remover a conta criada.
    // Se houver vínculo (notificação, por exemplo), a conta fica e o atleta
    // pode entrar e reivindicar o perfil existente.
    if (contaCriada !== null) {
      try {
        await payload.delete({ collection: 'usuarios', id: contaCriada, overrideAccess: true });
      } catch {
        // silencioso: o erro original é o que importa para o atleta
      }
    }
    return { erro: mensagemDeErro(erro) };
  }

  return {
    ok: 'Cadastro criado. Confirme o e-mail para entrar. Se estiver testando localmente, o e-mail fica na caixa de saída do painel até a fila ser processada.',
  };
};

export const atualizarPerfil = async (_anterior: EstadoDoFormulario, formData: FormData): Promise<EstadoDoFormulario> => {
  const { usuario } = await sessaoAtual();
  if (!usuario) return { erro: 'Entre para editar o perfil.' };

  const payload = await obterPayload();
  const perfil = await payload.find({
    collection: 'atletas',
    where: { usuario: { equals: usuario.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const atleta = perfil.docs[0] as { id: number } | undefined;
  if (!atleta) return { erro: 'Sua conta ainda não tem perfil de atleta.' };

  const dados: Record<string, unknown> = {
    nomeEsportivo: texto(formData, 'nomeEsportivo'),
    bio: texto(formData, 'bio') || null,
    visibilidade: texto(formData, 'visibilidade') || 'ligas-autorizadas',
    modalidade: (texto(formData, 'modalidade') || 'fut7') as 'fut7' | 'campo' | 'futsal',
    posicoes: formData.getAll('posicoes').map(String),
  };

  if (!dados.nomeEsportivo) return { erro: 'O nome esportivo é obrigatório.' };

  try {
    await payload.update({
      collection: 'atletas',
      id: atleta.id,
      data: dados,
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    return { erro: mensagemDeErro(erro) };
  }

  revalidatePath('/painel');
  return { ok: 'Perfil atualizado.' };
};

export const solicitarVinculo = async (_anterior: EstadoDoFormulario, formData: FormData): Promise<EstadoDoFormulario> => {
  const { usuario } = await sessaoAtual();
  if (!usuario) return { erro: 'Entre para solicitar vínculo.' };

  const equipeId = Number(texto(formData, 'equipe'));
  if (!equipeId) return { erro: 'Escolha a equipe.' };

  const payload = await obterPayload();
  const perfil = await payload.find({
    collection: 'atletas',
    where: { usuario: { equals: usuario.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const atleta = perfil.docs[0] as { id: number } | undefined;
  if (!atleta) return { erro: 'Crie ou reivindique um perfil antes de pedir vínculo.' };

  try {
    const equipe = await payload.findByID({
      collection: 'equipes',
      id: equipeId,
      depth: 0,
      overrideAccess: true,
    });
    if (!(equipe as { ativo?: boolean }).ativo) return { erro: 'Esta equipe não está disponível.' };
    const ligaId = (equipe as { liga?: number | { id: number } }).liga;

    await payload.create({
      collection: 'solicitacoes-de-vinculo',
      data: {
        atleta: atleta.id,
        equipe: equipeId,
        liga: typeof ligaId === 'object' && ligaId ? ligaId.id : (ligaId as number),
        status: 'pendente',
      },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    return { erro: mensagemDeErro(erro) };
  }

  revalidatePath('/painel');
  return { ok: 'Solicitação enviada. A liga decide e o histórico fica registrado.' };
};

export const reivindicarPerfil = async (_anterior: EstadoDoFormulario, formData: FormData): Promise<EstadoDoFormulario> => {
  const { usuario } = await sessaoAtual();
  if (!usuario) return { erro: 'Entre para reivindicar um perfil.' };

  const atleta = Number(texto(formData, 'atleta'));
  const evidencia = texto(formData, 'evidencia');
  if (!atleta) return { erro: 'Escolha o perfil que deseja reivindicar.' };
  if (evidencia.length < 10) return { erro: 'Descreva uma evidência com pelo menos 10 caracteres.' };

  const payload = await obterPayload();
  const jaTemPerfil = await payload.find({
    collection: 'atletas',
    where: { usuario: { equals: usuario.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (jaTemPerfil.docs.length > 0) {
    return { erro: 'Sua conta já está vinculada a um perfil de atleta.' };
  }

  try {
    await payload.create({
      collection: 'reivindicacoes-de-perfil',
      data: { atleta, evidencia, status: 'pendente', solicitante: usuario.id },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch (erro) {
    return { erro: mensagemDeErro(erro) };
  }

  revalidatePath('/painel');
  return { ok: 'Reivindicação enviada. O superadministrador analisa e você recebe uma notificação.' };
};

export const marcarNotificacaoLida = async (formData: FormData): Promise<void> => {
  const { usuario } = await sessaoAtual();
  if (!usuario) return;

  const id = Number(texto(formData, 'notificacao'));
  if (!id) return;

  const payload = await obterPayload();
  try {
    await payload.update({
      collection: 'notificacoes',
      id,
      data: { lidaEm: new Date().toISOString() },
      user: usuario as never,
      overrideAccess: false,
    });
  } catch {
    return;
  }

  revalidatePath('/painel');
};