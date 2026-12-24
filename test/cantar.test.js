import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  pedidoCantarNatural, promptLetraCanto, limparLetraCanto, letraReservaCanto,
  instrucaoCantoSants, gerarCantoSants, podeCantar, marcarCanto,
  gerarBaseMusicalWav, duracaoWavSeg, COOLDOWN_CANTAR_MS,
} from '../cantar.js';
import { gerarAudioSants, chavesGemini } from '../ia.js';

test('pedido natural de cantar com e sem tema', () => {
  assert.deepEqual(pedidoCantarNatural('Sants canta uma música pra mim'), { tema: '' });
  assert.deepEqual(pedidoCantarNatural('Sants, canta sobre o Flamengo'), { tema: 'o flamengo' });
  assert.deepEqual(pedidoCantarNatural('canta pra mim sobre a mãe'), { tema: 'a mae' });
  assert.deepEqual(pedidoCantarNatural('quero te ouvir cantando'), { tema: '' });
  assert.equal(pedidoCantarNatural('ele canta muito bem'), null);
  assert.equal(pedidoCantarNatural('não canta agora'), null);
  assert.equal(pedidoCantarNatural('#cantar flamengo'), null);
});

test('letra original: prompt proíbe cópia e pede refrão marcante', () => {
  const prompt = promptLetraCanto('Flamengo', 'dono');
  assert.match(prompt, /100% ORIGINAL/);
  assert.match(prompt, /PROIBIDO copiar/);
  assert.match(prompt, /refrão de 2 versos bem marcante/);
  assert.match(prompt, /nada de dizer que vai cantar ou gerar voz/i);
  const limpa = limparLetraCanto('Título: X\n[Refrão]\n"Brilha lanterninha 🎵"\nCanta comigo\n');
  assert.equal(limpa, 'Brilha lanterninha\nCanta comigo');
  assert.ok(letraReservaCanto('o mar').split('\n').length >= 8);
});

test('instrução TTS manda cantar com melodia e ritmo, sem anunciar', () => {
  const instrucao = instrucaoCantoSants();
  assert.match(instrucao, /CANTE de verdade, não leia/);
  assert.match(instrucao, /melodia/);
  assert.match(instrucao, /92 batidas por minuto/);
  assert.match(instrucao, /não anuncie/);
});

test('cooldown anti-spam, dono/mãe isentos', () => {
  const agora = 1_000_000;
  marcarCanto('grupo:membro', { agora });
  assert.equal(podeCantar('grupo:membro', { agora: agora + 1000 }).pode, false);
  assert.equal(podeCantar('grupo:membro', { agora: agora + COOLDOWN_CANTAR_MS }).pode, true);
  marcarCanto('grupo:dono', { isento: true, agora });
  assert.equal(podeCantar('grupo:dono', { isento: true, agora }).pode, true);
});

test('base musical local é WAV válido com duração pedida', () => {
  const wav = gerarBaseMusicalWav(10);
  assert.equal(wav.subarray(0, 4).toString(), 'RIFF');
  assert.ok(Math.abs(duracaoWavSeg(wav) - 10) < 0.1);
  assert.ok(wav.length > 400_000);
});

test('gerarCantoSants compõe, canta e tenta 3x sem cair pra texto', async () => {
  let tentativas = 0;
  const canto = await gerarCantoSants({
    tema: 'lanterna',
    comporLetra: async () => 'verso um\nverso dois\nverso três\nverso quatro\nrefrão gruda\nrefrão gruda',
    gerarAudio: async (letra) => {
      tentativas++;
      assert.match(letra, /refrão gruda/);
      if (tentativas < 3) throw new Error('Gemini TTS respondeu 429: quota');
      return { audio: Buffer.from('audio'), mimetype: 'audio/wav' };
    },
  });
  assert.equal(tentativas, 3);
  assert.equal(canto.audio.toString(), 'audio');
  const reserva = await gerarCantoSants({
    tema: 'mar',
    comporLetra: async () => { throw new Error('IA fora'); },
    gerarAudio: async () => ({ audio: Buffer.from('x'), mimetype: 'audio/wav' }),
  });
  assert.match(reserva.letra, /mar/);
});

test('chaves Gemini configuradas rotacionam sem repetir', () => {
  assert.deepEqual(
    chavesGemini({ GEMINI_API_KEYS: 'a, b;a', GEMINI_API_KEY_2: 'c', GOOGLE_API_KEY: 'b' }),
    ['a', 'b', 'c'],
  );
});

function respostaErro(status, mensagem) {
  return { ok: false, status, json: async () => ({ error: { message: mensagem } }) };
}
function respostaAudio() {
  const pcm = Buffer.alloc(2400);
  return {
    ok: true, status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { data: pcm.toString('base64'), mimeType: 'audio/L16;rate=24000' } }] } }] }),
  };
}

test('429 rotaciona modelo/chave com backoff e mantém Leda', async () => {
  const chamadas = [];
  const esperas = [];
  const gerado = await gerarAudioSants('oi', {
    env: { GEMINI_API_KEYS: 'chave1,chave2' },
    dormir: async (ms) => { esperas.push(ms); },
    fetchImpl: async (url, opcoes) => {
      chamadas.push([url, opcoes.headers['x-goog-api-key'], JSON.parse(opcoes.body)]);
      if (chamadas.length <= 6) return respostaErro(429, 'quota exceeded, retryDelay: 2s');
      return respostaAudio();
    },
  });
  assert.equal(gerado.mimetype, 'audio/wav');
  assert.ok(chamadas.length > 6, 'rodada 2 depois do backoff');
  assert.deepEqual(esperas, [2000]);
  assert.equal(new Set(chamadas.map((c) => c[1])).size, 2, 'usou as duas chaves');
  assert.ok(new Set(chamadas.map((c) => c[0])).size >= 3, 'rotacionou modelos');
  assert.equal(chamadas[0][2].generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Leda');
});

test('quota em tudo cai na reserva grátis em áudio, nunca texto', async () => {
  const gerado = await gerarAudioSants('Oi, sou a Sants!', {
    env: { GEMINI_API_KEY: 'chave1' },
    dormir: async () => {},
    fetchImpl: async (url) => {
      if (String(url).includes('translate_tts')) {
        return { ok: true, status: 200, arrayBuffer: async () => Buffer.from('mp3-reserva') };
      }
      return respostaErro(429, 'quota exceeded');
    },
  });
  assert.equal(gerado.reserva, true);
  assert.equal(gerado.mimetype, 'audio/mpeg');
  assert.equal(gerado.audio.toString(), 'mp3-reserva');
});

test('cantar usa prompt de canto no TTS', async () => {
  let corpo = null;
  await gerarAudioSants('brilha lanterninha', {
    cantar: true,
    env: { GEMINI_API_KEY: 'chave1' },
    fetchImpl: async (url, opcoes) => { corpo = JSON.parse(opcoes.body); return respostaAudio(); },
  });
  assert.match(corpo.contents[0].parts[0].text, /CANTE de verdade/);
  assert.match(corpo.contents[0].parts[0].text, /brilha lanterninha/);
});

test('index nunca expõe erro de voz nem cai pra texto quando era áudio', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.doesNotMatch(index, /\(voz falhou:/);
  assert.doesNotMatch(index, /Não consegui gerar o áudio agora/);
  assert.match(index, /enviarAudioPedirDeNovo/);
  assert.match(index, /comando === 'cantar'/);
  assert.doesNotMatch(index, /gerando (minha )?voz/i);
});
