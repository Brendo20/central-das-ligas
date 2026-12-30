import type { CollectionConfig } from 'payload';
import { apenasPapeis } from '../lib/access';
import { validarSlug } from '../lib/validacao';

/** Mantém o modelo editorial já documentado em docs/especificacao.md. */
export const Noticias: CollectionConfig = {
  slug: 'noticias',
  labels: { singular: 'Notícia', plural: 'Notícias' },
  admin: { useAsTitle: 'titulo', group: 'Editorial' },
  versions: { drafts: true },
  access: {
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
    create: apenasPapeis('superadmin', 'admin-liga'),
    update: apenasPapeis('superadmin', 'admin-liga'),
    delete: apenasPapeis('superadmin'),
  },
  fields: [
    { name: 'titulo', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, validate: validarSlug },
    {
      name: 'texto',
      type: 'textarea',
      required: true,
      admin: {
        rows: 18,
        description: 'Texto da matéria. Use uma linha em branco entre parágrafos.',
      },
    },
    { name: 'foto', type: 'text', label: 'URL da foto de capa' },
    {
      name: 'fotoUpload',
      type: 'relationship',
      relationTo: 'midia',
      label: 'Foto de capa (upload)',
      admin: { description: 'Tem prioridade sobre a URL. Uma única foto serve todos os formatos.' },
    },
    {
      name: 'foco',
      type: 'group',
      label: 'Enquadramento da foto',
      admin: {
        description: 'Arraste o ponto em cada formato. O mesmo arquivo é usado em todos.',
        components: {
          Field: { path: '/components/FocoDaImagem#FocoDaImagem' },
        },
      },
      fields: [
        {
          name: 'desktop',
          type: 'group',
          label: 'Desktop',
          fields: [
            { name: 'x', type: 'number', defaultValue: 50, min: 0, max: 100 },
            { name: 'y', type: 'number', defaultValue: 28, min: 0, max: 100 },
          ],
        },
        {
          name: 'mobile',
          type: 'group',
          label: 'Mobile',
          fields: [
            { name: 'x', type: 'number', defaultValue: 50, min: 0, max: 100 },
            { name: 'y', type: 'number', defaultValue: 28, min: 0, max: 100 },
          ],
        },
        {
          name: 'card',
          type: 'group',
          label: 'Lista e cards',
          fields: [
            { name: 'x', type: 'number', defaultValue: 50, min: 0, max: 100 },
            { name: 'y', type: 'number', defaultValue: 28, min: 0, max: 100 },
          ],
        },
      ],
    },
    {
      name: 'ligas',
      type: 'relationship',
      relationTo: 'ligas',
      hasMany: true,
      admin: { description: 'Ligas relacionadas à matéria. Alimenta a página da liga.' },
    },
    {
      name: 'equipes',
      type: 'relationship',
      relationTo: 'equipes',
      hasMany: true,
      admin: { description: 'Times citados na matéria. Alimenta a página da equipe.' },
    },
  ],
};