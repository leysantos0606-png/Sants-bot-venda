// Ordem natural (29/12): dono/subdona falando normal executa de verdade.
// Só mapeia pra comando que já existe; não inventa nada.
function norm(s) {
  return String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/^@\d+\s*/, '').replace(/^sants[,!]?\s+/, '')
    .replace(/^(por favor|pfv|pf|quero que( voce| vc)?|pode|consegue|faz favor( de)?|manda ela|faz ela)\s+/, '');
}
const PROTECOES = {
  'anti link': 'antilink', antilink: 'antilink', 'anti spam': 'antispam', antispam: 'antispam',
  'anti fake': 'antifake', antifake: 'antifake', 'anti trava': 'antitrava', 'anti roubo': 'antiroubo',
  'anti delete': 'antidelete',
  'anti palavrão': 'antipalavrao', 'anti palavrão': 'antipalavrao', 'anti xingamento': 'antipalavrao',
  'anti fantasma': 'antifantasma', 'boas vindas': 'welcome', welcome: 'welcome',
};
const SUBJUNTIVO = { feche: 'fecha', abra: 'abre', promova: 'promove', rebaixe: 'rebaixa', expulse: 'expulsa', bana: 'bane', mute: 'muta', desmute: 'desmuta', ligue: 'liga', desligue: 'desliga', ative: 'ativa', desative: 'desativa', toque: 'toca', coloque: 'coloca', apague: 'apaga', limpe: 'limpa', exclua: 'exclui', delete: 'deleta', mande: 'manda', faca: 'faz' };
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
  if (!chamou && !/^(limpa|limpar|fecha|abre|promove|rebaixa|expulsa|bane|muta|desmuta|silencia|liga|desliga|ativa|desativa|manda|faz|toca|coloca)\b/.test(t)) return null;
  let m;
  // Limpar = texto invisivel do #limpar (empurra a tela), NUNCA apagar mensagem.
  if (/^(limpa|limpar)\s+(o\s+)?(grupo|gp|chat)\b/.test(t)) return ordem('limpar');
  if (/^(fecha|fechar|tranca|trancar)\s+(o\s+)?(grupo|gp)\b/.test(t)) return ordem('fechargp');
  if (/^(abre|abrir|destranca|libera)\s+(o\s+)?(grupo|gp)\b/.test(t)) return ordem('abrirgp');
  if (/^(promove|promover|da adm|dá adm|coloca de adm|torna adm)/.test(t)) return ordem('promover');
  if (/^(rebaixa|rebaixar|tira o adm|remove o adm)/.test(t)) return ordem('rebaixar');
  if (/^(expulsa|expulsar|bane|banir|remove|remover|tira|chuta)\b.*(@|ele|ela|esse|essa|do grupo)/.test(t) && !/mensagem|msg/.test(t)) return ordem('kick');
  if (/^(desmuta|desmutar|libera a voz)/.test(t)) return ordem('desmutar');
  if (/^(muta|mutar|silencia|cala)\b/.test(t)) return ordem('mutar');
  if ((m = t.match(/^(liga|ativa|desliga|desativa)\s+(?:o\s+|a\s+)?(.+?)[.!?]?$/))) {
    const chave = PROTECOES[m[2].trim()];
    if (chave) return ordem(chave, [/^(liga|ativa)$/.test(m[1]) ? 'on' : 'off']);
    if (/anti ?pv/.test(m[2])) return ordem('antipv', [/^(liga|ativa)$/.test(m[1]) ? 'on' : 'off']);
  }
  if (/^(manda|envia)\s+(o\s+)?link\s+(do\s+)?grupo/.test(t)) return ordem('linkgp');
  if (/^(faz|cria|transforma).*(figurinha|sticker)/.test(t) || /^(figurinha|sticker)\s+(disso|dessa|desse|ai|aí)/.test(t)) return ordem('figurinha');
  if ((m = t.match(/^(?:toca|coloca|poe|põe|bota)\s+(?:a\s+musica\s+|a\s+música\s+|o\s+som\s+)?(.+)$/)) && m[1].trim().length > 1) {
    const args = m[1].trim().split(/\s+/);
    return ordem('play', args);
  }
  return null;
}
export { ordemNatural };
