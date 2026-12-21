import type { Payload } from 'payload';
import { podeGerenciarLiga } from './campeonatos';
import type { UsuarioDeLiga } from './liga-admin';

export interface JogadorNaSumula {
  atletaId: number;
  nome: string;
  numero: number | null;
  titular: boolean;
  capitao: boolean;
  gols: number;
  assistencias: number;
  cartaoAmarelo: number;
  cartaoVermelho: number;
  cartaoAzul: number;
  entrouEm: number | null;
  saiuEm: number | null;
}

export interface LadoDaSumula {
  equipeId: number;
  nome: string;
  tecnico: string;
  capitao: string;
  jogadores: JogadorNaSumula[];
  faltasPrimeiro: number;
  faltasSegundo: number;
  tempoPrimeiro: number;
  tempoSegundo: number;
}

export interface SumulaParaGestao {
  id: number | null;
  jogo: {
    id: number;
    competicaoId: number | null;
    descricao: string;
    dataHora: string | null;
    local: string | null;
    status: string;
    rodada: number | null;
    fase: string | null;
    grupo: string | null;
    competicaoNome: string;
    categoria: string | null;
    golsMandante: number | null;
    golsVisitante: number | null;
    vencedorPorWo: 'mandante' | 'visitante' | null;
  };
  arbitragem: { arbitro: string; auxiliar1: string; auxiliar2: string; mesario: string };
  tempos: {
    inicioPrimeiro: string;
    fimPrimeiro: string;
    acrescimoPrimeiro: number | null;
    inicioSegundo: string;
    fimSegundo: string;
    acrescimoSegundo: number | null;
  };
  mandante: LadoDaSumula;
  visitante: LadoDaSumula;
  observacoes: string;
  status: 'rascunho' | 'publicada';
  publicadaEm: string | null;
  golsNaSumula: { mandante: number; visitante: number };
  divergenciaDePlacar: boolean;
}

const idDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id?: unknown }).id : valor;
  const convertido = Number(id);
  return Number.isNaN(convertido) ? null : convertido;
};

const textoDe = (valor: unknown): string => (typeof valor === 'string' ? valor : '');

const numeroDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined || valor === '') return null;
  const convertido = Number(valor);
  return Number.isFinite(convertido) ? convertido : null;
};

const jogadorDe = (registro: Record<string, unknown>): JogadorNaSumula | null => {
  const atleta = registro.atleta && typeof registro.atleta === 'object'
    ? (registro.atleta as { id?: unknown; nomeEsportivo?: string; nomeCompleto?: string })
    : null;
  const atletaId = idDe(registro.atleta);
  if (!atletaId) return null;

  return {
    atletaId,
    nome: atleta?.nomeEsportivo ?? atleta?.nomeCompleto ?? `Atleta ${atletaId}`,
    numero: numeroDe(registro.numero),
    titular: registro.titular === true,
    capitao: registro.capitao === true,
    gols: Number(registro.gols ?? 0) || 0,
    assistencias: Number(registro.assistencias ?? 0) || 0,
    cartaoAmarelo: Number(registro.cartaoAmarelo ?? 0) || 0,
    cartaoVermelho: Number(registro.cartaoVermelho ?? 0) || 0,
    cartaoAzul: Number(registro.cartaoAzul ?? 0) || 0,
    entrouEm: numeroDe(registro.entrouEm),
    saiuEm: numeroDe(registro.saiuEm),
  };
};

const ladoDe = (
  bruto: Record<string, unknown> | null | undefined,
  equipeId: number,
  nomeEquipe: string,
  elenco: JogadorNaSumula[],
): LadoDaSumula => {
  const grupo = bruto ?? {};
  const faltas = (grupo.faltas ?? {}) as Record<string, unknown>;
  const tempos = (grupo.pedidosDeTempo ?? {}) as Record<string, unknown>;

  const salvos = (Array.isArray(grupo.jogadores) ? grupo.jogadores : [])
    .map(item => jogadorDe(item as Record<string, unknown>))
    .filter((jogador): jogador is JogadorNaSumula => jogador !== null);

  const porAtleta = new Map(salvos.map(jogador => [jogador.atletaId, jogador]));
  const jogadores: JogadorNaSumula[] = salvos.map(jogador => ({ ...jogador }));

  for (const atleta of elenco) {
    if (!porAtleta.has(atleta.atletaId)) jogadores.push({ ...atleta });
  }

  return {
    equipeId,
    nome: nomeEquipe,
    tecnico: textoDe(grupo.tecnico),
    capitao: textoDe(grupo.capitao),
    jogadores,
    faltasPrimeiro: Number(faltas.primeiro ?? 0) || 0,
    faltasSegundo: Number(faltas.segundo ?? 0) || 0,
    tempoPrimeiro: Number(tempos.primeiro ?? 0) || 0,
    tempoSegundo: Number(tempos.segundo ?? 0) || 0,
  };
};

