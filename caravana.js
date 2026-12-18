// ===== Caravana de Mercadores — Rota das Relíquias =====
// Comércio com risco: comprar carga, escolher rota, 3 encontros, entregar.
// Lógica pura (muta o objeto do jogador, sem WhatsApp) pra ser testável.
// Persistência: jog.caravana dentro do rpg.json; quem chama salva após
// cada mutação (save na hora, padrão da Sants).
import crypto from 'node:crypto';

export const CARGAS_CARAVANA = [
  { id: 1, nome: 'Grãos de Bruma', emoji: '🌾', valor: 200000 },
  { id: 2, nome: 'Seda Astral', emoji: '🧵', valor: 500000 },
  { id: 3, nome: 'Cristais do Abismo', emoji: '💎', valor: 1000000 },
  { id: 4, nome: 'Relíquia Lacrada', emoji: '📦', valor: 2000000 },
];

export const ROTAS_CARAVANA = [
  { id: 1, nome: 'Estrada do Porto', emoji: '⚓', multBp: 12000, repMin: 0, repBase: 10 },
  { id: 2, nome: 'Trilha da Névoa', emoji: '🌫️', multBp: 14000, repMin: 100, repBase: 16 },
  { id: 3, nome: 'Passo dos Bandidos', emoji: '🗡️', multBp: 16500, repMin: 300, repBase: 24 },
  { id: 4, nome: 'Rota Proibida', emoji: '☠️', multBp: 19000, repMin: 700, repBase: 40, extrema: true },
];

export const RANKS_CARAVANA = [
  { rep: 0, nome: 'Carreteiro', emoji: '🐎' },
  { rep: 100, nome: 'Guia de Estrada', emoji: '🧭' },
  { rep: 300, nome: 'Mestre de Comboio', emoji: '🐴' },
  { rep: 700, nome: 'Barão das Rotas', emoji: '👑' },
  { rep: 1500, nome: 'Soberano da Caravana', emoji: '♛' },
];

export const LIMITE_VIAGENS_DIA = 4;
export const TETO_LUCRO_DIA = 600000;
export const TETO_GOLD_DIA = 200;
export const EXPIRA_VIAGEM_MS = 6 * 60 * 60 * 1000;
export const JACKPOT_CHANCE = 0.002;
export const JACKPOT_VALOR = 3000000;
export const JACKPOT_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

// chance base %, custo % da carga POR ROTA (índice rotaId-1), perda de
// integridade (bp) se falhar. Custo escala com a rota porque o
// multiplicador escala: custo fixo deixava a cautelosa com EV de
// +228k/+626k/+1.123k/+1.621k (carga 2mi) e teto batido numa viagem.
// Alvo calibrado por Monte Carlo: EV seguro ≈ +3%/+6%/+10%/+14% da
// carga; equilibrada logo abaixo; arriscada EV menor com variância
// real; apostar EV negativo.
export const ESCOLHAS_CARAVANA = [
  { n: 1, nome: 'Cautelosa', emoji: '🛡️', chance: 95, custoPctPorRota: [5.5, 11.5, 19, 27], perdaMinBp: 800, perdaMaxBp: 2000 },
  { n: 2, nome: 'Equilibrada', emoji: '⚖️', chance: 80, custoPctPorRota: [2.5, 8, 15.5, 23], perdaMinBp: 1100, perdaMaxBp: 2500 },
  { n: 3, nome: 'Arriscada', emoji: '🎲', chance: 60, custoPctPorRota: [0, 0, 0, 0], perdaMinBp: 2400, perdaMaxBp: 5000 },
  { n: 4, nome: 'Apostar tudo', emoji: '🔥', chance: 35, custoPctPorRota: [0, 0, 0, 0], perdaMinBp: 3500, perdaMaxBp: 7000 },
];

