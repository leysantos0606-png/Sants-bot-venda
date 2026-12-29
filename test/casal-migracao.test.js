import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { idCanonicoCasal, migrarCasalDonoSubdona, numeroEscritoParaJid, mascararNumeroJid } from '../casal-migracao.js';

// IDs fictícios no formato real: dono e subdona atuais (número + LID) e
// os números antigos caídos/banidos que seguravam o relacionamento.
const DONO_NUM = '5511000000001@s.whatsapp.net';
const DONO_LID = '11111111111111@lid';
const SUB_NUM = '5511000000002@s.whatsapp.net';
const SUB_LID = '222222222222222@lid';
const SUB_ANTIGA = '5511000000099@s.whatsapp.net';
const DONO_ANTIGO = '33333333333333@lid';
const DONO_IDS = [DONO_NUM, DONO_LID];
const SUB_IDS = [SUB_NUM, SUB_LID];
const DESDE = Date.now() - 200 * 86400000;

function rel(parceiro, pontosCasal, extra = {}) {
  return {
    parceiro, tipo: 'namoro', desde: DESDE, presentes: 0, moedasPresenteadas: 0,
    pontosCasal, interacoes: 0, jogosJuntos: 0, vitoriasJuntos: 0,
    tentativasTraicao: 0, ultimoBonusCasal: 0, ...extra,
  };
}

test('casal preso no número antigo dela migra pros atuais sem perder ponto', () => {
  // Cenário real 29/12: #interagir dele somou no registro com parceiro =
  // número antigo dela (593 no total com tempo); ela no número novo tem
  // cópia menor apontando pro LID antigo dele.
  const rpg = {
    [DONO_LID]: { moedas: 10, relacionamento: rel(SUB_ANTIGA, 500, { interacoes: 40, presentes: 7 }) },
    [SUB_ANTIGA]: { moedas: 999, relacionamento: rel(DONO_LID, 500, { interacoes: 40 }) },
    [SUB_LID]: { moedas: 20, relacionamento: rel(DONO_ANTIGO, 480, { interacoes: 38, tipo: 'casamento', casadosDesde: DESDE + 86400000 }) },
    [DONO_ANTIGO]: { moedas: 5, relacionamento: rel(SUB_LID, 480) },
  };
  const r = migrarCasalDonoSubdona(rpg, DONO_IDS, SUB_IDS);
  assert.equal(r.mudou, true);
  assert.equal(r.pontosCasal, 500); // maior cópia, sem zerar nem somar duplicado
  for (const id of [DONO_LID, DONO_NUM]) {
    assert.equal(rpg[id].relacionamento.parceiro, SUB_NUM);
    assert.equal(rpg[id].relacionamento.pontosCasal, 500);
    assert.equal(rpg[id].relacionamento.tipo, 'casamento');
    assert.equal(rpg[id].relacionamento.desde, DESDE);
    assert.equal(rpg[id].relacionamento.interacoes, 40);
    assert.equal(rpg[id].relacionamento.presentes, 7);
  }
  for (const id of [SUB_LID, SUB_NUM]) {
    assert.equal(rpg[id].relacionamento.parceiro, DONO_NUM);
    assert.equal(rpg[id].relacionamento.pontosCasal, 500);
  }
  // Número antigo não segura mais o casal, mas a progressão dele fica.
  assert.equal(rpg[SUB_ANTIGA].relacionamento, null);
  assert.equal(rpg[SUB_ANTIGA].moedas, 999);
  assert.equal(rpg[DONO_ANTIGO].relacionamento, null);
  assert.equal(rpg[DONO_LID].moedas, 10);
});

test('migração é idempotente: rodar de novo não muda nem duplica', () => {
  const rpg = {
    [DONO_LID]: { relacionamento: rel(SUB_ANTIGA, 500) },
    [SUB_ANTIGA]: { relacionamento: rel(DONO_LID, 500) },
  };
  migrarCasalDonoSubdona(rpg, DONO_IDS, SUB_IDS);
  const foto = JSON.stringify(rpg);
  const r2 = migrarCasalDonoSubdona(rpg, DONO_IDS, SUB_IDS);
  assert.equal(r2.mudou, false);
  assert.equal(JSON.stringify(rpg), foto);
  assert.equal(rpg[DONO_LID].relacionamento.pontosCasal, 500);
});

