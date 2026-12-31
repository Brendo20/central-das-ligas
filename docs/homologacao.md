# Homologação na VM compartilhada (Docker Compose)

Guia para subir o Central das Ligas na VM de homologação da Estação Lab
(`portal-hml-02`, ARM64, `163.176.51.25`), reutilizando a infraestrutura
existente: PostgreSQL compartilhado, rede `portais-net` e Caddy compartilhado.

```
navegador
  ├── https://central-das-ligas-hml.estacaolab.com.br        → portais-caddy → central-das-ligas-portal-hml:4321
  └── https://central-das-ligas-admin-hml.estacaolab.com.br  → portais-caddy → central-das-ligas-cms-hml:3000
                                                                                  └── portais-postgres:5432 (banco dedicado)
```

O compose **não publica portas no host** e **não cria Postgres próprio**.
O container `cms` roda as migrações, o seed idempotente e sobe o Next em modo
produção. O container `portal` sobe em **SSR** (Astro + `@astrojs/node`
standalone) em `:4321` dentro da rede `portais-net`: cada requisição consulta o
CMS, então conteúdo publicado aparece imediatamente, sem rebuild nem restart.

## 1. Pré-requisitos na VM

- `portais-postgres` de pé e a rede `portais-net` existente.
- `portais-caddy` de pé, com o Caddyfile em `/srv/portais/infra/proxy/Caddyfile`.
- Dois registros DNS `A` apontando para `163.176.51.25`:
  - `central-das-ligas-hml.estacaolab.com.br` (portal público)
  - `central-das-ligas-admin-hml.estacaolab.com.br` (CMS/admin + portal do atleta)

  O domínio `estacaolab.com.br` usa o DNS da Vercel e hoje um curinga
  `*.estacaolab.com.br` resolve para a Vercel. Sem os registros explícitos
  apontando para a VM, o Caddy não recebe o tráfego.
- Projeto em `/srv/portais/projetos/central-das-ligas`.
- A VM tem 1 OCPU / ~6 GB RAM / sem swap. O build do Next + Astro é lento em
  ARM64; acompanhe `free -h` e `df -h /` antes de subir. Se faltar memória,
  crie swap (ex.: 2 GB) antes do primeiro build.

## 2. Banco e usuário exclusivos no PostgreSQL compartilhado

Nunca reaproveite usuário/banco de outro portal. Como superusuário do
`portais-postgres` (na VM, `POSTGRES_USER=portais_admin`):

```bash
docker exec portais-postgres psql -U portais_admin -d postgres <<'SQL'
CREATE ROLE portal_central_ligas_hml_user LOGIN PASSWORD 'SENHA_ALFANUMERICA_FORTE';
CREATE DATABASE portal_central_ligas_hml OWNER portal_central_ligas_hml_user;
SQL
```

Use senha só com letras e números (ela entra na `DATABASE_URL`).

## 3. Primeiro deploy

```bash
sudo mkdir -p /srv/portais/projetos/central-das-ligas
sudo chown ubuntu:ubuntu /srv/portais/projetos/central-das-ligas
git clone https://github.com/Brendo20/central-das-ligas.git /srv/portais/projetos/central-das-ligas
cd /srv/portais/projetos/central-das-ligas

cp .env.homolog.example .env.homolog
chmod 600 .env.homolog
mkdir -p midia

# gere os segredos e copie o valor para o .env.homolog
openssl rand -hex 32   # PAYLOAD_SECRET
openssl rand -hex 32   # FILA_SECRET
openssl rand -hex 32   # CRON_SECRET
```

Edite `.env.homolog` e ajuste pelo menos:

