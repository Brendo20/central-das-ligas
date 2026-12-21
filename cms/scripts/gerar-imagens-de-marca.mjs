/**
 * Gera os assets de marca do portal (Open Graph e favicon).
 * Rode de `cms/`: `node scripts/gerar-imagens-de-marca.mjs`
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

const destino = resolve(import.meta.dirname, '..', '..', 'public');
await mkdir(destino, { recursive: true });

const og = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="fundo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#281044"/>
      <stop offset="1" stop-color="#4c1d95"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#fundo)"/>
  <circle cx="1040" cy="120" r="220" fill="#6422ab" opacity="0.45"/>
  <circle cx="150" cy="560" r="180" fill="#dfbfff" opacity="0.12"/>
  <text x="72" y="292" fill="#ffffff" font-family="Arial Black, Arial, sans-serif" font-size="104" font-style="italic" font-weight="900" letter-spacing="-4">Central</text>
  <text x="72" y="404" fill="#dfbfff" font-family="Arial Black, Arial, sans-serif" font-size="104" font-style="italic" font-weight="900" letter-spacing="-4">das Ligas</text>
  <rect x="72" y="452" width="96" height="8" rx="4" fill="#dfbfff"/>
  <text x="72" y="522" fill="#ffffff" font-family="Arial, sans-serif" font-size="34" opacity="0.9">Futebol amador com informação verificada</text>
</svg>`;

await sharp(Buffer.from(og)).png({ quality: 92 }).toFile(resolve(destino, 'og-padrao.png'));

const favicon = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#281044"/>
  <text x="32" y="45" text-anchor="middle" fill="#dfbfff" font-family="Arial Black, Arial, sans-serif" font-size="34" font-style="italic" font-weight="900">CL</text>
</svg>`;

await sharp(Buffer.from(favicon)).resize(64, 64).png().toFile(resolve(destino, 'favicon.png'));
await writeFile(resolve(destino, 'favicon.svg'), favicon.trim(), 'utf8');

console.log(`Assets gerados em ${destino}`);