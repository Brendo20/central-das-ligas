# Critérios de aceite

Critérios verificáveis do complemento de requisitos. Cada item deve ser validado em ambiente local antes de homologação.

## 1. Autocadastro de atletas

- [ ] Cadastro pelo superadmin cria conta + perfil, com papel `atleta`.
- [ ] Cadastro pelo admin de liga fica limitado à liga administrada.
- [ ] Cadastro pelo próprio atleta exige flag `autocadastro-atleta` ligada.
- [ ] E-mail de confirmação é criado na caixa de saída e a conta só autentica após confirmação.
- [ ] Criar conta para quem já tem perfil **não** cria perfil duplicado; abre fluxo de reivindicação.
- [ ] Mesmo e-mail, mesmo slug e mesma combinação nome + data de nascimento são bloqueados com mensagem clara.
- [ ] Painel do atleta mostra perfil, vínculos, envios e notificações, apenas do próprio atleta.
- [ ] Solicitação de vínculo registra histórico e fica visível para a liga.
- [ ] Aprovação e recusa exigem admin da liga correta e geram notificação.
- [ ] Histórico lista vínculos anteriores, atuais e recusados com data e responsável.

## 2. Cards exportáveis

- [ ] Exportação `feed` gera PNG de exatamente 1080 × 1350.
- [ ] Exportação `stories` gera PNG de exatamente 1080 × 1920.
- [ ] O card contém foto, nome esportivo, posição, temporada, métricas aplicáveis, identidade da Central das Ligas e origem das estatísticas.
- [ ] QR Code resolve para o perfil público correto.
- [ ] Competição e temporada são selecionáveis e refletem nos dados.
- [ ] Estatística verificada usa selo próprio; dado autodeclarado vem marcado como tal.
- [ ] Nome com 60 caracteres não estoura o card (truncamento com reticências e teste visual).
- [ ] Foto com proporção inesperada é recortada sem distorção.
- [ ] Campo oculto por privacidade não aparece em nenhum formato.
- [ ] Atleta com `visibilidade = privado` não gera card público.
- [ ] Card de menor exige flag `cards-de-menores` e consentimento `imagem-e-cards`.

## 3. Autodeclaração e validação de estatísticas

- [ ] Atleta cria envio com métricas, competição e evidência opcional.
- [ ] Envio nasce `pendente` e com selo `autodeclarado`.
- [ ] Revisão pela liga só é aceita por admin da liga do envio.
- [ ] Revisão pelo scout só é aceita por papel `scout`.
- [ ] Revisão grava responsável, data, observações, versão e hash dos dados.
- [ ] Os quatro estados públicos aparecem corretamente (`autodeclarado`, `revisado-pela-liga`, `revisado-pelo-scout`, `revisado-por-ambos`).
- [ ] Rejeição e solicitação de correção mudam o estado operacional e notificam o atleta.
- [ ] Após aprovação, editar o envio cria nova versão e volta a exigir validação.
- [ ] Atleta tentando revisar o próprio envio é bloqueado no servidor.
- [ ] Ranking soma cada envio uma única vez, mesmo com as duas revisões aprovadas.
- [ ] Ranking ignora envios sem revisão aprovada.
- [ ] Evidência por link valida domínio autorizado; arquivo respeita limite de tamanho.

## 4. Mercado de atletas

- [ ] Seção existe dentro do módulo Scout e respeita a flag `mercado-de-atletas`.
- [ ] Atleta adulto liga/desliga interesse em oportunidades a qualquer momento.
- [ ] Preferências guardam modalidades, categorias, posições, cidade/região, dias e períodos.
- [ ] Filtros combinam modalidade, categoria, posição, região, dia e período.
- [ ] Convite exige admin de liga autorizado e aparece como notificação.
- [ ] Contato pessoal não aparece por padrão; só com `exibir-contato = true`.
- [ ] Atleta menor não aparece no mercado, mesmo com interesse marcado.

## 5. Categorias de base e menores

- [ ] Categorias são cadastráveis (base, adulto, master) por modalidade.
- [ ] Modalidades Fut7, campo e futsal são suportadas no perfil e no card.
- [ ] Perfil de menor exige responsável com status `autorizado`.
- [ ] Fluxo de consentimento é versionado e revogável.
- [ ] Revogar `imagem-e-cards` bloqueia novos cards imediatamente.
- [ ] Perfil de menor não publica data de nascimento, endereço ou contato.
- [ ] Convite a menor é encaminhado ao responsável e nunca aceito pelo atleta sozinho.
- [ ] Publicação de perfil de menor exige flag `perfil-de-menores` ligada.
- [ ] Com a flag desligada, perfil de menor permanece privado e fora de busca, ranking e cards.

