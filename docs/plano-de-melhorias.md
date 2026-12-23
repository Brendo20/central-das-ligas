# Plano de melhorias — design, ligas, equipes e tabelas

Objetivo deste ciclo: alinhar todas as telas à identidade visual, melhorar descoberta (busca e paginação), expor escudos de liga e equipe, trocar Agenda por Tabelas de campeonatos e preparar a gestão de campeonatos.

Cada subtarefa abaixo é entregável de forma independente, com critério de aceite próprio. A ordem recomendada está no fim.

## Frente A — Tipografia, formulários e componentes

- **A1 (feito)** — Campos `number`, `search`, `url` e `tel` entravam com estilo nativo porque o seletor CSS só cobria `text`, `email`, `password`, `date`, `select` e `textarea`. Corrigido em `cms/app/(site)/estilos.css`. O formulário de `/estatisticas` e a busca de `/mercado` já herdam a tipografia.
- **A2 (feito)** — Padronizar estados de campo: foco, erro por campo, desabilitado e ajuda (`dica`), com contador de caracteres onde houver limite.
- **A3 (parcial)** — Mensagens de validação por campo no formulário (além da mensagem geral) e estado de carregamento consistente nos botões.
- **A4 (feito)** — Tabelas responsivas: rolagem horizontal controlada no mobile, sem quebrar o layout do card.
- **A5** — Revisar rótulos, marcação de obrigatório e `aria` em todos os formulários.
- **A7 (feito)** — Botão **Entrar** no portal público (`:4321`) apontando para o portal do atleta, no menu desktop e no menu de tela cheia.
- **A8 (feito)** — Fundo das páginas em `#f5f5f5` (Astro e portal). Notícias com carregamento progressivo (lotes de 6, da mais recente para a mais antiga) na home, na liga e na equipe, com botão "Carregar mais" como fallback acessível.
- **A9 (feito)** — Removidos os links "← Voltar às ligas", "← Todas as equipes" e o botão "Ranking oficial" da página da equipe.
- **A10 (feito)** — Tipografia **Inter** em todo o portal público e no portal do atleta (400/700/800/900 + 900 itálico via `@fontsource/inter`). Fundo das páginas em **branco `#fff`**.
- **A11 (feito)** — Removido "← Voltar ao início" das matérias e o rótulo "FUT7 AMADOR" do menu (desktop, mobile e portal do atleta). Explicação dos selos na aba Scout agora abre em um bloco `<details>` dentro do card, sem corte. Imagens de notícia usam `object-position: 50% 28%` e proporção 4:3 na lista para preservar rostos no desktop.
- **A12 (feito)** — Editor de enquadramento da foto da notícia no admin: upload opcional (`fotoUpload`), três prévias (Desktop 16:9, Mobile 4:5, Lista 4:3) e ponto focal independente por formato, salvo em `foco.desktop/mobile/card`. O portal aplica via `--foco-*` e `object-position`, com fallback para a URL antiga.
- **A13 (feito)** — Explicação do selo é um tooltip ancorado ao ícone **i**: aparece acima do selo no hover/foco e no toque, sem ocupar espaço no card. Link "Perfil" removido; nome e foto são as áreas clicáveis. Cabeçalho com `nowrap` e espaçamento ajustado em telas médias.
- **A14 (feito)** — Preparação para produção: `lib/ambiente.ts` valida o ambiente no boot (HTTPS, segredo, PostgreSQL, cron, storage, CORS); PostgreSQL via `DATABASE_URL` com `push` desligado; migrações versionadas documentadas; storage S3/R2 condicional; `npm run semear`, `npm run fila` e `/api/cron` para a fila; observabilidade com **Registros de erro**, `/api/saude` e expurgo; limite de taxa em login/senha/cadastro/curtidas/cards; cabeçalhos de segurança; 36 testes automatizados. Guia em `docs/producao.md`.
- **A15 (feito)** — Lançamento editorial: Termos, Privacidade e Cookies com dados configuráveis; 404 própria; sitemap e robots gerados no build; Open Graph, Twitter Card, canonical, favicon e JSON-LD `NewsArticle`; rodapé institucional e link “Pular para o conteúdo”.
- **A16 (feito)** — Gerenciamento de campeonatos: fonte por campeonato (sistema ou externa), gestão para admin de liga e superadmin, pontos corridos/grupos/mata-mata, jogos com placar e W.O., motor de classificação com critérios de desempate e páginas públicas com tabela calculada ou link oficial. Guia no README e no modelo de dados.
- **A17 (feito)** — Súmula digital por jogo com arbitragem, tempos/acréscimos, escalação, gols, assistências, cartões, faltas, pedidos de tempo, técnico, capitão e observações; versão A4 para impressão; regra de um time ativo por liga/temporada.
- **A18 (feito)** — Aba Ligas e Minha Liga migradas para o CMS (cidade, escudo, cor, página da liga com equipes/campeonatos/notícias, `noticias.ligas` como relacionamento). Preparação de homologação em VM: Docker Compose com PostgreSQL, CMS e portal, migração inicial, seed verificado, `PUBLIC_CMS_URL`, guia e script de atualização.
- **A6** — Unificar os tokens visuais do Astro (`src/portal.css`) e do portal (`cms/app/(site)/estilos.css`) em um único arquivo compartilhado, para não divergirem.

