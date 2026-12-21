const origemDoCms = (): string => {
  const cms = import.meta.env.CMS_URL;
  return cms ? new URL(cms).origin : '';
};

export interface FocoDaNoticia {
  desktop?: { x?: number | null; y?: number | null } | null;
  mobile?: { x?: number | null; y?: number | null } | null;
  card?: { x?: number | null; y?: number | null } | null;
}

/** Foto de capa: upload tem prioridade sobre a URL antiga. */
export const fotoDaNoticia = (noticia: {
  foto?: string | null;
  fotoUpload?: { url?: string | null } | number | null;
} | null | undefined): string | null => {
  const upload = noticia?.fotoUpload && typeof noticia.fotoUpload === 'object' ? noticia.fotoUpload.url : null;
  if (upload) return upload.startsWith('http') ? upload : `${origemDoCms()}${upload}`;
  return noticia?.foto ?? null;
};

/** Variáveis CSS com o ponto focal de cada formato. */
export const estiloDaImagem = (noticia: { foco?: FocoDaNoticia | null } | null | undefined): string => {
  const foco = noticia?.foco ?? {};
  const ponto = (chave: keyof FocoDaNoticia) => {
    const valor = foco[chave] ?? {};
    return `${valor?.x ?? 50}% ${valor?.y ?? 28}%`;
  };
  return `--foco-desktop:${ponto('desktop')};--foco-mobile:${ponto('mobile')};--foco-card:${ponto('card')}`;
};