/**
 * Sants cantando: letra curta ORIGINAL em PT-BR + voz Leda (Gemini TTS)
 * com instrução de canto (melodia/ritmo) e base musical local suave
 * (progressão C–G–Am–F sintetizada aqui, sem sample de ninguém).
 * Nada de letra protegida: tema de música famosa vira canção nova sobre
 * o assunto, nunca cópia de verso alheio.
 */

export const COOLDOWN_CANTAR_MS = 3 * 60 * 1000;
const ultimoCanto = new Map();

/** Cooldown anti-spam por chat+pessoa. Dono/mãe isentos (não registra). */
export function podeCantar(chave, { isento = false, agora = Date.now() } = {}) {
  if (isento) return { pode: true, esperaSeg: 0 };
  const ultimo = ultimoCanto.get(chave) || 0;
  const restante = COOLDOWN_CANTAR_MS - (agora - ultimo);
  if (restante > 0) return { pode: false, esperaSeg: Math.ceil(restante / 1000) };
  return { pode: true, esperaSeg: 0 };
}

export function marcarCanto(chave, { isento = false, agora = Date.now() } = {}) {
  if (isento) return;
  ultimoCanto.set(chave, agora);
  if (ultimoCanto.size > 500) {
    for (const [k, ts] of ultimoCanto) if (agora - ts > COOLDOWN_CANTAR_MS) ultimoCanto.delete(k);
  }
}

