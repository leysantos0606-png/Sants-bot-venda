import assert from 'node:assert/strict';
import { textoParaAntilink } from '../antilink-proprio.js';

const LINK = 'https://chat.whatsapp.com/AbCdEfGhIjKlMnOp';
let n = 0;
const ok = (cond, nome) => { assert.ok(cond, nome); n++; };

// Link escrito pela pessoa: conta.
ok(textoParaAntilink({ key: { id: 'A1' }, message: { conversation: `entra ${LINK}` } }).includes(LINK), 'texto próprio com link conta');
ok(textoParaAntilink({ key: { id: 'A2' }, message: { extendedTextMessage: { text: `entra ${LINK}` } } }).includes(LINK), 'extended próprio conta');

// Clique ÁUDIO no card do play: reemissão sintética com URL nunca conta.
ok(textoParaAntilink({ key: { id: 'playbotao-123' }, __quoted: {}, message: { conversation: '#play __formato:audio https://youtube.com/watch?v=x' } }) === '', 'clique play sintético não conta');
ok(textoParaAntilink({ key: { id: 'fila-123' }, message: { conversation: `#play ${LINK}` } }) === '', 'fila sintética não conta');

// #play com link digitado pela pessoa: comando, não link no grupo.
ok(textoParaAntilink({ key: { id: 'A3' }, message: { conversation: `#play ${LINK}` } }) === '', '#play link não conta');

// Áudio/mídia nunca conta, nem com legenda com link.
ok(textoParaAntilink({ key: { id: 'A4' }, message: { audioMessage: { caption: LINK } } }) === '', 'áudio não conta');
ok(textoParaAntilink({ key: { id: 'A5' }, message: { imageMessage: { caption: LINK } } }) === '', 'legenda de imagem não conta');
ok(textoParaAntilink({ key: { id: 'A6' }, message: { documentMessage: { caption: LINK } } }) === '', 'legenda de documento não conta');

// Citando mensagem com link, texto próprio sem link: não conta.
ok(textoParaAntilink({
  key: { id: 'A7' },
  message: { extendedTextMessage: { text: 'olha isso', contextInfo: { quotedMessage: { conversation: LINK } } } },
}) === 'olha isso', 'citado não entra no texto');

// Encaminhada com link: quem escreveu foi outro.
ok(textoParaAntilink({
  key: { id: 'A8' },
  message: { extendedTextMessage: { text: LINK, contextInfo: { isForwarded: true, forwardingScore: 1 } } },
}) === '', 'encaminhada não conta');

// Card/preview: matchedText/canonicalUrl sem link no texto digitado.
ok(textoParaAntilink({
  key: { id: 'A9' },
  message: { extendedTextMessage: { text: 'grupo bom', matchedText: LINK, canonicalUrl: LINK } },
}) === 'grupo bom', 'preview não entra');

// Efêmera com link próprio continua contando.
ok(textoParaAntilink({
  key: { id: 'A10' },
  message: { ephemeralMessage: { message: { conversation: LINK } } },
}).includes(LINK), 'efêmera própria conta');

console.log(`antilink-proprio: ${n} ok`);