// Modificadores mecânicos do encontro (mudam chance/custo de verdade).
export const MODIFICADORES_CARAVANA = [
  { id: 'nenhum', nome: null, deltaChance: 0, deltaCustoPct: 0 },
  { id: 'chuva', nome: '🌧️ Chuva pesada na estrada', deltaChance: -3, deltaCustoPct: 1 },
  { id: 'vento', nome: '🍃 Vento a favor dos cavalos', deltaChance: 3, deltaCustoPct: 0 },
  { id: 'mercado', nome: '🏪 Feira de estrada (preços baixos)', deltaChance: 0, deltaCustoPct: -1 },
  { id: 'lama', nome: '🟤 Lama até o eixo da carroça', deltaChance: -5, deltaCustoPct: 0 },
  { id: 'guia', nome: '🧭 Guia local oferecendo atalho', deltaChance: 5, deltaCustoPct: 0, soEscolhas: [1, 2] },
  { id: 'pedagio', nome: '🪙 Pedágio improvisado dos guardas', deltaChance: 0, deltaCustoPct: 1 },
  { id: 'lua', nome: '🌕 Lua cheia, estrada visível', deltaChance: 4, deltaCustoPct: 0 },
];

// Falha gera flag que muda o encontro seguinte.
const FLAG_POR_TIPO = { ameaca: 'perseguido', social: 'perseguido', estrada: 'atrasado', clima: 'atrasado' };
// Sinal físico da flag, mostrado no card ANTES do encontro (telegraphing).
export const SINAL_FLAG = {
  ferido: '🩸 Um pano manchado de sangue tá amarrado no seu braço.',
  atrasado: '🛞 A roda lascada range a cada volta da carroça.',
  perseguido: '🐾 Pegadas frescas vêm seguindo a carroça de perto.',
};
export const TEXTO_FLAG = {
  ferido: '🩹 Você tá ferido: a opção cautelosa custa +1% da carga.',
  atrasado: '⏰ Você tá atrasado: a opção equilibrada perde 5% de chance.',
  perseguido: '👁️ Estão te perseguindo: arriscada/apostar perdem 5% de chance.',
};

