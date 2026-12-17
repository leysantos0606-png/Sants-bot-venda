import test from 'node:test';
import assert from 'node:assert/strict';
import { MENUS_CLICAVEIS, textoMenuCassino } from '../menus.js';

test('menu Cassino usa o prefixo configurado e Gold como única aposta', () => {
  const menu = textoMenuCassino('dono@s.whatsapp.net', '#');
  assert.match(menu, /#aviator <Gold>/);
  assert.match(menu, /#tigrinho <Gold>/);
  assert.match(menu, /#slots <Gold>/);
  assert.match(menu, /#cassino <Gold>/);
  assert.match(menu, /Gold da sua carteira/);
  assert.doesNotMatch(menu, /Coins/);
  assert.match(menu, /95,04%/);
});

test('menu Cassino está disponível no seletor de menus', () => {
  const item = MENUS_CLICAVEIS.flatMap((secao) => secao.itens).find((entrada) => entrada.comando === 'menucassino');
  assert.ok(item);
  assert.equal(item.titulo, '🎰 Cassino');
});
