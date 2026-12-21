import type { CollectionConfig } from 'payload';
import { apenasPapeis } from '../lib/access';
import { DIMENSOES_DO_FORMATO, FORMATOS_DE_CARD } from '../lib/dominio';
import { validarSlug } from '../lib/validacao';

export const ModelosDeCard: CollectionConfig = {
  slug: 'modelos-de-card',
  labels: { singular: 'Modelo de card', plural: 'Modelos de card' },
  admin: { useAsTitle: 'nome', group: 'Scout', defaultColumns: ['nome', 'formato', 'largura', 'altura', 'ativo'] },
  access: {
    read: () => true,
    create: apenasPapeis('superadmin'),
    update: apenasPapeis('superadmin'),
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data) return data;
        const formato = data.formato === 'stories' ? 'stories' : 'feed';
        const dimensoes = DIMENSOES_DO_FORMATO[formato];
        data.formato = formato;
        data.largura = dimensoes.largura;
        data.altura = dimensoes.altura;
        return data;
      },
    ],
  },
  fields: [
    { name: 'nome', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, validate: validarSlug },
    { name: 'formato', type: 'select', required: true, options: FORMATOS_DE_CARD },
    { name: 'largura', type: 'number', admin: { readOnly: true } },
    { name: 'altura', type: 'number', admin: { readOnly: true } },
    {
      name: 'cores',
      type: 'group',
      fields: [
        { name: 'fundo', type: 'text', defaultValue: '#3c1a5b' },
        { name: 'texto', type: 'text', defaultValue: '#ffffff' },
        { name: 'destaque', type: 'text', defaultValue: '#a875ff' },
      ],
    },
    { name: 'identidade', type: 'textarea', admin: { description: 'Regras visuais: logo, margens, tipografia e área segura.' } },
    {
      name: 'origemDasEstatisticas',
      type: 'text',
      defaultValue: 'Estatísticas verificadas · Central das Ligas',
      admin: { description: 'Texto fixo de origem exibido em todo card.' },
    },
    { name: 'ativo', type: 'checkbox', defaultValue: true },
    {
      name: 'permiteMenores',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Só pode ser ligado depois de validação dos fluxos de consentimento.' },
    },
  ],
};