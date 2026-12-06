#!/usr/bin/env node
// Rebuilds the catalog and publishes site/ to the gh-pages branch (GitHub Pages).
//
//   node scripts/deploy.mjs [--skip-build] [--fresh] [--message "commit message"]
//
// --fresh replaces the gh-pages history with a single commit (force push), e.g. after removing
// something that must not stay reachable in older deploys.
//
// The published site is public, so the catalog is always rebuilt with release notes
// limited to public repositories (--notes public).
// The gh-pages checkout lives outside OneDrive: DEPLOY_DIR, default C:\Temp\bynarical-programs-gh-pages.
// Pushes use the GitHub CLI login (gh auth git-credential), so no Git Credential Manager prompt.

import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site');
const REPO = process.env.DEPLOY_REPO || 'Bynarical/Bynarical-Programs';
const BRANCH = 'gh-pages';
const DIR = process.env.DEPLOY_DIR
  || (process.platform === 'win32' ? 'C:\\Temp\\bynarical-programs-gh-pages' : join(tmpdir(), 'bynarical-programs-gh-pages'));

const argv = process.argv.slice(2);
const mi = argv.indexOf('--message');
const message = mi >= 0 ? argv[mi + 1] : `Deploy catalog ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`;

const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
const AUTH = ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential'];
const git = (...args) => execFileSync('git', [...AUTH, ...args], { cwd: DIR, env, stdio: 'inherit' });
const gitOut = (...args) => execFileSync('git', [...AUTH, ...args], { cwd: DIR, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

if (!argv.includes('--skip-build')) {
  execFileSync(process.execPath, [join(ROOT, 'scripts', 'build-catalog.mjs'), '--notes', 'public'], { stdio: 'inherit' });
}
if (!existsSync(join(SITE, 'data', 'catalog.js'))) throw new Error('site/data/catalog.js is missing: run scripts/build-catalog.mjs first.');

const FRESH = argv.includes('--fresh');
if (FRESH) rmSync(DIR, { recursive: true, force: true });
mkdirSync(DIR, { recursive: true });
if (!existsSync(join(DIR, '.git'))) {
  git('init', '-q');
  git('remote', 'add', 'origin', `https://github.com/${REPO}.git`);
}

let remoteHasBranch = true;
try { gitOut('ls-remote', '--exit-code', '--heads', 'origin', BRANCH); } catch { remoteHasBranch = false; }
if (remoteHasBranch && !FRESH) {
  git('fetch', '-q', '--depth', '1', 'origin', BRANCH);
  git('checkout', '-q', '-f', '-B', BRANCH, 'FETCH_HEAD');
} else {
  git('checkout', '-q', '-f', '--orphan', BRANCH);
}

for (const name of readdirSync(DIR)) if (name !== '.git') rmSync(join(DIR, name), { recursive: true, force: true });
cpSync(SITE, DIR, { recursive: true });
writeFileSync(join(DIR, '.nojekyll'), '');

git('add', '-A');
if (!gitOut('status', '--porcelain')) {
  console.log('\nNothing changed since the last deploy.');
} else {
  git('commit', '-q', '-m', message);
  git('push', '-q', ...(FRESH ? ['--force'] : []), 'origin', `HEAD:${BRANCH}`);
  const [owner, name] = REPO.split('/');
  console.log(`\nPublished to ${BRANCH}: https://${owner.toLowerCase()}.github.io/${name}/ (GitHub Pages takes about a minute to update)`);
}
