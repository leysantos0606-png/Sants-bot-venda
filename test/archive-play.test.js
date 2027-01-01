import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { arquivoArchiveConfere, baixarArchivePlay } from '../archive-play.js';

test('archive: arquivo confere pelo nome/titulo e numero obrigatorio', () => {
  assert.equal(arquivoArchiveConfere(
    'QUANDO EU TOMO GIN DE 10',
    'MC Neguinho do Morro - Quando Eu Tomo Gin de 10.mp3',
    'Quando Eu Tomo Gin de 10',
  ), true);
  // Sem o numero 10 nao e a mesma musica.
  assert.equal(arquivoArchiveConfere(
    'QUANDO EU TOMO GIN DE 10', 'Quando Eu Tomo Gin.mp3', 'Gin',
  ), false);
  assert.equal(arquivoArchiveConfere(
    'Bloco Frenetico', 'outra-musica.mp3', 'Album qualquer',
  ), false);
});

function fetchMockArchive() {
  const mp3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(200000, 1)]);
  return async (url) => {
    const u = String(url);
    if (u.includes('advancedsearch.php')) {
      return {
        ok: true,
        json: async () => ({
          response: {
            docs: [{ identifier: 'item-gin', title: 'Quando Eu Tomo Gin de 10' }],
          },
        }),
      };
    }
    if (u.includes('/metadata/')) {
      return {
        ok: true,
        json: async () => ({
          metadata: { title: 'Quando Eu Tomo Gin de 10', creator: 'MC Neguinho do Morro' },
          files: [
            { name: 'outra faixa.mp3', size: '3000000', length: '180' },
            { name: 'Quando Eu Tomo Gin de 10.mp3', size: '3421404', length: '168' },
            { name: 'Quando Eu Tomo Gin de 10 64k.mp3', size: '900000', length: '168' },
          ],
        }),
      };
    }
    if (u.includes('/download/')) {
      assert.match(decodeURIComponent(u), /Quando Eu Tomo Gin de 10\.mp3$/);
      return { ok: true, arrayBuffer: async () => mp3 };
    }
    throw new Error(`url inesperada ${u}`);
  };
}

test('archive: baixa o arquivo certo do item e grava na base', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sants-archive-'));
  const base = path.join(dir, '.play-teste');
  const res = await baixarArchivePlay({
    termo: 'QUANDO EU TOMO GIN DE 10', base, fetchImpl: fetchMockArchive(),
  });
  assert.equal(res.ext, '.mp3');
  assert.equal(res.duracao, 168);
  assert.equal(res.titulo, 'Quando Eu Tomo Gin de 10');
  assert.ok(fs.statSync(`${base}.mp3`).size > 100000);
});

test('archive: sem resultado e erro honesto, nao baixa nada', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sants-archive-'));
  const base = path.join(dir, '.play-teste');
  const fetchVazio = async () => ({
    ok: true, json: async () => ({ response: { docs: [] } }),
  });
  await assert.rejects(
    baixarArchivePlay({ termo: 'GIN DE 10 Henry Freitas', base, fetchImpl: fetchVazio }),
    /archive sem resultado/,
  );
  assert.equal(fs.existsSync(`${base}.mp3`), false);
});
