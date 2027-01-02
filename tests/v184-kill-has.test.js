/* 💣 v184 병렬 1 — 전 CSS :has() 294+ 폭탄 박멸 검증
   실행: node tests/v184-kill-has.test.js  (순수 Node + jsdom · Playwright/Chromium/스크린샷 0)
   [0] 문법 · 배선 — js/petland-v184-no-has.js · index.html 1줄 · 번들 무접촉 · API
   [1] 전 CSS 정적 감사 — :has( 294(주석 8) → 0 · body:has 0 · 활성 규칙 0 · 클래스 키 67종 1:1
   [2] 명시도 보존 — :has() 원래 명시도(specificity)와 :is(#v184none…, .v184-h-*) 가 같은지 재계산 대조
   [3] 런타임 주입 CSS — petland-arcade.js · petland-v106-games.js · bundle-v152-163-field.js 활성 :has( 0
   [4] jsdom 실동작 — 전역 상태 45종 · 요소별 미러 27종 on/off 토글 (대표 30종 이상)
   [5] 훅 — 클릭 캡처(마이크로태스크) · ActiveMode 'cpl-active-mode' · 250ms 타이머(document.hidden 스킵) ·
       무필터 body childList+subtree MutationObserver 0 · blur 0 유지
*/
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
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 300))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function section(t) { console.log('\n=== ' + t); }

