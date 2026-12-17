import test from 'node:test';
import assert from 'node:assert/strict';
import {
  abrirCasaMinas,
  criarPartidaMinas,
  multiplicadorMinas,
  premioMinas,
  retornoTeoricoKeno,
  retornoTeoricoPlinko,
  sortearKeno,
  sortearPlinko,
  validarPartidaMinas,
} from '../casino-games.js';
import { TIGRINHO_MAX_BET_GOLD } from '../tigrinho.js';

test('Plinko mostra o caminho e paga a caçapa correspondente', () => {
  const resultado = sortearPlinko(100, () => 0.99);
  assert.equal(resultado.caminho.length, 8);
  assert.equal(resultado.caminho.every((passo) => passo === '↘️'), true);
  assert.equal(resultado.caçapa, 9);
  assert.equal(resultado.multiplicador, 6);
  assert.equal(resultado.premio, 600);
});

test('Plinko tem o retorno teórico anunciado e valida o sorteio', () => {
  assert.ok(Math.abs(retornoTeoricoPlinko() - 0.959375) < 1e-12);
  assert.throws(() => sortearPlinko(0), RangeError);
  assert.throws(() => sortearPlinko(10, () => 1), TypeError);
});

test('Keno sorteia números únicos e paga o multiplicador bruto de cinco acertos', () => {
  const resultado = sortearKeno(100, [5, 4, 3, 2, 1], () => 0);
  assert.deepEqual(resultado.sorteados, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(resultado.acertados, [1, 2, 3, 4, 5]);
  assert.equal(resultado.multiplicador, 500);
  assert.equal(resultado.premio, 50_000);
});

test('Keno calcula retorno teórico e rejeita números inválidos', () => {
  assert.ok(Math.abs(retornoTeoricoKeno() - 0.9711128132180764) < 1e-12);
  assert.throws(() => sortearKeno(10, [1, 1, 2, 3, 4]), RangeError);
  assert.throws(() => sortearKeno(10, [1, 2, 3, 4, 41]), RangeError);
  assert.throws(() => sortearKeno(10, [1, 2, 3, 4]), RangeError);
  assert.throws(() => sortearKeno(10, [1, 2, 3, 4, 5], () => 99), TypeError);
});

test('Mines mantém uma rodada, revela casas seguras e encerra em bomba', () => {
  const partida = criarPartidaMinas(1_000, 3, (max) => max - 1);
  assert.equal(validarPartidaMinas(partida), true);
  assert.deepEqual(partida.minas, [25, 1, 2]);

  const segura = abrirCasaMinas(partida, 3);
  assert.equal(segura.acertou, true);
  assert.deepEqual(segura.partida.abertas, [3]);
  assert.ok(premioMinas(partida.aposta, partida.bombas, 1) > partida.aposta);
  assert.throws(() => abrirCasaMinas(segura.partida, 3), RangeError);

  const bomba = abrirCasaMinas(segura.partida, 1);
  assert.equal(bomba.acertou, false);
  assert.equal(bomba.partida, null);
  assert.equal(bomba.casa, 1);
});

test('Mines aumenta o retorno por casa segura e mantém o prêmio dentro de inteiro seguro', () => {
  assert.equal(multiplicadorMinas(3, 0), 1);
  assert.ok(multiplicadorMinas(3, 4) > multiplicadorMinas(3, 1));
  assert.ok(Number.isSafeInteger(premioMinas(TIGRINHO_MAX_BET_GOLD, 12, 8)));
  assert.throws(() => criarPartidaMinas(10, 4), RangeError);
  assert.throws(() => criarPartidaMinas(10, 3, () => 25), TypeError);
  assert.throws(() => abrirCasaMinas(criarPartidaMinas(10), 26), RangeError);
});
