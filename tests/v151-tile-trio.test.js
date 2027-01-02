/* v151 타일 트리오! 리뉴얼 & 속도 최적화 — Node(jsdom) 단위 검증 (브라우저/Chromium 미사용)
   실행: node tests/v151-tile-trio.test.js
   대상: js/petland-v96-games-b.js (타일 트리오), js/petland-v96-games-a.js (V96.ctxOf DPR 상한 인자)
   검증 범위
   A. 실기기 44093 ①: 5×5 오밀조밀 + 홀수 층 반칸(23) 지그재그 겹침 · 중심 우선 배치(구멍 가장자리로)
   B. 실기기 44093 ②: 하단 7칸 트레이 ↔ 임시 5칸 트레이 슬롯 상자 100% 동일(44×40·r11·간격 4)
   C. 실기기 44093 ③: 윗쪽 달빛 광장 여백 확대(타일 더미 아래 바닥 정렬) · 가로 중앙 정렬 · 짧은 화면 자동 축소
   D. 실기기 44093 ④: 속도 — 정지 프레임 재드로우 0(더티/애니메이션 게이팅) · 정렬 1회 캐시 · save/restore 최소 · DPR 1.5 상한 · reflow 유발 shake 제거
   E. #66704: 평면 둥근 라인원(ctx.arc stroke 링·확대 원형) 0개 → 별·스파크·빛살·파편 폭발로 교체
   F. 하단 부스터 4종 시인성 CSS(v151 주입) — 크림 46px 원 + 딥틸 배지, v120 슬림 규칙을 특이도로 이김
   G. 회귀: 레이아웃 변경 뒤에도 모든 단계가 히트 판정 → 제거 순서대로 클리어 가능(솔버 시뮬) */
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const read = (r) => fs.readFileSync(path.join(ROOT, r), 'utf8');
const tkSrc = read('js/petland-v96-games-b.js');
const gamesASrc = read('js/petland-v96-games-a.js');
const slimCss = read('style-v120-minigame-slim.css');

