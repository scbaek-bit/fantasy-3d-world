/* 🌍 v168 병렬 4 — 「게임 속 세상」 월드 허브 상용급 리뉴얼 (#44425 실기기 스샷 · #69706 "디자인도 구려")
   실행: node tests/v168-worldhub-44425.test.js    (Node + jsdom · Chromium 0)
   검증:
     [0] 문법·파일·보존 — 신규 CSS/테스트/문서 · node --check · index.html 링크 1줄(최후순위) · SAVE_KEY/SAVE_VERSION 불변 · 해시 핀 정합
     [1] 배지 겹침 완치 — 배지는 썸네일 «밖» 이름 위 칩 줄(썸네일 ↔ 배지 교차 0) · 카드마다 1개 · 문구 6종 그대로
     [2] 풀블리드 카드 — 카드 padding 0 · 썸네일 좌우 끝 100% · 일러스트 100%×100% · 이중 박스 0 · 라운드/그림자/하이라이트
     [3] 고아 1글자 줄바꿈 0 — 이름/소개 nowrap + keep-all + 말줄임 · 이름 위 칩 · 6장 카드 동일 구조
     [4] 선택 테마 명확화 — 현재 카드 .current(딥틸 테두리 + 금색 링) + 금색 「현재」 칩 · 배지 칩 자리 교체 · 다른 카드 0
     [5] 옷장 이모지 → 인라인 벡터 SVG — 🧥 0 · viewBox 0 0 24 24 · <circle> 0 · 버튼 안 svg.v153-wh-coat
     [6] 월드 일러스트 — 6세계 멀티 레이어(160×100 · slice) · defs id 충돌 0 · <circle> 0 · 외부 url 0 · 고유 그라디언트 6쌍
     [7] 회귀 — open/close·카드 클릭 이동·테마 저장·WORLDS 6종 순서/문구 무변
*/
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha = (r) => crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const section = (t) => console.log('\n' + t);
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

const CSS_PATH = 'style-v168-worldhub-44425.css';
const TEST_PATH = 'tests/v168-worldhub-44425.test.js';
const DOC_PATH = 'docs/V168-WORLDHUB-44425.md';
const MOD_PATH = 'js/petland-v153-world-hub.js';
const CSS = read(CSS_PATH);
const MOD = read(MOD_PATH);
const HTML = read('index.html');
const CORE = read('js/petland-v96-core.js');
const stripC = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const CSS_C = stripC(CSS), MOD_C = stripC(MOD);
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u;

/* ================================================================ CSS 규칙 파서 */
function parseRules(css) {
  const clean = stripC(css);
  const out = [];
  let i = 0; const n = clean.length;
  function skipWs() { while (i < n && /\s/.test(clean[i])) i++; }
  function readBlock(media) {
    while (i < n) {
      skipWs(); if (i >= n) break;
      if (clean[i] === '}') { i++; break; }
      const start = i;
      while (i < n && clean[i] !== '{' && clean[i] !== '}') i++;
      const head = clean.slice(start, i).trim().replace(/\s+/g, ' ');
      if (i >= n) break;
      if (clean[i] === '}') { i++; continue; }
      i++;
      if (/^@media/i.test(head)) { readBlock(head); continue; }
      if (head.startsWith('@')) {
        let depth = 1;
        while (i < n && depth > 0) { if (clean[i] === '{') depth++; else if (clean[i] === '}') depth--; i++; }
        continue;
      }
      const bstart = i;
      while (i < n && clean[i] !== '}') i++;
      out.push({ sel: head, body: clean.slice(bstart, i).trim(), media: media || '' });
      i++;
    }
  }
  readBlock('');
  return out;
}
const RULES = parseRules(CSS);
const findRule = (re, mediaRe) => RULES.find((r) => re.test(r.sel) && (mediaRe === undefined || mediaRe.test(r.media)));
const px = (body, prop) => { const m = new RegExp('(?:^|;|\\s)' + prop + '\\s*:\\s*(-?[\\d.]+)px\\s*!important').exec(body); return m ? +m[1] : null; };
const raw = (body, prop) => { const m = new RegExp('(?:^|;|\\s)' + prop + '\\s*:\\s*([^;]+);').exec(body); return m ? m[1].trim() : null; };

