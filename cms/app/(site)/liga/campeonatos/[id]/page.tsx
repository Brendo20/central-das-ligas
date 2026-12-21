import Link from 'next/link';
import { redirect } from 'next/navigation';
import { sessaoAtual } from '../../../../../lib/sessao';
import { ehAdminDeLiga, type UsuarioDeLiga } from '../../../../../lib/liga-admin';
import { carregarCampeonatoParaGestao } from '../../../../../lib/campeonatos';
import { ROTULOS_DE_FASE } from '../../../../../collections/jogos';
import type { JogoPublico } from '../../../../../lib/competicao-publica';
import type { LinhaDaClassificacao } from '../../../../../lib/classificacao';
import {
  adicionarGrupo,
  atualizarCampeonato,
  atualizarResultado,
  cancelarJogo,
  criarJogo,
  reabrirJogo,
  removerGrupo,
  salvarEquipesDoGrupo,
} from '../../../acoes-campeonatos';

export const dynamic = 'force-dynamic';

const ROTULOS_DE_FORMATO: Record<string, string> = {
  'pontos-corridos': 'Pontos corridos',
  'mata-mata': 'Mata-mata',
  grupos: 'Grupos + mata-mata',
};

const dataEHora = (iso: string | null): string => {
  if (!iso) return 'Data a definir';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return 'Data a definir';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(data);
};

