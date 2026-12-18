// Plugins locais da Sants (compatíveis com a ideia Atlas-MD/Ali-MD).
// Registro fechado e versionado: sem eval, sem URL, sem código remoto.

const FATOS = [
  'As lanternas antigas usavam óleo de baleia, não eletricidade — a Sants aprova a iluminação dramática.',
  'Polvos têm três corações. Mesmo assim, nenhum deles aguenta um grupo de WhatsApp às 3 da manhã.',
  'A Lua se afasta da Terra alguns centímetros por ano. Até ela sabe quando é hora de sair do grupo.',
  'Bananas são berries na botânica, mas morangos não são. A natureza também gosta de plot twist.',
  'O som não se propaga no vácuo. Por isso fantasmas precisam de WhatsApp para fofocar.',
  'Abelhas conseguem reconhecer rostos humanos. Nem elas esquecem quem mexeu no mel.',
  'O coração de uma baleia-azul pode pesar tanto quanto um carro pequeno.',
  'Existem mais árvores na Terra do que estrelas na Via Láctea, segundo estimativas científicas.',
  'O mel bem guardado pode durar milhares de anos sem estragar.',
  'Lontras dão as mãos enquanto dormem para não se afastarem na água.',
  'Um dia em Vênus dura mais que um ano em Vênus.',
  'As impressões digitais dos coalas são tão parecidas com as humanas que podem confundir análises.',
  'O cérebro humano gera eletricidade suficiente para acender uma lâmpada fraca.',
  'Pinguins têm joelhos — eles só ficam escondidos dentro do corpo.',
  'A Torre Eiffel pode ficar alguns centímetros mais alta no verão por causa da dilatação do ferro.',
  'Polvos têm sangue azul porque usam cobre para transportar oxigênio.',
  'As vacas têm melhores amigas e ficam estressadas quando são separadas delas.',
  'O deserto do Saara já foi uma região verde com rios e lagos.',
  'Um raio pode ser várias vezes mais quente que a superfície do Sol.',
  'As formigas não têm pulmões; elas respiram por pequenos orifícios no corpo.',
  'A água quente pode congelar mais rápido que a água fria em certas condições — é o efeito Mpemba.',
  'O olho de uma avestruz é maior que o cérebro dela.',
  'Existem fungos que brilham no escuro naturalmente.',
  'O Monte Everest cresce alguns milímetros por ano por causa do movimento das placas tectônicas.',
  'As borboletas sentem o gosto com os pés.',
  'Um grupo de flamingos é chamado de flamboyance em inglês — nome digno de entrada dramática.',
  'O primeiro relógio despertador mecânico só tocava às 4 da manhã.',
  'As nuvens podem pesar centenas de toneladas, mesmo parecendo algodão.',
  'O tubarão-da-Groenlândia pode viver por séculos.',
  'A língua de uma baleia-azul pode pesar tanto quanto um elefante.',
  'As aranhas podem produzir seda mais resistente, em proporção, que o aço.',
  'O Japão tem mais de 14 mil ilhas mapeadas.',
  'As girafas têm o mesmo número de vértebras no pescoço que os humanos: sete.',
  'O som de um trovão nasce do ar aquecido e expandido pelo raio.',
  'As sementes de maçã contêm compostos que podem liberar cianeto, mas em quantidade mínima no consumo comum.',
  'O planeta Saturno é tão pouco denso que flutuaria em uma banheira gigante, se ela existisse.',
  'As corujas não conseguem mover os olhos nas órbitas; por isso giram tanto a cabeça.',
  'Um caracol pode dormir por anos em condições extremas.',
  'As impressões da língua também são únicas em cada pessoa.',
  'O bambu pode crescer dezenas de centímetros em um único dia.',
  'As estrelas-do-mar não têm cérebro nem sangue.',
  'A Antártida é o maior deserto do mundo, mesmo coberta de gelo.',
  'O coração de um camarão fica na cabeça.',
  'As zebras são pretas com listras brancas, segundo a pigmentação da pele.',
  'Um polvo pode passar por qualquer abertura maior que seu bico.',
  'As folhas de chá, café e cacau contêm cafeína naturalmente.',
  'O vidro é reciclável infinitas vezes sem perder qualidade.',
  'As tartarugas marinhas voltam à praia onde nasceram para pôr ovos.',
];

