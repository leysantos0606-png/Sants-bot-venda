import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  idsDonoGrupo, ehDonoGrupoIds, registrarDonoGrupo, aprenderIdsDonoGrupo,
  removerDonoGrupo, idsCriadorGrupo, ehCriadorGrupo, decidirAntiroubo, quemDonoGrupo,
} from '../antiroubo-grupo.js';

const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
const menus = fs.readFileSync(new URL('../menus.js', import.meta.url), 'utf8');

const DONO_PN = '5511999990001@s.whatsapp.net';
const DONO_LID = '111222333@lid';
const CRIADOR_PN = '5511999990002@s.whatsapp.net';
const CRIADOR_LID = '444555666@lid';
const ADMIN = '5511999990003@s.whatsapp.net';
const MEMBRO = '5511999990004@s.whatsapp.net';

test('#donogrupo: persiste por grupo com número+LID, lista e remove', () => {
  const cfgA = {};
  const cfgB = {};
  registrarDonoGrupo(cfgA, [DONO_LID, DONO_PN], 'm');
  assert.equal(cfgA.donoGrupo, DONO_PN);
  assert.deepEqual(idsDonoGrupo(cfgA).sort(), [DONO_LID, DONO_PN].sort());
  // Reconhece falando pelo número ou pelo LID; outro grupo não herda.
  assert.equal(ehDonoGrupoIds(cfgA, DONO_PN), true);
  assert.equal(ehDonoGrupoIds(cfgA, DONO_LID), true);
  assert.equal(ehDonoGrupoIds(cfgA, ADMIN), false);
  assert.equal(ehDonoGrupoIds(cfgB, DONO_PN), false);
  // Legado só com donoGrupo continua valendo e aprende o par.
  const cfgLegado = { donoGrupo: DONO_PN };
  assert.equal(ehDonoGrupoIds(cfgLegado, DONO_PN), true);
  assert.equal(aprenderIdsDonoGrupo(cfgLegado, [DONO_PN, DONO_LID]), true);
  assert.equal(ehDonoGrupoIds(cfgLegado, DONO_LID), true);
  assert.equal(aprenderIdsDonoGrupo(cfgLegado, [ADMIN]), false);
  // Remover limpa a designação.
  assert.equal(removerDonoGrupo(cfgA), true);
  assert.equal(ehDonoGrupoIds(cfgA, DONO_PN), false);
  assert.equal(removerDonoGrupo(cfgA), false);
});

test('criador do grupo: owner/ownerPn/ownerLid e superadmin, número+LID', () => {
  const meta = {
    owner: CRIADOR_LID,
    participants: [
      { id: CRIADOR_LID, lid: CRIADOR_LID, phoneNumber: CRIADOR_PN, admin: 'superadmin' },
      { id: ADMIN, admin: 'admin' },
      { id: MEMBRO },
    ],
  };
  assert.deepEqual(idsCriadorGrupo(meta).sort(), [CRIADOR_LID, CRIADOR_PN].sort());
  assert.equal(ehCriadorGrupo(meta, CRIADOR_PN), true);
  assert.equal(ehCriadorGrupo(meta, CRIADOR_LID), true);
  assert.equal(ehCriadorGrupo(meta, ADMIN), false);
  assert.equal(ehCriadorGrupo({ ownerPn: CRIADOR_PN, ownerLid: CRIADOR_LID }, CRIADOR_LID), true);
  assert.equal(ehCriadorGrupo(null, CRIADOR_PN), false);
});

test('antiroubo: dono do grupo marcado promove/rebaixa admin sem ser barrado', () => {
  const cfg = {};
  registrarDonoGrupo(cfg, [DONO_PN, DONO_LID], 'm');
  for (const action of ['promote', 'demote']) {
    // Autor reconhecido pelo LID também é imune.
    const autorImune = ehDonoGrupoIds(cfg, DONO_LID);
    const d = decidirAntiroubo({ action, autorImune, alvos: [{ jid: MEMBRO, protegido: false }] });
    assert.equal(d.ignorar, true, action);
    assert.equal(d.reverter, null, action);
    assert.equal(d.rebaixarAutor, false, action);
  }
  // Remover membro também é direito dele.
  const dRemove = decidirAntiroubo({
    action: 'remove', autorImune: true, alvos: [{ jid: MEMBRO, protegido: false }],
  });
  assert.equal(dRemove.ignorar, true);
  assert.deepEqual(dRemove.recolocar, []);
});

test('antiroubo: criador do grupo promove/rebaixa admin sem ser barrado', () => {
  const meta = { ownerPn: CRIADOR_PN, ownerLid: CRIADOR_LID, participants: [] };
  for (const action of ['promote', 'demote']) {
    const d = decidirAntiroubo({
      action, autorImune: ehCriadorGrupo(meta, CRIADOR_LID),
      alvos: [{ jid: MEMBRO, protegido: false }],
    });
    assert.equal(d.ignorar, true, action);
    assert.equal(d.rebaixarAutor, false, action);
  }
});

test('antiroubo: admin comum continua barrado, revertido e rebaixado', () => {
  const cfg = {};
  registrarDonoGrupo(cfg, [DONO_PN, DONO_LID], 'm');
  const autorImune = ehDonoGrupoIds(cfg, ADMIN);
  assert.equal(autorImune, false);
  const prom = decidirAntiroubo({ action: 'promote', autorImune, alvos: [{ jid: MEMBRO, protegido: false }] });
  assert.deepEqual(prom.reverter, { alvos: [MEMBRO], acao: 'demote' });
  assert.equal(prom.rebaixarAutor, true);
  const dem = decidirAntiroubo({ action: 'demote', autorImune, alvos: [{ jid: ADMIN, protegido: false }] });
  assert.deepEqual(dem.reverter, { alvos: [ADMIN], acao: 'promote' });
  assert.equal(dem.rebaixarAutor, true);
});

