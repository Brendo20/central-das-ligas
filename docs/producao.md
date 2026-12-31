# Guia de produção

Este documento cobre o que precisa estar configurado para a primeira versão em
produção. Ele parte do princípio de que o código já está no repositório e que a
operação usa **PostgreSQL gerenciado, storage S3/R2, Resend e HTTPS**.

> Para subir primeiro em uma VM de homologação (HTTP/IP, Docker Compose,
> PostgreSQL local e mídia em volume), use [docs/homologacao.md](homologacao.md).

## Visão geral

```
navegador
   │
   ├── portal público (Astro, SSR com adapter Node) ── container Node na VM
   │        └── lê a API a cada requisição (CMS_URL)
   │
   └── CMS + portal do atleta (Next/Payload, Node) ── https://admin.seudominio
            ├── PostgreSQL gerenciado
            ├── bucket S3/R2 (mídia)
            └── Resend (e-mail) + cron da fila
```

O portal Astro roda em **SSR** (adapter Node) e consulta o CMS a cada
requisição: **publicou notícia, ela já aparece no site**, sem rebuild. O portal
do atleta também é dinâmico e lê o banco em tempo real.

## 1. Variáveis de ambiente

### CMS (`cms`)

| Variável | Obrigatória em produção | Observação |
| --- | --- | --- |
| `PAYLOAD_SECRET` | sim | 32+ caracteres aleatórios. |
| `AMBIENTE` | não | Vazio/`producao` = validação estrita. `homologacao` libera HTTP/IP e mídia local. |
| `PUBLIC_URL` | sim | URL pública do CMS + portal do atleta. `https://admin.seudominio.com.br`. |
| `PORTAL_URL` | sim | URL do portal editorial (Astro). Usada em CORS/CSRF e no sitemap. |
| `DATABASE_URL` | sim | `postgres://usuario:senha@host:5432/banco`. |
| `PAYLOAD_PUSH` | sim | **`false`**. Schema só por migração. |
| `DATABASE_SSL` | recomendado | `true` em banco gerenciado. |
| `DATABASE_POOL_MAX` | opcional | Padrão 10. |
| `FILA_SECRET` | sim | 16+ caracteres. Autentica cron/fila. |
| `CRON_SECRET` | opcional | Alternativa ao `FILA_SECRET` no Vercel Cron. |
| `RESEND_API_KEY` | sim | Chave do domínio verificado. |
| `EMAIL_FROM` | sim | `Central das Ligas <nao-responda@seudominio.com.br>`. |
| `S3_BUCKET` | sim | Bucket de mídia. |
| `S3_REGION` | sim | `auto` em R2. |
| `S3_ENDPOINT` | R2/MinIO | Endpoint S3 compatível. |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | sim | Credenciais com escrita no bucket. |
| `S3_PUBLIC_URL` | recomendado | Domínio público/CDN do bucket. |
| `S3_PREFIX` | opcional | Padrão `midia`. |
| `S3_FORCE_PATH_STYLE` | opcional | `true` para MinIO/R2. |
| `LIMITE_DE_TAXA` | opcional | `true` por padrão. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | recomendado | Contador distribuído de limites. |
| `RETENCAO_ERROS_DIAS` | opcional | Padrão 30. |
| `VERSAO` | opcional | Aparece em `/api/saude`. |
| `CORS_ORIGINS` | opcional | Origens extras, separadas por vírgula. |

O CMS **recusa subir** em produção se algum item obrigatório faltar ou estiver
inseguro (`payload.config.ts` → `onInit`). A validação é testada em
`scripts/producao.test.ts`.

### Portal Astro

| Variável | Observação |
| --- | --- |
| `CMS_URL` | URL do CMS usada no build (pode ser interna, ex.: `http://cms:3000`). |
| `PUBLIC_CMS_URL` | URL pública do CMS que o navegador enxerga (imagens/links). Sem ela, usa `CMS_URL`. |
| `PORTAL_URL` | URL do portal do atleta (links “Entrar”); o portal do atleta fica no CMS. |
| `PUBLIC_SITE_URL` | URL pública do portal (canonical, sitemap, OG). |
| `PUBLIC_EMPRESA` / `PUBLIC_CNPJ` / `PUBLIC_CONTATO` / `PUBLIC_ENCARREGADO` / `PUBLIC_FORO` | Dados das páginas legais. |
| `PUBLIC_LEGAL_ATUALIZADO_EM` | Data exibida nas páginas legais. |