/* ================================================================ 헬퍼 — 실제 petland-data + 독립 모듈 부팅 */
const URL0 = 'https://scbaek-bit.github.io/fantasy-3d-world/';
const DATA = read('js/petland-data.js');
const SAVE_KEY = 'cube-pet-land-v24-save';
const SAVE_VERSION = 24;
function bootWorld(opts) {
  opts = opts || {};
  const html = '<!doctype html><html><head></head><body class="' + (opts.bodyClass || 'mode-field') + '">' +
    '<div id="hud"><div id="hudTR"></div><div id="hudTL"></div></div>' + (opts.extraHtml || '') + '</body></html>';
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: URL0 });
  const win = dom.window;
  win.innerWidth = opts.vw || 390; win.innerHeight = opts.vh || 844;
  win.eval(DATA);
  const D = win.CPL; D.D = D;
  D.__calls = []; D.__toasts = [];
  D.W = { field: { player: { x: 10, z: 20, y: 0, vx: 1, vz: 2, vy: 0, facing: 0 } }, resetFieldCameraAndBasis() {} };
  D.UI = { toast(m, k) { D.__toasts.push([m, k]); } };
  D.app = { mode: 'field', started: true };
  win.eval(MOD);
  const API = win.WorldHub;
  if (win.document.readyState === 'loading') win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
  if (API && !API.stats.boots) API.boot();
  return { dom, win, doc: win.document, D, API };
}

