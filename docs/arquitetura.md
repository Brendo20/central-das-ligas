# Arquitetura

Este documento descreve a arquitetura alvo do portal e do painel, considerando o recorte editorial já existente e o complemento de requisitos funcionais. Ele não substitui `docs/especificacao.md`: complementa o modelo editorial com os módulos de atleta, scout, mercado, cards e notificações.

## Visão geral

| Camada | Tecnologia | Responsabilidade |
| --- | --- | --- |
| Portal público | Astro 5 (SSR, adapter Node standalone) | Home, notícias, ligas, agenda, perfis públicos e páginas de atleta. |
| Painel e API | Payload 3 + Next 16 | Autenticação, coleções, permissões, endpoints internos e jobs de fila. |
| Banco | SQLite no piloto, PostgreSQL na implantação | Persistência única para painel e portal. |
| Mídia | Payload upload (`midia`) | Fotos de atleta, súmulas e evidências. |
| E-mail | `Resend` atrás de uma interface própria | Entrega transacional com retentativa e histórico. |
| Cards | Satori + Sharp | Renderização de PNG no servidor, sem navegador. |

O portal público roda em SSR e consulta o CMS a cada requisição (`CMS_URL` interno + `PUBLIC_CMS_URL` público): conteúdo publicado no painel aparece imediatamente, sem rebuild. Fluxos com escrita (autocadastro, vínculo, estatística, convites) acontecem no painel/API e nunca no portal público.

## Módulos

### Editorial

Notícias, ligas, jogos e mídia já descritos em `docs/especificacao.md`. As ligas passam a ser uma coleção do Payload, porque vínculos, convites, competições e revisões apontam para elas.

### Atletas

- Conta (`usuarios`) e perfil esportivo (`atletas`) são entidades separadas: uma conta pode existir sem perfil e um perfil pode ser reivindicado.
- O vínculo conta → perfil é único. Criar conta nunca cria perfil automaticamente.
- Perfil reivindicado só passa a `aprovado` após revisão do superadministrador.
- Menores de 18 anos exigem responsável legal e consentimentos ativos, e ficam sob a flag `perfil-de-menores`.

### Portal do atleta

Rotas em `cms/app/(site)`, com layout próprio e sem o shell do Payload:

- `/cadastro` cria conta e perfil na mesma operação, bloqueada pela flag `autocadastro-atleta`. Se o perfil falhar (duplicidade), a conta é removida quando possível e o atleta é orientado a reivindicar.
- `/entrar` usa `payload.login` e grava o cookie `payload-token`.
- `/painel` lê a sessão pelo cookie, mostra o perfil editável, o histórico de vínculos, as notificações e a reivindicação de perfil.
- Server actions usam a API local com `overrideAccess: false` e o usuário da sessão, então a matriz de permissões continua valendo.
- A reivindicação lista apenas perfis adultos, sem conta e ainda não reivindicados.
- Identidade visual: os tokens de `src/portal.css` (`--roxo`, `--violeta`, `--lilas`, `--papel`, `--linha`) e a tipografia da marca foram replicados em `cms/app/(site)/estilos.css`. A unificação em um pacote compartilhado fica para a fase de endurecimento, para evitar divergência entre portal e painel.

### Mercado de atletas

- Preferências em `preferencias` e disponibilidade em `disponibilidades`.
- `/mercado/perfil` edita interesse, modalidades, categorias, posições, região, visibilidade e grade de horários.
- `/mercado` lista apenas atletas adultos, verificados, públicos e com interesse ativo; filtros no servidor.
- Convite do admin de liga usa a coleção `convites`, com mensagem e validação de liga.
- Contato não é renderizado; menor é excluído por consulta e por bloqueio no salvamento.

### Scout, estatísticas e mercado

- O envio de estatística (`envios-de-estatistica`) guarda métricas por partida/competição, evidências e versão.
- A revisão (`revisoes-de-estatistica`) é feita em duas trilhas independentes: liga e equipe de scout. Uma revisão nunca altera o envio: cria uma nova versão revisada.
- O selo público é derivado das revisões aprovadas, não digitado pelo atleta.
- O `Mercado de Atletas` é uma visão derivada de `preferencias` + `disponibilidades`, restrita a atletas adultos e a administradores de liga autorizados.

Telas do módulo no portal: `/estatisticas` (atleta), `/revisao` (scout e liga) e `/ranking` (público). A fila mostra apenas envios da versão vigente sem revisão da trilha do usuário, inclusive os já aprovados pela outra trilha.

O portal público (Astro) tem a aba `/scout/`, gerada no build a partir de `GET /api/ranking`. O endpoint devolve apenas campos públicos — nome esportivo, slug, modalidade, selo e métricas — e exclui perfis com visibilidade privada. Sem `CMS_URL`, a página cai no aviso de ranking indisponível.

