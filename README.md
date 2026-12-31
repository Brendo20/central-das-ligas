# Central das Ligas

Protótipo editorial de Fut7 amador. Requer Node.js 22 ou superior.

- `npm ci` instala as dependências.
- `npm run dev` inicia o servidor local.
- `npm run build` compila o portal em SSR (adapter Node) em `dist/`.
- `npm run preview` serve a versão gerada; em produção o container roda `node ./dist/server/entry.mjs`.

As matérias fictícias ficam em `src/noticias.js`. As fotos de referência são servidas pelo Unsplash e precisam de conexão. A identidade visual usa variáveis em `src/portal.css`.

O recorte e seus critérios estão em [docs/especificacao.md](docs/especificacao.md).

**Para publicar em produção, siga [docs/producao.md](docs/producao.md)** — variáveis, PostgreSQL, migrações, storage, e-mail, cron, deploy, backup e checklist de go-live. Para produção na mesma VM com Docker Compose e Cloudflare R2, use [docs/producao-vm.md](docs/producao-vm.md).

O portal público roda em **SSR** (`@astrojs/node`, modo standalone): cada página consulta o CMS no momento da requisição usando `CMS_URL`, então conteúdo publicado no admin aparece imediatamente, sem rebuild nem restart. Tem uma aba **Scout** (`/scout/`) com o ranking oficial (`GET /api/ranking`); sem `CMS_URL`, mostra o aviso de ranking indisponível e os dados de demonstração.

A agenda continua no projeto em `/agenda/`, mas está fora dos menus. No lugar dela, **Tabelas** (`/tabelas/`) lista os campeonatos com paginação e link para a tabela oficial.

A aba **Ligas**, a página de cada liga e o **Minha Liga** vêm do CMS (`GET /api/portal/ligas` e `GET /api/portal/ligas/:slug`): mostram equipes, campeonatos/tabelas e notícias da liga. No admin, a liga tem nome, slug, cidade, escudo, cor e descrição.

Ligas e Equipes usam o mesmo card (escudo/iniciais, metadados e ações), com busca inteligente de 3 letras e paginação. A aba Scout tem busca de atletas com filtros de liga, posição, modalidade, categoria e verificação; a explicação dos selos aparece em um ícone **i** ao lado do selo. O menu do portal público tem **Entrar**, que leva ao portal do atleta.

Notícias carregam em lotes de 6, sempre da mais recente para a mais antiga, na home, na liga e na equipe, com botão "Carregar mais" como fallback. O fundo das páginas é `#fff`.

A tipografia é **Inter** em todo o site (400, 700, 800, 900 e 900 itálico) via `@fontsource/inter`, importada em `src/layouts/Base.astro` e `cms/app/(site)/layout.tsx`. Os cards PNG continuam usando Inter no Satori.

### Enquadramento da foto da notícia

No admin, a notícia aceita **foto por upload** (`fotoUpload`, prioridade) ou por URL (`foto`). O bloco **Enquadramento da foto** mostra três prévias — Desktop 16:9, Mobile 4:5 e Lista 4:3 — com ponto focal independente por formato. O mesmo arquivo é usado em todos os tamanhos; o portal aplica `object-position` via variáveis `--foco-desktop`, `--foco-mobile` e `--foco-card`.

## Documentação do complemento

- [Produção](docs/producao.md) — configuração, deploy, banco, storage, e-mail e checklist.
- [Produção na VM](docs/producao-vm.md) — Docker Compose de produção, R2, DNS, Caddy, atualização e backup.
- [Homologação na VM](docs/homologacao.md) — Docker Compose, Postgres, Portal, atualização, backup e troubleshooting.
- [Arquitetura](docs/arquitetura.md) — camadas, módulos, e-mail, cards e flags.
- [Modelo de dados](docs/modelo-de-dados.md) — entidades, campos e estados.
- [Permissões](docs/permissoes.md) — papéis e matriz de acesso.
- [Critérios de aceite](docs/criterios-de-aceite.md) — o que validar antes de homologar.
- [Roadmap](docs/roadmap.md) — fases de entrega.

