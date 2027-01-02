/* 🐾 v170 병렬 2 — ACTIVE_MODE 단일 활성 루프 게이트(#70532) · 타일 배경 복구/2D blur 0(#70506) · 2D 60fps 손맛(#70537) · 실기기 44543
   실행: node tests/v170-2d-active.test.js  (Node + jsdom + vm eval · Chromium 0)
   [A] 문법 · 파일
   [B] CPL.ActiveMode — set/is/is3DPaused · register(pause/resume) · 예외 0
   [C] 배선 계약 — index.html 로드 순서 · petland.js setMode/enterArcade/frame · petland-world.js 2줄 가드 · 배경 rAF 등록
   [D] CSS 계약 — 타일 트리오! 일러스트 배경 복구 · 보드판 반투명 매트 · blur 0 · 스위트 팡팡 6×6/중앙 정렬/알림 한 줄
   [E] 스위트 팡팡! — 단일 <canvas> 파티클(지원 시) + DOM 폴백 · 카운터 · 6×6 · 탄성 스왑 · 미세 흔들림
   [F] 타일 트리오! — 입체 들림·포물선 비행·바닥 그림자 · 트레이 탄성 재정렬 스프링 · 3매치 스파크 · DPR 2 화질(44543) */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(n) { console.log('\n=== ' + n + ' ==='); }

const AM_PATH = 'js/petland-v170-active-mode.js';
const M3_PATH = 'js/petland-match3.js';
const GB_PATH = 'js/petland-v96-games-b.js';
const AM_SRC = read(AM_PATH), M3_SRC = read(M3_PATH), GB_SRC = read(GB_PATH);
const DATA_SRC = read('js/petland-data.js');
const CSS153 = read('style-v153-match-tile-skins.css');
const HTML = read('index.html');

