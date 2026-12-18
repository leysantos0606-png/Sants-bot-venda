// Menus do Sants Bot — textos e dados das brincadeiras.
// Estilo organizado igual ao TedBot (índice de submenus), mas na
// temática do Sants Bot. Funções puras, para facilitar os testes.

// ---------------------------------------------------------------------------
// Cabeçalho dos menus (data, hora e dono, como no menu do TedBot).
// ---------------------------------------------------------------------------
function cabecalhoMenu(titulo, dono) {
  const agora = new Date();
  const data = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(agora);
  const hora = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).format(agora);
  const donoTxt = dono ? `@${String(dono).split('@')[0]}` : 'não definido';
  return [
    '┏╾═╼❋╾═╼⟡╾═╼❋╾═╼┓',
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    `┃ ⟡ ${titulo} ⟡`,
    `┃ 𖦹 ${data}`,
    `┃ 𖦹 ${hora}`,
    `┃ 𖦹 Dono: ${donoTxt}`,
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
  ];
}

// Troca o prefixo dos comandos no texto do menu (!menu → .menu).
// Só troca o "!" que vem antes de uma letra ou "<" (nome de comando),
// então "BANIDO!" e as piadas não são afetadas.
export function comPrefixo(texto, prefixo) {
  if (!prefixo || prefixo === '!') return texto;
  return texto.replace(/!(?=[a-zA-Zà-úÀ-Ú0-9<])/g, prefixo);
}

function rodapeMenu() {
  return ['┣┄┅┄┅┄┅┄┅┄┅┄┄┫', '┗╾═╼❋╾═╼⟡╾═╼❋╾═╼┛'];
}

function secaoMenu(titulo, linhas) {
  return [`┃ ❖ ${titulo} ❖`, '┣┄┄┄┄┄┄┄┄┄┄┄┄┄┄┫', ...linhas, '┣┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┫'];
}

// ---------------------------------------------------------------------------
// Menus clicáveis (#menu com lista, igual aos botões do #play): catálogo
// dos submenus. O clique volta como id "menuabrir:<comando>" e o index.js
// reemite como se a pessoa tivesse escrito o comando — os comandos
// escritos continuam funcionando igual.
// ---------------------------------------------------------------------------
export const MENUS_CLICAVEIS = [
  { secao: '👻 Jogar', itens: [
    { comando: 'menuanomalia', titulo: '👻 Anomalia', descricao: 'Atalhos clicáveis para jogar, loja, missões e personagem' },
    { comando: 'menujogos', titulo: '🕹️ Jogos', descricao: 'Toque para abrir Among Us, Lobisomem, Uno e outros jogos' },
    { comando: 'menucassino', titulo: '🎰 Cassino', descricao: 'Aviator, Bingo, Mines, Plinko, Keno e outros na lista clicável; aposta só com Gold informado' },
    { comando: 'menugold', titulo: '🌟 Gold', descricao: 'Atalhos clicáveis para saldo, diário, loja e rankings' },
    { comando: 'brincadeiras', titulo: '🎲 Brincadeiras', descricao: 'Rankings, medidores e diversão' },
  ] },
  { secao: '🏮 Grupo e família', itens: [
    { comando: 'menuadm', titulo: '🛡️ Admin', descricao: 'Painel clicável de configurações do grupo' },
    { comando: 'interacoesfamilia', titulo: '💕 Família', descricao: 'Interações de mãe/pai e filha' },
    { comando: 'menualuguel', titulo: '🏠 Aluguel', descricao: 'Aluguel da Sants por dias' },
  ] },
  { secao: '🧰 Ferramentas', itens: [
    { comando: 'menufigurinhas', titulo: '🖼️ Figurinhas', descricao: 'Tudo de figurinha' },
    { comando: 'menudownload', titulo: '⬇️ Downloads', descricao: 'Baixar TikTok, Instagram e YouTube' },
    { comando: 'menuutilidades', titulo: '🧰 Utilidades', descricao: 'Toque para ver exemplos de clima, tradução, QR e mais' },
  ] },
  { secao: '👻 Sants', itens: [
    { comando: 'menu', titulo: '🏮 Menu principal', descricao: 'Voltar pro começo' },
    { comando: 'menudono', titulo: '👑 Dono', descricao: 'Comandos do dono do bot' },
    { comando: 'novidades', titulo: '✨ Novidades', descricao: 'O que chegou de novo na Sants' },
  ] },
];

// Atalhos de um toque dentro dos submenus mais usados. As ações de cassino
// apenas exibem como jogar; nunca iniciam uma aposta sem valor informado.
export const ACOES_MENU_CLICAVEIS = {
  menucassino: {
    titulo: '🎰 Escolher jogo',
    corpo: 'Toca em um jogo para ver como começar. A Sants não aposta Gold sem você informar o valor. 👇',
    itens: [
      { id: 'casino_gold', titulo: '🌟 Meu Gold', descricao: 'Ver saldo', comando: 'gold' },
      { id: 'casino_aviator', titulo: '✈️ Aviator', descricao: 'Ver uso e exemplo', resposta: '✈️ Para jogar, envie: !aviator <Gold> <alvo>. Exemplo: !aviator 1000 2,5. O saque é automático na meta.' },
      { id: 'casino_slots', titulo: '🐯 Tigrinho e Slots', descricao: 'Ver comandos', resposta: '🐯 Tigrinho: !tigrinho <Gold>\n🎰 Slots: !slots <Gold>\nInforme o valor em Gold no comando para jogar.' },
      { id: 'casino_minas', titulo: '💣 Mines', descricao: 'Ver uso e comandos', resposta: '💣 Comece com !minas <Gold> [3|5|8|12]. Depois escolha uma casa com !minas <1-25> ou saque com !minas sacar.' },
      { id: 'casino_plinko', titulo: '🎯 Plinko', descricao: 'Ver comando', resposta: '🎯 Para jogar, envie: !plinko <Gold>.' },
      { id: 'casino_keno', titulo: '🎱 Keno', descricao: 'Ver uso e exemplo', resposta: '🎱 Envie !keno <Gold> <5 números de 1 a 40>. Exemplo: !keno 1000 3,7,12,19,25.' },
      { id: 'casino_bingo', titulo: '🎱 Bingo', descricao: 'Ver comandos da sala', resposta: '🎱 !bingo abrir <Gold> cria a sala; !bingo entrar compra uma cartela. Quem abriu inicia com !bingo iniciar. Precisa de pelo menos 2 jogadores.' },
      { id: 'casino_leilao', titulo: '🔨 Leilão', descricao: 'Abrir exclusivos ou ver catálogo', resposta: '🔨 Veja os itens com !leilao itens. Para abrir um leilão exclusivo, use !leilao exclusivo [id]. O item é entregue ao vencedor; o lance vencedor é consumido.' },
      { id: 'casino_roleta', titulo: '🎡 Roleta', descricao: 'Ver comando', resposta: '🎡 Para jogar, envie !roleta <Gold> [vermelho|preto|verde]. A aposta só acontece depois que você informar o valor.' },
    ],
  },
  menujogos: {
    titulo: '🎮 Escolher jogo',
    corpo: 'Toca em um jogo para abrir a sala ou começar uma rodada. 👇',
    itens: [
      { id: 'jogos_amongus', titulo: '🚀 Among Us', descricao: 'Abrir sala no grupo', comando: 'amongus' },
      { id: 'jogos_lobisomem', titulo: '🐺 Lobisomem', descricao: 'Abrir vila no grupo', comando: 'lobisomem' },
      { id: 'jogos_uno', titulo: '🃏 Uno', descricao: 'Abrir mesa no grupo', comando: 'uno' },
      { id: 'jogos_emoji', titulo: '🎬 Quiz de Emoji', descricao: 'Começar o quiz no grupo', comando: 'emoji' },
      { id: 'jogos_anagrama', titulo: '🔤 Anagrama', descricao: 'Começar desafio de palavras', comando: 'anagrama' },
      { id: 'jogos_memoria', titulo: '🧠 Memória', descricao: 'Começar jogo de memória', comando: 'memoria' },
      { id: 'jogos_forca', titulo: '🪢 Forca', descricao: 'Começar uma partida', comando: 'forca' },
      { id: 'jogos_dado', titulo: '🎲 Dado', descricao: 'Rolar um dado', comando: 'dado' },
    ],
  },
  menuanomalia: {
    titulo: '👻 Ações da Anomalia',
    corpo: 'Toca para abrir uma atividade ou consultar sua anomalia. 👇',
    itens: [
      { id: 'anomalia_jogar', titulo: '🌀 Jogar Anomalia', descricao: 'Começar uma exploração', comando: 'anomalia' },
      { id: 'anomalia_chefe', titulo: '👹 Enfrentar Chefe', descricao: 'Abrir uma batalha', comando: 'chefe' },
      { id: 'anomalia_missoes', titulo: '📜 Missões', descricao: 'Ver missões disponíveis', comando: 'missoes' },
      { id: 'anomalia_investigar', titulo: '🔦 Investigar', descricao: 'Ver investigação paranormal', comando: 'investigar' },
      { id: 'anomalia_inventario', titulo: '🎒 Inventário', descricao: 'Ver seus itens', comando: 'inventario' },
      { id: 'anomalia_loja', titulo: '🛒 Loja', descricao: 'Ver a loja da Anomalia', comando: 'lojaanomalia' },
      { id: 'anomalia_classes', titulo: '✨ Classes', descricao: 'Ver classes disponíveis', comando: 'classes' },
      { id: 'anomalia_status', titulo: '🧾 Personagem', descricao: 'Ver seus status de RPG', comando: 'statusrpg' },
    ],
  },
  menugold: {
    titulo: '🌟 Atalhos Gold',
    corpo: 'Toca para consultar seu saldo, ganhar Gold ou abrir a loja. 👇',
    itens: [
      { id: 'gold_saldo', titulo: '💰 Meu saldo', descricao: 'Ver Gold e moedas', comando: 'saldo' },
      { id: 'gold_diario', titulo: '🎁 Resgatar Gold diário', descricao: 'Reivindicar recompensa diária', comando: 'dailygold' },
      { id: 'gold_ranking', titulo: '🏆 Ranking Gold', descricao: 'Ver os mais ricos', comando: 'rankgold' },
      { id: 'gold_ganhar', titulo: '🪙 Como ganhar Gold', descricao: 'Ver formas de ganhar', comando: 'ganhargold' },
      { id: 'gold_loja', titulo: '✨ Loja Gold', descricao: 'Ver itens à venda', comando: 'lojagold' },
      { id: 'gold_eventos', titulo: '🎉 Eventos', descricao: 'Ver evento e premiação', comando: 'evento' },
      { id: 'gold_cassino', titulo: '🎰 Cassino', descricao: 'Abrir jogos em Gold', comando: 'menucassino' },
    ],
  },
  menuutilidades: {
    titulo: '🧰 Escolher utilidade',
    corpo: 'Toca numa opção para ver o formato do comando. 👇',
    itens: [
      { id: 'util_clima', titulo: '🌦️ Clima', descricao: 'Consultar uma cidade', resposta: '🌦️ Envie !clima <cidade>. Exemplo: !clima São Paulo.' },
      { id: 'util_traduzir', titulo: '🌐 Traduzir', descricao: 'Traduzir um texto', resposta: '🌐 Envie !traduzir <idioma> <texto>. Exemplo: !traduzir en bom dia.' },
      { id: 'util_qr', titulo: '🔳 QR Code', descricao: 'Gerar QR Code', resposta: '🔳 Envie !qr <texto ou link> para gerar um QR Code.' },
      { id: 'util_calculadora', titulo: '🧮 Calculadora', descricao: 'Calcular uma expressão', resposta: '🧮 Envie !calculadora <conta>. Exemplo: !calculadora 12*8+5.' },
      { id: 'util_tts', titulo: '🔊 Texto em áudio', descricao: 'Fazer a Sants falar', resposta: '🔊 Envie !tts <texto> e a Sants responde em áudio.' },
      { id: 'util_ouvir', titulo: '🎙️ Transcrever áudio', descricao: 'Responder um áudio', resposta: '🎙️ Responda a um áudio com !ouvir para receber a transcrição.' },
      { id: 'util_ocr', titulo: '📝 Ler imagem', descricao: 'Extrair texto de uma imagem', resposta: '📝 Responda a uma imagem com !ocr para tentar extrair o texto.' },
    ],
  },
};

// Controles do painel administrativo. Cada ação reutiliza um comando que já
// existe em index.js; o clique nunca altera a configuração diretamente.
export const CONTROLES_MENU_ADMIN = [
  { id: 'antilink', campo: 'antilink', comando: 'antilink', nome: 'Anti-link', emoji: '🔗' },
  { id: 'antipay', campo: 'antipay', comando: 'antipay', nome: 'Anti-pay', emoji: '💸' },
  { id: 'antifantasma', campo: 'antifantasma', comando: 'antifantasma', nome: 'Anti-fantasma', emoji: '👻' },
  { id: 'antipalavrao', campo: 'antipalavrao', comando: 'antipalavrao', nome: 'Anti-palavrão', emoji: '🤬' },
  { id: 'antilink2', campo: 'antilink2', comando: 'antilink2', nome: 'Anti-link 2', emoji: '🔗' },
  { id: 'antilinkgp', campo: 'antilinkgp', comando: 'antilinkgp', nome: 'Anti-link GP', emoji: '👥' },
  { id: 'antifake', campo: 'antifake', comando: 'antifake', nome: 'Anti-fake', emoji: '🌎' },
  { id: 'antiroubo', campo: 'antiroubo', comando: 'antiroubo', nome: 'Anti-roubo', emoji: '🛡️' },
  { id: 'antiraid', campo: 'antiraid', comando: 'antiraid', nome: 'Anti-raid', emoji: '🚨' },
  { id: 'antimencao', campo: 'antimencao', comando: 'antimencao', nome: 'Anti-menção', emoji: '📣' },
  { id: 'anticatalogo', campo: 'anticatalogo', comando: 'anticatalogo', nome: 'Anti-catálogo', emoji: '🛍️' },
  { id: 'antiloc', campo: 'antiloc', comando: 'antiloc', nome: 'Anti-localização', emoji: '📍' },
  { id: 'antistatus', campo: 'antistatus', comando: 'antistatus', nome: 'Anti-status', emoji: '📢' },
  { id: 'antidelete', campo: 'antidelete', comando: 'antidelete', nome: 'Anti-delete', emoji: '🕵️' },
  { id: 'antiedit', campo: 'antiedit', comando: 'antiedit', nome: 'Anti-edição', emoji: '📝' },
  { id: 'antispam', campo: 'antispam', comando: 'antispam', nome: 'Anti-spam', emoji: '🚫' },
  { id: 'antitrava', campo: 'antitrava', comando: 'antitrava', nome: 'Anti-trava', emoji: '🧱' },
  { id: 'antivideo', campo: 'antivideo', comando: 'antivideo', nome: 'Anti-vídeo', emoji: '🎬' },
  { id: 'antiimg', campo: 'antiimg', comando: 'antiimg', nome: 'Anti-imagem', emoji: '🖼️' },
  { id: 'antiaudio', campo: 'antiaudio', comando: 'antiaudio', nome: 'Anti-áudio', emoji: '🎧' },
  { id: 'antidoc', campo: 'antidoc', comando: 'antidoc', nome: 'Anti-documento', emoji: '📄' },
  { id: 'antictt', campo: 'antictt', comando: 'antictt', nome: 'Anti-contato', emoji: '👤' },
  { id: 'antisticker', campo: 'antisticker', comando: 'antisticker', nome: 'Anti-figurinha', emoji: '🏷️' },
  { id: 'autofigu', campo: 'autofigu', comando: 'autofigu', nome: 'Autofigu', emoji: '🖼️' },
  { id: 'welcome', campo: 'welcome', comando: 'welcome', nome: 'Boas-vindas', emoji: '👋' },
  { id: 'despedida', campo: 'despedida', comando: 'despedida', nome: 'Despedida', emoji: '👋' },
  { id: 'brincadeiras', campo: 'brincadeiras', comando: 'brincadeiras', nome: 'Brincadeiras', emoji: '🎲' },
  { id: 'ia', campo: 'ia', comando: 'ia', nome: 'Conversa com IA', emoji: '👻', ativo: (cfg) => cfg.ia !== false },
  { id: 'limitecaracteres', campo: 'limiteCaracteres', comando: 'limitecaracteres', nome: 'Limite de caracteres', emoji: '✂️', ativo: (cfg) => Number(cfg.limiteCaracteres) > 0, limite: true },
  { id: 'sodono', campo: 'soDono', comando: 'mododono', nome: 'Modo só dono', emoji: '👑' },
  { id: 'soadm', campo: 'soAdm', comando: 'soadm', nome: 'Modo só admin', emoji: '🛡️' },
];

