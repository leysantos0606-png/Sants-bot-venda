import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEILAO_GOLD_DURACAO_INICIAL_MS,
  LEILAO_GOLD_PRORROGACAO_MS,
  cancelarLeilaoGold,
  criarLeilaoGold,
  finalizarLeilaoGold,
  registrarLanceLeilaoGold,
  validarLeilaoGold,
} from '../gold-auction.js';

const abrir = (overrides = {}) => criarLeilaoGold({
  id: 'a1',
  grupo: 'g1',
  vendedor: 'vendedor',
  item: 'Espada lendária',
  lanceInicial: 100,
  agora: 1000,
  ...overrides,
});

test('abre leilão em Gold com item, preço mínimo e prazo inicial', () => {
  const leilao = abrir();
  assert.equal(leilao.status, 'open');
  assert.equal(leilao.lanceAtual, 0);
  assert.equal(leilao.terminaEm, 1000 + LEILAO_GOLD_DURACAO_INICIAL_MS);
  assert.equal(validarLeilaoGold(leilao), true);
  assert.throws(() => abrir({ item: 'x'.repeat(101) }), /caracteres/);
  assert.throws(() => abrir({ lanceInicial: 0 }), RangeError);
});

test('persiste tipo e ID do item exclusivo e mantém salas antigas como leilão de jogador', () => {
  const exclusivo = abrir({ tipo: 'exclusive', itemId: 'chave-cofre' });
  assert.equal(exclusivo.tipo, 'exclusive');
  assert.equal(exclusivo.itemId, 'chave-cofre');
  assert.equal(validarLeilaoGold(exclusivo), true);
  assert.throws(() => abrir({ tipo: 'exclusive' }), /dados válidos/);

  const jogador = abrir();
  assert.throws(() => registrarLanceLeilaoGold(jogador, { jid: 'vendedor', valor: 100, agora: 2000 }), /não pode dar lance/);
  const leilaoSants = abrir({ tipo: 'exclusive', itemId: 'chave-cofre' });
  assert.doesNotThrow(() => registrarLanceLeilaoGold(leilaoSants, { jid: 'vendedor', valor: 100, agora: 2000 }));

  const legado = abrir();
  delete legado.tipo;
  delete legado.itemId;
  assert.equal(validarLeilaoGold(legado), true);
});

test('rejeita lance baixo, lance do vendedor e saldo fora do limite seguro de regras', () => {
  const leilao = abrir();
  assert.throws(() => registrarLanceLeilaoGold(leilao, { jid: 'a', valor: 99, agora: 2000 }), /pelo menos 100/);
  assert.throws(() => registrarLanceLeilaoGold(leilao, { jid: 'vendedor', valor: 100, agora: 2000 }), /não pode dar lance/);
  registrarLanceLeilaoGold(leilao, { jid: 'a', valor: 100, agora: 2000 });
  assert.throws(() => registrarLanceLeilaoGold(leilao, { jid: 'b', valor: 100, agora: 3000 }), /pelo menos 101/);
  assert.throws(() => registrarLanceLeilaoGold(leilao, { jid: 'b', valor: 1_000_000_000_001, agora: 3000 }), RangeError);
});

test('lance maior substitui o líder e estende o prazo perto do encerramento', () => {
  const leilao = abrir();
  registrarLanceLeilaoGold(leilao, { jid: 'a', valor: 150, agora: 2000 });
  const pertoDoFim = leilao.terminaEm - 5_000;
  const resultado = registrarLanceLeilaoGold(leilao, { jid: 'b', valor: 175, agora: pertoDoFim });
  assert.deepEqual(resultado.lanceAnterior, { jid: 'a', valor: 150 });
  assert.equal(leilao.lider, 'b');
  assert.equal(leilao.lanceAtual, 175);
  assert.equal(leilao.terminaEm, pertoDoFim + LEILAO_GOLD_PRORROGACAO_MS);
});

test('fecha só depois do prazo e impede novos lances', () => {
  const leilao = abrir();
  registrarLanceLeilaoGold(leilao, { jid: 'a', valor: 200, agora: 2000 });
  assert.throws(() => finalizarLeilaoGold(leilao, leilao.terminaEm - 1), /ainda não terminou/);
  assert.deepEqual(finalizarLeilaoGold(leilao, leilao.terminaEm), { lider: 'a', lance: 200 });
  assert.equal(leilao.status, 'finished');
  assert.throws(() => registrarLanceLeilaoGold(leilao, { jid: 'b', valor: 201, agora: leilao.terminaEm }), /não está aceitando/);
});

test('somente o vendedor cancela e o estado devolve o lance em custódia', () => {
  const leilao = abrir();
  registrarLanceLeilaoGold(leilao, { jid: 'a', valor: 120, agora: 2000 });
  assert.throws(() => cancelarLeilaoGold(leilao, 'a', 3000), /Só quem anunciou/);
  assert.deepEqual(cancelarLeilaoGold(leilao, 'vendedor', 3000), { lider: 'a', lance: 120 });
  assert.equal(leilao.status, 'cancelled');
  assert.equal(validarLeilaoGold(leilao), true);
});
