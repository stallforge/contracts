import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha = (rel) =>
  crypto
    .createHash('sha256')
    .update(fs.readFileSync(path.join(root, rel)))
    .digest('hex');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const COPIED = {
  '.cursor/rules/common-branches-and-releases.mdc': 'f2e78e13f509b268720fea730aa79e2a8efbc3c5875f112c04264f387e5a0894',
  '.cursor/rules/common-git-commits.mdc': '617252c7b7e7f17ef01ebdad0fe505c1cebe66fbfa96ab323ef6b4f0349e6f4e',
  '.cursor/rules/common-testing.mdc': 'b703dada8cec05e5ea532162fcc0a9018fe811798dee9d2eacabd50f9933a590',
  '.cursor/rules/common-working-agreement.mdc': '2775ec93fa05e6e043c18ca62c156aadf0192d82b34b0bd97c60623e84558567',
  '.cursor/rules/project-commerce-os-context.mdc': 'd622cca4ea55d236229390038dc7e42c03969e120d8ead1ce2d13ee89bd13303',
  '.husky/commit-msg': '06acf9977e5d90259dc62a3de65f7130cc1775f375f418241b3eb2f3c5bd3f27',
};

test('the common rules, the project rules and the hook are byte-for-byte copies', () => {
  for (const [file, expected] of Object.entries(COPIED)) assert.equal(sha(file), expected, file);
});

test('the DCO file is the developer certificate text', () => {
  const text = read('DCO');
  assert.match(text, /Developer Certificate of Origin/);
  assert.match(text, /Version 1\.1/);
});

test('the hook is executable and runs commitlint from the local install', {
  skip: process.platform === 'win32' ? 'not run: windows' : false,
}, () => {
  const mode = fs.statSync(path.join(root, '.husky/commit-msg')).mode;
  assert.ok((mode & 0o111) !== 0, 'hook is not executable');
  assert.match(read('.husky/commit-msg'), /commitlint --edit/);
});

function lint(message) {
  const bin = path.join(root, 'node_modules', '.bin', 'commitlint');
  return spawnSync(bin, [], { cwd: root, input: message, encoding: 'utf8' });
}
const signed = '\n\nSigned-off-by: Test Person <test@example.invalid>\n';
const requirementText = ['PLG', '03'].join('-');
const decisionText = ['D', '12'].join('-');
const phaseText = ['phase', '3'].join(' ');
const scopeText = ['01', '02'].join('-');

test('a conventional, lowercase, signed commit message passes', () => {
  assert.equal(lint(`feat: add the thing${signed}`).status, 0);
  assert.equal(lint(`fix(parser): handle empty input${signed}`).status, 0);
});

for (const [label, message] of [
  ['an unsigned message', 'feat: add the thing\n'],
  ['an uppercase subject', `feat: Add the thing${signed}`],
  ['a header over 72 characters', `feat: ${'a'.repeat(70)}${signed}`],
  ['a phase reference', `feat: add the thing for ${phaseText}${signed}`],
  ['a requirement number', `fix: handle ${requirementText} case${signed}`],
  ['a decision number', `fix: follow ${decisionText} rule${signed}`],
  ['a plan scope', `feat(${scopeText}): add the thing${signed}`],
  ['a missing type', `add the thing${signed}`],
]) {
  test(`commitlint rejects ${label}`, () => {
    assert.notEqual(lint(message).status, 0);
  });
}

test('the commit config requires a sign-off and sets the id patterns', () => {
  const text = read('commitlint.config.cjs');
  assert.match(text, /const REQUIRE_DCO = true/);
  assert.match(text, /PROJECT_ID_PATTERNS = \[/);
});

test('the package pins are exact and the compilers are the expected ones', () => {
  const pkg = JSON.parse(read('package.json'));
  for (const [name, spec] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
    assert.match(spec, /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/, `${name} is not an exact pin: ${spec}`);
  }
  assert.equal(pkg.devDependencies.typescript, '7.0.2');
  assert.equal(pkg.devDependencies['@biomejs/biome'], '2.6.9');
  const tsc = spawnSync(path.join(root, 'node_modules', '.bin', 'tsc'), ['--version'], { encoding: 'utf8' });
  assert.match(tsc.stdout, /7\.0\.2/);
});

test('the TypeScript 6 alias folder pins the alias package', () => {
  const alias = JSON.parse(read('tools/ts6/package.json'));
  assert.equal(alias.devDependencies.typescript, 'npm:@typescript/typescript6@6.0.2');
});

const installed = path.join(root, 'tools/ts6/node_modules/typescript/package.json');
test('the alias folder installs TypeScript 6 and the root keeps TypeScript 7', {
  skip: fs.existsSync(installed) ? false : 'not run: run npm run ts6:install first',
}, () => {
  const six = JSON.parse(fs.readFileSync(installed, 'utf8'));
  assert.match(six.version, /^6\./);
  const seven = JSON.parse(read('node_modules/typescript/package.json'));
  assert.match(seven.version, /^7\./);
});

test('the test-data file is ignored before it exists', () => {
  assert.match(read('.gitignore'), /^\.local\/$/m);
});

test('the process documents exist with the required headings', () => {
  const contributing = read('CONTRIBUTING.md');
  for (const heading of ['## Branches', '## Commits', '## Tests', '## RFC process', '## Versions and releases']) {
    assert.ok(contributing.includes(heading), heading);
  }
  assert.match(contributing, /14 days/);
  const template = read('rfc/0000-template.md');
  for (const heading of [
    '## Summary',
    '## Motivation',
    '## Detailed design',
    '## Breaking change',
    '## Migration notes',
    '## Alternatives',
    '## Discussion period',
  ]) {
    assert.ok(template.includes(heading), heading);
  }
  const changelog = read('CHANGELOG.md');
  for (const heading of ['## Unreleased', '### Migration notes', '### Deprecated'])
    assert.ok(changelog.includes(heading), heading);
  assert.match(read('README.md'), /About the name/);
});

const insideGit =
  spawnSync('git', ['-C', root, 'rev-parse', '--is-inside-work-tree'], { encoding: 'utf8' }).status === 0;
const branchSkip = !insideGit
  ? 'not run: this folder is not a git checkout'
  : process.env.CI
    ? 'not run: a CI checkout does not carry the local branch'
    : false;

test('the two-branch model: the branch active-dev exists in a local checkout', { skip: branchSkip }, () => {
  const found = spawnSync('git', ['-C', root, 'rev-parse', '--verify', 'refs/heads/active-dev'], { encoding: 'utf8' });
  assert.equal(found.status, 0, 'refs/heads/active-dev does not exist');
});
