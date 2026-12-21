import type { CollectionConfig } from 'payload';
import { apenasPapeis, filtro, idsDeLigas, usuarioAtual } from '../lib/access';
import { erroDeRegra } from '../lib/erros';

export const Vinculos: CollectionConfig = {
  slug: 'vinculos',
  labels: { singular: 'Vínculo esportivo', plural: 'Vínculos esportivos' },
  admin: { useAsTitle: 'id', group: 'Atletas', defaultColumns: ['atleta', 'equipe', 'temporada', 'status'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin' || usuario.papel === 'scout') return true;
      if (usuario.papel === 'admin-liga') return filtro({ liga: { in: idsDeLigas(usuario) } });
      return filtro({ conta: { equals: usuario.id } });
    },
    create: apenasPapeis('superadmin', 'admin-liga'),
    update: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      if (usuario.papel !== 'admin-liga') return false;
      return filtro({ liga: { in: idsDeLigas(usuario) } });
    },
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation, originalDoc }) => {
        if (!data) return data;
        const usuario = usuarioAtual(req);
        const equipeId = data.equipe && (typeof data.equipe === 'object' ? data.equipe.id : data.equipe);

        if (operation === 'create') {
          if (!equipeId) throw erroDeRegra('Vínculo exige uma equipe.');
          if (!data.atleta) throw erroDeRegra('Vínculo exige um atleta.');

          const equipe = await req.payload.findByID({
            collection: 'equipes',
            id: equipeId,
            depth: 0,
            overrideAccess: true,
          });
          const ligaId = (equipe as { liga?: number | { id: number } }).liga;
          const liga = typeof ligaId === 'object' ? ligaId.id : (ligaId as number);

          if (usuario?.papel === 'admin-liga' && !idsDeLigas(usuario).map(String).includes(String(liga))) {
            throw erroDeRegra('Só é possível vincular atletas a equipes da própria liga.');
          }

          const atleta = await req.payload.findByID({
            collection: 'atletas',
            id: data.atleta as number,
            depth: 0,
            overrideAccess: true,
          });

          data.liga = liga;
          data.conta = (atleta as { usuario?: number | null }).usuario ?? null;
          data.status = 'ativo';
          data.inicio = data.inicio ?? new Date().toISOString();
          data.aprovadoPor = usuario?.id ?? null;
          data.aprovadoEm = new Date().toISOString();
          data.origem = data.origem ?? 'solicitacao';

          const duplicado = await req.payload.find({
            collection: 'vinculos',
            where: {
              and: [
                { atleta: { equals: data.atleta } },
                { equipe: { equals: equipeId } },
                { temporada: { equals: data.temporada } },
                { status: { equals: 'ativo' } },
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          });
          if (duplicado.docs.length > 0) {
            throw erroDeRegra('Este atleta já tem vínculo ativo com a equipe nesta temporada.');
          }

          const outraEquipeNaLiga = await req.payload.find({
            collection: 'vinculos',
            where: {
              and: [
                { atleta: { equals: data.atleta } },
                { liga: { equals: liga } },
                { temporada: { equals: data.temporada } },
                { status: { equals: 'ativo' } },
                { equipe: { not_equals: equipeId } },
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          });
          if (outraEquipeNaLiga.docs.length > 0) {
            throw erroDeRegra(
              'Este atleta já tem vínculo ativo com outra equipe nesta liga e temporada. Encerre o vínculo anterior antes de cadastrar o novo.',
            );
          }
        }

        if (operation === 'update') {
          if (data.status === 'encerrado' && originalDoc?.status !== 'encerrado') {
            data.fim = data.fim ?? new Date().toISOString();
          }
          data.liga = originalDoc?.liga ?? data.liga;
          data.atleta = originalDoc?.atleta ?? data.atleta;
          data.conta = originalDoc?.conta ?? data.conta;
          data.equipe = originalDoc?.equipe ?? data.equipe;
        }

        return data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        const encerrou = doc.status === 'encerrado' && previousDoc?.status !== 'encerrado';
        if (operation !== 'create' && !encerrou) return;

        const atletaId = typeof doc.atleta === 'object' ? doc.atleta.id : doc.atleta;
        const ligaId = typeof doc.liga === 'object' ? doc.liga.id : doc.liga;

        const atleta = await req.payload.findByID({
          collection: 'atletas',
          id: atletaId,
          depth: 0,
          overrideAccess: true,
        });
        const dados = atleta as {
          verificadoPelaCentral?: boolean;
          verificadoPelaLiga?: boolean;
          ligaVerificadora?: number | { id: number } | null;
          usuario?: number | null;
        };

        if (encerrou) {
          const ligaVerificadora = dados.ligaVerificadora && typeof dados.ligaVerificadora === 'object'
            ? dados.ligaVerificadora.id
            : dados.ligaVerificadora;

          const aindaTemVinculo = await req.payload.find({
            collection: 'vinculos',
            where: {
              and: [
                { atleta: { equals: atletaId } },
                { liga: { equals: ligaId } },
                { status: { equals: 'ativo' } },
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          });

          if (
            dados.verificadoPelaLiga === true &&
            String(ligaVerificadora) === String(ligaId) &&
            aindaTemVinculo.docs.length === 0
          ) {
            await req.payload.update({
              collection: 'atletas',
              id: atletaId,
              overrideAccess: true,
              depth: 0,
              data: {
                verificadoPelaLiga: false,
                ligaVerificadora: null,
                verificado: dados.verificadoPelaCentral === true,
              },
            });

            if (dados.usuario) {
              const { notificar } = await import('../lib/notificacoes');
              await notificar({
                payload: req.payload,
                usuario: dados.usuario,
                evento: 'reivindicacao-perfil',
                titulo: 'Verificação da liga encerrada',
                corpo: 'O vínculo com a equipe foi encerrado e o selo da liga foi removido. A verificação da Central permanece, se existir.',
                referencia: { colecao: 'atletas', id: atletaId },
              });
            }
          }
        }
      },
    ],
  },
  fields: [
    { name: 'atleta', type: 'relationship', relationTo: 'atletas', required: true, index: true },
    { name: 'equipe', type: 'relationship', relationTo: 'equipes', required: true, index: true },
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
    { name: 'temporada', type: 'text', required: true, admin: { description: 'Ex.: 2026' } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'ativo',
      options: [
        { label: 'Ativo', value: 'ativo' },
        { label: 'Encerrado', value: 'encerrado' },
      ],
    },
    { name: 'inicio', type: 'date' },
    { name: 'fim', type: 'date' },
    { name: 'aprovadoPor', type: 'relationship', relationTo: 'usuarios', access: { update: () => false } },
    { name: 'aprovadoEm', type: 'date', access: { update: () => false } },
    {
      name: 'origem',
      type: 'select',
      options: [
        { label: 'Solicitação', value: 'solicitacao' },
        { label: 'Convite', value: 'convite' },
        { label: 'Importação', value: 'importado' },
      ],
      defaultValue: 'solicitacao',
    },
  ],
};