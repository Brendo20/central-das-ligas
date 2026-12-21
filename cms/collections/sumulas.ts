import type { CollectionConfig, Field } from 'payload';
import { apenasPapeis, filtro, idsDeLigas, usuarioAtual } from '../lib/access';
import { erroDeRegra } from '../lib/erros';

const idDe = (valor: unknown): number | null => {
  if (valor === null || valor === undefined) return null;
  const id = typeof valor === 'object' ? (valor as { id?: unknown }).id : valor;
  const convertido = Number(id);
  return Number.isNaN(convertido) ? null : convertido;
};

const jogadores = (rotulo: string): Field[] => [
  {
    name: 'equipe',
    type: 'relationship',
    relationTo: 'equipes',
    label: `${rotulo} · equipe`,
    access: { create: () => false, update: () => false },
    admin: { readOnly: true },
  },
  { name: 'tecnico', type: 'text', label: `${rotulo} · técnico` },
  { name: 'capitao', type: 'text', label: `${rotulo} · capitão` },
  {
    name: 'jogadores',
    type: 'array',
    label: `${rotulo} · jogadores`,
    admin: { description: 'Marque quem jogou e registre número, gols, assistências e cartões.' },
    fields: [
      { name: 'atleta', type: 'relationship', relationTo: 'atletas', required: true },
      { name: 'numero', type: 'number', min: 0, max: 99, label: 'Número' },
      { name: 'titular', type: 'checkbox', defaultValue: true, label: 'Titular' },
      { name: 'capitao', type: 'checkbox', label: 'Capitão' },
      { name: 'gols', type: 'number', defaultValue: 0, min: 0, max: 20, label: 'Gols' },
      { name: 'assistencias', type: 'number', defaultValue: 0, min: 0, max: 20, label: 'Assistências' },
      { name: 'cartaoAmarelo', type: 'number', defaultValue: 0, min: 0, max: 2, label: 'Amarelo' },
      { name: 'cartaoVermelho', type: 'number', defaultValue: 0, min: 0, max: 1, label: 'Vermelho' },
      { name: 'cartaoAzul', type: 'number', defaultValue: 0, min: 0, max: 1, label: 'Azul' },
      { name: 'entrouEm', type: 'number', min: 0, max: 120, label: 'Entrou (min)' },
      { name: 'saiuEm', type: 'number', min: 0, max: 120, label: 'Saiu (min)' },
    ],
  },
  {
    name: 'faltas',
    type: 'group',
    label: `${rotulo} · faltas acumuladas`,
    fields: [
      { name: 'primeiro', type: 'number', defaultValue: 0, min: 0, max: 99, label: '1º período' },
      { name: 'segundo', type: 'number', defaultValue: 0, min: 0, max: 99, label: '2º período' },
    ],
  },
  {
    name: 'pedidosDeTempo',
    type: 'group',
    label: `${rotulo} · pedidos de tempo`,
    fields: [
      { name: 'primeiro', type: 'number', defaultValue: 0, min: 0, max: 5, label: '1º período' },
      { name: 'segundo', type: 'number', defaultValue: 0, min: 0, max: 5, label: '2º período' },
    ],
  },
];

