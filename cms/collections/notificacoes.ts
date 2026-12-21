import type { CollectionConfig } from 'payload';
import { apenasPapeis, usuarioAtual } from '../lib/access';
import { EVENTOS_DE_NOTIFICACAO } from '../lib/dominio';

export const Notificacoes: CollectionConfig = {
  slug: 'notificacoes',
  labels: { singular: 'Notificação', plural: 'Notificações' },
  admin: { useAsTitle: 'titulo', group: 'Sistema', defaultColumns: ['usuario', 'evento', 'titulo', 'lidaEm'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      return { usuario: { equals: usuario.id } };
    },
    create: () => false,
    update: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      return { usuario: { equals: usuario.id } };
    },
    delete: apenasPapeis('superadmin'),
  },
  fields: [
    { name: 'usuario', type: 'relationship', relationTo: 'usuarios', required: true, index: true },
    { name: 'evento', type: 'select', required: true, options: EVENTOS_DE_NOTIFICACAO },
    { name: 'titulo', type: 'text', required: true },
    { name: 'corpo', type: 'textarea' },
    {
      name: 'referencia',
      type: 'group',
      fields: [
        { name: 'colecao', type: 'text' },
        { name: 'id', type: 'text' },
      ],
    },
    { name: 'lidaEm', type: 'date' },
  ],
};