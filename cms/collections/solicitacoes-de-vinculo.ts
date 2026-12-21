import type { CollectionConfig } from 'payload';
import { apenasPapeis, filtro, idsDeLigas, usuarioAtual } from '../lib/access';
import { contaDoAtleta } from '../lib/atletas';
import { erroDeRegra } from '../lib/erros';

export const SolicitacoesDeVinculo: CollectionConfig = {
  slug: 'solicitacoes-de-vinculo',
  labels: { singular: 'Solicitação de vínculo', plural: 'Solicitações de vínculo' },
  admin: { useAsTitle: 'id', group: 'Atletas', defaultColumns: ['atleta', 'liga', 'equipe', 'status'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      if (usuario.papel === 'admin-liga') return filtro({ liga: { in: idsDeLigas(usuario) } });
      return filtro({ conta: { equals: usuario.id } });
    },
    create: ({ req }) => Boolean(usuarioAtual(req)),
    update: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      if (usuario.papel === 'admin-liga') return filtro({ liga: { in: idsDeLigas(usuario) } });
      return filtro({ conta: { equals: usuario.id } });
    },
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation, originalDoc }) => {
        if (!data) return data;
        const usuario = usuarioAtual(req);
        const atletaId = data.atleta && (typeof data.atleta === 'object' ? data.atleta.id : data.atleta);

        if (operation === 'create' && atletaId) {
          data.conta = await contaDoAtleta(req.payload, atletaId);
          data.status = 'pendente';
          data.solicitadoEm = new Date().toISOString();
          data.historico = [{ status: 'pendente', em: new Date().toISOString(), autor: usuario?.id }];

          const equipeId = data.equipe && (typeof data.equipe === 'object' ? data.equipe.id : data.equipe);
          if (!equipeId) throw erroDeRegra('Escolha a equipe para pedir vínculo.');

          const equipe = await req.payload.findByID({
            collection: 'equipes',
            id: equipeId,
            depth: 0,
            overrideAccess: true,
          });
          if (!(equipe as { ativo?: boolean }).ativo) {
            throw erroDeRegra('Esta equipe não está disponível para vínculo.');
          }
          const ligaDaEquipe = (equipe as { liga?: number | { id: number } }).liga;
          data.liga = typeof ligaDaEquipe === 'object' && ligaDaEquipe ? ligaDaEquipe.id : ligaDaEquipe;
        }

        // Atleta só pode cancelar a própria solicitação.
        if (usuario?.papel === 'atleta' && operation === 'update' && originalDoc) {
          data.liga = originalDoc.liga;
          data.atleta = originalDoc.atleta;
          data.equipe = originalDoc.equipe;
          data.conta = originalDoc.conta;
          if (!['cancelada'].includes(data.status)) data.status = originalDoc.status;
        }

        if (operation === 'update' && data.status && data.status !== originalDoc?.status) {
          const historico = Array.isArray(originalDoc?.historico) ? [...originalDoc.historico] : [];
          historico.push({ status: data.status, em: new Date().toISOString(), autor: usuario?.id });
          data.historico = historico;
          data.decididoPor = usuario?.id;
          data.decididoEm = new Date().toISOString();
        }

        return data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        const atletaId = typeof doc.atleta === 'object' ? doc.atleta.id : doc.atleta;
        const ligaId = typeof doc.liga === 'object' ? doc.liga.id : doc.liga;
        const { notificar } = await import('../lib/notificacoes');

        if (operation === 'create') {
          const admins = await req.payload.find({
            collection: 'usuarios',
            where: { and: [{ papel: { equals: 'admin-liga' } }, { ligas: { in: [ligaId] } }] },
            limit: 20,
            depth: 0,
            overrideAccess: true,
          });
          for (const admin of admins.docs) {
            await notificar({
              payload: req.payload,
              usuario: admin.id,
              evento: 'solicitacao-vinculo',
              titulo: 'Nova solicitação de vínculo',
              corpo: 'Um atleta pediu vínculo com sua liga.',
              referencia: { colecao: 'solicitacoes-de-vinculo', id: doc.id },
            });
          }
          return;
        }

        if (doc.status === previousDoc?.status) return;
        if (!['aprovada', 'recusada'].includes(doc.status)) return;

        const equipeId = typeof doc.equipe === 'object' ? doc.equipe.id : doc.equipe;
        const equipeNome = typeof doc.equipe === 'object' ? (doc.equipe as { nome?: string }).nome ?? 'Equipe' : 'Equipe';

        // Aprovação materializa o vínculo esportivo com a equipe.
        if (doc.status === 'aprovada' && equipeId) {
          const existente = await req.payload.find({
            collection: 'vinculos',
            where: {
              and: [
                { atleta: { equals: atletaId } },
                { equipe: { equals: equipeId } },
                { status: { equals: 'ativo' } },
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          });

          if (existente.docs.length === 0) {
            await req.payload.create({
              collection: 'vinculos',
              overrideAccess: true,
              depth: 0,
              data: {
                atleta: atletaId,
                equipe: equipeId,
                temporada: String(new Date().getFullYear()),
                status: 'ativo',
                origem: 'solicitacao',
                aprovadoPor: Number(usuarioAtual(req)?.id) || null,
                aprovadoEm: new Date().toISOString(),
              },
            });
          }
        }

        const atleta = await req.payload.findByID({
          collection: 'atletas',
          id: atletaId,
          depth: 0,
          overrideAccess: true,
        });
        const usuarioId = (atleta as { usuario?: number | string }).usuario;
        if (!usuarioId) return;

        const usuario = await req.payload.findByID({
          collection: 'usuarios',
          id: usuarioId,
          depth: 0,
          overrideAccess: true,
        });

        await notificar({
          payload: req.payload,
          usuario: usuarioId,
          evento: doc.status === 'aprovada' ? 'aprovacao-vinculo' : 'recusa-vinculo',
          titulo: doc.status === 'aprovada' ? 'Vínculo aprovado' : 'Vínculo recusado',
          corpo:
            doc.status === 'aprovada'
              ? `Seu vínculo com ${equipeNome} foi aprovado pela liga.`
              : 'A liga recusou o pedido de vínculo.',
          referencia: { colecao: 'solicitacoes-de-vinculo', id: doc.id },
          email: {
            para: (usuario as { email?: string }).email,
            dados: { destinatario: (usuario as { nome?: string }).nome, equipe: equipeNome, observacao: doc.observacoes },
          },
        });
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
      admin: { readOnly: true },
    },
    { name: 'liga', type: 'relationship', relationTo: 'ligas', required: true },
    { name: 'equipe', type: 'relationship', relationTo: 'equipes', required: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pendente',
      options: [
        { label: 'Pendente', value: 'pendente' },
        { label: 'Aprovada', value: 'aprovada' },
        { label: 'Recusada', value: 'recusada' },
        { label: 'Cancelada', value: 'cancelada' },
      ],
    },
    { name: 'solicitadoEm', type: 'date' },
    { name: 'decididoPor', type: 'relationship', relationTo: 'usuarios' },
    { name: 'decididoEm', type: 'date' },
    { name: 'observacoes', type: 'textarea' },
    {
      name: 'historico',
      type: 'array',
      fields: [
        { name: 'status', type: 'text', required: true },
        { name: 'em', type: 'date', required: true },
        { name: 'autor', type: 'relationship', relationTo: 'usuarios' },
      ],
    },
  ],
};