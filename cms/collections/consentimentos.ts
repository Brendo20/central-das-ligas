import type { CollectionConfig } from 'payload';
import { apenasPapeis, usuarioAtual } from '../lib/access';

export const Consentimentos: CollectionConfig = {
  slug: 'consentimentos',
  labels: { singular: 'Consentimento', plural: 'Consentimentos' },
  admin: { useAsTitle: 'id', group: 'Atletas', defaultColumns: ['atleta', 'tipo', 'status', 'versaoDoTermo'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin' || usuario.papel === 'admin-liga') return true;
      return { titular: { equals: usuario.id } };
    },
    create: ({ req }) => Boolean(usuarioAtual(req)),
    update: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin' || usuario.papel === 'admin-liga') return true;
      return { titular: { equals: usuario.id } };
    },
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeValidate: [
      ({ data, req, operation }) => {
        if (!data) return data;
        const usuario = usuarioAtual(req);
        if (usuario && usuario.papel !== 'superadmin' && usuario.papel !== 'admin-liga') {
          data.titular = usuario.id;
        }
        if (operation === 'create') {
          data.status = data.status === 'revogado' ? 'revogado' : 'concedido';
          data.concedidoEm = data.concedidoEm ?? new Date().toISOString();
        }
        if (data.status === 'revogado' && !data.revogadoEm) {
          data.revogadoEm = new Date().toISOString();
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (doc.status !== 'revogado' || previousDoc?.status === 'revogado') return;

        // Revogar imagem ou publicação rebaixa o perfil imediatamente.
        if (doc.tipo === 'imagem-e-cards' || doc.tipo === 'publicacao-perfil') {
          const atletaId = typeof doc.atleta === 'object' ? doc.atleta.id : doc.atleta;
          await req.payload.update({
            collection: 'atletas',
            id: atletaId,
            overrideAccess: true,
            depth: 0,
            data: { publicado: false, visibilidade: 'privado' },
          });
        }
      },
    ],
  },
  fields: [
    { name: 'atleta', type: 'relationship', relationTo: 'atletas', required: true },
    { name: 'titular', type: 'relationship', relationTo: 'usuarios', required: true, admin: { description: 'Quem concedeu: o atleta ou o responsável legal.' } },
    {
      name: 'tipo',
      type: 'select',
      required: true,
      options: [
        { label: 'Publicação do perfil', value: 'publicacao-perfil' },
        { label: 'Imagem e cards', value: 'imagem-e-cards' },
        { label: 'Disponibilidade e localização', value: 'disponibilidade' },
        { label: 'Exibição de contato', value: 'contato' },
      ],
    },
    { name: 'versaoDoTermo', type: 'text', required: true, admin: { description: 'Versão do texto aceito, ex.: 2026-01.' } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'concedido',
      options: [
        { label: 'Concedido', value: 'concedido' },
        { label: 'Revogado', value: 'revogado' },
      ],
    },
    { name: 'origem', type: 'select', options: [
      { label: 'Painel', value: 'painel' },
      { label: 'Cadastro', value: 'cadastro' },
      { label: 'Importado', value: 'importado' },
    ], defaultValue: 'painel' },
    { name: 'concedidoEm', type: 'date' },
    { name: 'revogadoEm', type: 'date' },
  ],
};