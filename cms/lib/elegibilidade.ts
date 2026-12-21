/**
 * Regras de exibição pública.
 *
 * Um perfil só aparece em ranking, destaques, cards e perfil público quando:
 * - foi publicado por um administrador;
 * - foi verificado pelo superadministrador (antifraude);
 * - tem visibilidade pública.
 */
export interface PerfilParaExibicao {
  id: number;
  nomeEsportivo?: string | null;
  slug?: string | null;
  modalidade?: string | null;
  posicoes?: string[] | null;
  categoria?: { nome?: string | null } | number | null;
  foto?: { url?: string | null; filename?: string | null } | number | null;
  publicado?: boolean | null;
  verificado?: boolean | null;
  visibilidade?: string | null;
  menorDeIdade?: boolean | null;
  bio?: string | null;
}

export const ehElegivelPublico = (atleta: PerfilParaExibicao | null | undefined): boolean =>
  Boolean(atleta && atleta.publicado === true && atleta.verificado === true && atleta.visibilidade === 'publico');

export const perfilPublico = (atleta: PerfilParaExibicao) => ({
  id: atleta.id,
  nomeEsportivo: atleta.nomeEsportivo ?? null,
  slug: atleta.slug ?? null,
  modalidade: atleta.modalidade ?? null,
  posicoes: atleta.posicoes ?? [],
  categoria: atleta.categoria && typeof atleta.categoria === 'object' ? atleta.categoria.nome ?? null : null,
  foto: atleta.foto && typeof atleta.foto === 'object' ? atleta.foto.url ?? null : null,
  bio: atleta.bio ?? null,
});

export const seloDeVerificacao = (atleta: {
  verificadoPelaCentral?: boolean | null;
  verificadoPelaLiga?: boolean | null;
}): 'central' | 'liga' | 'ambos' | null => {
  if (atleta.verificadoPelaCentral && atleta.verificadoPelaLiga) return 'ambos';
  if (atleta.verificadoPelaCentral) return 'central';
  if (atleta.verificadoPelaLiga) return 'liga';
  return null;
};