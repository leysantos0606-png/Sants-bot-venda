import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extrairTextoMensagemWhatsApp,
  obterMencoesMensagemWhatsApp,
  registrarMencoesRecentes,
  temMencaoStatusMensagemWhatsApp,
} from '../message-protection.js';
import { ehMensagemFantasma, temMuitosInvisiveis } from '../menus.js';

test('extrai legenda através de wrappers efêmero, view-once e documentWithCaption', () => {
  const mensagem = {
    message: {
      ephemeralMessage: {
        message: {
          viewOnceMessageV2: {
            message: {
              documentWithCaptionMessage: {
                message: { documentMessage: { caption: 'texto oculto no encapsulamento' } },
              },
            },
          },
        },
      },
    },
  };
  assert.equal(extrairTextoMensagemWhatsApp(mensagem), 'texto oculto no encapsulamento');
});

test('detecta menção de status mesmo dentro de wrapper e preserva o tipo', () => {
  const mensagem = {
    message: {
      ephemeralMessage: {
        message: { groupStatusMentionMessage: { message: { conversation: 'status' } } },
      },
    },
  };
  assert.equal(temMencaoStatusMensagemWhatsApp(mensagem), true);
  assert.equal(extrairTextoMensagemWhatsApp(mensagem), 'status');
});

test('conta menções reais aninhadas, sem herdar as da mensagem citada', () => {
  const mensagem = {
    message: {
      extendedTextMessage: {
        text: 'aviso',
        contextInfo: {
          mentionedJid: ['a@s.whatsapp.net', 'b@s.whatsapp.net', 'a@s.whatsapp.net'],
          quotedMessage: { extendedTextMessage: { contextInfo: { mentionedJid: ['c@s.whatsapp.net'] } } },
        },
      },
    },
  };
  assert.deepEqual(obterMencoesMensagemWhatsApp(mensagem), ['a@s.whatsapp.net', 'b@s.whatsapp.net']);
});

test('marcações repetidas são detectadas na janela móvel, mas expiram', () => {
  const primeira = registrarMencoesRecentes([], 5, 100_000);
  const segunda = registrarMencoesRecentes(primeira.historico, 5, 101_000);
  const expirada = registrarMencoesRecentes(segunda.historico, 1, 110_000);
  assert.equal(primeira.disparou, false);
  assert.equal(segunda.disparou, true);
  assert.equal(expirada.disparou, false);
  assert.equal(expirada.total, 1);
});

test('detector pega fillers invisíveis e controles bidi, sem acusar ZWJ normal de emoji', () => {
  assert.equal(ehMensagemFantasma('\u2800\u3164\u{E0001}'), true);
  assert.equal(temMuitosInvisiveis('texto\u2066escondido\u2069'), true);
  assert.equal(temMuitosInvisiveis('👨‍👩‍👧‍👦'), false);
});
