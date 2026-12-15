/**
 * Pacote completo: RPG/economia, jogos sociais e utilidades.
 * Sem dependência nova e sem chave paga: APIs públicas gratuitas e
 * geração local (logo, calculadora, jogos).
 */
import fs from 'node:fs';

// ---------------------------------------------------------------------------
// RPG / economia
// ---------------------------------------------------------------------------
// Classes amaldiçoadas: só dá pra conseguir rolando (!rolarclasse). 1º rolê grátis, depois 5.000 moedas.
export const CLASSES_RPG = {
  vigia: { nome: 'Vigia Amaldiçoado', emoji: '👁️', hp: 120, mana: 60, ataque: 13, defesa: 8, critico: 10, habilidade: 'Olho Aberto', hab: { tipo: 'esquiva', valor: 10, desc: '10% de chance de desviar do golpe do chefe.' }, raridade: 'comum' },
  sobrevivente: { nome: 'Sobrevivente Marcado', emoji: '🩸', hp: 135, mana: 50, ataque: 12, defesa: 9, critico: 8, habilidade: 'Cicatriz Viva', hab: { tipo: 'regen', valor: 6, desc: 'Recupera 6 de HP por rodada na luta contra o chefe.' }, raridade: 'comum' },
  andarilho: { nome: 'Andarilho do Vazio', emoji: '🌑', hp: 110, mana: 80, ataque: 15, defesa: 7, critico: 12, habilidade: 'Passo Silencioso', hab: { tipo: 'esquiva', valor: 15, desc: '15% de chance de desviar do golpe do chefe.' }, raridade: 'incomum' },
  cacador: { nome: 'Caçador de Sombras', emoji: '🔪', hp: 115, mana: 60, ataque: 16, defesa: 7, critico: 15, habilidade: 'Lâmina Sombria', hab: { tipo: 'dano', valor: 15, desc: '+15% de dano no chefe.' }, raridade: 'incomum' },
  guardiao: { nome: 'Guardião da Chama', emoji: '🕯️', hp: 130, mana: 90, ataque: 14, defesa: 10, critico: 10, habilidade: 'Chama que não Apaga', hab: { tipo: 'reducao', valor: 15, desc: 'Sofre 15% menos dano do chefe.' }, raridade: 'raro' },
  medium: { nome: 'Médium', emoji: '👻', hp: 100, mana: 120, ataque: 18, defesa: 5, critico: 14, habilidade: 'Voz dos Mortos', hab: { tipo: 'lendaria', valor: 3, desc: '+3% de chance de anomalia lendária.' }, raridade: 'raro' },
  ceifador: { nome: 'Ceifador', emoji: '💀', hp: 140, mana: 70, ataque: 19, defesa: 9, critico: 16, habilidade: 'Colheita Final', hab: { tipo: 'execucao', limiar: 25, valor: 50, desc: 'Chefe com 25% ou menos de HP toma +50% de dano.' }, raridade: 'epico' },
  filho: { nome: 'Filho da Entidade', emoji: '🌚', hp: 125, mana: 100, ataque: 17, defesa: 8, critico: 18, habilidade: 'Sussurro da Entidade', hab: { tipo: 'lendaria', valor: 5, desc: '+5% de chance de anomalia lendária.' }, raridade: 'epico' },
  rei: { nome: 'Rei Amaldiçoado', emoji: '👑', hp: 160, mana: 80, ataque: 21, defesa: 12, critico: 15, habilidade: 'Coroa da Maldição', hab: { tipo: 'reducao', valor: 25, desc: 'Sofre 25% menos dano do chefe.' }, raridade: 'lendario' },
  accelerator: { nome: 'Accelerator', emoji: '⚫', hp: 165, mana: 140, ataque: 24, defesa: 13, critico: 20, habilidade: 'Reflexão de Vetores', hab: { tipo: 'reflexao', valor: 50, desc: 'Reflete 50% do dano recebido de volta no inimigo (chefe e ondas) e sofre 30% menos dano. Nenhum vetor te alcança.', extra: { tipo: 'reducao', valor: 30 } }, raridade: 'mitico' },
  anomalia: { nome: 'A Própria Anomalia', emoji: '🌀', hp: 150, mana: 130, ataque: 24, defesa: 10, critico: 20, habilidade: 'Eu Sou a Anomalia', hab: { tipo: 'lendaria', valor: 8, desc: '+8% de chance de anomalia lendária e +20% de dano no chefe.', extra: { tipo: 'dano', valor: 20 } }, raridade: 'mitico' },
  // ⚡ Classes de Academy City (Toaru/Index/Railgun) — só por rolagem, como as outras.
  index: { nome: 'Index — Biblioteca Proibida', emoji: '📚', hp: 105, mana: 160, ataque: 11, defesa: 6, critico: 8, habilidade: '103.000 Grimórios', hab: { tipo: 'enigma', valor: 20, desc: 'Prêmio de enigma +20% — ela já leu a resposta em algum grimório.' }, raridade: 'comum' },
  stiyl: { nome: 'Stiyl Magnus', emoji: '🔥', hp: 118, mana: 110, ataque: 16, defesa: 7, critico: 12, habilidade: 'Innocentius', hab: { tipo: 'dano', valor: 12, desc: '+12% de dano no chefe/ondas e regenera 4 HP por rodada — o rei das chamas não apaga.', extra: { tipo: 'regen', valor: 4 } }, raridade: 'incomum' },
  kuroko: { nome: 'Kuroko Shirai', emoji: '🎀', hp: 112, mana: 95, ataque: 15, defesa: 7, critico: 15, habilidade: 'Teleport', hab: { tipo: 'esquiva', valor: 18, desc: '18% de chance de teleportar pra longe do golpe do chefe/ondas. Judgment!' }, raridade: 'incomum' },
  touma: { nome: 'Touma Kamijou', emoji: '✊', hp: 138, mana: 40, ataque: 15, defesa: 9, critico: 10, habilidade: 'Imagine Breaker', hab: { tipo: 'anulacursed', valor: 100, desc: 'Anula TODO efeito cursed negativo e a maldição de chefe amaldiçoado, e sofre 10% menos dano. A mão direita quebra qualquer ilusão — menos o azar dele.', extra: { tipo: 'reducao', valor: 10 } }, raridade: 'raro' },
  misaki: { nome: 'Misaki Shokuhou', emoji: '⭐', hp: 108, mana: 145, ataque: 13, defesa: 6, critico: 10, habilidade: 'Mental Out', hab: { tipo: 'enigma', valor: 30, desc: 'Prêmio de enigma +30% e +2% de chance de anomalia lendária — ela leu a mente da anomalia.', extra: { tipo: 'lendaria', valor: 2 } }, raridade: 'raro' },
  gunha: { nome: 'Gunha Sogiita', emoji: '💥', hp: 150, mana: 70, ataque: 19, defesa: 10, critico: 15, habilidade: 'Attack Crash', hab: { tipo: 'regen', valor: 10, desc: 'Regenera 10 HP por rodada e +10% de dano no chefe/ondas. É tudo questão de GUTS!', extra: { tipo: 'dano', valor: 10 } }, raridade: 'epico' },
  mugino: { nome: 'Mugino Shizuri', emoji: '🟢', hp: 130, mana: 120, ataque: 20, defesa: 7, critico: 17, habilidade: 'Meltdowner', hab: { tipo: 'execucao', limiar: 30, valor: 45, desc: 'Chefe com 30% ou menos de HP toma +45% de dano — o feixe de elétrons derrete o que sobrou.' }, raridade: 'epico' },
  kanzaki: { nome: 'Kanzaki Kaori', emoji: '🗡️', hp: 155, mana: 90, ataque: 22, defesa: 11, critico: 17, habilidade: 'Santa de Amakusa', hab: { tipo: 'esquiva', valor: 18, desc: '18% de chance de desviar do golpe e +10% de dano no chefe/ondas — fios invisíveis, corte perfeito.', extra: { tipo: 'dano', valor: 10 } }, raridade: 'lendario' },
  mikoto: { nome: 'Mikoto Misaka — Railgun', emoji: '⚡', hp: 145, mana: 135, ataque: 22, defesa: 9, critico: 22, habilidade: 'Railgun', hab: { tipo: 'dano', valor: 20, desc: '+20% de dano no chefe/ondas e +10% de crítico — uma moeda a Mach 3 resolve.', extra: { tipo: 'critico', valor: 10 } }, raridade: 'lendario' },
  kakine: { nome: 'Kakine Teitoku — Dark Matter', emoji: '🪽', hp: 158, mana: 150, ataque: 23, defesa: 11, critico: 18, habilidade: 'Matéria Escura', hab: { tipo: 'reducao', valor: 20, desc: 'Sofre 20% menos dano e +20% de dano no chefe/ondas — matéria que não existe neste mundo, feita só pra te proteger e atacar.', extra: { tipo: 'dano', valor: 20 } }, raridade: 'mitico' },
  // 🖤 Classes de Solo Leveling — só por rolagem, como as outras.
  'jinwoo-e': { nome: 'Caçador Rank E — Sung Jinwoo', emoji: '🗡️', hp: 115, mana: 70, ataque: 13, defesa: 8, critico: 12, habilidade: 'O Sistema', hab: { tipo: 'regen', valor: 5, desc: 'Regenera 5 HP por rodada e enigmas +10% — a arma mais fraca da humanidade, subindo de nível todo dia.', extra: { tipo: 'enigma', valor: 10 } }, raridade: 'comum' },
  jinho: { nome: 'Yoo Jinho', emoji: '🛡️', hp: 135, mana: 60, ataque: 14, defesa: 11, critico: 10, habilidade: 'Escudo do Irmão', hab: { tipo: 'reducao', valor: 15, desc: 'Sofre 15% menos dano — o tanque fiel que protege o hyung com o corpo.', extra: { tipo: 'regen', valor: 3 } }, raridade: 'incomum' },
  baek: { nome: 'Baek Yoonho', emoji: '🐯', hp: 140, mana: 80, ataque: 18, defesa: 10, critico: 15, habilidade: 'Transformação Bestial', hab: { tipo: 'dano', valor: 15, desc: '+15% de dano no chefe/ondas e regenera 4 HP por rodada — a fera branca desperta.', extra: { tipo: 'regen', valor: 4 } }, raridade: 'raro' },
  choi: { nome: 'Choi Jong-In', emoji: '🔥', hp: 128, mana: 140, ataque: 21, defesa: 8, critico: 17, habilidade: 'Chamas do Caçador', hab: { tipo: 'dano', valor: 18, desc: '+18% de dano no chefe/ondas e +5% de crítico — o mago de fogo mais forte da Coreia.', extra: { tipo: 'critico', valor: 5 } }, raridade: 'epico' },
  cha: { nome: 'Cha Hae-In', emoji: '🌸', hp: 150, mana: 110, ataque: 22, defesa: 10, critico: 20, habilidade: 'Dança da Espada', hab: { tipo: 'esquiva', valor: 18, desc: '18% de chance de desviar do golpe e +12% de dano no chefe/ondas — ela sente o cheiro da mana e dança entre os ataques.', extra: { tipo: 'dano', valor: 12 } }, raridade: 'lendario' },
  necromante: { nome: 'Necromante — Monarca das Sombras', emoji: '🖤', hp: 162, mana: 165, ataque: 23, defesa: 12, critico: 19, habilidade: 'Ergam-se!', hab: { tipo: 'sombras', valor: 14, desc: 'Invoca soldados das sombras que atacam junto toda rodada no #chefe/#ondas e levantam um escudo que absorve dano; 45% de um soldado interceptar efeito negativo do chefe. Ao derrotar um chefe, extrai a sombra dele: bônus de moedas/XP e cada sombra extraída deixa os soldados mais fortes (teto). +10% de dano.', extra: { tipo: 'dano', valor: 10 } }, raridade: 'mitico' },
  // 🎄 Classes de Natal — só rolam durante o evento (até 25/12). Quem rolou, fica com ela.
  'boneco-neve': { nome: 'Boneco de Neve Amaldiçoado', emoji: '⛄', hp: 125, mana: 55, ataque: 13, defesa: 9, critico: 9, habilidade: 'Coração de Carvão', hab: { tipo: 'reducao', valor: 10, desc: 'Sofre 10% menos dano do chefe.' }, raridade: 'comum', natal: true },
  rena: { nome: 'Rena Sombria', emoji: '🦌', hp: 115, mana: 75, ataque: 16, defesa: 7, critico: 13, habilidade: 'Voo da Meia-Noite', hab: { tipo: 'esquiva', valor: 15, desc: '15% de chance de desviar do golpe do chefe.' }, raridade: 'incomum', natal: true },
  arvore: { nome: 'Espírito da Árvore', emoji: '🎄', hp: 130, mana: 95, ataque: 15, defesa: 11, critico: 11, habilidade: 'Galhos que Apertam', hab: { tipo: 'dano', valor: 20, desc: '+20% de dano no chefe.' }, raridade: 'raro', natal: true },
  presente: { nome: 'Presente Vivo', emoji: '🎁', hp: 120, mana: 110, ataque: 18, defesa: 8, critico: 17, habilidade: 'Surpresa Mortal', hab: { tipo: 'lendaria', valor: 4, desc: '+4% de chance de anomalia lendária.' }, raridade: 'epico', natal: true },
  noel: { nome: 'Papai Noel Amaldiçoado', emoji: '🎅', hp: 155, mana: 90, ataque: 22, defesa: 11, critico: 16, habilidade: 'Saco Sem Fundo', hab: { tipo: 'dano', valor: 25, desc: '+25% de dano no chefe.' }, raridade: 'lendario', natal: true },
  krampus: { nome: 'Krampus', emoji: '👹', hp: 160, mana: 100, ataque: 23, defesa: 12, critico: 19, habilidade: 'Corrente do Castigo', hab: { tipo: 'execucao', limiar: 30, valor: 60, desc: 'Chefe com 30% ou menos de HP toma +60% de dano e você sofre 15% menos dano.', extra: { tipo: 'reducao', valor: 15 } }, raridade: 'mitico', natal: true },
};
// Habilidade da classe em uso: efeitos da habilidade (principal + extra, se houver).
// Tipos: esquiva (% de desviar do golpe do chefe), regen (HP por rodada no chefe),
// dano (+% de dano no chefe), reducao (-% de dano sofrido do chefe),
// execucao (chefe com HP <= limiar% toma +valor% de dano), lendaria (+% de chance de lendária),
// reflexao (devolve valor% do dano sofrido no chefe/ondas pro inimigo),
// enigma (+valor% no prêmio de enigma), anulacursed (valor% de anular efeito cursed negativo),
// critico (+valor% de chance de crítico).
export function efeitosHabilidadeClasse(jogador) {
  const c = CLASSES_RPG[jogador?.classe];
  if (!c?.hab) return [];
  const ef = [{ tipo: c.hab.tipo, valor: c.hab.valor, limiar: c.hab.limiar }];
  if (c.hab.extra) ef.push({ tipo: c.hab.extra.tipo, valor: c.hab.extra.valor, limiar: c.hab.extra.limiar });
  return ef;
}
export function bonusHabilidadeClasse(jogador, tipo) {
  return efeitosHabilidadeClasse(jogador).filter((e) => e.tipo === tipo).reduce((s, e) => s + (e.valor || 0), 0);
}
export function textoHabilidadeClasse(jogador) {
  const c = CLASSES_RPG[jogador?.classe];
  if (!c?.hab) return null;
  return `✨ *Habilidade:* ${c.habilidade} — ${c.hab.desc}`;
}
export const CHANCES_CLASSE = [['comum', 40], ['incomum', 30], ['raro', 15], ['epico', 10], ['lendario', 4], ['mitico', 1]];
export function rolarClasseAmaldicoada(natal = false) {
  const r = Math.random() * 100;
  let acc = 0;
  let rar = 'comum';
  for (const [nome, chance] of CHANCES_CLASSE) { acc += chance; if (r < acc) { rar = nome; break; } }
  const pool = Object.entries(CLASSES_RPG).filter(([, c]) => c.raridade === rar && (natal || !c.natal));
  return pool[Math.floor(Math.random() * pool.length)][0];
}

