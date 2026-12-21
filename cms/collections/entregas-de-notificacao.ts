import type { CollectionConfig } from 'payload';
import { apenasPapeis } from '../lib/access';

export const EntregasDeNotificacao: CollectionConfig = {
  slug: 'entregas-de-notificacao',
  labels: { singular: 'Entrega de notificação', plural: 'Entregas de notificação' },
  admin: { useAsTitle: 'id', group: 'Sistema', defaultColumns: ['notificacao', 'canal', 'status', 'tentativas'] },
  access: {
    read: apenasPapeis('superadmin'),
    create: () => false,
    update: apenasPapeis('superadmin'),
    delete: apenasPapeis('superadmin'),
  },
  fields: [
    { name: 'notificacao', type: 'relationship', relationTo: 'notificacoes', required: true, index: true },
    {
      name: 'canal',
      type: 'select',
      required: true,
      options: [
        { label: 'Interno', value: 'interno' },
        { label: 'E-mail', value: 'email' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pendente',
      options: [
        { label: 'Pendente', value: 'pendente' },
        { label: 'Enviada', value: 'enviada' },
        { label: 'Falhou', value: 'falhou' },
      ],
    },
    { name: 'tentativas', type: 'number', defaultValue: 0, min: 0 },
    { name: 'erro', type: 'textarea' },
    { name: 'enviadaEm', type: 'date' },
    {
      name: 'chaveDeIdempotencia',
      type: 'text',
      unique: true,
      index: true,
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
    },
  ],
};