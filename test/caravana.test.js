import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARGAS_CARAVANA, ROTAS_CARAVANA, ENCONTROS_CARAVANA, TETO_LUCRO_DIA,
  garantirCaravana, comprarCargaCaravana, iniciarViagemCaravana,
  escolherCaravana, expirarViagemCaravana, opcoesEncontroCaravana,
  encontroAtualCaravana, SINAL_FLAG, CHANCE_BENTO,
} from '../caravana.js';

const HOJE = '2026-12-18';
const jogNovo = (moedas = 50000000, rep = 2000) => {
  const jog = { moedas, gold: 0 };
  garantirCaravana(jog, HOJE).rep = rep;
  return jog;
};
// RNG determinístico (mulberry32) pra simulação reproduzível.
const rngSemeado = (semente) => () => {
  semente |= 0; semente = (semente + 0x6D2B79F5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function viajar(jog, cargaId, rotaId, rng, escolha = 1, hoje = HOJE) {
  const compra = comprarCargaCaravana(jog, cargaId, hoje);
  assert.equal(compra.ok, true, JSON.stringify(compra));
  const ini = iniciarViagemCaravana(jog, rotaId, hoje, Date.now(), rng);
  assert.equal(ini.ok, true, JSON.stringify(ini));
  let liq = null;
  for (let i = 0; i < 3; i++) {
    let r = escolherCaravana(jog, i, escolha, hoje, { rng });
    if (r.erro === 'escolha-travada') {
      const livre = opcoesEncontroCaravana(jog.caravana).find((o) => !o.travada && o.n !== 4)
        || opcoesEncontroCaravana(jog.caravana).find((o) => !o.travada);
      r = escolherCaravana(jog, i, livre.n, hoje, { rng });
    }
    assert.equal(r.ok, true, JSON.stringify(r));
    if (r.liquidacao) liq = r.liquidacao;
  }
  return liq;
}

test('pool: 72 encontros-base, 18 por rota', () => {
  assert.equal(Object.keys(ENCONTROS_CARAVANA).length, 4);
  for (const rota of ROTAS_CARAVANA) assert.equal(ENCONTROS_CARAVANA[rota.id].length, 18);
});

test('compra: sem saldo, empilhar e viagem ativa bloqueiam', () => {
  const pobre = jogNovo(100000);
  assert.equal(comprarCargaCaravana(pobre, 1, HOJE).erro, 'sem-saldo');
  const jog = jogNovo();
  assert.equal(comprarCargaCaravana(jog, 4, HOJE).ok, true);
  assert.equal(comprarCargaCaravana(jog, 1, HOJE).erro, 'ja-tem-carga');
  iniciarViagemCaravana(jog, 1, HOJE, Date.now(), rngSemeado(1));
  assert.equal(comprarCargaCaravana(jog, 1, HOJE).erro, 'em-viagem');
});

test('viajar: rep mínima, extrema 1x/dia e teto atingido bloqueiam', () => {
  const novato = jogNovo(50000000, 0);
  comprarCargaCaravana(novato, 1, HOJE);
  assert.equal(iniciarViagemCaravana(novato, 4, HOJE).erro, 'rep-insuficiente');
  const jog = jogNovo();
  viajar(jog, 4, 4, rngSemeado(7));
  comprarCargaCaravana(jog, 1, HOJE);
  assert.equal(iniciarViagemCaravana(jog, 4, HOJE).erro, 'extrema-usada');
  const cheio = jogNovo();
  garantirCaravana(cheio, HOJE).dia.liquido = TETO_LUCRO_DIA;
  comprarCargaCaravana(cheio, 1, HOJE);
  assert.equal(iniciarViagemCaravana(cheio, 1, HOJE).erro, 'teto-atingido');
});

test('idempotência: índice errado e msgId repetido não consomem', () => {
  const jog = jogNovo();
  comprarCargaCaravana(jog, 2, HOJE);
  iniciarViagemCaravana(jog, 1, HOJE, Date.now(), rngSemeado(3));
  assert.equal(escolherCaravana(jog, 1, 1, HOJE, { rng: rngSemeado(3) }).erro, 'encontro-desatualizado');
  const r1 = escolherCaravana(jog, 0, 1, HOJE, { rng: rngSemeado(3), msgId: 'msg-1' });
  assert.equal(r1.ok, true);
  // Double-tap no mesmo botão: índice antigo barra.
  assert.equal(escolherCaravana(jog, 0, 1, HOJE, { rng: rngSemeado(3), msgId: 'msg-1' }).erro, 'encontro-desatualizado');
});

test('custo sem saldo rejeita sem consumir o encontro', () => {
  const jog = jogNovo(210000);
  comprarCargaCaravana(jog, 1, HOJE); // sobram 10 mil
  iniciarViagemCaravana(jog, 1, HOJE, Date.now(), rngSemeado(5));
  jog.moedas = 0;
  const r = escolherCaravana(jog, 0, 1, HOJE, { rng: rngSemeado(5) });
  assert.equal(r.erro, 'sem-saldo-custo');
  assert.equal(jog.caravana.viagem.encontroIdx, 0);
});

test('Gold: 8999bp não paga, 9000bp paga proporcional', () => {
  for (const [bp, goldEsperado] of [[8999, 0], [9000, 200]]) {
    const jog = jogNovo();
    comprarCargaCaravana(jog, 4, HOJE);
    iniciarViagemCaravana(jog, 1, HOJE, Date.now(), rngSemeado(9));
    jog.caravana.viagem.integridadeBp = bp;
    // rng alto = sucesso garantido nas 3 escolhas grátis (arriscada 60% -> usa 0.1)
    let liq;
    for (let i = 0; i < 3; i++) liq = escolherCaravana(jog, i, 3, HOJE, { rng: () => 0.1 }).liquidacao || liq;
    assert.equal(liq.gold, goldEsperado, `bp=${bp}`);
  }
});

test('teto: 4 viagens de 2mi nunca passam de 600k líquidos no dia', () => {
  const rng = rngSemeado(42);
  for (let dia = 0; dia < 200; dia++) {
    const jog = jogNovo(100000000);
    let liquidoDia = 0;
    for (let v = 0; v < 4; v++) {
      const compra = comprarCargaCaravana(jog, 4, HOJE);
      if (!compra.ok) break;
      const ini = iniciarViagemCaravana(jog, v === 0 ? 4 : 3, HOJE, Date.now(), rng);
      if (!ini.ok) break; // teto atingido bloqueia — esperado
      let liq;
      for (let i = 0; i < 3; i++) {
        let r = escolherCaravana(jog, i, 1, HOJE, { rng });
        if (r.erro === 'escolha-travada') r = escolherCaravana(jog, i, 2, HOJE, { rng });
        liq = r.liquidacao || liq;
      }
      liquidoDia += liq.liquido;
      assert.ok(liquidoDia <= TETO_LUCRO_DIA, `dia ${dia}: ${liquidoDia}`);
      assert.ok(jog.caravana.dia.gold <= 200);
    }
  }
});

test('pool: sem repetir base até esgotar os elegíveis da carga', () => {
  const jog = jogNovo(1000000000);
  const rng = rngSemeado(11);
  const vistos = [];
  // Carga 1 (200k): encontros carga-alta não entram; Bento pode substituir 1.
  const elegiveis = ENCONTROS_CARAVANA[1].filter((e) => e.tag !== 'carga-alta');
  for (let v = 0; vistos.length < elegiveis.length && v < 12; v++) {
    const hoje = `2026-12-${18 + Math.floor(v / 4)}`;
    comprarCargaCaravana(jog, 1, hoje);
    const ini = iniciarViagemCaravana(jog, 1, hoje, Date.now(), rng);
    assert.equal(ini.ok, true, JSON.stringify(ini));
    vistos.push(...ini.viagem.encontros.map((e) => e.baseId).filter((id) => id !== 'bento-especial'));
    for (let i = 0; i < 3; i++) {
      const r = escolherCaravana(jog, i, 1, hoje, { rng });
      if (r.erro === 'escolha-travada') escolherCaravana(jog, i, 2, hoje, { rng });
    }
  }
  const primeiros = vistos.slice(0, elegiveis.length);
  assert.equal(new Set(primeiros).size, elegiveis.length, 'repetiu base antes de esgotar');
  for (const id of vistos) assert.notEqual(ENCONTROS_CARAVANA[1].find((e) => e.id === id).tag, 'carga-alta');
});

test('expiração: 6h liquida integridade atual, slot já consumido', () => {
  const jog = jogNovo();
  const agora = Date.now();
  comprarCargaCaravana(jog, 2, HOJE);
  iniciarViagemCaravana(jog, 2, HOJE, agora, rngSemeado(13));
  assert.equal(expirarViagemCaravana(jog, HOJE, agora + 1000), null);
  const liq = expirarViagemCaravana(jog, HOJE, agora + 6 * 60 * 60 * 1000 + 1);
  assert.equal(liq.expirada, true);
  assert.equal(jog.caravana.viagem, null);
  assert.equal(jog.caravana.dia.viagens, 1);
});

test('opções exibidas = calculadas (chance/custo com modificador e flag)', () => {
  const jog = jogNovo();
  comprarCargaCaravana(jog, 4, HOJE);
  iniciarViagemCaravana(jog, 1, HOJE, Date.now(), rngSemeado(17));
  jog.caravana.viagem.flags = ['perseguido'];
  const opcoes = opcoesEncontroCaravana(jog.caravana);
  assert.equal(opcoes.length, 4);
  for (const o of opcoes) {
    assert.ok(o.chance >= 5 && o.chance <= 99);
    assert.equal(o.custo, Math.floor(2000000 * o.custoPct / 100 * 0.9)); // rep 2000 = -10%
  }
});

test('Monte Carlo EV por rota (carga 2mi, sem teto)', () => {
  const N = 4000;
  const linhas = [];
  // Alvo EV seguro ≈ +60k/+120k/+200k/+280k (3%/6%/10%/14% da carga).
  const alvoSeguro = [57000, 125000, 210000, 269000];
  for (const rota of ROTAS_CARAVANA) {
    const evs = {};
    for (const [nome, escolha] of [['seguro', 1], ['equilibrada', 2], ['arriscado', 3], ['apostar', 4]]) {
      const rng = rngSemeado(1000 + rota.id * 10 + escolha);
      let soma = 0; let somaInt = 0; let prejuizos = 0;
      for (let i = 0; i < N; i++) {
        const jog = jogNovo(10000000);
        jog.caravana.dia.liquido = -10000000; // sem teto na simulação de EV
        const liq = viajar(jog, 4, rota.id, rng, escolha);
        soma += liq.liquido; somaInt += liq.integridadeBp;
        if (liq.liquido < 0) prejuizos++;
      }
      evs[nome] = soma / N;
      linhas.push(`rota ${rota.id} ${nome}: EV ${Math.round(soma / N)} moedas/viagem · integridade média ${(somaInt / N / 100).toFixed(1)}% · prejuízo em ${(prejuizos / N * 100).toFixed(1)}%`);
    }
    const alvo = alvoSeguro[rota.id - 1];
    assert.ok(Math.abs(evs.seguro - alvo) <= alvo * 0.20, `rota ${rota.id} seguro EV ${Math.round(evs.seguro)} fora do alvo ${alvo}`);
    assert.ok(evs.equilibrada < evs.seguro, `rota ${rota.id} equilibrada domina`);
    assert.ok(evs.arriscado < evs.seguro, `rota ${rota.id} arriscado domina`);
    assert.ok(evs.apostar < 0, `rota ${rota.id} apostar com EV positivo`);
    assert.ok(evs.seguro < 600000, `rota ${rota.id} seguro bate o teto numa viagem`);
  }
  console.log(`\nEV Caravana (carga 2mi, ${N} viagens cada, teto diário fora da conta):\n${linhas.join('\n')}`);
});

test('trava contextual: ferido trava apostar, rejeita sem consumir, sobram >=2', () => {
  const jog = jogNovo();
  comprarCargaCaravana(jog, 4, HOJE);
  iniciarViagemCaravana(jog, 1, HOJE, Date.now(), rngSemeado(21));
  jog.caravana.viagem.flags = ['ferido'];
  jog.caravana.viagem.encontros[0] = { baseId: 'r1e1', modId: 'nenhum' };
  const opcoes = opcoesEncontroCaravana(jog.caravana);
  assert.equal(opcoes.find((o) => o.n === 4).travada, true);
  assert.ok(opcoes.filter((o) => !o.travada).length >= 2);
  const r = escolherCaravana(jog, 0, 4, HOJE, { rng: rngSemeado(21) });
  assert.equal(r.erro, 'escolha-travada');
  assert.equal(jog.caravana.viagem.encontroIdx, 0);
  // atrasado trava cautelosa; perseguido trava equilibrada
  jog.caravana.viagem.flags = ['atrasado'];
  assert.equal(opcoesEncontroCaravana(jog.caravana).find((o) => o.n === 1).travada, true);
  jog.caravana.viagem.flags = ['perseguido'];
  assert.equal(opcoesEncontroCaravana(jog.caravana).find((o) => o.n === 2).travada, true);
  // integridade baixa trava apostar
  jog.caravana.viagem.flags = [];
  jog.caravana.viagem.integridadeBp = 3000;
  assert.equal(opcoesEncontroCaravana(jog.caravana).find((o) => o.n === 4).travada, true);
});

test('telegraphing: sinal físico da flag no encontro atual', () => {
  const jog = jogNovo();
  comprarCargaCaravana(jog, 2, HOJE);
  iniciarViagemCaravana(jog, 1, HOJE, Date.now(), rngSemeado(23));
  jog.caravana.viagem.flags = ['perseguido'];
  const atual = encontroAtualCaravana(jog.caravana);
  assert.deepEqual(atual.sinais, [SINAL_FLAG.perseguido]);
});

test('tags: carga alta só com carga >= 1mi, carga baixa só <= 500k', () => {
  const rng = rngSemeado(31);
  for (let v = 0; v < 40; v++) {
    const jog = jogNovo(100000000);
    const hoje = `2027-01-${String(1 + Math.floor(v / 4)).padStart(2, '0')}`;
    comprarCargaCaravana(jog, 4, hoje); // 2mi
    const ini = iniciarViagemCaravana(jog, 3, hoje, Date.now(), rng);
    for (const e of ini.viagem.encontros) {
      if (e.baseId === 'bento-especial') continue;
      assert.notEqual(ENCONTROS_CARAVANA[3].find((x) => x.id === e.baseId).tag, 'carga-baixa');
    }
    for (let i = 0; i < 3; i++) {
      const r = escolherCaravana(jog, i, 1, hoje, { rng });
      if (r.erro === 'escolha-travada') escolherCaravana(jog, i, 2, hoje, { rng });
    }
  }
});

test('Bento: intercepta ~1/7, negociação tem efeito limitado', () => {
  assert.ok(Math.abs(CHANCE_BENTO - 1 / 7) < 1e-9);
  const rng = rngSemeado(37);
  let bentos = 0; const N = 700;
  for (let v = 0; v < N; v++) {
    const jog = jogNovo(100000000);
    jog.caravana.dia.liquido = -10000000;
    comprarCargaCaravana(jog, 4, HOJE);
    const ini = iniciarViagemCaravana(jog, 1, HOJE, Date.now(), rng);
    if (ini.viagem.encontros.some((e) => e.especial === 'bento')) bentos++;
    for (let i = 0; i < 3; i++) {
      let r = escolherCaravana(jog, i, 1, HOJE, { rng });
      if (r.erro === 'escolha-travada') r = escolherCaravana(jog, i, 2, HOJE, { rng });
      assert.equal(r.ok, true, JSON.stringify(r));
    }
    jog.caravana.dia.viagens = 0; jog.caravana.dia.liquido = -10000000;
  }
  assert.ok(bentos / N > 0.08 && bentos / N < 0.21, `bentos ${bentos}/${N}`);
  // Efeito: desvio pago recupera integridade, recusar não muda nada
  const jog = jogNovo();
  comprarCargaCaravana(jog, 4, HOJE);
  iniciarViagemCaravana(jog, 1, HOJE, Date.now(), rngSemeado(41));
  jog.caravana.viagem.encontros[0] = { baseId: 'bento-especial', modId: 'nenhum', especial: 'bento' };
  jog.caravana.viagem.integridadeBp = 8000;
  const r = escolherCaravana(jog, 0, 1, HOJE, { rng: () => 0.1 });
  assert.equal(r.ok, true);
  assert.equal(jog.caravana.viagem.integridadeBp, 8500);
  assert.ok(r.efeitoTexto.includes('Bento'));
});