/* ================================================================ [A] 문법·파일 */
section('A. 문법 · 파일');
{
  let syn = true, err = '';
  for (const r of [AM_PATH, M3_PATH, GB_PATH, 'js/petland.js', 'js/petland-world.js', 'js/petland-data.js', 'js/petland-v152-dungeon-entrance.js', 'js/petland-aqua-traits.js']) {
    try { execFileSync(process.execPath, ['--check', P(r)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = r + ': ' + String(e.stderr || e).slice(0, 240); break; }
  }
  ok('node --check — v170 신규·수정 JS 8파일 통과', syn, err);
  ok('신규 모듈 js/petland-v170-active-mode.js 존재 · 작은 크기', fs.existsSync(P(AM_PATH)) && AM_SRC.length > 2500 && AM_SRC.split('\n').length < 230, AM_SRC.split('\n').length + '줄');
  ok('ActiveMode 저장/네트워크 호출 0 · 의존성 0', !/localStorage|sessionStorage|fetch\(|XMLHttpRequest|\.save\(/.test(AM_SRC));
  ok('index.html 이 js/petland-v170-active-mode.js?v=184 로드 · petland-world.js 보다 먼저', HTML.indexOf('js/petland-v170-active-mode.js?v=184') > 0 && HTML.indexOf('js/petland-v170-active-mode.js?v=184') < HTML.indexOf('js/petland-world.js?v=184'));
  ok('index.html ?v=184 캐시버스터 유지(>=120)', (HTML.match(/\?v=184/g) || []).length >= 120, (HTML.match(/\?v=184/g) || []).length);
  ok('assets/minigames/tileking-bg.jpg 존재', fs.existsSync(P('assets/minigames/tileking-bg.jpg')));
}

/* ================================================================ [B] ActiveMode 단위 */
section('B. CPL.ActiveMode — set/is/is3DPaused · register(pause/resume) · 예외 0');
{
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window;
  win.eval(AM_SRC);
  const AM = win.CPL && win.CPL.ActiveMode;
  ok('window.CPL.ActiveMode 노출 · API 6종', !!AM && typeof AM.set === 'function' && typeof AM.is === 'function' && typeof AM.is3DPaused === 'function' && typeof AM.register === 'function' && typeof AM.unregister === 'function' && typeof AM.state === 'function');
  ok('MODES — field·dungeon·match3·tileking·rush·survival·aqua 7종', JSON.stringify(AM.MODES) === JSON.stringify(['field', 'dungeon', 'match3', 'tileking', 'rush', 'survival', 'aqua']));
  ok('초기 — current() null · is3DPaused() false', AM.current() === null && AM.is3DPaused() === false && AM.is('field') === false);

  AM.set('match3');
  ok('set(match3) → current match3 · is(match3) true · is3DPaused() true · is2D() true', AM.current() === 'match3' && AM.is('match3') === true && AM.is('field') === false && AM.is3DPaused() === true && AM.is2D() === true && AM.state().is2D === true);
  AM.set('tileking');
  ok('set(tileking) → is3DPaused() true', AM.current() === 'tileking' && AM.is3DPaused() === true && AM.is3D() === false);
  let allFalse = true;
  for (const m of ['field', 'dungeon', 'rush', 'survival', 'aqua']) { AM.set(m); if (AM.is3DPaused() !== false || AM.is3D() !== true || AM.current() !== m) allFalse = false; }
  ok('3D 모드 5종(field·dungeon·rush·survival·aqua) → is3DPaused() false · is3D() true', allFalse);
  AM.set('arcade');
  ok("set('arcade') — 미니게임 외 오락실 상태: 2D 아님 · is3D false", AM.is3DPaused() === false && AM.is3D() === false && AM.current() === 'arcade');
  AM.set('  MATCH3 ');
  ok('set 대소문자·공백 정규화 → match3', AM.current() === 'match3' && AM.is3DPaused() === true);
  const before = AM.current(); AM.set(null); AM.set('');
  ok('set(null/빈문자) → 무시(이전 모드 유지)', AM.current() === before);

  /* register — when 함수 · pause/resume 전이 */
  const log = [];
  const id = AM.register('v152-portal', { when: (m) => m !== 'match3' && m !== 'tileking', pause: () => log.push('p-portal'), resume: () => log.push('r-portal') });
  ok("register 반환 id 'v152-portal' · 현재 match3 이라 즉시 pause 1회", id === 'v152-portal' && log.join(',') === 'p-portal' && AM.runs('v152-portal') === false, log.join(','));
  AM.set('field');
  ok('set(field) → pause 돼 있던 배경 루프 resume', log.join(',') === 'p-portal,r-portal' && AM.runs('v152-portal') === true, log.join(','));
  AM.set('match3');
  ok('set(match3) → 다시 pause', log.join(',') === 'p-portal,r-portal,p-portal' && AM.wants('v152-portal') === false);
  AM.set('match3');
  ok('같은 모드 재설정(멱등) → pause/resume 중복 호출 0', log.join(',') === 'p-portal,r-portal,p-portal');
  AM.set('tileking'); AM.set('field'); AM.set('aqua');
  ok('tileking(이미 정지 → 변화 0) · field resume · aqua 유지 … 최종 실행 중', log.join(',') === 'p-portal,r-portal,p-portal,r-portal' && AM.runs('v152-portal') === true, log.join(','));

  /* 기본 when — 루프 id === 모드명 */
  const log2 = [];
  AM.register('match3', { pause: () => log2.push('p'), resume: () => log2.push('r') });
  ok("기본 when — register('match3') 는 현재 aqua 라 즉시 pause", log2.join(',') === 'p' && AM.runs('match3') === false, log2.join(','));
  AM.set('match3');
  ok('set(match3) → resume (match3 루프만 실행)', log2.join(',') === 'p,r' && AM.runs('match3') === true, log2.join(','));
  AM.set('field');
  ok('다른 모드로 가면 pause', log2.join(',') === 'p,r,p' && AM.runs('match3') === false);

  /* 예외 0 */
  AM.register('boom', { when: () => { throw new Error('x'); }, pause: () => { throw new Error('p'); }, resume: () => { throw new Error('r'); } });
  let threw = false; try { AM.set('match3'); AM.set('field'); } catch (e) { threw = true; }
  ok('when/pause/resume 이 던져도 set() 예외 0 · errors 카운터 증가', threw === false && AM.state().errors >= 1, AM.state().errors);
  AM.unregister('boom'); AM.unregister('match3'); AM.unregister('v152-portal');
  ok('unregister 후 콜백 0', AM.unregister('v152-portal') === false && AM.state().loops.length === 0);

  /* 이벤트 */
  let ev = null; win.document.addEventListener('cpl-active-mode', (e) => { ev = e.detail; });
  AM.set('tileking');
  ok("document 'cpl-active-mode' CustomEvent detail {mode, is3DPaused:true}", !!ev && ev.mode === 'tileking' && ev.is3DPaused === true, ev);

  const st = AM.state();
  ok('state() — sets/changes/history/loops 스냅샷', st.version === 170 && st.sets >= 10 && st.changes >= 8 && st.mode === 'tileking' && Array.isArray(st.history) && st.history[st.history.length - 1] === 'tileking');
  AM.reset();
  ok('reset() — 모드·기록 초기화', AM.current() === null && AM.state().sets === 0 && AM.state().loops.length === 0);
  ok('DOM 없는 창에서도 eval 예외 0', (() => { try { const d2 = new JSDOM('<!doctype html><html></html>', { runScripts: 'outside-only' }); d2.window.eval(AM_SRC); return d2.window.CPL.ActiveMode.is3DPaused() === false; } catch (e) { return false; } })());
}

/* ================================================================ [C] 배선 계약 */
section('C. 배선 — petland.js · petland-world.js(2줄 가드) · 배경 rAF 등록');
{
  const PL = read('js/petland.js'), PW = read('js/petland-world.js');
  ok('petland.js setMode → CPL.ActiveMode.set(m)', /function setMode\(m\)\{[\s\S]{0,400}window\.CPL\.ActiveMode; if \(AM\) AM\.set\(m\)/.test(PL));
  ok('petland.js enterArcade → 게이트 모드 확정 (MODES 에 있으면 gameId, 아니면 arcade)', /AM\.MODES\.indexOf\(gameId\) >= 0 \? gameId : 'arcade'/.test(PL));
  ok("petland.js frame() — app.mode !== 'arcade' && is3DPaused() 이면 3D 업데이트·렌더 통째로 스킵", /if \(app\.mode !== 'arcade' && window\.CPL && window\.CPL\.ActiveMode && window\.CPL\.ActiveMode\.is3DPaused\(\)\) return;/.test(PL));
  ok('petland.js frame 스킵은 document.hidden 가드 뒤 · app.frames++ 앞', PL.indexOf('ActiveMode.is3DPaused()) return;') > PL.indexOf('if (document.hidden) return;') && PL.indexOf('ActiveMode.is3DPaused()) return;') < PL.indexOf('app.frames++; app.t += dt;', PL.indexOf('function frame(ts)')));
  const gCount = (PW.match(/ActiveMode\.is3DPaused && window\.CPL\.ActiveMode\.is3DPaused\(\)\) return;/g) || []).length;
  ok('petland-world.js — is3DPaused 가드 정확히 2줄 (updateTitle · updateField)', gCount === 2, gCount);
  ok('petland-world.js 위치 — updateTitle 본문 첫 줄 · updateField 본문 첫 줄', /W\.updateTitle = function\(dt\)\{\n {2}if \(window\.CPL && window\.CPL\.ActiveMode && window\.CPL\.ActiveMode\.is3DPaused/.test(PW) && /W\.updateField = function\(dt, input\)\{\n {2}if \(window\.CPL && window\.CPL\.ActiveMode && window\.CPL\.ActiveMode\.is3DPaused/.test(PW));
  const DE = read('js/petland-v152-dungeon-entrance.js');
  ok("던전 포털 rAF — ActiveMode.register('v152-portal') · 2D 게임에서 pause(cancelAnimationFrame) · resume(ensureLoop)", /AM0\.register\('v152-portal'/.test(DE) && /function pausePortalLoop\(\) \{ if \(loopId && typeof root\.cancelAnimationFrame/.test(DE) && /resume: function \(\) \{ ensureLoop\(\); \}/.test(DE));
  const AT = read('js/petland-aqua-traits.js');
  ok("아쿠아 특성 배경 rAF — ActiveMode.register('v144-aqua-traits') · pause(cancel) · resume(rAF)", /_AM\.register\('v144-aqua-traits'/.test(AT) && /pause: function \(\) \{ if \(_raf\)/.test(AT) && /resume: function \(\) \{ if \(!_raf && _inited/.test(AT));
}

/* ================================================================ [D] CSS 계약 */
section('D. CSS — 타일 일러스트 배경 복구 · blur 0 · 6×6 · 중앙 정렬 · 알림 한 줄');
{
  const src = CSS153.replace(/\/\*[\s\S]*?\*\//g, '');
  const RULES = [];
  {
    let buf = ''; const stack = [];
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (ch === '{') {
        const header = buf.trim().replace(/\s+/g, ' '); buf = '';
        const top = stack[stack.length - 1];
        let kind = 'rule';
        if (/^@keyframes\b/.test(header)) kind = 'keyframes';
        else if (/^@media\b/.test(header) || /^@supports\b/.test(header)) kind = 'media';
        else if (top && top.kind === 'keyframes') kind = 'step';
        const node = { kind, header, decls: '' };
        if (kind === 'rule') RULES.push(node);
        stack.push(node);
      } else if (ch === '}') {
        const node = stack.pop(); if (node) node.decls = buf; buf = '';
      } else buf += ch;
    }
  }
  const tkScreenRules = RULES.filter(r => /\[data-game="tileking"\]/.test(r.header) && /\.v96-screen/.test(r.header));
  const lastTkScreen = tkScreenRules[tkScreenRules.length - 1];
  ok('#tileHud .v96-screen 최종 규칙 = 제작 일러스트(tileking-bg.jpg) + 챕터 틴트(--tk-tint-a/b)', !!lastTkScreen && /url\('assets\/minigames\/tileking-bg\.jpg\?v=37'\)/.test(lastTkScreen.decls) && /--tk-tint-a/.test(lastTkScreen.decls) && /background-size: cover, cover/.test(lastTkScreen.decls), lastTkScreen && lastTkScreen.decls.slice(0, 120));
  ok('v96-screen 최종 규칙에 단색 크림 그라디언트 덮개 없음', !!lastTkScreen && !/#FDF8EF|#FFFEFB 0%, #FDF6EA/.test(lastTkScreen.decls));
  const tkStageRules = RULES.filter(r => /\[data-game="tileking"\]/.test(r.header) && /\.v96-stage/.test(r.header));
  const lastTkStage = tkStageRules[tkStageRules.length - 1];
  ok('#tileHud .v96-stage 최종 규칙 = 반투명 웜 크림 매트(0.80~0.84) + 흰 2px 테두리(일러스트가 비침)', !!lastTkStage && /rgba\(255, 245, 228, \.80\) 0%/.test(lastTkStage.decls) && /rgba\(255, 239, 215, \.84\) 58%/.test(lastTkStage.decls) && /border: 2px solid rgba\(255, 255, 255, \.92\)/.test(lastTkStage.decls), lastTkStage && lastTkStage.decls.slice(0, 120));
  ok('backdrop-filter blur 0 — #match3Hud 내부 전면 none (ID 3중 반복)', /#match3Hud#match3Hud#match3Hud \*[\s\S]{0,400}-webkit-backdrop-filter: none !important; backdrop-filter: none !important;/.test(src));
  ok('backdrop-filter blur 0 — #tileHud 내부 전면 none (ID 3중 반복)', /#tileHud#tileHud#tileHud \*[\s\S]{0,400}-webkit-backdrop-filter: none !important; backdrop-filter: none !important;/.test(src));
  ok('6×6 보드 — 그리드 repeat(var(--n, 6), …) + 여백 3px', /#m3Board#m3Board \{\s*grid-template-columns: repeat\(var\(--n, 6\), minmax\(0, 1fr\)\) !important;\s*grid-template-rows: repeat\(var\(--n, 6\), minmax\(0, 1fr\)\) !important;/.test(src) && /gap: 3px !important/.test(src));
  ok('6열 체커 — 12n + 1·3·5·8·10·12', [1, 3, 5, 8, 10, 12].every(k => src.indexOf(':nth-child(12n + ' + k + ')') > 0));
  ok('8열 16n 체커 무력화(:nth-child(n) 리셋) 뒤 12n 적용', src.indexOf('.m3-cell.m3-cell:nth-child(n) {') > 0 && src.indexOf('.m3-cell.m3-cell:nth-child(n) {') < src.indexOf('.m3-cell.m3-cell:nth-child(12n + 1)'));
  ok('포트레이트 보드 세로 중앙 — .m3-wrap margin-top/bottom auto', /@media \(orientation: portrait\) \{\s*html body #arcadePlay#arcadePlay#arcadePlay#arcadePlay\[data-game="match3"\] #match3Hud#match3Hud\.on \.m3-wrap\.m3-wrap \{\s*margin-top: auto !important; margin-bottom: auto !important;/.test(src));
  ok('알림 한 줄 — .m3-banner / .m3-toast / .v153-m3-combo / .m3-fl nowrap + keep-all', ['\.m3-banner', '\.m3-toast', '\.v153-m3-combo', '\.m3-fl'].every(c => new RegExp(c + '[^{]*\\{[^}]*white-space: nowrap !important; word-break: keep-all !important;').test(src)));
  /* 캐스케이드 — 이 파일에는 non-none backdrop-filter 규칙이 없고, v170 blur 0 블록이 tileking-bg 블록보다 뒤 */
  ok('style-v153-match-tile-skins.css 전체에 blur( 규칙 0 · v170 blur 0 블록이 일러스트 블록보다 뒤', !/(?:backdrop-filter|-webkit-backdrop-filter):\s*(?!none)[^;!}]*blur\(/.test(src) && RULES.findIndex(r => /#tileHud#tileHud#tileHud \*::after/.test(r.header)) > RULES.findIndex(r => /\.v96-screen/.test(r.header) && /tileking-bg/.test(r.decls)));
}

/* ================================================================ [E] 스위트 팡팡! 런타임 */
const M3_HTML = `<!doctype html><html><head></head><body>
<div id="arcadePlay" data-game="match3" class="v59 show">
  <div id="v59Hud" class="v59-hud on" data-game="match3"><i class="v59-bar"><b id="v59BarFill"></b></i><span class="v59-lv">S.1</span><div class="v59-chips" id="v59Chips"></div><div class="v59-center"><b id="v59Big">이동 24</b><span id="v59Sub">STAGE 1</span></div><button class="v59-back" id="v59Back"></button><div class="v59-slots" id="v59Slots"></div></div>
  <div id="match3Hud" class="arc-hud on">
    <div class="m3-top glass"><button id="m3Exit">←</button><span id="m3Stage">STAGE 1</span><span id="m3Moves">이동 24</span></div>
    <div id="v101M3Row"><div class="m3-goalrow" id="m3Goals"></div><div class="m3-scorebar glass"><b id="m3Score">0</b><span>점</span><span id="m3Combo"></span></div></div>
    <div class="m3-wrap"><div id="m3Board" class="m3-board"></div><div id="m3Float" class="m3-float"></div></div>
    <div id="m3FeverBar" class="m3-fever glass"><span>FEVER</span><div class="m3-fevertrack"><i id="m3FeverFill"></i></div><em id="m3FeverTxt"></em></div>
    <div id="m3Hint" class="m3-hint glass">같은 간식 3개 이상!</div>
  </div>
</div></body></html>`;
function mkCtx() {
  const ops = []; const st = { fillStyle: '#000', globalAlpha: 1 };
  const c = { ops, state: st };
  const noop = (k) => (...a) => ops.push({ op: k, a });
  for (const k of ['setTransform', 'clearRect', 'fillRect', 'save', 'restore', 'translate', 'rotate', 'scale', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'ellipse', 'fill', 'stroke', 'drawImage', 'arcTo', 'arc', 'fillText', 'strokeText', 'setLineDash', 'rect', 'quadraticCurveTo', 'bezierCurveTo', 'clip']) c[k] = noop(k);
  c.measureText = (t) => ({ width: String(t == null ? '' : t).length * 8 });
  c.createLinearGradient = () => ({ addColorStop() {} });
  c.createRadialGradient = () => ({ addColorStop() {} });
  c.createPattern = () => null;
  Object.defineProperty(c, 'fillStyle', { get() { return st.fillStyle; }, set(v) { st.fillStyle = v; } });
  Object.defineProperty(c, 'globalAlpha', { get() { return st.globalAlpha; }, set(v) { st.globalAlpha = v; } });
  return c;
}
function setupM3() {
  const dom = new JSDOM(M3_HTML, { pretendToBeVisual: true, runScripts: 'outside-only', url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  const W = { arcade: {} };
  const D = { W, UI: {}, V96: {}, game: { settings: { vibration: false }, coins: 0, arcade: { games: {} } }, arcadeResult: (id, res) => res, save() {} };
  win.CPL = D;
  win.requestAnimationFrame = () => 0; win.cancelAnimationFrame = () => {};
  win.eval(DATA_SRC); win.eval(M3_SRC);
  const board = doc.getElementById('m3Board'), wrap = doc.querySelector('.m3-wrap');
  Object.defineProperty(wrap, 'clientWidth', { configurable: true, get: () => 360 });
  Object.defineProperty(wrap, 'clientHeight', { configurable: true, get: () => 420 });
  return { dom, win, doc, D, W, debug: W.match3Debug, board, wrap };
}
section('E. 스위트 팡팡! — 단일 canvas 파티클 · DOM 폴백 · 6×6 · 탄성 · 흔들림');
{
  const h = setupM3();
  const r = h.W.startMatch3(1);
  const st0 = h.W.match3State();
  ok('보드 6×6 — state.N === 6 · grid 36칸 · data-n/--n = 6', st0.N === 6 && st0.grid.length === 36 && r.goals.length > 0 && h.board.getAttribute('data-n') === '6' && h.board.style.getPropertyValue('--n') === '6', { N: st0.N, len: st0.grid.length });
  ok('D.match3Board — MATCH3_N 6 · m3HasMatchAt 기본 N 6', /D\.MATCH3_N = 6;/.test(DATA_SRC) && /const N = D\.MATCH3_N \|\| 8;/.test(DATA_SRC) && /N = N \|\| D\.MATCH3_N \|\| 8;/.test(DATA_SRC));
  ok('JS const N = 6 (8×8 → 6×6)', /const N = 6;/.test(M3_SRC) && !/const N = 8;/.test(M3_SRC));
  ok('D.match3Board(1) 반환 n=6 · grid 36', (() => { const b = h.D.match3Board(1); return b.n === 6 && b.grid.length === 36 && b.grid.every(v => typeof v === 'number'); })());

  /* 폴백(DOM) 경로 — jsdom 에 CanvasRenderingContext2D 없음 */
  const d = h.debug;
  const fxEl = (() => { let e = h.doc.querySelector('.m3-fx'); if (!e) { e = h.doc.createElement('div'); e.className = 'm3-fx'; h.wrap.appendChild(e); } return e; })();
  fxEl.innerHTML = '';
  d.fxBurst(3, '#FF6F91', 6);
  ok('폴백: 2D 컨텍스트 미지원 → .m3-p DOM 6개 (기존 계약 보존)', h.doc.querySelectorAll('.m3-fx .m3-p').length === 6 && d.pfxState().on === false, h.doc.querySelectorAll('.m3-p').length);
  ok('폴백: pfxBursts 0 · pfxBits 0 (캔버스 경로 아님)', (h.W.match3State().pfxBursts || 0) === 0 && (h.W.match3State().pfxBits || 0) === 0);

  /* 캔버스 경로 — CanvasRenderingContext2D 지원 + ctx mock */
  h.win.CanvasRenderingContext2D = function () {};
  const ctx = mkCtx();
  h.win.HTMLCanvasElement.prototype.getContext = function () { return ctx; };
  fxEl.innerHTML = '';
  const b0 = h.W.match3State();
  d.fxBurst(3, '#FF6F91', 7);
  const s1 = h.W.match3State();
  ok('캔버스 경로: .m3-p DOM 0개 (무거운 DOM 폭죽 대체)', h.doc.querySelectorAll('.m3-fx .m3-p').length === 0);
  ok('캔버스 경로: .m3-wrap 안 단일 canvas.m3-pfx 1장', h.wrap.querySelectorAll('canvas.m3-pfx').length === 1 && /position:\s*absolute/.test(h.wrap.querySelector('canvas.m3-pfx').style.cssText) && /pointer-events:\s*none/.test(h.wrap.querySelector('canvas.m3-pfx').style.cssText), h.wrap.querySelector('canvas.m3-pfx') && h.wrap.querySelector('canvas.m3-pfx').style.cssText);
  ok('캔버스 경로: pfxOn true · pfxLive 7 · pfxBits +7 · pfxBursts +1 · lastKind dot', s1.pfxOn === true && s1.pfxLive === 7 && s1.pfxBits - b0.pfxBits === 7 && s1.pfxBursts - b0.pfxBursts === 1 && d.pfxState().lastKind === 'dot', { live: s1.pfxLive, bits: s1.pfxBits });
  ok('캔버스 파티클 — 실제로 ctx.fillRect 로 그린다 (rAF 프레임 1회 스텝)', (() => { ctx.ops.length = 0; d.pfxFrame(1000); const fills = ctx.ops.filter(o => o.op === 'fillRect').length; const st = d.pfxState(); return fills >= 7 && st.live === 7; })(), ctx.ops.length);
  ok('파티클 수명 — 1.2초 진행 후 모두 소멸 · rAF 정지(pfxLive 0)', (() => { for (let i = 1; i <= 80; i++) d.pfxFrame(1000 + i * 16); const s = d.pfxState(); return s.live === 0 && s.raf === false; })(), d.pfxState());

  /* fxConfetti·fxDiamonds·fxStars·fxSprinkle 캔버스 경로 + 카운터 유지 */
  fxEl.innerHTML = '';
  const c0 = h.W.match3State();
  d.fxConfetti(3, '#FF6F91', 10, 1.2);
  d.fxDiamonds(3, '#FFE066', 5);
  d.fxStars(3, '#FFE066', 8);
  d.fxSprinkle(3, '#FF6F91', 8, 1);
  const c1 = h.W.match3State();
  ok('컨페티·다이아·별·스프링클 모두 캔버스 경로(DOM 0) + confettiBits/diamondBits 카운터 유지', h.doc.querySelectorAll('.m3-fx .m3-confetti, .m3-fx .m3-diamond, .m3-fx .m3-star, .m3-fx .m3-sprinkle').length === 0 && c1.confettiBits - c0.confettiBits === 10 && c1.diamondBits - c0.diamondBits === 5 && c1.pfxBursts - c0.pfxBursts === 4);
  ok('파티클 상한 — M3_PFX_MAX 460 초과 시 오래된 것부터 제거', d.pfxState().max === 460 && (() => { for (let k = 0; k < 40; k++) d.pfxEmit('dot', 10, 10, '#fff', 18, 1, 40, Math.random); return d.pfxState().live <= 460; })(), d.pfxState().live);
  ok('ctx.arc( 미사용 (평면 링 금지) · 사각/다각형만', !/\.arc\s*\(/.test(M3_SRC) && ctx.ops.filter(o => o.op === 'arc').length === 0);
  d.pfxClear();
  ok('pfxClear — 파티클 0 · rAF 정지', d.pfxState().live === 0 && d.pfxState().raf === false);

  /* 손맛 계약 — 스왑/낙하 탄성 easing · 4/5매치 특수(로켓/폭탄/무지개) · 미세 화면 흔들림 */
  ok('스왑·낙하 탄성 easing — m3SlideTiles(cubic-bezier(.3,1.3,.45,1)) + 낙하 스쿼시&스트레치 + 되돌림 탄성', /function m3SlideTiles\(/.test(M3_SRC) && /cubic-bezier\(\.3,1\.3,\.45,1\)/.test(M3_SRC) && /cubic-bezier\(\.34,1\.45,\.5,1\)/.test(M3_SRC) && /scale\(' \+ \(1 \+ sq\)/.test(M3_SRC));
  ok('4/5 매치 — 5줄 rainbow · L/T bomb · 4줄 row/col 로켓 생성 규칙 + expandSpecials 연쇄 폭발', /if \(best >= 5\) sp = 'rainbow'; else if \(hLen >= 3 && vLen >= 3\) sp = 'bomb'; else if \(best === 4\) sp = \(hLen === 4 \? 'row' : 'col'\);/.test(M3_SRC) && /function expandSpecials\(clearSet\)/.test(M3_SRC));
  const sh0 = h.W.match3State().shakes || 0;
  d.fxQuake('sm');
  ok('미세 화면 흔들림 — fxQuake 가 shakes 카운터 · lastShake 기록', h.W.match3State().shakes === sh0 + 1 && h.W.match3State().lastShake === 'sm');
  h.W.stopMatch3 && h.W.stopMatch3();
  ok('stopMatch3 → 파티클 정리', d.pfxState().live === 0);
}

/* ================================================================ [F] 타일 트리오! 런타임 */
function setupTK() {
  const hook = "\n;window.__TK = { tileStart, tileTap, tkResolveTray, tkFlyLand, tileStep, tileDraw, tkAnimating, tkTrayShiftApply, tkTrayShiftStep, tkXf, tkTrayRects, tkLayout, tkBake, TK, D };\n";
  const tail = '})(window.CPL);';
  const idx = GB_SRC.lastIndexOf(tail);
  const patched = GB_SRC.slice(0, idx) + hook + GB_SRC.slice(idx);
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="arcadePlay" data-game="tileking" class="v59"><div id="v59Hud" data-game="tileking"><button class="v59-back"></button><button class="v59-more"></button></div></div></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  const CTX = { ops: [] };
  const ctx = mkCtx();
  win.HTMLCanvasElement.prototype.getContext = function () { return ctx; };
  const cvRect = { left: 0, top: 100, width: 390, height: 660, right: 390, bottom: 760 };
  const V96 = {
    palette: { ink: '#1A1C20' }, rt: {},
    mgImg() { return null; }, mgReady() { return false; }, mgDraw() { return false; },
    rr(x, px, py, w, h, r) { if (x && x.arcTo) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); } },
    sfx() {}, haptic() {}, confetti() {}, banner() {}, fever() {},
    end(id, G, res) { G.over = true; G.won = !!res.win; },
    bgImg() {}, fitCanvas() {}, bindTap() {}, startLoop(id, G, step) { G._step = step; },
    ctxOf(cv, w, h, cap) { CTX.cap = cap; CTX.ops = ctx.ops; return ctx; },
    mkHud(id, title, sub) {
      let root = doc.getElementById(id); if (root) return root;
      root = doc.createElement('div'); root.id = id; root.className = 'v96-hud arc-hud';
      root.innerHTML = '<div class="v96-screen"><div class="v96-head"><div class="v96-title"><b>' + title + '</b><span>' + sub + '</span></div><div class="v96-scorebox"><b class="v96-score">0</b><small class="v96-goal">/ 0</small><span class="v96-tag"></span></div></div><div class="v96-subhead"></div><div class="v96-stage"></div><div class="v96-foot"></div></div>';
      doc.getElementById('arcadePlay').appendChild(root);
      return root;
    },
    mountCanvas(root, w, h) { const st = root.querySelector('.v96-stage'); let cv = st.querySelector('canvas'); if (!cv) { cv = doc.createElement('canvas'); cv.className = 'v96-cv'; st.appendChild(cv); } cv.getBoundingClientRect = () => cvRect; cv.width = 420; cv.height = 800; return cv; }
  };
  const W = { arcade: {} };
  const D = { W, UI: { toast() {} }, V96, game: { settings: { vibration: false }, coins: 500, arcade: { games: {} } }, save() {}, FX: { boom() {} }, _rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }, arcadeResult: (id, r) => r };
  win.CPL = D;
  win.requestAnimationFrame = () => 0; win.cancelAnimationFrame = () => {};
  win.ResizeObserver = class { observe() {} disconnect() {} };
  win.Math.random = (() => { let s = 777 >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })();
  win.eval(patched);
  const T = win.__TK;
  T.tileStart(1);
  return { win, doc, T, G: T.TK.G, ctx, CTX };
}
section('F. 타일 트리오! — 입체 들림·포물선 · 트레이 탄성 재정렬 · 합체 스파크 · 화질(44543)');
{
  const h = setupTK(); const T = h.T; const G = h.G;
  const xf = T.tkXf();
  const free = G.tiles.find(t => t.free && !t.gone);
  const r0 = T.tkLayout(G, free);
  const lx = xf.ox + xf.Kx * (r0.x + 23), ly = xf.oy + xf.Ky * (r0.y + 23);
  const fly0 = G.fly.length;
  T.tileTap(lx, ly);
  ok('타일 탭 → 입체 들림 카운터(lifts+1) · 비행 토큰 1개 · 톡 파티클 >= 6', G.lifts === 1 && G.fly.length === fly0 + 1 && G.parts.length >= 6, { lifts: G.lifts, fly: G.fly.length, parts: G.parts.length });
  ok('tileState 노출 — lifts 1 · trayReorderFx 0 · trayShift 배열', (() => { const s = h.win.CPL.W.tileState(); return s.lifts === 1 && s.trayReorderFx === 0 && Array.isArray(s.trayShift); })());

  /* 비행 프레임 — 바닥 그림자 ellipse + drawImage + 포물선 정점(거리 비례) 소스 계약 */
  ok('포물선 비행 — 정규 포물선(4·u·(1-u)) · 정점 거리 비례(18~96) · 접선 기울기 · 첫 34% 들림(scale +0.16)', /const _apex = \(18 \+ Math\.min\(78, _dist \* 0\.26\)\) \* xf\.Kt;/.test(GB_SRC) && /const _arc = 4 \* u \* \(1 - u\);/.test(GB_SRC) && /const _lift = Math\.max\(0, 1 - u \/ 0\.34\);/.test(GB_SRC) && /x\.ellipse\(px, f\.y0 \+ _dy \* eu/.test(GB_SRC));
  h.ctx.ops.length = 0;
  G.fly[0].t = 0.05; T.tileStep(0.016);
  const ell = h.ctx.ops.filter(o => o.op === 'ellipse').length, draws = h.ctx.ops.filter(o => o.op === 'drawImage' && o.a && Math.abs(o.a[1] + 33) < 1 && Math.abs(o.a[2] + 33) < 1).length;
  ok('비행 프레임 — 바닥 그림자 ellipse + 비행 타일 drawImage', ell >= 1 && draws >= 1, { ell, draws });
  ok('비행 프레임 — translate(살짝 기울기 rotate) 사용', h.ctx.ops.some(o => o.op === 'rotate') && h.ctx.ops.some(o => o.op === 'translate'));

  /* 착지까지 진행 */
  for (let i = 0; i < 20 && G.fly.length; i++) T.tileStep(0.02);
  ok('비행 착지 → 트레이 1칸 · fly 소진', G.fly.length === 0 && G.tray.length === 1, { tray: G.tray.length });

  /* 트레이 탄성 재정렬 — 3매치로 3칸이 빠지고 뒤 타일이 당겨져 오는 상황(토큰 배열 기준) */
  G.tray = [1, 2, 3]; G.trayTok = [21, 22, 23]; G.trayPend = [false, false, false]; G.trayPop = [0, 0, 0]; G.trayGold = [false, false, false];
  const moved = T.tkTrayShiftApply(G, [11, 12, 13, 21, 22, 23]);
  ok('탄성 재정렬 — 3칸 빠진 뒤 3칸이 +3슬롯(144px) 만큼 왼쪽에서 출발 · trayReorderFx 1', moved === 3 && G.trayShift.length === 3 && G.trayShift.every(v => v === 144) && G.trayReorderFx === 1, G.trayShift);
  ok('tkAnimating — 재정렬 오프셋이 남아 있는 동안 true(재드로우)', T.tkAnimating(G) === true);
  /* 스프링 스텝 — 감쇠 진동(살짝 음수 오버슈트) 후 수렴 */
  let minS = 1e9; for (let i = 0; i < 90; i++) { T.tkTrayShiftStep(G, 0.016); minS = Math.min(minS, G.trayShift[0]); }
  ok('스프링(감쇠비 0.51) — 살짝 넘쳤다가(음수 오버슈트) 수렴 · 최종 |shift| < 0.06', minS < -5 && G.trayShift.every(v => Math.abs(v) < 0.06), { minS: +minS.toFixed(1), end: G.trayShift });
  /* 그리기 — trayShift 만큼 translate 후 타일 drawImage */
  G.trayShift = [100, 0, 0]; G.trayPop = [0, 0, 0]; G._spr = null; G._order = null;
  h.ctx.ops.length = 0;
  try { T.tileDraw(); } catch (e) {}
  ok('트레이 그리기 — trayShift 만큼 translate(100,0) 적용', h.ctx.ops.some(o => o.op === 'translate' && o.a && o.a[0] === 100 && o.a[1] === 0), h.ctx.ops.filter(o => o.op === 'translate').slice(0, 3));
  G.trayShift = [0, 0, 0];

  /* 3매치 합체 스파크 파티클 — tkResolveTray 실제 경로 */
  const ty0 = G.tray[0];
  G.tray = [ty0, ty0, ty0]; G.trayTok = [31, 32, 33]; G.trayPend = [false, false, false]; G.trayPop = [0, 0, 0]; G.trayGold = [false, false, false];
  const parts0 = G.parts.length, fx0 = G.trayReorderFx;
  T.tkResolveTray(G);
  ok('3매치 → 합체 트레이 FX(trayMatchFx) + 반짝 스파크 파티클(+10 이상) + trayTok 정리', !!G.trayMatchFx && G.trayMatchFx.slots.length === 3 && (G.parts.length - parts0) >= 10 && G.tray.length === 0, { added: G.parts.length - parts0, mf: !!G.trayMatchFx });

  /* 실기기 44543 — 타일 화질: DPR 2 · imageSmoothingQuality high */
  ok('44543 화질 — TK_DPR_CAP 2 (Math.min(dpr,2)) · tileDraw 가 ctxOf 에 2 전달', /const TK_DPR_CAP = 2;/.test(GB_SRC) && h.CTX.cap === 2, h.CTX.cap);
  ok('44543 화질 — imageSmoothingEnabled + imageSmoothingQuality = high', /try \{ x\.imageSmoothingEnabled = true; x\.imageSmoothingQuality = 'high'; \} catch \(e\) \{\}/.test(GB_SRC));
  ok('V96.ctxOf — dpr = Math.min(capDpr||2, devicePixelRatio||1) · width/height = W×dpr · setTransform(dpr,0,0,dpr,0,0)', /const dpr = Math\.min\(capDpr \|\| 2, window\.devicePixelRatio \|\| 1\);/.test(read('js/petland-v96-games-a.js')) && /x\.setTransform\(dpr, 0, 0, dpr, 0, 0\); return x;/.test(read('js/petland-v96-games-a.js')));
}

console.log('\n====================================================');
console.log('TOTAL PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exitCode = 1; } else console.log('ALL PASS ✔');
