import Link from 'next/link';
import { notFound } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../../../lib/sessao';
import { contarCurtidas, curtidasDoUsuario, perfilDoUsuario } from '../../../../lib/curtidas';
import { ehElegivelPublico, type PerfilParaExibicao } from '../../../../lib/elegibilidade';
import { BotaoCurtir } from '../../componentes/BotaoCurtir';

export const dynamic = 'force-dynamic';

const iniciais = (nome: string): string =>
  nome.split(/\s+/).filter(Boolean).slice(0, 2).map(parte => parte[0]?.toUpperCase() ?? '').join('');

export default async function PerfilPublico({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const payload = await obterPayload();

  const resultado = await payload.find({
    collection: 'atletas',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    overrideAccess: true,
  });

  const atleta = resultado.docs[0] as unknown as PerfilParaExibicao | undefined;
  if (!atleta || !ehElegivelPublico(atleta)) notFound();

  const envios = await payload.find({
    collection: 'envios-de-estatistica',
    where: {
      and: [
        { atleta: { equals: atleta.id } },
        { selo: { in: ['revisado-pela-liga', 'revisado-pelo-scout', 'revisado-por-ambos'] } },
      ],
    },
    limit: 200,
    depth: 0,
    overrideAccess: true,
  });

  const metricas = { jogos: 0, gols: 0, assistencias: 0, defesas: 0, cartoesAmarelos: 0, cartoesVermelhos: 0 };
  let selo = 'revisado-pela-liga';
  for (const envio of envios.docs as Array<{ metricas?: Record<string, number | null> | null; selo?: string }>) {
    metricas.jogos += envio.metricas?.jogos ?? 0;
    metricas.gols += envio.metricas?.gols ?? 0;
    metricas.assistencias += envio.metricas?.assistencias ?? 0;
    metricas.defesas += envio.metricas?.defesas ?? 0;
    metricas.cartoesAmarelos += envio.metricas?.cartoesAmarelos ?? 0;
    metricas.cartoesVermelhos += envio.metricas?.cartoesVermelhos ?? 0;
    if (envio.selo === 'revisado-por-ambos') selo = 'revisado-por-ambos';
    else if (envio.selo === 'revisado-pelo-scout' && selo !== 'revisado-por-ambos') selo = 'revisado-pelo-scout';
  }

  const { usuario } = await sessaoAtual();
  const perfilDeQuem = usuario ? await perfilDoUsuario(payload, usuario.id) : null;
  const totalDeCurtidas = (await contarCurtidas(payload, [atleta.id])).get(atleta.id) ?? 0;
  const jaCurtiu = perfilDeQuem
    ? (await curtidasDoUsuario(payload, perfilDeQuem.id, [atleta.id])).has(atleta.id)
    : false;
  const podeCurtir = Boolean(perfilDeQuem && ehElegivelPublico(perfilDeQuem) && perfilDeQuem.id !== atleta.id);

  const posicoes = (atleta.posicoes ?? []).join(' · ');
  const categoria = atleta.categoria && typeof atleta.categoria === 'object' ? atleta.categoria.nome : null;

  const verificacao = atleta as unknown as {
    verificadoPelaCentral?: boolean | null;
    verificadoPelaLiga?: boolean | null;
    ligaVerificadora?: { nome?: string | null } | number | null;
  };
  const ligaQueVerificou =
    verificacao.ligaVerificadora && typeof verificacao.ligaVerificadora === 'object'
      ? verificacao.ligaVerificadora.nome ?? 'Liga'
      : null;
  const seloDeVerificacao = verificacao.verificadoPelaCentral && verificacao.verificadoPelaLiga
    ? `Verificado por Central + ${ligaQueVerificou ?? 'Liga'}`
    : verificacao.verificadoPelaLiga
      ? `Verificado por ${ligaQueVerificou ?? 'Liga'}`
      : 'Verificado pela Central';

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Perfil verificado</span></p>

      <div className="perfil-topo">
        <div className="perfil-foto">
          {atleta.foto && typeof atleta.foto === 'object' && atleta.foto.url ? (
            <img src={atleta.foto.url} alt={`Foto de ${atleta.nomeEsportivo}`} />
          ) : (
            <span>{iniciais(String(atleta.nomeEsportivo ?? 'A'))}</span>
          )}
        </div>
        <div className="perfil-dados">
          <h1>{atleta.nomeEsportivo}</h1>
          <p className="subtitulo" style={{ marginBottom: 8 }}>
            {[posicoes, categoria, atleta.modalidade?.toUpperCase()].filter(Boolean).join(' · ')}
          </p>
          <p className="vazio" style={{ marginBottom: 16 }}>
            <span className="selo ok">{seloDeVerificacao}</span>{' '}
            <span className="selo">{totalDeCurtidas} {totalDeCurtidas === 1 ? 'curtida' : 'curtidas'}</span>{' '}
            <span className="selo">{selo === 'revisado-por-ambos' ? 'Liga + Scout' : selo === 'revisado-pelo-scout' ? 'Scout' : 'Liga'}</span>
          </p>

          {atleta.bio ? <p>{atleta.bio}</p> : null}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            {podeCurtir ? (
              <BotaoCurtir alvo={atleta.id} curtidas={totalDeCurtidas} jaCurtiu={jaCurtiu} />
            ) : usuario ? (
              <span className="dica">Só atletas com perfil verificado podem curtir.</span>
            ) : (
              <Link className="acao pequena" href="/entrar">Entrar para curtir</Link>
            )}
          </div>
        </div>
      </div>

      <div className="cartao">
        <h2>Estatísticas verificadas</h2>
        <div className="tabela-rolavel">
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
              <td>{metricas.jogos}</td>
              <td>{metricas.gols}</td>
              <td>{metricas.assistencias}</td>
              <td>{metricas.defesas}</td>
              <td>{metricas.cartoesAmarelos}</td>
              <td>{metricas.cartoesVermelhos}</td>
            </tr>
          </tbody>
        </table>
        </div>
        <p className="dica" style={{ marginTop: 12 }}>
          Somente envios revisados pela liga e/ou pela equipe de scout entram neste total.
        </p>
      </div>

      <div className="cartao">
        <h2>Compartilhar</h2>
        <p className="vazio" style={{ marginBottom: 12 }}>
          Cards prontos em PNG, com QR Code para este perfil.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a className="acao" href={`/api/cards/${atleta.id}?formato=feed`} download>
            Baixar card feed (1080 × 1350)
          </a>
          <a className="acao secundaria" href={`/api/cards/${atleta.id}?formato=stories`} download>
            Baixar card Stories (1080 × 1920)
          </a>
        </div>
      </div>

      <p className="vazio">
        <Link href="/destaques">Ver os mais curtidos</Link> · <Link href="/ranking">Ranking oficial</Link>
      </p>
    </>
  );
}