import Link from 'next/link';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../../lib/sessao';
import { marcarNotificacaoLida } from '../acoes';
import { FormularioPerfil } from '../componentes/FormularioPerfil';
import { FormularioVinculo } from '../componentes/FormularioVinculo';
import { FormularioReivindicar } from '../componentes/FormularioReivindicar';
import { convitesPendentesDoAtleta } from '../../../lib/liga-admin';
import { aceitarConvite, recusarConvite } from '../acoes-liga';

interface Perfil {
  id: number;
  nomeEsportivo: string;
  slug: string;
  modalidade: string;
  visibilidade: string;
  publicado?: boolean | null;
  verificado?: boolean | null;
  verificadoPelaCentral?: boolean | null;
  verificadoPelaLiga?: boolean | null;
  ligaVerificadora?: { nome?: string } | number | null;
  menorDeIdade?: boolean | null;
  bio?: string | null;
  posicoes?: string[] | null;
  categoria?: { nome?: string } | number | null;
}

interface Vinculo {
  id: number;
  equipe: { nome?: string } | number | null;
  status: string;
  solicitadoEm?: string | null;
  liga?: { nome?: string } | number | null;
}

interface Notificacao {
  id: number;
  titulo: string;
  corpo?: string | null;
  lidaEm?: string | null;
  createdAt: string;
}

interface Reivindicacao {
  id: number;
  status: string;
  createdAt: string;
}

const rotuloDeStatus: Record<string, string> = {
  pendente: 'Pendente',
  aprovada: 'Aprovada',
  recusada: 'Recusada',
  cancelada: 'Cancelada',
  enviado: 'Enviado',
  aceito: 'Aceito',
};

const classeDeStatus = (status: string): string => {
  if (['aprovada', 'aceito'].includes(status)) return 'selo ok';
  if (['recusada'].includes(status)) return 'selo recusado';
  return 'selo pendente';
};

const dataCurta = (valor?: string | null): string => {
  if (!valor) return '—';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(data);
};

const nomeDaRelacao = (relacao: { nome?: string } | number | null | undefined): string =>
  relacao && typeof relacao === 'object' && relacao.nome ? relacao.nome : 'Liga';

