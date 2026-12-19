import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registrarApostaPendente, limparApostaPendente, reembolsarApostasPendentes } from '../apostas-pendentes.js';

const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');

test('escrow soma etapas do poker e limpa no fim', () => {
  const jog = { moedas: 0 };
  registrarApostaPendente(jog, 'poker', 'g1', 500);
  registrarApostaPendente(jog, 'poker', 'g1', 100);
  registrarApostaPendente(jog, 'blackjack', 'g1', 200);
  assert.equal(jog.apostasPendentes.length, 2);
  limparApostaPendente(jog, 'poker', 'g1');
  assert.deepEqual(jog.apostasPendentes.map((e) => e.jogo), ['blackjack']);
});

test('boot reembolsa aposta pendente uma vez so', () => {
  const registro = { moedas: 1000, apostasPendentes: [{ jogo: 'blackjack', chatId: 'g', valor: 300 }, { jogo: 'poker', chatId: 'g', valor: 600 }] };
  const rpg = { '5511@s.whatsapp.net': registro, '123@lid': registro, outro: { moedas: 50 } };
  const r = reembolsarApostasPendentes(rpg);
  assert.equal(r.total, 900);
  assert.equal(r.jogadores, 1);
  assert.equal(registro.moedas, 1900);
  assert.equal(registro.apostasPendentes, undefined);
  assert.equal(reembolsarApostasPendentes(rpg).total, 0);
});

test('transferencias reconferem saldo apos await', () => {
  assert.match(index, /valor > \(eu\.moedas \|\| 0\)\) \{ await responder\('🪙 Saldo insuficiente na carteira/);
  assert.match(index, /quantidade > \(eu\.gold \|\| 0\)\) \{ await responder\('🌟 Saldo de Gold insuficiente/);
  assert.match(index, /valorGold > \(eu\.gold \|\| 0\)\) await responderGold\('🪙 Saldo de Gold insuficiente\.'\)/);
  assert.match(index, /const pagamentoFinal = Math\.min\(pagamento, devidoAtual, eu\.gold \|\| 0\)/);
});

test('blackjack/poker registram escrow e boot reembolsa', () => {
  assert.match(index, /reembolsarApostasPendentes\(RPG\)/);
  assert.match(index, /registrarApostaPendente\(eu, 'blackjack', chatId, aposta\)/);
  assert.match(index, /registrarApostaPendente\(registro, 'poker', jogo\.chatId, 500\)/);
  assert.match(index, /limparApostaPendente\(eu, 'blackjack', chatId\)/);
});
