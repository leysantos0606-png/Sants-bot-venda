import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMANDOS_PLUGIN_EXISTENTES,
  COMANDOS_PLUGIN_SANTS,
  PLUGINS_SANTS,
  __teste,
  executarPluginSants,
  listarPluginsSants,
  sortearSemRepetir,
} from '../plugins/sants-compat.js';

function contextoBase(extra = {}) {
  const respostas = [];
  return {
    respostas,
    contexto: {
      responder: async (texto, opcoes = {}) => respostas.push({ texto, opcoes }),
      PREFIXO: '#',
      chatId: '120363000000000000@g.us',
      remetente: '5511999999999@s.whatsapp.net',
      remetenteAlt: '123456789@lid',
      ehGrupoMsg: true,
      souDonoOuSub: false,
      brincadeirasAtivas: true,
      historico: {},
      msg: { pushName: 'Teste' },
      sock: {
        groupMetadata: async () => ({ subject: 'Grupo Teste', participants: [] }),
        groupInviteCode: async () => 'CODIGO-SECRETO',
      },
      ...extra,
    },
  };
}

test('registro fechado, sem roubar #moeda/#desafio existentes', () => {
  assert.equal(PLUGINS_SANTS.length, 2);
  for (const comando of ['fact', 'fato', 'coinflip', 'truth', 'verdadeplugin', 'dare', 'admins', 'gclink', 'id']) {
    assert.ok(COMANDOS_PLUGIN_SANTS.has(comando), comando);
  }
  assert.deepEqual([...COMANDOS_PLUGIN_EXISTENTES], ['moeda', 'desafio']);
  assert.ok(!COMANDOS_PLUGIN_SANTS.has('moeda'));
  assert.ok(!COMANDOS_PLUGIN_SANTS.has('desafio'));
  assert.ok(!COMANDOS_PLUGIN_SANTS.has('eval'));
  assert.match(listarPluginsSants('#'), /#fact/);
  assert.match(listarPluginsSants('#'), /#moeda · #desafio/);
});

test('listas grandes e baralho sem repetição até esgotar', () => {
  assert.ok(__teste.FATOS.length >= 40);
  assert.ok(__teste.VERDADES.length >= 40);
  assert.ok(__teste.DESAFIOS.length >= 40);
  for (const [categoria, lista] of Object.entries(__teste.CATEGORIAS)) {
    const historico = {};
    const sorteados = Array.from({ length: lista.length }, () => sortearSemRepetir(categoria, {
      chatId: 'grupo@g.us', historico, aleatorio: () => 0.42,
    }));
    assert.equal(new Set(sorteados).size, lista.length, categoria);
    const proximo = sortearSemRepetir(categoria, { chatId: 'grupo@g.us', historico, aleatorio: () => 0.42 });
    assert.notEqual(proximo, sorteados.at(-1), `${categoria} repetiu na virada do baralho`);
  }
});

test('brincadeira respeita toggle do grupo', async () => {
  const { respostas, contexto } = contextoBase({ brincadeirasAtivas: false });
  assert.equal(await executarPluginSants('fact', [], contexto), true);
  assert.match(respostas[0].texto, /brincadeiras estão desativadas/i);
});

test('#gclink barra membro comum sem pedir código ao WhatsApp', async () => {
  let pediuCodigo = false;
  const { respostas, contexto } = contextoBase({
    obterMetaGrupo: async () => ({
      subject: 'Grupo',
      participants: [{ id: '5511999999999@s.whatsapp.net', lid: '123456789@lid', admin: null }],
    }),
    sock: { groupInviteCode: async () => { pediuCodigo = true; return 'NAO-PODE'; } },
  });
  assert.equal(await executarPluginSants('gclink', [], contexto), true);
  assert.equal(pediuCodigo, false);
  assert.doesNotMatch(respostas[0].texto, /NAO-PODE|chat\.whatsapp\.com/);
  assert.match(respostas[0].texto, /dono\/subdona ou admin/);
});

test('#gclink aceita admin reconhecido por LID e dono/subdona', async () => {
  const admin = contextoBase({
    obterMetaGrupo: async () => ({
      subject: 'Grupo',
      participants: [{ id: 'outro@s.whatsapp.net', lid: '123456789@lid', admin: 'admin' }],
    }),
  });
  await executarPluginSants('gclink', [], admin.contexto);
  assert.match(admin.respostas[0].texto, /CODIGO-SECRETO/);

  const dono = contextoBase({ souDonoOuSub: true });
  await executarPluginSants('gclink', [], dono.contexto);
  assert.match(dono.respostas[0].texto, /CODIGO-SECRETO/);
});

test('#id mascara membro comum e só mostra cru para dono/subdona', async () => {
  const comum = contextoBase();
  await executarPluginSants('id', [], comum.contexto);
  assert.doesNotMatch(comum.respostas[0].texto, /5511999999999|123456789@lid|120363000000000000/);
  assert.match(comum.respostas[0].texto, /9999/);

  const dono = contextoBase({ souDonoOuSub: true });
  await executarPluginSants('id', [], dono.contexto);
  assert.match(dono.respostas[0].texto, /5511999999999@s\.whatsapp\.net/);
  assert.match(dono.respostas[0].texto, /123456789@lid/);
});

test('#admins usa nome/número real e não vaza LID cru', async () => {
  const { respostas, contexto } = contextoBase({
    obterMetaGrupo: async () => ({
      subject: 'Grupo Teste',
      participants: [
        { id: '987654321@lid', lid: '987654321@lid', phoneNumber: '5511888888888@s.whatsapp.net', admin: 'superadmin' },
        { id: '555000111@lid', lid: '555000111@lid', admin: 'admin' },
        { id: '5511777777777@s.whatsapp.net', admin: null },
      ],
    }),
    resolverNome: (jid) => (jid === '987654321@lid' ? 'Admin Nome' : null),
  });
  await executarPluginSants('admins', [], contexto);
  assert.match(respostas[0].texto, /Admin Nome \(@5511888888888\)/);
  assert.match(respostas[0].texto, /Admin do grupo/);
  assert.doesNotMatch(respostas[0].texto, /987654321|555000111|5511777777777/);
  assert.deepEqual(respostas[0].opcoes.mentions, ['5511888888888@s.whatsapp.net', '555000111@lid']);
});

test('comandos de grupo não vazam fora de grupo', async () => {
  const { respostas, contexto } = contextoBase({ ehGrupoMsg: false, chatId: '5511999999999@s.whatsapp.net' });
  await executarPluginSants('gclink', [], contexto);
  assert.match(respostas[0].texto, /só funciona dentro de um grupo/);
  assert.doesNotMatch(respostas[0].texto, /CODIGO-SECRETO/);
});
