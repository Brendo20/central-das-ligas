'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../lib/sessao';
import { idsDasLigasDoUsuario, type UsuarioDeLiga } from '../../lib/liga-admin';
import { CRITERIOS_PADRAO } from '../../lib/classificacao';
import { ROTULOS_DE_FASE } from '../../collections/jogos';
import { slugDeNome } from '../../lib/dominio';
import { REGRA_DE_SLUG } from '../../lib/validacao';

const texto = (formData: FormData, campo: string): string =>
  String(formData.get(campo) ?? '').trim();

const numero = (valor: FormDataEntryValue | null): number | null => {
  const bruto = String(valor ?? '').trim();
  if (!bruto) return null;
  const convertido = Number(bruto);
  return Number.isFinite(convertido) ? convertido : null;
};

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

function voltar(caminho: string, tipo: 'ok' | 'erro', aviso: string): never {
  redirect(`${caminho}?${tipo}=${encodeURIComponent(aviso)}`);
}

const idDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id?: unknown }).id : valor;
  const convertido = Number(id);
  return Number.isNaN(convertido) ? null : convertido;
};

/** Confere se o usuário pode editar a competição e devolve o documento. */
const competicaoPermitida = async (
  payload: Awaited<ReturnType<typeof obterPayload>>,
  usuario: UsuarioDeLiga,
  id: number,
  caminho: string,
) => {
  let competicao: Record<string, unknown>;
  try {
    competicao = (await payload.findByID({
      collection: 'competicoes',
      id,
      depth: 0,
      overrideAccess: true,
    })) as unknown as Record<string, unknown>;
  } catch {
    voltar(caminho, 'erro', 'Campeonato não encontrado.');
  }

  const ligaId = idDe(competicao.liga);
  const permitido = usuario.papel === 'superadmin'
    || (ligaId !== null && idsDasLigasDoUsuario(usuario).includes(ligaId));
  if (!permitido) voltar(caminho, 'erro', 'Você só pode gerenciar campeonatos das suas ligas.');

  return { competicao, ligaId: ligaId as number };
};

const gruposComoIds = (competicao: Record<string, unknown>) => {
  const grupos = Array.isArray(competicao.grupos) ? competicao.grupos : [];
  return grupos.map(item => {
    const registro = item as { nome?: string; equipes?: unknown[] };
    return {
      nome: String(registro.nome ?? 'Grupo'),
      equipes: (registro.equipes ?? [])
        .map(equipe => idDe(equipe))
        .filter((equipe): equipe is number => equipe !== null),
    };
  });
};