// 72 encontros-base (18 por rota). Formato: Título|Cena|tipo|npc?
const BASES_BRUTAS = {
  1: [
    'Ponte de madeira|As tábuas rangem sobre o rio raso e um carroceiro espera do outro lado.|estrada',
    'Fiscal do porto|Um fiscal sonolento pede pra ver os lacres da carga.|social|npc|tag:carga-alta',
    'Gaivotas famintas|Aves cercam as carroças bicando as lonas.|clima|tag:carga-baixa',
    'Maré subindo|A água invade o trecho baixo da estrada costeira.|clima',
    'Pescador endividado|Um pescador implora carona até a vila seguinte.|social|tag:carga-baixa',
    'Roda trincada|Um aro da roda racha no meio do caminho de pedras.|estrada',
    'Nevoeiro do cais|A névoa engole as placas e os marcos da estrada.|clima',
    'Menino mensageiro|Um garoto corre ao lado pedindo pra entregar um recado.|social|tag:carga-baixa',
    'Carga escorregando|As cordas afrouxam e a carga balança perigosamente.|estrada',
    'Velho Bento no cais|O velho Bento reconhece sua carroça e oferece ajuda.|social|npc',
    'Cachorro do farol|Um cachorro enorme bloqueia a passagem latindo.|ameaca|tag:carga-baixa',
    'Poça funda|Uma poça esconde um buraco maior que a roda.|estrada',
    'Vendedor de mapas|Um ambulante jura que o atalho dele economiza uma hora.|social|tag:carga-alta',
    'Vento do mar|Rajadas empurram a carroça pro acostamento de areia.|clima',
    'Barril vazando|Um barril estranho vaza perto da sua carga.|estrada',
    'Guarda aposentado|Um ex-guarda pede moedas pra "proteger" o trecho.|social|tag:carga-alta',
    'Caranguejos na pista|Centenas de caranguejos atravessam a estrada.|clima',
    'Sino da capela|O sino toca e a vila inteira sai pra ver a caravana.|social',
  ],
  2: [
    'Névoa viva|A névoa se move contra o vento, como se respirasse.|clima',
    'Sussurros na trilha|Vozes chamam seu nome de dentro da mata.|ameaca',
    'Placa virada|Alguém girou a placa: dois caminhos, nenhum confiável.|estrada',
    'Ermitão da trilha|Um ermitão oferece chá e notícias da estrada.|social|npc|tag:carga-baixa',
    'Pântano raso|O chão cede e a carroça afunda até o eixo.|estrada',
    'Lobos ao longe|Uivos respondem uns aos outros ao redor da trilha.|ameaca',
    'Chuva de cinzas|Cinza fina cai do céu sem fogo por perto.|clima',
    'Ponte de cipó|A única travessia balança sobre o desfiladeiro.|estrada',
    'Mercador perdido|Um colega de ofício pede ajuda com a carroça tombada.|social|tag:carga-baixa',
    'Velho Bento na névoa|Bento surge da névoa com uma lanterna acesa.|social|npc',
    'Corvos em círculo|Corvos giram sobre um ponto fixo da trilha.|clima|tag:carga-baixa',
    'Armadilha de caçador|Uma armadilha de urso está armada no meio do caminho.|ameaca',
    'Fonte suspeita|Água cristalina demais num lugar onde tudo é turvo.|estrada',
    'Criança de branco|Uma criança imóvel observa a caravana passar.|ameaca',
    'Desmoronamento|Pedras rolam e fecham metade da trilha.|estrada',
    'Fogueira abandonada|Brasas ainda quentes e pegadas recentes ao redor.|social',
    'Sino sem torre|Um sino toca onde não há construção nenhuma.|clima',
    'Guarda da névoa|Um guarda de capa cinza exige a taxa da trilha.|social|tag:carga-alta',
  ],
  3: [
    'Emboscada no desfiladeiro|Silhuetas se movem nas pedras acima do passo.|ameaca',
    'Pedágio dos bandidos|Um tronco caído e homens armados esperando.|ameaca',
    'Espião na taverna|Alguém anota o valor da sua carga num caderno.|social|tag:carga-alta',
    'Velho Bento ferido|Bento aparece com o braço enfaixado pedindo escolta.|social|npc',
    'Tiro de aviso|Uma flecha crava na madeira da carroça.|ameaca',
    'Desfiladeiro estreito|A carroça mal passa entre as paredes de pedra.|estrada',
    'Fumaça no horizonte|Uma coluna de fumaça marca o próximo vilarejo.|clima',
    'Cavaleiro sem brasão|Um cavaleiro solitário acompanha a caravana de longe.|ameaca',
    'Ponte cobrada|Bandidos controlam a ponte e o preço subiu.|social|tag:carga-alta',
    'Avalanche pequena|Neve e pedras descem a encosta do passo.|clima',
    'Informante|Um informante vende o paradeiro da próxima emboscada.|social|tag:carga-alta',
    'Rastro de sangue|Marcas recentes cruzam a estrada e somem na mata.|estrada',
    'Cães de guerra|Cães treinados farejam a carga de longe.|ameaca',
    'Desertor|Um desertor pede pra viajar escondido na carroça.|social|tag:carga-baixa',
    'Tempestade na serra|Raios caem nos picos ao redor do passo.|clima',
    'Carroça queimada|Os restos de outra caravana bloqueiam metade da via.|estrada',
    'Chefe local|O chefão da região quer "conversar" sobre a passagem.|social|npc|tag:carga-alta',
    'Silêncio total|Os pássaros calam de repente. Algo vem aí.|ameaca',
  ],
  4: [
    'Portão sem guardas|O portão da rota proibida está aberto. Ninguém à vista.|ameaca',
    'Entidade na estrada|Uma figura alta demais espera no meio do caminho.|ameaca',
    'Chuva negra|Gotas escuras mancham a lona e cheiram a ferro.|clima',
    'Velho Bento, outra vez|Bento sorri: "Você voltou. Eu avisei que voltaria."|social|npc',
    'Estrada que muda|As marcas do caminho não batem com o mapa.|estrada',
    'Sussurro da carga|Algo dentro da relíquia parece... respirar.|ameaca|tag:carga-alta',
    'Lua vermelha|A lua nasce vermelha e os cavalos se agitam.|clima',
    'Mercador sem rosto|Um colega de capuz oferece comprar sua carga no ato.|social|tag:carga-alta',
    'Ponte sobre o vazio|A ponte cruza um abismo sem fundo visível.|estrada',
    'Cobradores da entidade|Figuras de máscara pedem o "tributo da passagem".|social|tag:carga-alta',
    'Terra tremendo|O chão treme em pulsos regulares, como um coração.|clima',
    'Caravana fantasma|Outra caravana passa em silêncio, sem tocar o chão.|ameaca',
    'Relógio parado|Seu relógio para. O sol também parece parado.|clima',
    'Desvio obrigatório|Um desmoronamento força o caminho pelo cemitério antigo.|estrada',
    'Voz conhecida|A voz de alguém querido chama de dentro da mata.|ameaca',
    'Guardião do lacre|Um guardião examina o lacre da relíquia sem piscar.|social|npc|tag:carga-alta',
    'Névoa com olhos|Pontos de luz observam de dentro da névoa densa.|ameaca',
    'Última placa|"Volte" — escrita com a sua própria letra.|estrada',
  ],
};

