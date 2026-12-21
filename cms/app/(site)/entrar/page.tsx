import Link from 'next/link';
import { redirect } from 'next/navigation';
import { sessaoAtual } from '../../../lib/sessao';
import { FormularioEntrar } from '../componentes/FormularioEntrar';

export default async function Entrar() {
  const { usuario } = await sessaoAtual();
  if (usuario) redirect('/painel');

  return (
    <>
      <p className="edicao"><span>Central das Ligas</span><span>Acesso</span></p>
      <h1>Entrar</h1>
      <p className="subtitulo">Use a mesma conta do painel e do portal.</p>

      <div className="cartao" style={{ maxWidth: 420 }}>
        <FormularioEntrar />
        <p className="vazio" style={{ marginTop: 16 }}>
          Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
        </p>
      </div>
    </>
  );
}