export const PROFISSOES_RPG = {
  minerador: { nome: 'Minerador', emoji: '⛏️', bonus: 1.2 },
  pescador: { nome: 'Pescador', emoji: '🎣', bonus: 1.1 },
  cacador: { nome: 'Caçador', emoji: '🏹', bonus: 1.15 },
  ferreiro: { nome: 'Ferreiro', emoji: '🔨', bonus: 1.25 },
  alquimista: { nome: 'Alquimista', emoji: '🧪', bonus: 1.3 },
};

export const LOJA_RPG = {
  pocao: { nome: 'Poção de XP', emoji: '🧪', preco: 750, raridade: 'comum', descricao: '+100 XP ao usar', tipo: 'consumivel' },
  pecaovida: { nome: 'Poção de Vida', emoji: '❤️', preco: 600, raridade: 'comum', descricao: 'restaura 60 de HP', tipo: 'consumivel', cura: 60 },
  pecaomana: { nome: 'Poção de Mana', emoji: '🔵', preco: 500, raridade: 'comum', descricao: 'restaura 50 de mana', tipo: 'consumivel', mana: 50 },
  espadamadeira: { nome: 'Espada de Madeira', emoji: '🗡️', preco: 1500, raridade: 'comum', descricao: '+5 de ataque', tipo: 'arma', ataque: 5 },
  espadaferro: { nome: 'Espada de Ferro', emoji: '⚔️', preco: 4500, raridade: 'incomum', descricao: '+12 de ataque', tipo: 'arma', ataque: 12 },
  cajado: { nome: 'Cajado Fantasma', emoji: '🪄', preco: 5000, raridade: 'incomum', descricao: '+14 de ataque e +30 de mana', tipo: 'arma', ataque: 14, mana: 30 },
  arco: { nome: 'Arco da Lua', emoji: '🏹', preco: 4800, raridade: 'incomum', descricao: '+11 de ataque e +10% crítico', tipo: 'arma', ataque: 11, critico: 10 },
  armaduracouro: { nome: 'Armadura de Couro', emoji: '🛡️', preco: 4000, raridade: 'comum', descricao: '+8 de defesa e +30 de HP', tipo: 'armadura', defesa: 8, hp: 30 },
  armaduraferro: { nome: 'Armadura de Ferro', emoji: '🛡️', preco: 40000, raridade: 'raro', descricao: '+18 de defesa e +85 de HP (nível 5)', tipo: 'armadura', defesa: 18, hp: 85, nivelMin: 5 },
  amuleto: { nome: 'Amuleto da Sorte', emoji: '🍀', preco: 2000, raridade: 'incomum', descricao: '+8% crítico e sorte nos slots', tipo: 'acessorio', critico: 8 },
  lanterna: { nome: 'Lanterna Fantasma', emoji: '🏮', preco: 4000, raridade: 'raro', descricao: '+6 ataque, +4 defesa e +25 mana', tipo: 'acessorio', ataque: 6, defesa: 4, mana: 25 },
  coroa: { nome: 'Coroa do Grupo', emoji: '👑', preco: 12000, raridade: 'raro', descricao: '+10 ataque, +10 defesa e +60 HP', tipo: 'acessorio', ataque: 10, defesa: 10, hp: 60 },
  espadarunica: { nome: 'Espada Rúnica', emoji: '🗡️', preco: 15000, raridade: 'epico', descricao: '+22 de ataque (nível 5)', tipo: 'arma', ataque: 22, nivelMin: 5 },
  cajadocosmico: { nome: 'Cajado Cósmico', emoji: '🌌', preco: 20000, raridade: 'lendario', descricao: '+26 de ataque e +50 de mana (nível 8)', tipo: 'arma', ataque: 26, mana: 50, nivelMin: 8 },
  arcolendario: { nome: 'Arco Lendário', emoji: '🏹', preco: 20000, raridade: 'lendario', descricao: '+24 de ataque e +20% crítico (nível 8)', tipo: 'arma', ataque: 24, critico: 20, nivelMin: 8 },
  armaduradragao: { nome: 'Armadura de Dragão', emoji: '🐉', preco: 100000, raridade: 'epico', descricao: '+24 de defesa e +120 de HP (nível 8)', tipo: 'armadura', defesa: 24, hp: 120, nivelMin: 8 },
  amuletoestrela: { nome: 'Amuleto da Estrela', emoji: '⭐', preco: 14000, raridade: 'epico', descricao: '+15% crítico e +40 de mana (nível 7)', tipo: 'acessorio', critico: 15, mana: 40, nivelMin: 7 },
  pecaomaior: { nome: 'Poção Maior de Vida', emoji: '❤️', preco: 1500, raridade: 'incomum', descricao: 'restaura 200 de HP', tipo: 'consumivel', cura: 200 },
  espadadourada: { nome: 'Espada Dourada da Sants', emoji: '🌟', precoGold: 40000, raridade: 'lendario', descricao: '+28 de ataque e +10% crítico', tipo: 'arma', ataque: 28, critico: 10 },
  armaduradourada: { nome: 'Armadura Dourada', emoji: '✨', precoGold: 75000, raridade: 'lendario', descricao: '+33 de defesa e +170 de HP (nível 10)', tipo: 'armadura', defesa: 33, hp: 170, nivelMin: 10 },
  amuletodourado: { nome: 'Amuleto Dourado', emoji: '🏅', precoGold: 30000, raridade: 'epico', descricao: '+12 ataque, +8 defesa, +15% crítico', tipo: 'acessorio', ataque: 12, defesa: 8, critico: 15 },
  pecaodourada: { nome: 'Poção Dourada', emoji: '🍯', precoGold: 7500, raridade: 'raro', descricao: 'restaura todo HP e mana', tipo: 'consumivel', curaTotal: true },
  caixagold: { nome: 'Caixa Misteriosa Gold', emoji: '🎁', precoGold: 12000, raridade: 'raro', descricao: 'prêmio aleatório de moedas, XP ou Gold', tipo: 'consumivel', caixaGold: true },
  coroadourada: { nome: 'Coroa Dourada Fantasma', emoji: '👑', precoGold: 90000, raridade: 'mitico', descricao: '+20 ataque, +18 defesa, +150 HP e +80 mana', tipo: 'acessorio', ataque: 20, defesa: 18, hp: 150, mana: 80 },
  escudogold: { nome: 'Escudo Gold', emoji: '🛡️', precoGold: 7500, raridade: 'incomum', descricao: 'protege seu Gold de roubo por 24h', tipo: 'consumivel', escudoGold: true },
  bombaatomica: { nome: 'Bomba Atômica', emoji: '☢️', precoGold: 250000, raridade: 'mitico', descricao: 'rouba Gold de vários jogadores; use com !usarbomba', tipo: 'consumivel', bombaAtomica: true },
  picareta: { nome: 'Picareta', emoji: '⛏️', precoGold: 40000, raridade: 'raro', descricao: '+50% de moedas ao minerar', tipo: 'ferramenta' },
  varapesca: { nome: 'Vara de Pesca', emoji: '🎣', precoGold: 40000, raridade: 'raro', descricao: '+50% de moedas ao pescar e pescar Gold', tipo: 'ferramenta' },
  fichavinganca: { nome: 'Ficha Vingança', emoji: '⚔️', precoGold: 30000, raridade: 'raro', descricao: 'vingança garantida no !vingancagold', tipo: 'consumivel' },
  cachaca: { nome: 'Cachaça', emoji: '🍺', precoGold: 25000, raridade: 'comum', descricao: 'use com !enviarcachaca @pessoa sem pagar de novo', tipo: 'consumivel' },
  passeassalto: { nome: 'Passe Assalto', emoji: '🏦', precoGold: 60000, raridade: 'epico', descricao: 'roubar Gold sem esperar o cooldown (máx. 2)', tipo: 'consumivel' },
  bunker: { nome: 'Bunker Gold', emoji: '🧱', precoGold: 20000, raridade: 'incomum', descricao: 'protege da Bomba Atômica por 7 dias; use com !bunker', tipo: 'consumivel', bunker: true },
  armdiamante: { nome: 'Armadura de Diamante', emoji: '💎', preco: 18000, raridade: 'incomum', descricao: '+13 de defesa e +60 de HP (Minecraft)', tipo: 'armadura', defesa: 13, hp: 60 },
  armn7: { nome: 'Armadura N7', emoji: '🚀', preco: 45000, raridade: 'raro', descricao: '+19 de defesa e +90 de HP (Mass Effect, nível 5)', tipo: 'armadura', defesa: 19, hp: 90, nivelMin: 5 },
  armchief: { nome: 'Armadura do Master Chief', emoji: '🪖', preco: 50000, raridade: 'raro', descricao: '+20 de defesa e +95 de HP (Halo, nível 5)', tipo: 'armadura', defesa: 20, hp: 95, nivelMin: 5 },
  armgeralt: { nome: 'Armadura do Geralt', emoji: '🐺', preco: 42000, raridade: 'raro', descricao: '+18 de defesa e +85 de HP (The Witcher, nível 5)', tipo: 'armadura', defesa: 18, hp: 85, nivelMin: 5 },
  armlink: { nome: 'Armadura do Link', emoji: '🗡️', preco: 48000, raridade: 'raro', descricao: '+19 de defesa e +90 de HP (Zelda, nível 5)', tipo: 'armadura', defesa: 19, hp: 90, nivelMin: 5 },
  armvault: { nome: 'Armadura Vault-Tec', emoji: '☢️', preco: 20000, raridade: 'incomum', descricao: '+14 de defesa e +65 de HP (Fallout)', tipo: 'armadura', defesa: 14, hp: 65 },
  armezio: { nome: 'Armadura do Ezio', emoji: '🦅', preco: 15000, raridade: 'incomum', descricao: '+13 de defesa e +55 de HP (Assassin’s Creed)', tipo: 'armadura', defesa: 13, hp: 55 },
  armnetherite: { nome: 'Armadura de Netherite', emoji: '🔥', preco: 90000, raridade: 'epico', descricao: '+23 de defesa e +115 de HP (Minecraft, nível 8)', tipo: 'armadura', defesa: 23, hp: 115, nivelMin: 8 },
  armkratos: { nome: 'Armadura do Kratos', emoji: '🪓', preco: 120000, raridade: 'epico', descricao: '+26 de defesa e +135 de HP (God of War, nível 8)', tipo: 'armadura', defesa: 26, hp: 135, nivelMin: 8 },
  armdoom: { nome: 'Armadura do Doom Slayer', emoji: '😈', preco: 110000, raridade: 'epico', descricao: '+25 de defesa e +130 de HP (Doom, nível 8)', tipo: 'armadura', defesa: 25, hp: 130, nivelMin: 8 },
  armpegaso: { nome: 'Armadura de Pégaso', emoji: '🐴', preco: 100000, raridade: 'epico', descricao: '+24 de defesa e +120 de HP (Cavaleiros do Zodíaco, nível 8)', tipo: 'armadura', defesa: 24, hp: 120, nivelMin: 8 },
  armsagitario: { nome: 'Armadura de Ouro de Sagitário', emoji: '🏹', preco: 400000, raridade: 'lendario', descricao: '+36 de defesa e +180 de HP (Cavaleiros do Zodíaco, nível 10)', tipo: 'armadura', defesa: 36, hp: 180, nivelMin: 10 },
  armguts: { nome: 'Armadura Berserk do Guts', emoji: '⚔️', preco: 375000, raridade: 'lendario', descricao: '+35 de defesa e +175 de HP (Berserk, nível 10)', tipo: 'armadura', defesa: 35, hp: 175, nivelMin: 10 },
  armerza: { nome: 'Armadura da Erza', emoji: '⚔️', preco: 95000, raridade: 'epico', descricao: '+23 de defesa e +115 de HP (Fairy Tail, nível 8)', tipo: 'armadura', defesa: 23, hp: 115, nivelMin: 8 },
  armalphonse: { nome: 'Armadura do Alphonse', emoji: '🤖', preco: 45000, raridade: 'raro', descricao: '+19 de defesa e +90 de HP (Fullmetal Alchemist, nível 5)', tipo: 'armadura', defesa: 19, hp: 90, nivelMin: 5 },
  armkirito: { nome: 'Armadura do Kirito', emoji: '🖤', preco: 42000, raridade: 'raro', descricao: '+18 de defesa e +85 de HP (Sword Art Online, nível 5)', tipo: 'armadura', defesa: 18, hp: 85, nivelMin: 5 },
  armsusanoo: { nome: 'Armadura Susanoo', emoji: '👁️', preco: 425000, raridade: 'lendario', descricao: '+36 de defesa e +180 de HP (Naruto, nível 10)', tipo: 'armadura', defesa: 36, hp: 180, nivelMin: 10 },
  armreidem: { nome: 'Armadura do Rei Demônio', emoji: '👹', preco: 450000, raridade: 'lendario', descricao: 'AMALDIÇOADA: +38 de defesa e +200 de HP, mas -8 de ataque (nível 10)', tipo: 'armadura', defesa: 38, hp: 200, ataque: -8, nivelMin: 10 },
  armvazio: { nome: 'Armadura Amaldiçoada do Vazio', emoji: '🕳️', preco: 110000, raridade: 'epico', descricao: 'AMALDIÇOADA: +25 de defesa e +130 de HP, mas -5 de ataque (nível 8)', tipo: 'armadura', defesa: 25, hp: 130, ataque: -5, nivelMin: 8 },
  armsangue: { nome: 'Armadura de Sangue', emoji: '🩸', preco: 95000, raridade: 'epico', descricao: 'AMALDIÇOADA: +23 de defesa e +120 de HP, mas -4 de ataque (nível 8)', tipo: 'armadura', defesa: 23, hp: 120, ataque: -4, nivelMin: 8 },
  armmaldicao: { nome: 'Armadura da Maldição Eterna', emoji: '🌑', precoGold: 150000, raridade: 'mitico', descricao: 'AMALDIÇOADA: +40 de defesa e +220 de HP, mas -10 de ataque (nível 15)', tipo: 'armadura', defesa: 40, hp: 220, ataque: -10, nivelMin: 15 },
  // 🌟 Lendários dourados — só Gold, com efeitos reais na #anomalia e no #chefe.
  'lamina-dourada': { nome: 'Lâmina Dourada da Sants', emoji: '🗡️', precoGold: 125000, raridade: 'lendario', descricao: '+40 de ataque e +15% crítico — a lâmina que corta a própria anomalia (nível 10)', tipo: 'arma', ataque: 40, critico: 15, nivelMin: 10 },
  'cajado-portal': { nome: 'Cajado do Portal Dourado', emoji: '🔱', precoGold: 150000, raridade: 'lendario', descricao: '+38 de ataque e +120 de mana — canaliza o portal dourado (nível 12)', tipo: 'arma', ataque: 38, mana: 120, nivelMin: 12 },
  'arco-dourado': { nome: 'Arco Dourado da Caçada', emoji: '🏹', precoGold: 100000, raridade: 'lendario', descricao: '+35 de ataque e +25% crítico — nenhuma anomalia escapa da mira (nível 10)', tipo: 'arma', ataque: 35, critico: 25, nivelMin: 10 },
  'arm-sol': { nome: 'Armadura do Sol Dourado', emoji: '☀️', precoGold: 175000, raridade: 'lendario', descricao: '+45 de defesa e +250 de HP — o sol te protege até no escuro (nível 12)', tipo: 'armadura', defesa: 45, hp: 250, nivelMin: 12 },
  'arm-lua': { nome: 'Armadura da Lua Dourada', emoji: '🌙', precoGold: 140000, raridade: 'lendario', descricao: '+42 de defesa, +230 de HP e +60 de mana — a lua guarda quem usa (nível 12)', tipo: 'armadura', defesa: 42, hp: 230, mana: 60, nivelMin: 12 },
  'manto-guardiao': { nome: 'Manto Dourado do Guardião', emoji: '👑', precoGold: 200000, raridade: 'lendario', descricao: '+48 de defesa e +280 de HP — o manto de quem guarda a lanterna (nível 15)', tipo: 'armadura', defesa: 48, hp: 280, nivelMin: 15 },
  'anel-portal': { nome: 'Anel do Portal Dourado', emoji: '💍', precoGold: 225000, raridade: 'lendario', descricao: '+10 ataque, +10 defesa, +20% crítico e +4% de chance de anomalia lendária (nível 12)', tipo: 'acessorio', ataque: 10, defesa: 10, critico: 20, nivelMin: 12 },
  'amuleto-ouro-puro': { nome: 'Amuleto de Ouro Puro', emoji: '🧿', precoGold: 250000, raridade: 'lendario', descricao: '+12 defesa, +100 HP, +10% crítico e ANULA todo efeito cursed negativo, pra sempre (nível 12)', tipo: 'acessorio', defesa: 12, hp: 100, critico: 10, nivelMin: 12 },
  'coroa-sol': { nome: 'Coroa do Sol Dourado', emoji: '👑', precoGold: 300000, raridade: 'lendario', descricao: '+15 ataque, +15 defesa, +150 HP, +100 mana, +15% crítico — lendária dá +750 Gold e a entidade nunca rouba suas moedas (nível 15)', tipo: 'acessorio', ataque: 15, defesa: 15, hp: 150, mana: 100, critico: 15, nivelMin: 15 },
  // Espadas CURSED: amaldiçoadas, mas algumas dão efeito BOM de verdade.
  'espada-sangue-cursed': { nome: 'Espada Cursed de Sangue', emoji: '🩸', preco: 150000, raridade: 'epico', descricao: 'CURSED BOA: +30 de ataque e rouba vida do chefe (+8 HP por rodada na luta). Ela bebe, você vive (nível 8)', tipo: 'arma', ataque: 30, nivelMin: 8, cursedBoa: 'rouba-vida' },
  'espada-vazio-cursed': { nome: 'Espada Cursed do Vazio', emoji: '🕳️', preco: 130000, raridade: 'epico', descricao: 'CURSED BOA: +28 de ataque e +10% de final bom no labirinto. O vazio te deixa passar (nível 8)', tipo: 'arma', ataque: 28, nivelMin: 8, cursedBoa: 'final-bom' },
  'espada-correntes-cursed': { nome: 'Espada Cursed das Correntes', emoji: '⛓️', preco: 180000, raridade: 'lendario', descricao: 'CURSED BOA do Haru: +32 de ataque e a entidade perseguidora NUNCA rouba suas moedas (nível 10)', tipo: 'arma', ataque: 32, nivelMin: 10, cursedBoa: 'anti-entidade' },
  'espada-lanterna-cursed': { nome: 'Espada Cursed da Lanterna', emoji: '🏮', preco: 180000, raridade: 'lendario', descricao: 'CURSED BOA da Sants: +26 de ataque, +15% crítico e +2% de chance de anomalia lendária (nível 10)', tipo: 'arma', ataque: 26, critico: 15, nivelMin: 10, cursedBoa: 'lendaria' },
  // Espadas de outros jogos.
  'mastersword': { nome: 'Master Sword', emoji: '🗡️', preco: 200000, raridade: 'lendario', descricao: '+34 de ataque e +10% crítico (Zelda) — a espada que sela o mal (nível 10)', tipo: 'arma', ataque: 34, critico: 10, nivelMin: 10 , dropOnly: true },
  'bustersword': { nome: 'Buster Sword', emoji: '⚔️', preco: 180000, raridade: 'epico', descricao: '+33 de ataque (Final Fantasy VII) — a espada gigante do Cloud (nível 9)', tipo: 'arma', ataque: 33, nivelMin: 9 , dropOnly: true },
  'masamune': { nome: 'Masamune', emoji: '🌑', preco: 220000, raridade: 'lendario', descricao: '+36 de ataque e +15% crítico (Final Fantasy VII) — a lâmina do Sephiroth (nível 11)', tipo: 'arma', ataque: 36, critico: 15, nivelMin: 11 , dropOnly: true },
  'keyblade': { nome: 'Keyblade', emoji: '🗝️', preco: 160000, raridade: 'epico', descricao: '+30 de ataque e +40 de mana (Kingdom Hearts) — abre qualquer fechadura, até a da anomalia (nível 8)', tipo: 'arma', ataque: 30, mana: 40, nivelMin: 8 , dropOnly: true },
  'frostmourne': { nome: 'Frostmourne', emoji: '❄️', preco: 250000, raridade: 'lendario', descricao: 'CURSED BOA: +35 de ataque e rouba vida do chefe (+8 HP por rodada) (World of Warcraft) (nível 11)', tipo: 'arma', ataque: 35, nivelMin: 11, cursedBoa: 'rouba-vida' , dropOnly: true },
  'excalibur': { nome: 'Excalibur', emoji: '👑', preco: 230000, raridade: 'lendario', descricao: '+34 de ataque, +10 defesa e +12% crítico — a espada do Rei Arthur (nível 11)', tipo: 'arma', ataque: 34, defesa: 10, critico: 12, nivelMin: 11 , dropOnly: true },
  'dragonslayer': { nome: 'Dragon Slayer', emoji: '🐉', preco: 240000, raridade: 'lendario', descricao: '+38 de ataque (Berserk) — grande demais pra ser chamada de espada (nível 11)', tipo: 'arma', ataque: 38, nivelMin: 11 , dropOnly: true },
  'elucidator': { nome: 'Elucidator', emoji: '🖤', preco: 150000, raridade: 'epico', descricao: '+31 de ataque e +12% crítico (Sword Art Online) — a espada negra do Kirito (nível 8)', tipo: 'arma', ataque: 31, critico: 12, nivelMin: 8 , dropOnly: true },
  'zangetsu': { nome: 'Zangetsu', emoji: '🌙', preco: 190000, raridade: 'epico', descricao: '+33 de ataque e +50 de mana (Bleach) — Bankai! (nível 9)', tipo: 'arma', ataque: 33, mana: 50, nivelMin: 9 , dropOnly: true },
  'samehada': { nome: 'Samehada', emoji: '🦈', preco: 170000, raridade: 'epico', descricao: 'CURSED BOA: +29 de ataque e rouba vida do chefe (+8 HP por rodada) (Naruto) — ela come chakra e carne (nível 9)', tipo: 'arma', ataque: 29, nivelMin: 9, cursedBoa: 'rouba-vida' , dropOnly: true },
  'tessaiga': { nome: 'Tessaiga', emoji: '🐺', preco: 175000, raridade: 'epico', descricao: '+32 de ataque (Inuyasha) — mata cem demônios num golpe (nível 9)', tipo: 'arma', ataque: 32, nivelMin: 9 , dropOnly: true },
  'yamato': { nome: 'Yamato', emoji: '🌀', preco: 210000, raridade: 'lendario', descricao: 'CURSED BOA: +34 de ataque e +10% de final bom no labirinto (Devil May Cry) — corta até o espaço (nível 10)', tipo: 'arma', ataque: 34, nivelMin: 10, cursedBoa: 'final-bom' , dropOnly: true },
  'laminascaos': { nome: 'Lâminas do Caos', emoji: '🔥', preco: 200000, raridade: 'lendario', descricao: '+35 de ataque e +10% crítico (God of War) — presas nos braços do Kratos (nível 10)', tipo: 'arma', ataque: 35, critico: 10, nivelMin: 10 , dropOnly: true },
  'sabredeluz': { nome: 'Sabre de Luz', emoji: '✨', preco: 185000, raridade: 'epico', descricao: '+32 de ataque e +18% crítico (Star Wars) — que a Força esteja com você (nível 9)', tipo: 'arma', ataque: 32, critico: 18, nivelMin: 9 , dropOnly: true },
  'muramasa': { nome: 'Muramasa', emoji: '🩸', preco: 165000, raridade: 'epico', descricao: 'CURSED BOA: +30 de ataque e rouba vida do chefe (+8 HP por rodada) — a katana que só volta pra bainha depois de beber sangue (nível 8)', tipo: 'arma', ataque: 30, nivelMin: 8, cursedBoa: 'rouba-vida' , dropOnly: true },
  // Espadas de anime (so drop).
  'nichirin': { nome: 'Katana Nichirin', emoji: '☀️', preco: 170000, raridade: 'epico', descricao: '+31 de ataque e +12% crítico (Demon Slayer) — muda de cor com quem usa (nível 8)', tipo: 'arma', ataque: 31, critico: 12, nivelMin: 8, dropOnly: true },
  'enma': { nome: 'Enma', emoji: '🟣', preco: 230000, raridade: 'lendario', descricao: 'CURSED BOA: +36 de ataque e rouba vida do chefe (+8 HP por rodada) (One Piece) — a espada que drena o haki do dono (nível 11)', tipo: 'arma', ataque: 36, nivelMin: 11, cursedBoa: 'rouba-vida', dropOnly: true },
  'wado': { nome: 'Wado Ichimonji', emoji: '🤍', preco: 190000, raridade: 'epico', descricao: '+32 de ataque (One Piece) — a espada da promessa do Zoro (nível 9)', tipo: 'arma', ataque: 32, nivelMin: 9, dropOnly: true },
  'yoru': { nome: 'Yoru', emoji: '🖤', preco: 260000, raridade: 'lendario', descricao: '+39 de ataque e +15% crítico (One Piece) — a lâmina negra do Mihawk, a mais forte do mundo (nível 12)', tipo: 'arma', ataque: 39, critico: 15, nivelMin: 12, dropOnly: true },
  'sakabato': { nome: 'Sakabatou', emoji: '🕊️', preco: 140000, raridade: 'raro', descricao: '+28 de ataque e +10 defesa (Kenshin) — lâmina invertida, feita pra não matar (nível 7)', tipo: 'arma', ataque: 28, defesa: 10, nivelMin: 7, dropOnly: true },
  'darkrepulser': { nome: 'Dark Repulser', emoji: '💚', preco: 155000, raridade: 'epico', descricao: '+30 de ataque e +10% crítico (Sword Art Online) — o par da Elucidator (nível 8)', tipo: 'arma', ataque: 30, critico: 10, nivelMin: 8, dropOnly: true },
  'murasame': { nome: 'Murasame', emoji: '☠️', preco: 210000, raridade: 'lendario', descricao: 'CURSED BOA: +34 de ataque e rouba vida do chefe (+8 HP por rodada) (Akame ga Kill) — um corte e o veneno faz o resto (nível 10)', tipo: 'arma', ataque: 34, nivelMin: 10, cursedBoa: 'rouba-vida', dropOnly: true },
  'kubikiribocho': { nome: 'Kubikiribouchou', emoji: '🩸', preco: 165000, raridade: 'epico', descricao: 'CURSED BOA: +30 de ataque e rouba vida do chefe (+8 HP por rodada) (Naruto) — se regenera com o ferro do sangue (nível 8)', tipo: 'arma', ataque: 30, nivelMin: 8, cursedBoa: 'rouba-vida', dropOnly: true },
  'senbonzakura': { nome: 'Senbonzakura', emoji: '🌸', preco: 195000, raridade: 'epico', descricao: '+32 de ataque e +16% crítico (Bleach) — mil pétalas de cerejeira cortantes (nível 9)', tipo: 'arma', ataque: 32, critico: 16, nivelMin: 9, dropOnly: true },
  'ryujinjakka': { nome: 'Ryuujin Jakka', emoji: '🔥', preco: 240000, raridade: 'lendario', descricao: '+37 de ataque e +14% crítico (Bleach) — a zanpakutou de fogo mais antiga (nível 11)', tipo: 'arma', ataque: 37, critico: 14, nivelMin: 11, dropOnly: true },
  // Armas de Academy City (Toaru) — só drop.
  'moeda-railgun': { nome: 'Moeda da Railgun', emoji: '🪙', preco: 175000, raridade: 'epico', descricao: '+31 de ataque e +18% crítico (Toaru) — uma moeda de fliperama disparada a Mach 3 pela Mikoto (nível 9)', tipo: 'arma', ataque: 31, critico: 18, nivelMin: 9, dropOnly: true },
  'chamas-innocentius': { nome: 'Chamas do Innocentius', emoji: '🔥', preco: 145000, raridade: 'raro', descricao: '+28 de ataque e +40 de mana (Toaru) — o rei das chamas do Stiyl, que nunca apaga (nível 7)', tipo: 'arma', ataque: 28, mana: 40, nivelMin: 7, dropOnly: true },
  'asas-dark-matter': { nome: 'Asas de Matéria Escura', emoji: '🪽', preco: 215000, raridade: 'lendario', descricao: '+34 de ataque, +8 defesa e +10% crítico (Toaru) — as seis asas do Kakine, feitas de matéria que não existe (nível 10)', tipo: 'arma', ataque: 34, defesa: 8, critico: 10, nivelMin: 10, dropOnly: true },
  'shichiten-shichitou': { nome: 'Shichiten Shichitou', emoji: '🗡️', preco: 225000, raridade: 'lendario', descricao: '+35 de ataque e +12% crítico (Toaru) — a katana de dois metros da Santa Kanzaki (nível 11)', tipo: 'arma', ataque: 35, critico: 12, nivelMin: 11, dropOnly: true },
  'gungnir-othinus': { nome: 'Gungnir de Othinus', emoji: '🔱', preco: 280000, raridade: 'mitico', descricao: 'CURSED BOA: +40 de ataque, +15% crítico e rouba vida do chefe (+8 HP por rodada) (Toaru) — a lança do deus mágico que pode destruir e recriar o mundo (nível 12)', tipo: 'arma', ataque: 40, critico: 15, nivelMin: 12, cursedBoa: 'rouba-vida', dropOnly: true },
  // Armas de Solo Leveling — só drop.
  'adaga-kasaka': { nome: 'Adaga de Kasaka', emoji: '🐍', preco: 145000, raridade: 'raro', descricao: 'CURSED BOA: +28 de ataque, +14% crítico e rouba vida do chefe (+8 HP por rodada) (Solo Leveling) — feita da presa da serpente Kasaka, o veneno paralisa (nível 7)', tipo: 'arma', ataque: 28, critico: 14, nivelMin: 7, cursedBoa: 'rouba-vida', dropOnly: true },
  'espada-igris': { nome: 'Espada Longa do Igris', emoji: '⚔️', preco: 165000, raridade: 'epico', descricao: '+31 de ataque e +6 defesa (Solo Leveling) — a lâmina do cavaleiro vermelho que guarda o trono (nível 8)', tipo: 'arma', ataque: 31, defesa: 6, nivelMin: 8, dropOnly: true },
  'adaga-cavaleiro': { nome: 'Adaga Matadora de Cavaleiros', emoji: '🗡️', preco: 175000, raridade: 'epico', descricao: '+32 de ataque e +16% crítico (Solo Leveling) — Knight Killer: ignora armadura e acha a fresta (nível 9)', tipo: 'arma', ataque: 32, critico: 16, nivelMin: 9, dropOnly: true },
  'adaga-rei-demonio': { nome: 'Adaga do Rei Demônio', emoji: '⚡', preco: 245000, raridade: 'lendario', descricao: 'CURSED BOA: +37 de ataque, +15% crítico e rouba vida do chefe (+8 HP por rodada) (Solo Leveling) — a adaga de Baran, carregada de raios (nível 11)', tipo: 'arma', ataque: 37, critico: 15, nivelMin: 11, cursedBoa: 'rouba-vida', dropOnly: true },
  'kamish-wrath': { nome: "Kamish's Wrath", emoji: '🐉', preco: 300000, raridade: 'mitico', descricao: 'CURSED BOA: +41 de ataque, +18% crítico e rouba vida do chefe (+8 HP por rodada) (Solo Leveling) — adagas feitas da presa do dragão Kamish, a arma mais forte dos caçadores (nível 13)', tipo: 'arma', ataque: 41, critico: 18, nivelMin: 13, cursedBoa: 'rouba-vida', dropOnly: true },
  'olho-ouro': { nome: 'Olho Dourado da Sorte', emoji: '👁️', precoGold: 75000, raridade: 'lendario', descricao: '+30% crítico e +2% de chance de anomalia lendária — o olho que só vê ouro (nível 10)', tipo: 'acessorio', critico: 30, nivelMin: 10 },
};

