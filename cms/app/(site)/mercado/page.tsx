import Link from 'next/link';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../../lib/sessao';
import { CHAVES_DE_FLAG, flagAtiva } from '../../../lib/flags';
import { carregarMercado, type FiltrosDoMercado } from '../../../lib/mercado';
import { idsDasLigasDoUsuario, type UsuarioDeLiga } from '../../../lib/liga-admin';
import { DIAS_DA_SEMANA, MODALIDADES, PERIODOS, POSICOES } from '../../../lib/dominio';
import { convidarDoMercado } from '../acoes-mercado';

export const dynamic = 'force-dynamic';

const rotuloDeSelo = (selo: string | null, liga?: string | null): string => {
  if (selo === 'ambos') return 'Central + Liga';
  if (selo === 'central') return 'Verificado pela Central';
  if (selo === 'liga') return `Verificado por ${liga ?? 'liga'}`;
  return 'Sem selo';
};

export default async function Mercado({
  searchParams,
}: {
  searchParams: Promise<FiltrosDoMercado & { ok?: string; erro?: string }>;
}) {
  const { usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');
  if (usuario.papel === 'atleta') redirect('/mercado/perfil');
  if (!['admin-liga', 'scout', 'superadmin'].includes(usuario.papel ?? '')) redirect('/painel');

  const filtros = await searchParams;
  const payload = await obterPayload();
  const liberado = await flagAtiva(payload, CHAVES_DE_FLAG.mercadoDeAtletas);

  const [atletas, categorias, equipes] = await Promise.all([
    liberado
      ? carregarMercado(payload, {
          modalidade: filtros.modalidade,
          categoria: filtros.categoria,
          posicao: filtros.posicao,
          dia: filtros.dia,
          periodo: filtros.periodo,
          busca: filtros.busca,
        })
      : Promise.resolve([]),
    payload.find({
      collection: 'categorias',
      where: { ativo: { equals: true } },
      sort: 'nome',
      limit: 100,
      depth: 0,
      overrideAccess: true,
    }),
    usuario.papel === 'scout'
      ? Promise.resolve({ docs: [] })
      : payload.find({
          collection: 'equipes',
          where: {
            liga: {
              in: usuario.papel === 'superadmin'
                ? (await payload.find({ collection: 'ligas', limit: 100, depth: 0, overrideAccess: true })).docs.map(liga => (liga as { id: number }).id)
                : idsDasLigasDoUsuario(usuario as unknown as UsuarioDeLiga),
            },
          },
          sort: 'nome',
          limit: 100,
          depth: 1,
          overrideAccess: true,
        }),
  ]);

  const listaCategorias = categorias.docs as unknown as Array<{ id: number; nome: string }>;
  const listaEquipes = (equipes.docs as unknown as Array<{
    id: number;
    nome: string;
    liga?: { nome?: string } | number | null;
  }>).map(equipe => ({
    id: equipe.id,
    nome: equipe.nome,
    liga: equipe.liga && typeof equipe.liga === 'object' ? equipe.liga.nome ?? null : null,
  }));

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Módulo Scout</span></p>
      <h1>Mercado de atletas</h1>
      <p className="subtitulo">
        Atletas adultos com interesse em oportunidades. Contato pessoal não é exibido — o convite é o canal.
      </p>

      {filtros.ok ? <p className="aviso aviso-ok">{filtros.ok}</p> : null}
      {filtros.erro ? <p className="aviso aviso-erro">{filtros.erro}</p> : null}

      {!liberado ? (
        <p className="aviso aviso-info">
          O Mercado de Atletas está desligado por feature flag (<strong>mercado-de-atletas</strong>).
        </p>
      ) : (
        <>
          <form method="get" className="cartao">
            <h2>Filtros</h2>
            <div className="grade">
              <div className="campo">
                <label className="rotulo" htmlFor="busca">Busca</label>
                <input id="busca" name="busca" type="search" defaultValue={filtros.busca ?? ''} placeholder="Nome, cidade ou região" />
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="modalidade">Modalidade</label>
                <select id="modalidade" name="modalidade" defaultValue={filtros.modalidade ?? ''}>
                  <option value="">Todas</option>
                  {MODALIDADES.map(modalidade => (
                    <option key={modalidade.value} value={modalidade.value}>{modalidade.label}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="categoria">Categoria</label>
                <select id="categoria" name="categoria" defaultValue={filtros.categoria ?? ''}>
                  <option value="">Todas</option>
                  {listaCategorias.map(categoria => (
                    <option key={categoria.id} value={categoria.id}>{categoria.nome}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="posicao">Posição</label>
                <select id="posicao" name="posicao" defaultValue={filtros.posicao ?? ''}>
                  <option value="">Todas</option>
                  {POSICOES.map(posicao => (
                    <option key={posicao.value} value={posicao.value}>{posicao.label}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="dia">Dia</label>
                <select id="dia" name="dia" defaultValue={filtros.dia ?? ''}>
                  <option value="">Qualquer</option>
                  {DIAS_DA_SEMANA.map(dia => (
                    <option key={dia.value} value={dia.value}>{dia.label}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="periodo">Período</label>
                <select id="periodo" name="periodo" defaultValue={filtros.periodo ?? ''}>
                  <option value="">Qualquer</option>
                  {PERIODOS.map(periodo => (
                    <option key={periodo.value} value={periodo.value}>{periodo.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <button className="acao" type="submit">Filtrar</button>{' '}
            <Link className="acao secundaria" href="/mercado">Limpar</Link>
          </form>

          <p className="vazio" style={{ marginBottom: 12 }}>
            {atletas.length} atleta(s) no mercado.
          </p>

          {atletas.length === 0 ? (
            <div className="cartao">
              <h2>Nenhum atleta encontrado</h2>
              <p className="vazio">Ajuste os filtros ou aguarde novos perfis.</p>
            </div>
          ) : (
            <div className="grade-cards">
              {atletas.map(atleta => (
                <article className="card-atleta" key={atleta.id}>
                  <div className="card-foto" style={{ aspectRatio: '4 / 3' }}>
                    <span>{String(atleta.nome).slice(0, 2).toUpperCase()}</span>
                  </div>
                  <div className="card-corpo">
                    <h2 className="nome-atleta">
                      {atleta.slug ? <Link href={`/atleta/${atleta.slug}`}>{atleta.nome}</Link> : atleta.nome}
                    </h2>
                    <p className="vazio" style={{ fontSize: 13 }}>
                      {[atleta.posicoes.join(' · '), atleta.categoria, atleta.modalidade].filter(Boolean).join(' · ')}
                    </p>
                    <p className="vazio" style={{ fontSize: 13 }}>
                      {[atleta.cidade, atleta.regiao].filter(Boolean).join(' · ') || 'Região não informada'}
                    </p>
                    <span className="selo">{rotuloDeSelo(atleta.selo, atleta.ligaVerificadora)}</span>

                    {atleta.disponibilidade.length > 0 ? (
                      <div className="vazio" style={{ fontSize: 12 }}>
                        {atleta.disponibilidade
                          .map(disp => `${disp.dia.slice(0, 3)} ${disp.periodo}`)
                          .join(' · ')}
                      </div>
                    ) : null}

                    {usuario.papel !== 'scout' && listaEquipes.length > 0 ? (
                      <form action={convidarDoMercado} style={{ marginTop: 8 }}>
                        <input type="hidden" name="atleta" value={atleta.id} />
                        <div className="campo">
                          <label className="rotulo" htmlFor={`equipe-${atleta.id}`}>Convidar para</label>
                          <select id={`equipe-${atleta.id}`} name="equipe" required defaultValue="">
                            <option value="" disabled>Escolha a equipe</option>
                            {listaEquipes.map(equipe => (
                              <option key={equipe.id} value={equipe.id}>
                                {equipe.nome}{equipe.liga ? ` · ${equipe.liga}` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="campo">
                          <label className="rotulo" htmlFor={`msg-${atleta.id}`}>Mensagem</label>
                          <input id={`msg-${atleta.id}`} name="mensagem" type="text" maxLength={200} />
                        </div>
                        <button className="acao pequena" type="submit">Enviar convite</button>
                      </form>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <p className="vazio" style={{ marginTop: 20 }}>
        <Link href="/liga">Gestão da liga</Link> · <Link href="/revisao">Revisão</Link> · <Link href="/painel">Meu painel</Link>
      </p>
    </>
  );
}