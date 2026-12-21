import Link from 'next/link';
import { redirect } from 'next/navigation';
import { sessaoAtual } from '../../../../../../lib/sessao';
import { ehAdminDeLiga, type UsuarioDeLiga } from '../../../../../../lib/liga-admin';
import { carregarSumulaParaGestao, type JogadorNaSumula } from '../../../../../../lib/sumula';
import { salvarSumula } from '../../../../acoes-sumulas';

export const dynamic = 'force-dynamic';

const dataEHora = (iso: string | null): string => {
  if (!iso) return 'Data a definir';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return 'Data a definir';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(data);
};

const campoNumero = (
  prefixo: 'm' | 'v',
  jogador: JogadorNaSumula,
  campo: keyof JogadorNaSumula,
  rotulo: string,
  max?: number,
) => (
  <input
    className="placar"
    type="number"
    min={0}
    max={max}
    name={`${prefixo}.${jogador.atletaId}.${String(campo)}`}
    defaultValue={(jogador[campo] as number | null) ?? ''}
    aria-label={`${jogador.nome} · ${rotulo}`}
  />
);

function Escalacao({
  lado,
  prefixo,
  rotulo,
  gols,
}: {
  lado: {
    nome: string;
    tecnico: string;
    capitao: string;
    jogadores: JogadorNaSumula[];
    faltasPrimeiro: number;
    faltasSegundo: number;
    tempoPrimeiro: number;
    tempoSegundo: number;
  };
  prefixo: 'm' | 'v';
  rotulo: string;
  gols: number;
}) {
  return (
    <div className="cartao">
      <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0 }}>{lado.nome}</h2>
        <span className="selo">{rotulo}</span>
        <span className="selo">{gols} gol(s) na súmula</span>
      </div>

      <div className="grade" style={{ marginTop: 12 }}>
        <div className="campo">
          <label className="rotulo" htmlFor={`${prefixo}-tecnico`}>Técnico</label>
          <input id={`${prefixo}-tecnico`} name={`${prefixo}.tecnico`} type="text" defaultValue={lado.tecnico} maxLength={80} />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor={`${prefixo}-capitao`}>Capitão</label>
          <input id={`${prefixo}-capitao`} name={`${prefixo}.capitao`} type="text" defaultValue={lado.capitao} maxLength={80} />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor={`${prefixo}-faltas1`}>Faltas 1º período</label>
          <input id={`${prefixo}-faltas1`} name={`${prefixo}.faltasPrimeiro`} type="number" min={0} defaultValue={lado.faltasPrimeiro} />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor={`${prefixo}-faltas2`}>Faltas 2º período</label>
          <input id={`${prefixo}-faltas2`} name={`${prefixo}.faltasSegundo`} type="number" min={0} defaultValue={lado.faltasSegundo} />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor={`${prefixo}-tempo1`}>Tempo 1º período</label>
          <input id={`${prefixo}-tempo1`} name={`${prefixo}.tempoPrimeiro`} type="number" min={0} max={5} defaultValue={lado.tempoPrimeiro} />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor={`${prefixo}-tempo2`}>Tempo 2º período</label>
          <input id={`${prefixo}-tempo2`} name={`${prefixo}.tempoSegundo`} type="number" min={0} max={5} defaultValue={lado.tempoSegundo} />
        </div>
      </div>

      <div className="tabela-rolavel" style={{ marginTop: 12 }}>
        <table className="tabela tabela-sumula">
          <thead>
            <tr>
              <th>Jogou</th>
              <th>Nº</th>
              <th>Atleta</th>
              <th>Titular</th>
              <th>Capitão</th>
              <th>Gols</th>
              <th>Assist.</th>
              <th>Ama</th>
              <th>Ver</th>
              <th>Az.</th>
              <th>Entrou</th>
              <th>Saiu</th>
            </tr>
          </thead>
          <tbody>
            {lado.jogadores.map(jogador => (
              <tr key={jogador.atletaId}>
                <td>
                  <input
                    type="checkbox"
                    name={`${prefixo}.${jogador.atletaId}.convocado`}
                    defaultChecked
                    aria-label={`${jogador.nome} jogou`}
                  />
                </td>
                <td>{campoNumero(prefixo, jogador, 'numero', 'número', 99)}</td>
                <td><strong>{jogador.nome}</strong></td>
                <td>
                  <input
                    type="checkbox"
                    name={`${prefixo}.${jogador.atletaId}.titular`}
                    defaultChecked={jogador.titular}
                    aria-label={`${jogador.nome} titular`}
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    name={`${prefixo}.${jogador.atletaId}.capitao`}
                    defaultChecked={jogador.capitao}
                    aria-label={`${jogador.nome} capitão`}
                  />
                </td>
                <td>{campoNumero(prefixo, jogador, 'gols', 'gols', 20)}</td>
                <td>{campoNumero(prefixo, jogador, 'assistencias', 'assistências', 20)}</td>
                <td>{campoNumero(prefixo, jogador, 'cartaoAmarelo', 'amarelo', 2)}</td>
                <td>{campoNumero(prefixo, jogador, 'cartaoVermelho', 'vermelho', 1)}</td>
                <td>{campoNumero(prefixo, jogador, 'cartaoAzul', 'azul', 1)}</td>
                <td>{campoNumero(prefixo, jogador, 'entrouEm', 'entrou', 120)}</td>
                <td>{campoNumero(prefixo, jogador, 'saiuEm', 'saiu', 120)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="dica" style={{ marginTop: 6 }}>
        Desmarque “Jogou” para quem não participou. Gols e cartões entram no resumo da súmula.
      </p>
    </div>
  );
}

export default async function SumulaDoJogo({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { id } = await params;
  const { ok, erro } = await searchParams;
  const jogoId = Number(id);

  const { payload, usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');
  if (!ehAdminDeLiga(usuario)) redirect('/painel');
  if (!Number.isFinite(jogoId) || jogoId <= 0) redirect('/liga/campeonatos');

  const dados = await carregarSumulaParaGestao(
    payload,
    usuario as unknown as UsuarioDeLiga,
    jogoId,
  );
  if (!dados) {
    redirect('/liga/campeonatos?erro=Jogo%20n%C3%A3o%20encontrado%20ou%20sem%20permiss%C3%A3o.');
  }

  const caminho = `/liga/jogos/${jogoId}/sumula`;
  const voltarPara = dados.jogo.competicaoNome;
  const linkDaCompeticao = dados.jogo.competicaoId
    ? `/liga/campeonatos/${dados.jogo.competicaoId}`
    : '/liga/campeonatos';

  return (
    <>
      <p className="edicao"><span>{voltarPara}</span><span>Súmula</span></p>
      <h1>{dados.mandante.nome} × {dados.visitante.nome}</h1>
      <p className="subtitulo">
        {[dataEHora(dados.jogo.dataHora), dados.jogo.local, dados.jogo.grupo, dados.jogo.fase]
          .filter(Boolean)
          .join(' · ')}
      </p>

      {ok ? <p className="aviso aviso-ok">{ok}</p> : null}
      {erro ? <p className="aviso aviso-erro">{erro}</p> : null}

      <div className="cartao">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="selo">{dados.status === 'publicada' ? 'Publicada' : 'Rascunho'}</span>
          <span className="selo">
            Placar do jogo: {dados.jogo.golsMandante ?? '—'} × {dados.jogo.golsVisitante ?? '—'}
          </span>
          <span className="selo">
            Gols na súmula: {dados.golsNaSumula.mandante} × {dados.golsNaSumula.visitante}
          </span>
          {dados.jogo.vencedorPorWo ? <span className="selo">W.O.</span> : null}
          {dados.id ? (
            <Link className="acao secundaria pequena" href={`${caminho}/imprimir`}>
              Versão para imprimir
            </Link>
          ) : null}
          <Link className="acao secundaria pequena" href={linkDaCompeticao}>
            Voltar aos jogos
          </Link>
        </div>

        {dados.divergenciaDePlacar ? (
          <p className="aviso aviso-erro" style={{ marginTop: 12 }}>
            O placar do jogo difere da soma de gols da súmula. O placar oficial continua sendo o
            lançado no jogo; ajuste um dos dois se necessário.
          </p>
        ) : null}

        <p className="dica" style={{ marginTop: 10 }}>
          O placar do campeonato não é recalculado pela súmula: ele continua sendo lançado na lista de
          jogos. A súmula registra a partida por completo.
        </p>
      </div>

      <form action={salvarSumula}>
        <input type="hidden" name="jogo" value={jogoId} />

        <div className="cartao">
          <h2>Arbitragem e tempo</h2>
          <div className="grade">
            <div className="campo">
              <label className="rotulo" htmlFor="arbitro">Árbitro</label>
              <input id="arbitro" name="arbitro" type="text" defaultValue={dados.arbitragem.arbitro} maxLength={80} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="auxiliar1">Auxiliar 1</label>
              <input id="auxiliar1" name="auxiliar1" type="text" defaultValue={dados.arbitragem.auxiliar1} maxLength={80} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="auxiliar2">Auxiliar 2</label>
              <input id="auxiliar2" name="auxiliar2" type="text" defaultValue={dados.arbitragem.auxiliar2} maxLength={80} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="mesario">Mesário</label>
              <input id="mesario" name="mesario" type="text" defaultValue={dados.arbitragem.mesario} maxLength={80} />
            </div>
          </div>

          <h3 style={{ marginTop: 16 }}>Controle de tempo</h3>
          <div className="grade">
            <div className="campo">
              <label className="rotulo" htmlFor="inicioPrimeiro">Início 1º tempo</label>
              <input id="inicioPrimeiro" name="inicioPrimeiro" type="time" defaultValue={dados.tempos.inicioPrimeiro} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="fimPrimeiro">Fim 1º tempo</label>
              <input id="fimPrimeiro" name="fimPrimeiro" type="time" defaultValue={dados.tempos.fimPrimeiro} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="acrescimoPrimeiro">Acréscimos 1º (min)</label>
              <input id="acrescimoPrimeiro" name="acrescimoPrimeiro" type="number" min={0} max={30} defaultValue={dados.tempos.acrescimoPrimeiro ?? ''} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="inicioSegundo">Início 2º tempo</label>
              <input id="inicioSegundo" name="inicioSegundo" type="time" defaultValue={dados.tempos.inicioSegundo} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="fimSegundo">Fim 2º tempo</label>
              <input id="fimSegundo" name="fimSegundo" type="time" defaultValue={dados.tempos.fimSegundo} />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="acrescimoSegundo">Acréscimos 2º (min)</label>
              <input id="acrescimoSegundo" name="acrescimoSegundo" type="number" min={0} max={30} defaultValue={dados.tempos.acrescimoSegundo ?? ''} />
            </div>
          </div>
        </div>

        <Escalacao
          lado={dados.mandante}
          prefixo="m"
          rotulo="Mandante"
          gols={dados.golsNaSumula.mandante}
        />
        <Escalacao
          lado={dados.visitante}
          prefixo="v"
          rotulo="Visitante"
          gols={dados.golsNaSumula.visitante}
        />

        <div className="cartao">
          <h2>Registros da arbitragem</h2>
          <div className="campo">
            <label className="rotulo" htmlFor="observacoes">Ocorrências e observações</label>
            <textarea id="observacoes" name="observacoes" rows={5} maxLength={3000} defaultValue={dados.observacoes} />
          </div>
          <div className="campo">
            <label className="rotulo" htmlFor="status">Situação da súmula</label>
            <select id="status" name="status" defaultValue={dados.status}>
              <option value="rascunho">Rascunho</option>
              <option value="publicada">Publicada</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            <button className="acao" type="submit">Salvar súmula</button>
            {dados.id ? (
              <Link className="acao secundaria" href={`${caminho}/imprimir`}>Imprimir</Link>
            ) : null}
          </div>
        </div>
      </form>

      <p className="vazio" style={{ marginTop: 20 }}>
        <Link href="/liga/campeonatos">← Campeonatos</Link> · <Link href="/liga">Gestão da liga</Link>
      </p>
    </>
  );
}