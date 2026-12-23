# Modelo de dados

Convenções herdadas do repositório: slugs em português, minúsculos, plural e com hífens; nomes de campo em português com hífen; relação sempre explícita (`relationTo`). Todas as coleções usam os campos padrão do Payload (`id`, `createdAt`, `updatedAt`).

## Correspondência com os requisitos

| Requisito | Coleção | Observação |
| --- | --- | --- |
| `athlete_accounts` | `usuarios` + `atletas` | Conta autenticável separada do perfil esportivo. |
| `athlete_profile_claims` | `reivindicacoes-de-perfil` | Reivindicação de perfil preexistente. |
| `athlete_guardians` | `responsaveis` | Responsável legal de atleta menor. |
| `athlete_consents` | `consentimentos` | Consentimento versionado e revogável. |
| `athlete_availabilities` | `disponibilidades` | Dia da semana + período. |
| `athlete_preferences` | `preferencias` | Interesse, modalidades, posições, região e privacidade. |
| `league_join_requests` | `solicitacoes-de-vinculo` | Pedido do atleta à liga/equipe. |
| `athlete_invitations` | `convites` | Convite de liga autorizada ao atleta. |
| `stat_submissions` | `envios-de-estatistica` | Métricas autodeclaradas por partida/competição. |
| `stat_reviews` | `revisoes-de-estatistica` | Revisão da liga ou do scout. |
| `stat_evidences` | `evidencias` | Súmula, arquivo ou link autorizado. |
| `notifications` | `notificacoes` | Caixa interna por usuário. |
| `notification_deliveries` | `entregas-de-notificacao` | Uma entrega por canal. |
| `email_outbox` | `caixa-de-saida-de-email` | Fila transacional com deduplicação. |
| `card_templates` | `modelos-de-card` | Formato, dimensões e identidade. |
| `feature_flags` | `sinalizadores` | Chave, descrição, ativo e escopo. |
| — (extra) | `curtidas` | Like único por par atleta/atleta, sem dislike. |
| — (extra) | `equipes` | Time com liga, categoria, escudo e cores. |
| — (extra) | `vinculos` | Vínculo ativo/encerrado do atleta com a equipe. |

Coleções de apoio criadas porque os requisitos as pressupõem: `ligas` (destino de vínculos e revisões), `competicoes` (competição + temporada), `categorias` (base, adulto e master por modalidade), `jogos` e `midia`.

## Entidades e campos principais

### `usuarios` (auth)

| Campo | Tipo | Regra |
| --- | --- | --- |
| `nome` | texto | Obrigatório. |
| `papel` | select | `superadmin`, `admin-liga`, `scout`, `atleta`, `responsavel`. |
| `ligas` | relação `ligas[]` | Obrigatório para `admin-liga`. |
| `email` | e-mail | Único, verificado no cadastro. |

### `atletas`

| Campo | Tipo | Regra |
| --- | --- | --- |
| `usuario` | relação `usuarios` | Único; nulo enquanto o perfil é reivindicável. |
| `slug` | texto | Único, apenas `[a-z0-9-]`. |
| `nomeEsportivo` | texto | Obrigatório, 2 a 60 caracteres. |
| `nomeCompleto` | texto | Obrigatório, nunca público. |
| `dataNascimento` | data | Define menoridade. |
| `modalidade` | select | `fut7`, `campo`, `futsal`. |
| `categoria` | relação `categorias` | Precisa ser compatível com a idade. |
| `posicoes` | select[] | Posições da modalidade. |
| `foto` | relação `midia` | Opcional. |
| `visibilidade` | select | `publico`, `ligas-autorizadas`, `privado`. |
| `reivindicado` | booleano | Só vira `true` por reivindicação aprovada. |
| `verificado` | booleano | Derivado: verdadeiro quando a Central ou a liga validam. |
| `verificadoPelaCentral` | booleano | Selo da Central, exclusivo do superadmin. |
| `verificadoPelaLiga` | booleano | Selo da liga; exige vínculo ativo com equipe da liga. |
| `ligaVerificadora` | relação `ligas` | Liga que aplicou o selo, preenchida automaticamente. |
| `verificadoEm` / `verificadoPor` | data / relação | Auditoria do selo da Central. |
| `verificadoPelaLigaEm` / `verificadoPelaLigaPor` | data / relação | Auditoria do selo da liga. |

Invariantes:

- Menor de 18 anos exige `responsaveis` com status `autorizado` e `consentimentos` ativos para publicar.
- `publicado` só é aceito com a flag `perfil-de-menores` ligada, quando menor.
- `nomeCompleto` e data de nascimento nunca aparecem em payload público.

### `reivindicacoes-de-perfil`

`atleta`, `solicitante` (usuarios), `evidencia`, `status` (`pendente`, `em-analise`, `aprovada`, `recusada`), `revisadoPor`, `revisadoEm`, `observacoes`.

Regra: ao aprovar, o perfil recebe `usuario` e `reivindicado = true`, a conta antiga é preservada como histórico e o evento gera notificação.

### `responsaveis`