const TAMANHO_PAGINA_MENU_ADMIN = 6;

// Dados puros para o painel: o index.js usa somente os IDs gerados abaixo e
// roteia cada clique para o comando existente, que revalida as permissões.
export function construirPaginaMenuAdmin(configGrupo = {}, pagina = 1) {
  const totalPaginas = Math.ceil(CONTROLES_MENU_ADMIN.length / TAMANHO_PAGINA_MENU_ADMIN);
  const paginaValida = Number.isInteger(pagina) ? Math.min(totalPaginas, Math.max(1, pagina)) : 1;
  const inicio = (paginaValida - 1) * TAMANHO_PAGINA_MENU_ADMIN;
  const controles = CONTROLES_MENU_ADMIN.slice(inicio, inicio + TAMANHO_PAGINA_MENU_ADMIN);
  const itens = controles.map((controle) => {
    const ativo = controle.ativo ? controle.ativo(configGrupo) : Boolean(configGrupo[controle.campo]);
    const descricao = controle.id === 'antiraid'
      ? ativo ? 'Ativo; fecha se 5 entrarem em 10s' : 'Desligado; fecha se 5 entrarem em 10s'
      : controle.limite && ativo
      ? `Ativo (${configGrupo.limiteCaracteres}); toque para desligar`
      : controle.limite
        ? 'Desligado; ao ligar, define 500 caracteres'
        : ativo ? 'Ativo; toque para desligar' : 'Desligado; toque para ligar';
    return {
      id: `menuadmin:toggle:${controle.id}:${ativo ? 'off' : 'on'}:${paginaValida}`,
      titulo: `${ativo ? '✅' : '❌'} ${controle.nome === 'Limite de caracteres' ? 'Limite chars' : controle.nome}`,
      descricao: `${controle.emoji} ${descricao}`,
    };
  });
  const navegacao = [];
  if (paginaValida > 1) navegacao.push({ titulo: '⬅️ Página anterior', descricao: `Voltar para ${paginaValida - 1}/${totalPaginas}`, id: `menuadmin:pagina:${paginaValida - 1}` });
  if (paginaValida < totalPaginas) navegacao.push({ titulo: '➡️ Próxima página', descricao: `Abrir ${paginaValida + 1}/${totalPaginas}`, id: `menuadmin:pagina:${paginaValida + 1}` });
  return {
    pagina: paginaValida,
    totalPaginas,
    titulo: `🛡️ Admin ${paginaValida}/${totalPaginas}`,
    corpo: `Painel do grupo — estado atual. Toque numa opção para ligar ou desligar; a permissão do comando será verificada. 👇`,
    itens,
    navegacao,
  };
}

