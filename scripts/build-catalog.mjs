#!/usr/bin/env node
// Builds site/data/catalog.js (and site/icons/) from the GitHub organization.
//
//   node scripts/build-catalog.mjs [--notes all|public|none] [--no-icons]
//
// Token: GITHUB_TOKEN / GH_TOKEN, otherwise `gh auth token` (the GitHub CLI login).
// The token needs read access to the organization's repositories (private ones included).
//
// Which repositories become programs:
//   1. catalog.config.json "programs"  -> always shown, with the Korean name/description given there
//   2. catalog.config.json "exclude"   -> never shown
//   3. everything else is classified from its files and releases:
//        release with an .exe/.zip/.apk/... asset   -> program (category "auto")
//        sdkconfig / platformio.ini / *.ioc / *.ino -> firmware (hidden)
//        *.kicad_pro / *.kicad_pcb / *.kicad_sch    -> circuit  (hidden)
//        no code language at all                    -> other    (hidden)
//        anything else with code                    -> program (category "auto")
//      Auto-added programs are listed at the end of the run so they can be curated in the config.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site');
const cfg = JSON.parse(readFileSync(join(ROOT, 'catalog.config.json'), 'utf8'));
// catalog.local.json (git-ignored): exclusions whose names must not appear in the public repository.
const LOCAL = join(ROOT, 'catalog.local.json');
const local = existsSync(LOCAL) ? JSON.parse(readFileSync(LOCAL, 'utf8')) : {};
const ORG = cfg.org;

const argv = process.argv.slice(2);
const argVal = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const NOTES = argVal('--notes') || cfg.releaseNotes || 'all'; // all | public | none
const ICONS = !argv.includes('--no-icons');
if (!['all', 'public', 'none'].includes(NOTES)) throw new Error(`--notes must be all, public or none (got ${NOTES})`);

function getToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  try {
    return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    throw new Error('No GitHub token: set GITHUB_TOKEN or log in with `gh auth login`.');
  }
}
const TOKEN = getToken();

