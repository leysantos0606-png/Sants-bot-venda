import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalizarProtecoes, protecaoAtiva, ordemToggleNatural } from '../protecoes-estado.js';

test('proteção só age com true de verdade; restaurado nasce desligado', () => {
  const g = normalizarProtecoes({ antiaudio: 'off', antilinkgp: true, antispam: 1, antifake: [], antilink: 'on' });
  assert.equal(g.antiaudio, false);
  assert.equal(g.antilinkgp, true);
  assert.equal(g.antispam, false);
  assert.equal(g.antifake, false);
  assert.equal(g.antilink, false);
  assert.equal(protecaoAtiva(g, 'antiaudio'), false);
  assert.equal(protecaoAtiva(g, 'antilinkgp'), true);
  assert.equal(protecaoAtiva({}, 'antiaudio'), false);
});

test('negação nunca liga proteção na conversa', () => {
  assert.equal(ordemToggleNatural('não liga o anti áudio'), null);
  assert.equal(ordemToggleNatural('nao ativa o antiaudio'), null);
  assert.equal(ordemToggleNatural('nunca desliga o antilink'), null);
  assert.equal(ordemToggleNatural('ele falou pra ligar o antiaudio'), null);
  assert.deepEqual(ordemToggleNatural('liga o anti áudio'), { ligar: true, pedido: 'anti áudio' });
  assert.deepEqual(ordemToggleNatural('Sants, desliga o antigp'), { ligar: false, pedido: 'antigp' });
  assert.deepEqual(ordemToggleNatural('quero que desative o anti spam'), { ligar: false, pedido: 'anti spam' });
});

test('index: status mostra listas que removem e botão não alterna cego', () => {
  const src = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(src, /normalizarProtecoes\(g\)/);
  assert.match(src, /Blacklist compartilhada \(Haru\)/);
  assert.match(src, /Advertências neste grupo/);
  assert.match(src, /ordemToggleNatural\(tMin\)/);
  assert.match(src, /protecao \$\{pr\.chave\} \$\{pr\.ativo \? 'off' : 'on'\}/);
  assert.doesNotMatch(src, /alternarProtecao\(gInt/);
});