test('casal já nos atuais só sincroniza contadores pelo maior', () => {
  const rpg = {
    [DONO_NUM]: { relacionamento: rel(SUB_NUM, 593, { interacoes: 50 }) },
    [SUB_NUM]: { relacionamento: rel(DONO_NUM, 580, { interacoes: 49 }) },
  };
  const r = migrarCasalDonoSubdona(rpg, DONO_IDS, SUB_IDS);
  assert.equal(r.pontosCasal, 593);
  assert.equal(rpg[SUB_LID].relacionamento.parceiro, DONO_NUM);
  assert.equal(rpg[SUB_LID].relacionamento.pontosCasal, 593);
  assert.equal(rpg[DONO_LID].relacionamento.parceiro, SUB_NUM);
});

test('sem relacionamento ou sem subdona única, não mexe em nada', () => {
  const rpg = { [DONO_LID]: { moedas: 1 }, [SUB_LID]: { moedas: 2 } };
  assert.equal(migrarCasalDonoSubdona(rpg, DONO_IDS, SUB_IDS).mudou, false);
  assert.equal(rpg[DONO_LID].relacionamento, undefined);
  // Relacionamento de terceiros sem ligação com dono/subdona: intacto.
  const outro = {
    '5511000000777@s.whatsapp.net': { relacionamento: rel('5511000000888@s.whatsapp.net', 10) },
    '5511000000888@s.whatsapp.net': { relacionamento: rel('5511000000777@s.whatsapp.net', 10) },
  };
  assert.equal(migrarCasalDonoSubdona(outro, DONO_IDS, SUB_IDS).mudou, false);
  assert.equal(outro['5511000000777@s.whatsapp.net'].relacionamento.pontosCasal, 10);
});

test('idCanonicoCasal: número e LID atuais viram o mesmo ID', () => {
  assert.equal(idCanonicoCasal(DONO_NUM, DONO_IDS, SUB_IDS), DONO_NUM);
  assert.equal(idCanonicoCasal(DONO_LID, DONO_IDS, SUB_IDS), DONO_NUM);
  assert.equal(idCanonicoCasal(SUB_NUM, DONO_IDS, SUB_IDS), SUB_NUM);
  assert.equal(idCanonicoCasal('5511000000777@s.whatsapp.net', DONO_IDS, SUB_IDS),
    '5511000000777@s.whatsapp.net');
});

test('index liga a migração no boot e canoniza casalEntre/parceiroDe', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.ok(index.includes("from './casal-migracao.js'"));
  assert.ok(index.includes('migrarCasalDonoSubdona(RPG, donoIds, subIds, opcoes)'));
  assert.ok(index.includes('const a = canonicoCasal(aBruto);'));
  assert.ok(index.includes('jogadorRpg(RPG, canonicoCasal(jid))'));
});

test('config antigo+novo: atual é o último, 593 preservados', () => {
  const dono = '5511000000001@s.whatsapp.net';
  const antiga = '5511000000002@s.whatsapp.net';
  const nova = '5515000000003@s.whatsapp.net';
  const lidNova = '123456789@lid';
  const rpg = {
    [dono]: { relacionamento: { parceiro: antiga, tipo: 'namoro', desde: 1000, pontosCasal: 593 } },
    [antiga]: { relacionamento: { parceiro: dono, tipo: 'namoro', desde: 1000, pontosCasal: 593 } },
  };
  const r = migrarCasalDonoSubdona(rpg, [dono], [antiga, nova, lidNova]);
  assert.ok(r.mudou && r.pontosCasal === 593);
  assert.equal(rpg[dono].relacionamento.parceiro, nova);
  assert.equal(idCanonicoCasal(antiga, [dono], [antiga, nova, lidNova]), nova);
});


test('arrumarcasal aceita número escrito com ou sem formatação', () => {
  assert.equal(numeroEscritoParaJid('5515997903906'), '5515997903906@s.whatsapp.net');
  assert.equal(numeroEscritoParaJid('+55 15 99790-3906'), '5515997903906@s.whatsapp.net');
  assert.equal(numeroEscritoParaJid('15 99790-3906'), '5515997903906@s.whatsapp.net');
  assert.equal(numeroEscritoParaJid('123'), null);
  assert.equal(mascararNumeroJid('5515997903906@s.whatsapp.net'), '+55 15 9****-3906');
});

