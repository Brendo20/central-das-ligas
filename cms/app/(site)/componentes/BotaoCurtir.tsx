'use client';

import { useActionState } from 'react';
import { curtirAtleta, type EstadoDaCurtida } from '../acoes-curtidas';

export const BotaoCurtir = ({
  alvo,
  curtidas,
  jaCurtiu,
}: {
  alvo: number;
  curtidas: number;
  jaCurtiu: boolean;
}) => {
  const [estado, acao, pendente] = useActionState<EstadoDaCurtida, FormData>(curtirAtleta, {});

  if (jaCurtiu) {
    return (
      <span className="selo ok" title="Você já curtiu este atleta">
        ♥ Curtido · {curtidas}
      </span>
    );
  }

  return (
    <form action={acao} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <input type="hidden" name="alvo" value={alvo} />
      <button className="acao pequena" type="submit" disabled={pendente}>
        {pendente ? 'Curtindo...' : `♥ Curtir · ${curtidas}`}
      </button>
      {estado.erro ? <span className="dica">{estado.erro}</span> : null}
    </form>
  );
};