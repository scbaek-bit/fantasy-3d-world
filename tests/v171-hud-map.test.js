/* 🗺️ v171 병렬 1 — 44575 본게임 HUD(내 위치 마커 · 지역 칩 캡슐 · MP 40 아이콘 · 꺾쇠) + 44577 월드 맵 원신 통일
   실행: node tests/v171-hud-map.test.js   (Node + jsdom · Playwright/Chromium/스크린샷 0)
   검증:
     [0] 파일 · node --check · CSS 중괄호 균형 · 외부 요청 0 · index.html 최후미 link 1줄 · 전 규칙 특이도 접두사
     [1] 44577 월드 맵 — 다크 슬레이트 rgba(16,24,38,.95) + 골드 림 rgba(232,199,122,.48) + blur 0 · 제목/부제/닫기 ×
     [2] 44577 구역 카드 — 2열 · rgba(255,255,255,.06) · 이름 12.5px / 부제 10px · «…» 말줄임 0 · 현재 위치 골드 림
     [3] 44577 핀 — 다크 슬레이트 글라스 + 지역 색 링 · 컴팩트 라벨 10.5px(1px 6px · blur 0)
     [4] 44575 HUD — 지역 칩 다크 슬레이트 글래스 캡슐 rgba(12,20,30,.68) + 얇은 골드 림 · 30px 정렬 · 베일 완화
     [5] 44575 꺾쇠 — 접힘 v(180deg) / 펼침 ^(0deg) (#chipsToggle · #trToggle)
     [6] 44575 JS — drawMinimap 스텁 캔버스 실행: 시야 부채꼴 + 골드 펄스 링 + 화이트/골드 화살표
     [7] 44577 JS — openWorldMap 이 현재 지역 카드·핀에 is-here 부여 (zoneInfo 가드)
     [8] 44575 MP 40 별 원인·교체 — FIX.star_gold → fire_staff (jsdom 실행 · 에셋 존재) */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

const CSS_PATH = 'style-v171-hud-map.css';
const CSS = read(CSS_PATH);
const HTML = read('index.html');
const AUI_JS = read('js/petland-arcade-ui.js');
const WORLD_JS = read('js/petland-world.js');
const HUD_JS = read('js/petland-v169-genshin-hud.js');
const PREFIX = 'html body:not(#v171ha):not(#v171hb):not(#v171hc)';

