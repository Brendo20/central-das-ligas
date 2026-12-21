'use client';

export const BotaoImprimir = () => (
  <button className="acao" type="button" onClick={() => window.print()}>
    Imprimir súmula
  </button>
);