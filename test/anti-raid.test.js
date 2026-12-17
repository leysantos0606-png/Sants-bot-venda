import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JANELA_ANTI_RAID_MS,
  LIMIAR_ANTI_RAID,
  registrarEntradasAntiRaid,
} from '../anti-raid.js';

test('anti-raid dispara quando entram cinco participantes distintos na janela', () => {
  const agora = 1_000_000;
  const resultado = registrarEntradasAntiRaid(new Map(), [
    '1@s.whatsapp.net', '2@s.whatsapp.net', '3@s.whatsapp.net',
    '4@s.whatsapp.net', '5@s.whatsapp.net',
  ], agora);

  assert.equal(LIMIAR_ANTI_RAID, 5);
  assert.equal(resultado.quantidade, 5);
  assert.equal(resultado.disparou, true);
});

test('anti-raid ignora duplicatas e mantém desligado abaixo do limiar', () => {
  const resultado = registrarEntradasAntiRaid(new Map(), [
    '1@s.whatsapp.net', '1@s.whatsapp.net', '2@s.whatsapp.net', '3@s.whatsapp.net', '4@s.whatsapp.net',
  ], 2_000_000);

  assert.equal(resultado.quantidade, 4);
  assert.equal(resultado.disparou, false);
});

test('anti-raid remove entradas expiradas da janela móvel', () => {
  const agora = 3_000_000;
  const historico = new Map([
    ['antigo@s.whatsapp.net', agora - JANELA_ANTI_RAID_MS],
    ['recente@s.whatsapp.net', agora - JANELA_ANTI_RAID_MS + 1],
  ]);
  const resultado = registrarEntradasAntiRaid(historico, ['novo@s.whatsapp.net'], agora);

  assert.deepEqual([...resultado.historico.keys()], ['recente@s.whatsapp.net', 'novo@s.whatsapp.net']);
  assert.equal(resultado.disparou, false);
});
