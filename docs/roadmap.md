# Roadmap

Ordem de entrega do complemento de requisitos. Cada fase termina com build, verificação de tipos e os critérios de aceite correspondentes em `docs/criterios-de-aceite.md`.

## Fase 0 — Fundação (implementada)

- Modelo de dados complementar no Payload (português, relações íntegras).
- Papéis, matriz de permissões e validações invariantes no servidor.
- Feature flags com falha fechada.
- Interface abstrata de e-mail + adapter Resend + fila com deduplicação e retentativa.
- Serviço de notificações e templates dos oito eventos.
- Consolidação de estatísticas sem duplicidade para ranking.
- Documentação: arquitetura, modelo de dados, permissões, aceite e este roadmap.

O que a fundação **não** entrega: telas de UI para os fluxos, renderização de cards, processamento agendado (cron), envio real de e-mail e testes de permissão automatizados. Isso está nas fases seguintes.

Evidências da Fase 0:

- `npx tsc --noEmit` no `cms` sem erros.
- `npm --prefix cms test` cobre selo público e consolidação do ranking (11 verificações).
- Fluxo real via REST: perfil, envio, revisão pela liga e pelo scout, selo `revisado-por-ambos`, auto-revisão bloqueada com 400, duplicidade de atleta bloqueada com 400, flag de mercado desligada bloqueando preferência, fila processando a caixa de saída.

Limitação conhecida: a listagem do painel abre as relações com profundidade 0 (comportamento do Payload), então colunas de relação aparecem como `<No Atleta>`. A API e a tela de edição mostram o dado corretamente; a correção é adicionar campos denormalizados de exibição na Fase 2.

## Fase 1 — Autocadastro e perfis (implementada)

- Cadastro por superadmin, admin de liga e atleta (flag `autocadastro-atleta`).
- Confirmação de e-mail e prevenção de duplicidade.
- Reivindicação de perfil com aprovação do superadmin.
- Painel do atleta e histórico de vínculos.
- Fluxo de solicitação/aprovação/recusa de vínculo com notificações.

Entregue como portal próprio em Next, fora do shell do Payload:

| Rota | Função |
| --- | --- |
| `/` | Apresentação do portal do atleta. |
| `/cadastro` | Conta + perfil esportivo, bloqueado pela flag. |
| `/entrar` | Login com e-mail confirmado. |
| `/painel` | Perfil editável, vínculos, histórico, notificações e reivindicação. |

Evidências da Fase 1:

- `npx tsc --noEmit` e `npm --prefix cms test` sem erros.
- `next build` com as rotas `/cadastro`, `/entrar` e `/painel`.
- Fluxo real no navegador: cadastro → e-mail de confirmação na caixa de saída → verificação → login → painel.
- Duplicidade de nome + data de nascimento bloqueada antes de criar a conta (nenhum registro órfão).
- Perfil editado no painel com posições e bio, persistido.
- Vínculo solicitado, aprovado pelo admin, histórico com 2 transições e notificação de aprovação.
- Reivindicação de perfil aprovada: perfil passou a apontar para a conta, com notificação e e-mail.
- Perfis de menores não aparecem como reivindicáveis.

Pendências da fase: edição de foto de perfil, tela própria de aprovação para o admin de liga (hoje usa a coleção no admin) e testes automatizados de permissão.

## Fase 2 — Estatísticas e revisão (implementada)

- Formulário de envio com competição, temporada, métricas e evidências.
- Duas trilhas de revisão independentes.
- Selos públicos derivados e ranking consolidado.
- Versionamento e reabertura de validação após alteração.
- Tela de auditoria com responsável, data, observações e versão.

Rotas no portal:

| Rota | Quem usa | Função |
| --- | --- | --- |
| `/estatisticas` | Atleta | Envia métricas por competição, anexa evidência e acompanha selo, status e revisões. |
| `/revisao` | Scout, admin de liga e superadmin | Fila da trilha, métricas, evidências e formulário de decisão. |
| `/ranking` | Público | Ranking oficial, somente com estatística verificada. |

O portal editorial (Astro) também ganhou a aba `/scout/`, que publica o ranking oficial no build e direciona para envio, revisão e mercado.

Evidências da Fase 2:

- `npx tsc --noEmit` e `next build` sem erros.
- Envio real com evidência criado e visível em `/estatisticas` como autodeclarado/pendente.
- Aprovação pela liga (`revisado-pela-liga`), depois pelo scout (`revisado-por-ambos`), com as duas revisões listadas.
- Ranking público mostra cada atleta uma única vez, mesmo com as duas trilhas aprovadas.
- Pedido de correção muda o envio para `correcao-solicitada`/`em-revisao`, gera notificação e e-mail e tira do ranking.
- Atleta comum é redirecionado de `/revisao` para `/painel`.
- Correção de fila: envio aprovado por uma trilha continua disponível para a outra até ser aprovado pelas duas.

