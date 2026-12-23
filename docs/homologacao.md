# Homologação na VM (Docker Compose)

Guia para subir o Central das Ligas em uma VM Linux de homologação, com
PostgreSQL, CMS/portal do atleta e portal público, tudo em containers.

```
navegador
  ├── portal público (Astro)        http://IP_DA_VM:8080   → container portal
  └── CMS + portal do atleta        http://IP_DA_VM:3000   → container cms
                                                              └── PostgreSQL (db, rede interna)
```

O container `cms` roda as migrações, o seed idempotente e sobe o Next em modo
produção. O container `portal` espera o CMS responder, gera o build estático do
Astro e serve em `:4321` (mapeado para a porta do host).

## 1. Pré-requisitos na VM

- VM Linux (Ubuntu 22.04/24.04 recomendado), 2 vCPU e 4 GB de RAM no mínimo.
- Docker Engine + plugin `docker compose` (v2).
- Git.
- Portas liberadas no firewall/security group: `22` (SSH), `8080` (portal) e
  `3000` (CMS). Não exponha o PostgreSQL.

Instalação do Docker no Ubuntu (resumo):

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
# saia e entre de novo na sessão SSH
docker compose version
```

## 2. Primeiro deploy

```bash
git clone https://github.com/Brendo20/central-das-ligas.git
cd central-das-ligas

cp .env.homolog.example .env.homolog
chmod 600 .env.homolog

# gere os segredos e copie o valor para o .env.homolog
openssl rand -hex 32   # PAYLOAD_SECRET
openssl rand -hex 32   # FILA_SECRET
openssl rand -hex 32   # CRON_SECRET
```

Edite `.env.homolog` e ajuste pelo menos:

- `CMS_PUBLIC_URL=http://IP_DA_VM:3000`
- `PORTAL_PUBLIC_URL=http://IP_DA_VM:8080`
- `POSTGRES_PASSWORD` (só letras/números; vai na URL de conexão)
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

Acesse:

- Portal público: `http://IP_DA_VM:8080`
- CMS/Admin: `http://IP_DA_VM:3000/admin`
- Portal do atleta: `http://IP_DA_VM:3000/painel`
- Saúde: `http://IP_DA_VM:3000/api/saude`

Entre com o superadmin do seed e **troque a senha** em seguida.

## 3. O que já vem configurado

- `AMBIENTE=homologacao` no `.env.homolog` relaxa a validação estrita de
  produção: aceita HTTP/IP, banco interno sem SSL e mídia no volume Docker.
- Uploads ficam no volume `midia` (`/app/midia` no container). Para usar S3/R2,
  preencha as variáveis `S3_*` e recrie o `cms`.
- E-mail fica desligado por padrão (flag `notificacoes-email` desligada). Sem
  `RESEND_API_KEY`, os e-mails ficam na caixa de saída do admin.
- O portal público usa `CMS_URL=http://cms:3000` internamente para o build e
  `PUBLIC_CMS_URL` para as URLs de imagens no HTML — por isso as imagens
  funcionam sem expor o hostname interno.
- O portal é estático: **notícia/equipe/tabela nova só aparece após novo build
  do portal**. Em homologação, reinicie o container `portal` ou rode o script de
  atualização.

## 4. Atualizações

```bash
sh deploy/atualizar-homolog.sh
```

O script faz `git pull --ff-only` e `docker compose up -d --build`. O `cms`
aplica novas migrações no boot; o `portal` rebuilda com os dados atuais.

Se uma migração nova for necessária no futuro (gerada com
`npx payload migrate:create`), commite os arquivos em `cms/migrations/` antes do
deploy.

## 5. Operação