test('config antigo+novo com LID velho: parceiro é o número novo', () => {
  const subIds = [SUB_ANTIGA, '999999999999999@lid', SUB_NUM];
  const rpg = {
    [DONO_LID]: { relacionamento: rel(SUB_ANTIGA, 593) },
    [SUB_ANTIGA]: { relacionamento: rel(DONO_LID, 593) },
  };
  const r = migrarCasalDonoSubdona(rpg, DONO_IDS, subIds);
  assert.equal(r.pontosCasal, 593);
  assert.equal(rpg[DONO_LID].relacionamento.parceiro, SUB_NUM);
  assert.equal(idCanonicoCasal(SUB_ANTIGA, DONO_IDS, subIds), SUB_NUM);
});

test('certidão pós-arrumarcasal: registro dele só no LID fora do config marca o número novo dela', async () => {
  const { textoStatusCasal } = await import('../menus.js');
  const donoNum = '5524000000001@s.whatsapp.net';
  const donoLid = '42310000000000@lid'; // registro dele, fora do config
  const antigaLid = '93490000000000@lid'; // parceiro cru no registro dele
  const nova = '5515997903906@s.whatsapp.net';
  const rpg = {
    [donoLid]: { relacionamento: rel(antigaLid, 593, { tipo: 'casamento', casadosDesde: DESDE, interacoes: 90 }) },
    [antigaLid]: { relacionamento: rel(donoLid, 593, { tipo: 'casamento', casadosDesde: DESDE, interacoes: 90 }) },
    [nova]: { moedas: 1 },
  };
  // Como o #arrumarcasal chama: config dono=[número], sub=[nova],
  // contexto dele [LID, número] + [nova].
  const r = migrarCasalDonoSubdona(rpg, [donoLid, donoNum], [nova], { forcar: true });
  assert.equal(r.pontosCasal, 593);
  assert.equal(rpg[donoLid].relacionamento.parceiro, nova);
  assert.equal(rpg[nova].relacionamento.parceiro, donoNum);
  assert.equal(rpg[antigaLid].relacionamento, null);
  const certidao = textoStatusCasal(donoNum, rpg[donoLid].relacionamento);
  assert.ok(certidao.includes('@5515997903906'), certidao);
  assert.ok(!certidao.includes('@93490000000000'), certidao);
});

test('index: certidão/pontoscasal/relacionamento exibem parceiro canônico com contexto', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.ok(index.includes('textoStatusCasal(canonicoCasal(remetente), relParaExibir(remetente, relAtual))'));
  assert.ok(index.includes('textoStatusCasal(canonicoCasal(alvo), relParaExibir(alvo, jogador.relacionamento))'));
  assert.ok(index.includes('arrumarCasalAgora([remetente, remetenteAlt], [pn, lidNovo], {'));
  assert.ok(index.includes('pontosCasal: 593'));
  assert.ok(!index.includes('textoStatusCasal(remetente, eu.relacionamento)'));
  assert.ok(!index.includes('textoStatusCasal(alvo, jogador.relacionamento)'));
});

test('certidão sem :0 e @Momor é o número novo por trás (real 29/12)', async () => {
  const { textoStatusCasal } = await import('../menus.js');
  const { limparJidCasal } = await import('../casal-migracao.js');
  const donoNum = '5524988771021@s.whatsapp.net';
  const donoDevice = '5524988771021:0@s.whatsapp.net';
  const donoLid = '42314856718410@lid';
  const antiga = '5511000000099@s.whatsapp.net';
  const nova = '5515997903906@s.whatsapp.net';
  const rpg = {
    [donoDevice]: { relacionamento: rel(antiga, 593, { tipo: 'casamento', casadosDesde: DESDE, interacoes: 90 }) },
    [antiga]: { relacionamento: rel(donoLid, 593, { tipo: 'casamento', casadosDesde: DESDE, interacoes: 90 }) },
    [nova]: { relacionamento: rel('5511000000088@s.whatsapp.net', 593, { tipo: 'casamento', casadosDesde: DESDE }) },
  };
  // #arrumarcasal 5515997903906: contexto dele LID+:0, força dono+sub atual.
  const r = migrarCasalDonoSubdona(rpg, [donoLid, donoDevice, donoNum], [nova], { forcar: true });
  assert.equal(r.pontosCasal, 593);
  assert.equal(rpg[donoNum].relacionamento.parceiro, nova);
  assert.equal(rpg[nova].relacionamento.parceiro, donoNum);
  assert.equal(rpg[donoDevice].relacionamento.parceiro, nova); // variante nunca anulada (solteiro real 29/12)
  assert.equal(rpg[antiga].relacionamento, null);
  assert.equal(idCanonicoCasal(donoDevice, [donoDevice], [nova]), donoNum);
  assert.equal(limparJidCasal(donoDevice), donoNum);
  const certidao = textoStatusCasal(idCanonicoCasal(donoDevice, [donoDevice], [nova]), rpg[donoNum].relacionamento);
  assert.ok(certidao.includes('@5524988771021'), certidao);
  assert.ok(certidao.includes('@5515997903906'), certidao);
  assert.ok(!certidao.includes(':0'), certidao);
  assert.ok(!certidao.includes('@5511000000099'), certidao);
});