Pendências da fase: edição de envio pelo painel (hoje a nova versão é criada via admin), filtros de fila, tela de auditoria dedicada e integração com cards.

## Fase 3 — Cards (implementada com curtidas)

- Satori + Sharp no endpoint de renderização.
- Dois formatos exatos: 1080×1350 e 1080×1920.
- QR Code para perfil público, seleção de competição/temporada.
- Tratamento de nome extenso, recorte de foto e marcação de dado autodeclarado.
- Bloqueio por privacidade e por consentimento de imagem.
- Curtidas (like único, sem dislike) e ordenação por mais curtidos em `/destaques` e `/scout/`.
- Perfil público `/atleta/<slug>` com estatística verificada, curtidas e download dos cards.

Evidências da Fase 3:

- `GET /api/cards/3?formato=feed` devolve PNG 1080×1350; `formato=stories`, 1080×1920.
- Cards com marca, nome, posição, temporada, métricas, origem das estatísticas e QR Code.
- Perfil não publicado/verificado retorna 403 no endpoint de card.
- Like duplicado e auto-like bloqueados com 400; perfil sem verificação não curte.
- Lista de destaques reordena após cada like; Astro publica "Os mais curtidos" no build.

Pendências: foto real no card (upload pelo painel), edição de envio para nova versão e modelos visuais alternativos.

## Fase 4 — Equipes e verificação em duas origens (implementada)

- `equipes` com liga, categoria, modalidade, escudo, cores e tabela própria.
- Vínculo com equipe real; solicitação e convite viram `vinculos` ao serem aceitos.
- Verificação pela Central, pela liga ou por ambos, com auditoria e downgrade ao encerrar vínculo.
- Aba `/equipes` com filtros e página `/equipes/<slug>` com elenco, jogos, notícias e tabela.
- `GET /api/portal/equipes` e `GET /api/portal/equipes/:slug` alimentam o portal estático.
- Gestão da liga em `/liga`: aprovar/recusar solicitações, encerrar vínculo, aplicar selo e convidar.
- Convites no painel do atleta, com aceite criando vínculo; menor exige responsável.

Evidências:

- Selo da liga sem vínculo retorna 400; com vínculo retorna 200 e grava `ligaVerificadora`.
- Encerrar o vínculo remove `verificadoPelaLiga` e mantém `verificadoPelaCentral`.
- Elenco público mostra "Verificado pela Central" e "Central + Liga".
- Páginas `/equipes/` e `/equipes/time-do-bairro/` renderizadas no Astro com jogo e matéria vinculados.

Pendências: backfill assistido de vínculos antigos e notificação por e-mail ao convidar.

## Fase 5 — Mercado de atletas (implementada)

- Preferências e disponibilidade editáveis em `/mercado/perfil`.
- Lista em `/mercado` com filtros combinados (modalidade, categoria, posição, dia, período, busca).
- Convites de admin de liga direto do mercado, com mensagem.
- Contato pessoal nunca exposto; menor fica fora do mercado por regra de servidor.
- Gate pela flag `mercado-de-atletas`.

Evidências:

- Atleta ativou interesse, marcou terça/quinta à noite e gravou cidade/região.
- `/mercado` listou o atleta com selo, região e disponibilidade; filtros de dia/período/posição funcionaram.
- Admin de liga convidou pelo mercado; convite chegou ao atleta com mensagem.
- Atleta sem interesse não aparece; menor é bloqueado no servidor.

Pendências: contato opcional por canal seguro, limite de convites por liga e notificação por e-mail do convite.

- Preferências e disponibilidade editáveis pelo atleta.
- Seção no módulo Scout com filtros combinados.
- Convites por administradores de liga autorizados.
- Ocultação de contato por padrão.

## Fase 6 — Menores e consentimento

- Responsáveis legais, consentimentos versionados e revogação.
- Restrições de publicação, localização, imagem e convite.
- Validação jurídica dos textos de consentimento.
- Só então avaliar a virada de `perfil-de-menores` em produção.

## Fase 7 — E-mail em produção (implementada no código)

- Adapter Resend já existia; agora há cron para a fila e painel de falhas.
- `GET/POST /api/cron` protegido por `CRON_SECRET`/`FILA_SECRET`, compatível com
  Vercel Cron (`cms/vercel.json`, a cada 15 minutos).
- `npm run fila` para cron de host próprio.
- Retentativa exponencial, limite de 5 tentativas e status por mensagem na
  caixa de saída.
- `npm run semear` cria as flags com os padrões recomendados e o superadmin.
- Evidências: cron processou 6 mensagens pendentes; chamada sem segredo retorna
  401; limite de login retorna 429 após 10 tentativas por minuto.
- Pendente externo: domínio verificado no Resend e chave em produção.

## Fase 8 — Endurecimento (implementada no código)

