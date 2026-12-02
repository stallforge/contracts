import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { BOOTSTRAP_FILES, bootstrap, installCommand, SHARED_DEV_TOOLS } from '../tools/bootstrap-repo.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const fresh = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-'));

test('every listed file exists in this repository', () => {
  for (const file of BOOTSTRAP_FILES) assert.ok(fs.existsSync(path.join(root, file)), file);
});

test('a bootstrap copies every file byte for byte', () => {
  const target = fresh();
  const results = bootstrap({ target });
  assert.ok(results.every((item) => item.action === 'copied'));
  for (const file of BOOTSTRAP_FILES) assert.equal(sha(path.join(target, file)), sha(path.join(root, file)), file);
});

test('a second run leaves existing files alone and force overwrites them', () => {
  const target = fresh();
  bootstrap({ target });
  fs.writeFileSync(path.join(target, 'biome.json'), '{}');
  assert.ok(bootstrap({ target }).every((item) => item.action === 'exists'));
  assert.equal(fs.readFileSync(path.join(target, 'biome.json'), 'utf8'), '{}');
  assert.ok(bootstrap({ target, force: true }).every((item) => item.action === 'overwritten'));
  assert.equal(sha(path.join(target, 'biome.json')), sha(path.join(root, 'biome.json')));
});

test('a dry run writes nothing', () => {
  const target = fresh();
  assert.ok(bootstrap({ target, dryRun: true }).every((item) => item.action === 'would-copy'));
  assert.deepEqual(fs.readdirSync(target), []);
});

test('the hook stays executable after the copy', {
  skip: process.platform === 'win32' ? 'not run: windows' : false,
}, () => {
  const target = fresh();
  bootstrap({ target });
  assert.ok((fs.statSync(path.join(target, '.husky/commit-msg')).mode & 0o111) !== 0);
});

test('the install command names every shared tool with an exact version', () => {
  const line = installCommand();
  for (const name of SHARED_DEV_TOOLS) assert.match(line, new RegExp(`${name.replace('/', '\\/')}@\\d+\\.\\d+\\.\\d+`));
  assert.ok(line.startsWith('npm install --save-dev --save-exact '));
});

test('a missing target is refused', () => {
  assert.throws(() => bootstrap({}), /target/);
});