export const ENCONTROS_CARAVANA = {};
for (const [rotaId, lista] of Object.entries(BASES_BRUTAS)) {
  ENCONTROS_CARAVANA[rotaId] = lista.map((bruto, i) => {
    const [titulo, cena, tipo, ...extras] = bruto.split('|');
    const tag = (extras.find((x) => x.startsWith('tag:')) || '').slice(4) || null;
    return { id: `r${rotaId}e${i + 1}`, titulo, cena, tipo, npc: extras.includes('npc'), tag };
  });
}

// Interceptação do Bento: ~1 a cada 7 viagens substitui o encontro do
// meio por uma negociação com decisão econômica real e efeito limitado.
export const CHANCE_BENTO = 1 / 7;
export const ENCONTRO_BENTO = {
  id: 'bento-especial', titulo: 'Bento intercepta a caravana', tipo: 'social', npc: true, tag: null, especial: 'bento',
  cena: 'O velho Bento surge num cruzamento com a carroça dele atravessada: "Conheço um desvio e um comprador. Mas nada é de graça, mercador."',
};
// Opções próprias da negociação (mesma função exibe/calcula).
// Custo por rota alinhado às escolhas normais: substituir um encontro
// caro por negociação barata inflava o EV seguro em até +19%.
export const OPCOES_BENTO = [
  { n: 1, nome: 'Pagar o desvio do Bento', emoji: '🛣️', chance: 95, custoPctPorRota: [5.5, 11.5, 19, 27], perdaMinBp: 800, perdaMaxBp: 2000, curaBp: 500, repBonus: 0 },
  { n: 2, nome: 'Negociar a margem', emoji: '🤝', chance: 80, custoPctPorRota: [2.5, 8, 15.5, 23], perdaMinBp: 1100, perdaMaxBp: 2500, curaBp: 300, repBonus: 8 },
  { n: 3, nome: 'Vender parte da carga', emoji: '💰', chance: 60, custoPctPorRota: [0, 0, 0, 0], perdaMinBp: 2400, perdaMaxBp: 5000, bonusPct: 2, repBonus: 0 },
  { n: 4, nome: 'Recusar e seguir viagem', emoji: '🐎', chance: 85, custoPctPorRota: [0, 0, 0, 0], perdaMinBp: 800, perdaMaxBp: 2000, repBonus: 2 },
];

const rngPadrao = () => crypto.randomInt(0, 1000000) / 1000000;
const inteiro = (v) => Math.max(0, Math.floor(Number(v) || 0));

export function rankCaravana(rep) {
  let atual = RANKS_CARAVANA[0];
  for (const r of RANKS_CARAVANA) if (rep >= r.rep) atual = r;
  const idx = RANKS_CARAVANA.indexOf(atual);
  return { ...atual, proximo: RANKS_CARAVANA[idx + 1] || null };
}

// Desconto de custo por reputação: até -10% (sobre o custo, não pontos).
export function descontoCustoCaravana(rep) {
  if (rep >= 1500) return 0.10;
  if (rep >= 700) return 0.07;
  if (rep >= 300) return 0.05;
  return 0;
}

export function garantirCaravana(jog, hoje) {
  if (!jog.caravana || typeof jog.caravana !== 'object') jog.caravana = {};
  const c = jog.caravana;
  c.rep = inteiro(c.rep);
  if (!c.seen || typeof c.seen !== 'object') c.seen = {};
  if (!c.dia || typeof c.dia !== 'object' || (c.dia.dayKey !== hoje && !c.viagem)) {
    c.dia = { dayKey: hoje, viagens: 0, extremaUsada: false, liquido: 0, gold: 0 };
  }
  c.dia.viagens = inteiro(c.dia.viagens);
  c.dia.liquido = Math.floor(Number(c.dia.liquido) || 0);
  c.dia.gold = inteiro(c.dia.gold);
  if (c.carga && (!CARGAS_CARAVANA.some((x) => x.id === c.carga.id))) c.carga = null;
  if (c.viagem && (typeof c.viagem !== 'object' || !ROTAS_CARAVANA.some((r) => r.id === c.viagem.rotaId))) c.viagem = null;
  c.viagensTotal = inteiro(c.viagensTotal);
  c.lucroTotal = Math.floor(Number(c.lucroTotal) || 0);
  return c;
}