## 6. Notificações

- [ ] Todo evento da lista cria notificação interna e entrega de e-mail.
- [ ] Entrega repetida para o mesmo evento não duplica e-mail (chave de deduplicação).
- [ ] Falha no provedor incrementa tentativas e agenda nova tentativa com espera crescente.
- [ ] Após o limite de tentativas, a entrega fica `falhou` com erro registrado e visível no painel.
- [ ] O processamento roda assíncrono, sem bloquear a requisição de origem.
- [ ] Trocar o provedor não exige alterar templates (interface única).
- [ ] `RESEND_API_KEY` ausente mantém o adapter local e nenhum e-mail real é enviado.
- [ ] Templates não contêm CPF, endereço completo ou contato de terceiros.
- [ ] Histórico mostra status, tentativas e data de cada entrega.

## 7. Modelo de dados e documentação

- [ ] As 16 entidades do requisito têm coleção correspondente com nome em português.
- [ ] Relações entre atleta, liga, competição, envio e revisão estão íntegras.
- [ ] Especificação anterior permanece válida e não foi substituída.
- [ ] Arquitetura, modelo de dados, permissões, aceite e roadmap atualizados.
- [ ] `npm run build` do portal e verificação de tipos do CMS passam.

## Evidência

Para cada bloco entregue: comandos executados, resultado do build, captura de tela do painel e, quando houver regra de negócio, o teste automatizado correspondente.

## Curtidas, verificação e cards (entregue)

- [x] Like único por atleta; duplicado e auto-like retornam 400.
- [x] Não existe dislike nem remoção de like pelo atleta.
- [x] Perfil sem verificação não curte e não recebe curtida.
- [x] Destaques ordenados por curtidas no portal e na aba Scout.
- [x] Perfil não verificado não aparece em ranking, destaques, card nem perfil público.
- [x] Nome esportivo genérico é recusado no cadastro.
- [x] Card feed em PNG 1080 × 1350.
- [x] Card Stories em PNG 1080 × 1920.
- [x] Card contém nome, posição, temporada, métricas verificadas, origem e QR Code.
- [x] QR Code leva ao perfil público `/atleta/<slug>`.

## Equipes e verificação em duas origens (entregue)

- [x] Equipe tem liga, categoria, modalidade, escudo e cores.
- [x] Solicitação e convite apontam para a equipe real; aprovar cria vínculo.
- [x] Vínculo tem temporada, início, fim e status ativo/encerrado.
- [x] Selo da liga exige vínculo ativo; sem vínculo retorna 400.
- [x] Encerrar vínculo remove o selo da liga e mantém o da Central.
- [x] Perfil público mostra a origem: Central, liga ou ambos.
- [x] `/equipes` lista times com filtros por liga, categoria e modalidade.
- [x] `/equipes/<slug>` mostra elenco, jogos, notícias e tabela.
- [x] Elenco público lista apenas atletas verificados com vínculo ativo.
- [x] Admin de liga aprova vínculo em `/liga` e o atleta entra no elenco.
- [x] Admin de liga aplica o selo da liga e encerra vínculo pelo portal.
- [x] Admin de liga convida atleta com mensagem; atleta aceita no painel.
- [x] Aceite de convite cria vínculo; convite de menor é bloqueado sem responsável.

## Mercado de atletas (entregue)

- [x] Atleta adulto liga/desliga interesse em `/mercado/perfil`.
- [x] Preferências guardam modalidades, categorias, posições, cidade/região e visibilidade.
- [x] Grade de disponibilidade por dia e período, alterável a qualquer momento.
- [x] `/mercado` combina filtros de modalidade, categoria, posição, dia, período e busca.
- [x] Convite por admin de liga com equipe e mensagem.
- [x] Contato pessoal não aparece por padrão.
- [x] Atleta menor não entra no mercado, mesmo com preferência.
- [x] Flag `mercado-de-atletas` desligada bloqueia a lista e o convite.

## Produção (entregue no código)

