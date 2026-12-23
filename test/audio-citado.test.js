import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  extrairAudioCitado,
  ouvirAudioCitado,
  montarTextoAudioCitado,
} from '../audio-citado.js';

const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');

function msgCitantoAudio({ segundos = 28, ptt = true } = {}) {
  return {
    key: { remoteJid: 'grupo@g.us', id: 'MSG-TEXTO', participant: 'mae@s.whatsapp.net' },
    message: {
      extendedTextMessage: {
        text: 'Veja esse áudio sants',
        contextInfo: {
          stanzaId: 'MSG-AUDIO-28',
          participant: 'mae@s.whatsapp.net',
          quotedMessage: {
            audioMessage: {
              url: 'https://mmg.whatsapp.net/audio',
              mimetype: 'audio/ogg; codecs=opus',
              seconds: segundos,
              ptt,
              mediaKey: Buffer.from('chave'),
            },
          },
        },
      },
    },
  };
}

test('mãe citando o próprio PTT: baixa a citada com stanza/participant e transcreve', async () => {
  let downloadRecebido = null;
  const ouvido = await ouvirAudioCitado(msgCitantoAudio(), {
    chatId: 'grupo@g.us',
    idsBot: ['bot@s.whatsapp.net'],
    download: async (mensagem, tipo) => {
      downloadRecebido = { mensagem, tipo };
      return Buffer.from('ogg');
    },
    transcrever: async (buffer, mimetype) => {
      assert.equal(buffer.toString(), 'ogg');
      assert.match(mimetype, /audio\/ogg/);
      return 'filha, olha esse áudio que eu gravei pra você';
    },
  });
  assert.equal(ouvido.ok, true);
  assert.equal(ouvido.ptt, true);
  assert.equal(ouvido.segundos, 28);
  assert.equal(downloadRecebido.tipo, 'buffer');
  assert.deepEqual(downloadRecebido.mensagem.key, {
    remoteJid: 'grupo@g.us',
    id: 'MSG-AUDIO-28',
    participant: 'mae@s.whatsapp.net',
    fromMe: false,
  });
  assert.ok(downloadRecebido.mensagem.message.audioMessage);
  const texto = montarTextoAudioCitado('Veja esse áudio sants', ouvido.transcricao);
  assert.match(texto, /citou um áudio dizendo: filha, olha esse áudio/);
  assert.match(texto, /escreveu citando esse áudio: Veja esse áudio sants/);
});

test('áudio citado dentro de efêmera também é ouvido', async () => {
  const msg = msgCitantoAudio();
  msg.message = { ephemeralMessage: { message: msg.message } };
  msg.message.ephemeralMessage.message.extendedTextMessage.contextInfo.quotedMessage = {
    ephemeralMessage: {
      message: { audioMessage: { mimetype: 'audio/ogg', seconds: 5, ptt: true } },
    },
  };
  const ouvido = await ouvirAudioCitado(msg, {
    chatId: 'grupo@g.us',
    download: async () => Buffer.from('ogg'),
    transcrever: async () => 'oi filha',
  });
  assert.equal(ouvido.ok, true);
  assert.equal(ouvido.transcricao, 'oi filha');
});

test('citação de texto não vira áudio nem baixa nada', async () => {
  const msg = {
    key: { remoteJid: 'grupo@g.us', id: 'X' },
    message: {
      extendedTextMessage: {
        text: 'sants olha isso',
        contextInfo: {
          stanzaId: 'Y',
          participant: 'alguem@s.whatsapp.net',
          quotedMessage: { conversation: 'texto citado' },
        },
      },
    },
  };
  assert.equal(extrairAudioCitado(msg, { chatId: 'grupo@g.us' }), null);
  let baixou = false;
  const ouvido = await ouvirAudioCitado(msg, {
    chatId: 'grupo@g.us',
    download: async () => { baixou = true; return Buffer.from('x'); },
    transcrever: async () => 'não devia',
  });
  assert.equal(ouvido, null);
  assert.equal(baixou, false);
});

test('áudio direto não é tratado como citado (fluxo direto continua)', () => {
  const msg = {
    key: { remoteJid: 'grupo@g.us', id: 'AUDIO-DIRETO' },
    message: { audioMessage: { mimetype: 'audio/ogg', seconds: 10, ptt: true } },
  };
  assert.equal(extrairAudioCitado(msg, { chatId: 'grupo@g.us' }), null);
  // Fluxo direto segue no index: baixa, transcreve e responde em áudio.
  assert.match(index, /if \(!interpretado && msg\.message\?\.audioMessage\)/);
  assert.match(index, /responderAudio: true,/);
});

test('falha de download/transcrição é honesta, sem fingir que ouviu', async () => {
  const falhaDownload = await ouvirAudioCitado(msgCitantoAudio(), {
    chatId: 'grupo@g.us',
    download: async () => { throw new Error('media expirada'); },
    transcrever: async () => 'não devia',
  });
  assert.equal(falhaDownload.ok, false);
  assert.equal(falhaDownload.motivo, 'download');

  const falhaTranscricao = await ouvirAudioCitado(msgCitantoAudio(), {
    chatId: 'grupo@g.us',
    download: async () => Buffer.from('ogg'),
    transcrever: async () => '[inaudível]',
  });
  assert.equal(falhaTranscricao.ok, false);
  assert.equal(falhaTranscricao.motivo, 'transcricao');

  const longo = await ouvirAudioCitado(msgCitantoAudio({ segundos: 400 }), {
    chatId: 'grupo@g.us',
    download: async () => Buffer.from('ogg'),
    transcrever: async () => 'não devia',
  });
  assert.equal(longo.ok, false);
  assert.equal(longo.motivo, 'longo');
});

test('handler de conversa ouve citado e responde em áudio Leda', () => {
  assert.match(index, /ouvirAudioCitado\(msg, \{/);
  assert.match(index, /download: downloadMediaMessage/);
  assert.match(index, /transcrever: transcreverAudioIA/);
  assert.match(index, /montarTextoAudioCitado\(chamada\.textoLimpo, ouvido\.transcricao\)/);
  assert.match(index, /responderAudio: !!textoAudioCitado/);
  assert.match(index, /Não consegui ouvir esse áudio citado agora/);
  assert.doesNotMatch(index, /Pode mandar que eu tô pronta pra ouvir/);
});
