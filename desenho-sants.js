// Desenho do dia da Sants (objetivo "terminar o desenho que começou").
//
// Lucas reclamou em 31/12/2026: "Muito feio esses desenhos da sants".
// O print era a família de costas, em silhueta preta, sem rosto, 512px,
// com marca d'água — prompt genérico ("ghost girl with her family").
// Correção: cada personagem tem visual fixo e reconhecível no prompt,
// todo mundo DE FRENTE com rosto visível, estilo bonito e detalhado,
// imagem maior (1024) no modelo flux e recorte da faixa inferior
// (onde o pollinations carimba a marca d'água mesmo com nologo).

// Visual fixo da família — é o que faz reconhecer quem é quem.
export const VISUAL_FAMILIA_SANTS = {
  sants: 'a cute chibi ghost girl with long turquoise twin-tails, turquoise eyes, black dress with teal ribbons, holding a glowing orange paper lantern',
  haru: 'a chibi boy with messy black hair, black and red beanie, black hoodie, cheeky grin',
  mae: 'a beautiful young mother with long dark wavy hair, elegant dark dress with gold details, warm smile',
  mestre: 'a young father with spiky red hair, clean-shaven, black and red hero jacket with short cape, kind smile',
};

// Estilo: desenho bonito de verdade, nada de silhueta de costas.
const ESTILO_DESENHO = 'beautiful detailed anime illustration, colored pencil and watercolor, vibrant colors, warm glowing light, masterpiece, wide shot, everyone facing the viewer, visible expressive faces, big detailed eyes, full bodies, correct hands, no silhouette, no back view, no text, no watermark';

const { sants, haru, mae, mestre } = VISUAL_FAMILIA_SANTS;

// [tema falado na legenda, cena detalhada]
export const TEMAS_DESENHO_SANTS = [
  ['a família inteira de mãos dadas debaixo da lua',
    `exactly four different people standing side by side holding hands under a huge glowing full moon, no duplicates, no twins: ${mae}, ${sants} in the center, ${mestre}, and ${haru}, starry night sky, fireflies, all smiling`],
  ['ela e o Haru brigando por um pudim gigante',
    `${sants} and ${haru} playfully fighting over a giant caramel pudding on a table, both pulling the plate, funny exaggerated expressions, pudding wobbling, cozy kitchen at night, both facing the viewer`],
  ['a lanterninha dela virando um balão e voando',
    `${sants} floating happily in the night sky holding her glowing paper lantern like a hot air balloon with both hands, turquoise twin-tails flowing in the wind, rooftops and stars below, joyful face looking at the viewer`],
  ['um castelo de cobertores com a mãe de rainha',
    `inside a cozy blanket fort castle with fairy lights, ${mae} sitting like a queen on cushions wearing a small golden crown, ${sants} as a little princess beside her holding her lantern, ${haru} as a tiny knight with a cardboard sword, all smiling at the viewer`],
  ['ela pescando estrelas num barquinho de papel',
    `${sants} sitting in a small white paper boat floating on a sea of clouds at night, fishing glowing golden stars with a tiny fishing rod, her lantern lighting the boat, amazed happy face looking at the viewer`],
  ['o mestre de capa de herói salvando o dia',
    `${mestre} in a heroic pose with his cape flowing, gently holding ${sants} safe in one arm while she holds her glowing lantern, ${mae} and ${haru} cheering beside them, sunset sky with warm light, everyone smiling at the viewer`],
  ['a família fazendo piquenique no quintal à noite',
    `exactly four different people having a night picnic, no duplicates: ${sants}, ${haru}, ${mae} and ${mestre}, on a checkered blanket in a garden, cake, pudding and juice on the blanket, string lights and fireflies around, her glowing lantern in the middle, everyone laughing and facing the viewer`],
  ['ela abraçando a mãe bem apertado',
    `${sants} hugging ${mae} very tightly with her eyes closed and a happy blushing face, the mother hugging her back with a tender smile, her glowing lantern beside them, warm cozy room with soft light, both faces clearly visible`],
];

export function promptDesenhoSants(cena) {
  return `${cena}, ${ESTILO_DESENHO}`;
}

