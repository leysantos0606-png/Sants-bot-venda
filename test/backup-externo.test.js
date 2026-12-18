import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { gerarZip } from '../backup-externo.js';

test('zip inclui dados e nunca .env/auth', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-'));
  fs.writeFileSync(path.join(dir, 'config.json'), '{"dono":"x"}');
  fs.writeFileSync(path.join(dir, 'rpg.json'), '{}');
  fs.writeFileSync(path.join(dir, '.env'), 'SEGREDO');
  fs.mkdirSync(path.join(dir, 'auth'));
  fs.writeFileSync(path.join(dir, 'auth', 'creds.json'), '{}');
  const { zip, arquivos } = gerarZip(dir);
  assert.ok(arquivos.includes('config.json') && arquivos.includes('rpg.json'));
  assert.ok(!arquivos.some((a) => a.includes('.env') || a.startsWith('auth')));
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
});
