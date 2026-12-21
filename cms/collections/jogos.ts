import type { CollectionConfig } from 'payload';
import { apenasPapeis, idsDeLigas, restritoALiga, usuarioAtual } from '../lib/access';
import { erroDeRegra } from '../lib/erros';

const idDaRelacao = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id?: unknown }).id : valor;
  const numero = Number(id);
  return Number.isNaN(numero) ? null : numero;
};

export const FASES_DO_CAMPEONATO = [
  { label: 'Pontos corridos', value: 'pontos-corridos' },
  { label: 'Fase de grupos', value: 'grupos' },
  { label: 'Oitavas de final', value: 'oitavas' },
  { label: 'Quartas de final', value: 'quartas' },
  { label: 'Semifinal', value: 'semifinal' },
  { label: 'Disputa de terceiro lugar', value: 'terceira' },
  { label: 'Final', value: 'final' },
] as const;

export type FaseDoCampeonato = (typeof FASES_DO_CAMPEONATO)[number]['value'];

export const ROTULOS_DE_FASE: Record<string, string> = Object.fromEntries(
  FASES_DO_CAMPEONATO.map(fase => [fase.value, fase.label]),
);

export const Jogos: CollectionConfig = {
  slug: 'jogos',
  labels: { singular: 'Jogo', plural: 'Jogos' },
  admin: {
    useAsTitle: 'descricao',
    group: 'Editorial',
    defaultColumns: ['descricao', 'competicao', 'rodada', 'dataHora', 'status'],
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
  hooks: {
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (!data) return data;

        // Preenche liga/descrição a partir da competição quando o formulário
        // do portal envia apenas o essencial.
        if (data.competicao) {
          const competicaoId = idDaRelacao(data.competicao);
          if (competicaoId) {
            const competicao = await req.payload.findByID({
              collection: 'competicoes',
              id: competicaoId,
              depth: 0,
              overrideAccess: true,
            });
            const ligaDaCompeticao = idDaRelacao((competicao as { liga?: unknown }).liga);
            if (ligaDaCompeticao) data.liga = ligaDaCompeticao;

            if (!data.descricao) {
              const nome = String((competicao as { nome?: string }).nome ?? 'Campeonato');
              const rodada = Number(data.rodada);
              const fase = data.fase ? ` · ${ROTULOS_DE_FASE[String(data.fase)] ?? data.fase}` : '';
              data.descricao = `${nome}${Number.isFinite(rodada) && rodada > 0 ? ` · Rodada ${rodada}` : ''}${fase}`;
            }
          }
        }

        if (data.vencedorPorWo) {
          data.status = 'encerrado';
        }

        if (data.status === 'encerrado' && !data.vencedorPorWo) {
          const mandante = data.placarMandante;
          const visitante = data.placarVisitante;
          if (mandante === null || mandante === undefined || visitante === null || visitante === undefined) {
            throw erroDeRegra('Jogo encerrado precisa de placar dos dois lados (ou vencedor por W.O.).');
          }
          if (Number(mandante) < 0 || Number(visitante) < 0) {
            throw erroDeRegra('O placar não pode ser negativo.');
          }
        }

        if (data.status !== undefined && data.status !== 'encerrado' && !data.vencedorPorWo) {
          data.placarMandante = null;
          data.placarVisitante = null;
        }

        if (operation === 'create' && !data.liga) {
          throw erroDeRegra('Informe a liga ou a competição do jogo.');
        }

        return data;
      },
    ],
  },
  fields: [
    { name: 'descricao', type: 'text', required: true, admin: { description: 'Ex.: Copa da Vila · Rodada 3' } },
    { name: 'liga', type: 'relationship', relationTo: 'ligas', required: true },
    {
      name: 'competicao',
      type: 'relationship',
      relationTo: 'competicoes',
      label: 'Competição',
      admin: { description: 'Vincula o jogo à classificação do campeonato.' },
    },
    {
      name: 'rodada',
      type: 'number',
      label: 'Rodada',
      min: 1,
      admin: { description: 'Número da rodada dentro da fase.', condition: (_dados, siblingData) => siblingData?.fase !== 'final' && siblingData?.fase !== 'terceira' },
    },
    {
      name: 'fase',
      type: 'select',
      label: 'Fase',
      defaultValue: 'pontos-corridos',
      options: FASES_DO_CAMPEONATO.map(fase => ({ label: fase.label, value: fase.value })),
    },
    {
      name: 'grupo',
      type: 'text',
      label: 'Grupo',
      admin: {
        description: 'Nome do grupo (ex.: Grupo A). Usado quando a fase é de grupos.',
        condition: (_dados, siblingData) => siblingData?.fase === 'grupos',
      },
    },
    { name: 'mandante', type: 'text', required: true },
    { name: 'visitante', type: 'text', required: true },
    { name: 'equipeMandante', type: 'relationship', relationTo: 'equipes', label: 'Equipe mandante' },
    { name: 'equipeVisitante', type: 'relationship', relationTo: 'equipes', label: 'Equipe visitante' },
    { name: 'dataHora', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'local', type: 'text' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'agendado',
      options: [
        { label: 'Agendado', value: 'agendado' },
        { label: 'Encerrado', value: 'encerrado' },
        { label: 'Cancelado', value: 'cancelado' },
      ],
    },
    { name: 'placarMandante', type: 'number', label: 'Gols do mandante', min: 0 },
    { name: 'placarVisitante', type: 'number', label: 'Gols do visitante', min: 0 },
    {
      name: 'vencedorPorWo',
      type: 'select',
      label: 'Vencedor por W.O.',
      options: [
        { label: 'Sem W.O.', value: '' },
        { label: 'Mandante venceu por W.O.', value: 'mandante' },
        { label: 'Visitante venceu por W.O.', value: 'visitante' },
      ],
      admin: { description: 'Marca o jogo como encerrado com placar 3×0 para o vencedor.' },
    },
  ],
};