const MOD_PATH = 'js/petland-v184-no-has.js';
const TEST_PATH = 'tests/v184-kill-has.test.js';
const MOD = read(MOD_PATH);
const HTML = read('index.html');
const MOD_CODE = MOD.replace(/\/\*[\s\S]*?\*\//g, '');
const cssFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css')).sort();
const CSS_ALL = cssFiles.map((f) => read(f)).join('\n');
const stripCssComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

/* ================================================================ [0] 문법 · 배선 */
section('[0] 문법 · 배선 — v184 NoHas 모듈 · index.html 1줄 · 번들 무접촉 · 공개 API');
{
  for (const f of [MOD_PATH, TEST_PATH]) {
    let okc = true, msg = '';
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okc = false; msg = String(e.stderr || e.message).slice(0, 200); }
    ok('node --check ' + f, okc, msg);
  }
  const tag = 'js/petland-v184-no-has.js?v=184';
  ok('index.html — v184 모듈 <script> 정확히 1줄 · v183 루트 FPS 뒤 · </body> 앞',
    (HTML.split(tag).length - 1) === 1 && HTML.indexOf(tag) < HTML.indexOf('</body>') && HTML.indexOf('petland-v183-root-fps.js') < HTML.indexOf(tag));
  ok('루트 CSS 37장 유지(신규 CSS 파일 0 — JS 상태 클래스로만 치환)', cssFiles.length === 37, cssFiles.length);
  ok('모듈 — 저장/네트워크/MutationObserver/shadowBlur 0 · document.hidden 스킵 가드 · 250ms 상수',
    !/localStorage|sessionStorage|fetch\(|XMLHttpRequest|MutationObserver|shadowBlur/.test(MOD_CODE) && /if \(dd && dd\.hidden\)/.test(MOD_CODE) && /var TICK_MS = 250;/.test(MOD_CODE));
  ok('모듈 — 무필터 body childList+subtree observer 0 (addEventListener 는 캡처 클릭·ActiveMode·visibilitychange)',
    !/childList|subtree/.test(MOD_CODE) && /addEventListener\('cpl-active-mode', onEvent, true\)/.test(MOD_CODE) && /'click', 'pointerdown', 'touchend', 'keydown', 'change', 'input'/.test(MOD_CODE));
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
  dom.window.eval(MOD);
  const NH = dom.window.CPL && dom.window.CPL.NoHas;
  ok('window.CPL.NoHas API — sync · schedule · install · state · keys · GLOBALS 45 · MIRRORS 27',
    !!NH && ['sync', 'schedule', 'install', 'state', 'keys'].every((k) => typeof NH[k] === 'function') && NH.GLOBALS.length === 45 && NH.MIRRORS.length === 27 && NH.keys().length === 67, NH && { has: ['sync','schedule','install','state','keys'].map((k)=>typeof NH[k]), G: NH.GLOBALS && NH.GLOBALS.length, M: NH.MIRRORS && NH.MIRRORS.length, K: NH.keys().length });
  ok('state() — version 184 · tickMs 250 · errors 0 · keyCount 67', NH && NH.state().version === 184 && NH.state().tickMs === 250 && NH.state().errors === 0 && NH.state().keyCount === 67, NH && NH.state());
  dom.window.close();
}

/* ================================================================ [1] 전 CSS 정적 감사 */
section('[1] 전 CSS 정적 감사 — :has( 294(주석 8) → 0 · body:has 0 · 활성 규칙 0');
{
  const hasRaw = (CSS_ALL.match(/:has\(/g) || []).length;
  const hasActive = (stripCssComments(CSS_ALL).match(/:has\(/g) || []).length;
  const bodyHas = (stripCssComments(CSS_ALL).match(/body\s*:has\(/g) || []).length;
  ok(':has( 활성 0 (원문 주석 포함 raw 0)', hasRaw === 0 && hasActive === 0, { hasRaw, hasActive });
  ok('body:has( 0', bodyHas === 0, bodyHas);
  ok('v184-h-* 상태 클래스 CSS 등장 (전역 45 + 미러 27 = 67 키 전부 사용)',
    (CSS_ALL.match(/v184-h-/g) || []).length >= 294 && (() => {
      const inCss = new Set([...CSS_ALL.matchAll(/v184-h-([a-z0-9-]+)/g)].map((m) => m[1]));
      const keys = NH_KEYS();
      return keys.every((k) => inCss.has(k.replace(/^v184-h-/, ''))) && inCss.size === 67;
    })());
  function NH_KEYS() {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
    dom.window.eval(MOD); const out = dom.window.CPL.NoHas.keys(); dom.window.close(); return out;
  }
  /* 상태 클래스는 모두 :is(#v184none…, …) 또는 반복 클래스로 명시도 유지 */
  ok('전역 상태 셀렉터 — :is(#v184none…, .v184-h-*) 재료 사용 (명시도 id 보존)', /:is\(#v184none\.v184-h-/.test(CSS_ALL) && (CSS_ALL.match(/:is\(#v184none\./g) || []).length >= 100, (CSS_ALL.match(/:is\(#v184none\./g) || []).length);
  ok('치환 후 CSS 중괄호 균형 유지(37장 전부)', cssFiles.every((f) => { const s = stripCssComments(read(f)); return (s.match(/\{/g) || []).length === (s.match(/\}/g) || []).length; }));
  ok('v184 주석·선언에 :has( 잔존 0', !/:has\(/.test(MOD_CODE.replace(/\/\*[\s\S]*?\*\//g, '')));
}

/* ================================================================ [2] 명시도 보존 */
section('[2] 명시도 보존 — :has(ARG) 명시도 == :is(#v184none…, .v184-h-*) 명시도');
{
  const NH = (() => { const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' }); dom.window.eval(MOD); const n = dom.window.CPL.NoHas; dom.window.close(); return n; })();
  function splitTop(s, sep) { const out = []; let d = 0, br = 0, q = null, cur = ''; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { cur += c; if (c === q && s[i - 1] !== '\\') q = null; continue; } if (c === '"' || c === "'") { q = c; cur += c; continue; } if (c === '(') d++; else if (c === ')') d--; else if (c === '[') br++; else if (c === ']') br--; if (sep.includes(c) && d === 0 && br === 0) { out.push(cur); cur = ''; continue; } cur += c; } out.push(cur); return out; }
  function cmp(x, y) { for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; }
  function specList(s) { return splitTop(s, ',').map((x) => specComplex(x.trim())).filter(Boolean).reduce((m, x) => (cmp(x, m) > 0 ? x : m), [0, 0, 0]); }
  function specComplex(sel) { const parts = []; let d = 0, br = 0, q = null, cur = ''; for (let i = 0; i < sel.length; i++) { const c = sel[i]; if (q) { cur += c; if (c === q && sel[i - 1] !== '\\') q = null; continue; } if (c === '"' || c === "'") { q = c; cur += c; continue; } if (c === '(') d++; else if (c === ')') d--; else if (c === '[') br++; else if (c === ']') br--; if (d === 0 && br === 0 && ' \t\n>+~'.includes(c)) { if (cur.trim()) parts.push(cur.trim()); cur = ''; continue; } cur += c; } if (cur.trim()) parts.push(cur.trim()); return parts.reduce((t, p) => { const s = specCompound(p); return [t[0] + s[0], t[1] + s[1], t[2] + s[2]]; }, [0, 0, 0]); }
  function specCompound(c) { let a = 0, b = 0, cc = 0, i = 0, m; while (i < c.length) { const rest = c.slice(i); if (rest[0] === '#') { m = /^#[\w-]+/.exec(rest); a++; i += m[0].length; continue; } if (rest[0] === '.') { m = /^\.[\w-]+/.exec(rest); b++; i += m[0].length; continue; } if (rest[0] === '[') { let j = i + 1; while (j < c.length && c[j] !== ']') j++; b++; i = j + 1; continue; } if (rest[0] === ':') { m = /^::?[\w-]+/.exec(rest); const isPseudoEl = rest[1] === ':'; const name = m[0].replace(/^::?/, ''); i += m[0].length; if (c[i] === '(') { let j = i + 1, d = 1, q = null; while (j < c.length && d > 0) { const ch = c[j]; if (q) { if (ch === q && c[j - 1] !== '\\') q = null; } else if (ch === '"' || ch === "'") q = ch; else if (ch === '(') d++; else if (ch === ')') d--; j++; } const inner = c.slice(i + 1, j - 1); i = j; if (name === 'not' || name === 'is' || name === 'has') { const sp = specList(inner); a += sp[0]; b += sp[1]; cc += sp[2]; } else if (name === 'where') { /* 0 */ } else b++; } else if (isPseudoEl) cc++; else b++; continue; } if (rest[0] === '*') { i++; continue; } m = /^[\w-]+/.exec(rest); if (m) { cc++; i += m[0].length; continue; } i++; } return [a, b, cc]; }
  function stateSel(key, sp) {
    const cls = 'v184-h-' + key; const real = Array(Math.max(sp[1], 1)).fill('.' + cls).join('');
    if (sp[0] > 0) return ':is(' + '#v184none'.repeat(sp[0]) + 'v184none'.repeat(sp[2]) + ('.' + cls).repeat(sp[1]) + ', ' + real + ')';
    return real;
  }
  const cssNoC = stripCssComments(CSS_ALL);
  let miss = [], checked = 0;
  for (const g of NH.GLOBALS) {
    const key = g[0], arg = g[1];
    const sp = specList(arg);
    if (sp[0] === 0 && sp[1] === 0) continue; /* svg 단일 타입(0,0,1)은 클래스 최소 명시도(0,1,0)로 상향 허용 */
    const exp = stateSel(key, sp);
    checked++;
    if (!cssNoC.includes(exp)) miss.push({ key, sp, exp: exp.slice(0, 90) });
  }
  ok('전역 45키 — CSS 에 원래 :has 인자 명시도와 동일한 상태 셀렉터 존재 (' + checked + '키 대조)', miss.length === 0, miss.slice(0, 4));
  const spCheck = specList('#arcadePlay.show[data-game="aqua"]');
  ok('명시도 계산 자체 검증 — #arcadePlay.show[data-game="aqua"] = (1,2,0)', spCheck[0] === 1 && spCheck[1] === 2 && spCheck[2] === 0, spCheck);
  ok('명시도 검증 — body:has(#arcadePlay.show[data-game="aqua"]) 옛(1,2,1) == 새 body:is(#v184none.v184-h-aqua-play-show.v184-h-aqua-play-show, …) (1,2,1)',
    cssNoC.includes('html body:is(#v184none.v184-h-aqua-play-show.v184-h-aqua-play-show, .v184-h-aqua-play-show.v184-h-aqua-play-show) #aqTraitsFx .aqfc.on'));
}

/* ================================================================ [3] 런타임 주입 CSS */
section('[3] 런타임 주입 CSS — petland-arcade.js · petland-v106-games.js · bundle-v152-163-field.js 활성 :has( 0');
{
  const stripJsComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const f of ['js/petland-arcade.js', 'js/petland-v106-games.js', 'js/bundle-v152-163-field.js']) {
    const code = stripJsComments(read(f));
    ok(f + ' — 활성 :has( 0', !/:has\(/.test(code), (code.match(/:has\(/g) || []).length);
  }
  ok('petland-arcade.js RUSH_V171_CSS — html body:is(#v184none.v184-h-arcade-show, .v184-h-arcade-show) 5곳',
    (read('js/petland-arcade.js').match(/html body:is\(#v184none\.v184-h-arcade-show, \.v184-h-arcade-show\)/g) || []).length === 5);
  ok('petland-v106-games.js AQ_V116_CSS — aquaEggModal 4곳 · aquaFishPick 3곳 상태 클래스 치환',
    (read('js/petland-v106-games.js').match(/html body:is\(#v184none\.v184-h-aqua-egg-open, \.v184-h-aqua-egg-open\)/g) || []).length === 4 &&
    (read('js/petland-v106-games.js').match(/html body:is\(#v184none\.v184-h-aqua-fish-open, \.v184-h-aqua-fish-open\)/g) || []).length === 3);
  const FIELD = read('js/bundle-v152-163-field.js');
  ok('bundle-v152-163-field.js buildLockCss — html body:is(#v184none.v184-h-modal-open-27, .v184-h-modal-open-27) #v163vlLayer 1곳 · LOCK_SELECTORS.join 상태 재계산 0',
    FIELD.includes("html body:is(#v184none.v184-h-modal-open-27, .v184-h-modal-open-27) #v163vlLayer#v163vlLayer") && !/var states = LOCK_SELECTORS\.join/.test(FIELD) && /var LOCK_SELECTORS = \[/.test(FIELD));
}

/* ================================================================ [4] jsdom 실동작 */
section('[4] jsdom 실동작 — 전역 45종 · 미러 27종 on/off 토글 (대표 30종 이상)');
const FIXTURE = `<!doctype html><html><head></head><body class="mode-field">
<div id="loading" class="done"><div class="gds-full-btn"><div class="gds-full-icon"><svg></svg></div></div></div>
<div id="titleScr"><div class="gds-title-menu"><button id="btnTitleReset" hidden></button></div><div class="gds-title-secondary"><div id="titleReplay" hidden></div></div><div class="gds-title-toolbar"><div class="gds-full-btn"><div class="gds-full-icon"><svg></svg></div></div></div></div>
<div id="arenaUI" class="show result"><div id="arenaVictoryFx" class="on"></div><div class="arena-top"></div></div>
<div id="arcadeHubModal" class="open"><div id="arcadeBody"><div class="arc-card v98-row"><div class="arc-stages"><div class="v114-route-props"></div></div><div class="arc-card"><div class="arc-stages"><div class="route-track"></div></div></div></div></div></div>
<div id="arcadePlay" class="show" data-game="aqua">
  <div id="v59InfoDrawer" class="on"></div><div id="lwBossBar" class="on"></div><div id="rushWaveBadge" class="on"></div>
  <div id="aquaHud" class="on"></div><div id="aquaCurtain"></div><div id="arcadeFloatLayer"><span>1</span></div>
  <div id="lwFx"><div class="lw-pop"></div></div><div id="lwProg"></div>
  <div id="rush143Hud"><div id="rushEvoBanner" class="on"></div></div>
  <div id="aqTraitsFx"><div id="aqRankChip" class="on"></div><div class="aqfc on"></div></div><div id="aqRankMini" class="collapsed"></div>
  <div id="v59Hud"></div><div id="v59Fever"></div><div id="vsSlots"></div><div id="arcadeQuitBtn"></div><div id="aqV168"></div>
  <div class="v96-hud on"></div><div class="sv-evofx on"></div>
  <div id="survivalHud"><div class="sv-top"><div id="svZone" class="low"></div><div class="sv-tbar"></div></div></div>
  <div id="v59InfoDrawerDummy"></div>
  <div id="svDraft" class="sv-draft on"><div id="svDraftEvo"><div class="svf-detail" hidden></div></div></div>
</div>
<div id="aquaFishPick" class="open"></div><div id="aquaEggModal" class="open"></div><div id="aquaRoomModal" class="open"></div>
<div id="arcadeResult" class="show"><div class="res-btns"><button data-res-next>다음</button><button data-res-again>다시</button></div><div class="res-card rush"></div></div>
<div class="v9-modal open" aria-hidden="false"><div class="v9-sheet tiny"></div></div>
<div class="v9-modal" aria-hidden="true"><div class="v9-sheet"></div></div>
<div id="cafeUI" class="cafe-menu-open"><div id="cafeVip" class="on"></div><div class="cafe-bottom open"></div><div id="cafeTop3"></div></div>
<div id="cafeTray"><div class="ct-card"><span class="ct-badge">B</span></div><div class="ct-card"></div></div>
<div id="v96Npc" class="v96-npc"></div>
<div id="svChest" class="sv-chest on show"></div><div id="svShopModal" class="open"></div>
<div class="v96-modal open"></div><div class="sheet open"></div><div class="modal open"></div><div class="mh-modal on"></div><div data-modal-open="1"></div>
<div id="qtDrawer" class="open"></div><div id="hudMenu" class="open"></div><div id="chatDrawer" class="open"></div>
<div id="btnContext" class="show" data-type="dungeon"></div><div id="poke" class="on"></div><div id="v152mhCtx" class="v152mh-ctx show"></div>
<div id="toastLayer"><div class="v9-toast tip-brief"></div></div>
<div id="btnSkill"><span class="gds-combat-count">3</span></div>
<div id="v153WorldBtn" class="v153-wh-btn"></div><div id="hud"><div id="flMini" class="v152-fl-chip"></div></div>
</body></html>`;

const dom = new JSDOM(FIXTURE, { pretendToBeVisual: true, runScripts: 'outside-only' });
const win = dom.window, doc = win.document, body = doc.body, htmlEl = doc.documentElement;
win.eval(MOD);
const NH = win.CPL.NoHas;
const hasBody = (k) => body.classList.contains('v184-h-' + k);
const hasHtml = (k) => htmlEl.classList.contains('v184-h-' + k);
const hasEl = (el, k) => !!el && el.classList.contains('v184-h-' + k);

{
  /* --- 초기 ON 상태 (전역 + 문서 존재형) --- */
  const onGlobals = [
    ['arcade-exists', 'body:has(#arcadePlay)'], ['arcade-show', 'body:has(#arcadePlay.show)'],
    ['aqua-play-show', 'body:has(#arcadePlay.show[data-game=aqua])'], ['aqrank-collapsed', '#aqRankMini.collapsed'],
    ['info-drawer-on', '#v59InfoDrawer.on'], ['lw-boss-on', '#arcadePlay #lwBossBar.on'], ['rush-wave-on', '#arcadePlay #rushWaveBadge.on'],
    ['float-span', '#arcadePlay #arcadeFloatLayer > span'], ['lw-pop', '#arcadePlay #lwFx .lw-pop'], ['lw-prog', '#arcadePlay #lwProg'],
    ['aqua-hud-on', '#aquaHud.on'], ['aqua-curtain-nonoff', '#aquaCurtain:not(.off)'], ['aqua-fish-open', '#aquaFishPick.open'],
    ['aqua-fish-on', 'false-toggle'], ['aqua-egg-open', '#aquaEggModal.open'], ['aqua-room-open', '#aquaRoomModal.open'],
    ['arena-result', '#arenaUI.result'], ['arena-show', '#arenaUI.show'], ['arcade-result-show', '#arcadeResult.show'],
    ['v9modal-open', '.v9-modal.open'], ['v9modal-aria-false', '.v9-modal[aria-hidden=false]'],
    ['modal-open-27', '27-list'], ['modal-open-28', '28-list(+#poke.on)'], ['modal-open-10', '10-list'],
    ['arcadehub-open', '#arcadeHubModal.open'], ['cafe-menu-open', '#cafeUI.cafe-menu-open'], ['svdraft-on', '#svDraft.on'],
    ['svdraft-svdraft-on', '#svDraft.sv-draft.on'], ['svchest-show', '#svChest.show'], ['svchest-svchest-on', '#svChest.sv-chest.on'],
    ['svshop-open', '#svShopModal.open'], ['v96modal-open', '.v96-modal.open'], ['qt-drawer-open', '#qtDrawer.open'],
    ['hudmenu-open', '#hudMenu.open'], ['chatdrawer-open', '#chatDrawer.open'], ['btncontext-show', '#btnContext.show'],
    ['btncontext-dungeon', '#btnContext.show[data-type=dungeon]'], ['poke-on', '#poke.on'], ['mhctx-show', '#v152mhCtx.show']
  ];
  let bad = [];
  for (const [k] of onGlobals) {
    if (k === 'aqua-fish-on') { if (hasBody(k) !== false) bad.push(k + '=on'); continue; }
    if (!hasBody(k)) bad.push(k + '=off');
  }
  ok('전역 ' + (onGlobals.length) + '종 초기 ON 미러 (aqua-fish-on 제외) · body 45종 중 39종 ON', bad.length === 0, bad);
  ok('html 전용 — html.v184-h-loading-done ON · body 에는 없음(원래 html:has)', hasHtml('loading-done') && !hasBody('loading-done'));
  /* 거짓이어야 할 전역들 */
  const offGlobals = ['rush-play-show', 'arcade-show-4game', 'aqua-fish-on', 'res-card-rush'];
  ok('초기 OFF 전역 — ' + offGlobals.join(', '), offGlobals.every((k) => !hasBody(k)), offGlobals.filter((k) => hasBody(k)));
  ok('aqua-show-4game — data-game=aqua 는 rush/match3/tileking/survival 목록 밖이라 OFF', !hasBody('arcade-show-4game'));

  /* --- 초기 미러 ON/OFF --- */
  const mirrors = [
    ['.res-btns', 'res-next', doc.querySelector('.res-btns'), true],
    ['.sv-top', 'svzone-low', doc.querySelector('.sv-top'), true],
    ['#arenaUI', 'arena-victory-on', doc.getElementById('arenaUI'), true],
    ['#rush143Hud', 'rush-evo-banner-on', doc.getElementById('rush143Hud'), true],
    ['#svDraft', 'svdraft-evo-detail', doc.getElementById('svDraft'), false],
    ['#svDraftEvo', 'svf-detail-open', doc.getElementById('svDraftEvo'), false],
    ['#cafeUI', 'cafe-vip-on', doc.getElementById('cafeUI'), true],
    ['#cafeUI', 'cafe-bottom-open', doc.getElementById('cafeUI'), true],
    ['#cafeUI', 'cafe-top3-open', doc.getElementById('cafeUI'), true],
    ['.ct-card(badge)', 'ct-badge', doc.querySelector('.ct-card'), true],
    ['.ct-card(none)', 'ct-badge', doc.querySelectorAll('.ct-card')[1], false],
    ['.gds-full-icon', 'gds-icon-svg', doc.querySelector('.gds-full-icon'), true],
    ['.gds-title-secondary', 'title-replay-hidden', doc.querySelector('.gds-title-secondary'), true],
    ['.gds-title-menu', 'title-reset-hidden', doc.querySelector('.gds-title-menu'), true],
    ['#toastLayer', 'tip-brief-toast', doc.getElementById('toastLayer'), true],
    ['.arc-stages(props)', 'route-props', doc.querySelectorAll('.arc-stages')[0], true],
    ['.arc-stages(track)', 'route-track', doc.querySelectorAll('.arc-stages')[1], true],
    ['#btnSkill', 'combat-count-nonempty', doc.getElementById('btnSkill'), true],
    ['#btnSkill', 'combat-count-empty', doc.getElementById('btnSkill'), false],
    ['.v9-modal(tiny)', 'v9sheet-tiny', doc.querySelector('.v9-modal'), true],
    ['.v9-modal(plain)', 'v9sheet-tiny', doc.querySelectorAll('.v9-modal')[1], false],
    ['#arcadeResult', 'res-card-rush', doc.getElementById('arcadeResult'), true],
    ['#arcadePlay', 'v96hud-on', doc.getElementById('arcadePlay'), true],
    ['#arcadePlay', 'sv-evofx-on', doc.getElementById('arcadePlay'), true],
    ['#arcadePlay', 'info-drawer-on', doc.getElementById('arcadePlay'), true],
    ['#arcadePlay', 'float-span', doc.getElementById('arcadePlay'), true]
  ];
  const mBad = [];
  for (const [label, k, el, exp] of mirrors) { if (hasEl(el, k) !== exp) mBad.push(label + ':' + k + ' expected ' + exp); }
  ok('요소별 미러 ' + mirrors.length + '건 초기 상태 일치 (SUBJ:has(X) → SUBJ.v184-h-*)', mBad.length === 0, mBad);

  /* --- 토글 OFF: 아쿠아/러시/모달/포인터 상태 해제 --- */
  const AP = doc.getElementById('arcadePlay');
  AP.classList.remove('show'); AP.setAttribute('data-game', 'rush');
  doc.getElementById('v59InfoDrawer').classList.remove('on');
  doc.getElementById('lwBossBar').classList.remove('on');
  doc.getElementById('rushWaveBadge').classList.remove('on');
  doc.getElementById('aquaHud').classList.remove('on');
  doc.getElementById('aquaCurtain').classList.add('off');
  doc.getElementById('aqRankMini').classList.remove('collapsed');
  doc.getElementById('aquaFishPick').classList.remove('open');
  doc.getElementById('aquaEggModal').classList.remove('open');
  doc.getElementById('aquaRoomModal').classList.remove('open');
  doc.getElementById('arcadeResult').classList.remove('show');
  doc.getElementById('arcadeHubModal').classList.remove('open');
  doc.getElementById('svChest').className = '';
  doc.getElementById('svDraft').className = '';
  doc.getElementById('svShopModal').classList.remove('open');
  doc.getElementById('qtDrawer').classList.remove('open');
  doc.getElementById('hudMenu').classList.remove('open');
  doc.getElementById('chatDrawer').classList.remove('open');
  doc.getElementById('btnContext').className = '';
  doc.getElementById('poke').classList.remove('on');
  doc.getElementById('v152mhCtx').className = 'v152mh-ctx';
  doc.getElementById('arenaUI').className = '';
  for (const el of doc.querySelectorAll('.v9-modal')) { el.className = 'v9-modal'; el.setAttribute('aria-hidden', 'true'); }
  { const fx = doc.querySelector('#lwFx'); if (fx) fx.remove(); const lp = doc.getElementById('lwProg'); if (lp) lp.remove(); const sp = doc.querySelector('#arcadeFloatLayer > span'); if (sp) sp.remove(); }
  doc.querySelectorAll('.v96-modal, .sheet, .modal, .mh-modal').forEach((e) => { e.className = e.className.replace(/\bopen\b/g, '').replace(/\bon\b/g, '').trim(); });
  doc.querySelector('[data-modal-open="1"]').removeAttribute('data-modal-open');
  const APD = doc.getElementById('aqV168');
  NH.sync();
  const offAfter = ['aqua-play-show', 'arcade-show', 'info-drawer-on', 'lw-boss-on', 'rush-wave-on', 'float-span', 'lw-pop', 'lw-prog',
    'aqua-hud-on', 'aqua-curtain-nonoff', 'aqrank-collapsed', 'aqua-fish-open', 'aqua-egg-open', 'aqua-room-open', 'aqua-info-drawer', 'aqua-egg-aqua', 'aqua-room-aqua', 'arena-result',
    'arena-show', 'arcade-result-show', 'v9modal-open', 'v9modal-aria-false', 'modal-open-27', 'modal-open-28', 'modal-open-10',
    'arcadehub-open', 'svdraft-on', 'svdraft-svdraft-on', 'svchest-show', 'svchest-svchest-on', 'svshop-open', 'v96modal-open',
    'qt-drawer-open', 'hudmenu-open', 'chatdrawer-open', 'btncontext-show', 'btncontext-dungeon', 'poke-on', 'mhctx-show'];
  const stillOn = offAfter.filter(hasBody);
  ok('OFF 토글 ' + offAfter.length + '종 — 전부 해제 (body.v184-h-* 잔존 0)', stillOn.length === 0, stillOn);
  ok('OFF 후 미러 해제 — #arcadePlay(info-drawer-on·float-span) · #cafeUI(cafe-vip-on 등 제외 유지) · #svDraft · #v59InfoDrawer',
    !hasEl(AP, 'info-drawer-on') && !hasEl(AP, 'float-span') && !hasEl(doc.getElementById('svDraft'), 'svdraft-evo-detail') && !hasEl(doc.getElementById('v59InfoDrawer'), 'info-drawer-on'));

  /* --- 토글 ON: 서바이벌 VS 상태 --- */
  AP.classList.add('show', 'vs-classic'); AP.setAttribute('data-game', 'survival');
  doc.getElementById('svDraft').className = 'sv-draft on';
  doc.querySelector('#svDraftEvo .svf-detail').removeAttribute('hidden');
  doc.getElementById('svChest').className = 'sv-chest on show';
  doc.getElementById('svShopModal').classList.add('open');
  doc.getElementById('qtDrawer').classList.add('open');
  doc.getElementById('hudMenu').classList.add('open');
  doc.getElementById('chatDrawer').classList.add('open');
  doc.getElementById('btnContext').className = 'show'; doc.getElementById('btnContext').setAttribute('data-type', 'dungeon');
  doc.getElementById('poke').classList.add('on');
  doc.getElementById('v152mhCtx').className = 'v152mh-ctx show';
  doc.getElementById('arenaUI').className = 'show result';
  doc.querySelector('.v9-modal').className = 'v9-modal open'; doc.querySelector('.v9-modal').setAttribute('aria-hidden', 'false');
  doc.querySelector('.v96-modal').classList.add('open');
  NH.sync();
  const onAfter = ['arcade-show', 'svdraft-on', 'svdraft-svdraft-on', 'svchest-show', 'svchest-svchest-on', 'svshop-open', 'qt-drawer-open',
    'hudmenu-open', 'chatdrawer-open', 'btncontext-show', 'btncontext-dungeon', 'poke-on', 'mhctx-show', 'arena-result', 'arena-show',
    'v9modal-open', 'v9modal-aria-false', 'modal-open-27', 'modal-open-28', 'v96modal-open'];
  const missOn = onAfter.filter((k) => !hasBody(k));
  ok('ON 토글 ' + onAfter.length + '종 — 서바이벌 VS + 모달/드로어 복귀', missOn.length === 0, missOn);
  ok('ON 토글 — arcade-show-4game ON (survival) · rush-play-show OFF(data-game=survival)', hasBody('arcade-show-4game') && !hasBody('rush-play-show'));
  ok('ON 토글 미러 — #arcadePlay svdraft-svdraft-on · #svDraft svdraft-evo-detail · #svDraftEvo svf-detail-open(상세 펼침)',
    hasEl(AP, 'svdraft-svdraft-on') && hasEl(doc.getElementById('svDraft'), 'svdraft-evo-detail') && hasEl(doc.getElementById('svDraftEvo'), 'svf-detail-open'));

  /* --- 미러 토글 개별 OFF/ON --- */
  doc.querySelector('.ct-card .ct-badge').remove();
  doc.querySelector('.gds-full-icon svg').remove();
  doc.getElementById('titleReplay').removeAttribute('hidden');
  doc.getElementById('btnTitleReset').removeAttribute('hidden');
  doc.querySelector('.v9-toast').classList.remove('tip-brief');
  doc.querySelector('.v114-route-props').remove();
  doc.querySelector('.route-track').remove();
  doc.getElementById('svZone').classList.remove('low');
  doc.getElementById('rushEvoBanner').classList.remove('on');
  doc.getElementById('arenaVictoryFx').classList.remove('on');
  doc.getElementById('cafeVip').classList.remove('on');
  doc.querySelector('.cafe-bottom').classList.remove('open');
  doc.getElementById('cafeTop3').classList.add('collapsed');
  { const dn = doc.querySelector('[data-res-next]'); if (dn) dn.remove(); }
  doc.querySelector('#arcadeResult .res-card.rush') && doc.querySelector('#arcadeResult .res-card.rush').remove();
  doc.querySelector('.v96-hud').classList.remove('on');
  doc.querySelector('.sv-evofx').classList.remove('on');
  doc.querySelector('.v9-sheet.tiny').classList.remove('tiny');
  doc.getElementById('btnSkill').querySelector('.gds-combat-count').textContent = '';
  const AP2 = doc.getElementById('arcadePlay');
  NH.sync();
  const mirrorsOff = [
    ['#cafeUI', 'cafe-vip-on', doc.getElementById('cafeUI')], ['#cafeUI', 'cafe-bottom-open', doc.getElementById('cafeUI')],
    ['#cafeUI', 'cafe-top3-open', doc.getElementById('cafeUI')], ['.ct-card', 'ct-badge', doc.querySelector('.ct-card')],
    ['.gds-full-icon', 'gds-icon-svg', doc.querySelector('.gds-full-icon')], ['.gds-title-secondary', 'title-replay-hidden', doc.querySelector('.gds-title-secondary')],
    ['.gds-title-menu', 'title-reset-hidden', doc.querySelector('.gds-title-menu')], ['#toastLayer', 'tip-brief-toast', doc.getElementById('toastLayer')],
    ['.arc-stages', 'route-props', doc.querySelectorAll('.arc-stages')[0]], ['.arc-stages', 'route-track', doc.querySelectorAll('.arc-stages')[1]],
    ['.sv-top', 'svzone-low', doc.querySelector('.sv-top')], ['#rush143Hud', 'rush-evo-banner-on', doc.getElementById('rush143Hud')],
    ['#arenaUI', 'arena-victory-on', doc.getElementById('arenaUI')], ['.res-btns', 'res-next', doc.querySelector('.res-btns')],
    ['#arcadeResult', 'res-card-rush', doc.getElementById('arcadeResult')], ['#arcadePlay', 'v96hud-on', AP2], ['#arcadePlay', 'sv-evofx-on', AP2],
    ['.v9-modal(tiny 제거)', 'v9sheet-tiny', doc.querySelector('.v9-modal')]
  ];
  const mOffBad = mirrorsOff.filter(([, k, el]) => hasEl(el, k));
  ok('미러 개별 OFF ' + mirrorsOff.length + '건 — 클래스 제거 확인', mOffBad.length === 0, mOffBad.map((x) => x[1]));
  ok('빈 전투 카운트 — #btnSkill.v184-h-combat-count-empty ON · nonempty OFF (:empty ↔ :not(:empty))',
    hasEl(doc.getElementById('btnSkill'), 'combat-count-empty') && !hasEl(doc.getElementById('btnSkill'), 'combat-count-nonempty'));
  doc.querySelector('.ct-card').innerHTML = '<span class="ct-badge">B</span>';
  doc.getElementById('btnSkill').querySelector('.gds-combat-count').textContent = '5';
  NH.sync();
  ok('미러 재 ON — .ct-card.v184-h-ct-badge · #btnSkill nonempty 복귀',
    hasEl(doc.querySelector('.ct-card'), 'ct-badge') && hasEl(doc.getElementById('btnSkill'), 'combat-count-nonempty') && !hasEl(doc.getElementById('btnSkill'), 'combat-count-empty'));
}

/* ================================================================ [5] 훅 · blur */
section('[5] 훅 — 클릭 캡처(마이크로태스크) · ActiveMode 이벤트 · 250ms 타이머 · blur 0');
(async () => {
  /* 클릭 캡처 이벤트 → 마이크로태스크 sync */
  doc.getElementById('poke').classList.remove('on');
  doc.getElementById('hudMenu').classList.remove('open');
  body.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  await Promise.resolve(); await Promise.resolve();
  ok('클릭 캡처 훅 — 마이크로태스크에서 poke-on·hudmenu-open 해제', !hasBody('poke-on') && !hasBody('hudmenu-open'));
  /* ActiveMode 이벤트 → schedule */
  doc.getElementById('poke').classList.add('on');
  doc.dispatchEvent(new win.CustomEvent('cpl-active-mode', { detail: { mode: 'field' } }));
  await Promise.resolve(); await Promise.resolve();
  ok('cpl-active-mode 훅 — poke-on 재반영', hasBody('poke-on'));
  /* 250ms 타이머 — DOM 에서 클래스만 지우고(이벤트 없이) sync() 호출 없이 자동 복구 */
  doc.getElementById('poke').classList.remove('on');
  await new Promise((r) => setTimeout(r, 330));
  ok('250ms 저비용 타이머 — 자동 동기화로 poke-on 해제 (timerTicks ≥ 1)', !hasBody('poke-on') && NH.state().timerTicks >= 1, NH.state());
  ok('state() — errors 0 · changes > 0 · events > 0 · syncs > 0', NH.state().errors === 0 && NH.state().changes > 0 && NH.state().events > 0 && NH.state().syncs > 0, NH.state());

  /* blur 0 유지 — 전 CSS 의 blur() 는 blur(0) 뿐 */
  const blurs = (CSS_ALL.match(/blur\([^)]*\)/g) || []);
  ok('blur 0 유지 — 전 CSS blur() ' + blurs.length + '개 전부 blur(0)', blurs.every((b) => b === 'blur(0)'), blurs.filter((b) => b !== 'blur(0)').slice(0, 5));
  ok('v184 모듈 — blur·text-stroke·shadowBlur 0', !/blur\(|text-stroke|shadowBlur/.test(MOD_CODE));
  /* 프레임당 DOM 변경 없음 계약 — 상태 변동이 없으면 sync() 재실행 시 changes 0 */
  doc.getElementById('poke').classList.remove('on');
  await Promise.resolve(); await Promise.resolve(); NH.sync();
  const c0 = NH.state().changes; const c1 = NH.sync();
  ok('상태 변화 0 일 때 sync() → changes 0 (클래스 재대입 0)', c1 === 0 && NH.state().changes === c0, { c1 });

  win.close();
  console.log('\n============================================================');
  console.log('  v184-kill-has — PASS ' + PASS + ' · FAIL ' + FAIL);
  console.log('============================================================');
  if (FAIL) { console.log('FAILED:'); for (const f of FAILS) console.log(' - ' + f); process.exit(1); }
})();
