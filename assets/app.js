(() => {
  'use strict';

  const C = window.CATALOG;
  const $ = (sel, root = document) => root.querySelector(sel);

  if (!C || !Array.isArray(C.programs)) {
    $('main').prepend($('#tpl-error').content.cloneNode(true));
    return;
  }

  // ---------- small helpers ----------
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) e.append(kid.nodeType ? kid : String(kid));
    return e;
  }
  const ICONS = {
    windows: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 5.5 10.5 4.4v7.1H3zM11.5 4.3 21 3v8.5h-9.5zM3 12.5h7.5v7.1L3 18.5zM11.5 12.5H21V21l-9.5-1.3z"/></svg>',
    android: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.6 9.48 19.44 6.3a.38.38 0 0 0-.66-.38l-1.86 3.22a11.4 11.4 0 0 0-9.84 0L5.22 5.92a.38.38 0 1 0-.66.38L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52M7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5m10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5"/></svg>',
    web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>',
    python: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>',
    kicad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>',
    server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
    zip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M11 6h1M11 9h1M11 12h1M10.5 15h2v3h-2z"/></svg>',
    down: '<svg class="arrow" viewBox="0 0 24 24"><path d="M12 4v12M6.5 11 12 16.5 17.5 11M5 20h14"/></svg>',
    out: '<svg class="arrow" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    github: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  };
  const icon = (name) => { const t = document.createElement('template'); t.innerHTML = ICONS[name] || ICONS.file; return t.content.firstChild; };

  const PLATFORMS = {
    windows: 'Windows',
    android: 'Android',
    web: '웹',
    python: 'Python',
    kicad: 'KiCad',
    server: '서버',
    mac: 'macOS',
    linux: 'Linux',
  };
  const PLAT_ORDER = Object.keys(PLATFORMS);

  const cats = new Map((C.categories || []).map((c) => [c.id, c]));
  const catLabel = (id) => (cats.get(id) || { label: id }).label;
  const catVar = (id) => `--cat: var(--c-${/^[a-z0-9]+$/.test(id) ? id : 'etc'}, var(--c-etc))`;

  const fmtSize = (b) => {
    if (!b && b !== 0) return '';
    if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(1)} GB`;
    if (b >= 1024 ** 2) return `${(b / 1024 ** 2).toFixed(b >= 100 * 1024 ** 2 ? 0 : 1)} MB`;
    return `${Math.max(1, Math.round(b / 1024))} KB`;
  };
  const pad = (n) => String(n).padStart(2, '0');
  const fmtDate = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const ago = (iso) => {
    const days = (Date.now() - new Date(iso).getTime()) / 86400000;
    if (days < 1) return '오늘';
    if (days < 2) return '어제';
    if (days < 7) return `${Math.floor(days)}일 전`;
    if (days < 31) return `${Math.floor(days / 7)}주 전`;
    if (days < 365) return `${Math.max(1, Math.floor(days / 30.4))}개월 전`;
    return `${Math.floor(days / 365)}년 전`;
  };
  const isNew = (iso) => (Date.now() - new Date(iso).getTime()) / 86400000 <= 14;

  function initials(name) {
    if (/^[가-힣]/.test(name)) return name.replace(/[^가-힣]/g, '').slice(0, 2);
    const words = name.split(/[\s\-_()·]+/).filter((w) => /^[A-Za-z0-9]/.test(w));
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    const w = words[0] || name;
    if (w.length <= 3 && w === w.toUpperCase()) return w;
    return w.slice(0, 2);
  }

  // ---------- what a release file is ----------
  function describe(name) {
    const n = name.toLowerCase();
    const m = n.match(/\.(zip|7z)\.(\d{3})$/);
    if (m) return { split: true, part: Number(m[2]), base: name.slice(0, -4), plat: 'windows' };
    if (/\.(blockmap|yml|yaml|sha256|sha512|sig|asc)$/.test(n)) return { skip: true };
    if (n.endsWith('.apk')) return { plat: 'android', label: 'Android 앱', hint: 'APK', rank: 5, icon: 'android' };
    if (n.endsWith('.exe')) {
      if (/portable/.test(n)) return { plat: 'windows', label: 'Windows 포터블', hint: '설치 없이 실행', rank: 1, icon: 'windows' };
      if (/(setup|install|x64|x86|win)/.test(n)) return { plat: 'windows', label: 'Windows 설치 파일', rank: 2, icon: 'windows' };
      return { plat: 'windows', label: 'Windows 실행 파일', rank: 1, icon: 'windows' };
    }
    if (n.endsWith('.msi')) return { plat: 'windows', label: 'Windows 설치 파일', hint: 'MSI', rank: 2, icon: 'windows' };
    if (/\.(appx|msix)(bundle)?$/.test(n)) return { plat: 'windows', label: 'Windows 앱 패키지', hint: 'MSIX', rank: 4, icon: 'windows' };
    if (/\.(zip|7z)$/.test(n)) {
      if (/setup/.test(n)) return { plat: 'windows', label: 'Windows 설치 파일', hint: '압축 풀고 실행', rank: 2, icon: 'windows' };
      if (/(win|portable|x64)/.test(n)) return { plat: 'windows', label: 'Windows 포터블', hint: '압축 풀고 실행', rank: 1, icon: 'windows' };
      return { plat: null, label: '압축 파일', rank: 6, icon: 'zip' };
    }
    if (/\.(dmg|pkg)$/.test(n)) return { plat: 'mac', label: 'macOS', rank: 3, icon: 'file' };
    if (/\.(appimage|deb|rpm)$/.test(n)) return { plat: 'linux', label: 'Linux', rank: 3, icon: 'file' };
    if (/\.(bin|hex|elf|uf2)$/.test(n)) return { plat: null, label: '펌웨어 이미지', rank: 7, icon: 'kicad' };
    if (/\.(pdf|md|txt|docx?|pptx?)$/.test(n)) return { plat: null, label: '문서', rank: 8, icon: 'file' };
    return { plat: null, label: '파일', rank: 9, icon: 'file' };
  }

  function downloadItems(release) {
    const items = [];
    const splits = new Map();
    for (const a of release.assets) {
      const d = describe(a.name);
      if (d.skip) continue;
      if (d.split) {
        if (!splits.has(d.base)) splits.set(d.base, []);
        splits.get(d.base).push({ a, d });
      } else items.push({ kind: 'file', a, d, rank: d.rank });
    }
    for (const [base, parts] of splits) {
      parts.sort((x, y) => x.d.part - y.d.part);
      items.push({ kind: 'split', base, parts, rank: 1, d: { plat: 'windows' } });
    }
    items.sort((x, y) => x.rank - y.rank);
    // Same label twice (e.g. two portable builds): tell them apart by extension.
    const seen = new Map();
    for (const it of items) if (it.kind === 'file') seen.set(it.d.label, (seen.get(it.d.label) || 0) + 1);
    for (const it of items) if (it.kind === 'file' && seen.get(it.d.label) > 1) it.d = { ...it.d, hint: it.a.name.split('.').pop().toUpperCase() };
    return items;
  }

  // ---------- derived data ----------
  const programs = C.programs.map((p) => {
    const latest = p.releases[0] || null;
    // A web address the build found answering with an error is treated as no web address at all.
    const web = p.web && !(p.webCheck && p.webCheck.ok === false) ? p.web : null;
    const plats = new Set((p.platforms || []).filter((k) => k !== 'web' || web));
    if (latest) for (const a of latest.assets) { const d = describe(a.name); if (d.plat) plats.add(d.plat); }
    if (web) plats.add('web');
    const platList = PLAT_ORDER.filter((k) => plats.has(k));
    const hay = [
      p.name, p.repo, p.desc, catLabel(p.category), ...platList.map((k) => PLATFORMS[k]), web ? `웹 브라우저 ${p.webNote || ''}` : '',
      ...(p.alsoRepos || []), latest ? latest.tag : '', ...(latest ? latest.assets.map((a) => a.name) : []),
    ].join(' ').toLowerCase();
    return { ...p, web, latest, platList, hay };
  });
  const withRel = programs.filter((p) => p.latest)
    .sort((a, b) => new Date(b.latest.publishedAt) - new Date(a.latest.publishedAt));
  const noRel = programs.filter((p) => !p.latest)
    .sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt));

  // ---------- card parts ----------
  function iconTile(p) {
    const abbr = p.abbr || initials(p.name);
    if (p.icon) {
      const img = h('img', { src: p.icon, alt: '', loading: 'lazy' });
      const tile = h('div', { class: 'icon' }, img);
      img.addEventListener('error', () => { tile.className = 'icon mono'; tile.textContent = abbr; });
      return tile;
    }
    return h('div', { class: 'icon mono', 'aria-hidden': 'true' }, abbr);
  }

  function lockBadge(p) {
    if (!p.private) return null;
    return h('span', { class: 'lock', title: '비공개 저장소: Bynarical GitHub 계정으로 로그인해야 내려받을 수 있음' }, icon('lock'), '비공개');
  }

  function tags(p) {
    return h('div', { class: 'tags' },
      h('span', { class: 'tag cat' }, catLabel(p.category)),
      p.platList.map((k) => h('span', { class: 'tag' }, PLATFORMS[k])),
      p.auto ? h('span', { class: 'tag', title: 'catalog.config.json에 아직 없는 저장소라 자동 추가됨' }, '자동 추가') : null);
  }

  function dlLink(it, primary) {
    const d = it.d;
    return h('a', { class: `dl${primary ? ' primary' : ''}`, href: it.a.url, rel: 'noopener', title: `${it.a.name} 내려받기` },
      h('span', { class: 'pi' }, icon(d.icon)),
      h('span', { class: 'txt' },
        h('span', { class: 'lab' }, d.label, d.hint ? h('span', { class: 'hint' }, d.hint) : null),
        h('span', { class: 'file' }, `${it.a.name} · ${fmtSize(it.a.size)}`)),
      icon('down'));
  }

  function splitBox(it, primary) {
    const total = it.parts.reduce((s, x) => s + x.a.size, 0);
    const first = it.parts[0].a.name;
    return h('div', { class: 'split' },
      h('div', { class: 'split-head' }, h('b', {}, 'Windows 포터블 · 분할 압축 '), `${it.parts.length}개 파일, 모두 ${fmtSize(total)}`),
      h('div', { class: 'split-parts' }, it.parts.map((x, i) =>
        h('a', { class: `dl${primary ? ' primary' : ''}`, href: x.a.url, rel: 'noopener', title: `${x.a.name} 내려받기` },
          h('span', { class: 'txt' },
            h('span', { class: 'lab' }, `조각 ${i + 1}`, h('span', { class: 'hint' }, `.${x.a.name.split('.').pop()}`)),
            h('span', { class: 'file' }, fmtSize(x.a.size))),
          icon('down')))),
      h('div', { class: 'split-tip' }, '조각을 모두 같은 폴더에 받은 뒤 7-Zip으로 ', h('code', {}, first.replace(/^.*?(\.[^.]+\.\d{3})$/, '…$1')),
        ' 파일을 바로 열거나, 명령 프롬프트(cmd)에서 아래처럼 합친 뒤 압축 해제.',
        h('code', { class: 'cmd' }, `copy /b ${it.parts.map((x) => x.a.name).join('+')} ${it.base}`)));
  }

  function webLink(p, primary) {
    return h('a', { class: `dl web${primary ? ' primary' : ''}`, href: p.web, target: '_blank', rel: 'noopener' },
      h('span', { class: 'pi' }, icon('web')),
      h('span', { class: 'txt' },
        h('span', { class: 'lab' }, '웹에서 열기', h('span', { class: 'hint' }, '설치 없이 브라우저에서')),
        h('span', { class: 'file' }, p.web.replace(/^https?:\/\//, '').replace(/\/$/, ''))),
      icon('out'));
  }

  function footLinks(p, extra) {
    const repoUrl = (name) => `https://github.com/${C.org}/${name}`;
    // url is null for public repositories: the page links to no public code (see build-catalog.mjs).
    return h('div', { class: 'card-foot' },
      p.url ? h('a', { href: p.url, target: '_blank', rel: 'noopener' }, icon('github'), 'GitHub 저장소') : null,
      (p.alsoRepos || []).map((r) => h('a', { href: repoUrl(r), target: '_blank', rel: 'noopener', title: r }, icon('github'), /web/i.test(r) ? '웹판 저장소' : r)),
      extra);
  }

  function notesBlock(r) {
    if (!r.notesHtml) return null;
    const body = h('div', { class: 'notes', html: r.notesHtml });
    for (const a of body.querySelectorAll('a[href]')) { a.target = '_blank'; a.rel = 'noopener'; }
    for (const img of body.querySelectorAll('img')) {
      img.loading = 'lazy';
      img.addEventListener('error', () => { const pic = img.closest('a') || img; pic.remove(); });
    }
    return h('details', {}, h('summary', {}, `${r.tag} 변경 내용`), body);
  }

  function olderBlock(p) {
    const older = p.releases.slice(1);
    if (!older.length) return null;
    return h('details', {},
      h('summary', {}, '이전 버전 ', h('span', { class: 'n' }, older.length)),
      h('ul', { class: 'older' }, older.map((r) => {
        const files = r.assets.filter((a) => !describe(a.name).skip);
        return h('li', {},
          r.url ? h('a', { class: 'otag', href: r.url, target: '_blank', rel: 'noopener' }, r.tag) : h('span', { class: 'otag' }, r.tag),
          h('span', { class: 'odate' }, fmtDate(r.publishedAt)),
          r.prerelease ? h('span', { class: 'odate' }, '미리보기') : null,
          files.length ? h('span', { class: 'ofiles' }, files.map((a) =>
            h('a', { href: a.url, rel: 'noopener', title: `${a.name} 내려받기` }, a.name, ' ', h('span', { class: 'sz' }, fmtSize(a.size))))) : null);
      })));
  }

  function releaseCard(p) {
    const r = p.latest;
    const items = downloadItems(r);
    const downloads = r.assets.reduce((s, a) => s + (a.downloads || 0), 0);
    return h('article', { class: 'card', id: p.repo, style: catVar(p.category), 'data-repo': p.repo },
      h('div', { class: 'card-head' },
        iconTile(p),
        h('div', { class: 'titles' },
          h('h3', {}, p.name,
            h('span', { class: 'ver', title: r.name }, r.tag),
            r.prerelease ? h('span', { class: 'badge-new', style: 'color:var(--lock);background:var(--lock-bg)' }, '미리보기') : null,
            isNew(r.publishedAt) ? h('span', { class: 'badge-new' }, 'NEW') : null),
          h('div', { class: 'meta' },
            h('span', { title: new Date(r.publishedAt).toLocaleString('ko-KR') }, `${fmtDate(r.publishedAt)} · ${ago(r.publishedAt)}`),
            lockBadge(p),
            h('span', { class: 'repo' }, p.repo)))),
      p.desc ? h('p', { class: 'desc' }, p.desc) : null,
      tags(p),
      h('div', { class: 'dls' },
        items.map((it, i) => (it.kind === 'split' ? splitBox(it, i === 0) : dlLink(it, i === 0))),
        items.length === 0 && r.url ? h('a', { class: 'dl primary', href: r.url, target: '_blank', rel: 'noopener' },
          h('span', { class: 'pi' }, icon('tag')), h('span', { class: 'txt' }, h('span', { class: 'lab' }, '릴리즈 페이지에서 받기')), icon('out')) : null,
        p.web ? webLink(p, false) : null),
      h('div', { class: 'more' }, notesBlock(r), olderBlock(p)),
      footLinks(p, [
        r.url ? h('a', { href: r.url, target: '_blank', rel: 'noopener' }, icon('tag'), '릴리즈 페이지') : null,
        downloads ? h('span', { class: 'dlc', title: '이 버전 파일들의 GitHub 내려받기 횟수' }, `내려받기 ${downloads.toLocaleString('ko-KR')}회`) : null,
      ]));
  }

  function sourceCard(p) {
    return h('article', { class: 'card', id: p.repo, style: catVar(p.category), 'data-repo': p.repo },
      h('div', { class: 'card-head' },
        iconTile(p),
        h('div', { class: 'titles' },
          h('h3', {}, p.name),
          h('div', { class: 'meta' },
            h('span', { title: `마지막 커밋 ${new Date(p.pushedAt).toLocaleString('ko-KR')}` }, `업데이트 ${fmtDate(p.pushedAt)} · ${ago(p.pushedAt)}`),
            lockBadge(p)))),
      p.desc ? h('p', { class: 'desc' }, p.desc) : null,
      tags(p),
      h('div', { class: 'dls row' },
        p.web ? h('a', { class: 'dl primary web', href: p.web, target: '_blank', rel: 'noopener' },
          h('span', { class: 'pi' }, icon('web')), h('span', { class: 'txt' }, h('span', { class: 'lab' }, '웹에서 열기')), icon('out')) : null,
        p.sourceZip ? h('a', { class: `dl${p.web ? '' : ' primary'}`, href: p.sourceZip, rel: 'noopener', title: `${p.repo} 소스 전체(ZIP)` },
          h('span', { class: 'pi' }, icon('zip')), h('span', { class: 'txt' }, h('span', { class: 'lab' }, '소스 ZIP')), icon('down')) : null),
      footLinks(p, h('span', { class: 'dlc repo' }, p.repo)));
  }

  // "웹에서 바로 실행" tile: the whole tile opens the web page in a new tab.
  function launchTile(p) {
    const host = p.web.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const notes = [p.webNote, p.webCheck && p.webCheck.pwa ? '앱처럼 설치 가능' : null].filter(Boolean);
    return h('a', { class: 'launch-tile', href: p.web, target: '_blank', rel: 'noopener', style: catVar(p.category), title: `${host} · 새 탭에서 열기` },
      iconTile(p),
      h('span', { class: 'lt-txt' },
        h('span', { class: 'lt-name' }, p.name),
        p.desc ? h('span', { class: 'lt-desc' }, p.desc) : null,
        h('span', { class: 'lt-meta' },
          h('span', { class: 'lt-cat' }, catLabel(p.category)),
          notes.map((n) => h('span', { class: 'lt-note' }, n)))),
      icon('out'));
  }

  // ---------- page ----------
  document.title = C.title || document.title;
  if (C.title) $('#title').textContent = C.title;
  if (C.subtitle) $('#subtitle').textContent = C.subtitle;
  $('#stamp').textContent = `목록 갱신 ${fmtDate(C.generatedAt)} ${new Date(C.generatedAt).toTimeString().slice(0, 5)}`;
  const privCount = programs.filter((p) => p.private).length;
  // Order: catalog.config.json "webOrder" first, any other web app after it (by category, then name).
  const catOrder = [...cats.keys()];
  const webRank = (p) => { const i = (C.webOrder || []).indexOf(p.repo); return i < 0 ? Infinity : i; };
  const webApps = programs.filter((p) => p.web)
    .sort((a, b) => (webRank(a) - webRank(b) || 0)
      || catOrder.indexOf(a.category) - catOrder.indexOf(b.category) || a.name.localeCompare(b.name, 'ko'));
  $('#stats').append(
    h('span', {}, '프로그램 ', h('b', {}, programs.length), '개'),
    h('span', {}, '바로 받기 ', h('b', {}, withRel.length), '개'),
    webApps.length ? h('span', {}, '웹에서 실행 ', h('b', {}, webApps.length), '개') : null,
    privCount ? h('span', {}, '비공개 ', h('b', {}, privCount), '개') : null);
  const launches = webApps.map((p) => ({ p, el: launchTile(p) }));
  $('#launch-grid').append(...launches.map((x) => x.el));
  $('#notice').hidden = privCount === 0;

  const ex = C.excluded || {};
  const exParts = [
    ex.circuit ? `회로 설계 ${ex.circuit}개` : '',
    ex.firmware ? `펌웨어 ${ex.firmware}개` : '',
    (ex.other || 0) + (ex.config || 0) ? `기타 ${(ex.other || 0) + (ex.config || 0)}개` : '',
  ].filter(Boolean);
  if (exParts.length) $('#excluded').textContent = `${C.org} 조직 저장소 중 ${exParts.join(', ')}는 프로그램이 아니므로 제외.`;

  const cards = [...withRel.map((p) => ({ p, el: releaseCard(p) })), ...noRel.map((p) => ({ p, el: sourceCard(p) }))];
  const cardOf = new Map(cards.map((c) => [c.p.repo, c.el]));

  const catIds = [...new Set(programs.map((p) => p.category))]
    .sort((a, b) => [...cats.keys()].indexOf(a) - [...cats.keys()].indexOf(b));
  const platIds = PLAT_ORDER.filter((k) => programs.some((p) => p.platList.includes(k)));

  // ---------- layout: by category (default) or releases first ----------
  const VIEWS = { category: '분류별', release: '최신 배포순' };
  const board = $('#board');
  let groups = []; // { sec, parts: [{ wrap, members }], members }

  function sectionHead(title, desc, catId) {
    return h('div', { class: 'block-head' },
      h('h2', {}, catId ? h('span', { class: 'cdot', 'aria-hidden': 'true' }) : null, title, h('span', { class: 'n' })),
      desc ? h('p', {}, desc) : null);
  }

  function grid(kind, list) {
    return h('div', { class: `grid ${kind}` }, list.map((p) => cardOf.get(p.repo)));
  }

  function layout(view) {
    board.replaceChildren();
    groups = [];
    if (view === 'release') {
      for (const [id, title, desc, list, kind] of [
        ['sec-rel', '바로 내려받기', '릴리즈(배포판)가 있는 프로그램. 최근 배포 순.', withRel, 'rel'],
        ['sec-src', '소스·스크립트', '아직 릴리즈가 없는 프로그램. 웹에서 바로 열거나 소스를 받아 실행.', noRel, 'src'],
      ]) {
        if (!list.length) continue;
        const g = grid(kind, list);
        const sec = h('section', { class: 'block', id }, sectionHead(title, desc), g);
        board.append(sec);
        groups.push({ sec, members: list, parts: [{ wrap: [g], members: list }] });
      }
      return;
    }
    for (const id of catIds) {
      const rel = withRel.filter((p) => p.category === id);
      const src = noRel.filter((p) => p.category === id);
      const cat = cats.get(id) || {};
      const sec = h('section', { class: 'block cat-block', id: `cat-${id}`, style: catVar(id) }, sectionHead(catLabel(id), cat.desc, id));
      const parts = [];
      if (rel.length) { const g = grid('rel', rel); sec.append(g); parts.push({ wrap: [g], members: rel }); }
      if (src.length) {
        const label = rel.length ? h('div', { class: 'sub' }, '릴리즈 없음 · 소스로 제공') : null;
        const g = grid('src', src);
        if (label) sec.append(label);
        sec.append(g);
        parts.push({ wrap: [label, g].filter(Boolean), members: src });
      }
      board.append(sec);
      groups.push({ sec, members: [...rel, ...src], parts });
    }
  }

  // ---------- filters ----------
  const params = new URLSearchParams(location.search);
  const state = {
    q: params.get('q') || '',
    cat: params.get('cat') || 'all',
    plat: params.get('plat') || 'all',
    view: params.get('view') || 'category',
  };
  const qInput = $('#q');
  qInput.value = state.q;
  if (state.cat !== 'all' && !catIds.includes(state.cat)) state.cat = 'all';
  if (state.plat !== 'all' && !platIds.includes(state.plat)) state.plat = 'all';
  if (!VIEWS[state.view]) state.view = 'category';
  let laidOut = null;

  const matchesQ = (p) => state.q.trim().toLowerCase().split(/\s+/).filter(Boolean).every((t) => p.hay.includes(t));
  const matchesCat = (p) => state.cat === 'all' || p.category === state.cat;
  const matchesPlat = (p) => state.plat === 'all' || p.platList.includes(state.plat);

  function chip(group, id, label, count, dot) {
    return h('button', {
      type: 'button', class: 'chip', 'data-group': group, 'data-id': id,
      'aria-pressed': String(state[group] === id),
      onclick: () => { state[group] = state[group] === id && id !== 'all' ? 'all' : id; apply(); },
    }, dot ? h('span', { class: 'dot', style: `background:var(--c-${id}, var(--c-etc))` }) : null, label, h('span', { class: 'n' }, count));
  }

  function renderChips() {
    const base = programs.filter(matchesQ);
    $('#cats').replaceChildren(
      chip('cat', 'all', '전체', base.filter(matchesPlat).length),
      ...catIds.map((id) => chip('cat', id, catLabel(id), base.filter((p) => p.category === id && matchesPlat(p)).length, true)));
    $('#plats').replaceChildren(
      chip('plat', 'all', '모든 환경', base.filter(matchesCat).length),
      ...platIds.map((id) => chip('plat', id, PLATFORMS[id], base.filter((p) => p.platList.includes(id) && matchesCat(p)).length)));
    $('#views').replaceChildren(...Object.entries(VIEWS).map(([id, label]) =>
      h('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(state.view === id),
        onclick: () => { state.view = id; apply(); },
      }, label)));
  }

  function apply() {
    if (laidOut !== state.view) { layout(state.view); laidOut = state.view; }
    const visible = new Set();
    for (const { p, el } of cards) {
      const ok = matchesQ(p) && matchesCat(p) && matchesPlat(p);
      el.hidden = !ok;
      if (ok) visible.add(p.repo);
    }
    for (const g of groups) {
      const shown = g.members.filter((p) => visible.has(p.repo)).length;
      g.sec.hidden = shown === 0;
      g.sec.querySelector('h2 .n').textContent = shown === g.members.length ? String(shown) : `${shown} / ${g.members.length}`;
      for (const part of g.parts) {
        const any = part.members.some((p) => visible.has(p.repo));
        for (const w of part.wrap) w.hidden = !any;
      }
    }
    $('#empty').hidden = visible.size > 0;
    // The web list follows the same search and filters as the cards below.
    let launchShown = 0;
    for (const { p, el } of launches) {
      el.hidden = !visible.has(p.repo);
      if (!el.hidden) launchShown++;
    }
    $('#launch').hidden = launchShown === 0;
    $('#launch h2 .n').textContent = launchShown === launches.length ? String(launchShown) : `${launchShown} / ${launches.length}`;
    renderChips();
    const sp = new URLSearchParams();
    if (state.q.trim()) sp.set('q', state.q.trim());
    if (state.cat !== 'all') sp.set('cat', state.cat);
    if (state.plat !== 'all') sp.set('plat', state.plat);
    if (state.view !== 'category') sp.set('view', state.view);
    const qs = sp.toString();
    history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
  }

  qInput.addEventListener('input', () => { state.q = qInput.value; apply(); });
  $('#reset').addEventListener('click', () => { state.q = ''; state.cat = 'all'; state.plat = 'all'; qInput.value = ''; apply(); qInput.focus(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== qInput && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
      e.preventDefault();
      qInput.focus();
      qInput.select();
    } else if (e.key === 'Escape' && document.activeElement === qInput) {
      state.q = '';
      qInput.value = '';
      apply();
    }
  });

  apply();
  if (location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); }
})();
