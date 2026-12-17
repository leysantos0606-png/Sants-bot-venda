import test from 'node:test';
import assert from 'node:assert/strict';
import {
  avaliarRespostaMemoria,
  respostaPareceSequenciaMemoria,
  SIMBOLOS_MEMORIA,
  sortearSequenciaMemoria,
} from '../memory-game.js';

test('a sequência da memória é aleatória, curta e sem símbolos repetidos', () => {
  const sequencia = sortearSequenciaMemoria(() => 0.25, 5);
  assert.equal(sequencia.length, 5);
  assert.equal(new Set(sequencia).size, 5);
  assert.ok(sequencia.every((simbolo) => SIMBOLOS_MEMORIA.includes(simbolo)));
});

test('o jogo aceita os emojis na ordem, com ou sem espaços', () => {
  const sequencia = ['👻', '🏮', '🌸', '🦋', '✨'];
  assert.equal(respostaPareceSequenciaMemoria('👻 🏮 🌸 🦋 ✨'), true);
  assert.equal(avaliarRespostaMemoria(sequencia, '👻🏮🌸🦋✨'), true);
  assert.equal(avaliarRespostaMemoria(sequencia, '👻🏮🌸🦋✨️'), true);
  assert.equal(avaliarRespostaMemoria(sequencia, '👻 🏮 🦋 🌸 ✨'), false);
});

test('texto comum não é tratado como tentativa de resposta da memória', () => {
  assert.equal(respostaPareceSequenciaMemoria('oi gente'), false);
  assert.equal(respostaPareceSequenciaMemoria(''), false);
});

test('o sorteio rejeita tamanho ou gerador aleatório inválido', () => {
  assert.throws(() => sortearSequenciaMemoria(Math.random, 0), RangeError);
  assert.throws(() => sortearSequenciaMemoria(() => 1), RangeError);
});
