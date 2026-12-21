import assert from 'node:assert/strict';
import { calcularSelo, consolidarRanking } from '../lib/estatisticas';
import {
  ehMenorDeIdade,
  idadeEm,
  normalizarNome,
  slugDeNome,
  validarNomeEsportivo,
} from '../lib/dominio';
import { ehElegivelPublico, perfilPublico, seloDeVerificacao } from '../lib/elegibilidade';
import { idsDeLigas } from '../lib/access';

let verificacoes = 0;
const teste = (nome: string, fn: () => void) => {
  fn();
  verificacoes += 1;
  console.log(`ok - ${nome}`);
};

teste('selo sem revisão aprovada é autodeclarado', () => {
  assert.equal(calcularSelo([]), 'autodeclarado');
});

teste('selo da liga', () => {
  assert.equal(calcularSelo(['liga']), 'revisado-pela-liga');
});

teste('selo do scout', () => {
  assert.equal(calcularSelo(['scout']), 'revisado-pelo-scout');
});

teste('selo das duas trilhas', () => {
  assert.equal(calcularSelo(['liga', 'scout']), 'revisado-por-ambos');
});

const envioBase = {
  id: 1,
  atleta: 10,
  versao: 1,
  metricas: { jogos: 2, gols: 3, assistencias: 1 },
};

teste('envio aprovado pelas duas trilhas entra uma única vez', () => {
  const linhas = consolidarRanking(
    [envioBase],
    [
      { envio: 1, trilha: 'liga', decisao: 'aprovado', versaoDosDados: 1, revisadoEm: '2026-01-01T10:00:00Z' },
      { envio: 1, trilha: 'scout', decisao: 'aprovado', versaoDosDados: 1, revisadoEm: '2026-01-02T10:00:00Z' },
    ],
  );
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].envios, 1);
  assert.equal(linhas[0].metricas.gols, 3);
  assert.equal(linhas[0].selo, 'revisado-por-ambos');
});

teste('envio sem revisão aprovada fica fora do ranking', () => {
  const linhas = consolidarRanking([envioBase], []);
  assert.equal(linhas.length, 0);
});

teste('rejeição tira o envio do ranking', () => {
  const linhas = consolidarRanking(
    [envioBase],
    [{ envio: 1, trilha: 'scout', decisao: 'rejeitado', versaoDosDados: 1, revisadoEm: '2026-01-03T10:00:00Z' }],
  );
  assert.equal(linhas.length, 0);
});

teste('pedido de correção tira o envio do ranking', () => {
  const linhas = consolidarRanking(
    [envioBase],
    [
      { envio: 1, trilha: 'liga', decisao: 'aprovado', versaoDosDados: 1, revisadoEm: '2026-01-03T10:00:00Z' },
      { envio: 1, trilha: 'scout', decisao: 'correcao-solicitada', versaoDosDados: 1, revisadoEm: '2026-01-04T10:00:00Z' },
    ],
  );
  assert.equal(linhas.length, 0);
});

teste('revisão de versão antiga não conta para a versão atual', () => {
  const linhas = consolidarRanking(
    [{ ...envioBase, versao: 2 }],
    [{ envio: 1, trilha: 'scout', decisao: 'aprovado', versaoDosDados: 1, revisadoEm: '2026-01-03T10:00:00Z' }],
  );
  assert.equal(linhas.length, 0);
});

teste('a revisão mais recente da trilha prevalece', () => {
  const linhas = consolidarRanking(
    [envioBase],
    [
      { envio: 1, trilha: 'liga', decisao: 'aprovado', versaoDosDados: 1, revisadoEm: '2026-01-01T10:00:00Z' },
      { envio: 1, trilha: 'liga', decisao: 'rejeitado', versaoDosDados: 1, revisadoEm: '2026-01-02T10:00:00Z' },
    ],
  );
  assert.equal(linhas.length, 0);
});

