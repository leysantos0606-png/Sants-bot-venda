import test from 'node:test';
import assert from 'node:assert/strict';
import { provocacaoVulgar, fraseRevide } from '../revide-xingamento.js';
test('vulgar com ela detecta', () => {
  assert.equal(provocacaoVulgar('Pq vc n marca minha rola?'), true);
  assert.equal(provocacaoVulgar('manda foto da sua bunda'), true);
  assert.equal(provocacaoVulgar('oi Sants, tudo bem?'), false);
});
test('revide xinga sem repetir seguida', () => {
  const a = fraseRevide(), b = fraseRevide();
  assert.match(a, /caralho|porra|merda|foder|cu|puta|desgra/i);
  assert.notEqual(a, b);
});
