// Estado das proteções anti-*: status = o que age, sem exceção.
//
// Causa do "status mostra desligado mas removeu" (30/12): além das
// proteções do grupo, removiam sem aparecer no #status a lista negra
// COMPARTILHADA com o Haru, advertências acumuladas e vigia/mute —
// e valor restaurado de backup antigo ("off", 1, []) era truthy e
// agia ligado. Agora: proteção só age com `true` de verdade (grupo
// novo/restaurado nasce desligado) e o #status mostra também as
// listas que removem.
export const CHAVES_PROTECAO = [
  'antilink', 'antipay', 'antifantasma', 'antipalavrao', 'antidelete',
  'antispam', 'antitrava', 'antiroubo', 'antivideo', 'antiimg',
  'antiaudio', 'antidoc', 'antictt', 'antisticker', 'antilink2',
  'antilinkgp', 'antifake', 'anticatalogo', 'antiloc', 'antistatus',
  'antinotas', 'antiligar',
];

// Só `true` booleano liga. Qualquer outro valor salvo (string, número,
// objeto de config antiga/restaurada) vira desligado — nunca age
// ligado com o status mostrando outra coisa.
export function normalizarProtecoes(g) {
  if (!g || typeof g !== 'object') return g;
  for (const chave of CHAVES_PROTECAO) g[chave] = g[chave] === true;
  return g;
}

export function protecaoAtiva(g, chave) {
  return g?.[chave] === true;
}

// Ordem natural de ligar/desligar na conversa: negação nunca vira
// ordem ("não liga o anti áudio" ligava o anti-áudio!) e a frase tem
// que ser ordem mesmo, não menção no meio da conversa.
export function ordemToggleNatural(texto) {
  const t = String(texto || '').trim().toLowerCase()
    .replace(/^@\d+\s*/, '').replace(/^sants[,!]?\s+/, '')
    .replace(/^(por favor|pfv|pf|quero que( voce| vc)?|pode|consegue|faz favor( de)?)\s+/, '');
  if (/^(nao|não|nunca|nem)\b/.test(t)) return null;
  const m = t.match(/^(liga|ligar|ligue|ativa|ativar|ative|desliga|desligar|desligue|desativa|desativar|desative)\s+(?:o\s+|a\s+|os\s+|as\s+)?(.+?)[.!?]?$/);
  if (!m) return null;
  return { ligar: /^(liga|ligar|ligue|ativa|ativar|ative)$/.test(m[1]), pedido: m[2].trim() };
}
