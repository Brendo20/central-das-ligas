import type { CollectionConfig } from 'payload';
import { apenasPapeis, campoVisivelPara, idsDeLigas, usuarioAtual } from '../lib/access';
import { validarSlug, validarUrl } from '../lib/validacao';

export const Ligas: CollectionConfig = {
  slug: 'ligas',
  labels: { singular: 'Liga', plural: 'Ligas' },
  admin: { useAsTitle: 'nome', group: 'Editorial', defaultColumns: ['nome', 'slug', 'cidade', 'tabelaUrl'] },
  access: {
    read: () => true,
    create: apenasPapeis('superadmin'),
    update: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      if (usuario.papel !== 'admin-liga') return false;
      return { id: { in: idsDeLigas(usuario) } };
    },
    delete: apenasPapeis('superadmin'),
  },
  fields: [
    { name: 'nome', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, validate: validarSlug },
    { name: 'cidade', type: 'text', label: 'Cidade/UF', admin: { description: 'Ex.: Sorocaba · SP' } },
    { name: 'escudo', type: 'relationship', relationTo: 'midia', label: 'Escudo/logo da liga' },
    {
      name: 'cor',
      type: 'text',
      label: 'Cor principal (hex)',
      defaultValue: '#281044',
      admin: { description: 'Usada no fundo do escudo quando não há imagem.' },
    },
    { name: 'tabelaUrl', type: 'text', label: 'URL da tabela oficial', validate: validarUrl },
    { name: 'descricao', type: 'textarea' },
    {
      name: 'ficticia',
      type: 'checkbox',
      label: 'Liga de demonstração',
      defaultValue: false,
      admin: { description: 'Marque para exibir o aviso de conteúdo fictício no portal.' },
    },
    {
      name: 'contatoPublico',
      type: 'email',
      access: { read: campoVisivelPara('superadmin', 'admin-liga') },
      admin: { description: 'Uso interno. Nunca é exibido no portal.' },
    },
  ],
};