// ---------------------------------------------------------------------------
// Menu Anomalia — organizado no mesmo estilo dos outros menus.
// ---------------------------------------------------------------------------
export function textoMenuAnomalia(prefixo = '!', dono = null) {
  const natalAn = (() => {
    try {
      const partes = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
      return Number(partes.find((x) => x.type === 'month').value) === 12 && Number(partes.find((x) => x.type === 'day').value) <= 25;
    } catch { return false; }
  })();
  return comPrefixo([
    ...cabecalhoMenu('🌀 𝐀𝐍𝐎𝐌𝐀𝐋𝐈𝐀 🌀', dono),
    ...secaoMenu('🎲 𝐉𝐎𝐆𝐀𝐑', [
      '┃ ⌁ !anomalia',
      '┃   ↳ Acontecimento, enigma, labirinto, cursed ou chefe (8%)',
      '┃   ↳ 🎁 Drop normal em toda anomalia: 30% (38/45% com pet mítico)',
      ...(natalAn ? ['┃   ↳ 🎄 Natal EXTRA: 20% de presente junto, sem roubar a anomalia'] : []),
      '┃',
      '┃ ⌁ !anomalia audio',
      '┃   ↳ A Sants narra a anomalia em voz',
      '┃',
      '┃ ⌁ !anomaliagrupo',
      '┃   ↳ Enigma pro grupo todo · 1º ganha 2.000 moedas',
      '┃',
      '┃ ⌁ !anomaliadupla @pessoa',
      '┃   ↳ Enigma em dupla · 1.500 + 500 moedas',
      '┃',
      '┃ ⌁ !chefe',
      '┃   ↳ Chefe da anomalia · 3 lutas por dia · escala com seu nível · 🔵 habilidade da classe gasta mana/rodada (defender recarrega!)',
      '┃',
      '┃ ⌁ !ondas',
      '┃   ↳ 🌊 Ondas de anomalias: XP seu e dos pets, chefe a cada 5 ondas · 7 corridas por dia',
      '┃ ⌁ !masmorra',
      '┃   ↳ 🏰 Masmorra: 10 salas, baú/fonte, elite na 5 e chefe final na 10 · 2 entradas por dia',
      '┃ ⌁ !dupla @parceiro',
      '┃   ↳ 👥🏰 Dungeon em dupla: vocês escolhem a raridade (!dupla @parceiro lendaria) ou sorteada (nível 1-6) — maior nível = mais difícil e loot melhor · 4 por dia (prêmio 100/75/50/25%)',
      '┃',
      '┃ ⌁ !investigar',
      '┃   ↳ Caça-fantasma · 3 evidências = 5.000 moedas + 500 Gold',
      '┃',
      '┃ ⌁ !cota',
      '┃   ↳ Cota da Companhia · 15.000 em 3 dias = 10.000 moedas + 1.000 Gold',
      '┃',
      '┃ ⌁ !trabalhar',
      '┃   ↳ Turno de vigia: descobre se é pessoa ou anomalia',
      '┃',
      '┃ ⌁ !missoes',
      '┃   ↳ 📜 3 missões diárias · completou, pagou na hora',
      '┃',
      '┃ ⌁ !batalhapet [@pessoa|sants|haru]',
      '┃   ↳ 🐾 Seus 3 pets em uso contra os 3 do oponente',
      '┃',
      '┃ ⌁ !chefemundial / !bater',
      '┃   ↳ 👹 Chefão do grupo 1x/semana · prêmio dividido pelo dano',
      '┃',
      '┃ ⌁ !trocar @pessoa',
      '┃   ↳ 🔄 Troca pet, espada, item ou moedas com outro jogador',
    ]),
    ...secaoMenu('👻 𝐏𝐄𝐑𝐒𝐎𝐍𝐀𝐆𝐄𝐌 𝐀𝐌𝐀𝐋𝐃𝐈Ç𝐎𝐀𝐃𝐀', [
      '┃ ⌁ !saldo',
      '┃   ↳ 💰 Seu dinheiro num cartão só: moedas (carteira + banco), Gold (carteira + cofre), totais e patrimônio — também !dinheiro / !grana, e marcando alguém vê o dela',
      '┃',
      '┃ ⌁ !statusrpg / !personagem',
      '┃   ↳ Classe amaldiçoada, habilidade, HP, mana, ataque, defesa e equipamentos',
      '┃',
      '┃ ⌁ !classes',
      '┃   ↳ Ver as classes amaldiçoadas (tem Academy City ⚡ e Genshin Impact 🌟), chances e habilidades',
      '┃',
      '┃ ⌁ !rolarclasse',
      '┃   ↳ Rolar sua classe (1º grátis, depois 25.000) — 1 ficar, 2 jogar fora · 🌌 PITY igual Genshin: soft pity no rolê 74, mítico GARANTIDO no 90, épico+ garantido a cada 10',
      '┃ ⌁ !destaqueclasse <nome> / !pity',
      '┃   ↳ ⭐ Escolhe uma classe mítica em destaque: 50/50 quando o mítico vier — perdeu, o próximo mítico é GARANTIDO dela (teto 180 rolês) · !pity mostra seus contadores',
      '┃',
      '┃ ⌁ !minhasclasses',
      '┃   ↳ Suas classes guardadas (até 5, ou 15 com o Grimório de Classes Eternas)',
      '┃ ⌁ !esquadrao',
      '┃   ↳ 🖤 Necromante: bosses derrotados entram pro seu esquadrão — coleção permanente, até 5 ativos lutando com você (!esquadrao ativar <nº/nome>)',
      '┃',
      '┃ ⌁ !trocarclasse <nº>',
      '┃   ↳ Trocar pra uma classe guardada (de graça)',
      '┃',
      '┃ ⌁ !descartarclasse <nº>',
      '┃   ↳ Jogar fora uma classe guardada',
      '┃',
      '┃ ⌁ !racas / !trocarrera',
      '┃   ↳ 🧬 Sua raça nasce sorteada (todas entram!) e a troca também sorteia outra, nunca a mesma: demônio, vampiro, elfo, Angel, dragão... 1ª troca grátis, depois 500.000',
      '┃',
      '┃ ⌁ !evoluirraca',
      '┃   ↳ 🔺 Evoluir a raça em 4 estágios até virar entidade única (Fenrir, Drácula, The God, Lúcifer...)',
      '┃',
      '┃ ⌁ !equipar <item> / !equipamentos',
      '┃   ↳ Arma, armadura e acessório — vale na anomalia!',
      '┃',
      '┃ ⌁ !arcanas / !arcana <nome>',
      '┃   ↳ 🃏 Cartas de build: equipa até 3 — corta cura do inimigo, mais vida, escudo, rouba-vida e as ☠️ CURSED (efeito negativo em você, mais forte no inimigo)... vale no chefe, nas ondas e no PvP!',
      '┃',
      '┃ ⌁ !inventario / !usar <item>',
      '┃   ↳ Seus itens e poções',
      '┃',
      '┃ ⌁ !profissoes / !profissao <nome>',
      '┃   ↳ Profissão — bônus no !trabalhar (pescador/minerador: +50% na coleta) · trocar espera 24h',
    ]),
    ...secaoMenu('🛡️ 𝐓𝐈𝐌𝐄𝐒 𝐄 𝐀𝐋𝐈𝐀𝐍Ç𝐀𝐒', [
      '┃ 👑 *HIERARQUIA*',
      '┃   👑 Líder manda em tudo · 🦾 braço direito decide',
      '┃   enquanto o líder não está · 🎖️ general supervisiona',
      '┃   tudo · 👻 membro executa missões/cota das trevas',
      '┃',
      '┃ ⌁ !criartime <nome>',
      '┃   ↳ 👑 Cria seu time e você vira o líder (até 20 membros)',
      '┃ ⌁ !entrartime @pessoa / !entrartime <nome>',
      '┃   ↳ 🤝 Entra no time dessa pessoa ou pelo nome —',
      '┃     time fechado pede aprovação da liderança',
      '┃ ⌁ !time / !time @pessoa / !times / !ranktime',
      '┃   ↳ 🛡️ Cartão do time (nível, comando, força,',
      '┃     guerreiros e membros), todos os times e o ranking',
      '┃ ⌁ !convidartime @pessoa · !aceitartime',
      '┃   ↳ ✉️ Convite direto com botão (vale até em time fechado)',
      '┃ ⌁ !fechartime / !abrirtime · !pedidostime',
      '┃   ↳ 🔒 Líder/braço fecha; líder, braço e general',
      '┃     decidem pedidos (!aceitarpedido / !recusarpedido)',
      '┃ ⌁ !alianca <nome do outro time> / !aceitaralianca <nome>',
      '┃   ↳ 🤝 Aliança entre times — !aliancas mostra as suas',
      '┃ ⌁ !sairtime · !removermembro @pessoa · !lematime <texto>',
      '┃   ↳ 🚪 Sair, remover conforme o cargo e o lema do time',
      '┃ ⌁ !entrartime sants · !entrartime haru',
      '┃   ↳ 🏮🌑 Guardiões da Lanterna (Sants) ou',
      '┃     Sombras Andarilhas (Haru) — eles recrutam',
      '┃     guerreiro de elite e mandam em missão todo dia!',
      '┃',
      '┃ 🦾 *CARGOS E EVOLUÇÃO*',
      '┃ ⌁ !cargos · !bracodireito @pessoa · !general @pessoa',
      '┃   ↳ ✨ Promoção com cerimônia e poderes do cargo!',
      '┃ ⌁ !supervisionar',
      '┃   ↳ 🎖️ General vê tudo: comando, tropa, pedidos,',
      '┃     cotas/missões/treino de cada membro comum',
      '┃ ⌁ !renomeartime <nome novo>',
      '┃   ↳ ✏️ Líder e braço trocam o nome a hora que quiser',
      '┃ ⌁ !missoestime',
      '┃   ↳ 🌑 Membro comum: 3 missões das trevas/dia +',
      '┃     cota de 100 pontos = +2.500 XP permanente pro time',
      '┃ ⌁ !treinartime · treinar / guerreiro <nome> / trabalhar',
      '┃   ↳ 🏋️ Evolui você, os guerreiros (nível + estágio)',
      '┃     e o time inteiro — 5 treinos + 2 trabalhos/dia',
      '┃ ⌁ !missoesguerreiros · enviar <nome> / enviar todos',
      '┃   ↳ 👹🌑 Tropa ranqueada por fama 🥇🥈🥉, barras',
      '┃     do dia e dificuldades normal/perigosa/mortal!',
      '┃     Guerreiro completa missão das trevas e volta',
      '┃     com moedas, Gold, XP pro time — e evolui!',
      '┃ ⌁ !halldafama · enfrentar <nº>',
      '┃   ↳ 🏆🌌 O mais bem trabalhado de todos: pódio',
      '┃     em degraus, patente de prestígio, coleção',
      '┃     de selos, recordes e próximo alvo!',
      '┃     Só os monstros mais perigosos: terror cósmico',
      '┃     nível ÔMEGA QUEBRADO (168–192% do seu nível)',
      '┃     e o 👑 GOD Xalthuun a 220% — o teto do jogo!',
      '┃     Resistência cósmica, fúria cedo e habilidade',
      '┃     ÚNICA APELONA de cada terror (dano verdadeiro,',
      '┃     anti-cura, silêncio, roubo de reflexão/mana)!',
      '┃     15 tentativas/dia (fugir também gasta)!',
      '┃     Prêmio de prestígio: Ômega 75–90 mil moedas,',
      '┃     GOD 180 mil! 1ª vitória 100%, 2ª 50%, 3ª 25%,',
      '┃     4ª 10%, 5ª 5%, da 6ª em diante 2% (anti-farm).',
      '┃     Selo novo +50% (uma vez por terror),',
      '┃     cada um com câmara, selo, lore e frases!',
      '┃     Monstros novos e únicos, só existem no Hall!',
      '┃     Pódio/prestígio só pros 3 melhores jogadores',
      '┃',
      '┃ 👹 *EXPEDIÇÃO DE RECRUTAMENTO*',
      '┃ ⌁ !recrutamento · !recrutamento locais',
      '┃   ↳ 👑🦾 Só líder e braço direito · 15 expedições/dia',
      '┃     8 locais com perigo ◆◆◆◇◇ e lista clicável;',
      '┃     guerreiro de elite perto do seu nível, build',
      '┃     inteira lutando junto — derrotou, convida e',
      '┃     *ele decide* se aceita (*sem limite* de guerreiros/time)',
      '┃ ⌁ !recrutamento levar · !recrutamento sozinho',
      '┃   ↳ Na batalha *você escolhe*: 👥 até 5 ajudantes',
      '┃     (membro aceita no botão e ajuda atacando;',
      '┃     guerreiro recrutado é *TANQUE* 🛡️ intercepta 50%,',
      '┃     e o alvo tanka de volta) — ou ⚔️ *sem ajudantes*,',
      '┃     batalha solo, ninguém entra no meio!',
      '┃ ⌁ !monstrostime · !fichaguerreiro <nome>',
      '┃   ↳ 📜 Ficha completa de cada guerreiro: raça, classe,',
      '┃     elemento, arma, armadura, habilidade, poder',
      '┃     supremo e fraqueza — nada repetido!',
    ]),
    ...secaoMenu('🛒 𝐋𝐎𝐉𝐀 𝐄 𝐌𝐄𝐑𝐂𝐀𝐃𝐎', [
      '┃ ⌁ !lojaanomalia',
      '┃   ↳ Anomalia + equipamentos — tudo em moedas',
      '┃',
      '┃ ⌁ !compraranomalia <nº>',
      '┃   ↳ Compra o item da loja',
      '┃',
      '┃ ⌁ !mercado',
      '┃   ↳ Ofertas de outros jogadores',
      '┃',
      '┃ ⌁ !vendermercado <nº> <preço>',
      '┃   ↳ Vende seu item no mercado',
      '┃',
      '┃ ⌁ !comprarmercado <nº>',
      '┃   ↳ Compra uma oferta do mercado',
      '┃ ⌁ !cancelarmercado <nº>',
      '┃   ↳ Tira seu anúncio do mercado e devolve o item',
      '┃',
      '┃ ⌁ !loja',
      '┃   ↳ A mesma loja da anomalia',
      '┃',
      '┃ ⌁ !comprar <nº ou id>',
      '┃   ↳ Comprar item da loja',
      '┃',
      '┃ ⌁ !meuspets / !ativarpet <nº> / !desativarpet <nº>',
      '┃   ↳ Seus pets: até 3 em uso, até 10 no total (20 com a Casinha Ampliada da Matilha)',
      '┃ ⌁ !evoluirpet <nome>',
      '┃   ↳ Evolução do pet: 4 formas (nv 1/3/6/10), bônus até +45% no efeito/ataque/habilidade',
    ]),
    ...secaoMenu('📊 𝐏𝐑𝐎𝐆𝐑𝐄𝐒𝐒𝐎', [
      '┃ ⌁ !rankanomalia',
      '┃   ↳ Quem sobreviveu mais às anomalias',
      '┃',
      '┃ ⌁ !insignias',
      '┃   ↳ Suas insígnias e seus itens',
      '┃',
      '┃ ⌁ !progressoanomalia / !diarioanomalia',
      '┃   ↳ Quantos % já viu de cada categoria',
      '┃',
      '┃ ⌁ !missaosemanal',
      '┃   ↳ Missão da semana + resgate',
      '┃',
      '┃ ⌁ !maldicao',
      '┃   ↳ Sua maldição / bênção longa',
      '┃',
      '┃ ⌁ !shinys',
      '┃   ↳ Seus pets Shiny ✨',
      '┃',
      '┃ ⌁ !anomaliadodia',
      '┃   ↳ Evento especial de hoje · +1.000 moedas de bônus',
      '┃',
      '┃ ⌁ !ranks',
      '┃   ↳ Todos os rankings da Sants',
      '┃',
      '┃ ⌁ !ranklevel',
      '┃   ↳ Maior level / XP da anomalia',
      '┃',
      '┃ ⌁ !evento / !premiacao',
      '┃   ↳ Fim de semana e Top 3 a cada 7 dias',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}

// ---------------------------------------------------------------------------
// Menu principal — índice dos submenus + sistema.
// ---------------------------------------------------------------------------
export function textoMenu(dono, prefixo = '!') {
  return comPrefixo([
    ...cabecalhoMenu('𝐒𝐀𝐍𝐓𝐒 𝐁𝐎𝐓', dono),
    ...secaoMenu('𝐏𝐑𝐈𝐍𝐂𝐈𝐏𝐀𝐋', [
      '┃ ⌁ !menuadm',
      '┃   ↳ Comandos de admin do grupo',
      '┃',
      '┃ ⌁ !brincadeiras',
      '┃   ↳ Jogos, rankings e medidores',
      '┃',
      '┃ ⌁ !menudono',
      '┃   ↳ Comandos do dono do bot',
      '┃',
      '┃ ⌁ !menualuguel',
      '┃   ↳ Aluguel da Sants por dias',
      '┃',
      '┃ ⌁ !menufigurinhas',
      '┃   ↳ Tudo de figurinha',
      '┃',
      '┃ ⌁ !menudownload',
      '┃   ↳ Baixar TikTok, Instagram e YouTube',
      '┃',
      '┃ ⌁ !menuanomalia',
      '┃   ↳ Anomalia: jogar, classes, loja, chefe e ranking',
      '┃',
      '┃ ⌁ !menujogos',
      '┃   ↳ Todos os jogos: Among Us, Lobisomem, Uno e mais',
      '┃',
      '┃ ⌁ !menugold',
      '┃   ↳ Gold, loja dourada, câmbio e ranks',
      '┃',
      '┃ ⌁ !menuutilidades',
      '┃   ↳ TTS, traduzir, clima, QR, logos e edição',
    ]),
    ...secaoMenu('𝐒𝐈𝐒𝐓𝐄𝐌𝐀', [
      '┃ ⌁ !ping',
      '┃   ↳ Responde pong + tempo online',
      '┃',
      '┃ ⌁ !brat <texto>',
      '┃   ↳ Figurinha estilo brat',
      '┃',
      '┃ ⌁ !getfoto @pessoa',
      '┃   ↳ Foto de perfil da pessoa',
      '┃',
      '┃ ⌁ !ia <pergunta>',
      '┃   ↳ Conversa com a Sants (ou chama o nome dela)',
      '┃',
      '┃ ⌁ !aluguel',
      '┃   ↳ Status do aluguel deste grupo',
      '┃',
      '┃ ⌁ !figurinha',
      '┃   ↳ Responda uma imagem ou vídeo (até 10s)',
      '┃',
      '┃ ⌁ !figsom',
      '┃   ↳ Responda um vídeo (até 10s) para virar fig com som',
      '┃',
      '┃ ⌁ !play <música>',
      '┃   ↳ Baixa o áudio do YouTube',
      '┃',
      '┃ ⌁ !menu',
      '┃   ↳ Mostra este menu',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}

// ---------------------------------------------------------------------------
// Menu de admin.
// ---------------------------------------------------------------------------
export function textoMenuAdm(dono, prefixo = '!') {
  return comPrefixo([
    ...cabecalhoMenu('𝐌𝐄𝐍𝐔 𝐀𝐃𝐌𝐈𝐍', dono),
    ...secaoMenu('𝐂𝐎𝐍𝐅𝐈𝐆𝐔𝐑𝐀ÇÕ𝐄𝐒 𝐆𝐄𝐑𝐀𝐈𝐒', [
      '┃   ↳ Anti view-once: revela foto/vídeo de visualização única',
      '┃',
      '┃ ⌁ !welcome on/off',
      '┃   ↳ Boas-vindas quando alguém entra no grupo',
      '┃',
      '┃ ⌁ !despedida on/off',
      '┃   ↳ Despedida quando alguém sai do grupo',
      '┃',
      '┃ ⌁ !cooldown <segundos>',
      '┃   ↳ Intervalo entre comandos por pessoa (0 = sem limite)',
      '┃',
      '┃ ⌁ !ia on/off',
      '┃   ↳ Liga/desliga a conversa com IA neste grupo',
      '┃',
      '┃ ⌁ !status / !d',
      '┃   ↳ Mostra as proteções ativas neste grupo',
    ]),
    ...secaoMenu('𝐏𝐑𝐎𝐓𝐄ÇÃ𝐎 𝐄 𝐒𝐄𝐆𝐔𝐑𝐀𝐍Ç𝐀', [
      '┃ ⌁ !antilink on/off',
      '┃   ↳ Bane quem mandar link no grupo',
      '┃',
      '┃ ⌁ !antipay on/off',
      '┃   ↳ Bane quem mandar mensagem de pagamento (Pix)',
      '┃',
      '┃ ⌁ !antifantasma on/off',
      '┃   ↳ Bane quem mandar mensagem invisível',
      '┃',
      '┃ ⌁ !xingamentos on/off',
      '┃   ↳ Palavrão dá advertência; 3 = ban',
      '┃',
      '┃ ⌁ !antidelete on/off',
      '┃   ↳ Mostra mensagem apagada no grupo',
      '┃',
      '┃ ⌁ !antiedit on/off',
      '┃   ↳ Mostra o texto antes e depois de uma edição',
      '┃',
      '┃ ⌁ !antispam on/off',
      '┃   ↳ Flood dá advertência; 3 = ban',
      '┃',
      '┃ ⌁ !antiraid on/off',
      '┃   ↳ 5 entradas em 10s fecham o grupo para mensagens; sem ban automático',
      '┃',
      '┃ ⌁ !antimencao on/off',
      '┃   ↳ Status mention ou 10 marcações em massa: 3 advertências = ban',
      '┃',
      '┃ ⌁ !antitrava on/off',
      '┃   ↳ Bane trava de texto, figurinha, documento, mídia gigante, contato e menção em massa',
      '┃',
      '┃ ⌁ !antiroubo on/off',
      '┃   ↳ Só dono/subdona mexe nos admins; quem tentar é rebaixado',
      '┃',
      '┃ ⌁ !antivideo on/off',
      '┃   ↳ Bane quem mandar vídeo',
      '┃ ⌁ !antiimg on/off',
      '┃   ↳ Bane quem mandar imagem',
      '┃ ⌁ !antiaudio on/off',
      '┃   ↳ Bane quem mandar áudio',
      '┃ ⌁ !antidoc on/off',
      '┃   ↳ Bane quem mandar documento',
      '┃ ⌁ !antictt on/off',
      '┃   ↳ Bane quem mandar contato',
      '┃ ⌁ !antisticker on/off',
      '┃   ↳ Bane quem mandar figurinha',
      '┃ ⌁ !antilink2 on/off',
      '┃   ↳ Bane quem mandar link sem http (site.com)',
      '┃ ⌁ !antilinkgp on/off',
      '┃   ↳ Bane quem mandar link de grupo',
      '┃   ↳ Palavrão dá advertência; 3 = ban',
      '┃ ⌁ !antifake on/off',
      '┃   ↳ Expulsa número estrangeiro que entrar',
      '┃ ⌁ !anticatalogo on/off',
      '┃   ↳ Bane quem mandar catálogo',
      '┃ ⌁ !antiloc on/off',
      '┃   ↳ Bane quem mandar localização',
      '┃ ⌁ !limitecaracteres <número>',
      '┃   ↳ Bane quem passar do limite de caracteres',
      '┃ ⌁ !antistatus on/off',
      '┃   ↳ Bane quem marcar o status do grupo',
      '┃',
      '┃ ⌁ !blacklist @user',
      '┃   ↳ Adiciona membro à blacklist (mensagens apagadas)',
      '┃ ⌁ !unblacklist [@user/número]',
      '┃   ↳ Remove da blacklist (sem alvo lista numerada)',
    ]),
    ...secaoMenu('𝐆𝐄𝐑𝐄𝐍𝐂𝐈𝐀𝐌𝐄𝐍𝐓𝐎', [
      '┃ ⌁ !ban @user',
      '┃   ↳ Banir membro do grupo (+ fig de banido)',
      '┃ ⌁ !kick / !banir / !remover @user',
      '┃   ↳ Mesma coisa que o !ban',
      '┃',
      '┃ ⌁ Responda com a fig BANIDO!',
      '┃   ↳ Bane quem você marcou com a figurinha',
      '┃',
      '┃ ⌁ !promover @user',
      '┃   ↳ Conceder administração (também !seradm)',
      '┃ ⌁ !rebaixar @user',
      '┃   ↳ Remover administração (também !sermembro)',
      '┃',
      '┃ ⌁ !mute @user',
      '┃   ↳ Silencia o membro (mensagens apagadas)',
      '┃ ⌁ !unmute @user',
      '┃   ↳ Remove o silenciamento',
      '┃',
      '┃ ⌁ !adv @user',
      '┃   ↳ Advertir (3 advertências = ban)',
      '┃ ⌁ !deladv @user',
      '┃   ↳ Tirar uma advertência',
      '┃ ⌁ !advs @user',
      '┃   ↳ Ver as advertências da pessoa',
      '┃',
      '┃ ⌁ !marcar @user',
      '┃   ↳ Marcar um membro específico',
      '┃ ⌁ !todos / !tagall / !totag',
      '┃   ↳ Mencionar todos os membros',
      '┃',
      '┃ ⌁ !grupo f/a',
      '┃   ↳ Fechar/Abrir grupo',
      '┃ ⌁ !fechargp / !abrirgp',
      '┃   ↳ Mesma coisa que o !grupo',
      '┃ ⌁ !tempo-pg fechar HH:MM',
      '┃   ↳ Programa fechar o grupo no horário',
      '┃ ⌁ !tempo-pg abrir HH:MM',
      '┃   ↳ Programa abrir o grupo no horário',
      '┃ ⌁ !tempo-pg off',
      '┃   ↳ Cancela a programação',
      '┃',
      '┃ ⌁ !linkgp',
      '┃   ↳ Gerar link do grupo',
      '┃ ⌁ !linkgrupo <nome>',
      '┃   ↳ Link de grupo pelo nome no PV (dono/subdona)',
      '┃',
      '┃ ⌁ !inativos [n]',
      '┃   ↳ Lista quem tem menos de n mensagens (padrão: 5)',
      '┃ ⌁ !inativos',
      '┃   ↳ Lista quem nunca falou no grupo',
      '┃',
      '┃ ⌁ !regras',
      '┃   ↳ Exibir regras do grupo',
      '┃',
      '┃ ⌁ !addsticker',
      '┃   ↳ Salvar a figurinha respondida',
      '┃',
      '┃ ⌁ !autofigu on/off',
      '┃   ↳ Converte imagem enviada em figurinha sozinho',
    ]),
    ...secaoMenu('𝐀𝐔𝐓𝐎𝐌𝐀ÇÃ𝐎', [
      '┃ ⌁ !autoresposta add gatilho | resposta',
      '┃   ↳ Resposta automática do grupo (admins)',
      '┃ ⌁ !autoresposta lista',
      '┃   ↳ Lista as respostas automáticas',
      '┃ ⌁ !autoresposta del gatilho',
      '┃   ↳ Remove uma resposta automática',
      '┃',
      '┃ ⌁ !setwelcome <texto>',
      '┃   ↳ Boas-vindas personalizada (use @user)',
      '┃ ⌁ !setdespedida <texto>',
      '┃   ↳ Despedida personalizada (use @user)',
      '┃',
      '┃ ⌁ !enquete pergunta | opção 1 | opção 2',
      '┃   ↳ Cria enquete no grupo',
      '┃ ⌁ !lembrete <minutos> <texto>',
      '┃   ↳ Lembrete nesta conversa',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}

// ---------------------------------------------------------------------------
// Menu do dono.
// ---------------------------------------------------------------------------
export function textoMenuDono(dono, prefixo = '!') {
  return comPrefixo([
    ...cabecalhoMenu('𝐌𝐄𝐍𝐔 𝐃𝐎 𝐃𝐎𝐍𝐎', dono),
    ...secaoMenu('𝐃𝐎𝐍𝐎 𝐄 𝐒𝐔𝐁𝐃𝐎𝐍𝐀𝐒', [
      '┃ ⌁ !dono',
      '┃   ↳ Mostra o dono e as subdonas',
      '┃',
      '┃ ⌁ !setdono @pessoa',
      '┃   ↳ Muda o dono (só o dono)',
      '┃',
      '┃ ⌁ !adddono / !deldono @pessoa',
      '┃   ↳ Registra/remove outro número seu como dono (só o dono)',
      '┃',
      '┃ ⌁ !addsubdono / !delsubdono @pessoa',
      '┃   ↳ Gerencia subdonas (só o dono)',
      '┃',
      '┃ ⌁ !subdonos',
      '┃   ↳ Lista as subdonas',
      '┃',
      '┃ ⌁ !setharu <número>',
      '┃   ↳ Registra o número do Haru, meu irmão (dono/subdona)',
      '┃',
      '┃ ⌁ !irmaoonline',
      '┃   ↳ Checo se o Haru tá online (só quando dono/subdona pede; sem aviso automático)',
      '┃',
      '┃ ⌁ !conversarirmao on/off',
      '┃   ↳ Libera eu conversar/jogar/trabalhar com meu irmão (padrão desligado)',
    ]),
    ...secaoMenu('𝐂𝐎𝐍𝐅𝐈𝐆𝐔𝐑𝐀ÇÕ𝐄𝐒', [
      '┃ ⌁ !setprefix <símbolo>',
      '┃   ↳ Muda o prefixo (dono e subdonas)',
      '┃',
      '┃ ⌁ !setfigban',
      '┃   ↳ Troca a figurinha de banir (dono e subdonas)',
      '┃',
      '┃ ⌁ !setgif <ação>',
      '┃   ↳ Responda um GIF/vídeo para trocar o GIF da ação',
      '┃ ⌁ !delgif <ação> / !listagifs',
      '┃   ↳ Remove ou lista GIFs personalizados',
      '┃ ⌁ !criarcomando nome | o que ele faz',
      '┃   ↳ Cria um comando novo com IA (dono e subdonas)',
      '┃ ⌁ !delcomando nome / !listacomandos',
      '┃   ↳ Apaga ou lista comandos criados com IA',
      '┃ ⌁ !bloquear @pessoa / !desbloquear @pessoa',
      '┃   ↳ Bloqueia a pessoa de usar a Sants em tudo',
      '┃ ⌁ !listabloqueados',
      '┃   ↳ Lista quem está bloqueado',
      '┃',
      '┃ ⌁ !delfigban',
      '┃   ↳ Remove a fig personalizada e volta a original',
    ]),
    ...secaoMenu('𝐀𝐋𝐔𝐆𝐔𝐄𝐋', [
      '┃ ⌁ !menualuguel',
      '┃   ↳ Menu completo do aluguel por dias',
    ]),
    ...secaoMenu('𝐆𝐑𝐔𝐏𝐎𝐒', [
      '┃ ⌁ !botoff / !boton',
      '┃   ↳ Ela para de responder tudo até ligar',
      '┃',
      '┃ ⌁ !reagir on/off',
      '┃   ↳ Reações ocasionais nas mensagens',
      '┃ ⌁ !visualizar on/off',
      '┃   ↳ Marca mensagens e status como vistos',
      '┃ ⌁ !reagirstatus on/off',
      '┃   ↳ Reage aos status novos com emoji da Sants (padrão desligado)',
      '┃',
      '┃ ⌁ !modopv on/off',
      '┃   ↳ No PV, só responde dono e subdona',
      '┃',
      '┃ ⌁ !solicitacoes / !aceitar / !recusar',
      '┃   ↳ Pedidos para entrar no grupo',
      '┃',
      '┃ ⌁ !nuke confirmar',
      '┃   ↳ Expulsa os membros comuns (só o dono)',
      '┃',
      '┃ ⌁ !sairgp / !entrargp <link>',
      '┃   ↳ A bot sai ou entra num grupo (só o dono)',
      '┃',
      '┃ ⌁ !limpar',
      '┃   ↳ Texto invisível enorme para limpar o chat',
      '┃',
      '┃ ⌁ !soadm on/off',
      '┃   ↳ No grupo, só admins usam o bot',
      '┃',
      '┃ ⌁ !mododono on/off',
      '┃   ↳ No grupo, só o dono usa os comandos',
      '┃',
      '┃ ⌁ !bangp',
      '┃   ↳ Bane as pessoas do grupo de usar o bot (só o dono usa)',
      '┃ ⌁ !unbangp',
      '┃   ↳ Desbane as pessoas do grupo (de dentro dele mesmo)',
      '┃ ⌁ !listabangp',
      '┃   ↳ Lista os grupos banidos',
    ]),
    ...secaoMenu('𝐒𝐈𝐒𝐓𝐄𝐌𝐀', [
      '┃ ⌁ !bc <mensagem>',
      '┃   ↳ Transmite para todos os grupos (dono e subdonas)',
      '┃',
      '┃ ⌁ !backup',
      '┃   ↳ Backup das configurações do bot (só o dono)',
      '┃',
      '┃ ⌁ !reiniciar / !restart',
      '┃   ↳ Reinicialização do bot (dono e subdonas)',
      '┃',
      '┃ ⌁ !grupos',
      '┃   ↳ Lista os grupos dela (dono e subdonas)',
      '┃',
      '┃ ⌁ !statusgps',
      '┃   ↳ Status dos grupos (dono e subdonas)',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}

// ---------------------------------------------------------------------------
// Menu de aluguel — a Sants alugada por dias para outros grupos.
// ---------------------------------------------------------------------------
export function textoMenuAluguel(dono, prefixo = '!', listaAlugueis = null) {
  return comPrefixo([
    ...cabecalhoMenu('𝐌𝐄𝐍𝐔 𝐀𝐋𝐔𝐆𝐔𝐄𝐋', dono),
    ...(listaAlugueis
      ? secaoMenu('𝐆𝐑𝐔𝐏𝐎𝐒 𝐀𝐋𝐔𝐆𝐀𝐃𝐎𝐒', listaAlugueis.split('\n').map((linha) => `┃ ${linha}`))
      : []),
    ...secaoMenu('𝐂𝐎𝐌𝐎 𝐅𝐔𝐍𝐂𝐈𝐎𝐍𝐀', [
      '┃ 👻 A Sants funciona no grupo',
      '┃ enquanto o aluguel estiver ativo.',
      '┃',
      '┃ ⏳ Ela avisa 3 dias antes de vencer',
      '┃ e também quando vence.',
      '┃',
      '┃ 👑 Para ativar ou renovar,',
      '┃ fale com o dono: !dono',
    ]),
    ...secaoMenu('𝐂𝐎𝐌𝐀𝐍𝐃𝐎𝐒', [
      '┃ ⌁ !aluguel',
      '┃   ↳ Status, tempo restante e vencimento',
      '┃',
      '┃ ⌁ !alugar <dias>',
      '┃   ↳ Ativa o aluguel deste grupo (só o dono)',
      '┃',
      '┃ ⌁ !renovar <dias>',
      '┃   ↳ Soma dias ao tempo restante (só o dono)',
      '┃',
      '┃ ⌁ !cancelaraluguel',
      '┃   ↳ Cancela o aluguel do grupo (só o dono)',
      '┃',
      '┃ ⌁ !grupolivre',
      '┃   ↳ Grupo vitalício, sem vencimento (só o dono)',
      '┃',
      '┃ ⌁ !listaaluguel',
      '┃   ↳ Lista todos os aluguéis (só o dono)',
      '┃',
      '┃ ⌁ !aluguelmodo on/off',
      '┃   ↳ Liga/desliga a exigência de aluguel (só o dono)',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}

// ---------------------------------------------------------------------------
// Menu de downloads — TikTok, Instagram e YouTube via yt-dlp.
// ---------------------------------------------------------------------------

export function textoMenuFigurinhas(dono, prefixo = '!') {
  return comPrefixo([
    ...cabecalhoMenu('𝐌𝐄𝐍𝐔 𝐅𝐈𝐆𝐔𝐑𝐈𝐍𝐇𝐀𝐒', dono),
    ...secaoMenu('𝐂𝐑𝐈𝐀𝐑', [
      '┃ ⌁ !figurinha',
      '┃   ↳ Responda imagem ou vídeo (até 10s)',
      '┃ ⌁ !sticker',
      '┃   ↳ Mesmo comando',
      '┃ ⌁ s',
      '┃   ↳ Sem prefixo, respondendo a mídia',
      '┃ ⌁ !figsom',
      '┃   ↳ Responda vídeo com som (até 10s)',
      '┃ ⌁ !qc',
      '┃   ↳ Responda a mensagem da pessoa',
      '┃ ⌁ !fakechat @pessoa texto',
      '┃   ↳ Balãozinho como se ela falou',
      '┃ ⌁ !togif',
      '┃   ↳ Responda uma figurinha e vira GIF',
    ]),
    ...secaoMenu('𝐄𝐍𝐕𝐈𝐀𝐑 𝐅𝐈𝐆', [
      '┃ ⌁ !figbuscar <nome>',
      '┃   ↳ Figurinha quadrada de cantor/famoso',
      '┃ ⌁ !figcoreana <quantidade>',
      '┃   ↳ Ex: !figcoreana 5 envia 5 figs coreanas',
      '┃ ⌁ !figanime <quantidade>',
      '┃   ↳ Ex: !figanime 5 envia 5 figs de anime',
      '┃ ⌁ !figtriste !figraiva !figfeliz',
      '┃ ⌁ !figamor !figabraco !figrisada',
      '┃ ⌁ !figsono !figvergonha !figdanca',
      '┃ ⌁ !figfome !figmedo !figfofo',
      '┃ ⌁ !figgato !figwaifu !figbeijo',
      '┃ ⌁ !figtapa !figpiscada !figaceno',
      '┃ ⌁ !figpensando !figentediado !figcoracao',
      '┃   ↳ Todos aceitam quantidade, máx. 10',
    ]),
    ...secaoMenu('𝐄𝐃𝐈𝐓𝐀𝐑 𝐄 𝐒𝐀𝐋𝐕𝐀𝐑', [
      '┃ ⌁ take <nome> | <autor>',
      '┃   ↳ Renomeia a figurinha respondida',
      '┃ ⌁ !addsticker',
      '┃   ↳ Salva a figurinha respondida',
      '┃ ⌁ !figs',
      '┃   ↳ Lista as figurinhas salvas',
      '┃ ⌁ !fig <número>',
      '┃   ↳ Reenvia a figurinha salva',
    ]),
    ...secaoMenu('𝐀𝐔𝐓𝐎𝐌Á𝐓𝐈𝐂𝐀', [
      '┃ ⌁ !figauto on/off',
      '┃   ↳ Figurinha que combina com a conversa',
      '┃   ↳ No grupo só conversando com a Sants',
    ]),
    ...secaoMenu('𝐏𝐑𝐎𝐓𝐄ÇÃ𝐎', [
      '┃ ⌁ !antisticker on/off',
      '┃   ↳ Expulsa quem mandar figurinha',
      '┃ ⌁ !antifigurinha on/off',
      '┃   ↳ Mesmo comando',
    ]),
    ...secaoMenu('𝐃𝐎𝐍𝐎 𝐄 𝐒𝐔𝐁𝐃𝐎𝐍𝐀', [
      '┃ ⌁ !setfigban',
      '┃   ↳ Registra a fig de banir respondida',
      '┃ ⌁ !delfigban',
      '┃   ↳ Remove a fig de banir personalizada',
      '┃ ⌁ !setgif <ação>',
      '┃   ↳ GIF personalizado de uma ação',
      '┃ ⌁ !delgif <ação>',
      '┃   ↳ Remove o GIF personalizado',
      '┃ ⌁ !listagifs',
      '┃   ↳ Lista os GIFs personalizados',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}

export function textoMenuDownload(dono, prefixo = '!') {
  return comPrefixo([
    ...cabecalhoMenu('𝐌𝐄𝐍𝐔 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃', dono),
    ...secaoMenu('𝐕Í𝐃𝐄𝐎', [
      '┃ ⌁ !tiktok <link>',
      '┃   ↳ Baixa vídeo do TikTok',
      '┃',
      '┃ ⌁ !insta <link>',
      '┃   ↳ Baixa reel/vídeo do Instagram',
      '┃',
      '┃ ⌁ !yt <link>',
      '┃   ↳ Baixa vídeo do YouTube (até 720p)',
      '┃',
      '┃ ⌁ !twitter <link>',
      '┃   ↳ Baixa vídeo do Twitter/X',
      '┃ ⌁ !facebook <link>',
      '┃   ↳ Baixa vídeo do Facebook',
      '┃ ⌁ !pinterest <link>',
      '┃   ↳ Baixa vídeo do Pinterest',
      '┃ ⌁ !reddit <link>',
      '┃   ↳ Baixa vídeo do Reddit',
      '┃ ⌁ !twitch <link>',
      '┃   ↳ Baixa clipe da Twitch',
      '┃ ⌁ !download <link>',
      '┃   ↳ Baixa de qualquer plataforma',
    ]),
    ...secaoMenu('𝐀́𝐔𝐃𝐈𝐎', [
      '┃ ⌁ !play <música ou link>',
      '┃   ↳ Baixa o áudio do YouTube',
      '┃ ⌁ play <música>',
      '┃   ↳ Mesmo comando, sem prefixo',
    ]),
    ...secaoMenu('𝐑𝐄𝐆𝐑𝐀𝐒', [
      '┃ ⏱️ Vídeo de até 10 minutos',
      '┃ 📦 Até 45 MB para caber no WhatsApp',
      '┃ 🔓 Só link público',
      '┃ 📸 Instagram privado pode pedir login',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}

// ---------------------------------------------------------------------------
// Menu RPG / economia.
// ---------------------------------------------------------------------------

export function textoMenuCassino(dono, prefixo = '!') {
  return comPrefixo([
    ...cabecalhoMenu('🎰 𝐂𝐀𝐒𝐒𝐈𝐍𝐎 𝐃𝐀 𝐒𝐀𝐍𝐓𝐒', dono),
    ...secaoMenu('🌟 𝐆𝐎𝐋𝐃 𝐕𝐈𝐑𝐓𝐔𝐀𝐋', [
      '┃ Todos os jogos abaixo apostam somente o Gold da sua carteira.',
      '┃ Moedas não são debitadas nem convertidas automaticamente.',
      '┃ ⌁ !gold — confira seu Gold · !saldo — confira toda a carteira',
      '┃ Teto por aposta: 1.000.000.000.000 Gold.',
      '┃ ⚠️ Gold e prêmios são virtuais; não têm valor em dinheiro real.',
    ]),
    ...secaoMenu('✈️ 𝐀𝐕𝐈𝐀𝐓𝐎𝐑 — 𝐒𝐀𝐐𝐔𝐄 𝐀𝐔𝐓𝐎𝐌Á𝐓𝐈𝐂𝐎', [
      '┃ ⌁ !aviator <Gold> <alvo> — escolhe quando sacar (1,01x–100x)',
      '┃ Ex.: !aviator 1000 2,5 — recebe 2.500 Gold se atingir 2,5x',
      '┃ O saque é automático na meta; se o avião cair antes, perde a aposta.',
      '┃ ⌁ !aviator status — acompanha o voo · !aviator sacar — saque antecipado opcional',
      '┃ Retorno teórico aproximado: 99% — mais favorável, mas ainda arriscado.',
    ]),
    ...secaoMenu('🐯 𝐓𝐈𝐆𝐑𝐈𝐍𝐇𝐎 𝐄 𝐒𝐋𝐎𝐓𝐒', [
      '┃ ⌁ !tigrinho <Gold> — gira os três símbolos',
      '┃ 🐯🐯🐯 40x · 💎💎💎 20x · 7️⃣7️⃣7️⃣ 10x',
      '┃ 🍀🍀🍀 7x · 🍒🍒🍒 4x · 🪙🪙🪙 2x',
      '┃ Duplas também pagam: 🐯 4x · 💎 3x · 7️⃣ 2,5x · 🍀 2x · 🍒 1,5x · 🪙 1x.',
      '┃ Prêmio bruto inclui a aposta · RTP teórico: 95,04%.',
      '┃ ⌁ !slots <Gold> — caça-níquel clássico da Sants',
    ]),
    ...secaoMenu('💣 𝐌𝐈𝐍𝐄𝐒 — 𝐑𝐎𝐃𝐀𝐃𝐀 𝐈𝐍𝐓𝐄𝐑𝐀𝐓𝐈𝐕𝐀', [
      '┃ ⌁ !minas <Gold> [3|5|8|12] — começa; padrão: 3 bombas',
      '┃ ⌁ !minas <1-25> — abre uma casa da grade 5×5',
      '┃ ⌁ !minas sacar — retira o prêmio bruto após uma casa segura',
      '┃ Cada casa segura aumenta o multiplicador; bomba encerra e perde a aposta.',
      '┃ Até 8 casas seguras por rodada; a aposta fica reservada até sacar ou perder.',
    ]),
    ...secaoMenu('🎯 𝐏𝐋𝐈𝐍𝐊𝐎 𝐄 𝐊𝐄𝐍𝐎', [
      '┃ ⌁ !plinko <Gold> — solta a ficha por 8 fileiras',
      '┃ Caçapas: 6x · 2x · 1,3x · 0,8x · 0,56x · 0,8x · 1,3x · 2x · 6x.',
      '┃ RTP teórico do Plinko: 95,94% · prêmio bruto pode ser menor que a aposta.',
      '┃ ⌁ !keno <Gold> <5 números de 1 a 40>',
      '┃ Ex.: !keno 1000 3,7,12,19,25 — são sorteados 10 números.',
      '┃ 3 acertos: 5x · 4 acertos: 40x · 5 acertos: 500x · RTP teórico: 97,11%.',
    ]),
    ...secaoMenu('🎱 𝐁𝐈𝐍𝐆𝐎 𝐃𝐄 𝐆𝐑𝐔𝐏𝐎', [
      '┃ ⌁ !bingo abrir <Gold> — abre a sala e entra na rodada',
      '┃ ⌁ !bingo entrar — compra a cartela · !bingo cartela — vê seus números',
      '┃ Quem abriu inicia com !bingo iniciar; precisa de pelo menos 2 pessoas.',
      '┃ O bot sorteia uma bola a cada 7s e reconhece linhas, colunas e diagonais completas.',
      '┃ O pote é dividido entre vencedores simultâneos; cancelar a sala aberta devolve as apostas.',
    ]),
    ...secaoMenu('🔨 𝐋𝐄𝐈𝐋Ã𝐎 𝐄𝐌 𝐆𝐎𝐋𝐃', [
      '┃ ⌁ !leilao itens — vê o catálogo de exclusivos e IDs',
      '┃ ⌁ !leilao exclusivo [id] — abre exclusivo; sem ID, sorteia um',
      '┃ O maior lance leva e recebe o item automaticamente; o Gold vencedor é consumido.',
      '┃ Quem já tem o item não pode dar lance nele.',
      '┃ ⌁ !leilao abrir <Gold inicial> <item> — anuncia um item no grupo',
      '┃ ⌁ !leilao lance <Gold> — quem der o maior lance leva',
      '┃ ⌁ !leilao status / !leilao cancelar — ver ou cancelar o anúncio',
      '┃ O maior lance fica reservado; se alguém cobrir, o lance anterior volta.',
      '┃ 60s por leilão; lance nos 20s finais prorroga 20s. Entrega combinada com quem anunciou.',
      '┃ O leilão semanal da Sants continua separado e usando moedas.',
    ]),
    ...secaoMenu('🎰 𝐑𝐎𝐋𝐄𝐓𝐀 𝐄 𝐀𝐏𝐎𝐒𝐓𝐀 𝐑Á𝐏𝐈𝐃𝐀', [
      '┃ ⌁ !cassino <Gold> [vermelho|preto|verde] — vermelho/preto 2x · verde 14x',
      '┃ ⌁ !roleta <Gold> [vermelho|preto|verde] — atalho para a roleta',
      '┃ ⌁ !apostargold <Gold> — aposta rápida: dobra ou triplica',
      '┃ Sem cor, a roleta aposta no vermelho · retorno teórico: 93,33%.',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}

export function textoMenuGold(dono, prefixo = '!') {
  return comPrefixo([
    ...cabecalhoMenu('𝐌𝐄𝐍𝐔 𝐆𝐎𝐋𝐃', dono),
    ...secaoMenu('🌟 𝐂𝐎𝐅𝐑𝐄 𝐃𝐎𝐔𝐑𝐀𝐃𝐎', [
      '┃ ⌁ !saldo',
      '┃   ↳ 💰 Moedas e Gold num cartão só, com totais e patrimônio',
      '┃ ⌁ !gold / !saldogold',
      '┃   ↳ Seu Gold, moedas e sequência diária',
      '┃ ⌁ !dailygold',
      '┃   ↳ Gold grátis todo dia, com bônus de sequência',
      '┃ ⌁ !rankgold',
      '┃   ↳ Top 10 mais ricos em Gold',
      '┃ ⌁ !ranks',
      '┃   ↳ Todos os rankings da Sants',
      '┃ ⌁ !evento / !premiacao',
      '┃   ↳ Bônus de fim de semana e Top 3 semanal',
    ]),
    ...secaoMenu('💱 𝐂Â𝐌𝐁𝐈𝐎 𝐃𝐀 𝐒𝐀𝐍𝐓𝐒', [
      '┃ ⌁ !trocargold <quantidade>',
      '┃   ↳ Comprar Gold: 1 Gold = 10 moedas',
      '┃ ⌁ !vendergold <quantidade>',
      '┃   ↳ Vender Gold: 1 Gold = 8 moedas',
      '┃ ⌁ !transferirgold @pessoa <quantidade>',
      '┃   ↳ Enviar Gold para outra pessoa',
    ]),
    ...secaoMenu('✨ 𝐋𝐎𝐉𝐀 𝐃𝐎𝐔𝐑𝐀𝐃𝐀', [
      '┃ ⌁ !lojagold',
      '┃   ↳ Equipamentos e itens exclusivos Gold',
      '┃ ⌁ !comprargold <item>',
      '┃   ↳ Comprar com Gold e equipar na hora',
      '┃ ⌁ !usar caixagold',
      '┃   ↳ Abrir caixa misteriosa Gold',
      '┃ ⌁ !usar pecaodourada',
      '┃   ↳ Restaurar todo HP e mana',
    ]),
    ...secaoMenu('👹 𝐂𝐎𝐌𝐎 𝐆𝐀𝐍𝐇𝐀𝐑 𝐆𝐎𝐋𝐃', [
      '┃ ⌁ !ganhargold',
      '┃   ↳ Todas as formas de ganhar Gold',
      '┃ 🎁 !dailygold todo dia',
      '┃ 🎣 !pescar (sem espera, 15/dia) / ⛏️ !minerar',
      '┃ 🌀 Jogue !anomalia — lendária dá 500 a 2.000 Gold',
      '┃ 👁️ Vença o !chefe todo dia',
      '┃ 🦹 !roubargold @pessoa',
      '┃ 🛡️ !escudogold protege de roubo e da bomba por 24h',
      '┃ ☢️ !comprarbomba / !usarbomba',
      '┃ 🧱 !bunker protege da bomba por 7 dias (o escudo também bloqueia, por 24h)',
      '┃ ⛏️ !comprargold picareta / 🎣 varapesca',
      '┃ ⚔️ !comprargold fichavinganca / 🍺 cachaca',
      '┃ 🏦 !comprargold passeassalto (máx. 2)',
      '┃ 🎰 !menucassino — Aviator automático, Bingo, Tigrinho, Mines, Plinko, Keno e mais em Gold',
      '┃ 🌟 !apostargold — aposta separada, somente em Gold',
      '┃ 💱 Troque moedas no câmbio da Sants',
    ]),
    ...secaoMenu('🪙 𝐄𝐂𝐎𝐍𝐎𝐌𝐈𝐀 𝐃𝐎 𝐆𝐑𝐔𝐏𝐎', [
      '┃ ⌁ !gold / !statusgold / !infogold',
      '┃ ⌁ !bancogold / !depositargold / !sacargold',
      '┃ ⌁ !doargold @pessoa <valor> / !pix',
      '┃ ⌁ !minerar_gold / !pescargold / !quiznumero <0-2>',
      '┃ ⌁ !caraoucoroa / !dadogold / !raspadinha',
      '┃ ⌁ !roletadasorte @pessoa <valor> / !bolaogold <valor>',
      '┃ ⌁ !vingancagold @pessoa <valor> / !enviarcachaca @pessoa',
      '┃ ⌁ !emprestargold @pessoa <valor> / !pagardivida',
      '┃ ⌁ !modogold / !tirargold / !zerargold @pessoa / !sorteiogold',
      '┃ ⌁ !zerarrankgold confirmar (dono)',
      '┃ ⌁ !extrato / !empregos / !peixes',
      '┃   ↳ Resumo da lanterninha, profissões e pescarias',
      '┃ ⌁ !vender / !embebedar / !assaltarbanco / !seguro',
      '┃   ↳ Atalhos temáticos da economia Gold',
    ]),
    ...secaoMenu('🎮 𝐉𝐎𝐆𝐎𝐒 𝐄 𝐒𝐎𝐂𝐈𝐀𝐋', [
      '┃ ⌁ !slots <Gold>',
      '┃   ↳ Caça-níquel com Gold',
      '┃ ⌁ !menucassino',
      '┃   ↳ Aviator automático, Bingo, Tigrinho, Mines, Plinko, Keno, slots e roleta em Gold',
      '┃ ⌁ !verdade / !desafio',
      '┃   ↳ Verdade ou desafio',
      '┃ ⌁ !velha @pessoa',
      '┃   ↳ Jogo da velha: mande só o número (1-9)',
      '┃ ⌁ !resetvelha',
      '┃   ↳ Reseta o jogo da velha (ou escreva resetar)',
      '┃ ⌁ !adedonha',
      '┃   ↳ Adedonha: responda separado por vírgula (!stop encerra)',
      '┃ ⌁ !forca',
      '┃   ↳ Jogo da forca (chute com !chute <a>)',
      '┃',
      '┃ ⌁ !akinator',
      '┃   ↳ Pensa num personagem que ela adivinha',
      '┃',
      '┃ ⌁ !choices',
      '┃   ↳ Histórias de terror: suas escolhas decidem tudo',
      '┃',
      '┃ ⌁ !amongus',
      '┃   ↳ Among Us no grupo: 5-10 jogadores, NPCs completam, Haru pode entrar (!entrar / !addharu / !iniciar / !votar)',
      '┃ ⌁ !confess',
      '┃   ↳ Confissão anônima (no privado)',
      '┃',
      '┃ ⌁ !namorar @pessoa',
      '┃   ↳ Pedir em namoro',
      '┃ ⌁ !aceitarnamoro / !recusarnamoro',
      '┃   ↳ Responder pedido de namoro',
      '┃ ⌁ !relacionamento [@pessoa]',
      '┃   ↳ Status bonito do casal e tempo juntos',
      '┃ ⌁ !casar @pessoa',
      '┃   ↳ Pedir em casamento (precisa namorar)',
      '┃ ⌁ !aceitarcasamento / !recusarcasamento',
      '┃   ↳ Responder pedido de casamento',
      '┃ ⌁ !divorcio',
      '┃   ↳ Divorciar',
      '┃ ⌁ !terminar',
      '┃   ↳ Terminar o namoro',
      '┃ ⌁ !presentear <moedas>',
      '┃   ↳ Dar moedas para seu par e ganhar pontos',
      '┃ ⌁ !presentes / !presente <item>',
      '┃   ↳ Comprar presente para seu par',
      '┃ ⌁ !interagir',
      '┃   ↳ Cena diária do casal com GIF (+10 pontos)',
      '┃ ⌁ !pontoscasal / !bonuscasal / !recompensa',
      '┃   ↳ Pontos, título e bônus diário do casal',
      '┃   ↳ Jogos e interações juntos contam pontos!',
      '┃ ⌁ !prasants <presente> / !presentesants',
      '┃   ↳ Dar um presente pra Sants (ela lembra quem deu!)',
      '┃ ⌁ !menupresentes',
      '┃   ↳ Menu de presentes pra dar pra Sants',
      '┃ ⌁ !criarfamilia <nome> / !familia',
      '┃   ↳ Família da Lanterna: criar e ver a sua',
      '┃ ⌁ !nomefamilia / !lemafamilia / !arvorefamilia',
      '┃   ↳ Nome, lema e árvore da família',
      '┃ ⌁ !adotarfilho @pessoa / !conviteirmao @pessoa',
      '┃   ↳ Convites de parentesco (aceitarfamilia)',
      '┃ ⌁ !cofrefamilia / !depositarfamilia / !sacarfamilia',
      '┃   ↳ Cofre de Gold da família e herança',
      '┃ ⌁ !rankfamilia / !sairdafamilia / !excluirfamilia',
      '┃   ↳ Ranking e sair/excluir família',
      '┃ ⌁ !reg-aniversario DD/MM/AAAA / !meuniver',
      '┃   ↳ Registrar e ver seu aniversário',
      '┃ ⌁ !listaniversarios / !excluiraniversario',
      '┃   ↳ Todos os aniversários do grupo',
    ]),
    ...secaoMenu('👑 𝐃𝐎𝐍𝐎 𝐄 𝐒𝐔𝐁𝐃𝐎𝐍𝐀', [
      '┃ ⌁ !addgold @pessoa <quantidade>',
      '┃   ↳ Dar Gold para uma pessoa',
      '┃ ⌁ !removegold @pessoa <quantidade>',
      '┃   ↳ Tirar Gold de uma pessoa',
      '┃ ⌁ !darraca @pessoa <raça> [estágio]',
      '┃   ↳ Dar uma raça direto pra pessoa (sem sorteio)',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}

// ---------------------------------------------------------------------------
// Menu de utilidades, logos e edição.
// ---------------------------------------------------------------------------
export function textoMenuUtilidades(dono, prefixo = '!') {
  return comPrefixo([
    ...cabecalhoMenu('𝐌𝐄𝐍𝐔 𝐔𝐓𝐈𝐋𝐈𝐃𝐀𝐃𝐄𝐒', dono),
    ...secaoMenu('𝐔𝐓𝐈𝐋𝐈𝐃𝐀𝐃𝐄𝐒', [
      '┃ ⌁ !tts <texto>',
      '┃   ↳ A Sants fala o texto em áudio',
      '┃ ⌁ !ouvir',
      '┃   ↳ Responda um áudio para transcrever',
      '┃ ⌁ !traduzir <idioma> <texto>',
      '┃   ↳ Traduz do português (ex.: en, es)',
      '┃ ⌁ !clima <cidade>',
      '┃   ↳ Tempo na cidade',
      '┃ ⌁ !qr <texto ou link>',
      '┃   ↳ Gera QR Code',
      '┃ ⌁ !ocr',
      '┃   ↳ Responda uma imagem para ler o texto',
      '┃ ⌁ !calculadora <conta>',
      '┃   ↳ Ex.: !calculadora 12*8+5',
      '┃ ⌁ !futebol <time>',
      '┃   ↳ Time, liga e próximo jogo',
      '┃ ⌁ !anime <nome> / !serie <nome>',
      '┃   ↳ Busca anime ou série',
      '┃ ⌁ !buscar <termo>',
      '┃   ↳ Busca rápida na web',
      '┃ ⌁ !print <link>',
      '┃   ↳ Print de um site',
      '┃ ⌁ !cep <cep> / !ddd <ddd>',
      '┃   ↳ Endereço pelo CEP e cidades do DDD',
      '┃ ⌁ !conselhobiblico / !ausentar <motivo>',
      '┃   ↳ Versículo do dia e aviso de ausência',
    ]),
    ...secaoMenu('𝐋𝐎𝐆𝐎𝐒 𝐄 𝐄𝐃𝐈ÇÃ𝐎', [
      '┃ ⌁ !logo <texto> [1-4]',
      '┃   ↳ Cria logo com seu nome',
      '┃ ⌁ !toimg / !togif',
      '┃   ↳ Figurinha vira imagem ou GIF',
      '┃   ↳ Responda uma figurinha para virar imagem',
      '┃ ⌁ !mp3',
      '┃   ↳ Responda um vídeo/áudio para virar mp3',
      '┃ ⌁ !efeitoimagem <pb|sepia|blur|inverter|espelho>',
      '┃   ↳ Responda uma imagem',
      '┃ ⌁ !efeitoaudio <grave|agudo|robo|eco>',
      '┃   ↳ Responda um áudio',
      '┃ ⌁ !meme <texto de cima> | <texto de baixo>',
      '┃   ↳ Responda uma imagem para virar meme',
      '┃ ⌁ !comprimir',
      '┃   ↳ Responda imagem/vídeo para comprimir',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}

// ---------------------------------------------------------------------------
// Quadro do dono (!dono): mais bonito e imponente — o dono e as subdonas
// em destaque, com o quadro no mesmo estilo dos menus.
// ---------------------------------------------------------------------------
export function textoDono(dono, subdonas, extras = [], prefixo = '!') {
  const donoTxt = dono ? `@${String(dono).split('@')[0]}` : 'ninguém ainda';
  const subsTxt = (subdonas || []).length
    ? subdonas.map((s) => `@${String(s).split('@')[0]}`).join(', ')
    : 'nenhuma';
  const extrasTxt = (extras || []).length
    ? extras.map((e) => `@${String(e).split('@')[0]}`).join(', ')
    : null;
  return comPrefixo([
    '┏╾═╼❋╾═╼⟡╾═╼❋╾═╼┓',
    '┃ 👑 𝐃𝐎𝐍𝐎 𝐃𝐎 𝐒𝐀𝐍𝐓𝐒 𝐁𝐎𝐓 👑',
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    `┃ 👑 Dono: ${donoTxt}`,
    ...(extrasTxt ? [`┃ 📱 Outros números do dono: ${extrasTxt}`] : []),
    `┃ 🤝 Subdonas: ${subsTxt}`,
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    '┃ ✨ A Sants pertence ao dono.',
    '┃    Só ele manda aqui.',
    '┃',
    '┃ Trocar o dono:',
    '┃ !setdono @pessoa',
    '┗╾═╼❋╾═╼⟡╾═╼❋╾═╼┛',
  ].join('\n'), prefixo);
}

// ---------------------------------------------------------------------------
// Saudação e despedida do dono/subdona quando entram ou saem de um grupo.
// O bot reconhece o dono: ninguém bane o mestre.
// ---------------------------------------------------------------------------
export function textoChegadaDona(jid) {
  return `👑 Meu mestre @${String(jid).split('@')[0]} chegou ao grupo! 👻\nO dono da Sants entrou — todo mundo respeita o mestre!`;
}
export function textoSaidaDona(jid) {
  return `👑 Meu mestre @${String(jid).split('@')[0]} saiu do grupo... 😢\nA Sants vai sentir sua falta. Volte logo, mestre!`;
}
const FRASES_IRMAO_ENTRA = [
  '🩸 Meu irmão Haru chegou ao grupo! 👻 Não briga comigo, viu?',
  '🦇 O Haru entrou! Meu irmão tá de olho em todo mundo agora. 👻',
  '👁️ Meu irmão chegou! Se comportem, que ele vigia tudo. 👻',
  '😏 Olha quem chegou... meu irmãozinho emburrado! 👻',
  '🩸 O Haru entrou! Não faz cara feia pra mim, chato. 👻',
  '🦇 Meu irmão apareceu! Veio vigiar ou veio me encher? 👻',
];
const FRASES_IRMAO_SAI = [
  '🩸 Meu irmão Haru saiu do grupo... 👻 Volta logo, chato!',
  '🦇 O Haru foi embora. Fico eu cuidando daqui. 👻',
  '👁️ Meu irmão saiu... sem ele vigiando, hein? 👻',
  '😏 Fugiu, irmãozinho? Medo de mim, foi? 👻',
  '🩸 O Haru saiu! Tá, vou fingir que não vou sentir falta. 👻',
  '🦇 Meu irmão foi embora... volta logo pra eu te zoar. 👻',
];
export function textoChegadaIrmao(jid) {
  return FRASES_IRMAO_ENTRA[Math.floor(Math.random() * FRASES_IRMAO_ENTRA.length)];
}
export function textoSaidaIrmao(jid) {
  return FRASES_IRMAO_SAI[Math.floor(Math.random() * FRASES_IRMAO_SAI.length)];
}
export function textoChegadaSubdona(jid) {
  return `🤝 A subdona @${String(jid).split('@')[0]} chegou ao grupo! 👻\nSeja bem-vinda!`;
}
export function textoSaidaSubdona(jid) {
  return `🤝 A subdona @${String(jid).split('@')[0]} saiu do grupo... até mais! 👻`;
}

// Boas-vindas temática da Sants (!welcome): quadro no estilo dos menus.
export function textoBemVindo(jids, prefixo = '!') {
  const lista = Array.isArray(jids) ? jids : [jids];
  const nomes = lista.map((j) => `@${String(j).split('@')[0]}`).join(' ');
  return [
    '┏╾═╼❋╾═╼⟡╾═╼❋╾═╼┓',
    '┃ 👻 𝐁𝐄𝐌-𝐕𝐈𝐍𝐃𝐎(𝐀) 𝐀𝐎 𝐆𝐑𝐔𝐏𝐎 👻',
    '┃',
    `┃ ✨ ${nomes} chegou!`,
    '┃ 🌸 A Sants te dá as boas-vindas!',
    `┃ 📜 Digite ${prefixo}menu para ver os comandos`,
    '┗╾═╼❋╾═╼⟡╾═╼❋╾═╼┛',
  ].join('\n');
}

// Despedida temática da Sants (!despedida): quadro no estilo dos menus.
export function textoDespedida(jid) {
  return [
    '┏╾═╼❋╾═╼⟡╾═╼❋╾═╼┓',
    '┃ 👻 𝐀𝐓É 𝐌𝐀𝐈𝐒! 👻',
    '┃',
    `┃ 💨 @${String(jid).split('@')[0]} saiu do grupo...`,
    '┃ 🌙 A Sants deseja boa sorte por aí!',
    '┗╾═╼❋╾═╼⟡╾═╼❋╾═╼┛',
  ].join('\n');
}

// Banimento temático da Sants: quadro no estilo dos menus, com a
// lanterninha apagando para quem foi expulso.
export function textoBanido(jid, motivo = '') {
  const linhas = [
    '┏╾═╼❋╾═╼⟡╾═╼❋╾═╼┓',
    '┃ 🔨 𝐁𝐀𝐍𝐈𝐃𝐎! 🔨',
    '┃',
    `┃ 👻 @${String(jid).split('@')[0]} foi expulso do grupo!`,
  ];
  if (motivo) linhas.push(`┃ 📌 Motivo: ${motivo}`);
  linhas.push(
    '┃ 🏮 A lanterninha da Sants se apagou pra você...',
    '┃ 🌙 Que os fantasmas te acompanhem lá fora!',
    '┗╾═╼❋╾═╼⟡╾═╼❋╾═╼┛',
  );
  return linhas.join('\n');
}


// ---------------------------------------------------------------------------
// Relacionamento temático da Sants: quadros de amor com fantasminha,
// lanterninha e corações para pedido, aceite, status e presente.
// ---------------------------------------------------------------------------
function mencaoAmor(jid) {
  return `@${String(jid).split('@')[0]}`;
}

function quadroAmor(titulo, linhas) {
  return [
    '┏╾═╼♡╾═╼⟡╾═╼♡╾═╼┓',
    `┃ ${titulo}`,
    '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
    ...linhas.map((linha) => (linha ? `┃ ${linha}` : '┃')),
    '┗╾═╼♡╾═╼⟡╾═╼♡╾═╼┛',
  ].join('\n');
}

function dataAmor(timestamp) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(timestamp));
}

export function tempoJuntosTexto(desde, agora = Date.now()) {
  const totalMin = Math.max(0, Math.floor((agora - desde) / 60000));
  const dias = Math.floor(totalMin / 1440);
  const horas = Math.floor((totalMin % 1440) / 60);
  const minutos = totalMin % 60;
  if (dias > 0) return `${dias} dia(s) e ${horas} hora(s)`;
  if (horas > 0) return `${horas} hora(s) e ${minutos} minuto(s)`;
  if (minutos > 0) return `${minutos} minuto(s)`;
  return 'agorinha mesmo';
}

function fraseTempoCasal(dias, tipo) {
  if (dias >= 365) return 'Um amor de outro mundo — nem os fantasmas separam! 👻💍';
  if (dias >= 180) return 'Meio ano de lanterninha acesa um pelo outro! 🏮💕';
  if (dias >= 90) return 'Três meses juntinhos: a Sants já shippa forte! 💘';
  if (dias >= 30) return 'Um mês de amor — que venham muitos outros! 🌸';
  if (dias >= 7) return 'Uma semaninha juntos e o coração já fez morada. 💗';
  if (dias >= 1) return tipo === 'casamento'
    ? 'Casados e brilhando juntinhos! ✨'
    : 'O comecinho mais fofo de uma história linda. 🌸';
  return 'Acabou de começar — a lanterninha do amor acendeu! 🏮💕';
}


export const PRESENTES_CASAL = {
  flor: { nome: 'Flor', emoji: '🌸', preco: 50, pontos: 5 },
  chocolate: { nome: 'Chocolate', emoji: '🍫', preco: 100, pontos: 8 },
  pelucia: { nome: 'Pelúcia fofa', emoji: '🧸', preco: 250, pontos: 15 },
  buque: { nome: 'Buquê de flores', emoji: '💐', preco: 400, pontos: 22 },
  colar: { nome: 'Colar do coração', emoji: '💖', preco: 700, pontos: 35 },
  anel: { nome: 'Anel brilhante', emoji: '💍', preco: 1200, pontos: 55 },
  lanterna: { nome: 'Lanterna do amor', emoji: '🏮', preco: 2000, pontos: 85 },
};

export function pontosTempoCasal(desde, agora = Date.now()) {
  const horas = Math.max(0, Math.floor((agora - Number(desde || agora)) / 3600000));
  return Math.floor(horas / 6);
}

export function totalPontosCasal(relacionamento, agora = Date.now()) {
  return Math.max(0, Number(relacionamento?.pontosCasal) || 0)
    + pontosTempoCasal(relacionamento?.desde, agora);
}

export function tituloCasal(totalPontos) {
  if (totalPontos >= 1000) return 'Almas gêmeas 👻💍';
  if (totalPontos >= 600) return 'Amor lendário ✨💕';
  if (totalPontos >= 300) return 'Casal inseparável 💞';
  if (totalPontos >= 150) return 'Casal fofo 🌸';
  if (totalPontos >= 50) return 'Apaixonados 💘';
  return 'Comecinho do amor 💗';
}

export function textoLojaPresentesCasal() {
  return quadroAmor('🎁 𝐏𝐑𝐄𝐒𝐄𝐍𝐓𝐄𝐒 𝐃𝐎 𝐂𝐀𝐒𝐀𝐋 🎁', [
    ...Object.entries(PRESENTES_CASAL).map(([chave, presente]) =>
      `${presente.emoji} !presente ${chave} — ${presente.preco} moedas (+${presente.pontos} pontos)`),
    '',
    '💘 O presente vai para seu par',
    '🏮 e aumenta os pontos do casal!',
  ]);
}

export function textoPresenteCasal(de, para, presente, totalPontos) {
  return quadroAmor('🎁 𝐏𝐑𝐄𝐒𝐄𝐍𝐓𝐄 𝐃𝐎 𝐂𝐀𝐒𝐀𝐋 🎁', [
    `${presente.emoji} ${mencaoAmor(de)} deu`,
    `💝 ${presente.nome} para ${mencaoAmor(para)}!`,
    '',
    `💗 +${presente.pontos} pontos de casal`,
    `🏆 Total do casal: ${totalPontos} pontos`,
    '👻 A Sants aprovou esse carinho!',
  ]);
}

export function textoAlertaTraicao(quem, parceiro, alvo, acao) {
  return quadroAmor('🚨 𝐀𝐋𝐄𝐑𝐓𝐀 𝐃𝐄 𝐓𝐑𝐀𝐈ÇÃ𝐎 🚨', [
    `👻 A Sants viu tudo, ${mencaoAmor(quem)}!`,
    `💔 Tentativa: ${acao} ${mencaoAmor(alvo)}`,
    '',
    `🏮 ${mencaoAmor(parceiro)}, seu par tentou`,
    '⚠️ fazer isso com outra pessoa!',
    '💗 Pontos do casal: -5',
  ]);
}

export function textoPedidoNamoro(de, para) {
  return quadroAmor('💘 𝐏𝐄𝐃𝐈𝐃𝐎 𝐃𝐄 𝐍𝐀𝐌𝐎𝐑𝐎 💘', [
    `🌸 ${mencaoAmor(de)} abriu o coração`,
    `💌 e pediu ${mencaoAmor(para)} em namoro!`,
    '',
    '👻 A Sants já acendeu a lanterninha...',
    `💗 ${mencaoAmor(para)}, aceita namorar?`,
    '',
    '✅ !aceitarnamoro',
    '💔 !recusarnamoro',
  ]);
}

export function textoNamoroAceito(a, b, desde = Date.now()) {
  return quadroAmor('💕 𝐍𝐀𝐌𝐎𝐑𝐎 𝐎𝐅𝐈𝐂𝐈𝐀𝐋 💕', [
    `💘 ${mencaoAmor(a)}  ♡  ${mencaoAmor(b)}`,
    '',
    '🌸 Agora é oficial: estão namorando!',
    `📅 Desde ${dataAmor(desde)}`,
    '🏮 Que a lanterninha de vocês',
    '✨ nunca se apague. Felicidades!',
    '',
    '👻 A Sants shippa esse casal!',
  ]);
}

export function textoRecusaNamoro(quemRecusou, quemPediu) {
  return quadroAmor('💔 𝐏𝐄𝐃𝐈𝐃𝐎 𝐑𝐄𝐂𝐔𝐒𝐀𝐃𝐎 💔', [
    `🌙 ${mencaoAmor(quemRecusou)} recusou`,
    `💌 o pedido de ${mencaoAmor(quemPediu)}.`,
    '',
    '👻 Sem mágoas, mortal...',
    '🏮 Outro coração ainda vai brilhar pra você.',
  ]);
}

export function textoPedidoCasamento(de, para) {
  return quadroAmor('💍 𝐏𝐄𝐃𝐈𝐃𝐎 𝐃𝐄 𝐂𝐀𝐒𝐀𝐌𝐄𝐍𝐓𝐎 💍', [
    `✨ ${mencaoAmor(de)} se ajoelhou`,
    `💎 e pediu ${mencaoAmor(para)} em casamento!`,
    '',
    '👻 Até os fantasminhas pararam pra ver...',
    `💗 ${mencaoAmor(para)}, aceita casar?`,
    '',
    '✅ !aceitarcasamento',
    '💔 !recusarcasamento',
  ]);
}

export function textoCasamentoAceito(a, b, desde = Date.now()) {
  return quadroAmor('💍 𝐂𝐀𝐒𝐀𝐃𝐎𝐒! 💍', [
    `💞 ${mencaoAmor(a)}  ♡  ${mencaoAmor(b)}`,
    '',
    '🎉 Agora são oficialmente casados!',
    `📅 Casamento em ${dataAmor(desde)}`,
    '🏮 Que o amor de vocês dure',
    '✨ até depois do outro mundo!',
    '',
    '👻 A Sants abençoa esse casal!',
  ]);
}

export function textoRecusaCasamento(quemRecusou, quemPediu) {
  return quadroAmor('💔 𝐏𝐄𝐃𝐈𝐃𝐎 𝐑𝐄𝐂𝐔𝐒𝐀𝐃𝐎 💔', [
    `🌙 ${mencaoAmor(quemRecusou)} ainda não aceitou`,
    `💍 o pedido de ${mencaoAmor(quemPediu)}.`,
    '',
    '💘 Vocês continuam namorando.',
    '🏮 A lanterninha continua acesa!',
  ]);
}

export function textoSolteiro(jid) {
  return quadroAmor('🌙 𝐒𝐓𝐀𝐓𝐔𝐒 𝐃𝐎 𝐂𝐎𝐑𝐀ÇÃ𝐎 🌙', [
    `💭 ${mencaoAmor(jid)} está solteiro(a).`,
    '',
    '👻 A Sants está de olho...',
    '💘 Use !namorar @pessoa para',
    '🌸 começar uma história de amor!',
  ]);
}

export function textoStatusCasal(jid, relacionamento, agora = Date.now()) {
  const tipo = relacionamento?.tipo === 'casamento' ? 'casamento' : 'namoro';
  const desde = Number(relacionamento?.desde) || agora;
  const dias = Math.max(0, Math.floor((agora - desde) / 86400000));
  const presentes = Math.max(0, Number(relacionamento?.presentes) || 0);
  const pontosAtividades = Math.max(0, Number(relacionamento?.pontosCasal) || 0);
  const pontosTempo = pontosTempoCasal(desde, agora);
  const totalPontos = pontosAtividades + pontosTempo;
  const nivel = Math.min(100, (tipo === 'casamento' ? 80 : 65) + Math.min(15, dias) + Math.min(10, presentes) + Math.min(10, Math.floor(totalPontos / 25)));
  const cheios = Math.round(nivel / 10);
  const barra = '🩷'.repeat(cheios) + '🤍'.repeat(10 - cheios);
  const linhas = [
    `💞 ${mencaoAmor(jid)}  ♡  ${mencaoAmor(relacionamento.parceiro)}`,
    '',
    tipo === 'casamento' ? '💍 Status: Casados' : '💘 Status: Namorando',
    `📅 Juntos desde ${dataAmor(desde)}`,
    `⏳ Tempo juntos: ${tempoJuntosTexto(desde, agora)}`,
  ];
  if (tipo === 'casamento' && relacionamento.casadosDesde) {
    linhas.push(`💎 Casados desde ${dataAmor(relacionamento.casadosDesde)}`);
  }
  linhas.push(
    `🎁 Presentes trocados: ${presentes}`,
    `💞 Interações do casal: ${Math.max(0, Number(relacionamento?.interacoes) || 0)}`,
    `🎮 Jogos juntos: ${Math.max(0, Number(relacionamento?.jogosJuntos) || 0)}`,
    '',
    `🏆 Pontos do casal: ${totalPontos}`,
    `⏳ Tempo juntos: +${pontosTempo} | Atividades: +${pontosAtividades}`,
    `👑 Título: ${tituloCasal(totalPontos)}`,
    '',
    `💗 Nível de amor: ${nivel}%`,
    barra,
    '',
    `👻 ${fraseTempoCasal(dias, tipo)}`,
    '',
    '💡 Pra aumentar: !interagir todo dia,',
    '   !bonuscasal, !presente, jogos e ações',
    '   com seu par (beijo, abraço, carinho).',
  );
  return quadroAmor(
    tipo === 'casamento' ? '💍 𝐂𝐄𝐑𝐓𝐈𝐃Ã𝐎 𝐃𝐄 𝐂𝐀𝐒𝐀𝐌𝐄𝐍𝐓𝐎 💍' : '💕 𝐒𝐓𝐀𝐓𝐔𝐒 𝐃𝐎 𝐂𝐀𝐒𝐀𝐋 💕',
    linhas,
  );
}

export function textoTermino(a, b, tipo) {
  return quadroAmor(tipo === 'casamento' ? '💔 𝐃𝐈𝐕Ó𝐑𝐂𝐈𝐎 💔' : '💔 𝐅𝐈𝐌 𝐃𝐎 𝐍𝐀𝐌𝐎𝐑𝐎 💔', [
    `🌙 ${mencaoAmor(a)} e ${mencaoAmor(b)}`,
    tipo === 'casamento' ? '💍 se divorciaram.' : '💘 terminaram o namoro.',
    '',
    '👻 A Sants deseja que os dois',
    '🏮 encontrem um novo brilho por aí.',
  ]);
}

export function textoPresenteAmor(de, para, valorFormatado, totalPresentes = 0, pontosGanhos = 0, totalPontos = 0) {
  return quadroAmor('🎁 𝐏𝐑𝐄𝐒𝐄𝐍𝐓𝐄 𝐃𝐄 𝐀𝐌𝐎𝐑 🎁', [
    `💝 ${mencaoAmor(de)} presenteou`,
    `💗 ${mencaoAmor(para)} com ${valorFormatado}!`,
    '',
    `🎀 Presentes do casal: ${totalPresentes}`,
    ...(pontosGanhos ? [`💗 +${pontosGanhos} pontos de casal`, `🏆 Total do casal: ${totalPontos} pontos`] : []),
    '👻 Que fofo! A Sants aprovou.',
  ]);
}

// ---------------------------------------------------------------------------
// Menu de brincadeiras.
// ---------------------------------------------------------------------------
export function textoMenuBrincadeiras(dono, prefixo = '!') {
  const medidoresPorCategoria = [
    ['𝐀𝐏𝐀𝐑Ê𝐍𝐂𝐈𝐀', ['gay', 'gostoso', 'feio', 'lindo', 'charmoso', 'playboy', 'forte', 'fraco', 'bombado', 'magrelo', 'fortao', 'beleza']],
    ['𝐈𝐍𝐓𝐄𝐋𝐈𝐆Ê𝐍𝐂𝐈𝐀', ['inteligente', 'burro', 'nerd', 'otaku', 'malandro', 'esperto', 'bobo', 'otario', 'psicopata', 'visionario', 'criativo', 'estudioso', 'pratico', 'realista', 'sonhador']],
    ['𝐀𝐌𝐎𝐑', ['fiel', 'infiel', 'corno', 'gado', 'pegador', 'talarico', 'romantico', 'carinhoso', 'ciumento', 'lesbica']],
    ['𝐇𝐔𝐌𝐎𝐑', ['engracado', 'comedia', 'zueiro', 'zueira', 'brincalhao', 'brabo', 'chorao', 'chato', 'fofoqueiro', 'bebado', 'depressivo']],
    ['𝐏𝐎𝐃𝐄𝐑', ['rei', 'chefe', 'presidente', 'patrao', 'billionario', 'poderoso', 'vencedor', 'lider', 'mito', 'padrao', 'rico', 'pobre', 'popular', 'senhor']],
    ['𝐏𝐄𝐑𝐒𝐎𝐍𝐀𝐋𝐈𝐃𝐀𝐃𝐄', ['calmo', 'nervoso', 'simpatico', 'misterioso', 'corajoso', 'covarde', 'desumilde', 'humilde', 'macho', 'otimista', 'pessimista', 'confiante', 'inseguro', 'maduro', 'infantil', 'serio', 'independente', 'solitario', 'extrovertido', 'introvertido']],
    ['𝐄𝐒𝐓𝐈𝐋𝐎 𝐃𝐄 𝐕𝐈𝐃𝐀', ['trabalhador', 'preguicoso', 'dorminhoco', 'comilao', 'atleta', 'sedentario', 'saudavel', 'doente', 'economico', 'gastador', 'organizado', 'bagunceiro', 'responsavel', 'irresponsavel', 'programador', 'gamer']],
    ['𝐈𝐃𝐄𝐎𝐋𝐎𝐆𝐈𝐀', ['bolsonarista', 'petista', 'comunista', 'lulista', 'religioso', 'ateu', 'supersticioso', 'cetico']],
    ['𝐂𝐎𝐌𝐏𝐎𝐑𝐓𝐀𝐌𝐄𝐍𝐓𝐎 𝐃𝐔𝐕𝐈𝐃𝐎𝐒𝐎', ['nazista', 'ladrao', 'safado', 'puta', 'machista', 'homofobico', 'racista', 'pirocudo', 'pirokudo', 'vesgo', 'sortudo', 'azarado', 'traidor', 'bandido', 'cachorro', 'vagabundo', 'pilantra']],
  ];
  const partes = [
    ...cabecalhoMenu('𝐌𝐄𝐍𝐔 𝐃𝐄 𝐁𝐑𝐈𝐍𝐂𝐀𝐃𝐄𝐈𝐑𝐀𝐒', dono),
    ...secaoMenu('𝐓𝐎𝐏 𝟓 - 𝐑𝐀𝐍𝐊𝐈𝐍𝐆𝐒', [
      '┃ ⌁ !rankgay — Top 5 Gays',
      '┃ ⌁ !rankcorno — Top 5 Cornos',
      '┃ ⌁ !rankbelo — Top 5 Bonitos',
      '┃ ⌁ !ranknerd — Top 5 Nerds',
      '┃ ⌁ !rankgostosa — Top 5 Gostosas',
      '┃ ⌁ !rankotario — Top 5 Otários',
      '┃ ⌁ !rankfeio — Top 5 Feios',
      '┃ ⌁ !rankrico — Top 5 Milionários',
      '┃',
      '┃ ⌁ !jokenpo <pedra|papel|tesoura>',
      '┃   ↳ Pedra, Papel e Tesoura',
      '┃ ⌁ !rankjkp',
      '┃   ↳ Ranking do Jokenpô',
      '┃',
      '┃ ⌁ !roleta',
      '┃   ↳ Sorteia um membro do grupo',
      '┃',
      '┃ ⌁ !moeda',
      '┃   ↳ Cara ou coroa',
    ]),
    ...secaoMenu('𝐀ÇÕ𝐄𝐒 𝐂𝐎𝐌 𝐌𝐄𝐌𝐁𝐑𝐎𝐒', [
      '┃ Use: !<ação> @membro — ex.: !tapa @fulano',
      '┃ GIF de anime quando combina; senão só texto temático 👻',
      '┃',
      '┃ ⌁ !tapa !tomate !carinho !aplaudir !cafune',
      '┃ ⌁ !chutar !acenar !dancar !morder !atirar',
      '┃ ⌁ !beliscar !abracar !matar !comer !beijo',
      '┃ ⌁ !foda !foda2 !foda3 !esfregar !soco',
      '┃ ⌁ !mamada !mamada2 !mamada3 !chupada',
      '┃ ⌁ !chupada2 !leite !mordida',
      '┃ ⌁ !piscada',
      '┃ ⌁ !cutucar !rasteira',
      '┃ ⌁ !puxarorelha !ovo !voadora',
      '┃ ⌁ !louca !varrer !cozinhar !banho',
      '┃ ⌁ !dormir !estudar !jantar !chicotear',
      '┃ ⌁ !lutar !ejetar !capa',
    ]),
    ...secaoMenu('𝐉𝐎𝐆𝐎𝐒 𝐂𝐎𝐍𝐓𝐑𝐀 𝐀 𝐒𝐀𝐍𝐓𝐒 👻', [
      '┃ ⌁ !velha sants',
      '┃   ↳ Jogo da velha contra ela (mande 1-9)',
      '┃ ⌁ !jokenpo sants',
      '┃   ↳ Partida até 3 vitórias (mande pedra/papel/tesoura)',
      '┃ ⌁ !forca sants',
      '┃   ↳ Ela escolhe a palavra (mande só a letra)',
      '┃ ⌁ !adivinhar sants',
      '┃   ↳ Número secreto de 1 a 100, 7 tentativas',
      '┃   ↳ Durante o jogo ela conversa e provoca 👻',
      '┃   ↳ Pra desistir de um jogo, escreva: desistir',
    ]),
    ...secaoMenu('𝐉𝐎𝐆𝐎𝐒 𝐄 𝐃𝐈𝐕𝐄𝐑𝐒Ã𝐎', [
      '┃ ⌁ !dado [lados] — rola um dado',
      '┃ ⌁ !quiz — pergunta de anime (!quiz <a|b|c|d>)',
      '┃ ⌁ !piada — conta uma piada',
      '┃ ⌁ !ship @a @b — calcula o ship do casal',
      '┃ ⌁ !anagrama / !cacapalavras / !memoria',
      '┃   ↳ Jogos de palavra e memória da fantasminha',
      '┃ ⌁ !cantada / !vidente / !eununca / !detector',
      '┃   ↳ Cantada, previsão, eu nunca e detector',
      '┃ ⌁ !chance <pergunta> / !bola <pergunta>',
      '┃   ↳ Porcentagem e bola de cristal da Cigana Sants',
      '┃ ⌁ !morte / !capinar',
      '┃   ↳ Previsão bem-humorada e enxada na mão',
    ]),
    ...secaoMenu('𝐖𝐀𝐈𝐅𝐔𝐒 🌸', [
      '┃ ⌁ !roll — sorteia uma waifu (98 no álbum!)',
      '┃   ↳ ⚪45% 🔵32% 🟣16% 🟡6% 🌌1% Mítica',
      '┃   ↳ Pity: Épica+ em 10 rolls, Lendária+ em 40',
      '┃ ⌁ !claim — fica com a waifu rolada',
      '┃ ⌁ !liberarwaifu — dispensa o roll',
      '┃ ⌁ !perfil [página|@pessoa] — sua coleção',
      '┃ ⌁ !waifus [página|raridade] — álbum completo',
      '┃ ⌁ !waifu <nome> — cartão dela',
      '┃ ⌁ !favorita <nº|nome> — coroa a favorita 👑',
      '┃ ⌁ !cuidarwaifu [nome] — carinho do dia 💗',
      '┃ ⌁ !ranking — ranking por pontos de coleção',
      '┃ ⌁ !menuwaifu — ajuda e seu pity',
      '┃   ↳ Duplicada vira constelação C1-C6 ♻️',
      '┃   ↳ Cooldown do roll: 30s por pessoa',
    ]),
    ...secaoMenu('𝐌Ú𝐒𝐈𝐂𝐀', [
      '┃ ⌁ !play / play <música ou link>',
      '┃   ↳ Baixa o áudio do YouTube',
      '┃   ↳ Precisa de yt-dlp instalado',
    ]),
  ];
  for (const [categoria, comandos] of medidoresPorCategoria) {
    partes.push(...secaoMenu(`𝐌𝐄𝐃𝐈𝐃𝐎𝐑𝐄𝐒 - ${categoria}`, [
      '┃ Use: !<medidor> [@pessoa] — ex.: !gay @fulano',
      '┃',
      ...comandos.map((c) => `┃ ⌁ !${c} — Medidor ${MEDIDORES[c]}`),
    ]));
  }
  partes.push(...rodapeMenu());
  return comPrefixo(partes.join('\n'), prefixo);
}

// ---------------------------------------------------------------------------
// Brincadeiras: dados (comando → rótulo do medidor / verbo da ação).
// ---------------------------------------------------------------------------

// Medidores: comando → rótulo (o handler monta "Medidor <rótulo>: @x — N%").
export const MEDIDORES = {
  // Aparência
  gay: 'gay', gostoso: 'de gostosura', feio: 'de feiura', lindo: 'de beleza',
  charmoso: 'de charme', playboy: 'de ostentação', forte: 'de força',
  fraco: 'de fraqueza', bombado: 'de hipertrofia', magrelo: 'de leveza',
  fortao: 'de monstro',
  // Inteligência
  inteligente: 'de inteligência', burro: 'de burrice', nerd: 'intelectual',
  otaku: 'weeb', malandro: 'de malandragem', esperto: 'de esperteza',
  bobo: 'de bobeira', otario: 'de inocência', psicopata: 'sombrio',
  visionario: 'de visão de futuro', criativo: 'de imaginação',
  estudioso: 'acadêmico', pratico: 'de pragmatismo', realista: 'de objetividade',
  sonhador: 'de visão poética',
  // Amor
  fiel: 'de lealdade', infiel: 'de traição', corno: 'de chifre',
  gado: 'de gadice', pegador: 'de magnetismo', talarico: 'de talaricagem',
  romantico: 'romântico', carinhoso: 'de carinho', ciumento: 'de ciúme',
  // Humor
  engracado: 'de humor', comedia: 'de comédia', zueiro: 'de zoeira',
  zueira: 'de zoeira pesada', brincalhao: 'de zoeira', brabo: 'de brabeza',
  chorao: 'de sensibilidade', chato: 'de chatice', fofoqueiro: 'de fofoca',
  bebado: 'alcoólico',
  // Poder
  rei: 'de realeza', chefe: 'de autoridade', presidente: 'de presidência',
  patrao: 'patronal', billionario: 'bilionário', poderoso: 'de poder',
  vencedor: 'de mentalidade', lider: 'de liderança', mito: 'lendário',
  padrao: 'de padrão', rico: 'de riqueza', pobre: 'de pobreza',
  popular: 'de carisma', senhor: 'de sabedoria',
  // Personalidade
  calmo: 'de zen', nervoso: 'de ansiedade', simpatico: 'de simpatia',
  misterioso: 'de mistério', corajoso: 'de coragem', covarde: 'de covardia',
  desumilde: 'de ego', humilde: 'de humildade', macho: 'alfa',
  otimista: 'de otimismo', pessimista: 'de pessimismo', confiante: 'de confiança',
  inseguro: 'de hesitação', maduro: 'de maturidade', infantil: 'infantil',
  serio: 'de seriedade', independente: 'de liberdade', solitario: 'de solidão',
  extrovertido: 'social', introvertido: 'de paz interior',
  // Estilo de vida
  trabalhador: 'workaholic', preguicoso: 'de preguiça', dorminhoco: 'de sono',
  comilao: 'de apetite', atleta: 'atlético', sedentario: 'sedentário',
  saudavel: 'de saúde', doente: 'de imunidade', economico: 'de pão-durismo',
  gastador: 'de gastança', organizado: 'de organização', bagunceiro: 'de bagunça',
  responsavel: 'de compromisso', irresponsavel: 'de improviso',
  programador: 'de código', gamer: 'gamer',
  // Ideologia
  bolsonarista: 'bolsonarista', petista: 'petista', comunista: 'comunista',
  lulista: 'lulista', religioso: 'de fé', ateu: 'racionalista',
  supersticioso: 'de superstição', cetico: 'de ceticismo',
  // Comportamento duvidoso
  nazista: 'de ideologia podre', ladrao: 'de ladrão', safado: 'de safadeza', puta: 'de putaria',
  machista: 'de machismo', homofobico: 'homofóbico', racista: 'racista',
  pirocudo: 'de lenda', pirokudo: 'de lenda', vesgo: 'de visão panorâmica',
  sortudo: 'de sorte', azarado: 'de azar', traidor: 'de traição',
  bandido: 'de ficha suja', cachorro: 'de lealdade', vagabundo: 'de vida mansa',
  pilantra: 'de pilantragem', beleza: 'de beleza', depressivo: 'de tristeza', lesbica: 'lésbico',
};

// Ações com membros: comando → verbo (o handler monta "@a <verbo> @b").
export const ACOES = {
  tapa: 'deu um tapa em', tomate: 'jogou um tomate em',
  carinho: 'deu um carinho em', aplaudir: 'aplaudiu',
  cafune: 'fez um cafuné em', chutar: 'deu um chute em',
  acenar: 'acenou para', dancar: 'dançou com', morder: 'deu uma mordida em', mordida: 'deu uma mordida em',
  atirar: 'deu um tiro em', beliscar: 'deu um beliscão em',
  abracar: 'deu um abraço em', matar: 'matou', comer: 'comeu',
  beijo: 'deu um beijo em', foda: 'fez sexo com', foda2: 'fez sexo de novo com', foda3: 'fez sexo mais uma vez com', mamada: 'pôs pra mamar na pica até engasgar 😈🔥', mamada2: 'pôs pra mamar de novo, mais fundo dessa vez 😈🔥', mamada3: 'pôs pra mamar mais uma vez, sem deixar respirar 😈🔥', chupada: 'desceu e chupou sem dó, deixando tudo molhado 😈🔥💦', chupada2: 'voltou pra chupar de novo, dessa vez sem parar 😈🔥💦', leite: 'deu leite fresquinho direto na boca de 🥛😈',
  esfregar: 'esfregou o corpo, sem tirar a roupa, em', soco: 'deu um soco em',
  piscada: 'deu uma piscada para', cutucar: 'deu uma cutucada em',
  rasteira: 'deu uma rasteira em', puxarorelha: 'puxou a orelha de',
  ovo: 'jogou um ovo em', voadora: 'deu uma voadora em',
  louca: 'apontou pro tanque e já tá esfregando prato:', varrer: 'entregou a vassoura pra', cozinhar: 'mandou cozinhar pra turma:', banho: 'mandou tomar banho:', dormir: 'mandou dormir:', estudar: 'mandou estudar:', jantar: 'chamou pra jantar', chicotear: 'chicoteou', lutar: 'lutou com', ejetar: 'ejetou', capa: 'deu um tiro na cabeça de',
};

// Rankings Top 5: comando → rótulo.
export const RANKS = {
  rankgay: 'Gays', rankcorno: 'Cornos', rankbelo: 'Bonitos',
  ranknerd: 'Nerds', rankgostosa: 'Gostosas', rankotario: 'Otários',
  rankfeio: 'Feios', rankrico: 'Milionários',
};

// ---------------------------------------------------------------------------
// Piadas, ship e detecção (funções puras).
// ---------------------------------------------------------------------------
export const PIADAS = [
  'Por que o livro de matemática estava triste? Porque tinha muitos problemas.',
  'O que o zero disse para o oito? Belo cinto!',
  'Por que a galinha atravessou a rua? Para chegar do outro lado. Sim, só isso.',
  'Qual é o cúmulo da paciência? Esperar a água ferver... olhando para a panela.',
  'O que um bit disse para o outro? Nos encontramos no barramento!',
  'Por que o programador confunde Halloween com Natal? Porque OCT 31 == DEC 25.',
  'Qual é o animal mais antigo? A zebra, porque é em preto e branco.',
  'O que a fechadura disse para a chave? Você me completa.',
  'Por que o celular foi ao terapeuta? Porque tinha muitos problemas de conexão.',
  'O que o pato disse para a pata? Vem quá!',
  'Qual é o cúmulo do azar? Ser atropelado pelo carro do Google Maps.',
  'Por que o esqueleto não brigou com ninguém? Porque não tinha estômago para isso.',
];

// Frase do ship conforme a porcentagem.
export function fraseShip(pct) {
  if (pct >= 81) return '💍 Casal perfeito! Já pode marcar o casamento.';
  if (pct >= 51) return '💕 Tem química! Vale tentar.';
  if (pct >= 21) return '🤔 Talvez role... ou talvez não.';
  return '💔 Não rola, mortal. Melhor nem tentar.';
}

// ---------------------------------------------------------------------------
// Detecção de links, pagamento, mensagem invisível e palavrões.
// ---------------------------------------------------------------------------
export const LINK_REGEX = /https?:\/\/|www\.|wa\.me\/|chat\.whatsapp\.com/i;
// Anti-link 2: pega também domínio sem http/www (ex.: site.com, t.me/x).
export const LINK2_REGEX = /https?:\/\/|www\.|wa\.me\/|chat\.whatsapp\.com|\b[a-z0-9-]+\.(?:com|net|org|br|io|me|gg|xyz|site|online|link|app|dev|co|tv|info|biz)(?:\/|\b)/i;

export const PAGAMENTO_REGEX =
  /chave\s+pix|copia\s+e\s+cola|qr\s*code.*pix|pix.*(pagamento|pagar|r\$)|pagamento\s+via\s+pix|pague.*pix|envie.*pix|pix\s*:\s*\S+|meu pix|pix e |pix é|chave\s+aleat[oó]ria/i;

export const PALAVROES = [
  'porra', 'caralho', 'merda', 'puta', 'puto', 'fdp', 'vsf', 'vsfd', 'vsfdr', 'krl', 'crlh', 'buceta',
  'pica', 'fodase', 'foda-se', 'foda', 'arrombado', 'arrombada', 'cuzao', 'cuzona', 'cacete', 'bosta',
  'tmnc', 'vtnc', 'tnc', 'pqp', 'cu', 'viado', 'corno', 'corna', 'desgraca', 'desgracado', 'desgracada',
  'vagabundo', 'vagabunda', 'piranha', 'otario', 'otaria', 'idiota', 'imbecil', 'babaca', 'trouxa',
  'filho da puta', 'filha da puta', 'puta que pariu', 'tomar no cu', 'toma no cu', 'vai se foder',
  'se fode', 'foder', 'fudido', 'fudida', 'safado', 'safada', 'canalha', 'lixo', 'inutil',
  'chifrudo', 'bucetuda', 'piroca', 'pau no cu', 'cagado', 'cagada', 'mijado', 'escroto', 'escrota',
  'retardado', 'retardada', 'mongol', 'burro', 'burra', 'animal', 'nojento', 'nojenta', 'maldito', 'maldita',
];

export function temPalavrao(texto) {
  if (!texto) return false;
  let t = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  t = t.replace(/0/g,'o').replace(/1/g,'i').replace(/3/g,'e').replace(/4/g,'a').replace(/5/g,'s').replace(/7/g,'t').replace(/@/g,'a').replace(/\$/g,'s');
  const semRepetir = t.replace(/(.)\1{2,}/g, '$1$1');
  const junto = t.replace(/[^a-z]/g, '');
  return PALAVROES.some((p) => {
    const limpo = p.replace(/[^a-z]/g, '');
    return new RegExp(`\\b${p.replace(/ /g, '\\s+')}\\b`, 'i').test(semRepetir) || (limpo.length >= 4 && junto.includes(limpo));
  });
}

// Controles sem representação visível que podem zerar, reordenar ou camuflar
// texto. Só escapes explícitos: não inserir caracteres invisíveis literais.
const INVISIVEIS_REGEX = /[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\u2800\u3164\uFEFF\uFFA0\u{E0000}-\u{E007F}]/gu;
const CONTROLES_BIDI_SUSPEITOS_REGEX = /[\u202A-\u202E\u2066-\u2069]/u;

export function ehMensagemFantasma(texto) {
  if (!texto || typeof texto !== 'string') return false;
  const visivel = texto.replace(INVISIVEIS_REGEX, '').trim();
  return texto.length > 0 && visivel === '';
}

// Texto com muitos caracteres invisíveis escondendo conteúdo (truque para
// admin não ver e membro comum ver). Poucos invisíveis são normais.
export function temMuitosInvisiveis(texto) {
  if (!texto || typeof texto !== 'string') return false;
  const invisiveis = (texto.match(INVISIVEIS_REGEX) || []).length;
  // ZWJ é comum em emojis compostos; não o conte para a regra proporcional.
  const juncoesEmoji = (texto.match(/\u200D/gu) || []).length;
  const suspeitos = Math.max(0, invisiveis - juncoesEmoji);
  return CONTROLES_BIDI_SUSPEITOS_REGEX.test(texto)
    || suspeitos >= 20
    || (suspeitos >= 8 && suspeitos / texto.length > 0.3);
}

// Remove invisíveis para os filtros enxergarem o texto escondido.
export function textoSemInvisiveis(texto) {
  return String(texto || '').replace(INVISIVEIS_REGEX, '');
}

// ---------------------------------------------------------------------------
// Assinatura da Sants: frase carinhosa que acompanha alguns comandos
// (música, figurinha, download...), do jeitinho que o mestre pediu.
// ---------------------------------------------------------------------------
export const FRASES_ASSINATURA = [
  '💜 Eu fui criada com muito carinho e esforço pelo meu mestre.',
  '👻 A Sants Bot nunca te deixa na mão — fui pensada para ajudar vocês.',
  '✨ Meu mestre me fez com carinho para cuidar deste grupo.',
  '🏮 Pode contar comigo: a Sants sempre aparece para ajudar.',
  '💜 Cada comando meu tem um pedacinho do esforço do meu mestre.',
  '👻 Fui criada para ajudar vocês — e faço isso com alegria!',
];

export function assinaturaSants(aleatorio = Math.random) {
  return FRASES_ASSINATURA[Math.floor(aleatorio() * FRASES_ASSINATURA.length)];
}

// ---------------------------------------------------------------------------
// Menu Jogos — todos os jogos da Sants num lugar só.
// ---------------------------------------------------------------------------
export function textoMenuJogos(dono, prefixo = '!') {
  return comPrefixo([
    ...cabecalhoMenu('🎮 𝐌𝐄𝐍𝐔 𝐃𝐄 𝐉𝐎𝐆𝐎𝐒 🎮', dono),
    ...secaoMenu('🏮 𝐒𝐀𝐋𝐀𝐒 𝐃𝐄 𝐆𝐑𝐔𝐏𝐎', [
      '┃ ⌁ !amongus',
      '┃   ↳ 🚀 Among Us: 5-10 jogadores, NPCs completam, sala cheia = 2 impostores',
      '┃',
      '┃ ⌁ !lobisomem',
      '┃   ↳ 🐺 Cidade Dorme: lobisomens, vidente, médico e aldeões',
      '┃',
      '┃ ⌁ !uno',
      '┃   ↳ 🃏 Uno: cartas na mão pelo PV, mesa no grupo',
      '┃   ↳ !jogar <nº> · !pegar · !mao',
      '┃',
      '┃ ⌁ !round6',
      '┃   ↳ 🦑 Round 6: Batatinha Frita, Ponte de Vidro e Bolinhas — pote de 5.000',
      '┃',
      '┃ ⌁ !arena',
      '┃   ↳ 🏟️ Torneio PvP Arena: até 10 pessoas, chaveamento 1v1 até a final, luta manual com botões, campeão leva 100.000 moedas (1x/dia)',
      '┃',
      '┃ ⌁ !royale',
      '┃   ↳ ⚔️ Battle Royale da Anomalia: último vivo vence',
      '┃',
      '┃ ⌁ !corrida',
      '┃   ↳ 🐾 Corrida de Pets: seu pet da anomalia correndo',
      '┃',
      '┃ ⌁ !desastre',
      '┃   ↳ 🌪️ Desastre Natural: escolha o esconderijo certo, último vivo leva 3.000',
      '┃',
      '┃ ⌁ !esconde',
      '┃   ↳ 🙈 Esconde-Esconde: um procura, os outros se escondem',
      '┃',
      '┃ ⌁ !encadeada',
      '┃   ↳ 🔗 Palavra Encadeada: última letra vira a próxima',
      '┃',
      '┃ ⌁ !espiao',
      '┃   ↳ 🕵️ Espião: um não sabe o lugar secreto, descubra quem é',
      '┃',
      '┃ ⌁ !zumbi',
      '┃   ↳ 🧟 Sobrevivência Zumbi: defenda a base por 10 ondas',
      '┃',
      '┃ ⌁ !poker',
      '┃   ↳ 🂡 Poker: mesa com NPCs, entrada 500, pote pra quem tiver a melhor mão',
      '┃',
      '┃ ⌁ !emoji',
      '┃   ↳ 🎬 Quiz de Emoji: adivinhe o filme pelos emojis',
      '┃',
      '┃ ⌁ !provavel @pessoa',
      '┃   ↳ 🗳️ Quem é Mais Provável: o grupo vota',
      '┃',
      '┃ ⌁ !leilao',
      '┃   ↳ 🔨 Leilão: 5 rodadas a cada 7 dias, itens exclusivos raros, maior lance leva (!leilao itens)',
      '┃',
      '┃ ⌁ !entrar / !iniciar / !votar',
      '┃   ↳ Entrar na sala, começar a partida e votar',
      '┃ ⌁ !addharu',
      '┃   ↳ 🌑 Coloca o Haru em qualquer sala aberta',
    ]),
    ...secaoMenu('⚔️ 𝐃𝐔𝐄𝐋𝐎𝐒 𝟏𝐯𝟏', [
      '┃ ⌁ !buckshot [@pessoa]',
      '┃   ↳ 🔫 Buckshot Roulette: itens, serra e algemas',
      '┃',
      '┃ ⌁ !salgadinho [@pessoa]',
      '┃   ↳ 🍟 Salgadinhos com Bomba: 3 bombas escondidas, 3 corações',
      '┃',
      '┃ ⌁ !dividir [@pessoa]',
      '┃   ↳ 💸 Dividir ou Ficar: 500 a 1 milhão, escolha secreta, sequência 🔥',
      '┃',
      '┃ ⌁ !naval [@pessoa]',
      '┃   ↳ 🚢 Batalha Naval: afunde a frota inimiga',
      '┃',
      '┃ ⌁ !penaltis [@pessoa]',
      '┃   ↳ ⚽ Pênaltis: chute e defesa secretos, melhor de 5',
      '┃',
      '┃ ⌁ !batalhapet [@pessoa|sants|haru]',
      '┃   ↳ 🐾 Batalha de Pets: seus 3 pets em uso contra os 3 do oponente',
      '┃ 🌑 Contra o Haru: !buckshot haru · !dividir haru · !naval haru · !penaltis haru · !batalhapet haru',
    ]),
    ...secaoMenu('🚪 𝐒𝐎𝐋𝐎 𝐄 𝐌𝐈𝐒𝐓É𝐑𝐈𝐎', [
      '┃ ⌁ !doors',
      '┃   ↳ 🏨 Doors: 50 portas, entidades e a porta falsa Dupe',
      '┃',
      '┃ ⌁ !detetive',
      '┃   ↳ 🕵️ Quem matou? !interrogar <nº> e !acusar <nº>',
      '┃',
      '┃ ⌁ !milhao',
      '┃   ↳ 💰 Quiz do Milhão: 10 perguntas, até 30.000 moedas',
      '┃',
      '┃ ⌁ !termo <palavra>',
      '┃   ↳ 🏮 Termo da Lanterna: palavra de 5 letras do dia',
      '┃',
      '┃ ⌁ !21 <aposta>',
      '┃   ↳ 🃏 Blackjack contra a Sants',
      '┃',
      '┃ ⌁ !granny',
      '┃   ↳ 👵 Granny: 5 dias pra achar os itens e fugir da casa dela',
      '┃',
      '┃ ⌁ !minado',
      '┃   ↳ 💣 Campo Minado: revele tudo sem explodir',
      '┃',
      '┃ ⌁ !torre',
      '┃   ↳ 🗼 Torre do Inferno: 30 andares, um caminho é armadilha',
      '┃',
      '┃ ⌁ !fazenda',
      '┃   ↳ 🌾 Fazendinha: plante, espere crescer e colha',
    ]),
    ...secaoMenu('👻 𝐂𝐋Á𝐒𝐒𝐈𝐂𝐎𝐒 𝐃𝐀 𝐒𝐀𝐍𝐓𝐒', [
      '┃ ⌁ !anomalia',
      '┃   ↳ 🌀 O jogo principal: labirinto, enigma, chefe e lendárias',
      '┃ ⌁ !menuanomalia',
      '┃   ↳ Tudo da anomalia: classes, loja, pets e ranks',
      '┃',
      '┃ ⌁ !choices',
      '┃   ↳ 📖 Histórias de terror: suas escolhas decidem tudo',
      '┃',
      '┃ ⌁ !akinator',
      '┃   ↳ 🔮 Pensa num personagem que ela adivinha',
      '┃',
      '┃ ⌁ !trabalhar',
      '┃   ↳ 👁️ Turno de vigia: 5-10 ondas, pessoa ou anomalia?',
      '┃',
      '┃ ⌁ !velha / !forca / !adivinhar / !jokenpo',
      '┃   ↳ Jogos rápidos contra a Sants',
      '┃ ⌁ !adedonha / !quiz / !pvp @pessoa',
      '┃   ↳ Adedonha, quiz de anime e duelo PvP épico rodada a rodada (vencedor leva 50.000 moedas, até 3 prêmios/dia)',
    ]),
    ...secaoMenu('🎨 𝐒𝐊𝐈𝐍𝐒 𝐃𝐎𝐒 𝐉𝐎𝐆𝐎𝐒', [
      '┃ 🎨 Todo jogo tem skin própria pra comprar e equipar:',
      '┃   ↳ !uno skins · !buckshot skins · !amongus skins',
      '┃   ↳ !lobisomem skins · !royale skins · !corrida skins',
      '┃   ↳ !doors skins · !round6 skins · !desastre skins',
      '┃   ↳ !esconde skins · !naval skins · !penaltis skins',
      '┃   ↳ !termo skins · !milhao skins · !detetive skins',
      '┃   ↳ !salgadinho skins · !21 skins · !encadeada skins',
      '┃   ↳ !granny skins · !espiao skins · !poker skins · !zumbi skins',
      '┃   ↳ !minado skins · !torre skins · !fazenda skins',
    ]),
    ...rodapeMenu(),
  ].join('\n'), prefixo);
}
