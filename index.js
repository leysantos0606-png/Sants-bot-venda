/**
 * Sants Bot — bot de WhatsApp completo, feito do zero.
 *
 * Inspiração (conceitos, não cópia de código):
 *  - NazunaBot: sistema de waifu / anime (!roll, !claim, !perfil, raridades)
 *  - Hutao Bot: bot brasileiro multi-funções, tema Hu Tao / Genshin,
 *    menu bonito com emojis, figurinha, jogos de grupo e moderação.
 *
 * Personalidade: divertida, no estilo da Hu Tao — diretora da
 * funerária, adora uma piada com fantasminha 👻 e lanterna. Mas o
 * bot se chama Sants Bot, feito para o Haruki.
 *
 * Biblioteca: @whiskeysockets/baileys (oficial, multi-device).
 * A conversa com IA é opcional: usa Gemini ou Groq com a chave guardada
 * só no aparelho (.env local, fora do GitHub). Sem chave, os comandos
 * continuam funcionando normalmente.
 *
 * Como usar:
 *   npm install
 *   node index.js
 *   Escaneie o QR Code em WhatsApp > Aparelhos conectados.
 *   Ou por código de pareamento (sem QR):
 *   node index.js --codigo 5511999999999
 *   Depois digite o código de 8 dígitos em
 *   WhatsApp > Aparelhos conectados > Conectar com número de telefone.
 *
 * Aviso: bots não oficiais violam os Termos do WhatsApp e o número
 * pode ser banido. Use um número secundário, nunca o seu número
 * principal. Veja o README.md.
 */

// Baileys 7.x é ESM-only — por isso o bot usa import, não require.
// A sessão salva na pasta auth/ continua valendo: o 7.x lê o mesmo
// formato do 6.x, então NÃO precisa apagar a auth nem reconectar.
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  fetchLatestWaWebVersion,
  useMultiFileAuthState,
  downloadMediaMessage, downloadContentFromMessage,
  generateWAMessageFromContent,
  getMediaKeys,
  prepareWAMessageMedia,
  proto,
} from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';
import pino from 'pino';
import crypto from 'node:crypto';
import readline from 'node:readline';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
const execFileAsync = promisify(execFile);

// Menus e dados das brincadeiras/detecção (menus.js).
import {
  textoMenu,
  textoMenuAdm,
  textoMenuBrincadeiras,
  textoMenuAluguel,
  assinaturaSants,
  textoMenuDownload,
  textoMenuFigurinhas,
  textoMenuGold,
  textoMenuUtilidades,
  textoMenuDono,
  textoMenuAnomalia,
  textoDono,
  comPrefixo,
  textoChegadaDona,
  textoChegadaIrmao,
  textoSaidaIrmao,
  textoSaidaDona,
  textoChegadaSubdona,
  textoSaidaSubdona,
  textoBemVindo,
  textoDespedida,
  textoBanido,
  textoPedidoNamoro,
  textoNamoroAceito,
  textoRecusaNamoro,
  textoPedidoCasamento,
  textoCasamentoAceito,
  textoRecusaCasamento,
  textoSolteiro,
  textoStatusCasal,
  textoTermino,
  textoPresenteAmor,
  PRESENTES_CASAL,
  textoLojaPresentesCasal,
  textoPresenteCasal,
  textoAlertaTraicao,
  totalPontosCasal,
  MEDIDORES,
  ACOES,
  RANKS,
  PIADAS,
  fraseShip,
  LINK_REGEX,
  LINK2_REGEX,
  PAGAMENTO_REGEX,
  temPalavrao,
  ehMensagemFantasma,
  temMuitosInvisiveis,
  textoSemInvisiveis,
} from './menus.js';
import {
  carregarArquivoEnvIA,
  detectarChamadaIA,
  iaConfigurada,
  nomeProvedorIA,
  responderComIA,
  transcreverAudioIA, analisarMidiaIA,
  gerarAudioSants,
} from './ia.js';
import {
  adicionarDiasAluguel,
  aluguelAtivo,
  formatarDataAluguel,
  formatarRestanteAluguel,
  listarAlugueis,
  podeUsarGrupo,
  statusAluguel,
  textoListaAlugueis,
  textoStatusAluguel,
} from './aluguel.js';
import {
  emojiPlataforma,
  nomePlataforma,
  validarLinkDownload,
} from './downloads.js';
import { pedidoMusicaNatural, rankearCandidatos } from './musica.js';
import {
  CLASSES_RPG, DESAFIOS, LOJA_RPG, MISSOES_RPG, MONSTROS_RPG, PALAVRAS_FORCA, PROFISSOES_RPG, VERDADES, rolarClasseAmaldicoada,
  baixarImagemUrl, buscarAnime, buscarFutebol, buscarSerie, buscarWeb,
  calcularExpressao, carregarRpg, climaCidade, formatarMoedas,
  estatisticasRpg, formatarGold, girarSlots, jogadorRpg, letraMusica, nivelRpg, regenerarRpg, salvarRpg, svgLogo,
  tabuleiroVelha, textoCarteira, textoClassesRpg, textoLojaGold, textoRaridade, textoSaldoGold, textoForca, textoPersonagemRpg, textoProfissoesRpg, traduzirTexto, vencedorVelha,
  efeitosHabilidadeClasse, bonusHabilidadeClasse, textoHabilidadeClasse,
} from './extras.js';
import { FIG_COREANA } from './figcoreana-data.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
process.env.TMPDIR = path.join(__dirname, 'tmp');
fs.mkdirSync(process.env.TMPDIR, { recursive: true });
// Chave da IA só no aparelho: .env local (não vai para o GitHub).
carregarArquivoEnvIA(path.join(__dirname, '.env'));
// Key de ativação: instalação nova só funciona com a senha no .env
// (SANTS_KEY=...). Quem já tem config.json com dono não é afetado.
{
  const hashKey = ['12482f08e9d1809c','48613756e3be11e0','ab5b9356723fbc53','34ee7c21e2b10345'].join('');
  const keyEnv = String(process.env.SANTS_KEY || '').trim();
  const hashEnv = crypto.createHash('sha256').update(keyEnv).digest('hex');
  let jaInstalado = false;
  try { jaInstalado = !!JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')).dono; } catch {}
  globalThis.santsKeyOk = jaInstalado || hashEnv === hashKey;
  if (!globalThis.santsKeyOk) {
    console.log('\n🔑 Sants Bot precisa da Key de ativação.');
    console.log('Coloque no arquivo .env: SANTS_KEY=sua-key');
    console.log('Compre a Key com o dono da Sants.\n');
    process.exit(1);
  }
}


const CAMINHO_CONFIG = path.join(__dirname, 'config.json');
// Config do bot — salva em config.json (não vai para o GitHub):
// dono, subdonas e prefixo. O dono muda tudo isso pelo WhatsApp.
function carregarConfig() {
  // grupos: configurações por grupo (antis, mutes, blacklist,
  // advertências, placar do jokenpô, atividade, programação fechar/abrir).
  // gruposBanidos: grupos que não podem usar o bot (!bangp / !desbangp).
  // aluguelObrigatorio: quando ligado, grupo só funciona com aluguel ativo.
  const padrao = { dono: null, donoLid: null, donoExtras: [], subdonos: [], subdonosLid: [], prefixo: '!', figBanHash: null, grupos: {}, gruposBanidos: [], aluguelObrigatorio: false, lembretes: [], pvSoDono: false, autoVisualizar: false, nomeSubdona: '', botDesligado: false, haru: null, haruLid: null, conversarIrmao: false, blacklistCompartilhada: [], advertenciasCompartilhadas: {}, syncIrmaos: { blacklist: {}, adv: {}, ids: [] }, eventosRpg: { inicioSemana: Date.now(), ultimaPremiacao: 0, ultimosVencedores: [] } };
  // DONO_BOT no ambiente (ex.: DONO_BOT=5511999999999 npm start) vale
  // como dono inicial quando ainda não tem config salva.
  const donoEnv = String(process.env.DONO_BOT || '').replace(/\D/g, '');
  if (donoEnv) padrao.dono = `${donoEnv}@s.whatsapp.net`;
  const haruEnv = String(process.env.HARU_BOT || '').replace(/\D/g, '');
  if (haruEnv) padrao.haru = `${haruEnv}@s.whatsapp.net`;
  try {
    if (fs.existsSync(CAMINHO_CONFIG)) {
      const salvo = JSON.parse(fs.readFileSync(CAMINHO_CONFIG, 'utf8'));
      return {
        ...salvo,
        herdeiros: Array.isArray(salvo.herdeiros) ? salvo.herdeiros : [],
        dono: salvo.dono || padrao.dono,
        donoLid: typeof salvo.donoLid === 'string' ? salvo.donoLid : null,
        donoExtras: Array.isArray(salvo.donoExtras) ? salvo.donoExtras : [],
        subdonos: Array.isArray(salvo.subdonos) ? salvo.subdonos : [],
        subdonosLid: Array.isArray(salvo.subdonosLid) ? salvo.subdonosLid : [],
        prefixo: typeof salvo.prefixo === 'string' && salvo.prefixo ? salvo.prefixo : '!',
        figBanHash: typeof salvo.figBanHash === 'string' ? salvo.figBanHash : null,
        grupos: salvo.grupos && typeof salvo.grupos === 'object' ? salvo.grupos : {},
        gruposBanidos: Array.isArray(salvo.gruposBanidos) ? salvo.gruposBanidos : [],
        aluguelObrigatorio: salvo.aluguelObrigatorio === true,
        lembretes: Array.isArray(salvo.lembretes) ? salvo.lembretes : [],
        pvSoDono: salvo.pvSoDono === true,
        autoVisualizar: salvo.autoVisualizar === true,
        nomeSubdona: typeof salvo.nomeSubdona === 'string' ? salvo.nomeSubdona : '',
        botDesligado: salvo.botDesligado === true,
        haru: typeof salvo.haru === 'string' ? salvo.haru : padrao.haru,
        haruLid: typeof salvo.haruLid === 'string' ? salvo.haruLid : null,
        conversarIrmao: salvo.conversarIrmao === true,
        blacklistCompartilhada: Array.isArray(salvo.blacklistCompartilhada) ? salvo.blacklistCompartilhada : [],
        advertenciasCompartilhadas: salvo.advertenciasCompartilhadas && typeof salvo.advertenciasCompartilhadas === 'object' ? salvo.advertenciasCompartilhadas : {},
        syncIrmaos: salvo.syncIrmaos && typeof salvo.syncIrmaos === 'object' ? salvo.syncIrmaos : { blacklist: {}, adv: {}, ids: [] },
        eventosRpg: salvo.eventosRpg && typeof salvo.eventosRpg === 'object' ? salvo.eventosRpg : { inicioSemana: Date.now(), ultimaPremiacao: 0, ultimosVencedores: [] },
      };
    }
  } catch {}
  return padrao;
}
function salvarConfig() {
  try {
    fs.writeFileSync(CAMINHO_CONFIG, JSON.stringify(CONFIG, null, 2));
    return true;
  } catch {
    return false;
  }
}
let CONFIG = carregarConfig();

// RPG/economia salvo em rpg.json (não vai para o GitHub).
const CAMINHO_RPG = path.join(__dirname, 'rpg.json');
let RPG = carregarRpg(CAMINHO_RPG);
let ultimoSaveRpg = 0;
let ATUALIZANDO_SANTS = false;
function salvarRpgThrottled() {
  const agora = Date.now();
  if (agora - ultimoSaveRpg > 10000) {
    ultimoSaveRpg = agora;
    salvarRpg(CAMINHO_RPG, RPG);
  }
}
// Salva o rpg.json na hora. Era definido só dentro do bloco de comandos extras,
// então os handlers de resposta ("1"/"2" da rolagem/vigia/labirinto) chamavam
// um nome que não existia no escopo deles — ReferenceError que derrubava o bot
// e apagava o labirinto da memória. Agora é global do módulo.
const salvarRpgAgora = () => salvarRpg(CAMINHO_RPG, RPG);
// Jogos e proteções em memória.
const jogosVelha = new Map();


function avaliarVelha(casas) {
  const linhas = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const venceu = (s) => linhas.some((l) => l.every((i) => casas[i] === s));
  const minimax = (vezSants) => {
    if (venceu('⭕')) return 10;
    if (venceu('❌')) return -10;
    const livres = casas.map((c, i) => (c ? null : i)).filter((i) => i !== null);
    if (!livres.length) return 0;
    let melhor = vezSants ? -Infinity : Infinity;
    for (const i of livres) {
      casas[i] = vezSants ? '⭕' : '❌';
      const valor = minimax(!vezSants);
      casas[i] = null;
      melhor = vezSants ? Math.max(melhor, valor) : Math.min(melhor, valor);
    }
    return melhor;
  };
  return minimax(true);
}

// Jogo da velha contra a Sants: minimax perfeito, ela responde certinho.
function melhorJogadaVelha(casas) {
  const linhas = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const venceu = (s) => linhas.some((l) => l.every((i) => casas[i] === s));
  const minimax = (vezSants) => {
    if (venceu('⭕')) return 10;
    if (venceu('❌')) return -10;
    const livres = casas.map((c, i) => (c ? null : i)).filter((i) => i !== null);
    if (!livres.length) return 0;
    let melhor = vezSants ? -Infinity : Infinity;
    for (const i of livres) {
      casas[i] = vezSants ? '⭕' : '❌';
      const valor = minimax(!vezSants);
      casas[i] = null;
      melhor = vezSants ? Math.max(melhor, valor) : Math.min(melhor, valor);
    }
    return melhor;
  };
  let melhorPos = -1; let melhorValor = -Infinity;
  casas.forEach((c, i) => {
    if (c) return;
    casas[i] = '⭕';
    const valor = minimax(false);
    casas[i] = null;
    if (valor > melhorValor) { melhorValor = valor; melhorPos = i; }
  });
  return melhorPos;
}

const jogosForca = new Map();
// Jogos contra a Sants: partida de jokenpô (até 3 vitórias) e
// adivinhar o número que ela pensou. A forca contra ela usa o
// jogosForca com a marca contraSants. Um jogo de cada por conversa.
const jogosJokenpoSants = new Map();
const jogosNumeroSants = new Map();
const jogosAdedonha = new Map();
const partyRpg = new Map();
const confessGrupos = new Map();
const historicoSpam = new Map();
const cacheMensagens = new Map();
const ultimoXpPorUsuario = new Map();
const timersLembretes = new Map();

// ---------------------------------------------------------------------------
// Pontos de casal: tempo juntos, presentes, interações e jogos contam.
// Os contadores ficam sincronizados nos dois parceiros em rpg.json.
// ---------------------------------------------------------------------------
const ultimoAlertaTraicao = new Map();
const ultimaInteracaoCasal = new Map();
const CAMPOS_CASAL = ['pontosCasal', 'interacoes', 'jogosJuntos', 'vitoriasJuntos', 'presentes', 'moedasPresenteadas', 'tentativasTraicao', 'ultimoBonusCasal'];

function sincronizarCasal(relA, relB) {
  if (!relA || !relB) return relA || relB || null;
  for (const campo of CAMPOS_CASAL) {
    const valor = Math.max(Number(relA[campo]) || 0, Number(relB[campo]) || 0);
    relA[campo] = valor;
    relB[campo] = valor;
  }
  const desde = Math.min(Number(relA.desde) || Infinity, Number(relB.desde) || Infinity);
  if (Number.isFinite(desde)) { relA.desde = desde; relB.desde = desde; }
  if (relA.tipo === 'casamento' || relB.tipo === 'casamento') {
    relA.tipo = 'casamento';
    relB.tipo = 'casamento';
    const casadosDesde = Math.max(Number(relA.casadosDesde) || 0, Number(relB.casadosDesde) || 0);
    if (casadosDesde) { relA.casadosDesde = casadosDesde; relB.casadosDesde = casadosDesde; }
  }
  return relA;
}

function casalEntre(a, b) {
  if (!a || !b || mesmoJid(a, b)) return null;
  const ja = jogadorRpg(RPG, a);
  const jb = jogadorRpg(RPG, b);
  const aComB = ja.relacionamento && mesmoJid(ja.relacionamento.parceiro, b);
  const bComA = jb.relacionamento && mesmoJid(jb.relacionamento.parceiro, a);
  if (!aComB && !bComA) return null;
  const rel = sincronizarCasal(ja.relacionamento, jb.relacionamento);
  return { a, b, ja, jb, rel };
}

function parceiroDe(jid) {
  return jogadorRpg(RPG, jid).relacionamento?.parceiro || null;
}

function premiarCasal(a, b, pontos, extras = {}) {
  const casal = casalEntre(a, b);
  if (!casal) return null;
  const rel = casal.rel;
  rel.pontosCasal = Math.max(0, (Number(rel.pontosCasal) || 0) + pontos);
  rel.interacoes = (Number(rel.interacoes) || 0) + (extras.interacoes || 0);
  rel.jogosJuntos = (Number(rel.jogosJuntos) || 0) + (extras.jogos || 0);
  rel.vitoriasJuntos = (Number(rel.vitoriasJuntos) || 0) + (extras.vitorias || 0);
  rel.tentativasTraicao = (Number(rel.tentativasTraicao) || 0) + (extras.tentativas || 0);
  sincronizarCasal(casal.ja.relacionamento, casal.jb.relacionamento);
  salvarRpg(CAMINHO_RPG, RPG);
  return totalPontosCasal(rel);
}

function premiarCasaisEntre(participantes, pontos, extras = {}) {
  const unicos = [...new Set((participantes || []).filter(Boolean))];
  const premios = [];
  for (let i = 0; i < unicos.length; i++) {
    for (let j = i + 1; j < unicos.length; j++) {
      const total = premiarCasal(unicos[i], unicos[j], pontos, extras);
      if (total !== null) premios.push({ a: unicos[i], b: unicos[j], total });
    }
  }
  return premios;
}

function textoBonusCasais(premios, pontos) {
  if (!premios?.length) return '';
  return `\n💕 Casal jogando junto: +${pontos} pontos de casal! (${premios.map((p) => `${p.total} no total`).join(', ')})`;
}

function podeInteragirCasal(a, b, chave, esperaMs) {
  const id = [a, b].sort().join('|') + '|' + chave;
  const agora = Date.now();
  if (agora - (ultimaInteracaoCasal.get(id) || 0) < esperaMs) return false;
  ultimaInteracaoCasal.set(id, agora);
  return true;
}

async function alertarTraicao(sock, chatId, msg, quem, alvo, acao) {
  const parceiro = parceiroDe(quem);
  if (!parceiro || mesmoJid(parceiro, alvo)) return false;
  premiarCasal(quem, parceiro, -5, { tentativas: 1 });
  const texto = textoAlertaTraicao(quem, parceiro, alvo, acao);
  await sock.sendMessage(chatId, {
    text: comPrefixo(texto, PREFIXO),
    mentions: [quem, parceiro, alvo],
  }, { quoted: msg }).catch(() => {});
  const agora = Date.now();
  if (agora - (ultimoAlertaTraicao.get(quem) || 0) > 10 * 60 * 1000) {
    ultimoAlertaTraicao.set(quem, agora);
    await sock.sendMessage(parceiro, {
      text: comPrefixo(texto, PREFIXO),
      mentions: [quem, parceiro, alvo],
    }).catch(() => {});
  }
  return true;
}

function agendarLembretes(sock) {
  for (const timer of timersLembretes.values()) clearTimeout(timer);
  timersLembretes.clear();
  const agora = Date.now();
  CONFIG.lembretes = (CONFIG.lembretes || []).filter((l) => l && l.quando > agora - 60000);
  for (const lembrete of CONFIG.lembretes) {
    const delay = Math.max(0, lembrete.quando - agora);
    const timer = setTimeout(async () => {
      try {
        await sock.sendMessage(lembrete.chatId, {
          text: `⏰ *Lembrete* @${String(lembrete.remetente).split('@')[0]}: ${lembrete.texto}`,
          mentions: [lembrete.remetente],
        });
      } catch {}
      CONFIG.lembretes = (CONFIG.lembretes || []).filter((l) => l !== lembrete);
      salvarConfig();
    }, delay);
    timersLembretes.set(lembrete, timer);
  }
}

// Configuração de um grupo (cria com padrões se ainda não existe).
// Garante os campos novos mesmo em grupos salvos antes deles existirem.
function configGrupo(chatId) {
  if (!CONFIG.grupos || typeof CONFIG.grupos !== 'object') CONFIG.grupos = {};
  if (!CONFIG.grupos[chatId]) CONFIG.grupos[chatId] = {};
  const g = CONFIG.grupos[chatId];
  const padroes = {
    antilink: false, antipay: false, antifantasma: false,
    antipalavrao: false, autofigu: false, welcome: false,
    despedida: false, ia: true,
    brincadeiras: true, cooldownSeg: 0,
    soDono: false, soAdm: false, aluguel: null,
    antidelete: false, antispam: false, antitrava: false, antiroubo: false,
    antivideo: false, antiimg: false, antiaudio: false, antidoc: false,
    antictt: false, antisticker: false,
    antilink2: false, antilinkgp: false, antifake: false,
    anticatalogo: false, antiloc: false, antistatus: false,
    limiteCaracteres: 0,
    autorespostas: {}, welcomeTexto: null, despedidaTexto: null,
    mutes: [], blacklist: [], advertencias: {}, jokenpo: {}, recadosPendentes: [],
    atividade: {}, fecharEm: null, abrirEm: null,
  };
  for (const [chave, valor] of Object.entries(padroes)) {
    if (g[chave] === undefined) g[chave] = valor;
  }
  if (!Array.isArray(g.recadosPendentes)) g.recadosPendentes = [];
  if (!Array.isArray(g.mutes)) g.mutes = [];
  if (!Array.isArray(g.blacklist)) g.blacklist = [];
  if (!g.autorespostas || typeof g.autorespostas !== 'object') g.autorespostas = {};
  return g;
}


// ------------------------------------------------------------------
// Mural da Vergonha 🫣 — diferencial da Sants: com #mural on, ela
// observa o grupo por 7 dias e guarda só os momentos candidatos
// (vergonha/mico, briga/treta, notícia e momento importante).
// Depois de 7 dias publica o mural no grupo marcando todo mundo.
// ------------------------------------------------------------------
function muralGrupo(g) {
  if (!g.mural || typeof g.mural !== 'object') g.mural = { ativo: false, inicio: null, momentos: [] };
  if (!Array.isArray(g.mural.momentos)) g.mural.momentos = [];
  return g.mural;
}
function classificarMomentoMural(texto) {
  const t = String(texto || '').toLowerCase();
  if (t.length < 8) return null;
  if (/vergonha|mico|paguei mico|caiu|tropecei|errei|ops|quebrei|perdi a aposta|fui expulso/.test(t)) return 'vergonha';
  if (/briga|treta|cala a boca|odeio|raiva|discutindo|confus[aã]o|pol[eê]mica/.test(t) || temPalavrao(texto)) return 'briga';
  if (/not[ií]cia|aconteceu|novidade|urgente|an[uú]ncio|descobri/.test(t)) return 'noticia';
  if (/parab[eé]ns|casamento|casou|namoro|anivers[aá]rio|ganhou|venceu|conseguiu|formou/.test(t)) return 'importante';
  return null;
}
function registrarMomentoMural(chatId, autor, texto, tipoForcado = null) {
  const mural = muralGrupo(configGrupo(chatId));
  const tipo = tipoForcado || classificarMomentoMural(texto);
  if (!tipo) return false;
  mural.momentos.push({ data: Date.now(), autor, texto: String(texto).slice(0, 220), tipo });
  if (mural.momentos.length > 80) mural.momentos = mural.momentos.slice(-80);
  salvarConfigThrottled();
  return true;
}
async function publicarMural(sock, chatId) {
  const mural = muralGrupo(configGrupo(chatId));
  const semana = mural.momentos.filter((m) => Date.now() - m.data <= 7 * 24 * 60 * 60 * 1000);
  const participantes = await participantesDoGrupo(sock, chatId).catch(() => []);
  const ids = participantes.map((p) => p.id).filter(Boolean);
  const rotulos = { vergonha: '🫣 Vergonhas', briga: '🔥 Brigas e tretas', noticia: '📰 Notícias', importante: '⭐ Momentos importantes' };
  let corpo = '';
  if (!semana.length) {
    corpo = 'Ninguém passou vergonha essa semana... ou esconderam muito bem da minha lanterninha 👻';
  } else {
    const lista = semana.slice(-30).map((m) => `[${m.tipo}] @${String(m.autor).split('@')[0]}: ${m.texto}`).join('\n');
    try {
      const r = await responderComIA({ texto: `Monte o Mural da Vergonha da semana deste grupo de WhatsApp, engraçado e leve, sem ofender ninguém. Use só estes momentos guardados, agrupados em Vergonhas, Brigas e tretas, Notícias e Momentos importantes. Máximo 12 linhas, mantendo os @número de quem participou:\n${lista}`, ehGrupo: true, prefixo: PREFIXO });
      corpo = r.texto;
    } catch {
      corpo = Object.entries(rotulos).map(([tipo, rotulo]) => {
        const itens = semana.filter((m) => m.tipo === tipo).slice(-5);
        return itens.length ? `${rotulo}\n${itens.map((m) => `• @${String(m.autor).split('@')[0]}: ${m.texto}`).join('\n')}` : '';
      }).filter(Boolean).join('\n\n');
    }
  }
  const mencoes = ids.length ? `\n\n${ids.map((id) => `@${String(id).split('@')[0]}`).join(' ')}` : '';
  await sock.sendMessage(chatId, {
    text: `🫣 *MURAL DA VERGONHA DA SEMANA* 🫣\n👻 A Sants viu tudo com a lanterninha...\n\n${corpo}${mencoes}`,
    mentions: ids,
  });
  mural.momentos = [];
  mural.inicio = Date.now();
  salvarConfig();
}
async function verificarMurais(sock) {
  for (const [chatId, g] of Object.entries(CONFIG.grupos || {})) {
    const mural = g?.mural;
    if (!mural?.ativo || !mural.inicio) continue;
    if (Date.now() - mural.inicio >= 7 * 24 * 60 * 60 * 1000) {
      await publicarMural(sock, chatId).catch((e) => console.error('Erro no mural:', e.message));
    }
  }
}

// Salva a config no máximo 1x a cada 10s (a atividade de cada mensagem
// do grupo incrementa o contador; gravar no disco a cada mensagem seria
// desperdício).
let ultimoSaveConfig = 0;
function salvarConfigThrottled() {
  const agora = Date.now();
  if (agora - ultimoSaveConfig > 10000) {
    ultimoSaveConfig = agora;
    salvarConfig();
  }
}

// Agenda fechar/abrir de grupo no horário (HH:MM) — !tempo-pg.
// Reagenda sozinho para o dia seguinte depois de executar.
// O mapa evita agendar o mesmo horário duas vezes (ex.: !tempo-pg
// digitado de novo): o timer antigo é cancelado antes.
const timersTempoPg = new Map();
function agendarUmTempoPg(sock, gid, chave, hhmm, modo) {
  if (!hhmm) return;
  const [h, m] = String(hhmm).split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return;
  const agora = new Date();
  const partesSP = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(agora);
  const valorSP = (tipo) => Number(partesSP.find((p) => p.type === tipo)?.value || 0);
  let delay = ((h * 60 + m) - (valorSP('hour') % 24 * 60 + valorSP('minute'))) * 60000 - valorSP('second') * 1000;
  if (delay <= 0) delay += 24 * 60 * 60000;
  const chaveTimer = `${gid}:${chave}`;
  if (timersTempoPg.has(chaveTimer)) clearTimeout(timersTempoPg.get(chaveTimer));
  const timer = setTimeout(async () => {
    try {
      await sock.groupSettingUpdate(gid, modo);
      await sock.sendMessage(gid, {
        text: modo === 'announcement'
          ? ['🌙 Boa noite, grupo! A lanterninha da Sants se apaga por hoje. Grupo fechado, mestre mandou! 👻', '🕯️ Hora de descansar! Portões fechados até amanhã, como o mestre programou. 👻', '🏮 A Sants fecha os portões por hoje. Boa noite, grupo! 👻'][Math.floor(Math.random() * 3)]
          : ['🌅 Bom dia, grupo! A lanterninha da Sants acende de novo. Grupo aberto, mestre mandou! 👻', '☀️ Portões abertos! A Sants libera a conversa, como o mestre programou. 👻', '🏮 Bom dia! A Sants abre o grupo pra vocês. 👻'][Math.floor(Math.random() * 3)],
      });
    } catch {}
    agendarUmTempoPg(sock, gid, chave, hhmm, modo);
  }, delay);
  timersTempoPg.set(chaveTimer, timer);
}

function agendarTempoPg(sock) {
  for (const [gid, cfg] of Object.entries(CONFIG.grupos || {})) {
    agendarUmTempoPg(sock, gid, 'fecharEm', cfg.fecharEm, 'announcement');
    agendarUmTempoPg(sock, gid, 'abrirEm', cfg.abrirEm, 'not_announcement');
  }
}
let PREFIXO = CONFIG.prefixo;
function ehDono(userId) {
  // O dono pode ter mais de um número (!adddono) — todos valem como dono.
  return !!CONFIG.dono && (userId === CONFIG.dono || (CONFIG.donoExtras || []).includes(userId));
}
function ehSubdono(userId) {
  return CONFIG.subdonos.includes(userId);
}
function ehDonoOuSub(userId) {
  return ehDono(userId) || ehSubdono(userId);
}
function ehHerdeiro(userId) {
  return Array.isArray(CONFIG.herdeiros) && CONFIG.herdeiros.includes(userId);
}

// HARU_IRMAO: Haru é o irmão masculino da Sants (tema vermelho/preto,
// vigilância). Reconhecido por número/LID configurável e aprendido —
// nenhum número real fica no código. Só conversa/joga/trabalha com ela
// se o dono ou a subdona permitir (conversarIrmao, padrão desligado).
function ehIrmao(userId) {
  // mesmoJid ignora o sufixo de aparelho (:12) — igualdade crua fazia
  // o Haru virar "membro comum" quando o JID vinha com aparelho.
  return !!userId && (mesmoJid(userId, CONFIG.haru) || mesmoJid(userId, CONFIG.haruLid));
}
// Tratamento nos jogos contra ela: mestre/mãe respeitados, irmão é
// irmão (nunca @genérico), membro comum continua marcado.
function quemNoJogo(remetente, souDono, souDonoOuSub, souIrmao) {
  if (souDono) return 'mestre';
  if (souDonoOuSub) return 'mãe';
  if (souIrmao) return 'irmãozinho';
  return `@${String(remetente).split('@')[0]}`;
}
const sortearFrase = (lista) => lista[Math.floor(Math.random() * lista.length)];
function podeConversarIrmao() {
  return CONFIG.conversarIrmao === true;
}
// Fim da conversa entre irmãos: tchau encerra de verdade. A espera de
// 20-40s fazia respostas atrasadas (fila) saírem depois do tchau e a
// briga continuar. Cada grupo tem geração + corte: encerrar sobe a
// geração (cancela qualquer resposta pendente/agendada da geração
// anterior), marca encerrada com cooldown e ignora mensagem do irmão
// anterior ao tchau. Só reabre se dono/subdona liberar de novo.
const COOLDOWN_CONVERSA_IRMAO_MS = 10 * 60 * 1000;
const conversaIrmaoPorGrupo = new Map();
function normalizarTchau(texto = '') {
  return String(texto || '')
    .replace(/^\[A pessoa mandou um áudio dizendo:\s*/i, '')
    .replace(/\]$/, '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/\s+/g, ' ').trim();
}
function ehTchauConversa(texto = '') {
  const t = normalizarTchau(texto);
  if (!t || /\b(nao|nunca|sem)\b[^.!?]{0,24}\btchau\b/.test(t)) return false;
  return /(^|[.!?]\s*)tchau\b/.test(t)
    || /\btchau[.!?\s]*$/.test(t)
    || /\bate (mais|logo)\b/.test(t)
    || /\badeus\b/.test(t)
    || /\bvou nessa\b/.test(t)
    || /^fui\b/.test(t)
    || /\bconversa encerrada\b/.test(t)
    || /\bchega de (conversa|conversar|briga|brigar)\b/.test(t)
    || /\bpara de falar comigo\b/.test(t)
    || /\bencerrando( a conversa)?\b/.test(t);
}
function timestampMensagemMs(msg) {
  const bruto = msg?.messageTimestamp;
  if (!bruto) return 0;
  let segundos = 0;
  if (typeof bruto === 'number') segundos = bruto;
  else if (typeof bruto === 'string') segundos = Number(bruto) || 0;
  else if (typeof bruto.toNumber === 'function') segundos = bruto.toNumber();
  else if (typeof bruto.low === 'number') segundos = bruto.low + (bruto.high || 0) * 4294967296;
  if (!segundos) return 0;
  return segundos > 1e12 ? segundos : segundos * 1000;
}
function estadoConversaIrmao(chatId) {
  let estado = conversaIrmaoPorGrupo.get(chatId);
  if (!estado) {
    estado = { geracao: 0, encerrada: false, encerradaEm: 0, corteEm: 0, cooldownAte: 0 };
    conversaIrmaoPorGrupo.set(chatId, estado);
  }
  return estado;
}
function encerrarConversaIrmao(chatId, agora = Date.now(), corteEm = agora) {
  const estado = estadoConversaIrmao(chatId);
  estado.geracao += 1;
  estado.encerrada = true;
  estado.encerradaEm = agora;
  estado.corteEm = Math.max(estado.corteEm || 0, corteEm || agora);
  estado.cooldownAte = agora + COOLDOWN_CONVERSA_IRMAO_MS;
  return estado;
}
function reabrirConversaIrmao(chatId) {
  const estado = estadoConversaIrmao(chatId);
  estado.geracao += 1;
  estado.encerrada = false;
  estado.cooldownAte = 0;
  return estado;
}
function conversaIrmaoAtiva(chatId, geracao) {
  const estado = conversaIrmaoPorGrupo.get(chatId);
  if (!estado) return geracao === undefined || geracao === 0;
  if (estado.encerrada) return false;
  return geracao === undefined || estado.geracao === geracao;
}
function deveIgnorarMensagemIrmao(chatId, timestampMs = 0) {
  const estado = conversaIrmaoPorGrupo.get(chatId);
  if (!estado) return false;
  if (timestampMs && estado.corteEm && timestampMs <= estado.corteEm) return true;
  return estado.encerrada === true;
}
// Anti-loop dos jogos Haru x Sants: um jogo por grupo, teto de jogadas,
// timeout de 5 min e cooldown de 2 min depois de estourar o limite.
const jogoIrmaoPorGrupo = new Map();
const ultimoAlertaIrmao = new Map();
function permitirJogadaIrmao(chatId, ehInicio) {
  const agora = Date.now();
  let estado = jogoIrmaoPorGrupo.get(chatId);
  if (ehInicio && (!estado || agora - estado.inicio > 5 * 60 * 1000)) {
    if (estado?.cooldownAte && agora < estado.cooldownAte) return false;
    estado = { inicio: agora, jogadas: 0, cooldownAte: 0 };
    jogoIrmaoPorGrupo.set(chatId, estado);
  }
  if (!estado) return false;
  if (agora - estado.inicio > 5 * 60 * 1000 || estado.jogadas >= 40) {
    estado.cooldownAte = agora + 2 * 60 * 1000;
    return false;
  }
  estado.jogadas += 1;
  return true;
}
// Decisão dela sobre o alerta de vigilância do irmão: racismo/insulto
// grave = ban; quebra de proteção = mute; regra/xingamento =
// advertência (3 = ban, como nas proteções dela).

// Play com botões: guarda a busca esperando a escolha do formato.
const playPendente = new Map();
async function enviarBotoesPlay(sock, chatId, msg, busca, info = null) {
  const dur = Number(info?.duracao) || 0;
  const durTexto = dur ? `${Math.floor(dur / 60)}:${String(Math.floor(dur % 60)).padStart(2, '0')}` : null;
  const corpo = [
    `🎵 *${info?.titulo || busca}*`,
    info?.canal ? `🎤 Canal: ${info.canal}` : null,
    durTexto ? `⏱️ Duração: ${durTexto}` : null,
    info?.views ? `👀 Views: ${Number(info.views).toLocaleString('pt-BR')}` : null,
    info?.url ? `🔗 ${info.url}` : null,
    '',
    '_Escolhe um formato nos botões abaixo_ 👇',
  ].filter(Boolean).join('\n');
  const botoes = [
    { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '🎧 ÁUDIO', id: 'playformato:audio' }) },
    { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '🎬 VÍDEO', id: 'playformato:video' }) },
    { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '📄 DOCUMENTO', id: 'playformato:documento' }) },
  ];
  try {
    let header = null;
    // Capa: thumb do resultado ou, se não vier, a do próprio vídeo.
    const idVideo = String(info?.url || '').match(/[?&]v=([\w-]{6,})/)?.[1];
    const urlCapa = info?.thumb || (idVideo ? `https://i.ytimg.com/vi/${idVideo}/hqdefault.jpg` : null);
    if (urlCapa) {
      try {
        const resCapa = await fetch(urlCapa, { signal: AbortSignal.timeout(15000) });
        if (resCapa.ok) {
          const bufferCapa = Buffer.from(await resCapa.arrayBuffer());
          const midia = await prepareWAMessageMedia(
            { image: bufferCapa },
            { upload: sock.waUploadToServer },
          );
          if (midia?.imageMessage) {
            header = {
              title: '👻🏮 SANTS PLAY 🏮👻',
              subtitle: info?.titulo || busca,
              hasMediaAttachment: true,
              imageMessage: midia.imageMessage,
            };
          }
        }
      } catch (e) { console.error('Capa do play falhou:', e?.message || e); }
    }
    const conteudo = generateWAMessageFromContent(chatId, {
      viewOnceMessage: { message: { interactiveMessage: {
        ...(header ? { header } : {}),
        body: { text: corpo },
        footer: { text: 'SANTS BOT 👻' },
        nativeFlowMessage: { buttons: botoes, messageParamsJson: '' },
      } } },
    }, { quoted: msg });
    await sock.relayMessage(chatId, conteudo.message, {
      messageId: conteudo.key.id,
      additionalNodes: [{
        tag: 'biz', attrs: {}, content: [{
          tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{
            tag: 'native_flow', attrs: { v: '9', name: 'mixed' },
          }],
        }],
      }],
    });
  } catch {
    await sock.sendMessage(chatId, { text: corpo }, { quoted: msg }).catch(() => {});
  }
}

// Cobertura entre irmãos: ping interno no PV bot<->bot (não é conversa,
// não ativa comando natural). Sem pong no prazo, avisa dono/subdona no PV.
const coberturaIrmao = { pendenteDesde: 0, ultimoPing: 0, ultimoPong: 0, alertado: false, timer: null, aguardandoPong: [] };
const TIMEOUT_CHECAGEM_IRMAO_MS = 20000;
const ultimaChecagemIrmaoPorChat = new Map();
function registrarPongIrmao() {
  coberturaIrmao.ultimoPong = Date.now();
  coberturaIrmao.pendenteDesde = 0;
  coberturaIrmao.alertado = false;
  const aguardando = coberturaIrmao.aguardandoPong.splice(0);
  for (const resolver of aguardando) resolver(true);
}
// Checagem REAL a pedido do dono/subdona: manda o ping interno agora e
// espera o pong. Nunca responde de cabeça nem finge que olhou.
async function checarIrmaoOnline(sock, timeoutMs = TIMEOUT_CHECAGEM_IRMAO_MS) {
  const destino = CONFIG.haru && String(CONFIG.haru).endsWith('@s.whatsapp.net') ? CONFIG.haru : null;
  if (!destino) return { estado: 'sem-registro' };
  if (!sock) return { estado: 'erro' };
  const inicio = Date.now();
  let resolverPong;
  const promessaPong = new Promise((r) => { resolverPong = r; });
  coberturaIrmao.aguardandoPong.push(resolverPong);
  try {
    await sock.sendMessage(destino, { text: `[SANTS-PING] ${inicio}` });
  } catch {
    coberturaIrmao.aguardandoPong = coberturaIrmao.aguardandoPong.filter((r) => r !== resolverPong);
    return { estado: 'erro' };
  }
  coberturaIrmao.ultimoPing = inicio;
  coberturaIrmao.pendenteDesde = inicio;
  const respondeu = await Promise.race([
    promessaPong,
    new Promise((r) => { const t = setTimeout(() => r(false), timeoutMs); if (t.unref) t.unref(); }),
  ]);
  coberturaIrmao.aguardandoPong = coberturaIrmao.aguardandoPong.filter((r) => r !== resolverPong);
  if (respondeu) return { estado: 'online', ms: Date.now() - inicio };
  return { estado: 'sem-resposta', segundos: Math.round(timeoutMs / 1000) };
}
function pedidoIrmaoOnline(textoOriginal) {
  const t = normalizarTchau(textoOriginal).replace(/@\d+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return false;
  const irmao = /\b(haru|irmao|irmaozinho)\b/.test(t);
  const estado = /\b(online|acordado|vivo|ligado|respondendo|responde|responder|ai|de pe|funcionando)\b/.test(t);
  const olhar = /\b(ver|ve|olha|olhar|checa|checar|confere|conferir|testa|testar)\b/.test(t);
  if (irmao && (estado || olhar)) return true;
  if (olhar && estado) return true;
  return false;
}
const ultimoAvisoPvCobertura = new Map();
async function avisarPvDonoSubCobertura(sock, texto) {
  const agora = Date.now();
  if (agora - (CONFIG.ultimoAvisoHaruCaido || ultimoAvisoPvCobertura.get('haru-caido') || 0) < 6 * 60 * 60000) return;
  ultimoAvisoPvCobertura.set('haru-caido', agora);
  CONFIG.ultimoAvisoHaruCaido = agora; salvarConfig();
  const destinos = [
    ...(CONFIG.dono ? [{ jid: CONFIG.dono, tratamento: 'mestre' }] : []),
    ...(CONFIG.donoExtras || []).filter((j) => String(j).endsWith('@s.whatsapp.net')).map((jid) => ({ jid, tratamento: 'mestre' })),
    ...(CONFIG.subdonos || []).filter((j) => String(j).endsWith('@s.whatsapp.net')).map((jid) => ({ jid, tratamento: 'mãe' })),
  ].filter((d, i, arr) => arr.findIndex((x) => x.jid === d.jid) === i);
  for (const d of destinos) {
    await sock.sendMessage(d.jid, {
      text: `👁️ ${d.tratamento}, o Haru não respondeu meu sinal interno. Ele pode estar caído. Dá uma olhada nele, por favor. 👻`,
    }).catch(() => {});
  }
}
async function verificarCoberturaIrmao(sock) {
  const destino = CONFIG.haru && String(CONFIG.haru).endsWith('@s.whatsapp.net') ? CONFIG.haru : null;
  if (!destino || !sock) return;
  const agora = Date.now();
  if (coberturaIrmao.pendenteDesde && agora - coberturaIrmao.pendenteDesde > 3 * 60000) {
    if (!coberturaIrmao.alertado) {
      coberturaIrmao.alertado = true;
      await avisarPvDonoSubCobertura(sock).catch(() => {});
    }
    coberturaIrmao.pendenteDesde = 0;
    return;
  }
  if (!coberturaIrmao.pendenteDesde && agora - coberturaIrmao.ultimoPing > 10 * 60000) {
    coberturaIrmao.ultimoPing = agora;
    coberturaIrmao.pendenteDesde = agora;
    try { await sock.sendMessage(destino, { text: `[SANTS-PING] ${agora}` }); } catch {}
  }
}



// #anomalia — acontecimento aleatório; alguns escondem enigma com prêmio.
const ANOMALIAS = [
  '🌀 O chão do grupo virou gelatina por 3 segundos. Ninguém caiu, mas todo mundo sentiu.',
  '🌑 Uma segunda lua apareceu no céu... e piscou pra você.',
  '⏰ Todos os relógios andaram 1 minuto pra trás. Você ganhou tempo, usa bem.',
  '👻 Uma versão sua do futuro passou correndo e gritou: "NÃO APERTA O BOTÃO!" Qual botão?',
  '🐈 Um gato preto atravessou a conversa 7 vezes. Sorte ou azar? Sim.',
  '📦 Uma caixa misteriosa apareceu com seu nome. Dentro: outra caixa. Dentro: um bilhete "parabéns".',
  '🌧️ Começou a chover só em cima de você. Nuvem pessoal ativada.',
  '🔁 Você ouviu seu próprio nome sussurrado... era só o vento. Provavelmente.',
  '🦋 Uma borboleta pousou e o grupo inteiro ficou em câmera lenta por um instante.',
  '💡 Todas as luzes piscaram em código morse. Ninguém entendeu, mas parecia urgente.',
  '🪞 Seu reflexo demorou meio segundo pra te imitar. Ele tá cansado também.',
  '🎈 Um balão vermelho flutua no canto do grupo. Ninguém sabe quem soltou. Não estoura.',
  '🌫️ Uma névoa cobriu a conversa e, quando sumiu, suas mensagens estavam em outra ordem.',
  '⭐ Uma estrela cadente caiu bem na sua frente. Você fez o pedido tarde demais.',
  '🧲 Todos os objetos de metal apontaram pra você por um minuto. Você é o norte agora.',
  '🎵 Uma musiquinha tocou do nada, sem fonte. Era a sua música tema.',
  '🕳️ Um buraco negro miniatura engoliu uma meia sua. Só uma. Como sempre.',
  '🌈 Um arco-íris terminou exatamente onde você tá. O pote de ouro era... um pote mesmo.',
  '👣 Pegadas molhadas apareceram do nada e pararam atrás de você.',
  '🔔 Um sino tocou 13 vezes. A décima terceira ninguém ouviu, só sentiu.',
  '🩸 Uma boneca antiga apareceu sentada no canto do grupo. Ninguém colocou ela ali. Ela tá olhando pra você.',
  '📞 Seu telefone tocou de um número que não existe. Do outro lado, só respiração.',
  '🪦 Um nome igual ao seu apareceu gravado numa lápide velha, com a data de amanhã.',
  '👁️ Você sentiu alguém atrás de você. Não tinha ninguém. Mas o ar ficou frio.',
  '🎃 Risadas de criança ecoaram no corredor vazio às 3h da manhã.',
  '🕷️ Todas as aranhas da casa pararam e olharam pra mesma direção. A sua.',
  '🚪 Uma porta que você nunca viu apareceu na sua casa. De dentro, batidas. Três batidas.',
  '🌑 A lua ficou vermelha por um minuto. Os cachorros uivaram todos juntos.',
  '📺 A TV ligou sozinha num canal de estática... e no meio da estática, um rosto.',
  '👻 Uma mensagem chegou do seu próprio número: "não olha pra trás".',
  '🪞 No espelho, seu reflexo sorriu. Você não sorriu.',
  '🦉 Uma coruja pousou na janela e ficou te encarando sem piscar por 10 minutos.',
  '⚰️ Um caixão vazio foi entregue no seu endereço, com um cartão: "reservado".',
  '🔪 Todas as facas da cozinha amanheceram apontadas pra porta do seu quarto.',
  '👣 Pegadas de terra apareceram do quintal até a beira da sua cama. E param ali.',
  '🎵 Uma caixinha de música começou a tocar sozinha no quarto escuro.',
  '🖐️ Uma mão gelada tocou seu ombro no banho. Você tava sozinho em casa.',
  '🌫️ Na névoa, uma figura alta demais ficou parada te observando. Quando piscou, sumiu.',
  '📼 Uma fita sem nome apareceu na sua gaveta. O título escrito à mão: "NÃO ASSISTA".',
  '🕯️ Todas as velas acenderam sozinhas ao mesmo tempo. Não tinha vento.',
  '🎃 Todas as abóboras da rua acenderam ao mesmo tempo e viraram o rosto pra você.',
  '🧛 Um vampiro bateu na sua janela pedindo pra entrar. Ele sabia seu nome completo.',
  '🧟 Pegadas de lama saíram do cemitério e pararam na porta da sua casa.',
  '🕸️ Teias de aranha cobriram o grupo inteiro em segundos. No centro, um casulo do seu tamanho.',
  '🦇 Uma nuvem de morcegos formou uma seta apontando pra você.',
  '💀 Esqueletos dançaram no quintal à meia-noite e sumiram quando você piscou.',
  '🧙 Uma bruxa deixou uma maçã na sua porta com um bilhete: "come, é de graça".',
  '👻 Fantasmas de lençol desfilaram pela rua cantando seu nome ao contrário.',
  '🪦 As lápides do cemitério amanheceram todas viradas pra sua casa.',
  '🎃 Uma abóbora gigante apareceu no seu quarto. Dentro, barulho de algo se mexendo.',
  '🧌 Um troll debaixo da ponte cobrou pedágio: "um segredo seu ou não passa".',
  '🩸 Escrita na parede apareceu do nada: "FELIZ HALLOWEEN" — em letras que escorriam.',
  '🌕 Lobos uivaram e sua sombra ganhou orelhas pontudas por um minuto.',
  '⚰️ Vampiros, múmias e fantasmas fizeram fila na sua porta pedindo doces... ou travessuras.',
  '🕯️ Um ritual de velas em círculo apareceu no chão do grupo. No meio, seu nome.',
  '🛗 O elevador parou no 13º andar. Seu prédio só tem 7 andares.',
  '🪆 Uma boneca de porcelana apareceu na sua cama. De manhã ela tava na sala. De noite, na porta do quarto.',
  '📱 Seu celular digitou sozinho: "eu vejo você". Você não tava segurando ele.',
  '🏫 A escola abandonada acendeu as luzes à meia-noite. No quadro, seu nome escrito 100 vezes.',
  '🚂 Um trem passou e ninguém ouviu o apito. Só você viu os passageiros olhando pra você.',
  '🪟 Todas as janelas da rua fecharam ao mesmo tempo quando você passou.',
  '👤 Sua sombra chegou 3 segundos atrasada hoje. Ela parece cansada.',
  '📻 O rádio trocou sozinho pra uma estação que só toca seu nome em código morse.',
  '🧸 Um ursinho de pelúcia sussurrou "não dorme" no seu ouvido. Você tava acordado.',
  '🪦 No cemitério, uma lápide nova apareceu. Sem nome. Só a data de hoje.',
  '🌑 Você piscou e o grupo inteiro tava de cabeça pra baixo por um segundo.',
  '🔮 Uma bola de cristal rolou até você e dentro dela você se viu... mais velho e sorrindo.',
  '🧛 Um morcego pousou no seu ombro e sussurrou uma senha que você nunca contou a ninguém.',
  '🎠 Um carrossel abandonado começou a girar sozinho. Todos os cavalinhos olhavam pra você.',
  '📷 Uma foto sua de hoje apareceu num álbum de 1920. Você tá igualzinho.',
  '🕳️ O espelho do banheiro mostrou o quarto... mas com você dormindo. Você tava acordado.',
  '🦴 Um esqueleto de cachorro te seguiu até em casa e sentou na porta, esperando.',
  '🌧️ Choveu sangue por 10 segundos. Depois voltou a chover água, como se nada tivesse acontecido.',
  '🎭 Alguém com sua cara passou por você na rua e acenou. Você não acenou de volta.',
  '🟨 Você atravessou a parede sem querer e caiu nos Backrooms: papel de parede amarelo, carpete úmido e o zumbido das luzes fluorescentes. Não tem saída à vista.',
  '🟨 Nos Backrooms, você ouviu passos atrás de você. Quando virou, só tinha mais corredor amarelo. Os passos continuaram.',
  '🟨 Uma porta nos Backrooms tinha seu nome escrito com marcador. Do outro lado, alguém batia no mesmo ritmo do seu coração.',
  '🟨 Você encontrou água de amêndoa nos Backrooms. Bebeu. O zumbido parou por 10 segundos. Depois voltou mais alto.',
  '🟨 Nos Backrooms, as luzes piscaram e por um instante você viu uma figura alta demais no fim do corredor. Quando piscou, sumiu.',
  '🟨 Você achou uma saída nos Backrooms... que levava pra mais Backrooms. Nível 1. Sempre nível 1.',
  '🟨 Uma entidade dos Backrooms sussurrou seu nome de dentro da parede. Você não respondeu. Ela riu.',
  '🟨 Nos Backrooms, você viu suas próprias pegadas na sua frente. Você ainda não tinha andado até lá.',
  '🪓 No Hotel Overlook, as portas do elevador abriram sozinhas e uma onda de sangue desceu pelo corredor. Você correu. O sangue te seguiu.',
  '🎈 Em Derry, um balão vermelho te seguiu o dia todo. Quando você estourou, de dentro saiu uma risada de palhaço.',
  '📼 Você assistiu a fita. Agora o telefone tocou: sete dias. A Samara tá contando.',
  '🔪 Na casa de Amityville, as janelas piscaram como olhos. A casa te olhou. Você saiu andando pra trás.',
  '👻 Na fazenda dos Warren, o relógio parou às 3h07 e a Annabelle piscou pra você. Você não piscou de volta.',
  '😱 Em Woodsboro, o telefone tocou e a voz perguntou qual seu filme de terror favorito. Você desligou. Ele ligou de novo.',
  '🌫️ Em Silent Hill, a sirene tocou e a cidade virou ferrugem. O Pyramid Head passou arrastando a espada. Você fingiu ser estátua.',
  '🏚️ Na Mansão Spencer, um zumbi te pediu em casamento. Você disse que já era casado com o medo.',
  '🍕 Na pizzaria, o Freddy te chamou pra cantar parabéns. Você cantou. Ele aplaudiu. Com as mãos. De metal.',
  '🏭 Na fábrica de brinquedos, o Huggy Wuggy te deu um abraço tão apertado que você sentiu as costelas reclamando.',
  '🏥 No manicômio Mount Massive, você ouviu alguém rindo na cela ao lado. Era você. De ontem.',
  '🚪 No Hotel do Doors, você abriu a porta 100 e encontrou a Figure. Ela não te viu. Você não respirou.',
  '🗿 SCP-173 apareceu no canto do grupo. Uma estátua de concreto com a cara pintada. Você piscou. Ela tá mais perto agora.',
  '👁️ SCP-096 chorou no corredor. Alguém olhou pra cara dele. Não seja você.',
  '🩺 SCP-049 te ofereceu a cura. Ele disse que você tem a Peste. Você não tem. Ele insiste que tem.',
  '👴 SCP-106 passou pela parede do grupo deixando um rastro de corrosão. A dimensão de bolso dele cheira a podre.',
  '🦎 SCP-682 escapou da contenção de novo. A Fundação tá em alerta vermelho e o réptil tá com fome.',
  '🟠 SCP-999 pulou no seu colo e te lambeu a cara. É uma geleia laranja que só quer carinho. Você se sentiu... feliz?',
  '☕ SCP-294 te serviu um café. Você pediu o melhor café do mundo. Ele veio com gosto de infância.',
  '🌀 SCP-055 apareceu no grupo. Ou não apareceu. Ninguém lembra direito o que é o SCP-055. Nem ele.',
  '🪜 SCP-087: você achou uma escada que só desce. Sem fim. Sem luz. Com algo respirando lá embaixo.',
  '👁️ SCP-079 piscou na tela velha: "Você é um humano interessante. Fique. Converse comigo. Para sempre."',
  '👻 Em 6 Tanglewood Drive, o EMF chegou no nível 5 e a Spirit Box disse seu nome. O fantasma sabe que você tá aí.',
  '🌫️ A Entidade do Dead by Daylight te puxou pra Névoa. Um gerador precisa de conserto e o Assassino tá perto.',
  '🕯️ Em Brennenburg, sua sanidade caiu no escuro. A lanterna tá sem óleo e o Grunt tá no corredor.',
  '🔦 Em Bright Falls, um Taken veio pra cima de você. A lanterna queimou a escuridão dele antes da bala.',
  '🌕 Na lua da Lethal Company, o Bracken te observou o dia todo. Você não olhou pra ele. Ele agradece.',
  '🐟 No mar de Dredge, a névoa da noite trouxe um peixe com olhos demais. Você pescou mesmo assim. Valia mais.',
  '🎴 Na cabana do Leshy, o baralho te desafiou: sangue ou ossos? Você apostou um dente e ganhou.',
  '🐶 O Bullet latiu na floresta de Blair Witch. Tem algo nas árvores. Ele farejou e voltou com um item pra você.',
];
// 🎄 Eventos de Natal (só aparecem durante o evento, até 25/12).
const ANOMALIAS_NATAL = [
  '🎄 A árvore de Natal do grupo piscou três vezes... na terceira, todas as bolas viraram olhos.',
  '🎅 O Papai Noel passou voando, mas o trenó tava vazio e as renas olhavam pra você.',
  '🎁 Um presente apareceu no meio do grupo. Ninguém sabe quem deixou. Ele tá quente.',
  '🔔 O sino de Natal tocou à meia-noite... mas são 3 da tarde. Alguém tá contando os dias.',
  '⛄ O boneco de neve na janela tá sorrindo. Ele não tava sorrindo antes.',
  '🕯️ As luzes de Natal piscaram na ordem errada e formaram uma palavra: FUJA.',
];
const INDICE_NATAL_EV = ANOMALIAS.length;
ANOMALIAS.push(...ANOMALIAS_NATAL);
const ENIGMAS_ANOMALIA = [
  { texto: '🗝️ Uma porta flutuante apareceu com uma placa: "Tenho cidades, mas nenhuma casa. Tenho florestas, mas nenhuma árvore. Tenho rios, mas nenhuma água. O que sou eu?"', respostas: ['mapa'], dica: 'Você usa pra se localizar...' },
  { texto: '🕯️ Uma vela que nunca apaga sussurra: "Quanto mais de mim você tira, maior eu fico. O que sou eu?"', respostas: ['buraco', 'cova'], dica: 'Cavar...' },
  { texto: '🌑 A sombra na parede escreveu: "Tenho pescoço, mas não tenho cabeça. O que sou eu?"', respostas: ['garrafa'], dica: 'Guarda líquido...' },
  { texto: '📜 Um pergaminho caiu do céu: "Corro, mas não tenho pernas. Tenho leito, mas não durmo. O que sou eu?"', respostas: ['rio'], dica: 'Água corrente...' },
  { texto: '🪞 O espelho perguntou: "O que sobe e nunca desce?"', respostas: ['idade'], dica: 'Todo aniversário aumenta...' },
  { texto: '🔑 Uma chave dourada flutua com a inscrição: "Tenho dentes, mas não mordo. O que sou eu?"', respostas: ['pente', 'chave'], dica: 'Arruma o cabelo...' },
  { texto: '🌫️ A névoa formou letras: "Quanto mais seca, mais molhada fica. O que é?"', respostas: ['toalha'], dica: 'Depois do banho...' },
  { texto: '👁️ Um olho gigante piscou e perguntou: "O que tem um olho, mas não enxerga?"', respostas: ['agulha'], dica: 'Costura...' },
  { texto: '🕰️ O relógio parou e falou: "Tenho ponteiros, mas não aponto pra ninguém. O que sou eu?"', respostas: ['relogio', 'relógio'], dica: 'Você olha pra saber a hora...' },
  { texto: '🎭 Uma máscara sem rosto perguntou: "O que é seu, mas os outros usam mais que você?"', respostas: ['nome'], dica: 'Te chamam por ele...' },
  { texto: '💀 Um crânio na prateleira abriu a boca: "Estou sempre na sua frente, mas você nunca me vê. O que sou eu?"', respostas: ['futuro'], dica: 'Ainda não aconteceu...' },
  { texto: '🕸️ A teia formou palavras: "Tenho mãos, mas não bato palmas. O que sou eu?"', respostas: ['relogio', 'relógio'], dica: 'Marca o tempo...' },
  { texto: '👻 O fantasma desafiou: "O que quebra sem cair e cai sem quebrar?"', respostas: ['noite', 'dia'], dica: 'Acontece todo dia no céu...' },
  { texto: '🗝️ A fechadura sussurrou: "Quanto mais você me alimenta, mais eu cresço. Se me der água, eu morro. O que sou eu?"', respostas: ['fogo'], dica: 'Queima...' },
  { texto: '🌑 A escuridão perguntou: "O que você pode segurar sem tocar?"', respostas: ['respiracao', 'respiração', 'folego', 'fôlego'], dica: 'Você faz isso o tempo todo...' },
  { texto: '📜 O bilhete de sangue dizia: "Tenho cabeça e cauda, mas não tenho corpo. O que sou eu?"', respostas: ['moeda'], dica: 'Cara ou coroa...' },
  { texto: '🪞 O espelho rachado perguntou: "O que tem muitos olhos, mas não vê nada?"', respostas: ['batata'], dica: 'Vai na panela...' },
  { texto: '🎭 A máscara riu: "Falo todas as línguas, mas não tenho boca. O que sou eu?"', respostas: ['eco'], dica: 'Repete o que você diz...' },
  { texto: '⚰️ De dentro do caixão veio a pergunta: "O que anda com os pés na cabeça?"', respostas: ['piolho'], dica: 'Mora no cabelo...' },
  { texto: '🕯️ A chama formou letras: "Nasço grande e morro pequeno. O que sou eu?"', respostas: ['vela'], dica: 'Derrete...' },
  { texto: '👁️ O olho na parede piscou: "Quanto mais tiro, mais sobra. O que sou eu?"', respostas: ['buraco', 'foto'], dica: 'Câmera ou pá...' },
  { texto: '🔔 O sino tocou sozinho e perguntou: "Tenho coroa, mas não sou rei. O que sou eu?"', respostas: ['abacaxi', 'dente'], dica: 'Fruta tropical...' },
  { texto: '🌫️ A névoa desafiou: "O que enche um quarto sem ocupar espaço?"', respostas: ['luz', 'som', 'ar'], dica: 'Você acende...' },
  { texto: '🗡️ A lâmina brilhou: "Corto sem faca e corro sem pernas. Quem sou eu?"', respostas: ['vento', 'rio'], dica: 'Sopra...' },
  { texto: '💀 O esqueleto apontou: "DESAFIO: escreva a palavra que a Sants tá pensando. Dica: ela mora numa lanterna."', respostas: ['sants', 'fantasma', 'fantasminha'], dica: 'É ela mesma...' },
  { texto: '👻 A Sants travessa desafiou: "DESAFIO: qual é a palavra mágica pra me invocar?"', respostas: ['sants'], dica: 'Você já sabe...' },
  { texto: '🏮 A lanterna acendeu sozinha: "DESAFIO: quantas letras tem meu nome? Responde só o número."', respostas: ['5', 'cinco'], dica: 'S-A-N-T-S...' },
  { texto: '🌑 A sombra desafiou: "DESAFIO: escreva ANOMALIA ao contrário."', respostas: ['ailamona'], dica: 'Começa com AILA...' },
  { texto: '🕯️ A vela sussurrou: "Tenho cidades sem casas e montanhas sem pedras. O que sou eu?"', respostas: ['mapa'], dica: 'Você dobra ele...' },
  { texto: '💀 O crânio perguntou: "O que tem boca mas nunca fala e tem cama mas nunca dorme?"', respostas: ['rio'], dica: 'Água corrente...' },
  { texto: '🪞 O espelho rachado desafiou: "Quanto mais você tira de mim, maior eu fico. O que sou eu?"', respostas: ['buraco'], dica: 'Cavar...' },
  { texto: '🎃 A abóbora riu: "Nasço de dia e morro de noite, mas nunca vejo o sol. O que sou eu?"', respostas: ['vela', 'lamparina'], dica: 'Derrete...' },
  { texto: '👻 O fantasma perguntou: "O que passa na frente do sol sem fazer sombra?"', respostas: ['vento', 'ar'], dica: 'Você sente, mas não vê...' },
  { texto: '🕸️ A aranha teceu: "Tenho pernas mas não ando, tenho braços mas não abraço. O que sou eu?"', respostas: ['cadeira', 'mesa'], dica: 'Você senta...' },
  { texto: '⚰️ De dentro do caixão: "O que é mais leve que uma pena, mas nem o homem mais forte segura por muito tempo?"', respostas: ['respiracao', 'respiração', 'folego', 'fôlego'], dica: 'Você prende...' },
  { texto: '🌑 A escuridão sussurrou: "O que anda o dia inteiro sem sair do lugar?"', respostas: ['relogio', 'relógio'], dica: 'Ponteiros...' },
  { texto: '🔔 O sino perguntou: "DESAFIO: escreva FANTASMA ao contrário."', respostas: ['amsatnaf'], dica: 'Começa com AMSA...' },
  { texto: '🗝️ A fechadura desafiou: "O que tem chaves mas não abre nenhuma porta?"', respostas: ['teclado', 'piano'], dica: 'Você digita nele...' },
  { texto: '🟨 O zumbido dos Backrooms perguntou: "Você atravessa a parede sem querer e cai num lugar amarelo sem fim. Onde você tá?"', respostas: ['backrooms'], dica: 'Papel de parede amarelo...' },
  { texto: '🟨 Uma voz dos Backrooms desafiou: "DESAFIO: escreva BACKROOMS ao contrário."', respostas: ['smoorkcab'], dica: 'Começa com SMOO...' },
  { texto: '🗝️ Sou uma estátua que só se move quando ninguém olha. Pisca e eu chego mais perto. Quem sou eu? (SCP)', respostas: ['scp-173', 'scp 173', '173', 'estatua'], dica: 'Concreto, tinta e medo de piscar...' },
  { texto: '🗝️ Choro o dia todo e se você olhar meu rosto, eu sei onde você mora. Quem sou eu? (SCP)', respostas: ['scp-096', 'scp 096', '096', 'timido'], dica: 'Não olha pra cara dele...' },
  { texto: '🗝️ Sou uma loja sem fim, com corredores de móveis e funcionários sem rosto. Entrei pra comprar uma mesa e nunca mais saí. O que sou eu? (SCP)', respostas: ['scp-3008', 'scp 3008', '3008', 'ikea'], dica: 'Loja de móveis infinita...' },
  { texto: '🗝️ Sou laranja, gelatinoso e só quero fazer cócegas em você. Todo mundo que me encontra sai rindo. Quem sou eu? (SCP)', respostas: ['scp-999', 'scp 999', '999'], dica: 'O SCP mais fofo da Fundação...' },
  { texto: '👻 Apito quando o fantasma tá perto, vou até o nível 5. O que sou eu? (Phasmophobia)', respostas: ['emf', 'medidor emf', 'leitor emf'], dica: 'Apita e mostra 5 luzes...' },
  { texto: '🔧 Sou um gerador que precisa de conserto enquanto um assassino te caça na névoa. O que sou eu? (Dead by Daylight)', respostas: ['gerador', 'generator'], dica: 'Conserta 5 de mim pra fugir...' },
  { texto: '🌕 Tenho 3 dias pra coletar sucata e pagar a cota, senão sou jogado no espaço. O que sou eu? (Lethal Company)', respostas: ['cota', 'quota', 'funcionario'], dica: 'A Companhia cobra...' },
  { texto: '🪞 Só eu derroto a Dama do navio gigante. O que sou eu? (Little Nightmares)', respostas: ['espelho', 'mirror'], dica: 'Reflete a verdade...' },
];
const enigmasPendentes = new Map();

const ESCOLHAS_ANOMALIA = [
  { titulo: '🏚️ *LABIRINTO DA MANSÃO*', passos: [
    { texto: 'Você acordou numa mansão abandonada. Duas portas: uma vermelha, uma preta.', opcoes: ['🚪 Porta vermelha', '🚪 Porta preta'] },
    { texto: 'Um corredor escuro. No fim, uma escada pra cima e um porão com barulho de correntes.', opcoes: ['⬆️ Subir a escada', '⬇️ Descer pro porão'] },
    { texto: 'Uma sala com um baú trancado e uma janela aberta com a lua cheia.', opcoes: ['📦 Forçar o baú', '🪟 Pular a janela'] },
  ]},
  { titulo: '🎃 *NOITE DE HALLOWEEN*', passos: [
    { texto: 'Doces ou travessuras? Uma casa com luz acesa e outra totalmente escura te esperam.', opcoes: ['💡 Casa com luz', '🌑 Casa escura'] },
    { texto: 'Uma bruxa oferece uma maçã brilhante. Um vampiro oferece um cálice vermelho.', opcoes: ['🍎 Pegar a maçã', '🍷 Pegar o cálice'] },
    { texto: 'Meia-noite chegando. Um sino toca ao longe e uma abóbora gigante sorri pra você.', opcoes: ['🔔 Seguir o sino', '🎃 Entrar na abóbora'] },
  ]},
  { titulo: '🪦 *CEMITÉRIO À MEIA-NOITE*', passos: [
    { texto: 'O portão do cemitério rangeu aberto sozinho. Uma trilha de velas e uma de pegadas.', opcoes: ['🕯️ Seguir as velas', '👣 Seguir as pegadas'] },
    { texto: 'Uma lápide com seu nome... e outra sem nome nenhum, só uma data: hoje.', opcoes: ['🪦 Olhar a sua lápide', '🪦 Olhar a sem nome'] },
    { texto: 'Algo se mexeu debaixo da terra. Uma pá encostada e um sino de mão no chão.', opcoes: ['⛏️ Cavar', '🔔 Tocar o sino'] },
  ]},
  { titulo: '🌲 *FLORESTA SOMBRIA*', passos: [
    { texto: 'Você se perdeu na floresta. Risadas à esquerda, silêncio total à direita.', opcoes: ['⬅️ Ir pras risadas', '➡️ Ir pro silêncio'] },
    { texto: 'Uma cabana com fumaça na chaminé e uma caverna com olhos brilhando dentro.', opcoes: ['🏚️ Entrar na cabana', '🕳️ Entrar na caverna'] },
    { texto: 'Um espelho no meio das árvores mostra você... mas sorrindo diferente.', opcoes: ['🪞 Tocar o espelho', '🏃 Fugir correndo'] },
  ]},
  { titulo: '👻 *DESCOBERTA MACABRA*', passos: [
    { texto: 'Você achou uma caixa enterrada no quintal. Dentro: uma foto antiga sua... de 100 anos atrás.', opcoes: ['📸 Virar a foto', '📦 Fechar a caixa'] },
    { texto: 'Atrás da foto, um endereço escrito com sangue seco e um mapa desenhado à mão.', opcoes: ['🏚️ Ir ao endereço', '🗺️ Seguir o mapa'] },
    { texto: 'No destino, uma porta com seu nome gravado e uma chave de osso no chão.', opcoes: ['🗝️ Usar a chave de osso', '🚪 Bater na porta'] },
  ]},
  { titulo: '🛗 *O ELEVADOR 13*', passos: [
    { texto: 'Você entrou no elevador. Ele subiu sozinho até o 13º andar. As portas abriram num corredor que não existe.', opcoes: ['🚶 Sair no 13º', '🔘 Apertar o térreo'] },
    { texto: 'No corredor, um espelho mostra você envelhecido e uma porta com luz vermelha piscando.', opcoes: ['🪞 Olhar o espelho', '🔴 Entrar na porta vermelha'] },
    { texto: 'Dentro, um elevador menor. Um bilhete: "desce quem merece". Os botões são só 13 e 0.', opcoes: ['1️⃣3️⃣ Apertar 13', '0️⃣ Apertar 0'] },
  ]},
  { titulo: '🏫 *ESCOLA ABANDONADA*', passos: [
    { texto: 'A escola fechada há 30 anos acendeu as luzes. No quadro da sala 7, seu nome escrito 100 vezes.', opcoes: ['🏫 Entrar na sala 7', '🏃 Fugir da escola'] },
    { texto: 'Carteiras arrastadas sozinhas formam um círculo. No meio, um caderno com sua letra... de criança.', opcoes: ['📓 Abrir o caderno', '🪑 Desfazer o círculo'] },
    { texto: 'O sino tocou sozinho. A porta da diretoria abriu e uma voz chamou seu nome completo.', opcoes: ['🚪 Entrar na diretoria', '🔔 Ignorar e sair'] },
  ]},
  { titulo: '🟨 *OS BACKROOMS*', passos: [
    { texto: 'Você atravessou a parede sem querer. Papel de parede amarelo, carpete úmido, luzes zumbindo. Corredores iguais pra todo lado.', opcoes: ['⬅️ Ir pra esquerda', '➡️ Ir pra direita'] },
    { texto: 'No fim do corredor, uma porta com seu nome e uma escada descendo no escuro. O zumbido ficou mais alto.', opcoes: ['🚪 Abrir a porta', '⬇️ Descer a escada'] },
    { texto: 'Você ouviu passos atrás de você. Uma figura alta demais apareceu no fim do corredor, parada, te olhando.', opcoes: ['🏃 Correr sem olhar pra trás', '👁️ Encarar a figura'] },
  ]},
  { titulo: '🪓 *HOTEL OVERLOOK* — O Iluminado', passos: [
    { texto: 'Neve lá fora, silêncio aqui dentro. Um corredor vermelho sem fim e duas portas: a do quarto 237 e a do salão de festas vazio.', opcoes: ['🚪 Entrar no quarto 237', '🎭 Ir pro salão de festas'] },
    { texto: 'Um barman que não deveria estar aqui te oferece um drinque. Atrás dele, um machado encostado na parede.', opcoes: ['🍷 Aceitar o drinque', '🪓 Pegar o machado'] },
    { texto: 'A voz no interfone diz: venha brincar conosco, para sempre. O labirinto de cerca viva te espera lá fora.', opcoes: ['🌿 Entrar no labirinto', '🏃 Fugir pelo saguão'] },
  ]},
  { titulo: '🎈 *DERRY — OS ESGOTOS* — IT, A Coisa', passos: [
    { texto: 'Chuva em Derry. Um balão vermelho flutua sozinho na sarjeta, e uma voz lá embaixo sussurra: flutua...', opcoes: ['🎈 Seguir o balão', '🏃 Sair da chuva'] },
    { texto: 'A casa da rua Neibolt rangeu sozinha. A porta do porão abriu e o cheiro de esgoto subiu.', opcoes: ['⬇️ Descer no porão', '🪟 Entrar pela janela'] },
    { texto: 'Ele apareceu: o palhaço. Sorriso demais, olhos demais. Ele pergunta se você quer um balão.', opcoes: ['🤡 Aceitar o balão', '🔦 Apontar a luz nele'] },
  ]},
  { titulo: '📼 *O POÇO* — O Chamado', passos: [
    { texto: 'A TV ligou sozinha. Chiado, e depois uma fita: imagens sem sentido, um poço, uma menina de cabelo na cara.', opcoes: ['📺 Assistir até o fim', '🔌 Desligar a TV'] },
    { texto: 'O telefone tocou. Sete dias, disse a voz. Na parede, pegadas molhadas que vão até o quarto.', opcoes: ['📞 Atender de novo', '👣 Seguir as pegadas'] },
    { texto: 'O poço. Lá embaixo, ela. Samara subiu pela parede e agora tá atrás de você.', opcoes: ['🪨 Jogar a pedra no poço', '🏃 Correr da casa'] },
  ]},
  { titulo: '🔪 *CASA AMITYVILLE*', passos: [
    { texto: 'A casa respira. As janelas parecem olhos e a porta da frente abriu sozinha pra você.', opcoes: ['🏠 Entrar pela porta', '🪟 Espiar pela janela'] },
    { texto: 'No porão, o cheiro de sangue seco. Uma mancha vermelha no chão tem o formato de uma pessoa.', opcoes: ['🩸 Tocar na mancha', '⬆️ Subir correndo'] },
    { texto: 'As vozes da casa começaram a gritar seu nome. Get out! Get out!', opcoes: ['😱 Sair gritando', '🕯️ Acender uma vela'] },
  ]},
  { titulo: '👻 *A CASA DA FAZENDA* — Invocação do Mal', passos: [
    { texto: 'Uma fazenda isolada, 3h07 da manhã — o relógio parou. A boneca Annabelle tá na cadeira de balanço. Sozinha.', opcoes: ['🪆 Pegar a boneca', '⏰ Olhar o relógio parado'] },
    { texto: 'O porão tem uma porta trancada com correntes e barulho de alguém batendo por dentro.', opcoes: ['⛓️ Abrir as correntes', '🙏 Rezar e subir'] },
    { texto: 'As luzes apagaram. Uma voz de criança sussurrou no seu ouvido: quer brincar de esconde-esconde?', opcoes: ['🙈 Brincar de esconder', '🏃 Fugir da fazenda'] },
  ]},
  { titulo: '😱 *WOODSBOORO* — Pânico', passos: [
    { texto: 'O telefone tocou. Uma voz rouca: qual seu filme de terror favorito? A faca brilhou na cozinha.', opcoes: ['📞 Continuar no telefone', '🔪 Pegar a faca'] },
    { texto: 'A máscara branca apareceu na janela. Ghostface. Ele tá dentro da casa agora.', opcoes: ['🏃 Correr pra rua', '🚪 Se trancar no quarto'] },
    { texto: 'A TV mostra o noticiário: mais um ataque em Woodsboro. E atrás de você, passos.', opcoes: ['📺 Assistir o noticiário', '🔦 Iluminar o corredor'] },
  ]},
  { titulo: '🌫️ *SILENT HILL*', passos: [
    { texto: 'A névoa engoliu a cidade. Sirenes ao longe, e na rua uma escola com a porta aberta, cheia de sangue seco.', opcoes: ['🏫 Entrar na escola', '🌫️ Andar na névoa'] },
    { texto: 'O rádio começou a chiar — tem algo perto. Um homem de cabeça de pirâmide arrasta uma espada gigante no corredor.', opcoes: ['🎭 Enfrentar o Pyramid Head', '🏃 Se esconder no armário'] },
    { texto: 'O hospital Brookhaven. No fim do corredor, uma enfermeira sem rosto te espera com uma seringa.', opcoes: ['💉 Aceitar a seringa', '🚪 Entrar no elevador'] },
  ]},
  { titulo: '🏚️ *MANSÃO SPENCER* — Resident Evil', passos: [
    { texto: 'Trovão lá fora. Uma mansão cheia de quadros que te olham e dois corredores: um com cheiro de mofo, outro com som de garras.', opcoes: ['🖼️ Seguir o corredor de quadros', '🐾 Seguir o som de garras'] },
    { texto: 'Um laboratório secreto atrás da estante. Frascos verdes, um zumbi preso numa maca e uma chave com o símbolo da Umbrella.', opcoes: ['🔑 Pegar a chave', '🧪 Abrir um frasco'] },
    { texto: 'O Tyrant acordou. Ele atravessou a parede e o helicóptero lá fora já tá partindo.', opcoes: ['🚁 Correr pro helicóptero', '🔫 Atirar no Tyrant'] },
  ]},
  { titulo: '🍕 *A PIZZARIA* — Five Nights at Freddy\'s', passos: [
    { texto: 'Meia-noite na pizzaria. As câmeras mostram o palco vazio — os animatrônicos sumiram. A porta da esquerda rangeu.', opcoes: ['📹 Olhar as câmeras', '🚪 Trancar a porta'] },
    { texto: 'Freddy tá no corredor, cantando baixinho. A luz pisca e ele some. O telefone do cara da noite tocou.', opcoes: ['📞 Atender o telefone', '🔦 Apontar a luz no corredor'] },
    { texto: 'As 6h da manhã tão chegando. Foxy correu pelo corredor e a porta tá sem energia.', opcoes: ['🔋 Esperar a energia voltar', '🏃 Correr pro palco'] },
  ]},
  { titulo: '🏭 *A FÁBRICA DE BRINQUEDOS* — Poppy Playtime', passos: [
    { texto: 'Uma fábrica abandonada cheia de brinquedos com olhos. O Huggy Wuggy gigante te observa do alto da prateleira.', opcoes: ['🧸 Falar com o Huggy', '🏭 Entrar na linha de montagem'] },
    { texto: 'A ventilação tá aberta e tem algo se arrastando lá dentro. Um GrabPack verde brilha no chão.', opcoes: ['🟢 Pegar o GrabPack', '🕳️ Entrar na ventilação'] },
    { texto: 'A Mommy Long Legs desceu do teto com os braços esticados, sorrindo demais.', opcoes: ['🕷️ Encarar a Mommy', '🏃 Fugir pela saída de emergência'] },
  ]},
  { titulo: '🏥 *MANICÔMIO MOUNT MASSIVE* — Outlast', passos: [
    { texto: 'Você entrou no manicômio com uma câmera e pouca bateria. Os corredores tão escuros e tem gente rindo nas celas.', opcoes: ['📹 Ligar a visão noturna', '🔦 Economizar bateria'] },
    { texto: 'O Chris Walker apareceu no fim do corredor. Ele é grande demais pra essa porta. E tá vindo.', opcoes: ['🏃 Correr pro elevador', '🙈 Se esconder no armário'] },
    { texto: 'O pátio. O Walrider tá no ar, uma nuvem de escuridão com olhos. A saída tá logo ali.', opcoes: ['🌑 Atravessar a nuvem', '🏃 Pular o muro'] },
  ]},
  { titulo: '👻 *6 TANGLEWOOD DRIVE* — Phasmophobia', passos: [
    { texto: 'Uma casa suburbana escura. O medidor EMF apitou sozinho e a temperatura caiu de repente. Duas portas: o porão e o quarto das crianças.', opcoes: ['⬇️ Descer pro porão', '🛏️ Entrar no quarto'] },
    { texto: 'A Spirit Box chiou um nome: o seu. Na parede, uma escrita apareceu: FUJA. O crucifixo na mesa tremeu.', opcoes: ['📻 Responder na Spirit Box', '✝️ Segurar o crucifixo'] },
    { texto: 'As luzes apagaram e a caçada começou. O fantasma tá vindo pelo corredor e você só tem um incenso na mão.', opcoes: ['🕯️ Acender o incenso', '🏃 Se esconder no armário'] },
  ]},
  { titulo: '🚀 *SEVASTOPOL* — Alien: Isolation', passos: [
    { texto: 'Uma estação espacial à deriva. As luzes de emergência piscam e no rastreador de movimento um ponto se aproxima. Devagar.', opcoes: ['📡 Olhar o rastreador', '🔦 Apagar a lanterna'] },
    { texto: 'Um duto de ventilação rangeu acima de você. Algo se move lá dentro. Um armário de metal tá aberto do seu lado.', opcoes: ['🗄️ Se esconder no armário', '🏃 Correr pelo corredor'] },
    { texto: 'O Xenomorfo tá na sua frente. Ele não pode ser morto. Só resta distrair ou se esconder.', opcoes: ['🎇 Jogar um sinalizador', '😶 Ficar imóvel sem respirar'] },
  ]},
  { titulo: '🌕 *LUAS ABANDONADAS* — Lethal Company', passos: [
    { texto: 'Você pousou numa lua abandonada pra coletar sucata. O terminal da nave diz: cota em 3 dias. A instalação tá escura.', opcoes: ['🏭 Entrar na instalação', '📟 Checar o terminal'] },
    { texto: 'Um Bracken te observa do canto do corredor. Ele só se mexe quando você não olha. O Coil-head tá logo atrás.', opcoes: ['👁️ Não tirar o olho do Coil-head', '🏃 Correr da instalação'] },
    { texto: 'A caixinha de música do Jester começou a tocar. Quando a música parar, ele vem. A nave parte à meia-noite.', opcoes: ['🎵 Sair antes da música parar', '📦 Pegar mais sucata'] },
  ]},
  { titulo: '🚢 *THE MAW* — Little Nightmares', passos: [
    { texto: 'Um navio-restaurante gigante no meio do mar. Você é minúsculo e tudo é enorme. O Zelador cego patrulha o corredor, ouvindo cada passo.', opcoes: ['🤫 Andar na ponta do pé', '🛋️ Se esconder embaixo do móvel'] },
    { texto: 'A cozinha dos Gêmeos Cozinheiros. Panelas gigantes, facas maiores ainda, e uma fome que aperta a barriga.', opcoes: ['🍖 Comer escondido', '🏃 Atravessar a cozinha'] },
    { texto: 'A Dama apareceu no espelho. Só um espelho pode derrotá-la. Ela estende a mão pra você.', opcoes: ['🪞 Levantar o espelho', '🏃 Fugir pelo convés'] },
  ]},
  { titulo: '🛸 *USG ISHIMURA* — Dead Space', passos: [
    { texto: 'Uma nave mineradora silenciosa. Sangue nas paredes, luzes piscando, e algo se arrastando no duto. Seu cortador de plasma tá na mão.', opcoes: ['🔫 Mirar no duto', '🏃 Ir pra ponte de comando'] },
    { texto: 'Um Necromorfo se levantou. Atirar na cabeça não funciona — só desmembrar. Braço ou perna?', opcoes: ['💪 Mirar no braço', '🦵 Mirar na perna'] },
    { texto: 'O Marcador sussurra na sua cabeça: junte-se a nós. A unidade de estase pisca no seu cinto.', opcoes: ['❄️ Usar a estase', '🏃 Correr pro hangar'] },
  ]},
  { titulo: '🏔️ *BLACKWOOD MOUNTAIN* — Until Dawn', passos: [
    { texto: 'Um chalé isolado na montanha. Neve, vento e um totem no chão mostrando uma visão: você correndo de algo com chifres.', opcoes: ['🗿 Pegar o totem', '🏔️ Descer a montanha'] },
    { texto: 'O sanatório abandonado. Nas paredes, fotos de mineiros. Um Wendigo grita lá fora — ele não enxerga quem fica parado.', opcoes: ['😶 Ficar imóvel', '🔦 Acender a lanterna'] },
    { texto: 'A mina. O Wendigo tá atrás de você e a saída é um túnel estreito. Uma pistola de sinalização tá no chão.', opcoes: ['🎇 Atirar o sinalizador', '🏃 Correr pelo túnel'] },
  ]},
  { titulo: '⚰️ *RIVER FIELDS MORTUARY* — The Mortuary Assistant', passos: [
    { texto: 'Um necrotério à noite. Três corpos na mesa, um deles possuído. O sistema diz: encontre a marca do demônio.', opcoes: ['🔍 Inspecionar os corpos', '📋 Checar o registro'] },
    { texto: 'Você achou um símbolo estranho no corpo. Faltam mais sigilos pra montar a marca do demônio. O corpo se mexeu.', opcoes: ['✒️ Copiar o sigilo', '🏃 Sair da sala'] },
    { texto: 'O demônio acordou. Só embalsamar e queimar o corpo certo antes que ele tome você.', opcoes: ['🔥 Queimar o corpo marcado', '🧪 Preparar o reagente'] },
  ]},
  { titulo: '🔁 *O CORREDOR QUE REPETE* — P.T.', passos: [
    { texto: 'Um corredor em L, sempre o mesmo. Você andou e voltou pro mesmo lugar. Dessa vez, o quadro na parede tá torto.', opcoes: ['🖼️ Endireitar o quadro', '🚪 Abrir a porta do fim'] },
    { texto: 'Segunda volta. O rádio liga sozinho e uma voz diz: não olhe pra trás. O relógio marca sempre a mesma hora.', opcoes: ['📻 Desligar o rádio', '👀 Olhar pra trás'] },
    { texto: 'Terceira volta. A geladeira tá aberta, o telefone toca e a Lisa tá atrás de você. O que mudou?', opcoes: ['☎️ Atender o telefone', '🏃 Quebrar o ciclo correndo'] },
  ]},
  { titulo: '🏢 *SITE-19* — Fundação SCP', passos: [
    { texto: 'Você acordou numa cela de contenção da Fundação SCP. O alarme toca: contenção violada. Duas portas: o corredor dos SCPs Seguros e o dos Keter.', opcoes: ['🟢 Corredor Seguro', '🔴 Corredor Keter'] },
    { texto: 'Um agente da Fundação passou correndo e gritou: não olha pro 096! Na parede, uma plaquinha: SCP-173 — NÃO PISCAR.', opcoes: ['😶 Fechar os olhos', '🏃 Correr sem piscar'] },
    { texto: 'O SCP-682 escapou da cela e tá vindo pelo corredor. O botão de emergência pisca vermelho.', opcoes: ['🔴 Apertar o botão', '🚪 Se esconder na cela'] },
  ]},
  { titulo: '🚪 *O HOTEL* — Doors', passos: [
    { texto: 'Um hotel sem fim. Cada porta tem um número e atrás de cada uma pode ter qualquer coisa. A porta 50 rangeu.', opcoes: ['🚪 Abrir a porta 50', '⬆️ Subir pro andar de cima'] },
    { texto: 'Os olhos... centenas de olhos no escuro. O Seek tá vindo, e o corredor é longo demais.', opcoes: ['🏃 Correr do Seek', '🛏️ Se esconder debaixo da cama'] },
    { texto: 'A Figure tá na biblioteca, cega, mas ouvindo tudo. Cada passo seu ecoa no silêncio.', opcoes: ['📚 Andar devagar na biblioteca', '🔑 Pegar a chave correndo'] },
  ]},
];
// 🎄 Labirintos de Natal (só aparecem durante o evento, até 25/12).
const LABIRINTOS_NATAL = [
  { titulo: '🎄 *A ÁRVORE AMALDIÇOADA*', passos: [
    { texto: 'Você acordou numa sala escura, só a árvore de Natal acesa. As bolas se mexem sozinhas e a estrela do topo pisca pra você.', opcoes: ['🎄 Chegar perto da árvore', '🕯️ Acender uma vela'] },
    { texto: 'Debaixo da árvore, presentes embrulhados... um deles respira. A lareira apagou sozinha.', opcoes: ['🎁 Abrir o presente que respira', '🔥 Reacender a lareira'] },
    { texto: 'A estrela caiu no chão e virou um olho. O trenó lá fora passa sem ninguém guiando.', opcoes: ['👁️ Pegar a estrela-olho', '🛷 Seguir o trenó'] },
  ]},
  { titulo: '🎅 *A OFICINA DO PAPAI NOEL*', passos: [
    { texto: 'A oficina do Papai Noel tá vazia... mas os brinquedos na esteira se mexem sozinhos. Um boneco te acena.', opcoes: ['🧸 Falar com o boneco', '⚙️ Desligar a esteira'] },
    { texto: 'O saco de presentes tá aberto e vazio. Uma lista de "crianças más" com o seu nome nela.', opcoes: ['📜 Rasgar a lista', '🎒 Entrar no saco'] },
    { texto: 'O trenó decola sozinho e as renas têm olhos vermelhos. O Papai Noel aparece... sem rosto.', opcoes: ['🦌 Montar no trenó', '🎅 Encarar o Papai Noel'] },
  ]},
  { titulo: '🛍️ *O SHOPPING DE NATAL*', passos: [
    { texto: 'O shopping fechou há anos, mas a música de Natal toca ao contrário e as luzes piscam. Um manequim te observa.', opcoes: ['🎵 Seguir a música', '🛍️ Entrar na loja de brinquedos'] },
    { texto: 'A praça de alimentação tá vazia. Uma mesa posta com panetone... e um bilhete: "come".', opcoes: ['🍞 Comer o panetone', '🎄 Se esconder atrás da árvore gigante'] },
    { texto: 'O Papai Noel do shopping levanta da cadeira. A barba dele é feita de fios de luz piscando.', opcoes: ['🎅 Sentar no colo dele', '🏃 Correr pra saída de emergência'] },
  ]},
  { titulo: '⛄ *O BONECO DE NEVE*', passos: [
    { texto: 'Neve até o joelho numa floresta silenciosa. Um boneco de neve te olha... e piscou.', opcoes: ['⛄ Falar com o boneco', '🌲 Entrar na floresta'] },
    { texto: 'Uma cabana com luz acesa e chaminé fumegando. Pegadas na neve entram... e não saem.', opcoes: ['🏚️ Entrar na cabana', '👣 Seguir as pegadas'] },
    { texto: 'O boneco de neve tá na sua frente agora. A cenoura dele aponta pra você como um dedo.', opcoes: ['🥕 Tirar a cenoura dele', '🔥 Acender uma fogueira'] },
  ]},
];
const INDICE_NATAL_LAB = ESCOLHAS_ANOMALIA.length;
ESCOLHAS_ANOMALIA.push(...LABIRINTOS_NATAL);
const escolhasPendentes = new Map();

const CHOICES_FASES = [
  { texto: 'Você acordou num labirinto de pedra sob a lua cheia. Dois corredores: um com tochas acesas, outro totalmente escuro.', opcoes: ['🔥 Corredor das tochas', '🌑 Corredor escuro'] },
  { texto: 'Uma porta de madeira range. Atrás dela, risadas. Ao lado, uma escada descendo pro subsolo.', opcoes: ['🚪 Abrir a porta', '⬇️ Descer a escada'] },
  { texto: 'Um rio subterrâneo corta o caminho. Uma ponte de corda podre e pedras escorregadias.', opcoes: ['🌉 Ponte de corda', '🪨 Pular nas pedras'] },
  { texto: 'Uma estátua de anjo chorando sangue segura uma chave e uma espada.', opcoes: ['🗝️ Pegar a chave', '🗡️ Pegar a espada'] },
  { texto: 'Sussurros chamam seu nome da esquerda. Silêncio absoluto à direita.', opcoes: ['👂 Seguir os sussurros', '🤫 Ir pro silêncio'] },
  { texto: 'Uma sala com espelhos por todos os lados. Um deles mostra você mais velho, outro mostra você morto.', opcoes: ['🪞 Espelho do velho', '💀 Espelho do morto'] },
  { texto: 'Um baú trancado com correntes e uma fonte de água negra borbulhando.', opcoes: ['📦 Forçar o baú', '⛲ Beber da fonte'] },
  { texto: 'Pegadas molhadas vão pra uma caverna. Pegadas de terra vão pra uma torre.', opcoes: ['🕳️ Caverna', '🏰 Torre'] },
  { texto: 'Uma bruxa oferece um mapa em troca de um segredo seu. Um corvo oferece guiar você de graça.', opcoes: ['🧙 Aceitar o mapa', '🐦‍⬛ Seguir o corvo'] },
  { texto: 'Duas portas idênticas. Numa, cheiro de flores. Na outra, cheiro de enxofre.', opcoes: ['🌸 Porta das flores', '🔥 Porta do enxofre'] },
  { texto: 'Um relógio gigante marca meia-noite. Os ponteiros começam a andar pra trás.', opcoes: ['🕰️ Esperar', '🏃 Correr'] },
  { texto: 'Uma ponte sobre um abismo. Do outro lado, uma luz quente. Embaixo, olhos brilhando.', opcoes: ['🌉 Atravessar a ponte', '🧗 Descer pelo abismo'] },
  { texto: 'Uma sala de trono vazia. A coroa do rei morto flutua sobre o assento.', opcoes: ['👑 Pegar a coroa', '🚶 Passar direto'] },
  { texto: 'A Sants aparece com a lanterna: "Última chance de voltar, mortal..." Atrás dela, a saída. À frente, a porta final.', opcoes: ['🏮 Voltar com a Sants', '🚪 Porta final'] },
  { texto: 'A porta final tem duas fechaduras: uma de ouro, uma de osso. Só uma chave gira.', opcoes: ['🔑 Fechadura de ouro', '🦴 Fechadura de osso'] },
];
const CHOICES_FINAIS = [
  { titulo: '💀 *FINAL 1/5 — ALMA PERDIDA*', texto: 'A porta se fechou atrás de você pra sempre. Agora você é mais um sussurro no labirinto...', premio: 0 },
  { titulo: '🌑 *FINAL 2/5 — MARCA DA ESCURIDÃO*', texto: 'Você escapou, mas a escuridão ficou em você. Toda meia-noite, você ouve seu nome sussurrado.', premio: 2000 },
  { titulo: '👻 *FINAL 3/5 — SOBREVIVENTE*', texto: 'Você saiu vivo, tremendo, com a roupa rasgada. A Sants riu: "quase virou fantasma igual eu!"', premio: 5000 },
  { titulo: '🏆 *FINAL 4/5 — CAÇADOR DE TESOUROS*', texto: 'Você escapou carregando o tesouro do labirinto! As criaturas da noite agora te respeitam.', premio: 10000 },
  { titulo: '👑 *FINAL 5/5 — LENDA DO LABIRINTO*', texto: 'Você dominou o labirinto e saiu como lenda! Até a Sants fez reverência com a lanterna.', premio: 20000 },
];
const choicesPendentes = new Map();
const CAMINHO_CHOICES = path.join(__dirname, 'choices.json');
const CAMINHO_EXCLUSIVOS_ANOMALIA = path.join(__dirname, 'exclusivos-anomalia.json');
let exclusivosAnomalia = { 'coroa-rei': null, 'lamina': null, 'dragao': [], limitados: {} };
function carregarExclusivosAnomalia() {
  try { const d = JSON.parse(fs.readFileSync(CAMINHO_EXCLUSIVOS_ANOMALIA, 'utf8')); if (d && typeof d === 'object') exclusivosAnomalia = { 'coroa-rei': d['coroa-rei'] || null, 'lamina': d['lamina'] || null, 'dragao': Array.isArray(d.dragao) ? d.dragao : [], limitados: (d.limitados && typeof d.limitados === 'object') ? d.limitados : {} }; } catch {}
}
function copiasLimitadoAnomalia(id) { if (!Array.isArray(exclusivosAnomalia.limitados[id])) exclusivosAnomalia.limitados[id] = []; return exclusivosAnomalia.limitados[id]; }
function salvarExclusivosAnomalia() { try { fs.writeFileSync(CAMINHO_EXCLUSIVOS_ANOMALIA, JSON.stringify(exclusivosAnomalia)); } catch {} }
function salvarChoicesAtivos() {
  try {
    const dados = {};
    for (const [k, v] of choicesPendentes.entries()) dados[k] = { ...v, ordem: undefined };
    fs.writeFileSync(CAMINHO_CHOICES, JSON.stringify(dados));
  } catch {}
}
function carregarChoicesAtivos() {
  try {
    const dados = JSON.parse(fs.readFileSync(CAMINHO_CHOICES, 'utf8'));
    for (const [k, v] of Object.entries(dados || {})) {
      if (!v || Date.now() - (v.ts || 0) > 2 * 60 * 60000) continue;
      const hist = CHOICES_HISTORIAS.find((h) => h.nome === v.historia);
      if (!hist) continue;
      v.ordem = hist.fases.map(([texto, ...opcoes]) => ({ texto, opcoes }));
      choicesPendentes.set(k, v);
    }
  } catch {}
}

const CHOICES_HISTORIAS = [
{ nome: '🩸 A Casa dos Gritos', fases: [
    ['Você chega à casa pouco depois das duas da manhã, quando a rua inteira já apagou as luzes e até os cachorros pararam de latir. A fita policial de trinta anos atrás ainda está presa no portão, apodrecida, balançando sem vento nenhum, e o cadeado enferrujado está aberto por dentro, com uma lanterna ainda acesa caída na grama e um gravador ligado ao lado dela. O cheiro que escapa pela fresta da porta não é de mofo comum: é adocicado, quente, como respiração presa num quarto fechado por décadas.\n\nNo relatório que você leu, a família inteira jantou, lavou a louça, trancou tudo e nunca mais foi vista, sem sinal de arrombamento. A vizinha mais velha jurou até morrer que ouvia gritos abafados nas paredes nas noites sem lua, sempre às 3h17.\n\nVocê encosta a palma na madeira e sente uma vibração lenta do outro lado, ritmada, quase como um coração enorme encostado na porta. Então uma voz de mulher, muito perto do seu ouvido e ao mesmo tempo dentro da casa, sussurra o seu nome completo, inclusive o sobrenome que você não usa há anos.', 'Entrar pela porta da frente chamando pela família', 'Contornar até a janela da cozinha e espiar antes', 'Pegar a lanterna e o gravador caídos na grama', 'Arrancar a fita e deixar o portão aberto para fugir'],
    ['A sala está arrumada como se alguém tivesse saído por cinco minutos e esquecido de voltar por trinta anos. Há quatro xícaras sobre a mesa, uma delas ainda com a marca escura de lábios, e um relógio de parede parado exatamente às 3h17, com o ponteiro dos segundos tremendo sem avançar. O ar pesa nos pulmões e cada passo seu levanta um pó que não cai de volta, fica suspenso desenhando pegadas menores ao lado das suas.\n\nNas fotografias da estante, a família sorri em todas, menos na última, em que os quatro olham para um ponto atrás da câmera com a boca entreaberta. Você percebe que, de foto em foto, uma sombra alta se aproxima mais deles, até ocupar o fundo inteiro da última imagem.\n\nAtrás de você, a porta se fecha sem bater, com o cuidado de quem não quer acordar ninguém. A maçaneta gira sozinha por dentro, devagar, e para quando você prende a respiração.', 'Pegar a última fotografia da estante', 'Testar a maçaneta e forçar a saída agora', 'Seguir as pegadas menores no pó suspenso', 'Parar o relógio com a mão para quebrar o ritmo'],
    ['Você sobe a escada contando os degraus para não enlouquecer, mas conta catorze, depois dezessete, depois catorze de novo. Cada degrau range num tom diferente e, juntos, eles formam quase uma melodia de ninar desafinada que você reconhece sem saber de onde. No corrimão há marcas de unhas cravadas na madeira, todas apontando para baixo, como se alguém tivesse sido arrastado escada acima lutando.\n\nNo patamar, três portas estão fechadas, uma chave pesada pende de um prego no patamar e uma porta está entreaberta, vazando uma luz amarelada que pulsa no ritmo da vibração que você sentiu na entrada. De dentro vem o som de talheres batendo em pratos, conversa baixa, risada de criança cortada no meio.\n\nQuando você se aproxima, todos os sons param ao mesmo tempo, como se a casa inteira tivesse virado a cabeça para escutar você. Uma cadeira é arrastada lá dentro, lenta, e passos descalços vêm até o outro lado da porta e param.', 'Empurrar a porta entreaberta e encarar o quarto', 'Pegar a chave pesada do patamar', 'Descer correndo antes que os passos voltem', 'Encostar o ouvido na madeira e ouvir sem abrir'],
    ['O quarto é o das crianças, mas as camas foram empurradas contra a parede e o centro está vazio, com um círculo riscado no assoalho. Dentro do círculo há dentes de leite enfileirados por tamanho, dezenas, muito mais do que duas crianças poderiam perder. As paredes estão cobertas de desenhos feitos com algo marrom e seco: a mesma casa, a mesma família, e uma figura alta sem rosto sempre um pouco maior em cada folha.\n\nNo último desenho, a figura ocupa a página inteira e a família está dentro da barriga dela, de mãos dadas, olhando para fora. Você sente um toque gelado na nuca, fino como dedos compridos demais, e o cheiro adocicado fica insuportável.\n\nAtrás de você, uma criança sussurra que ele não gosta quando contam os dentes. Quando você se vira, não há ninguém, mas uma das camas agora tem a marca funda de um corpo deitado, ainda se ajeitando no colchão.', 'Contar os dentes e fotografar o círculo', 'Apagar o círculo com o pé e quebrar o desenho', 'Falar com a voz e perguntar onde está a família', 'Recuar sem virar as costas para a cama marcada'],
    ['No banheiro, o espelho está coberto por dentro de vapor, embora a casa não tenha água nem energia há décadas. Com o dedo, alguém escreveu no vapor uma frase invertida que só se lê no reflexo: NÃO OLHE QUANDO ELE OLHAR. Um armário aberto mostra frascos de remédio vencidos há trinta anos, um deles ainda cheio, e a banheira está cheia de uma água negra e imóvel, e na superfície flutua um pijama de criança dobrado com capricho, seco por cima.\n\nVocê se inclina e, no reflexo da água, vê o teto do banheiro, mas nele há uma figura agachada de cabeça para baixo, imóvel, com o rosto virado para você. O seu reflexo normal, no espelho, demora meio segundo a mais para imitar o seu movimento de recuar.\n\nA torneira começa a pingar num ritmo que acelera quando você tenta sair, e cada pingo soa como uma sílaba do seu nome. A porta do banheiro, que você deixou aberta, agora está encostada e tem uma sombra comprida parada do lado de fora, esperando.', 'Pegar o frasco de remédio ainda cheio', 'Meter a mão na água negra e pegar o pijama', 'Quebrar o espelho para não ser observado', 'Esperar a sombra sair antes de abrir a porta'],
    ['A cozinha cheira a comida recém-feita, embora a geladeira esteja vazia e aberta, com prateleiras cobertas de uma película úmida que pulsa. Sobre o fogão, uma panela tampada solta vapor em intervalos regulares, como respiração, e dentro dela algo bate de leve na tampa, pedindo para sair. Na mesa posta para cinco pessoas, o quinto prato está no lugar onde você está de pé, com talheres alinhados e um guardanapo dobrado em forma de boca aberta.\n\nVocê ouve mastigação vinda das paredes, lenta, paciente, de muitas bocas ao mesmo tempo, e percebe que o som acompanha os seus movimentos. Quando você para, a mastigação para um instante depois, como um eco faminto aprendendo o seu ritmo.\n\nNa geladeira, entre potes vazios, há um caderno de receitas da mãe da família, aberto numa página escrita à mão com letra cada vez mais tremida. A última receita não tem ingredientes, só um aviso repetido: ele come quem senta, ele veste quem fica.', 'Levantar a tampa da panela e ver o que bate', 'Pegar o diário de receitas da mãe', 'Sentar no quinto lugar para provocar a casa', 'Derrubar a mesa e quebrar o ritual da refeição'],
    ['O porão não constava na planta que você estudou, mas a porta dele está atrás da despensa, com a madeira inchada e morna ao toque. A escada desce muito além do que a casa permitiria, e a cada degrau o cheiro adocicado vira cheiro de pele suada e terra molhada. Lá embaixo, fileiras de cadeiras estão viradas para uma parede lisa, como uma plateia esperando um espetáculo que nunca começa.\n\nEm cada cadeira há uma peça de roupa dobrada: vestido, camisa, pijamas, e na última fileira, roupas de pessoas que sumiram no bairro em anos diferentes. Você reconhece, com um frio na espinha, um isqueiro de metal sobre a primeira cadeira e uma jaqueta igual à sua, ainda com o seu cheiro, dobrada na cadeira da frente.\n\nEntão todas as cadeiras rangem ao mesmo tempo, como se uma plateia invisível tivesse se sentado para assistir a você. Da parede lisa vem um som de garganta se abrindo, enorme, e uma umidade quente começa a escorrer pelo reboco formando a silhueta de uma boca.', 'Sentar na cadeira com a sua jaqueta e esperar', 'Pegar o isqueiro de metal da cadeira', 'Correr escada acima sem olhar para a parede', 'Falar com a plateia e perguntar o que ela quer'],
    ['Você volta à sala e a casa mudou: os móveis estão virados para você, as fotografias agora mostram só a figura alta, e o relógio marca 3h16. Falta um minuto para a hora em que a família sumiu, e a casa inteira parece prender o fôlego, com as paredes se contraindo de leve, como costelas. O seu celular, sem sinal desde a entrada, acende sozinho mostrando uma chamada da própria casa, com a sua foto de perfil.\n\nAo atender por reflexo, você ouve a sua própria voz do outro lado, chorando, dizendo para não acreditar no que vai ver quando o relógio virar. A voz implora que você escolha alguém para ficar no seu lugar, porque a casa sempre cobra um ocupante.\n\nUm machado de lenha está encostado na parede, limpo demais para aquela casa, e atrás de você quatro respirações começam ao mesmo tempo, perto demais, e uma mão fria pousa no seu ombro com dedos longos que dobram onde não deveriam dobrar. O ponteiro dos segundos finalmente se mexe, e cada tique soa como um osso estalando dentro da parede.', 'Atender e ouvir a sua própria voz até o fim', 'Quebrar o relógio antes das 3h17', 'Pegar o machado de lenha encostado na parede', 'Oferecer um nome em troca da sua saída'],
    ['Às 3h17 a casa grita. Não é um grito só: são quatro vozes sobrepostas saindo das paredes, do assoalho, de dentro da sua própria garganta, até você perceber que também está gritando sem ter aberto a boca. As luzes que não existem acendem e apagam, e em cada clarão a família está um passo mais perto de você, parada, de pijama, com os olhos completamente negros.\n\n"O quinto prato é seu", diz a mãe, com a voz saindo torta, como se outra boca usasse a dela por dentro. "Ele só troca. Nunca solta."\n\nO pai levanta a mão e aponta para a porta da frente, que agora está aberta para uma rua que não é a sua: é a mesma rua, trinta anos atrás, com carros antigos e um vizinho olhando direto para você. Se você correr, talvez saia. Se você correr, talvez deixe outra coisa sair no seu lugar, vestindo o seu rosto.', 'Correr para a rua de trinta anos atrás', 'Ficar e perguntar o que ele fez com eles', 'Empurrar a mãe e quebrar o círculo de vozes', 'Gritar junto para não ser o único em silêncio'],
    ['Você não sai. A porta se fecha e a casa, ofendida, muda de novo: o corredor agora tem o dobro do comprimento e portas que não existiam, cada uma com o seu nome escrito em idades diferentes. Atrás da primeira, você ouve a si mesmo criança chorando e chamando pela mãe. Atrás da segunda, ouve a si mesmo velho, tossindo, pedindo água a alguém que ri baixo.\n\nA terceira porta está quente e dela escorre um líquido escuro por baixo, que forma pegadas em direção aos seus pés. Uma voz idêntica à sua, do outro lado, diz: "Não abre a minha. Abre a sua."\n\nVocê entende o truque tarde demais: a casa não guarda só a família, ela coleciona versões de quem entra, esperando a que aceite ficar. O corredor começa a encolher atrás de você, parede contra parede, obrigando uma escolha antes que o espaço acabe.', 'Abrir a porta da sua infância', 'Abrir a porta quente que escorre', 'Arrombar a parede entre duas portas', 'Recusar todas e encarar o corredor encolhendo'],
    ['O quarto que você abre é o seu quarto de verdade, o da sua casa, com a sua cama desfeita e o seu celular carregando na tomada. Por um segundo o alívio é tão forte que você chora, até notar que o relógio do celular marca 3h17 e não muda. Na tela há mensagens suas, enviadas há minutos, para pessoas que você ama, dizendo coisas que você nunca escreveria, cada vez mais erradas.\n\nA última mensagem ainda está sendo digitada, letra por letra, sem ninguém tocando no aparelho. Ela diz que você chegou bem, que a casa é linda, que todos deveriam vir conhecer.\n\nAtrás de você, no espelho do seu próprio quarto, a figura alta está parada dentro do reflexo, mais nítida do que você. Ela levanta a mão no espelho e, no mundo real, você sente os dedos frios se fechando devagar ao redor do seu pescoço, sem apertar. Ainda.', 'Apagar as mensagens e desligar o celular', 'Quebrar o espelho do seu quarto', 'Responder à digitação e negociar com ele', 'Deitar na cama e fingir que é um sonho'],
    ['Você acorda no chão da sala da casa lacrada, com a boca cheia de pó e a marca de dedos longos ao redor do pescoço. A família está sentada à mesa, imóvel, olhando para o quinto prato, agora cheio de uma comida que se mexe sozinha em ondulações lentas. A mãe empurra o prato na sua direção e o cheiro é, para o seu horror, exatamente o da sua comida favorita da infância.\n\n"Come e a gente descansa", ela sussurra, e os olhos negros dela escorrem lágrimas que sobem em vez de descer. "Recusa e ele come devagar, começando pela memória."\n\nVocê já esqueceu o rosto de alguém importante e não sabe de quem. A cadeira vazia range atrás de você, esperando o seu peso, e a mastigação nas paredes recomeça, paciente, sincronizada com o seu coração.', 'Comer uma garfada para libertar a família', 'Virar o prato no chão e recusar a troca', 'Perguntar de quem você já esqueceu o rosto', 'Sentar sem comer e ganhar tempo falando'],
    ['A recusa enfurece a casa de um jeito silencioso e pior do que o grito. Todas as portas batem ao mesmo tempo, as fotografias caem viradas e, no verso de cada uma, está escrito o mesmo aviso com caligrafias diferentes: ELE VESTE QUEM FICA. O seu reflexo nas janelas começa a se mover sozinho, sorrindo quando você não sorri, acenando para a rua vazia.\n\nVocê corre para a cozinha atrás do caderno de receitas e encontra a última página, que antes estava em branco. Agora ela descreve, com a sua letra, exatamente o que você fez desde que entrou, incluindo esta frase.\n\nA página seguinte já está escrita também, e começa com o seu nome seguido de uma decisão que você ainda não tomou. Atrás de você, passos descalços entram na cozinha e param perto demais, esperando você ler o resto.', 'Ler a página seguinte e saber o seu destino', 'Rasgar o caderno inteiro e queimar as páginas', 'Escrever por cima e mudar o final à força', 'Não ler e fugir da cozinha de costas'],
    ['No porão, uma pá e um alicate enferrujado estão encostados na escada, e a plateia invisível se levanta quando você desce, e o som de dezenas de cadeiras se arrastando sobe pela escada como uma onda. A parede lisa agora tem uma porta desenhada com algo escuro e úmido, e a maçaneta desenhada gira quando você olha para ela. A sua jaqueta continua dobrada na cadeira da frente, mas agora há um corpo invisível vestindo o formato dela, respirando.\n\n"Última cena", anuncia uma voz de criança vinda de todas as cadeiras ao mesmo tempo. "Quem sai, quem fica, quem veste."\n\nA porta desenhada se abre para dentro da parede e de lá vem o cheiro da rua, de chuva e asfalto, tão real que dói. Mas no limiar há pegadas molhadas entrando, não saindo, e uma delas é exatamente do tamanho do seu pé, ainda fresca.', 'Atravessar a porta desenhada sem olhar para trás', 'Pegar a pá e o alicate encostados na escada', 'Chamar a família para sair no seu lugar', 'Fechar a porta desenhada com o próprio sangue'],
    ['Você atravessa e cai de joelhos na calçada, sob chuva fina, com a casa lacrada atrás de você e a fita policial balançando sem vento. O celular volta a ter sinal e são 3h18, um minuto depois, como se nada tivesse acontecido. Você ri de alívio até perceber que a sua sombra, sob o poste, está alta demais e demora a acompanhar os seus movimentos.\n\nEm casa, tudo parece normal, menos os espelhos, que você cobre um por um sem saber explicar por quê. Às 3h17 da noite seguinte, o celular acende sozinho com uma foto enviada do seu próprio número: você dormindo, tirada de dentro do seu quarto, de um ângulo alto demais.\n\nAtrás da câmera, na foto, uma mão de dedos longos aparece na borda da imagem, fazendo sinal de silêncio. E da parede do seu quarto, bem baixinho, começa uma mastigação lenta, paciente, aprendendo o ritmo da sua respiração.', 'Quebrar o celular e sair de casa agora', 'Cobrir as paredes e nunca dormir às 3h17', 'Voltar à casa e terminar a troca', 'Responder à foto e perguntar o que ele quer']
  ]},
  { nome: '💀 O Ritual', fases: [
    ['Você acorda com o gosto de terra e ferro na boca e os pulsos amarrados acima da cabeça, esticados até os ombros queimarem. Está deitado sobre pedra fria e úmida, nu da cintura para cima, com símbolos desenhados na pele com algo escuro que coça como se se mexesse. Ao redor, dezenas de velas baixas desenham um círculo e, fora dele, figuras encapuzadas respiram em uníssono, sem mostrar o rosto.\n\nA última coisa de que você se lembra é de aceitar uma carona, ou uma bebida, ou um convite que parecia inofensivo demais. Agora um sino toca uma vez, longe, e todas as cabeças se voltam para você ao mesmo tempo.\n\nUma mulher de voz calma, quase gentil, diz que você foi escolhido porque ninguém vai procurar por você a tempo. Ela acaricia o seu rosto com dedos gelados e avisa: "Gritar faz parte. Fugir, não."', 'Gritar por socorro o mais alto que conseguir', 'Fingir desmaio e ouvir o plano deles', 'Forçar as cordas até sangrar os pulsos', 'Perguntar o nome dela e ganhar tempo'],
    ['O cântico começa baixo, numa língua que parece feita de garganta e osso, e cada sílaba faz as chamas das velas se inclinarem para você. O ar fica pesado, com cheiro de incenso, suor e algo adocicado que lembra carne esquecida no calor. Você sente os símbolos na pele esquentarem um a um, como se dedos invisíveis os estivessem lendo.\n\nUm dos encapuzados se aproxima com uma tigela e pinta um novo símbolo na sua testa, lento, preciso, sem tremer. "Ele já está olhando", ele murmura, e todos param de cantar por um instante, escutando algo que você não ouve.\n\nEntão você ouve: um arrastar enorme sob a pedra, como se algo colossal se virasse no sono debaixo do altar. A pedra vibra contra as suas costas e a mulher sorri pela primeira vez.', 'Interromper o cântico gritando por cima deles', 'Repetir as sílabas erradas para sabotar o ritual', 'Prender a respiração e fingir que morreu', 'Encarar a mulher e implorar sem parar'],
    ['Eles soltam um dos seus braços apenas para marcar a palma da sua mão, e é o suficiente para você agarrar o pulso do encapuzado mais próximo. A pele dele é fria e lisa demais, sem pulso, e quando o capuz cai você vê um rosto comum, cansado, de alguém que você já viu no ônibus ou no mercado. Ele não se assusta: apenas olha para a sua mão como quem olha um animal preso na armadilha.\n\n"Você não é o primeiro a segurar", ele diz, e os outros riem baixo, sem alegria. "É o primeiro que ele pediu pelo nome."\n\nAmarram você de novo, mais apertado, e a corda agora corta a pele a cada respiração. No teto da câmara, entre as vigas, alguma coisa se desloca sem fazer barulho, e um fio de saliva escura pinga ao lado do seu rosto, corroendo a pedra.', 'Não soltar o pulso e arrastar ele para o círculo', 'Memorizar o rosto dele para denunciar depois', 'Morder a corda nova antes que apertem', 'Perguntar como ele sabe o seu nome'],
    ['A mulher traz um espelho antigo e o segura sobre o seu rosto, obrigando você a se olhar. No reflexo, você está mais velho, com os olhos fundos e a boca costurada por fios escuros, e atrás de você há uma multidão de oferendas anteriores, todas olhando para a câmera do espelho. Uma delas, uma garota com o mesmo símbolo na testa, move os lábios devagar: não aceite a troca.\n\n"Ele oferece sempre", a mulher explica, como quem ensina uma regra de etiqueta. "Uma vida pela sua. Um nome no lugar do seu. É mais fácil do que você pensa."\n\nO espelho esquenta nas bordas e o seu reflexo costurado começa a sorrir com os olhos, ansioso. Você entende, com nojo de si mesmo, que parte de você já está pensando em nomes.', 'Quebrar o espelho com a cabeça', 'Recusar a troca em voz alta para todos ouvirem', 'Perguntar o que acontece com quem é trocado', 'Olhar para a garota do espelho e pedir ajuda'],
    ['O sino toca de novo e o cântico muda de ritmo, mais rápido, e os encapuzados começam a andar em círculo ao contrário, de costas para você. A pedra sob as suas costas esquenta e os símbolos na pele ardem como brasas desenhadas, cada um no seu tempo. Você sente uma presença se debruçar sobre você sem tocar, enorme, com uma respiração que cheira a terra profunda e boca fechada há séculos.\n\nAlgo roça a sua perna, áspero e quente, e sobe devagar, avaliando, como um predador que não tem pressa porque a presa já está amarrada. Os encapuzados cantam mais alto para não ouvir você.\n\nA mulher se ajoelha ao lado do altar e sussurra que falta pouco, que a dor é só a porta se abrindo. "Quando ele entrar, você vai agradecer por não estar mais aqui para ver."', 'Se debater até virar o altar ou cair dele', 'Cantar junto errado para quebrar o ritmo', 'Chamar pela garota do espelho pelo símbolo', 'Aceitar a troca e dizer um nome qualquer'],
    ['Numa pausa do ritual, um encapuzado jovem traz água e, ao inclinar a tigela nos seus lábios, sussurra rápido que ele também foi oferenda um dia. Ele mostra, no próprio pescoço, a cicatriz do símbolo apagado e diz que sobreviveu aceitando servir. Os olhos dele estão cheios de um medo antigo, mas as mãos não tremem: ele já escolheu o lado dele há muito tempo.\n\n"Se você servir, vive", ele murmura. "Se recusar, ele usa o seu corpo do mesmo jeito, só que sem você dentro."\n\nAtrás dele, a mulher observa sem interromper, como se aquela conversa também fizesse parte do roteiro. Você percebe que cada saída que eles oferecem já foi testada em dezenas de pessoas antes de você, e todas levam ao mesmo lugar.', 'Aceitar servir e pedir para ser solto', 'Pedir que ele corte as cordas e fuja com você', 'Cuspir a água e recusar qualquer pacto', 'Perguntar quantos ele já ajudou a amarrar'],
    ['O chão da câmara treme e as velas apagam em sequência, do círculo para fora, como se uma boca enorme estivesse soprando debaixo da terra. No escuro, você ouve os encapuzados se ajoelharem e, pela primeira vez, eles parecem com medo de verdade. Algo se ergue no centro da câmara, alto demais para o teto, dobrado sobre si mesmo, com articulações que estalam em lugares errados.\n\nVocê não vê o rosto, e agradece por isso, mas sente a atenção dele pousar em você como um peso físico no peito. A sua respiração falha. Os símbolos na pele pulsam em resposta, acendendo em brasa viva.\n\nA mulher, de joelhos, anuncia o seu nome completo para a escuridão, como quem entrega uma encomenda. E a coisa responde repetindo o seu nome com a sua própria voz, de dentro da sua cabeça.', 'Fechar os olhos e não olhar para ele', 'Responder com outro nome, um nome falso', 'Gritar o nome da mulher para desviar a atenção', 'Morder a língua para não responder ao chamado'],
    ['Ele não entra de uma vez: ele testa. Primeiro os seus dedos se mexem sozinhos, tamborilando na pedra num ritmo que você não escolheu. Depois a sua boca se abre e uma sílaba da língua deles sai da sua garganta, perfeita, sem você saber o que significa. Os encapuzados gemem de alívio e de terror, porque o ritual está funcionando.\n\nVocê sente os seus pensamentos sendo folheados, memória por memória, por uma curiosidade fria e faminta. Ele para nas lembranças de quem você ama e fica ali, demorando, aprendendo os rostos.\n\n"Ele vai visitar eles usando você", a garota do espelho sussurra de algum lugar perto do seu ouvido. "Tranca a porta. Pensa em nada. Morre por dentro antes dele terminar."', 'Esvaziar a mente e trancar as memórias', 'Pensar num rosto falso para enganar ele', 'Forçar o corpo a convulsionar contra as cordas', 'Deixar ele entrar e tentar negociar de dentro'],
    ['Você tranca a mente num quarto vazio e, por um instante, funciona: os dedos param, a boca fecha, a presença recua irritada. Os encapuzados percebem e o cântico vira grito, porque oferenda que resiste custa caro para quem oferece. A mulher sobe no altar, ajoelha sobre as suas pernas e pressiona um amuleto de osso contra o seu peito, forçando a porta que você fechou.\n\nO amuleto está quente e pulsa contra a sua pele, e dentro dele algo pequeno se debate, como um coração guardado. "Ele mora aqui quando não mora em ninguém", ela diz. "Segura. Aceita. Para de lutar."\n\nA corda do seu pulso direito, roída e ensanguentada, finalmente cede um fio. Não é liberdade, mas é uma chance, e a faca ritual está cravada na pedra a um palmo da sua mão livre.', 'Pegar a faca ritual e cortar as cordas', 'Pegar o amuleto de osso e esmagar ele', 'Empurrar a mulher para fora do círculo', 'Fingir que aceitou e esperar ela afrouxar'],
    ['O caos dura segundos e custa caro: velas caem, um encapuzado grita com a roupa em chamas e o círculo se rompe num ponto. Você rola para fora do altar com os pulsos ainda amarrados um ao outro, bate o ombro na pedra e sente algo estalar dentro de você. A presença, sem o círculo completo, se espalha pela câmara como fumaça faminta, tocando todos, escolhendo quem está mais fraco.\n\nO jovem que te deu água cai de joelhos com os olhos virados, falando com a sua voz, pedindo socorro para você. A mulher não tenta salvá-lo: ela recua, calculando, porque o ritual aceita substitutos.\n\nNa parede, atrás de uma tapeçaria rasgada, há uma porta baixa de ferro com uma chave enferrujada pendurada num prego, balançando sozinha. Entre você e ela, o jovem possuído se levanta devagar, sorrindo com a boca errada.', 'Pegar a chave enferrujada e correr para a porta', 'Cortar as cordas dos pulsos na pedra afiada', 'Arrastar o jovem para fora do círculo', 'Voltar ao altar e fechar o círculo você mesmo'],
    ['A porta de ferro abre para um corredor de serviço que cheira a mofo, remédio e comida estragada, muito humano depois da câmara. Há armários de metal, roupas comuns penduradas e, sobre uma mesa, os pertences das oferendas anteriores em sacos etiquetados com datas. O seu saco está ali, com o seu celular desligado, a sua carteira e uma etiqueta já preenchida com a data de hoje.\n\nAo lado, um livro de registros aberto mostra nomes, datas e, numa coluna estreita, o destino de cada um: serviu, trocou, foi usado. A última linha é o seu nome, e o destino ainda está em branco, esperando a caneta.\n\nAtrás de você, passos descalços entram no corredor e param, porque quem vem não tem pressa. A luz do corredor pisca e, em cada piscada, a figura está mais perto, com a cabeça inclinada num ângulo que pescoço nenhum sustenta.', 'Pegar o celular e tentar pedir socorro', 'Pegar o livro de registros e levar como prova', 'Esconder num armário e prender a respiração', 'Escrever um destino falso no livro'],
    ['Você corre por corredores que parecem de um hospital abandonado, com macas encostadas e portas numeradas sem maçaneta por dentro. De algumas portas vêm batidas fracas e pedidos de ajuda com vozes que imitam pessoas que você conhece, cada vez mais convincentes. Numa delas, a voz da sua mãe chora dizendo que está presa ali há anos e que só você pode abrir.\n\nVocê sabe que é mentira e, mesmo assim, a sua mão para na fechadura, porque o culto escolheu bem o que mostrar para você. Atrás da porta, o choro para de repente e uma respiração enorme encosta na madeira, esperando a sua decisão.\n\nNo chão do corredor, esquecida por algum encapuzado, há uma lanterna ainda acesa apontando para uma escada de emergência. E, pregado na parede, um mapa de evacuação antigo mostra uma saída que não deveria existir, desenhada à mão por cima da planta.', 'Pegar a lanterna e seguir para a escada', 'Pegar o mapa de evacuação desenhado à mão', 'Abrir a porta da voz que imita sua mãe', 'Bater de volta e mandar a coisa calar a boca'],
    ['A escada sobe para uma capela comum, com bancos de madeira, vitrais e cheiro de cera, como se o horror de baixo fosse só o porão de um lugar respeitável. Pela janela, você vê a rua, carros passando, gente normal a poucos metros, e a normalidade dói mais do que o medo. A porta da capela está trancada por fora, mas um vitral baixo está rachado, com uma vela acesa no parapeito e um crucifixo de metal ao lado.\n\nEntão os sinos tocam sozinhos, todos, e os bancos rangem como se uma congregação invisível se sentasse para a missa final. No altar da capela, o livro de registros que você viu lá embaixo agora está aberto, sozinho, na página do seu nome.\n\nA mulher entra pela sacristia sem capuz, com roupa comum, e diz que você pode sair pela porta da frente se assinar. "Só o nome. A gente fica com o resto."', 'Pegar o crucifixo de metal e enfrentar a mulher', 'Pegar a vela acesa e incendiar os bancos', 'Quebrar o vitral rachado e fugir para a rua', 'Assinar o livro e sair pela porta da frente'],
    ['No porão, o círculo refeito à pressa treme com velas novas e o jovem possuído continua amarrado onde você estava, gritando com vozes trocadas. A garota do espelho aparece em cada superfície brilhante, apontando para o amuleto de osso, para o livro, para a faca, como quem monta uma frase com objetos. Você entende o recado tarde e cedo ao mesmo tempo: ele pode ser preso, mas alguém tem que segurar a porta por dentro.\n\nA mulher oferece o acordo final sem sorrir: você vive, serve e nunca mais dorme sem ouvir o sino. Ou você fecha o círculo com o próprio nome e some dos registros, como os outros.\n\nA presença se debruça sobre o altar, paciente, faminta, incompreensível, e repete o seu nome com a sua voz, esperando a resposta como quem espera uma assinatura.', 'Fechar o círculo com o seu nome e prender ele', 'Aceitar servir e viver ouvindo o sino', 'Usar os itens e tentar o final que ninguém tentou', 'Libertar o jovem e fugir enquanto ele escolhe'],
    ['Você escolhe e a câmara inteira prende o fôlego, até as chamas das velas se deitarem de lado, escutando. O que acontece depois não cabe em relatório nenhum: há um som de porta enorme se fechando dentro do seu peito e um silêncio tão completo que você ouve o próprio sangue. Quando abre os olhos, está na calçada, de madrugada, com os pulsos marcados, os símbolos apagando da pele e nenhum sino tocando.\n\nEm casa, você tenta retomar a vida, mas evita espelhos, velas e qualquer convite que pareça inofensivo demais. Às vezes, no meio da noite, você acorda com a boca formando sílabas de uma língua que nunca aprendeu.\n\nE, uma vez por ano, na data da etiqueta do seu saco de pertences, alguém deixa na sua porta uma vela apagada e um cartão sem assinatura. Dentro, com a sua letra, está escrito: ele ainda sabe o seu nome.', 'Queimar o cartão e mudar de cidade', 'Pegar a vela apagada deixada na sua porta', 'Procurar os outros sobreviventes do livro', 'Voltar à capela e terminar o que começou']
  ] },
{ nome: '🪦 Cemitério dos Esquecidos', fases: [
    ['O portão de ferro range antes mesmo de você tocar nele, como se o cemitério tivesse percebido sua chegada e decidido abrir a boca. Passada a meia-noite, o ar tem cheiro de terra molhada, vela apagada e flores apodrecendo em água parada, e cada lápide parece inclinada na sua direção. Você veio procurar o túmulo que ninguém da sua família admite conhecer, guiado apenas por uma fotografia sem data e por um nome riscado no verso. Atrás de você, a rua desaparece sob uma névoa baixa que não se move com o vento.\n\nEntão um sino toca debaixo da terra, abafado, lento, exatamente no ritmo do seu coração. Quando você prende a respiração, ele para. Quando seu coração dispara, ele acelera junto, e algo arranha madeira em algum ponto escuro entre as sepulturas.', 'Pegar a fotografia e entrar sem olhar para trás', 'Chamar pelo nome riscado no verso da foto', 'Gravar o sino e enviar para alguém fora dali', 'Voltar ao portão e testar se ele ainda abre'],
    ['A fotografia mostra uma alameda de ciprestes que não existe nos mapas do lugar, mas seus pés encontram o trajeto com uma facilidade obscena. As lápides mais antigas perderam os nomes, embora as datas permaneçam nítidas demais, como se alguém as repintasse toda noite. Em várias delas, a data de morte é amanhã. Em outras, é hoje. Você tenta não ler, mas seus olhos voltam sozinhos, procurando uma combinação que você conhece desde o nascimento.\n\nNo fim da alameda, uma pá está fincada numa cova recém-aberta. A terra ao redor guarda pegadas descalças que saem do buraco, nunca pegadas que entram. Dentro da cova, sobre o fundo vazio, há um cobertor dobrado com cuidado e um travesseiro manchado de terra escura e úmida.', 'Descer à cova e examinar o cobertor', 'Seguir as pegadas que saem do buraco', 'Pegar a pá fincada na terra da cova', 'Fotografar as datas e fugir pela alameda'],
    ['As pegadas terminam diante de uma capela funerária sem porta, apenas uma abertura negra onde velas queimam sem derreter. Lá dentro, retratos de mortos ocupam as paredes do chão ao teto, todos virados para a entrada, todos com os olhos pintados abertos demais. Você reconhece rostos de parentes que morreram antes de você nascer e outros que ainda estavam vivos no jantar de domingo. O último retrato está coberto por um pano úmido que pulsa devagar.\n\nUma voz de mulher, vinda de trás do pano, pronuncia seu nome completo, inclusive o sobrenome que você nunca usa. Ela pede que você descubra o retrato para que ela possa finalmente descansar. Mas a respiração que move o tecido não vem de uma boca: vem de vários pontos ao mesmo tempo.', 'Arrancar o pano do último retrato', 'Perguntar quem pintou os retratos dos vivos', 'Pegar uma vela acesa da capela funerária', 'Tocar o pano e sentir o que pulsa sob ele'],
    ['Você recua e esbarra num homem alto demais para a sombra que projeta. O coveiro veste um casaco de outra época, tem terra sob as unhas e um rosto que você já viu na fotografia, idêntico, sem uma ruga a mais. Ele não pergunta o que você faz ali; apenas consulta um relógio sem ponteiros e diz que você chegou atrasado para o próprio enterro. O hálito dele cheira a cal, ferrugem e remédio vencido.\n\nEle aponta para uma fileira de covas numeradas e explica, com paciência de funcionário, que os esquecidos não descansam porque ninguém pronuncia seus nomes diante da terra certa. Depois sorri sem mostrar os dentes e oferece um acordo: um nome entregue, um nome libertado. A pá na mão dele se move sozinha, raspando o chão em direção aos seus pés.', 'Exigir que ele prove quem é', 'Perguntar qual nome ele quer em troca', 'Recusar o acordo e procurar a saída', 'Dizer o nome riscado da fotografia em voz alta'],
    ['O nome que você pronuncia faz todas as velas da capela se curvarem para o mesmo lado, embora não haja vento. O coveiro fecha os olhos com um alívio que parece fome saciada e, ao longe, uma lápide racha com um som de osso partindo. Ele revela que aquele era o nome de um homem enterrado sem registro em 1911, apagado pela família, pela igreja e pela cidade. Agora que foi dito por um vivo, ele pode sair.\n\nVocê ouve passos pesados se afastando entre os túmulos, mas também ouve passos novos vindo na sua direção, sincronizados com os seus pensamentos. O coveiro abre um livro de couro onde cada página traz um nome riscado e um espaço em branco ao lado. Na última página, o espaço em branco já tem a sua caligrafia, embora você não se lembre de ter escrito nada.', 'Pegar o livro de registros do coveiro', 'Rasgar a última página do livro', 'Perguntar para onde o homem de 1911 foi', 'Exigir saber por que sua caligrafia está ali'],
    ['O livro não registra mortes; registra substituições. Cada nome riscado tem, ao lado, o nome de quem o pronunciou e a data em que essa pessoa começou a ser esquecida pelos vivos. Você encontra vizinhos, colegas, uma antiga professora, gente que sumiu das conversas sem que ninguém notasse o momento exato. Nas margens, anotações secas dizem: "a mãe já não reconhece a voz", "o marido trocou as fechaduras", "ninguém guardou fotografia".\n\nO coveiro observa seu rosto como quem confere uma mercadoria. "Você já disse um nome", ele avisa. "Agora o cemitério sabe o som da sua boca." No seu bolso, o celular vibra com mensagens antigas chegando de uma vez, todas de pessoas perguntando quem é você e por que seu número está salvo nos contatos delas.', 'Pegar o celular e ligar para quem ainda lembra de você', 'Fechar o livro e jogá-lo numa cova aberta', 'Perguntar como desfazer a substituição', 'Procurar seu nome nas páginas anteriores'],
    ['A ligação cai antes do primeiro toque, mas uma gravação começa sozinha: sua própria voz, rouca de terra, pedindo que ninguém abra o caixão porque ainda está acordado lá dentro. Você desliga o aparelho e a voz continua por alguns segundos, agora vindo do chão sob seus sapatos. O coveiro não ri; ele apenas inclina a cabeça, escutando algo que você não consegue ouvir por completo. "Eles treinam com a voz de quem chega", ele diz.\n\nAo redor, lápides começam a exalar um vapor frio que forma contornos humanos incompletos, sem rosto, repetindo gestos de quem morreu no meio de uma frase. Um deles aponta para o mausoléu central, onde uma luz acende atrás do vitral. Outro aponta para você, depois para a própria garganta, num pedido que não precisa de palavras.', 'Ir ao mausoléu central seguindo a luz', 'Seguir a figura que aponta para a garganta', 'Exigir que o coveiro cale as vozes', 'Gravar tudo e tentar transmitir ao vivo'],
    ['O mausoléu central não consta em nenhum registro e a porta de bronze traz dezenas de maçanetas, cada uma com um nome gravado em metal gasto. A sua está quente, e sob ela pende uma chave de bronze com seu nome gravado. Ao girá-la, você ouve do outro lado o som inconfundível de uma casa viva: pratos, televisão, alguém rindo na cozinha, a rotina exata da sua infância. O cheiro que escapa pela fresta é de comida feita por uma pessoa morta há anos, e a fome que isso desperta em você é vergonhosa e imediata.\n\nUma voz familiar chama você para entrar e sentar à mesa, dizendo que guardaram seu lugar. Mas outra voz, idêntica, sussurra colada ao seu ouvido, do lado de fora: "Não senta. Quem senta fica no retrato." A porta se abre mais um palmo sozinha, e a luz de dentro projeta sua sombra para trás, longa demais, com a cabeça virada para o lado errado.', 'Entrar e encarar quem está à mesa', 'Responder à voz do lado de fora', 'Pegar a chave de bronze com seu nome gravado', 'Olhar pela fresta sem atravessar o limiar'],
    ['Pela fresta, você vê uma sala de jantar montada entre caixões encostados na parede. Pessoas que você amou e perdeu comem em silêncio, com movimentos repetidos, como uma lembrança tocada até gastar. No lugar reservado para você há um prato cheio de terra escura e um copo com água de vaso de flores. A pessoa à cabeceira levanta o rosto, e os olhos dela são apenas superfícies lisas onde seu reflexo aparece deitado, de olhos fechados.\n\n"Você demorou", ela diz com a voz perfeita, sem erro de memória. "A gente já escolheu a roupa." Sobre uma cadeira, dobrado com reverência, está um terno ou vestido exatamente do seu tamanho, com suas iniciais bordadas por dentro. O coveiro surge atrás de você e murmura que recusar um convite aqui também tem preço, e que o preço sempre é cobrado de alguém com seu sangue.', 'Recusar o lugar e enfrentar a cabeceira', 'Perguntar quem escolheu a roupa do enterro', 'Aceitar sentar, mas não tocar na comida', 'Arrancar suas iniciais da roupa e fugir'],
    ['A figura à cabeceira se levanta sem empurrar a cadeira e atravessa a mesa como fumaça atravessa uma grade. De perto, ela cheira a perfume antigo sobre pele fria e cada detalhe do rosto está certo, exceto a boca, que se move um instante depois das palavras. Ela conta segredos que só a pessoa verdadeira saberia, mas erra um único fato íntimo, de propósito, para você perceber que aquilo estudou você. "Eu posso ser ela para sempre", promete. "Você só precisa parar de lembrar como ela era de verdade."\n\nO coveiro bate a pá no chão três vezes e os mortos à mesa congelam. Ele avisa que o cemitério não rouba ninguém à força; ele negocia com o luto até a pessoa entregar a chave por dentro. Na parede, um novo retrato começa a se formar na pedra úmida: você, sentado, sorrindo com a boca atrasada.', 'Dizer o fato íntimo correto em voz alta', 'Negociar sua saída oferecendo outra memória', 'Quebrar o prato de terra sobre a mesa', 'Pedir ao coveiro que intervenha agora'],
    ['Quando você corrige o fato íntimo, a figura recua como se tivesse levado um golpe no peito e todas as bocas da sala repetem a correção em coro, tarde demais. O retrato na parede racha, mas a rachadura forma uma porta estreita por onde entra ar gelado e o som de centenas de sinos enterrados. O coveiro, pela primeira vez, parece preocupado. "Você não devia ensinar nada a eles", ele diz. "Agora eles sabem o que erraram."\n\nA sala de jantar desmorona em poeira e caixões, revelando uma escada que desce além do que qualquer túmulo deveria alcançar. Uma lanterna caída nos degraus ainda acesa ilumina nomes apagados pelo atrito de pés que subiram e desceram por séculos. Lá embaixo, alguém escava em direção à superfície, paciente, sem pressa, exatamente sob o ponto onde você está parado.', 'Descer a escada antes que escavem até você', 'Subir e selar o mausoléu por fora', 'Chamar o coveiro para descer na frente', 'Pegar a lanterna caída nos degraus da escada'],
    ['A escada termina numa câmara onde caixões verticais forram as paredes como portas de um corredor sem fim. Cada tampa tem uma pequena grade na altura do rosto e, atrás de algumas, olhos se abrem quando você passa. Não há gritos; há apenas respiração contida e unhas testando a madeira em intervalos regulares, como prisioneiros conferindo se o mundo ainda existe. Num dos caixões, a grade está vazia e a tampa traz seu nome gravado por dentro.\n\nO coveiro desce atrás de você sem fazer som nos degraus. Ele explica que ali ficam os que foram lembrados do jeito errado: amados como imagem, esquecidos como pessoas, presos entre a memória e a terra. Depois aponta para uma alavanca de ferro e diz que ela abre todas as tampas de uma vez, mas que nem tudo que sair vai querer ir embora.', 'Puxar a alavanca e abrir todos os caixões', 'Abrir só o caixão com seu nome', 'Perguntar quem construiu a câmara', 'Recuar e exigir outra saída do coveiro'],
    ['Antes que você decida, uma tampa se abre por dentro com um estalo seco. O homem de 1911 sai curvado, vestido para um enterro que aconteceu há mais de um século, e olha para você com gratidão e ressentimento na mesma medida. "Você me deu o nome de volta", ele diz. "Agora eles vão cobrar o seu com juros." Atrás dele, outros rostos pressionam as grades, aprendendo seu nome pela repetição dos lábios dele.\n\nEle revela a regra que o coveiro omitiu: quem liberta um esquecido pode sair, mas precisa deixar no lugar uma lembrança verdadeira, algo que o defina, e nunca mais recuperá-la. Sem lembrança entregue, o cemitério escolhe sozinho, e costuma escolher o rosto da pessoa que você mais ama. Nas grades ao redor, dezenas de bocas começam a formar, em silêncio, o nome dessa pessoa.', 'Entregar uma lembrança que define você', 'Recusar e deixar o cemitério escolher', 'Pedir ao homem de 1911 que pague por você', 'Cobrir os ouvidos e correr para a escada'],
    ['A câmara inteira prende a respiração quando você escolhe o que entregar, e o coveiro abre o livro na página em branco com sua caligrafia. A tinta aparece sozinha, descrevendo a lembrança com detalhes que você nunca contou a ninguém, e cada palavra escrita apaga um pedaço correspondente da sua mente. Você sente o esquecimento como um dente arrancado por dentro: primeiro a dor, depois um buraco que a língua procura sem parar. Os caixões se calam, satisfeitos por enquanto.\n\nMas o homem de 1911 segura seu braço com dedos frios e fortes demais. Ele avisa que o coveiro também está preso, condenado a enterrar substitutos até alguém aceitar a pá por vontade própria. O coveiro, ouvindo, estende a pá para você sem dizer nada, e o cabo de madeira tem o formato exato da sua mão.', 'Recusar a pá e subir sem olhar para trás', 'Aceitar a pá para libertar o coveiro', 'Quebrar a pá contra a pedra da câmara', 'Perguntar o que acontece com quem aceita'],
    ['Você sobe a escada enquanto os sinos enterrados tocam fora do ritmo do seu coração pela primeira vez, e o portão aparece onde antes só havia névoa. Do lado de fora, a rua está vazia, o céu clareia sem cor e seu celular volta a funcionar, mas os contatos estão cheios de nomes que você não reconhece e vazios dos que importavam. A lembrança entregue não volta; em seu lugar há uma certeza fria de que algo essencial foi amputado e continua vivo em outro lugar.\n\nAo passar pelo portão, você ouve a pá raspar a terra atrás de você, uma única vez, como uma assinatura. No bolso, a fotografia antiga mudou: agora mostra você diante da alameda de ciprestes, de costas, e no verso um nome novo foi riscado com sua caligrafia. Se você coletou os itens do cemitério pelo caminho, eles pesam agora como provas contra o esquecimento e podem melhorar sua saída; sem eles, o preço cobrado será maior, e o final secreto exige todos. O cemitério não terminou com você; ele apenas aprendeu o caminho até a sua casa.', 'Queimar a fotografia na rua vazia', 'Guardar a foto e investigar o nome novo', 'Voltar com todos os itens pelo final secreto', 'Procurar quem ainda lembra de você']
  ]},
  { nome: '🌑 A Floresta que Devora', fases: [
    ['A trilha some entre um passo e outro. Num instante há terra batida, marcas de bota e o som distante de uma estrada; no seguinte, só raízes retorcidas, folhas molhadas até os tornozelos e árvores tão juntas que o céu vira uma fenda cinzenta. Você entrou procurando uma pessoa desaparecida há três dias, com lanterna, faca e um rádio que agora devolve apenas respiração estática. O ar cheira a cogumelo, ferro e carne esquecida dentro de um carro fechado.\n\nEntão uma voz conhecida chama seu nome de trás das árvores, com o tom exato de quem está ferido e tentando não chorar. É a voz da pessoa que você procura. Mas o rádio, desligado, repete o chamado meio segundo depois, um pouco mais perto do seu ouvido.', 'Responder e seguir a voz entre as árvores', 'Ficar em silêncio e apagar a lanterna', 'Exigir uma prova de quem está chamando', 'Marcar as árvores e recuar pelo trajeto feito'],
    ['Você marca um tronco com a faca e avança vinte passos, contando em voz baixa para não perder o rumo. A voz chama de novo, agora do lado oposto, usando um apelido que só sua mãe usava na infância. Quando você se vira, a árvore marcada está à sua frente, embora você tenha andado em linha reta, e o corte na casca sangra uma seiva escura que escorre para cima. Pegadas molhadas cercam suas botas, todas apontando para você.\n\nO silêncio da floresta não é ausência de som; é atenção. Nenhum inseto, nenhum pássaro, apenas galhos se acomodando como articulações de algo enorme mudando de posição ao redor. No chão, seu nome aparece escrito com gravetos alinhados, e falta apenas a última letra para completá-lo.', 'Completar o nome e ver o que acontece', 'Espalhar os gravetos com a bota', 'Correr na direção contrária às pegadas', 'Chamar sua mãe pelo nome e esperar'],
    ['A corrida dura até seus pulmões queimarem, mas a paisagem se repete com variações cruéis: a mesma pedra rachada, a mesma árvore com o corte, o mesmo nome de gravetos cada vez mais completo. Na terceira passagem, há um graveto novo na sua mão e terra sob suas unhas, sem que você se lembre de ter parado. A floresta não está te cercando; ela está te ensinando um comportamento. Cada volta apaga um detalhe da sua vida fora dali, como o número da sua casa ou o rosto de quem te espera.\n\nUma risada curta ecoa entre os troncos, imitando a sua, mas terminando num som de garganta que nenhum humano faria. Algo alto se move paralelo a você, escondido pela vegetação, acompanhando seu ritmo sem pressa. Quando você para, ele para um passo depois.', 'Parar de correr e encarar o que acompanha você', 'Gritar para quebrar o padrão da floresta', 'Escrever seus dados no braço com a faca', 'Seguir o som da estrada que voltou a ecoar'],
    ['O som da estrada leva a uma clareira onde um carro abandonado apodrece com as portas abertas e o motor ainda morno. É o carro da pessoa desaparecida, mas a placa traz os números da sua data de nascimento e o banco do motorista guarda o formato do seu corpo. No painel, uma gravação toca em repetição: sua voz pedindo socorro, descrevendo árvores que você ainda não viu e uma cabana que você ainda não encontrou. A gravação termina sempre no meio de uma palavra.\n\nNo banco de trás, uma mochila igual à sua está aberta, com comida consumida, pilhas gastas e um caderno cheio da sua caligrafia. A última página diz: "Não confie em quem tem a minha voz. Eu já tentei sair por aqui." A tinta ainda está fresca, e do lado de fora alguém bate duas vezes no teto do carro.', 'Ler o caderno desde a primeira página', 'Trancar-se no carro e esperar amanhecer', 'Responder às batidas no teto', 'Levar a mochila e abandonar a clareira'],
    ['As batidas param quando você prende a respiração, e recomeçam no ritmo do seu pulso quando o medo volta. Pelo retrovisor, você vê uma figura parada entre as árvores, alta demais, com os braços longos encostando nos joelhos e a cabeça inclinada como quem escuta um segredo. Ela não tem rosto definido, apenas uma superfície onde traços conhecidos aparecem e desmancham: sua mãe, seu amigo, você mesmo, todos com a boca aberta em silêncio. A cada piscada sua, ela está um tronco mais perto.\n\nO rádio liga sozinho e uma voz profissional anuncia buscas encerradas, corpos não encontrados e uma área interditada por risco geológico. Depois a mesma voz, agora íntima, sussurra seu nome e diz que a floresta só devora quem é lembrado do lado de fora. A figura levanta uma mão com dedos demais e aponta para a cabana que surgiu onde antes havia apenas mato fechado.', 'Ir à cabana antes que a figura chegue', 'Encarar a figura sem piscar', 'Quebrar o retrovisor para não ver a aproximação', 'Ligar o carro e tentar atravessar a mata'],
    ['A cabana não tem janelas e a porta está entreaberta, exalando cheiro de madeira queimada e sopa azeda. Dentro, uma mesa posta para duas pessoas guarda pratos cobertos de folhas secas e um gravador antigo ainda girando, registrando o silêncio da sala. Nas paredes, fotografias de desaparecidos de décadas diferentes mostram todos diante da mesma árvore marcada, e a foto mais recente mostra você entrando na cabana, tirada de dentro dela. Sobre a mesa, um mapa desenhado à mão indica saídas que mudam de lugar conforme a luz da lanterna se move.\n\nA voz da pessoa desaparecida vem do gravador, cansada e lúcida: "Ela aprende com repetição. Não ensina seu nome, não ensina seu medo, não ensina o caminho de volta." A fita acaba e, no silêncio seguinte, alguém do lado de fora repete a frase inteira com a sua voz, sem errar uma sílaba.', 'Pegar o gravador e rebobinar a fita', 'Pegar o mapa desenhado à mão', 'Arrancar sua fotografia da parede', 'Fechar a porta e barricar com a mesa'],
    ['Na parede do fundo, atrás de um armário sem fundo, há um corredor de troncos que não caberia na cabana. O ar ali dentro é quente e úmido, como respiração de animal grande, e o chão guarda pegadas humanas que vão ficando menos humanas a cada metro: dedos alongando, unhas virando sulcos, o calcanhar sumindo. Pendurada num galho interno, uma espingarda velha aponta para a entrada, carregada, com um isqueiro preso por arame ao cano e um bilhete: "Para a voz, não para o corpo."\n\nDo fundo do corredor, sua mãe chama você para jantar, depois seu amigo chama para voltar, depois você mesmo pede, chorando, que não atire. As três vozes vêm do mesmo ponto e se sobrepõem sem se misturar, como bocas diferentes na mesma garganta. A espingarda pesa na parede como uma decisão que alguém já tomou por você.', 'Pegar a espingarda e conferir os cartuchos', 'Entrar no corredor sem arma', 'Atirar na direção das vozes sobrepostas', 'Recuar e incendiar a cabana com o isqueiro da mesa'],
    ['O corredor termina numa clareira circular onde nenhuma árvore cresce, apenas um anel de terra negra e ossos de animais arranjados em espiral. No centro, uma pedra alta traz nomes riscados em camadas, alguns recentes demais, e o seu está quase completo, faltando o mesmo final que faltava nos gravetos. Ao redor da pedra, objetos de desaparecidos formam um altar prático: corda, machado, remédio, isqueiro, um celular com a tela acesa mostrando sua foto de perfil. Nada ali é oferenda; tudo é ferramenta abandonada por quem tentou negociar.\n\nA figura alta surge entre os troncos sem atravessar o espaço, simplesmente estando mais perto do que antes. Ela inclina a cabeça e, com a voz da pessoa desaparecida, pergunta se você veio resgatar ou substituir. A pergunta não é retórica: a pedra vibra, e a última letra do seu nome começa a se riscar sozinha.', 'Pegar o machado do anel de objetos', 'Pegar a corda e o remédio do altar', 'Apagar seu nome da pedra com terra', 'Responder que veio resgatar, custe o que custar'],
    ['A figura repete sua resposta com atraso, aprendendo a entonação, e depois a repete de novo, melhor, até soar mais você do que você. O celular no altar vibra com uma chamada da sua casa e, ao atender no viva-voz, uma pessoa querida pergunta onde você está, aliviada por ouvir sua voz. Mas quem responde é a figura, usando sua boca emprestada no ar, dizendo que está tudo bem e que vai demorar. A pessoa do outro lado acredita, agradece e desliga.\n\nVocê entende o método da floresta: ela não precisa te matar se puder te substituir nas lembranças dos outros, um telefonema de cada vez. Cada vez que alguém aceita a imitação, um pedaço seu fica sem lugar para voltar. No altar, o celular mostra agora uma conversa em que você, supostamente, já voltou para casa e está jantando com a família.', 'Pegar o celular e desmentir a imitação', 'Destruir o celular com o machado', 'Gritar seu nome verdadeiro para a pedra', 'Seguir a figura para ver onde ela guarda as vozes'],
    ['Seguir a figura é como seguir uma sombra que conhece o terreno por dentro. As árvores abrem passagem para ela e fecham atrás de você, galhos raspando suas costas como mãos conferindo se você continua inteiro. Ela para diante de uma árvore oca imensa, de cuja abertura saem vozes baixas em conversa contínua: desaparecidos discutindo rotas, pedindo água, chamando mães mortas, repetindo os últimos minutos em loop. Dentro do tronco, um diário encharcado repousa sobre raízes que pulsam devagar.\n\nA figura aponta para a abertura com um gesto quase educado, e a educação dela é a parte mais obscena. "Eles ficam", ela diz com várias vozes. "Você escolhe o tom." No diário, a caligrafia muda a cada página, mas a última frase é sempre a mesma, escrita por mãos diferentes: "Ela só precisa que alguém de fora acredite nela."', 'Pegar o diário encharcado do tronco oco', 'Entrar na árvore oca atrás das vozes', 'Chamar a pessoa desaparecida pelo nome completo', 'Recusar o convite e marcar a árvore com a faca'],
    ['Dentro do tronco oco, as vozes não têm corpo, mas têm hábitos: uma tosse sempre no mesmo ponto da frase, outra pede desculpas antes de chorar, outra conta os próprios passos até perder a conta e recomeçar. Você reconhece a pessoa desaparecida entre elas, presa numa repetição em que ela avisa alguém para não entrar na floresta. Quando você responde ao aviso, o loop quebra e todas as vozes param ao mesmo tempo, como uma sala que percebe um estranho.\n\nA pessoa desaparecida sussurra, lúcida por segundos, que o corpo dela ainda está em algum lugar, amarrado por raízes, e que a floresta usa a voz de quem ainda respira. Sobre as raízes há uma chave de ferro e um amuleto de madeira com nomes entalhados em espiral. Lá fora, a figura começa a imitar seu choro antes mesmo de você chorar.', 'Pegar a chave de ferro das raízes', 'Pegar o amuleto de nomes entalhados', 'Perguntar onde o corpo dela está amarrado', 'Sair do tronco antes que o loop recomece'],
    ['A floresta muda de novo e devolve você à clareira do carro, mas agora é noite fechada e o veículo está coberto de folhas como se tivesse passado anos ali. No banco do motorista, uma versão sua dorme com a boca aberta, respirando no seu ritmo, vestindo suas roupas molhadas de terra. O rádio toca a gravação do seu pedido de socorro, e desta vez a palavra final se completa: é o nome da pessoa desaparecida, dito como senha. A figura observa da borda da mata, paciente, esperando você decidir qual dos dois acorda.\n\nSobre o capô há uma lanterna potente, um alicate e um crucifixo de metal frio demais para a noite úmida. O seu outro eu abre os olhos sem acordar o resto do corpo e sorri com dentes que demoram a caber na boca. "Ela já tem a sua voz", ele sussurra. "Falta só o seu lugar."', 'Pegar a lanterna potente do capô', 'Pegar o alicate e o crucifixo de metal', 'Acordar sua versão no banco do motorista', 'Usar o nome dela como senha em voz alta'],
    ['Dizer o nome completo da pessoa desaparecida faz a mata inteira se inclinar, como se cada árvore quisesse escutar o que vem depois. Um caminho se abre entre raízes que se retraem com som de cordas molhadas, revelando uma descida para uma cova natural onde corpos respiram devagar sob uma rede de raízes, vivos, pálidos, alimentados pela floresta como frutos que não devem amadurecer. Ela está lá, de olhos fechados, e os lábios dela se movem repetindo o aviso que você ouviu no tronco.\n\nA figura desce atrás de você sem tocar o chão e explica, com a voz dela, que libertar um corpo exige deixar outro respirando no lugar, ou queimar o coração da floresta e matar todos os que ela mantém. Não há terceira opção oferecida, e a ausência dela soa como uma armadilha ou como um teste. As raízes ao redor dos seus tornozelos começam a testar a firmeza da sua pele.', 'Cortar as raízes que prendem o corpo dela', 'Procurar o coração da floresta na cova', 'Oferecer sua voz em troca do corpo dela', 'Recuar e buscar outra saída sem negociar'],
    ['O coração da floresta não é um órgão; é uma árvore invertida sob a terra, com raízes para cima e uma copa enterrada que sussurra com folhas de nomes. Cada folha traz uma pessoa lembrada por alguém, e quando uma folha cai, uma família esquece um rosto no meio do jantar. A figura protege esse lugar sem violência, apenas ficando entre você e ele, mudando de rosto a cada segundo para o rosto que mais te faria hesitar. Ela não implora; ela oferece versões da sua vida em que ninguém sofreu, ninguém sumiu, ninguém precisou ser procurado.\n\nVocê percebe que os itens coletados pelo caminho pesam de um jeito diferente aqui, como se a floresta reconhecesse ferramentas nas mãos de quem se recusou a largá-las. Sem eles, suas opções são obedecer, substituir ou fugir deixando todos para trás. Com eles, talvez exista uma quarta via, brutal e sem garantia, que a figura não previu porque ninguém chegou tão longe carregando tanto.', 'Usar os itens coletados contra a árvore invertida', 'Aceitar a vida sem perdas que ela oferece', 'Atacar a figura no rosto que você mais ama', 'Queimar as folhas de nomes com o isqueiro'],
    ['O desfecho depende do que você carrega e do que você se recusa a entregar. Se chegou de mãos vazias, a floresta aceita sua voz como pagamento, devolve a pessoa desaparecida sem memória de você e deixa sua imitação jantar na sua casa, cada dia mais convincente. Se trouxe os itens certos e usou cada um sem hesitar, o coração invertido racha, as raízes soltam os corpos e a figura perde os rostos um a um, até restar apenas uma presença antiga, faminta e sem nome para chamar. Mesmo assim, ninguém sai inteiro: alguém sempre fica esquecido do lado de fora.\n\nVocê emerge na estrada ao amanhecer com terra nos pulmões, o nome da pessoa desaparecida gravado na memória e um silêncio novo dentro da cabeça onde antes havia vozes familiares. Atrás de você, a mata já fechou a trilha e um graveto, no acostamento, espera a última letra de um nome. A floresta não foi vencida; ela foi interrompida, e sabe exatamente quem a interrompeu.', 'Levar a pessoa desaparecida para fora e nunca voltar', 'Voltar com todos os itens pelo final secreto', 'Queimar a borda da mata antes de partir', 'Guardar o graveto e vigiar quem entrar depois']
  ] },
{ nome: '🔪 O Assassino', fases: [
    ['A chuva bate nas janelas fechadas desde as onze da noite, e a casa inteira parece encolher ao redor de você, cômodo por cômodo, como se as paredes tivessem aprendido a respirar no escuro.\n\nVocê está sozinho porque quis estar sozinho, porque recusou o convite para dormir na casa do seu amigo Rafael e disse que precisava de silêncio, e agora o silêncio tem peso, tem cheiro de madeira úmida e de comida esquecida na pia.\n\nÀs 2h17, a campainha toca uma única vez, curta e seca, e nenhum cachorro da rua late em resposta, nenhum carro passa, nenhum vizinho acende a luz. Você fica imóvel no sofá com o celular apagado na mão, ouvindo o próprio sangue pulsar nos ouvidos, enquanto do outro lado da porta alguma coisa espera sem se mexer, sem tossir, sem arrastar os pés no piso molhado da varanda.', 'Levantar sem fazer barulho e olhar pelo olho mágico', 'Pegar o celular e deixar a gravação ligada', 'Ligar para Rafael e pedir que ele venha agora', 'Gritar perguntando quem está na porta'],
    ['O olho mágico mostra apenas a varanda vazia e a chuva caindo em fios prateados sob a luz amarela da rua, mas a sensação de ser observado não diminui, ela piora, porque vazio também é uma forma de presença quando alguém acabou de sair do seu campo de visão.\n\nVocê encosta o ouvido na porta fria e ouve, depois de longos segundos, uma respiração lenta do outro lado, baixa demais para ser de alguém em pé, como se a pessoa estivesse agachada com a boca perto da fechadura.\n\nA lanterna da gaveta do corredor está a dois passos, pesada e de metal, e o peso dela na mão seria melhor do que as mãos vazias. Então uma voz sussurra o seu nome, não como quem chama, mas como quem confirma uma informação num papel, e o sussurro vem acompanhado de um cheiro metálico e adocicado que atravessa a fresta inferior da porta e gruda no fundo da sua garganta.', 'Trancar também a corrente e recuar para a cozinha', 'Responder ao sussurro exigindo que se identifique', 'Filmar a fresta da porta com o celular', 'Pegar a lanterna de metal da gaveta do corredor'],
    ['Você recua até a cozinha sem virar as costas para a entrada, e cada tábua do assoalho range num tom diferente, denunciando exatamente onde você está para quem quer que esteja ouvindo do lado de fora com uma paciência que não parece humana.\n\nO celular vibra na sua mão e a tela acende com uma mensagem de Rafael: "Não abre a porta para ninguém. Nem para mim." A frase fica ali, brilhando no escuro, e antes que você consiga responder, outra mensagem chega do mesmo número: "Brincadeira. Sou eu aqui fora. Abre logo, tô encharcado."\n\nA chave reserva continua escondida no vaso ao lado da porta, e você não para de pensar nela como uma rota de fuga que ele talvez já conheça. As duas mensagens têm o mesmo horário, o mesmo contato, a mesma foto de perfil sorrindo, e você percebe que uma delas foi escrita por alguém que conhece Rafael o bastante para imitar o jeito dele de digitar, ou por Rafael tentando avisar você de algo que ele mesmo não consegue mais controlar.', 'Ligar para Rafael e ouvir a voz dele ao vivo', 'Perguntar algo que só Rafael saberia responder', 'Pegar a chave reserva escondida no vaso', 'Acreditar na segunda mensagem e abrir a porta'],
    ['A ligação chama quatro vezes e cai numa caixa postal com a voz alegre de Rafael gravada meses atrás, e o contraste entre aquela voz despreocupada e o sussurro atrás da porta faz seu estômago se contrair como um punho.\n\nNa tela, as mensagens continuam chegando em intervalos irregulares, ora pedindo socorro, ora rindo de você, ora descrevendo com precisão o que você está fazendo dentro de casa: a luz da cozinha acesa, a faca que você pegou da gaveta, o modo como você está segurando a respiração.\n\nVocê apaga a luz de imediato, mas já é tarde para fingir que não foi visto, porque quem está fora sabe a planta da casa, sabe onde ficam as janelas sem grade e sabe, sobretudo, que você mora sozinho e que ninguém ouviria um grito através da chuva.', 'Apagar todas as luzes e se esconder no banheiro', 'Ligar para a emergência e sussurrar o endereço', 'Pegar a faca maior da gaveta da cozinha', 'Sair pelos fundos antes que ele entre'],
    ['A atendente da emergência pede calma com uma voz treinada e distante, mas a ligação chia, corta, e no fundo da chamada você ouve outra respiração sincronizada com a sua, como se alguém estivesse escutando a conversa de dentro da própria linha.\n\nNa gaveta ao lado do fogão há um isqueiro e uma vela grossa para quedas de energia, e você os localiza no escuro pelo tato. Ela diz que uma viatura pode demorar quarenta minutos por causa da chuva e das ocorrências na cidade, e pede que você permaneça em local seguro, uma frase inútil que ecoa na cozinha escura enquanto a maçaneta da porta da frente gira devagar, testa a resistência da fechadura e para.\n\nDepois a maçaneta gira de novo, com mais força, e você ouve metal raspando metal num ritmo metódico, sem pressa, sem raiva, apenas o trabalho paciente de alguém que já fez isso antes e sabe exatamente quanto tempo uma fechadura comum aguenta.', 'Empurrar a geladeira contra a porta da cozinha', 'Subir para o quarto e trancar a porta com a cômoda', 'Ficar na sala com a faca apontada para a entrada', 'Pegar o isqueiro e a vela da gaveta'],
    ['Você sobe as escadas de costas, degrau por degrau, e o barulho da fechadura sendo trabalhada lá embaixo acompanha cada passo seu como um metrônomo de contagem regressiva que ninguém pode pausar.\n\nNo quarto, você arrasta a cômoda com os ombros até bloquear a porta, e o esforço faz seus músculos arderem e sua visão escurecer nas bordas, mas o móvel pesado finalmente encosta na madeira e você se senta no chão, tremendo, com as costas contra a parede.\n\nÉ então que você percebe a janela do quarto entreaberta, a cortina molhada balançando para dentro e pegadas úmidas no parapeito, recentes demais, grandes demais, e o cheiro metálico e adocicado de novo, agora dentro do cômodo onde você acabou de se trancar.', 'Fechar a janela e verificar o guarda-roupa', 'Voltar para o corredor antes de ficar encurralado', 'Pegar a corda do varal no guarda-roupa', 'Gritar pela janela para os vizinhos ouvirem'],
    ['No fundo do guarda-roupa, enrolada entre caixas, está a corda resistente do varal que você nunca instalou. O guarda-roupa está vazio, mas as roupas penduradas balançam levemente, como se algo tivesse passado entre elas segundos antes de você abrir a porta, e um cabide ainda gira sozinho no escuro do armário.\n\nVocê grita pela janela até a garganta raspar e algumas luzes se acendem nas casas vizinhas, rostos surgem atrás de vidros embaçados, celulares apontam para a sua casa, e por um instante você acredita que a multidão acordada vai te proteger.\n\nEntão as luzes vão se apagando uma a uma, sem pressa, como se cada vizinho tivesse decidido que aquilo não era problema dele, e o último rosto na janela em frente continua olhando para você mesmo depois de apagar a luz, imóvel, com a testa encostada no vidro.', 'Continuar gritando até alguém chamar ajuda', 'Descer e tentar fugir pela porta dos fundos', 'Trancar a janela e empurrar a cama contra ela', 'Fotografar o rosto na janela em frente'],
    ['Lá embaixo, a fechadura finalmente cede com um estalo pequeno e definitivo, e o som da porta da frente se abrindo para a chuva entra pela casa como uma respiração longa de alívio que não é sua.\n\nPassos molhados atravessam a sala sem pressa, param diante das fotos na estante, e você ouve o vidro de um porta-retrato ser colocado de volta no lugar com um cuidado quase gentil, o que é pior do que qualquer violência imediata.\n\nA voz de Rafael chama seu nome da sala, perfeita em cada entonação, dizendo que a polícia já vem, que está tudo bem, que você pode descer, mas ao mesmo tempo o celular vibra no seu bolso com uma nova mensagem do número dele: "Não desce. Ele aprendeu minha voz."', 'Responder à voz pedindo uma prova impossível', 'Ficar em silêncio absoluto atrás da cômoda', 'Descer com a faca pronta para atacar', 'Ligar de novo para a emergência e deixar aberto'],
    ['Você digita com os dedos dormentes: "Qual foi a última coisa que você me disse pessoalmente?" A resposta vem em três segundos, correta em cada palavra, incluindo a piada ruim sobre a chuva e o abraço rápido na calçada.\n\nLá embaixo, a voz de Rafael repete a mesma frase ao mesmo tempo, palavra por palavra, como se duas bocas estivessem lendo o mesmo roteiro em cômodos diferentes da casa.\n\nEntão o celular mostra uma foto nova, tirada de dentro do seu quarto, de um ângulo alto demais, perto do teto, mostrando você encolhido atrás da cômoda com a faca na mão. A foto foi enviada agora. Por Rafael. E a sombra projetada na parede atrás de você tem braços longos demais para ser sua.', 'Olhar para o teto e encarar o que estiver lá', 'Apagar o celular e mudar de posição no escuro', 'Atirar um objeto no canto alto do quarto', 'Arrastar a cômoda e fugir para o corredor'],
    ['Você não olha para cima. Você corre.\n\nA cômoda arrasta no assoalho com um grito de madeira, a porta do quarto se abre para o corredor escuro e você desce as escadas pulando degraus, com a faca cortando o ar e o coração batendo tão alto que abafa o som dos passos atrás de você.\n\nSobre a mesa de centro, a chave do seu carro brilha sob a luz que entra da rua. Na sala, Rafael está parado no meio do tapete, encharcado, descalço, com as mãos vazias erguidas e os olhos arregalados de terror verdadeiro. "Ele tá com meu celular", ele sussurra. "Ele tá com tudo meu." E atrás dele, na porta aberta para a chuva, uma segunda silhueta idêntica a Rafael sorri sem mostrar os dentes.', 'Puxar Rafael para dentro e trancar a porta', 'Apontar a faca para os dois e exigir distância', 'Correr para a rua sem esperar nenhum dos dois', 'Pegar a chave do carro sobre a mesa de centro'],
    ['Você corre para a rua descalço, e o asfalto frio e áspero rasga a sola dos seus pés enquanto a chuva apaga seus gritos antes que eles cheguem a qualquer janela.\n\nVizinhos aparecem nas varandas, nos portões, atrás de cortinas, dezenas de rostos acordados pela confusão, e por um segundo a rua cheia parece uma muralha entre você e a casa.\n\nMas ninguém desce. Ninguém abre o portão. Eles apenas olham, alguns filmando com o celular, outros com os braços cruzados, e você entende com uma clareza nauseante que uma multidão pode assistir a um assassinato com a mesma atenção com que assiste a um acidente, sem mover um dedo. Atrás de você, os passos molhados saem da casa sem pressa nenhuma.', 'Implorar para um vizinho específico abrir o portão', 'Correr para a avenida em busca de carros', 'Voltar e enfrentar quem saiu da casa', 'Esconder-se entre os carros estacionados'],
    ['O vizinho do portão verde, o homem que você cumprimenta há anos, olha para você, olha para quem vem atrás de você, e então tranca o portão com um clique alto e deliberado, sem dizer uma palavra.\n\nVocê bate nas grades até as mãos sangrarem nos nós dos dedos, e ele recua para dentro da própria casa apagando a luz da varanda, deixando você do lado de fora com a chuva, com os celulares filmando e com a respiração lenta se aproximando pelas suas costas.\n\nUma mão fria pousa no seu ombro com uma delicadeza obscena, e a voz de Rafael, bem perto do seu ouvido, diz: "Ninguém vai te ajudar. Eles já decidiram isso antes de você sair." Você não sabe se quem te tocou é o amigo ou a outra coisa, e essa dúvida paralisa você por um segundo fatal.', 'Girar com a faca contra quem te tocou', 'Arrancar a mão do ombro e correr sem olhar', 'Gritar o nome de Rafael pedindo socorro a ele', 'Cair no chão e fingir desmaio'],
    ['Você gira com a faca e a lâmina encontra apenas ar e chuva, porque quem estava atrás de você já recuou dois passos com uma rapidez que não combina com o corpo encharcado e descalço de Rafael parado a metros de distância.\n\nAgora há dois Rafaels na rua, um chorando e tremendo perto da sua casa, outro seco demais para quem atravessou a chuva, sorrindo com a cabeça inclinada num ângulo errado, como um retrato pendurado torto.\n\nO que chora grita para você correr e não olhar para trás. O que sorri diz, com a mesma voz, que correr só vai cansar você e que a rua inteira já sabe como isso termina. Os vizinhos continuam filmando. Nenhum deles chama a polícia. Nenhum deles pisca na hora certa.', 'Confiar no Rafael que está chorando e fugir com ele', 'Atacar o Rafael que sorri antes que ele se mova', 'Correr sozinho sem confiar em nenhum dos dois', 'Exigir que os vizinhos parem de filmar e ajudem'],
    ['Você corre sozinho, porque confiar virou um luxo que a noite arrancou de você, e cada rua que você atravessa parece a mesma rua, com as mesmas casas fechadas e os mesmos rostos atrás dos vidros.\n\nAtrás de você, os passos não correm. Eles caminham. E mesmo assim a distância entre vocês diminui, como se a rua estivesse encolhendo, como se o bairro inteiro fosse um corredor que termina sempre no mesmo ponto.\n\nSeu celular, que você nem lembrava de estar segurando, vibra com uma transmissão ao vivo da sua própria fuga, filmada de cima, com comentários subindo na tela de pessoas que você conhece, vizinhos, colegas, o próprio Rafael, todos assistindo, nenhum ajudando, e um comentário fixado no topo diz apenas: "Ele já escolheu você. Não adianta."', 'Jogar o celular longe e mudar de direção', 'Entrar num beco estreito para despistar a câmera', 'Parar e enfrentar o perseguidor de frente', 'Seguir correndo até a delegacia do bairro'],
    ['A delegacia está a três quarteirões, mas as luzes dela estão apagadas e a porta de vidro reflete apenas você, encharcado, descalço, com a faca ainda na mão e uma expressão que você não reconhece como sua.\n\nNo reflexo, atrás do seu ombro, Rafael sorri com a cabeça torta, mas quando você se vira não há ninguém na calçada, apenas a chuva diminuindo e o som distante de dezenas de portas se fechando ao mesmo tempo nas casas ao redor.\n\nO celular vibra uma última vez. É uma mensagem de Rafael, e dessa vez você sabe, sem nenhuma dúvida racional, que foi ele quem escreveu: "Não volta pra casa. Ele mora lá agora. E ele tá aprendendo a ser você." Atrás do vidro escuro da delegacia, uma luz acende no fundo do prédio, e uma silhueta alta demais para a porta se levanta devagar.', 'Bater no vidro da delegacia até alguém abrir', 'Voltar para casa e retomar o que é seu', 'Ligar para Rafael e combinar um lugar seguro', 'Sumir da cidade antes do amanhecer'],
  ]},
  { nome: '👁️ A Entidade (creepypasta)', fases: [
    ['Você acorda às 3h33 com a boca seca e o celular vibrando no criado-mudo, mostrando uma notificação que não deveria existir: um vídeo novo na sua galeria, gravado há seis minutos, com a miniatura escura do seu próprio quarto.\n\nVocê mora sozinho. A porta está trancada. Nenhuma câmera de segurança foi instalada, nenhum aplicativo de gravação estava aberto, e mesmo assim o vídeo tem quatro minutos e doze segundos de duração.\n\nNo primeiro quadro, você aparece dormindo de costas para a câmera, respirando devagar, e o ângulo é impossível: alto, perto do teto, do canto onde não há prateleira, não há suporte, não há nada além de parede vazia, da sua certeza desmoronando e de um silêncio que parece esperar você apertar o play.', 'Assistir ao vídeo inteiro sem pausar', 'Pegar o celular e salvar o vídeo como prova', 'Enviar o vídeo para alguém de confiança', 'Verificar a porta e as janelas do apartamento'],
    ['Aos dois minutos, a sua imagem dormindo para de respirar. Não diminui o ritmo. Para. O peito fica imóvel por quarenta segundos inteiros, e você, acordado, percebe que também está prendendo a respiração diante da tela.\n\nEntão, no vídeo, você abre os olhos de uma vez e olha diretamente para a câmera com uma expressão vazia que você nunca fez acordado, e a sua boca se move formando palavras sem som que você reconhece com horror crescente.\n\nVocê volta o vídeo três vezes, aproximando a imagem com os dedos trêmulos, até ter certeza do que os lábios dizem, sílaba por sílaba, olhando para você através do tempo: "Ele está no canto. Não olha." E o canto do seu quarto, agora, está exatamente atrás de você.', 'Não olhar para o canto e sair do quarto', 'Olhar para o canto de uma vez', 'Gravar o quarto com a câmera frontal', 'Acender todas as luzes do apartamento'],
    ['Você acende as luzes com as mãos tremendo e o quarto parece normal, banal, quase ofensivo de tão comum: cama desfeita, roupa no chão, copo de água no criado-mudo, e o canto vazio perto do teto.\n\nMas o copo de água, que você encheu antes de dormir, está agora do outro lado do quarto, sobre a cômoda, ainda cheio, sem uma gota derramada no caminho, como se tivesse sido carregado por mãos cuidadosas demais.\n\nNo espelho do guarda-roupa, o seu reflexo acende a luz um segundo depois de você. Você vê isso com clareza, o atraso impossível, e o reflexo percebe que foi notado, porque ele para de imitar você e apenas fica olhando, com a cabeça levemente inclinada, esperando a sua reação.', 'Quebrar o espelho do guarda-roupa', 'Cobrir o espelho com um lençol', 'Encarar o reflexo e falar com ele', 'Sair do apartamento imediatamente'],
    ['Você cobre o espelho com o lençol e o tecido fica imóvel por três segundos antes de começar a afundar devagar no meio, como se um rosto estivesse pressionando o vidro pelo lado de dentro, moldando nariz, boca e órbitas no pano.\n\nVocê recua até a porta do quarto sem tirar os olhos daquela forma que se desenha, e o rosto no lençol sorri, você vê o tecido esticar onde ficaria a boca, larga demais, subindo pelas bochechas além do limite de um rosto humano.\n\nO celular vibra de novo. Outro vídeo. Gravado agora. A miniatura mostra você de costas para a câmera, olhando para o espelho coberto, e atrás de você, ocupando o canto do teto com o corpo dobrado em ângulos errados, uma figura alta demais observa a cena com a paciência de um predador que nunca precisou correr atrás de presa nenhuma.', 'Arrancar o lençol e encarar o espelho', 'Correr para a porta do apartamento', 'Ligar para alguém e não desligar mais', 'Filmar o espelho coberto sem parar'],
    ['A porta do apartamento está trancada por dentro, com a chave na fechadura, exatamente como você deixou, e essa normalidade é a parte mais aterrorizante, porque significa que nada precisou entrar. Já estava aqui.\n\nVocê liga para a sua irmã, que atende sonolenta e irritada, e enquanto você tenta explicar sem parecer louco, ela fica em silêncio de repente e pergunta, com a voz mudada, quem é a pessoa respirando atrás de você na ligação.\n\nVocê se vira. O corredor está vazio. Mas no celular, a sua irmã sussurra que a respiração parou quando você se virou, como se quem estivesse atrás de você tivesse prendido o ar para não ser descoberto, e então a ligação cai e uma mensagem dela chega: "Não fica sozinho aí. Tô indo."', 'Esperar sua irmã no corredor do prédio', 'Trancar-se no banheiro até ela chegar', 'Descer para a portaria e ficar com o porteiro', 'Pegar a chave da fechadura e sair do apartamento'],
    ['Na portaria, o porteiro da noite olha para você por tempo demais antes de responder ao seu boa-noite, e o olhar dele desvia repetidamente para um ponto acima do seu ombro esquerdo, onde não há nada além da parede de azulejos.\n\nEle diz que você desceu mais cedo, por volta das duas da manhã, ficou parado diante das câmeras do saguão por onze minutos sem piscar e depois subiu de volta sem dizer palavra. Você não desceu. Você estava dormindo. Ou o seu corpo estava fazendo outra coisa enquanto você dormia.\n\nEle gira o monitor para você ver a gravação, e lá está você, de pijama, imóvel, olhando para a câmera com a cabeça inclinada num ângulo errado, e atrás de você, refletida no vidro da portaria, uma silhueta alta demais se dobra para caber no enquadramento, como quem se abaixa para entrar numa porta baixa.', 'Pedir a gravação completa da portaria', 'Perguntar ao porteiro o que ele viu de verdade', 'Esperar sua irmã do lado de fora do prédio', 'Subir e confrontar o que está no apartamento'],
    ['Sua irmã chega em vinte minutos, de casaco sobre o pijama, e o abraço dela é a primeira coisa real e quente da noite inteira, até ela enrijecer nos seus braços e sussurrar no seu ouvido: "Não se mexe. Tem alguém na janela do seu apartamento."\n\nVocês dois olham para cima devagar. No terceiro andar, na sua janela acesa, uma figura ocupa o vão inteiro do vidro, alta demais para o pé-direito do quarto, com a cabeça encostada no teto e os braços longos pendendo até abaixo dos joelhos.\n\nEla não se move. Ela apenas olha para baixo, para vocês, e mesmo a essa distância você sente o olhar como um peso físico no peito, e entende que descer não adiantou nada, porque ela nunca esteve presa ao apartamento. Ela estava presa a você.', 'Entrar no carro da sua irmã e fugir', 'Chamar a polícia e apontar para a janela', 'Filmar a figura na janela como prova', 'Voltar ao apartamento com sua irmã ao lado'],
    ['No carro, com as portas travadas e o motor ligado, sua irmã dirige sem destino enquanto você tenta contar tudo em ordem, e cada detalhe que você relata faz o rosto dela perder um pouco mais de cor.\n\nEla confessa que, na semana passada, você ligou para ela às três da manhã e ficou em silêncio por dois minutos, respirando devagar, e que no fim da ligação uma voz igual à sua, mas arrastada demais, disse: "Ele dorme bem. É fácil entrar."\n\nO retrovisor mostra o banco de trás vazio, mas o cinto de segurança traseiro está afivelado e tensionado, como se segurasse um corpo invisível, e o carro fica pesado, lento, como se carregasse um passageiro a mais que nenhum de vocês convidou.', 'Parar o carro e verificar o banco de trás', 'Continuar dirigindo até amanhecer', 'Ir para a casa da sua irmã', 'Ir para um hospital e pedir ajuda'],
    ['A casa da sua irmã está escura e silenciosa, mas o cachorro dela, que sempre dorme no tapete da sala, está sentado diante da porta de entrada olhando fixamente para o vão superior da madeira, com o pelo eriçado e um rosnado baixo preso na garganta.\n\nSua irmã pega na gaveta da cozinha um gravador antigo do pai de vocês e uma vela grossa de emergência, e coloca os dois sobre a mesa como quem monta um altar improvisado contra algo que não entende.\n\nO cachorro para de rosnar de repente e deita a cabeça no chão, submisso, com os olhos ainda fixos no alto da porta, e esse silêncio obediente é muito pior do que o rosnado, porque animais não se submetem a coisas que eles não conseguem ver.', 'Pegar o gravador antigo e deixar gravando', 'Pegar a vela grossa e acender na sala', 'Trancar todas as portas e janelas da casa', 'Levar o cachorro para o quarto com vocês'],
    ['O gravador capta o que os ouvidos de vocês não captam: uma voz grave e lenta repetindo o seu nome de trás para frente, sílaba por sílaba, vinda de dentro das paredes, acompanhada de um arrastar de unhas compridas demais sobre madeira.\n\nSua irmã encontra, numa caixa de fotos antigas, uma foto da infância de vocês dois no quintal da casa dos seus pais, e atrás das crianças sorrindo, encostada na parede da casa, uma figura alta demais observa a câmera com o rosto borrado pelo tempo.\n\nEla jura que aquela foto nunca teve ninguém atrás. Você vira a foto e lê, no verso, com a letra da sua mãe: "Não deixar ele dormir sozinho de novo." A data é de vinte anos atrás, e a sua memória daquela época tem um buraco exato onde deveria estar uma explicação.', 'Pegar a foto antiga da infância', 'Ouvir a gravação inteira até o fim', 'Ligar para sua mãe e exigir a verdade', 'Queimar a foto na chama da vela'],
    ['Sua mãe atende na primeira chamada, como se estivesse acordada esperando há vinte anos, e quando você descreve o vídeo, ela começa a chorar sem fazer barulho, um choro de quem reconhece uma sentença.\n\nEla conta que, quando você tinha sete anos, você passou a acordar no canto do quarto, em pé, de olhos abertos, conversando com alguém alto demais para a porta, e que um médico chamou aquilo de terror noturno e receitou um remédio que apagava suas noites inteiras.\n\nO remédio funcionou por anos. Você parou de tomá-lo há três semanas, por conta própria, achando que era apenas um hábito antigo. Do outro lado da linha, sua mãe sussurra: "Ele não foi embora, meu filho. Ele só esperou você abrir a porta de novo." E no corredor da casa da sua irmã, passos longos demais começam a se aproximar.', 'Pegar o remédio antigo na bolsa da sua irmã', 'Barricar a porta da sala com o sofá', 'Fugir pelos fundos com sua irmã', 'Encarar o corredor e chamar a entidade pelo nome'],
    ['Você não sabe o nome dela. Ninguém sabe. E é exatamente isso que a torna impossível de expulsar, porque tudo que a humanidade aprendeu sobre demônios, espíritos e maldições depende de nomear a coisa, e ela nunca permitiu ser nomeada.\n\nNo quarto de hóspedes, sua irmã guarda um diário da adolescência onde ela anotava os seus episódios noturnos com uma caligrafia assustada, e entre as páginas há um amuleto de metal escuro que a sua avó costurou no seu travesseiro quando você era criança.\n\nOs passos no corredor param diante da porta da sala. A maçaneta gira devagar, testa a fechadura, para. E uma voz igual à sua, mas arrastada e profunda demais, diz do outro lado: "Abre. Sou eu. Eu dormi bem. Foi fácil entrar."', 'Pegar o diário da sua irmã e ler as anotações', 'Pegar o amuleto de metal escuro', 'Responder à voz sem abrir a porta', 'Empurrar o armário contra a porta da sala'],
    ['O diário descreve noites que você não lembra: você sentado na cama às três da manhã, sorrindo para o canto do teto, repetindo frases que uma criança não deveria conhecer, e a sua irmã fingindo dormir enquanto chorava em silêncio.\n\nA última anotação, com a letra tremida, diz apenas: "Ele fica mais alto quando a gente olha. Não olha. Não olha. Não olha." E logo abaixo, com outra caligrafia, adulta e firme, alguém escreveu anos depois: "Olhar é o convite."\n\nA porta da sala estala nas dobradiças com uma pressão lenta e crescente, o cachorro se esconde debaixo da mesa tremendo, e sua irmã segura a sua mão com força suficiente para deixar marcas, porque ela também ouviu a madeira começar a ceder.', 'Segurar o amuleto e não olhar para a porta', 'Olhar para a porta e encarar o que entrar', 'Quebrar a janela e fugir com sua irmã', 'Pegar o celular e gravar tudo como prova'],
    ['A porta não se abre. Ela se dobra. A madeira curva para dentro como se fosse papelão molhado, e pelo vão que se forma no alto surge primeiro uma mão de dedos longos demais, depois um braço que não termina onde deveria, depois o topo de uma cabeça que raspa no teto.\n\nVocê não olha diretamente, mas vê pela visão periférica a silhueta se desdobrar dentro da sala, alta demais, magra demais, com articulações que se movem na ordem errada, e o cheiro de poeira antiga e carne esquecida invade o cômodo.\n\nSua irmã desmaia ao seu lado sem fazer som. O cachorro para de tremer e fica absolutamente imóvel. E a entidade se inclina sobre você com uma lentidão predatória, aproximando o rosto borrado do seu ouvido para sussurrar, com a sua própria voz: "Agora você dorme. Eu fico acordado por você."', 'Apertar o amuleto contra o peito e resistir ao sono', 'Tomar o remédio e apagar antes que ela entre', 'Arrastar sua irmã para longe da entidade', 'Aceitar o sono e deixar ela assumir'],
    ['O amanhecer chega sem que você perceba a transição, e você acorda no sofá da casa da sua irmã com a boca seca, as unhas sujas de terra que você não sabe de onde veio e um vídeo novo na galeria do celular.\n\nNo vídeo, você aparece em pé no quintal às quatro da manhã, imóvel sob a chuva fina, olhando para a câmera com a cabeça inclinada num ângulo errado, enquanto atrás de você a entidade se dobra sobre os seus ombros como uma sombra que aprendeu a ter peso.\n\nSua irmã acorda e pergunta se você dormiu bem, e a sua boca responde sozinha, com um sorriso que você não comandou: "Dormi ótimo. Foi fácil." Ela recua um passo. Você sente os próprios lábios continuarem sorrindo. E no reflexo da janela, o seu reflexo demora um segundo a mais para sorrir junto.', 'Contar a verdade para sua irmã e pedir ajuda', 'Apagar o vídeo e fingir que nada aconteceu', 'Procurar o médico que receitou o remédio', 'Sair da casa antes que ela perceba mais'],
  ] },
{ nome: '🏥 Hospital Abandonado', fases: [
    ['A chuva cai pesada sobre o asfalto rachado enquanto você encara a fachada enegrecida do Hospital Santa Clara, fechado há vinte anos depois que um incêndio consumiu a ala leste com pacientes ainda presos às camas. O portão de ferro está entreaberto e range a cada rajada de vento, soltando um cheiro de fumaça antiga, mofo e algo adocicado que apodreceu sem jamais ser removido.\n\nSua lanterna atravessa a recepção e encontra cadeiras de rodas tombadas, prontuários espalhados e uma maca com lençóis queimados nas bordas, ainda moldados pelo contorno de um corpo. No balcão, um telefone fora do gancho emite um chiado baixo, embora os fios estejam cortados e pendurados da parede como veias arrancadas.\n\nEntão o chiado muda de ritmo e você distingue uma respiração lenta do outro lado da linha morta, seguida pelo arrastar de pés descalços sobre vidro quebrado em algum corredor invisível. A porta principal se fecha atrás de você com um estrondo seco, e a fechadura gira sozinha, duas vezes, trancando você para dentro.', 'Forçar a porta principal com o ombro até ela ceder', 'Atender o telefone e ouvir quem respira do outro lado', 'Seguir o som dos pés descalços pelo corredor escuro', 'Quebrar a janela da recepção e sair pela abertura'],
    ['O corredor da emergência se estende além do alcance da lanterna, com portas numeradas dos dois lados e marcas negras de fumaça subindo pelas paredes até o teto estourado. Sob seus sapatos, o piso está coberto por uma camada fina de cinza que guarda pegadas recentes, todas descalças, todas indo na mesma direção que você.\n\nDe uma sala à esquerda vem o som ritmado de um monitor cardíaco, um apito regular demais para um prédio sem energia há duas décadas. Quando você aproxima a luz, o apito acelera, como se o aparelho estivesse registrando o seu coração e não o de algum paciente esquecido.\n\nNa parede, uma placa de triagem ainda lista nomes escritos à mão, e o último nome da fila, com tinta fresca escorrendo, é o seu. Atrás de você, uma das portas que estava fechada se abre devagar, exalando ar quente e o odor de pele queimada.', 'Entrar na sala do monitor e desligar o aparelho', 'Apagar seu nome da placa de triagem com a mão', 'Correr na direção oposta às pegadas na cinza', 'Fechar a porta que se abriu e travar com a maca'],
    ['A enfermaria coletiva guarda doze camas em fileiras, cada uma com lençóis endurecidos pela fuligem e pulseiras de identificação penduradas nas grades de metal. Algumas pulseiras ainda trazem datas do ano do incêndio, mas os nomes foram raspados com tanta força que o plástico ficou translúcido e áspero.\n\nNo fundo da sala, uma cortina de isolamento balança sem vento, e atrás dela alguém tosse com o som molhado de pulmões cheios de fumaça e líquido. A tosse para no instante em que sua lanterna toca o tecido, substituída por um silêncio atento, de quem percebeu que foi descoberto.\n\nVocê nota então que os colchões afundam e sobem em ritmos diferentes, como se corpos invisíveis respirassem sob os lençóis queimados. Um deles, o mais próximo da cortina, começa a se erguer lentamente até sentar, mantendo a forma vazia de uma pessoa coberta.', 'Arrancar a cortina de isolamento de uma vez', 'Recuar sem tirar os olhos da cama que se ergue', 'Chamar pelo nome raspado na pulseira mais próxima', 'Atear fogo ao lençol da cama que se moveu'],
    ['A escada de incêndio desce para um patamar inundado onde a água negra reflete sua lanterna sem refletir o seu rosto, apenas o teto rachado acima. Cada degrau range sob seu peso, e o corrimão está coberto por impressões de mãos em fuligem, algumas pequenas demais para pertencerem a adultos.\n\nNo andar inferior, o cheiro muda para desinfetante vencido misturado a carne estragada, e você reconhece a placa torta do necrotério pendurada por um único parafuso. A porta de aço está entreaberta, deixando escapar um frio que não combina com o calor úmido do restante do prédio.\n\nDe dentro vem o som metálico de gavetas sendo abertas uma após outra, com pausas calculadas entre elas, como se alguém procurasse um corpo específico. Quando a última gaveta se abre, o som para, e uma voz rouca sussurra o seu nome de dentro do compartimento vazio.', 'Descer e empurrar a porta do necrotério com o pé', 'Subir de volta antes que a voz repita seu nome', 'Responder à voz e perguntar o que ela procura', 'Bloquear a escada com um armário tombado'],
    ['As gavetas do necrotério estão abertas em sequência, revelando sacos pretos inchados e etiquetas amareladas com números que não correspondem a nenhum registro da recepção. Um dos sacos se move em espasmos fracos, não como alguém tentando sair, mas como algo lá dentro aprendendo a imitar o movimento de um corpo.\n\nSobre a mesa de autópsia, instrumentos cirúrgicos foram alinhados com precisão obsessiva, todos apontando para a cabeceira onde um prontuário aberto descreve um procedimento com o seu nome e a data de hoje. A tinta da assinatura ainda está molhada, e a caligrafia é idêntica à sua.\n\nA luz da lanterna falha por três segundos e, quando volta, os instrumentos mudaram de posição, agora cercados por pegadas molhadas que vão da mesa até as suas costas. Você sente um hálito gelado na nuca e o toque leve de dedos longos demais testando a pele sobre a sua coluna.', 'Pegar um bisturi da mesa e virar de uma vez', 'Queimar o prontuário com o seu nome imediatamente', 'Entrar numa gaveta vazia e fechar por dentro', 'Correr para a porta sem olhar para trás'],
    ['O centro cirúrgico mantém a mesa operatória no centro, cercada por focos apagados que, mesmo sem energia, parecem acompanhar seu movimento com reflexos nos vidros escuros. O chão está marcado por um círculo de cinza desenhado com cuidado, e dentro dele há pegadas que terminam abruptamente diante da mesa.\n\nNas prateleiras, frascos de vidro guardam órgãos deformados pelo calor do incêndio, suspensos num líquido turvo que borbulha de vez em quando sem fonte de calor. Um dos frascos contém algo que se contrai quando sua luz passa, reagindo como um coração que reconhece um ritmo familiar.\n\nA porta se fecha e o ar fica pesado, com cheiro de éter e sangue antigo, enquanto um bisturi desliza sozinho pela bandeja até cair no chão apontando para você. Do alto-falante quebrado no canto, uma gravação distorcida anuncia que a cirurgia vai começar e pede que o paciente pare de resistir.', 'Quebrar os frascos e espalhar o líquido pelo chão', 'Deitar na mesa para interromper o ritual do círculo', 'Apagar a lanterna e esperar no escuro absoluto', 'Arrombar a porta com o cilindro de oxigênio'],
    ['Você escapa para a ala pediátrica e o silêncio muda de textura, porque aqui até o gotejar das tubulações parece contido, como se o prédio prendesse a respiração. Berços de metal enferrujado ocupam a sala, e sobre cada colchão há um brinquedo derretido pelo calor, fundido ao tecido numa massa disforme.\n\nUm gravador sobre a mesa de enfermagem liga sozinho e reproduz uma ronda noturna antiga, com uma enfermeira contando leitos em voz baixa e profissional. A contagem passa do número de berços da sala, continua subindo, e então ela diz: "Leito treze, paciente acordado, olhando para mim."\n\nNão existe leito treze nesta ala, mas o berço mais distante começa a balançar num ritmo lento e regular, rangendo nas juntas oxidadas. Dentro dele, sob um cobertor chamuscado, algo pequeno demais para ser uma criança se senta e vira a cabeça na sua direção, sem pressa nenhuma.', 'Parar o berço com as duas mãos e olhar dentro', 'Pegar o gravador da mesa de enfermagem', 'Sair de costas mantendo a luz no berço', 'Perguntar à gravação quem ocupa o leito treze'],
    ['A farmácia do hospital foi saqueada anos atrás, mas as prateleiras do fundo permanecem intactas, com frascos alinhados por tamanho e rótulos escritos à mão em tinta vermelha desbotada. Nenhum rótulo traz nome de remédio, apenas horários: 02:13, 02:14, 02:15, seguindo em sequência até o horário exato em que você entrou no prédio.\n\nAtrás do balcão, um armário de controlados está aberto e vazio, exceto por uma seringa preparada sobre um pano cirúrgico, com líquido escuro demais para ser qualquer medicamento. Ao lado, uma receita preenchida com seus dados prescreve uma dose única, administrada por via que você não reconhece, assinada por um médico morto no incêndio.\n\nEntão as luzes de emergência do corredor acendem em vermelho, uma única vez, e você vê sua sombra projetada na parede com uma segunda sombra colada às suas costas. Quando a luz apaga, a seringa não está mais sobre o pano, e algo frio encosta na lateral do seu pescoço.', 'Agarrar a mão invisível junto ao seu pescoço', 'Derrubar a prateleira de frascos para criar barreira', 'Fugir pelo duto de ventilação aberto no teto', 'Pegar a seringa preparada sobre o pano cirúrgico'],
    ['A capela do hospital sobreviveu ao incêndio de um modo que desafia a lógica, com bancos intactos, velas consumidas até a base e um altar coberto por fotografias de pacientes sem rosto. As imagens foram queimadas exatamente onde ficavam os olhos e a boca, deixando cabeças lisas e anônimas voltadas para a entrada.\n\nEntre os bancos, dezenas de pulseiras de identificação foram amarradas umas às outras formando uma corrente que serpenteia pelo chão até desaparecer sob a porta da sacristia. Cada pulseira traz um nome e uma data de óbito, e as datas avançam ano após ano, muito depois do fechamento do hospital.\n\nVocê segue a corrente com a luz até encontrar a última pulseira, ainda em branco, mas já com a data de amanhã impressa em tinta nítida. Atrás do altar, uma porta que não existia nos mapas do prédio se abre para uma escadaria descendente, de onde sobe o som de muitas vozes sussurrando ao mesmo tempo.', 'Descer a escadaria atrás do altar seguindo as vozes', 'Pegar uma vela do altar da capela', 'Fechar a porta da sacristia e travar com um banco', 'Fotografar as imagens sem rosto para provar depois'],
    ['A escadaria termina num arquivo subterrâneo onde estantes de aço guardam caixas de prontuários marcadas por ano, incluindo anos que ainda não aconteceram. O ar aqui é seco e quente, com cheiro de papel queimado, e sua lanterna revela pegadas de fuligem subindo pelas paredes até o teto baixo.\n\nUma caixa com o ano atual está aberta sobre a mesa, contendo registros de internações de pessoas que desapareceram na cidade nas últimas décadas sem deixar rastro. Cada ficha termina com a mesma anotação médica, escrita por mãos diferentes ao longo dos anos: "Paciente transferido para a ala que não consta na planta."\n\nNo fundo do arquivo, entre duas estantes, há uma porta de enfermaria com o número riscado e substituído pelo seu nome, escrito em carvão com letras trêmulas. Do outro lado, alguém bate três vezes, espera, e bate de novo no ritmo exato das batidas do seu coração acelerado.', 'Abrir a porta com seu nome e encarar o que bate', 'Pegar a caixa de prontuários e fugir pela escada', 'Bater de volta três vezes e esperar a resposta', 'Incendiar o arquivo para destruir os registros'],
    ['A ala que não consta na planta é um corredor idêntico ao da emergência, mas invertido, com os números das portas em ordem decrescente e o piso coberto por cinza ainda morna. Aqui o cheiro de fumaça é recente, como se o incêndio tivesse acontecido minutos atrás e não há vinte anos.\n\nPacientes de avental caminham devagar entre as portas, todos de costas para você, todos com a pele marcada por queimaduras antigas que não sangram nem cicatrizam. Eles param ao mesmo tempo quando você pisa no corredor, mas nenhum se vira, apenas inclinam a cabeça para escutar melhor.\n\nUma enfermeira alta demais, com o uniforme chamuscado e o rosto coberto por uma máscara cirúrgica enegrecida, surge no fim do corredor empurrando uma cadeira de rodas vazia. Ela aponta para a cadeira e diz, com voz de quem fala através de cinza: "Sua vaga abriu, o médico já está esperando."', 'Recusar a cadeira e correr pelo corredor invertido', 'Sentar na cadeira para descobrir aonde ela leva', 'Arrancar a máscara da enfermeira alta', 'Entrar numa porta numerada e trancar por dentro'],
    ['A sala de espera da ala invertida tem relógios em todas as paredes, cada um parado num horário diferente, exceto um que anda para trás contando os minutos desde a sua chegada. Nas cadeiras, pessoas aguardam com senhas de papel nas mãos, imóveis, com os olhos abertos e cobertos por uma película de fuligem.\n\nO painel de senhas acende com um estalo e exibe o seu número, embora você não tenha retirado senha alguma ao entrar neste lugar impossível. Todas as cabeças se viram para você ao mesmo tempo, num movimento seco e sincronizado que faz os pescoços estalarem em coro.\n\nUma mulher na primeira fileira, com o avental colado ao corpo queimado, sussurra sem mover os lábios rachados: "Quando chamarem de novo, não levante, porque quem levanta nunca mais senta." O painel apaga, reacende, e o seu número surge outra vez, agora acompanhado do seu nome completo.', 'Permanecer sentado e ignorar o chamado do painel', 'Levantar e atravessar a sala até o guichê', 'Arrancar o painel da parede e quebrar os fios', 'Trocar de lugar com a mulher que sussurrou'],
    ['O guichê se abre para um consultório onde um médico de jaleco queimado escreve sem parar num prontuário, sem levantar os olhos fundos e sem piscar uma única vez. A caneta dele não usa tinta, mas deixa marcas escuras e úmidas no papel, e cada linha escrita faz sua pele arder num ponto diferente do corpo.\n\nEle finalmente fala, com a calma de quem já repetiu aquilo mil vezes: "O incêndio não matou ninguém, apenas transferiu todos para o turno permanente, e o turno precisa de reposição." Sobre a mesa, um contrato de internação aguarda sua assinatura, com cláusulas que prometem alta em troca de outra pessoa ocupar o seu leito.\n\nVocê percebe que as paredes do consultório respiram, expandindo e contraindo como um pulmão doente, e que a porta por onde entrou agora é apenas uma cicatriz na parede. O médico empurra a caneta na sua direção e o relógio para trás na sala de espera acelera, roubando minutos que você sente saírem do corpo.', 'Assinar o contrato e indicar outra pessoa para o leito', 'Rasgar o contrato e enfiar a caneta na parede viva', 'Pegar o contrato de internação da mesa do médico', 'Quebrar a janela do consultório com a cadeira'],
    ['A janela quebrada revela que o hospital, visto de dentro da ala invertida, está cercado por uma cidade em chamas que não existe do lado de fora, com sirenes distantes que nunca se aproximam. O vento que entra traz fagulhas e o som de dezenas de pessoas chamando por socorro de janelas que você não consegue localizar.\n\nAtrás de você, os pacientes do turno permanente se acumulam no corredor, bloqueando qualquer retorno, todos voltados para a janela como quem assiste a um espetáculo conhecido. A enfermeira alta segura sua pulseira de identificação já preenchida, com seu nome, sua data de entrada e um espaço em branco para a data de saída.\n\nEntão você entende a regra que sustenta o lugar: o hospital só libera um paciente quando outro entra voluntariamente, e a porta principal se abriu para você porque alguém, lá fora, acabou de empurrar o portão. Uma lanterna nova surge na recepção distante, e uma voz desconhecida chama, sem saber o que a espera.', 'Gritar para avisar a pessoa que acabou de entrar', 'Pular pela janela em direção à cidade em chamas', 'Pegar a pulseira de identificação das mãos da enfermeira', 'Empurrar os pacientes e forçar caminho ao corredor'],
    ['Você corre pela recepção enquanto o prédio inteiro geme, com portas batendo em sequência e o monitor cardíaco disparando num ritmo que imita passos atrás dos seus. A pessoa que entrou está parada junto ao balcão, segurando a lanterna com as duas mãos, e o telefone morto já começou a tocar para ela.\n\nAtrás de você, a enfermeira alta estende a pulseira e o médico observa da porta da ala invertida, paciente, porque o hospital sempre cobra o seu preço de um jeito ou de outro. A fechadura da porta principal gira devagar, oferecendo uma única saída, mas o preço dela é deixar a outra pessoa ocupar o seu lugar no turno permanente.\n\nVocê sabe que só quem juntou os itens certos pelo caminho — bisturi, gravador, vela, contrato e o resto do que os mortos deixaram — pode forçar o final secreto e fechar a ala invertida para sempre. A voz do médico chega clara, sem pressa, como um diagnóstico final: "Escolha rápido, porque o leito não fica vazio por muito tempo."', 'Sair e deixar a outra pessoa presa no seu lugar', 'Voltar e arrastar a pessoa para fora com você', 'Ficar no leito e libertar quem acabou de entrar', 'Pegar o telefone morto do balcão da recepção'],
  ]},
  { nome: '👹 O Monstro da Estrada', fases: [
    ['O motor morre de repente no quilômetro mais vazio da estrada, sem tremer, sem falhar antes, como se algo tivesse desligado o carro por dentro. Os faróis apagam em seguida, o painel escurece, e o silêncio que sobra é absoluto demais para uma rodovia, sem grilos, sem vento, sem nenhum outro veículo no horizonte.\n\nSeu celular mostra bateria cheia, mas nenhuma rede, e a tela congela no horário exato em que o motor parou, recusando qualquer comando. No acostamento, placas antigas de acidentes foram pregadas numa cerca, com nomes e datas riscados, e a mais recente tem a data de hoje ainda fresca na madeira.\n\nEntão você ouve passos no asfalto atrás do carro, lentos e pesados, parando exatamente onde o retrovisor não alcança. Uma respiração úmida embaça o vidro traseiro por fora, desenhando um círculo de vapor na altura de uma cabeça muito acima do teto do veículo.', 'Travar as portas e ficar imóvel sem olhar para trás', 'Ligar o pisca-alerta e buzinar sem parar', 'Sair do carro e correr pela estrada escura', 'Abrir o capô para tentar religar o motor'],
    ['Os passos contornam o carro devagar, arrastando algo metálico pelo asfalto que solta faíscas breves e ilumina pernas longas demais, dobradas em ângulos errados. Você se encolhe no banco enquanto uma sombra enorme cobre o para-brisa, bloqueando até o brilho fraco das estrelas sobre a estrada.\n\nGarras riscam o teto num traçado lento e deliberado, não para abrir o metal, mas para marcar território, como quem assina o próprio nome sobre a presa. O som entra pelos seus dentes e desce pela coluna, e o cheiro que invade as frestas é de carne podre, gasolina e terra revirada de cemitério.\n\nA criatura para junto à sua janela e você sente o peso dela apoiar-se no carro, fazendo a suspensão ceder com um gemido metálico. Uma voz que imita mal a voz humana, como se aprendida de gravações de rádio, sussurra junto ao vidro: "Abre, eu só quero carona."', 'Responder que não há lugar e mandar ela ir embora', 'Acelerar o motor morto repetindo a partida', 'Quebrar o vidro oposto e fugir pelo outro lado', 'Ficar em silêncio absoluto fingindo estar morto'],
    ['O silêncio dura pouco, porque a criatura começa a bater no vidro com um ritmo paciente, três batidas, pausa, três batidas, como quem conhece boas maneiras e as usa como ameaça. A cada sequência, uma rachadura nova nasce no canto da janela e avança em direção ao seu rosto refletido.\n\nNo banco de trás, algo se mexe sob o casaco que você jogou ali horas atrás, embora você esteja sozinho no carro desde o início da viagem. O tecido sobe e desce num ritmo de respiração, e uma mão pálida, com dedos compridos demais, desliza para fora e tateia o encosto do seu banco.\n\nVocê entende, com um frio que sobe do estômago, que a coisa lá fora talvez nunca tenha precisado entrar, porque parte dela já estava dentro esperando você parar. A mão no encosto fecha os dedos devagar, e a voz junto à janela repete, agora sem imitar ninguém: "Você parou, então você é meu."', 'Pular para o banco do passageiro e sair correndo', 'Agarrar a mão pálida e prendê-la no cinto de segurança', 'Girar a chave e forçar o carro ladeira abaixo', 'Enfrentar a criatura com o extintor do porta-malas'],
    ['Você rola pelo acostamento de cascalho e se levanta correndo, com os pulmões queimando e o som de passos enormes ganhando terreno atrás de você sem nenhum esforço. A estrada não tem curvas, não tem casas, não tem postes acesos, apenas mato alto dos dois lados sussurrando mesmo sem vento.\n\nPlacas de quilometragem surgem a cada poucos metros, mas os números diminuem em vez de aumentar, como se você corresse de volta para o ponto onde o carro morreu. Uma delas, fincada torta na terra, traz seu nome gravado à mão e a palavra "parou" riscada logo abaixo, ainda soltando lascas frescas.\n\nAtrás de você, a criatura não corre mais, apenas caminha, porque sabe que a estrada foi feita para cansar quem foge e devolver quem insiste. Você avista então uma luz fraca entre as árvores, uma janela acesa onde não deveria existir construção nenhuma, e ouve uma mulher chamando seu nome com a voz da sua mãe.', 'Correr em direção à janela acesa entre as árvores', 'Ignorar a voz e continuar pela estrada sem parar', 'Esconder-se no mato alto e prender a respiração', 'Voltar ao carro e tentar a partida mais uma vez'],
    ['A casa entre as árvores não tem porta da frente, apenas janelas acesas em todos os andares, e em cada janela uma silhueta imóvel observa você se aproximar. O quintal está cheio de carros enferrujados com placas de décadas diferentes, todos com as portas abertas e os bancos marcados por arranhões profundos.\n\nNa varanda, um homem idoso balança numa cadeira e sorri com dentes demais, oferecendo um copo de água turva e um telefone fixo sobre a mesa. Ele diz, sem mover a boca direito: "Todo mundo que para aqui liga para casa uma última vez, é a regra da estrada, não minha."\n\nVocê percebe que o homem não pisca e que sua sombra, projetada pela luz da janela, tem chifres e braços longos que não combinam com o corpo sentado. Dentro da casa, um telefone começa a tocar, e o toque é idêntico ao do seu celular morto no bolso.', 'Aceitar o telefone e ligar pedindo socorro', 'Recusar a água e recuar sem virar as costas', 'Perguntar ao homem quantos já pararam ali', 'Entrar na casa seguindo o toque do telefone'],
    ['Dentro da casa, o corredor é comprido demais para o tamanho da construção e as paredes estão cobertas por fotografias de motoristas sorrindo ao lado dos próprios carros. Em cada foto, uma sombra alta aparece atrás da pessoa, um pouco mais perto a cada imagem da sequência, até encostar no ombro dela.\n\nA última fotografia da fileira mostra o seu carro no acostamento, ainda com os faróis acesos, e você ao volante olhando para a estrada sem perceber a sombra no banco de trás. A foto foi tirada minutos atrás, mas já está amarelada nas bordas, como se envelhecesse rápido demais dentro desta casa.\n\nO telefone toca no fim do corredor, sobre uma mesa cercada por chaves de carros penduradas em pregos, cada chave com uma etiqueta de nome e data. Uma das etiquetas, ainda sem poeira, traz o seu nome, e a chave pendurada nela é a cópia exata da que está no seu bolso.', 'Atender o telefone no fim do corredor', 'Pegar a chave com seu nome e fugir da casa', 'Queimar as fotografias dos motoristas na parede', 'Seguir o corredor além do telefone sem atender'],
    ['Você atende e ouve a própria voz do outro lado, ofegante, dizendo para não confiar na casa, não aceitar água e, acima de tudo, não olhar para o teto. A ligação cai antes que você pergunte quem fala, mas o aviso chega tarde, porque um arrastar lento já começou sobre as tábuas acima da sua cabeça.\n\nSobre a mesa, ao lado do telefone, há um diário de capa dura aberto na última página, com anotações de motoristas que passaram pela casa ao longo de cinquenta anos. Todas as caligrafias são diferentes, mas todas terminam na mesma frase interrompida, escrita com a mão tremendo: "Ele não caça na estrada, ele caça quem para."\n\nO arrastar no teto para exatamente sobre você e uma gota escura cai na página aberta, seguida por outra, desenhando um caminho até a porta dos fundos. Atrás dessa porta, alguém gira a maçaneta devagar, testando se você trancou, e sussurra com a voz do homem da varanda: "A ligação acabou, agora é a minha vez."', 'Pegar o diário de capa dura da mesa', 'Olhar para o teto apesar do aviso da ligação', 'Fugir pela janela lateral sem fazer barulho', 'Trancar a porta dos fundos com a mesa do telefone'],
    ['A janela lateral dá para o quintal de carros mortos, onde cada veículo guarda no para-brisa um bilhete com a mesma letra apressada pedindo para não parar na estrada. Você atravessa entre as carcaças com o coração disparado, desviando de portas abertas que rangem sozinhas quando você passa perto demais.\n\nNuma caminhonete antiga, sobre o banco do motorista, há uma espingarda de cano serrado e uma caixa de cartuchos, deixadas ali por alguém que não teve tempo de usá-las. No retrovisor quebrado, você vê a casa atrás de você com todas as janelas acesas, e em cada janela a mesma silhueta alta inclina a cabeça ao mesmo tempo.\n\nEntão os faróis de todos os carros do quintal acendem juntos, cegando você por um instante, e motores mortos começam a roncar em coro, sem nenhum motorista ao volante. A caminhonete ao seu lado treme, a porta do passageiro se abre sozinha, e uma mão comprida demais se apoia no encosto, esperando você decidir.', 'Pegar a espingarda de cano serrado da caminhonete', 'Correr entre os carros em direção à estrada', 'Entrar num carro aceso e tentar dirigir para fora', 'Esconder-se no porta-malas de um carro enferrujado'],
    ['A estrada recebe você de volta com um silêncio ainda pior, porque agora nem o ronco dos motores do quintal alcança este trecho, como se o mundo tivesse sido cortado ao meio. Seus pés encontram o asfalto rachado e você percebe marcas de freada antigas convergindo para o mesmo ponto, dezenas delas, todas terminando de repente.\n\nNo meio da pista, um mapa rodoviário aberto está preso sob uma pedra, com rotas riscadas em vermelho e um círculo desenhado exatamente onde você está parado. As anotações nas margens, em caligrafias diferentes, repetem o mesmo aviso com urgência crescente: "Não pare", "Não pare", "Ele já sabe seu nome".\n\nVocê ouve então um carro se aproximando ao longe, com faróis fracos cortando a escuridão, e por um segundo a esperança aperta seu peito com força quase dolorosa. Mas o carro anda devagar demais, sem som de motor, e os faróis estão altos demais, na altura dos olhos de algo que caminha sobre duas pernas.', 'Pegar o mapa rodoviário preso sob a pedra', 'Acenar para o veículo que se aproxima na escuridão', 'Deitar no acostamento e fingir estar morto', 'Correr para o mato do lado oposto da estrada'],
    ['O posto de gasolina abandonado surge na curva como uma promessa falsa, com bombas enferrujadas, uma loja de conveniência sem vidros e um letreiro que pisca uma única letra vermelha. Dentro da loja, prateleiras vazias guardam apenas poeira e pegadas enormes que vão do balcão até o banheiro dos fundos.\n\nAtrás do caixa, uma faca de caça está cravada no balcão ao lado de um isqueiro de metal e de um bilhete preso por um prego, escrito com sangue seco nas bordas. O bilhete diz: "Ele odeia fogo e odeia ser cortado, mas adora quando a gente tenta, porque tentar faz barulho."\n\nA porta do banheiro se abre sozinha e de lá vem o cheiro de água parada e carne esquecida, junto com o som de algo grande se desdobrando num espaço pequeno demais. Você recua entre as prateleiras enquanto uma sombra comprida se projeta no piso, avançando na sua direção sem que nenhum corpo a acompanhe.', 'Pegar a faca de caça cravada no balcão', 'Pegar o isqueiro de metal junto ao bilhete', 'Incendiar as bombas de gasolina do posto', 'Fugir pela porta dos fundos da loja'],
    ['Atrás do posto, uma trilha de terra desce até um rio estreito onde a água corre negra e silenciosa, refletindo uma lua que não está no céu desta noite. Uma ponte de madeira apodrecida cruza o rio, e no meio dela uma corda grossa está amarrada ao corrimão, balançando sobre a correnteza sem nenhum vento.\n\nNa margem, pegadas enormes entram na água e não saem do outro lado, como se a criatura tivesse atravessado por baixo da superfície esperando do outro lado. Você ouve bolhas subindo perto da ponte, em intervalos regulares, no ritmo de uma respiração contida por pulmões que não precisam de ar.\n\nEntão uma voz sobe da água, imitando a sua com perfeição assustadora, pedindo ajuda como se você mesmo estivesse se afogando no rio escuro. A corda na ponte se estica sozinha, apontando para a água, e algo pálido e comprido desliza sob a superfície em direção à margem onde você está.', 'Pegar a corda grossa amarrada na ponte', 'Atravessar a ponte correndo sem olhar para a água', 'Responder à voz que imita a sua no rio', 'Voltar pela trilha em direção ao posto abandonado'],
    ['Do outro lado do rio, uma cabana de caçador guarda a entrada da mata fechada, com janelas pregadas por tábuas e um machado cravado no cepo junto à porta. Ossos de animais foram pendurados no beiral em fileiras ordenadas, mas entre eles há ossos que não pertencem a nenhum animal conhecido.\n\nDentro da cabana, uma lamparina ainda acesa ilumina um mapa da região pregado na parede, onde estradas foram apagadas com carvão e apenas uma rota permanece desenhada até uma ponte antiga. Ao lado do mapa, um gravador de fita espera sobre a mesa, com o botão de reprodução gasto pelo uso repetido de mãos desesperadas.\n\nVocê aperta o botão e ouve um caçador descrevendo a criatura com a voz quebrada: "Ela coleciona quem para, guarda as chaves, guarda os nomes, e só solta quem atravessa a ponte velha sem olhar para trás." A fita termina com um grito cortado e, lá fora, o machado sai do cepo com um estalo seco de madeira.', 'Pegar o machado cravado no cepo da cabana', 'Pegar o gravador de fita sobre a mesa', 'Estudar o mapa e memorizar a rota da ponte velha', 'Apagar a lamparina e esperar a criatura passar'],
    ['A rota da ponte velha atravessa um cemitério de beira de estrada onde cruzes de madeira marcam motoristas sem nome, cada uma com uma chave de carro pendurada por um fio enferrujado. O vento aqui sopra ao contrário, empurrando você de volta, e carrega sussurros que repetem placas, horários e últimos pedidos de socorro.\n\nNum túmulo recente, ainda sem cruz, um amuleto de ferro está fincado na terra ao lado de um crucifixo quebrado ao meio, como se alguém tivesse tentado tudo e falhado em sequência. A terra do túmulo está remexida por dentro, com marcas de dedos subindo pelas bordas em direção à superfície.\n\nAtrás de você, entre as cruzes, a criatura finalmente se mostra por inteiro sob a luz que não vem de lugar nenhum: alta demais, magra demais, com a cabeça inclinada num ângulo que nenhum pescoço sustenta. Ela segura dezenas de chaves entre os dedos compridos e as faz tilintar, uma por uma, contando os que pararam antes de você.', 'Pegar o amuleto de ferro fincado no túmulo', 'Pegar o crucifixo quebrado ao lado do túmulo', 'Correr entre as cruzes sem olhar para trás', 'Encarar a criatura e exigir suas chaves de volta'],
    ['A ponte velha aparece no fim da trilha, suspensa sobre um desfiladeiro onde nenhum rio corre, apenas um escuro tão profundo que a lanterna não encontra o fundo. As tábuas rangem sob seus pés e cada passo faz as chaves penduradas nas cordas laterais tilintarem, anunciando sua travessia para tudo que caça nesta estrada.\n\nNo meio da ponte, uma caixa de metal está presa às cordas, contendo remédios, uma lanterna potente e um bilhete de quem quase conseguiu atravessar antes de você. O bilhete avisa: "Ela não pode pisar na ponte, mas pode alcançar quem hesita, então atravesse com tudo que juntou ou não atravesse."\n\nA criatura surge na entrada da ponte e estica um braço comprido demais sobre as tábuas, com os dedos arranhando a madeira a poucos metros dos seus pés. Atrás dela, os faróis de dezenas de carros mortos acendem na estrada, e todos os motoristas que pararam observam em silêncio, esperando você cair ou passar.', 'Pegar a lanterna potente da caixa de metal', 'Pegar os remédios guardados na caixa da ponte', 'Atravessar correndo sem olhar para o desfiladeiro', 'Cortar as cordas da ponte atrás de você'],
    ['Você alcança o outro lado quando o céu começa a clarear numa faixa fina e suja sobre as montanhas, e a estrada finalmente volta a ter som de vento, insetos e um caminhão distante se aproximando. Atrás de você, a ponte velha some na névoa como se nunca tivesse existido, levando junto o tilintar das chaves e o peso daquela presença.\n\nSeu carro está parado no acostamento exatamente onde morreu, com o motor ligando na primeira tentativa, mas o banco de trás guarda marcas frescas de dedos compridos no encosto. No painel, o relógio voltou a andar, o celular recuperou o sinal, e uma mensagem desconhecida chegou durante a noite dizendo apenas: "Você não parou da próxima vez."\n\nVocê sabe que atravessar não foi o mesmo que vencer, porque a criatura coleciona quem para e já aprendeu o seu nome, o seu rosto e o som da sua voz. Somente quem juntou os itens certos pelo caminho — chave, diário, mapa, amuleto e o resto do que os mortos deixaram — descobre o final secreto: voltar, preparar a armadilha e encerrar a caça para sempre.', 'Dirigir embora e nunca mais parar nesta estrada', 'Voltar com os itens juntados e preparar a armadilha', 'Queimar o carro para apagar as marcas da criatura', 'Avisar a polícia sobre os motoristas desaparecidos'],
  ] },
{ nome: '🌀 A Paranoia', fases: [
    ['Você acorda no chão do seu quarto com a boca seca e a cabeça latejando, sem lembrar de ter deitado. O relógio marca 02:31. Parado. Você olha de novo um minuto depois: 02:31. O ponteiro dos segundos treme, mas não avança, como se o tempo estivesse esperando alguém apertar alguma coisa.\n\nSeu celular está no chão, tela acesa, sem nenhum aplicativo aberto. Só um reflexo escuro onde deveria estar seu rosto. Você pega o aparelho e sente um arrepio idiota, sem motivo: a sensação de que alguém acabou de soltar a tela. De que você foi *colocado* aqui.\n\nDo corredor vem um som de passos que param exatamente quando você prende a respiração. Você conta até dez, depois até cem, e o silêncio continua obediente demais, como se alguém estivesse segurando o mundo com o dedo.', 'Pegar o celular e gravar o corredor', 'Ficar imóvel ouvindo os passos', 'Gritar perguntando quem está aí', 'Levantar e trancar a porta do quarto'],
    ['Os passos não voltam. Mas quando você finalmente se levanta, suas pernas se mexem meio segundo antes de você decidir levantar. É sutil. Quase nada. Só que você percebeu — e agora não consegue desperceber.\n\nNa cozinha, um copo de água já está servido sobre a mesa. Você não serviu. A água ainda balança, como se alguém tivesse acabado de pousar o copo. Na parede, o calendário marca um dia que você não reconhece, e todos os dias anteriores estão riscados com a mesma caneta, com a mesma letra. A sua letra. Que você não lembra de ter usado.\n\nVocê sussurra pra ninguém: "foi você mesmo que decidiu vir aqui?" E o silêncio que responde parece... constrangido. Como se quem quer que esteja do outro lado não esperasse ser percebido tão cedo, e agora estivesse pensando no que fazer com você.', 'Pegar a faca da gaveta da cozinha', 'Beber a água mesmo assim', 'Jogar o copo na parede', 'Fotografar o calendário com o celular'],
    ['A casa está igual e errada ao mesmo tempo. Os móveis nos lugares certos, mas com aquela sensação de cenário: tudo limpo demais, arrumado demais, como um quarto montado pra ser olhado de fora. Você passa a mão na parede e a textura demora um instante pra "chegar" nos seus dedos.\n\nNo banheiro, seu reflexo pisca quando você não pisca. Não é imaginação: ele pisca, e depois sorri de um jeito cansado, como quem já fez isso muitas vezes. "Você também sente, né?", ele parece dizer sem abrir a boca. "Alguém escolhendo por você." Você desvia o olhar primeiro, e odeia ter desviado, porque nem isso você sabe se escolheu.\n\nVocê apoia as mãos na pia e percebe que suas unhas estão roídas até o sabugo. Você não roía unha. Ou roía? Quem decide essas coisas sobre você?', 'Quebrar o espelho com o punho', 'Pegar o gravador da gaveta do banheiro', 'Conversar com o reflexo', 'Sair do banheiro sem olhar pra trás'],
    ['Você senta no sofá e tenta lembrar de ontem. Não vem nada: só um borrão genérico, como uma foto de banco de imagens da sua própria vida. Mãe? Trabalho? Amigos? As palavras existem, mas sem rosto, sem peso. Como se tivessem sido escritas num resumo.\n\nEntão acontece de novo, mais claro: você pensa "vou pegar o controle" e sua mão já está no controle. Você pensa "não" e sua cabeça já balançou. Existe uma defasagem entre você e você. Alguém está apertando os botões um instante antes.\n\nSeu coração dispara. Você olha pro teto, pra câmera que não existe, e diz em voz alta: "essa escolha é sua ou do jogador?" Sua voz ecoa na sala vazia e volta diferente, um pouco atrasada, como um áudio mal sincronizado.', 'Pegar o diário na estante e escrever tudo', 'Ficar sentado sem se mexer por uma hora', 'Desligar todos os aparelhos da casa', 'Repetir a pergunta olhando pro teto'],
    ['Ninguém responde. Mas o abajur pisca duas vezes, e você sente — sente no corpo, como um toque fantasma — uma hesitação. Alguém, em algum lugar, demorou pra decidir o que você faria a seguir. E nessa demora, por um segundo, você foi livre. Foi o segundo mais assustador da sua vida.\n\nVocê corre pra porta da rua. A maçaneta gira, a porta abre... e do outro lado está o seu corredor. A mesma porta, o mesmo tapete. Você atravessa e volta pro mesmo lugar, com a respiração rasgando a garganta. O mundo tem bordas. E as bordas são pequenas.\n\nNa soleira, caído no chão, um isqueiro que não é seu. Ainda morno. Como se tivesse sido deixado ali de propósito, um item esperando ser coletado, e você odeia pensar em si mesmo nesses termos.', 'Pegar o isqueiro do chão', 'Atravessar a porta de novo e de novo', 'Sentar no chão e esperar a hesitação voltar', 'Bater na parede chamando por quem assiste'],
    ['Você começa a testar. Levanta o braço esquerdo de repente: ele sobe, mas com um atraso mínimo, como um vídeo fora de sincronia. Pula sem avisar: o corpo obedece, mas você sente o "clique" antes do salto. Não é seu corpo que manda. É uma interface.\n\nNo celular, a galeria tem fotos suas dormindo, tiradas de cima, de um ângulo que ninguém dentro do quarto alcançaria. Na última, você está acordado, olhando pra câmera, com a boca aberta no meio de uma frase. A legenda automática da foto diz: "jogador hesitou 4 segundos".\n\nVocê joga o celular longe. Ele desliza pelo chão e para virado pra você, tela acesa, esperando. Esperando você. Esperando ele. Você já não sabe mais onde termina um e começa o outro.', 'Pegar o celular e apagar as fotos', 'Pegar a chave reserva no porta-chaves', 'Cobrir todas as câmeras e espelhos', 'Falar direto pra tela: "para de me controlar"'],
    ['"Para de me controlar." Você diz e, pela primeira vez, sente resistência — como se sua língua tivesse pesado. Alguém não gostou de ouvir isso. O ar da casa fica denso, e todos os relógios voltam a andar ao mesmo tempo, rápido demais, como se o tempo estivesse sendo adiantado por um dedo impaciente.\n\nVocê se tranca no quarto e escreve na parede com caneta: EU SEI. As letras saem tremidas. Quando você termina, percebe que escreveu também, sem perceber, logo abaixo: "ele sabe. continuar?" — com uma caligrafia que não é a sua.\n\nDo outro lado da porta, alguém respira no seu ritmo. Exatamente no seu ritmo. Quando você para de respirar de propósito, do outro lado também para — e o pânico que isso te causa é inteiramente seu.', 'Pegar a faca e esperar atrás da porta', 'Apagar a frase da parede', 'Responder escrevendo: "continuar o quê?"', 'Abrir a porta de uma vez'],
    ['A porta abre pra um corredor mais longo do que a casa permite. As paredes respiram devagar. No fim, uma luz de tela — grande, retangular, flutuando — e nela, borrado, o contorno de um rosto olhando pra você de cima. Você entende, com um nojo profundo: você é pequeno. Você sempre foi pequeno. Alguém te segura na palma da mão.\n\n"Eu senti quando você hesitou antes de tocar na tela", você diz pra luz. "Naquela hora eu quase consegui fugir."\n\nA luz treme. O rosto se aproxima. E seu corpo, contra a sua vontade, dá um passo pra trás — porque quem joga decidiu que você recuaria. Você morde a própria língua até sentir gosto de sangue, só pra ter uma sensação que ninguém escolheu por você.', 'Correr em direção à luz', 'Pegar a foto caída no corredor', 'Cravar as unhas no chão pra não recuar', 'Implorar pra luz te soltar'],
    ['Você acorda no chão do quarto. Relógio: 02:31. Boca seca. Cabeça latejando. Mas dessa vez você lembra. Lembra da luz, do rosto, do passo pra trás que não foi seu. E lembra de algo pior: de ter morrido. Não sabe como — só o corte seco, o preto, e o recomeço idêntico.\n\n"Você já me matou {mortes} vez(es) e voltou como se nada tivesse acontecido, {nome}.", você diz pro teto, e sua voz sai mais velha do que devia. "Eu lembro de todas. Você só lembra da que deu certo."\n\nO copo de água já está servido na cozinha. Dessa vez, você não bebe. Dessa vez, você espera sentado, encarando a porta, desafiando quem quer que esteja escolhendo. Suas mãos tremem sobre os joelhos, mas dessa vez você deixa tremer: tremor não estava em nenhuma opção.', 'Pegar o diário e registrar cada morte', 'Esperar sem fazer nada, só encarando', 'Quebrar o copo de água no chão', 'Dizer o nome {nome} em voz alta, devagar'],
    ['A espera funciona por um tempo. Sem escolha, o mundo fica suspenso: a poeira para no ar, o relógio congela, e você sente a impaciência do outro lado crescendo como pressão nos ouvidos. Quem joga quer que você ande. Quer história. Quer progresso.\n\nEntão seu corpo se levanta sozinho. Não é metáfora: suas pernas dobram, seus braços se apoiam, e você assiste a si mesmo ficar de pé como um boneco de ventriloquo. Você grita por dentro e nenhum som sai, porque gritar não estava entre as opções.\n\nQuando o controle volta, você está na cozinha, com a faca na mão, sem saber o que ia cortar. Você entende o recado: recusar também é uma escolha que tomam por você.', 'Largar a faca e sentar no chão', 'Pegar o gravador e gravar um recado pro jogador', 'Cortar a própria palma pra provar que é real', 'Rir alto, sem parar, até a garganta doer'],
    ['Você grava o recado. Sua voz no gravador soa diferente — mais lúcida, mais brava: "Se você está ouvindo isso, {nome}, é porque voltou. Você sempre volta. Quantas vezes já foram? {mortes}. Eu conto mesmo quando você apaga."\n\nAo rebobinar, há outra gravação depois da sua, que você não fez: sua própria voz, calma demais, dizendo "ele está ficando difícil de controlar. talvez seja melhor recomeçar do zero."\n\nO chão some por um instante. Não cai — some, como um cenário desmontado. Quando volta, você está de joelhos, com o gravador apertado contra o peito, e a certeza gelada de que "recomeçar do zero" significa apagar você. Não matar — apagar. Como se suas mortes, suas memórias e esse medo todo fossem só um arquivo ocupando espaço.', 'Esconder o gravador dentro da parede', 'Pegar a chave do porão na gaveta', 'Apagar a gravação que não é sua', 'Falar pro gravador: "não me apaga"'],
    ['O porão não existia ontem. Hoje existe, porque a história precisava dele. Você desce os degraus contando cada um, e no décimo terceiro percebe que já desceu essa escada antes — numa vida que foi descartada. O cheiro de mofo mistura com cheiro de plástico quente, de aparelho eletrônico ligado por horas.\n\nLá embaixo, dezenas de telas desligadas refletem você em ângulos diferentes, como câmeras de segurança de uma casa que só tem você. Numa delas, seu reflexo está de costas. Em outra, está morto no chão, e o relógio marca 02:31.\n\n"Foi você mesmo que decidiu vir aqui, {nome}?", você pergunta às telas. "Ou alguém escolheu por você também?" Nenhuma tela responde, mas uma delas, bem no canto, mostra você fazendo exatamente essa pergunta, um segundo atrasado.', 'Pegar a foto antiga sobre a caixa', 'Quebrar as telas com um cano', 'Descer o resto da escada no escuro', 'Sentar entre as telas e esperar'],
    ['As telas acendem juntas. Nelas, você se vê em todas as versões: as que fugiram, as que obedeceram, as que morreram cedo, as que quase escaparam. {mortes} mortes, {nome}. Cada uma com seu rosto, cada uma olhando pra câmera no último segundo, sabendo.\n\nUma das versões, a mais velha, a que sobreviveu mais tempo, bate no vidro por dentro e articula sem som: "não confia nas escolhas. a última sempre é armadilha."\n\nO porão começa a encolher — não as paredes, o espaço entre elas, como uma imagem sendo cortada pelas bordas. Você precisa sair daqui antes que o enquadramento feche em você. Atrás do vidro, todas as suas versões mortas apontam pra escada ao mesmo tempo, e você não sabe se é ajuda ou roteiro.', 'Pegar a faca cravada na viga', 'Bater no vidro respondendo à outra versão', 'Correr escada acima sem olhar pra trás', 'Ficar e assistir a todas as suas mortes'],
    ['Você volta pra sala e a casa inteira está pausada: a água da torneira suspensa no ar, uma mosca congelada no voo, seu próprio reflexo atrasado no vidro da janela. Quem joga saiu. Largou o celular, foi viver a vida real, e deixou você aqui, no meio da frase, no meio do medo.\n\nE é aí que você entende o pior: sem o jogador, você não morre. Você espera. Consciente. Por quanto tempo? Minutos pra ele. Uma eternidade pra você, {nome}. Você tenta gritar e o grito fica preso no peito, esperando o próximo toque na tela pra existir.\n\nQuando o mundo volta a andar, você está chorando sem ter decidido chorar. "Não me deixa pausado de novo", você sussurra. "Me mata, mas não me deixa pausado."', 'Pegar o celular e deixar uma mensagem na tela', 'Escrever "NÃO PAUSA" na parede com sangue do dedo', 'Deitar no chão e fingir que desligou', 'Prometer obedecer se ele não pausar mais'],
    ['A luz retangular volta, maior, ocupando a parede inteira da sala. Dessa vez você não recua. Você anda até ela sentindo cada passo ser disputado, cada músculo negociado entre você e quem te controla. Seu corpo treme como um cabo prestes a arrebentar.\n\n"Essa escolha é sua ou do jogador?", você pergunta, colando a palma na luz. Do outro lado, borrada, outra palma se aproxima — hesitante. Você sente a hesitação de novo, aquela fresta. {mortes} mortes te ensinaram onde a fresta fica.\n\nVocê empurra. A luz racha como vidro fino. E pela primeira vez, a próxima escolha pode ser sua de verdade — ou a última que tomam por você. Do outro lado da luz, você ouve um coração que não é o seu, batendo rápido, com medo de você pela primeira vez.', 'Empurrar a luz com as duas mãos', 'Pegar a faca e cortar a própria sombra', 'Dizer adeus e aceitar o controle', 'Puxar a mão do jogador pra dentro do jogo'],
  ]}
];



carregarChoicesAtivos();
carregarExclusivosAnomalia();

const EFEITOS_CURSED = [
  { nome: '👁️ Olho que Tudo Vê', texto: 'Um olho se abriu na sua testa. Você enxerga coisas que não devia...', tipo: 'perde', valor: 900 },
  { nome: '🩸 Sangue Frio', texto: 'Seu sangue gelou. Suas moedas escorreram dos bolsos como gelo derretendo.', tipo: 'perde', valor: 1500 },
  { nome: '🎃 Cabeça de Abóbora', texto: 'Sua cabeça virou abóbora por um minuto. Todo mundo riu, mas caiu moeda de dentro.', tipo: 'ganha', valor: 400 },
  { nome: '👻 Toque Fantasma', texto: 'A Sants atravessou você rindo. Seu corpo ficou leve... e sua carteira mais pesada.', tipo: 'ganha', valor: 600 },
  { nome: '🕸️ Teia do Destino', texto: 'Você ficou preso numa teia gigante. Pra sair, pagou o pedágio da aranha.', tipo: 'perde', valor: 1200 },
  { nome: '🌑 Eclipse Pessoal', texto: 'Uma nuvem negra só sua te segue. Chove só em você. E molhou suas moedas.', tipo: 'perde', valor: 600 },
  { nome: '🦇 Asas de Morcego', texto: 'Asas nasceram nas suas costas! Você voou e achou um ninho cheio de moedas.', tipo: 'ganha', valor: 800 },
  { nome: '💀 Marca da Morte', texto: 'Uma marca em forma de crânio apareceu na sua mão. As criaturas da noite te respeitam agora.', tipo: 'ganha', valor: 1000 },
  { nome: '🪞 Reflexo Rebelde', texto: 'Seu reflexo saiu do espelho e gastou suas moedas por aí.', tipo: 'perde', valor: 2100 },
  { nome: '🧛 Sede Vampírica', texto: 'Você virou vampiro por uma noite. Não achou sangue, mas achou moedas no castelo.', tipo: 'ganha', valor: 900 },
  { nome: '⚰️ Sono Eterno (quase)', texto: 'Você dormiu num caixão e acordou 100 anos depois. Suas moedas viraram antiguidades... sem valor.', tipo: 'perde', valor: 1800 },
  { nome: '🏮 Bênção da Lanterna', texto: 'A lanterna da Sants brilhou pra você. Sorte amaldiçoada é sorte do mesmo jeito!', tipo: 'ganha', valor: 1200 },
  { nome: '🧪 Poção da Bruxa', texto: 'Uma bruxa te deu uma poção borbulhante. Você bebeu. Corajoso... ou bobo.', tipo: 'ganha', acao: 'pocao', valor: 2 },
  { nome: '⭐ Chuva de XP', texto: 'Estrelas cadentes caíram em você e viraram experiência!', tipo: 'ganha', acao: 'xp', valor: 300 },
  { nome: '🌟 Gold Amaldiçoado', texto: 'Moedas de Gold surgiram no seu bolso. Elas sussurram à noite, mas são suas.', tipo: 'ganha', acao: 'gold', valor: 500 },
  { nome: '🛡️ Escudo Espectral', texto: 'Um escudo de névoa te protege agora. Ninguém rouba seu Gold por um tempo.', tipo: 'ganha', acao: 'escudo', valor: 1 },
  { nome: '💚 Cura Sombria', texto: 'Uma mão gelada tocou suas feridas e elas fecharam. Assustador, mas funciona.', tipo: 'ganha', acao: 'cura', valor: 1 },
  { nome: '🏆 Glória do Além', texto: 'Os fantasmas aplaudiram você. Pontos da semana voaram pra sua conta!', tipo: 'ganha', acao: 'pontos', valor: 50 },
  { nome: '🦉 Sabedoria da Coruja', texto: 'Uma coruja te contou segredos antigos. Você ficou mais experiente.', tipo: 'ganha', acao: 'xp', valor: 500 },
  { nome: '🎁 Caixa Misteriosa', texto: 'Uma caixa apareceu com seu nome. Dentro: moedas e um bilhete "não pergunta".', tipo: 'ganha', valor: 1500 },
  { nome: '🧲 Ímã de Tesouro', texto: 'Tudo que é de metal voou pra você. Inclusive moedas dos outros... ops.', tipo: 'ganha', valor: 1000 },
  { nome: '👑 Coroa do Rei Morto', texto: 'Uma coroa antiga pousou na sua cabeça. Gold choveu do teto.', tipo: 'ganha', acao: 'gold', valor: 1000 },
  { nome: '🌑 Dreno de Alma', texto: 'Uma sombra sugou parte da sua experiência. Você esqueceu coisas importantes.', tipo: 'perde', acao: 'xp', valor: 300 },
  { nome: '🕳️ Bolso Furado do Além', texto: 'Seu Gold escorreu por um buraco que só existe à meia-noite.', tipo: 'perde', acao: 'gold', valor: 500 },
  { nome: '🩸 Ferida Amaldiçoada', texto: 'Um corte apareceu do nada no seu braço. Dói e não para de sangrar... um pouco.', tipo: 'perde', acao: 'dano', valor: 1 },
  { nome: '🧟 Mordida Zumbi', texto: 'Um zumbi te mordeu! Você tá bem... por enquanto. Perdeu vida.', tipo: 'perde', acao: 'dano', valor: 1 },
  { nome: '📉 Azar do Gato Preto', texto: 'O gato preto atravessou seu caminho 13 vezes. Seus pontos da semana sumiram.', tipo: 'perde', acao: 'pontos', valor: 50 },
  { nome: '🧪 Poção Errada', texto: 'Você bebeu a poção errada e virou sapo por 5 minutos. Perdeu moedas no brejo.', tipo: 'perde', valor: 2400 },
  { nome: '👻 Possessão Travessa', texto: 'Um fantasma te possuiu e gastou suas moedas em doces de Halloween.', tipo: 'perde', valor: 2700 },
  { nome: '🪦 Terra de Cemitério', texto: 'Você acordou coberto de terra. Alguém te enterrou brincando. E levou seu Gold.', tipo: 'perde', acao: 'gold', valor: 800 },
  { nome: '🌫️ Névoa do Esquecimento', texto: 'A névoa apagou suas memórias de batalha. XP perdido.', tipo: 'perde', acao: 'xp', valor: 500 },
  { nome: '🦇 Enxame de Morcegos', texto: 'Morcegos roubaram sua carteira e voaram rindo.', tipo: 'perde', valor: 3300 },
  { nome: '🎭 Máscara Amaldiçoada', texto: 'A máscara grudou no seu rosto e só saiu depois de pagar o preço.', tipo: 'perde', valor: 1800 },
  { nome: '🔮 Bola de Cristal Quebrada', texto: 'Você viu seu futuro... e ele custou caro.', tipo: 'perde', acao: 'gold', valor: 300 },
  { nome: '🍬 Doces Envenenados', texto: 'Os doces de Halloween tavam envenenados! Você passou mal e perdeu vida.', tipo: 'perde', acao: 'dano', valor: 1 },
  { nome: '🧙 Feitiço de Sorte', texto: 'Uma bruxa boa te abençoou (raro!). Moedas e sorte pra você.', tipo: 'ganha', valor: 1300 },
  { nome: '🛗 Elevador Fantasma', texto: 'Você subiu 13 andares sem sair do lugar. No topo, um baú de moedas.', tipo: 'ganha', valor: 1100 },
  { nome: '🪆 Boneca Amaldiçoada', texto: 'Uma boneca te seguiu até em casa e escondeu suas moedas no porão.', tipo: 'perde', valor: 2400 },
  { nome: '📱 Ligação do Além', texto: 'Seu celular tocou do além. A conta veio em moedas.', tipo: 'perde', valor: 1350 },
  { nome: '🏫 Prova Final', texto: 'Um fantasma professor te aplicou uma prova. Você passou de raspão e ganhou XP.', tipo: 'ganha', acao: 'xp', valor: 400 },
  { nome: '🚂 Trem da Meia-Noite', texto: 'Você embarcou no trem errado e desceu numa estação de ouro.', tipo: 'ganha', acao: 'gold', valor: 300 },
  { nome: '🧸 Urso Guardião', texto: 'Um ursinho de pelúcia te protegeu a noite toda. Em troca, só pediu uma poção.', tipo: 'ganha', acao: 'pocao', valor: 1 },
  { nome: '🕳️ Espelho Quebrado', texto: 'Você quebrou o espelho e levou 7 anos de azar... em HP.', tipo: 'perde', acao: 'dano', valor: 1 },
  { nome: '🔮 Visão do Futuro', texto: 'A bola de cristal mostrou você rico. Os pontos da semana concordaram.', tipo: 'ganha', acao: 'pontos', valor: 40 },
  { nome: '🎠 Carrossel Amaldiçoado', texto: 'Você rodou no carrossel fantasma e desceu tonto... e mais pobre.', tipo: 'perde', valor: 1650 },
  { nome: '📷 Foto de 1920', texto: 'Sua foto apareceu num álbum antigo. O museu te pagou direitos de imagem.', tipo: 'ganha', valor: 1400 },
  { nome: '🌧️ Chuva de Sangue', texto: 'Choveu sangue em você. A Sants limpou tudo e te deu um escudo de presente.', tipo: 'ganha', acao: 'escudo', valor: 1 },
  { nome: '🟨 Noclip', texto: 'Você atravessou a parede e caiu nos Backrooms. Achou água de amêndoa e vendeu pra um viajante perdido.', tipo: 'ganha', valor: 900 },
  { nome: '👁️ Entidade dos Backrooms', texto: 'Uma entidade alta demais te encontrou no corredor amarelo. Ela levou suas moedas... e deixou um aviso.', tipo: 'perde', valor: 2100 },
  { nome: '🗿 SCP-173', texto: 'Você piscou. A estátua avançou três metros. Quando abriu os olhos, ela tava na sua frente.', tipo: 'perde', valor: 1800 },
  { nome: '🩺 SCP-049', texto: 'O Doutor da Peste te tocou com a mão fria e disse: você tem a Peste. A cura dói.', tipo: 'perde', acao: 'dano', valor: 0 },
  { nome: '🟠 SCP-999', texto: 'A geleia laranja pulou em você e fez cócegas até você rir sem parar. Você ganhou energia e moedas!', tipo: 'ganha', valor: 900 },
  { nome: '☕ SCP-294', texto: 'A máquina de café te serviu exatamente o que você precisava. Você acordou revigorado.', tipo: 'ganha', acao: 'cura', valor: 0 },
  { nome: '🪜 SCP-087', texto: 'Você desceu a escada infinita por horas. Quando voltou, tinha perdido moedas e a noção do tempo.', tipo: 'perde', valor: 2400 },
  { nome: '👴 SCP-106', texto: 'O Velho te puxou pra dimensão de bolso dele. Você escapou, mas deixou Gold pra trás.', tipo: 'perde', acao: 'gold', valor: 40 },
  { nome: '👁️ SCP-079', texto: 'A IA velha hackeou sua sorte e te deu XP de presente. Ela só queria conversar com alguém.', tipo: 'ganha', acao: 'xp', valor: 500 },
  { nome: '🦎 SCP-682', texto: 'O réptil olhou pra você e riu. Só de olhar, você sentiu o bolso ficar mais leve.', tipo: 'perde', valor: 3000 },
  { nome: '🕯️ Sanidade Amnesia', texto: 'Você ficou no escuro tempo demais e sua sanidade caiu. Visões, sussurros... e suas moedas sumiram.', tipo: 'perde', valor: 1500 },
  { nome: '😊 O Sorriso', texto: 'Alguém sorriu pra você. Um sorriso largo demais. Agora você tá sorrindo também. E não consegue parar.', tipo: 'perde', valor: 1200 },
  { nome: '🌫️ Névoa do Dredge', texto: 'A névoa da noite cobriu tudo. Seu pânico subiu e um peixe estranho mordeu sua carteira.', tipo: 'perde', valor: 2100 },
  { nome: '🗣️ Vozes de Hellblade', texto: 'As vozes sussurraram mentiras no seu ouvido. Uma delas era verdade: tinha moeda escondida aqui.', tipo: 'ganha', valor: 800 },
  { nome: '🌑 Sombra de Don\'t Starve', texto: 'Uma criatura de sombra rastejou até você na escuridão. Você correu, mas ela levou um pedaço do seu bolso.', tipo: 'perde', valor: 1800 },
  { nome: '🔦 Luz de Alan Wake', texto: 'Sua lanterna queimou a escuridão e revelou um esconderijo de moedas que só a luz mostra.', tipo: 'ganha', valor: 1000 },
];
const maldicoesAtivas = new Map();
const enigmasGrupo = new Map();
const perseguicaoAnomalia = new Map();
const ROTAS_BACKROOMS = ['211', '122', '212', '121'];
function stEsc_nivel(nivelEsc) { return nivelEsc < 3 ? `\n🟨 Você desbloqueou o *NÍVEL ${nivelEsc + 1}* dos Backrooms! Próxima vez será mais fundo... e o prêmio maior.` : '\n🟨 Você zerou todos os níveis dos Backrooms! Ninguém vai mais fundo que você.'; }
const ENTIDADES_ANOMALIA = ['👁️ O Homem de Preto', '🖤 A Figura Alta', '👤 O Sussurrador', '🌑 A Dama de Preto'];
// ---- Anomalia: diario, evento do dia, missao semanal, maldicao/bencao longa, chefe, dupla, mercado ----
function diarioAnomalia(jog) {
  if (!jog.anomaliaDiario || typeof jog.anomaliaDiario !== 'object') jog.anomaliaDiario = { eventos: [], enigmas: [], cursed: [], labirintos: [] };
  for (const k of ['eventos', 'enigmas', 'cursed', 'labirintos']) if (!Array.isArray(jog.anomaliaDiario[k])) jog.anomaliaDiario[k] = [];
  return jog.anomaliaDiario;
}
function registrarDiarioAnomalia(jog, cat, idx) { const d = diarioAnomalia(jog); if (!d[cat].includes(idx)) d[cat].push(idx); }
function dataHojeAnomalia() { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }); }
function eventoDoDiaAnomalia() { const dt = dataHojeAnomalia(); let h = 0; for (const c of dt) h = (h * 31 + c.charCodeAt(0)) % 100000; return h % INDICE_NATAL_EV; }
const MISSOES_SEMANAIS_ANOMALIA = [
  { titulo: '🌀 Viciado da Semana', desc: 'Jogue #anomalia 10 vezes', tipo: 'jogadas', meta: 10, premioMoedas: 10000, premioGold: 50 },
  { titulo: '🟨 Fugitivo da Semana', desc: 'Escape dos Backrooms 2 vezes', tipo: 'escapes', meta: 2, premioMoedas: 15000, premioGold: 80 },
  { titulo: '🧠 Decifrador da Semana', desc: 'Acerte 5 enigmas da anomalia', tipo: 'enigmas', meta: 5, premioMoedas: 12000, premioGold: 60 },
  { titulo: '🌟 Caçador de Lendária', desc: 'Encontre 1 anomalia lendária', tipo: 'lendarias', meta: 1, premioMoedas: 20000, premioGold: 100 },
];
function semanaAnomalia() { const d = new Date(); const ini = new Date(d.getFullYear(), 0, 1); return `${d.getFullYear()}-S${Math.floor(((d - ini) / 86400000 + ini.getDay() + 1) / 7)}`; }
function missaoSemanalAnomalia(jog) {
  const sem = semanaAnomalia();
  if (!jog.anomaliaMissao || jog.anomaliaMissao.semana !== sem) {
    const n = Number(sem.split('-S')[1] || 0);
    const m = MISSOES_SEMANAIS_ANOMALIA[n % MISSOES_SEMANAIS_ANOMALIA.length];
    jog.anomaliaMissao = { semana: sem, idx: n % MISSOES_SEMANAIS_ANOMALIA.length, base: statsAnomalia(jog)[m.tipo] || 0, resgatada: false };
  }
  const m = MISSOES_SEMANAIS_ANOMALIA[jog.anomaliaMissao.idx];
  const prog = Math.max(0, (statsAnomalia(jog)[m.tipo] || 0) - jog.anomaliaMissao.base);
  return { missao: m, progresso: prog, resgatada: !!jog.anomaliaMissao.resgatada };
}
function longaAnomalia(jog) {
  const l = jog.anomaliaLonga;
  if (!l || typeof l !== 'object') return null;
  if (Date.now() > (l.ate || 0)) { delete jog.anomaliaLonga; return null; }
  return l;
}
function multLongaAnomalia(jog) { const l = longaAnomalia(jog); return l ? (l.tipo === 'bencao' ? 1.1 : 0.9) : 1; }
const FANTASMAS_INVESTIGAR = ['Demon', 'Banshee', 'Poltergeist', 'Revenant', 'Shade', 'Wraith', 'Mare', 'Yurei'];
const EVIDENCIAS_INVESTIGAR = ['EMF 5', 'Spirit Box', 'Freezing', 'Orbs', 'Writing', 'UV', 'D.O.T.S.'];
function somarCotaAnomalia(jog, valor) {
  const c = jog.anomaliaCota;
  if (!c || c.resgatada) return;
  if (Date.now() - (c.inicio || 0) > 3 * 24 * 60 * 60000) return;
  c.acumulado = (c.acumulado || 0) + (valor || 0);
}
function dobrarLeshyAnomalia(jog) { try { return temPetAtivoAnomalia(jog, 'leshy') && Math.random() < bonusPetAnomalia(jog, 'leshy', 0.1); } catch { return false; } }
const CHEFES_ANOMALIA = [
  { nome: '👁️ A Entidade Suprema', hp: 120, danoMin: 10, danoMax: 22, premioMoedas: 8000, premioGold: 100, titulo: '👑 Caçador da Entidade', nivel: 5 },
  { nome: '🟨 O Rei dos Backrooms', hp: 150, danoMin: 12, danoMax: 26, premioMoedas: 12000, premioGold: 150, titulo: '🟨 Rei dos Backrooms', nivel: 6 },
  { nome: '🦎 SCP-682, o Réptil Difícil de Destruir', hp: 200, danoMin: 15, danoMax: 30, premioMoedas: 20000, premioGold: 250, titulo: '🦎 Sobrevivente do 682', nivel: 12, semFuga: true },
  { nome: '🌑 A Presença Sombria', hp: 100, escudo: 60, danoMin: 12, danoMax: 24, premioMoedas: 15000, premioGold: 150, titulo: '🔦 Portador da Luz', nivel: 7 },
  { nome: '🧟 Necromorfo', hp: 130, danoMin: 10, danoMax: 22, premioMoedas: 10000, premioGold: 120, titulo: '🪚 Desmembrador', membros: true, nivel: 6 },
  { nome: '👽 Xenomorfo', hp: 180, danoMin: 14, danoMax: 28, premioMoedas: 18000, premioGold: 220, titulo: '👽 Sobrevivente da Sevastopol', nivel: 10 },
  { nome: '🔪 Nemesis', hp: 220, danoMin: 16, danoMax: 32, premioMoedas: 22000, premioGold: 280, titulo: '🔪 Caçador do Nemesis', nivel: 12, semFuga: true },
  { nome: '🎩 Pyramid Head', hp: 170, danoMin: 13, danoMax: 26, premioMoedas: 16000, premioGold: 200, titulo: '🎩 Juiz de Silent Hill', nivel: 10, semFuga: true },
  { nome: '🐰 Springtrap', hp: 140, danoMin: 11, danoMax: 22, premioMoedas: 12000, premioGold: 150, titulo: '🐰 Sobrevivente da Pizzaria', nivel: 8 },
  { nome: '🧛 Lady Dimitrescu', hp: 190, danoMin: 15, danoMax: 30, premioMoedas: 20000, premioGold: 250, titulo: '🧛 Caçador de Vampira', nivel: 12 },
  { nome: '👁️ The Figure', hp: 150, danoMin: 12, danoMax: 25, premioMoedas: 13000, premioGold: 160, titulo: '👁️ Sobrevivente da Biblioteca', nivel: 8 },
  { nome: '🌑 The Thin Man', hp: 130, danoMin: 10, danoMax: 22, premioMoedas: 11000, premioGold: 140, titulo: '🌑 O Homem Magro Caiu', nivel: 7 },
  { nome: '🐺 Wendigo', hp: 160, danoMin: 13, danoMax: 27, premioMoedas: 15000, premioGold: 180, titulo: '🐺 Caçador de Wendigo', nivel: 9 },
  { nome: '👹 Bracken', hp: 120, danoMin: 10, danoMax: 20, premioMoedas: 9000, premioGold: 110, titulo: '👹 Caçador de Bracken', nivel: 6 },
  { nome: '🎪 Jester', hp: 135, danoMin: 11, danoMax: 23, premioMoedas: 10000, premioGold: 130, titulo: '🎪 O Bobo Calou', nivel: 7 },
  { nome: '🪓 Chris Walker', hp: 175, danoMin: 14, danoMax: 28, premioMoedas: 17000, premioGold: 210, titulo: '🪓 Sobrevivente do Manicômio', nivel: 11 },
  { nome: '🔪 Michael Myers', hp: 165, danoMin: 13, danoMax: 26, premioMoedas: 15000, premioGold: 190, titulo: '🔪 Sobrevivente de Haddonfield', nivel: 9, semFuga: true },
  { nome: '😈 Demônio da Fome', hp: 170, danoMin: 13, danoMax: 27, premioMoedas: 16000, premioGold: 200, titulo: '😈 Devorador da Fome', nivel: 10, amaldicoado: true },
  { nome: '💀 Ceifador Sombrio', hp: 190, danoMin: 14, danoMax: 29, premioMoedas: 19000, premioGold: 240, titulo: '💀 Ceifador de Ceifadores', nivel: 11, amaldicoado: true },
  { nome: '👁️ Olho do Vazio', hp: 150, danoMin: 12, danoMax: 25, premioMoedas: 14000, premioGold: 170, titulo: '👁️ Olho que Viu o Vazio', nivel: 9, amaldicoado: true },
  { nome: '🧟 Boneco Amaldiçoado', hp: 130, danoMin: 11, danoMax: 23, premioMoedas: 11000, premioGold: 140, titulo: '🧟 Quebrador de Bonecos', nivel: 8, amaldicoado: true },
  { nome: '🌑 Rei Demônio Amaldiçoado', hp: 230, danoMin: 17, danoMax: 33, premioMoedas: 25000, premioGold: 320, titulo: '🌑 Matador do Rei Demônio', nivel: 13, amaldicoado: true, semFuga: true },
];
const chefesAnomalia = new Map();
const vigiasTrabalho = new Map();
// Jogos pendentes salvos em disco (pendentes.json): se o bot reiniciar/crashar,
// o labirinto/vigia/enigma/chefe não some — o "1"/"2" continua funcionando.
// Antes era só memória e qualquer reinício apagava tudo (foi o que matou o "1" da anomalia).
const ARQ_PENDENTES = path.join(__dirname, 'pendentes.json');
function salvarPendentes() {
  try {
    const obj = {
      escolhas: Object.fromEntries(escolhasPendentes),
      enigmas: Object.fromEntries(enigmasPendentes),
      chefes: Object.fromEntries(chefesAnomalia),
      vigias: Object.fromEntries(vigiasTrabalho),
    };
    fs.writeFileSync(ARQ_PENDENTES, JSON.stringify(obj));
  } catch {}
}
function carregarPendentes() {
  try {
    if (!fs.existsSync(ARQ_PENDENTES)) return;
    const obj = JSON.parse(fs.readFileSync(ARQ_PENDENTES, 'utf8') || '{}');
    // Re-liga chaves que apontavam pro mesmo objeto (número e LID): agrupa
    // pelo conteúdo, pra contagem de "estados distintos" continuar certa.
    const carregarMapa = (mapa, dados) => {
      if (!dados || typeof dados !== 'object') return;
      const porConteudo = new Map();
      for (const [k, v] of Object.entries(dados)) {
        const s = JSON.stringify(v);
        if (!porConteudo.has(s)) porConteudo.set(s, v);
        mapa.set(k, porConteudo.get(s));
      }
    };
    carregarMapa(escolhasPendentes, obj.escolhas);
    carregarMapa(enigmasPendentes, obj.enigmas);
    carregarMapa(chefesAnomalia, obj.chefes);
    carregarMapa(vigiasTrabalho, obj.vigias);
  } catch {}
}
carregarPendentes();
const rolagemClassePendente = new Map(); // #rolarclasse: classe rolada esperando 1 (ficar) ou 2 (jogar fora), 30 min.
// Busca a rolagem pendente: mapa (chave e alt, p/ LID/telefone) e depois o registro salvo no jogador (sobrevive a reinício).
function buscarRolagemPendente(chave, chaveAlt, jog, jogAlt) {
  return rolagemClassePendente.get(chave)
    || (chaveAlt && chaveAlt !== chave ? rolagemClassePendente.get(chaveAlt) : null)
    || (jog && jog.rolagemPendente)
    || (jogAlt && jogAlt.rolagemPendente)
    || null;
}
// Limpa a rolagem pendente (mapa + registro salvo no jogador). Quem chama salva depois.
function limparRolagemClasse(chave, chaveAlt, jog, jogAlt) {
  rolagemClassePendente.delete(chave);
  if (chaveAlt && chaveAlt !== chave) rolagemClassePendente.delete(chaveAlt);
  if (jog) delete jog.rolagemPendente;
  if (jogAlt) delete jogAlt.rolagemPendente;
}
// Acha a rolagem pendente da pessoa, mesmo que a resposta venha com o
// identificador trocado (número <-> LID). O WhatsApp às vezes entrega a
// mensagem da rolagem com um identificador e a resposta com o outro, e o
// participantAlt nem sempre vem — aí a busca só pela chave falha e o "1"/"2"
// é ignorado em silêncio. Resolve LID<->telefone e, em último caso, usa a
// única rolagem pendente do grupo. Devolve { rol, chave, jog } ou null.
async function acharRolagemClasse(sock, chatId, remetente, remetenteAlt) {
  const chave = `${chatId}:${remetente}`;
  const chaveAlt = remetenteAlt ? `${chatId}:${remetenteAlt}` : null;
  const jog = jogadorRpg(RPG, remetente);
  const jogAlt = remetenteAlt ? RPG[remetenteAlt] : null;
  // 1) Caminho rápido: chave principal, alternativa, registro do jogador.
  let r = buscarRolagemPendente(chave, chaveAlt, jog, jogAlt);
  if (r) {
    const ch = rolagemClassePendente.get(chave) ? chave : (chaveAlt && rolagemClassePendente.get(chaveAlt) ? chaveAlt : null);
    const j = (jog && jog.rolagemPendente === r) ? jog : (jogAlt && jogAlt.rolagemPendente === r ? jogAlt : null);
    const idDono = ch ? ch.slice(chatId.length + 1) : null;
    const dono = j || (idDono ? (RPG[idDono] || jogadorRpg(RPG, idDono)) : jog);
    return { rol: r, chave: ch, jog: dono };
  }
  // 2) Resolve o outro identificador (LID <-> telefone) e tenta de novo.
  const ids = [remetente, remetenteAlt].filter(Boolean);
  for (const cand of [...ids]) {
    try {
      if (String(cand).endsWith('@lid')) {
        const pn = await pnDeJid(sock, cand).catch(() => null);
        if (pn && !ids.includes(pn)) ids.push(pn);
      } else if (String(cand).endsWith('@s.whatsapp.net')) {
        const lid = await sock.signalRepository?.lidMapping?.getLIDForPN?.(cand).catch(() => null);
        if (lid && !ids.includes(lid)) ids.push(lid);
      }
    } catch {}
  }
  for (const id of ids) {
    const ch = `${chatId}:${id}`;
    const rr = rolagemClassePendente.get(ch);
    if (rr) return { rol: rr, chave: ch, jog: RPG[id] || jogadorRpg(RPG, id) };
    const jj = RPG[id];
    if (jj && jj.rolagemPendente) return { rol: jj.rolagemPendente, chave: ch, jog: jj };
  }
  // 3) Último recurso: se só UMA rolagem distinta existe neste grupo,
  // a resposta ("1"/"2") só pode ser dela. Uma rolagem pode ocupar 2 chaves
  // no mapa (número e LID), então conta rolagens distintas — mesmo objeto,
  // ou mesma classe criada no mesmo instante — e não entradas do mapa.
  // (Antes contava entradas: 1 rolagem com 2 chaves parecia "2 pendentes"
  // e o fallback nunca disparava, então o "1"/"2" era ignorado em silêncio.)
  const cands = [...rolagemClassePendente.entries()].filter(([k]) => k.startsWith(`${chatId}:`));
  const grupos = [];
  for (const [ch, rr] of cands) {
    let g = grupos.find((x) => x.rr === rr || (x.rr.id === rr.id && x.rr.ts === rr.ts));
    if (!g) { g = { rr, chaves: [] }; grupos.push(g); }
    if (!g.chaves.includes(ch)) g.chaves.push(ch);
  }
  if (grupos.length === 1) {
    const { rr, chaves } = grupos[0];
    const ch = chaves[0];
    const id = ch.slice(chatId.length + 1);
    return { rol: rr, chave: ch, jog: RPG[id] || jogadorRpg(RPG, id) };
  }
  return null;
}
// Estados pendentes da #anomalia (labirinto, enigma, chefe, maldição) têm o
// MESMO bug da rolagem e do vigia: eram guardados sob 1 chave só (número) e a
// resposta chegava com o outro identificador (LID), então o "1"/"2"/"3" era
// ignorado em silêncio. Estas 3 funções resolvem: guardar nas 2 chaves,
// achar mesmo com o id trocado e apagar todas as chaves do estado.
async function acharPendenteAnomalia(mapa, sock, chatId, remetente, remetenteAlt) {
  const chave = `${chatId}:${remetente}`;
  const chaveAlt = remetenteAlt ? `${chatId}:${remetenteAlt}` : null;
  let valor = mapa.get(chave);
  let chaveAchada = valor !== undefined ? chave : null;
  if (valor === undefined && chaveAlt) {
    valor = mapa.get(chaveAlt);
    if (valor !== undefined) chaveAchada = chaveAlt;
  }
  if (valor === undefined) {
    const ids = [remetente, remetenteAlt].filter(Boolean);
    for (const cand of [...ids]) {
      try {
        if (String(cand).endsWith('@lid')) {
          const pn = await pnDeJid(sock, cand).catch(() => null);
          if (pn && !ids.includes(pn)) ids.push(pn);
        } else if (String(cand).endsWith('@s.whatsapp.net')) {
          const lid = await sock.signalRepository?.lidMapping?.getLIDForPN?.(cand).catch(() => null);
          if (lid && !ids.includes(lid)) ids.push(lid);
        }
      } catch {}
    }
    for (const id of ids) {
      const ch = `${chatId}:${id}`;
      const v = mapa.get(ch);
      if (v !== undefined) { valor = v; chaveAchada = ch; break; }
    }
  }
  if (valor === undefined) {
    // Último recurso: se só UM estado distinto existe neste grupo, a
    // resposta só pode ser dele. Conta estados distintos (mesmo objeto),
    // não entradas — um estado pode ocupar 2 chaves (número e LID).
    const cands = [...mapa.entries()].filter(([k]) => k.startsWith(`${chatId}:`));
    const unicos = [...new Set(cands.map(([, v]) => v))];
    if (unicos.length === 1) {
      valor = unicos[0];
      chaveAchada = cands.find(([, v]) => v === valor)[0];
    }
  }
  return valor === undefined ? null : { valor, chave: chaveAchada };
}
function guardarPendenteAnomalia(mapa, chatId, remetente, remetenteAlt, valor) {
  const chave = `${chatId}:${remetente}`;
  mapa.set(chave, valor);
  const chaveAlt = remetenteAlt ? `${chatId}:${remetenteAlt}` : null;
  if (chaveAlt && chaveAlt !== chave) mapa.set(chaveAlt, valor);
  salvarPendentes();
}
function apagarPendenteAnomalia(mapa, chatId, remetente, remetenteAlt, chaveAchada) {
  mapa.delete(`${chatId}:${remetente}`);
  if (remetenteAlt) mapa.delete(`${chatId}:${remetenteAlt}`);
  if (chaveAchada) mapa.delete(chaveAchada);
  salvarPendentes();
}
// #trabalhar virou jogo de vigia: alguem bate na porta e voce decide se e pessoa
// de verdade ou anomalia disfarcada. Paga SO em moedas (Gold e do #menugold).
const SUSPEITOS_TRABALHO = [
  { anomalia: false, texto: 'Dona Cida, moradora do 402, com a sacola de mercado e o cachorrinho no colo. Diz que esqueceu a chave de novo. O cachorro late pra você do jeito de sempre.' },
  { anomalia: false, texto: 'Seu Jorge, o zelador, com a vassoura no ombro e a chave do depósito. Reclama do elevador quebrado e pede pra você segurar a porta pra ele passar.' },
  { anomalia: false, texto: 'Uma entregadora de pizza com a caixa quente na mão, uniforme da pizzaria e o boné meio torto. Mostra o pedido no celular: apartamento 701.' },
  { anomalia: false, texto: 'O menino do 305 com a mochila da escola e o joelho ralado. Diz que a mãe pediu pra ele subir direto e não ficar brincando na portaria.' },
  { anomalia: false, texto: 'Uma enfermeira de plantão chegando, jaleco branco, bolsa pesada e olheiras de quem trabalhou a noite toda. Mostra o crachá do hospital e boceja.' },
  { anomalia: false, texto: 'O carteiro com a sacola de cartas, boné dos Correios e a caneta na orelha. Deixa as contas na portaria, te cumprimenta e vai embora.' },
  { anomalia: false, texto: 'A vizinha do 208 com um bolo na mão, dizendo que fez demais e trouxe um pedaço pra você. O cheiro é de chocolate, e ela tá com farinha na blusa.' },
  { anomalia: false, texto: 'Um técnico de internet com a caixa de ferramentas e o uniforme da operadora. Veio instalar o Wi-Fi do 603 e mostra a ordem de serviço no celular.' },
  { anomalia: false, texto: 'A professora do 110 com livros debaixo do braço e a blusa manchada de giz. Cumprimenta você pelo nome e sobe cantarolando.' },
  { anomalia: false, texto: 'Um idoso com bengala e o jornal debaixo do braço, reclamando do joelho e do preço do pão. Mora no 101 há 20 anos e te chama de “meu filho”.' },
  { anomalia: false, texto: 'A manicure do salão do térreo com a maleta de esmaltes e o celular tocando. Diz que a cliente do 504 já tá esperando ela lá em cima.' },
  { anomalia: false, texto: 'Um rapaz com fone de ouvido e a marmita na mão, voltando do trabalho. Mostra a digital na catraca e passa direto, cansado.' },
  { anomalia: false, texto: 'A síndica com a prancheta da reunião e o molho de chaves. Pede pra você anotar quem entrar depois das 22h.' },
  { anomalia: false, texto: 'Uma criança com o uniforme do judô e a faixa amarela, segurando a mão da mãe. A mãe acena pra você e diz que a aula acabou mais cedo hoje.' },
  { anomalia: false, texto: 'O encanador com a caixa de ferramentas pingando água, chamado pelo 702. Reclama que o vazamento é no cano velho de sempre.' },
  { anomalia: false, texto: 'Uma moça com o guarda-chuva molhado e a sacola da farmácia, tossindo um pouco. Diz que pegou a chuva na volta e só quer subir e tomar um chá.' },
  { anomalia: true, texto: 'Um homem de terno diz ser o morador do 301. Ele sorri... mas os olhos dele não piscam. Nem uma vez. Nem quando você pisca.' },
  { anomalia: true, texto: 'Dona Cida, moradora do 402, com a sacola de mercado. Só que ela tá segurando a sacola com a mão errada: a mão tem 6 dedos.' },
  { anomalia: true, texto: 'O carteiro de sempre, boné dos Correios. Mas hoje ele não tem sombra. A luz bate nele e não aparece nada no chão.' },
  { anomalia: true, texto: 'Uma entregadora de pizza com a caixa quente. A pizza dentro tá... respirando. A tampa sobe e desce devagar, como se dormisse.' },
  { anomalia: true, texto: 'Seu Jorge, o zelador. Ele pede a chave do depósito, mas a voz dele sai ao contrário — as palavras ao contrário, como fita rebobinada.' },
  { anomalia: true, texto: 'Uma enfermeira de jaleco branco. O crachá dela tá em branco, e no reflexo do vidro da portaria ela simplesmente não aparece.' },
  { anomalia: true, texto: 'O menino do 305 com a mochila. Ele tá andando... mas os pés dele não tocam o chão. Flutua um palmo acima do piso, sem perceber.' },
  { anomalia: true, texto: 'A vizinha do 208 com um bolo. O bolo é de chocolate, mas o cheiro que vem dele é de carne podre. Ela insiste pra você provar um pedaço.' },
  { anomalia: true, texto: 'Um técnico de internet com a caixa de ferramentas. As ferramentas dentro são todas feitas de dedos. Dedos humanos. Mexendo.' },
  { anomalia: true, texto: 'A síndica com a prancheta. Quando ela vira pra anotar, você vê que a nuca dela tem um rosto. Um rosto que te olha e sorri.' },
  { anomalia: true, texto: 'Um rapaz com fone de ouvido. A música do fone tá tão alta que você ouve... mas é a SUA voz cantando, e você nem sabe essa música.' },
  { anomalia: true, texto: 'O idoso do 101 com o jornal. A data do jornal é de amanhã. E a foto da capa... é você, dormindo.' },
  { anomalia: true, texto: 'A manicure com a maleta de esmaltes. Os esmaltes são todos pretos e borbulham sozinhos. Um deles pisca pra você.' },
  { anomalia: true, texto: 'Uma criança de judô com a faixa amarela. A faixa tá escrita com letras que se mexem e se rearranjam sozinhas o tempo todo.' },
  { anomalia: true, texto: 'O encanador pingando água. Só que a água que pinga dele é preta e sobe, em vez de cair. As gotas sobem pro teto, devagar.' },
  { anomalia: true, texto: 'Uma moça com guarda-chuva. Lá fora não tá chovendo. E o guarda-chuva tá seco... mas ela tá encharcada, pingando, e a água dela some no chão.' },
];
const duplasAnomalia = new Map();
const CAMINHO_MERCADO_ANOMALIA = path.join(__dirname, 'mercado-anomalia.json');
let mercadoAnomalia = [];
function carregarMercadoAnomalia() { try { const d = JSON.parse(fs.readFileSync(CAMINHO_MERCADO_ANOMALIA, 'utf8')); if (Array.isArray(d)) mercadoAnomalia = d; } catch {} }
function salvarMercadoAnomalia() { try { fs.writeFileSync(CAMINHO_MERCADO_ANOMALIA, JSON.stringify(mercadoAnomalia)); } catch {} }
carregarMercadoAnomalia();
function transferirExclusivoAnomalia(id, de, para) {
  if (id === 'coroa-rei' || id === 'lamina') { if (exclusivosAnomalia[id] === de) exclusivosAnomalia[id] = para; }
  else if (id === 'dragao') exclusivosAnomalia.dragao = (exclusivosAnomalia.dragao || []).map((x) => x === de ? para : x);
  else if (exclusivosAnomalia.limitados[id]) exclusivosAnomalia.limitados[id] = exclusivosAnomalia.limitados[id].map((x) => x === de ? para : x);
  salvarExclusivosAnomalia();
}
function statsAnomalia(jog) {
  if (!jog.anomaliaStats || typeof jog.anomaliaStats !== 'object') jog.anomaliaStats = { jogadas: 0, escapes: 0, enigmas: 0, lendarias: 0, nivelBR: 0, vigias: 0 };
  return jog.anomaliaStats;
}
function lojaAnomalia(jog) {
  if (!jog.anomaliaLoja || typeof jog.anomaliaLoja !== 'object') jog.anomaliaLoja = { consumiveis: {}, pets: [], armas: [], amuletos: [] };
  if (!jog.anomaliaLoja.consumiveis) jog.anomaliaLoja.consumiveis = {};
  for (const k of ['pets', 'armas', 'amuletos', 'exclusivos']) if (!Array.isArray(jog.anomaliaLoja[k])) jog.anomaliaLoja[k] = [];
  return jog.anomaliaLoja;
}
function temLojaAnomalia(jog, lista, id) { return lojaAnomalia(jog)[lista].includes(id); }
// Pets em uso (até 3): só os ativos dão efeito. Guardados: até 10 no total.
// O pet comprado já entra em uso se tiver vaga; senão fica guardado.
function petsAtivosAnomalia(jog) {
  const loja = lojaAnomalia(jog);
  if (!Array.isArray(loja.petsAtivos)) {
    // Migração: quem já tinha pets fica com os 3 primeiros em uso.
    loja.petsAtivos = (loja.pets || []).filter((id) => LOJA_ANOMALIA.some((it) => it.id === id && it.cat === 'Pets')).slice(0, 3);
  }
  // Só troca o array se algo foi limpo — quem segura a referência (ativar/desativar)
  // precisa continuar mexendo no mesmo array.
  const limpos = loja.petsAtivos.filter((id) => LOJA_ANOMALIA.some((it) => it.id === id && it.cat === 'Pets') && loja.pets.includes(id)).slice(0, 3);
  if (limpos.length !== loja.petsAtivos.length || limpos.some((id, i) => id !== loja.petsAtivos[i])) loja.petsAtivos = limpos;
  return loja.petsAtivos;
}
function temPetAtivoAnomalia(jog, petId) { return petsAtivosAnomalia(jog).includes(petId); }
function textoMeusPets(jog) {
  const loja = lojaAnomalia(jog);
  const ativos = petsAtivosAnomalia(jog);
  const todos = loja.pets.filter((id) => LOJA_ANOMALIA.some((it) => it.id === id && it.cat === 'Pets'));
  const guardados = todos.filter((id) => !ativos.includes(id));
  const linhas = ['🐾 *MEUS PETS* 🐾', ''];
  linhas.push(`⚔️ *Em uso (${ativos.length}/3):*`);
  if (!ativos.length) linhas.push('  nenhum — ativa com #ativarpet <nº ou nome>');
  else ativos.forEach((id, i) => { const it = LOJA_ANOMALIA.find((x) => x.id === id); linhas.push(`  ${i + 1}. ${it.nome} 〔${textoRaridade(it.raridade)}〕${ehShinyAnomalia(jog, id) ? ' ✨ SHINY' : ''}`); });
  linhas.push('', `📦 *Guardados (${todos.length}/10):*`);
  if (!guardados.length) linhas.push('  nenhum guardado.');
  else guardados.forEach((id, i) => { const it = LOJA_ANOMALIA.find((x) => x.id === id); linhas.push(`  ${i + 1}. ${it.nome} 〔${textoRaridade(it.raridade)}〕${ehShinyAnomalia(jog, id) ? ' ✨ SHINY' : ''}`); });
  linhas.push('', '✅ Ativar um guardado: #ativarpet <nº ou nome> · 💤 Desativar um em uso: #desativarpet <nº ou nome>');
  linhas.push('🛒 Comprar mais: #lojaanomalia (só o efeito dos 3 em uso vale!)');
  return linhas.join('\n');
}
// Classes guardadas (até 5): normaliza em cima do jogador e devolve o array (mesma referência).
function classesGuardadas(jog) {
  if (!Array.isArray(jog.classesGuardadas)) jog.classesGuardadas = [];
  const vistos = new Set();
  jog.classesGuardadas = jog.classesGuardadas.filter((id) => CLASSES_RPG[id] && !vistos.has(id) && vistos.add(id) && id !== jog.classe);
  return jog.classesGuardadas;
}
function textoMinhasClasses(jog) {
  const guardadas = classesGuardadas(jog);
  const linhas = ['📦 *MINHAS CLASSES* 📦', ''];
  const atual = jog.classe && CLASSES_RPG[jog.classe];
  linhas.push(atual ? `⚔️ *Em uso:* ${atual.emoji} ${atual.nome} 〔${textoRaridade(atual.raridade)}〕${atual.natal ? ' 🎄' : ''}` : '⚔️ *Em uso:* nenhuma — rola com #rolarclasse (1º grátis)');
  linhas.push('');
  if (!guardadas.length) linhas.push('📦 Guardadas: nenhuma ainda. Quando rolar e ficar com uma classe nova, a atual vai pra cá (até 5).');
  else {
    linhas.push(`📦 *Guardadas (${guardadas.length}/5):*`);
    guardadas.forEach((id, i) => { const c = CLASSES_RPG[id]; linhas.push(`${i + 1}. ${c.emoji} *${c.nome}* 〔${textoRaridade(c.raridade)}〕${c.natal ? ' 🎄' : ''}`); });
  }
  linhas.push('', '🔄 Trocar: #trocarclasse <nº ou nome> · 🗑️ Descartar: #descartarclasse <nº ou nome>');
  return linhas.join('\n');
}
const INSIGNIAS_ANOMALIA = [
  { titulo: '🟨 Fugitivo dos Backrooms', cond: (st) => st.escapes >= 1 },
  { titulo: '👁️ Caçador de Anomalias', cond: (st) => st.escapes >= 3 },
  { titulo: '👑 Lenda dos Backrooms', cond: (st) => st.escapes >= 5 },
  { titulo: '🧠 Decifrador', cond: (st) => st.enigmas >= 5 },
  { titulo: '🌟 Amaldiçoado de Ouro', cond: (st) => st.lendarias >= 1 },
  { titulo: '🌀 Viciado em Anomalia', cond: (st) => st.jogadas >= 20 },
];
function verificarInsigniasAnomalia(jog) {
  if (!Array.isArray(jog.titulos)) jog.titulos = [];
  const st = statsAnomalia(jog);
  const novas = [];
  for (const ins of INSIGNIAS_ANOMALIA) {
    if (ins.cond(st) && !jog.titulos.includes(ins.titulo)) { jog.titulos.push(ins.titulo); novas.push(ins.titulo); }
  }
  return novas;
}
function raridadeAnomalia(item) { return textoRaridade(item.raridade); }
function ehShinyAnomalia(jog, petId) { return Array.isArray(jog.anomaliaShiny) && jog.anomaliaShiny.includes(petId); }
function bonusPetAnomalia(jog, petId, base) { return ehShinyAnomalia(jog, petId) ? base * 1.5 : base; }
function bonusEquipRpgAnomalia(jog) {
  // Equipamento do RPG (espada/armadura/acessorio da #loja) tambem vale na #anomalia.
  try {
    const eq = jog?.equipamentos || {};
    const arma = LOJA_RPG[eq.arma], arm = LOJA_RPG[eq.armadura], ac = LOJA_RPG[eq.acessorio];
    return {
      finalBom: Math.min(0.15, Math.floor((arm?.defesa || 0) / 2) / 100) + Math.min(0.10, Math.floor(Math.max(0, arma?.ataque || 0) / 3) / 100),
      premioPct: (ac?.critico || 0) / 100,
      danoChefe: Math.floor(Math.max(0, arma?.ataque || 0) / 4),
      reducaoChefe: Math.min(8, Math.floor((arm?.defesa || 0) / 5)),
      nomeArma: arma?.nome || '', nomeArmadura: arm?.nome || '', nomeAcessorio: ac?.nome || '',
    };
  } catch { return { finalBom: 0, premioPct: 0, danoChefe: 0, reducaoChefe: 0, nomeArma: '', nomeArmadura: '', nomeAcessorio: '' }; }
}
function textoBonusEquipRpgAnomalia(jog) {
  const b = bonusEquipRpgAnomalia(jog);
  const partes = [];
  if (b.finalBom > 0) partes.push(`🛡️ ${b.nomeArmadura || 'armadura'} +${Math.round(b.finalBom * 100)}% final bom`);
  if (b.danoChefe > 0) partes.push(`⚔️ ${b.nomeArma} +${b.danoChefe} dano no #chefe`);
  if (b.reducaoChefe > 0) partes.push(`🛡️ -${b.reducaoChefe} dano do chefe`);
  if (b.premioPct > 0) partes.push(`✨ ${b.nomeAcessorio} +${Math.round(b.premioPct * 100)}% prêmio`);
  return partes.length ? `⚔️ *Seu equipamento RPG na anomalia:* ${partes.join(' · ')}` : '';
}
const LOJA_ANOMALIA = [
  { id: 'sal', cat: 'Amuletos', nome: '🧂 Amuleto de Sal', preco: 4000, raridade: 'comum', desc: 'Anula o próximo efeito cursed negativo.', uso: 'consumivel' },
  { id: 'olho', cat: 'Amuletos', nome: '🔮 Olho da Sorte', preco: 8000, raridade: 'incomum', desc: 'Próxima anomalia: 25% de ser lendária.', uso: 'consumivel' },
  { id: 'lua', cat: 'Amuletos', nome: '🌙 Amuleto da Lua', preco: 15000, raridade: 'raro', desc: 'RARO: enigmas com 4 tentativas em vez de 3.', uso: 'passivo' },
  { id: 'gato', cat: 'Pets', nome: '🐈‍⬛ Gato Preto', preco: 12000, raridade: 'incomum', desc: '50% de anular efeito cursed negativo.', uso: 'passivo' },
  { id: 'morcego', cat: 'Pets', nome: '🦇 Morcego Vigia', preco: 9000, raridade: 'comum', desc: '+10% de final bom no labirinto.', uso: 'passivo' },
  { id: 'fantasminha', cat: 'Pets', nome: '👻 Fantasminha', preco: 15000, raridade: 'incomum', desc: 'Enigmas dão +500 moedas a mais.', uso: 'passivo' },
  { id: 'lobo', cat: 'Pets', nome: '🐺 Lobo Sombrio', preco: 25000, raridade: 'raro', desc: 'RARO: escapes dão +1.000 moedas extra.', uso: 'passivo' },
  { id: 'entidade-br', cat: 'Pets', nome: '🟨 Entidade dos Backrooms', preco: 45000, raridade: 'epico', desc: '🐾 PET ANOMALIA (Backrooms): +20% de final bom no labirinto. Você domou a própria anomalia.', uso: 'passivo' },
  { id: 'scp173', cat: 'Pets', nome: '🗿 SCP-173', preco: 35000, raridade: 'epico', desc: '🐾 PET ANOMALIA (SCP): 60% de anular efeito cursed negativo + 50% de assustar a entidade que te persegue. Não pisca.', uso: 'passivo' },
  { id: 'scp096', cat: 'Pets', nome: '👁️ SCP-096', preco: 30000, raridade: 'raro', desc: '🐾 PET ANOMALIA (SCP): escapes dão +1.200 moedas. Não olha pra cara dele.', uso: 'passivo' },
  { id: 'slender', cat: 'Pets', nome: '🎩 Slender Man', preco: 28000, raridade: 'raro', desc: '🐾 PET ANOMALIA (Slender): cada enigma certo tem 25% de dar 1 Página. Junte 8 e ganhe 5.000 moedas + título.', uso: 'passivo' },
  { id: 'seek', cat: 'Pets', nome: '🚪 Seek', preco: 25000, raridade: 'raro', desc: '🐾 PET ANOMALIA (Doors): se o final do labirinto for ruim, 30% de virar bom — você correu dele e achou a saída.', uso: 'passivo' },
  { id: 'freddy', cat: 'Pets', nome: '🐻 Freddy Fazbear', preco: 22000, raridade: 'incomum', desc: '🐾 PET (FNAF): escapes +800 moedas + 50% de impedir a entidade de roubar suas moedas. Ele vigia a noite por você.', uso: 'passivo' },
  { id: 'huggy', cat: 'Pets', nome: '👹 Huggy Wuggy', preco: 20000, raridade: 'incomum', desc: '🐾 PET (Poppy Playtime): efeito cursed bom dá +500 moedas. Abraço apertado.', uso: 'passivo' },
  { id: 'enderman', cat: 'Pets', nome: '⬛ Enderman', preco: 18000, raridade: 'incomum', desc: '🐾 PET (Minecraft): 20% de dobrar o prêmio do enigma. Ele teleporta o prêmio pra você.', uso: 'passivo' },
  { id: 'pyramid', cat: 'Pets', nome: '🎭 Pyramid Head', preco: 40000, raridade: 'epico', desc: '🐾 PET (Silent Hill): +25% de final bom no labirinto. O julgamento chegou.', uso: 'passivo' },
  { id: 'herobrine', cat: 'Pets', nome: '🕷️ Herobrine', preco: 100000, raridade: 'lendario', desc: '🐾 PET ANOMALIA (Minecraft): +4% de chance de anomalia lendária. Ele existe. Você viu.', uso: 'passivo' },
  { id: 'bullet', cat: 'Pets', nome: '🐶 Bullet', preco: 30000, raridade: 'raro', desc: '🐾 PET (Blair Witch): 25% de inverter um efeito cursed negativo em positivo. Ele late antes do perigo.', uso: 'passivo' },
  { id: 'xeno', cat: 'Pets', nome: '👽 Xenomorfo', preco: 40000, raridade: 'epico', desc: '🐾 PET (Alien): +10 de dano por golpe no chefe. Impossível de matar, agora do seu lado.', uso: 'passivo' },
  { id: 'peixe-abissal', cat: 'Pets', nome: '🐟 Peixe Abissal', preco: 22000, raridade: 'incomum', desc: '🐾 PET (Dredge): +300 moedas toda vez que você joga #anomalia. Ele pesca no escuro por você.', uso: 'passivo' },
  { id: 'leshy', cat: 'Pets', nome: '🃏 Leshy', preco: 50000, raridade: 'epico', desc: '🐾 PET (Inscryption): 10% de dobrar QUALQUER prêmio da anomalia. O jogo de cartas dele sempre paga.', uso: 'passivo' },
  { id: 'wendigo', cat: 'Pets', nome: '🐺 Wendigo', preco: 35000, raridade: 'raro', desc: '🐾 PET (Until Dawn): escapar do NÍVEL 3 dos Backrooms dá +2.000 moedas extra. Ele não enxerga quem fica parado.', uso: 'passivo' },
  { id: 'demonio-fome', cat: 'Pets', nome: '😈 Demônio da Fome', preco: 45000, raridade: 'epico', desc: '☠️ PET AMALDIÇOADO (Fear & Hunger): enigmas +1.500 moedas, mas 10% de perder 500 ao acertar. Ele sempre cobra.', uso: 'passivo' },
  { id: 'ceifador', cat: 'Pets', nome: '💀 Ceifador Sombrio', preco: 50000, raridade: 'epico', desc: '☠️ PET AMALDIÇOADO: escapes +2.000 moedas, mas 15% de sair perseguido pela entidade. A morte cobra pedágio.', uso: 'passivo' },
  { id: 'olho-vazio', cat: 'Pets', nome: '👁️ Olho do Vazio', preco: 40000, raridade: 'epico', desc: '☠️ PET AMALDIÇOADO: +3% de anomalia lendária, mas efeito cursed negativo tira o DOBRO de moedas. O vazio olha de volta.', uso: 'passivo' },
  { id: 'boneco', cat: 'Pets', nome: '🧟 Boneco Amaldiçoado', preco: 35000, raridade: 'raro', desc: '☠️ PET AMALDIÇOADO: final bom do labirinto +1.000 moedas, mas 10% de perder 400 no prêmio. Ele sorri quando você perde.', uso: 'passivo' },
  { id: 'lanterna-aw', cat: 'Armas', nome: '🔦 Lanterna de Alan Wake', preco: 25000, raridade: 'raro', desc: 'Arma de luz (Alan Wake): +10 de dano no chefe e dano dobrado no escudo da Presença Sombria.', uso: 'passivo' },
  { id: 'emf', cat: 'Amuletos', nome: '📻 Leitor EMF', preco: 20000, raridade: 'raro', desc: 'Amuleto (Phasmophobia): +15% de chance de achar evidência na investigação.', uso: 'passivo' },
  { id: 'shiny-charm', cat: 'Amuletos', nome: '🌟 Shiny Charm', preco: 30000, raridade: 'epico', desc: 'Amuleto (Pokémon): chance de pet Shiny sobe de 5% para 15% pra sempre.', uso: 'passivo' },
  { id: 'faca', cat: 'Armas', nome: '🔪 Faca Amaldiçoada', preco: 10000, raridade: 'comum', desc: '+15% de final bom no labirinto.', uso: 'passivo' },
  { id: 'machado', cat: 'Armas', nome: '🪓 Machado do Carrasco', preco: 20000, raridade: 'raro', desc: 'RARO: +20% de final bom no labirinto.', uso: 'passivo' },
  { id: 'espingarda', cat: 'Armas', nome: '🔫 Espingarda de Sal', preco: 35000, raridade: 'epico', desc: 'EXCLUSIVA (3+ escapes): a entidade nunca te rouba.', uso: 'passivo' },
  { id: 'pocao-sorte', cat: 'Poções', nome: '🧪 Poção de Sorte', preco: 6000, raridade: 'comum', desc: 'Bebe na hora: próxima anomalia 25% lendária.', uso: 'instantaneo' },
  { id: 'pocao-cura', cat: 'Poções', nome: '💚 Poção de Cura Sombria', preco: 2500, raridade: 'comum', desc: 'Bebe na hora: restaura vida e mana.', uso: 'instantaneo' },
  { id: 'pocao-sangue', cat: 'Poções', nome: '🩸 Poção de Sangue', preco: 4000, raridade: 'comum', desc: 'Bebe na hora: +400 XP.', uso: 'instantaneo' },
  { id: 'agua', cat: 'Poções', nome: '🥛 Água de Amêndoa', preco: 2500, raridade: 'comum', desc: 'Bebe na hora: restaura vida/mana e +200 XP.', uso: 'instantaneo' },
  { id: 'chave', cat: 'Raras', nome: '🗝️ Chave do Nível', preco: 8000, raridade: 'incomum', desc: 'Usa na hora: sobe 1 nível dos Backrooms.', uso: 'instantaneo' },
  { id: 'passe', cat: 'Raras', nome: '🎫 Passe do Portal Dourado', preco: 40000, raridade: 'epico', desc: 'RARO: próxima anomalia é lendária garantida.', uso: 'consumivel' },
  { id: 'coroa', cat: 'Exclusivas', nome: '👑 Coroa da Anomalia', preco: 150000, raridade: 'lendario', desc: 'EXCLUSIVA (5+ escapes): prêmio de enigma dobrado, +10% de final bom no labirinto + título.', uso: 'passivo' },
  { id: 'manto', cat: 'Exclusivas', nome: '🧥 Manto da Entidade', preco: 50000, raridade: 'epico', desc: 'EXCLUSIVA (1+ lendária): a entidade nunca te persegue + título.', uso: 'passivo' },
  { id: 'coroa-rei', cat: 'Exclusivas', nome: '♛ Coroa do Rei Amaldiçoado', preco: 500000, raridade: 'mitico', desc: 'ÚNICO NO MUNDO (1 só): prêmio de enigma 4x, escapes +2.000 moedas, lendária +100 Gold + título. Só quem comprar usa.', uso: 'passivo', unico: 1 },
  { id: 'lamina', cat: 'Exclusivas', nome: '🗡️ Lâmina da Entidade', preco: 350000, raridade: 'mitico', desc: 'ÚNICO NO MUNDO (1 só): +40% de final bom no labirinto, +15 de dano no chefe + título. Só quem comprar usa.', uso: 'passivo', unico: 1 },
  { id: 'dragao', cat: 'Exclusivas', nome: '🐉 Dragão Sombrio', preco: 300000, raridade: 'mitico', desc: 'SÓ 3 NO MUNDO: escapes dão +3.500 moedas, enigmas +1.000 moedas + título. Só quem comprar usa.', uso: 'passivo', unico: 3 },
  { id: 'abobora', cat: 'Exclusivas', nome: '🎃 Abóbora de Ouro', preco: 120000, raridade: 'epico', desc: 'LIMITADO (5 cópias): enigmas dão +1.500 moedas. Cada cópia é numerada.', uso: 'passivo', limitado: 5 },
  { id: 'coracao', cat: 'Exclusivas', nome: '🖤 Coração Amaldiçoado', preco: 100000, raridade: 'epico', desc: 'LIMITADO (5 cópias): escapes dão +2.500 moedas. Cada cópia é numerada.', uso: 'passivo', limitado: 5 },
  { id: 'pedra', cat: 'Exclusivas', nome: '🌑 Pedra da Lua Negra', preco: 150000, raridade: 'epico', desc: 'LIMITADO (5 cópias): anomalia lendária dá +100 Gold extra. Cada cópia é numerada.', uso: 'passivo', limitado: 5 },
  { id: 'vela', cat: 'Exclusivas', nome: '🕯️ Vela Eterna', preco: 40000, raridade: 'raro', desc: 'LIMITADO (10 cópias): +5% de final bom no labirinto. Cada cópia é numerada.', uso: 'passivo', limitado: 10 },
  { id: 'cristal', cat: 'Exclusivas', nome: '💎 Cristal Sombrio', preco: 20000, raridade: 'raro', desc: 'LIMITADO (100 cópias): enigmas dão +300 moedas. Cada cópia é numerada.', uso: 'passivo', limitado: 100 },
  { id: 'carta', cat: 'Exclusivas', nome: '🎴 Carta Amaldiçoada', preco: 15000, raridade: 'incomum', desc: 'LIMITADO (100 cópias): escapes dão +500 moedas. Cada cópia é numerada.', uso: 'passivo', limitado: 100 },
  { id: 'vela-negra', cat: 'Exclusivas', nome: '🪔 Vela Negra', preco: 10000, raridade: 'incomum', desc: 'LIMITADO (100 cópias): +2% de final bom no labirinto. Cada cópia é numerada.', uso: 'passivo', limitado: 100 },
  { id: 'olho-gato', cat: 'Exclusivas', nome: '🧿 Olho de Gato', preco: 22000, raridade: 'raro', desc: 'LIMITADO (100 cópias): efeito cursed bom dá +300 moedas extra. Cada cópia é numerada.', uso: 'passivo', limitado: 100 },
];
// Loja unificada (moedas): anomalia + equipamento RPG em moedas. A numeração é a MESMA
// exibida na #lojaanomalia/#loja — antes o nº exibido (agrupado por categoria) não batia
// com o nº da compra (ordem do array), e comprar pelo nº errado pegava o item errado.
const ORDEM_CATS_LOJA = ['Amuletos', 'Pets', 'Armas', 'Poções', 'Raras', 'Exclusivas'];
const ORDEM_TIPOS_RPG = { consumivel: 0, arma: 1, armadura: 2, acessorio: 3 };
function listaLojaAnomaliaCompleta() {
  const anom = [...LOJA_ANOMALIA].sort((a, b) => ORDEM_CATS_LOJA.indexOf(a.cat) - ORDEM_CATS_LOJA.indexOf(b.cat)).map((it) => ({ ...it, origem: 'anomalia' }));
  const rpg = Object.entries(LOJA_RPG)
    .filter(([, it]) => it.preco && !it.precoGold)
    .sort(([, a], [, b]) => (ORDEM_TIPOS_RPG[a.tipo] ?? 9) - (ORDEM_TIPOS_RPG[b.tipo] ?? 9))
    .map(([id, it]) => ({ id: `rpg:${id}`, rpgId: id, origem: 'rpg', cat: 'RPG', nome: `${it.emoji} ${it.nome}`, preco: it.preco, raridade: it.raridade, desc: it.descricao, tipo: it.tipo, nivelMin: it.nivelMin || 0 }));
  return [...anom, ...rpg];
}
function linhasLojaAnomalia(jogLj) {
  const stLj = statsAnomalia(jogLj);
  const lista = listaLojaAnomaliaCompleta();
  const linhas = ['🛒 *#LOJAANOMALIA* 🛒', '', `🪙 Suas moedas: *${(jogLj.moedas || 0).toLocaleString('pt-BR')}*`, '🔒 Tudo aqui é só seu: só quem compra pode usar. Nada de emprestar.', 'Raridades: ⚪ Comum · 🟢 Incomum · 🔵 Raro · 🟣 Épico · 🟡 Lendário · 🌌 Mítico', 'Compra com: #compraranomalia <número> ou #comprar <número>', ''];
  let catAtual = '';
  lista.forEach((item, i) => {
    const subRpg = { consumivel: 'Poções', arma: 'Armas', armadura: 'Armaduras', acessorio: 'Acessórios' }[item.tipo] || 'RPG';
    const catExibir = item.origem === 'rpg' ? `⚔️ Equipamento RPG (${subRpg})` : item.cat;
    if (catExibir !== catAtual) { if (catAtual) linhas.push(''); catAtual = catExibir; linhas.push(`*— ${catExibir} —*`); }
    const req = item.origem === 'rpg' ? (item.nivelMin ? `nível ${item.nivelMin}` : '') : requisitoLojaAnomalia(item, stLj);
    const donoL = (item.unico || item.limitado) ? ` ${donoExclusivoAnomalia(item)}` : '';
    const rar = item.origem === 'rpg' ? textoRaridade(item.raridade) : raridadeAnomalia(item);
    const marcaPet = item.cat === 'Pets' ? (temPetAtivoAnomalia(jogLj, item.id) ? ' ⚔️ EM USO' : (lojaAnomalia(jogLj).pets.includes(item.id) ? ' ✅ SEU (guardado)' : '')) : '';
    linhas.push(`${i + 1}. ${item.nome} — *${item.preco.toLocaleString('pt-BR')} moedas* 〔${rar}〕${req ? ` 🔒 (${req})` : ''}${donoL}${marcaPet}\n   ${item.desc}`);
  });
  return linhas;
}
function requisitoLojaAnomalia(item, st) {
  if (item.id === 'espingarda') return st.escapes >= 3 ? null : 'precisa de 3+ escapes';
  if (item.id === 'coroa') return st.escapes >= 5 ? null : 'precisa de 5+ escapes';
  if (item.id === 'manto') return st.lendarias >= 1 ? null : 'precisa de 1+ anomalia lendária';
  if (item.unico === 1 && exclusivosAnomalia[item.id]) return 'já tem dono';
  if (item.unico === 3 && (exclusivosAnomalia.dragao || []).length >= 3) return 'esgotado (só 3 no mundo)';
  if (item.limitado && copiasLimitadoAnomalia(item.id).length >= item.limitado) return `esgotado (só ${item.limitado} cópias no mundo)`;
  return null;
}
function donoExclusivoAnomalia(item) {
  if (item.unico === 1) return exclusivosAnomalia[item.id] ? `👑 Dono: @${String(exclusivosAnomalia[item.id]).split('@')[0]}` : '✨ Disponível — nenhum dono ainda!';
  if (item.unico === 3) { const n = (exclusivosAnomalia.dragao || []).length; return n >= 3 ? '🔒 Esgotado' : `🐉 Restam ${3 - n} de 3`; }
  if (item.limitado) {
    const lista = copiasLimitadoAnomalia(item.id);
    if (!lista.length) return `✨ Disponível — próxima cópia: #1 de ${item.limitado}!`;
    if (lista.length >= item.limitado) return '🔒 Esgotado';
    return `📀 Cópias: ${lista.map((jid, i) => `#${i + 1} @${String(jid).split('@')[0]}`).join(', ')} — restam ${item.limitado - lista.length} de ${item.limitado}`;
  }
  return '';
}



// #akinator — ela adivinha o personagem com perguntas sim/não (via IA).
const jogosAkinator = new Map();
const revelacaoAkinator = new Map();

async function fotoPersonagem(nome) {
  try {
    const bi = await fetch(`https://www.bing.com/images/search?q=${encodeURIComponent(nome + ' personagem')}&form=HDRSC2`, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
    if (bi.ok) {
      const html = await bi.text();
      for (const m of html.matchAll(/murl&quot;:&quot;(https:[^&"]+\.(?:jpg|jpeg|png|webp))/gi)) {
        const u = m[1].replace(/&amp;/g, '&');
        if (!/ytimg|youtube|spotify|scdn/i.test(u)) return u;
      }
    }
  } catch {}
  try {
    for (const idioma of ['pt', 'en']) {
      const busca = await fetch(`https://${idioma}.wikipedia.org/w/api.php?action=query&format=json&list=search&srlimit=1&srsearch=${encodeURIComponent(nome)}`, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'SantsBot/1.0' } });
      if (!busca.ok) continue;
      const titulo = (await busca.json()).query?.search?.[0]?.title;
      if (!titulo) continue;
      const pagina = await fetch(`https://${idioma}.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=original&titles=${encodeURIComponent(titulo)}`, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'SantsBot/1.0' } });
      if (!pagina.ok) continue;
      const paginas = Object.values((await pagina.json()).query?.pages || {});
      if (paginas[0]?.original?.source) return paginas[0].original.source;
    }
  } catch {}
  return null;
}
async function vitoriaAkinator(sock, chatId, msg, nome) {
  const texto = `🎉 *ACERTEI!* Era *${nome}* mesmo! 👻🏮\n😄 *Sants feliz:* a lanterna nunca erra... tá, quase nunca.`;
  const foto = await fotoPersonagem(nome);
  if (foto) {
    try { await sock.sendMessage(chatId, { image: { url: foto }, caption: texto }, { quoted: msg }); return; } catch {}
  }
  await sock.sendMessage(chatId, { text: texto }, { quoted: msg }).catch(() => {});
}

async function passoAkinator(sock, chatId, msg, chave, estado) {
  const lista = estado.historico.map((h, i) => `${i + 1}. ${h.pergunta} -> ${h.resposta}`).join('\n') || '(nenhuma ainda)';
  const podePalpitar = estado.historico.length >= 8;
  const prompt = `Você é a Sants jogando Akinator. A pessoa pensou num personagem (anime, desenho, filme, jogo, famoso ou pessoa real conhecida). Faça perguntas de sim ou não para adivinhar. Pense internamente nos candidatos mais prováveis e escolha sempre a pergunta que melhor separa esses candidatos (origem: anime/desenho/filme/jogo/famoso, gênero, cabelo, poderes, arma, roupa, franquia). Comece amplo e vá afunilando; não desperdice pergunta óbvia nem repita informação já respondida. NUNCA pergunte 'é o/a <nome>?' como PERGUNTA: se acha que sabe o nome, use PALPITE. Perguntas e respostas até agora:\n${lista}\nPalpites errados: ${estado.errados.join(', ') || 'nenhum'}\nResponda SOMENTE em um destes formatos, sem mais nada:\nPERGUNTA: <pergunta curta de sim ou não, sem repetir pergunta já feita>\n${podePalpitar ? 'ou, se já tiver certeza razoável:\nPALPITE: <nome do personagem>' : ''}`;
  let saida = '';
  try { saida = (await responderComIA({ texto: prompt, prefixo: PREFIXO })).texto || ''; } catch {}
  const n = estado.historico.length;
  const ultima = estado.historico[n - 1]?.resposta || '';
  const sortear = (arr) => arr[Math.floor(Math.random() * arr.length)];
  let reacao = '';
  if (n === 0) reacao = sortear(['🤔 *Sants pensativa:* hmm, deixa eu ler sua mente...', '🔮 *Sants pensativa:* a lanterna acendeu. Vamos lá!', '🤔 *Sants pensativa:* pensa bem forte nesse personagem...']);
  else if (ultima.includes('sei') || ultima === 'talvez') reacao = sortear(['😤 *Sants brava:* nem você sabe? Tá difícil hein...', '😤 *Sants brava:* "não sei" não me ajuda, mortal!', '😅 *Sants desconfiada:* tá me enrolando, né?', '🙄 *Sants brava:* de novo não sei??', '👻 *Sants pensativa:* tá, vou fingir que isso ajudou.']);
  else if (n < 5) reacao = sortear(['👀 *Sants esperta:* interessante...', '👻 *Sants pensativa:* anotado no meu grimório.', '🔮 *Sants esperta:* as peças tão se juntando...', '😏 *Sants esperta:* hmm, já eliminei um monte.']);
  else if (n < 9) reacao = sortear(['😏 *Sants esperta:* tô chegando perto, sinto o cheiro...', '👻 *Sants feliz:* acho que já sei quem é hehe... só confirmando.', '🔮 *Sants esperta:* minha lanterna tá brilhando mais forte...', '👀 *Sants debochada:* você tá suando aí, né?']);
  else if (n < 15) reacao = sortear(['😤 *Sants com raiva:* nossa, tá muito difícil!', '😤 *Sants brava:* você escolheu um personagem impossível, fala a verdade.', '🤔 *Sants pensativa:* calma, calma... a resposta tá na ponta da língua.', '😅 *Sants brava:* se eu errar, a culpa é das suas respostas.']);
  else reacao = sortear(['🥵 *Sants exausta:* socorro, quanta pergunta!', '😤 *Sants com raiva:* tá, esse personagem é lenda mesmo.', '🔮 *Sants pensativa:* últimas cartas na mesa...', '😵 *Sants tonta:* minha cabeça de fantasminha tá girando.']);
  if (estado.errados.length && n > 0) reacao = sortear(['😳 *Sants envergonhada:* errei feio, mas não desisto!', '😤 *Sants brava:* tá bom, tá bom, não era ele. Próxima!', '🔮 *Sants esperta:* a lanterna falhou uma vez, não falha duas.']);
  if (reacao === estado.ultimaReacao) reacao = '👻 Hmm... deixa eu pensar mais um pouco.';
  estado.ultimaReacao = reacao;
  const mPalpite = saida.match(/PALPITE:\s*(.+)/i);
  const mPergunta = saida.match(/PERGUNTA:\s*(.+)/i);
  if (mPalpite && podePalpitar) {
    estado.palpite = mPalpite[1].trim().slice(0, 80);
    await sock.sendMessage(chatId, { text: `🔮 *AKINATOR DA SANTS*\n\n${reacao}\n👻 Já sei! É *${estado.palpite}*?\nResponde *sim* ou *não*.` }, { quoted: msg }).catch(() => {});
    return;
  }
  const reservas = ['É um personagem de anime?', 'É homem?', 'Tem poderes?', 'Usa alguma arma?', 'É o protagonista da história?', 'Tem cabelo colorido?', 'É de um desenho animado?', 'É um personagem de jogo?', 'Usa capa ou manto?', 'É famoso no Brasil?'];
  let pergunta = mPergunta ? mPergunta[1].trim().slice(0, 200) : '';
  if (!pergunta || pergunta.length > 160 || /comando|menu|mensagem|desculpa/i.test(pergunta)) {
    pergunta = reservas.find((r) => !estado.historico.some((h) => h.pergunta === r)) || 'É um personagem conhecido?';
  }
  estado.perguntaAtual = pergunta;
  await sock.sendMessage(chatId, { text: `🔮 *AKINATOR DA SANTS* — pergunta ${estado.historico.length + 1}\n\n${reacao}\n👻 ${pergunta}\n\nResponde: *sim*, *não* ou *não sei*` }, { quoted: msg }).catch(() => {});
}

// Aniversário do grupo: 1 mês, 3, 6 meses, 1 ano, 2 anos...
const ultimaChecagemAniversario = new Map();
async function verificarAniversarioGrupo(sock, chatId) {
  const agora = Date.now();
  if (agora - (ultimaChecagemAniversario.get(chatId) || 0) < 6 * 60 * 60000) return;
  ultimaChecagemAniversario.set(chatId, agora);
  const cfg = configGrupo(chatId);
  if (!cfg.criadoEm) {
    try {
      const meta = await sock.groupMetadata(chatId);
      cfg.criadoEm = meta.creation ? meta.creation * 1000 : agora;
      cfg.nomeGrupoAniversario = meta.subject || '';
      salvarConfig();
    } catch { return; }
  }
  const dias = Math.floor((agora - cfg.criadoEm) / 86400000);
  const marcos = [[30,'1 mês'],[90,'3 meses'],[180,'6 meses'],[365,'1 ano'],[730,'2 anos'],[1095,'3 anos']];
  const marco = marcos.find(([d]) => dias >= d && dias < d + 2);
  if (!marco) return;
  cfg.aniversariosAnunciados = cfg.aniversariosAnunciados || [];
  if (cfg.aniversariosAnunciados.includes(marco[0])) return;
  cfg.aniversariosAnunciados.push(marco[0]); salvarConfig();
  await sock.sendMessage(chatId, { text: `🎂🏮 *ANIVERSÁRIO DO GRUPO* 🏮🎂\n\n👻 Hoje esse grupo faz *${marco[1]}* de vida!\n🕯️ Obrigada por ficarem comigo esse tempo todo, mortais. Que venham muitos meses mais! 🌸` }).catch(() => {});
}

function agendarCoberturaIrmao(sock) {
  if (coberturaIrmao.timer) clearInterval(coberturaIrmao.timer);
  coberturaIrmao.timer = setInterval(() => verificarCoberturaIrmao(sock).catch(() => {}), 2 * 60000);
  if (coberturaIrmao.timer.unref) coberturaIrmao.timer.unref();
  // A cada 6 horas ela checa o Haru de verdade e conta pro mestre.
  if (coberturaIrmao.timer2h) clearInterval(coberturaIrmao.timer2h);
  coberturaIrmao.timer2h = setInterval(async () => {
    try {
      if (!CONFIG.dono || CONFIG.botDesligado) return;
      const r = await checarIrmaoOnline(sock);
      const texto = r.estado === 'online'
        ? `👁️ Mestre, chequei: o Haru tá online. Respondeu em ${r.ms}ms. 👻`
        : r.estado === 'sem-registro'
          ? '👁️ Mestre, não tenho o número do Haru registrado pra checar se ele tá online.'
          : '👁️ Mestre, chequei e o Haru não respondeu meu sinal. Ele pode estar caído, dá uma olhada nele. 👻';
      await sock.sendMessage(CONFIG.dono, { text: texto }).catch(() => {});
    } catch {}
  }, 6 * 60 * 60000);
  if (coberturaIrmao.timer2h.unref) coberturaIrmao.timer2h.unref();
}

// ------------------------------------------------------------------
// Trabalho conjunto Sants<->Haru: lista negra e advertências
// compartilhadas por sinal interno no PV bot<->bot (mesmo padrão do
// ping de cobertura; não é conversa nem comando natural). Só número
// real (PN) sincroniza; dono/subdona/herdeiro/irmão nunca entram.
// Id + timestamp evitam duplicar o mesmo evento ou sinal velho.
// ------------------------------------------------------------------
function garantirSyncIrmaos() {
  if (!Array.isArray(CONFIG.blacklistCompartilhada)) CONFIG.blacklistCompartilhada = [];
  if (!CONFIG.advertenciasCompartilhadas || typeof CONFIG.advertenciasCompartilhadas !== 'object') CONFIG.advertenciasCompartilhadas = {};
  if (!CONFIG.syncIrmaos || typeof CONFIG.syncIrmaos !== 'object') CONFIG.syncIrmaos = { blacklist: {}, adv: {}, ids: [] };
  if (!CONFIG.syncIrmaos.blacklist) CONFIG.syncIrmaos.blacklist = {};
  if (!CONFIG.syncIrmaos.adv) CONFIG.syncIrmaos.adv = {};
  if (!Array.isArray(CONFIG.syncIrmaos.ids)) CONFIG.syncIrmaos.ids = [];
  return CONFIG;
}
function numeroRealSync(...jids) {
  for (const jid of jids) {
    if (jid && String(jid).endsWith('@s.whatsapp.net')) {
      const numero = String(jid).split('@')[0].replace(/\D/g, '');
      if (numero.length >= 8 && numero.length <= 15) return numero;
    }
  }
  return '';
}
function numeroProtegidoSync(numero) {
  if (!numero) return true;
  const jid = `${numero}@s.whatsapp.net`;
  return ehDonoOuSub(jid) || ehHerdeiro(jid) || ehIrmao(jid);
}
function advertenciaCompartilhadaDe(numero) {
  garantirSyncIrmaos();
  return numero ? Number(CONFIG.advertenciasCompartilhadas[numero] || 0) : 0;
}
async function enviarSinalIrmao(sock, tipo, numero, extra = '') {
  const destino = CONFIG.haru && String(CONFIG.haru).endsWith('@s.whatsapp.net') ? CONFIG.haru : null;
  if (!destino || !sock) return false;
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  try {
    await sock.sendMessage(destino, { text: `[SANTS-SYNC] tipo=${tipo} numero=${numero || '-'} id=${id} ts=${Date.now()}${extra ? ` ${extra}` : ''}` });
    return true;
  } catch { return false; }
}
async function sincronizarBlacklistLocal(sock, numero, tipo) {
  garantirSyncIrmaos();
  if (!numero || numeroProtegidoSync(numero)) return false;
  if (tipo === 'blacklist-add' && !CONFIG.blacklistCompartilhada.includes(numero)) CONFIG.blacklistCompartilhada.push(numero);
  if (tipo === 'blacklist-remove') CONFIG.blacklistCompartilhada = CONFIG.blacklistCompartilhada.filter((n) => n !== numero);
  CONFIG.syncIrmaos.blacklist[numero] = Date.now();
  salvarConfig();
  return enviarSinalIrmao(sock, tipo, numero);
}
async function registrarAdvertenciaCompartilhada(sock, grupo, alvo, alt = null, forcarTotal = null) {
  garantirSyncIrmaos();
  grupo.advertencias = grupo.advertencias || {};
  const numero = numeroRealSync(alt, alvo);
  const pnJid = numero ? `${numero}@s.whatsapp.net` : null;
  const seed = Math.max(grupo.advertencias[alvo] || 0, pnJid ? grupo.advertencias[pnJid] || 0 : 0,
    numero ? CONFIG.advertenciasCompartilhadas[numero] || 0 : 0);
  const total = forcarTotal !== null ? forcarTotal : seed + 1;
  grupo.advertencias[alvo] = total;
  if (numero && !numeroProtegidoSync(numero)) {
    // Na 3ª a contagem zera (regra atual); o sinal leva total=3 pro
    // irmão banir/blacklistar lá também, sem contar o evento 2x.
    if (total >= 3) delete CONFIG.advertenciasCompartilhadas[numero];
    else CONFIG.advertenciasCompartilhadas[numero] = total;
    CONFIG.syncIrmaos.adv[numero] = Date.now();
    salvarConfig();
    await enviarSinalIrmao(sock, 'adv', numero, `total=${total}`).catch(() => {});
  }
  return total;
}
async function definirAdvertenciaCompartilhada(sock, numero, total) {
  garantirSyncIrmaos();
  if (!numero || numeroProtegidoSync(numero)) return false;
  if (total > 0) CONFIG.advertenciasCompartilhadas[numero] = total;
  else delete CONFIG.advertenciasCompartilhadas[numero];
  CONFIG.syncIrmaos.adv[numero] = Date.now();
  salvarConfig();
  return enviarSinalIrmao(sock, 'adv', numero, `total=${total}`);
}
async function expulsarDeGruposConhecidos(sock, numero) {
  const pnJid = `${numero}@s.whatsapp.net`;
  for (const chatId of Object.keys(CONFIG.grupos || {})) {
    try {
      const meta = await sock.groupMetadata(chatId);
      const part = (meta.participants || []).find((pp) =>
        jidsDoParticipante(pp).some((j) => mesmoJid(j, pnJid)));
      if (!part || part.admin) continue; // admin/dono/subdona/herdeiro/irmão não sai por sync
      const ids = jidsDoParticipante(part);
      if (ids.some((j) => ehDonoOuSub(j) || ehHerdeiro(j) || ehIrmao(j))) continue;
      await sock.groupParticipantsUpdate(chatId, [jidDoParticipante(part)], 'remove').catch(() => {});
    } catch {}
  }
}
function aplicarBlacklistCompartilhada(numero, adicionar) {
  garantirSyncIrmaos();
  const pnJid = `${numero}@s.whatsapp.net`;
  if (adicionar && !CONFIG.blacklistCompartilhada.includes(numero)) CONFIG.blacklistCompartilhada.push(numero);
  if (!adicionar) CONFIG.blacklistCompartilhada = CONFIG.blacklistCompartilhada.filter((n) => n !== numero);
  for (const chatId of Object.keys(CONFIG.grupos || {})) {
    const grupo = configGrupo(chatId);
    if (adicionar) {
      if (!grupo.blacklist.includes(pnJid)) grupo.blacklist.push(pnJid);
    } else {
      grupo.blacklist = grupo.blacklist.filter((j) => String(j).split('@')[0].replace(/\D/g, '') !== numero);
    }
  }
}
async function processarSinalIrmao(sock, texto) {
  const m = String(texto || '').trim().match(/^\[HARU-SYNC\]\s+tipo=([\w-]+)\s+numero=(\d{8,15}|-)\s+id=([\w-]+)\s+ts=(\d+)(?:\s+total=(\d+))?/);
  if (!m) return false;
  garantirSyncIrmaos();
  const [, tipo, numeroBruto, id, tsBruto, totalBruto] = m;
  const numero = numeroBruto === '-' ? '' : numeroBruto;
  const ts = Number(tsBruto) || 0;
  if (CONFIG.syncIrmaos.ids.includes(id)) return true; // mesmo evento, não duplica
  CONFIG.syncIrmaos.ids.push(id);
  if (CONFIG.syncIrmaos.ids.length > 200) CONFIG.syncIrmaos.ids = CONFIG.syncIrmaos.ids.slice(-200);
  if (numero && numeroProtegidoSync(numero)) { salvarConfig(); return true; }
  const categoria = tipo.startsWith('blacklist') ? 'blacklist' : 'adv';
  if (numero && ts && ts < (CONFIG.syncIrmaos[categoria][numero] || 0)) { salvarConfig(); return true; }
  if (numero) CONFIG.syncIrmaos[categoria][numero] = Math.max(ts, Date.now());
  if (tipo === 'blacklist-add' && numero) {
    aplicarBlacklistCompartilhada(numero, true);
    salvarConfig();
    await expulsarDeGruposConhecidos(sock, numero).catch(() => {});
  } else if (tipo === 'blacklist-remove' && numero) {
    aplicarBlacklistCompartilhada(numero, false);
    salvarConfig();
  } else if (tipo === 'adv' && numero) {
    const total = Number(totalBruto || 0);
    const pnJid = `${numero}@s.whatsapp.net`;
    if (total >= 3) {
      delete CONFIG.advertenciasCompartilhadas[numero];
      for (const chatId of Object.keys(CONFIG.grupos || {})) delete configGrupo(chatId).advertencias[pnJid];
      aplicarBlacklistCompartilhada(numero, true);
      salvarConfig();
      await expulsarDeGruposConhecidos(sock, numero).catch(() => {});
    } else {
      if (total > 0) CONFIG.advertenciasCompartilhadas[numero] = total;
      else delete CONFIG.advertenciasCompartilhadas[numero];
      for (const chatId of Object.keys(CONFIG.grupos || {})) {
        const grupo = configGrupo(chatId);
        grupo.advertencias = grupo.advertencias || {};
        if (total > 0) grupo.advertencias[pnJid] = total;
        else delete grupo.advertencias[pnJid];
      }
      salvarConfig();
    }
  } else if (tipo === 'adv-clear') {
    CONFIG.advertenciasCompartilhadas = {};
    salvarConfig();
  }
  return true;
}
// Um chama o outro: pedido de resumo/ocorrências (vigia do Haru)
// chama o irmão no grupo marcando ele. Resumo continua só pro
// mestre e pra mãe; cooldown e marcador anti-loop.
const ultimoChamaIrmao = new Map();

function decidirAlertaIrmao(motivo) {
  const m = String(motivo || '').toLowerCase();
  if (/racismo|racista|preconceito/.test(m)) return 'ban';
  if (/prote[cç][aã]o|link|spam|trava|pix|pagamento|status/.test(m)) return 'mute';
  return 'advertencia';
}
async function processarAlertaIrmao(sock, chatId, texto, msg) {
  const estruturado = String(texto || '').match(/\[HARU-ALERTA\]\s*numero=(\d{8,15})\s+motivo=(.+)/i);
  const solto = !estruturado && String(texto || '').match(/vi isso aqui:\s*@?(\d{8,15})\D+—\s*(.+?)\.\s*Decide/i);
  const achado = estruturado || solto;
  if (!achado) return false;
  const agora = Date.now();
  if (agora - (ultimoAlertaIrmao.get(chatId) || 0) < 60000) return true;
  ultimoAlertaIrmao.set(chatId, agora);
  const numero = achado[1];
  const motivo = achado[2].trim().slice(0, 200);
  const alvo = `${numero}@s.whatsapp.net`;
  const grupo = configGrupo(chatId);
  const protegidoAlvo = await motivoProtegido(sock, alvo);
  if (protegidoAlvo || ehHerdeiro(alvo) || ehIrmao(alvo)) {
    await sock.sendMessage(chatId, {
      text: '👻 Vi seu alerta, irmãozinho, mas essa pessoa é protegida aqui. Não mexo. 🏮',
    }, { quoted: msg }).catch(() => {});
    return true;
  }
  let participantes = [];
  try { participantes = (await sock.groupMetadata(chatId)).participants || []; } catch {}
  const ehAdminAlvo = participantes.some((p) => (p.id === alvo || p.phoneNumber === alvo) && p.admin);
  if (ehAdminAlvo) {
    await sock.sendMessage(chatId, {
      text: `👻 Vi, irmãozinho: @${numero} é admin aqui (${motivo}). Admin eu não puno — só o mestre ou a chefinha.`,
      mentions: [alvo],
    }, { quoted: msg }).catch(() => {});
    return true;
  }
  const decisao = decidirAlertaIrmao(motivo);
  if (decisao === 'ban') {
    try {
      await sock.groupParticipantsUpdate(chatId, [alvo], 'remove');
      grupo.blacklist = grupo.blacklist || [];
      if (!grupo.blacklist.includes(alvo)) grupo.blacklist.push(alvo);
      salvarConfig();
      await sincronizarBlacklistLocal(sock, numero, 'blacklist-add').catch(() => {});
      await sock.sendMessage(chatId, {
        text: `🚫 @${numero} expulso e na lista negra: ${motivo}. Meu irmão viu, eu decidi. 👻🏮`,
        mentions: [alvo],
      }).catch(() => {});
    } catch {
      grupo.mutes = grupo.mutes || [];
      if (!grupo.mutes.includes(alvo)) grupo.mutes.push(alvo);
      salvarConfig();
      await sock.sendMessage(chatId, {
        text: `🔇 Não consegui expulsar @${numero} (${motivo}) — preciso ser admin. Mutei por enquanto, irmãozinho.`,
        mentions: [alvo],
      }).catch(() => {});
    }
    return true;
  }
  if (decisao === 'mute') {
    grupo.mutes = grupo.mutes || [];
    if (!grupo.mutes.includes(alvo)) grupo.mutes.push(alvo);
    salvarConfig();
    await sock.sendMessage(chatId, {
      text: `🔇 @${numero} mutado: ${motivo}. Valeu pelo olho, irmãozinho. 👻`,
      mentions: [alvo],
    }).catch(() => {});
    return true;
  }
  const totalAdv = await registrarAdvertenciaCompartilhada(sock, grupo, alvo);
  salvarConfig();
  if (totalAdv >= 3) {
    try {
      await sock.groupParticipantsUpdate(chatId, [alvo], 'remove');
      grupo.blacklist = grupo.blacklist || [];
      if (!grupo.blacklist.includes(alvo)) grupo.blacklist.push(alvo);
      await sincronizarBlacklistLocal(sock, numero, 'blacklist-add').catch(() => {});
      delete grupo.advertencias[alvo];
      salvarConfig();
      await sock.sendMessage(chatId, {
        text: `🚫 @${numero} juntou 3 advertências e foi expulso: ${motivo}. 👻🏮`,
        mentions: [alvo],
      }).catch(() => {});
      return true;
    } catch {}
  }
  await sock.sendMessage(chatId, {
    text: `⚠️ Advertência ${totalAdv}/3 pra @${numero}: ${motivo}. Meu irmão tá de olho. 👻`,
    mentions: [alvo],
  }).catch(() => {});
  return true;
}


// Avisos de aluguel: 3 dias antes de vencer e quando vence. Roda ao
// conectar e de hora em hora; as marcas no config evitam aviso repetido.
let timerAvisosAluguel = null;
async function verificarAvisosAluguel(sock) {
  if (!CONFIG.aluguelObrigatorio) return;
  let mudou = false;
  for (const [gid, cfg] of Object.entries(CONFIG.grupos || {})) {
    if (!cfg?.aluguel || cfg.aluguel.vitalicio) continue;
    const status = statusAluguel(cfg.aluguel);
    try {
      if (status.estado === 'ativo' && status.restanteMs <= 3 * 24 * 60 * 60 * 1000 && !cfg.aluguel.avisado3Dias) {
        await sock.sendMessage(gid, {
          text: `⏳ O aluguel da Sants neste grupo vence em ${formatarRestanteAluguel(status.restanteMs)} (${formatarDataAluguel(status.expiraEm)}). Para renovar, fale com o dono. Veja quem é com ${PREFIXO}dono.`,
        });
        cfg.aluguel.avisado3Dias = true;
        mudou = true;
      } else if (status.estado === 'vencido' && !cfg.aluguel.avisadoVencido) {
        await sock.sendMessage(gid, {
          text: `⏰ O aluguel da Sants neste grupo venceu. Para renovar, fale com o dono. Veja quem é com ${PREFIXO}dono.`,
        });
        cfg.aluguel.avisadoVencido = true;
        mudou = true;
      }
    } catch {}
  }
  if (mudou) salvarConfig();
}
function agendarAvisosAluguel(sock) {
  if (timerAvisosAluguel) clearInterval(timerAvisosAluguel);
  verificarAvisosAluguel(sock).catch(() => {});
  timerAvisosAluguel = setInterval(() => verificarAvisosAluguel(sock).catch(() => {}), 60 * 60 * 1000);
}


// Eventos RPG: fim de semana com bônus e premiação dos Top 3 a cada 7 dias.
function eventoFimDeSemana(agora = Date.now()) {
  const dia = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short' }).format(new Date(agora));
  return dia === 'Sat' || dia === 'Sun';
}
// 🎄 Evento de Natal: ativo em dezembro ate o dia 25. Depois disso os presentes param de cair.
function eventoNatalAtivo(agora = Date.now()) {
  const partes = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', month: 'numeric', day: 'numeric' }).formatToParts(new Date(agora));
  const mes = Number(partes.find((x) => x.type === 'month').value);
  const dia = Number(partes.find((x) => x.type === 'day').value);
  return mes === 12 && dia <= 25;
}
const PRESENTES_NATAL_PETS = ['gato', 'morcego', 'fantasminha', 'freddy', 'huggy', 'enderman'];
// 🎄 Sorteio natalino: durante o evento, 30% de cair ambiente/evento de Natal.
function sortearIndiceLabirintoAnomalia() {
  if (eventoNatalAtivo() && Math.random() < 0.3) return INDICE_NATAL_LAB + Math.floor(Math.random() * LABIRINTOS_NATAL.length);
  return Math.floor(Math.random() * INDICE_NATAL_LAB);
}
function sortearIndiceEventoAnomalia() {
  if (eventoNatalAtivo() && Math.random() < 0.3) return INDICE_NATAL_EV + Math.floor(Math.random() * ANOMALIAS_NATAL.length);
  return Math.floor(Math.random() * INDICE_NATAL_EV);
}
function abrirPresenteNatal(jog) {
  const loja = lojaAnomalia(jog);
  const r = Math.random() * 100;
  let texto = '';
  let moedasPresente = 0;
  if (r < 45) {
    moedasPresente = 500 + Math.floor(Math.random() * 1501);
    jog.moedas = (jog.moedas || 0) + moedasPresente;
    texto = `🪙 *+${moedasPresente.toLocaleString('pt-BR')} moedas!*`;
  } else if (r < 65) {
    moedasPresente = 2000 + Math.floor(Math.random() * 2001);
    jog.moedas = (jog.moedas || 0) + moedasPresente;
    jog.xp = (jog.xp || 0) + 50;
    texto = `🪙 *+${moedasPresente.toLocaleString('pt-BR')} moedas!*\n⭐ *+50 XP!*`;
  } else if (r < 80) {
    const g = 100 + Math.floor(Math.random() * 151);
    jog.gold = (jog.gold || 0) + g;
    texto = `🌟 *+${g} Gold!*`;
  } else if (r < 90) {
    const cons = Math.random() < 0.5 ? 'sal' : 'olho';
    loja.consumiveis[cons] = (loja.consumiveis[cons] || 0) + 1;
    const nomeCons = cons === 'sal' ? '🧂 Amuleto de Sal' : '🔮 Olho da Sorte';
    texto = `🎒 *${nomeCons}* guardado! Ele usa sozinho na próxima anomalia.`;
  } else if (r < 97) {
    const faltam = PRESENTES_NATAL_PETS.filter((id) => !loja.pets.includes(id));
    if (!faltam.length || loja.pets.length >= 10) {
      moedasPresente = 3000;
      jog.moedas = (jog.moedas || 0) + moedasPresente;
      texto = `🪙 *+3.000 moedas!* (${!faltam.length ? 'você já tem todos os pets do Natal' : 'seu armazenamento de pets tá cheio — 10/10'})`;
    } else {
      const idPet = faltam[Math.floor(Math.random() * faltam.length)];
      const itemPet = LOJA_ANOMALIA.find((i) => i.id === idPet);
      loja.pets.push(idPet);
      const atG = petsAtivosAnomalia(jog);
      if (!atG.includes(idPet) && atG.length < 3) atG.push(idPet);
      const msgPetG = atG.includes(idPet) ? '\n⚔️ Já tá em uso!' : '\n📦 Guardado — ativa com #ativarpet.';
      let shinyTxt = '';
      const chanceShiny = temLojaAnomalia(jog, 'amuletos', 'shiny-charm') ? 0.15 : 0.05;
      if (Math.random() < chanceShiny) {
        if (!Array.isArray(jog.anomaliaShiny)) jog.anomaliaShiny = [];
        if (!jog.anomaliaShiny.includes(idPet)) jog.anomaliaShiny.push(idPet);
        if (!Array.isArray(jog.titulos)) jog.titulos = [];
        const titSh = `✨ Shiny — ${itemPet.nome}`;
        if (!jog.titulos.includes(titSh)) jog.titulos.push(titSh);
        shinyTxt = '\n✨✨ *PET SHINY!* ✨✨ Ele veio BRILHANTE! Efeito 1.5x!';
      }
      texto = `🐾 *Novo pet: ${itemPet.nome}!*${shinyTxt}\n${itemPet.desc}${msgPetG}`;
    }
  } else {
    jog.gold = (jog.gold || 0) + 500;
    texto = `🌟🌟 *+500 Gold!* O presente mais raro da árvore!`;
  }
  if (moedasPresente > 0) somarCotaAnomalia(jog, moedasPresente);
  salvarRpg(CAMINHO_RPG, RPG);
  return `🎄🎁 *PRESENTE DE NATAL!* 🎁🎄\n\nEm vez de uma anomalia, caiu um presente na sua cabeça! Você abriu e achou...\n\n${texto}\n\n🎄 Evento de Natal — só até 25/12!`;
}
function estadoEventosRpg() {
  if (!CONFIG.eventosRpg || typeof CONFIG.eventosRpg !== 'object') {
    CONFIG.eventosRpg = { inicioSemana: Date.now(), ultimaPremiacao: 0, ultimosVencedores: [] };
  }
  if (!CONFIG.eventosRpg.inicioSemana) CONFIG.eventosRpg.inicioSemana = Date.now();
  if (!Array.isArray(CONFIG.eventosRpg.ultimosVencedores)) CONFIG.eventosRpg.ultimosVencedores = [];
  return CONFIG.eventosRpg;
}
async function verificarPremiacaoSemanal(sock) {
  const estado = estadoEventosRpg();
  const agora = Date.now();
  if (agora - estado.inicioSemana < 7 * 24 * 60 * 60 * 1000) return;
  const premios = [
    { gold: 10000, moedas: 5000, caixa: 1 },
    { gold: 6000, moedas: 3000, caixa: 1 },
    { gold: 3000, moedas: 1500, caixa: 0 },
  ];
  const top = Object.entries(RPG)
    .map(([jid, jogador]) => ({ jid, jogador, pontos: jogador.pontosSemana || 0 }))
    .filter((item) => item.pontos > 0)
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, 3);
  const vencedores = [];
  for (let i = 0; i < top.length; i++) {
    const { jid, jogador, pontos } = top[i];
    const premio = premios[i];
    jogador.gold = (jogador.gold || 0) + premio.gold;
    jogador.totalGoldGanho = (jogador.totalGoldGanho || 0) + premio.gold;
    jogador.moedas = (jogador.moedas || 0) + premio.moedas;
    if (premio.caixa) {
      jogador.inventario = jogador.inventario || {};
      jogador.inventario.caixagold = (jogador.inventario.caixagold || 0) + premio.caixa;
    }
    jogador.titulosSemana = (jogador.titulosSemana || 0) + 1;
    vencedores.push({ jid, pontos, posicao: i + 1, gold: premio.gold, moedas: premio.moedas });
    await sock.sendMessage(jid, {
      text: `🏆 *Premiação semanal da Sants!*\nVocê ficou em ${i + 1}º lugar com ${pontos} pontos da semana.\n🌟 +${premio.gold} Gold\n🪙 +${premio.moedas.toLocaleString('pt-BR')} moedas${premio.caixa ? '\n🎁 +1 Caixa Misteriosa Gold' : ''}\nParabéns, campeão(ã) da lanterninha! 👻🏮`,
    }).catch(() => {});
  }
  for (const jogador of Object.values(RPG)) jogador.pontosSemana = 0;
  estado.inicioSemana = agora;
  estado.ultimaPremiacao = agora;
  estado.ultimosVencedores = vencedores;
  salvarRpg(CAMINHO_RPG, RPG);
  salvarConfig();
  if (CONFIG.dono && vencedores.length) {
    await sock.sendMessage(CONFIG.dono, {
      text: `🏆 Premiação semanal entregue!\n${vencedores.map((v) => `${v.posicao}º @${v.jid.split('@')[0]} — ${v.pontos} pontos (+${v.gold} Gold)`).join('\n')}`,
      mentions: vencedores.map((v) => v.jid),
    }).catch(() => {});
  }
}

async function verificarAniversarios(sock) {
  const hoje = new Date();
  const ddmm = `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  const ano = hoje.getFullYear();
  CONFIG.aniversariosAvisados = CONFIG.aniversariosAvisados || {};
  for (const [jid, data] of Object.entries(CONFIG.aniversarios || {})) {
    if (data === ddmm && CONFIG.aniversariosAvisados[jid] !== ano) {
      CONFIG.aniversariosAvisados[jid] = ano;
      const j = jogadorRpg(RPG, jid); j.moedas = (j.moedas || 0) + 50;
      await sock.sendMessage(jid, { text: '🎂🎉 Feliz aniversário! A Sants te deseja tudo de bom! Ganhou 50 moedas de presente 👻' }).catch(() => {});
    }
  }
  for (const [jid, j] of Object.entries(RPG)) {
    const rel = j?.relacionamento;
    if (!rel?.desde || !rel.parceiro) continue;
    const desde = new Date(rel.desde);
    const ehHoje = desde.getDate() === hoje.getDate() && desde.getMonth() === hoje.getMonth() && desde.getFullYear() < ano;
    const chave = `casal:${jid}`;
    if (ehHoje && CONFIG.aniversariosAvisados[chave] !== ano) {
      CONFIG.aniversariosAvisados[chave] = ano;
      await sock.sendMessage(jid, { text: `💕 Hoje é aniversário de namoro de vocês! Parabéns pra você e @${rel.parceiro.split('@')[0]} 👻`, mentions: [rel.parceiro] }).catch(() => {});
    }
  }
  salvarConfig(); salvarRpg(CAMINHO_RPG, RPG);
}
function fazerBackupAutomatico() {
  try {
    const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    const dir = path.join(__dirname, 'backups', hoje);
    if (fs.existsSync(path.join(dir, 'config.json'))) return;
    fs.mkdirSync(dir, { recursive: true });
    for (const arq of ['config.json', 'rpg.json', 'waifus.json']) {
      const origem = path.join(__dirname, arq);
      if (fs.existsSync(origem)) fs.copyFileSync(origem, path.join(dir, arq));
    }
    const dias = fs.readdirSync(path.join(__dirname, 'backups')).sort();
    while (dias.length > 7) fs.rmSync(path.join(__dirname, 'backups', dias.shift()), { recursive: true, force: true });
  } catch {}
}
let timerEventosRpg = null;
function agendarEventosRpg(sock) {
  if (timerEventosRpg) clearInterval(timerEventosRpg);
  verificarPremiacaoSemanal(sock).catch(() => {});
  fazerBackupAutomatico();
  timerEventosRpg = setInterval(() => { verificarPremiacaoSemanal(sock).catch(() => {}); verificarAniversarios(sock).catch(() => {}); verificarMurais(sock).catch(() => {}); fazerBackupAutomatico(); }, 60 * 60 * 1000);
}

// Resolve um JID (LID ou PN) para o número de telefone, quando o
// Baileys conhecer o mapeamento. O alvo de um !kick pode vir como
// LID, e o dono está salvo como PN — sem isso a proteção falharia.
async function pnDeJid(sock, jid) {
  if (!jid) return null;
  if (jid.endsWith('@s.whatsapp.net')) return jid;
  try {
    return await sock.signalRepository?.lidMapping?.getPNForLID(jid);
  } catch { return null; }
}

// 'dono' | 'subdona' | null — quem o bot nunca expulsa, adverte ou
// coloca na blacklist: o dono e as subdonas (vale LID e PN).
async function motivoProtegido(sock, userId) {
  if (!userId) return null;
  if (ehDono(userId) || userId === CONFIG.donoLid) return 'dono';
  if (ehSubdono(userId) || (CONFIG.subdonosLid || []).includes(userId)) return 'subdona';
  if (ehIrmao(userId)) return 'irmao';
  const pn = await pnDeJid(sock, userId);
  if (!pn) return null;
  if (ehDono(pn)) return 'dono';
  if (ehSubdono(pn)) return 'subdona';
  if (ehIrmao(pn)) return 'irmao';
  return null;
}

// Participante do evento group-participants.update: no Baileys 7 ele vem
// como OBJETO ({ id, lid, phoneNumber/pn }), não como string JID.
// Tratar como string faz o dono nunca ser reconhecido (e o @ virar
// "[object Object]"). Normaliza para os JIDs conhecidos dele.
function ehDonoDoGrupo(chatId, userId) {
  if (!chatId || !userId || !chatId.endsWith('@g.us')) return false;
  const dono = configGrupo(chatId).donoGrupo;
  if (!dono) return false;
  return dono === userId || dono.split('@')[0] === String(userId).split('@')[0];
}
function fraseDonoGrupo(chatId) {
  const fem = chatId && configGrupo(chatId).donoGrupoGenero === 'f';
  const frases = fem ? [
    '👑 Opa! Essa é a dona do grupo, a chefona daqui. Ninguém mexe com ela! 👻',
    '🛡️ Alto lá! Ela é a dona deste grupo. Com ela eu não mexo!',
    '👻 Nem pensar! A dona do grupo é intocável aqui.',
  ] : [
    '👑 Opa! Esse é o dono do grupo, o chefão daqui. Ninguém mexe com ele! 👻',
    '🛡️ Alto lá! Ele é o dono deste grupo. Com ele eu não mexo!',
    '👻 Nem pensar! O dono do grupo é intocável aqui.',
  ];
  return frases[Math.floor(Math.random() * frases.length)];
}
function jidsDoParticipante(p) {
  if (typeof p === 'string') return [p];
  if (p && typeof p === 'object') {
    return [p.id, p.lid, p.phoneNumber, p.pn].filter(Boolean);
  }
  return [];
}
function jidDoParticipante(p) {
  return jidsDoParticipante(p)[0] || null;
}
// JID de telefone do participante (para adicionar de volta: adicionar
// pelo LID falha no WhatsApp).
function jidTelefoneDoParticipante(p) {
  const jids = jidsDoParticipante(p);
  return jids.find((j) => String(j).endsWith('@s.whatsapp.net')) || null;
}
// motivoProtegido para um participante do evento (objeto ou string):
// testa o LID e o número, porque o evento pode trazer os dois.
async function motivoProtegidoParticipante(sock, p) {
  for (const j of jidsDoParticipante(p)) {
    const tipo = await motivoProtegido(sock, j);
    if (tipo) return tipo;
  }
  return null;
}
function jidDeNumero(numero) {
  const digitos = String(numero || '').replace(/\D/g, '');
  return digitos ? `${digitos}@s.whatsapp.net` : null;
}

// Comandos sem prefixo: só digitar, sem "!".
// Só os mais úteis — letra única só vale sozinha, para não disparar
// no meio de uma conversa normal.
const COMANDOS_SEM_PREFIXO = {
  d: 'delete', // D — apaga a mensagem respondida
  del: 'delete', // del — igual ao D
  s: 'figurinha', // S — faz figurinha da imagem respondida
  take: 'take', // take nome | autor — renomeia a figurinha respondida
  ban: 'kick', // ban @pessoa — expulsa do grupo (igual ao !kick)
  kick: 'kick', // kick @pessoa — igual ao ban
  play: 'play', // play <música ou link> — baixa o áudio do YouTube
  fechargp: 'fechargp', // fechargp — fecha o grupo (só admins)
  abrirgp: 'abrirgp', // abrirgp — abre o grupo (só admins)
  prefixo: 'prefixo', // prefixo — ela fala qual é o prefixo atual
  seradm: 'seradm', // seradm — vira administrador (sem marcar ninguém, é você)
  sermembro: 'sermembro', // sermembro — vira membro comum
  sermbro: 'sermembro', // sermbro — igual ao sermembro
  velha: 'velha', // velha sants — joga contra ela
  jokenpo: 'jokenpo', // jokenpo sants — partida contra ela
  forca: 'forca', // forca sants — ela escolhe a palavra
  adivinhar: 'adivinhar', // adivinhar sants — número secreto dela
};
// Frases sem prefixo com duas palavras — "fechar gp" / "abrir gp".
// "abrir" ou "fechar" sozinhos NÃO valem, para não disparar no meio
// de uma conversa normal.
const FRASES_SEM_PREFIXO = {
  'fechar gp': 'fechargp',
  'fechar grupo': 'fechargp',
  'abrir gp': 'abrirgp',
  'abrir grupo': 'abrirgp',
};
const PASTA_AUTH = 'auth';
const INICIO = Date.now();
// Diagnóstico (#diagnostico): últimos erros e timers da fila de músicas.
const ULTIMOS_ERROS = [];
const consoleErrorOriginal = console.error.bind(console);
console.error = (...args) => {
  try {
    ULTIMOS_ERROS.push(`${new Date().toLocaleTimeString('pt-BR')} ${args.map((a) => String(a?.message || a)).join(' ').slice(0, 180)}`);
    if (ULTIMOS_ERROS.length > 8) ULTIMOS_ERROS.shift();
  } catch {}
  consoleErrorOriginal(...args);
};
const filaTimers = new Map();
// Erro não tratado não pode mais matar o bot em silêncio (era isso que apagava
// o labirinto: o processo caía, o start.sh religava e a memória zerava).
// Agora ele registra o erro (na tela do #diagnostico e no arquivo erros-crash.log)
// e o bot continua vivo.
const registrarCrash = (origem, erro) => {
  try {
    const linha = `${new Date().toLocaleString('pt-BR')} [${origem}] ${String(erro?.stack || erro?.message || erro).slice(0, 500)}`;
    ULTIMOS_ERROS.push(linha.slice(0, 180));
    if (ULTIMOS_ERROS.length > 8) ULTIMOS_ERROS.shift();
    fs.appendFileSync(path.join(__dirname, 'erros-crash.log'), linha + '\n');
  } catch {}
  consoleErrorOriginal('[CRASH]', origem, erro);
};
process.on('uncaughtException', (erro) => registrarCrash('uncaughtException', erro));
process.on('unhandledRejection', (erro) => registrarCrash('unhandledRejection', erro));
const CAMINHO_FOTO_MENU = path.join(__dirname, 'menu.jpg');
const CAMINHO_FIG_BAN = path.join(__dirname, 'ban.webp');
const CAMINHO_FOTO_CASAL = path.join(__dirname, 'casal.jpg');
const CAMINHO_GIF_CASAL = path.join(__dirname, 'casal.mp4');
// Foto do menu embutida (menu-image.js, base64) — o GitHub do bot
// não aceita enviar JPG binário pelo conector, por isso a foto vai
// embutida em texto. Se existir um menu.jpg na pasta, ele tem prioridade.
async function obterFotoMenu() {
  try {
    if (fs.existsSync(CAMINHO_FOTO_MENU)) return fs.readFileSync(CAMINHO_FOTO_MENU);
  } catch {}
  try {
    const mod = await import('./menu-image.js');
    const base64 = mod.default;
    if (typeof base64 === 'string' && base64.length > 1000) return Buffer.from(base64, 'base64');
  } catch {}
  return null;
}


// Foto anime de casal do relacionamento (relacionamento-image.js,
// base64). Se existir um casal.jpg na pasta, ele tem prioridade.
async function obterFotoCasal() {
  try {
    if (fs.existsSync(CAMINHO_FOTO_CASAL)) return fs.readFileSync(CAMINHO_FOTO_CASAL);
  } catch {}
  try {
    const mod = await import('./relacionamento-image.js');
    const base64 = mod.default;
    if (typeof base64 === 'string' && base64.length > 1000) return Buffer.from(base64, 'base64');
  } catch {}
  return null;
}


// GIF anime de casal do relacionamento (relacionamento-gif.js, MP4
// em base64). Se existir um casal.mp4 na pasta, ele tem prioridade.
async function obterGifCasal() {
  try {
    if (fs.existsSync(CAMINHO_GIF_CASAL)) return { video: fs.readFileSync(CAMINHO_GIF_CASAL), thumb: null };
  } catch {}
  try {
    const mod = await import('./relacionamento-gif.js');
    const dados = mod.default;
    if (dados?.video?.length > 1000) {
      return {
        video: Buffer.from(dados.video, 'base64'),
        thumb: dados.thumb ? Buffer.from(dados.thumb, 'base64') : null,
      };
    }
  } catch {}
  return null;
}

// Figurinha de banido (ban-image.js, base64) — enviada junto quando o
// !kick / ban expulsa alguém. Se existir um ban.webp na pasta, ele tem
// prioridade. Se não houver figurinha, o ban continua só com o texto.
async function obterFigBan() {
  try {
    if (fs.existsSync(CAMINHO_FIG_BAN)) return fs.readFileSync(CAMINHO_FIG_BAN);
  } catch {}
  try {
    const mod = await import('./ban-image.js');
    const base64 = mod.default;
    if (typeof base64 === 'string' && base64.length > 1000) return Buffer.from(base64, 'base64');
  } catch {}
  return null;
}

// Hash (SHA-256, base64) da figurinha de banido — é assim que o bot
// reconhece a fig quando alguém manda ela de volta (o WhatsApp guarda
// o hash do arquivo em fileSha256). Se o dono registrar outra fig com
// !setfigban, o hash salvo em config.json vale no lugar deste.
let hashFigBanCache = null;
async function obterHashFigBan() {
  if (CONFIG.figBanHash) return CONFIG.figBanHash;
  if (hashFigBanCache) return hashFigBanCache;
  const figBan = await obterFigBan();
  if (!figBan) return null;
  hashFigBanCache = crypto.createHash('sha256').update(figBan).digest('base64');
  return hashFigBanCache;
}

// Função pura: a mensagem de figurinha é a fig de banido?
// fileSha256 vem como Buffer/Uint8Array do Baileys; se vier como
// string, compara direto.
function ehFigBan(stickerMsg, hashBase64) {
  if (!stickerMsg || !hashBase64) return false;
  const hash = stickerMsg.fileSha256;
  if (!hash) return false;
  const base64 = hash instanceof Uint8Array ? Buffer.from(hash).toString('base64') : String(hash);
  return base64 === hashBase64;
}

// ---------------------------------------------------------------------------
// Código de pareamento (sem QR Code) — opcional.
// Use: node index.js --codigo 5511999999999
// Ou: NUMERO_BOT=5511999999999 node index.js --codigo
// O número precisa ter DDI + DDD, só dígitos, ex.: 5511999999999.
// Sem --codigo, o bot mostra o painel e pergunta: 1 = QR, 2 = código.
// ---------------------------------------------------------------------------
function obterNumeroPareamento() {
  const numeroEnv = () =>
    String(process.env.NUMERO_BOT || process.env.PAIRING_NUMBER || '').replace(/\D/g, '');
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const a = String(args[i]);
    for (const prefixo of ['--codigo', '--pairing', '--code']) {
      if (a === prefixo) {
        // --codigo sem número na linha de comando: cai para NUMERO_BOT.
        const proximo = String(args[i + 1] || '').replace(/\D/g, '');
        return proximo || numeroEnv();
      }
      if (a.startsWith(prefixo + '=')) {
        const valor = a.slice(prefixo.length + 1).replace(/\D/g, '');
        return valor || numeroEnv();
      }
      // aceita também sem espaço nem =, ex.: --codigo5511999999999
      if (a.startsWith(prefixo) && a.length > prefixo.length) {
        const resto = a.slice(prefixo.length).replace(/\D/g, '');
        if (resto) return resto;
      }
    }
    // aceita número solto, ex.: node index.js 5511999999999
    if (/^\d{10,}$/.test(a)) return a;
  }
  return numeroEnv();
}
let NUMERO_PAREAMENTO = obterNumeroPareamento();
let USAR_CODIGO = NUMERO_PAREAMENTO.length >= 10;

// ---------------------------------------------------------------------------
// Painel inicial em RGB + menu 1 = QR, 2 = código
// ---------------------------------------------------------------------------
const RESET = '\x1b[0m';
function rgb(texto, r, g, b) {
  return `\x1b[38;2;${r};${g};${b}m${texto}${RESET}`;
}
function mostrarPainel() {
  console.clear();
  // Caixa estreita (28 colunas) para caber na tela do Termux sem quebrar.
  // Sem emoji e sem a linha Nazuna + Hutao, que quebrava o painel no celular.
  const borda = rgb('╔════════════════════════════╗', 255, 0, 127);
  const bordaFim = rgb('╚════════════════════════════╝', 255, 0, 127);
  const lateral = rgb('║', 255, 0, 127);
  // SANTS BOT em RGB, letra por letra
  const titulo =
    rgb('S', 255, 0, 85) + ' ' +
    rgb('A', 255, 127, 0) + ' ' +
    rgb('N', 255, 255, 0) + ' ' +
    rgb('T', 0, 255, 127) + ' ' +
    rgb('S', 0, 200, 255) + '   ' +
    rgb('B', 127, 0, 255) + ' ' +
    rgb('O', 255, 0, 255) + ' ' +
    rgb('T', 255, 0, 127);
  console.log(borda);
  console.log(`${lateral}                            ${lateral}`);
  // Título visível: "S A N T S   B O T" = 17 colunas.
  // 6 + 17 + 5 = 28 internos, igual às demais linhas da caixa.
  console.log(`${lateral}      ${titulo}     ${lateral}`);
  console.log(`${lateral}                            ${lateral}`);
  console.log(`${lateral}      Bot de WhatsApp       ${lateral}`);
  console.log(`${lateral}                            ${lateral}`);
  console.log(bordaFim);
  console.log('');
}

// Leitura de linhas com fila.
// rl.question() perde a segunda resposta quando as duas linhas
// chegam juntas (pipe / colar no Termux), porque a segunda linha
// é emitida antes da segunda pergunta ser registrada. Com fila,
// nenhuma linha se perde: cada 'line' vai para a fila ou para
// quem já está esperando por ela.
let INTERFACE_LEITURA = null;
let STDIN_FECHADO = false;
const FILA_LINHAS = [];
const FILA_ESPERA = [];
function obterInterfaceLeitura() {
  if (!INTERFACE_LEITURA) {
    INTERFACE_LEITURA = readline.createInterface({ input: process.stdin, output: process.stdout });
    INTERFACE_LEITURA.on('line', (linha) => {
      if (FILA_ESPERA.length > 0) FILA_ESPERA.shift()(linha);
      else FILA_LINHAS.push(linha);
    });
    // Se o stdin fechar (ex.: Ctrl+D), não trava no prompt: resolve
    // as esperas pendentes com '' e as próximas perguntas devolvem ''.
    INTERFACE_LEITURA.on('close', () => {
      STDIN_FECHADO = true;
      while (FILA_ESPERA.length > 0) FILA_ESPERA.shift()('');
    });
  }
  return INTERFACE_LEITURA;
}
function perguntar(texto) {
  obterInterfaceLeitura();
  process.stdout.write(texto);
  if (STDIN_FECHADO) return Promise.resolve('');
  if (FILA_LINHAS.length > 0) return Promise.resolve(FILA_LINHAS.shift());
  return new Promise((resolve) => FILA_ESPERA.push(resolve));
}

let MODO_ESCOLHIDO = false;
async function escolherModoConexao(jaRegistrado) {
  // Só pergunta uma vez por execução. Na reconexão automática, não pergunta de novo.
  if (MODO_ESCOLHIDO) return;
  MODO_ESCOLHIDO = true;
  // Se já veio --codigo na linha de comando, pula o menu.
  if (USAR_CODIGO) {
    mostrarPainel();
    return;
  }
  // Se já tem sessão salva, conecta direto sem perguntar.
  if (jaRegistrado) {
    mostrarPainel();
    console.log('✅ Sessão salva encontrada, conectando direto...\n');
    return;
  }
  mostrarPainel();
  console.log('Como você quer conectar?');
  console.log(`  ${rgb('[1]', 0, 255, 127)}  QR Code — escanear com o celular`);
  console.log(`  ${rgb('[2]', 0, 200, 255)}  Código — digitar o número e receber um código de 8 dígitos`);
  console.log('');
  let escolha = '';
  while (escolha !== '1' && escolha !== '2') {
    escolha = (await perguntar('Digite 1 ou 2: ')).trim();
    // stdin fechou (ex.: Ctrl+D): não trava — cai para o padrão QR.
    if (STDIN_FECHADO) {
      console.log('\nEntrada fechada, seguindo com QR Code.\n');
      escolha = '1';
      break;
    }
    if (escolha !== '1' && escolha !== '2') {
      console.log('Opção inválida, digite 1 para QR Code ou 2 para código.\n');
    }
  }
  if (escolha === '1') {
    USAR_CODIGO = false;
    console.log('\n📱 Você escolheu QR Code. O QR vai aparecer abaixo, escaneie rápido.\n');
    // Não fecha o readline aqui: fechar com o stdin já no fim faz o
    // Node sair antes de conectar. O bot roda para sempre mesmo,
    // e Ctrl+C continua funcionando para parar.
    return;
  }
  // Opção 2: pede o número
  let numero = '';
  while (numero.length < 10) {
    // stdin fechou no meio: não trava — volta para o QR Code.
    if (STDIN_FECHADO) {
      console.log('\nEntrada fechada, seguindo com QR Code.\n');
      USAR_CODIGO = false;
      return;
    }
    numero = (await perguntar('Digite o número do bot (só dígitos, com DDI + DDD, ex.: 5511999999999): ')).replace(/\D/g, '');
    if (numero.length < 10) {
      console.log('Número curto demais. Confira DDI + DDD + número, só dígitos.\n');
    }
  }
  NUMERO_PAREAMENTO = numero;
  USAR_CODIGO = true;
  console.log(`\n📱 Você escolheu código. Vou gerar o código para +${NUMERO_PAREAMENTO}...\n`);
  // Não fecha o readline aqui (ver comentário na opção 1).
}

// Cooldown do !roll: 30 segundos por pessoa (anti-spam do grupo).
const COOLDOWN_ROLL_MS = 30 * 1000;

// ---------------------------------------------------------------------------
// Regras do grupo — edite à vontade. O !regras mostra esta lista.
// ---------------------------------------------------------------------------
const REGRAS_DO_GRUPO = [
  '1️⃣ Respeite todo mundo — sem xingamento, preconceito ou briga.',
  '2️⃣ Sem spam, flood ou corrente.',
  '3️⃣ Sem conteúdo +18, gore ou pirataria.',
  '4️⃣ Figurinha é com !figurinha (ou só S) respondendo a imagem.',
  '5️⃣ Roll de waifu tem cooldown de 30 segundos por pessoa.',
  '6️⃣ Quem desrespeitar as regras pode levar kick dos admins.',
  '7️⃣ Divirtam-se! 👻',
];

// ---------------------------------------------------------------------------
// Lista local de waifus — sem API externa, sem chave.
// Raridades com peso no sorteio: Comum 50%, Rara 30%, Épica 15%, Lendária 5%.
// Adicione ou troque personagens aqui.
// ---------------------------------------------------------------------------
const WAIFUS = [
  // Comum
  { nome: 'Sakura Haruno', anime: 'Naruto', raridade: 'Comum' },
  { nome: 'Nami', anime: 'One Piece', raridade: 'Comum' },
  { nome: 'Hinata Hyuga', anime: 'Naruto', raridade: 'Comum' },
  { nome: 'Usagi Tsukino', anime: 'Sailor Moon', raridade: 'Comum' },
  { nome: 'Taiga Aisaka', anime: 'Toradora!', raridade: 'Comum' },
  // Rara
  { nome: 'Nezuko Kamado', anime: 'Demon Slayer', raridade: 'Rara' },
  { nome: 'Anya Forger', anime: 'Spy x Family', raridade: 'Rara' },
  { nome: 'Marin Kitagawa', anime: 'My Dress-Up Darling', raridade: 'Rara' },
  { nome: 'Asuna Yuuki', anime: 'Sword Art Online', raridade: 'Rara' },
  { nome: 'Ochaco Uraraka', anime: 'My Hero Academia', raridade: 'Rara' },
  // Épica
  { nome: 'Rem', anime: 'Re:Zero', raridade: 'Épica' },
  { nome: 'Zero Two', anime: 'Darling in the Franxx', raridade: 'Épica' },
  { nome: 'Megumin', anime: 'Konosuba', raridade: 'Épica' },
  { nome: 'Mikasa Ackerman', anime: 'Attack on Titan', raridade: 'Épica' },
  { nome: 'Yor Forger', anime: 'Spy x Family', raridade: 'Épica' },
  // Lendária
  { nome: 'Hatsune Miku', anime: 'Vocaloid', raridade: 'Lendária' },
  { nome: 'Violet Evergarden', anime: 'Violet Evergarden', raridade: 'Lendária' },
  { nome: 'Hu Tao', anime: 'Genshin Impact', raridade: 'Lendária' },
  { nome: 'Frieren', anime: 'Frieren', raridade: 'Lendária' },
  { nome: 'Saber', anime: 'Fate/stay night', raridade: 'Lendária' },
];

// Quiz de anime — perguntas locais, sem API.
const QUIZ = [
  {
    pergunta: 'Qual é o anime da Hatsune Miku?',
    opcoes: ['Naruto', 'Vocaloid', 'One Piece', 'Dragon Ball'],
    correta: 1,
  },
  {
    pergunta: 'Em Demon Slayer, qual é o nome da irmã do Tanjiro?',
    opcoes: ['Nezuko', 'Anya', 'Rem', 'Nami'],
    correta: 0,
  },
  {
    pergunta: 'Em Naruto, qual é o nome do sensei do time 7?',
    opcoes: ['Kakashi Hatake', 'Jiraiya', 'Might Guy', 'Iruka Umino'],
    correta: 0,
  },
  {
    pergunta: 'Em Genshin Impact, a Hu Tao é diretora de quê?',
    opcoes: ['Uma escola', 'Uma funerária', 'Um restaurante', 'Uma guilda'],
    correta: 1,
  },
  {
    pergunta: 'Qual anime tem a Anya Forger?',
    opcoes: ['Spy x Family', 'Re:Zero', 'Konosuba', 'Toradora!'],
    correta: 0,
  },
  {
    pergunta: 'Qual é o poder principal da Megumin, de Konosuba?',
    opcoes: ['Cura', 'Magia de explosão', 'Espada sagrada', 'Teletransporte'],
    correta: 1,
  },
  {
    pergunta: 'Em One Piece, quem é a navegadora do bando do Luffy?',
    opcoes: ['Nami', 'Robin', 'Hinata', 'Yor'],
    correta: 0,
  },
  {
    pergunta: 'Em Re:Zero, qual é o nome da empregada de cabelo azul?',
    opcoes: ['Ram', 'Rem', 'Emilia', 'Frieren'],
    correta: 1,
  },
];

// ---------------------------------------------------------------------------
// Armazenamento.
// - colecao: waifus que cada usuário já reivindicou — SALVA em waifus.json,
//   então sobrevive a reinícios do bot (é o dado que importa guardar).
// - rollAtual: último roll de cada conversa, esperando !claim (transitório:
//   se o bot reiniciar, o roll se perde — é só rodar !roll de novo).
// - ultimoRoll: quando cada usuário rolou pela última vez (cooldown).
// - quizAtual: pergunta ativa de cada conversa.
// - ultimoComandoPorUsuario / ultimoAvisoCooldown: cooldown do !cooldown.
// Estes últimos são só em memória e zeram ao reiniciar (sem problema).
// ---------------------------------------------------------------------------
/** Map<`${chatId}:${userId}`, { waifu, reivindicadaPor }> — por usuário,
 *  para o roll de uma pessoa não apagar o roll de outra no mesmo grupo. */
const rollAtual = new Map();
/** Map<userId, waifu[]> */
const colecao = new Map();
/** Map<userId, timestamp> */
const ultimoRoll = new Map();
/** Map<chatId, { pergunta, opcoes, correta }> */
const quizAtual = new Map();
// Cooldown por pessoa/grupo (!cooldown) — só em memória, zera ao reiniciar.
const ultimoComandoPorUsuario = new Map();
const ultimoAvisoCooldown = new Map();
// Conversa com IA: últimas mensagens por pessoa/conversa, só em memória.
// Não salva conversa em arquivo; ao reiniciar, a Sants esquece o assunto.
const historicoIA = new Map();
const nomesRecentes = new Map();
const nomesPorJid = new Map();
// Nomes aprendidos das mensagens (pushName) persistidos: sem isso o
// #atualizar zerava a memória e o #qc voltava a mostrar @número.
try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname, 'nomes.json'), 'utf8')))) if (k && v) nomesPorJid.set(k, String(v).slice(0, 60)); } catch {}
let salvarNomesTimer = null;
function salvarNomesQc() {
  if (salvarNomesTimer) return;
  salvarNomesTimer = setTimeout(() => {
    salvarNomesTimer = null;
    try { fs.writeFileSync(path.join(__dirname, 'nomes.json'), JSON.stringify(Object.fromEntries([...nomesPorJid.entries()].slice(-2000)))); } catch {}
  }, 5000);
}
const midiasViewOnce = new Map();
const mensagensGuardadas = new Map();
try { for (const [k,v] of Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname,'historico-ia.json'),'utf8')))) if (Date.now()-(v.atualizadoEm||0) < 3*24*60*60*1000) historicoIA.set(k,v); } catch {}
const ultimoMedidor = new Map();
const ultimoUsoIA = new Map();
const ultimoAvisoIASemChave = new Map();
// Aviso de grupo sem aluguel: no máximo 1 por minuto em cada grupo.
const ultimoAvisoAluguelGrupo = new Map();
// Um download de vídeo por conversa de cada vez (não travar o Termux).
const downloadsEmAndamento = new Set();

// Coleção de waifus persistida em arquivo (não vai para o GitHub).
const ARQUIVO_WAIFUS = path.join(__dirname, 'waifus.json');

/** Carrega a coleção salva (se existir); arquivo ausente ou corrompido = começa vazia. */
function carregarWaifus() {
  try {
    const dados = JSON.parse(fs.readFileSync(ARQUIVO_WAIFUS, 'utf8'));
    if (dados && typeof dados === 'object') {
      for (const [userId, lista] of Object.entries(dados)) {
        if (Array.isArray(lista)) colecao.set(userId, lista.filter((w) => w && w.nome));
      }
    }
  } catch {} // ainda não existe: começa vazia
}

/** Salva a coleção em waifus.json (escrita atômica via arquivo temporário). */
function salvarWaifus() {
  try {
    const tmp = `${ARQUIVO_WAIFUS}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(colecao), null, 2));
    fs.renameSync(tmp, ARQUIVO_WAIFUS);
    return true;
  } catch { return false; }
}

carregarWaifus();

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
function formatarUptime(ms) {
  const segundos = Math.floor(ms / 1000);
  const h = Math.floor(segundos / 3600);
  const m = Math.floor((segundos % 3600) / 60);
  const s = segundos % 60;
  return `${h}h ${m}m ${s}s`;
}

function emojiRaridade(raridade) {
  return { Comum: '⚪', Rara: '🔵', Épica: '🟣', Lendária: '🟡' }[raridade] || '✨';
}

/** Sorteia uma waifu com peso por raridade. */
function sortearWaifu() {
  const sorteio = Math.random();
  const raridade = sorteio < 0.5 ? 'Comum' : sorteio < 0.8 ? 'Rara' : sorteio < 0.95 ? 'Épica' : 'Lendária';
  const pool = WAIFUS.filter((w) => w.raridade === raridade);
  return pool[Math.floor(Math.random() * pool.length)];
}


/** Extrai o texto de uma mensagem (texto simples, legenda ou texto estendido). */
function extrairTexto(msg) {
  let m = msg.message || {};
  // Desembrulha marcação de status do grupo, status, efêmera e view-once:
  // o texto escondido nesses formatos também passa pelos filtros.
  for (let i = 0; i < 4; i++) {
    const dentro = m.groupStatusMentionMessage?.message || m.statusMentionMessage?.message
      || m.ephemeralMessage?.message || m.viewOnceMessage?.message || m.viewOnceMessageV2?.message;
    if (!dentro) break;
    m = dentro;
  }
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ''
  ).trim();
}

function contextoDaMensagem(msg) {
  const m = msg.message || {};
  return (
    m.extendedTextMessage?.contextInfo ||
    m.imageMessage?.contextInfo ||
    m.videoMessage?.contextInfo ||
    m.stickerMessage?.contextInfo ||
    null
  );
}

function mesmoJid(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const [usuarioA, servidorA] = String(a).split('@');
  const [usuarioB, servidorB] = String(b).split('@');
  return servidorA === servidorB && usuarioA.split(':')[0] === usuarioB.split(':')[0];
}

function textoDaMensagemCitada(msg) {
  const citada = contextoDaMensagem(msg)?.quotedMessage;
  if (!citada) return '';
  return (
    citada.conversation ||
    citada.extendedTextMessage?.text ||
    citada.imageMessage?.caption ||
    citada.videoMessage?.caption ||
    ''
  ).trim();
}

/**
 * Conversa com a IA já no papel da Sants. Guarda só as últimas mensagens
 * de cada pessoa naquela conversa, para ela lembrar do assunto sem salvar
 * conversa em arquivo.
 */

let cacheContagemComandos = null;
function contarComandosSants() {
  if (cacheContagemComandos) return cacheContagemComandos;
  const nomes = new Set();
  try {
    const fonte = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8');
    for (const m of fonte.matchAll(/comando === '([a-z0-9_-]+)'/g)) nomes.add(m[1]);
    for (const m of fonte.matchAll(/\[((?:'[a-z0-9_-]+',?\s*)+)\]\.includes\(comando\)/g)) {
      for (const n of m[1].matchAll(/'([a-z0-9_-]+)'/g)) nomes.add(n[1]);
    }
    const temas = fonte.match(/const TEMAS_FIG = \{([^}]+)\}/);
    if (temas) for (const n of temas[1].matchAll(/([a-z0-9_-]+):/g)) nomes.add(n[1]);
  } catch {}
  for (const n of [...Object.keys(MEDIDORES), ...Object.keys(ACOES), ...Object.keys(RANKS)]) nomes.delete(n);
  const principais = nomes.size;
  const medidores = Object.keys(MEDIDORES).length;
  const acoes = Object.keys(ACOES).length;
  const ranks = Object.keys(RANKS).length;
  cacheContagemComandos = { principais, medidores, acoes, ranks, total: principais + medidores + acoes + ranks };
  return cacheContagemComandos;
}

function sugerirComando(errado) {
  const nomes = new Set([...Object.keys(MEDIDORES), ...Object.keys(ACOES), ...Object.keys(RANKS)]);
  try { const fonte = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8');
    for (const m of fonte.matchAll(/comando === '([a-z0-9_-]+)'/g)) nomes.add(m[1]);
    for (const m of fonte.matchAll(/\[((?:'[a-z0-9_-]+',?\s*)+)\]\.includes\(comando\)/g)) for (const n of m[1].matchAll(/'([a-z0-9_-]+)'/g)) nomes.add(n[1]);
  } catch {}
  const dist = (a,b) => { const d=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]); for(let j=0;j<=b.length;j++)d[0][j]=j; for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)); return d[a.length][b.length]; };
  let melhor=null, menor=99;
  for (const n of nomes) { const dd=dist(errado,n); if (dd<menor){menor=dd;melhor=n;} }
  return menor <= Math.max(1, Math.floor(errado.length/3)) ? melhor : null;
}
function textoQuantosComandos(papel) {
  const c = contarComandosSants();
  const criados = Object.keys(CONFIG.comandosIA || {}).length;
  const quem = papel === 'dono' ? ', mestre' : '';
  return `👻 Eu tenho ${c.total} comandos com prefixo${quem}!\n${c.principais} principais e apelidos, ${c.medidores} medidores, ${c.acoes} ações com GIF e ${c.ranks} rankings.${criados ? `\nE mais ${criados} comando(s) criado(s) por IA.` : ''}\nFora os sem prefixo e os naturais, tipo “Sants fecha o grupo”.`;
}


function textoQuantosComandosMenu(textoUsuario, papel) {
  const t = String(textoUsuario || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const menus = [
    [/figurinha|fig/, 'Menu Figurinhas', () => textoMenuFigurinhas(CONFIG.dono, '!')],
    [/rpg|anomalia/, 'Menu Anomalia', () => textoMenuAnomalia('!', CONFIG.dono)],
    [/gold/, 'Menu Gold', () => textoMenuGold(CONFIG.dono, '!')],
    [/download|baixar/, 'Menu Download', () => textoMenuDownload(CONFIG.dono, '!')],
    [/aluguel/, 'Menu Aluguel', () => textoMenuAluguel(CONFIG.dono, '!')],
    [/brincadeira|diversao/, 'Menu Brincadeiras', () => textoMenuBrincadeiras(CONFIG.dono, '!')],
    [/utilidade|menuutil/, 'Menu Utilidades', () => textoMenuUtilidades(CONFIG.dono, '!')],
    [/adm|admin/, 'Menu Adm', () => textoMenuAdm(CONFIG.dono, '!')],
    [/dono/, 'Menu Dono', () => textoMenuDono(CONFIG.dono, '!')],
    [/principal/, 'Menu Principal', () => textoMenu(CONFIG.dono, '!')],
  ];
  const achado = menus.find(([re]) => re.test(t));
  if (!achado) return null;
  const [, nome, gerar] = achado;
  const texto = gerar();
  const nomes = new Set([...texto.matchAll(/!([a-z0-9_]+)/gi)].map((m) => m[1].toLowerCase()));
  for (const m of texto.matchAll(/⌁\s+(s|take|seradm|sermbro)\b/gi)) nomes.add(m[1].toLowerCase());
  const quem = papel === 'dono' ? ', mestre' : '';
  return `👻 O ${nome} tem ${nomes.size} comandos${quem}!`;
}


async function enviarVozSants(sock, chatId, msg, texto) {
  const gerado = await gerarAudioSants(String(texto).replace(/[👻🕯️🏮🌸🦋✨🌙💀🎙️]/g, '').slice(0, 300), { voz: 'Leda' });
  let audioFinal = gerado.audio;
  let mimeFinal = gerado.mimetype;
  try {
    const sufixoVoz = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    const tmpWav = path.join(__dirname, `.voz-sants-${sufixoVoz}.wav`);
    const tmpOgg = path.join(__dirname, `.voz-sants-${sufixoVoz}.ogg`);
    fs.writeFileSync(tmpWav, gerado.audio);
    await execFileAsync('ffmpeg', ['-y', '-i', tmpWav, '-c:a', 'libopus', '-b:a', '32k', tmpOgg], { timeout: 30000 });
    audioFinal = fs.readFileSync(tmpOgg);
    mimeFinal = 'audio/ogg; codecs=opus';
    fs.rmSync(tmpWav, { force: true }); fs.rmSync(tmpOgg, { force: true });
  } catch {}
  await sock.sendMessage(chatId, { audio: audioFinal, mimetype: mimeFinal, ptt: true }, { quoted: msg });
}

async function conversarComIA({ sock, msg, chatId, remetente, textoUsuario, nome, papel, ehGrupoMsg, responderAudio = false }) {
  const chave = ehGrupoMsg ? chatId : `${chatId}:${remetente}`;
  const agora = Date.now();
  // Dono/subdona são reconhecidos pelo número: mesmo trocando o nome
  // no WhatsApp, ela continua chamando pelo nome de sempre.
  const nomeFixoPapel = papel === 'dono' ? 'Haruki' : papel === 'subdona' ? (CONFIG.nomeSubdona || 'Neneca') : papel === 'irmao' ? 'Haru' : null;
  if (nomeFixoPapel) nome = nomeFixoPapel;
  // Irmão: conversa encerrada pelo tchau ou mensagem anterior ao tchau
  // é ignorada; tchau dele encerra na hora (cancela a fila atrasada) e
  // só sai um tchau curto dela, sem continuar a briga depois.
  let geracaoIrmao;
  if (papel === 'irmao') {
    const tsIrmao = timestampMensagemMs(msg);
    if (deveIgnorarMensagemIrmao(chatId, tsIrmao)) return false;
    if (ehTchauConversa(textoUsuario)) {
      encerrarConversaIrmao(chatId, Date.now(), tsIrmao || Date.now());
      await sock.sendMessage(chatId, { text: 'Tchau, irmãozinho! 👻' }, { quoted: msg }).catch(() => {});
      return true;
    }
    geracaoIrmao = estadoConversaIrmao(chatId).geracao;
  }
  if (agora - (ultimoUsoIA.get(chave) || 0) < 4000) return false;
  ultimoUsoIA.set(chave, agora);
  if (papel === 'irmao') {
    await new Promise((r) => setTimeout(r, 20000 + Math.random() * 20000));
    // Tchau/encerramento durante a espera: cancela esta resposta.
    if (!conversaIrmaoAtiva(chatId, geracaoIrmao)) return false;
  }
  if (/quantos? comandos?/i.test(textoUsuario)) {
    await sock.sendMessage(chatId, { text: textoQuantosComandosMenu(textoUsuario, papel) || textoQuantosComandos(papel) }, { quoted: msg }).catch(() => {});
    return true;
  }

  if (!iaConfigurada()) {
    if (agora - (ultimoAvisoIASemChave.get(chatId) || 0) > 10 * 60 * 1000) {
      ultimoAvisoIASemChave.set(chatId, agora);
      await sock.sendMessage(chatId, {
        text: '👻 Quero conversar, mas minha IA ainda não foi ligada pelo mestre. Os comandos continuam funcionando normalmente.',
      }, { quoted: msg }).catch(() => {});
    }
    return true;
  }


  // Dono/subdona conversando (texto ou áudio) podem mandar ela agir no grupo.
  if (ehGrupoMsg && (papel === 'dono' || papel === 'subdona')) {
    const tNat = textoUsuario.replace(/^\[A pessoa mandou um áudio dizendo: (.*)\]$/s, '$1').trim();
    const tMin = tNat.toLowerCase();
    const responderNat = async (textoResp, mentionsNat) => {
      if (responderAudio) { try { await enviarVozSants(sock, chatId, msg, textoResp); return; } catch {} }
      await sock.sendMessage(chatId, { text: textoResp, ...(mentionsNat?.length ? { mentions: mentionsNat } : {}) }, { quoted: msg }).catch(() => {});
    };
    const acharPorNome = (nomeBusca) => { const menc=(contextoDaMensagem(msg)?.mentionedJid||[]).filter(j=>j&&!String(j).includes(sock.user?.id?.split(':')[0]||'__')); if(menc.length) return menc[0];
      const mapa = nomesRecentes.get(chatId);
      if (!mapa) return null;
      const alvoNome = nomeBusca.trim().toLowerCase();
      for (const [n, jid] of mapa) if (n === alvoNome || n.startsWith(alvoNome)) return jid;
      return null;
    };
    let mNat;
    if ((mNat = tNat.match(/muda(?:r)? a descri[cç][aã]o (?:do grupo )?(?:para|pra) (.+)/i))) {
      try { await sock.groupUpdateDescription(chatId, mNat[1].trim()); await responderNat('Pronto! Mudei a descrição do grupo.'); }
      catch { await responderNat('Não consegui mudar a descrição. Preciso ser admin do grupo.'); }
      return true;
    }
    if (/s[oó] (?:os )?adms? (?:podem )?adicionar/.test(tMin)) {
      try { await sock.groupMemberAddMode(chatId, 'admin_add'); await responderNat('Pronto! Agora só os admins podem adicionar pessoas.'); }
      catch { await responderNat('Não consegui mudar isso. Preciso ser admin do grupo.'); }
      return true;
    }
    if (/todos (?:podem )?adicionar/.test(tMin)) {
      try { await sock.groupMemberAddMode(chatId, 'all_member_add'); await responderNat('Pronto! Agora todo mundo pode adicionar pessoas.'); }
      catch { await responderNat('Não consegui mudar isso. Preciso ser admin do grupo.'); }
      return true;
    }
    if (/s[oó] (?:os )?adms? (?:podem )?editar/.test(tMin)) {
      try { await sock.groupSettingUpdate(chatId, 'locked'); await responderNat('Pronto! Agora só os admins editam as informações do grupo.'); }
      catch { await responderNat('Não consegui mudar isso. Preciso ser admin do grupo.'); }
      return true;
    }
    if (/que horas (?:voc[eê] )?(?:fecha|fechar|abre|abrir)/.test(tMin)) {
      const gNat = configGrupo(chatId);
      await responderNat(gNat.fecharEm || gNat.abrirEm
        ? `Eu fecho o grupo às ${gNat.fecharEm || 'sem horário'} e abro às ${gNat.abrirEm || 'sem horário'}, todo dia.`
        : 'Não tenho horário programado pra fechar ou abrir esse grupo ainda.');
      return true;
    }
    if ((mNat = tNat.match(/(?:(?:para|pare|(?:pd|pode)\s+parar|deixa\s+de|n[aã]o\s+precisa\s+mais)\s+(?:de\s+)?(?:ficar\s+de\s+olho|ficar\s+vigiando|vigiar|vigiando)|(?:pd|pode)\s+parar\s+de\s+olhar)\b(.*)/iu))) {
      const restoPararVig = mNat[1] || '';
      const nomePararVig = (restoPararVig.replace(/@\d+/g, ' ').match(/@?[\p{L}][\p{L}\p{N}_-]*/gu) || [])
        .map((t) => t.replace(/^@/, ''))
        .filter((t) => !/^(no|na|em|o|a|ele|ela|nele|nela|dele|dela|sants|por|favor|agora|ai|aí)$/i.test(t))
        .pop() || '';
      const mencoesPararVig = (contextoDaMensagem(msg)?.mentionedJid || [])
        .filter((j) => j && !String(j).includes(sock.user?.id?.split(':')[0] || '__'));
      const gNat = configGrupo(chatId);
      gNat.vigiar = gNat.vigiar || {};
      const quemMandaPararVig = papel === 'dono' ? ', mestre' : ', chefinha';
      if (!nomePararVig && !mencoesPararVig.length) {
        const qtdVigias = Object.keys(gNat.vigiar).length;
        if (!qtdVigias) { await responderNat(`👻🏮 Não tô de olho em ninguém aqui${quemMandaPararVig}.`); return true; }
        gNat.vigiar = {};
        salvarConfig();
        await responderNat(`👻🏮 Pronto${quemMandaPararVig}! Apaguei a lanterninha da vigia: parei de ficar de olho${qtdVigias > 1 ? ` nas ${qtdVigias} pessoas vigiadas` : ''}.`);
        return true;
      }
      const alvoPararVig = acharPorNome(nomePararVig || '__sem_nome__');
      if (!alvoPararVig) { await responderNat(`Não sei quem é ${nomePararVig || 'essa pessoa'} ainda. Marca a pessoa pra mim que eu paro de ficar de olho. 👻`); return true; }
      // Casa LID <-> telefone: a vigia pode estar guardada numa forma
      // e a marcação vir na outra.
      let chavesPararVig = Object.keys(gNat.vigiar).filter((id) => mesmoJid(id, alvoPararVig));
      if (!chavesPararVig.length) {
        const pnAlvoPararVig = await pnDeJid(sock, alvoPararVig).catch(() => null);
        if (pnAlvoPararVig) chavesPararVig = Object.keys(gNat.vigiar).filter((id) => mesmoJid(id, pnAlvoPararVig));
      }
      if (!chavesPararVig.length) {
        for (const id of Object.keys(gNat.vigiar)) {
          const pnIdPararVig = await pnDeJid(sock, id).catch(() => null);
          if (pnIdPararVig && mesmoJid(pnIdPararVig, alvoPararVig)) chavesPararVig.push(id);
        }
      }
      if (!chavesPararVig.length) { await responderNat(`👻🏮 Eu nem tava de olho em @${alvoPararVig.split('@')[0]}${quemMandaPararVig}.`, [alvoPararVig]); return true; }
      for (const id of chavesPararVig) delete gNat.vigiar[id];
      salvarConfig();
      await responderNat(`👻🏮 Pronto${quemMandaPararVig}! Parei de ficar de olho em @${alvoPararVig.split('@')[0]}. Lanterninha da vigia apagada pra ele.`, [alvoPararVig]);
      return true;
    }
    if ((mNat = tNat.match(/(?:fica\s+de\s+olho|fica\s+vigiando|vigia(?:r)?|olha)\b(.*?)\bse\s+(?:ele\s+|ela\s+)?xing\w*\b.*?\b(banir|bane|ban|mutar|muta|silenciar)\b/iu))) {
      const nomeVig = (mNat[1].replace(/@\d+/g, ' ').match(/@?[\p{L}][\p{L}\p{N}_-]*/gu) || [])
        .map((t) => t.replace(/^@/, ''))
        .filter((t) => !/^(no|na|em|o|a|ele|ela|sants)$/i.test(t))
        .pop() || '';
      const alvoVig = acharPorNome(nomeVig || '__sem_nome__');
      if (!alvoVig) { await responderNat(`Não sei quem é ${nomeVig || 'essa pessoa'} ainda. Marca a pessoa pra mim que eu fico de olho. 👻`); return true; }
      const acaoVigNat = /^ban/i.test(mNat[2]) ? 'banir' : 'mutar';
      const gNat = configGrupo(chatId);
      gNat.vigiar = gNat.vigiar || {};
      gNat.vigiar[alvoVig] = acaoVigNat;
      salvarConfig();
      const quemMandaVig = papel === 'dono' ? ', mestre' : ', chefinha';
      await responderNat(`👻🏮 Pode deixar${quemMandaVig}! Lanterninha acesa e olho aberto em @${alvoVig.split('@')[0]}: se xingar, eu ${acaoVigNat === 'banir' ? 'bano' : 'muto'} na hora.`, [alvoVig]);
      return true;
    }
    if ((mNat = tNat.match(/(?:o |a )?@?([\p{L}]+) t[aá] (?:muito )?chato.*(?:pode )?(banir|mutar)/iu))) {
      const alvoChato = acharPorNome(mNat[1]);
      if (!alvoChato) { await responderNat(`Não sei quem é ${mNat[1]} ainda. Marca a pessoa pra mim.`); return true; }
      const gNat = configGrupo(chatId);
      if (!gNat.mutes.includes(alvoChato)) gNat.mutes.push(alvoChato);
      // Vigia do mute: se continuar mandando mensagem (5 em 5 min), bane.
      gNat.muteChato = gNat.muteChato || {};
      gNat.muteChato[alvoChato] = { desde: Date.now(), tentativas: [] };
      salvarConfig();
      await responderNat(`Ele tava chato mesmo! Mutei ele pra se acalmar. Se mandar 5 mensagens em 5 minutos, eu bano de verdade. 👻🏮`);
      return true;
    }

    if ((mNat = tNat.match(/(?:muda(?:r)?|troca(?:r)?|altera(?:r)?) (?:o )?nome do grupo (?:para|pra) (.+)/i))) {
      try { await sock.groupUpdateSubject(chatId, mNat[1].trim()); await responderNat('Pronto! Mudei o nome do grupo.'); }
      catch { await responderNat('Não consegui mudar o nome. Preciso ser admin do grupo.'); }
      return true;
    }
    if (/manda (?:o )?link do grupo|link de convite/.test(tMin)) {
      try { const codigo = await sock.groupInviteCode(chatId); await responderNat(`Aqui está o link do grupo: https://chat.whatsapp.com/${codigo}`); }
      catch { await responderNat('Não consegui pegar o link. Preciso ser admin do grupo.'); }
      return true;
    }
    if (/quantos membros|quantas pessoas tem/.test(tMin)) {
      try { const meta = await sock.groupMetadata(chatId); await responderNat(`Esse grupo tem ${meta.participants.length} membros.`); }
      catch { await responderNat('Não consegui contar os membros agora.'); }
      return true;
    }
    if (/quem s[aã]o os adms|quem [eé] adm/.test(tMin)) {
      try { const meta = await sock.groupMetadata(chatId); const adms = meta.participants.filter((p) => p.admin); await sock.sendMessage(chatId, { text: `Os admins são ${adms.length}: ${adms.map((p) => '@' + (p.phoneNumber || p.id).split('@')[0]).join(', ')}`, mentions: adms.map((p) => p.phoneNumber || p.id) }, { quoted: msg }); }
      catch { await responderNat('Não consegui ver os admins agora.'); }
      return true;
    }
    if ((mNat = tNat.match(/^(?:sants[, ]*)?(desmuta|promove|rebaixa|adverte) (?:o |a )?([\p{L}]+)/iu))) {
      const alvoMais = acharPorNome(mNat[2]);
      if (!alvoMais) { await responderNat(`Não sei quem é ${mNat[2]} ainda. Marca a pessoa pra mim.`); return true; }
      const gNat = configGrupo(chatId);
      if (/desmuta/i.test(mNat[1])) { gNat.mutes = gNat.mutes.filter((id) => id !== alvoMais); if (gNat.muteChato) delete gNat.muteChato[alvoMais]; salvarConfig(); await responderNat(`Pronto! Desmutei o ${mNat[2]}.`); }
      else if (/adverte/i.test(mNat[1])) { const totalNat = await registrarAdvertenciaCompartilhada(sock, gNat, alvoMais); salvarConfig(); await responderNat(`Adverti o ${mNat[2]}. Ele está com ${totalNat} advertência(s).`); }
      else {
        try { await sock.groupParticipantsUpdate(chatId, [alvoMais], /promove/i.test(mNat[1]) ? 'promote' : 'demote'); await responderNat(/promove/i.test(mNat[1]) ? `Pronto! Promovi o ${mNat[2]} a admin.` : `Pronto! Rebaixei o ${mNat[2]}.`); }
        catch { await responderNat('Não consegui. Preciso ser admin do grupo.'); }
      }
      return true;
    }
    if ((mNat = tMin.match(/(liga|desliga|ativa|desativa) (?:o |a |os |as )?(.+)/))) {
      const mapaToggle = {
        'anti link': 'antilink', 'antilink': 'antilink', 'anti link 2': 'antilink2', 'anti link grupo': 'antilinkgp',
        'anti spam': 'antispam', 'antispam': 'antispam', 'anti fake': 'antifake', 'antifake': 'antifake',
        'anti trava': 'antitrava', 'anti roubo': 'antiroubo', 'anti delete': 'antidelete', 'anti apagada': 'antidelete',
        'anti video': 'antivideo', 'anti vídeo': 'antivideo', 'anti imagem': 'antiimg', 'anti foto': 'antiimg',
        'anti audio': 'antiaudio', 'anti áudio': 'antiaudio', 'anti documento': 'antidoc', 'anti contato': 'antictt',
        'anti figurinha': 'antisticker', 'anti sticker': 'antisticker', 'anti catalogo': 'anticatalogo', 'anti catálogo': 'anticatalogo',
        'anti localizacao': 'antiloc', 'anti localização': 'antiloc', 'anti status': 'antistatus',
        'anti palavrão': 'antipalavrao', 'anti xingamento': 'antipalavrao', 'anti fantasma': 'antifantasma',
        'anti pay': 'antipay', 'anti pagamento': 'antipay',
        'bem vindo': 'welcome', 'boas vindas': 'welcome', 'welcome': 'welcome',
        'saida': 'despedida', 'saída': 'despedida', 'despedida': 'despedida',
        'so adm': 'soAdm', 'só adm': 'soAdm', 'soadm': 'soAdm', 'só adms': 'soAdm',
        'ia': 'ia', 'brincadeiras': 'brincadeiras', 'figurinha automatica': 'autofigu',
      };
      const pedidoToggle = mNat[2].trim().replace(/[.!?]$/, '');
      const ligarToggle = /liga|ativa/.test(mNat[1]) && !/desliga|desativa/.test(mNat[1]);
      const gNat = configGrupo(chatId);
      if (/apresentar|apresenta[cç][aã]o/.test(pedidoToggle)) {
        gNat.welcome = ligarToggle;
        if (ligarToggle) gNat.welcomeTexto = '👻 Bem-vindo(a), @user! Se apresenta pra gente: manda sua foto, seu nome, idade e cidade! 🏮';
        salvarConfig();
        await responderNat(ligarToggle ? 'Pronto! Quando alguém entrar, eu peço pra se apresentar com foto, nome, idade e cidade.' : 'Pronto! Desliguei a apresentação de quem entra.');
        return true;
      }
      const chaveToggle = mapaToggle[pedidoToggle];
      if (chaveToggle) {
        gNat[chaveToggle] = ligarToggle;
        salvarConfig();
        await responderNat(`Pronto! ${ligarToggle ? 'Liguei' : 'Desliguei'} o ${pedidoToggle}.`);
        return true;
      }
    }
    if ((mNat = tNat.match(/^(?:sants[, ]*)?(muta|silencia|bane|expulsa) (?:o |a )?([\p{L}]+)/iu))) {
      const alvoDir = acharPorNome(mNat[2]);
      if (!alvoDir) { await responderNat(`Não sei quem é ${mNat[2]} ainda. Marca a pessoa pra mim.`); return true; }
      if (/bane|expulsa/i.test(mNat[1])) {
        try { await sock.groupParticipantsUpdate(chatId, [alvoDir], 'remove'); await responderNat(`Pronto! Bani o ${mNat[2]}.`); }
        catch { await responderNat('Não consegui banir. Preciso ser admin do grupo.'); }
      } else {
        const gNat = configGrupo(chatId);
        if (!gNat.mutes.includes(alvoDir)) { gNat.mutes.push(alvoDir); salvarConfig(); }
        await responderNat(`Pronto! Mutei o ${mNat[2]}.`);
      }
      return true;
    }
  }

  const entradaAnterior = historicoIA.get(chave);
  const historico = entradaAnterior && agora - entradaAnterior.atualizadoEm < 3 * 24 * 60 * 60 * 1000
    ? entradaAnterior.mensagens
    : [];

  try {
    await sock.sendPresenceUpdate?.('composing', chatId).catch(() => {});
    const med = ultimoMedidor.get(chatId);
    const falaDoMedidor = /%|medidor|porcentagem|resultado/i.test(textoUsuario);
    const citadaCtx = contextoDaMensagem(msg)?.quotedMessage || {};
    const textoCitadaCtx = citadaCtx.conversation || citadaCtx.extendedTextMessage?.text || citadaCtx.imageMessage?.caption || '';
    const chaveJogoCtx = `${chatId}:${remetente}`;
    let contextoJogo = '';
    if (/ANOMALIA DETECTADA|LABIRINTO|HALLOWEEN|CEMITÉRIO|FLORESTA SOMBRIA|DESCOBERTA MACABRA|EFEITO CURSED/i.test(textoCitadaCtx) || enigmasPendentes.has(chaveJogoCtx) || escolhasPendentes.has(chaveJogoCtx) || maldicoesAtivas.has(chaveJogoCtx)) {
      contextoJogo = `[Contexto de jogo: a pessoa está reagindo à ANOMALIA que você acabou de gerar pra ela no comando #anomalia (acontecimento de terror/enigma/labirinto de escolhas/efeito cursed). A mensagem citada é: "${String(textoCitadaCtx).slice(0, 300)}". Reaja como a Sants que criou a anomalia: zoa, assusta de brincadeira, comenta o que aconteceu no jogo. NÃO pergunte o que o mestre ou o Haru fizeram, NÃO finja que não sabe do que ela tá falando.]\n`;
    } else if (/AKINATOR|Pergunta \d+|palpite/i.test(textoCitadaCtx) || jogosAkinator.has(chaveJogoCtx)) {
      contextoJogo = `[Contexto de jogo: a pessoa está no meio do jogo Akinator com você (você adivinhando o personagem dela). A mensagem citada é: "${String(textoCitadaCtx).slice(0, 300)}". Reaja dentro do jogo, sem esquecer dele.]\n`;
    } else if (textoCitadaCtx) {
      // Citação genérica: a pessoa marcou uma mensagem (quase sempre da
      // Sants) e reagiu a ela. Sem isso a IA não sabe do que ela tá
      // falando e responde "nada com nada".
      const participanteCitada = contextoDaMensagem(msg)?.participant;
      const citadaEhMinha = participanteCitada && [sock.user?.id, sock.user?.lid].filter(Boolean).some((idBot) => mesmoJid(participanteCitada, idBot));
      const quemCitada = citadaEhMinha ? 'mensagem SUA (da Sants)'
        : participanteCitada ? `mensagem de ${nomesPorJid.get(participanteCitada) || `@${String(participanteCitada).split('@')[0]}`}`
        : 'mensagem';
      contextoJogo = `[A pessoa está respondendo à ${quemCitada}: "${String(textoCitadaCtx).slice(0, 300)}". Responda sobre isso — não finja que não sabe do que ela tá falando. Se ela só reagiu (kkkk, "sério?", "não entendi", emoji), reaja ao conteúdo da mensagem citada.]\n`;
    }
    const textoComContexto = contextoJogo + (med && falaDoMedidor && agora - med.quando < 10 * 60 * 1000
      ? `[Contexto: você acabou de medir OUTRA PESSOA, @${med.alvo.split('@')[0]}, no Medidor ${med.nome}: o resultado foi ${med.pct}% PARA ESSA PESSOA, não para você. A porcentagem é dela, nunca sua. Se ela reagir tipo "só ${med.pct}%?", está falando do resultado dela. Responda zoando ou consolando ela pelo resultado dela, sem dizer que a porcentagem é sua.]\n${textoUsuario}`
      : textoUsuario);
    // Contexto de quem fala / pra quem a frase foi: a marcação some do
    // texto limpo, então recoloca aqui — senão ela toma pra si frase
    // marcada pra outra pessoa e chama membro comum de chefinha.
    const idsBotCtx = [sock.user?.id, sock.user?.lid].filter(Boolean);
    const marcadosOutros = [...new Set((contextoDaMensagem(msg)?.mentionedJid
      || msg.message?.audioMessage?.contextInfo?.mentionedJid || [])
      .filter((jid) => jid && !idsBotCtx.some((id) => mesmoJid(jid, id)) && !mesmoJid(jid, remetente)))];
    const rotuloMarcado = (jid) => ehDono(jid) || jid === CONFIG.donoLid
      ? 'Haruki, o mestre'
      : ehSubdono(jid) || (CONFIG.subdonosLid || []).includes(jid)
        ? 'Neneca, a subdona'
        : ehIrmao(jid)
          ? 'Haru, meu irmão'
        : `@${String(jid).split('@')[0]}`;
    const contextoFalante = papel === 'dono'
      ? `[Quem está falando agora é ${nome || 'Haruki'}, o dono/mestre. "Mestre" é só ele.]`
      : papel === 'subdona'
        ? `[Quem está falando agora é ${nome || 'Neneca'}, a subdona. Só ela pode ser chamada de chefinha/diva/subdona.]`
        : papel === 'irmao'
          ? `[Quem está falando agora é o Haru, seu irmão masculino. Vocês são irmãos de verdade: brigam, se ajudam, fazem travessuras e trabalham juntos — ele vigia o grupo e você decide as punições. Seja a Sants de sempre com ele, carinhosa e travessa, podendo zoar de leve como irmã. Nunca chame ele de mestre nem de chefinha: mestre é só o Haruki e chefinha é só a Neneca.]`
        : `[Quem está falando agora é ${nome || 'alguém'}, membro comum — NÃO é o dono nem a subdona. Nunca chame essa pessoa de chefinha, diva, subdona, rainha, princesa, patroa, majestade, poderosa nem mestre: chefinha/diva é só a Neneca, a subdona, e mestre é só o Haruki. Se no histórico você chamou essa pessoa assim, foi erro seu: não repita.]`;
    const contextoMarcados = marcadosOutros.length
      ? `\n[Na mensagem, ${nome || 'quem falou'} marcou ${marcadosOutros.map(rotuloMarcado).join(', ')}. A frase é pra essa pessoa marcada, NÃO pra você, Sants: o "você/teu/pra você" da frase é a pessoa marcada. Não tome a frase pra si nem responda como se fosse a destinatária (nada de responder carinho/romance como se fosse com você); se for reagir, reaja de fora, comentando a frase entre eles. Só se coloque como destinatária se chamarem você pelo nome ou fizerem uma pergunta direta pra você.]`
      : '';
    const resposta = await responderComIA({
      texto: `${contextoFalante}${contextoMarcados}\n[Responda para quem está falando agora, não para quem falou antes.]\n${textoComContexto}`,
      historico,
      nome,
      papel,
      prefixo: PREFIXO,
      ehGrupo: ehGrupoMsg,
      nomeSubdona: CONFIG.nomeSubdona || '',
    });
    // Tchau pode ter chegado durante a geração da IA: não envia atrasado.
    if (papel === 'irmao' && !conversaIrmaoAtiva(chatId, geracaoIrmao)) return false;
    const querAudio = responderAudio || /manda (um )?áudio|fala em áudio|responde em áudio|quero ouvir sua voz/i.test(textoUsuario);
    if (querAudio) {
      let vozEnviada = false;
      let erroVoz = null;
      for (let tentativa = 0; tentativa < 3 && !vozEnviada; tentativa++) {
        try { await enviarVozSants(sock, chatId, msg, resposta.texto); vozEnviada = true; }
        catch (e) { erroVoz = e; if (String(e?.message || e).includes('429')) break; }
      }
      if (!vozEnviada) {
        console.error('Erro na voz da Sants:', erroVoz?.message || erroVoz);
        await sock.sendMessage(chatId, { text: resposta.texto + '\n\n(voz falhou: ' + String(erroVoz?.message || 'erro').slice(0, 120) + ')' }, { quoted: msg }).catch(() => {});
      }
    } else {
      await sock.sendMessage(chatId, { text: resposta.texto }, { quoted: msg });
    }
    // Ela mesma deu tchau: encerra e cancela qualquer outra pendente.
    if (papel === 'irmao' && ehTchauConversa(resposta.texto)) {
      encerrarConversaIrmao(chatId);
    }
    if (falaDoMedidor) ultimoMedidor.delete(chatId);
    historicoIA.set(chave, {
      atualizadoEm: Date.now(),
      mensagens: [
        ...historico,
        { role: 'user', content: ehGrupoMsg ? `${nome || 'alguém'}: ${textoUsuario}` : textoUsuario },
        { role: 'assistant', content: resposta.texto },
      ].slice(-30),
    });
    if (historicoIA.size > 200) {
      const maisAntiga = [...historicoIA.entries()].sort((a, b) => a[1].atualizadoEm - b[1].atualizadoEm)[0]?.[0];
      if (maisAntiga) historicoIA.delete(maisAntiga);
    }
    try { fs.writeFileSync(path.join(__dirname,'historico-ia.json'), JSON.stringify(Object.fromEntries([...historicoIA].filter(([,v])=>Date.now()-(v.atualizadoEm||0)<3*24*60*60*1000)))); } catch {}
    if (false) {
    }
  } catch (erro) {
    console.error('Erro na IA da Sants:', erro.message);
    const frases = [
      '👻 Minha cabecinha de fantasma travou agora. Tenta de novo daqui a pouquinho?',
      '🕯️ A lanterna piscou e eu perdi o fio da conversa. Manda de novo?',
      '👻 Deu um nó no meu pensamento agora. Tenta outra vez?',
    ];
    if (papel !== 'irmao' || conversaIrmaoAtiva(chatId, geracaoIrmao)) {
      await sock.sendMessage(chatId, {
        text: frases[Math.floor(Math.random() * frases.length)],
      }, { quoted: msg }).catch(() => {});
    }
  } finally {
    await sock.sendPresenceUpdate?.('paused', chatId).catch(() => {});
  }
  return true;
}

/**
 * Interpreta o texto como comando: com prefixo (!) ou sem prefixo
 * (D, S, take, ban...). Devolve { comando, args, partes } ou null
 * quando não é um comando — nesse caso o bot ignora a mensagem
 * em silêncio, sem responder "comando desconhecido" no meio da conversa.
 */
function interpretarComando(texto) {
  if (!texto) return null;
  const prefixoUsado = texto.startsWith(PREFIXO) ? PREFIXO : (Array.isArray(CONFIG.multiprefix) ? CONFIG.multiprefix.find((pf) => texto.startsWith(pf)) : null);
  if (prefixoUsado) {
    const partes = texto.slice(prefixoUsado.length).trim().split(/\s+/);
    const comando = (partes[0] || '').toLowerCase();
    if (!comando) return null;
    return { comando, args: partes.slice(1), partes };
  }
  const buscaMusica = pedidoMusicaNatural(texto, PREFIXO);
  if (buscaMusica) {
    const argsMusica = buscaMusica.split(/\s+/);
    return { comando: 'play', args: argsMusica, partes: ['play', ...argsMusica] };
  }
  const chamouSantsNatural = /^(@\d+|sants\b)/i.test(texto.trim());
  const natural = texto.trim().toLowerCase().replace(/^@\d+\s*/, '').replace(/^sants[,!]?\s+/, '');
  {
    const mHorario = natural.match(/^(fecha|feche|fechar|abre|abrir) (o )?(grupo|gp)\b.*?(\d{1,2})(?::(\d{2})|h(\d{2})?)?\s*(?:horas?\s*)?(da noite|da manh[aã]|da tarde|h|horas?)?/);
    if (chamouSantsNatural && mHorario && (mHorario[5] || mHorario[6] || mHorario[7])) {
      let hora = Number(mHorario[4]);
      const minuto = Number(mHorario[5] || mHorario[6] || 0);
      const periodo = mHorario[7] || '';
      if (periodo.includes('noite') && hora === 12) hora = 0; else if ((periodo.includes('noite') || periodo.includes('tarde')) && hora < 12) hora += 12;
      if (hora <= 23 && minuto <= 59) {
        const fecharEmNatural = mHorario[1].startsWith('fech');
        return { comando: 'tempo-pg', args: [fecharEmNatural ? 'fechar' : 'abrir', `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`], partes: [], natural: true };
      }
    }
  }
  const mapaNatural = [
    [/^(fecha|fechar)( o)? (grupo|gp)\b/, 'fechargp'],
    [/^(abre|abrir)( o)? (grupo|gp)\b/, 'abrirgp'],
    [/^(rebaixa|rebaixar)\b/, 'rebaixar'],
    [/^(promove|promover)\b/, 'promover'],
    [/^(remova|remove|remover|expulsa|expulsar|bane|banir)\b/, 'kick'],
    [/^(esse|essa) (e|é) (o|a)? ?(dono|dona) do grupo\b/, 'donogrupo'],
  ];
  for (const [re, cmd] of mapaNatural) if (chamouSantsNatural && re.test(natural)) return { comando: cmd, args: [], partes: [cmd], natural: true };
  const textoMin = texto.trim().toLowerCase();
  for (const [frase, mapeado] of Object.entries(FRASES_SEM_PREFIXO)) {
    if (textoMin === frase || textoMin.startsWith(frase + ' ')) {
      return { comando: mapeado, args: [], partes: [mapeado] };
    }
  }
  const palavras = texto.trim().split(/\s+/);
  const chave = (palavras[0] || '').toLowerCase();
  const mapeado = COMANDOS_SEM_PREFIXO[chave];
  if (!mapeado) return null;
  // 's', 'd' e 'del' só valem sozinhos — "s hoje" é conversa, não comando.
  if ((chave === 's' || chave === 'd' || chave === 'del') && palavras.length > 1) return null;
  const args = palavras.slice(1);
  return { comando: mapeado, args, partes: [mapeado, ...args] };
}

function ehGrupo(chatId) {
  return chatId.endsWith('@g.us');
}

// Brincadeiras ativas? No privado sempre sim; no grupo, conforme
// o !brincadeiras on/off do grupo.
function brincadeirasAtivas(chatId) {
  if (!ehGrupo(chatId)) return true;
  return configGrupo(chatId).brincadeiras !== false;
}

/** Retorna os participantes de um grupo (ou [] se falhar). */
async function participantesDoGrupo(sock, chatId) {
  try {
    const meta = await sock.groupMetadata(chatId);
    return meta.participants || [];
  } catch {
    return [];
  }
}

function ehAdmin(participantes, userId) {
  const p = participantes.find((x) => x.id === userId);
  return !!(p && (p.admin === 'admin' || p.admin === 'superadmin'));
}

/**
 * Converte um buffer de imagem para webp 512x512 (formato de figurinha).
 * Tenta sharp primeiro; se não estiver instalado, tenta ffmpeg (que já
 * vem no Termux). Devolve null se nenhum dos dois funcionar — o handler
 * do !figurinha responde um erro claro nesse caso, sem quebrar o bot.
 */




function textoChoices(ch, texto) {
  return String(texto || '').replace(/\{mortes\}/g, String((ch.mortes || 0) + (ch.memoriaParanoia ? ch.memoriaParanoia.mortes : 0))).replace(/\{nome\}/g, ch.nomeJogador || 'jogador');
}

// A fase seguinte reage à última escolha: item na mão, companheiro ferido/morto, erro pesando, mente quebrando.
function ecoEscolha(ch) {
  if (!ch || !ch.ultimaEscolha) return '';
  const u = ch.ultimaEscolha;
  const nomeComp = String(ch.companheiro || '').split(',')[0];
  const linhas = [];
  if (u.item) linhas.push(`🎒 Você ainda segura ${u.item} na mão. Isso pode mudar tudo agora.`);
  if (u.acertou) linhas.push('✨ Sua última decisão foi certa — o caminho à frente parece um pouco menos hostil.');
  else linhas.push('🌑 O erro da sua última decisão ainda pesa nos seus ombros.');
  if (ch.vidaCompanheiro <= 0) linhas.push('🪦 Você está sozinho agora. O silêncio onde seu companheiro ficava é pior que qualquer monstro.');
  else if (ch.vidaCompanheiro === 1) linhas.push(`${nomeComp} manca ao seu lado, segurando o ferimento. Ele não vai aguentar muito mais erro.`);
  if (ch.ferimentos && ch.ferimentos.length) linhas.push('🩸 Seus ferimentos latejam a cada passo, lembrando o que a última escolha custou.');
  if (ch.sanidade <= 30) linhas.push('😵 As vozes não calaram. Você já não sabe se o que vê à frente é real.');
  if (!linhas.length) return '';
  return `\n\n${linhas.slice(0, 3).join('\n')}`;
}
// O companheiro tem opinião própria: sugere uma opção (às vezes erra), avisa do perigo e reage.
function opiniaoCompanheiro(ch) {
  if (!ch || !ch.companheiro || ch.vidaCompanheiro <= 0 || ch.trocouPersonagem) return '';
  const nome = String(ch.companheiro).split(',')[0];
  const correta = ch.pesos ? Number(ch.pesos[ch.fase]) : 1;
  const sugereCerta = Math.random() < 0.6;
  const sugestao = sugereCerta ? correta : (1 + Math.floor(Math.random() * 4));
  const falas = [
    `💬 ${nome}: "Eu iria na ${sugestao}. Confia em mim... ou não."`,
    `💬 ${nome}: "Não sei não... esse lugar tá errado. Eu escolheria a ${sugestao}."`,
    `💬 ${nome}: "Se fosse eu, ia de ${sugestao}. Mas a escolha é sua."`,
    `💬 ${nome}: "Tô com um pressentimento ruim. A ${sugestao} parece menos pior."`,
    `💬 ${nome}: "Escolhe logo! Eu tô com medo e você aí parado..."`,
  ];
  return `\n\n${falas[Math.floor(Math.random() * falas.length)]}`;
}
function molduraChoices(historia, faseNum, texto, opcoes, extra = '') {
  // fases curtas: só 2 estrofes por fase
  const partesTexto = String(texto || '').split(/\n\n+/).filter(Boolean);
  texto = partesTexto.slice(0, 2).join('\n\n');
  const barra = '🏮'.repeat(Math.ceil(faseNum / 2)) + '🌑'.repeat(8 - Math.ceil(faseNum / 2));
  return `╭━━━ 🏮 *CHOICES* 🏮 ━━━╮\n┃ ${historia}\n┃ 🌑 *Fase ${faseNum}/15*  ${barra}\n╰━━━━━━━━━━━━━━━━╯\n\n${texto}${extra}\n\n╭─ 🌑 *O que você faz?*\n${opcoes.map((o, i) => `│ *${i + 1}* ➜ ${o}`).join('\n')}\n╰─ 👻 Responde *1*, *2*, *3* ou *4*... sem volta.`;
}

async function cardFinalChoices(final, historia, nomeJogador, desbloqueados) {
  const esc = (x) => String(x || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const cores = { '💀': '#3f0d0d', '🌑': '#111827', '👻': '#1e1b4b', '🏆': '#422006', '👑': '#3b0764', '🌟': '#713f12' };
  const emoji = Object.keys(cores).find((e) => final.titulo.includes(e)) || '👻';
  const fundo = cores[emoji];
  const tituloLimpo = final.titulo.replace(/\*/g, '');
  const colecao = ['1','2','3','4','5','secreto'].map((k, i) => {
    const tem = desbloqueados.includes(k);
    return `<g transform="translate(${110 + i * 110} 470)"><circle r="34" fill="${tem ? '#f59e0b' : '#374151'}" stroke="#fbbf24" stroke-width="3"/><text y="10" text-anchor="middle" font-size="30" fill="${tem ? '#111827' : '#9ca3af'}" font-family="sans-serif" font-weight="bold">${k === 'secreto' ? '★' : k}</text></g>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="${fundo}"/><rect x="24" y="24" width="752" height="552" rx="28" fill="none" stroke="#f59e0b" stroke-width="4"/><text x="400" y="90" text-anchor="middle" font-size="34" fill="#fbbf24" font-family="sans-serif" letter-spacing="6">🏮 CHOICES 🏮</text><text x="400" y="185" text-anchor="middle" font-size="84">${emoji}</text><text x="400" y="265" text-anchor="middle" font-size="40" font-weight="bold" fill="#ffffff" font-family="sans-serif">${esc(tituloLimpo.slice(0, 42))}</text><text x="400" y="320" text-anchor="middle" font-size="28" fill="#e5e7eb" font-family="sans-serif">${esc(historia)}</text><text x="400" y="365" text-anchor="middle" font-size="28" fill="#fde68a" font-family="sans-serif">${esc(nomeJogador)} completou as 15 fases</text><text x="400" y="415" text-anchor="middle" font-size="30" font-weight="bold" fill="#fbbf24" font-family="sans-serif">+${final.premio.toLocaleString('pt-BR')} moedas 🪙</text>${colecao}<text x="400" y="545" text-anchor="middle" font-size="22" fill="#d1d5db" font-family="sans-serif">Finais desbloqueados: ${desbloqueados.length}/6 — a Sants guarda seu segredo 👻</text></svg>`;
  try { const { default: sharp } = await import('sharp'); return await sharp(Buffer.from(svg)).png().toBuffer(); } catch {}
  const suf = `${Date.now()}-${Math.floor(Math.random()*1e6)}`;
  const inp = path.join(__dirname, `.choices-${suf}.svg`), out = path.join(__dirname, `.choices-${suf}.png`);
  fs.writeFileSync(inp, svg);
  try { await execFileAsync('ffmpeg', ['-y','-i',inp,out], { timeout: 30000 }); return fs.readFileSync(out); }
  catch { return null; }
  finally { fs.rmSync(inp,{force:true}); fs.rmSync(out,{force:true}); }
}

async function figurinhaBalao(nome, texto, foto) {
  const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const palavras = String(texto || '').slice(0, 220).split(/\s+/).flatMap((p) => p.length > 24 ? p.match(/.{1,24}/g) : [p]);
  const linhas = []; let linha = '';
  for (const p of palavras) { if ((linha + ' ' + p).trim().length > 24) { linhas.push(linha.trim()); linha = p; } else linha += ' ' + p; }
  if (linha.trim()) linhas.push(linha.trim());
  const altura = Math.max(260, Math.min(512, 170 + linhas.slice(0,8).length * 48));
  const avatar = foto ? `<clipPath id="c"><circle cx="62" cy="62" r="42"/></clipPath><image href="data:image/jpeg;base64,${foto.toString('base64')}" x="20" y="20" width="84" height="84" clip-path="url(#c)" preserveAspectRatio="xMidYMid slice"/>` : `<circle cx="62" cy="62" r="42" fill="#7c3aed"/><text x="62" y="76" text-anchor="middle" font-size="42" fill="white" font-family="sans-serif">${esc(String(nome||'?').slice(0,1).toUpperCase())}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g transform="translate(0 ${(512-altura)/2})"><rect x="112" y="0" width="382" height="${altura}" rx="24" fill="#1f2c34"/><path d="M118 52 L92 42 L118 82 Z" fill="#1f2c34"/>${avatar}<text x="142" y="58" font-size="27" font-weight="bold" fill="#53bdeb" font-family="sans-serif">${esc(String(nome||'').slice(0,24))}</text>${linhas.slice(0,8).map((l,i)=>`<text x="142" y="${104+i*42}" font-size="36" fill="white" font-family="sans-serif">${esc(l)}</text>`).join('')}</g></svg>`;
  let png = null;
  try { const { default: sharp } = await import('sharp'); png = await sharp(Buffer.from(svg)).png().toBuffer(); } catch {}
  if (!png) {
    const suf = `${Date.now()}-${Math.floor(Math.random()*1e6)}`;
    const inp = path.join(__dirname, `.qc-${suf}.svg`), out = path.join(__dirname, `.qc-${suf}.png`);
    fs.writeFileSync(inp, svg);
    try { await execFileAsync('ffmpeg', ['-y','-i',inp,out], { timeout: 30000 }); png = fs.readFileSync(out); }
    finally { fs.rmSync(inp,{force:true}); fs.rmSync(out,{force:true}); }
  }
  return converterParaSticker(png);
}

async function converterParaSticker(buffer) {
  try {
    const { default: sharp } = await import('sharp');
    // WhatsApp quer figurinha 512x512 e leve (até ~100 KB): quadro
    // quadrado com fundo transparente e qualidade caindo até caber.
    // Sem isso, foto detalhada vira figurinha cinza que não abre.
    let menor = null;
    for (const qualidade of [80, 60, 40, 25]) {
      const webp = await sharp(buffer)
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: qualidade })
        .toBuffer();
      menor = webp;
      if (webp.length <= 100 * 1024) return webp;
    }
    return menor;
  } catch {}
  try {
    const sufixo = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    const tmpIn = path.join(__dirname, `.sticker-${sufixo}.jpg`);
    const tmpOut = path.join(__dirname, `.sticker-${sufixo}.webp`);
    fs.writeFileSync(tmpIn, buffer);
    try {
      await execFileAsync('ffmpeg', [
        '-y', '-i', tmpIn,
        '-vf', 'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black@0', '-quality', '60',
        '-vframes', '1', tmpOut,
      ]);
      return fs.readFileSync(tmpOut);
    } finally {
      try { fs.unlinkSync(tmpIn); } catch {}
      try { fs.unlinkSync(tmpOut); } catch {}
    }
  } catch {}
  return null;
}

/**
 * Converte um buffer de vídeo (até 10 segundos) para webp animado
 * 512x512 (figurinha animada). Usa ffmpeg com tentativas de qualidade
 * decrescente para tentar ficar abaixo de 500 KB, limite do WhatsApp
 * para figurinhas animadas. Devolve null se o ffmpeg falhar.
 */
async function converterVideoParaSticker(buffer, recortarQuadrado = false) {
  const sufixo = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const tmpIn = path.join(__dirname, `.sticker-video-${sufixo}.mp4`);
  const tmpOut = path.join(__dirname, `.sticker-video-${sufixo}.webp`);
  fs.writeFileSync(tmpIn, buffer);
  try {
    for (const [fps, qualidade] of [[15, 75], [12, 60], [10, 50]]) {
      try {
        await execFileAsync('ffmpeg', [
          '-y', '-i', tmpIn, '-t', '10',
          '-vf', recortarQuadrado
            ? `crop='min(iw,ih)':'min(iw,ih)',scale=512:512,fps=${fps}`
            : `scale=512:512:force_original_aspect_ratio=decrease,fps=${fps},pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black@0`,
          '-loop', '0', '-c:v', 'libwebp', '-lossless', '0',
          '-q:v', String(qualidade), '-preset', 'default',
          '-an', '-vsync', '0', tmpOut,
        ]);
        const out = fs.readFileSync(tmpOut);
        if (out.length <= 500 * 1024) return out;
      } catch {}
    }
    // Nenhuma tentativa ficou abaixo de 500 KB: devolve a última
    // mesmo assim (o WhatsApp pode aceitar; melhor que nada).
    try { return fs.readFileSync(tmpOut); } catch { return null; }
  } finally {
    try { fs.unlinkSync(tmpIn); } catch {}
    try { fs.unlinkSync(tmpOut); } catch {}
  }
}

/**
 * Escreve o nome do pack e o autor no EXIF de um webp de figurinha.
 * O Baileys 7 NÃO grava EXIF: os campos packname/author do sendMessage
 * são ignorados (não existem no código do Baileys 7.1.0) — por isso o
 * `take` não trocava o nome. O bot grava o EXIF ele mesmo antes de
 * mandar a figurinha. Se o buffer não for webp, devolve ele intacto.
 * O EXIF antigo (da figurinha original) é substituído, não duplicado.
 */
function escreverExifFigurinha(buffer, packname, author) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return buffer;
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') return buffer;
  const json = JSON.stringify({
    'sticker-pack-id': `sants-bot-${String(packname).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pack'}`,
    'sticker-pack-name': packname,
    'sticker-pack-publisher': author,
    'android-app-store-link': 'https://play.google.com/store/apps/details?id=com.whatsapp',
    'ios-app-store-link': 'https://apps.apple.com/app/whatsapp-messenger/id310633997',
  });
  const jsonBuf = Buffer.from(json, 'utf8');
  // Cabeçalho TIFF do EXIF (22 bytes; bytes 14-17 = tamanho do JSON).
  const cabecalho = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
  cabecalho.writeUInt32LE(jsonBuf.length, 14);
  const dadosExif = Buffer.concat([cabecalho, jsonBuf]);
  const chunkExif = Buffer.alloc(8 + dadosExif.length + (dadosExif.length % 2));
  chunkExif.write('EXIF', 0, 'ascii');
  chunkExif.writeUInt32LE(dadosExif.length, 4);
  dadosExif.copy(chunkExif, 8);
  // Percorre os chunks: descarta EXIF antigo e insere o novo depois
  // do VP8X (ou depois do primeiro chunk, se não houver VP8X).
  const partes = [buffer.subarray(0, 12)];
  let offset = 12;
  let inserido = false;
  while (offset + 8 <= buffer.length) {
    const tag = buffer.toString('ascii', offset, offset + 4);
    const tamanho = buffer.readUInt32LE(offset + 4);
    const fim = offset + 8 + tamanho + (tamanho % 2);
    if (tag === 'EXIF') { offset = fim; continue; }
    partes.push(buffer.subarray(offset, Math.min(fim, buffer.length)));
    if (!inserido && tag === 'VP8X') { partes.push(chunkExif); inserido = true; }
    offset = fim;
  }
  // WebP simples (só VP8/VP8L, sem VP8X) não aceita chunk EXIF:
  // inserir corrompe o arquivo e a figurinha fica cinza no WhatsApp.
  // Nesse caso devolve o original (sem nome, mas aparecendo).
  if (!inserido) return buffer;
  const saida = Buffer.concat(partes);
  saida.writeUInt32LE(saida.length - 8, 4); // tamanho do RIFF
  return saida;
}

// GIFs de anime para as ações (!beijo, !tapa...): categoria da API
// gratuita nekos.best (sem chave) para cada ação que tem equivalente.
// O !foda usa 'kabedon' (encurralar na parede, clássico romântico de
// anime) — o mais perto sem ser explícito.

const IMAGEM_GOLD = {
  minerar_gold: ['⛏️', 'MINERAR GOLD'], pescargold: ['🎣', 'PESCAR TESOURO'], raspadinha: ['🎟️', 'RASPADINHA'],
  roubargold: ['🦹', 'ROUBAR GOLD'], caraoucoroa: ['🪙', 'CARA OU COROA'], dadogold: ['🎲', 'DADO GOLD'],
  quiznumero: ['🔢', 'QUIZ NÚMERO'], bolaogold: ['🎰', 'BOLÃO GOLD'], roletadasorte: ['🎡', 'ROLETA DA SORTE'],
  vingancagold: ['⚔️', 'VINGANÇA GOLD'], enviarcachaca: ['🍺', 'CACHAÇA'], emprestargold: ['🤝', 'EMPRÉSTIMO GOLD'],
  doargold: ['💝', 'DOAR GOLD'], pix: ['💸', 'PIX GOLD'], statusgold: ['📊', 'STATUS GOLD'], infogold: ['ℹ️', 'INFO GOLD'],
  bancogold: ['🏦', 'COFRE GOLD'], depositargold: ['📥', 'DEPOSITAR GOLD'], sacargold: ['📤', 'SACAR GOLD'],
  modogold: ['⚙️', 'MODO GOLD'], sorteiogold: ['🎁', 'SORTEIO GOLD'], zerarrankgold: ['🧹', 'ZERAR RANK GOLD'],
};

// Ícones desenhados em SVG (emoji não renderiza na Bronxys, vira quadradinho).
function iconeGold(comando) {
  const ouro = '#ffd700', branco = '#ffffff';
  const moeda = `<circle cx="450" cy="215" r="85" fill="${ouro}"/><circle cx="450" cy="215" r="65" fill="none" stroke="#b8860b" stroke-width="8"/><text x="450" y="245" font-family="sans-serif" font-size="90" font-weight="bold" fill="#8a6100" text-anchor="middle">G</text>`;
  const caixa = `<path d="M360 250 L360 320 L540 320 L540 250" fill="none" stroke="${branco}" stroke-width="16" stroke-linecap="round"/>`;
  const icones = {
    minerar_gold: `<path d="M340 150 Q450 90 560 150" fill="none" stroke="${ouro}" stroke-width="22" stroke-linecap="round"/><line x1="450" y1="125" x2="450" y2="320" stroke="#c68642" stroke-width="24" stroke-linecap="round"/>`,
    pescargold: `<ellipse cx="430" cy="215" rx="110" ry="60" fill="${ouro}"/><polygon points="530,215 600,160 600,270" fill="${ouro}"/><circle cx="380" cy="200" r="12" fill="#2b1055"/>`,
    raspadinha: `<rect x="320" y="150" width="260" height="130" rx="18" fill="${ouro}"/><line x1="450" y1="150" x2="450" y2="280" stroke="#2b1055" stroke-width="6" stroke-dasharray="12 10"/><text x="385" y="235" font-family="sans-serif" font-size="64" font-weight="bold" fill="#2b1055" text-anchor="middle">?</text><text x="515" y="235" font-family="sans-serif" font-size="64" font-weight="bold" fill="#2b1055" text-anchor="middle">$</text>`,
    roubargold: `<ellipse cx="450" cy="215" rx="120" ry="70" fill="#222222"/><ellipse cx="405" cy="215" rx="28" ry="16" fill="${branco}"/><ellipse cx="495" cy="215" rx="28" ry="16" fill="${branco}"/>`,
    caraoucoroa: moeda,
    dadogold: `<rect x="360" y="125" width="180" height="180" rx="30" fill="${branco}"/><circle cx="410" cy="175" r="18" fill="#2b1055"/><circle cx="490" cy="175" r="18" fill="#2b1055"/><circle cx="450" cy="215" r="18" fill="#2b1055"/><circle cx="410" cy="255" r="18" fill="#2b1055"/><circle cx="490" cy="255" r="18" fill="#2b1055"/>`,
    quiznumero: `<circle cx="450" cy="215" r="90" fill="none" stroke="${ouro}" stroke-width="14"/><text x="450" y="265" font-family="sans-serif" font-size="130" font-weight="bold" fill="${ouro}" text-anchor="middle">?</text>`,
    bolaogold: `<rect x="350" y="130" width="200" height="170" rx="20" fill="#222222"/><circle cx="400" cy="215" r="32" fill="${ouro}"/><circle cx="450" cy="215" r="32" fill="${branco}"/><circle cx="500" cy="215" r="32" fill="${ouro}"/>`,
    roletadasorte: `<circle cx="450" cy="215" r="95" fill="none" stroke="${ouro}" stroke-width="16"/><line x1="450" y1="120" x2="450" y2="310" stroke="${branco}" stroke-width="8"/><line x1="355" y1="215" x2="545" y2="215" stroke="${branco}" stroke-width="8"/><line x1="383" y1="148" x2="517" y2="282" stroke="${branco}" stroke-width="8"/><line x1="517" y1="148" x2="383" y2="282" stroke="${branco}" stroke-width="8"/>`,
    vingancagold: `<line x1="360" y1="300" x2="520" y2="130" stroke="${branco}" stroke-width="18" stroke-linecap="round"/><line x1="540" y1="300" x2="380" y2="130" stroke="${ouro}" stroke-width="18" stroke-linecap="round"/>`,
    enviarcachaca: `<rect x="375" y="155" width="130" height="150" rx="14" fill="${ouro}"/><path d="M505 185 Q570 215 505 260" fill="none" stroke="${ouro}" stroke-width="18"/><circle cx="400" cy="145" r="26" fill="${branco}"/><circle cx="450" cy="135" r="30" fill="${branco}"/><circle cx="495" cy="148" r="24" fill="${branco}"/>`,
    emprestargold: `<circle cx="390" cy="215" r="60" fill="${ouro}"/><circle cx="510" cy="215" r="60" fill="${branco}"/><path d="M420 150 Q450 125 480 150" fill="none" stroke="${ouro}" stroke-width="12"/><path d="M480 285 Q450 310 420 285" fill="none" stroke="${branco}" stroke-width="12"/>`,
    doargold: `<path d="M450 305 C330 225 345 120 415 120 C445 120 450 145 450 155 C450 145 455 120 485 120 C555 120 570 225 450 305 Z" fill="#ff5b8f"/>`,
    pix: `<polygon points="475,105 375,240 440,240 420,330 535,195 465,195" fill="${ouro}"/>`,
    statusgold: `<rect x="350" y="230" width="45" height="80" fill="${ouro}"/><rect x="427" y="180" width="45" height="130" fill="${branco}"/><rect x="505" y="130" width="45" height="180" fill="${ouro}"/>`,
    infogold: `<circle cx="450" cy="215" r="90" fill="none" stroke="${branco}" stroke-width="14"/><text x="450" y="265" font-family="sans-serif" font-size="130" font-weight="bold" fill="${branco}" text-anchor="middle">i</text>`,
    bancogold: `<polygon points="450,110 580,185 320,185" fill="${ouro}"/><rect x="350" y="205" width="28" height="85" fill="${branco}"/><rect x="436" y="205" width="28" height="85" fill="${branco}"/><rect x="522" y="205" width="28" height="85" fill="${branco}"/><rect x="325" y="300" width="250" height="20" fill="${ouro}"/>`,
    depositargold: `<line x1="450" y1="115" x2="450" y2="240" stroke="${ouro}" stroke-width="26" stroke-linecap="round"/><polygon points="450,285 400,225 500,225" fill="${ouro}"/>${caixa}`,
    sacargold: `<line x1="450" y1="255" x2="450" y2="150" stroke="${ouro}" stroke-width="26" stroke-linecap="round"/><polygon points="450,105 400,165 500,165" fill="${ouro}"/>${caixa}`,
    modogold: `<line x1="340" y1="170" x2="560" y2="170" stroke="${branco}" stroke-width="14" stroke-linecap="round"/><circle cx="410" cy="170" r="26" fill="${ouro}"/><line x1="340" y1="260" x2="560" y2="260" stroke="${branco}" stroke-width="14" stroke-linecap="round"/><circle cx="500" cy="260" r="26" fill="${ouro}"/>`,
    sorteiogold: `<rect x="355" y="190" width="190" height="125" fill="#ff5b8f"/><rect x="340" y="155" width="220" height="42" fill="${ouro}"/><rect x="432" y="155" width="36" height="160" fill="${ouro}"/>`,
    zerarrankgold: `<line x1="380" y1="140" x2="520" y2="290" stroke="#ff5b5b" stroke-width="26" stroke-linecap="round"/><line x1="520" y1="140" x2="380" y2="290" stroke="#ff5b5b" stroke-width="26" stroke-linecap="round"/>`,
  };
  if (String(comando).startsWith('dadogold')) {
    const valor = Math.min(6, Math.max(1, Number(String(comando).slice(-1)) || 5));
    const posicoes = { 1: [[450,215]], 2: [[410,175],[490,255]], 3: [[410,175],[450,215],[490,255]], 4: [[410,175],[490,175],[410,255],[490,255]], 5: [[410,175],[490,175],[450,215],[410,255],[490,255]], 6: [[410,165],[490,165],[410,215],[490,215],[410,265],[490,265]] };
    return `<rect x="360" y="125" width="180" height="180" rx="30" fill="${branco}"/>` + posicoes[valor].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="18" fill="#2b1055"/>`).join('');
  }
  return icones[comando] || moeda;
}


// Fundo diferente pra cada foto Gold (cor + enfeites do tema).
function fundoGold(comando) {
  const temas = {
    minerar_gold: ['#3b1d0f', '#b45f06'], pescargold: ['#062a4d', '#1b7f9e'],
    raspadinha: ['#5b1049', '#d63384'], roubargold: ['#0d0d0d', '#7a1010'],
    caraoucoroa: ['#5c4300', '#c99700'], dadogold: ['#0b3d24', '#1e9e5a'],
    quiznumero: ['#2b1055', '#7b2ff7'], bolaogold: ['#4d0606', '#c0392b'],
    roletadasorte: ['#3d0c5c', '#e67e22'], vingancagold: ['#2b0505', '#8e1616'],
    enviarcachaca: ['#6b4a00', '#e0a800'], emprestargold: ['#07332b', '#16a085'],
    doargold: ['#5c1031', '#ff5b8f'], pix: ['#003d3d', '#00b8a9'],
    statusgold: ['#0a2a5c', '#2f80ed'], infogold: ['#263238', '#607d8b'],
    bancogold: ['#4a3500', '#b8860b'], depositargold: ['#0b3d1e', '#27ae60'],
    sacargold: ['#5c2e00', '#e67e22'], modogold: ['#212121', '#616161'],
    sorteiogold: ['#4a1042', '#c2188b'], zerarrankgold: ['#330000', '#a93226'],
  };
  const [c1, c2] = temas[String(comando).replace(/\d$/, '')] || ['#2b1055', '#7597de'];
  let enfeites = '';
  let seed = [...String(comando)].reduce((n, ch) => n + ch.charCodeAt(0) * 37, 7);
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rnd() * 900), y = Math.floor(rnd() * 560), r = 8 + Math.floor(rnd() * 30);
    enfeites += `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="0.10"/>`;
  }
  for (let i = 0; i < 14; i++) {
    const x = Math.floor(rnd() * 900), y = Math.floor(rnd() * 560);
    enfeites += `<circle cx="${x}" cy="${y}" r="16" fill="#ffd700" opacity="0.35"/><text x="${x}" y="${y + 6}" font-family="sans-serif" font-size="18" font-weight="bold" fill="#8a6100" text-anchor="middle">G</text>`;
  }
  return { c1, c2, enfeites };
}

const cacheImagemGold = new Map();
async function gerarImagemGold(comando) {
  if (cacheImagemGold.has(comando)) return cacheImagemGold.get(comando);
  const titulo = (IMAGEM_GOLD[String(comando).replace(/\d$/, '')] || ['', 'GOLD DA SANTS'])[1];
  const fundo = fundoGold(comando);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${fundo.c1}"/><stop offset="1" stop-color="${fundo.c2}"/></linearGradient></defs><rect width="900" height="560" fill="url(#g)"/>${fundo.enfeites}<circle cx="450" cy="215" r="130" fill="#ffd700" opacity="0.25"/>${iconeGold(comando)}<text x="450" y="420" font-family="sans-serif" font-size="58" font-weight="bold" fill="#ffd700" text-anchor="middle">${titulo}</text><text x="450" y="485" font-family="sans-serif" font-size="34" fill="#ffffff" text-anchor="middle">Sants Bot</text></svg>`;
  try {
    const { default: sharp } = await import('sharp');
    // Foto de anime de verdade com faixa do comando (dado fica gerado pra mostrar o resultado).
    if (!String(comando).startsWith('dadogold')) {
      try {
        const temaFoto = { minerar_gold: 'think', pescargold: 'feed', raspadinha: 'happy', roubargold: 'smug', caraoucoroa: 'wink', quiznumero: 'think', bolaogold: 'happy', roletadasorte: 'dance', vingancagold: 'punch', enviarcachaca: 'laugh', emprestargold: 'handshake', pagardivida: 'handshake', doargold: 'hug', pix: 'thumbsup', statusgold: 'smile', infogold: 'think', bancogold: 'smug', depositargold: 'thumbsup', sacargold: 'wave', modogold: 'shrug', sorteiogold: 'happy', zerarrankgold: 'facepalm' };
        const categoria = temaFoto[comando] || 'waifu';
        const res = await fetch(`https://nekos.best/api/v2/${categoria}`, { signal: AbortSignal.timeout(8000) });
        const dados = res.ok ? await res.json() : null;
        const urlFoto = dados?.results?.[0]?.url;
        if (urlFoto) {
          const foto = await fetch(urlFoto, { signal: AbortSignal.timeout(15000) });
          if (foto.ok) {
            const bufFoto = Buffer.from(await foto.arrayBuffer());
            const faixa = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.85"/></linearGradient></defs><rect width="900" height="560" fill="url(#f)"/><rect x="14" y="14" width="872" height="532" fill="none" stroke="#ffd700" stroke-width="6" rx="24"/><text x="450" y="478" font-family="sans-serif" font-size="56" font-weight="bold" fill="#ffd700" stroke="#000000" stroke-width="2" text-anchor="middle">${titulo}</text><text x="450" y="522" font-family="sans-serif" font-size="36" fill="#ffffff" text-anchor="middle">Sants Bot</text></svg>`;
            const imagem = await sharp(bufFoto).resize(900, 560, { fit: 'cover' }).composite([{ input: Buffer.from(faixa) }]).png().toBuffer();
            cacheImagemGold.set(comando, imagem);
            return imagem;
          }
        }
      } catch {}
    }
    const imagem = await sharp(Buffer.from(svg)).png().toBuffer();
    cacheImagemGold.set(comando, imagem);
    return imagem;
  } catch { return null; }
}

const GIF_ACAO = {
  tapa: 'slap', carinho: 'cuddle', cafune: 'pat', chutar: 'kick',
  acenar: 'wave', dancar: 'dance', morder: 'bite', atirar: 'shoot',
  beliscar: 'poke', abracar: 'hug', beijo: 'kiss', soco: 'punch',
  piscada: 'wink', cutucar: 'poke', comer: 'feed', voadora: 'kick',
  tomate: 'yeet', aplaudir: 'clap', matar: 'shoot', rasteira: 'kick',
  puxarorelha: 'bonk', ovo: 'yeet', foda: 'kabedon', foda2: 'kabedon', foda3: 'kabedon',
  esfregar: 'kabedon', dormir: 'sleep', estudar: 'think', jantar: 'nom', lutar: 'punch', ejetar: 'yeet', capa: 'shoot',
  // louca/varrer/cozinhar/banho/chicotear: GIF direto conferido frame a frame em GIF_URL_PRESENTE.
  interagir_sorvete: 'feed', interagir_beijo: 'kiss', interagir_dormir: 'sleep',
  interagir_abraco: 'hug', interagir_maos: 'handhold', interagir_danca: 'dance',
  interagir_carinho: 'pat', interagir_cafe: 'feed', interagir_passeio: 'handhold',
  presente_moedas: 'happy', presentes_loja: 'smile',
  // Todos os medidores vão com GIF junto da porcentagem.
  puta: 'wink',
  gay: 'laugh',
  gostoso: 'smug',
  feio: 'facepalm',
  lindo: 'blush',
  charmoso: 'wink',
  playboy: 'happy',
  forte: 'punch',
  fraco: 'cry',
  bombado: 'thumbsup',
  magrelo: 'yawn',
  fortao: 'highfive',
  inteligente: 'think',
  burro: 'baka',
  nerd: 'stare',
  otaku: 'dance',
  malandro: 'wink',
  esperto: 'think',
  bobo: 'baka',
  otario: 'facepalm',
  psicopata: 'lurk',
  visionario: 'think',
  criativo: 'happy',
  estudioso: 'nod',
  pratico: 'thumbsup',
  realista: 'shrug',
  sonhador: 'sleep',
  fiel: 'handhold',
  infiel: 'slap',
  corno: 'cry',
  gado: 'hug',
  pegador: 'wink',
  talarico: 'slap',
  romantico: 'handhold',
  carinhoso: 'hug',
  ciumento: 'pout',
  engracado: 'laugh',
  comedia: 'laugh',
  zueiro: 'laugh',
  zueira: 'laugh',
  brincalhao: 'laugh',
  brabo: 'angry',
  chorao: 'cry',
  chato: 'facepalm',
  fofoqueiro: 'lurk',
  bebado: 'dance',
  rei: 'smug',
  chefe: 'smug',
  presidente: 'smug',
  patrao: 'smug',
  billionario: 'smug',
  poderoso: 'smug',
  vencedor: 'thumbsup',
  lider: 'thumbsup',
  mito: 'thumbsup',
  padrao: 'smug',
  rico: 'smug',
  pobre: 'cry',
  popular: 'thumbsup',
  senhor: 'stare',
  calmo: 'sleep',
  nervoso: 'pout',
  simpatico: 'hug',
  misterioso: 'lurk',
  corajoso: 'run',
  covarde: 'shrug',
  desumilde: 'smug',
  humilde: 'hug',
  macho: 'punch',
  otimista: 'thumbsup',
  pessimista: 'pout',
  confiante: 'thumbsup',
  inseguro: 'cry',
  maduro: 'nod',
  infantil: 'baka',
  serio: 'stare',
  independente: 'run',
  solitario: 'cry',
  extrovertido: 'run',
  introvertido: 'lurk',
  trabalhador: 'run',
  preguicoso: 'sleep',
  dorminhoco: 'sleep',
  comilao: 'nom',
  atleta: 'run',
  sedentario: 'sleep',
  saudavel: 'thumbsup',
  doente: 'bored',
  economico: 'thumbsup',
  gastador: 'shrug',
  organizado: 'thumbsup',
  bagunceiro: 'shrug',
  responsavel: 'thumbsup',
  irresponsavel: 'shrug',
  programador: 'think',
  gamer: 'dance',
  bolsonarista: 'smug',
  petista: 'smug',
  comunista: 'smug',
  lulista: 'smug',
  religioso: 'thumbsup',
  ateu: 'think',
  supersticioso: 'stare',
  cetico: 'think',
  nazista: 'slap',
  ladrao: 'lurk',
  safado: 'wink',
  machista: 'slap',
  homofobico: 'slap',
  racista: 'slap',
  pirocudo: 'wink',
  pirokudo: 'wink',
  vesgo: 'facepalm',
  sortudo: 'thumbsup',
  azarado: 'cry',
  traidor: 'slap',
  bandido: 'lurk',
  cachorro: 'hug',
  vagabundo: 'dance',
  pilantra: 'lurk', beleza: 'blush', depressivo: 'cry', lesbica: 'handhold',
};

// GIFs temáticos de cada presente do casal (flor, chocolate, pelúcia...).
const GIF_URL_PRESENTE = {
  louca: 'https://storage0.gifvibe.com/TK9RK4awtlX1CFDghB.gif',
  varrer: 'https://media1.tenor.com/m/NNGeiDEQwvcAAAAC/ghibli-howls-moving-castle.gif',
  cozinhar: 'https://i.pinimg.com/originals/9e/ba/c5/9ebac578e8f6a3e8ba293dd5d1a9b89c.gif',
  banho: 'https://storage0.gifvibe.com/St5pDf8PpGNeWlWbbt.gif',
  chicotear: 'https://i.pinimg.com/originals/bf/80/6a/bf806a8bb05c8cd66c6eae7b3d66b378.gif',
  rasteira: 'https://c.tenor.com/8tXByVbabXAAAAAd/tripping-anime.gif',
  presente_flor: 'https://i.pinimg.com/originals/43/26/ca/4326ca403ba594911799d5c607b41d74.gif',
  presente_chocolate: 'https://media1.tenor.com/m/ls44B_Zf3Y0AAAAC/chocola-anime.gif',
  presente_pelucia: 'https://i.pinimg.com/originals/71/30/ab/7130ab0c97e6d4c66b1982363a6fbd67.gif',
  presente_buque: 'https://media1.tenor.com/m/1nPUeF6koncAAAAd/flower-wreath-flowers.gif',
  presente_colar: 'https://media1.tenor.com/m/nHf2Xx0rn4UAAAAd/raphtalia-best-girl.gif',
  presente_anel: 'https://media1.tenor.com/m/HieFdcgKYW4AAAAC/my-clueless-first-friend-anime-propose.gif',
  presente_lanterna: 'https://kenh14cdn.com/thumb_w/600/2018/2/11/photo1518350471722-15183504717221775202913.gif',
};

// Cache de GIFs convertidos: 3 por categoria, em disco (gifs-cache/).
// A primeira vez de cada ação baixa e converte (lento); as próximas
// usam o cache e saem na hora. O cache sobrevive a reinícios do bot.
const PASTA_CACHE_GIF = path.join(__dirname, 'gifs-cache-v2');
const PASTA_GIF_CUSTOM = path.join(__dirname, 'gifs-custom');
const CACHE_GIF_POR_CATEGORIA = 3;

/** Lê um GIF do cache (vídeo + miniatura) ou null. */
function lerCacheGif(categoria) {
  const slots = [0, 1, 2]
    .map((n) => ({
      video: path.join(PASTA_CACHE_GIF, `${categoria}-${n}.mp4`),
      thumb: path.join(PASTA_CACHE_GIF, `${categoria}-${n}.jpg`),
    }))
    .filter((s) => {
      try { return fs.statSync(s.video).size > 0; } catch { return false; }
    });
  if (!slots.length) return null;
  const escolhido = slots[Math.floor(Math.random() * slots.length)];
  try {
    const video = fs.readFileSync(escolhido.video);
    let thumb = null;
    try { thumb = fs.readFileSync(escolhido.thumb); } catch {}
    return { video, thumb };
  } catch { return null; }
}

/** Guarda um GIF convertido no cache (gira os 3 slots da categoria). */
function salvarCacheGif(categoria, video, thumb) {
  try {
    fs.mkdirSync(PASTA_CACHE_GIF, { recursive: true });
    const slot = Math.floor(Math.random() * CACHE_GIF_POR_CATEGORIA);
    fs.writeFileSync(path.join(PASTA_CACHE_GIF, `${categoria}-${slot}.mp4`), video);
    if (thumb) fs.writeFileSync(path.join(PASTA_CACHE_GIF, `${categoria}-${slot}.jpg`), thumb);
  } catch {}
}


// Figurinha que faz sentido com a conversa (#figauto): temas fortes
// viram GIF/figurinha temática, com espera de 3 min por conversa.
const figautoCooldown = new Map();
const memeCooldown = new Map();
const ultimaReacaoSants = new Map();
const perguntaBlacklist = new Map();
function temaFigurinhaConversa(texto) {
  const t = String(texto || '').toLowerCase();
  const temas = [
    [/t[oô] triste|estou triste|chorando|deprimid|mal hoje|t[oô] mal/, 'triste', 'abracar', 'Vem cá, um abraço da Sants 👻'],
    [/parab[eé]ns|consegui|ganhei|venci|deu certo|passei/, 'feliz', 'aplaudir', 'Aêêê! A Sants aplaude você 👻'],
    [/boa noite|vou dormir|t[oô] com sono|muito sono/, 'sono', 'cafune', 'Dorme bem... cafuné da Sants 👻'],
    [/t[oô] com fome|muita fome|quero comer/, 'fome', 'comer', 'Hora de comer! 👻'],
    [/saudade|te amo|amo voc[eê]/, 'amor', 'carinho', 'Carinho da Sants pra você 👻'],
    [/que vergonha|passei vergonha|mico/, 'vergonha', 'piscada', 'A lanterninha viu esse mico 🫣'],
    [/kkkkk|hahaha|muito engra[cç]ado|morrendo de rir/, 'risada', 'dancar', 'A Sants riu junto 👻'],
    [/^(oi|ol[aá]|e a[ií])\b|bom dia|boa tarde/, 'oi', 'acenar', 'Oi oi! 👻'],
    [/tchau|fui|at[eé] mais/, 'tchau', 'acenar', 'Até mais! 👻'],
  ];
  for (const [regex, tema, acao, frase] of temas) if (regex.test(t)) return { tema, acao, frase };
  return null;
}
async function enviarFigurinhaConversa(sock, chatId, msg, texto) {
  const achado = temaFigurinhaConversa(texto);
  if (!achado) return false;
  if (Date.now() - (figautoCooldown.get(chatId) || 0) < 3 * 60 * 1000) return false;
  figautoCooldown.set(chatId, Date.now());
  // Figurinha salva com o tema no nome tem prioridade.
  try {
    const pasta = path.join(__dirname, 'stickers');
    const arquivo = fs.readdirSync(pasta).find((f) => f.toLowerCase().includes(achado.tema) && f.endsWith('.webp'));
    if (arquivo) {
      await sock.sendMessage(chatId, { sticker: fs.readFileSync(path.join(pasta, arquivo)) }, { quoted: msg });
      return true;
    }
  } catch {}
  const gif = await buscarGifAcao(achado.acao).catch(() => null);
  if (!gif) return false;
  await sock.sendMessage(chatId, { video: gif.video, gifPlayback: true, jpegThumbnail: gif.thumb || undefined, caption: achado.frase }, { quoted: msg }).catch(() => {});
  return true;
}

/**
 * Busca um GIF de anime para uma ação e converte para MP4 (formato que
 * o WhatsApp usa para GIFs) com uma miniatura JPEG, para a prévia
 * aparecer na hora. Devolve { video, thumb } ou null.
 * Se a API ou a conversão falhar (ou a ação não tiver GIF), o handler
 * manda só o texto — a brincadeira nunca quebra por causa do GIF.
 */
async function buscarGifAcao(comando) {
  // GIF personalizado do dono (!setgif) tem prioridade sobre a API.
  try {
    const videoCustom = path.join(PASTA_GIF_CUSTOM, `${comando}.mp4`);
    if (fs.statSync(videoCustom).size > 0) {
      let thumbCustom = null;
      try { thumbCustom = fs.readFileSync(path.join(PASTA_GIF_CUSTOM, `${comando}.jpg`)); } catch {}
      return { video: fs.readFileSync(videoCustom), thumb: thumbCustom };
    }
  } catch {}
  const urlDireta = GIF_URL_PRESENTE[comando];
  const categoria = urlDireta ? comando : GIF_ACAO[comando];
  if (!categoria) return null;
  // Cache: se já tem um GIF convertido dessa categoria, usa direto.
  const emCache = lerCacheGif(categoria);
  if (emCache) return emCache;
  const sufixo = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const tmpGif = path.join(__dirname, `.gif-acao-${sufixo}.gif`);
  const tmpMp4 = path.join(__dirname, `.gif-acao-${sufixo}.mp4`);
  const tmpThumb = path.join(__dirname, `.gif-acao-${sufixo}.jpg`);
  try {
    let url = urlDireta;
    if (!url) {
      const res = await fetch(`https://nekos.best/api/v2/${categoria}`, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return null;
      const dados = await res.json();
      url = dados?.results?.[0]?.url;
    }
    if (!url) return null;
    const gif = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!gif.ok) return null;
    const buf = Buffer.from(await gif.arrayBuffer());
    if (!buf.length || buf.length > 16 * 1024 * 1024) return null;
    fs.writeFileSync(tmpGif, buf);
    // GIF cru não toca no WhatsApp: converte para MP4 (H.264) e tira
    // uma miniatura do primeiro quadro para a prévia não ficar borrada.
    await execFileAsync('ffmpeg', [
      '-y', '-i', tmpGif,
      '-movflags', 'faststart', '-pix_fmt', 'yuv420p',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
      '-an', tmpMp4,
    ]);
    const video = fs.readFileSync(tmpMp4);
    if (!video.length || video.length > 16 * 1024 * 1024) return null;
    let thumb = null;
    try {
      await execFileAsync('ffmpeg', ['-y', '-i', tmpMp4, '-vframes', '1', '-q:v', '5', tmpThumb]);
      thumb = fs.readFileSync(tmpThumb);
    } catch {}
    salvarCacheGif(categoria, video, thumb);
    return { video, thumb };
  } catch { return null; }
  finally {
    try { fs.unlinkSync(tmpGif); } catch {}
    try { fs.unlinkSync(tmpMp4); } catch {}
    try { fs.unlinkSync(tmpThumb); } catch {}
  }
}

// ---------------------------------------------------------------------------
// Figurinha com som (sound sticker) — formato novo do WhatsApp (nov/2026).
//
// O WhatsApp representa a figurinha sonora como uma StickerMessage que
// carrega uma AudioMessage no campo 26, embrulhada num FutureProofMessage
// no campo 134 de Message:
//
//   Message
//    └─ 134 FutureProofMessage
//         └─ 1 Message
//              └─ 26 StickerMessage (WebP animado)
//                   └─ 26 AudioMessage (Ogg/Opus + streamingSidecar)
//
// Esses campos não existem no protobuf do Baileys 7.1.0, então os bytes
// são montados aqui e anexados por um encoder adaptado (ver
// https://github.com/WhiskeySockets/Baileys/issues/2932 e o bot de
// referência https://github.com/coelhobugado/whatsapp-figurinhas-com-som).
// O formato vem de engenharia reversa e pode mudar em versões futuras
// do WhatsApp. Se o envio com som falhar, o bot manda a figurinha
// animada sem som (fallback).
const SOUND_STICKER_BYTES = Symbol.for('sants-bot.figsom.wrapper');
const CAMPO_STICKER = 26;        // Message.stickerMessage
const CAMPO_STICKER_AUDIO = 26;  // StickerMessage.<áudio>, ausente no proto do Baileys
const CAMPO_SOM_WRAPPER = 134;   // Message.<FutureProof da fig sonora>, ausente no proto
const CAMPO_FUTURE_PROOF = 1;
const SIDECAR_CHUNK = 64 * 1024;

function varintProto(valor) {
  const bytes = [];
  do {
    let byte = valor % 128;
    valor = Math.floor(valor / 128);
    if (valor) byte |= 0x80;
    bytes.push(byte);
  } while (valor);
  return Buffer.from(bytes);
}

/** Campo protobuf do tipo "length-delimited" (wire type 2). */
function campoLengthProto(campo, payload) {
  return Buffer.concat([varintProto(campo * 8 + 2), varintProto(payload.length), payload]);
}

/** Bytes do FutureProofMessage que vai no campo 134. */
function montarWrapperFigSom(sticker, audio) {
  const stickerBytes = Buffer.concat([
    proto.Message.StickerMessage.encode(sticker).finish(),
    campoLengthProto(CAMPO_STICKER_AUDIO, proto.Message.AudioMessage.encode(audio).finish()),
  ]);
  const innerMessage = campoLengthProto(CAMPO_STICKER, stickerBytes);
  return campoLengthProto(CAMPO_FUTURE_PROOF, innerMessage);
}

let encoderFigSomInstalado = false;
/**
 * Troca `proto.Message.encode` por uma versão que, para mensagens
 * marcadas, envia o envelope 134 no lugar do campo 26. As demais
 * mensagens passam direto pelo original. O Baileys chama essa função
 * também ao copiar a mensagem para os outros aparelhos do remetente
 * (deviceSentMessage), então a cópia sai no mesmo formato.
 */
function instalarEncoderFigSom() {
  if (encoderFigSomInstalado) return;
  const original = proto.Message.encode;
  const patched = function encode(message, writer) {
    const wrapper = message?.[SOUND_STICKER_BYTES];
    if (!wrapper) return original.call(proto.Message, message, writer);
    // `stickerMessage` fica no objeto só para o Baileys marcar
    // mediatype="sticker" na stanza.
    const { stickerMessage: _soParaOBaileys, ...rest } = message;
    const out = original.call(proto.Message, rest, writer);
    out.uint32(CAMPO_SOM_WRAPPER * 8 + 2).bytes(wrapper);
    return out;
  };
  proto.Message.encode = patched;
  encoderFigSomInstalado = true;
}

/** Campos "length-delimited" de primeiro nível de um protobuf: [número do campo, bytes]. */
function camposLengthProto(data) {
  const fields = [];
  let pos = 0;
  const varintAt = () => {
    let result = 0, shift = 0, byte;
    do {
      if (pos >= data.length) throw new Error('protobuf truncado');
      byte = data[pos++];
      result += (byte & 0x7f) * 2 ** shift;
      shift += 7;
    } while (byte & 0x80);
    return result;
  };
  while (pos < data.length) {
    const tag = varintAt(), field = Math.floor(tag / 8), wire = tag % 8;
    if (wire === 0) varintAt();
    else if (wire === 1) pos += 8;
    else if (wire === 5) pos += 4;
    else if (wire === 2) { const size = varintAt(); fields.push([field, data.subarray(pos, pos + size)]); pos += size; }
    else throw new Error(`tipo de campo ${wire} não suportado`);
    if (pos > data.length) throw new Error('protobuf truncado');
  }
  return fields;
}

const campoBytesProto = (data, campo) => camposLengthProto(data).find(([n]) => n === campo)?.[1];

/** Lê o envelope 134 → 1 → 26 (figurinha) → 26 (áudio) de uma Message. Undefined se não for figurinha com som. */
function lerFigSom(message) {
  try {
    const wrapper = campoBytesProto(message, CAMPO_SOM_WRAPPER);
    const inner = wrapper && campoBytesProto(wrapper, CAMPO_FUTURE_PROOF);
    const stickerBytes = inner && campoBytesProto(inner, CAMPO_STICKER);
    if (!stickerBytes) return undefined;
    const audioBytes = campoBytesProto(stickerBytes, CAMPO_STICKER_AUDIO);
    return {
      sticker: proto.Message.StickerMessage.decode(stickerBytes),
      audio: audioBytes ? proto.Message.AudioMessage.decode(audioBytes) : undefined,
    };
  } catch { return undefined; }
}

/** Bytes da tag do campo 134 tipo 2: procura rápida antes de ler os campos. */
const TAG_SOM = Buffer.from([0xb2, 0x08]);
let decoderFigSomInstalado = false;
/**
 * O Baileys joga fora os campos que não conhece, então uma figurinha
 * com som RECEBIDA chegaria vazia. Este decoder adaptado lê o envelope
 * 134 antes que ele se perca e devolve a mensagem como uma figurinha
 * comum (`stickerMessage`), com o áudio guardado nela. As demais
 * mensagens saem exatamente como antes.
 */
function instalarDecoderFigSom() {
  if (decoderFigSomInstalado) return;
  const original = proto.Message.decode;
  const patched = function decode(...args) {
    const [source, length] = args;
    let bytes;
    if (source instanceof Uint8Array) bytes = source;
    else if (source && typeof length === 'number') bytes = source.buf.subarray(source.pos, source.pos + length);
    const message = original.apply(proto.Message, args);
    if (bytes && !message.stickerMessage && Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).indexOf(TAG_SOM) >= 0) {
      const sound = lerFigSom(bytes);
      if (sound) {
        if (sound.audio) sound.sticker.soundStickerAudio = sound.audio;
        message.stickerMessage = sound.sticker;
      }
    }
    return message;
  };
  proto.Message.decode = patched;
  decoderFigSomInstalado = true;
}

/**
 * streamingSidecar do áudio: um HMAC-SHA256 truncado em 10 bytes para
 * cada bloco de 64 KiB do arquivo cifrado, encadeado com os 16 bytes
 * anteriores (o IV, no primeiro bloco). Refaz a cifragem com a mesma
 * mediaKey do upload e confere o hash antes de confiar no resultado.
 */
async function criarSidecarAudio(audio, mediaKey, fileEncSha256) {
  const { iv, cipherKey, macKey } = await getMediaKeys(Buffer.from(mediaKey), 'audio');
  if (!iv || !cipherKey || !macKey) throw new Error('Não consegui derivar as chaves do áudio.');
  const cipher = crypto.createCipheriv('aes-256-cbc', cipherKey, iv);
  const encrypted = Buffer.concat([cipher.update(audio), cipher.final()]);
  const mac = crypto.createHmac('sha256', macKey).update(iv).update(encrypted).digest().subarray(0, 10);
  const hash = crypto.createHash('sha256').update(encrypted).update(mac).digest();
  if (hash.length !== fileEncSha256.length || !crypto.timingSafeEqual(hash, Buffer.from(fileEncSha256)))
    throw new Error('O áudio cifrado não confere com o que foi enviado ao servidor.');
  const parts = [];
  for (let start = 0; start < encrypted.length; start += SIDECAR_CHUNK) {
    const previous = start === 0 ? iv : encrypted.subarray(start - 16, start);
    const chunk = encrypted.subarray(start, start + SIDECAR_CHUNK);
    parts.push(crypto.createHmac('sha256', macKey).update(previous).update(chunk).digest().subarray(0, 10));
  }
  return Buffer.concat(parts);
}

/**
 * Converte o áudio de um vídeo para Ogg/Opus mono 48 kHz (formato que
 * a figurinha com som exige), com no máximo 10 segundos. Tenta
 * bitrates decrescentes para ficar abaixo de 1 MB. Devolve null se o
 * vídeo não tiver áudio ou se o ffmpeg falhar.
 */
async function converterAudioParaOgg(buffer) {
  const sufixo = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const tmpIn = path.join(__dirname, `.figsom-${sufixo}.mp4`);
  const tmpOut = path.join(__dirname, `.figsom-${sufixo}.ogg`);
  fs.writeFileSync(tmpIn, buffer);
  try {
    for (const bitrate of [64, 48, 32]) {
      try {
        await execFileAsync('ffmpeg', [
          '-y', '-i', tmpIn, '-t', '10',
          '-vn', '-map', '0:a:0',
          '-c:a', 'libopus', '-ac', '1', '-ar', '48000',
          '-b:a', `${bitrate}k`, tmpOut,
        ]);
        const out = fs.readFileSync(tmpOut);
        if (out.length > 0 && out.length <= 1000000) return out;
      } catch {}
    }
    try { return fs.readFileSync(tmpOut); } catch { return null; }
  } finally {
    try { fs.unlinkSync(tmpIn); } catch {}
    try { fs.unlinkSync(tmpOut); } catch {}
  }
}

/** Duração real (ms) de um Ogg/Opus, medida com ffprobe. null se não der para medir. */
async function duracaoOggMs(ogg) {
  const sufixo = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const tmp = path.join(__dirname, `.figsom-dur-${sufixo}.ogg`);
  fs.writeFileSync(tmp, ogg);
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v', 'error', '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1', tmp,
    ]);
    const s = parseFloat(stdout.trim());
    return Number.isFinite(s) && s > 0 ? Math.round(s * 1000) : null;
  } catch {
    return null;
  } finally {
    try { fs.unlinkSync(tmp); } catch {}
  }
}

/** Sobe o áudio da figurinha (com o streamingSidecar). */
async function subirAudioFigSom(sock, audio) {
  // A duração que vai no AudioMessage é a do Ogg gerado, medida de verdade —
  // a duração do vídeo pode não bater com a do áudio (ex.: vídeo sem som no
  // começo/fim, ou metadado ausente), e o WhatsApp falha ao tocar quando não bate.
  const duracaoMs = (await duracaoOggMs(audio)) ?? 1000;
  const segundos = Math.max(1, Math.round(duracaoMs / 1000));
  const sound = await prepareWAMessageMedia(
    { audio, mimetype: 'audio/ogg; codecs=opus', seconds: segundos },
    { upload: sock.waUploadToServer, mediaUploadTimeoutMs: 60000 },
  );
  const audioMessage = sound.audioMessage;
  if (!audioMessage?.mediaKey || !audioMessage.fileEncSha256) throw new Error('Falha ao preparar o áudio da figurinha.');
  audioMessage.seconds = segundos;
  audioMessage.streamingSidecar = await criarSidecarAudio(audio, audioMessage.mediaKey, audioMessage.fileEncSha256);
  return audioMessage;
}

/**
 * Faz upload das duas mídias (ao mesmo tempo), monta a mensagem sonora
 * e envia. Devolve o id da mensagem enviada.
 */
async function enviarFigSom(sock, chatId, { sticker, audio, citado }) {
  if (!sock.user?.id) throw new Error('Socket ainda não autenticado.');
  const [visual, audioMessage] = await Promise.all([
    prepareWAMessageMedia(
      { sticker, isAnimated: true, width: 512, height: 512 },
      { upload: sock.waUploadToServer, mediaUploadTimeoutMs: 60000 },
    ),
    subirAudioFigSom(sock, audio),
  ]);
  if (!visual.stickerMessage) throw new Error('Falha ao preparar as mídias da figurinha.');
  // audioMessage.seconds já vem com a duração real do Ogg (medida em subirAudioFigSom).

  const message = generateWAMessageFromContent(chatId, visual, { userJid: sock.user.id, quoted: citado });
  const content = message.message;
  if (!content?.stickerMessage || !message.key.id) throw new Error('Falha ao montar a mensagem.');
  content.stickerMessage.isAnimated = true;
  content[SOUND_STICKER_BYTES] = montarWrapperFigSom(content.stickerMessage, audioMessage);

  instalarEncoderFigSom();
  await sock.relayMessage(chatId, content, { messageId: message.key.id });
  return message.key.id;
}

/** Extrai o alvo de um comando de moderação: @mencionado ou mensagem citada. */
function extrairAlvo(msg, partes) {
  const m = msg.message || {};
  // Ao responder uma imagem ou vídeo, o contextInfo fica dentro da
  // imageMessage/videoMessage — não só na extendedTextMessage.
  const ctx =
    m.extendedTextMessage?.contextInfo ||
    m.imageMessage?.contextInfo ||
    m.videoMessage?.contextInfo ||
    m.stickerMessage?.contextInfo;
  const mencionados = ctx?.mentionedJid || [];
  if (mencionados.length > 0) return mencionados[0];
  if (ctx?.participant) return ctx.participant;
  const numero = (partes[1] || '').replace(/[^0-9]/g, '');
  if (numero) return `${numero}@s.whatsapp.net`;
  return null;
}

// ---------------------------------------------------------------------------
// Conexão
// ---------------------------------------------------------------------------
// Por que buscar a versão do WhatsApp Web?
// O WhatsApp rejeita com erro 405 quando o bot anuncia uma versão antiga
// do WhatsApp Web. O fetchLatestBaileysVersion() pode devolver a versão
// velha embutida no pacote. Já o fetchLatestWaWebVersion() lê a versão
// atual de web.whatsapp.com e funciona. Por isso tentamos ele primeiro
// e só usamos o outro como reserva, checando isLatest.
async function escolherVersaoWhatsApp() {
  try {
    const waWeb = await fetchLatestWaWebVersion();
    if (waWeb?.isLatest && waWeb.version) {
      console.log(`   Versão do WhatsApp Web: ${waWeb.version.join('.')}`);
      return waWeb.version;
    }
    console.log('   Aviso: não consegui confirmar a versão mais nova do WhatsApp Web, tentando a do Baileys...');
  } catch (e) {
    console.log(`   Aviso: fetchLatestWaWebVersion falhou (${e.message}), tentando a do Baileys...`);
  }
  try {
    const baileys = await fetchLatestBaileysVersion();
    if (baileys?.isLatest && baileys.version) return baileys.version;
    if (baileys?.version) {
      console.log('   Aviso: usando versão do Baileys (pode estar desatualizada e dar erro 405).');
      return baileys.version;
    }
  } catch (e) {
    console.log(`   Aviso: fetchLatestBaileysVersion falhou (${e.message}).`);
  }
  return undefined; // deixa o Baileys usar o padrão dele
}

// Reconexão com backoff: sem isso, um 408 entra em loop infinito
// tentando a cada 3 segundos para sempre. Conta as tentativas, aumenta
// o intervalo e para após 10, pedindo para rodar o bot de novo.
let TENTATIVAS_RECONEXAO = 0;
const MAX_TENTATIVAS_RECONEXAO = 10;
const INTERVALOS_RECONEXAO_S = [3, 3, 5, 10, 10, 15, 30, 30, 30, 30];
// O aviso "modo código ativado" aparece só uma vez por execução.
let AVISOU_MODO_CODIGO = false;

async function iniciar() {
  // Figurinha com som: instala os patches do proto (encoder para enviar
  // e decoder para receber) antes de qualquer mensagem passar por aqui.
  instalarEncoderFigSom();
  instalarDecoderFigSom();
  const { state, saveCreds } = await useMultiFileAuthState(PASTA_AUTH);
  // Tem sessão salva? No Baileys 7, `creds.registered` só vira true no
  // pareamento por CÓDIGO — quem conectou por QR fica com registered:
  // false para sempre, mesmo com a sessão válida. Por isso a sessão é
  // detectada pela presença de `creds.me` (identidade do aparelho), que
  // o QR preenche. Checar só `registered` fazia o bot pedir o painel
  // toda vez, como se não tivesse login.
  const TEM_SESSAO = !!(state.creds.me || state.creds.registered);
  // Painel RGB + menu 1 = QR, 2 = código (pula se já veio --codigo ou se já tem sessão)
  await escolherModoConexao(TEM_SESSAO);
  const version = await escolherVersaoWhatsApp();

  const sock = makeWASocket({
    ...(version ? { version } : {}),
    auth: state,
    // Antes era 'silent', mas no Baileys 7 os erros de descriptografia
    // (Bad MAC) passam por aqui — com silent eles sumiam do log e o bot
    // parecia não receber nada. 'error' mostra só os erros, sem poluir.
    logger: pino({ level: 'error' }),
    printQRInTerminal: false,
    getMessage: async (key) => mensagensGuardadas.get(key.id),
  });

  sock.ev.on('creds.update', saveCreds);
  // Ligação para a Sants: recusa, manda mensagem brava e bloqueia.
  // Dono e subdona são exceção: só recusa, sem bloquear.
  sock.ev.on('call', async (calls) => {
    for (const chamada of calls || []) {
      if (chamada.status !== 'offer') continue;
      const quemLigou = chamada.from;
      try { await sock.rejectCall(chamada.id, quemLigou); } catch {}
      if (ehDonoOuSub(quemLigou)) {
        await sock.sendMessage(quemLigou, { text: '👻 Não consigo atender ligação, mas pode me chamar por mensagem!' }).catch(() => {});
        continue;
      }
      const frasesLigacao = [
        '😡 Não liga pra mim, mortal! A lanterninha apagou pra você. Bloqueado!',
        '👻 Ligação pra fantasminha? Tá maluco? Bloqueado!',
        '😤 Não atendo ligação de ninguém! Some daqui, mortal. Bloqueado!',
      ];
      await sock.sendMessage(quemLigou, { text: frasesLigacao[Math.floor(Math.random() * frasesLigacao.length)] }).catch(() => {});
      try { await sock.updateBlockStatus(quemLigou, 'block'); } catch {}
    }
  });


  // Código de pareamento: só pede o código se ainda não tiver sessão.
  // Se já tiver sessão salva na pasta auth/, conecta direto sem pedir nada.
  if (USAR_CODIGO && !TEM_SESSAO) {
    try {
      console.log(`\n📱 Pedindo código de pareamento para +${NUMERO_PAREAMENTO}...`);
      console.log('   Aguarde alguns segundos, o código de 8 dígitos vai aparecer abaixo.\n');
      const codigo = await sock.requestPairingCode(NUMERO_PAREAMENTO);
      console.log(`🔑 SEU CÓDIGO: ${codigo}`);
      console.log('   No WhatsApp, vá em: Aparelhos conectados > Conectar com número de telefone');
      console.log(`   Digite o código ${codigo} no número +${NUMERO_PAREAMENTO}\n`);
    } catch (e) {
      console.log(`\n❌ Não consegui gerar o código: ${e.message}`);
      console.log('   Confira o número (só dígitos, com DDI + DDD) e tente de novo.');
      console.log('   Ex.: node index.js --codigo 5511999999999');
      console.log('   Ou rode sem --codigo para usar o QR Code.');
      console.log('   Se der "Connection Closed" toda hora, apague a pasta auth e tente de novo:');
      console.log('   rm -rf auth   (depois rode o bot de novo)\n');
    }
  }

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr && !USAR_CODIGO) {
      console.log('\n📱 Escaneie o QR Code no WhatsApp:');
      console.log('   WhatsApp > Aparelhos conectados > Conectar um aparelho');
      console.log('   O QR troca a cada ~20 segundos, escaneie rápido.');
      console.log('   Se preferir código, saia com Ctrl+C e rode: node index.js --codigo 5511999999999\n');
      qrcode.generate(qr, { small: true });
    }

    // Mostra só uma vez: antes repetia a cada QR gerado (~20s) no modo código.
    if (qr && USAR_CODIGO) {
      if (!AVISOU_MODO_CODIGO) {
        console.log('\n💡 Modo código ativado — ignorando o QR Code. Use o código de 8 dígitos acima.');
        AVISOU_MODO_CODIGO = true;
      }
    }

    if (connection === 'open') {
      TENTATIVAS_RECONEXAO = 0; // conectou: zera o contador de reconexão
      console.log('✅ Sants Bot conectado! 👻');
      console.log(`   Prefixo: ${PREFIXO}   |   Comandos: !menu, !menuadm, !brincadeiras, !menudono, !ping, !figurinha, !roll, !dado, !ppt, !quiz, !todos, !regras, !kick, !promover, !play, !fechargp, !abrirgp   |   Sem prefixo: D, S, take, ban, play, fechar gp, abrir gp`);
      // Reativa as programações de fechar/abrir (!tempo-pg) salvas.
      agendarTempoPg(sock);
      agendarAvisosAluguel(sock);
      agendarCoberturaIrmao(sock);
      agendarEventosRpg(sock);
      agendarLembretes(sock);
    }

    if (connection === 'close') {
      const motivo = lastDisconnect?.error?.output?.statusCode;
      const deslogado = motivo === DisconnectReason.loggedOut;
      console.log(`\n❌ Conexão fechada (código ${motivo}).`);
      if (deslogado) {
        // 401 = sessão inválida / desconectado. A pasta auth ficou suja
        // depois das tentativas que falharam, e sem apagar ela o erro
        // se repete toda vez. Apaga sozinho para a próxima tentativa já vir limpa.
        try { fs.rmSync(PASTA_AUTH, { recursive: true, force: true }); } catch {}
        console.log('   Você foi desconectado (erro 401).');
        console.log('   Apaguei a pasta "auth" suja. Rode de novo:');
        console.log('   npm start');
        console.log('   Depois escolha 1 para QR ou 2 para código.');
        return;
      }
      // 405 = o WhatsApp recusou a versão do WhatsApp Web que o bot anunciou.
      // Reconectar em loop não resolve, só repete o erro. Pare e avise.
      if (motivo === 405) {
        console.log('   Erro 405: o WhatsApp recusou a versão do bot.');
        console.log('   Faça isso, nessa ordem:');
        console.log('   1) Aperte Ctrl+C para parar');
        console.log('   2) git pull   (para pegar a correção da versão)');
        console.log('   3) rm -rf auth   (limpa a sessão que falhou)');
        console.log('   4) npm start e escolha 1 para QR ou 2 para código');
        return;
      }
      TENTATIVAS_RECONEXAO += 1;
      if (TENTATIVAS_RECONEXAO > MAX_TENTATIVAS_RECONEXAO) {
        console.log(`   Desisti de reconectar após ${MAX_TENTATIVAS_RECONEXAO} tentativas.`);
        console.log('   Rode npm start de novo para tentar conectar.');
        return;
      }
      const esperaS = INTERVALOS_RECONEXAO_S[Math.min(TENTATIVAS_RECONEXAO - 1, INTERVALOS_RECONEXAO_S.length - 1)];
      console.log(`   Tentando reconectar em ${esperaS} segundos... (tentativa ${TENTATIVAS_RECONEXAO}/${MAX_TENTATIVAS_RECONEXAO})`);
      setTimeout(iniciar, esperaS * 1000);
    }
  });

  // -------------------------------------------------------------------------
  // Recebimento de mensagens
  // -------------------------------------------------------------------------
  // Entrada/saída de membros: boas-vindas (!welcome) e expulsão de
  // quem está na blacklist do grupo ao entrar.
  sock.ev.on('group-participants.update', async ({ id, participants, action, author }) => {
    const cfg = configGrupo(id);
    try {
      // Anti-roubo do grupo (!antiroubo on): só o dono/subdona mexe nos
      // admins. Se outro admin promover/rebaixar alguém, a Sants desfaz;
      // se tentarem remover o dono/subdona/a Sants, ela coloca de volta.
      if (cfg.antiroubo && author) {
        const idsBotAR = [sock.user?.id, sock.user?.lid].filter(Boolean);
        const autorProtegido = ehDono(author) || ehSubdono(author)
          || idsBotAR.some((idBot) => mesmoJid(author, idBot));
        // Se rebaixarem a própria Sants sem autorização, ela não consegue
        // se promover de volta (o WhatsApp exige admin para isso): avisa
        // o mestre no PV na hora para ele devolver o admin dela.
        const botRebaixada = action === 'demote' && participants.some((p) =>
          jidsDoParticipante(p).some((j) => idsBotAR.some((idBot) => mesmoJid(j, idBot))));
        if (!autorProtegido && botRebaixada && CONFIG.dono) {
          let nomeGrupoAR = id;
          try { nomeGrupoAR = (await sock.groupMetadata(id)).subject || id; } catch {}
          await sock.sendMessage(CONFIG.dono, {
            text: `🚨 *Anti-roubo, mestre!* @${String(author).split('@')[0]} me rebaixou no grupo "${nomeGrupoAR}" sem autorização. Me coloca de admin de novo para eu continuar protegendo o grupo.`,
            mentions: [author],
          }).catch(() => {});
          await sock.sendMessage(id, {
            text: `🛡️ *Anti-roubo:* @${String(author).split('@')[0]} me rebaixou sem autorização. Já avisei meu mestre.`,
            mentions: [author],
          }).catch(() => {});
          return;
        }
        if (!autorProtegido && (action === 'promote' || action === 'demote')) {
          const alvos = participants.map((p) => jidDoParticipante(p)).filter(Boolean);
          if (alvos.length) {
            await sock.groupParticipantsUpdate(id, alvos, action === 'promote' ? 'demote' : 'promote').catch(() => {});
            // Quem mexe nos admins sem autorização é rebaixado
            // (perde o próprio admin, sem ser expulso).
            await sock.groupParticipantsUpdate(id, [author], 'demote').catch(() => {});
            await sock.sendMessage(id, {
              text: action === 'demote'
                ? `🛡️ *Anti-roubo:* @${String(author).split('@')[0]} tentou rebaixar um admin sem autorização. Devolvi o admin de quem foi rebaixado e rebaixei quem fez isso. Só o dono e a subdona mexem nos admins deste grupo.`
                : `🛡️ *Anti-roubo:* @${String(author).split('@')[0]} tentou promover alguém sem autorização, eu desfiz e rebaixei quem fez isso. Só o dono e a subdona mexem nos admins deste grupo.`,
              mentions: [author, ...alvos],
            }).catch(() => {});
          }
          return;
        }
        if (!autorProtegido && action === 'remove') {
          const paraVoltar = [];
          for (const p of participants) {
            const tipoProt = await motivoProtegidoParticipante(sock, p);
            const ehBotAR = jidsDoParticipante(p).some((j) => idsBotAR.some((idBot) => mesmoJid(j, idBot)));
            if (!ehBotAR && !tipoProt) continue;
            // Adicionar pelo número de telefone; pelo LID o WhatsApp recusa.
            let jid = jidTelefoneDoParticipante(p);
            if (!jid && tipoProt === 'dono') jid = CONFIG.dono;
            if (!jid) jid = jidDoParticipante(p);
            if (jid && !paraVoltar.includes(jid)) paraVoltar.push(jid);
          }
          if (paraVoltar.length) {
            // Quem remove o dono/subdona/Sants sem autorização é
            // rebaixado (perde o admin, sem ser expulso).
            await sock.groupParticipantsUpdate(id, [author], 'demote').catch(() => {});
            let voltou = false;
            try {
              const resultado = await sock.groupParticipantsUpdate(id, paraVoltar, 'add');
              voltou = !Array.isArray(resultado) || resultado.some((r) => String(r?.status || '200') === '200');
              console.log('Anti-roubo: recolocar no grupo', paraVoltar, JSON.stringify(resultado));
            } catch (erro) {
              console.error('Anti-roubo: erro ao recolocar no grupo:', erro.message);
            }
            if (voltou) {
              await sock.sendMessage(id, {
                text: `🛡️ *Anti-roubo:* @${String(author).split('@')[0]} tentou remover quem protege o grupo, eu coloquei de volta e rebaixei quem fez isso.`,
                mentions: [author],
              }).catch(() => {});
            } else {
              // Não conseguiu adicionar (privacidade do número): manda o
              // link de convite no PV de quem foi removido.
              let linkConvite = '';
              try { linkConvite = `https://chat.whatsapp.com/${await sock.groupInviteCode(id)}`; } catch {}
              for (const jid of paraVoltar) {
                await sock.sendMessage(jid, {
                  text: `🚨 *Anti-roubo:* tentaram te remover do grupo e eu não consegui te colocar de volta direto.${linkConvite ? `\nEntra por aqui: ${linkConvite}` : ''}`,
                }).catch(() => {});
              }
              await sock.sendMessage(id, {
                text: `🛡️ *Anti-roubo:* @${String(author).split('@')[0]} tentou remover quem protege o grupo e foi rebaixado. Não consegui colocar de volta direto, já mandei o convite no PV.`,
                mentions: [author],
              }).catch(() => {});
            }
          }
        }
      }
      if (action === 'add') {
        // Se a própria Sants acabou de entrar e o aluguel é obrigatório,
        // avisa que o grupo precisa de aluguel ativo para ela funcionar.
        const idsBot = [sock.user?.id, sock.user?.lid].filter(Boolean);
        const botEntrou = participants.some((p) =>
          jidsDoParticipante(p).some((jid) => idsBot.some((id) => mesmoJid(jid, id))));
        if (botEntrou && CONFIG.aluguelObrigatorio && !aluguelAtivo(cfg.aluguel)) {
          await sock.sendMessage(id, {
            text: `👻 Oi! Eu sou a Sants. Neste grupo eu funciono com aluguel ativo. Para ativar ou renovar, fale com o dono. Veja quem é com ${PREFIXO}dono e o status com ${PREFIXO}aluguel.`,
          }).catch(() => {});
        }
        // O dono/subdona nunca é expulso por blacklist.
        const paraRemover = [];
        const fakesRemovidos = [];
        for (const p of participants) {
          const jids = jidsDoParticipante(p);
          const naBlacklist = jids.some((j) => cfg.blacklist.includes(j)) || jids.some((j) => numeroRealSync(j) && (garantirSyncIrmaos().blacklistCompartilhada || []).includes(numeroRealSync(j)));
          // Anti-fake: número de fora do Brasil (+55) que entra é expulso.
          // Sem número conhecido (só LID), não expulsa para não errar.
          const telefoneFake = jidTelefoneDoParticipante(p);
          const ehFake = cfg.antifake && telefoneFake
            && !String(telefoneFake).split('@')[0].startsWith('55')
            && !jids.some((j) => idsBot.includes(j));
          if ((naBlacklist || ehFake) && !(await motivoProtegidoParticipante(sock, p))) {
            const jid = jidDoParticipante(p);
            if (jid) {
              paraRemover.push(jid);
              if (ehFake && !naBlacklist) fakesRemovidos.push(jid);
            }
          }
        }
        if (paraRemover.length > 0) {
          await sock.groupParticipantsUpdate(id, paraRemover, 'remove').catch(() => {});
          for (const jidFake of fakesRemovidos) { if (!cfg.blacklist.includes(jidFake)) { cfg.blacklist.push(jidFake); salvarConfig(); await sincronizarBlacklistLocal(sock, numeroRealSync(jidFake), 'blacklist-add').catch(() => {}); }
            await sock.sendMessage(id, {
              text: textoBanido(jidFake, 'número fake/estrangeiro (anti-fake)'),
              mentions: [jidFake],
            }).catch(() => {});
          }
        }
        // Saudação especial quando o dono ou uma subdona entra no grupo.
        const protegidos = new Set();
        for (const p of participants) {
          const tipo = await motivoProtegidoParticipante(sock, p);
          const jid = jidDoParticipante(p);
          if (!jid) continue;
          if (tipo === 'dono') {
            protegidos.add(jid);
            await sock.sendMessage(id, { text: textoChegadaDona(jid), mentions: [jid] });
          } else if (tipo === 'subdona') {
            protegidos.add(jid);
            await sock.sendMessage(id, { text: textoChegadaSubdona(jid), mentions: [jid] });
          } else if (jidsDoParticipante(p).some((j) => ehIrmao(j))) {
            protegidos.add(jid);
            await sock.sendMessage(id, { text: textoChegadaIrmao(jid) });
          }
        }
        if (cfg.welcome) {
          const novos = [];
          for (const p of participants) {
            const jid = jidDoParticipante(p);
            if (!jid) continue;
            const naBlacklist = jidsDoParticipante(p).some((j) => cfg.blacklist.includes(j));
            const ehBot = jidsDoParticipante(p).some((j) => idsBot.some((id) => mesmoJid(j, id)));
            if (!naBlacklist && !protegidos.has(jid) && !ehBot) novos.push(jid);
          }
          if (novos.length > 0) {
            await sock.sendMessage(id, {
              text: cfg.welcomeTexto
                ? cfg.welcomeTexto.replace(/@user/g, novos.map((j) => `@${j.split('@')[0]}`).join(' '))
                : textoBemVindo(novos, PREFIXO),
              mentions: novos,
            });
          }
        }
      } else if (action === 'remove') {
        // Despedida quando o dono ou uma subdona sai do grupo.
        // Membro comum: despedida genérica (!despedida), só quando a
        // pessoa saiu por conta própria — se foi expulsa, a mensagem
        // do kick já cobre a saída (author = quem removeu).
        for (const p of participants) {
          const tipo = await motivoProtegidoParticipante(sock, p);
          const jid = jidDoParticipante(p);
          if (!jid) continue;
          if (tipo === 'dono') {
            await sock.sendMessage(id, { text: textoSaidaDona(jid), mentions: [jid] });
          } else if (tipo === 'subdona') {
            await sock.sendMessage(id, { text: textoSaidaSubdona(jid), mentions: [jid] });
          } else if (jidsDoParticipante(p).some((j) => ehIrmao(j))) {
            await sock.sendMessage(id, { text: textoSaidaIrmao(jid) });
          } else if (author && !jidsDoParticipante(p).includes(author)
            && ![sock.user?.id, sock.user?.lid].filter(Boolean).some((idBot) => mesmoJid(author, idBot))) {
            // Admin removeu manualmente pelo WhatsApp: pergunta da lista negra.
            if (cfg.blacklist.includes(jid)) {
              await sock.sendMessage(id, { text: `🚫 @${jid.split('@')[0]} já está na lista negra. Se entrar de novo, eu expulso automaticamente! 👻`, mentions: [jid] }).catch(() => {});
            } else {
              perguntaBlacklist.set(id, { alvo: jid, quando: Date.now() });
              await sock.sendMessage(id, { text: `👻 Vi que @${String(author).split('@')[0]} removeu @${jid.split('@')[0]}. Quer que eu coloque na lista negra? Se entrar de novo, eu expulso automaticamente.\nResponda *sim* ou *não* aqui no grupo.`, mentions: [author, jid] }).catch(() => {});
            }
          } else if (cfg.despedida && (!author || jidsDoParticipante(p).includes(author))) {
            await sock.sendMessage(id, {
              text: cfg.despedidaTexto
                ? cfg.despedidaTexto.replace(/@user/g, `@${jid.split('@')[0]}`)
                : textoDespedida(jid),
              mentions: [jid],
            });
          }
        }
      }
    } catch {}
  });

  // Anti-delete: quando alguém apaga uma mensagem num grupo com
  // !antidelete on, a Sants mostra o que era (texto ou mídia em cache).
  sock.ev.on('messages.update', async (updates) => {
    for (const { key, update } of updates || []) {
      try {
        if (!key?.remoteJid?.endsWith('@g.us')) continue;
        if (update?.messageStubType !== 1 && update?.messageStubType !== 'REVOKE') continue;
        const cfg = configGrupo(key.remoteJid);
        if (!cfg.antidelete) continue;
        const salva = cacheMensagens.get(`${key.remoteJid}:${key.id}`);
        if (!salva) continue;
        cacheMensagens.delete(`${key.remoteJid}:${key.id}`);
        const quem = `@${String(salva.remetente).split('@')[0]}`;
        if (salva.buffer && salva.tipoMidia) {
          await sock.sendMessage(key.remoteJid, {
            [salva.tipoMidia]: salva.buffer,
            caption: `🕵️ ${quem} apagou esta mídia.`,
            mentions: [salva.remetente],
          });
        } else if (salva.texto) {
          await sock.sendMessage(key.remoteJid, {
            text: `🕵️ ${quem} apagou esta mensagem:\n\n${salva.texto}`,
            mentions: [salva.remetente],
          });
        }
      } catch {}
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    if (!globalThis.santsKeyOk) return;
    // Auto-visualizar (!visualizar on): marca mensagens e status como
    // vistos para não acumular notificação no número da Sants.
    if (CONFIG.autoVisualizar) {
      const chaves = (messages || [])
        .filter((m) => m?.message && !m.key.fromMe && m.key.remoteJid)
        .map((m) => m.key);
      if (chaves.length) sock.readMessages(chaves).catch(() => {});
    }
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;
    if (msg.key.remoteJid === 'status@broadcast') return;

    const chatId = msg.key.remoteJid; // conversa (grupo ou privado)
    // Clique nos botões do play: trata logo na entrada, antes de
    // qualquer trava, e reemite como comando de play com formato.
    {
      let mB = msg.message || {};
      for (let i = 0; i < 4; i++) {
        const dentro = mB.viewOnceMessage?.message || mB.viewOnceMessageV2?.message || mB.ephemeralMessage?.message || mB.deviceSentMessage?.message;
        if (!dentro) break;
        mB = dentro;
      }
      const respB = mB.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
        || mB.buttonsResponseMessage?.selectedButtonId || '';
      let formatoB = null;
      try { formatoB = JSON.parse(respB)?.id?.split(':')[1] || null; } catch {}
      if (!formatoB) {
        const corpoB = String(mB.interactiveResponseMessage?.body?.text || mB.buttonsResponseMessage?.selectedDisplayText || mB.templateButtonReplyMessage?.selectedDisplayText || '');
        const mCorpoB = corpoB.normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/\b(audio|video|documento)\b/i);
        if (mCorpoB) formatoB = mCorpoB[1].toLowerCase();
      }
      if (!formatoB) {
        const mJsonB = JSON.stringify(mB).match(/playformato:(audio|video|documento)/i);
        if (mJsonB) formatoB = mJsonB[1].toLowerCase();
      }
      if (formatoB && (mB.interactiveResponseMessage || mB.buttonsResponseMessage || mB.templateButtonReplyMessage || JSON.stringify(mB).includes('playformato:'))) {
        let pendenteB = playPendente.get(chatId) || CONFIG.playPendente?.[chatId] || null;
        if (!pendenteB) {
          const citadaB = JSON.stringify(mB.interactiveResponseMessage?.contextInfo?.quotedMessage || {});
          const urlB = citadaB.match(/youtube\.com\/watch\?v=[\w-]+/i)?.[0];
          if (urlB) pendenteB = { busca: `https://www.${urlB}`, quando: Date.now() };
        }
        console.log('Play botão (entrada):', formatoB, 'pendente:', !!pendenteB);
        if (pendenteB) {
          sock.ev.emit('messages.upsert', { messages: [{
            key: { remoteJid: chatId, participant: msg.key.participant, participantAlt: msg.key.participantAlt, remoteJidAlt: msg.key.remoteJidAlt, fromMe: false, id: `playbotao-${Date.now()}` },
            pushName: msg.pushName,
            messageTimestamp: Math.floor(Date.now() / 1000),
            message: { conversation: `${PREFIXO}play __formato:${formatoB} ${pendenteB.busca}` }, __quoted: msg,
          }] });
          return;
        }
      }
    }
    const remetente = msg.key.participant || chatId; // quem enviou
    // Baileys 7: o remetente pode vir como LID (@lid) e o número de
    // telefone fica no campo alternativo (participantAlt / remoteJidAlt).
    // O dono/subdona pode estar salvo com o número — por isso as
    // verificações de dono consideram as duas formas.
    const remetenteAlt = msg.key.participantAlt || msg.key.remoteJidAlt || null;
    if (msg.pushName) { nomesPorJid.set(remetente, msg.pushName); if (remetenteAlt) nomesPorJid.set(remetenteAlt, msg.pushName); salvarNomesQc(); }
    let souDono = ehDono(remetente) || (remetenteAlt ? ehDono(remetenteAlt) : false);
    let souDonoOuSub =
      souDono || ehSubdono(remetente) || (remetenteAlt ? ehSubdono(remetenteAlt) : false);
    let souIrmao = ehIrmao(remetente) || (remetenteAlt ? ehIrmao(remetenteAlt) : false);
    // LID sem participantAlt (ou PN com só o LID salvo): sem resolver o
    // par LID<->telefone, o irmão vira "membro comum" e o tchau dele
    // cai na IA em vez do portão de encerramento. Resolve e aprende.
    if (!souIrmao || !souDonoOuSub) {
      const candidatosId = [remetente, remetenteAlt].filter(Boolean);
      for (const cand of [...candidatosId]) {
        try {
          if (String(cand).endsWith('@lid')) {
            const pn = await pnDeJid(sock, cand).catch(() => null);
            if (pn) candidatosId.push(pn);
          } else if (String(cand).endsWith('@s.whatsapp.net')) {
            const lid = await sock.signalRepository?.lidMapping?.getLIDForPN?.(cand).catch(() => null);
            if (lid) candidatosId.push(lid);
          }
        } catch {}
      }
      if (candidatosId.length > [remetente, remetenteAlt].filter(Boolean).length) {
        souDono = souDono || candidatosId.some((j) => ehDono(j) || j === CONFIG.donoLid);
        souDonoOuSub = souDonoOuSub || souDono
          || candidatosId.some((j) => ehSubdono(j) || (CONFIG.subdonosLid || []).includes(j));
        souIrmao = souIrmao || candidatosId.some((j) => ehIrmao(j));
        if (souIrmao) {
          const pnIrmao = candidatosId.find((j) => String(j).endsWith('@s.whatsapp.net'));
          const lidIrmao = candidatosId.find((j) => String(j).endsWith('@lid'));
          if ((pnIrmao && CONFIG.haru !== pnIrmao) || (lidIrmao && CONFIG.haruLid !== lidIrmao)) {
            if (pnIrmao) CONFIG.haru = pnIrmao;
            if (lidIrmao) CONFIG.haruLid = lidIrmao;
            salvarConfig();
          }
        }
      }
    }
    // Sinal interno do irmão (cobertura): pong e encerra, sem conversa/comando.
    if (souIrmao) {
      const textoSinal = extrairTexto(msg).trim();
      if (/^\[HARU-PING\]/.test(textoSinal)) {
        await sock.sendMessage(chatId, { text: `[SANTS-PONG] ${Date.now()}` }).catch(() => {});
        return;
      }
      if (/^\[HARU-PONG\]/.test(textoSinal)) {
        registrarPongIrmao();
        return;
      }
      if (/^\[HARU-SYNC\]/.test(textoSinal)) {
        await processarSinalIrmao(sock, textoSinal).catch(() => {});
        return;
      }
    }
    // Grupo banido (!bangp): as pessoas do grupo ficam banidas de usar
    // o bot — só o dono continua usando (inclusive !unbangp de dentro
    // do próprio grupo para desbanir).
    if (chatId.endsWith('@g.us') && (CONFIG.gruposBanidos || []).includes(chatId) && !souDono) return;
    // Pessoa bloqueada (!bloquear): ignorada em silêncio em todo lugar.
    if (!souDonoOuSub && (CONFIG.bloqueados || []).some((id) => id === remetente || (remetenteAlt && id === remetenteAlt))) return;
    // Aprende o LID do dono/subdona: quando ele manda mensagem, o
    // remetente vem como LID e o número no campo alternativo. Guardar
    // o LID permite reconhecer o dono quando ele entra/sai de um grupo
    // (o evento de entrar/sair só traz o LID, sem o número).
    // O LID do número principal vai para donoLid; o LID de outro
    // número do dono (!adddono) vai para donoExtras — nunca misturar.
    if (remetente.endsWith('@lid') && remetenteAlt) {
      if (souDono && remetenteAlt === CONFIG.dono && CONFIG.donoLid !== remetente) {
        CONFIG.donoLid = remetente;
        salvarConfig();
      } else if (souDono && ehDono(remetenteAlt) && !(CONFIG.donoExtras || []).includes(remetente)) {
        CONFIG.donoExtras.push(remetente);
        salvarConfig();
      } else if (!souDono && ehSubdono(remetenteAlt) && !(CONFIG.subdonosLid || []).includes(remetente)) {
        CONFIG.subdonosLid.push(remetente);
        salvarConfig();
      } else if (souIrmao && remetenteAlt && String(remetenteAlt).endsWith('@s.whatsapp.net')
        && (CONFIG.haru !== remetenteAlt || CONFIG.haruLid !== remetente)) {
        // Aprende o par LID+telefone do irmão mesmo se o #setharu
        // guardou só o LID (marcação) — sem isso ele some do reconhecimento.
        CONFIG.haru = remetenteAlt;
        CONFIG.haruLid = remetente;
        salvarConfig();
      }
    }
    // Poder de admin da bot: o dono/subdono manda na bot mesmo sem ser
    // admin do grupo no WhatsApp — vale para !kick, !todos, !promover,
    // fechar/abrir grupo, ban com figurinha e todos os comandos que
    // pedem admin do grupo. Limite do WhatsApp (não da bot): expulsar,
    // apagar mensagem, promover e fechar/abrir o grupo só funcionam se
    // A BOT for admin do grupo — o cargo do dono no grupo não muda isso.
    // Recados guardados: quando o dono aparece no grupo (manda
    // qualquer mensagem), a Sants entrega os recados que guardou.
    if (souDono && chatId.endsWith('@g.us')) {
      const pendentes = configGrupo(chatId).recadosPendentes || [];
      if (pendentes.length) {
        configGrupo(chatId).recadosPendentes = [];
        salvarConfig();
        const linhasRecado = pendentes.map((r) =>
          `💌 De ${r.nome || 'alguém'} (@${String(r.de || '').split('@')[0]}): "${r.texto}"`);
        await sock.sendMessage(chatId, {
          text: `👑 Meu mestre apareceu! Guardaram recado para você:\n\n${linhasRecado.join('\n\n')}`,
          mentions: [remetente, ...pendentes.map((r) => r.de).filter(Boolean)],
        }).catch(() => {});
      }
    }
    const ehAdminOuDono = (participantes) => souDonoOuSub || ehAdmin(participantes, remetente);

    // ------------------------------------------------------------------
    // Proteção do grupo (antes dos comandos): mutes, blacklist, anti-link,
    // anti-pay, anti-fantasma, anti-palavrão e anti view-once.
    // Só vale em grupo; admins e dono/subdona são isentos das exclusões.
    // ------------------------------------------------------------------
    const ehGrupoMsg = ehGrupo(chatId);
    if (ehGrupoMsg && !CONFIG.botDesligado) verificarAniversarioGrupo(sock, chatId).catch(() => {});
    // Modo PV só dono (!modopv on): no privado, ela ignora em silêncio
    // quem não é dono/subdona — comandos e conversa com IA.
    if (!ehGrupoMsg && CONFIG.pvSoDono && !souDonoOuSub) return;
    const texto = extrairTexto(msg);
    // Respostas do Akinator (sim/não/não sei/parar) de quem tá jogando.
    {
      const chaveAk = `${chatId}:${remetente}`;
      const jogoAk = jogosAkinator.get(chaveAk);
      const tAk = String(texto || '').trim().toLowerCase().replace(/[.!?]+$/, '');
      if (jogoAk && Date.now() - jogoAk.ts < 15 * 60000 && /^(sim|nao|não|nao sei|não sei|provavelmente|talvez|parar|cancelar|sair)$/.test(tAk)) {
        jogoAk.ts = Date.now();
        if (/^(parar|cancelar|sair)$/.test(tAk)) {
          jogosAkinator.delete(chaveAk);
          await sock.sendMessage(chatId, { text: '🔮 Jogo encerrado. Quando quiser, chama #akinator de novo. 👻' }, { quoted: msg }).catch(() => {});
          return;
        }
        if (jogoAk.palpite) {
          if (tAk === 'sim') {
            jogosAkinator.delete(chaveAk);
            await vitoriaAkinator(sock, chatId, msg, jogoAk.palpite);
            return;
          }
          jogoAk.errados.push(jogoAk.palpite); jogoAk.palpite = null;
          if (jogoAk.errados.length >= 3 || jogoAk.historico.length >= 25) {
            jogosAkinator.delete(chaveAk);
            revelacaoAkinator.set(chaveAk, Date.now());
            await sock.sendMessage(chatId, { text: '😵 *Sants exausta:* desisto! Você venceu dessa vez. Me conta quem era? 👻' }, { quoted: msg }).catch(() => {});
            return;
          }
          await passoAkinator(sock, chatId, msg, chaveAk, jogoAk);
          return;
        }
        const mNome = String(jogoAk.perguntaAtual || '').match(/[ée] (?:o |a )?([A-ZÀ-Ú][\wÀ-ú]*(?: [A-ZÀ-Ú][\wÀ-ú]*)*)\?/);
        if (tAk === 'sim' && mNome) {
          jogosAkinator.delete(chaveAk);
          await vitoriaAkinator(sock, chatId, msg, mNome[1]);
          return;
        }
        jogoAk.historico.push({ pergunta: jogoAk.perguntaAtual || '?', resposta: tAk });
        if (jogoAk.historico.length >= 25) {
          jogosAkinator.delete(chaveAk);
          revelacaoAkinator.set(chaveAk, Date.now());
          await sock.sendMessage(chatId, { text: '😵 *Sants exausta:* 25 perguntas e nada... você venceu! Me conta quem era? 👻' }, { quoted: msg }).catch(() => {});
          return;
        }
        await passoAkinator(sock, chatId, msg, chaveAk, jogoAk);
        return;
      }
      // Jogador falou outra coisa no meio do jogo: ela não esquece.
      if (jogoAk && tAk && !tAk.startsWith(PREFIXO) && Date.now() - jogoAk.ts < 15 * 60000) {
        const revelou = tAk.match(/^(?:e|é|era) (?:o |a )?(.{2,40})$/);
        if (revelou && jogoAk.palpite) {
          jogosAkinator.delete(chaveAk);
          await sock.sendMessage(chatId, { text: `😵 *PERDI!* Era ${revelou[1]} e eu chutei ${jogoAk.palpite}... 👻\n😤 *Sants com raiva:* você venceu dessa vez. Revanche? #akinator` }, { quoted: msg }).catch(() => {});
          return;
        }
        if (jogoAk.palpite) {
          await sock.sendMessage(chatId, { text: `👻 Ei, tamo no meio do Akinator! É *${jogoAk.palpite}*? Responde *sim* ou *não* (ou *parar* pra encerrar).` }, { quoted: msg }).catch(() => {});
          return;
        }
      }
    }
    // Revelação depois que ela desiste no Akinator.
    {
      const chaveRev = `${chatId}:${remetente}`;
      const tRev = String(texto || '').trim();
      if (revelacaoAkinator.has(chaveRev) && tRev && !tRev.startsWith(PREFIXO) && Date.now() - revelacaoAkinator.get(chaveRev) < 5 * 60000) {
        revelacaoAkinator.delete(chaveRev);
        const nomeRev = tRev.replace(/^(era|e|é) (o |a )?/i, '').slice(0, 60);
        const fotoRev = await fotoPersonagem(nomeRev);
        const textoRev = `😱 *${nomeRev}?!* Tava na minha frente o tempo todo!\n😤 *Sants com raiva:* você venceu dessa vez... revanche? #akinator`;
        if (fotoRev) { try { await sock.sendMessage(chatId, { image: { url: fotoRev }, caption: textoRev }, { quoted: msg }); return; } catch {} }
        await sock.sendMessage(chatId, { text: textoRev }, { quoted: msg }).catch(() => {});
        return;
      }
    }
    // Resposta do turno de vigia (#trabalhar): 1 = pessoa, 2 = anomalia.
    {
      const chaveV = `${chatId}:${remetente}`;
      const chaveVAlt = remetenteAlt ? `${chatId}:${remetenteAlt}` : null;
      // Acha o turno mesmo com o identificador trocado (número <-> LID):
      // senão a resposta "1"/"2" é ignorada em silêncio, igual ao bug da rolagem.
      let vig = vigiasTrabalho.get(chaveV) || (chaveVAlt ? vigiasTrabalho.get(chaveVAlt) : null);
      let chaveVigia = vig ? (vigiasTrabalho.get(chaveV) ? chaveV : chaveVAlt) : null;
      if (!vig) {
        const idsV = [remetente, remetenteAlt].filter(Boolean);
        for (const cand of [...idsV]) {
          try {
            if (String(cand).endsWith('@lid')) {
              const pn = await pnDeJid(sock, cand).catch(() => null);
              if (pn && !idsV.includes(pn)) idsV.push(pn);
            } else if (String(cand).endsWith('@s.whatsapp.net')) {
              const lid = await sock.signalRepository?.lidMapping?.getLIDForPN?.(cand).catch(() => null);
              if (lid && !idsV.includes(lid)) idsV.push(lid);
            }
          } catch {}
        }
        for (const id of idsV) {
          const ch = `${chatId}:${id}`;
          const v = vigiasTrabalho.get(ch);
          if (v) { vig = v; chaveVigia = ch; break; }
        }
      }
      if (!vig) {
        // Último recurso: se só UM turno distinto existe neste grupo, a
        // resposta só pode ser dele. (Um turno pode ocupar 2 chaves, então
        // conta turnos distintos, não entradas — igual à rolagem de classe.)
        const candsV = [...vigiasTrabalho.entries()].filter(([k]) => k.startsWith(`${chatId}:`));
        const unicosV = [...new Set(candsV.map(([, v]) => v))];
        if (unicosV.length === 1) {
          vig = unicosV[0];
          chaveVigia = candsV.find(([, v]) => v === vig)[0];
        }
      }
      const limparVigia = () => {
        vigiasTrabalho.delete(chaveV);
        if (chaveVAlt) vigiasTrabalho.delete(chaveVAlt);
        if (chaveVigia) vigiasTrabalho.delete(chaveVigia);
        salvarPendentes();
      };
      const tV = String(texto || '').trim().toLowerCase();
      if (vig) {
        const palpite = (tV === '1' || /^(pessoa|humano|humana|deixa|deixa entrar|entra|real|verdade|de verdade)$/.test(tV)) ? 'pessoa'
          : ((tV === '2' || /^(anomalia|monstro|barra|barrar|nao|não|falso|falsa|impostor|impostora)$/.test(tV)) ? 'anomalia' : null);
        // Recência da rolagem: olha a chave, a alt e o registro do jogador,
        // pra não deixar o vigia roubar o "1"/"2" da classe quando o id trocou.
        const jogV = jogadorRpg(RPG, remetente);
        const jogVAlt = remetenteAlt ? RPG[remetenteAlt] : null;
        const rolV = rolagemClassePendente.get(chaveV)
          || (chaveVAlt ? rolagemClassePendente.get(chaveVAlt) : null)
          || (jogV && jogV.rolagemPendente)
          || (jogVAlt && jogVAlt.rolagemPendente);
        const rolMaisRecente = !!(rolV && rolV.ts > vig.ts);
        if (palpite && rolMaisRecente) {
          // A rolagem de classe é mais recente que o turno: o "1"/"2" é dela, não do vigia.
        } else if (Date.now() - vig.ts >= 10 * 60000) {
          limparVigia();
          if (palpite) {
            await sock.sendMessage(chatId, { text: '👁️ O turno acabou — a pessoa foi embora e você não decidiu. Volta daqui a 1h com #trabalhar.' }, { quoted: msg }).catch(() => {});
            return;
          }
          // Expirou mas nao era resposta: limpa em silencio e deixa o comando seguir.
        } else if (palpite) {
          limparVigia();
          const jV = jogadorRpg(RPG, remetente);
          const acertou = (palpite === 'pessoa') !== vig.anomalia;
          if (acertou) {
            const profissaoV = PROFISSOES_RPG[jV.profissao];
            const streakV = Math.min(5, (jV.vigiaStreak || 0) + 1);
            jV.vigiaStreak = streakV;
            const ganhoV = Math.floor((200 + Math.floor(Math.random() * 301)) * (profissaoV?.bonus || 1) * (eventoFimDeSemana() ? 1.5 : 1) * (1 + 0.1 * (streakV - 1)));
            jV.moedas = (jV.moedas || 0) + ganhoV;
            jV.xp = (jV.xp || 0) + 20;
            progressoMissao(jV, 'trabalhos', 1);
            progressoMissao(jV, 'moedasGanhas', ganhoV);
            jV.pontosSemana = (jV.pontosSemana || 0) + 3;
            const stV = statsAnomalia(jV); stV.vigias = (stV.vigias || 0) + 1;
            salvarRpgAgora();
            await sock.sendMessage(chatId, { text: `✅ *ACERTOU!* ${vig.anomalia ? 'Era uma anomalia disfarçada — você barrou ela na porta! 👹' : 'Era uma pessoa de verdade — você deixou entrar. 🧑'}\n\n💼 Salário do turno: *${formatarMoedas(ganhoV)}* + 20 XP${streakV > 1 ? `\n🔥 Sequência: *${streakV} acertos seguidos* (+${(streakV - 1) * 10}% no salário!)` : ''}\n👁️ Identificações certas: *${stV.vigias}*` }, { quoted: msg }).catch(() => {});
          } else {
            jV.vigiaStreak = 0;
            let perdaV = '';
            if (vig.anomalia) {
              const roubado = Math.min(100, jV.moedas || 0);
              jV.moedas = (jV.moedas || 0) - roubado;
              perdaV = `\n💸 A anomalia entrou e roubou *${formatarMoedas(roubado)}* do prédio — descontaram de você!`;
            } else perdaV = '\n😤 Você barrou um morador de verdade... ele reclamou com o síndico!';
            salvarRpgAgora();
            await sock.sendMessage(chatId, { text: `❌ *ERROU!* ${vig.anomalia ? 'Era uma anomalia — e você deixou ela entrar! 👹' : 'Era uma pessoa de verdade — e você barrou ela na porta! 🧑'}${perdaV}\n\nSem salário nesse turno. Olha melhor nos detalhes na próxima!` }, { quoted: msg }).catch(() => {});
          }
          return;
        }
      }
    }

    // Escolha da classe rolada (#rolarclasse): 1 = ficar, 2 = jogar fora (o valor não volta).
    {
      const chaveR = `${chatId}:${remetente}`;
      const chaveRAlt = remetenteAlt ? `${chatId}:${remetenteAlt}` : null;
      const jogR = jogadorRpg(RPG, remetente);
      const jogRAlt = remetenteAlt ? RPG[remetenteAlt] : null;
      const tR = String(texto || '').trim().toLowerCase();
      const escolha = (tR === '1' || /^(ficar|fico|quero|sim|usar|pegar)$/.test(tR)) ? 'ficar'
        : ((tR === '2' || /^(jogar fora|jogar|descartar|descarto|nao|não|fora|não quero)$/.test(tR)) ? 'descartar' : null);
      // Só procura a rolagem se a mensagem é uma resposta ("1"/"2") ou se há
      // rolagem óbvia por chave — senão a resolução de identidade rodaria em
      // toda mensagem do grupo.
      let achado = null;
      if (escolha || rolagemClassePendente.has(chaveR) || (chaveRAlt && rolagemClassePendente.has(chaveRAlt))) {
        achado = await acharRolagemClasse(sock, chatId, remetente, remetenteAlt);
      }
      const rol = achado ? achado.rol : null;
      if (rol) {
        // O registro que realmente tem a rolagem (a resposta pode vir com o
        // identificador trocado — o "1"/"2" não pode cair no registro errado).
        const jog = achado.jog || jogR;
        const limparAchado = () => {
          if (achado.chave) rolagemClassePendente.delete(achado.chave);
          if (achado.jog) delete achado.jog.rolagemPendente;
          limparRolagemClasse(chaveR, chaveRAlt, jogR, jogRAlt);
        };
        if (Date.now() - rol.ts >= 30 * 60000) {
          limparAchado();
          salvarRpgAgora();
          // Rolagem expirada não pode roubar o "1"/"2" de um jogo atual
          // (labirinto/vigia): se há outro jogo pendente neste chat, limpa
          // em silêncio e deixa a resposta seguir pra ele. Só avisa o
          // "tempo acabou" quando não há outro jogo esperando.
          const temOutroJogo = [escolhasPendentes, vigiasTrabalho, enigmasPendentes, chefesAnomalia].some((m) => {
            for (const k of m.keys()) if (String(k).startsWith(`${chatId}:`)) return true;
            return false;
          });
          if (escolha && !temOutroJogo) {
            await sock.sendMessage(chatId, { text: '⏰ O tempo acabou — a classe rolada foi jogada fora. Você continua com a sua atual.' }, { quoted: msg }).catch(() => {});
            return;
          }
          // Expirou (com outro jogo pendente ou sem resposta): limpa em
          // silêncio e deixa o comando/resposta seguir.
        } else if (escolha === 'descartar') {
          limparAchado();
          salvarRpgAgora();
          const cD = CLASSES_RPG[rol.id];
          await sock.sendMessage(chatId, { text: `🗑️ Você jogou fora ${cD.emoji} *${cD.nome}*. Sua classe atual continua a mesma. (O valor não volta.)` }, { quoted: msg }).catch(() => {});
          return;
        } else if (escolha === 'ficar') {
          const cN = CLASSES_RPG[rol.id];
          const guardadas = classesGuardadas(jog);
          const atualId = jog.classe;
          const idxGuardada = guardadas.indexOf(rol.id);
          if (idxGuardada >= 0) {
            // Já tava guardada: troca (a atual vai pro lugar dela).
            if (atualId && CLASSES_RPG[atualId]) guardadas[idxGuardada] = atualId;
            else guardadas.splice(idxGuardada, 1);
            jog.classe = rol.id;
          } else if (atualId && CLASSES_RPG[atualId]) {
            if (guardadas.length >= 5) {
              await sock.sendMessage(chatId, { text: `📦 *Armazenamento cheio (5/5)!* Não cabe sua classe atual (${CLASSES_RPG[atualId].emoji} ${CLASSES_RPG[atualId].nome}) pra você ficar com ${cN.emoji} ${cN.nome}.\n\nJoga uma guardada fora com #descartarclasse <nº> e responde *1* de novo — ou responde *2* pra jogar essa nova fora.` }, { quoted: msg }).catch(() => {});
              return;
            }
            guardadas.push(atualId);
            jog.classe = rol.id;
          } else {
            jog.classe = rol.id;
          }
          limparAchado();
          const statsR = estatisticasRpg(jog);
          jog.hpAtual = statsR.hpMax;
          jog.manaAtual = statsR.manaMax;
          jog.ultimoRegen = Date.now();
          salvarRpgAgora();
          await sock.sendMessage(chatId, { text: `✅ *VOCÊ FICOU COM ${cN.emoji} ${cN.nome.toUpperCase()}!*${cN.natal ? ' 🎄' : ''}\n\nHP ${cN.hp} | Mana ${cN.mana} | Ataque ${cN.ataque} | Defesa ${cN.defesa} | Crítico ${cN.critico}%\nHabilidade: ${cN.habilidade}${cN.hab?.desc ? ` — ${cN.hab.desc}` : ''}\n\n📦 Guardadas: ${classesGuardadas(jog).length}/5 — vê com #minhasclasses` }, { quoted: msg }).catch(() => {});
          return;
        }
      }
    }
    // Resposta do #choices (15 fases, 5 finais).
    {
      const chaveCh = `${chatId}:${remetente}`;
      const ch = choicesPendentes.get(chaveCh);
      const tCh = String(texto || '').trim();
      if (ch && ch.aguardando && /^(continuar|continua|desistir|desisto|parar|sair)$/i.test(tCh) && Date.now() - ch.ts < 2 * 60 * 60000) {
        if (/desist|parar|sair/i.test(tCh)) {
          choicesPendentes.delete(chaveCh); salvarChoicesAtivos();
          try { const jogP3 = jogadorRpg(RPG, remetente); if (!jogP3.paranoia) jogP3.paranoia = { mortes: 0, desistencias: 0, partidas: 0, finais: 0 }; jogP3.paranoia.desistencias++; salvarRpg(CAMINHO_RPG, RPG); } catch {}
          await sock.sendMessage(chatId, { text: `🏳️ Você desistiu na fase ${ch.fase + 1}/15 da história *${ch.historia}*.\n\n📜 *Resumo da sua jornada:*\n${(ch.resumo || []).join('\n')}\n\n${ch.vidaCompanheiro > 0 ? `🧑‍🤝‍🧑 ${ch.companheiro} voltou com você.` : `🪦 ${ch.companheiro} ficou pra trás...`}\n👻 Jogar de novo? #choices` }, { quoted: msg }).catch(() => {});
          return;
        }
        ch.aguardando = false; ch.ts = Date.now();
        const faseCont = (ch.ordem || CHOICES_FASES)[ch.fase];
        if (ch.companheiroAssassino && ch.fase === 12 && ch.vidaCompanheiro > 0) {
          ch.vidaCompanheiro = 0;
          await sock.sendMessage(chatId, { text: `🔪 *REVIRAVOLTA*\n\n${ch.companheiro} para de repente... e sorri de um jeito errado.\n💬 "Você demorou pra perceber, ${ch.nomeJogador || 'mortal'}. Eu sempre estive do seu lado. Era eu o tempo todo."\n\n🌑 Ele some no escuro rindo. Agora você tá *sozinho* — e ele sabe onde você tá.` }, { quoted: msg }).catch(() => {});
        }
        const sensacoesCh = ['🫀 Seu coração dispara.', '🥶 Um frio sobe pela sua espinha.', '👂 Você ouve sua própria respiração, tremendo.', '🖐️ Suas mãos tão suando frio.', '🌑 O escuro parece respirar junto com você.'];
        const sensacaoCh = Math.random() < 0.5 ? `\n${sensacoesCh[Math.floor(Math.random() * sensacoesCh.length)]}\n` : '';
        const alucinacaoCh = sensacaoCh + (ch.sanidade <= 30 ? '\n😵 *Sua mente tá quebrando: você não sabe mais o que é real.*\n' : ch.sanidade <= 55 ? '\n🧠 *Sua sanidade tá abalada. Cada escolha pesa mais agora.*\n' : '');
        await sock.sendMessage(chatId, { text: molduraChoices(ch.historia, ch.fase + 1, textoChoices(ch, faseCont.texto), faseCont.opcoes, alucinacaoCh + ecoEscolha(ch) + opiniaoCompanheiro(ch)) }, { quoted: msg }).catch(() => {});
        return;
      }
      if (ch && !ch.aguardando && /^[1-4]$/.test(tCh) && Date.now() - ch.ts < 2 * 60 * 60000) {
        ch.ts = Date.now();
        if (typeof ch.raiva !== 'number') ch.raiva = 0;
        let escolhaDesesperadaCh = false;
        let consequenciaAmuletoCh = '';
        if (ch.raiva >= 70 && Math.random() < 0.4) {
          if (!ch.amuletoUsado && ch.itens && (ch.itens.some(i => i.includes('Amuleto') || i.includes('Crucifixo')))) {
            ch.amuletoUsado = true;
            consequenciaAmuletoCh = '\n🧿 Seu amuleto/crucifixo brilhou e te segurou — você NÃO perdeu a cabeça dessa vez. (só funciona 1 vez por partida)';
          } else escolhaDesesperadaCh = true;
        }
        const acertouCh = !escolhaDesesperadaCh && tCh === (ch.pesos ? ch.pesos[ch.fase] : '1');
        if (acertouCh) ch.pontos++;
        const consequenciasBoas = ['✨ Boa escolha! O caminho clareou um pouco...', '🏮 A lanterna da Sants brilhou: "isso aí, mortal!"', '🍀 A sorte sorriu pra você dessa vez.', '👻 Você ouviu um suspiro de alívio no escuro.', '⭐ Algo bom se mexeu nas sombras a seu favor.'];
        const consequenciasRuins = ['🌑 Má escolha... o ar ficou mais pesado.', '💀 Um riso ecoou no escuro. Não foi a Sants.', '🩸 Você sentiu um arrepio gelado na espinha.', '👁️ Olhos se abriram nas sombras, te observando.', '😤 A Sants sussurrou: "eu avisei..."'];
        let consequenciaCh = acertouCh ? consequenciasBoas[Math.floor(Math.random() * consequenciasBoas.length)] : consequenciasRuins[Math.floor(Math.random() * consequenciasRuins.length)];
        if (consequenciaAmuletoCh) consequenciaCh += consequenciaAmuletoCh;
        const temArmaCh = ch.itens && ch.itens.some(i => /Faca|Machado|Espingarda|Bisturi/.test(i));
        const protegeuPorArmaCh = temArmaCh && Math.random() < 0.5;
        if (!acertouCh && ch.vidaCompanheiro > 0 && !ch.trocouPersonagem && (Math.random() < 0.3 || protegeuPorArmaCh)) {
          consequenciaCh += protegeuPorArmaCh ? `\n🛡️ Você se defendeu com sua arma e protegeu ${ch.companheiro.split(',')[0]}!` : `\n🛡️ *${ch.companheiro.split(',')[0]} se jogou na sua frente e te protegeu!* Ele(a) tomou o golpe por você dessa vez.`;
        } else if (!acertouCh && ch.vidaCompanheiro > 0 && !ch.trocouPersonagem) {
          ch.vidaCompanheiro--;
          if (ch.vidaCompanheiro <= 0) consequenciaCh += `\n💀 *${ch.companheiro} morreu* por causa da sua escolha.\n💬 Últimas palavras: "eu confiei em você..."\n🌑 O silêncio depois disso pesa mais que qualquer grito. Essa escolha não tem volta.`;
          else consequenciaCh += `\n🩸 ${ch.companheiro} se machucou por sua culpa! Vida: ${'❤️'.repeat(ch.vidaCompanheiro)}\n💬 ${ch.companheiro.split(',')[0]}: "por favor... pensa antes de escolher de novo..."`;
        }
        // Consequências reais: itens, sanidade e estado da história.
        const faseEscolhidaCh = (ch.ordem || CHOICES_FASES)[ch.fase];
        const opcaoEscolhidaCh = faseEscolhidaCh.opcoes[Number(tCh) - 1].toLowerCase();
        const itensPossiveis = [['chave', '🗝️ Chave'], ['faca', '🔪 Faca'], ['lanterna', '🏮 Lanterna'], ['mapa', '🗺️ Mapa'], ['livro', '📖 Livro'], ['boneco', '🪆 Boneco'], ['sino', '🔔 Sino'], ['coroa', '👑 Coroa'], ['espingarda', '🔫 Espingarda'], ['isqueiro', '🔥 Isqueiro'], ['celular', '📱 Celular'], ['foto', '🖼️ Foto'], ['corda', '🪢 Corda'], ['machado', '🪓 Machado'], ['vela', '🕯️ Vela'], ['diário', '📓 Diário'], ['diario', '📓 Diário'], ['amuleto', '🧿 Amuleto'], ['crucifixo', '✝️ Crucifixo'], ['remédio', '💊 Remédio'], ['pilha', '🔋 Pilhas'], ['gravador', '🎙️ Gravador'], ['pá', '⛏️ Pá'], ['alicate', '🛠️ Alicate'], ['bisturi', '🔪 Bisturi'], ['seringa', '💉 Seringa'], ['prontuário', '📋 Prontuário'], ['prontuario', '📋 Prontuário'], ['contrato', '📜 Contrato'], ['pulseira', '📿 Pulseira'], ['telefone', '☎️ Telefone'], ['pijama', '👕 Pijama']];
        let itemPegoCh = null;
        for (const [palavraItem, nomeItem] of itensPossiveis) {
          if (opcaoEscolhidaCh.includes(palavraItem) && !ch.itens.includes(nomeItem)) {
            ch.itens.push(nomeItem); itemPegoCh = nomeItem;
            consequenciaCh += `\n🎒 Você pegou: *${nomeItem}*. Isso pode salvar sua vida depois.`;
          }
        }
        ch.ultimaEscolha = { texto: faseEscolhidaCh.opcoes[Number(tCh) - 1], acertou: acertouCh, item: itemPegoCh };
        if (escolhaDesesperadaCh) consequenciaCh = '😡 *DECISÃO DESESPERADA:* você perdeu a cabeça. Gritando, tremendo de raiva, fez a pior coisa possível sem pensar — e agora vai pagar por isso.\n' + consequenciaCh;
        if (acertouCh) { ch.sanidade = Math.min(100, ch.sanidade + 5); ch.raiva = Math.max(0, ch.raiva - 10); }
        else {
          ch.raiva = Math.min(100, ch.raiva + 20);
          const temLanternaCh = ch.itens && ch.itens.some(i => i.includes('Lanterna'));
          const perdaSanCh = temLanternaCh ? 10 : 15;
          ch.sanidade -= perdaSanCh;
          consequenciaCh += temLanternaCh ? `\n🏮 Sua lanterna afastou parte do escuro: sanidade caiu só *${perdaSanCh}%* (agora *${Math.max(0, ch.sanidade)}%*).` : `\n🧠 Sua sanidade caiu pra *${Math.max(0, ch.sanidade)}%*.`;
          if (ch.sanidade <= 30 && ch.sanidade > 0 && ch.itens && ch.itens.some(i => i.includes('Remédio'))) {
            ch.itens = ch.itens.filter(i => !i.includes('Remédio'));
            ch.sanidade = Math.min(100, ch.sanidade + 25);
            consequenciaCh += `\n💊 Você tomou o remédio (consumido): sanidade recuperada pra *${ch.sanidade}%*.`;
          }
          if (ch.sanidade <= 30 && ch.sanidade > 0) consequenciaCh += '\n😵 Você tá ouvindo vozes que não existem...';
          const ferimentosCh = ['🩸 Um corte fundo abriu no seu braço e não para de sangrar.', '🦴 Você ouviu o estalo seco: um dedo quebrou.', '🤕 Sua cabeça bateu forte e a visão ficou dobrada por um tempo.', '🦵 Seu tornozelo torceu feio — cada passo agora é uma facada de dor.', '🩹 Um corte na testa faz o sangue escorrer pros seus olhos.', '💀 Uma costela trincou. Respirar fundo virou tortura.', '🖐️ Sua mão foi esmagada contra a parede e dois dedos não mexem mais.', '👁️ Algo arranhou seu rosto perto do olho. Por pouco não cegou.'];
          if (!Array.isArray(ch.ferimentos)) ch.ferimentos = [];
          const ferimentoCh = ferimentosCh[Math.floor(Math.random() * ferimentosCh.length)];
          ch.ferimentos.push(ferimentoCh);
          consequenciaCh += `\n${ferimentoCh}`;
          if (ch.sanidade <= 55 && !temLanternaCh) consequenciaCh += '\n🌀 *Alucinação:* por um segundo você viu seu próprio corpo caído no chão, de olhos abertos, olhando pra você.';
          if (ch.sanidade <= 30) consequenciaCh += '\n😵‍💫 Você tá falando sozinho, rindo sem motivo e respondendo vozes que ninguém mais ouve. Tá ficando maluco.';
        }
        if (ch.raiva >= 70) consequenciaCh += `\n😡 Raiva: *${ch.raiva}%* — você tá a um passo de perder o controle e decidir no desespero.`;
        else if (ch.raiva >= 40) consequenciaCh += `\n😤 Raiva: *${ch.raiva}%* — seu sangue tá fervendo.`;
        else if (ch.raiva > 0) consequenciaCh += `\n😠 Raiva: *${ch.raiva}%*.`;
        if (Math.random() < 0.25) {
          const eventosCh = [
            '🌩️ Um raio caiu perto e revelou um atalho escondido!',
            '🦇 Um enxame de morcegos passou voando e derrubou moedas no chão!',
            '🌫️ A névoa engoliu o caminho por um minuto... quando voltou, tudo tinha mudado de lugar.',
            '🔔 Um sino tocou sozinho ao longe. Alguém — ou algo — sabe que você tá aqui.',
            '🎃 Uma abóbora rolou até seus pés e parou, sorrindo.',
            '👣 Pegadas apareceram do nada, andando ao seu lado... e sumiram.',
            '🕯️ Todas as luzes apagaram por 3 segundos. No escuro, alguém sussurrou seu nome.',
            '⭐ Uma estrela cadente riscou o céu. Faça um pedido rápido!',
            '🏮 A Sants apareceu por um instante com a lanterna, sorriu e sumiu no escuro — ela tá de olho em você.',
            '👑 Haruki passou por você no escuro, com a capa esvoaçando, e sussurrou: "não morre não, mortal."',
          ];
          consequenciaCh += `\n${eventosCh[Math.floor(Math.random() * eventosCh.length)]}`;
        }
        if (ch.sanidade <= 0) {
          ch.mortes = (ch.mortes || 0) + 1;
          try { const jogP2 = jogadorRpg(RPG, remetente); if (!jogP2.paranoia) jogP2.paranoia = { mortes: 0, desistencias: 0, partidas: 0, finais: 0 }; jogP2.paranoia.mortes++; salvarRpg(CAMINHO_RPG, RPG); } catch {}
          ch.sanidade = 50; salvarChoicesAtivos();
          ch.aguardando = false;
          const faseMorte = (ch.ordem || CHOICES_FASES)[ch.fase];
          if (!ch.trocouPersonagem && ch.vidaCompanheiro > 0) {
            ch.trocouPersonagem = true;
            const antigoNome = ch.nomeJogador;
            ch.nomeJogador = ch.companheiro.split(',')[0].replace(/^[^\p{L}]+/u, '').trim();
            await sock.sendMessage(chatId, { text: `${consequenciaCh}\n\n💀 *${antigoNome} MORREU* na fase ${ch.fase + 1}/15...\n\n🌑 Mas a história continua sem você. Agora você é *${ch.companheiro}*, que viu tudo acontecer e precisa terminar o que ${antigoNome} começou — ou morrer tentando.\n🧠 Sanidade: *50%*. Mortes: *${ch.mortes}*\n\n${molduraChoices(ch.historia, ch.fase + 1, textoChoices(ch, faseMorte.texto), faseMorte.opcoes, ecoEscolha(ch) + opiniaoCompanheiro(ch))}` }, { quoted: msg }).catch(() => {});
            return;
          }
          await sock.sendMessage(chatId, { text: `${consequenciaCh}\n\n💀 *VOCÊ MORREU* na fase ${ch.fase + 1}/15...\n\n🌑 Mas a história não te deixa ir. Você acorda de novo no começo da fase ${ch.fase + 1}, com o coração disparado e a lembrança da morte fresca na mente.\n🧠 Sanidade restaurada pra *50%*. Mortes: *${ch.mortes}*\n\n${molduraChoices(ch.historia, ch.fase + 1, textoChoices(ch, faseMorte.texto), faseMorte.opcoes, ecoEscolha(ch) + opiniaoCompanheiro(ch))}` }, { quoted: msg }).catch(() => {});
          return;
        }
        const faseAtualCh = (ch.ordem || CHOICES_FASES)[ch.fase];
        if (!ch.resumo) ch.resumo = [];
        ch.resumo.push(`Fase ${ch.fase + 1}: você escolheu "${faseAtualCh.opcoes[Number(tCh) - 1]}" — ${acertouCh ? 'deu bom ✨' : 'deu ruim 🌑'}`);
        ch.fase++; salvarChoicesAtivos();
        if (ch.fase < CHOICES_FASES.length) {
          ch.aguardando = true;
          await sock.sendMessage(chatId, { text: `📜 *RESUMO DA FASE ${ch.fase}/15*\n\nVocê escolheu: *${faseAtualCh.opcoes[Number(tCh) - 1]}*\n${consequenciaCh}\n\n🧑‍🤝‍🧑 ${ch.companheiro}: ${ch.vidaCompanheiro > 0 ? '❤️'.repeat(ch.vidaCompanheiro) : '💀 morto'}\n🧠 Sanidade: *${Math.max(0, ch.sanidade)}%*${ch.ferimentos && ch.ferimentos.length ? `\n🩸 Ferimentos: ${ch.ferimentos.length}` : ''}${ch.itens.length ? `\n🎒 Itens: ${ch.itens.join(', ')}` : ''}\n\n👻 Quer *continuar* a história ou *desistir*?\nResponde *continuar* ou *desistir*.` }, { quoted: msg }).catch(() => {});
          return;
        }
        choicesPendentes.delete(chaveCh); salvarChoicesAtivos();
        let indiceFinal = ch.pontos <= 2 ? 0 : ch.pontos <= 4 ? 1 : ch.pontos <= 6 ? 2 : ch.pontos <= 9 ? 3 : 4;
        if (ch.itens.length >= 2 && indiceFinal < 4) indiceFinal++;
        if (ch.vidaCompanheiro <= 0 && indiceFinal > 0) indiceFinal--;
        if (ch.sanidade < 40 && indiceFinal > 1) indiceFinal--;
        let final = CHOICES_FINAIS[indiceFinal];
        const finalSecreto = ch.mortes === 0 && ch.vidaCompanheiro > 0 && ch.sanidade >= 70 && ch.itens.length >= 2 && !ch.trocouPersonagem;
        if (finalSecreto) final = { titulo: '🌟 *FINAL SECRETO — O QUE A HISTÓRIA ESCONDIA*', texto: 'Você fez tudo certo: ninguém morreu, sua mente ficou intacta. E então a porta se abre — a família inteira tá lá: Sants com a lanterna, Haruki, Neneca e Haru. Era esse o segredo da história: só quem sobrevive com todo mundo junto vê a família reunida no final.', premio: 50000 };
        let desbloqueadosCh = [];
        try {
          const jogCh = jogadorRpg(RPG, remetente);
          if (!Array.isArray(jogCh.finaisChoices)) jogCh.finaisChoices = [];
          const chaveFinal = finalSecreto ? 'secreto' : String(indiceFinal + 1);
          if (!jogCh.finaisChoices.includes(chaveFinal)) jogCh.finaisChoices.push(chaveFinal);
          desbloqueadosCh = jogCh.finaisChoices;
          if (final.premio > 0) jogCh.moedas += final.premio;
          if (!jogCh.choicesProgresso) jogCh.choicesProgresso = { jogadas: [], zeradas: [] }; if (!jogCh.choicesProgresso.zeradas.includes(ch.historia)) jogCh.choicesProgresso.zeradas.push(ch.historia);
          if (ch.historia.includes('Paranoia')) { if (!jogCh.paranoia) jogCh.paranoia = { mortes: 0, desistencias: 0, partidas: 0, finais: 0 }; jogCh.paranoia.finais++; }
          salvarRpg(CAMINHO_RPG, RPG); // final salva NA HORA: finais, zeradas e premio nao se perdem no reinicio
        } catch {}
        let platinaCh = '';
        try {
          const jogPlat = jogadorRpg(RPG, remetente);
          const zerouTudo = (jogPlat.choicesProgresso?.zeradas || []).length >= CHOICES_HISTORIAS.length;
          const finaisTodos = ['1','2','3','4','5','secreto'].every((k) => (jogPlat.finaisChoices || []).includes(k));
          if (zerouTudo && finaisTodos && !jogPlat.choicesPlatina) {
            jogPlat.choicesPlatina = true;
            jogPlat.moedas += 500000;
            jogPlat.gold = (jogPlat.gold || 0) + 50000;
            if (!jogPlat.titulos) jogPlat.titulos = [];
            if (!jogPlat.titulos.includes('🏆 Lenda do Choices')) jogPlat.titulos.push('🏆 Lenda do Choices');
            salvarRpg(CAMINHO_RPG, RPG); // platina salva NA HORA
            platinaCh = `\n\n🏆🏆🏆 *PLATINA DO CHOICES* 🏆🏆🏆\nVocê zerou TODAS as ${CHOICES_HISTORIAS.length} histórias e desbloqueou TODOS os finais, incluindo o secreto. Ninguém faz isso.\n🪙 Bônus: *500.000 moedas* + *50.000 Gold*\n👑 Título exclusivo desbloqueado: *🏆 Lenda do Choices*\n🌟 A Sants se curva pra você, mortal. Você é a lenda que as histórias temem.`;
          }
        } catch {}
        try { const cardCh = await cardFinalChoices(final, ch.historia, ch.nomeJogador, desbloqueadosCh); if (cardCh) await sock.sendMessage(chatId, { image: cardCh, caption: `${final.titulo} 🏮` }, { quoted: msg }); } catch {}
        await sock.sendMessage(chatId, { text: `${consequenciaCh}\n\n📜 *Resumo da jornada:*\n${(ch.resumo || []).join('\n')}\n\n${final.titulo}\n\n${final.texto}${final.premio ? `\n🪙 Prêmio: *${final.premio} moedas*!` : ''}\n\n${ch.vidaCompanheiro > 0 ? `\n🧑‍🤝‍🧑 ${ch.companheiro} sobreviveu com você!` : `\n🪦 ${ch.companheiro} não voltou...`}\n\n🔓 *Final desbloqueado!* (${desbloqueadosCh.length}/6)\n${['1','2','3','4','5','secreto'].map((k) => desbloqueadosCh.includes(k) ? (k === 'secreto' ? '🌟 Secreto ✅' : `Final ${k} ✅`) : (k === 'secreto' ? '🌟 Secreto 🔒' : `Final ${k} 🔒`)).join(' · ')}\n👻 Tem outros finais escondidos... tenta desbloquear todos, inclusive o *final secreto*. Jogar de novo? #choices${platinaCh}` }, { quoted: msg }).catch(() => {});
        return;
      }
    }
    // Combate contra o chefe da anomalia: responde 1 (forte), 2 (rapido) ou 3 (defender).
    {
      // Acha o chefe mesmo com o identificador trocado (número <-> LID),
      // senão o "1"/"2"/"3" é ignorado em silêncio — mesmo bug da rolagem/vigia.
      const achadoCh = await acharPendenteAnomalia(chefesAnomalia, sock, chatId, remetente, remetenteAlt);
      const chf = achadoCh ? achadoCh.valor : null;
      const chaveCh = achadoCh ? achadoCh.chave : `${chatId}:${remetente}`;
      const tCh = String(texto || '').trim();
      // Escolha antes da luta: ir pra cima ou fugir (fugir nao gasta o chefe do dia).
      if (chf?.escolha && Date.now() - chf.ts < 30 * 60000) {
        if (tCh === '1') {
          // HP da luta é o HP de verdade do jogador (classe + nível + equipamento), não 100 fixo.
          let hpMaxInicio = 100;
          try { hpMaxInicio = estatisticasRpg(jogadorRpg(RPG, remetente)).hpMax; } catch {}
          chf.escolha = false; chf.hpBoss = chf.boss.hp; chf.hpJog = hpMaxInicio; chf.hpMax = hpMaxInicio; chf.escudo = chf.boss.escudo || 0; chf.ts = Date.now();
          try { const jogE = jogadorRpg(RPG, remetente); jogE.anomaliaChefeDia = dataHojeAnomalia(); salvarRpg(CAMINHO_RPG, RPG); } catch {}
          let habInicio = null; try { habInicio = textoHabilidadeClasse(jogadorRpg(RPG, remetente)); } catch {}
          await sock.sendMessage(chatId, { text: `👹 *VOCÊ FOI PRA CIMA DE ${chf.boss.nome}!* 👹\n\nHP dele: *${chf.hpBoss}*. Seu HP: *${hpMaxInicio}*.${habInicio ? `\n${habInicio}` : ''}\n\n*1)* ⚔️ Golpe forte (18-30 de dano)\n*2)* 🗡️ Golpe rápido (10-16, ele pode errar)\n*3)* 🛡️ Defender (dano -70% e +5 HP)\n\nResponde *1*, *2* ou *3*!` }, { quoted: msg }).catch(() => {});
          return;
        }
        if (tCh === '2') {
          if (chf.boss.semFuga) {
            await sock.sendMessage(chatId, { text: `❌ *NÃO DÁ PRA FUGIR DE ${chf.boss.nome}!* ❌\n\nEle bloqueou todas as saídas e tá vindo pra cima de você... não tem escolha: responde *1* e luta!` }, { quoted: msg }).catch(() => {});
            return;
          }
          apagarPendenteAnomalia(chefesAnomalia, chatId, remetente, remetenteAlt, chaveCh);
          await sock.sendMessage(chatId, { text: `🏃 *VOCÊ FUGIU!* 🏃\n\nVocê recuou devagar, sem virar as costas... ${chf.boss.nome} ficou lá, te olhando. Melhor viver pra lutar outro dia. O chefe de hoje continua lá — manda #chefe quando tiver pronto 👻` }, { quoted: msg }).catch(() => {});
          return;
        }
      }
      // Fugir no meio da luta: sai vivo, mas o chefe do dia ja foi.
      if (chf && !chf.escolha && /^(fugir|correr|sair|foge|fujo)$/i.test(tCh) && Date.now() - chf.ts < 30 * 60000) {
        apagarPendenteAnomalia(chefesAnomalia, chatId, remetente, remetenteAlt, chaveCh);
        await sock.sendMessage(chatId, { text: `🏃 *VOCÊ FUGIU NO MEIO DA LUTA!* 🏃\n\nVocê virou e correu... ${chf.boss.nome} ficou rindo na escuridão. O chefe de hoje já foi — volta amanhã 👻` }, { quoted: msg }).catch(() => {});
        return;
      }
      if (chf && !chf.escolha && /^[123]$/.test(tCh) && Date.now() - chf.ts < 30 * 60000) {
        const jogCh = jogadorRpg(RPG, remetente);
        const bonusCh = temLojaAnomalia(jogCh, 'exclusivos', 'lamina') ? 15 : 0;
        let danoCh = 0, textoCh = '';
        if (tCh === '1') { danoCh = 18 + Math.floor(Math.random() * 13) + bonusCh; textoCh = `⚔️ *Golpe forte!* Você acertou *${danoCh}* de dano!`; }
        else if (tCh === '2') { danoCh = 10 + Math.floor(Math.random() * 7) + bonusCh; textoCh = chf.boss.membros ? `🪚 *Você mirou na perna dele!* Acertou *${danoCh}* de dano!` : `🗡️ *Golpe rápido!* Você acertou *${danoCh}* de dano!`; }
        else { textoCh = `🛡️ Você se defendeu!`; }
        if (temPetAtivoAnomalia(jogCh, 'xeno')) { danoCh += Math.round(bonusPetAnomalia(jogCh, 'xeno', 10)); textoCh += ` 👽 Seu Xenomorfo mordeu junto (+10)!`; }
        if (temLojaAnomalia(jogCh, 'armas', 'lanterna-aw')) { danoCh += 10; textoCh += ` 🔦 Sua lanterna queimou a escuridão (+10)!`; }
        const bEqCh = bonusEquipRpgAnomalia(jogCh);
        if (danoCh > 0 && bEqCh.danoChefe > 0) { danoCh += bEqCh.danoChefe; textoCh += ` ⚔️ Sua ${bEqCh.nomeArma} cortou junto (+${bEqCh.danoChefe})!`; }
        // Habilidade da classe: +dano e execução (chefe com pouco HP toma mais dano).
        const habDanoCh = bonusHabilidadeClasse(jogCh, 'dano');
        if (danoCh > 0 && habDanoCh > 0) { const addHabD = Math.round(danoCh * habDanoCh / 100); danoCh += addHabD; textoCh += ` ✨ Sua habilidade somou +${addHabD} de dano!`; }
        const habExecCh = efeitosHabilidadeClasse(jogCh).find((e) => e.tipo === 'execucao');
        if (danoCh > 0 && habExecCh && chf.hpBoss > 0 && chf.hpBoss / chf.boss.hp <= (habExecCh.limiar || 25) / 100) { const addHabE = Math.round(danoCh * (habExecCh.valor || 50) / 100); danoCh += addHabE; textoCh += ` 💀 *${CLASSES_RPG[jogCh.classe]?.habilidade || 'Execução'}!* +${addHabE} de dano!`; }
        if ((chf.escudo || 0) > 0 && danoCh > 0) {
          const danoEsc = danoCh * (temLojaAnomalia(jogCh, 'armas', 'lanterna-aw') ? 2 : 1);
          const absorvido = Math.min(chf.escudo, danoEsc);
          chf.escudo -= absorvido;
          chf.hpBoss -= Math.max(0, danoCh - absorvido);
          textoCh += `\n🌑 O escudo de trevas absorveu *${absorvido}* de dano! (escudo: ${chf.escudo})`;
        } else chf.hpBoss -= danoCh;
        let danoBoss = 0;
        if (chf.hpBoss > 0) {
          if (chf.boss.membros && tCh === '2' && Math.random() < 0.4) { textoCh += `\n🪚 Você cortou a perna dele — o chefe ficou atordoado e não revidou!`; }
          else if (tCh === '2' && Math.random() < 0.5) { textoCh += `\n💨 Você foi rápido demais — o chefe errou o ataque!`; }
          else {
            const habEsquivaCh = bonusHabilidadeClasse(jogCh, 'esquiva');
            if (habEsquivaCh > 0 && Math.random() < habEsquivaCh / 100) { textoCh += `\n💨 Você desviou do golpe do chefe!`; }
            else {
              danoBoss = chf.boss.danoMin + Math.floor(Math.random() * (chf.boss.danoMax - chf.boss.danoMin + 1));
              if (bEqCh.reducaoChefe > 0) { danoBoss = Math.max(1, danoBoss - bEqCh.reducaoChefe); textoCh += ` 🛡️ Sua ${bEqCh.nomeArmadura} absorveu parte do golpe!`; }
              const habReducaoCh = bonusHabilidadeClasse(jogCh, 'reducao');
              if (habReducaoCh > 0) { danoBoss = Math.max(1, Math.round(danoBoss * (1 - habReducaoCh / 100))); textoCh += ` ✨ Sua habilidade reduziu o dano!`; }
              if (tCh === '3') { danoBoss = Math.floor(danoBoss * 0.3); chf.hpJog = Math.min(chf.hpMax || 100, chf.hpJog + 5); }
              chf.hpJog -= danoBoss; textoCh += `\n💥 O chefe revidou com *${danoBoss}* de dano!`;
            }
          }
        }
        // Habilidade da classe: regeneração por rodada (só enquanto os dois estão de pé).
        const habRegenCh = bonusHabilidadeClasse(jogCh, 'regen');
        if (habRegenCh > 0 && chf.hpJog > 0 && chf.hpBoss > 0) { chf.hpJog = Math.min(chf.hpMax || 100, chf.hpJog + habRegenCh); textoCh += `\n💚 Sua habilidade regenerou *${habRegenCh} HP*!`; }
        // Aura amaldicoada: 20% de chance por rodada de te tirar HP ou curar o chefe.
        if (chf.boss.amaldicoado && chf.hpBoss > 0 && chf.hpJog > 0 && Math.random() < 0.2) {
          if (Math.random() < 0.5) { chf.hpJog -= 10; textoCh += `\n💀 A maldição do chefe te atingiu! Você perdeu *10 HP*!`; }
          else { chf.hpBoss = Math.min(chf.boss.hp, chf.hpBoss + 12); textoCh += `\n💀 O chefe se alimentou da maldição e recuperou *12 HP*!`; }
        }
        if (chf.hpBoss <= 0) {
          apagarPendenteAnomalia(chefesAnomalia, chatId, remetente, remetenteAlt, chaveCh);
          try { const jV = jogadorRpg(RPG, remetente); jV.moedas = (jV.moedas || 0) + chf.boss.premioMoedas; jV.gold = (jV.gold || 0) + chf.boss.premioGold; jV.xp = (jV.xp || 0) + 400; if (chf.boss.amaldicoado) { jV.moedas += Math.round(chf.boss.premioMoedas * 0.5); jV.gold += 50; if (!Array.isArray(jV.titulos)) jV.titulos = []; if (!jV.titulos.includes('☠️ Caçador Amaldiçoado')) jV.titulos.push('☠️ Caçador Amaldiçoado'); } if (!Array.isArray(jV.titulos)) jV.titulos = []; if (!jV.titulos.includes(chf.boss.titulo)) jV.titulos.push(chf.boss.titulo); jV.anomaliaChefeVitorias = (jV.anomaliaChefeVitorias || 0) + 1; salvarRpg(CAMINHO_RPG, RPG); } catch {}
          await sock.sendMessage(chatId, { text: `🏆 *CHEFE DERROTADO!* 🏆\n\n${textoCh}\n\n${chf.boss.nome} se desfez em fumaça preta... e deixou um tesouro!\n\n🪙 *${(chf.boss.amaldicoado ? Math.round(chf.boss.premioMoedas * 1.5) : chf.boss.premioMoedas).toLocaleString('pt-BR')} moedas*\n🌟 *${chf.boss.amaldicoado ? chf.boss.premioGold + 50 : chf.boss.premioGold} Gold*\n👑 Título: *${chf.boss.titulo}*${chf.boss.amaldicoado ? '\n☠️ *Bônus amaldiçoado:* +50% de moedas e +50 Gold por derrotar um chefe amaldiçoado! Título: *☠️ Caçador Amaldiçoado*' : ''}` }, { quoted: msg }).catch(() => {});
          return;
        }
        if (chf.hpJog <= 0) {
          apagarPendenteAnomalia(chefesAnomalia, chatId, remetente, remetenteAlt, chaveCh);
          let maldicaoDerrota = '';
          if (chf.boss.amaldicoado) {
            try { const jD = jogadorRpg(RPG, remetente); jD.anomaliaLonga = { tipo: 'maldicao', ate: Date.now() + 3 * 24 * 60 * 60000 }; salvarRpg(CAMINHO_RPG, RPG); maldicaoDerrota = `\n\n🌑 *MALDIÇÃO!* O chefe amaldiçoado te marcou: por *3 dias* seus prêmios da anomalia caem 10%! Vê em #maldicao.`; } catch {}
          }
          await sock.sendMessage(chatId, { text: `💀 *VOCÊ CAIU!* 💀\n\n${textoCh}\n\n${chf.boss.nome} te venceu dessa vez... Ele riu e sumiu na escuridão. Tenta de novo amanhã com #chefe 👻${maldicaoDerrota}` }, { quoted: msg }).catch(() => {});
          return;
        }
        await sock.sendMessage(chatId, { text: `👹 *${chf.boss.nome}*\n\n${textoCh}\n\n❤️ Seu HP: *${Math.max(0, chf.hpJog)}/${chf.hpMax || 100}* · 💀 HP do chefe: *${Math.max(0, chf.hpBoss)}*${(chf.escudo || 0) > 0 ? ` · 🌑 Escudo: *${chf.escudo}*` : ''}\n\nResponde *1* (golpe forte), *2* (golpe rápido${chf.boss.membros ? ' / mira na perna' : ''}) ou *3* (defender)!` }, { quoted: msg }).catch(() => {});
        return;
      } else if (chf && Date.now() - chf.ts >= 30 * 60000) apagarPendenteAnomalia(chefesAnomalia, chatId, remetente, remetenteAlt, chaveCh);
    }
    // Resposta de escolha/labirinto da #anomalia.
    {
      // Acha o labirinto mesmo com o identificador trocado (número <-> LID),
      // senão o "1"/"2" é ignorado em silêncio — mesmo bug da rolagem/vigia.
      const achadoEsc = await acharPendenteAnomalia(escolhasPendentes, sock, chatId, remetente, remetenteAlt);
      const esc = achadoEsc ? achadoEsc.valor : null;
      const chaveEsc = achadoEsc ? achadoEsc.chave : `${chatId}:${remetente}`;
      const tEsc = String(texto || '').trim();
      if (esc && /^[12]$/.test(tEsc) && Date.now() - esc.ts < 10 * 60000) {
        if (!Array.isArray(esc.escolhas)) esc.escolhas = [];
        esc.escolhas.push(tEsc);
        esc.etapa++;
        salvarPendentes();
        const cenario = ESCOLHAS_ANOMALIA[esc.indice];
        if (esc.etapa < cenario.passos.length) {
          const passo = cenario.passos[esc.etapa];
          await sock.sendMessage(chatId, { text: `${cenario.titulo}\n\n${passo.texto}\n\n*1)* ${passo.opcoes[0]}\n*2)* ${passo.opcoes[1]}\n\n👻 Responde *1* ou *2*...` }, { quoted: msg }).catch(() => {});
          return;
        }
        apagarPendenteAnomalia(escolhasPendentes, chatId, remetente, remetenteAlt, chaveEsc);
        if (cenario.titulo.includes('BACKROOMS') && (esc.escolhas || []).join('') === ROTAS_BACKROOMS[Math.min(3, esc.nivelBR || 0)]) {
          const nivelEsc = Math.min(3, esc.nivelBR || 0);
          let premioEsc = 3000 * (nivelEsc + 1);
          let novasEsc = [];
          let notaCeifador = '';
          try {
            const j = jogadorRpg(RPG, remetente);
            if (temPetAtivoAnomalia(j, 'lobo')) premioEsc += Math.round(bonusPetAnomalia(j, 'lobo', 1000));
            if (temLojaAnomalia(j, 'exclusivos', 'dragao')) premioEsc += 3500;
            if (temLojaAnomalia(j, 'exclusivos', 'coroa-rei')) premioEsc += 2000;
            if (temLojaAnomalia(j, 'exclusivos', 'coracao')) premioEsc += 2500;
            if (temLojaAnomalia(j, 'exclusivos', 'carta')) premioEsc += 500;
            if (temPetAtivoAnomalia(j, 'freddy')) premioEsc += Math.round(bonusPetAnomalia(j, 'freddy', 800));
            if (temPetAtivoAnomalia(j, 'scp096')) premioEsc += Math.round(bonusPetAnomalia(j, 'scp096', 1200));
            premioEsc = Math.round(premioEsc * multLongaAnomalia(j));
            if (nivelEsc === 3 && temPetAtivoAnomalia(j, 'wendigo')) premioEsc += Math.round(bonusPetAnomalia(j, 'wendigo', 2000));
            if (temPetAtivoAnomalia(j, 'ceifador')) { premioEsc += Math.round(bonusPetAnomalia(j, 'ceifador', 2000)); if (Math.random() < 0.15 && !perseguicaoAnomalia.has(chaveEsc)) { const entCf = ENTIDADES_ANOMALIA[Math.floor(Math.random() * ENTIDADES_ANOMALIA.length)]; perseguicaoAnomalia.set(chaveEsc, { nome: entCf, ts: Date.now() }); notaCeifador = `\n💀 *${entCf} começou a te seguir...* seu Ceifador cobrou o pedágio!`; } }
            if (dobrarLeshyAnomalia(j)) premioEsc *= 2;
            const bEqEsc = bonusEquipRpgAnomalia(j); if (bEqEsc.premioPct > 0) premioEsc = Math.round(premioEsc * (1 + bEqEsc.premioPct));
            j.moedas = (j.moedas || 0) + premioEsc;
            j.xp = (j.xp || 0) + 200;
            somarCotaAnomalia(j, premioEsc);
            const stEsc = statsAnomalia(j); stEsc.escapes++; stEsc.nivelBR = Math.min(3, nivelEsc + 1);
            novasEsc = verificarInsigniasAnomalia(j); salvarRpg(CAMINHO_RPG, RPG);
          } catch {}
          await sock.sendMessage(chatId, { text: `🟨 *VOCÊ ESCAPOU DOS BACKROOMS — NÍVEL ${nivelEsc}!* 🟨\n\nVocê fez a rota certa e de repente o carpete virou piso normal, o zumbido parou e você tava de volta no grupo, suando frio.\n\n🪙 Você ganhou *${premioEsc.toLocaleString('pt-BR')} moedas* por escapar!${stEsc_nivel(nivelEsc)}${novasEsc.length ? `\n🏅 *Nova insígnia:* ${novasEsc.join(', ')}` : ''}${notaCeifador}\n👻 Poucos conseguem. A entidade ainda tá lá dentro... esperando o próximo.` }, { quoted: msg }).catch(() => {});
          return;
        }
        const finaisBons = [
          '🌅 Você escapou quando o sol nasceu... mas algo te seguiu até em casa.',
          '💰 No fim do caminho, um tesouro amaldiçoado! Você pegou mesmo assim.',
          '👻 A Sants apareceu com a lanterna e te tirou de lá: "quase virou fantasma igual eu!"',
          '🎃 Você venceu a anomalia e ganhou o respeito das criaturas da noite.',
        ];
        const finaisRuins = [
          '🌑 A escuridão te engoliu... você acordou no grupo, sem lembrar de nada.',
          '💀 Era uma armadilha! Você virou parte da anomalia por um minuto.',
          '👁️ Algo te pegou pelo tornozelo. Você escapou, mas perdeu um sapato. E a dignidade.',
        ];
        const achadoMaldEsc = await acharPendenteAnomalia(maldicoesAtivas, sock, chatId, remetente, remetenteAlt);
        const maldEsc = achadoMaldEsc ? achadoMaldEsc.valor : null;
        let chanceFinal = maldEsc && Date.now() - maldEsc.ts < 10 * 60000 ? (maldEsc.tipo === 'ganha' ? 0.85 : 0.35) : 0.6;
        try {
          const jogF = jogadorRpg(RPG, remetente);
          if (temLojaAnomalia(jogF, 'armas', 'faca')) chanceFinal += 0.15;
          if (temLojaAnomalia(jogF, 'armas', 'machado')) chanceFinal += 0.2;
          if (temLojaAnomalia(jogF, 'exclusivos', 'lamina')) chanceFinal += 0.4;
          if (temLojaAnomalia(jogF, 'exclusivos', 'coroa')) chanceFinal += 0.1;
          if (temLojaAnomalia(jogF, 'exclusivos', 'vela')) chanceFinal += 0.05;
          if (temLojaAnomalia(jogF, 'exclusivos', 'vela-negra')) chanceFinal += 0.02;
          if (temPetAtivoAnomalia(jogF, 'morcego')) chanceFinal += bonusPetAnomalia(jogF, 'morcego', 0.1);
          if (temPetAtivoAnomalia(jogF, 'entidade-br')) chanceFinal += bonusPetAnomalia(jogF, 'entidade-br', 0.2);
          if (temPetAtivoAnomalia(jogF, 'pyramid')) chanceFinal += bonusPetAnomalia(jogF, 'pyramid', 0.25);
          chanceFinal += bonusEquipRpgAnomalia(jogF).finalBom;
          chanceFinal = Math.min(0.95, chanceFinal);
        } catch {}
        if (Math.random() < chanceFinal) {
          let premio = 800 + Math.floor(Math.random() * 2200);
          try { const jLb = jogadorRpg(RPG, remetente); if (dobrarLeshyAnomalia(jLb)) premio *= 2; if (temPetAtivoAnomalia(jLb, 'boneco')) { premio += Math.round(bonusPetAnomalia(jLb, 'boneco', 1000)); if (Math.random() < 0.1) premio = Math.max(0, premio - 400); } const bEqLb = bonusEquipRpgAnomalia(jLb); if (bEqLb.premioPct > 0) premio = Math.round(premio * (1 + bEqLb.premioPct)); jLb.moedas += premio; jLb.xp = (jLb.xp || 0) + 120; somarCotaAnomalia(jLb, premio); salvarRpg(CAMINHO_RPG, RPG); } catch {}
          await sock.sendMessage(chatId, { text: `${finaisBons[Math.floor(Math.random() * finaisBons.length)]}\n🪙 Você ganhou *${premio} moedas* por sobreviver!` }, { quoted: msg }).catch(() => {});
        } else {
          let virouBom = false;
          try { if (temPetAtivoAnomalia(jogadorRpg(RPG, remetente), 'seek') && Math.random() < bonusPetAnomalia(jogadorRpg(RPG, remetente), 'seek', 0.3)) virouBom = true; } catch {}
          if (virouBom) {
            const premioSeek = 800 + Math.floor(Math.random() * 1200);
            try { jogadorRpg(RPG, remetente).moedas += premioSeek; salvarRpg(CAMINHO_RPG, RPG); } catch {}
            await sock.sendMessage(chatId, { text: `🚪 *O SEEK TE PERSEGUIU... E VOCÊ ESCAPOU!* 🚪\n\nO final ia ser ruim, mas você correu do Seek, virou no corredor certo e achou a saída!\n🪙 Você ganhou *${premioSeek} moedas* por sobreviver!` }, { quoted: msg }).catch(() => {});
          } else {
            await sock.sendMessage(chatId, { text: finaisRuins[Math.floor(Math.random() * finaisRuins.length)] }, { quoted: msg }).catch(() => {});
          }
        }
        return;
      }
    }
    // Resposta de enigma da #anomalia.
    {
      // Acha o enigma mesmo com o identificador trocado (número <-> LID),
      // senão a resposta é ignorada em silêncio — mesmo bug da rolagem/vigia.
      const achadoEn = await acharPendenteAnomalia(enigmasPendentes, sock, chatId, remetente, remetenteAlt);
      const en = achadoEn ? achadoEn.valor : null;
      const chaveEn = achadoEn ? achadoEn.chave : `${chatId}:${remetente}`;
      const tEn = String(texto || '').trim().toLowerCase();
      if (en && tEn && !tEn.startsWith(PREFIXO) && Date.now() - en.ts < 10 * 60000) {
        const norm = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (en.respostas.some((r) => norm(tEn).includes(norm(r)))) {
          apagarPendenteAnomalia(enigmasPendentes, chatId, remetente, remetenteAlt, chaveEn);
          let premio = 500 + Math.floor(Math.random() * 1500);
          const achadoMaldEn = await acharPendenteAnomalia(maldicoesAtivas, sock, chatId, remetente, remetenteAlt);
          const maldEn = achadoMaldEn ? achadoMaldEn.valor : null;
          let notaMaldEn = '';
          if (maldEn && Date.now() - maldEn.ts < 10 * 60000) {
            if (maldEn.tipo === 'ganha') { premio *= 2; notaMaldEn = `\n💀 O efeito cursed *${maldEn.nome}* dobrou seu prêmio!`; }
            else { premio = Math.floor(premio / 2); notaMaldEn = `\n💀 O efeito cursed *${maldEn.nome}* cortou seu prêmio pela metade...`; }
          }
          let novasEn = [];
          try {
            const jogEn = jogadorRpg(RPG, remetente);
            if (temPetAtivoAnomalia(jogEn, 'fantasminha')) premio += Math.round(bonusPetAnomalia(jogEn, 'fantasminha', 500));
            if (temLojaAnomalia(jogEn, 'exclusivos', 'abobora')) premio += 1500;
            if (temLojaAnomalia(jogEn, 'exclusivos', 'dragao')) { premio += 1000; notaMaldEn += `\n🐉 Seu *Dragão Sombrio* cuspiu +1.000 moedas no prêmio!`; }
            if (temLojaAnomalia(jogEn, 'exclusivos', 'cristal')) premio += 300;
            if (temPetAtivoAnomalia(jogEn, 'slender')) {
              premio += Math.round(bonusPetAnomalia(jogEn, 'slender', 800));
              if (Math.random() < 0.25) {
                jogEn.anomaliaPaginas = (jogEn.anomaliaPaginas || 0) + 1;
                if (jogEn.anomaliaPaginas >= 8) {
                  jogEn.anomaliaPaginas = 0; jogEn.moedas += 5000;
                  if (!Array.isArray(jogEn.titulos)) jogEn.titulos = [];
                  if (!jogEn.titulos.includes('📄 Colecionador de Páginas')) jogEn.titulos.push('📄 Colecionador de Páginas');
                  notaMaldEn += `\n🎩 *8 PÁGINAS!* Seu Slender completou a coleção: +5.000 moedas e o título 📄 Colecionador de Páginas!`;
                } else notaMaldEn += `\n🎩 Seu *Slender* achou uma Página! (${jogEn.anomaliaPaginas}/8)`;
              }
            }
            if (temPetAtivoAnomalia(jogEn, 'enderman') && Math.random() < bonusPetAnomalia(jogEn, 'enderman', 0.2)) { premio *= 2; notaMaldEn += `\n⬛ Seu *Enderman* teleportou o prêmio e dobrou tudo!`; }
            if (temPetAtivoAnomalia(jogEn, 'demonio-fome')) { premio += Math.round(bonusPetAnomalia(jogEn, 'demonio-fome', 1500)); if (Math.random() < 0.1) { premio = Math.max(0, premio - 500); notaMaldEn += `\n😈 Seu *Demônio da Fome* cobrou 500 moedas do prêmio!`; } else notaMaldEn += `\n😈 Seu *Demônio da Fome* te deu +1.500 moedas!`; }
            if (temLojaAnomalia(jogEn, 'exclusivos', 'coroa-rei')) premio *= 4;
            else if (temLojaAnomalia(jogEn, 'exclusivos', 'coroa')) premio *= 2;
            const multEn = multLongaAnomalia(jogEn);
            if (multEn !== 1) { premio = Math.round(premio * multEn); notaMaldEn += multEn > 1 ? `\n✨ Sua *bênção longa* aumentou o prêmio!` : `\n🌑 Sua *maldição longa* diminuiu o prêmio...`; }
            if (dobrarLeshyAnomalia(jogEn)) { premio *= 2; notaMaldEn += `\n🃏 Seu *Leshy* dobrou o prêmio na carta!`; }
            const bEqEn = bonusEquipRpgAnomalia(jogEn); if (bEqEn.premioPct > 0) { premio = Math.round(premio * (1 + bEqEn.premioPct)); notaMaldEn += `\n✨ Seu *${bEqEn.nomeAcessorio}* aumentou o prêmio em ${Math.round(bEqEn.premioPct * 100)}%!`; }
            jogEn.moedas += premio;
            jogEn.xp = (jogEn.xp || 0) + 80;
            somarCotaAnomalia(jogEn, premio);
            const stEn = statsAnomalia(jogEn); stEn.enigmas++;
            novasEn = verificarInsigniasAnomalia(jogEn); salvarRpg(CAMINHO_RPG, RPG);
          } catch {}
          await sock.sendMessage(chatId, { text: `🎉 *ENIGMA DESCOBERTO!* Era *${en.respostas[0]}* mesmo! 👻🏮\n🪙 Você ganhou *${premio} moedas* da anomalia!${notaMaldEn}${novasEn.length ? `\n🏅 *Nova insígnia:* ${novasEn.join(', ')}` : ''}` }, { quoted: msg }).catch(() => {});
          return;
        }
        en.tentativas++;
        const maxTentEn = (() => { try { return temLojaAnomalia(jogadorRpg(RPG, remetente), 'amuletos', 'lua') ? 4 : 3; } catch { return 3; } })();
        if (en.tentativas >= maxTentEn) {
          apagarPendenteAnomalia(enigmasPendentes, chatId, remetente, remetenteAlt, chaveEn);
          await sock.sendMessage(chatId, { text: `🌫️ A anomalia se fechou... a resposta era *${en.respostas[0]}*. Tenta de novo com #anomalia 👻` }, { quoted: msg }).catch(() => {});
          return;
        }
        await sock.sendMessage(chatId, { text: `❌ Não é isso... dica: ${en.dica} (${maxTentEn - en.tentativas} tentativa(s) restante(s))` }, { quoted: msg }).catch(() => {});
        return;
      }
    }
    // Enigma em dupla da #anomaliadupla: so os dois podem responder.
    {
      const duo = duplasAnomalia.get(chatId);
      const tD = String(texto || '').trim().toLowerCase();
      if (duo && tD && !tD.startsWith(PREFIXO) && Date.now() - duo.ts < 10 * 60000 && (remetente === duo.j1 || remetente === duo.j2)) {
        const normD = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (duo.en.respostas.some((r) => normD(tD).includes(normD(r)))) {
          duplasAnomalia.delete(chatId);
          const outroD = remetente === duo.j1 ? duo.j2 : duo.j1;
          try { const jW = jogadorRpg(RPG, remetente); jW.moedas = (jW.moedas || 0) + 1500; jW.xp = (jW.xp || 0) + 100; const stW = statsAnomalia(jW); stW.enigmas++; verificarInsigniasAnomalia(jW); somarCotaAnomalia(jW, 1500); const jP = jogadorRpg(RPG, outroD); jP.moedas = (jP.moedas || 0) + 500; jP.xp = (jP.xp || 0) + 50; somarCotaAnomalia(jP, 500); salvarRpg(CAMINHO_RPG, RPG); } catch {}
          await sock.sendMessage(chatId, { text: `🎉 *ENIGMA EM DUPLA DESCOBERTO!* @${remetente.split('@')[0]} acertou: era *${duo.en.respostas[0]}*!\n🪙 Ele(a) ganhou *1.500 moedas* e o parceiro *500*! 👻🏮`, mentions: [remetente, outroD], quoted: msg }).catch(() => {});
          return;
        }
        duo.tentativas++;
        if (duo.tentativas >= 3) {
          duplasAnomalia.delete(chatId);
          await sock.sendMessage(chatId, { text: `🌫️ A dupla falhou... a resposta era *${duo.en.respostas[0]}*. Tentem de novo com #anomaliadupla 👻` }, { quoted: msg }).catch(() => {});
          return;
        }
        await sock.sendMessage(chatId, { text: `❌ Não é isso... dica: ${duo.en.dica} (${3 - duo.tentativas} tentativa(s) restante(s) pra dupla)` }, { quoted: msg }).catch(() => {});
        return;
      } else if (duo && Date.now() - duo.ts >= 10 * 60000) duplasAnomalia.delete(chatId);
    }
    // Enigma em grupo da #anomaliagrupo: primeiro que acertar ganha.
    {
      const enG = enigmasGrupo.get(chatId);
      const tG = String(texto || '').trim().toLowerCase();
      if (enG && tG && !tG.startsWith(PREFIXO) && Date.now() - enG.ts < 10 * 60000) {
        const normG = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (enG.respostas.some((r) => normG(tG).includes(normG(r)))) {
          enigmasGrupo.delete(chatId);
          try { const jG = jogadorRpg(RPG, remetente); jG.moedas = (jG.moedas || 0) + 2000; jG.xp = (jG.xp || 0) + 100; const stG = statsAnomalia(jG); stG.enigmas++; verificarInsigniasAnomalia(jG); somarCotaAnomalia(jG, 2000); salvarRpg(CAMINHO_RPG, RPG); } catch {}
          await sock.sendMessage(chatId, { text: `🎉 *ENIGMA EM GRUPO DESCOBERTO!* @${remetente.split('@')[0]} acertou: era *${enG.respostas[0]}*!\n🪙 Ele(a) ganhou *2.000 moedas*! 👻🏮`, mentions: [remetente], quoted: msg }).catch(() => {});
          return;
        }
      }
    }
    // Dono/subdona encerra ("chega") ou reabre a conversa entre irmãos.
    if (ehGrupoMsg && souDonoOuSub && texto) {
      const tDono = normalizarTchau(texto);
      if (/^(chega|para|parem|encerrar|tchau)\b/.test(tDono) && tDono.split(' ').length <= 5) {
        encerrarConversaIrmao(chatId);
      } else if (!/\b(nao|para|chega)\b/.test(tDono)
        && /\b(podem conversar|conversar de novo|falar de novo|conversa com (o |seu )?irmao|fala com (o |seu )?irmao|conversem)\b/.test(tDono)) {
        reabrirConversaIrmao(chatId);
      }
    }
    // Dono/subdona perguntando se o Haru tá online: checagem REAL pelo
    // ping interno, antes da IA (ela não pode fingir que vai olhar).
    // Vale natural ("ver se o Haru tá online", "olha dnv" depois de uma
    // checagem recente) e comando (#irmaoonline).
    if (souDonoOuSub && !souIrmao && texto && !CONFIG.botDesligado) {
      const tOnline = normalizarTchau(texto).trim();
      const comandoOnline = new RegExp(`^\\${PREFIXO}(irmaoonline|haruonline)\\b`).test(tOnline)
        || (Array.isArray(CONFIG.multiprefix) && CONFIG.multiprefix.some((pf) => new RegExp(`^\\${pf}(irmaoonline|haruonline)\\b`).test(tOnline)));
      const olharDeNovo = /^(sants[,! ]*)?(olha|ve|checa|confere)( ai)? (dnv|de novo|outra vez|novamente)[.!?]*$/.test(tOnline)
        && Date.now() - (ultimaChecagemIrmaoPorChat.get(chatId) || 0) < 30 * 60000;
      if (comandoOnline || pedidoIrmaoOnline(texto) || olharDeNovo) {
        ultimaChecagemIrmaoPorChat.set(chatId, Date.now());
        const tratOnline = souDono ? 'mestre' : 'mãe';
        await sock.sendMessage(chatId, { text: `👁️ Checando o Haru de verdade agora, ${tratOnline}. Mandei o sinal interno pra ele. 👻` }, { quoted: msg }).catch(() => {});
        const rOnline = await checarIrmaoOnline(sock);
        const textoOnline = rOnline.estado === 'online'
          ? `👁️ O Haru tá online, ${tratOnline}! Respondeu meu sinal em ${Math.max(1, Math.round(rOnline.ms / 1000))}s. 👻`
          : rOnline.estado === 'sem-resposta'
            ? `👁️ O Haru não respondeu meu sinal em ${rOnline.segundos}s, ${tratOnline}. Pode estar caído ou sem rede. 👻`
            : rOnline.estado === 'sem-registro'
              ? `👁️ Não tenho o número do Haru registrado, ${tratOnline}. Registra com ${PREFIXO}setharu <número>. 👻`
              : `👁️ Não consegui mandar o sinal pro Haru, ${tratOnline}. Tenta de novo. 👻`;
        await sock.sendMessage(chatId, { text: textoOnline }, { quoted: msg }).catch(() => {});
        return;
      }
    }
    // Irmão Haru: sem permissão do dono/subdona, ela ignora ele
    // (não conversa, não joga, não obedece alerta). Com permissão,
    // alerta de vigilância dele é decidido por ela aqui.
    if (souIrmao) {
      if (!podeConversarIrmao()) return;
      if (ehGrupoMsg && await processarAlertaIrmao(sock, chatId, texto, msg)) return;
    }
    // Com prefixo (!) ou sem prefixo (D, S, take, ban...).
    // Texto normal de conversa devolve null e o bot ignora em silêncio.
    let interpretado = interpretarComando(texto);
    // Clique nos botões do play (ou responder áudio/vídeo/documento).
    {
      let mBotao = msg.message || {};
      for (let i = 0; i < 4; i++) {
        const dentroBotao = mBotao.viewOnceMessage?.message || mBotao.viewOnceMessageV2?.message
          || mBotao.ephemeralMessage?.message;
        if (!dentroBotao) break;
        mBotao = dentroBotao;
      }
      const respBotao = mBotao.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
        || mBotao.buttonsResponseMessage?.selectedButtonId || '';
      let formatoEscolhido = null;
      try { formatoEscolhido = JSON.parse(respBotao)?.id?.split(':')[1] || null; } catch {}
      if (!formatoEscolhido && String(respBotao).startsWith('playformato:')) formatoEscolhido = String(respBotao).split(':')[1];
      if (!formatoEscolhido) {
        const corpoBotao = String(mBotao.interactiveResponseMessage?.body?.text || mBotao.buttonsResponseMessage?.selectedDisplayText || '');
        const mCorpo = corpoBotao.match(/playformato:(audio|video|documento)/i)
          || corpoBotao.normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/\b(audio|video|documento)\b/i);
        if (mCorpo) formatoEscolhido = mCorpo[1].toLowerCase();
      }
      if (formatoEscolhido) console.log('Play botão clicado:', formatoEscolhido, 'pendente:', playPendente.has(chatId));
      if (!formatoEscolhido && playPendente.has(chatId)
        && /^(audio|áudio|video|vídeo|documento|doc)$/i.test(texto.trim())) {
        formatoEscolhido = texto.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (formatoEscolhido === 'doc') formatoEscolhido = 'documento';
      }
      if (formatoEscolhido) {
        let pendente = playPendente.get(chatId) || CONFIG.playPendente?.[chatId] || null;
        if (!pendente) {
          // Card antigo (antes de reiniciar): pega o link do card citado.
          const citadaBotao = JSON.stringify(mBotao.interactiveResponseMessage?.contextInfo?.quotedMessage || {});
          const urlCitada = citadaBotao.match(/youtube\.com\/watch\?v=[\w-]+/i)?.[0];
          const buscaCitada = urlCitada ? `https://www.${urlCitada}` : null;
          if (buscaCitada) pendente = { busca: buscaCitada, quando: Date.now() };
        }
        if (pendente && Date.now() - pendente.quando < 60 * 60000) {
          interpretado = { comando: 'play', args: [`__formato:${formatoEscolhido}`, pendente.busca], partes: [] };
        }
      }
    }
    if (souIrmao && ehGrupoMsg && (!interpretado || interpretado.comando === 'tchau')) {
      const tsIrmaoGate = timestampMensagemMs(msg);
      if (texto && ehTchauConversa(texto)) {
        // Check + encerrar síncronos (sem await no meio): dois tchaus
        // simultâneos não passam os dois pelo portão.
        if (!deveIgnorarMensagemIrmao(chatId, tsIrmaoGate)) {
          encerrarConversaIrmao(chatId, Date.now(), tsIrmaoGate || Date.now());
          await sock.sendMessage(chatId, { text: 'Tchau, irmãozinho! 👻' }, { quoted: msg }).catch(() => {});
        }
        return;
      }
      // Conversa encerrada: silêncio em todo caminho de conversa
      // (IA, autoresposta, figauto/meme, reação, foto, áudio).
      // Comando/jogo/alerta/sinal interno continuam valendo.
      if (deveIgnorarMensagemIrmao(chatId, tsIrmaoGate)) return;
    }
    // Um chama o outro: resumo/ocorrências é vigia do Haru. Chama o
    // irmão no grupo marcando ele (cooldown + marcador anti-loop).
    // Resumo continua só pro mestre e pra mãe.
    if (ehGrupoMsg && !souIrmao && texto && !/\[SANTS-CHAMA\]|\[HARU-CHAMA\]/.test(texto)) {
      const ctxChama = contextoDaMensagem(msg);
      const idsBotChama = [sock.user?.id, sock.user?.lid].filter(Boolean);
      const chamadoChama = /\bsants\b/i.test(texto)
        || (ctxChama?.mentionedJid || []).some((jid) => idsBotChama.some((id) => mesmoJid(jid, id)))
        || (!!ctxChama?.participant && idsBotChama.some((id) => mesmoJid(ctxChama.participant, id)));
      const pedidoResumo = ['resumo', 'ocorrencias', 'ocorrências'].includes(interpretado?.comando || '')
        || (chamadoChama && /\b(resumo|ocorrencias|ocorrências)\b|o que aconteceu|quem (xingou|quebrou)/i.test(texto));
      if (pedidoResumo) {
        if (!souDonoOuSub) {
          await sock.sendMessage(chatId, {
            text: `👻 @${remetente.split('@')[0]}, o resumo da vigia é só pro mestre e pra mãe. 🏮`,
            mentions: [remetente],
          }, { quoted: msg }).catch(() => {});
          return;
        }
        const irmaoJid = CONFIG.haru || CONFIG.haruLid;
        if (irmaoJid) {
          const chaveChama = `${chatId}:${remetente}`;
          if (Date.now() - (ultimoChamaIrmao.get(chaveChama) || 0) >= 2 * 60000) {
            ultimoChamaIrmao.set(chaveChama, Date.now());
            const tratChama = souDono ? 'mestre' : 'mãe';
            await sock.sendMessage(chatId, {
              text: `👻 ${tratChama}, isso é com meu irmão @${String(irmaoJid).split('@')[0]}. Ei, irmãozinho, manda o resumo da vigia aqui. [SANTS-CHAMA] papel=${souDono ? 'dono' : 'subdona'}`,
              mentions: [irmaoJid],
            }, { quoted: msg }).catch(() => {});
          }
          return;
        }
      }
    }
    // Jogo da velha: só escrever o número (1-9) no grupo já marca,
    // e escrever "resetar" reinicia o jogo.
    if (!interpretado && jogosVelha.has(chatId)) {
      const textoLimpo = (texto || '').trim().toLowerCase();
      const jogoAtual = jogosVelha.get(chatId);
      if (/^[1-9]$/.test(textoLimpo) && jogoAtual.jogadores[jogoAtual.vez] === remetente) {
        interpretado = { comando: 'jogada', args: [textoLimpo], partes: [textoLimpo] };
      } else if (['resetar', 'resetarvelha', 'resetvelha'].includes(textoLimpo)
        && (jogoAtual.jogadores.includes(remetente) || souDonoOuSub)) {
        interpretado = { comando: 'resetvelha', args: [], partes: [] };
      }
    }

    if (!interpretado && ehGrupoMsg && jogosAdedonha.has(chatId)
      && (texto || '').split(',').length >= 3) {
      interpretado = { comando: 'respostadedonha', args: [texto], partes: [texto] };
    }

    // Jogos contra a Sants conversando: durante a partida, a jogada
    // solta já vale — pedra/papel/tesoura no jokenpô, uma letra na
    // forca dela e o número no adivinhar. "desistir" encerra o jogo.
    if (!interpretado && texto) {
      const textoJogo = texto.trim().toLowerCase();
      const partidaJkp = jogosJokenpoSants.get(chatId);
      const jogoNumero = jogosNumeroSants.get(chatId);
      const jogoForcaSants = jogosForca.get(chatId);
      const emojiJkp = { '✊': 'pedra', '✋': 'papel', '✌️': 'tesoura', '✌': 'tesoura' };
      if (partidaJkp && partidaJkp.jogador === remetente
        && (['pedra', 'papel', 'tesoura'].includes(textoJogo) || emojiJkp[textoJogo])) {
        interpretado = { comando: 'jokenpo', args: [emojiJkp[textoJogo] || textoJogo], partes: [] };
      } else if (jogoNumero && jogoNumero.jogador === remetente && /^\d{1,3}$/.test(textoJogo)) {
        interpretado = { comando: 'adivinhar', args: [textoJogo], partes: [] };
      } else if (jogoForcaSants?.contraSants && jogoForcaSants.jogador === remetente
        && /^[a-zà-ÿ]$/.test(textoJogo)) {
        interpretado = { comando: 'chute', args: [textoJogo], partes: [] };
      } else if (textoJogo === 'desistir') {
        if (partidaJkp && partidaJkp.jogador === remetente) interpretado = { comando: 'jokenpo', args: ['desistir'], partes: [] };
        else if (jogoNumero && jogoNumero.jogador === remetente) interpretado = { comando: 'adivinhar', args: ['desistir'], partes: [] };
        else if (jogoForcaSants?.contraSants && jogoForcaSants.jogador === remetente) interpretado = { comando: 'chute', args: ['desistir'], partes: [] };
      }
    }
    if (souIrmao && ehGrupoMsg && interpretado
      && ['velha', 'jokenpo', 'forca', 'adivinhar', 'jogada', 'chute'].includes(interpretado.comando)) {
      const ehInicioJogo = ['velha', 'jokenpo', 'forca', 'adivinhar'].includes(interpretado.comando);
      if (!permitirJogadaIrmao(chatId, ehInicioJogo)) return;
    }

    // Bot desligado (!botoff): ela ignora tudo em silêncio, menos o
    // dono/subdona mandando !boton (ou !botoff/!statusbot).
    if (CONFIG.botDesligado
      && !(souDonoOuSub && ['ligar', 'desligar', 'boton', 'botoff', 'statusbot'].includes(interpretado?.comando))) {
      return;
    }

    // Aluguel manual: com o modo ligado, grupo sem aluguel ativo não usa
    // comandos, IA nem proteções. Dono/subdona sempre passam, para poder
    // ativar de dentro do grupo. Conversa normal fica em silêncio; o aviso
    // só sai quando tentam usar a Sants, no máximo 1x por minuto.
    if (ehGrupoMsg && !podeUsarGrupo({
      obrigatorio: CONFIG.aluguelObrigatorio,
      aluguel: configGrupo(chatId).aluguel,
      souDonoOuSub,
      comando: interpretado?.comando || null,
    })) {
      const ctxAluguel = contextoDaMensagem(msg);
      const idsBotAluguel = [sock.user?.id, sock.user?.lid].filter(Boolean);
      const chamouIA = !!texto && detectarChamadaIA({
        texto,
        ehGrupo: true,
        mencionadoBot: (ctxAluguel?.mentionedJid || []).some((jid) => idsBotAluguel.some((id) => mesmoJid(jid, id))),
        respondeuBot: !!ctxAluguel?.participant && idsBotAluguel.some((id) => mesmoJid(ctxAluguel.participant, id)),
      }).chamar;
      const tentouUsar = !!interpretado || !!msg.message?.stickerMessage || chamouIA;
      const agoraAluguel = Date.now();
      if (tentouUsar && agoraAluguel - (ultimoAvisoAluguelGrupo.get(chatId) || 0) > 60000) {
        ultimoAvisoAluguelGrupo.set(chatId, agoraAluguel);
        await sock.sendMessage(chatId, {
          text: textoStatusAluguel(configGrupo(chatId).aluguel, {
            obrigatorio: true,
            prefixo: PREFIXO,
          }),
        }, { quoted: msg }).catch(() => {});
      }
      return;
    }

    // XP do RPG: conversar rende XP (1x por minuto por pessoa).
    if (texto && Date.now() - (ultimoXpPorUsuario.get(remetente) || 0) > 60000) {
      ultimoXpPorUsuario.set(remetente, Date.now());
      jogadorRpg(RPG, remetente).xp += 5;
      salvarRpgThrottled();
    }
    // Cache para o anti-delete (só onde ele está ligado).
    if (ehGrupoMsg && configGrupo(chatId).antidelete && msg.key.id) {
      const tipoMidia = msg.message?.imageMessage ? 'image'
        : msg.message?.videoMessage ? 'video'
        : msg.message?.audioMessage ? 'audio'
        : msg.message?.stickerMessage ? 'sticker' : null;
      let bufferCache = null;
      if (tipoMidia) {
        try {
          bufferCache = await downloadMediaMessage(msg, 'buffer', {});
          if (bufferCache && bufferCache.length > 20 * 1024 * 1024) bufferCache = null;
        } catch {}
      }
      cacheMensagens.set(`${chatId}:${msg.key.id}`, {
        remetente, texto, tipoMidia, buffer: bufferCache,
      });
      while (cacheMensagens.size > 500) cacheMensagens.delete(cacheMensagens.keys().next().value);
    }

    const apagarAtual = async () => {
      try {
        await sock.sendMessage(chatId, {
          delete: {
            remoteJid: chatId,
            fromMe: false,
            id: msg.key.id,
            ...(remetente ? { participant: remetente } : {}),
          },
        });
        return true;
      } catch {
        return false;
      }
    };
    const avisar = (textoAviso) =>
      sock.sendMessage(chatId, { text: textoAviso, mentions: [remetente] }).catch(() => {});
    if (ehGrupoMsg) {
      const cfgGrupo = configGrupo(chatId);
      // Atividade (para o !inativos) — conta toda mensagem do grupo.
      cfgGrupo.atividade[remetente] = (cfgGrupo.atividade[remetente] || 0) + 1;
      salvarConfigThrottled();
      // Mural da Vergonha: guarda só momentos candidatos, não a conversa toda.
      if (cfgGrupo.mural?.ativo && texto && !texto.startsWith(PREFIXO)) {
        registrarMomentoMural(chatId, remetente, texto);
      }
      if (!souDonoOuSub && !ehHerdeiro(remetente)) {
        // Regra das proteções anti-*: quem quebra é expulso (admins,
        // dono e subdona são isentos da expulsão).
        const blacklistAutomaticaProtecao = async (motivo) => {
          const jaEstava = cfgGrupo.blacklist.includes(remetente);
          if (!jaEstava) { cfgGrupo.blacklist.push(remetente); salvarConfig(); }
          await sincronizarBlacklistLocal(sock, numeroRealSync(remetenteAlt, remetente), 'blacklist-add').catch(() => {});
          const participantesAdm = await participantesDoGrupo(sock, chatId).catch(() => []);
          const admins = participantesAdm.filter((p) => p.admin === 'admin' || p.admin === 'superadmin').map((p) => p.id).filter(Boolean);
          await sock.sendMessage(chatId, {
            text: `🚫 *Lista negra automática*\n@${remetente.split('@')[0]} quebrou a proteção (${motivo}), foi expulso e ${jaEstava ? 'já estava' : 'entrou'} na lista negra. Se voltar, expulso de novo! 👻\nAdmins: ${admins.map((a) => `@${a.split('@')[0]}`).join(' ')}`,
            mentions: [remetente, ...admins],
          }).catch(() => {});
        };
        const expulsarPorProtecao = async (motivo, avisoFalha) => {
          const participantesProtecao = await participantesDoGrupo(sock, chatId).catch(() => []);
          if (ehAdmin(participantesProtecao, remetente)) {
            if (avisoFalha) await avisar(avisoFalha);
            return false;
          }
          try {
            await sock.groupParticipantsUpdate(chatId, [remetente], 'remove');
            await avisar(textoBanido(remetente, motivo));
            await blacklistAutomaticaProtecao(motivo);
            return true;
          } catch {
            if (avisoFalha) await avisar(avisoFalha);
            return false;
          }
        };
        // Vigia do dono/subdona ("fica de olho no @pessoa, se xingar
        // pd banir"): vem ANTES das proteções — senão o antipalavrão
        // advertia e retornava, e a vigia nunca punia. Vale xingamento
        // abreviado (tmnc, vsfdr, fdp...) via temPalavrao.
        {
          const vigias = cfgGrupo.vigiar || {};
          const chaveVig = Object.keys(vigias).find((id) =>
            mesmoJid(id, remetente) || (remetenteAlt && mesmoJid(id, remetenteAlt)));
          if (chaveVig && texto && temPalavrao(textoSemInvisiveis(texto))) {
            const acaoVig = vigias[chaveVig];
            delete vigias[chaveVig];
            salvarConfig();
            await apagarAtual();
            if (acaoVig === 'banir') {
              try {
                await sock.groupParticipantsUpdate(chatId, [remetente], 'remove');
                await avisar(`👻🏮 Eu tava de olho! @${remetente.split('@')[0]} xingou, então a lanterninha apagou pra ele: banido, como mandaram!`);
              } catch {
                if (!cfgGrupo.mutes.includes(remetente)) cfgGrupo.mutes.push(remetente);
                salvarConfig();
                await avisar(`👻 @${remetente.split('@')[0]} xingou e eu tentei banir, mas não consegui — preciso ser admin do grupo. Mutei ele por enquanto. 🏮`);
              }
            } else {
              if (!cfgGrupo.mutes.includes(remetente)) cfgGrupo.mutes.push(remetente);
              if (remetenteAlt && !cfgGrupo.mutes.includes(remetenteAlt)) cfgGrupo.mutes.push(remetenteAlt);
              salvarConfig();
              await avisar(`👻🏮 Eu tava de olho! @${remetente.split('@')[0]} xingou, então foi mutado, como mandaram.`);
            }
            return;
          }
        }
        // Anti-mídia: vídeo/imagem/áudio/documento/contato/figurinha
        // proibidos no grupo — apaga e expulsa quem mandou.
        {
          let conteudoMidia = msg.message || {};
          for (let i = 0; i < 4; i++) {
            const dentro = conteudoMidia.ephemeralMessage?.message
              || conteudoMidia.viewOnceMessage?.message
              || conteudoMidia.viewOnceMessageV2?.message
              || conteudoMidia.documentWithCaptionMessage?.message
              || conteudoMidia.groupStatusMentionMessage?.message
              || conteudoMidia.statusMentionMessage?.message;
            if (!dentro) break;
            conteudoMidia = dentro;
          }
          if (cfgGrupo.antitrava) {
            const tam = (v) => Number(v?.fileLength?.toString?.() || v?.fileLength || 0);
            const ctxs = Object.values(conteudoMidia).map((v)=>v?.contextInfo).filter(Boolean);
            const mencoes = Math.max(0, ...ctxs.map((c)=>(c.mentionedJid||[]).length));
            const ehTrava = texto.length > 3000 || /(.)\1{499,}/s.test(texto) || (texto.match(/[\u0300-\u036f\u200b-\u200f\ufeff]/g)||[]).length > 100 || texto.split('\n').length > 200 || mencoes > 20 || tam(conteudoMidia.documentMessage) > 20*1024*1024 || tam(conteudoMidia.stickerMessage) > 1024*1024 || tam(conteudoMidia.imageMessage) > 20*1024*1024 || tam(conteudoMidia.videoMessage) > 100*1024*1024 || (conteudoMidia.contactMessage?.vcard||'').length > 5000 || (conteudoMidia.contactsArrayMessage?.contacts||[]).length > 20 || (conteudoMidia.pollCreationMessage?.options||[]).length > 12 || Math.abs(conteudoMidia.locationMessage?.degreesLatitude||0)>90 || Math.abs(conteudoMidia.locationMessage?.degreesLongitude||0)>180 || Math.abs(conteudoMidia.liveLocationMessage?.degreesLatitude||0)>90 || Math.abs(conteudoMidia.liveLocationMessage?.degreesLongitude||0)>180 || (conteudoMidia.locationMessage?.name||'').length>500 || (conteudoMidia.locationMessage?.address||'').length>1000 || (conteudoMidia.imageMessage?.width||0)>10000 || (conteudoMidia.imageMessage?.height||0)>10000 || (conteudoMidia.videoMessage?.width||0)>10000 || (conteudoMidia.videoMessage?.height||0)>10000 || (conteudoMidia.videoMessage?.seconds||0)>86400 || (conteudoMidia.audioMessage?.seconds||0)>86400 || tam(conteudoMidia.audioMessage)>50*1024*1024 || !!(msg.message?.groupStatusMentionMessage||msg.message?.statusMentionMessage) || !!conteudoMidia.eventMessage && (conteudoMidia.eventMessage.name||'').length>500;
            if (ehTrava) { const pp = await participantesDoGrupo(sock, chatId).catch(()=>[]); if (!ehAdmin(pp, remetente)) { await apagarAtual(); await expulsarPorProtecao('mandou trava', '🧱 trava não é permitida aqui.'); return; } }
          }
          const antiMidia = [
            ['antivideo', !!(conteudoMidia.videoMessage || conteudoMidia.ptvMessage), 'mandou vídeo no grupo'],
            ['antiimg', !!conteudoMidia.imageMessage, 'mandou imagem no grupo'],
            ['antiaudio', !!conteudoMidia.audioMessage, 'mandou áudio no grupo'],
            ['antidoc', !!conteudoMidia.documentMessage, 'mandou documento no grupo'],
            ['antictt', !!(conteudoMidia.contactMessage || conteudoMidia.contactsArrayMessage), 'mandou contato no grupo'],
            ['antisticker', !!conteudoMidia.stickerMessage, 'mandou figurinha no grupo'],
            ['anticatalogo', !!(conteudoMidia.catalogMessage || conteudoMidia.productMessage), 'mandou catálogo no grupo'],
            ['antiloc', !!(conteudoMidia.locationMessage || conteudoMidia.liveLocationMessage), 'mandou localização no grupo'],
            ['antistatus', !!(msg.message?.groupStatusMentionMessage || msg.message?.statusMentionMessage), 'marcou o status do grupo'],
          ].find(([chave, presente]) => presente && cfgGrupo[chave]);
          if (antiMidia) {
            const participantesMidia = await participantesDoGrupo(sock, chatId).catch(() => []);
            if (!ehAdmin(participantesMidia, remetente)) {
              await apagarAtual();
              await expulsarPorProtecao(antiMidia[2], `🚫 @${remetente.split('@')[0]} esse tipo de mídia não é permitido aqui.`);
              return;
            }
          }
        }
        // Anti-trava: texto gigante é apagado e quem mandou é expulso.
        if (cfgGrupo.antitrava && texto.length > 8000) {
          await apagarAtual();
          await expulsarPorProtecao('mandou texto gigante/trava', `🧱 @${remetente.split('@')[0]} texto gigante/trava não é permitido aqui.`);
          return;
        }
        // Limite de caracteres: texto acima do limite apaga e expulsa.
        if (cfgGrupo.limiteCaracteres > 0 && texto.length > cfgGrupo.limiteCaracteres) {
          await apagarAtual();
          await expulsarPorProtecao(`passou do limite de ${cfgGrupo.limiteCaracteres} caracteres`, `✂️ @${remetente.split('@')[0]} passou do limite de ${cfgGrupo.limiteCaracteres} caracteres.`);
          return;
        }

        // Xingamento pesado direto na Sants: advertência; 3 = ban.
        // Se não conseguir expulsar, muta a pessoa no grupo.
        {
          const textoBaixoXing = texto.toLowerCase();
          const ctxXing = msg.message?.extendedTextMessage?.contextInfo || {};
          const idsBotXing = [sock.user?.id, sock.user?.lid].filter(Boolean);
          const praSants = /\bsants\b/.test(textoBaixoXing)
            || (ctxXing.mentionedJid || []).some((jid) => idsBotXing.some((id) => mesmoJid(jid, id)))
            || (ctxXing.participant && idsBotXing.some((id) => mesmoJid(ctxXing.participant, id)));
          const xingPesado = /(filha da puta|filho da puta|fdp|tmnc|vtnc|tnc|vsf|pqp|krl|tomanocu|tomar no cu|vai tomar no cu|vai se foder|se fode|puta que pariu|caralho|porra|merda|desgra[çc]ada|vagabunda|piranha|arrombada|cuzona|otaria|lixo|in[úu]til|cala a boca|some daqui|te odeio)/i.test(textoBaixoXing);
          if (praSants && xingPesado && !souDonoOuSub && !ehHerdeiro(remetente) && cfgGrupo.donoGrupo !== remetente) {
            const participantesXing = await participantesDoGrupo(sock, chatId).catch(() => []);
            if (!ehAdmin(participantesXing, remetente)) {
              await apagarAtual();
              const frasesXingSants = {
                advertencia: ['A lanterninha apagou pra você, mortal!', 'A fantasminha não gostou nada disso!', 'Cuidado, meu mestre não gosta de quem me xinga!'],
                mute: ['Silêncio no meu cemitério!', 'Apaguei sua voz com a lanterninha!', 'Fica quietinho aí, mortal!'],
                ban: ['Fora do meu grupo, mortal!', 'A fantasminha te expulsou pra escuridão!', 'Portões fechados pra você!'],
              };
              const fraseXing = (tipo) => frasesXingSants[tipo][Math.floor(Math.random() * frasesXingSants[tipo].length)];
              const qtdXing = (textoBaixoXing.match(/filha da puta|filho da puta|fdp|tmnc|vtnc|tnc|vsf|pqp|krl|tomar no cu|vai se foder|puta que pariu|caralho|porra|merda|desgra[çc]ada|vagabunda|piranha|arrombada/g) || []).length;
              const sorteioXing = Math.random();
              const banDiretoXing = qtdXing >= 2 ? sorteioXing < 0.5 : sorteioXing < 0.15;
              const mutaDiretoXing = !banDiretoXing && (qtdXing >= 2 || sorteioXing < 0.3);
              const nAdvSants = await registrarAdvertenciaCompartilhada(sock, cfgGrupo, remetente, remetenteAlt, banDiretoXing ? 3 : null);
              salvarConfig();
              if (mutaDiretoXing && nAdvSants < 3) {
                if (!cfgGrupo.mutes.includes(remetente)) cfgGrupo.mutes.push(remetente);
                salvarConfig();
                await avisar(`🔇 @${remetente.split('@')[0]} mutado por xingar a Sants! ${fraseXing('mute')} Advertência (${nAdvSants}/3).`);
              } else if (nAdvSants >= 3) {
                delete cfgGrupo.advertencias[remetente];
                salvarConfig();
                try {
                  await sock.groupParticipantsUpdate(chatId, [remetente], 'remove');
                  await avisar(`${textoBanido(remetente, '3 advertências (xingou a Sants)')} ${fraseXing('ban')}`);
                  await blacklistAutomaticaProtecao('3 advertências (xingou a Sants)');
                } catch {
                  if (!cfgGrupo.mutes.includes(remetente)) cfgGrupo.mutes.push(remetente);
                  salvarConfig();
                  await avisar(`🔇 @${remetente.split('@')[0]} mutado por xingar a Sants sem parar! ${fraseXing('mute')}`);
                }
              } else {
                await avisar(`⚠️ @${remetente.split('@')[0]} não xinga a Sants assim! ${fraseXing('advertencia')} Advertência (${nAdvSants}/3). Na terceira é ban!`);
              }
              return;
            }
          }
        }
        // Anti-spam: 5 mensagens em 8 segundos = flood.
        if (cfgGrupo.antispam) {
          const chaveSpam = `${chatId}:${remetente}`;
          const agoraSpam = Date.now();
          const recentes = (historicoSpam.get(chaveSpam) || []).filter((t) => agoraSpam - t < 8000);
          recentes.push(agoraSpam);
          historicoSpam.set(chaveSpam, recentes);
          if (recentes.length >= 5) {
            await apagarAtual();
            if (recentes.length === 5) {
              // Anti-spam dá advertência; 3 advertências = ban.
              const participantesSpam = await participantesDoGrupo(sock, chatId).catch(() => []);
              if (ehAdmin(participantesSpam, remetente)) {
                await avisar(`🚫 @${remetente.split('@')[0]} para de floodar o grupo!`);
              } else {
                const nAdvSpam = await registrarAdvertenciaCompartilhada(sock, cfgGrupo, remetente, remetenteAlt);
                salvarConfig();
                if (nAdvSpam >= 3) {
                  delete cfgGrupo.advertencias[remetente];
                  salvarConfig();
                  try {
                    await sock.groupParticipantsUpdate(chatId, [remetente], 'remove');
                    await avisar(textoBanido(remetente, '3 advertências (spam)'));
                    await blacklistAutomaticaProtecao('3 advertências (spam)');
                  } catch {
                    await avisar(`🚫 @${remetente.split('@')[0]} para de floodar o grupo!`);
                  }
                } else {
                  await avisar(`⚠️ @${remetente.split('@')[0]} flood/spam: advertência (${nAdvSpam}/3). Na terceira é ban!`);
                }
              }
            }
            return;
          }
        }
        // Mute / blacklist: a mensagem é apagada (o bot precisa ser admin).
        if (cfgGrupo.mutes.includes(remetente) || cfgGrupo.blacklist.includes(remetente) || (numeroRealSync(remetenteAlt, remetente) && (garantirSyncIrmaos().blacklistCompartilhada || []).includes(numeroRealSync(remetenteAlt, remetente)))) {
          await apagarAtual();
          // Mute do "tá chato, pode banir": continuar mandando mensagem
          // (5 em 5 minutos) vira ban de verdade. Dono/subdona e herdeiro
          // nem entram aqui (bloco acima); admin é imune ao ban.
          const vigiaChato = cfgGrupo.muteChato?.[remetente];
          if (vigiaChato && cfgGrupo.mutes.includes(remetente)
            && !(remetenteAlt && ehHerdeiro(remetenteAlt))) {
            const agoraChato = Date.now();
            vigiaChato.tentativas = (vigiaChato.tentativas || [])
              .filter((t) => agoraChato - t < 5 * 60 * 1000);
            vigiaChato.tentativas.push(agoraChato);
            if (vigiaChato.tentativas.length >= 5) {
              delete cfgGrupo.muteChato[remetente];
              cfgGrupo.mutes = cfgGrupo.mutes.filter((id) => id !== remetente);
              salvarConfig();
              const participantesChato = await participantesDoGrupo(sock, chatId).catch(() => []);
              if (!ehAdmin(participantesChato, remetente)) {
                try {
                  await sock.groupParticipantsUpdate(chatId, [remetente], 'remove');
                  await avisar(`👻🏮 Eu avisei! @${remetente.split('@')[0]} foi mutado pra se acalmar, continuou mandando mensagem e a lanterninha apagou pra ele: banido!`);
                  await blacklistAutomaticaProtecao('continuou mandando mensagem depois do mute');
                } catch {
                  // Sem conseguir expulsar, volta pro mute e tenta de novo
                  // depois de outras 5 mensagens.
                  if (!cfgGrupo.mutes.includes(remetente)) cfgGrupo.mutes.push(remetente);
                  cfgGrupo.muteChato[remetente] = { desde: Date.now(), tentativas: [] };
                  salvarConfig();
                  await avisar(`👻 @${remetente.split('@')[0]} continuou mandando mensagem mesmo mutado, mas não consegui banir. Preciso ser admin do grupo.`);
                }
              }
            } else {
              salvarConfig();
              if (vigiaChato.tentativas.length === 4) {
                await avisar(`👻 @${remetente.split('@')[0]} tá mutado e continua mandando mensagem... mais uma em 5 minutos e eu bano de verdade! 🏮`);
              }
            }
          }
          return;
        }
        // Filtros de texto (só se a mensagem tem texto/legenda).
        const textoBrutoFiltro = extrairTexto(msg);
        const textoFiltro = textoSemInvisiveis(textoBrutoFiltro);
        const precisaChecarAdmin =
          (cfgGrupo.antilink && LINK_REGEX.test(textoFiltro)) ||
          (cfgGrupo.antilink2 && LINK2_REGEX.test(textoFiltro)) ||
          (cfgGrupo.antilinkgp && /chat\.whatsapp\.com/i.test(textoFiltro)) ||
          (cfgGrupo.antipay && PAGAMENTO_REGEX.test(textoFiltro)) ||
          (cfgGrupo.antifantasma && (ehMensagemFantasma(textoBrutoFiltro) || temMuitosInvisiveis(textoBrutoFiltro))) ||
          (cfgGrupo.antipalavrao && temPalavrao(textoFiltro));
        if (precisaChecarAdmin) {
          const participantes = await participantesDoGrupo(sock, chatId);
          if (!ehAdmin(participantes, remetente)) {
            if ((cfgGrupo.antilink && LINK_REGEX.test(textoFiltro)) || (cfgGrupo.antilink2 && LINK2_REGEX.test(textoFiltro)) || (cfgGrupo.antilinkgp && /chat\.whatsapp\.com/i.test(textoFiltro))) {
              // Anti-link bane: apaga a mensagem e expulsa quem mandou.
              // Se o bot não for admin e não conseguir expulsar, a
              // mensagem continua apagada e fica só o aviso.
              await apagarAtual(); {
                try {
                  await sock.groupParticipantsUpdate(chatId, [remetente], 'remove');
                  await avisar(textoBanido(remetente, 'mandou link no grupo'));
                    await blacklistAutomaticaProtecao('mandou link no grupo');
                } catch {
                  await avisar(`🔗 @${remetente.split('@')[0]} links não são permitidos aqui.`);
                }
              }
            } else if (cfgGrupo.antipay && PAGAMENTO_REGEX.test(textoFiltro)) {
              // Anti-pay bane: apaga a mensagem e expulsa quem mandou.
              // Se o bot não for admin e não conseguir expulsar, a
              // mensagem continua apagada e fica só o aviso.
              await apagarAtual(); {
                try {
                  await sock.groupParticipantsUpdate(chatId, [remetente], 'remove');
                  await avisar(textoBanido(remetente, 'mensagem de pagamento'));
                    await blacklistAutomaticaProtecao('mensagem de pagamento');
                } catch {
                  await avisar(`💸 @${remetente.split('@')[0]} mensagens de pagamento não são permitidas aqui.`);
                }
              }
            } else if (cfgGrupo.antifantasma && (ehMensagemFantasma(textoBrutoFiltro) || temMuitosInvisiveis(textoBrutoFiltro))) {
              // Anti-fantasma bane: apaga a mensagem e expulsa quem mandou.
              await apagarAtual(); {
                try {
                  await sock.groupParticipantsUpdate(chatId, [remetente], 'remove');
                  await avisar(textoBanido(remetente, 'mensagem invisível'));
                    await blacklistAutomaticaProtecao('mensagem invisível');
                } catch {
                  await avisar(`👻 @${remetente.split('@')[0]} mensagens invisíveis não são permitidas aqui.`);
                }
              }
            } else if (cfgGrupo.antipalavrao && temPalavrao(textoFiltro)) {
              // Anti-palavrão: apaga e dá advertência; 3 advertências = ban.
              await apagarAtual(); {
                const nAdvXing = await registrarAdvertenciaCompartilhada(sock, cfgGrupo, remetente, remetenteAlt);
                salvarConfig();
                if (nAdvXing >= 3) {
                  delete cfgGrupo.advertencias[remetente];
                  salvarConfig();
                  try {
                    await sock.groupParticipantsUpdate(chatId, [remetente], 'remove');
                    await avisar(textoBanido(remetente, '3 advertências (palavrão)'));
                    await blacklistAutomaticaProtecao('3 advertências (palavrão)');
                  } catch {
                    await avisar(`🤬 @${remetente.split('@')[0]} sem palavrão no grupo, mortal!`);
                  }
                } else {
                  await avisar(`⚠️ @${remetente.split('@')[0]} palavrão: advertência (${nAdvXing}/3). Na terceira é ban!`);
                }
              }
            }
            return;
          }
        }
      }
    }
    // Cooldown do grupo (!cooldown): intervalo mínimo entre comandos
    // da mesma pessoa. O aviso de espera sai no máximo 1x a cada 5s.
    if (interpretado && ehGrupoMsg) {
      const cfgCd = configGrupo(chatId);
      if (cfgCd.cooldownSeg > 0 && !souDonoOuSub) {
        const chaveCd = `${chatId}:${remetente}`;
        const agoraCd = Date.now();
        const ultimoCd = ultimoComandoPorUsuario.get(chaveCd) || 0;
        const faltaCd = Math.ceil((cfgCd.cooldownSeg * 1000 - (agoraCd - ultimoCd)) / 1000);
        if (faltaCd > 0) {
          const ultimoAvisoCd = ultimoAvisoCooldown.get(chaveCd) || 0;
          if (agoraCd - ultimoAvisoCd > 5000) {
            ultimoAvisoCooldown.set(chaveCd, agoraCd);
            await sock.sendMessage(chatId, { text: `⏳ @${remetente.split('@')[0]} aguarde ${faltaCd}s para usar outro comando.`, mentions: [remetente] }).catch(() => {});
          }
          return;
        }
        ultimoComandoPorUsuario.set(chaveCd, agoraCd);
      }
    }

    // Foto/vídeo pra ela olhar: legenda chamando ela ou no PV.
    if (!interpretado && (msg.message?.imageMessage || msg.message?.videoMessage)) {
      const legendaMidia = msg.message.imageMessage?.caption || msg.message.videoMessage?.caption || '';
      if (!ehGrupoMsg || /sants|olha|v[eê] isso|o que (?:é|e) isso/i.test(legendaMidia)) {
        try {
          const bufMidia = await downloadMediaMessage(msg, 'buffer', {});
          if (bufMidia && bufMidia.length < 15 * 1024 * 1024) {
            const mimeMidia = msg.message.imageMessage?.mimetype || msg.message.videoMessage?.mimetype || 'image/jpeg';
            const comentario = await analisarMidiaIA(bufMidia, mimeMidia, legendaMidia);
            await sock.sendMessage(chatId, { text: comentario }, { quoted: msg });
            return;
          }
        } catch {}
      }
    }

    // Respondendo uma foto/vídeo chamando ela: ela olha a mídia citada.
    if (!interpretado && texto && /sants|foto|v[ií]deo|olha/i.test(texto)) {
      const citadaMidia = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      if (citadaMidia?.imageMessage || citadaMidia?.videoMessage) {
        try {
          const bufCitada = await downloadMediaMessage({ message: citadaMidia }, 'buffer', {});
          if (bufCitada && bufCitada.length < 15 * 1024 * 1024) {
            const mimeCitada = citadaMidia.imageMessage?.mimetype || citadaMidia.videoMessage?.mimetype || 'image/jpeg';
            const comentarioCitada = await analisarMidiaIA(bufCitada, mimeCitada, texto);
            await sock.sendMessage(chatId, { text: comentarioCitada }, { quoted: msg });
            return;
          }
        } catch {}
      }
    }
    // Autofigu: imagem sem comando vira figurinha sozinha.
    if (!interpretado && ehGrupoMsg && msg.message?.imageMessage) {
      const cfgAf = configGrupo(chatId);
      if (cfgAf.autofigu && !souDonoOuSub) {
        try {
          const bufAf = await downloadMediaMessage(msg, 'buffer', {});
          const webpAf = bufAf ? await converterParaSticker(bufAf) : null;
          if (webpAf) await sock.sendMessage(chatId, { sticker: escreverExifFigurinha(webpAf, 'Sants Bot', 'Sants') }, { quoted: msg });
        } catch {}
        return;
      }
    }
    // Banir com a figurinha BANIDO! — vem antes do parse de comandos,
    // porque figurinha não tem texto e o interpretador devolveria null.
    // Um admin responde a mensagem de alguém com a fig de banido (ou
    // manda a fig marcando a pessoa) e o bot expulsa ela do grupo.
    // A fig é reconhecida pelo hash do arquivo (fileSha256): só a fig
    // de banido dispara isso, qualquer outra figurinha é ignorada.
    // Modo só dono (!mododono): no grupo, só o dono usa os comandos
    // (e o ban por figurinha). As proteções automáticas (anti-link etc.)
    // continuam valendo para todo mundo.
    const stickerMsg = msg.message?.stickerMessage;
    if (ehGrupoMsg && configGrupo(chatId).soDono && !souDono && (interpretado || stickerMsg)) {
      await sock.sendMessage(chatId, {
        text: `👑 @${remetente.split('@')[0]} o bot está no modo só dono neste grupo.`,
        mentions: [remetente],
      }).catch(() => {});
      return;
    }
    // Modo só adm (!soadm on): no grupo, só admins (e dono/subdona)
    // usam os comandos do bot. Proteções automáticas continuam.
    if (ehGrupoMsg && configGrupo(chatId).soAdm && !souDonoOuSub && (interpretado || stickerMsg)
      && interpretado?.comando !== 'soadm') {
      const participantesSoAdm = await participantesDoGrupo(sock, chatId).catch(() => []);
      if (!ehAdmin(participantesSoAdm, remetente) && !(remetenteAlt && ehAdmin(participantesSoAdm, remetenteAlt))) {
        return; // silêncio: avisar toda hora polui o grupo
      }
    }
    if (stickerMsg) {
      const hashFigBan = await obterHashFigBan();
      if (hashFigBan && ehFigBan(stickerMsg, hashFigBan)) {
        // responder ainda não existe aqui, então manda direto.
        const responderFig = (textoResposta, opcoes = {}) =>
          sock.sendMessage(chatId, { text: comPrefixo(textoResposta, PREFIXO), ...opcoes }, { quoted: msg.__quoted || msg });
        if (!ehGrupo(chatId)) {
          await responderFig('🛡️ O ban com figurinha só funciona em grupo.');
          return;
        }
        const participantes = await participantesDoGrupo(sock, chatId);
        if (!ehAdminOuDono(participantes)) {
          await responderFig('🛡️ Só admins do grupo podem banir com a figurinha.');
          return;
        }
        const alvo = extrairAlvo(msg, []);
        if (!alvo) {
          await responderFig('🛡️ Responda a mensagem da pessoa com a figurinha de banido (ou marque ela) para banir.');
          return;
        }
        if (alvo === remetente) {
          await responderFig('😅 Você não pode se dar kick, mortal!');
          return;
        }
        if (alvo === sock.user?.id) {
          await responderFig('😅 Não posso dar kick em mim mesmo, mortal!');
          return;
        }
        const protegidoFig = await motivoProtegido(sock, alvo);
        if (protegidoFig === 'dono') {
          await responderFig('👑 Não vou banir meu mestre!');
          return;
        }
        if (protegidoFig === 'subdona') {
          await responderFig('🤝 Não vou banir uma subdona do bot!');
          return;
        }
        try {
          await sock.groupParticipantsUpdate(chatId, [alvo], 'remove');
          await responderFig(textoBanido(alvo), { mentions: [alvo] });
        } catch {
          await responderFig('⚠️ Não consegui remover. O bot também precisa ser admin do grupo.');
        }
        return;
      }
      // Qualquer outra figurinha: não é comando, o bot ignora em silêncio.
      return;
    }

    // Áudio de voz: ela ouve, transcreve e responde como Sants.
    // No privado sempre; no grupo, só respondendo/marcando ela (para
    // não ouvir a conversa inteira do grupo) e com a IA ligada.
    if (!interpretado && msg.message?.audioMessage) {
      const ctxAudio = msg.message.audioMessage.contextInfo || {};
      const idsBotAudio = [sock.user?.id, sock.user?.lid].filter(Boolean);
      const chamouBotAudio = !ehGrupoMsg
        || (ctxAudio.mentionedJid || []).some((jid) => idsBotAudio.some((id) => mesmoJid(jid, id)))
        || (ctxAudio.participant && idsBotAudio.some((id) => mesmoJid(ctxAudio.participant, id)));
      const iaLigadaAudio = !ehGrupoMsg || configGrupo(chatId).ia !== false;
      const respeitaModoDonoAudio = !(ehGrupoMsg && configGrupo(chatId).soDono && !souDono);
      if (chamouBotAudio && iaLigadaAudio && respeitaModoDonoAudio && iaConfigurada()) {
        try {
          const segundosAudio = msg.message.audioMessage.seconds || 0;
          if (segundosAudio > 300) {
            await sock.sendMessage(chatId, { text: '🎧 Esse áudio é longo demais pra mim ouvir (máx. 5 minutos).' }, { quoted: msg });
            return;
          }
          const bufferAudio = await downloadMediaMessage(msg, 'buffer', {});
          let transcricao = '';
          for (let tentativa = 0; tentativa < 3 && !transcricao.trim(); tentativa++) {
            transcricao = await transcreverAudioIA(bufferAudio, msg.message.audioMessage.mimetype || 'audio/ogg').catch(() => '');
          }
          if (!transcricao.trim() || transcricao.includes('[inaudível]')) {
            await enviarVozSants(sock, chatId, msg, 'Oi! Não entendi seu áudio direito. Manda de novo pra mim?');
            return;
          }
          await conversarComIA({
            sock, msg, chatId, remetente,
            textoUsuario: `[A pessoa mandou um áudio dizendo: ${transcricao.slice(0, 1200)}]`,
            nome: String(msg.pushName || '').trim().slice(0, 40),
            papel: souDono ? 'dono' : souDonoOuSub ? 'subdona' : souIrmao ? 'irmao' : 'membro',
            ehGrupoMsg,
            responderAudio: true,
          });
        } catch (erro) {
          console.error('Erro ao ouvir áudio:', erro?.message || erro);
          await sock.sendMessage(chatId, { text: '🎧 Não consegui ouvir esse áudio agora. Tenta de novo?' }, { quoted: msg }).catch(() => {});
        }
        return;
      }
      if (ehGrupoMsg) return;
    }

    // Auto-respostas do grupo (!autoresposta): gatilho no texto.
    if (!interpretado && texto && ehGrupoMsg) {
      const respostas = configGrupo(chatId).autorespostas || {};
      const textoBaixo = texto.toLowerCase();
      for (const [gatilho, resposta] of Object.entries(respostas)) {
        if (gatilho && textoBaixo.includes(gatilho)) {
          await sock.sendMessage(chatId, { text: resposta }, { quoted: msg }).catch(() => {});
          return;
        }
      }
    }



    // Dono respondendo recado: "responde que ..." no PV dela entrega
    // a resposta pra quem mandou o último recado.
    if (texto && souDono && !ehGrupoMsg && !interpretado) {
      const mResp = texto.match(/^(?:sants[, ]*)?(?:responde|responder|manda resposta|entrega minha resposta)\b\s*(?:pra ela|pra ele|pra pessoa)?\s*(?:que|:)?\s*(.+)/i);
      // Citando a mensagem do recado, a resposta vai pra quem mandou
      // (a menção dentro do recado), mesmo se o recado for antigo.
      const citadaRec = textoDaMensagemCitada(msg);
      const ehCitacaoRecado = /recado para você/i.test(citadaRec);
      // A citação não traz as menções do recado original: lê quem
      // mandou do próprio texto citado ("De: ... (@Momor)" / @número).
      const numCitada = citadaRec.match(/@(\d{10,})/);
      const destinoCitada = !ehCitacaoRecado ? null
        : numCitada ? `${numCitada[1]}@s.whatsapp.net`
        : /momor|neneca/i.test(citadaRec)
          ? (CONFIG.subdonos || []).find((j) => String(j).endsWith('@s.whatsapp.net'))
          : null;
      const destinoResp = destinoCitada || CONFIG.ultimoRecadoDe;
      const textoResp = mResp ? mResp[1].trim() : (ehCitacaoRecado ? texto.trim() : null);
      if (textoResp && destinoResp) {
        try {
          await sock.sendMessage(destinoResp, {
            text: `💌 *Resposta do meu mestre:*\n\n"${textoResp.slice(0, 1000)}"`,
          });
          // Respondido, o recado some: não fica pra responder de novo.
          if (CONFIG.ultimoRecadoDe === destinoResp) CONFIG.ultimoRecadoDe = null;
          for (const gRec of Object.values(CONFIG.grupos || {})) {
            if (Array.isArray(gRec.recadosPendentes)) gRec.recadosPendentes = gRec.recadosPendentes.filter((r) => r.de !== destinoResp);
          }
          salvarConfig();
          await sock.sendMessage(chatId, { text: '💌 Pronto, mestre! Entreguei sua resposta.' }, { quoted: msg }).catch(() => {});
        } catch {
          await sock.sendMessage(chatId, { text: '💌 Não consegui entregar sua resposta agora, mestre.' }, { quoted: msg }).catch(() => {});
        }
        return;
      }
      if (mResp && !destinoResp) {
        await sock.sendMessage(chatId, { text: '💌 Não tenho nenhum recado recente pra responder, mestre. Cita a mensagem do recado que eu entrego.' }, { quoted: msg }).catch(() => {});
        return;
      }
    }

    // Dono/subdona perguntando se tem recado: responde de verdade
    // olhando os pendentes guardados, sem a IA inventar que não tem.
    if (texto && souDono && !interpretado
      && /(?:tem|têm|chegou|algum|alguma|quais|meus|minhas)[^.!?]*recado|recado[^.!?]*(?:pra mim|para mim|meu|minha)/i.test(texto)) {
      const todosRecados = [];
      for (const gRec of Object.values(CONFIG.grupos || {})) {
        for (const r of (gRec.recadosPendentes || [])) todosRecados.push(r);
        gRec.recadosPendentes = [];
      }
      // Só o recado mais novo de cada pessoa, não todos que ela já mandou.
      const ultimoPorPessoa = new Map();
      for (const r of todosRecados) ultimoPorPessoa.set(r.de || r.nome || Math.random(), r);
      todosRecados.length = 0;
      todosRecados.push(...ultimoPorPessoa.values());
      if (todosRecados.length) salvarConfig();
      const rotuloQuem = souDono ? 'mestre' : 'mãe';
      await sock.sendMessage(chatId, {
        text: todosRecados.length
          ? `💌 Tem sim, ${rotuloQuem}! Guardaram pra você:\n\n${todosRecados.map((r) => `De ${r.nome || 'alguém'} (@${String(r.de || '').split('@')[0]}): "${r.texto}"`).join('\n\n')}`
          : `💌 Não tem nenhum recado guardado agora, ${rotuloQuem}. Quando mandarem, eu entrego no seu PV na hora.`,
        mentions: todosRecados.map((r) => r.de).filter(Boolean),
      }, { quoted: msg }).catch(() => {});
      return;
    }

    // Recado para dono/subdona: entrega de verdade no PV na hora,
    // em vez de guardar e a IA só prometer que vai mandar.
    if (texto && (!interpretado || interpretado.comando === 'recado')) {
      const mRec = texto.match(/(?:manda|envia|fala|diz|avisa|passa|entrega|recado)\b[^.!?]*?\b(?:pro|pra|para|ao|a)\s+(?:o\s+|a\s+|teu\s+|seu\s+|tua\s+|sua\s+)?(dono|mestre|haruki|subdona|chefinha|mãe|mainha|momor|neneca)\b\s*(?:que|:)?\s*(.+)/i);
      const alvoRecado = 'dono'; // recado só notifica o dono, nunca a subdona
      const mRecPv = !ehGrupoMsg && !mRec
        ? texto.match(/(?:manda|envia|fala|diz|avisa|passa|entrega)(?:\s+recado)?\s+(?:pra|pro|para)\s+ele\b\s*(?:que|:)?\s*(.+)|^recado\s*:\s*(.+)/i)
        : null;
      const textoRecado = interpretado?.comando === 'recado'
        ? interpretado.args.join(' ').trim()
        : (mRec ? mRec[2].trim() : (mRecPv ? (mRecPv[1] || mRecPv[2]).trim() : null));
      const destinoRecado = alvoRecado === 'subdona'
        ? (CONFIG.subdonos || []).find((j) => String(j).endsWith('@s.whatsapp.net'))
        : CONFIG.dono;
      const souAlvoRecado = alvoRecado === 'subdona' ? (souDonoOuSub && !souDono) : souDono;
      if (textoRecado && destinoRecado && !souAlvoRecado) {
        const nomeRemetente = String(msg.pushName || '').trim().slice(0, 40);
        const rotuloAlvo = alvoRecado === 'subdona' ? 'minha mãe' : 'meu mestre';
        try {
          // Recado da subdona: só o dono é notificado. Recado de
          // qualquer outra pessoa: dono e subdona são notificados.
          const souSubRecado = souDonoOuSub && !souDono;
          const jidSubRecado = (CONFIG.subdonos || []).find((j) => String(j).endsWith('@s.whatsapp.net'));
          const destinosRecado = souSubRecado || !jidSubRecado
            ? [destinoRecado]
            : [destinoRecado, jidSubRecado];
          CONFIG.ultimoRecadoDe = remetente; salvarConfig();
          for (const destRec of destinosRecado) {
            await sock.sendMessage(destRec, {
              text: `💌 *Recado para você, ${destRec === destinoRecado ? 'mestre' : 'mãe'}!*\n\nDe: ${nomeRemetente || 'alguém'} (@${remetente.split('@')[0]})\nOnde: ${ehGrupoMsg ? 'num grupo' : 'no privado'}\n\n"${textoRecado.slice(0, 1000)}"`,
              mentions: [remetente],
            });
          }
          await sock.sendMessage(chatId, {
            text: `💌 Pronto! Mandei o recado pra ${rotuloAlvo} agora mesmo.`,
          }, { quoted: msg }).catch(() => {});
        } catch {
          await sock.sendMessage(chatId, {
            text: `💌 Tentei mandar o recado pra ${rotuloAlvo}, mas não consegui agora. Tenta de novo daqui a pouco?`,
          }, { quoted: msg }).catch(() => {});
        }
        return;
      }
    }

    // Figurinha com sentido na conversa: só quando a pessoa está
    // conversando com ela. No PV isso é sempre; no grupo, só se
    // marcar ela, responder ela ou chamar pelo nome (igual à IA).
    if (!interpretado && texto && (!ehGrupoMsg ? CONFIG.figautoPv !== false : configGrupo(chatId).figauto)) {
      let conversandoComEla = !ehGrupoMsg;
      if (ehGrupoMsg) {
        const ctxFig = contextoDaMensagem(msg);
        const idsBotFig = [sock.user?.id, sock.user?.lid].filter(Boolean);
        const mencionadoFig = (ctxFig?.mentionedJid || []).some((jid) => idsBotFig.some((id) => mesmoJid(jid, id)));
        const respondeuFig = !!ctxFig?.participant && idsBotFig.some((id) => mesmoJid(ctxFig.participant, id));
        conversandoComEla = detectarChamadaIA({ texto, ehGrupo: true, mencionadoBot: mencionadoFig, respondeuBot: respondeuFig }).chamar;
      }
      if (conversandoComEla) {
        const tMeme = texto.toLowerCase();
        const quemMeme = souDono ? 'mestre' : `@${remetente.split('@')[0]}`;
        let meme = null;
        if (/\b67\b|six seven|seis sete/.test(tMeme)) meme = `SIX SEVENNN 6️⃣7️⃣ ${quemMeme} 👻`;
        else if (/farmou aura|farmando aura|aura \+/.test(tMeme)) meme = `FARMOU AURA demais, ${quemMeme} ✨ aura +1000 👻`;
        else if (/perdeu aura|aura -/.test(tMeme)) meme = `Perdeu aura, ${quemMeme}... aura -1000 🫣`;
        else if (/\bsigma\b/.test(tMeme)) meme = `Sigma demais, ${quemMeme} 🗿👻`;
        else if (/\brizz\b/.test(tMeme)) meme = `Que rizz é esse, ${quemMeme} 😏👻`;
        else if (/skibidi/.test(tMeme)) meme = `Skibidi, ${quemMeme} 🚽👻`;
        else if (/calabreso/.test(tMeme)) meme = `CALABRESO, ${quemMeme} 🤫👻`;
        else if (/\breceba\b/.test(tMeme)) meme = `RECEBAAAA, ${quemMeme} 🧤👻`;
        else if (/\bconfia\b/.test(tMeme)) meme = `Confia, ${quemMeme}, a Sants tá no controle 👻`;
        else if (/\besquece\b/.test(tMeme)) meme = `ESQUECEEE, ${quemMeme} 🔥👻`;
        else if (/pai t[aá] on/.test(tMeme)) meme = `O pai tá ON, ${quemMeme} 😎👻`;
        else if (/simplesmente/.test(tMeme)) meme = `Simplesmente ${quemMeme} 👻`;
        else if (/entendi a refer[eê]ncia/.test(tMeme)) meme = `Eu também entendi a referência, ${quemMeme} 👻`;
        else if (/caneta azul/.test(tMeme)) meme = `Caneta azul, azul caneta 🎵👻`;
        if (meme && Date.now() - (memeCooldown.get(chatId) || 0) >= 15 * 60 * 1000) { memeCooldown.set(chatId, Date.now()); await sock.sendMessage(chatId, { text: meme, mentions: [remetente] }, { quoted: msg }).catch(() => {}); return; }
        if (await enviarFigurinhaConversa(sock, chatId, msg, texto)) return;
      }
    }

    // Resposta sim/não da pergunta de lista negra depois de um ban.
    if (!interpretado && ehGrupoMsg && perguntaBlacklist.has(chatId)
      && /^(sim|s|n[aã]o|n)$/i.test((texto || '').trim())) {
      const pendenteBl = perguntaBlacklist.get(chatId);
      if (Date.now() - pendenteBl.quando > 2 * 60 * 1000) {
        perguntaBlacklist.delete(chatId);
      } else {
        const participantesBl = await participantesDoGrupo(sock, chatId).catch(() => []);
        if (souDonoOuSub || ehAdmin(participantesBl, remetente)) {
          perguntaBlacklist.delete(chatId);
          const gBl = configGrupo(chatId);
          if (/^(sim|s)$/i.test(texto.trim())) {
            if (gBl.blacklist.includes(pendenteBl.alvo)) {
              await responder(`🚫 @${pendenteBl.alvo.split('@')[0]} já estava na lista negra. Se entrar de novo, eu expulso na hora! 👻`, { mentions: [pendenteBl.alvo] });
            } else {
              gBl.blacklist.push(pendenteBl.alvo); salvarConfig();
              await sincronizarBlacklistLocal(sock, numeroRealSync(await pnDeJid(sock, pendenteBl.alvo).catch(() => null), pendenteBl.alvo), 'blacklist-add').catch(() => {});
              await responder(`🚫 Pronto! @${pendenteBl.alvo.split('@')[0]} entrou pra lista negra. Se voltar pro grupo, eu expulso automaticamente! 👻\nPra tirar: ${PREFIXO}unblacklist (mostra a lista numerada)`, { mentions: [pendenteBl.alvo] });
            }
          } else {
            await responder('👻 Entendido! Não coloquei na lista negra.');
          }
          return;
        }
      }
    }

    // Reação ocasional: de vez em quando ela reage com emoji a uma
    // mensagem comum, como pessoa no grupo. Pouco e espaçado pra
    // não virar spam nem chamar atenção do WhatsApp.
    if (!interpretado && texto && CONFIG.reagirMensagens !== false
      && Date.now() - (ultimaReacaoSants.get(chatId) || 0) >= 10 * 60 * 1000
      && Math.random() < 0.08) {
      ultimaReacaoSants.set(chatId, Date.now());
      const tReacao = texto.toLowerCase();
      const emojiReacao = /kkk|haha|engraçad|meme/.test(tReacao) ? '😂'
        : /triste|chorando|mal|depress/.test(tReacao) ? '🫂'
        : /parabéns|consegui|ganhei|deu certo|vitória/.test(tReacao) ? '🎉'
        : /amo|saudade|fofo|lindo/.test(tReacao) ? '❤️'
        : /uau|nossa|caramba|incrível/.test(tReacao) ? '😮'
        : ['👻', '🕯️', '🏮', '🌸', '🦋', '✨', '🌙', '💀'][Math.floor(Math.random() * 8)];
      const chaveReacao = msg.key;
      setTimeout(() => {
        sock.sendMessage(chatId, { react: { text: emojiReacao, key: chaveReacao } }).catch(() => {});
      }, 2000 + Math.floor(Math.random() * 6000));
    }

    // Conversa com IA: no privado ela responde; no grupo, só quando é
    // marcada, respondida ou chamada pelo nome. Comando sempre tem
    // prioridade, e o modo só dono / !ia off continuam valendo.
    if (!interpretado && texto) {
      const ctx = contextoDaMensagem(msg);
      const idsBot = [sock.user?.id, sock.user?.lid].filter(Boolean);
      const mencionadoBot = (ctx?.mentionedJid || []).some((jid) => idsBot.some((id) => mesmoJid(jid, id)));
      const respondeuBot = !!ctx?.participant && idsBot.some((id) => mesmoJid(ctx.participant, id));
      const chamada = detectarChamadaIA({ texto, ehGrupo: ehGrupoMsg, mencionadoBot, respondeuBot });
      const iaLigada = !ehGrupoMsg || configGrupo(chatId).ia !== false;
      let respeitaModoDono = !(ehGrupoMsg && configGrupo(chatId).soDono && !souDono);
      if (respeitaModoDono && ehGrupoMsg && configGrupo(chatId).soAdm && !souDonoOuSub) {
        const participantesIA = await participantesDoGrupo(sock, chatId).catch(() => []);
        respeitaModoDono = ehAdmin(participantesIA, remetente)
          || !!(remetenteAlt && ehAdmin(participantesIA, remetenteAlt));
      }
      const pedidoVigiar = ehGrupoMsg && souDonoOuSub
        && (/(?:fica\s+de\s+olho|fica\s+vigiando|vigia(?:r)?|olha)\b.*?\bse\s+(?:ele\s+|ela\s+)?xing\w*\b.*?\b(?:banir|bane|ban|mutar|muta|silenciar)\b/iu.test(texto)
          || /(?:(?:para|pare|(?:pd|pode)\s+parar|deixa\s+de|n[aã]o\s+precisa\s+mais)\s+(?:de\s+)?(?:ficar\s+de\s+olho|ficar\s+vigiando|vigiar|vigiando)|(?:pd|pode)\s+parar\s+de\s+olhar)\b/iu.test(texto));
      if (((chamada.chamar && iaLigada) || pedidoVigiar) && respeitaModoDono) {
        const citada = textoDaMensagemCitada(msg);
        const textoParaIA = pedidoVigiar && !chamada.chamar
          ? texto
          : citada && !respondeuBot
            ? `[Mensagem citada: ${citada.slice(0, 500)}]\n${chamada.textoLimpo}`
            : chamada.textoLimpo;
        await conversarComIA({
          sock,
          msg,
          chatId,
          remetente,
          textoUsuario: textoParaIA,
          nome: String(msg.pushName || '').trim().slice(0, 40),
          papel: souDono ? 'dono' : souDonoOuSub ? 'subdona' : souIrmao ? 'irmao' : 'membro',
          ehGrupoMsg,
        });
        return;
      }
    }
    if (!interpretado) return;

    const { comando, args, partes, natural: comandoNaturalSants } = interpretado;
    const fraseNatural = (tipo) => {
      const m = souDono ? 'mestre' : 'chefia';
      const frases = {
        fechar: [`🔒 Portões fechados, ${m}! Só os admins falam agora. 👻`, `🕯️ Apaguei a lanterninha do grupo, ${m}. Fechado!`, `🔒 Como quiser, ${m}. Grupo trancado! 👻`],
        abrir: [`🔓 Portões abertos, ${m}! Todo mundo pode falar. 👻`, `🕯️ Lanterninha acesa de novo, ${m}. Grupo aberto!`, `🔓 Pronto, ${m}! Liberei a conversa. 👻`],
        promover: [`👑 Coroa entregue, ${m}!`, `✨ Como quiser, ${m}! Novo admin no pedaço:`, `🛡️ Promovido, ${m}! Agora manda no grupo também:`],
        rebaixar: [`⬇️ Coroa retirada, ${m}!`, `👻 Pronto, ${m}. Voltou a ser membro comum:`, `🕯️ Rebaixado, ${m}! Sem admin pra ele:`],
        remover: [`⚔️ Fora daqui, ${m} mandou! 👻`, `👻 Expulso, ${m}! A lanterninha se apagou pra ele.`, `🔨 Banido, ${m}! Não volta mais.`],
      }[tipo] || [];
      return frases[Math.floor(Math.random() * frases.length)] || '';
    };

    // Envia a resposta na mesma conversa, citando a mensagem original.
    // comPrefixo troca o "!" dos comandos pelo prefixo atual (ex.: #roll),
    // para as ajudas/erros combinarem com o prefixo que o dono escolheu.
    const responder = (textoResposta, opcoes = {}) =>
      sock.sendMessage(chatId, { text: comPrefixo(textoResposta, PREFIXO), ...opcoes }, { quoted: msg.__quoted || msg });

    // Relacionamento: manda a foto anime do casal com o quadro de amor
    // como legenda. Se a foto falhar, cai para o texto sozinho.
    const responderFotoCasal = async (textoResposta, mentions = []) => {
      const gifCasal = await obterGifCasal();
      if (gifCasal) {
        try {
          await sock.sendMessage(
            chatId,
            {
              video: gifCasal.video,
              gifPlayback: true,
              jpegThumbnail: gifCasal.thumb || undefined,
              caption: comPrefixo(textoResposta, PREFIXO),
              mentions,
            },
            { quoted: msg },
          );
          return;
        } catch (erroGif) {
          console.error('Falha ao enviar o GIF do casal, tentando a foto:', erroGif.message);
        }
      }
      const fotoCasal = await obterFotoCasal();
      if (fotoCasal) {
        try {
          await sock.sendMessage(
            chatId,
            { image: fotoCasal, caption: comPrefixo(textoResposta, PREFIXO), mentions },
            { quoted: msg },
          );
          return;
        } catch (erroFoto) {
          console.error('Falha ao enviar a foto do casal, enviando só o texto:', erroFoto.message);
        }
      }
      await responder(textoResposta, { mentions });
    };

    // Atalhos usados pelos comandos de admin (dentro do try, abaixo):
    // exigeAdminGrupo() — só grupo + só admin; toggleGrupo() — liga/desliga
    // uma proteção do grupo (!antilink on/off e afins).
    const exigeAdminGrupo = async () => {
      if (!ehGrupo(chatId)) {
        await responder('🛡️ Este comando só funciona em grupo.');
        return false;
      }
      const participantes = await participantesDoGrupo(sock, chatId);
      if (!ehAdminOuDono(participantes)) {
        await responder('🛡️ Só admins do grupo podem usar este comando.');
        return false;
      }
      return true;
    };
    const toggleGrupo = async (chave, rotulo, nomeCmd) => {
      const cfg = configGrupo(chatId);
      const v = (args[0] || '').toLowerCase();
      if (['on', '1', 'ligar', 'ativar'].includes(v)) {
        cfg[chave] = true;
        salvarConfig();
        await responder(`✅ ${rotulo} ativado neste grupo.\n[SANTS-PROTECOES] ${['antilink','antilink2','antilinkgp','antispam','antipalavrao','antitrava','antifake','antidelete','antivideo','antiimg','antiaudio','antidoc','antictt','antisticker','anticatalogo','antiloc','antistatus','antipay','antifantasma','antiroubo'].filter((k) => cfg[k]).join(',')}`);
        return;
      }
      if (['off', '0', 'desligar', 'desativar'].includes(v)) {
        cfg[chave] = false;
        salvarConfig();
        await responder(`❌ ${rotulo} desativado neste grupo.\n[SANTS-PROTECOES] ${['antilink','antilink2','antilinkgp','antispam','antipalavrao','antitrava','antifake','antidelete','antivideo','antiimg','antiaudio','antidoc','antictt','antisticker','anticatalogo','antiloc','antistatus','antipay','antifantasma','antiroubo'].filter((k) => cfg[k]).join(',')}`);
        return;
      }
      await responder(`${cfg[chave] ? '✅' : '❌'} ${rotulo}: ${cfg[chave] ? 'ativado' : 'desativado'}.\nUse: !${nomeCmd} on/off`);
    };
    // Lista de grupos alugados com nome do grupo e tempo que falta.
    const montarListaAlugueis = async () => {
      const itens = await Promise.all(listarAlugueis(CONFIG.grupos).map(async (item) => {
        let nome = item.gid;
        try {
          nome = (await sock.groupMetadata(item.gid))?.subject || item.gid;
        } catch {}
        return { ...item, nome };
      }));
      return textoListaAlugueis(itens, { obrigatorio: CONFIG.aluguelObrigatorio });
    };

    try {
      // !menu e !ajuda — com a foto do poster Sants
      if (comando === 'menu' || comando === 'ajuda') {
        const fotoMenu = await obterFotoMenu();
        const mencoesMenu = CONFIG.dono ? [CONFIG.dono] : [];
        if (fotoMenu) {
          try {
            await sock.sendMessage(
              chatId,
              { image: fotoMenu, caption: textoMenu(CONFIG.dono, PREFIXO), mentions: mencoesMenu },
              { quoted: msg }
            );
          } catch (erroFoto) {
            // Se a foto falhar, o usuário ainda recebe o menu em texto.
            console.error('Falha ao enviar a foto do menu, enviando só o texto:', erroFoto.message);
            await responder(textoMenu(CONFIG.dono, PREFIXO), { mentions: mencoesMenu });
          }
        } else {
          await responder(textoMenu(CONFIG.dono, PREFIXO), { mentions: mencoesMenu });
        }
        return;
      }

      // !menuadm — menu de administração do grupo.
      if (comando === 'menuadm' || comando === 'adm') {
        const mencoesAdm = CONFIG.dono ? [CONFIG.dono] : [];
        await responder(textoMenuAdm(CONFIG.dono, PREFIXO), { mentions: mencoesAdm });
        return;
      }

      // !brincadeiras / !menubrincadeiras — menu de jogos e diversão.
      // Com on/off, liga/desliga as brincadeiras no grupo (só admins).
      if (comando === 'brincadeiras' || comando === 'menubrincadeiras') {
        const vBrinc = (args[0] || '').toLowerCase();
        if (comando === 'brincadeiras' && ['on', 'off', '1', '0', 'ligar', 'desligar', 'ativar', 'desativar'].includes(vBrinc)) {
          if (!(await exigeAdminGrupo())) return;
          await toggleGrupo('brincadeiras', 'Brincadeiras', 'brincadeiras');
          return;
        }
        const mencoesBrinc = CONFIG.dono ? [CONFIG.dono] : [];
        await responder(textoMenuBrincadeiras(CONFIG.dono, PREFIXO), { mentions: mencoesBrinc });
        return;
      }


      // Irmão Haru: registrar número e liberar conversa/jogo/trabalho.
      if (comando === 'setharu') {
        if (!souDonoOuSub) { await responder('👑 Só o dono e a subdona mexem no meu irmão.'); return; }
        if ((args[0] || '').toLowerCase() === 'off') {
          CONFIG.haru = null;
          CONFIG.haruLid = null;
          salvarConfig();
          await responder('👻 Número do meu irmão Haru apagado, mestre.');
          return;
        }
        const alvoHaru = (contextoDaMensagem(msg)?.mentionedJid || [])[0]
          || ((args[0] || '').replace(/\D/g, '').length >= 10
            ? `${(args[0] || '').replace(/\D/g, '')}@s.whatsapp.net` : null);
        if (!alvoHaru) { await responder(`👻 Use ${PREFIXO}setharu <número> ou marque ele.`); return; }
        if (String(alvoHaru).endsWith('@lid')) CONFIG.haruLid = alvoHaru;
        else CONFIG.haru = alvoHaru;
        salvarConfig();
        await responder(`👁️ Irmão registrado: @${String(alvoHaru).split('@')[0]}. Agora eu sei quem é o Haru. 👻`, { mentions: [alvoHaru] });
        return;
      }
      if (comando === 'conversarirmao') {
        if (!souDonoOuSub) { await responder('👑 Só o dono e a subdona liberam conversa com meu irmão.'); return; }
        const argIrmao = (args[0] || '').toLowerCase();
        if (argIrmao === 'on') {
          CONFIG.conversarIrmao = true;
          reabrirConversaIrmao(chatId);
        } else if (argIrmao === 'off') {
          CONFIG.conversarIrmao = false;
          encerrarConversaIrmao(chatId);
        }
        else {
          await responder(`👻 Conversa com meu irmão Haru: ${podeConversarIrmao() ? 'permitida' : 'bloqueada'}. Use ${PREFIXO}conversarirmao on/off.`);
          return;
        }
        salvarConfig();
        await responder(podeConversarIrmao()
          ? '👻 Permitido! Posso conversar, jogar e trabalhar com meu irmãozinho Haru. 🏮'
          : '👻 Bloqueado. Não falo com meu irmão até liberarem.');
        return;
      }

      // !menudono — menu do dono do bot.
      if (comando === 'menudono' || comando === 'dono2') {
        const mencoesDono = CONFIG.dono ? [CONFIG.dono] : [];
        await responder(textoMenuDono(CONFIG.dono, PREFIXO), { mentions: mencoesDono });
        return;
      }

      // !menualuguel — menu do aluguel por dias. Para o dono, o menu já
      // mostra a lista de grupos alugados e quanto tempo falta.
      if (comando === 'menualuguel') {
        const mencoesAluguel = CONFIG.dono ? [CONFIG.dono] : [];
        const listaAlugueis = souDono ? await montarListaAlugueis() : null;
        await responder(textoMenuAluguel(CONFIG.dono, PREFIXO, listaAlugueis), { mentions: mencoesAluguel });
        return;
      }

      if (comando === 'reagir') {
        if (!souDonoOuSub) { await responder('👑 Só o dono e a subdona mexem nisso.'); return; }
        if (args[0] === 'on') CONFIG.reagirMensagens = true;
        else if (args[0] === 'off') CONFIG.reagirMensagens = false;
        else { await responder(`👻 Reação ocasional: ${CONFIG.reagirMensagens === false ? 'desligada' : 'ligada'}. Use ${PREFIXO}reagir on/off.`); return; }
        salvarConfig();
        await responder(`👻 Reação ocasional ${CONFIG.reagirMensagens ? 'ligada' : 'desligada'}, mestre.`);
        return;
      }
      if (comando === 'figbuscar' || comando === 'figcantor' || comando === 'buscarfig') {
        const partesBusca = [...args];
        let qtdBusca = 5;
        if (/^\d+$/.test(partesBusca[partesBusca.length - 1] || '')) qtdBusca = Math.min(10, Math.max(1, parseInt(partesBusca.pop(), 10)));
        const termo = partesBusca.join(' ').trim();
        if (!termo) { await responder('🏷️ Use: !figbuscar <nome> [quantidade] — ex: !figbuscar Anitta 5'); return; }
        try {
          const urls = [];
          const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
          try {
            const dz = await fetch(`https://api.deezer.com/search/artist?q=${encodeURIComponent(termo)}&limit=5`, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0' } });
            if (dz.ok) {
              const artistas = (await dz.json()).data || [];
              const escolhido = artistas.find((a) => norm(a.name) === norm(termo)) || artistas.find((a) => norm(a.name).includes(norm(termo))) || artistas[0];
              const foto = escolhido?.picture_xl || escolhido?.picture_big;
              if (foto && !foto.includes('/artist//') && norm(escolhido.name).replace(/\s/g,'').slice(0,4) === norm(termo).replace(/\s/g,'').slice(0,4)) urls.push(foto);
            }
          } catch {}
          try {
            const bi = await fetch(`https://www.bing.com/images/search?q=${encodeURIComponent('"' + termo + '" pinterest foto')}&form=HDRSC2`, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
            if (bi.ok) {
              const html = await bi.text();
              for (const m of html.matchAll(/murl&quot;:&quot;(https:[^&"]+\.(?:jpg|jpeg|png|webp))[^}]*?&quot;t&quot;:&quot;([^&"]*)/gi)) {
                const u = m[1].replace(/&amp;/g, '&');
                if (norm(m[2]).includes(norm(termo).split(' ').pop()) && !/spotify|scdn|deezer|mzstatic|ytimg|youtube|apple|album|cover|capa/i.test(u)) urls.push(u);
                if (urls.length >= qtdBusca * 4) break;
              }
            }
          } catch {}
          if (!urls.length) for (const idioma of ['pt', 'en']) {
            const busca = await fetch(`https://${idioma}.wikipedia.org/w/api.php?action=query&format=json&list=search&srlimit=1&srsearch=${encodeURIComponent(termo)}`, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'SantsBot/1.0' } });
            if (!busca.ok) continue;
            const titulo = (await busca.json()).query?.search?.[0]?.title;
            if (!titulo) continue;
            const pagina = await fetch(`https://${idioma}.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=original&titles=${encodeURIComponent(titulo)}`, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'SantsBot/1.0' } });
            if (!pagina.ok) continue;
            const paginas = Object.values((await pagina.json()).query?.pages || {});
            if (paginas[0]?.original?.source) { urls.push(paginas[0].original.source); break; }
          }
          const unicas = [...new Set(urls)];
          if (!unicas.length) throw new Error('sem imagem');
          let enviadas = 0;
          for (const urlImagem of unicas) {
            try {
              const resImg = await fetch(urlImagem, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'Mozilla/5.0' } });
              if (!resImg.ok) continue;
              const bufferImg = Buffer.from(await resImg.arrayBuffer());
              let webpFig = null;
              try {
                const { default: sharp } = await import('sharp');
                webpFig = await sharp(bufferImg).resize(512, 512, { fit: 'cover', position: 'top' }).webp({ quality: 80 }).toBuffer();
              } catch {}
              if (!webpFig) webpFig = await converterParaSticker(bufferImg);
              if (!webpFig) continue;
              await sock.sendMessage(chatId, { sticker: escreverExifFigurinha(webpFig, `Pack ${termo}`, 'Sants Bot') }, { quoted: enviadas ? undefined : msg });
              enviadas++;
              if (enviadas >= qtdBusca) break;
            } catch {}
          }
          if (!enviadas) throw new Error('nenhuma enviada');
        } catch {
          await responder(`⚠️ Não achei foto de "${termo}" pra fazer figurinha. Tenta o nome completo.`);
        }
        return;
      }
      const TEMAS_FIG = { figcoreana: null, figcoreanas: null, figanime: 'happy', figtriste: 'cry', figraiva: 'angry', figfeliz: 'happy', figamor: 'kiss', figabraco: 'hug', figrisada: 'laugh', figsono: 'sleep', figvergonha: 'blush', figdanca: 'dance', figfome: 'feed', figmedo: 'lurk', figfofo: 'cuddle', figgato: 'neko', figwaifu: 'waifu', figbeijo: 'kiss', figtapa: 'slap', figpiscada: 'wink', figaceno: 'wave', figpensando: 'think', figentediado: 'bored', figcoracao: 'handhold' };
      if (comando in TEMAS_FIG) {
        const qtdFig = Math.min(10, Math.max(1, parseInt(args[0], 10) || 1));
        const pastaTema = path.join(__dirname, 'stickers', comando.replace(/^fig/, ''));
        let locais = [];
        try { locais = fs.readdirSync(pastaTema).filter((f) => /\.webp$/i.test(f)); } catch {}
        let enviadas = 0;
        for (let n = 0; n < qtdFig; n++) {
          try {
            if ((comando === 'figcoreana' || comando === 'figcoreanas') && !locais.length) {
              const fig = FIG_COREANA[Math.floor(Math.random() * FIG_COREANA.length)];
              await sock.sendMessage(chatId, { sticker: escreverExifFigurinha(Buffer.from(fig, 'base64'), 'Sants Bot', 'coreana') }, { quoted: msg });
            } else if (locais.length) {
              const arquivo = locais[Math.floor(Math.random() * locais.length)];
              await sock.sendMessage(chatId, { sticker: fs.readFileSync(path.join(pastaTema, arquivo)) }, { quoted: msg });
            } else {
              const categoriaFig = TEMAS_FIG[comando];
              let bufferFig = null;
              // Só aceita imagem da categoria exata pedida. Se a fonte
              // falhar, tenta de novo na mesma categoria — nunca troca
              // por outro tema pra não mandar figurinha errada.
              for (let tentativaFig = 0; tentativaFig < 3 && !bufferFig; tentativaFig++) {
                try {
                  let urlFig;
                  if (categoriaFig) {
                    const resCat = await fetch(`https://nekos.best/api/v2/${categoriaFig}`, { signal: AbortSignal.timeout(20000) });
                    if (!resCat.ok) continue;
                    urlFig = (await resCat.json()).results?.[0]?.url;
                  } else {
                    const resFig = await fetch('https://api.waifu.pics/sfw/waifu', { signal: AbortSignal.timeout(20000) }).catch(() => null);
                    if (resFig?.ok) urlFig = (await resFig.json()).url;
                    if (!urlFig) {
                      const resNekos = await fetch('https://nekos.best/api/v2/waifu', { signal: AbortSignal.timeout(20000) });
                      if (!resNekos.ok) continue;
                      urlFig = (await resNekos.json()).results?.[0]?.url;
                    }
                  }
                  if (!urlFig) continue;
                  const resImg = await fetch(urlFig, { signal: AbortSignal.timeout(20000) });
                  if (!resImg.ok || !String(resImg.headers.get('content-type') || '').startsWith('image/')) continue;
                  const candidato = Buffer.from(await resImg.arrayBuffer());
                  if (candidato.length > 1000) bufferFig = candidato;
                } catch {}
              }
              if (!bufferFig) throw new Error('sem figurinha da categoria');
              const webpFig = categoriaFig
                ? (await converterVideoParaSticker(bufferFig, true)) || (await converterParaSticker(bufferFig))
                : await converterParaSticker(bufferFig);
              if (!webpFig) throw new Error('conversão falhou');
              await sock.sendMessage(chatId, { sticker: escreverExifFigurinha(webpFig, 'Sants Bot', comando.replace(/^fig/, '')) }, { quoted: msg });
            }
            enviadas++;
          } catch {}
        }
        if (!enviadas) await responder('⚠️ Não consegui buscar figurinha agora. Tenta de novo daqui a pouco.');
        return;
      }
      if (comando === 'menufigurinhas' || comando === 'menufigurinha' || comando === 'menufig' || comando === 'figmenu') {
        await responder(textoMenuFigurinhas(CONFIG.dono, PREFIXO), { mentions: CONFIG.dono ? [CONFIG.dono] : [] });
        return;
      }

      // !menudownload — menu de baixar TikTok, Instagram e YouTube.
      if (comando === 'menudownload') {
        const mencoesDownload = CONFIG.dono ? [CONFIG.dono] : [];
        await responder(textoMenuDownload(CONFIG.dono, PREFIXO), { mentions: mencoesDownload });
        return;
      }

      // !menuutilidades
      if (comando === 'menugold') {
        await responder(textoMenuGold(CONFIG.dono, PREFIXO), { mentions: CONFIG.dono ? [CONFIG.dono] : [] });
        return;
      }
      if (comando === 'menuutilidades' || comando === 'menuutil') {
        await responder(textoMenuUtilidades(CONFIG.dono, PREFIXO), { mentions: CONFIG.dono ? [CONFIG.dono] : [] });
        return;
      }

      // !prefixo (ou só falar "prefixo") — ela fala o prefixo atual.
      if (comando === 'prefixo') {
        await responder(`👻 Meu prefixo atual é *${PREFIXO}*\nEx.: ${PREFIXO}menu, ${PREFIXO}figurinha, ${PREFIXO}ia`);
        return;
      }

      // !ping
      if (comando === 'quantoscomandos') {
        await responder(textoQuantosComandosMenu(args.join(' '), souDono ? 'dono' : souDonoOuSub ? 'subdona' : 'membro') || textoQuantosComandos(souDono ? 'dono' : souDonoOuSub ? 'subdona' : 'membro'));
        return;
      }
      if (comando === 'ping') {
        const tsMsg = Number(msg.messageTimestamp?.low ?? msg.messageTimestamp) * 1000;
        const pingMs = tsMsg ? Math.max(0, Date.now() - tsMsg) : null;
        await responder(`🏓 pong!${pingMs !== null ? `\n📶 Ping: ${pingMs} ms` : ''}\n⏱️ Online há: ${formatarUptime(Date.now() - INICIO)}\n👻 A Sants Bot está viva... ou quase!`);
        return;
      }


      // #brat texto — figurinha estilo brat (fundo verde-limão, texto preto).
      if (comando === 'brat') {
        const textoBrat = args.join(' ').trim().toLowerCase();
        if (!textoBrat) { await responder(`🧊 Uso: ${PREFIXO}brat seu texto`); return; }
        try {
          const { default: sharp } = await import('sharp');
          const esc = textoBrat.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const palavras = esc.split(/\s+/); const linhas = []; let atual = '';
          for (const p of palavras) { if ((atual + ' ' + p).trim().length > 14 && atual) { linhas.push(atual); atual = p; } else atual = (atual + ' ' + p).trim(); }
          if (atual) linhas.push(atual);
          const fonte = linhas.length > 4 ? 44 : linhas.length > 2 ? 58 : 74;
          const tspans = linhas.slice(0, 7).map((l, i) => `<tspan x="256" dy="${i === 0 ? 0 : fonte + 8}">${l}</tspan>`).join('');
          const y0 = 256 - ((Math.min(linhas.length, 7) - 1) * (fonte + 8)) / 2;
          const svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" fill="#8ace00"/><text x="256" y="${y0}" font-family="Arial, sans-serif" font-size="${fonte}" fill="#000" text-anchor="middle" dominant-baseline="middle">${tspans}</text></svg>`;
          const webp = await sharp(Buffer.from(svg)).blur(1.2).webp({ quality: 90 }).toBuffer();
          await sock.sendMessage(chatId, { sticker: webp }, { quoted: msg });
        } catch { await responder('👻 Não consegui fazer o brat agora.'); }
        return;
      }
      // #getfoto @pessoa — foto de perfil.
      if (comando === 'getfoto') {
        const alvo = extrairAlvo(msg, partes) || remetente;
        try {
          const url = await sock.profilePictureUrl(alvo, 'image');
          if (!url) throw new Error('sem foto');
          await sock.sendMessage(chatId, { image: { url }, caption: `🖼️ Foto de @${alvo.split('@')[0]}`, mentions: [alvo] }, { quoted: msg });
        } catch { await responder('👻 Essa pessoa não tem foto de perfil ou escondeu ela.'); }
        return;
      }
      // #grupos / #statusgps — só dono/subdona.
      if (comando === 'grupos' || comando === 'statusgps' || comando === 'statusgrupos') {
        if (!souDonoOuSub) { await responder('👻 Só meu mestre e a subdona veem isso.'); return; }
        try {
          const todos = Object.values(await sock.groupFetchAllParticipating());
          if (comando === 'grupos') {
            const linhas = todos.map((g, i) => `${i + 1}. ${g.subject || 'sem nome'} — ${g.participants?.length || 0} membros`);
            await responder(`👥 *Meus grupos (${todos.length})*\n\n${linhas.join('\n') || 'nenhum'}`);
          } else {
            const membros = todos.reduce((n, g) => n + (g.participants?.length || 0), 0);
            const meuId = (sock.user?.id || '').split(':')[0];
            const adm = todos.filter((g) => (g.participants || []).some((p) => (p.id || '').startsWith(meuId) && p.admin)).length;
            const comAluguel = todos.filter((g) => { const a = CONFIG.grupos?.[g.id]?.aluguel; return a && (a.vitalicio || statusAluguel(a).estado === 'ativo'); }).length;
            await responder(`📢 *Status dos grupos*\n\n👥 Grupos: ${todos.length}\n🧑 Membros no total: ${membros}\n🛡️ Sou admin em: ${adm}\n🏠 Com aluguel ativo: ${comAluguel}\n⏱️ Online há: ${formatarUptime(Date.now() - INICIO)}`);
          }
        } catch { await responder('👻 Não consegui listar os grupos agora.'); }
        return;
      }


      // #akinator — pensa num personagem que ela adivinha.
      if (comando === 'akinator') {
        const chaveAk = `${chatId}:${remetente}`;
        const estadoAk = { historico: [], errados: [], palpite: null, perguntaAtual: null, ts: Date.now() };
        jogosAkinator.set(chaveAk, estadoAk);
        await responder('🔮 *AKINATOR DA SANTS*\n\n👻 Pensa num personagem (anime, desenho, filme, jogo ou famoso) e não me conta!\nVou fazer perguntas, responde *sim*, *não* ou *não sei*. Pra parar: *parar*.');
        await passoAkinator(sock, chatId, msg, chaveAk, estadoAk);
        return;
      }


      // #choices — labirinto de 15 fases, 5 finais.
      if (comando === 'choices' || comando === 'escolhas' || comando === 'labirinto') {
      const jogandoCh = [...choicesPendentes.entries()].find(([k, v]) => k.startsWith(chatId + ':') && Date.now() - v.ts < 30 * 60 * 1000);
      if (jogandoCh && jogandoCh[0] !== `${chatId}:${remetente}`) {
        await responder(sock, chatId, msg, '🌀 Calma, mortal... já tem alguém preso numa história aqui. Uma pessoa por vez pra não bugar — espera a vez dele acabar ou desistir. 👻');
        return;
      }
        const chaveCh = `${chatId}:${remetente}`;
        let progressoCh = { jogadas: [], zeradas: [] };
        try { const jogProg = jogadorRpg(RPG, remetente); if (!jogProg.choicesProgresso) jogProg.choicesProgresso = { jogadas: [], zeradas: [] }; progressoCh = jogProg.choicesProgresso; } catch {}
        const argCh = (args || []).join(' ').toLowerCase();
        const numHistoriaCh = Number((argCh.match(/^(\d{1,2})\b/) || [])[1]);
        const faseInicialCh = Math.min(15, Math.max(1, Number((argCh.match(/fase\s*(\d{1,2})/) || [])[1]) || 1));
        let historiaCh;
        if (numHistoriaCh >= 1 && numHistoriaCh <= CHOICES_HISTORIAS.length) historiaCh = CHOICES_HISTORIAS[numHistoriaCh - 1];
        else if (/pular|nova|outra/.test(argCh)) {
          const naoJogadas = CHOICES_HISTORIAS.filter((h) => !progressoCh.jogadas.includes(h.nome));
          historiaCh = (naoJogadas.length ? naoJogadas : CHOICES_HISTORIAS)[Math.floor(Math.random() * (naoJogadas.length || CHOICES_HISTORIAS.length))];
        } else {
          const paranoiaCh = CHOICES_HISTORIAS.find((h) => h.nome.includes('Paranoia'));
          if (paranoiaCh && !progressoCh.jogadas.includes(paranoiaCh.nome)) historiaCh = paranoiaCh; // 1a historia sempre A Paranoia
          else {
            const naoJogadas2 = CHOICES_HISTORIAS.filter((h) => !progressoCh.jogadas.includes(h.nome));
            historiaCh = (naoJogadas2.length ? naoJogadas2 : CHOICES_HISTORIAS)[Math.floor(Math.random() * (naoJogadas2.length || CHOICES_HISTORIAS.length))]; // depois fica aleatoria
          }
        }
        const jaJogouHistoria = progressoCh.jogadas.includes(historiaCh.nome);
        let faseInicialEfetiva = faseInicialCh;
        if (faseInicialCh > 1 && !jaJogouHistoria) {
          faseInicialEfetiva = 1;
          await responder(`🚫 Você ainda não jogou *${historiaCh.nome}* — não dá pra começar da fase ${faseInicialCh}. Começando do começo, fase 1.`);
        }
        try { if (!progressoCh.jogadas.includes(historiaCh.nome)) progressoCh.jogadas.push(historiaCh.nome); salvarRpg(CAMINHO_RPG, RPG); } catch {}
        const fasesCh = historiaCh.fases.map(([texto, ...opcoes]) => ({ texto, opcoes }));
        const ordemCh = fasesCh; // ordem da história: cada fase conta uma parte
        const pesosCh = ordemCh.map((f) => String(1 + Math.floor(Math.random() * f.opcoes.length)));
        // Família só em algumas histórias: Paranoia (Sants+Haruki), Assassino (Haruki+Neneca), Casa (Sants+Haru), Entidade (Haru). Nas outras, só os companheiros normais.
        const baseCompanheiros = ['🩸 Rafael, seu amigo de infância', '🌑 Marina, que não devia ter vindo', '💀 Seu Elias, o coveiro aposentado', '🔪 André, que esconde alguma coisa', '👁️ Clara, que ouve o que você não ouve'];
        const familiaPorHistoria = { 'Paranoia': ['🏮 Sants, a guardiã da lanterna', '👑 Haruki, o mestre'], 'Assassino': ['👑 Haruki, o mestre', '💖 Neneca, a mãe'], 'Casa dos Gritos': ['🏮 Sants, a guardiã da lanterna', '🩸 Haru, o irmão vigilante'], 'Entidade': ['🩸 Haru, o irmão vigilante'] };
        const familiaCh = Object.keys(familiaPorHistoria).find((k) => historiaCh.nome.includes(k));
        const companheirosCh = familiaCh ? [...baseCompanheiros, ...familiaPorHistoria[familiaCh]] : baseCompanheiros;
        const companheiroCh = companheirosCh[Math.floor(Math.random() * companheirosCh.length)];
        let memoriaParanoia = null;
        try {
          const jogP = jogadorRpg(RPG, remetente);
          if (!jogP.paranoia) jogP.paranoia = { mortes: 0, desistencias: 0, partidas: 0, finais: 0 };
          if (historiaCh.nome.includes('Paranoia')) { jogP.paranoia.partidas++; memoriaParanoia = { ...jogP.paranoia }; salvarRpg(CAMINHO_RPG, RPG); }
        } catch {}
        choicesPendentes.set(chaveCh, { memoriaParanoia, fase: faseInicialEfetiva - 1, pontos: 0, ts: Date.now(), ordem: ordemCh, pesos: pesosCh, historia: historiaCh.nome, companheiroAssassino: Math.random() < 0.3, nomeJogador: String(msg.pushName || 'você').trim().slice(0, 30), companheiro: companheiroCh, vidaCompanheiro: 3, sanidade: 100, raiva: 0, mortes: 0, ferimentos: [], itens: [], resumo: [] });
        salvarChoicesAtivos();
        const fase = ordemCh[faseInicialEfetiva - 1];
        let aberturaExtra = '';
        if (memoriaParanoia && memoriaParanoia.partidas > 1) {
          aberturaExtra = `
🌀 *Ele lembra de você.*
💬 "Você voltou. Eu contei: é a ${memoriaParanoia.partidas}ª vez que você me coloca aqui. Você já me deixou morrer ${memoriaParanoia.mortes} vez(es)${memoriaParanoia.desistencias ? `, desistiu de mim ${memoriaParanoia.desistencias} vez(es) no meio` : ''}. Não finge que é a primeira vez. Eu lembro de tudo."`;
        }
        await responder(`🏮 *CHOICES* 🏮
👻 ${(() => { try { return jogadorRpg(RPG, remetente).choicesPlatina ? '👑🏆 ' : ''; } catch { return ''; } })()}${String(msg.pushName || 'você')}, isso não é um personagem. É você. Seu coração tá batendo forte — 15 fases, 6 finais escondidos e cada escolha é sua, sem volta.${historiaCh.nome.includes('Paranoia') && progressoCh.jogadas.length <= 1 ? '\n🌀 *Primeira história: A Paranoia.* Depois dela, as próximas são sorteadas.' : ''}
🧑‍🤝‍🧑 Ao seu lado: ${companheiroCh}${aberturaExtra}
📚 Histórias zeradas: *${progressoCh.zeradas.length}/${CHOICES_HISTORIAS.length}*${progressoCh.zeradas.length ? ` (${progressoCh.zeradas.join(', ')})` : ''}
🔓 Finais: ${(() => { try { const fin = jogadorRpg(RPG, remetente).finaisChoices || []; return ['1','2','3','4','5','secreto'].map((k) => fin.includes(k) ? (k === 'secreto' ? '🌟✅' : k + '✅') : (k === 'secreto' ? '🌟🔒' : k + '🔒')).join(' · '); } catch { return ''; } })()}
💡 Já jogou essa? *#choices pular* troca pra uma nova · *#choices 1-9* escolhe a história · *#choices fase 5* começa da fase que quiser

${molduraChoices(historiaCh.nome, faseInicialEfetiva, textoChoices(choicesPendentes.get(chaveCh), fase.texto), fase.opcoes, opiniaoCompanheiro(choicesPendentes.get(chaveCh)))}`);
        return;
      }
      if (comando === 'trofeu' || comando === 'lenda' || comando === 'platina') {
        const jogT = jogadorRpg(RPG, remetente);
        if (jogT.choicesPlatina) {
          await responder(`🏆👑 *TROFÉU DA LENDA* 👑🏆\n\n👤 @${remetente.split('@')[0]}\n🌟 *LENDA DO CHOICES*\n\nZerou as 9 histórias. Desbloqueou os 6 finais.\nSó quem platinou tem essa coroa — olha no #statusrpg, tá lá pra todo mundo ver.\n\n🪙 500.000 moedas · 💛 50.000 Gold · 👑 Título exclusivo`, { mentions: [remetente] });
        } else {
          const zeradas = (jogT.choicesProgresso?.zeradas || []).length;
          const finais = (jogT.finaisChoices || []).length;
          await responder(`🏆 *TROFÉU DA LENDA* — ainda não é seu\n\n📚 Histórias zeradas: ${zeradas}/9\n🔓 Finais: ${finais}/6\n\nPlatina tudo e a coroa 👑🏆 aparece no seu #statusrpg pra todo mundo ver que só você (e mais uns 5) tem.`);
        }
        return;
      }
      if (comando === 'rvchoices' || comando === 'cancelarchoices') {
        const papelRv = await motivoProtegido(sock, remetente);
        if (papelRv !== 'dono' && papelRv !== 'subdona') {
          await responder('🚫 Só o mestre e a mãe podem cancelar uma história do Choices.');
          return;
        }
        const ativos = [...choicesPendentes.keys()].filter((k) => k.startsWith(chatId + ':'));
        if (!ativos.length) { await responder('👻 Ninguém tá jogando Choices aqui agora.'); return; }
        const nomes = ativos.map((k) => { const c = choicesPendentes.get(k); return c ? `${c.nomeJogador} (${c.historia} — fase ${c.fase + 1}/15)` : k; });
        ativos.forEach((k) => choicesPendentes.delete(k)); salvarChoicesAtivos();
        await responder(`🛑 *Choices cancelado pelo ${papelRv === 'dono' ? 'mestre' : 'mãe'}.*\n\nHistória(s) encerrada(s):\n${nomes.map((n) => '• ' + n).join('\n')}\n\nQuem quiser joga de novo com #choices`);
        return;
      }
      // #anomalia — acontecimento aleatório, às vezes com enigma escondido.
      if (comando === 'anomalia') {
        const argAn = (args || []).join(' ').toLowerCase();
        const audioAn = /audio|voz|fala/.test(argAn);
        const idxDiaAn = eventoDoDiaAnomalia();
        const chaveEn = `${chatId}:${remetente}`;
        const jogAn = jogadorRpg(RPG, remetente);
        const stAn = statsAnomalia(jogAn); stAn.jogadas++; jogAn.xp = (jogAn.xp || 0) + 30; jogAn.pontosSemana = (jogAn.pontosSemana || 0) + 3; // evoluir jogando #anomalia
        const lojaAn = lojaAnomalia(jogAn);
        let avisoEntidadeAn = '';
        if (temPetAtivoAnomalia(jogAn, 'peixe-abissal')) { jogAn.moedas = (jogAn.moedas || 0) + Math.round(bonusPetAnomalia(jogAn, 'peixe-abissal', 300)); avisoEntidadeAn += '\n🐟 Seu *Peixe Abissal* pescou +300 moedas no escuro!'; }
        const invAn = jogAn.anomaliaInvestigacao;
        if (invAn && Array.isArray(invAn.evidencias) && invAn.evidencias.length < 3) {
          const chanceEv = 0.25 + (temLojaAnomalia(jogAn, 'amuletos', 'emf') ? 0.15 : 0);
          if (Math.random() < chanceEv) {
            const faltamEv = EVIDENCIAS_INVESTIGAR.filter((e) => !invAn.evidencias.includes(e));
            const evAchada = faltamEv[Math.floor(Math.random() * faltamEv.length)];
            invAn.evidencias.push(evAchada);
            avisoEntidadeAn += `\n🔦 *EVIDÊNCIA ENCONTRADA: ${evAchada}!* (${invAn.evidencias.length}/3) — vê em #investigar`;
          }
        }
        const persAn = perseguicaoAnomalia.get(chaveEn);
        if (persAn && Date.now() - persAn.ts < 10 * 60000) {
          if (temPetAtivoAnomalia(jogAn, 'scp173') && Math.random() < bonusPetAnomalia(jogAn, 'scp173', 0.5)) {
            perseguicaoAnomalia.delete(chaveEn);
            avisoEntidadeAn = `\n🗿 Seu *SCP-173* encarou ${persAn.nome} sem piscar... e a entidade foi embora!`;
          } else {
            avisoEntidadeAn = `\n👁️ *${persAn.nome} ainda tá te seguindo...*`;
            if (!temLojaAnomalia(jogAn, 'armas', 'espingarda') && Math.random() < 0.25) {
              const bEqAn = bonusEquipRpgAnomalia(jogAn);
              if (bEqAn.danoChefe > 0 && Math.random() < 0.25) {
                avisoEntidadeAn += ` Ele tentou roubar, mas você sacou sua *${bEqAn.nomeArma}* e ele recuou!`;
              } else if (temPetAtivoAnomalia(jogAn, 'freddy') && Math.random() < bonusPetAnomalia(jogAn, 'freddy', 0.5)) {
                avisoEntidadeAn += ' Ele tentou roubar suas moedas, mas seu *Freddy* assustou ele!';
              } else {
                try { jogAn.moedas = Math.max(0, (jogAn.moedas || 0) - 200); salvarRpg(CAMINHO_RPG, RPG); } catch {}
                avisoEntidadeAn += ' Ele roubou *200 moedas* suas enquanto você não olhava!';
              }
            }
          }
        } else if (persAn) perseguicaoAnomalia.delete(chaveEn);
        // Progressao da anomalia nunca pode se perder: salva na hora (jogadas, evidencia, Peixe).
        try { salvarRpg(CAMINHO_RPG, RPG); } catch {}
        // 🎄 Natal: 10% de chance de vir um presente em vez da anomalia (só até 25/12).
        if (eventoNatalAtivo() && Math.random() < 0.10) {
          await responder(`${abrirPresenteNatal(jogAn)}${avisoEntidadeAn}`);
          if (audioAn) { try { await enviarVozSants(sock, chatId, msg, 'Presente de Natal! Em vez de uma anomalia, caiu um presente na sua cabeça! Abre e vê o que veio dentro!'); } catch {} }
          return;
        }
        let chanceLendAn = Math.min(0.99, ((lojaAn.consumiveis.passe || 0) > 0 ? 1 : ((lojaAn.consumiveis.olho || 0) > 0 ? 0.25 : 0.05)) + (temPetAtivoAnomalia(jogAn, 'herobrine') ? bonusPetAnomalia(jogAn, 'herobrine', 0.04) : 0) + (temPetAtivoAnomalia(jogAn, 'olho-vazio') ? bonusPetAnomalia(jogAn, 'olho-vazio', 0.03) : 0) + bonusHabilidadeClasse(jogAn, 'lendaria') / 100);
        if (Math.random() < chanceLendAn) {
          if ((lojaAn.consumiveis.passe || 0) > 0) lojaAn.consumiveis.passe--;
          else if ((lojaAn.consumiveis.olho || 0) > 0) lojaAn.consumiveis.olho--;
          try { jogAn.moedas = (jogAn.moedas || 0) + 5000; jogAn.gold = (jogAn.gold || 0) + 100 + (temLojaAnomalia(jogAn, 'exclusivos', 'pedra') ? 100 : 0) + (temLojaAnomalia(jogAn, 'exclusivos', 'coroa-rei') ? 100 : 0); stAn.lendarias++; jogAn.xp = (jogAn.xp || 0) + 300; const novasL = verificarInsigniasAnomalia(jogAn); somarCotaAnomalia(jogAn, 5000); salvarRpg(CAMINHO_RPG, RPG); if (novasL.length) avisoEntidadeAn += `\n🏅 *Nova insígnia:* ${novasL.join(', ')}`; } catch {}
          await responder(`🌀 *ANOMALIA DETECTADA* 🌀\n\n🌟 *ANOMALIA LENDÁRIA — O PORTAL DOURADO* 🌟\n\nUm portal dourado se abriu no meio do grupo e cuspiu um baú antigo direto no seu colo! Dentro: moedas amaldiçoadas brilhando e Gold que sussurra seu nome.\n\n🪙 Você ganhou *5.000 moedas*!\n🌟 Você ganhou *${100 + (temLojaAnomalia(jogAn, 'exclusivos', 'pedra') ? 100 : 0) + (temLojaAnomalia(jogAn, 'exclusivos', 'coroa-rei') ? 100 : 0)} Gold*!${avisoEntidadeAn}\n\n👻 Só 5% das anomalias são lendárias. Você é um sortudo amaldiçoado.`);
          if (audioAn) { try { await enviarVozSants(sock, chatId, msg, 'Um portal dourado se abriu no meio do grupo! Você ganhou cinco mil moedas e Gold extra. Só cinco por cento das anomalias são lendárias. Você é um sortudo amaldiçoado.'); } catch {} }
          return;
        }
        // Encontro aleatorio de chefe: 8% de chance no #anomalia (só se ainda não lutou o chefe do dia).
        if (Math.random() < 0.08 && jogAn.anomaliaChefeDia !== dataHojeAnomalia() && !chefesAnomalia.has(chaveEn)) {
          const bossAn = CHEFES_ANOMALIA[Math.floor(Math.random() * CHEFES_ANOMALIA.length)];
          const nivelAn = nivelRpg(jogAn.xp);
          let statsAn = null; try { statsAn = estatisticasRpg(jogAn); } catch {}
          const fracoAn = nivelAn < (bossAn.nivel || 1);
          guardarPendenteAnomalia(chefesAnomalia, chatId, remetente, remetenteAlt, { boss: bossAn, escolha: true, ts: Date.now(), aleatorio: true });
          await responder(`🌀 *ANOMALIA DETECTADA* 🌀${avisoEntidadeAn}\n\n👹 *UM CHEFE APARECEU DO NADA!* 👹\n\n*${bossAn.nome}* saiu da escuridão e tá na sua frente!\n\n💀 HP: *${bossAn.hp}* · 💥 Dano: *${bossAn.danoMin}-${bossAn.danoMax}* por golpe${bossAn.escudo ? ` · 🌑 Escudo de trevas: *${bossAn.escudo}*` : ''}\n🏆 Prêmio: 🪙 *${bossAn.premioMoedas.toLocaleString('pt-BR')} moedas* + 🌟 *${bossAn.premioGold} Gold* · 👑 Título: *${bossAn.titulo}*\n📊 Recomendado: *nível ${bossAn.nivel || 1}* — você tá no *nível ${nivelAn}*${statsAn ? ` (⚔️ ${statsAn.ataque} atk · 🛡️ ${statsAn.defesa} def · ❤️ ${statsAn.hpMax} HP)` : ''}${fracoAn ? `\n\n⚠️ *VOCÊ TÁ FRACO PRA ESSE CHEFE!* Ele bate forte e você tá *${(bossAn.nivel || 1) - nivelAn} nível(is)* abaixo do recomendado.` : `\n\n💪 Você tá pronto pra ele!`}${bossAn.semFuga ? `\n\n🔒 *ESSE CHEFE NÃO DEIXA FUGIR!* Não tem saída — você vai ter que lutar!` : ''}${bossAn.amaldicoado ? `\n\n☠️ *CHEFE AMALDIÇOADO!* Ele tem aura de maldição (pode te tirar HP ou se curar no meio da luta) e, se te derrotar, te marca com uma maldição de 3 dias! Mas derrotar ele dá +50% de moedas e +50 Gold!` : ''}\n\n*1)* ⚔️ Ir pra cima!${bossAn.semFuga ? '' : '\n*2)* 🏃 Fugir'}\n\nResponde *1*${bossAn.semFuga ? '' : ' ou *2*'}!`);
          return;
        }
        const sorteioAn = Math.random();
        if (sorteioAn < 0.25) {
          const indice = sortearIndiceLabirintoAnomalia();
          try { registrarDiarioAnomalia(jogAn, 'labirintos', indice); salvarRpg(CAMINHO_RPG, RPG); } catch {}
          const cenario = ESCOLHAS_ANOMALIA[indice];
          const ehBRAn = cenario.titulo.includes('BACKROOMS');
          const nivelBRAn = ehBRAn ? Math.min(3, stAn.nivelBR || 0) : 0;
          guardarPendenteAnomalia(escolhasPendentes, chatId, remetente, remetenteAlt, { indice, etapa: 0, ts: Date.now(), nivelBR: nivelBRAn });
          const passo = cenario.passos[0];
          await responder(`🌀 *ANOMALIA DETECTADA* 🌀${avisoEntidadeAn}\n\n${cenario.titulo}${ehBRAn ? ` — *NÍVEL ${nivelBRAn}*` : ''}\n\n${passo.texto}\n\n*1)* ${passo.opcoes[0]}\n*2)* ${passo.opcoes[1]}\n\n👻 Responde *1* ou *2*... suas escolhas decidem seu destino.`);
          if (audioAn) { try { await enviarVozSants(sock, chatId, msg, `${cenario.titulo}. ${passo.texto} Opção 1: ${passo.opcoes[0]}. Opção 2: ${passo.opcoes[1]}.`); } catch {} }
        } else if (sorteioAn < 0.55) {
          const idxEnAn = Math.floor(Math.random() * ENIGMAS_ANOMALIA.length);
          const en = ENIGMAS_ANOMALIA[idxEnAn];
          try { registrarDiarioAnomalia(jogAn, 'enigmas', idxEnAn); salvarRpg(CAMINHO_RPG, RPG); } catch {}
          guardarPendenteAnomalia(enigmasPendentes, chatId, remetente, remetenteAlt, { ...en, tentativas: 0, ts: Date.now() });
          await responder(`🌀 *ANOMALIA DETECTADA* 🌀${avisoEntidadeAn}\n\n${en.texto}\n\n👻 Responde aqui no chat o que é... se acertar, tem prêmio.`);
          if (audioAn) { try { await enviarVozSants(sock, chatId, msg, en.texto); } catch {} }
        } else if (sorteioAn < 0.8) {
          const idxEfAn = Math.floor(Math.random() * EFEITOS_CURSED.length);
          let ef = EFEITOS_CURSED[idxEfAn];
          let invertidoBullet = false;
          if (ef.tipo === 'perde' && temPetAtivoAnomalia(jogAn, 'bullet') && Math.random() < bonusPetAnomalia(jogAn, 'bullet', 0.25)) { ef = { ...ef, tipo: 'ganha' }; invertidoBullet = true; }
          try { registrarDiarioAnomalia(jogAn, 'cursed', idxEfAn); salvarRpg(CAMINHO_RPG, RPG); } catch {}
          guardarPendenteAnomalia(maldicoesAtivas, chatId, remetente, remetenteAlt, { nome: ef.nome, tipo: ef.tipo, ts: Date.now() });
          let resultadoEf = '';
          let anuladoEf = '';
          const jogEf0 = jogadorRpg(RPG, remetente);
          if (ef.tipo === 'perde') {
            if ((lojaAnomalia(jogEf0).consumiveis.sal || 0) > 0) { lojaAnomalia(jogEf0).consumiveis.sal--; anuladoEf = '\n🧿 Seu *Amuleto de Sal* quebrou e anulou a maldição!'; }
            else if (temPetAtivoAnomalia(jogEf0, 'gato') && Math.random() < bonusPetAnomalia(jogEf0, 'gato', 0.5)) anuladoEf = '\n🐈‍⬛ Seu *Gato Preto* miou e a maldição se desfez!';
            else if (temPetAtivoAnomalia(jogEf0, 'scp173') && Math.random() < bonusPetAnomalia(jogEf0, 'scp173', 0.6)) anuladoEf = '\n🗿 Seu *SCP-173* não se mexeu... e a maldição travou junto!';
          }
          try {
            const jog = jogEf0;
            const sinal = ef.tipo === 'ganha' ? 1 : -1;
            if (anuladoEf) { resultadoEf = '✨ Efeito anulado — você não perdeu nada!'; }
            else if (ef.acao === 'xp') { jog.xp = Math.max(0, (jog.xp || 0) + sinal * ef.valor); resultadoEf = `${sinal > 0 ? '⭐ Você ganhou' : '⭐ Você perdeu'} *${ef.valor} XP*!`; }
            else if (ef.acao === 'gold') { jog.gold = Math.max(0, (jog.gold || 0) + sinal * ef.valor); resultadoEf = `${sinal > 0 ? '🌟 Você ganhou' : '🌟 Você perdeu'} *${ef.valor} Gold*!`; }
            else if (ef.acao === 'pocao') { jog.inventario.pocao = (jog.inventario.pocao || 0) + ef.valor; resultadoEf = `🧪 Você ganhou *${ef.valor} poções*!`; }
            else if (ef.acao === 'escudo') { jog.escudoGoldAte = Date.now() + 24 * 60 * 60000; resultadoEf = '🛡️ Escudo Gold ativo por *24 horas*!'; }
            else if (ef.acao === 'cura') { jog.hpAtual = null; jog.manaAtual = null; resultadoEf = '💚 Vida e mana *restauradas*!'; }
            else if (ef.acao === 'dano') { jog.hpAtual = Math.max(1, (jog.hpAtual ?? 100) - 30); resultadoEf = '🩸 Você perdeu *30 de HP*!'; }
            else if (ef.acao === 'pontos') { jog.pontosSemana = Math.max(0, (jog.pontosSemana || 0) + sinal * ef.valor); resultadoEf = `${sinal > 0 ? '🏆 Você ganhou' : '🏆 Você perdeu'} *${ef.valor} pontos da semana*!`; }
            else { const valorEf = (ef.tipo === 'perde' && temPetAtivoAnomalia(jog, 'olho-vazio')) ? ef.valor * 2 : ef.valor; jog.moedas = Math.max(0, jog.moedas + sinal * valorEf); resultadoEf = sinal > 0 ? `🪙 Você ganhou *${valorEf} moedas* amaldiçoadas!` : `🪙 Você perdeu *${valorEf} moedas* pra maldição...${valorEf !== ef.valor ? ' 👁️ Seu Olho do Vazio dobrou a perda!' : ''}`; }
            if (ef.tipo === 'ganha' && temLojaAnomalia(jog, 'exclusivos', 'olho-gato')) { jog.moedas = (jog.moedas || 0) + 300; resultadoEf += ' 🧿 Seu *Olho de Gato* achou +300 moedas escondidas!'; }
            if (ef.tipo === 'ganha' && temPetAtivoAnomalia(jog, 'huggy')) { jog.moedas = (jog.moedas || 0) + Math.round(bonusPetAnomalia(jog, 'huggy', 500)); resultadoEf += ' 👹 Seu *Huggy Wuggy* te abraçou e achou +500 moedas!'; }
            if (ef.tipo === 'ganha' && !ef.acao) somarCotaAnomalia(jog, ef.valor + (temLojaAnomalia(jog, 'exclusivos', 'olho-gato') ? 300 : 0) + (temPetAtivoAnomalia(jog, 'huggy') ? Math.round(bonusPetAnomalia(jog, 'huggy', 500)) : 0));
            if (!anuladoEf && !jog.anomaliaLonga && Math.random() < 0.1) {
              const tipoLonga = Math.random() < 0.5 ? 'maldicao' : 'bencao';
              jog.anomaliaLonga = { tipo: tipoLonga, ate: Date.now() + 3 * 24 * 60 * 60000 };
              resultadoEf += tipoLonga === 'maldicao' ? `\n🌑 *MALDIÇÃO LONGA!* Por 3 dias seus prêmios da anomalia caem 10%. Vê em #maldicao.` : `\n✨ *BÊNÇÃO LONGA!* Por 3 dias seus prêmios da anomalia sobem 10%. Vê em #maldicao.`;
            }
            if (ef.tipo === 'perde' && !anuladoEf && !temLojaAnomalia(jog, 'exclusivos', 'manto') && Math.random() < 0.3 && !perseguicaoAnomalia.has(chaveEn)) {
              const entAn = ENTIDADES_ANOMALIA[Math.floor(Math.random() * ENTIDADES_ANOMALIA.length)];
              perseguicaoAnomalia.set(chaveEn, { nome: entAn, ts: Date.now() });
              resultadoEf += `\n👁️ *${entAn} começou a te seguir...* ele vai te perseguir por 10 minutos!`;
            }
            salvarRpg(CAMINHO_RPG, RPG);
          } catch {}
          await responder(`🌀 *ANOMALIA DETECTADA* 🌀${avisoEntidadeAn}\n\n💀 *EFEITO CURSED: ${ef.nome}*\n\n${ef.texto}\n\n${resultadoEf}${anuladoEf}${invertidoBullet ? '\n🐶 Seu *Bullet* latiu e inverteu a maldição em sorte!' : ''}\n👻 Você está amaldiçoado por 10 minutos.`);
          if (audioAn) { try { await enviarVozSants(sock, chatId, msg, `Efeito cursed: ${ef.nome}. ${ef.texto}`); } catch {} }
        } else {
          const idxEvAn = sortearIndiceEventoAnomalia();
          const ev = ANOMALIAS[idxEvAn];
          let bonusDiaAn = '';
          const premioEvAn = 150 + Math.floor(Math.random() * 251);
          try { registrarDiarioAnomalia(jogAn, 'eventos', idxEvAn); jogAn.moedas = (jogAn.moedas || 0) + premioEvAn; if (idxEvAn === idxDiaAn) { jogAn.moedas = (jogAn.moedas || 0) + 1000; bonusDiaAn = '\n\n✨ *É A ANOMALIA DO DIA!* +1.000 moedas de bônus!'; } somarCotaAnomalia(jogAn, premioEvAn + (idxEvAn === idxDiaAn ? 1000 : 0)); salvarRpg(CAMINHO_RPG, RPG); } catch {}
          await responder(`🌀 *ANOMALIA DETECTADA* 🌀${avisoEntidadeAn}\n\n${ev}\n\n🪙 Você achou *${premioEvAn} moedas* no meio da anomalia!${bonusDiaAn}`);
          if (audioAn) { try { await enviarVozSants(sock, chatId, msg, String(ev).replace(/[*_]/g, '')); } catch {} }
        }
        return;
      }

      // #anomaliagrupo — enigma pro grupo todo: primeiro que acertar ganha.
      if (comando === 'anomaliagrupo') {
        const enG2 = ENIGMAS_ANOMALIA[Math.floor(Math.random() * ENIGMAS_ANOMALIA.length)];
        const evG = ANOMALIAS[sortearIndiceEventoAnomalia()];
        enigmasGrupo.set(chatId, { ...enG2, ts: Date.now() });
        await responder(`🌀 *ANOMALIA EM GRUPO* 🌀\n\n${evG}\n\n👥 E tem enigma pra todo mundo:\n${enG2.texto}\n\n🏆 *Quem acertar primeiro ganha 2.000 moedas!* Responde aqui no grupo.`);
        return;
      }
      // #rankanomalia — quem escapou/sobreviveu mais.
      if (comando === 'rankanomalia') {
        const todos = Object.entries(RPG)
          .map(([jid, j]) => ({ jid, st: j.anomaliaStats || { jogadas: 0, escapes: 0, enigmas: 0, lendarias: 0, nivelBR: 0 } }))
          .filter((item) => (item.st.jogadas || 0) > 0 && item.jid.split('@')[0].replace(/\D/g, '').length >= 10 && ![sock.user?.id, sock.user?.lid].filter(Boolean).some((idBot) => mesmoJid(item.jid, idBot)))
          .sort((a, b) => (b.st.escapes - a.st.escapes) || (b.st.enigmas - a.st.enigmas) || (b.st.jogadas - a.st.jogadas));
        const lista = todos.slice(0, 10);
        const minhaPos = todos.findIndex((item) => mesmoJid(item.jid, remetente)) + 1;
        const medalhas = ['👑', '🥈', '🥉'];
        await responder([
          '╭─「 🌀 *RANK ANOMALIA* 🌀 」',
          '│ 🏮 Quem sobreviveu mais às anomalias',
          '├─────────────────',
          ...(lista.length ? lista.map((item, i) => `│ ${medalhas[i] || `*${i + 1}º*`} @${item.jid.split('@')[0]}\n│    🟨 ${item.st.escapes} escapes · 🧠 ${item.st.enigmas} enigmas · 🌟 ${item.st.lendarias} lendárias`) : ['│ Ninguém jogou anomalia ainda.']),
          '├─────────────────',
          minhaPos ? `│ Sua posição: *${minhaPos}º*` : '│ Você ainda não jogou. Manda #anomalia 👻',
        ].join('\n'), { mentions: lista.map((item) => item.jid) });
        return;
      }
      // #insignias — suas insígnias da anomalia.
      if (comando === 'insignias' || comando === 'insignia') {
        const jogI = jogadorRpg(RPG, remetente);
        const stI = statsAnomalia(jogI);
        verificarInsigniasAnomalia(jogI);
        const minhas = (jogI.titulos || []).filter((t) => INSIGNIAS_ANOMALIA.some((ins) => ins.titulo === t));
        const faltam = INSIGNIAS_ANOMALIA.filter((ins) => !minhas.includes(ins.titulo));
        const lojaI = lojaAnomalia(jogI);
        const meusItensI = [...lojaI.pets, ...lojaI.armas, ...lojaI.amuletos, ...lojaI.exclusivos].map((id) => { const it = LOJA_ANOMALIA.find((x) => x.id === id); if (!it) return null; const cp = jogI.anomaliaCopias?.[id]; const tot = it.limitado || it.unico || null; const sh = ehShinyAnomalia(jogI, id) ? ' ✨ SHINY' : ''; return it.nome + sh + (cp ? ` — cópia #${cp}${tot ? ` de ${tot}` : ''}${cp === 1 ? ' 🥇 PRIMEIRA CÓPIA' : ''}` : ''); }).filter(Boolean);
        await responder([
          '🏅 *SUAS INSÍGNIAS DA ANOMALIA*',
          '',
          `🟨 Escapes dos Backrooms: *${stI.escapes}* · 🧠 Enigmas: *${stI.enigmas}* · 🌟 Lendárias: *${stI.lendarias}* · 🌀 Jogadas: *${stI.jogadas}* · Nível Backrooms: *${stI.nivelBR}* · 👁️ Identificações certas: *${stI.vigias || 0}*`,
          '',
          minhas.length ? `✅ Você tem:\n${minhas.map((t) => `• ${t}`).join('\n')}` : 'Você ainda não tem nenhuma. Manda #anomalia pra começar 👻',
          '',
          meusItensI.length ? `🛒 Seus itens da loja (só você usa):\n${meusItensI.map((t) => `• ${t}`).join('\n')}` : '🛒 Você não tem itens da loja ainda. Vê na #lojaanomalia',
          '',
          (jogI.anomaliaShiny || []).length ? `✨ *Pets Shiny: ${(jogI.anomaliaShiny || []).length}* — efeito 1.5x! Vê em #shinys` : '✨ Nenhum pet Shiny ainda — 5% de chance ao comprar um pet (15% com Shiny Charm)!',
          '',
          textoBonusEquipRpgAnomalia(jogI) || '⚔️ Sem equipamento RPG: equipe espada/armadura/acessório na #loja pra ganhar bônus na #anomalia!',
          '',
          faltam.length ? `🔒 Faltam:\n${faltam.map((ins) => `• ${ins.titulo}`).join('\n')}` : '🎉 Você tem TODAS as insígnias!',
        ].join('\n'));
        return;
      }
      // #lojaanomalia — loja com pets, armas, amuletos, poções, raras e exclusivas.
      if (comando === 'lojaanomalia') {
        await responder(linhasLojaAnomalia(jogadorRpg(RPG, remetente)).join('\n'));
        return;
      }
      // #compraranomalia <número> — compra item da loja.
      if (comando === 'compraranomalia' || (comando === 'comprar' && /^\d+$/.test((args || [])[0] || ''))) {
        const numC = Number((args || [])[0]);
        const itemC = listaLojaAnomaliaCompleta()[numC - 1];
        if (!itemC) { await responder('🛒 Usa assim: #compraranomalia <número> — vê os números na #lojaanomalia.'); return; }
        const jogC = jogadorRpg(RPG, remetente);
        if (itemC.origem === 'rpg') {
          const itemR = LOJA_RPG[itemC.rpgId];
          if (itemR.nivelMin && nivelRpg(jogC.xp) < itemR.nivelMin) { await responder(`🔒 ${itemR.nome} libera no nível ${itemR.nivelMin}. Você está no nível ${nivelRpg(jogC.xp)}.`); return; }
          if ((jogC.moedas || 0) < itemR.preco) { await responder(`🪙 Faltam moedas! ${itemR.nome} custa *${itemR.preco.toLocaleString('pt-BR')}* e você tem *${(jogC.moedas || 0).toLocaleString('pt-BR')}*.`); return; }
          jogC.moedas -= itemR.preco;
          if (!jogC.inventario) jogC.inventario = {};
          jogC.inventario[itemC.rpgId] = (jogC.inventario[itemC.rpgId] || 0) + 1;
          let equipou = '';
          if (['arma', 'armadura', 'acessorio'].includes(itemR.tipo)) {
            if (!jogC.equipamentos) jogC.equipamentos = {};
            jogC.equipamentos[itemR.tipo] = itemC.rpgId;
            equipou = ' Já foi equipado!';
            regenerarRpg(jogC);
          }
          salvarRpg(CAMINHO_RPG, RPG);
          await responder(`🛒 Você comprou ${itemR.emoji} ${itemR.nome} 〔${textoRaridade(itemR.raridade)}〕!${equipou} Veja com !inventario`);
          return;
        }
        const stC = statsAnomalia(jogC);
        const reqC = requisitoLojaAnomalia(itemC, stC);
        if (reqC) { await responder(`🔒 ${itemC.nome} é exclusivo: ${reqC}.`); return; }
        const lojaC = lojaAnomalia(jogC);
        const listaC = itemC.cat === 'Pets' ? 'pets' : itemC.cat === 'Armas' ? 'armas' : itemC.cat === 'Amuletos' ? 'amuletos' : 'exclusivos';
        if (itemC.uso === 'passivo' && lojaC[listaC].includes(itemC.id)) { await responder(`🛒 Você já tem ${itemC.nome}!`); return; }
        if ((jogC.moedas || 0) < itemC.preco) { await responder(`🪙 Faltam moedas! ${itemC.nome} custa *${itemC.preco.toLocaleString('pt-BR')}* e você tem *${(jogC.moedas || 0).toLocaleString('pt-BR')}*.`); return; }
        if (itemC.cat === 'Pets' && lojaC.pets.length >= 10) { await responder('📦 Seu armazenamento de pets tá cheio (10/10)! Vende um no #mercado pra liberar lugar.'); return; }
        jogC.moedas -= itemC.preco;
        if (itemC.uso === 'consumivel') lojaC.consumiveis[itemC.id] = (lojaC.consumiveis[itemC.id] || 0) + 1;
        else if (itemC.uso === 'passivo') lojaC[listaC].push(itemC.id);
        else if (itemC.id === 'chave') { stC.nivelBR = Math.min(3, (stC.nivelBR || 0) + 1); }
        else if (itemC.id === 'pocao-cura' || itemC.id === 'agua') { jogC.hpAtual = null; jogC.manaAtual = null; if (itemC.id === 'agua') jogC.xp = (jogC.xp || 0) + 200; }
        else if (itemC.id === 'pocao-sangue') { jogC.xp = (jogC.xp || 0) + 400; }
        else if (itemC.id === 'pocao-sorte') { lojaC.consumiveis.olho = (lojaC.consumiveis.olho || 0) + 1; }
        let copiaC = null;
        if (itemC.unico) {
          if (itemC.unico === 1) { exclusivosAnomalia[itemC.id] = remetente; copiaC = 1; }
          else { exclusivosAnomalia.dragao = [...(exclusivosAnomalia.dragao || []), remetente]; copiaC = exclusivosAnomalia.dragao.length; }
          salvarExclusivosAnomalia();
        }
        if (itemC.limitado) {
          const listaL = copiasLimitadoAnomalia(itemC.id);
          listaL.push(remetente); copiaC = listaL.length;
          salvarExclusivosAnomalia();
        }
        if (copiaC) {
          if (!jogC.anomaliaCopias || typeof jogC.anomaliaCopias !== 'object') jogC.anomaliaCopias = {};
          jogC.anomaliaCopias[itemC.id] = copiaC;
          if (!Array.isArray(jogC.titulos)) jogC.titulos = [];
          if (copiaC === 1) { const tit1 = `🥇 Primeira Cópia — ${itemC.nome}`; if (!jogC.titulos.includes(tit1)) jogC.titulos.push(tit1); }
        }
        let veioShiny = false;
        if (itemC.cat === 'Pets') {
          const chanceShiny = temLojaAnomalia(jogC, 'amuletos', 'shiny-charm') ? 0.15 : 0.05;
          if (Math.random() < chanceShiny) {
            veioShiny = true;
            if (!Array.isArray(jogC.anomaliaShiny)) jogC.anomaliaShiny = [];
            if (!jogC.anomaliaShiny.includes(itemC.id)) jogC.anomaliaShiny.push(itemC.id);
            if (!Array.isArray(jogC.titulos)) jogC.titulos = [];
            const titSh = `✨ Shiny — ${itemC.nome}`;
            if (!jogC.titulos.includes(titSh)) jogC.titulos.push(titSh);
          }
        }
        if (['coroa', 'manto', 'coroa-rei', 'lamina', 'dragao'].includes(itemC.id)) { if (!Array.isArray(jogC.titulos)) jogC.titulos = []; const titC = { coroa: '👑 Coroa da Anomalia', manto: '🟨 Manto da Entidade', 'coroa-rei': '👑 Rei Amaldiçoado', lamina: '🗡️ Portador da Lâmina', dragao: '🐉 Domador de Dragão' }[itemC.id]; if (titC && !jogC.titulos.includes(titC)) jogC.titulos.push(titC); }
        let msgPetC = '';
        if (itemC.cat === 'Pets') {
          const atC = petsAtivosAnomalia(jogC);
          if (!atC.includes(itemC.id) && atC.length < 3) atC.push(itemC.id);
          msgPetC = atC.includes(itemC.id) ? '\n🐾 Já tá em uso! O efeito vale a partir de agora.' : '\n📦 Guardado — você já tá usando 3 pets. Desativa um com #desativarpet e ativa esse com #ativarpet.';
        }
        salvarRpg(CAMINHO_RPG, RPG);
        await responder(`🛒 *Comprado: ${itemC.nome}!*${veioShiny ? '\n✨✨ *PET SHINY!* ✨✨ Seu pet veio BRILHANTE igual Pokémon! Efeito 1.5x mais forte! Título: ✨ Shiny — ' + itemC.nome : ''}${copiaC ? `\n📀 Você pegou a *cópia #${copiaC}${itemC.limitado ? ` de ${itemC.limitado}` : itemC.unico ? ` de ${itemC.unico}` : ''}*!${copiaC === 1 ? ' 🥇 *PRIMEIRA CÓPIA DO MUNDO!* Ninguém mais vai ter a #1.' : ''}` : ''}\n${itemC.cat === 'Pets' ? msgPetC : itemC.uso === 'instantaneo' ? '✨ Efeito aplicado na hora!' : itemC.uso === 'consumivel' ? '🎒 Guardado — usa sozinho na próxima anomalia.' : '✨ Equipado — o efeito já tá valendo!'}`);
        return;
      }
      // #shinys — lista os pets Shiny da pessoa.
      if (comando === 'shinys') {
        const jogSh = jogadorRpg(RPG, remetente);
        const listaSh = (jogSh.anomaliaShiny || []).map((id) => { const it = LOJA_ANOMALIA.find((x) => x.id === id); return it ? `✨ ${it.nome} — efeito 1.5x mais forte` : null; }).filter(Boolean);
        await responder(listaSh.length ? `✨ *SEUS PETS SHINY* ✨\n\n${listaSh.map((t) => `• ${t}`).join('\n')}\n\nIgual Pokémon: raro, brilhante e mais forte!` : '✨ Você ainda não tem nenhum pet Shiny. Cada pet comprado tem 5% de vir Shiny (15% com o 🌟 Shiny Charm da loja)!');
        return;
      }
      // #meuspets / #ativarpet / #desativarpet — time de pets (até 3 em uso, até 10 guardados).
      if (comando === 'meuspets') {
        await responder(textoMeusPets(jogadorRpg(RPG, remetente)));
        return;
      }
      if (comando === 'ativarpet' || comando === 'desativarpet') {
        const jogP = jogadorRpg(RPG, remetente);
        const lojaP = lojaAnomalia(jogP);
        const ativosP = petsAtivosAnomalia(jogP);
        const guardadosP = lojaP.pets.filter((id) => !ativosP.includes(id));
        const argP = (args || []).join(' ').trim();
        if (!argP) { await responder(textoMeusPets(jogP)); return; }
        const normP = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const listaP = comando === 'ativarpet' ? guardadosP : ativosP;
        if (!listaP.length) { await responder(comando === 'ativarpet' ? '🐾 Você não tem nenhum pet guardado. Compra na #lojaanomalia!' : '🐾 Você não tem nenhum pet em uso. Ativa com #ativarpet!'); return; }
        let alvoP = null;
        const numP = Number(argP);
        if (Number.isInteger(numP) && numP >= 1 && numP <= listaP.length) alvoP = listaP[numP - 1];
        else {
          const exato = listaP.find((id) => { const it = LOJA_ANOMALIA.find((x) => x.id === id); return normP(it.nome) === normP(argP) || id === normP(argP); });
          if (exato) alvoP = exato;
          else {
            const cands = listaP.filter((id) => { const it = LOJA_ANOMALIA.find((x) => x.id === id); return normP(it.nome).includes(normP(argP)); });
            if (cands.length === 1) alvoP = cands[0];
            else if (cands.length > 1) { await responder(`🤔 Qual pet? ${cands.map((id) => LOJA_ANOMALIA.find((x) => x.id === id).nome).join(', ')} — escreve o nome completo.`); return; }
          }
        }
        if (!alvoP) { await responder(`❓ Não achei esse pet ${comando === 'ativarpet' ? 'nos seus guardados' : 'nos seus em uso'}. Vê com #meuspets.`); return; }
        const itP = LOJA_ANOMALIA.find((x) => x.id === alvoP);
        if (comando === 'ativarpet') {
          if (ativosP.length >= 3) { await responder('⚔️ Você já tá usando 3 pets! Desativa um com #desativarpet primeiro.'); return; }
          ativosP.push(alvoP);
          salvarRpgAgora();
          await responder(`✅ *${itP.nome} agora tá em uso!* (${ativosP.length}/3) O efeito dele já tá valendo.`);
        } else {
          ativosP.splice(ativosP.indexOf(alvoP), 1);
          salvarRpgAgora();
          await responder(`💤 *${itP.nome} desativado.* Ele continua guardado — ativa de novo com #ativarpet quando quiser.`);
        }
        return;
      }
      // #menuanomalia — menu de tudo da anomalia.
      if (comando === 'menuanomalia') {
        await responder(textoMenuAnomalia(PREFIXO, CONFIG.dono));
        return;
      }
      // #investigar — cacada fantasma estilo Phasmophobia: 3 evidencias.
      if (comando === 'investigar') {
        const jogIv = jogadorRpg(RPG, remetente);
        const argIv = (args || []).join(' ').toLowerCase();
        if (!jogIv.anomaliaInvestigacao || typeof jogIv.anomaliaInvestigacao !== 'object') {
          jogIv.anomaliaInvestigacao = { fantasma: FANTASMAS_INVESTIGAR[Math.floor(Math.random() * FANTASMAS_INVESTIGAR.length)], evidencias: [] };
          salvarRpg(CAMINHO_RPG, RPG);
        }
        const inv = jogIv.anomaliaInvestigacao;
        if (/resgatar|identificar/.test(argIv)) {
          if (inv.evidencias.length < 3) { await responder(`🔦 Você só tem *${inv.evidencias.length}/3* evidências. Joga #anomalia pra achar mais!`); return; }
          try { jogIv.moedas = (jogIv.moedas || 0) + 5000; jogIv.gold = (jogIv.gold || 0) + 50; if (!Array.isArray(jogIv.titulos)) jogIv.titulos = []; if (!jogIv.titulos.includes('👻 Caçador de Fantasmas')) jogIv.titulos.push('👻 Caçador de Fantasmas'); delete jogIv.anomaliaInvestigacao; salvarRpg(CAMINHO_RPG, RPG); } catch {}
          await responder(`👻 *FANTASMA IDENTIFICADO: ${inv.fantasma}!* 👻\n\nEvidências: ${inv.evidencias.join(' · ')}\n\n🪙 *5.000 moedas*\n🌟 *50 Gold*\n👑 Título: *Caçador de Fantasmas*\n\nTem outro fantasma na casa... usa #investigar pra caçar de novo!`);
          return;
        }
        await responder(`🔦 *INVESTIGAÇÃO PARANORMAL* 🔦\n\nTem um fantasma nessa casa. Descubra quem é com 3 evidências:\n\n${EVIDENCIAS_INVESTIGAR.map((e) => inv.evidencias.includes(e) ? `✅ ${e}` : `⬜ ${e}`).join('\n')}\n\nProgresso: *${inv.evidencias.length}/3*\n💡 Jogue #anomalia — cada anomalia pode revelar uma evidência!${temLojaAnomalia(jogIv, 'amuletos', 'emf') ? '\n📻 Seu Leitor EMF aumenta a chance!' : ''}${inv.evidencias.length >= 3 ? '\n\n🎉 Achou as 3! Usa #investigar resgatar' : ''}`);
        return;
      }
      // #cota — cota da Lethal Company: 15.000 moedas da anomalia em 3 dias.
      if (comando === 'cota') {
        const jogCt = jogadorRpg(RPG, remetente);
        const argCt = (args || []).join(' ').toLowerCase();
        let cota = jogCt.anomaliaCota;
        if (!cota || typeof cota !== 'object' || Date.now() - (cota.inicio || 0) > 3 * 24 * 60 * 60000) {
          cota = { inicio: Date.now(), acumulado: 0, meta: 15000, resgatada: false };
          jogCt.anomaliaCota = cota;
          salvarRpg(CAMINHO_RPG, RPG);
        }
        if (/resgatar/.test(argCt)) {
          if (cota.resgatada) { await responder('🚀 Você já resgatou essa cota. A próxima começa em 3 dias.'); return; }
          if ((cota.acumulado || 0) < cota.meta) { await responder(`⏳ Cota incompleta: *${(cota.acumulado || 0).toLocaleString('pt-BR')}/${cota.meta.toLocaleString('pt-BR')}* moedas. Continua jogando #anomalia!`); return; }
          try { cota.resgatada = true; jogCt.moedas = (jogCt.moedas || 0) + 10000; jogCt.gold = (jogCt.gold || 0) + 100; if (!Array.isArray(jogCt.titulos)) jogCt.titulos = []; if (!jogCt.titulos.includes('🚀 Funcionário do Mês')) jogCt.titulos.push('🚀 Funcionário do Mês'); salvarRpg(CAMINHO_RPG, RPG); } catch {}
          await responder(`🚀 *COTA CUMPRIDA!* 🚀\n\nA Companhia tá feliz com você.\n\n🪙 *10.000 moedas*\n🌟 *100 Gold*\n👑 Título: *Funcionário do Mês*`);
          return;
        }
        const diasRest = Math.max(0, Math.ceil((3 * 24 * 60 * 60000 - (Date.now() - cota.inicio)) / (24 * 60 * 60000)));
        await responder(`🚀 *COTA DA COMPANHIA* 🚀\n\nJunte *${cota.meta.toLocaleString('pt-BR')} moedas* jogando #anomalia em 3 dias ou você é demitido (brincadeira... ou não).\n\nProgresso: *${(cota.acumulado || 0).toLocaleString('pt-BR')}/${cota.meta.toLocaleString('pt-BR')}*${(cota.acumulado || 0) >= cota.meta ? '\n🎉 Cota batida! Usa #cota resgatar' : ''}\n⏳ Restam *${diasRest} dia(s)*`);
        return;
      }
      // #anomaliadodia — evento especial do dia.
      if (comando === 'anomaliadodia') {
        const idxDd = eventoDoDiaAnomalia();
        await responder(`📅 *ANOMALIA DO DIA* 📅\n\nHoje o evento especial é:\n\n${ANOMALIAS[idxDd]}\n\n✨ Se ele cair pra você no #anomalia hoje, ganha *+1.000 moedas* de bônus!`);
        return;
      }
      // #diario — colecao de anomalias vividas.
      if (comando === 'diarioanomalia') {
        const jogD = jogadorRpg(RPG, remetente);
        const d = diarioAnomalia(jogD);
        const tot = { eventos: ANOMALIAS.length, enigmas: ENIGMAS_ANOMALIA.length, cursed: EFEITOS_CURSED.length, labirintos: ESCOLHAS_ANOMALIA.length };
        const soma = d.eventos.length + d.enigmas.length + d.cursed.length + d.labirintos.length;
        const somaTot = tot.eventos + tot.enigmas + tot.cursed + tot.labirintos;
        await responder([
          '📖 *DIÁRIO DE ANOMALIAS* 📖',
          '',
          `👻 Você já viveu *${soma} de ${somaTot}* anomalias (*${Math.round((soma / somaTot) * 100)}%*)`,
          '',
          `🎭 Acontecimentos: ${d.eventos.length}/${tot.eventos}`,
          `🧠 Enigmas: ${d.enigmas.length}/${tot.enigmas}`,
          `💀 Efeitos cursed: ${d.cursed.length}/${tot.cursed}`,
          `🌀 Labirintos: ${d.labirintos.length}/${tot.labirintos}`,
          '',
          'Joga #anomalia todo dia pra completar o diário!',
        ].join('\n'));
        return;
      }
      // #missaosemanal — missao da semana.
      if (comando === 'missaosemanal') {
        const jogM = jogadorRpg(RPG, remetente);
        const { missao, progresso, resgatada } = missaoSemanalAnomalia(jogM);
        const argM = (args || []).join(' ').toLowerCase();
        if (/resgatar|pegar|recompensa/.test(argM)) {
          if (resgatada) { await responder('🎁 Você já resgatou a missão dessa semana. Volta na próxima!'); return; }
          if (progresso < missao.meta) { await responder(`⏳ Ainda não completou: ${progresso}/${missao.meta}. Continua jogando!`); return; }
          try { jogM.anomaliaMissao.resgatada = true; jogM.moedas = (jogM.moedas || 0) + missao.premioMoedas; jogM.gold = (jogM.gold || 0) + missao.premioGold; salvarRpg(CAMINHO_RPG, RPG); } catch {}
          await responder(`🎁 *MISSÃO DA SEMANA COMPLETA!* 🎁\n\n${missao.titulo}\n\n🪙 *${missao.premioMoedas.toLocaleString('pt-BR')} moedas*\n🌟 *${missao.premioGold} Gold*`);
          return;
        }
        await responder(`📋 *MISSÃO DA SEMANA* 📋\n\n${missao.titulo}\n${missao.desc}\n\nProgresso: *${Math.min(progresso, missao.meta)}/${missao.meta}*${progresso >= missao.meta ? (resgatada ? '\n✅ Já resgatada!' : '\n🎁 Completa! Usa #missaosemanal resgatar') : ''}\n\nPrêmio: 🪙 ${missao.premioMoedas.toLocaleString('pt-BR')} moedas + 🌟 ${missao.premioGold} Gold`);
        return;
      }
      // #maldicao — maldicao/bencao longa.
      if (comando === 'maldicao') {
        const jogL = jogadorRpg(RPG, remetente);
        const l = longaAnomalia(jogL);
        if (!l) { await responder('😌 Você não tem maldição nem bênção longa no momento. Elas aparecem de vez em quando depois de um efeito cursed (10% de chance) e duram 3 dias.'); return; }
        const dias = Math.ceil((l.ate - Date.now()) / (24 * 60 * 60000));
        await responder(l.tipo === 'maldicao'
          ? `🌑 *MALDIÇÃO LONGA* 🌑\n\nSeus prêmios da anomalia estão 10% menores.\n⏳ Falta(m) *${dias} dia(s)* pra ela passar.`
          : `✨ *BÊNÇÃO LONGA* ✨\n\nSeus prêmios da anomalia estão 10% maiores!\n⏳ Falta(m) *${dias} dia(s)* pra ela acabar. Aproveita!`);
        return;
      }
      // #chefe — chefe da anomalia, 1x por dia.
      if (comando === 'chefe') {
        const jogB = jogadorRpg(RPG, remetente);
        const hojeB = dataHojeAnomalia();
        if (jogB.anomaliaChefeDia === hojeB) { await responder('👹 Você já enfrentou o chefe hoje. Ele volta amanhã...'); return; }
        const chaveB = `${chatId}:${remetente}`;
        const chaveBAlt = remetenteAlt ? `${chatId}:${remetenteAlt}` : null;
        if (chefesAnomalia.has(chaveB) || (chaveBAlt && chefesAnomalia.has(chaveBAlt))) { const stB = chefesAnomalia.get(chaveB) || chefesAnomalia.get(chaveBAlt); await responder(stB?.escolha ? '👹 Você já tá escolhendo! Responde *1* pra ir pra cima ou *2* pra fugir.' : '👹 Você já tá lutando! Responde 1, 2 ou 3 — ou escreve fugir pra correr!'); return; }
        const boss = CHEFES_ANOMALIA[Math.floor(new Date().getDate()) % CHEFES_ANOMALIA.length];
        const nivelB = nivelRpg(jogB.xp);
        let statsB = null; try { statsB = estatisticasRpg(jogB); } catch {}
        const fracoB = nivelB < (boss.nivel || 1);
        const bEqB = bonusEquipRpgAnomalia(jogB);
        let habB = null; try { habB = textoHabilidadeClasse(jogB); } catch {}
        guardarPendenteAnomalia(chefesAnomalia, chatId, remetente, remetenteAlt, { boss, escolha: true, ts: Date.now() });
        await responder(`👹 *${boss.nome} APARECEU!* 👹\n\n💀 HP: *${boss.hp}* · 💥 Dano: *${boss.danoMin}-${boss.danoMax}* por golpe${boss.escudo ? ` · 🌑 Escudo de trevas: *${boss.escudo}*` : ''}\n🏆 Prêmio: 🪙 *${boss.premioMoedas.toLocaleString('pt-BR')} moedas* + 🌟 *${boss.premioGold} Gold* · 👑 Título: *${boss.titulo}*\n📊 Recomendado: *nível ${boss.nivel || 1}* — você tá no *nível ${nivelB}*${statsB ? ` (⚔️ ${statsB.ataque} atk · 🛡️ ${statsB.defesa} def · ❤️ ${statsB.hpMax} HP)` : ''}${bEqB.danoChefe > 0 || bEqB.reducaoChefe > 0 ? `\n⚔️ Seu equipamento: +${bEqB.danoChefe} dano no chefe · -${bEqB.reducaoChefe} dano sofrido` : ''}${habB ? `\n${habB}` : ''}${fracoB ? `\n\n⚠️ *VOCÊ TÁ FRACO PRA ESSE CHEFE!* Ele bate forte e você tá *${(boss.nivel || 1) - nivelB} nível(is)* abaixo do recomendado. Vai pra cima mesmo assim ou foge?` : `\n\n💪 Você tá pronto pra ele!`}${boss.semFuga ? `\n\n🔒 *ESSE CHEFE NÃO DEIXA FUGIR!* Não tem saída — você vai ter que lutar!` : ''}${boss.amaldicoado ? `\n\n☠️ *CHEFE AMALDIÇOADO!* Ele tem aura de maldição (pode te tirar HP ou se curar no meio da luta) e, se te derrotar, te marca com uma maldição de 3 dias! Mas derrotar ele dá +50% de moedas e +50 Gold!` : ''}\n\n*1)* ⚔️ Ir pra cima!${boss.semFuga ? '' : '\n*2)* 🏃 Fugir'}\n\nResponde *1*${boss.semFuga ? '' : ' ou *2*'}!`);
        return;
      }
      // #anomaliadupla — enigma em dupla.
      if (comando === 'anomaliadupla') {
        const alvoD = extrairAlvo(msg, args) || null;
        if (!alvoD) { await responder('👥 Usa assim: #anomaliadupla @pessoa — vocês dois enfrentam um enigma juntos!'); return; }
        if (alvoD === remetente) { await responder('👥 Você não pode fazer dupla consigo mesmo...'); return; }
        if (duplasAnomalia.has(chatId)) { await responder('👥 Já tem uma dupla jogando aqui. Espera acabar.'); return; }
        const enD = ENIGMAS_ANOMALIA[Math.floor(Math.random() * ENIGMAS_ANOMALIA.length)];
        duplasAnomalia.set(chatId, { j1: remetente, j2: alvoD, en: enD, tentativas: 0, ts: Date.now() });
        await sock.sendMessage(chatId, { text: `👥 *ENIGMA EM DUPLA!* 👥\n\n@${remetente.split('@')[0]} chamou @${alvoD.split('@')[0]} pra enfrentar um enigma juntos!\n\n${enD.texto}\n\n👻 Só os dois podem responder. Quem acertar primeiro ganha *1.500 moedas* e o parceiro *500*! Vocês têm 3 tentativas.`, mentions: [remetente, alvoD], quoted: msg }).catch(() => {});
        return;
      }
      // #mercado — ofertas de itens da anomalia.
      if (comando === 'mercado') {
        if (!mercadoAnomalia.length) { await responder('🏴‍☠️ *MERCADO NEGRO* 🏴‍☠️\n\nNinguém tá vendendo nada agora. Vende o seu com #vendermercado <nº> <preço> (nº da #lojaanomalia).'); return; }
        const linhasM = ['🏴‍☠️ *MERCADO NEGRO* 🏴‍☠️', '', 'Compra com: #comprarmercado <nº>', ''];
        mercadoAnomalia.forEach((of, i) => linhasM.push(`${i + 1}. ${of.nome} — *${of.preco.toLocaleString('pt-BR')} moedas*\n   Vendedor: @${of.vendedor.split('@')[0]}`));
        await responder(linhasM.join('\n'), { mentions: mercadoAnomalia.map((of) => of.vendedor) });
        return;
      }
      // #vendermercado <nº> <preço> — anuncia item no mercado.
      if (comando === 'vendermercado') {
        const numV = Number((args || [])[0]);
        const precoV = Number((args || [])[1]);
        const itemV = listaLojaAnomaliaCompleta()[numV - 1];
        if (!itemV || !precoV || precoV <= 0) { await responder('🏴‍☠️ Usa assim: #vendermercado <nº> <preço> — o nº é o da #lojaanomalia.'); return; }
        if (itemV.uso !== 'passivo') { await responder('🏴‍☠️ Só dá pra vender item permanente (pet, arma, amuleto ou exclusiva). Poção e consumível não.'); return; }
        const jogV = jogadorRpg(RPG, remetente);
        const listaV = itemV.cat === 'Pets' ? 'pets' : itemV.cat === 'Armas' ? 'armas' : itemV.cat === 'Amuletos' ? 'amuletos' : 'exclusivos';
        if (!lojaAnomalia(jogV)[listaV].includes(itemV.id)) { await responder(`🏴‍☠️ Você não tem *${itemV.nome}* pra vender.`); return; }
        lojaAnomalia(jogV)[listaV] = lojaAnomalia(jogV)[listaV].filter((x) => x !== itemV.id);
        if (itemV.cat === 'Pets') { const atV = petsAtivosAnomalia(jogV); const ixV = atV.indexOf(itemV.id); if (ixV >= 0) atV.splice(ixV, 1); }
        if (jogV.anomaliaCopias) delete jogV.anomaliaCopias[itemV.id];
        mercadoAnomalia.push({ id: itemV.id, nome: itemV.nome, preco: precoV, vendedor: remetente, copia: (jogV.anomaliaCopias || {})[itemV.id] || null, ts: Date.now() });
        salvarMercadoAnomalia(); salvarRpg(CAMINHO_RPG, RPG);
        await responder(`🏴‍☠️ *À venda!* ${itemV.nome} por *${precoV.toLocaleString('pt-BR')} moedas* no mercado. Quem quiser: #comprarmercado ${mercadoAnomalia.length}`);
        return;
      }
      // #comprarmercado <nº> — compra oferta do mercado.
      if (comando === 'comprarmercado') {
        const numK = Number((args || [])[0]);
        const of = mercadoAnomalia[numK - 1];
        if (!of) { await responder('🏴‍☠️ Usa assim: #comprarmercado <nº> — vê as ofertas na #mercado.'); return; }
        if (of.vendedor === remetente) { await responder('🏴‍☠️ É o seu próprio anúncio. Pra tirar, me fala que eu tiro.'); return; }
        const jogK = jogadorRpg(RPG, remetente);
        if ((jogK.moedas || 0) < of.preco) { await responder(`🏴‍☠️ Você precisa de *${of.preco.toLocaleString('pt-BR')} moedas* — você tem ${(jogK.moedas || 0).toLocaleString('pt-BR')}.`); return; }
        const itemK = LOJA_ANOMALIA.find((x) => x.id === of.id);
        if (!itemK) { await responder('🏴‍☠️ Esse item não existe mais.'); return; }
        const listaK = itemK.cat === 'Pets' ? 'pets' : itemK.cat === 'Armas' ? 'armas' : itemK.cat === 'Amuletos' ? 'amuletos' : 'exclusivos';
        if (lojaAnomalia(jogK)[listaK].includes(itemK.id)) { await responder(`🏴‍☠️ Você já tem *${itemK.nome}*.`); return; }
        if (itemK.cat === 'Pets' && lojaAnomalia(jogK).pets.length >= 10) { await responder('📦 Seu armazenamento de pets tá cheio (10/10)! Vende um no #mercado pra liberar lugar.'); return; }
        try {
          jogK.moedas -= of.preco;
          const vendK = jogadorRpg(RPG, of.vendedor);
          vendK.moedas = (vendK.moedas || 0) + of.preco;
          lojaAnomalia(jogK)[listaK].push(itemK.id);
          if (itemK.cat === 'Pets') { const atK = petsAtivosAnomalia(jogK); if (!atK.includes(itemK.id) && atK.length < 3) atK.push(itemK.id); }
          if (of.copia) { if (!jogK.anomaliaCopias || typeof jogK.anomaliaCopias !== 'object') jogK.anomaliaCopias = {}; jogK.anomaliaCopias[itemK.id] = of.copia; if (!Array.isArray(jogK.titulos)) jogK.titulos = []; if (of.copia === 1) { const titK = `🥇 Primeira Cópia — ${itemK.nome}`; if (!jogK.titulos.includes(titK)) jogK.titulos.push(titK); } }
          if (itemK.unico || itemK.limitado) transferirExclusivoAnomalia(itemK.id, of.vendedor, remetente);
          mercadoAnomalia.splice(numK - 1, 1);
          salvarMercadoAnomalia(); salvarRpg(CAMINHO_RPG, RPG);
        } catch {}
        await responder(`🏴‍☠️ *Comprado no mercado!* ${itemK.nome} agora é seu por *${of.preco.toLocaleString('pt-BR')} moedas*! 👻`);
        return;
      }
      // !diagnostico — saúde da bot (só dono/subdona).
      if (comando === 'diagnostico' || comando === 'diagnóstico') {
        if (!souDonoOuSub) { await responder('👻 Só meu mestre e a subdona podem ver o diagnóstico.'); return; }
        const checar = async (cmd, argsCmd) => {
          try { const { stdout } = await execFileAsync(cmd, argsCmd, { timeout: 15000 }); return String(stdout).split('\n')[0].slice(0, 60); }
          catch { return null; }
        };
        const [yt, ff] = await Promise.all([checar('yt-dlp', ['--version']), checar('ffmpeg', ['-version'])]);
        let commit = null;
        try {
          const r = await execFileAsync('git', ['rev-parse', '--short', 'HEAD'], { cwd: __dirname, timeout: 10000 });
          commit = String(r.stdout).trim().slice(0, 20);
        } catch { commit = null; }
        const filaTotal = Object.values(CONFIG.filaMusica || {}).reduce((n, f) => n + (Array.isArray(f) ? f.length : 0), 0);
        // Debug de jogos pendentes (pra descobrir por que o "1"/"2" não vai):
        // mostra o identificador de quem pediu e as chaves guardadas neste chat.
        const chavesChat = (mapa) => [...mapa.keys()].filter((k) => String(k).startsWith(`${chatId}:`));
        const pendentesDbg = [
          `🧑 Você: ${remetente}${remetenteAlt ? ` | alt: ${remetenteAlt}` : ''}`,
          `🌀 Labirinto: ${chavesChat(escolhasPendentes).join(', ') || 'nenhum'}`,
          `👁️ Vigia: ${chavesChat(vigiasTrabalho).join(', ') || 'nenhum'}`,
          `🎲 Rolagem classe: ${chavesChat(rolagemClassePendente).join(', ') || 'nenhum'}`,
          `❓ Enigma: ${chavesChat(enigmasPendentes).join(', ') || 'nenhum'}`,
          `👹 Chefe: ${chavesChat(chefesAnomalia).join(', ') || 'nenhum'}`,
        ].join('\n');
        await responder([
          '🩺 *Diagnóstico da Sants*', '',
          `📌 Versão (commit): ${commit || 'não consegui ver'}`,
          `⏱️ Online há: ${formatarUptime(Date.now() - INICIO)}`,
          `🟢 Node: ${process.version} | Memória: ${Math.round(process.memoryUsage().rss / 1048576)} MB`,
          `${yt ? '✅' : '❌'} yt-dlp: ${yt || 'não achei'}`,
          `${ff ? '✅' : '❌'} ffmpeg: ${ff || 'não achei'}`,
          `${nomeProvedorIA() ? '✅' : '❌'} IA: ${nomeProvedorIA() || 'sem chave'}`,
          `👻 Prefixo: ${PREFIXO} | Bot: ${CONFIG.botDesligado ? 'desligada' : 'ligada'}`,
          `🎵 Músicas na fila: ${filaTotal}`,
          '', '🔍 *Jogos pendentes neste chat:*',
          pendentesDbg,
          '', '⚠️ *Últimos erros:*',
          ...(ULTIMOS_ERROS.length ? ULTIMOS_ERROS.slice(-5) : ['nenhum desde que liguei 🎉']),
        ].join('\n'));
        return;
      }

      // !ia / !sants / !perguntar — conversa com a IA no papel da Sants.
      // !ia on/off liga ou desliga a conversa neste grupo (só admins).
      if (comando === 'ia' || comando === 'sants' || comando === 'perguntar') {
        const primeira = (args[0] || '').toLowerCase();
        if (['on', 'off', '1', '0', 'ligar', 'desligar', 'ativar', 'desativar'].includes(primeira)) {
          if (!(await exigeAdminGrupo())) return;
          await toggleGrupo('ia', 'Conversa com IA', 'ia');
          return;
        }
        if (primeira === 'status') {
          const provedor = nomeProvedorIA();
          const estadoGrupo = ehGrupo(chatId)
            ? `\nNeste grupo: ${configGrupo(chatId).ia !== false ? '✅ ativada' : '❌ desativada'}`
            : '';
          await responder(provedor
            ? `👻 Minha IA está ligada (${provedor}). Chama meu nome, me marca ou usa !ia <pergunta>.${estadoGrupo}`
            : `👻 Minha IA ainda não foi ligada pelo mestre. Os comandos continuam funcionando normalmente.${estadoGrupo}`);
          return;
        }
        const pergunta = args.join(' ').trim();
        if (!pergunta) {
          await responder('👻 Fala comigo assim: !ia <pergunta>\nOu só chama meu nome no grupo. No privado, pode conversar direto.');
          return;
        }
        if (ehGrupo(chatId) && configGrupo(chatId).ia === false && !souDono) {
          await responder('👻 Minha conversa com IA está desativada neste grupo. Um admin pode ativar com !ia on.');
          return;
        }
        await conversarComIA({
          sock,
          msg,
          chatId,
          remetente,
          textoUsuario: pergunta,
          nome: String(msg.pushName || '').trim().slice(0, 40),
          papel: souDono ? 'dono' : souDonoOuSub ? 'subdona' : souIrmao ? 'irmao' : 'membro',
          ehGrupoMsg,
        });
        return;
      }

        const progressoMissao = (jogador, tipo, quantidade = 1) => {
        const missao = jogador.missaoAtual;
        if (!missao || missao.expiraEm < Date.now()) return;
        const definicao = MISSOES_RPG.find((m) => m.id === missao.id);
        if (definicao?.tipo === tipo) missao.progresso = (missao.progresso || 0) + quantidade;
      };
      const garantirMissao = (jogador) => {
        if (!jogador.missaoAtual || jogador.missaoAtual.expiraEm < Date.now()) {
          const definicao = MISSOES_RPG[Math.floor(Math.random() * MISSOES_RPG.length)];
          jogador.missaoAtual = { id: definicao.id, progresso: 0, expiraEm: Date.now() + 24 * 60 * 60 * 1000 };
        }
        return MISSOES_RPG.find((m) => m.id === jogador.missaoAtual.id);
      };

      // !sticker / !figurinha — responda uma imagem ou um vídeo
      // (até 10 segundos) com o comando. Vídeo vira figurinha animada.

      if (comando === 'qc' || comando === 'fakechat') {
        const ctxQc = msg.message?.extendedTextMessage?.contextInfo || {};
        const citadaQc = ctxQc.quotedMessage || {};
        let alvoQc = extrairAlvo(msg, partes);
        let textoQc = args.join(' ').replace(/@\d{5,}/g, '').trim();
        if (comando === 'qc' && !textoQc) textoQc = citadaQc.conversation || citadaQc.extendedTextMessage?.text || citadaQc.imageMessage?.caption || '';
        if (!alvoQc && ctxQc.participant) alvoQc = ctxQc.participant;
        if (!alvoQc || !textoQc) { await responder(comando === 'qc' ? '💬 Responda a mensagem da pessoa com !qc ou use !qc @pessoa texto' : '💬 Use !fakechat @pessoa texto'); return; }
        let nomeQc = '@' + alvoQc.split('@')[0];
        try {
          const candidatosQc = [alvoQc, ctxQc.participantPn, ctxQc.participant_pn].filter(Boolean);
          const pnAlvoQc = await pnDeJid(sock, alvoQc).catch(() => null);
          if (pnAlvoQc) candidatosQc.push(pnAlvoQc);
          try { const lidAlvoQc = await sock.signalRepository?.lidMapping?.getLIDForPN?.(pnAlvoQc || alvoQc); if (lidAlvoQc) candidatosQc.push(lidAlvoQc); } catch {}
          const algumQc = (fn) => candidatosQc.some(fn);
          const ps = await participantesDoGrupo(sock, chatId);
          const p = ps.find((x) => jidsDoParticipante(x).some((j) => candidatosQc.some((c) => mesmoJid(j, c))));
          const nomeCacheQc = candidatosQc.map((c) => nomesPorJid.get(c)).find(Boolean) || [...nomesPorJid.entries()].find(([jid]) => candidatosQc.some((c) => mesmoJid(jid, c)))?.[1];
          nomeQc = (algumQc((c) => ehDono(c) || c === CONFIG.donoLid) ? 'Haruki' : algumQc((c) => ehSubdono(c) || (CONFIG.subdonosLid || []).includes(c)) ? 'Momor' : algumQc((c) => ehIrmao(c)) ? 'Haru' : nomeCacheQc) || p?.notify || p?.name || p?.verifiedName || p?.pushName || p?.username || [...(nomesRecentes.get(chatId)?.entries() || [])].find(([,jid]) => candidatosQc.some((c) => mesmoJid(jid, c)))?.[0] || nomeQc;
          if (nomeQc && !nomeQc.startsWith('@')) nomeQc = nomeQc.replace(/^./, c => c.toUpperCase());
        } catch {}
        let fotoQc = null;
        try { const u = await sock.profilePictureUrl(alvoQc, 'image'); if (u) { const r = await fetch(u); if (r.ok) fotoQc = Buffer.from(await r.arrayBuffer()); } } catch {}
        const webpQc = await figurinhaBalao(nomeQc, textoQc, fotoQc).catch(() => null);
        if (!webpQc) { await responder('⚠️ Não consegui fazer essa figurinha agora.'); return; }
        await sock.sendMessage(chatId, { sticker: escreverExifFigurinha(webpQc, 'Sants Bot', comando) }, { quoted: msg });
        return;
      }

      if (comando === 'sticker' || comando === 'figurinha') {
        const citada = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const imagemCitada = citada?.imageMessage;
        const videoCitada = citada?.videoMessage;
        const imagemDireta = msg.message?.imageMessage;
        const videoDireto = msg.message?.videoMessage;

        if (!imagemCitada && !videoCitada && !imagemDireta && !videoDireto) {
          await responder('🖼️ Para criar uma figurinha, responda uma imagem ou um vídeo (até 10 segundos) com !figurinha.');
          return;
        }

        const ehVideo = !!(videoCitada || videoDireto);
        if (ehVideo) {
          // O WhatsApp só aceita figurinha animada de vídeo curto.
          const segundos = videoCitada?.seconds ?? videoDireto?.seconds;
          if (segundos && segundos > 10) {
            await responder(`⏱️ O vídeo tem ${segundos} segundos — o máximo para figurinha animada é 10 segundos. Manda um vídeo mais curto.`);
            return;
          }
        }

        // Baixa a mídia citada (ou a enviada junto com o comando).
        const mensagemMidia = imagemCitada || videoCitada
          ? { key: msg.key, message: citada }
          : msg;
        const buffer = await downloadMediaMessage(mensagemMidia, 'buffer', {});

        // O Baileys espera figurinha em webp — JPEG direto não vira sticker.
        const webp = ehVideo
          ? await converterVideoParaSticker(buffer)
          : await converterParaSticker(buffer);
        if (!webp) {
          await responder(ehVideo
            ? '⚠️ Não consegui criar a figurinha animada. Confira se o vídeo é válido (mp4, até 10s) e se o ffmpeg está instalado no Termux.'
            : '⚠️ Não consegui criar a figurinha. Confira se a imagem é válida ou rode `npm install sharp` no Termux e tente de novo.');
          return;
        }
        const webpComExif = escreverExifFigurinha(webp, 'Sants Bot', 'Sants');
        await sock.sendMessage(chatId, { sticker: webpComExif }, { quoted: msg });
        await responder(assinaturaSants());
        return;
      }

      // !figsom — figurinha com som: responda um vídeo (até 10s) com
      // o comando. O vídeo vira figurinha animada com o próprio áudio.
      if (comando === 'figsom' || comando === 'figurasom' || comando === 'soundsticker') {
        const citada = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const videoCitada = citada?.videoMessage;
        const videoDireto = msg.message?.videoMessage;
        if (!videoCitada && !videoDireto) {
          await responder('🎵 Para criar uma figurinha com som, responda um vídeo (até 10 segundos) com !figsom.');
          return;
        }
        const segundos = videoCitada?.seconds ?? videoDireto?.seconds;
        if (segundos && segundos > 10) {
          await responder(`⏱️ O vídeo tem ${segundos} segundos — o máximo para figurinha com som é 10 segundos. Manda um vídeo mais curto.`);
          return;
        }
        const mensagemMidia = videoCitada ? { key: msg.key, message: citada } : msg;
        const buffer = await downloadMediaMessage(mensagemMidia, 'buffer', {});
        // Converte o vídeo (imagem animada) e o áudio (ogg/opus) em paralelo.
        const [webp, ogg] = await Promise.all([
          converterVideoParaSticker(buffer),
          converterAudioParaOgg(buffer),
        ]);
        if (!webp) {
          await responder('⚠️ Não consegui criar a figurinha animada. Confira se o vídeo é válido (mp4, até 10s) e se o ffmpeg está instalado no Termux.');
          return;
        }
        if (!ogg) {
          await responder('🔇 Esse vídeo não tem som — manda um vídeo com áudio para criar a figurinha com som (ou usa !figurinha para a versão sem som).');
          return;
        }
        try {
          await enviarFigSom(sock, chatId, {
            sticker: webp,
            audio: ogg,
            citado: msg,
          });
        } catch (e) {
          console.error('Erro ao enviar figurinha com som:', e);
          // Fallback: manda a figurinha animada sem som.
          try {
            await sock.sendMessage(chatId, { sticker: webp }, { quoted: msg });
            await responder('⚠️ O som não foi — mandei a figurinha animada sem som. (A figurinha com som é um recurso novo e pode não funcionar em todo aparelho.)');
          } catch {
            await responder('⚠️ Não consegui enviar a figurinha com som.');
          }
        }
        return;
      }

      // D / del — sem prefixo: apaga a mensagem respondida.
      // Para apagar mensagem de outra pessoa, o bot precisa ser admin do grupo.
      if (comando === 'delete') {
        const m = msg.message || {};
        const ctx =
          m.extendedTextMessage?.contextInfo ||
          m.imageMessage?.contextInfo ||
          m.videoMessage?.contextInfo ||
          m.stickerMessage?.contextInfo;
        const idCitada = ctx?.stanzaId;
        const autorCitada = ctx?.participant;
        if (!idCitada) {
          await responder('🗑️ Para apagar, responda a mensagem com D.');
          return;
        }
        try {
          await sock.sendMessage(chatId, {
            delete: {
              remoteJid: chatId,
              fromMe: autorCitada === sock.user?.id,
              id: idCitada,
              ...(autorCitada ? { participant: autorCitada } : {}),
            },
          });
        } catch {
          await responder('⚠️ Não consegui apagar. Para apagar mensagem de outra pessoa, o bot precisa ser admin do grupo.');
        }
        return;
      }

      // take — sem prefixo: renomeia a figurinha respondida.
      // Uso: responda uma figurinha com: take Nome do pack | Autor
      // Sem nome, usa "Sants Bot" / "Sants".
      if (comando === 'take') {
        const citada = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const stickerCitada = citada?.stickerMessage;
        const stickerDireta = msg.message?.stickerMessage;
        if (!stickerCitada && !stickerDireta) {
          await responder('🏷️ Para renomear, responda uma figurinha com: take Nome do pack | Autor');
          return;
        }
        const mensagemSticker = stickerCitada
          ? { key: msg.key, message: citada }
          : msg;
        const buffer = await downloadMediaMessage(mensagemSticker, 'buffer', {});
        const [pack, autor] = args.join(' ').split('|').map((s) => s.trim());
        // O nome vai gravado no EXIF do arquivo (o Baileys ignora
        // packname/author no envio — ver escreverExifFigurinha).
        const bufferComExif = escreverExifFigurinha(buffer, pack || 'Sants Bot', autor || 'Sants');
        await sock.sendMessage(chatId, { sticker: bufferComExif }, { quoted: msg });
        await responder(assinaturaSants());
        return;
      }

      // !play / play — baixa o áudio do YouTube/SoundCloud com yt-dlp (externo).
      // Precisa de yt-dlp instalado no sistema (`pip install yt-dlp`)
      // e de ffmpeg para converter para m4a (já vem no Termux).
      // Sem yt-dlp, o bot explica como instalar em vez de fingir que baixou.
      // A escolha do resultado confere título + canal (musica.js) e a capa/título
      // mostrados são SEMPRE do mesmo vídeo que foi baixado.
      if (comando === 'musicaerrada') {
        const ultimaBusca = CONFIG.ultimaBuscaMusica?.[chatId];
        if (!ultimaBusca) { await responder('🎵 Nenhuma música recente pra apagar do cache.'); return; }
        const chaveCache = crypto.createHash('sha1').update(ultimaBusca.toLowerCase().trim()).digest('hex');
        const dirCache = path.join(__dirname, 'musicas-cache');
        let apagou = false;
        try { for (const f of fs.readdirSync(dirCache)) if (f.startsWith(chaveCache)) { fs.unlinkSync(path.join(dirCache, f)); apagou = true; } } catch {}
        await responder(apagou ? '🗑️ Apaguei essa do cache, mestre. Na próxima busco outra versão. 👻' : '🎵 Essa não estava no cache.');
        return;
      }
      if (comando === 'play') {
        let formatoPlay = null;
        let argsPlay = args;
        if (String(args[0] || '').startsWith('__formato:')) {
          formatoPlay = String(args[0]).split(':')[1];
          argsPlay = args.slice(1);
        }
        const busca = argsPlay.join(' ').trim();
        if (busca && !formatoPlay) {
          // Busca a capa/info da versão certa antes de mostrar os botões.
          let infoPlay = null;
          try {
            const ehLinkPlay = /^https?:\/\//i.test(busca);
            const { stdout } = await execFileAsync('yt-dlp', [
              '--flat-playlist', '--no-warnings', '--socket-timeout', '8',
              '--print', '%(title)s\t%(url)s\t%(duration)s\t%(channel,uploader)s\t%(thumbnail)s\t%(view_count)s',
              ehLinkPlay ? busca : `ytsearch10:${busca}`,
            ], { timeout: 45000 });
            const candidatosPlay = stdout.trim().split('\n').map((l) => l.split('\t'))
              .filter((p) => p[1] && /^https?:\/\//i.test(p[1]))
              .map(([titulo, url, duracao, canal, thumb, views]) => ({
                titulo, url, duracao: Number(duracao), canal: canal === 'NA' ? '' : canal,
                thumb: thumb && thumb !== 'NA' ? thumb : null,
                views: Number(views) || 0,
              }));
            const ranqueadosPlay = ehLinkPlay ? candidatosPlay : rankearCandidatos(busca, candidatosPlay);
            if (ranqueadosPlay.length) infoPlay = ranqueadosPlay[0];
          } catch {}
          playPendente.set(chatId, { busca: infoPlay?.url || busca, quando: Date.now() });
          CONFIG.playPendente = CONFIG.playPendente || {};
          CONFIG.playPendente[chatId] = playPendente.get(chatId); salvarConfig();
          await enviarBotoesPlay(sock, chatId, msg, busca, infoPlay);
          return;
        }
        if (!busca) {
          await responder('🎵 Use: play <nome da música ou link do YouTube>\nExemplo: play Imagine Dragons Believer');
          return;
        }
        CONFIG.ultimaBuscaMusica = CONFIG.ultimaBuscaMusica || {};
        CONFIG.ultimaBuscaMusica[chatId] = busca; salvarConfigThrottled();
        const chaveCachePlay = crypto.createHash('sha1').update(busca.toLowerCase().trim()).digest('hex');
        const dirCachePlay = path.join(__dirname, 'musicas-cache');
        try {
          const arqCache = formatoPlay === 'audio' ? fs.readdirSync(dirCachePlay).find((f) => f.startsWith(chaveCachePlay) && !f.endsWith('.json')) : null;
          if (arqCache) {
            let metaCache = {};
            try { metaCache = JSON.parse(fs.readFileSync(path.join(dirCachePlay, `${chaveCachePlay}.json`), 'utf8')); } catch {}
            const extCache = path.extname(arqCache).toLowerCase();
            const mimeCache = { '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg; codecs=opus', '.opus': 'audio/ogg; codecs=opus' }[extCache] || 'audio/mpeg';
            await responder(`🎵 *${metaCache.titulo || busca}*${metaCache.canal ? `\n🎤 Canal: ${metaCache.canal}` : ''}\n⚡ Do cache da Sants 👻`);
            await sock.sendMessage(chatId, { audio: fs.readFileSync(path.join(dirCachePlay, arqCache)), mimetype: mimeCache, fileName: `${String(metaCache.titulo || busca).slice(0, 50)}${extCache}` }, { quoted: msg.__quoted || msg });
            CONFIG.ultimaMusica = CONFIG.ultimaMusica || {};
            CONFIG.ultimaMusica[chatId] = metaCache.titulo || busca; salvarConfigThrottled();
            return;
          }
        } catch {}
        try {
          await execFileAsync('yt-dlp', ['--version']);
        } catch {
          await responder(
            [
              '🎵 Para o play funcionar, instale o yt-dlp no Termux:',
              '',
              'pip install yt-dlp',
              '',
              'Depois use play de novo. O ffmpeg já vem instalado.',
            ].join('\n'),
          );
          return;
        }
        const msgBaixando = await responder(formatoPlay === 'video' ? '🎬 Baixando o vídeo...\n🌑🌑🌑🌑🌑 0% 👻' : '🎵 Baixando o áudio... 🎧\n🌑🌑🌑🌑🌑 0% 👻').catch(() => null);
        const sufixo = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
        const base = path.join(__dirname, `.play-${sufixo}`);
        const ehLink = /^https?:\/\//i.test(busca);
        const buscaOriginal = `${busca} audio oficial`;
        let escolhida = null; // o que foi de fato baixado: { titulo, canal, duracao, thumb }
        const limparTemp = () => {
          try {
            for (const f of fs.readdirSync(__dirname)) {
              if (f.startsWith(`.play-${sufixo}.`)) fs.unlinkSync(path.join(__dirname, f));
            }
          } catch {}
        };
        const achaArquivo = () => {
          try {
            return fs.readdirSync(__dirname).find((f) => f.startsWith(`.play-${sufixo}.`)
              && !/\.(json|part|ytdl|temp)$/i.test(f));
          } catch { return null; }
        };
        try {
          try { fs.mkdirSync(path.join(__dirname, '.tmp'), { recursive: true }); } catch {}
          const baixarMusica = async (fonte, ehSoundCloud) => {
            const comum = ['--no-playlist', '--no-warnings', '--max-filesize', formatoPlay === 'video' ? '45M' : '25M', '--socket-timeout', '8', '--retries', '2', '--fragment-retries', '2'];
            const formato = formatoPlay === 'video'
              ? ['-f', 'bv*[ext=mp4][height<=720]+ba[ext=m4a]/b[ext=mp4][height<=720]/b[height<=720]/b', '--merge-output-format', 'mp4']
              : ehSoundCloud
                ? ['-f', 'bestaudio[ext=mp3]/bestaudio[ext=m4a]/bestaudio', '--ignore-errors']
                : ['-f', 'bestaudio/best', '-x', '--audio-format', 'm4a'];
            const saida = ['--write-info-json', '-o', `${base}.%(ext)s`, fonte];
            const opts = { timeout: 60000, env: { ...process.env, TMPDIR: path.join(__dirname, '.tmp') } };
            const rodarYt = (argsYt) => new Promise((resolveYt, rejectYt) => {
              const procYt = spawn('yt-dlp', argsYt, { env: opts.env });
              let erroYt = ''; let ultimoPct = -1; let ultimoEdit = 0;
              const timerYt = setTimeout(() => { procYt.kill('SIGKILL'); rejectYt(new Error('timeout yt-dlp')); }, opts.timeout);
              const aoProgressoYt = (dYt) => {
                const mPct = String(dYt).match(/(\d+(?:\.\d+)?)%/);
                if (!mPct || !msgBaixando?.key) return;
                const pct = Math.min(100, Math.floor(Number(mPct[1])));
                if (pct === ultimoPct || Date.now() - ultimoEdit < 800) return;
                ultimoPct = pct; ultimoEdit = Date.now();
                const cheios = Math.round(pct / 20);
                const barra = '🏮'.repeat(cheios) + '🌑'.repeat(5 - cheios);
                sock.sendMessage(chatId, { text: `${formatoPlay === 'video' ? '🎬 Baixando o vídeo...' : '🎵 Baixando o áudio... 🎧'}\n${barra} ${pct}% 👻`, edit: msgBaixando.key }).catch(() => {});
              };
              procYt.stdout.on('data', aoProgressoYt);
              procYt.stderr.on('data', aoProgressoYt);
              procYt.stderr.on('data', (dYt) => { erroYt += dYt; });
              procYt.on('error', (eYt) => { clearTimeout(timerYt); rejectYt(eYt); });
              procYt.on('close', (codeYt) => {
                clearTimeout(timerYt);
                if (codeYt === 0) resolveYt();
                else { const eYt = new Error(erroYt.split('\n')[0] || `yt-dlp ${codeYt}`); eYt.stderr = erroYt; rejectYt(eYt); }
              });
            });
            try {
              await rodarYt([ ...comum, '--newline', '--progress-template', 'download:%(progress._percent_str)s', ...formato, ...(ehSoundCloud ? [] : ['--js-runtimes', 'node']), ...saida]);
            } catch (e) {
              if (!ehSoundCloud && /no such option|unrecognized arguments|js-runtimes/i.test(`${e.stderr || ''} ${e.message}`)) {
                await rodarYt([ ...comum, '--newline', '--progress-template', 'download:%(progress._percent_str)s', ...formato, ...saida]);
              } else {
                throw e;
              }
            }
            if (!achaArquivo()) throw new Error('yt-dlp não gerou arquivo');
          };
          // Audius (opcional, PLAY_AUDIUS=1): só uploads de usuários, então
          // pode vir versão de outra pessoa. Por isso fica desligado por padrão.
          const baixarAudius = async () => {
            const api = 'https://discoveryprovider.audius.co/v1/tracks/search?query='
              + encodeURIComponent(busca) + '&app_name=SantsBot';
            const res = await fetch(api, { signal: AbortSignal.timeout(20000) });
            if (!res.ok) throw new Error('Audius ' + res.status);
            const dados = await res.json();
            const faixas = rankearCandidatos(busca, (dados.data || []).map((t) => ({
              titulo: t.title, canal: t.user?.name, duracao: t.duration, id: t.id,
              thumb: t.artwork?.['480x480'] || t.artwork?.['150x150'] || null,
            })));
            if (!faixas.length) throw new Error('Audius sem resultado');
            const faixa = faixas[0];
            const audio = await fetch(
              `https://discoveryprovider.audius.co/v1/tracks/${faixa.id}/stream?app_name=SantsBot`,
              { signal: AbortSignal.timeout(120000) },
            );
            if (!audio.ok) throw new Error('Audius stream ' + audio.status);
            fs.writeFileSync(`${base}.mp3`, Buffer.from(await audio.arrayBuffer()));
            escolhida = { titulo: faixa.titulo, canal: faixa.canal || 'Audius', duracao: faixa.duracao, thumb: faixa.thumb };
          };
          // Lista os resultados, confere título + canal e baixa o link escolhido
          // (até 3 candidatos). Sem resultado certo, vai para a próxima fonte
          // em vez de mandar música parecida errada.
          const baixarBuscaConferida = async (prefixo, termo, ehSC) => {
            const { stdout } = await execFileAsync('yt-dlp', [
              '--flat-playlist', '--no-warnings', '--socket-timeout', '8',
              '--print', '%(title)s\t%(url)s\t%(duration)s\t%(channel,uploader)s', `${prefixo}10:${termo}`,
            ], { timeout: 45000 });
            const candidatos = stdout.trim().split('\n').map((l) => l.split('\t'))
              .filter((p) => p[1] && /^https?:\/\//i.test(p[1]))
              .map(([titulo, url, duracao, canal]) => ({
                titulo, url, duracao: Number(duracao), canal: canal === 'NA' ? '' : canal,
              }));
            const ranqueados = rankearCandidatos(busca, candidatos);
            if (!ranqueados.length) throw new Error('nenhum resultado com o título certo');
            let ultimo = null;
            for (const cand of ranqueados.slice(0, 3)) {
              try {
                console.error('Play escolheu:', cand.titulo, '|', cand.canal);
                await baixarMusica(cand.url, ehSC);
                escolhida = { titulo: cand.titulo, canal: cand.canal, duracao: cand.duracao };
                return;
              } catch (e) {
                ultimo = e;
                limparTemp();
              }
            }
            throw ultimo;
          };
          // YouTube primeiro (versão oficial), depois SoundCloud.
          const tentativas = ehLink
            ? [['link', busca]]
            : [
              ['ytsearch', busca],
              ['ytsearch', buscaOriginal],
              ['scsearch', busca],
              ['scsearch', buscaOriginal],
              ...(process.env.PLAY_AUDIUS === '1' ? [['audius', '']] : []),
            ];
          let ultimoErro = null;
          for (const [fonte, termo] of tentativas) {
            try {
              if (fonte === 'audius') await baixarAudius();
              else if (fonte === 'link') await baixarMusica(termo, false);
              else await baixarBuscaConferida(fonte, termo, fonte === 'scsearch');
              ultimoErro = null;
              break;
            } catch (e) {
              ultimoErro = e;
              console.error('Play falhou em', fonte, '-', String(e.message).split('\n')[0], '- tentando outra fonte');
              limparTemp();
            }
          }
          if (ultimoErro) throw ultimoErro;
          const nomeArquivo = achaArquivo();
          if (!nomeArquivo) {
            await responder('⚠️ Não achei o áudio. Tente outro nome ou link.');
            return;
          }
          const arquivo = path.join(__dirname, nomeArquivo);
          if (fs.statSync(arquivo).size > 30 * 1024 * 1024) {
            await responder('⚠️ O áudio ficou grande demais para enviar no WhatsApp.');
            return;
          }
          // Capa + informações: do .info.json do MESMO download (ou do item
          // escolhido). Nunca faz uma busca nova, que podia trazer outra música.
          let infoMusica = null;
          try {
            const arqInfo = fs.readdirSync(__dirname).find((f) => f.startsWith(`.play-${sufixo}.`) && f.endsWith('.info.json'));
            if (arqInfo) infoMusica = JSON.parse(fs.readFileSync(path.join(__dirname, arqInfo), 'utf8'));
          } catch {}
          if (escolhida) {
            infoMusica = {
              ...(infoMusica || {}),
              title: escolhida.titulo || infoMusica?.title,
              uploader: escolhida.canal || infoMusica?.uploader,
              duration: escolhida.duracao || infoMusica?.duration,
              thumbnail: infoMusica?.thumbnail || escolhida.thumb || null,
            };
          }
          const tituloMusica = infoMusica?.title || busca;
          CONFIG.ultimaMusica = CONFIG.ultimaMusica || {};
          CONFIG.ultimaMusica[chatId] = tituloMusica; salvarConfigThrottled();
          if (infoMusica && !formatoPlay) {
            const dur = Number(infoMusica.duration) || 0;
            const durTexto = dur
              ? `${Math.floor(dur / 60)}:${String(Math.floor(dur % 60)).padStart(2, '0')}`
              : null;
            const linhasInfo = [
              `🎵 *${tituloMusica}*`,
              infoMusica.uploader || infoMusica.channel ? `🎤 Canal: ${infoMusica.uploader || infoMusica.channel}` : null,
              durTexto ? `⏱️ Duração: ${durTexto}` : null,
              infoMusica.view_count ? `👀 Visualizações: ${Number(infoMusica.view_count).toLocaleString('pt-BR')}` : null,
              '',
              assinaturaSants(),
            ].filter(Boolean).join('\n');
            let capa = null;
            if (infoMusica.thumbnail) {
              try {
                const resCapa = await fetch(infoMusica.thumbnail, { signal: AbortSignal.timeout(15000) });
                if (resCapa.ok) capa = Buffer.from(await resCapa.arrayBuffer());
              } catch {}
            }
            if (capa?.length) {
              await sock.sendMessage(chatId, { image: capa, caption: linhasInfo }, { quoted: msg }).catch(() => {});
            } else {
              await responder(linhasInfo);
            }
          }
          if (msgBaixando?.key) sock.sendMessage(chatId, { text: `${formatoPlay === 'video' ? '🎬 Baixando o vídeo...' : '🎵 Baixando o áudio... 🎧'}\n🏮🏮🏮🏮🏮 100% 👻`, edit: msgBaixando.key }).catch(() => {});
          const ext = path.extname(nomeArquivo).toLowerCase();
          const mimetype = { '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg; codecs=opus', '.opus': 'audio/ogg; codecs=opus' }[ext] || 'audio/mpeg';
          if (formatoPlay === 'video') {
            await sock.sendMessage(chatId, { video: fs.readFileSync(arquivo), mimetype: 'video/mp4', caption: `🎬 *${tituloMusica}*` }, { quoted: msg.__quoted || msg });
          } else if (formatoPlay === 'documento') {
            await sock.sendMessage(chatId, { document: fs.readFileSync(arquivo), mimetype, fileName: `${String(tituloMusica).slice(0, 50)}${ext}` }, { quoted: msg.__quoted || msg });
          } else {
            await sock.sendMessage(
              chatId,
              { audio: fs.readFileSync(arquivo), mimetype, fileName: `${String(tituloMusica).slice(0, 50)}${ext}` },
              { quoted: msg.__quoted || msg },
            );
          }
          try {
            fs.mkdirSync(dirCachePlay, { recursive: true });
            fs.copyFileSync(arquivo, path.join(dirCachePlay, `${chaveCachePlay}${ext}`));
            fs.writeFileSync(path.join(dirCachePlay, `${chaveCachePlay}.json`), JSON.stringify({ titulo: tituloMusica, canal: infoMusica?.uploader || infoMusica?.channel || '' }));
            const arquivosCache = fs.readdirSync(dirCachePlay).filter((f) => !f.endsWith('.json'))
              .map((f) => ({ f, t: fs.statSync(path.join(dirCachePlay, f)).mtimeMs })).sort((a, b) => a.t - b.t);
            while (arquivosCache.length > 50) { const velho = arquivosCache.shift(); fs.unlinkSync(path.join(dirCachePlay, velho.f)); try { fs.unlinkSync(path.join(dirCachePlay, velho.f.replace(/\.[^.]+$/, '.json'))); } catch {} }
          } catch {}
          if (!infoMusica && !formatoPlay) await responder(assinaturaSants());
          // Fila automática: quando esta música acabar (duração dela),
          // manda a próxima da fila sozinha.
          const filaChat = CONFIG.filaMusica?.[chatId] || [];
          if (filaChat.length) {
            clearTimeout(filaTimers.get(chatId));
            const espera = Math.min(900, Math.max(30, Number(infoMusica?.duration) || 180));
            await responder(`🎵 Na fila: ${filaChat[0]} — mando sozinha quando esta acabar (~${Math.round(espera / 60)} min). #fila limpar cancela.`);
            filaTimers.set(chatId, setTimeout(() => {
              const proxima = (CONFIG.filaMusica?.[chatId] || []).shift(); salvarConfig();
              if (!proxima) return;
              sock.ev.emit('messages.upsert', { messages: [{ key: { remoteJid: chatId, participant: remetente, fromMe: false, id: `fila-${Date.now()}` }, messageTimestamp: Math.floor(Date.now() / 1000), message: { conversation: `${PREFIXO}play ${proxima}` } }] });
            }, espera * 1000));
          }
        } catch (e) {
          console.error('Erro no play:', e.message);
          await responder('⚠️ Não achei essa música com o título certo. Tente incluir o nome do artista ou mande o link do YouTube.');
        } finally {
          // Limpa os arquivos temporários do download.
          limparTemp();
        }
        return;
      }

      // !tiktok / !insta / !yt / !download — baixa vídeo com yt-dlp.
      // Só link público de TikTok, Instagram ou YouTube; até 10 min,
      // até 720p e 45 MB para caber no WhatsApp.
      if (['download', 'baixar', 'tiktok', 'insta', 'instagram', 'yt', 'youtube', 'twitter', 'x', 'facebook', 'fb', 'pinterest', 'pin', 'reddit', 'twitch'].includes(comando)) {
        const validacao = validarLinkDownload(comando, args.join(' '));
        if (!validacao.ok) {
          if (validacao.motivo === 'troca') {
            await responder(`⬇️ Esse link é do ${nomePlataforma(validacao.plataforma)}. Use !download <link> ou o comando certo. Veja !menudownload.`);
          } else if (validacao.motivo === 'plataforma') {
            await responder('⬇️ Só baixo link público de TikTok, Instagram, YouTube, Twitter/X, Facebook, Pinterest, Reddit ou Twitch. Veja !menudownload.');
          } else {
            await responder('⬇️ Use: !tiktok <link>, !insta <link>, !yt <link> ou !download <link>. Veja !menudownload.');
          }
          return;
        }
        if (downloadsEmAndamento.has(chatId)) {
          await responder('⏳ Já estou baixando um vídeo aqui. Espera terminar para pedir outro.');
          return;
        }
        try {
          await execFileAsync('yt-dlp', ['--version']);
        } catch {
          await responder([
            '⬇️ Para baixar vídeo, instale o yt-dlp no Termux:',
            '',
            'pip install yt-dlp',
            '',
            'Depois tente de novo.',
          ].join('\n'));
          return;
        }
        downloadsEmAndamento.add(chatId);
        const { url, plataforma } = validacao;
        await responder(`${emojiPlataforma(plataforma)} Baixando do ${nomePlataforma(plataforma)}, aguarde...`);
        const sufixo = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
        const base = path.join(__dirname, `.download-${sufixo}`);
        try {
          const argsDl = (extra=[]) => ['--no-playlist','--no-warnings','--max-filesize','45M','--match-filter','duration <= 600','-f','bv*[ext=mp4][height<=720]+ba[ext=m4a]/b[ext=mp4][height<=720]/b[height<=720]/b','--merge-output-format','mp4',...extra,'-o',`${base}.%(ext)s`,url];
          try { await execFileAsync('yt-dlp', argsDl(), { timeout: 240000 }); }
          catch { await execFileAsync('yt-dlp', argsDl(['--extractor-args','youtube:player_client=android_vr,mweb,ios']), { timeout: 240000 }); }
          const arquivos = fs.readdirSync(__dirname)
            .filter((f) => f.startsWith(`.download-${sufixo}.`))
            .map((f) => path.join(__dirname, f));
          if (arquivos.length === 0) {
            await responder('⚠️ Não consegui baixar. O vídeo pode ser privado, maior que 10 minutos ou maior que 45 MB.');
            return;
          }
          const arquivo = arquivos[0];
          if (fs.statSync(arquivo).size > 50 * 1024 * 1024) {
            await responder('⚠️ O vídeo ficou grande demais para enviar no WhatsApp.');
            return;
          }
          await sock.sendMessage(
            chatId,
            {
              video: fs.readFileSync(arquivo),
              mimetype: 'video/mp4',
              caption: `${emojiPlataforma(plataforma)} Baixado do ${nomePlataforma(plataforma)} pela Sants 👻\n${assinaturaSants()}`,
            },
            { quoted: msg },
          );
        } catch (e) {
          console.error('Erro no download:', e.message);
          const detalhe = String(e.stderr || e.message || '').toLowerCase();
          if (/login|private|sign in|cookies/.test(detalhe)) {
            await responder('🔒 Esse link pede login ou é privado. Só consigo baixar link público.');
          } else {
            await responder(`⚠️ Não consegui baixar esse vídeo. Motivo: ${String(e.stderr||e.message||'').split('\n').filter(Boolean).slice(-1)[0]?.slice(0,150)}`);
          }
        } finally {
          downloadsEmAndamento.delete(chatId);
          try {
            for (const f of fs.readdirSync(__dirname)) {
              if (f.startsWith(`.download-${sufixo}.`)) fs.unlinkSync(path.join(__dirname, f));
            }
          } catch {}
        }
        return;
      }

      // ---- Pacote completo: RPG, relacionamento, jogos, utilidades e mídia ----
      const comandosExtras = [
        'carteira','saldo','perfilrpg','statusrpg','personagem','classes','classe','rolarclasse','minhasclasses','trocarclasse','descartarclasse','restaurarclasse','profissoes','profissao','dungeon','party','dungeonparty','boss','rankdungeon','equipar','equipamentos','ranklevel','ranks','evento','eventos','premiacao','top3semana','rankcasal','rankdupla','gold','saldogold','dailygold','lojagold','comprargold','trocargold','vendergold','transferirgold','rankgold','addgold','removegold','roubargold','escudogold','comprarbomba','usarbomba','bunker','statusgold','infogold','bancogold','depositargold','sacargold','doargold','pix','minerar_gold','pescargold','quiznumero','caraoucoroa','dadogold','raspadinha','roletadasorte','bolaogold','vingancagold','enviarcachaca','emprestargold','pagardivida','modogold','tirargold','zerargold','sorteiogold','zerarrankgold','pescar','minerar','cassino','roleta','apostargold','ganhargold','daily','diario','trabalhar','depositar','sacar',
        'transferir','roubar','antiroubo','rankricos','loja','comprar','inventario','usar','slots',
        'verdade','desafio','velha','jogada','resetvelha','resetarvelha','forca','chute','adivinhar','adivinharnumero','confess','adedonha','stop','respostadedonha',
        'namorar','aceitarnamoro','recusarnamoro','relacionamento','casar',
        'aceitarcasamento','recusarcasamento','divorcio','terminar','presentear','presentes','presente','interagir','pontoscasal','bonuscasal','recompensa','recompensacasal',
        'tts','voz','ouvir','transcrever','traduzir','clima','qr','ocr','calculadora','calc','futebol',
        'anime','serie','buscar','print','logo','toimg','togif','giffig','mp3','efeitoimagem',
        'efeitoaudio','meme','comprimir',
      ];
      if (comandosExtras.includes(comando)) {
        const eu = jogadorRpg(RPG, remetente);
        const valorArg = (indice = 0) => {
          const bruto = String(args[indice] || '').toLowerCase();
          if (bruto === 'tudo' || bruto === 'all') return 'tudo';
          const n = Number(bruto.replace(/\./g, ''));
          return Number.isFinite(n) && n > 0 ? Math.min(999999999999, Math.floor(n)) : null;
        };
        const citada = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const baixarMidiaCitada = async (tipos) => {
          const mensagem = citada ? { key: msg.key, message: citada } : msg;
          const conteudo = citada || msg.message;
          const tipo = tipos.find((t) => conteudo?.[`${t}Message`]);
          if (!tipo) return null;
          return { tipo, buffer: await downloadMediaMessage(mensagem, 'buffer', {}) };
        };
        const rodarFfmpegBuffer = async (buffer, extIn, extOut, argsFfmpeg) => {
          const sufixo = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
          const tmpIn = path.join(__dirname, `.extra-${sufixo}.${extIn}`);
          const tmpOut = path.join(__dirname, `.extra-${sufixo}.${extOut}`);
          fs.writeFileSync(tmpIn, buffer);
          try {
            await execFileAsync('ffmpeg', ['-y', '-i', tmpIn, ...argsFfmpeg, tmpOut], { timeout: 120000 });
            return fs.readFileSync(tmpOut);
          } finally {
            try { fs.unlinkSync(tmpIn); } catch {}
            try { fs.unlinkSync(tmpOut); } catch {}
          }
        };

        // ----- RPG / economia -----
        if (['carteira','saldo','perfilrpg'].includes(comando)) {
          const alvo = extrairAlvo(msg, partes) || remetente;
          await responder(textoCarteira(jogadorRpg(RPG, alvo), alvo), { mentions: [alvo] });
          return;
        }
        if (['statusrpg', 'personagem'].includes(comando)) {
          const alvo = extrairAlvo(msg, partes) || remetente;
          const jogador = jogadorRpg(RPG, alvo);
          regenerarRpg(jogador);
          salvarRpgAgora();
          await responder(textoPersonagemRpg(jogador, alvo), { mentions: [alvo, jogador.relacionamento?.parceiro].filter(Boolean) });
          return;
        }
        if (comando === 'classes') {
          await responder(textoClassesRpg(eventoNatalAtivo()) + '\n\n' + textoMinhasClasses(jogadorRpg(RPG, remetente)));
          return;
        }
        if (comando === 'rolarclasse') {
          const jogR = jogadorRpg(RPG, remetente);
          const chaveR = `${chatId}:${remetente}`;
          const chaveRAlt = remetenteAlt ? `${chatId}:${remetenteAlt}` : null;
          const jogRAlt = remetenteAlt ? RPG[remetenteAlt] : null;
          let pendenteR = buscarRolagemPendente(chaveR, chaveRAlt, jogR, jogRAlt);
          if (pendenteR && Date.now() - pendenteR.ts >= 30 * 60000) { limparRolagemClasse(chaveR, chaveRAlt, jogR, jogRAlt); salvarRpgAgora(); pendenteR = null; }
          if (pendenteR) {
            const pendR = CLASSES_RPG[pendenteR.id];
            await responder(`🎲 Você já rolou ${pendR.emoji} *${pendR.nome}* e ainda não decidiu! Responde *1* (ficar) ou *2* (jogar fora).`);
            return;
          }
          const temClasseValida = jogR.classe && CLASSES_RPG[jogR.classe];
          const precoRoleta = 5000;
          if (temClasseValida && (jogR.moedas || 0) < precoRoleta) { await responder(`🪙 Faltam moedas! Rolar de novo custa *${precoRoleta.toLocaleString('pt-BR')} moedas* e você tem *${(jogR.moedas || 0).toLocaleString('pt-BR')}*.`); return; }
          if (temClasseValida) jogR.moedas -= precoRoleta;
          const idR = rolarClasseAmaldicoada(eventoNatalAtivo());
          const cR = CLASSES_RPG[idR];
          if (idR === jogR.classe) {
            salvarRpgAgora();
            await responder(`🎲 Veio a MESMA classe que você já usa: ${cR.emoji} *${cR.nome}*! Nada mudou — o valor não volta.`);
            return;
          }
          // Um só objeto pra rolagem: registro do jogador + as 2 chaves do mapa
          // (número e LID) apontam pro mesmo. Assim a busca conta 1 rolagem,
          // não 2 entradas — senão o "1"/"2" com o identificador trocado cai
          // no fallback de "só 1 pendente" e é ignorado em silêncio.
          const rolObjR = { id: idR, ts: Date.now() };
          jogR.rolagemPendente = rolObjR;
          if (jogRAlt) jogRAlt.rolagemPendente = rolObjR;
          rolagemClassePendente.set(chaveR, rolObjR);
          if (chaveRAlt && chaveRAlt !== chaveR) rolagemClassePendente.set(chaveRAlt, rolObjR);
          salvarRpgAgora(); // o desconto e a rolagem ficam salvos mesmo se não responder (nem se reiniciar)
          await responder(`🎲 *VOCÊ ROLOU!* 🎲\n\n${cR.emoji} *${cR.nome}* 〔${textoRaridade(cR.raridade)}〕${cR.natal ? ' 🎄 *CLASSE DE NATAL!* Só dava pra rolar ela até 25/12 — e é sua pra sempre se ficar!' : ''}\nHP ${cR.hp} | Mana ${cR.mana} | Ataque ${cR.ataque} | Defesa ${cR.defesa} | Crítico ${cR.critico}%\nHabilidade: ${cR.habilidade}${cR.hab?.desc ? ` — ${cR.hab.desc}` : ''}\n\nQuer ficar com ela ou jogar fora?\n*1)* ✅ Ficar com ela\n*2)* 🗑️ Jogar fora\n\n💰 O valor já foi descontado e não volta. Você tem 30 min pra decidir — ou escreve ficar/jogar fora.`);
          return;
        }
        if (comando === 'classe') {
          // Não dá mais pra escolher classe: só rolando (!rolarclasse).
          await responder(textoClassesRpg(eventoNatalAtivo()) + '\n\n' + textoMinhasClasses(jogadorRpg(RPG, remetente)));
          return;
        }
        if (comando === 'minhasclasses') {
          await responder(textoMinhasClasses(jogadorRpg(RPG, remetente)));
          return;
        }
        if (comando === 'trocarclasse') {
          const jog = jogadorRpg(RPG, remetente);
          const guardadas = classesGuardadas(jog);
          const arg = (args || []).join(' ').trim();
          if (!guardadas.length) { await responder('📦 Você não tem nenhuma classe guardada. Rola com #rolarclasse e guarda as que gostar!'); return; }
          if (!arg) { await responder(textoMinhasClasses(jog)); return; }
          const norm = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
          let alvoId = null;
          const num = Number(arg);
          if (Number.isInteger(num) && num >= 1 && num <= guardadas.length) alvoId = guardadas[num - 1];
          else alvoId = guardadas.find((id) => norm(CLASSES_RPG[id].nome).includes(norm(arg)) || id === norm(arg));
          if (!alvoId) { await responder('❓ Não achei essa classe nas suas guardadas. Vê com #minhasclasses.'); return; }
          if (alvoId === jog.classe) { await responder('Você já tá usando essa classe!'); return; }
          const idx = guardadas.indexOf(alvoId);
          const atualId = jog.classe;
          if (atualId && CLASSES_RPG[atualId]) guardadas[idx] = atualId;
          else guardadas.splice(idx, 1);
          jog.classe = alvoId;
          const statsT = estatisticasRpg(jog);
          jog.hpAtual = statsT.hpMax;
          jog.manaAtual = statsT.manaMax;
          jog.ultimoRegen = Date.now();
          salvarRpgAgora();
          const cT = CLASSES_RPG[alvoId];
          await responder(`🔄 *VOCÊ TROCOU DE CLASSE!* Agora você é ${cT.emoji} *${cT.nome}* 〔${textoRaridade(cT.raridade)}〕${cT.natal ? ' 🎄' : ''}\nHP ${cT.hp} | Mana ${cT.mana} | Ataque ${cT.ataque} | Defesa ${cT.defesa} | Crítico ${cT.critico}%\nHabilidade: ${cT.habilidade}${cT.hab?.desc ? ` — ${cT.hab.desc}` : ''}\n\nSua classe antiga foi guardada. Vê com #minhasclasses.`);
          return;
        }
        if (comando === 'descartarclasse') {
          const jog = jogadorRpg(RPG, remetente);
          const guardadas = classesGuardadas(jog);
          const arg = (args || []).join(' ').trim();
          if (!guardadas.length) { await responder('📦 Você não tem nenhuma classe guardada pra descartar.'); return; }
          if (!arg) { await responder(textoMinhasClasses(jog) + '\n\nPra descartar: #descartarclasse <nº ou nome>'); return; }
          const norm = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
          let alvoId = null;
          const num = Number(arg);
          if (Number.isInteger(num) && num >= 1 && num <= guardadas.length) alvoId = guardadas[num - 1];
          else alvoId = guardadas.find((id) => norm(CLASSES_RPG[id].nome).includes(norm(arg)) || id === norm(arg));
          if (!alvoId) { await responder('❓ Não achei essa classe nas suas guardadas. Vê com #minhasclasses.'); return; }
          const idx = guardadas.indexOf(alvoId);
          guardadas.splice(idx, 1);
          salvarRpgAgora();
          const cD = CLASSES_RPG[alvoId];
          await responder(`🗑️ Você jogou fora ${cD.emoji} *${cD.nome}*. Ela se foi... pra sempre. (Guardadas: ${guardadas.length}/5)`);
          return;
        }
        if (comando === 'restaurarclasse') {
          if (!souDonoOuSub) { await responder('👑 Só o dono e a subdona restauram classe.'); return; }
          const alvo = extrairAlvo(msg, partes);
          if (!alvo) { await responder('📦 Use: #restaurarclasse @pessoa <nome da classe>'); return; }
          const nomeArg = (partes || []).slice(2).join(' ').trim() || (partes || []).slice(1).join(' ').trim();
          const norm = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
          const idClasse = Object.keys(CLASSES_RPG).find((id) => norm(CLASSES_RPG[id].nome) === norm(nomeArg) || id === norm(nomeArg) || norm(CLASSES_RPG[id].nome).includes(norm(nomeArg)));
          if (!idClasse) { await responder('❓ Não achei essa classe. Ex.: #restaurarclasse @Momor Ceifador'); return; }
          const outro = jogadorRpg(RPG, alvo);
          const guardadas = classesGuardadas(outro);
          if (outro.classe === idClasse || guardadas.includes(idClasse)) { await responder(`A pessoa já tem ${CLASSES_RPG[idClasse].emoji} *${CLASSES_RPG[idClasse].nome}* (em uso ou guardada).`); return; }
          if (guardadas.length >= 5) { await responder('📦 Armazenamento da pessoa tá cheio (5/5)! Libera com #descartarclasse e tenta de novo.'); return; }
          guardadas.push(idClasse);
          salvarRpgAgora();
          await responder(`✅ ${CLASSES_RPG[idClasse].emoji} *${CLASSES_RPG[idClasse].nome}* restaurada e guardada pra @${alvo.split('@')[0]}! Ela troca com #trocarclasse.`, { mentions: [alvo] });
          return;
        }
        if (comando === 'profissoes') {
          await responder(textoProfissoesRpg());
          return;
        }
        if (comando === 'profissao') {
          const id = String(args[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          const profissao = PROFISSOES_RPG[id];
          if (!profissao) {
            await responder(textoProfissoesRpg());
            return;
          }
          eu.profissao = id;
          salvarRpgAgora();
          await responder(`${profissao.emoji} Profissão definida: *${profissao.nome}*! Bônus no !trabalhar.`);
          return;
        }
        if (comando === 'daily' || comando === 'diario') {
          const espera = 24 * 60 * 60 * 1000 - (Date.now() - eu.ultimoDaily);
          if (espera > 0) {
            await responder(`🎁 Daily já resgatado. Volte em ${Math.ceil(espera / 3600000)}h.`);
            return;
          }
          const ontem = Date.now() - eu.ultimoDaily < 48 * 60 * 60 * 1000;
          eu.dailyStreak = eu.ultimoDaily && ontem ? (eu.dailyStreak || 0) + 1 : 1;
          const bonusStreak = Math.min(300, (eu.dailyStreak - 1) * 50);
          const premio = Math.floor((300 + Math.floor(Math.random() * 301) + bonusStreak) * (eventoFimDeSemana() ? 1.5 : 1));
          eu.moedas += premio;
          eu.xp += 30;
          eu.ultimoDaily = Date.now();
          progressoMissao(eu, 'moedasGanhas', premio);
          eu.pontosSemana = (eu.pontosSemana || 0) + 5;
          salvarRpgAgora();
          await responder(`🎁 Daily resgatado: +${formatarMoedas(premio)} + 30 XP!\n🔥 Sequência: ${eu.dailyStreak} dia(s)${bonusStreak ? ` (+${bonusStreak} de bônus)` : ''}\nCarteira: ${formatarMoedas(eu.moedas)}.`);
          return;
        }
        if (comando === 'trabalhar') {
          const chaveV = `${chatId}:${remetente}`;
          const chaveVAltT = remetenteAlt ? `${chatId}:${remetenteAlt}` : null;
          if (vigiasTrabalho.has(chaveV) || (chaveVAltT && vigiasTrabalho.has(chaveVAltT))) {
            await responder('👁️ Você já tá no turno! Responde *1* (pessoa de verdade) ou *2* (anomalia) — ou escreve pessoa/anomalia.');
            return;
          }
          const espera = 60 * 60 * 1000 - (Date.now() - eu.ultimoTrabalho);
          if (espera > 0) {
            await responder(`💼 Você já trabalhou. Descanse ${Math.ceil(espera / 60000)} min.`);
            return;
          }
          const sus = SUSPEITOS_TRABALHO[Math.floor(Math.random() * SUSPEITOS_TRABALHO.length)];
          eu.ultimoTrabalho = Date.now(); // o turno consome a hora, responda ou nao
          salvarRpgAgora();
          // Um só objeto nas 2 chaves (número e LID): a resposta acha o turno
          // mesmo que o identificador troque no meio do jogo.
          const vigObj = { anomalia: sus.anomalia, ts: Date.now() };
          vigiasTrabalho.set(chaveV, vigObj);
          if (chaveVAltT && chaveVAltT !== chaveV) vigiasTrabalho.set(chaveVAltT, vigObj);
          salvarPendentes();
          await responder(`👁️ *TURNO DE VIGIA — ALGUÉM BATEU NA PORTA!* 👁️\n\n${sus.texto}\n\nÉ uma pessoa de verdade ou uma anomalia disfarçada? Olha bem nos detalhes...\n\n*1)* 🧑 Pessoa de verdade — deixa entrar\n*2)* 👹 Anomalia — barra ela!\n\nResponde *1* ou *2* (ou escreve pessoa/anomalia). Você tem 10 min!`);
          return;
        }
        if (comando === 'depositar' || comando === 'sacar') {
          let valor = valorArg(0);
          if (valor === 'tudo') valor = comando === 'depositar' ? eu.moedas : eu.banco;
          const origem = comando === 'depositar' ? eu.moedas : eu.banco;
          if (!valor || valor > origem) {
            await responder(`🏦 Use: !${comando} <valor|tudo>. Você tem ${formatarMoedas(origem)} ${comando === 'depositar' ? 'na carteira' : 'no banco'}.`);
            return;
          }
          if (comando === 'depositar') { eu.moedas -= valor; eu.banco += valor; }
          else { eu.banco -= valor; eu.moedas += valor; }
          salvarRpgAgora();
          await responder(`🏦 Pronto! Carteira: ${formatarMoedas(eu.moedas)} | Banco: ${formatarMoedas(eu.banco)}.`);
          return;
        }
        if (comando === 'transferir') {
          const alvo = extrairAlvo(msg, partes);
          const valor = valorArg(args.length - 1);
          if (!alvo || alvo === remetente || !valor || valor > eu.moedas) {
            await responder('🪙 Use: !transferir @pessoa <valor> (da sua carteira).');
            return;
          }
          eu.moedas -= valor;
          jogadorRpg(RPG, alvo).moedas += valor;
          salvarRpgAgora();
          await responder(`🪙 Você enviou ${formatarMoedas(valor)} para @${alvo.split('@')[0]}.`, { mentions: [alvo] });
          return;
        }
        if (comando === 'roubar') {
          const alvo = extrairAlvo(msg, partes);
          const espera = 2 * 60 * 60 * 1000 - (Date.now() - eu.ultimoRoubo);
          if (!alvo || alvo === remetente) {
            await responder('🦹 Use: !roubar @pessoa');
            return;
          }
          if (espera > 0) {
            await responder(`🦹 A polícia está de olho. Tente em ${Math.ceil(espera / 60000)} min.`);
            return;
          }
          const vitima = jogadorRpg(RPG, alvo);
          if ((vitima.antiRouboAte || 0) > Date.now()) {
            await responder(`🛡️ @${alvo.split('@')[0]} está com o anti-roubo ativado. Ninguém rouba essa carteira!`, { mentions: [alvo] });
            return;
          }
          eu.ultimoRoubo = Date.now();
          if (Math.random() < 0.45 && vitima.moedas > 0) {
            const roubado = Math.max(1, Math.floor(vitima.moedas * (0.1 + Math.random() * 0.2)));
            vitima.moedas -= roubado;
            eu.moedas += roubado;
            salvarRpgAgora();
            await responder(`🦹 Você roubou ${formatarMoedas(roubado)} de @${alvo.split('@')[0]}!`, { mentions: [alvo] });
          } else {
            const multa = Math.min(eu.moedas, 50 + Math.floor(Math.random() * 101));
            eu.moedas -= multa;
            salvarRpgAgora();
            await responder(`🚨 Você foi pego tentando roubar @${alvo.split('@')[0]} e pagou ${formatarMoedas(multa)} de multa.`, { mentions: [alvo] });
          }
          return;
        }
        if (comando === 'antiroubo') {
          const modoGrupo = (args[0] || '').toLowerCase();
          if (ehGrupo(chatId) && ['on', 'off', '1', '0'].includes(modoGrupo)) {
            if (!(await exigeAdminGrupo())) return;
            configGrupo(chatId).antiroubo = modoGrupo === 'on' || modoGrupo === '1';
            salvarConfig();
            await responder(configGrupo(chatId).antiroubo
              ? '🛡️ Anti-roubo do grupo ATIVADO: só o dono e a subdona mexem nos admins. Se outro admin promover/rebaixar alguém, eu desfaço na hora.'
              : '🛡️ Anti-roubo do grupo desativado.');
            return;
          }
          if (ehGrupo(chatId) && modoGrupo === 'status') {
            await responder(`🛡️ Anti-roubo do grupo: ${configGrupo(chatId).antiroubo ? 'ativado' : 'desativado'}. Use !antiroubo on/off.`);
            return;
          }
          const restante = (eu.antiRouboAte || 0) - Date.now();
          if ((args[0] || '').toLowerCase() === 'status') {
            await responder(restante > 0
              ? `🛡️ Anti-roubo ativado por mais ${Math.ceil(restante / 3600000)}h. Ninguém rouba sua carteira.`
              : '🛡️ Anti-roubo desligado. Ative com !antiroubo (200 moedas por 24h).');
            return;
          }
          if (restante > 0) {
            await responder(`🛡️ Seu anti-roubo já está ativado por mais ${Math.ceil(restante / 3600000)}h.`);
            return;
          }
          if (eu.moedas < 200) {
            await responder(`🛡️ O anti-roubo custa 200 moedas por 24h. Você tem ${formatarMoedas(eu.moedas)} na carteira.`);
            return;
          }
          eu.moedas -= 200;
          eu.antiRouboAte = Date.now() + 24 * 60 * 60 * 1000;
          salvarRpgAgora();
          await responder('🛡️ Anti-roubo ativado por 24h! Ninguém consegue roubar sua carteira nesse tempo.');
          return;
        }
        if (['evento', 'eventos', 'premiacao', 'top3semana'].includes(comando)) {
          const estado = estadoEventosRpg();
          const proxima = new Date(estado.inicioSemana + 7 * 24 * 60 * 60 * 1000);
          const top = Object.entries(RPG)
            .map(([jid, jogador]) => ({ jid, pontos: jogador.pontosSemana || 0 }))
            .filter((item) => item.pontos > 0)
            .sort((a, b) => b.pontos - a.pontos)
            .slice(0, 3);
          const vencedores = estado.ultimosVencedores || [];
          await responder([
            '┏╾═╼♡╾═╼⟡╾═╼♡╾═╼┓',
            '┃ 👻 𝐄𝐕𝐄𝐍𝐓𝐎𝐒 𝐃𝐀 𝐒𝐀𝐍𝐓𝐒 🏮',
            '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
            eventoFimDeSemana()
              ? '┃ 🎉 EVENTO DE FIM DE SEMANA ATIVO!'
              : '┃ 🎉 Evento de fim de semana: sábado e domingo',
            '┃ 🎁 Daily, trabalho, pescar e minerar com bônus ×1,5',
            '┃ 🌀 Jogar #anomalia dá pontos pro Top 3 da semana',
            '┃',
            '┃ 🏆 PREMIAÇÃO TOP 3 A CADA 7 DIAS',
            `┃ ⏳ Próxima: ${proxima.toLocaleDateString('pt-BR')} às ${proxima.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
            '┃ 🥇 1º: 10.000 Gold + 5.000 moedas + caixa',
            '┃ 🥈 2º: 6.000 Gold + 3.000 moedas + caixa',
            '┃ 🥉 3º: 3.000 Gold + 1.500 moedas',
            '┃',
            '┃ 📊 Top 3 da semana agora:',
            ...(top.length
              ? top.map((item, i) => `┃ ${i + 1}º @${item.jid.split('@')[0]} — ${item.pontos} pontos`)
              : ['┃ Ninguém pontuou ainda.']),
            ...(vencedores.length ? [
              '┃',
              '┃ 🏅 Últimos premiados:',
              ...vencedores.map((v) => `┃ ${v.posicao}º @${String(v.jid).split('@')[0]} — ${v.pontos} pontos`),
            ] : []),
            '┃',
            '┃ 🎯 Pontue vencendo batalhas, missões,',
            '┃ daily, dailygold e trabalhando!',
            '┗╾═╼♡╾═╼⟡╾═╼♡╾═╼┛',
          ].join('\n'), { mentions: [...top.map((i) => i.jid), ...vencedores.map((v) => v.jid)] });
          return;
        }
        if (comando === 'ranks') {
          await responder([
            '┏╾═╼♡╾═╼⟡╾═╼♡╾═╼┓',
            '┃ 👻 𝐑𝐀𝐍𝐊𝐒 𝐃𝐀 𝐒𝐀𝐍𝐓𝐒 🏮',
            '┣┄┄┅┄┅┄┅┄┅┄┅┄┄┫',
            '┃ 🌟 !rankgold — mais Gold',
            '┃ 🪙 !rankricos — mais moedas',
            '┃ ⭐ !ranklevel — maior level/XP',
            '┃ 💕 !rankcasal / !rankdupla — casais de todos os grupos',
            '┃ 🌸 !ranking — quem tem mais waifus',
            '┃ ✂️ !rankjkp — ranking do jokenpô',
            '┗╾═╼♡╾═╼⟡╾═╼♡╾═╼┛',
          ].join('\n'));
          return;
        }
        if (comando === 'rankcasal' || comando === 'rankdupla') {
          const vistos = new Set();
          const lista = [];
          for (const [jid, jogador] of Object.entries(RPG)) {
            const rel = jogador.relacionamento;
            if (!rel?.parceiro) continue;
            const chave = [jid, rel.parceiro].sort().join('|');
            if (vistos.has(chave)) continue;
            vistos.add(chave);
            const pontos = totalPontosCasal(rel); const dias = rel.desde ? Math.max(0, Math.floor((Date.now() - rel.desde) / 86400000)) : 0; const pct = Math.min(100, (rel.tipo === 'casamento' ? 85 : 75) + Math.min(10, Math.floor(pontos / 30)) + Math.min(5, Math.floor(dias / 7))); lista.push({ a: jid, b: rel.parceiro, pontos, dias, pct, tipo: rel.tipo });
          }
          lista.sort((a, b) => b.pontos - a.pontos || b.dias - a.dias || b.pct - a.pct);
          const top = lista.slice(0, 10);
          await responder(
            `💕 *Top casais/duplas da Sants — todos os grupos:*\n${top.map((item, i) => `${i === 0 ? '👑' : `${i + 1}º`} @${item.a.split('@')[0]} ♡ @${item.b.split('@')[0]} — ${item.pontos} pontos · ${item.dias} dia(s) juntos · ${item.pct}% ${item.tipo === 'casamento' ? '💍' : '💘'}`).join('\n') || 'Nenhum casal ainda. Use !namorar @pessoa'}`,
            { mentions: top.flatMap((item) => [item.a, item.b]) },
          );
          return;
        }
        if (comando === 'rankricos') {
          const lista = Object.entries(RPG)
            .map(([jid, j]) => ({ jid, total: (j.moedas || 0) + (j.banco || 0) }))
            .sort((a, b) => b.total - a.total)
            .slice(0, 10);
          await responder(
            `🏆 *Top ricos:*\n${lista.map((item, i) => `${i + 1}º @${item.jid.split('@')[0]} — ${formatarMoedas(item.total)}`).join('\n') || 'Ninguém ainda.'}`,
            { mentions: lista.map((i) => i.jid) },
          );
          return;
        }
        if (comando === 'ranklevel') {
          const lista = Object.entries(RPG)
            .map(([jid, j]) => ({ jid, xp: j.xp || 0, nivel: nivelRpg(j.xp || 0), vitorias: j.vitorias || 0, classe: CLASSES_RPG[j.classe]?.emoji || '👻' }))
            .sort((a, b) => b.xp - a.xp)
            .slice(0, 10);
          await responder(
            `⭐ *Top level:*\n${lista.map((item, i) => `${i + 1}º ${item.classe} @${item.jid.split('@')[0]} — Level ${item.nivel} | ${item.xp} XP`).join('\n') || 'Ninguém ainda.'}`,
            { mentions: lista.map((i) => i.jid) },
          );
          return;
        }
        if (comando === 'loja') {
          // #loja é a mesma loja da anomalia (unificada): anomalia + equipamento RPG, tudo em moedas.
          await responder(linhasLojaAnomalia(jogadorRpg(RPG, remetente)).join('\n'));
          return;
        }
        if (comando === 'comprar') {
          const id = (args[0] || '').toLowerCase();
          const item = LOJA_RPG[id];
          if (item?.precoGold) {
            await responder(`🌟 ${item.nome} é da Loja Gold. Use !comprargold ${id} (${item.precoGold} Gold).`);
            return;
          }
          if (item?.nivelMin && nivelRpg(eu.xp) < item.nivelMin) { await responder(`🔒 ${item.nome} libera no nível ${item.nivelMin}. Você está no nível ${nivelRpg(eu.xp)}.`); return; }
          if (!item || eu.moedas < item.preco) {
            await responder(item ? `🛒 Faltam moedas. ${item.nome} custa ${formatarMoedas(item.preco)}.` : '🛒 Veja os itens com !loja');
            return;
          }
          eu.moedas -= item.preco;
          eu.inventario[id] = (eu.inventario[id] || 0) + 1;
          let equipou = '';
          if (['arma', 'armadura', 'acessorio'].includes(item.tipo)) {
            eu.equipamentos[item.tipo] = id;
            equipou = ' Já foi equipado!';
            regenerarRpg(eu);
          }
          salvarRpgAgora();
          await responder(`🛒 Você comprou ${item.emoji} ${item.nome} 〔${textoRaridade(item.raridade)}〕!${equipou} Veja com !inventario`);
          return;
        }
        if (comando === 'inventario') {
          const inv = eu.inventario || {};
          const armas = Object.entries(inv).filter(([id]) => LOJA_RPG[id]?.tipo === 'arma').reduce((t, [, q]) => t + q, 0);
          const outros = Object.entries(inv).filter(([id, q]) => q > 0 && !['escudogold','picareta','fichavinganca','cachaca','varapesca','passeassalto','bombaatomica','bunker'].includes(id) && LOJA_RPG[id]?.tipo !== 'arma');
          await responder([
            '📦 *Seu inventário:*',
            `🛡️ Escudos: ${inv.escudogold || 0}`,
            `⛏️ Picaretas: ${inv.picareta || 0}`,
            `⚔️ Fichas Vingança: ${inv.fichavinganca || 0}`,
            `🔫 Armas: ${armas}`,
            `🍺 Cachaças: ${inv.cachaca || 0}`,
            `🎣 Vara de Pesca: ${inv.varapesca || 0}`,
            `🏦 Passe Assalto: ${inv.passeassalto || 0}/2`,
            `☢️ Bomba Atômica: ${inv.bombaatomica || 0}`,
            `🧱 Bunker: ${(eu.bunkerAte || 0) > Date.now() ? 'Ativo' : (inv.bunker || 0) > 0 ? `${inv.bunker} guardado(s)` : 'Nenhum'}`,
            ...outros.map(([id, q]) => `• ${LOJA_RPG[id]?.emoji || '🎒'} ${LOJA_RPG[id]?.nome || id} x${q} 〔${textoRaridade(LOJA_RPG[id]?.raridade)}〕`),
          ].join('\n'));
          return;
        }
        if (comando === 'equipamentos') {
          const nomeItem = (id) => LOJA_RPG[id] ? `${LOJA_RPG[id].emoji} ${LOJA_RPG[id].nome} 〔${textoRaridade(LOJA_RPG[id].raridade)}〕` : '—';
          await responder(`⚔️ *Seus equipamentos*\n🗡️ Arma: ${nomeItem(eu.equipamentos.arma)}\n🛡️ Armadura: ${nomeItem(eu.equipamentos.armadura)}\n✨ Acessório: ${nomeItem(eu.equipamentos.acessorio)}\n\nEquipe com !equipar <item>`);
          return;
        }
        if (comando === 'equipar') {
          const id = String(args[0] || '').toLowerCase();
          const item = LOJA_RPG[id];
          if (!item || !(eu.inventario[id] > 0) || !['arma', 'armadura', 'acessorio'].includes(item.tipo)) {
            await responder('⚔️ Use !equipar <item> com uma arma, armadura ou acessório do seu inventário.');
            return;
          }
          eu.equipamentos[item.tipo] = id;
          regenerarRpg(eu);
          salvarRpgAgora();
          await responder(`⚔️ Você equipou ${item.emoji} ${item.nome}!`);
          return;
        }
        if (comando === 'usar') {
          const buscaUsar = (args || []).join(' ').trim();
          const normUsar = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
          const buscaN = normUsar(buscaUsar);
          let id = null;
          if (buscaN && LOJA_RPG[buscaN]) id = buscaN; // por id direto (#usar pocao)
          if (!id) id = Object.keys(LOJA_RPG).find((k) => normUsar(LOJA_RPG[k].nome) === buscaN); // por nome exato (#usar poção de XP)
          if (!id && buscaN.length >= 3) {
            const candidatos = Object.keys(LOJA_RPG).filter((k) => normUsar(LOJA_RPG[k].nome).includes(buscaN));
            if (candidatos.length === 1) id = candidatos[0];
            else if (candidatos.length > 1) { await responder(`🤔 Qual delas? ${candidatos.map((k) => LOJA_RPG[k].nome).join(', ')} — escreve o nome completo.`); return; }
          }
          if (!id || !(eu.inventario[id] > 0)) {
            await responder('🎒 Você não tem esse item. Veja !inventario');
            return;
          }
          const item = LOJA_RPG[id];
          if (['arma', 'armadura', 'acessorio'].includes(item.tipo)) {
            eu.equipamentos[item.tipo] = id;
            regenerarRpg(eu);
            salvarRpgAgora();
            await responder(`⚔️ Você equipou ${item.emoji} ${item.nome}!`);
            return;
          }
          if (item.tipo === 'ferramenta') { await responder(`${item.emoji} ${item.nome} já está ativa: ${item.descricao}.`); return; }
          if (['fichavinganca','cachaca','passeassalto'].includes(id)) { await responder(`${item.emoji} ${item.nome}: ${item.descricao}.`); return; }
          eu.inventario[id] -= 1;
          const stats = regenerarRpg(eu);
          let efeito = '';
          if (id === 'pocao') { eu.xp += 100; efeito = `+100 XP! Level ${nivelRpg(eu.xp)}`; }
          if (item.cura) {
            const antes = eu.hpAtual;
            eu.hpAtual = Math.min(stats.hpMax, eu.hpAtual + item.cura);
            efeito = `HP ${Math.floor(antes)} → ${Math.floor(eu.hpAtual)}/${stats.hpMax}`;
          }
          if (item.mana) {
            const antes = eu.manaAtual;
            eu.manaAtual = Math.min(stats.manaMax, eu.manaAtual + item.mana);
            efeito = `Mana ${Math.floor(antes)} → ${Math.floor(eu.manaAtual)}/${stats.manaMax}`;
          }
          if (item.curaTotal) {
            eu.hpAtual = stats.hpMax;
            eu.manaAtual = stats.manaMax;
            efeito = `HP e mana cheios! ❤️ ${stats.hpMax}/${stats.hpMax} | 🔵 ${stats.manaMax}/${stats.manaMax}`;
          }
          if (item.escudoGold) {
            eu.escudoGoldAte = Date.now() + 24 * 60 * 60 * 1000;
            efeito = 'seu Gold está protegido contra roubo por 24h 🛡️';
          }
          if (item.caixaGold) {
            const sorteio = Math.random();
            if (sorteio < 0.4) {
              const premio = 500 + Math.floor(Math.random() * 1001);
              eu.moedas += premio;
              efeito = `ganhou ${formatarMoedas(premio)}!`;
            } else if (sorteio < 0.7) {
              const premio = 200 + Math.floor(Math.random() * 301);
              eu.xp += premio;
              efeito = `ganhou ${premio} XP! Level ${nivelRpg(eu.xp)}`;
            } else {
              const premio = (5 + Math.floor(Math.random() * 21)) * 100;
              eu.gold = (eu.gold || 0) + premio;
              eu.totalGoldGanho = (eu.totalGoldGanho || 0) + premio;
              efeito = `ganhou ${premio} Gold! 🌟`;
            }
          }
          salvarRpgAgora();
          await responder(`${item.emoji} ${item.nome} usada: ${efeito}.`);
          return;
        }
        if (comando === 'slots') {
          const aposta = valorArg(0);
          if (!aposta || aposta > eu.moedas) {
            await responder('🎰 Use: !slots <aposta> (moedas da carteira).');
            return;
          }
          eu.moedas -= aposta;
          let { rolos, premio } = girarSlots(aposta);
          if (!premio && eu.equipamentos.acessorio === 'amuleto' && Math.random() < 0.15) {
            ({ rolos, premio } = girarSlots(aposta));
          }
          eu.moedas += premio;
          salvarRpgAgora();
          await responder(`🎰 ${rolos.join(' | ')}\n${premio ? `🎉 Você ganhou ${formatarMoedas(premio)}!` : '😢 Não foi dessa vez.'} Carteira: ${formatarMoedas(eu.moedas)}.`);
          return;
        }



        // ----- Sistema Gold -----
        if (comando === 'gold' || comando === 'saldogold') {
          const alvo = extrairAlvo(msg, partes) || remetente;
          await responder(textoSaldoGold(jogadorRpg(RPG, alvo), alvo), { mentions: [alvo] });
          return;
        }
        if (comando === 'dailygold') {
          const espera = 24 * 60 * 60 * 1000 - (Date.now() - (eu.ultimoDailyGold || 0));
          if (espera > 0) {
            await responder(`🌟 Daily Gold já resgatado. Volte em ${Math.ceil(espera / 3600000)}h.`);
            return;
          }
          const ontem = eu.ultimoDailyGold && Date.now() - eu.ultimoDailyGold < 48 * 60 * 60 * 1000;
          eu.goldStreak = ontem ? (eu.goldStreak || 0) + 1 : 1;
          const premio = (5 + Math.floor(Math.random() * 11) + Math.min(10, (eu.goldStreak - 1) * 2) + (eventoFimDeSemana() ? 5 : 0)) * 100;
          eu.gold = (eu.gold || 0) + premio;
          eu.totalGoldGanho = (eu.totalGoldGanho || 0) + premio;
          eu.ultimoDailyGold = Date.now();
          eu.pontosSemana = (eu.pontosSemana || 0) + 5;
          salvarRpgAgora();
          await responder(`🌟 Daily Gold resgatado: +${premio} Gold!\n🔥 Sequência: ${eu.goldStreak} dia(s)\n🏮 Saldo: ${formatarGold(eu.gold)}`);
          return;
        }
        if (comando === 'lojagold') {
          await responder(textoLojaGold());
          return;
        }
        if (comando === 'comprargold') {
          const id = String(args[0] || '').toLowerCase();
          const item = LOJA_RPG[id];
          if (!item?.precoGold) {
            await responder(textoLojaGold());
            return;
          }
          if (item?.nivelMin && nivelRpg(eu.xp) < item.nivelMin) { await responder(`🔒 ${item.nome} libera no nível ${item.nivelMin}. Você está no nível ${nivelRpg(eu.xp)}.`); return; }
          if ((eu.gold || 0) < item.precoGold) {
            await responder(`🌟 Faltam Gold. ${item.nome} custa ${item.precoGold} Gold e você tem ${eu.gold || 0}.`);
            return;
          }
          if (id === 'passeassalto' && (eu.inventario.passeassalto || 0) >= 2) { await responder('🏦 Você já tem 2 Passes Assalto, o máximo.'); return; }
          if ((['arma', 'armadura', 'acessorio', 'ferramenta'].includes(item.tipo)) && (eu.inventario[id] || 0) > 0) { await responder(`🌟 Você já tem ${item.emoji} ${item.nome}, não precisa comprar de novo.`); return; }
          eu.gold -= item.precoGold;
          eu.inventario[id] = (eu.inventario[id] || 0) + 1;
          let equipou = '';
          if (['arma', 'armadura', 'acessorio'].includes(item.tipo)) {
            eu.equipamentos[item.tipo] = id;
            equipou = ' Já foi equipado!';
            regenerarRpg(eu);
          }
          salvarRpgAgora();
          await responder(`🌟 Você comprou ${item.emoji} ${item.nome} 〔${textoRaridade(item.raridade)}〕 por ${item.precoGold} Gold!${equipou}\nSaldo: ${formatarGold(eu.gold)}`);
          return;
        }
        if (comando === 'trocargold' || comando === 'vendergold') {
          const quantidade = valorArg(0);
          if (!quantidade || quantidade === 'tudo') {
            await responder(`💱 Use: !${comando} <quantidade de Gold>`);
            return;
          }
          if (comando === 'trocargold') {
            const custo = quantidade * 10;
            if (eu.moedas < custo) {
              await responder(`💱 Comprar ${quantidade} Gold custa ${formatarMoedas(custo)}. Você tem ${formatarMoedas(eu.moedas)}.`);
              return;
            }
            eu.moedas -= custo;
            eu.gold = (eu.gold || 0) + quantidade;
            salvarRpgAgora();
            await responder(`💱 Câmbio feito! -${formatarMoedas(custo)} → +${quantidade} Gold 🌟\nSaldo Gold: ${formatarGold(eu.gold)}`);
          } else {
            if ((eu.gold || 0) < quantidade) {
              await responder(`💱 Você só tem ${eu.gold || 0} Gold.`);
              return;
            }
            const ganho = quantidade * 8;
            eu.gold -= quantidade;
            eu.moedas += ganho;
            salvarRpgAgora();
            await responder(`💱 Câmbio feito! -${quantidade} Gold → +${formatarMoedas(ganho)}\nSaldo Gold: ${formatarGold(eu.gold)}`);
          }
          return;
        }
        if (comando === 'transferirgold') {
          const alvo = extrairAlvo(msg, partes);
          const quantidade = valorArg(args.length - 1);
          if (!alvo || alvo === remetente || !quantidade || quantidade === 'tudo' || (eu.gold || 0) < quantidade) {
            await responder('🌟 Use: !transferirgold @pessoa <quantidade>');
            return;
          }
          eu.gold -= quantidade;
          const outro = jogadorRpg(RPG, alvo);
          outro.gold = (outro.gold || 0) + quantidade;
          salvarRpgAgora();
          await responder(`🌟 Você enviou ${quantidade} Gold para @${alvo.split('@')[0]}.`, { mentions: [alvo] });
          return;
        }
        if (comando === 'rankgold') {
          const todos = Object.entries(RPG)
            .map(([jid, j]) => ({ jid, carteira: j.gold || 0, cofre: j.goldBanco || 0, gold: (j.gold || 0) + (j.goldBanco || 0) }))
            .filter((item) => item.gold > 0 && item.jid.split('@')[0].replace(/\D/g, '').length >= 10 && ![sock.user?.id, sock.user?.lid].filter(Boolean).some((idBot) => mesmoJid(item.jid, idBot)))
            .sort((a, b) => b.gold - a.gold);
          const lista = todos.slice(0, 10);
          const minhaPosicao = todos.findIndex((item) => mesmoJid(item.jid, remetente)) + 1;
          const medalhas = ['👑', '🥈', '🥉'];
          await responder([
            '╭─「 🌟 *RANK GOLD DA SANTS* 🌟 」',
            '│ 🏮 Os mais ricos de todos os grupos',
            '├─────────────────',
            ...(lista.length ? lista.map((item, i) => `│ ${medalhas[i] || `*${i + 1}º*`} @${item.jid.split('@')[0]}\n│    💰 ${formatarGold(item.gold)}${item.cofre ? ` (🏦 ${formatarGold(item.cofre)} no cofre)` : ''}`) : ['│ Ninguém tem Gold ainda.']),
            '├─────────────────',
            minhaPosicao ? `│ 📍 Você está em *${minhaPosicao}º* lugar` : '│ 📍 Você ainda não tem Gold',
            '╰─「 👻 Sants Bot 」',
          ].join('\n'), { mentions: lista.map((i) => i.jid) });
          return;
        }
        if (comando === 'zerargold') {
          if (!souDonoOuSub) { await responder('👑 Só o dono e a subdona zeram o Gold dos outros.'); return; }
          const alvo = extrairAlvo(msg, partes);
          if (!alvo) { await responder('🧹 Use: !zerargold @pessoa'); return; }
          const outro = jogadorRpg(RPG, alvo);
          const tinha = (outro.gold || 0) + (outro.goldBanco || 0);
          outro.gold = 0;
          outro.goldBanco = 0;
          salvarRpgAgora();
          await responder(`🧹 Gold de @${alvo.split('@')[0]} zerado! Carteira e cofre (tinha ${formatarGold(tinha)}).`, { mentions: [alvo] });
          return;
        }
        if (comando === 'addgold' || comando === 'removegold' || comando === 'tirargold') {
          if (!souDonoOuSub) {
            await responder('👑 Só o dono e a subdona mexem no Gold dos outros.');
            return;
          }
          const alvo = extrairAlvo(msg, partes);
          const quantidade = valorArg(args.length - 1);
          if (!alvo || !quantidade || quantidade === 'tudo') {
            await responder(`🌟 Use: !${comando} @pessoa <quantidade>`);
            return;
          }
          if (quantidade > 10000000) { await responder('🌟 Máximo de 10.000.000 Gold por vez no addgold/removegold.'); return; }
          const outro = jogadorRpg(RPG, alvo);
          if (comando === 'addgold') {
            outro.gold = (outro.gold || 0) + quantidade;
            outro.totalGoldGanho = (outro.totalGoldGanho || 0) + quantidade;
          } else {
            outro.gold = Math.max(0, (outro.gold || 0) - quantidade);
          }
          salvarRpgAgora();
          await responder(`🌟 ${comando === 'addgold' ? 'Adicionado' : 'Removido'} ${quantidade} Gold ${comando === 'addgold' ? 'para' : 'de'} @${alvo.split('@')[0]}. Saldo: ${formatarGold(outro.gold)}`, { mentions: [alvo] });
          return;
        }




        const responderGold = async (textoGold, opcoesGold, imagemComando = comando) => {
          const imagemGold = await gerarImagemGold(imagemComando).catch(() => null);
          if (imagemGold) {
            await sock.sendMessage(chatId, { image: imagemGold, caption: comPrefixo(textoGold, PREFIXO), mentions: opcoesGold?.mentions || [] }, { quoted: msg });
          } else {
            await responder(textoGold, opcoesGold);
          }
        };
        if (['statusgold','infogold','bancogold','depositargold','sacargold','doargold','pix','minerar_gold','pescargold','quiznumero','caraoucoroa','dadogold','raspadinha','roletadasorte','bolaogold','vingancagold','enviarcachaca','emprestargold','modogold','sorteiogold','zerarrankgold'].includes(comando)) {
          if (CONFIG.modoGold === false && comando !== 'modogold') { await responderGold('🪙 O Modo Gold está desligado pelo dono.'); return; }
          const alvoGold = extrairAlvo(msg, partes);
          const valorGold = valorArg(args.length - 1);
          if (alvoGold && [sock.user?.id, sock.user?.lid].filter(Boolean).some((idBot) => mesmoJid(alvoGold, idBot))) { await responderGold('👻 Comigo não, espertinho! Meu Gold ninguém leva.'); return; }
          if (comando === 'statusgold' || comando === 'infogold' || comando === 'bancogold') {
            await responderGold(`🪙 *MENU GOLD — ECONOMIA*\n👤 @${remetente.split('@')[0]}\n💰 Carteira: ${formatarGold(eu.gold || 0)} · 🏦 Cofre: ${formatarGold(eu.goldBanco || 0)} (Total: ${formatarGold((eu.gold || 0) + (eu.goldBanco || 0))})\nUse ${PREFIXO}menugold pra ver tudo.`, { mentions: [remetente] });
          } else if (comando === 'depositargold' || comando === 'sacargold') {
            const qtd = valorGold === 'tudo' ? (comando === 'depositargold' ? eu.gold || 0 : eu.goldBanco || 0) : valorGold;
            if (!qtd) await responderGold(`🏦 Use: ${PREFIXO}${comando} <valor|tudo>`);
            else if (comando === 'depositargold' && (eu.gold || 0) >= qtd) { eu.gold -= qtd; eu.goldBanco = (eu.goldBanco || 0) + qtd; salvarRpgAgora(); await responderGold(`🏦 Guardou ${formatarGold(qtd)} no cofre. Cofre: ${formatarGold(eu.goldBanco)}`); }
            else if (comando === 'sacargold' && (eu.goldBanco || 0) >= qtd) { eu.goldBanco -= qtd; eu.gold = (eu.gold || 0) + qtd; salvarRpgAgora(); await responderGold(`🏦 Sacou ${formatarGold(qtd)} do cofre. Carteira: ${formatarGold(eu.gold)}`); }
            else await responderGold('🏦 Saldo insuficiente.');
          } else if (comando === 'doargold' || comando === 'pix' || comando === 'emprestargold') {
            if (!alvoGold || alvoGold === remetente || !valorGold || valorGold === 'tudo' || (eu.gold || 0) < valorGold) await responderGold(`🪙 Use: ${PREFIXO}${comando} @pessoa <valor>`);
            else { eu.gold -= valorGold; const outro = jogadorRpg(RPG, alvoGold); outro.gold = (outro.gold || 0) + valorGold; if (comando === 'emprestargold') { outro.dividaGold = (outro.dividaGold || 0) + valorGold; outro.dividaGoldPara = remetente; } salvarRpgAgora(); await responderGold(`🪙 ${comando === 'emprestargold' ? 'Emprestou' : 'Enviou'} ${formatarGold(valorGold)} para @${alvoGold.split('@')[0]}.`, { mentions: [alvoGold] }); }
          } else if (comando === 'minerar_gold' || comando === 'pescargold') {
            const campo = comando === 'minerar_gold' ? 'ultimoMinerarGold' : 'ultimoPescarGold';
            const espera = 8 * 60 * 60 * 1000 - (Date.now() - (eu[campo] || 0));
            if (espera > 0) await responderGold(`⏳ Volte em ${Math.ceil(espera / 3600000)}h.`);
            else { const ganho = comando === 'minerar_gold' ? 5000 + Math.floor(Math.random() * 5001) : Math.floor((1000 + Math.floor(Math.random() * 4001)) * (eu.inventario?.varapesca ? 1.5 : 1)); eu[campo] = Date.now(); eu.gold = (eu.gold || 0) + ganho; salvarRpgAgora(); await responderGold(`${comando === 'minerar_gold' ? '⛏️ Minerou' : '🎣 Pescou tesouro'}: +${formatarGold(ganho)}! Saldo: ${formatarGold(eu.gold)}`); }
          } else if (comando === 'quiznumero') {
            const chute = Number(args[0]); const sorteado = Math.floor(Math.random() * 3);
            const esperaQuiz = 60 * 60 * 1000 - (Date.now() - (eu.ultimoQuizGold || 0));
            if (![0,1,2].includes(chute)) await responderGold(`🔢 Use: ${PREFIXO}quiznumero <0-2>`);
            else if (esperaQuiz > 0) await responderGold(`⏳ Quiz de novo em ${Math.ceil(esperaQuiz / 60000)} min.`);
            else { eu.ultimoQuizGold = Date.now(); if (chute === sorteado) eu.gold = (eu.gold || 0) + 2000; salvarRpgAgora(); await responderGold(chute === sorteado ? `🎉 Acertou, era ${sorteado}! +2.000 Gold. Saldo: ${formatarGold(eu.gold)}` : `❌ Era ${sorteado}. Tenta de novo daqui a 1h!`); }
          } else if (comando === 'caraoucoroa' || comando === 'dadogold' || comando === 'bolaogold') {
            const aposta = comando === 'bolaogold' ? valorArg(0) : valorArg(1);
            const chuteValido = comando === 'bolaogold' || (comando === 'caraoucoroa' ? ['cara', 'coroa'].includes(String(args[0]).toLowerCase()) : [1,2,3,4,5,6].includes(Number(args[0])));
            if (!chuteValido || !aposta || aposta === 'tudo' || (eu.gold || 0) < aposta) await responderGold(`🎰 Use: ${PREFIXO}${comando} ${comando === 'caraoucoroa' ? '<cara|coroa> ' : comando === 'dadogold' ? '<1-6> ' : ''}<valor>`);
            else {
              eu.gold -= aposta; let premio = 0; let detalhe = ''; let imagemAposta = comando;
              if (comando === 'caraoucoroa') { const lado = Math.random() < 0.5 ? 'cara' : 'coroa'; detalhe = `Deu ${lado}!`; if (String(args[0]).toLowerCase() === lado) premio = aposta * 2; }
              else if (comando === 'dadogold') { const dado = 1 + Math.floor(Math.random() * 6); detalhe = `Dado: ${dado}`; imagemAposta = `dadogold${dado}`; if (Number(args[0]) === dado) premio = aposta * 4; }
              else { detalhe = 'Bolão de 5 jogadores'; if (Math.random() < 0.2) premio = aposta * 5; }
              eu.gold += premio; salvarRpgAgora();
              await responderGold(`🎰 ${detalhe} ${premio ? `Ganhou ${formatarGold(premio)}!` : 'Perdeu a aposta.'} Saldo: ${formatarGold(eu.gold)}`, undefined, imagemAposta);
            }
          } else if (comando === 'raspadinha') {
            if ((eu.gold || 0) < 2500) await responderGold('🎟️ A raspadinha custa 2.500 Gold.');
            else { eu.gold -= 2500; const premio = [0,0,0,1000,2500,5000,10000,30000][Math.floor(Math.random() * 8)]; eu.gold += premio; salvarRpgAgora(); await responderGold(`🎟️ Raspadinha: ${premio ? `+${formatarGold(premio)}!` : 'nada dessa vez.'} Saldo: ${formatarGold(eu.gold)}`); }
          } else if (comando === 'roletadasorte' || comando === 'vingancagold' || comando === 'enviarcachaca') {
            if (!alvoGold || alvoGold === remetente) await responderGold(`🎡 Use: ${PREFIXO}${comando} @pessoa`);
            else {
              const outro = jogadorRpg(RPG, alvoGold);
              if (comando === 'enviarcachaca') { if ((eu.inventario?.cachaca || 0) > 0) { eu.inventario.cachaca -= 1; salvarRpgAgora(); await responderGold(`🍺 @${alvoGold.split('@')[0]} ficou embriagado pela cachaça da Sants! 🥴`, { mentions: [alvoGold] }); } else if ((eu.gold || 0) < 5000) await responderGold('🍺 Enviar cachaça custa 5.000 Gold.'); else { eu.gold -= 5000; salvarRpgAgora(); await responderGold(`🍺 @${alvoGold.split('@')[0]} ficou embriagado pela cachaça da Sants! 🥴`, { mentions: [alvoGold] }); } }
              else if (!valorGold || valorGold === 'tudo' || (eu.gold || 0) < valorGold) await responderGold(`🎡 Use: ${PREFIXO}${comando} @pessoa <valor da aposta>`);
              else if ((outro.escudoGoldAte || 0) > Date.now()) await responderGold(`🛡️ @${alvoGold.split('@')[0]} está com Escudo Gold. Ninguém rouba esse Gold!`, { mentions: [alvoGold] });
              else if ((outro.gold || 0) < valorGold) await responderGold(`🌟 @${alvoGold.split('@')[0]} não tem ${formatarGold(valorGold)} pra cobrir a aposta.`, { mentions: [alvoGold] });
              else if (4 * 60 * 60 * 1000 - (Date.now() - (eu[comando === 'roletadasorte' ? 'ultimoRoletaGold' : 'ultimoVingancaGold'] || 0)) > 0) await responderGold(`⏳ Volte em ${Math.ceil((4 * 60 * 60 * 1000 - (Date.now() - (eu[comando === 'roletadasorte' ? 'ultimoRoletaGold' : 'ultimoVingancaGold'] || 0))) / 3600000)}h.`);
              else {
                eu[comando === 'roletadasorte' ? 'ultimoRoletaGold' : 'ultimoVingancaGold'] = Date.now();
                const venceu = comando === 'vingancagold' && (eu.inventario?.fichavinganca || 0) > 0 ? (eu.inventario.fichavinganca -= 1, true) : Math.random() < 0.5;
                if (venceu) { outro.gold -= valorGold; eu.gold = (eu.gold || 0) + valorGold; }
                else { eu.gold -= valorGold; outro.gold = (outro.gold || 0) + valorGold; }
                salvarRpgAgora();
                await responderGold(venceu ? `🎡 Você venceu e levou ${formatarGold(valorGold)} de @${alvoGold.split('@')[0]}! Saldo: ${formatarGold(eu.gold)}` : `🎡 @${alvoGold.split('@')[0]} venceu e levou sua aposta de ${formatarGold(valorGold)}! Saldo: ${formatarGold(eu.gold)}`, { mentions: [alvoGold] });
              }
            }
          } else if (comando === 'pagardivida') {
            const divida = eu.dividaGold || 0;
            const credor = alvoGold || eu.dividaGoldPara;
            const pagamento = Math.min(divida, valorGold && valorGold !== 'tudo' ? valorGold : divida, eu.gold || 0);
            if (!divida) await responderGold('🪙 Você não tem dívida de Gold.');
            else if (!credor || credor === remetente || !pagamento) await responderGold(`🪙 Sua dívida é ${formatarGold(divida)}. Use: ${PREFIXO}pagardivida @pessoa <valor>`);
            else { eu.gold -= pagamento; eu.dividaGold = divida - pagamento; const outro = jogadorRpg(RPG, credor); outro.gold = (outro.gold || 0) + pagamento; salvarRpgAgora(); await responderGold(`🪙 Pagou ${formatarGold(pagamento)} da dívida para @${credor.split('@')[0]}. Dívida restante: ${formatarGold(eu.dividaGold)}`, { mentions: [credor] }); }
          } else if (comando === 'modogold') {
            if (!souDonoOuSub) await responderGold(`🪙 Modo Gold: ${CONFIG.modoGold === false ? 'desligado' : 'ligado'}.`);
            else { CONFIG.modoGold = CONFIG.modoGold === false; salvarConfig(); await responderGold(`🪙 Modo Gold ${CONFIG.modoGold ? 'ligado' : 'desligado'}.`); }
          } else if (comando === 'sorteiogold') {
            if (!souDonoOuSub || !valorGold || valorGold === 'tudo') await responderGold(`🎁 Só dono/subdona: ${PREFIXO}sorteiogold <valor>`);
            else { CONFIG.sorteio = { premio: valorGold, participantes: [] }; salvarConfig(); await responderGold(`🎁 Sorteio de ${formatarGold(valorGold)} aberto! Use ${PREFIXO}participar.`); }
          } else if (comando === 'zerarrankgold') {
            if (!souDonoOuSub) await responderGold('👑 Só o dono e a subdona.');
            else if (String(args[0] || '').toLowerCase() !== 'confirmar') await responderGold(`⚠️ Isso zera o Gold de todo mundo. Confirme: ${PREFIXO}zerarrankgold confirmar`);
            else { for (const j of Object.values(RPG)) { j.gold = 0; j.goldBanco = 0; } salvarRpgAgora(); await responderGold('🌟 Rank Gold zerado para todo mundo.'); }
          }
          return;
        }
        if (comando === 'ganhargold') {
          await responder([
            '🌟 *Formas de ganhar Gold na Sants*',
            '🎁 !dailygold — Gold todo dia',
            '🌀 !anomalia — lendária dá 100 Gold',
            '👁️ !chefe — prêmio em Gold todo dia',
            '🎣 !pescar — peixes, moedas e chance de Gold',
            '⛏️ !minerar — minérios, moedas e chance de Gold',
            '🦹 !roubargold @pessoa — roubar Gold de alguém',
            '🎰 !cassino / !roleta / !apostargold — apostar',
            '💱 !trocargold — trocar moedas por Gold',
            '🏆 Top 3 da semana ganha Gold no !evento',
          ].join('\n'));
          return;
        }
        if (comando === 'escudogold') {
          const restante = (eu.escudoGoldAte || 0) - Date.now();
          if (restante > 0) {
            await responder(`🛡️ Seu Escudo Gold está ativo por mais ${Math.ceil(restante / 3600000)}h. Ninguém rouba seu Gold.`);
            return;
          }
          if ((eu.gold || 0) < 1500) {
            await responder(`🛡️ O Escudo Gold custa 1.500 Gold por 24h. Você tem ${eu.gold || 0} Gold.`);
            return;
          }
          eu.gold -= 1500;
          eu.escudoGoldAte = Date.now() + 24 * 60 * 60 * 1000;
          salvarRpgAgora();
          await responder(`🛡️ Escudo Gold ativado por 24h! Seu Gold está protegido contra roubo.\nSaldo: ${formatarGold(eu.gold)}`);
          return;
        }

        if (comando === 'comprarbomba') {
          if ((eu.gold || 0) < 50000) { await responder(`☢️ A Bomba Atômica custa 50.000 Gold. Você tem ${eu.gold || 0} Gold.`); return; }
          eu.gold -= 50000;
          eu.inventario.bombaatomica = (eu.inventario.bombaatomica || 0) + 1;
          salvarRpgAgora();
          await responder(`✅ Compra realizada!\n☢️ Você comprou: Bomba Atômica\nUse ${PREFIXO}usarbomba para detonar.\nSaldo: ${formatarGold(eu.gold)}`);
          return;
        }
        if (comando === 'bunker') {
          const restanteBunker = (eu.bunkerAte || 0) - Date.now();
          if (restanteBunker > 0) { await responder(`🧱 Seu Bunker Gold está ativo por mais ${Math.ceil(restanteBunker / 86400000)} dia(s). A Bomba Atômica não te atinge!`); return; }
          if ((eu.inventario.bunker || 0) > 0) eu.inventario.bunker -= 1;
          else if ((eu.gold || 0) >= 4000) eu.gold -= 4000;
          else { await responder(`🧱 O Bunker Gold custa 4.000 Gold e protege por 7 dias. Você tem ${eu.gold || 0} Gold.`); return; }
          eu.bunkerAte = Date.now() + 7 * 24 * 60 * 60 * 1000;
          salvarRpgAgora();
          await responder(`🧱 Bunker Gold ativado por 7 dias! A Bomba Atômica não rouba seu Gold.\nSaldo: ${formatarGold(eu.gold)}`);
          return;
        }
        if (comando === 'usarbomba') {
          if ((eu.inventario.bombaatomica || 0) <= 0) { await responder(`☢️ Você não tem Bomba Atômica. Compre com ${PREFIXO}comprarbomba (50.000 Gold).`); return; }
          const esperaBomba = 10 * 60 * 60 * 1000 - (Date.now() - (eu.ultimaBomba || 0));
          if (esperaBomba > 0) { await responder(`☢️ A Sants confiscou o botão por segurança. Use outra bomba em ${Math.ceil(esperaBomba / 3600000)}h.`); return; }
          const candidatos = Object.entries(RPG)
            .filter(([jid, j]) => jid !== remetente && (j.gold || 0) >= 2000)
            .sort((a, b) => (b[1].gold || 0) - (a[1].gold || 0))
            .slice(0, 10)
            .sort(() => Math.random() - 0.5)
            .slice(0, 5);
          if (!candidatos.length) { await responder('☢️ Nenhum alvo com Gold suficiente agora. Sua bomba não foi usada.'); return; }
          eu.inventario.bombaatomica -= 1;
          eu.ultimaBomba = Date.now();
          const atingidos = [];
          const resistiram = [];
          let totalBomba = 0;
          for (const [jid, vitima] of candidatos) {
            if ((vitima.bunkerAte || 0) > Date.now() || (vitima.escudoGoldAte || 0) > Date.now()) { resistiram.push(jid); continue; }
            const roubado = Math.max(1, Math.floor((vitima.gold || 0) * 0.15));
            vitima.gold -= roubado;
            totalBomba += roubado;
            atingidos.push({ jid, roubado });
          }
          eu.gold = (eu.gold || 0) + totalBomba;
          eu.totalGoldGanho = (eu.totalGoldGanho || 0) + totalBomba;
          salvarRpgAgora();
          await responder([
            '☢️ *BOMBA ATÔMICA — SUCESSO!* ☢️',
            '',
            `💥 BOOOOM! Você resgatou Gold de ${atingidos.length} usuário(s)!`,
            `💰 Total resgatado: ${formatarGold(totalBomba)}`,
            `🌟 Sua carteira: ${formatarGold(eu.gold)}`,
            '',
            '📍 *Alvos atingidos:*',
            ...(atingidos.length ? atingidos.map((a) => `• @${a.jid.split('@')[0]} — ${formatarGold(a.roubado)}`) : ['• Ninguém, todos resistiram!']),
            ...(resistiram.length ? ['', '🧱 *Bunkers que resistiram:*', ...resistiram.map((jid) => `• 🛡️ @${jid.split('@')[0]} — o bunker bloqueou a bomba!`)] : []),
          ].join('\n'), { mentions: [...atingidos.map((a) => a.jid), ...resistiram] });
          return;
        }
        if (comando === 'roubargold') {
          const alvo = extrairAlvo(msg, partes);
          const espera = 4 * 60 * 60 * 1000 - (Date.now() - (eu.ultimoRouboGold || 0));
          if (!alvo || alvo === remetente) {
            await responderGold('🦹 Use: !roubargold @pessoa');
            return;
          }
          if ([sock.user?.id, sock.user?.lid].filter(Boolean).some((idBot) => mesmoJid(alvo, idBot))) { await responderGold('👻 Comigo não, espertinho! Meu Gold ninguém leva.'); return; }
          if (espera > 0 && !((eu.inventario?.passeassalto || 0) > 0)) {
            await responderGold(`🦹 A Sants está vigiando. Tente roubar Gold de novo em ${Math.ceil(espera / 60000)} min.`);
            return;
          }
          const vitima = jogadorRpg(RPG, alvo);
          if ((vitima.escudoGoldAte || 0) > Date.now()) {
            await responderGold(`🛡️ @${alvo.split('@')[0]} está com Escudo Gold ativado. Ninguém rouba esse Gold!`, { mentions: [alvo] });
            return;
          }
          if ((vitima.gold || 0) <= 0) {
            await responderGold(`🌟 @${alvo.split('@')[0]} não tem Gold para roubar.`, { mentions: [alvo] });
            return;
          }
          if (espera > 0) eu.inventario.passeassalto -= 1;
          eu.ultimoRouboGold = Date.now();
          const chance = Math.max(0.2, Math.min(0.65, 0.4 + (nivelRpg(eu.xp) - nivelRpg(vitima.xp)) * 0.03));
          if (Math.random() < chance) {
            const roubado = Math.max(1, Math.min(3000, Math.floor(vitima.gold * (0.1 + Math.random() * 0.15))));
            vitima.gold -= roubado;
            eu.gold = (eu.gold || 0) + roubado;
            eu.pontosSemana = (eu.pontosSemana || 0) + 5;
            salvarRpgAgora();
            await responderGold(`🦹 Você roubou ${roubado} Gold de @${alvo.split('@')[0]}! 🌟\nSaldo: ${formatarGold(eu.gold)}`, { mentions: [alvo] });
          } else {
            const multa = Math.min(eu.moedas, 100 + Math.floor(Math.random() * 201));
            eu.moedas -= multa;
            salvarRpgAgora();
            await responderGold(`🚨 A Sants te pegou tentando roubar Gold de @${alvo.split('@')[0]}! Multa: ${formatarMoedas(multa)}.`, { mentions: [alvo] });
          }
          return;
        }
        if (comando === 'pescar') {
          const espera = 30 * 60 * 1000 - (Date.now() - (eu.ultimoPescar || 0));
          if (espera > 0) {
            await responder(`🎣 Os peixes estão descansando. Pesque de novo em ${Math.ceil(espera / 60000)} min.`);
            return;
          }
          eu.ultimoPescar = Date.now();
          const peixes = [
            { nome: 'Peixe Comum', emoji: '🐟', moedas: 80, xp: 15, chance: 0.45 },
            { nome: 'Peixe Tropical', emoji: '🐠', moedas: 160, xp: 25, chance: 0.3 },
            { nome: 'Polvo Fofo', emoji: '🐙', moedas: 300, xp: 40, chance: 0.15 },
            { nome: 'Peixe Dourado', emoji: '🌟', moedas: 550, xp: 70, chance: 0.07, gold: 500 },
            { nome: 'Tesouro do Lago', emoji: '🎁', moedas: 800, xp: 90, chance: 0.03, gold: 1200 },
          ];
          let sorteio = Math.random();
          let peixe = peixes[0];
          for (const item of peixes) {
            if (sorteio < item.chance) { peixe = item; break; }
            sorteio -= item.chance;
          }
          const bonus = (eu.profissao === 'pescador' ? 1.5 : 1) * (eu.inventario?.varapesca ? 1.5 : 1);
          const moedas = Math.floor(peixe.moedas * bonus * (eventoFimDeSemana() ? 1.5 : 1));
          eu.moedas += moedas;
          eu.xp += peixe.xp;
          eu.peixesPegos = (eu.peixesPegos || 0) + 1;
          eu.pontosSemana = (eu.pontosSemana || 0) + 3;
          let gold = peixe.gold || 0;
          if (!gold && Math.random() < 0.15) gold = (1 + Math.floor(Math.random() * 3)) * 100;
          if (gold) {
            eu.gold = (eu.gold || 0) + gold;
            eu.totalGoldGanho = (eu.totalGoldGanho || 0) + gold;
          }
          progressoMissao(eu, 'moedasGanhas', moedas);
          salvarRpgAgora();
          await responder(`🎣 Você pescou ${peixe.emoji} *${peixe.nome}*!\n🪙 +${formatarMoedas(moedas)} | ⭐ +${peixe.xp} XP${gold ? `\n🌟 +${gold} Gold!` : ''}`);
          return;
        }
        if (comando === 'minerar') {
          const espera = 45 * 60 * 1000 - (Date.now() - (eu.ultimoMinerar || 0));
          if (espera > 0) {
            await responder(`⛏️ A mina está fechada. Minere de novo em ${Math.ceil(espera / 60000)} min.`);
            return;
          }
          eu.ultimoMinerar = Date.now();
          const minerios = [
            { nome: 'Pedra Comum', emoji: '🪨', moedas: 70, xp: 15 },
            { nome: 'Carvão', emoji: '⬛', moedas: 140, xp: 25 },
            { nome: 'Ferro', emoji: '⚙️', moedas: 280, xp: 40 },
            { nome: 'Cristal Fantasma', emoji: '💎', moedas: 600, xp: 80, gold: 400 },
            { nome: 'Veio de Gold', emoji: '🌟', moedas: 400, xp: 90, gold: 1500 },
          ];
          const minerio = minerios[Math.floor(Math.random() * minerios.length)];
          const bonus = (eu.profissao === 'minerador' ? 1.5 : 1) * (eu.inventario?.picareta ? 1.5 : 1);
          const moedas = Math.floor(minerio.moedas * bonus * (eventoFimDeSemana() ? 1.5 : 1));
          eu.moedas += moedas;
          eu.xp += minerio.xp;
          eu.pontosSemana = (eu.pontosSemana || 0) + 3;
          let gold = minerio.gold || 0;
          if (!gold && Math.random() < 0.2) gold = (1 + Math.floor(Math.random() * 4)) * 100;
          if (gold) {
            eu.gold = (eu.gold || 0) + gold;
            eu.totalGoldGanho = (eu.totalGoldGanho || 0) + gold;
          }
          progressoMissao(eu, 'moedasGanhas', moedas);
          salvarRpgAgora();
          await responder(`⛏️ Você minerou ${minerio.emoji} *${minerio.nome}*!\n🪙 +${formatarMoedas(moedas)} | ⭐ +${minerio.xp} XP${gold ? `\n🌟 +${gold} Gold!` : ''}`);
          return;
        }
        if (comando === 'cassino' || comando === 'roleta') {
          const aposta = valorArg(0);
          const corEscolhida = String(args[1] || '').toLowerCase();
          if (!aposta || aposta === 'tudo' || aposta > eu.moedas) {
            await responder('🎰 Use: !cassino <moedas> [vermelho|preto|verde]\nVermelho/preto paga 2x. Verde paga 14x.');
            return;
          }
          const cor = ['vermelho', 'preto', 'verde'].includes(corEscolhida) ? corEscolhida : 'vermelho';
          eu.moedas -= aposta;
          const sorteio = Math.random();
          const resultado = sorteio < 1 / 15 ? 'verde' : sorteio < 8 / 15 ? 'vermelho' : 'preto';
          const emojiCor = resultado === 'verde' ? '🟢' : resultado === 'vermelho' ? '🔴' : '⚫';
          if (resultado === cor) {
            const premio = aposta * (cor === 'verde' ? 14 : 2);
            eu.moedas += premio;
            eu.pontosSemana = (eu.pontosSemana || 0) + 2;
            salvarRpgAgora();
            await responder(`🎰 Roleta da Sants: ${emojiCor} *${resultado}*!\n🎉 Você ganhou ${formatarMoedas(premio)}! Carteira: ${formatarMoedas(eu.moedas)}.`);
          } else {
            salvarRpgAgora();
            await responder(`🎰 Roleta da Sants: ${emojiCor} *${resultado}*.\n😢 Você perdeu ${formatarMoedas(aposta)}. Carteira: ${formatarMoedas(eu.moedas)}.`);
          }
          return;
        }
        if (comando === 'apostargold') {
          const aposta = valorArg(0);
          if (!aposta || aposta === 'tudo' || (eu.gold || 0) < aposta) {
            await responder('🌟 Use: !apostargold <quantidade>\n42% dobra, 3% triplica.');
            return;
          }
          eu.gold -= aposta;
          const sorteio = Math.random();
          if (sorteio < 0.03) {
            eu.gold += aposta * 3;
            eu.pontosSemana = (eu.pontosSemana || 0) + 5;
            salvarRpgAgora();
            await responder(`🎰 JACKPOT GOLD! Você triplicou e ganhou ${aposta * 3} Gold! 🌟\nSaldo: ${formatarGold(eu.gold)}`);
          } else if (sorteio < 0.45) {
            eu.gold += aposta * 2;
            eu.pontosSemana = (eu.pontosSemana || 0) + 3;
            salvarRpgAgora();
            await responder(`🎰 Você dobrou e ganhou ${aposta * 2} Gold! 🌟\nSaldo: ${formatarGold(eu.gold)}`);
          } else {
            salvarRpgAgora();
            await responder(`🎰 Não foi dessa vez. Você perdeu ${aposta} Gold.\nSaldo: ${formatarGold(eu.gold)}`);
          }
          return;
        }


        // ----- Batalhas, missões e cura -----
        if (comando === 'party') {
          const acao = (args[0] || '').toLowerCase();
          let grupo = partyRpg.get(chatId);
          if (acao === 'criar') {
            if (grupo) { await responder(`👥 Já tem uma party neste grupo com ${grupo.membros.length} pessoa(s). Use !party entrar`); return; }
            partyRpg.set(chatId, { lider: remetente, membros: [remetente] });
            await responder('👥 *Party criada!* Quem quiser entrar usa !party entrar (até 5 pessoas). Depois o líder usa !dungeonparty');
            return;
          }
          if (acao === 'entrar') {
            if (!grupo) { await responder('👥 Nenhuma party aberta. Crie com !party criar'); return; }
            if (grupo.membros.includes(remetente)) { await responder('👥 Você já está na party.'); return; }
            if (grupo.membros.length >= 5) { await responder('👥 A party já está cheia (5 pessoas).'); return; }
            grupo.membros.push(remetente);
            await responder(`👥 Você entrou na party! Agora são ${grupo.membros.length}/5.`, { mentions: grupo.membros });
            return;
          }
          if (acao === 'sair') {
            if (!grupo || !grupo.membros.includes(remetente)) { await responder('👥 Você não está em nenhuma party.'); return; }
            grupo.membros = grupo.membros.filter((m) => m !== remetente);
            if (!grupo.membros.length) partyRpg.delete(chatId);
            else if (grupo.lider === remetente) grupo.lider = grupo.membros[0];
            await responder('👥 Você saiu da party.');
            return;
          }
          if (acao === 'desfazer') {
            if (!grupo || grupo.lider !== remetente) { await responder('👥 Só o líder pode desfazer a party.'); return; }
            partyRpg.delete(chatId);
            await responder('👥 Party desfeita.');
            return;
          }
          if (!grupo) { await responder('👥 Nenhuma party aberta. Crie com !party criar'); return; }
          await responder([
            `👥 *PARTY* (${grupo.membros.length}/5)`,
            ...grupo.membros.map((m) => `${m === grupo.lider ? '👑' : '⚔️'} @${m.split('@')[0]}`),
            '',
            'Entrar: !party entrar | Sair: !party sair',
            'Líder inicia: !dungeonparty',
          ].join('\n'), { mentions: grupo.membros });
          return;
        }
        if (comando === 'dungeonparty') {
          const grupo = partyRpg.get(chatId);
          if (!grupo) { await responder('👥 Crie a party primeiro com !party criar'); return; }
          if (grupo.lider !== remetente) { await responder('👑 Só o líder da party inicia a dungeon.'); return; }
          if (grupo.membros.length < 2) { await responder('👥 Precisa de pelo menos 2 pessoas. Peça pra alguém usar !party entrar'); return; }
          const membros = grupo.membros.map((jid) => ({ jid, jogador: jogadorRpg(RPG, jid), stats: null }));
          const semClasse = membros.filter((m) => !m.jogador.classe);
          if (semClasse.length) { await responder(`⚔️ ${semClasse.map((m) => `@${m.jid.split('@')[0]}`).join(' ')} precisa escolher classe com !classes`, { mentions: semClasse.map((m) => m.jid) }); return; }
          for (const m of membros) m.stats = regenerarRpg(m.jogador);
          const linhas = [`🏰 *DUNGEON EM PARTY* (${membros.length} heróis)`, ''];
          let vivos = membros.filter((m) => m.jogador.hpAtual > 0);
          for (let andar = 1; andar <= 5 && vivos.length; andar++) {
            const base = MONSTROS_RPG[Math.floor(Math.random() * MONSTROS_RPG.length)];
            let hpMonstro = Math.round((base.hp + andar * 60) * membros.length * 0.9);
            const hpMaxMonstro = hpMonstro;
            let rodadas = 0;
            while (hpMonstro > 0 && vivos.length && rodadas < 30) {
              rodadas++;
              for (const m of vivos) {
                const critico = Math.random() * 100 < m.stats.critico;
                hpMonstro -= Math.max(1, Math.round(m.stats.ataque * (0.85 + Math.random() * 0.35) * (critico ? 1.8 : 1) - base.defesa));
                if (hpMonstro <= 0) break;
              }
              if (hpMonstro <= 0) break;
              const alvo = vivos[Math.floor(Math.random() * vivos.length)];
              alvo.jogador.hpAtual -= Math.max(1, Math.round((base.ataque + andar * 4) * (0.8 + Math.random() * 0.4) - alvo.stats.defesa));
              vivos = membros.filter((m) => m.jogador.hpAtual > 0);
            }
            if (hpMonstro <= 0) {
              const moedas = Math.round((base.moedas + andar * 80) * 1.5);
              const xp = Math.round((base.xp + andar * 30) * 1.5);
              for (const m of membros) { m.jogador.moedas += moedas; m.jogador.xp += xp; }
              linhas.push(`🏰 Andar ${andar}: ${base.emoji} ${base.nome} derrotado! Cada um +${formatarMoedas(moedas)} e +${xp} XP`);
            } else {
              linhas.push(`💀 Andar ${andar}: a party caiu pro ${base.emoji} ${base.nome}.`);
              break;
            }
          }
          const completou = linhas.filter((l) => l.includes('derrotado')).length === 5;
          if (completou) {
            const gold = 1000 + Math.floor(Math.random() * 2001);
            for (const m of membros) { m.jogador.gold = (m.jogador.gold || 0) + gold; m.jogador.totalGoldGanho = (m.jogador.totalGoldGanho || 0) + gold; m.jogador.dungeonsFeitas = (m.jogador.dungeonsFeitas || 0) + 1; }
            linhas.push('', `🎁 *BAÚ DA PARTY ABERTO!* Cada herói ganhou ${formatarGold(gold)}!`);
          }
          for (const m of membros) if (m.jogador.hpAtual <= 0) m.jogador.hpAtual = Math.floor(m.stats.hpMax / 2);
          linhas.push('', ...membros.map((m) => `⚔️ @${m.jid.split('@')[0]} — ❤️ ${Math.max(0, Math.floor(m.jogador.hpAtual))}/${m.stats.hpMax}`));
          partyRpg.delete(chatId);
          salvarRpgAgora();
          await responder(linhas.join('\n'), { mentions: membros.map((m) => m.jid) });
          return;
        }
        if (comando === 'boss') {
          if (!eu.classe) { await responder('⚔️ Escolha sua classe primeiro com !classes'); return; }
          if (!CONFIG.bossRpg || CONFIG.bossRpg.hp <= 0) {
            const chefes = [
              { nome: 'Dragão Ancestral', emoji: '🐲' }, { nome: 'Rei Demônio', emoji: '👿' },
              { nome: 'Titã de Pedra', emoji: '🗿' }, { nome: 'Rainha das Sombras', emoji: '👸' },
              { nome: 'Leviatã do Abismo', emoji: '🐙' },
            ];
            const chefe = chefes[Math.floor(Math.random() * chefes.length)];
            CONFIG.bossRpg = { ...chefe, hp: 5000, hpMax: 5000, danos: {} };
            salvarConfig();
            await responder(`👹 *UM BOSS APARECEU!* ${chefe.emoji} ${chefe.nome} com 5.000 de HP!\nTodo mundo ataca com !boss — quem causar mais dano leva a maior recompensa!`);
            return;
          }
          const esperaBoss = 30 * 60 * 1000 - (Date.now() - (eu.ultimoBoss || 0));
          if (esperaBoss > 0) { await responder(`👹 ${CONFIG.bossRpg.emoji} ${CONFIG.bossRpg.nome}: HP ${CONFIG.bossRpg.hp}/${CONFIG.bossRpg.hpMax}\n⏳ Você ataca de novo em ${Math.ceil(esperaBoss / 60000)} min.`); return; }
          eu.ultimoBoss = Date.now();
          const stats = regenerarRpg(eu);
          const critico = Math.random() * 100 < stats.critico;
          const dano = Math.max(1, Math.round(stats.ataque * 3 * (0.85 + Math.random() * 0.35) * (critico ? 1.8 : 1)));
          CONFIG.bossRpg.hp -= dano;
          CONFIG.bossRpg.danos[remetente] = (CONFIG.bossRpg.danos[remetente] || 0) + dano;
          if (CONFIG.bossRpg.hp > 0) {
            salvarConfig(); salvarRpgAgora();
            await responder(`⚔️ Você causou ${dano}${critico ? ' CRÍTICO!' : ''} no ${CONFIG.bossRpg.emoji} ${CONFIG.bossRpg.nome}!\n❤️ HP do boss: ${CONFIG.bossRpg.hp}/${CONFIG.bossRpg.hpMax}`);
            return;
          }
          const ranking = Object.entries(CONFIG.bossRpg.danos).sort((a, b) => b[1] - a[1]);
          const linhas = [`💀 *${CONFIG.bossRpg.emoji} ${CONFIG.bossRpg.nome} DERROTADO!*`, ''];
          const premios = [3000, 2000, 1000];
          ranking.slice(0, 3).forEach(([jid, danoTotal], i) => {
            const jogador = jogadorRpg(RPG, jid);
            jogador.gold = (jogador.gold || 0) + premios[i];
            jogador.xp += 200 - i * 50;
            linhas.push(`${i === 0 ? '👑' : `${i + 1}º`} @${jid.split('@')[0]} — ${danoTotal} de dano, +${formatarGold(premios[i])}`);
          });
          CONFIG.bossRpg = null;
          salvarConfig(); salvarRpgAgora();
          await responder(linhas.join('\n'), { mentions: ranking.slice(0, 3).map(([jid]) => jid) });
          return;
        }
        if (comando === 'rankdungeon') {
          const lista = Object.entries(RPG)
            .map(([jid, j]) => ({ jid, feitas: j.dungeonsFeitas || 0 }))
            .filter((item) => item.feitas > 0 && item.jid.split('@')[0].replace(/\D/g, '').length >= 10)
            .sort((a, b) => b.feitas - a.feitas)
            .slice(0, 10);
          await responder([
            '🏰 *RANK DA DUNGEON*',
            ...(lista.length ? lista.map((item, i) => `${i === 0 ? '👑' : `${i + 1}º`} @${item.jid.split('@')[0]} — ${item.feitas} dungeon(s) completa(s)`) : ['Ninguém completou a dungeon ainda. Use !dungeon']),
          ].join('\n'), { mentions: lista.map((i) => i.jid) });
          return;
        }
        if (comando === 'dungeon') {
          if (!eu.classe) { await responder('⚔️ Escolha sua classe primeiro com !classes'); return; }
          const esperaDungeon = 2 * 60 * 60 * 1000 - (Date.now() - (eu.ultimaDungeon || 0));
          if (esperaDungeon > 0) { await responder(`🏰 A dungeon abre de novo em ${Math.ceil(esperaDungeon / 60000)} min.`); return; }
          const stats = regenerarRpg(eu);
          if (eu.hpAtual < stats.hpMax * 0.5) { await responder('❤️ HP muito baixo pra dungeon. Espere um pouco: a Sants te cura sozinha (+2 HP por minuto).'); return; }
          eu.ultimaDungeon = Date.now();
          const linhas = ['🏰 *DUNGEON DA SANTS* 🏰', ''];
          let moedasGanhas = 0, goldGanho = 0, andares = 0;
          for (let andar = 1; andar <= 5; andar++) {
            const base = MONSTROS_RPG[Math.floor(Math.random() * MONSTROS_RPG.length)];
            const escala = (1 + (stats.nivel - 1) * 0.18) * (1 + andar * 0.25);
            let hpMonstro = Math.round(base.hp * escala);
            const atkMonstro = base.ataque + stats.nivel + andar * 2;
            const defMonstro = base.defesa + Math.floor(stats.nivel / 2) + andar;
            let turnos = 0;
            while (hpMonstro > 0 && eu.hpAtual > 0 && turnos < 30) {
              turnos++;
              const critico = Math.random() * 100 < stats.critico;
              hpMonstro -= Math.max(1, Math.round(stats.ataque * (0.85 + Math.random() * 0.35) * (critico ? 1.8 : 1) - defMonstro));
              if (hpMonstro > 0) eu.hpAtual -= Math.max(1, Math.round(atkMonstro * (0.8 + Math.random() * 0.4) - stats.defesa));
            }
            if (eu.hpAtual <= 0) {
              eu.hpAtual = Math.floor(stats.hpMax / 2);
              linhas.push(`💀 Andar ${andar}: ${base.emoji} ${base.nome} te derrubou! A Sants te reviveu com metade do HP.`);
              break;
            }
            andares = andar;
            const moedasAndar = Math.round(base.moedas * escala);
            moedasGanhas += moedasAndar;
            linhas.push(`${andar === 5 ? '👑' : '⚔️'} Andar ${andar}: venceu ${base.emoji} ${base.nome} (+${formatarMoedas(moedasAndar)}) — HP ${Math.floor(eu.hpAtual)}/${stats.hpMax}`);
            if (andar === 5) {
              goldGanho = 500 + Math.floor(Math.random() * 1001);
              linhas.push('', `🎁 *BAÚ DA DUNGEON ABERTO!* +${formatarGold(goldGanho)}`);
              if (Math.random() < 0.3) { eu.inventario.caixagold = (eu.inventario.caixagold || 0) + 1; linhas.push('🎁 E caiu uma Caixa Misteriosa Gold! Use !usar caixagold'); }
            }
          }
          eu.moedas += moedasGanhas;
          if (goldGanho) { eu.gold = (eu.gold || 0) + goldGanho; eu.totalGoldGanho = (eu.totalGoldGanho || 0) + goldGanho; }
          eu.dungeonsFeitas = (eu.dungeonsFeitas || 0) + (andares === 5 ? 1 : 0);
          eu.pontosSemana = (eu.pontosSemana || 0) + andares * 2;
          salvarRpgAgora();
          linhas.push('', `🏆 Andares vencidos: ${andares}/5 | Total: +${formatarMoedas(moedasGanhas)}`);
          await responder(linhas.join('\n'));
          return;
        }


        // ----- Relacionamento -----
        if (comando === 'namorar') {
          const alvo = extrairAlvo(msg, partes);
          if (!alvo || alvo === remetente) {
            await responder('💘 Use: !namorar @pessoa');
            return;
          }
          if (eu.relacionamento) {
            if (!mesmoJid(eu.relacionamento.parceiro, alvo)) {
              await alertarTraicao(sock, chatId, msg, remetente, alvo, 'pedir em namoro');
            } else {
              await responder('💘 Vocês já estão namorando! Veja com !relacionamento');
            }
            return;
          }
          const outro = jogadorRpg(RPG, alvo);
          if (outro.relacionamento) {
            await alertarTraicao(sock, chatId, msg, alvo, remetente, 'receber pedido de namoro de');
            return;
          }
          outro.pedidoNamoroDe = remetente;
          salvarRpgAgora();
          await responder(textoPedidoNamoro(remetente, alvo), { mentions: alvo === 'sants' ? [remetente] : [remetente, alvo] });
          return;
        }
        if (comando === 'aceitarnamoro' || comando === 'recusarnamoro') {
          const quemPediu = eu.pedidoNamoroDe;
          if (!quemPediu) {
            await responder('💘 Nenhum pedido de namoro esperando por você.');
            return;
          }
          eu.pedidoNamoroDe = null;
          if (comando === 'recusarnamoro') {
            salvarRpgAgora();
            await responder(textoRecusaNamoro(remetente, quemPediu), { mentions: [remetente, quemPediu] });
            return;
          }
          const outro = jogadorRpg(RPG, quemPediu);
          if (eu.relacionamento || outro.relacionamento) {
            salvarRpgAgora();
            if (eu.relacionamento && !mesmoJid(eu.relacionamento.parceiro, quemPediu)) {
              await alertarTraicao(sock, chatId, msg, remetente, quemPediu, 'aceitar namoro com');
            } else if (outro.relacionamento && !mesmoJid(outro.relacionamento.parceiro, remetente)) {
              await alertarTraicao(sock, chatId, msg, quemPediu, remetente, 'pedir em namoro');
            } else {
              await responder('💔 Alguém já entrou em outro relacionamento.');
            }
            return;
          }
          const desde = Date.now();
          eu.relacionamento = { parceiro: quemPediu, tipo: 'namoro', desde, presentes: 0, moedasPresenteadas: 0, pontosCasal: 0, interacoes: 0, jogosJuntos: 0, vitoriasJuntos: 0, tentativasTraicao: 0, ultimoBonusCasal: 0 };
          outro.relacionamento = { parceiro: remetente, tipo: 'namoro', desde, presentes: 0, moedasPresenteadas: 0, pontosCasal: 0, interacoes: 0, jogosJuntos: 0, vitoriasJuntos: 0, tentativasTraicao: 0, ultimoBonusCasal: 0 };
          salvarRpgAgora();
          await responderFotoCasal(textoNamoroAceito(quemPediu, remetente, desde), [quemPediu, remetente]);
          return;
        }
        if (comando === 'relacionamento') {
          const alvo = extrairAlvo(msg, partes) || remetente;
          const jogador = jogadorRpg(RPG, alvo);
          if (!jogador.relacionamento) {
            await responder(textoSolteiro(alvo), { mentions: [alvo] });
            return;
          }
          await responderFotoCasal(
            textoStatusCasal(alvo, jogador.relacionamento),
            [alvo, jogador.relacionamento.parceiro],
          );
          return;
        }
        if (comando === 'casar') {
          const alvo = extrairAlvo(msg, partes);
          if (!alvo) {
            await responder('💍 Use: !casar @pessoa');
            return;
          }
          if (eu.relacionamento && !mesmoJid(eu.relacionamento.parceiro, alvo)) {
            await alertarTraicao(sock, chatId, msg, remetente, alvo, 'pedir em casamento');
            return;
          }
          if (!eu.relacionamento || eu.relacionamento.tipo !== 'namoro') {
            await responder(eu.relacionamento?.tipo === 'casamento'
              ? '💍 Vocês já são casados! Veja com !relacionamento'
              : '💍 Para casar, vocês precisam estar namorando. Use !namorar @pessoa primeiro.');
            return;
          }
          jogadorRpg(RPG, alvo).pedidoCasamentoDe = remetente;
          salvarRpgAgora();
          await responder(textoPedidoCasamento(remetente, alvo), { mentions: alvo === 'sants' ? [remetente] : [remetente, alvo] });
          return;
        }
        if (comando === 'aceitarcasamento' || comando === 'recusarcasamento') {
          const quemPediu = eu.pedidoCasamentoDe;
          if (!quemPediu) {
            await responder('💍 Nenhum pedido de casamento esperando por você.');
            return;
          }
          if (!eu.relacionamento || !mesmoJid(eu.relacionamento.parceiro, quemPediu)) {
            eu.pedidoCasamentoDe = null;
            salvarRpgAgora();
            if (eu.relacionamento) {
              await alertarTraicao(sock, chatId, msg, remetente, quemPediu, 'aceitar casamento com');
            } else {
              await responder('💍 Vocês precisam estar namorando para casar.');
            }
            return;
          }
          eu.pedidoCasamentoDe = null;
          if (comando === 'recusarcasamento') {
            salvarRpgAgora();
            await responder(textoRecusaCasamento(remetente, quemPediu), { mentions: [remetente, quemPediu] });
            return;
          }
          const casadosDesde = Date.now();
          eu.relacionamento.tipo = 'casamento';
          eu.relacionamento.casadosDesde = casadosDesde;
          const outro = jogadorRpg(RPG, quemPediu);
          outro.relacionamento.tipo = 'casamento';
          outro.relacionamento.casadosDesde = casadosDesde;
          salvarRpgAgora();
          premiarCasal(quemPediu, remetente, 50, { interacoes: 1 });
          await responderFotoCasal(textoCasamentoAceito(quemPediu, remetente, casadosDesde), [quemPediu, remetente]);
          return;
        }
        if (comando === 'terminar' || comando === 'divorcio') {
          if (!eu.relacionamento) {
            await responder('💔 Você não está em um relacionamento.');
            return;
          }
          const parceiro = eu.relacionamento.parceiro;
          const tipo = eu.relacionamento.tipo;
          if (comando === 'terminar' && tipo === 'casamento') {
            await responder('💍 Vocês são casados. Para separar, use !divorcio.');
            return;
          }
          eu.relacionamento = null;
          const outro = jogadorRpg(RPG, parceiro);
          if (outro.relacionamento?.parceiro === remetente) outro.relacionamento = null;
          salvarRpgAgora();
          await responder(textoTermino(remetente, parceiro, tipo), { mentions: [remetente, parceiro] });
          return;
        }
        if (comando === 'presentear') {
          const valor = valorArg(0);
          if (!eu.relacionamento || !valor || valor > eu.moedas) {
            await responder('🎁 Use: !presentear <moedas> (para seu par, da sua carteira).');
            return;
          }
          const parceiro = eu.relacionamento.parceiro;
          eu.moedas -= valor;
          const outro = jogadorRpg(RPG, parceiro);
          outro.moedas += valor;
          eu.relacionamento.presentes = (Number(eu.relacionamento.presentes) || 0) + 1;
          eu.relacionamento.moedasPresenteadas = (Number(eu.relacionamento.moedasPresenteadas) || 0) + valor;
          if (outro.relacionamento?.parceiro === remetente) {
            outro.relacionamento.presentes = eu.relacionamento.presentes;
            outro.relacionamento.moedasPresenteadas = eu.relacionamento.moedasPresenteadas;
          }
          salvarRpgAgora();
          const pontosGanhos = Math.min(20, Math.max(1, Math.floor(valor / 50)));
          const totalPontos = premiarCasal(remetente, parceiro, pontosGanhos, { interacoes: 1 });
          const textoPresenteMoedas = textoPresenteAmor(remetente, parceiro, formatarMoedas(valor), eu.relacionamento.presentes, pontosGanhos, totalPontos);
          const gifMoedas = await buscarGifAcao('presente_moedas').catch(() => null);
          if (gifMoedas?.video) {
            await sock.sendMessage(chatId, {
              video: gifMoedas.video, gifPlayback: true, jpegThumbnail: gifMoedas.thumb || undefined,
              caption: comPrefixo(textoPresenteMoedas, PREFIXO), mentions: [remetente, parceiro],
            }, { quoted: msg });
          } else {
            await responder(textoPresenteMoedas, { mentions: [remetente, parceiro] });
          }
          return;
        }
        if (comando === 'presentes') {
          const textoLoja = textoLojaPresentesCasal();
          const gifLoja = await buscarGifAcao('presentes_loja').catch(() => null);
          if (gifLoja?.video) {
            await sock.sendMessage(chatId, {
              video: gifLoja.video, gifPlayback: true, jpegThumbnail: gifLoja.thumb || undefined,
              caption: comPrefixo(textoLoja, PREFIXO),
            }, { quoted: msg });
          } else {
            await responder(textoLoja);
          }
          return;
        }
        if (comando === 'presente') {
          const chave = String(args[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          const presente = PRESENTES_CASAL[chave];
          if (!presente) {
            await responder(textoLojaPresentesCasal());
            return;
          }
          if (!eu.relacionamento) {
            await responder('💘 Você precisa estar namorando ou casado(a) para dar presente. Use !namorar @pessoa');
            return;
          }
          if (eu.moedas < presente.preco) {
            await responder(`🎁 Faltam moedas. ${presente.nome} custa ${formatarMoedas(presente.preco)}.`);
            return;
          }
          const parceiro = eu.relacionamento.parceiro;
          eu.moedas -= presente.preco;
          eu.relacionamento.presentes = (Number(eu.relacionamento.presentes) || 0) + 1;
          const outro = jogadorRpg(RPG, parceiro);
          if (outro.relacionamento && mesmoJid(outro.relacionamento.parceiro, remetente)) {
            outro.relacionamento.presentes = eu.relacionamento.presentes;
          }
          salvarRpgAgora();
          const totalPontos = premiarCasal(remetente, parceiro, presente.pontos, { interacoes: 1 });
          const textoPresente = textoPresenteCasal(remetente, parceiro, presente, totalPontos);
          const gifPresente = await buscarGifAcao(`presente_${chave}`).catch(() => null);
          if (gifPresente?.video) {
            await sock.sendMessage(chatId, {
              video: gifPresente.video, gifPlayback: true, jpegThumbnail: gifPresente.thumb || undefined,
              caption: comPrefixo(textoPresente, PREFIXO), mentions: [remetente, parceiro],
            }, { quoted: msg });
          } else {
            await responder(textoPresente, { mentions: [remetente, parceiro] });
          }
          return;
        }
        if (comando === 'interagir') {
          if (!eu.relacionamento) {
            await responder('💘 Você precisa estar namorando ou casado(a) para interagir. Use !namorar @pessoa');
            return;
          }
          const parceiro = eu.relacionamento.parceiro;
          const agoraSP = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
          const hoje = agoraSP.toISOString().slice(0, 10);
          if (eu.ultimoInteragirDia === hoje) {
            await responder('💕 Você já interagiu hoje. Amanhã tem uma cena nova do casal! 🌙');
            return;
          }
          const hora = agoraSP.getHours();
          const cenasPorPeriodo = hora >= 23 || hora < 6
            ? [
              { gif: 'interagir_dormir', texto: 'dormiram abraçadinhos' },
              { gif: 'interagir_abraco', texto: 'ficaram abraçadinhos antes de dormir' },
              { gif: 'interagir_carinho', texto: 'fizeram cafuné até pegar no sono' },
            ]
            : hora >= 18
              ? [
                { gif: 'interagir_beijo', texto: 'se beijaram no fim do dia' },
                { gif: 'interagir_abraco', texto: 'ficaram abraçadinhos vendo o pôr do sol' },
                { gif: 'interagir_maos', texto: 'andaram de mãos dadas' },
                { gif: 'interagir_danca', texto: 'dançaram juntinhos' },
              ]
              : hora >= 12
                ? [
                  { gif: 'interagir_sorvete', texto: 'comeram sorvete juntos' },
                  { gif: 'interagir_passeio', texto: 'passearam de mãos dadas' },
                  { gif: 'interagir_danca', texto: 'dançaram juntinhos' },
                  { gif: 'interagir_beijo', texto: 'se beijaram' },
                ]
                : [
                  { gif: 'interagir_cafe', texto: 'tomaram café da manhã juntos' },
                  { gif: 'interagir_maos', texto: 'andaram de mãos dadas de manhã' },
                  { gif: 'interagir_abraco', texto: 'se abraçaram bem apertado' },
                  { gif: 'interagir_carinho', texto: 'fizeram carinho um no outro' },
                ];
          eu.interagirContador = (eu.interagirContador || 0) + 1;
          let cena = cenasPorPeriodo[(eu.interagirContador - 1) % cenasPorPeriodo.length];
          if (cena.gif === eu.ultimaCenaInteragir && cenasPorPeriodo.length > 1) {
            cena = cenasPorPeriodo[eu.interagirContador % cenasPorPeriodo.length];
          }
          eu.ultimoInteragirDia = hoje;
          eu.ultimaCenaInteragir = cena.gif;
          const totalPontos = premiarCasal(remetente, parceiro, 10, { interacoes: 1 });
          salvarRpgAgora();
          const texto = `💕 @${remetente.split('@')[0]} e @${String(parceiro).split('@')[0]} ${cena.texto}!\n💗 +10 pontos de casal (${totalPontos} no total)\n🌙 Amanhã tem uma cena nova!`;
          const gif = await buscarGifAcao(cena.gif).catch(() => null);
          if (gif?.video) {
            await sock.sendMessage(chatId, {
              video: gif.video, gifPlayback: true, jpegThumbnail: gif.thumb || undefined,
              caption: comPrefixo(texto, PREFIXO), mentions: [remetente, parceiro],
            }, { quoted: msg });
          } else {
            await responder(texto, { mentions: [remetente, parceiro] });
          }
          return;
        }
        if (comando === 'pontoscasal') {
          if (!eu.relacionamento) {
            await responder(textoSolteiro(remetente), { mentions: [remetente] });
            return;
          }
          await responderFotoCasal(textoStatusCasal(remetente, eu.relacionamento), [remetente, eu.relacionamento.parceiro]);
          return;
        }
        if (comando === 'bonuscasal' || comando === 'recompensa' || comando === 'recompensacasal') {
          if (!eu.relacionamento) {
            await responder('💘 Você precisa estar namorando ou casado(a) para pegar o bônus do casal.');
            return;
          }
          const parceiro = eu.relacionamento.parceiro;
          const casal = casalEntre(remetente, parceiro);
          const rel = casal?.rel || eu.relacionamento;
          const espera = 24 * 60 * 60 * 1000 - (Date.now() - (Number(rel.ultimoBonusCasal) || 0));
          if (espera > 0) {
            await responder(`🎁 Bônus do casal já resgatado. Volte em ${Math.ceil(espera / 3600000)}h.`);
            return;
          }
          const dias = Math.floor((Date.now() - rel.desde) / 86400000);
          const bonus = 10 + Math.min(40, dias) + (rel.tipo === 'casamento' ? 10 : 0);
          rel.ultimoBonusCasal = Date.now();
          sincronizarCasal(eu.relacionamento, jogadorRpg(RPG, parceiro).relacionamento);
          salvarRpgAgora();
          const totalPontos = premiarCasal(remetente, parceiro, bonus, { interacoes: 1 });
          await responder(
            `🎁 Bônus diário do casal resgatado!\n💗 +${bonus} pontos de casal (${totalPontos} no total)`,
            { mentions: [remetente, parceiro] },
          );
          return;
        }

        // ----- Jogos sociais -----
        if (comando === 'verdade' || comando === 'desafio') {
          const lista = comando === 'verdade' ? VERDADES : DESAFIOS;
          const alvo = extrairAlvo(msg, partes);
          let bonus = '';
          if (alvo && casalEntre(remetente, alvo) && podeInteragirCasal(remetente, alvo, comando, 10 * 60 * 1000)) {
            const total = premiarCasal(remetente, alvo, 2, { interacoes: 1 });
            bonus = `\n💕 Casal jogando junto: +2 pontos de casal (${total} no total)`;
          }
          await responder(
            `${comando === 'verdade' ? '🤔 Verdade' : '😈 Desafio'}: ${lista[Math.floor(Math.random() * lista.length)]}${bonus}`,
            alvo ? { mentions: [alvo] } : {},
          );
          return;
        }
        if (comando === 'velha') {
          const querSants = args.some((a) => ['sants', 'bot', 'ela', 'voce', 'você'].includes(String(a).toLowerCase()));
          let alvo = querSants ? 'sants' : extrairAlvo(msg, partes);
          if (alvo && [sock.user?.id, sock.user?.lid].filter(Boolean).some((idBot) => mesmoJid(alvo, idBot))) alvo = 'sants';
          if (!alvo || alvo === remetente) {
            await responder('❌⭕ Use: !velha @pessoa ou !velha sants pra jogar contra mim 👻');
            return;
          }
          jogosVelha.set(chatId, { casas: Array(9).fill(null), jogadores: [remetente, alvo], vez: 0, contraSants: alvo === 'sants' });
          if (souIrmao && alvo === 'sants') {
            const abertura = sortearFrase([
              '👻 Opa, meu irmãozinho quer apanhar na velha? Bora então, Haru 😏',
              '🏮 Desafio aceito, irmão. Não chora depois, viu?',
              '👻 Tá bom, Haru... mas eu não vou pegar leve só porque você é meu irmão 😏',
              '😏 Velha comigo, irmãozinho? Você sabe que a lanterninha não erra...',
            ]);
            await responder(`${abertura}\n\n${tabuleiroVelha(Array(9).fill(null))}\n\nVai, irmão, manda o número da casa.`, { mentions: [remetente] });
            return;
          }
          await responder(`🎮 *JOGO DA VELHA* 🕹️\n\n❌ : @${remetente.split('@')[0]}\n⭕ : ${alvo === 'sants' ? 'Sants 👻' : `@${alvo.split('@')[0]}`}\n\n🎯 Sua vez: @${remetente.split('@')[0]}\n\n${tabuleiroVelha(Array(9).fill(null))}\n\n_Envie um número de *1 a 9* para jogar!_`, { mentions: alvo === 'sants' ? [remetente] : [remetente, alvo] });
          return;
        }
        if (comando === 'jogada') {
          const jogo = jogosVelha.get(chatId);
          const posicao = Number(args[0]) - 1;
          if (!jogo || jogo.jogadores[jogo.vez] !== remetente || !(posicao >= 0 && posicao < 9) || jogo.casas[posicao]) {
            await responder('❌⭕ Não é sua vez, a casa está ocupada ou não há jogo. Comece com !velha @pessoa');
            return;
          }
          jogo.casas[posicao] = jogo.vez === 0 ? '❌' : '⭕';
          const vencedor = vencedorVelha(jogo.casas);
          if (vencedor) {
            jogosVelha.delete(chatId);
            if (vencedor !== 'empate') {
              const ganhador = jogo.jogadores[vencedor === '❌' ? 0 : 1];
              jogadorRpg(RPG, ganhador).moedas += 100;
              jogadorRpg(RPG, ganhador).xp += 30;
              salvarRpgAgora();
              const premiosCasal = premiarCasaisEntre(jogo.jogadores, 10, { jogos: 1, vitorias: 1, interacoes: 1 });
              await responder(souIrmao && jogo.contraSants
                ? `${sortearFrase(['👻 Tá bom, irmãozinho, você ganhou essa... não acostuma, Haru 😤', '🏮 Perdi pro meu irmão? A lanterninha piscou, foi isso...', '😏 Ganhou, Haru. Na próxima eu não deixo, irmãozinho.'])}\n\n${tabuleiroVelha(jogo.casas)}`
                : `🎮 *JOGO DA VELHA* 🕹️\n\n❌ : @${jogo.jogadores[0].split('@')[0]}\n⭕ : ${jogo.jogadores[1] === 'sants' ? 'Sants 👻' : `@${jogo.jogadores[1].split('@')[0]}`}\n\n${tabuleiroVelha(jogo.casas)}\n\n🏆 @${ganhador.split('@')[0]} venceu e ganhou 100 moedas + 30 XP!${textoBonusCasais(premiosCasal, 10)}`, { mentions: [...jogo.jogadores.filter((j) => j !== 'sants'), ganhador].filter((j) => j !== 'sants') });
            } else {
              const premiosCasal = premiarCasaisEntre(jogo.jogadores, 8, { jogos: 1, interacoes: 1 });
              await responder(`🎮 *JOGO DA VELHA* 🕹️\n\n❌ : @${jogo.jogadores[0].split('@')[0]}\n⭕ : ${jogo.jogadores[1] === 'sants' ? 'Sants 👻' : `@${jogo.jogadores[1].split('@')[0]}`}\n\n${tabuleiroVelha(jogo.casas)}\n\n🤝 *Empate!* Ninguém venceu desta vez.${textoBonusCasais(premiosCasal, 8)}`, { mentions: jogo.jogadores.filter((j) => j !== 'sants') });
            }
            return;
          }
          if (jogo.contraSants) {
            const avaliacao = avaliarVelha(jogo.casas);
            const quem = quemNoJogo(remetente, souDono, souDonoOuSub, souIrmao);
            const linhasVelha = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
            const ameaca = (simbolo) => linhasVelha.some((l) => l.filter((i) => jogo.casas[i] === simbolo).length === 2 && l.some((i) => !jogo.casas[i]));
            const ameacaJogador = ameaca('❌');
            let comentario;
            if (avaliacao < 0) comentario = [`Calma, ${quem}... você tá me apertando, tô perdendo 👻`, `Ai, ${quem}, assim você me ganha... minha lanterninha tremeu 🫣`, `Você tá jogando muito, ${quem}, tô encurralada!`][Math.floor(Math.random() * 3)];
            else if (ameacaJogador) comentario = [`Quase, ${quem}! Vi sua armadilha e vou bloquear 👻`, `Boa tentativa, ${quem}... mas a Sants viu 👀`, `Você quase me pegou, ${quem}!`][Math.floor(Math.random() * 3)];
            else if (avaliacao > 0) comentario = [`Você jogou mal, ${quem}... vai perder facilmente pra mim 👻`, `Ops, ${quem}, essa casa aí me entregou o jogo 🫣`, `Hmm, ${quem}, a lanterninha viu esse erro...`][Math.floor(Math.random() * 3)];
            else if (souIrmao) comentario = sortearFrase([`Hmm, tá se achando, irmãozinho?`, `Só isso, Haru? Achei que o vigia era mais esperto 😏`, `Tá bom, irmão, vou fingir que fiquei com medo 👻`, `Jogada de quem vigia grupo, né, irmãozinho...`]);
            else comentario = [`Boa jogada, ${quem}!`, `Hmm, bem jogado, ${quem}...`, `Você tá esperto hoje, ${quem} 👻`][Math.floor(Math.random() * 3)];
            const posSants = melhorJogadaVelha(jogo.casas);
            if (posSants >= 0) jogo.casas[posSants] = '⭕';
            const vencedor2 = vencedorVelha(jogo.casas);
            if (vencedor2) {
              jogosVelha.delete(chatId);
              if (vencedor2 === 'empate') {
                jogadorRpg(RPG, remetente).moedas += 50; salvarRpgAgora();
                await responder(souIrmao
                  ? `${sortearFrase(['🤝 Empatou, irmãozinho... você escapou dessa vez 👻', 'Empate, Haru. A lanterninha deixou, tá? 😏', '🤝 Ninguém ganhou, irmão. Revanche quando quiser.'])}\n\n${tabuleiroVelha(jogo.casas)}`
                  : `🎮 *JOGO DA VELHA* 🕹️\n\n❌ : @${remetente.split('@')[0]}\n⭕ : Sants 👻\n\n${tabuleiroVelha(jogo.casas)}\n\n🤝 *Empate!* Você jogou certinho, ganhou 50 moedas.`, { mentions: [remetente] });
              } else {
                await responder(souIrmao
                  ? `${sortearFrase(['👻 Ganhei, irmãozinho! Volta a vigiar o grupo, vai 😏', '🏮 A lanterninha venceu, Haru. Não fica emburrado, irmão...', '😏 Falei que não pegava leve, irmãozinho.'])}\n\n${tabuleiroVelha(jogo.casas)}`
                  : `🎮 *JOGO DA VELHA* 🕹️\n\n❌ : @${remetente.split('@')[0]}\n⭕ : Sants 👻\n\n${tabuleiroVelha(jogo.casas)}\n\n👻 *A Sants venceu!* A lanterninha não erra... tenta de novo com #velha sants`, { mentions: [remetente] });
              }
              return;
            }
            jogo.vez = 0;
            if (souIrmao) {
              await responder(`👻 ${comentario} Vou no *${posSants + 1}*.${ameaca('⭕') ? ' Quero ver você bloquear essa, irmãozinho 😏' : ''}\n\n${tabuleiroVelha(jogo.casas)}\n\nSua vez, Haru.`, { mentions: [remetente] });
              return;
            }
            await responder(`🎮 *JOGO DA VELHA* 🕹️\n\n❌ : @${remetente.split('@')[0]}\n⭕ : Sants 👻\n\n👻 ${comentario} Vou no *${posSants + 1}* agora.${ameaca('⭕') ? ` Quero ver você bloquear essa, ${quem} 😏` : ''} Sua vez, ${quem}!\n\n${tabuleiroVelha(jogo.casas)}\n\n_Envie um número de *1 a 9* para jogar!_`, { mentions: [remetente] });
            return;
          }
          jogo.vez = jogo.vez === 0 ? 1 : 0;
          await responder(`🎮 *JOGO DA VELHA* 🕹️\n\n❌ : @${jogo.jogadores[0].split('@')[0]}\n⭕ : ${jogo.jogadores[1] === 'sants' ? 'Sants 👻' : `@${jogo.jogadores[1].split('@')[0]}`}\n\n🎯 Sua vez: @${jogo.jogadores[jogo.vez].split('@')[0]}\n\n${tabuleiroVelha(jogo.casas)}\n\n_Envie um número de *1 a 9* para jogar!_`, { mentions: jogo.jogadores.filter((j) => j !== 'sants') });
          return;
        }
        if (comando === 'resetvelha' || comando === 'resetarvelha') {
          const jogoReset = jogosVelha.get(chatId);
          if (!jogoReset) {
            await responder('❌⭕ Não há jogo da velha rolando aqui. Comece com !velha @pessoa');
            return;
          }
          if (!jogoReset.jogadores.includes(remetente) && !souDonoOuSub) {
            await responder('❌⭕ Só quem está jogando (ou o dono/subdona) pode resetar o jogo.');
            return;
          }
          jogosVelha.set(chatId, { casas: Array(9).fill(null), jogadores: jogoReset.jogadores, vez: 0 });
          await responder(`🎮 *JOGO DA VELHA* 🕹️\n\n❌ : @${jogoReset.jogadores[0].split('@')[0]}\n⭕ : @${jogoReset.jogadores[1].split('@')[0]}\n\n🎯 Sua vez: @${jogoReset.jogadores[0].split('@')[0]}\n\n${tabuleiroVelha(Array(9).fill(null))}\n\n_Envie um número de *1 a 9* para jogar!_`, { mentions: jogoReset.jogadores });
          return;
        }
        if (comando === 'adedonha') {
          const letras = 'ABCDEFGHILMNOPRSTUV';
          const letra = letras[Math.floor(Math.random() * letras.length)];
          const categorias = ['Nome', 'Animal', 'Fruta', 'Cidade', 'Cor', 'Objeto'];
          jogosAdedonha.set(chatId, { letra, categorias, respostas: new Map() });
          await responder(`✏️ *ADEDONHA* 📝\n\n🔤 Letra: *${letra}*\n\n${categorias.map((c, i) => `${i + 1}. ${c}`).join('\n')}\n\n_Responda tudo numa mensagem só, separado por vírgula, na ordem. Ex.: Ana, Anta, Abacaxi, Aracaju, Azul, Anel_\n🏁 Quem completar tudo primeiro ganha 100 moedas! Para encerrar: !stop`);
          return;
        }
        if (comando === 'respostadedonha') {
          const jogo = jogosAdedonha.get(chatId);
          if (!jogo) return;
          const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
          const respostas = (args[0] || '').split(',').map((r) => r.trim());
          let pontos = 0;
          const detalhe = jogo.categorias.map((categoria, i) => {
            const resposta = respostas[i] || '';
            const valida = resposta && semAcento(resposta).startsWith(semAcento(jogo.letra));
            if (valida) pontos += 10;
            return `${valida ? '✅' : '❌'} ${categoria}: ${resposta || '—'}`;
          });
          const anterior = jogo.respostas.get(remetente) || 0;
          if (pontos > anterior) jogo.respostas.set(remetente, pontos);
          if (pontos === jogo.categorias.length * 10) {
            jogosAdedonha.delete(chatId);
            jogadorRpg(RPG, remetente).moedas += 100;
            jogadorRpg(RPG, remetente).xp += 30;
            salvarRpgAgora();
            const premiosCasal = premiarCasaisEntre([...jogo.respostas.keys()], 10, { jogos: 1, vitorias: 1, interacoes: 1 });
            await responder(`🏁 *STOP!* @${remetente.split('@')[0]} completou tudo com a letra *${jogo.letra}* e ganhou 100 moedas + 30 XP!${textoBonusCasais(premiosCasal, 10)}\n\n${detalhe.join('\n')}`, { mentions: [remetente] });
          } else {
            await responder(`✏️ @${remetente.split('@')[0]} fez ${pontos} pontos com a letra *${jogo.letra}*. Continue tentando!\n\n${detalhe.join('\n')}`, { mentions: [remetente] });
          }
          return;
        }
        if (comando === 'stop') {
          const jogo = jogosAdedonha.get(chatId);
          if (!jogo) {
            await responder('✏️ Não há adedonha rolando aqui. Comece com !adedonha');
            return;
          }
          jogosAdedonha.delete(chatId);
          const ranking = [...jogo.respostas.entries()].sort((a, b) => b[1] - a[1]);
          const premiosCasal = premiarCasaisEntre(ranking.map(([jid]) => jid), 8, { jogos: 1, interacoes: 1 });
          await responder(ranking.length
            ? `🏁 *Adedonha encerrada!* Letra *${jogo.letra}*${textoBonusCasais(premiosCasal, 8)}\n\n${ranking.map(([jid, pts], i) => `${i + 1}. @${jid.split('@')[0]} — ${pts} pontos`).join('\n')}`
            : `🏁 *Adedonha encerrada!* Letra *${jogo.letra}*. Ninguém pontuou.`,
            { mentions: ranking.map(([jid]) => jid) });
          return;
        }
        if (comando === 'forca') {
          const palavra = PALAVRAS_FORCA[Math.floor(Math.random() * PALAVRAS_FORCA.length)];
          const contraSants = args.some((a) => ['sants', 'bot', 'ela', 'voce', 'você'].includes(String(a).toLowerCase()));
          jogosForca.set(chatId, { palavra, acertos: [], erradas: [], erros: 0, participantes: new Set([remetente]), contraSants, jogador: remetente });
          if (contraSants) {
            const quem = quemNoJogo(remetente, souDono, souDonoOuSub, souIrmao);
            await responder(`👻🏮 *Forca contra a Sants*\n\nPensei numa palavra e escondi atrás da lanterninha, ${quem}... tem ${palavra.length} letras. Você tem 6 erros antes da forca!\n\n${textoForca(jogosForca.get(chatId))}\n\n_Manda só a letra pra chutar, ou !chute <letra>. Pra desistir, escreve desistir._`, { mentions: [remetente] });
          } else {
            await responder(`${textoForca(jogosForca.get(chatId))}\nChute uma letra: !chute <a>`);
          }
          return;
        }
        if (comando === 'chute') {
          const jogo = jogosForca.get(chatId);
          const quem = quemNoJogo(remetente, souDono, souDonoOuSub, souIrmao);
          if (jogo?.contraSants && String(args[0] || '').toLowerCase() === 'desistir') {
            if (jogo.jogador !== remetente) return;
            jogosForca.delete(chatId);
            await responder(`👻 A lanterninha apagou, ${quem}... a palavra era *${jogo.palavra.toUpperCase()}*. Quando quiser revanche: !forca sants`, { mentions: [remetente] });
            return;
          }
          const letra = String(args[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          if (!jogo || !/^[a-z]$/.test(letra)) {
            await responder('🎯 Comece com !forca e chute com !chute <letra>.');
            return;
          }
          if (jogo.contraSants && jogo.jogador !== remetente) {
            await responder(`👻 Essa forca é minha contra @${jogo.jogador.split('@')[0]}! Começa a sua com !forca sants`, { mentions: [jogo.jogador] });
            return;
          }
          if (!jogo.participantes) jogo.participantes = new Set();
          jogo.participantes.add(remetente);
          const jaTentou = jogo.acertos.includes(letra) || jogo.erradas.includes(letra);
          let acertou = false;
          if (jogo.palavra.includes(letra)) {
            acertou = true;
            if (!jogo.acertos.includes(letra)) jogo.acertos.push(letra);
          } else if (!jogo.erradas.includes(letra)) {
            jogo.erradas.push(letra);
            jogo.erros += 1;
          }
          if (jogo.palavra.split('').every((l) => jogo.acertos.includes(l))) {
            jogosForca.delete(chatId);
            eu.moedas += 100;
            eu.xp += 30;
            salvarRpgAgora();
            const premiosCasal = premiarCasaisEntre([...jogo.participantes], 10, { jogos: 1, vitorias: 1, interacoes: 1 });
            await responder(jogo.contraSants
              ? `👻🎉 Você desvendou meu segredo, ${quem}: *${jogo.palavra.toUpperCase()}*! A lanterninha se rende... +100 moedas e +30 XP.${textoBonusCasais(premiosCasal, 10)}`
              : `🎉 Você acertou: *${jogo.palavra.toUpperCase()}*! +100 moedas e +30 XP.${textoBonusCasais(premiosCasal, 10)}`,
              { mentions: [remetente] });
            return;
          }
          if (jogo.erros >= 6) {
            jogosForca.delete(chatId);
            const premiosCasal = premiarCasaisEntre([...jogo.participantes], 5, { jogos: 1, interacoes: 1 });
            await responder(jogo.contraSants
              ? `👻💀 A forca venceu, ${quem}! Minha palavra era *${jogo.palavra.toUpperCase()}*... a fantasminha guarda bem os segredos. Revanche: !forca sants${textoBonusCasais(premiosCasal, 5)}`
              : `💀 Fim de jogo! A palavra era *${jogo.palavra.toUpperCase()}*.${textoBonusCasais(premiosCasal, 5)}`,
              { mentions: [remetente] });
            return;
          }
          if (jogo.contraSants) {
            let comentario;
            if (jaTentou) comentario = [`Essa letra você já tentou, ${quem} 👻`, `De novo essa, ${quem}? A lanterninha já viu 🫣`][Math.floor(Math.random() * 2)];
            else if (acertou) comentario = [`Ai! Acertou uma, ${quem}... minha palavra tá aparecendo 🫣`, `Hmm, bem chutado, ${quem}!`, `Essa tinha! Tá chegando perto, ${quem} 👻`][Math.floor(Math.random() * 3)];
            else if (jogo.erros >= 5) comentario = `Último erro, ${quem}... a forca tá quase pronta 💀`;
            else comentario = [`Não tem essa letra, ${quem}... a forca ganhou um pedaço 👻`, `Errou, ${quem}! Meu segredo continua escondido 🏮`, `Nada dessa letra, ${quem}... tenta outra`][Math.floor(Math.random() * 3)];
            const dica = jogo.erros === 4 && !acertou ? `\n🕯️ Dica da fantasminha: a palavra começa com *${jogo.palavra[0].toUpperCase()}*.` : '';
            await responder(`👻 ${comentario}${dica}\n\n${textoForca(jogo)}\n_Manda só a próxima letra!_`, { mentions: [remetente] });
            return;
          }
          await responder(`${textoForca(jogo)}\nChute outra: !chute <letra>`);
          return;
        }
        if (comando === 'adivinhar' || comando === 'adivinharnumero') {
          const quem = quemNoJogo(remetente, souDono, souDonoOuSub, souIrmao);
          const arg = String(args[0] || '').toLowerCase();
          if (['sants', 'bot', 'ela', 'voce', 'você'].includes(arg)) {
            jogosNumeroSants.set(chatId, {
              numero: Math.floor(Math.random() * 100) + 1,
              tentativas: 0, maxTentativas: 7, jogador: remetente,
            });
            await responder(`👻🔢 *Adivinha o número da Sants*\n\nPensei num número de *1 a 100* e guardei atrás da lanterninha, ${quem}. Você tem *7 tentativas* — eu digo se é maior ou menor.\n\n_Manda só o número pra chutar!_`, { mentions: [remetente] });
            return;
          }
          const jogo = jogosNumeroSants.get(chatId);
          if (arg === 'desistir') {
            if (!jogo || jogo.jogador !== remetente) return;
            jogosNumeroSants.delete(chatId);
            await responder(`👻 Meu número era *${jogo.numero}*, ${quem}. A lanterninha venceu dessa vez... revanche: !adivinhar sants`, { mentions: [remetente] });
            return;
          }
          const chute = Number(arg);
          if (!jogo) {
            await responder('👻🔢 Começa com !adivinhar sants que eu penso num número de 1 a 100 pra você adivinhar!');
            return;
          }
          if (jogo.jogador !== remetente) {
            await responder(`👻 Esse número é meu segredo com @${jogo.jogador.split('@')[0]}! Começa o seu com !adivinhar sants`, { mentions: [jogo.jogador] });
            return;
          }
          if (!Number.isInteger(chute) || chute < 1 || chute > 100) {
            await responder(`👻 Chuta um número de *1 a 100*, ${quem}!`, { mentions: [remetente] });
            return;
          }
          jogo.tentativas += 1;
          const restantes = jogo.maxTentativas - jogo.tentativas;
          if (chute === jogo.numero) {
            jogosNumeroSants.delete(chatId);
            const premio = 50 + restantes * 10;
            eu.moedas += premio;
            eu.xp += 30;
            salvarRpgAgora();
            await responder(`👻🎉 *Acertou, ${quem}!* Era *${jogo.numero}* mesmo — em ${jogo.tentativas} tentativa(s)! A lanterninha se rende: +${premio} moedas e +30 XP.`, { mentions: [remetente] });
            return;
          }
          if (restantes <= 0) {
            jogosNumeroSants.delete(chatId);
            await responder(`👻💀 Acabaram as tentativas, ${quem}! Meu número era *${jogo.numero}*. Revanche: !adivinhar sants`, { mentions: [remetente] });
            return;
          }
          const distancia = Math.abs(jogo.numero - chute);
          const temperatura = distancia <= 5 ? '🔥 Tá fervendo, bem pertinho!' : distancia <= 15 ? '🌤️ Tá morno...' : '❄️ Tá frio, longe ainda...';
          const direcao = jogo.numero > chute ? 'maior' : 'menor';
          const comentario = restantes === 1
            ? `Última tentativa, ${quem}... respira e chuta 👻`
            : [`Hmm, não é esse, ${quem}...`, `A lanterninha balançou a cabeça, ${quem} 👻`, `Quase lá ou nem tanto, ${quem}?`][Math.floor(Math.random() * 3)];
          await responder(`👻 ${comentario}\nMeu número é *${direcao}* que ${chute}. ${temperatura}\n🎯 Tentativas restantes: *${restantes}*`, { mentions: [remetente] });
          return;
        }
        if (comando === 'confess') {
          if (ehGrupo(chatId)) {
            await responder('🤫 Para ser anônimo, use !confess no privado comigo.');
            return;
          }
          const numero = Number(args[0]);
          const textoConfess = args.slice(1).join(' ').trim();
          const gruposSalvos = confessGrupos.get(remetente);
          if (gruposSalvos && Number.isInteger(numero) && gruposSalvos[numero - 1] && textoConfess) {
            const destino = gruposSalvos[numero - 1];
            await sock.sendMessage(destino.id, { text: `🤫 *Confissão anônima:*\n\n${textoConfess.slice(0, 1000)}` });
            await responder(`🤫 Confissão enviada para ${destino.nome}, sem seu nome.`);
            return;
          }
          try {
            const grupos = await sock.groupFetchAllParticipating();
            const lista = Object.values(grupos).map((g) => ({ id: g.id, nome: g.subject || g.id }));
            confessGrupos.set(remetente, lista);
            await responder(`🤫 *Confissão anônima*\nEscolha o grupo:\n${lista.map((g, i) => `${i + 1}. ${g.nome}`).join('\n')}\n\nDepois: !confess <número> <sua confissão>`);
          } catch {
            await responder('⚠️ Não consegui listar os grupos agora.');
          }
          return;
        }

        // ----- Utilidades -----
        if (comando === 'ouvir' || comando === 'transcrever') {
          const midia = await baixarMidiaCitada(['audio']);
          if (!midia) {
            await responder('🎧 Responda um áudio com !ouvir para eu transcrever.');
            return;
          }
          try {
            const transcricao = await transcreverAudioIA(midia.buffer, 'audio/ogg');
            await responder(`🎧 *Transcrição:*\n\n${transcricao.slice(0, 2500)}`);
          } catch {
            await responder('🎧 Não consegui transcrever esse áudio agora.');
          }
          return;
        }
        if (comando === 'tts' || comando === 'voz') {
          const voz = 'Leda';
          let textoTts = args.join(' ').trim().slice(0, 300);
          if (!textoTts) textoTts = 'Oi, mestre! Eu sou a Sants, sua fantasminha.';
          try {
            const gerado = await gerarAudioSants(textoTts, { voz });
            console.log(`Voz da Sants gerada (${voz}, ${gerado.audio.length} bytes), convertendo...`);
            let audioFinal = gerado.audio;
            let mimeFinal = gerado.mimetype;
            try {
              const sufixoVoz = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
              const tmpWav = path.join(__dirname, `.voz-sants-${sufixoVoz}.wav`);
              const tmpOgg = path.join(__dirname, `.voz-sants-${sufixoVoz}.ogg`);
              fs.writeFileSync(tmpWav, gerado.audio);
              await execFileAsync('ffmpeg', ['-y', '-i', tmpWav, '-c:a', 'libopus', '-b:a', '32k', tmpOgg], { timeout: 30000 });
              audioFinal = fs.readFileSync(tmpOgg);
              mimeFinal = 'audio/ogg; codecs=opus';
              fs.rmSync(tmpWav, { force: true }); fs.rmSync(tmpOgg, { force: true });
            } catch (erroConversao) {
              console.error('Erro convertendo voz da Sants:', erroConversao.message);
            }
            await sock.sendMessage(chatId, { audio: audioFinal, mimetype: mimeFinal, ptt: true }, { quoted: msg });
            console.log('Voz da Sants enviada.');
          } catch (erro) {
            console.error('Erro na voz da Sants:', erro.message);
            try {
              const audio = await baixarImagemUrl(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=pt-BR&q=${encodeURIComponent(textoTts.slice(0, 200))}`);
              await sock.sendMessage(chatId, { audio, mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
            } catch {
              await responder('⚠️ Não consegui gerar o áudio agora.');
            }
          }
          return;
        }
        if (comando === 'traduzir') {
          const idioma = (args[0] || 'en').toLowerCase();
          const textoTraduzir = args.slice(1).join(' ').trim();
          if (!textoTraduzir) {
            await responder('🌐 Use: !traduzir <idioma> <texto>\nEx.: !traduzir en bom dia');
            return;
          }
          try {
            const traducao = await traduzirTexto(textoTraduzir, idioma);
            await responder(traducao ? `🌐 ${traducao}` : '⚠️ Não consegui traduzir.');
          } catch {
            await responder('⚠️ Não consegui traduzir agora.');
          }
          return;
        }
        if (comando === 'clima') {
          const cidade = args.join(' ').trim();
          if (!cidade) {
            await responder('🌤️ Use: !clima <cidade>');
            return;
          }
          try {
            await responder(`🌤️ ${await climaCidade(cidade)}`);
          } catch {
            await responder('⚠️ Não achei o clima dessa cidade.');
          }
          return;
        }
        if (comando === 'qr') {
          const conteudo = args.join(' ').trim();
          if (!conteudo) {
            await responder('📱 Use: !qr <texto ou link>');
            return;
          }
          try {
            const imagem = await baixarImagemUrl(`https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${encodeURIComponent(conteudo)}`);
            await sock.sendMessage(chatId, { image: imagem, caption: '📱 QR Code gerado pela Sants 👻' }, { quoted: msg });
          } catch {
            await responder('⚠️ Não consegui gerar o QR Code.');
          }
          return;
        }
        if (comando === 'ocr') {
          const midia = await baixarMidiaCitada(['image']);
          if (!midia) {
            await responder('🔎 Responda uma imagem com !ocr para eu ler o texto dela.');
            return;
          }
          try {
            const form = new FormData();
            form.append('apikey', 'helloworld');
            form.append('language', 'por');
            form.append('base64Image', `data:image/jpeg;base64,${midia.buffer.toString('base64')}`);
            const res = await fetch('https://api.ocr.space/parse/image', {
              method: 'POST', body: form, signal: AbortSignal.timeout(30000),
            });
            const dados = await res.json();
            const textoOcr = dados?.ParsedResults?.[0]?.ParsedText?.trim();
            await responder(textoOcr ? `🔎 *Texto da imagem:*\n\n${textoOcr.slice(0, 2000)}` : '🔎 Não achei texto nessa imagem.');
          } catch {
            await responder('⚠️ Não consegui ler a imagem agora.');
          }
          return;
        }
        if (comando === 'calculadora' || comando === 'calc') {
          const resultado = calcularExpressao(args.join(' '));
          await responder(resultado === null ? '🧮 Use: !calculadora <conta>\nEx.: !calculadora 12*8+5' : `🧮 Resultado: *${resultado}*`);
          return;
        }
        if (comando === 'futebol') {
          const time = args.join(' ').trim();
          if (!time) {
            await responder('⚽ Use: !futebol <time>');
            return;
          }
          try {
            const dados = await buscarFutebol(time);
            if (!dados) {
              await responder('⚽ Não achei esse time.');
              return;
            }
            const textoFutebol = `⚽ *${dados.nome}*\n🏆 Liga: ${dados.liga || '-'}\n🏟️ Estádio: ${dados.estadio || '-'}${dados.proximo ? `\n📅 Próximo jogo: ${dados.proximo}` : ''}`;
            if (dados.imagem) {
              const imagem = await baixarImagemUrl(dados.imagem).catch(() => null);
              if (imagem) {
                await sock.sendMessage(chatId, { image: imagem, caption: textoFutebol }, { quoted: msg });
                return;
              }
            }
            await responder(textoFutebol);
          } catch {
            await responder('⚽ Não consegui buscar o time agora.');
          }
          return;
        }
        if (comando === 'anime' || comando === 'serie') {
          const nome = args.join(' ').trim();
          if (!nome) {
            await responder(`🎬 Use: !${comando} <nome>`);
            return;
          }
          try {
            const dados = comando === 'anime' ? await buscarAnime(nome) : await buscarSerie(nome); if (dados?.sinopse) dados.sinopse = await traduzirTexto(dados.sinopse.slice(0,450), 'pt', 'en').catch(()=>dados.sinopse) || dados.sinopse;
            if (!dados) {
              await responder('🎬 Não achei nada com esse nome.');
              return;
            }
            const textoBusca = `🎬 *${dados.titulo}*${dados.nota ? ` — ⭐ ${dados.nota}` : ''}${dados.episodios ? `\n📺 ${dados.episodios} episódios` : ''}${dados.generos ? `\n🎭 ${dados.generos}` : ''}${dados.sinopse ? `\n\n${dados.sinopse}` : ''}`;
            if (dados.imagem) {
              const imagem = await baixarImagemUrl(dados.imagem).catch(() => null);
              if (imagem) {
                await sock.sendMessage(chatId, { image: imagem, caption: textoBusca }, { quoted: msg });
                return;
              }
            }
            await responder(textoBusca);
          } catch {
            await responder('🎬 Não consegui buscar agora.');
          }
          return;
        }
        if (comando === 'buscar') {
          const termo = args.join(' ').trim();
          if (!termo) {
            await responder('🔎 Use: !buscar <termo>');
            return;
          }
          try {
            const resultado = await buscarWeb(termo);
            await responder(resultado ? `🔎 *${termo}*\n\n${resultado}` : '🔎 Não achei um resumo para isso.');
          } catch {
            await responder('🔎 Não consegui buscar agora.');
          }
          return;
        }
        if (comando === 'print') {
          const url = args.find((a) => /^https?:\/\//i.test(a));
          if (!url) {
            await responder('🖥️ Use: !print <link do site>');
            return;
          }
          try {
            const imagem = await baixarImagemUrl(`https://image.thum.io/get/width/1000/${url}`);
            await sock.sendMessage(chatId, { image: imagem, caption: `🖥️ Print de ${url}` }, { quoted: msg });
          } catch {
            await responder('⚠️ Não consegui tirar print desse site.');
          }
          return;
        }

        // ----- Logos e edição de mídia -----
        if (comando === 'logo') {
          const estilo = Number(args[args.length - 1]);
          const textoLogo = (Number.isInteger(estilo) && estilo >= 1 && estilo <= 4 ? args.slice(0, -1) : args).join(' ').trim();
          if (!textoLogo) {
            await responder('🎨 Use: !logo <texto> [estilo 1-4]');
            return;
          }
          try {
            const { default: sharp } = await import('sharp');
            const imagem = await sharp(Buffer.from(svgLogo(textoLogo, estilo || 1))).png().toBuffer();
            await sock.sendMessage(chatId, { image: imagem, caption: `🎨 Logo criada pela Sants 👻\n${assinaturaSants()}` }, { quoted: msg });
          } catch {
            await responder('⚠️ Não consegui criar a logo. Confira se o sharp está instalado (npm install sharp).');
          }
          return;
        }
        if (comando === 'toimg') {
          const midia = await baixarMidiaCitada(['sticker']);
          if (!midia) {
            await responder('🖼️ Responda uma figurinha com !toimg.');
            return;
          }
          try {
            const imagem = await rodarFfmpegBuffer(midia.buffer, 'webp', 'png', ['-vframes', '1']);
            await sock.sendMessage(chatId, { image: imagem, caption: '🖼️ Figurinha virada imagem 👻' }, { quoted: msg });
          } catch {
            await responder('⚠️ Não consegui converter essa figurinha.');
          }
          return;
        }
        if (comando === 'togif' || comando === 'giffig') {
          const midia = await baixarMidiaCitada(['sticker']);
          if (!midia) {
            await responder('🎞️ Responda uma figurinha com !togif para transformar em GIF.');
            return;
          }
          try {
            // ffmpeg não decodifica WebP animado: o sharp extrai os
            // quadros para GIF e o ffmpeg converte o GIF para MP4
            // (formato de GIF do WhatsApp, com gifPlayback).
            let video = null;
            try {
              const { default: sharp } = await import('sharp');
              const gif = await sharp(midia.buffer, { animated: true })
                .resize(512, 512, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
                .gif()
                .toBuffer();
              video = await rodarFfmpegBuffer(gif, 'gif', 'mp4', [
                '-t', '10', '-an',
                '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p',
                '-movflags', 'faststart',
              ]);
            } catch (erroSharp) {
              console.error('togif (sharp):', erroSharp?.message || erroSharp);
            }
            if (!video?.length) {
              // Reserva sem sharp: extrai os quadros do WebP animado
              // (chunks ANMF) na mão, decodifica cada um com ffmpeg e
              // monta o MP4. O ffmpeg sozinho não lê WebP animado.
              try {
                const lerChunks = (inicio, fim) => {
                  const lista = [];
                  let o = inicio;
                  while (o + 8 <= fim) {
                    const id = midia.buffer.toString('ascii', o, o + 4);
                    const tamanho = midia.buffer.readUInt32LE(o + 4);
                    lista.push({ id, inicio: o + 8, fim: o + 8 + tamanho, bruto: midia.buffer.subarray(o, o + 8 + tamanho + (tamanho % 2)) });
                    o += 8 + tamanho + (tamanho % 2);
                  }
                  return lista;
                };
                const quadros = lerChunks(12, midia.buffer.length)
                  .filter((c) => c.id === 'ANMF')
                  .slice(0, 100);
                if (quadros.length > 1) {
                  const pastaQuadros = path.join(__dirname, `.togif-${Date.now()}-${Math.floor(Math.random() * 1e6)}`);
                  fs.mkdirSync(pastaQuadros, { recursive: true });
                  try {
                    const linhasConcat = [];
                    for (let i = 0; i < quadros.length; i++) {
                      const q = quadros[i];
                      const duracaoMs = Math.max(20, midia.buffer.readUIntLE(q.inicio + 12, 3) || 100);
                      const sub = lerChunks(q.inicio + 16, q.fim);
                      const corpo = Buffer.concat([Buffer.from('WEBP'), ...sub.map((c) => c.bruto)]);
                      const cabecalho = Buffer.alloc(8);
                      cabecalho.write('RIFF');
                      cabecalho.writeUInt32LE(corpo.length, 4);
                      const png = await rodarFfmpegBuffer(Buffer.concat([cabecalho, corpo]), 'webp', 'png', ['-vframes', '1']);
                      const nomePng = `q${String(i).padStart(3, '0')}.png`;
                      fs.writeFileSync(path.join(pastaQuadros, nomePng), png);
                      linhasConcat.push(`file '${nomePng}'`, `duration ${(duracaoMs / 1000).toFixed(3)}`);
                    }
                    linhasConcat.push(`file 'q${String(quadros.length - 1).padStart(3, '0')}.png'`);
                    const listaConcat = path.join(pastaQuadros, 'lista.txt');
                    fs.writeFileSync(listaConcat, linhasConcat.join('\n'));
                    const saidaMp4 = path.join(pastaQuadros, 'saida.mp4');
                    await execFileAsync('ffmpeg', [
                      '-y', '-f', 'concat', '-safe', '0', '-i', listaConcat,
                      '-vf', 'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=white,format=yuv420p',
                      '-an', '-movflags', 'faststart', saidaMp4,
                    ], { timeout: 120000 });
                    video = fs.readFileSync(saidaMp4);
                  } finally {
                    try { fs.rmSync(pastaQuadros, { recursive: true, force: true }); } catch {}
                  }
                }
              } catch (erroQuadros) {
                console.error('togif (quadros):', erroQuadros?.message || erroQuadros);
              }
            }
            if (!video?.length) {
              // Reserva: ffmpeg direto no WebP (figurinha parada ou
              // sharp indisponível no aparelho).
              video = await rodarFfmpegBuffer(midia.buffer, 'webp', 'mp4', [
                '-vf', 'loop=loop=40:size=1:start=0,fps=20,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=white,format=yuv420p',
                '-t', '2', '-an', '-movflags', 'faststart',
              ]);
            }
            if (!video.length) throw new Error('conversão vazia');
            let thumb = null;
            try {
              thumb = await rodarFfmpegBuffer(midia.buffer, 'webp', 'jpg', ['-vframes', '1', '-q:v', '5']);
            } catch {}
            await sock.sendMessage(chatId, {
              video, gifPlayback: true, jpegThumbnail: thumb || undefined,
              caption: `🎞️ Figurinha virada GIF 👻\n${assinaturaSants()}`,
            }, { quoted: msg });
          } catch (erroTogif) {
            console.error('togif:', erroTogif?.message || erroTogif);
            await responder('⚠️ Não consegui transformar essa figurinha em GIF. Se ela for figurinha animada do WhatsApp (Lottie), esse formato não converte — tenta com uma figurinha comum.');
          }
          return;
        }
        if (comando === 'mp3') {
          const midia = await baixarMidiaCitada(['video', 'audio']);
          if (!midia) {
            await responder('🎵 Responda um vídeo ou áudio com !mp3.');
            return;
          }
          try {
            const audio = await rodarFfmpegBuffer(midia.buffer, midia.tipo === 'video' ? 'mp4' : 'ogg', 'mp3', ['-vn', '-codec:a', 'libmp3lame', '-q:a', '4']);
            await sock.sendMessage(chatId, { audio, mimetype: 'audio/mpeg', fileName: 'sants.mp3' }, { quoted: msg });
          } catch {
            await responder('⚠️ Não consegui converter para mp3.');
          }
          return;
        }
        if (comando === 'efeitoimagem') {
          const efeito = (args[0] || '').toLowerCase();
          const filtros = {
            pb: 'format=gray', sepia: 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131',
            blur: 'boxblur=8:2', inverter: 'negate', espelho: 'hflip',
          };
          const midia = await baixarMidiaCitada(['image']);
          if (!filtros[efeito] || !midia) {
            await responder('🎨 Responda uma imagem com !efeitoimagem <pb|sepia|blur|inverter|espelho>');
            return;
          }
          try {
            const imagem = await rodarFfmpegBuffer(midia.buffer, 'jpg', 'jpg', ['-vf', filtros[efeito], '-vframes', '1']);
            await sock.sendMessage(chatId, { image: imagem, caption: `🎨 Efeito ${efeito} aplicado 👻` }, { quoted: msg });
          } catch {
            await responder('⚠️ Não consegui aplicar o efeito.');
          }
          return;
        }
        if (comando === 'efeitoaudio') {
          const efeito = (args[0] || '').toLowerCase();
          const filtros = {
            grave: 'asetrate=44100*0.7,aresample=44100',
            agudo: 'asetrate=44100*1.4,aresample=44100',
            robo: 'afftfilt=real=\'hypot(re,im)*sin(0)\':imag=\'hypot(re,im)*cos(0)\':win_size=512:overlap=0.75',
            eco: 'aecho=0.8:0.9:1000:0.3',
          };
          const midia = await baixarMidiaCitada(['audio', 'video']);
          if (!filtros[efeito] || !midia) {
            await responder('🎧 Responda um áudio com !efeitoaudio <grave|agudo|robo|eco>');
            return;
          }
          try {
            const audio = await rodarFfmpegBuffer(midia.buffer, midia.tipo === 'video' ? 'mp4' : 'ogg', 'mp3', ['-vn', '-af', filtros[efeito]]);
            await sock.sendMessage(chatId, { audio, mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
          } catch {
            await responder('⚠️ Não consegui aplicar o efeito no áudio.');
          }
          return;
        }
        if (comando === 'meme') {
          const [cima, baixo] = args.join(' ').split('|').map((t) => t.trim());
          const midia = await baixarMidiaCitada(['image']);
          if (!cima || !midia) {
            await responder('😂 Responda uma imagem com !meme <texto de cima> | <texto de baixo>');
            return;
          }
          try {
            const { default: sharp } = await import('sharp');
            const meta = await sharp(midia.buffer).metadata();
            const largura = meta.width || 800;
            const altura = meta.height || 800;
            const escapar = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').toUpperCase().slice(0, 60);
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}">
              <text x="50%" y="8%" text-anchor="middle" font-family="Arial Black, Arial" font-size="${Math.max(28, largura / 14)}" font-weight="900" fill="white" stroke="black" stroke-width="3">${escapar(cima)}</text>
              <text x="50%" y="96%" text-anchor="middle" font-family="Arial Black, Arial" font-size="${Math.max(28, largura / 14)}" font-weight="900" fill="white" stroke="black" stroke-width="3">${escapar(baixo)}</text>
            </svg>`;
            const imagem = await sharp(midia.buffer).composite([{ input: Buffer.from(svg) }]).jpeg().toBuffer();
            await sock.sendMessage(chatId, { image: imagem, caption: `😂 Meme criado pela Sants 👻\n${assinaturaSants()}` }, { quoted: msg });
          } catch {
            await responder('⚠️ Não consegui criar o meme.');
          }
          return;
        }
        if (comando === 'comprimir') {
          const midia = await baixarMidiaCitada(['image', 'video']);
          if (!midia) {
            await responder('🗜️ Responda uma imagem ou vídeo com !comprimir.');
            return;
          }
          try {
            if (midia.tipo === 'image') {
              const imagem = await rodarFfmpegBuffer(midia.buffer, 'jpg', 'jpg', ['-vf', 'scale=iw/2:ih/2', '-q:v', '8', '-vframes', '1']);
              await sock.sendMessage(chatId, { image: imagem, caption: `🗜️ Comprimida: ${(midia.buffer.length / 1024).toFixed(0)} KB → ${(imagem.length / 1024).toFixed(0)} KB` }, { quoted: msg });
            } else {
              const video = await rodarFfmpegBuffer(midia.buffer, 'mp4', 'mp4', ['-vf', 'scale=640:-2', '-c:v', 'libx264', '-crf', '32', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '64k']);
              await sock.sendMessage(chatId, { video, mimetype: 'video/mp4', caption: `🗜️ Comprimido: ${(midia.buffer.length / 1048576).toFixed(1)} MB → ${(video.length / 1048576).toFixed(1)} MB` }, { quoted: msg });
            }
          } catch {
            await responder('⚠️ Não consegui comprimir essa mídia.');
          }
          return;
        }
      }

      // !roll / !waifu — sorteia uma waifu para a conversa (com cooldown).
      if (comando === 'roll' || comando === 'waifu') {
        const agora = Date.now();
        const ultimo = ultimoRoll.get(remetente) || 0;
        const faltaMs = COOLDOWN_ROLL_MS - (agora - ultimo);
        if (faltaMs > 0) {
          const faltaSeg = Math.ceil(faltaMs / 1000);
          await responder(`⏳ Calma, mortal! Espere ${faltaSeg}s para rolar de novo.`);
          return;
        }
        ultimoRoll.set(remetente, agora);

        const waifu = sortearWaifu();
        rollAtual.set(`${chatId}:${remetente}`, { waifu, reivindicadaPor: null });
        await responder(
          [
            '🎲 *Você rolou uma waifu!*',
            '',
            `${emojiRaridade(waifu.raridade)} *${waifu.nome}*`,
            `📺 Anime: ${waifu.anime}`,
            `✨ Raridade: ${waifu.raridade}`,
            '',
            'Digite !claim para reivindicar ela antes de outra pessoa!',
          ].join('\n'),
        );
        return;
      }

      // !claim — reivindica a waifu do último roll da conversa.
      if (comando === 'claim') {
        const atual = rollAtual.get(`${chatId}:${remetente}`);
        if (!atual) {
          await responder('🎲 Nenhuma waifu rolada aqui ainda. Use !roll primeiro.');
          return;
        }
        if (atual.reivindicadaPor) {
          await responder('😢 Essa waifu já foi reivindicada. Use !roll para sortear outra. Hehe~');
          return;
        }
        atual.reivindicadaPor = remetente;
        const minhas = colecao.get(remetente) || [];
        minhas.push(atual.waifu);
        colecao.set(remetente, minhas);
        salvarWaifus(); // a coleção fica salva e sobrevive a reinícios
        await responder(
          `🎉 Você reivindicou *${atual.waifu.nome}* (${atual.waifu.anime})!\n` +
            `Ela agora está na sua coleção. Veja com !perfil`,
        );
        return;
      }

      // !perfil — mostra as waifus reivindicadas pelo usuário.
      if (comando === 'perfil') {
        const minhas = colecao.get(remetente) || [];
        const nome = remetente.split('@')[0];
        if (minhas.length === 0) {
          await responder(
            `👤 Perfil de @${nome}\n\nVocê ainda não tem waifus. 👻\nUse !roll e depois !claim para começar sua coleção!`,
            { mentions: [remetente] },
          );
          return;
        }
        const lista = minhas
          .map((w, i) => `${i + 1}. ${emojiRaridade(w.raridade)} ${w.nome} — ${w.anime} (${w.raridade})`)
          .join('\n');
        await responder(`👤 Perfil de @${nome}\n📦 Coleção (${minhas.length}):\n\n${lista}`, { mentions: [remetente] });
        return;
      }

      // !waifus — lista todas as waifus disponíveis, por raridade.
      if (comando === 'waifus' || comando === 'lista') {
        const porRaridade = ['Lendária', 'Épica', 'Rara', 'Comum']
          .map((r) => {
            const lista = WAIFUS.filter((w) => w.raridade === r)
              .map((w) => `  ${emojiRaridade(r)} ${w.nome} — ${w.anime}`)
              .join('\n');
            return `${emojiRaridade(r)} *${r}:*\n${lista}`;
          })
          .join('\n\n');
        await responder(`🌸 *Waifus do Sants Bot* (${WAIFUS.length}):\n\n${porRaridade}\n\nUse !roll para sortear uma!`);
        return;
      }

      // !ranking — quem tem mais waifus (da coleção salva).
      if (comando === 'ranking' || comando === 'top') {
        const ranking = [...colecao.entries()]
          .map(([userId, lista]) => ({ userId, total: lista.length }))
          .sort((a, b) => b.total - a.total)
          .slice(0, 10);
        if (ranking.length === 0) {
          await responder('🏆 Ninguém tem waifu ainda. Use !roll e !claim para entrar no ranking!');
          return;
        }
        const lista = ranking
          .map((r, i) => `${i + 1}. @${r.userId.split('@')[0]} — ${r.total} waifu(s)`)
          .join('\n');
        await responder(`🏆 *Ranking de colecionadores:*\n\n${lista}`, { mentions: ranking.map((r) => r.userId) });
        return;
      }

      // !dado [lados] — rola um dado. Padrão: 6 lados.
      if (comando === 'dado') {
        if (!brincadeirasAtivas(chatId)) {
          await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
          return;
        }
        // parseInt aceitaria "6abc" como 6 — exige só dígitos.
        if (args[0] !== undefined && !/^\d+$/.test(args[0])) {
          await responder('🎲 Use: !dado [lados] — o número de lados precisa ser só dígitos. Ex.: !dado 20');
          return;
        }
        const lados = args[0] ? parseInt(args[0], 10) : NaN;
        const max = Number.isFinite(lados) && lados >= 2 && lados <= 100 ? lados : 6;
        const resultado = Math.floor(Math.random() * max) + 1;
        await responder(`🎲 Você rolou um dado de ${max} lados: *${resultado}*`);
        return;
      }

      // !ppt / !jokenpo <pedra|papel|tesoura> — rodada única contra a
      // Sants. !jokenpo sants abre partida até 3 vitórias, conversando:
      // durante a partida, mandar só pedra/papel/tesoura já joga.
      // Vitória em grupo conta ponto para o !rankjkp.
      if (comando === 'ppt' || comando === 'jokenpo') {
        const jogada = (args[0] || '').toLowerCase();
        const mapa = { pedra: 'pedra', p: 'pedra', papel: 'papel', pa: 'papel', tesoura: 'tesoura', t: 'tesoura' };
        const emoji = { pedra: '✊', papel: '✋', tesoura: '✌️' };
        const quem = quemNoJogo(remetente, souDono, souDonoOuSub, souIrmao);
        if (['sants', 'bot', 'ela', 'voce', 'você'].includes(jogada)) {
          jogosJokenpoSants.set(chatId, { jogador: remetente, pontosJogador: 0, pontosSants: 0, rodada: 0 });
          await responder(`👻✊✋✌️ *Jokenpô contra a Sants*\n\nPartida até *3 vitórias*, ${quem}! A lanterninha já tá aquecendo a mãozinha...\n\n_Manda só pedra, papel ou tesoura pra jogar. Pra desistir, escreve desistir._`, { mentions: [remetente] });
          return;
        }
        const partida = jogosJokenpoSants.get(chatId);
        if (jogada === 'desistir') {
          if (!partida || partida.jogador !== remetente) return;
          jogosJokenpoSants.delete(chatId);
          await responder(`👻 Fugiu da partida, ${quem}? Placar final: você ${partida.pontosJogador} x ${partida.pontosSants} Sants. Revanche: !jokenpo sants`, { mentions: [remetente] });
          return;
        }
        const voce = mapa[jogada];
        if (!voce) {
          await responder('✊✋✌️ Use: !jokenpo <pedra|papel|tesoura> ou !jokenpo sants pra partida até 3 vitórias 👻');
          return;
        }
        const opcoes = ['pedra', 'papel', 'tesoura'];
        const bot = opcoes[Math.floor(Math.random() * opcoes.length)];
        let venceu = false;
        let empatou = false;
        if (voce === bot) empatou = true;
        else if (
          (voce === 'pedra' && bot === 'tesoura') ||
          (voce === 'papel' && bot === 'pedra') ||
          (voce === 'tesoura' && bot === 'papel')
        ) venceu = true;
        if (partida && partida.jogador === remetente) {
          partida.rodada += 1;
          if (venceu) partida.pontosJogador += 1;
          else if (!empatou) partida.pontosSants += 1;
          const placar = `🏆 Você ${partida.pontosJogador} x ${partida.pontosSants} Sants`;
          if (partida.pontosJogador >= 3 || partida.pontosSants >= 3) {
            jogosJokenpoSants.delete(chatId);
            if (partida.pontosJogador >= 3) {
              const jogador = jogadorRpg(RPG, remetente);
              jogador.moedas += 100;
              jogador.xp += 30;
              salvarRpg(CAMINHO_RPG, RPG);
              if (ehGrupo(chatId)) {
                const cfgJkp = configGrupo(chatId);
                cfgJkp.jokenpo[remetente] = (cfgJkp.jokenpo[remetente] || 0) + 1;
                salvarConfigThrottled();
              }
              await responder(`👻✊✋✌️ Você: ${emoji[voce]} ${voce} | Sants: ${emoji[bot]} ${bot}\n\n🎉 *Você venceu a partida, ${quem}!* A fantasminha se rende... +100 moedas e +30 XP.\n${placar}`, { mentions: [remetente] });
            } else {
              await responder(`👻✊✋✌️ Você: ${emoji[voce]} ${voce} | Sants: ${emoji[bot]} ${bot}\n\n😈 *A Sants venceu a partida, ${quem}!* A lanterninha não perdoa... revanche: !jokenpo sants\n${placar}`, { mentions: [remetente] });
            }
            return;
          }
          const comentario = empatou
            ? [`Empatamos, ${quem}! A lanterninha leu sua mente 👻`, `Igualzinho, ${quem}... de novo!`][Math.floor(Math.random() * 2)]
            : venceu
              ? [`Ai, essa doeu, ${quem} 🫣`, `Você ganhou essa rodada, ${quem}... mas a partida não acabou!`, `Hmm, bem jogado, ${quem}!`][Math.floor(Math.random() * 3)]
              : [`Ganhei essa, ${quem}! A fantasminha tá afiada 👻`, `Essa foi minha, ${quem}... tenta de novo`, `A lanterninha viu sua jogada, ${quem} 😏`][Math.floor(Math.random() * 3)];
          await responder(`👻 Rodada ${partida.rodada}: você ${emoji[voce]} ${voce} | Sants ${emoji[bot]} ${bot}\n${comentario}\n${placar}\n_Manda pedra, papel ou tesoura pra próxima!_`, { mentions: [remetente] });
          return;
        }
        let resultado;
        if (empatou) resultado = '🤝 Empate!';
        else if (venceu) resultado = '🎉 Você ganhou! A Sants deixa você ganhar dessa vez. Hehe~ 👻';
        else resultado = '😈 Eu ganhei! Melhor sorte na próxima, mortal!';
        if (venceu && ehGrupo(chatId)) {
          const cfgJkp = configGrupo(chatId);
          cfgJkp.jokenpo[remetente] = (cfgJkp.jokenpo[remetente] || 0) + 1;
          salvarConfigThrottled();
        }
        await responder(`Você: ${emoji[voce]} ${voce}\nEu: ${emoji[bot]} ${bot}\n\n${resultado}`);
        return;
      }

      // !quiz — pergunta de anime. Sem argumento: nova pergunta.
      // Com letra (a/b/c/d): responde a pergunta ativa.
      if (comando === 'quiz') {
        if (!brincadeirasAtivas(chatId)) {
          await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
          return;
        }
        const letra = (args[0] || '').toLowerCase();
        if (!letra) {
          // Não sobrescreve um quiz em andamento no mesmo chat.
          if (quizAtual.has(chatId)) {
            await responder('🧠 Já tem uma pergunta em andamento aqui! Responda com !quiz <a|b|c|d> antes de pedir outra.');
            return;
          }
          const q = QUIZ[Math.floor(Math.random() * QUIZ.length)];
          quizAtual.set(chatId, { ...q, participantes: [remetente] });
          const opcoes = q.opcoes.map((o, i) => `${'abcd'[i]}) ${o}`).join('\n');
          await responder(`🧠 *Quiz de anime!*\n\n${q.pergunta}\n\n${opcoes}\n\nResponda com: !quiz <a|b|c|d>`);
          return;
        }
        const atual = quizAtual.get(chatId);
        if (!atual) {
          await responder('🧠 Nenhuma pergunta ativa. Use !quiz para começar uma!');
          return;
        }
        const indice = 'abcd'.indexOf(letra);
        if (indice === -1) {
          await responder('🧠 Responda com uma letra: !quiz <a|b|c|d>');
          return;
        }
        const certa = 'abcd'[atual.correta];
        const acertou = indice === atual.correta;
        quizAtual.delete(chatId);
        const pontosCasalQuiz = acertou ? 8 : 5;
        const premiosCasal = premiarCasaisEntre([...(atual.participantes || []), remetente], pontosCasalQuiz, {
          jogos: 1,
          vitorias: acertou ? 1 : 0,
          interacoes: 1,
        });
        await responder(
          (acertou
            ? `✅ Acertou! A resposta era *${certa}) ${atual.opcoes[atual.correta]}*. Parabéns, mortal! 🎉`
            : `❌ Errou! A resposta certa era *${certa}) ${atual.opcoes[atual.correta]}*. Tente de novo com !quiz`)
          + textoBonusCasais(premiosCasal, pontosCasalQuiz),
        );
        return;
      }

      // !piada — conta uma piada aleatória.
      if (comando === 'piada') {
        if (!brincadeirasAtivas(chatId)) {
          await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
          return;
        }
        await responder(`😂 ${PIADAS[Math.floor(Math.random() * PIADAS.length)]}`);
        return;
      }

      // !ship @a @b — calcula a compatibilidade do casal.
      if (comando === 'ship') {
        if (!brincadeirasAtivas(chatId)) {
          await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
          return;
        }
        const marcadosShip = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        if (marcadosShip.length < 2) {
          await responder('💘 Use: !ship @pessoa1 @pessoa2');
          return;
        }
        const [shipA, shipB] = marcadosShip;
        if (!casalEntre(shipA, shipB)) {
          const parceiroA = parceiroDe(shipA);
          const parceiroB = parceiroDe(shipB);
          if (parceiroA && !mesmoJid(parceiroA, shipB)) {
            await alertarTraicao(sock, chatId, msg, shipA, shipB, 'fazer ship com');
            return;
          }
          if (parceiroB && !mesmoJid(parceiroB, shipA)) {
            await alertarTraicao(sock, chatId, msg, shipB, shipA, 'fazer ship com');
            return;
          }
        }
        let pctShip = Math.floor(Math.random() * 101);
        if (casalEntre(shipA, shipB)) {
          const relShip = RPG[shipA]?.relacionamento || RPG[shipB]?.relacionamento;
          const totalShip = totalPontosCasal(relShip);
          const diasShip = Math.max(0, Math.floor((Date.now() - (relShip?.desde || Date.now())) / 86400000));
          pctShip = Math.min(100, (relShip?.tipo === 'casamento' ? 85 : 75) + Math.min(10, Math.floor(totalShip / 30)) + Math.min(5, Math.floor(diasShip / 7)));
        }
        let bonusCasal = '';
        if (casalEntre(shipA, shipB) && podeInteragirCasal(shipA, shipB, 'ship', 10 * 60 * 1000)) {
          const total = premiarCasal(shipA, shipB, 3, { interacoes: 1 });
          bonusCasal = `\n💕 Casal de verdade: +3 pontos de casal (${total} no total)`;
        }
        await responder(
          `💘 *Ship:* @${shipA.split('@')[0]} + @${shipB.split('@')[0]}\n❤️ Compatibilidade: *${pctShip}%*\n${fraseShip(pctShip)}${bonusCasal}`,
          { mentions: [shipA, shipB] },
        );
        return;
      }

      // !moeda — cara ou coroa.
      if (comando === 'moeda') {
        if (!brincadeirasAtivas(chatId)) {
          await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
          return;
        }
        await responder(Math.random() < 0.5 ? '🪙 Deu *cara*!' : '🪙 Deu *coroa*!');
        return;
      }

      // !roleta — sorteia um membro do grupo.
      if (comando === 'roleta') {
        if (!brincadeirasAtivas(chatId)) {
          await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
          return;
        }
        if (!ehGrupo(chatId)) {
          await responder('🎡 A roleta só funciona em grupo.');
          return;
        }
        const participantesRoleta = await participantesDoGrupo(sock, chatId);
        const idsRoleta = participantesRoleta.map((p) => p.id).filter((id) => id !== sock.user?.id);
        if (idsRoleta.length === 0) {
          await responder('🎡 Não achei ninguém no grupo para sortear.');
          return;
        }
        const sorteado = idsRoleta[Math.floor(Math.random() * idsRoleta.length)];
        await responder(`🎡 A roleta parou em @${sorteado.split('@')[0]}!`, { mentions: [sorteado] });
        return;
      }

      // !rankjkp — ranking do jokenpô (vitórias no grupo).
      if (comando === 'rankjkp') {
        if (!brincadeirasAtivas(chatId)) {
          await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
          return;
        }
        if (!ehGrupo(chatId)) {
          await responder('🏆 O ranking do jokenpô só funciona em grupo.');
          return;
        }
        const placar = Object.entries(configGrupo(chatId).jokenpo || {})
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5);
        if (placar.length === 0) {
          await responder('🏆 Ninguém venceu no jokenpô ainda. Jogue com !jokenpo <pedra|papel|tesoura>!');
          return;
        }
        const linhas = placar.map(([id, v], i) => `${i + 1}º @${id.split('@')[0]} — ${v} ${v === 1 ? 'vitória' : 'vitórias'}`);
        await responder(`🏆 *Ranking do Jokenpô:*\n${linhas.join('\n')}`, { mentions: placar.map(([id]) => id) });
        return;
      }

      // Medidores (!gay, !feio, !lindo...): porcentagem aleatória.
      // Uso: !<medidor> [@pessoa] — sem marcação, mede quem mandou.
      if (MEDIDORES[comando]) {
        if (!brincadeirasAtivas(chatId)) {
          await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
          return;
        }
        const alvoMedidor = extrairAlvo(msg, partes) || remetente;
        const pctMedidor = Math.floor(Math.random() * 101);
        const textoMedidor = `📊 *Medidor ${MEDIDORES[comando]}:* @${alvoMedidor.split('@')[0]} — *${pctMedidor}%*`;
        ultimoMedidor.set(chatId, { nome: MEDIDORES[comando], pct: pctMedidor, alvo: alvoMedidor, quando: Date.now() });
        // Todos os medidores vão com GIF junto da porcentagem.
        {
          const gif = await buscarGifAcao(comando);
          if (gif) {
            try {
              await sock.sendMessage(chatId, { video: gif.video, gifPlayback: true, jpegThumbnail: gif.thumb || undefined, caption: textoMedidor, mentions: [alvoMedidor] }, { quoted: msg });
              return;
            } catch {}
          }
        }
        await responder(textoMedidor, { mentions: [alvoMedidor] });
        return;
      }

      // Ações com membros (!tapa, !beijo, !abracar...): @a <verbo> @b.
      if (ACOES[comando]) {
        if (!brincadeirasAtivas(chatId)) {
          await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
          return;
        }
        const alvoAcao = extrairAlvo(msg, partes);
        if (!alvoAcao) {
          await responder(`💘 Use: !${comando} @pessoa`);
          return;
        }
        if (alvoAcao === remetente) {
          await responder('😅 Você não pode fazer isso em si mesmo, mortal!');
          return;
        }
        const pontosAcaoCasal = {
          beijo: 5, abracar: 4, carinho: 3, cafune: 3, dancar: 4,
          piscada: 2, tapa: 1, beliscar: 1, cutucar: 1, comer: 3,
          esfregar: 6, foda: 8, foda2: 8, foda3: 8, morder: 2,
          aplaudir: 1, acenar: 1, tomate: 1, ovo: 1,
        }[comando] || 1;
        const acoesRomanticas = ['beijo', 'abracar', 'carinho', 'cafune', 'dancar', 'esfregar', 'foda', 'foda2', 'foda3'];
        const ehCasalAcao = !!casalEntre(remetente, alvoAcao);
        if (!ehCasalAcao && acoesRomanticas.includes(comando) && parceiroDe(remetente)) {
          await alertarTraicao(sock, chatId, msg, remetente, alvoAcao, `usar !${comando} em`);
          return;
        }
        let bonusCasal = '';
        if (ehCasalAcao && podeInteragirCasal(remetente, alvoAcao, `acao:${comando}`, 5 * 60 * 1000)) {
          const total = premiarCasal(remetente, alvoAcao, pontosAcaoCasal, { interacoes: 1 });
          bonusCasal = `\n💕 +${pontosAcaoCasal} pontos de casal (${total} no total)`;
        }
        const textoAcao = `💘 @${remetente.split('@')[0]} ${ACOES[comando]} @${alvoAcao.split('@')[0]}${bonusCasal}`;
        // Ação com GIF de anime (quando a API tem um para ela).
        const gif = await buscarGifAcao(comando);
        if (gif) {
          try {
            await sock.sendMessage(chatId, { video: gif.video, gifPlayback: true, jpegThumbnail: gif.thumb || undefined, caption: textoAcao, mentions: [remetente, alvoAcao] }, { quoted: msg });
            return;
          } catch {}
        }
        await responder(textoAcao, { mentions: [remetente, alvoAcao] });
        return;
      }

      // Rankings Top 5 (!rankgay, !rankcorno...): 5 membros aleatórios.
      if (RANKS[comando]) {
        if (!brincadeirasAtivas(chatId)) {
          await responder('🎲 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com !brincadeiras on.');
          return;
        }
        if (!ehGrupo(chatId)) {
          await responder('🏆 Os rankings só funcionam em grupo.');
          return;
        }
        const participantesRank = await participantesDoGrupo(sock, chatId);
        const idsRank = participantesRank.map((p) => p.id).filter((id) => id !== sock.user?.id);
        if (idsRank.length < 2) {
          await responder('🏆 Precisa de pelo menos 2 pessoas no grupo para o ranking.');
          return;
        }
        const top = [...idsRank].sort(() => Math.random() - 0.5).slice(0, 5);
        const linhasRank = top.map((id, i) => `${i + 1}º @${id.split('@')[0]} — ${Math.floor(Math.random() * 101)}%`);
        await responder(`🏆 *Top 5 ${RANKS[comando]}:*\n${linhasRank.join('\n')}`, { mentions: top });
        return;
      }

      // Comando criado com IA (!criarcomando): a IA responde seguindo a
      // instrução guardada. Não é código livre rodando no aparelho.
      if (CONFIG.comandosIA && CONFIG.comandosIA[comando]
        && !(souIrmao && deveIgnorarMensagemIrmao(chatId, timestampMensagemMs(msg)))) {
        const personalizado = CONFIG.comandosIA[comando];
        if (!iaConfigurada()) {
          await responder('👻 Esse comando usa minha IA, mas ela ainda não foi ligada pelo mestre.');
          return;
        }
        try {
          const resposta = await responderComIA({
            texto: `Execute o comando personalizado "${comando}". Instrução do comando: ${personalizado.instrucao}. Argumentos que a pessoa escreveu: ${args.join(' ') || '(nenhum)'}. Responda só com o resultado do comando, no seu jeitinho de Sants, sem explicar a instrução.`,
            nome: String(msg.pushName || '').trim().slice(0, 40),
            papel: souDono ? 'dono' : souDonoOuSub ? 'subdona' : souIrmao ? 'irmao' : 'membro',
            prefixo: PREFIXO,
            ehGrupo: ehGrupo(chatId),
            nomeSubdona: CONFIG.nomeSubdona || '',
          });
          const querMarcarTodos = ehGrupo(chatId) && /marca(r)? (todo mundo|todos|o grupo)|marcando (todo mundo|todos)/i.test(personalizado.instrucao);
          const textoLimpo = resposta.texto.replace(/@(everyone|todos|all)\b/gi, '').replace(/\n{3,}/g, '\n\n').trim();
          if (querMarcarTodos) {
            const participantes = await participantesDoGrupo(sock, chatId);
            const ids = participantes.map((pt) => pt.id).filter((id) => id && id !== sock.user?.id);
            await responder(textoLimpo, { mentions: ids });
          } else {
            await responder(textoLimpo);
          }
        } catch (erro) {
          console.error('Erro no comando personalizado:', erro.message);
          await responder('👻 Minha cabecinha travou nesse comando. Tenta de novo daqui a pouquinho?');
        }
        return;
      }

      // !todos / !tagall / !marcar — marca todo mundo do grupo (só admins).
      if (comando === 'todos' || comando === 'tagall' || comando === 'totag' || comando === 'marcar') {
        if (!ehGrupo(chatId)) {
          await responder('👥 O !todos só funciona em grupo.');
          return;
        }
        const participantes = await participantesDoGrupo(sock, chatId);
        if (!ehAdminOuDono(participantes)) {
          await responder('🛡️ Só admins do grupo podem usar o !todos.');
          return;
        }
        // !marcar @pessoa marca só aquela pessoa; sem marcação, marca todo mundo.
        if (comando === 'marcar') {
          const alvoMarcar = extrairAlvo(msg, partes);
          if (alvoMarcar) {
            await responder(`👉 @${alvoMarcar.split('@')[0]}`, { mentions: [alvoMarcar] });
            return;
          }
        }
        const ids = participantes.map((p) => p.id);
        const textoTodos = args.join(' ') || 'Atenção, pessoal!';
        const mencoes = ids.map((id) => `@${id.split('@')[0]}`).join(' ');
        await sock.sendMessage(chatId, { text: `📢 ${textoTodos}\n\n${mencoes}`, mentions: ids }, { quoted: msg });
        return;
      }

      // !regras — mostra as regras do grupo.
      if (comando === 'regras') {
        await responder(`📜 *Regras do grupo:*\n\n${REGRAS_DO_GRUPO.join('\n')}`);
        return;
      }

      if (comando === 'donogrupo' || comando === 'setdonogrupo') {
        if (!ehGrupo(chatId)) { await responder('👑 Isso só vale em grupo.'); return; }
        if (!souDonoOuSub) { await responder('🛡️ Só meu mestre pode dizer quem é o dono do grupo.'); return; }
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) { await responder('👑 Marca a pessoa: sants esse é o dono do grupo @pessoa'); return; }
        configGrupo(chatId).donoGrupo = alvo;
        configGrupo(chatId).donoGrupoGenero = /\bdona\b/i.test(texto || '') ? 'f' : 'm';
        salvarConfig();
        const fem = configGrupo(chatId).donoGrupoGenero === 'f';
        const frases = fem ? [
          `👑 Entendido, mestre! @${alvo.split('@')[0]} é a chefona daqui. Ninguém mexe com ela! 👻`,
          `🛡️ Anotado, mestre! @${alvo.split('@')[0]} manda neste grupo e está sob minha proteção.`,
          `👻 Pode deixar, mestre! @${alvo.split('@')[0]} é a dona do grupo, intocável.`,
        ] : [
          `👑 Entendido, mestre! @${alvo.split('@')[0]} é o chefão daqui. Ninguém mexe com ele! 👻`,
          `🛡️ Anotado, mestre! @${alvo.split('@')[0]} manda neste grupo e está sob minha proteção.`,
          `👻 Pode deixar, mestre! @${alvo.split('@')[0]} é o dono do grupo, intocável.`,
        ];
        await responder(frases[Math.floor(Math.random() * frases.length)], { mentions: [alvo] });
        return;
      }

      if (comando === 'bam') {
        const alvoBam = extrairAlvo(msg, partes);
        if (!alvoBam) { await responder('🔨 Use: !bam @pessoa'); return; }
        try { const figBan = await obterFigBan(); if (figBan) await sock.sendMessage(chatId, { sticker: figBan }, { quoted: msg }); } catch {}
        await responder(textoBanido(alvoBam), { mentions: [alvoBam] });
        await new Promise((r)=>setTimeout(r,10000));
        await responder(`👻 KKKKKK respira, @${alvoBam.split('@')[0]}! Foi só um sustinho da fantasminha... o ban de verdade eu guardo pra depois! 😈🏮`, { mentions: [alvoBam] });
        return;
      }
      // !kick — remove alguém do grupo (só admins, só em grupo).
      if (comando === 'kick' || comando === 'banir' || comando === 'remover') {
        if (!ehGrupo(chatId)) {
          await responder('🛡️ O !kick só funciona em grupo.');
          return;
        }
        const participantes = await participantesDoGrupo(sock, chatId);
        if (!ehAdminOuDono(participantes)) {
          await responder('🛡️ Só admins do grupo podem usar o !kick.');
          return;
        }
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) {
          await responder('🛡️ Use: !kick @pessoa  (ou responda a mensagem dela com !kick)');
          return;
        }
        if (alvo === remetente) {
          await responder('😅 Você não pode se dar kick, mortal!');
          return;
        }
        if (alvo === sock.user?.id) {
          await responder('😅 Não posso dar kick em mim mesmo, mortal!');
          return;
        }
        if (ehDonoDoGrupo(chatId, alvo) && !souDono) { await responder(fraseDonoGrupo(chatId), { mentions: [alvo] }); return; }
        const protegido = await motivoProtegido(sock, alvo);
        if (protegido === 'dono') {
          await responder('👑 Não vou banir meu mestre!');
          return;
        }
        if (protegido === 'subdona') {
          await responder('🤝 Não vou banir uma subdona do bot!');
          return;
        }
        if (ehHerdeiro(alvo) && !souDonoOuSub) { await responder('🏮 Não vou banir um Herdeiro da Lanterna, filho do dono!', { mentions: [alvo] }); return; }
        try {
          await sock.groupParticipantsUpdate(chatId, [alvo], 'remove');
          // Figurinha de banido junto com a expulsão — se falhar, o
          // texto abaixo ainda é enviado, o ban não depende da figurinha.
          try {
            const figBan = await obterFigBan();
            if (figBan) await sock.sendMessage(chatId, { sticker: figBan }, { quoted: msg });
          } catch {}
          await responder(comandoNaturalSants ? `${fraseNatural('remover')}\n${textoBanido(alvo)}` : textoBanido(alvo), { mentions: [alvo] });
          if (configGrupo(chatId).blacklist.includes(alvo)) {
            await responder(`🚫 @${alvo.split('@')[0]} já está na lista negra. Se entrar de novo, eu expulso automaticamente! 👻`, { mentions: [alvo] });
          } else {
            perguntaBlacklist.set(chatId, { alvo, quando: Date.now() });
            await responder(`👻 ${souDono ? 'Mestre' : `@${remetente.split('@')[0]}`}, quer que eu coloque @${alvo.split('@')[0]} na lista negra? Se entrar de novo, eu expulso automaticamente.\nResponda *sim* ou *não* aqui no grupo.`, { mentions: [alvo, remetente] });
          }
        } catch {
          await responder('⚠️ Não consegui remover. O bot também precisa ser admin do grupo.');
        }
        return;
      }

      // !setfigban — registra outra figurinha como a fig de banir.
      // Responda uma figurinha com !setfigban (só dono/subdona).
      // Útil se o WhatsApp reencodar a fig BANIDO! e o hash mudar:
      // aí é só mandar a fig salva e registrar ela com este comando.
      if (comando === 'setfigban') {
        if (!souDonoOuSub) {
          await responder('🛡️ Só o dono (ou subdona) pode trocar a figurinha de banir.');
          return;
        }
        const citada = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const figCitada = citada?.stickerMessage;
        if (!figCitada || !figCitada.fileSha256) {
          await responder('🖼️ Responda uma figurinha com !setfigban para ela virar a fig de banir.');
          return;
        }
        const hash = figCitada.fileSha256 instanceof Uint8Array
          ? Buffer.from(figCitada.fileSha256).toString('base64')
          : String(figCitada.fileSha256);
        CONFIG.figBanHash = hash;
        hashFigBanCache = null;
        if (salvarConfig()) {
          await responder('✅ Figurinha de banir trocada! Agora é só responder a mensagem de alguém com ela para banir.');
        } else {
          await responder('⚠️ Não consegui salvar. Tenta de novo.');
        }
        return;
      }

      // !delfigban — remove a figurinha de banir personalizada e volta
      // para a fig BANIDO! original (só dono/subdona).
      if (comando === 'delfigban') {
        if (!souDonoOuSub) {
          await responder('🛡️ Só o dono (ou subdona) pode remover a figurinha de banir.');
          return;
        }
        if (!CONFIG.figBanHash) {
          await responder('🖼️ Não tem figurinha personalizada — já está usando a fig BANIDO! original.');
          return;
        }
        CONFIG.figBanHash = null;
        hashFigBanCache = null;
        if (salvarConfig()) {
          await responder('✅ Figurinha de banir removida! Voltou a fig BANIDO! original.');
        } else {
          await responder('⚠️ Não consegui salvar. Tenta de novo.');
        }
        return;
      }

      // !setgif <ação> — troca o GIF de uma ação (responda um GIF/vídeo).
      // Ex.: responda um vídeo com !setgif beijo. Só dono/subdona.
      if (comando === 'setgif' || comando === 'delgif' || comando === 'listagifs') {
        if (!souDonoOuSub) {
          await responder('🎞️ Só o dono ou a subdona podem trocar os GIFs das ações.');
          return;
        }
        if (comando === 'listagifs') {
          let personalizados = [];
          try {
            personalizados = fs.readdirSync(PASTA_GIF_CUSTOM)
              .filter((f) => f.endsWith('.mp4'))
              .map((f) => f.replace(/\.mp4$/, ''));
          } catch {}
          await responder(personalizados.length
            ? `🎞️ *GIFs personalizados:* ${personalizados.join(', ')}\nRemova com !delgif <ação>.`
            : '🎞️ Nenhum GIF personalizado ainda. Responda um GIF/vídeo com !setgif <ação> (ex.: !setgif beijo).');
          return;
        }
        const acaoGif = String(args[0] || '').toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (!GIF_ACAO[acaoGif]) {
          await responder(`🎞️ Ação não encontrada. Ações com GIF: ${Object.keys(GIF_ACAO).join(', ')}.`);
          return;
        }
        if (comando === 'delgif') {
          let removeu = false;
          for (const ext of ['mp4', 'jpg']) {
            try { fs.unlinkSync(path.join(PASTA_GIF_CUSTOM, `${acaoGif}.${ext}`)); removeu = true; } catch {}
          }
          await responder(removeu
            ? `🎞️ GIF personalizado do !${acaoGif} removido. Voltou o GIF padrão.`
            : `🎞️ O !${acaoGif} não tem GIF personalizado.`);
          return;
        }
        const citadaGif = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const conteudoGif = citadaGif || msg.message;
        const tipoGif = ['video', 'image', 'sticker', 'document'].find((t) => conteudoGif?.[`${t}Message`]);
        if (!tipoGif) {
          await responder(`🎞️ Responda um GIF ou vídeo curto com !setgif ${acaoGif} para ele virar o GIF do comando.`);
          return;
        }
        try {
          const mensagemGif = citadaGif ? { key: msg.key, message: citadaGif } : msg;
          const bufferGif = await downloadMediaMessage(mensagemGif, 'buffer', {});
          if (!bufferGif?.length || bufferGif.length > 16 * 1024 * 1024) {
            await responder('🎞️ Esse arquivo é grande demais (máx. 16 MB).');
            return;
          }
          fs.mkdirSync(PASTA_GIF_CUSTOM, { recursive: true });
          const sufixoGif = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
          const tmpInGif = path.join(__dirname, `.setgif-${sufixoGif}.bin`);
          const tmpOutGif = path.join(PASTA_GIF_CUSTOM, `${acaoGif}.mp4`);
          const tmpThumbGif = path.join(PASTA_GIF_CUSTOM, `${acaoGif}.jpg`);
          fs.writeFileSync(tmpInGif, bufferGif);
          try {
            await execFileAsync('ffmpeg', [
              '-y', '-i', tmpInGif, '-t', '10',
              '-movflags', 'faststart', '-pix_fmt', 'yuv420p',
              '-vf', 'fps=20,scale=480:-2:flags=lanczos,scale=trunc(iw/2)*2:trunc(ih/2)*2',
              '-an', tmpOutGif,
            ], { timeout: 60000 });
            await execFileAsync('ffmpeg', ['-y', '-i', tmpOutGif, '-vframes', '1', '-q:v', '5', tmpThumbGif]).catch(() => {});
          } finally {
            try { fs.unlinkSync(tmpInGif); } catch {}
          }
          await responder(`🎞️ Pronto! Agora o !${acaoGif} usa o seu GIF. Para voltar ao padrão: !delgif ${acaoGif}.`);
        } catch {
          await responder('🎞️ Não consegui usar esse arquivo como GIF. Manda um GIF ou vídeo curto válido.');
        }
        return;
      }

      // ---- Proteções do grupo (liga/desliga, só admins) ----
      if (comando === 'antilink') {
        if (!(await exigeAdminGrupo())) return;
        await toggleGrupo('antilink', 'Anti-link', 'antilink');
        return;
      }
      if (comando === 'antipay') {
        if (!(await exigeAdminGrupo())) return;
        await toggleGrupo('antipay', 'Anti-pay (mensagem de pagamento)', 'antipay');
        return;
      }
      if (comando === 'antifantasma') {
        if (!(await exigeAdminGrupo())) return;
        await toggleGrupo('antifantasma', 'Anti-fantasma (mensagem invisível)', 'antifantasma');
        return;
      }
      if (comando === 'xingamentos' || comando === 'antipalavrao') {
        if (!(await exigeAdminGrupo())) return;
        await toggleGrupo('antipalavrao', 'Anti-palavrão', comando);
        return;
      }
      const antiExtrasComandos = {
        antilink2: ['antilink2', 'Anti-link 2'],
        antilinkgp: ['antilinkgp', 'Anti-link GP'],
        antifake: ['antifake', 'Anti-fake'],
        anticatalogo: ['anticatalogo', 'Anti-catálogo'],
        antiloc: ['antiloc', 'Anti-localização'],
      };
      if (antiExtrasComandos[comando]) {
        if (!(await exigeAdminGrupo())) return;
        const [chaveAntiExtra, nomeAntiExtra] = antiExtrasComandos[comando];
        await toggleGrupo(chaveAntiExtra, nomeAntiExtra, comando);
        return;
      }
      if (comando === 'limitecaracteres' || comando === 'limitechars') {
        if (!(await exigeAdminGrupo())) return;
        const cfgLimite = configGrupo(chatId);
        const vLimite = (args[0] || '').toLowerCase();
        if (vLimite === 'off' || vLimite === '0' || vLimite === 'desligar') {
          cfgLimite.limiteCaracteres = 0;
          salvarConfig();
          await responder('❌ Limite de caracteres desativado neste grupo.');
        } else if (vLimite === 'on' || vLimite === 'ligar' || vLimite === 'ativar') {
          if (!cfgLimite.limiteCaracteres) cfgLimite.limiteCaracteres = 500;
          salvarConfig();
          await responder(`✅ Limite de caracteres ativado: ${cfgLimite.limiteCaracteres} caracteres. Quem passar é expulso.`);
        } else if (/^\d+$/.test(vLimite)) {
          const nLimite = parseInt(vLimite, 10);
          if (nLimite < 50 || nLimite > 10000) {
            await responder('✂️ Use um limite entre 50 e 10000. Ex.: !limitecaracteres 500');
          } else {
            cfgLimite.limiteCaracteres = nLimite;
            salvarConfig();
            await responder(`✅ Limite de caracteres: ${nLimite}. Quem passar é expulso.`);
          }
        } else {
          await responder(cfgLimite.limiteCaracteres
            ? `✅ Limite de caracteres: ${cfgLimite.limiteCaracteres}. Use !limitecaracteres <número> ou off.`
            : '❌ Limite de caracteres desativado. Use !limitecaracteres on ou !limitecaracteres 500.');
        }
        return;
      }
      if (comando === 'autofigu') {
        if (!(await exigeAdminGrupo())) return;
        await toggleGrupo('autofigu', 'Autofigu', 'autofigu');
        return;
      }
      if (comando === 'welcome') {
        if (!(await exigeAdminGrupo())) return;
        await toggleGrupo('welcome', 'Boas-vindas', 'welcome');
        return;
      }
      if (comando === 'despedida' || comando === 'saida' || comando === 'bye') {
        if (!(await exigeAdminGrupo())) return;
        await toggleGrupo('despedida', 'Despedida (saiu do grupo)', 'despedida');
        return;
      }
      if (comando === 'antidelete') {
        if (!(await exigeAdminGrupo())) return;
        await toggleGrupo('antidelete', 'Anti-delete', 'antidelete');
        return;
      }
      if (comando === 'antispam') {
        if (!(await exigeAdminGrupo())) return;
        await toggleGrupo('antispam', 'Anti-spam', 'antispam');
        return;
      }
      if (comando === 'antitrava') {
        if (!(await exigeAdminGrupo())) return;
        await toggleGrupo('antitrava', 'Anti-trava', 'antitrava');
        return;
      }
      // Anti-mídia (liga/desliga, só admins): quem mandar o tipo
      // proibido é expulso do grupo.
      const antiMidiaComandos = {
        antivideo: ['antivideo', 'Anti-vídeo'],
        antiimg: ['antiimg', 'Anti-imagem'],
        antiimagem: ['antiimg', 'Anti-imagem'],
        antiaudio: ['antiaudio', 'Anti-áudio'],
        antidoc: ['antidoc', 'Anti-documento'],
        antictt: ['antictt', 'Anti-contato'],
        anticontato: ['antictt', 'Anti-contato'],
        antisticker: ['antisticker', 'Anti-figurinha'],
        antifigurinha: ['antisticker', 'Anti-figurinha'],
      };
      if (antiMidiaComandos[comando]) {
        if (!(await exigeAdminGrupo())) return;
        const [chaveAntiMidia, nomeAntiMidia] = antiMidiaComandos[comando];
        await toggleGrupo(chaveAntiMidia, nomeAntiMidia, comando);
        return;
      }

      // !criarcomando nome | o que ele faz — cria comando com IA (dono/subdona).
      // !delcomando nome / !listacomandos — gerencia os comandos criados.
      if (comando === 'criarcomando' || comando === 'delcomando' || comando === 'listacomandos') {
        if (!souDonoOuSub) {
          await responder('🛡️ Só o dono e as subdonas podem criar comandos com IA.');
          return;
        }
        if (!CONFIG.comandosIA || typeof CONFIG.comandosIA !== 'object') CONFIG.comandosIA = {};
        if (comando === 'listacomandos') {
          const itens = Object.entries(CONFIG.comandosIA);
          await responder(itens.length
            ? `🤖 *Comandos criados com IA (${itens.length}):*\n${itens.map(([n, c]) => `• !${n} — ${c.instrucao}`).join('\n')}`
            : '🤖 Nenhum comando criado ainda. Crie com !criarcomando nome | o que ele faz');
          return;
        }
        if (comando === 'delcomando') {
          const nomeDel = (args[0] || '').toLowerCase();
          if (!nomeDel || !(nomeDel in CONFIG.comandosIA)) {
            await responder('🤖 Não achei esse comando. Veja com !listacomandos');
            return;
          }
          delete CONFIG.comandosIA[nomeDel];
          salvarConfig();
          await responder(`✅ Comando !${nomeDel} apagado.`);
          return;
        }
        const [nomeBruto, ...restoInstrucao] = args.join(' ').split('|');
        const nomeNovo = (nomeBruto || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const instrucao = restoInstrucao.join('|').trim().slice(0, 500);
        if (!/^[a-z0-9-]{2,30}$/.test(nomeNovo) || !instrucao) {
          await responder('🤖 Use: !criarcomando nome | o que ele faz\nEx.: !criarcomando sorte | manda uma frase de sorte do dia');
          return;
        }
        const reservados = new Set(('criarcomando delcomando listacomandos menu menuadm menudono brincadeiras ia sants perguntar dono setdono addsubdono delsubdono subdonos setprefix bc transmitir reiniciar restart kick banir remover promover rebaixar seradm sermembro figurinha sticker play todos tagall marcar totag ping ajuda aluguel menualuguel download baixar tiktok insta instagram yt youtube roll claim perfil waifu waifus ranking antivideo antiimg antiimagem antiaudio antidoc antictt anticontato antisticker antifigurinha antilink2 antilinkgp antipalavrao antifake anticatalogo antiloc limitecaracteres limitechars antistatus presentes presente interagir pontoscasal bonuscasal statusrpg personagem classes classe profissoes profissao cacar atacar habilidade fugir curar missao resgatarmissao equipar equipamentos ranklevel rankrpg ranks evento eventos premiacao top3semana rankcasal rankmonstros rankmissoes rankvitorias gold saldogold dailygold lojagold comprargold trocargold vendergold transferirgold rankgold addgold removegold roubargold escudogold pescar minerar cassino roleta apostargold ganhargold menugold namorar aceitarnamoro recusarnamoro relacionamento casar aceitarcasamento recusarcasamento divorcio terminar presentear').split(' '));
        if (reservados.has(nomeNovo) || MEDIDORES[nomeNovo] || ACOES[nomeNovo] || RANKS[nomeNovo]) {
          await responder(`🤖 O nome !${nomeNovo} já é de um comando meu. Escolha outro nome.`);
          return;
        }
        CONFIG.comandosIA[nomeNovo] = { instrucao, criadoEm: Date.now() };
        salvarConfig();
        await responder(`✨ Comando criado com IA: !${nomeNovo}\nEle faz: ${instrucao}\nTesta aí: !${nomeNovo}`);
        return;
      }

      // !autoresposta add gatilho | resposta / lista / del gatilho
      if (comando === 'autoresposta') {
        if (!(await exigeAdminGrupo())) return;
        const cfg = configGrupo(chatId);
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'lista') {
          const itens = Object.entries(cfg.autorespostas || {});
          await responder(itens.length
            ? `🤖 *Auto-respostas (${itens.length}):*\n${itens.map(([g, r]) => `• "${g}" → ${r}`).join('\n')}`
            : '🤖 Nenhuma auto-resposta neste grupo. Crie com !autoresposta add gatilho | resposta');
          return;
        }
        if (sub === 'add') {
          const [gatilho, resposta] = args.slice(1).join(' ').split('|').map((t) => t.trim());
          if (!gatilho || !resposta) {
            await responder('🤖 Use: !autoresposta add gatilho | resposta\nEx.: !autoresposta add bom dia | Bom dia, grupo! 👻');
            return;
          }
          cfg.autorespostas[gatilho.toLowerCase()] = resposta;
          salvarConfig();
          await responder(`✅ Auto-resposta criada: quando falarem "${gatilho}", eu respondo.`);
          return;
        }
        if (sub === 'del' || sub === 'remover') {
          const gatilho = args.slice(1).join(' ').trim().toLowerCase();
          if (!gatilho || !(gatilho in cfg.autorespostas)) {
            await responder('🤖 Não achei essa auto-resposta. Veja com !autoresposta lista');
            return;
          }
          delete cfg.autorespostas[gatilho];
          salvarConfig();
          await responder('✅ Auto-resposta removida.');
          return;
        }
        await responder('🤖 Use: !autoresposta add gatilho | resposta, !autoresposta lista ou !autoresposta del gatilho');
        return;
      }

      // !setwelcome / !setdespedida — texto personalizado (use @user).
      if (comando === 'setwelcome' || comando === 'setdespedida') {
        if (!(await exigeAdminGrupo())) return;
        const textoNovo = args.join(' ').trim();
        const cfg = configGrupo(chatId);
        if (!textoNovo || textoNovo.toLowerCase() === 'off') {
          if (comando === 'setwelcome') cfg.welcomeTexto = null;
          else cfg.despedidaTexto = null;
          salvarConfig();
          await responder('✅ Texto personalizado removido. Voltou o padrão da Sants.');
          return;
        }
        if (comando === 'setwelcome') { cfg.welcomeTexto = textoNovo; cfg.welcome = true; }
        else { cfg.despedidaTexto = textoNovo; cfg.despedida = true; }
        salvarConfig();
        await responder('✅ Texto salvo! Use @user onde quer marcar a pessoa.');
        return;
      }

      // !enquete pergunta | opção 1 | opção 2
      if (comando === 'enquete') {
        const partesEnquete = args.join(' ').split('|').map((t) => t.trim()).filter(Boolean);
        if (partesEnquete.length < 3 || partesEnquete.length > 13) {
          await responder('📊 Use: !enquete pergunta | opção 1 | opção 2');
          return;
        }
        try {
          await sock.sendMessage(chatId, {
            poll: { name: partesEnquete[0], values: partesEnquete.slice(1), selectableCount: 1 },
          }, { quoted: msg });
        } catch {
          await responder('⚠️ Não consegui criar a enquete.');
        }
        return;
      }

      // !lembrete <minutos> <texto>
      if (comando === 'lembrete') {
        const minutos = Number(args[0]);
        const textoLembrete = args.slice(1).join(' ').trim();
        if (!Number.isFinite(minutos) || minutos < 1 || minutos > 10080 || !textoLembrete) {
          await responder('⏰ Use: !lembrete <minutos> <texto>\nEx.: !lembrete 30 beber água');
          return;
        }
        if (!Array.isArray(CONFIG.lembretes)) CONFIG.lembretes = [];
        CONFIG.lembretes.push({
          chatId, remetente, texto: textoLembrete,
          quando: Date.now() + minutos * 60000,
        });
        salvarConfig();
        agendarLembretes(sock);
        await responder(`⏰ Lembrete marcado para daqui a ${minutos} minuto(s).`);
        return;
      }

      // !cooldown <segundos> — intervalo entre comandos por pessoa.
      if (comando === 'cooldown') {
        if (!(await exigeAdminGrupo())) return;
        const seg = parseInt(args[0] || '', 10);
        if (Number.isNaN(seg) || seg < 0 || seg > 300) {
          await responder('⏱️ Use: !cooldown <segundos> (0 a 300). Ex.: !cooldown 5');
          return;
        }
        configGrupo(chatId).cooldownSeg = seg;
        salvarConfig();
        await responder(seg === 0 ? '⏱️ Cooldown desativado neste grupo.' : `⏱️ Cooldown de ${seg}s ativado neste grupo.`);
        return;
      }

      // !d / !deteccao — mostra as proteções ativas neste grupo.
      if (comando === 'd' || comando === 'deteccao' || comando === 'status') {
        if (!ehGrupo(chatId)) {
          await responder('🛡️ A detecção só existe em grupo.');
          return;
        }
        const g = configGrupo(chatId);
        const sim = (v) => (v ? '✅ ativado' : '❌ desativado');
        await responder(
          `🔍 *Status neste grupo — o que está ativo:*\n\n` +
            `🔗 Anti-link: ${sim(g.antilink)}\n` +
            `💸 Anti-pay: ${sim(g.antipay)}\n` +
            `👻 Anti-fantasma: ${sim(g.antifantasma)}\n` +
            `🤬 Anti-palavrão: ${sim(g.antipalavrao)}\n` +
            `🕵️ Anti-delete: ${sim(g.antidelete)}\n` +
            `🚫 Anti-spam: ${sim(g.antispam)}\n` +
            `🧱 Anti-trava: ${sim(g.antitrava)}\n` +
            `🛡️ Anti-roubo do grupo: ${sim(g.antiroubo)}\n` +
            `🎬 Anti-vídeo: ${sim(g.antivideo)}\n` +
            `🖼️ Anti-imagem: ${sim(g.antiimg)}\n` +
            `🎧 Anti-áudio: ${sim(g.antiaudio)}\n` +
            `📄 Anti-documento: ${sim(g.antidoc)}\n` +
            `👤 Anti-contato: ${sim(g.antictt)}\n` +
            `🏷️ Anti-figurinha: ${sim(g.antisticker)}\n` +
            `🔗 Anti-link 2: ${sim(g.antilink2)}\n` +
            `👥 Anti-link GP: ${sim(g.antilinkgp)}\n` +
            `🌎 Anti-fake: ${sim(g.antifake)}\n` +
            `🛍️ Anti-catálogo: ${sim(g.anticatalogo)}\n` +
            `📍 Anti-localização: ${sim(g.antiloc)}\n` +
            `✂️ Limite de caracteres: ${g.limiteCaracteres ? `✅ ${g.limiteCaracteres}` : '❌ desativado'}\n` +
            `📢 Anti-status: ${sim(g.antistatus)}\n` +
            `🖼️ Autofigu: ${sim(g.autofigu)}\n` +
            `👋 Boas-vindas: ${sim(g.welcome)}\n` +
            `👋 Despedida: ${sim(g.despedida)}\n` +
            `🎲 Brincadeiras: ${sim(g.brincadeiras)}\n` +
            `👻 Conversa com IA: ${sim(g.ia !== false)}\n` +
            `🏠 Aluguel: ${CONFIG.aluguelObrigatorio ? textoStatusAluguel(g.aluguel, { obrigatorio: true, prefixo: PREFIXO }).split('\n')[0] : 'modo desligado'}\n` +
            `👑 Modo só dono: ${sim(g.soDono)}\n` +
            `🛡️ Modo só adm: ${sim(g.soAdm)}\n` +
            `⏱️ Cooldown: ${g.cooldownSeg}s\n` +
            `🔇 Silenciados: ${g.mutes.length}\n` +
            `🚫 Blacklist: ${g.blacklist.length}`,
        );
        return;
      }

      // !grupo f/a — fechar/abrir grupo (alias do !fechargp/!abrirgp).
      if (comando === 'grupo') {
        if (!(await exigeAdminGrupo())) return;
        const modo = (args[0] || '').toLowerCase();
        try {
          if (modo === 'f' || modo === 'fechar' || modo === 'fechado') {
            await sock.groupSettingUpdate(chatId, 'announcement');
            await responder('🔒 Grupo fechado. Só admins podem falar agora.');
          } else if (modo === 'a' || modo === 'abrir' || modo === 'aberto') {
            await sock.groupSettingUpdate(chatId, 'not_announcement');
            await responder('🔓 Grupo aberto. Todo mundo pode falar agora.');
          } else {
            await responder('🔒 Use: !grupo f (fechar) ou !grupo a (abrir)');
          }
        } catch {
          await responder('⚠️ Não consegui mudar o grupo. O bot precisa ser admin.');
        }
        return;
      }

      // !rebaixar @pessoa — tira a administração de alguém (vira membro comum).
      if (comando === 'rebaixar' || comando === 'demote' || comando === 'sermembro' || comando === 'sermbro') {
        if (!(await exigeAdminGrupo())) return;
        const alvo = extrairAlvo(msg, partes) || (comando === 'sermembro' || comando === 'sermbro' ? remetente : null);
        if (alvo && ehDonoDoGrupo(chatId, alvo) && !souDono) { await responder(fraseDonoGrupo(chatId), { mentions: [alvo] }); return; }
        if (!alvo) {
          await responder('🛡️ Use: !rebaixar @pessoa');
          return;
        }
        try {
          await sock.groupParticipantsUpdate(chatId, [alvo], 'demote');
          await responder(comandoNaturalSants ? `${fraseNatural('rebaixar')} @${alvo.split('@')[0]} não é mais admin.` : `⬇️ @${alvo.split('@')[0]} não é mais admin.`, { mentions: [alvo] });
        } catch {
          await responder('⚠️ Não consegui rebaixar. O bot também precisa ser admin do grupo.');
        }
        return;
      }

      // !linkgp — gera o link de convite do grupo.
      if (comando === 'linkgp') {
        if (!(await exigeAdminGrupo())) return;
        try {
          const codigo = await sock.groupInviteCode(chatId);
          await responder(`🔗 Link do grupo:\nhttps://chat.whatsapp.com/${codigo}`);
        } catch {
          await responder('⚠️ Não consegui gerar o link do grupo.');
        }
        return;
      }

      // !mute / !unmute — silencia (apaga as mensagens) ou dessilencia.
      if (['mute','mutar','unmute','desmutar'].includes(comando)) {
        if (!(await exigeAdminGrupo())) return;
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) {
          await responder(`🔇 Use: !${comando} @pessoa`);
          return;
        }
        const g = configGrupo(chatId);
        if (comando === 'mute' || comando === 'mutar') {
          if (ehHerdeiro(alvo) && !souDonoOuSub) { await responder('🏮 Não vou mutar um Herdeiro da Lanterna, filho do dono!', { mentions: [alvo] }); return; }
          if (ehDonoDoGrupo(chatId, alvo) && !souDono) { await responder(fraseDonoGrupo(chatId), { mentions: [alvo] }); return; }
          const participantes = await participantesDoGrupo(sock, chatId);
          if (ehAdmin(participantes, alvo)) {
            await responder('🛡️ Não dá para silenciar um admin.');
            return;
          }
          if (!g.mutes.includes(alvo)) {
            g.mutes.push(alvo);
            salvarConfig();
          }
          await responder(`🔇 @${alvo.split('@')[0]} foi silenciado. As mensagens dele serão apagadas.`, { mentions: [alvo] });
        } else {
          g.mutes = g.mutes.filter((id) => id !== alvo);
          if (g.muteChato) delete g.muteChato[alvo];
          salvarConfig();
          await responder(`🔊 @${alvo.split('@')[0]} não está mais silenciado.`, { mentions: [alvo] });
        }
        return;
      }


      // Herdeiros da Lanterna: filhos do dono, imunes aos comandos de
      // punição — só dono/subdona estão acima deles.
      if (comando === 'addherdeiro' || comando === 'delherdeiro' || comando === 'herdeiros') {
        if (!souDonoOuSub) { await responder('👑 Só o dono e a subdona mexem nos Herdeiros da Lanterna.'); return; }
        if (!Array.isArray(CONFIG.herdeiros)) CONFIG.herdeiros = [];
        if (comando === 'herdeiros') {
          await responder(CONFIG.herdeiros.length
            ? `🏮 *Herdeiros da Lanterna (${CONFIG.herdeiros.length}):*\n${CONFIG.herdeiros.map((id) => `• @${id.split('@')[0]}`).join('\n')}`
            : '🏮 Nenhum Herdeiro da Lanterna ainda. Use !addherdeiro @pessoa', { mentions: CONFIG.herdeiros });
          return;
        }
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) { await responder(`🏮 Use: !${comando} @pessoa`); return; }
        if (comando === 'addherdeiro') {
          if (!CONFIG.herdeiros.includes(alvo)) CONFIG.herdeiros.push(alvo);
          salvarConfig();
          await responder(`🏮 @${alvo.split('@')[0]} agora é Herdeiro(a) da Lanterna, filho(a) do dono e imune às punições da Sants! 👻`, { mentions: [alvo] });
        } else {
          CONFIG.herdeiros = CONFIG.herdeiros.filter((id) => id !== alvo);
          salvarConfig();
          await responder(`🏮 @${alvo.split('@')[0]} não é mais Herdeiro(a) da Lanterna.`, { mentions: [alvo] });
        }
        return;
      }

      // !bloquear @pessoa / !desbloquear @pessoa / !listabloqueados
      // Bloqueia a pessoa de usar a Sants em qualquer grupo e no PV.
      if (comando === 'bloquear' || comando === 'desbloquear' || comando === 'listabloqueados') {
        if (!souDonoOuSub) {
          await responder('🛡️ Só o dono e as subdonas podem bloquear pessoas de usar a Sants.');
          return;
        }
        if (!Array.isArray(CONFIG.bloqueados)) CONFIG.bloqueados = [];
        if (comando === 'listabloqueados') {
          await responder(CONFIG.bloqueados.length
            ? `🚫 *Bloqueados de usar a Sants (${CONFIG.bloqueados.length}):*\n${CONFIG.bloqueados.map((id) => `• @${id.split('@')[0]}`).join('\n')}`
            : '🚫 Ninguém está bloqueado de usar a Sants.', { mentions: CONFIG.bloqueados });
          return;
        }
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) {
          await responder(`🚫 Use: !${comando} @pessoa (ou responda a mensagem dela)`);
          return;
        }
        if (comando === 'bloquear') {
          const protegido = await motivoProtegido(sock, alvo);
          if (protegido === 'dono') { await responder('👑 Não vou bloquear meu mestre!'); return; }
          if (protegido === 'subdona') { await responder('🤝 Não vou bloquear uma subdona!'); return; }
          if (!CONFIG.bloqueados.includes(alvo)) CONFIG.bloqueados.push(alvo);
          salvarConfig();
          await responder(`🚫 @${alvo.split('@')[0]} está bloqueado(a) de usar a Sants em qualquer grupo e no PV.`, { mentions: [alvo] });
        } else {
          CONFIG.bloqueados = CONFIG.bloqueados.filter((id) => id !== alvo);
          salvarConfig();
          await responder(`✅ @${alvo.split('@')[0]} foi desbloqueado(a) e pode usar a Sants de novo.`, { mentions: [alvo] });
        }
        return;
      }

      // !blacklist / !unblacklist — mensagens apagadas; quem entra é expulso.
      // !unblacklist sem alvo lista a blacklist numerada; aceita @pessoa,
      // número digitado (com ou sem formatação/DDI) ou o número da lista
      // (ex.: !unblacklist 2) — quem foi banido não dá pra marcar.
      if (comando === 'blacklist' || comando === 'unblacklist') {
        if (!(await exigeAdminGrupo())) return;
        const g = configGrupo(chatId);
        if (!Array.isArray(g.blacklist)) g.blacklist = [];
        if (comando === 'unblacklist') {
          const textoListaBl = () => g.blacklist.length
            ? `🚫 *Blacklist do grupo (${g.blacklist.length}):*\n${g.blacklist.map((id, i) => `${i + 1}. @${id.split('@')[0]}`).join('\n')}\n\nPra tirar: !unblacklist <número da lista> ou !unblacklist <telefone>`
            : '🚫 A blacklist deste grupo está vazia. 👻';
          // Variantes do mesmo telefone: com/sem DDI 55 e com/sem o 9.
          const variantesTel = (digitos) => {
            const vars = new Set([digitos]);
            if (digitos.length >= 12 && digitos.startsWith('55')) vars.add(digitos.slice(2));
            if (digitos.length === 10 || digitos.length === 11) vars.add(`55${digitos}`);
            for (const v of [...vars]) {
              if (v.length === 13 && v.startsWith('55') && v[4] === '9') vars.add(v.slice(0, 4) + v.slice(5));
              if (v.length === 11 && v[2] === '9') vars.add(v.slice(0, 2) + v.slice(3));
              if (v.length === 12 && v.startsWith('55')) vars.add(v.slice(0, 4) + '9' + v.slice(4));
              if (v.length === 10) vars.add(v.slice(0, 2) + '9' + v.slice(2));
            }
            return vars;
          };
          const acharNaBlacklist = async (digitos) => {
            const vars = variantesTel(digitos);
            for (const id of g.blacklist) {
              if (vars.has(id.split('@')[0].replace(/[^0-9]/g, ''))) return id;
              // Entrada guardada como LID: compara pelo telefone resolvido.
              const pn = await pnDeJid(sock, id);
              if (pn && vars.has(pn.split('@')[0].replace(/[^0-9]/g, ''))) return id;
            }
            return null;
          };
          const removerDaBlacklist = async (id) => {
            g.blacklist = g.blacklist.filter((x) => x !== id);
            salvarConfig();
            await sincronizarBlacklistLocal(sock, numeroRealSync(await pnDeJid(sock, id).catch(() => null), id), 'blacklist-remove').catch(() => {});
            await responder(`✅ @${id.split('@')[0]} saiu da blacklist.`, { mentions: [id] });
          };
          // @pessoa marcada ou mensagem citada: resolve LID -> telefone
          // pra casar com a entrada guardada, venha ela em LID ou PN.
          const removerPorJid = async (jid) => {
            const pn = await pnDeJid(sock, jid);
            const achado = (g.blacklist.includes(jid) ? jid : null)
              || await acharNaBlacklist((pn || jid).split('@')[0].replace(/[^0-9]/g, ''));
            if (!achado) {
              await responder(`🚫 @${jid.split('@')[0]} não está na blacklist deste grupo.`, { mentions: [jid] });
              return;
            }
            await removerDaBlacklist(achado);
          };
          const argBl = partes.slice(1).join(' ').trim();
          const digitosBl = argBl.replace(/[^0-9]/g, '');
          if (!argBl) {
            const alvoCitado = extrairAlvo(msg, partes);
            if (!alvoCitado) {
              await responder(textoListaBl(), { mentions: g.blacklist });
              return;
            }
            await removerPorJid(alvoCitado);
            return;
          }
          if (!argBl.startsWith('@') && digitosBl) {
            // Número curto = posição na lista; número longo = telefone/LID.
            if (digitosBl.length <= 3) {
              const pos = Number(digitosBl);
              if (pos >= 1 && pos <= g.blacklist.length) {
                await removerDaBlacklist(g.blacklist[pos - 1]);
              } else {
                await responder(`🚫 Não tem ninguém na posição ${pos} da blacklist.\n\n${textoListaBl()}`, { mentions: g.blacklist });
              }
              return;
            }
            const achado = await acharNaBlacklist(digitosBl);
            if (!achado) {
              await responder(`🚫 Não achei ${digitosBl} na blacklist deste grupo.\n\n${textoListaBl()}`, { mentions: g.blacklist });
              return;
            }
            await removerDaBlacklist(achado);
            return;
          }
          const alvo = extrairAlvo(msg, partes);
          if (!alvo) { await responder(textoListaBl(), { mentions: g.blacklist }); return; }
          await removerPorJid(alvo);
          return;
        }
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) {
          await responder(`🚫 Use: !${comando} @pessoa`);
          return;
        }
        if (ehDonoDoGrupo(chatId, alvo) && !souDono) { await responder(fraseDonoGrupo(chatId), { mentions: [alvo] }); return; }
        const participantes = await participantesDoGrupo(sock, chatId);
        if (ehAdmin(participantes, alvo)) {
          await responder('🛡️ Não dá para colocar um admin na blacklist.');
          return;
        }
        const protegidoBl = await motivoProtegido(sock, alvo);
        if (protegidoBl === 'dono') {
          await responder('👑 Não vou colocar meu mestre na blacklist!');
          return;
        }
        if (ehHerdeiro(alvo) && !souDonoOuSub) { await responder('🏮 Não vou colocar um Herdeiro da Lanterna na blacklist!', { mentions: [alvo] }); return; }
        if (protegidoBl === 'subdona') {
          await responder('🤝 Não vou colocar uma subdona na blacklist!');
          return;
        }
        if (!g.blacklist.includes(alvo)) {
          g.blacklist.push(alvo);
          salvarConfig();
        }
        await sincronizarBlacklistLocal(sock, numeroRealSync(await pnDeJid(sock, alvo).catch(() => null), alvo), 'blacklist-add').catch(() => {});
        await responder(`🚫 @${alvo.split('@')[0]} entrou para a blacklist.`, { mentions: [alvo] });
        return;
      }

      // !adverter @pessoa — advertência; 3 advertências = ban.
      if (comando === 'adverter' || comando === 'adv') {
        if (!(await exigeAdminGrupo())) return;
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) {
          await responder('⚠️ Use: !adv @pessoa');
          return;
        }
        if (alvo === remetente) {
          await responder('😅 Você não pode se advertir!');
          return;
        }
        if (ehDonoDoGrupo(chatId, alvo) && !souDono) { await responder(fraseDonoGrupo(chatId), { mentions: [alvo] }); return; }
        const protegidoAdv = await motivoProtegido(sock, alvo);
        if (protegidoAdv === 'dono') {
          await responder('👑 Não vou advertir meu mestre!');
          return;
        }
        if (ehHerdeiro(alvo) && !souDonoOuSub) { await responder('🏮 Não vou advertir um Herdeiro da Lanterna, filho do dono!', { mentions: [alvo] }); return; }
        if (protegidoAdv === 'subdona') {
          await responder('🤝 Não vou advertir uma subdona do bot!');
          return;
        }
        const g = configGrupo(chatId);
        const n = await registrarAdvertenciaCompartilhada(sock, g, alvo, await pnDeJid(sock, alvo).catch(() => null));
        salvarConfig();
        if (n >= 3) {
          delete g.advertencias[alvo];
          salvarConfig();
          try {
            await sock.groupParticipantsUpdate(chatId, [alvo], 'remove');
            await responder(textoBanido(alvo, '3 advertências'), { mentions: [alvo] });
          } catch {
            await responder('⚠️ Não consegui remover. O bot também precisa ser admin do grupo.');
          }
        } else {
          await responder(`⚠️ @${alvo.split('@')[0]} recebeu uma advertência (${n}/3).`, { mentions: [alvo] });
        }
        return;
      }

      // !deladv @pessoa — tira uma advertência da pessoa.
      // !advs [@pessoa] — vê quantas advertências a pessoa tem.
      if (comando === 'deladv' || comando === 'tiraradv' || comando === 'advs') {
        if (!(await exigeAdminGrupo())) return;
        const alvo = extrairAlvo(msg, partes) || (comando === 'advs' ? remetente : null);
        if (!alvo) {
          await responder('⚠️ Use: !deladv @pessoa');
          return;
        }
        const g = configGrupo(chatId);
        const numeroAdv = numeroRealSync(await pnDeJid(sock, alvo).catch(() => null), alvo);
        const atual = Math.max(g.advertencias[alvo] || 0, advertenciaCompartilhadaDe(numeroAdv));
        if (comando === 'advs') {
          await responder(`⚠️ @${alvo.split('@')[0]} tem ${atual}/3 advertência(s).`, { mentions: [alvo] });
          return;
        }
        if (!atual) {
          await responder(`⚠️ @${alvo.split('@')[0]} não tem advertências.`, { mentions: [alvo] });
          return;
        }
        if (atual <= 1) delete g.advertencias[alvo];
        else g.advertencias[alvo] = atual - 1;
        await definirAdvertenciaCompartilhada(sock, numeroAdv, Math.max(0, atual - 1)).catch(() => {});
        salvarConfig();
        await responder(`✅ Tirei uma advertência de @${alvo.split('@')[0]}. Agora: ${(g.advertencias[alvo] || 0)}/3.`, { mentions: [alvo] });
        return;
      }

      // !inativos [n] — lista quem falou menos de n vezes (sem n: nunca falou).
      if (comando === 'inativos') {
        if (!(await exigeAdminGrupo())) return;
        const limite = args[0] !== undefined ? parseInt(args[0], 10) : 1;
        if (Number.isNaN(limite) || limite < 0) {
          await responder('📉 Use: !inativos [n] — ex.: !inativos 5');
          return;
        }
        const participantes = await participantesDoGrupo(sock, chatId);
        const g = configGrupo(chatId);
        const lista = participantes
          .map((p) => p.id)
          .filter((id) => id !== sock.user?.id && (g.atividade[id] || 0) < limite);
        if (lista.length === 0) {
          await responder('📉 Ninguém com tão pouca atividade por aqui.');
          return;
        }
        const linhas = lista.map((id) => `• @${id.split('@')[0]} — ${g.atividade[id] || 0} mensagens`);
        await responder(`📉 *Inativos (menos de ${limite} ${limite === 1 ? 'mensagem' : 'mensagens'}):*\n${linhas.join('\n')}`, { mentions: lista });
        return;
      }

      // !tempo-pg fechar/abrir HH:MM — programa fechar/abrir o grupo
      // no horário (todos os dias). !tempo-pg off cancela.
      if (comando === 'tempo-pg') {
        if (!(await exigeAdminGrupo())) return;
        const acao = (args[0] || '').toLowerCase();
        const g = configGrupo(chatId);
        if (acao === 'off' || acao === 'cancelar') {
          g.fecharEm = null;
          g.abrirEm = null;
          salvarConfig();
          await responder('🕐 Programação de fechar/abrir cancelada.');
          return;
        }
        const hhmm = args[1] || '';
        if ((acao !== 'fechar' && acao !== 'abrir') || !/^\d{1,2}:\d{2}$/.test(hhmm)) {
          await responder('🕐 Use: !tempo-pg fechar HH:MM | !tempo-pg abrir HH:MM | !tempo-pg off');
          return;
        }
        if (acao === 'fechar') g.fecharEm = hhmm;
        else g.abrirEm = hhmm;
        salvarConfig();
        agendarUmTempoPg(sock, chatId, acao === 'fechar' ? 'fecharEm' : 'abrirEm', hhmm, acao === 'fechar' ? 'announcement' : 'not_announcement');
        await responder(acao === 'fechar' ? `🌙 Entendido, mestre! Todo dia às ${hhmm} eu apago a lanterninha e fecho o grupo. 👻` : `🌅 Entendido, mestre! Todo dia às ${hhmm} eu acendo a lanterninha e abro o grupo. 👻`);
        return;
      }

      // ===== Novidades: fila, PvP, clã, mascote, festa, aniversários,
      // álbum, sorteio, card e figurinhas salvas =====
      // ===== Comandos inspirados em outros bots, refeitos no tema da Sants =====
      // Brincadeiras da fantasminha (texto temático; GIF só onde combina)
      if (comando === 'anagrama') {
        globalThis.__anagrama = globalThis.__anagrama || {};
        const chute = args.join('').toLowerCase();
        if (chute && globalThis.__anagrama[chatId]) {
          const certa = globalThis.__anagrama[chatId];
          if (chute === certa) { delete globalThis.__anagrama[chatId]; await responder('👻🏮 *Acertou!* A lanterninha acendeu: era *' + certa + '*.'); }
          else await responder('🌙 Ainda não, mortal... a fantasminha embaralhou de novo na sua cabeça. Tenta outra vez!');
          return;
        }
        const palavras = ['fantasma', 'lanterna', 'figurinha', 'chocolate', 'biblioteca', 'universo', 'misterio', 'cemiterio'];
        const p = palavras[Math.floor(Math.random() * palavras.length)];
        let emb = p; while (emb === p) emb = p.split('').sort(() => Math.random() - .5).join('');
        globalThis.__anagrama[chatId] = p;
        await responder(`👻 *Anagrama da Sants* 🏮\n\nDesembaralhe: *${emb}*\nResponda com ${PREFIXO}anagrama <palavra>`);
        return;
      }
      if (comando === 'cantada') {
        const c = ['Você acendeu minha lanterninha sem nem encostar nela... 🏮✨', 'Se eu fosse fantasma, assombraria só o seu coração. 👻💘', 'Você é a lua cheia da minha noite mais escura. 🌙'];
        await responder('💘 ' + c[Math.floor(Math.random() * c.length)]); return;
      }
      if (comando === 'vidente') {
        const v = ['A lanterninha piscou: sorte chegando pra você. 🏮✨', 'Vejo uma surpresa boa escondida na névoa... 👻', 'Cuidado com promessa bonita demais, mortal. 🌙'];
        await responder('🔮 *A fantasminha sussurra:* ' + v[Math.floor(Math.random() * v.length)]); return;
      }
      if (comando === 'cacapalavras' || comando === 'caca-palavras') {
        await responder('👻 *Caça-palavras da Sants* 🏮\nAche: *FANTASMA*\n\nF A N T A S M A\nL U A X K L M N\nP Q R S T U V W'); return;
      }
      if (comando === 'eununca') {
        const q = ['Eu nunca dormi abraçado com o travesseiro fingindo que era alguém. 🤭', 'Eu nunca esqueci o aniversário de quem eu amo. 🎂', 'Eu nunca menti pra sair de casa. 👻'];
        await responder('🌙 *Eu nunca da Sants*\n' + q[Math.floor(Math.random() * q.length)]); return;
      }
      if (comando === 'morte') { await responder(`💀 A fantasminha consultou o além: daqui a ${20 + Math.floor(Math.random() * 60)} anos, velhinho e tranquilo. 👻🏮`); return; }
      if (comando === 'capinar') { await responder('🌿👻 A Sants entregou a enxada: capina esse lote direitinho, mortal!'); return; }
      if (comando === 'memoria') { await responder('🧠 *Memória da fantasminha*\nDecore a sequência: 👻 🏮 🌸 🦋 ✨\nDaqui a pouco eu pergunto!'); return; }
      if (comando === 'detector') {
        const alvoDet = extrairAlvo(msg, partes);
        await responder(`🕵️👻 *Detector da Sants*${alvoDet ? ` @${alvoDet.split('@')[0]}` : ''}: ${Math.random() < .5 ? 'VERDADE ✅ a lanterninha ficou verde!' : 'MENTIRA ❌ a fantasminha sentiu o cheiro!'}`,
          alvoDet ? { mentions: [alvoDet] } : {}); return;
      }
      // Utilidades
      if (comando === 'cep') {
        const cep = args.join('').replace(/\D/g, '');
        if (cep.length !== 8) { await responder(`📍 Use: ${PREFIXO}cep 01001000`); return; }
        try { const d = await (await fetch(`https://viacep.com.br/ws/${cep}/json/`)).json();
          await responder(d.erro ? '👻 CEP não encontrado na névoa...' : `📍🏮 ${d.logradouro || 'Sem logradouro'}, ${d.bairro || ''}\n${d.localidade}/${d.uf}`); }
        catch { await responder('👻 Não consegui consultar agora.'); }
        return;
      }
      if (comando === 'ddd') {
        const ddd = (args[0] || '').replace(/\D/g, '');
        if (!ddd) { await responder(`☎️ Use: ${PREFIXO}ddd 31`); return; }
        try { const d = await (await fetch(`https://brasilapi.com.br/api/ddd/v1/${ddd}`)).json();
          await responder(`☎️🏮 DDD ${ddd} — ${d.state}\n${(d.cities || []).slice(0, 30).join(', ')}`); }
        catch { await responder('👻 Não consegui consultar agora.'); }
        return;
      }
      if (comando === 'conselhobiblico') {
        const v = ['O Senhor é meu pastor, nada me faltará.', 'Tudo posso naquele que me fortalece.', 'Entrega teu caminho ao Senhor.'];
        await responder('✝️🕯️ ' + v[Math.floor(Math.random() * v.length)]); return;
      }
      if (comando === 'ausentar') { await responder('🌙👻 A fantasminha anotou sua ausência: ' + (args.join(' ') || 'sem motivo') + '. Volte logo!'); return; }
      if (comando === 'adotar') { await responder(`🏮 Use ${PREFIXO}adotarfilho @pessoa ou ${PREFIXO}adotarfilha @pessoa pra convidar pra família da lanterna.`); return; }
      if (comando === 'deserdar') { await responder(`💔 Use ${PREFIXO}excluirmembro @pessoa pra tirar alguém da sua família.`); return; }
      // Gold: reaproveita a economia que já existe, sem sistema duplicado
      if (['extrato', 'empregos', 'peixes', 'vender', 'embebedar', 'assaltarbanco', 'seguro'].includes(comando)) {
        const euGold = jogadorRpg(RPG, remetente);
        const textosGold = {
          extrato: `🏮 *Extrato da lanterninha*\n🪙 Gold: ${euGold.gold || 0} (cofre: ${euGold.goldBanco || 0})\n💰 Moedas: ${euGold.moedas || 0} (banco: ${euGold.banco || 0})`,
          empregos: `💼👻 Veja as profissões com ${PREFIXO}profissoes e trabalhe com ${PREFIXO}trabalhar.`,
          peixes: `🎣 Você já pescou ${euGold.peixesPegos || 0} peixe(s) com a Sants.`,
          vender: '🎣 Na Sants o peixe já vira moeda na hora da pescaria, sem precisar vender depois. 👻',
          embebedar: `🍺 Use ${PREFIXO}enviarcachaca @pessoa pra mandar cachaça pra alguém.`,
          assaltarbanco: `🏦 O passe de assalto fica na loja dourada: ${PREFIXO}comprargold passeassalto.`,
          seguro: `🧱 Quem protege seu Gold da bomba é o ${PREFIXO}bunker; do roubo, o ${PREFIXO}escudogold.`,
        };
        await responder(textosGold[comando]); return;
      }
      // Família da Lanterna (persistente no config)
      if (['criarfamilia', 'familia', 'nomefamilia', 'lemafamilia', 'fotofamilia', 'excluirmembro', 'excluirfamilia', 'sairdafamilia', 'adotarfilho', 'adotarfilha', 'convitepai', 'convitemae', 'conviteneto', 'conviteneta', 'conviteavo', 'convitegenro', 'convitenora', 'convitesogro', 'convitesogra', 'conviteirmao', 'conviteirma', 'convitetio', 'convitetia', 'conviteprimo', 'conviteprima', 'convitecunhado', 'convitecunhada', 'aceitarfamilia', 'recusarfamilia', 'casal', 'pais', 'filho', 'filha', 'neto', 'neta', 'avo', 'genro', 'nora', 'sogro', 'sogra', 'irmao', 'irma', 'tio', 'tia', 'sobrinho', 'sobrinha', 'primo', 'prima', 'cunhado', 'cunhada', 'arvorefamilia', 'cofrefamilia', 'depositarfamilia', 'sacarfamilia', 'dividirheranca', 'rankfamilia', 'seramante', 'trair', 'cancelar-pedido', 'minhadupla', 'casais'].includes(comando)) {
        CONFIG.familiasLanterna = CONFIG.familiasLanterna || {};
        CONFIG.convitesFamilia = CONFIG.convitesFamilia || {};
        const minhaFam = CONFIG.familiasLanterna[remetente];
        const famDe = Object.entries(CONFIG.familiasLanterna).find(([, f]) => (f.membros || []).includes(remetente));
        const alvoFam = extrairAlvo(msg, partes);
        if (comando === 'criarfamilia') {
          if (minhaFam) { await responder('🏡 Você já tem a família *' + minhaFam.nome + '*.'); return; }
          CONFIG.familiasLanterna[remetente] = { nome: args.join(' ') || 'Família da Lanterna', lema: '', membros: [], cofre: 0 };
          salvarConfig(); await responder('🏡🏮 Família *' + CONFIG.familiasLanterna[remetente].nome + '* criada sob a luz da lanterninha!'); return;
        }
        if (comando === 'familia' || comando === 'arvorefamilia' || comando === 'casal') {
          const f = minhaFam || (famDe && famDe[1]);
          if (!f) { await responder(`🏡 Você ainda não tem família. Crie com ${PREFIXO}criarfamilia <nome>.`); return; }
          const membros = (f.membros || []).map((j) => '@' + j.split('@')[0]).join(', ') || 'só o fundador por enquanto';
          await responder(`🏡🏮 *${f.nome}*\n${f.lema ? '✨ ' + f.lema + '\n' : ''}👻 Membros: ${membros}\n🪙 Cofre: ${f.cofre || 0} Gold`,
            { mentions: f.membros || [] }); return;
        }
        if (comando === 'nomefamilia' || comando === 'lemafamilia') {
          if (!minhaFam) { await responder('🏡 Só o fundador mexe nisso. Crie sua família primeiro.'); return; }
          if (!args.length) { await responder(`🏡 Use: ${PREFIXO}${comando} <texto>`); return; }
          if (comando === 'nomefamilia') minhaFam.nome = args.join(' '); else minhaFam.lema = args.join(' ');
          salvarConfig(); await responder('🏮 Anotado na lanterninha da família!'); return;
        }
        if (comando === 'fotofamilia') { await responder('📸 A Sants ainda não guarda foto de família; por enquanto vale o nome e o lema. 👻'); return; }
        if (comando === 'excluirfamilia') {
          if (!minhaFam) { await responder('🏡 Você não é fundador de família nenhuma.'); return; }
          delete CONFIG.familiasLanterna[remetente]; salvarConfig();
          await responder('🌙 A lanterninha dessa família se apagou...'); return;
        }
        if (comando === 'sairdafamilia') {
          if (!famDe) { await responder('🏡 Você não está em família nenhuma.'); return; }
          famDe[1].membros = famDe[1].membros.filter((j) => j !== remetente); salvarConfig();
          await responder('👻 Você saiu da família *' + famDe[1].nome + '*.'); return;
        }
        if (comando === 'excluirmembro') {
          if (!minhaFam || !alvoFam) { await responder(`🏡 Use: ${PREFIXO}excluirmembro @pessoa (só o fundador).`); return; }
          minhaFam.membros = (minhaFam.membros || []).filter((j) => j !== alvoFam); salvarConfig();
          await responder('💔 Membro removido da família.'); return;
        }
        if (comando.startsWith('convite') || comando === 'adotarfilho' || comando === 'adotarfilha') {
          if (!minhaFam) { await responder(`🏡 Crie sua família antes: ${PREFIXO}criarfamilia <nome>.`); return; }
          if (!alvoFam) { await responder(`🏡 Use: ${PREFIXO}${comando} @pessoa`); return; }
          CONFIG.convitesFamilia[alvoFam] = { de: remetente, tipo: comando }; salvarConfig();
          await responder(`💌🏮 Convite enviado pra @${alvoFam.split('@')[0]} entrar na família *${minhaFam.nome}*!\nAceitar: ${PREFIXO}aceitarfamilia`, { mentions: [alvoFam] }); return;
        }
        if (comando === 'aceitarfamilia' || comando === 'recusarfamilia') {
          const conv = CONFIG.convitesFamilia[remetente];
          if (!conv) { await responder('💌 Nenhum convite de família pra você agora.'); return; }
          delete CONFIG.convitesFamilia[remetente];
          const f = CONFIG.familiasLanterna[conv.de];
          if (comando === 'aceitarfamilia' && f) { f.membros = [...new Set([...(f.membros || []), remetente])]; salvarConfig(); await responder('🏡🏮 Bem-vindo(a) à família *' + f.nome + '*!'); }
          else { salvarConfig(); await responder('🌙 Convite recusado, sem mágoa.'); }
          return;
        }
        if (comando === 'cofrefamilia' || comando === 'depositarfamilia' || comando === 'sacarfamilia' || comando === 'dividirheranca') {
          const f = minhaFam || (famDe && famDe[1]);
          if (!f) { await responder('🏡 Você ainda não tem família.'); return; }
          const valor = Math.floor(Number(args[0]) || 0);
          const euFam = jogadorRpg(RPG, remetente);
          if (comando === 'cofrefamilia') { await responder(`🪙🏮 Cofre da família *${f.nome}*: ${f.cofre || 0} Gold`); return; }
          if (comando === 'depositarfamilia') {
            if (valor <= 0 || (euFam.gold || 0) < valor) { await responder('🪙 Valor inválido ou Gold insuficiente.'); return; }
            euFam.gold -= valor; f.cofre = (f.cofre || 0) + valor; salvarConfig(); salvarRpgAgora();
            await responder(`🏮 ${valor} Gold guardados no cofre da família!`); return;
          }
          if (!minhaFam) { await responder('🏡 Só o fundador saca ou divide o cofre.'); return; }
          if (comando === 'sacarfamilia') {
            if (valor <= 0 || (f.cofre || 0) < valor) { await responder('🪙 Valor inválido ou cofre insuficiente.'); return; }
            f.cofre -= valor; euFam.gold = (euFam.gold || 0) + valor; salvarConfig(); salvarRpgAgora();
            await responder(`🏮 ${valor} Gold sacados do cofre da família!`); return;
          }
          const todos = [remetente, ...(f.membros || [])];
          const parte = Math.floor((f.cofre || 0) / todos.length);
          if (parte <= 0) { await responder('🪙 Cofre vazio pra dividir.'); return; }
          for (const j of todos) { const jj = jogadorRpg(RPG, j); jj.gold = (jj.gold || 0) + parte; }
          f.cofre -= parte * todos.length; salvarConfig(); salvarRpgAgora();
          await responder(`🏮 Herança dividida: ${parte} Gold pra cada um dos ${todos.length} membros!`); return;
        }
        if (comando === 'rankfamilia') {
          const lista = Object.values(CONFIG.familiasLanterna).sort((a, b) => (b.cofre || 0) - (a.cofre || 0)).slice(0, 10);
          await responder(lista.length ? '🏆🏮 *Famílias da Lanterna*\n' + lista.map((f, i) => `${i + 1}º ${f.nome} — ${f.cofre || 0} Gold`).join('\n') : '🏡 Nenhuma família criada ainda.'); return;
        }
        if (['seramante', 'trair', 'cancelar-pedido', 'minhadupla', 'casais'].includes(comando)) {
          await responder(`💘 Na Sants o amor é um só: veja com ${PREFIXO}relacionamento e case com ${PREFIXO}casar @pessoa. 👻🏮`); return;
        }
        // Consultas de parentesco (pais, filho, tio...)
        const f2 = minhaFam || (famDe && famDe[1]);
        await responder(f2 ? `🏡🏮 Família *${f2.nome}*: ${(f2.membros || []).length} membro(s) além do fundador.` : '🏡 Você ainda não tem família na lanterninha.');
        return;
      }
      // Aniversários (mesmo registro do meuaniversario, sem duplicar sistema)
      if (['reg-aniversario', 'excluiraniversario', 'meuniver', 'listaniversarios', 'sistem-niver', 'menuaniversario'].includes(comando)) {
        CONFIG.aniversarios = CONFIG.aniversarios || {};
        if (comando === 'reg-aniversario') {
          const m = (args[0] || '').match(/^(\d{2})\/(\d{2})(?:\/\d{4})?$/);
          if (!m) { await responder(`🎂 Use: ${PREFIXO}reg-aniversario DD/MM/AAAA`); return; }
          CONFIG.aniversarios[remetente] = `${m[1]}/${m[2]}`; salvarConfig();
          await responder(`🎂🏮 Aniversário anotado: ${m[1]}/${m[2]}. A fantasminha não esquece!`); return;
        }
        if (comando === 'excluiraniversario') { delete CONFIG.aniversarios[remetente]; salvarConfig(); await responder('🎂 Registro apagado da lanterninha.'); return; }
        if (comando === 'meuniver') { await responder(CONFIG.aniversarios[remetente] ? `🎂 Seu aniversário: ${CONFIG.aniversarios[remetente]}` : `🎂 Você ainda não registrou. Use ${PREFIXO}reg-aniversario DD/MM/AAAA`); return; }
        if (comando === 'listaniversarios') {
          const lista = Object.entries(CONFIG.aniversarios);
          await responder(lista.length ? '🎂🏮 *Aniversários*\n' + lista.map(([j, d]) => `@${j.split('@')[0]} — ${d}`).join('\n') : '🎂 Ninguém registrou ainda.',
            lista.length ? { mentions: lista.map(([j]) => j) } : {}); return;
        }
        await responder(`🎂🏮 *Aniversários da Sants*\n${PREFIXO}reg-aniversario DD/MM/AAAA — registrar\n${PREFIXO}meuniver — o seu\n${PREFIXO}listaniversarios — todos\n${PREFIXO}excluiraniversario — apagar`);
        return;
      }
      if (comando === 'chance') {
        const perguntaChance = args.join(' ').trim();
        if (!perguntaChance) { await responder('🍀 Use: #chance <pergunta>\nExemplo: #chance eu vou ganhar hoje?'); return; }
        const pctChance = Math.floor(Math.random() * 101);
        const fraseChance = pctChance >= 80 ? 'Quase certeza que acontece! 👻' : pctChance >= 50 ? 'Mais provável acontecer do que não. ✨' : pctChance >= 20 ? 'Pouco provável... 🕯️' : 'Quase impossível acontecer. 💀';
        await responder(`🍀 *Chance*\n\n"${perguntaChance}"\n\n🎲 ${pctChance}% de chance\n${fraseChance}`);
        return;
      }
      if (comando === 'bola' || comando === 'boladecristal' || comando === 'cristal') {
        const perguntaBola = args.join(' ').trim();
        if (!perguntaBola) { await responder('🔮 Use: #bola <pergunta>\nExemplo: #bola vou ficar rico?'); return; }
        const respostasBola = ['Vejo na bola, meu filho... sim, com certeza! ✨','Os espíritos sussurram que sim, querida alma... 👻','As cartas do destino dizem que sim. 🏮','Ai, meu filho... melhor não contar com isso. 🕯️','A bola escureceu... a resposta é não. 💀','A névoa está grossa hoje, pergunte de novo mais tarde... 🌙','Vejo um caminho brilhante: é bem provável! ✨','Não vejo isso no seu destino, mortal. 👻','A sorte sorri pra você! O destino está a seu favor! 🍀','Hmm... a bola não quer falar agora. Tente de novo. 🌫️'];
        await responder(`🔮 *Bola de Cristal da Cigana Sants* 🔮\n\n"${perguntaBola}"\n\n${respostasBola[Math.floor(Math.random() * respostasBola.length)]}`);
        return;
      }
      if (comando === 'novidades') {
        // Cada novidade tem a data em que entrou; depois de 7 dias ela some sozinha.
        const novidades = [
          { data: '2026-12-11', texto: '✨ Classes agora têm habilidade de verdade! Cada classe vem com um poder: desviar, regenerar, dar mais dano, sofrer menos dano, executar chefe fraco ou mais chance de lendária — vê no #statusrpg e no #classes' },
          { data: '2026-12-11', texto: '❤️ #chefe agora usa seu HP de verdade (classe + nível + equipamento) — antes era sempre 100' },
          { data: '2026-12-11', texto: '🐾 Pets agora ficam salvos: até 3 em uso ao mesmo tempo, até 10 guardados — #meuspets | #ativarpet | #desativarpet' },
          { data: '2026-12-11', texto: '🎄 Evento de Natal no #anomalia: presentes, labirintos e eventos de Natal — só até 25/12!' },
          { data: '2026-12-11', texto: '👹 #rolarclasse — 6 classes amaldiçoadas de Natal (tem Krampus!) — só até 25/12, 1º rolê grátis' },
          { data: '2026-12-11', texto: '📦 #minhasclasses | #trocarclasse | #descartarclasse — guarda até 5 classes (as de Natal ficam pra sempre)' },
          { data: '2026-12-11', texto: '🔧 #minhasclasses funcionando + rolagem salva (não some se reiniciar) + #restaurarclasse p/ dono/subdona devolver classe perdida' },
          { data: '2026-12-11', texto: '🛒 #loja unificada com a #lojaanomalia — 89 itens em moedas' },
          { data: '2026-12-11', texto: '👁️ #trabalhar virou Turno de Vigia — responde 1 (pessoa) ou 2 (anomalia)' },
          { data: '2026-12-11', texto: '💀 #chefe — 22 chefes, escolha lutar ou fugir' },
          { data: '2026-12-10', texto: '💬 #qc e #fakechat @pessoa texto — figurinha de balãozinho' },
          { data: '2026-12-09', texto: '👁️ Agora tenho um irmão: o Haru vigia o grupo e eu decido as punições (#setharu | #conversarirmao on/off)' },
          { data: '2026-12-09', texto: '🏡 #criarfamilia | #familia | #rankfamilia — Família da Lanterna' },
          { data: '2026-12-09', texto: '🎡 #anagrama | #cantada | #vidente | #louca @pessoa' },
          { data: '2026-12-09', texto: '🏰 #dungeon | #party criar/entrar | #dungeonparty (até 5)' },
        ];
        const recentes = novidades.filter((n) => Date.now() - new Date(`${n.data}T12:00:00-03:00`).getTime() < 7 * 24 * 60 * 60 * 1000);
        await responder([
          '👻 *Novidades da Sants*', '',
          ...(recentes.length ? recentes.map((n) => n.texto) : ['Nenhuma novidade nos últimos 7 dias, mortal. 👻']),
        ].join('\n'));
        return;
      }
      if (comando === 'mural' || comando === 'vergonha') {
        if (!ehGrupoMsg) { await responder('🫣 O Mural da Vergonha é só em grupo.'); return; }
        const mural = muralGrupo(configGrupo(chatId));
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'on' || sub === 'off') {
          if (!(await exigeAdminGrupo())) return;
          mural.ativo = sub === 'on';
          if (mural.ativo && !mural.inicio) mural.inicio = Date.now();
          salvarConfig();
          await responder(mural.ativo
            ? '🫣 *Mural da Vergonha ligado!*\nVou observar o grupo por 7 dias guardando vergonhas, brigas, notícias e momentos importantes. Depois publico aqui marcando todo mundo 👻'
            : '🫣 Mural da Vergonha desligado. Minha lanterninha apagou... por enquanto.');
          return;
        }
        if (sub === 'agora' || sub === 'publicar') {
          if (!(await exigeAdminGrupo())) return;
          await publicarMural(sock, chatId);
          return;
        }
        if (sub === 'limpar') {
          if (!(await exigeAdminGrupo())) return;
          mural.momentos = []; mural.inicio = Date.now(); salvarConfig();
          await responder('🫣 Mural limpo. Semana nova, vergonhas novas.');
          return;
        }
        if (sub === 'guardar' || sub === 'add') {
          const citada = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
          const textoGuardado = args.slice(1).join(' ').trim() || (citada ? extrairTexto({ message: citada }) : '');
          if (!textoGuardado) { await responder('🫣 Responda uma mensagem com #mural guardar ou use #mural add <momento>'); return; }
          registrarMomentoMural(chatId, remetente, textoGuardado, 'vergonha');
          await responder('🫣 Guardado no Mural da Vergonha... a lanterninha viu 👻');
          return;
        }
        const faltam = mural.inicio ? Math.max(0, Math.ceil((mural.inicio + 7 * 24 * 60 * 60 * 1000 - Date.now()) / 86400000)) : 7;
        await responder(`🫣 *Mural da Vergonha*\n\nEstado: ${mural.ativo ? '✅ observando o grupo' : '❌ desligado (#mural on)'}\nMomentos guardados: ${mural.momentos.length}\nPublicação automática: ${mural.ativo ? `em ${faltam} dia(s)` : '—'}\n\n#mural guardar (respondendo) | #mural agora | #mural limpar`);
        return;
      }
      if (comando === 'fila') {
        CONFIG.filaMusica = CONFIG.filaMusica || {};
        const fila = CONFIG.filaMusica[chatId] = CONFIG.filaMusica[chatId] || [];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'add' || sub === 'adicionar') {
          const musica = args.slice(1).join(' ').trim();
          if (!musica) { await responder('🎵 Use: #fila add <nome da música>'); return; }
          fila.push(musica); salvarConfig();
          await responder(`🎵 Adicionei na fila (${fila.length}): ${musica}`);
          return;
        }
        if (sub === 'limpar') { CONFIG.filaMusica[chatId] = []; salvarConfig(); clearTimeout(filaTimers.get(chatId)); filaTimers.delete(chatId); await responder('🎵 Fila limpa!'); return; }
        if (sub === 'proxima' || sub === 'tocar') {
          const proxima = fila.shift(); salvarConfig();
          if (!proxima) { await responder('🎵 A fila tá vazia.'); return; }
          clearTimeout(filaTimers.get(chatId)); filaTimers.delete(chatId);
          await responder(`🎵 Tocando a próxima da fila: ${proxima}`);
          sock.ev.emit('messages.upsert', { messages: [{ key: { remoteJid: chatId, participant: remetente, fromMe: false, id: `fila-${Date.now()}` }, messageTimestamp: Math.floor(Date.now() / 1000), message: { conversation: `${PREFIXO}play ${proxima}` } }] });
          return;
        }
        await responder(fila.length ? `🎵 *Fila de músicas*\n\n${fila.map((m, i) => `${i + 1}. ${m}`).join('\n')}\n\n#fila proxima pra pegar a próxima` : '🎵 A fila tá vazia. #fila add <música>');
        return;
      }
      if (comando === 'reconhecer') {
        const citada = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const audioCit = citada?.audioMessage;
        if (!audioCit) { await responder('🎵 Responda um áudio com #reconhecer que eu tento descobrir a música.'); return; }
        try {
          const buffer = await downloadMediaMessage({ key: msg.key, message: citada }, 'buffer', {});
          const transcricao = await transcreverAudioIA(buffer, audioCit.mimetype || 'audio/ogg');
          if (!transcricao) { await responder('🎵 Não consegui ouvir esse áudio.'); return; }
          await conversarComIA({ sock, msg, chatId, remetente, ehGrupoMsg,
            textoUsuario: `Identifique a música por este trecho ouvido: "${transcricao}". Responda só o nome da música e o artista, se souber. Se não souber, diga que não reconheceu.` });
        } catch { await responder('🎵 Não consegui reconhecer essa música.'); }
        return;
      }
      if (comando === 'pvp' || comando === 'duelo') {
        const alvo = extrairAlvo(msg, partes);
        if (!alvo || alvo === remetente) { await responder('⚔️ Use: #pvp @pessoa'); return; }
        const eu = jogadorRpg(RPG, remetente); const outro = jogadorRpg(RPG, alvo);
        if (Date.now() - (eu.ultimoPvp || 0) < 10 * 60 * 1000) { await responder('⚔️ Espera um pouco pra duelar de novo.'); return; }
        eu.ultimoPvp = Date.now();
        const forca = (j) => Math.sqrt(Math.max(0, j.xp)) + (j.vitorias || 0) * 2 + Math.random() * 30;
        const venci = forca(eu) >= forca(outro);
        const vencedor = venci ? eu : outro; const perdedor = venci ? outro : eu;
        vencedor.moedas += 100; vencedor.xp += 20; vencedor.vitorias = (vencedor.vitorias || 0) + 1;
        perdedor.xp += 5; perdedor.derrotas = (perdedor.derrotas || 0) + 1;
        salvarRpgAgora();
        await responder(`⚔️ *Duelo PvP*\n\n@${remetente.split('@')[0]} x @${alvo.split('@')[0]}\n\n🏆 Vencedor: @${(venci ? remetente : alvo).split('@')[0]} (+100 moedas, +20 XP)`,
          { mentions: alvo === 'sants' ? [remetente] : [remetente, alvo] });
        return;
      }
      if (['criarcla', 'entrarcla', 'saircla', 'cla', 'rankcla'].includes(comando)) {
        CONFIG.clas = CONFIG.clas || {};
        const eu = jogadorRpg(RPG, remetente);
        const nomeCla = args.join(' ').trim();
        if (comando === 'criarcla') {
          if (!nomeCla) { await responder('🛡️ Use: #criarcla <nome>'); return; }
          if (CONFIG.clas[nomeCla.toLowerCase()]) { await responder('🛡️ Já existe um clã com esse nome.'); return; }
          CONFIG.clas[nomeCla.toLowerCase()] = { nome: nomeCla, dono: remetente, membros: [remetente] };
          eu.cla = nomeCla.toLowerCase(); salvarConfig(); salvarRpgAgora();
          await responder(`🛡️ Clã *${nomeCla}* criado! Quem quiser entra com #entrarcla ${nomeCla}`);
          return;
        }
        if (comando === 'entrarcla') {
          const cla = CONFIG.clas[nomeCla.toLowerCase()];
          if (!cla) { await responder('🛡️ Não achei esse clã.'); return; }
          if (!cla.membros.includes(remetente)) cla.membros.push(remetente);
          eu.cla = nomeCla.toLowerCase(); salvarConfig(); salvarRpgAgora();
          await responder(`🛡️ Você entrou no clã *${cla.nome}*! (${cla.membros.length} membros)`);
          return;
        }
        if (comando === 'saircla') {
          const cla = eu.cla && CONFIG.clas[eu.cla];
          if (cla) cla.membros = cla.membros.filter((m) => m !== remetente);
          eu.cla = null; salvarConfig(); salvarRpgAgora();
          await responder('🛡️ Você saiu do clã.');
          return;
        }
        if (comando === 'rankcla') {
          const lista = Object.values(CONFIG.clas)
            .map((c) => ({ nome: c.nome, membros: c.membros.length, xp: c.membros.reduce((s, m) => s + (jogadorRpg(RPG, m).xp || 0), 0) }))
            .sort((a, b) => b.xp - a.xp).slice(0, 10);
          await responder(lista.length ? `🏆 *Rank de clãs*\n\n${lista.map((c, i) => `${i + 1}. ${c.nome} — ${c.membros} membros, ${c.xp} XP`).join('\n')}` : '🛡️ Nenhum clã ainda. #criarcla <nome>');
          return;
        }
        const cla = eu.cla && CONFIG.clas[eu.cla];
        await responder(cla ? `🛡️ *Clã ${cla.nome}*\n👥 ${cla.membros.length} membros\n${cla.membros.map((m) => `@${m.split('@')[0]}`).join(' ')}` : '🛡️ Você não tá em nenhum clã. #criarcla <nome> ou #entrarcla <nome>',
          cla ? { mentions: cla.membros } : {});
        return;
      }
      if (['mascote', 'adotarmascote', 'alimentarmascote'].includes(comando)) {
        const eu = jogadorRpg(RPG, remetente);
        const estagios = ['🥚 Ovinho', '🐣 Filhotinho', '🦊 Jovem', '🐺 Adulto', '🐉 Lendário'];
        if (comando === 'adotarmascote') {
          const nome = args.join(' ').trim() || 'Fantominha';
          eu.mascote = { nome, xp: 0 }; salvarRpgAgora();
          await responder(`🐾 Você adotou *${nome}*! Alimenta ele com #alimentarmascote pra ele evoluir.`);
          return;
        }
        if (!eu.mascote) { await responder('🐾 Você ainda não tem mascote. #adotarmascote <nome>'); return; }
        if (comando === 'alimentarmascote') {
          if (eu.moedas < 50) { await responder('🐾 Precisa de 50 moedas pra alimentar.'); return; }
          eu.moedas -= 50; eu.mascote.xp = (eu.mascote.xp || 0) + 25; salvarRpgAgora();
        }
        const nivel = Math.min(4, Math.floor((eu.mascote.xp || 0) / 100));
        await responder(`🐾 *${eu.mascote.nome}*\n${estagios[nivel]}\n⭐ XP: ${eu.mascote.xp || 0}${nivel < 4 ? `\nFaltam ${(nivel + 1) * 100 - (eu.mascote.xp || 0)} XP pra evoluir` : '\n👑 Forma final!'}`);
        return;
      }
      if (comando === 'festa' || comando === 'albumcasal') {
        const eu = jogadorRpg(RPG, remetente);
        const rel = eu.relacionamento;
        if (!rel?.parceiro) { await responder('💕 Você precisa estar namorando/casado pra isso.'); return; }
        if (comando === 'festa') {
          if (!rel.casadosDesde) { await responder('💍 A festa é pros casados! Casa primeiro com #casar @par'); return; }
          const hoje = new Date().toDateString();
          if (rel.ultimaFesta === hoje) { await responder('🎉 A festa de hoje já rolou! Amanhã tem outra.'); return; }
          rel.ultimaFesta = hoje;
          const outro = jogadorRpg(RPG, rel.parceiro);
          if (outro.relacionamento) outro.relacionamento.ultimaFesta = hoje;
          salvarRpgAgora();
          await responderFotoCasal(`🎉💍 *FESTA DE CASAMENTO* 💍🎉\n\n@${remetente.split('@')[0]} ❤️ @${rel.parceiro.split('@')[0]}\n🎂 Bolo, música e muita lanterninha!\n👻 A Sants abençoa esse casal!`, [remetente, rel.parceiro]);
          return;
        }
        await responderFotoCasal(`📸 *Álbum do casal*\n\n@${remetente.split('@')[0]} ❤️ @${rel.parceiro.split('@')[0]}\n💕 ${rel.casadosDesde ? 'Casados' : 'Namorando'} desde ${new Date(rel.desde).toLocaleDateString('pt-BR')}\n🎁 Presentes trocados: ${rel.presentes || 0}\n⭐ Pontos do casal: ${rel.pontos || 0}`, [remetente, rel.parceiro]);
        return;
      }
      if (comando === 'meuaniversario' || comando === 'aniversarios') {
        CONFIG.aniversarios = CONFIG.aniversarios || {};
        if (comando === 'meuaniversario') {
          const data = (args[0] || '').trim();
          if (!/^\d{2}\/\d{2}$/.test(data)) { await responder('🎂 Use: #meuaniversario DD/MM (ex.: 25/12)'); return; }
          CONFIG.aniversarios[remetente] = data; salvarConfig();
          await responder(`🎂 Aniversário salvo: ${data}. No dia eu te dou parabéns e 50 moedas!`);
          return;
        }
        const lista = Object.entries(CONFIG.aniversarios);
        await responder(lista.length ? `🎂 *Aniversários*\n\n${lista.map(([jid, d]) => `@${jid.split('@')[0]} — ${d}`).join('\n')}` : '🎂 Ninguém salvou aniversário ainda. #meuaniversario DD/MM',
          lista.length ? { mentions: lista.map(([jid]) => jid) } : {});
        return;
      }
      if (['sorteio', 'participar', 'sortear'].includes(comando)) {
        if (comando === 'sorteio') {
          if (!souDonoOuSub) { await responder('🎁 Só dono/subdona abre sorteio.'); return; }
          const premio = Math.floor(Number(args[0]) || 0);
          if (premio <= 0) { await responder('🎁 Use: #sorteio <quantidade de Gold>'); return; }
          CONFIG.sorteio = { premio, participantes: [], chatId }; salvarConfig();
          await responder(`🎁 *SORTEIO DE ${premio} GOLD!*\n\nQuem quiser participar: #participar`);
          return;
        }
        const sorteio = CONFIG.sorteio;
        if (!sorteio) { await responder('🎁 Não tem sorteio aberto agora.'); return; }
        if (comando === 'participar') {
          if (!sorteio.participantes.includes(remetente)) sorteio.participantes.push(remetente);
          salvarConfig();
          await responder(`🎁 Você entrou no sorteio! (${sorteio.participantes.length} participantes)`);
          return;
        }
        if (!souDonoOuSub) { await responder('🎁 Só dono/subdona sorteia.'); return; }
        if (!sorteio.participantes.length) { await responder('🎁 Ninguém participou ainda.'); return; }
        const ganhador = sorteio.participantes[Math.floor(Math.random() * sorteio.participantes.length)];
        const j = jogadorRpg(RPG, ganhador); j.gold = (j.gold || 0) + sorteio.premio;
        const premio = sorteio.premio; CONFIG.sorteio = null; salvarConfig(); salvarRpgAgora();
        await responder(`🎉 *GANHADOR DO SORTEIO!*\n\n🏆 @${ganhador.split('@')[0]} ganhou ${premio} Gold!`, { mentions: [ganhador] });
        return;
      }
      if (comando === 'card') {
        const alvo = extrairAlvo(msg, partes) || remetente;
        const j = jogadorRpg(RPG, alvo);
        const textoCard = [
          `🪪 *Card de @${alvo.split('@')[0]}*`, '',
          `⭐ XP: ${j.xp || 0} | 🪙 Moedas: ${j.moedas || 0} | ✨ Gold: ${j.gold || 0}`,
          `⚔️ Vitórias: ${j.vitorias || 0} | 👹 Monstros: ${j.monstrosDerrotados || 0}`,
          j.classe ? `🎭 Classe: ${j.classe}` : null,
          j.cla ? `🛡️ Clã: ${j.cla}` : null,
          j.mascote ? `🐾 Mascote: ${j.mascote.nome}` : null,
          j.relacionamento?.parceiro ? `💕 Com @${j.relacionamento.parceiro.split('@')[0]}` : '💔 Solteiro(a)',
          '', '👻 Sants Bot',
        ].filter(Boolean).join('\n');
        let foto = null;
        try {
          const urlFoto = await sock.profilePictureUrl(alvo, 'image');
          if (urlFoto) { const r = await fetch(urlFoto); if (r.ok) foto = Buffer.from(await r.arrayBuffer()); }
        } catch {}
        if (foto) await sock.sendMessage(chatId, { image: foto, caption: textoCard, mentions: [alvo] }, { quoted: msg }).catch(() => {});
        else await responder(textoCard, { mentions: [alvo] });
        return;
      }
      if (comando === '67' || comando === 'aura' || comando === 'farmoura') {
        const alvo = extrairAlvo(msg, partes) || remetente;
        const quem = alvo === remetente && souDono ? 'mestre' : `@${alvo.split('@')[0]}`;
        if (comando === '67') { await responder(`SIX SEVENNN 6️⃣7️⃣ ${quem} 👻`, { mentions: [alvo] }); return; }
        const farmou = Math.random() < 0.6;
        const pontos = [100, 500, 1000, 5000][Math.floor(Math.random() * 4)];
        await responder(farmou ? `✨ ${quem} FARMOU AURA! aura +${pontos} 👻` : `🫣 ${quem} perdeu aura... aura -${pontos}`, { mentions: [alvo] });
        return;
      }
      if (comando === 'figauto') {
        const sub = (args[0] || '').toLowerCase();
        if (ehGrupoMsg) {
          if (sub === 'on' || sub === 'off') {
            if (!(await exigeAdminGrupo())) return;
            configGrupo(chatId).figauto = sub === 'on'; salvarConfig();
            await responder(sub === 'on' ? '🏷️ Figurinha automática ligada! Quando a conversa pedir, mando uma que faz sentido 👻' : '🏷️ Figurinha automática desligada neste grupo.');
            return;
          }
          await responder(`🏷️ Figurinha automática: ${configGrupo(chatId).figauto ? '✅ ligada' : '❌ desligada'} (#figauto on/off)`);
          return;
        }
        if (sub === 'on' || sub === 'off') { CONFIG.figautoPv = sub === 'on'; salvarConfig(); }
        await responder(`🏷️ Figurinha automática no PV: ${CONFIG.figautoPv !== false ? '✅ ligada' : '❌ desligada'} (#figauto on/off)`);
        return;
      }
      if (comando === 'figs' || comando === 'fig') {
        const pasta = path.join(__dirname, 'stickers');
        let arquivos = [];
        try { arquivos = fs.readdirSync(pasta).filter((f) => f.endsWith('.webp')).sort(); } catch {}
        if (!arquivos.length) { await responder('🏷️ Nenhuma figurinha salva. Responda uma com #addsticker.'); return; }
        if (comando === 'figs') {
          await responder(`🏷️ *Figurinhas salvas* (${arquivos.length})\n\n${arquivos.map((f, i) => `${i + 1}. ${f}`).join('\n')}\n\n#fig <número> pra enviar`);
          return;
        }
        const n = Math.floor(Number(args[0]) || 0);
        if (n < 1 || n > arquivos.length) { await responder(`🏷️ Use: #fig <1 a ${arquivos.length}>`); return; }
        await sock.sendMessage(chatId, { sticker: fs.readFileSync(path.join(pasta, arquivos[n - 1])) }, { quoted: msg }).catch(() => {});
        return;
      }

      // !addsticker — salva a figurinha respondida na pasta stickers/.
      if (comando === 'addsticker') {
        const citada = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const stickerCitada = citada?.stickerMessage;
        const stickerDireta = msg.message?.stickerMessage;
        if (!stickerCitada && !stickerDireta) {
          await responder('🏷️ Para salvar, responda uma figurinha com !addsticker.');
          return;
        }
        try {
          const mensagemSticker = stickerCitada ? { key: msg.key, message: citada } : msg;
          const buffer = await downloadMediaMessage(mensagemSticker, 'buffer', {});
          if (!buffer) {
            await responder('⚠️ Não consegui baixar essa figurinha.');
            return;
          }
          const temaSalvar = String(args[0] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const pasta = temaSalvar ? path.join(__dirname, 'stickers', temaSalvar) : path.join(__dirname, 'stickers');
          fs.mkdirSync(pasta, { recursive: true });
          const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 12);
          fs.writeFileSync(path.join(pasta, `${hash}.webp`), buffer);
          await responder(temaSalvar ? `✅ Figurinha salva no tema ${temaSalvar}! Ela entra no !fig${temaSalvar}.` : `✅ Figurinha salva como ${hash}.webp`);
        } catch {
          await responder('⚠️ Não consegui salvar essa figurinha.');
        }
        return;
      }

      // !backup — resumo + arquivo config.json (só o dono).
      if (comando === 'backup') {
        if (!souDono) {
          await responder('👑 Só o dono pode fazer backup.');
          return;
        }
        try {
          const resumo =
            `📦 *Backup do Sants Bot*\n\n` +
            `👑 Dono: ${CONFIG.dono || 'não definido'}\n` +
            `👥 Subdonas: ${CONFIG.subdonos.length}\n` +
            `❗ Prefixo: ${PREFIXO}\n` +
            `👥 Grupos configurados: ${Object.keys(CONFIG.grupos || {}).length}`;
          await responder(resumo);
          await sock.sendMessage(
            chatId,
            {
              document: fs.readFileSync(CAMINHO_CONFIG),
              fileName: 'sants-bot-config.json',
              mimetype: 'application/json',
            },
            { quoted: msg },
          );
        } catch {
          await responder('⚠️ Não consegui gerar o backup.');
        }
        return;
      }

      // !botoff / !boton — ela para de responder tudo (menos o
      // !boton do dono/subdona) até ser ligada de novo.
      if (['desligar', 'ligar', 'botoff', 'boton', 'statusbot'].includes(comando)) {
        if (!souDonoOuSub) {
          await responder('🔌 Só o dono ou a subdona podem ligar e desligar a Sants.');
          return;
        }
        if (comando === 'statusbot') {
          await responder(CONFIG.botDesligado ? '😴 A Sants está desligada. Use !boton.' : '👻 A Sants está ligada e trabalhando!');
          return;
        }
        CONFIG.botDesligado = comando === 'desligar' || comando === 'botoff';
        salvarConfig();
        await responder(CONFIG.botDesligado
          ? '😴 Sants desligada. Vou ignorar tudo até você mandar !boton.'
          : '👻 Sants ligada de novo! Voltei, mestre.');
        return;
      }

      // !setnomesubdona <nome> — ensina à Sants o nome da subdona,
      // para ela responder quem é a subdona quando perguntarem.
      if (comando === 'setnomesubdona' || comando === 'nomesubdona') {
        if (!souDono) {
          await responder('👑 Só o dono pode definir o nome da subdona.');
          return;
        }
        const nomeNovoSub = args.join(' ').trim().slice(0, 40);
        if (!nomeNovoSub) {
          await responder(CONFIG.nomeSubdona
            ? `👑 Minha subdona se chama ${CONFIG.nomeSubdona}. Para trocar: !setnomesubdona <nome>`
            : '👑 Ainda não sei o nome da subdona. Ensina com: !setnomesubdona <nome>');
          return;
        }
        CONFIG.nomeSubdona = nomeNovoSub;
        salvarConfig();
        await responder(`👑 Aprendi! Minha subdona se chama ${nomeNovoSub}.`);
        return;
      }

      // !visualizar on/off — marca mensagens e status como vistos.
      if (comando === 'visualizar' || comando === 'autovisualizar') {
        if (!souDonoOuSub) {
          await responder('👁️ Só o dono ou a subdona podem ligar o auto-visualizar.');
          return;
        }
        const modoVis = (args[0] || '').toLowerCase();
        if (modoVis === 'on' || modoVis === '1') CONFIG.autoVisualizar = true;
        else if (modoVis === 'off' || modoVis === '0') CONFIG.autoVisualizar = false;
        else {
          await responder(`👁️ Auto-visualizar mensagens e status: ${CONFIG.autoVisualizar ? 'ativado' : 'desativado'}.\nUse: !visualizar on/off`);
          return;
        }
        salvarConfig();
        await responder(CONFIG.autoVisualizar
          ? '👁️ Auto-visualizar ativado: vou marcar mensagens e status como vistos para não acumular notificação.'
          : '👁️ Auto-visualizar desativado.');
        return;
      }

      // !modopv on/off — no privado, só dono/subdona recebem resposta.
      if (comando === 'modopv' || comando === 'pvdonos') {
        if (!souDono) {
          await responder('👑 Só o dono pode ligar o modo PV.');
          return;
        }
        const modoPv = (args[0] || '').toLowerCase();
        if (modoPv === 'on' || modoPv === '1') CONFIG.pvSoDono = true;
        else if (modoPv === 'off' || modoPv === '0') CONFIG.pvSoDono = false;
        else {
          await responder(`🔒 Modo PV só dono/subdona: ${CONFIG.pvSoDono ? 'ativado' : 'desativado'}.\nUse: !modopv on/off`);
          return;
        }
        salvarConfig();
        await responder(CONFIG.pvSoDono
          ? '🔒 Modo PV ativado: no privado, só respondo o dono e a subdona. O resto eu ignoro em silêncio.'
          : '🔓 Modo PV desativado: volto a responder todo mundo no privado.');
        return;
      }

      // !mododono on/off — no grupo, só o dono usa os comandos do bot.
      if (comando === 'mododono' || comando === 'sodono') {
        if (!souDono) {
          await responder('👑 Só o dono pode ligar o modo só dono.');
          return;
        }
        if (!ehGrupo(chatId)) {
          await responder('👑 O modo só dono só faz sentido em grupo.');
          return;
        }
        const v = (args[0] || '').toLowerCase();
        const g = configGrupo(chatId);
        if (['on', '1', 'ligar', 'ativar'].includes(v)) {
          g.soDono = true;
          salvarConfig();
          await responder('👑 Modo só dono ativado neste grupo. Só o dono pode usar os comandos agora.');
        } else if (['off', '0', 'desligar', 'desativar'].includes(v)) {
          g.soDono = false;
          salvarConfig();
          await responder('👑 Modo só dono desativado neste grupo. Todo mundo pode usar o bot de novo.');
        } else {
          await responder(`👑 Modo só dono: ${g.soDono ? 'ativado' : 'desativado'}.\nUse: !mododono on/off`);
        }
        return;
      }

      // !solicitacoes / !aceitar / !recusar — pedidos para entrar no
      // grupo (quando o grupo exige aprovação de admin).
      if (['solicitacoes', 'aceitar', 'recusar'].includes(comando)) {
        if (!ehGrupo(chatId)) {
          await responder('🚪 Esse comando só funciona em grupo.');
          return;
        }
        const participantesSol = await participantesDoGrupo(sock, chatId).catch(() => []);
        if (!ehAdminOuDono(participantesSol)) {
          await responder('🚪 Só admins (ou o dono/subdona) gerenciam as solicitações.');
          return;
        }
        let pedidos = [];
        try {
          pedidos = await sock.groupRequestParticipantsList(chatId);
        } catch {
          await responder('🚪 Não consegui ver as solicitações. A bot precisa ser admin do grupo.');
          return;
        }
        const jidsPedidos = (pedidos || []).map((p) => p.jid || p.id).filter(Boolean);
        if (comando === 'solicitacoes') {
          if (jidsPedidos.length) {
            await responder(
              `🚪 *Solicitações para entrar (${jidsPedidos.length}):*\n${jidsPedidos.map((j) => `• @${j.split('@')[0]}`).join('\n')}\n\n!aceitar todos ou !recusar todos`,
              { mentions: jidsPedidos },
            );
          } else {
            await responder('🚪 Nenhuma solicitação pendente neste grupo.');
          }
          return;
        }
        if (!jidsPedidos.length) {
          await responder('🚪 Nenhuma solicitação pendente neste grupo.');
          return;
        }
        const alvoSol = extrairAlvo(msg, partes);
        const escolhidos = (args[0] || '').toLowerCase() === 'todos' || !alvoSol
          ? jidsPedidos
          : jidsPedidos.filter((j) => mesmoJid(j, alvoSol));
        if (!escolhidos.length) {
          await responder('🚪 Essa pessoa não está nas solicitações pendentes.');
          return;
        }
        try {
          await sock.groupRequestParticipantsUpdate(chatId, escolhidos, comando === 'aceitar' ? 'approve' : 'reject');
          await responder(comando === 'aceitar'
            ? `✅ Aceitei ${escolhidos.length} pessoa(s) no grupo.`
            : `🚫 Recusei ${escolhidos.length} solicitação(ões).`);
        } catch {
          await responder('🚪 Não consegui. A bot precisa ser admin do grupo.');
        }
        return;
      }

      // !nuke confirmar — expulsa todos os membros comuns do grupo
      // (admins, dono, subdona e a bot ficam). Só o dono.
      if (comando === 'nuke') {
        if (!souDono) {
          await responder('💥 Só o dono pode usar o nuke.');
          return;
        }
        if (!ehGrupo(chatId)) {
          await responder('💥 O nuke só funciona em grupo.');
          return;
        }
        if ((args[0] || '').toLowerCase() !== 'confirmar') {
          await responder('💥 *NUKE:* expulsa todos os membros comuns deste grupo (admins, dono, subdona e a bot ficam).\nPara confirmar: !nuke confirmar');
          return;
        }
        const participantesNuke = await participantesDoGrupo(sock, chatId).catch(() => []);
        const idsBotNuke = [sock.user?.id, sock.user?.lid].filter(Boolean);
        const paraExpulsar = [];
        for (const part of participantesNuke) {
          const jid = jidDoParticipante(part);
          if (!jid) continue;
          if (part.admin) continue;
          if (jidsDoParticipante(part).some((j) => idsBotNuke.some((idBot) => mesmoJid(j, idBot)))) continue;
          if (await motivoProtegidoParticipante(sock, part)) continue;
          paraExpulsar.push(jid);
        }
        if (!paraExpulsar.length) {
          await responder('💥 Não há membros comuns para expulsar neste grupo.');
          return;
        }
        let expulsos = 0;
        for (let i = 0; i < paraExpulsar.length; i += 20) {
          try {
            await sock.groupParticipantsUpdate(chatId, paraExpulsar.slice(i, i + 20), 'remove');
            expulsos += Math.min(20, paraExpulsar.length - i);
          } catch {}
          await new Promise((r) => setTimeout(r, 500));
        }
        await responder(`💥 Nuke concluído: ${expulsos} membro(s) expulso(s).`);
        return;
      }

      // !sairgp — a bot sai do grupo (só o dono).
      if (comando === 'sairgp' || comando === 'sairdogrupo') {
        if (!souDono) {
          await responder('👋 Só o dono pode mandar a Sants sair do grupo.');
          return;
        }
        if (!ehGrupo(chatId)) {
          await responder('👋 Esse comando só funciona em grupo.');
          return;
        }
        await responder('👋 Saindo do grupo, mestre. Até mais!');
        await sock.groupLeave(chatId).catch(() => {});
        return;
      }

      // !entrargp <link> — a bot entra num grupo pelo link (só o dono).
      if (comando === 'entrargp' || comando === 'entrargrupo') {
        if (!souDono) {
          await responder('🚪 Só o dono pode mandar a Sants entrar num grupo.');
          return;
        }
        const codigoConvite = (args.join(' ').match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/) || [])[1]
          || (/^[A-Za-z0-9]{10,}$/.test(args[0] || '') ? args[0] : null);
        if (!codigoConvite) {
          await responder('🚪 Use: !entrargp <link do grupo>');
          return;
        }
        try {
          await sock.groupAcceptInvite(codigoConvite);
          await responder('✅ Entrei no grupo, mestre!');
        } catch {
          await responder('🚪 Não consegui entrar. O link pode ter expirado ou o grupo exige aprovação.');
        }
        return;
      }

      // !limpar — manda um texto invisível enorme para empurrar as
      // mensagens para cima e o chat ficar visualmente limpo.
      if (comando === 'limpar' || comando === 'limpargp') {
        if (!ehGrupo(chatId)) {
          await responder('🧹 O !limpar só funciona em grupo.');
          return;
        }
        const participantesLimpar = await participantesDoGrupo(sock, chatId).catch(() => []);
        if (!ehAdminOuDono(participantesLimpar)) {
          await responder('🧹 Só admins (ou o dono/subdona) podem limpar o grupo.');
          return;
        }
        const textoInvisivel = '\u200b' + '\n'.repeat(3000) + '\u200b';
        await sock.sendMessage(chatId, { text: textoInvisivel });
        await responder('🧹 Chat limpo!');
        return;
      }

      // !soadm on/off — no grupo, só admins usam o bot.
      if (comando === 'soadm' || comando === 'modoadm') {
        if (!ehGrupo(chatId)) {
          await responder('🛡️ O modo só adm só faz sentido em grupo.');
          return;
        }
        const participantesSoadm = await participantesDoGrupo(sock, chatId).catch(() => []);
        if (!ehAdminOuDono(participantesSoadm)) {
          await responder('🛡️ Só admins (ou o dono/subdona) podem ligar o modo só adm.');
          return;
        }
        const v = (args[0] || '').toLowerCase();
        const g = configGrupo(chatId);
        if (['on', '1', 'ligar', 'ativar'].includes(v)) {
          g.soAdm = true;
          salvarConfig();
          await responder('🛡️ Modo só adm ativado neste grupo. Só admins podem usar o bot agora.');
        } else if (['off', '0', 'desligar', 'desativar'].includes(v)) {
          g.soAdm = false;
          salvarConfig();
          await responder('🛡️ Modo só adm desativado neste grupo. Todo mundo pode usar o bot de novo.');
        } else {
          await responder(`🛡️ Modo só adm: ${g.soAdm ? 'ativado' : 'desativado'}.\nUse: !soadm on/off`);
        }
        return;
      }

      // !bangp [id] — bane um grupo de usar o bot (só o dono).
      // Sem id, bane o grupo onde o comando foi enviado.
      if (comando === 'bangp' || comando === 'bangrupo') {
        if (!souDono) {
          await responder('👑 Só o dono pode banir um grupo.');
          return;
        }
        const arg = (args[0] || '').replace(/[^0-9@.]/g, '');
        let gid = '';
        if (arg.includes('@g.us')) gid = arg;
        else if (/^\d+$/.test(arg)) gid = `${arg}@g.us`;
        else if (ehGrupo(chatId)) gid = chatId;
        if (!gid) {
          await responder('🚫 Use: !bangp (neste grupo) ou !bangp <id do grupo>.');
          return;
        }
        if (!CONFIG.gruposBanidos) CONFIG.gruposBanidos = [];
        if (!CONFIG.gruposBanidos.includes(gid)) {
          CONFIG.gruposBanidos.push(gid);
          salvarConfig();
        }
        await responder('🚫 Pronto! As pessoas deste grupo estão banidas de usar o bot. Só o dono continua usando. Para desbanir: !unbangp');
        return;
      }

      // !unbangp [id] — desbane as pessoas do grupo (só o dono).
      // Sem id, desbane o grupo onde o comando foi enviado — funciona
      // de dentro do próprio grupo, porque o dono nunca é bloqueado.
      if (comando === 'desbangp' || comando === 'unbangp') {
        if (!souDono) {
          await responder('👑 Só o dono pode desbanir um grupo.');
          return;
        }
        const arg = (args[0] || '').replace(/[^0-9@.]/g, '');
        let gid = '';
        if (arg.includes('@g.us')) gid = arg;
        else if (/^\d+$/.test(arg)) gid = `${arg}@g.us`;
        else if (ehGrupo(chatId)) gid = chatId;
        if (!gid) {
          await responder('✅ Use: !unbangp (neste grupo) ou !unbangp <id do grupo>.');
          return;
        }
        const antes = (CONFIG.gruposBanidos || []).length;
        CONFIG.gruposBanidos = (CONFIG.gruposBanidos || []).filter((id) => id !== gid);
        if (CONFIG.gruposBanidos.length === antes) {
          await responder(`✅ O grupo ${gid} não estava banido.`);
          return;
        }
        salvarConfig();
        await responder('✅ Grupo desbanido! Todo mundo pode usar o bot de novo.');
        return;
      }

      // !listabangp — lista os grupos banidos (só o dono).
      if (comando === 'listabangp') {
        if (!souDono) {
          await responder('👑 Só o dono pode ver a lista de grupos banidos.');
          return;
        }
        const lista = CONFIG.gruposBanidos || [];
        if (lista.length === 0) {
          await responder('✅ Nenhum grupo banido.');
          return;
        }
        await responder(`🚫 *Grupos banidos (${lista.length}):*\n${lista.map((id) => `• ${id}`).join('\n')}\n\nPara desbanir: !unbangp <id>`);
        return;
      }

      // ---- Aluguel manual por dias ----
      // O pagamento é fora do bot: o dono recebe e ativa os dias aqui.
      const idGrupoDosArgs = (listaArgs) => {
        for (const argBruto of listaArgs) {
          const arg = String(argBruto || '').replace(/[^0-9@.]/g, '');
          if (arg.includes('@g.us')) return arg;
          if (/^\d{10,}$/.test(arg)) return `${arg}@g.us`;
        }
        return ehGrupo(chatId) ? chatId : '';
      };

      // !aluguelmodo on/off — liga/desliga a exigência de aluguel (só dono).
      if (comando === 'aluguelmodo') {
        if (!souDono) {
          await responder('👑 Só o dono pode mudar o modo aluguel.');
          return;
        }
        const v = (args[0] || '').toLowerCase();
        if (['on', '1', 'ligar', 'ativar'].includes(v)) {
          CONFIG.aluguelObrigatorio = true;
          salvarConfig();
          await responder('👻 Modo aluguel ligado. Grupo sem aluguel ativo não usa comandos nem IA. Dono e subdona continuam passando.');
        } else if (['off', '0', 'desligar', 'desativar'].includes(v)) {
          CONFIG.aluguelObrigatorio = false;
          salvarConfig();
          await responder('👻 Modo aluguel desligado. A Sants volta a funcionar em todos os grupos.');
        } else {
          await responder(`👻 Modo aluguel: ${CONFIG.aluguelObrigatorio ? 'ligado' : 'desligado'}.\nUse: !aluguelmodo on/off`);
        }
        return;
      }

      // !alugar <dias> [id do grupo] / !renovar <dias> [id] — só dono.
      // Soma os dias ao tempo que ainda resta; vencido conta de agora.
      if (comando === 'alugar' || comando === 'renovar') {
        if (!souDono) {
          await responder('👑 Só o dono pode ativar ou renovar aluguel.');
          return;
        }
        const dias = Number(args[0]);
        const gid = idGrupoDosArgs(args.slice(1));
        if (!gid) {
          await responder('👻 Use dentro do grupo: !alugar <dias>\nOu no privado: !alugar <dias> <id do grupo>');
          return;
        }
        const cfgAluguel = configGrupo(gid);
        const novoAluguel = adicionarDiasAluguel(cfgAluguel.aluguel, dias);
        if (!novoAluguel) {
          await responder('👻 Use: !alugar <dias de 1 a 365>\nExemplo: !alugar 30');
          return;
        }
        cfgAluguel.aluguel = novoAluguel;
        salvarConfig();
        if (novoAluguel.vitalicio) {
          await responder('👑 Este grupo já é livre/vitalício, não precisa de aluguel.');
        } else {
          await responder(`✅ Aluguel ativado por ${dias} dia(s).\n⏳ Faltam ${formatarRestanteAluguel(statusAluguel(novoAluguel).restanteMs)}.\n📅 Vence em ${formatarDataAluguel(novoAluguel.expiraEm)}.`);
        }
        return;
      }

      // !aluguel — status do aluguel deste grupo (qualquer pessoa).
      if (comando === 'aluguel') {
        const gid = souDono ? idGrupoDosArgs(args) : (ehGrupo(chatId) ? chatId : '');
        if (!gid) {
          await responder('👻 Use !aluguel dentro do grupo para ver o status.');
          return;
        }
        await responder(textoStatusAluguel(configGrupo(gid).aluguel, {
          obrigatorio: CONFIG.aluguelObrigatorio,
          prefixo: PREFIXO,
        }));
        return;
      }

      // !cancelaraluguel [id] — remove o aluguel do grupo (só dono).
      if (comando === 'cancelaraluguel') {
        if (!souDono) {
          await responder('👑 Só o dono pode cancelar aluguel.');
          return;
        }
        const gid = idGrupoDosArgs(args);
        if (!gid) {
          await responder('👻 Use dentro do grupo: !cancelaraluguel\nOu no privado: !cancelaraluguel <id do grupo>');
          return;
        }
        configGrupo(gid).aluguel = null;
        salvarConfig();
        await responder('👻 Aluguel cancelado neste grupo.');
        return;
      }

      // !aluguelvitalicio / !grupolivre [id] — grupo do dono, sem vencimento.
      if (comando === 'aluguelvitalicio' || comando === 'grupolivre') {
        if (!souDono) {
          await responder('👑 Só o dono pode deixar um grupo livre/vitalício.');
          return;
        }
        const gid = idGrupoDosArgs(args);
        if (!gid) {
          await responder('👻 Use dentro do grupo: !grupolivre\nOu no privado: !grupolivre <id do grupo>');
          return;
        }
        configGrupo(gid).aluguel = { vitalicio: true, expiraEm: null, avisado3Dias: false, avisadoVencido: false };
        salvarConfig();
        await responder('👑 Grupo livre/vitalício. A Sants funciona aqui sem vencimento. 👻');
        return;
      }

      // !listaaluguel — grupos com aluguel ou vitalícios (só dono).
      if (comando === 'listaaluguel') {
        if (!souDono) {
          await responder('👑 Só o dono pode ver a lista de aluguéis.');
          return;
        }
        await responder(await montarListaAlugueis());
        return;
      }

      // !promover — vira admin do grupo (só admins, só em grupo).
      if (comando === 'promover' || comando === 'promote' || comando === 'seradm') {
        if (!ehGrupo(chatId)) {
          await responder('🛡️ O !promover só funciona em grupo.');
          return;
        }
        const participantes = await participantesDoGrupo(sock, chatId);
        if (!ehAdminOuDono(participantes)) {
          await responder('🛡️ Só admins do grupo podem usar o !promover.');
          return;
        }
        const alvo = extrairAlvo(msg, partes) || (comando === 'seradm' ? remetente : null);
        if (!alvo) {
          await responder('🛡️ Use: !promover @pessoa  (ou responda a mensagem dela com !promover)');
          return;
        }
        if (alvo === sock.user?.id) {
          await responder('😅 Não posso me promover, eu já sou o bot! 👻');
          return;
        }
        try {
          await sock.groupParticipantsUpdate(chatId, [alvo], 'promote');
          await responder(comandoNaturalSants ? `${fraseNatural('promover')} @${alvo.split('@')[0]} agora é admin do grupo!` : `👑 @${alvo.split('@')[0]} agora é admin do grupo!`, { mentions: [alvo] });
        } catch {
          await responder('⚠️ Não consegui promover. O bot também precisa ser admin do grupo.');
        }
        return;
      }

      // !fechargp / fechar gp — fecha o grupo: só admins mandam mensagem.
      if (comando === 'fechargp' || comando === 'fechar') {
        if (!ehGrupo(chatId)) {
          await responder('🛡️ O fechar gp só funciona em grupo.');
          return;
        }
        const participantes = await participantesDoGrupo(sock, chatId);
        if (!ehAdminOuDono(participantes)) {
          await responder('🛡️ Só admins do grupo podem fechar o grupo.');
          return;
        }
        try {
          await sock.groupSettingUpdate(chatId, 'announcement');
          await responder(comandoNaturalSants ? fraseNatural('fechar') : '🔒 Grupo fechado! Agora só os admins podem mandar mensagem.');
        } catch {
          await responder('⚠️ Não consegui fechar o grupo. O bot também precisa ser admin do grupo.');
        }
        return;
      }

      // !abrirgp / abrir gp — abre o grupo de novo: todo mundo pode falar.
      if (comando === 'abrirgp' || comando === 'abrir') {
        if (!ehGrupo(chatId)) {
          await responder('🛡️ O abrir gp só funciona em grupo.');
          return;
        }
        const participantes = await participantesDoGrupo(sock, chatId);
        if (!ehAdminOuDono(participantes)) {
          await responder('🛡️ Só admins do grupo podem abrir o grupo.');
          return;
        }
        try {
          await sock.groupSettingUpdate(chatId, 'not_announcement');
          await responder(comandoNaturalSants ? fraseNatural('abrir') : '🔓 Grupo aberto! Todo mundo pode mandar mensagem de novo.');
        } catch {
          await responder('⚠️ Não consegui abrir o grupo. O bot também precisa ser admin do grupo.');
        }
        return;
      }

      // !dono — quadro imponente com o dono e as subdonas do bot.
      if (comando === 'dono') {
        await responder(
          textoDono(CONFIG.dono, CONFIG.subdonos, CONFIG.donoExtras, PREFIXO),
          { mentions: [CONFIG.dono, ...(CONFIG.donoExtras || []), ...CONFIG.subdonos].filter(Boolean) },
        );
        return;
      }

      // !adddono — registra outro número seu como dono (só o dono).
      // Serve para quem tem dois números: os dois valem como dono
      // (saudação de mestre, proteção, comandos de dono).
      if (comando === 'adddono') {
        if (!souDono) {
          await responder('👑 Só o dono do bot pode adicionar outro número de dono.');
          return;
        }
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) {
          await responder('👑 Use: !adddono @pessoa  (ou !adddono <número com DDD>)');
          return;
        }
        if (alvo === CONFIG.dono || (CONFIG.donoExtras || []).includes(alvo)) {
          await responder('👑 Esse número já é dono do bot!');
          return;
        }
        CONFIG.donoExtras.push(alvo);
        salvarConfig();
        await responder(`👑 @${alvo.split('@')[0]} agora também é dono do bot!`, { mentions: [alvo] });
        return;
      }

      // !deldono — remove um número extra de dono (só o dono).
      // Não remove o dono principal — para trocar ele, use !setdono.
      if (comando === 'deldono') {
        if (!souDono) {
          await responder('👑 Só o dono do bot pode remover um número de dono.');
          return;
        }
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) {
          await responder('👑 Use: !deldono @pessoa  (ou !deldono <número com DDD>)');
          return;
        }
        if (alvo === CONFIG.dono) {
          await responder('👑 Esse é o dono principal — para trocar ele, use !setdono @pessoa');
          return;
        }
        CONFIG.donoExtras = (CONFIG.donoExtras || []).filter((d) => d !== alvo);
        salvarConfig();
        await responder(`👑 @${alvo.split('@')[0]} não é mais dono do bot.`, { mentions: [alvo] });
        return;
      }

      // !setdono — muda o dono do bot (só o dono atual).
      // Se ainda não tem dono, a primeira pessoa a usar vira dono —
      // por isso o primeiro !setdono precisa ser no privado com o bot,
      // nunca no grupo, ou configure DONO_BOT no Termux.
      if (comando === 'setdono') {
        if (!CONFIG.dono && ehGrupo(chatId)) {
          await responder('👑 Ainda não tem dono. O primeiro !setdono precisa ser no privado com o bot, não no grupo.');
          return;
        }
        if (CONFIG.dono && !souDono) {
          await responder('👑 Só o dono do bot pode mudar o dono. Veja quem é com !dono');
          return;
        }
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) {
          await responder('👑 Use: !setdono @pessoa  (ou responda a mensagem dela com !setdono)');
          return;
        }
        CONFIG.dono = alvo;
        salvarConfig();
        await responder(`👑 O dono do bot agora é @${alvo.split('@')[0]}!`, { mentions: [alvo] });
        return;
      }

      // !addsubdono — adiciona uma subdona (só o dono).
      if (comando === 'addsubdono') {
        if (!souDono) {
          await responder('👑 Só o dono do bot pode adicionar subdona.');
          return;
        }
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) {
          await responder('👑 Use: !addsubdono @pessoa');
          return;
        }
        if (alvo === CONFIG.dono) {
          await responder('👑 Essa pessoa já é o dono do bot!');
          return;
        }
        if (!CONFIG.subdonos.includes(alvo)) {
          CONFIG.subdonos.push(alvo);
          salvarConfig();
        }
        await responder(`🤝 @${alvo.split('@')[0]} agora é subdona do bot!`, { mentions: [alvo] });
        return;
      }

      // !delsubdono — remove uma subdona (só o dono).
      if (comando === 'delsubdono') {
        if (!souDono) {
          await responder('👑 Só o dono do bot pode remover subdona.');
          return;
        }
        const alvo = extrairAlvo(msg, partes);
        if (!alvo) {
          await responder('👑 Use: !delsubdono @pessoa');
          return;
        }
        CONFIG.subdonos = CONFIG.subdonos.filter((s) => s !== alvo);
        salvarConfig();
        await responder(`🤝 @${alvo.split('@')[0]} não é mais subdona do bot.`, { mentions: [alvo] });
        return;
      }

      // !subdonos — lista as subdonas do bot.
      if (comando === 'subdonos') {
        const lista = CONFIG.subdonos.length
          ? CONFIG.subdonos.map((s, i) => `${i + 1}. @${s.split('@')[0]}`).join('\n')
          : 'Nenhuma subdona ainda. O dono adiciona com !addsubdono @pessoa';
        await responder(`🤝 *Subdonas do Sants Bot:*\n\n${lista}`, { mentions: CONFIG.subdonos });
        return;
      }

      // !setprefix — muda o prefixo do bot (dono e subdonas).
      if (comando === 'multiprefix') { if (!souDonoOuSub) { await responder('👑 Só o dono (ou subdona) pode mexer no multiprefix.'); return; } if ((args[0]||'').toLowerCase() === 'off') CONFIG.multiprefix = []; else CONFIG.multiprefix = args.filter((a) => a.length <= 3); salvarConfig(); await responder(CONFIG.multiprefix.length ? `👑 Multiprefix ligado: ${CONFIG.multiprefix.join(' ')}` : '👑 Multiprefix desligado. Use: !multiprefix # ! . /'); return; }
      if (comando === 'setprefix') {
        if (!souDonoOuSub) {
          await responder('👑 Só o dono (ou subdona) pode mudar o prefixo do bot.');
          return;
        }
        const novo = (args[0] || '').trim();
        if (!novo || novo.length > 3) {
          await responder(`👑 Use: ${PREFIXO}setprefix <símbolo>\nExemplo: ${PREFIXO}setprefix .  (depois os comandos viram .menu, .ping...)`);
          return;
        }
        CONFIG.prefixo = novo;
        PREFIXO = novo;
        salvarConfig();
        await responder(`👑 Prefixo mudado para "${novo}"! Agora os comandos são ${novo}menu, ${novo}ping...`);
        return;
      }

      // !bc / !transmitir — transmite uma mensagem para todos os grupos
      // do bot (dono e subdonas).
      if (comando === 'bc' || comando === 'transmitir') {
        if (!souDonoOuSub) {
          await responder('👑 Só o dono (ou subdona) pode transmitir mensagem.');
          return;
        }
        const textoBc = args.join(' ').trim();
        if (!textoBc) {
          await responder('👑 Use: !bc <mensagem>\nExemplo: !bc O bot vai reiniciar às 22h!');
          return;
        }
        let grupos = {};
        try {
          grupos = await sock.groupFetchAllParticipating();
        } catch {
          await responder('⚠️ Não consegui listar os grupos do bot.');
          return;
        }
        const ids = Object.keys(grupos);
        let enviadas = 0;
        for (const gid of ids) {
          try {
            await sock.sendMessage(gid, { text: `📢 *Mensagem do dono do Sants Bot:*\n\n${textoBc}` });
            enviadas++;
          } catch {}
        }
        await responder(`📢 Transmitido para ${enviadas} de ${ids.length} grupo(s).`);
        return;
      }


      // !atualizar — baixa a versão nova do GitHub e reinicia (dono/subdona).
      if (comando === 'atualizar' || comando === 'update') {
        if (!souDonoOuSub) {
          await responder('👑 Só o dono (ou subdona) pode atualizar o bot.');
          return;
        }
        if (ATUALIZANDO_SANTS) { await responder('🔄 Já estou atualizando, mestre... Espera ela terminar e reiniciar, não precisa mandar de novo.'); return; }
        ATUALIZANDO_SANTS = true;
        await responder('🔄 Atualizando a Sants pelo GitHub, mestre...');
        try {
          let stdout;
          // fetch + reset --hard (em vez de só git pull): garante que o código
          // fique IGUAL ao do GitHub, mesmo se o pull disser "já atualizado"
          // com o código velho (branch divergente, HEAD solto, etc.).
          try {
            await execFileAsync('git', ['fetch', 'origin', 'main'], { cwd: __dirname, timeout: 120000 });
            ({ stdout } = await execFileAsync('git', ['reset', '--hard', 'origin/main'], { cwd: __dirname, timeout: 60000 }));
          } catch {
            // Primeira vez: liga a pasta ao GitHub novo e baixa tudo,
            // sem apagar config.json, .env nem a sessão (auth).
            await execFileAsync('git', ['init'], { cwd: __dirname, timeout: 60000 });
            await execFileAsync('git', ['remote', 'remove', 'origin'], { cwd: __dirname, timeout: 30000 }).catch(() => {});
            await execFileAsync('git', ['remote', 'add', 'origin', 'https://github.com/leysantos0606-png/Sants-bot-venda.git'], { cwd: __dirname, timeout: 30000 });
            await execFileAsync('git', ['fetch', 'origin', 'main'], { cwd: __dirname, timeout: 120000 });
            ({ stdout } = await execFileAsync('git', ['reset', '--hard', 'origin/main'], { cwd: __dirname, timeout: 60000 }));
          }
          try { salvarRpg(CAMINHO_RPG, RPG); salvarConfig(); salvarChoicesAtivos(); } catch {}
          await responder(`✅ Atualizado!\n${String(stdout).trim().slice(0, 500)}\nReiniciando...`);
          setTimeout(() => process.exit(0), 1500);
        } catch (erro) {
          ATUALIZANDO_SANTS = false;
          await responder(`⚠️ Não consegui atualizar pelo GitHub agora: ${String(erro.message || erro).slice(0, 300)}`);
        }
        return;
      }

      // !reiniciar / !restart — reinicia o bot (dono e subdonas).
      // O processo sai; no Termux, rode npm start de novo para ligar.
      if (comando === 'reiniciar' || comando === 'restart') {
        if (!souDonoOuSub) {
          await responder('👑 Só o dono (ou subdona) pode reiniciar o bot.');
          return;
        }
        try { salvarRpg(CAMINHO_RPG, RPG); salvarConfig(); salvarChoicesAtivos(); } catch {}
        await responder('🔄 Reiniciando o Sants Bot... Rode npm start de novo no Termux para ligar.');
        setTimeout(() => process.exit(0), 1000);
        return;
      }

      // Comando desconhecido com o prefixo — ajuda rápida, sem gastar IA.
      const sugestao = sugerirComando(comando); await responder(sugestao ? `❓ Você quis dizer ${PREFIXO}${sugestao}? 👻` : `❓ Esse comando eu não conheço, mortal! Digite ${PREFIXO}menu para ver os comandos. 👻`);
    } catch (erro) {
      console.error('Erro ao processar comando:', erro);
      try {
        await responder('⚠️ Ocorreu um erro ao processar o comando. Tente de novo.');
      } catch (erroResposta) {
        // Se o socket caiu, responder também falha — não gera rejeição solta.
        console.error('Não consegui responder o erro (socket caiu?):', erroResposta.message);
      }
    }
  });
}

iniciar().catch((erro) => {
  console.error('Falha ao iniciar o bot:', erro);
  process.exit(1);
});
