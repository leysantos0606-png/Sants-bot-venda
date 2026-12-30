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
  ['Sants limpa o grupo', 'limpar'],
  ['limpa o chat', 'limpar'],
];
for (const [frase, esperado] of casos) assert.equal(ordemNatural(frase)?.comando, esperado, frase);
assert.equal(ordemNatural('oi Sants tudo bem?'), null);
assert.equal(ordemNatural('apaga o fogo da lareira'), null);
assert.deepEqual(ordemNatural('liga o anti link').args, ['on']);
assert.deepEqual(ordemNatural('desliga o anti spam').args, ['off']);
// Citando mensagem da Sants: vale pra tudo, sem falar o nome.
const citando = [
  ['apaga essa mensagem', 'delete'],
  ['fecha o grupo', 'fechargp'],
  ['quero que feche o grupo', 'fechargp'],
  ['pode abrir o grupo?', 'abrirgp'],
  ['promove ele @123', 'promover'],
  ['quero que expulse ele @123', 'kick'],
  ['liga o anti link', 'antilink'],
  ['manda o link do grupo', 'linkgp'],
  ['faz figurinha disso', 'figurinha'],
  ['quero que toque Bloquinho', 'play'],
  ['limpa o grupo', 'limpar'],
  ['quero que limpe o chat', 'limpar'],
];
for (const [frase, esperado] of citando) assert.equal(ordemNatural(frase, { citouSants: true })?.comando, esperado, 'citando: ' + frase);
// Citando outra pessoa / conversa normal: não vira ordem.
assert.equal(ordemNatural('quero que feche o grupo', { citouSants: false })?.comando, 'fechargp');
assert.equal(ordemNatural('oi tudo bem?', { citouSants: true }), null);
assert.equal(ordemNatural('que legal isso', { citouSants: true }), null);
console.log('ordem-natural ok', casos.length + citando.length);
// Marcar todo mundo + varredura de ordens + anti-fingimento
import { ehOrdemNaoEntendida } from '../ordem-natural.js';
const novas = [
  ['marca todo mundo', 'marcartodos'], ['Sants marca todos', 'marcartodos'],
  ['quero que marque todo mundo', 'marcartodos'], ['chama todo mundo', 'marcartodos'],
  ['manda o menu', 'menu'], ['quem sao os admins', 'admins'],
  ['quantos membros tem', 'membros'], ['adverte ele @123', 'adv'],
  ['coloca ele na lista negra @123', 'blacklist'], ['reinicia', 'reiniciar'],
  ['liga o rpg', 'rpg'], ['desliga a ia', 'ia'], ['joga velha', 'velha'],
  ['mostra meu status', 'statusrpg'], ['manda recado pra sua mae: te amo', 'recadomae'],
];
for (const [frase, esperado] of novas) assert.equal(ordemNatural(frase, { citouSants: true })?.comando, esperado, frase);
assert.equal(ehOrdemNaoEntendida('Sants fixa a mensagem do grupo'), true);
assert.equal(ehOrdemNaoEntendida('marca todo mundo', { citouSants: true }), false);
assert.equal(ehOrdemNaoEntendida('oi Sants tudo bem?'), false);
console.log('ordem-natural novas ok', novas.length);
// Proteções anti-* todas (29/12): antigp = antilinkgp
const antis = [
  ['liga o antigp','antilinkgp','on'],['liga o anti gp','antilinkgp','on'],
  ['ativa o antigp','antilinkgp','on'],['desliga o antigp','antilinkgp','off'],
  ['liga o anti grupo','antilinkgp','on'],['Sants liga o antigp','antilinkgp','on'],
  ['desliga o antilink','antilink','off'],['liga o antilink2','antilink2','on'],
  ['liga o antispam','antispam','on'],['liga o antifake','antifake','on'],
  ['liga o antitrava','antitrava','on'],['liga o antiroubo','antiroubo','on'],
  ['liga o antidelete','antidelete','on'],['liga o antipalavra','antipalavrao','on'],
  ['liga o antifantasma','antifantasma','on'],['liga o antipv','antipv','on'],
  ['liga o antipay','antipay','on'],['liga o antivideo','antivideo','on'],
  ['liga o anti foto','antiimg','on'],['liga o antiaudio','antiaudio','on'],
  ['liga o antidoc','antidoc','on'],['liga o anti telefone','antictt','on'],
  ['liga o anti figurinha','antisticker','on'],['liga o anticatalogo','anticatalogo','on'],
  ['liga o anti localizacao','antiloc','on'],['liga o antistatus','antistatus','on'],
  ['liga o anti enquete','antinotas','on'],['liga o anti chamada','antiligar','on'],
  ['ligar o antigp','antilinkgp','on'],['liga o antigp do grupo','antilinkgp','on'],
];
for (const [frase, cmd, arg] of antis) {
  const r = ordemNatural(frase, { citouSants: true });
  assert.equal(r?.comando, cmd, frase); assert.deepEqual(r.args, [arg], frase);
}
assert.equal(ehOrdemNaoEntendida('liga o antigp', { citouSants: true }), false);
console.log('ordem-natural antis ok', antis.length);
// Revelar invisível (29/12): citando a mensagem, ela mostra o texto limpo
const revelar = [
  'revela essa mensagem', 'Sants revela essa mensagem', 'o que tem aí?',
  'o que ele escreveu?', 'o que tá escondido aí', 'mostra o que tá escondido',
  'quero que revele essa mensagem', 'revela o invisível',
];
for (const frase of revelar) assert.equal(ordemNatural(frase, { citouMensagem: true })?.comando, 'revelar', frase);
assert.equal(ordemNatural('o que tem aí?', {}), null);
assert.equal(ordemNatural('oi tudo bem?', { citouMensagem: true }), null);
console.log('ordem-natural revelar ok', revelar.length);
// Quem é a dona/o dono do grupo de verdade (30/12): citando/marcando/
// pelo nome ela fala a pessoa real, sem cair na conversa.
const quemDono = [
  ['fala quem é a dona do grupo', 'f'], ['quem é o dono do grupo?', 'm'],
  ['Sants fala qm e a dona do grupo', 'f'], ['diz quem é o dono desse grupo', 'm'],
  ['quero que fale quem é a dona do grupo', 'f'], ['fala a dona do grupo', 'f'],
  ['a dona do grupo é quem?', 'f'], ['fala quem é a dona do grupo @5511999999999', 'f'],
];
for (const [frase, genero] of quemDono) {
  const r = ordemNatural(frase, { citouSants: true });
  assert.equal(r?.comando, 'quemdonogrupo', frase);
  assert.deepEqual(r.args, [genero], frase);
}
for (const frase of ['diz quem manda aqui', 'quem manda aqui?', 'Sants, quem é que manda nesse grupo', 'fala quem comanda aqui']) {
  assert.equal(ordemNatural(frase, { citouSants: true })?.comando, 'quemdonogrupo', frase);
}
// Definir não é perguntar; dono do bot não é dono do grupo.
assert.equal(ordemNatural('esse é o dono do grupo @123', { citouSants: true }), null);
assert.equal(ordemNatural('quem é o dono do bot', { citouSants: true }), null);
assert.equal(ehOrdemNaoEntendida('fala quem é a dona do grupo', { citouSants: true }), false);
console.log('ordem-natural quem-dono ok', quemDono.length + 4);
