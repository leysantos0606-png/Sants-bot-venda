import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { garantirCaravana } from '../caravana.js';

const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');

test('raspadinha EV negativo', () => {
  const m = index.match(/const premio = \[([\d,]+)\]\[Math\.floor\(Math\.random\(\) \* 8\)\]/);
  assert.ok(m, 'tabela da raspadinha encontrada');
  const premios = m[1].split(',').map(Number);
  const ev = premios.reduce((a, b) => a + b, 0) / premios.length;
  assert.ok(ev < 2500, `EV ${ev} deve ser menor que o custo 2500`);
});

test('fila por remetente serializa comandos (anti-duplicacao)', () => {
  assert.match(index, /__filasRemetente/);
  assert.match(index, /anterior\.catch\(\(\) => \{\}\)\.then\(\(\) => processarMensagemSants/);
});

test('lookup __proto__ barrado nas lojas', () => {
  assert.match(index, /const item = itemProprio\(LOJA_RPG, id\)/);
  assert.match(index, /itemProprio\(CULTURAS_FAZENDA, culturaId\)/);
  assert.match(index, /itemProprio\(PROFISSOES_RPG, id\)/);
});

test('ehDono/ehSubdono reconhecem LID', () => {
  assert.match(index, /CONFIG\.donoLid/);
  assert.match(index, /CONFIG\.subdonosLid/);
});

test('caravana: viagem ativa segura o dia (sem teto dobrado na meia-noite)', () => {
  const jog = { caravana: { rep: 0, seen: {}, dia: { dayKey: '2026-12-17', viagens: 4, extremaUsada: true, liquido: 600000, gold: 200 }, viagem: { rotaId: 'segura' } } };
  // rotaId precisa existir; se nao existir a viagem e anulada depois do reset-check
  const c = garantirCaravana(jog, '2026-12-18');
  assert.equal(c.dia.dayKey, '2026-12-17');
  assert.equal(c.dia.liquido, 600000);
  const jog2 = { caravana: { rep: 0, seen: {}, dia: { dayKey: '2026-12-17', viagens: 4, extremaUsada: true, liquido: 600000, gold: 200 }, viagem: null } };
  const c2 = garantirCaravana(jog2, '2026-12-18');
  assert.equal(c2.dia.dayKey, '2026-12-18');
  assert.equal(c2.dia.liquido, 0);
});

test('auditoria estabilidade 18/12: waifus, tempo-pg, open, upsert, premiacao', () => {
  assert.match(index, /function sanitizarEstadoWaifu\(/);
  assert.match(index, /function salvarWaifus\(/);
  assert.match(index, /cancelarTempoPg\(chatId\)/);
  assert.match(index, /for \(const agendar of \[agendarTempoPg/);
  assert.match(index, /type === 'append'/);
  assert.match(index, /premiacaoSemanalRodando/);
  assert.match(index, /groupMetadata timeout/);
  assert.match(index, /auth-apagada-/);
  assert.doesNotMatch(index, /rmSync\(PASTA_AUTH/);
});

test('auditoria estabilidade 2: ia timeout corpo, fila canonica, backup flush', () => {
  const ia = fs.readFileSync(new URL('../ia.js', import.meta.url), 'utf8');
  assert.match(ia, /AbortSignal\.timeout\(TIMEOUT_MS\)/);
  assert.match(index, /__pendentesFila/);
  assert.match(index, /save falhou antes do backup/);
  assert.match(index, /slice\(0, 2000\)/);
});
