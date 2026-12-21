import type { CollectionConfig } from 'payload';
import { apenasPapeis } from '../lib/access';
import { MODALIDADES } from '../lib/dominio';
import { validarSlug } from '../lib/validacao';

export const Categorias: CollectionConfig = {
  slug: 'categorias',
  labels: { singular: 'Categoria', plural: 'Categorias' },
  admin: { useAsTitle: 'nome', group: 'Scout', defaultColumns: ['nome', 'modalidade', 'tipo', 'ativo'] },
  access: {
    read: () => true,
    create: apenasPapeis('superadmin'),
    update: apenasPapeis('superadmin'),
    delete: apenasPapeis('superadmin'),
  },
  fields: [
    { name: 'nome', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, validate: validarSlug },
    { name: 'modalidade', type: 'select', required: true, options: MODALIDADES },
    {
      name: 'tipo',
      type: 'select',
      required: true,
      options: [
        { label: 'Base', value: 'base' },
        { label: 'Adulto', value: 'adulto' },
        { label: 'Master', value: 'master' },
      ],
    },
    { name: 'idadeMinima', type: 'number', min: 0, max: 99 },
    { name: 'idadeMaxima', type: 'number', min: 0, max: 99 },
    { name: 'ativo', type: 'checkbox', defaultValue: true },
  ],
};