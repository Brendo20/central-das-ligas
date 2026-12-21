import type { CollectionConfig } from 'payload';
import { erroDeRegra } from '../lib/erros';
import { apenasPapeis, filtro, usuarioAtual } from '../lib/access';
import { contaDoAtleta } from '../lib/atletas';
import { ehMenorDeIdade, MODALIDADES, POSICOES, VISIBILIDADES } from '../lib/dominio';
import { CHAVES_DE_FLAG, flagAtiva } from '../lib/flags';

export const Preferencias: CollectionConfig = {
  slug: 'preferencias',
  labels: { singular: 'Preferência de atleta', plural: 'Preferências de atleta' },
  admin: { useAsTitle: 'id', group: 'Scout', defaultColumns: ['atleta', 'interesseEmOportunidades', 'cidade', 'visibilidade'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) {
        return filtro({
          and: [
            { visibilidade: { equals: 'publico' } },
            { interesseEmOportunidades: { equals: true } },
          ],
        });
      }
      if (['superadmin', 'scout', 'admin-liga'].includes(usuario.papel ?? '')) return true;
      if (usuario.papel === 'atleta') return filtro({ conta: { equals: usuario.id } });
      return false;
    },
    create: ({ req }) => Boolean(usuarioAtual(req)),
    update: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (['superadmin', 'admin-liga'].includes(usuario.papel ?? '')) return true;
      return filtro({ conta: { equals: usuario.id } });
    },
    delete: apenasPapeis('superadmin', 'admin-liga'),
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (!data) return data;

        if (operation === 'create' && data.atleta) {
          const atletaId = typeof data.atleta === 'object' ? data.atleta.id : data.atleta;
          data.conta = data.conta ?? (await contaDoAtleta(req.payload, atletaId));

          const atleta = await req.payload.findByID({
            collection: 'atletas',
            id: atletaId,
            depth: 0,
            overrideAccess: true,
          });
          if (ehMenorDeIdade((atleta as { dataNascimento?: string }).dataNascimento)) {
            data.interesseEmOportunidades = false;
            data.visibilidade = 'privado';
            data.exibirContato = false;
          }
        }

        if (data.interesseEmOportunidades === true) {
          if (!(await flagAtiva(req.payload, CHAVES_DE_FLAG.mercadoDeAtletas))) {
            throw erroDeRegra('O Mercado de Atletas está desligado por feature flag.');
          }
        }

        if (data.exibirContato === true) {
          data.visibilidade = 'ligas-autorizadas';
        }

        return data;
      },
    ],
  },
  fields: [
    { name: 'atleta', type: 'relationship', relationTo: 'atletas', required: true, unique: true, index: true },
    {
      name: 'conta',
      type: 'relationship',
      relationTo: 'usuarios',
      index: true,
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'interesseEmOportunidades',
      type: 'checkbox',
      defaultValue: false,
      label: 'Interesse em novas oportunidades esportivas',
    },
    { name: 'modalidades', type: 'select', hasMany: true, options: MODALIDADES },
    { name: 'categorias', type: 'relationship', relationTo: 'categorias', hasMany: true },
    { name: 'posicoes', type: 'select', hasMany: true, options: POSICOES },
    { name: 'cidade', type: 'text' },
    { name: 'regiao', type: 'text' },
    { name: 'visibilidade', type: 'select', required: true, defaultValue: 'ligas-autorizadas', options: VISIBILIDADES },
    {
      name: 'exibirContato',
      type: 'checkbox',
      defaultValue: false,
      label: 'Permitir que ligas autorizadas vejam meu contato',
      admin: { description: 'Desligado por padrão. O contato nunca aparece em páginas públicas.' },
    },
  ],
};
