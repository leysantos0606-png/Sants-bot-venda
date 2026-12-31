import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { montarRankAtivos, somarAtividade, tituloAtivo } from '../rank-ativos.js';

const PN = (n) => `55119999900${n}@s.whatsapp.net`;
const LID = (n) => `10000000000000${n}@lid`;

test('top ordenado com medalhas, títulos, barra e menções reais', () => {
  const atividade = { [PN(1)]: 1200, [PN(2)]: 300, [PN(3)]: 40, [PN(4)]: 5 };
  const participantes = [1, 2, 3, 4].map((n) => ({ id: PN(n) }));
  const { texto, mentions } = montarRankAtivos(atividade, participantes);
  assert.match(texto, /RANK DOS MAIS ATIVOS/);
  assert.match(texto, /🥇 @551199999001 — \*1\.200\* mensagens/);
  assert.match(texto, /🥈 @551199999002/);
  assert.match(texto, /🥉 @551199999003/);
  assert.match(texto, /4º @551199999004/);
  assert.match(texto, /🔥 Alma do Grupo/);
  assert.match(texto, /▰▰▰▰▰/);
  assert.match(texto, /1\.545\* mensagens contadas de \*4\* pessoas/);
  assert.deepEqual(mentions, [PN(1), PN(2), PN(3), PN(4)]);
});

test('número + LID da mesma pessoa somam numa linha só', () => {
  const atividade = { [PN(1)]: 100, [LID(1)]: 50, [PN(2)]: 120 };
  const participantes = [{ id: LID(1), phoneNumber: PN(1) }, { id: PN(2) }];
  const lista = somarAtividade(atividade, participantes);
  assert.equal(lista.length, 2);
  assert.equal(lista[0].mensagens, 150);
  assert.equal(lista[0].id, LID(1)); // menção pelo id do participante
  assert.equal(lista[1].mensagens, 120);
});

test('alias conhecido (dono número+LID) soma mesmo sem pn no participante', () => {
  const atividade = { [PN(1)]: 80, [LID(1)]: 70, [PN(2)]: 100 };
  const participantes = [{ id: LID(1) }, { id: PN(2) }];
  const lista = somarAtividade(atividade, participantes, { gruposAlias: [[PN(1), LID(1)]] });
  assert.equal(lista.length, 2);
  assert.equal(lista[0].mensagens, 150);
});

test('quem saiu do grupo e a própria Sants ficam fora', () => {
  const atividade = { [PN(1)]: 10, [PN(9)]: 9999, [PN(8)]: 8888 };
  const participantes = [{ id: PN(1) }, { id: PN(8) }];
  const lista = somarAtividade(atividade, participantes, { idsBot: [PN(8)] });
  assert.deepEqual(lista, [{ id: PN(1), mensagens: 10 }]);
});

test('sem participantes (falha ao buscar) usa a contagem salva', () => {
  const lista = somarAtividade({ [PN(1)]: 3, [PN(2)]: 7 }, []);
  assert.deepEqual(lista.map((p) => p.mensagens), [7, 3]);
});

test('grupo sem contagem: texto temático vazio, sem menção', () => {
  const { texto, mentions } = montarRankAtivos({}, [{ id: PN(1) }]);
  assert.match(texto, /Silêncio total/);
  assert.deepEqual(mentions, []);
});

test('quem pediu fora do top 10 vê a própria posição e é mencionado', () => {
  const atividade = {};
  const participantes = [];
  for (let n = 1; n <= 12; n++) {
    atividade[PN(n)] = 100 - n;
    participantes.push({ id: PN(n) });
  }
  const { texto, mentions } = montarRankAtivos(atividade, participantes, { quemPediu: [PN(12)] });
  assert.match(texto, /você tá em \*12º\* com 88 mensagens/);
  assert.ok(mentions.includes(PN(12)));
  assert.equal(mentions.length, 11);
});

test('títulos sobem com a quantidade', () => {
  assert.match(tituloAtivo(10000), /Lenda Viva/);
  assert.match(tituloAtivo(5000), /Guardião da Lanterninha/);
  assert.match(tituloAtivo(100), /Presença Marcante/);
  assert.match(tituloAtivo(1), /Quase um Fantasma/);
});

test('ligado no index: comando, contagem persistente e menu', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  const menus = fs.readFileSync(new URL('../menus.js', import.meta.url), 'utf8');
  assert.match(index, /comando === 'rankativos'/);
  assert.match(index, /cfgGrupo\.atividade\[remetente\] = \(cfgGrupo\.atividade\[remetente\] \|\| 0\) \+ 1/);
  assert.match(index, /montarRankAtivos\(gAtivos\.atividade/);
  assert.match(menus, /!rankativos — Top 10 mais ativos/);
});
