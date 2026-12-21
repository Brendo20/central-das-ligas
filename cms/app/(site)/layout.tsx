import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import './estilos.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/inter/900.css';
import '@fontsource/inter/900-italic.css';
import { sessaoAtual } from '../../lib/sessao';
import { podeRevisar, type UsuarioRevisor } from '../../lib/scout';
import { sair } from './acoes';
import { urlDoPortal } from '../../lib/ambiente';

// O portal lê sessão e banco em tempo real; não faz sentido pré-renderizar no build.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Central das Ligas · Portal do atleta',
  description: 'Cadastro, perfil e vínculos de atletas do Fut7 amador.',
};

export default async function Layout({ children }: { children: ReactNode }) {
  const { usuario } = await sessaoAtual();
  const revisor = usuario ? podeRevisar(usuario as unknown as UsuarioRevisor) : false;
  const gestor = usuario?.papel === 'admin-liga' || usuario?.papel === 'superadmin';
  const portal = urlDoPortal();

  return (
    <html lang="pt-BR">
      <body>
        <header className="cabecalho">
          <div className="cabecalho-conteudo">
            <Link className="marca" href="/">
              Central<span> das Ligas</span>
            </Link>
            <nav className="navegacao">
              <Link href="/">Início</Link>
              <Link href="/ranking">Ranking</Link>
              {usuario ? (
                <>
                  <Link href="/painel">Meu painel</Link>
                  <Link href="/destaques">Destaques</Link>
                  <Link href="/estatisticas">Estatísticas</Link>
                  {revisor ? <Link href="/revisao">Revisão</Link> : null}
                  {revisor ? <Link href="/mercado">Mercado</Link> : null}
                  {gestor ? <Link href="/liga">Gestão</Link> : null}
                  <form action={sair} style={{ display: 'inline' }}>
                    <button type="submit">Sair</button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/entrar">Entrar</Link>
                  <Link href="/cadastro">Criar conta</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main className="conteudo">{children}</main>
        <footer className="rodape">
          <span>Central das Ligas · Futebol amador com informação verificada</span>
          <nav aria-label="Institucional" className="rodape-links">
            <a href={`${portal}/termos/`}>Termos</a>
            <a href={`${portal}/privacidade/`}>Privacidade</a>
            <a href={`${portal}/cookies/`}>Cookies</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}