- `CMS_PUBLIC_URL=https://central-das-ligas-admin-hml.estacaolab.com.br`
- `PORTAL_PUBLIC_URL=https://central-das-ligas-hml.estacaolab.com.br`
- `DATABASE_URL=postgres://portal_central_ligas_hml_user:SENHA@portais-postgres:5432/portal_central_ligas_hml`
- `PAYLOAD_SECRET`, `FILA_SECRET`, `CRON_SECRET`
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_SENHA` (senha forte; será o primeiro superadmin)

Suba tudo:

```bash
docker compose -f docker-compose.homolog.yml --env-file .env.homolog up -d --build
```

Acompanhe a subida:

```bash
docker compose -f docker-compose.homolog.yml --env-file .env.homolog logs -f cms
docker compose -f docker-compose.homolog.yml --env-file .env.homolog logs -f portal
```

O `cms` roda `npm run migrar` (aplica `cms/migrations/*`), `npm run semear`
(flags + superadmin) e inicia o Next. O `portal` aguarda `GET /api/saude`
responder 200, faz `npm run build` e serve o `dist/`.

## 4. Caddy (proxy compartilhado)

Faça backup e acrescente **somente** os dois blocos novos ao Caddyfile
existente (preserve os hosts atuais; não substitua o arquivo inteiro):

```bash
cp /srv/portais/infra/proxy/Caddyfile /srv/portais/infra/proxy/Caddyfile.bak-$(date +%Y%m%d-%H%M%S)
```

```caddyfile
central-das-ligas-hml.estacaolab.com.br {
    encode zstd gzip
    header X-Robots-Tag "noindex, nofollow, noarchive"
    reverse_proxy central-das-ligas-portal-hml:4321
}

central-das-ligas-admin-hml.estacaolab.com.br {
    encode zstd gzip
    header X-Robots-Tag "noindex, nofollow, noarchive"
    reverse_proxy central-das-ligas-cms-hml:3000
}
```

Valide e recarregue sem recriar o container:

```bash
docker exec portais-caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker exec portais-caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
```

Teste de dentro da rede antes do DNS (opcional):

```bash
docker run --rm --network portais-net curlimages/curl -sS -o /dev/null -w '%{http_code}\n' http://central-das-ligas-cms-hml:3000/api/saude
docker run --rm --network portais-net curlimages/curl -sS -o /dev/null -w '%{http_code}\n' http://central-das-ligas-portal-hml:4321/
```

Acesse:

- Portal público: `https://central-das-ligas-hml.estacaolab.com.br`
- CMS/Admin: `https://central-das-ligas-admin-hml.estacaolab.com.br/admin`
- Portal do atleta: `https://central-das-ligas-admin-hml.estacaolab.com.br/painel`
- Saúde: `https://central-das-ligas-admin-hml.estacaolab.com.br/api/saude`

Entre com o superadmin do seed, **troque a senha** e depois remova
`SEED_ADMIN_*` do `.env.homolog` (recriando o `cms`).

## 5. O que já vem configurado

- `AMBIENTE=homologacao` no `.env.homolog` relaxa a validação estrita de
  produção: aceita HTTP interno e mídia local, mantendo HTTPS público via Caddy.
- Uploads ficam no bind mount `./midia` do host (`/app/midia` no container).
  Para usar S3/R2, preencha as variáveis `S3_*` e recrie o `cms`.
- E-mail fica desligado por padrão (flag `notificacoes-email` desligada). Sem
  `RESEND_API_KEY`, os e-mails ficam na caixa de saída do admin.
- O portal público usa `CMS_URL=http://central-das-ligas-cms-hml:3000`
  internamente nas chamadas SSR e `PUBLIC_CMS_URL` para as URLs de imagens no HTML.
- O portal é **dinâmico (SSR)**: notícia/equipe/tabela publicada no admin aparece
  no site na próxima requisição, sem rebuild nem restart do container.

## 6. Atualizações

```bash
sh deploy/atualizar-homolog.sh
```

O script faz `git pull --ff-only` e `docker compose up -d --build`. O `cms`
aplica novas migrações no boot; o `portal` tem a imagem SSR reconstruída (o
build do Astro acontece no build da imagem, sem depender do CMS).

Se uma migração nova for necessária no futuro (gerada com
`npx payload migrate:create`), commite os arquivos em `cms/migrations/` antes do
deploy. Faça backup antes de qualquer migração.

## 7. Operação

```bash
# estado
docker compose -f docker-compose.homolog.yml --env-file .env.homolog ps

# logs
docker compose -f docker-compose.homolog.yml --env-file .env.homolog logs -f cms portal

# backup do banco (PostgreSQL compartilhado)
mkdir -p /srv/portais/backups
docker exec portais-postgres pg_dump -U portal_central_ligas_hml_user -d portal_central_ligas_hml --format=custom \
  > /srv/portais/backups/central-das-ligas-hml-$(date +%F).dump

# restaurar (em um banco limpo)
docker exec -i portais-postgres pg_restore -U portal_central_ligas_hml_user -d portal_central_ligas_hml --clean --if-exists \
  < /srv/portais/backups/central-das-ligas-hml-2026-12-23.dump

# backup da mídia local (se não usar S3)
tar czf /srv/portais/backups/central-das-ligas-midia-$(date +%F).tgz -C /srv/portais/projetos/central-das-ligas midia
```

### Cron da fila de e-mail

Enquanto a fila real não é necessária, nada a fazer. Para processar a fila via
cron do host (a cada 5 minutos):

```cron
*/5 * * * * cd /srv/portais/projetos/central-das-ligas && docker compose -f docker-compose.homolog.yml --env-file .env.homolog exec -T cms npm run fila >> /var/log/central-fila.log 2>&1
```

Para envio real: configure `RESEND_API_KEY`/`EMAIL_FROM`, ligue a flag
`notificacoes-email` no admin e reinicie o `cms`.

### Publicar conteúdo

Não precisa reiniciar nem rebuildar nada: o portal é SSR e consulta o CMS a
cada requisição. Ao publicar/editar uma notícia, liga, equipe ou tabela no
admin, ela já aparece no site na próxima atualização da página.

## 8. Quando virar produção de verdade

Checklist para sair de `AMBIENTE=homologacao`:

- [ ] Domínio de produção com HTTPS no Caddy (blocos próprios, sem `noindex`).
- [ ] `AMBIENTE=` vazio (ou `producao`) para reativar a validação estrita.
- [ ] `PUBLIC_URL`/`CMS_PUBLIC_URL`/`PORTAL_PUBLIC_URL` com `https://`.
- [ ] Postgres com backup automático e retenção testada (restore testado).
- [ ] Bucket S3/R2 (`S3_*`) e `S3_PUBLIC_URL`; remover dependência de `./midia`.
- [ ] Domínio verificado no Resend, `RESEND_API_KEY`/`EMAIL_FROM`, flag de e-mail ligada.
- [ ] `SEED_ADMIN_*` removido do `.env` depois do primeiro boot.
- [ ] Nenhuma porta interna publicada; acesso só pelo proxy (80/443).
- [ ] Dados legais preenchidos (`PUBLIC_EMPRESA`, `PUBLIC_CNPJ`, `PUBLIC_ENCARREGADO`, `PUBLIC_FORO`).
- [ ] Monitoramento do `/api/saude` e alerta de falha.
- [ ] Política de backup do banco, do bucket e do `.env`.

