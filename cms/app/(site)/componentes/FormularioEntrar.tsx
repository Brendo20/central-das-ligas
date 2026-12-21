'use client';

import { useActionState } from 'react';
import { entrar, type EstadoDoFormulario } from '../acoes';

export const FormularioEntrar = () => {
  const [estado, acao, pendente] = useActionState<EstadoDoFormulario, FormData>(entrar, {});

  return (
    <form action={acao}>
      {estado.erro ? <p className="aviso aviso-erro">{estado.erro}</p> : null}

      <div className="campo">
        <label className="rotulo" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>

      <div className="campo">
        <label className="rotulo" htmlFor="senha">Senha</label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" required />
      </div>

      <button className="acao" type="submit" disabled={pendente}>
        {pendente ? 'Entrando...' : 'Entrar'}
      </button>
    </form>
  );
};