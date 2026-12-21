# Primeiro recorte

A home tem três manchetes com foto. No desktop, duas ficam empilhadas ao lado da principal. No celular, as três aparecem em sequência. As últimas notícias incluem exemplos com e sem foto.

Cada matéria tem rota própria, identificação de conteúdo fictício e link de volta à home.

A próxima etapa inclui ligas, favorita, tabelas externas e agenda com próximos jogos. A integração com Payload fica para depois da validação visual.

## Ligas, favorita e agenda

- Ligas abre páginas com notícias vinculadas e tabela externa quando cadastrada.
- Minha Liga permite escolher e trocar a favorita, preservada neste navegador.
- Agenda exibe apenas próximos jogos, com busca textual e filtro pesquisável por liga. A lista de ligas também tem busca textual.
- Menu inferior tem Início, Minha Liga, Ligas, Agenda e Menu. O menu de tela cheia reúne também Notícias e Tabelas.
- Jogos e liga de demonstração são identificados como fictícios.


## Modelo editorial do Payload

| Cadastro | Campos |
| --- | --- |
| Notícias | Título, slug único, corpo, foto de capa opcional, ligas relacionadas, data de publicação e posição opcional de destaque de 1 a 3. |
| Ligas | Nome, slug único e URL opcional da tabela oficial. |
| Jogos | Liga, mandante, visitante, data e hora e local. |
| Mídia | Arquivo de imagem e texto alternativo. |

O editor pode salvar notícias como rascunho. A home e as páginas das ligas exibem apenas matérias publicadas. Cada posição de destaque aceita uma matéria publicada com foto. As demais matérias aparecem por data de publicação.

O cadastro da liga valida URLs HTTP e HTTPS. Quando há URL, o botão Ver tabela abre a fonte oficial em outra aba. A favorita continua salva no navegador pelo slug da liga.

A Agenda lista partidas futuras em ordem cronológica, com horários exibidos no fuso de São Paulo. A busca por texto e o filtro por liga podem ser usados juntos.

### Aceite da integração local

- Publicar uma matéria com foto e conferir a home, a rota da matéria e a página da liga vinculada.
- Conferir que uma matéria em rascunho fica fora do portal público.
- Cadastrar uma liga com tabela externa e conferir o botão na página da liga.
- Cadastrar um jogo futuro e conferir sua exibição e seus filtros na Agenda.
- Validar com banco e mídia locais antes de preparar a implantação.

## Identidade

O portal se chama Central das Ligas. O domínio planejado é centraldasligas.com.br.

## Complemento de requisitos funcionais

Os requisitos abaixo somam-se ao recorte editorial. Nada do que já foi definido acima é substituído. Detalhamento em [arquitetura](arquitetura.md), [modelo de dados](modelo-de-dados.md), [permissões](permissoes.md), [critérios de aceite](criterios-de-aceite.md) e [roadmap](roadmap.md).

### Autocadastro de atletas

Atletas são cadastrados pelo superadministrador, pelo administrador de liga ou pelo próprio atleta. O cadastro inclui autenticação, confirmação de e-mail, reivindicação de perfis existentes com validação, bloqueio de duplicidade, painel individual, solicitação de vínculo com liga e equipe, decisão da liga e histórico de vínculos. Criar conta para quem já tem perfil abre reivindicação e nunca gera perfil duplicado.

### Cards exportáveis

Geração e download de cards em PNG, em 1080 × 1350 (feed) e 1080 × 1920 (Stories), com foto, nome esportivo, posição, temporada, métricas aplicáveis, identidade da Central das Ligas, origem das estatísticas e QR Code para o perfil público. A competição ou temporada é selecionável. Estatística verificada tem precedência e dado autodeclarado é identificado. A privacidade é aplicada antes da renderização.

### Curtidas e destaques

Atletas verificados recebem curtidas de outros atletas verificados. Existe apenas like: não há dislike. A seção "Os mais curtidos" ordena os cards por quantidade de curtidas no portal do atleta e na aba Scout do portal público. Cada conta curte um perfil uma única vez e não pode curtir o próprio perfil.

### Verificação de perfis

Para evitar perfis falsos ou genéricos, o perfil só aparece em ranking, destaques, cards e perfil público depois de publicado e verificado. A verificação tem duas origens: pela Central (superadministrador) e pela liga (administrador da liga, com vínculo ativo do atleta a uma equipe). O perfil pode exibir selo da liga, da Central ou de ambos. Nomes genéricos, numéricos ou repetitivos são recusados, a conta exige e-mail confirmado e a deduplicação cobre e-mail, slug, vínculo de conta e o par nome completo + data de nascimento.

### Equipes

Times são cadastrados com liga, categoria, modalidade, escudo, cores e tabela. O atleta se vincula a uma equipe; a liga aprova o vínculo e o time passa a ter elenco, jogos, notícias e tabela em página própria. Encerrar o vínculo encerra também o selo daquela liga.

### Autodeclaração e validação de estatísticas

O atleta informa estatísticas por partida e competição. A revisão tem duas trilhas independentes: liga responsável e equipe de scout. Os selos públicos são autodeclarado, revisado pela liga, revisado pelo scout e revisado por ambos; os estados operacionais são pendência, rejeição e solicitação de correção. Cada revisão registra responsável, data, observações e versão. Alterações posteriores exigem nova validação. O atleta não valida as próprias estatísticas. O ranking usa dados verificados, sem duplicar envios confirmados pelas duas trilhas, e aceita evidências como súmulas e links autorizados.

### Mercado de atletas

Seção dentro do módulo Scout. Atletas adultos informam interesse, modalidades, categorias, posições, cidade ou região, disponibilidade por dia da semana e por período. Administradores de liga autorizados pesquisam com filtros e enviam convites. O atleta altera a disponibilidade a qualquer momento. Contato pessoal não é exposto por padrão.

### Categorias de base

Categorias são configuráveis (base, adulto, master) para Fut7, campo e futsal. Menores exigem vínculo com responsável legal, consentimento e autorização, restrição de dados pessoais, proteção de disponibilidade e localização, convites encaminhados ao responsável por organização verificada, restrição de imagem e cards, e visibilidade configurável. A publicação de perfis de menores permanece sob feature flag até validação dos fluxos de proteção e conformidade.

### Notificações

Módulo centralizado de notificações internas e por e-mail, com Resend atrás de interface abstrata. Eventos: cadastro, solicitação de vínculo, aprovação ou recusa, convite, reivindicação, solicitação de revisão e decisão de estatística. Processamento assíncrono, retentativa, deduplicação, templates e histórico de entrega. Credenciais ficam fora do código e nenhum dado pessoal desnecessário vai na mensagem.

### Modelo de dados complementar

As entidades `athlete_accounts`, `athlete_profile_claims`, `athlete_guardians`, `athlete_consents`, `athlete_availabilities`, `athlete_preferences`, `league_join_requests`, `athlete_invitations`, `stat_submissions`, `stat_reviews`, `stat_evidences`, `notifications`, `notification_deliveries`, `email_outbox`, `card_templates` e `feature_flags` foram avaliadas e mapeadas para coleções em português, seguindo a convenção do repositório. O mapeamento e as relações estão em [modelo de dados](modelo-de-dados.md).
