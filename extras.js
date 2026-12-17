/**
 * Pacote completo: RPG/economia, jogos sociais e utilidades.
 * Sem dependência nova e sem chave paga: APIs públicas gratuitas e
 * geração local (logo, calculadora, jogos).
 */
import fs from 'node:fs';

// ---------------------------------------------------------------------------
// RPG / economia
// ---------------------------------------------------------------------------
// Classes amaldiçoadas: só dá pra conseguir rolando (!rolarclasse). 1º rolê grátis (uma vez só, mesmo descartando), depois 25.000 moedas.
export const CLASSES_RPG = {
  vigia: { nome: 'Vigia Amaldiçoado', emoji: '👁️', hp: 120, mana: 60, ataque: 13, defesa: 8, critico: 10, habilidade: 'Olho Aberto', hab: { tipo: 'esquiva', valor: 10, desc: '10% de chance de desviar do golpe do chefe.' }, raridade: 'comum' },
  sobrevivente: { nome: 'Sobrevivente Marcado', emoji: '🩸', hp: 135, mana: 50, ataque: 12, defesa: 9, critico: 8, habilidade: 'Cicatriz Viva', hab: { tipo: 'regen', valor: 6, desc: 'Recupera 6 de HP por rodada na luta contra o chefe.' }, raridade: 'comum' },
  andarilho: { nome: 'Andarilho do Vazio', emoji: '🌑', hp: 110, mana: 80, ataque: 15, defesa: 7, critico: 12, habilidade: 'Passo Silencioso', hab: { tipo: 'esquiva', valor: 15, desc: '15% de chance de desviar do golpe do chefe.' }, raridade: 'incomum' },
  cacador: { nome: 'Caçador de Sombras', emoji: '🔪', hp: 115, mana: 60, ataque: 16, defesa: 7, critico: 15, habilidade: 'Lâmina Sombria', hab: { tipo: 'dano', valor: 15, desc: '+15% de dano no chefe.' }, raridade: 'incomum' },
  guardiao: { nome: 'Guardião da Chama', emoji: '🕯️', hp: 130, mana: 90, ataque: 18, defesa: 10, critico: 10, habilidade: 'Chama que não Apaga', hab: { tipo: 'reducao', valor: 15, desc: 'A chama eterna que ele guarda envolve o corpo e queima quem chega perto: sofre 15% menos dano no chefe, nas ondas, no PvP e na arena.' }, raridade: 'raro' },
  medium: { nome: 'Médium', emoji: '👻', hp: 100, mana: 120, ataque: 18, defesa: 5, critico: 14, habilidade: 'Voz dos Mortos', hab: { tipo: 'lendaria', valor: 3, desc: '+3% de chance de anomalia lendária.' }, raridade: 'raro' },
  // 👁️ Ceifador Caolho = Yuu Otosaka (Charlotte) depois de roubar os poderes
  // do mundo inteiro e perder o olho direito. É a MESMA classe do antigo
  // Ceifador (id 'ceifador' mantido: quem tinha, mantém — só que agora
  // MÍTICA e com o Plunder fundido na Colheita Final). Não existe outra
  // classe do Yuu: o 'charlotte-yuu' virou alias migrado pra cá.
  ceifador: { nome: 'Ceifador Caolho', emoji: '👁️', hp: 162, mana: 135, ataque: 23, defesa: 12, critico: 19, habilidade: 'Plunder — Colheita Final', hab: { tipo: 'execucao', limiar: 25, valor: 50, desc: 'Yuu Otosaka atravessou o mundo roubando o poder de cada usuário que possuiu — e pagou com o olho direito. Virou lenda: o Ceifador Caolho. PLUNDER de verdade, igual ao anime: ao acertar um golpe, 30% de chance de possuir o inimigo por 5 segundos e ROUBAR uma habilidade dele por 3 rodadas — no PvP/arena ele copia um efeito de combate da classe do oponente (metade da força, com teto) e o oponente fica SEM esse efeito enquanto durar; no chefe/ondas ele rouba uma habilidade do chefe, o chefe fica sem ela e o Ceifador usa o poder roubado contra ele (fogo queima o chefe, vampirismo drena pra ele, escudo de trevas vira escudo dele...). Um poder roubado por vez. E a PASSIVA Colheita Final continua: inimigo com 25% ou menos de HP toma +50% de dano — o Ceifador Caolho só desce pra terminar o serviço. Os poderes que ele já acumulou pelo caminho também contam: +8% de dano, 8% de chance de desviar de qualquer ataque e 20% de chance de anular efeito cursed. Vale no chefe, nas ondas, no PvP e na arena.', extra: [{ tipo: 'plunder', valor: 30 }, { tipo: 'dano', valor: 8 }, { tipo: 'esquiva', valor: 8 }, { tipo: 'anulacursed', valor: 20 }] }, raridade: 'mitico' },
  filho: { nome: 'Filho da Entidade', emoji: '🌚', hp: 125, mana: 100, ataque: 17, defesa: 8, critico: 18, habilidade: 'Sussurro da Entidade', hab: { tipo: 'lendaria', valor: 5, desc: '+5% de chance de anomalia lendária.' }, raridade: 'epico' },
  rei: { nome: 'Rei Amaldiçoado', emoji: '👑', hp: 160, mana: 80, ataque: 21, defesa: 12, critico: 15, habilidade: 'Coroa da Maldição', hab: { tipo: 'reducao', valor: 25, desc: 'A coroa amaldiçoada protege o rei e cobra de quem ousa tocá-lo: sofre 25% menos dano, reflete 15% do dano recebido de volta no inimigo e causa +8% de dano. Vale no chefe, nas ondas, no PvP e na arena.', extra: [{ tipo: 'reflexao', valor: 15 }, { tipo: 'dano', valor: 8 }] }, raridade: 'lendario' },
  accelerator: { nome: 'Accelerator', emoji: '⚫', hp: 165, mana: 140, ataque: 24, defesa: 13, critico: 20, habilidade: 'Reflexão e Controle de Vetores', hab: { tipo: 'reflexao', valor: 50, desc: 'Reflete 50% do dano recebido de volta no inimigo e sofre 35% menos dano. Com o Controle Vetorial Ofensivo, ele inverte os vetores do ar e do solo pra esmagar o inimigo: +5% de dano. E tem a PASSIVA Campo Vetorial Automático: o cálculo roda sozinho, mesmo sem ele pensar — 25% de chance de anular qualquer efeito negativo do chefe e efeito cursed antes de encostar nele. E mais uma PASSIVA, o Fluxo Vetorial Interno: ele controla os vetores do próprio sangue e do oxigênio no corpo, mantendo a circulação perfeita mesmo ferido — regenera 5 HP por rodada. E as ASAS: as ASAS NEGRAS de plasma rasgam o ar contra chefe e monstro (+15% de dano só contra eles, somando com o Controle Vetorial Ofensivo — no PvP/arena não entra) e, se ele CAIR em luta, as ASAS BRANCAS têm 60% de chance de REVIVER ele uma vez por luta com 50% do HP, limpando os efeitos negativos e com TODOS os atributos +2,5% na forma branca (HP, mana, ataque, defesa e crítico) até o fim da luta — só com a habilidade ligada (mana ativa; defendendo ou sem mana, não revive). Vale no chefe, nas ondas, no PvP e na arena. Nenhum vetor te alcança.', extra: [{ tipo: 'reducao', valor: 35 }, { tipo: 'dano', valor: 5 }, { tipo: 'anulacursed', valor: 25 }, { tipo: 'regen', valor: 5 }, { tipo: 'asas-negras', valor: 15 }, { tipo: 'asas-brancas', valor: 60 }] }, raridade: 'mitico' },
  anomalia: { nome: 'A Própria Anomalia', emoji: '🌀', hp: 150, mana: 130, ataque: 24, defesa: 10, critico: 20, habilidade: 'Eu Sou a Anomalia', hab: { tipo: 'lendaria', valor: 8, desc: '+8% de chance de anomalia lendária e +20% de dano no chefe.', extra: { tipo: 'dano', valor: 20 } }, raridade: 'mitico' },
  // ⚡ Classes de Academy City (Toaru/Index/Railgun) — só por rolagem, como as outras.
  index: { nome: 'Index — Biblioteca Proibida', emoji: '📚', hp: 105, mana: 160, ataque: 11, defesa: 6, critico: 8, habilidade: '103.000 Grimórios', hab: { tipo: 'enigma', valor: 20, desc: 'Prêmio de enigma +20% — ela já leu a resposta em algum grimório.' }, raridade: 'comum' },
  stiyl: { nome: 'Stiyl Magnus', emoji: '🔥', hp: 118, mana: 110, ataque: 16, defesa: 7, critico: 12, habilidade: 'Innocentius', hab: { tipo: 'dano', valor: 12, desc: '+12% de dano no chefe/ondas e regenera 4 HP por rodada — o rei das chamas não apaga.', extra: { tipo: 'regen', valor: 4 } }, raridade: 'incomum' },
  kuroko: { nome: 'Kuroko Shirai', emoji: '🎀', hp: 112, mana: 95, ataque: 15, defesa: 7, critico: 15, habilidade: 'Teleport', hab: { tipo: 'esquiva', valor: 18, desc: '18% de chance de teleportar pra longe do golpe do chefe/ondas. Judgment!' }, raridade: 'incomum' },
  touma: { nome: 'Touma Kamijou', emoji: '✊', hp: 138, mana: 40, ataque: 15, defesa: 9, critico: 10, habilidade: 'Imagine Breaker', hab: { tipo: 'anulacursed', valor: 100, desc: 'Anula TODO efeito cursed negativo e a maldição de chefe amaldiçoado, e sofre 10% menos dano. A mão direita quebra qualquer ilusão — menos o azar dele.', extra: { tipo: 'reducao', valor: 10 } }, raridade: 'raro' },
  misaki: { nome: 'Misaki Shokuhou', emoji: '⭐', hp: 108, mana: 145, ataque: 13, defesa: 6, critico: 10, habilidade: 'Mental Out', hab: { tipo: 'enigma', valor: 30, desc: 'Prêmio de enigma +30% e +2% de chance de anomalia lendária — ela leu a mente da anomalia.', extra: { tipo: 'lendaria', valor: 2 } }, raridade: 'raro' },
  gunha: { nome: 'Gunha Sogiita', emoji: '💥', hp: 150, mana: 70, ataque: 19, defesa: 10, critico: 15, habilidade: 'Attack Crash', hab: { tipo: 'regen', valor: 10, desc: 'Regenera 10 HP por rodada e +10% de dano no chefe/ondas. É tudo questão de GUTS!', extra: { tipo: 'dano', valor: 10 } }, raridade: 'epico' },
  mugino: { nome: 'Mugino Shizuri', emoji: '🟢', hp: 142, mana: 120, ataque: 20, defesa: 8, critico: 17, habilidade: 'Meltdowner', hab: { tipo: 'execucao', limiar: 30, valor: 45, desc: 'Inimigo com 30% ou menos de HP toma +45% de dano — o feixe de elétrons derrete o que sobrou. A precisão absurda do Meltdowner também rende +5% de chance de crítico. Vale no chefe, nas ondas, no PvP e na arena.', extra: { tipo: 'critico', valor: 5 } }, raridade: 'epico' },
  kanzaki: { nome: 'Kanzaki Kaori', emoji: '🗡️', hp: 155, mana: 90, ataque: 22, defesa: 11, critico: 17, habilidade: 'Santa de Amakusa', hab: { tipo: 'esquiva', valor: 18, desc: '18% de chance de desviar do golpe e +10% de dano no chefe/ondas — fios invisíveis, corte perfeito.', extra: { tipo: 'dano', valor: 10 } }, raridade: 'lendario' },
  mikoto: { nome: 'Mikoto Misaka — Railgun', emoji: '⚡', hp: 145, mana: 135, ataque: 22, defesa: 9, critico: 22, habilidade: 'Railgun', hab: { tipo: 'dano', valor: 20, desc: '+20% de dano no chefe/ondas e +10% de crítico — uma moeda a Mach 3 resolve.', extra: { tipo: 'critico', valor: 10 } }, raridade: 'lendario' },
  kakine: { nome: 'Kakine Teitoku — Dark Matter', emoji: '🪽', hp: 158, mana: 150, ataque: 23, defesa: 11, critico: 18, habilidade: 'Matéria Escura', hab: { tipo: 'reducao', valor: 20, desc: 'Sofre 20% menos dano e +20% de dano no chefe/ondas — matéria que não existe neste mundo, feita só pra te proteger e atacar.', extra: { tipo: 'dano', valor: 20 } }, raridade: 'mitico' },
  // 🖤 Classes de Solo Leveling — só por rolagem, como as outras.
  'jinwoo-e': { nome: 'Caçador Rank E — Sung Jinwoo', emoji: '🗡️', hp: 115, mana: 70, ataque: 13, defesa: 8, critico: 12, habilidade: 'O Sistema', hab: { tipo: 'regen', valor: 5, desc: 'Regenera 5 HP por rodada e enigmas +10% — a arma mais fraca da humanidade, subindo de nível todo dia.', extra: { tipo: 'enigma', valor: 10 } }, raridade: 'comum' },
  jinho: { nome: 'Yoo Jinho', emoji: '🛡️', hp: 135, mana: 60, ataque: 14, defesa: 11, critico: 10, habilidade: 'Escudo do Irmão', hab: { tipo: 'reducao', valor: 15, desc: 'Sofre 15% menos dano — o tanque fiel que protege o hyung com o corpo.', extra: { tipo: 'regen', valor: 3 } }, raridade: 'incomum' },
  baek: { nome: 'Baek Yoonho', emoji: '🐯', hp: 140, mana: 80, ataque: 18, defesa: 10, critico: 15, habilidade: 'Transformação Bestial', hab: { tipo: 'dano', valor: 15, desc: '+15% de dano no chefe/ondas e regenera 4 HP por rodada — a fera branca desperta.', extra: { tipo: 'regen', valor: 4 } }, raridade: 'raro' },
  choi: { nome: 'Choi Jong-In', emoji: '🔥', hp: 128, mana: 140, ataque: 21, defesa: 8, critico: 17, habilidade: 'Chamas do Caçador', hab: { tipo: 'dano', valor: 18, desc: '+18% de dano no chefe/ondas e +5% de crítico — o mago de fogo mais forte da Coreia.', extra: { tipo: 'critico', valor: 5 } }, raridade: 'epico' },
  cha: { nome: 'Cha Hae-In', emoji: '🌸', hp: 150, mana: 110, ataque: 22, defesa: 10, critico: 20, habilidade: 'Dança da Espada', hab: { tipo: 'esquiva', valor: 18, desc: '18% de chance de desviar do golpe e +12% de dano no chefe/ondas — ela sente o cheiro da mana e dança entre os ataques.', extra: { tipo: 'dano', valor: 12 } }, raridade: 'lendario' },
  necromante: { nome: 'Necromante — Monarca das Sombras', emoji: '🖤', hp: 162, mana: 165, ataque: 23, defesa: 12, critico: 19, habilidade: 'Ergam-se!', hab: { tipo: 'sombras', valor: 14, desc: 'Invoca soldados das sombras que atacam junto toda rodada no #chefe/#ondas/#masmorra/#dupla/#pvp/#arena — contra monstros e chefes o dano deles ESCALA com o seu nível (nível 60 com a Aura do Monarca ≈88/rodada; no PvP é menor) — e levantam um escudo que absorve dano; 45% de um soldado interceptar efeito negativo do chefe. Ao derrotar um BOSS, ele entra de verdade pro seu ESQUADRÃO DAS SOMBRAS: a coleção é permanente, até 5 chefes capturados lutam ativos ao mesmo tempo (vê e escolhe em #esquadrao), cada um com poder próprio e 30% de chance por rodada de um deles usar a habilidade temática dele. Derrotar o mesmo boss de novo absorve essência e fortalece aquela sombra (teto). +10% de dano. E com o Domínio do Monarca, o exército inteiro luta sob a autoridade dele: 25% de chance por rodada do marechal das sombras desferir o golpe final junto — soldados e esquadrão causam +50% de dano naquela rodada.', extra: [{ tipo: 'dano', valor: 10 }, { tipo: 'dominio-sombras', valor: 25 }] }, raridade: 'mitico' },
  // 🎌 Classes de Mob Psycho 100 — só por rolagem, como as outras.
  'mob-reigen': { nome: 'Reigen Arataka', emoji: '🕴️', hp: 112, mana: 70, ataque: 12, defesa: 7, critico: 10, habilidade: 'Charme do Mestre do Século XXI', hab: { tipo: 'enigma', valor: 10, desc: 'Com lábia e confiança inabalável, Reigen convence até o destino: +10% de prêmio em enigmas.' }, raridade: 'comum' },
  'mob-teruki': { nome: 'Teruki Hanazawa', emoji: '✨', hp: 136, mana: 105, ataque: 18, defesa: 9, critico: 16, habilidade: 'Barreira Psíquica Dourada', hab: { tipo: 'reducao', valor: 12, desc: 'Uma barreira psíquica brilhante envolve Teruki e reduz em 12% todo o dano sofrido.' }, raridade: 'raro' },
  'mob-ritsu': { nome: 'Ritsu Kageyama', emoji: '🌑', hp: 146, mana: 120, ataque: 21, defesa: 10, critico: 18, habilidade: 'Telecinese Despertada', hab: { tipo: 'dano', valor: 18, desc: 'O poder recém-despertado de Ritsu explode sem controle: +18% de dano contra chefes e nas ondas.', extra: { tipo: 'critico', valor: 5 } }, raridade: 'epico' },
  'mob-shigeo': { nome: 'Mob — Shigeo Kageyama', emoji: '💥', hp: 164, mana: 150, ataque: 23, defesa: 12, critico: 20, habilidade: '???% — Explosão Emocional', hab: { tipo: 'execucao', valor: 35, limiar: 30, desc: 'Quando o contador passa de 100%, Mob libera tudo: +35% de dano contra chefes com 30% ou menos de HP.', extra: { tipo: 'dano', valor: 10 } }, raridade: 'mitico' },
  // 🎌 Classes de Noragami — só por rolagem, como as outras.
  'noragami-hiyori': { nome: 'Hiyori Iki', emoji: '🐈', hp: 118, mana: 75, ataque: 13, defesa: 7, critico: 11, habilidade: 'Cauda de Alma Solta', hab: { tipo: 'esquiva', valor: 10, desc: 'Com a alma meio fora do corpo, Hiyori se move entre os dois mundos: 10% de chance de desviar de ataques.' }, raridade: 'comum' },
  'noragami-yukine': { nome: 'Yukine', emoji: '❄️', hp: 128, mana: 90, ataque: 16, defesa: 9, critico: 13, habilidade: 'Sekki, a Lâmina Sagrada', hab: { tipo: 'critico', valor: 12, desc: 'Como shinki abençoado, a lâmina de Yukine corta até o destino: +12% de chance de crítico.' }, raridade: 'incomum' },
  'noragami-bishamon': { nome: 'Bishamon', emoji: '⚔️', hp: 142, mana: 115, ataque: 19, defesa: 10, critico: 15, habilidade: 'Deusa da Guerra e seu Clã', hab: { tipo: 'reflexao', valor: 20, desc: 'O clã de shinkis de Bishamon devolve cada golpe: reflete 20% do dano sofrido de volta ao atacante.', extra: { tipo: 'reducao', valor: 5 } }, raridade: 'raro' },
  'noragami-yato': { nome: 'Yato', emoji: '🪙', hp: 156, mana: 140, ataque: 22, defesa: 11, critico: 20, habilidade: 'Deus da Calamidade por 5 Ienes', hab: { tipo: 'dano', valor: 22, desc: 'Por apenas 5 ienes, o deus da calamidade corta qualquer coisa: +22% de dano contra chefes e nas ondas.', extra: { tipo: 'esquiva', valor: 8 } }, raridade: 'lendario' },
  // 🎌 Classes de Toilet-Bound Hanako-kun — só por rolagem, como as outras.
  'hanako-nene': { nome: 'Nene Yashiro', emoji: '🌸', hp: 110, mana: 65, ataque: 12, defesa: 6, critico: 9, habilidade: 'Assistente do Hanako', hab: { tipo: 'regen', valor: 6, desc: 'Mesmo com medo, Nene não abandona ninguém: regenera 6 de HP por rodada.' }, raridade: 'comum' },
  'hanako-kou': { nome: 'Kou Minamoto', emoji: '⚡', hp: 130, mana: 95, ataque: 16, defesa: 8, critico: 14, habilidade: 'Bastão Exorcista Raiteijou', hab: { tipo: 'anulacursed', valor: 25, desc: 'O bastão de exorcista da família Minamoto dissipa maldições: 25% de chance de anular um cursed.' }, raridade: 'incomum' },
  'hanako-teru': { nome: 'Teru Minamoto', emoji: '👑', hp: 150, mana: 125, ataque: 21, defesa: 11, critico: 17, habilidade: 'Príncipe Exorcista da Academia', hab: { tipo: 'dano', valor: 19, desc: 'O exorcista mais forte da escola não hesita diante de aparições: +19% de dano contra chefes e nas ondas.', extra: { tipo: 'anulacursed', valor: 10 } }, raridade: 'epico' },
  'hanako-hanako': { nome: 'Hanako, o Sétimo Mistério', emoji: '🚽', hp: 158, mana: 145, ataque: 22, defesa: 11, critico: 21, habilidade: 'Líder dos Sete Mistérios', hab: { tipo: 'lendaria', valor: 8, desc: 'Como líder dos Sete Mistérios da escola, Hanako atrai o sobrenatural: +8% de chance de anomalia lendária.', extra: { tipo: 'esquiva', valor: 10 } }, raridade: 'lendario' },
  // 🎌 Classes de Dandadan — só por rolagem, como as outras.
  'dandadan-jiji': { nome: 'Jiji — Jin Enjoji', emoji: '⚽', hp: 122, mana: 60, ataque: 13, defesa: 8, critico: 10, habilidade: 'Energia Positiva Infinita', hab: { tipo: 'regen', valor: 7, desc: 'O otimismo absurdo do Jiji contagia até o próprio corpo: regenera 7 de HP por rodada.' }, raridade: 'comum' },
  'dandadan-aira': { nome: 'Aira Shiratori', emoji: '🪽', hp: 126, mana: 95, ataque: 15, defesa: 8, critico: 14, habilidade: 'Aura da Acrobata Sedosa', hab: { tipo: 'esquiva', valor: 16, desc: 'Com a agilidade herdada da Acrobata Sedosa, Aira dança entre os golpes: 16% de chance de desviar de ataques.' }, raridade: 'incomum' },
  'dandadan-seiko': { nome: 'Seiko Ayase', emoji: '🔮', hp: 140, mana: 120, ataque: 18, defesa: 10, critico: 15, habilidade: 'Médium da Cidade de Kamigoe', hab: { tipo: 'anulacursed', valor: 35, desc: 'A médium mais casca-grossa da região desfaz maldição no grito: 35% de chance de anular um cursed.', extra: { tipo: 'enigma', valor: 8 } }, raridade: 'raro' },
  'dandadan-momo': { nome: 'Momo Ayase', emoji: '🖐️', hp: 148, mana: 135, ataque: 21, defesa: 10, critico: 19, habilidade: 'Mãos Psíquicas Gigantes', hab: { tipo: 'reflexao', valor: 28, desc: 'As mãos psíquicas da Momo agarram e devolvem qualquer ataque: reflete 28% do dano sofrido de volta ao atacante.', extra: { tipo: 'critico', valor: 6 } }, raridade: 'epico' },
  // 🎌 Classes de Chainsaw Man — só por rolagem, como as outras.
  'csm-kobeni': { nome: 'Kobeni Higashiyama', emoji: '😰', hp: 115, mana: 70, ataque: 12, defesa: 7, critico: 10, habilidade: 'Fuga em Pânico', hab: { tipo: 'esquiva', valor: 8, desc: 'O pânico da Kobeni vira reflexo: 8% de chance de desviar de qualquer golpe.' }, raridade: 'comum' },
  'csm-power': { nome: 'Power', emoji: '🩸', hp: 135, mana: 80, ataque: 18, defesa: 8, critico: 15, habilidade: 'Lanças de Sangue', hab: { tipo: 'dano', valor: 12, desc: 'Power molda o próprio sangue em lanças: +12% de dano contra chefes e nas ondas.', extra: { tipo: 'critico', valor: 5 } }, raridade: 'raro' },
  'csm-aki': { nome: 'Aki Hayakawa', emoji: '🦊', hp: 145, mana: 90, ataque: 21, defesa: 10, critico: 18, habilidade: 'Prego da Maldição', hab: { tipo: 'execucao', valor: 20, limiar: 30, desc: 'O prego do Demônio da Maldição cobra seu preço: +20% de dano quando o chefe está abaixo de 30% de HP.', extra: { tipo: 'dano', valor: 8 } }, raridade: 'epico' },
  'csm-denji': { nome: 'Denji — Homem Motosserra', emoji: '🪚', hp: 155, mana: 100, ataque: 22, defesa: 11, critico: 20, habilidade: 'Coração de Pochita', hab: { tipo: 'regen', valor: 12, desc: 'O coração de Pochita ruge no peito: regenera 12 de HP por rodada bebendo o sangue da batalha.', extra: { tipo: 'dano', valor: 10 } }, raridade: 'lendario' },
  // 🎌 Classes de Jujutsu Kaisen — só por rolagem, como as outras.
  'jjk-megumi': { nome: 'Megumi Fushiguro', emoji: '🐺', hp: 125, mana: 90, ataque: 16, defesa: 9, critico: 13, habilidade: 'Dez Sombras', hab: { tipo: 'esquiva', valor: 12, desc: 'Megumi some nas próprias sombras: 12% de chance de desviar de qualquer golpe.' }, raridade: 'incomum' },
  'jjk-yuji': { nome: 'Yuji Itadori', emoji: '👊', hp: 148, mana: 85, ataque: 21, defesa: 11, critico: 18, habilidade: 'Punho Divergente', hab: { tipo: 'dano', valor: 16, desc: 'O impacto atrasado do Punho Divergente acerta duas vezes: +16% de dano contra chefes e nas ondas.', extra: { tipo: 'regen', valor: 6 } }, raridade: 'epico' },
  'jjk-sukuna': { nome: 'Ryomen Sukuna', emoji: '👹', hp: 158, mana: 120, ataque: 23, defesa: 12, critico: 21, habilidade: 'Cortar e Desmantelar', hab: { tipo: 'dano', valor: 20, desc: 'As lâminas invisíveis do Rei das Maldições fatiam tudo: +20% de dano contra chefes e nas ondas.', extra: { tipo: 'critico', valor: 8 } }, raridade: 'lendario' },
  'jjk-gojo': { nome: 'Satoru Gojo', emoji: '🌀', hp: 164, mana: 140, ataque: 23, defesa: 12, critico: 20, habilidade: 'Ilimitado: Vazio Roxo', hab: { tipo: 'esquiva', valor: 32, desc: 'Nada alcança Gojo: o Ilimitado desacelera qualquer golpe a zero, com 32% de chance de desviar de tudo, e o Vazio Roxo apaga o que sobra.', extra: { tipo: 'dano', valor: 15 } }, raridade: 'mitico' },
  // 🎌 Classes de Re:Zero — só por rolagem, como as outras.
  'rezero-subaru': { nome: 'Subaru Natsuki', emoji: '⏳', hp: 110, mana: 60, ataque: 11, defesa: 6, critico: 8, habilidade: 'Retorno pela Morte', hab: { tipo: 'anulacursed', valor: 10, desc: 'Toda vez que o destino aperta, o tempo volta um passo: 10% de chance de anular um efeito cursed.', extra: { tipo: 'regen', valor: 3 } }, raridade: 'comum' },
  'rezero-rem': { nome: 'Rem', emoji: '💙', hp: 132, mana: 95, ataque: 18, defesa: 9, critico: 15, habilidade: 'Fúria Oni', hab: { tipo: 'dano', valor: 12, desc: 'O chifre da Rem brilha e a maça de ferro gira sem piedade: +12% de dano contra chefes e nas ondas.', extra: { tipo: 'regen', valor: 5 } }, raridade: 'raro' },
  'rezero-emilia': { nome: 'Emilia', emoji: '❄️', hp: 140, mana: 120, ataque: 20, defesa: 10, critico: 17, habilidade: 'Espírito do Gelo', hab: { tipo: 'reducao', valor: 16, desc: 'Um véu de gelo de Puck envolve Emilia: reduz em 16% todo o dano sofrido.', extra: { tipo: 'critico', valor: 6 } }, raridade: 'epico' },
  'rezero-reinhard': { nome: 'Reinhard van Astrea', emoji: '⚔️', hp: 160, mana: 110, ataque: 23, defesa: 12, critico: 20, habilidade: 'Bênçãos do Mundo', hab: { tipo: 'reducao', valor: 22, desc: 'O mundo ama Reinhard e o protege de tudo: reduz em 22% todo o dano sofrido.', extra: { tipo: 'esquiva', valor: 12 } }, raridade: 'lendario' },
  // 🎌 Classes de Made in Abyss — só por rolagem, como as outras.
  'abyss-riko': { nome: 'Riko', emoji: '🎒', hp: 108, mana: 65, ataque: 11, defesa: 6, critico: 9, habilidade: 'Olhos de Exploradora', hab: { tipo: 'enigma', valor: 10, desc: 'A curiosidade da Riko decifra qualquer relíquia: +10% de prêmio nos enigmas.' }, raridade: 'comum' },
  'abyss-reg': { nome: 'Reg', emoji: '🤖', hp: 130, mana: 80, ataque: 16, defesa: 10, critico: 12, habilidade: 'Braços Extensíveis', hab: { tipo: 'dano', valor: 11, desc: 'Os braços de metal do Reg alcançam o que ninguém alcança: +11% de dano contra chefes e nas ondas.', extra: { tipo: 'esquiva', valor: 6 } }, raridade: 'incomum' },
  'abyss-nanachi': { nome: 'Nanachi', emoji: '🐰', hp: 128, mana: 100, ataque: 17, defesa: 9, critico: 16, habilidade: 'Leitura do Campo de Força', hab: { tipo: 'regen', valor: 9, desc: 'Nanachi enxerga o fluxo do abismo e trata feridas como ninguém: regenera 9 de HP por rodada.', extra: { tipo: 'enigma', valor: 8 } }, raridade: 'raro' },
  'abyss-bondrewd': { nome: 'Bondrewd', emoji: '🎭', hp: 150, mana: 125, ataque: 21, defesa: 12, critico: 18, habilidade: 'Bênção do Amanhecer', hab: { tipo: 'anulacursed', valor: 25, desc: 'Bondrewd desviou a maldição do abismo para outros corpos: 25% de chance de anular um efeito cursed.', extra: { tipo: 'dano', valor: 10 } }, raridade: 'epico' },
  // 🎌 Classes de Tokyo Ghoul — só por rolagem, como as outras.
  'tg-hide': { nome: 'Hideyoshi Nagachika', emoji: '🌻', hp: 115, mana: 70, ataque: 12, defesa: 7, critico: 10, habilidade: 'Sorriso que Desarma', hab: { tipo: 'esquiva', valor: 8, desc: 'O Hide percebe o perigo antes de todo mundo e sai da frente rindo: +8% de esquiva.' }, raridade: 'comum' },
  'tg-touka': { nome: 'Touka Kirishima', emoji: '🐰', hp: 125, mana: 80, ataque: 16, defesa: 9, critico: 13, habilidade: 'Kagune Ukaku', hab: { tipo: 'dano', valor: 12, desc: 'As asas de cristal da Touka disparam uma chuva de projéteis: +12% de dano contra chefes e nas ondas.', extra: { tipo: 'critico', valor: 5 } }, raridade: 'incomum' },
  'tg-juuzou': { nome: 'Juuzou Suzuya', emoji: '🧵', hp: 135, mana: 85, ataque: 18, defesa: 8, critico: 17, habilidade: 'Dança das Foicezinhas', hab: { tipo: 'critico', valor: 13, desc: 'O Juuzou gira as quinques rindo, sem medo de nada: +13% de chance de crítico.', extra: { tipo: 'esquiva', valor: 6 } }, raridade: 'raro' },
  'tg-kaneki': { nome: 'Ken Kaneki', emoji: '☕', hp: 145, mana: 100, ataque: 21, defesa: 10, critico: 18, habilidade: 'Um Olho Ghoul', hab: { tipo: 'regen', valor: 10, desc: 'O corpo meio-ghoul do Kaneki se costura sozinho a cada rodada: regenera 10 HP por rodada.', extra: { tipo: 'dano', valor: 10 } }, raridade: 'epico' },
  // 🎌 Classes de Parasyte — só por rolagem, como as outras.
  'par-shinichi-sem-migi': { nome: 'Shinichi Izumi (sem Migi)', emoji: '🎧', hp: 110, mana: 55, ataque: 11, defesa: 7, critico: 9, habilidade: 'Garoto Comum', hab: { tipo: 'esquiva', valor: 6, desc: 'Sem parasita nenhum, o Shinichi só tem reflexo de adolescente assustado: +6% de esquiva.' }, raridade: 'comum' },
  'par-kana': { nome: 'Kana Kimishima', emoji: '📡', hp: 120, mana: 75, ataque: 15, defesa: 8, critico: 12, habilidade: 'Sentido Parasita', hab: { tipo: 'critico', valor: 9, desc: 'A Kana sente a presença dos parasitas antes de vê-los e mira no ponto certo: +9% de chance de crítico.', extra: { tipo: 'esquiva', valor: 5 } }, raridade: 'incomum' },
  'par-reiko': { nome: 'Reiko Tamura', emoji: '🧬', hp: 138, mana: 110, ataque: 19, defesa: 10, critico: 15, habilidade: 'Experimento Materno', hab: { tipo: 'regen', valor: 8, desc: 'A Reiko estudou o próprio corpo até aprender a se remendar: regenera 8 HP por rodada.', extra: { tipo: 'reducao', valor: 8 } }, raridade: 'raro' },
  'par-shinichi-migi': { nome: 'Shinichi + Migi', emoji: '✋', hp: 148, mana: 105, ataque: 22, defesa: 11, critico: 19, habilidade: 'Mão Direita Viva', hab: { tipo: 'reflexao', valor: 16, desc: 'O Migi intercepta o golpe e devolve a lâmina no mesmo movimento: reflete 16% do dano sofrido.', extra: { tipo: 'critico', valor: 8 } }, raridade: 'epico' },
  // 🎌 Classes de Hellsing — só por rolagem, como as outras.
  'hel-seras': { nome: 'Seras Victoria (iniciante)', emoji: '👮', hp: 128, mana: 70, ataque: 16, defesa: 9, critico: 12, habilidade: 'Sangue de Draculina', hab: { tipo: 'regen', valor: 7, desc: 'A Seras ainda está aprendendo a ser vampira, mas o corpo já se fecha sozinho: regenera 7 HP por rodada.' }, raridade: 'incomum' },
  'hel-walter': { nome: 'Walter C. Dornez', emoji: '🧤', hp: 132, mana: 90, ataque: 19, defesa: 8, critico: 17, habilidade: 'Fios do Anjo da Morte', hab: { tipo: 'dano', valor: 15, desc: 'Os fios do Walter cortam antes de serem vistos: +15% de dano contra chefes e nas ondas.', extra: { tipo: 'critico', valor: 6 } }, raridade: 'raro' },
  'hel-anderson': { nome: 'Alexander Anderson', emoji: '✝️', hp: 150, mana: 95, ataque: 21, defesa: 12, critico: 16, habilidade: 'Regenerador do Vaticano', hab: { tipo: 'regen', valor: 11, desc: 'O corpo abençoado do Anderson se reconstrói rezando: regenera 11 HP por rodada.', extra: { tipo: 'dano', valor: 12 } }, raridade: 'epico' },
  'hel-alucard': { nome: 'Alucard', emoji: '🩸', hp: 162, mana: 140, ataque: 23, defesa: 12, critico: 19, habilidade: 'Vidas Sem Fim', hab: { tipo: 'regen', valor: 14, desc: 'O Alucard carrega milhões de vidas roubadas e gasta uma a cada ferida: regenera 14 HP por rodada.', extra: { tipo: 'reflexao', valor: 12 } }, raridade: 'mitico' },
  // 🎌 Classes de Berserk — só por rolagem, como as outras.
  'ber-casca': { nome: 'Casca', emoji: '🗡️', hp: 130, mana: 60, ataque: 17, defesa: 10, critico: 13, habilidade: 'Comandante do Bando do Falcão', hab: { tipo: 'esquiva', valor: 10, desc: 'A Casca dança entre as lâminas como quem comanda o campo inteiro: +10% de esquiva.', extra: { tipo: 'critico', valor: 6 } }, raridade: 'incomum' },
  'ber-schierke': { nome: 'Schierke', emoji: '🧙', hp: 122, mana: 130, ataque: 18, defesa: 8, critico: 14, habilidade: 'Magia dos Espíritos', hab: { tipo: 'reducao', valor: 14, desc: 'Os espíritos elementais da Schierke amortecem o golpe antes dele chegar: -14% de dano sofrido.', extra: { tipo: 'regen', valor: 6 } }, raridade: 'raro' },
  'ber-griffith': { nome: 'Griffith (humano)', emoji: '🦅', hp: 140, mana: 110, ataque: 20, defesa: 11, critico: 18, habilidade: 'Sonho do Reino', hab: { tipo: 'lendaria', valor: 5, desc: 'A estrela do Griffith atrai o destino e as coisas raras do mundo: +5% de chance de anomalia lendária.', extra: { tipo: 'critico', valor: 8 } }, raridade: 'epico' },
  'ber-guts': { nome: 'Guts, o Espadachim Negro', emoji: '⚔️', hp: 158, mana: 70, ataque: 23, defesa: 11, critico: 20, habilidade: 'Fúria do Marcado', hab: { tipo: 'execucao', valor: 32, limiar: 30, desc: 'Quando o chefe está abaixo de 30% de HP, o Guts não negocia: +32% de dano pra terminar o serviço.', extra: { tipo: 'reducao', valor: 12 } }, raridade: 'lendario' },
  // 🎌 Classes de Claymore — só por rolagem, como as outras.
  'clay-raki': { nome: 'Raki, o Companheiro Leal', emoji: '🗡️', hp: 116, mana: 58, ataque: 12, defesa: 7, critico: 10, habilidade: 'Coragem Teimosa', hab: { tipo: 'regen', valor: 6, desc: 'Mesmo sem ser um Claymore, Raki se recusa a cair: regenera 6 de HP por rodada.' }, raridade: 'comum' },
  'clay-helen': { nome: 'Helen, a Lâmina Elástica', emoji: '⚔️', hp: 126, mana: 72, ataque: 15, defesa: 8, critico: 14, habilidade: 'Braços Serpenteantes', hab: { tipo: 'critico', valor: 12, desc: 'Os braços de Helen se esticam como chicotes imprevisíveis: +12% de chance de crítico.' }, raridade: 'incomum' },
  'clay-miria': { nome: 'Miria, a Fantasma', emoji: '👻', hp: 136, mana: 84, ataque: 18, defesa: 9, critico: 16, habilidade: 'Miragem Fantasma', hab: { tipo: 'esquiva', valor: 18, desc: 'Miria some e reaparece atrás do inimigo deixando só um vulto: 18% de chance de esquiva.', extra: { tipo: 'critico', valor: 5 } }, raridade: 'raro' },
  'clay-clare': { nome: 'Clare, a Meio-Despertada', emoji: '🌙', hp: 148, mana: 92, ataque: 21, defesa: 10, critico: 19, habilidade: 'Despertar Parcial', hab: { tipo: 'execucao', valor: 24, limiar: 35, desc: 'Com o corpo à beira do despertar, Clare acelera o golpe final: +24% de dano contra chefes com 35% ou menos de HP.', extra: { tipo: 'dano', valor: 8 } }, raridade: 'epico' },
  // 🎌 Classes de Devilman Crybaby — só por rolagem, como as outras.
  'devil-miki': { nome: 'Miki Makimura, a Luz da Casa', emoji: '🌻', hp: 110, mana: 70, ataque: 11, defesa: 7, critico: 10, habilidade: 'Coração que Acolhe', hab: { tipo: 'regen', valor: 7, desc: 'A bondade de Miki mantém todos de pé: regenera 7 de HP por rodada.' }, raridade: 'comum' },
  'devil-miko': { nome: 'Miko, a Corredora Faminta', emoji: '🏃‍♀️', hp: 122, mana: 76, ataque: 15, defesa: 8, critico: 14, habilidade: 'Fome de Vencer', hab: { tipo: 'esquiva', valor: 14, desc: 'Miko corre como se a própria sombra a perseguisse: 14% de chance de esquiva.', extra: { tipo: 'critico', valor: 4 } }, raridade: 'incomum' },
  'devil-ryo': { nome: 'Ryo Asuka, o Profeta Frio', emoji: '🕊️', hp: 132, mana: 104, ataque: 18, defesa: 9, critico: 15, habilidade: 'Plano Sem Piedade', hab: { tipo: 'enigma', valor: 18, desc: 'Ryo enxerga o tabuleiro inteiro antes de qualquer um: +18% de prêmio em enigmas.', extra: { tipo: 'critico', valor: 5 } }, raridade: 'raro' },
  'devil-akira': { nome: 'Akira Fudo, o Devilman', emoji: '😈', hp: 161, mana: 110, ataque: 23, defesa: 11, critico: 19, habilidade: 'Coração Humano, Corpo de Demônio', hab: { tipo: 'dano', valor: 25, desc: 'Akira chora pelos outros e luta como um demônio por eles: +25% de dano contra chefes e nas ondas.', extra: { tipo: 'regen', valor: 8 } }, raridade: 'mitico' },
  // 🎌 Classes de The Promised Neverland — só por rolagem, como as outras.
  'neverland-emma': { nome: 'Emma, a Promessa Viva', emoji: '🌻', hp: 114, mana: 74, ataque: 12, defesa: 7, critico: 11, habilidade: 'Ninguém Fica para Trás', hab: { tipo: 'esquiva', valor: 10, desc: 'Emma corre, pula e escala como se o muro fosse só um detalhe: 10% de chance de esquiva.' }, raridade: 'comum' },
  'neverland-norman': { nome: 'Norman, o Estrategista', emoji: '♟️', hp: 120, mana: 96, ataque: 14, defesa: 8, critico: 13, habilidade: 'Plano em Silêncio', hab: { tipo: 'enigma', valor: 14, desc: 'Norman já resolveu o problema três passos antes de você perceber: +14% de prêmio em enigmas.', extra: { tipo: 'esquiva', valor: 4 } }, raridade: 'incomum' },
  'neverland-ray': { nome: 'Ray, o Olho que Tudo Vê', emoji: '📚', hp: 130, mana: 90, ataque: 17, defesa: 9, critico: 16, habilidade: 'Seis Anos de Segredo', hab: { tipo: 'critico', valor: 16, desc: 'Ray guardou o segredo por anos esperando o momento exato: +16% de chance de crítico.', extra: { tipo: 'enigma', valor: 6 } }, raridade: 'raro' },
  'neverland-mujika': { nome: 'Mujika, a Sangue Amaldiçoado', emoji: '🦋', hp: 142, mana: 108, ataque: 20, defesa: 10, critico: 17, habilidade: 'Sangue que Liberta', hab: { tipo: 'anulacursed', valor: 26, desc: 'O sangue de Mujika quebra a maldição que prende os demônios: 26% de chance de anular um cursed.', extra: { tipo: 'regen', valor: 6 } }, raridade: 'epico' },
  // 🎌 Classes de Another — só por rolagem, como as outras.
  'another-mei': { nome: 'Mei Misaki, a Garota do Tapa-Olho', emoji: '👁️', hp: 108, mana: 86, ataque: 11, defesa: 6, critico: 12, habilidade: 'Olho que Vê a Morte', hab: { tipo: 'enigma', valor: 10, desc: 'O olho de boneca de Mei enxerga o que ninguém deveria ver: +10% de prêmio em enigmas.' }, raridade: 'comum' },
  'another-kouichi': { nome: 'Kouichi Sakakibara, o Transferido', emoji: '🎒', hp: 120, mana: 72, ataque: 14, defesa: 8, critico: 12, habilidade: 'Perguntas Proibidas', hab: { tipo: 'esquiva', valor: 12, desc: 'Kouichi chegou no meio do ano e já aprendeu a desviar do que a turma não conta: 12% de chance de esquiva.', extra: { tipo: 'enigma', valor: 5 } }, raridade: 'incomum' },
  'another-izumi': { nome: 'Izumi Akazawa, a Chefe de Contramedidas', emoji: '📋', hp: 132, mana: 82, ataque: 17, defesa: 9, critico: 15, habilidade: 'Contramedidas da Turma', hab: { tipo: 'reducao', valor: 16, desc: 'Izumi organiza a turma para sobreviver ao ano amaldiçoado: -16% de dano sofrido.', extra: { tipo: 'esquiva', valor: 5 } }, raridade: 'raro' },
  'another-misaki-fujioka': { nome: 'Misaki Fujioka, a Outra', emoji: '🪆', hp: 144, mana: 102, ataque: 20, defesa: 9, critico: 18, habilidade: 'Presença que Não Deveria Existir', hab: { tipo: 'reflexao', valor: 22, desc: 'Quem encara a \'outra\' sente a maldição olhar de volta: devolve 22% do dano sofrido.', extra: { tipo: 'anulacursed', valor: 10 } }, raridade: 'epico' },
  // 🎌 Classes de Tensei Shitara Slime — só por rolagem, como as outras.
  'slime-gobta': { nome: 'Gobta, o Hobgoblin', emoji: '🐺', hp: 115, mana: 70, ataque: 12, defesa: 7, critico: 10, habilidade: 'Sorte do Hobgoblin', hab: { tipo: 'esquiva', valor: 8, desc: '8% de chance de desviar do golpe do chefe: Gobta tropeça, rola e some da frente do golpe rindo sem entender como escapou.' }, raridade: 'comum' },
  'slime-shion': { nome: 'Shion, a Secretária Oni', emoji: '💜', hp: 128, mana: 80, ataque: 16, defesa: 9, critico: 13, habilidade: 'Cozinheira Mestra', hab: { tipo: 'dano', valor: 12, desc: '+12% de dano contra chefes e nas ondas: a espada de Shion corta com a mesma violência com que ela tenta cozinhar.' }, raridade: 'incomum' },
  'slime-benimaru': { nome: 'Benimaru, o Samurai Oni', emoji: '🔥', hp: 144, mana: 110, ataque: 21, defesa: 10, critico: 17, habilidade: 'Chama Negra', hab: { tipo: 'dano', valor: 18, desc: '+18% de dano contra chefes e nas ondas e +8% de crítico: Benimaru envolve a katana em chamas negras que devoram até a sombra do chefe.', extra: { tipo: 'critico', valor: 8 } }, raridade: 'epico' },
  'slime-rimuru-tempest': { nome: 'Rimuru Tempest, o Lorde Demônio', emoji: '🩵', hp: 162, mana: 160, ataque: 23, defesa: 12, critico: 20, habilidade: 'Predador e Raphael', hab: { tipo: 'anulacursed', valor: 85, desc: '85% de chance de anular um efeito cursed e prêmio de enigma +18%: Raphael analisa a maldição em milissegundos e Rimuru a devora com o Predador antes que ela encoste.', extra: { tipo: 'enigma', valor: 18 } }, raridade: 'mitico' },
  // 🎌 Classes de Overlord — só por rolagem, como as outras.
  'ovl-sebas-tian': { nome: 'Sebas Tian, o Mordomo', emoji: '🎩', hp: 126, mana: 75, ataque: 15, defesa: 10, critico: 12, habilidade: 'Punho do Mordomo', hab: { tipo: 'reducao', valor: 10, desc: 'Sofre 10% menos dano do chefe: Sebas desvia o golpe com a elegância de quem serve chá, sem derramar uma gota.' }, raridade: 'incomum' },
  'ovl-cocytus': { nome: 'Cocytus, o Guardião do Gelo', emoji: '🦗', hp: 142, mana: 85, ataque: 19, defesa: 11, critico: 14, habilidade: 'Aura Congelante', hab: { tipo: 'reducao', valor: 14, desc: 'Sofre 14% menos dano do chefe e +8% de dano: o frio absoluto de Cocytus congela o golpe do chefe no ar antes de te alcançar.', extra: { tipo: 'dano', valor: 8 } }, raridade: 'raro' },
  'ovl-albedo': { nome: 'Albedo, a Supervisora', emoji: '🖤', hp: 150, mana: 115, ataque: 21, defesa: 12, critico: 16, habilidade: 'Armadura de Hermes Trismegisto', hab: { tipo: 'reflexao', valor: 16, desc: 'Reflete 16% do dano recebido de volta no inimigo (chefe e ondas): a armadura negra de Albedo devolve o golpe do chefe com o mesmo ódio que ela guarda por quem ameaça Nazarick.' }, raridade: 'epico' },
  'ovl-ainz-ooal-gown': { nome: 'Ainz Ooal Gown, o Rei Feiticeiro', emoji: '💀', hp: 163, mana: 180, ataque: 23, defesa: 12, critico: 19, habilidade: 'Magia da Morte Suprema', hab: { tipo: 'dano', valor: 24, desc: '+24% de dano contra chefes e nas ondas e regenera 10 de HP por rodada: Ainz ergue a mão esquelética e a magia de morte de Nazarick apaga um pedaço do chefe da existência.', extra: { tipo: 'regen', valor: 10 } }, raridade: 'mitico' },
  // 🎌 Classes de Nanatsu no Taizai — só por rolagem, como as outras.
  'nanatsu-elizabeth': { nome: 'Elizabeth Liones', emoji: '🕊️', hp: 112, mana: 110, ataque: 12, defesa: 7, critico: 9, habilidade: 'Cura da Deusa', hab: { tipo: 'regen', valor: 8, desc: 'A luz de Elizabeth fecha feridas sem deixar cicatriz: regenera 8 de HP por rodada.' }, raridade: 'comum' },
  'nanatsu-ban': { nome: 'Ban, o Pecado da Ganância', emoji: '🦊', hp: 140, mana: 80, ataque: 18, defesa: 9, critico: 15, habilidade: 'Imortalidade e Snatch', hab: { tipo: 'regen', valor: 10, desc: 'Ban rouba força do chefe e o corpo imortal se refaz: regenera 10 de HP por rodada e +8% de dano.', extra: { tipo: 'dano', valor: 8 } }, raridade: 'raro' },
  'nanatsu-king': { nome: 'King, o Pecado da Preguiça', emoji: '🧚', hp: 132, mana: 135, ataque: 20, defesa: 9, critico: 17, habilidade: 'Chastiefol, a Lança Espiritual', hab: { tipo: 'dano', valor: 17, desc: 'A lança sagrada muda de forma a cada golpe: +17% de dano contra chefes e nas ondas.', extra: { tipo: 'esquiva', valor: 10 } }, raridade: 'epico' },
  'nanatsu-escanor': { nome: 'Escanor, o Pecado do Orgulho', emoji: '☀️', hp: 158, mana: 90, ataque: 23, defesa: 12, critico: 18, habilidade: 'Sunshine — Quem Decidiu Isso?', hab: { tipo: 'dano', valor: 24, desc: 'Ao meio-dia, Escanor é o mais forte de todos: +24% de dano contra chefes e nas ondas.', extra: { tipo: 'reducao', valor: 8 } }, raridade: 'lendario' },
  'nanatsu-meliodas': { nome: 'Meliodas, o Pecado da Ira', emoji: '🐉', hp: 163, mana: 120, ataque: 23, defesa: 12, critico: 20, habilidade: 'Full Counter', hab: { tipo: 'reflexao', valor: 35, desc: 'Meliodas devolve qualquer ataque com o dobro da força: reflete 35% do dano sofrido e +12% de dano.', extra: { tipo: 'dano', valor: 12 } }, raridade: 'mitico' },
  // 🍥 Classes de Naruto Shippuden — só por rolagem, como as outras.
  'naruto-sakura': { nome: 'Sakura Haruno', emoji: '🌸', hp: 118, mana: 95, ataque: 12, defesa: 8, critico: 10, habilidade: 'Ninjutsu Médico e Força Bruta', hab: { tipo: 'regen', valor: 8, desc: 'A aluna da Tsunade fecha as próprias feridas no meio da luta e ainda quebra o chão com um soco: regenera 8 de HP por rodada.' }, raridade: 'comum' },
  'naruto-kakashi': { nome: 'Kakashi Hatake, o Ninja Copiador', emoji: '📖', hp: 126, mana: 105, ataque: 16, defesa: 8, critico: 15, habilidade: 'Sharingan Copiador', hab: { tipo: 'esquiva', valor: 14, desc: 'Kakashi lê o golpe antes dele acontecer e copia o seu movimento: 14% de chance de desviar de qualquer ataque e +5% de crítico.', extra: { tipo: 'critico', valor: 5 } }, raridade: 'incomum' },
  'naruto-sasuke': { nome: 'Sasuke Uchiha', emoji: '⚡', hp: 138, mana: 110, ataque: 19, defesa: 9, critico: 18, habilidade: 'Chidori e Sharingan', hab: { tipo: 'dano', valor: 15, desc: 'O Chidori canta como mil pássaros e o Sharingan marca o ponto exato: +15% de dano contra chefes e nas ondas e +6% de crítico.', extra: { tipo: 'critico', valor: 6 } }, raridade: 'raro' },
  'naruto-itachi': { nome: 'Itachi Uchiha', emoji: '🐦‍⬛', hp: 142, mana: 135, ataque: 21, defesa: 10, critico: 19, habilidade: 'Tsukuyomi e Corvos', hab: { tipo: 'esquiva', valor: 18, desc: 'Você acerta um corvo, uma ilusão, o nada — Itachi já estava atrás de você: 18% de chance de desviar de qualquer golpe e +8% de crítico.', extra: { tipo: 'critico', valor: 8 } }, raridade: 'epico' },
  'naruto-naruto': { nome: 'Naruto Uzumaki, Jinchuuriki da Kurama', emoji: '🍥', hp: 158, mana: 130, ataque: 22, defesa: 11, critico: 20, habilidade: 'Modo Kurama e Rasengan', hab: { tipo: 'regen', valor: 12, desc: 'O chakra da Raposa de Nove Caudas costura o corpo dele a cada rodada: regenera 12 de HP por rodada e +10% de dano contra chefes e nas ondas. Dattebayo!', extra: { tipo: 'dano', valor: 10 } }, raridade: 'lendario' },
  'naruto-madara': { nome: 'Madara Uchiha, o Fantasma dos Uchiha', emoji: '👁️', hp: 163, mana: 145, ataque: 23, defesa: 12, critico: 19, habilidade: 'Susanoo Perfeito', hab: { tipo: 'reflexao', valor: 25, desc: 'O Susanoo colossal de Madara absorve o golpe e devolve com a lâmina de chakra: reflete 25% do dano sofrido de volta no inimigo e +15% de dano contra chefes e nas ondas. Você quer dançar também?', extra: { tipo: 'dano', valor: 15 } }, raridade: 'mitico' },
  // 🌑 Classes de The Eminence in Shadow (Shadow Garden) — só por rolagem, como as outras.
  'shadow-epsilon': { nome: 'Epsilon, a Pianista', emoji: '🎹', hp: 114, mana: 90, ataque: 12, defesa: 7, critico: 10, habilidade: 'Melodia Perfeita', hab: { tipo: 'enigma', valor: 12, desc: 'Epsilon toca cada nota com precisão absoluta e a mente acompanha: +12% de prêmio em enigmas.' }, raridade: 'comum' },
  'shadow-beta': { nome: 'Beta, a Escritora', emoji: '📖', hp: 122, mana: 100, ataque: 14, defesa: 8, critico: 12, habilidade: 'Crônicas do Shadow', hab: { tipo: 'enigma', valor: 18, desc: 'Beta registra cada feito do Shadow Garden e enxerga o padrão da história antes de todo mundo: +18% de prêmio em enigmas e +4% de crítico.', extra: { tipo: 'critico', valor: 4 } }, raridade: 'incomum' },
  'shadow-zeta': { nome: 'Zeta, a Caçadora', emoji: '🐆', hp: 138, mana: 95, ataque: 19, defesa: 9, critico: 17, habilidade: 'Garras na Escuridão', hab: { tipo: 'esquiva', valor: 16, desc: 'Zeta caça sozinha nas sombras e some antes do golpe chegar: 16% de chance de desviar de qualquer ataque e +6% de crítico.', extra: { tipo: 'critico', valor: 6 } }, raridade: 'raro' },
  'shadow-gamma': { nome: 'Gamma, o Cérebro', emoji: '🧠', hp: 144, mana: 125, ataque: 20, defesa: 10, critico: 16, habilidade: 'Mente da Mitsugoshi', hab: { tipo: 'lendaria', valor: 3, desc: 'Gamma construiu um império comercial do nada e fareja oportunidade rara de longe: +3% de chance de anomalia lendária e +10% de prêmio em enigmas.', extra: { tipo: 'enigma', valor: 10 } }, raridade: 'epico' },
  'shadow-alpha': { nome: 'Alpha, a Primeira Sombra', emoji: '🌙', hp: 156, mana: 120, ataque: 22, defesa: 11, critico: 19, habilidade: 'Lâmina do Shadow Garden', hab: { tipo: 'dano', valor: 18, desc: 'Alpha lidera as Sete Sombras com a espada de slime dançando sem parar: +18% de dano contra chefes e nas ondas e 8% de chance de desviar do golpe.', extra: { tipo: 'esquiva', valor: 8 } }, raridade: 'lendario' },
  'shadow-shadow': { nome: 'Shadow, a Eminência da Sombra', emoji: '🌑', hp: 163, mana: 135, ataque: 23, defesa: 12, critico: 20, habilidade: 'I Am Atomic', hab: { tipo: 'dano', valor: 20, desc: 'Cid Kagenou viveu pra ser a eminência nas sombras: some do golpe e responde com o I Am Atomic — +20% de dano contra chefes e nas ondas e 12% de chance de desviar de qualquer ataque. Quem caça nas sombras... sou eu.', extra: { tipo: 'esquiva', valor: 12 } }, raridade: 'mitico' },
  // 🌑 Mais The Eminence in Shadow (expansão) — as Sete Sombras completas e a realeza de Midgar.
  'shadow-nu': { nome: 'Nu, a Espiã da Mitsugoshi', emoji: '🕵️‍♀️', hp: 112, mana: 95, ataque: 12, defesa: 7, critico: 13, habilidade: 'Olhos em Todo Lugar', hab: { tipo: 'esquiva', valor: 10, desc: 'Nu serve café na Mitsugoshi de dia e coleta segredos de noite: 10% de chance de desviar de qualquer ataque e +6% de prêmio em enigmas.', extra: { tipo: 'enigma', valor: 6 } }, raridade: 'comum' },
  'shadow-claire': { nome: 'Claire Kagenou, a Irmã Possuída', emoji: '🗡️', hp: 124, mana: 90, ataque: 16, defesa: 8, critico: 14, habilidade: 'Espada da Irmã Mais Velha', hab: { tipo: 'dano', valor: 10, desc: 'Claire treinou a vida toda pra proteger o irmãozinho mediano — sem saber quem ele é de noite: +10% de dano contra chefes e nas ondas e regenera 5 de HP por rodada.', extra: { tipo: 'regen', valor: 5 } }, raridade: 'incomum' },
  'shadow-eta': { nome: 'Eta, a Inventora', emoji: '🔬', hp: 130, mana: 120, ataque: 17, defesa: 9, critico: 15, habilidade: 'Laboratório do Shadow Garden', hab: { tipo: 'lendaria', valor: 2, desc: 'Eta desmonta qualquer artefato antigo pra entender como funciona — e às vezes ele volta melhor: +2% de chance de anomalia lendária e +8% de prêmio em enigmas.', extra: { tipo: 'enigma', valor: 8 } }, raridade: 'raro' },
  'shadow-alexia': { nome: 'Alexia Midgar, a Princesa Espadachim', emoji: '👑', hp: 136, mana: 95, ataque: 19, defesa: 9, critico: 18, habilidade: 'Lâmina da Academia Midgar', hab: { tipo: 'critico', valor: 12, desc: 'Alexia trocou a espada de enfeite da realeza por uma de verdade e treina até cair: +12% de chance de crítico e +6% de dano contra chefes e nas ondas.', extra: { tipo: 'dano', valor: 6 } }, raridade: 'raro' },
  'shadow-delta': { nome: 'Delta, a Fera das Sete Sombras', emoji: '🐺', hp: 148, mana: 75, ataque: 21, defesa: 10, critico: 18, habilidade: 'Instinto de Predadora', hab: { tipo: 'dano', valor: 14, desc: 'Delta não pensa, Delta caça: o faro marca a presa e as garras fazem o resto — +14% de dano contra chefes e nas ondas e 8% de chance de desviar do golpe.', extra: { tipo: 'esquiva', valor: 8 } }, raridade: 'epico' },
  'shadow-rose': { nome: 'Rose Oriana, a Caçadora Estilosa', emoji: '🌹', hp: 146, mana: 110, ataque: 20, defesa: 10, critico: 17, habilidade: 'Stylish Bandit Slayer', hab: { tipo: 'anulacursed', valor: 30, desc: 'Rose largou o trono de Oriana, curou a própria possessão e virou a caçadora de bandidos mais estilosa do reino: 30% de chance de anular um cursed e regenera 6 de HP por rodada.', extra: { tipo: 'regen', valor: 6 } }, raridade: 'epico' },
  'shadow-iris': { nome: 'Iris Midgar, a Espada do Reino', emoji: '⚔️', hp: 154, mana: 100, ataque: 22, defesa: 12, critico: 17, habilidade: 'Cavaleira Carmesim', hab: { tipo: 'dano', valor: 16, desc: 'A princesa herdeira de Midgar comanda os cavaleiros do reino de espada em punho: +16% de dano contra chefes e nas ondas e sofre 8% menos dano.', extra: { tipo: 'reducao', valor: 8 } }, raridade: 'lendario' },
  'shadow-john-smith': { nome: 'John Smith, o Banqueiro das Sombras', emoji: '🎩', hp: 152, mana: 115, ataque: 21, defesa: 11, critico: 19, habilidade: 'Colapso Econômico', hab: { tipo: 'lendaria', valor: 3, desc: 'Com uma máscara e fios de slime, John Smith quebrou o maior banco do reino numa noite só: +3% de chance de anomalia lendária e +15% de prêmio em enigmas.', extra: { tipo: 'enigma', valor: 15 } }, raridade: 'lendario' },
  // 🌿 Classes de Frieren (Sousou no Frieren) — só por rolagem, como as outras.
  // Tema do pacote: análise, enigma e quebrar maldição — forte em utilidade,
  // sem passar dos míticos de combate (Accelerator segue o topo).
  'frieren-kanne': { nome: 'Kanne, a Maga da Água', emoji: '💧', hp: 114, mana: 95, ataque: 12, defesa: 7, critico: 10, habilidade: 'Controle da Água', hab: { tipo: 'enigma', valor: 12, desc: 'Kanne molda a água com a precisão de quem estudou a vida toda pra passar no exame: +12% de prêmio em enigmas.' }, raridade: 'comum' },
  'frieren-lawine': { nome: 'Lawine, a Maga do Gelo', emoji: '🧊', hp: 124, mana: 100, ataque: 14, defesa: 8, critico: 12, habilidade: 'Muralha de Gelo', hab: { tipo: 'esquiva', valor: 12, desc: 'Lawine ergue gelo entre ela e o golpe num piscar de olhos: 12% de chance de desviar de qualquer ataque e +6% de prêmio em enigmas.', extra: { tipo: 'enigma', valor: 6 } }, raridade: 'incomum' },
  'frieren-stark': { nome: 'Stark, o Guerreiro Medroso', emoji: '🪓', hp: 140, mana: 65, ataque: 18, defesa: 10, critico: 14, habilidade: 'Coragem Tremendo', hab: { tipo: 'dano', valor: 12, desc: 'Stark treme de medo, mas nunca recua: o machado desce com tudo — +12% de dano contra chefes e nas ondas e regenera 4 de HP por rodada.', extra: { tipo: 'regen', valor: 4 } }, raridade: 'raro' },
  'frieren-fern': { nome: 'Fern, a Aprendiz da Frieren', emoji: '🦋', hp: 144, mana: 130, ataque: 20, defesa: 10, critico: 17, habilidade: 'Zoltraak Rápido', hab: { tipo: 'dano', valor: 16, desc: 'Fern conjura o Zoltraak mais rápido que qualquer mago vivo, rajada atrás de rajada sem deixar o inimigo respirar: +16% de dano contra chefes e nas ondas e +6% de crítico.', extra: { tipo: 'critico', valor: 6 } }, raridade: 'epico' },
  'frieren-flamme': { nome: 'Flamme, a Fundadora da Magia Humana', emoji: '🔥', hp: 154, mana: 140, ataque: 21, defesa: 11, critico: 17, habilidade: 'Análise da Magia Demoníaca', hab: { tipo: 'anulacursed', valor: 35, desc: 'Flamme passou a vida dissecando a magia dos demônios até criar a resposta perfeita pra ela: 35% de chance de anular efeito cursed e efeito negativo do chefe, e +15% de prêmio em enigmas.', extra: { tipo: 'enigma', valor: 15 } }, raridade: 'lendario' },
  'frieren-frieren': { nome: 'Frieren, a Maga de Mil Anos', emoji: '🌿', hp: 162, mana: 150, ataque: 23, defesa: 12, critico: 19, habilidade: 'Análise de Mil Anos', hab: { tipo: 'anulacursed', valor: 45, desc: 'Mil anos estudando magia: Frieren suprime a própria mana, lê qualquer feitiço como um livro aberto e desfaz maldição como quem desata um nó — 45% de chance de anular efeito cursed e efeito negativo do chefe, +20% de prêmio em enigmas e o Zoltraak aprimorado causa +14% de dano contra chefes e nas ondas. Pra ela, uma década de estudo é só um piscar de olhos.', extra: [{ tipo: 'enigma', valor: 20 }, { tipo: 'dano', valor: 14 }] }, raridade: 'mitico' },
  // 💫 Classes de Charlotte — poderes de adolescente, incompletos e com preço.
  // O protagonista Yuu Otosaka é o Ceifador Caolho MÍTICO (id 'ceifador',
  // lá em cima, abaixo do Accelerator em tudo) — sem classe duplicada dele.
  'charlotte-yusarin': { nome: 'Yusarin, a Idol Possuída', emoji: '🎤', hp: 114, mana: 90, ataque: 12, defesa: 7, critico: 11, habilidade: 'Show da Yusarin', hab: { tipo: 'enigma', valor: 12, desc: 'A idol que divide o corpo com a irmã falecida canta e a plateia inteira presta atenção: +12% de prêmio em enigmas.' }, raridade: 'comum' },
  'charlotte-misa': { nome: 'Misa Kurobane, a Pirocinética', emoji: '🔥', hp: 126, mana: 95, ataque: 16, defesa: 8, critico: 14, habilidade: 'Pirocinese da Misa', hab: { tipo: 'dano', valor: 10, desc: 'Misa assume o corpo da Yusa e ateia fogo em tudo que olha torto pra ela: +10% de dano contra chefes e nas ondas e +5% de crítico.', extra: { tipo: 'critico', valor: 5 } }, raridade: 'incomum' },
  'charlotte-joujirou': { nome: 'Joujirou Takajou, o Veloz', emoji: '💨', hp: 136, mana: 80, ataque: 18, defesa: 9, critico: 16, habilidade: 'Velocidade Sem Freio', hab: { tipo: 'esquiva', valor: 16, desc: 'Joujirou se move rápido demais pra parar — ele mira, dispara e torce pra não quebrar nada: 16% de chance de desviar de qualquer ataque e +6% de crítico.', extra: { tipo: 'critico', valor: 6 } }, raridade: 'raro' },
  'charlotte-nao': { nome: 'Nao Tomori, a Invisível', emoji: '📷', hp: 146, mana: 110, ataque: 20, defesa: 10, critico: 17, habilidade: 'Invisibilidade Seletiva', hab: { tipo: 'esquiva', valor: 20, desc: 'Nao some da vista de uma pessoa por vez — bem na hora do golpe: 20% de chance de desviar de qualquer ataque e +10% de dano contra chefes e nas ondas.', extra: { tipo: 'dano', valor: 10 } }, raridade: 'epico' },
  'charlotte-shunsuke': { nome: 'Shunsuke Otosaka, o Viajante do Tempo', emoji: '⏳', hp: 154, mana: 130, ataque: 21, defesa: 11, critico: 17, habilidade: 'Salto Temporal', hab: { tipo: 'anulacursed', valor: 35, desc: 'Shunsuke voltou no tempo tantas vezes que perdeu a visão salvando todo mundo: 35% de chance de anular efeito cursed e efeito negativo do chefe, e +15% de prêmio em enigmas.', extra: { tipo: 'enigma', valor: 15 } }, raridade: 'lendario' },
  // 🇧🇷 Classes de Sense Life (mangá brasileiro do Glitch Tellend) — Tributos
  // nascem do desejo positivo de quem morreu; Dívidas, do ódio e da maldição.
  // Diego mítico se adapta a tudo, mas fica abaixo do Accelerator em tudo.
  'sense-uller': { nome: 'Uller, o Irmão de Caça', emoji: '🎯', hp: 116, mana: 70, ataque: 13, defesa: 8, critico: 12, habilidade: 'Caçada Sem Tributo', hab: { tipo: 'esquiva', valor: 10, desc: 'Uller não tem Tributo nenhum — só arma convencional, mira e o irmão pra proteger: 10% de chance de desviar de qualquer ataque e +6% de prêmio em enigmas.', extra: { tipo: 'enigma', valor: 6 } }, raridade: 'comum' },
  'sense-lohan': { nome: 'Lohan, o Caçador de Recompensas', emoji: '🌾', hp: 126, mana: 85, ataque: 16, defesa: 9, critico: 15, habilidade: 'Truques do Caçador', hab: { tipo: 'critico', valor: 8, desc: 'O Tributo do Lohan nasceu de uma promessa a um parceiro que se foi: quem tenta fugir dele trava no lugar, e a foice desce sem piedade — +8% de chance de crítico e 8% de chance de desviar de qualquer ataque.', extra: { tipo: 'esquiva', valor: 8 } }, raridade: 'incomum' },
  'sense-delete': { nome: 'Delete, a Agente da CIF', emoji: '🗑️', hp: 136, mana: 115, ataque: 17, defesa: 9, critico: 15, habilidade: 'Dívida: Memories', hab: { tipo: 'anulacursed', valor: 30, desc: 'A Dívida da Delete apaga memórias de quem ouve a palavra Memories — maldição nenhuma gruda em quem o mundo já tá esquecendo: 30% de chance de anular efeito cursed e efeito negativo do chefe, e +10% de prêmio em enigmas.', extra: { tipo: 'enigma', valor: 10 } }, raridade: 'raro' },
  'sense-kaleb': { nome: 'Kaleb, o Fugitivo', emoji: '🌀', hp: 146, mana: 110, ataque: 20, defesa: 10, critico: 18, habilidade: 'Transmissão', hab: { tipo: 'esquiva', valor: 18, desc: 'O Tributo do Kaleb projeta o que ele sente pra dentro da cabeça dos outros: a rua dobra, o chão some e o golpe erra o alvo — 18% de chance de desviar de qualquer ataque e +10% de dano contra chefes e nas ondas. A cabeça dele vale uma fortuna, e ele ri disso.', extra: { tipo: 'dano', valor: 10 } }, raridade: 'epico' },
  'sense-reaver': { nome: 'Reaver, o Ladrão Perfeito', emoji: '🧤', hp: 144, mana: 100, ataque: 20, defesa: 10, critico: 17, habilidade: 'Roubo Perfeito', hab: { tipo: 'lendaria', valor: 2, desc: 'O Tributo do Reaver teleporta qualquer coisa pra mão esquerda dele — arma, carro, cofre, o que for: +2% de chance de anomalia lendária e +10% de prêmio em enigmas. Se sumiu, já tá na mão dele.', extra: { tipo: 'enigma', valor: 10 } }, raridade: 'epico' },
  'sense-noah': { nome: 'Noah, o Inquisidor', emoji: '🔭', hp: 156, mana: 105, ataque: 22, defesa: 11, critico: 18, habilidade: 'Fuzil Protetor', hab: { tipo: 'dano', valor: 16, desc: 'O Tributo do Noah é um fuzil autônomo que acorda quando a vida dele tá em risco e dispara sozinho pra protegê-lo: +16% de dano contra chefes e nas ondas e sofre 10% menos dano. Ele procura um sentido pra viver — o fuzil garante que ele continue procurando.', extra: { tipo: 'reducao', valor: 10 } }, raridade: 'lendario' },
  'sense-mortuus': { nome: 'Mortuus, a Game Over', emoji: '🎮', hp: 154, mana: 120, ataque: 21, defesa: 11, critico: 17, habilidade: 'Game Over', hab: { tipo: 'regen', valor: 8, desc: 'Quando a Mortuus morre, a consciência dela atravessa uma dimensão inversa e volta pro corpo regenerado: regenera 8 de HP por rodada e 25% de chance de anular efeito cursed e efeito negativo do chefe. Matar ela é só o começo do problema.', extra: { tipo: 'anulacursed', valor: 25 } }, raridade: 'lendario' },
  'sense-diego': { nome: 'Diego Santinely, a Resiliência Irrefreável', emoji: '🧱', hp: 163, mana: 110, ataque: 23, defesa: 12, critico: 19, habilidade: 'Resiliência Irrefreável', hab: { tipo: 'reducao', valor: 20, desc: 'O Tributo do Diego nasceu do desejo do irmão Cris: que ele passasse por cima de qualquer obstáculo. E ele passa — o corpo se adapta ao que enfrenta: sofre 20% menos dano, causa +14% de dano contra chefes e nas ondas e 20% de chance de anular efeito cursed e efeito negativo do chefe. Tiro vira resistência, distância vira velocidade. Nada para o Diego por muito tempo.', extra: [{ tipo: 'dano', valor: 14 }, { tipo: 'anulacursed', valor: 20 }] }, raridade: 'mitico' },
  // 🦇 Carmilla — classe MÍTICA original da anomalia (vampiro/sangue):
  // sangramento que escala com o ATAQUE e cura proporcional ao que sangra.
  // É o counter desenhado pro Accelerator (sangramento interno ignora
  // reflexão/redução/escudo), mas fica abaixo dele em stats e no duelo.
  carmilla: { nome: 'Carmilla, a Rainha Carmesim', emoji: '🦇', hp: 162, mana: 130, ataque: 23, defesa: 12, critico: 19, habilidade: 'Banquete de Sangue', hab: { tipo: 'sangramento', valor: 22, desc: 'A primeira vampira não morde pra matar de uma vez — ela abre a veia e deixa o banquete escorrer. Cada golpe próprio que acerta rasga o inimigo e deixa um SANGRAMENTO de 22% do seu ATAQUE por rodada, por 3 rodadas, acumulando até 3 vezes: quanto maior seu ataque (nível, arma, raça), mais ele sangra. E ela BEBE o que escorre: regenera 80% de todo o dano de sangramento que o inimigo sofre — e contra MONSTRO/BOSS ela suga 20% a mais: bebe 96% do que o bicho sangra (no PvP/arena continua 80%). Sangramento é interno — ignora escudo, redução e até a Reflexão de Vetores do Accelerator, que não tem vetor pra devolver no sangue que já tá vazando por dentro (teto de 8,5% do seu HP máximo de sangramento por rodada). O corpo dela ainda se desfaz em névoa de sangue: 10% de chance de desviar de qualquer ataque. E quanto mais a luta dura, mais o sangue ferve: ela tem uma BARRA DE FÚRIA (0-100) que enche lutando — +24 atacando, +10 quando o sangramento drena, +12 quando ela apanha, +6 em crítico e +10 defendendo — em luta típica o domínio abre já na 3ª rodada. E encurralar ela é perigoso: se ela cair pra 20% ou menos de vida, a FÚRIA DESESPERADA explode a barra direto pra 100/100 e o domínio abre na hora (1x por queda — só rearma depois que ela se recuperar pra acima de 35% de vida e cair de novo, nada de domínio infinito; defendendo ou sem mana a barra fica guardada em 100 e abre no próximo ataque com mana, e se cruzar os 20% com o domínio já aberto a fúria fica guardada pra reabrir quando ele fechar). Com a barra cheia ela abre a EXPANSÃO DE SANGUE — o domínio carmesim dela, igual expansão de domínio misturada com a Bankai de sangue da Unohana: por 3 rodadas o sangramento drena +40% (teto sobe pra 12% do HP máximo dela), ela bebe 115% do que escorre — 138% contra monstro/boss, com os +20% de sucção (mais do que escorre: o sangue fervendo volta pra ela), o sangramento acumula até 4 vezes, o golpe dela causa +10% de dano e dentro do domínio não tem esquiva nem escudo que salve da veia aberta (acerto garantido do sangramento). Abrir o domínio cobra 15% da mana máxima dela e a barra zera — luta longa de verdade abre de novo. E tem a SEDE CRESCENTE: quanto mais vida ela RECUPERA na luta, mais o ataque dela sobe — +1% de ataque pra cada 5% do HP máximo curado de verdade (sangue bebido, defender, rouba-vida, pets, raça, armadura, regeneração — cura que transborda no HP cheio não conta), acumulando até o TETO de +20% de ataque (precisa curar 100% do HP máximo pra lotar), valendo no golpe e no sangramento novo até o fim da luta — luta longa contra ela é luta perdida. Vale no chefe, nas ondas/masmorra, na dupla, no PvP, na arena e no #bater do chefe mundial (lá o domínio dá +10% de dano no golpe).', extra: [{ tipo: 'esquiva', valor: 10 }, { tipo: 'furia-sangue', valor: 100 }] }, raridade: 'mitico' },
  // 💀 Classes de Skullgirls Mobile — New Meridian, parasitas vivos e o
  // Coração de Caveira que concede um desejo e transforma a dona na Skullgirl.
  // Marie mítica fica abaixo do Accelerator em tudo (sem reflexão/redução).
  'skull-umbrella': { nome: 'Umbrella, a Princesa Faminta', emoji: '☂️', hp: 116, mana: 80, ataque: 13, defesa: 8, critico: 12, habilidade: 'Hungern Faminto', hab: { tipo: 'esquiva', valor: 10, desc: 'O guarda-chuva vivo Hungern morde, cospe bolhas e arrasta a Umbrella pra fora do perigo: 10% de chance de desviar de qualquer ataque e +6% de prêmio em enigmas. Só não deixa ele com fome.', extra: { tipo: 'enigma', valor: 6 } }, raridade: 'comum' },
  'skull-filia': { nome: 'Filia Medici', emoji: '🎀', hp: 126, mana: 90, ataque: 16, defesa: 9, critico: 15, habilidade: 'Samson, o Parasita Capilar', hab: { tipo: 'critico', valor: 8, desc: 'O cabelo da Filia é o Samson: um parasita vivo, boca e dentes escondidos nos fios, que morde junto a cada golpe — +8% de chance de crítico e 8% de chance de desviar de qualquer ataque. Ela perdeu a memória; ele lembra de tudo.', extra: { tipo: 'esquiva', valor: 8 } }, raridade: 'incomum' },
  'skull-cerebella': { nome: 'Cerebella, a Acrobata do Circo', emoji: '🎪', hp: 138, mana: 85, ataque: 18, defesa: 10, critico: 14, habilidade: 'Vice-Versa', hab: { tipo: 'dano', valor: 12, desc: 'O chapéu vivo Vice-Versa tem dois braços musculosos que levantam, giram e esmagam quem ela mandar: +12% de dano contra chefes e nas ondas e sofre 10% menos dano. O show da Cerebella nunca para.', extra: { tipo: 'reducao', valor: 10 } }, raridade: 'raro' },
  'skull-parasoul': { nome: 'Parasoul Renoir, a Princesa', emoji: '👑', hp: 146, mana: 105, ataque: 20, defesa: 10, critico: 17, habilidade: 'Krieg e os Egrets', hab: { tipo: 'dano', valor: 14, desc: 'O guarda-chuva Krieg cospe napalm vivo e os soldados Egrets cobrem a princesa de Canopy a cada ordem: +14% de dano contra chefes e nas ondas e +6% de chance de crítico. New Meridian se curva — ou queima.', extra: { tipo: 'critico', valor: 6 } }, raridade: 'epico' },
  'skull-valentine': { nome: 'Valentine, a Enfermeira Ninja', emoji: '💉', hp: 144, mana: 110, ataque: 20, defesa: 10, critico: 18, habilidade: 'Protocolo de Ressuscitação', hab: { tipo: 'regen', valor: 7, desc: 'A última das enfermeiras ninja do Laboratório Zero costura o próprio corpo no meio da luta e conhece cada veneno pelo cheiro: regenera 7 de HP por rodada e 20% de chance de anular efeito cursed e efeito negativo do chefe. O paciente sempre sai vivo. Nem sempre inteiro.', extra: { tipo: 'anulacursed', valor: 20 } }, raridade: 'epico' },
  'skull-fukua': { nome: 'Fukua, a Clone da Filia', emoji: '🖤', hp: 145, mana: 100, ataque: 20, defesa: 10, critico: 18, habilidade: 'Clones de Sombra da Shamone', hab: { tipo: 'esquiva', valor: 16, desc: 'A Fukua é o clone que o Brain Drain fez da Filia — e a Shamone, a parasita no cabelo dela, não morde: ela se DESDOBRA. Clones de sombra e de alma lutam ao lado dela, então o golpe acerta a cópia errada (16% de chance de desviar de qualquer ataque) e o clone bate junto a cada ataque (+8% de dano contra chefes e nas ondas). Ela sabe que é uma cópia. E faz questão de ser melhor que o original.', extra: { tipo: 'dano', valor: 8 } }, raridade: 'epico' },
  'skull-double': { nome: 'Double, a Freira Metamorfa', emoji: '⛪', hp: 154, mana: 125, ataque: 21, defesa: 11, critico: 17, habilidade: 'Forma Verdadeira', hab: { tipo: 'esquiva', valor: 18, desc: 'A freira sorri, a pele racha e o que sai de dentro tem bocas demais: Double se dobra em qualquer forma pra sair do golpe — 18% de chance de desviar de qualquer ataque e +10% de dano contra chefes e nas ondas. Ela serve à Trindade. E tem fome.', extra: { tipo: 'dano', valor: 10 } }, raridade: 'lendario' },
  'skull-painwheel': { nome: 'Painwheel, a Arma do Laboratório Zero', emoji: '⚙️', hp: 156, mana: 95, ataque: 22, defesa: 11, critico: 18, habilidade: 'Buer Drive', hab: { tipo: 'execucao', limiar: 30, valor: 40, desc: 'A lâmina giratória cravada nas costas da Painwheel gira mais rápido quanto mais ela sofre: inimigo com 30% ou menos de HP toma +40% de dano e +6% de chance de crítico. Ela não pediu pra virar arma — mas quem fez isso vai pagar.', extra: { tipo: 'critico', valor: 6 } }, raridade: 'lendario' },
  'skull-marie': { nome: 'Marie Korbel, a Skullgirl', emoji: '💀', hp: 162, mana: 140, ataque: 23, defesa: 12, critico: 19, habilidade: 'Coração de Caveira', hab: { tipo: 'dano', valor: 16, desc: 'Marie fez um desejo ao Coração de Caveira pra vingar quem ela amava — e o Coração cobrou virando ela a Skullgirl: esqueletos se levantam ao comando dela, +16% de dano contra chefes e nas ondas, 25% de chance de anular efeito cursed e efeito negativo do chefe e 8% de chance de desviar de qualquer ataque. Todo desejo tem preço. Ela já pagou o dela.', extra: [{ tipo: 'anulacursed', valor: 25 }, { tipo: 'esquiva', valor: 8 }] }, raridade: 'mitico' },
  // 🎮 Classes de MOBA (League of Legends / Dota 2 / Mobile Legends) — os
  // campeões mais famosos, cada um com a mecânica que fez ele ser temido:
  // gancho do Pudge, dash da Ahri, parede de vento do Yasuo, cabos da Fanny
  // e as dez magias do Invoker. Invoker mítico fica abaixo do Accelerator.
  'moba-layla': { nome: 'Layla, a Atiradora de Eruditio', emoji: '🔫', hp: 116, mana: 80, ataque: 14, defesa: 7, critico: 14, habilidade: 'Tiro de Longo Alcance', hab: { tipo: 'critico', valor: 10, desc: 'A Layla atira de tão longe que o chefe nem vê de onde veio: +10% de chance de crítico. O canhão Malefic dela atravessa a lane inteira — e a anomalia também (Mobile Legends).' }, raridade: 'comum' },
  'moba-crystal-maiden': { nome: 'Crystal Maiden, a Donzela de Gelo', emoji: '❄️', hp: 122, mana: 130, ataque: 13, defesa: 8, critico: 10, habilidade: 'Aura Arcana', hab: { tipo: 'enigma', valor: 14, desc: 'A aura arcana da Crystal Maiden devolve mana pra equipe inteira e clareia a mente: +14% de prêmio em enigmas e regenera 4 de HP por rodada. O Campo Congelante dela para qualquer um no lugar (Dota 2).', extra: { tipo: 'regen', valor: 4 } }, raridade: 'incomum' },
  'moba-pudge': { nome: 'Pudge, o Açougueiro', emoji: '🪝', hp: 144, mana: 75, ataque: 18, defesa: 10, critico: 12, habilidade: 'Gancho de Carne e Podridão', hab: { tipo: 'regen', valor: 8, desc: 'O gancho do Pudge puxa a presa pra dentro da podridão dele — e cada vítima deixa ele maior e mais difícil de matar: regenera 8 de HP por rodada e sofre 8% menos dano. Fresh meat! (Dota 2)', extra: { tipo: 'reducao', valor: 8 } }, raridade: 'raro' },
  'moba-lee-sin': { nome: 'Lee Sin, o Monge Cego', emoji: '🦶', hp: 138, mana: 85, ataque: 19, defesa: 9, critico: 16, habilidade: 'Fúria do Dragão', hab: { tipo: 'esquiva', valor: 14, desc: 'Cego, o Lee Sin enxerga pelo som e pelo instinto: voa pra cima do alvo, desvia do golpe e termina com o chute da Fúria do Dragão — 14% de chance de desviar de qualquer ataque e +6% de crítico (League of Legends).', extra: { tipo: 'critico', valor: 6 } }, raridade: 'raro' },
  'moba-ahri': { nome: 'Ahri, a Raposa de Nove Caudas', emoji: '🦊', hp: 144, mana: 120, ataque: 20, defesa: 9, critico: 17, habilidade: 'Ímpeto Espiritual e Encanto', hab: { tipo: 'esquiva', valor: 16, desc: 'A Ahri avança três vezes com o Ímpeto Espiritual, joga o Encanto e some antes da resposta: 16% de chance de desviar de qualquer ataque e +8% de dano contra chefes e nas ondas. Ninguém resiste ao charme dela (League of Legends).', extra: { tipo: 'dano', valor: 8 } }, raridade: 'epico' },
  'moba-gusion': { nome: 'Gusion, o Assassino de Adagas', emoji: '🗡️', hp: 142, mana: 105, ataque: 21, defesa: 9, critico: 19, habilidade: 'Chuva de Adagas', hab: { tipo: 'dano', valor: 14, desc: 'O Gusion joga as adagas, marca a presa e volta pra recolher todas de uma vez rasgando tudo no caminho: +14% de dano contra chefes e nas ondas e +6% de crítico. Quando você vê a primeira adaga, já era (Mobile Legends).', extra: { tipo: 'critico', valor: 6 } }, raridade: 'epico' },
  'moba-yasuo': { nome: 'Yasuo, o Imperdoável', emoji: '🌪️', hp: 154, mana: 90, ataque: 22, defesa: 11, critico: 20, habilidade: 'Parede de Vento e Último Suspiro', hab: { tipo: 'critico', valor: 14, desc: 'A Parede de Vento do Yasuo apaga projétil, magia e maldição no ar, e o Último Suspiro pune quem ousa ficar no ar perto dele: +14% de chance de crítico e 20% de chance de anular efeito cursed e efeito negativo do chefe. Hasaki! (League of Legends)', extra: { tipo: 'anulacursed', valor: 20 } }, raridade: 'lendario' },
  'moba-fanny': { nome: 'Fanny, a Dançarina dos Cabos', emoji: '🪢', hp: 152, mana: 95, ataque: 22, defesa: 10, critico: 19, habilidade: 'Cabos de Aço', hab: { tipo: 'esquiva', valor: 18, desc: 'A Fanny atravessa o mapa pendurada nos cabos de aço, girando as lâminas em volta do corpo: 18% de chance de desviar de qualquer ataque e +12% de dano contra chefes e nas ondas. Acertar ela é questão de sorte (Mobile Legends).', extra: { tipo: 'dano', valor: 12 } }, raridade: 'lendario' },
  'moba-invoker': { nome: 'Invoker, o Mago dos Dez Feitiços', emoji: '🔮', hp: 162, mana: 170, ataque: 23, defesa: 12, critico: 19, habilidade: 'Quas, Wex, Exort — Invocar', hab: { tipo: 'dano', valor: 14, desc: 'Três orbes, dez combinações, dez magias: meteoro, tornado, parede de gelo, EMP que apaga a mana do inimigo... o Invoker nunca repete o feitiço — +14% de dano contra chefes e nas ondas, 20% de chance de anular efeito cursed e efeito negativo do chefe e +12% de prêmio em enigmas. Ele já decorou tudo. Você não (Dota 2).', extra: [{ tipo: 'anulacursed', valor: 20 }, { tipo: 'enigma', valor: 12 }] }, raridade: 'mitico' },
  // 🌟 Genshin Impact (Teyvat) — pacote pedido pelo Lucas ("sistema coisas
  // do genshin impact"), depois do pity. Balanceado igual aos outros pacotes:
  // Raiden mítica fica abaixo de Accelerator/Carmilla/Necromante.
  'genshin-amber': { nome: 'Amber, a Exploradora', emoji: '🐰', hp: 116, mana: 80, ataque: 13, defesa: 7, critico: 13, habilidade: 'Baron Bunny', hab: { tipo: 'esquiva', valor: 10, desc: 'A Amber joga o Baron Bunny pra distrair o chefe e some da linha de tiro com a flecha flamejante pronta: 10% de chance de desviar de qualquer ataque e +6% de prêmio em enigmas — ninguém conhece Mondstadt como a exploradora dos Cavaleiros de Favonius (Genshin Impact).', extra: { tipo: 'enigma', valor: 6 } }, raridade: 'comum' },
  'genshin-barbara': { nome: 'Barbara, a Idol de Mondstadt', emoji: '🎤', hp: 124, mana: 110, ataque: 13, defesa: 8, critico: 11, habilidade: 'Que o Show Comece', hab: { tipo: 'regen', valor: 6, desc: 'A Barbara canta e a água Hydro fecha as feridas no ritmo da música: regenera 6 de HP por rodada e tem 10% de chance de anular efeito cursed e efeito negativo do chefe. Todo mundo em Mondstadt sai do show dela curado (Genshin Impact).', extra: { tipo: 'anulacursed', valor: 10 } }, raridade: 'incomum' },
  'genshin-fischl': { nome: 'Fischl, a Princesa da Condenação', emoji: '🦅', hp: 132, mana: 105, ataque: 18, defesa: 8, critico: 17, habilidade: 'Oz, o Corvo da Noite', hab: { tipo: 'critico', valor: 12, desc: 'A Fischl invoca o Oz, o corvo de Electro que enxerga o campo inteiro e marca o ponto fraco do chefe pra flecha dela: +12% de chance de crítico e +6% de dano contra chefes e nas ondas. A Princesa da Condenação não erra (Genshin Impact).', extra: { tipo: 'dano', valor: 6 } }, raridade: 'raro' },
  'genshin-bennett': { nome: 'Bennett, o Aventureiro Azarado', emoji: '🍀', hp: 146, mana: 95, ataque: 19, defesa: 10, critico: 15, habilidade: 'Viagem Fantástica', hab: { tipo: 'regen', valor: 7, desc: 'O Bennett finca a espada no chão e o campo de Pyro dele cura quem tá dentro e deixa o golpe mais forte — o azar dele é só pra ele, pro time ele é o melhor suporte de Teyvat: regenera 7 de HP por rodada e +8% de dano contra chefes e nas ondas. Time de Aventura, montar! (Genshin Impact)', extra: { tipo: 'dano', valor: 8 } }, raridade: 'epico' },
  'genshin-xiangling': { nome: 'Xiangling, a Chef de Liyue', emoji: '🌶️', hp: 142, mana: 100, ataque: 21, defesa: 9, critico: 17, habilidade: 'Guoba e Pyronado', hab: { tipo: 'dano', valor: 14, desc: 'A Xiangling solta o Guoba cuspindo fogo e gira a lança com o Pyronado, um tornado de chamas que tempera o chefe na brasa: +14% de dano contra chefes e nas ondas e +5% de crítico. Ingrediente secreto: o chefe (Genshin Impact).', extra: { tipo: 'critico', valor: 5 } }, raridade: 'epico' },
  'genshin-nahida': { nome: 'Nahida, a Arconte Dendro', emoji: '🌿', hp: 140, mana: 135, ataque: 19, defesa: 9, critico: 16, habilidade: 'Todos os Esquemas Sabidos', hab: { tipo: 'enigma', valor: 16, desc: 'A Nahida lê a mente do chefe como quem lê um livro da Irminsul — ela já sabe a resposta antes da pergunta: +16% de prêmio em enigmas e 15% de chance de anular efeito cursed e efeito negativo do chefe. A Arconte da Sabedoria não chuta, ela sabe (Genshin Impact).', extra: { tipo: 'anulacursed', valor: 15 } }, raridade: 'epico' },
  'genshin-hu-tao': { nome: 'Hu Tao, a Diretora da Funerária', emoji: '🦋', hp: 150, mana: 95, ataque: 23, defesa: 10, critico: 22, habilidade: 'Guia para o Além', hab: { tipo: 'execucao', limiar: 30, valor: 40, desc: 'A Hu Tao acende a borboleta de Pyro e entra no estado Paramita Papilio: quanto mais perto da morte, mais forte ela bate — inimigo com 30% ou menos de HP toma +40% de dano, e o espírito dela regenera 4 de HP por rodada. Ela já reservou seu caixão, com desconto (Genshin Impact).', extra: { tipo: 'regen', valor: 4 } }, raridade: 'lendario' },
  'genshin-xiao': { nome: 'Xiao, o Yaksha Vigilante', emoji: '👹', hp: 152, mana: 105, ataque: 23, defesa: 10, critico: 21, habilidade: 'Dança do Mal — Mergulho do Yaksha', hab: { tipo: 'esquiva', valor: 16, desc: 'O Xiao coloca a máscara do Yaksha, some no vento Anemo e despenca do céu com a lança mergulhando no chefe, uma, duas, dez vezes — o karma de dois mil anos de guerra cobra dele, mas quem paga na luta é o inimigo: 16% de chance de desviar de qualquer ataque e +14% de dano contra chefes e nas ondas. Ele não gosta de multidões. O chefe também não vai gostar dele (Genshin Impact).', extra: { tipo: 'dano', valor: 14 } }, raridade: 'lendario' },
  'genshin-zhongli': { nome: 'Zhongli, o Arconte Geo', emoji: '🪨', hp: 158, mana: 120, ataque: 20, defesa: 13, critico: 14, habilidade: 'Dominus Lapidis e Planeta do Caos', hab: { tipo: 'reducao', valor: 18, desc: 'O Zhongli levanta o pilar de pedra e o escudo de Jade dele aguenta o mundo inteiro sem rachar — e quando ele cansa, um meteoro cai do céu e petrifica tudo: sofre 18% menos dano e tem 15% de chance de anular efeito cursed e efeito negativo do chefe. Contrato é contrato (Genshin Impact).', extra: { tipo: 'anulacursed', valor: 15 } }, raridade: 'lendario' },
  'genshin-raiden': { nome: 'Raiden Shogun, a Arconte Electro', emoji: '⚡', hp: 162, mana: 150, ataque: 23, defesa: 12, critico: 20, habilidade: 'Musou no Hitotachi', hab: { tipo: 'dano', valor: 13, desc: 'A Raiden Shogun tira a espada do próprio peito e corta o espaço com o Musou no Hitotachi, o golpe que partiu uma ilha ao meio — com o Olho do Julgamento Tempestuoso marcando cada acerto: +13% de dano contra chefes e nas ondas, +8% de crítico e 10% de chance de anular efeito cursed e efeito negativo do chefe. A eternidade de Inazuma não perdoa (Genshin Impact).', extra: [{ tipo: 'critico', valor: 8 }, { tipo: 'anulacursed', valor: 10 }] }, raridade: 'mitico' },
  // 🎄 Classes de Natal — só rolam durante o evento (até 25/12). Quem rolou, fica com ela.
  'boneco-neve': { nome: 'Boneco de Neve Amaldiçoado', emoji: '⛄', hp: 125, mana: 55, ataque: 13, defesa: 9, critico: 9, habilidade: 'Coração de Carvão', hab: { tipo: 'reducao', valor: 10, desc: 'Sofre 10% menos dano do chefe.' }, raridade: 'comum', natal: true },
  rena: { nome: 'Rena Sombria', emoji: '🦌', hp: 115, mana: 75, ataque: 16, defesa: 7, critico: 13, habilidade: 'Voo da Meia-Noite', hab: { tipo: 'esquiva', valor: 15, desc: '15% de chance de desviar do golpe do chefe.' }, raridade: 'incomum', natal: true },
  arvore: { nome: 'Espírito da Árvore', emoji: '🎄', hp: 130, mana: 95, ataque: 15, defesa: 11, critico: 11, habilidade: 'Galhos que Apertam', hab: { tipo: 'dano', valor: 20, desc: '+20% de dano no chefe.' }, raridade: 'raro', natal: true },
  presente: { nome: 'Presente Vivo', emoji: '🎁', hp: 120, mana: 110, ataque: 18, defesa: 8, critico: 17, habilidade: 'Surpresa Mortal', hab: { tipo: 'lendaria', valor: 4, desc: '+4% de chance de anomalia lendária.' }, raridade: 'epico', natal: true },
  noel: { nome: 'Papai Noel Amaldiçoado', emoji: '🎅', hp: 155, mana: 90, ataque: 22, defesa: 11, critico: 16, habilidade: 'Saco Sem Fundo', hab: { tipo: 'dano', valor: 25, desc: '+25% de dano no chefe.' }, raridade: 'lendario', natal: true },
  krampus: { nome: 'Krampus', emoji: '👹', hp: 160, mana: 100, ataque: 23, defesa: 12, critico: 19, habilidade: 'Corrente do Castigo', hab: { tipo: 'execucao', limiar: 30, valor: 60, desc: 'Chefe com 30% ou menos de HP toma +60% de dano e você sofre 15% menos dano.', extra: { tipo: 'reducao', valor: 15 } }, raridade: 'mitico', natal: true },
};
// Habilidade da classe em uso: efeitos da habilidade (principal + extra(s),
// se houver — extra pode ser um efeito só ou uma lista, ex.: Accelerator).
// Tipos: esquiva (% de desviar do golpe do chefe), regen (HP por rodada no chefe),
// dano (+% de dano no chefe), reducao (-% de dano sofrido do chefe),
// execucao (chefe com HP <= limiar% toma +valor% de dano), lendaria (+% de chance de lendária),
// reflexao (devolve valor% do dano sofrido no chefe/ondas pro inimigo),
// enigma (+valor% no prêmio de enigma), anulacursed (valor% de anular efeito cursed negativo),
// critico (+valor% de chance de crítico), dominio-sombras (Necromante: valor% de
// chance dos soldados causarem +50% de dano na rodada — Domínio do Monarca),
// plunder (Ceifador Caolho: valor% de chance, ao acertar golpe, de roubar uma
// habilidade do inimigo por 3 rodadas — motor em index.js),
// sangramento (Carmilla: cada golpe próprio que acerta deixa um acúmulo de
// valor% do ATAQUE de dano por rodada por 3 rodadas, até 3 acúmulos, e ela
// regenera 80% do dano de sangramento sofrido pelo inimigo (115% no domínio;
// contra monstro/boss +20% de sucção: 96%/138%, PvP/arena fica 80%/115%) — motor em
// index.js; ignora escudo/redução/reflexão, teto de 8,5% do HP máximo dela
// por rodada), asas-negras (Accelerator: +valor% de dano SÓ contra
// chefe/monstro — PvE, não entra no PvP/arena), asas-brancas (Accelerator:
// ao cair em luta, valor% de chance de reviver 1x por luta com 50% do HP —
// motor em index.js, só com a habilidade ligada/mana ativa),
// furia-sangue (Carmilla: barra de fúria de valor pontos que enche lutando
// e no máximo abre a Expansão de Sangue por 3 rodadas; com 20% ou menos de
// vida a Fúria Desesperada enche a barra pra 100 na hora — motor em index.js).
// Ids antigos de classe que viraram outra classe (migração sem perder
// progressão): o Yuu de Charlotte virou o Ceifador Caolho (id 'ceifador').
export const ALIAS_CLASSE_RPG = { 'charlotte-yuu': 'ceifador' };
export function idClasseRpg(id) { return ALIAS_CLASSE_RPG[id] || id; }
export function efeitosHabilidadeClasse(jogador) {
  const c = CLASSES_RPG[idClasseRpg(jogador?.classe)];
  if (!c?.hab) return [];
  const ef = [{ tipo: c.hab.tipo, valor: c.hab.valor, limiar: c.hab.limiar }];
  for (const e of [].concat(c.hab.extra || [])) ef.push({ tipo: e.tipo, valor: e.valor, limiar: e.limiar });
  return ef;
}
export function bonusHabilidadeClasse(jogador, tipo) {
  return efeitosHabilidadeClasse(jogador).filter((e) => e.tipo === tipo).reduce((s, e) => s + (e.valor || 0), 0);
}
// ===== MANA DE VERDADE (pedido do Lucas em 16/12/2026: "faça ela servir") =====
// A habilidade de COMBATE da classe gasta mana por rodada de luta
// (#chefe, #ondas/#masmorra, #pvp/#arena e #bater no chefe mundial).
// Sem mana pra pagar o custo da rodada, os efeitos de combate da classe
// NÃO valem naquela rodada (dano/esquiva/redução/reflexão/regen/execução/
// soldados do Necromante/Plunder/sangramento da Carmilla/asas do
// Accelerator) — raça, pets,
// arcanas e equipamento continuam valendo, eles não são a habilidade.
// Efeitos de utilidade (enigma, lendária, anulacursed, crítico) NÃO
// gastam: são passiva fora do golpe. O custo nasce do PODER dos efeitos
// (peso por tipo) e sobe com o nível, porque a mana máxima também sobe
// (+6/nível): classe forte paga mais, classe com mana alta sustenta mais
// rodadas — é aí que o stat mana finalmente diferencia as classes.
// Regen: por rodada de luta (regenManaRodada), defendendo recupera
// +15% da mana máxima (mas a habilidade fica desligada na rodada da
// defesa), descansando/fonte na masmorra e vencendo onda/sala devolvem
// um pedaço, e fora de luta a mana volta inteira em ~30 min
// (regenerarRpg). Poção de Mana restaura 100 ou 50% da máxima (o maior).
const PESOS_CUSTO_MANA = { dano: 0.38, esquiva: 0.70, reducao: 0.35, reflexao: 0.38, regen: 0.90, execucao: 0.20, sombras: 1.10, 'dominio-sombras': 0.18, plunder: 0.35, sangramento: 1.20, 'asas-negras': 0.20, 'asas-brancas': 0.06, 'furia-sangue': 0.05 };
export function poderHabilidadeMana(jogador) {
  let poder = efeitosHabilidadeClasse(jogador)
    .reduce((soma, e) => soma + (PESOS_CUSTO_MANA[e.tipo] || 0) * (e.valor || 0), 0);
  // Esquadrão das Sombras: cada boss ativo do Necromante pesa na mana da
  // rodada (poder dele entra com desconto e teto) — exército maior drena
  // mais, sem transformar a classe numa bateria impossível de sustentar.
  if (idClasseRpg(jogador?.classe) === 'necromante' && Array.isArray(jogador?.esquadraoSombras)) {
    const nomesAtivos = new Set((Array.isArray(jogador.sombrasAtivas) ? jogador.sombrasAtivas : []).slice(0, 5));
    const poderEsquadrao = jogador.esquadraoSombras
      .filter((s) => s && nomesAtivos.has(s.nome))
      .reduce((soma, s) => soma + Math.max(0, Math.min(10, Number(s.poder) || 0)), 0);
    poder += Math.min(36, poderEsquadrao) * 0.15; // 5 ativos drenam mais que 3 (teto 24→36)
  }
  return poder;
}
// Custo de mana por rodada pra manter a habilidade da classe ligada.
// 0 = habilidade só de utilidade, não gasta nada.
export function custoManaRodada(jogador, nivel = null) {
  const poder = poderHabilidadeMana(jogador);
  if (poder <= 0) return 0;
  const nv = Math.max(1, Math.floor(nivel ?? nivelRpg(jogador?.xp || 0)));
  return Math.max(2, Math.round(poder * 0.35 * (1 + (nv - 1) * 0.045)));
}
// Mana que volta sozinha a cada rodada de luta (antes de pagar o custo
// da rodada seguinte): cresce devagar com o nível, sempre abaixo do
// custo de uma classe forte — lutar sem parar drena, defender recarrega.
export function regenManaRodada(nivel = 1) {
  return 3 + Math.floor((Math.max(1, Math.floor(nivel)) - 1) / 4);
}
export function textoHabilidadeClasse(jogador) {
  const c = CLASSES_RPG[idClasseRpg(jogador?.classe)];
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

// ---------------------------------------------------------------------------
// PITY estilo Genshin Impact no #rolarclasse (pedido do Lucas: "sistema
// igual do genshin impact", depois de perguntar quantos rolês garantem o
// Necromante — sem pity era 0,05%/rolê e NUNCA garantido).
// Mapeamento: MÍTICO = 5★, ÉPICO+ = 4★, classe em DESTAQUE = featured.
// - Mítico: base 1% até o rolê 73; SOFT PITY do rolê 74 em diante
//   (+6 pontos percentuais por rolê: 74=7%, 75=13%, ..., 89=97%);
//   HARD PITY no rolê 90 = mítico GARANTIDO. Esperado ~54 rolês/mítico
//   (antes 100), teto 90 rolês = 2.250.000 moedas.
// - Épico ou melhor: garantido a cada 10 rolês sem épico+ (o 10º força
//   épico/lendário na proporção 10:4; mítico continua podendo vir e
//   reseta os dois contadores, igual o 5★ resetar o pity de 4★).
// - Destaque: o jogador ESCOLHE uma classe mítica (#destaqueclasse).
//   Quando o mítico vem, é 50/50: metade vem a do destaque, metade vem
//   outra mítica sorteada — e aí o PRÓXIMO mítico é GARANTIDO do destaque
//   (igual perder o 50/50 no Genshin). Teto pra classe escolhida:
//   180 rolês (90+90) = 4.500.000 moedas; esperado ~81 rolês.
//   Trocar de destaque não apaga o garantido (carrega, igual banner novo).
// - Contadores persistem no registro (pityMitico/pityEpico/
//   classeDestaque/garantidoDestaque), sobrevivem a reinício/#atualizar
//   e fundem número/LID pelo lado mais recente (index.js). Contam no
//   rolê em si: ficar, jogar fora, expirar ou vir duplicada não devolve
//   pity — igual pull gasto no Genshin.
// - Destaque já possuído (em uso/guardada) ou de Natal fora da época fica
//   INDISPONÍVEL naquele mítico: vem mítica sorteada e o garantido NÃO é
//   consumido (não queima o garantido numa duplicada).
export const PITY_CLASSE = {
  miticoHard: 90, miticoSoftInicio: 74, miticoSoftPasso: 6,
  epicoHard: 10, chanceDestaque: 50,
};
// Chance (%) de mítico no PRÓXIMO rolê, dado quantos rolês já foram
// desde o último mítico (0 = acabou de vir um).
export function chanceMiticoNoRole(pityMiticoAntes = 0) {
  const antes = Math.max(0, Math.min(PITY_CLASSE.miticoHard - 1, Math.floor(Number(pityMiticoAntes) || 0)));
  const role = antes + 1;
  if (role >= PITY_CLASSE.miticoHard) return 100;
  if (role >= PITY_CLASSE.miticoSoftInicio) return 1 + PITY_CLASSE.miticoSoftPasso * (role - (PITY_CLASSE.miticoSoftInicio - 1));
  return 1;
}
export function normalizarPityClasse(jogador) {
  if (!jogador || typeof jogador !== 'object') return jogador;
  jogador.pityMitico = Math.max(0, Math.min(PITY_CLASSE.miticoHard - 1, Math.floor(Number(jogador.pityMitico) || 0)));
  jogador.pityEpico = Math.max(0, Math.min(PITY_CLASSE.epicoHard - 1, Math.floor(Number(jogador.pityEpico) || 0)));
  const destaque = idClasseRpg(jogador.classeDestaque);
  jogador.classeDestaque = CLASSES_RPG[destaque]?.raridade === 'mitico' ? destaque : null;
  jogador.garantidoDestaque = jogador.garantidoDestaque === true;
  return jogador;
}
export function textoPityClasse(jogador) {
  normalizarPityClasse(jogador);
  const destaque = jogador.classeDestaque ? CLASSES_RPG[jogador.classeDestaque] : null;
  const faltamMitico = PITY_CLASSE.miticoHard - jogador.pityMitico;
  const linhas = [
    `🌌 *Pity mítico:* ${jogador.pityMitico}/${PITY_CLASSE.miticoHard} — próximo rolê com ${chanceMiticoNoRole(jogador.pityMitico)}% de mítico${jogador.pityMitico + 1 >= PITY_CLASSE.miticoSoftInicio ? ' (SOFT PITY ativo! 🔥)' : ''}; garantido em no máximo ${faltamMitico} rolê(s)`,
    `🟣 *Pity épico+:* ${jogador.pityEpico}/${PITY_CLASSE.epicoHard} — épico ou melhor garantido em no máximo ${PITY_CLASSE.epicoHard - jogador.pityEpico} rolê(s)`,
    destaque
      ? `⭐ *Destaque:* ${destaque.emoji} *${destaque.nome}* — ${jogador.garantidoDestaque ? 'o PRÓXIMO mítico é GARANTIDO dela! 👑' : '50/50 quando o mítico vier (perder = próximo mítico garantido dela)'}`
      : '⭐ *Destaque:* nenhum — escolhe uma classe mítica com *#destaqueclasse <nome>* pra ter 50/50 nela (perder = próximo mítico garantido dela)',
  ];
  return linhas.join('\n');
}
// Rola UMA classe já aplicando e atualizando o pity do jogador (muta o
// registro; quem chama salva). aleatorio injetável pra teste/simulação.
export function rolarClasseComPity(jogador, natal = false, aleatorio = Math.random) {
  normalizarPityClasse(jogador);
  const pityMiticoAntes = jogador.pityMitico;
  const pityEpicoAntes = jogador.pityEpico;
  const chanceMitico = chanceMiticoNoRole(pityMiticoAntes);
  const poolRaridade = (rar, excluirId = null) => Object.entries(CLASSES_RPG)
    .filter(([id, c]) => c.raridade === rar && (natal || !c.natal) && id !== excluirId)
    .map(([id]) => id);
  const sortear = (pool) => pool[Math.min(pool.length - 1, Math.floor(aleatorio() * pool.length))];
  const resultado = {
    id: null, raridade: null, pityMiticoAntes, pityEpicoAntes, chanceMitico,
    softPity: pityMiticoAntes + 1 >= PITY_CLASSE.miticoSoftInicio && pityMiticoAntes + 1 < PITY_CLASSE.miticoHard,
    hardPity: pityMiticoAntes + 1 >= PITY_CLASSE.miticoHard,
    forcouEpico: false, destaqueResultado: null,
  };
  if (aleatorio() * 100 < chanceMitico) {
    // Veio MÍTICO (5★): reseta os dois pities e resolve o 50/50.
    resultado.raridade = 'mitico';
    const destaqueId = jogador.classeDestaque;
    const destaque = destaqueId ? CLASSES_RPG[destaqueId] : null;
    const jaTem = destaqueId && (idClasseRpg(jogador.classe) === destaqueId
      || (Array.isArray(jogador.classesGuardadas) && jogador.classesGuardadas.map((id) => idClasseRpg(id)).includes(destaqueId)));
    const destaqueValido = destaque && !jaTem && (natal || !destaque.natal);
    if (destaqueValido && jogador.garantidoDestaque) {
      resultado.id = destaqueId;
      resultado.destaqueResultado = 'garantido';
      jogador.garantidoDestaque = false;
    } else if (destaqueValido && aleatorio() * 100 < PITY_CLASSE.chanceDestaque) {
      resultado.id = destaqueId;
      resultado.destaqueResultado = 'venceu-5050';
    } else if (destaqueValido) {
      resultado.id = sortear(poolRaridade('mitico', destaqueId));
      resultado.destaqueResultado = 'perdeu-5050';
      jogador.garantidoDestaque = true;
    } else {
      resultado.id = sortear(poolRaridade('mitico'));
      resultado.destaqueResultado = destaqueId ? 'destaque-indisponivel' : 'sem-destaque';
    }
    jogador.pityMitico = 0;
    jogador.pityEpico = 0;
    return resultado;
  }
  // Não veio mítico: raridade entre as outras, proporcional às chances
  // base (40/30/15/10/4) — ou épico+ forçado no 10º rolê sem épico+.
  let rar;
  if (pityEpicoAntes + 1 >= PITY_CLASSE.epicoHard) {
    resultado.forcouEpico = true;
    rar = aleatorio() * 14 < 10 ? 'epico' : 'lendario';
  } else {
    const naoMiticas = CHANCES_CLASSE.filter(([nome]) => nome !== 'mitico');
    const total = naoMiticas.reduce((soma, [, chance]) => soma + chance, 0);
    let r = aleatorio() * total;
    rar = 'comum';
    for (const [nome, chance] of naoMiticas) { if (r < chance) { rar = nome; break; } r -= chance; }
  }
  resultado.raridade = rar;
  resultado.id = sortear(poolRaridade(rar));
  jogador.pityMitico = pityMiticoAntes + 1;
  jogador.pityEpico = (rar === 'epico' || rar === 'lendario') ? 0 : pityEpicoAntes + 1;
  return resultado;
}

// ---------------------------------------------------------------------------
// RAÇAS do RPG: a pessoa ESCOLHE quem ela é (demônio, vampiro, elfo...) e
// EVOLUI a raça em 4 estágios — o último estágio é uma ENTIDADE ÚNICA com
// nome próprio (Fenrir, Drácula, Lúcifer, Bahamut...); só Demônio (Rei
// Demônio, acima do Lorde Demônio) e Elfo (Rei Elfo) mantêm o título de rei. Jogador
// NOVO nasce com uma raça SORTEADA entre TODAS (ponderada por raridade) e,
// na estreia oficial (migrarRacasNascimentoRpg), quem já existia no Humano
// padrão sem ter escolhido também recebe a sua uma vez; quem já
// escolheu/trocou/evoluiu mantém. A troca de raça também é ALEATÓRIA:
// não dá pra escolher a nova raça — sorteia outra com as mesmas chances
// do nascimento (reponderadas sem a raça atual, que nunca cai). A 1ª
// troca é GRÁTIS e as seguintes custam CUSTO_TROCA_RACA_RPG (500.000
// moedas), voltando pro estágio 1 (a evolução antiga se perde). Evoluir
// pede nível + moedas
// (ESTAGIOS_RACA) e multiplica
// TODOS os bônus da raça. Bônus valem de verdade: stats no estatisticasRpg,
// dano/redução/esquiva/regen no #chefe e nas #ondas, enigma %, lendária %,
// final bom no labirinto e anulação de cursed (ganchos no index.js).
export const RACA_INICIAL_RPG = 'humano';
export const CUSTO_TROCA_RACA_RPG = 500000;
export const ESTAGIOS_RACA = [
  { nivel: 1, custo: 0, mult: 1 },
  { nivel: 10, custo: 50000, mult: 1.7 },
  { nivel: 20, custo: 200000, mult: 2.6 },
  { nivel: 35, custo: 750000, mult: 3.8 },
];
export const RACAS_RPG = {
  humano: { nome: 'Humano', emoji: '🧑', raridade: 'comum', desc: 'Equilibrado em tudo: o humano que encara a anomalia de frente.', stats: { hp: 10, mana: 10, ataque: 1, defesa: 1, critico: 2 }, bonus: { enigma: 5, finalBom: 3, lendaria: 0.5 }, estagios: ['Humano', 'Humano Desperto', 'Caçador Amaldiçoado', 'Arthur, o Herói Lendário'] },
  elfo: { nome: 'Elfo', emoji: '🧝', raridade: 'incomum', desc: 'Olhos antigos e passo leve: lê a anomalia antes dela acontecer.', stats: { hp: 0, mana: 25, ataque: 1, defesa: 0, critico: 4 }, bonus: { enigma: 10, finalBom: 5, esquiva: 5 }, estagios: ['Elfo', 'Elfo da Floresta Sombria', 'Alto Elfo', 'Rei Elfo'] },
  lobisomem: { nome: 'Lobisomem', emoji: '🐺', raridade: 'incomum', desc: 'Fúria da lua cheia: bate forte, desvia e se cura lambendo as feridas.', stats: { hp: 15, mana: 0, ataque: 2, defesa: 0, critico: 3 }, bonus: { dano: 5, esquiva: 5, regen: 2 }, estagios: ['Lobisomem', 'Lobo da Lua Cheia', 'Alfa Ancestral', 'Fenrir, o Alfa Primordial'] },
  fantasma: { nome: 'Fantasma', emoji: '👻', raridade: 'incomum', desc: 'Já morreu uma vez: o golpe atravessa, a lendária reconhece um dos seus.', stats: { hp: -10, mana: 20, ataque: 1, defesa: 0, critico: 2 }, bonus: { esquiva: 8, lendaria: 1, finalBom: 4 }, estagios: ['Fantasma', 'Espírito Vingativo', 'Ceifador Espectral', 'Thanatos, Soberano dos Mortos'] },
  orc: { nome: 'Orc', emoji: '🪓', raridade: 'incomum', desc: 'Músculo e machado: HP de sobra, pancada pesada e pele que aguenta o tranco.', stats: { hp: 25, mana: 0, ataque: 2, defesa: 2, critico: -1 }, bonus: { dano: 5, reducao: 4 }, estagios: ['Orc', 'Orc Guerreiro', 'Orc Maior', 'Grommash, o Quebra-Mundos'] },
  ghoul: { nome: 'Ghoul', emoji: '🦑', raridade: 'raro', desc: 'Fome que regenera: quanto mais apanha, mais o kagune responde.', stats: { hp: 15, mana: 0, ataque: 2, defesa: 1, critico: 3 }, bonus: { regen: 3, dano: 5 }, estagios: ['Ghoul', 'Ghoul de Um Olho', 'Kakuja', 'Centopeia, o Olho Soberano'] },
  vampiro: { nome: 'Vampiro', emoji: '🧛', raridade: 'raro', desc: 'Sangue alheio vira vida própria: regenera e some do golpe.', stats: { hp: 10, mana: 15, ataque: 2, defesa: 1, critico: 4 }, bonus: { regen: 4, esquiva: 4 }, estagios: ['Vampiro', 'Vampiro Maior', 'Nosferatu Ancestral', 'Drácula, o Lorde Eterno'] },
  kitsune: { nome: 'Kitsune', emoji: '🦊', raridade: 'raro', desc: 'Raposa de muitas caudas: esperteza pra enigma e corpo que nunca tá onde o golpe cai.', stats: { hp: 0, mana: 25, ataque: 1, defesa: 0, critico: 5 }, bonus: { enigma: 12, esquiva: 6, lendaria: 0.5 }, estagios: ['Kitsune de 1 Cauda', 'Kitsune de 3 Caudas', 'Kitsune de 6 Caudas', 'Tamamo, a de Nove Caudas'] },
  slime: { nome: 'Slime', emoji: '🩵', raridade: 'epico', desc: 'Devora a maldição antes dela encostar e o corpo absorve o resto.', stats: { hp: 25, mana: 20, ataque: 1, defesa: 2, critico: 0 }, bonus: { anulacursed: 15, reducao: 5, enigma: 5 }, estagios: ['Slime', 'Slime Desperto', 'Slime Demônio Desperto', 'Azathoth, o Devorador de Mundos'] },
  oni: { nome: 'Oni', emoji: '👹', raridade: 'epico', desc: 'Força bruta de montanha: HP de sobra e pancada que treme o chão.', stats: { hp: 30, mana: 0, ataque: 3, defesa: 1, critico: -2 }, bonus: { dano: 6, reducao: 5 }, estagios: ['Oni', 'Oni Vermelho', 'Oni da Montanha', 'Shuten, o Oni Supremo'] },
  demonio: { nome: 'Demônio', emoji: '😈', raridade: 'epico', desc: 'Poder infernal puro: dano alto e a anomalia lendária sente o cheiro de enxofre.', stats: { hp: 15, mana: 15, ataque: 3, defesa: 1, critico: 3 }, bonus: { dano: 7, lendaria: 0.5 }, passiva: { nome: 'Sangue do Rei Demônio', emoji: '👑🔥', estagioMin: 4, desc: 'PASSIVA DO ESTÁGIO 4 (Rei Demônio): IMUNE a queimadura — o efeito de ficar queimando nunca pega nele (chefe de fogo, sopro/chamas de outra raça no PvP), sem gastar Amuleto de Sal nem outra proteção; se já estiver queimando, as chamas apagam sozinhas. Dano direto de fogo ainda entra: a imunidade é ao efeito queimando, não a pancada' }, estagios: ['Demônio', 'Arquidemônio', 'Lorde Demônio', 'Rei Demônio'] },
  anjo: { nome: 'Angel', emoji: '👼', raridade: 'lendario', desc: 'Luz que não caiu: purifica a maldição, cura e o julgamento dele pesa no inimigo.', stats: { hp: 10, mana: 35, ataque: 2, defesa: 3, critico: 2 }, bonus: { lendaria: 1.5, finalBom: 6, anulacursed: 10 }, estagios: ['Angel', 'Arcanjo', 'Serafim', 'The God'] },
  'anjo-caido': { nome: 'Anjo Caído', emoji: '🪽', raridade: 'lendario', desc: 'Caiu do céu e trouxe a luz junto: a lendária e o final bom o reconhecem.', stats: { hp: 15, mana: 30, ataque: 2, defesa: 2, critico: 3 }, bonus: { lendaria: 1.5, finalBom: 6, dano: 5 }, estagios: ['Anjo Caído', 'Serafim Caído', 'Arcanjo Caído', 'Lúcifer, o Primeiro Caído'] },
  dragao: { nome: 'Dragão', emoji: '🐉', raridade: 'mitico', desc: 'Escama, garra e séculos de vida: o corpo mais duro e a pancada mais pesada. E quanto mais apanha, mais furioso fica.', stats: { hp: 30, mana: 10, ataque: 3, defesa: 3, critico: 2 }, bonus: { dano: 6, reducao: 8, finalBom: 4 }, passiva: { nome: 'Fúria Ancestral', emoji: '🐉🔥', valor: 35, rodadas: 3, desc: 'PASSIVA (vale em qualquer estágio): todo dano de verdade que você sofre acorda a fúria do dragão — seu ataque sobe +35% por 3 rodadas. Apanhar de novo renova a duração, mas NÃO acumula (teto de +35%); golpe desviado ou totalmente absorvido por escudo não acorda a fúria. Vale no #chefe, nas #ondas/#masmorra e no #pvp/#arena' }, estagios: ['Dragão Jovem', 'Dragão Adulto', 'Dragão Ancião', 'Bahamut, o Ancestral Supremo'] },
};

// Nascimento aleatório: TODAS as raças entram no sorteio, ponderadas pela
// raridade. Peso é POR RAÇA (total 200): Humano 40%; cada incomum 8%;
// cada rara 5%; cada épica 3%; cada lendária 1,5%; Dragão mítico 1%.
export const PESOS_NASCIMENTO_RACA = { comum: 80, incomum: 16, raro: 10, epico: 6, lendario: 3, mitico: 2 };
function pesoRaca(id) {
  const raca = RACAS_RPG[id];
  return raca ? (PESOS_NASCIMENTO_RACA[raca.raridade] || 0) : 0;
}
function totalPesoRacas(excluirId = null) {
  return Object.keys(RACAS_RPG).reduce((soma, id) => soma + (id === excluirId ? 0 : pesoRaca(id)), 0);
}
export function chanceNascimentoRaca(id) {
  const total = totalPesoRacas();
  return total ? (pesoRaca(id) / total) * 100 : 0;
}
// Chance de uma raça cair na TROCA saindo de `atualId`: mesmos pesos do
// nascimento, reponderados sem a raça atual (que nunca cai na troca).
export function chanceTrocaRaca(id, atualId) {
  if (!RACAS_RPG[id] || id === atualId) return 0;
  const total = totalPesoRacas(atualId);
  return total ? (pesoRaca(id) / total) * 100 : 0;
}
function sortearRacaPonderada(excluirId = null, aleatorio = Math.random) {
  const entradas = Object.keys(RACAS_RPG)
    .filter((id) => id !== excluirId)
    .map((id) => [id, pesoRaca(id)]);
  const total = entradas.reduce((soma, [, peso]) => soma + peso, 0);
  let sorteio = Math.min(0.999999999, Math.max(0, Number(aleatorio()) || 0)) * total;
  for (const [id, peso] of entradas) {
    if (sorteio < peso) return id;
    sorteio -= peso;
  }
  return entradas[entradas.length - 1][0];
}
export function sortearRacaNascimento(aleatorio = Math.random) {
  return sortearRacaPonderada(null, aleatorio);
}
// Troca aleatória: sorteia a nova raça com as chances do nascimento,
// excluindo a atual (nunca cai na mesma que a pessoa já tem).
export function sortearRacaTroca(atualId, aleatorio = Math.random) {
  return sortearRacaPonderada(RACAS_RPG[atualId] ? atualId : null, aleatorio);
}
function formatarChanceRaca(chance) {
  return `${String(Math.round(chance * 10) / 10).replace('.', ',')}%`;
}

// Habilidades temáticas da raça: cada estágio DESBLOQUEIA uma habilidade nova
// (cumulativas — no estágio 4 a pessoa tem as 4), além dos bônus que já
// multiplicam a cada evolução. Efeito real no #chefe e nas #ondas (motor em
// habilidadeRacaRodada/defesaRacaAoReceber no index.js):
// golpe/furia/execucao = dano extra (% do dano causado); dreno = cura % do
// dano causado; dot = dano por rodada no inimigo; enfraquecer = dano do
// inimigo cai nesta rodada; atordoar = inimigo perde o ataque; escudo/cura =
// % do HP máximo; atravessar = nega o golpe recebido; absorver = reduz o
// golpe recebido e cura metade do absorvido; reflexo = devolve % do golpe;
// horda = invoca demônios devotos que atacam junto por 3 rodadas (valor =
// % do HP máximo de dano por rodada, maior no estágio 4; renova, não empilha).
// chance em % por rodada (furia/execucao/dreno são condicionais, sem sorteio).
export const HABILIDADES_RACAS_RPG = {
  humano: [
    { nome: 'Determinação', emoji: '💪', tipo: 'furia', chance: 100, valor: 15, limiar: 50, desc: 'com HP abaixo de 50%, seu dano sobe +15%' },
    { nome: 'Golpe Preciso', emoji: '🎯', tipo: 'golpe', chance: 30, valor: 25, desc: '30% de chance de acertar o ponto fraco: +25% de dano' },
    { nome: 'Segundo Fôlego', emoji: '🌬️', tipo: 'cura', chance: 25, valor: 6, desc: '25% de chance de recuperar o fôlego: cura 6% do HP máximo' },
    { nome: 'Golpe Final de Arthur', emoji: '⚔️', tipo: 'execucao', chance: 100, valor: 60, limiar: 35, desc: 'inimigo com HP abaixo de 35% toma +60% de dano de Arthur, o Herói Lendário' },
  ],
  elfo: [
    { nome: 'Flecha Guiada', emoji: '🏹', tipo: 'golpe', chance: 35, valor: 25, desc: '35% de chance da flecha guiada acertar: +25% de dano' },
    { nome: 'Passo da Floresta', emoji: '🍃', tipo: 'atravessar', chance: 12, valor: 100, desc: '12% de chance de sumir entre as árvores e negar o golpe recebido' },
    { nome: 'Magia da Floresta Sombria', emoji: '🌲', tipo: 'enfraquecer', chance: 35, valor: 30, desc: '35% de chance das raízes segurarem o inimigo: dano dele cai 30% na rodada' },
    { nome: 'Chuva de Flechas do Rei Elfo', emoji: '👑', tipo: 'golpe', chance: 45, valor: 55, desc: '45% de chance de chuva de flechas reais: +55% de dano' },
  ],
  lobisomem: [
    { nome: 'Garras da Lua', emoji: '🐺', tipo: 'golpe', chance: 35, valor: 25, desc: '35% de chance de rasgar com as garras: +25% de dano' },
    { nome: 'Fúria da Lua Cheia', emoji: '🌕', tipo: 'furia', chance: 100, valor: 25, limiar: 60, desc: 'com HP abaixo de 60%, a fúria sobe seu dano em +25%' },
    { nome: 'Uivo do Alfa', emoji: '🌙', tipo: 'enfraquecer', chance: 35, valor: 30, desc: '35% de chance do uivo intimidar o inimigo: dano dele cai 30% na rodada' },
    { nome: 'Caçada de Fenrir', emoji: '🐺', tipo: 'golpe', chance: 45, valor: 60, desc: '45% de chance da caçada de Fenrir, o Alfa Primordial: +60% de dano' },
  ],
  fantasma: [
    { nome: 'Toque Espectral', emoji: '👻', tipo: 'golpe', chance: 30, valor: 25, desc: '30% de chance do toque espectral gelar a alma: +25% de dano' },
    { nome: 'Atravessar', emoji: '🌫️', tipo: 'atravessar', chance: 15, valor: 100, desc: '15% de chance do golpe atravessar seu corpo espectral sem machucar' },
    { nome: 'Possessão', emoji: '😱', tipo: 'atordoar', chance: 25, valor: 100, desc: '25% de chance de possuir o inimigo por um instante: ele perde o ataque' },
    { nome: 'Grito de Thanatos', emoji: '💀', tipo: 'golpe', chance: 40, valor: 55, desc: '40% de chance do grito de Thanatos, Soberano dos Mortos: +55% de dano e o inimigo enfraquece', extra: { nome: 'Eco do Grito', emoji: '🌫️', tipo: 'enfraquecer', chance: 100, valor: 30, desc: 'dano do inimigo cai 30% na rodada' } },
  ],
  orc: [
    { nome: 'Pancada Brutal', emoji: '🪓', tipo: 'golpe', chance: 35, valor: 25, desc: '35% de chance de pancada brutal: +25% de dano' },
    { nome: 'Pele de Couro Grosso', emoji: '🛡️', tipo: 'absorver', chance: 30, valor: 40, desc: '30% de chance da pele grossa absorver 40% do golpe recebido (e curar metade do absorvido)' },
    { nome: 'Grito de Guerra', emoji: '📣', tipo: 'enfraquecer', chance: 35, valor: 30, desc: '35% de chance do grito de guerra intimidar: dano do inimigo cai 30% na rodada' },
    { nome: 'Fúria de Grommash', emoji: '🪓', tipo: 'furia', chance: 100, valor: 40, limiar: 60, desc: 'com HP abaixo de 60%, a fúria de Grommash, o Quebra-Mundos, sobe seu dano em +40%' },
  ],
  ghoul: [
    { nome: 'Kagune', emoji: '🦑', tipo: 'golpe', chance: 35, valor: 25, desc: '35% de chance do kagune atacar junto: +25% de dano' },
    { nome: 'Fome Regeneradora', emoji: '🩸', tipo: 'dreno', chance: 100, valor: 12, desc: 'sua fome drena o inimigo: cura 12% do dano que você causa' },
    { nome: 'Frenesi Kakuja', emoji: '😈', tipo: 'furia', chance: 100, valor: 30, limiar: 60, desc: 'com HP abaixo de 60%, o frenesi kakuja sobe seu dano em +30%' },
    { nome: 'Banquete da Centopeia', emoji: '🦑', tipo: 'dreno', chance: 100, valor: 25, desc: 'o banquete da Centopeia, o Olho Soberano, drena forte: cura mais 25% do dano que você causa' },
  ],
  vampiro: [
    { nome: 'Mordida', emoji: '🧛', tipo: 'dreno', chance: 100, valor: 15, desc: 'você morde e drena o sangue: cura 15% do dano que você causa' },
    { nome: 'Névoa de Sangue', emoji: '🌫️', tipo: 'atravessar', chance: 15, valor: 100, desc: '15% de chance de virar névoa e o golpe recebido passar direto' },
    { nome: 'Dominação', emoji: '👁️', tipo: 'enfraquecer', chance: 40, valor: 35, desc: '40% de chance de dominar a mente do inimigo: dano dele cai 35% na rodada' },
    { nome: 'Drenar de Drácula', emoji: '🦇', tipo: 'dreno', chance: 100, valor: 30, desc: 'o drenar de Drácula, o Lorde Eterno: cura mais 30% do dano que você causa e rasga junto', extra: { nome: 'Garras das Trevas', emoji: '🩸', tipo: 'golpe', chance: 40, valor: 40, desc: '40% de chance de +40% de dano' } },
  ],
  kitsune: [
    { nome: 'Fogo Fátuo', emoji: '🔥', tipo: 'dot', chance: 35, valor: 8, desc: '35% de chance de deixar o inimigo queimando: -8 HP por rodada por 3 rodadas' },
    { nome: 'Ilusão', emoji: '🦊', tipo: 'atravessar', chance: 15, valor: 100, desc: '15% de chance do golpe acertar só a sua ilusão' },
    { nome: 'Chamas da Raposa', emoji: '🦊', tipo: 'golpe', chance: 35, valor: 35, desc: '35% de chance das chamas da raposa: +35% de dano' },
    { nome: 'Fogo das Nove Caudas', emoji: '👑', tipo: 'dot', chance: 50, valor: 18, desc: '50% de chance do fogo das nove caudas: -18 HP por rodada por 3 rodadas e o inimigo enfraquece', extra: { nome: 'Calor das Caudas', emoji: '🔥', tipo: 'enfraquecer', chance: 100, valor: 30, desc: 'dano do inimigo cai 30% na rodada' } },
  ],
  slime: [
    { nome: 'Absorver', emoji: '🩵', tipo: 'absorver', chance: 35, valor: 50, desc: '35% de chance do corpo de slime absorver 50% do golpe recebido (e curar metade do absorvido)' },
    { nome: 'Corpo Gelatinoso', emoji: '🫧', tipo: 'escudo', chance: 35, valor: 8, desc: '35% de chance do corpo gelatinoso virar escudo: +8% do HP máximo de absorção' },
    { nome: 'Predador', emoji: '👄', tipo: 'dreno', chance: 100, valor: 20, desc: 'você devora parte do inimigo: cura 20% do dano que você causa' },
    { nome: 'Devorar de Azathoth', emoji: '🌀', tipo: 'absorver', chance: 45, valor: 70, desc: '45% de chance de Azathoth, o Devorador de Mundos, devorar o golpe recebido: absorve 70% dele (e cura metade do absorvido)' },
  ],
  oni: [
    { nome: 'Clava de Ferro', emoji: '👹', tipo: 'golpe', chance: 35, valor: 30, desc: '35% de chance da clava de ferro esmagar: +30% de dano' },
    { nome: 'Pele de Oni', emoji: '🛡️', tipo: 'absorver', chance: 30, valor: 40, desc: '30% de chance da pele de oni absorver 40% do golpe recebido (e curar metade do absorvido)' },
    { nome: 'Rugido Oni', emoji: '📣', tipo: 'atordoar', chance: 25, valor: 100, desc: '25% de chance do rugido travar o inimigo: ele perde o ataque' },
    { nome: 'Fúria de Shuten', emoji: '👹', tipo: 'furia', chance: 100, valor: 45, limiar: 60, desc: 'com HP abaixo de 60%, a fúria de Shuten, o Oni Supremo, sobe seu dano em +45%' },
  ],
  demonio: [
    { nome: 'Chamas Infernais', emoji: '🔥', tipo: 'dot', chance: 35, valor: 9, desc: '35% de chance das chamas infernais queimarem: -9 HP por rodada por 3 rodadas' },
    { nome: 'Pacto Sombrio', emoji: '📜', tipo: 'reflexo', chance: 30, valor: 35, desc: '30% de chance do pacto devolver 35% do golpe recebido no inimigo' },
    { nome: 'Devoção ao Lorde Demônio', emoji: '😈👑', tipo: 'horda', chance: 35, valor: 2, desc: '35% de chance dos demônios devotos atenderem ao chamado: uma HORDA de demônios é invocada e ataca junto por 3 rodadas pelo seu rei (dano de ~2% do seu HP máximo por rodada; como Rei Demônio a horda é maior, ~2,8%/rodada — invocar de novo renova, não empilha duas hordas) e as asas do lorde continuam te tirando do golpe', extra: { nome: 'Asas do Lorde', emoji: '🦇', tipo: 'atravessar', chance: 15, valor: 100, desc: '15% de chance das asas do lorde te tirarem do golpe recebido' } },
    { nome: 'Ira do Rei Demônio', emoji: '👑', tipo: 'golpe', chance: 45, valor: 65, desc: '45% de chance da ira real: +65% de dano e chamas infernais mais fortes', extra: { nome: 'Chamas do Rei', emoji: '🔥', tipo: 'dot', chance: 100, valor: 16, desc: '-16 HP por rodada por 3 rodadas' } },
  ],
  anjo: [
    { nome: 'Luz Sagrada', emoji: '✨', tipo: 'golpe', chance: 30, valor: 25, desc: '30% de chance da luz sagrada queimar o inimigo: +25% de dano' },
    { nome: 'Bênção', emoji: '💚', tipo: 'cura', chance: 30, valor: 7, desc: '30% de chance da bênção te envolver: cura 7% do HP máximo' },
    { nome: 'Voz Celestial', emoji: '🔔', tipo: 'atordoar', chance: 25, valor: 100, desc: '25% de chance da voz celestial travar o inimigo: ele perde o ataque' },
    { nome: 'Julgamento de The God', emoji: '👼', tipo: 'golpe', chance: 45, valor: 65, desc: '45% de chance do julgamento de The God cair sobre o inimigo: +65% de dano e a luz te cura', extra: { nome: 'Luz Restauradora', emoji: '💚', tipo: 'cura', chance: 100, valor: 8, desc: 'cura 8% do HP máximo' } },
  ],
  'anjo-caido': [
    { nome: 'Luz Caída', emoji: '✨', tipo: 'golpe', chance: 30, valor: 25, desc: '30% de chance da luz caída queimar: +25% de dano' },
    { nome: 'Asas Negras', emoji: '🪽', tipo: 'atravessar', chance: 15, valor: 100, desc: '15% de chance das asas negras te tirarem do golpe recebido' },
    { nome: 'Julgamento', emoji: '⚖️', tipo: 'enfraquecer', chance: 40, valor: 35, desc: '40% de chance do julgamento pesar no inimigo: dano dele cai 35% na rodada' },
    { nome: 'Queda de Lúcifer', emoji: '🪽', tipo: 'golpe', chance: 45, valor: 60, desc: '45% de chance da queda de Lúcifer, o Primeiro Caído: +60% de dano e a luz te cura', extra: { nome: 'Luz que Cura', emoji: '💚', tipo: 'cura', chance: 100, valor: 6, desc: 'cura 6% do HP máximo' } },
  ],
  dragao: [
    { nome: 'Garras de Dragão', emoji: '🐉', tipo: 'golpe', chance: 35, valor: 30, desc: '35% de chance das garras rasgarem: +30% de dano' },
    { nome: 'Escamas Ancestrais', emoji: '🛡️', tipo: 'absorver', chance: 35, valor: 50, desc: '35% de chance das escamas absorverem 50% do golpe recebido (e curar metade do absorvido)' },
    { nome: 'Sopro de Fogo', emoji: '🔥', tipo: 'dot', chance: 40, valor: 12, desc: '40% de chance do sopro deixar queimando: -12 HP por rodada por 3 rodadas' },
    { nome: 'Sopro de Bahamut', emoji: '🐉', tipo: 'golpe', chance: 50, valor: 70, desc: '50% de chance do sopro de Bahamut, o Ancestral Supremo: +70% de dano e queimadura forte', extra: { nome: 'Chamas Ancestrais', emoji: '🔥', tipo: 'dot', chance: 100, valor: 20, desc: '-20 HP por rodada por 3 rodadas' } },
  ],
};
export function habilidadesRaca(racaOuId, estagio = 4) {
  const id = typeof racaOuId === 'string' ? racaOuId : Object.keys(RACAS_RPG).find((k) => RACAS_RPG[k] === racaOuId);
  const lista = HABILIDADES_RACAS_RPG[id] || [];
  return lista.slice(0, Math.max(0, Math.min(4, Math.floor(estagio || 0))));
}
export function textoHabilidadesRaca(racaOuId, estagio = 4) {
  return habilidadesRaca(racaOuId, estagio).map((h, i) => `${i + 1}️⃣ ${h.emoji} *${h.nome}* — ${h.desc}`).join('\n');
}

const ALIASES_RACA = { lobo: 'lobisomem', raposa: 'kitsune', espirito: 'fantasma', angel: 'anjo', caido: 'anjo-caido' };
function normRaca(x) { return String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
export function encontrarRaca(arg) {
  const a = normRaca(arg).replace(/\s+/g, ' ');
  if (!a) return null;
  if (RACAS_RPG[a]) return a;
  if (ALIASES_RACA[a]) return ALIASES_RACA[a];
  const idEspaco = a.replace(/\s+/g, '-');
  if (RACAS_RPG[idEspaco]) return idEspaco;
  for (const [id, r] of Object.entries(RACAS_RPG)) {
    if (normRaca(r.nome) === a) return id;
  }
  for (const [id, r] of Object.entries(RACAS_RPG)) {
    if (normRaca(r.nome).includes(a) || a.includes(normRaca(r.nome))) return id;
  }
  return null;
}
// Custo da PRÓXIMA troca de raça: a 1ª é grátis, as seguintes 500.000.
export function custoTrocaRaca(jogador) {
  const trocas = Math.max(0, Math.floor(Number(jogador?.trocasRaca) || 0));
  return trocas >= 1 ? CUSTO_TROCA_RACA_RPG : 0;
}
// Raça atual do jogador já com estágio e bônus multiplicados. Sem raça
// gravada (ou inválida) cai no Humano aqui; o sorteio acontece na criação
// do jogador novo e na migração de estreia dos registros padrão.
export function racaDoJogador(jogador) {
  if (!jogador || typeof jogador !== 'object') return null;
  const id = RACAS_RPG[jogador.raca] ? jogador.raca : RACA_INICIAL_RPG;
  const raca = RACAS_RPG[id];
  const estagio = Math.max(1, Math.min(4, Math.floor(jogador.racaEstagio || 1)));
  const mult = ESTAGIOS_RACA[estagio - 1].mult;
  const stats = {}, bonus = {};
  for (const [k, v] of Object.entries(raca.stats || {})) stats[k] = Math.round(v * mult);
  for (const [k, v] of Object.entries(raca.bonus || {})) bonus[k] = Math.round(v * mult * 10) / 10;
  // Passiva com estagioMin só existe a partir daquele estágio (ex.: a
  // imunidade a queimadura é só do Rei Demônio, estágio 4 — Demônio/
  // Arquidemônio/Lorde ainda queimam normal).
  const passiva = raca.passiva && estagio >= (raca.passiva.estagioMin || 1) ? raca.passiva : null;
  return { id, raca, estagio, mult, nomeEstagio: raca.estagios[estagio - 1], stats, bonus, habilidades: habilidadesRaca(id, estagio), passiva };
}
export function bonusRaca(jogador, tipo) {
  try { return racaDoJogador(jogador)?.bonus?.[tipo] || 0; } catch { return 0; }
}
const ROTULOS_BONUS_RACA = { dano: (v) => `+${v}% dano chefe/ondas`, reducao: (v) => `-${v}% dano sofrido`, esquiva: (v) => `+${v}% esquiva`, regen: (v) => `regen ${v} HP/rodada`, enigma: (v) => `enigma +${v}%`, lendaria: (v) => `+${String(v).replace('.', ',')}% lendária`, finalBom: (v) => `+${v}% final bom`, anulacursed: (v) => `${v}% anula cursed` };
export function textoBonusRaca(raca, mult = 1) {
  const partes = [];
  const st = raca.stats || {};
  if (st.hp) partes.push(`HP ${st.hp > 0 ? '+' : ''}${Math.round(st.hp * mult)}`);
  if (st.mana) partes.push(`mana +${Math.round(st.mana * mult)}`);
  if (st.ataque) partes.push(`ataque +${Math.round(st.ataque * mult)}`);
  if (st.defesa) partes.push(`defesa +${Math.round(st.defesa * mult)}`);
  if (st.critico) partes.push(`crítico ${st.critico > 0 ? '+' : ''}${Math.round(st.critico * mult)}%`);
  for (const [k, v] of Object.entries(raca.bonus || {})) {
    const fmt = ROTULOS_BONUS_RACA[k];
    if (fmt) partes.push(fmt(Math.round(v * mult * 10) / 10));
  }
  return partes.join(' · ');
}
export function textoNascimentoRaca(jogador, jid = null) {
  const atual = racaDoJogador(jogador);
  if (!atual) return '';
  const quem = jid ? `@${String(jid).split('@')[0]}` : 'você';
  const habilidade = habilidadesRaca(atual.id, 1)[0];
  return [
    '┏╾═╼🧬╾═╼⟡╾═╼🧬╾═╼┓',
    '┃ 🏮 𝐍𝐀𝐒𝐂𝐈𝐌𝐄𝐍𝐓𝐎 𝐃𝐀 𝐀𝐍𝐎𝐌𝐀𝐋𝐈𝐀 🌀',
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    `┃ 🎲 ${quem}, o destino sorteou sua raça!`,
    '┃',
    `┃ ${atual.raca.emoji} *${atual.raca.estagios[0]}* 〔${textoRaridade(atual.raca.raridade)}〕`,
    `┃   ↳ Chance de nascer assim: *${formatarChanceRaca(chanceNascimentoRaca(atual.id))}*`,
    `┃   ↳ ${atual.raca.desc}`,
    `┃   ↳ Bônus: ${textoBonusRaca(atual.raca, 1)}`,
    ...(habilidade ? [`┃   ↳ ✨ Habilidade: ${habilidade.emoji} *${habilidade.nome}* — ${habilidade.desc}`] : []),
    ...(atual.passiva ? [`┃   ↳ ${atual.passiva.emoji} *Passiva — ${atual.passiva.nome}:* ${atual.passiva.desc}`] : []),
    '┃',
    `┃ 🔺 Evolução: ${atual.raca.estagios.join(' → ')}`,
    '┃ 🔄 Não curtiu? Sua *1ª troca é GRÁTIS* em *#trocarrera*',
    '┃   ↳ A nova raça é *sorteada* (nunca cai na mesma).',
    '┗╾═╼🧬╾═╼⟡╾═╼🧬╾═╼┛',
  ].join('\n');
}

export function textoRacasRpg(jogador) {
  const atual = racaDoJogador(jogador);
  const custoTroca = custoTrocaRaca(jogador);
  const nivel = nivelRpg(jogador?.xp || 0);
  const nascimento = RACAS_RPG[jogador?.racaNascimento] ? jogador.racaNascimento : null;
  const ordemRaridades = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'];
  const linhas = [
    '┏╾═╼🧬╾═╼⟡╾═╼🧬╾═╼┓',
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    '┃ 🏮 ⟡ 𝐑𝐀𝐂̧𝐀𝐒 𝐃𝐀 𝐒𝐀𝐍𝐓𝐒 ⟡ 🧬',
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    '┃ ❖ 🪞 𝐒𝐔𝐀 𝐑𝐀𝐂̧𝐀 ❖',
    '┣┄┄┄┄┄┄┄┄┄┄┄┄┄┄┫',
    `┃ ${atual.raca.emoji} *${atual.nomeEstagio}* 〔${textoRaridade(atual.raca.raridade)}〕`,
    `┃   ↳ Raça: *${atual.raca.nome}* · Estágio *${atual.estagio}/4*`,
    ...(nascimento ? [`┃   ↳ 🎲 Nascimento: ${RACAS_RPG[nascimento].emoji} *${RACAS_RPG[nascimento].nome}* (${formatarChanceRaca(chanceNascimentoRaca(nascimento))} de chance)`] : []),
    `┃   ↳ Bônus agora: ${textoBonusRaca(atual.raca, atual.mult)}`,
    '┃',
    ...(atual.passiva ? [`┃ ${atual.passiva.emoji} *Passiva — ${atual.passiva.nome}*`, `┃   ↳ ${atual.passiva.desc}`, '┃'] : []),
    '┃ ✨ *Habilidades desbloqueadas*',
    '┃   ↳ Cumulativas · valem no #chefe, nas #ondas/#masmorra e no #pvp/#arena',
    ...textoHabilidadesRaca(atual.id, atual.estagio).split('\n').map((linha) => `┃   ${linha}`),
    '┃',
  ];
  if (atual.estagio < 4) {
    const prox = ESTAGIOS_RACA[atual.estagio];
    const habProx = habilidadesRaca(atual.id, atual.estagio + 1)[atual.estagio];
    linhas.push(
      `┃ ⏭️ *Próxima evolução:* ${atual.raca.estagios[atual.estagio]}`,
      `┃   ↳ Nível ${prox.nivel} + ${prox.custo.toLocaleString('pt-BR')} moedas${nivel >= prox.nivel && (jogador.moedas || 0) >= prox.custo ? ' — *você já pode!* #evoluirraca' : ` (você: nível ${nivel}, ${(jogador.moedas || 0).toLocaleString('pt-BR')} moedas)`}`,
      ...(habProx ? [`┃   ↳ 🔓 Desbloqueia: ${habProx.emoji} *${habProx.nome}* — ${habProx.desc}`] : []),
    );
  } else {
    linhas.push('┃ 👑 *Estágio MÁXIMO* — você virou o teto único da sua raça.');
  }
  linhas.push(
    '┣┄┄┄┄┄┄┄┄┄┄┄┄┄┄┫',
    '┃ ❖ 🎲 𝐍𝐀𝐒𝐂𝐈𝐌𝐄𝐍𝐓𝐎 𝐄 𝐓𝐑𝐎𝐂𝐀 ❖',
    '┣┄┄┄┄┄┄┄┄┄┄┄┄┄┄┫',
    '┃ 🎲 Jogador novo nasce com a raça *sorteada*',
    '┃   ↳ Todas as raças entram, ponderadas por raridade.',
    '┃   ↳ Quem já existia no Humano padrão recebeu a sua',
    '┃     na estreia oficial das raças.',
    ...ordemRaridades.map((raridade) => {
      const ids = Object.keys(RACAS_RPG).filter((id) => RACAS_RPG[id].raridade === raridade);
      const chanceCada = ids.length ? chanceNascimentoRaca(ids[0]) : 0;
      const chanceTotal = chanceCada * ids.length;
      return `┃   ↳ 〔${textoRaridade(raridade)}〕 *${formatarChanceRaca(chanceTotal)}* no total${ids.length > 1 ? ` · ${formatarChanceRaca(chanceCada)} cada` : ''}`;
    }),
    '┃',
    custoTroca
      ? '┃ 🔄 Trocar de raça custa *500.000 moedas*'
      : '┃ 🔄 Sua *1ª troca de raça é GRÁTIS!*',
    '┃   ↳ A nova raça é *SORTEADA* — não dá pra escolher.',
    '┃   ↳ Mesmas chances do nascimento, reponderadas',
    '┃     sem a sua raça atual: ela *nunca* cai na troca.',
    custoTroca
      ? '┃   ↳ Volta pro estágio 1 e a evolução antiga se perde.'
      : '┃   ↳ Depois dela, trocar custa *500.000 moedas*.',
    '┃   ↳ Trocar sempre volta pro estágio 1: *#trocarrera*',
    '┣┄┄┄┄┄┄┄┄┄┄┄┄┄┄┫',
    '┃ ❖ 🔺 𝐄𝐕𝐎𝐋𝐔𝐂̧𝐀̃𝐎 ❖',
    '┣┄┄┄┄┄┄┄┄┄┄┄┄┄┄┫',
    '┃ 🌱 Estágio 2 · nível 10 + 50.000 moedas',
    '┃ 🌿 Estágio 3 · nível 20 + 200.000 moedas',
    '┃ 👑 Estágio 4 · nível 35 + 750.000 moedas',
    '┃   ↳ Cada estágio multiplica TODOS os bônus',
    '┃   ↳ E desbloqueia uma habilidade nova da raça.',
    '┃   ↳ No estágio 4 são 4 habilidades lutando com você.',
    '┃   ↳ O teto é uma entidade única: Arthur, Fenrir,',
    '┃     Drácula, Lúcifer, The God, Bahamut...',
  );

  for (const raridade of ordemRaridades) {
    const racas = Object.entries(RACAS_RPG).filter(([, r]) => r.raridade === raridade);
    if (!racas.length) continue;
    const chanceCada = chanceNascimentoRaca(racas[0][0]);
    linhas.push(
      '┣┄┄┄┄┄┄┄┄┄┄┄┄┄┄┫',
      `┃ ❖ 〔${textoRaridade(raridade)}〕 ❖`,
      `┃   🎲 Nascimento: ${formatarChanceRaca(chanceCada * racas.length)} no total${racas.length > 1 ? ` · ${formatarChanceRaca(chanceCada)} cada` : ''}`,
      '┣┄┄┄┄┄┄┄┄┄┄┄┄┄┄┫',
    );
    racas.forEach(([id, r], indice) => {
      if (indice) linhas.push('┃ ┄┄┄┄┄┄┄┄┄┄┄┄┄');
      linhas.push(
        `┃ ${r.emoji} *${r.nome}* 〔${textoRaridade(r.raridade)}〕${atual.id === id ? ' ✅ sua raça' : ''}`,
        `┃   ↳ ${r.desc}`,
        `┃   ↳ 🎲 Nascer assim: *${formatarChanceRaca(chanceNascimentoRaca(id))}*`,
        ...(atual.id === id
          ? ['┃   ↳ 🔄 Na troca: *não cai* (é a sua raça atual)']
          : [`┃   ↳ 🔄 Cair na sua troca: *${formatarChanceRaca(chanceTrocaRaca(id, atual.id))}*`]),
        `┃   ↳ 🔺 ${r.estagios.join(' → ')}`,
        `┃   ↳ 🌱 Estágio 1: ${textoBonusRaca(r, 1)}`,
        `┃   ↳ 👑 Estágio 4: ${textoBonusRaca(r, ESTAGIOS_RACA[3].mult)}`,
        ...(r.passiva ? [`┃   ${r.passiva.emoji} *Passiva — ${r.passiva.nome}:* ${r.passiva.desc}`] : []),
        '┃   ✨ Habilidades por estágio:',
        ...textoHabilidadesRaca(id, 4).split('\n').map((linha) => `┃      ${linha}`),
        ...(atual.id === id ? ['┃   ✅ Essa é a sua raça atual.'] : []),
      );
    });
  }

  linhas.push(
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    '┃ 🎲 Trocar (sorteia outra raça): *#trocarrera*',
    '┃ 🔺 Evoluir: *#evoluirraca*',
    '┃ 🪞 Ver no perfil: *#statusrpg*',
    '┗╾═╼🧬╾═╼⟡╾═╼🧬╾═╼┛',
  );
  return linhas.join('\n');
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
  pecaomana: { nome: 'Poção de Mana', emoji: '🔵', preco: 3000, raridade: 'comum', descricao: 'restaura 100 de mana ou 50% da mana máxima (o maior) — pra manter a habilidade da classe ligada na luta', tipo: 'consumivel', mana: 100 },
  espadamadeira: { nome: 'Espada de Madeira', emoji: '🗡️', preco: 1500, raridade: 'comum', descricao: '+5 de ataque', tipo: 'arma', ataque: 5 },
  espadaferro: { nome: 'Espada de Ferro', emoji: '⚔️', preco: 4500, raridade: 'incomum', descricao: '+12 de ataque', tipo: 'arma', ataque: 12 },
  cajado: { nome: 'Cajado Fantasma', emoji: '🪄', preco: 5000, raridade: 'incomum', descricao: '+14 de ataque e +30 de mana', tipo: 'arma', ataque: 14, mana: 30 },
  arco: { nome: 'Arco da Lua', emoji: '🏹', preco: 4800, raridade: 'incomum', descricao: '+11 de ataque e +10% crítico', tipo: 'arma', ataque: 11, critico: 10 },
  armaduracouro: { nome: 'Armadura de Couro', emoji: '🛡️', preco: 4000, raridade: 'comum', descricao: '+8 de defesa e +30 de HP — Habilidade: 🍃 Passo Leve (8% de chance do couro leve te tirar do golpe recebido)', tipo: 'armadura', defesa: 8, hp: 30 , habArmadura: { nome: 'Passo Leve', emoji: '🍃', tipo: 'atravessar', chance: 8, valor: 100, desc: '8% de chance do couro leve te tirar do golpe recebido' } },
  armaduraferro: { nome: 'Armadura de Ferro', emoji: '🛡️', preco: 40000, raridade: 'raro', descricao: '+18 de defesa e +85 de HP (nível 5) — Habilidade: 🛡️ Ferro Temperado (30% de chance de absorver 35% do golpe recebido e curar metade do absorvido)', tipo: 'armadura', defesa: 18, hp: 85, nivelMin: 5 , habArmadura: { nome: 'Ferro Temperado', emoji: '🛡️', tipo: 'absorver', chance: 30, valor: 35, desc: '30% de chance de absorver 35% do golpe recebido e curar metade do absorvido' } },
  amuleto: { nome: 'Amuleto da Sorte', emoji: '🍀', preco: 2000, raridade: 'incomum', descricao: '+8% crítico e sorte nos slots', tipo: 'acessorio', critico: 8 },
  lanterna: { nome: 'Lanterna Fantasma', emoji: '🏮', preco: 4000, raridade: 'raro', descricao: '+6 ataque, +4 defesa e +25 mana', tipo: 'acessorio', ataque: 6, defesa: 4, mana: 25 },
  coroa: { nome: 'Coroa do Grupo', emoji: '👑', preco: 12000, raridade: 'raro', descricao: '+10 ataque, +10 defesa e +60 HP', tipo: 'acessorio', ataque: 10, defesa: 10, hp: 60 },
  espadarunica: { nome: 'Espada Rúnica', emoji: '🗡️', preco: 15000, raridade: 'epico', descricao: '+22 de ataque (nível 5)', tipo: 'arma', ataque: 22, nivelMin: 5 },
  cajadocosmico: { nome: 'Cajado Cósmico', emoji: '🌌', preco: 20000, raridade: 'lendario', descricao: '+26 de ataque e +50 de mana (nível 8)', tipo: 'arma', ataque: 26, mana: 50, nivelMin: 8 },
  arcolendario: { nome: 'Arco Lendário', emoji: '🏹', preco: 20000, raridade: 'lendario', descricao: '+24 de ataque e +20% crítico (nível 8)', tipo: 'arma', ataque: 24, critico: 20, nivelMin: 8 },
  armaduradragao: { nome: 'Armadura de Dragão', emoji: '🐉', preco: 100000, raridade: 'epico', descricao: '+24 de defesa e +120 de HP (nível 8) — Habilidade: 🐉 Escamas em Chamas (35% de chance das escamas queimarem o inimigo: -13 HP por rodada por 3 rodadas)', tipo: 'armadura', defesa: 24, hp: 120, nivelMin: 8 , habArmadura: { nome: 'Escamas em Chamas', emoji: '🐉', tipo: 'dot', chance: 35, valor: 13, desc: '35% de chance das escamas queimarem o inimigo: -13 HP por rodada por 3 rodadas', ...{ tipoEfeito: 'queimadura' } } },
  amuletoestrela: { nome: 'Amuleto da Estrela', emoji: '⭐', preco: 14000, raridade: 'epico', descricao: '+15% crítico e +40 de mana (nível 7)', tipo: 'acessorio', critico: 15, mana: 40, nivelMin: 7 },
  pecaomaior: { nome: 'Poção Maior de Vida', emoji: '❤️', preco: 1500, raridade: 'incomum', descricao: 'restaura 200 de HP', tipo: 'consumivel', cura: 200 },
  espadadourada: { nome: 'Espada Dourada da Sants', emoji: '🌟', precoGold: 40000, raridade: 'lendario', descricao: '+28 de ataque e +10% crítico', tipo: 'arma', ataque: 28, critico: 10 },
  armaduradourada: { nome: 'Armadura Dourada', emoji: '✨', precoGold: 75000, raridade: 'lendario', descricao: '+33 de defesa e +170 de HP (nível 10) — Habilidade: ✨ Ouro que Cega (40% de chance do brilho dourado cegar o inimigo: dano dele cai 30% na rodada)', tipo: 'armadura', defesa: 33, hp: 170, nivelMin: 10 , habArmadura: { nome: 'Ouro que Cega', emoji: '✨', tipo: 'enfraquecer', chance: 40, valor: 30, desc: '40% de chance do brilho dourado cegar o inimigo: dano dele cai 30% na rodada' } },
  amuletodourado: { nome: 'Amuleto Dourado', emoji: '🏅', precoGold: 30000, raridade: 'epico', descricao: '+12 ataque, +8 defesa, +15% crítico', tipo: 'acessorio', ataque: 12, defesa: 8, critico: 15 },
  pecaodourada: { nome: 'Poção Dourada', emoji: '🍯', precoGold: 7500, raridade: 'raro', descricao: 'restaura todo HP e mana', tipo: 'consumivel', curaTotal: true },
  caixagold: { nome: 'Caixa Misteriosa Gold', emoji: '🎁', precoGold: 12000, raridade: 'raro', descricao: 'prêmio aleatório de moedas, XP ou Gold', tipo: 'consumivel', caixaGold: true },
  coroadourada: { nome: 'Coroa Dourada Fantasma', emoji: '👑', precoGold: 90000, raridade: 'mitico', descricao: '+20 ataque, +18 defesa, +150 HP e +80 mana', tipo: 'acessorio', ataque: 20, defesa: 18, hp: 150, mana: 80 },
  escudogold: { nome: 'Escudo Gold', emoji: '🛡️', precoGold: 7500, raridade: 'incomum', descricao: 'protege seu Gold de roubo e da Bomba Atômica por 24h', tipo: 'consumivel', escudoGold: true },
  bombaatomica: { nome: 'Bomba Atômica', emoji: '☢️', precoGold: 250000, raridade: 'mitico', descricao: 'rouba Gold de vários jogadores; use com !usarbomba', tipo: 'consumivel', bombaAtomica: true },
  picareta: { nome: 'Picareta', emoji: '⛏️', precoGold: 40000, raridade: 'raro', descricao: '+50% de moedas ao minerar', tipo: 'ferramenta' },
  varapesca: { nome: 'Vara de Pesca', emoji: '🎣', precoGold: 40000, raridade: 'raro', descricao: '+50% de moedas ao pescar e pescar Gold', tipo: 'ferramenta' },
  fichavinganca: { nome: 'Ficha Vingança', emoji: '⚔️', precoGold: 30000, raridade: 'raro', descricao: 'vingança garantida no !vingancagold (aposta de até 30.000 Gold)', tipo: 'consumivel' },
  cachaca: { nome: 'Cachaça', emoji: '🍺', precoGold: 5000, raridade: 'comum', descricao: 'use com !enviarcachaca @pessoa sem pagar de novo', tipo: 'consumivel' },
  passeassalto: { nome: 'Passe Assalto', emoji: '🏦', precoGold: 60000, raridade: 'epico', descricao: 'roubar Gold sem esperar o cooldown (máx. 2)', tipo: 'consumivel' },
  bunker: { nome: 'Bunker Gold', emoji: '🧱', precoGold: 20000, raridade: 'incomum', descricao: 'protege da Bomba Atômica por 7 dias; use com !bunker', tipo: 'consumivel', bunker: true },
  armdiamante: { nome: 'Armadura de Diamante', emoji: '💎', preco: 18000, raridade: 'incomum', descricao: '+13 de defesa e +60 de HP (Minecraft) — Habilidade: 💎 Brilho do Diamante (25% de chance de refletir 18% do golpe recebido de volta no inimigo)', tipo: 'armadura', defesa: 13, hp: 60 , habArmadura: { nome: 'Brilho do Diamante', emoji: '💎', tipo: 'reflexo', chance: 25, valor: 18, desc: '25% de chance de refletir 18% do golpe recebido de volta no inimigo' } },
  armn7: { nome: 'Armadura N7', emoji: '🚀', preco: 45000, raridade: 'raro', descricao: '+19 de defesa e +90 de HP (Mass Effect, nível 5) — Habilidade: 🚀 Escudo Cinético N7 (30% de chance do escudo cinético levantar: +7% do HP máximo de absorção)', tipo: 'armadura', defesa: 19, hp: 90, nivelMin: 5 , habArmadura: { nome: 'Escudo Cinético N7', emoji: '🚀', tipo: 'escudo', chance: 30, valor: 7, desc: '30% de chance do escudo cinético levantar: +7% do HP máximo de absorção' } },
  armchief: { nome: 'Armadura do Master Chief', emoji: '🪖', preco: 50000, raridade: 'raro', descricao: '+20 de defesa e +95 de HP (Halo, nível 5) — Habilidade: 🪖 Escudo MJOLNIR (30% de chance do escudo de energia absorver 35% do golpe recebido e curar metade do absorvido)', tipo: 'armadura', defesa: 20, hp: 95, nivelMin: 5 , habArmadura: { nome: 'Escudo MJOLNIR', emoji: '🪖', tipo: 'absorver', chance: 30, valor: 35, desc: '30% de chance do escudo de energia absorver 35% do golpe recebido e curar metade do absorvido' } },
  armgeralt: { nome: 'Armadura do Geralt', emoji: '🐺', preco: 42000, raridade: 'raro', descricao: '+18 de defesa e +85 de HP (The Witcher, nível 5) — Habilidade: 🐺 Sinais do Bruxo (30% de chance dos sinais do bruxo anularem efeito negativo/cursed do inimigo)', tipo: 'armadura', defesa: 18, hp: 85, nivelMin: 5 , habArmadura: { nome: 'Sinais do Bruxo', emoji: '🐺', tipo: 'anula', chance: 30, valor: 30, desc: '30% de chance dos sinais do bruxo anularem efeito negativo/cursed do inimigo' } },
  armlink: { nome: 'Armadura do Link', emoji: '🗡️', preco: 48000, raridade: 'raro', descricao: '+19 de defesa e +90 de HP (Zelda, nível 5) — Habilidade: 💚 Coração de Herói (30% de chance de curar 4% do HP máximo na rodada)', tipo: 'armadura', defesa: 19, hp: 90, nivelMin: 5 , habArmadura: { nome: 'Coração de Herói', emoji: '💚', tipo: 'cura', chance: 30, valor: 4, desc: '30% de chance de curar 4% do HP máximo na rodada' } },
  armvault: { nome: 'Armadura Vault-Tec', emoji: '☢️', preco: 20000, raridade: 'incomum', descricao: '+14 de defesa e +65 de HP (Fallout) — Habilidade: ☢️ Blindagem Vault-Tec (25% de chance da blindagem anular efeito negativo/cursed do inimigo)', tipo: 'armadura', defesa: 14, hp: 65 , habArmadura: { nome: 'Blindagem Vault-Tec', emoji: '☢️', tipo: 'anula', chance: 25, valor: 25, desc: '25% de chance da blindagem anular efeito negativo/cursed do inimigo' } },
  armezio: { nome: 'Armadura do Ezio', emoji: '🦅', preco: 15000, raridade: 'incomum', descricao: '+13 de defesa e +55 de HP (Assassin’s Creed) — Habilidade: 🦅 Passo da Águia (10% de chance de sumir como um assassino e o golpe recebido passar direto)', tipo: 'armadura', defesa: 13, hp: 55 , habArmadura: { nome: 'Passo da Águia', emoji: '🦅', tipo: 'atravessar', chance: 10, valor: 100, desc: '10% de chance de sumir como um assassino e o golpe recebido passar direto' } },
  armnetherite: { nome: 'Armadura de Netherite', emoji: '🔥', preco: 90000, raridade: 'epico', descricao: '+23 de defesa e +115 de HP (Minecraft, nível 8) — Habilidade: 🔥 Netherite em Chamas (35% de chance de refletir 25% do golpe recebido de volta no inimigo)', tipo: 'armadura', defesa: 23, hp: 115, nivelMin: 8 , habArmadura: { nome: 'Netherite em Chamas', emoji: '🔥', tipo: 'reflexo', chance: 35, valor: 25, desc: '35% de chance de refletir 25% do golpe recebido de volta no inimigo' } },
  armkratos: { nome: 'Armadura do Kratos', emoji: '🪓', preco: 120000, raridade: 'epico', descricao: '+26 de defesa e +135 de HP (God of War, nível 8) — Habilidade: 🪓 Fúria Espartana (35% de chance da fúria espartana somar +22% de dano no golpe)', tipo: 'armadura', defesa: 26, hp: 135, nivelMin: 8 , habArmadura: { nome: 'Fúria Espartana', emoji: '🪓', tipo: 'golpe', chance: 35, valor: 22, desc: '35% de chance da fúria espartana somar +22% de dano no golpe' } },
  armdoom: { nome: 'Armadura do Doom Slayer', emoji: '😈', preco: 110000, raridade: 'epico', descricao: '+25 de defesa e +130 de HP (Doom, nível 8) — Habilidade: 😈 Rip and Tear (35% de chance de rasgar o inimigo e drenar: cura 15% do dano que você causa)', tipo: 'armadura', defesa: 25, hp: 130, nivelMin: 8 , habArmadura: { nome: 'Rip and Tear', emoji: '😈', tipo: 'dreno', chance: 35, valor: 15, desc: '35% de chance de rasgar o inimigo e drenar: cura 15% do dano que você causa' } },
  armpegaso: { nome: 'Armadura de Pégaso', emoji: '🐴', preco: 100000, raridade: 'epico', descricao: '+24 de defesa e +120 de HP (Cavaleiros do Zodíaco, nível 8) — Habilidade: 🐴 Meteoro de Pégaso (35% de chance do Meteoro de Pégaso somar +22% de dano no golpe)', tipo: 'armadura', defesa: 24, hp: 120, nivelMin: 8 , habArmadura: { nome: 'Meteoro de Pégaso', emoji: '🐴', tipo: 'golpe', chance: 35, valor: 22, desc: '35% de chance do Meteoro de Pégaso somar +22% de dano no golpe' } },
  armsagitario: { nome: 'Armadura de Ouro de Sagitário', emoji: '🏹', preco: 400000, raridade: 'lendario', descricao: '+36 de defesa e +180 de HP (Cavaleiros do Zodíaco, nível 10) — Habilidade: 🏹 Flecha de Sagitário (40% de chance da flecha de ouro somar +28% de dano no golpe)', tipo: 'armadura', defesa: 36, hp: 180, nivelMin: 10 , habArmadura: { nome: 'Flecha de Sagitário', emoji: '🏹', tipo: 'golpe', chance: 40, valor: 28, desc: '40% de chance da flecha de ouro somar +28% de dano no golpe' } },
  armguts: { nome: 'Armadura Berserk do Guts', emoji: '⚔️', preco: 375000, raridade: 'lendario', descricao: '+35 de defesa e +175 de HP (Berserk, nível 10) — Habilidade: ⚔️ Berserk (com HP abaixo de 60%, a armadura berserk sobe seu dano em +35%)', tipo: 'armadura', defesa: 35, hp: 175, nivelMin: 10 , habArmadura: { nome: 'Berserk', emoji: '⚔️', tipo: 'furia', chance: 100, valor: 35, desc: 'com HP abaixo de 60%, a armadura berserk sobe seu dano em +35%', ...{ limiar: 60 } } },
  armerza: { nome: 'Armadura da Erza', emoji: '⚔️', preco: 95000, raridade: 'epico', descricao: '+23 de defesa e +115 de HP (Fairy Tail, nível 8) — Habilidade: ⚔️ Armadura Adamantina (35% de chance de reequipar a Adamantina e absorver 40% do golpe recebido, curando metade do absorvido)', tipo: 'armadura', defesa: 23, hp: 115, nivelMin: 8 , habArmadura: { nome: 'Armadura Adamantina', emoji: '⚔️', tipo: 'absorver', chance: 35, valor: 40, desc: '35% de chance de reequipar a Adamantina e absorver 40% do golpe recebido, curando metade do absorvido' } },
  armalphonse: { nome: 'Armadura do Alphonse', emoji: '🤖', preco: 45000, raridade: 'raro', descricao: '+19 de defesa e +90 de HP (Fullmetal Alchemist, nível 5) — Habilidade: 🤖 Corpo de Aço (30% de chance do corpo de aço absorver 35% do golpe recebido e curar metade do absorvido)', tipo: 'armadura', defesa: 19, hp: 90, nivelMin: 5 , habArmadura: { nome: 'Corpo de Aço', emoji: '🤖', tipo: 'absorver', chance: 30, valor: 35, desc: '30% de chance do corpo de aço absorver 35% do golpe recebido e curar metade do absorvido' } },
  armkirito: { nome: 'Armadura do Kirito', emoji: '🖤', preco: 42000, raridade: 'raro', descricao: '+18 de defesa e +85 de HP (Sword Art Online, nível 5) — Habilidade: 🖤 Espadachim Negro (12% de chance de esquivar como o Espadachim Negro e negar o golpe recebido)', tipo: 'armadura', defesa: 18, hp: 85, nivelMin: 5 , habArmadura: { nome: 'Espadachim Negro', emoji: '🖤', tipo: 'atravessar', chance: 12, valor: 100, desc: '12% de chance de esquivar como o Espadachim Negro e negar o golpe recebido' } },
  armsusanoo: { nome: 'Armadura Susanoo', emoji: '👁️', preco: 425000, raridade: 'lendario', descricao: '+36 de defesa e +180 de HP (Naruto, nível 10) — Habilidade: 👁️ Costelas do Susanoo (40% de chance das costelas do Susanoo levantarem: +10% do HP máximo de absorção)', tipo: 'armadura', defesa: 36, hp: 180, nivelMin: 10 , habArmadura: { nome: 'Costelas do Susanoo', emoji: '👁️', tipo: 'escudo', chance: 40, valor: 10, desc: '40% de chance das costelas do Susanoo levantarem: +10% do HP máximo de absorção' } },
  armreidem: { nome: 'Armadura do Rei Demônio', emoji: '👹', preco: 450000, raridade: 'lendario', descricao: 'AMALDIÇOADA: +38 de defesa e +200 de HP, mas -8 de ataque (nível 10) — Habilidade: 👹 Pacto do Rei Demônio (40% de chance de refletir 30% do golpe recebido de volta no inimigo)', tipo: 'armadura', defesa: 38, hp: 200, ataque: -8, nivelMin: 10 , habArmadura: { nome: 'Pacto do Rei Demônio', emoji: '👹', tipo: 'reflexo', chance: 40, valor: 30, desc: '40% de chance de refletir 30% do golpe recebido de volta no inimigo' } },
  armvazio: { nome: 'Armadura Amaldiçoada do Vazio', emoji: '🕳️', preco: 110000, raridade: 'epico', descricao: 'AMALDIÇOADA: +25 de defesa e +130 de HP, mas -5 de ataque (nível 8) — Habilidade: 🕳️ Fenda do Vazio (14% de chance do golpe recebido cair numa fenda do vazio e não te acertar)', tipo: 'armadura', defesa: 25, hp: 130, ataque: -5, nivelMin: 8 , habArmadura: { nome: 'Fenda do Vazio', emoji: '🕳️', tipo: 'atravessar', chance: 14, valor: 100, desc: '14% de chance do golpe recebido cair numa fenda do vazio e não te acertar' } },
  armsangue: { nome: 'Armadura de Sangue', emoji: '🩸', preco: 95000, raridade: 'epico', descricao: 'AMALDIÇOADA: +23 de defesa e +120 de HP, mas -4 de ataque (nível 8) — Habilidade: 🩸 Sede da Armadura (35% de chance da armadura beber do inimigo: cura 15% do dano que você causa)', tipo: 'armadura', defesa: 23, hp: 120, ataque: -4, nivelMin: 8 , habArmadura: { nome: 'Sede da Armadura', emoji: '🩸', tipo: 'dreno', chance: 35, valor: 15, desc: '35% de chance da armadura beber do inimigo: cura 15% do dano que você causa' } },
  armmaldicao: { nome: 'Armadura da Maldição Eterna', emoji: '🌑', precoGold: 150000, raridade: 'mitico', descricao: 'AMALDIÇOADA: +40 de defesa e +220 de HP, mas -10 de ataque (nível 15) — Habilidade: 🌑 Maldição Eterna (45% de chance da maldição eterna devorar efeito negativo/cursed do inimigo)', tipo: 'armadura', defesa: 40, hp: 220, ataque: -10, nivelMin: 15 , habArmadura: { nome: 'Maldição Eterna', emoji: '🌑', tipo: 'anula', chance: 45, valor: 45, desc: '45% de chance da maldição eterna devorar efeito negativo/cursed do inimigo' } },
  // 🌟 Lendários dourados — só Gold, com efeitos reais na #anomalia e no #chefe.
  'lamina-dourada': { nome: 'Lâmina Dourada da Sants', emoji: '🗡️', precoGold: 125000, raridade: 'lendario', descricao: '+40 de ataque e +15% crítico — a lâmina que corta a própria anomalia (nível 10)', tipo: 'arma', ataque: 40, critico: 15, nivelMin: 10 },
  'cajado-portal': { nome: 'Cajado do Portal Dourado', emoji: '🔱', precoGold: 150000, raridade: 'lendario', descricao: '+38 de ataque e +120 de mana — canaliza o portal dourado (nível 12)', tipo: 'arma', ataque: 38, mana: 120, nivelMin: 12 },
  'arco-dourado': { nome: 'Arco Dourado da Caçada', emoji: '🏹', precoGold: 100000, raridade: 'lendario', descricao: '+35 de ataque e +25% crítico — nenhuma anomalia escapa da mira (nível 10)', tipo: 'arma', ataque: 35, critico: 25, nivelMin: 10 },
  'arm-sol': { nome: 'Armadura do Sol Dourado', emoji: '☀️', precoGold: 175000, raridade: 'lendario', descricao: '+45 de defesa e +250 de HP — o sol te protege até no escuro (nível 12) — Habilidade: ☀️ Luz do Sol Dourado (40% de chance da luz do sol te curar 6% do HP máximo na rodada)', tipo: 'armadura', defesa: 45, hp: 250, nivelMin: 12 , habArmadura: { nome: 'Luz do Sol Dourado', emoji: '☀️', tipo: 'cura', chance: 40, valor: 6, desc: '40% de chance da luz do sol te curar 6% do HP máximo na rodada' } },
  'arm-lua': { nome: 'Armadura da Lua Dourada', emoji: '🌙', precoGold: 140000, raridade: 'lendario', descricao: '+42 de defesa, +230 de HP e +60 de mana — a lua guarda quem usa (nível 12) — Habilidade: 🌙 Maré da Lua Dourada (40% de chance da maré da lua restaurar 12% da mana máxima na rodada)', tipo: 'armadura', defesa: 42, hp: 230, mana: 60, nivelMin: 12 , habArmadura: { nome: 'Maré da Lua Dourada', emoji: '🌙', tipo: 'mana', chance: 40, valor: 12, desc: '40% de chance da maré da lua restaurar 12% da mana máxima na rodada' } },
  'manto-guardiao': { nome: 'Manto Dourado do Guardião', emoji: '👑', precoGold: 200000, raridade: 'lendario', descricao: '+48 de defesa e +280 de HP — o manto de quem guarda a lanterna (nível 15) — Habilidade: 👑 Manto do Guardião (40% de chance do manto do guardião levantar: +12% do HP máximo de absorção)', tipo: 'armadura', defesa: 48, hp: 280, nivelMin: 15 , habArmadura: { nome: 'Manto do Guardião', emoji: '👑', tipo: 'escudo', chance: 40, valor: 12, desc: '40% de chance do manto do guardião levantar: +12% do HP máximo de absorção' } },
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
  // Armas de Mob Psycho 100 — só drop.
  'mob-guarda-chuva-psiquico': { nome: 'Guarda-Chuva Psíquico do Mob', emoji: '☂️', preco: 180000, raridade: 'epico', descricao: '+31 de ataque, +8 de crítico e +5 de defesa. Um guarda-chuva comum carregado de energia psíquica que entorta sozinho perto de espíritos (Mob Psycho 100) (nível 9)', tipo: 'arma', ataque: 31, critico: 8, defesa: 5, nivelMin: 9, dropOnly: true },
  'mob-sal-exorcista-reigen': { nome: 'Sal Exorcista Premium do Reigen', emoji: '🧂', preco: 150000, raridade: 'raro', descricao: 'CURSED BOA: +28 de ataque e +10% de final bom no labirinto. Sal de supermercado vendido como relíquia sagrada — curiosamente, funciona (Mob Psycho 100) (nível 7)', tipo: 'arma', ataque: 28, critico: 5, nivelMin: 7, cursedBoa: 'final-bom', dropOnly: true },
  // Armas de Noragami — só drop.
  'noragami-sekki': { nome: 'Sekki, a Katana de Yukine', emoji: '🗡️', preco: 250000, raridade: 'lendario', descricao: '+36 de ataque, +12 de crítico e +30 de mana. A lâmina sagrada que corta ayakashis e laços com o mundo dos mortos (Noragami) (nível 11)', tipo: 'arma', ataque: 36, critico: 12, mana: 30, nivelMin: 11, dropOnly: true },
  'noragami-leque-kofuku': { nome: 'Leque da Desgraça de Kofuku', emoji: '🪭', preco: 145000, raridade: 'raro', descricao: 'CURSED BOA: +27 de ataque e rouba vida do chefe (+8 HP por rodada). O leque da deusa da pobreza que abre buracos no destino alheio (Noragami) (nível 7)', tipo: 'arma', ataque: 27, critico: 6, nivelMin: 7, cursedBoa: 'rouba-vida', dropOnly: true },
  // Armas de Toilet-Bound Hanako-kun — só drop.
  'hanako-faca-hanako': { nome: 'Faca de Cozinha do Hanako', emoji: '🔪', preco: 260000, raridade: 'lendario', descricao: '+37 de ataque, +14 de crítico e +4 de defesa. A faca comum que o Sétimo Mistério usa para cortar fronteiras entre vivos e mortos (Toilet-Bound Hanako-kun) (nível 12)', tipo: 'arma', ataque: 37, critico: 14, defesa: 4, nivelMin: 12, dropOnly: true },
  'hanako-raiteijou-kou': { nome: 'Raiteijou do Kou', emoji: '🔱', preco: 190000, raridade: 'epico', descricao: '+32 de ataque, +40 de mana e +6 de defesa. O bastão exorcista que solta raios espirituais nas mãos de quem tem coração puro (Toilet-Bound Hanako-kun) (nível 10)', tipo: 'arma', ataque: 32, defesa: 6, mana: 40, nivelMin: 10, dropOnly: true },
  // Armas de Dandadan — só drop.
  'dandadan-taco-seiko': { nome: 'Taco Sagrado da Seiko', emoji: '🏏', preco: 165000, raridade: 'raro', descricao: '+29 de ataque, +8 de defesa e +20 de mana. O taco de beisebol abençoado que já expulsou espírito e alienígena na base da porrada (Dandadan) (nível 8)', tipo: 'arma', ataque: 29, defesa: 8, mana: 20, nivelMin: 8, dropOnly: true },
  'dandadan-nanoarmadura-serpo': { nome: 'Nanoarmadura Serpo', emoji: '🛸', preco: 220000, raridade: 'epico', descricao: 'CURSED BOA: +33 de ataque e rouba vida do chefe (+8 HP por rodada). Tecnologia alienígena que se molda ao corpo e drena a energia de quem você enfrenta (Dandadan) (nível 10)', tipo: 'arma', ataque: 33, critico: 10, defesa: 6, nivelMin: 10, cursedBoa: 'rouba-vida', dropOnly: true },
  // Armas de Chainsaw Man — só drop.
  'csm-motosserra-pochita': { nome: 'Motosserra de Pochita', emoji: '🪚', preco: 260000, raridade: 'lendario', descricao: '+38 de ataque. A serra que um dia foi o coração do Demônio Motosserra, ainda faminta por sangue. (Chainsaw Man) (nível 12)', tipo: 'arma', ataque: 38, critico: 12, defesa: 4, mana: 20, nivelMin: 12, dropOnly: true },
  'csm-prego-maldicao': { nome: 'Prego da Maldição', emoji: '🔩', preco: 190000, raridade: 'epico', descricao: '+32 de ataque. Cada estocada aproxima a mão esquelética que esmaga o alvo. (Chainsaw Man) (nível 10)', tipo: 'arma', ataque: 32, critico: 15, defesa: 2, mana: 25, nivelMin: 10, dropOnly: true },
  // Armas de Jujutsu Kaisen — só drop.
  'jjk-lamina-invertida-ceu': { nome: 'Lâmina Invertida do Céu', emoji: '🗡️', preco: 270000, raridade: 'lendario', descricao: '+39 de ataque. A adaga que anula qualquer técnica amaldiçoada que toca — até o Ilimitado treme. (Jujutsu Kaisen) (nível 12)', tipo: 'arma', ataque: 39, critico: 10, defesa: 5, mana: 15, nivelMin: 12, dropOnly: true },
  'jjk-espada-exterminio': { nome: 'Espada do Extermínio', emoji: '⚔️', preco: 200000, raridade: 'epico', descricao: '+33 de ataque. Uma katana carregada de energia amaldiçoada reversa, feita para exorcizar maldições de grau especial. (Jujutsu Kaisen) (nível 10)', tipo: 'arma', ataque: 33, critico: 14, defesa: 3, mana: 30, nivelMin: 10, dropOnly: true },
  // Armas de Re:Zero — só drop.
  'rezero-espada-dragao-reid': { nome: 'Espada do Dragão Reid', emoji: '🐉', preco: 270000, raridade: 'lendario', descricao: 'CURSED BOA: +39 de ataque e +10% de final bom no labirinto. A lâmina que só sai da bainha diante de um inimigo digno. (Re:Zero) (nível 12)', tipo: 'arma', ataque: 39, critico: 16, defesa: 8, mana: 10, nivelMin: 12, cursedBoa: 'final-bom', dropOnly: true },
  'rezero-maca-ferro-rem': { nome: 'Maça de Ferro da Rem', emoji: '🔗', preco: 150000, raridade: 'raro', descricao: '+28 de ataque. A bola de ferro com correntes da empregada oni mais devotada de Lugunica. (Re:Zero) (nível 8)', tipo: 'arma', ataque: 28, critico: 8, defesa: 6, nivelMin: 8, dropOnly: true },
  // Armas de Made in Abyss — só drop.
  'abyss-incinerador-reg': { nome: 'Incinerador do Reg', emoji: '🔥', preco: 210000, raridade: 'epico', descricao: 'CURSED BOA: +33 de ataque e rouba vida do chefe (+8 HP por rodada). O canhão de luz que apaga qualquer coisa — e apaga a memória de quem usa. (Made in Abyss) (nível 10)', tipo: 'arma', ataque: 33, critico: 10, defesa: 2, mana: 40, nivelMin: 10, cursedBoa: 'rouba-vida', dropOnly: true },
  'abyss-apito-branco': { nome: 'Apito Branco', emoji: '🤍', preco: 250000, raridade: 'lendario', descricao: '+36 de ataque. Forjado da alma de quem amou um explorador, só os lendários carregam um — e só ele abre as relíquias profundas. (Made in Abyss) (nível 11)', tipo: 'arma', ataque: 36, critico: 12, defesa: 7, mana: 50, nivelMin: 11, dropOnly: true },
  // Armas de Tokyo Ghoul — só drop.
  'tg-foice-quinque-juuzou': { nome: 'Foice Quinque do Juuzou', emoji: '🪓', preco: 155000, raridade: 'raro', descricao: '+28 de ataque. A quinque que o Juuzou gira como brinquedo, costurada com o número XIII (Tokyo Ghoul) (nível 8).', tipo: 'arma', ataque: 28, critico: 15, nivelMin: 8, dropOnly: true },
  'tg-kagune-rinkaku-kaneki': { nome: 'Kagune Rinkaku do Kaneki', emoji: '🦑', preco: 215000, raridade: 'epico', descricao: '+32 de ataque. Os tentáculos vermelhos que brotam das costas do Kaneki quando ele para de contar até mil (Tokyo Ghoul) (nível 10).', tipo: 'arma', ataque: 32, critico: 12, defesa: 4, nivelMin: 10, dropOnly: true },
  // Armas de Parasyte — só drop.
  'par-lamina-migi': { nome: 'Lâmina de Migi', emoji: '🔪', preco: 205000, raridade: 'epico', descricao: '+31 de ataque. A mão direita se abre em lâminas que pensam por conta própria (Parasyte) (nível 9).', tipo: 'arma', ataque: 31, critico: 14, nivelMin: 9, dropOnly: true },
  'par-garra-gotou': { nome: 'Garra Parasita de Gotou', emoji: '🦀', preco: 262000, raridade: 'lendario', descricao: 'CURSED BOA: +36 de ataque e rouba vida do chefe (+8 HP por rodada). Cinco parasitas num corpo só, famintos por qualquer coisa viva (Parasyte) (nível 12).', tipo: 'arma', ataque: 36, critico: 10, defesa: 5, nivelMin: 12, cursedBoa: 'rouba-vida', dropOnly: true },
  // Armas de Hellsing — só drop.
  'hel-baionetas-anderson': { nome: 'Baionetas Abençoadas de Anderson', emoji: '🗡️', preco: 220000, raridade: 'epico', descricao: '+32 de ataque. Lâminas consagradas que brotam das mangas do padre entre um \'amém\' e outro (Hellsing) (nível 10).', tipo: 'arma', ataque: 32, critico: 10, defesa: 4, nivelMin: 10, dropOnly: true },
  'hel-casull-jackal': { nome: 'Casull e Jackal de Alucard', emoji: '🔫', preco: 270000, raridade: 'lendario', descricao: '+38 de ataque. As pistolas monstruosas do Alucard, feitas pra matar monstros que nem deveriam existir (Hellsing) (nível 12).', tipo: 'arma', ataque: 38, critico: 16, nivelMin: 12, dropOnly: true },
  // Armas de Berserk — só drop.
  'ber-canhao-braco-guts': { nome: 'Canhão do Braço do Guts', emoji: '💥', preco: 235000, raridade: 'epico', descricao: '+33 de ataque. O braço de ferro do Espadachim Negro esconde um canhão que resolve conversa na base do estrondo (Berserk) (nível 11).', tipo: 'arma', ataque: 33, critico: 8, defesa: 6, nivelMin: 11, dropOnly: true },
  'ber-behelit-carmesim': { nome: 'Behelit Carmesim', emoji: '🥚', preco: 265000, raridade: 'lendario', descricao: 'CURSED BOA: +35 de ataque e +10% de final bom no labirinto. O ovo do rei supremo chora sangue e torce o destino a seu favor — por enquanto (Berserk) (nível 12).', tipo: 'arma', ataque: 35, critico: 18, mana: 50, nivelMin: 12, cursedBoa: 'final-bom', dropOnly: true },
  // Armas de Claymore — só drop.
  'clay-espada-de-clare': { nome: 'Espada Claymore de Clare', emoji: '🗡️', preco: 215000, raridade: 'epico', descricao: '+32 de ataque. A espada gigante que Clare herdou e carrega em busca de vingança (Claymore) (nível 10)', tipo: 'arma', ataque: 32, critico: 12, defesa: 4, mana: 20, nivelMin: 10, dropOnly: true },
  'clay-espada-de-teresa': { nome: 'Espada de Teresa do Sorriso', emoji: '✨', preco: 268000, raridade: 'lendario', descricao: '+37 de ataque. A lâmina da Claymore mais forte de sua geração, que sorria diante de qualquer Yoma (Claymore) (nível 12)', tipo: 'arma', ataque: 37, critico: 16, defesa: 6, mana: 30, nivelMin: 12, dropOnly: true },
  // Armas de Devilman Crybaby — só drop.
  'devil-garras-do-devilman': { nome: 'Garras do Devilman', emoji: '😈', preco: 228000, raridade: 'epico', descricao: '+33 de ataque. As garras que nasceram quando um coração humano venceu um demônio por dentro (Devilman Crybaby) (nível 11)', tipo: 'arma', ataque: 33, critico: 15, defesa: 3, mana: 25, nivelMin: 11, dropOnly: true },
  'devil-lanca-de-satan': { nome: 'Lança de Satan', emoji: '🔱', preco: 270000, raridade: 'lendario', descricao: 'CURSED BOA: +38 de ataque e rouba vida do chefe (+8 HP por rodada). A arma do anjo caído que só entendeu o amor quando já era tarde (Devilman Crybaby) (nível 12)', tipo: 'arma', ataque: 38, critico: 14, defesa: 5, mana: 40, nivelMin: 12, cursedBoa: 'rouba-vida', dropOnly: true },
  // Armas de The Promised Neverland — só drop.
  'neverland-arco-da-emma': { nome: 'Arco de Emma', emoji: '🏹', preco: 205000, raridade: 'epico', descricao: '+31 de ataque. O arco com que Emma enfrentou demônios muito maiores que ela sem recuar um passo (The Promised Neverland) (nível 10)', tipo: 'arma', ataque: 31, critico: 13, defesa: 3, mana: 20, nivelMin: 10, dropOnly: true },
  'neverland-caneta-de-minerva': { nome: 'Caneta de Minerva', emoji: '🖊️', preco: 252000, raridade: 'lendario', descricao: 'CURSED BOA: +35 de ataque e +10% de final bom no labirinto. A caneta que guarda o mapa e a promessa de um mundo sem fazendas (The Promised Neverland) (nível 12)', tipo: 'arma', ataque: 35, critico: 10, defesa: 4, mana: 50, nivelMin: 12, cursedBoa: 'final-bom', dropOnly: true },
  // Armas de Another — só drop.
  'another-guarda-chuva-da-mei': { nome: 'Guarda-Chuva da Mei', emoji: '☂️', preco: 148000, raridade: 'raro', descricao: '+27 de ataque. O guarda-chuva que Mei carrega nos dias de chuva em Yomiyama, sempre sozinha no fundo da sala (Another) (nível 7)', tipo: 'arma', ataque: 27, critico: 14, defesa: 2, mana: 15, nivelMin: 7, dropOnly: true },
  'another-boneca-de-misaki': { nome: 'Boneca de Misaki', emoji: '🪆', preco: 208000, raridade: 'epico', descricao: 'CURSED BOA: +32 de ataque e +10% de final bom no labirinto. Uma boneca da loja no porão, com um olho que parece acompanhar você (Another) (nível 10)', tipo: 'arma', ataque: 32, critico: 16, defesa: 3, mana: 35, nivelMin: 10, cursedBoa: 'final-bom', dropOnly: true },
  // Armas de Tensei Shitara Slime — só drop.
  'katana-de-rimuru': { nome: 'Katana de Rimuru', emoji: '🗡️', preco: 210000, raridade: 'epico', descricao: '+32 de ataque. Lâmina forjada em Tempest e banhada em magicula, corta o ar deixando um rastro azul (Tensei Shitara Slime) (nível 9)', tipo: 'arma', ataque: 32, critico: 12, defesa: 3, mana: 25, nivelMin: 9, dropOnly: true },
  'presa-de-veldora': { nome: 'Presa de Veldora', emoji: '🐉', preco: 265000, raridade: 'lendario', descricao: 'CURSED BOA: +37 de ataque e rouba vida do chefe (+8 HP por rodada). Presa arrancada do Dragão da Tempestade, ainda crepitando de raios (Tensei Shitara Slime) (nível 12)', tipo: 'arma', ataque: 37, critico: 16, defesa: 5, mana: 40, nivelMin: 12, cursedBoa: 'rouba-vida', dropOnly: true },
  // Armas de Overlord — só drop.
  'cajado-de-ainz-ooal-gown': { nome: 'Cajado de Ainz Ooal Gown', emoji: '💀', preco: 268000, raridade: 'lendario', descricao: 'CURSED BOA: +38 de ataque e +10% de final bom no labirinto. Cajado da guilda com sete serpentes e orbes de poder supremo (Overlord) (nível 12)', tipo: 'arma', ataque: 38, critico: 14, defesa: 4, mana: 50, nivelMin: 12, cursedBoa: 'final-bom', dropOnly: true },
  'lanca-de-shalltear': { nome: 'Lança Conta-Gotas de Shalltear', emoji: '🩸', preco: 195000, raridade: 'epico', descricao: '+31 de ataque. A lança vampírica bebe o sangue de cada golpe e devolve fôlego a quem a empunha (Overlord) (nível 9)', tipo: 'arma', ataque: 31, critico: 15, defesa: 2, mana: 20, nivelMin: 9, dropOnly: true },
  // Armas de Nanatsu no Taizai — só drop.
  'nanatsu-lostvayne': { nome: 'Lostvayne de Meliodas', emoji: '🐉', preco: 265000, raridade: 'lendario', descricao: '+38 de ataque. A espada sagrada que cria clones e devolve qualquer golpe com Full Counter (Nanatsu no Taizai) (nível 12)', tipo: 'arma', ataque: 38, critico: 14, defesa: 5, mana: 30, nivelMin: 12, dropOnly: true },
  'nanatsu-chastiefol': { nome: 'Chastiefol de King', emoji: '🧚', preco: 215000, raridade: 'epico', descricao: '+33 de ataque. A lança espiritual da Árvore Sagrada, que vira almofada, escudo ou enxame de lâminas (Nanatsu no Taizai) (nível 10)', tipo: 'arma', ataque: 33, critico: 13, defesa: 4, mana: 45, nivelMin: 10, dropOnly: true },
  // Armas e manto de Naruto Shippuden — só drop (Samehada, Kubikiribouchou e Armadura Susanoo já existiam).
  'naruto-kusanagi': { nome: 'Kusanagi do Sasuke', emoji: '⚡', preco: 215000, raridade: 'epico', descricao: '+32 de ataque. A lâmina que o Sasuke carrega canalizando o Chidori pela ponta — corta e eletrocuta no mesmo movimento (Naruto Shippuden) (nível 10)', tipo: 'arma', ataque: 32, critico: 14, defesa: 3, mana: 25, nivelMin: 10, dropOnly: true },
  'naruto-totsuka': { nome: 'Espada de Totsuka do Itachi', emoji: '🐦‍⬛', preco: 268000, raridade: 'lendario', descricao: 'CURSED BOA: +37 de ataque e rouba vida do chefe (+8 HP por rodada). A lâmina etérea do Susanoo do Itachi sela quem ela corta num genjutsu eterno (Naruto Shippuden) (nível 12)', tipo: 'arma', ataque: 37, critico: 12, defesa: 5, mana: 30, nivelMin: 12, cursedBoa: 'rouba-vida', dropOnly: true },
  'arm-manto-akatsuki': { nome: 'Manto da Akatsuki', emoji: '☁️', preco: 115000, raridade: 'epico', descricao: '+25 de defesa, +135 de HP e +35 de mana (Naruto Shippuden, nível 8) — nuvens vermelhas sobre o preto: quem vê, foge — Habilidade: ☁️ Nuvens Vermelhas (35% de chance das nuvens vermelhas intimidarem o inimigo: dano dele cai 25% na rodada)', tipo: 'armadura', defesa: 25, hp: 135, mana: 35, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Nuvens Vermelhas', emoji: '☁️', tipo: 'enfraquecer', chance: 35, valor: 25, desc: '35% de chance das nuvens vermelhas intimidarem o inimigo: dano dele cai 25% na rodada' } },
  // Armas e traje de The Eminence in Shadow — só drop.
  'shadow-garras-delta': { nome: 'Garras da Delta', emoji: '🐺', preco: 215000, raridade: 'epico', descricao: '+32 de ataque. As garras da fera do Shadow Garden rasgam armadura como papel — ela caça pelo faro e nunca solta a presa (The Eminence in Shadow) (nível 10)', tipo: 'arma', ataque: 32, critico: 15, defesa: 3, mana: 20, nivelMin: 10, dropOnly: true },
  'shadow-lamina-slime': { nome: 'Lâmina de Slime do Shadow', emoji: '🌑', preco: 268000, raridade: 'lendario', descricao: 'CURSED BOA: +38 de ataque e +10% de final bom no labirinto. A espada negra de slime que muda de forma na mão da Eminência — ninguém vê o corte, só o resultado (The Eminence in Shadow) (nível 12)', tipo: 'arma', ataque: 38, critico: 14, defesa: 5, mana: 35, nivelMin: 12, cursedBoa: 'final-bom', dropOnly: true },
  'arm-traje-slime': { nome: 'Traje de Slime do Shadow Garden', emoji: '🖤', preco: 125000, raridade: 'epico', descricao: '+26 de defesa, +140 de HP e +40 de mana (The Eminence in Shadow, nível 8) — o manto negro de slime que se molda no corpo e some na escuridão — Habilidade: 🖤 Sumir nas Sombras (14% de chance de sumir nas sombras e o golpe recebido passar direto)', tipo: 'armadura', defesa: 26, hp: 140, mana: 40, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Sumir nas Sombras', emoji: '🖤', tipo: 'atravessar', chance: 14, valor: 100, desc: '14% de chance de sumir nas sombras e o golpe recebido passar direto' } },
  // Mais The Eminence in Shadow (expansão) — só drop.
  'shadow-espada-alexia': { nome: 'Espada da Princesa Alexia', emoji: '👑', preco: 165000, raridade: 'raro', descricao: '+29 de ataque. A lâmina de treino que a Alexia afiou até virar arma de guerra — ela não aceita ser só enfeite da realeza (The Eminence in Shadow) (nível 8)', tipo: 'arma', ataque: 29, critico: 13, defesa: 3, mana: 20, nivelMin: 8, dropOnly: true },
  'shadow-espada-alpha': { nome: 'Espada de Slime da Alpha', emoji: '🌙', preco: 215000, raridade: 'epico', descricao: '+33 de ataque. A espada negra da Primeira Sombra dança em fios de slime que mudam de forma no meio do corte (The Eminence in Shadow) (nível 10)', tipo: 'arma', ataque: 33, critico: 14, defesa: 4, mana: 30, nivelMin: 10, dropOnly: true },
  'shadow-fios-john-smith': { nome: 'Fios de Slime do John Smith', emoji: '🎩', preco: 262000, raridade: 'lendario', descricao: 'CURSED BOA: +37 de ataque e rouba vida do chefe (+8 HP por rodada). Fios invisíveis de slime que cortam, prendem e drenam — o banqueiro das sombras cobra juros em sangue (The Eminence in Shadow) (nível 12)', tipo: 'arma', ataque: 37, critico: 16, defesa: 5, mana: 30, nivelMin: 12, cursedBoa: 'rouba-vida', dropOnly: true },
  'arm-uniforme-midgar': { nome: 'Uniforme da Academia Midgar', emoji: '🏫', preco: 50000, raridade: 'raro', descricao: '+20 de defesa, +95 de HP e +30 de mana (The Eminence in Shadow, nível 5) — o uniforme da academia de espadachins onde todo mundo finge ser mediano — Habilidade: 🏫 Espadachim Mediano (30% de chance do espadachim “mediano” somar +18% de dano no golpe)', tipo: 'armadura', defesa: 20, hp: 95, mana: 30, nivelMin: 5, dropOnly: true , habArmadura: { nome: 'Espadachim Mediano', emoji: '🏫', tipo: 'golpe', chance: 30, valor: 18, desc: '30% de chance do espadachim “mediano” somar +18% de dano no golpe' } },
  'acess-pingente-mitsugoshi': { nome: 'Pingente da Mitsugoshi', emoji: '🏙️', preco: 120000, raridade: 'epico', descricao: '+9 ataque, +7 defesa, +12% crítico e +60 HP (The Eminence in Shadow, nível 8) — o símbolo da companhia que vende o futuro e financia as sombras', tipo: 'acessorio', ataque: 9, defesa: 7, critico: 12, hp: 60, nivelMin: 8, dropOnly: true },
  // Armas e traje de Frieren — só drop.
  'frieren-machado-stark': { nome: 'Machado do Stark', emoji: '🪓', preco: 165000, raridade: 'raro', descricao: '+29 de ataque. O machado gigante do guerreiro que treme de medo — mas nunca recua um passo (Frieren) (nível 8)', tipo: 'arma', ataque: 29, critico: 10, defesa: 4, nivelMin: 8, dropOnly: true },
  'frieren-cajado-fern': { nome: 'Cajado da Fern', emoji: '🦋', preco: 215000, raridade: 'epico', descricao: '+32 de ataque. O cajado da aprendiz que conjura Zoltraak mais rápido que qualquer mago vivo (Frieren) (nível 10)', tipo: 'arma', ataque: 32, critico: 14, defesa: 3, mana: 35, nivelMin: 10, dropOnly: true },
  'frieren-cajado-frieren': { nome: 'Cajado da Frieren', emoji: '🌿', preco: 262000, raridade: 'lendario', descricao: 'CURSED BOA: +37 de ataque e +10% de final bom no labirinto. O cajado da maga de mil anos — quem o carrega enxerga o caminho que os outros não veem (Frieren) (nível 12)', tipo: 'arma', ataque: 37, critico: 14, defesa: 5, mana: 50, nivelMin: 12, cursedBoa: 'final-bom', dropOnly: true },
  'arm-traje-frieren': { nome: 'Traje de Maga Élfica da Frieren', emoji: '🌿', preco: 115000, raridade: 'epico', descricao: '+25 de defesa, +130 de HP e +45 de mana (Frieren, nível 8) — o manto branco de viagem da maga que atravessou mil anos sem pressa nenhuma — Habilidade: 🌿 Mana de Mil Anos (35% de chance de restaurar 10% da mana máxima na rodada)', tipo: 'armadura', defesa: 25, hp: 130, mana: 45, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Mana de Mil Anos', emoji: '🌿', tipo: 'mana', chance: 35, valor: 10, desc: '35% de chance de restaurar 10% da mana máxima na rodada' } },
  'acess-brincos-frieren': { nome: 'Brincos Vermelhos da Frieren', emoji: '🔴', preco: 115000, raridade: 'epico', descricao: '+8 ataque, +6 defesa, +12% crítico e +60 de mana (Frieren, nível 8) — os brincos que ela usa há séculos, presente de um tempo que já passou', tipo: 'acessorio', ataque: 8, defesa: 6, critico: 12, mana: 60, nivelMin: 8, dropOnly: true },
  // Itens de Charlotte — só drop.
  'charlotte-camera-nao': { nome: 'Câmera da Nao Tomori', emoji: '📷', preco: 165000, raridade: 'raro', descricao: '+29 de ataque. A câmera com que a Nao filma quem usa poder em público — prova, chantagem e convite pra Hoshinoumi num clique só (Charlotte) (nível 8)', tipo: 'arma', ataque: 29, critico: 15, defesa: 3, mana: 20, nivelMin: 8, dropOnly: true },
  'charlotte-poderes-yuu': { nome: 'Poderes Roubados do Yuu', emoji: '💫', preco: 262000, raridade: 'lendario', descricao: 'CURSED BOA: +37 de ataque e rouba vida do chefe (+8 HP por rodada). O arsenal de habilidades que o Yuu roubou pelo mundo inteiro — cada poder era de alguém (Charlotte) (nível 12)', tipo: 'arma', ataque: 37, critico: 15, defesa: 5, mana: 35, nivelMin: 12, cursedBoa: 'rouba-vida', dropOnly: true },
  'arm-uniforme-hoshinoumi': { nome: 'Uniforme da Academia Hoshinoumi', emoji: '🏫', preco: 115000, raridade: 'epico', descricao: '+25 de defesa, +130 de HP e +40 de mana (Charlotte, nível 8) — o uniforme da escola feita pra proteger adolescentes com poderes dos cientistas — Habilidade: 🏫 Proteção da Academia (35% de chance do uniforme anular efeito negativo/cursed do inimigo)', tipo: 'armadura', defesa: 25, hp: 130, mana: 40, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Proteção da Academia', emoji: '🏫', tipo: 'anula', chance: 35, valor: 35, desc: '35% de chance do uniforme anular efeito negativo/cursed do inimigo' } },
  'acess-oculos-shunsuke': { nome: 'Óculos do Shunsuke', emoji: '👓', preco: 115000, raridade: 'epico', descricao: '+8 ataque, +6 defesa, +12% crítico e +60 de mana (Charlotte, nível 8) — os óculos de quem viu o futuro vezes demais e pagou com a própria visão', tipo: 'acessorio', ataque: 8, defesa: 6, critico: 12, hp: 60, mana: 60, nivelMin: 8, dropOnly: true },
  // Itens de Sense Life — só drop.
  'sense-foice-lohan': { nome: 'Foice do Lohan', emoji: '🌾', preco: 165000, raridade: 'raro', descricao: '+29 de ataque. A foice do caçador de recompensas que fez uma promessa a um parceiro que se foi — quem tenta fugir dela trava no lugar (Sense Life) (nível 8)', tipo: 'arma', ataque: 29, critico: 13, defesa: 3, nivelMin: 8, dropOnly: true },
  'sense-soco-kaleb': { nome: 'Soco-Inglês do Kaleb', emoji: '🥊', preco: 215000, raridade: 'epico', descricao: '+32 de ataque. O soco-inglês do fugitivo mais procurado do país — ele confunde a cabeça do inimigo com a Transmissão e termina o serviço na mão (Sense Life) (nível 10)', tipo: 'arma', ataque: 32, critico: 15, defesa: 3, mana: 20, nivelMin: 10, dropOnly: true },
  'sense-fuzil-noah': { nome: 'Fuzil Autônomo do Noah', emoji: '🔭', preco: 262000, raridade: 'lendario', descricao: 'CURSED BOA: +37 de ataque e +10% de final bom no labirinto. O fuzil que é o Tributo do Noah: ele acorda sozinho quando a vida do dono tá em risco e dispara pra proteger (Sense Life) (nível 12)', tipo: 'arma', ataque: 37, critico: 15, defesa: 5, mana: 25, nivelMin: 12, cursedBoa: 'final-bom', dropOnly: true },
  'arm-uniforme-inquisidor': { nome: 'Uniforme de Inquisidor da CIF', emoji: '🕶️', preco: 115000, raridade: 'epico', descricao: '+25 de defesa, +130 de HP e +35 de mana (Sense Life, nível 8) — o uniforme da unidade de elite que caça portadores de Tributo e Dívida fora de controle — Habilidade: 🕶️ Interrogatório da CIF (18% de chance da pressão do inquisidor travar o inimigo: ele perde o ataque)', tipo: 'armadura', defesa: 25, hp: 130, mana: 35, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Interrogatório da CIF', emoji: '🕶️', tipo: 'atordoar', chance: 18, valor: 100, desc: '18% de chance da pressão do inquisidor travar o inimigo: ele perde o ataque' } },
  'acess-olhos-umbra': { nome: 'Olhos do Outro da Umbra', emoji: '👁️', preco: 115000, raridade: 'epico', descricao: '+8 ataque, +6 defesa, +12% crítico e +60 de mana (Sense Life, nível 8) — enxergar a luta pelos olhos de outra pessoa é a melhor mira que existe', tipo: 'acessorio', ataque: 8, defesa: 6, critico: 12, mana: 60, nivelMin: 8, dropOnly: true },
  // Itens de Skullgirls Mobile — só drop.
  'skull-cabelo-samson': { nome: 'Cabelo Parasita do Samson', emoji: '🎀', preco: 165000, raridade: 'raro', descricao: '+29 de ataque. Os fios vivos do Samson mordem junto a cada golpe — boca e dentes escondidos no cabelo (Skullgirls Mobile) (nível 8)', tipo: 'arma', ataque: 29, critico: 13, defesa: 3, nivelMin: 8, dropOnly: true },
  'skull-seringa-valentine': { nome: 'Seringa da Valentine', emoji: '💉', preco: 215000, raridade: 'epico', descricao: 'CURSED BOA: +32 de ataque e rouba vida do chefe (+8 HP por rodada). A seringa da enfermeira ninja drena o paciente e devolve pra médica (Skullgirls Mobile) (nível 10)', tipo: 'arma', ataque: 32, critico: 15, defesa: 3, mana: 20, nivelMin: 10, cursedBoa: 'rouba-vida', dropOnly: true },
  'skull-coracao-caveira': { nome: 'Coração de Caveira', emoji: '💀', preco: 262000, raridade: 'lendario', descricao: 'CURSED BOA: +37 de ataque e +10% de final bom no labirinto. O artefato que concede um desejo a uma mulher de coração impuro — e a transforma na próxima Skullgirl (Skullgirls Mobile) (nível 12)', tipo: 'arma', ataque: 37, critico: 15, defesa: 5, mana: 40, nivelMin: 12, cursedBoa: 'final-bom', dropOnly: true },
  'arm-uniforme-egret': { nome: 'Uniforme dos Egrets', emoji: '👑', preco: 115000, raridade: 'epico', descricao: '+25 de defesa, +130 de HP e +35 de mana (Skullgirls Mobile, nível 8) — o uniforme da guarda real de Canopy, que morre pela princesa sem piscar — Habilidade: 👑 Guarda Real de Canopy (35% de chance da guarda real levantar escudo: +8% do HP máximo de absorção)', tipo: 'armadura', defesa: 25, hp: 130, mana: 35, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Guarda Real de Canopy', emoji: '👑', tipo: 'escudo', chance: 35, valor: 8, desc: '35% de chance da guarda real levantar escudo: +8% do HP máximo de absorção' } },
  'acess-chapeu-cerebella': { nome: 'Chapéu Vice-Versa da Cerebella', emoji: '🎪', preco: 115000, raridade: 'epico', descricao: '+8 ataque, +6 defesa, +12% crítico e +60 de mana (Skullgirls Mobile, nível 8) — o chapéu vivo de dois braços musculosos que aplaude, levanta e esmaga por você', tipo: 'acessorio', ataque: 8, defesa: 6, critico: 12, mana: 60, nivelMin: 8, dropOnly: true },
  // Itens de MOBA (LoL/Dota/Mobile Legends) — só drop.
  'moba-gancho-pudge': { nome: 'Gancho de Carne do Pudge', emoji: '🪝', preco: 165000, raridade: 'raro', descricao: '+29 de ataque. O gancho enferrujado do Açougueiro: ele voa, morde a carne e puxa a presa pra podridão (Dota 2, nível 7)', tipo: 'arma', ataque: 29, nivelMin: 7, dropOnly: true },
  'moba-adagas-gusion': { nome: 'Adagas do Gusion', emoji: '🗡️', preco: 215000, raridade: 'epico', descricao: '+32 de ataque e +12% de crítico. As adagas marcadas do assassino de Eruditio voltam pra mão dele rasgando tudo no caminho (Mobile Legends, nível 9)', tipo: 'arma', ataque: 32, critico: 12, nivelMin: 9, dropOnly: true },
  'moba-orbes-invoker': { nome: 'Orbes do Invoker', emoji: '🔮', preco: 262000, raridade: 'lendario', descricao: 'CURSED BOA: +37 de ataque e +10% de final bom no labirinto. Quas, Wex e Exort girando na sua mão — dez magias esperando a combinação certa (Dota 2, nível 11)', tipo: 'arma', ataque: 37, nivelMin: 11, cursedBoa: 'final-bom', dropOnly: true },
  'arm-manto-invocador': { nome: 'Manto do Invocador', emoji: '🧙', preco: 115000, raridade: 'epico', descricao: '+25 de defesa, +130 de HP e +35 de mana (MOBA, nível 8) — o manto de quem comanda campeões de fora da arena, com Flash e Ignite no bolso — Habilidade: ⚡ Flash do Invocador (14% de chance de dar Flash e sair do golpe recebido)', tipo: 'armadura', defesa: 25, hp: 130, mana: 35, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Flash do Invocador', emoji: '⚡', tipo: 'atravessar', chance: 14, valor: 100, desc: '14% de chance de dar Flash e sair do golpe recebido' } },
  'acess-sentinela-ward': { nome: 'Sentinela de Visão', emoji: '👁️', preco: 115000, raridade: 'epico', descricao: '+8 ataque, +6 defesa, +12% crítico e +60 de mana (MOBA, nível 8) — a ward plantada no rio enxerga o gank antes dele acontecer', tipo: 'acessorio', ataque: 8, defesa: 6, critico: 12, mana: 60, nivelMin: 8, dropOnly: true },
  // Itens de Genshin Impact (Teyvat) — só drop.
  'genshin-arco-amos': { nome: 'Arco de Amos', emoji: '🏹', preco: 165000, raridade: 'raro', descricao: '+29 de ataque e +8% de crítico. O arco lendário de Mondstadt: quanto mais tempo a flecha voa, mais forte ela acerta (Genshin Impact, nível 7)', tipo: 'arma', ataque: 29, critico: 8, nivelMin: 7, dropOnly: true },
  'genshin-baculo-homa': { nome: 'Báculo de Homa', emoji: '🔥', preco: 215000, raridade: 'epico', descricao: '+32 de ataque e +12% de crítico. A lança da Hu Tao, feita pra quem luta com um pé no além: o fogo dela queima mais forte quanto menos vida resta (Genshin Impact, nível 9)', tipo: 'arma', ataque: 32, critico: 12, nivelMin: 9, dropOnly: true },
  'genshin-lanca-jade-primordial': { nome: 'Lança de Jade Primordial', emoji: '🗡️', preco: 215000, raridade: 'epico', descricao: '+33 de ataque e +10% de crítico. A lança de jade do Xiao, o Yaksha Vigilante: ela já atravessou deuses e demônios por dois mil anos e continua afiada como o vento de Liyue (Genshin Impact, nível 10)', tipo: 'arma', ataque: 33, critico: 10, nivelMin: 10, dropOnly: true },
  'genshin-cortadora-neblina': { nome: 'Cortadora da Neblina Reforjada', emoji: '🌫️', preco: 262000, raridade: 'lendario', descricao: 'CURSED BOA: +37 de ataque e +10% de final bom no labirinto. A espada de Inazuma que corta até a névoa do mar — e o caminho de volta pra casa (Genshin Impact, nível 11)', tipo: 'arma', ataque: 37, nivelMin: 11, cursedBoa: 'final-bom', dropOnly: true },
  'arm-manto-arconte': { nome: 'Manto do Arconte', emoji: '🌟', preco: 115000, raridade: 'epico', descricao: '+25 de defesa, +130 de HP e +35 de mana (Genshin Impact, nível 8) — o manto de quem carrega uma nação inteira nas costas e uma Visão no peito — Habilidade: 🌟 Pressão Divina (35% de chance da pressão do Arconte pesar no inimigo: dano dele cai 25% na rodada)', tipo: 'armadura', defesa: 25, hp: 130, mana: 35, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Pressão Divina', emoji: '🌟', tipo: 'enfraquecer', chance: 35, valor: 25, desc: '35% de chance da pressão do Arconte pesar no inimigo: dano dele cai 25% na rodada' } },
  'acess-visao-eletro': { nome: 'Visão Electro', emoji: '⚡', preco: 115000, raridade: 'epico', descricao: '+8 ataque, +6 defesa, +12% crítico e +60 de mana (Genshin Impact, nível 8) — a gema que os deuses dão pra quem tem uma ambição grande demais pra caber no peito', tipo: 'acessorio', ataque: 8, defesa: 6, critico: 12, mana: 60, nivelMin: 8, dropOnly: true },
  // Armaduras e itens equipáveis dos animes — só drop (Berserk já tinha a Armadura Berserk do Guts).
  'arm-uniforme-mob': { nome: 'Uniforme Escolar do Mob', emoji: '🎒', preco: 45000, raridade: 'raro', descricao: '+19 de defesa e +90 de HP (Mob Psycho 100, nível 5) — Habilidade: 🎒 ???% (com HP abaixo de 50%, as emoções explodem e seu dano sobe +25%)', tipo: 'armadura', defesa: 19, hp: 90, nivelMin: 5, dropOnly: true , habArmadura: { nome: '???%', emoji: '🎒', tipo: 'furia', chance: 100, valor: 25, desc: 'com HP abaixo de 50%, as emoções explodem e seu dano sobe +25%', ...{ limiar: 50 } } },
  'acess-cachecol-yato': { nome: 'Cachecol do Yato', emoji: '🧣', preco: 120000, raridade: 'epico', descricao: '+8 ataque, +8 defesa, +10% crítico e +60 HP (Noragami, nível 8)', tipo: 'acessorio', ataque: 8, defesa: 8, critico: 10, hp: 60, nivelMin: 8, dropOnly: true },
  'arm-uniforme-kamome': { nome: 'Uniforme da Academia Kamome', emoji: '🏫', preco: 45000, raridade: 'raro', descricao: '+19 de defesa, +90 de HP e +30 de mana (Toilet-Bound Hanako-kun, nível 5) — Habilidade: 🏫 Selo da Academia Kamome (30% de chance do selo da academia anular efeito negativo/cursed do inimigo)', tipo: 'armadura', defesa: 19, hp: 90, mana: 30, nivelMin: 5, dropOnly: true , habArmadura: { nome: 'Selo da Academia Kamome', emoji: '🏫', tipo: 'anula', chance: 30, valor: 30, desc: '30% de chance do selo da academia anular efeito negativo/cursed do inimigo' } },
  'acess-brincos-momo': { nome: 'Brincos da Momo', emoji: '✨', preco: 50000, raridade: 'raro', descricao: '+6 ataque, +7 defesa, +12% crítico e +40 de mana (Dandadan, nível 5)', tipo: 'acessorio', ataque: 6, defesa: 7, critico: 12, mana: 40, nivelMin: 5, dropOnly: true },
  'arm-uniforme-seguranca-publica': { nome: 'Uniforme da Segurança Pública', emoji: '🪚', preco: 110000, raridade: 'epico', descricao: '+25 de defesa e +130 de HP (Chainsaw Man, nível 8) — Habilidade: 🪚 Medo do Demônio (18% de chance do inimigo travar de medo do demônio: ele perde o ataque)', tipo: 'armadura', defesa: 25, hp: 130, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Medo do Demônio', emoji: '🪚', tipo: 'atordoar', chance: 18, valor: 100, desc: '18% de chance do inimigo travar de medo do demônio: ele perde o ataque' } },
  'arm-uniforme-jujutsu': { nome: 'Uniforme da Escola Jujutsu', emoji: '🌀', preco: 120000, raridade: 'epico', descricao: '+26 de defesa, +135 de HP e +40 de mana (Jujutsu Kaisen, nível 8) — Habilidade: 🌀 Punho Divergente (35% de chance do Punho Divergente somar +22% de dano no golpe)', tipo: 'armadura', defesa: 26, hp: 135, mana: 40, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Punho Divergente', emoji: '🌀', tipo: 'golpe', chance: 35, valor: 22, desc: '35% de chance do Punho Divergente somar +22% de dano no golpe' } },
  'arm-manto-emilia': { nome: 'Manto de Gelo da Emilia', emoji: '❄️', preco: 110000, raridade: 'epico', descricao: '+24 de defesa, +120 de HP e +60 de mana (Re:Zero, nível 8) — Habilidade: ❄️ Gelo da Emilia (35% de chance do gelo da Emilia congelar o inimigo: -13 HP por rodada por 3 rodadas)', tipo: 'armadura', defesa: 24, hp: 120, mana: 60, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Gelo da Emilia', emoji: '❄️', tipo: 'dot', chance: 35, valor: 13, desc: '35% de chance do gelo da Emilia congelar o inimigo: -13 HP por rodada por 3 rodadas', ...{ tipoEfeito: 'congelado' } } },
  'acess-apito-vermelho': { nome: 'Apito Vermelho de Explorador', emoji: '🎒', preco: 45000, raridade: 'raro', descricao: '+5 ataque, +8 defesa, +50 HP e +30 de mana (Made in Abyss, nível 5)', tipo: 'acessorio', ataque: 5, defesa: 8, hp: 50, mana: 30, nivelMin: 5, dropOnly: true },
  'acess-mascara-kaneki': { nome: 'Máscara de Ghoul do Kaneki', emoji: '🎭', preco: 125000, raridade: 'epico', descricao: '+10 ataque, +6 defesa, +14% crítico e +70 HP (Tokyo Ghoul, nível 8)', tipo: 'acessorio', ataque: 10, defesa: 6, critico: 14, hp: 70, nivelMin: 8, dropOnly: true },
  'acess-luva-migi': { nome: 'Luva de Migi', emoji: '✋', preco: 50000, raridade: 'raro', descricao: '+7 ataque, +6 defesa e +14% crítico (Parasyte, nível 5)', tipo: 'acessorio', ataque: 7, defesa: 6, critico: 14, nivelMin: 5, dropOnly: true },
  'arm-manto-alucard': { nome: 'Manto Vermelho do Alucard', emoji: '🩸', preco: 375000, raridade: 'lendario', descricao: '+35 de defesa, +175 de HP e +50 de mana (Hellsing, nível 10) — Habilidade: 🩸 Sangue do No-Life King (40% de chance de drenar o inimigo: cura 18% do dano que você causa)', tipo: 'armadura', defesa: 35, hp: 175, mana: 50, nivelMin: 10, dropOnly: true , habArmadura: { nome: 'Sangue do No-Life King', emoji: '🩸', tipo: 'dreno', chance: 40, valor: 18, desc: '40% de chance de drenar o inimigo: cura 18% do dano que você causa' } },
  'arm-uniforme-claymore': { nome: 'Uniforme Claymore', emoji: '⚔️', preco: 100000, raridade: 'epico', descricao: '+25 de defesa e +125 de HP (Claymore, nível 8) — Habilidade: ⚔️ Despertar Yoma (inimigo com HP abaixo de 35% toma +40% de dano do despertar yoma)', tipo: 'armadura', defesa: 25, hp: 125, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Despertar Yoma', emoji: '⚔️', tipo: 'execucao', chance: 100, valor: 40, desc: 'inimigo com HP abaixo de 35% toma +40% de dano do despertar yoma', ...{ limiar: 35 } } },
  'acess-asas-devilman': { nome: 'Asas do Devilman', emoji: '😈', preco: 120000, raridade: 'epico', descricao: '+10 ataque, +8 defesa, +12% crítico e +80 HP (Devilman Crybaby, nível 8)', tipo: 'acessorio', ataque: 10, defesa: 8, critico: 12, hp: 80, nivelMin: 8, dropOnly: true },
  'arm-uniforme-grace-field': { nome: 'Uniforme de Grace Field', emoji: '🏡', preco: 40000, raridade: 'raro', descricao: '+18 de defesa e +85 de HP (The Promised Neverland, nível 5) — Habilidade: 🏡 Fuga de Grace Field (12% de chance de escapar do golpe recebido como quem fugiu da fazenda)', tipo: 'armadura', defesa: 18, hp: 85, nivelMin: 5, dropOnly: true , habArmadura: { nome: 'Fuga de Grace Field', emoji: '🏡', tipo: 'atravessar', chance: 12, valor: 100, desc: '12% de chance de escapar do golpe recebido como quem fugiu da fazenda' } },
  'acess-tapa-olho-mei': { nome: 'Tapa-Olho da Mei', emoji: '👁️', preco: 45000, raridade: 'raro', descricao: '+5 ataque, +6 defesa, +14% crítico e +40 de mana (Another, nível 5)', tipo: 'acessorio', ataque: 5, defesa: 6, critico: 14, mana: 40, nivelMin: 5, dropOnly: true },
  'arm-manto-tempest': { nome: 'Manto de Tempest', emoji: '🩵', preco: 125000, raridade: 'epico', descricao: '+26 de defesa, +140 de HP e +40 de mana (Tensei Shitara Slime, nível 8) — Habilidade: 🩵 Predador de Tempest (35% de chance de absorver 40% do golpe recebido e curar metade do absorvido)', tipo: 'armadura', defesa: 26, hp: 140, mana: 40, nivelMin: 8, dropOnly: true , habArmadura: { nome: 'Predador de Tempest', emoji: '🩵', tipo: 'absorver', chance: 35, valor: 40, desc: '35% de chance de absorver 40% do golpe recebido e curar metade do absorvido' } },
  'arm-armadura-albedo': { nome: 'Armadura Negra de Albedo', emoji: '🖤', preco: 425000, raridade: 'lendario', descricao: '+37 de defesa, +185 de HP e +40 de mana (Overlord, nível 10) — Habilidade: 🖤 Hermes Trismegisto (40% de chance da armadura negra refletir 30% do golpe recebido de volta no inimigo)', tipo: 'armadura', defesa: 37, hp: 185, mana: 40, nivelMin: 10, dropOnly: true , habArmadura: { nome: 'Hermes Trismegisto', emoji: '🖤', tipo: 'reflexo', chance: 40, valor: 30, desc: '40% de chance da armadura negra refletir 30% do golpe recebido de volta no inimigo' } },
  'arm-armadura-escanor': { nome: 'Armadura Sagrada de Escanor', emoji: '☀️', preco: 400000, raridade: 'lendario', descricao: '+36 de defesa e +180 de HP (Nanatsu no Taizai, nível 10) — Habilidade: ☀️ Sol Cruel (40% de chance do Sol Cruel queimar o inimigo: -16 HP por rodada por 3 rodadas)', tipo: 'armadura', defesa: 36, hp: 180, nivelMin: 10, dropOnly: true , habArmadura: { nome: 'Sol Cruel', emoji: '☀️', tipo: 'dot', chance: 40, valor: 16, desc: '40% de chance do Sol Cruel queimar o inimigo: -16 HP por rodada por 3 rodadas', ...{ tipoEfeito: 'queimadura' } } },
  'arm-uniforme-tokiwadai': { nome: 'Uniforme de Tokiwadai', emoji: '⚡', preco: 45000, raridade: 'raro', descricao: '+19 de defesa, +90 de HP e +40 de mana (Toaru/Academy City, nível 5) — Habilidade: ⚡ Campo Eletromagnético (30% de chance do campo eletromagnético refletir 20% do golpe recebido)', tipo: 'armadura', defesa: 19, hp: 90, mana: 40, nivelMin: 5, dropOnly: true , habArmadura: { nome: 'Campo Eletromagnético', emoji: '⚡', tipo: 'reflexo', chance: 30, valor: 20, desc: '30% de chance do campo eletromagnético refletir 20% do golpe recebido' } },
  'arm-armadura-monarca': { nome: 'Armadura do Monarca das Sombras', emoji: '🖤', preco: 425000, raridade: 'lendario', descricao: '+37 de defesa, +185 de HP e +50 de mana (Solo Leveling, nível 10) — Habilidade: 🖤 Sombras do Monarca (40% de chance das sombras do Monarca levantarem escudo: +10% do HP máximo de absorção)', tipo: 'armadura', defesa: 37, hp: 185, mana: 50, nivelMin: 10, dropOnly: true , habArmadura: { nome: 'Sombras do Monarca', emoji: '🖤', tipo: 'escudo', chance: 40, valor: 10, desc: '40% de chance das sombras do Monarca levantarem escudo: +10% do HP máximo de absorção' } },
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


// ---------------------------------------------------------------------------
// ARCANAS: cartas equipáveis de build (inspirado nas variantes do
// Skullgirls Mobile, mas com efeitos próprios da anomalia). Compra com
// moedas em #arcanas, equipa até 3 de uma vez com #arcana <nome> (tocar de
// novo desequipa). Efeitos valem de verdade no #chefe, nas #ondas e no
// PvP/arena (motor em index.js); hpPct/ataque/defesa/critico entram direto
// no estatisticasRpg. cortaCura corta a cura DO INIMIGO (regeneração e
// dreno do chefe; regen/rouba-vida/pet/raça do oponente no PvP).
export const MAX_ARCANAS_EQUIPADAS = 3;
export const ARCANAS_RPG = {
  'ferida-aberta': { nome: 'Arcana da Ferida Aberta', emoji: '🩸', preco: 180000, raridade: 'epico', desc: 'Corta a cura do inimigo em 50% — regeneração, dreno e rouba-vida dele valem metade', cortaCura: 50 },
  'coracao-gigante': { nome: 'Arcana do Coração Gigante', emoji: '❤️', preco: 90000, raridade: 'raro', desc: '+12% de HP máximo', hpPct: 12 },
  'lamina-arcana': { nome: 'Arcana da Lâmina Arcana', emoji: '🗡️', preco: 90000, raridade: 'raro', desc: '+8% de dano no chefe, nas ondas e no PvP', dano: 8 },
  'muralha-viva': { nome: 'Arcana da Muralha Viva', emoji: '🧱', preco: 90000, raridade: 'raro', desc: 'Sofre 8% menos dano', reducao: 8 },
  'passo-fantasma': { nome: 'Arcana do Passo Fantasma', emoji: '👻', preco: 160000, raridade: 'epico', desc: '+10% de chance de desviar de qualquer golpe', esquiva: 10 },
  'fonte-viva': { nome: 'Arcana da Fonte Viva', emoji: '💚', preco: 160000, raridade: 'epico', desc: 'Sua cura vale +30% e regenera +3 HP por rodada', curaPropria: 30, regen: 3 },
  'sede-eterna': { nome: 'Arcana da Sede Eterna', emoji: '🧛', preco: 180000, raridade: 'epico', desc: 'Rouba vida: cura 6% do dano que você causa', roubaVida: 6 },
  'casca-arcana': { nome: 'Arcana da Casca Arcana', emoji: '🛡️', preco: 100000, raridade: 'raro', desc: 'Começa toda luta com escudo de 12% do seu HP máximo', escudoInicial: 12 },
  'veu-anti-maldicao': { nome: 'Arcana do Véu Anti-Maldição', emoji: '🌙', preco: 150000, raridade: 'epico', desc: '20% de chance de anular efeito cursed e efeito negativo do chefe', anulacursed: 20 },
  'espelho-quebrado': { nome: 'Arcana do Espelho Quebrado', emoji: '🪞', preco: 280000, raridade: 'lendario', desc: 'Reflete 12% do dano recebido de volta no inimigo', reflexao: 12 },
  'olho-executador': { nome: 'Arcana do Olho do Executador', emoji: '👁️', preco: 280000, raridade: 'lendario', desc: '+30% de dano em inimigo com 30% ou menos de HP e +4% de crítico', execucao: 30, limiar: 30, critico: 4 },
  'coroa-fortuna': { nome: 'Arcana da Coroa da Fortuna', emoji: '👑', preco: 300000, raridade: 'lendario', desc: '+1,5% de chance de anomalia lendária, enigmas +10% e +5% de final bom', lendaria: 1.5, enigma: 10, finalBom: 0.05 },
  'purificacao': { nome: 'Arcana da Purificação', emoji: '✨', preco: 180000, raridade: 'epico', desc: 'No começo de cada rodada da luta, 60% de chance de remover 1 efeito negativo de você (veneno, queimadura, maldição, medo, congelamento...)', limpaEfeito: 60 },
  'retorno-maldito': { nome: 'Arcana do Retorno Maldito', emoji: '🔁', preco: 300000, raridade: 'lendario', desc: '35% de chance de refletir efeito negativo de volta no inimigo — ele sofre o efeito no seu lugar', refleteEfeito: 35 },
  // ARCANAS CURSED: a maldição morde você primeiro — efeito negativo em
  // quem equipa, em troca de um efeito MAIS FORTE no inimigo. Os valores
  // negativos entram nas mesmas chaves do motor (hpPct/reducao/curaPropria/
  // critico), então a desvantagem vale de verdade no chefe/ondas/PvP/arena.
  'pacto-carmesim': { nome: 'Arcana Amaldiçoada do Pacto Carmesim', emoji: '🫀', preco: 260000, raridade: 'lendario', cursed: true, desc: '☠️ CURSED: você perde 12% do HP máximo, mas seu dano no inimigo sobe +18%', hpPct: -12, dano: 18 },
  'espinhos-abismo': { nome: 'Arcana Amaldiçoada dos Espinhos do Abismo', emoji: '🌵', preco: 280000, raridade: 'lendario', cursed: true, desc: '☠️ CURSED: você sofre +10% de dano, mas reflete 18% de todo golpe de volta no inimigo', reducao: -10, reflexao: 18 },
  'fome-vazio': { nome: 'Arcana Amaldiçoada da Fome do Vazio', emoji: '🕳️', preco: 260000, raridade: 'lendario', cursed: true, desc: '☠️ CURSED: sua cura vale 40% menos, mas inimigo com 35% ou menos de HP toma +40% de dano seu', curaPropria: -40, execucao: 40, limiar: 35 },
  'sede-cega': { nome: 'Arcana Amaldiçoada da Sede Cega', emoji: '🦇', preco: 260000, raridade: 'lendario', cursed: true, desc: '☠️ CURSED: você perde 10% de crítico, mas rouba vida do inimigo: cura 10% do dano que você causa', critico: -10, roubaVida: 10 },
  'chaga-aberta': { nome: 'Arcana Amaldiçoada da Chaga Aberta', emoji: '🩹', preco: 250000, raridade: 'lendario', cursed: true, desc: '☠️ CURSED: você sofre +8% de dano, mas a cura do inimigo é cortada em 50% e seu dano sobe +8%', reducao: -8, cortaCura: 50, dano: 8 },
};
// Arcanas equipadas válidas (sem duplicar, no máximo MAX_ARCANAS_EQUIPADAS).
export function arcanasAtivasRpg(jogador) {
  const lista = Array.isArray(jogador?.arcanasEquipadas) ? jogador.arcanasEquipadas : [];
  return [...new Set(lista.filter((id) => ARCANAS_RPG[id]))].slice(0, MAX_ARCANAS_EQUIPADAS);
}
// Soma de um efeito das arcanas equipadas. Tetos: cortaCura nunca passa de
// 50% (nem empilhando com outra fonte) e curaPropria nunca passa de +50%.
export function bonusArcana(jogador, tipo) {
  let soma = 0;
  for (const id of arcanasAtivasRpg(jogador)) soma += ARCANAS_RPG[id][tipo] || 0;
  if (tipo === 'cortaCura') soma = Math.min(50, soma);
  if (tipo === 'curaPropria') soma = Math.max(-75, Math.min(50, soma));
  if (tipo === 'reducao') soma = Math.max(-25, soma); // cursed empilhada tem teto de castigo
  if (tipo === 'limpaEfeito') soma = Math.min(80, soma);
  if (tipo === 'refleteEfeito') soma = Math.min(50, soma);
  return soma;
}
export function textoArcanasEquipadas(jogador) {
  const ativas = arcanasAtivasRpg(jogador);
  if (!ativas.length) return null;
  return ativas.map((id) => `${ARCANAS_RPG[id].emoji} ${ARCANAS_RPG[id].nome}`).join(' · ');
}

export function novoJogadorRpg(aleatorio = Math.random) {
  const racaNascimento = sortearRacaNascimento(aleatorio);
  return {
    moedas: 100, banco: 0, xp: 0, inventario: {},
    ultimoDaily: 0, ultimoTrabalho: 0, ultimoRoubo: 0,
    casadoCom: null, pedidoCasamentoDe: null,
    relacionamento: null, pedidoNamoroDe: null, antiRouboAte: 0,
    classe: null, profissao: null, hpAtual: null, manaAtual: null,
    pityMitico: 0, pityEpico: 0, classeDestaque: null, garantidoDestaque: false,
    raca: racaNascimento, racaNascimento, racaNascimentoPendente: true, racaEstagio: 1, trocasRaca: 0,
    equipamentos: { arma: null, armadura: null, acessorio: null },
    arcanas: [], arcanasEquipadas: [],
    sombrasExtraidas: 0, esquadraoSombras: [], sombrasAtivas: [], sombrasAtivasDefinidas: false,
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
  const tinhaRegistro = Object.prototype.hasOwnProperty.call(dados, jid) && dados[jid] != null;
  if (!dados[jid] || typeof dados[jid] !== 'object') {
    dados[jid] = novoJogadorRpg();
    // Registro antigo corrompido não é jogador novo: não rerrola a raça.
    if (tinhaRegistro) {
      dados[jid].raca = RACA_INICIAL_RPG;
      dados[jid].racaNascimento = null;
      dados[jid].racaNascimentoPendente = false;
    }
  }
  const j = dados[jid];
  // Defaults de registro EXISTENTE nunca sorteiam raça aqui: legado sem
  // raça fica Humano padrão até a migração de estreia sortear (startup).
  const padraoExistente = novoJogadorRpg(() => 0);
  padraoExistente.raca = RACA_INICIAL_RPG;
  padraoExistente.racaNascimento = null;
  padraoExistente.racaNascimentoPendente = false;
  for (const [chave, valor] of Object.entries(padraoExistente)) {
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
  // Classe renomeada/fundida (Yuu -> Ceifador Caolho): migra o id antigo
  // pra classe nova em uso, guardadas e rolagem pendente, sem duplicar.
  if (ALIAS_CLASSE_RPG[j.classe]) j.classe = ALIAS_CLASSE_RPG[j.classe];
  if (Array.isArray(j.classesGuardadas)) {
    const vistasGuardadas = new Set();
    j.classesGuardadas = j.classesGuardadas.map((id) => idClasseRpg(id))
      .filter((id) => CLASSES_RPG[id] && id !== j.classe && !vistasGuardadas.has(id) && vistasGuardadas.add(id));
  }
  if (j.rolagemPendente && ALIAS_CLASSE_RPG[j.rolagemPendente.id]) j.rolagemPendente.id = ALIAS_CLASSE_RPG[j.rolagemPendente.id];
  normalizarPityClasse(j);
  if (!Array.isArray(j.arcanas)) j.arcanas = [];
  j.arcanas = [...new Set(j.arcanas.filter((id) => ARCANAS_RPG[id]))];
  j.arcanasEquipadas = arcanasAtivasRpg(j).filter((id) => j.arcanas.includes(id));
  // Esquadrão das Sombras do Necromante: coleção permanente de bosses
  // capturados + até 5 ativos. Saneia forma/tetos aqui; index.js valida a
  // habilidade temática e migra extrações antigas pelos títulos de chefe.
  j.sombrasExtraidas = Math.max(0, Math.floor(Number(j.sombrasExtraidas) || 0));
  if (!Array.isArray(j.esquadraoSombras)) j.esquadraoSombras = [];
  const sombrasVistas = new Set();
  j.esquadraoSombras = j.esquadraoSombras
    .filter((s) => s && typeof s === 'object' && typeof s.nome === 'string' && s.nome.trim())
    .map((s) => ({
      nome: s.nome.trim().slice(0, 90),
      nivel: Math.max(1, Math.min(20, Math.floor(Number(s.nivel) || 1))),
      poder: Math.max(1, Math.min(10, Math.floor(Number(s.poder) || 1))),
      habilidade: typeof s.habilidade === 'string' ? s.habilidade.slice(0, 40) : null,
      essencias: Math.max(0, Math.min(3, Math.floor(Number(s.essencias) || 0))),
      origem: typeof s.origem === 'string' ? s.origem.slice(0, 40) : null,
      capturadoEm: Math.max(0, Math.floor(Number(s.capturadoEm) || 0)),
      atualizadoEm: Math.max(0, Math.floor(Number(s.atualizadoEm) || 0)),
    }))
    .filter((s) => {
      const chave = s.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (sombrasVistas.has(chave)) return false;
      sombrasVistas.add(chave);
      return true;
    })
    .slice(0, 220);
  if (!Array.isArray(j.sombrasAtivas)) j.sombrasAtivas = [];
  const nomesEsquadrao = new Set(j.esquadraoSombras.map((s) => s.nome));
  j.sombrasAtivas = [...new Set(j.sombrasAtivas.filter((nome) => nomesEsquadrao.has(nome)))].slice(0, 5);
  j.sombrasAtivasDefinidas = j.sombrasAtivasDefinidas === true;
  if (!RACAS_RPG[j.raca]) { j.raca = RACA_INICIAL_RPG; j.racaEstagio = 1; j.racaNascimentoPendente = false; }
  if (!RACAS_RPG[j.racaNascimento]) j.racaNascimento = null;
  j.racaNascimentoPendente = j.racaNascimentoPendente === true && !!j.racaNascimento;
  j.racaEstagio = Math.max(1, Math.min(4, Math.floor(j.racaEstagio || 1)));
  j.trocasRaca = Math.max(0, Math.floor(Number(j.trocasRaca) || 0));
  return j;
}

// Estreia oficial das raças: na atualização, todo registro EXISTENTE que
// ainda está no Humano padrão sem ter escolhido (estágio 1, 0 trocas, sem
// racaNascimento) recebe a raça aleatória de nascimento UMA vez, com
// anúncio pendente pra primeira aparição. Quem já escolheu/trocou/evoluiu
// (raça não-humana, estágio >1, trocas >0 ou nascimento já sorteado,
// inclusive Humano sorteado) mantém a sua — rodar de novo não rerrola.
// Chaves equivalentes conhecidas (número/LID) formam um grupo só: sorteia
// uma raça pro grupo inteiro; se um lado já definiu a raça, o lado padrão
// sincroniza com ela em vez de sortear outra.
export function migrarRacasNascimentoRpg(dados, aleatorio = Math.random, gruposEquivalentes = []) {
  if (!dados || typeof dados !== 'object') return 0;
  const chaves = Object.keys(dados).filter((chave) => dados[chave] && typeof dados[chave] === 'object');
  if (!chaves.length) return 0;
  const pai = new Map(chaves.map((chave) => [chave, chave]));
  const achar = (chave) => {
    let raiz = chave;
    while (pai.get(raiz) !== raiz) raiz = pai.get(raiz);
    while (pai.get(chave) !== raiz) { const prox = pai.get(chave); pai.set(chave, raiz); chave = prox; }
    return raiz;
  };
  const unir = (a, b) => {
    if (!pai.has(a) || !pai.has(b)) return;
    const ra = achar(a); const rb = achar(b);
    if (ra !== rb) pai.set(rb, ra);
  };
  for (const chave of chaves) {
    for (const par of (Array.isArray(dados[chave].idsEquivalentesRpg) ? dados[chave].idsEquivalentesRpg : [])) unir(chave, par);
  }
  for (const grupo of (gruposEquivalentes || [])) {
    const lista = (grupo || []).filter((chave) => pai.has(chave));
    for (let i = 1; i < lista.length; i++) unir(lista[0], lista[i]);
  }
  // Mesmo objeto em duas chaves também é a mesma pessoa.
  const chavePorObjeto = new Map();
  for (const chave of chaves) {
    if (chavePorObjeto.has(dados[chave])) unir(chave, chavePorObjeto.get(dados[chave]));
    else chavePorObjeto.set(dados[chave], chave);
  }
  const grupos = new Map();
  for (const chave of chaves) {
    const raiz = achar(chave);
    if (!grupos.has(raiz)) grupos.set(raiz, []);
    grupos.get(raiz).push(chave);
  }
  const info = (j) => {
    const id = RACAS_RPG[j.raca] ? j.raca : RACA_INICIAL_RPG;
    const estagio = Math.max(1, Math.min(4, Math.floor(j.racaEstagio || 1)));
    const trocas = Math.max(0, Math.floor(Number(j.trocasRaca) || 0));
    const nascimento = RACAS_RPG[j.racaNascimento] ? j.racaNascimento : null;
    return {
      id, estagio, trocas, nascimento,
      pendente: j.racaNascimentoPendente === true && !!nascimento,
      padrao: id === RACA_INICIAL_RPG && estagio === 1 && trocas === 0 && nascimento !== RACA_INICIAL_RPG,
    };
  };
  const aplicar = (j, destino) => {
    const antes = estatisticasRpg(j);
    const pctHp = antes.hpMax > 0 && Number.isFinite(j.hpAtual) ? Math.min(1, Math.max(0, j.hpAtual / antes.hpMax)) : null;
    const pctMana = antes.manaMax > 0 && Number.isFinite(j.manaAtual) ? Math.min(1, Math.max(0, j.manaAtual / antes.manaMax)) : null;
    j.raca = destino.id;
    j.racaEstagio = destino.estagio;
    j.trocasRaca = destino.trocas;
    j.racaNascimento = destino.nascimento;
    j.racaNascimentoPendente = !!destino.pendente;
    const depois = estatisticasRpg(j);
    if (pctHp !== null) j.hpAtual = Math.max(1, Math.round(depois.hpMax * pctHp));
    if (pctMana !== null) j.manaAtual = Math.round(depois.manaMax * pctMana);
  };
  let migrados = 0;
  for (const lista of grupos.values()) {
    const registros = [...new Set(lista.map((chave) => dados[chave]))];
    const infos = registros.map(info);
    const definidas = infos.filter((i) => !i.padrao);
    if (definidas.length) {
      // Uma única raça definida no grupo: o lado padrão sincroniza com ela.
      const assinaturas = new Set(definidas.map((i) => `${i.id}|${i.estagio}|${i.trocas}|${i.nascimento || ''}`));
      if (assinaturas.size === 1) {
        const destino = { ...definidas[0], pendente: definidas.some((i) => i.pendente) };
        registros.forEach((j, indice) => { if (infos[indice].padrao) aplicar(j, destino); });
      }
      continue;
    }
    const sorteada = sortearRacaNascimento(aleatorio);
    for (const j of registros) {
      aplicar(j, { id: sorteada, estagio: 1, trocas: 0, nascimento: sorteada, pendente: true });
    }
    migrados++;
  }
  return migrados;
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
    `🌟 Gold: ${formatarGold(jogador.gold || 0)}`,
    jogador.relacionamento
      ? `${jogador.relacionamento.tipo === 'casamento' ? '💍 Casado(a)' : '💘 Namorando'} com @${String(jogador.relacionamento.parceiro).split('@')[0]}`
      : '💍 Solteiro(a)',
  ].join('\n');
}

// #saldo: o jeito rápido de ver o dinheiro — moedas (carteira + banco)
// e Gold (carteira + cofre) num cartão só, com os totais em destaque.
// Antes o #saldo caía no perfil RPG, que nem mostrava o Gold do cofre.
function numeroSaldo(valor) {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}
function compactoSaldo(valor) {
  if (valor < 10000) return '';
  const [divisor, sufixo] = valor >= 1e12 ? [1e12, 'tri'] : valor >= 1e9 ? [1e9, 'bi'] : valor >= 1e6 ? [1e6, 'mi'] : [1e3, 'mil'];
  const curto = (valor / divisor).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  return ` (≈ ${curto} ${sufixo})`;
}
export function textoSaldo(jogador, jid, prefixo = '#') {
  const moedasCarteira = numeroSaldo(jogador?.moedas);
  const moedasBanco = numeroSaldo(jogador?.banco);
  const totalMoedas = moedasCarteira + moedasBanco;
  const goldCarteira = numeroSaldo(jogador?.gold);
  const goldCofre = numeroSaldo(jogador?.goldBanco);
  const totalGold = goldCarteira + goldCofre;
  // Dívida de Gold (empréstimo): soma por credor, com o espelho antigo
  // de reserva pra registro legado que ainda não migrou.
  const dividas = jogador?.dividasGold && typeof jogador.dividasGold === 'object' && !Array.isArray(jogador.dividasGold)
    ? Object.values(jogador.dividasGold).reduce((soma, v) => soma + numeroSaldo(v), 0)
    : 0;
  const divida = dividas || numeroSaldo(jogador?.dividaGold);
  // Patrimônio em moedas: vender Gold rende 8 moedas por Gold no câmbio.
  const patrimonio = totalMoedas + totalGold * 8;
  return [
    '┏╾═╼♡╾═╼⟡╾═╼♡╾═╼┓',
    '┃ 💰 𝐒𝐄𝐔 𝐒𝐀𝐋𝐃𝐎 🏮',
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    `┃ 👤 @${String(jid).split('@')[0]}`,
    '┃',
    '┃ 🪙 𝐌𝐎𝐄𝐃𝐀𝐒',
    `┃ 👛 Carteira: *${formatarMoedas(moedasCarteira)}*`,
    `┃ 🏦 Banco: *${formatarMoedas(moedasBanco)}*`,
    `┃ 💰 Total: *${formatarMoedas(totalMoedas)}*${compactoSaldo(totalMoedas)}`,
    '┃',
    '┃ 🌟 𝐆𝐎𝐋𝐃',
    `┃ 👛 Carteira: *${formatarGold(goldCarteira)}*`,
    `┃ 🔐 Cofre: *${formatarGold(goldCofre)}*`,
    `┃ 💰 Total: *${formatarGold(totalGold)}*${compactoSaldo(totalGold)}`,
    ...(divida > 0 ? ['┃', `┃ 🧾 Dívida de Gold: *${formatarGold(divida)}* — paga com ${prefixo}pagardivida`] : []),
    '┃',
    `┃ 💎 Patrimônio: *${formatarMoedas(patrimonio)}*${compactoSaldo(patrimonio)}`,
    '┃   ↳ moedas + todo o Gold vendido (8 por Gold)',
    '┃',
    `┃ 🛒 ${prefixo}lojaanomalia · 🌟 ${prefixo}lojagold`,
    `┃ 🏦 ${prefixo}depositar tudo · 🔐 ${prefixo}sacargold tudo`,
    '┗╾═╼♡╾═╼⟡╾═╼♡╾═╼┛',
  ].join('\n');
}


export function estatisticasRpg(jogador) {
  const nivel = nivelRpg(jogador.xp || 0);
  const classe = CLASSES_RPG[idClasseRpg(jogador.classe)] || { hp: 100, mana: 50, ataque: 10, defesa: 5, critico: 10 };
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
  // Raça (com estágio de evolução) soma nos stats base.
  const racaJog = racaDoJogador(jogador);
  if (racaJog) {
    stats.hpMax += racaJog.stats.hp || 0;
    stats.manaMax += racaJog.stats.mana || 0;
    stats.ataque += racaJog.stats.ataque || 0;
    stats.defesa += racaJog.stats.defesa || 0;
    stats.critico += racaJog.stats.critico || 0;
  }
  // Arcanas equipadas: vida/ataque/defesa/crítico direto nos stats.
  const arcHpPct = bonusArcana(jogador, 'hpPct');
  if (arcHpPct !== 0) stats.hpMax = Math.round(stats.hpMax * (1 + arcHpPct / 100)); // cursed tira HP de verdade
  stats.ataque += bonusArcana(jogador, 'ataque');
  stats.defesa += bonusArcana(jogador, 'defesa');
  stats.critico += bonusArcana(jogador, 'critico');
  stats.hpMax = Math.max(1, stats.hpMax);
  stats.manaMax = Math.max(0, stats.manaMax);
  stats.ataque = Math.max(1, stats.ataque);
  stats.defesa = Math.max(0, stats.defesa);
  stats.critico = Math.max(0, Math.min(60, stats.critico));
  return stats;
}

export function regenerarRpg(jogador, agora = Date.now()) {
  const stats = estatisticasRpg(jogador);
  if (jogador.hpAtual === null || jogador.hpAtual === undefined) jogador.hpAtual = stats.hpMax;
  if (jogador.manaAtual === null || jogador.manaAtual === undefined) jogador.manaAtual = stats.manaMax;
  const minutos = Math.max(0, Math.floor((agora - (jogador.ultimoRegen || agora)) / 60000));
  if (minutos > 0) {
    jogador.hpAtual = Math.min(stats.hpMax, jogador.hpAtual + minutos * 2);
    // Mana fora de luta volta inteira em ~30 min (era 2/min: uma classe
    // de 431 de mana levava 3h30 pra encher e ficava sem habilidade o
    // dia inteiro depois de uma corrida de ondas).
    jogador.manaAtual = Math.min(stats.manaMax, jogador.manaAtual + minutos * Math.max(2, Math.ceil(stats.manaMax / 30)));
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
  const classe = CLASSES_RPG[idClasseRpg(jogador.classe)];
  const racaJog = racaDoJogador(jogador);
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
    ...((jogador.anomaliaLoja?.exclusivos || []).includes('olho-anomalia-primordial') ? ['┃ 👁️ *OLHO DA ANOMALIA* — único dono do Olho Primordial no mundo'] : []),
    ...((jogador.anomaliaLoja?.exclusivos || []).includes('trono-duelo') ? ['┃ ⚖️ *SOBERANO DO DUELO* — único dono do Trono do Duelo Eterno'] : []),
    ...((jogador.anomaliaLoja?.exclusivos || []).includes('veu-terror') ? ['┃ 🌌 *VÉU DO TERROR* — um dos 3 donos do Véu do Terror Cósmico'] : []),
    ...((jogador.anomaliaLoja?.exclusivos || []).includes('coracao-mana') ? ['┃ 🔮 *CORAÇÃO DE MANA* — um dos 3 donos do Coração de Mana Primordial'] : []),
    ...((jogador.anomaliaLoja?.exclusivos || []).includes('estandarte-guerra') ? ['┃ ⚔️ *SENHOR DA GUERRA* — um dos 5 donos do Estandarte da Guerra'] : []),
    ...((jogador.anomaliaLoja?.exclusivos || []).includes('chave-masmorra-profunda') ? ['┃ 🏰 *SENHOR DA MASMORRA* — um dos 5 donos da Chave da Masmorra Profunda'] : []),
    ...((jogador.anomaliaLoja?.exclusivos || []).includes('anel-colecionadora') ? ['┃ 💎 *COLECIONADOR ETERNO* — um dos 5 donos do Anel da Colecionadora'] : []),
    ...Object.entries(jogador.anomaliaCopias || {}).filter(([, n]) => n === 1).map(([id]) => `┃ 🥇 *PRIMEIRA CÓPIA DO MUNDO* — ${{ 'coroa-rei': 'Coroa do Rei Amaldiçoado', lamina: 'Lâmina da Entidade', dragao: 'Dragão Sombrio', 'olho-anomalia-primordial': 'Olho da Anomalia Primordial', 'trono-duelo': 'Trono do Duelo Eterno', 'veu-terror': 'Véu do Terror Cósmico', 'coracao-mana': 'Coração de Mana Primordial', 'estandarte-guerra': 'Estandarte do Senhor da Guerra', 'chave-masmorra-profunda': 'Chave da Masmorra Profunda', 'anel-colecionadora': 'Anel da Colecionadora Eterna', abobora: 'Abóbora de Ouro', coracao: 'Coração Amaldiçoado', pedra: 'Pedra da Lua Negra', vela: 'Vela Eterna', cristal: 'Cristal Sombrio', carta: 'Carta Amaldiçoada', 'vela-negra': 'Vela Negra', 'olho-gato': 'Olho de Gato' }[id] || id} (#1)`),
    `┃ ${classe ? `${classe.emoji} Classe: ${classe.nome}` : '❔ Classe: use !classes'}`,
    `┃ 🌌 Pity: mítico ${Math.max(0, Math.min(89, Math.floor(Number(jogador.pityMitico) || 0)))}/90 · épico+ ${Math.max(0, Math.min(9, Math.floor(Number(jogador.pityEpico) || 0)))}/10${jogador.classeDestaque && CLASSES_RPG[jogador.classeDestaque] ? ` · ⭐ destaque ${CLASSES_RPG[jogador.classeDestaque].nome}${jogador.garantidoDestaque ? ' (GARANTIDO no próximo mítico!)' : ' (50/50)'}` : ''}`,
    ...(classe?.hab ? [`┃ ✨ Habilidade: ${classe.habilidade} — ${classe.hab.desc}`] : []),
    `┃ ${racaJog.raca.emoji} Raça: ${racaJog.nomeEstagio} (estágio ${racaJog.estagio}/4)`,
    `┃ 🧬 Bônus da raça: ${textoBonusRaca(racaJog.raca, racaJog.mult)}`,
    ...(racaJog.passiva ? [`┃ ${racaJog.passiva.emoji} Passiva da raça: ${racaJog.passiva.nome} — ${racaJog.passiva.desc}`] : []),
    ...racaJog.habilidades.map((h, i) => `┃ ✨ Habilidade da raça ${i + 1}: ${h.emoji} ${h.nome} — ${h.desc}`),
    ...(textoArcanasEquipadas(jogador) ? [`┃ 🃏 Arcanas: ${textoArcanasEquipadas(jogador)}`] : []),
    ...((jogador.classe === 'necromante' || (jogador.esquadraoSombras || []).length) ? [`┃ 🖤 Esquadrão das Sombras: ${(() => { const ativas = (jogador.sombrasAtivas || []).slice(0, 5); return ativas.length ? ativas.join(' · ') : 'nenhum boss ativo'; })()} (${(jogador.esquadraoSombras || []).length} capturado(s) · ${jogador.sombrasExtraidas || 0} extrações — #esquadrao)`] : []),
    `┃ ${profissao ? `${profissao.emoji} Profissão: ${profissao.nome}` : '💼 Profissão: use !profissoes'}`,
    `┃ ⭐ Level ${stats.nivel} — ${jogador.xp || 0} XP`,
    `┃ 🌀 ANOMALIA — ${(stAn.jogadas || 0)} jogadas · 🟨 ${(stAn.escapes || 0)} escapes · 🧠 ${(stAn.enigmas || 0)} enigmas · 🌟 ${(stAn.lendarias || 0)} lendárias`,
    `┃ 🟨 Backrooms nível ${(stAn.nivelBR || 0)} · 👁️ ${(stAn.vigias || 0)} identificações certas · 🏅 ${insAn}/6 insígnias`,
    `┃ ❤️ HP ${Math.floor(jogador.hpAtual)}/${stats.hpMax}`,
    `┃ ${barraRpg(jogador.hpAtual, stats.hpMax, '❤️')}`,
    `┃ 🔵 Mana ${Math.floor(jogador.manaAtual)}/${stats.manaMax}${custoManaRodada(jogador, stats.nivel) > 0 ? ` · habilidade gasta ${custoManaRodada(jogador, stats.nivel)}/rodada de luta` : ' · habilidade não gasta mana'}`,
    `┃ ${barraRpg(jogador.manaAtual, stats.manaMax, '🔵')}`,
    `┃ ⚔️ Ataque ${stats.ataque} | 🛡️ Defesa ${stats.defesa} | 💥 Crítico ${stats.critico}%`,
    `┃ 🪙 Carteira ${formatarMoedas(jogador.moedas || 0)} | 🏦 Banco ${formatarMoedas(jogador.banco || 0)}`,
    `┃ 🌟 Gold: ${jogador.gold || 0}`,
    `┃ 🏆 Chefes derrotados ${jogador.anomaliaChefeVitorias || 0} | 🟨 Escapes ${stAn.escapes || 0} | 🧠 Enigmas ${stAn.enigmas || 0}`,
    `┃ 🗡️ Arma: ${equipamento('arma')}`,
    `┃ 🛡️ Armadura: ${equipamento('armadura')}`,
    ...(LOJA_RPG[jogador.equipamentos?.armadura]?.habArmadura ? [`┃ 🛡️ Habilidade da armadura: ${LOJA_RPG[jogador.equipamentos.armadura].habArmadura.emoji} ${LOJA_RPG[jogador.equipamentos.armadura].habArmadura.nome} — ${LOJA_RPG[jogador.equipamentos.armadura].habArmadura.desc}`] : []),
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
    '🎲 Primeiro rolê é *GRÁTIS* (uma vez só, mesmo se jogar fora)! Depois: 25.000 moedas por rolê.',
    'Chances: ⚪ Comum 40% · 🟢 Incomum 30% · 🔵 Raro 15% · 🟣 Épico 10% · 🟡 Lendário 4% · 🌌 Mítico 1%',
    '🌌 *PITY igual Genshin:* mítico base 1%, *soft pity* do rolê 74 (+6% por rolê) e *GARANTIDO no rolê 90* sem mítico! 🟣 Épico ou melhor garantido a cada 10 rolês.',
    '⭐ *Destaque 50/50:* escolhe uma classe mítica com *#destaqueclasse <nome>* — quando o mítico vier, 50% é ela; se perder, o *próximo mítico é GARANTIDO dela* (teto: 180 rolês). Vê seu pity com *#pity*.',
    '',
  ];
  if (natal) linhas.push('🎄 *CLASSES DE NATAL!* 🎄 — dá pra rolar elas só até 25/12! Quem rolou, fica com ela pra sempre.', '');
  for (const rar of ordemRar) {
    const chance = CHANCES_CLASSE.find(([n]) => n === rar)[1];
    linhas.push(`*${textoRaridade(rar).toUpperCase()}* (${chance}%)`);
    for (const [id, c] of Object.entries(CLASSES_RPG).filter(([, x]) => x.raridade === rar && (natal || !x.natal))) {
      const custoManaClasse = custoManaRodada({ classe: id, xp: 0 }, 1);
      linhas.push(`${c.emoji} *${c.nome}*${c.natal ? ' 🎄' : ''}\nHP ${c.hp} | Mana ${c.mana} | Ataque ${c.ataque} | Defesa ${c.defesa} | Crítico ${c.critico}%${custoManaClasse > 0 ? ` | 🔵 habilidade gasta ~${custoManaClasse} mana/rodada (sobe com o nível)` : ' | 🔵 habilidade não gasta mana'}\nHabilidade: ${c.habilidade}${c.hab?.desc ? ` — ${c.hab.desc}` : ''}`);
    }
    linhas.push('');
  }
  linhas.push('Sua classe antiga virou pó — role a sua! 👻');
  return linhas.join('\n');
}

export function textoProfissoesRpg() {
  const coleta = { pescador: ' e +50% de moedas no #pescar', minerador: ' e +50% de moedas no #minerar' };
  return [
    '💼 *Profissões do RPG*',
    ...Object.entries(PROFISSOES_RPG).map(([id, p]) =>
      `${p.emoji} *${p.nome}* (!profissao ${id}) — bônus de ${Math.round((p.bonus - 1) * 100)}% no #trabalhar${coleta[id] || ''}`),
    '🔄 Trocar de profissão tem espera de 24h (a primeira escolha é livre).',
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
