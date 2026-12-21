import Link from 'next/link';
import { redirect } from 'next/navigation';
import { sessaoAtual } from '../../../lib/sessao';
import { carregarContextoDaLiga, ehAdminDeLiga, type UsuarioDeLiga } from '../../../lib/liga-admin';
import { dataCurta } from '../../../lib/formato';
import {
  aplicarSeloDaLiga,
  aprovarSolicitacao,
  convidarAtleta,
  encerrarVinculo,
  recusarSolicitacao,
  removerSeloDaLiga,
} from '../acoes-liga';

export const dynamic = 'force-dynamic';

export default async function GestaoDaLiga({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { payload, usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');
  if (!ehAdminDeLiga(usuario)) redirect('/painel');

  const { ok, erro } = await searchParams;
  const contexto = await carregarContextoDaLiga(payload, usuario as unknown as UsuarioDeLiga);
  const superadmin = usuario.papel === 'superadmin';

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Gestão da liga</span></p>
      <h1>Gestão</h1>
      <p className="subtitulo">
        {contexto.ligas.length > 0
          ? contexto.ligas.map(liga => liga.nome).join(' · ')
          : 'Nenhuma liga vinculada à sua conta.'}
        {superadmin ? ' · visão de superadministrador' : ''}
      </p>

      {ok ? <p className="aviso aviso-ok">{ok}</p> : null}
      {erro ? <p className="aviso aviso-erro">{erro}</p> : null}

      <p className="vazio" style={{ marginTop: 8 }}>
        <Link className="acao pequena" href="/liga/campeonatos">Gerenciar campeonatos e resultados</Link>
      </p>

      {contexto.ligas.length === 0 ? (
        <div className="cartao">
          <h2>Sem liga vinculada</h2>
          <p className="vazio">
            Peça ao superadministrador para vincular sua conta a uma liga em <strong>Usuários</strong>.
          </p>
        </div>
      ) : (
        <>
          <div className="cartao">
            <h2>Solicitações de vínculo</h2>
            {contexto.solicitacoes.length === 0 ? (
              <p className="vazio">Nenhuma solicitação pendente.</p>
            ) : (
              <ul className="lista">
                {contexto.solicitacoes.map(solicitacao => (
                  <li key={solicitacao.id} style={{ display: 'block' }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <strong>{solicitacao.nomeAtleta}</strong>
                      <span className="selo">{solicitacao.nomeEquipe}</span>
                      <span className="selo pendente">Pendente</span>
                      <span className="dica">{dataCurta(solicitacao.solicitadoEm)}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                      <form action={aprovarSolicitacao}>
                        <input type="hidden" name="solicitacao" value={solicitacao.id} />
                        <button className="acao pequena" type="submit">Aprovar</button>
                      </form>
                      <form action={recusarSolicitacao} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <input type="hidden" name="solicitacao" value={solicitacao.id} />
                        <input type="text" name="observacoes" placeholder="Motivo (opcional)" style={{ maxWidth: 260 }} />
                        <button className="acao secundaria pequena" type="submit">Recusar</button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {contexto.equipes.map(equipe => {
            const noElenco = new Set(equipe.elenco.map(atleta => atleta.atletaId));
            const candidatos = contexto.candidatos.filter(candidato => !noElenco.has(candidato.id));

            return (
              <div className="cartao" key={equipe.id}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <h2 className="nome-atleta" style={{ margin: 0 }}>{equipe.nome}</h2>
                  <span className="selo">{equipe.nomeLiga}</span>
                  <span className="selo">{equipe.elenco.length} no elenco</span>
                </div>

                {equipe.elenco.length === 0 ? (
                  <p className="vazio" style={{ marginTop: 12 }}>Elenco vazio.</p>
                ) : (
                  <div className="tabela-rolavel" style={{ marginTop: 12 }}>
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th>Atleta</th>
                        <th>Posições</th>
                        <th>Selo</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {equipe.elenco.map(atleta => (
                        <tr key={atleta.vinculoId}>
                          <td>
                            <strong>{atleta.nome}</strong>
                            {atleta.slug ? (
                              <div className="dica">
                                <Link href={`/atleta/${atleta.slug}`}>perfil público</Link>
                              </div>
                            ) : null}
                          </td>
                          <td>{atleta.posicoes.join(' · ') || '—'}</td>
                          <td>
                            {atleta.verificadoPelaCentral && atleta.verificadoPelaLiga
                              ? 'Central + Liga'
                              : atleta.verificadoPelaLiga
                                ? 'Liga'
                                : atleta.verificadoPelaCentral
                                  ? 'Central'
                                  : 'Sem selo'}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {atleta.verificadoPelaLiga ? (
                                <form action={removerSeloDaLiga}>
                                  <input type="hidden" name="atleta" value={atleta.atletaId} />
                                  <button className="acao secundaria pequena" type="submit">Remover selo</button>
                                </form>
                              ) : (
                                <form action={aplicarSeloDaLiga}>
                                  <input type="hidden" name="atleta" value={atleta.atletaId} />
                                  <button className="acao pequena" type="submit">Verificar pela liga</button>
                                </form>
                              )}
                              <form action={encerrarVinculo}>
                                <input type="hidden" name="vinculo" value={atleta.vinculoId} />
                                <button className="acao secundaria pequena" type="submit">Encerrar vínculo</button>
                              </form>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                )}

                <h2 style={{ marginTop: 18 }}>Convidar atleta</h2>
                {candidatos.length === 0 ? (
                  <p className="vazio">Nenhum atleta verificado disponível para convite.</p>
                ) : (
                  <form action={convidarAtleta}>
                    <input type="hidden" name="equipe" value={equipe.id} />
                    <div className="grade">
                      <div className="campo">
                        <label className="rotulo" htmlFor={`atleta-${equipe.id}`}>Atleta</label>
                        <select id={`atleta-${equipe.id}`} name="atleta" required defaultValue="">
                          <option value="" disabled>Escolha o atleta</option>
                          {candidatos.map(candidato => (
                            <option key={candidato.id} value={candidato.id}>
                              {candidato.nome}{candidato.posicoes.length > 0 ? ` · ${candidato.posicoes.join('/')}` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="campo">
                        <label className="rotulo" htmlFor={`mensagem-${equipe.id}`}>Mensagem (opcional)</label>
                        <input id={`mensagem-${equipe.id}`} name="mensagem" type="text" maxLength={200} />
                      </div>
                    </div>
                    <button className="acao pequena" type="submit">Enviar convite</button>
                  </form>
                )}
              </div>
            );
          })}
        </>
      )}

      <p className="vazio" style={{ marginTop: 20 }}>
        <Link href="/liga/campeonatos">Campeonatos</Link> · <Link href="/painel">Meu painel</Link> · <Link href="/ranking">Ranking</Link>
      </p>
    </>
  );
}