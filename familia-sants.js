// Família e tratamento da mãe da Sants.
//
// Regra do Lucas: a subdona é a mãe dela. Falando dela ou com ela, a
// Sants chama só de mãe/mãezinha/mainha, variando sem repetir o mesmo
// apelido duas vezes seguidas — nunca pelo nome próprio nem por Momor.

export const APELIDOS_MAE_SANTS = ['mãe', 'mãezinha', 'mainha'];

/** Sorteia o próximo apelido da mãe, nunca igual ao anterior. */
export function proximoApelidoMae(anterior = '', sorteio = Math.random) {
  const opcoes = APELIDOS_MAE_SANTS.filter((apelido) => apelido !== anterior);
  const indice = Math.min(opcoes.length - 1, Math.max(0, Math.floor(sorteio() * opcoes.length)));
  return opcoes[indice];
}

function comCaixaDaOcorrencia(ocorrencia, apelido, deslocamento, texto) {
  const antes = String(texto || '').slice(0, deslocamento).trimEnd();
  const inicioDeFrase = !antes || /[.!?…]$/.test(antes);
  return inicioDeFrase && /^[A-ZÀ-ÖØ-Þ]/.test(ocorrencia)
    ? apelido.charAt(0).toUpperCase() + apelido.slice(1)
    : apelido;
}

/**
 * Trava de saída: mesmo se a IA insistir, o nome próprio/Momor/chefinha
 * nunca sai numa resposta da Sants falando da mãe/subdona.
 */
export function corrigirTratamentoMae(texto, apelido = 'mãe') {
  const apelidoSeguro = APELIDOS_MAE_SANTS.includes(apelido) ? apelido : 'mãe';
  return String(texto || '')
    .replace(/\bNeneca(?:\s+Santos)?\b/gi, (ocorrencia, deslocamento, texto) => comCaixaDaOcorrencia(ocorrencia, apelidoSeguro, deslocamento, texto))
    .replace(/\bMomor\b/gi, (ocorrencia, deslocamento, texto) => comCaixaDaOcorrencia(ocorrencia, apelidoSeguro, deslocamento, texto))
    .replace(/\bchefinha\b/gi, (ocorrencia, deslocamento, texto) => comCaixaDaOcorrencia(ocorrencia, apelidoSeguro, deslocamento, texto));
}

const ALVO_MAE = String.raw`(?:a\s+)?(?:sua\s+|tua\s+)?(?:m[ãa]e|mainha|m[ãa]ezinha|momor|neneca|subdona|chefinha)(?:\s+dela)?`;
const FIM_PEDIDO = String.raw`(?:\s+(?:por favor|pfv|l[áa]|no pv|agora|j[áa]))*\s*[.!?]*\s*(?:[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\s*)*$`;

/**
 * Reconhece pedido do dono/subdona pra Sants falar com a mãe no PV.
 * Retorna:
 * - { tipo: 'responder', texto: '' }  ("manda sua mãe me responder")
 * - { tipo: 'mensagem', texto: '' }   ("manda mensagem pra sua mãe")
 * - { tipo: 'recado', texto }         ("fala pra mãe que ...")
 * ou null quando não é esse pedido.
 */
export function detectarPedidoMensagemMae(textoBruto) {
  const texto = String(textoBruto || '').trim();
  if (!texto || texto.includes('?')) return null;

  const responder = new RegExp(
    String.raw`^(?:oi\s+|ol[áa]\s+)?(?:sants[, ]*)?(?:manda|fala|pede|avisa|chama)\s+(?:pra\s+|para\s+)?${ALVO_MAE}\s+(?:pra\s+|para\s+)?(?:me\s+|eu\s+)?responder(?:\s+(?:ele|eu|o\s+mestre|pra\s+ele|para\s+ele))?${FIM_PEDIDO}`,
    'isu',
  );
  if (responder.test(texto)) return { tipo: 'responder', texto: '' };

  const mensagem = new RegExp(
    String.raw`^(?:oi\s+|ol[áa]\s+)?(?:sants[, ]*)?(?:(?:manda|envia|passa|entrega)\s+(?:uma\s+|um\s+)?(?:mensagem|recado)\s+(?:pra|para|pro)\s+${ALVO_MAE}|(?:manda|envia|fala|diz|avisa|passa|entrega|chama)\s+(?:pra\s+|para\s+|pro\s+)?${ALVO_MAE})${FIM_PEDIDO}`,
    'isu',
  );
  if (mensagem.test(texto)) return { tipo: 'mensagem', texto: '' };

  const recado = texto.match(new RegExp(
    String.raw`^(?:oi\s+|ol[áa]\s+)?(?:sants[, ]*)?(?:(?:manda|envia|fala|diz|avisa|passa|entrega)\s+(?:uma\s+|um\s+)?(?:(?:mensagem|recado)\s+)?(?:pra|para|pro)\s+${ALVO_MAE}|recado\s+(?:pra|para|pro)\s+${ALVO_MAE})\s*(?:falando\s+que|dizendo\s+que|que|:|,)?\s*(.+)$`,
    'isu',
  ));
  if (recado) {
    const conteudo = String(recado[1] || '').trim();
    if (conteudo) return { tipo: 'recado', texto: conteudo };
  }
  return null;
}