- PostgreSQL selecionado por `DATABASE_URL`, com `push` desligado por padrão e
  migrações versionadas (`cms/migrations/README.md`).
- Storage S3/R2 ativado por variáveis de ambiente, sem quebrar o disco local.
- Validação de ambiente de produção no boot (segredo, HTTPS, banco, cron,
  storage e CORS). Uma instância incompleta não sobe.
- Observabilidade: coleção **Registros de erro**, hook global `afterError`,
  logs JSON, `/api/saude` e expurgo por retenção.
- Limite de taxa em login, recuperação de senha, cadastro, curtidas e cards;
  contador distribuído opcional via Upstash.
- Cabeçalhos de segurança e `poweredByHeader: false`.
- Suíte com **36 verificações**: regras de ranking, elegibilidade, slug, idade,
  perfil público sem dados sensíveis, parsing de ambiente e limite de taxa.
- Pendente externo: provisionar PostgreSQL, bucket, Resend e Upstash.

## Fase 9 — Lançamento (implementada)

- Termos de uso, Política de privacidade e Política de cookies em português,
  com dados institucionais configuráveis por ambiente.
- Página 404 própria.
- `sitemap.xml` (notícias, ligas, equipes, tabelas e páginas fixas) e
  `robots.txt` no portal; `robots.ts` bloqueia o admin no CMS.
- Open Graph, Twitter Card, canonical, `theme-color`, favicon e JSON-LD
  `NewsArticle` nas matérias.
- Rodapé institucional, link “Pular para o conteúdo” e `noindex` para a 404.

## Fase 10 — Gerenciamento de campeonatos (implementada)

- Cada competição escolhe a fonte da tabela: **sistema** (calculada) ou **externa** (link oficial).
- Gestão em `/liga/campeonatos` para `admin-liga` (somente suas ligas) e superadmin.
- Pontos corridos, grupos + mata-mata e mata-mata; grupos com equipes da liga.
- Jogos com rodada, fase, grupo, equipe mandante/visitante, data, local, status, placar e W.O.
- Classificação calculada em `cms/lib/classificacao.ts`, com pontuação configurável, critérios de
  desempate e confronto direto.
- Portal: `/tabelas/<slug>` mostra a tabela calculada e os jogos; quando a fonte é externa, mantém
  o botão para o site oficial.
- Evidências: campeonato de teste com 2 grupos e 3 jogos; classificação recalculada após lançar
  1×1 (Time do Bairro 4 pts, União Central 1 pt); grupo criado e removido pela tela; portais
  externo e interno renderizando caminhos distintos.
- Pendências: exclusão de jogo pelo portal (hoje só superadmin no admin) e chaveamento visual do
  mata-mata (hoje lista por fase).

## Fase 11 — Súmula digital (implementada)

- Uma súmula por jogo, com arbitragem, tempos, escalações, gols, assistências, cartões,
  faltas, pedidos de tempo, técnico, capitão e observações.
- Validação de vínculo ativo por equipe e bloqueio do mesmo atleta nas duas escalações.
- Regra de **um time ativo por liga/temporada**, mantendo vínculos em várias ligas.
- Placar do campeonato continua manual; a súmula apenas compara a soma de gols e avisa.
- Versão A4 para impressão em `/liga/jogos/<id>/sumula/imprimir`.
- Evidências: súmula do jogo Time do Bairro × União Central publicada com 2×1, amarelo,
  faltas e observações; impressão renderizada; vínculo duplicado na mesma liga bloqueado com 400.
- Pendências: súmula pública no portal e assinatura digital.

## Fase 12 — Ligas no CMS e homologação (implementada)

- Ligas deixam de ser estáticas: `/ligas/`, `/ligas/<slug>/`, `/minha-liga/` e o cabeçalho usam
  `GET /api/portal/ligas` e `GET /api/portal/ligas/:slug`.
- Liga ganhou cidade, escudo e cor; página da liga reúne equipes, campeonatos/tabelas e notícias.
- `noticias.ligas` virou relacionamento com `ligas`.
- Migração PostgreSQL inicial gerada e aplicada; seed agora verifica o superadmin.
- Empacotamento Docker: `cms/Dockerfile`, `Dockerfile` (portal), `docker-compose.homolog.yml`,
  `.env.homolog.example`, `deploy/portal-entrypoint.sh` e `deploy/atualizar-homolog.sh`.
- Portal desacoplado do CMS em build (constantes de domínio locais e `PUBLIC_CMS_URL`).
- Guia em `docs/homologacao.md`.
- Evidências: `docker compose up -d --build` concluiu; CMS saudável em PostgreSQL; login do admin
  200; liga criada e portal rebuildado exibindo-a; páginas do portal e do CMS respondendo 200.

## Fora de escopo até nova aprovação

- Pagamentos, transferências e contratos.
- Ranking público multivariado além do consolidado.
- Aplicativo mobile nativo.
- Publicação automática de perfis de menores sem validação jurídica.