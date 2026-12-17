import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AVIATOR_MAX_BET_GOLD,
  AVIATOR_MAX_MULTIPLIER,
  AVIATOR_RTP,
  estadoAlvoAviator,
  estadoAviator,
  instanteResolucaoAviator,
  multiplicadorAlvoAviatorValido,
  premioAviator,
  sortearCrashAviator,
  tempoAlvoAviator,
} from '../aviator.js';

test('sorteia crashes entre 1x e 100x com distribuição limitada', () => {
  assert.equal(AVIATOR_RTP, 0.99);
  assert.equal(sortearCrashAviator(() => 0), 1);
  assert.equal(sortearCrashAviator(() => 0.5), 1.98);
  assert.equal(sortearCrashAviator(() => 0.999), AVIATOR_MAX_MULTIPLIER);
  assert.ok(sortearCrashAviator(() => 0.73) >= 1);
});

test('rejeita gerador aleatório não finito', () => {
  assert.throws(() => sortearCrashAviator(() => Number.NaN), TypeError);
});

test('multiplicador cresce com o tempo e estado simples continua válido', () => {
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

test('valida alvo com centésimos e calcula o momento do saque automático', () => {
  assert.equal(multiplicadorAlvoAviatorValido(2.5), true);
  assert.equal(multiplicadorAlvoAviatorValido(1), false);
  assert.equal(multiplicadorAlvoAviatorValido(2.555), false);
  assert.equal(multiplicadorAlvoAviatorValido(100.01), false);
  assert.equal(tempoAlvoAviator(2), 6932);
  assert.throws(() => tempoAlvoAviator(1), RangeError);
});

test('agenda a recuperação no alvo ou no crash, o que ocorrer primeiro', () => {
  const inicio = 10_000;
  const metaAntes = { inicio, quedaEm: 3, multiplicadorAlvo: 2.5 };
  const crashAntes = { inicio, quedaEm: 1.5, multiplicadorAlvo: 2 };
  const empate = { inicio, quedaEm: 2, multiplicadorAlvo: 2 };
  assert.equal(instanteResolucaoAviator(metaAntes), inicio + tempoAlvoAviator(2.5));
  assert.equal(instanteResolucaoAviator(crashAntes), inicio + Math.ceil((Math.log(1.5) / 0.1) * 1000));
  assert.equal(instanteResolucaoAviator(empate), inicio + tempoAlvoAviator(2));
  assert.throws(() => instanteResolucaoAviator({ inicio, quedaEm: 1, multiplicadorAlvo: 1 }), RangeError);
});

test('meta alcançada antes do crash paga automaticamente mesmo se o timer atrasar', () => {
  const partida = { aposta: 1000, inicio: 10_000, quedaEm: 3, multiplicadorAlvo: 2.5 };
  const estado = estadoAlvoAviator(partida, 30_000);
  assert.equal(estado.valida, true);
  assert.equal(estado.saqueAutomatico, true);
  assert.equal(estado.caiu, false);
  assert.equal(estado.multiplicador, 2.5);
  assert.equal(premioAviator(partida.aposta, estado.multiplicadorAlvo), 2500);
});

test('crash anterior à meta perde; atingir a meta no mesmo multiplicador saca', () => {
  const antes = { aposta: 1000, inicio: 10_000, quedaEm: 1.5, multiplicadorAlvo: 2 };
  const empate = { aposta: 1000, inicio: 10_000, quedaEm: 2, multiplicadorAlvo: 2 };
  assert.equal(estadoAlvoAviator(antes, 20_000).caiu, true);
  assert.equal(estadoAlvoAviator(antes, 20_000).saqueAutomatico, false);
  assert.equal(estadoAlvoAviator(empate, 20_000).caiu, false);
  assert.equal(estadoAlvoAviator(empate, 20_000).saqueAutomatico, true);
});

test('calcula pagamento bruto arredondado para baixo', () => {
  assert.equal(premioAviator(1001, 1.23), 1231);
  assert.equal(premioAviator(500, 1), 500);
});

test('limita aposta e valida dados de partida', () => {
  assert.equal(estadoAviator({ aposta: AVIATOR_MAX_BET_GOLD + 1, inicio: 1, quedaEm: 2 }, 2).valida, false);
  assert.equal(estadoAlvoAviator({ aposta: 100, inicio: 1, quedaEm: 2 }, 2).valida, false);
  assert.throws(() => premioAviator(AVIATOR_MAX_BET_GOLD + 1, 2), RangeError);
  assert.throws(() => premioAviator(100, AVIATOR_MAX_MULTIPLIER + 1), RangeError);
});