const VERDADES = [
  'Qual foi a coisa mais aleatória que você já fez por impulso?',
  'Qual música você sabe cantar inteira, mas finge que não?',
  'Qual foi o maior mico que você já pagou em um grupo?',
  'Se pudesse morar em um universo de anime, qual escolheria?',
  'Qual comida você defenderia mesmo sabendo que ninguém concorda?',
  'Qual foi a última mentirinha boba que você contou?',
  'Qual talento inútil você tem e do qual se orgulha?',
  'Qual foi a compra mais sem sentido que você já fez?',
  'Que personagem fictício você seria em uma semana de caos?',
  'Qual é o seu maior medo bobo?',
  'Qual foi a mensagem que você apagou porque bateu vergonha?',
  'Se sua vida tivesse trilha sonora hoje, qual música tocaria?',
  'Qual comida você nunca admitiu que odeia?',
  'Qual foi o apelido mais estranho que já te deram?',
  'Que superpoder você usaria só para preguiça?',
  'Qual foi a coisa mais infantil que você fez recentemente?',
  'Qual filme você assiste repetido e nunca enjoa?',
  'Se pudesse apagar uma memória constrangedora, qual seria?',
  'Qual é a sua mania mais difícil de explicar?',
  'Quem do grupo sobreviveria mais tempo num filme de terror?',
  'Qual foi o pior conselho que você já seguiu?',
  'Que lugar você quer conhecer, mas morre de medo de ir?',
  'Qual foi a maior coincidência da sua vida?',
  'Se ganhasse um dia sem consequências, o que faria primeiro?',
  'Qual é a sua opinião impopular sobre comida?',
  'Que objeto você guarda sem nenhuma utilidade?',
  'Qual foi a última vez que você chorou de rir?',
  'Se fosse um vilão, qual seria seu plano ridículo?',
  'Qual habilidade você queria aprender do nada?',
  'Qual foi a frase mais vergonhosa que você já mandou para a pessoa errada?',
  'Que animal combina com sua personalidade e por quê?',
  'Qual é o seu maior arrependimento de compra?',
  'Se pudesse jantar com qualquer personagem, quem seria?',
  'Qual foi a noite mais aleatória da sua vida?',
  'Que regra boba você quebraria sem pensar duas vezes?',
  'Qual é a sua maior vergonha musical?',
  'Se sua mochila falasse, o que ela contaria de você?',
  'Qual foi o sonho mais estranho que você lembra?',
  'Que coisa todo mundo ama e você acha superestimada?',
  'Qual foi a maior vergonha que você passou em público?',
  'Se pudesse trocar de vida por um dia com alguém do grupo, quem seria?',
  'Qual é o seu plano secreto para ficar rico?',
  'Que comida você comeria todo dia sem enjoar?',
  'Qual foi a desculpa mais criativa que você já inventou?',
  'Se fosse um fantasma, quem você assombraria primeiro?',
  'Qual é a sua maior fraqueza em jogos?',
  'Que frase você fala tanto que virou seu bordão?',
  'Qual foi a coisa mais corajosa que você já fez?',
];

