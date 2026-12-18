import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  POLEMICAS, IMPOSSIVEIS, ENQUETES, TRIBUNAL_CASOS, SELOS, HISTORIA_INICIOS,
  garantirInterativaGrupo, garantirInterativaPv, fundirInterativaPv,
  normalizarFala, falaRepetida, registrarFalaInterativa, escolherSemRepetir,
  podeFalarEspontaneo, registrarEspontanea, registrarAtividadeHumana, LIMITES_ESPONTANEA,
  sortearInedito, abrirVotacao, votarInterativa, resultadoVotacao, encerrarVotacao,
  iniciarHistoria, adicionarTrechoHistoria, textoHistoria, seloDoDia,
  registrarInteracaoPv, nivelAfinidade, humorPendenteHoje, registrarHumor,
  PROTECOES_INTERATIVA, listaProtecoes, alternarProtecao, linhaSyncProtecoes,
  criarConfirmacaoAdm, consumirConfirmacaoAdm, cancelarConfirmacaoAdm,
  PETS_RESTAURADOS_SANTS, completarPetsRestauradosSants,
} from '../interativa.js';

const grupo = () => garantirInterativaGrupo({});
const rngSemeado = (semente) => () => {
  semente |= 0; semente = (semente + 0x6D2B79F5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test('conteúdo: pools cheios, sem moeda/prêmio e sem alvo protegido', () => {
  assert.ok(POLEMICAS.length >= 20 && IMPOSSIVEIS.length >= 20 && ENQUETES.length >= 16);
  assert.ok(TRIBUNAL_CASOS.length >= 16 && SELOS.length >= 20 && HISTORIA_INICIOS.length >= 10);
  const tudo = JSON.stringify([POLEMICAS, IMPOSSIVEIS, ENQUETES, TRIBUNAL_CASOS, SELOS, HISTORIA_INICIOS]);
  assert.doesNotMatch(tudo, /moedas|gold|prêmio|premio/i);
  assert.doesNotMatch(tudo, /Lucas|Neneca|Momor/i);
  for (const p of [...POLEMICAS, ...IMPOSSIVEIS]) assert.equal(p.opcoes.length, 2);
  for (const e of ENQUETES) assert.ok(e.opcoes.length >= 3 && e.opcoes.length <= 4);
});

test('anti-repetição: normaliza, detecta igual/parecida e escolhe nova', () => {
  const e = grupo();
  registrarFalaInterativa(e, 'Oi, grupo! A lanterninha tá acesa hoje!');
  assert.equal(falaRepetida(e, 'oi grupo a lanterninha ta acesa hoje'), true);
  assert.equal(falaRepetida(e, 'Bom dia, gente! Quem quer café?'), false);
  assert.equal(normalizarFala('Olá, MÃE!'), 'ola mae');
  const escolhida = escolherSemRepetir(e, [
    'Oi, grupo! A lanterninha tá acesa hoje!',
    'Quem topa uma história coletiva agora?',
  ], () => 0);
  assert.match(escolhida, /história coletiva/);
  // Teto de memória por chat.
  for (let i = 0; i < 40; i++) registrarFalaInterativa(e, `frase numero ${i} bem diferente das outras todas`);
  assert.ok(e.ultimasFalas.length <= 30);
});

test('espontânea: kill switch, orçamento/dia, cooldown e silêncio sem resposta', () => {
  const e = grupo();
  const t0 = 1_700_000_000_000;
  assert.equal(podeFalarEspontaneo(e, t0, '2026-12-18').ok, true);
  registrarEspontanea(e, t0, '2026-12-18');
  assert.equal(podeFalarEspontaneo(e, t0 + 60_000, '2026-12-18').motivo, 'cooldown');
  // Humano falou: zera sem-resposta.
  registrarAtividadeHumana(e);
  assert.equal(e.espontaneas.semResposta, 0);
  const t1 = t0 + LIMITES_ESPONTANEA.cooldownMs + 1;
  registrarEspontanea(e, t1, '2026-12-18');
  const t2 = t1 + LIMITES_ESPONTANEA.cooldownMs + 1;
  registrarEspontanea(e, t2, '2026-12-18');
  // 2 espontâneas seguidas sem resposta humana = silêncio de 24h.
  assert.ok(e.espontaneas.silencioAte > t2);
  assert.equal(podeFalarEspontaneo(e, t2 + LIMITES_ESPONTANEA.cooldownMs + 1, '2026-12-19').motivo, 'silencio');
  registrarAtividadeHumana(e);
  assert.equal(e.espontaneas.silencioAte, 0);
  // Orçamento: 3/dia.
  const e2 = grupo();
  for (let i = 0; i < 3; i++) {
    registrarEspontanea(e2, t0 + i * (LIMITES_ESPONTANEA.cooldownMs + 1), '2026-12-18');
    registrarAtividadeHumana(e2);
  }
  assert.equal(
    podeFalarEspontaneo(e2, t0 + 3 * (LIMITES_ESPONTANEA.cooldownMs + 1), '2026-12-18').motivo,
    'orcamento-dia');
  // Kill switch.
  e2.ativo = false;
  assert.equal(podeFalarEspontaneo(e2, t0, '2026-12-19').motivo, 'desligado');
});

test('baralho: inédito primeiro até esgotar, sem repetir seguida no ciclo novo', () => {
  const e = grupo();
  const rng = rngSemeado(42);
  const vistos = new Set();
  for (let i = 0; i < POLEMICAS.length; i++) {
    const idx = sortearInedito(e, 'polemica', POLEMICAS.length, rng);
    assert.ok(!vistos.has(idx), `repetiu ${idx} antes de esgotar`);
    vistos.add(idx);
  }
  const ultimo = e.baralhos.polemica.ultimo;
  const primeiroDoCicloNovo = sortearInedito(e, 'polemica', POLEMICAS.length, rng);
  assert.notEqual(primeiroDoCicloNovo, ultimo);
  assert.equal(e.baralhos.polemica.ciclo, 2);
});

test('votação: voto, troca, resultado, empate e expiração', () => {
  const e = grupo();
  abrirVotacao(e, 'polemica', { pergunta: 'A ou B?', opcoes: ['A', 'B'], agora: 1000, dia: '2026-12-18' });
  assert.equal(votarInterativa(e, 'polemica', '1@s.whatsapp.net', 0, 2000).ok, true);
  assert.equal(votarInterativa(e, 'polemica', '2@s.whatsapp.net', 1, 2000).ok, true);
  let r = resultadoVotacao(e.votacoes.polemica);
  assert.equal(r.total, 2);
  assert.equal(r.liderIdx, null); // empate
  const troca = votarInterativa(e, 'polemica', '2@s.whatsapp.net', 0, 3000);
  assert.equal(troca.trocou, true);
  r = resultadoVotacao(e.votacoes.polemica);
  assert.deepEqual(r.contagens, [2, 0]);
  assert.equal(r.liderIdx, 0);
  assert.equal(votarInterativa(e, 'polemica', '3@s.whatsapp.net', 5, 3000).erro, 'opcao-invalida');
  abrirVotacao(e, 'enquete', { pergunta: 'X?', opcoes: ['1', '2', '3'], agora: 1000, duracaoMs: 5000 });
  assert.equal(votarInterativa(e, 'enquete', '1@s.whatsapp.net', 0, 7000).erro, 'expirada');
  const fim = encerrarVotacao(e, 'polemica');
  assert.equal(fim.votacao.encerrada, true);
  assert.equal(votarInterativa(e, 'polemica', '9@s.whatsapp.net', 0, 4000).erro, 'encerrada');
});

test('história coletiva: trecho, mesmo autor barra, completa', () => {
  const e = grupo();
  iniciarHistoria(e, 'Era uma vez...', 'a@s.whatsapp.net');
  assert.equal(adicionarTrechoHistoria(e, 'a@s.whatsapp.net', 'um fantasma apareceu').ok, true);
  assert.equal(adicionarTrechoHistoria(e, 'a@s.whatsapp.net', 'e riu muito').erro, 'mesmo-autor');
  assert.equal(adicionarTrechoHistoria(e, 'b@s.whatsapp.net', 'oi').erro, 'trecho-curto');
  assert.equal(adicionarTrechoHistoria(e, 'b@s.whatsapp.net', 'e o grupo riu junto').ok, true);
  assert.match(textoHistoria(e.historia), /Era uma vez\.\.\. um fantasma apareceu e o grupo riu junto/);
});

test('selo do dia: um por pessoa/dia, inédito no baralho', () => {
  const e = grupo();
  const rng = rngSemeado(7);
  const a = seloDoDia(e, '1@s.whatsapp.net', '2026-12-18', rng);
  const a2 = seloDoDia(e, '1@s.whatsapp.net', '2026-12-18', rng);
  assert.equal(a.novo, true);
  assert.equal(a2.novo, false);
  assert.equal(a.idx, a2.idx);
  const b = seloDoDia(e, '2@s.whatsapp.net', '2026-12-18', rng);
  assert.notEqual(b.idx, a.idx);
  const a3 = seloDoDia(e, '1@s.whatsapp.net', '2026-12-19', rng);
  assert.equal(a3.novo, true);
  assert.notEqual(a3.idx, a.idx);
  assert.notEqual(a3.idx, b.idx);
});

test('PV: afinidade com teto diário e intervalo, nível sobe', () => {
  const config = {};
  const pv = garantirInterativaPv(config, '5511@s.whatsapp.net');
  const t0 = 1_700_000_000_000;
  assert.equal(registrarInteracaoPv(pv, '2026-12-18', t0).ganhou, true);
  assert.equal(registrarInteracaoPv(pv, '2026-12-18', t0 + 60_000).ganhou, false); // intervalo 5min
  for (let i = 1; i < 20; i++) registrarInteracaoPv(pv, '2026-12-18', t0 + i * 6 * 60_000);
  assert.equal(pv.afinidade.pontos, 12); // teto diário
  registrarInteracaoPv(pv, '2026-12-19', t0 + 24 * 60 * 60_000);
  assert.equal(pv.afinidade.pontos, 13);
  assert.equal(pv.afinidade.diasAtivos, 2);
  assert.equal(nivelAfinidade(0).atual.nome, 'Conhecida');
  assert.equal(nivelAfinidade(20).atual.nome, 'Colega de lanterninha');
  assert.equal(nivelAfinidade(9999).proximo, null);
});

test('PV: check-in opt-in, pergunta 1x/dia e sequência', () => {
  const config = {};
  const pv = garantirInterativaPv(config, '5511@s.whatsapp.net');
  assert.equal(humorPendenteHoje(pv, '2026-12-18'), false); // opt-out padrão
  pv.checkin = true;
  assert.equal(humorPendenteHoje(pv, '2026-12-18'), true);
  pv.humor.perguntadoDia = '2026-12-18';
  assert.equal(humorPendenteHoje(pv, '2026-12-18'), false); // não insiste
  assert.equal(registrarHumor(pv, 'bem', '2026-12-18').sequencia, 1);
  assert.equal(registrarHumor(pv, 'otimo', '2026-12-19').sequencia, 2);
  assert.equal(registrarHumor(pv, 'mal', '2026-12-21').sequencia, 1); // pulou um dia
  assert.equal(registrarHumor(pv, 'invalido', '2026-12-21').erro, 'humor-invalido');
});

test('PV: número+LID fundem num registro só', () => {
  const config = {};
  const porLid = garantirInterativaPv(config, '123@lid');
  porLid.checkin = true;
  porLid.afinidade.pontos = 50;
  const fundido = fundirInterativaPv(config, '5511@s.whatsapp.net', '123@lid');
  assert.equal(fundido.checkin, true);
  assert.equal(fundido.afinidade.pontos, 50);
  assert.equal(config.interativaPv['123@lid'], undefined);
});

test('proteções: catálogo bate com configGrupo, alterna e linha de sync', () => {
  const g = {};
  for (const p of PROTECOES_INTERATIVA) g[p.chave] = false;
  assert.equal(listaProtecoes(g).length, 20);
  const r = alternarProtecao(g, 'antilink');
  assert.equal(r.ok, true);
  assert.equal(r.ativo, true);
  assert.equal(g.antilink, true);
  assert.equal(alternarProtecao(g, 'antilink').ativo, false);
  assert.equal(alternarProtecao(g, 'nao-existe').erro, 'protecao-invalida');
  g.antispam = true;
  assert.equal(linhaSyncProtecoes(g), '[SANTS-PROTECOES] antispam');
});

test('confirmação adm: só autor, expira, cancelar não executa', () => {
  const mapa = new Map();
  criarConfirmacaoAdm(mapa, {
    chatId: 'g@g.us', autorIds: ['1@s.whatsapp.net', '9@lid'],
    acao: 'kick', alvo: '2@s.whatsapp.net', agora: 1000, token: 'abcd1234',
  });
  assert.equal(consumirConfirmacaoAdm(mapa, {
    chatId: 'g@g.us', token: 'abcd1234', autorIds: ['3@s.whatsapp.net'], agora: 2000,
  }).erro, 'autor-diferente');
  const ok = consumirConfirmacaoAdm(mapa, {
    chatId: 'g@g.us', token: 'abcd1234', autorIds: ['9@lid'], agora: 2000,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.pendente.alvo, '2@s.whatsapp.net');
  // Consumida: segunda vez não existe.
  assert.equal(consumirConfirmacaoAdm(mapa, {
    chatId: 'g@g.us', token: 'abcd1234', autorIds: ['1@s.whatsapp.net'], agora: 3000,
  }).erro, 'nao-encontrada');
  criarConfirmacaoAdm(mapa, {
    chatId: 'g@g.us', autorIds: ['1@s.whatsapp.net'],
    acao: 'rebaixar', alvo: '2@s.whatsapp.net', agora: 1000, token: 'efgh5678',
  });
  assert.equal(consumirConfirmacaoAdm(mapa, {
    chatId: 'g@g.us', token: 'efgh5678', autorIds: ['1@s.whatsapp.net'], agora: 1000 + 61_000,
  }).erro, 'expirada');
  criarConfirmacaoAdm(mapa, {
    chatId: 'g@g.us', autorIds: ['1@s.whatsapp.net'],
    acao: 'kick', alvo: '2@s.whatsapp.net', agora: 1000, token: 'ijkl9012',
  });
  assert.equal(cancelarConfirmacaoAdm(mapa, {
    chatId: 'g@g.us', token: 'ijkl9012', autorIds: ['1@s.whatsapp.net'], agora: 2000,
  }).ok, true);
  assert.equal(mapa.size, 0);
});

test('pets restaurados da Sants: ids/nivel exatos, só completa faltantes', () => {
  const xpParaNivel = (nv) => Math.max(0, (Math.max(1, nv) - 1) ** 2 * 100);
  assert.deepEqual(PETS_RESTAURADOS_SANTS.emUso.map((p) => [p.id, p.nivel]),
    [['xeno', 10], ['herobrine', 7], ['sombra-eterna', 7]]);
  assert.deepEqual(PETS_RESTAURADOS_SANTS.guardados.map((p) => [p.id, p.nivel]),
    [['gato', 3], ['scp173', 10], ['fantasminha', 3], ['freddy', 10],
     ['huggy', 1], ['hamsuke', 1], ['mini-sants', 10], ['gamabunta', 1]]);
  // Registro vazio: entra tudo, ativos = trio, XP pela fórmula.
  const jog = { npcOculto: { quem: 'sants' } };
  const loja = { pets: [], petsAtivos: [] };
  const r = completarPetsRestauradosSants(jog, loja, xpParaNivel);
  assert.equal(r.adicionados.length, 11);
  assert.deepEqual(loja.petsAtivos, ['xeno', 'herobrine', 'sombra-eterna']);
  assert.equal(jog.petsXp.xeno, 8100);
  assert.equal(jog.petsXp.herobrine, 3600);
  assert.equal(jog.petsXp.gato, 400);
  assert.equal(jog.petsXp.huggy, 0);
  assert.equal(jog.npcOculto.petsRestaurados, true);
  // Pet novo ganho depois + XP maior: nada é apagado nem rebaixado.
  loja.pets.push('mokke');
  jog.petsXp.xeno = 99999;
  loja.petsAtivos = ['mokke'];
  const r2 = completarPetsRestauradosSants(jog, loja, xpParaNivel);
  assert.equal(r2.adicionados.length, 0);
  assert.ok(loja.pets.includes('mokke'));
  assert.equal(jog.petsXp.xeno, 99999);
  assert.deepEqual(loja.petsAtivos, ['xeno', 'herobrine', 'sombra-eterna']);
  // Print real de 2026-12-18 (pets não voltaram): em uso Leshy nv10 +
  // Mini Sants nv10; guardados Morcego nv1, Gato nv8, Freddy nv10,
  // Sombra nv1. União: faltantes entram, atuais ficam, nível maior
  // (Gato nv8) não rebaixa, Sombra sobe pra nv7, trio volta ao uso.
  const jogPrint = {
    npcOculto: { quem: 'sants' },
    petsXp: { leshy: 8100, 'mini-sants': 8100, morcego: 0, gato: 4900, freddy: 8100, 'sombra-eterna': 0 },
  };
  const lojaPrint = {
    pets: ['leshy', 'mini-sants', 'morcego', 'gato', 'freddy', 'sombra-eterna'],
    petsAtivos: ['leshy', 'mini-sants'],
  };
  const rPrint = completarPetsRestauradosSants(jogPrint, lojaPrint, xpParaNivel);
  assert.deepEqual([...rPrint.adicionados].sort(),
    ['fantasminha', 'gamabunta', 'hamsuke', 'herobrine', 'huggy', 'scp173', 'xeno']);
  assert.equal(lojaPrint.pets.length, 13);
  assert.ok(lojaPrint.pets.includes('leshy') && lojaPrint.pets.includes('morcego'));
  assert.deepEqual(lojaPrint.petsAtivos, ['xeno', 'herobrine', 'sombra-eterna']);
  assert.equal(jogPrint.petsXp.gato, 4900); // nv8 preservado
  assert.equal(jogPrint.petsXp['sombra-eterna'], 3600); // nv7
  assert.equal(jogPrint.petsXp.xeno, 8100); // nv10
  assert.equal(jogPrint.petsXp.herobrine, 3600); // nv7
  assert.equal(rPrint.mudou, true);
  // Idempotente: segunda passada não muda nada (não salva à toa).
  assert.equal(completarPetsRestauradosSants(jogPrint, lojaPrint, xpParaNivel).mudou, false);
  // Flag já true NÃO bloqueia: registro do print com petsRestaurados
  // marcado mas faltando pet da lista completa do mesmo jeito.
  const jogFlag = {
    npcOculto: { quem: 'sants', petsRestaurados: true },
    petsXp: { leshy: 8100, 'mini-sants': 8100, morcego: 0, gato: 4900, freddy: 8100, 'sombra-eterna': 0 },
  };
  const lojaFlag = {
    pets: ['leshy', 'mini-sants', 'morcego', 'gato', 'freddy', 'sombra-eterna'],
    petsAtivos: ['leshy', 'mini-sants'],
  };
  const rFlag = completarPetsRestauradosSants(jogFlag, lojaFlag, xpParaNivel);
  assert.equal(rFlag.adicionados.length, 7);
  assert.equal(lojaFlag.pets.length, 13);
  assert.deepEqual(lojaFlag.petsAtivos, ['xeno', 'herobrine', 'sombra-eterna']);
  // Cópia comum sem npcOculto (backup): ganha marcador e os pets.
  const jogComum = { petsXp: {} };
  const lojaComum = { pets: ['leshy'], petsAtivos: ['leshy'] };
  completarPetsRestauradosSants(jogComum, lojaComum, xpParaNivel);
  assert.equal(jogComum.npcOculto.quem, 'sants');
  assert.equal(jogComum.npcOculto.petsRestaurados, true);
  assert.equal(lojaComum.pets.length, 12);
  // Ids existem na LOJA_ANOMALIA como Pets.
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  for (const pet of [...PETS_RESTAURADOS_SANTS.emUso, ...PETS_RESTAURADOS_SANTS.guardados]) {
    assert.match(index, new RegExp(`id: '${pet.id}', cat: 'Pets'`), pet.id);
  }
});

test('integração estática: comandos, whitelist e travas no index.js', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  for (const trecho of [
    "from './interativa.js'",
    'menuinterativa', 'protecoes', 'confirmaradm', 'enqueterelampago',
    'pedirConfirmacaoAdm(sock, chatId, msg, [remetente, remetenteAlt], \'kick\'',
    'grupoPodeEspontanea(g)',
    'contextoAntiRepeticao(estadoFalasChat)',
    'semearPetsSantsJogadora();',
    'petsRestaurados',
    // pets dela: semeia em todos os registros/cópias e #meuspets sants lê ela
    'ehRegistroNpcOculto(reg, \'sants\')',
    "'56967192533@s.whatsapp.net'].filter(Boolean))",
    'const npcPets = resolverAlvoNpcOculto(extrairAlvo(msg, partes), partes, sock);',
    // botões da caravana liberados na whitelist (antes clicava e nada acontecia)
    '/^(rota|cargas|rotas|reputacao|rankingrota)$/',
  ]) assert.ok(index.includes(trecho), trecho);
  // Kick/rebaixar por comando não executam direto mais.
  assert.doesNotMatch(index, /comando === 'kick'[\s\S]{0,3000}groupParticipantsUpdate\(chatId, \[alvo\], 'remove'\)/);
});

test('esquadrão Momor: união com o atual, ativos de antes, sem rebaixar', async () => {
  const { ESQUADRAO_RESTAURADO_MOMOR, completarEsquadraoRestauradoMomor } = await import('../interativa.js');
  assert.equal(ESQUADRAO_RESTAURADO_MOMOR.ativos.length, 5);
  assert.equal(ESQUADRAO_RESTAURADO_MOMOR.colecao.length, 15);
  assert.equal(ESQUADRAO_RESTAURADO_MOMOR.extracoes, 35);
  // Estado de AGORA: 29 capturados/79 extrações, ativos diferentes.
  const atuais = Array.from({ length: 29 }, (_, i) => ({
    nome: i === 0 ? '🌑 Rei Demônio Amaldiçoado' : `Boss Atual ${i}`,
    nivel: 10, poder: i === 0 ? 9 : 6, habilidade: null, essencias: 0,
    origem: 'chefe', capturadoEm: 1, atualizadoEm: 1,
  }));
  const jog = {
    classe: 'necromante', esquadraoSombras: atuais, sombrasExtraidas: 79,
    sombrasAtivas: ['Boss Atual 1'], sombrasAtivasDefinidas: true,
  };
  const catalogo = [{ nome: '👁️ Makima, o Demônio do Controle', nivel: 13 }];
  const r = completarEsquadraoRestauradoMomor(jog, catalogo, () => 'medo');
  // União: 29 atuais + 19 novos (Rei já existia) = 48, nada apagado.
  assert.equal(r.total, 48);
  assert.equal(r.adicionados.length, 19);
  assert.ok(jog.esquadraoSombras.some((s) => s.nome === 'Boss Atual 28'));
  // Rei fortalecido pra 10/essência x1; extrações não caem (79 > 35).
  const rei = jog.esquadraoSombras.find((s) => s.nome.includes('Rei Demônio'));
  assert.equal(rei.poder, 10);
  assert.equal(rei.essencias, 1);
  assert.equal(jog.sombrasExtraidas, 79);
  // Ativos = os 5 de antes, na ordem.
  assert.deepEqual(jog.sombrasAtivas, ESQUADRAO_RESTAURADO_MOMOR.ativos.map((a) => a.nome));
  const makima = jog.esquadraoSombras.find((s) => s.nome.includes('Makima'));
  assert.equal(makima.poder, 9);
  assert.equal(makima.nivel, 13);
  assert.equal(makima.habilidade, 'medo');
  // Segunda vez não desfaz troca dela depois.
  jog.sombrasAtivas = ['Boss Atual 2'];
  const r2 = completarEsquadraoRestauradoMomor(jog, catalogo, () => 'medo');
  assert.equal(r2.jaSemeado, true);
  assert.deepEqual(jog.sombrasAtivas, ['Boss Atual 2']);
  // Registro zerado: entra os 20 conhecidos e 35 extrações.
  const zerado = { classe: 'necromante' };
  const r3 = completarEsquadraoRestauradoMomor(zerado, [], () => null);
  assert.equal(r3.total, 20);
  assert.equal(zerado.sombrasExtraidas, 35);
  // Nomes (menos Morcego de Pedra) existem no CHEFES_ANOMALIA.
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  for (const s of [...ESQUADRAO_RESTAURADO_MOMOR.ativos, ...ESQUADRAO_RESTAURADO_MOMOR.colecao]) {
    if (s.nome.includes('Morcego de Pedra')) continue;
    assert.ok(index.includes(`nome: '${s.nome}'`), s.nome);
  }
  assert.ok(index.includes('semearEsquadraoMomor();'));
});
