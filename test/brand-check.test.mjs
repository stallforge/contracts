import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { brand, brandLiterals } from '../src/brand/index.mjs';
import { findBrandViolations } from '../tools/brand-check.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function scratch(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'brand-check-'));
  for (const [name, text] of Object.entries(files)) {
    const full = path.join(dir, name);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, text);
  }
  return dir;
}

test('the brand module has four fields, no domain, and the scope starts with an at sign', () => {
  assert.deepEqual(Object.keys(brand).sort(), ['cliName', 'displayName', 'packageScope', 'slug']);
  for (const key of ['displayName', 'slug', 'packageScope', 'cliName']) {
    assert.equal(typeof brand[key], 'string');
    assert.ok(brand[key].length > 0, key);
  }
  assert.ok(brand.packageScope.startsWith('@'));
  assert.ok(Object.isFrozen(brand));
});

test('brandLiterals returns distinct lowercase strings, longest first', () => {
  const literals = brandLiterals();
  assert.equal(new Set(literals).size, literals.length);
  for (const item of literals) assert.equal(item, item.toLowerCase());
  for (let i = 1; i < literals.length; i += 1) assert.ok(literals[i - 1].length >= literals[i].length);
});

test('the real repository has no brand literal outside the brand module and the metadata allow-list', () => {
  assert.deepEqual(findBrandViolations(root), []);
});

test('negative control: the name in a source file is found with its line and kind', () => {
  const dir = scratch({ 'src/thing.mjs': `const a = 1;\nconst name = '${brand.slug}';\n` });
  const violations = findBrandViolations(dir);
  assert.equal(violations.length, 1);
  assert.equal(violations[0].file, 'src/thing.mjs');
  assert.equal(violations[0].line, 2);
  assert.equal(violations[0].kind, 'source');
});

test('detection ignores case and covers workflow files', () => {
  const dir = scratch({
    'tools/x.mjs': `// ${brand.displayName.toUpperCase()}\n`,
    '.github/workflows/a.yml': `name: ${brand.slug}\n`,
  });
  assert.deepEqual(
    findBrandViolations(dir)
      .map((item) => item.file)
      .sort(),
    ['.github/workflows/a.yml', 'tools/x.mjs'],
  );
});

test('the brand module and the metadata allow-list may carry the name', () => {
  const dir = scratch({
    'src/brand/index.mjs': `export const a = '${brand.slug}';\n`,
    'README.md': `About the name: ${brand.displayName}\n`,
    'CHANGELOG.md': `## Unreleased ${brand.slug}\n`,
    'package.json': `{"name": "${brand.packageScope}/x"}\n`,
    'package-lock.json': `{"name": "${brand.packageScope}/x"}\n`,
    'repos.json': `{"scope": "${brand.packageScope}"}\n`,
    '.cursor/rules/x.mdc': `${brand.displayName}\n`,
  });
  assert.deepEqual(findBrandViolations(dir), []);
});

test('negative control: a metadata file that is not on the allow-list is found', () => {
  const dir = scratch({ 'specs/a.md': `About ${brand.displayName}\n`, 'fixtures/x.json': `{"a": "${brand.slug}"}\n` });
  const violations = findBrandViolations(dir);
  assert.deepEqual(violations.map((item) => [item.file, item.kind]).sort(), [
    ['fixtures/x.json', 'metadata'],
    ['specs/a.md', 'metadata'],
  ]);
});

test('node_modules is not scanned', () => {
  const dir = scratch({ 'node_modules/dep/index.mjs': `x = '${brand.slug}'\n` });
  assert.deepEqual(findBrandViolations(dir), []);
});
