import type { CollectionConfig } from 'payload';
import { apenasPapeis, campoEditavelPor, filtro, idsDeLigas, usuarioAtual } from '../lib/access';
import { contaDoAtleta } from '../lib/atletas';
import { STATUS_OPERACIONAL, SELOS } from '../lib/dominio';

export const EnviosDeEstatistica: CollectionConfig = {
  slug: 'envios-de-estatistica',
  labels: { singular: 'Envio de estatística', plural: 'Envios de estatística' },
  admin: { useAsTitle: 'id', group: 'Scout', defaultColumns: ['atleta', 'competicao', 'versao', 'selo', 'statusOperacional'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      const verificado = filtro({
        and: [
          { statusOperacional: { equals: 'aprovado' } },
          { selo: { in: ['revisado-pela-liga', 'revisado-pelo-scout', 'revisado-por-ambos'] } },
        ],
      });
      if (!usuario) return verificado;
      if (['superadmin', 'scout'].includes(usuario.papel ?? '')) return true;
      if (usuario.papel === 'admin-liga') {
        return filtro({ or: [{ liga: { in: idsDeLigas(usuario) } }, verificado] });
      }
      return filtro({ or: [{ conta: { equals: usuario.id } }, verificado] });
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
          data.versao = 1;
          data.autodeclarado = true;
          data.statusOperacional = 'pendente';
          data.selo = 'autodeclarado';
        }

        // Atleta não revisa nem altera o selo; qualquer edição de métricas reabre a validação.
        if (usuario?.papel === 'atleta' && operation === 'update' && originalDoc) {
          const metricasMudaram = JSON.stringify(data.metricas ?? {}) !== JSON.stringify(originalDoc.metricas ?? {});
          if (metricasMudaram) {
            data.versao = (originalDoc.versao ?? 1) + 1;
            data.statusOperacional = 'pendente';
            data.selo = 'autodeclarado';
          } else {
            data.statusOperacional = originalDoc.statusOperacional;
            data.selo = originalDoc.selo;
          }
          data.autodeclarado = true;
          data.conta = originalDoc.conta;
          data.versao = data.versao ?? originalDoc.versao;
        }

        data.autodeclarado = true;
        return data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        const novaVersao = operation === 'create' || previousDoc?.versao !== doc.versao;
        if (!novaVersao) return;

        const ligaId = typeof doc.liga === 'object' ? doc.liga.id : doc.liga;
        const { notificar } = await import('../lib/notificacoes');

        const revisores = [
          ...(await req.payload.find({
            collection: 'usuarios',
            where: { and: [{ papel: { equals: 'admin-liga' } }, { ligas: { in: [ligaId] } }] },
            limit: 20,
            depth: 0,
            overrideAccess: true,
          })).docs,
          ...(await req.payload.find({
            collection: 'usuarios',
            where: { papel: { equals: 'scout' } },
            limit: 20,
            depth: 0,
            overrideAccess: true,
          })).docs,
        ];

        for (const revisor of revisores) {
          await notificar({
            payload: req.payload,
            usuario: revisor.id,
            evento: 'solicitacao-revisao',
            titulo: 'Estatística aguardando revisão',
            corpo: `Envio autodeclarado na versão ${doc.versao}.`,
            referencia: { colecao: 'envios-de-estatistica', id: doc.id },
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
    { name: 'competicao', type: 'relationship', relationTo: 'competicoes', required: true },
    { name: 'temporada', type: 'text', required: true },
    { name: 'partida', type: 'text', admin: { description: 'Ex.: Rodada 3 · 12/04' } },
    {
      name: 'metricas',
      type: 'group',
      fields: [
        { name: 'jogos', type: 'number', min: 0, defaultValue: 0 },
        { name: 'gols', type: 'number', min: 0, defaultValue: 0 },
        { name: 'assistencias', type: 'number', min: 0, defaultValue: 0 },
        { name: 'defesas', type: 'number', min: 0, defaultValue: 0 },
        { name: 'cartoesAmarelos', type: 'number', min: 0, defaultValue: 0 },
        { name: 'cartoesVermelhos', type: 'number', min: 0, defaultValue: 0 },
      ],
    },
    {
      name: 'autodeclarado',
      type: 'checkbox',
      defaultValue: true,
      access: { update: () => false },
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'statusOperacional',
      type: 'select',
      required: true,
      defaultValue: 'pendente',
      options: STATUS_OPERACIONAL,
      access: { update: campoEditavelPor('superadmin') },
      admin: { position: 'sidebar' },
    },
    {
      name: 'selo',
      type: 'select',
      required: true,
      defaultValue: 'autodeclarado',
      options: SELOS,
      access: { update: campoEditavelPor('superadmin') },
      admin: { position: 'sidebar' },
    },
    { name: 'versao', type: 'number', required: true, defaultValue: 1, access: { update: () => false }, admin: { readOnly: true, position: 'sidebar' } },
  ],
};