Aceite: nenhum controle nativo sem estilo; mesma altura, raio e espaçamento em todos os formulários; leitura confortável no celular.

## Frente B — Ligas: escudo, busca inteligente e paginação

- **B1** — Adicionar `escudo` (mídia) e `cor` à coleção `ligas`; levar o cadastro de ligas para o CMS (hoje `src/ligas.js` é estático).
- **B2 (parcial)** — Cards de liga com escudo (fallback: iniciais com a cor da liga).
- **B3 (feito)** — Busca inteligente: normaliza acentos, exige 3 caracteres, combina prefixo e trecho do nome e tolera 1 erro de digitação (distância de Levenshtein 1). Ex.: "cop" acha "Copa da Vila" e "Copa Sorvetes Brisa".
- **B4 (feito)** — Paginação na lista de ligas (9 por página), com contador, navegação acessível e preservação da busca.
- **B5 (feito)** — Estado vazio e contador ("12 ligas · página 2 de 3").

Aceite: busca de 3 letras acha a liga (com tolerância a 1 erro); paginação funciona com o filtro ativo. Escudo real depende de B1 e do recorte (C2).
- **B6 (feito)** — Busca de atletas na aba Scout com filtros de liga, posição, modalidade, categoria e verificação; blocos "Como o selo funciona" e "Acessos do módulo" removidos; explicação dos selos virou ícone "i" nos cards e no ranking.
- **B7 (feito)** — Remover a seção de tabelas da aba Ligas. As tabelas ficam só em `/tabelas`.

## Frente C — Equipes: escudo, recorte e tipografia

- **C1** — Definir formatos: escudo **512 × 512** (1:1) e foto de atleta **800 × 1000** (4:5); gerar essas medidas no upload do Payload.
- **C2** — Upload com recorte no cadastro: arrastar e dar zoom dentro de uma moldura 1:1 (escudo) ou 4:5 (atleta), gerando a imagem final antes de enviar. **Decisão pendente:** usar `react-easy-crop` (pequena, recomendada) ou implementar recorte em canvas sem dependência.
- **C3 (parcial)** — Revisar a tipografia das páginas `/equipes` e `/equipes/<slug>`: títulos, cards, elenco, jogos e notícias com os mesmos padrões de `h1/h2`, rótulos e botões do resto do portal.
- **C4 (parcial)** — Mostrar o escudo real na lista, no hero e nos cards; fallback com iniciais e cor do time.
- **C5** — Paginação na lista de equipes (9 por página), combinada com os filtros de liga, categoria e modalidade.
- **C6** — Elenco com foto do atleta quando existir, posições e selo de verificação.

Aceite: escudo nítido no card e no hero; recorte gera imagem no formato certo; lista paginada; nenhuma tela de equipe fora do design.

## Frente D — Navegação: ocultar Agenda e criar Tabelas

