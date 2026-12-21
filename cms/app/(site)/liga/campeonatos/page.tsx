import Link from 'next/link';
import { redirect } from 'next/navigation';
import { sessaoAtual } from '../../../../lib/sessao';
import { ehAdminDeLiga, idsDasLigasDoUsuario, type UsuarioDeLiga } from '../../../../lib/liga-admin';
import { listarCampeonatosParaGestao } from '../../../../lib/campeonatos';
import { MODALIDADES } from '../../../../lib/dominio';
import { criarCampeonato } from '../../acoes-campeonatos';

export const dynamic = 'force-dynamic';

const ROTULOS_DE_FORMATO: Record<string, string> = {
  'pontos-corridos': 'Pontos corridos',
  'mata-mata': 'Mata-mata',
  grupos: 'Grupos + mata-mata',
};

export default async function CampeonatosDaLiga({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { payload, usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');
  if (!ehAdminDeLiga(usuario)) redirect('/painel');

  const { ok, erro } = await searchParams;
  const atual = usuario as unknown as UsuarioDeLiga;
  const superadmin = usuario.papel === 'superadmin';
  const ids = idsDasLigasDoUsuario(atual);

  if (!superadmin && ids.length === 0) {
    return (
      <>
        <p className="edicao"><span>Central das Ligas</span><span>Campeonatos</span></p>
        <h1>Campeonatos</h1>
        <div className="cartao">
          <h2>Sem liga vinculada</h2>
          <p className="vazio">Peça ao superadministrador para vincular sua conta a uma liga.</p>
        </div>
      </>
    );
  }

  const [campeonatos, ligas, categorias] = await Promise.all([
    listarCampeonatosParaGestao(payload, atual),
    payload.find({
      collection: 'ligas',
      where: superadmin ? {} : { id: { in: ids } },
      sort: 'nome',
      limit: 200,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'categorias',
      sort: 'nome',
      limit: 100,
      depth: 0,
      overrideAccess: true,
    }),
  ]);

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Campeonatos</span></p>
      <h1>Campeonatos</h1>
      <p className="subtitulo">
        Crie o campeonato, cadastre grupos e jogos e lance os resultados. A classificação é calculada
        automaticamente quando a fonte é “Tabela no sistema”.
      </p>

      {ok ? <p className="aviso aviso-ok">{ok}</p> : null}
      {erro ? <p className="aviso aviso-erro">{erro}</p> : null}

      <div className="cartao">
        <h2>Novo campeonato</h2>
        <form action={criarCampeonato}>
          <div className="grade">
            <div className="campo">
              <label className="rotulo" htmlFor="nome">Nome</label>
              <input id="nome" name="nome" type="text" required maxLength={120} placeholder="Copa da Vila 2027" />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="temporada">Temporada</label>
              <input id="temporada" name="temporada" type="text" required maxLength={20} placeholder="2027" />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="liga">Liga</label>
              <select id="liga" name="liga" required defaultValue="">
                <option value="" disabled>Escolha a liga</option>
                {ligas.docs.map(liga => (
                  <option key={String(liga.id)} value={String(liga.id)}>{String(liga.nome ?? 'Liga')}</option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="modalidade">Modalidade</label>
              <select id="modalidade" name="modalidade" required defaultValue="fut7">
                {MODALIDADES.map(modalidade => (
                  <option key={modalidade.value} value={modalidade.value}>{modalidade.label}</option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="categoria">Categoria (opcional)</label>
              <select id="categoria" name="categoria" defaultValue="">
                <option value="">Sem categoria</option>
                {categorias.docs.map(categoria => (
                  <option key={String(categoria.id)} value={String(categoria.id)}>{String(categoria.nome ?? 'Categoria')}</option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="formato">Formato</label>
              <select id="formato" name="formato" defaultValue="pontos-corridos">
                <option value="pontos-corridos">Pontos corridos</option>
                <option value="grupos">Grupos + mata-mata</option>
                <option value="mata-mata">Mata-mata</option>
              </select>
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="tabelaFonte">Fonte da tabela</label>
              <select id="tabelaFonte" name="tabelaFonte" defaultValue="sistema">
                <option value="sistema">Tabela no sistema (calculada)</option>
                <option value="externa">Tabela externa (link oficial)</option>
              </select>
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="tabelaUrl">URL da tabela oficial (se externa)</label>
              <input id="tabelaUrl" name="tabelaUrl" type="url" placeholder="https://..." />
            </div>
            <div className="campo">
              <label className="rotulo" htmlFor="faseAtual">Fase atual (opcional)</label>
              <input id="faseAtual" name="faseAtual" type="text" maxLength={80} placeholder="Fase de grupos · Rodada 4" />
            </div>
          </div>
          <div className="campo">
            <label className="rotulo" htmlFor="descricao">Descrição (opcional)</label>
            <textarea id="descricao" name="descricao" rows={3} maxLength={500} />
          </div>
          <button className="acao" type="submit">Criar campeonato</button>
        </form>
      </div>

      <div className="cartao">
        <h2>Campeonatos cadastrados</h2>
        {campeonatos.length === 0 ? (
          <p className="vazio">Nenhum campeonato cadastrado ainda.</p>
        ) : (
          <div className="tabela-rolavel">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Campeonato</th>
                  <th>Liga</th>
                  <th>Temporada</th>
                  <th>Formato</th>
                  <th>Tabela</th>
                  <th>Jogos</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {campeonatos.map(campeonato => (
                  <tr key={campeonato.id}>
                    <td><strong>{campeonato.nome}</strong></td>
                    <td>{campeonato.nomeLiga}</td>
                    <td>{campeonato.temporada}</td>
                    <td>{ROTULOS_DE_FORMATO[campeonato.formato] ?? campeonato.formato}</td>
                    <td>{campeonato.tabelaFonte === 'sistema' ? 'No sistema' : 'Externa'}</td>
                    <td>{campeonato.encerrados}/{campeonato.jogos}</td>
                    <td>{campeonato.ativa ? 'Ativo' : 'Inativo'}</td>
                    <td><Link href={`/liga/campeonatos/${campeonato.id}`}>Gerenciar</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="vazio" style={{ marginTop: 20 }}>
        <Link href="/liga">← Gestão da liga</Link> · <Link href="/painel">Meu painel</Link>
      </p>
    </>
  );
}