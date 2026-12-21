import type { CollectionConfig } from 'payload';
import { apenasPapeis, campoEditavelPor, filtro, idsDeLigas, usuarioAtual } from '../lib/access';
import { MODALIDADES } from '../lib/dominio';
import { validarSlug, validarUrl } from '../lib/validacao';

export const Equipes: CollectionConfig = {
  slug: 'equipes',
  labels: { singular: 'Equipe', plural: 'Equipes' },
  admin: { useAsTitle: 'nome', group: 'Editorial', defaultColumns: ['nome', 'liga', 'categoria', 'ativo'] },
  access: {
    read: ({ req }) =>
      req.user ? true : filtro({ ativo: { equals: true } }),
    create: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      if (usuario.papel !== 'admin-liga') return false;
      return filtro({ liga: { in: idsDeLigas(usuario) } });
    },
    update: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      if (usuario.papel !== 'admin-liga') return false;
      return filtro({ liga: { in: idsDeLigas(usuario) } });
    },
    delete: apenasPapeis('superadmin'),
  },
  fields: [
    { name: 'nome', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, validate: validarSlug },
    { name: 'liga', type: 'relationship', relationTo: 'ligas', required: true, index: true },
    { name: 'categoria', type: 'relationship', relationTo: 'categorias' },
    { name: 'modalidade', type: 'select', required: true, options: MODALIDADES },
    { name: 'escudo', type: 'relationship', relationTo: 'midia' },
    {
      name: 'cores',
      type: 'group',
      fields: [
        { name: 'primaria', type: 'text', defaultValue: '#6422ab' },
        { name: 'secundaria', type: 'text', defaultValue: '#dfbfff' },
      ],
    },
    { name: 'cidade', type: 'text' },
    { name: 'regiao', type: 'text' },
    {
      name: 'tabelaUrl',
      type: 'text',
      label: 'URL da tabela da equipe',
      validate: validarUrl,
      admin: { description: 'Opcional. Sem ela, a página usa a tabela da liga.' },
    },
    {
      name: 'ativo',
      type: 'checkbox',
      defaultValue: true,
      access: { update: campoEditavelPor('superadmin', 'admin-liga') },
      admin: { position: 'sidebar' },
    },
    {
      name: 'ficticia',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Exibe o aviso de demonstração no portal.' },
    },
  ],
};