'use client';

import { useActionState } from 'react';
import { registrarAtleta, type EstadoDoFormulario } from '../acoes';
import { MODALIDADES } from '../../../lib/dominio';

export const FormularioCadastro = ({ desligado }: { desligado: boolean }) => {
  const [estado, acao, pendente] = useActionState<EstadoDoFormulario, FormData>(registrarAtleta, {});

  if (estado.ok) {
    return <p className="aviso aviso-ok">{estado.ok}</p>;
  }

  return (
    <form action={acao}>
      {desligado ? (
        <p className="aviso aviso-info">
          O autocadastro está desligado por feature flag. Peça ao superadministrador para habilitar
          <strong> autocadastro-atleta</strong> em Sistema → Flags de recurso.
        </p>
      ) : null}
      {estado.erro ? <p className="aviso aviso-erro">{estado.erro}</p> : null}

      <h2>Conta</h2>
      <div className="grade">
        <div className="campo">
          <label className="rotulo" htmlFor="nome">Nome</label>
          <input id="nome" name="nome" type="text" autoComplete="name" required />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="senha">Senha (mínimo 8 caracteres)</label>
          <input id="senha" name="senha" type="password" autoComplete="new-password" minLength={8} required />
        </div>
      </div>

      <h2 style={{ marginTop: 24 }}>Perfil esportivo</h2>
      <div className="grade">
        <div className="campo">
          <label className="rotulo" htmlFor="nomeEsportivo">Nome esportivo</label>
          <input id="nomeEsportivo" name="nomeEsportivo" type="text" maxLength={60} required />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="nomeCompleto">Nome completo</label>
          <input id="nomeCompleto" name="nomeCompleto" type="text" autoComplete="name" aria-describedby="dica-nome" required />
          <span className="dica" id="dica-nome">Nunca é exibido no portal.</span>
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="dataNascimento">Data de nascimento</label>
          <input id="dataNascimento" name="dataNascimento" type="date" required />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="modalidade">Modalidade</label>
          <select id="modalidade" name="modalidade" defaultValue="fut7">
            {MODALIDADES.map(opcao => (
              <option key={opcao.value} value={opcao.value}>{opcao.label}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="vazio" style={{ marginBottom: 16 }}>
        Menores de 18 anos ficam com o perfil privado até o vínculo com um responsável legal e o
        consentimento serem aprovados.
      </p>

      <button className="acao" type="submit" disabled={pendente || desligado}>
        {pendente ? 'Criando conta...' : 'Criar conta'}
      </button>
    </form>
  );
};