import Link from 'next/link';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../../lib/sessao';
import { enviosDoAtleta } from '../../../lib/scout';
import {
  classeDoSelo,
  classeDoStatus,
  dataCurta,
  rotuloDecisao,
  rotuloSelo,
  rotuloStatus,
  rotuloTrilha,
} from '../../../lib/formato';
import { FormularioEstatistica } from '../componentes/FormularioEstatistica';

export const dynamic = 'force-dynamic';

const resumoDeMetricas = (metricas?: Record<string, number | null> | null): string => {
  if (!metricas) return 'Sem métricas';
  const partes = [
    ['jogos', 'jogo(s)'],
    ['gols', 'gol(s)'],
    ['assistencias', 'assistência(s)'],
    ['defesas', 'defesa(s)'],
    ['cartoesAmarelos', 'amarelo(s)'],
    ['cartoesVermelhos', 'vermelho(s)'],
  ]
    .map(([campo, rotulo]) => {
      const valor = Number(metricas[campo] ?? 0);
      return valor > 0 ? `${valor} ${rotulo}` : null;
    })
    .filter(Boolean);
  return partes.length > 0 ? partes.join(' · ') : 'Sem métricas';
};

export default async function Estatisticas() {
  const { usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');

  const payload = await obterPayload();

  const perfilResultado = await payload.find({
    collection: 'atletas',
    where: { usuario: { equals: usuario.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const perfil = perfilResultado.docs[0] as
    | { id: number; slug?: string; publicado?: boolean; verificado?: boolean; visibilidade?: string }
    | undefined;

  const competicoes = (await payload.find({
    collection: 'competicoes',
    where: { ativa: { equals: true } },
    sort: '-temporada',
    limit: 100,
    depth: 1,
    overrideAccess: true,
  })).docs as unknown as Array<{
    id: number;
    nome: string;
    temporada?: string | null;
    liga?: { nome?: string } | number | null;
  }>;

  const envios = perfil ? await enviosDoAtleta(payload, perfil.id) : [];

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Estatísticas</span></p>
      <h1>Minhas estatísticas</h1>
      <p className="subtitulo">
        Tudo que você envia nasce autodeclarado. Liga e scout revisam em trilhas independentes.
      </p>

      {!perfil ? (
        <div className="cartao">
          <h2>Perfil necessário</h2>
          <p className="vazio" style={{ marginBottom: 16 }}>
            Só é possível enviar estatística com perfil de atleta vinculado à conta.
          </p>
          <Link className="acao" href="/painel">Ir para o painel</Link>
        </div>
      ) : (
        <>
          <div className="cartao">
            <h2>Enviar estatística</h2>
            <FormularioEstatistica
              competicoes={competicoes.map(competicao => ({
                id: competicao.id,
                nome: competicao.nome,
                temporada: competicao.temporada,
                liga: competicao.liga && typeof competicao.liga === 'object' ? competicao.liga.nome : null,
              }))}
            />
          </div>

          <div className="cartao">
            <h2>Meus envios</h2>
            {envios.length === 0 ? (
              <p className="vazio">Nenhum envio ainda.</p>
            ) : (
              <ul className="lista">
                {envios.map(({ envio, revisoes, evidencias }) => {
                  const competicao = envio.competicao && typeof envio.competicao === 'object' ? envio.competicao : null;
                  return (
                    <li key={envio.id} style={{ display: 'block' }}>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        <strong>{envio.partida ?? 'Envio sem partida'}</strong>
                        <span className="selo">v{envio.versao ?? 1}</span>
                        <span className={classeDoSelo(envio.selo)}>{rotuloSelo[envio.selo ?? 'autodeclarado'] ?? envio.selo}</span>
                        <span className={classeDoStatus(envio.statusOperacional)}>
                          {rotuloStatus[envio.statusOperacional ?? 'pendente'] ?? envio.statusOperacional}
                        </span>
                      </div>
                      <div className="vazio" style={{ marginTop: 4 }}>
                        {competicao?.nome ?? 'Competição'} · {envio.temporada ?? '—'} · {dataCurta(envio.createdAt)}
                      </div>
                      <div style={{ marginTop: 4 }}>{resumoDeMetricas(envio.metricas as Record<string, number | null> | null)}</div>

                      {revisoes.length > 0 ? (
                        <ul className="lista" style={{ marginTop: 8 }}>
                          {revisoes.map(revisao => (
                            <li key={revisao.id}>
                              <span className="vazio">
                                <strong>{rotuloTrilha[revisao.trilha ?? ''] ?? revisao.trilha}</strong> ·{' '}
                                {rotuloDecisao[revisao.decisao ?? ''] ?? revisao.decisao} · {dataCurta(revisao.revisadoEm)}
                              </span>
                              <span className="vazio" style={{ maxWidth: 420, textAlign: 'right' }}>{revisao.observacoes}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      {evidencias.length > 0 ? (
                        <div className="vazio" style={{ marginTop: 6 }}>
                          Evidências: {evidencias.map(evidencia => (
                            evidencia.url
                              ? <a key={evidencia.id} href={evidencia.url} target="_blank" rel="noreferrer"> {evidencia.tipo} </a>
                              : <span key={evidencia.id}> {evidencia.tipo} </span>
                          ))}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <p className="vazio">
            O ranking oficial usa apenas estatística verificada. <Link href="/ranking">Ver ranking</Link>
          </p>

          <div className="cartao">
            <h2>Compartilhar card</h2>
            {perfil.publicado && perfil.verificado && perfil.visibilidade === 'publico' ? (
              <>
                <p className="vazio" style={{ marginBottom: 12 }}>
                  PNG com nome, posição, temporada, métricas verificadas e QR Code para o seu perfil público.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a className="acao" href={`/api/cards/${perfil.id}?formato=feed`} download>
                    Card feed (1080 × 1350)
                  </a>
                  <a className="acao secundaria" href={`/api/cards/${perfil.id}?formato=stories`} download>
                    Card Stories (1080 × 1920)
                  </a>
                </div>
              </>
            ) : (
              <p className="aviso aviso-info" style={{ margin: 0 }}>
                O card público exige perfil publicado, verificado e com visibilidade pública. Ajuste a
                visibilidade em <Link href="/painel">Meu perfil</Link> e peça a verificação da administração.
              </p>
            )}
          </div>
        </>
      )}
    </>
  );
}