export function tetoRestanteCaravana(c) {
  return Math.max(0, TETO_LUCRO_DIA - c.dia.liquido);
}

export function comprarCargaCaravana(jog, cargaId, hoje) {
  const c = garantirCaravana(jog, hoje);
  const carga = CARGAS_CARAVANA.find((x) => x.id === Number(cargaId));
  if (!carga) return { erro: 'carga-invalida' };
  if (c.viagem) return { erro: 'em-viagem' };
  if (c.carga) return { erro: 'ja-tem-carga', carga: CARGAS_CARAVANA.find((x) => x.id === c.carga.id) };
  if (c.dia.viagens >= LIMITE_VIAGENS_DIA) return { erro: 'sem-viagens-hoje' };
  if ((jog.moedas || 0) < carga.valor) return { erro: 'sem-saldo', faltam: carga.valor - (jog.moedas || 0) };
  jog.moedas -= carga.valor;
  c.carga = { id: carga.id, valor: carga.valor, compradaEm: Date.now() };
  return { ok: true, carga, saldo: jog.moedas };
}

function elegivelPorCarga(base, cargaValor) {
  if (base.tag === 'carga-alta') return cargaValor >= 1000000;
  if (base.tag === 'carga-baixa') return cargaValor <= 500000;
  return true;
}
function sortearEncontros(c, rotaId, rng, cargaValor = 0) {
  const pool = ENCONTROS_CARAVANA[rotaId];
  if (!Array.isArray(c.seen[rotaId])) c.seen[rotaId] = [];
  const elegiveis = pool.filter((e) => elegivelPorCarga(e, cargaValor));
  let vistos = c.seen[rotaId].filter((id) => pool.some((e) => e.id === id));
  let disponiveis = elegiveis.filter((e) => !vistos.includes(e.id));
  const escolhidos = [];
  const copia = [...disponiveis];
  while (escolhidos.length < 3 && copia.length) {
    const i = Math.floor(rng() * copia.length);
    escolhidos.push(copia.splice(i, 1)[0]);
  }
  if (escolhidos.length < 3) {
    // Fim do baralho elegível: completa com já vistos (fora os últimos 3,
    // pra não repetir colado) e recomeça o ciclo só com os desta viagem.
    const ultimos = vistos.slice(-3);
    const resto = elegiveis.filter((e) => !escolhidos.includes(e) && !ultimos.includes(e.id));
    while (escolhidos.length < 3 && resto.length) {
      const i = Math.floor(rng() * resto.length);
      escolhidos.push(resto.splice(i, 1)[0]);
    }
    vistos = [];
  }
  // Seen gravado já no #viajar (quem chama salva na hora).
  c.seen[rotaId] = [...vistos, ...escolhidos.map((e) => e.id)];
  return escolhidos.map((base) => {
    // Modificador: 55% nenhum, resto sorteado entre os mecânicos.
    const mod = rng() < 0.55
      ? MODIFICADORES_CARAVANA[0]
      : MODIFICADORES_CARAVANA[1 + Math.floor(rng() * (MODIFICADORES_CARAVANA.length - 1))];
    return { baseId: base.id, modId: mod.id };
  });
}

