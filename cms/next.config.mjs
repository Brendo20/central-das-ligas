import { withPayload } from '@payloadcms/next/withPayload';

const emProducao = process.env.NODE_ENV === 'production';

/** Cabeçalhos de segurança aplicados a todas as respostas do CMS e do portal do atleta. */
const cabecalhos = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

if (emProducao) {
  cabecalhos.push({
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains; preload',
  });
}

export default withPayload({
  poweredByHeader: false,
  turbopack: {
    // Fixa a raiz do workspace nesta pasta: há lockfiles em diretórios pais.
    root: import.meta.dirname,
  },
  async headers() {
    return [{ source: '/:path*', headers: cabecalhos }];
  },
});