export const MONSTROS_RPG = [
  { nome: 'Fantasma Perdido', emoji: '👻', hp: 55, ataque: 9, defesa: 2, moedas: 70, xp: 35 },
  { nome: 'Lanterna Assombrada', emoji: '🏮', hp: 70, ataque: 11, defesa: 3, moedas: 90, xp: 45 },
  { nome: 'Morcego da Noite', emoji: '🦇', hp: 48, ataque: 13, defesa: 1, moedas: 80, xp: 40 },
  { nome: 'Golem de Pedra', emoji: '🗿', hp: 120, ataque: 12, defesa: 8, moedas: 140, xp: 65 },
  { nome: 'Bruxa da Floresta', emoji: '🧙‍♀️', hp: 85, ataque: 17, defesa: 4, moedas: 160, xp: 75 },
  { nome: 'Dragão Bebê', emoji: '🐉', hp: 150, ataque: 20, defesa: 7, moedas: 260, xp: 110 },
  { nome: 'Slime Roxo', emoji: '🟣', hp: 45, ataque: 8, defesa: 1, moedas: 60, xp: 30 },
  { nome: 'Esqueleto Guerreiro', emoji: '💀', hp: 75, ataque: 14, defesa: 3, moedas: 110, xp: 55 },
  { nome: 'Lobo da Lua', emoji: '🐺', hp: 80, ataque: 16, defesa: 3, moedas: 130, xp: 60 },
  { nome: 'Aranha Gigante', emoji: '🕷️', hp: 65, ataque: 15, defesa: 2, moedas: 120, xp: 58 },
  { nome: 'Múmia Antiga', emoji: '🧟', hp: 100, ataque: 13, defesa: 5, moedas: 150, xp: 70 },
  { nome: 'Vampiro Elegante', emoji: '🧛', hp: 95, ataque: 18, defesa: 4, moedas: 190, xp: 85 },
  { nome: 'Ogro da Montanha', emoji: '👹', hp: 160, ataque: 19, defesa: 6, moedas: 230, xp: 100 },
  { nome: 'Sereia Sombria', emoji: '🧜‍♀️', hp: 85, ataque: 17, defesa: 4, moedas: 175, xp: 82 },
  { nome: 'Fada Travessa', emoji: '🧚', hp: 50, ataque: 14, defesa: 2, moedas: 140, xp: 65 },
  { nome: 'Cavaleiro Sem Cabeça', emoji: '🎃', hp: 130, ataque: 21, defesa: 6, moedas: 280, xp: 120 },
  { nome: 'Serpente do Lago', emoji: '🐍', hp: 110, ataque: 18, defesa: 5, moedas: 210, xp: 95 },
  { nome: 'Demônio Menor', emoji: '😈', hp: 105, ataque: 20, defesa: 5, moedas: 240, xp: 105 },
  { nome: 'Guardião de Cristal', emoji: '💎', hp: 140, ataque: 16, defesa: 10, moedas: 270, xp: 115 },
  { nome: 'Rainha das Sombras', emoji: '👸', hp: 180, ataque: 24, defesa: 8, moedas: 380, xp: 160 },
];

