import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACOES_MENU_CLICAVEIS,
  CONTROLES_MENU_ADMIN,
  construirPaginaMenuAdmin,
  MENUS_CLICAVEIS,
  textoMenuCassino,
} from '../menus.js';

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

test('submenus oferecem ações clicáveis dentro do limite de lista do WhatsApp', () => {
  for (const [nome, menu] of Object.entries(ACOES_MENU_CLICAVEIS)) {
    assert.ok(menu.itens.length > 0, `${nome} deve oferecer ações`);
    assert.ok(menu.itens.length + 1 <= 10, `${nome} deve caber junto com a navegação`);
    const ids = menu.itens.map((item) => item.id);
    assert.equal(new Set(ids).size, ids.length, `${nome} não pode repetir IDs`);
    for (const item of menu.itens) assert.ok(item.comando || item.resposta, `${item.id} precisa ter uma ação`);
  }
  assert.deepEqual(ACOES_MENU_CLICAVEIS.menucassino.itens.filter((item) => item.comando).map((item) => item.comando), ['gold']);
  assert.ok(ACOES_MENU_CLICAVEIS.menujogos.itens.some((item) => item.comando === 'amongus'));
  assert.ok(ACOES_MENU_CLICAVEIS.menuutilidades.itens.some((item) => item.resposta.includes('!clima')));
});

test('painel admin mostra estado atual e oferece o comando inverso permitido', () => {
  const primeiraPagina = construirPaginaMenuAdmin({ antilink: true, antipay: false });
  const antiLink = primeiraPagina.itens.find((item) => item.id.startsWith('menuadmin:toggle:antilink:'));
  const antiPay = primeiraPagina.itens.find((item) => item.id.startsWith('menuadmin:toggle:antipay:'));

  assert.match(antiLink.id, /:off:1$/);
  assert.match(antiLink.titulo, /^✅/);
  assert.match(antiLink.descricao, /toque para desligar/i);
  assert.match(antiPay.id, /:on:1$/);
  assert.match(antiPay.titulo, /^❌/);
  assert.match(antiPay.descricao, /toque para ligar/i);
});

test('painel admin inclui o controle temático de anti-edição', () => {
  const indice = CONTROLES_MENU_ADMIN.findIndex((controle) => controle.id === 'antiedit');
  assert.notEqual(indice, -1);
  const pagina = construirPaginaMenuAdmin({}, Math.floor(indice / 6) + 1);
  const antiEdit = pagina.itens.find((item) => item.id.startsWith('menuadmin:toggle:antiedit:'));
  assert.match(antiEdit.id, /:on:/);
  assert.match(antiEdit.titulo, /Anti-edição/);
});

test('painel admin pagina todos os controles sem ultrapassar 10 linhas do WhatsApp', () => {
  const primeiraPagina = construirPaginaMenuAdmin({});
  assert.equal(primeiraPagina.totalPaginas, Math.ceil(CONTROLES_MENU_ADMIN.length / 6));

  const ids = [];
  for (let pagina = 1; pagina <= primeiraPagina.totalPaginas; pagina += 1) {
    const menu = construirPaginaMenuAdmin({ ia: false, limiteCaracteres: 850 }, pagina);
    assert.equal(menu.pagina, pagina);
    assert.ok(menu.itens.length > 0);
    assert.ok(menu.itens.length + menu.navegacao.length + 1 <= 10);
    assert.ok(menu.itens.every((item) => item.titulo.length <= 24));
    assert.ok(menu.itens.every((item) => item.descricao.length <= 72));
    ids.push(...menu.itens.map((item) => item.id));
  }
  assert.equal(new Set(ids).size, CONTROLES_MENU_ADMIN.length);
  assert.equal(CONTROLES_MENU_ADMIN.length, new Set(CONTROLES_MENU_ADMIN.map((item) => item.id)).size);
  assert.ok(CONTROLES_MENU_ADMIN.every((item) => /^[a-z]+\d*$/.test(item.comando)));
});

test('painel admin trata corretamente IA e limite numérico de caracteres', () => {
  const paginaIa = construirPaginaMenuAdmin({ ia: false, limiteCaracteres: 850 }, 5);
  const paginaAntiRaid = construirPaginaMenuAdmin({}, 2);
  const itemIa = paginaIa.itens.find((item) => item.id.startsWith('menuadmin:toggle:ia:'));
  const itemLimite = paginaIa.itens.find((item) => item.id.startsWith('menuadmin:toggle:limitecaracteres:'));
  const itemAntiRaid = paginaAntiRaid.itens.find((item) => item.id.startsWith('menuadmin:toggle:antiraid:'));
  const itemAntiMencao = paginaAntiRaid.itens.find((item) => item.id.startsWith('menuadmin:toggle:antimencao:'));

  assert.match(itemIa.id, /:on:5$/);
  assert.match(itemLimite.id, /:off:5$/);
  assert.match(itemLimite.descricao, /850/);
  assert.ok(itemAntiRaid);
  assert.match(itemAntiRaid.id, /:on:2$/);
  assert.match(itemAntiRaid.descricao, /5 entrarem em 10s/);
  assert.ok(itemAntiMencao);
  assert.match(itemAntiMencao.id, /:on:2$/);
  assert.match(itemAntiMencao.nome || itemAntiMencao.titulo, /Anti-menção/i);
});

test('seletor geral identifica o painel clicável sem remover a entrada Admin', () => {
  const admin = MENUS_CLICAVEIS.flatMap((secao) => secao.itens).find((item) => item.comando === 'menuadm');
  assert.ok(admin);
  assert.match(admin.descricao, /Painel clicável/i);
});
