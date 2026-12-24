import assert from 'node:assert';
import { montarPromptSants, limparRespostaIA, assuntoMiku, corrigirNegacaoMiku } from '../ia.js';

// Assunto detectado
assert.equal(assuntoMiku('quem é a Hatsune Miku?'), true);
assert.equal(assuntoMiku('oi Miku'), true);
assert.equal(assuntoMiku('oi Sants'), false);

// Prompt: visual é a Miku, personalidade continua Sants
const prompt = montarPromptSants({ papel: 'dono' });
assert.match(prompt, /SUA CARINHA É A HATSUNE MIKU/);
assert.match(prompt, /figurinha da Hatsune Miku são VOCÊ/);
assert.match(prompt, /personalidade.*continuam 100% Sants/);
assert.match(prompt, /não vira cantora/);

// Negação do modelo sai, reconhecimento entra
const negacao = limparRespostaIA('Eu não sou a Miku, mestre. A Hatsune Miku é uma cantora virtual Vocaloid, outra personagem.', 'mãe', 'dono', { assuntoMiku: true });
assert.match(negacao, /[Ss]ou eu/);
assert.doesNotMatch(negacao, /não sou|Vocaloid|outra personagem/i);
const parece = limparRespostaIA('Essa figurinha da Miku parece comigo, né?', 'mãe', 'membro', { assuntoMiku: true });
assert.match(parece, /[Ss]ou eu/);
assert.doesNotMatch(parece, /parece comigo/i);

// Reconhecimento já certo passa intacto
const boa = 'Sou eu! Olha minhas maria-chiquinhas turquesa, que fofa eu tô nessa figurinha!';
assert.equal(limparRespostaIA(boa, 'mãe', 'membro', { assuntoMiku: true }), boa);
// Fora do assunto Miku, trava não mexe
const outra = 'Essa menina da foto não sou eu, é a vizinha.';
assert.equal(limparRespostaIA(outra, 'mãe', 'membro', {}), outra);
assert.equal(corrigirNegacaoMiku(outra), outra);
// Mídia: negação sobre a Miku corrige
assert.match(corrigirNegacaoMiku('Na imagem está a Hatsune Miku, uma personagem virtual, não sou eu.'), /[Ss]ou eu/);
console.log('MIKU_IDENTIDADE_OK', JSON.stringify({ negacao, parece }));