`atleta`, `usuario`, `parentesco`, `status` (`pendente`, `autorizado`, `revogado`), `autorizadoEm`, `documentoVerificado` (booleano, sem armazenar o documento).

### `consentimentos`

`atleta`, `responsavel`, `tipo` (`publicacao-perfil`, `imagem-e-cards`, `disponibilidade`, `contato`), `versaoDoTermo`, `status` (`concedido`, `revogado`), `concedidoEm`, `revogadoEm`, `origem`.

Todo consentimento é versionado. Revogar invalida cards e publicação imediatamente.

### `disponibilidades`

`atleta`, `diaDaSemana` (`segunda`…`domingo`), `periodo` (`manha`, `tarde`, `noite`), `ativo`.

Índice lógico: um registro por atleta/dia/período.

### `preferencias`

`atleta` (único), `interesseEmOportunidades`, `modalidades[]`, `categorias[]`, `posicoes[]`, `cidade`, `regiao`, `visibilidade` (`publico`, `ligas-autorizadas`, `privado`), `exibirContato` (padrão `false`).

Regra: `interesseEmOportunidades` só é aceito para maiores de 18 anos.

### `solicitacoes-de-vinculo`

`atleta`, `liga`, `equipe` (relação `equipes`), `status` (`pendente`, `aprovada`, `recusada`, `cancelada`), `solicitadoEm`, `decididoPor`, `decididoEm`, `observacoes`, `historico[]` (status, data, autor).

Regra: aprovar cria o registro em `vinculos`, que passa a valer para verificação pela liga.

### `vinculos`

`atleta`, `equipe`, `liga` (derivada), `conta`, `temporada`, `status` (`ativo`, `encerrado`), `inicio`, `fim`, `aprovadoPor`, `aprovadoEm`, `origem` (`solicitacao`, `convite`, `importado`).

Regras:

- Um vínculo ativo por atleta/equipe/temporada.
- Encerrar o vínculo rebaixa o selo daquela liga, mantendo o da Central.
- O vínculo alimenta o elenco público da equipe.

### `equipes`

`nome`, `slug` único, `liga`, `categoria`, `modalidade`, `escudo`, `cores` (primária/secundária), `cidade`, `regiao`, `tabelaUrl`, `ativo`, `ficticia`. A página pública lista elenco, jogos, notícias e tabela.

### `convites`

`atleta`, `liga`, `equipe`, `mensagem`, `status` (`enviado`, `aceito`, `recusado`, `expirado`), `expiraEm`, `enviadoPor`, `encaminhadoAoResponsavel` (booleano).

### `envios-de-estatistica`

`atleta`, `liga`, `competicao`, `partida` (texto), `temporada`, `metricas` (grupo: jogos, gols, assistencias, defesas, cartoesAmarelos, cartoesVermelhos), `autodeclarado` (sempre `true`), `statusOperacional` (`pendente`, `em-analise`, `aprovado`, `rejeitado`, `correcao-solicitada`), `selo` (derivado), `versao` (inteiro). As evidências ficam na coleção `evidencias`, ligadas ao envio.

Regra: o envio nunca é editado após revisão. Correção cria `versao + 1` e reabre a validação.

### `revisoes-de-estatistica`

`envio`, `revisor` (usuarios), `trilha` (`liga`, `scout`), `decisao` (`aprovado`, `rejeitado`, `correcao-solicitada`), `observacoes`, `revisadoEm`, `versaoDosDados`, `hashDosDados`.

Regras:

- `revisor` não pode ser o usuário dono do perfil.
- `trilha = liga` exige vínculo do revisor com a liga do envio.
- Uma revisão por trilha e por versão.

### `evidencias`

`envio`, `tipo` (`sumula`, `video`, `link`), `url`, `arquivo` (midia), `status` (`pendente`, `aceita`, `recusada`).

### `notificacoes`

`usuario`, `evento`, `titulo`, `corpo`, `referencia` (relação polimórfica), `lidaEm`.

### `entregas-de-notificacao`

`notificacao`, `canal` (`interno`, `email`), `status` (`pendente`, `enviada`, `falhou`), `tentativas`, `erro`, `enviadaEm`, `chaveDeIdempotencia` (único).

### `caixa-de-saida-de-email`

`para`, `assunto`, `html`, `modelo`, `status` (`pendente`, `enviando`, `enviado`, `falhou`, `cancelado`), `tentativas`, `proximaTentativa`, `erro`, `provedor`, `chaveDeDeduplicacao` (único), `enviadoEm`.

### `modelos-de-card`

`nome`, `slug`, `formato` (`feed`, `stories`), `largura` e `altura` derivadas do formato (1080×1350, 1080×1920), `cores`, `identidade`, `origemDasEstatisticas`, `ativo`, `permiteMenores`.

### `sinalizadores`

`chave` (único), `descricao`, `ativo` (padrão `false`), `escopo` (`global`, `liga`), `liga`.

### `curtidas`

`quem` (atleta que curtiu), `alvo` (atleta curtido). Um par único, sem dislike e sem remoção pelo atleta. Só perfis publicados e verificados podem curtir e ser curtidos.

### `categorias`

`nome`, `slug`, `modalidade`, `tipo` (`base`, `adulto`, `master`), `idadeMinima`, `idadeMaxima`, `ativo`.