## 2. Banco de dados

1. Crie o PostgreSQL e guarde a string de conexão em secret.
2. A migração inicial já está versionada em `cms/migrations/` (inclui todas as
   coleções, `ligas` com cidade/escudo/cor, `sumulas` e `noticias.ligas` como
   relacionamento). Para mudanças futuras de schema, gere uma nova migração em
   um banco de staging:

   ```bash
   cd cms
   DATABASE_URL=postgres://... PAYLOAD_PUSH=false DATABASE_SSL=false npx payload migrate:create nome_da_mudanca
   ```

3. Commite `cms/migrations/*.ts`.
4. No deploy, rode antes de iniciar a aplicação:

   ```bash
   npm run migrar
   ```

5. Seed inicial (flags + superadmin já verificado para login):

   ```bash
   SEED_ADMIN_EMAIL=... SEED_ADMIN_SENHA=... SEED_ADMIN_NOME="..." npm run semear
   ```

   O seed é idempotente: cria o que falta e marca como verificado o superadmin
   do e-mail informado, sem alterar a senha de um usuário existente.

6. **Backup**: habilite backup automático diário com retenção de 7–30 dias no
   provedor e teste o restore em um banco separado uma vez por mês.

   ```bash
   pg_dump --no-owner --format=custom "$DATABASE_URL" > backup.dump
   pg_restore --clean --no-owner -d "$DATABASE_URL_DE_TESTE" backup.dump
   ```

## 3. Mídia

Sem `S3_*`, os uploads ficam em `cms/midia` (disco efêmero em serverless). Em
produção:

- Crie o bucket (privado para escrita, leitura pública via CDN).
- Configure CORS do bucket para o domínio do CMS se usar upload direto.
- Defina `S3_PUBLIC_URL` para as URLs das imagens saírem no domínio/CDN.
- Faça backup/versionamento do bucket.

O plugin de storage só é ativado quando bucket e credenciais existem; o mesmo
código funciona em desenvolvimento no disco local.

## 4. E-mail

1. Verifique o domínio no Resend (SPF/DKIM/DMARC).
2. Configure `RESEND_API_KEY` e `EMAIL_FROM`.
3. Ligue a flag **`notificacoes-email`** no admin (Sistema → Flags) quando for
   realmente enviar.
4. Agende a fila:
   - **Vercel**: `cms/vercel.json` já declara `/api/cron` a cada 15 minutos
     (plano Pro). O Vercel envia `Authorization: Bearer $CRON_SECRET`.
   - **Host próprio**: cron do sistema chamando `npm run fila` a cada 5 minutos.
   - Manual: `POST /api/tarefas/processar-emails` com `x-fila-secret`.
5. Acompanhe falhas em **Sistema → Caixa de saída de e-mail** (status, tentativas,
   erro e próxima tentativa).

Sem chave, nada sai da máquina: os e-mails ficam registrados na caixa de saída.
Isso permite testar o fluxo inteiro localmente.

## 5. Deploy do CMS

Requisitos: Node 22+, build `npm ci && npm run build`, start `npm run start` na
porta `PORT` (o Next respeita `PORT`).

Checklist por deploy:

```bash
npm ci
npm run migrar          # antes de trocar o tráfego
npm run build
npm run start
```

- Use HTTPS obrigatório e mantenha `PUBLIC_URL` com `https://`.
- Configure healthcheck em `GET /api/saude` (200 = banco e fila acessíveis).
- Não exponha `cms/midia` publicamente em produção.
- O admin fica em `/admin`; o portal do atleta em `/painel`, `/mercado` etc.
- Cabeçalhos de segurança já são aplicados por `next.config.mjs`
  (`nosniff`, `SAMEORIGIN`, HSTS, `Referrer-Policy`, `Permissions-Policy`).

## 6. Deploy do portal Astro (SSR)

O portal usa `@astrojs/node` (modo standalone): o build compila o servidor e as
variáveis de ambiente são lidas em runtime. Em produção na VM, use
`docs/producao-vm.md`. Para rodar manualmente/em outro host Node:

```bash
npm ci
npm run build
CMS_URL=http://cms:3000 \
PUBLIC_CMS_URL=https://admin.seudominio.com.br \
PORTAL_URL=https://admin.seudominio.com.br \
PUBLIC_SITE_URL=https://www.seudominio.com.br \
HOST=0.0.0.0 PORT=4321 \
node ./dist/server/entry.mjs
```

