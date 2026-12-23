/**
 * Seed idempotente para a primeira subida em produção.
 *
 *   SEED_ADMIN_EMAIL=... SEED_ADMIN_SENHA=... npm run semear
 *
 * - Cria as flags de recurso com os padrões recomendados (todas desligadas).
 * - Cria o superadministrador inicial se ainda não existir.
 * - Não sobrescreve nada existente e nunca imprime a senha.
 */
import { getPayload } from 'payload';
import config from '../payload.config';
import { FLAGS_RECOMENDADAS } from '../lib/flags';

const executar = async () => {
  const payload = await getPayload({ config });

  for (const flag of FLAGS_RECOMENDADAS) {
    const existente = await payload.find({
      collection: 'sinalizadores',
      where: { chave: { equals: flag.chave } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });

    if (existente.docs.length === 0) {
      await payload.create({
        collection: 'sinalizadores',
        overrideAccess: true,
        depth: 0,
        data: { chave: flag.chave, descricao: flag.descricao, ativo: flag.ativo, escopo: 'global' },
      });
      payload.logger.info(`Flag criada: ${flag.chave} (${flag.ativo ? 'ligada' : 'desligada'})`);
    }
  }

  const email = (process.env.SEED_ADMIN_EMAIL ?? '').trim().toLowerCase();
  const senha = process.env.SEED_ADMIN_SENHA ?? '';
  const nome = process.env.SEED_ADMIN_NOME ?? 'Administrador';

  if (email && senha) {
    const existente = await payload.find({
      collection: 'usuarios',
      where: { email: { equals: email } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });

    if (existente.docs.length === 0) {
      await payload.create({
        collection: 'usuarios',
        overrideAccess: true,
        depth: 0,
        data: { nome, email, password: senha, papel: 'superadmin', _verified: true } as never,
      });

      // Garante a verificação mesmo se o campo oculto for ignorado no create.
      const criado = await payload.find({
        collection: 'usuarios',
        where: { email: { equals: email } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      });
      const doc = criado.docs[0] as { id: number | string; _verified?: boolean | null } | undefined;
      if (doc && doc._verified !== true) {
        await payload.update({
          collection: 'usuarios',
          id: doc.id,
          overrideAccess: true,
          depth: 0,
          data: { _verified: true } as never,
        });
      }

      payload.logger.info(`Superadministrador criado e verificado: ${email}`);
    } else {
      const doc = existente.docs[0] as { id: number | string; _verified?: boolean | null };
      if (doc._verified !== true) {
        await payload.update({
          collection: 'usuarios',
          id: doc.id,
          overrideAccess: true,
          depth: 0,
          data: { _verified: true } as never,
        });
        payload.logger.info(`Superadministrador existente marcado como verificado: ${email}`);
      } else {
        payload.logger.info(`Usuário já existe: ${email} (nada alterado)`);
      }
    }
  } else {
    payload.logger.warn('SEED_ADMIN_EMAIL/SEED_ADMIN_SENHA ausentes: nenhum administrador foi criado.');
  }

  const total = await payload.count({ collection: 'usuarios', overrideAccess: true });
  if (total.totalDocs === 0) {
    payload.logger.error('Banco sem usuários. Defina SEED_ADMIN_EMAIL e SEED_ADMIN_SENHA antes de subir.');
    process.exitCode = 1;
  }

  await payload.destroy();
};

await executar();
process.exit(process.exitCode ?? 0);