import Link from 'next/link';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../../lib/sessao';
import { filaDeRevisao, podeRevisar, trilhaDoUsuario, type UsuarioRevisor } from '../../../lib/scout';
import { dataCurta, rotuloDecisao, rotuloTrilha } from '../../../lib/formato';
import { FormularioRevisao } from '../componentes/FormularioRevisao';

export const dynamic = 'force-dynamic';

export default async function Revisao() {
  const { usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');
  if (!podeRevisar(usuario as unknown as UsuarioRevisor)) redirect('/painel');

  const revisor = usuario as unknown as UsuarioRevisor;
  const payload = await obterPayload();
  const fila = await filaDeRevisao(payload, revisor);
  const trilha = trilhaDoUsuario(revisor);

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Módulo Scout</span></p>
      <h1>Fila de revisão</h1>
      <p className="subtitulo">
        Trilha: <strong>{rotuloTrilha[trilha]}</strong>. Cada revisão guarda responsável, data, observação e
        versão dos dados. Estatística não verificada fica fora do ranking.
      </p>

      {fila.length === 0 ? (
        <div className="cartao">
          <h2>Nada para revisar</h2>
          <p className="vazio">Nenhum envio pendente nesta trilha agora.</p>
        </div>
      ) : (
        fila.map(item => {
          const competicao = item.envio.competicao && typeof item.envio.competicao === 'object' ? item.envio.competicao : null;
          const liga = item.envio.liga && typeof item.envio.liga === 'object' ? item.envio.liga : null;

          return (
            <div className="cartao" key={item.envio.id}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                <h2 className="nome-atleta" style={{ margin: 0 }}>{item.atleta?.nomeEsportivo ?? 'Atleta'}</h2>
                <span className="selo">v{item.envio.versao ?? 1}</span>
                <span className="selo pendente">Autodeclarado</span>
              </div>
              <p className="vazio">
                {liga?.nome ?? 'Liga'} · {competicao?.nome ?? 'Competição'} · {item.envio.temporada ?? '—'}
                {item.envio.partida ? ` · ${item.envio.partida}` : ''} · enviado em {dataCurta(item.envio.createdAt)}
              </p>

              <div className="tabela-rolavel" style={{ marginTop: 12 }}>
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Jogos</th>
                    <th>Gols</th>
                    <th>Assist.</th>
                    <th>Defesas</th>
                    <th>Amarelos</th>
                    <th>Vermelhos</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{item.envio.metricas?.jogos ?? 0}</td>
                    <td>{item.envio.metricas?.gols ?? 0}</td>
                    <td>{item.envio.metricas?.assistencias ?? 0}</td>
                    <td>{item.envio.metricas?.defesas ?? 0}</td>
                    <td>{item.envio.metricas?.cartoesAmarelos ?? 0}</td>
                    <td>{item.envio.metricas?.cartoesVermelhos ?? 0}</td>
                  </tr>
                </tbody>
              </table>
              </div>

              {item.evidencias.length > 0 ? (
                <p className="vazio" style={{ marginTop: 10 }}>
                  Evidências:{' '}
                  {item.evidencias.map(evidencia => (
                    evidencia.url
                      ? <a key={evidencia.id} href={evidencia.url} target="_blank" rel="noreferrer">{evidencia.tipo} </a>
                      : <span key={evidencia.id}>{evidencia.tipo} </span>
                  ))}
                </p>
              ) : (
                <p className="vazio" style={{ marginTop: 10 }}>Sem evidência anexada.</p>
              )}

              {item.revisoes.length > 0 ? (
                <ul className="lista" style={{ marginTop: 8 }}>
                  {item.revisoes.map(revisao => (
                    <li key={revisao.id}>
                      <span className="vazio">
                        Outra trilha: <strong>{rotuloTrilha[revisao.trilha ?? ''] ?? revisao.trilha}</strong> ·{' '}
                        {rotuloDecisao[revisao.decisao ?? ''] ?? revisao.decisao}
                      </span>
                      <span className="vazio">{dataCurta(revisao.revisadoEm)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <FormularioRevisao
                envioId={item.envio.id}
                trilhaPadrao={trilha}
                podeEscolherTrilha={revisor.papel === 'superadmin'}
              />
            </div>
          );
        })
      )}

      <p className="vazio">
        <Link href="/ranking">Ver ranking oficial</Link>
      </p>
    </>
  );
}