export const criarCampeonato = async (formData: FormData): Promise<void> => {
  const { payload, usuario } = await sessaoAtual();
  exigirAdmin(usuario);
  const atual = usuario as unknown as UsuarioDeLiga;
  const lista = '/liga/campeonatos';

  const nome = texto(formData, 'nome');
  const temporada = texto(formData, 'temporada');
  const liga = numero(formData.get('liga'));
  const modalidade = texto(formData, 'modalidade');
  const categoria = numero(formData.get('categoria'));
  const formato = texto(formData, 'formato') || 'pontos-corridos';
  const tabelaFonte = texto(formData, 'tabelaFonte') === 'sistema' ? 'sistema' : 'externa';
  const tabelaUrl = texto(formData, 'tabelaUrl');
  const faseAtual = texto(formData, 'faseAtual');
  const descricao = texto(formData, 'descricao');

  if (!nome || !temporada || !liga || !modalidade) {
    voltar(lista, 'erro', 'Preencha nome, temporada, liga e modalidade.');
  }
  if (atual.papel !== 'superadmin' && !idsDasLigasDoUsuario(atual).includes(liga)) {
    voltar(lista, 'erro', 'Você só pode criar campeonatos das suas ligas.');
  }
  if (tabelaFonte === 'externa' && !tabelaUrl) {
    voltar(lista, 'erro', 'Informe a URL da tabela oficial ou escolha "Tabela no sistema".');
  }

  const slugBase = slugDeNome(`${nome} ${temporada}`);
  if (!REGRA_DE_SLUG.test(slugBase)) voltar(lista, 'erro', 'Não foi possível gerar o endereço do campeonato.');

  let slug = slugBase;
  const ocupado = await payload.find({
    collection: 'competicoes',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (ocupado.docs.length > 0) slug = slugDeNome(`${nome} ${temporada}`, Date.now().toString(36).slice(-4));

  let criadoId: number;
  try {
    const criado = await payload.create({
      collection: 'competicoes',
      overrideAccess: false,
      depth: 0,
      user: usuario as never,
      data: {
        nome,
        slug,
        liga,
        modalidade: modalidade as 'fut7' | 'campo' | 'futsal',
        categoria: categoria ?? null,
        temporada,
        tabelaFonte,
        tabelaUrl: tabelaUrl || null,
        formato: formato as 'pontos-corridos' | 'mata-mata' | 'grupos',
        faseAtual: faseAtual || null,
        descricao: descricao || null,
        pontuacao: { vitoria: 3, empate: 1, derrota: 0 },
        criteriosDeDesempate: CRITERIOS_PADRAO.map(criterio => ({ criterio })),
        grupos: [],
        ativa: true,
      },
    });
    criadoId = Number(criado.id);
  } catch (erro) {
    voltar(lista, 'erro', mensagem(erro));
  }

  revalidatePath(lista);
  redirect(`/liga/campeonatos/${criadoId}?ok=${encodeURIComponent('Campeonato criado. Agora cadastre grupos e jogos.')}`);
};

export const atualizarCampeonato = async (formData: FormData): Promise<void> => {
  const { payload, usuario } = await sessaoAtual();
  exigirAdmin(usuario);
  const atual = usuario as unknown as UsuarioDeLiga;

  const id = numero(formData.get('id'));
  if (!id) redirect('/liga/campeonatos');
  const caminho = `/liga/campeonatos/${id}`;
  await competicaoPermitida(payload, atual, id, caminho);

  const nome = texto(formData, 'nome');
  const temporada = texto(formData, 'temporada');
  const formato = texto(formData, 'formato') || 'pontos-corridos';
  const tabelaFonte = texto(formData, 'tabelaFonte') === 'sistema' ? 'sistema' : 'externa';
  const tabelaUrl = texto(formData, 'tabelaUrl');
  const faseAtual = texto(formData, 'faseAtual');
  const descricao = texto(formData, 'descricao');
  const ativa = formData.get('ativa') === 'on' || formData.get('ativa') === 'true';
  const vitoria = numero(formData.get('vitoria')) ?? 3;
  const empate = numero(formData.get('empate')) ?? 1;
  const derrota = numero(formData.get('derrota')) ?? 0;

  if (!nome || !temporada) voltar(caminho, 'erro', 'Nome e temporada são obrigatórios.');
  if (tabelaFonte === 'externa' && !tabelaUrl) {
    voltar(caminho, 'erro', 'Informe a URL da tabela oficial ou escolha "Tabela no sistema".');
  }

  try {
    await payload.update({
      collection: 'competicoes',
      id,
      overrideAccess: false,
      depth: 0,
      user: usuario as never,
      data: {
        nome,
        temporada,
        formato: formato as 'pontos-corridos' | 'mata-mata' | 'grupos',
        tabelaFonte,
        tabelaUrl: tabelaUrl || null,
        faseAtual: faseAtual || null,
        descricao: descricao || null,
        ativa,
        pontuacao: { vitoria, empate, derrota },
      },
    });
  } catch (erro) {
    voltar(caminho, 'erro', mensagem(erro));
  }

  revalidatePath(caminho);
  voltar(caminho, 'ok', 'Campeonato atualizado.');
};

export const adicionarGrupo = async (formData: FormData): Promise<void> => {
  const { payload, usuario } = await sessaoAtual();
  exigirAdmin(usuario);
  const atual = usuario as unknown as UsuarioDeLiga;

  const id = numero(formData.get('id'));
  const nome = texto(formData, 'grupo');
  if (!id) redirect('/liga/campeonatos');
  const caminho = `/liga/campeonatos/${id}`;
  if (!nome) voltar(caminho, 'erro', 'Informe o nome do grupo.');

  const { competicao } = await competicaoPermitida(payload, atual, id, caminho);
  const grupos = gruposComoIds(competicao);
  if (grupos.some(grupo => grupo.nome.toLowerCase() === nome.toLowerCase())) {
    voltar(caminho, 'erro', 'Já existe um grupo com esse nome.');
  }
  grupos.push({ nome, equipes: [] });

  try {
    await payload.update({
      collection: 'competicoes',
      id,
      overrideAccess: false,
      depth: 0,
      user: usuario as never,
      data: { grupos },
    });
  } catch (erro) {
    voltar(caminho, 'erro', mensagem(erro));
  }

  revalidatePath(caminho);
  voltar(caminho, 'ok', `Grupo "${nome}" adicionado.`);
};

export const removerGrupo = async (formData: FormData): Promise<void> => {
  const { payload, usuario } = await sessaoAtual();
  exigirAdmin(usuario);
  const atual = usuario as unknown as UsuarioDeLiga;

  const id = numero(formData.get('id'));
  const indice = numero(formData.get('indice'));
  if (!id) redirect('/liga/campeonatos');
  const caminho = `/liga/campeonatos/${id}`;
  if (indice === null) voltar(caminho, 'erro', 'Grupo inválido.');

  const { competicao } = await competicaoPermitida(payload, atual, id, caminho);
  const grupos = gruposComoIds(competicao);
  if (indice < 0 || indice >= grupos.length) voltar(caminho, 'erro', 'Grupo inválido.');
  grupos.splice(indice, 1);

  try {
    await payload.update({
      collection: 'competicoes',
      id,
      overrideAccess: false,
      depth: 0,
      user: usuario as never,
      data: { grupos },
    });
  } catch (erro) {
    voltar(caminho, 'erro', mensagem(erro));
  }

  revalidatePath(caminho);
  voltar(caminho, 'ok', 'Grupo removido.');
};

export const salvarEquipesDoGrupo = async (formData: FormData): Promise<void> => {
  const { payload, usuario } = await sessaoAtual();
  exigirAdmin(usuario);
  const atual = usuario as unknown as UsuarioDeLiga;

  const id = numero(formData.get('id'));
  const indice = numero(formData.get('indice'));
  if (!id) redirect('/liga/campeonatos');
  const caminho = `/liga/campeonatos/${id}`;
  if (indice === null) voltar(caminho, 'erro', 'Grupo inválido.');

  const { competicao } = await competicaoPermitida(payload, atual, id, caminho);
  const grupos = gruposComoIds(competicao);
  if (indice < 0 || indice >= grupos.length) voltar(caminho, 'erro', 'Grupo inválido.');

  const equipes = formData
    .getAll('equipes')
    .map(valor => Number(valor))
    .filter(valor => Number.isFinite(valor));

  grupos[indice] = { ...grupos[indice], equipes };

  try {
    await payload.update({
      collection: 'competicoes',
      id,
      overrideAccess: false,
      depth: 0,
      user: usuario as never,
      data: { grupos },
    });
  } catch (erro) {
    voltar(caminho, 'erro', mensagem(erro));
  }

  revalidatePath(caminho);
  voltar(caminho, 'ok', 'Equipes do grupo atualizadas.');
};

export const criarJogo = async (formData: FormData): Promise<void> => {
  const { payload, usuario } = await sessaoAtual();
  exigirAdmin(usuario);
  const atual = usuario as unknown as UsuarioDeLiga;

  const id = numero(formData.get('id'));
  if (!id) redirect('/liga/campeonatos');
  const caminho = `/liga/campeonatos/${id}`;

  const { competicao, ligaId } = await competicaoPermitida(payload, atual, id, caminho);

  const mandanteId = numero(formData.get('mandante'));
  const visitanteId = numero(formData.get('visitante'));
  const rodada = numero(formData.get('rodada'));
  const fase = texto(formData, 'fase') || 'pontos-corridos';
  const grupo = texto(formData, 'grupo') || null;
  const dataHora = texto(formData, 'dataHora');
  const local = texto(formData, 'local');

  if (!mandanteId || !visitanteId) voltar(caminho, 'erro', 'Escolha mandante e visitante.');
  if (mandanteId === visitanteId) voltar(caminho, 'erro', 'Mandante e visitante precisam ser diferentes.');
  if (!dataHora) voltar(caminho, 'erro', 'Informe a data e hora do jogo.');

  const equipes = await payload.find({
    collection: 'equipes',
    where: { id: { in: [mandanteId, visitanteId] } },
    limit: 2,
    depth: 0,
    overrideAccess: true,
  });
  if (equipes.docs.length !== 2) voltar(caminho, 'erro', 'Equipe não encontrada.');
  for (const equipe of equipes.docs as unknown as Array<{ id: number; liga?: unknown }>) {
    if (idDe(equipe.liga) !== ligaId) voltar(caminho, 'erro', 'As equipes precisam ser da liga do campeonato.');
  }

  const nomeMandante = (equipes.docs as unknown as Array<{ id: number; nome: string }>)
    .find(equipe => Number(equipe.id) === mandanteId)?.nome ?? 'Mandante';
  const nomeVisitante = (equipes.docs as unknown as Array<{ id: number; nome: string }>)
    .find(equipe => Number(equipe.id) === visitanteId)?.nome ?? 'Visitante';

  const data = new Date(dataHora);
  if (Number.isNaN(data.getTime())) voltar(caminho, 'erro', 'Data inválida.');

  const nomeCompeticao = String(competicao.nome ?? 'Campeonato');
  const descricao = `${nomeCompeticao}${rodada ? ` · Rodada ${rodada}` : ''} · ${ROTULOS_DE_FASE[fase] ?? fase}`;

  try {
    await payload.create({
      collection: 'jogos',
      overrideAccess: false,
      depth: 0,
      user: usuario as never,
      data: {
        descricao,
        liga: ligaId,
        competicao: id,
        rodada,
        fase: fase as never,
        grupo,
        mandante: nomeMandante,
        visitante: nomeVisitante,
        equipeMandante: mandanteId,
        equipeVisitante: visitanteId,
        dataHora: data.toISOString(),
        local: local || null,
        status: 'agendado',
      },
    });
  } catch (erro) {
    voltar(caminho, 'erro', mensagem(erro));
  }

  revalidatePath(caminho);
  voltar(caminho, 'ok', 'Jogo cadastrado.');
};

export const atualizarResultado = async (formData: FormData): Promise<void> => {
  const { payload, usuario } = await sessaoAtual();
  exigirAdmin(usuario);
  const atual = usuario as unknown as UsuarioDeLiga;

  const jogoId = numero(formData.get('jogo'));
  const competicaoId = numero(formData.get('id'));
  if (!jogoId || !competicaoId) redirect('/liga/campeonatos');
  const caminho = `/liga/campeonatos/${competicaoId}`;
  await competicaoPermitida(payload, atual, competicaoId, caminho);

  const status = texto(formData, 'status') || 'agendado';
  const wo = texto(formData, 'wo');
  const golsMandante = numero(formData.get('placarMandante'));
  const golsVisitante = numero(formData.get('placarVisitante'));

  if (status === 'encerrado' && !wo && (golsMandante === null || golsVisitante === null)) {
    voltar(caminho, 'erro', 'Informe o placar dos dois lados ou marque o vencedor por W.O.');
  }
  if ((golsMandante !== null && golsMandante < 0) || (golsVisitante !== null && golsVisitante < 0)) {
    voltar(caminho, 'erro', 'O placar não pode ser negativo.');
  }

  try {
    await payload.update({
      collection: 'jogos',
      id: jogoId,
      overrideAccess: false,
      depth: 0,
      user: usuario as never,
      data: {
        status: status as never,
        vencedorPorWo: (wo || null) as never,
        placarMandante: status === 'encerrado' ? golsMandante : null,
        placarVisitante: status === 'encerrado' ? golsVisitante : null,
      },
    });
  } catch (erro) {
    voltar(caminho, 'erro', mensagem(erro));
  }

  revalidatePath(caminho);
  voltar(caminho, 'ok', 'Resultado atualizado.');
};

export const cancelarJogo = async (formData: FormData): Promise<void> => {
  const { payload, usuario } = await sessaoAtual();
  exigirAdmin(usuario);
  const atual = usuario as unknown as UsuarioDeLiga;

  const jogoId = numero(formData.get('jogo'));
  const competicaoId = numero(formData.get('id'));
  if (!jogoId || !competicaoId) redirect('/liga/campeonatos');
  const caminho = `/liga/campeonatos/${competicaoId}`;
  await competicaoPermitida(payload, atual, competicaoId, caminho);

  try {
    await payload.update({
      collection: 'jogos',
      id: jogoId,
      overrideAccess: false,
      depth: 0,
      user: usuario as never,
      data: { status: 'cancelado', placarMandante: null, placarVisitante: null, vencedorPorWo: null },
    });
  } catch (erro) {
    voltar(caminho, 'erro', mensagem(erro));
  }

  revalidatePath(caminho);
  voltar(caminho, 'ok', 'Jogo cancelado.');
};

export const reabrirJogo = async (formData: FormData): Promise<void> => {
  const { payload, usuario } = await sessaoAtual();
  exigirAdmin(usuario);
  const atual = usuario as unknown as UsuarioDeLiga;

  const jogoId = numero(formData.get('jogo'));
  const competicaoId = numero(formData.get('id'));
  if (!jogoId || !competicaoId) redirect('/liga/campeonatos');
  const caminho = `/liga/campeonatos/${competicaoId}`;
  await competicaoPermitida(payload, atual, competicaoId, caminho);

  try {
    await payload.update({
      collection: 'jogos',
      id: jogoId,
      overrideAccess: false,
      depth: 0,
      user: usuario as never,
      data: { status: 'agendado', placarMandante: null, placarVisitante: null, vencedorPorWo: null },
    });
  } catch (erro) {
    voltar(caminho, 'erro', mensagem(erro));
  }

  revalidatePath(caminho);
  voltar(caminho, 'ok', 'Jogo reaberto.');
};