/* ================================================================ CSS 규칙 파서 */
function parseRules(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = []; let i = 0; const n = clean.length;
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
      if (head.startsWith('@')) { let depth = 1; while (i < n && depth > 0) { if (clean[i] === '{') depth++; else if (clean[i] === '}') depth--; i++; } continue; }
      const bstart = i; while (i < n && clean[i] !== '}') i++;
      const body = clean.slice(bstart, i).trim(); i++;
      if (head) out.push({ sel: head, body, media });
    }
  }
  readBlock('');
  return out;
}
const RULES = parseRules(CSS);
const splitSel = (sel) => { const out = []; let d = 0, cur = ''; for (const ch of sel) { if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
const POS = /orientation:\s*portrait/;
const allRules = (selRe, mediaRe) => RULES.filter((r) => (mediaRe ? mediaRe.test(r.media) : true) && splitSel(r.sel).some((s) => selRe.test(s)));
const one = (selRe, mediaRe, bodyRe) => allRules(selRe, mediaRe).filter((r) => bodyRe.test(r.body));

/* ================================================================ [0] 파일 · 문법 · 로드 */
console.log('\n=== [0] 파일 · node --check · CSS 균형 · index.html 최후미 link ===');
{
  ok('신규 파일 존재 — style-v171-hud-map.css · tests/v171-hud-map.test.js', fs.existsSync(P(CSS_PATH)) && fs.existsSync(P('tests/v171-hud-map.test.js')));
  let syn = true, err = '';
  for (const f of ['js/petland-arcade-ui.js', 'js/petland-world.js', 'js/petland-v169-genshin-hud.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — petland-arcade-ui.js · petland-world.js · petland-v169-genshin-hud.js', syn, err || undefined);
  const ob = (CSS.match(/\{/g) || []).length, cb = (CSS.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형 (40쌍 이상)', ob === cb && ob >= 40, { ob, cb });
  ok('CSS 외부 요청 0 — @import 0 · http(s) url() 0 (data: SVG 만)', !/@import/i.test(CSS) && !/url\(\s*["']?https?:/i.test(CSS));
  ok('모든 규칙이 html body:not(#v171ha):not(#v171hb):not(#v171hc) 접두사 (특이도 우회)',
    RULES.length > 40 && RULES.every((r) => splitSel(r.sel).every((s) => s.startsWith('html body') && s.includes(':not(#v171ha):not(#v171hb):not(#v171hc)'))),
    RULES.filter((r) => !splitSel(r.sel).every((s) => s.includes(':not(#v171ha)'))).map((r) => r.sel).slice(0, 3));
  ok('index.html — style-v171-hud-map.css?v=179 정확히 1회 · v170-aqua-modals 바로 다음 · field-modals·aqua-root 바로 앞',
    (HTML.match(/style-v171-hud-map\.css/g) || []).length === 1 &&
    HTML.includes('<link rel="stylesheet" href="style-v170-aqua-modals.css?v=179">\n<link rel="stylesheet" href="style-v171-hud-map.css?v=179">\n<link rel="stylesheet" href="style-v171-field-modals.css?v=179">\n<link rel="stylesheet" href="style-v171-aqua-root.css?v=179">\n<link rel="stylesheet" href="style-v172-cream-sweep.css?v=179">\n<link rel="stylesheet" href="style-v172-minigame-ui.css?v=179">\n<link rel="stylesheet" href="style-v172-light-sweep.css?v=179">\n</head>'));
}

/* ================================================================ [1] 월드 맵 셸 */
console.log('\n=== [1] 44577 월드 맵 — 다크 슬레이트 글래스 + 골드 림 · 제목/부제/닫기 ===');
{
  ok('딤 — rgba(4, 8, 15, .60) + blur 0', one(/#worldMapModal#worldMapModal\.v9-modal$/, null, /background:\s*rgba\(4, 8, 15, \.60\) !important/).length >= 1);
  const sheet = one(/#worldMapModal#worldMapModal\.v9-modal > \.v9-sheet$/, null, /rgba\(16, 24, 38, \.95\) !important/);
  ok('셸 — 배경 rgba(16, 24, 38, .95) · 골드 림 1px rgba(232, 199, 122, .48) inset · backdrop-filter none',
    sheet.length >= 1 && sheet.some((r) => /inset 0 0 0 1px var\(--v171-rim\)/.test(r.body)) && CSS.includes('--v171-rim: rgba(232, 199, 122, .48)') &&
    sheet.every((r) => /-webkit-backdrop-filter:\s*none !important/.test(r.body) && /backdrop-filter:\s*none !important/.test(r.body)));
  ok('헤더 — 투명 + 골드 분리선 rgba(232, 199, 122, .22) · 제목 크림 #F5ECD6 · 부제 연골드/실버',
    one(/#worldMapModal#worldMapModal > \.v9-sheet > \.sheet-head$/, null, /border-bottom:\s*1px solid rgba\(232, 199, 122, \.22\)/).length >= 1 &&
    one(/#worldMapModal#worldMapModal > \.v9-sheet \.sheet-title b$/, null, /color:\s*var\(--v171-cream\) !important/).length >= 1 &&
    CSS.includes('--v171-cream: #F5ECD6') &&
    one(/#worldMapModal#worldMapModal > \.v9-sheet \.sheet-title span$/, null, /color:\s*rgba\(226, 210, 170, \.82\) !important/).length >= 1);
  const xb = one(/#worldMapModal#worldMapModal > \.v9-sheet > \.sheet-head > \.v9-back\.v9-back::before$/, null, /stroke='%23FFE27A'/);
  ok('닫기 × — 다크 원 + 골드 림 inset + 골드 ✕ SVG(%23FFE27A) · 색 투명(글자 0)',
    xb.length >= 1 && one(/#worldMapModal#worldMapModal > \.v9-sheet > \.sheet-head > \.v9-back\.v9-back$/, null, /rgba\(28, 40, 62, \.94\)/).length >= 1 && xb.some((r) => /center \/ contain no-repeat/.test(r.body)));
  ok('모달 내부 전 요소 blur 0 (60fps)', one(/#worldMapModal#worldMapModal \*$/, null, /backdrop-filter:\s*none !important/).length >= 1);
  ok('스크롤바 — 4px 골드 썸 rgba(232, 199, 122, .40)', one(/#worldMapModal#worldMapModal \*::-webkit-scrollbar-thumb$/, null, /rgba\(232, 199, 122, \.40\)/).length >= 1 &&
    one(/#worldMapModal#worldMapModal \*::-webkit-scrollbar$/, null, /width:\s*4px !important/).length >= 1);
  ok('지도 프레임 — 흰 인셋 테두리 제거(골드 림 + 딥 밴드) · 안내 문구 크림 디밍',
    one(/#worldMapModal#worldMapModal \.wm-wrap\.v63-wm$/, null, /inset 0 0 0 1\.5px rgba\(232, 199, 122, \.58\)/).length >= 1 &&
    one(/#worldMapModal#worldMapModal \.wm-legend$/, null, /var\(--v171-cream-dim\) !important/).length >= 1);
  ok('옛 흰/크림 배경 규칙을 이기는 id 2회(#worldMapModal#worldMapModal) 사용', /#worldMapModal#worldMapModal > \.v9-sheet\b/.test(CSS) && /#worldMapPins#worldMapPins/.test(CSS));
}

/* ================================================================ [2] 구역 카드 */
console.log('\n=== [2] 44577 구역 카드 — 2열 · 다크 슬레이트 · 풀네임 100% (말줄임 0) ===');
{
  const list = one(/#worldMapModal#worldMapModal \.v63-wm-list$/, null, /grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\) !important/);
  ok('구역 카드 그리드 3열 → 2열 (repeat(2, minmax(0, 1fr)))', list.length >= 1);
  const card = one(/#worldMapModal#worldMapModal \.v63-wm-card$/, null, /background:\s*rgba\(255, 255, 255, \.06\) !important/);
  ok('카드 배경 rgba(255, 255, 255, .06) + 골드 림 inset rgba(232, 199, 122, .24)', card.length >= 1 && card.some((r) => /inset 0 0 0 1px rgba\(232, 199, 122, \.24\)/.test(r.body)));
  const b = one(/#worldMapModal#worldMapModal \.v63-wm-card b$/, null, /font-size:\s*12\.5px !important/);
  const sm = one(/#worldMapModal#worldMapModal \.v63-wm-card small$/, null, /font-size:\s*10px !important/);
  ok('이름 12.5px · 부제/방향 10px (요청 12~12.5 / 10)', b.length >= 1 && sm.length >= 1);
  ok('«…» 말줄임 0 — b/small text-overflow: clip + overflow: visible · CSS 전체에 text-overflow: ellipsis 0',
    b.every((r) => /text-overflow:\s*clip !important/.test(r.body) && /overflow:\s*visible !important/.test(r.body)) &&
    sm.every((r) => /text-overflow:\s*clip !important/.test(r.body) && /overflow:\s*visible !important/.test(r.body)) &&
    !/text-overflow:\s*ellipsis/.test(CSS));
  ok('이름 nowrap 유지 (2열 폭에서 풀네임 한 줄) · 아이콘 30px', b.every((r) => /white-space:\s*nowrap !important/.test(r.body)) &&
    one(/#worldMapModal#worldMapModal \.v63-wm-card img$/, null, /width:\s*30px !important/).length >= 1);
  ok('현재 위치 카드(.is-here) — 골드 림 1.5px rgba(255, 226, 122, .86) + 이름 골드 #FFE27A',
    one(/#worldMapModal#worldMapModal \.v63-wm-card\.is-here$/, null, /inset 0 0 0 1\.5px rgba\(255, 226, 122, \.86\)/).length >= 1 &&
    one(/#worldMapModal#worldMapModal \.v63-wm-card\.is-here b$/, null, /var\(--v171-gold\)/).length >= 1);
}

/* ================================================================ [3] 핀 · 라벨 */
console.log('\n=== [3] 44577 지도 핀 — 다크 슬레이트 글라스 + 컴팩트 라벨 ===');
{
  const pin = one(/#worldMapPins#worldMapPins \.v63-pin$/, null, /radial-gradient\(circle at 32% 24%, rgba\(46, 64, 94, \.96\)/);
  ok('핀 배경 — 다크 슬레이트 글라스 radial + 지역 색 테두리 var(--pin) + 골드 inset', pin.length >= 1 && pin.some((r) => /border:\s*2\.5px solid var\(--pin, #E8C77A\) !important/.test(r.body)));
  ok('현재 위치 핀(.is-here) — 3px 골드 링 rgba(255, 226, 122, .92)', one(/#worldMapPins#worldMapPins \.v63-pin\.is-here$/, null, /0 0 0 3px rgba\(255, 226, 122, \.92\)/).length >= 1);
  const lbl = one(/#worldMapPins#worldMapPins \.v63-pin \.v63-pin-lbl$/, null, /font-size:\s*10\.5px !important/);
  ok('핀 라벨 — 12px → 10.5px · 패딩 1px 6px · 골드 얇은 림 rgba(232, 199, 122, .42) · blur 0', lbl.length >= 1 &&
    lbl.some((r) => /padding:\s*1px 6px 1\.5px !important/.test(r.body)) && lbl.some((r) => /border:\s*1px solid rgba\(232, 199, 122, \.42\) !important/.test(r.body)) &&
    lbl.every((r) => /backdrop-filter:\s*none !important/.test(r.body)));
  ok('메인(광장) 라벨 — 골드 그라디언트 + 잉크 #2A1D04 · 10.5px', one(/#worldMapPins#worldMapPins \.v63-pin\.is-main \.v63-pin-lbl$/, null, /var\(--v171-gold-btn\)/).length >= 1 &&
    one(/#worldMapPins#worldMapPins \.v63-pin\.is-main \.v63-pin-lbl$/, null, /color:\s*var\(--v171-gold-ink\) !important/).length >= 1);
}

/* ================================================================ [4] HUD 지역 칩 · 베일 */
console.log('\n=== [4] 44575 HUD — 지역 칩 다크 슬레이트 글래스 캡슐 · 미니맵 베일 완화 ===');
{
  const chip = one(/#zoneChip#zoneChip$/, POS, /var\(--v171-chip\) !important/);
  ok('지역 칩(세로·접힘) — rgba(12, 20, 30, .68) 캡슐 + 얇은 골드 림 rgba(232, 199, 122, .46)', CSS.includes('--v171-chip: rgba(12, 20, 30, .68)') &&
    chip.length >= 1 && chip.some((r) => /inset 0 0 0 1px rgba\(232, 199, 122, \.46\)/.test(r.body)) && chip.some((r) => /border-radius:\s*999px !important/.test(r.body)));
  ok('높이 30px — 옆 v 꺾쇠 버튼(30×30)과 같은 중심선 · 패딩 0 9px 0 8px · 글씨 14px(고정 160px 칩 줄에 캡슐 149px 이하 수용)', chip.some((r) => /height:\s*30px !important/.test(r.body) && /min-height:\s*30px !important/.test(r.body)) &&
    chip.some((r) => /padding:\s*0 9px 0 8px !important/.test(r.body)) && chip.some((r) => /font-size:\s*14px !important/.test(r.body)));
  ok('360px대 좁은 화면 — 글씨 13px · 패딩 8px 축소 규칙(max-width: 380px)', one(/#zoneChip#zoneChip #zoneChipTx#zoneChipTx$/, /max-width:\s*380px/, /font-size:\s*13px !important/).length >= 1);
  ok('지역 칩 글씨 — 크림 #F5ECD6 · text-shadow 제거 · font-weight 800',
    one(/#zoneChip#zoneChip #zoneChipTx#zoneChipTx$/, POS, /text-shadow:\s*none !important/).length >= 1 &&
    one(/#zoneChip#zoneChip #zoneChipTx#zoneChipTx$/, POS, /color:\s*var\(--v171-cream\) !important/).length >= 1);
  ok('캡슐 규칙은 세로(portrait/min-height 561) 미디어 안에만 — 가로 컴팩트(148px) 무접촉', one(/#zoneChip#zoneChip$/, null, /var\(--v171-chip\)/).every((r) => POS.test(r.media)));
  ok('옆 꺾쇠 정렬 — #chipsToggle align-self: center', one(/#chipsToggle#chipsToggle$/, POS, /align-self:\s*center !important/).length >= 1);
  ok('미니맵 베일 완화 — 중앙 rgba(10, 20, 32, .08) / 가장자리 rgba(6, 14, 24, .60)', one(/#mapBtn\.v9-minimap::after$/, POS, /rgba\(10, 20, 32, \.08\) 0%, rgba\(10, 20, 32, \.24\) 60%, rgba\(6, 14, 24, \.60\) 100%/).length >= 1);
}

/* ================================================================ [5] 꺾쇠 방향 */
console.log('\n=== [5] 44575 꺾쇠 — 접힘 v(180deg) / 펼침 ^(0deg) ===');
{
  ok('#chipsToggle 접힘(.chips-collapsed) → rotate(180deg)', one(/#chipsToggle#chipsToggle::before$/, null, /rotate\(180deg\) !important/).some((r) => /chips-collapsed/.test(r.sel)));
  ok('#chipsToggle 펼침(:not(.chips-collapsed)) → rotate(0deg)', one(/#chipsToggle#chipsToggle::before$/, null, /rotate\(0deg\) !important/).some((r) => /:not\(\.chips-collapsed\)/.test(r.sel)));
  ok('#trToggle 접힘(.tr-collapsed) → rotate(180deg)', one(/#trToggle\.tr-toggle::before$/, null, /rotate\(180deg\) !important/).some((r) => /\.tr-collapsed/.test(r.sel)));
  ok('#trToggle 펼침(:not(.tr-collapsed)) → rotate(0deg)', one(/#trToggle\.tr-toggle::before$/, null, /rotate\(0deg\) !important/).some((r) => /:not\(\.tr-collapsed\)/.test(r.sel)));
  const V169 = read('style-v169-genshin-hud.css');
  ok('v169 원본 규칙도 같은 방향 (충돌 0)', /mode-field\.tr-collapsed[^{]*#trToggle::before\s*\{[^}]*rotate\(180deg\)/.test(V169) && /mode-field:not\(\.tr-collapsed\)[^{]*#trToggle::before\s*\{[^}]*rotate\(0deg\)/.test(V169));
  ok('JS 상태와 일치 — trToggle aria-expanded = !trCollapsed · chipsToggle aria-expanded = !chipsCollapsed',
    /setAttribute\('aria-expanded', c \? 'false' : 'true'\)/.test(read('js/petland-v119-hud.js')) &&
    /t\.setAttribute\('aria-expanded', c \? 'false' : 'true'\)/.test(read('js/petland-v92.js')));
}

/* ================================================================ [6] drawMinimap 스텁 캔버스 실행 */
console.log('\n=== [6] 44575 drawMinimap — 시야 부채꼴 + 골드 펄스 링 + 화이트/골드 화살표 ===');
{
  const i0 = WORLD_JS.indexOf('W.drawMinimap = function(ctx, size){');
  let k = WORLD_JS.indexOf('{', i0), d = 0;
  for (; k < WORLD_JS.length; k++) { if (WORLD_JS[k] === '{') d++; else if (WORLD_JS[k] === '}') { d--; if (d === 0) { k++; break; } } }
  const src = WORLD_JS.slice(i0, k) + ';';
  ok('W.drawMinimap 추출 성공', i0 > 0 && src.length > 3000, src.length);
  const log = [];
  const gradStops = [];
  const ctx = new Proxy({}, {
    get(t, p) {
      if (p in t) return t[p];
      if (p === 'createRadialGradient') return (...a) => { log.push(['createRadialGradient', ...a]); return { addColorStop: (o, c) => gradStops.push([o, c]) }; };
      return (...a) => { log.push([p, ...a]); };
    },
    set(t, p, v) { t[p] = v; log.push(['<set>', p, v]); return true; }
  });
  const Fd = { night: false, FOREST: { x: -36, z: -34 }, MEADOW: { x: 30, z: -26 }, RUINS: { x: 34, z: 32 }, SNOW: { x: 46, z: -74, r: 18 }, POND: { x: -30, z: 24, r: 11 }, CAFE: { x: -16, z: -6.5 }, DUNGEON: { x: 44, z: -22 }, ARCADE: { x: 7.4, z: -5.8 }, wild: [], guide: null, player: { x: 0, z: 6, facing: 0.7 }, t: 1.0 };
  const W = {};
  let threw = null;
  try { new Function('W', 'F', 'TAU', src)(W, Fd, Math.PI * 2); W.drawMinimap(ctx, 192); } catch (e) { threw = String(e); }
  ok('스텁 캔버스 192 — 예외 0 · 실행', threw === null, threw || undefined);
  const sets = log.filter((l) => l[0] === '<set>');
  const arcs = log.filter((l) => l[0] === 'arc');
  const moves = log.filter((l) => l[0] === 'moveTo');
  ok('플레이어 위치로 translate 후 rotate (시선 방향)', log.some((l) => l[0] === 'translate' && Math.abs(l[1] - 96) < 0.01 && Math.abs(l[2] - (96 + 6 * 192 / 126)) < 0.01) && log.filter((l) => l[0] === 'rotate').length === 1);
  ok('시야 부채꼴(cone) — radial gradient rgba(255,226,122,.50→0) + 호 반지름 34px(192 기준) 반각 0.56rad', gradStops.some((s) => /rgba\(255,226,122,\.50\)/.test(s[1])) && gradStops.some((s) => /rgba\(255,226,122,0\)/.test(s[1])) && arcs.some((a) => Math.abs(a[3] - 34) < 0.01));
  const ring = arcs.filter((a) => a[1] === 0 && a[2] === 0 && a[3] >= 6.8 && a[3] <= 13.2);
  ok('은은한 골드 펄스 링 — (0,0) 반지름 6.8~13.2px · rgba(255,226,122,…) stroke', ring.length >= 1 && sets.some((s) => s[1] === 'strokeStyle' && /^rgba\(255,226,122,/.test(s[2])) && sets.some((s) => s[1] === 'lineWidth' && Math.abs(s[2] - 1.8) < 0.01));
  ok('화이트/골드 방향 화살표 — 20px대(#FFFFFF fill · #FFE27A stroke · 어두운 외곽선 · 골드 글로우)', sets.some((s) => s[1] === 'fillStyle' && s[2] === '#FFFFFF') && sets.some((s) => s[1] === 'strokeStyle' && s[2] === '#FFE27A') &&
    sets.some((s) => s[1] === 'shadowColor' && /rgba\(255,226,122,\.92\)/.test(s[2])) && moves.some((m) => Math.abs(m[2] - (-11.5)) < 0.01) && log.some((l) => l[0] === 'lineTo' && Math.abs(l[1] - 8.4) < 0.01 && Math.abs(l[2] - 8.6) < 0.01));
  ok('기존 6px 화살표 제거 — moveTo(0, -6) 잔존 0', !/moveTo\(0, -6\)/.test(WORLD_JS));
}

/* ================================================================ [7] openWorldMap is-here */
console.log('\n=== [7] 44577 openWorldMap — 현재 위치 카드·핀 is-here ===');
{
  const fn = AUI_JS.slice(AUI_JS.indexOf('AUI.openWorldMap = function(){'), AUI_JS.indexOf('AUI.closeWorldMap'));
  ok('zoneInfo 가드 — 실패/들판(field) 이면 강조 0', /try \{ const zi = AUI\.zoneInfo && AUI\.zoneInfo\(\); if \(zi && zi\.id && zi\.id !== 'field'\) hereId = zi\.id; \} catch \(e\) \{ hereId = ''; \}/.test(fn));
  ok('핀 — is-here 클래스 + aria-label «… · 현재 위치 …»', /\(here \? ' is-here' : ''\) \+/.test(fn) && /\(here \? ' · 현재 위치' : ''\)/.test(fn));
  ok('카드 — is-here 클래스 + aria-label «… · 현재 위치 …»', /v63-wm-card' \+ \(p\.id === hereId \? ' is-here' : ''\)/.test(fn) && /\(p\.id === hereId \? ' · 현재 위치' : ''\)/.test(fn));
  ok('기존 10구역 key 유지 · 빠른 이동 로직 무접촉 (fastTravel)', /W\.fastTravel = function\(id\)/.test(AUI_JS) && /data-wm-go=/.test(fn));
}

/* ================================================================ [8] MP 40 아이콘 원인·교체 */
console.log('\n=== [8] 44575 MP 40 단순 노란 별 — 원인 star_gold → fire_staff ===');
{
  ok('FIX 맵 — sparkle_pop→thunder_bow · star_gold→fire_staff 공개', /var FIX = \{ sparkle_pop: 'thunder_bow', star_gold: 'fire_staff' \};/.test(HUD_JS));
  const dom = new JSDOM('<!doctype html><html><body><button id="btnSkill"></button><button id="btnSkill2"></button><button id="btnSkill3"></button></body></html>', { runScripts: 'outside-only', url: 'https://example.invalid/' });
  const w = dom.window;
  const PAL = [{ icon: 'sparkle_pop' }, { icon: 'bolt_energy' }, { icon: 'star_gold' }];   /* 팔라딘 기본 편성: 성광 쇄도 · 성스러운 돌진 · 심판의 빛(MP 40) */
  w.CPL = { D: { game: { hero: { cls: 'paladin' } } }, V143: { slotDef: () => PAL[0] } };
  w.CPL.V143.slotDef = (cls, i) => PAL[i];
  w.eval(HUD_JS);
  const st = (id) => w.document.getElementById(id).style.getPropertyValue('--v169-ico');
  ok('팔라딘 3슬롯 — MP 40 자리(btnSkill3)가 star_gold.png → fire_staff.png 로 교체',
    /fire_staff\.png/.test(st('btnSkill3')) && !/star_gold/.test(st('btnSkill3')), st('btnSkill3'));
  ok('MP 20·25 슬롯은 각자 치비 그대로 (sparkle_pop→thunder_bow · bolt_energy)', /thunder_bow\.png/.test(st('btnSkill')) && /bolt_energy\.png/.test(st('btnSkill2')));
  ok('에셋 존재 — fire_staff.png · thunder_bow.png (치비 128)', fs.existsSync(P('assets/icons/chibi/128/fire_staff.png')) && fs.existsSync(P('assets/icons/chibi/128/thunder_bow.png')));
  ok('전 클래스 아이콘 중 star_gold/sparkle_pop 잔존 0 (fixId 기준)', ['star_gold', 'sparkle_pop'].every((id) => w.CPL.V169.fixId(id) !== id) && w.CPL.V169.fixId('kite_shield') === 'kite_shield');
  dom.window.close();
  /* 실제 CLASS_ICON 표에서 바꾼 뒤 같은 클래스 안 아이콘 중복 0 확인 */
  const src = read('js/petland-v143-skills.js');
  const m = src.match(/const CLASS_ICON = \{([\s\S]*?)\n  \};/);
  let dup = [];
  if (m) {
    const fix = { sparkle_pop: 'thunder_bow', star_gold: 'fire_staff' };
    m[1].split('\n').forEach((line) => { const c = line.match(/^\s*(\w+):\s*\{([^}]*)\}/); if (!c) return; const ids = [...c[2].matchAll(/'([a-z_0-9]+)'/g)].map((x) => x[1]).filter((x) => !/^#/.test(x)); const mapped = ids.map((x) => fix[x] || x); if (new Set(mapped).size !== mapped.length) dup.push(c[1]); });
  }
  ok('12클래스 CLASS_ICON 에 v169 FIX 적용 후 같은 클래스 내 아이콘 중복 0', m && dup.length === 0, dup);
  ok('v169 모듈 ?v=167 에셋 경로 유지 · --v143-ico 무접촉(저장·상태 변경 0)', /\?v=167/.test(HUD_JS) && !/localStorage|SAVE_KEY|SAVE_VERSION/.test(HUD_JS.replace(/\/\*[\s\S]*?\*\//g, '')));
}

console.log('\n========================================');
console.log('v171-hud-map  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:', FAILS); process.exitCode = 1; }