## Legal e SEO

O portal publica **Termos de uso** (`/termos/`), **Política de privacidade**
(`/privacidade/`) e **Política de cookies** (`/cookies/`), com dados
institucionais configuráveis por ambiente (`PUBLIC_EMPRESA`, `PUBLIC_CNPJ`,
`PUBLIC_CONTATO`, `PUBLIC_ENCARREGADO`, `PUBLIC_FORO`).

Cada página gera canonical, Open Graph e Twitter Card; as matérias incluem
JSON-LD `NewsArticle`. O build também produz `sitemap.xml`, `robots.txt`, 404
própria, favicon e a imagem padrão de compartilhamento (`/og-padrao.png`).

## Tabelas das ligas

Cada campeonato escolhe a **fonte da tabela**:

- **Tabela no sistema**: a classificação é calculada pelos resultados lançados no portal.
- **Tabela externa**: o site mantém o botão para a tabela oficial da organização (comportamento anterior).

O admin de liga (e o superadmin) gerencia em **Gestão → Campeonatos** (`/liga/campeonatos`):

1. Cria o campeonato com liga, temporada, modalidade, formato e fonte da tabela.
2. No formato de grupos, cria os grupos e associa as equipes da liga.
3. Cadastra os jogos por rodada/fase e lança o placar (ou W.O.) quando terminarem.
4. A classificação é recalculada na hora; o portal mostra a tabela e a lista de jogos no próximo build.

Regras do cálculo:

- Só entram jogos `encerrados` com as duas equipes reais vinculadas.
- Vitória/empate/derrota usam a pontuação do campeonato (padrão 3/1/0).
- Desempate padrão: vitórias, saldo, gols pró e confronto direto (ordem configurável no admin).
- W.O. vale 3×0 para o vencedor.
- No mata-mata não há tabela por pontos: o portal lista os confrontos e resultados por fase.

Página pública: `/tabelas/<slug>` mostra a classificação calculada (pontos corridos ou por grupo), a lista de jogos e, quando existir, o link oficial como complemento.

No admin, o vínculo de uma notícia com ligas/equipes é feito pelos campos `ligas` e `equipes` da notícia.

## Súmula digital

Cada jogo pode ter uma súmula completa, aberta pelo botão **Súmula** na lista de jogos do campeonato:

| Rota | Função |
| --- | --- |
| `/liga/jogos/<id>/sumula` | Preencher e publicar a súmula. |
| `/liga/jogos/<id>/sumula/imprimir` | Versão A4 para impressão. |

A súmula registra:

- arbitragem (árbitro, auxiliares e mesário);
- controle de tempo (início/fim de cada tempo e acréscimos);
- escalação das duas equipes, com número, titular, capitão, gols, assistências, cartões amarelo/vermelho/azul e minutos de entrada/saída;
- faltas acumuladas e pedidos de tempo por período;
- técnico e capitão de cada equipe;
- registros/observações da arbitragem;
- situação **rascunho** ou **publicada**.

Regras:

- A súmula usa os atletas com **vínculo ativo** com a equipe naquele momento.
- O mesmo atleta não pode aparecer nas duas escalações.
- **O placar do campeonato continua manual.** A súmula mostra a soma de gols e avisa se divergir do placar lançado, mas não o recalcula.
- Um atleta pode ter vínculos em ligas diferentes, mas **apenas um time ativo por liga/temporada**.

## Homologação na VM (Docker Compose)

O projeto tem `Dockerfile` para o CMS, `Dockerfile` para o portal e `docker-compose.homolog.yml` seguindo o padrão da VM compartilhada (`/srv/portais`): PostgreSQL compartilhado (`portais-postgres`) com banco/usuário exclusivos, rede `portais-net`, Caddy compartilhado (`portais-caddy`) e mídia persistida em `./midia`. Nenhuma porta é publicada no host.

