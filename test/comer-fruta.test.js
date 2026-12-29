import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FRUTAS_COMER, sortearComerFruta } from '../comer-fruta.js';
import { ACOES, textoMenuBrincadeiras } from '../menus.js';

test('#comer: 10 frutas, cada uma com GIF próprio', () => {
  assert.equal(FRUTAS_COMER.length, 10);
  assert.deepEqual(FRUTAS_COMER.map((f) => f.nome),
    ['maçã', 'morango', 'uva', 'melancia', 'banana', 'laranja', 'abacaxi', 'manga', 'cereja', 'pera']);
  assert.equal(new Set(FRUTAS_COMER.map((f) => f.gif)).size, 10);
  for (const f of FRUTAS_COMER) assert.match(f.gif, /^https:\/\//);
});

test('#comer: GIF de cada fruta está ligado no index (comer_<fruta>)', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  for (const f of FRUTAS_COMER) {
    assert.ok(index.includes(`comer_${f.chave}: ['${f.gif}']`), `GIF da ${f.nome} fora do index`);
    assert.ok(index.includes(`comer_${f.chave}: 'nom'`), `chave comer_${f.chave} fora do GIF_ACAO`);
  }
  assert.ok(index.includes("comando === 'comer'"), 'handler do #comer ausente');
  // #setgif comer: chave comer continua no GIF_ACAO e custom tem prioridade.
  assert.ok(index.includes("comer: 'nom'"));
  assert.ok(index.includes("'comer.mp4'"));
});

test('#comer: não repete fruta nem frase seguida', () => {
  let ultimaFruta = null; let ultimaFrase = null;
  for (let i = 0; i < 200; i++) {
    const s = sortearComerFruta({ ultimaFruta, ultimaFrase });
    assert.notEqual(s.fruta.chave, ultimaFruta);
    assert.notEqual(s.indiceFrase, ultimaFrase);
    assert.ok(s.texto.toLowerCase().includes(s.fruta.nome), s.texto);
    ultimaFruta = s.fruta.chave; ultimaFrase = s.indiceFrase;
  }
});

test('#comer marcando pessoa: oferece a fruta, sem texto sexual', () => {
  for (let i = 0; i < 50; i++) {
    const s = sortearComerFruta({ alvo: '5511999999999' });
    assert.ok(s.texto.includes('@5511999999999'), s.texto);
    assert.ok(s.texto.toLowerCase().includes(s.fruta.nome), s.texto);
    assert.doesNotMatch(s.texto, /comeu @|sexo|gozar/i);
  }
});

test('#comer saiu das ações "comeu @pessoa" e entrou no menu', () => {
  assert.equal(ACOES.comer, undefined);
  const menu = textoMenuBrincadeiras(false, '#');
  assert.ok(menu.includes('#comer'), 'menu sem #comer');
  assert.ok(menu.includes('fruta sorteada'), 'menu sem descrição da fruta');
});