export const MISSOES_RPG = [
  { id: 'cacar3', nome: 'Caçar 3 monstros', tipo: 'monstros', meta: 3, moedas: 900, xp: 100 },
  { id: 'vencer2', nome: 'Vencer 2 batalhas', tipo: 'vitorias', meta: 2, moedas: 1000, xp: 110 },
  { id: 'trabalhar2', nome: 'Trabalhar 2 vezes', tipo: 'trabalhos', meta: 2, moedas: 800, xp: 80 },
  { id: 'ganhar500', nome: 'Ganhar 500 moedas', tipo: 'moedasGanhas', meta: 500, moedas: 900, xp: 90 },
];

export function novoJogadorRpg() {
  return {
    moedas: 100, banco: 0, xp: 0, inventario: {},
    ultimoDaily: 0, ultimoTrabalho: 0, ultimoRoubo: 0,
    casadoCom: null, pedidoCasamentoDe: null,
    relacionamento: null, pedidoNamoroDe: null, antiRouboAte: 0,
    classe: null, profissao: null, hpAtual: null, manaAtual: null,
    equipamentos: { arma: null, armadura: null, acessorio: null },
    vitorias: 0, derrotas: 0, monstrosDerrotados: 0,
    ultimoCacar: 0, ultimoRegen: 0, dailyStreak: 0,
    missaoAtual: null, missoesConcluidas: 0,
    gold: 0, ultimoDailyGold: 0, goldStreak: 0, totalGoldGanho: 0, pontosSemana: 0, titulosSemana: 0,
    escudoGoldAte: 0, bunkerAte: 0, ultimaBomba: 0, ultimoRouboGold: 0, ultimoPescar: 0, ultimoMinerar: 0, peixesPegos: 0,
  };
}

