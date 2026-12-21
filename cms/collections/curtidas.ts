import type { CollectionConfig } from 'payload';
import { apenasPapeis, usuarioAtual } from '../lib/access';
import { ehElegivelPublico } from '../lib/elegibilidade';
import { erroDeRegra } from '../lib/erros';

/**
 * Curtidas em atletas. Só existe like: não há dislike nem remoção pelo atleta.
 * Cada conta curte um perfil uma única vez.
 */
export const Curtidas: CollectionConfig = {
  slug: 'curtidas',
  labels: { singular: 'Curtida', plural: 'Curtidas' },
  admin: { useAsTitle: 'id', group: 'Scout', defaultColumns: ['quem', 'alvo', 'createdAt'] },
  access: {
    read: apenasPapeis('superadmin'),
    create: ({ req }) => Boolean(usuarioAtual(req)),
    update: () => false,
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (!data || operation !== 'create') return data;
        const usuario = usuarioAtual(req);
        if (!usuario) throw erroDeRegra('Entre para curtir.', 401);

        const payload = req.payload;

        const perfilDoUsuario = await payload.find({
          collection: 'atletas',
          where: { usuario: { equals: usuario.id } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        });
        const quem = perfilDoUsuario.docs[0] as
          | { id: number; publicado?: boolean; verificado?: boolean; visibilidade?: string }
          | undefined;

        if (!quem) throw erroDeRegra('Só atletas com perfil podem curtir.');
        if (!ehElegivelPublico({ ...quem, id: quem.id })) {
          throw erroDeRegra('Seu perfil precisa estar publicado e verificado para curtir.');
        }

        const alvoId = Number(data.alvo);
        if (!alvoId) throw erroDeRegra('Escolha um atleta para curtir.');
        if (alvoId === Number(quem.id)) throw erroDeRegra('Não é possível curtir o próprio perfil.');

        const alvo = await payload.findByID({
          collection: 'atletas',
          id: alvoId,
          depth: 0,
          overrideAccess: true,
        });
        if (!ehElegivelPublico(alvo as unknown as { id: number })) {
          throw erroDeRegra('Este perfil não está disponível para curtidas.');
        }

        const existente = await payload.find({
          collection: 'curtidas',
          where: {
            and: [{ quem: { equals: quem.id } }, { alvo: { equals: alvoId } }],
          },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        });
        if (existente.docs.length > 0) throw erroDeRegra('Você já curtiu este atleta.');

        data.quem = quem.id;
        data.alvo = alvoId;
        return data;
      },
    ],
  },
  fields: [
    { name: 'quem', type: 'relationship', relationTo: 'atletas', required: true, index: true },
    { name: 'alvo', type: 'relationship', relationTo: 'atletas', required: true, index: true },
  ],
};