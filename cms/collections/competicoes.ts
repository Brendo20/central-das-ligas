import type { CollectionConfig } from 'payload';
import { apenasPapeis, idsDeLigas, restritoALiga, usuarioAtual } from '../lib/access';
import { MODALIDADES } from '../lib/dominio';
import { CRITERIOS_PADRAO, ROTULOS_DE_CRITERIO } from '../lib/classificacao';
import { validarSlug, validarUrl } from '../lib/validacao';

const idDaRelacao = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id?: unknown }).id : valor;
  const numero = Number(id);
  return Number.isNaN(numero) ? null : numero;
};

export const Competicoes: CollectionConfig = {
  slug: 'competicoes',
  labels: { singular: 'Competição', plural: 'Competições' },
  admin: {
    useAsTitle: 'nome',
    group: 'Scout',
    defaultColumns: ['nome', 'liga', 'temporada', 'tabelaFonte', 'ativa'],
  },
  access: {
    read: () => true,
    create: ({ req, data }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin') return true;
      if (usuario.papel !== 'admin-liga') return false;
      const liga = idDaRelacao((data as { liga?: unknown } | undefined)?.liga);
      return liga !== null && idsDeLigas(usuario).includes(liga);
    },
    update: restritoALiga(),
    delete: apenasPapeis('superadmin'),
  },
  fields: [
    { name: 'nome', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, validate: validarSlug },
    { name: 'liga', type: 'relationship', relationTo: 'ligas', required: true },
    { name: 'modalidade', type: 'select', required: true, options: MODALIDADES },
    { name: 'categoria', type: 'relationship', relationTo: 'categorias' },
    { name: 'temporada', type: 'text', required: true, admin: { description: 'Ex.: 2026' } },
    {
      name: 'tabelaFonte',
      type: 'select',
      label: 'Fonte da tabela',
      required: true,
      defaultValue: 'externa',
      options: [
        { label: 'Tabela no sistema (classificação calculada)', value: 'sistema' },
        { label: 'Tabela externa (link oficial)', value: 'externa' },
      ],
      admin: {
        description: 'Com "sistema", a classificação é calculada pelos resultados lançados. Com "externa", o site leva ao link oficial.',
      },
    },
    {
      name: 'tabelaUrl',
      type: 'text',
      label: 'URL da tabela oficial',
      validate: (valor: string | null | undefined, opcoes: { siblingData?: Record<string, unknown> }) => {
        const fonte = opcoes?.siblingData?.tabelaFonte;
        if (fonte === 'externa' && !valor) {
          return 'Informe a URL oficial ou escolha "Tabela no sistema".';
        }
        return validarUrl(valor);
      },
      admin: {
        description: 'Usada quando a fonte é externa. Com tabela no sistema, funciona como complemento.',
        condition: (_dados, siblingData) => siblingData?.tabelaFonte !== 'sistema',
      },
    },
    {
      name: 'logo',
      type: 'relationship',
      relationTo: 'midia',
      label: 'Escudo/logo do campeonato',
    },
    {
      name: 'formato',
      type: 'select',
      required: true,
      defaultValue: 'pontos-corridos',
      options: [
        { label: 'Pontos corridos', value: 'pontos-corridos' },
        { label: 'Mata-mata', value: 'mata-mata' },
        { label: 'Grupos + mata-mata', value: 'grupos' },
      ],
    },
    {
      name: 'pontuacao',
      type: 'group',
      label: 'Pontuação',
      admin: { condition: (_dados, siblingData) => siblingData?.tabelaFonte === 'sistema' },
      fields: [
        { name: 'vitoria', type: 'number', defaultValue: 3, min: 0, max: 10, required: true },
        { name: 'empate', type: 'number', defaultValue: 1, min: 0, max: 10, required: true },
        { name: 'derrota', type: 'number', defaultValue: 0, min: 0, max: 10, required: true },
      ],
    },
    {
      name: 'criteriosDeDesempate',
      type: 'array',
      label: 'Critérios de desempate (em ordem)',
      admin: {
        condition: (_dados, siblingData) => siblingData?.tabelaFonte === 'sistema',
        description: 'A ordem desta lista é a ordem aplicada quando duas equipes empatam em pontos.',
      },
      defaultValue: CRITERIOS_PADRAO.map(criterio => ({ criterio })),
      fields: [
        {
          name: 'criterio',
          type: 'select',
          required: true,
          options: Object.entries(ROTULOS_DE_CRITERIO).map(([value, label]) => ({ label, value })),
        },
      ],
    },
    {
      name: 'grupos',
      type: 'array',
      label: 'Grupos',
      admin: {
        condition: (_dados, siblingData) => siblingData?.formato === 'grupos',
        description: 'Cada grupo tem um nome e as equipes que disputam a classificação.',
      },
      fields: [
        { name: 'nome', type: 'text', required: true, admin: { description: 'Ex.: Grupo A' } },
        { name: 'equipes', type: 'relationship', relationTo: 'equipes', hasMany: true },
      ],
    },
    { name: 'faseAtual', type: 'text', admin: { description: 'Ex.: Fase de grupos · Rodada 4' } },
    { name: 'descricao', type: 'textarea' },
    { name: 'ativa', type: 'checkbox', defaultValue: true },
  ],
};