### Cards

- `modelos-de-card` descreve formato, dimensões e identidade visual.
- A renderização acontece em `GET /api/cards/:atletaId?formato=feed|stories` no painel: monta dados verificados, aplica o layout, gera PNG com Satori e converte/otimiza com Sharp.
- O QR Code aponta para `/atleta/<slug>` e é gerado no servidor.
- Privacidade é aplicada antes da renderização: campo oculto não entra no template.
- Fontes: Inter (400/700/800) lidas de `node_modules/@fontsource/inter`; Sharp processa a foto e o SVG final.

### Equipes e vínculos

- `equipes` é a entidade real do time: liga, categoria, modalidade, escudo, cores e tabela.
- `solicitacoes-de-vinculo` é o pedido; `vinculos` é o registro aprovado com temporada, início e fim.
- Aprovar solicitação ou aceitar convite materializa o vínculo.
- O elenco público da equipe vem dos vínculos ativos com atletas elegíveis.
- Páginas públicas: `/equipes` e `/equipes/<slug>`, alimentadas por `GET /api/portal/equipes` e `GET /api/portal/equipes/:slug`.
- Jogos usam `equipeMandante`/`equipeVisitante`; notícias usam `equipes[]` para aparecer na página do time.
- Gestão da liga fica em `/liga` (admin-liga e superadmin): aprovar/recusar solicitações, encerrar vínculos, aplicar selo e convidar atleta.
- Convites pendentes aparecem no painel do atleta; o aceite cria o vínculo e o convite de menor exige o responsável.

### Campeonatos e classificação

- Cada competição declara a fonte da tabela (`tabelaFonte`): calculada no sistema ou link oficial externo.
- Gestão em `/liga/campeonatos`: admin de liga restrito às próprias ligas, superadmin com visão total.
- `jogos` guarda rodada, fase, grupo, equipes reais, data, local, status, placar e W.O.
- `cms/lib/classificacao.ts` é puro: recebe jogos e equipes e devolve a tabela ordenada, com pontuação
  configurável e critérios de desempate (incluindo confronto direto).
- `cms/lib/competicao-publica.ts` agrupa por grupo, resolve nomes das equipes e expõe
  `GET /api/portal/competicoes` para o portal estático.
- O portal `/tabelas/<slug>` mostra a tabela calculada e os jogos; na fonte externa, mantém o botão
  para a tabela oficial.

### Ligas no portal

- `cms/lib/liga-publica.ts` expõe `GET /api/portal/ligas` (resumo com contagens de equipes,
  campeonatos e notícias) e `GET /api/portal/ligas/:slug` (equipes, competições e notícias).
- O portal Astro consome esses endpoints no build; `/ligas/`, `/ligas/<slug>/`, `/minha-liga/` e o
  atalho de favorita no cabeçalho usam os slugs do CMS.
- `noticias.ligas` passou de select fixo para relacionamento com `ligas`.
- O portal usa `CMS_URL` para as chamadas de build e `PUBLIC_CMS_URL` para as URLs de imagens no HTML
  (permite hostname interno no Docker e endereço público no navegador).

### Súmula digital

- `sumulas` é 1:1 com `jogos` (unicidade garantida no hook) e herda liga/competição do jogo.
- Guarda arbitragem, tempos, escalações das duas equipes, gols, assistências, cartões, faltas,
  pedidos de tempo, técnico, capitão e observações.
- Na criação, valida que cada jogador tem vínculo ativo com a equipe e que ninguém aparece nas
  duas escalações.
- O placar do jogo continua manual; a tela compara a soma de gols da súmula e avisa em caso de
  divergência, sem bloquear.
- Impressão em `/liga/jogos/<id>/sumula/imprimir`, com layout A4 e CSS de impressão.

### Curtidas e destaques

- `curtidas` guarda um like por par, sem dislike e sem remoção pelo atleta.
- Só curte quem tem perfil publicado e verificado; não há auto-like.
- `/destaques` (portal) e a seção "Os mais curtidos" de `/scout/` ordenam por contagem de likes.
- `GET /api/destaques` expõe apenas campos públicos e exclui perfis não elegíveis.

### Antifraude de perfis

Barreiras implementadas:

1. E-mail confirmado antes do login.
2. Deduplicação por e-mail, slug, vínculo conta→perfil e par nome completo + data de nascimento.
3. Bloqueio de nomes esportivos genéricos, numéricos ou repetitivos.
4. Publicação e verificação separadas: perfil só aparece em ranking, destaques, cards e perfil público com `publicado` e `verificado` verdadeiros.
5. Verificação em duas origens: Central (superadmin) e liga (admin com vínculo ativo), com autor e data registrados. Encerrar o vínculo rebaixa o selo daquela liga.
6. Curtidas exigem perfil verificado e são limitadas a um like por par.
7. Estatística só entra em ranking e card quando revisada por liga ou scout.

