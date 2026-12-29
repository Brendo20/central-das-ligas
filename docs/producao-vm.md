# Produção na VM (Docker Compose)

Guia para subir o Central das Ligas em produção na infraestrutura da VM
compartilhada (Oracle ARM64 · `/srv/portais`), reutilizando PostgreSQL,
rede `portais-net` e Caddy compartilhados. É o mesmo padrão da homologação
([docs/homologacao.md](homologacao.md)), porém com stack, banco, containers e
domínios próprios, validação estrita de produção e mídia no Cloudflare R2.

```
navegador
  ├── https://centraldasligas.com.br        → portais-caddy → central-das-ligas-portal-prod:4321
  └── https://admin.centraldasligas.com.br  → portais-caddy → central-das-ligas-cms-prod:3000
                                                                  ├── portais-postgres:5432 (portal_central_ligas_prod)
                                                                  └── Cloudflare R2 (bucket central-das-ligas-prod)
```

Em produção (`AMBIENTE=producao` ou vazio) o CMS **não sobe** sem
`PAYLOAD_SECRET` forte, HTTPS, PostgreSQL, `PAYLOAD_PUSH=false`, segredo de
fila, `EMAIL_FROM` e storage S3/R2 (`S3_BUCKET` + credenciais).

## 1. Pré-requisitos

- Acesso SSH à VM e projeto em `/srv/portais/projetos/central-das-ligas`.
- `portais-postgres`, `portais-net` e `portais-caddy` existentes.
- Domínio `centraldasligas.com.br` registrado na GoDaddy, com os registros A
  apontando para o IP da VM de produção (`147.15.118.215`, veja seção 2).
- Bucket Cloudflare R2 `central-das-ligas-prod` com acesso público e token
  dedicado (Object Read & Write apenas nesse bucket).
- Domínio verificado no Resend para envio de e-mail (recomendado para cadastro
  e convites; sem ele os e-mails ficam na caixa de saída do admin).
- Banco/usuário exclusivos de produção: `portal_central_ligas_prod` /
  `portal_central_ligas_prod_user`.
- 2 GB de swap já criados na VM (ver `docs/homologacao.md`).

## 2. DNS do domínio (GoDaddy)

O domínio `centraldasligas.com.br` fica registrado e com DNS na GoDaddy. Crie
os registros **A** apontando para o IP da VM de produção (`147.15.118.215`):

| Nome | Tipo | Valor |
| --- | --- | --- |
| `@` | A | `147.15.118.215` |
| `www` | A | `147.15.118.215` |
| `admin` | A | `147.15.118.215` |

Aguarde a propagação antes de recarregar o Caddy, para o Let's Encrypt validar
o domínio:

```bash
dig +short centraldasligas.com.br
dig +short admin.centraldasligas.com.br
# esperado: 147.15.118.215 nos dois
```

### Mídia (R2) sem domínio customizado

Domínio customizado no R2 exige a zona DNS na Cloudflare. Com o DNS na GoDaddy,
use o subdomínio `r2.dev` do bucket como `S3_PUBLIC_URL`:

1. Bucket `central-das-ligas-prod` → **Settings** → **Public access** →
   **R2.dev subdomain** → **Allow**.
2. Copie `https://pub-xxxxxxxx.r2.dev` e use em `S3_PUBLIC_URL`.
3. Se no futuro o DNS for para a Cloudflare, conecte
   `midia.centraldasligas.com.br` ao bucket, troque `S3_PUBLIC_URL` e reinicie o
   `portal` (a URL das imagens é gerada dinamicamente; não há migração de banco).

### E-mail (Resend) na GoDaddy

Ao verificar o domínio no Resend, ele informa os registros TXT/CNAME/MX
(SPF/DKIM/DMARC). Crie-os na GoDaddy exatamente com os nomes e valores exibidos.

## 3. Banco e usuário exclusivos (PostgreSQL compartilhado)

```bash
SENHA_PROD=$(openssl rand -hex 24)
echo "SENHA_PROD=$SENHA_PROD"

docker exec -i portais-postgres psql -U portais_admin -d postgres <<SQL
CREATE ROLE portal_central_ligas_prod_user LOGIN PASSWORD '$SENHA_PROD';
CREATE DATABASE portal_central_ligas_prod OWNER portal_central_ligas_prod_user;
SQL
```

Nunca reutilize o banco/usuário da homologação.

## 4. Código e `.env.prod`

Produção deve rodar a partir da branch `main`:

```bash
sudo mkdir -p /srv/portais/projetos/central-das-ligas
sudo chown ubuntu:ubuntu /srv/portais/projetos/central-das-ligas
cd /srv/portais/projetos/central-das-ligas
git clone -b main https://github.com/Brendo20/central-das-ligas.git .

cp .env.prod.example .env.prod
chmod 600 .env.prod

sed -i "s|^PAYLOAD_SECRET=.*|PAYLOAD_SECRET=$(openssl rand -hex 32)|" .env.prod
sed -i "s|^FILA_SECRET=.*|FILA_SECRET=$(openssl rand -hex 32)|" .env.prod
sed -i "s|^CRON_SECRET=.*|CRON_SECRET=$(openssl rand -hex 32)|" .env.prod
```

Edite `.env.prod` (`nano .env.prod`) e preencha:

- `DATABASE_URL` com a senha do passo 3
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_SENHA` (troque a senha após o primeiro login e remova as variáveis depois)
- `S3_ENDPOINT` (host da conta, **sem** `/bucket` no final), `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL`
- `RESEND_API_KEY` (envio real; o domínio remetente precisa estar verificado)
- `PUBLIC_CNPJ`, `PUBLIC_FORO`, `PUBLIC_CONTATO`, `PUBLIC_ENCARREGADO`

Valide as variáveis obrigatórias:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod config --services
# esperado: cms / portal
```

## 5. Build e subida

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
docker compose -f docker-compose.prod.yml --env-file .env.prod ps
docker compose -f docker-compose.prod.yml --env-file .env.prod logs --tail 80 cms
docker compose -f docker-compose.prod.yml --env-file .env.prod logs --tail 40 portal
```

## 6. Caddy (proxy compartilhado)

Backup do Caddyfile e acrescentar **somente** os blocos novos (preserve os hosts
existentes):

```bash
cp /srv/portais/infra/proxy/Caddyfile /srv/portais/infra/proxy/Caddyfile.bak-$(date +%Y%m%d-%H%M%S)
```

```caddyfile
centraldasligas.com.br {
    encode zstd gzip
    reverse_proxy central-das-ligas-portal-prod:4321
}

www.centraldasligas.com.br {
    redir https://centraldasligas.com.br{uri} permanent
}

admin.centraldasligas.com.br {
    encode zstd gzip
    reverse_proxy central-das-ligas-cms-prod:3000
}
```

Em produção **não** usar `header X-Robots-Tag "noindex"`.

```bash
docker exec portais-caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker exec portais-caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
```

## 7. Pós-deploy

1. `/api/saude` em `https://admin.centraldasligas.com.br/api/saude` deve
   responder `ok: true`, `"banco":"postgres"` e `"midia":"s3"`.
2. Entrar em `https://admin.centraldasligas.com.br/admin`, trocar a senha do
   superadmin e remover `SEED_ADMIN_*` do `.env.prod` (`docker compose ... up -d`
   recria só o `cms`).
3. Configurar o domínio no **Resend** (SPF/DKIM/DMARC na Cloudflare), ligar a
   flag `notificacoes-email` no admin.
4. Testar upload no admin: a imagem deve abrir em
   `https://midia.centraldasligas.com.br/midia/<arquivo>` e aparecer no portal
   após `docker compose -f docker-compose.prod.yml --env-file .env.prod restart portal`.
5. Testar geração de card (`/api/cards/<id>`): a foto vem do R2.

### Cron da fila de e-mail (host)

```cron
*/5 * * * * cd /srv/portais/projetos/central-das-ligas && docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T cms npm run fila >> /var/log/central-prod-fila.log 2>&1
```

### Atualizações

```bash
cd /srv/portais/projetos/central-das-ligas
git pull --ff-only
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

O `portal` é estático: **notícia/equipe/tabela nova só aparece após reiniciar o
`portal`** (`docker compose -f docker-compose.prod.yml --env-file .env.prod restart portal`).

## 8. Operação e backup

```bash
# estado e logs
docker compose -f docker-compose.prod.yml --env-file .env.prod ps
docker compose -f docker-compose.prod.yml --env-file .env.prod logs --tail 100 cms portal

# backup do banco (antes de qualquer migração)
mkdir -p /srv/portais/backups
docker exec -T portais-postgres pg_dump -U portal_central_ligas_prod_user -d portal_central_ligas_prod --format=custom \
  > /srv/portais/backups/central-das-ligas-prod-$(date +%F).dump

# backup do .env.prod (fora do Git)
cp /srv/portais/projetos/central-das-ligas/.env.prod /srv/portais/backups/central-das-ligas-prod-env-$(date +%F).bak
chmod 600 /srv/portais/backups/central-das-ligas-prod-env-*.bak

# testes automatizados dentro do container
docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T cms npm test
```

Backup do R2: habilitar versionamento/objetos bloqueados ou agendar cópia do
bucket. Testar restore do dump em um banco separado periodicamente.

## 9. Checklist de go-live

- [ ] DNS na GoDaddy com A de `@`, `www` e `admin` para `147.15.118.215`.
- [ ] `https://centraldasligas.com.br` e `https://admin.centraldasligas.com.br` com certificado válido.
- [ ] `/api/saude` com `banco: postgres` e `midia: s3`.
- [ ] Senha do superadmin trocada e `SEED_ADMIN_*` removido.
- [ ] Upload no R2 funcionando (imagem pública na URL `r2.dev` do bucket).
- [ ] Domínio verificado no Resend, flag `notificacoes-email` ligada e cron rodando.
- [ ] `PUBLIC_EMPRESA`, `PUBLIC_CNPJ`, `PUBLIC_CONTATO`, `PUBLIC_ENCARREGADO`, `PUBLIC_FORO` preenchidos.
- [ ] Flags de menores (`perfil-de-menores`, `cards-de-menores`) revisadas antes de ligar.
- [ ] Backup do banco agendado e restore testado.
- [ ] Monitoramento do `/api/saude`.
- [ ] `git status` limpo e produção rodando a partir da `main`.
