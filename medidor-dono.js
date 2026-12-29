/**
 * Dono do resultado de medidor/reação: a porcentagem é SEMPRE da
 * pessoa medida, nunca da Sants (real 29/12: medidor lésbico da
 * @vivi deu 70%, comentaram "Tá maior que o meu" e ela respondeu
 * "o meu é imbatível", tomando o resultado pra si — o gatilho de
 * contexto exigia "%/medidor/resultado" na fala e "tá maior que
 * o meu" não tinha nenhuma dessas palavras).
 */

const GATILHO_MEDIDOR = /%|medidor|porcentagem|resultado|maior|menor|tamanho|comparando|imbat[ií]vel|ganhei|perdi|\bmeu\b|\bminha\b|\bseu\b|\bsua\b|\bdele\b|\bdela\b/i;

export function falaDoMedidor(textoUsuario, textoCitado = '') {
  return GATILHO_MEDIDOR.test(String(textoUsuario || ''))
    || /medidor|📊|\d+\s*%/i.test(String(textoCitado || ''));
}

export function rotuloAlvoMedidor(med) {
  return med?.nomeAlvo || `@${String(med?.alvo || '').split('@')[0]}`;
}

export function contextoMedidor(med, textoUsuario, { agora = Date.now(), textoCitado = '' } = {}) {
  if (!med || agora - med.quando >= 10 * 60 * 1000) return null;
  if (!falaDoMedidor(textoUsuario, textoCitado)) return null;
  const alvo = rotuloAlvoMedidor(med);
  return `[Contexto: você acabou de medir ${alvo} no Medidor ${med.nome}: o resultado foi ${med.pct}% DE ${alvo}, não seu. A porcentagem é da pessoa medida, nunca sua — você não tem porcentagem nesse medidor. Se comentarem "tá maior que o meu", "só ${med.pct}%?" ou compararem tamanho, estão falando do resultado de ${alvo} comparado ao deles. Responda falando de ${alvo} ("${med.pct}% de ${alvo}…"), zoando ou consolando pelo resultado DELA/DELE. PROIBIDO dizer "o meu", "meu medidor", "minha porcentagem" ou que você é imbatível nisso.]\n`;
}

/** A resposta atribuiu o resultado do medidor à própria Sants? */
export function respostaAtribuiMedidorASi(texto, med) {
  const s = String(texto || '');
  if (!med) return false;
  const pct = String(med.pct);
  const padroes = [
    /\bo meu (é|foi|deu|tá|ta|ganha|vence|é imbat)/i,
    /\bmeu medidor\b/i,
    /\bminha porcentagem\b/i,
    new RegExp(`\\b(eu|meu|minha)\\b[^.!?]{0,30}\\b${pct}\\s*%`, 'i'),
    new RegExp(`\\b${pct}\\s*%[^.!?]{0,30}\\b(meu|minha|é meu|é minha)\\b`, 'i'),
    /\bcomparando o tamanho com o seu\?[^.!?]*o meu\b/i,
  ];
  return padroes.some((p) => p.test(s));
}

const CORRECOES = [
  (alvo, pct, nome) => `Kkkk calma, os ${pct}% são de ${alvo}, não meus! O medidor ${nome} mediu ela/ele 👻`,
  (alvo, pct) => `Opa, ${pct}% é de ${alvo} — eu só segurei o medidor, o resultado é dela/dele 😌`,
  (alvo, pct, nome) => `Covardia é comparar com os ${pct}% de ${alvo} no medidor ${nome}, isso sim kkkk`,
];

/** Troca a resposta errada por uma que nomeia o dono do resultado. */
export function corrigirRespostaMedidor(texto, med) {
  if (!respostaAtribuiMedidorASi(texto, med)) return texto;
  const alvo = rotuloAlvoMedidor(med);
  return CORRECOES[Math.abs(Number(med.pct) || 0) % CORRECOES.length](alvo, med.pct, med.nome);
}
