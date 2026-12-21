import type { Payload } from 'payload';

export type OrigemDoErro = 'api' | 'admin' | 'portal' | 'tarefa';

export interface DadosDeErro {
  mensagem: string;
  origem?: OrigemDoErro;
  rota?: string;
  metodo?: string;
  status?: number;
  pilha?: string;
  contexto?: Record<string, unknown>;
}

const RETENCAO_PADRAO_DIAS = 30;
const JANELA_DE_DEDUPE_MS = 5000;

/** Evita gravar o mesmo erro duas vezes quando o Payload dispara o hook em camadas. */
const recentes = new Map<string, number>();

const truncar = (valor: string | undefined, limite: number): string | undefined =>
  valor ? valor.slice(0, limite) : undefined;

/**
 * Registra o erro de forma estruturada no log e na coleção `registros-de-erro`.
 * Nunca lança: observabilidade não pode derrubar a requisição original.
 */
export const registrarErro = async (payload: Payload | null, dados: DadosDeErro): Promise<void> => {
  const registro = {
    nivel: 'erro' as const,
    mensagem: truncar(dados.mensagem, 2000) ?? 'Erro sem mensagem',
    origem: dados.origem ?? 'api',
    rota: truncar(dados.rota, 500),
    metodo: truncar(dados.metodo, 20),
    status: dados.status,
    pilha: truncar(dados.pilha, 8000),
    contexto: dados.contexto,
  };

  try {
    console.error(JSON.stringify({ evento: 'erro', ...registro, em: new Date().toISOString() }));
  } catch {
    // console indisponível: segue para a persistência
  }

  if (!payload) return;

  const assinatura = `${registro.origem}|${registro.metodo ?? ''}|${registro.rota ?? ''}|${registro.mensagem}`;
  const agora = Date.now();
  const anterior = recentes.get(assinatura);
  if (anterior !== undefined && agora - anterior < JANELA_DE_DEDUPE_MS) return;
  recentes.set(assinatura, agora);

  if (recentes.size > 500) {
    for (const [chave, momento] of recentes) {
      if (agora - momento > JANELA_DE_DEDUPE_MS) recentes.delete(chave);
    }
  }

  try {
    await payload.create({
      collection: 'registros-de-erro',
      overrideAccess: true,
      depth: 0,
      data: registro,
    });
  } catch (erro) {
    try {
      console.error('[observabilidade] falha ao gravar registro de erro', erro);
    } catch {
      // sem saída disponível
    }
  }
};

/** Remove registros mais antigos que a retenção configurada. */
export const expurgarErrosAntigos = async (
  payload: Payload,
  dias = Number(process.env.RETENCAO_ERROS_DIAS ?? RETENCAO_PADRAO_DIAS) || RETENCAO_PADRAO_DIAS,
): Promise<{ removidos: number }> => {
  const limite = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();

  const antigos = await payload.find({
    collection: 'registros-de-erro',
    where: { createdAt: { less_than: limite } },
    limit: 200,
    depth: 0,
    overrideAccess: true,
  });

  let removidos = 0;
  for (const documento of antigos.docs) {
    try {
      await payload.delete({
        collection: 'registros-de-erro',
        id: documento.id,
        overrideAccess: true,
      });
      removidos += 1;
    } catch {
      // tenta na próxima execução
    }
  }

  return { removidos };
};