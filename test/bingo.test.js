import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BINGO_MAX_APOSTA_GOLD,
  BINGO_MAX_JOGADORES,
  BINGO_MIN_JOGADORES,
  BINGO_INTERVALO_MS,
  calcularPremioBingo,
  criarCartelaBingo,
  criarSalaBingo,
  dividirPremioBingo,
  entrarSalaBingo,
  iniciarSalaBingo,
  rotuloBolaBingo,
  sortearBolaBingo,
  temBingo,
  textoCartelaBingo,
  validarSalaBingo,
} from '../bingo.js';

const rngZero = () => 0;

test('gera cartela 5×5 com ranges B-I-N-G-O, números únicos e casa livre', () => {
  const cartela = criarCartelaBingo(rngZero);
  assert.equal(cartela.length, 5);
  assert.ok(cartela.every((linha) => linha.length === 5));
  assert.equal(cartela[2][2], null);
  const intervalos = [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75]];
  for (let coluna = 0; coluna < 5; coluna += 1) {
    const valores = cartela.map((linha) => linha[coluna]).filter((n) => n !== null);
    assert.equal(new Set(valores).size, valores.length);
    assert.ok(valores.every((n) => n >= intervalos[coluna][0] && n <= intervalos[coluna][1]));
  }
  assert.match(textoCartelaBingo(cartela), /B \|  I \|  N \|  G \|  O/);
});

test('abre sala, exige dois participantes e aceita entrada até o limite', () => {
  const sala = criarSalaBingo({ id: 'g1', host: 'a', aposta: 100, aleatorioInt: rngZero, agora: 1000 });
  assert.equal(sala.status, 'lobby');
  assert.throws(() => iniciarSalaBingo(sala, 'a', 2000), /pelo menos dois/);
  assert.throws(() => entrarSalaBingo(sala, 'a', rngZero), /já entrou/);
  entrarSalaBingo(sala, 'b', rngZero);
  assert.throws(() => iniciarSalaBingo(sala, 'b', 2000), /Só quem abriu/);
  iniciarSalaBingo(sala, 'a', 2000);
  assert.equal(sala.status, 'running');
  assert.equal(sala.proximoSorteioEm, 2000 + BINGO_INTERVALO_MS);
  assert.equal(validarSalaBingo(sala), true);
  assert.throws(() => criarSalaBingo({ id: 'x', host: 'a', aposta: BINGO_MAX_APOSTA_GOLD + 1, aleatorioInt: rngZero }), RangeError);
  assert.equal(BINGO_MIN_JOGADORES, 2);
});

test('sorteia uma bola sem repetição e encerra automaticamente ao formar uma linha', () => {
  const sala = criarSalaBingo({ id: 'g2', host: 'a', aposta: 250, aleatorioInt: rngZero, agora: 1000 });
  entrarSalaBingo(sala, 'b', rngZero);
  iniciarSalaBingo(sala, 'a', 2000);
  const linha = sala.jogadores.a.cartela[0];
  sala.bolas = linha.slice(0, 4);
  const bolaFinal = linha[4];
  const restantes = Array.from({ length: 75 }, (_, i) => i + 1).filter((n) => !sala.bolas.includes(n));
  const resultado = sortearBolaBingo(sala, (max) => restantes.indexOf(bolaFinal), 5000);
  assert.equal(resultado.bola, bolaFinal);
  assert.deepEqual(resultado.vencedores, ['a', 'b']);
  assert.equal(resultado.encerrada, true);
  assert.equal(sala.status, 'finished');
  assert.equal(new Set(resultado.chamadas).size, resultado.chamadas.length);
  assert.match(rotuloBolaBingo(bolaFinal), /^[BINGO]-\d{2}$/);
  assert.equal(temBingo(sala.jogadores.a.cartela, sala.bolas), true);
  assert.equal(calcularPremioBingo(sala), 500);
});

test('divide o pote de forma inteira e determinística entre ganhadores', () => {
  const partes = dividirPremioBingo(1001, ['b', 'a']);
  assert.deepEqual(partes, { a: 501, b: 500 });
  assert.equal(Object.values(partes).reduce((soma, valor) => soma + valor, 0), 1001);
  assert.equal(BINGO_MAX_JOGADORES, 30);
  assert.throws(() => dividirPremioBingo(100, []), RangeError);
});
