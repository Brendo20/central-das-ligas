import Link from 'next/link';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../../lib/sessao';
import { curtidasDoUsuario, destaques, perfilDoUsuario } from '../../../lib/curtidas';
import { ehElegivelPublico } from '../../../lib/elegibilidade';
import { BotaoCurtir } from '../componentes/BotaoCurtir';

export const dynamic = 'force-dynamic';

const iniciais = (nome: string): string =>
  nome.split(/\s+/).filter(Boolean).slice(0, 2).map(parte => parte[0]?.toUpperCase() ?? '').join('');

export default async function Destaques() {
  const { usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');

  const payload = await obterPayload();
  const [perfil, lista] = await Promise.all([
    perfilDoUsuario(payload, usuario.id),
    destaques(payload, 12),
  ]);

  const curtidas = perfil
    ? await curtidasDoUsuario(payload, perfil.id, lista.map(item => item.atleta.id))
    : new Set<number>();

  const podeCurtir = ehElegivelPublico(perfil);

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Os mais curtidos</span></p>
      <h1>Destaques da torcida</h1>
      <p className="subtitulo">
        Perfis verificados ordenados por curtidas. Só existe like: não há dislike nem voto negativo.
      </p>

      {!podeCurtir ? (
        <p className="aviso aviso-info">
          Para curtir, seu perfil precisa estar publicado e verificado pela administração.
          {perfil ? ' Fale com a liga ou com o suporte para concluir a verificação.' : ' Crie ou reivindique seu perfil no painel.'}
        </p>
      ) : null}

      {lista.length === 0 ? (
        <div className="cartao">
          <h2>Nenhum atleta elegível ainda</h2>
          <p className="vazio">
            Os cards aparecem quando o perfil está publicado, verificado e com visibilidade pública.
          </p>
        </div>
      ) : (
        <div className="grade-cards">
          {lista.map(({ atleta, curtidas: total }) => (
            <article className="card-atleta" key={atleta.id}>
              <Link className="card-foto" href={`/atleta/${atleta.slug}`}>
                {atleta.foto ? (
                  <img src={atleta.foto} alt={`Foto de ${atleta.nomeEsportivo}`} />
                ) : (
                  <span>{iniciais(String(atleta.nomeEsportivo ?? 'A'))}</span>
                )}
              </Link>
              <div className="card-corpo">
                <h2 className="nome-atleta">
                  <Link href={`/atleta/${atleta.slug}`}>{atleta.nomeEsportivo}</Link>
                </h2>
                <p className="vazio" style={{ fontSize: 13 }}>
                  {[atleta.posicoes?.join(' · '), atleta.categoria, atleta.modalidade]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <div className="card-rodape">
                  <span className="selo">{total} {total === 1 ? 'curtida' : 'curtidas'}</span>
                  {podeCurtir ? (
                    <BotaoCurtir alvo={atleta.id} curtidas={total} jaCurtiu={curtidas.has(atleta.id)} />
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="vazio" style={{ marginTop: 20 }}>
        <Link href="/ranking">Ver ranking oficial</Link> · <Link href="/painel">Voltar ao painel</Link>
      </p>
    </>
  );
}