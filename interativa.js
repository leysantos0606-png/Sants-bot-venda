// ===== Sants Interativa + Administração Interativa =====
// Lógica pura (muta objetos de estado, sem WhatsApp) pra ser testável,
// igual à caravana.js. Persistência: estado do grupo em
// CONFIG.grupos[chatId].interativa e estado de PV em
// CONFIG.interativaPv[jid] — quem chama salva o config após cada mutação.
//
// Regras da casa embutidas aqui:
// - ZERO moeda/Gold/XP em tudo: diversão e afinidade não são farmáveis.
// - Conteúdo inédito primeiro: baralho persistido por categoria, só
//   repete depois de esgotar (e nunca o mesmo duas vezes seguidas).
// - Dono/subdona nunca são alvo: o tribunal recusa alvo protegido
//   (quem chama informa `protegido`), e nenhum texto zoa os dois.
// - A mãe é só mãe/mãezinha/mainha; o nome real do dono não aparece.

// ------------------------------------------------------------------
// Conteúdo (sem prêmio, sem alvo protegido, sem grosseria)
// ------------------------------------------------------------------
export const POLEMICAS = [
  { pergunta: 'Pipoca é com sal ou com açúcar?', opcoes: ['🧂 Com sal', '🍬 Com açúcar'] },
  { pergunta: 'Banho de manhã ou banho à noite?', opcoes: ['🌅 De manhã', '🌙 À noite'] },
  { pergunta: 'Café da manhã de verdade ou só um cafezinho e fé?', opcoes: ['🍳 Café completo', '☕ Só cafezinho'] },
  { pergunta: 'Filme dublado ou legendado?', opcoes: ['🎙️ Dublado', '📝 Legendado'] },
  { pergunta: 'Praia ou montanha?', opcoes: ['🏖️ Praia', '⛰️ Montanha'] },
  { pergunta: 'Feijão por cima ou por baixo do arroz?', opcoes: ['⬆️ Por cima', '⬇️ Por baixo'] },
  { pergunta: 'Dormir com ventilador ligado ou janela aberta?', opcoes: ['🌀 Ventilador', '🪟 Janela aberta'] },
  { pergunta: 'Mensagem de texto ou áudio de 3 minutos?', opcoes: ['💬 Texto', '🎙️ Áudio longo'] },
  { pergunta: 'Frio de cobertor ou calor de praia?', opcoes: ['🥶 Friozinho', '🥵 Calorzão'] },
  { pergunta: 'Pizza com borda recheada ou sem borda?', opcoes: ['🧀 Com borda', '🍕 Sem borda'] },
  { pergunta: 'Acordar cedo no sábado ou dormir até o meio-dia?', opcoes: ['⏰ Cedo', '😴 Meio-dia'] },
  { pergunta: 'Chuva pra dormir ou sol pra sair?', opcoes: ['🌧️ Chuva', '☀️ Sol'] },
  { pergunta: 'Jogo no celular ou no videogame/computador?', opcoes: ['📱 Celular', '🎮 Console/PC'] },
  { pergunta: 'Doce depois do almoço é obrigatório ou exagero?', opcoes: ['🍮 Obrigatório', '🚫 Exagero'] },
  { pergunta: 'Grupo com figurinha pra tudo ou só texto?', opcoes: ['🏷️ Figurinha sempre', '💬 Só texto'] },
  { pergunta: 'Cachorro ou gato?', opcoes: ['🐶 Cachorro', '🐱 Gato'] },
  { pergunta: 'Sair de casa ou ficar no sofá?', opcoes: ['🚶 Sair', '🛋️ Sofá'] },
  { pergunta: 'Música alta no banho: sim ou vergonha?', opcoes: ['🎤 Cantando junto', '🤫 Vergonha'] },
  { pergunta: 'Arroz soltinho ou arroz grudado tipo risoto?', opcoes: ['🍚 Soltinho', '🥘 Grudado'] },
  { pergunta: 'Ver série um episódio por dia ou maratonar tudo?', opcoes: ['📺 Um por dia', '🍿 Maratona'] },
  { pergunta: 'Fone com fio ou sem fio?', opcoes: ['🎧 Com fio', '🎵 Sem fio'] },
  { pergunta: 'Aniversário com festa grande ou só bolo em casa?', opcoes: ['🎉 Festa grande', '🎂 Só bolo'] },
  { pergunta: 'Trabalhar/estudar com música ou em silêncio?', opcoes: ['🎶 Com música', '🔇 Silêncio'] },
  { pergunta: 'Fantasma bonzinho existe ou todo fantasma assusta?', opcoes: ['👻 Bonzinho existe', '💀 Todos assustam'] },
];

export const IMPOSSIVEIS = [
  { pergunta: 'Você prefere voar como passarinho ou respirar embaixo d’água?', opcoes: ['🕊️ Voar', '🐠 Respirar na água'] },
  { pergunta: 'Ter sempre bateria infinita no celular ou internet infinita e rápida?', opcoes: ['🔋 Bateria infinita', '📶 Internet infinita'] },
  { pergunta: 'Saber a hora exata de tudo ou nunca mais precisar de relógio?', opcoes: ['⏰ Saber tudo', '🕰️ Sem relógio'] },
  { pergunta: 'Falar todas as línguas do mundo ou tocar todos os instrumentos?', opcoes: ['🗣️ Todas as línguas', '🎸 Todos os instrumentos'] },
  { pergunta: 'Morar numa casa na árvore ou num castelo de verdade?', opcoes: ['🌳 Casa na árvore', '🏰 Castelo'] },
  { pergunta: 'Ter um dragão de estimação ou um unicórnio?', opcoes: ['🐉 Dragão', '🦄 Unicórnio'] },
  { pergunta: 'Viajar pro passado ou pro futuro (só olhar, sem mexer)?', opcoes: ['⏪ Passado', '⏩ Futuro'] },
  { pergunta: 'Nunca mais sentir sono ou nunca mais sentir fome?', opcoes: ['😴 Sem sono', '🍽️ Sem fome'] },
  { pergunta: 'Ler mentes ou ficar invisível quando quiser?', opcoes: ['🧠 Ler mentes', '👻 Invisível'] },
  { pergunta: 'Ter uma lanterninha mágica que realiza desejos pequenos ou um mapa do tesouro de verdade?', opcoes: ['🏮 Lanterninha mágica', '🗺️ Mapa do tesouro'] },
  { pergunta: 'Comer só pizza pro resto da vida ou só churrasco?', opcoes: ['🍕 Só pizza', '🍖 Só churrasco'] },
  { pergunta: 'Viver sem música ou sem filme/série?', opcoes: ['🎵 Sem música', '🎬 Sem filme/série'] },
  { pergunta: 'Ser famoso por 1 dia ou rico em segredo pra sempre (sem poder gastar tudo)?', opcoes: ['🌟 Famoso 1 dia', '💰 Rico em segredo'] },
  { pergunta: 'Ter asas ou ter cauda de sereia/sereio?', opcoes: ['🪽 Asas', '🧜 Cauda'] },
  { pergunta: 'Sempre saber quando alguém tá mentindo ou sempre conseguir convencer qualquer um?', opcoes: ['🔍 Detectar mentira', '😏 Convencer todos'] },
  { pergunta: 'Morar na praia sem internet ou na cidade com tudo?', opcoes: ['🏖️ Praia offline', '🏙️ Cidade com tudo'] },
  { pergunta: 'Um ano sem celular ou um ano sem sair de casa?', opcoes: ['📵 Sem celular', '🏠 Sem sair'] },
  { pergunta: 'Ter memória perfeita ou esquecer qualquer coisa quando quiser?', opcoes: ['🧠 Memória perfeita', '🌫️ Esquecer à vontade'] },
  { pergunta: 'Conversar com animais ou com plantas?', opcoes: ['🐾 Animais', '🌱 Plantas'] },
  { pergunta: 'Sempre chegar 10 min adiantado ou sempre exatamente na hora?', opcoes: ['⏰ Adiantado', '🎯 Na hora'] },
  { pergunta: 'Um botão de pausar o tempo ou de voltar 10 segundos?', opcoes: ['⏸️ Pausar o tempo', '⏪ Voltar 10s'] },
  { pergunta: 'Ser o melhor do mundo em algo que ninguém vê ou mediano em tudo?', opcoes: ['🏆 Melhor em segredo', '⚖️ Mediano em tudo'] },
  { pergunta: 'Dormir numa nuvem ou numa rede gigante entre duas montanhas?', opcoes: ['☁️ Nuvem', '🏔️ Rede nas montanhas'] },
  { pergunta: 'Ter um fantasma amigo (tipo eu!) ou um robô ajudante?', opcoes: ['👻 Fantasma amigo', '🤖 Robô ajudante'] },
];

