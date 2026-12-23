import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  criarEstadoListaNegra, registrarPerguntaListaNegra,
  interpretarRespostaListaNegra, decidirRespostaListaNegra,
  EXPIRACAO_LISTA_NEGRA_MS,
} from '../lista-negra-pendente.js';

const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
const GRUPO = '120363000000000000@g.us';
const ALVO_PN = '5511999990010@s.whatsapp.net';
const ALVO_LID = '999888777@lid';
const PERGUNTA = `👻 Vi que @5511999990001 removeu @${ALVO_PN.split('@')[0]}. Quer que eu coloque na lista negra? Se entrar de novo, eu expulso automaticamente.\nResponda *sim* ou *não* aqui no grupo.`;

test('print: membro "✅ Sim" citando não decide; dono "✅ Sim" citando adiciona; segundo sim não duplica', () => {
  const estado = criarEstadoListaNegra();
  const agora = 1_000_000;
  registrarPerguntaListaNegra(estado, GRUPO, [ALVO_LID, ALVO_PN], agora);

  // MENOR_SURF (membro comum) respondeu primeiro citando a pergunta.
  const doMembro = decidirRespostaListaNegra(estado, {
    chatId: GRUPO, texto: '✅ Sim', textoCitado: PERGUNTA, podeDecidir: false, agora: agora + 30_000,
  });
  assert.equal(doMembro.acao, 'sem-permissao');

  // Lucas (dono) respondeu depois, também citando: decide.
  const doDono = decidirRespostaListaNegra(estado, {
    chatId: GRUPO, texto: '✅ Sim', textoCitado: PERGUNTA, podeDecidir: true, agora: agora + 60_000,
  });
  assert.equal(doDono.acao, 'adicionar');
  assert.deepEqual(doDono.pendente.alvoIds.sort(), [ALVO_LID, ALVO_PN].sort());

  // Terceira pessoa citando a mesma pergunta: já resolvida, sem duplicar.
  const repetido = decidirRespostaListaNegra(estado, {
    chatId: GRUPO, texto: '✅ Sim', textoCitado: PERGUNTA, podeDecidir: true, agora: agora + 90_000,
  });
  assert.equal(repetido.acao, 'ja-resolvida');
});

test('sim/não solto logo depois vale; não de admin cancela', () => {
  const estado = criarEstadoListaNegra();
  registrarPerguntaListaNegra(estado, GRUPO, [ALVO_PN], 0);
  const d = decidirRespostaListaNegra(estado, {
    chatId: GRUPO, texto: 'não', podeDecidir: true, agora: 60_000,
  });
  assert.equal(d.acao, 'cancelar');

  registrarPerguntaListaNegra(estado, GRUPO, [ALVO_PN], 100_000);
  const d2 = decidirRespostaListaNegra(estado, {
    chatId: GRUPO, texto: 'sim', podeDecidir: true, agora: 160_000,
  });
  assert.equal(d2.acao, 'adicionar');
});

test('pendência expira e "sim" citando outra conversa é ignorado', () => {
  const estado = criarEstadoListaNegra();
  registrarPerguntaListaNegra(estado, GRUPO, [ALVO_PN], 0);
  const outra = decidirRespostaListaNegra(estado, {
    chatId: GRUPO, texto: 'sim', textoCitado: 'você vem amanhã?', podeDecidir: true, agora: 60_000,
  });
  assert.equal(outra.acao, 'ignorar');

  const expirada = decidirRespostaListaNegra(estado, {
    chatId: GRUPO, texto: '✅ Sim', textoCitado: PERGUNTA,
    podeDecidir: true, agora: EXPIRACAO_LISTA_NEGRA_MS + 1,
  });
  assert.equal(expirada.acao, 'expirada');
});

test('interpretação aceita botão/emoji e rejeita conversa normal', () => {
  assert.equal(interpretarRespostaListaNegra('✅ Sim'), 'sim');
  assert.equal(interpretarRespostaListaNegra('❌ Não'), 'nao');
  assert.equal(interpretarRespostaListaNegra('sim'), 'sim');
  assert.equal(interpretarRespostaListaNegra('simplesmente'), null);
  assert.equal(interpretarRespostaListaNegra('sim, mas depois'), null);
});

test('index: handler não usa responder em TDZ, admin vale número+LID, alvo guarda os dois ids', () => {
  const trecho = index.slice(index.indexOf('Resposta sim/não da pergunta de lista negra'));
  const handler = trecho.slice(0, trecho.indexOf('Reação ocasional'));
  assert.ok(handler.includes('decidirRespostaListaNegra'));
  assert.ok(handler.includes('sock.sendMessage'));
  assert.ok(!handler.includes('await responder('), 'responder é declarado depois: TDZ deixava ela muda');
  assert.ok(handler.includes('ehAdmin(participantesBl, remetenteAlt)'));
  assert.ok(handler.includes('sincronizarBlacklistLocal'));
  assert.ok(index.includes('registrarPerguntaListaNegra(estadoListaNegra, id, alvoIdsBl)'));
  assert.ok(!index.includes('perguntaBlacklist'));
});