Próximas barreiras recomendadas: validação de documento/telefone pelo suporte, limite de tentativas por IP e canal de denúncia de perfil.

### Notificações

Fluxo único para todos os eventos:

```
evento de domínio
  → notificacoes (registro interno)
  → entregas-de-notificacao (uma por canal/usuário)
  → caixa-de-saida-de-email (quando o canal é e-mail)
  → provedor (Resend) ou adapter local de registro
```

- `caixa-de-saida-de-email` tem chave de deduplicação única, contador de tentativas, próxima tentativa e último erro.
- O processamento é assíncrono, acionado por endpoint interno protegido (`/api/tarefas/processar-emails`) e preparado para cron.
- O adapter de e-mail é uma interface (`cms/lib/email.ts`). Trocar de provedor é trocar o adapter, não os templates.
- Templates recebem apenas o necessário. Nenhum template recebe CPF, endereço completo ou contato de terceiros.

## Permissões

Detalhadas em `docs/permissoes.md`. Resumo:

- `superadmin` — tudo, incluindo papéis, flags e reivindicações.
- `admin-liga` — apenas dados das ligas que administra.
- `scout` — revisão de estatísticas e leitura do mercado, sem dados de contato.
- `atleta` — apenas o próprio perfil, envios e disponibilidade.
- `responsavel` — perfis de menores sob sua guarda.
- público — apenas conteúdo publicado e perfis com visibilidade pública.

## Feature flags

`sinalizadores` guarda chave, descrição, ativo e escopo. A leitura é centralizada em `cms/lib/flags.ts`. Toda funcionalidade sensível a menores é bloqueada por flag:

| Chave | Efeito |
| --- | --- |
| `autocadastro-atleta` | Habilita cadastro público de atleta. |
| `perfil-de-menores` | Habilita publicação de perfis de menores. |
| `cards-de-menores` | Habilita cards de atletas menores. |
| `mercado-de-atletas` | Habilita a seção de mercado no módulo Scout. |
| `notificacoes-email` | Habilita envio real de e-mail. |

Sem linha na coleção, a flag é considerada desligada (falha fechada).

## Segurança e privacidade

- Segredos (`PAYLOAD_SECRET`, `RESEND_API_KEY`, `FILA_SECRET`, credenciais S3) só em ambiente, nunca no repositório.
- Contato pessoal não é exposto por padrão; a preferência `exibir-contato` é falsa até o atleta habilitar.
- Dados de menores são protegidos por padrão: sem contato, sem localização precisa, sem convite direto.
- Toda revisão registra responsável, data, observações e versão dos dados revisados.
- O atleta não pode revisar as próprias estatísticas, garantido por validação no servidor.
- Limite de taxa em login, recuperação de senha, cadastro, curtidas e geração de cards. O proxy
  (`cms/proxy.ts`) barra tentativas de autenticação antes do Payload. Em várias instâncias, o
  contador usa Upstash; sem ele, é local por processo.
- Cabeçalhos de segurança em todas as respostas (`nosniff`, `SAMEORIGIN`, `Referrer-Policy`,
  `Permissions-Policy`) e HSTS em produção.
- O ambiente de produção é validado no boot: sem PostgreSQL, HTTPS, segredo forte, cron e storage,
  a instância não sobe.

## Observabilidade

- Hook global `afterError` grava 5xx em `registros-de-erro` (rota, método, status, stack e contexto).
  Erros 401/403/422 são ignorados e a gravação é deduplicada por 5 segundos.
- Logs em JSON no stdout, prontos para agregador.
- `GET /api/saude` verifica banco, fila de e-mail, mídia, versão e latência.
- Expurgo automático respeita `RETENCAO_ERROS_DIAS` (padrão 30) e roda junto do cron da fila.

## Ambientes

| Ambiente | Banco | Mídia | E-mail | Fila |
| --- | --- | --- | --- | --- |
| Local | SQLite (`cms/giro7.db`), `push` ligado | `cms/midia` | Adapter de registro | `npm run fila` ou endpoint |
| Homologação | PostgreSQL, `push` desligado | S3/R2 | Resend (domínio de teste) | Vercel Cron ou host |
| Produção | PostgreSQL + migrações | S3/R2 + CDN | Resend (domínio verificado) | Cron a cada 5–15 min |

Com `DATABASE_URL` o adapter PostgreSQL entra automaticamente; sem ela, o SQLite local. O storage
S3/R2 só é ativado quando bucket e credenciais existem. `PAYLOAD_PUSH=false` é obrigatório em
qualquer ambiente com dados reais: o schema evolui por migração versionada.

Migrações, deploy e alteração de ambiente compartilhado exigem autorização do responsável. O passo
a passo está em `docs/producao.md`.