function semAcento(texto) {
  return String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/**
 * Pedido natural de cantar: "Sants canta...", "canta uma música pra mim",
 * "canta sobre o Flamengo", "quero te ouvir cantando".
 * Retorna { tema } (tema pode ser '') ou null.
 */
export function pedidoCantarNatural(textoUsuario) {
  const bruto = String(textoUsuario || '').trim();
  if (!bruto || bruto.startsWith('#') || bruto.startsWith('!')) return null;
  const t = semAcento(bruto);
  if (/\b(nao|nunca|para de|pare de)\s+(canta|cante|cantar|cantando)\b/.test(t)) return null;
  const padroes = [
    /\bcanta(?:r)?\s+(?:uma\s+)?(?:musica|musiquinha|cancao|canção)\b\s*(?:pra mim|para mim|pra gente|ai|aí)?\s*(?:sobre|de|do|da|pra|para)?\s*(.*)$/,
    /\bcanta\s+(?:pra mim|para mim|pra gente)\b\s*(?:sobre|de|do|da)?\s*(.*)$/,
    /\bcanta\s+sobre\s+(.+)$/,
    /\bquero\s+(?:te\s+)?ouvir\s+(?:voce\s+)?cantando\b\s*(?:sobre|de|do|da)?\s*(.*)$/,
    /\bsabe\s+cantar\b\s*(?:sobre|de|do|da)?\s*(.*)$/,
    /\bcanta\s+(.+)$/,
  ];
  for (const re of padroes) {
    const m = t.match(re);
    if (!m) continue;
    // "canta" solto no meio de outra conversa não é pedido: exige chamada
    // à Sants ou forma de pedido nas frases genéricas.
    const generico = re === padroes[padroes.length - 1];
    if (generico && !/\bsants\b/.test(t) && !/^(canta|pode cantar|vai,? canta)\b/.test(t)) return null;
    let tema = String(m[1] || '').trim()
      .replace(/^(uma\s+)?(musica|musiquinha|cancao)\s+/, '')
      .replace(/^(pra mim|para mim|pra gente|ai)\s+/, '')
      .replace(/[?.!]+$/, '')
      .trim();
    if (tema.length > 80) tema = tema.slice(0, 80).trim();
    return { tema };
  }
  return null;
}

/** Prompt pra IA compor a letra: curta, original, refrão marcante. */
export function promptLetraCanto(tema, papel = 'membro') {
  const assunto = tema ? `sobre: ${tema}` : 'sobre ela mesma, fantasminha travessa de lanterna acesa';
  const quem = papel === 'dono' ? ' Ela pode citar o mestre com carinho.' : papel === 'subdona' ? ' Ela pode citar a mãe com carinho.' : '';
  return `Componha uma musiquinha curta e 100% ORIGINAL em português brasileiro ${assunto}, na voz da Sants (fantasminha divertida, carinhosa e travessa). Estrutura exata: 4 versos curtos de estrofe + refrão de 2 versos bem marcante e fácil de grudar (repita o refrão 2 vezes no fim). Versos curtos e ritmados, rimando, feitos pra cantar. PROIBIDO copiar ou parafrasear letra de música famosa/existente, mesmo se o tema citar uma música ou artista — nesse caso invente uma canção nova sobre o assunto. Nada de título, nada de explicação, nada de emoji, nada de dizer que vai cantar ou gerar voz: só a letra, um verso por linha.${quem}`;
}

/** Limpa a letra vinda da IA (tira título, aspas, emoji, excesso). */
export function limparLetraCanto(texto) {
  const linhas = String(texto || '')
    .replace(/[👻🕯️🏮🌸🦋✨🌙💀🎙️🎵🎶]/g, '')
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^["“”']+|["“”']+$/g, '').replace(/^\[(estrofe|refr[aã]o|verso|coro)\]$/i, '').trim())
    .filter((l) => l && !/^(t[ií]tulo|letra|m[uú]sica)\s*:/i.test(l))
    .slice(0, 10);
  return linhas.join('\n').slice(0, 700).trim();
}

/** Letra reserva original se a IA falhar — ela nunca fica muda. */
export function letraReservaCanto(tema = '') {
  const assunto = String(tema || '').trim().slice(0, 40);
  const verso = assunto
    ? `Hoje eu canto ${assunto}, com a lanterninha acesa`
    : 'Hoje eu canto baixinho, com a lanterninha acesa';
  return [
    verso,
    'flutuo pela noite com o coração na mesa',
    'se o Haru reclamar, eu canto mais uma vez',
    'fantasminha travessa, alegria que não tem vez',
    'Brilha, brilha, meu refrão, acende o grupo inteiro',
    'Sants cantando é festa, do começo ao derradeiro!',
    'Brilha, brilha, meu refrão, acende o grupo inteiro',
    'Sants cantando é festa, do começo ao derradeiro!',
  ].join('\n');
}

/**
 * Instrução de canto pro Gemini TTS (voz Leda): melodia e ritmo explícitos
 * é a técnica que faz o TTS cantar de verdade em vez de ler a letra.
 */
export function instrucaoCantoSants() {
  return 'CANTE de verdade, não leia nem recite: voz jovem da Sants cantando em português brasileiro, melodia simples e marcante em tom maior (dó maior), ritmo pop acústico animado por volta de 92 batidas por minuto, versos ritmados e afinados, refrão mais alto, mais animado e repetido com energia, segurando um pouco as notas do fim de cada verso, com respiração natural entre os versos e jeitinho travesso e carinhoso. Acompanhamento imaginado de violão dedilhado suave. Não fale a instrução, não anuncie a música, cante só a letra:';
}

/** Duração em segundos de um WAV PCM (cabeçalho RIFF). */
export function duracaoWavSeg(buffer) {
  try {
    if (!buffer || buffer.length < 44 || buffer.subarray(0, 4).toString() !== 'RIFF') return 0;
    const taxa = buffer.readUInt32LE(24);
    const canais = buffer.readUInt16LE(22) || 1;
    const bits = buffer.readUInt16LE(34) || 16;
    const bytesDados = buffer.readUInt32LE(40);
    if (!taxa) return 0;
    return bytesDados / (taxa * canais * (bits / 8));
  } catch { return 0; }
}

const ACORDES = [
  [261.63, 329.63, 392.0],   // C
  [196.0, 246.94, 392.0],    // G
  [220.0, 261.63, 329.63],   // Am
  [174.61, 220.0, 349.23],   // F
];

/**
 * Base musical local: pad suave + dedilhado na progressão C–G–Am–F,
 * um acorde a cada ~2,6s (≈92bpm), WAV PCM 24kHz mono pra mixar sob a voz.
 */
export function gerarBaseMusicalWav(duracaoSeg, taxa = 24000) {
  const dur = Math.max(4, Math.min(90, Number(duracaoSeg) || 20));
  const total = Math.floor(dur * taxa);
  const pcm = Buffer.alloc(total * 2);
  const segAcorde = 60 / 92 * 4; // 1 compasso 4/4 a 92bpm
  for (let i = 0; i < total; i++) {
    const t = i / taxa;
    const acorde = ACORDES[Math.floor(t / segAcorde) % ACORDES.length];
    const tAcorde = t % segAcorde;
    const envelope = Math.min(1, tAcorde / 0.4) * Math.min(1, (segAcorde - tAcorde) / 0.4 + 0.3);
    let amostra = 0;
    for (const freq of acorde) {
      amostra += Math.sin(2 * Math.PI * freq * t) * 0.10;          // pad
      amostra += Math.sin(2 * Math.PI * freq * 2 * t) * 0.025;     // brilho
    }
    // Dedilhado: nota do acorde a cada colcheia, decaindo.
    const passo = Math.floor(t / (segAcorde / 8));
    const nota = acorde[passo % acorde.length] * 2;
    const tNota = t - passo * (segAcorde / 8);
    amostra += Math.sin(2 * Math.PI * nota * t) * 0.09 * Math.exp(-tNota * 7);
    const fade = Math.min(1, t / 0.3) * Math.min(1, (dur - t) / 0.8);
    const valor = Math.max(-1, Math.min(1, amostra * envelope * fade));
    pcm.writeInt16LE(Math.round(valor * 32767), i * 2);
  }
  const cabecalho = Buffer.alloc(44);
  cabecalho.write('RIFF', 0); cabecalho.writeUInt32LE(36 + pcm.length, 4);
  cabecalho.write('WAVEfmt ', 8); cabecalho.writeUInt32LE(16, 16);
  cabecalho.writeUInt16LE(1, 20); cabecalho.writeUInt16LE(1, 22);
  cabecalho.writeUInt32LE(taxa, 24); cabecalho.writeUInt32LE(taxa * 2, 28);
  cabecalho.writeUInt16LE(2, 32); cabecalho.writeUInt16LE(16, 34);
  cabecalho.write('data', 36); cabecalho.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([cabecalho, pcm]);
}

/**
 * Orquestra: compõe a letra (IA, com reserva local) e gera o áudio cantado
 * (até 3 tentativas, voz nunca cai pra texto no lugar).
 */
export async function gerarCantoSants({ tema = '', papel = 'membro', comporLetra, gerarAudio }) {
  let letra = '';
  try {
    letra = limparLetraCanto(await comporLetra(promptLetraCanto(tema, papel)));
  } catch { letra = ''; }
  if (!letra || letra.split('\n').length < 4) letra = letraReservaCanto(tema);
  let ultimoErro = null;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    try {
      const gerado = await gerarAudio(letra);
      if (gerado?.audio?.length) return { letra, audio: gerado.audio, mimetype: gerado.mimetype || 'audio/wav' };
      ultimoErro = new Error('TTS não devolveu áudio do canto');
    } catch (erro) { ultimoErro = erro; }
  }
  throw ultimoErro || new Error('Não consegui cantar agora');
}