## 9. Problemas comuns

| Sintoma | Causa provável | Ação |
| --- | --- | --- |
| Domínio cai na Vercel | registro DNS explícito ausente (curinga do domínio aponta para a Vercel) | crie os registros `A` dos dois hosts apontando para `163.176.51.25` |
| `portal` reinicia em loop | `CMS_URL` não respondeu a tempo / build sem memória | veja `logs cms`; confirme `depends_on` e `/api/saude`; verifique `free -h` e swap |
| Login do atleta não persiste | cookie `secure` em HTTP | use os domínios HTTPS do Caddy; confirme `AMBIENTE=homologacao` no `cms` |
| Imagens quebradas no portal | `PUBLIC_CMS_URL` errado/ausente | ajuste para o domínio público do CMS e reinicie o `portal` |
| Erro de CORS/CSRF no login | `CMS_PUBLIC_URL`/`PORTAL_PUBLIC_URL` diferentes do endereço acessado | use os mesmos esquemas/host nas URLs e no Caddyfile |
| `P1001`/conexão com banco | `DATABASE_URL` errada, senha com caracteres especiais ou `portais-postgres` fora da `portais-net` | use senha alfanumérica; confirme `docker network inspect portais-net` |
| Migração pendente | nova migração não aplicada | `docker compose ... exec cms npm run migrar` e confira `migrar:status` |
| `docker compose down -v` apagou dados | volume removido | em HML os dados estão no banco compartilhado e em `./midia`; restaure o backup |
| Porta 80/443 ocupada | tentativa de subir Caddy próprio | remova o proxy do projeto; use o `portais-caddy` |

## 10. O que ainda falta para homologar de verdade

- Criar os registros DNS dos dois hosts na Vercel e aguardar propagação.
- Decidir se a homologação vai usar S3/R2 desde já ou o volume local `./midia`.
- Limpar dados de demonstração e cadastrar a liga/equipe/campeonato reais.
- Se quiser testar autocadastro, configurar Resend e ligar a flag
  `autocadastro-atleta`.