export function iniciarViagemCaravana(jog, rotaId, hoje, agora = Date.now(), rng = rngPadrao) {
  const c = garantirCaravana(jog, hoje);
  const rota = ROTAS_CARAVANA.find((r) => r.id === Number(rotaId));
  if (!rota) return { erro: 'rota-invalida' };
  if (c.viagem) return { erro: 'em-viagem' };
  if (!c.carga) return { erro: 'sem-carga' };
  if (c.dia.viagens >= LIMITE_VIAGENS_DIA) return { erro: 'sem-viagens-hoje' };
  if (rota.extrema && c.dia.extremaUsada) return { erro: 'extrema-usada' };
  if (c.rep < rota.repMin) return { erro: 'rep-insuficiente', rota, faltam: rota.repMin - c.rep };
  const tetoRestante = tetoRestanteCaravana(c);
  if (tetoRestante <= 0) return { erro: 'teto-atingido' };
  // Slot + flag extrema consomem AGORA, no #viajar.
  c.dia.viagens++;
  if (rota.extrema) c.dia.extremaUsada = true;
  const carga = CARGAS_CARAVANA.find((x) => x.id === c.carga.id);
  const lucroMaxBruto = Math.floor(carga.valor * rota.multBp / 10000) - carga.valor;
  c.viagem = {
    rotaId: rota.id,
    cargaId: carga.id,
    cargaValor: carga.valor,
    dayKey: hoje,
    liquidoDiaAntes: c.dia.liquido,
    goldDiaAntes: c.dia.gold,
    integridadeBp: 10000,
    encontroIdx: 0,
    encontros: (() => {
      const encs = sortearEncontros(c, rota.id, rng, carga.valor);
      if (rng() < CHANCE_BENTO) {
        // Base substituída não foi vista: sai do seen pra não gastar o pool.
        c.seen[rota.id] = c.seen[rota.id].filter((id) => id !== encs[1].baseId);
        encs[1] = { baseId: ENCONTRO_BENTO.id, modId: 'nenhum', especial: 'bento' };
      }
      return encs;
    })(),
    flags: [],
    custosTotal: 0,
    bonusMoedas: 0,
    repBonus: 0,
    iniciadaEm: agora,
    expiraEm: agora + EXPIRA_VIAGEM_MS,
    ultimoMsgId: null,
  };
  c.carga = null;
  return {
    ok: true, rota, carga, viagem: c.viagem,
    tetoRestante, lucroMaxBruto, lucroMaxEfetivo: Math.min(lucroMaxBruto, tetoRestante),
    viagensRestantes: LIMITE_VIAGENS_DIA - c.dia.viagens,
  };
}

export function encontroAtualCaravana(c) {
  const v = c.viagem;
  if (!v || v.encontroIdx >= 3) return null;
  const enc = v.encontros[v.encontroIdx];
  const base = enc.especial === 'bento'
    ? ENCONTRO_BENTO
    : ENCONTROS_CARAVANA[v.rotaId].find((e) => e.id === enc.baseId);
  const mod = MODIFICADORES_CARAVANA.find((m) => m.id === enc.modId) || MODIFICADORES_CARAVANA[0];
  const flags = [...(v.flags || [])];
  return {
    idx: v.encontroIdx, base, mod, flags, especial: enc.especial || null,
    sinais: flags.map((f) => SINAL_FLAG[f]).filter(Boolean),
  };
}

// Única fonte de chance/custo: o que exibe é o que calcula.
export function opcoesEncontroCaravana(c) {
  const v = c.viagem;
  const atual = encontroAtualCaravana(c);
  if (!v || !atual) return [];
  const desconto = descontoCustoCaravana(c.rep);
  if (atual.especial === 'bento') {
    return OPCOES_BENTO.map((esc) => ({
      ...esc,
      custoPct: esc.custoPctPorRota[v.rotaId - 1],
      custo: Math.floor(v.cargaValor * esc.custoPctPorRota[v.rotaId - 1] / 100 * (1 - desconto)),
      travada: false, motivoTrava: null, mutacao: null,
    }));
  }
  // Bloqueio/mutação contextual: no máximo 1 escolha travada, sempre
  // sobram pelo menos 3 jogáveis. Trava rejeita sem consumir.
  let trava = null; // { n, motivo }
  if (v.flags?.includes('ferido')) trava = { n: 4, motivo: '🔒 ferido demais pra apostar tudo' };
  else if (v.flags?.includes('atrasado')) trava = { n: 1, motivo: '🔒 sem tempo pra cautela: atrasado' };
  else if (v.flags?.includes('perseguido')) trava = { n: 2, motivo: '🔒 não dá pra negociar sendo perseguido' };
  else if (v.integridadeBp < 4000) trava = { n: 4, motivo: '🔒 carga frágil demais pra apostar' };
  return ESCOLHAS_CARAVANA.map((esc) => {
    let chance = esc.chance;
    let custoPct = esc.custoPctPorRota[v.rotaId - 1];
    if (!atual.mod.soEscolhas || atual.mod.soEscolhas.includes(esc.n)) {
      chance += atual.mod.deltaChance;
      custoPct += atual.mod.deltaCustoPct;
    }
    if (atual.base.npc && custoPct > 0) custoPct -= 1; // Bento/guia conhecido ajuda
    if (v.flags?.includes('ferido') && esc.n === 1) custoPct += 1;
    if (v.flags?.includes('atrasado') && esc.n === 2) chance -= 5;
    if (v.flags?.includes('perseguido') && esc.n >= 3) chance -= 5;
    let mutacao = null;
    if (v.rotaId === 4 && atual.base.tipo === 'ameaca' && esc.n === 1) {
      custoPct += 2; mutacao = '☠️ tributo da rota proibida: cautelosa +2% de custo';
    }
    if (v.integridadeBp < 6000 && esc.n === 3) {
      chance -= 5; mutacao = '📦 lona rasgada: arriscada -5% de chance';
    }
    chance = Math.max(5, Math.min(99, chance));
    custoPct = Math.max(0, custoPct);
    const custo = Math.floor(v.cargaValor * custoPct / 100 * (1 - desconto));
    const travada = trava?.n === esc.n;
    return { ...esc, chance, custoPct, custo, travada, motivoTrava: travada ? trava.motivo : null, mutacao };
  });
}