const DESAFIOS = [
  'Mande um áudio dizendo “a lanterninha da Sants ilumina tudo” com voz de narrador de trailer.',
  'Descreva seu dia usando apenas três emojis e deixe o grupo adivinhar.',
  'Marque alguém e faça um elogio sincero — sem fugir pela janela.',
  'Escreva uma frase dramática como se estivesse em uma batalha contra um fantasma.',
  'Troque sua foto de perfil por uma imagem engraçada por 5 minutos, se quiser.',
  'Imite um personagem de anime só por texto e deixe o grupo adivinhar.',
  'Conte uma piada tão ruim que ela vire lendária no grupo.',
  'Mande uma foto de um objeto perto de você e invente uma história para ele.',
  'Escreva um poema de quatro versos sobre o grupo.',
  'Fale como um vilão de desenho animado nas próximas três mensagens.',
  'Desenhe qualquer coisa em 30 segundos e mande a foto.',
  'Cante o refrão de uma música em áudio, do seu jeito.',
  'Invente um nome de banda usando a última coisa que você comeu.',
  'Faça uma previsão dramática para o dia de alguém do grupo.',
  'Escreva uma carta de amor para uma comida.',
  'Imite o som de um animal em áudio e deixe o grupo adivinhar.',
  'Crie um slogan para vender uma pedra comum.',
  'Conte uma história de terror em exatamente três frases.',
  'Faça um elogio exagerado para a pessoa que falou por último.',
  'Descreva você mesmo como se fosse um personagem de RPG.',
  'Invente uma dança e descreva os passos para o grupo.',
  'Mande um áudio sussurrando um segredo inventado.',
  'Escolha uma palavra e use ela em toda frase por cinco mensagens.',
  'Faça uma propaganda de 15 segundos de um objeto aleatório.',
  'Escreva o título de um filme sobre sua vida.',
  'Imite um narrador de futebol comentando alguém digitando.',
  'Crie um feitiço bobo e explique o efeito dele.',
  'Desenhe o grupo como se fosse uma equipe de heróis, só com emojis.',
  'Conte uma verdade absurda sobre você e deixe o grupo decidir se é real.',
  'Faça uma lista de três coisas que você levaria para uma ilha deserta.',
  'Escreva uma mensagem como se fosse um robô aprendendo sentimentos.',
  'Invente um feriado e explique como ele é comemorado.',
  'Mande um áudio rindo como um vilão de anime.',
  'Descreva um sanduíche impossível e dê um nome para ele.',
  'Faça uma rima com o nome de alguém do grupo.',
  'Conte o que você faria se acordasse com superpoderes amanhã.',
  'Escreva uma placa de aviso para a sua própria personalidade.',
  'Imite uma apresentadora de jornal anunciando uma notícia boba do grupo.',
  'Crie um monstro novo e diga qual é a fraqueza dele.',
  'Faça um desenho usando só caracteres do teclado.',
  'Escolha uma música e troque uma palavra do refrão por “lanterna”.',
  'Mande uma foto da sua cara de sono, se quiser, ou descreva ela.',
  'Invente uma regra nova para o grupo e defenda ela por um minuto.',
  'Escreva um bilhete dramático de despedida para o seu travesseiro.',
  'Faça uma imitação de alguém famoso só com emojis.',
  'Conte uma história usando as palavras fantasma, bolo e celular.',
  'Descreva o grupo como se fosse o elenco de um reality show.',
  'Crie um nome de ataque especial para você e grite ele em áudio ou texto.',
];

const CATEGORIAS = { fatos: FATOS, verdades: VERDADES, desafios: DESAFIOS };
const MAX_CHATS_HISTORICO = 300;

export const PLUGINS_SANTS = Object.freeze([
  {
    nome: 'brincadeiras-seguras',
    comandos: ['fact', 'fato', 'coinflip', 'truth', 'verdadeplugin', 'dare'],
    descricao: 'Fatos, cara ou coroa, verdade ou desafio sem repetição rápida',
  },
  {
    nome: 'grupo-utilidades',
    comandos: ['admins', 'gclink', 'id'],
    descricao: 'Administradores, link protegido e identificação segura',
  },
]);

// #moeda e #desafio já existiam na Sants e continuam nos handlers antigos;
// o plugin não rouba esses comandos nem muda prêmio/bônus de casal deles.
export const COMANDOS_PLUGIN_EXISTENTES = Object.freeze(['moeda', 'desafio']);
export const COMANDOS_PLUGIN_SANTS = new Set(PLUGINS_SANTS.flatMap((p) => p.comandos));

export function listarPluginsSants(prefixo = '#') {
  return [
    '🧩 *PLUGINS LOCAIS DA SANTS* 🏮',
    '',
    ...PLUGINS_SANTS.map((p) => `• *${p.nome}* — ${p.descricao}\n  ${p.comandos.map((c) => `${prefixo}${c}`).join(' · ')}`),
    '',
    `🎲 Já existiam e continuam iguais: ${COMANDOS_PLUGIN_EXISTENTES.map((c) => `${prefixo}${c}`).join(' · ')}`,
    '🔒 Registro fechado e versionado. Sem código remoto, sem eval.',
    '🛡️ Link do grupo só para dono/subdona/admin; ID cru só para dono/subdona.',
  ].join('\n');
}

