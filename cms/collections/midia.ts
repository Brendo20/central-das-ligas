import path from 'node:path';
import type { CollectionConfig } from 'payload';
import { apenasPapeis, campoVisivelPara } from '../lib/access';

export const Midia: CollectionConfig = {
  slug: 'midia',
  labels: { singular: 'Mídia', plural: 'Mídia' },
  admin: { group: 'Editorial', defaultColumns: ['filename', 'alt', 'updatedAt'] },
  access: {
    read: () => true,
    create: apenasPapeis('superadmin', 'admin-liga', 'atleta', 'responsavel'),
    update: apenasPapeis('superadmin', 'admin-liga', 'atleta', 'responsavel'),
    delete: apenasPapeis('superadmin', 'admin-liga'),
  },
  upload: {
    staticDir: path.resolve(process.cwd(), 'midia'),
    mimeTypes: ['image/*', 'application/pdf'],
    imageSizes: [
      { name: 'card', width: 1080, height: 1350, position: 'centre' },
      { name: 'perfil', width: 480, height: 480, position: 'centre' },
    ],
  },
  fields: [
    { name: 'alt', type: 'text', label: 'Texto alternativo' },
    {
      name: 'credito',
      type: 'text',
      label: 'Crédito da imagem',
      admin: { description: 'Exibido no card quando o modelo exigir atribuição.' },
    },
    {
      name: 'restrita',
      type: 'checkbox',
      label: 'Uso restrito a menores',
      defaultValue: false,
      access: { read: campoVisivelPara('superadmin', 'admin-liga', 'atleta', 'responsavel') },
      admin: { description: 'Imagens de atletas menores não são reaproveitadas em outros perfis.' },
    },
  ],
};