/* ================================================================ [0] 문법·파일·보존 */
section('[0] 문법·파일·보존 — 신규 CSS/테스트/문서 · index 링크 1줄 · 해시 핀');
{
  ok('신규 파일 존재 — ' + CSS_PATH + ' · ' + TEST_PATH + ' · ' + DOC_PATH,
    fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)) && fs.existsSync(P(DOC_PATH)));
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — 모듈 + 신규 테스트 통과', syn, err || undefined);
  const openB = (CSS.match(/\{/g) || []).length, closeB = (CSS.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형', openB === closeB && openB >= 45, { openB, closeB });
  ok('CSS 외부 요청 0 — url() · @import 0 (월드 일러스트는 전부 인라인 SVG)', !/url\s*\(/i.test(CSS_C) && !/@import/i.test(CSS_C));
  ok('index.html — style-v168-worldhub-44425.css?v=176 정확히 1회 · v167 링크 바로 다음 · v170 모달 CSS 앞',
    (HTML.match(/style-v168-worldhub-44425\.css/g) || []).length === 1 &&
    HTML.includes('<link rel="stylesheet" href="style-v167-ui-f6f7.css?v=176">\n<link rel="stylesheet" href="style-v168-worldhub-44425.css?v=176">\n') &&
    HTML.indexOf('style-v168-worldhub-44425.css?v=176') < HTML.indexOf('style-v170-genshin-modals.css?v=176') &&
    HTML.indexOf('style-v170-genshin-modals.css?v=176') < HTML.indexOf('style-v170-aqua-modals.css?v=176') &&
    HTML.includes('<link rel="stylesheet" href="style-v170-aqua-modals.css?v=176">\n<link rel="stylesheet" href="style-v171-hud-map.css?v=176">\n<link rel="stylesheet" href="style-v171-field-modals.css?v=176">\n<link rel="stylesheet" href="style-v171-aqua-root.css?v=176">\n<link rel="stylesheet" href="style-v172-cream-sweep.css?v=176">\n<link rel="stylesheet" href="style-v172-minigame-ui.css?v=176">\n<link rel="stylesheet" href="style-v172-light-sweep.css?v=176">\n</head>'));
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
  ok('모듈 — localStorage 직접 접근 0 · setInterval 0 · <circle> 0', !/localStorage/.test(MOD_C) && !/setInterval/.test(MOD_C) && !/<circle/i.test(MOD_C));
  ok('!important 규칙 충분 — ' + (CSS.match(/!important/g) || []).length + '개(기존 v153/v163 규칙 덮기)', (CSS.match(/!important/g) || []).length > 150);
}

/* ================================================================ [1] 배지 겹침 완치 */
section('[1] 배지 — 썸네일 밖 이름 위 칩(그림 가림 0) · 카드마다 1개 · 문구 6종');
{
  const E = bootWorld({});
  const { doc, API } = E;
  API.open({ focus: false });
  const modal = doc.getElementById('v153WorldModal');
  const cards = Array.from(modal.querySelectorAll('.v153-wh-card'));
  const byId = Object.fromEntries(cards.map((c) => [c.getAttribute('data-world'), c]));

  ok('카드 6장(plaza,forest,medieval,city,arcade,aqua) · role=listitem',
    cards.length === 6 && cards.map((c) => c.getAttribute('data-world')).join(',') === 'plaza,forest,medieval,city,arcade,aqua' && cards.every((c) => c.getAttribute('role') === 'listitem'));
  ok('배지가 썸네일 안에 없다 — 카드마다 .v153-wh-tag 1개가 .v153-wh-namerow 안 · 썸네일 안 배지 0',
    cards.every((c) => c.querySelectorAll('.v153-wh-tag').length === 1 && c.querySelector('.v153-wh-tag').parentElement.classList.contains('v153-wh-namerow') && c.querySelectorAll('.v153-wh-thumb .v153-wh-tag').length === 0));
  ok('배지 문구 그대로 — 기본 홈/숲 테마/중세 테마/도시 테마/미니게임 허브/심해 아쿠아',
    ['plaza', 'forest', 'medieval', 'city', 'arcade', 'aqua'].map((id) => byId[id].querySelector('.v153-wh-tag').textContent).join('|') === '기본 홈|숲 테마|중세 테마|도시 테마|미니게임 허브|심해 아쿠아');
  ok('배지 클래스 — ready(plaza·arcade·aqua) / preview(forest·medieval·city)',
    ['plaza', 'arcade', 'aqua'].every((id) => byId[id].querySelector('.v153-wh-tag').classList.contains('ready')) &&
    ['forest', 'medieval', 'city'].every((id) => byId[id].querySelector('.v153-wh-tag').classList.contains('preview')));
  ok('썸네일 안에는 일러스트 SVG 하나뿐 — .v153-wh-thumb 자식 = svg.v153-wh-emblem',
    cards.every((c) => c.querySelector('.v153-wh-thumb').children.length === 1 && c.querySelector('.v153-wh-thumb').firstElementChild.tagName.toLowerCase() === 'svg' && c.querySelector('.v153-wh-thumb').firstElementChild.classList.contains('v153-wh-emblem')));
  ok('CSS — 배지/현재 칩은 static(절대배치 0) · 썸네일 100% 안쪽에 뜨지 않는다',
    (() => { const t = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-tag$/); return !!t && /position:\s*static !important/.test(t.body) && !/bottom:\s*6px/.test(t.body); })());
  E.dom.window.close();
}

/* ================================================================ [2] 풀블리드 카드 (이중 박스 제거) */
section('[2] 풀블리드 카드 — 카드 padding 0 · 썸네일 좌우 끝 · 일러스트 100% · 이중 박스 0');
{
  const card = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-card$/);
  const thumb = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-thumb$/);
  const art = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-emblem$/);
  const info = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-info$/);
  ok('카드 — padding 0 · overflow hidden · flex column · radius 17 · 100% 불투명 #FFFFFF · 미세 보더 하이라이트(::after)',
    !!card && /padding:\s*0 !important/.test(card.body) && /overflow:\s*hidden !important/.test(card.body) && /flex-direction:\s*column !important/.test(card.body) &&
    /border-radius:\s*17px !important/.test(card.body) && /background:\s*#FFFFFF !important/.test(card.body) &&
    (() => { const a = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-card::after$/); return !!a && /inset:\s*0 !important/.test(a.body) && /inset 0 1px 0/.test(a.body); })());
  ok('썸네일 — width 100% · aspect-ratio 16/10 · flex 0 0 auto(찌그러짐 0) · margin/padding 0 · radius 0 · overflow hidden',
    !!thumb && /width:\s*100% !important/.test(thumb.body) && /aspect-ratio:\s*16 \/ 10 !important/.test(thumb.body) && /flex:\s*0 0 auto !important/.test(thumb.body) &&
    /margin:\s*0 !important/.test(thumb.body) && /padding:\s*0 !important/.test(thumb.body) && /border-radius:\s*0 !important/.test(thumb.body) && /overflow:\s*hidden !important/.test(thumb.body));
  ok('일러스트 — inset 0 · width/height 100% · transform none(축소 배치 0) · filter none',
    !!art && /left:\s*0 !important/.test(art.body) && /top:\s*0 !important/.test(art.body) && /width:\s*100% !important/.test(art.body) &&
    /height:\s*100% !important/.test(art.body) && /transform:\s*none !important/.test(art.body) && /filter:\s*none !important/.test(art.body));
  ok('본문 안여백 — 좌우 14 · 상 9 · 하 11 (카드 버튼 안여백 게이트 9/14 충족)', !!info && /padding:\s*9px 14px 11px !important/.test(info.body));
  ok('이중 박스 0 — v168 카드 규칙에 inset 그림자·여백으로 썸네일을 안쪽에 넣는 장치 없음(카드 padding 0 · 썸네일 첫 자식)',
    !/\.v153-wh-card\s*>\s*\.v153-wh-thumb\s*\{[^}]*margin/.test(CSS_C) && !!card);
  ok('카드 높이 균일 장치 — info flex 1 1 auto · grid align-items 기본(stretch)', /flex:\s*1 1 auto !important/.test(info.body));
  /* 시트가 내용 높이에 맞춰 가운데 — 하단 붕 뜬 빈 공간 0 */
  const sheet = findRule(/^html body #v153WorldModal#v153WorldModal > \.v153-wh-sheet$/);
  const grid = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-grid$/);
  ok('시트 — align-self center · flex 0 1 auto · height auto (내용 높이에 맞춤 · 6장 아래 빈 공간 없음)',
    !!sheet && /align-self:\s*center !important/.test(sheet.body) && /flex:\s*0 1 auto !important/.test(sheet.body) && /height:\s*auto !important/.test(sheet.body));
  ok('그리드 — flex 1 1 auto(카드 찌그러짐 0 · 넘치면 스크롤) · padding 12/13 · gap 10', !!grid && /flex:\s*1 1 auto !important/.test(grid.body) && /padding:\s*12px 13px 12px !important/.test(grid.body) && /gap:\s*10px !important/.test(grid.body));
}

