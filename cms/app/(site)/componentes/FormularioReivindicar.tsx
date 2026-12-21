'use client';

import { useActionState } from 'react';
import { reivindicarPerfil, type EstadoDoFormulario } from '../acoes';

export const FormularioReivindicar = ({
  atletas,
}: {
  atletas: Array<{ id: number; nomeEsportivo: string; slug?: string | null }>;
}) => {
  const [estado, acao, pendente] = useActionState<EstadoDoFormulario, FormData>(reivindicarPerfil, {});

  if (atletas.length === 0) {
    return <p className="vazio">Nenhum perfil disponível para reivindicação.</p>;
  }

  return (
    <form action={acao}>
      {estado.erro ? <p className="aviso aviso-erro">{estado.erro}</p> : null}
      {estado.ok ? <p className="aviso aviso-ok">{estado.ok}</p> : null}

      <div className="campo">
        <label className="rotulo" htmlFor="atleta">Perfil existente</label>
        <select id="atleta" name="atleta" required defaultValue="">
          <option value="" disabled>Escolha o perfil</option>
          {atletas.map(atleta => (
            <option key={atleta.id} value={atleta.id}>
              {atleta.nomeEsportivo}{atleta.slug ? ` (${atleta.slug})` : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="campo">
        <label className="rotulo" htmlFor="evidencia">Evidência</label>
        <textarea
          id="evidencia"
          name="evidencia"
          minLength={10}
          maxLength={500}
          placeholder="Como podemos confirmar que este perfil é seu? Ex.: link da súmula, nome da equipe, contato da liga."
          required
        />
      </div>

      <button className="acao" type="submit" disabled={pendente}>
        {pendente ? 'Enviando...' : 'Reivindicar perfil'}
      </button>
    </form>
  );
};