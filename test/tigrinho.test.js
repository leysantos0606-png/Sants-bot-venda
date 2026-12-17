import test from 'node:test';
import assert from 'node:assert/strict';
import {
  retornoTeoricoTigrinho,
  sortearTigrinho,
  TIGRINHO_MAX_BET_GOLD,
} from '../tigrinho.js';

function sequencia(...valores) {
  let indice = 0;
  return () => valores[indice++];
}

test('paga a trinca de tigres no multiplicador anunciado', () => {
  const resultado = sortearTigrinho(100, sequencia(0.01, 0.02, 0.03));
  assert.deepEqual(resultado.rolos, ['🐯', '🐯', '🐯']);
  assert.equal(resultado.combinacao, 'trinca');
  assert.equal(resultado.multiplicador, 40);
  assert.equal(resultado.premio, 4000);
});

test('paga duplas e usa prêmio bruto, incluindo a aposta', () => {
  const duplaDiamante = sortearTigrinho(100, sequencia(0.05, 0.06, 0.15));
  assert.deepEqual(duplaDiamante.rolos, ['💎', '💎', '7️⃣']);
  assert.equal(duplaDiamante.multiplicador, 3);
  assert.equal(duplaDiamante.premio, 300);

  const duplaMoeda = sortearTigrinho(100, sequencia(0.7, 0.8, 0.05));
  assert.equal(duplaMoeda.multiplicador, 1);
  assert.equal(duplaMoeda.premio, 100);
});

test('combinação sem símbolos iguais não paga', () => {
  const resultado = sortearTigrinho(500, sequencia(0.01, 0.05, 0.15));
  assert.equal(resultado.combinacao, 'sem-prêmio');
  assert.equal(resultado.multiplicador, 0);
  assert.equal(resultado.premio, 0);
});

test('retorno teórico confere com a tabela publicada no menu', () => {
  assert.ok(Math.abs(retornoTeoricoTigrinho() - 0.950356) < 1e-12);
});

test('rejeita aposta fora do limite, aleatoriedade inválida e sorteador ausente', () => {
  assert.throws(() => sortearTigrinho(0), RangeError);
  assert.throws(() => sortearTigrinho(TIGRINHO_MAX_BET_GOLD + 1), RangeError);
  assert.throws(() => sortearTigrinho(10, () => 1), TypeError);
  assert.throws(() => sortearTigrinho(10, null), TypeError);
});