function liquidarViagem(jog, c, { expirada = false, rng = rngPadrao, agora = Date.now() } = {}) {
  const v = c.viagem;
  const rota = ROTAS_CARAVANA.find((r) => r.id === v.rotaId);
  const pagamentoBruto = Math.floor(v.cargaValor * rota.multBp / 10000 * v.integridadeBp / 10000);
  let liquido = pagamentoBruto + (v.bonusMoedas || 0) - v.cargaValor - v.custosTotal;
  // Clamp do teto diário (anunciado antes no #viajar).
  const tetoRestante = Math.max(0, TETO_LUCRO_DIA - v.liquidoDiaAntes);
  let pagamento = pagamentoBruto + (v.bonusMoedas || 0);
  let clampado = 0;
  if (liquido > tetoRestante) {
    clampado = liquido - tetoRestante;
    pagamento -= clampado;
    liquido = tetoRestante;
  }
  // Gold: integridade >= 90%, proporcional à carga, teto diário.
  let gold = 0;
  if (v.integridadeBp >= 9000) {
    gold = Math.min(Math.floor(v.cargaValor / 100000) * 10, Math.max(0, TETO_GOLD_DIA - v.goldDiaAntes));
  }
  // Jackpot: só extrema, integridade 100%, cooldown 30d, fora do teto.
  let jackpot = 0;
  if (!expirada && rota.extrema && v.integridadeBp === 10000
    && agora - (c.ultimoJackpotEm || 0) >= JACKPOT_COOLDOWN_MS
    && rng() < JACKPOT_CHANCE) {
    jackpot = JACKPOT_VALOR;
    c.ultimoJackpotEm = agora;
  }
  const repGanho = Math.max(1, Math.round(rota.repBase * v.integridadeBp / 10000)) + (v.repBonus || 0);
  jog.moedas = (jog.moedas || 0) + pagamento + jackpot;
  jog.gold = (jog.gold || 0) + gold;
  c.rep += repGanho;
  c.viagensTotal++;
  c.lucroTotal += liquido + jackpot;
  if (c.dia.dayKey === v.dayKey) {
    c.dia.liquido += liquido;
    c.dia.gold += gold;
  }
  const resultado = {
    rota, cargaValor: v.cargaValor, integridadeBp: v.integridadeBp,
    pagamento, pagamentoBruto, clampado, custosTotal: v.custosTotal,
    liquido, gold, jackpot, repGanho, repTotal: c.rep, expirada,
    tetoRestanteDepois: Math.max(0, TETO_LUCRO_DIA - (v.liquidoDiaAntes + liquido)),
  };
  c.viagem = null;
  return resultado;
}

export function expirarViagemCaravana(jog, hoje, agora = Date.now(), rng = rngPadrao) {
  const c = garantirCaravana(jog, hoje);
  if (!c.viagem || agora < c.viagem.expiraEm) return null;
  return liquidarViagem(jog, c, { expirada: true, rng, agora });
}

