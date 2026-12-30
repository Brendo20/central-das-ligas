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
- Domínio `centraldasligas.com.br` registrado no Registro.br, com DNS na
  Cloudflare (recomendado) ou no próprio Registro.br, e registros A apontando
  para o IP da VM de produção (`147.15.118.215`, veja seção 2).
- Bucket Cloudflare R2 `central-das-ligas-prod` com acesso público e token
  dedicado (Object Read & Write apenas nesse bucket).
- Domínio verificado no Resend para envio de e-mail (recomendado para cadastro
  e convites; sem ele os e-mails ficam na caixa de saída do admin).
- Banco/usuário exclusivos de produção: `portal_central_ligas_prod` /
  `portal_central_ligas_prod_user`.
- 2 GB de swap já criados na VM (ver `docs/homologacao.md`).

## 2. DNS do domínio (Registro.br → Cloudflare)

O domínio `centraldasligas.com.br` é registrado no Registro.br. Por padrão ele
usa os servidores DNS do Registro.br (`a.auto.dns.br` / `b.auto.dns.br`).

### Recomendado: hospedar o DNS na Cloudflare (grátis)

Além de gerenciar todos os registros em um só lugar, a zona na Cloudflare
libera domínio customizado no R2 (`midia.centraldasligas.com.br`), e os
registros de e-mail do Resend ficam mais simples. O registro continua no
Registro.br; só os nameservers mudam:

1. Cloudflare → **Add a domain** → `centraldasligas.com.br` → plano **Free**.
2. A Cloudflare informa dois nameservers (ex.: `ana.ns.cloudflare.com`).
3. Registro.br → domínio → **DNS** → **Alterar servidores DNS** → substitua
   pelos dois da Cloudflare → salvar/confirmar.
4. Aguarde até a Cloudflare mostrar o domínio como **Active** (pode levar de
   minutos a algumas horas).
5. Na Cloudflare (zona `centraldasligas.com.br`), crie os registros **A**
   (deixe **DNS only**, nuvem cinza, para o Caddy emitir o certificado):

| Nome | Tipo | Valor |
| --- | --- | --- |
| `@` | A | `147.15.118.215` |
| `www` | A | `147.15.118.215` |
| `admin` | A | `147.15.118.215` |

6. Bucket R2 → **Settings** → **Custom domains** → **Connect Domain** →
   `midia.centraldasligas.com.br` e use
   `S3_PUBLIC_URL=https://midia.centraldasligas.com.br`.

### Alternativa: manter o DNS no Registro.br

1. No painel do domínio → **DNS** → **Configurar endereçamento** →
   **Modo avançado** → confirmar (o Registro.br pode levar até ~2–3 h para
   liberar a zona DNS após a troca; a zona começa vazia).
2. Em **Configurar zona DNS**, criar as entradas **A**:

| Tipo | Nome | Valor |
| --- | --- | --- |
| A | (em branco, domínio raiz) | `147.15.118.215` |
| A | `www` | `147.15.118.215` |
| A | `admin` | `147.15.118.215` |

3. Sem zona na Cloudflare não há domínio customizado no R2: habilite o
   **R2.dev subdomain** do bucket (Settings → Public access → Allow Access) e
   use `S3_PUBLIC_URL=https://pub-xxxxxxxx.r2.dev`. Se um dia migrar o DNS para
   a Cloudflare, conecte `midia.centraldasligas.com.br`, troque o
   `S3_PUBLIC_URL` e reinicie o `portal` (a URL das imagens é gerada
   dinamicamente; não há migração de banco).

### Validação (ambos os casos)

```bash
dig +short centraldasligas.com.br
dig +short admin.centraldasligas.com.br
# esperado: 147.15.118.215 nos dois
```

### E-mail (Resend)

Ao verificar o domínio no Resend, ele informa registros TXT/CNAME/MX
(SPF/DKIM/DMARC). Crie-os onde estiver o DNS (Cloudflare ou zona do
Registro.br), exatamente com os nomes e valores exibidos.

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

- [ ] DNS com A de `@`, `www` e `admin` para `147.15.118.215` (Cloudflare ou Registro.br).
- [ ] `https://centraldasligas.com.br` e `https://admin.centraldasligas.com.br` com certificado válido.
- [ ] `/api/saude` com `banco: postgres` e `midia: s3`.
- [ ] Senha do superadmin trocada e `SEED_ADMIN_*` removido.
- [ ] Upload no R2 funcionando (imagem pública em `midia.centraldasligas.com.br` ou na URL `r2.dev` do bucket).
- [ ] Domínio verificado no Resend, flag `notificacoes-email` ligada e cron rodando.
- [ ] `PUBLIC_EMPRESA`, `PUBLIC_CNPJ`, `PUBLIC_CONTATO`, `PUBLIC_ENCARREGADO`, `PUBLIC_FORO` preenchidos.
- [ ] Flags de menores (`perfil-de-menores`, `cards-de-menores`) revisadas antes de ligar.
- [ ] Backup do banco agendado e restore testado.
- [ ] Monitoramento do `/api/saude`.
- [ ] `git status` limpo e produção rodando a partir da `main`.
