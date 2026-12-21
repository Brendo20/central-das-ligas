import type { CollectionConfig } from 'payload';
import { erroDeRegra } from '../lib/erros';
import { apenasPapeis, filtro, idsDeLigas, usuarioAtual } from '../lib/access';
import { contaDoAtleta } from '../lib/atletas';
import { validarUrl } from '../lib/validacao';

export const Evidencias: CollectionConfig = {
  slug: 'evidencias',
  labels: { singular: 'Evidência', plural: 'Evidências' },
  admin: { useAsTitle: 'id', group: 'Scout', defaultColumns: ['envio', 'tipo', 'status', 'createdAt'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (['superadmin', 'scout'].includes(usuario.papel ?? '')) return true;
      if (usuario.papel === 'admin-liga') return filtro({ liga: { in: idsDeLigas(usuario) } });
      return filtro({ conta: { equals: usuario.id } });
    },
    create: ({ req }) => Boolean(usuarioAtual(req)),
    update: apenasPapeis('superadmin', 'scout', 'admin-liga'),
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (!data) return data;
        if (operation !== 'create') return data;

        const envioId = data.envio && (typeof data.envio === 'object' ? data.envio.id : data.envio);
        if (!envioId) throw erroDeRegra('Evidência precisa estar vinculada a um envio de estatística.');

        const envio = await req.payload.findByID({
          collection: 'envios-de-estatistica',
          id: envioId,
          depth: 0,
          overrideAccess: true,
        });
        const ligaId = (envio as { liga?: number | string }).liga;
        data.liga = ligaId;
        data.conta =
          (envio as { conta?: number | string }).conta ??
          (await contaDoAtleta(req.payload, (envio as { atleta?: number | string }).atleta ?? ''));
        data.status = 'pendente';

        if (!data.url && !data.arquivo) {
          throw erroDeRegra('Envie um arquivo ou um link autorizado como evidência.');
        }
        return data;
      },
    ],
  },
  fields: [
    { name: 'envio', type: 'relationship', relationTo: 'envios-de-estatistica', required: true, index: true },
    {
      name: 'liga',
      type: 'relationship',
      relationTo: 'ligas',
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'conta',
      type: 'relationship',
      relationTo: 'usuarios',
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'tipo',
      type: 'select',
      required: true,
      options: [
        { label: 'Súmula', value: 'sumula' },
        { label: 'Vídeo', value: 'video' },
        { label: 'Link', value: 'link' },
      ],
    },
    { name: 'url', type: 'text', validate: validarUrl, admin: { description: 'Apenas links autorizados pela organização.' } },
    { name: 'arquivo', type: 'relationship', relationTo: 'midia' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pendente',
      options: [
        { label: 'Pendente', value: 'pendente' },
        { label: 'Aceita', value: 'aceita' },
        { label: 'Recusada', value: 'recusada' },
      ],
    },
    { name: 'observacoes', type: 'textarea' },
  ],
};
