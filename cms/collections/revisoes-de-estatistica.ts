import { createHash } from 'node:crypto';
import { erroDeRegra } from '../lib/erros';
import type { CollectionConfig } from 'payload';
import { apenasPapeis, filtro, idsDeLigas, usuarioAtual } from '../lib/access';
import { calcularSelo, type DecisaoDeRevisao, type Trilha } from '../lib/estatisticas';

const idDe = (valor: unknown): number | string | null => {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'object') return (valor as { id: number | string }).id;
  return valor as number | string;
};

const hashDe = (valor: unknown): string => createHash('sha256').update(JSON.stringify(valor ?? {})).digest('hex');

export const RevisoesDeEstatistica: CollectionConfig = {
  slug: 'revisoes-de-estatistica',
  labels: { singular: 'Revisão de estatística', plural: 'Revisões de estatística' },
  admin: { useAsTitle: 'id', group: 'Scout', defaultColumns: ['envio', 'trilha', 'decisao', 'revisor', 'revisadoEm'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (['superadmin', 'scout'].includes(usuario.papel ?? '')) return true;
      if (usuario.papel === 'admin-liga') return filtro({ liga: { in: idsDeLigas(usuario) } });
      return filtro({ conta: { equals: usuario.id } });
    },
    create: apenasPapeis('superadmin', 'scout', 'admin-liga'),
    update: apenasPapeis('superadmin'),
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeValidate: [
      async ({ data, req }) => {
        if (!data) return data;
        const usuario = usuarioAtual(req);
        const envioId = idDe(data.envio);
        if (!envioId) throw erroDeRegra('Revisão precisa de um envio de estatística.');

        const envio = await req.payload.findByID({
          collection: 'envios-de-estatistica',
          id: envioId,
          depth: 0,
          overrideAccess: true,
        });
        const envioDados = envio as {
          atleta?: number | string | { id: number | string };
          liga?: number | string | { id: number | string };
          conta?: number | string | { id: number | string };
          versao?: number;
          metricas?: unknown;
        };

        if (!usuario) throw erroDeRegra('Revisão exige usuário autenticado.');
        if (usuario.papel === 'admin-liga') {
          const ligaId = idDe(envioDados.liga);
          if (ligaId === null || !idsDeLigas(usuario).map(String).includes(String(ligaId))) {
            throw erroDeRegra('Administrador de liga só revisa estatísticas da própria liga.');
          }
        }

        const contaId = idDe(envioDados.conta);
        if (contaId !== null && String(contaId) === String(usuario.id)) {
          throw erroDeRegra('O atleta não pode revisar as próprias estatísticas.');
        }

        data.revisor = usuario.id;
        data.revisadoEm = new Date().toISOString();
        data.versaoDosDados = envioDados.versao ?? 1;
        data.hashDosDados = hashDe(envioDados.metricas);
        data.liga = envioDados.liga;
        data.conta = envioDados.conta;

        const duplicada = await req.payload.find({
          collection: 'revisoes-de-estatistica',
          where: {
            and: [
              { envio: { equals: envioId } },
              { trilha: { equals: data.trilha } },
              { versaoDosDados: { equals: data.versaoDosDados } },
            ],
          },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        });
        if (duplicada.docs.length > 0) {
          throw erroDeRegra('Esta trilha já revisou esta versão do envio.');
        }

        return data;
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        const envioId = idDe(doc.envio);
        if (envioId === null) return;

        const envio = await req.payload.findByID({
          collection: 'envios-de-estatistica',
          id: envioId,
          depth: 0,
          overrideAccess: true,
        });
        const versao = (envio as { versao?: number }).versao ?? 1;

        const revisoes = await req.payload.find({
          collection: 'revisoes-de-estatistica',
          where: {
            and: [
              { envio: { equals: envioId } },
              { versaoDosDados: { equals: versao } },
            ],
          },
          depth: 0,
          limit: 20,
          overrideAccess: true,
        });

        const ultimaPorTrilha = new Map<Trilha, { trilha: Trilha; decisao: DecisaoDeRevisao; revisadoEm?: string | null }>();
        for (const revisao of revisoes.docs as unknown as Array<{ trilha: Trilha; decisao: DecisaoDeRevisao; revisadoEm?: string | null }>) {
          const anterior = ultimaPorTrilha.get(revisao.trilha);
          if (!anterior || Date.parse(revisao.revisadoEm ?? '') >= Date.parse(anterior.revisadoEm ?? '')) {
            ultimaPorTrilha.set(revisao.trilha, revisao);
          }
        }

        const decisoes = [...ultimaPorTrilha.values()];
        const correcao = decisoes.some(item => item.decisao === 'correcao-solicitada');
        const rejeitado = decisoes.some(item => item.decisao === 'rejeitado');
        const aprovadas = decisoes.filter(item => item.decisao === 'aprovado').map(item => item.trilha);

        const statusOperacional = correcao
          ? 'correcao-solicitada'
          : rejeitado
            ? 'rejeitado'
            : aprovadas.length > 0
              ? 'aprovado'
              : 'em-analise';
        const selo = rejeitado || correcao ? 'em-revisao' : calcularSelo(aprovadas);

        await req.payload.update({
          collection: 'envios-de-estatistica',
          id: envioId,
          overrideAccess: true,
          depth: 0,
          data: { statusOperacional, selo },
        });

        const contaId = idDe((envio as { conta?: number | string }).conta);
        if (contaId === null) return;

        const conta = await req.payload.findByID({
          collection: 'usuarios',
          id: contaId,
          depth: 0,
          overrideAccess: true,
        });

        const evento =
          correcao ? 'correcao-estatistica' : rejeitado ? 'rejeicao-estatistica' : 'aprovacao-estatistica';
        const titulo =
          correcao
            ? 'Correção solicitada nas estatísticas'
            : rejeitado
              ? 'Estatísticas rejeitadas'
              : 'Estatísticas aprovadas';

        const { notificar } = await import('../lib/notificacoes');
        await notificar({
          payload: req.payload,
          usuario: contaId,
          evento,
          titulo,
          corpo: doc.observacoes ?? titulo,
          referencia: { colecao: 'envios-de-estatistica', id: envioId },
          email: {
            para: (conta as { email?: string }).email,
            dados: {
              destinatario: (conta as { nome?: string }).nome,
              observacao: doc.observacoes,
              link: process.env.PUBLIC_URL,
            },
          },
        });
      },
    ],
  },
  fields: [
    { name: 'envio', type: 'relationship', relationTo: 'envios-de-estatistica', required: true, index: true },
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
    { name: 'revisor', type: 'relationship', relationTo: 'usuarios', required: true, access: { update: () => false } },
    {
      name: 'trilha',
      type: 'select',
      required: true,
      options: [
        { label: 'Liga responsável', value: 'liga' },
        { label: 'Equipe de scout', value: 'scout' },
      ],
    },
    {
      name: 'decisao',
      type: 'select',
      required: true,
      options: [
        { label: 'Aprovado', value: 'aprovado' },
        { label: 'Rejeitado', value: 'rejeitado' },
        { label: 'Correção solicitada', value: 'correcao-solicitada' },
      ],
    },
    { name: 'observacoes', type: 'textarea', required: true },
    { name: 'revisadoEm', type: 'date', required: true, access: { update: () => false } },
    { name: 'versaoDosDados', type: 'number', required: true, access: { update: () => false } },
    {
      name: 'hashDosDados',
      type: 'text',
      access: { update: () => false },
      admin: { readOnly: true, description: 'Impressão digital das métricas revisadas.' },
    },
  ],
};