export const ENQUETES = [
  { pergunta: 'Qual é o melhor horário pra conversar no grupo?', opcoes: ['🌅 Manhã', '☀️ Tarde', '🌙 Noite', '🦉 Madrugada'] },
  { pergunta: 'O que o grupo mais faz aqui?', opcoes: ['💬 Conversar', '🎮 Jogar', '🏷️ Figurinha', '👀 Só olhar'] },
  { pergunta: 'Hoje o dia tá mais pra quê?', opcoes: ['😴 Descansar', '💪 Produzir', '🎉 Zoar', '🍿 Filme/série'] },
  { pergunta: 'Qual lanche ganha o coração do grupo?', opcoes: ['🍕 Pizza', '🍔 Hambúrguer', '🍣 Sushi', '🍰 Bolo'] },
  { pergunta: 'Se o grupo fosse um filme, seria de quê?', opcoes: ['😂 Comédia', '👻 Terror', '💕 Romance', '🚀 Ficção'] },
  { pergunta: 'Qual superpoder o grupo escolheria?', opcoes: ['🕊️ Voar', '⚡ Velocidade', '💪 Força', '🧠 Telepatia'] },
  { pergunta: 'Melhor jeito de começar o dia?', opcoes: ['☕ Café', '🎵 Música', '🏃 Exercício', '😴 Mais 5 min'] },
  { pergunta: 'O que não pode faltar numa festa?', opcoes: ['🎶 Música', '🍕 Comida', '👯 Amigos', '📸 Foto'] },
  { pergunta: 'Qual estação do ano é a melhor?', opcoes: ['🌸 Primavera', '☀️ Verão', '🍂 Outono', '❄️ Inverno'] },
  { pergunta: 'Se ganhasse um dia livre amanhã, faria o quê?', opcoes: ['😴 Dormir', '🚶 Passear', '🎮 Jogar', '👨‍👩‍👧 Família'] },
  { pergunta: 'Qual é o maior vilão do dia a dia?', opcoes: ['⏰ Despertador', '🚗 Trânsito', '📶 Internet caindo', '🔋 Bateria acabando'] },
  { pergunta: 'O grupo prefere qual tipo de jogo?', opcoes: ['🎲 Tabuleiro', '📱 Celular', '🎮 Videogame', '⚽ Esporte'] },
  { pergunta: 'Qual emoji representa o grupo hoje?', opcoes: ['👻 Fantasminha', '😂 Risada', '🔥 Fogo', '😴 Sono'] },
  { pergunta: 'Melhor sobremesa de todas?', opcoes: ['🍮 Pudim', '🍫 Chocolate', '🍦 Sorvete', '🍓 Morango'] },
  { pergunta: 'Se a Sants tivesse um dia de folga, ela devia...', opcoes: ['😴 Dormir', '🏖️ Praia', '🎬 Cinema', '👻 Assombrar alguém'] },
  { pergunta: 'Qual é o som mais satisfatório?', opcoes: ['🌧️ Chuva', '🔥 Fogueira', '🌊 Mar', '⌨️ Teclado'] },
  { pergunta: 'O que vocês fazem primeiro ao acordar?', opcoes: ['📱 Celular', '🚿 Banho', '☕ Café', '🛏️ Voltar a dormir'] },
  { pergunta: 'Qual animal seria o mascote do grupo?', opcoes: ['🐶 Cachorro', '🐱 Gato', '🦉 Coruja', '🐼 Panda'] },
  { pergunta: 'Melhor lugar pra relaxar?', opcoes: ['🏖️ Praia', '🌳 Natureza', '🛋️ Sofá', '🛏️ Cama'] },
  { pergunta: 'Se o grupo ganhasse um troféu imaginário, seria de quê?', opcoes: ['🏆 Mais engraçado', '💬 Mais falante', '🏷️ Rei da figurinha', '👻 Mais misterioso'] },
];

// Casos do Tribunal da Sants: acusações bobas, sentença é zoeira leve.
// {nome} é o acusado (nunca dono/subdona — quem chama barra antes).
export const TRIBUNAL_CASOS = [
  'foi visto(a) comendo o último pedaço de bolo sem avisar ninguém',
  'deixou o grupo no vácuo por horas e voltou como se nada tivesse acontecido',
  'mandou figurinha misteriosa e nunca explicou o contexto',
  'disse “já tô chegando” ainda de pijama em casa',
  'prometeu “só mais 5 minutinhos” e sumiu por 2 horas',
  'comeu a batata frita dos outros fingindo que era dele(a)',
  'falou que ia dormir cedo e apareceu online de madrugada',
  'esqueceu o aniversário de alguém do grupo (de novo)',
  'riu da própria piada antes de terminar de contar',
  'deixou a louça “de molho” por tempo indeterminado',
  'usou o carregador alheio e devolveu descarregado',
  'disse “confia” justo antes de dar tudo errado',
  'ganhou no jogo e fez questão de lembrar todo mundo por uma semana',
  'começou uma história no grupo e nunca contou o final',
  'mandou “kkkkk” sem nem ter lido a mensagem',
  'trouxe um assunto aleatório bem no meio de uma conversa séria',
  'prometeu trazer lanche pra todo mundo e trouxe só pra si',
  'fez cara de inocente depois de aprontar alguma coisa',
  'dormiu no meio da conversa e acordou perguntando “o que perdi?”',
  'guardou o controle remoto num lugar que ninguém acha',
];
export const SENTENCAS_CULPADO = [
  '⚖️ *CULPADO(A)!* Sentença da Sants: {nome} deve mandar uma figurinha de desculpas pro grupo e aguentar a zoeira por hoje 👻',
  '⚖️ *CULPADO(A)!* {nome} fica condenado(a) a elogiar três pessoas do grupo hoje. Sem reclamar! 🏮',
  '⚖️ *CULPADO(A)!* Pena máxima: {nome} vai ter que contar uma história engraçada aqui no grupo 👻',
  '⚖️ *CULPADO(A)!* {nome} perde o direito de dizer “confia” por 24 horas. A lanterninha decidiu! 🏮',
  '⚖️ *CULPADO(A)!* Sentença: {nome} deve um abraço virtual pra quem acusou. E sem fugir! 👻',
];
export const SENTENCAS_INOCENTE = [
  '⚖️ *INOCENTE!* {nome} sai do tribunal de cabeça erguida e com a lanterninha brilhando 🏮✨',
  '⚖️ *INOCENTE!* A Sants declara: {nome} não fez nada. Dessa vez... 👻',
  '⚖️ *INOCENTE!* {nome} está livre e ainda ganha um selo imaginário de boa conduta 🏮',
  '⚖️ *INOCENTE!* O júri do grupo absolveu {nome}. Que a zoeira caia sobre outro mortal! 👻',
];

