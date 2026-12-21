import type { CollectionConfig } from 'payload';
import { apenasPapeis } from '../lib/access';

/**
 * Trilha de erros do servidor. O hook global `afterError` grava aqui para que
 * falhas em produção sejam visíveis no painel sem depender de um serviço
 * externo. Só superadmin lê e apaga.
 */
export const RegistrosDeErro: CollectionConfig = {
  slug: 'registros-de-erro',
  labels: { singular: 'Registro de erro', plural: 'Registros de erro' },
  admin: {
    useAsTitle: 'mensagem',
    group: 'Operação',
    defaultColumns: ['nivel', 'mensagem', 'rota', 'status', 'createdAt'],
    description: 'Erros recentes do servidor. O expurgo é feito pela tarefa de manutenção.',
  },
  access: {
    read: apenasPapeis('superadmin'),
    create: () => false,
    update: () => false,
    delete: apenasPapeis('superadmin'),
  },
  fields: [
    {
      name: 'nivel',
      type: 'select',
      required: true,
      defaultValue: 'erro',
      options: [
        { label: 'Erro', value: 'erro' },
        { label: 'Aviso', value: 'aviso' },
        { label: 'Informação', value: 'info' },
      ],
    },
    { name: 'mensagem', type: 'textarea', required: true },
    {
      name: 'origem',
      type: 'select',
      defaultValue: 'api',
      options: [
        { label: 'API', value: 'api' },
        { label: 'Painel', value: 'admin' },
        { label: 'Portal', value: 'portal' },
        { label: 'Tarefa agendada', value: 'tarefa' },
      ],
    },
    { name: 'rota', type: 'text' },
    { name: 'metodo', type: 'text' },
    { name: 'status', type: 'number' },
    { name: 'pilha', type: 'textarea', admin: { description: 'Stack trace truncado.' } },
    { name: 'contexto', type: 'json' },
  ],
  timestamps: true,
};