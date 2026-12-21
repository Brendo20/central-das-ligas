'use client';

import { useActionState } from 'react';
import { salvarMercado, type EstadoDoMercado } from '../acoes-mercado';
import { DIAS_DA_SEMANA, MODALIDADES, PERIODOS, POSICOES, VISIBILIDADES } from '../../../lib/dominio';

interface Preferencias {
  interesseEmOportunidades: boolean;
  modalidades: string[];
  categorias: number[];
  posicoes: string[];
  cidade: string | null;
  regiao: string | null;
  visibilidade: string;
  exibirContato: boolean;
  disponibilidade: Array<{ dia: string; periodo: string }>;
}

export const FormularioMercado = ({
  preferencias,
  categorias,
}: {
  preferencias: Preferencias;
  categorias: Array<{ id: number; nome: string }>;
}) => {
  const [estado, acao, pendente] = useActionState<EstadoDoMercado, FormData>(salvarMercado, {});
  const marcadas = new Set(preferencias.disponibilidade.map(item => `${item.dia}:${item.periodo}`));

  return (
    <form action={acao}>
      {estado.erro ? <p className="aviso aviso-erro">{estado.erro}</p> : null}
      {estado.ok ? <p className="aviso aviso-ok">{estado.ok}</p> : null}

      <div className="campo">
        <label className="opcoes" style={{ fontWeight: 700 }}>
          <input type="checkbox" name="interesse" defaultChecked={preferencias.interesseEmOportunidades} />
          Tenho interesse em novas oportunidades esportivas
        </label>
        <span className="dica">
          Desligado, seu perfil sai do mercado. Você pode mudar isso a qualquer momento.
        </span>
      </div>

      <div className="grade">
        <div className="campo">
          <span className="rotulo">Modalidades de interesse</span>
          <div className="opcoes">
            {MODALIDADES.map(modalidade => (
              <label key={modalidade.value}>
                <input
                  type="checkbox"
                  name="modalidades"
                  value={modalidade.value}
                  defaultChecked={preferencias.modalidades.includes(modalidade.value)}
                />
                {modalidade.label}
              </label>
            ))}
          </div>
        </div>

        <div className="campo">
          <span className="rotulo">Posições</span>
          <div className="opcoes">
            {POSICOES.map(posicao => (
              <label key={posicao.value}>
                <input
                  type="checkbox"
                  name="posicoes"
                  value={posicao.value}
                  defaultChecked={preferencias.posicoes.includes(posicao.value)}
                />
                {posicao.label}
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="campo">
        <span className="rotulo">Categorias</span>
        <div className="opcoes">
          {categorias.map(categoria => (
            <label key={categoria.id}>
              <input
                type="checkbox"
                name="categorias"
                value={categoria.id}
                defaultChecked={preferencias.categorias.includes(categoria.id)}
              />
              {categoria.nome}
            </label>
          ))}
        </div>
      </div>

      <div className="grade">
        <div className="campo">
          <label className="rotulo" htmlFor="cidade">Cidade</label>
          <input id="cidade" name="cidade" type="text" defaultValue={preferencias.cidade ?? ''} />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="regiao">Região</label>
          <input id="regiao" name="regiao" type="text" defaultValue={preferencias.regiao ?? ''} />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="visibilidade">Quem vê seu perfil no mercado</label>
          <select id="visibilidade" name="visibilidade" defaultValue={preferencias.visibilidade}>
            {VISIBILIDADES.map(visibilidade => (
              <option key={visibilidade.value} value={visibilidade.value}>{visibilidade.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="campo">
        <span className="rotulo">Disponibilidade</span>
        <div className="tabela-disponibilidade">
          <span />
          {PERIODOS.map(periodo => <strong key={periodo.value}>{periodo.label}</strong>)}
          {DIAS_DA_SEMANA.map(dia => (
            <div key={dia.value} style={{ display: 'contents' }}>
              <span>{dia.label}</span>
              {PERIODOS.map(periodo => {
                const chave = `${dia.value}:${periodo.value}`;
                return (
                  <label key={chave} className="marcador">
                    <input
                      type="checkbox"
                      name="disponibilidade"
                      value={chave}
                      defaultChecked={marcadas.has(chave)}
                      aria-label={`${dia.label} pela ${periodo.label}`}
                    />
                  </label>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="campo">
        <label className="opcoes" style={{ fontWeight: 700 }}>
          <input type="checkbox" name="exibirContato" defaultChecked={preferencias.exibirContato} />
          Permitir que ligas autorizadas vejam meu contato
        </label>
        <span className="dica">
          Desligado por padrão. O contato nunca aparece na página pública.
        </span>
      </div>

      <button className="acao" type="submit" disabled={pendente}>
        {pendente ? 'Salvando...' : 'Salvar no mercado'}
      </button>
    </form>
  );
};