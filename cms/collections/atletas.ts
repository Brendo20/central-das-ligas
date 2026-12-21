import type { CollectionConfig } from 'payload';
import { erroDeRegra } from '../lib/erros';
import {
  apenasPapeis,
  campoEditavelPor,
  campoVisivelParaSuperadminOuAtleta,
  filtro,
  idsDeLigas,
  soSuperadmin,
  usuarioAtual,
} from '../lib/access';
import { MODALIDADES, POSICOES, VISIBILIDADES, ehMenorDeIdade, slugDeNome, validarNomeEsportivo } from '../lib/dominio';
import { CHAVES_DE_FLAG, flagAtiva } from '../lib/flags';
import { podePublicarPerfil } from '../lib/atletas';
import { validarSlug } from '../lib/validacao';

export const Atletas: CollectionConfig = {
  slug: 'atletas',
  labels: { singular: 'Atleta', plural: 'Atletas' },
  admin: { useAsTitle: 'nomeEsportivo', group: 'Atletas', defaultColumns: ['nomeEsportivo', 'modalidade', 'categoria', 'publicado'] },
  access: {
    read: ({ req }) => {
      const usuario = usuarioAtual(req);
      const publico = filtro({ publicado: { equals: true }, visibilidade: { equals: 'publico' } });
      if (!usuario) return publico;
      switch (usuario.papel) {
        case 'superadmin':
          return true;
        case 'scout':
        case 'admin-liga':
          return filtro({ visibilidade: { in: ['publico', 'ligas-autorizadas'] } });
        case 'atleta':
          return filtro({ or: [{ usuario: { equals: usuario.id } }, publico] });
        case 'responsavel':
          return filtro({ or: [{ responsaveis: { in: [usuario.id] } }, publico] });
        default:
          return publico;
      }
    },
    create: async ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin' || usuario.papel === 'admin-liga') return true;
      if (usuario.papel === 'atleta') {
        return flagAtiva(req.payload, CHAVES_DE_FLAG.autocadastroAtleta);
      }
      return false;
    },
    update: ({ req }) => {
      const usuario = usuarioAtual(req);
      if (!usuario) return false;
      if (usuario.papel === 'superadmin' || usuario.papel === 'admin-liga') return true;
      if (usuario.papel === 'atleta') return filtro({ usuario: { equals: usuario.id } });
      if (usuario.papel === 'responsavel') return filtro({ responsaveis: { in: [usuario.id] } });
      return false;
    },
    delete: apenasPapeis('superadmin'),
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation, originalDoc }) => {
        if (!data) return data;

        // Normaliza a data para ISO: deduplicação e menoridade comparam formatos iguais.
        if (data.dataNascimento) {
          const convertida = new Date(data.dataNascimento);
          if (!Number.isNaN(convertida.getTime())) data.dataNascimento = convertida.toISOString();
        }

        if (!data.slug && data.nomeEsportivo) {
          data.slug = slugDeNome(data.nomeEsportivo);
        }

        if (data.nomeEsportivo) {
          const problema = validarNomeEsportivo(String(data.nomeEsportivo));
          if (problema) throw erroDeRegra(problema);
        }

        if (data.usuario) {
          const idAtual = originalDoc?.id;
          const duplicado = await req.payload.find({
            collection: 'atletas',
            where: {
              and: [
                { usuario: { equals: data.usuario } },
                ...(idAtual ? [{ id: { not_equals: idAtual } }] : []),
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          });
          if (duplicado.docs.length > 0) {
            throw erroDeRegra('Esta conta já possui perfil de atleta. Use a reivindicação de perfil para assumir um cadastro existente.');
          }
        }

        if (operation === 'create' && data.nomeCompleto && data.dataNascimento) {
          const mesmoNome = await req.payload.find({
            collection: 'atletas',
            where: {
              and: [
                { nomeCompleto: { equals: data.nomeCompleto } },
                { dataNascimento: { equals: data.dataNascimento } },
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          });
          if (mesmoNome.docs.length > 0) {
            throw erroDeRegra('Já existe perfil com este nome e data de nascimento. Solicite a reivindicação do perfil existente.');
          }
        }

        return data;
      },
    ],
    beforeChange: [
      async ({ data, req, originalDoc }) => {
        if (!data) return data;
        data.menorDeIdade = ehMenorDeIdade(data.dataNascimento);

        // Verificação: Central e liga são independentes; o booleano `verificado` é derivado.
        const atletaId = originalDoc?.id ?? (data as { id?: number }).id;
        const central = data.verificadoPelaCentral === true;
        const ligaAnterior = originalDoc?.verificadoPelaLiga === true;
        const liga = data.verificadoPelaLiga === true;

        if (central && originalDoc?.verificadoPelaCentral !== true) {
          data.verificadoEm = new Date().toISOString();
          data.verificadoPor = usuarioAtual(req)?.id ?? null;
        }
        if (!central) {
          data.verificadoEm = null;
          data.verificadoPor = null;
        }

        if (liga) {
          if (!atletaId) throw erroDeRegra('Salve o perfil antes de aplicar o selo da liga.');

          const vinculo = await req.payload.find({
            collection: 'vinculos',
            where: { and: [{ atleta: { equals: atletaId } }, { status: { equals: 'ativo' } }] },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          });
          if (vinculo.docs.length === 0) {
            throw erroDeRegra('O selo da liga exige vínculo ativo com uma equipe.');
          }

          const ligaDoVinculo = (vinculo.docs[0] as { liga?: number | { id: number } }).liga;
          const ligaId = typeof ligaDoVinculo === 'object' && ligaDoVinculo
            ? ligaDoVinculo.id
            : (ligaDoVinculo as number);
          const autor = usuarioAtual(req);

          if (autor?.papel === 'admin-liga' && !idsDeLigas(autor).map(String).includes(String(ligaId))) {
            throw erroDeRegra('Só a liga do vínculo pode aplicar este selo.');
          }

          data.ligaVerificadora = ligaId;
          if (!ligaAnterior) {
            data.verificadoPelaLigaEm = new Date().toISOString();
            data.verificadoPelaLigaPor = autor?.id ?? null;
          }
        } else {
          data.ligaVerificadora = null;
          data.verificadoPelaLigaEm = null;
          data.verificadoPelaLigaPor = null;
        }

        data.verificado = central || liga;

        if (data.menorDeIdade && data.publicado) {
          const permissao = await podePublicarPerfil(req.payload, {
            id: 'novo',
            dataNascimento: data.dataNascimento,
            visibilidade: data.visibilidade,
          });
          if (permissao.permitido === false) {
            throw erroDeRegra(permissao.motivo ?? 'Perfil de menor não pode ser publicado sem validação.');
          }
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return;
        const { notificar } = await import('../lib/notificacoes');
        const superadmins = await req.payload.find({
          collection: 'usuarios',
          where: { papel: { equals: 'superadmin' } },
          limit: 20,
          depth: 0,
          overrideAccess: true,
        });
        for (const admin of superadmins.docs) {
          await notificar({
            payload: req.payload,
            usuario: admin.id,
            evento: 'cadastro-atleta',
            titulo: `Novo perfil de atleta: ${doc.nomeEsportivo}`,
            corpo: 'Um novo perfil foi criado e aguarda conferência da administração.',
            referencia: { colecao: 'atletas', id: doc.id },
          });
        }
      },
    ],
  },
  fields: [
    {
      name: 'usuario',
      type: 'relationship',
      relationTo: 'usuarios',
      index: true,
      admin: { description: 'Conta dona do perfil. Vazio enquanto o perfil é reivindicável.' },
    },
    { name: 'slug', type: 'text', required: true, unique: true, validate: validarSlug },
    { name: 'nomeEsportivo', type: 'text', required: true, minLength: 2, maxLength: 60 },
    {
      name: 'nomeCompleto',
      type: 'text',
      required: true,
      access: { read: campoVisivelParaSuperadminOuAtleta },
      admin: { description: 'Nunca exibido no portal público.' },
    },
    {
      name: 'dataNascimento',
      type: 'date',
      required: true,
      access: { read: campoVisivelParaSuperadminOuAtleta },
      admin: { date: { pickerAppearance: 'dayOnly' }, description: 'Usada apenas para menoridade e categoria.' },
    },
    { name: 'menorDeIdade', type: 'checkbox', defaultValue: false, access: { update: () => false }, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'modalidade', type: 'select', required: true, options: MODALIDADES },
    { name: 'categoria', type: 'relationship', relationTo: 'categorias' },
    { name: 'posicoes', type: 'select', hasMany: true, options: POSICOES },
    { name: 'foto', type: 'relationship', relationTo: 'midia' },
    { name: 'bio', type: 'textarea', maxLength: 400 },
    {
      name: 'visibilidade',
      type: 'select',
      required: true,
      defaultValue: 'ligas-autorizadas',
      options: VISIBILIDADES,
    },
    {
      name: 'publicado',
      type: 'checkbox',
      defaultValue: false,
      access: { update: campoEditavelPor('superadmin', 'admin-liga') },
      admin: { position: 'sidebar' },
    },
    {
      name: 'verificado',
      type: 'checkbox',
      defaultValue: false,
      access: { update: () => false },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Derivado: verdadeiro quando a Central ou a liga validam o perfil.',
      },
    },
    {
      name: 'verificadoPelaCentral',
      type: 'checkbox',
      defaultValue: false,
      access: { update: soSuperadmin },
      admin: {
        position: 'sidebar',
        description: 'Selo da Central das Ligas. Não exige vínculo com liga.',
      },
    },
    {
      name: 'verificadoPelaLiga',
      type: 'checkbox',
      defaultValue: false,
      access: { update: campoEditavelPor('superadmin', 'admin-liga') },
      admin: {
        position: 'sidebar',
        description: 'Selo da liga. Exige vínculo ativo do atleta com uma equipe da liga.',
      },
    },
    {
      name: 'ligaVerificadora',
      type: 'relationship',
      relationTo: 'ligas',
      access: { create: () => false, update: () => false },
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'verificadoEm',
      type: 'date',
      access: { update: () => false },
      admin: { readOnly: true, position: 'sidebar', description: 'Data da verificação pela Central.' },
    },
    {
      name: 'verificadoPor',
      type: 'relationship',
      relationTo: 'usuarios',
      access: { update: () => false },
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'verificadoPelaLigaEm',
      type: 'date',
      access: { update: () => false },
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'verificadoPelaLigaPor',
      type: 'relationship',
      relationTo: 'usuarios',
      access: { update: () => false },
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'reivindicado',
      type: 'checkbox',
      defaultValue: false,
      access: { update: soSuperadmin },
      admin: { position: 'sidebar', description: 'Marcado apenas pela aprovação de reivindicação.' },
    },
    {
      name: 'responsaveis',
      type: 'relationship',
      relationTo: 'usuarios',
      hasMany: true,
      access: { read: soSuperadmin, update: () => false, create: () => false },
      admin: { readOnly: true, description: 'Preenchido pelo fluxo de responsáveis legais.' },
    },
  ],
};
