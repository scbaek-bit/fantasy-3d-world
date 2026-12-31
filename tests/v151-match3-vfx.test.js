/* v151 병렬 2 — 「스위트 팡팡!」 평면 라인원(확대 링) 0개 & 화려한 캔디 폭발 VFX — Node(jsdom) 단위 검증
   실행: node tests/v151-match3-vfx.test.js
   실기기 제보 #66704: "스위트 팡팡 또 라인원 나온다 그효과 모든게임에서 빼고 더 화려하게 바꾸라니까??"
   검증 범위
   A. 정적 감사 — js/petland-match3.js · style-v94.css · arcade-play.css 에 평면 라인원(m3-shock·ring·ripple·ctx.arc·border-radius:50%) 0건
   B. v151 CSS 주입 — 섬광 코어(.m3-core) · 십자 빛살(.m3-xflare) · 설탕 컨페티(.m3-confetti) · 회전 다이아(.m3-diamond) · 타일 바운스(.m3-tile.bounce)
      · 키프레임은 transform/opacity/filter 만 사용(리플로우 0) · reduced-motion 가드
   C. 새 VFX 원시 동작 — 코어/빛살/컨페티/다이아/바운스/버스트/메가·콤보 버스트 생성 + 카운터 + 라인원 0
   D. 성능 가드 — FX 노드 상한(fxPush) · 배너·섬광 보존 · 타이머 후 잔상 정리
   E. 연쇄 통합 — 폭탄·로켓·피버·합체에서 새 VFX 등장 + .m3-shock 0 · fxCandyPop 경량/풀 모드 · 콤보 버스트 소스 결합 */
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const read = (r) => fs.readFileSync(path.join(ROOT, r), 'utf8');
const m3src = read('js/petland-match3.js');
const dataSrc = read('js/petland-data.js');
const css94 = read('style-v94.css');
const cssArcade = read('arcade-play.css');