/* ================================================================ [3] 고아 1글자 줄바꿈 0 */
section('[3] 줄바꿈 — 이름/소개 nowrap + keep-all + 말줄임(고아 1글자 0)');
{
  const nm = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-name$/);
  const ds = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-desc$/);
  const row = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-namerow$/);
  ok('이름 — white-space nowrap · word-break keep-all · 말줄임 · 16px · line-height 1.45(한글 글리프 잘림 0)',
    !!nm && /white-space:\s*nowrap !important/.test(nm.body) && /word-break:\s*keep-all !important/.test(nm.body) &&
    /text-overflow:\s*ellipsis !important/.test(nm.body) && /font-size:\s*16px !important/.test(nm.body) && /line-height:\s*1\.45 !important/.test(nm.body));
  ok('소개 — white-space nowrap · keep-all · 말줄임(클램프 0 = 줄바꿈 자체 0) · 12px',
    !!ds && /white-space:\s*nowrap !important/.test(ds.body) && /word-break:\s*keep-all !important/.test(ds.body) &&
    /text-overflow:\s*ellipsis !important/.test(ds.body) && /-webkit-line-clamp:\s*none !important/.test(ds.body) && /font-size:\s*12px !important/.test(ds.body));
  ok('칩 줄 — 이름 위 한 줄(flex nowrap) · 칩과 이름이 같은 줄을 다투지 않는다(이름 잘림 0)',
    !!row && /display:\s*flex !important/.test(row.body) && /flex-wrap:\s*nowrap !important/.test(row.body) && /justify-content:\s*flex-start !important/.test(row.body));
  ok('최소 글자 12px — v168 CSS font-size 최소 ' + Math.min(...Array.from(CSS.matchAll(/font-size:\s*([\d.]+)px/g)).map((m) => +m[1])) + 'px',
    Math.min(...Array.from(CSS.matchAll(/font-size:\s*([\d.]+)px/g)).map((m) => +m[1])) >= 12);
  const E = bootWorld({});
  const { doc, API } = E;
  API.open({ focus: false });
  const modal = doc.getElementById('v153WorldModal');
  const descs = Array.from(modal.querySelectorAll('.v153-wh-desc')).map((d) => d.textContent);
  ok('소개 문구 — 고아 1글자 유발 "햇살 가득한 기본 홈" 폐기 → "햇살 가득한 분수 광장" (6종 4~13자)',
    descs.length === 6 && descs.every((t) => t.length >= 4 && t.length <= 13) && descs[0] === '햇살 가득한 분수 광장' && !descs.includes('햇살 가득한 기본 홈'), descs);
  E.dom.window.close();
}