export default async function Painel({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');

  const { ok, erro } = await searchParams;
  const payload = await obterPayload();

  const perfilResultado = await payload.find({
    collection: 'atletas',
    where: { usuario: { equals: usuario.id } },
    limit: 1,
    depth: 1,
    overrideAccess: false,
    user: usuario as never,
  });
  const perfil = (perfilResultado.docs[0] as unknown as Perfil | undefined) ?? null;

  const vinculos = (await payload.find({
    collection: 'solicitacoes-de-vinculo',
    where: { conta: { equals: usuario.id } },
    sort: '-createdAt',
    limit: 50,
    depth: 1,
    overrideAccess: false,
    user: usuario as never,
  })).docs as unknown as Vinculo[];

  const notificacoes = (await payload.find({
    collection: 'notificacoes',
    where: { usuario: { equals: usuario.id } },
    sort: '-createdAt',
    limit: 8,
    depth: 0,
    overrideAccess: false,
    user: usuario as never,
  })).docs as unknown as Notificacao[];

  const equipes = (await payload.find({
    collection: 'equipes',
    where: { ativo: { equals: true } },
    sort: 'nome',
    limit: 200,
    depth: 1,
    overrideAccess: true,
  })).docs as unknown as Array<{
    id: number;
    nome: string;
    liga?: { nome?: string } | number | null;
  }>;

  const reivindicacoes = (await payload.find({
    collection: 'reivindicacoes-de-perfil',
    where: { solicitante: { equals: usuario.id } },
    sort: '-createdAt',
    limit: 5,
    depth: 0,
    overrideAccess: false,
    user: usuario as never,
  })).docs as unknown as Reivindicacao[];

  // Perfil reivindicável não aparece na leitura pública; consulta restrita ao fluxo de reivindicação.
  const reivindicaveis = perfil
    ? []
    : ((await payload.find({
        collection: 'atletas',
        where: {
          and: [
            { usuario: { exists: false } },
            { reivindicado: { equals: false } },
            { menorDeIdade: { equals: false } },
          ],
        },
        sort: 'nomeEsportivo',
        limit: 50,
        depth: 0,
        overrideAccess: true,
      })).docs as unknown as Array<{ id: number; nomeEsportivo: string; slug?: string | null }>);

  const naoLidas = notificacoes.filter(notificacao => !notificacao.lidaEm).length;
  const reivindicacaoPendente = reivindicacoes.some(item => ['pendente', 'em-analise'].includes(item.status));
  const convites = await convitesPendentesDoAtleta(payload, usuario.id);

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Área do atleta</span></p>
      <h1>Meu painel</h1>
      <p className="subtitulo">
        {usuario.nome} · {usuario.email}
        {naoLidas > 0 ? ` · ${naoLidas} notificação(ões) não lida(s)` : ''}
      </p>

      {ok ? <p className="aviso aviso-ok">{ok}</p> : null}
      {erro ? <p className="aviso aviso-erro">{erro}</p> : null}

      {perfil?.menorDeIdade ? (
        <p className="aviso aviso-info">
          Perfil de menor de idade: a publicação depende de responsável legal autorizado e consentimento.
          Enquanto isso, o perfil permanece privado e fora do mercado e dos cards.
        </p>
      ) : null}

      {!perfil ? (
        <div className="cartao">
          <h2>Sua conta ainda não tem perfil esportivo</h2>
          <p className="vazio" style={{ marginBottom: 16 }}>
            Se o seu cadastro já existe no portal, reivindique o perfil. Não crie um novo para evitar
            registros duplicados.
          </p>
          {reivindicacaoPendente ? (
            <p className="aviso aviso-info">Sua reivindicação está em análise. Você recebe uma notificação quando houver decisão.</p>
          ) : (
            <FormularioReivindicar atletas={reivindicaveis} />
          )}
        </div>
      ) : (
        <>
          <div className="cartao">
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
              <h2 className="nome-atleta">{perfil.nomeEsportivo}</h2>
              <span className={perfil.publicado ? 'selo ok' : 'selo pendente'}>
                {perfil.publicado ? 'Perfil publicado' : 'Perfil privado'}
              </span>
              <span className={perfil.verificado ? 'selo ok' : 'selo pendente'}>
                {perfil.verificado
                  ? perfil.verificadoPelaCentral && perfil.verificadoPelaLiga
                    ? 'Verificado: Central + Liga'
                    : perfil.verificadoPelaLiga
                      ? `Verificado por ${nomeDaRelacao(perfil.ligaVerificadora)}`
                      : 'Verificado pela Central'
                  : 'Aguardando verificação'}
              </span>
              <span className="selo">{perfil.modalidade}</span>
              {perfil.categoria && typeof perfil.categoria === 'object' && perfil.categoria.nome ? (
                <span className="selo">{perfil.categoria.nome}</span>
              ) : null}
            </div>
            <p className="vazio">
              Endereço público: <code>/atleta/{perfil.slug}</code> · visibilidade atual: {perfil.visibilidade}
            </p>
            {!perfil.publicado ? (
              <p className="aviso aviso-info" style={{ marginTop: 12, marginBottom: 0 }}>
                Perfil privado não aparece em busca, mercado, ranking nem cards. Para publicar, ajuste a
                visibilidade para pública e peça a conferência da administração.
              </p>
            ) : null}
          </div>

          <div className="cartao">
            <h2>Meu perfil</h2>
            <FormularioPerfil perfil={perfil} />
          </div>

          <div className="cartao">
            <h2>Estatísticas</h2>
            <p className="vazio" style={{ marginBottom: 16 }}>
              Envie métricas por partida. A liga e a equipe de scout revisam em trilhas independentes.
            </p>
            <Link className="acao" href="/estatisticas">Minhas estatísticas</Link>{' '}
            <Link className="acao secundaria" href="/ranking">Ranking oficial</Link>{' '}
            <Link className="acao secundaria" href="/destaques">Os mais curtidos</Link>{' '}
            <Link className="acao secundaria" href="/mercado/perfil">Meu perfil no mercado</Link>
          </div>

          {convites.length > 0 ? (
            <div className="cartao">
              <h2>Convites recebidos</h2>
              <ul className="lista">
                {convites.map(convite => (
                  <li key={convite.id}>
                    <div>
                      <strong>{convite.nomeEquipe}</strong>
                      <div className="vazio" style={{ fontSize: 13 }}>
                        {convite.nomeLiga}
                        {convite.mensagem ? ` · ${convite.mensagem}` : ''}
                      </div>
                      <div className="quando">{dataCurta(convite.expiraEm)}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <form action={aceitarConvite}>
                        <input type="hidden" name="convite" value={convite.id} />
                        <button className="acao pequena" type="submit">Aceitar</button>
                      </form>
                      <form action={recusarConvite}>
                        <input type="hidden" name="convite" value={convite.id} />
                        <button className="acao secundaria pequena" type="submit">Recusar</button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="duas-colunas">
            <div className="cartao">
              <h2>Vínculos esportivos</h2>
              <FormularioVinculo equipes={equipes.map(equipe => ({
                id: equipe.id,
                nome: equipe.nome,
                liga: equipe.liga && typeof equipe.liga === 'object' ? equipe.liga.nome : null,
              }))} />

              <h2 style={{ marginTop: 24 }}>Histórico</h2>
              {vinculos.length === 0 ? (
                <p className="vazio">Nenhuma solicitação registrada.</p>
              ) : (
                <table className="tabela">
                  <thead>
                    <tr>
                      <th>Liga</th>
                      <th>Equipe</th>
                      <th>Status</th>
                      <th>Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vinculos.map(vinculo => (
                      <tr key={vinculo.id}>
                        <td>{nomeDaRelacao(vinculo.liga)}</td>
                        <td>{nomeDaRelacao(vinculo.equipe)}</td>
                        <td><span className={classeDeStatus(vinculo.status)}>{rotuloDeStatus[vinculo.status] ?? vinculo.status}</span></td>
                        <td>{dataCurta(vinculo.solicitadoEm)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="cartao">
              <h2>Notificações</h2>
              {notificacoes.length === 0 ? (
                <p className="vazio">Nada por aqui ainda.</p>
              ) : (
                <ul className="lista">
                  {notificacoes.map(notificacao => (
                    <li key={notificacao.id}>
                      <div>
                        <strong style={{ fontSize: 14 }}>{notificacao.titulo}</strong>
                        {notificacao.corpo ? (
                          <div className="vazio" style={{ fontSize: 13 }}>{notificacao.corpo}</div>
                        ) : null}
                        <div className="quando">{dataCurta(notificacao.createdAt)}</div>
                      </div>
                      {notificacao.lidaEm ? null : (
                        <form action={marcarNotificacaoLida}>
                          <input type="hidden" name="notificacao" value={notificacao.id} />
                          <button className="acao secundaria pequena" type="submit">Marcar lida</button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {reivindicacoes.length > 0 ? (
                <>
                  <h2 style={{ marginTop: 24 }}>Reivindicações</h2>
                  <ul className="lista">
                    {reivindicacoes.map(item => (
                      <li key={item.id}>
                        <span>Protocolo #{item.id}</span>
                        <span className={classeDeStatus(item.status)}>{rotuloDeStatus[item.status] ?? item.status}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </div>
        </>
      )}
    </>
  );
}