/* v127 오락실 매치-3 · 펫 타일 킹 최종 손맛·시각 마감 — Node(jsdom) 단위 검증 (브라우저/Chromium 미사용)
   실행: node tests/v127-m3tk-polish.test.js
   검증 범위
   A. 매치-3 v127 CSS 주입 — 애니팡식 탄성 팝(생성·발동), 색 대비, 1톤(#FFF8EC·#0F766E·#F59E0B), 검정/네온보라 0
   B. 매치-3 특수 블록(로켓·폭탄·무지개) 발동·합체·4줄 생성 + 연쇄 + 별 파티클 + 콤보 텍스트 비겹침(레인·토스트 배타)
   C. 매치-3 초반 1~3판 밸런스 봇 시뮬(초보·보통·숙련) — 클리어율·이동 소모율
   D. 펫 타일 킹 — 1회성 팁 토스트 제거, 부스터 3종(되돌리기·마법봉·섞기) 동작·카운트·예외 방어
   E. 펫 타일 킹 — 7칸 트레이 경고(5·6칸 사용) 시각 표시 + 7칸 오버플로 패배 판정 회귀 */
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = require('path').resolve(__dirname, '..');
const read = (r) => fs.readFileSync(path.join(ROOT, r), 'utf8');
const m3src = read('js/petland-match3.js');
const dataSrc = read('js/petland-data.js');
let tkSrc = read('js/petland-v96-games-b.js');

