import type { CollectionConfig } from 'payload';
import { erroDeRegra } from '../lib/erros';
import { PAPEIS, apenasPapeis, campoPapel, campoVisivelPara, soSuperadmin, usuarioAtual } from '../lib/access';

const urlDoPainel = (): string => process.env.PUBLIC_URL ?? 'http://127.0.0.1:3000';

export const Usuarios: CollectionConfig = {
  slug: 'usuarios',
  labels: { singular: 'Usuário', plural: 'Usuários' },
  auth: {
    verify: {
      generateEmailSubject: () => 'Confirme seu e-mail · Central das Ligas',
      generateEmailHTML: ({ token }) =>
        `<p>Confirme seu e-mail para ativar a conta na Central das Ligas.</p><p><a href="${urlDoPainel()}/admin/verify/${token}">Confirmar e-mail</a></p>`,
    },
  },
  admin: { useAsTitle: 'nome', group: 'Atletas', defaultColumns: ['nome', 'email', 'papel'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      return { id: { equals: usuario.id } };
    },
    create: () => true,
    update: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      return { id: { equals: usuario.id } };
    },
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeChange: [
      ({ data, req, operation }) => {
        const usuario = usuarioAtual(req);
        if (operation === 'create' && !usuario && !data.papel) {
          data.papel = 'atleta';
        }
        if (data.papel === 'admin-liga' && (!Array.isArray(data.ligas) || data.ligas.length === 0)) {
          throw erroDeRegra('Administrador de liga precisa estar vinculado a pelo menos uma liga.');
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return;
        const { notificar } = await import('../lib/notificacoes');
        await notificar({
          payload: req.payload,
          usuario: doc.id,
          evento: 'cadastro-atleta',
          titulo: 'Cadastro registrado',
          corpo: 'Confirme seu e-mail para ativar a conta e completar o perfil de atleta.',
          referencia: { colecao: 'usuarios', id: doc.id },
          // O e-mail de confirmação é enviado pelo próprio Payload; aqui fica só a notificação interna.
        });
      },
    ],
  },
  fields: [
    { name: 'nome', type: 'text', required: true },
    {
      name: 'papel',
      type: 'select',
      required: true,
      defaultValue: 'atleta',
      options: PAPEIS,
      access: { create: campoPapel, update: soSuperadmin },
    },
    {
      name: 'ligas',
      type: 'relationship',
      relationTo: 'ligas',
      hasMany: true,
      access: { create: soSuperadmin, update: soSuperadmin, read: campoVisivelPara('superadmin', 'admin-liga') },
      admin: { description: 'Ligas administradas. Obrigatório para papel admin-liga.' },
    },
    {
      name: 'aceitouTermosEm',
      type: 'date',
      access: { create: () => false, update: soSuperadmin },
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
};
