// #rpg on/off por grupo (pedido do Lucas 2026-12-23: "Cada grupo tem
// q ativar"). Grupo novo/sem configuração nasce com o RPG DESLIGADO;
// admin do grupo, dono ou mãe ativam com #rpg on naquele grupo.
// Grupo que já existia no config salvo antes desta função (Poing, Fig
// e os demais onde ela já estava) é migrado ligado uma única vez em
// carregarConfig — ninguém perde o RPG que já usava.
// Desligar não apaga progresso nenhum: o RPG é global (rpg.json) e
// continua igual no PV e nos grupos com #rpg on.

// Comandos de RPG/anomalia/economia bloqueados com o RPG desligado
// no grupo: menu anomalia inteiro, economia Gold/moedas, PvP/arena,
// dungeon/dupla, waifus e leilão/fazenda. Fora da lista de propósito:
// conversa, proteções, #play, figurinhas, brincadeiras/jogos sociais
// (esses têm o #brincadeiras on/off próprio) e os protegidos que o
// Lucas mandou não mexer (amuleto, #slots, granny, doors, torre,
// minado).
export const COMANDOS_RPG_GRUPO = new Set((
  // Menus
  'menuanomalia menugold '
  // Anomalia: jogar
  + 'anomalia anomaliagrupo anomaliadupla anomaliadodia chefe boss ondas onda masmorra '
  + 'rota cargas comprarcarga rotas viajar escolher reputacao rankingrota '
  + 'dupla dungeondupla dungeonparty batalhadupla dungeon party investigar cota trabalhar '
  + 'missoes missoesdiarias batalhapet chefemundial bater trocar '
  + 'choices escolhas labirinto rvchoices cancelarchoices '
  // Personagem/build
  + 'saldo dinheiro grana carteira meusaldo statusrpg personagem perfilrpg classes classe '
  + 'rolarclasse destaqueclasse pity minhasclasses restaurarclasse esquadrao esquadrão sombras '
  + 'trocarclasse descartarclasse racas raca raças raça minhraca minharaça trocarrera trocarraca trocarraça '
  + 'evoluirraca evoluirraça equipar equipamentos arcanas arcana auras aura '
  + 'inventario usar profissoes profissao pet pets meuspets ativarpet desativarpet '
  + 'evoluirpet evolucaopet evoluirpets evolucaopets shinys maldicao '
  // Times/aliancas/recrutamento/hall
  + 'criartime entrartime time times ranktime convidartime aceitartime recusartime '
  + 'fechartime abrirtime pedidostime aceitarpedido recusarpedido alianca aliancas '
  + 'aceitaralianca recusaralianca sairtime removermembro lematime cargos cargostime '
  + 'bracodireito general removercargo supervisionar supervisionartime renomeartime '
  + 'missoestime treinartime treinarguerreiro missoesguerreiros halldafama hallfama '
  + 'recrutamento monstrostime demoniosdotime fichaguerreiro fichamonstro guerreiro '
  + 'expulsarmonstro soltarmonstro '
  // Loja/mercado
  + 'lojaanomalia compraranomalia mercado vendermercado comprarmercado cancelarmercado '
  + 'loja comprar lojagold comprargold '
  // Progresso/ranks
  + 'rankanomalia insignias insignia progressoanomalia diarioanomalia missaosemanal '
  + 'ranks ranklevel rankrpg rankricos rankgold rankdungeon rankdupla rankcasal evento eventos premiacao top3semana '
  + 'trofeu lenda platina '
  // Economia moedas/Gold
  + 'daily diario dailygold banco depositar sacar transferir doar roubar escudo '
  + 'gold saldogold trocargold vendergold transferirgold ganhargold pescar pescargold '
  + 'minerar minerar_gold roubargold escudogold comprarbomba usarbomba bunker '
  + 'cassino roleta apostargold statusgold infogold bancogold depositargold sacargold '
  + 'doargold pix quiznumero caraoucoroa dadogold raspadinha roletadasorte bolaogold '
  + 'vingancagold enviarcachaca emprestargold pagardivida modogold tirargold zerargold '
  + 'sorteiogold zerarrankgold extrato empregos peixes vender embebedar assaltarbanco '
  + 'seguro addgold removegold darraca darraça capinar '
  // PvP/arena/waifu/leilao/fazenda
  + 'pvp duelo arena pvparena roll waifu waifus claim reivindicar liberarwaifu '
  + 'minhaswaifus colecao album ranking rankwaifu favorita favoritawaifu cuidarwaifu '
  + 'carinhowaifu menuwaifu ajudawaifu waifupity perfil '
  + 'leilao resetleilao resetarleilao zerarleilao fazenda'
).split(' '));

// RPG ligado neste grupo? Só true explícito liga — grupo novo/sem
// configuração (undefined) é desligado, conforme a ordem do Lucas.
export function rpgLigadoGrupo(cfgGrupo) {
  return cfgGrupo?.rpg === true;
}

// Interpreta o argumento do #rpg: true (on), false (off) ou null
// (sem argumento/inválido = só mostrar o estado).
export function interpretarRpg(arg) {
  const v = String(arg || '').trim().toLowerCase();
  if (['on', '1', 'ligar', 'ativar', 'liga', 'ativa'].includes(v)) return true;
  if (['off', '0', 'desligar', 'desativar', 'desliga', 'desativa'].includes(v)) return false;
  return null;
}

export function ehComandoRpg(comando) {
  return COMANDOS_RPG_GRUPO.has(String(comando || '').toLowerCase());
}

// Migração única: grupo que já estava no config salvo antes do #rpg
// existir entra ligado (não quebra Poing/Fig nem grupo que já usava).
// Grupo novo nasce com rpg:false explícito no configGrupo, então a
// migração nunca religa quem foi desligado ou nunca ativou.
export function migrarRpgGruposExistentes(grupos) {
  if (!grupos || typeof grupos !== 'object') return grupos;
  for (const cfg of Object.values(grupos)) {
    if (cfg && typeof cfg === 'object' && cfg.rpg === undefined) cfg.rpg = true;
  }
  return grupos;
}
