import { ordemNatural } from '../ordem-natural.js';
import assert from 'node:assert';
const casos = [
  ['Sants apaga essa mensagem', 'delete'],
  ['apaga a mensagem dele @123', 'delete'],
  ['apaga isso', 'delete'],
  ['Sants fecha o grupo', 'fechargp'],
  ['abre o grupo', 'abrirgp'],
  ['Sants promove @123', 'promover'],
  ['expulsa ele @123', 'kick'],
  ['muta @123', 'mutar'],
  ['desmuta @123', 'desmutar'],
  ['liga o anti link', 'antilink'],
  ['desliga o anti spam', 'antispam'],
  ['manda o link do grupo', 'linkgp'],
  ['faz figurinha disso', 'figurinha'],
  ['toca Bloquinho Sem Sentimento', 'play'],
];
for (const [frase, esperado] of casos) assert.equal(ordemNatural(frase)?.comando, esperado, frase);
assert.equal(ordemNatural('oi Sants tudo bem?'), null);
assert.equal(ordemNatural('apaga o fogo da lareira'), null);
assert.deepEqual(ordemNatural('liga o anti link').args, ['on']);
assert.deepEqual(ordemNatural('desliga o anti spam').args, ['off']);
console.log('ordem-natural ok', casos.length);
