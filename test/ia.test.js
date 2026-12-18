import test from 'node:test';
import assert from 'node:assert/strict';
import { nomeProvedorIA, provedoresIA, responderComIA, transcreverAudioIA } from '../ia.js';

const claudeEnv = { ANTHROPIC_API_KEY: 'anthropic-test' };

test('Claude fica disponível como provedor opcional e pode ser priorizado', () => {
  const env = { GEMINI_API_KEY: 'gemini-test', GROQ_API_KEY: 'groq-test', ...claudeEnv, IA_PROVEDOR: 'claude' };
  assert.deepEqual(provedoresIA(env), ['claude', 'gemini', 'groq']);
  assert.equal(nomeProvedorIA(env), 'Claude');
});

test('Claude recebe a personalidade Sants e devolve o texto do bloco de resposta', async () => {
  let requisicao;
  const resultado = await responderComIA({
    texto: 'Oi, Sants!',
    env: claudeEnv,
    fetchImpl: async (url, options) => {
      requisicao = { url, options, body: JSON.parse(options.body) };
      return new Response(JSON.stringify({ content: [{ type: 'text', text: 'Oi! Tô aqui, mestre 👻' }] }), { status: 200 });
    },
  });

  assert.equal(requisicao.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(requisicao.options.headers['x-api-key'], 'anthropic-test');
  assert.equal(requisicao.body.model, 'claude-haiku-5-5');
  assert.equal(requisicao.body.max_tokens, 450);
  assert.match(requisicao.body.system, /Você é a Sants/);
  assert.deepEqual(requisicao.body.messages, [{ role: 'user', content: 'Oi, Sants!' }]);
  assert.equal(resultado.provedor, 'claude');
  assert.equal(resultado.texto, 'Oi! Tô aqui, mestre 👻');
});

test('se Claude falhar, a Sants tenta o próximo provedor configurado', async () => {
  const env = { ...claudeEnv, GEMINI_API_KEY: 'gemini-test', IA_PROVEDOR: 'claude' };
  const urls = [];
  const resultado = await responderComIA({
    texto: 'Oi',
    env,
    fetchImpl: async (url) => {
      urls.push(url);
      if (url.includes('anthropic.com')) {
        return new Response(JSON.stringify({ error: { message: 'temporariamente indisponível' } }), { status: 429 });
      }
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Voltei pela lanterna.' }] } }] }), { status: 200 });
    },
  });
  assert.equal(urls.length, 2);
  assert.match(urls[0], /anthropic\.com/);
  assert.match(urls[1], /generativelanguage\.googleapis\.com/);
  assert.equal(resultado.provedor, 'gemini');
  assert.equal(resultado.texto, 'Voltei pela lanterna.');
});

test('Claude sozinho não é usado como transcritor de áudio', async () => {
  let chamouRede = false;
  await assert.rejects(
    transcreverAudioIA(Buffer.from('audio'), 'audio/ogg', {
      env: claudeEnv,
      fetchImpl: async () => { chamouRede = true; throw new Error('não devia ser chamado'); },
    }),
    (erro) => erro.codigo === 'IA_AUDIO_SEM_PROVEDOR',
  );
  assert.equal(chamouRede, false);
});
