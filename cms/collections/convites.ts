import type { CollectionConfig } from 'payload';
import { apenasPapeis, filtro, idsDeLigas, usuarioAtual } from '../lib/access';
import { contaDoAtleta, ehMenor } from '../lib/atletas';
import { erroDeRegra } from '../lib/erros';

export const Convites: CollectionConfig = {
  slug: 'convites',
  labels: { singular: 'Convite', plural: 'Convites' },
  admin: { useAsTitle: 'id', group: 'Scout', defaultColumns: ['atleta', 'liga', 'equipe', 'status', 'expiraEm'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      if (usuario.papel === 'admin-liga') return filtro({ liga: { in: idsDeLigas(usuario) } });
      return filtro({ conta: { equals: usuario.id } });
    },
    create: apenasPapeis('superadmin', 'admin-liga'),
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
          data.status = 'enviado';
          data.enviadoPor = usuario?.id;
          data.expiraEm = data.expiraEm ?? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
          data.encaminhadoAoResponsavel = await ehMenor(req.payload, atletaId);

          const equipeId = data.equipe && (typeof data.equipe === 'object' ? data.equipe.id : data.equipe);
          if (!equipeId) throw erroDeRegra('Convite exige uma equipe.');
          const equipe = await req.payload.findByID({
            collection: 'equipes',
            id: equipeId,
            depth: 0,
            overrideAccess: true,
          });
          const ligaDaEquipe = (equipe as { liga?: number | { id: number } }).liga;
          data.liga = typeof ligaDaEquipe === 'object' && ligaDaEquipe ? ligaDaEquipe.id : ligaDaEquipe;

          const ligaId = data.liga;
          if (usuario?.papel === 'admin-liga' && !idsDeLigas(usuario).map(String).includes(String(ligaId))) {
            throw erroDeRegra('Você só convida atletas para equipes da sua liga.');
          }
        }

        // Atleta aceita ou recusa; não altera os demais campos.
        if (usuario?.papel === 'atleta' && operation === 'update' && originalDoc) {
          const permitido = ['aceito', 'recusado'];
          data.aceite = permitido.includes(data.status) ? data.status : originalDoc.status;
          data.status = data.aceite;
          data.atleta = originalDoc.atleta;
          data.conta = originalDoc.conta;
          data.liga = originalDoc.liga;
          data.equipe = originalDoc.equipe;
          data.mensagem = originalDoc.mensagem;
          data.enviadoPor = originalDoc.enviadoPor;

          if (data.status === 'aceito') {
            const atletaDoConvite = await req.payload.findByID({
              collection: 'atletas',
              id: originalDoc.atleta as number,
              depth: 0,
              overrideAccess: true,
            });
            if ((atletaDoConvite as { menorDeIdade?: boolean }).menorDeIdade) {
              throw erroDeRegra('Convite de atleta menor precisa do aceite do responsável legal.');
            }
          }
        }

        return data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        const atletaId = typeof doc.atleta === 'object' ? doc.atleta.id : doc.atleta;
        const ligaId = typeof doc.liga === 'object' ? doc.liga.id : doc.liga;
        const equipeId = typeof doc.equipe === 'object' ? doc.equipe.id : doc.equipe;
        const equipeNome = typeof doc.equipe === 'object' ? (doc.equipe as { nome?: string }).nome ?? 'Equipe' : 'Equipe';
        const { notificar } = await import('../lib/notificacoes');

        if (operation === 'create') {
          const atleta = await req.payload.findByID({
            collection: 'atletas',
            id: atletaId,
            depth: 0,
            overrideAccess: true,
          });
          const contaId = (atleta as { usuario?: number | string }).usuario;
          const menor = (atleta as { menorDeIdade?: boolean }).menorDeIdade === true;

          if (menor) {
            const responsaveis = await req.payload.find({
              collection: 'responsaveis',
              where: { and: [{ atleta: { equals: atletaId } }, { status: { equals: 'autorizado' } }] },
              limit: 10,
              depth: 0,
              overrideAccess: true,
            });
            for (const responsavel of responsaveis.docs) {
              const usuarioResponsavel = typeof responsavel.usuario === 'object' ? responsavel.usuario.id : responsavel.usuario;
              const conta = await req.payload.findByID({
                collection: 'usuarios',
                id: usuarioResponsavel,
                depth: 0,
                overrideAccess: true,
              });
              await notificar({
                payload: req.payload,
                usuario: usuarioResponsavel,
                evento: 'convite-esportivo',
                titulo: 'Convite esportivo para seu dependente',
                corpo: 'Uma liga autorizada enviou um convite. A decisão precisa do seu consentimento.',
                referencia: { colecao: 'convites', id: doc.id },
                email: {
                  para: (conta as { email?: string }).email,
                  dados: { destinatario: (conta as { nome?: string }).nome, equipe: equipeNome, link: process.env.PUBLIC_URL },
                },
              });
            }
            return;
          }

          if (!contaId) return;
          const conta = await req.payload.findByID({
            collection: 'usuarios',
            id: contaId,
            depth: 0,
            overrideAccess: true,
          });
          await notificar({
            payload: req.payload,
            usuario: contaId,
            evento: 'convite-esportivo',
            titulo: 'Você recebeu um convite esportivo',
            corpo: doc.mensagem ?? 'Uma liga autorizada enviou um convite.',
            referencia: { colecao: 'convites', id: doc.id },
            email: {
              para: (conta as { email?: string }).email,
              dados: { destinatario: (conta as { nome?: string }).nome, equipe: equipeNome, link: process.env.PUBLIC_URL },
            },
          });
          return;
        }

        if (doc.status === previousDoc?.status || !['aceito', 'recusado'].includes(doc.status)) return;

        if (doc.status === 'aceito' && equipeId) {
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
                origem: 'convite',
                aprovadoPor: Number(usuarioAtual(req)?.id) || null,
                aprovadoEm: new Date().toISOString(),
              },
            });
          }
        }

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
            evento: 'convite-esportivo',
            titulo: doc.status === 'aceito' ? 'Convite aceito' : 'Convite recusado',
            corpo: 'A resposta do atleta foi registrada no histórico.',
            referencia: { colecao: 'convites', id: doc.id },
          });
        }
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
    { name: 'mensagem', type: 'textarea', maxLength: 500 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'enviado',
      options: [
        { label: 'Enviado', value: 'enviado' },
        { label: 'Aceito', value: 'aceito' },
        { label: 'Recusado', value: 'recusado' },
        { label: 'Expirado', value: 'expirado' },
      ],
    },
    {
      name: 'aceite',
      type: 'text',
      access: { create: () => false, update: () => false },
      admin: { readOnly: true, description: 'Resposta do atleta, quando houver.' },
    },
    { name: 'expiraEm', type: 'date' },
    { name: 'enviadoPor', type: 'relationship', relationTo: 'usuarios' },
    {
      name: 'encaminhadoAoResponsavel',
      type: 'checkbox',
      defaultValue: false,
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
    },
  ],
};