/* v173 병렬 4 — CSS 대청소 2단계: 정적 <link> 72 → 12 번들 통합 (화면 변화 0 · 캐스케이드 순서 100% 보존)
   + 실기기 44632 핫픽스: style-v172-minigame-ui.css `:is(.v59-back, .v59-more) svg { display: block !important; width: 18px !important; height: 18px !important; opacity: 1 !important; }`
     — style-v125-hud.css:521 `.v59-back svg { display: none !important }` + v172 그라데이션 덮음으로 빈 검은 원이 되던 ← 뒤로가기 버튼 즉시 부활.
   실행: node tests/v173-cleanup2.test.js   (순수 Node + rrweb-cssom 정적 파싱 · Playwright/Chromium/스크린샷 미사용)
   검증:
   A. index.html 정적 로컬 <link> 수 72→12(≤15) · 링크 순서 · 최후미 v172 3종 유지 · 원본 링크 잔재 0
   B. 캐스케이드 순서 100% 동일 — 새 12링크를 번들 원본 목록으로 펼치면 기존 72파일 순서와 정확히 일치
   C. 번들 무결성 — 생성 당시 원본 연속 Concat sha256·바이트·rrweb-cssom 규칙 수(원본 합계)·중괄호 균형
   D. 제외 계약 — 동적 주입 17 CSS 유지(JS 참조) · @import 는 style-v96.css 단독 유지 · arcade-play 단독 유지
   E. 실기기 44632 핫픽스 — .v59-back svg { display: block !important; } + 4줄 + 기존 v125 규칙 위 명시도 승리
      + 전 style-v172-*.css 그라데이션 × 기존 svg 숨김 교차 1회 스캔(.v59-back 외 다른 버튼 0) */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const CSSOM = require('rrweb-cssom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }
const sha256 = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

/* v172 기준 aa67521 — index.html 정적 로컬 stylesheet 72장 (원래 순서 그대로) */
const BASELINE_72 = [
  'style.css',
  'style-arcade.css',
  'style-v92.css',
  'style-v93.css',
  'style-v94.css',
  'style-v95.css',
  'style-v96.css',
  'style-v98-hub.css',
  'style-v100.css',
  'style-v101-ds.css',
  'style-gds.css',
  'style-v105.css',
  'style-v106.css',
  'style-v107.css',
  'style-v108.css',
  'style-v109-clean.css',
  'arcade-play.css',
  'style-v54.css',
  'style-v63-maps.css',
  'style-v105-hud.css',
  'style-v112-polish.css',
  'style-v113-polish.css',
  'style-v114-polish.css',
  'style-v117-arena-hud.css',
  'style-v118-hud-fix.css',
  'style-v119-polish.css',
  'style-v120-minigame-slim.css',
  'style-v120-polish.css',
  'style-v121-modal-x.css',
  'style-v122-polish.css',
  'style-v124-chibi.css',
  'style-v125-hud.css',
  'style-v134-fixes.css',
  'style-v135-box-padding.css',
  'style-v135-gacha.css',
  'style-v136-pad-zero.css',
  'style-v137-cra-zero.css',
  'style-v138-sweep-zero.css',
  'style-v139-roadmap-gacha-clean.css',
  'style-v140-gacha-360-scroll.css',
  'style-v141-minigame-zero.css',
  'style-v142-sv-rush-clean.css',
  'style-v142-combat-juice.css',
  'style-v143-opening.css',
  'style-v143-story.css',
  'style-v143-rush-evo.css',
  'style-v143-multiskill.css',
  'style-v144-survival-evo.css',
  'style-v144-title-hud.css',
  'style-v144-park.css',
  'style-v148-hud-ult.css',
  'style-v148-sv-horde.css',
  'style-v144-cafe.css',
  'style-v145-loading.css',
  'style-v145-emblem-title.css',
  'style-v146-opening.css',
  'style-v148-title-returning.css',
  'style-v151-dungeon.css',
  'style-v161-layer-lock.css',
  'style-v163-audit-polish.css',
  'style-v167-ui-f6f7.css',
  'style-v168-worldhub-44425.css',
  'style-v169-genshin-hud.css',
  'style-v169-aqua-genshin.css',
  'style-v170-genshin-modals.css',
  'style-v170-aqua-modals.css',
  'style-v171-hud-map.css',
  'style-v171-field-modals.css',
  'style-v171-aqua-root.css',
  'style-v172-cream-sweep.css',
  'style-v172-minigame-ui.css',
  'style-v172-light-sweep.css',
];
const EXPECTED_NEW_ORDER = [
  'style-bundle-core.css',
  'style-v96.css',
  'style-bundle-v98-109.css',
  'arcade-play.css',
  'style-bundle-v54-125.css',
  'style-bundle-v134-143.css',
  'style-bundle-v144-148.css',
  'style-bundle-v151-163.css',
  'style-bundle-v167-171.css',
  'style-v172-cream-sweep.css',
  'style-v172-minigame-ui.css',
  'style-v172-light-sweep.css',
];
const KEPT_STANDALONE = [
  'style-v96.css',
  'arcade-play.css',
  'style-v172-cream-sweep.css',
  'style-v172-minigame-ui.css',
  'style-v172-light-sweep.css',
];
const BUNDLES = {
  'style-bundle-core.css': {
    bytes: 201500,
    sha256: 'aef93a8f251faefabc5e8c4f0dcff80f19c4cf7d142e3e81584096358697bdc2',
    rules: 2035,
    sources: [
      'style.css',
      'style-arcade.css',
      'style-v92.css',
      'style-v93.css',
      'style-v94.css',
      'style-v95.css',
    ],
  },
  'style-bundle-v98-109.css': {
    bytes: 487330,
    sha256: '7a9aa19f6f76a65ea279a8c09f78668218a363d381b89160954593a4f3f9caf7',
    rules: 2929,
    sources: [
      'style-v98-hub.css',
      'style-v100.css',
      'style-v101-ds.css',
      'style-gds.css',
      'style-v105.css',
      'style-v106.css',
      'style-v107.css',
      'style-v108.css',
      'style-v109-clean.css',
    ],
  },
  'style-bundle-v54-125.css': {
    bytes: 322097,
    sha256: '7b04d6533cb9f0f4f4c9e374d6b45c7ab5376cb7fbc68a57f09ee2aff2a6d240',
    rules: 1052,
    sources: [
      'style-v54.css',
      'style-v63-maps.css',
      'style-v105-hud.css',
      'style-v112-polish.css',
      'style-v113-polish.css',
      'style-v114-polish.css',
      'style-v117-arena-hud.css',
      'style-v118-hud-fix.css',
      'style-v119-polish.css',
      'style-v120-minigame-slim.css',
      'style-v120-polish.css',
      'style-v121-modal-x.css',
      'style-v122-polish.css',
      'style-v124-chibi.css',
      'style-v125-hud.css',
    ],
  },
  'style-bundle-v134-143.css': {
    bytes: 225711,
    sha256: '2187cddf79e96f065411592942033ff055a2cb191a2ec922a79bcb6597e89190',
    rules: 826,
    sources: [
      'style-v134-fixes.css',
      'style-v135-box-padding.css',
      'style-v135-gacha.css',
      'style-v136-pad-zero.css',
      'style-v137-cra-zero.css',
      'style-v138-sweep-zero.css',
      'style-v139-roadmap-gacha-clean.css',
      'style-v140-gacha-360-scroll.css',
      'style-v141-minigame-zero.css',
      'style-v142-sv-rush-clean.css',
      'style-v142-combat-juice.css',
      'style-v143-opening.css',
      'style-v143-story.css',
      'style-v143-rush-evo.css',
      'style-v143-multiskill.css',
    ],
  },
  'style-bundle-v144-148.css': {
    bytes: 198899,
    sha256: 'cca3747cb024bc3b8fbe4d0d40141cf5efb17abfa9eea323801223d806fca458',
    rules: 876,
    sources: [
      'style-v144-survival-evo.css',
      'style-v144-title-hud.css',
      'style-v144-park.css',
      'style-v148-hud-ult.css',
      'style-v148-sv-horde.css',
      'style-v144-cafe.css',
      'style-v145-loading.css',
      'style-v145-emblem-title.css',
      'style-v146-opening.css',
      'style-v148-title-returning.css',
    ],
  },
  'style-bundle-v151-163.css': {
    bytes: 45199,
    sha256: '4c4186572988425b684e0d733fecf14e844e9aa3b98fc9c97d6447ff9b9f6c19',
    rules: 119,
    sources: [
      'style-v151-dungeon.css',
      'style-v161-layer-lock.css',
      'style-v163-audit-polish.css',
    ],
  },
  'style-bundle-v167-171.css': {
    bytes: 416083,
    sha256: '4304bbc82ab47fc751b78643d3f8eb274a257486ccc4076d8cffa123994e6cb8',
    rules: 1367,
    sources: [
      'style-v167-ui-f6f7.css',
      'style-v168-worldhub-44425.css',
      'style-v169-genshin-hud.css',
      'style-v169-aqua-genshin.css',
      'style-v170-genshin-modals.css',
      'style-v170-aqua-modals.css',
      'style-v171-hud-map.css',
      'style-v171-field-modals.css',
      'style-v171-aqua-root.css',
    ],
  },
};
const DYNAMIC_17 = [
  'style-v144-aqua-traits.css', 'style-v152-dungeon-entrance.css', 'style-v152-fun-loop.css',
  'style-v152-landscape.css', 'style-v152-lastwar.css', 'style-v152-myhome-visit.css',
  'style-v153-aqua-cafe-skins.css', 'style-v153-match-tile-skins.css', 'style-v153-vs-classic.css',
  'style-v153-wardrobe.css', 'style-v153-world-hub.css', 'style-v161-house-interior.css',
  'style-v163-chest-gothic.css', 'style-v163-juice-pack.css', 'style-v163-rush-themes.css',
  'style-v164-rush-44298.css', 'style-v168-aqua-roblox.css',
];
const HTML = read('index.html');
/* v173 통합 기준: 기준 12링크 + v173 신규 2링크(avatar → quest-tame) = 14링크 */
const V173_NEW = ['style-v173-avatar.css', 'style-v173-quest-tame.css'];
const LOCAL_LINK_RE = /<link[^>]*rel="stylesheet"[^>]*href="([^"?]+)\?v=179"[^>]*>/g;
const ALL_LOCAL = [...HTML.matchAll(LOCAL_LINK_RE)].map((m) => m[1]);
const NEW_ORDER = ALL_LOCAL.filter((f) => !V173_NEW.includes(f));

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
function countRules(sheet) { let n = 0; (function walk(rs) { for (const r of rs) { n++; if (r.cssRules) walk(r.cssRules); } })(sheet.cssRules); return n; }
function splitTop(sel) {
  const out = []; let cur = '', dep = 0;
  for (const ch of sel) {
    if (ch === '(' || ch === '[') dep++;
    else if (ch === ')' || ch === ']') dep--;
    if (ch === ',' && dep === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}
function parseRules(css) {
  const out = []; const s = stripComments(css); const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(s))) {
    const sel = m[1].trim(), body = m[2];
    if (!sel || sel.startsWith('@')) continue;
    out.push([sel, body]);
  }
  return out;
}
function lastCompound(sel) {
  const parts = []; let d = 0, cur = '';
  for (const ch of sel) {
    if (ch === '(' || ch === '[') d++;
    else if (ch === ')' || ch === ']') d--;
    if (/\s/.test(ch) && d === 0) { if (cur) parts.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) parts.push(cur);
  return parts[parts.length - 1] || '';
}
function tokensOf(c) {
  return new Set([...c.matchAll(/([.#][\w-]+|\[[^\]]+\])/g)].map((m) => m[1])
    .filter((t) => !/^\.(on|off|open|show|active|ready|low|won|exp|buff)$/.test(t)));
}

/* ================================================================ [A] index 링크 수 · 순서 · 잔재 0 */
section('[A] index.html 정적 <link> 72 → 12 · 순서 · 최후미 v172 3종 유지');
ok('index.html 로컬 스타일시트 <link> 수 = 14 (기존 72 → 기준 12 + v173 2, 목표 ≤15)', ALL_LOCAL.length === 14 && NEW_ORDER.length === 12 && ALL_LOCAL.length <= 15, ALL_LOCAL.length);
ok('링크 순서 = 기준 12링크(번들7 + v96 + arcade-play + v172 3종) + 최후미 v173 2종', JSON.stringify(NEW_ORDER) === JSON.stringify(EXPECTED_NEW_ORDER) && JSON.stringify(ALL_LOCAL) === JSON.stringify([...EXPECTED_NEW_ORDER, ...V173_NEW]), ALL_LOCAL);
ok('모든 링크 파일 존재', ALL_LOCAL.every((f) => fs.existsSync(P(f))), ALL_LOCAL.filter((f) => !fs.existsSync(P(f))));
ok('중복 링크 0', new Set(ALL_LOCAL).size === ALL_LOCAL.length);
ok('원본 67파일 index.html 잔재 0', BASELINE_72.filter((f) => !KEPT_STANDALONE.includes(f)).every((f) => !HTML.includes(f + '?v=179') && !HTML.includes('"' + f + '"')));
ok('병합된 원본 67파일 디스크에서 제거됨(미사용 CSS 정리)', BASELINE_72.filter((f) => !KEPT_STANDALONE.includes(f)).every((f) => !fs.existsSync(P(f))));
ok('최후미 v172 3종 원본 유지 — cream-sweep → minigame-ui → light-sweep → v173 avatar → quest-tame → </head>',
  HTML.includes('<link rel="stylesheet" href="style-v172-cream-sweep.css?v=179">\n<link rel="stylesheet" href="style-v172-minigame-ui.css?v=179">\n<link rel="stylesheet" href="style-v172-light-sweep.css?v=179">\n<link rel="stylesheet" href="style-v173-avatar.css?v=179">\n<link rel="stylesheet" id="v173-qt-css" href="style-v173-quest-tame.css?v=179">\n</head>'));
ok('외부 Google Fonts 링크 + preconnect 유지(블록 A 번들과 블록 B 번들 사이 상대 위치 동일)',
  /style-bundle-v98-109\.css\?v=179">\n<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n<link href="https:\/\/fonts\.googleapis\.com\/css2\?family=/.test(HTML)
  && HTML.indexOf('style-bundle-v98-109.css?v=179') < HTML.indexOf('fonts.googleapis.com/css2?family=') && HTML.indexOf('fonts.googleapis.com/css2?family=') < HTML.indexOf('arcade-play.css?v=179'));
ok('캐시버스터 ?v=179 유지', NEW_ORDER.every((f) => HTML.includes('href="' + f + '?v=179"')));

/* ================================================================ [B] 캐스케이드 순서 100% 동일 */
section('[B] 캐스케이드 순서 100% 동일 — 새 링크를 번들 원본으로 펼치면 기존 72순서와 동치');
{
  const expanded = [];
  for (const link of NEW_ORDER) {
    if (BUNDLES[link]) expanded.push(...BUNDLES[link].sources);
    else expanded.push(link);
  }
  const same = expanded.length === BASELINE_72.length && expanded.every((f, i) => f === BASELINE_72[i]);
  ok('펼친 순서 72파일 길이 · 파일명 100% 일치(순서·중복·누락 0)', same, same ? undefined : { len: expanded.length, firstDiff: expanded.findIndex((f, i) => f !== BASELINE_72[i]) });
  ok('번들 원본 누적 67장 + 단독 5장 = 72장 정확히 1회씩', new Set(expanded).size === 72 && expanded.length === 72);
  let bannerOk = true; const badBanner = [];
  for (const [name, b] of Object.entries(BUNDLES)) {
    const css = read(name);
    const marks = [...css.matchAll(/^\/\* ─── \[(\d+)\/(\d+)\] ([^*]+?) ─── \*\/$/gm)].map((m) => [Number(m[1]), Number(m[2]), m[3].trim()]);
    const good = marks.length === b.sources.length && marks.every((mk, i) => mk[0] === i + 1 && mk[1] === b.sources.length && mk[2] === b.sources[i]);
    if (!good) { bannerOk = false; badBanner.push([name, marks.map((x) => x[2])]); }
  }
  ok('각 번들 내부 원본 청크 순서 = 매핑표 순서와 1:1', bannerOk, badBanner);
}

/* ================================================================ [C] 번들 무결성 — 해시·바이트·규칙 수·중괄호 */
section('[C] 번들 무결성 — 원본 연속 Concat sha256 · 바이트 · rrweb-cssom 규칙 수 · 중괄호 균형');
{
  let totalBytes = 0, totalRules = 0;
  for (const [name, b] of Object.entries(BUNDLES)) {
    const css = read(name); const buf = fs.readFileSync(P(name));
    totalBytes += buf.length;
    ok(name + ' — 바이트 ' + b.bytes + ' · sha256 원본 Concat 일치', buf.length === b.bytes && sha256(css) === b.sha256, { bytes: buf.length, sha: sha256(css).slice(0, 16) });
    const ob = (css.match(/\{/g) || []).length, cb = (css.match(/\}/g) || []).length;
    ok(name + ' — 중괄호 균형 (' + ob + '개)', ob === cb && ob > 0, { ob, cb });
    let sheet = null, err = null;
    try { sheet = CSSOM.parse(stripComments(css)); } catch (e) { err = e.message; }
    const rc = sheet ? countRules(sheet) : -1;
    totalRules += Math.max(0, rc);
    ok(name + ' — rrweb-cssom 파싱 · 규칙 수 = 원본 합계 ' + b.rules, !!sheet && rc === b.rules, { rc, err });
  }
  ok('7번들 총 규칙 수 9,204 = 원본 67파일 규칙 합계', totalRules === 9204, totalRules);
  ok('7번들 총 바이트 = 새 링크 12장 합계 - 단독 5장', totalBytes === NEW_ORDER.reduce((n, f) => n + fs.statSync(P(f)).size, 0) - KEPT_STANDALONE.reduce((n, f) => n + fs.statSync(P(f)).size, 0), totalBytes);
}

/* ================================================================ [D] 제외 계약 — 동적 17 · @import · arcade-play */
section('[D] 제외 계약 — 동적 주입 17 CSS 유지 · @import 단독 유지 · arcade-play 단독 유지');
{
  const jsAll = fs.readdirSync(P('js')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(P('js/' + f), 'utf8')).join('\n');
  ok('동적 주입 17 CSS 전부 존재 · index 정적 <link>에 없음', DYNAMIC_17.every((f) => fs.existsSync(P(f)) && !NEW_ORDER.includes(f)));
  ok('동적 주입 17 CSS 전부 JS 에서 파일명 참조 유지', DYNAMIC_17.every((f) => jsAll.includes(f)), DYNAMIC_17.filter((f) => !jsAll.includes(f)));
  ok('번들 안에 @import 0 (v96 @import 를 중간으로 옮겨 무효화되는 일 방지)', Object.keys(BUNDLES).every((n) => !/@import\b/.test(read(n))));
  ok('style-v96.css 단독 링크 유지 + @import 2줄 최상단 유효(앞에 주석만)', /^(?:\/\*[\s\S]*?\*\/\s*)?@import\s/.test(read('style-v96.css')) && NEW_ORDER.includes('style-v96.css'));
  ok('arcade-play.css 단독 링크 유지(원본 무수정 · 381,278 B)', NEW_ORDER.includes('arcade-play.css') && fs.statSync(P('arcade-play.css')).size === 381278);
  ok('v172 3종 중 cream-sweep · light-sweep 원본 유지', fs.existsSync(P('style-v172-cream-sweep.css')) && fs.existsSync(P('style-v172-light-sweep.css')));
  ok('남은 CSS = 번들7 + 단독5 + 동적17 + v173 2 = 31장', fs.readdirSync(ROOT).filter((f) => f.endsWith('.css')).length === 31, fs.readdirSync(ROOT).filter((f) => f.endsWith('.css')).length);
  ok('docs/CLEANUP-PLAN-V173.md 기록 존재', fs.existsSync(P('docs/CLEANUP-PLAN-V173.md')));
}

/* ================================================================ [E] 실기기 44632 핫픽스 */
section('[E] 실기기 44632 핫픽스 — .v59-back ← 뒤로가기 화살표 부활 · 전 v172 CSS 교차 스캔');
{
  const M172 = read('style-v172-minigame-ui.css');
  const svgRule = /(:is\(\.v59-back,\s*\.v59-more\)\s+svg)\s*\{([^}]*)\}/.exec(M172);
  ok('style-v172-minigame-ui.css — :is(.v59-back, .v59-more) svg 블록 존재', !!svgRule);
  const body = svgRule ? svgRule[2] : '';
  ok('.v59-back svg { display: block !important; } — ← 화살표 즉시 부활', /display:\s*block\s*!important\s*;/.test(body));
  ok('width: 18px !important; height: 18px !important; opacity: 1 !important; 3줄 모두', /width:\s*18px\s*!important\s*;/.test(body) && /height:\s*18px\s*!important\s*;/.test(body) && /opacity:\s*1\s*!important\s*;/.test(body));
  ok('기존 색/필터 유지 — color: #FFE9AE !important; filter: none !important;', /color:\s*#FFE9AE\s*!important\s*;/.test(body) && /filter:\s*none\s*!important\s*;/.test(body));
  /* v125-hud.css:521 은 이제 style-bundle-v54-125.css 안에 그대로 존재 */
  const B54 = read('style-bundle-v54-125.css');
  ok('기존 v125-hud 규칙(.v59-back svg { display: none !important; }) 번들 안에 보존', /#arcadePlay#arcadePlay\.v59 #v59Hud#v59Hud \.v59-back svg\s*\{\s*display:\s*none\s*!important\s*;?\s*\}/.test(B54));
  /* index 순서: v125-hud(번들 v54-125) 뒤에 v172-minigame-ui */
  ok('캐스케이드 — style-bundle-v54-125.css(v125-hud 포함) 뒤에 style-v172-minigame-ui.css', NEW_ORDER.indexOf('style-bundle-v54-125.css') < NEW_ORDER.indexOf('style-v172-minigame-ui.css'));
  /* 명시도: v172 선택자 IDs > v125 선택자 IDs (7 > 4) */
  const sel172 = /([^{}]*:is\(\.v59-back,\s*\.v59-more\)\s+svg)\s*\{/.exec(M172);
  const sel125 = /(html body #arcadePlay#arcadePlay\.v59 #v59Hud#v59Hud \.v59-back svg)\s*\{/.exec(B54);
  const idCount = (s) => (s.match(/#[\w-]+/g) || []).length;
  ok('명시도 — v172 svg 선택자 ID 7개 > v125 4개 (display:block !important 승리)', !!sel172 && !!sel125 && idCount(sel172[1]) === 7 && idCount(sel125[1]) === 4, [sel172 && idCount(sel172[1]), sel125 && idCount(sel125[1])]);

  /* 1회 교차 스캔: 전 style-v172-*.css 의 background linear-gradient × 기존 CSS 의 svg display:none */
  const earlierCss = NEW_ORDER.filter((f) => !f.startsWith('style-v172-')).map((f) => [f, read(f)]);
  for (const f of DYNAMIC_17) earlierCss.push([f, read(f)]);
  const hiddenSvg = [];
  const earlierUrlBg = [];
  for (const [f, css] of earlierCss) {
    for (const [sel, b] of parseRules(css)) {
      for (const s of splitTop(sel)) {
        if (/\bsvg\b/.test(s) && /display\s*:\s*none/.test(b)) hiddenSvg.push([f, s]);
        const lc = lastCompound(s);
        if (!/::(before|after)/.test(lc) && /url\(/.test(b) && /background[^:]*:/.test(b)) earlierUrlBg.push([f, s, lc]);
      }
    }
  }
  const v172Files = ['style-v172-cream-sweep.css', 'style-v172-minigame-ui.css', 'style-v172-light-sweep.css'];
  const hits = [];
  for (const f of v172Files) {
    for (const [sel, b] of parseRules(read(f))) {
      if (!(/linear-gradient/.test(b) && /background/.test(b))) continue;
      for (const s of splitTop(sel)) {
        const lc = lastCompound(s);
        if (/::(before|after)/.test(lc)) continue;
        const t = tokensOf(lc);
        if (!t.size) continue;
        const rel = (et) => et.size > 0 && [...t].some((x) => et.has(x)) && ([...t].every((x) => et.has(x)) || [...et].every((x) => t.has(x)));
        const hidden = hiddenSvg.filter(([, es]) => rel(tokensOf(lastCompound(es.replace(/\s*(?:>\s*)?svg\b[\s\S]*$/, '')))));
        const urls = earlierUrlBg.filter(([, , elc]) => rel(tokensOf(elc)));
        /* 기존 아이콘 url(...) 를 그라데이션으로 덮고 + svg { display:none } 까지 겹친 버튼 = 둘 다 성립할 때만 */
        if (hidden.length && urls.length) hits.push([f, s.slice(-70), urls[0][0] + ':' + urls[0][1].slice(-50), hidden[0][0] + ':' + hidden[0][1].slice(-50)]);
      }
    }
  }
  const nonV59 = hits.filter((h) => !/v59-back/.test(h[1] + h[2] + h[3]));
  ok('전 style-v172-*.css 그라데이션 × 기존 아이콘 url() 덮음 × svg 숨김 교차 — .v59-back(핫픽스 완료) 외 다른 버튼 0', hits.length >= 1 && nonV59.length === 0, nonV59.slice(0, 5));
  ok('.v59-back 교차 1건 검출(스캔이 실제로 작동)', hits.some((h) => /v59-back/.test(h[1] + h[2] + h[3])), hits.length);
  ok('핫픽스 후에도 style-v172-minigame-ui.css 중괄호 균형', (M172.match(/\{/g) || []).length === (M172.match(/\}/g) || []).length);
}

/* ================================================================ 결과 */
console.log('\n==================================================');
console.log('v173-cleanup2  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:', FAILS); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
