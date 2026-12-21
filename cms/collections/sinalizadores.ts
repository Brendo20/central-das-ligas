import type { CollectionConfig } from 'payload';
import { apenasPapeis, estaAutenticado } from '../lib/access';
import { CHAVES_DE_FLAG } from '../lib/flags';

export const Sinalizadores: CollectionConfig = {
  slug: 'sinalizadores',
  labels: { singular: 'Flag de recurso', plural: 'Flags de recurso' },
  admin: { useAsTitle: 'chave', group: 'Sistema', defaultColumns: ['chave', 'ativo', 'escopo'] },
  access: {
    read: estaAutenticado,
    create: apenasPapeis('superadmin'),
    update: apenasPapeis('superadmin'),
    delete: apenasPapeis('superadmin'),
  },
  fields: [
    {
      name: 'chave',
      type: 'select',
      required: true,
      unique: true,
      options: Object.values(CHAVES_DE_FLAG).map(chave => ({ label: chave, value: chave })),
    },
    { name: 'descricao', type: 'textarea', required: true },
    {
      name: 'ativo',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Ausência de registro ou flag desligada bloqueia o recurso.' },
    },
    {
      name: 'escopo',
      type: 'select',
      defaultValue: 'global',
      options: [
        { label: 'Global', value: 'global' },
        { label: 'Liga', value: 'liga' },
      ],
    },
    { name: 'liga', type: 'relationship', relationTo: 'ligas', admin: { condition: (_, siblingData) => siblingData?.escopo === 'liga' } },
  ],
};