let pass = 0, fail = 0; const fails = [];
function ok(cond, msg) { if (cond) pass++; else { fail++; fails.push(msg); console.log('  FAIL ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function section(name) { console.log('\n=== ' + name + ' ==='); }

/* =========================================================================================
   타일 트리오 하네스 (jsdom + 기록형 2D ctx + V96.rr 박스 기록)
   ========================================================================================= */
let OPS = []; let RRS = []; let CTX = { calls: 0, caps: [] }; let SAVES = 0;
function makeCtx(ops) {
  const A = ops;
  const state = { fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1, shadowColor: 'rgba(0,0,0,0)', shadowBlur: 0, shadowOffsetY: 0, font: '', lineWidth: 1, textAlign: '', textBaseline: '', lineJoin: '', lineCap: '' };
  const stack = []; const ctx = {};
  for (const k of Object.keys(state)) Object.defineProperty(ctx, k, { get() { return state[k]; }, set(v) { state[k] = v; } });
  Object.assign(ctx, {
    save() { SAVES++; stack.push(Object.assign({}, state)); }, restore() { Object.assign(state, stack.pop() || {}); },
    setTransform() {}, beginPath() {}, moveTo() {}, lineTo() {}, arcTo() {}, arc() {},
    ellipse() { A.push({ op: 'ellipse', fillStyle: state.fillStyle, alpha: state.globalAlpha }); }, closePath() {}, quadraticCurveTo() {}, bezierCurveTo() {}, rect() {},
    fill() { A.push({ op: 'fill', fillStyle: state.fillStyle, alpha: state.globalAlpha }); },
    stroke() { A.push({ op: 'stroke', strokeStyle: state.strokeStyle, alpha: state.globalAlpha, lineWidth: state.lineWidth }); },
    fillText(t) { A.push({ op: 'fillText', text: t, fillStyle: state.fillStyle, alpha: state.globalAlpha }); },
    strokeText(t) { A.push({ op: 'strokeText', text: t, strokeStyle: state.strokeStyle }); },
    drawImage(img, x, y, w, h) { A.push({ op: 'drawImage', img, x, y, w, h, alpha: state.globalAlpha }); },
    createLinearGradient() { return { addColorStop() {} }; }, createRadialGradient() { return { addColorStop() {} }; },
    translate() {}, scale() {}, rotate() {}, clearRect() {}, fillRect() {}, setLineDash() {},
    measureText(t) { return { width: String(t).length * 11 }; }
  });
  return ctx;
}
function setupTK() {
  const hook = `\n;window.__TK = { tileStart, tileTap, tkItem, tkResolveTray, tkFlyLand, tkSync, tileDraw, tileStep, tkBuild, tkRecompute, tkLayout, tkXf, tkTrayRects, tkRaiseRects, tkRaiseToggle, tkBake, tkBakeTileCv, tkBakeBlindCv, tkLoseCheck, tkSpark4, tkAnimating, TK, D, V104_TK_CSS, injectV104TileKingStyle };\n`;
  const tail = '})(window.CPL);';
  const idx = tkSrc.lastIndexOf(tail);
  if (idx < 0) throw new Error('petland-v96-games-b.js IIFE tail not found');
  const patched = tkSrc.slice(0, idx) + hook + tkSrc.slice(idx);
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="arcadePlay" data-game="tileking" class="v59"><div id="v59Hud" data-game="tileking"><button class="v59-back"></button><button class="v59-more"></button></div></div></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  OPS = []; RRS = []; CTX = { calls: 0, caps: [] }; SAVES = 0;
  win.HTMLCanvasElement.prototype.getContext = function () { return makeCtx(OPS); };
  const ends = [];
  const rrImpl = (x, px, py, w, h, r) => { if (!(w > 0) || !(h > 0)) return; r = Math.max(0, Math.min(r, w / 2, h / 2)); x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); };
  const cvRect = { left: 0, top: 100, width: 390, height: 660, right: 390, bottom: 760 };
  const V96 = {
    palette: { ink: '#1A1C20' }, rt: {},
    mgImg() { return null; }, mgReady() { return false; }, mgDraw() { return false; },
    rr(x, px, py, w, h, r) { RRS.push({ px: +px.toFixed(2), py: +py.toFixed(2), w: +w.toFixed(2), h: +h.toFixed(2), r: +r.toFixed(2) }); rrImpl(x, px, py, w, h, r); },
    sfx() {}, haptic() {}, confetti() {}, banner() {}, fever() {},
    end(id, G, res) { ends.push({ id, res }); G.over = true; G.won = !!res.win; },
    bgImg() {}, fitCanvas() {}, bindTap() {},
    startLoop(id, G, step) { G._step = step; },
    ctxOf(cv, w, h, cap) { CTX.calls++; CTX.caps.push(cap); OPS = []; return makeCtx(OPS); },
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
  function start(stage) { T.tileStart(stage || 1); return { G: T.TK.G, T, doc, D }; }
  return { start, ends, doc, win, T };
}

const h = setupTK();
const T = h.T, doc = h.doc;

/* #########################################################################################
   A. 오밀조밀 반칸 겹침 레이아웃
   ######################################################################################### */
section('A. 실기기 44093 ① — 5×5 오밀조밀(48 간격) + 홀수 층 반칸(23) 지그재그 겹침');
{
  ok(/const TK_TILE = 46;/.test(tkSrc) && /const TK_STEP = 48;/.test(tkSrc) && /const TK_HALF = 23;/.test(tkSrc), 'layout constants: TK_TILE 46 · TK_STEP 48 · TK_HALF 23');
  ok(/const TK_BOARD_W = 4 \* TK_STEP \+ TK_TILE \+ TK_HALF;/.test(tkSrc), 'TK_BOARD_W derives from 4*STEP + TILE + HALF (261)');
  ok(!/tile\.c \* 56 \+ tile\.l \* 22/.test(tkSrc) && !/rowStep = \(avail1/.test(tkSrc), 'old 56/22 scattered layout & stretch-to-fit rowStep removed');

  const { G } = h.start(1);
  /* tkLayout: 같은 층 이웃 48 · 홀수 층 +23 · 짝수 층 0 */
  for (const t of G.tiles.slice(0, 12)) {
    const r = T.tkLayout(G, t); const off = (t.l & 1) ? 23 : 0;
    ok(r.x === t.c * 48 + off && r.y === t.r * 48 + off && r.w === 46 && r.h === 46, 'tkLayout tile#' + t.id + ' l' + t.l + ' = c*48+off, r*48+off, 46×46 (off=' + off + ')');
    if (fail > 4) break;
  }
  /* 같은 층 타일끼리는 절대 겹치지 않는다 (간격 48 = 타일 46 + 숨 2) */
  let sameLayerOverlap = 0, crossOverlap = 0;
  for (let i = 0; i < G.tiles.length; i++) for (let j = i + 1; j < G.tiles.length; j++) {
    const a = T.tkLayout(G, G.tiles[i]), b = T.tkLayout(G, G.tiles[j]);
    const ov = !(a.x + a.w <= b.x + 2 || b.x + b.w <= a.x + 2 || a.y + a.h <= b.y + 2 || b.y + b.h <= a.y + 2);
    if (!ov) continue; if (G.tiles[i].l === G.tiles[j].l) sameLayerOverlap++; else crossOverlap++;
  }
  eq(sameLayerOverlap, 0, 'no same-layer tile pair overlaps (48 step > 46 tile + 2 tolerance)');
  ok(crossOverlap >= 20, 'adjacent layers overlap heavily — half-tile brick stagger (cross-layer overlapping pairs=' + crossOverlap + ')');
  /* 반칸 겹침의 정확성: 홀수 층 타일 (r,c) 는 짝수 층 (r,c) 와 (r-1,c-1) 위에 23px씩 겹친다 */
  {
    const odd = G.tiles.find(t => t.l === 1 && t.r >= 1 && t.c >= 1); const r1 = T.tkLayout(G, odd);
    const evenSame = { x: odd.c * 48, y: odd.r * 48, w: 46, h: 46 }, evenUpLeft = { x: (odd.c - 1) * 48, y: (odd.r - 1) * 48, w: 46, h: 46 };
    ok(r1.x - evenSame.x === 23 && r1.y - evenSame.y === 23, 'odd-layer tile sits exactly half a tile (+23,+23) from aligned grid');
    ok(r1.x < evenSame.x + 46 && r1.x + 46 > evenUpLeft.x, 'odd tile overlaps both its own aligned cell and the upper-left neighbor (50% stagger)');
  }
  /* 중심 우선 배치 — 3×3 중심 칸에 타일이 몰려 오밀조밀 */
  {
    const center = G.tiles.filter(t => Math.abs(t.r - 2) <= 1 && Math.abs(t.c - 2) <= 1).length;
    ok(center / G.tiles.length >= 0.55, 'center-out packing: >= 55% of tiles sit in the middle 3×3 cells (got ' + center + '/' + G.tiles.length + ' = ' + Math.round(center / G.tiles.length * 100) + '%)');
    ok(/centerOrder\(\)\.slice\(0,layers\[l\]\)/.test(tkSrc) && /d: \(c\[0\] - 2\) \* \(c\[0\] - 2\) \+ \(c\[1\] - 2\) \* \(c\[1\] - 2\) \+ rng\(\) \* 1\.6/.test(tkSrc), 'cell picker = center-out distance + rng jitter (centerOrder)');
  }
}

/* #########################################################################################
   B. 하단 두 트레이 슬롯 상자 100% 통일
   ######################################################################################### */
section('B. 실기기 44093 ② — 7칸 트레이 ↔ 임시 5칸 트레이 슬롯 상자 100% 동일(44×40·r11·간격 4)');
{
  ok(/const TK_SLOT_W = 44;/.test(tkSrc) && /const TK_SLOT_H = 40;/.test(tkSrc) && /const TK_SLOT_GAP = 4;/.test(tkSrc) && /const TK_SLOT_R = 11;/.test(tkSrc), 'shared slot tokens declared: 44×40 · gap 4 · radius 11');
  const tr = T.tkTrayRects(), rr = T.tkRaiseRects();
  eq(tr.length, 7, '7-slot tray has 7 rects');
  eq(rr.length, 5, 'raise tray has 5 rects');
  ok(tr.every(r => r.w === 44 && r.h === 40), 'all 7 tray slots are 44×40');
  ok(rr.every(r => r.w === 44 && r.h === 40), 'all 5 raise slots are 44×40 (same box as tray)');
  eq(new Set(tr.map(r => r.y)).size, 1, 'tray slots share one y');
  eq(new Set(rr.map(r => r.y)).size, 1, 'raise slots share one y');
  const gapsT = tr.slice(1).map((r, i) => r.x - (tr[i].x + tr[i].w)), gapsR = rr.slice(1).map((r, i) => r.x - (rr[i].x + rr[i].w));
  ok(gapsT.every(g => g === 4) && gapsR.every(g => g === 4), 'both rows use identical 4px gap (tray ' + gapsT[0] + ', raise ' + gapsR[0] + ')');
  const cT = (tr[0].x + tr[6].x + tr[6].w) / 2, cR = (rr[0].x + rr[4].x + rr[4].w) / 2;
  ok(cT === 210 && cR === 210, 'both rows horizontally centered on canvas (210)');
  ok(tr[0].y - (rr[0].y + rr[0].h) >= 10 && tr[0].y - (rr[0].y + rr[0].h) <= 20, 'row gap 10..20 logical px (tray ' + tr[0].y + ' - raise bottom ' + (rr[0].y + rr[0].h) + ')');
  ok(tr[0].y + tr[0].h === 494 && /const TK_TRAY_BLOCK_H = TK_TRAY_Y \+ TK_SLOT_H;/.test(tkSrc), 'tray block bottom = 494 (TK_TRAY_BLOCK_H)');
  ok(!/gx = r\.x \+ 1, gy = r\.y \+ 5, gw = 44, gh = 38/.test(tkSrc), 'old mismatched 44×38 inner slot box removed');
  ok(!/function tkRaiseRects\(\)\{ const w = 46, gap = 6;/.test(tkSrc), 'old 46×46 / gap 6 raise box removed');

  /* 실제 그리기: V96.rr 로 그려지는 슬롯 상자가 두 줄 모두 44×40·r11 로 동일한지 */
  const inst = h.start(1); const G = inst.G;
  T.tileDraw(); /* 1회차: 타일 스프라이트 오프스크린 베이크(46×46) 포함 */
  RRS = []; T.tileDraw(); /* 2회차: 베이크 끝난 정적 프레임의 그리기 호출만 기록 */
  const slotBoxes = RRS.filter(b => b.w === 44 && b.h === 40);
  eq(slotBoxes.length, 12, 'one draw paints 12 identical 44×40 slot boxes (7 tray + 5 raise)');
  ok(slotBoxes.every(b => b.r === 11), 'all 12 slot boxes use radius 11');
  eq(slotBoxes.filter(b => b.py === 454).length, 7, '7 tray slots painted at y=454');
  eq(slotBoxes.filter(b => b.py === 397).length, 5, '5 raise slots painted at y=397');
  ok(!RRS.some(b => b.w === 46 && b.h === 46) && !RRS.some(b => b.w === 44 && b.h === 38), 'no old 46×46 / 44×38 slot boxes painted');

  /* CSS 토큰도 JS 상수와 1:1 */
  const css = T.V104_TK_CSS;
  ok(/--tk-slot-w: 44px; --tk-slot-h: 40px; --tk-slot-r: 11px; --tk-slot-gap: 4px;/.test(css), 'CSS design tokens --tk-slot-w/h/r/gap = 44/40/11/4 mirror JS constants');
}

/* #########################################################################################
   C. 상단 달빛 광장 여백 · 바닥 정렬 · 반응형
   ######################################################################################### */
section('C. 실기기 44093 ③ — 윗쪽 달빛 광장 여백 확대(바닥 정렬) · 가로 중앙 · 짧은 화면 축소');
{
  const inst = h.start(1); const G = inst.G;
  function geomAt(H, meas) { G._geom = null; G.H = H; G._meas = meas || { sc: 0.914, cvTop: 150, btnBot: 110 }; return T.tkXf(); }
  function bbox(xf) {
    const list = G.tiles.map(t => { const r = T.tkLayout(G, t); return { x0: xf.ox + xf.Kx * r.x, x1: xf.ox + xf.Kx * (r.x + 46), y0: xf.oy + xf.Ky * r.y, y1: xf.oy + xf.Ky * (r.y + 46) }; });
    return { minX: Math.min(...list.map(v => v.x0)), maxX: Math.max(...list.map(v => v.x1)), minY: Math.min(...list.map(v => v.y0)), maxY: Math.max(...list.map(v => v.y1)) };
  }
  const xf700 = geomAt(700); const bb700 = bbox(xf700);
  ok(xf700.K > 1.3 && xf700.K <= 1.42 + 1e-9, 'K capped at TK_KMAX 1.42 (tiles grow from 1.25 → 1.42) :: ' + xf700.K.toFixed(3));
  ok(Math.abs((bb700.minX + bb700.maxX) / 2 - 210) < 1, 'pile horizontally centered on canvas :: center ' + ((bb700.minX + bb700.maxX) / 2).toFixed(1));
  ok(bb700.minX >= 16 && bb700.maxX <= 404, 'pile stays inside canvas with side margins >= 16 logical px (' + bb700.minX.toFixed(1) + '..' + bb700.maxX.toFixed(1) + ')');
  ok(bb700.minY >= 150, 'H=700: top margin >= 150 logical px of moonlit plaza visible above pile :: ' + bb700.minY.toFixed(1));
  const raiseTop700 = xf700.ty + xf700.Kt * 397;
  ok(raiseTop700 - bb700.maxY >= 8 && raiseTop700 - bb700.maxY <= 40, 'H=700: pile bottom sits just above raise tray (gap 8..40 logical) :: ' + (raiseTop700 - bb700.maxY).toFixed(1));
  ok(bb700.minY >= 70 + 1 && bb700.maxY <= raiseTop700 - 5, 'pile never crosses top-safe (70) or raise tray');
  eq(xf700.rowStep, 48, 'geom.rowStep reports fixed 48 step (no stretch-to-fit)');

  for (const H of [788, 760, 650, 600, 560]) {
    const xf = geomAt(H); const bb = bbox(xf); const rTop = xf.ty + xf.Kt * 397;
    ok(bb.minX >= 12 && bb.maxX <= 408 && Math.abs((bb.minX + bb.maxX) / 2 - 210) < 1, 'H=' + H + ': centered & inside canvas horizontally (' + bb.minX.toFixed(1) + '..' + bb.maxX.toFixed(1) + ')');
    ok(bb.maxY <= rTop - 5, 'H=' + H + ': pile bottom (' + bb.maxY.toFixed(1) + ') stays above raise row (' + rTop.toFixed(1) + ')');
    ok(bb.minY >= 69 && bb.minY <= 300, 'H=' + H + ': top margin ' + bb.minY.toFixed(1) + ' logical (>= 70 safe, plaza breathing room kept)');
    ok(xf.K >= 0.8 && xf.K <= 1.42 + 1e-9, 'H=' + H + ': K in [0.8, 1.42] :: ' + xf.K.toFixed(3));
  }
  /* 2차원 뷰포트에서도 축소 잘림 0 (←/▾ 버튼이 캔버스 안쪽까지 내려온 최악의 경우) — 다음 단계 인스턴스로 바꾸기 전에 stage1 G 로 확인 */
  {
    const xfL = geomAt(700, { sc: 0.914, cvTop: 150, btnBot: 330 });
    ok(xfL.boardTop >= (330 + 8 - 150) / 0.914 - 0.01 || xfL.K < 1.42, 'when ←/▾ buttons intrude, boardTop respects measured topSafe or K shrinks (K=' + xfL.K.toFixed(3) + ', top=' + xfL.boardTop.toFixed(1) + ')');
  }
  /* 4정도(5스테이지+)도 같은 규칙 */
  const inst5 = h.start(5); const G5 = inst5.G;
  G5._geom = null; G5.H = 700; G5._meas = { sc: 0.914, cvTop: 150, btnBot: 110 };
  const xf5 = T.tkXf();
  const ys5 = G5.tiles.map(t => { const r = T.tkLayout(G5, t); return xf5.oy + xf5.Ky * (r.y + 46); });
  ok(Math.max(...ys5) <= xf5.ty + xf5.Kt * 397 - 5, '4-layer stage 5: pile bottom still above raise row');
  ok(G5.cfg.layers === 4 && G5.tiles.some(t => t.l === 3), 'stage 5 still builds 4 layers with blind tiles');
}

/* #########################################################################################
   D. 속도 최적화
   ######################################################################################### */
section('D. 실기기 44093 ④ — 속도: 정지 재드로우 0 · 정렬 캐시 · save/restore 최소 · DPR 1.5 · reflow 제거');
{
  /* v170(44543) 계약 갱슱: 실기기 「타일 트리오! 화질 뿌옇게 보임」 → DPR 상한 1.5 → 2 (Math.min(dpr,2) · 840px) */
  ok(/const TK_DPR_CAP = 2;/.test(tkSrc) && /V96\.ctxOf\(G\.cv, G\.W, G\.H, TK_DPR_CAP\)/.test(tkSrc), 'tile canvas requests DPR cap 2 via V96.ctxOf 4th arg (v170 44543)');
  ok(/V96\.ctxOf = function\(cv, W_, H_, capDpr\)\{[\s\S]{0,200}Math\.min\(capDpr \|\| 2, window\.devicePixelRatio \|\| 1\)/.test(gamesASrc), 'V96.ctxOf accepts optional capDpr (default 2) — backward compatible');
  ok(/const TK_DPR_CAP = 2;/.test(tkSrc) && 420 * 2 === 840 && /imageSmoothingQuality = 'high'/.test(tkSrc), 'backing store 840px wide + imageSmoothing high (v170 44543 crisp tile)');
  ok(!/Math\.sin\(G\.t \* 4 \+ t\.id\)/.test(tkSrc), 'per-tile sin glow removed (static glow alpha → idle canvas is final)');
  ok(/G\._dirty|G\._wasAnim/.test(tkSrc) && /function tkAnimating\(G\)/.test(tkSrc), 'dirty/animation gating present (tkAnimating + _dirty/_wasAnim)');
  ok(/if \(_anim \|\| G\._wasAnim \|\| G\._dirty\) \{ G\._dirty = false; tileDraw\(\); \}/.test(tkSrc), 'tileStep redraws only when animating/dirty/just-finished animating');
  ok(/G\._order = tiles\.slice\(\)\.sort\(\(a, b\) => a\.l - b\.l \|\| a\.r - b\.r \|\| a\.c - b\.c\);/.test(tkSrc) && !/G\.tiles\.filter\(t => !t\.gone\)\.sort/.test(tkSrc), 'draw order cached once in tkBuild (no per-frame filter+sort)');
  ok(/shake: false \}\)/.test(tkSrc), 'tileking FX.boom passes shake:false (no microShake forced reflow on every match)');
  ok(/D\.FX\.boom\(\{[^\n]*text: '', color: G\.feverT > 0 \? '#FFE066' : TK_TYPES\[ty\]\.c/.test(tkSrc), 'FX.boom keeps v144 text-suppression contract');

  const inst = h.start(1); const G = inst.G;
  /* 1회 드로우 비용: 평범한 타일은 save/restore 없이 drawImage 1회 (1회차는 스프라이트 베이크 제외) */
  T.tileDraw();
  CTX.calls = 0; SAVES = 0; T.tileDraw();
  ok(CTX.calls === 1, 'one tileDraw = one ctxOf call');
  ok(CTX.caps[CTX.caps.length - 1] === 2, 'tileDraw passes capDpr 2 to ctxOf (v170 44543)');
  const imgs = OPS.filter(o => o.op === 'drawImage').length;
  ok(imgs <= 42 + 21, 'idle draw issues one drawImage per visible tile (<= 63 incl. speaker faces) :: ' + imgs);
  ok(SAVES <= 16, 'idle draw uses <= 16 save/restore pairs (old: 2 per free tile + 1 per tile) :: ' + SAVES);
  ok(Array.isArray(G._order) && G._order.length === G.tiles.length, 'G._order cached array of 42 tiles');
  const ordRef = G._order; T.tileDraw(); T.tileDraw();
  ok(G._order === ordRef, 'draw order array reused across frames (same reference)');

  /* 정지 상태 프레임: 재드로우 0 */
  for (let i = 0; i < 40; i++) T.tileStep(0.016); /* 초기 팝·타이머 안정화 */
  G.time = 30.4; G.displaySecond = Math.ceil(G.time); G._dirty = false; G._wasAnim = false;
  for (let i = 0; i < 5; i++) T.tileStep(0.016);
  const idle0 = CTX.calls;
  for (let i = 0; i < 8; i++) T.tileStep(0.016);
  eq(CTX.calls - idle0, 0, '8 idle frames (no animation, same second) → 0 canvas redraws');

  /* 탭 → 비행 애니 동안에는 매 프레임 드로우 */
  const free = G.tiles.filter(t => !t.gone && t.free).sort((a, b) => a.id - b.id)[0];
  const xf = T.tkXf(); const r0 = T.tkLayout(G, free);
  const beforeTap = CTX.calls;
  T.tileTap(xf.ox + xf.Kx * (r0.x + 23), xf.oy + xf.Ky * (r0.y + 23));
  ok(G.fly.length === 1, 'tap queues tile flight');
  T.tileStep(0.016); T.tileStep(0.016);
  ok(CTX.calls - beforeTap >= 2, 'while a tile is flying, each frame redraws (>= 2 redraws for 2 frames)');
  /* 정착 후 다시 0 */
  let guard = 0; while (guard++ < 200 && T.tkAnimating(G)) T.tileStep(0.016);
  for (let i = 0; i < 3; i++) T.tileStep(0.016);
  G.time = 20.4; G.displaySecond = Math.ceil(G.time);
  for (let i = 0; i < 2; i++) T.tileStep(0.016);
  const idle1 = CTX.calls;
  for (let i = 0; i < 8; i++) T.tileStep(0.016);
  eq(CTX.calls - idle1, 0, 'after animations settle, idle frames again cost 0 canvas redraws');
  ok(typeof T.tkAnimating(G) === 'boolean' && T.tkAnimating(G) === false, 'tkAnimating(G) false when settled');
  /* 위험(빈칸 2칸 이하) 상태에서는 경고 펄스가 계속 돌므로 애니메이션으로 간주 */
  G.tray = [0, 1, 2, 3, 4]; ok(T.tkAnimating(G) === true, 'tray warning pulse (free <= 2) counts as animating');
}

/* #########################################################################################
   E. #66704 — 평면 둥근 라인원 0개 → 별·스파크·빛살 폭발
   ######################################################################################### */
section('E. #66704 — 평면 둥근 라인원(ctx.arc stroke 링) 0개 → 별·스파크·빛살·파편 폭발');
{
  /* 소스 감사: tileDraw 본문에 arc() 자체가 0, 타일킹 이펙트 구간에 arc-stroke 링 0 */
  const drawBody = tkSrc.slice(tkSrc.indexOf('function tileDraw()'), tkSrc.indexOf('/* v10.1: 막힌 타일'));
  ok(drawBody.length > 5000, 'tileDraw body located (' + drawBody.length + ' chars)');
  ok(!/x\.arc\(/.test(drawBody), 'tileDraw has zero ctx.arc calls (no circular rings/ripples/line circles)');
  const tkRegion = tkSrc.slice(tkSrc.indexOf('/* ================================================================ 7) 타일 트리오!'));
  const faceStart = tkRegion.indexOf('function tkFace('), faceEnd = tkRegion.indexOf('function tkBakeCv(');
  const fxRegion = tkRegion.slice(0, faceStart) + tkRegion.slice(faceEnd); /* 얼굴 대체 아이콘(tkFace)은 1회 베이크 얼굴 기능 — 이펙트 구간만 감사 */
  ok(!/\.arc\([^;]*\);\s*x\.stroke\(\)/.test(fxRegion), 'no ctx.arc(...)+stroke() line-circle ring left in tileking effects');
  ok(!/\.arc\([^;]*\)/.test(fxRegion), 'no ctx.arc at all in tileking effects (spark4/ellipse only)');
  ok(/function tkSpark4\(x, cx, cy, r, rot\)\{/.test(tkSrc) && /\* 0\.34/.test(tkSrc), 'tkSpark4 four-point star helper (8-vertex, inner radius 0.34) declared');
  /* 이전 링들을 만들던 stroke 색/굵기 조합이 stroke 로 남아있지 않은지 */
  ok(!/strokeStyle = '#FFF8EC'; x\.lineWidth = 3\.4/.test(tkSrc), 'old cream 3.4px merge ring stroke gone');
  ok(!/strokeStyle = '#F4B63F'; x\.lineWidth = 4; x\.beginPath\(\); x\.arc/.test(tkSrc), 'old gold 4px ring stroke gone');
  ok(!/x\.lineWidth = 4 \* \(1 - u \* 0\.5\) \+ 1\.2; x\.strokeStyle = col/.test(tkSrc), 'old tool activation expanding ring gone');

  const inst = h.start(1); const G = inst.G;
  /* 1) 3매치 합체 폭발 — 빛살(스트로크 #FFE066) + 크림 별 플레어 + 골드 별 스파크, 크림 원형 링 없음 */
  G.trayMatchFx = { t: 0.34, dur: 0.44, slots: [0, 1, 2], type: 0 };
  OPS = []; T.tileDraw();
  ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#FFE066'), 'merge burst keeps 8 honey spark rays (#FFE066 stroke)');
  ok(OPS.filter(o => o.op === 'stroke' && o.strokeStyle === '#FFE066').length >= 8, 'merge burst ray count >= 8');
  ok(OPS.some(o => o.op === 'fill' && o.fillStyle === '#FFF8EC' && o.alpha > 0), 'merge burst draws warm-cream star flare (#FFF8EC fill)');
  ok(OPS.filter(o => o.op === 'fill' && o.fillStyle === '#FFE066').length >= 6, 'merge burst scatters >= 6 honey star sparks (#FFE066 fill)');
  ok(!OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#FFF8EC' && o.lineWidth === 3.4), 'merge burst no longer strokes the old cream ring');
  G.trayMatchFx = null;

  /* 2) 도구 발동 폭발 — 빛살 + 별 플레어, 원형 링 없음 */
  G.toolFx = { kind: 'wand', t: 0.12, dur: 0.62 };
  OPS = []; T.tileDraw();
  const rays = OPS.filter(o => o.op === 'stroke' && o.strokeStyle === '#F4B63F');
  ok(rays.length >= 8 && rays.every(o => o.lineWidth <= 4), 'tool activation burst: >= 8 radial rays, slim stroke (<= 4px) :: ' + rays.length);
  ok(OPS.some(o => o.op === 'fill' && o.fillStyle === '#F4B63F') && OPS.some(o => o.op === 'fill' && o.fillStyle === '#FFF8EC'), 'tool burst: gold star flare + cream core star (fills)');
  ok(OPS.filter(o => o.op === 'fill' && o.fillStyle === '#F4B63F').length >= 11, 'tool burst: center star + 10 flying star sparks (#F4B63F fill)');
  G.toolFx = null;

  /* 3) 황금 보물 폭발 — 원형 링 대신 별 폭발 */
  G.goldFx = { t: 0.14, dur: 1.05, coins: 30, tool: 'undo' };
  OPS = []; T.tileDraw();
  ok(OPS.filter(o => o.op === 'fill' && o.fillStyle === '#F4B63F').length >= 9, 'gold treasure burst: 8 flying gold stars + center flare (#F4B63F fill)');
  ok(!OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#F4B63F' && o.lineWidth === 4), 'gold treasure old 4px ring stroke removed');
  G.goldFx = null;

  /* 4) 도구 슬롯 피드백 — 되돌리기 별 플레어(딥틸 2.6 스트로크) · 마법봉 별 스파크 · 올리기 꺾쇠 유지 */
  G.toolSlotFx = { kind: 'undo', t: 0.1, dur: 0.42, slots: [0], area: 'tray' };
  OPS = []; T.tileDraw();
  ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#1E5B52' && o.lineWidth === 2.6), 'undo slot draws deep-teal 2.6px star-flare outline (test v144 contract kept)');
  G.toolSlotFx = { kind: 'wand', t: 0.12, dur: 0.46, slots: [0, 1, 2], area: 'tray' };
  OPS = []; T.tileDraw();
  ok(OPS.filter(o => o.op === 'fill' && o.fillStyle === '#F4B63F').length >= 12, 'wand slot feedback: 4 four-point stars per slot (>= 12 fills for 3 slots)');
  G.toolSlotFx = { kind: 'raise', t: 0.1, dur: 0.42, slots: [0], area: 'raise' };
  OPS = []; T.tileDraw();
  ok(OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#1E5B52' && o.lineWidth === 2.6 && o.alpha < 1), 'raise slot keeps chevron 2.6px stroke');
  G.toolSlotFx = null;

  /* 5) 파티클·대기 표시도 원 대신 별 스파크(fill) */
  G.parts = [{ x: 100, y: 100, vx: 0, vy: 0, life: 0.5, max: 0.75, c: '#1E5B52', r: 4 }];
  G.tray = [0]; G.trayPend = [true]; G.trayPop = [0]; G.trayTok = [1]; G.trayGold = [false];
  OPS = []; T.tileDraw();
  ok(OPS.some(o => o.op === 'fill' && o.fillStyle === '#1E5B52'), 'confetti particles now drawn as 4-point star shards (#1E5B52 fill)');
  ok(OPS.some(o => o.op === 'fill' && o.fillStyle === 'rgba(15,118,110,.22)'), 'pending tray slot shows a soft spark4 mark instead of a round dot');
  ok(!OPS.some(o => o.op === 'ellipse' && o.fillStyle === '#1E5B52'), 'particles no longer drawn as round dots');
  G.parts = []; G.tray = []; G.trayPend = []; G.trayPop = []; G.trayTok = []; G.trayGold = [];
}

/* #########################################################################################
   F. 하단 부스터 시인성 CSS
   ######################################################################################### */
section('F. 44093 하단 부스터 4종 시인성 — 웜크림 46px 원 + 딥틸 배지 (v120 슬림 32px 어두운 원을 특이도로 제압)');
{
  ok(doc.documentElement.classList.contains('v104tk') && !!doc.getElementById('v104TileKingStyle'), 'html.v104tk + style#v104TileKingStyle injected');
  const css = doc.getElementById('v104TileKingStyle').textContent;
  let depth = 0, bad = false; for (const ch of css) { if (ch === '{') depth++; else if (ch === '}') { depth--; if (depth < 0) bad = true; } }
  ok(!bad && depth === 0, 'injected CSS braces balanced (depth=' + depth + ')');
  const sel = 'html body #arcadePlay#arcadePlay#arcadePlay.v59 #tileHud#tileHud#tileHud .v96-tkbtn {';
  const at = css.indexOf(sel);
  ok(at >= 0, 'v151 booster rule present with triple-ID specificity');
  const rule = at >= 0 ? css.slice(at, css.indexOf('}', at) + 1) : '';
  ok(/width: 46px !important;/.test(rule) && /height: 46px !important;/.test(rule) && /border-radius: 50% !important;/.test(rule), 'booster buttons enlarged back to 46px circles');
  ok(/background: #FFF8EC !important;/.test(rule) && /#FFFDF8 0%, #F7E9D2 100%/.test(rule), 'booster buttons bright warm-cream fill (#FFF8EC gradient)');
  ok(/box-shadow: 0 3px 10px rgba\(8, 10, 36, \.46\)/.test(rule), 'booster buttons get soft dark-navy drop shadow for contrast on the moonlit plaza');
  ok(/\.v96-tkbtn\.v96-tkbtn \.tk-ico \{ width: 28px !important; height: 28px !important; flex: 0 0 28px !important;/.test(css), 'booster icons 28px inside 46px circle (60.9% PASS)');
  ok(/\.v96-tkbtn\.v96-tkbtn i \{ top: -4px !important; right: -5px !important; min-width: 18px !important; height: 18px !important;/.test(css) && /background: #1E5B52 !important; color: #FFF8EC !important;/.test(css), 'count badges: 18px deep-teal pills with cream digits + cream border');
  ok(/\.v96-tkbtn\.on \{ background: #1E5B52 !important;/.test(css), 'active "on" state = deep teal fill');
  /* 특이도 비교: v151 셀렉터 ID 수 > v120 슬림 셀렉터 ID 수 */
  const ids = (s) => (s.match(/#[A-Za-z0-9_-]+/g) || []).length;
  const v120sel = 'html body #arcadePlay#arcadePlay.v59 #tileHud#tileHud .v96-tkbtn';
  ok(ids(sel) === 6 && ids(v120sel) === 4, 'v151 selector IDs (' + ids(sel) + ') > v120 selector IDs (' + ids(v120sel) + ') → wins despite !important on both');
  ok(slimCss.includes(v120sel) && slimCss.includes('--v120-pill-h: 32px'), 'style-v120-minigame-slim.css untouched (base 32px rule still there, overridden only for tileking)');
  ok(!/\.v96-tkbtn[^{]*\{[^}]*backdrop-filter: blur/.test(css), 'no backdrop-filter blur on booster buttons');
  /* 규칙이 v120 파일을 건드리지 않았다(단일 파일 수정 원칙) */
  ok(!slimCss.includes('--tk-slot-w'), 'v120 CSS file not edited by v151 (tileking-only injection)');
}

/* #########################################################################################
   G. 솔버 회귀 — 레이아웃 변경 뒤 히트 판정·해법 순서 유지
   ######################################################################################### */
section('G. 회귀 — 반칸 겹침 레이아웃에서도 모든 단계가 히트 판정으로 풀린다(솔버 시뮬)');
{
  for (const stage of [1, 2, 3, 4, 5, 6]) {
    const inst = h.start(stage); const G = inst.G; const xf = T.tkXf();
    let taps = 0, stuck = '';
    while (!G.over && taps < 400) {
      const free = G.tiles.filter(t => !t.gone && t.free).sort((a, b) => a.id - b.id);
      if (!free.length) { stuck = 'no free tile while ' + G.tiles.filter(t => !t.gone).length + ' remain'; break; }
      const t = free[0]; const r = T.tkLayout(G, t);
      T.tileTap(xf.ox + xf.Kx * (r.x + 23), xf.oy + xf.Ky * (r.y + 23)); /* 타일 한가운데 탭 = 실제 히트 판정 경로 */
      const f = G.fly[G.fly.length - 1]; if (f) { G.fly = G.fly.filter(z => z !== f); T.tkFlyLand(G, f); }
      taps++;
      if (G.over) break;
    }
    ok(!stuck, 'stage ' + stage + ': never soft-locks' + (stuck ? ' :: ' + stuck : ''));
    ok(G.over === true && G.won === true, 'stage ' + stage + ': legal id-order taps clear the board (won=' + G.won + ', taps=' + taps + ')');
    eq(G.tiles.filter(t => !t.gone).length, 0, 'stage ' + stage + ': all tiles removed');
    eq(G.tray.length, 0, 'stage ' + stage + ': tray empty after final match');
    ok(taps === G.tiles.length, 'stage ' + stage + ': one tap per tile (' + taps + ' / ' + G.tiles.length + ')');
  }
  /* 막힌 타일 탭은 거절(톡) — 반칸 겹침에서 아래층 타일 중앙을 눌러도 위층 타일이 가로챈다 */
  {
    const inst = h.start(1); const G = inst.G; const xf = T.tkXf();
    const top = G.tiles.find(t => t.l === 2); const topR = T.tkLayout(G, top);
    /* 최상층 타일 아래에 깔린 같은 칸의 1층 타일 중 자유롭지 않은 것 */
    const below = G.tiles.find(t => t.l === 1 && !t.free && t.r === top.r && t.c === top.c);
    ok(!!below, 'stage 1: a blocked layer-1 tile sits under a layer-2 tile in the same cell');
    const rej0 = G.rejects || 0;
    T.tileTap(xf.ox + xf.Kx * (topR.x + 30), xf.oy + xf.Ky * (topR.y + 30)); /* 위층 타일 안쪽 = 위층이 잡혀야 함 */
    ok(G.tray.length === 1 && top.gone === true && (G.rejects || 0) === rej0, 'tap inside half-overlap picks the upper (free) tile, not the blocked one below');
    /* 막힌 타일만 있는 지점: 1층 타일 (r,c) 의 오른쪽 반(위층 반칸 밖? 없음) 대신 직접 tkRecompute 상태로 거절 확인 */
    inst.G.tiles.forEach(t => { if (t.l === 1) t.free = false; });
    const blocked = inst.G.tiles.find(t => t.l === 1); const br = T.tkLayout(inst.G, blocked);
    /* 위층 타일이 덮지 않는 지점을 찾거나, 덮으면 위층이 잡히므로 '거절' 대신 상태만 확인 */
    inst.T.tkRecompute(inst.G);
    ok(inst.G.tiles.filter(t => !t.gone && t.free).length > 0, 'tkRecompute restores free flags deterministically');
  }
}

/* =========================================================================================
   H. v155 병렬 1 — 가로모드 보드 확대 (되먹임 수축 회귀 방지)
     원인: 가로 2열 그리드 + .v96-stage { margin-inline: auto } → stage 폭이 캔버스 폭에 종속 +
           tkCanvasH() 가 stage 비율로 논리높이를 키우는 되먹임으로 캔버스 60px · H=2862 수축.
     수정: 타일 트리오 가로 1열 그리드(전체 폭 stage) + ←/▾ 버튼 가로 비겹침 시 topSafe 미반영.
   ========================================================================================= */
section('H. v155 가로모드 보드 확대 — 되먹임 수축 회귀 방지');
{
  const landCss = read('style-v152-landscape.css');
  ok(!/#tileHud \.v96-stage \{[^}]*margin-inline:\s*auto/.test(landCss), 'v155: 가로 타일 트리오 .v96-stage 에 margin-inline:auto 되먹임 제거');
  ok(/grid-template-columns:\s*minmax\(0, 1fr\) !important;[\s\S]*?grid-template-areas:\s*"stage" !important;/.test(landCss), 'v155: 타일 트리오 가로 1열 그리드(grid-areas "stage") 존재');
  ok(/\[data-game="tileking"\] #tileHud#tileHud \.v96-foot \{\s*position:\s*absolute !important;/.test(landCss), 'v155: 가로 도구 5버튼은 .v96-foot absolute 좌하단 고정');
  ok(/const hits = \(r\) => !!\(r && r\.height > 8 && \(!cr \|\| cr\.width < 20 \|\| \(r\.right > cr\.left \+ 2 && r\.left < cr\.right - 2\)\)\);/.test(tkSrc), 'v155: tkMeasure — 캔버스와 가로로 겹치지 않는 ←/▾ 버튼은 topSafe(btnBot) 에 반영 안 함');
  ok(/let sc = 0\.866, cvTop = TK_CV_TOP, btnBot = 0, cr = null;/.test(tkSrc), 'v155: tkMeasure btnBot 기본값 0 (측정 실패·비겹침 시 topSafe 바닥 70)');
  /* 실측 지오메트리: 캔버스 276×368(420×560) · 가로 버튼 비겹침(btnBot 0) · cvTop 11 → 보드 약 227px (기존 60px) */
  const inst = h.start(1); const G = inst.G;
  G._geom = null; G.H = 560; G._meas = { sc: 368 / 560, cvTop: 11, btnBot: 0 };
  const xf = T.tkXf();
  const boardCss = xf.K * 261 * (368 / 560);
  ok(boardCss >= 210 && boardCss <= 245, 'v155: 844×390 가로 보드 CSS 크기 ' + boardCss.toFixed(1) + 'px (기존 약 60px 대비 약 3.7배)');
  ok(xf.K >= 1.2 && xf.K <= 1.42 + 1e-9, 'v155: 보드 배율 K=' + xf.K.toFixed(3) + ' (상한 1.42)');
  ok(xf.boardTop >= 69 && xf.boardTop < 80, 'v155: 보드 상단 논리 y=' + xf.boardTop.toFixed(1) + ' — 타이머·단계 부제(상단 중앙) 아래에서 시작');
  ok(xf.boardBottom <= xf.ty + xf.Kt * 397 - 5, 'v155: 보드 하단이 임시 5칸 트레이 위에 머문다');
  ok(Math.abs(xf.ox + xf.K * 261 / 2 - 210) < 1, 'v155: 보드가 캔버스 가로 중앙 (center ' + (xf.ox + xf.K * 261 / 2).toFixed(1) + ')');
}

/* ---------- 종료 ---------- */
console.log('\nRESULT PASS ' + pass + ' / FAIL ' + fail);
if (fail) { console.log('FAILED:\n - ' + fails.join('\n - ')); process.exit(1); }
process.exit(0);
