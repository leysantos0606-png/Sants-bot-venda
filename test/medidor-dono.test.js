import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  contextoMedidor, falaDoMedidor, respostaAtribuiMedidorASi, corrigirRespostaMedidor,
} from '../medidor-dono.js';

// Cenário do print (29/12): medidor lésbico da @vivi = 70%,
// comentário "Tá maior que o meu", Sants respondeu tomando pra si.
const med = { nome: 'Lésbica', pct: 70, alvo: '5511999999999@s.whatsapp.net', nomeAlvo: 'vivi', quando: Date.now() };

test('print: "tá maior que o meu" dispara contexto com dono e %', () => {
  assert.equal(falaDoMedidor('Tá maior que o meu'), true);
  const ctx = contextoMedidor(med, 'Tá maior que o meu');
  assert.match(ctx, /70% DE vivi/);
  assert.match(ctx, /nunca sua/);
  assert.match(ctx, /PROIBIDO dizer "o meu"/);
});

test('print: resposta que toma pra si é corrigida nomeando a vivi', () => {
  const errada = 'comparando o tamanho com o seu? Covardia, né, o meu é imbatível!';
  assert.equal(respostaAtribuiMedidorASi(errada, med), true);
  const corrigida = corrigirRespostaMedidor(errada, med);
  assert.match(corrigida, /70%/);
  assert.match(corrigida, /vivi/);
  assert.doesNotMatch(corrigida, /o meu é imbatível/);
});

test('resposta certa falando da pessoa não é mexida', () => {
  const certa = '70% da vivi, tá maior que o seu mesmo kkkk';
  assert.equal(respostaAtribuiMedidorASi(certa, med), false);
  assert.equal(corrigirRespostaMedidor(certa, med), certa);
});

test('sem medidor recente ou sem gatilho, sem contexto', () => {
  assert.equal(contextoMedidor(null, 'tá maior que o meu'), null);
  assert.equal(contextoMedidor({ ...med, quando: Date.now() - 11 * 60 * 1000 }, 'tá maior que o meu'), null);
  assert.equal(contextoMedidor(med, 'bom dia sants'), null);
  // Citação do card do medidor também dispara.
  assert.ok(contextoMedidor(med, 'kkkk', { textoCitado: '📊 Medidor Lésbica: @vivi — 70%' }));
});

test('trava está ligada no index (contexto + saída + nome do alvo)', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(index, /contextoMedidor\(med, textoUsuario/);
  assert.match(index, /corrigirRespostaMedidor\(resposta\.texto, med\)/);
  assert.match(index, /nomeAlvo: nomesPorJid\.get\(alvoMedidor\)/);
});