test('solteiro pós-migração: arrumarcasal restaura casados 593+ (real 29/12)', async () => {
  const { textoStatusCasal } = await import('../menus.js');
  const donoNum = '5524988771021@s.whatsapp.net';
  const donoLid = '42314856718410@lid';
  const nova = '5515997903906@s.whatsapp.net';
  // Estado após a falha: relacionamento apagado dos dois.
  const rpg = { [donoLid]: { relacionamento: null, moedas: 7 }, [nova]: { relacionamento: null } };
  const restaurar = {
    tipo: 'casamento',
    desde: Date.parse('2026-12-07T12:00:00-03:00'),
    casadosDesde: Date.parse('2026-12-07T12:00:00-03:00'),
    pontosCasal: 593,
  };
  const r = migrarCasalDonoSubdona(rpg, [donoLid, donoNum], [nova], { forcar: true, restaurar });
  assert.ok(r.pontosCasal >= 593);
  assert.equal(r.tipo, 'casamento');
  assert.equal(rpg[donoNum].relacionamento.parceiro, nova);
  assert.equal(rpg[donoLid].relacionamento.parceiro, nova);
  assert.equal(rpg[nova].relacionamento.parceiro, donoNum);
  assert.equal(rpg[donoLid].moedas, 7);
  const certidao = textoStatusCasal(donoNum, rpg[donoNum].relacionamento);
  assert.ok(certidao.includes('@5524988771021'), certidao);
  assert.ok(certidao.includes('@5515997903906'), certidao);
  assert.ok(!certidao.includes(':0'), certidao);
});

test('migração sem par não apaga relacionamento de ninguém', () => {
  const donoNum = '5524988771021@s.whatsapp.net';
  const nova = '5515997903906@s.whatsapp.net';
  const terceiro = '5511000000077@s.whatsapp.net';
  const rpg = {
    [donoNum]: { relacionamento: rel(terceiro, 10) },
    [terceiro]: { relacionamento: rel(donoNum, 10) },
  };
  const r = migrarCasalDonoSubdona(rpg, [donoNum], [nova]);
  assert.equal(r.mudou, false);
  assert.equal(rpg[donoNum].relacionamento.parceiro, terceiro);
  assert.equal(rpg[terceiro].relacionamento.parceiro, donoNum);
});

test('backup do casal é gravado antes de migrar e vence na restauração', () => {
  const donoNum = '5524988771021@s.whatsapp.net';
  const nova = '5515997903906@s.whatsapp.net';
  const antiga = '5511000000099@s.whatsapp.net';
  const rpg = {
    [donoNum]: { relacionamento: rel(antiga, 640, { tipo: 'casamento', casadosDesde: DESDE }) },
    [antiga]: { relacionamento: rel(donoNum, 640, { tipo: 'casamento', casadosDesde: DESDE }) },
  };
  migrarCasalDonoSubdona(rpg, [donoNum], [nova], { forcar: true });
  assert.equal(rpg._backupCasalDonoSubdona.rel.pontosCasal, 640);
  // Apagou depois: restaura do backup (640 > piso 593).
  rpg[donoNum].relacionamento = null;
  rpg[nova].relacionamento = null;
  const r = migrarCasalDonoSubdona(rpg, [donoNum], [nova], {
    forcar: true,
    restaurar: { tipo: 'casamento', desde: DESDE, casadosDesde: DESDE, pontosCasal: 593 },
  });
  assert.equal(r.pontosCasal, 640);
  assert.equal(rpg[donoNum].relacionamento.parceiro, nova);
});