- **D1 (feito)** — Ocultar Agenda do menu desktop, do menu de tela cheia e da barra mobile, **sem remover** a rota nem o código. Basta um ponto de configuração para religar depois.
- **D2 (feito)** — Criar `/tabelas/`: lista de campeonatos (competições), cada card com liga, temporada, categoria, modalidade e link para a tabela oficial.
- **D3 (feito)** — Página `/tabelas/<slug>/` com metadados do campeonato e botão "Abrir tabela oficial". Classificação interna fica para uma fase futura.
- **D4 (feito)** — Trocar o item Agenda por Tabelas na barra inferior mobile (ícone de tabela).
- **D5 (feito)** — Campos em `competicoes`: `tabelaUrl`, `logo`, `formato` (`pontos-corridos`, `mata-mata`, `grupos`), `faseAtual`.

Aceite: Agenda some de todos os menus e continua acessível por URL; Tabelas lista campeonatos com paginação; cada campeonato abre a tabela oficial.

## Frente E — Campeonatos: preparação da gestão

- **E1** — Evoluir `competicoes` com regulamento, formato, fase atual, logo e tabela (base para classificação futura).
- **E2** — Permissões: admin de liga gerencia campeonatos da própria liga; superadmin tudo; scout apenas lê.
- **E3** — Preparar o grupo "Campeonatos" no admin e o esqueleto de uma tela de gestão no portal (sem classificação ainda).
- **E4** — Seed de um campeonato de demonstração com tabela oficial.

Aceite: admin de liga cria/edita campeonato da sua liga; estrutura pronta para receber jogos, grupos e classificação.

## Frente F — Auditoria geral e qualidade

- **F1** — Páginas 404 e 500 próprias no portal e no Astro.
- **F2** — Metadados por página (título, descrição, Open Graph) e `sitemap.xml`/`robots.txt`.
- **F3** — Checklist de tipografia aplicado a cada página: home, notícias, matéria, ligas, liga, equipes, equipe, scout, ranking, destaques, atleta, painel, estatísticas, revisão, liga (gestão), mercado, entrar, cadastro.
- **F4** — Mobile: barra inferior do portal, tabelas com rolagem, formulários empilhados, alvos de toque de 44 px.
- **F5** — Acessibilidade: contraste, foco visível, `aria` em menus e diálogos, `alt` em todas as imagens.
- **F6** — Imagens: WebP/AVIF, `sizes`, `loading=lazy` e dimensões explícitas.
- **F7** — Componente único de paginação reutilizado no Astro e no portal.
- **F8** — Traduzir o admin do Payload para pt-BR (rótulos como "Create New", "Save").

Aceite: todas as páginas passam no checklist; nenhum texto em inglês no admin; navegação por teclado funciona.

## O que também ficou de fora (backlog futuro)

1. Página da liga mostrando equipes e notícias, além da tabela.
2. Perfil público com histórico de equipes do atleta.
3. "Seguir time" (favorito), como já existe para liga.
4. Busca global (atletas, equipes, ligas, notícias).
5. E-mail transacional do convite (hoje só notificação interna).
6. Denúncia de perfil e fila de moderação.
7. Limite de taxa em curtidas, convites e cadastro.
8. Migrações versionadas e PostgreSQL (hoje push no SQLite).
9. Testes automatizados de permissão e de interface.
10. Páginas de privacidade/termos e fluxo LGPD para menores.
11. Observabilidade (logs, erros, métricas) e backup.
12. Imagem Open Graph dinâmica para compartilhamento.

## Ordem recomendada

1. **A2–A4** (formulários e tabelas) — corrige o que mais aparece no uso diário.
2. **D1–D4** (Agenda → Tabelas) — mudança de navegação visível e barata.
3. **B1–B5** (ligas com escudo, busca e paginação).
4. **C1–C6** (equipes, escudo e recorte) — depende da decisão do recorte.
5. **E1–E4** (campeonatos).
6. **F1–F8** (auditoria, 404, meta, mobile, a11y).

## Decisões pendentes

- Biblioteca de recorte (`react-easy-crop`) ou canvas próprio.
- Paginação de 9 itens por página em ligas e equipes (ajustável).
- Tabelas: link oficial por campeonato agora, classificação interna depois.
- Onde o escudo é enviado: admin do Payload ou portal do admin de liga (recomendado: portal).