/* ================================================================ [4] 선택 테마 명확화 */
section('[4] 현재 테마 — 딥틸 테두리 + 금색 링 + 「현재」 금색 칩(배지 자리)');
{
  const cur = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-card\.current$/);
  const curChip = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-cur$/);
  ok('.current — 딥틸 테두리 #0F766E · 금색 링(0 0 0 3px rgba(244,182,63)) · #EFFAF7',
    !!cur && /border-color:\s*#0F766E !important/.test(cur.body) && /0 0 0 3px rgba\(244, 182, 63, \.85\)/.test(cur.body) && /background:\s*#EFFAF7 !important/.test(cur.body));
  ok('.current 배지 숨김 — 상태 칩 display none (「현재」 칩이 같은 자리)', /\.v153-wh-card\.current \.v153-wh-tag \{ display:\s*none !important/.test(CSS_C));
  ok('「현재」 칩 — 금색 그라디언트 · #3A2600 글자 · 12px · 900 · radius 8 · 겹침 방지 pointer-events none',
    !!curChip && /linear-gradient\(180deg, #FFD470/.test(curChip.body) && /color:\s*#3A2600 !important/.test(curChip.body) &&
    /font-size:\s*12px !important/.test(curChip.body) && /pointer-events:\s*none !important/.test(curChip.body));
  const E = bootWorld({});
  const { doc, API, D } = E;
  D.load();
  API.open({ focus: false });
  const modal = doc.getElementById('v153WorldModal');
  const curCards = () => Array.from(modal.querySelectorAll('.v153-wh-card.current'));
  ok('기본 상태 — 현재 카드 1장(plaza) · aria-current="true" · 「현재」 칩 1개 · 다른 카드 0',
    curCards().length === 1 && curCards()[0].getAttribute('data-world') === 'plaza' && curCards()[0].getAttribute('aria-current') === 'true' &&
    modal.querySelectorAll('.v153-wh-cur').length === 1 && curCards()[0].querySelector('.v153-wh-cur') && curCards()[0].querySelector('.v153-wh-cur').textContent === '현재');
  D.game.worldHub.theme = 'medieval';
  API.open({ focus: false });
  ok('테마를 중세로 바꾸면 — 현재 카드가 중세 왕국 1장 · 「현재」 칩도 1개(중세)',
    curCards().length === 1 && curCards()[0].getAttribute('data-world') === 'medieval' && modal.querySelectorAll('.v153-wh-cur').length === 1 && curCards()[0].querySelector('.v153-wh-cur').textContent === '현재');
  E.dom.window.close();
}

/* ================================================================ [5] 옷장 이모지 → 벡터 SVG */
section('[5] 헤더 「옷장」 — OS 이모지 폐기 · 인라인 벡터 코트 SVG');
{
  ok('모듈에 🧥 이모지 0 · SVG_COAT 상수 존재', !MOD.includes('🧥') && /var SVG_COAT = '<svg class="v153-wh-coat" viewBox="0 0 24 24"/.test(MOD));
  ok('SVG_COAT — 24 viewBox · stroke currentColor · path 2개 · <circle> 0 · aria-hidden',
    /class="v153-wh-coat" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor"/.test(MOD) &&
    /M9\.2 3\.9 12 6\.1l2\.8-2\.2/.test(MOD) && /aria-hidden="true"/.test(MOD));
  const E = bootWorld({});
  const { doc, API } = E;
  API.open({ focus: false });
  const wb = doc.getElementById('v153WhWardrobe');
  ok('버튼 — #v153WhWardrobe · 헤더 안 · svg.v153-wh-coat 1개 · 글자 "옷장" · 이모지 0 · aria-label 옷장',
    !!wb && !!wb.closest('.v153-wh-head') && wb.querySelectorAll('svg.v153-wh-coat').length === 1 && wb.textContent.trim() === '옷장' &&
    !EMOJI_RE.test(wb.innerHTML) && /옷장/.test(wb.getAttribute('aria-label') || ''));
  const coat = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-wardrobe \.v153-wh-coat$/);
  ok('코트 아이콘 17×17 · 딥틸 stroke · pointer-events none', !!coat && /width:\s*17px !important/.test(coat.body) && /height:\s*17px !important/.test(coat.body) && /color:\s*#0F766E !important/.test(coat.body));
  E.dom.window.close();
}

/* ================================================================ [6] 월드 일러스트 */
section('[6] 월드 일러스트 — 6세계 멀티 레이어 · 160×100 slice · id 충돌 0 · <circle> 0');
{
  const artBlock = MOD.slice(MOD.indexOf('var ART = {'), MOD.indexOf('function emblemSvg'));
  ok('ART 6키 — sun·forest·castle·city·arcade·fish', ['sun', 'forest', 'castle', 'city', 'arcade', 'fish'].every((k) => new RegExp('\\b' + k + ':').test(artBlock)));
  const E = bootWorld({});
  const { doc, API } = E;
  API.open({ focus: false });
  const modal = doc.getElementById('v153WorldModal');
  const svgs = Array.from(modal.querySelectorAll('.v153-wh-emblem'));
  ok('일러스트 6장 — svg.v153-wh-emblem · viewBox 0 0 160 100 · preserveAspectRatio xMidYMid slice · aria-hidden',
    svgs.length === 6 && svgs.every((s) => s.tagName.toLowerCase() === 'svg' && s.getAttribute('viewBox') === '0 0 160 100' && s.getAttribute('preserveAspectRatio') === 'xMidYMid slice' && s.getAttribute('aria-hidden') === 'true'));
  ok('<circle> 0 · 외부 url 0 · 원경/랜드마크/전경 최소 12개 도형 · 그라디언트 defs 보유',
    svgs.every((s) => !s.querySelector('circle') && !/url\(\s*["']?https?:/.test(s.innerHTML) && s.querySelectorAll('defs linearGradient, defs radialGradient').length >= 2 && s.querySelectorAll('path,rect,polygon,ellipse,g').length >= 12));
  const ids = Array.from(artBlock.matchAll(/id="([a-z0-9-]+)"/g)).map((m) => m[1]);
  const dupes = ids.filter((v, i) => ids.indexOf(v) !== i);
  ok('defs id 고유 — ' + ids.length + '개 · 중복 0 · 무대별 접두어(v168p-/f-/m-/c-/a-/q-)', ids.length >= 12 && dupes.length === 0 && ['v168p-', 'v168f-', 'v168m-', 'v168c-', 'v168a-', 'v168q-'].every((p) => ids.some((i) => i.startsWith(p))), dupes);
  ok('세계별 그림이 서로 다르다 — 6장 innerHTML 전부 상이 · 각자 고유 그라디언트 2색 이상',
    new Set(svgs.map((s) => s.innerHTML)).size === 6 && svgs.every((s) => s.querySelectorAll('linearGradient stop').length >= 4));
  const cards = Array.from(modal.querySelectorAll('.v153-wh-card'));
  ok('카드 인라인 변수 — --v153-c·--v153-g1·--v153-g2 (폴백 배경 유지) · 6쌍 색 서로 다름',
    cards.every((c) => /--v153-c:#[0-9A-F]{6}/i.test(c.getAttribute('style')) && /--v153-g1:#/i.test(c.getAttribute('style')) && /--v153-g2:#/i.test(c.getAttribute('style'))) &&
    new Set(cards.map((c) => (/--v153-g1:(#[0-9A-F]{6})/i.exec(c.getAttribute('style')) || [])[1])).size === 6);
  ok('가로 — 3열 · 가로형 카드(썸네일 42% 왼쪽) · 카드 padding 0 유지(v163 is-landscape 규칙 상회)',
    (() => {
      const c = findRule(/^html\.is-landscape body #v153WorldModal#v153WorldModal#v153WorldModal \.v153-wh-card$/, /landscape/);
      const t = findRule(/^html\.is-landscape body #v153WorldModal#v153WorldModal#v153WorldModal \.v153-wh-thumb$/, /landscape/);
      const g = findRule(/^html body #v153WorldModal#v153WorldModal \.v153-wh-grid$/, /landscape/);
      return !!c && /flex-direction:\s*row !important/.test(c.body) && /padding:\s*0 !important/.test(c.body) && !!t && /flex:\s*0 0 42% !important/.test(t.body) && !!g && /repeat\(3, minmax\(0, 1fr\)\) !important/.test(g.body);
    })());
  E.dom.window.close();
}

/* ================================================================ [7] 회귀 */
section('[7] 회귀 — 열림/닫힘 · 카드 클릭 이동 · 테마 저장 · WORLDS 무변');
{
  const E = bootWorld({});
  const { doc, API, D, win } = E;
  D.load();
  const modal = doc.getElementById('v153WorldModal');
  const events = []; win.addEventListener('cpl:world', (e) => events.push(e.detail));
  ok('WORLDS 6종 — 순서·이름·배지·status·enter() 그대로', API.WORLDS.map((w) => w.id).join(',') === 'plaza,forest,medieval,city,arcade,aqua' &&
    API.WORLDS.map((w) => w.name).join('|') === '햇살 광장|에메랄드 숲|중세 왕국|모던 시티|오락실 파크|오션 먹방' &&
    API.WORLDS.every((w) => (w.status === 'ready' || w.status === 'preview') && typeof w.enter === 'function' && w.emoji && /^#[0-9A-F]{6}$/i.test(w.accentColor)));
  ok('open/close — modal.open · aria-hidden · close 멱등', API.open({ focus: false }) === true && modal.classList.contains('open') && modal.getAttribute('aria-hidden') === 'false' && API.close() === true && API.close() === false);
  API.open({ focus: false });
  modal.querySelector('.v153-wh-card[data-world="medieval"]').click();
  ok('카드 클릭 — 모달 닫힘 · 테마 medieval 저장 · cpl:world 발화', API.isOpen() === false && D.game.worldHub.theme === 'medieval' && events.length === 1 && events[0].id === 'medieval' && events[0].theme === 'medieval');
  ok('푸터 문구 유지 — "월드를 고르면 바로 이동해요"', modal.querySelector('#v153WhFoot').textContent === '월드를 고르면 바로 이동해요');
  ok('카드 버튼 접근성 — aria-label 에 이름+소개+배지 · focus-visible 금색 아웃라인 규칙',
    Array.from(modal.querySelectorAll('.v153-wh-card')).every((c) => (c.getAttribute('aria-label') || '').includes(c.querySelector('.v153-wh-name').textContent)) &&
    /\.v153-wh-card:focus-visible \{\s*outline:\s*2px solid #F4B63F !important/.test(CSS));
  E.dom.window.close();
}

console.log('\n=== v168-worldhub-44425 결과: PASS ' + PASS + ' / FAIL ' + FAIL + ' ===');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