export function escolherCaravana(jog, encontroIdx, escolhaN, hoje, { agora = Date.now(), rng = rngPadrao, msgId = null } = {}) {
  const c = garantirCaravana(jog, hoje);
  const v = c.viagem;
  if (!v) return { erro: 'sem-viagem' };
  if (agora >= v.expiraEm) return { erro: 'expirada', liquidacao: liquidarViagem(jog, c, { expirada: true, rng, agora }) };
  // Idempotência: índice do encontro (double-tap) + msgId quando vier.
  if (Number(encontroIdx) !== v.encontroIdx) return { erro: 'encontro-desatualizado', encontroIdxAtual: v.encontroIdx };
  if (msgId && v.ultimoMsgId === msgId) return { erro: 'duplicada' };
  const opcoes = opcoesEncontroCaravana(c);
  const opcao = opcoes.find((o) => o.n === Number(escolhaN));
  if (!opcao) return { erro: 'escolha-invalida' };
  if (opcao.travada) return { erro: 'escolha-travada', motivo: opcao.motivoTrava };
  if ((jog.moedas || 0) < opcao.custo) return { erro: 'sem-saldo-custo', custo: opcao.custo, saldo: jog.moedas || 0 };
  const atual = encontroAtualCaravana(c);
  jog.moedas -= opcao.custo;
  v.custosTotal += opcao.custo;
  v.ultimoMsgId = msgId || v.ultimoMsgId;
  const sucesso = rng() * 100 < opcao.chance;
  let perdaBp = 0;
  let flagNova = null;
  let efeitoTexto = null;
  if (!sucesso) {
    perdaBp = opcao.perdaMinBp + Math.floor(rng() * (opcao.perdaMaxBp - opcao.perdaMinBp + 1));
    v.integridadeBp = Math.max(0, v.integridadeBp - perdaBp);
    flagNova = atual.especial ? null : (opcao.n === 4 ? 'ferido' : FLAG_POR_TIPO[atual.base.tipo]);
  } else if (atual.especial === 'bento') {
    if (opcao.curaBp) {
      const antes = v.integridadeBp;
      v.integridadeBp = Math.min(10000, v.integridadeBp + opcao.curaBp);
      efeitoTexto = `👴 Bento ajeitou a carga: integridade +${((v.integridadeBp - antes) / 100).toFixed(0)}%.`;
    }
    if (opcao.bonusPct) {
      const bonus = Math.floor(v.cargaValor * opcao.bonusPct / 100);
      v.bonusMoedas = (v.bonusMoedas || 0) + bonus;
      efeitoTexto = `👴 Bento vendeu parte da carga por +${fmtMoedas(bonus)} moedas na entrega.`;
    }
    if (opcao.repBonus) v.repBonus = (v.repBonus || 0) + opcao.repBonus;
    if (opcao.n === 4) efeitoTexto = '👴 Bento deu de ombros: "Sua escolha, mercador."';
  } else if (opcao.n === 4) {
    v.repBonus = (v.repBonus || 0) + 10; // apostar e vencer rende fama
  }
  v.encontroIdx++;
  // Flags valem pro encontro seguinte e expiram depois dele.
  v.flags = flagNova && v.encontroIdx < 3 ? [flagNova] : [];
  const base = {
    ok: true, sucesso, opcao, perdaBp, flagNova, efeitoTexto,
    integridadeBp: v.integridadeBp, encontro: atual,
    proximoIdx: v.encontroIdx,
  };
  if (v.encontroIdx >= 3) {
    // Liquidação no mesmo save do 3º escolher (quem chama salva 1x).
    base.liquidacao = liquidarViagem(jog, c, { rng, agora });
  }
  return base;
}

export function barraIntegridade(bp) {
  const cheios = Math.round(Math.max(0, Math.min(10000, bp)) / 1000);
  return '█'.repeat(cheios) + '░'.repeat(10 - cheios);
}
export function progressoEncontros(idx) {
  return [0, 1, 2].map((i) => (i < idx ? '●' : i === idx ? '◐' : '○')).join('');
}
export const fmtMoedas = (v) => Math.floor(Number(v) || 0).toLocaleString('pt-BR');
