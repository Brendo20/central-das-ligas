import Link from 'next/link';
import { redirect } from 'next/navigation';
import { obterPayload, sessaoAtual } from '../../../lib/sessao';
import { CHAVES_DE_FLAG, flagAtiva } from '../../../lib/flags';
import { FormularioCadastro } from '../componentes/FormularioCadastro';

export default async function Cadastro() {
  const { usuario } = await sessaoAtual();
  if (usuario) redirect('/painel');

  const payload = await obterPayload();
  const liberado = await flagAtiva(payload, CHAVES_DE_FLAG.autocadastroAtleta);

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Cadastro</span></p>
      <h1>Criar conta de atleta</h1>
      <p className="subtitulo">
        A conta e o perfil esportivo são cadastros separados. Se você já tem perfil no portal,
        entre e use a reivindicação em vez de criar outro.
      </p>

      <div className="cartao">
        <FormularioCadastro desligado={!liberado} />
      </div>

      <p className="vazio">
        Já tem conta? <Link href="/entrar">Entrar</Link>
      </p>
    </>
  );
}