function embaralhar(indices, aleatorio) {
  const fila = [...indices];
  for (let i = fila.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [fila[i], fila[j]] = [fila[j], fila[i]];
  }
  return fila;
}

// Baralho por chat+categoria: só repete depois de esgotar a lista inteira.
// Ao reembaralhar, o primeiro item nunca é igual ao último servido.
export function sortearSemRepetir(categoria, contexto = {}) {
  const lista = CATEGORIAS[categoria];
  if (!lista?.length) return '';
  const aleatorio = typeof contexto.aleatorio === 'function' ? contexto.aleatorio : Math.random;
  const historico = contexto.historico && typeof contexto.historico === 'object'
    ? contexto.historico
    : null;
  if (!historico) return lista[Math.floor(aleatorio() * lista.length)];

  const chaveChat = String(contexto.chatId || 'privado');
  if (!historico[chaveChat] || typeof historico[chaveChat] !== 'object') historico[chaveChat] = {};
  const estadoChat = historico[chaveChat];
  let estado = estadoChat[categoria];
  if (!estado || typeof estado !== 'object' || !Array.isArray(estado.fila)) {
    estado = { fila: [], ultimo: -1, atualizadoEm: 0 };
    estadoChat[categoria] = estado;
  }
  estado.fila = [...new Set(estado.fila.filter((i) => Number.isInteger(i) && i >= 0 && i < lista.length))];
  if (!estado.fila.length) {
    estado.fila = embaralhar(lista.map((_, i) => i), aleatorio);
    if (estado.fila.length > 1 && estado.fila[0] === estado.ultimo) {
      [estado.fila[0], estado.fila[1]] = [estado.fila[1], estado.fila[0]];
    }
  }
  const indice = estado.fila.shift();
  estado.ultimo = indice;
  estado.atualizadoEm = Date.now();

  const chats = Object.entries(historico);
  if (chats.length > MAX_CHATS_HISTORICO) {
    chats
      .sort((a, b) => Math.max(...Object.values(a[1] || {}).map((e) => e?.atualizadoEm || 0), 0)
        - Math.max(...Object.values(b[1] || {}).map((e) => e?.atualizadoEm || 0), 0))
      .slice(0, chats.length - MAX_CHATS_HISTORICO)
      .forEach(([chat]) => { if (chat !== chaveChat) delete historico[chat]; });
  }
  contexto.aoAtualizarHistorico?.();
  return lista[indice];
}

const idsParticipante = (p) => {
  if (!p) return [];
  if (typeof p === 'string') return [p];
  return [p.id, p.lid, p.phoneNumber, p.pn].filter(Boolean).map(String);
};
const ehAdminParticipante = (p) => p?.admin === 'admin' || p?.admin === 'superadmin' || p?.admin === true;
const numeroTelefone = (jid) => {
  const texto = String(jid || '');
  return texto.endsWith('@s.whatsapp.net') ? texto.split('@')[0].replace(/\D/g, '') : '';
};
const mascararNumero = (numero) => (numero.length > 4 ? `${'•'.repeat(Math.max(3, numero.length - 4))}${numero.slice(-4)}` : '••••');

async function metaDoGrupo(contexto) {
  if (typeof contexto.obterMetaGrupo === 'function') return contexto.obterMetaGrupo();
  return contexto.sock.groupMetadata(contexto.chatId);
}