- [x] `DATABASE_URL` seleciona PostgreSQL; sem ela, SQLite local com `push`.
- [x] `PAYLOAD_PUSH=false` em produção; migrações versionadas em `cms/migrations`.
- [x] Boot em produção falha se faltar segredo forte, HTTPS, banco, cron, storage ou se CORS for curinga.
- [x] Storage S3/R2 ativado por `S3_*`; disco local continua no desenvolvimento.
- [x] `npm run semear` cria flags (desligadas) e superadmin de forma idempotente.
- [x] `GET/POST /api/cron` e `npm run fila` processam a fila; segredo inválido retorna 401.
- [x] `/api/saude` retorna banco, mídia, usuários, e-mails pendentes e latência.
- [x] Erros 5xx vão para **Registros de erro** com rota, stack e contexto; 401/403 não entram e não duplicam.
- [x] Limite de login: 10 tentativas/min por IP retorna 429 na 11ª.
- [x] Limite em cadastro, recuperação de senha, curtidas e cards.
- [x] Cabeçalhos `nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` e HSTS em produção.
- [x] `npm test` cobre 36 verificações de regra, ambiente, segurança e limite.

## Lançamento editorial (entregue)

- [x] `/termos/`, `/privacidade/` e `/cookies/` publicados, com dados por ambiente.
- [x] Rodapé institucional linkando as três páginas em todo o portal.
- [x] 404 própria com `noindex`.
- [x] `sitemap.xml` com notícias, ligas, equipes, tabelas e páginas fixas.
- [x] `robots.txt` público; `robots.ts` do CMS bloqueia admin/API e libera `/atleta/`.
- [x] `canonical`, Open Graph, Twitter Card e `theme-color` em todas as páginas.
- [x] JSON-LD `NewsArticle` nas matérias, com escape seguro de `<`.
- [x] Favicon, imagem OG 1200×630 e link “Pular para o conteúdo”.

## Campeonatos (entregue)

- [x] Campeonato escolhe entre tabela no sistema e tabela externa.
- [x] Admin de liga só gerencia campeonatos das próprias ligas; superadmin vê todos.
- [x] Criação de campeonato com liga, temporada, modalidade, formato, fonte e pontuação.
- [x] Grupos com nome e equipes da liga (adicionar, salvar equipes e remover).
- [x] Jogos com rodada, fase, grupo, mandante/visitante reais, data, local e status.
- [x] Lançamento de placar e W.O. pela tela da liga; jogo cancelado sai da tabela.
- [x] Classificação calculada apenas com jogos encerrados.
- [x] Pontuação configurável e desempate por vitórias, saldo, gols pró e confronto direto.
- [x] Tabela por grupo no formato grupos; mata-mata lista confrontos por fase.
- [x] Portal mostra classificação e jogos quando a fonte é o sistema.
- [x] Portal mantém o botão para a tabela oficial quando a fonte é externa.
- [x] `/liga` ganhou atalho para a gestão de campeonatos.
- [x] `npm test` cobre 11 verificações do motor de classificação.

## Súmula digital (entregue)

- [x] Uma súmula por jogo, com rascunho e publicação.
- [x] Arbitragem, tempos de jogo e acréscimos.
- [x] Escalação das duas equipes com número, titular, capitão, gols, assistências e cartões amarelo/vermelho/azul.
- [x] Minutos de entrada/saída por jogador.
- [x] Faltas acumuladas e pedidos de tempo por período.
- [x] Técnico e capitão por equipe.
- [x] Registros da arbitragem.
- [x] Jogador só entra na escalação se tiver vínculo ativo com a equipe.
- [x] Mesmo atleta não aparece nas duas escalações.
- [x] Placar do campeonato continua manual; a tela avisa quando a soma de gols diverge.
- [x] Versão A4 para impressão no layout da súmula.
- [x] Atleta com um único vínculo ativo por liga/temporada; várias ligas permitidas.

## Ligas no CMS e homologação (entregue)

- [x] Aba Ligas, página da liga e Minha Liga vêm do CMS (`/api/portal/ligas`), sem select fixo de ligas.
- [x] Liga tem cidade, escudo, cor e descrição editáveis no admin.
- [x] Página da liga lista equipes ativas, campeonatos/tabelas e notícias (por liga ou por equipe).
- [x] `noticias.ligas` é relacionamento com `ligas`.
- [x] Favorita no cabeçalho e no Minha Liga usam os slugs do CMS.
- [x] Sitemap inclui as ligas do CMS.
- [x] Migração PostgreSQL inicial versionada (`cms/migrations`) aplicada e testada com seed.
- [x] Seed cria/verifica o superadmin (`_verified`) sem alterar senha de usuário existente.
- [x] Dockerfiles do CMS e do portal; compose com PostgreSQL, CMS e portal.
- [x] Portal faz o build no start usando `CMS_URL` interno e `PUBLIC_CMS_URL` para o navegador.
- [x] Compose validado na prática: health do CMS, login do admin, criação de liga e rebuild do portal.
- [x] Guia de homologação (`docs/homologacao.md`), env de exemplo e script de atualização.