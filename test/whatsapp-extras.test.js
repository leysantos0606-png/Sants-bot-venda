import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REACOES_STATUS_SANTS,
  ehStatusWhatsApp,
  obterMensagemEditada,
  selecionarReacaoStatus,
} from '../whatsapp-extras.js';

test('identifica o conteúdo novo de uma edição do protocolo WhatsApp', () => {
  const editada = { conversation: 'mensagem corrigida' };
  assert.equal(obterMensagemEditada({
    message: { protocolMessage: { type: 14, editedMessage: editada } },
  }), editada);
  assert.equal(obterMensagemEditada({
    message: { protocolMessage: { type: 'MESSAGE_EDIT', editedMessage: editada } },
  }), editada);
});

test('não confunde revogação ou atualização comum com edição', () => {
  assert.equal(obterMensagemEditada({
    message: { protocolMessage: { type: 0, editedMessage: { conversation: 'x' } } },
  }), null);
  assert.equal(obterMensagemEditada({ update: { message: { conversation: 'x' } } }), null);
});

test('reconhece apenas o chat de status e escolhe reação da identidade Sants', () => {
  assert.equal(ehStatusWhatsApp({ key: { remoteJid: 'status@broadcast' } }), true);
  assert.equal(ehStatusWhatsApp({ key: { remoteJid: '123@g.us' } }), false);
  assert.equal(selecionarReacaoStatus(() => 0), REACOES_STATUS_SANTS[0]);
  assert.equal(selecionarReacaoStatus(() => 0.999), REACOES_STATUS_SANTS.at(-1));
});
