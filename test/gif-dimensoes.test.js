import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
const fn = index.slice(index.indexOf('function dimensoesGif'), index.indexOf('/** Lê um GIF do cache'));
const dimensoesGif = eval(`(${fn.replace('function dimensoesGif', 'function')})`);

function mp4ComTkhd(width, height) {
  const size = 100;
  const buf = Buffer.alloc(size + 8);
  buf.writeUInt32BE(size, 0);
  buf.write('tkhd', 4, 'ascii');
  buf.writeUInt32BE(width * 65536, size - 8);
  buf.writeUInt32BE(height * 65536, size - 4);
  return buf;
}

test('GIF retrato/paisagem: dimensoes reais do MP4', () => {
  assert.deepEqual(dimensoesGif(mp4ComTkhd(480, 960)), { width: 480, height: 960 });
  assert.deepEqual(dimensoesGif(mp4ComTkhd(640, 200)), { width: 640, height: 200 });
  assert.deepEqual(dimensoesGif(Buffer.from('x')), {});
});

test('todo envio gifPlayback leva width/height e conversao tem largura minima 480', () => {
  const envios = index.match(/gifPlayback: true/g) || [];
  const comDimensoes = index.match(/gifPlayback: true, \.\.\.dimensoesGif\(/g) || [];
  assert.equal(comDimensoes.length, envios.length);
  assert.ok(index.includes("scale=w='max(480,trunc(iw/2)*2)':h=-2"));
});
