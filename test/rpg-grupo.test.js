import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  COMANDOS_RPG_GRUPO, rpgLigadoGrupo, interpretarRpg, ehComandoRpg,
  migrarRpgGruposExistentes,
} from '../rpg-grupo.js';

const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
const menus = fs.readFileSync(new URL('../menus.js', import.meta.url), 'utf8');

test('#rpg: grupo novo/sem configuração nasce desligado, cada grupo ativa o seu', () => {
  assert.equal(rpgLigadoGrupo({}), false);
  assert.equal(rpgLigadoGrupo({ rpg: false }), false);
  assert.equal(rpgLigadoGrupo(null), false);
  assert.equal(rpgLigadoGrupo({ rpg: true }), true);
  // Grupo novo no configGrupo nasce com rpg:false explícito.
  assert.match(index, /brincadeiras: true, rpg: false, cooldownSeg: 0,/);
});

test('#rpg: grupo que já existia no config (Poing/Fig) migra ligado, sem religa quem desligou', () => {
  const grupos = {
    'poing@g.us': { antilink: true },
    'fig@g.us': {},
    'novo@g.us': { rpg: false },
    'ativo@g.us': { rpg: true },
  };
  migrarRpgGruposExistentes(grupos);
  assert.equal(grupos['poing@g.us'].rpg, true);
  assert.equal(grupos['fig@g.us'].rpg, true);
  assert.equal(grupos['novo@g.us'].rpg, false);
  assert.equal(grupos['ativo@g.us'].rpg, true);
  // Migração roda ao carregar o config salvo.
  assert.match(index, /grupos: migrarRpgGruposExistentes\(salvo\.grupos/);
});

test('#rpg on/off: interpreta argumento, sem argumento só mostra estado', () => {
  assert.equal(interpretarRpg('on'), true);
  assert.equal(interpretarRpg('ligar'), true);
  assert.equal(interpretarRpg('off'), false);
  assert.equal(interpretarRpg('desativar'), false);
  assert.equal(interpretarRpg(''), null);
  assert.equal(interpretarRpg(undefined), null);
  assert.equal(interpretarRpg('talvez'), null);
});

test('#rpg off bloqueia RPG/anomalia/economia e menus, sem tocar conversa/play/fig/proteções', () => {
  for (const cmd of ['anomalia', 'chefe', 'ondas', 'masmorra', 'menuanomalia', 'menugold',
    'statusrpg', 'rolarclasse', 'lojaanomalia', 'compraranomalia', 'saldo', 'daily',
    'dailygold', 'lojagold', 'comprargold', 'pescar', 'trabalhar', 'pvp', 'arena',
    'criartime', 'recrutamento', 'halldafama', 'roll', 'claim']) {
    assert.equal(ehComandoRpg(cmd), true, cmd);
  }
  for (const cmd of ['play', 'figurinha', 'figsants', 'salvarfig', 'menu', 'menuadm',
    'antilink', 'kick', 'brincadeiras', 'menujogos', 'rpg', 'slots', 'granny',
    'doors', 'torre', 'minado']) {
    assert.equal(ehComandoRpg(cmd), false, cmd);
  }
  assert.ok(COMANDOS_RPG_GRUPO.size > 150);
});

test('#rpg: handler só admin/dono/mãe altera, persiste por grupo, outro grupo intacto', () => {
  // Simulação do estado por grupo: ligar um não liga o outro.
  const grupos = { 'a@g.us': { rpg: false }, 'b@g.us': { rpg: false } };
  grupos['a@g.us'].rpg = interpretarRpg('on');
  assert.equal(rpgLigadoGrupo(grupos['a@g.us']), true);
  assert.equal(rpgLigadoGrupo(grupos['b@g.us']), false);
  grupos['a@g.us'].rpg = interpretarRpg('off');
  assert.equal(rpgLigadoGrupo(grupos['a@g.us']), false);

  assert.match(index, /if \(comando === 'rpg'\) \{/);
  assert.match(index, /if \(!ehAdminOuDono\(participantesRpg\)\)/);
  assert.match(index, /cfgRpg\.rpg = novoRpg;\s*\n\s*salvarConfig\(\);/);
  assert.match(index, /if \(rpgOffGrupo && ehComandoRpg\(comando\)\) \{/);
  // Menu adm ensina o comando.
  assert.match(menus, /!rpg on\/off/);
});

test('#rpg off: sessão aberta e XP de conversa param, progresso não é apagado', () => {
  assert.match(index, /const rpgOffGrupo = ehGrupoMsg && !rpgLigadoGrupo\(configGrupo\(chatId\)\);/);
  assert.match(index, /if \(texto && !rpgOffGrupo && Date\.now\(\) - \(ultimoXpPorUsuario/);
  for (const mapa of ['masmorrasAnomalia', 'ondasAnomalia', 'chefesAnomalia', 'escolhasPendentes', 'enigmasPendentes']) {
    assert.match(index, new RegExp(`rpgOffGrupo \\? null : await acharPendenteAnomalia\\(${mapa},`));
  }
  // Nada no caminho do #rpg apaga RPG/progresso.
  const trecho = index.slice(index.indexOf("if (comando === 'rpg')"), index.indexOf('// Item 3 Sandro'));
  assert.doesNotMatch(trecho, /delete RPG|RPG =|salvarRpg|moedas = 0|gold = 0/);
  assert.match(trecho, /progresso de todo mundo tá guardado/);
});
