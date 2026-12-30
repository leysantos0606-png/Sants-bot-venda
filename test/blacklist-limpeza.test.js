import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  variantesTelefone, limparPessoaDasListas, ehExcecaoAntifake,
  lidsNasListas, motivoBlacklist, estaMutado,
  registrarLiberacao, sinalAddAnteriorALiberacao,
} from '../blacklist-limpeza.js';

const PN = '5511999990010@s.whatsapp.net';
const PN_SEM9 = '551199990010@s.whatsapp.net';
const LID = '999888777666555@lid';
const OUTRO = '5511888880020@s.whatsapp.net';

function configExemplo() {
  return {
    blacklistCompartilhada: ['5511999990010', '5511888880020'],
    advertenciasCompartilhadas: { '5511999990010': 2, '5511888880020': 1 },
    grupos: {
      '120363000000000001@g.us': {
        // Grupo onde o admin removeu: já estava vazio, mas a pessoa
        // seguia expulsa pela lista compartilhada.
        blacklist: [],
        mutes: [LID],
        advertencias: { [PN]: 2 },
        muteChato: { [LID]: { tentativas: [1] } },
      },
      '120363000000000002@g.us': {
        // Duplicadas: LID + telefone com 9 + telefone sem 9.
        blacklist: [LID, PN, PN_SEM9, OUTRO],
        mutes: [PN],
        advertencias: { [LID]: 1, [OUTRO]: 1 },
      },
    },
  };
}

test('unblacklist limpa compartilhada, duplicadas, mutes e advertências', () => {
  const config = configExemplo();
  const limpou = limparPessoaDasListas(config, { ids: [PN, LID], numero: '5511999990010' });

  assert.deepEqual(config.blacklistCompartilhada, ['5511888880020']);
  assert.deepEqual(config.advertenciasCompartilhadas, { '5511888880020': 1 });
  const [g1, g2] = Object.values(config.grupos);
  assert.deepEqual(g1.blacklist, []);
  assert.deepEqual(g1.mutes, []);
  assert.deepEqual(g1.advertencias, {});
  assert.deepEqual(g1.muteChato, {});
  assert.deepEqual(g2.blacklist, [OUTRO]);
  assert.deepEqual(g2.mutes, []);
  assert.deepEqual(g2.advertencias, { [OUTRO]: 1 });
  assert.equal(limpou.compartilhada, 1);
  assert.equal(limpou.blacklist, 3);
  assert.ok(limpou.advertencias >= 3);
});

test('limpeza só pelo telefone (sem LID conhecido) pega variantes', () => {
  const config = configExemplo();
  limparPessoaDasListas(config, { ids: [PN], numero: '11999990010' });
  assert.deepEqual(config.blacklistCompartilhada, ['5511888880020']);
  const g2 = Object.values(config.grupos)[1];
  // Sem o LID conhecido, a entrada em LID fica (o comando avisa disso);
  // as de telefone, com e sem o 9, saem.
  assert.deepEqual(g2.blacklist, [LID, OUTRO]);
});

test('variantesTelefone cobre DDI e o 9', () => {
  const vars = variantesTelefone('5511999990010');
  assert.ok(vars.has('5511999990010'));
  assert.ok(vars.has('11999990010'));
  assert.ok(vars.has('551199990010'));
  assert.ok(vars.has('1199990010'));
});

test('exceção do anti-fake casa por número e por LID', () => {
  const cfg = { antifakeExcecoes: ['56966211955'] };
  assert.equal(ehExcecaoAntifake(cfg, ['56966211955@s.whatsapp.net'], '56966211955'), true);
  assert.equal(ehExcecaoAntifake(cfg, [OUTRO], '5511888880020'), false);
  assert.equal(ehExcecaoAntifake({}, [PN], '5511999990010'), false);
  const cfgLid = { antifakeExcecoes: [LID] };
  assert.equal(ehExcecaoAntifake(cfgLid, [LID], ''), true);
});

test('index.js usa a limpeza completa no unblacklist e no sync do Haru', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(index, /limparPessoaDasListas\(CONFIG, \{ ids, numero \}\)/);
  assert.match(index, /limparPessoaDasListas\(CONFIG, \{ ids: \[pnJid\], numero \}\)/);
  assert.match(index, /ehExcecaoAntifake\(cfg, jids, numeroRealSync\(\.\.\.jids\)\)/);
  assert.match(index, /definirAdvertenciaCompartilhada\(sock, numero, 0\)/);
  // Não pode voltar o comportamento antigo de só tirar uma entrada.
  assert.doesNotMatch(index, /g\.blacklist = g\.blacklist\.filter\(\(x\) => x !== id\)/);
  assert.doesNotMatch(index, /não está na blacklist deste grupo/);
});

test('motivoBlacklist: sem lista nenhuma é null (nunca remove), com lista diz qual', () => {
  const cfg = { blacklist: [LID] };
  assert.equal(motivoBlacklist(cfg, [], [OUTRO], '5511888880020'), null);
  assert.equal(motivoBlacklist({ blacklist: [] }, [], [PN], '5511999990010'), null);
  assert.equal(motivoBlacklist(cfg, [], [LID, PN], '5511999990010'), 'lista negra deste grupo');
  // Variante sem o 9 na compartilhada também casa, com motivo certo.
  assert.equal(motivoBlacklist({ blacklist: [] }, ['551199990010'], [PN], '5511999990010'),
    'lista negra compartilhada com o Haru');
  assert.equal(estaMutado({ mutes: [PN_SEM9] }, [PN], '5511999990010'), true);
  assert.equal(estaMutado({ mutes: [] }, [PN], '5511999990010'), false);
});

test('lidsNasListas acha LID guardado em qualquer lista/grupo', () => {
  const config = configExemplo();
  assert.deepEqual(lidsNasListas(config), [LID]);
});

test('limpeza tira vigia e libera anti-fake em todos os grupos', () => {
  const config = configExemplo();
  Object.values(config.grupos)[0].vigiar = { [LID]: 'banir', [OUTRO]: 'mutar' };
  limparPessoaDasListas(config, { ids: [PN, LID], numero: '5511999990010' });
  const [g1, g2] = Object.values(config.grupos);
  assert.deepEqual(g1.vigiar, { [OUTRO]: 'mutar' });
  assert.ok(g1.antifakeExcecoes.includes('5511999990010'));
  assert.ok(g2.antifakeExcecoes.includes('5511999990010'));
});

test('liberação barra sinal antigo de add do Haru, não o novo', () => {
  const config = {};
  registrarLiberacao(config, '5511999990010', 1000);
  assert.equal(sinalAddAnteriorALiberacao(config, '5511999990010', 900), true);
  assert.equal(sinalAddAnteriorALiberacao(config, '5511999990010', 2000), false);
  assert.equal(sinalAddAnteriorALiberacao(config, OUTRO, 900), false);
});

test('index: remoção ao entrar diz o motivo e remove sinal sempre vai', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(index, /motivoBlacklist\(cfg, garantirSyncIrmaos\(\)\.blacklistCompartilhada, jids/);
  assert.match(index, /textoBanido\(jid, motivo\)/);
  assert.match(index, /lidsNasListas\(CONFIG\)/);
  assert.match(index, /tipo === 'blacklist-add' && numeroProtegidoSync\(numero\)/);
  assert.doesNotMatch(index, /if \(!numero \|\| numeroProtegidoSync\(numero\)\) return false;/);
});