```bash
# estado
docker compose -f docker-compose.homolog.yml --env-file .env.homolog ps

# logs
docker compose -f docker-compose.homolog.yml --env-file .env.homolog logs -f cms portal

# backup do banco
docker compose -f docker-compose.homolog.yml --env-file .env.homolog \
  exec -T db pg_dump -U central -d central --format=custom > backup-$(date +%F).dump

# restaurar (em um banco limpo)
docker compose -f docker-compose.homolog.yml --env-file .env.homolog \
  exec -T db pg_restore -U central -d central --clean --if-exists < backup-2026-12-23.dump

# backup da mídia local (se não usar S3)
docker run --rm -v central-das-ligas_midia:/midia -v "$PWD":/backup alpine \
  tar czf /backup/midia-$(date +%F).tgz -C /midia .
```

### Cron da fila de e-mail

Enquanto a fila real não é necessária, nada a fazer. Para processar a fila via
cron do host (a cada 5 minutos):

```cron
*/5 * * * * cd /caminho/central-das-ligas && docker compose -f docker-compose.homolog.yml --env-file .env.homolog exec -T cms npm run fila >> /var/log/central-fila.log 2>&1
```

Para envio real: configure `RESEND_API_KEY`/`EMAIL_FROM`, ligue a flag
`notificacoes-email` no admin e reinicie o `cms`.

### Reiniciar após publicar conteúdo

```bash
docker compose -f docker-compose.homolog.yml --env-file .env.homolog restart portal
```

O portal refaz o build com os dados atuais do CMS.

## 6. Quando virar produção de verdade

Checklist para sair de `AMBIENTE=homologacao`:

- [ ] Domínio com HTTPS (Caddy/Nginx na frente de `cms` e `portal`, ou load balancer).
- [ ] `AMBIENTE=` vazio (ou `producao`) para reativar a validação estrita.
- [ ] `PUBLIC_URL`/`CMS_PUBLIC_URL` com `https://`.
- [ ] Postgres gerenciado ou volume com backup automático e retenção testada.
- [ ] Bucket S3/R2 (`S3_*`) e `S3_PUBLIC_URL`; remover dependência do volume local.
- [ ] Domínio verificado no Resend, `RESEND_API_KEY`/`EMAIL_FROM`, flag de e-mail ligada.
- [ ] `SEED_ADMIN_*` removido do `.env` depois do primeiro boot.
- [ ] Portas 3000/8080 fechadas para o público; acesso só pelo proxy (80/443).
- [ ] Dados legais preenchidos (`PUBLIC_EMPRESA`, `PUBLIC_CNPJ`, `PUBLIC_ENCARREGADO`, `PUBLIC_FORO`).
- [ ] Monitoramento do `/api/saude` e alerta de falha.
- [ ] Política de backup do banco, do bucket e do `.env`.

## 7. Problemas comuns

| Sintoma | Causa provável | Ação |
| --- | --- | --- |
| `portal` reinicia em loop | `CMS_URL` não respondeu a tempo | Veja `logs cms`; confirme `depends_on` e `/api/saude`. |
| Login do atleta não persiste | Cookie `secure` em HTTP | Confirme `AMBIENTE=homologacao` no `cms`. |
| Imagens quebradas no portal | `PUBLIC_CMS_URL` errado/ausente | Ajuste para o endereço público do CMS e reinicie o `portal`. |
| Erro de CORS/CSRF no login | `PUBLIC_URL`/`PORTAL_URL` diferentes do endereço acessado | Use os mesmos esquemas/host/porta no navegador e no `.env.homolog`. |
| `P1001`/conexão com banco | `POSTGRES_PASSWORD` com caracteres especiais ou banco ainda subindo | Use senha alfanumérica; aguarde `db` healthy. |
| Migração pendente | Nova migração não aplicada | `docker compose ... exec cms npm run migrar` e confira `migrar:status`. |
| `docker compose down -v` apagou dados | Volume `pgdata` foi removido | Restaure o backup; evite `-v` fora de testes. |

## 8. O que ainda falta para homologar de verdade

- Apontar o DNS/HTTPS (recomendado mesmo em homologação).
- Decidir se a homologação vai usar S3/R2 desde já ou o volume local.
- Limpar dados de demonstração e cadastrar a liga/equipe/campeonato reais.
- Se quiser testar autocadastro, configurar Resend e ligar a flag
  `autocadastro-atleta`.
