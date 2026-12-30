import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { acaoAntiMidia, removerComMotivo } from '../remocao-motivo.js';

test('áudio normal nunca expulsa: anti-áudio só apaga e avisa', () => {
  assert.equal(acaoAntiMidia('antiaudio'), 'apagar-e-avisar');
  assert.equal(acaoAntiMidia('antivideo'), 'expulsar');
  assert.equal(acaoAntiMidia('antiimg'), 'expulsar');
});

test('motivo sai antes da remoção', async () => {
  const ordem = [];
  await removerComMotivo({
    avisarMotivo: async () => { ordem.push('motivo'); },
    remover: async () => { ordem.push('removeu'); },
  });
  assert.deepEqual(ordem, ['motivo', 'removeu']);
});

test('index: anti-áudio sem expulsão e anti-spam ignora comando/áudio', () => {
  const src = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(src, /acaoAntiMidia\(antiMidia\[0\]\) === 'apagar-e-avisar'/);
  assert.match(src, /cfgGrupo\.antispam && texto && !interpretado/);
  // Nenhuma remoção automática direta seguida de aviso de motivo:
  // motivo depois da remoção quem foi removido nunca vê.
  assert.doesNotMatch(src, /groupParticipantsUpdate\(chatId, \[remetente\], 'remove'\);\s*\n\s*await avisar\(textoBanido/);
  assert.doesNotMatch(src, /await sock\.groupParticipantsUpdate\(id, paraRemover\.map/);
});