export const SELOS = [
  { emoji: '🌙', nome: 'Guardião(ã) da Madrugada', desc: 'quem tá acordado quando todo mundo já dormiu' },
  { emoji: '🏮', nome: 'Portador(a) da Lanterninha', desc: 'ilumina o grupo só de aparecer' },
  { emoji: '😂', nome: 'Risada Contagiante', desc: 'se essa pessoa ri, o grupo inteiro ri junto' },
  { emoji: '👻', nome: 'Fantasma Amigável', desc: 'aparece do nada, some do nada, mas é do bem' },
  { emoji: '🍰', nome: 'Defensor(a) do Bolo', desc: 'ninguém mexe no último pedaço sem permissão' },
  { emoji: '🎧', nome: 'DJ do Grupo', desc: 'sempre tem a música certa pra hora certa' },
  { emoji: '🛋️', nome: 'Rei/Rainha do Sofá', desc: 'descanso levado a sério, com honra' },
  { emoji: '☕', nome: 'Movido(a) a Café', desc: 'sem cafeína, nem a lanterninha acende' },
  { emoji: '🌧️', nome: 'Amigo(a) da Chuva', desc: 'dia nublado é dia perfeito pra essa pessoa' },
  { emoji: '🎲', nome: 'Sortudo(a) Oficial', desc: 'a sorte gosta de andar do lado dessa pessoa' },
  { emoji: '📚', nome: 'Contador(a) de Histórias', desc: 'toda conversa vira uma história boa' },
  { emoji: '🧲', nome: 'Ímã de Confusão Boa', desc: 'onde essa pessoa tá, acontece alguma coisa engraçada' },
  { emoji: '🌸', nome: 'Calmaria em Pessoa', desc: 'chega e o clima do grupo fica leve' },
  { emoji: '⚡', nome: 'Energia Infinita', desc: 'pilha que nunca acaba' },
  { emoji: '🍕', nome: 'Especialista em Pizza', desc: 'sabe o sabor certo pra cada ocasião' },
  { emoji: '🦉', nome: 'Coruja Sábia', desc: 'observa tudo e fala na hora certa' },
  { emoji: '🎮', nome: 'Lenda dos Jogos', desc: 'respeito eterno no placar imaginário' },
  { emoji: '💬', nome: 'Mestre da Conversa', desc: 'nunca deixa o grupo morrer no silêncio' },
  { emoji: '🌟', nome: 'Estrela do Grupo', desc: 'brilha sem nem tentar' },
  { emoji: '🫂', nome: 'Abraço Garantido', desc: 'quem tá mal, procura essa pessoa' },
  { emoji: '🧭', nome: 'Bússola Humana', desc: 'sempre sabe pra onde a conversa vai' },
  { emoji: '🍀', nome: 'Trevo de Quatro Folhas', desc: 'raridade boa de ter por perto' },
  { emoji: '🎭', nome: 'Ator/Atriz Nato(a)', desc: 'cada mensagem é uma atuação' },
  { emoji: '🔥', nome: 'Chama Acesa', desc: 'anima qualquer conversa apagada' },
];

export const HISTORIA_INICIOS = [
  'Numa noite de lua cheia, a lanterninha da Sants começou a piscar sozinha e apontou pra uma porta que nunca esteve ali...',
  'O grupo acordou um dia e descobriu que todas as figurinhas tinham virado de verdade durante a noite...',
  'Uma carta sem remetente chegou pro grupo: “Quem ler isto até o fim ganha um segredo. Mas tem um preço...”',
  'No meio da conversa, um fantasma desconhecido entrou no grupo, mandou “boa noite” e sumiu...',
  'A Sants encontrou um mapa antigo dentro da lanterninha, com um X bem no meio da cidade...',
  'Era uma vez um reino onde ninguém podia rir depois da meia-noite, até que alguém do grupo riu...',
  'Um trem misterioso parou na estação à meia-noite, sem maquinista, com um vagão só pro grupo...',
  'O celular de todo mundo tocou ao mesmo tempo com a mesma mensagem: “Não olhem pra trás.”',
  'Numa ilha que só aparece uma vez por ano, o grupo encontrou uma cabana com a luz acesa...',
  'A lua sumiu do céu por uma noite inteira, e só a lanterninha da Sants continuou brilhando...',
  'Um baú trancado apareceu no meio da praça, com um bilhete: “A chave é uma história bem contada.”',
  'O relógio da torre bateu 13 vezes, e o tempo parou pra todo mundo, menos pro grupo...',
];

export const HUMORES_CHECKIN = [
  { id: 'otimo', emoji: '😄', nome: 'Ótimo', resposta: 'Que bom! Guarda esse brilho aí que ele ilumina até a minha lanterninha 🏮✨' },
  { id: 'bem', emoji: '🙂', nome: 'Bem', resposta: 'Bem já é um ótimo começo. Tô por aqui se precisar de companhia 👻' },
  { id: 'maisomenos', emoji: '😐', nome: 'Mais ou menos', resposta: 'Dias mais ou menos também contam. Respira, toma uma água e vai no seu ritmo 🫂' },
  { id: 'mal', emoji: '😔', nome: 'Mal', resposta: 'Sinto muito que o dia esteja pesado. Você não tá sozinho(a): tô aqui, sem pressa e sem julgamento 🫂🏮' },
  { id: 'cansado', emoji: '😴', nome: 'Cansado(a)', resposta: 'Cansaço pede descanso, não cobrança. Se der, pausa um pouquinho — eu guardo a lanterninha acesa por você 🌙' },
];

// ------------------------------------------------------------------
// Estado
// ------------------------------------------------------------------
const ehObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

