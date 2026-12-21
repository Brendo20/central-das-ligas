'use client';

import { useActionState } from 'react';
import { enviarEstatistica, type EstadoDoFormulario } from '../acoes-scout';

interface Competicao {
  id: number;
  nome: string;
  temporada?: string | null;
  liga?: string | null;
}

export const FormularioEstatistica = ({ competicoes }: { competicoes: Competicao[] }) => {
  const [estado, acao, pendente] = useActionState<EstadoDoFormulario, FormData>(enviarEstatistica, {});

  if (competicoes.length === 0) {
    return <p className="vazio">Nenhuma competição cadastrada. A liga precisa criar a competição antes do envio.</p>;
  }

  return (
    <form action={acao}>
      {estado.erro ? <p className="aviso aviso-erro">{estado.erro}</p> : null}
      {estado.ok ? <p className="aviso aviso-ok">{estado.ok}</p> : null}

      <div className="grade">
        <div className="campo">
          <label className="rotulo" htmlFor="competicao">Competição</label>
          <select id="competicao" name="competicao" required defaultValue="">
            <option value="" disabled>Escolha a competição</option>
            {competicoes.map(competicao => (
              <option key={competicao.id} value={competicao.id}>
                {competicao.nome}{competicao.temporada ? ` · ${competicao.temporada}` : ''}{competicao.liga ? ` · ${competicao.liga}` : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="partida">Partida (opcional)</label>
          <input id="partida" name="partida" type="text" maxLength={80} placeholder="Ex.: Rodada 3 · 12/04" />
        </div>
      </div>

      <div className="grade">
        {[
          ['jogos', 'Jogos'],
          ['gols', 'Gols'],
          ['assistencias', 'Assistências'],
          ['defesas', 'Defesas'],
          ['cartoesAmarelos', 'Cartões amarelos'],
          ['cartoesVermelhos', 'Cartões vermelhos'],
        ].map(([campo, rotulo]) => (
          <div className="campo" key={campo}>
            <label className="rotulo" htmlFor={campo}>{rotulo}</label>
            <input id={campo} name={campo} type="number" min={0} step={1} defaultValue={campo === 'jogos' ? 1 : 0} />
          </div>
        ))}
      </div>

      <div className="campo">
        <label className="rotulo" htmlFor="evidenciaUrl">Evidência (opcional)</label>
        <input id="evidenciaUrl" name="evidenciaUrl" type="text" inputMode="url" placeholder="Link da súmula ou vídeo autorizado" />
        <span className="dica">Súmulas e vídeos ajudam a revisão da liga e do scout.</span>
      </div>

      <button className="acao" type="submit" disabled={pendente}>
        {pendente ? 'Enviando...' : 'Enviar estatística'}
      </button>
    </form>
  );
};