let pass = 0, fail = 0; const fails = [];
function ok(cond, msg) { if (cond) pass++; else { fail++; fails.push(msg); console.log('  FAIL ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function section(name) { console.log('\n=== ' + name + ' ==='); }

/* =========================================================================================
   매치-3 하네스 (jsdom) — v127/v135/v144 테스트와 동일한 실제 파일 로드 방식
   ========================================================================================= */
const M3_HTML = `<!doctype html><html><head></head><body>
<div id="arcadePlay" data-game="match3" class="v59 show">
  <div id="v59Hud" class="v59-hud on" data-game="match3">
    <i class="v59-bar"><b id="v59BarFill"></b></i>
    <span class="v59-lv" id="v59Lv">S.1</span>
    <div class="v59-chips" id="v59Chips"><span class="v59-chip"><em>점수</em><b>6060</b></span></div>
    <div class="v59-center"><b id="v59Big">이동 24</b><span id="v59Sub">STAGE 1</span></div>
    <button class="v59-back" id="v59Back"></button>
    <div class="v59-slots" id="v59Slots"></div>
  </div>
  <div id="match3Hud" class="arc-hud on">
    <div class="m3-top glass"><button id="m3Exit">←</button><span id="m3Stage">STAGE 1</span><span id="m3Moves">이동 24</span></div>
    <div id="v101M3Row"><div class="m3-goalrow" id="m3Goals"></div><div class="m3-scorebar glass"><b id="m3Score">0</b><span>점</span><span id="m3Combo"></span></div></div>
    <div class="m3-wrap"><div id="m3Board" class="m3-board"></div><div id="m3Float" class="m3-float"></div></div>
    <div id="m3FeverBar" class="m3-fever glass"><span>FEVER</span><div class="m3-fevertrack"><i id="m3FeverFill"></i></div><em id="m3FeverTxt"></em></div>
    <div id="m3Hint" class="m3-hint glass">같은 간식 3개 이상!</div>
  </div>
</div></body></html>`;

function mkRng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

function setupM3(opts) {
  opts = opts || {};
  const dom = new JSDOM(M3_HTML, { pretendToBeVisual: true, runScripts: 'outside-only', url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  const W = { arcade: {} };
  const D = { W, UI: {}, V96: {}, game: { settings: { vibration: false }, coins: 0, arcade: { games: {} } }, arcadeResult: (id, res) => res, save() {} };
  win.CPL = D;
  win.requestAnimationFrame = (fn) => setTimeout(fn, 0);
  if (opts.seed != null) win.Math.random = mkRng(opts.seed);
  if (opts.fast) { win.setTimeout = (fn) => { queueMicrotask(fn); return 1; }; win.clearTimeout = () => {}; }
  win.eval(dataSrc);
  win.eval(m3src);
  return { dom, win, doc, D, W, debug: W.match3Debug };
}
function stubBoard(h) {
  const doc = h.doc, board = doc.getElementById('m3Board'), wrap = doc.querySelector('.m3-wrap');
  board.getBoundingClientRect = () => ({ left: 10, top: 120, right: 370, bottom: 480, width: 360, height: 360 });
  wrap.getBoundingClientRect = () => ({ left: 0, top: 0, right: 380, bottom: 500, width: 380, height: 500 });
  const cells = h.W.arcade.m3.cells || [];
  for (let i = 0; i < cells.length; i++) { const c = cells[i]; if (!c) continue; c.getBoundingClientRect = () => ({ left: 10 + (i % 8) * 45, top: 120 + ((i / 8) | 0) * 45, width: 44, height: 44, right: 54 + (i % 8) * 45, bottom: 164 + ((i / 8) | 0) * 45 }); }
  const gels = doc.querySelectorAll('.m3-goal'); for (const g of gels) g.getBoundingClientRect = () => ({ left: 40, top: 70, width: 62, height: 28, right: 102, bottom: 98 });
}
function patternGrid() { const g = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) g.push({ t: (r + c) % 6, sp: 0 }); return g; }
function ringCount(doc) { return doc.querySelectorAll('.m3-shock, .m3-ripple, [class*="ring"]').length; }

(async () => {
  /* #########################################################################################
     A. 정적 감사 — 평면 라인원 0건
     ######################################################################################### */
  section('A. 정적 감사 — js/petland-match3.js · 매치3 CSS 에 평면 라인원(m3-shock·ring·ripple·ctx.arc·border-radius:50%) 0건');
  {
    ok(!/\.m3-shock\b/.test(m3src), 'match3 JS: .m3-shock 규칙/클래스 0');
    ok(!/m3Shock/i.test(m3src), 'match3 JS: m3Shock 키프레임/식별자 0');
    ok(!/\bfxRing2\b|\bfxRing3\b/.test(m3src), 'match3 JS: fxRing2·fxRing3 함수 0');
    ok(!/ring2|ring3|ring3Waves/i.test(m3src), 'match3 JS: ring2·ring3·ring3Waves 식별자 0');
    ok(!/ripple/i.test(m3src), 'match3 JS: ripple 0');
    ok(!/\.arc\s*\(/.test(m3src), 'match3 JS: canvas ctx.arc( 0');
    ok(!/border-radius:\s*50%/.test(m3src), 'match3 JS: border-radius: 50% (확대 링) 0');
    ok(!/class(Name)?\s*=\s*['"][^'"]*\bring\b/i.test(m3src) && !/className\s*=\s*['"][^'"]*ring/i.test(m3src), 'match3 JS: ring 클래스 부여 0');
    /* 매치3 전용 규칙이 들어 있던 공용 CSS 조각 */
    ok(!/\.m3-shock\b|m3Shock\b/.test(css94), 'style-v94.css: .m3-shock / @keyframes m3Shock 제거');
    ok(!/\.m3-shock\b|m3Shock\b/.test(cssArcade), 'arcade-play.css: [data-game="match3"] .m3-shock 제거');
    /* 새 VFX 클래스가 소스에 존재 */
    ok(/function fxBurstCore\(/.test(m3src) && /function fxSugarBurst\(/.test(m3src) && /function fxMegaBurst\(/.test(m3src) && /function fxComboBurst\(/.test(m3src), 'match3 JS: fxBurstCore · fxSugarBurst · fxMegaBurst · fxComboBurst 정의');
    ok(/function fxFlashCore\(/.test(m3src) && /function fxCrossFlare\(/.test(m3src) && /function fxConfetti\(/.test(m3src) && /function fxDiamonds\(/.test(m3src) && /function fxTileBounce\(/.test(m3src), 'match3 JS: fxFlashCore · fxCrossFlare · fxConfetti · fxDiamonds · fxTileBounce 정의');
    ok(/const M3_FX_CAP = \d+;/.test(m3src) && /childElementCount >= M3_FX_CAP/.test(m3src), 'match3 JS: 파티클 상한(M3_FX_CAP + fxPush) 존재');
  }

  /* #########################################################################################
     B. v151 CSS 주입
     ######################################################################################### */
  section('B. v151 CSS 주입 — 섬광 코어 · 십자 빛살 · 설탕 컨페티 · 회전 다이아 · 타일 바운스 · transform/opacity only');
  const H = setupM3({ seed: 151 });
  const dbg = H.debug, doc = H.doc;
  const css151 = dbg.css151 || '';
  {
    ok(typeof css151 === 'string' && css151.length > 500, 'dbg.css151 exists');
    ok(H.doc.documentElement.classList.contains('v151m3'), 'html.v151m3 class added on load');
    ok(!!H.doc.getElementById('v151Match3Style'), 'style#v151Match3Style injected');
    let depth = 0, bad = false;
    for (const ch of css151) { if (ch === '{') depth++; else if (ch === '}') { depth--; if (depth < 0) bad = true; } }
    ok(!bad && depth === 0, 'V151_M3_CSS braces balanced (depth=' + depth + ')');
    ok(/\.m3-core \{[\s\S]*?animation: m3CoreFlashV151/.test(css151) && /@keyframes m3CoreFlashV151/.test(css151), '섬광 코어 CSS (.m3-core + m3CoreFlashV151)');
    ok(/radial-gradient\(circle, #FFFFFF 0%, #FFF8EC 20%/.test(css151), '섬광 코어 = 크림→골드 방사형 글로우');
    ok(/\.m3-xflare \{[\s\S]*?\.m3-xflare i \{[\s\S]*?m3XFlareV151/.test(css151) && /@keyframes m3XFlareV151/.test(css151), '십자 빛살 CSS (.m3-xflare i + m3XFlareV151)');
    ok(/\.m3-confetti \{[\s\S]*?m3ConfettiFlyV151/.test(css151) && /\.m3-confetti\.d \{ clip-path: polygon\(50% 0%/.test(css151) && /\.m3-confetti\.r \{/.test(css151) && /\.m3-confetti\.t \{/.test(css151), '설탕 컨페티 CSS 3종 형태(.d/.r/.t 다이아·리본·삼각) + m3ConfettiFlyV151');
    ok(/\.m3-diamond \{[\s\S]*?m3DiamondSpinV151/.test(css151) && /rotate\(320deg\)/.test(css151), '회전 다이아 CSS (.m3-diamond + m3DiamondSpinV151 320° 회전)');
    ok(/\.m3-tile\.bounce \{ animation: m3TileBounceV151/.test(css151) && /@keyframes m3TileBounceV151/.test(css151), '타일 바운스 CSS (.m3-tile.bounce + m3TileBounceV151)');
    /* 키프레임은 transform/opacity/filter 만 변경 — 리플로우 유발 속성 0 */
    const kfs = css151.match(/@keyframes\s+[A-Za-z0-9_-]+\s*\{[\s\S]*?\n\}/g) || [];
    ok(kfs.length >= 5, 'V151 키프레임 5종 이상 (' + kfs.length + ')');
    let layoutProp = false;
    for (const blk of kfs) { const body = blk.replace(/^[^{]*\{/, ''); if (/(^|[;{\s])(left|top|right|bottom|width|height|margin|padding|font-size|border-width)\s*:/.test(body)) layoutProp = true; }
    ok(!layoutProp, 'V151 키프레임은 transform/opacity/filter 만 사용 (left·top·width·height·margin 등 리플로우 속성 0)');
    ok(/will-change: transform, opacity/.test(css151), 'will-change: transform, opacity 가드');
    ok(/prefers-reduced-motion: reduce/.test(css151) && /\.m3-core, [^\n]*\.m3-xflare i, [^\n]*\.m3-confetti, [^\n]*\.m3-diamond/.test(css151), 'reduced-motion 가드에 새 VFX 클래스 포함');
    ok(!/\.m3-shock|ring2|ring3|ripple/i.test(css151), 'V151 CSS 에 라인원(.m3-shock·ring·ripple) 0');
    ok(!/border-radius:\s*50%/.test(css151), 'V151 CSS 에 border-radius: 50% 0');
    ok(!/#000000|#18181b|#18181c/.test(css151), 'V151 CSS 금지 색(검정) 0');
  }

  /* #########################################################################################
     C. 새 VFX 원시 동작
     ######################################################################################### */
  section('C. 새 VFX 원시 동작 — 코어/빛살/컨페티/다이아/바운스/버스트/메가·콤보 버스트 + 카운터 + 라인원 0');
  {
    const h = setupM3({ seed: 152 }); const d = h.debug, doc2 = h.doc;
    d.setSlow(0); h.W.startMatch3(1); stubBoard(h);
    const fx = () => doc2.querySelector('.m3-fx');

    /* C1. 섬광 코어 */
    const fc0 = h.W.match3State().flashCores;
    d.fxFlashCore(19, '#FFE033', 2.0);
    const core = doc2.querySelector('.m3-core');
    ok(core !== null, 'fxFlashCore → .m3-core 생성');
    ok(core && parseFloat(core.style.width) > 0 && core.style.width === core.style.height && core.style.getPropertyValue('--cc') === '#FFE033', 'core: 정사각 크기 + --cc 색 + 셀 중심 배치');
    ok(core && parseFloat(core.style.left) > 0 && parseFloat(core.style.top) > 0, 'core: left/top 셀 중심 좌표 설정');
    ok(h.W.match3State().flashCores === fc0 + 1, 'flashCores counter +1');

    /* C2. 십자 빛살 */
    const cf0 = h.W.match3State().crossFlares;
    d.fxCrossFlare(19, '#5FD0FF', 2.4);
    let xf = doc2.querySelector('.m3-xflare');
    ok(xf !== null && xf.querySelectorAll('i').length === 4, 'fxCrossFlare(diag 기본) → .m3-xflare + 빛살 4줄기(가로·세로·대각 2)');
    const frs = Array.from(xf.querySelectorAll('i')).map(e => e.style.getPropertyValue('--fr'));
    ok(frs.join(',') === '0deg,90deg,45deg,-45deg', '빛살 회전각 0/90/45/-45deg :: ' + frs.join(','));
    ok(xf.style.getPropertyValue('--cc') === '#5FD0FF' && xf.style.getPropertyValue('--fl') !== '' && xf.style.getPropertyValue('--ft') !== '', '빛살 --cc·--fl(길이)·--ft(두께) 변수 설정');
    const rayEls = Array.from(xf.querySelectorAll('i'));
    ok(parseFloat(rayEls[2].style.getPropertyValue('--fl')) > 0 && parseFloat(rayEls[2].style.getPropertyValue('--fl')) < parseFloat(xf.style.getPropertyValue('--fl')), '대각 빛살은 --fl 변수로 본 빛살보다 짧게(62%)');
    d.fxCrossFlare(19, '#FFE033', 1.6, { diag: false });
    const xf2 = doc2.querySelectorAll('.m3-xflare');
    ok(xf2.length === 2 && xf2[1].querySelectorAll('i').length === 2, 'fxCrossFlare(diag:false) → 십자 2줄기만');
    ok(h.W.match3State().crossFlares === cf0 + 2, 'crossFlares counter +2');

    /* C3. 설탕 컨페티 파편 */
    const cb0 = h.W.match3State().confettiBits;
    d.fxConfetti(19, '#FF6F91', 10, 1.2);
    const conf = doc2.querySelectorAll('.m3-confetti');
    eq(conf.length, 10, 'fxConfetti → .m3-confetti 10개 생성');
    let shapes = new Set(), cols = new Set(), varsOk = true;
    for (const c of conf) {
      shapes.add(c.classList.contains('d') ? 'd' : c.classList.contains('r') ? 'r' : c.classList.contains('t') ? 't' : '?');
      cols.add(c.style.getPropertyValue('--cc'));
      if (c.style.getPropertyValue('--dx') === '' || c.style.getPropertyValue('--dy') === '' || c.style.getPropertyValue('--peak') === '' || c.style.getPropertyValue('--drop') === '' || c.style.getPropertyValue('--rot') === '') varsOk = false;
      if (!(parseFloat(c.style.width) > 0 && parseFloat(c.style.height) > 0)) varsOk = false;
    }
    ok(shapes.size === 3 && !shapes.has('?'), '컨페티 형태 3종(d·r·t) 혼합 :: ' + [...shapes].join(','));
    ok(cols.size >= 3 && cols.has('#FF6F91'), '컨페티 다색(첫 조각은 지정 색 #FF6F91) :: ' + [...cols].slice(0, 5).join(','));
    ok(varsOk, '컨페티: --dx·--dy·--peak(포물선)·--drop(낙하)·--rot(회전)·크기 설정');
    ok(h.W.match3State().confettiBits === cb0 + 10, 'confettiBits counter +10');
    /* 개수 상한 */
    d.fxConfetti(19, '#FFE033', 99, 1);
    ok(doc2.querySelectorAll('.m3-confetti').length <= 10 + 18, 'fxConfetti count 상한 18 (99 요청 → 18개 이하)');

    /* C4. 회전 다이아 스파클 */
    const db0 = h.W.match3State().diamondBits;
    d.fxDiamonds(19, '#FFE066', 5);
    const dia = doc2.querySelectorAll('.m3-diamond');
    eq(dia.length, 5, 'fxDiamonds → .m3-diamond 5개 생성');
    ok(dia[0].style.getPropertyValue('--sc') !== '' && dia[0].style.getPropertyValue('--dx') !== '' && dia[0].style.getPropertyValue('--dx2') !== '', '다이아: --sc 색 · --dx/--dy → --dx2/--dy2 궤적 설정');
    ok(parseFloat(dia[0].style.width) > 0 && parseFloat(dia[0].style.height) > parseFloat(dia[0].style.width), '다이아: 세로로 긴 결정 비율');
    ok(h.W.match3State().diamondBits === db0 + 5, 'diamondBits counter +5');

    /* C5. 타일 바운스 */
    const tb0 = h.W.match3State().tileBounces;
    const nBounce = d.fxTileBounce(27, { span: 1, max: 9 });
    const bounced = doc2.querySelectorAll('#m3Board .m3-tile.bounce');
    ok(nBounce === 9 && bounced.length === 9, 'fxTileBounce(span 1) → 3×3 타일 9개 .bounce :: ' + bounced.length);
    ok(Array.from(bounced).some(t => t.style.animationDelay !== ''), '바운스 타일 거리별 animationDelay 설정');
    ok(h.W.match3State().tileBounces === tb0 + 1, 'tileBounces counter +1');
    d.fxTileBounce(27, { span: 1, max: 24 });
    eq(doc2.querySelectorAll('#m3Board .m3-tile.bounce').length, 9, 'fxTileBounce 타일 수 상한 9');

    /* C6. 버스트 3종 */
    const bc0 = h.W.match3State().burstCores, sb0 = h.W.match3State().sugarBursts, mb0 = h.W.match3State().megaBursts;
    doc2.querySelector('.m3-fx').innerHTML = '';
    d.fxBurstCore(27, '#FFE033', 2.4);
    ok(doc2.querySelector('.m3-core') !== null && doc2.querySelector('.m3-xflare') !== null && doc2.querySelectorAll('.m3-diamond').length > 0, 'fxBurstCore → 섬광 코어 + 십자 빛살 + 다이아');
    ok(h.W.match3State().burstCores === bc0 + 1, 'burstCores counter +1');
    ok(doc2.querySelectorAll('.m3-shock').length === 0, 'fxBurstCore 후 .m3-shock 0');
    doc2.querySelector('.m3-fx').innerHTML = '';
    d.fxSugarBurst(27, '#FF8AD0', 2.2);
    ok(doc2.querySelectorAll('.m3-confetti').length > 0 && doc2.querySelectorAll('.m3-diamond').length > 0, 'fxSugarBurst → 설탕 컨페티 + 다이아');
    ok(h.W.match3State().sugarBursts === sb0 + 1, 'sugarBursts counter +1');
    doc2.querySelector('.m3-fx').innerHTML = '';
    d.fxMegaBurst(27, '#FFE033', 3.8);
    const stM = h.W.match3State();
    ok(stM.megaBursts === mb0 + 1, 'megaBursts counter +1');
    ok(doc2.querySelectorAll('.m3-core').length >= 1 && doc2.querySelectorAll('.m3-xflare').length === 2, 'fxMegaBurst → 코어 + 십자 빛살 2겹(본 빛살 + 70ms 지연 2차 빛살)');
    ok(doc2.querySelectorAll('.m3-confetti').length >= 10 && doc2.querySelectorAll('.m3-diamond').length >= 5 && doc2.querySelectorAll('.m3-star').length >= 8 && doc2.querySelectorAll('.m3-heart').length >= 4, 'fxMegaBurst → 컨페티·다이아·별·하트 (sc≥3.4)');
    ok(doc2.querySelectorAll('#m3Board .m3-tile.bounce').length > 0, 'fxMegaBurst → 주변 타일 바운스');
    ok(doc2.querySelectorAll('.m3-shock').length === 0, 'fxMegaBurst 후 .m3-shock 0');

    /* C7. 콤보 버스트 */
    const cmb0 = h.W.match3State().comboBursts;
    doc2.querySelector('.m3-fx').innerHTML = '';
    d.fxComboBurst(4, 27);
    ok(h.W.match3State().comboBursts === cmb0 + 1 && h.W.match3State().lastComboBurst === 4, 'fxComboBurst(4) → comboBursts +1 · lastComboBurst 4');
    ok(doc2.querySelector('.m3-core') !== null && doc2.querySelector('.m3-xflare') !== null && doc2.querySelectorAll('.m3-confetti').length > 0 && doc2.querySelectorAll('.m3-diamond').length > 0, 'fxComboBurst → 코어·빛살·컨페티·다이아');
    ok(doc2.querySelectorAll('#m3Board .m3-tile.bounce').length === 9, 'fxComboBurst(4) → 3×3 타일 바운스 9칸');
    doc2.querySelector('.m3-fx').innerHTML = '';
    d.fxComboBurst(2, 27);
    ok(doc2.querySelectorAll('#m3Board .m3-tile.bounce').length === 5 && doc2.querySelectorAll('.m3-xflare i').length === 2, 'fxComboBurst(2) → 타일 5칸 · 십자 빛살 2줄기 (연쇄 낮으면 소박하게)');

    /* C8. 라인원 완전 부재 */
    eq(doc2.querySelectorAll('.m3-shock').length, 0, '원시 VFX 호출 후 .m3-shock 0');
    eq(ringCount(doc2), 0, 'DOM 전체에 ring 클래스/요소 0');
  }

  /* #########################################################################################
     D. 성능 가드 + 정리
     ######################################################################################### */
  section('D. 성능 가드 — FX 노드 상한(fxPush) · 배너·섬광 보존 · 타이머 후 잔상 정리');
  {
    const h = setupM3({ seed: 153 }); const d = h.debug, doc2 = h.doc;
    d.setSlow(0); h.W.startMatch3(1); stubBoard(h);
    const layer = () => doc2.querySelector('.m3-fx');
    ok(d.fxCap === 180, 'FX 상한 M3_FX_CAP = 180 노출');
    d.fxBanner('TEST BANNER', 'good');
    d.fxFlashScreen('#FFE033');
    ok(layer() !== null, '.m3-fx 레이어 생성');
    d.fxFlashCore(19, '#FFE033', 2.4);
    d.fxCrossFlare(19, '#FFE033', 2.4);
    for (let k = 0; k < 20; k++) d.fxConfetti(19, '#FFE033', 18, 1);
    ok(layer().childElementCount <= 180, '대량 컨페티(20×18=360) 후에도 FX 노드 ≤ 180 :: ' + layer().childElementCount);
    ok(layer().childElementCount >= 120, '상한 근처까지 채워짐 (과도한 조기 삭제 0) :: ' + layer().childElementCount);
    ok(layer().querySelector('.m3-banner') !== null && layer().querySelector('.m3-flash') !== null, '상한 정리에서 배너(.m3-banner)·섬광(.m3-flash) 보존');
    ok(layer().querySelector('.m3-core') !== null && layer().querySelector('.m3-xflare') !== null, '상한 정리에서도 큰 효과(섬광 코어·십자 빛살) 보존 — 작은 파티클부터 정리');
    eq(doc2.querySelectorAll('.m3-shock').length, 0, '상한 정리 중에도 .m3-shock 0');
  }
  {
    /* 잔상 정리 — 실타이머 하네스에서 호출 후 노드가 스스로 제거되는지 */
    const h = setupM3({ seed: 154 }); const d = h.debug, doc2 = h.doc;
    h.W.startMatch3(1); stubBoard(h);
    d.fxConfetti(19, '#FFE033', 4, 1);
    d.fxDiamonds(19, '#FFE066', 3);
    d.fxFlashCore(19, '#FFE033', 2);
    d.fxCrossFlare(19, '#FFE033', 2);
    ok(doc2.querySelectorAll('.m3-confetti').length === 4 && doc2.querySelectorAll('.m3-diamond').length === 3 && doc2.querySelectorAll('.m3-core').length === 1 && doc2.querySelectorAll('.m3-xflare').length === 1, '실타이머: 호출 직후 노드 생성 확인');
    await new Promise(r => setTimeout(r, 950));
    eq(doc2.querySelectorAll('.m3-confetti, .m3-diamond, .m3-core, .m3-xflare').length, 0, '950ms 후 VFX 노드 전부 자동 제거 (잔상 0)');
  }

  /* #########################################################################################
     E. 연쇄 통합 + fxCandyPop + 소스 결합
     ######################################################################################### */
  section('E. 연쇄 통합 — 폭탄·로켓·피버·합체에서 새 VFX 등장 + .m3-shock 0 · fxCandyPop 경량/풀 모드');
  {
    /* E1. 폭탄 발동 */
    const h = setupM3({ seed: 301 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1); stubBoard(h);
    const g = patternGrid(); g[27].sp = 'bomb'; d.setGrid(g);
    const b = h.W.match3State();
    await d.resolve(new Set([27]));
    const st = h.W.match3State();
    ok(st.megaBursts - b.megaBursts >= 1 && st.sugarBursts - b.sugarBursts >= 1 && st.burstCores - b.burstCores >= 1, '폭탄 발동 → 메가·설탕·코어 버스트 카운터 증가');
    ok(st.confettiBits - b.confettiBits > 0 && st.diamondBits - b.diamondBits > 0 && st.crossFlares - b.crossFlares > 0, '폭탄 발동 → 컨페티·다이아·십자 빛살 생성 카운터');
    eq(h.doc.querySelectorAll('.m3-shock').length, 0, '폭탄 연쇄 중 .m3-shock 0');
    eq(ringCount(h.doc), 0, '폭탄 연쇄 DOM 에 ring 요소 0');
  }
  {
    /* E2. 로켓 발동 */
    const h = setupM3({ seed: 302 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1); stubBoard(h);
    const g = patternGrid(); g[19].sp = 'row'; d.setGrid(g);
    const b = h.W.match3State();
    await d.resolve(new Set([19]));
    const st = h.W.match3State();
    ok(st.crossWaves - b.crossWaves >= 1 && st.sugarBursts - b.sugarBursts >= 1 && st.burstCores - b.burstCores >= 1, '로켓 발동 → 십자 파동 + 설탕 버스트 + 코어 버스트');
    eq(h.doc.querySelectorAll('.m3-shock').length, 0, '로켓 연쇄 중 .m3-shock 0');
  }
  {
    /* E3. 피버 시작 */
    const h = setupM3({ seed: 303 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1); stubBoard(h);
    const b = h.W.match3State();
    d.startFever();
    const st = h.W.match3State();
    ok(st.feverCount === b.feverCount + 1 && st.megaBursts - b.megaBursts >= 1 && st.confettiBits - b.confettiBits > 0 && st.burstCores - b.burstCores >= 2, 'startFever → 코어 버스트 2 + 메가 버스트 + 컨페티');
    eq(h.doc.querySelectorAll('.m3-shock').length, 0, '피버 시작 중 .m3-shock 0');
  }
  {
    /* E4. 5연쇄 피버 폭발 */
    const h = setupM3({ seed: 304 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1); stubBoard(h);
    const b = h.W.match3State();
    const r = d.feverBurst(5);
    const st = h.W.match3State();
    ok(r && r.chain === 5 && st.megaBursts > b.megaBursts && st.confettiBits > b.confettiBits && st.tileBounces > b.tileBounces, 'fxFeverBurst(5) → 메가 버스트 + 컨페티 + 타일 바운스');
    eq(h.doc.querySelectorAll('.m3-shock').length, 0, '5연쇄 피버 폭발 중 .m3-shock 0');
  }
  {
    /* E5. 특수 합체(더블 폭탄·무지개) */
    const h = setupM3({ seed: 305 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1); stubBoard(h);
    const b = h.W.match3State();
    d.fxFusion('bombbomb', 19, 20);
    const st = h.W.match3State();
    ok(st.fusions > b.fusions && st.megaBursts > b.megaBursts && st.burstCores - b.burstCores >= 2 && st.crossFlares > b.crossFlares, 'fxFusion(bombbomb) → 코어·십자 빛살·메가 버스트');
    eq(h.doc.querySelectorAll('.m3-shock').length, 0, '합체 연출 중 .m3-shock 0');
  }
  {
    /* E6. fxCandyPop 풀/경량 모드 */
    const h = setupM3({ seed: 306 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1); stubBoard(h);
    d.fxCandyPop(19, '#ff6f91', { power: 1.1 });
    ok(h.doc.querySelectorAll('.m3-p').length > 0 && h.doc.querySelectorAll('.m3-sprinkle').length > 0 && h.doc.querySelectorAll('.m3-star').length > 0, 'fxCandyPop 풀 모드 — 캔디 가루·스프링클·별 기존 유지');
    ok(h.doc.querySelectorAll('.m3-core').length >= 1 && h.doc.querySelectorAll('.m3-xflare').length >= 1 && h.doc.querySelectorAll('.m3-confetti').length > 0 && h.doc.querySelectorAll('.m3-diamond').length > 0, 'fxCandyPop 풀 모드 — 섬광 코어·십자 빛살·컨페티·다이아 추가');
    eq(h.doc.querySelectorAll('.m3-shock').length, 0, 'fxCandyPop 후 .m3-shock 0');
    const starsBefore = h.doc.querySelectorAll('.m3-star').length;
    const coreBefore = h.doc.querySelectorAll('.m3-core').length;
    d.fxCandyPop(20, '#45c9ff', { power: 0.55 });
    ok(h.doc.querySelectorAll('.m3-star').length === starsBefore && h.doc.querySelectorAll('.m3-core').length === coreBefore, 'fxCandyPop 경량 모드(power<0.7) — 별·코어 생략(부하 제한) + 컨페티만 소량');
    ok(h.doc.querySelectorAll('.m3-confetti').length > 0, 'fxCandyPop 경량 모드에서도 설탕 컨페티 2조각은 생성');
  }
  {
    /* E7. 소스 결합 — 콤보 버스트는 chain>=2, 바운스는 pop 시 해제 */
    ok(/if \(M3\.chain >= 2\) \{[\s\S]{0,1200}?fxComboBurst\(M3\.chain, _ca\)/.test(m3src), 'resolveCascades: chain>=2 블록에서 fxComboBurst(M3.chain, _ca) 호출');
    ok(/tile\.classList\.remove\('bounce'\)/.test(m3src), 'renderBoard pop 시 .bounce 제거(애니메이션 충돌 0)');
    ok(!/fxShock|fxRing2|fxRing3/.test(m3src), 'match3 JS 에 구 fxShock/fxRing2/fxRing3 호출·참조 0');
    ok(/fxBurstCore\(i, '#FFB24A', 2\.3\)/.test(m3src) && /fxMegaBurst\(i, '#FFE033', 3\.8\)/.test(m3src), '특수 발동 분기가 fxBurstCore · fxMegaBurst 호출');
    ok(/fxSugarBurst\(i, '#5FD0FF', 2\.8\)/.test(m3src), '로켓 발동 분기가 fxSugarBurst 호출');
  }

  console.log('\nRESULT PASS ' + pass + ' / FAIL ' + fail);
  if (fail) { console.log('FAILS:\n - ' + fails.join('\n - ')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