test('antiroubo: dono marcado/criador como alvo nunca é rebaixado/removido pela reversão', () => {
  // Admin comum "promove" o dono: reversão não rebaixa o dono,
  // mas quem tentou é rebaixado.
  const prom = decidirAntiroubo({
    action: 'promote', autorImune: false,
    alvos: [{ jid: DONO_PN, protegido: true }, { jid: MEMBRO, protegido: false }],
  });
  assert.deepEqual(prom.reverter, { alvos: [MEMBRO], acao: 'demote' });
  assert.equal(prom.rebaixarAutor, true);
  // Admin comum rebaixa o dono: anti-roubo devolve o admin dele.
  const dem = decidirAntiroubo({
    action: 'demote', autorImune: false, alvos: [{ jid: DONO_PN, protegido: true }],
  });
  assert.deepEqual(dem.reverter, { alvos: [DONO_PN], acao: 'promote' });
  assert.equal(dem.rebaixarAutor, true);
  // Admin comum remove o dono/criador: coloca de volta e rebaixa o autor.
  const rem = decidirAntiroubo({
    action: 'remove', autorImune: false,
    alvos: [{ jid: DONO_PN, protegido: true }, { jid: MEMBRO, protegido: false }],
  });
  assert.deepEqual(rem.recolocar, [DONO_PN]);
  assert.equal(rem.rebaixarAutor, true);
  // Remover membro comum não dispara o anti-roubo.
  const remMembro = decidirAntiroubo({
    action: 'remove', autorImune: false, alvos: [{ jid: MEMBRO, protegido: false }],
  });
  assert.equal(remMembro.ignorar, true);
});

test('index: antiroubo usa dono designado/criador como autor imune, sem duplicar imunidade', () => {
  assert.match(index, /from '.\/antiroubo-grupo\.js'/);
  assert.match(index, /const autorImune = tipoAutorAR === 'dono' \|\| tipoAutorAR === 'subdona'/);
  assert.match(index, /await ehImuneGrupo\(sock, id, idsAutorAR, metaAR\)/);
  assert.match(index, /decidirAntiroubo\(\{ action, autorImune, botRebaixada, alvos: alvosAR \}\)/);
  // Entrada no grupo: blacklist/anti-fake não expulsa dono/criador.
  assert.match(index, /!\(await ehImuneGrupo\(sock, id, jids, metaAdd\)\)/);
});

test('#donogrupo: comando claro + frase natural, só mestre/mãe, marcando ou citando', () => {
  assert.match(index, /if \(comando === 'donogrupo' \|\| comando === 'setdonogrupo' \|\| comando === 'quemdonogrupo'\)/);
  assert.match(index, /if \(!souDonoOuSub\) \{ await responder\('🛡️ Só meu mestre e a mãe podem dizer quem é o dono do grupo\.'\)/);
  assert.match(index, /registrarDonoGrupo\(cfgDonoGrupo, idsAlvoDG/);
  assert.match(index, /removerDonoGrupo\(cfgDonoGrupo\)/);
  // Frase natural com ou sem chamar a Sants antes.
  assert.match(index, /\[\/\^\(esse\|essa\) \(e\|é\) \(o\|a\)\? \?\(dono\|dona\) do grupo\\b\/, 'donogrupo'\]/);
  assert.match(index, /vale mesmo sem chamar a Sants/);
  assert.match(menus, /!donogrupo @pessoa/);
  assert.match(menus, /Só dono do grupo\/mestre\/mãe mexe nos admins/);
});

test('quemDonoGrupo: designada > criador > ninguém, sem inventar', () => {
  const BOT = '5511777777777@s.whatsapp.net';
  const cfg = {};
  registrarDonoGrupo(cfg, [DONO_LID, DONO_PN], 'f');
  const meta = { owner: CRIADOR_LID, participants: [
    { id: CRIADOR_LID, lid: CRIADOR_LID, phoneNumber: CRIADOR_PN, admin: 'superadmin' },
  ] };
  // Designada ganha do criador, gênero guardado, marca pelo número.
  assert.deepEqual(quemDonoGrupo(cfg, meta, { idsBot: [BOT], generoPedido: 'm' }),
    { tipo: 'designado', jid: DONO_PN, genero: 'f' });
  // Sem designação: criador real do grupo.
  assert.deepEqual(quemDonoGrupo({}, meta, { idsBot: [BOT] }),
    { tipo: 'criador', jid: CRIADOR_PN, genero: null });
  // Sem designado e sem criador visível: ninguém, não inventa.
  assert.deepEqual(quemDonoGrupo({}, null, { idsBot: [BOT], generoPedido: 'f' }),
    { tipo: 'nenhum', jid: null, genero: 'f' });
  // Designação errada nela mesma não a faz dona: cai pro criador.
  const cfgBot = {};
  registrarDonoGrupo(cfgBot, [BOT], 'f');
  assert.equal(quemDonoGrupo(cfgBot, meta, { idsBot: [BOT] }).tipo, 'criador');
  // Outro grupo não herda a designação.
  assert.equal(quemDonoGrupo({}, meta, { idsBot: [BOT] }).jid, CRIADOR_PN);
});