export const Sumulas: CollectionConfig = {
  slug: 'sumulas',
  labels: { singular: 'Súmula', plural: 'Súmulas' },
  admin: {
    useAsTitle: 'id',
    group: 'Editorial',
    defaultColumns: ['jogo', 'competicao', 'status', 'updatedAt'],
    description: 'Súmula digital da partida: arbitragem, escalação, gols, cartões, faltas e observações.',
  },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin' || usuario.papel === 'scout') return true;
      if (usuario.papel === 'admin-liga') return filtro({ liga: { in: idsDeLigas(usuario) } });
      return false;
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
        const jogoId = idDe(data.jogo) ?? idDe(originalDoc?.jogo);
        if (!jogoId) throw erroDeRegra('A súmula precisa estar ligada a um jogo.');

        const jogo = await req.payload.findByID({
          collection: 'jogos',
          id: jogoId,
          depth: 0,
          overrideAccess: true,
        });
        const dadosDoJogo = jogo as unknown as {
          liga?: unknown;
          competicao?: unknown;
          equipeMandante?: unknown;
          equipeVisitante?: unknown;
        };

        const ligaId = idDe(dadosDoJogo.liga);
        const competicaoId = idDe(dadosDoJogo.competicao);
        const mandanteId = idDe(dadosDoJogo.equipeMandante);
        const visitanteId = idDe(dadosDoJogo.equipeVisitante);

        if (!ligaId) throw erroDeRegra('O jogo da súmula não tem liga definida.');
        if (!mandanteId || !visitanteId) {
          throw erroDeRegra('Cadastre as equipes reais do jogo antes de abrir a súmula.');
        }

        if (usuario?.papel === 'admin-liga' && !idsDeLigas(usuario).includes(ligaId)) {
          throw erroDeRegra('Você só pode gerenciar súmulas das suas ligas.');
        }

        const outra = await req.payload.find({
          collection: 'sumulas',
          where: { jogo: { equals: jogoId } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        });
        const outraId = outra.docs[0] ? Number(outra.docs[0].id) : null;
        const atualId = originalDoc ? Number(originalDoc.id) : null;
        if (outraId !== null && outraId !== atualId) {
          throw erroDeRegra('Este jogo já tem uma súmula. Edite a existente.');
        }

        data.jogo = jogoId;
        data.liga = ligaId;
        data.competicao = competicaoId ?? null;

        const mandante = (data.mandante ?? {}) as Record<string, unknown>;
        const visitante = (data.visitante ?? {}) as Record<string, unknown>;
        mandante.equipe = mandanteId;
        visitante.equipe = visitanteId;
        data.mandante = mandante;
        data.visitante = visitante;

        // Escalação só é validada na criação: depois o vínculo pode ser encerrado
        // sem invalidar uma súmula já registrada.
        if (operation === 'create') {
          const conferirElenco = async (lado: Record<string, unknown>, equipeId: number, rotulo: string): Promise<number[]> => {
            const lista = Array.isArray(lado.jogadores) ? lado.jogadores : [];
            const ids = lista
              .map(item => idDe((item as { atleta?: unknown }).atleta))
              .filter((id): id is number => id !== null);

            if (new Set(ids).size !== ids.length) {
              throw erroDeRegra(`Há atleta repetido na escalação do ${rotulo}.`);
            }
            if (ids.length === 0) return [];

            const ativos = await req.payload.find({
              collection: 'vinculos',
              where: {
                and: [
                  { equipe: { equals: equipeId } },
                  { atleta: { in: ids } },
                  { status: { equals: 'ativo' } },
                ],
              },
              limit: 500,
              depth: 0,
              overrideAccess: true,
            });
            const permitidos = new Set(
              (ativos.docs as unknown as Array<{ atleta?: unknown }>)
                .map(vinculo => idDe(vinculo.atleta))
                .filter((id): id is number => id !== null),
            );
            const fora = ids.filter(id => !permitidos.has(id));
            if (fora.length > 0) {
              throw erroDeRegra(
                `O ${rotulo} tem atleta(s) sem vínculo ativo com a equipe. Cadastre o vínculo antes da súmula.`,
              );
            }

            return ids;
          };

          const idsMandante = await conferirElenco(mandante, mandanteId, 'mandante');
          const idsVisitante = await conferirElenco(visitante, visitanteId, 'visitante');
          if (idsMandante.some(id => idsVisitante.includes(id))) {
            throw erroDeRegra('O mesmo atleta não pode aparecer nas duas escalações.');
          }
        }

        if (data.status === 'publicada' && !data.publicadaEm) {
          data.publicadaEm = new Date().toISOString();
          data.publicadaPor = usuario?.id ?? null;
        }
        if (data.status !== 'publicada') {
          data.publicadaEm = null;
          data.publicadaPor = null;
        }

        return data;
      },
    ],
  },
  fields: [
    { name: 'jogo', type: 'relationship', relationTo: 'jogos', required: true, unique: true, index: true },
    {
      name: 'liga',
      type: 'relationship',
      relationTo: 'ligas',
      index: true,
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'competicao',
      type: 'relationship',
      relationTo: 'competicoes',
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'arbitragem',
      type: 'group',
      label: 'Arbitragem',
      fields: [
        { name: 'arbitro', type: 'text', label: 'Árbitro' },
        { name: 'auxiliar1', type: 'text', label: 'Auxiliar 1' },
        { name: 'auxiliar2', type: 'text', label: 'Auxiliar 2' },
        { name: 'mesario', type: 'text', label: 'Mesário' },
      ],
    },
    {
      name: 'tempos',
      type: 'group',
      label: 'Controle de tempo',
      fields: [
        { name: 'inicioPrimeiro', type: 'text', label: 'Início 1º tempo', admin: { description: 'Ex.: 21:00' } },
        { name: 'fimPrimeiro', type: 'text', label: 'Fim 1º tempo' },
        { name: 'acrescimoPrimeiro', type: 'number', min: 0, max: 30, label: 'Acréscimos 1º (min)' },
        { name: 'inicioSegundo', type: 'text', label: 'Início 2º tempo' },
        { name: 'fimSegundo', type: 'text', label: 'Fim 2º tempo' },
        { name: 'acrescimoSegundo', type: 'number', min: 0, max: 30, label: 'Acréscimos 2º (min)' },
      ],
    },
    { name: 'mandante', type: 'group', label: 'Equipe mandante', fields: jogadores('Mandante') },
    { name: 'visitante', type: 'group', label: 'Equipe visitante', fields: jogadores('Visitante') },
    { name: 'observacoes', type: 'textarea', label: 'Registros da arbitragem', maxLength: 3000 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'rascunho',
      options: [
        { label: 'Rascunho', value: 'rascunho' },
        { label: 'Publicada', value: 'publicada' },
      ],
    },
    { name: 'publicadaEm', type: 'date', access: { create: () => false, update: () => false }, admin: { readOnly: true } },
    { name: 'publicadaPor', type: 'relationship', relationTo: 'usuarios', access: { create: () => false, update: () => false }, admin: { readOnly: true } },
  ],
};