teste('métricas de envios diferentes somam; trilhas do mesmo envio não duplicam', () => {
  const linhas = consolidarRanking(
    [envioBase, { id: 2, atleta: 10, versao: 1, metricas: { jogos: 1, gols: 2 } }],
    [
      { envio: 1, trilha: 'liga', decisao: 'aprovado', versaoDosDados: 1, revisadoEm: '2026-01-01T10:00:00Z' },
      { envio: 1, trilha: 'scout', decisao: 'aprovado', versaoDosDados: 1, revisadoEm: '2026-01-02T10:00:00Z' },
      { envio: 2, trilha: 'liga', decisao: 'aprovado', versaoDosDados: 1, revisadoEm: '2026-01-03T10:00:00Z' },
    ],
  );
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].envios, 2);
  assert.equal(linhas[0].metricas.gols, 5);
  assert.equal(linhas[0].metricas.jogos, 3);
});

teste('nome normalizado remove acentos e pontuação', () => {
  assert.equal(normalizarNome("João  D'Ávila"), 'joao d avila');
});

teste('slug é estável e seguro para URL', () => {
  assert.equal(slugDeNome("João D'Ávila"), 'joao-d-avila');
  assert.equal(slugDeNome('', 'abc'), 'atleta-abc');
});

teste('nome esportivo genérico é recusado', () => {
  assert.ok(validarNomeEsportivo('teste'));
  assert.ok(validarNomeEsportivo('123'));
  assert.equal(validarNomeEsportivo('Brendo Silva'), null);
});

teste('idade respeita o aniversário do ano corrente', () => {
  assert.equal(idadeEm('2000-01-01', new Date('2026-01-01T12:00:00Z')), 26);
  assert.equal(idadeEm('2000-12-31', new Date('2026-01-01T12:00:00Z')), 25);
  assert.equal(idadeEm('data-invalida'), null);
});

teste('menor de idade é identificado', () => {
  const ano = new Date().getFullYear();
  assert.equal(ehMenorDeIdade(`${ano - 10}-01-01`), true);
  assert.equal(ehMenorDeIdade(`${ano - 30}-01-01`), false);
  assert.equal(ehMenorDeIdade(null), false);
});

teste('perfil só é público com publicado, verificado e visibilidade pública', () => {
  const base = { id: 1, publicado: true, verificado: true, visibilidade: 'publico' };
  assert.equal(ehElegivelPublico(base), true);
  assert.equal(ehElegivelPublico({ ...base, verificado: false }), false);
  assert.equal(ehElegivelPublico({ ...base, publicado: false }), false);
  assert.equal(ehElegivelPublico({ ...base, visibilidade: 'ligas-autorizadas' }), false);
  assert.equal(ehElegivelPublico(null), false);
});

teste('perfil público não expõe dados sensíveis', () => {
  const exposto = perfilPublico({
    id: 7,
    nomeEsportivo: 'Brendo',
    slug: 'brendo',
    modalidade: 'fut7',
    posicoes: ['meia'],
    categoria: { nome: 'Adulto' },
    foto: { url: 'https://exemplo/foto.jpg' },
    bio: 'Meia',
    publicado: true,
    verificado: true,
    visibilidade: 'publico',
    // campos que jamais devem vazar
    ...({ cpf: '000.000.000-00', telefone: '11 99999-0000', email: 'a@b.com' } as object),
  });
  assert.equal(exposto.nomeEsportivo, 'Brendo');
  assert.equal(exposto.categoria, 'Adulto');
  assert.ok(!('cpf' in exposto));
  assert.ok(!('telefone' in exposto));
  assert.ok(!('email' in exposto));
});

teste('selo de verificação cobre central, liga, ambos e nenhum', () => {
  assert.equal(seloDeVerificacao({ verificadoPelaCentral: true, verificadoPelaLiga: true }), 'ambos');
  assert.equal(seloDeVerificacao({ verificadoPelaCentral: true }), 'central');
  assert.equal(seloDeVerificacao({ verificadoPelaLiga: true }), 'liga');
  assert.equal(seloDeVerificacao({}), null);
});

teste('ids de ligas aceitam ids e objetos de relação', () => {
  assert.deepEqual(idsDeLigas({ id: 1, ligas: [3, { id: 5 }] }), [3, 5]);
  assert.deepEqual(idsDeLigas(null), []);
});

console.log(`\n${verificacoes} verificações passaram.`);