O servidor inclui:

- `sitemap.xml` e `robots.txt` servidos dinamicamente;
- página 404 própria;
- metatags Open Graph/Twitter e JSON-LD `NewsArticle` nas matérias;
- páginas `/termos/`, `/privacidade/` e `/cookies/`;
- conteúdo do CMS refletido a cada requisição (sem rebuild ao publicar).

**O build precisa de `CMS_URL` acessível.** Se o CMS estiver fora do ar, o build
falha de propósito (melhor falhar do que publicar sem notícias).

## 7. Observabilidade

- `GET /api/saude`: banco, tipo de mídia, usuários, e-mails pendentes e latência.
- **Operação → Registros de erro**: todo erro 5xx é gravado com rota, método,
  status, stack e contexto. Erros 4xx de autenticação/validação não entram.
- Logs em JSON (`{"evento":"erro",...}`) prontos para agregador.
- O expurgo roda junto do cron (`RETENCAO_ERROS_DIAS`, padrão 30).
- Recomendado: alerta de uptime no `/api/saude` e alerta quando
  `emailsPendentes` crescer sem parar.

## 8. Segurança

- Limite de taxa em `/api/usuarios/login` (10/min por IP),
  `forgot-password` (5/5min) e `reset-password` (10/5min) via `proxy.ts`.
- Limite em curtidas (30/min por conta), cadastro (5/10min por IP) e cards
  (30/min por IP).
- Para várias instâncias, configure Upstash; sem ele o contador é local.
- Segredos só em variáveis de ambiente; nunca no repositório.
- Contas: superadmin, admin de liga, scout, atleta e responsável, com acesso por
  coleção no servidor.
- Flags desligadas por padrão: `perfil-de-menores`, `cards-de-menores`,
  `mercado-de-atletas`, `autocadastro-atleta`, `notificacoes-email`.

## 9. LGPD e conteúdo legal

- Páginas publicadas: Termos de uso, Política de privacidade e Cookies.
- Preencha `PUBLIC_EMPRESA`, `PUBLIC_CNPJ`, `PUBLIC_CONTATO`, `PUBLIC_ENCARREGADO`
  e `PUBLIC_FORO` antes de publicar.
- O cadastro grava `aceitouTermosEm` no usuário.
- Menores: manter as flags desligadas até validar consentimento e responsável.
- Atenda solicitações de titular pelo e-mail do encarregado e registre o prazo.

## 10. Checklist de go-live

- [ ] `PAYLOAD_SECRET` forte e exclusivo de produção.
- [ ] `DATABASE_URL` PostgreSQL + `PAYLOAD_PUSH=false`.
- [ ] Migração aplicada e `npm run migrar:status` limpo.
- [ ] Seed criou flags e superadmin; senha inicial trocada.
- [ ] Bucket S3/R2 com `S3_PUBLIC_URL` e upload testado.
- [ ] Domínio verificado no Resend e flag de e-mail ligada.
- [ ] Cron da fila ativo e uma mensagem de teste entregue.
- [ ] `/api/saude` respondendo 200 no monitoramento.
- [ ] Portal buildado com `CMS_URL` de produção e publicado em HTTPS.
- [ ] `sitemap.xml`, `robots.txt`, `404` e páginas legais acessíveis.
- [ ] Dados legais preenchidos (empresa, CNPJ, encarregado, foro).
- [ ] Backup automático do banco e do bucket habilitado.
- [ ] Flags de menores e mercado revisadas antes de ligar.
- [ ] Teste de login, cadastro, curtida, revisão e card em produção.

## 11. Rollback

1. Aplicação: volte para a imagem/tag anterior. As migrações são compatíveis
   para frente; não reverta schema sem uma migração de rollback escrita.
2. Banco: restaure o dump se a migração for destrutiva (evite esse cenário com
   migrações em duas etapas).
3. Portal: republique o `dist/` anterior.

## 12. Limitações conhecidas desta versão

- O portal Astro é SSR (adapter Node): notícia nova aparece imediatamente após publicar no CMS.
- Convite por e-mail ainda não é disparado automaticamente (só notificação).
- A classificação pode ser calculada no sistema ou mantida externa, por campeonato.
- Sem e2e automatizado no navegador; a suíte cobre regras, classificação, ambiente,
  limites e permissões puras (`npm test` no `cms`).
- O admin do Payload está em inglês.