export function carregarRpg(caminho) {
  try {
    const dados = JSON.parse(fs.readFileSync(caminho, 'utf8'));
    return dados && typeof dados === 'object' ? dados : {};
  } catch {
    return {};
  }
}

export function salvarRpg(caminho, dados) {
  try {
    const temporario = `${caminho}.tmp`;
    fs.writeFileSync(temporario, JSON.stringify(dados, null, 2));
    fs.renameSync(temporario, caminho);
    return true;
  } catch {
    return false;
  }
}

export function jogadorRpg(dados, jid) {
  if (!dados[jid] || typeof dados[jid] !== 'object') dados[jid] = novoJogadorRpg();
  const j = dados[jid];
  for (const [chave, valor] of Object.entries(novoJogadorRpg())) {
    if (j[chave] === undefined) j[chave] = valor;
  }
  if (!j.inventario || typeof j.inventario !== 'object') j.inventario = {};
  if (!j.equipamentos || typeof j.equipamentos !== 'object') j.equipamentos = { arma: null, armadura: null, acessorio: null };
  for (const campo of ['gold', 'goldBanco', 'moedas', 'banco', 'totalGoldGanho']) {
    if (!Number.isFinite(j[campo]) || j[campo] < 0) j[campo] = 0;
    if (j[campo] > Number.MAX_SAFE_INTEGER) j[campo] = Number.MAX_SAFE_INTEGER;
  }
  for (const slot of ['arma', 'armadura', 'acessorio']) {
    if (j.equipamentos[slot] === undefined) j.equipamentos[slot] = null;
  }
  return j;
}

