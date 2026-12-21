'use client';

import { useActionState } from 'react';
import { atualizarPerfil, type EstadoDoFormulario } from '../acoes';
import { MODALIDADES, POSICOES, VISIBILIDADES } from '../../../lib/dominio';

interface Perfil {
  nomeEsportivo?: string | null;
  bio?: string | null;
  visibilidade?: string | null;
  modalidade?: string | null;
  posicoes?: string[] | null;
}

export const FormularioPerfil = ({ perfil }: { perfil: Perfil }) => {
  const [estado, acao, pendente] = useActionState<EstadoDoFormulario, FormData>(atualizarPerfil, {});

  return (
    <form action={acao}>
      {estado.erro ? <p className="aviso aviso-erro">{estado.erro}</p> : null}
      {estado.ok ? <p className="aviso aviso-ok">{estado.ok}</p> : null}

      <div className="grade">
        <div className="campo">
          <label className="rotulo" htmlFor="nomeEsportivo">Nome esportivo</label>
          <input id="nomeEsportivo" name="nomeEsportivo" type="text" maxLength={60} defaultValue={perfil.nomeEsportivo ?? ''} required />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="modalidade">Modalidade</label>
          <select id="modalidade" name="modalidade" defaultValue={perfil.modalidade ?? 'fut7'}>
            {MODALIDADES.map(opcao => (
              <option key={opcao.value} value={opcao.value}>{opcao.label}</option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="visibilidade">Visibilidade do perfil</label>
          <select id="visibilidade" name="visibilidade" defaultValue={perfil.visibilidade ?? 'ligas-autorizadas'}>
            {VISIBILIDADES.map(opcao => (
              <option key={opcao.value} value={opcao.value}>{opcao.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="campo">
        <span className="rotulo">Posições</span>
        <div className="opcoes">
          {POSICOES.map(opcao => (
            <label key={opcao.value}>
              <input
                type="checkbox"
                name="posicoes"
                value={opcao.value}
                defaultChecked={(perfil.posicoes ?? []).includes(opcao.value)}
              />
              {opcao.label}
            </label>
          ))}
        </div>
      </div>

      <div className="campo">
        <label className="rotulo" htmlFor="bio">Bio</label>
        <textarea id="bio" name="bio" maxLength={400} defaultValue={perfil.bio ?? ''} />
      </div>

      <button className="acao" type="submit" disabled={pendente}>
        {pendente ? 'Salvando...' : 'Salvar perfil'}
      </button>
    </form>
  );
};