const paraCampoLocal = (iso: string | null): string => {
  if (!iso) return '';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';
  const pad = (valor: number) => String(valor).padStart(2, '0');
  return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}T${pad(data.getHours())}:${pad(data.getMinutes())}`;
};

function TabelaClassificacao({ linhas, titulo }: { linhas: LinhaDaClassificacao[]; titulo?: string }) {
  return (
    <div style={{ marginTop: 12 }}>
      {titulo ? <h3 style={{ marginBottom: 6 }}>{titulo}</h3> : null}
      {linhas.length === 0 ? (
        <p className="vazio">Sem equipes ou jogos suficientes para calcular a tabela.</p>
      ) : (
        <div className="tabela-rolavel">
          <table className="tabela tabela-classificacao">
            <thead>
              <tr>
                <th>#</th>
                <th>Equipe</th>
                <th>P</th>
                <th>J</th>
                <th>V</th>
                <th>E</th>
                <th>D</th>
                <th>GP</th>
                <th>GC</th>
                <th>SG</th>
                <th>%</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map(linha => (
                <tr key={linha.equipeId}>
                  <td>{linha.posicao}</td>
                  <td><strong>{linha.nome}</strong></td>
                  <td><strong>{linha.pontos}</strong></td>
                  <td>{linha.jogos}</td>
                  <td>{linha.vitorias}</td>
                  <td>{linha.empates}</td>
                  <td>{linha.derrotas}</td>
                  <td>{linha.golsPro}</td>
                  <td>{linha.golsContra}</td>
                  <td>{linha.saldo > 0 ? `+${linha.saldo}` : linha.saldo}</td>
                  <td>{linha.aproveitamento.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function LinhaDoJogo({
  jogo,
  campeonatoId,
  superadmin,
}: {
  jogo: JogoPublico;
  campeonatoId: number;
  superadmin: boolean;
}) {
  return (
    <tr>
      <td>{dataEHora(jogo.dataHora)}</td>
      <td>
        {jogo.rodada ? `Rodada ${jogo.rodada}` : ROTULOS_DE_FASE[jogo.fase ?? ''] ?? '—'}
        {jogo.grupo ? ` · ${jogo.grupo}` : ''}
      </td>
      <td><strong>{jogo.mandante}</strong> × <strong>{jogo.visitante}</strong></td>
      <td>
        {jogo.status === 'encerrado'
          ? jogo.vencedorPorWo
            ? `W.O. (${jogo.vencedorPorWo === 'mandante' ? jogo.mandante : jogo.visitante})`
            : `${jogo.golsMandante ?? 0} × ${jogo.golsVisitante ?? 0}`
          : jogo.status === 'cancelado'
            ? 'Cancelado'
            : 'Agendado'}
      </td>
      <td>
        <form action={atualizarResultado} className="resultado-form">
          <input type="hidden" name="id" value={campeonatoId} />
          <input type="hidden" name="jogo" value={jogo.id} />
          <select name="status" defaultValue={jogo.status} aria-label="Status do jogo">
            <option value="agendado">Agendado</option>
            <option value="encerrado">Encerrado</option>
          </select>
          <input
            className="placar"
            name="placarMandante"
            type="number"
            min={0}
            placeholder="0"
            defaultValue={jogo.golsMandante ?? ''}
            aria-label={`Gols de ${jogo.mandante}`}
          />
          <span aria-hidden="true">×</span>
          <input
            className="placar"
            name="placarVisitante"
            type="number"
            min={0}
            placeholder="0"
            defaultValue={jogo.golsVisitante ?? ''}
            aria-label={`Gols de ${jogo.visitante}`}
          />
          <select name="wo" defaultValue={jogo.vencedorPorWo ?? ''} aria-label="Vencedor por W.O.">
            <option value="">Sem W.O.</option>
            <option value="mandante">W.O. mandante</option>
            <option value="visitante">W.O. visitante</option>
          </select>
          <button className="acao pequena" type="submit">Salvar</button>
        </form>
        <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
          <Link className="acao secundaria pequena" href={`/liga/jogos/${jogo.id}/sumula`}>Súmula</Link>
          {jogo.status !== 'cancelado' ? (
            <form action={cancelarJogo}>
              <input type="hidden" name="id" value={campeonatoId} />
              <input type="hidden" name="jogo" value={jogo.id} />
              <button className="acao secundaria pequena" type="submit">Cancelar</button>
            </form>
          ) : (
            <form action={reabrirJogo}>
              <input type="hidden" name="id" value={campeonatoId} />
              <input type="hidden" name="jogo" value={jogo.id} />
              <button className="acao secundaria pequena" type="submit">Reabrir</button>
            </form>
          )}
          {superadmin ? <span className="dica">Excluir jogo pelo admin do Payload.</span> : null}
        </div>
      </td>
    </tr>
  );
}

export default async function GerenciarCampeonato({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { id } = await params;
  const { ok, erro } = await searchParams;
  const identificador = Number(id);

  const { payload, usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');
  if (!ehAdminDeLiga(usuario)) redirect('/painel');
  if (!Number.isFinite(identificador) || identificador <= 0) {
    redirect('/liga/campeonatos?erro=Campeonato%20inv%C3%A1lido.');
  }

  const campeonato = await carregarCampeonatoParaGestao(
    payload,
    usuario as unknown as UsuarioDeLiga,
    identificador,
  );
  if (!campeonato) {
    redirect('/liga/campeonatos?erro=Campeonato%20n%C3%A3o%20encontrado%20ou%20sem%20permiss%C3%A3o.');
  }

  const superadmin = usuario.papel === 'superadmin';
  const tabelaNoSistema = campeonato.tabelaFonte === 'sistema';
  const mataMata = campeonato.formato === 'mata-mata';
  const temGrupos = campeonato.formato === 'grupos';
  const agora = paraCampoLocal(new Date().toISOString());

  return (
    <>
      <p className="edicao"><span>{campeonato.nomeLiga}</span><span>{campeonato.temporada}</span></p>
      <h1>{campeonato.nome}</h1>
      <p className="subtitulo">
        {[
          campeonato.categoriaNome,
          campeonato.modalidade?.toUpperCase(),
          ROTULOS_DE_FORMATO[campeonato.formato] ?? campeonato.formato,
          tabelaNoSistema ? 'Tabela no sistema' : 'Tabela externa',
        ].filter(Boolean).join(' · ')}
      </p>

      {ok ? <p className="aviso aviso-ok">{ok}</p> : null}
      {erro ? <p className="aviso aviso-erro">{erro}</p> : null}

      <div className="cartao">
        <h2>Dados do campeonato</h2>
        <form action={atualizarCampeonato}>
          <input type="hidden" name="id" value={campeonato.id} />
          <div className="grade">
            <div className="campo">
              <label className="rotulo" htmlFor="nome">Nome</label>
              <input id="nome" name="nome" type="text" required defaultValue={campeonato.nome} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="temporada">Temporada</label>
              <input id="temporada" name="temporada" type="text" required defaultValue={campeonato.temporada} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="formato">Formato</label>
              <select id="formato" name="formato" defaultValue={campeonato.formato}>
                <option value="pontos-corridos">Pontos corridos</option>
                <option value="grupos">Grupos + mata-mata</option>
                <option value="mata-mata">Mata-mata</option>
              </select>
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="tabelaFonte">Fonte da tabela</label>
              <select id="tabelaFonte" name="tabelaFonte" defaultValue={campeonato.tabelaFonte}>
                <option value="sistema">Tabela no sistema (calculada)</option>
                <option value="externa">Tabela externa (link oficial)</option>
              </select>
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="tabelaUrl">URL oficial (opcional)</label>
              <input id="tabelaUrl" name="tabelaUrl" type="url" defaultValue={campeonato.tabelaUrl ?? ''} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="faseAtual">Fase atual</label>
              <input id="faseAtual" name="faseAtual" type="text" defaultValue={campeonato.faseAtual ?? ''} />
            </div>
          </div>

          <div className="campo">
            <label className="rotulo" htmlFor="descricao">Descrição</label>
            <textarea id="descricao" name="descricao" rows={3} defaultValue={campeonato.descricao ?? ''} />
          </div>

          <fieldset className="campo" style={{ border: 0, padding: 0 }}>
            <legend className="rotulo">Pontuação</legend>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <label>
                Vitória <input className="placar" name="vitoria" type="number" min={0} max={10} defaultValue={campeonato.pontuacao.vitoria} />
              </label>
              <label>
                Empate <input className="placar" name="empate" type="number" min={0} max={10} defaultValue={campeonato.pontuacao.empate} />
              </label>
              <label>
                Derrota <input className="placar" name="derrota" type="number" min={0} max={10} defaultValue={campeonato.pontuacao.derrota} />
              </label>
            </div>
            <p className="dica" style={{ marginTop: 6 }}>
              Critérios de desempate padrão: vitórias, saldo de gols, gols pró e confronto direto.
              Ajuste a ordem no admin do Payload.
            </p>
          </fieldset>

          <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10 }}>
            <input type="checkbox" name="ativa" defaultChecked={campeonato.ativa} />
            Campeonato ativo no portal
          </label>

          <button className="acao" type="submit">Salvar dados</button>
        </form>
      </div>

      {temGrupos ? (
        <div className="cartao">
          <h2>Grupos</h2>
          {campeonato.grupos.length === 0 ? (
            <p className="vazio">Nenhum grupo criado. Adicione o primeiro abaixo.</p>
          ) : (
            campeonato.grupos.map(grupo => (
              <div key={grupo.indice} className="bloco-grupo">
                <h3 style={{ marginBottom: 6 }}>
                  {grupo.nome} <span className="selo">{grupo.equipes.length} equipes</span>
                </h3>
                <form action={salvarEquipesDoGrupo}>
                  <input type="hidden" name="id" value={campeonato.id} />
                  <input type="hidden" name="indice" value={grupo.indice} />
                  <div className="equipes-checklist">
                    {campeonato.equipes.map(equipe => (
                      <label key={equipe.id}>
                        <input
                          type="checkbox"
                          name="equipes"
                          value={equipe.id}
                          defaultChecked={grupo.equipes.some(item => item.id === equipe.id)}
                        />
                        {equipe.nome}
                      </label>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    <button className="acao pequena" type="submit">Salvar equipes</button>
                  </div>
                </form>
                <form action={removerGrupo} style={{ marginTop: 6 }}>
                  <input type="hidden" name="id" value={campeonato.id} />
                  <input type="hidden" name="indice" value={grupo.indice} />
                  <button className="acao secundaria pequena" type="submit">Remover grupo</button>
                </form>
              </div>
            ))
          )}

          <form action={adicionarGrupo} style={{ marginTop: 16 }}>
            <input type="hidden" name="id" value={campeonato.id} />
            <div className="campo">
              <label className="rotulo" htmlFor="grupo">Novo grupo</label>
              <input id="grupo" name="grupo" type="text" maxLength={40} placeholder="Grupo A" required />
            </div>
            <button className="acao pequena" type="submit">Adicionar grupo</button>
          </form>
        </div>
      ) : null}

      <div className="cartao">
        <h2>Classificação</h2>
        {!tabelaNoSistema ? (
          <>
            <p className="vazio">Este campeonato usa a tabela oficial publicada pela organização.</p>
            {campeonato.tabelaUrl ? (
              <a className="botao" href={campeonato.tabelaUrl} target="_blank" rel="noreferrer">
                Abrir tabela oficial
              </a>
            ) : (
              <p className="dica">Cadastre a URL da tabela oficial nos dados do campeonato.</p>
            )}
          </>
        ) : mataMata ? (
          <p className="vazio">
            Mata-mata não usa classificação por pontos. Os confrontos e resultados aparecem na lista de
            jogos abaixo.
          </p>
        ) : temGrupos ? (
          campeonato.publica.grupos.length === 0 ? (
            <p className="vazio">Crie os grupos e associe as equipes para ver a classificação.</p>
          ) : (
            campeonato.publica.grupos.map(grupo => (
              <TabelaClassificacao key={grupo.nome} titulo={grupo.nome} linhas={grupo.classificacao} />
            ))
          )
        ) : (
          <TabelaClassificacao linhas={campeonato.publica.classificacao} />
        )}
        <p className="dica" style={{ marginTop: 10 }}>
          A tabela considera apenas jogos com status “Encerrado”. W.O. entra como 3×0 para o vencedor.
        </p>
      </div>

      <div className="cartao">
        <h2>Adicionar jogo</h2>
        {campeonato.equipes.length < 2 ? (
          <p className="vazio">
            Cadastre pelo menos duas equipes nesta liga para montar os jogos. As equipes ficam em
            <strong> Editorial → Equipes</strong> no admin.
          </p>
        ) : (
          <form action={criarJogo}>
            <input type="hidden" name="id" value={campeonato.id} />
            <div className="grade">
              <div className="campo">
                <label className="rotulo" htmlFor="mandante">Mandante</label>
                <select id="mandante" name="mandante" required defaultValue="">
                  <option value="" disabled>Escolha</option>
                  {campeonato.equipes.map(equipe => (
                    <option key={equipe.id} value={equipe.id}>{equipe.nome}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="visitante">Visitante</label>
                <select id="visitante" name="visitante" required defaultValue="">
                  <option value="" disabled>Escolha</option>
                  {campeonato.equipes.map(equipe => (
                    <option key={equipe.id} value={equipe.id}>{equipe.nome}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="fase">Fase</label>
                <select id="fase" name="fase" defaultValue={temGrupos ? 'grupos' : 'pontos-corridos'}>
                  <option value="pontos-corridos">Pontos corridos</option>
                  <option value="grupos">Fase de grupos</option>
                  <option value="oitavas">Oitavas</option>
                  <option value="quartas">Quartas</option>
                  <option value="semifinal">Semifinal</option>
                  <option value="terceira">Terceiro lugar</option>
                  <option value="final">Final</option>
                </select>
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="rodada">Rodada</label>
                <input id="rodada" name="rodada" type="number" min={1} placeholder="1" />
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="grupoJogo">Grupo (se fase de grupos)</label>
                <select id="grupoJogo" name="grupo" defaultValue="">
                  <option value="">Sem grupo</option>
                  {campeonato.grupos.map(grupo => (
                    <option key={grupo.indice} value={grupo.nome}>{grupo.nome}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="dataHora">Data e hora</label>
                <input id="dataHora" name="dataHora" type="datetime-local" required defaultValue={agora} />
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="local">Local</label>
                <input id="local" name="local" type="text" maxLength={120} placeholder="Campo do bairro" />
              </div>
            </div>
            <button className="acao" type="submit">Cadastrar jogo</button>
          </form>
        )}
      </div>

      <div className="cartao">
        <h2>Jogos</h2>
        {campeonato.jogos.length === 0 ? (
          <p className="vazio">Nenhum jogo cadastrado.</p>
        ) : (
          <div className="tabela-rolavel">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Rodada/Fase</th>
                  <th>Confronto</th>
                  <th>Resultado</th>
                  <th>Lançar resultado</th>
                </tr>
              </thead>
              <tbody>
                {campeonato.jogos.map(jogo => (
                  <LinhaDoJogo
                    key={jogo.id}
                    jogo={jogo}
                    campeonatoId={campeonato.id}
                    superadmin={superadmin}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="vazio" style={{ marginTop: 20 }}>
        <Link href="/liga/campeonatos">← Todos os campeonatos</Link> · <Link href="/liga">Gestão da liga</Link>
      </p>
    </>
  );
}