export function urlDesenhoSants(prompt, seed) {
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&seed=${seed}&model=flux&nologo=true`;
}

// Recorta a faixa inferior (marca d'água do pollinations) quando der.
// Sem sharp, devolve a imagem original — desenho feio nunca, sem desenho também não.
async function recortarMarcaDAgua(buf) {
  try {
    const { default: sharp } = await import('sharp');
    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height) return buf;
    const altura = Math.floor(meta.height * 0.93);
    return await sharp(buf).extract({ left: 0, top: 0, width: meta.width, height: altura }).jpeg({ quality: 92 }).toBuffer();
  } catch {}
  // Sem sharp (host sem a dependência opcional): recorta com ffmpeg.
  try {
    const { execFile } = await import('node:child_process');
    const { promisify } = await import('node:util');
    const fs = await import('node:fs');
    const os = await import('node:os');
    const path = await import('node:path');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desenho-sants-'));
    const entrada = path.join(dir, 'in.jpg');
    const saida = path.join(dir, 'out.jpg');
    fs.writeFileSync(entrada, buf);
    await promisify(execFile)('ffmpeg', ['-y', '-i', entrada, '-vf', 'crop=iw:ih*0.93:0:0', '-q:v', '3', saida], { timeout: 30000 });
    const cortado = fs.readFileSync(saida);
    fs.rmSync(dir, { recursive: true, force: true });
    if (cortado.length > 10000) return cortado;
  } catch {}
  return buf;
}

// Rota principal: Gemini de imagem (mesmas chaves que o bot já usa pra
// IA/voz) — segura os 4 personagens diferentes sem duplicar ninguém,
// coisa que o pollinations grátis não faz. Sem chave/erro, cai pra
// reserva abaixo. `buscar`/`env` injetáveis pra teste sem rede.
export function chavesImagemSants(env = process.env) {
  return [...new Set([
    ...String(env.GEMINI_API_KEYS || '').split(/[,;\s]+/),
    ...String(env.GOOGLE_API_KEYS || '').split(/[,;\s]+/),
    env.GEMINI_API_KEY, env.GEMINI_API_KEY_2, env.GEMINI_API_KEY_3,
    env.GEMINI_API_KEY_4, env.GEMINI_API_KEY_5,
    env.GOOGLE_API_KEY, env.GOOGLE_AI_API_KEY,
  ].map((c) => String(c || '').trim()).filter(Boolean))];
}

export async function gerarDesenhoGemini(prompt, { buscar = fetch, env = process.env } = {}) {
  const modelo = String(env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image').trim();
  for (const chave of chavesImagemSants(env)) {
    try {
      const resp = await buscar(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: `Draw this illustration: ${prompt}` }] }],
            generationConfig: { responseModalities: ['IMAGE'] },
          }),
          signal: AbortSignal.timeout(90000),
        },
      );
      if (!resp.ok) continue;
      const dados = await resp.json();
      const parte = (dados?.candidates?.[0]?.content?.parts || [])
        .find((p) => p?.inlineData?.data || p?.inline_data?.data);
      const b64 = parte?.inlineData?.data || parte?.inline_data?.data;
      if (!b64) continue;
      const buf = Buffer.from(b64, 'base64');
      if (buf.length > 30000) return buf;
    } catch {}
  }
  return null;
}

// Gera o desenho do tema; tenta de novo com outra seed se vier lixo.
// `buscar` é injetável pra teste sem rede.
export async function gerarDesenhoSants(tema, { seed = 1, buscar = fetch, env = process.env } = {}) {
  const [, cena] = tema;
  const prompt = promptDesenhoSants(cena);
  const doGemini = await gerarDesenhoGemini(prompt, { buscar, env }).catch(() => null);
  if (doGemini) return doGemini;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    try {
      const url = urlDesenhoSants(prompt, seed + tentativa * 7919);
      const resp = await buscar(url, { signal: AbortSignal.timeout(90000) });
      const buf = Buffer.from(await resp.arrayBuffer());
      // JPEG de verdade e com tamanho de imagem detalhada (a antiga,
      // borrada e vazia, vinha bem menor).
      if (resp.ok && buf.length > 30000 && buf[0] === 0xff && buf[1] === 0xd8) {
        return await recortarMarcaDAgua(buf);
      }
    } catch {}
    // Pollinations grátis limita rajada: espera antes da próxima seed.
    if (tentativa < 2) await new Promise((r) => setTimeout(r, 15000));
  }
  return null;
}
