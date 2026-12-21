export const dataCurta = (valor?: string | null): string => {
  if (!valor) return '—';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(data);
};

export const rotuloSelo: Record<string, string> = {
  'autodeclarado': 'Autodeclarado',
  'revisado-pela-liga': 'Revisado pela liga',
  'revisado-pelo-scout': 'Revisado pelo scout',
  'revisado-por-ambos': 'Revisado por ambos',
  'em-revisao': 'Em revisão',
};

export const rotuloStatus: Record<string, string> = {
  pendente: 'Pendente',
  'em-analise': 'Em análise',
  aprovado: 'Aprovado',
  rejeitado: 'Rejeitado',
  'correcao-solicitada': 'Correção solicitada',
};

export const rotuloTrilha: Record<string, string> = {
  liga: 'Liga',
  scout: 'Scout',
};

export const rotuloDecisao: Record<string, string> = {
  aprovado: 'Aprovado',
  rejeitado: 'Rejeitado',
  'correcao-solicitada': 'Correção solicitada',
};

export const classeDoSelo = (selo?: string | null): string => {
  if (selo === 'revisado-por-ambos') return 'selo ok';
  if (selo && selo.startsWith('revisado')) return 'selo ok';
  if (selo === 'em-revisao') return 'selo pendente';
  return 'selo';
};

export const classeDoStatus = (status?: string | null): string => {
  if (status === 'aprovado') return 'selo ok';
  if (status === 'rejeitado') return 'selo recusado';
  if (status === 'correcao-solicitada') return 'selo pendente';
  return 'selo pendente';
};