export function nivelRpg(xp) {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
}

export function xpParaProximoNivel(xp) {
  const nivel = nivelRpg(xp);
  return nivel * nivel * 100 - xp;
}

export function formatarMoedas(valor) {
  return `${Math.floor(valor).toLocaleString('pt-BR')} moedas`;
}

export function textoCarteira(jogador, jid) {
  const nivel = nivelRpg(jogador.xp);
  return [
    `👻 *Perfil RPG* @${String(jid).split('@')[0]}`,
    `⭐ Level ${nivel} — ${jogador.xp} XP (faltam ${xpParaProximoNivel(jogador.xp)} para o próximo)`,
    `🪙 Carteira: ${formatarMoedas(jogador.moedas)}`,
    `🏦 Banco: ${formatarMoedas(jogador.banco)}`,
    `🌟 Gold: ${jogador.gold || 0}`,
    jogador.relacionamento
      ? `${jogador.relacionamento.tipo === 'casamento' ? '💍 Casado(a)' : '💘 Namorando'} com @${String(jogador.relacionamento.parceiro).split('@')[0]}`
      : '💍 Solteiro(a)',
  ].join('\n');
}


export function estatisticasRpg(jogador) {
  const nivel = nivelRpg(jogador.xp || 0);
  const classe = CLASSES_RPG[jogador.classe] || { hp: 100, mana: 50, ataque: 10, defesa: 5, critico: 10 };
  const stats = {
    nivel,
    hpMax: classe.hp + (nivel - 1) * 15,
    manaMax: classe.mana + (nivel - 1) * 6,
    ataque: classe.ataque + (nivel - 1) * 3,
    defesa: classe.defesa + Math.floor((nivel - 1) * 1.2),
    critico: classe.critico,
  };
  for (const id of Object.values(jogador.equipamentos || {})) {
    const item = LOJA_RPG[id];
    if (!item) continue;
    stats.hpMax += item.hp || 0;
    stats.manaMax += item.mana || 0;
    stats.ataque += item.ataque || 0;
    stats.defesa += item.defesa || 0;
    stats.critico += item.critico || 0;
  }
  stats.ataque += (jogador.forjaNivel || 0) * 3 + (jogador.encantoNivel || 0) * 5;
  stats.critico += bonusHabilidadeClasse(jogador, 'critico');
  stats.critico = Math.min(60, stats.critico);
  return stats;
}

export function regenerarRpg(jogador, agora = Date.now()) {
  const stats = estatisticasRpg(jogador);
  if (jogador.hpAtual === null || jogador.hpAtual === undefined) jogador.hpAtual = stats.hpMax;
  if (jogador.manaAtual === null || jogador.manaAtual === undefined) jogador.manaAtual = stats.manaMax;
  const minutos = Math.max(0, Math.floor((agora - (jogador.ultimoRegen || agora)) / 60000));
  if (minutos > 0) {
    jogador.hpAtual = Math.min(stats.hpMax, jogador.hpAtual + minutos * 2);
    jogador.manaAtual = Math.min(stats.manaMax, jogador.manaAtual + minutos * 2);
    jogador.ultimoRegen = agora;
  }
  jogador.hpAtual = Math.max(0, Math.min(stats.hpMax, jogador.hpAtual));
  jogador.manaAtual = Math.max(0, Math.min(stats.manaMax, jogador.manaAtual));
  return stats;
}

function barraRpg(atual, maximo, emoji) {
  const cheios = Math.max(0, Math.min(10, Math.round((atual / Math.max(1, maximo)) * 10)));
  return emoji.repeat(cheios) + '🤍'.repeat(10 - cheios);
}