```bash
sudo mkdir -p /srv/portais/projetos/central-das-ligas
git clone https://github.com/Brendo20/central-das-ligas.git /srv/portais/projetos/central-das-ligas
cd /srv/portais/projetos/central-das-ligas
cp .env.homolog.example .env.homolog   # preencha domínios, DATABASE_URL, senhas e segredos
docker compose -f docker-compose.homolog.yml --env-file .env.homolog up -d --build
```

- Portal público: `https://central-das-ligas-hml.estacaolab.com.br`
- CMS/Admin + portal do atleta: `https://central-das-ligas-admin-hml.estacaolab.com.br`

O container do CMS roda `migrar` (migração PostgreSQL versionada em `cms/migrations`), `semear` (flags + superadmin verificado) e `next start`. O portal sobe em SSR (adapter Node) e consulta o CMS a cada requisição — publicar no admin reflete no site na hora, sem rebuild. Atualizações: `sh deploy/atualizar-homolog.sh`. Guia completo (banco, Caddy, backup, cron e troubleshooting) em [docs/homologacao.md](docs/homologacao.md).

## Piloto editorial local

Em um terminal PowerShell, instale as dependências do painel e inicie-o com uma chave local:

```powershell
npm --prefix cms install
$env:PAYLOAD_SECRET = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
npm --prefix cms run dev
```

Acesse http://127.0.0.1:3000/admin, crie o primeiro usuário local e cadastre uma notícia com slug único. Escolha uma liga e salve como rascunho para verificar a separação do conteúdo público. Depois publique a matéria.

Em outro terminal, suba o portal conectado ao painel (SSR):

```powershell
$env:CMS_URL = 'http://127.0.0.1:3000'
npm run dev
```

Ou gere e rode o build de produção:

```powershell
$env:CMS_URL = 'http://127.0.0.1:3000'
npm run build
node ./dist/server/entry.mjs
```

Publicou ou alterou algo no painel? Basta recarregar a página — o portal consulta o CMS a cada requisição. Sem CMS_URL, o portal usa as notícias demonstrativas. O piloto usa SQLite local e as ligas já existentes no portal.

## Painel: fundação de atletas, scout e notificações

O painel implementa o modelo complementar descrito em [docs/modelo-de-dados.md](docs/modelo-de-dados.md): contas e perfis de atleta, reivindicação, responsáveis, consentimentos, disponibilidade, preferências, vínculos, convites, envios e revisões de estatística, evidências, notificações, fila de e-mail, modelos de card e flags.

Variáveis de ambiente do painel (lista completa e comentada em `cms/.env.example`):

| Variável | Uso |
| --- | --- |
| `PAYLOAD_SECRET` | Assinatura de sessão. Obrigatória (32+ em produção). |
| `PUBLIC_URL` / `PORTAL_URL` | Links de confirmação, CORS/CSRF e redirecionamentos. |
| `DATABASE_URL` | PostgreSQL. Sem ela, SQLite local (só desenvolvimento). |
| `PAYLOAD_PUSH` | `false` em produção; schema só por migração. |
| `FILA_SECRET` / `CRON_SECRET` | Autorizam fila e cron. |
| `RESEND_API_KEY` / `EMAIL_FROM` | Envio real de e-mail. Sem chave, o adapter local registra na caixa de saída. |
| `S3_*` | Bucket de mídia (S3/R2/MinIO). Sem eles, disco local. |
| `UPSTASH_REDIS_REST_URL/TOKEN` | Contador distribuído de limite de taxa. |

### Primeiro acesso

1. Defina `PAYLOAD_SECRET` e abra `http://127.0.0.1:3000/admin`.
2. Crie o primeiro usuário com papel `superadmin` — ou rode o seed:
   `SEED_ADMIN_EMAIL=... SEED_ADMIN_SENHA=... npm run semear`.
3. Cadastre as flags em **Sistema → Flags de recurso** (o seed já cria todas
   desligadas). Ausência de registro significa desligado.
4. Cadastre categorias e competições antes de criar envios de estatística.

### Portal do atleta

O atleta não usa o admin. As rotas ficam na raiz:

