# Permissões

Papéis vivem em `usuarios.papel`. A verificação é centralizada em `cms/lib/access.ts` e aplicada em `access` de cada coleção — não em componentes de tela.

| Papel | Escopo |
| --- | --- |
| `superadmin` | Tudo. Único que altera papéis, flags e aprova reivindicações. |
| `admin-liga` | Dados das ligas listadas em `usuarios.ligas`. |
| `scout` | Revisão de estatística (trilha scout) e leitura do mercado. |
| `atleta` | O próprio perfil, envios, disponibilidade e preferências. |
| `responsavel` | Perfis de menores sob sua guarda e consentimentos. |

## Matriz

| Recurso | Público | Atleta | Responsável | Admin de liga | Scout | Superadmin |
| --- | --- | --- | --- | --- | --- | --- |
| Notícias publicadas | ler | ler | ler | ler | ler | tudo |
| Notícias em rascunho | — | — | — | — | — | tudo |
| Liga (nome, slug, tabela) | ler | ler | ler | editar a própria | ler | tudo |
| Atleta publicado | ler (campos públicos) | editar o próprio | editar tutelado | ler | ler | tudo |
| Atleta privado | — | o próprio | tutelado | vínculo aprovado | — | tudo |
| Reivindicação | — | criar a própria | — | — | — | aprovar/recusar |
| Responsáveis | — | ver o próprio | editar | — | — | tudo |
| Consentimentos | — | ver | criar/revogar | — | — | tudo |
| Disponibilidade | conforme preferência | editar | editar tutelado | ler com autorização | ler | tudo |
| Solicitação de vínculo | — | criar/cancelar a própria | criar p/ tutelado | decidir na própria liga | — | tudo |
| Convite | — | aceitar/recusar | aceitar por menor | criar na própria liga | — | tudo |
| Envio de estatística | selo público | criar/editar antes da revisão | criar p/ tutelado | ler na própria liga | ler | tudo |
| Revisão de estatística | — | ler resultado | ler resultado | revisar trilha `liga` | revisar trilha `scout` | tudo |
| Evidências | — | anexar no próprio envio | anexar p/ tutelado | ler | ler | tudo |
| Mercado de atletas | — | editar a própria preferência | editar tutelado | consultar e convidar | consultar | tudo |
| Contato pessoal | — | ver/editar | ver tutelado | somente com `exibir-contato` | nunca | tudo |
| Notificações | — | as próprias | as próprias | as próprias | as próprias | tudo |
| Modelos de card | — | usar | usar tutelado | usar | usar | editar |
| Curtidas | — | curtir (perfil verificado) | — | — | — | moderar |
| Equipes | ler ativas | ler | ler | criar/editar da própria liga | ler | tudo |
| Vínculos | — | ver o próprio | ver tutelado | criar/encerrar na própria liga | ler | tudo |
| Verificação pela Central | — | — | — | — | — | marcar/revogar |
| Verificação pela liga | — | — | — | marcar com vínculo ativo | — | marcar/revogar |
| Flags | — | — | — | — | — | editar |

## Regras invariantes

1. Atleta nunca aprova estatística própria (`revisoes-de-estatistica` valida no servidor).
2. Admin de liga só decide vínculo/convite de liga que administra.
3. Scout nunca recebe dados de contato, endereço ou documento.
4. Menor de idade exige responsável autorizado e consentimento ativo em qualquer fluxo com escrita pública.
5. Reivindicação aprovada é exclusiva do superadmin e sempre registra autor, data e observação.
6. Nenhum papel que não seja `superadmin` altera `papel` ou `ligas` de outro usuário.
7. Perfil com `visibilidade = privado` não aparece em busca, mercado, ranking ou card.
8. Curtida exige perfil próprio publicado e verificado; não existe like duplicado nem auto-like, e não existe dislike.
9. A verificação tem duas origens: Central (só superadmin) e liga (admin da liga, com vínculo ativo). O booleano `verificado` é derivado e protegido no servidor.
10. A liga só aplica o selo em atleta com vínculo ativo a uma equipe sua.
11. Encerrar o vínculo remove o selo da liga; o selo da Central permanece.
12. `verificado` é derivado e não pode ser editado manualmente.

## Aplicação no código

- `access.read` / `create` / `update` / `delete` por coleção.
- `beforeChange` para regras que dependem do documento anterior (menoridade, versão, autoria).
- Endpoints de cards e fila exigem papel ou segredo de serviço.
- Testes de permissão cobrem cada linha da matriz antes da implantação.