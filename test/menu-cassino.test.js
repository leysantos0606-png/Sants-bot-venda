import test from 'node:test';
import assert from 'node:assert/strict';
import { MENUS_CLICAVEIS, textoMenuCassino } from '../menus.js';

test('menu Cassino usa o prefixo configurado e só anuncia apostas em Gold', () => {
  const menu = textoMenuCassino('dono@s.whatsapp.net', '#');
  assert.match(menu, /#aviator <Gold> <alvo>/);
  assert.match(menu, /#aviator status/);
  assert.match(menu, /#tigrinho <Gold>/);
  assert.match(menu, /#slots <Gold>/);
  assert.match(menu, /#minas <Gold>/);
  assert.match(menu, /#plinko <Gold>/);
  assert.match(menu, /#keno <Gold>/);
  assert.match(menu, /#bingo abrir <Gold>/);
  assert.match(menu, /#bingo entrar/);
  assert.match(menu, /#leilao itens/);
  assert.match(menu, /#leilao exclusivo \[id\]/);
  assert.match(menu, /#leilao abrir <Gold inicial> <item>/);
  assert.match(menu, /#leilao lance <Gold>/);
  assert.match(menu, /recebe o item automaticamente/);
  assert.match(menu, /Gold vencedor é consumido/);
  assert.match(menu, /maior lance fica reservado/);
  assert.match(menu, /Retorno teórico aproximado: 99%/);
  assert.match(menu, /#cassino <Gold>/);
  assert.match(menu, /Gold da sua carteira/);
  assert.doesNotMatch(menu, /Coins/);
  assert.match(menu, /95,04%/);
  assert.match(menu, /95,94%/);
  assert.match(menu, /97,11%/);
});

test('menu Cassino agrupa os jogos por experiência e informa que o Aviator saca sozinho', () => {
  const menu = textoMenuCassino('dono@s.whatsapp.net', '#');
  assert.match(menu, /O saque é automático na meta/);
  assert.match(menu, /𝐌𝐈𝐍𝐄𝐒 — 𝐑𝐎𝐃𝐀𝐃𝐀 𝐈𝐍𝐓𝐄𝐑𝐀𝐓𝐈𝐕𝐀/);
  assert.match(menu, /𝐏𝐋𝐈𝐍𝐊𝐎 𝐄 𝐊𝐄𝐍𝐎/);
  assert.match(menu, /𝐁𝐈𝐍𝐆𝐎 𝐃𝐄 𝐆𝐑𝐔𝐏𝐎/);
  assert.match(menu, /sorteia uma bola a cada 7s/);
  assert.match(menu, /𝐑𝐎𝐋𝐄𝐓𝐀 𝐄 𝐀𝐏𝐎𝐒𝐓𝐀/);
});

test('menu Cassino está disponível no seletor de menus', () => {
  const item = MENUS_CLICAVEIS.flatMap((secao) => secao.itens).find((entrada) => entrada.comando === 'menucassino');
  assert.ok(item);
  assert.equal(item.titulo, '🎰 Cassino');
  assert.match(item.descricao, /Bingo/);
  assert.match(item.descricao, /Mines, Plinko, Keno/);
});
