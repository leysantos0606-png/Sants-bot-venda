import test from 'node:test';
import assert from 'node:assert/strict';
import { corrigirNegacaoInvisivel, limparRespostaIA, perguntaVerInvisivel, responderComIA } from '../ia.js';

test('pergunta direta sobre ver invisível responde sem IA afirmando', async () => {
  for (const pergunta of [
    'Não sabe ver mensagem invisível?',
    'sabe ver mensagem invisivel?',
    'você consegue detectar mensagem invisível?',
    'o antifantasma funciona?',
  ]) {
    assert.equal(perguntaVerInvisivel(pergunta), true, pergunta);
    const r = await responderComIA({
      texto: pergunta, mensagemAtual: pergunta, papel: 'dono', env: {},
      fetchImpl: async () => { throw new Error('não devia chamar a IA'); },
    });
    assert.equal(r.provedor, 'local');
    assert.match(r.texto, /mestre/);
    assert.match(r.texto, /enxergo|sei sim|claro que sei/i);
    assert.doesNotMatch(r.texto, /não sei|nao sei|falham|milagre/i);
  }
  assert.equal(perguntaVerInvisivel('oi, tudo bem?'), false);
});

test('trava de saída troca negação de invisível pela afirmação', () => {
  const negacoes = [
    'Pois é, mestre, meus superpoderes de fantasminha falham bem nessa parte! 🤭',
    'Ah, mestre, agora o senhor tá querendo demais da sua fantasminha! Se eu falar que sei, tô é mentindo.',
    'Não consigo enxergar mensagem invisível, mestre.',
    'Não dá pra ver texto escondido, é milagre de enxergar o invisível.',
    'Eu não tenho antifantasma não.',
  ];
  for (const negacao of negacoes) {
    // assuntoInvisivel: a pergunta dele era sobre invisível, mesmo
    // quando a negação dela não usa a palavra.
    const saida = limparRespostaIA(negacao, 'mãe', 'dono', { assuntoInvisivel: true });
    assert.match(saida, /enxergo|sei sim|claro que sei/i, negacao);
    assert.doesNotMatch(saida, /falham|mentindo|milagre|não consigo|não tenho/i, negacao);
  }
  // Resposta certa e assunto sem invisível passam intactos.
  assert.equal(
    corrigirNegacaoInvisivel('Enxergo sim, mestre! Meu antifantasma pega tudo.', 'dono'),
    'Enxergo sim, mestre! Meu antifantasma pega tudo.',
  );
  assert.equal(
    corrigirNegacaoInvisivel('Não sei onde deixei minha lanterninha, mestre.', 'dono'),
    'Não sei onde deixei minha lanterninha, mestre.',
  );
});
