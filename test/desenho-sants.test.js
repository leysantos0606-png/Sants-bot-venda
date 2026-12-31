import assert from 'node:assert';
import { TEMAS_DESENHO_SANTS, VISUAL_FAMILIA_SANTS, promptDesenhoSants, urlDesenhoSants, gerarDesenhoSants, gerarDesenhoGemini, chavesImagemSants } from '../desenho-sants.js';

// Família reconhecível: visual fixo de cada um
assert.match(VISUAL_FAMILIA_SANTS.sants, /turquoise twin-tails/);
assert.match(VISUAL_FAMILIA_SANTS.sants, /lantern/);
assert.match(VISUAL_FAMILIA_SANTS.haru, /beanie/);
assert.match(VISUAL_FAMILIA_SANTS.mae, /mother/);
assert.match(VISUAL_FAMILIA_SANTS.mestre, /red hair/);
assert.match(VISUAL_FAMILIA_SANTS.mestre, /clean-shaven/);

// Todo tema: Sants presente, de frente, sem silhueta/costas/texto
assert.ok(TEMAS_DESENHO_SANTS.length >= 8);
for (const [tema, cena] of TEMAS_DESENHO_SANTS) {
  assert.ok(tema.length > 5, tema);
  const prompt = promptDesenhoSants(cena);
  assert.match(prompt, /turquoise twin-tails/, tema);
  assert.match(prompt, /facing the viewer/, tema);
  assert.match(prompt, /visible expressive faces/, tema);
  assert.match(prompt, /no silhouette/, tema);
  assert.match(prompt, /no back view/, tema);
  assert.match(prompt, /no watermark/, tema);
  assert.doesNotMatch(prompt, /crayon drawing by a child|naive art/, tema);
}
// Tema da família: os quatro juntos
const familia = TEMAS_DESENHO_SANTS[0][1];
for (const trecho of [/turquoise twin-tails/, /beanie/, /mother/, /red hair/, /holding hands/, /full moon/]) {
  assert.match(familia, trecho);
}

// URL: imagem grande, modelo bom
const url = urlDesenhoSants('teste', 42);
assert.match(url, /width=1024&height=1024/);
assert.match(url, /model=flux/);
assert.match(url, /seed=42/);

// Geração: aceita JPEG grande, rejeita lixo e tenta outra seed
const jpegGrande = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(40000, 7)]);
let chamadas = 0;
const buscar = async () => {
  chamadas++;
  const buf = chamadas === 1 ? Buffer.from('erro') : jpegGrande;
  return { ok: chamadas > 1, arrayBuffer: async () => buf };
};
const img = await gerarDesenhoSants(TEMAS_DESENHO_SANTS[0], { seed: 1, buscar, env: {} });
assert.ok(img && img.length > 30000);
assert.equal(chamadas, 2);

// Falha total: null (cai no auto-retrato de texto, sem travar)
const semImg = await gerarDesenhoSants(TEMAS_DESENHO_SANTS[0], {
  seed: 1, env: {},
  buscar: async () => { throw new Error('rede'); },
});
assert.equal(semImg, null);

// Gemini de imagem: chave do env, parse do inlineData, sem chave = null
assert.deepEqual(chavesImagemSants({ GEMINI_API_KEYS: 'a,b', GEMINI_API_KEY: 'a' }), ['a', 'b']);
assert.equal(await gerarDesenhoGemini('x', { env: {}, buscar: async () => { throw new Error('nao chama'); } }), null);
const pngFalso = Buffer.alloc(40000, 9).toString('base64');
let urlGemini = '';
const imgGemini = await gerarDesenhoGemini('familia', {
  env: { GEMINI_API_KEY: 'chave-teste' },
  buscar: async (url, op) => {
    urlGemini = url;
    assert.equal(op.headers['x-goog-api-key'], 'chave-teste');
    assert.match(op.body, /responseModalities/);
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { data: pngFalso } }] } }] }) };
  },
});
assert.match(urlGemini, /gemini-2\.5-flash-image:generateContent/);
assert.equal(imgGemini.length, 40000);

console.log('DESENHO_SANTS_OK', TEMAS_DESENHO_SANTS.length, 'temas');
