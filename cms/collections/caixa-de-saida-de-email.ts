import type { CollectionConfig } from 'payload';
import { apenasPapeis } from '../lib/access';

export const CaixaDeSaidaDeEmail: CollectionConfig = {
  slug: 'caixa-de-saida-de-email',
  labels: { singular: 'E-mail', plural: 'Caixa de saída' },
  admin: { useAsTitle: 'assunto', group: 'Sistema', defaultColumns: ['para', 'assunto', 'status', 'tentativas', 'enviadoEm'] },
  access: {
    read: apenasPapeis('superadmin'),
    create: () => false,
    update: apenasPapeis('superadmin'),
    delete: apenasPapeis('superadmin'),
  },
  fields: [
    { name: 'para', type: 'email', required: true, index: true },
    { name: 'assunto', type: 'text', required: true },
    { name: 'html', type: 'textarea', required: true },
    { name: 'texto', type: 'textarea', admin: { description: 'Versão sem HTML, quando o fornecedor exigir.' } },
    {
      name: 'modelo',
      type: 'text',
      admin: { description: 'Identificador do template, ex.: cadastro-atleta.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pendente',
      options: [
        { label: 'Pendente', value: 'pendente' },
        { label: 'Enviando', value: 'enviando' },
        { label: 'Enviado', value: 'enviado' },
        { label: 'Falhou', value: 'falhou' },
        { label: 'Cancelado', value: 'cancelado' },
      ],
    },
    { name: 'tentativas', type: 'number', defaultValue: 0, min: 0 },
    { name: 'proximaTentativa', type: 'date' },
    { name: 'erro', type: 'textarea' },
    { name: 'provedor', type: 'text', admin: { readOnly: true } },
    { name: 'referenciaDoProvedor', type: 'text', access: { update: () => false }, admin: { readOnly: true } },
    { name: 'enviadoEm', type: 'date' },
    {
      name: 'entrega',
      type: 'relationship',
      relationTo: 'entregas-de-notificacao',
      admin: { readOnly: true },
    },
    {
      name: 'chaveDeDeduplicacao',
      type: 'text',
      unique: true,
      index: true,
      admin: { readOnly: true, description: 'Impede envio duplicado do mesmo evento.' },
    },
  ],
};