import type { Access, FieldAccess, PayloadRequest, Where } from 'payload';

/** Filtro de acesso tipado sem a inferência de propriedades opcionais do TS. */
export const filtro = (condicao: Record<string, unknown>): Where => condicao as Where;

export type Papel = 'superadmin' | 'admin-liga' | 'scout' | 'atleta' | 'responsavel';

export interface UsuarioPainel {
  id: number | string;
  nome?: string;
  email?: string;
  papel?: Papel;
  ligas?: Array<number | string | { id: number | string }>;
}

export const PAPEIS: Array<{ label: string; value: Papel }> = [
  { label: 'Superadministrador', value: 'superadmin' },
  { label: 'Administrador de liga', value: 'admin-liga' },
  { label: 'Equipe de scout', value: 'scout' },
  { label: 'Atleta', value: 'atleta' },
  { label: 'Responsável legal', value: 'responsavel' },
];

export const usuarioAtual = (req: PayloadRequest): UsuarioPainel | null =>
  (req.user as UsuarioPainel | null) ?? null;

export const papelDe = (req: PayloadRequest): Papel | null => usuarioAtual(req)?.papel ?? null;

export const ehSuperadmin: Access = ({ req }) => papelDe(req) === 'superadmin';

export const estaAutenticado: Access = ({ req }) => Boolean(usuarioAtual(req));

export const apenasPapeis = (...papeis: Papel[]): Access => ({ req }) => {
  const papel = papelDe(req);
  return papel !== null && papeis.includes(papel);
};

/** Ids (ou objetos) de liga vinculados ao usuário administrativo. */
export const idsDeLigas = (usuario: UsuarioPainel | null): Array<number | string> =>
  (usuario?.ligas ?? []).map(liga => (typeof liga === 'object' ? liga.id : liga));

/** Admin de liga só enxerga o que pertence às ligas que administra. */
export const restritoALiga = (campo = 'liga'): Access => ({ req }) => {
  const usuario = usuarioAtual(req);
  if (!usuario) return false;
  if (usuario.papel === 'superadmin') return true;
  if (usuario.papel !== 'admin-liga') return false;
  const ids = idsDeLigas(usuario);
  if (ids.length === 0) return false;
  return filtro({ [campo]: { in: ids } });
};

/** Leitura: qualquer um quando publicado e público. */
export const leituraPublica = (): Access => () =>
  filtro({ publicado: { equals: true }, visibilidade: { equals: 'publico' } });

export const soSuperadmin: FieldAccess = ({ req }) => papelDe(req) === 'superadmin';

/**
 * Papel só é editável por superadmin. Exceção: enquanto não existe nenhum
 * usuário, o primeiro cadastro pode definir o papel inicial (bootstrap).
 */
export const campoPapel: FieldAccess = async ({ req }) => {
  if (papelDe(req) === 'superadmin') return true;
  const total = await req.payload.count({ collection: 'usuarios', overrideAccess: true });
  return total.totalDocs === 0;
};

export const campoVisivelPara = (...papeis: Papel[]): FieldAccess => ({ req }) => {
  const papel = papelDe(req);
  return papel !== null && papeis.includes(papel);
};

export const campoVisivelParaSuperadminOuAtleta: FieldAccess = ({ req }) => {
  const papel = papelDe(req);
  return papel === 'superadmin' || papel === 'atleta' || papel === 'responsavel';
};

export const campoEditavelPor = (...papeis: Papel[]): FieldAccess => ({ req }) => {
  const papel = papelDe(req);
  return papel !== null && papeis.includes(papel);
};