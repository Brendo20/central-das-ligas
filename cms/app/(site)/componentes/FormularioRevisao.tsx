'use client';

import { useActionState } from 'react';
import { revisarEstatistica, type EstadoDoFormulario } from '../acoes-scout';

export const FormularioRevisao = ({
  envioId,
  trilhaPadrao,
  podeEscolherTrilha,
}: {
  envioId: number;
  trilhaPadrao: 'liga' | 'scout';
  podeEscolherTrilha: boolean;
}) => {
  const [estado, acao, pendente] = useActionState<EstadoDoFormulario, FormData>(revisarEstatistica, {});

  return (
    <form action={acao} style={{ marginTop: 12 }}>
      <input type="hidden" name="envio" value={envioId} />
      {estado.erro ? <p className="aviso aviso-erro">{estado.erro}</p> : null}
      {estado.ok ? <p className="aviso aviso-ok">{estado.ok}</p> : null}

      <div className="grade">
        <div className="campo">
          <label className="rotulo" htmlFor={`decisao-${envioId}`}>Decisão</label>
          <select id={`decisao-${envioId}`} name="decisao" required defaultValue="">
            <option value="" disabled>Escolha a decisão</option>
            <option value="aprovado">Aprovar</option>
            <option value="correcao-solicitada">Solicitar correção</option>
            <option value="rejeitado">Rejeitar</option>
          </select>
        </div>

        {podeEscolherTrilha ? (
          <div className="campo">
            <label className="rotulo" htmlFor={`trilha-${envioId}`}>Trilha</label>
            <select id={`trilha-${envioId}`} name="trilha" defaultValue="scout">
              <option value="liga">Liga responsável</option>
              <option value="scout">Equipe de scout</option>
            </select>
          </div>
        ) : (
          <input type="hidden" name="trilha" value={trilhaPadrao} />
        )}
      </div>

      <div className="campo">
        <label className="rotulo" htmlFor={`observacoes-${envioId}`}>Observações</label>
        <textarea
          id={`observacoes-${envioId}`}
          name="observacoes"
          minLength={5}
          maxLength={500}
          required
          placeholder="O que foi conferido e qual a justificativa da decisão."
        />
      </div>

      <button className="acao" type="submit" disabled={pendente}>
        {pendente ? 'Registrando...' : 'Registrar revisão'}
      </button>
    </form>
  );
};