async function gh(path, { accept = 'application/vnd.github+json', method = 'GET', body, raw = false } = {}) {
  const url = path.startsWith('http') ? path : `https://api.github.com${path}`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        Accept: accept,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'program-catalog-builder',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 404 || res.status === 409) return null; // missing / empty repository
    if ((res.status >= 500 || res.status === 429) && attempt < 4) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      continue;
    }
    if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${await res.text()}`);
    if (raw) return Buffer.from(await res.arrayBuffer());
    const text = await res.text();
    const ct = res.headers.get('content-type') || '';
    return { data: ct.includes('json') ? JSON.parse(text) : text, link: res.headers.get('link') };
  }
}

async function paginate(path) {
  const out = [];
  let next = path;
  while (next) {
    const r = await gh(next);
    if (!r) break;
    out.push(...r.data);
    const m = /<([^>]+)>;\s*rel="next"/.exec(r.link || '');
    next = m ? m[1] : null;
  }
  return out;
}

async function pool(items, size, fn) {
  const results = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (i < items.length) {
      const k = i++;
      results[k] = await fn(items[k], k);
    }
  }));
  return results;
}

const PROGRAM_ASSET = /\.(exe|msi|zip|7z|apk|aab|appx|msix|msixbundle|appxbundle|dmg|pkg|appimage|deb|rpm)$|\.(zip|7z)\.\d{3}$/i;
const FIRMWARE_FILE = /(^|\/)(sdkconfig(\.defaults)?|platformio\.ini|idf_component\.yml|[^/]+\.ioc|\.cproject|[^/]+\.ino)$/i;
const CIRCUIT_FILE = /\.(kicad_pro|kicad_pcb|kicad_sch)$/i;

function classify(repo, files, releases) {
  if (releases.some((r) => r.assets.some((a) => PROGRAM_ASSET.test(a.name)))) return 'program';
  if (files.some((f) => FIRMWARE_FILE.test(f))) return 'firmware';
  if (files.some((f) => CIRCUIT_FILE.test(f))) return 'circuit';
  if (!repo.language) return 'other';
  return 'program';
}

function pickIcon(files, sizes) {
  const bad = /(node_modules|_internal|(^|\/)tests?\/|(^|\/)docs?\/|screenshot|e2e\/|mocks?\/|\.history)/i;
  const rank = (f) => {
    const name = f.split('/').pop().toLowerCase();
    const base = name.replace(/\.(png|svg|ico)$/, '');
    const order = ['icon', 'app-icon', 'app_icon', 'appicon', 'logo', 'adaptive-icon', 'favicon'];
    const r = order.indexOf(base);
    return (r < 0 ? 99 : r) + (name.endsWith('.ico') ? 50 : 0); // .ico only when there is no png/svg
  };
  const cands = files
    .filter((f) => /(^|\/)(icon|app[-_]?icon|logo|adaptive-icon|favicon)\.(png|svg|ico)$/i.test(f) && !bad.test(f))
    .filter((f) => (sizes.get(f) || 0) > 600 && (sizes.get(f) || 0) < 600_000)
    .sort((a, b) => rank(a) - rank(b) || a.split('/').length - b.split('/').length || a.length - b.length);
  return cands[0] || null;
}

const slimAsset = (a) => ({ name: a.name, size: a.size, url: a.browser_download_url, downloads: a.download_count, updatedAt: a.updated_at });

async function main() {
  const t0 = Date.now();
  console.log(`Organization: ${ORG}  (release notes: ${NOTES}${ICONS ? '' : ', no icons'})`);
  const repos = (await paginate(`/orgs/${ORG}/repos?per_page=100&type=all`)).filter((r) => !r.archived);
  console.log(`${repos.length} repositories`);

  const curated = new Map(cfg.programs.map((p) => [p.repo, p]));
  const merged = new Map(); // repo -> program it is folded into
  for (const p of cfg.programs) for (const a of p.alsoRepos || []) merged.set(a, p.repo);
  const excludedByConfig = { ...(cfg.exclude || {}), ...(local.exclude || {}) };
  const excludePatterns = [...(cfg.excludePatterns || []), ...(local.excludePatterns || [])].map((s) => new RegExp(s, 'i'));
  const isExcluded = (name) => Boolean(excludedByConfig[name]) || excludePatterns.some((re) => re.test(name));
  for (const name of curated.keys()) if (!repos.some((r) => r.name === name)) console.warn(`! config program not found in organization: ${name}`);

  const scanned = await pool(repos, 8, async (repo) => {
    const [tree, rels] = await Promise.all([
      gh(`/repos/${ORG}/${repo.name}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`),
      gh(`/repos/${ORG}/${repo.name}/releases?per_page=30`),
    ]);
    const blobs = tree ? tree.data.tree.filter((e) => e.type === 'blob') : [];
    const files = blobs.map((e) => e.path);
    const sizes = new Map(blobs.map((e) => [e.path, e.size]));
    const releases = (rels ? rels.data : []).filter((r) => !r.draft);
    return { repo, files, sizes, releases };
  });

  const programs = [];
  const excluded = { circuit: [], firmware: [], other: [], config: [], merged: [] };
  const autoAdded = [];

  for (const { repo, files, sizes, releases } of scanned) {
    if (isExcluded(repo.name)) { excluded.config.push(repo.name); continue; } // wins over "programs"
    const conf = curated.get(repo.name);
    if (!conf) {
      if (merged.has(repo.name)) { excluded.merged.push(repo.name); continue; }
      if (repo.fork) { excluded.other.push(repo.name); continue; }
      const kind = classify(repo, files, releases);
      if (kind !== 'program') { excluded[kind].push(repo.name); continue; }
      autoAdded.push(repo.name);
    }

    // Newest first; a pre-release never outranks a full release.
    releases.sort((a, b) => (a.prerelease - b.prerelease) || new Date(b.published_at) - new Date(a.published_at));
    const showNotes = NOTES === 'all' || (NOTES === 'public' && !repo.private);
    const rel = releases.slice(0, 12).map((r, i) => ({
      tag: r.tag_name,
      name: r.name || r.tag_name,
      publishedAt: r.published_at,
      url: r.html_url,
      prerelease: r.prerelease,
      assets: r.assets.map(slimAsset),
      notesHtml: null,
      _body: i === 0 && showNotes ? r.body || '' : '',
    }));

    programs.push({
      repo: repo.name,
      name: conf?.name || repo.name,
      abbr: conf?.abbr || null,
      desc: conf?.desc || repo.description || '',
      category: conf?.category || 'auto',
      platforms: conf?.platforms || [],
      web: conf?.web || (repo.homepage && /^https?:/.test(repo.homepage) ? repo.homepage : null),
      links: conf?.links || [],
      alsoRepos: conf?.alsoRepos || [],
      private: repo.private,
      url: repo.html_url,
      language: repo.language,
      defaultBranch: repo.default_branch,
      pushedAt: repo.pushed_at,
      sourceZip: files.length ? `${repo.html_url}/archive/refs/heads/${repo.default_branch}.zip` : null,
      auto: !conf,
      icon: null,
      releases: rel,
      _iconPath: conf && conf.icon === false ? null : (conf?.icon || pickIcon(files, sizes)),
      _iconPicked: !conf?.icon,
    });
  }

  // Release notes -> HTML through GitHub's own (sanitizing) Markdown renderer.
  await pool(programs, 4, async (p) => {
    const r = p.releases[0];
    if (r && r._body.trim()) {
      const res = await gh('/markdown', { method: 'POST', body: { text: r._body, mode: 'gfm', context: `${ORG}/${p.repo}` } });
      r.notesHtml = res ? res.data : null;
    }
    for (const x of p.releases) delete x._body;
  });

  // App icons, copied next to the page so private repositories' images still show.
  // Files are only rewritten when their bytes change, so a run with nothing new touches nothing.
  const iconDir = join(SITE, 'icons');
  mkdirSync(iconDir, { recursive: true });
  const keepIcons = new Set();
  if (ICONS) {
    const got = await pool(programs, 4, async (p) => {
      if (!p._iconPath) return null;
      const enc = p._iconPath.split('/').map(encodeURIComponent).join('/');
      const buf = await gh(`/repos/${ORG}/${p.repo}/contents/${enc}?ref=${encodeURIComponent(p.defaultBranch)}`, { accept: 'application/vnd.github.raw', raw: true });
      return buf ? { p, buf, hash: createHash('sha1').update(buf).digest('hex') } : null;
    });
    // An icon picked automatically that several repositories share byte for byte is a
    // framework's template icon (e.g. Expo's default), not the app's own: show initials instead.
    const seen = new Map();
    for (const g of got) if (g) seen.set(g.hash, (seen.get(g.hash) || 0) + 1);
    for (const g of got) {
      if (!g || (g.p._iconPicked && seen.get(g.hash) > 1)) continue;
      const ext = (g.p._iconPath.match(/\.(svg|ico|png)$/i) || [, 'png'])[1].toLowerCase();
      const file = `${g.p.repo}.${ext}`;
      const path = join(iconDir, file);
      if (!existsSync(path) || !readFileSync(path).equals(g.buf)) writeFileSync(path, g.buf);
      keepIcons.add(file);
      g.p.icon = `icons/${file}`;
    }
  }
  for (const f of readdirSync(iconDir)) if (!keepIcons.has(f)) rmSync(join(iconDir, f), { force: true });
  for (const p of programs) { delete p._iconPath; delete p._iconPicked; }

  const catalog = {
    generatedAt: new Date().toISOString(),
    org: ORG,
    title: cfg.title,
    subtitle: cfg.subtitle,
    releaseNotes: NOTES,
    categories: cfg.categories,
    programs,
    excluded: Object.fromEntries(Object.entries(excluded).map(([k, v]) => [k, v.length])),
  };
  mkdirSync(join(SITE, 'data'), { recursive: true });
  const outFile = join(SITE, 'data', 'catalog.js');
  const strip = (c) => JSON.stringify({ ...c, generatedAt: null });
  let previous = null;
  try { previous = JSON.parse(/window\.CATALOG = ([\s\S]*);\s*$/.exec(readFileSync(outFile, 'utf8'))[1]); } catch { /* first build */ }
  const unchanged = previous && strip(previous) === strip(catalog);
  if (unchanged) {
    console.log('\nCatalog unchanged since the last build: site/data/catalog.js left as it was.');
  } else {
    writeFileSync(
      outFile,
      `// Generated by scripts/build-catalog.mjs - do not edit by hand.\nwindow.CATALOG = ${JSON.stringify(catalog, null, 1)};\n`,
      'utf8',
    );
  }

  const withRel = programs.filter((p) => p.releases.length).length;
  console.log(`\nPrograms: ${programs.length} (${withRel} with releases), icons: ${programs.filter((p) => p.icon).length}`);
  console.log(`Hidden: circuit ${excluded.circuit.length}, firmware ${excluded.firmware.length}, other ${excluded.other.length}, config ${excluded.config.length}, merged ${excluded.merged.length}`);
  if (argv.includes('--verbose')) {
    for (const [k, v] of Object.entries(excluded)) console.log(`  ${k}: ${v.join(', ')}`);
    for (const p of programs) console.log(`  + ${p.repo}  icon=${p.icon || '-'}  releases=${p.releases.length}`);
  }
  if (autoAdded.length) {
    console.log(`\nAuto-added (not in catalog.config.json yet - add a Korean name/description or exclude them):`);
    for (const n of autoAdded) console.log(`  - ${n}`);
  }
  console.log(`\n${unchanged ? 'Checked' : 'Wrote site/data/catalog.js'} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

main().catch((e) => { console.error(e); process.exit(1); });
