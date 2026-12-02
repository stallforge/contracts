// Installs the shared rules and tooling set into a new repository.
// Usage: node tools/bootstrap-repo.mjs --target <folder> [--dry-run] [--force] [--print-install]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const SOURCE_ROOT = path.resolve(here, '..');

export const BOOTSTRAP_FILES = [
  '.cursor/rules/common-branches-and-releases.mdc',
  '.cursor/rules/common-git-commits.mdc',
  '.cursor/rules/common-testing.mdc',
  '.cursor/rules/common-working-agreement.mdc',
  '.cursor/rules/project-commerce-os-context.mdc',
  '.husky/commit-msg',
  'commitlint.config.cjs',
  'DCO',
  'biome.json',
  '.gitignore',
];

export const SHARED_DEV_TOOLS = [
  '@biomejs/biome',
  '@commitlint/cli',
  '@commitlint/config-conventional',
  'husky',
  'typescript',
  '@types/node',
];

// Returns [{ file, action }] with action 'copied', 'would-copy', 'exists' or 'overwritten'.
export function bootstrap({ target, dryRun = false, force = false, source = SOURCE_ROOT }) {
  if (!target) throw new Error('target folder is required');
  const results = [];
  for (const file of BOOTSTRAP_FILES) {
    const from = path.join(source, file);
    const to = path.join(target, file);
    const present = fs.existsSync(to);
    if (present && !force) {
      results.push({ file, action: 'exists' });
      continue;
    }
    if (dryRun) {
      results.push({ file, action: 'would-copy' });
      continue;
    }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    if (file === '.husky/commit-msg') fs.chmodSync(to, 0o755);
    results.push({ file, action: present ? 'overwritten' : 'copied' });
  }
  return results;
}

// One npm command that installs the same exact versions this repository uses.
export function installCommand(source = SOURCE_ROOT) {
  const pkg = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));
  const versions = { ...pkg.dependencies, ...pkg.devDependencies };
  const specs = SHARED_DEV_TOOLS.map((name) => {
    if (!versions[name]) throw new Error(`${name} is not pinned in package.json`);
    return `${name}@${versions[name]}`;
  });
  return `npm install --save-dev --save-exact ${specs.join(' ')}`;
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const at = argv.indexOf('--target');
  if (argv.includes('--print-install')) {
    console.log(installCommand());
  } else {
    const target = at >= 0 ? path.resolve(argv[at + 1] ?? '') : '';
    for (const item of bootstrap({ target, dryRun: argv.includes('--dry-run'), force: argv.includes('--force') })) {
      console.log(`${item.action}: ${item.file}`);
    }
  }
}
