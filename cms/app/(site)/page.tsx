import Link from 'next/link';
import { redirect } from 'next/navigation';
import { sessaoAtual } from '../../lib/sessao';

export default async function Inicio() {
  const { usuario } = await sessaoAtual();
  if (usuario) redirect('/painel');

  return (
    <>
      <p className="edicao">
        <span>Central das Ligas</span>
        <span>Portal do atleta</span>
      </p>
      <h1>Cadastro esportivo, vínculos e histórico</h1>
      <p className="subtitulo">Tudo o que o atleta precisa para existir no portal, em um só lugar.</p>

      <div className="cartao">
        <h2>O que você faz aqui</h2>
        <ul>
          <li>Cria sua conta e o perfil esportivo.</li>
          <li>Reivindica um perfil que já existe no portal.</li>
          <li>Solicita vínculo com ligas e equipes.</li>
          <li>Acompanha aprovações e notificações.</li>
        </ul>
        <p style={{ marginTop: 16 }}>
          <Link className="acao" href="/cadastro">Criar conta</Link>{' '}
          <Link className="acao secundaria" href="/entrar">Já tenho conta</Link>
        </p>
      </div>

      <div className="cartao">
        <h2>É administrador?</h2>
        <p className="vazio">
          O painel editorial, as revisões de estatística e as flags ficam em{' '}
          <Link href="/admin">/admin</Link>.
        </p>
      </div>
    </>
  );
}