### `ligas`

`nome`, `slug`, `cidade`, `escudo` (mídia), `cor` (hex para o fundo do escudo),
`tabelaUrl`, `descricao`, `ficticia`, `contatoPublico`.

As páginas públicas `/ligas/`, `/ligas/<slug>/` e `/minha-liga/` vêm de
`GET /api/portal/ligas` e `GET /api/portal/ligas/:slug`. A página da liga reúne
equipes ativas, campeonatos/tabelas e notícias ligadas à liga ou às suas equipes.

Em `noticias`, o campo `ligas[]` é um **relacionamento** com `ligas` (substituiu
o select fixo de demonstração); `equipes[]` continua sendo relacionamento com
`equipes` e também alimenta a página da liga.

### `competicoes`

Campeonato e temporada. Campos:

- `nome`, `slug` único, `liga`, `modalidade`, `categoria`, `temporada`, `ativa`.
- `tabelaFonte`: `sistema` (classificação calculada) ou `externa` (link oficial). Padrão `externa`.
- `tabelaUrl`: link oficial; obrigatório quando a fonte é externa e opcional como complemento no modo sistema.
- `formato`: `pontos-corridos`, `grupos` (grupos + mata-mata) ou `mata-mata`.
- `pontuacao`: grupo com `vitoria` (3), `empate` (1) e `derrota` (0), configurável.
- `criteriosDeDesempate`: lista ordenada entre `vitorias`, `saldo-gols`, `gols-pro`, `menos-derrotas` e `confronto-direto`.
- `grupos`: lista de `{ nome, equipes[] }` usada no formato de grupos.
- `faseAtual`, `descricao`, `logo`.

### `jogos`

Agenda e resultado. Campos:

- `descricao`, `liga`, `competicao` (opcional nos jogos antigos), `rodada`, `fase`, `grupo`.
- `mandante`/`visitante` (texto de exibição) e `equipeMandante`/`equipeVisitante` (relação real).
- `dataHora`, `local`.
- `status`: `agendado`, `encerrado` ou `cancelado`.
- `placarMandante`, `placarVisitante` e `vencedorPorWo` (`mandante`/`visitante`). W.O. vale 3×0.

### `sumulas`

Uma súmula por jogo (`jogo` único, validado no servidor). Campos:

- `jogo`, `liga` e `competicao` derivados do jogo.
- `arbitragem`: árbitro, auxiliares e mesário.
- `tempos`: início/fim do 1º e 2º tempo e acréscimos.
- `mandante` e `visitante`, cada um com:
  - `equipe`, `tecnico`, `capitao`;
  - `jogadores[]`: atleta, número, titular, capitão, gols, assistências, cartões amarelo/vermelho/azul e minutos de entrada/saída;
  - `faltas` por período e `pedidosDeTempo` por período.
- `observacoes` (registros da arbitragem).
- `status`: `rascunho` ou `publicada`, com autor e data da publicação.

Validações:

1. O jogo precisa ter equipes reais vinculadas.
2. Na criação, todo jogador precisa ter vínculo ativo com a respectiva equipe.
3. O mesmo atleta não pode estar nas duas escalações.
4. Um atleta só pode ter **um vínculo ativo por liga e temporada**; várias ligas continuam permitidas.
5. O placar do jogo **não** é recalculado pela súmula; a tela apenas compara e avisa em caso de divergência.

### Regra de classificação

`cms/lib/classificacao.ts` calcula a tabela apenas com jogos `encerrados` que tenham as duas equipes reais:

1. Vitória soma `pontuacao.vitoria`, empate `pontuacao.empate` e derrota `pontuacao.derrota`.
2. Gols pró/contra e saldo vêm do placar (ou 3×0 no W.O.).
3. Desempate na ordem configurada; `confronto-direto` considera somente os jogos entre as equipes empatadas em pontos.
4. Último critério é o nome, para a ordenação ser determinística.
5. `aproveitamento` = pontos ÷ (jogos × pontos de vitória), em %.

No formato de grupos, cada grupo tem sua própria tabela, alimentada pelos jogos cujo `grupo` coincide com o nome. No mata-mata não há tabela por pontos: o portal lista os confrontos e resultados por fase.

## Estados públicos das estatísticas

| Situação | `selo` |
| --- | --- |
| Nenhuma revisão aprovada | `autodeclarado` |
| Apenas liga aprovou | `revisado-pela-liga` |
| Apenas scout aprovou | `revisado-pelo-scout` |
| Ambas aprovaram | `revisado-por-ambos` |
| Rejeitada ou correção pendente | `em-revisao` (não entra em ranking) |

O ranking consolida **um** registro por envio e versão, escolhendo a revisão mais forte (ambas > scout > liga). Revisões das duas trilhas nunca somam métricas.

## Histórico

- `solicitacoes-de-vinculo.historico` guarda transições de status.
- `envios-de-estatistica.versao` + `revisoes-de-estatistica.versao-dos-dados` formam a trilha de auditoria.
- `entregas-de-notificacao` e `caixa-de-saida-de-email` formam o histórico de entrega.