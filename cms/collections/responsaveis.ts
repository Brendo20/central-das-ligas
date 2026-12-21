import type { CollectionConfig } from 'payload';
import { apenasPapeis, usuarioAtual } from '../lib/access';

export const Responsaveis: CollectionConfig = {
  slug: 'responsaveis',
  labels: { singular: 'Responsável legal', plural: 'Responsáveis legais' },
  admin: { useAsTitle: 'id', group: 'Atletas', defaultColumns: ['atleta', 'usuario', 'status'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin' || usuario.papel === 'admin-liga') return true;
      return { usuario: { equals: usuario.id } };
    },
    create: ({ req }) => Boolean(usuarioAtual(req)),
    update: apenasPapeis('superadmin', 'admin-liga'),
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (!data) return data;
        const usuario = usuarioAtual(req);
        if (usuario && usuario.papel !== 'superadmin' && usuario.papel !== 'admin-liga') {
          data.usuario = usuario.id;
        }
        if (!data.status) data.status = 'pendente';
        return data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        const atletaId = typeof doc.atleta === 'object' ? doc.atleta.id : doc.atleta;
        const usuarioId = typeof doc.usuario === 'object' ? doc.usuario.id : doc.usuario;

        const mudouParaAutorizado = doc.status === 'autorizado' && previousDoc?.status !== 'autorizado';
        const deixouDeAutorizado = previousDoc?.status === 'autorizado' && doc.status !== 'autorizado';
        if (!mudouParaAutorizado && !deixouDeAutorizado) return;

        const atleta = await req.payload.findByID({
          collection: 'atletas',
          id: atletaId,
          depth: 0,
          overrideAccess: true,
        });
        const atuais = ((atleta as { responsaveis?: Array<number | string | { id: number | string }> }).responsaveis ?? []).map(
          item => (typeof item === 'object' ? item.id : item),
        );

        const novos = mudouParaAutorizado
          ? [...atuais.filter(id => String(id) !== String(usuarioId)), usuarioId]
          : atuais.filter(id => String(id) !== String(usuarioId));

        await req.payload.update({
          collection: 'atletas',
          id: atletaId,
          overrideAccess: true,
          depth: 0,
          data: { responsaveis: novos, ...(novos.length === 0 ? { publicado: false, visibilidade: 'privado' } : {}) },
        });
      },
    ],
  },
  fields: [
    { name: 'atleta', type: 'relationship', relationTo: 'atletas', required: true },
    { name: 'usuario', type: 'relationship', relationTo: 'usuarios', required: true },
    {
      name: 'parentesco',
      type: 'select',
      options: [
        { label: 'Mãe', value: 'mae' },
        { label: 'Pai', value: 'pai' },
        { label: 'Tutor legal', value: 'tutor' },
        { label: 'Outro', value: 'outro' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pendente',
      options: [
        { label: 'Pendente', value: 'pendente' },
        { label: 'Autorizado', value: 'autorizado' },
        { label: 'Revogado', value: 'revogado' },
      ],
    },
    { name: 'autorizadoEm', type: 'date' },
    {
      name: 'documentoVerificado',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Apenas o resultado da checagem. Nunca armazene o documento aqui.' },
    },
    { name: 'observacoes', type: 'textarea' },
  ],
};