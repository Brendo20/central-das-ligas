'use client';

import { useActionState } from 'react';
import { solicitarVinculo, type EstadoDoFormulario } from '../acoes';

interface Equipe {
  id: number;
  nome: string;
  liga?: string | null;
}

export const FormularioVinculo = ({ equipes }: { equipes: Equipe[] }) => {
  const [estado, acao, pendente] = useActionState<EstadoDoFormulario, FormData>(solicitarVinculo, {});

  if (equipes.length === 0) {
    return <p className="vazio">Nenhuma equipe disponível para vínculo ainda.</p>;
  }

  return (
    <form action={acao}>
      {estado.erro ? <p className="aviso aviso-erro">{estado.erro}</p> : null}
      {estado.ok ? <p className="aviso aviso-ok">{estado.ok}</p> : null}

      <div className="campo">
        <label className="rotulo" htmlFor="equipe">Equipe</label>
        <select id="equipe" name="equipe" required defaultValue="">
          <option value="" disabled>Escolha a equipe</option>
          {equipes.map(equipe => (
            <option key={equipe.id} value={equipe.id}>
              {equipe.nome}{equipe.liga ? ` · ${equipe.liga}` : ''}
            </option>
          ))}
        </select>
        <span className="dica">O vínculo é aprovado pela liga da equipe.</span>
      </div>

      <button className="acao" type="submit" disabled={pendente}>
        {pendente ? 'Enviando...' : 'Solicitar vínculo'}
      </button>
    </form>
  );
};