import type { CollectionConfig } from 'payload';
import { apenasPapeis, usuarioAtual } from '../lib/access';
import { contaDoAtleta } from '../lib/atletas';
import { DIAS_DA_SEMANA, PERIODOS } from '../lib/dominio';

export const Disponibilidades: CollectionConfig = {
  slug: 'disponibilidades',
  labels: { singular: 'Disponibilidade', plural: 'Disponibilidades' },
  admin: { useAsTitle: 'id', group: 'Scout', defaultColumns: ['atleta', 'diaDaSemana', 'periodo', 'ativo'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (['superadmin', 'scout', 'admin-liga'].includes(usuario.papel ?? '')) return true;
      if (usuario.papel === 'atleta') return { conta: { equals: usuario.id } };
      return false;
    },
    create: ({ req }) => Boolean(usuarioAtual(req)),
    update: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (['superadmin', 'admin-liga'].includes(usuario.papel ?? '')) return true;
      return { conta: { equals: usuario.id } };
    },
    delete: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (['superadmin', 'admin-liga'].includes(usuario.papel ?? '')) return true;
      return { conta: { equals: usuario.id } };
    },
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (!data) return data;
        if (operation === 'create' && data.atleta) {
          const atletaId = typeof data.atleta === 'object' ? data.atleta.id : data.atleta;
          data.conta = data.conta ?? (await contaDoAtleta(req.payload, atletaId));
        }
        return data;
      },
    ],
  },
  fields: [
    { name: 'atleta', type: 'relationship', relationTo: 'atletas', required: true, index: true },
    {
      name: 'conta',
      type: 'relationship',
      relationTo: 'usuarios',
      index: true,
      access: { create: () => false, update: () => false },
      admin: { readOnly: true, description: 'Preenchido automaticamente a partir do perfil.' },
    },
    { name: 'diaDaSemana', type: 'select', required: true, options: DIAS_DA_SEMANA },
    { name: 'periodo', type: 'select', required: true, options: PERIODOS },
    { name: 'ativo', type: 'checkbox', defaultValue: true },
  ],
};