| Rota | O que faz |
| --- | --- |
| `/` | Apresentação do portal do atleta. |
| `/cadastro` | Cria conta e perfil esportivo. Exige a flag `autocadastro-atleta`. |
| `/entrar` | Login com e-mail confirmado. |
| `/painel` | Perfil editável, vínculos, histórico, notificações e reivindicação de perfil. |
| `/estatisticas` | Envio de métricas e acompanhamento de selo e revisões. |
| `/revisao` | Fila de revisão da trilha (scout, admin de liga ou superadmin). |
| `/ranking` | Ranking oficial, público, apenas com estatística verificada. |
| `/destaques` | Os mais curtidos: cards de perfis verificados, like único e sem dislike. |
| `/atleta/<slug>` | Perfil público com estatística verificada, curtidas e download dos cards. |
| `/liga` | Gestão da liga: aprovar vínculos, gerenciar elenco, aplicar selo e convidar atletas. |
| `/liga/campeonatos` | Campeonatos da liga: criar, listar e abrir a gestão. |
| `/liga/campeonatos/<id>` | Dados do campeonato, grupos, jogos, resultados e classificação. |
| `/mercado` | Mercado de atletas com filtros e convite (admin de liga, scout e superadmin). |
| `/mercado/perfil` | Atleta edita interesse, modalidades, região e disponibilidade. |
| `/tabelas` | Tabelas dos campeonatos com filtro e paginação (substitui a Agenda no menu). |
| `/tabelas/<slug>` | Detalhe do campeonato e link para a tabela oficial. |

### Cards e curtidas

- `GET /api/cards/<id>?formato=feed` gera PNG 1080×1350; `formato=stories`, 1080×1920.
- O card traz marca, nome, posição, temporada, métricas verificadas, origem das estatísticas e QR Code para o perfil público.
- Só perfis `publicado`, `verificado` e `visibilidade = publico` geram card e aparecem em `/destaques`.
- Like exige perfil verificado, é único por par e não há dislike.
- `GET /api/destaques` e `GET /api/ranking` alimentam a aba `/scout/` do portal Astro.

### Verificação de perfil (antifraude)

Duas origens independentes:

- **Central**: superadmin marca **Atletas → Verificado pela Central**.
- **Liga**: admin da liga marca **Verificado pela liga** para atleta com vínculo ativo a uma equipe sua.

O perfil pode ter um selo ou os dois. Encerrar o vínculo remove o selo daquela liga e mantém o da Central. Perfis novos não aparecem em ranking, destaques, cards ou perfil público enquanto não forem verificados. Nomes genéricos (teste, admin, atleta, fake…), numéricos ou repetitivos são recusados no cadastro.

### Equipes e vínculos

| Rota (Astro) | O que mostra |
| --- | --- |
| `/equipes` | Times com filtro por liga, categoria e modalidade. |
| `/equipes/<slug>` | Elenco, jogos, notícias e tabela do time. |

No painel, `Equipes` guarda liga, categoria, modalidade, escudo e cores. Aprovar uma solicitação de vínculo (ou aceitar um convite) cria o registro em `Vínculos`, que alimenta o elenco público e habilita o selo da liga. As páginas são geradas a partir de `GET /api/portal/equipes` e `GET /api/portal/equipes/:slug`.

### Gestão da liga (`/liga`)

Disponível para `admin-liga` (somente ligas da conta) e superadmin:

- Aprovar ou recusar solicitações de vínculo, com motivo.
- Ver o elenco de cada equipe e encerrar vínculos.
- Aplicar ou remover o selo da liga (exige vínculo ativo).
- Convidar atleta verificado para uma equipe, com mensagem.

O atleta vê os convites em **Meu painel → Convites recebidos** e aceita ou recusa. O aceite cria o vínculo; convite de menor exige o responsável legal.

### Mercado de atletas

Exige a flag `mercado-de-atletas`. O atleta adulto define em `/mercado/perfil` interesse, modalidades, categorias, posições, cidade/região, visibilidade e a grade de disponibilidade (7 dias × manhã/tarde/noite). Ele pode desligar o interesse a qualquer momento e sai da lista.

