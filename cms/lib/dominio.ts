export type Modalidade = 'fut7' | 'campo' | 'futsal';

export const MODALIDADES: Array<{ label: string; value: Modalidade }> = [
  { label: 'Fut7', value: 'fut7' },
  { label: 'Futebol de campo', value: 'campo' },
  { label: 'Futsal', value: 'futsal' },
];

export const POSICOES = [
  { label: 'Goleiro', value: 'goleiro' },
  { label: 'Fixo', value: 'fixo' },
  { label: 'Ala', value: 'ala' },
  { label: 'Pivô', value: 'pivo' },
  { label: 'Lateral', value: 'lateral' },
  { label: 'Zagueiro', value: 'zagueiro' },
  { label: 'Volante', value: 'volante' },
  { label: 'Meia', value: 'meia' },
  { label: 'Atacante', value: 'atacante' },
];

export type Posicao =
  | 'goleiro'
  | 'fixo'
  | 'ala'
  | 'pivo'
  | 'lateral'
  | 'zagueiro'
  | 'volante'
  | 'meia'
  | 'atacante';

export const DIAS_DA_SEMANA = [
  { label: 'Segunda-feira', value: 'segunda' },
  { label: 'Terça-feira', value: 'terca' },
  { label: 'Quarta-feira', value: 'quarta' },
  { label: 'Quinta-feira', value: 'quinta' },
  { label: 'Sexta-feira', value: 'sexta' },
  { label: 'Sábado', value: 'sabado' },
  { label: 'Domingo', value: 'domingo' },
];

export const PERIODOS = [
  { label: 'Manhã', value: 'manha' },
  { label: 'Tarde', value: 'tarde' },
  { label: 'Noite', value: 'noite' },
];

export type DiaDaSemana = 'segunda' | 'terca' | 'quarta' | 'quinta' | 'sexta' | 'sabado' | 'domingo';
export type Periodo = 'manha' | 'tarde' | 'noite';

export const VISIBILIDADES = [
  { label: 'Público', value: 'publico' },
  { label: 'Somente ligas autorizadas', value: 'ligas-autorizadas' },
  { label: 'Privado', value: 'privado' },
];

export const SELOS = [
  { label: 'Autodeclarado', value: 'autodeclarado' },
  { label: 'Revisado pela liga', value: 'revisado-pela-liga' },
  { label: 'Revisado pelo scout', value: 'revisado-pelo-scout' },
  { label: 'Revisado por ambos', value: 'revisado-por-ambos' },
  { label: 'Em revisão', value: 'em-revisao' },
];

export const STATUS_OPERACIONAL = [
  { label: 'Pendente', value: 'pendente' },
  { label: 'Em análise', value: 'em-analise' },
  { label: 'Aprovado', value: 'aprovado' },
  { label: 'Rejeitado', value: 'rejeitado' },
  { label: 'Correção solicitada', value: 'correcao-solicitada' },
];

export const FORMATOS_DE_CARD = [
  { label: 'Feed (1080 × 1350)', value: 'feed' },
  { label: 'Stories (1080 × 1920)', value: 'stories' },
];

export const DIMENSOES_DO_FORMATO: Record<'feed' | 'stories', { largura: number; altura: number }> = {
  feed: { largura: 1080, altura: 1350 },
  stories: { largura: 1080, altura: 1920 },
};

export const EVENTOS_DE_NOTIFICACAO = [
  { label: 'Cadastro de atleta', value: 'cadastro-atleta' },
  { label: 'Solicitação de vínculo', value: 'solicitacao-vinculo' },
  { label: 'Aprovação de vínculo', value: 'aprovacao-vinculo' },
  { label: 'Recusa de vínculo', value: 'recusa-vinculo' },
  { label: 'Convite esportivo', value: 'convite-esportivo' },
  { label: 'Reivindicação de perfil', value: 'reivindicacao-perfil' },
  { label: 'Solicitação de revisão de estatística', value: 'solicitacao-revisao' },
  { label: 'Aprovação de estatística', value: 'aprovacao-estatistica' },
  { label: 'Rejeição de estatística', value: 'rejeicao-estatistica' },
  { label: 'Correção de estatística', value: 'correcao-estatistica' },
];

export const IDADE_ADULTA = 18;

/** Data de nascimento (ISO) convertida em idade completa na data de referência. */
export const idadeEm = (dataDeNascimento: string | Date, referencia: Date = new Date()): number | null => {
  const nascimento = new Date(dataDeNascimento);
  if (Number.isNaN(nascimento.getTime())) return null;
  let idade = referencia.getFullYear() - nascimento.getFullYear();
  const mes = referencia.getMonth() - nascimento.getMonth();
  if (mes < 0 || (mes === 0 && referencia.getDate() < nascimento.getDate())) idade -= 1;
  return idade;
};

export const ehMenorDeIdade = (dataDeNascimento?: string | Date | null): boolean => {
  if (!dataDeNascimento) return false;
  const idade = idadeEm(dataDeNascimento);
  return idade !== null && idade < IDADE_ADULTA;
};

/** Normaliza nome para comparação de duplicidade e para exibição em card. */
export const normalizarNome = (nome: string): string =>
  nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Slug estável a partir do nome esportivo. */
export const slugDeNome = (nome: string, sufixo?: string): string => {
  const base = normalizarNome(nome).replace(/\s+/g, '-').slice(0, 60) || 'atleta';
  return sufixo ? `${base}-${sufixo}` : base;
};

const NOMES_GENERICOS = new Set([
  'teste', 'test', 'testando', 'admin', 'administrador', 'adm', 'atleta', 'atletas',
  'jogador', 'jogadora', 'perfil', 'fake', 'falso', 'anonimo', 'anonima', 'usuario',
  'user', 'conta', 'login', 'time', 'equipe', 'selecao', 'brasil', 'fulano',
  'beltrano', 'ciclano', 'abc', 'aaa', 'xxx', 'asdf', 'qwerty', 'nenhum', 'sem nome',
]);

/**
 * Nome esportivo não pode ser genérico, numérico ou repetitivo.
 * É uma barreira simples contra perfis vazios criados para inflar scout e curtidas.
 */
export const validarNomeEsportivo = (nome: string): string | null => {
  const limpo = nome.trim();
  const normalizado = normalizarNome(limpo);

  if (limpo.length < 3) return 'O nome esportivo precisa de pelo menos 3 caracteres.';
  if (limpo.length > 60) return 'O nome esportivo pode ter no máximo 60 caracteres.';
  if (NOMES_GENERICOS.has(normalizado)) {
    return 'Nome esportivo genérico não é aceito. Use o nome pelo qual você é conhecido nas ligas.';
  }
  if (/^\d+$/.test(limpo)) return 'O nome esportivo não pode ser apenas números.';
  if (/^(.)\1+$/.test(normalizado.replace(/\s/g, ''))) {
    return 'Nome esportivo repetitivo não é aceito.';
  }

  return null;
};