export const carregarSumulaParaGestao = async (
  payload: Payload,
  usuario: UsuarioDeLiga,
  jogoId: number,
): Promise<SumulaParaGestao | null> => {
  let jogo: Record<string, unknown>;
  try {
    jogo = (await payload.findByID({
      collection: 'jogos',
      id: jogoId,
      depth: 2,
      overrideAccess: true,
    })) as unknown as Record<string, unknown>;
  } catch {
    return null;
  }

  const ligaId = idDe(jogo.liga);
  if (!ligaId || !podeGerenciarLiga(usuario, ligaId)) return null;

  const mandanteId = idDe(jogo.equipeMandante);
  const visitanteId = idDe(jogo.equipeVisitante);
  if (!mandanteId || !visitanteId) return null;

  const [sumula, vinculos] = await Promise.all([
    payload.find({
      collection: 'sumulas',
      where: { jogo: { equals: jogoId } },
      limit: 1,
      depth: 2,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'vinculos',
      where: {
        and: [
          { equipe: { in: [mandanteId, visitanteId] } },
          { status: { equals: 'ativo' } },
        ],
      },
      sort: 'atleta',
      limit: 500,
      depth: 1,
      overrideAccess: true,
    }),
  ]);

  const elencos = new Map<number, JogadorNaSumula[]>();
  for (const vinculo of vinculos.docs as unknown as Array<Record<string, unknown>>) {
    const equipeId = idDe(vinculo.equipe);
    const atletaId = idDe(vinculo.atleta);
    if (!equipeId || !atletaId) continue;

    const atleta = vinculo.atleta && typeof vinculo.atleta === 'object'
      ? (vinculo.atleta as { nomeEsportivo?: string; nomeCompleto?: string })
      : null;

    const lista = elencos.get(equipeId) ?? [];
    lista.push({
      atletaId,
      nome: atleta?.nomeEsportivo ?? atleta?.nomeCompleto ?? `Atleta ${atletaId}`,
      numero: null,
      titular: false,
      capitao: false,
      gols: 0,
      assistencias: 0,
      cartaoAmarelo: 0,
      cartaoVermelho: 0,
      cartaoAzul: 0,
      entrouEm: null,
      saiuEm: null,
    });
    elencos.set(equipeId, lista);
  }

  for (const lista of elencos.values()) {
    lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  const registro = sumula.docs[0] as unknown as Record<string, unknown> | undefined;
  const mandanteBruto = registro?.mandante && typeof registro.mandante === 'object'
    ? (registro.mandante as Record<string, unknown>)
    : null;
  const visitanteBruto = registro?.visitante && typeof registro.visitante === 'object'
    ? (registro.visitante as Record<string, unknown>)
    : null;

  const mandante = ladoDe(
    mandanteBruto,
    mandanteId,
    String((jogo.equipeMandante as { nome?: string })?.nome ?? jogo.mandante ?? 'Mandante'),
    elencos.get(mandanteId) ?? [],
  );
  const visitante = ladoDe(
    visitanteBruto,
    visitanteId,
    String((jogo.equipeVisitante as { nome?: string })?.nome ?? jogo.visitante ?? 'Visitante'),
    elencos.get(visitanteId) ?? [],
  );

  const arbitragem = (registro?.arbitragem ?? {}) as Record<string, unknown>;
  const tempos = (registro?.tempos ?? {}) as Record<string, unknown>;
  const competicao = jogo.competicao && typeof jogo.competicao === 'object'
    ? (jogo.competicao as { nome?: string; categoria?: unknown })
    : null;
  const categoria = competicao?.categoria && typeof competicao.categoria === 'object'
    ? String((competicao.categoria as { nome?: string }).nome ?? '')
    : '';

  const golsMandante = mandante.jogadores.reduce((total, jogador) => total + jogador.gols, 0);
  const golsVisitante = visitante.jogadores.reduce((total, jogador) => total + jogador.gols, 0);
  const placarMandante = numeroDe(jogo.placarMandante);
  const placarVisitante = numeroDe(jogo.placarVisitante);
  const encerrado = jogo.status === 'encerrado' && !jogo.vencedorPorWo;

  return {
    id: registro ? Number(registro.id) : null,
    jogo: {
      id: jogoId,
      competicaoId: idDe(jogo.competicao),
      descricao: String(jogo.descricao ?? ''),
      dataHora: (jogo.dataHora as string | null) ?? null,
      local: (jogo.local as string | null) ?? null,
      status: String(jogo.status ?? 'agendado'),
      rodada: numeroDe(jogo.rodada),
      fase: (jogo.fase as string | null) ?? null,
      grupo: (jogo.grupo as string | null) ?? null,
      competicaoNome: competicao?.nome ?? 'Competição',
      categoria: categoria || null,
      golsMandante: placarMandante,
      golsVisitante: placarVisitante,
      vencedorPorWo: (jogo.vencedorPorWo as 'mandante' | 'visitante' | null) ?? null,
    },
    arbitragem: {
      arbitro: textoDe(arbitragem.arbitro),
      auxiliar1: textoDe(arbitragem.auxiliar1),
      auxiliar2: textoDe(arbitragem.auxiliar2),
      mesario: textoDe(arbitragem.mesario),
    },
    tempos: {
      inicioPrimeiro: textoDe(tempos.inicioPrimeiro),
      fimPrimeiro: textoDe(tempos.fimPrimeiro),
      acrescimoPrimeiro: numeroDe(tempos.acrescimoPrimeiro),
      inicioSegundo: textoDe(tempos.inicioSegundo),
      fimSegundo: textoDe(tempos.fimSegundo),
      acrescimoSegundo: numeroDe(tempos.acrescimoSegundo),
    },
    mandante,
    visitante,
    observacoes: textoDe(registro?.observacoes),
    status: registro?.status === 'publicada' ? 'publicada' : 'rascunho',
    publicadaEm: (registro?.publicadaEm as string | null) ?? null,
    golsNaSumula: { mandante: golsMandante, visitante: golsVisitante },
    divergenciaDePlacar:
      Boolean(registro)
      && encerrado
      && placarMandante !== null
      && placarVisitante !== null
      && (placarMandante !== golsMandante || placarVisitante !== golsVisitante),
  };
};