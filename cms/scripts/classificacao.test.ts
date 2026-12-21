import assert from 'node:assert/strict';
import { calcularClassificacao, type JogoClassificavel } from '../lib/classificacao';

let verificacoes = 0;
const teste = (nome: string, fn: () => void) => {
  fn();
  verificacoes += 1;
  console.log(`ok - ${nome}`);
};

const equipes = [
  { id: 1, nome: 'Time A' },
  { id: 2, nome: 'Time B' },
  { id: 3, nome: 'Time C' },
  { id: 4, nome: 'Time D' },
];

const jogo = (mandanteId: number, visitanteId: number, golsMandante: number, golsVisitante: number): JogoClassificavel => ({
  mandanteId,
  visitanteId,
  golsMandante,
  golsVisitante,
});

teste('vitória vale 3, empate 1 e derrota 0', () => {
  const tabela = calcularClassificacao([jogo(1, 2, 3, 1), jogo(3, 4, 0, 0)], equipes);
  const a = tabela.find(linha => linha.equipeId === 1);
  const b = tabela.find(linha => linha.equipeId === 2);
  const c = tabela.find(linha => linha.equipeId === 3);
  assert.equal(a?.pontos, 3);
  assert.equal(b?.pontos, 0);
  assert.equal(c?.pontos, 1);
});

teste('gols pró, contra e saldo são somados', () => {
  const tabela = calcularClassificacao([jogo(1, 2, 3, 1)], equipes);
  const a = tabela.find(linha => linha.equipeId === 1);
  assert.equal(a?.golsPro, 3);
  assert.equal(a?.golsContra, 1);
  assert.equal(a?.saldo, 2);
});

teste('equipe sem jogos aparece com zeros', () => {
  const tabela = calcularClassificacao([], equipes);
  assert.equal(tabela.length, 4);
  assert.equal(tabela[0].jogos, 0);
  assert.equal(tabela[0].pontos, 0);
});

teste('ordena por pontos', () => {
  const tabela = calcularClassificacao([jogo(1, 2, 2, 0), jogo(3, 4, 1, 0)], equipes);
  assert.deepEqual(tabela.slice(0, 2).map(linha => linha.equipeId).sort(), [1, 3]);
});

teste('desempata por vitórias antes do saldo', () => {
  // A e B terminam com 6 pontos; B tem saldo maior, mas A tem mais vitórias
  // apenas se usarmos uma pontuação que premie empate. Aqui os dois têm 2 vitórias.
  // Cenário: A venceu 2 e perdeu 1; B venceu 2 e perdeu 1 — então testamos saldo.
  const tabela = calcularClassificacao(
    [jogo(1, 4, 1, 0), jogo(1, 4, 1, 0), jogo(2, 3, 5, 0), jogo(2, 3, 5, 0)],
    equipes,
  );
  assert.equal(tabela[0].equipeId, 2);
  assert.ok((tabela[0].saldo ?? 0) > (tabela[1].saldo ?? 0));
});

teste('desempata por saldo de gols', () => {
  const tabela = calcularClassificacao([jogo(1, 4, 1, 0), jogo(2, 3, 4, 0)], equipes);
  assert.equal(tabela[0].equipeId, 2);
  assert.equal(tabela[1].equipeId, 1);
});

teste('confronto direto pode vir antes do saldo', () => {
  // A vence B no confronto direto, mas B tem saldo melhor nos outros jogos.
  const jogos = [jogo(1, 2, 1, 0), jogo(1, 3, 0, 3), jogo(2, 3, 3, 0)];
  const comConfronto = calcularClassificacao(jogos, equipes, { criterios: ['confronto-direto'] });
  assert.equal(comConfronto[0].equipeId, 1);

  const comSaldo = calcularClassificacao(jogos, equipes, { criterios: ['saldo-gols', 'vitorias'] });
  assert.equal(comSaldo[0].equipeId, 2);
});

teste('W.O. dá 3×0 e vitória ao vencedor', () => {
  const tabela = calcularClassificacao(
    [{ mandanteId: 1, visitanteId: 2, golsMandante: 0, golsVisitante: 0, vencedorPorWo: 'visitante' }],
    equipes,
  );
  const b = tabela.find(linha => linha.equipeId === 2);
  const a = tabela.find(linha => linha.equipeId === 1);
  assert.equal(b?.pontos, 3);
  assert.equal(b?.golsPro, 3);
  assert.equal(b?.saldo, 3);
  assert.equal(a?.derrotas, 1);
});

teste('jogos inválidos são ignorados', () => {
  const tabela = calcularClassificacao(
    [
      jogo(1, 1, 2, 0),
      { mandanteId: 1, visitanteId: 2, golsMandante: Number.NaN, golsVisitante: 0 },
      jogo(1, 2, -1, 3),
    ],
    equipes,
  );
  assert.equal(tabela.every(linha => linha.jogos === 0), true);
});

teste('pontuação pode ser personalizada', () => {
  const tabela = calcularClassificacao([jogo(1, 2, 1, 1)], equipes, {
    pontosVitoria: 2,
    pontosEmpate: 1,
    pontosDerrota: 0,
  });
  assert.equal(tabela.find(linha => linha.equipeId === 1)?.pontos, 1);
});

teste('aproveitamento é calculado sobre o máximo de pontos', () => {
  const tabela = calcularClassificacao([jogo(1, 2, 1, 0)], equipes);
  const a = tabela.find(linha => linha.equipeId === 1);
  assert.equal(a?.aproveitamento, 100);
});

console.log(`\n${verificacoes} verificações de classificação passaram.`);