let pass = 0, fail = 0; const fails = [];
function ok(cond, msg) { if (cond) pass++; else { fail++; fails.push(msg); console.log('  FAIL ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function section(name) { console.log('\n=== ' + name + ' ==='); }

/* =========================================================================================
   매치-3 하네스 (jsdom) — 실제 js/petland-match3.js + js/petland-data.js(기본 stage/board)
   ========================================================================================= */
const M3_HTML = `<!doctype html><html><head></head><body>
<div id="arcadePlay" data-game="match3" class="v59 show">
  <div id="v59Hud" class="v59-hud on" data-game="match3">
    <i class="v59-bar"><b id="v59BarFill"></b></i>
    <span class="v59-lv" id="v59Lv">S.1</span>
    <div class="v59-chips" id="v59Chips"><span class="v59-chip"><em>점수</em><b>6060</b></span><span class="v59-chip"><em>피버</em><b>×2</b></span></div>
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

/* =========================================================================================
   타일 킹 하네스 (jsdom + 기록형 2D ctx) — 실제 js/petland-v96-games-b.js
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
  const hook = `\n;window.__TK = { tileStart, tileTap, tkItem, tkResolveTray, tkFlyLand, tkSync, tileDraw, tileStep, tkBuild, tkRecompute, tkLayout, tkXf, tkTrayRects, tkRaiseRects, tkBake, tkBakeTileCv, tkBakeBlindCv, tkLoseCheck, tkRaiseToggle, TK, D };\n`;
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

/* #########################################################################################
   A. 매치-3 v127 CSS 주입 · 팝/대비/1톤
   ######################################################################################### */
section('A. 매치-3 v127 CSS 주입 · 애니팡식 탄성 팝 · 색 대비 · 1톤');
const H = setupM3({ seed: 12345 });
const dbg = H.debug, doc = H.doc;
const css127 = dbg.css127, css117 = dbg.css117;
ok(doc.documentElement.classList.contains('v127m3'), 'html.v127m3 class added on load');
ok(!!doc.getElementById('v127Match3Style'), 'style#v127Match3Style injected');
{
  let depth = 0, bad = false;
  for (const ch of css127) { if (ch === '{') depth++; else if (ch === '}') { depth--; if (depth < 0) bad = true; } }
  ok(!bad && depth === 0, 'V127_M3_CSS braces balanced (depth=' + depth + ')');
  ok(/\.m3-tile\.pop\s*\{[^}]*animation:\s*m3PopElasticV127 \.19s/.test(css127), 'tile.pop uses elastic v127 animation (.19s)');
  ok(/@keyframes m3PopElasticV127[\s\S]*?34% \{ transform: scale\(1\.32\) rotate\(5deg\)/.test(css127) && /60% \{ transform: scale\(\.86\)/.test(css127) && /100% \{ transform: scale\(\.12\)/.test(css127), 'elastic pop keyframes: swell 1.32 → squash .86 → burst .12 (Anipang style)');
  ok(/\.m3-tile\.pop\.blast\s*\{[^}]*animation:\s*m3PopBlastV127/.test(css127) && /@keyframes m3PopBlastV127[\s\S]*?32% \{ transform: scale\(1\.34\)[\s\S]*?100% \{ transform: scale\(\.1\)/.test(css127), 'pop.blast special activation: elastic blast then pop (no abrupt vanish)');
  ok(/\.m3-tile\s*\{ filter: drop-shadow\(0 0 1px #FFF8EC\)/.test(css127), 'regular tiles get warm-cream rim contrast');
  ok(/:is\(\.sp-row,\.sp-col,\.sp-bomb,\.sp-rainbow,\.sp-prop\)\s*\{ filter: drop-shadow\(0 0 2px #FFF8EC\) drop-shadow\(0 0 7px #F59E0B\)/.test(css127), 'special tiles get cream rim + honey-gold glow (#F59E0B)');
  ok(/\.m3-combo-pop\s*\{[^}]*background: #0F766E !important; background-image: linear-gradient\(180deg, #12897F/.test(css127) && /\.m3-combo-pop\s*\{[^}]*border: 2px solid #F59E0B !important/.test(css127), 'combo sticker: deep teal pill + honey-gold border');
  ok(/\.m3-combo-pop \.m3-cp-main\s*\{[^}]*color: #FFF8EC !important/.test(css127) && /\.m3-combo-pop \.m3-cp-main i\s*\{[^}]*color: #FFCE5C/.test(css127), 'combo text: warm-cream main + gold ×');
  ok(/\.m3-combo-pop\s*\{[^}]*max-width: calc\(100% - 16px\) !important; overflow: hidden/.test(css127), 'combo sticker clamped to lane width (no overflow overlap)');
  ok(/#m3Actions #m3HintBtn[^{]*\{[^}]*background: #0F766E !important; color: #FFF8EC !important/.test(css127), 'hint button = deep teal #0F766E + cream text #FFF8EC');
  ok(/#m3Actions #m3HelpBtn\s*\{ background: #FFF8EC !important; color: #0F766E !important/.test(css127), 'help button = cream #FFF8EC + teal #0F766E');
  ok(/\.m3-toast \{ background: #0F766E !important; color: #FFF8EC !important/.test(css127) && /\.m3-toast \{ top: -34px !important/.test(css127), 'auto-shuffle toast moved to the 34px lane above board in portrait');
  ok(/\.m3-cell \{ background: rgba\(255,248,236,\.88\) !important/.test(css127) && /nth-child\(16n \+ 1\)[^{]*\{ background: rgba\(245,158,11,\.13\) !important/.test(css127), 'board cells: warm cream #FFF8EC + honey checker');
  /* 금지 색(검정·네온 보라·주황/분홍 콤보 그라데이션) 0 */
  const forbidden = ['#000000', '#000 ', '#18181b', '#181c28', '#a98bff', '#8b5cf6', '#7c3aed', '#c026d3', 'purple', 'FF7A2F', 'F0376F'];
  ok(forbidden.every(c => !css127.includes(c)), 'V127 CSS has no black / neon purple / old orange-pink combo colors');
  ok(!/#FF7A2F|#F0376F|#FF5B3D/i.test(css117), 'V117 combo sticker gradient updated from orange-pink to deep teal 1-tone');
  ok(/color: #FFF8EC !important/.test(css117) && !/color: #FFFFFF !important;\s*-webkit-text-stroke/.test(css117), 'V117 float pill text uses warm cream');
}
{
  /* 인라인 색 정돈 (원본 소스 감사) */
  ok(!m3src.includes('#18181b'), 'match3.js: no #18181b (black) inline badge left');
  ok(!/rgba\(0,\s*0,\s*0/.test(m3src), 'match3.js: no rgba(0,0,0) shadows left');
  ok(!m3src.includes('#181C28'), 'match3.js: no navy-black #181C28 left');
  ok(/background:#0F766E;color:#FFF8EC;border:2px solid #F59E0B/.test(m3src), 'coinToast inline style: deep teal + cream + honey-gold border');
  ok(/const total = n <= 3 \? 72 \+ n \* 4 : 45 \+ Math\.floor\(nn \* 0\.75\);/.test(m3src), 'stage curve v127: early total = 72 + 4n, 4+ unchanged');
}

/* #########################################################################################
   B. 매치-3 특수 블록 생성·발동·합체 · 연쇄 · 파티클 · 콤보 비겹침
   ######################################################################################### */
section('B. 매치-3 특수 블록(로켓·폭탄·무지개) 생성·발동·합체 + 연쇄 + 콤보 텍스트 비겹침');
function patternGrid() { const g = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) g.push({ t: (r + c) % 6, sp: 0 }); return g; }
(async () => {
  /* B1. 로켓(가로) 발동 — 한 줄 8칸 전체 제거 */
  {
    const h = setupM3({ seed: 101 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1);
    const g = patternGrid(); g[19].sp = 'row'; d.setGrid(g);
    const before = h.W.match3State().cleared;
    await d.resolve(new Set([19]));
    const st = h.W.match3State();
    ok(st.cleared - before >= 8, 'row rocket clears full row (>=8 tiles) :: got ' + (st.cleared - before));
    ok(h.doc.querySelectorAll('.m3-star').length > 0, 'special activation spawns star particles (fxStars)');
  }
  /* B2. 폭탄 발동 — 3×3 + 상하좌우 2칸(13칸) */
  {
    const h = setupM3({ seed: 102 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1);
    const g = patternGrid(); g[27].sp = 'bomb'; d.setGrid(g);
    const before = h.W.match3State().cleared;
    await d.resolve(new Set([27]));
    const n = h.W.match3State().cleared - before;
    ok(n >= 13, 'bomb clears 3x3 + 4 far spikes (>=13 tiles) :: got ' + n);
  }
  /* B3. 무지개 발동 — 가장 많은 색 전체 */
  {
    const h = setupM3({ seed: 103 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1);
    const g = patternGrid(); g[27].sp = 'rainbow'; g[27].rainbowT = null; d.setGrid(g);
    const before = h.W.match3State().cleared;
    await d.resolve(new Set([27]));
    const n = h.W.match3State().cleared - before;
    ok(n >= 10, 'rainbow clears every tile of the dominant color (>=10) :: got ' + n);
  }
  /* B4. 특수 2개 합체(폭탄+폭탄) — 5×5 폭발 + 합체 카운트 */
  {
    const h = setupM3({ seed: 104 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1);
    const g = patternGrid(); g[27].sp = 'bomb'; g[28].sp = 'bomb'; d.setGrid(g);
    const before = h.W.match3State().cleared;
    const okSwap = await d.swapPair(27, 28);
    const st = h.W.match3State();
    ok(okSwap === true && st.moves === 35, 'special+special swap is valid and consumes 1 move');
    ok(st.lastFusion === 'bombbomb' && st.fusions === 1, 'bomb+bomb fusion registered (bombbomb)');
    ok(st.cleared - before >= 22, 'bomb+bomb clears 5x5 area (>=22 tiles incl. cascade) :: got ' + (st.cleared - before));
    ok(st.fusionCoins >= 8, 'fusion awards coin bonus (>=8)');
  }
  /* B5. 4줄 매치 → 가로 로켓 생성(앵커 유지·sp-born·별 파티클) + 이후 연쇄 */
  {
    const h = setupM3({ seed: 105 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1);
    const g = patternGrid();
    /* 0행: c0..c3 = 0,0,?,0 ; 아래 칸(c2+N)을 0으로 만들어 스와이프 시 [0,0,0,0] 4런 */
    g[0] = { t: 0, sp: 0 }; g[1] = { t: 0, sp: 0 }; g[2] = { t: 2, sp: 0 }; g[3] = { t: 0, sp: 0 }; g[4] = { t: 1, sp: 0 };
    g[2 + 8] = { t: 0, sp: 0 };
    d.setGrid(g);
    ok(d.findRuns(h.W.match3State().grid).length === 0, 'crafted 4-run board starts with zero pre-existing runs');
    const madeBefore = h.W.match3State().specialsMade;
    const okSwap = await d.swapPair(2, 10);
    const st = h.W.match3State();
    ok(okSwap === true, 'swap creating 4-in-a-row is valid');
    eq(st.specialsMade, madeBefore + 1, '4-line match creates exactly 1 special block');
    ok(st.grid[2] && st.grid[2].sp === 'row', 'created special is a row rocket kept at the swipe anchor (idx 2)');
    ok(h.doc.querySelector('.m3-tile.sp-born') !== null, 'created special got elastic .sp-born cue');
    ok(h.doc.querySelectorAll('.m3-star').length > 0, 'creation fires star particles');
  }
  /* B6. 콤보 스티커 비겹침 — 여백 레인 34px 안, 동시 1개, 토스트와 배타 */
  {
    const h = setupM3({ seed: 106 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1);
    const hud = h.doc.getElementById('match3Hud'), board = h.doc.getElementById('m3Board');
    hud.getBoundingClientRect = () => ({ left: 0, top: 0, right: 390, bottom: 680, width: 390, height: 680 });
    board.getBoundingClientRect = () => ({ left: 12, top: 152, right: 378, bottom: 518, width: 366, height: 366 });
    const pos = d.comboPopPos();
    eq(pos.x, 195, 'combo pop x centered on board');
    eq(pos.y, 135, 'combo pop y = board.top - 17 (lane center)');
    ok(pos.y + 15 <= 152 && pos.y - 15 >= 152 - 34, 'combo pop (30px tall) stays fully inside the 34px lane above board — never on tiles or goal row');
    const e1 = d.comboPop(2); const e2 = d.comboPop(5);
    ok(h.doc.querySelectorAll('.m3-combo-pop').length === 1 && !h.doc.body.contains(e1) && h.doc.body.contains(e2), 'combo pop is always a single sticker (previous removed)');
    ok(e2.classList.contains('c5') && /불꽃 연쇄!/i.test(e2.innerHTML), 'chain 5 sticker shows 불꽃 연쇄 sub');
    /* 토스트 ↔ 콤보 배타 */
    d.toast('자동 섞기!');
    ok(h.doc.querySelectorAll('.m3-combo-pop').length === 0, 'auto-shuffle toast clears combo pop (same lane, no overlap)');
    d.comboPop(3);
    ok(h.doc.querySelectorAll('.m3-toast').length === 0, 'combo pop clears toast (same lane, no overlap)');
    d.comboPopClear();
    /* 아주 낮은 화면에서도 y 하한 18 */
    board.getBoundingClientRect = () => ({ left: 12, top: 20, right: 378, bottom: 386, width: 366, height: 366 });
    ok(d.comboPopPos().y >= 18, 'combo pop y clamped >= 18 on very short viewport');
  }
  /* B7. 플로팅 알약 겹침 방지 — sp(위) / sc(아래) 세로 분리 */
  {
    const h = setupM3({ seed: 107 }); const d = h.debug; d.setSlow(0);
    h.W.startMatch3(1);
    const board = h.doc.getElementById('m3Board'), wrap = h.doc.querySelector('.m3-wrap');
    board.getBoundingClientRect = () => ({ left: 10, top: 120, right: 370, bottom: 480, width: 360, height: 360 });
    wrap.getBoundingClientRect = () => ({ left: 0, top: 0, right: 380, bottom: 500, width: 380, height: 500 });
    d.floatAt(19, '로켓 간식!', 'sp'); d.floatAt(20, '+60', 'sc');
    const sp = h.doc.querySelector('#m3Float .m3-fl.sp'), sc = h.doc.querySelector('#m3Float .m3-fl.sc');
    ok(!!sp && !!sc, 'sp and sc float pills created');
    const sy = parseFloat(sp.style.top), cy = parseFloat(sc.style.top);
    ok(cy - sy >= 22, 'sp pill floats above, sc pill below — vertical gap >= 22px (no overlap even on adjacent cells) :: gap=' + (cy - sy).toFixed(1));
    ok(sy - 11 >= 0, 'top-row sp pill stays inside the wrap (never spills into combo lane)');
  }

  /* #########################################################################################
     C. 매치-3 초반 1~3판 밸런스 봇 시뮬
     ######################################################################################### */
  section('C. 매치-3 초반 1~3판 밸런스 — 봇 3티어(초보 0.55 · 보통 0.80 · 숙련 0.95) 실보드 시뮬');
  const stCfg1 = H.D.match3Stage(1), stCfg2 = H.D.match3Stage(2), stCfg3 = H.D.match3Stage(3), stCfg4 = H.D.match3Stage(4);
  const sumNeed = (st) => st.targets.reduce((n, t) => n + t.need, 0);
  eq(stCfg1.moves, 36, 'S.1 moves = 36');
  eq(sumNeed(stCfg1), 76, 'S.1 total target = 76 (2 types 38+38)');
  eq(sumNeed(stCfg2), 80, 'S.2 total target = 80');
  eq(sumNeed(stCfg3), 84, 'S.3 total target = 84');
  ok(stCfg1.targets.length === 2 && stCfg2.targets.length === 2 && stCfg3.targets.length === 2, 'S.1~3 keep 2 goal types');
  eq(sumNeed(stCfg4), 48, 'S.4 total target unchanged (48, 3 types 16 each)');
  ok(stCfg4.targets.length === 3, 'S.4 keeps 3 goal types');

  /* 봇: 한 수 평가(실제 trySwap 호출 전 순수 런 평가) — 목표색 우선 확률 p */
  const N8 = 8;
  function evalRuns(g) {
    const runs = [];
    for (let r = 0; r < N8; r++) for (let c = 0; c < N8;) { const a = g[r * N8 + c]; if (!a) { c++; continue; } let e = c + 1; while (e < N8 && g[r * N8 + e] && g[r * N8 + e].sp !== 'rainbow' && a.sp !== 'rainbow' && g[r * N8 + e].t === a.t) e++; if (e - c >= 3) runs.push({ dir: 'h', t: a.t, len: e - c }); c = e; }
    for (let c = 0; c < N8; c++) for (let r = 0; r < N8;) { const a = g[r * N8 + c]; if (!a) { r++; continue; } let e = r + 1; while (e < N8 && g[e * N8 + c] && g[e * N8 + c].sp !== 'rainbow' && a.sp !== 'rainbow' && g[e * N8 + c].t === a.t) e++; if (e - r >= 3) runs.push({ dir: 'v', t: a.t, len: e - r }); r = e; }
    return runs;
  }
  function chooseBest(state, goals, noise) {
    const g = state.grid.map(c => c ? { t: c.t, sp: c.sp || 0 } : null);
    let best = null, bestSc = -1;
    const need = {}; goals.forEach(go => need[go.t] = Math.max(0, go.need - go.got));
    for (let r = 0; r < N8; r++) for (let c = 0; c < N8; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const r2 = r + dr, c2 = c + dc; if (r2 >= N8 || c2 >= N8) continue;
      const a = r * N8 + c, b = r2 * N8 + c2; const ca = g[a], cb = g[b]; if (!ca || !cb) continue;
      if ((ca.sp && cb.sp) || ca.sp === 'rainbow' || cb.sp === 'rainbow') { const sc = (ca.sp && cb.sp) ? 500 : 400; if (sc > bestSc) { bestSc = sc; best = [a, b]; } continue; }
      const t0 = g[a]; g[a] = g[b]; g[b] = t0;
      const rr = evalRuns(g); let sc = -1;
      for (const run of rr) { sc = sc < 0 ? 0 : sc; sc += run.len * 10 + (need[run.t] ? run.len * 14 : 0) + (run.len >= 4 ? 45 : 0) + (run.len >= 5 ? 90 : 0); }
      g[b] = g[a]; g[a] = t0;
      if (sc >= 0) { sc += noise() * 3; if (sc > bestSc) { bestSc = sc; best = [a, b]; } }
    }
    return best;
  }
  async function simRun(stage, pGoal, seed) {
    const h = setupM3({ seed, fast: true }); const d = h.debug; d.setSlow(0);
    h.W.onArcadeEnd = () => {};
    h.W.startMatch3(stage);
    const noise = mkRng(seed ^ 0x5bd1e995);
    let n = 0;
    while (n < 90) {
      const st = h.W.match3State(); if (st.over || !st.active) break;
      let pair = null;
      if (noise() < pGoal) pair = chooseBest(st, st.goals, noise);
      else pair = h.W.match3FindMove();
      if (!pair) break;
      await d.swapPair(pair[0], pair[1]);
      n++;
      await new Promise(r => setImmediate(r));
    }
    const st = h.W.match3State();
    const moved = st.over && (st.won || st.moves === 0);
    const out = { win: !!st.won, over: !!st.over, used: st.won ? n : 0, swipes: n, movesLeft: st.moves, auto: st.autoShuffles || 0, moved, active: st.active };
    h.dom.window.close();
    return out;
  }
  const TIERS = [['novice', 0.55], ['normal', 0.80], ['expert', 0.95]];
  const RUNS = 4;
  const simRes = {};
  const tSim = Date.now();
  for (const stage of [1, 2, 3]) {
    simRes[stage] = { tiers: {} };
    for (const [tier, p] of TIERS) simRes[stage].tiers[tier] = [];
    for (let k = 0; k < RUNS; k++) {
      for (const [tier, p] of TIERS) {
        const seed = 7000 + stage * 100 + k * 10 + TIERS.findIndex(t => t[0] === tier);
        const r = await simRun(stage, p, seed);
        simRes[stage].tiers[tier].push(r);
      }
    }
  }
  const simMs = Date.now() - tSim;
  for (const stage of [1, 2, 3]) {
    const all = [];
    for (const [tier] of TIERS) {
      const arr = simRes[stage].tiers[tier];
      const wins = arr.filter(r => r.win).length;
      const usedAvg = arr.filter(r => r.win).length ? (arr.filter(r => r.win).reduce((n, r) => n + r.used, 0) / wins) : 0;
      const over = arr.filter(r => r.over).length;
      console.log('  S.' + stage + ' ' + tier + ': clear ' + wins + '/' + arr.length + ' · avg moves used ' + usedAvg.toFixed(1) + '/36 (' + Math.round(usedAvg / 36 * 100) + '%) · finished ' + over + '/' + arr.length + ' · autoShuffle ' + arr.reduce((n, r) => n + r.auto, 0));
      ok(over === arr.length, 'S.' + stage + ' ' + tier + ': every run terminates (win or lose) — no soft-lock');
      ok(wins >= (tier === 'novice' ? 2 : 3), 'S.' + stage + ' ' + tier + ': not frustrating (clear >= ' + (tier === 'novice' ? '50' : '75') + '%) :: ' + wins + '/' + arr.length);
      ok(usedAvg >= 14 && usedAvg <= 30, 'S.' + stage + ' ' + tier + ': not too easy / not too tight — average moves used in 14~30 of 36 :: ' + usedAvg.toFixed(1));
      all.push(...arr);
    }
    const totalWin = all.filter(r => r.win).length;
    ok(totalWin / all.length >= 0.85, 'S.' + stage + ': overall clear rate >= 85% :: ' + totalWin + '/' + all.length);
    const wonArr = all.filter(r => r.win);
    const avgUsed = wonArr.reduce((n, r) => n + r.used, 0) / Math.max(1, wonArr.length);
    ok(avgUsed / 36 >= 0.38 && avgUsed / 36 <= 0.72, 'S.' + stage + ': players use 38~72% of moves before clear (no 30% quick-clear) :: ' + Math.round(avgUsed / 36 * 100) + '%');
  }
  console.log('  (balance sim ' + simMs + 'ms)');

  /* #########################################################################################
     D. 펫 타일 킹 — 팁 토스트 제거 + 부스터 3종
     ######################################################################################### */
  section('D. 펫 타일 킹 — 시작 팁 토스트 제거 · 부스터 3종(되돌리기·마법봉·섞기) 동작·카운트·예외 방어');
  {
    ok(!/D\.UI\.toast\(G\.tip/.test(tkSrc) && !tkSrc.includes('tip-brief'), 'tileStart no longer fires the one-time center tip toast (tip-brief removed)');
    ok(!/UI\.toast/.test(tkSrc), 'no UI.toast call remains in tile king file');
    const tk = setupTK();
    let inst = tk.start(1); let G = inst.G, T = inst.T, W = inst.W, D = inst.D, doc2 = inst.doc;
    ok(G && G.active === true && G.tiles.length === 42, 'tile king stage 1 starts (42 tiles)');
    eq(inst.toasts.length, 0, 'starting tile king shows 0 center toast overlays');
    eq(G.items.undo, 3, 'undo starts at 3'); eq(G.items.wand, 1, 'wand starts at 1'); eq(G.items.shuffle, 1, 'shuffle starts at 1');
    const btns = doc2.querySelectorAll('[data-tk-item]');
    eq(btns.length, 4, '4 tool buttons rendered in foot');
    const cntOf = (k) => { const b = doc2.querySelector('[data-tk-item="' + k + '"] i'); return b ? b.textContent : null; };
    ok(cntOf('undo') === '3' && cntOf('wand') === '1' && cntOf('shuffle') === '1', 'tool count badges show 3 / 1 / 1');

    function helpers(inst) {
      const T = inst.T, W = inst.W; const G = () => T.TK.G;
      function tapPred(pred, land) {
        const g = G(); const list = g.tiles.filter(t => !t.gone && t.free && (!pred || pred(t)));
        if (!list.length) throw new Error('no free tile for predicate');
        const t = list[0]; const r = T.tkLayout(g, t); const xf = T.tkXf();
        T.tileTap(xf.ox + xf.Kx * (r.x + 23), xf.oy + xf.Ky * (r.y + 23));
        const f = g.fly[g.fly.length - 1];
        if (land !== false && f) { g.fly = g.fly.filter(x => x !== f); T.tkFlyLand(g, f); }
        return t;
      }
      function tapType(ty, land) { return tapPred(t => t.type === ty, land); }
      function freeTypes() { return Array.from(new Set(G().tiles.filter(t => !t.gone && t.free).map(t => t.type))); }
      return { G, T, W, tapPred, tapType, freeTypes };
    }

    /* D1. 탭 → 비행 → 착지 → 트레이 pop-in / 점수 */
    {
      inst = tk.start(1); G = inst.G; T = inst.T;
      const hl = helpers(inst);
      const ty = hl.freeTypes()[0];
      const t = hl.tapType(ty, false);
      ok(G.tray.length === 1 && G.tray[0] === ty && G.trayPend.length === 1 && G.trayPend[0] === true, 'tap adds pending tray entry before flight lands');
      ok(G.fly.length === 1, 'tile flight queued');
      const f = G.fly[0]; G.fly = []; T.tkFlyLand(G, f);
      ok(G.trayPend[0] === false && G.trayPop[0] === 1 && G.score === 10, 'flight landing pops tray tile in and scores +10');
      ok(t.gone === true && G.history.length === 1, 'board tile consumed and recorded in history');
    }
    /* D2. 되돌리기 — 기본 / 빈 기록 예외 / 비행 중 되돌리기 */
    {
      inst = tk.start(1); G = inst.G; T = inst.T; D = inst.D;
      const hl = helpers(inst); const ty = hl.freeTypes()[0];
      const t1 = hl.tapType(ty);
      T.tkItem('undo');
      ok(G.tray.length === 0 && G.trayPend.length === 0 && G.trayTok.length === 0 && G.trayPop.length === 0, 'undo removes tray entry and keeps side arrays aligned');
      ok(t1.gone === false && G.items.undo === 2 && G.history.length === 0, 'undo restores the tile, decrements count 3→2');
      ok(cntOf('undo') === '2', 'undo badge updates to 2');
      const scoreBefore = G.score;
      T.tkItem('undo'); /* history empty */
      ok(G.items.undo === 2 && G.tray.length === 0 && G.score === scoreBefore, 'undo with empty history is a safe no-op (count not consumed)');
      /* 비행 중 되돌리기 */
      const t2 = hl.tapType(hl.freeTypes()[0], false);
      ok(G.trayPend[0] === true && G.fly.length === 1, 'second tap pending in flight');
      T.tkItem('undo');
      ok(G.tray.length === 0 && G.fly.length === 0 && t2.gone === false && G.items.undo === 1, 'undo while flight pending cancels flight, clears pending state, restores tile');
    }
    /* D3. 마법봉 — 3개 같은 타입 제거 + 비행 중 항목 정리 + 카운트 0 예외 */
    {
      inst = tk.start(1); G = inst.G; T = inst.T;
      const hl = helpers(inst);
      const ft = hl.freeTypes();
      /* 3개 이상 있는 타입 x 와 다른 타입 y 를 찾아 x,y,x,y,x 순서로 트레이에 쌓는다 (연속 3매치 회피) */
      const countFree = {}; G.tiles.filter(t => !t.gone && t.free).forEach(t => countFree[t.type] = (countFree[t.type] || 0) + 1);
      const x = ft.find(ty => countFree[ty] >= 3 && G.tiles.filter(t => t.free && t.type === ty).length >= 3);
      const y = ft.find(ty => ty !== x);
      ok(x !== undefined && y !== undefined, 'found free type x(>=3) and y for wand test');
      hl.tapType(x); hl.tapType(y); hl.tapType(x); hl.tapType(y); hl.tapType(x, false); /* 마지막 x 는 비행 중 */
      ok(G.tray.length === 5 && G.trayPend[4] === true && G.fly.length === 1, 'tray built [x,y,x,y,x] with last x still flying');
      const before = G.score, histBefore = G.history.length;
      T.tkItem('wand');
      ok(G.tray.length === 2 && G.tray[0] === y && G.tray[1] === y, 'wand removes the 3 most-common (x) tiles, leaving [y,y]');
      ok(G.fly.length === 0 && G.trayPend.length === 2 && G.trayTok.length === 2 && G.trayPop.length === 2, 'wand cancels the flying removed tile and keeps pending/token arrays 1:1');
      ok(G.score === before + 240, 'wand scores 80 × 3 removed = +240');
      ok(G.items.wand === 0 && cntOf('wand') === '0', 'wand count 1→0 and badge updates');
      ok(G.history.length === 2 && G.history.every(h => G.trayTok.includes(h.tok)), 'wand prunes undo history of the removed tiles (2 valid entries left)');
      /* 카운트 0 예외 — 아무 변화 없음 */
      const s2 = G.score, t2 = G.tray.slice();
      T.tkItem('wand');
      ok(G.score === s2 && G.tray.join() === t2.join() && G.items.wand === 0, 'wand at 0 charges is a safe no-op');
      /* 되돌리기 연계 — 마법봉이 지운 기록이 아니라 남은 y 를 되돌린다 */
      const yTilesGone = G.tiles.filter(t => t.gone).length;
      T.tkItem('undo');
      ok(G.tray.length === 1 && G.tray[0] === y && G.items.undo === 2, 'undo after wand removes the last real tray tile (y), not the wand-removed ones');
      eq(G.tiles.filter(t => t.gone).length, yTilesGone - 1, 'undo after wand restores exactly 1 board tile (no ghost restore)');
    }
    /* D4. 마법봉 — 3개 같은 타입이 없을 때 앞 3개 제거 + 빈 트레이 예외 */
    {
      inst = tk.start(1); G = inst.G; T = inst.T;
      const hl = helpers(inst);
      T.tkItem('wand'); /* 빈 트레이 */
      ok(G.items.wand === 1 && G.tray.length === 0, 'wand on empty tray is a safe no-op');
      const ft = hl.freeTypes(); const [a, b, c] = ft;
      hl.tapType(a); hl.tapType(b); hl.tapType(c);
      ok(G.tray.length === 3 && new Set(G.tray).size === 3, 'three distinct types in tray (no triple)');
      T.tkItem('wand');
      ok(G.tray.length === 0 && G.items.wand === 0 && G.score === 30 + 240, 'wand without triple removes first 3 tiles (+240) and empties tray');
    }
    /* D5. 섞기 — 타입 다중집합 보존 + 황금 세트 유지 + 카운트 0 예외 */
    {
      inst = tk.start(1); G = inst.G; T = inst.T;
      const multiset = () => G.tiles.filter(t => !t.gone).map(t => t.type).sort().join(',');
      const before = multiset(); const nBefore = G.tiles.filter(t => !t.gone).length;
      const positionsBefore = G.tiles.filter(t => !t.gone).map(t => t.id + ':' + t.l + ':' + t.r + ':' + t.c).join('|');
      T.tkItem('shuffle');
      const after = multiset();
      ok(after === before, 'shuffle preserves the multiset of tile types');
      ok(G.tiles.filter(t => !t.gone).length === nBefore, 'shuffle does not add/remove tiles');
      ok(G.tiles.filter(t => !t.gone).map(t => t.id + ':' + t.l + ':' + t.r + ':' + t.c).join('|') === positionsBefore, 'shuffle keeps tile positions/layers (only types shuffle)');
      ok(G.items.shuffle === 0 && cntOf('shuffle') === '0', 'shuffle count 1→0 and badge updates');
      ok(G.goldIds.length === 0 || (G.goldIds.length === 3 && new Set(G.goldIds.map(id => G.tiles[id].type)).size === 1), 'golden treasure set re-assigned to 3 same-type tiles (or none)');
      const after2 = multiset();
      T.tkItem('shuffle'); /* 0회 예외 */
      ok(G.tiles.filter(t => !t.gone).map(t => t.type).sort().join(',') === after2 && G.items.shuffle === 0, 'shuffle at 0 charges is a safe no-op');
    }
    /* D6. 도구 버튼 비활성 · 종료 후 예외 방어 */
    {
      inst = tk.start(1); G = inst.G; T = inst.T;
      const undoBtn = inst.doc.querySelector('[data-tk-item="undo"]'), wandBtn = inst.doc.querySelector('[data-tk-item="wand"]');
      ok(undoBtn.disabled === true && wandBtn.disabled === true, 'undo(빈 기록)·wand(빈 트레이) buttons start disabled');
      let threw = false;
      try { T.tkItem('undo'); T.tkItem('wand'); T.tkItem('shuffle'); T.tkItem('raise'); } catch (e) { threw = true; }
      ok(!threw, 'tool calls on fresh state never throw');
      G.over = true; G.active = true;
      const snap = JSON.stringify({ t: G.tray, i: G.items, s: G.score });
      try { T.tkItem('undo'); T.tkItem('wand'); T.tkItem('shuffle'); } catch (e) { threw = true; }
      ok(!threw && JSON.stringify({ t: G.tray, i: G.items, s: G.score }) === snap, 'tool calls after game over are ignored safely');
    }
    /* D7. 올리기 ↔ 내리기 토큰 정합 + 되돌리기 */
    {
      inst = tk.start(1); G = inst.G; T = inst.T;
      const hl = helpers(inst);
      const ty = hl.freeTypes()[0];
      hl.tapType(ty); hl.tapType(hl.freeTypes().find(v => v !== ty) || ty);
      eq(G.tray.length, 2, 'two tiles in tray before raise');
      T.tkRaiseToggle();
      ok(G.raiseSlots.length === 2 && G.tray.length === 0 && G.trayTok.length === 0 && G.trayPend.length === 0 && G.raiseToks.length === 2, 'raise moves 2 tiles to raise slots and splits their tokens (arrays aligned)');
      T.tkRaiseToggle();
      ok(G.raiseSlots.length === 0 && G.tray.length === 2 && G.trayTok.length === 2 && G.trayPend.length === 2 && G.trayPop.length === 2, 'lower restores tray with fresh tokens aligned 1:1');
      ok(G.history.length === 2 && G.history.every(h => G.trayTok.includes(h.tok)), 'history tokens remapped on lower — undo stays linked');
      T.tkItem('undo');
      ok(G.tray.length === 1 && G.items.undo === 2, 'undo after lower+raise removes the last lowered tile');
    }

    /* #########################################################################################
       E. 타일 킹 7칸 트레이 경고 + 오버플로
       ######################################################################################### */
    section('E. 펫 타일 킹 — 7칸 트레이 경고(5·6칸 사용) 시각 표시 + 7칸 오버플로 패배 회귀');
    {
      inst = tk.start(1); G = inst.G; T = inst.T; doc2 = inst.doc;
      const hl = helpers(inst);
      const root = doc2.getElementById('tileHud');
      /* 4칸 사용까지: 경고 없음 */
      for (let k = 0; k < 4; k++) {
        const t1 = G.tray[G.tray.length - 1], t2 = G.tray[G.tray.length - 2];
        const avoid = (G.tray.length >= 2 && t1 === t2) ? t1 : -1;
        hl.tapPred(t => t.type !== avoid);
        eq(G.tray.length, k + 1, 'tray fills to ' + (k + 1) + ' without matching');
      }
      let ts = inst.W.tileState();
      ok(ts.trayWarn === false && ts.trayDanger === false, 'tray 4 used: no danger state');
      ok(!root.classList.contains('tk-warn') && !root.classList.contains('tk-danger'), 'root has no tk-warn/tk-danger at 4 used');
      T.tileDraw();
      ok(!OPS.some(o => o.op === 'fillText' && /위험|마지막/.test(o.text)) && !OPS.some(o => o.op === 'stroke' && (o.strokeStyle === '#F59E0B' || o.strokeStyle === '#E84545')), 'tray 4 used: no warning stroke/pill drawn');
      /* 5칸 사용(빈칸 2) — 허니골드 경고 */
      { const t1 = G.tray[G.tray.length - 1], t2 = G.tray[G.tray.length - 2]; const avoid = (t1 === t2) ? t1 : -1; hl.tapPred(t => t.type !== avoid); }
      ts = inst.W.tileState();
      ok(G.tray.length === 5 && ts.trayFree === 2 && ts.trayWarn === true && ts.trayDanger === false, 'tray 5 used (free 2): warn state on, danger off');
      ok(root.classList.contains('tk-warn') && !root.classList.contains('tk-danger') && root.querySelector('.v96-foot').classList.contains('tight'), 'DOM flags: tk-warn + foot.tight at free 2');
      T.tileDraw();
      ok(OPS.some(o => o.op === 'fillText' && /빈칸 2칸! 같은 3개를 모으세요/.test(o.text)), 'canvas: warning pill "빈칸 2칸! 같은 3개를 모으세요" drawn');
      ok(OPS.some(o => o.op === 'fill' && o.fillStyle === '#F59E0B'), 'canvas: honey-gold warning pill/slot fill (#F59E0B)');
      ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#F59E0B' && o.lineWidth === 2.2), 'canvas: occupied tray slots get honey-gold 2.2px rim');
      /* 6칸 사용(빈칸 1) — 레드 마지막 경고 */
      { const t1 = G.tray[G.tray.length - 1], t2 = G.tray[G.tray.length - 2]; const avoid = (t1 === t2) ? t1 : -1; hl.tapPred(t => t.type !== avoid); }
      ts = inst.W.tileState();
      ok(G.tray.length === 6 && ts.trayFree === 1 && ts.trayDanger === true && !G.over && inst.ends.length === 0, 'tray 6 used (free 1): danger state on, game still alive');
      ok(root.classList.contains('tk-danger'), 'DOM flag: tk-danger at free 1');
      T.tileDraw();
      ok(OPS.some(o => o.op === 'fillText' && /마지막 한 칸! 다음 타일이면 꽉 참/.test(o.text)), 'canvas: danger pill "마지막 한 칸! 다음 타일이면 꽉 참" drawn');
      ok(OPS.some(o => o.op === 'fill' && o.fillStyle === '#E84545'), 'canvas: last-slot danger red fill (#E84545)');
      ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#E84545' && o.lineWidth === 2.4), 'canvas: pulsing red ring around the last empty slot');
      /* 7번째 타일 → 즉시 패배 1회만 */
      { const t1 = G.tray[G.tray.length - 1], t2 = G.tray[G.tray.length - 2]; const avoid = (t1 === t2) ? t1 : -1; hl.tapPred(t => t.type !== avoid); }
      ok(G.tray.length === 7, 'tray reaches 7');
      ok(G.over === true && G.won === false && inst.ends.length === 1, '7th tile triggers exactly one lose end');
      eq(inst.ends[0].id, 'tileking', 'lose end is for tileking'); eq(inst.ends[0].res.win, false, 'lose result win=false');
      const traySnap = G.tray.join(), flySnap = G.fly.length;
      T.tileTap(50, 150); T.tileTap(0, 0);
      ok(G.tray.length === 7 && G.tray.join() === traySnap && G.fly.length === flySnap && inst.ends.length === 1, 'taps after 7-slot overflow are ignored (tray never exceeds 7, no double end)');
      T.tkItem('undo');
      ok(G.tray.length === 7 && inst.ends.length === 1, 'boosters after overflow lose are ignored');
    }
    /* E2. 트레이 경고 배지는 보드 위 빈 띠 — 보드 타일 영역과 겹치지 않음(세이프 탑 70 논리px) */
    {
      inst = tk.start(1); G = inst.G; T = inst.T;
      G.tray = [0, 1, 2, 3, 4]; G.trayPend = [false, false, false, false, false]; G.trayPop = [0, 0, 0, 0, 0]; G.trayTok = [1, 2, 3, 4, 5]; G.trayGold = [false, false, false, false, false];
      T.tileDraw();
      const xf = T.tkXf();
      const topTileY = Math.min(...G.tiles.filter(t => !t.gone).map(t => xf.oy + xf.Ky * T.tkLayout(G, t).y));
      ok(14 + 30 <= topTileY, 'warning pill band (14..44 logical) stays above the highest tile (top=' + topTileY.toFixed(1) + ') — never covers the board');
    }

    /* ---------- 종료 ---------- */
    console.log('\nRESULT PASS ' + pass + ' / FAIL ' + fail);
    if (fail) { console.log('FAILED:\n - ' + fails.join('\n - ')); process.exit(1); }
    process.exit(0);
  }
})().catch((e) => { console.error(e); process.exit(2); });
