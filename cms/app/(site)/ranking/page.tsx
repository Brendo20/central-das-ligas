import Link from 'next/link';
import { obterPayload } from '../../../lib/sessao';
import { rankingOficial } from '../../../lib/scout';
import { rotuloSelo } from '../../../lib/formato';

export const dynamic = 'force-dynamic';

export default async function Ranking() {
  const payload = await obterPayload();
  const linhas = await rankingOficial(payload);

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Ranking oficial</span></p>
      <h1>Ranking</h1>
      <p className="subtitulo">
        Somente estatística verificada. Cada envio entra uma única vez, mesmo quando a liga e o scout aprovam.
      </p>

      <div className="cartao">
        {linhas.length === 0 ? (
          <p className="vazio">Ainda não há estatística verificada neste ciclo.</p>
        ) : (
          <div className="tabela-rolavel">
          <table className="tabela">
            <thead>
              <tr>
                <th>#</th>
                <th>Atleta</th>
                <th>Selo</th>
                <th>J</th>
                <th>Gols</th>
                <th>Assist.</th>
                <th>Defesas</th>
                <th>CA</th>
                <th>CV</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map(linha => (
                <tr key={`${linha.posicao}-${linha.atleta?.id ?? 'x'}`}>
                  <td>{linha.posicao}</td>
                  <td>
                    <strong>{linha.atleta?.nomeEsportivo ?? 'Atleta'}</strong>
                    <div className="vazio" style={{ fontSize: 12 }}>
                      {linha.atleta?.modalidade ?? ''}{linha.envios > 1 ? ` · ${linha.envios} envios` : ''}
                    </div>
                  </td>
                  <td><span className={linha.selo === 'revisado-por-ambos' ? 'selo ok' : 'selo'}>{rotuloSelo[linha.selo] ?? linha.selo}</span></td>
                  <td>{linha.metricas.jogos}</td>
                  <td>{linha.metricas.gols}</td>
                  <td>{linha.metricas.assistencias}</td>
                  <td>{linha.metricas.defesas}</td>
                  <td>{linha.metricas.cartoesAmarelos}</td>
                  <td>{linha.metricas.cartoesVermelhos}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>

      <p className="vazio">
        <Link href="/estatisticas">Enviar minhas estatísticas</Link>
      </p>
    </>
  );
}