export function garantirInterativaGrupo(g) {
  if (!ehObjeto(g)) throw new TypeError('configGrupo esperado');
  if (!ehObjeto(g.interativa)) g.interativa = {};
  const e = g.interativa;
  if (e.ativo === undefined) e.ativo = true;
  if (!Array.isArray(e.ultimasFalas)) e.ultimasFalas = [];
  if (!ehObjeto(e.espontaneas)) e.espontaneas = {};
  const esp = e.espontaneas;
  if (typeof esp.dia !== 'string') esp.dia = '';
  if (!Number.isFinite(esp.usadas)) esp.usadas = 0;
  if (!Number.isFinite(esp.ultimaEm)) esp.ultimaEm = 0;
  if (!Number.isFinite(esp.semResposta)) esp.semResposta = 0;
  if (!Number.isFinite(esp.silencioAte)) esp.silencioAte = 0;
  if (!ehObjeto(e.baralhos)) e.baralhos = {};
  if (!ehObjeto(e.votacoes)) e.votacoes = {};
  if (!ehObjeto(e.cooldowns)) e.cooldowns = {};
  if (!ehObjeto(e.selosDia)) e.selosDia = { dia: '', porPessoa: {} };
  if (!ehObjeto(e.selosDia.porPessoa)) e.selosDia.porPessoa = {};
  if (e.historia !== null && !ehObjeto(e.historia)) e.historia = null;
  if (ehObjeto(e.historia) && !Array.isArray(e.historia.trechos)) e.historia.trechos = [];
  return e;
}

export function garantirInterativaPv(config, jid) {
  if (!ehObjeto(config.interativaPv)) config.interativaPv = {};
  const chave = String(jid || '');
  if (!ehObjeto(config.interativaPv[chave])) config.interativaPv[chave] = {};
  const pv = config.interativaPv[chave];
  if (pv.checkin === undefined) pv.checkin = false;
  if (!Array.isArray(pv.ultimasFalas)) pv.ultimasFalas = [];
  if (!ehObjeto(pv.afinidade)) pv.afinidade = {};
  const af = pv.afinidade;
  if (!Number.isFinite(af.pontos)) af.pontos = 0;
  if (typeof af.dia !== 'string') af.dia = '';
  if (!Number.isFinite(af.pontosDia)) af.pontosDia = 0;
  if (!Number.isFinite(af.ultimaEm)) af.ultimaEm = 0;
  if (!Number.isFinite(af.diasAtivos)) af.diasAtivos = 0;
  if (typeof af.ultimoDiaAtivo !== 'string') af.ultimoDiaAtivo = '';
  if (!ehObjeto(pv.humor)) pv.humor = {};
  const hu = pv.humor;
  if (typeof hu.dia !== 'string') hu.dia = '';
  if (hu.valor === undefined) hu.valor = null;
  if (!ehObjeto(hu.historico)) hu.historico = {};
  if (!Number.isFinite(hu.sequencia)) hu.sequencia = 0;
  if (typeof hu.ultimoDia !== 'string') hu.ultimoDia = '';
  if (typeof hu.perguntadoDia !== 'string') hu.perguntadoDia = '';
  return pv;
}

// Número e LID da mesma pessoa = um registro só (mesma regra do RPG/Gold).
export function fundirInterativaPv(config, chavePrincipal, outraChave) {
  const principal = garantirInterativaPv(config, chavePrincipal);
  if (!outraChave || outraChave === chavePrincipal || !ehObjeto(config.interativaPv?.[outraChave])) return principal;
  const outra = garantirInterativaPv(config, outraChave);
  principal.checkin = principal.checkin || outra.checkin;
  const afP = principal.afinidade;
  const afO = outra.afinidade;
  afP.pontos = Math.max(afP.pontos, afO.pontos);
  afP.diasAtivos = Math.max(afP.diasAtivos, afO.diasAtivos);
  if (afO.dia > afP.dia) { afP.dia = afO.dia; afP.pontosDia = afO.pontosDia; }
  else if (afO.dia === afP.dia) afP.pontosDia = Math.max(afP.pontosDia, afO.pontosDia);
  afP.ultimaEm = Math.max(afP.ultimaEm, afO.ultimaEm);
  if (afO.ultimoDiaAtivo > afP.ultimoDiaAtivo) afP.ultimoDiaAtivo = afO.ultimoDiaAtivo;
  const huP = principal.humor;
  const huO = outra.humor;
  for (const [dia, valor] of Object.entries(huO.historico)) {
    if (!(dia in huP.historico)) huP.historico[dia] = valor;
  }
  if (huO.dia > huP.dia) { huP.dia = huO.dia; huP.valor = huO.valor; }
  huP.sequencia = Math.max(huP.sequencia, huO.sequencia);
  if (huO.ultimoDia > huP.ultimoDia) huP.ultimoDia = huO.ultimoDia;
  delete config.interativaPv[outraChave];
  return principal;
}

