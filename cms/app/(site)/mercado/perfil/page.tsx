import Link from 'next/link';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../../../lib/sessao';
import { CHAVES_DE_FLAG, flagAtiva } from '../../../../lib/flags';
import { preferenciasDoAtleta } from '../../../../lib/mercado';
import { FormularioMercado } from '../../componentes/FormularioMercado';

export const dynamic = 'force-dynamic';

export default async function MercadoPerfil() {
  const { usuario } = await sessaoAtual();
  if (!usuario) redirect('/entrar');

  const payload = await obterPayload();
  const liberado = await flagAtiva(payload, CHAVES_DE_FLAG.mercadoDeAtletas);

  const perfilResultado = await payload.find({
    collection: 'atletas',
    where: { usuario: { equals: usuario.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const perfil = perfilResultado.docs[0] as { id: number; nomeEsportivo?: string; menorDeIdade?: boolean } | undefined;

  const categorias = (await payload.find({
    collection: 'categorias',
    where: { ativo: { equals: true } },
    sort: 'nome',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })).docs as unknown as Array<{ id: number; nome: string }>;

  const preferencias = perfil ? await preferenciasDoAtleta(payload, perfil.id) : null;

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Mercado de atletas</span></p>
      <h1>Meu perfil no mercado</h1>
      <p className="subtitulo">
        {perfil?.nomeEsportivo ?? 'Atleta'} · você controla o que as ligas veem e pode atualizar quando quiser.
      </p>

      {!liberado ? (
        <p className="aviso aviso-info">
          O Mercado de Atletas está desligado por feature flag. Peça ao superadministrador para ativar
          <strong> mercado-de-atletas</strong>.
        </p>
      ) : null}

      {!perfil ? (
        <div className="cartao">
          <h2>Perfil necessário</h2>
          <p className="vazio" style={{ marginBottom: 16 }}>
            O mercado usa o perfil esportivo vinculado à sua conta.
          </p>
          <Link className="acao" href="/painel">Ir para o painel</Link>
        </div>
      ) : perfil.menorDeIdade ? (
        <p className="aviso aviso-info">
          Atletas menores não participam do Mercado de Atletas. O perfil fica fora da lista por proteção
          de dados e localização.
        </p>
      ) : liberado && preferencias ? (
        <>
          <div className="cartao">
            <h2>Preferências e disponibilidade</h2>
            <FormularioMercado
              preferencias={preferencias}
              categorias={categorias.map(categoria => ({ id: categoria.id, nome: categoria.nome }))}
            />
          </div>
          <p className="vazio">
            Só ligas autorizadas e a equipe de scout veem seu perfil no mercado. Seu contato nunca aparece
            na página pública. <Link href="/painel">Voltar ao painel</Link>
          </p>
        </>
      ) : (
        <p className="vazio">Nenhum perfil disponível.</p>
      )}
    </>
  );
}