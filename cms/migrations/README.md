# Migrações de banco

O schema de produção é PostgreSQL e **nunca** é alterado por `push` automático.
As migrações ficam nesta pasta e são versionadas junto com o código.

A migração inicial já está versionada (`20261223_114717.ts` + `.json` + `index.ts`)
e cobre todas as coleções, incluindo `ligas` (cidade/escudo/cor), `sumulas` e o
relacionamento `noticias.ligas`. O Docker Compose de homologação aplica
`npm run migrar` no boot do container do CMS.

## Fluxo

1. **Uma vez, com um banco de desenvolvimento Postgres** (ou o staging):

   ```bash
   cd cms
   DATABASE_URL=postgres://... PAYLOAD_PUSH=false npx payload migrate:create
   ```

   O comando lê `payload.config.ts`, compara o schema e grava um arquivo
   `migrations/AAAA-MM-DD_HHMMSS_nome.ts`.

2. Revise o arquivo gerado e commite.

3. **Aplicar em produção** (no deploy, antes de subir a nova versão):

   ```bash
   npm run migrar
   ```

   O comando é idempotente: só aplica o que ainda não está registrado em
   `payload_migrations`.

4. Confira o estado:

   ```bash
   npm run migrar:status
   ```

## Regras

- `PAYLOAD_PUSH=false` em qualquer ambiente com dados reais.
- Nunca edite uma migração já aplicada: crie outra.
- Faça backup antes de migrar (ver `docs/producao.md`).
- Migração que remove coluna deve ser feita em duas etapas (parar de usar,
  depois remover), para permitir rollback de aplicação sem perder dados.

## SQLite local

Em desenvolvimento o CMS usa SQLite com `push: true`. Ao adicionar campos, o
schema é ajustado no boot. Se aparecer erro de índice duplicado, apague
`cms/giro7.db*` e rode o seed novamente — esse banco é descartável.

### Quando o push falha ao adicionar campos

O push do SQLite pode tentar reconstruir uma tabela e falhar com
`no such column` ao copiar os dados. Nesse caso:

1. Pare o servidor e faça backup: `Copy-Item giro7.db giro7.backup.db`.
2. **Desenvolvimento (recomendado):** apague `cms/giro7.db*`, suba o CMS para
   criar o schema limpo, rode `npm run semear` e recadastre/recrie os dados de
   demonstração.
3. **Banco com dados que importam:** pare o servidor, adicione as colunas com
   `ALTER TABLE` e crie as tabelas de array conforme o schema do Payload e, em
   seguida, suba com `PAYLOAD_PUSH=false`.

Isso é exclusivo do SQLite local. PostgreSQL de produção evolui só por migração
versionada (`npm run migrar`).