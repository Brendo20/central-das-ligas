import type { CollectionConfig } from 'payload';
import { apenasPapeis, campoEditavelPor, usuarioAtual } from '../lib/access';

export const ReivindicacoesDePerfil: CollectionConfig = {
  slug: 'reivindicacoes-de-perfil',
  labels: { singular: 'Reivindicação de perfil', plural: 'Reivindicações de perfil' },
  admin: { useAsTitle: 'id', group: 'Atletas', defaultColumns: ['atleta', 'solicitante', 'status', 'createdAt'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      return { solicitante: { equals: usuario.id } };
    },
    create: ({ req }) => Boolean(usuarioAtual(req)),
    update: apenasPapeis('superadmin'),
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (!data) return data;
        const usuario = usuarioAtual(req);
        if (usuario && usuario.papel !== 'superadmin') {
          data.solicitante = usuario.id;
        }
        if (!data.status) data.status = 'pendente';
        return data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (doc.status !== 'aprovada' || previousDoc?.status === 'aprovada') return;

        const atletaId = typeof doc.atleta === 'object' ? doc.atleta.id : doc.atleta;
        const solicitanteId = typeof doc.solicitante === 'object' ? doc.solicitante.id : doc.solicitante;

        await req.payload.update({
          collection: 'atletas',
          id: atletaId,
          overrideAccess: true,
          depth: 0,
          data: { usuario: solicitanteId, reivindicado: true },
        });

        const { notificar } = await import('../lib/notificacoes');
        const usuario = await req.payload.findByID({
          collection: 'usuarios',
          id: solicitanteId,
          depth: 0,
          overrideAccess: true,
        });
        await notificar({
          payload: req.payload,
          usuario: solicitanteId,
          evento: 'reivindicacao-perfil',
          titulo: 'Reivindicação de perfil aprovada',
          corpo: 'O perfil esportivo foi vinculado à sua conta.',
          referencia: { colecao: 'reivindicacoes-de-perfil', id: doc.id },
          email: {
            para: (usuario as { email?: string }).email,
            dados: { destinatario: (usuario as { nome?: string }).nome },
          },
        });
      },
    ],
  },
  fields: [
    { name: 'atleta', type: 'relationship', relationTo: 'atletas', required: true },
    { name: 'solicitante', type: 'relationship', relationTo: 'usuarios', required: true },
    { name: 'evidencia', type: 'textarea', admin: { description: 'Documento, link ou descrição que comprove a titularidade do perfil.' } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pendente',
      options: [
        { label: 'Pendente', value: 'pendente' },
        { label: 'Em análise', value: 'em-analise' },
        { label: 'Aprovada', value: 'aprovada' },
        { label: 'Recusada', value: 'recusada' },
      ],
    },
    { name: 'revisadoPor', type: 'relationship', relationTo: 'usuarios', access: { update: campoEditavelPor('superadmin') } },
    { name: 'revisadoEm', type: 'date' },
    { name: 'observacoes', type: 'textarea' },
  ],
};