Em `/mercado`, admin de liga, scout e superadmin filtram por modalidade, categoria, posição, dia, período e texto. Admin de liga convida o atleta direto para uma equipe. Contato pessoal não é exibido; o convite é o canal. Menores ficam fora do mercado.

### Revisão de estatísticas

1. O atleta envia métricas por competição em `/estatisticas`. O envio nasce `pendente` e `autodeclarado`.
2. A liga revisa em `/revisao` com a trilha `liga`; o scout revisa com a trilha `scout`. Cada trilha revisa uma vez por versão.
3. Aprovação pela liga não fecha o envio: ele continua na fila da outra trilha.
4. As duas aprovações geram o selo `revisado-por-ambos`, mas o ranking conta o envio uma única vez.
5. Rejeição ou pedido de correção muda o status, notifica o atleta e tira o envio do ranking.
6. O atleta comum não acessa `/revisao`; o redirecionamento é feito no servidor.

Fluxo local de confirmação de e-mail:

1. Faça o cadastro. O Payload envia a confirmação pelo adapter configurado.
2. Sem `RESEND_API_KEY`, o e-mail fica em **Sistema → Caixa de saída** com o link `http://127.0.0.1:3000/admin/verify/<token>`.
3. Abra o link (ou use `POST /api/usuarios/verify/<token>`) e entre em `/entrar`.

Reivindicação de perfil: a conta precisa existir sem perfil (por exemplo, criada pelo admin). Em `/painel`, o atleta escolhe o perfil adulto disponível, descreve a evidência e o superadministrador aprova em **Atletas → Reivindicações de perfil**. A aprovação liga o perfil à conta e gera notificação.

Flags iniciais recomendadas para desenvolvimento:

| Flag | Efeito |
| --- | --- |
| `autocadastro-atleta` | Libera cadastro de perfil pelo próprio atleta. |
| `mercado-de-atletas` | Libera interesses e disponibilidade no Mercado. |
| `notificacoes-email` | Libera envio real pelo provedor configurado. |
| `perfil-de-menores` | Mantenha desligada até validar consentimento e responsáveis. |
| `cards-de-menores` | Mantenha desligada até validar imagem e consentimento. |

### Processar a fila de e-mail

```powershell
$headers = @{ 'x-fila-secret' = $env:FILA_SECRET; 'Content-Type' = 'application/json' }
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:3000/api/tarefas/processar-emails -Headers $headers
```

Ou, sem servidor HTTP: `npm run fila` no `cms`. Em produção, o Vercel Cron chama
`GET /api/cron` a cada 15 minutos (`cms/vercel.json`) e um host próprio pode usar
o mesmo script no cron do sistema. O retorno traz quantos e-mails foram
analisados, enviados, ignorados e quantas falhas ocorreram. Cada mensagem tem
chave de deduplicação única, contador de tentativas e espera exponencial.
Falhas ficam visíveis em **Sistema → Caixa de saída de e-mail**.

### Operação

- `GET /api/saude` informa banco, mídia, usuários, e-mails pendentes e latência.
- **Operação → Registros de erro** guarda os 5xx com rota, stack e contexto;
  o expurgo usa `RETENCAO_ERROS_DIAS` (padrão 30).
- Login, recuperação de senha, cadastro, curtidas e cards têm limite de taxa.
  Com várias instâncias, configure Upstash para contar de forma distribuída.

### Regras garantidas no servidor

- Atleta não revisa as próprias estatísticas.
- Admin de liga só revisa, convida e decide vínculos da liga que administra.
- Alterar métricas depois de uma revisão cria nova versão e reabre a validação.
- Rejeição ou pedido de correção tira o envio do ranking.
- Ranking conta cada envio uma única vez, mesmo com as duas trilhas aprovadas.
- Revogar consentimento de imagem ou de publicação derruba o perfil para privado.
- Perfil de menor só é publicado com flag ligada, responsável autorizado e consentimento.
