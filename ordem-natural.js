// Ordem natural (29/12): dono/subdona falando normal executa de verdade.
// Só mapeia pra comando que já existe; não inventa nada.
function norm(s) {
  return String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/^@\d+\s*/, '').replace(/^sants[,!]?\s+/, '')
    .replace(/^(por favor|pfv|pf|quero que( voce| vc)?|pode|consegue|faz favor( de)?|manda ela|faz ela)\s+/, '');
}
// Todas as proteções anti-* que existem nela (configGrupo/handlers do index).
// antigp = antilinkgp: barra link de convite de grupo.
const PROTECOES = {
  'anti link': 'antilink', antilink: 'antilink',
  'anti link 2': 'antilink2', antilink2: 'antilink2', 'anti link dois': 'antilink2',
  antigp: 'antilinkgp', 'anti gp': 'antilinkgp', antigrupo: 'antilinkgp', 'anti grupo': 'antilinkgp',
  antilinkgp: 'antilinkgp', 'anti link gp': 'antilinkgp', 'anti link grupo': 'antilinkgp', 'anti link de grupo': 'antilinkgp',
  'anti spam': 'antispam', antispam: 'antispam',
  'anti fake': 'antifake', antifake: 'antifake',
  'anti trava': 'antitrava', antitrava: 'antitrava',
  'anti roubo': 'antiroubo', antiroubo: 'antiroubo',
  'anti delete': 'antidelete', antidelete: 'antidelete', 'anti apagada': 'antidelete', 'anti apagar': 'antidelete',
  'anti palavrao': 'antipalavrao', antipalavrao: 'antipalavrao', 'anti palavra': 'antipalavrao', antipalavra: 'antipalavrao',
  'anti xingamento': 'antipalavrao', antixingamento: 'antipalavrao',
  'anti fantasma': 'antifantasma', antifantasma: 'antifantasma',
  'anti pay': 'antipay', antipay: 'antipay', 'anti pagamento': 'antipay',
  'anti video': 'antivideo', antivideo: 'antivideo',
  'anti imagem': 'antiimg', antiimagem: 'antiimg', antiimg: 'antiimg', 'anti foto': 'antiimg', antifoto: 'antiimg',
  'anti audio': 'antiaudio', antiaudio: 'antiaudio',
  'anti documento': 'antidoc', antidocumento: 'antidoc', antidoc: 'antidoc', 'anti doc': 'antidoc',
  'anti contato': 'antictt', anticontato: 'antictt', antictt: 'antictt', 'anti telefone': 'antictt', antitelefone: 'antictt',
  'anti figurinha': 'antisticker', antifigurinha: 'antisticker', 'anti sticker': 'antisticker', antisticker: 'antisticker',
  'anti catalogo': 'anticatalogo', anticatalogo: 'anticatalogo',
  'anti localizacao': 'antiloc', antilocalizacao: 'antiloc', antiloc: 'antiloc', 'anti loc': 'antiloc',
  'anti status': 'antistatus', antistatus: 'antistatus',
  'anti notas': 'antinotas', antinotas: 'antinotas', 'anti enquete': 'antinotas', antienquete: 'antinotas',
  'anti ligar': 'antiligar', antiligar: 'antiligar', 'anti ligacao': 'antiligar', 'anti chamada': 'antiligar', antichamada: 'antiligar',
  'anti pv': 'antipv', antipv: 'antipv', 'anti privado': 'antipv',
  'boas vindas': 'welcome', welcome: 'welcome', 'bem vindo': 'welcome',
  despedida: 'despedida', saida: 'despedida',
};
const SUBJUNTIVO = { feche: 'fecha', abra: 'abre', promova: 'promove', rebaixe: 'rebaixa', expulse: 'expulsa', bana: 'bane', mute: 'muta', desmute: 'desmuta', ligue: 'liga', desligue: 'desliga', ative: 'ativa', desative: 'desativa', toque: 'toca', coloque: 'coloca', apague: 'apaga', limpe: 'limpa', exclua: 'exclui', delete: 'deleta', mande: 'manda', faca: 'faz', marque: 'marca', revele: 'revela', leia: 'le', chame: 'chama', mostre: 'mostra', envie: 'envia', advirta: 'adverte', reinicie: 'reinicia', atualize: 'atualiza', desligue: 'desliga', jogue: 'joga', fale: 'fala', diga: 'diz' };
function ordemNatural(texto, opcoes = {}) {
  let t = norm(texto);
  const primeira = t.split(/\s+/)[0];
  if (SUBJUNTIVO[primeira]) t = SUBJUNTIVO[primeira] + t.slice(primeira.length);
  if (!t || t.startsWith('#') || t.startsWith('!')) return null;
  // Citar mensagem da Sants = chamar ela, igual @Sants ou falar o nome.
  const chamou = !!opcoes.citouSants || /^\s*(@\d+|sants\b)/i.test(String(texto || ''));
  const ordem = (comando, args = []) => ({ comando, args, partes: [comando, ...args], natural: true, ordemNatural: true });
  // Apagar mensagem: citando ou marcando a pessoa. Vale com ou sem "Sants"
  // no começo quando a frase é ordem clara ("apaga isso", "apaga a msg dele").
  if (/^(apaga|apagar|exclui|excluir|deleta|deletar|remove|remover)\s+(essa\s+|a\s+|as\s+)?(mensagem|msg|mensagens)\b/.test(t)
    || /^(apaga|exclui|deleta)\s+(isso|essa|ai|aí)\b/.test(t)
    || /^(apaga|apagar|exclui|deleta)\s+(a\s+)?(mensagem|msg)\s+(dele|dela|do|da|desse|dessa)\b/.test(t)) return ordem('delete', ['natural']);
  // Revelar invisível: citando a mensagem (de qualquer pessoa) e
  // perguntando o que tem nela, ela mostra o texto limpo. Ela
  // enxerga caractere invisível sim (antifantasma/antitrava).
  if ((opcoes.citouMensagem || chamou) && (
    /^(revela|revelar|mostra|mostrar|le|ler|traduz|traduzir)\s+(essa\s+|a\s+|o\s+)?(mensagem|msg|isso|essa|ai|texto escondido|escondido|invisivel)\b/.test(t)
    || /^(o que|oq|que)\s+((ele|ela|esse|essa)\s+)?(tem|ta|tava|esta|escreveu|mandou|disse)\b.*(ai|aqui|nessa|nesta|nesse|escondido|invisivel|mensagem|msg)?\b/.test(t) && /(ai|aqui|nessa|nesta|nesse|escondido|invisivel|mensagem|msg|ele|ela|esse|essa)/.test(t)
    || /^(revela|mostra|o que|oq)\b.*(escondido|invisivel)/.test(t)
  )) return ordem('revelar');
  if (!chamou && !/^(limpa|limpar|fecha|abre|promove|rebaixa|expulsa|bane|muta|desmuta|silencia|liga|desliga|ativa|desativa|manda|faz|toca|coloca|marca|chama|mostra|adverte|reinicia|atualiza|joga|troca|muda|lista|quantos|quem|fala|falar|diz|dizer)\b/.test(t)) return null;
  let m;
  // Quem é a dona/o dono DESTE grupo de verdade: responde o definido
  // (#donogrupo) ou o criador, marcando a pessoa. Não é conversa.
  if ((m = t.match(/^(?:(?:fala|falar|diz|dizer|mostra|mostrar|conta|contar|responde|responder)\s+)?(?:(?:quem|qm)\s+(?:e\s+)?)?(?:o\s+|a\s+)?(dono|dona|chefao|chefona)(?:\s+(?:do|desse|deste|nesse|neste)\s+(?:grupo|gp|chat))?(?:\s+@\d+)*\s*[.!?]*$/))
    || (m = t.match(/^(?:o\s+|a\s+)?(dono|dona|chefao|chefona)\s+(?:do|desse|deste|nesse|neste)\s+(?:grupo|gp|chat)\s+e\s+(?:quem|qm)(?:\s+@\d+)*\s*[.!?]*$/))) {
    return ordem('quemdonogrupo', [/dona|chefona/.test(m[1]) ? 'f' : 'm']);
  }
  if (/^(?:(?:fala|falar|diz|dizer|mostra|mostrar|conta|contar)\s+)?(?:quem|qm)\s+(?:e\s+que\s+|e\s+)?(?:manda|comanda)(?:\s+de\s+verdade)?\s+(?:aqui|nesse\s+grupo|neste\s+grupo|no\s+grupo|nesse\s+gp|neste\s+gp)\b/.test(t)) {
    return ordem('quemdonogrupo');
  }
  // Limpar = texto invisivel do #limpar (empurra a tela), NUNCA apagar mensagem.
  if (/^(limpa|limpar)\s+(o\s+)?(grupo|gp|chat)\b/.test(t)) return ordem('limpar');
  if (/^(fecha|fechar|tranca|trancar)\s+(o\s+)?(grupo|gp)\b/.test(t)) return ordem('fechargp');
  if (/^(abre|abrir|destranca|libera)\s+(o\s+)?(grupo|gp)\b/.test(t)) return ordem('abrirgp');
  if (/^(promove|promover|da adm|dá adm|coloca de adm|torna adm)/.test(t)) return ordem('promover');
  if (/^(rebaixa|rebaixar|tira o adm|remove o adm)/.test(t)) return ordem('rebaixar');
  if (/^(expulsa|expulsar|bane|banir|remove|remover|tira|chuta)\b.*(@|ele|ela|esse|essa|do grupo)/.test(t) && !/mensagem|msg/.test(t)) return ordem('kick');
  if (/^(desmuta|desmutar|libera a voz)/.test(t)) return ordem('desmutar');
  if (/^(muta|mutar|silencia|cala)\b/.test(t)) return ordem('mutar');
  if ((m = t.match(/^(liga|ligar|ativa|ativar|desliga|desligar|desativa|desativar)\s+(?:o\s+|a\s+|os\s+|as\s+)?(.+?)[.!?]?$/))) {
    const pedido = m[2].trim().replace(/-/g, ' ').replace(/\s+/g, ' ')
      .replace(/\s+(do|no|desse|deste|nesse|neste)\s+(grupo|gp|chat)$/, '').trim();
    const chave = PROTECOES[pedido] || PROTECOES[pedido.replace(/\s+/g, '')];
    if (chave) return ordem(chave, [/^(liga|ligar|ativa|ativar)$/.test(m[1]) ? 'on' : 'off']);
  }

  // Marcar todo mundo de verdade (mentions reais no handler).
  if (/^(marca|marcar|chama|chamar|menciona|mencionar)\s+(todo mundo|todos( do grupo)?|o grupo|geral|a galera)\b/.test(t)) return ordem('marcartodos');
  if (/^(manda|mostra|abre)\s+(o\s+)?menu\b/.test(t)) return ordem('menu');
  if (/^(manda|mostra)\s+(a\s+)?(ajuda|lista de comandos|comandos)\b/.test(t)) return ordem('ajuda');
  if (/^(quem sao|quem são|lista|mostra).*(admins|adms|administradores)/.test(t)) return ordem('admins');
  if (/^(quantos membros|quantas pessoas|conta os membros)/.test(t)) return ordem('membros');
  if (/^(manda|mostra)\s+(a\s+)?foto\s+(dele|dela|do|da|de perfil)/.test(t)) return ordem('getfoto');
  if (/^(adverte|advertir|da advertencia|dá advertência)/.test(t)) return ordem('adv');
  if (/^(tira|remove|apaga)\s+(a\s+)?advertencia/.test(t)) return ordem('deladv');
  if (/^(coloca|poe|põe|bota|adiciona).*(lista negra|blacklist)/.test(t)) return ordem('blacklist');
  if (/^(tira|remove).*(lista negra|blacklist)/.test(t)) return ordem('unblacklist');
  if (/^(reinicia|reiniciar)\b/.test(t)) return ordem('reiniciar');
  if (/^(atualiza|atualizar)\b/.test(t)) return ordem('atualizar');
  if (/^(desliga|desligar)\s+(o\s+)?bot\b/.test(t)) return ordem('botoff');
  if (/^(liga|ligar)\s+(o\s+)?bot\b/.test(t)) return ordem('boton');
  if (/^(mostra|manda)\s+(o\s+)?(diagnostico|diagnóstico|status do bot|statusbot)/.test(t)) return ordem('diagnostico');
  if (/^(lista|mostra)\s+(os\s+)?grupos\b/.test(t)) return ordem('grupos');
  if (/^(joga|jogar|vamos jogar)\s+(velha|jogo da velha)/.test(t)) return ordem('velha', ['sants']);
  if (/^(joga|jogar)\s+(jokenpo|pedra papel)/.test(t)) return ordem('jokenpo', ['sants']);
  if (/^(joga|jogar)\s+forca/.test(t)) return ordem('forca', ['sants']);
  if (/^(mostra|manda)\s+(meu\s+)?(status|perfil do rpg|statusrpg)/.test(t)) return ordem('statusrpg');
  if (/^(mostra|manda)\s+(os\s+)?pontos\s+(do\s+)?casal/.test(t)) return ordem('pontoscasal');
  if (/^(interage|interagir|danca|dança)\s+(comigo|com a mae|com a mãe)/.test(t)) return ordem('interagir');
  if (/^(canta|cantar)\b/.test(t)) return ordem('cantar', t.replace(/^canta(r)?\s+/, '').split(/\s+/).filter(Boolean));
  if ((m = t.match(/^(?:manda|envia)\s+(?:um\s+)?recado\s+(?:pra|para)\s+(?:sua\s+)?(?:mae|mãe)[: ]+(.+)$/))) return ordem('recadomae', m[1].split(/\s+/));
  if ((m = t.match(/^(?:me\s+)?lembra\s+(?:de\s+)?(.+)$/))) return ordem('lembrete', m[1].split(/\s+/));
  if ((m = t.match(/^(liga|ativa|desliga|desativa)\s+(?:o\s+|a\s+)?(rpg|ia|interativa|brincadeiras|so ?adm|modo so adm)\b/))) {
    const mapa = { rpg: 'rpg', ia: 'ia', interativa: 'interativa', brincadeiras: 'brincadeiras' };
    const cmd = mapa[m[2]] || 'soadm';
    return ordem(cmd, [/^(liga|ativa)$/.test(m[1]) ? 'on' : 'off']);
  }
  if (/^(manda|envia)\s+(o\s+)?link\s+(do\s+)?grupo/.test(t)) return ordem('linkgp');
  if (/^(faz|cria|transforma).*(figurinha|sticker)/.test(t) || /^(figurinha|sticker)\s+(disso|dessa|desse|ai|aí)/.test(t)) return ordem('figurinha');
  if ((m = t.match(/^(?:toca|coloca|poe|põe|bota)\s+(?:a\s+musica\s+|a\s+música\s+|o\s+som\s+)?(.+)$/)) && m[1].trim().length > 1) {
    const args = m[1].trim().split(/\s+/);
    return ordem('play', args);
  }
  return null;
}

// Ordem executável que ela NÃO sabe mapear: nunca fingir que fez.
function ehOrdemNaoEntendida(texto, opcoes = {}) {
  const t = norm(texto);
  const chamou = !!opcoes.citouSants || /^\s*(@\d+|sants\b)/i.test(String(texto || ''));
  if (!chamou) return false;
  if (ordemNatural(texto, opcoes)) return false;
  return /^(marca|apaga|limpa|fecha|abre|promove|rebaixa|expulsa|bane|muta|desmuta|liga|desliga|ativa|desativa|manda|envia|faz|toca|coloca|tira|remove|troca|muda|adverte|reinicia|atualiza|chama|mostra|lista|joga|canta|cria|transforma|bloqueia|desbloqueia|fixa|desfixa|silencia|libera|tranca|destranca)\b/.test(t)
    && /(grupo|mensagem|msg|link|menu|admin|adm|membro|todo mundo|todos|anti|musica|música|figurinha|foto|nome|descricao|descrição|lista negra|blacklist|bot|rpg|ia|recado|lembrete|timer|velha|forca|jokenpo|casal|status|diagnostico|diagnóstico)/.test(t);
}
export { ordemNatural, ehOrdemNaoEntendida };