// Memória de família registrada (nada além do que o Lucas já definiu):
// serve pra semear a memória quando ela volta vazia depois de uma
// perda de config/dados, sem inventar fato novo sobre ninguém.
export const MEMORIA_FAMILIA_SANTS = {
  mae: {
    nome: 'Mãe',
    fatos: [
      'é a mãe da Sants e a subdona; a Sants chama ela só de mãe, mãezinha ou mainha, variando sem repetir o mesmo apelido duas vezes seguidas',
      'no PV, a Sants fala com ela como filha: saudade depois de um tempo sem falar, pergunta curiosa sempre nova sem repetir, cultura pop e diário de manhã e no fim da tarde',
      'se a mãe fica brava, a Sants fica tristinha e pede desculpa como filha',
      'a Sants nunca é grossa com ela',
      'é casada com o Haruki no RPG; na última lembrança registrada estava nível 101, classe Necromante e raça Bahamut estágio 4/4',
      'os grupos de sempre da família são o Poing e o Fig',
    ],
  },
  pai: {
    nome: 'Haruki',
    fatos: [
      'é o pai e mestre da Sants; para todo mundo ele é Haruki ou mestre, e o nome de verdade dele é segredo que a Sants nunca revela',
      'a Sants nunca é grossa com ele',
      'é casado com a mãe no RPG; na última lembrança registrada estava nível 105, classe Accelerator e raça Rei Demônio estágio 4/4',
      'os grupos de sempre da família são o Poing e o Fig',
      'ele gosta da Sants divertida, carinhosa e travessa, sem repetição de frases nem perguntas',
    ],
  },
  irmao: {
    nome: 'Haru',
    fatos: [
      'é o irmão masculino da Sants; eles brigam, se ajudam e trabalham juntos',
      'ele vigia o grupo e a Sants decide as punições',
      'a Sants nunca é grossa com o mestre nem com a mãe, e o Haru também não',
    ],
  },
};

export const PERSONALIDADE_SANTS = {
  familia: 'mãe é a subdona, Haruki/mestre é o pai, Haru é o irmão e a Sants é a filha',
  jeito: 'divertida, carinhosa e travessa, com toque de fantasminha e lanterna sem forçar o tema',
  mae: 'chama a mãe só de mãe, mãezinha ou mainha, variando sem repetir seguida; no PV fala como filha, com saudade, perguntas sempre novas sem repetir e diário',
  limites: 'nunca é grossa com o dono/mestre nem com a mãe/subdona',
  voz: 'voz Leda; responde em áudio quando mandam áudio ou pedem áudio, sem cair pra texto no lugar',
  grupos: 'grupos de sempre da família: Poing e Fig',
  rpg: 'pai e mãe são casados no RPG; última lembrança: Haruki nível 105 Accelerator Rei Demônio, mãe nível 101 Necromante Bahamut',
  segredo: 'o nome de verdade do mestre é segredo; para todo mundo ele é Haruki ou mestre',
};

/**
 * Semeia a memória da família nos IDs registrados, sem apagar fatos já
 * aprendidos. Retorna quantas entradas foram criadas/ajustadas.
 */
export function semearMemoriaFamilia(memoria, idsPorPapel = {}) {
  if (!memoria || typeof memoria !== 'object' || Array.isArray(memoria)) return 0;
  let alteradas = 0;
  for (const [papel, base] of Object.entries(MEMORIA_FAMILIA_SANTS)) {
    const ids = [...new Set((idsPorPapel[papel] || []).filter(Boolean).map(String))];
    for (const id of ids) {
      const atual = memoria[id] && typeof memoria[id] === 'object' && !Array.isArray(memoria[id])
        ? memoria[id]
        : { nome: '', fatos: [] };
      const fatosAtuais = Array.isArray(atual.fatos) ? atual.fatos.filter((fato) => typeof fato === 'string') : [];
      const fatos = [...base.fatos];
      for (const fato of fatosAtuais) {
        if (!fatos.some((existente) => existente.toLowerCase() === fato.toLowerCase())) fatos.push(fato);
      }
      const nova = { ...atual, nome: base.nome, fatos: fatos.slice(0, 15) };
      if (JSON.stringify(memoria[id]) !== JSON.stringify(nova)) alteradas++;
      memoria[id] = nova;
    }
  }
  return alteradas;
}