export async function executarPluginSants(comando, args, contexto = {}) {
  if (!COMANDOS_PLUGIN_SANTS.has(comando)) return false;
  const {
    responder, sock, chatId, remetente, remetenteAlt, ehGrupoMsg, PREFIXO = '#',
    souDonoOuSub = false, brincadeirasAtivas = true,
  } = contexto;
  const idsRemetente = [remetente, remetenteAlt].filter(Boolean).map(String);
  const nome = contexto.msg?.pushName || 'mortal';
  const brincadeira = ['fact', 'fato', 'coinflip', 'truth', 'verdadeplugin', 'dare'].includes(comando);
  if (brincadeira && !brincadeirasAtivas) {
    await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
    return true;
  }

  if (comando === 'fact' || comando === 'fato') {
    const fato = sortearSemRepetir('fatos', contexto);
    await responder(`🧠🏮 *FATO DA LANTERNINHA*\n\n${fato}\n\nUse ${PREFIXO}fact de novo para outro — sem repetir até esgotar a lista.`);
    return true;
  }
  if (comando === 'coinflip') {
    const cara = (typeof contexto.aleatorio === 'function' ? contexto.aleatorio() : Math.random()) < 0.5;
    await responder(`🪙 *CARA OU COROA*\n\nA lanterninha girou... caiu em *${cara ? 'CARA' : 'COROA'}*! ${cara ? '👻' : '🏮'}`);
    return true;
  }
  if (comando === 'truth' || comando === 'verdadeplugin') {
    await responder(`🕯️ *VERDADE DA SANTS*\n\n${sortearSemRepetir('verdades', contexto)}\n\nResponde sem invocar o fantasma da vergonha.`);
    return true;
  }
  if (comando === 'dare') {
    await responder(`🔥 *DESAFIO DA LANTERNINHA*\n\n${sortearSemRepetir('desafios', contexto)}\n\nSe aceitar, marca a Sants depois. 👻`);
    return true;
  }
  if (comando === 'id') {
    if (souDonoOuSub) {
      await responder([
        '🪪 *IDENTIFICADORES*',
        '',
        `• Remetente: *${remetente || 'desconhecido'}*`,
        ...(remetenteAlt ? [`• Alternativo: *${remetenteAlt}*`] : []),
        `• Chat: *${chatId}*`,
      ].join('\n'));
      return true;
    }
    const numero = idsRemetente.map(numeroTelefone).find(Boolean);
    await responder([
      '🪪 *SEU IDENTIFICADOR*',
      '',
      numero ? `• Número: *${mascararNumero(numero)}*` : '• Número: *oculto pelo WhatsApp*',
      `• Conversa: *${ehGrupoMsg ? 'grupo' : 'privado'}*`,
      '',
      '🔒 ID/LID cru só aparece para dono/subdona.',
    ].join('\n'));
    return true;
  }

  if (!ehGrupoMsg) {
    await responder('👥 Esse plugin só funciona dentro de um grupo, mortal.');
    return true;
  }

  if (comando === 'admins') {
    let meta;
    try { meta = await metaDoGrupo(contexto); } catch { meta = null; }
    const admins = (meta?.participants || []).filter(ehAdminParticipante);
    if (!admins.length) {
      await responder('👥 Não consegui encontrar os admins agora. A lanterninha ficou míope.');
      return true;
    }
    const mentions = [];
    const linhas = admins.map((participante) => {
      const ids = idsParticipante(participante);
      const jidTelefone = ids.find((id) => numeroTelefone(id));
      const jidMencao = jidTelefone || ids[0];
      if (jidMencao) mentions.push(jidMencao);
      const nomeSalvo = ids.map((id) => contexto.resolverNome?.(id)).find(Boolean)
        || participante.name || participante.notify || participante.pushName;
      if (nomeSalvo) return `• ${String(nomeSalvo).slice(0, 60)}${jidTelefone ? ` (@${numeroTelefone(jidTelefone)})` : ''}`;
      return jidTelefone ? `• @${numeroTelefone(jidTelefone)}` : '• Admin do grupo';
    });
    await responder(`👑 *ADMINS DE ${meta.subject || 'este grupo'}*\n\n${linhas.join('\n')}`, { mentions });
    return true;
  }

  if (comando === 'gclink') {
    let autorizado = !!souDonoOuSub;
    if (!autorizado) {
      let meta = null;
      try { meta = await metaDoGrupo(contexto); } catch {}
      autorizado = (meta?.participants || []).some((participante) => ehAdminParticipante(participante)
        && idsParticipante(participante).some((id) => idsRemetente.includes(id)));
    }
    if (!autorizado) {
      await responder('🔒 O link do grupo só é entregue para dono/subdona ou admin do grupo.');
      return true;
    }
    try {
      const codigo = await sock.groupInviteCode(chatId);
      await responder(`🔗 *LINK DO GRUPO*\n\nhttps://chat.whatsapp.com/${codigo}`);
    } catch {
      await responder(`🔗 Não consegui pegar o link. Preciso ser admin do grupo, ${nome}.`);
    }
    return true;
  }
  return false;
}

export const __teste = { FATOS, VERDADES, DESAFIOS, CATEGORIAS };
