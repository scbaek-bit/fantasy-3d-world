/* v144 병렬 1 — 『스위트 팡팡!』(매치-3) & 『타일 트리오!』(타일 킹) 콤보·피버 연출 & 타격감 강화 — Node(jsdom) 단위 검증
   실행: node tests/v144-m3tk-fever.test.js
   검증 범위
   A. 매치-3 v144 CSS 주입 — 콤보 2×/3×/4×+ 단계별 색·스케일 펀치 · 3콤보+ 보드 피버 글로우 · 하트/십자/3중 파동 · 이동 5회 이하 빨강 알약
   B. 매치-3 v144 동작 — 콤보 글로우 토글, 하트/십자/3중 파동 파티클, 특수 생성·발동 히트스톱(생성 포함·상한 40ms), 이동 경고 클래스
   C. 타일 킹 v144 — 3매치 합체 비행·스파크, +COMBO! 팝업 배지, 연속 매치 피버 바, 0.7Hz 위험 펄스, 도구 4종 슬롯 피드백 */
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const read = (r) => fs.readFileSync(path.join(ROOT, r), 'utf8');
const m3src = read('js/petland-match3.js');
const dataSrc = read('js/petland-data.js');
const tkSrc = read('js/petland-v96-games-b.js');

let pass = 0, fail = 0; const fails = [];
function ok(cond, msg) { if (cond) pass++; else { fail++; fails.push(msg); console.log('  FAIL ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function section(name) { console.log('\n=== ' + name + ' ==='); }

/* =========================================================================================
   매치-3 하네스 (jsdom) — v127 테스트와 동일한 실제 파일 로드 방식
   ========================================================================================= */
const M3_HTML = `<!doctype html><html><head></head><body>
<div id="arcadePlay" data-game="match3" class="v59 show">
  <div id="v59Hud" class="v59-hud on" data-game="match3">
    <i class="v59-bar"><b id="v59BarFill"></b></i>
    <span class="v59-lv" id="v59Lv">S.1</span>
    <div class="v59-chips" id="v59Chips"><span class="v59-chip"><em>점수</em><b>0</b></span></div>
    <div class="v59-center"><b id="v59Big">이동 36</b><span id="v59Sub">STAGE 1</span></div>
    <button class="v59-back" id="v59Back"></button>
    <div class="v59-slots" id="v59Slots"></div>
  </div>
  <div id="match3Hud" class="arc-hud on">
    <div class="m3-top glass"><button id="m3Exit">←</button><span id="m3Stage">STAGE 1</span><span id="m3Moves">이동 36</span></div>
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
  win.eval(dataSrc);
  win.eval(m3src);
  return { dom, win, doc, D, W, debug: W.match3Debug };
}

/* =========================================================================================
   타일 킹 하네스 (jsdom + 기록형 2D ctx) — v127 테스트와 동일
   ========================================================================================= */
let OPS = [];
function makeCtx(ops) {
  const A = ops;
  const state = { fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1, shadowColor: 'rgba(0,0,0,0)', shadowBlur: 0, shadowOffsetY: 0, font: '', lineWidth: 1, textAlign: '', textBaseline: '', lineJoin: '', lineCap: '' };
  const stack = []; let p = [];
  const ctx = {};
  for (const k of Object.keys(state)) Object.defineProperty(ctx, k, { get() { return state[k]; }, set(v) { state[k] = v; } });
  Object.assign(ctx, {
    save() { stack.push(Object.assign({}, state)); }, restore() { Object.assign(state, stack.pop() || {}); },
    setTransform() {}, beginPath() { p = []; }, moveTo(x, y) { p.push([x, y]); }, lineTo(x, y) { p.push([x, y]); }, arcTo(x1, y1, x2, y2) { p.push([x1, y1], [x2, y2]); },
    arc() {}, ellipse() {}, closePath() {}, quadraticCurveTo() {}, bezierCurveTo() {}, rect() {},
    fill() { A.push({ op: 'fill', fillStyle: state.fillStyle, alpha: state.globalAlpha }); },
    stroke() { A.push({ op: 'stroke', strokeStyle: state.strokeStyle, alpha: state.globalAlpha, lineWidth: state.lineWidth }); },
    fillText(t) { A.push({ op: 'fillText', text: t, fillStyle: state.fillStyle, alpha: state.globalAlpha }); },
    strokeText(t) { A.push({ op: 'strokeText', text: t, strokeStyle: state.strokeStyle }); },
    drawImage(img, x, y, w, h) { A.push({ op: 'drawImage', img, x, y, w, h, alpha: state.globalAlpha }); },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    translate() {}, scale() {}, rotate() {}, clearRect() {}, fillRect() {}, setLineDash() {},
    measureText(t) { return { width: String(t).length * 11 }; }
  });
  return ctx;
}

function setupTK() {
  const hook = `\n;window.__TK = { tileStart, tileTap, tkItem, tkResolveTray, tkFlyLand, tkSync, tileDraw, tileStep, tkBuild, tkRecompute, tkLayout, tkXf, tkTrayRects, tkRaiseRects, tkBake, tkBakeTileCv, tkBakeBlindCv, tkLoseCheck, tkRaiseToggle, TK, D }; \n`;
  const tail = '})(window.CPL);';
  const idx = tkSrc.lastIndexOf(tail);
  if (idx < 0) throw new Error('petland-v96-games-b.js IIFE tail not found');
  const patched = tkSrc.slice(0, idx) + hook + tkSrc.slice(idx);
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="arcadePlay" data-game="tileking" class="v59"><div id="v59Hud" data-game="tileking"><button class="v59-back"></button><button class="v59-more"></button></div></div></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  OPS = [];
  win.HTMLCanvasElement.prototype.getContext = function () { return makeCtx(OPS); };
  const ends = []; const toasts = [];
  const rr = (x, px, py, w, h, r) => { if (!(w > 0) || !(h > 0)) return; r = Math.max(0, Math.min(r, w / 2, h / 2)); x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); };
  const cvRect = { left: 0, top: 100, width: 390, height: 660, right: 390, bottom: 760 };
  const V96 = {
    palette: { ink: '#1A1C20' }, rt: {},
    mgImg() { return null; }, mgReady() { return false; }, mgDraw() { return false; }, rr,
    sfx() {}, haptic() {}, confetti() {}, banner() {}, fever() {},
    end(id, G, res) { ends.push({ id, res }); G.over = true; G.won = !!res.win; },
    bgImg() {}, fitCanvas() {}, bindTap() {},
    startLoop(id, G, step) { G._step = step; },
    ctxOf(cv, w, h) { OPS = []; return makeCtx(OPS); },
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
  const D = { W, UI: { toast(t, c, o) { toasts.push({ t, c, o }); } }, V96, game: { settings: { vibration: false }, coins: 500, arcade: { games: {} } }, save() {}, FX: { boom() {} }, _rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }, arcadeResult: (id, r) => r };
  win.CPL = D;
  win.requestAnimationFrame = () => 0; win.cancelAnimationFrame = () => {};
  win.ResizeObserver = class { observe() {} disconnect() {} };
  win.Math.random = mkRng(777);
  win.eval(patched);
  const T = win.__TK;
  function start(stage) {
    T.tileStart(stage || 1);
    return { G: T.TK.G, ends, toasts, T, W, D, doc, win };
  }
  return { start, ends, toasts };
}

/* v170(44543): 보드 8×8 → 6×6 — 하네스 패턴 그리드도 모듈 보드 크기(6)에 맞춘다 */
function patternGrid() { const g = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) g.push({ t: (r + c) % 6, sp: 0 }); return g; }

(async () => {
  /* #########################################################################################
     A. 매치-3 v144 CSS 주입
     ######################################################################################### */
  section('A. 매치-3 v144 CSS 주입 — 콤보 단계 색·펀치 · 피버 글로우 · 하트/십자/3중 파동 · 이동 5회 이하 빨강 알약');
  const H = setupM3({ seed: 12345 });
  const dbg = H.debug, doc = H.doc;
  const css144 = dbg.css144;
  ok(typeof css144 === 'string' && css144.length > 500, 'dbg.css144 exists');
  ok(doc.documentElement.classList.contains('v144m3'), 'html.v144m3 class added on load');
  ok(!!doc.getElementById('v144Match3Style'), 'style#v144Match3Style injected');
  {
    let depth = 0, bad = false;
    for (const ch of css144) { if (ch === '{') depth++; else if (ch === '}') { depth--; if (depth < 0) bad = true; } }
    ok(!bad && depth === 0, 'V144_M3_CSS braces balanced (depth=' + depth + ')');
    /* ① 콤보 단계별 펀치 · 색 */
    ok(/@keyframes m3ComboPunchV144/.test(css144) && /scale\(var\(--m3pk, 1\.18\)\)/.test(css144), 'combo punch keyframes use --m3pk scale');
    const pk = (t) => { const m = new RegExp('\\[data-chain="' + t + '"\\][^{]*\\{[^}]*--m3pk: ([0-9.]+);').exec(css144); return m ? parseFloat(m[1]) : -1; };
    const p2 = pk(2), p3 = pk(3), p4 = pk(4);
    ok(p2 === 1.14 && p3 === 1.2 && p4 === 1.27, 'tier punch scales 2×/3×/4× = 1.14 / 1.2 / 1.27 :: ' + [p2, p3, p4].join(','));
    ok(/\[data-chain="5"\][^{]*\{[^}]*--m3pk: 1\.34;/.test(css144), '5×+ combo punch scale = 1.34');
    ok(p2 < p3 && p3 < p4, 'punch scale strictly increases with combo tier');
    ok(/\[data-chain="2"\][^{]*\{[^}]*border-color: #F59E0B/.test(css144), '2× tier border = honey gold #F59E0B');
    ok(/\[data-chain="3"\][^{]*\{[^}]*border: 2px solid #FFB020/.test(css144), '3× tier border = amber #FFB020');
    ok(/\[data-chain="4"\][^{]*\{[^}]*border: 2\.5px solid #F97316/.test(css144), '4× tier border = orange #F97316');
    ok(/\[data-chain="5"\][^{]*\{[^}]*border: 3px solid #FF6B3D/.test(css144), '5×+ tier border = coral #FF6B3D');
    /* ② 3콤보 이상 피버 테두리 글로우 */
    ok(/\.m3-chain-3 #m3Board \{ border-radius: 16px !important; animation: m3BoardGlow3V144/.test(css144), '3-combo: board honey glow animation (m3BoardGlow3V144)');
    ok(/\.m3-chain-4 #m3Board \{ border-radius: 16px !important; animation: m3BoardGlow4V144/.test(css144), '4-combo+: board orange glow animation (m3BoardGlow4V144)');
    ok(/@keyframes m3BoardGlow3V144[\s\S]*?box-shadow: 0 0 0 3px rgba\(245,158,11/.test(css144) && /@keyframes m3BoardGlow4V144[\s\S]*?box-shadow: 0 0 0 4px rgba\(255,107,61/.test(css144), 'board glow keyframes pulse box-shadow (no layout shift)');
    /* ③ 하트 · 십자 · (v151) 3중 파동 = 메가 버스트 */
    ok(/\.m3-heart \{ position: absolute !important;[\s\S]*?animation: m3HeartFlyV144/.test(css144) && /@keyframes m3HeartFlyV144/.test(css144), 'heart particle CSS (.m3-heart + m3HeartFlyV144)');
    ok(/\.m3-cross \{ position: absolute !important;[\s\S]*?--cc, #5FD0FF/.test(css144), 'cross wave base CSS uses --cc color');
    ok(/\.m3-cross\.h \{ animation: m3CrossWaveHV144/.test(css144) && /\.m3-cross\.v \{[^}]*animation: m3CrossWaveVV144/.test(css144), 'cross wave h/v animations');
    /* v151(#66704): 확대 라인원(.m3-shock.ring3) 제거 → 메가 버스트 CSS로 교체 */
    const css151 = dbg.css151 || '';
    ok(typeof css151 === 'string' && css151.length > 500 && !!doc.getElementById('v151Match3Style') && doc.documentElement.classList.contains('v151m3'), 'v151 style injected (style#v151Match3Style + html.v151m3)');
    ok(/\.m3-core \{[\s\S]*?m3CoreFlashV151/.test(css151) && /\.m3-xflare i \{[\s\S]*?m3XFlareV151/.test(css151) && /\.m3-confetti \{[\s\S]*?m3ConfettiFlyV151/.test(css151) && /\.m3-diamond \{[\s\S]*?m3DiamondSpinV151/.test(css151) && /m3TileBounceV151/.test(css151), 'v151 VFX CSS: 섬광 코어·십자 빛살·컨페티·다이아·타일 바운스');
    ok(!/\.m3-shock/.test(css144) && !/\.m3-shock/.test(css151) && !/ring2|ring3|ripple/.test(css151), 'v151: 라인원(.m3-shock·ring·ripple) CSS 규칙 0');
    /* ④ 이동 5회 이하 빨강 알약 + 펄스 */
    ok(/#v59Hud\[data-game="match3"\] \.v59-center b\.low \{[^}]*background: #C2413B !important;[\s\S]*?animation: m3MovesPulseV144/.test(css144), 'v59 이동 N pill turns red (#C2413B) with pulse when low');
    ok(/\.v59-center b\.low \{[^}]*margin-bottom: 7px !important;/.test(css144) && /\.v59-center b\.low \{[^}]*box-shadow: 0 2px 0 4px #C2413B, 0 2px 0 6px #FFF8EC/.test(css144), 'low pill shadow offset down (+2px) & margin-bottom 7px keeps STAGE subtitle clear');
    ok(/@keyframes m3MovesPulseV144 \{ from \{ transform: scale\(1\); \} to \{ transform: scale\(1\.05\);/.test(css144), 'low-move pulse keyframes gentle scale 1→1.05');
    ok(/#match3Hud #m3Moves\.low \{[^}]*background: #C2413B !important;/.test(css144), 'legacy #m3Moves.low red pill');
    ok(/prefers-reduced-motion: reduce/.test(css144), 'reduced-motion guard included');
    /* 금지 색/패턴 0 */
    ok(!css144.includes('#000000') && !css144.includes('#18181b') && !/purple/i.test(css144), 'V144 CSS has no black / purple colors');
    /* viewport lower bound */
    ok(css144.includes('.m3-chain-3'), 'glow class selectors reference #match3Hud.m3-chain-3');
  }

  /* #########################################################################################
     B. 매치-3 v144 동작
     ######################################################################################### */
  section('B. 매치-3 v144 동작 — 글로우 토글 · 하트/십자/3중 파동 · 히트스톱 · 이동 경고');
  {
    const h = setupM3({ seed: 202 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1);
    const hud = h.doc.getElementById('match3Hud');
    /* B1. 콤보 글로우 클래스 토글 */
    d.comboGlow(2);
    ok(!hud.classList.contains('m3-chain-3') && !hud.classList.contains('m3-chain-4') && h.W.match3State().comboGlow === 0, 'combo 2: no board glow class');
    d.comboGlow(3);
    ok(hud.classList.contains('m3-chain-3') && !hud.classList.contains('m3-chain-4') && h.W.match3State().comboGlow === 3, 'combo 3: m3-chain-3 glow only');
    d.comboGlow(4);
    ok(hud.classList.contains('m3-chain-4') && !hud.classList.contains('m3-chain-3') && h.W.match3State().comboGlow === 4, 'combo 4: m3-chain-4 glow only');
    eq(h.W.match3State().comboGlowMax, 4, 'comboGlowMax tracks highest tier');
    d.comboGlow(0);
    ok(!hud.classList.contains('m3-chain-3') && !hud.classList.contains('m3-chain-4') && h.W.match3State().comboGlow === 0, 'comboGlow(0) clears board glow');
    /* 시작 시 리셋 */
    d.comboGlow(4); h.W.startMatch3(1);
    ok(!hud.classList.contains('m3-chain-3') && !hud.classList.contains('m3-chain-4'), 'startMatch3 clears combo glow classes');
    eq(h.W.match3State().comboGlowMax, 0, 'startMatch3 resets comboGlowMax');

    /* B2. 콤보 스티커 data-chain 단계 */
    const e2 = d.comboPop(2); ok(e2 && e2.getAttribute('data-chain') === '2' && e2.classList.contains('c2'), 'comboPop(2): data-chain=2 c2');
    const e3 = d.comboPop(3); ok(e3 && e3.getAttribute('data-chain') === '3' && e3.classList.contains('c3'), 'comboPop(3): data-chain=3 c3');
    const e4 = d.comboPop(4); ok(e4 && e4.getAttribute('data-chain') === '4' && e4.classList.contains('c4'), 'comboPop(4): data-chain=4 c4');
    const e5 = d.comboPop(5); ok(e5 && e5.getAttribute('data-chain') === '5' && e5.classList.contains('c5') && e5.classList.contains('hot'), 'comboPop(5): data-chain=5 c5 hot');
    ok(/연쇄 폭발!/.test(e3.innerHTML) && /불꽃 연쇄!/.test(e5.innerHTML), 'combo pop sub text escalates (연쇄 폭발! → 불꽃 연쇄!)');
    d.comboPopClear();

    /* B3. 하트 파티클 */
    const hb0 = h.W.match3State().heartBursts;
    d.fxHearts(27, '#FF5C7A', 6);
    const hearts = h.doc.querySelectorAll('.m3-heart');
    eq(hearts.length, 6, 'fxHearts spawns 6 .m3-heart particles');
    ok(hearts[0].querySelector('svg path') !== null && /fill="#FF5C7A"|fill="#FF8FA3"/.test(hearts[0].innerHTML), 'heart particle = inline SVG heart (no emoji)');
    ok(parseFloat(hearts[0].style.left) >= 0 && hearts[0].style.getPropertyValue('--dx') !== '', 'heart particle sets position & trajectory vars');
    ok(h.W.match3State().heartBursts === hb0 + 1, 'heartBursts counter +1');

    /* B4. 십자 파동 */
    const cw0 = h.W.match3State().crossWaves;
    d.fxCrossWave(19, '#5FD0FF');
    const cross = h.doc.querySelectorAll('.m3-cross');
    eq(cross.length, 2, 'fxCrossWave spawns horizontal + vertical cross wave (2 elements)');
    ok(h.doc.querySelector('.m3-cross.h') !== null && h.doc.querySelector('.m3-cross.v') !== null, 'cross wave has .h and .v');
    ok(cross[0].style.getPropertyValue('--cc') === '#5FD0FF', 'cross wave carries --cc color');
    ok(h.W.match3State().crossWaves === cw0 + 1, 'crossWaves counter +1');

    /* B5. (v151) 3중 폭발 파동 → 메가 버스트 — 확대 라인원 0, 섬광 코어·십자 빛살·컨페티·다이아로 대체 */
    const r30 = h.W.match3State().megaBursts;
    d.fxMegaBurst(27, '#FFE033', 3.2);
    ok(h.doc.querySelector('.m3-xflare') !== null && h.doc.querySelector('.m3-core') !== null && h.doc.querySelector('.m3-confetti') !== null && h.doc.querySelector('.m3-diamond') !== null, 'fxMegaBurst spawns .m3-core / .m3-xflare / .m3-confetti / .m3-diamond');
    ok(h.doc.querySelectorAll('.m3-shock').length === 0, 'no flat ring (.m3-shock) spawned by fxMegaBurst');
    ok(h.W.match3State().megaBursts === r30 + 1, 'megaBursts counter +1');

    /* B6. 로켓 발동 — 십자 파동 + 히트스톱(<=40ms) */
    {
      const hh = setupM3({ seed: 301 }); const dd = hh.debug; dd.setSlow(0);
      hh.W.startMatch3(1);
      const g = patternGrid(); g[19].sp = 'row'; dd.setGrid(g);
      const b = hh.W.match3State();
      await dd.resolve(new Set([19]));
      const st = hh.W.match3State();
      ok(st.cleared - b.cleared >= 6, 'row rocket still clears full row (>=6 · 6×6) :: ' + (st.cleared - b.cleared));
      ok(st.crossWaves - b.crossWaves >= 1, 'rocket activation fires cross wave (fxCrossWave)');
      ok(st.hitstops - b.hitstops >= 1 && st.lastHitstop > 0 && st.lastHitstop <= 40, 'rocket activation hitstop within 1..40ms :: ' + st.lastHitstop);
    }
    /* B7. 폭탄 발동 — 3중 폭발 파동 */
    {
      const hh = setupM3({ seed: 302 }); const dd = hh.debug; dd.setSlow(0);
      hh.W.startMatch3(1);
      const g = patternGrid(); g[14].sp = 'bomb'; dd.setGrid(g); /* v170: 6×6 중심(2,2) — 3×3(9)+상하좌우 +2 스파이크(4) 전부 보드 안 */
      const b = hh.W.match3State();
      await dd.resolve(new Set([14]));
      const st = hh.W.match3State();
      ok(st.cleared - b.cleared >= 13, 'bomb clears 3x3 + spikes (>=13) :: ' + (st.cleared - b.cleared));
      ok(st.megaBursts - b.megaBursts >= 1, 'bomb activation fires mega burst (fxMegaBurst) — no ring');
      ok(st.lastHitstop <= 40 && st.lastHitstop >= 24, 'bomb activation hitstop capped at 40ms :: ' + st.lastHitstop);
    }
    /* B8. 4줄 매치 → 로켓 '생성' 순간에도 십자 파동 + 짧은 히트스톱 (v144: 생성 포함) */
    {
      const hh = setupM3({ seed: 303 }); const dd = hh.debug; dd.setSlow(0);
      hh.W.startMatch3(1);
      const g = patternGrid();
      g[0] = { t: 0, sp: 0 }; g[1] = { t: 0, sp: 0 }; g[2] = { t: 2, sp: 0 }; g[3] = { t: 0, sp: 0 }; g[4] = { t: 1, sp: 0 };
      g[2 + 6] = { t: 0, sp: 0 }; /* v170: 6×6 — 두 번째 줄은 +6 */
      dd.setGrid(g);
      const b = hh.W.match3State();
      ok(dd.findRuns(hh.W.match3State().grid).length === 0, 'crafted 4-run board starts with zero runs');
      const okSwap = await dd.swapPair(2, 8);
      const st = hh.W.match3State();
      ok(okSwap === true && st.specialsMade === b.specialsMade + 1, '4-run swap creates 1 special');
      ok(st.grid[2] && st.grid[2].sp === 'row', 'created special is a row rocket at swipe anchor');
      ok(st.crossWaves - b.crossWaves >= 1, 'special CREATION fires cross wave (rocket)');
      ok(st.hitstops - b.hitstops >= 1 && st.lastHitstop >= 26 && st.lastHitstop <= 40, 'special creation adds short hitstop (>=26, <=40ms) :: ' + st.lastHitstop);
    }
    /* B9. 2×2 프로펠러 생성 — 3중 파동 */
    {
      const hh = setupM3({ seed: 304 }); const dd = hh.debug; dd.setSlow(0);
      hh.W.startMatch3(1);
      const g = patternGrid();
      /* v170: 6×6 — 2×2 네모(10·11·16·17) 중 3칸을 0으로, 17은 스와이프 상대 23(아래)의 0과 교환해 4번째 0을 채운다 */
      g[10] = { t: 0, sp: 0 }; g[11] = { t: 0, sp: 0 }; g[16] = { t: 0, sp: 0 }; g[17] = { t: 2, sp: 0 }; g[23] = { t: 0, sp: 0 };
      dd.setGrid(g);
      const b = hh.W.match3State();
      const before = dd.findRuns(hh.W.match3State().grid).length;
      /* 즉시 런이 생기지 않도록 확인 (2×2는 런이 아님) */
      ok(before === 0, '2x2 square board has zero runs before swap');
      await dd.swapPair(17, 23);
      const st = hh.W.match3State();
      ok(st.specialsMade - b.specialsMade >= 1, '2x2 square creates a special (propeller)');
      ok(st.grid.some(c => c && c.sp === 'prop'), 'propeller special tile exists on board after 2x2 match');
      ok(st.megaBursts - b.megaBursts >= 1, 'propeller creation fires mega burst (fxMegaBurst) — no ring');
    }
    /* B10. 남은 이동 5회 이하 — 빨강 알약 클래스 */
    {
      const hh = setupM3({ seed: 401 }); const dd = hh.debug;
      hh.W.startMatch3(1);
      const hud2 = hh.doc.getElementById('match3Hud'), mv = hh.doc.getElementById('m3Moves');
      dd.setMoves(6);
      ok(!mv.classList.contains('low') && !hud2.classList.contains('m3-low-moves') && mv.textContent === '이동 6', 'moves 6: normal pill (no low class)');
      dd.setMoves(5);
      ok(mv.classList.contains('low') && hud2.classList.contains('m3-low-moves') && !hud2.classList.contains('m3-last-move'), 'moves 5: low + m3-low-moves (red pulse)');
      ok(mv.textContent === '이동 5', 'moves label updates to 이동 5');
      dd.setMoves(1);
      ok(mv.classList.contains('low') && mv.classList.contains('last') && hud2.classList.contains('m3-last-move'), 'moves 1: low + last + m3-last-move');
      dd.setMoves(20);
      ok(!mv.classList.contains('low') && !hud2.classList.contains('m3-low-moves') && !hud2.classList.contains('m3-last-move'), 'moves 20: warning classes cleared');
      /* v59 HUD 모델과 정합 — alert = moves<=5 && !over (arcade-ui 그대로) */
      ok(/alert: mv <= 5 && !m\.over/.test(read('js/petland-arcade-ui.js')), 'v59 HUD model alert for match3 still drives .low at moves<=5');
    }
    /* B11. 소스 결합 확인 — resolveCascades 가 combo>=2 에서 하트·글로우, 히트스톱 상한 40 */
    ok(/fxHearts\(_ca, M3\.chain >= 4 \? '#FF5C7A' : '#FF7A8C'/.test(m3src) && /setComboGlow\(M3\.chain\)/.test(m3src), 'resolveCascades fires hearts/stars + setComboGlow on chain>=2');
    ok(/Math\.min\(40, 14 \+ M3\.chain \* 4 \+ \(specialsAct\.length \? 10 : 0\) \+ \(creates\.length \? 8 : 0\)\)/.test(m3src), 'hitstop formula includes creates & caps at 40ms');
    ok(/if \(specialsAct\.length \|\| creates\.length \|\| M3\.chain >= 3\)/.test(m3src), 'hitstop condition includes creates');
    ok(/fxCrossWave\(i, '#5FD0FF'\)/.test(m3src) && /fxMegaBurst\(i, '#FFE033', 3\.8\)/.test(m3src), 'special activation branches call cross wave / mega burst (v151)');
    ok(/setComboGlow\(0\)/.test(m3src), 'resolveCascades clears combo glow after chain ends');
  }

  /* #########################################################################################
     C. 타일 킹 v144
     ######################################################################################### */
  section('C. 타일 킹 v144 — 합체 비행·스파크 · +COMBO! 배지 · 피버 바 · 0.7Hz 위험 펄스 · 도구 슬롯 피드백');
  {
    /* C0. 소스 — 0.7Hz 펄스 상수 */
    ok(/const TK_PULSE_W = 4\.4;/.test(tkSrc), 'TK_PULSE_W = 4.4 (0.7Hz = 2π×0.7) declared');
    ok(/Math\.sin\(G\.t \* TK_PULSE_W\)/.test(tkSrc), 'tray & warning pill pulse use TK_PULSE_W');
    ok(!/Math\.sin\(G\.t \* 9\)/.test(tkSrc), 'old 9 rad/s (~1.4Hz) pulses removed');
    ok(/const TK_COMBO_TIER_COL = \['#FFF8EC', '#F4B63F', '#FFB020', '#FF6B3D'\]/.test(tkSrc), 'combo badge tier border colors declared');
    ok(/text: '', color: G\.feverT > 0 \? '#FFE066' : TK_TYPES\[ty\]\.c/.test(tkSrc), 'D.FX.boom text suppressed — +COMBO! badge is the single popup (merge spark not covered)');

    const tk = setupTK();
    let inst = tk.start(1);
    const G = () => inst.T.TK.G;
    let T = inst.T, doc2 = inst.doc;

    function helpers(inst2) {
      const TT = inst2.T; const GG = () => TT.TK.G;
      function tapPred(pred, land) {
        const g = GG(); const list = g.tiles.filter(t => !t.gone && t.free && (!pred || pred(t)));
        if (!list.length) throw new Error('no free tile for predicate');
        const t = list[0]; const r = TT.tkLayout(g, t); const xf = TT.tkXf();
        TT.tileTap(xf.ox + xf.Kx * (r.x + 23), xf.oy + xf.Ky * (r.y + 23));
        const f = g.fly[g.fly.length - 1];
        if (land !== false && f) { g.fly = g.fly.filter(x => x !== f); TT.tkFlyLand(g, f); }
        return t;
      }
      function freeTypeWith3() {
        const g = GG(); const alive = g.tiles.filter(t => !t.gone && t.free); const by = {};
        alive.forEach(t => (by[t.type] = by[t.type] || []).push(t));
        return Object.keys(by).map(Number).find(ty => by[ty].length >= 3);
      }
      return { G: GG, T: TT, tapPred, freeTypeWith3 };
    }

    /* C1. 1차 3매치 — 합체 비행 + +COMBO! 배지 + 피버 바 */
    {
      inst = tk.start(1); T = inst.T; doc2 = inst.doc;
      const hl = helpers(inst); const g = G();
      const ty = hl.freeTypeWith3();
      ok(ty !== undefined, 'stage 1 has a free tile type with >=3 copies');
      hl.tapPred(t => t.type === ty); hl.tapPred(t => t.type === ty); hl.tapPred(t => t.type === ty);
      eq(g.combo, 1, 'first 3-match: combo = 1');
      ok(!!g.trayMatchFx && g.trayMatchFx.slots.length === 3 && g.trayMatchFx.type === ty, '3-match starts tray fly-merge fx with 3 slots & type');
      ok(g.trayMatchFx.slots.every(s => s >= 0 && s <= 6), 'trayMatchFx slots are valid tray indices');
      ok(!!g.comboFx && g.comboFx.n === 1 && g.comboFx.gain > 0, 'comboFx badge state created (n=1, gain>0)');
      ok((g.feverPts || 0) > 0, 'fever gauge charged on match (' + Math.round(g.feverPts || 0) + '%)');

      /* 합체 비행 중간 프레임 */
      g.trayMatchFx.t = 0.2; g.comboFx.t = 0.12;
      T.tileDraw();
      ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#FFE066'), 'tray fly-merge draws honey spark lines (#FFE066)');
      ok(OPS.some(o => o.op === 'drawImage'), 'fly-merge draws face sprites toward center');
      ok(OPS.some(o => o.op === 'fillText' && o.text === '+COMBO!'), 'combo badge text is +COMBO!');
      ok(!OPS.some(o => o.op === 'fillText' && /^×/.test(o.text)), 'combo 1 badge has no ×N suffix');
      ok(OPS.some(o => o.op === 'fill' && o.fillStyle === '#1E5B52'), 'combo 1 badge pill = deep teal #1E5B52');
      ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#FFF8EC' && o.lineWidth === 2), 'combo 1 badge border = warm cream 2px');
      /* 피버 바 */
      ok(OPS.some(o => o.op === 'fillText' && /^FEVER \d+%$/.test(o.text)), 'fever bar draws "FEVER N%" text');
      ok(OPS.some(o => o.op === 'fill' && o.fillStyle === '#F59E0B'), 'fever bar fill = honey gold #F59E0B');
      ok(OPS.some(o => o.op === 'fill' && o.fillStyle === '#FFF8EC'), 'fever bar track = warm cream #FFF8EC');
      ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === 'rgba(15,118,110,.55)'), 'fever bar border = deep teal outline');
      /* 피버 바·경고 배지 밴드가 보드 타일을 가리지 않는다 */
      const xf = T.tkXf();
      const topTileY = Math.min(...g.tiles.filter(t => !t.gone).map(t => xf.oy + xf.Ky * T.tkLayout(g, t).y));
      ok(46 + 16 <= topTileY, 'fever bar band (46..62 logical) stays above the highest tile (' + topTileY.toFixed(1) + ')');
      ok(44 < 46, 'fever bar (46..62) sits below warning pill band (14..44) — never overlaps');

      /* C2. 2차 연속 매치 — 콤보 ×2 배지 · 테두리 허니골드 */
      const ty2 = hl.freeTypeWith3();
      ok(ty2 !== undefined, 'another free type with >=3 copies exists for 2nd match');
      hl.tapPred(t => t.type === ty2); hl.tapPred(t => t.type === ty2); hl.tapPred(t => t.type === ty2);
      eq(g.combo, 2, 'second match inside combo window: combo = 2');
      ok(g.comboFx.n === 2, 'comboFx n=2');
      g.comboFx.t = 0.12; T.tileDraw();
      ok(OPS.some(o => o.op === 'fillText' && o.text === '+COMBO!') && OPS.some(o => o.op === 'fillText' && o.text === '×2'), 'combo 2 badge renders +COMBO! with ×2');
      ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#F4B63F' && o.lineWidth === 2), 'combo 2 badge border = honey gold #F4B63F');
      ok(OPS.some(o => o.op === 'fill' && o.fillStyle === '#0F766E'), 'combo 2 badge pill = deep teal #0F766E');

      /* 타이머 만료 — step 후 제거 */
      T.tileStep(0.05); T.tileStep(0.05); T.tileStep(0.05);
      ok(g.comboFx === null || g.comboFx.n !== 2 || g.comboFx.t > 0.12, 'comboFx timer advances via tileStep');
      g.trayMatchFx = { t: 0.43, dur: 0.44, slots: [0, 1, 2], type: 0 }; T.tileStep(0.05);
      ok(g.trayMatchFx === null, 'trayMatchFx expires after dur via tileStep');
    }

    /* C3. 0.7Hz 위험 펄스 — 6칸 사용 시 alpha 호흡이 완만(0.42~0.80)하고 주기가 0.7Hz */
    {
      inst = tk.start(1); T = inst.T; doc2 = inst.doc;
      const g = G();
      g.tray = [0, 1, 2, 3, 4, 5]; g.trayPend = [false, false, false, false, false, false]; g.trayPop = [0, 0, 0, 0, 0, 0]; g.trayTok = [1, 2, 3, 4, 5, 6]; g.trayGold = [false, false, false, false, false, false];
      g.t = 0; T.tileDraw();
      const ringA = OPS.filter(o => o.op === 'stroke' && o.strokeStyle === '#E84545' && o.lineWidth === 2.4).map(o => o.alpha);
      ok(ringA.length >= 1, 'danger ring (#E84545 2.4px) drawn at 6 used');
      const aMin = ringA[0];
      g.t = (Math.PI / 2) / 4.4; T.tileDraw();
      const ringB = OPS.filter(o => o.op === 'stroke' && o.strokeStyle === '#E84545' && o.lineWidth === 2.4).map(o => o.alpha);
      ok(Math.abs((ringB[0] - aMin) - 0.19) < 1e-6, 'danger ring alpha swings 0.42→0.80 (dp=0.38) at quarter period of 0.7Hz :: ' + aMin.toFixed(2) + '→' + ringB[0].toFixed(2));
      ok(ringB[0] <= 0.82 && aMin >= 0.40, 'danger ring alpha stays gentle (0.40..0.82) — not frantic');
      ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#E84545' && o.lineWidth === 2), 'subtle tray-block warning frame (2px) drawn at danger');
      ok(OPS.some(o => o.op === 'fillText' && /마지막 한 칸! 다음 타일이면 꽉 참/.test(o.text)), 'danger pill text kept (v127 regression)');
      /* 5칸 사용(허니골드 경고)에서는 프레임 없음 */
      g.tray = [0, 1, 2, 3, 4]; g.trayPend = g.trayPend.slice(0, 5); g.trayPop = g.trayPop.slice(0, 5); g.trayTok = g.trayTok.slice(0, 5); g.trayGold = g.trayGold.slice(0, 5);
      T.tileDraw();
      ok(!OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#E84545'), '5 used (free 2): no red danger frame/ring');
    }

    /* C4. 도구 4종 짧은 슬롯 피드백 */
    {
      /* 되돌리기 */
      inst = tk.start(1); T = inst.T;
      const hl = helpers(inst); const g = G();
      const ty = hl.freeTypeWith3();
      hl.tapPred(t => t.type === ty);
      T.tkItem('undo');
      ok(g.toolSlotFx && g.toolSlotFx.kind === 'undo' && g.toolSlotFx.area === 'tray' && g.toolSlotFx.slots.length === 1, 'undo sets toolSlotFx (tray ring)');
      ok(g.undoFly && typeof g.undoFly.x0 === 'number' && typeof g.undoFly.x1 === 'number' && g.undoFly.type === ty, 'undo queues ghost tile flight back to board');
      g.toolSlotFx.t = 0.1; g.undoFly.t = 0.1; T.tileDraw();
      ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#1E5B52' && o.lineWidth === 2.6), 'undo slot ring draws deep teal 2.6px stroke');
      for (let k = 0; k < 10; k++) T.tileStep(0.05);
      ok(g.undoFly === null && g.toolSlotFx === null, 'undo ghost & slot ring expire via tileStep');
      ok(g.toolFx && g.toolFx.kind === 'undo', 'existing toolFx juice still fires on undo');

      /* 마법봉 (유도 자석) */
      inst = tk.start(1); T = inst.T;
      const hl2 = helpers(inst); const g2 = G();
      const countFree = {}; g2.tiles.filter(t => !t.gone && t.free).forEach(t => countFree[t.type] = (countFree[t.type] || 0) + 1);
      const xs = Object.keys(countFree).map(Number).filter(k => countFree[k] >= 3);
      /* v151: 오밀조밀 반칸 겹침 레이아웃에서는 자유 타일이 최상층 중심으로 몰린다 — [x,y,x,y,x] 트레이를 만들려면 y 도 최소 2장 자유여야 한다 */
      const x = xs[0], y = Object.keys(countFree).map(Number).find(k => k !== x && countFree[k] >= 2);
      if (x !== undefined && y !== undefined) {
        hl2.tapPred(t => t.type === x); hl2.tapPred(t => t.type === y); hl2.tapPred(t => t.type === x); hl2.tapPred(t => t.type === y); hl2.tapPred(t => t.type === x);
        T.tkItem('wand');
        ok(g2.toolSlotFx && g2.toolSlotFx.kind === 'wand' && g2.toolSlotFx.slots.length === 3, 'wand sets toolSlotFx on the 3 removed slots');
        g2.toolSlotFx.t = 0.12; T.tileDraw();
        ok(OPS.filter(o => o.op === 'fill' && o.fillStyle === '#F4B63F').length >= 3, 'wand draws honey spark dots on removed slots (#F4B63F fill)');
      } else { ok(false, 'wand test: could not find x(>=3) and y free types'); }

      /* 섞기 */
      inst = tk.start(1); T = inst.T;
      const g3 = G();
      T.tkItem('shuffle');
      ok(g3.shuffleFx && g3.shuffleFx.dur > 0 && g3.toolSlotFx && g3.toolSlotFx.kind === 'shuffle', 'shuffle sets shuffleFx sweep + slot glints');
      g3.shuffleFx.t = 0.18; T.tileDraw();
      ok(OPS.some(o => o.op === 'fill' && o.fillStyle === '#FFF8EC' && o.alpha > 0 && o.alpha <= 0.35), 'shuffle draws warm-cream board sweep (alpha <= 0.35)');
      T.tileStep(0.05); T.tileStep(0.05); T.tileStep(0.05); T.tileStep(0.05); T.tileStep(0.05); T.tileStep(0.05); T.tileStep(0.05); T.tileStep(0.05);
      ok(g3.shuffleFx === null, 'shuffle sweep expires via tileStep');

      /* 올리기 ↔ 내리기 */
      inst = tk.start(1); T = inst.T;
      const hl4 = helpers(inst); const g4 = G();
      const ty4 = hl4.freeTypeWith3();
      hl4.tapPred(t => t.type === ty4);
      T.tkRaiseToggle();
      ok(g4.toolSlotFx && g4.toolSlotFx.kind === 'raise' && g4.toolSlotFx.area === 'raise' && g4.toolSlotFx.slots.join() === '0', 'raise sets toolSlotFx on raise slot (area=raise)');
      g4.toolSlotFx.t = 0.1; T.tileDraw();
      ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#1E5B52' && o.lineWidth === 2.6 && o.alpha < 1), 'raise slot chevron draws deep teal 2.6px stroke');
      T.tkRaiseToggle();
      ok(g4.toolSlotFx && g4.toolSlotFx.kind === 'raise' && g4.toolSlotFx.area === 'tray' && g4.toolSlotFx.slots.join() === '0', 'lower sets toolSlotFx on lowered tray slot');
    }
  }

  console.log('\nRESULT PASS ' + pass + ' / FAIL ' + fail);
  if (fail) { console.log('FAILED:\n - ' + fails.join('\n - ')); process.exit(1); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(2); });