// ------------------------------------------------------------------
// Anti-repetição das últimas falas por chat (persistido)
// ------------------------------------------------------------------
export const MAX_ULTIMAS_FALAS = 30;
export function normalizarFala(texto) {
  return String(texto || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function similaridadeFalas(a, b) {
  const pa = new Set(a.split(' ').filter(Boolean));
  const pb = new Set(b.split(' ').filter(Boolean));
  if (!pa.size || !pb.size) return 0;
  let comum = 0;
  for (const p of pa) if (pb.has(p)) comum++;
  return comum / Math.max(pa.size, pb.size);
}
export function falaRepetida(e, texto) {
  const norm = normalizarFala(texto);
  if (norm.length < 12) return false; // "oi", "kkkk" não contam
  return (e.ultimasFalas || []).slice(-15).some((anterior) => {
    const ant = normalizarFala(anterior);
    return ant === norm || similaridadeFalas(ant, norm) >= 0.85;
  });
}
// Registra e diz se já era repetida (quem chama pode trocar a frase).
export function registrarFalaInterativa(e, texto) {
  const repetida = falaRepetida(e, texto);
  const limpo = String(texto || '').trim().slice(0, 220);
  if (limpo) {
    e.ultimasFalas.push(limpo);
    if (e.ultimasFalas.length > MAX_ULTIMAS_FALAS) {
      e.ultimasFalas = e.ultimasFalas.slice(-MAX_ULTIMAS_FALAS);
    }
  }
  return repetida;
}
// Escolhe da lista uma frase que ela ainda não disse neste chat.
export function escolherSemRepetir(e, lista, rng = Math.random) {
  const itens = (lista || []).filter(Boolean);
  if (!itens.length) return null;
  const novas = itens.filter((item) => !falaRepetida(e, item));
  const pool = novas.length ? novas : itens;
  const escolhida = pool[Math.floor(rng() * pool.length)] || pool[0];
  registrarFalaInterativa(e, escolhida);
  return escolhida;
}
export function contextoAntiRepeticao(e) {
  const ultimas = (e?.ultimasFalas || []).slice(-8);
  if (!ultimas.length) return '';
  return `\n[ANTI-REPETIÇÃO: suas últimas falas neste chat foram: ${ultimas.map((f) => `"${f}"`).join(' | ')}. NÃO repita nem imite essas frases, bordões ou fechamentos — invente um jeito novo de dizer, sempre.]`;
}

// ------------------------------------------------------------------
// Orçamento/cooldown de falas espontâneas + silêncio sem resposta
// ------------------------------------------------------------------
export const LIMITES_ESPONTANEA = {
  maxDia: 3,
  cooldownMs: 3 * 60 * 60 * 1000,
  maxSemResposta: 2,
  silencioMs: 24 * 60 * 60 * 1000,
};
export function podeFalarEspontaneo(e, agora = Date.now(), hoje = '') {
  if (!e || e.ativo === false) return { ok: false, motivo: 'desligado' };
  const esp = e.espontaneas;
  if (esp.silencioAte > agora) return { ok: false, motivo: 'silencio', ate: esp.silencioAte };
  const usadasHoje = esp.dia === hoje ? esp.usadas : 0;
  if (usadasHoje >= LIMITES_ESPONTANEA.maxDia) return { ok: false, motivo: 'orcamento-dia' };
  if (agora - esp.ultimaEm < LIMITES_ESPONTANEA.cooldownMs) {
    return { ok: false, motivo: 'cooldown', liberaEm: esp.ultimaEm + LIMITES_ESPONTANEA.cooldownMs };
  }
  return { ok: true };
}
export function registrarEspontanea(e, agora = Date.now(), hoje = '') {
  const esp = e.espontaneas;
  if (esp.dia !== hoje) { esp.dia = hoje; esp.usadas = 0; }
  esp.usadas += 1;
  esp.ultimaEm = agora;
  esp.semResposta += 1;
  if (esp.semResposta >= LIMITES_ESPONTANEA.maxSemResposta) {
    esp.silencioAte = agora + LIMITES_ESPONTANEA.silencioMs;
  }
  return esp;
}
// Humano falou no grupo: ela não está falando sozinha — zera o silêncio.
export function registrarAtividadeHumana(e) {
  if (!e) return;
  e.espontaneas.semResposta = 0;
  e.espontaneas.silencioAte = 0;
}

// ------------------------------------------------------------------
// Baralho inédito-primeiro (persistido por categoria)
// ------------------------------------------------------------------
export function sortearInedito(e, categoria, total, rng = Math.random) {
  if (!Number.isFinite(total) || total <= 0) return -1;
  if (!ehObjeto(e.baralhos[categoria])) e.baralhos[categoria] = { vistos: [], ultimo: -1, ciclo: 1 };
  const baralho = e.baralhos[categoria];
  if (!Array.isArray(baralho.vistos)) baralho.vistos = [];
  baralho.vistos = [...new Set(baralho.vistos.filter((i) => Number.isInteger(i) && i >= 0 && i < total))];
  let livres = [];
  for (let i = 0; i < total; i++) if (!baralho.vistos.includes(i)) livres.push(i);
  if (!livres.length) {
    // Esgotou: ciclo novo, mas nunca o mesmo duas vezes seguidas.
    baralho.vistos = [];
    baralho.ciclo = (baralho.ciclo || 1) + 1;
    livres = [];
    for (let i = 0; i < total; i++) if (total === 1 || i !== baralho.ultimo) livres.push(i);
  }
  const idx = livres[Math.floor(rng() * livres.length)] ?? livres[0];
  baralho.vistos.push(idx);
  baralho.ultimo = idx;
  return idx;
}
export function progressoBaralho(e, categoria, total) {
  const baralho = e.baralhos?.[categoria];
  const vistos = Array.isArray(baralho?.vistos) ? baralho.vistos.length : 0;
  return { vistos, total, ciclo: baralho?.ciclo || 1 };
}

// ------------------------------------------------------------------
// Votações (polêmica / impossível / tribunal / enquete)
// ------------------------------------------------------------------
export function abrirVotacao(e, tipo, { pergunta, opcoes, agora = Date.now(), duracaoMs = 0, dia = '', extra = {} } = {}) {
  const votacao = {
    id: `${tipo}-${agora.toString(36)}`,
    pergunta: String(pergunta || ''),
    opcoes: [...(opcoes || [])],
    votos: {},
    abertaEm: agora,
    fechaEm: duracaoMs > 0 ? agora + duracaoMs : 0,
    dia,
    encerrada: false,
    extra: ehObjeto(extra) ? extra : {},
  };
  e.votacoes[tipo] = votacao;
  return votacao;
}
export function votacaoAberta(e, tipo, agora = Date.now()) {
  const v = e.votacoes?.[tipo];
  if (!v || v.encerrada) return null;
  if (v.fechaEm && agora >= v.fechaEm) return null;
  return v;
}
export function resultadoVotacao(v) {
  const contagens = (v?.opcoes || []).map(() => 0);
  for (const idx of Object.values(v?.votos || {})) {
    if (Number.isInteger(idx) && idx >= 0 && idx < contagens.length) contagens[idx] += 1;
  }
  const total = contagens.reduce((a, b) => a + b, 0);
  const percentuais = contagens.map((c) => (total ? Math.round((c / total) * 100) : 0));
  let liderIdx = null;
  if (total > 0) {
    const max = Math.max(...contagens);
    const lideres = contagens.map((c, i) => (c === max ? i : -1)).filter((i) => i >= 0);
    liderIdx = lideres.length === 1 ? lideres[0] : null; // empate = sem líder
  }
  return { contagens, total, percentuais, liderIdx };
}
export function votarInterativa(e, tipo, jid, opcaoIdx, agora = Date.now()) {
  const v = e.votacoes?.[tipo];
  if (!v) return { erro: 'sem-votacao' };
  if (v.encerrada) return { erro: 'encerrada' };
  if (v.fechaEm && agora >= v.fechaEm) return { erro: 'expirada' };
  if (!Number.isInteger(opcaoIdx) || opcaoIdx < 0 || opcaoIdx >= v.opcoes.length) {
    return { erro: 'opcao-invalida' };
  }
  const anterior = v.votos[jid];
  const trocou = anterior !== undefined && anterior !== opcaoIdx;
  v.votos[jid] = opcaoIdx;
  return { ok: true, trocou, jaEra: anterior === opcaoIdx, votacao: v, resultado: resultadoVotacao(v) };
}
export function encerrarVotacao(e, tipo) {
  const v = e.votacoes?.[tipo];
  if (!v) return null;
  v.encerrada = true;
  return { votacao: v, resultado: resultadoVotacao(v) };
}

// ------------------------------------------------------------------
// História coletiva
// ------------------------------------------------------------------
export const MAX_TRECHOS_HISTORIA = 12;
export function iniciarHistoria(e, inicio, autor, agora = Date.now()) {
  e.historia = { inicio: String(inicio || ''), trechos: [], abertaEm: agora, abertaPor: autor || null };
  return e.historia;
}
export function adicionarTrechoHistoria(e, autor, texto, agora = Date.now()) {
  const h = e.historia;
  if (!h) return { erro: 'sem-historia' };
  const limpo = String(texto || '').replace(/\s+/g, ' ').trim().slice(0, 180);
  if (limpo.length < 3) return { erro: 'trecho-curto' };
  if (h.trechos.length >= MAX_TRECHOS_HISTORIA) return { erro: 'historia-completa' };
  const ultimo = h.trechos[h.trechos.length - 1];
  if (ultimo && ultimo.autor === autor) return { erro: 'mesmo-autor' };
  h.trechos.push({ autor, texto: limpo, quando: agora });
  return { ok: true, historia: h, completa: h.trechos.length >= MAX_TRECHOS_HISTORIA };
}
export function textoHistoria(h) {
  if (!h) return '';
  const linhas = [h.inicio, ...h.trechos.map((t) => t.texto)];
  return linhas.filter(Boolean).join(' ');
}

// ------------------------------------------------------------------
// Selo diário (zoeira, sem prêmio)
// ------------------------------------------------------------------
export function seloDoDia(e, jid, hoje, rng = Math.random) {
  if (e.selosDia.dia !== hoje) e.selosDia = { dia: hoje, porPessoa: {} };
  const existente = e.selosDia.porPessoa[jid];
  if (Number.isInteger(existente) && SELOS[existente]) {
    return { selo: SELOS[existente], idx: existente, novo: false };
  }
  const idx = sortearInedito(e, 'selo', SELOS.length, rng);
  e.selosDia.porPessoa[jid] = idx;
  return { selo: SELOS[idx], idx, novo: true };
}

// ------------------------------------------------------------------
// Cooldown simples por chave (persistido)
// ------------------------------------------------------------------
export function cooldownRestanteMs(e, chave, agora, duracaoMs) {
  const ultimo = e.cooldowns?.[chave] || 0;
  return Math.max(0, duracaoMs - (agora - ultimo));
}
export function marcarCooldown(e, chave, agora = Date.now()) {
  e.cooldowns[chave] = agora;
}

// ------------------------------------------------------------------
// PV: afinidade sem saldo + check-in de humor opt-in
// ------------------------------------------------------------------
export const NIVEIS_AFINIDADE = [
  { pontos: 0, emoji: '🌱', nome: 'Conhecida' },
  { pontos: 20, emoji: '🏮', nome: 'Colega de lanterninha' },
  { pontos: 60, emoji: '🌸', nome: 'Amiga' },
  { pontos: 150, emoji: '💕', nome: 'Amiga de verdade' },
  { pontos: 300, emoji: '🫂', nome: 'Família de coração' },
  { pontos: 600, emoji: '♾️', nome: 'Laço de lanterninha' },
];
export const AFINIDADE_MAX_DIA = 12;
export const AFINIDADE_INTERVALO_MS = 5 * 60 * 1000;
export function nivelAfinidade(pontos) {
  const p = Math.max(0, Number(pontos) || 0);
  let atual = NIVEIS_AFINIDADE[0];
  let proximo = null;
  for (let i = 0; i < NIVEIS_AFINIDADE.length; i++) {
    if (p >= NIVEIS_AFINIDADE[i].pontos) atual = NIVEIS_AFINIDADE[i];
    else { proximo = NIVEIS_AFINIDADE[i]; break; }
  }
  const faltam = proximo ? proximo.pontos - p : 0;
  const base = atual.pontos;
  const teto = proximo ? proximo.pontos : base;
  const progressoPct = proximo ? Math.min(100, Math.round(((p - base) / Math.max(1, teto - base)) * 100)) : 100;
  return { atual, proximo, faltam, progressoPct, pontos: p };
}
// 1 ponto por interação espaçada, teto diário: conversar vale, spam não.
export function registrarInteracaoPv(pv, hoje, agora = Date.now()) {
  const af = pv.afinidade;
  const nivelAntes = nivelAfinidade(af.pontos).atual.nome;
  if (af.ultimoDiaAtivo !== hoje) {
    af.ultimoDiaAtivo = hoje;
    af.diasAtivos += 1;
  }
  if (af.dia !== hoje) { af.dia = hoje; af.pontosDia = 0; }
  let ganhou = false;
  if (af.pontosDia < AFINIDADE_MAX_DIA && agora - af.ultimaEm >= AFINIDADE_INTERVALO_MS) {
    af.pontos += 1;
    af.pontosDia += 1;
    af.ultimaEm = agora;
    ganhou = true;
  }
  const nivel = nivelAfinidade(af.pontos);
  return { ganhou, pontos: af.pontos, nivel, subiuNivel: ganhou && nivel.atual.nome !== nivelAntes };
}
export function humorPendenteHoje(pv, hoje) {
  // Pergunta 1x/dia no máximo: se a pessoa ignorou, não insiste.
  return pv.checkin === true && pv.humor.dia !== hoje && pv.humor.perguntadoDia !== hoje;
}
function diaAnterior(hoje) {
  const d = new Date(`${hoje}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
export function registrarHumor(pv, valorId, hoje) {
  const humor = HUMORES_CHECKIN.find((h) => h.id === valorId);
  if (!humor) return { erro: 'humor-invalido' };
  const hu = pv.humor;
  const jaEraHoje = hu.dia === hoje;
  if (!jaEraHoje) {
    hu.sequencia = hu.ultimoDia === diaAnterior(hoje) ? hu.sequencia + 1 : 1;
    hu.ultimoDia = hoje;
  }
  hu.dia = hoje;
  hu.valor = humor.id;
  hu.historico[hoje] = humor.id;
  const dias = Object.keys(hu.historico).sort();
  while (dias.length > 30) delete hu.historico[dias.shift()];
  return { ok: true, humor, sequencia: hu.sequencia, atualizado: jaEraHoje };
}

// ------------------------------------------------------------------
// Administração interativa: proteções clicáveis + confirmação
// ------------------------------------------------------------------
// Mesmas chaves booleanas do configGrupo (ordem da linha de sync com o
// irmão, igual ao toggleGrupo do index.js).
export const PROTECOES_INTERATIVA = [
  { chave: 'antilink', emoji: '🔗', rotulo: 'Anti-link', descricao: 'Bane quem mandar link' },
  { chave: 'antilink2', emoji: '🔗', rotulo: 'Anti-link 2', descricao: 'Link sem http (site.com)' },
  { chave: 'antilinkgp', emoji: '👥', rotulo: 'Anti-link GP', descricao: 'Link de grupo' },
  { chave: 'antispam', emoji: '🚫', rotulo: 'Anti-spam', descricao: 'Flood dá advertência; 3 = ban' },
  { chave: 'antipalavrao', emoji: '🤬', rotulo: 'Anti-palavrão', descricao: 'Palavrão dá advertência; 3 = ban' },
  { chave: 'antitrava', emoji: '🧱', rotulo: 'Anti-trava', descricao: 'Trava de texto/mídia/menção em massa' },
  { chave: 'antifake', emoji: '🌎', rotulo: 'Anti-fake', descricao: 'Expulsa número estrangeiro que entrar' },
  { chave: 'antidelete', emoji: '🕵️', rotulo: 'Anti-delete', descricao: 'Mostra mensagem apagada' },
  { chave: 'antivideo', emoji: '🎬', rotulo: 'Anti-vídeo', descricao: 'Bane quem mandar vídeo' },
  { chave: 'antiimg', emoji: '🖼️', rotulo: 'Anti-imagem', descricao: 'Bane quem mandar imagem' },
  { chave: 'antiaudio', emoji: '🎧', rotulo: 'Anti-áudio', descricao: 'Bane quem mandar áudio' },
  { chave: 'antidoc', emoji: '📄', rotulo: 'Anti-documento', descricao: 'Bane quem mandar documento' },
  { chave: 'antictt', emoji: '👤', rotulo: 'Anti-contato', descricao: 'Bane quem mandar contato' },
  { chave: 'antisticker', emoji: '🏷️', rotulo: 'Anti-figurinha', descricao: 'Bane quem mandar figurinha' },
  { chave: 'anticatalogo', emoji: '🛍️', rotulo: 'Anti-catálogo', descricao: 'Bane quem mandar catálogo' },
  { chave: 'antiloc', emoji: '📍', rotulo: 'Anti-localização', descricao: 'Bane quem mandar localização' },
  { chave: 'antistatus', emoji: '📢', rotulo: 'Anti-status', descricao: 'Bane quem marcar o status do grupo' },
  { chave: 'antipay', emoji: '💸', rotulo: 'Anti-pay', descricao: 'Mensagem de pagamento (Pix)' },
  { chave: 'antifantasma', emoji: '👻', rotulo: 'Anti-fantasma', descricao: 'Mensagem invisível' },
  { chave: 'antiroubo', emoji: '🛡️', rotulo: 'Anti-roubo', descricao: 'Só dono do grupo/mestre/mãe mexe nos admins' },
  { chave: 'antinotas', emoji: '📝', rotulo: 'Anti-notas', descricao: 'Bane quem mandar enquete/nota' },
  { chave: 'antiligar', emoji: '📞', rotulo: 'Anti-ligar', descricao: 'Ligação pra Sants: recusa, bloqueia e avisa aqui' },
];
export function listaProtecoes(g) {
  return PROTECOES_INTERATIVA.map((p) => ({ ...p, ativo: g?.[p.chave] === true }));
}
export function alternarProtecao(g, chave) {
  const protecao = PROTECOES_INTERATIVA.find((p) => p.chave === chave);
  if (!protecao) return { erro: 'protecao-invalida' };
  g[chave] = g[chave] !== true;
  return { ok: true, ...protecao, ativo: g[chave] };
}
export function linhaSyncProtecoes(g) {
  const ativas = PROTECOES_INTERATIVA.filter((p) => g?.[p.chave] === true).map((p) => p.chave);
  return `[SANTS-PROTECOES] ${ativas.join(',')}`;
}

// Confirmação antes de kick/ban/rebaixar: pendente em memória (Map),
// expira rápido e só quem pediu confirma — restart cancela (seguro).
export const EXPIRA_CONFIRMACAO_MS = 60 * 1000;
export function criarConfirmacaoAdm(mapa, { chatId, autorIds, acao, alvo, agora = Date.now(), token }) {
  const pendente = {
    chatId,
    autorIds: [...new Set((autorIds || []).filter(Boolean))],
    acao,
    alvo,
    criadaEm: agora,
    expiraEm: agora + EXPIRA_CONFIRMACAO_MS,
    token: String(token || ''),
  };
  mapa.set(`${chatId}:${pendente.token}`, pendente);
  return pendente;
}
function buscarConfirmacao(mapa, chatId, token, autorIds, agora) {
  const chave = `${chatId}:${String(token || '')}`;
  const pendente = mapa.get(chave);
  if (!pendente) return { erro: 'nao-encontrada' };
  if (agora >= pendente.expiraEm) {
    mapa.delete(chave);
    return { erro: 'expirada' };
  }
  const ids = (autorIds || []).filter(Boolean);
  if (!pendente.autorIds.some((id) => ids.includes(id))) return { erro: 'autor-diferente' };
  return { pendente, chave };
}
export function consumirConfirmacaoAdm(mapa, { chatId, token, autorIds, agora = Date.now() }) {
  const achado = buscarConfirmacao(mapa, chatId, token, autorIds, agora);
  if (achado.erro) return achado;
  mapa.delete(achado.chave);
  return { ok: true, pendente: achado.pendente };
}
export function cancelarConfirmacaoAdm(mapa, { chatId, token, autorIds, agora = Date.now() }) {
  const achado = buscarConfirmacao(mapa, chatId, token, autorIds, agora);
  if (achado.erro) return achado;
  mapa.delete(achado.chave);
  return { ok: true, pendente: achado.pendente };
}

// ------------------------------------------------------------------
// Pets restaurados da Sants jogadora (lista que o dono colou em
// 2026-12-18, depois da perda do rpg.json). Ids conferidos na
// LOJA_ANOMALIA do index.js (cat 'Pets'). Semeadura só COMPLETA
// faltantes: pet que ela ganhar depois nunca é apagado, XP maior
// nunca é rebaixado, e os 3 em uso são exatamente os da lista.
// ------------------------------------------------------------------
export const PETS_RESTAURADOS_SANTS = {
  emUso: [
    { id: 'xeno', nome: '👽 Xenomorfo', nivel: 10 },
    { id: 'herobrine', nome: '🕷️ Herobrine', nivel: 7 },
    { id: 'sombra-eterna', nome: '👤 Sombra Eterna', nivel: 7 },
  ],
  guardados: [
    { id: 'gato', nome: '🐈‍⬛ Gato Preto', nivel: 3 },
    { id: 'scp173', nome: '🗿 SCP-173', nivel: 10 },
    { id: 'fantasminha', nome: '👻 Fantasminha', nivel: 3 },
    { id: 'freddy', nome: '🐻 Freddy Fazbear', nivel: 10 },
    { id: 'huggy', nome: '👹 Huggy Wuggy', nivel: 1 },
    { id: 'hamsuke', nome: '🐹 Hamsuke', nivel: 1 },
    { id: 'mini-sants', nome: '🏮 Mini Sants', nivel: 10 },
    { id: 'gamabunta', nome: '🐸 Gamabunta', nivel: 1 },
  ],
};
// jog = registro RPG dela; loja = lojaAnomalia(jog) ({pets, petsAtivos}).
// xpParaNivel = xpParaNivelPet do index.js ((nv-1)^2*100).
export function completarPetsRestauradosSants(jog, loja, xpParaNivel) {
  if (!jog || !loja) return { adicionados: [], xpAjustados: [], ativos: [], mudou: false };
  const ativosAntes = Array.isArray(loja.petsAtivos) ? [...loja.petsAtivos] : null;
  const flagAntes = jog.npcOculto?.petsRestaurados === true;
  if (!Array.isArray(loja.pets)) loja.pets = [];
  if (!jog.petsXp || typeof jog.petsXp !== 'object' || Array.isArray(jog.petsXp)) jog.petsXp = {};
  const adicionados = [];
  const xpAjustados = [];
  for (const pet of [...PETS_RESTAURADOS_SANTS.emUso, ...PETS_RESTAURADOS_SANTS.guardados]) {
    if (!loja.pets.includes(pet.id)) {
      loja.pets.push(pet.id);
      adicionados.push(pet.id);
    }
    const xpMinimo = xpParaNivel(pet.nivel);
    const xpAtual = Number(jog.petsXp[pet.id]) || 0;
    if (xpAtual < xpMinimo || jog.petsXp[pet.id] === undefined) {
      jog.petsXp[pet.id] = Math.max(xpAtual, xpMinimo);
      if (xpAtual < xpMinimo) xpAjustados.push(pet.id);
    }
  }
  // Em uso = exatamente o trio restaurado (ordem da lista). Pets novos
  // que ela ganhar ficam guardados até ela trocar — a sessão do NPC
  // não reordena por preço por cima disso (flag no registro).
  loja.petsAtivos = PETS_RESTAURADOS_SANTS.emUso.map((p) => p.id);
  // Flag NUNCA bloqueia: ela só marca que já restaurou (pra sessão do
  // NPC manter o trio). Faltando pet da lista, completa mesmo com a
  // flag já true — e registro sem npcOculto (cópia comum de backup)
  // ganha o marcador aqui, senão a flag nunca gravava.
  if (!jog.npcOculto || typeof jog.npcOculto !== 'object') {
    jog.npcOculto = { quem: 'sants', criadoEm: Date.now(), ultimoTick: Date.now(), sessoes: 0, chefeDia: null };
  }
  jog.npcOculto.petsRestaurados = true;
  // mudou inclui ativos/flag: sem isso, registro que já tinha os pets
  // mas com o time errado não era salvo e o trio sumia no restart.
  const mudou = adicionados.length > 0 || xpAjustados.length > 0 || !flagAntes
    || !ativosAntes || ativosAntes.length !== loja.petsAtivos.length
    || ativosAntes.some((id, i) => id !== loja.petsAtivos[i]);
  return { adicionados, xpAjustados, ativos: [...loja.petsAtivos], total: loja.pets.length, mudou };
}

// ------------------------------------------------------------------
// Esquadrão das Sombras restaurado da Momor (subdona, Necromante).
// Estado de ANTES da perda (lista do dono, 2026-12-18): 34 capturados,
// 35 extrações; a página conhecida traz 20 nomes (5 ativos + 15).
// A lista de AGORA (29 capturados/79 extrações) NÃO é alvo: a
// semeadura é UNIÃO — completa os de antes sem apagar nenhum dos
// atuais, nunca rebaixa poder/essência/extrações, e os ATIVOS voltam
// a ser os 5 de antes. Roda uma vez por registro (flag), pra ela
// poder trocar os ativos depois sem a semeadura desfazer.
// Nomes exatos do CHEFES_ANOMALIA (index.js); Morcego de Pedra é
// monstro da masmorra, entra com o nome dele mesmo.
// ------------------------------------------------------------------
export const ESQUADRAO_RESTAURADO_MOMOR = {
  extracoes: 35,
  ativos: [
    { nome: '🌑 Rei Demônio Amaldiçoado', poder: 10, essencias: 1 },
    { nome: '👁️ Makima, o Demônio do Controle', poder: 9, essencias: 0 },
    { nome: '🌍 O Caçador de Poderes', poder: 9, essencias: 0 },
    { nome: '🦀 Gotou, o Corpo de Cinco Parasitas', poder: 9, essencias: 0 },
    { nome: '🪨 Roshan, o Guardião do Aegis', poder: 9, essencias: 0 },
  ],
  colecao: [
    { nome: '🔥 Signora, a Dama das Chamas', poder: 9, essencias: 0 },
    { nome: '🌱 Broccoli, a Árvore Divina', poder: 9, essencias: 0 },
    { nome: '🏫 A Maldição da Turma 3-3, o Ano que Não Acaba', poder: 9, essencias: 0 },
    { nome: '🐉 Dvalin, o Dragão do Vento', poder: 8, essencias: 0 },
    { nome: '🪽 Kakine Teitoku, o Dark Matter', poder: 8, essencias: 0 },
    { nome: '🕊️ Satan, o Anjo que Amou Tarde Demais', poder: 8, essencias: 0 },
    { nome: '🐋 Baleia Branca, a Névoa que Apaga Nomes', poder: 8, essencias: 0 },
    { nome: '🕷️ Saigomo', poder: 8, essencias: 0 },
    { nome: '🌋 Jogo, a Maldição do Vulcão', poder: 7, essencias: 0 },
    { nome: '🌲 O Ser da Floresta', poder: 7, essencias: 0 },
    { nome: '😈 Pazuzu', poder: 7, essencias: 0 },
    { nome: '🦈 O Reaper Leviathan', poder: 7, essencias: 0 },
    { nome: '🎩 Pyramid Head', poder: 7, essencias: 0 },
    { nome: '😈 O Demônio de Verônica', poder: 7, essencias: 0 },
    { nome: '🦇 Morcego de Pedra', poder: 6, essencias: 0 },
  ],
};
const normalizarNomeEsquadrao = (nome) => String(nome || '')
  .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\s+/g, ' ').trim();
// jog = registro RPG dela; catalogo = CHEFES_ANOMALIA do index.js;
// habilidadeDe = habilidadesDoChefe(boss)[0] do index.js.
// Só completa: entrada existente mantém o maior poder/essência/nível,
// sombra atual fora da lista fica, extrações nunca caem.
export function completarEsquadraoRestauradoMomor(jog, catalogo = [], habilidadeDe = () => null) {
  const vazio = { adicionados: [], fortalecidos: [], ativos: [], total: 0, extracoes: 0, jaSemeado: false };
  if (!jog || typeof jog !== 'object') return vazio;
  if (jog.esquadraoRestauradoMomor === true) {
    return { ...vazio, jaSemeado: true, total: (jog.esquadraoSombras || []).length, extracoes: jog.sombrasExtraidas || 0, ativos: [...(jog.sombrasAtivas || [])] };
  }
  if (!Array.isArray(jog.esquadraoSombras)) jog.esquadraoSombras = [];
  const porNome = new Map(jog.esquadraoSombras.map((s) => [normalizarNomeEsquadrao(s?.nome), s]));
  const bossPorNome = new Map((catalogo || []).map((b) => [normalizarNomeEsquadrao(b?.nome), b]));
  const adicionados = [];
  const fortalecidos = [];
  for (const alvo of [...ESQUADRAO_RESTAURADO_MOMOR.ativos, ...ESQUADRAO_RESTAURADO_MOMOR.colecao]) {
    const chave = normalizarNomeEsquadrao(alvo.nome);
    const boss = bossPorNome.get(chave);
    const atual = porNome.get(chave);
    if (!atual) {
      const entrada = {
        nome: alvo.nome,
        nivel: Math.max(1, Math.min(20, Math.floor(Number(boss?.nivel) || 10))),
        poder: alvo.poder,
        habilidade: boss ? (habilidadeDe(boss) || null) : (alvo.nome.includes('Morcego') ? 'dreno' : null),
        essencias: alvo.essencias,
        origem: 'restaurado',
        capturadoEm: 0,
        atualizadoEm: 0,
      };
      jog.esquadraoSombras.push(entrada);
      porNome.set(chave, entrada);
      adicionados.push(alvo.nome);
    } else {
      const antes = `${atual.poder}/${atual.essencias || 0}`;
      atual.poder = Math.max(Math.floor(Number(atual.poder) || 1), alvo.poder);
      atual.essencias = Math.max(Math.floor(Number(atual.essencias) || 0), alvo.essencias);
      if (!atual.habilidade && boss) atual.habilidade = habilidadeDe(boss) || null;
      if (`${atual.poder}/${atual.essencias}` !== antes) fortalecidos.push(alvo.nome);
    }
  }
  jog.sombrasExtraidas = Math.max(Math.floor(Number(jog.sombrasExtraidas) || 0), ESQUADRAO_RESTAURADO_MOMOR.extracoes);
  // Ativos = os 5 de antes (ordem da lista), sem tocar na coleção.
  jog.sombrasAtivas = ESQUADRAO_RESTAURADO_MOMOR.ativos.map((a) => a.nome);
  jog.sombrasAtivasDefinidas = true;
  jog.esquadraoRestauradoMomor = true;
  return {
    adicionados,
    fortalecidos,
    ativos: [...jog.sombrasAtivas],
    total: jog.esquadraoSombras.length,
    extracoes: jog.sombrasExtraidas,
    jaSemeado: false,
  };
}