export function textoPersonagemRpg(jogador, jid) {
  const stats = regenerarRpg(jogador);
  const stAn = jogador.anomaliaStats || {};
  const insAn = [(stAn.escapes || 0) >= 1, (stAn.escapes || 0) >= 3, (stAn.escapes || 0) >= 5, (stAn.enigmas || 0) >= 5, (stAn.lendarias || 0) >= 1, (stAn.jogadas || 0) >= 20].filter(Boolean).length;
  const classe = CLASSES_RPG[jogador.classe];
  const profissao = PROFISSOES_RPG[jogador.profissao];
  const equipamento = (slot) => {
    const item = LOJA_RPG[jogador.equipamentos?.[slot]];
    return item ? `${item.emoji} ${item.nome} 〔${textoRaridade(item.raridade)}〕` : '—';
  };
  return [
    '┏╾═╼♡╾═╼⟡╾═╼♡╾═╼┓',
    '┃ 👻 𝐏𝐄𝐑𝐒𝐎𝐍𝐀𝐆𝐄𝐌 🏮',
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    `┃ 👤 @${String(jid).split('@')[0]}${jogador.choicesPlatina ? ' 👑🏆' : ''}`,
    ...(jogador.choicesPlatina ? ['┃ 🏆👑 *LENDA DO CHOICES* — platinou tudo: 9 histórias, 6 finais', '┃ 🌟 Coroa da Lenda: só quem platinou tem essa marca'] : []),
    ...((jogador.anomaliaLoja?.exclusivos || []).includes('coroa-rei') ? ['┃ 👑 *REI AMALDIÇOADO* — único dono da Coroa do Rei no mundo'] : []),
    ...((jogador.anomaliaLoja?.exclusivos || []).includes('lamina') ? ['┃ 🗡️ *PORTADOR DA LÂMINA* — único dono da Lâmina da Entidade'] : []),
    ...((jogador.anomaliaLoja?.exclusivos || []).includes('dragao') ? ['┃ 🐉 *DOMADOR DE DRAGÃO* — um dos 3 donos do Dragão Sombrio'] : []),
    ...Object.entries(jogador.anomaliaCopias || {}).filter(([, n]) => n === 1).map(([id]) => `┃ 🥇 *PRIMEIRA CÓPIA DO MUNDO* — ${{ 'coroa-rei': 'Coroa do Rei Amaldiçoado', lamina: 'Lâmina da Entidade', dragao: 'Dragão Sombrio', abobora: 'Abóbora de Ouro', coracao: 'Coração Amaldiçoado', pedra: 'Pedra da Lua Negra', vela: 'Vela Eterna', cristal: 'Cristal Sombrio', carta: 'Carta Amaldiçoada', 'vela-negra': 'Vela Negra', 'olho-gato': 'Olho de Gato' }[id] || id} (#1)`),
    `┃ ${classe ? `${classe.emoji} Classe: ${classe.nome}` : '❔ Classe: use !classes'}`,
    ...(classe?.hab ? [`┃ ✨ Habilidade: ${classe.habilidade} — ${classe.hab.desc}`] : []),    `┃ ${profissao ? `${profissao.emoji} Profissão: ${profissao.nome}` : '💼 Profissão: use !profissoes'}`,
    `┃ ⭐ Level ${stats.nivel} — ${jogador.xp || 0} XP`,
    `┃ 🌀 ANOMALIA — ${(stAn.jogadas || 0)} jogadas · 🟨 ${(stAn.escapes || 0)} escapes · 🧠 ${(stAn.enigmas || 0)} enigmas · 🌟 ${(stAn.lendarias || 0)} lendárias`,
    `┃ 🟨 Backrooms nível ${(stAn.nivelBR || 0)} · 👁️ ${(stAn.vigias || 0)} identificações certas · 🏅 ${insAn}/6 insígnias`,
    `┃ ❤️ HP ${Math.floor(jogador.hpAtual)}/${stats.hpMax}`,
    `┃ ${barraRpg(jogador.hpAtual, stats.hpMax, '❤️')}`,
    `┃ 🔵 Mana ${Math.floor(jogador.manaAtual)}/${stats.manaMax}`,
    `┃ ${barraRpg(jogador.manaAtual, stats.manaMax, '🔵')}`,
    `┃ ⚔️ Ataque ${stats.ataque} | 🛡️ Defesa ${stats.defesa} | 💥 Crítico ${stats.critico}%`,
    `┃ 🪙 Carteira ${formatarMoedas(jogador.moedas || 0)} | 🏦 Banco ${formatarMoedas(jogador.banco || 0)}`,
    `┃ 🌟 Gold: ${jogador.gold || 0}`,
    `┃ 🏆 Chefes derrotados ${jogador.anomaliaChefeVitorias || 0} | 🟨 Escapes ${stAn.escapes || 0} | 🧠 Enigmas ${stAn.enigmas || 0}`,
    `┃ 🗡️ Arma: ${equipamento('arma')}`,
    `┃ 🛡️ Armadura: ${equipamento('armadura')}`,
    `┃ ✨ Acessório: ${equipamento('acessorio')}`,
    jogador.relacionamento
      ? `┃ 💕 ${jogador.relacionamento.tipo === 'casamento' ? 'Casado(a)' : 'Namorando'} com @${String(jogador.relacionamento.parceiro).split('@')[0]}`
      : '┃ 💔 Solteiro(a)',
    '┗╾═╼♡╾═╼⟡╾═╼♡╾═╼┛',
  ].join('\n');
}

export function textoClassesRpg(natal = false) {
  const ordemRar = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'];
  const linhas = [
    '🌀 *CLASSES AMALDIÇOADAS* 🌀',
    '',
    'Só dá pra conseguir rolando: *!rolarclasse*',
    '🎲 Primeiro rolê é *GRÁTIS*! Depois: 5.000 moedas por rolê.',
    'Chances: ⚪ Comum 40% · 🟢 Incomum 30% · 🔵 Raro 15% · 🟣 Épico 10% · 🟡 Lendário 4% · 🌌 Mítico 1%',
    '',
  ];
  if (natal) linhas.push('🎄 *CLASSES DE NATAL!* 🎄 — dá pra rolar elas só até 25/12! Quem rolou, fica com ela pra sempre.', '');
  for (const rar of ordemRar) {
    const chance = CHANCES_CLASSE.find(([n]) => n === rar)[1];
    linhas.push(`*${textoRaridade(rar).toUpperCase()}* (${chance}%)`);
    for (const [id, c] of Object.entries(CLASSES_RPG).filter(([, x]) => x.raridade === rar && (natal || !x.natal))) {
      linhas.push(`${c.emoji} *${c.nome}*${c.natal ? ' 🎄' : ''}\nHP ${c.hp} | Mana ${c.mana} | Ataque ${c.ataque} | Defesa ${c.defesa} | Crítico ${c.critico}%\nHabilidade: ${c.habilidade}${c.hab?.desc ? ` — ${c.hab.desc}` : ''}`);
    }
    linhas.push('');
  }
  linhas.push('Sua classe antiga virou pó — role a sua! 👻');
  return linhas.join('\n');
}

export function textoProfissoesRpg() {
  return [
    '💼 *Profissões do RPG*',
    ...Object.entries(PROFISSOES_RPG).map(([id, p]) =>
      `${p.emoji} *${p.nome}* (!profissao ${id}) — bônus de ${Math.round((p.bonus - 1) * 100)}% no #trabalhar`),
  ].join('\n');
}


export function formatarGold(valor) {
  return `${Math.floor(valor || 0).toLocaleString('pt-BR')} Gold`;
}

export function textoSaldoGold(jogador, jid) {
  return [
    '┏╾═╼♡╾═╼⟡╾═╼♡╾═╼┓',
    '┃ 🌟 𝐂𝐎𝐅𝐑𝐄 𝐆𝐎𝐋𝐃 𝐃𝐀 𝐒𝐀𝐍𝐓𝐒 🏮',
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    `┃ 👤 @${String(jid).split('@')[0]}`,
    `┃ 🌟 Gold na carteira: ${formatarGold(jogador.gold || 0)}`,
    `┃ 🏦 Gold no cofre: ${formatarGold(jogador.goldBanco || 0)}`,
    `┃ 💰 Total de Gold: ${formatarGold((jogador.gold || 0) + (jogador.goldBanco || 0))}`,
    `┃ 🪙 Moedas: ${formatarMoedas(jogador.moedas || 0)}`,
    `┃ 🏦 Banco: ${formatarMoedas(jogador.banco || 0)}`,
    `┃ 🔥 Sequência Gold: ${jogador.goldStreak || 0} dia(s)`,
    '┃',
    '┃ 💱 1 Gold = 10 moedas para comprar',
    '┃ 💱 Vender 1 Gold = 8 moedas',
    '┃ 🎁 Ganhe Gold no !dailygold, !anomalia',
    '┃ 👁️ e vencendo o !chefe todo dia',
    '┗╾═╼♡╾═╼⟡╾═╼♡╾═╼┛',
  ].join('\n');
}

export const RARIDADES = {
  comum: { emoji: '⚪', nome: 'Comum' },
  incomum: { emoji: '🟢', nome: 'Incomum' },
  raro: { emoji: '🔵', nome: 'Raro' },
  epico: { emoji: '🟣', nome: 'Épico' },
  lendario: { emoji: '🟡', nome: 'Lendário' },
  mitico: { emoji: '🌌', nome: 'Mítico' },
};
export function textoRaridade(raridade) {
  const r = RARIDADES[raridade || 'comum'] || RARIDADES.comum;
  return `${r.emoji} ${r.nome}`;
}
export function textoLojaGold() {
  return [
    '┏╾═╼♡╾═╼⟡╾═╼♡╾═╼┓',
    '┃ 🌟 𝐋𝐎𝐉𝐀 𝐆𝐎𝐋𝐃 𝐃𝐀 𝐒𝐀𝐍𝐓𝐒 🏮',
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    ...Object.entries(LOJA_RPG)
      .filter(([, item]) => item.precoGold)
      .flatMap(([id, item]) => [
        `┃ ${item.emoji} !comprargold ${id}`,
        `┃   ↳ ${item.nome} — ${item.precoGold} Gold 〔${textoRaridade(item.raridade)}〕`,
        `┃   ↳ ${item.descricao}`,
      ]),
    '┗╾═╼♡╾═╼⟡╾═╼♡╾═╼┛',
  ].join('\n');
}

