import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { sessaoAtual } from '../../../../../../../lib/sessao';
import { ehAdminDeLiga, type UsuarioDeLiga } from '../../../../../../../lib/liga-admin';
import { carregarSumulaParaGestao, type JogadorNaSumula } from '../../../../../../../lib/sumula';
import { BotaoImprimir } from '../../../../../componentes/BotaoImprimir';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Súmula para impressão',
  robots: { index: false, follow: false },
};

const dataDoJogo = (iso: string | null): string => {
  if (!iso) return '—';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(data);
};

const horaDoJogo = (iso: string | null): string => {
  if (!iso) return '—';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' }).format(data);
};

const minutos = (jogador: JogadorNaSumula): string => {
  const partes = [
    jogador.entrouEm !== null ? `E${jogador.entrouEm}` : '',
    jogador.saiuEm !== null ? `S${jogador.saiuEm}` : '',
  ].filter(Boolean);
  return partes.join(' ');
};

export default async function SumulaParaImprimir({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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
  if (!dados.id) {
    redirect(`/liga/jogos/${jogoId}/sumula?erro=Salve%20a%20s%C3%BAmula%20antes%20de%20imprimir.`);
  }

  const lados = [dados.mandante, dados.visitante];

  return (
    <>
      <div className="nao-imprimir" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <BotaoImprimir />
        <Link className="acao secundaria" href={`/liga/jogos/${jogoId}/sumula`}>
          Voltar para a súmula
        </Link>
      </div>

      <div className="folha-sumula">
        <header className="sumula-topo">
          <div>
            <strong>Competição:</strong> {dados.jogo.competicaoNome}
          </div>
          <div>
            <strong>Jogo nº:</strong> {dados.jogo.id}
          </div>
        </header>

        <div className="sumula-linha">
          <span><strong>Categoria:</strong> {dados.jogo.categoria ?? '—'}</span>
          <span><strong>Fase:</strong> {dados.jogo.fase ?? '—'}</span>
          <span><strong>Rodada:</strong> {dados.jogo.rodada ?? '—'}</span>
        </div>

        <h1 className="sumula-times">
          {dados.mandante.nome} <span>X</span> {dados.visitante.nome}
        </h1>

        <div className="sumula-linha">
          <span><strong>Local:</strong> {dados.jogo.local ?? '—'}</span>
          <span><strong>Data:</strong> {dataDoJogo(dados.jogo.dataHora)}</span>
          <span><strong>Horário:</strong> {horaDoJogo(dados.jogo.dataHora)}</span>
        </div>

        <table className="sumula-tabela sumula-tempos">
          <tbody>
            <tr>
              <td>1º Tempo</td>
              <td>Início: {dados.tempos.inicioPrimeiro || '—'}</td>
              <td>Fim: {dados.tempos.fimPrimeiro || '—'}</td>
              <td>Acréscimos: {dados.tempos.acrescimoPrimeiro ?? 0} min</td>
            </tr>
            <tr>
              <td>2º Tempo</td>
              <td>Início: {dados.tempos.inicioSegundo || '—'}</td>
              <td>Fim: {dados.tempos.fimSegundo || '—'}</td>
              <td>Acréscimos: {dados.tempos.acrescimoSegundo ?? 0} min</td>
            </tr>
          </tbody>
        </table>

        <div className="sumula-linha">
          <span><strong>Arbitragem:</strong> {dados.arbitragem.arbitro || '—'}</span>
          {dados.arbitragem.auxiliar1 ? <span>Auxiliar 1: {dados.arbitragem.auxiliar1}</span> : null}
          {dados.arbitragem.auxiliar2 ? <span>Auxiliar 2: {dados.arbitragem.auxiliar2}</span> : null}
          {dados.arbitragem.mesario ? <span>Mesário: {dados.arbitragem.mesario}</span> : null}
        </div>

        <div className="sumula-placar">
          <span><strong>Placar do jogo:</strong> {dados.jogo.golsMandante ?? '—'} × {dados.jogo.golsVisitante ?? '—'}</span>
          <span><strong>Gols na súmula:</strong> {dados.golsNaSumula.mandante} × {dados.golsNaSumula.visitante}</span>
          {dados.jogo.vencedorPorWo ? <span><strong>W.O.:</strong> {dados.jogo.vencedorPorWo}</span> : null}
          <span><strong>Situação:</strong> {dados.status === 'publicada' ? 'Publicada' : 'Rascunho'}</span>
        </div>

        {lados.map((lado, indice) => (
          <section key={lado.equipeId} className="sumula-equipe">
            <h2>{lado.nome} <small>({indice === 0 ? 'mandante' : 'visitante'})</small></h2>

            <table className="sumula-tabela">
              <thead>
                <tr>
                  <th>Nº</th>
                  <th>Jogador</th>
                  <th>Ama</th>
                  <th>Ver</th>
                  <th>Az.</th>
                  <th>Gols</th>
                  <th>Assist.</th>
                  <th>E/S</th>
                </tr>
              </thead>
              <tbody>
                {lado.jogadores.map(jogador => (
                  <tr key={jogador.atletaId}>
                    <td className="centro">{jogador.numero ?? '—'}</td>
                    <td>
                      {jogador.nome}
                      {jogador.capitao ? ' (C)' : ''}
                    </td>
                    <td className="centro">{jogador.cartaoAmarelo || ''}</td>
                    <td className="centro">{jogador.cartaoVermelho ? 'V' : ''}</td>
                    <td className="centro">{jogador.cartaoAzul ? 'Az' : ''}</td>
                    <td className="centro">{jogador.gols || ''}</td>
                    <td className="centro">{jogador.assistencias || ''}</td>
                    <td className="centro">{minutos(jogador)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="sumula-linha sumula-resumo-equipe">
              <span><strong>Faltas acumuladas:</strong> 1º {lado.faltasPrimeiro} · 2º {lado.faltasSegundo}</span>
              <span><strong>Pedidos de tempo:</strong> 1º {lado.tempoPrimeiro} · 2º {lado.tempoSegundo}</span>
              <span><strong>Técnico:</strong> {lado.tecnico || '—'}</span>
              <span><strong>Capitão:</strong> {lado.capitao || '—'}</span>
            </div>
          </section>
        ))}

        <section className="sumula-observacoes">
          <h2>Registros da arbitragem</h2>
          <div className="sumula-caixa">{dados.observacoes || 'Sem ocorrências registradas.'}</div>
        </section>

        <footer className="sumula-assinaturas">
          <div>Assinatura do árbitro</div>
          <div>Assinatura do capitão mandante</div>
          <div>Assinatura do capitão visitante</div>
        </footer>
      </div>

      <style>{`
        .folha-sumula { max-width: 900px; margin: 0 auto; color: #111; font-size: 12px; }
        .folha-sumula h1 { font-size: 22px; }
        .folha-sumula h2 { font-size: 15px; margin: 16px 0 6px; }
        .folha-sumula h2 small { font-weight: 400; color: #555; }
        .sumula-topo { display: flex; justify-content: space-between; gap: 12px; border-bottom: 2px solid #111; padding-bottom: 6px; }
        .sumula-linha { display: flex; flex-wrap: wrap; gap: 8px 18px; margin: 6px 0; }
        .sumula-times { text-align: center; margin: 14px 0 6px; }
        .sumula-times span { color: #6422ab; padding: 0 8px; }
        .sumula-tabela { width: 100%; border-collapse: collapse; margin-top: 6px; }
        .sumula-tabela th, .sumula-tabela td { border: 1px solid #333; padding: 3px 5px; text-align: left; }
        .sumula-tabela th { background: #eee; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; }
        .sumula-tabela .centro { text-align: center; width: 52px; }
        .sumula-tempos td { text-align: left; }
        .sumula-placar { display: flex; flex-wrap: wrap; gap: 10px 22px; margin: 10px 0; padding: 6px 8px; border: 1px solid #333; background: #f7f7f7; }
        .sumula-resumo-equipe { margin-top: 6px; }
        .sumula-observacoes { margin-top: 16px; }
        .sumula-caixa { min-height: 70px; border: 1px solid #333; padding: 8px; white-space: pre-wrap; }
        .sumula-assinaturas { display: flex; gap: 18px; margin-top: 28px; }
        .sumula-assinaturas div { flex: 1; border-top: 1px solid #333; padding-top: 4px; text-align: center; font-size: 11px; }
        @media print {
          .cabecalho, .rodape, .nao-imprimir { display: none !important; }
          .conteudo { padding: 0 !important; max-width: none !important; }
          body { background: #fff !important; }
          .folha-sumula { max-width: none; font-size: 10px; }
          .folha-sumula h1 { font-size: 18px; }
          .sumula-tabela td, .sumula-tabela th { padding: 2px 4px; }
          @page { size: A4 portrait; margin: 10mm; }
        }
      `}</style>
    </>
  );
}