import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  salvarFigurinhaSants,
  listarFigurinhasSants,
  sortearFigurinhaSants,
  figurinhaSantsParaEnviar,
  pedidoFigurinhaSants,
  deveConfirmarSalvamento,
  textoAcervoVazioSants,
  salvarFigSantsLigado,
  interpretarSalvarFig,
} from '../figurinhas-sants.js';
import { coletarArquivos } from '../backup-externo.js';

const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
const gitignore = fs.readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');

function chunk(tag, dados) {
  const cab = Buffer.alloc(8);
  cab.write(tag, 0, 'ascii');
  cab.writeUInt32LE(dados.length, 4);
  return Buffer.concat([cab, dados, ...(dados.length % 2 ? [Buffer.alloc(1)] : [])]);
}
function webp(...chunks) {
  const corpo = Buffer.concat([Buffer.from('WEBP', 'ascii'), ...chunks]);
  const cab = Buffer.alloc(8);
  cab.write('RIFF', 0, 'ascii');
  cab.writeUInt32LE(corpo.length, 4);
  return Buffer.concat([cab, corpo]);
}
// VP8L simples 512x512 com alpha (sem VP8X).
function webpSimples(extra = 0) {
  const dados = Buffer.alloc(5 + extra);
  dados[0] = 0x2f;
  dados.writeUInt32LE((511) | (511 << 14) | (1 << 28), 1);
  return webp(chunk('VP8L', dados));
}
// Animada com VP8X (flags animação+alpha) + ANIM/ANMF.
function webpAnimada() {
  const vp8x = Buffer.alloc(10);
  vp8x[0] = 0x02 | 0x10;
  vp8x.writeUIntLE(511, 4, 3);
  vp8x.writeUIntLE(511, 7, 3);
  return webp(chunk('VP8X', vp8x), chunk('ANIM', Buffer.alloc(6)), chunk('ANMF', Buffer.alloc(16)));
}
function lerExif(buffer) {
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const tag = buffer.toString('ascii', offset, offset + 4);
    const tamanho = buffer.readUInt32LE(offset + 4);
    if (tag === 'EXIF') {
      const dados = buffer.subarray(offset + 8, offset + 8 + tamanho);
      const tamJson = dados.readUInt32LE(14);
      return JSON.parse(dados.subarray(22, 22 + tamJson).toString('utf8'));
    }
    offset += 8 + tamanho + (tamanho % 2);
  }
  return null;
}
function baseTemp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'sants-fig-'));
}

test('salva no acervo dela e deduplica por hash', () => {
  const base = baseTemp();
  const fig = webpSimples();
  const primeira = salvarFigurinhaSants(base, fig);
  assert.equal(primeira.ok, true);
  assert.equal(primeira.nova, true);
  assert.equal(primeira.total, 1);
  const repetida = salvarFigurinhaSants(base, fig);
  assert.equal(repetida.ok, true);
  assert.equal(repetida.nova, false);
  assert.equal(repetida.total, 1);
  const outra = salvarFigurinhaSants(base, webpSimples(4));
  assert.equal(outra.total, 2);
  assert.equal(listarFigurinhasSants(base).length, 2);
  // Original guardado intacto (animação/transparência preservadas).
  const guardada = fs.readFileSync(path.join(base, 'stickers', 'sants', primeira.arquivo));
  assert.deepEqual(guardada, fig);
});

test('formato errado, tamanho e limite são barrados', () => {
  const base = baseTemp();
  assert.equal(salvarFigurinhaSants(base, Buffer.from('não é webp')).motivo, 'formato');
  assert.equal(salvarFigurinhaSants(base, webpSimples(100), { maxBytes: 50 }).motivo, 'tamanho');
  salvarFigurinhaSants(base, webpSimples(), { maxFigurinhas: 1 });
  const cheia = salvarFigurinhaSants(base, webpSimples(4), { maxFigurinhas: 1 });
  assert.equal(cheia.ok, false);
  assert.equal(cheia.motivo, 'limite');
});

test('envio leva pacote e autor Sants no EXIF (simples e animada)', () => {
  for (const fig of [webpSimples(), webpAnimada()]) {
    const pronta = figurinhaSantsParaEnviar(fig);
    const exif = lerExif(pronta);
    assert.equal(exif['sticker-pack-name'], 'Sants');
    assert.equal(exif['sticker-pack-publisher'], 'Sants');
    assert.equal(pronta.readUInt32LE(4), pronta.length - 8);
  }
  // Animada continua animada depois do EXIF.
  const animada = figurinhaSantsParaEnviar(webpAnimada());
  assert.ok(animada.includes(Buffer.from('ANIM')));
  assert.ok(animada.includes(Buffer.from('ANMF')));
  // Reaplicar substitui, não duplica o EXIF.
  const duas = figurinhaSantsParaEnviar(animada);
  assert.equal(duas.toString('latin1').split('EXIF').length - 1, 1);
});