export function girarSlots(aposta, aleatorio = Math.random) {
  const simbolos = ['👻', '🏮', '⭐', '🍒', '💎', '7️⃣'];
  const rolos = [0, 1, 2].map(() => simbolos[Math.floor(aleatorio() * simbolos.length)]);
  let premio = 0;
  if (rolos[0] === rolos[1] && rolos[1] === rolos[2]) premio = aposta * (rolos[0] === '7️⃣' ? 10 : 5);
  else if (rolos[0] === rolos[1] || rolos[1] === rolos[2] || rolos[0] === rolos[2]) premio = aposta * 2;
  return { rolos, premio };
}

// ---------------------------------------------------------------------------
// Jogos sociais
// ---------------------------------------------------------------------------
export const VERDADES = [
  'Qual foi a maior vergonha que você já passou no grupo?',
  'Quem você stalkearia se ninguém descobrisse?',
  'Qual mentira você conta com mais frequência?',
  'Qual foi seu pior date?',
  'Que música vergonhosa você ouve escondido?',
  'Quem do grupo você bloquearia primeiro?',
  'Qual segredo seu ninguém aqui sabe?',
  'Você já fingiu estar ocupado para fugir de alguém?',
];
export const DESAFIOS = [
  'Manda um áudio cantando o refrão da sua música favorita.',
  'Troca sua foto de perfil por uma engraçada por 10 minutos.',
  'Manda a última foto da sua galeria (se puder).',
  'Fala com sotaque diferente nos próximos 3 áudios.',
  'Marca alguém e faz um elogio sincero.',
  'Manda uma figurinha que te represente hoje.',
  'Escreve seu nome de trás para frente sem errar.',
  'Conta uma piada ruim no grupo.',
];

export function tabuleiroVelha(casas) {
  const numeros = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];
  const s = casas.map((c, i) => c || numeros[i]);
  return `${s[0]}${s[1]}${s[2]}\n${s[3]}${s[4]}${s[5]}\n${s[6]}${s[7]}${s[8]}`;
}

export function vencedorVelha(casas) {
  const linhas = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (const [a,b,c] of linhas) {
    if (casas[a] && casas[a] === casas[b] && casas[b] === casas[c]) return casas[a];
  }
  return casas.every(Boolean) ? 'empate' : null;
}

export const PALAVRAS_FORCA = ['fantasma','lanterna','whatsapp','figurinha','aluguel','misterio','aventura','chocolate','biblioteca','universo'];
export function textoForca(jogo) {
  const letras = jogo.palavra.split('').map((l) => (jogo.acertos.includes(l) ? l.toUpperCase() : '_')).join(' ');
  return `🎯 *Forca*\n${letras}\n❌ Erros: ${jogo.erros}/6 ${jogo.erradas.length ? `(${jogo.erradas.join(', ')})` : ''}`;
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
export function calcularExpressao(texto) {
  const sup={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9'}; const expr = String(texto || '').replace(/,/g, '.').replace(/x/gi, '*').replace(/([0-9)])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(m,a,b)=>a+'**'+[...b].map(c=>sup[c]).join('')).replace(/\^/g,'**');
  if (!/^[0-9+\-*/().\s%*]+$/.test(expr) || !/[0-9]/.test(expr)) return null;
  try {
    // Expressão validada: só números e operadores básicos.
    const valor = Function(`"use strict"; return (${expr})`)();
    return Number.isFinite(valor) ? Math.round(valor * 1e10) / 1e10 : null;
  } catch {
    return null;
  }
}

async function buscarJson(url, opcoes = {}) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000), ...opcoes });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function traduzirTexto(texto, idioma = 'en', origem = 'pt') {
  const mapa={portugues:'pt',ingles:'en',espanhol:'es',frances:'fr',alemao:'de',italiano:'it',japones:'ja',coreano:'ko',chines:'zh',russo:'ru',arabe:'ar',hindi:'hi'};
  idioma=mapa[String(idioma).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')]||idioma;
  const dados = await buscarJson(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(texto)}&langpair=${origem}|${encodeURIComponent(idioma)}`);
  return dados?.responseData?.translatedText || null;
}

export async function climaCidade(cidade) {
  const res = await fetch(`https://wttr.in/${encodeURIComponent(cidade)}?format=%l:+%C+%t+(sensação+%f)+umidade+%h+vento+%w&lang=pt`, {
    signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': 'curl' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.text()).trim();
}

export async function letraMusica(artista, musica) {
  try {
  const dados = await buscarJson(`https://api.lyrics.ovh/v1/${encodeURIComponent(artista)}/${encodeURIComponent(musica)}`);
  if (dados?.lyrics?.trim()) return dados.lyrics.trim();
  const busca = await buscarJson(`https://lrclib.net/api/search?track_name=${encodeURIComponent(musica)}&artist_name=${encodeURIComponent(artista)}`);
  const achada = Array.isArray(busca) ? busca.find((r) => r.plainLyrics) : null;
  if (achada) return achada.plainLyrics.trim();
  const geral = await buscarJson(`https://lrclib.net/api/search?q=${encodeURIComponent(`${artista} ${musica}`)}`);
  const achada2 = Array.isArray(geral) ? geral.find((r) => r.plainLyrics) : null;
  if (achada2?.plainLyrics?.trim()) return achada2.plainLyrics.trim();
  } catch {}
  try {
    const cab = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
    const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const candidatos = new Set([`https://www.letras.mus.br/${slug(artista)}/${slug(musica)}/`]);
    const buscaBing = await fetch(`https://www.bing.com/search?q=${encodeURIComponent(`site:letras.mus.br ${artista} ${musica}`)}`, { headers: cab, signal: AbortSignal.timeout(20000) });
    let htmlBusca = await buscaBing.text();
    try { htmlBusca = decodeURIComponent(htmlBusca); } catch {}
    for (const m of htmlBusca.matchAll(/letras\.mus\.br\/([a-z0-9-]+)\/([a-z0-9-]+)\//gi)) candidatos.add(`https://www.letras.mus.br/${m[1]}/${m[2]}/`);
    const statusLetras = [];
    for (const link of candidatos) {
      const pagina = await fetch(link, { headers: cab, signal: AbortSignal.timeout(20000) });
      statusLetras.push(`${link.split('/').slice(-2).join('/')} ${pagina.status}`);
      if (!pagina.ok) continue;
      const html = await pagina.text();
      const trecho = html.match(/class="[^"]*lyric-original[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1]
        || html.match(/id="lyric-original"[^>]*>([\s\S]*?)<\/div>/i)?.[1];
      if (!trecho) continue;
      const texto = trecho.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '')
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
      if (texto.length > 50) return texto;
    }
    letraMusica.ultimoMotivo = `letras: ${statusLetras.join(', ') || 'sem link'}`;
    return null;
  } catch (e) { letraMusica.ultimoMotivo = e?.message || String(e); return null; }
}

export async function buscarAnime(nome) {
  const res = await fetch('https://graphql.anilist.co', { method:'POST', headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(15000), body:JSON.stringify({query:'query($s:String){Media(search:$s,type:ANIME){title{romaji english} averageScore episodes description coverImage{large} siteUrl}}', variables:{s:nome}}) });
  if (!res.ok) return null;
  const a = (await res.json())?.data?.Media;
  if (!a) return null;
  return { titulo:a.title?.english||a.title?.romaji, nota:a.averageScore ? a.averageScore/10 : null, episodios:a.episodes, sinopse:String(a.description||'').replace(/<[^>]+>/g,'').slice(0,500), imagem:a.coverImage?.large, url:a.siteUrl };
}

export async function buscarSerie(nome) {
  const dados = await buscarJson(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(nome)}`);
  if (!dados?.name) return null;
  return {
    titulo: dados.name,
    nota: dados.rating?.average,
    generos: (dados.genres || []).join(', '),
    sinopse: String(dados.summary || '').replace(/<[^>]+>/g, '').slice(0, 500),
    imagem: dados.image?.original || dados.image?.medium,
    url: dados.url,
  };
}

export async function buscarFutebol(time) {
  const dados = await buscarJson(`https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=${encodeURIComponent(time)}`);
  const t = dados?.teams?.[0];
  if (!t) return null;
  let proximo = null;
  try {
    const eventos = await buscarJson(`https://www.thesportsdb.com/api/v1/json/123/eventsnext.php?id=${t.idTeam}`);
    const e = eventos?.events?.[0];
    if (e) proximo = `${e.strEvent} — ${e.dateEvent} ${e.strTime || ''}`.trim();
  } catch {}
  return { nome: t.strTeam, liga: t.strLeague, estadio: t.strStadium, proximo, imagem: t.strBadge };
}

export async function buscarWeb(termo) {
  const dados = await buscarJson(`https://api.duckduckgo.com/?q=${encodeURIComponent(termo)}&format=json&no_html=1&skip_disambig=1`);
  const texto = dados?.AbstractText || dados?.Answer || dados?.RelatedTopics?.find((t) => t.Text)?.Text;
  return texto ? String(texto).slice(0, 800) : null;
}

export async function baixarImagemUrl(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export function escaparXml(texto) {
  return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function svgLogo(texto, estilo = 1) {
  const nome = escaparXml(String(texto || 'SANTS').slice(0, 24).toUpperCase());
  const temas = [
    ['#12001f', '#ff2e88', '#00e5ff'],
    ['#001a12', '#00ff9d', '#ffe600'],
    ['#1a0000', '#ff6b00', '#ffd166'],
    ['#000814', '#4361ee', '#4cc9f0'],
  ];
  const [fundo, cor1, cor2] = temas[(estilo - 1) % temas.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${cor1}"/><stop offset="1" stop-color="${cor2}"/>
  </linearGradient></defs>
  <rect width="1280" height="720" fill="${fundo}"/>
  <circle cx="640" cy="330" r="230" fill="none" stroke="url(#g)" stroke-width="10" opacity="0.7"/>
  <text x="640" y="365" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="96" font-weight="900" fill="url(#g)" stroke="#ffffff" stroke-width="2">${nome}</text>
  <text x="640" y="445" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" letter-spacing="8" fill="#ffffff">SANTS BOT</text>
</svg>`;
}
