import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AVIATOR_MAX_BET_GOLD,
  AVIATOR_MAX_MULTIPLIER,
  estadoAviator,
  premioAviator,
  sortearCrashAviator,
} from '../aviator.js';

test('sorteia crashes entre 1x e 100x com distribuição limitada', () => {
  assert.equal(sortearCrashAviator(() => 0), 1);
  assert.equal(sortearCrashAviator(() => 0.5), 1.94);
  assert.equal(sortearCrashAviator(() => 0.999), AVIATOR_MAX_MULTIPLIER);
  assert.ok(sortearCrashAviator(() => 0.73) >= 1);
});

test('rejeita gerador aleatório não finito', () => {
  assert.throws(() => sortearCrashAviator(() => Number.NaN), TypeError);
});

test('multiplicador cresce com o tempo e saque antes do crash permanece válido', () => {
  const partida = { aposta: 1000, inicio: 10_000, quedaEm: 2 };
  const cedo = estadoAviator(partida, 11_000);
  const tarde = estadoAviator(partida, 16_000);
  assert.equal(cedo.valida, true);
  assert.equal(cedo.caiu, false);
  assert.equal(cedo.multiplicador, 1.1);
  assert.equal(tarde.caiu, false);
  assert.ok(tarde.multiplicador > cedo.multiplicador);
});

test('detecta queda após o limite temporal do multiplicador sorteado', () => {
  const partida = { aposta: 1000, inicio: 20_000, quedaEm: 2 };
  assert.equal(estadoAviator(partida, 26_000).caiu, false);
  const resultado = estadoAviator(partida, 27_000);
  assert.equal(resultado.caiu, true);
  assert.equal(resultado.multiplicador, 2);
});

test('calcula pagamento bruto arredondado para baixo', () => {
  assert.equal(premioAviator(1001, 1.23), 1231);
  assert.equal(premioAviator(500, 1), 500);
});

test('limita aposta e valida dados de partida', () => {
  assert.equal(estadoAviator({ aposta: AVIATOR_MAX_BET_GOLD + 1, inicio: 1, quedaEm: 2 }, 2).valida, false);
  assert.throws(() => premioAviator(AVIATOR_MAX_BET_GOLD + 1, 2), RangeError);
  assert.throws(() => premioAviator(100, AVIATOR_MAX_MULTIPLIER + 1), RangeError);
});