test('sorteia do acervo com metadata e não repete a última', () => {
  const base = baseTemp();
  assert.equal(sortearFigurinhaSants(base), null);
  salvarFigurinhaSants(base, webpSimples());
  salvarFigurinhaSants(base, webpSimples(4));
  const arquivos = listarFigurinhasSants(base);
  const sorteada = sortearFigurinhaSants(base, { evitar: arquivos[0], aleatorio: () => 0 });
  assert.equal(sorteada.arquivo, arquivos[1]);
  assert.equal(lerExif(sorteada.buffer)['sticker-pack-name'], 'Sants');
});

test('acervo vazio avisa que mestre/mãe ainda não mandaram packs no PV', () => {
  assert.match(textoAcervoVazioSants('#'), /mestre e mãe ainda não mandaram os packs no meu PV/);
  assert.match(textoAcervoVazioSants('#'), /#figsants/);
});

test('pedido natural de figurinha dela, sem roubar o #figurinha de foto', () => {
  assert.equal(pedidoFigurinhaSants('Sants, manda uma figurinha sua'), true);
  assert.equal(pedidoFigurinhaSants('quero uma figurinha da Sants'), true);
  assert.equal(pedidoFigurinhaSants('manda figurinha aí'), true);
  assert.equal(pedidoFigurinhaSants('faz uma figurinha dessa foto'), false);
  assert.equal(pedidoFigurinhaSants('oi, tudo bem?'), false);
});

test('confirmação com total sem spam enquanto o pack chega', () => {
  assert.equal(deveConfirmarSalvamento({ total: 1, ultimaConfirmacao: 1000, agora: 1000 }), true);
  assert.equal(deveConfirmarSalvamento({ total: 2, ultimaConfirmacao: 1000, agora: 2000 }), false);
  assert.equal(deveConfirmarSalvamento({ total: 10, ultimaConfirmacao: 1000, agora: 2000 }), true);
  assert.equal(deveConfirmarSalvamento({ total: 3, ultimaConfirmacao: 0, agora: 21000 }), true);
});

test('acervo entra no backup externo e fica fora do GitHub/update', () => {
  const base = baseTemp();
  salvarFigurinhaSants(base, webpSimples());
  const arquivos = coletarArquivos(base);
  assert.ok(arquivos.some((f) => f.startsWith('stickers/sants/sants-')));
  assert.match(gitignore, /^stickers\/sants\/$/m);
});

test('handler: PV dono/mãe salva, membro não, comando e pedido enviam', () => {
  // Salvar automático só no PV de dono/subdona.
  assert.match(index, /if \(!salvarFigSantsLigado\(CONFIG\)\) return;/);
  assert.match(index, /const bufferFigPv = await downloadMediaMessage\(msg, 'buffer', \{\}\);/);
  assert.match(index, /salvarFigurinhaSants\(__dirname, bufferFigPv\)/);
  assert.match(index, /deveConfirmarSalvamento\(\{ total: salvaFigPv\.total/);
  // Comando claro + pedido natural + conversa (figauto) usam o acervo.
  assert.match(index, /comando === 'figsants' \|\| comando === 'figurinhasants'/);
  assert.match(index, /pedidoFigurinhaSants\(texto\)/);
  assert.match(index, /enviarFigurinhaSants\(sock, chatId, msg\)/);
  assert.match(index, /textoAcervoVazioSants\(PREFIXO\)/);
});

test('#salvarfig off/on: padrão ligado, persistente, só dono/mãe', () => {
  assert.equal(salvarFigSantsLigado({}), true);
  assert.equal(salvarFigSantsLigado({ salvarFigSants: true }), true);
  assert.equal(salvarFigSantsLigado({ salvarFigSants: false }), false);
  assert.equal(interpretarSalvarFig('off'), false);
  assert.equal(interpretarSalvarFig('parar'), false);
  assert.equal(interpretarSalvarFig('on'), true);
  assert.equal(interpretarSalvarFig('ligar'), true);
  assert.equal(interpretarSalvarFig(''), null);
  assert.equal(interpretarSalvarFig('talvez'), null);
  // Comando grava no config (persistente) e exige dono/subdona.
  assert.match(index, /comando === 'salvarfig' \|\| comando === 'salvarfigurinha' \|\| comando === 'salvarfigsants'/);
  assert.match(index, /CONFIG\.salvarFigSants = novoEstado; salvarConfig\(\);/);
  assert.match(index, /Só meu mestre e a mãe ligam\/desligam isso/);
  // #figsants continua existindo independente do off.
  assert.match(index, /comando === 'figsants'/);
});
