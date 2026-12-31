/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 신규 미니게임 A
   1) 펫 붕어빵 타이쿤  2) 펫 블럭 블라스트  3) 펫 애로우 이스케이프  4) 펫 포션 소트 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const P = V96.palette;

/* ================================================================ 공용 게임 런타임 */
const RT = V96.rt = { active: null, G: null, fitList: [] };
V96.mkHud = function(id, title, sub, extraHead){
  let root = document.getElementById(id); if (root) return root;
  root = document.createElement('div'); root.id = id; root.className = 'v96-hud arc-hud v96-theme-' + id;
  root.innerHTML =
    '<div class="v96-screen">' +
      '<div class="v96-head">' +
        '<button type="button" class="v96-exit" data-v96-exit="1">나가기</button>' +
        '<div class="v96-title"><b>' + title + '</b><span>' + sub + '</span></div>' +
        '<div class="v96-scorebox"><b class="v96-score">0</b><small class="v96-goal">/ 0</small><span class="v96-tag"></span></div>' +
      '</div>' +
      '<div class="v96-subhead">' + (extraHead || '') + '</div>' +
      '<div class="v96-stage"></div>' +
      '<div class="v96-foot"></div>' +
    '</div>';
  (document.getElementById('arcadePlay') || document.body).appendChild(root);
  root.querySelector('[data-v96-exit]').addEventListener('click', () => { try { UI.arcade.exitGameToHub(); } catch (e) {} });
  return root;
};
V96.mountCanvas = function(root, W_, H_, cls){
  const stage = root.querySelector('.v96-stage');
  let cv = stage.querySelector('canvas');
  if (!cv) { cv = document.createElement('canvas'); cv.className = 'v96-cv ' + (cls || ''); stage.appendChild(cv); }
  cv.style.aspectRatio = W_ + ' / ' + H_;
  cv._lw = W_; cv._lh = H_;
  return cv;
};
V96.fitCanvas = function(cv, W_, H_){
  const st = cv.parentElement; if (!st) return;
  const rw = st.clientWidth - 6, rh = st.clientHeight - 6; if (rw < 10 || rh < 10) return;
  const s = Math.min(rw / W_, rh / H_);
  cv.style.width = Math.max(60, Math.floor(W_ * s)) + 'px'; cv.style.height = Math.max(60, Math.floor(H_ * s)) + 'px';
};
V96.bindTap = function(cv, W_, H_, onDown, onMove, onUp){
  if (cv._v96bound) return; cv._v96bound = true;
  const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W_, y: (e.clientY - r.top) / r.height * H_ }; };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) {} const p = pt(e); if (RT.onDown) RT.onDown(p.x, p.y, e); });
  cv.addEventListener('pointermove', (e) => { if (RT.onMove) { const p = pt(e); RT.onMove(p.x, p.y, e); } });
  cv.addEventListener('pointerup', (e) => { if (RT.onUp) { const p = pt(e); RT.onUp(p.x, p.y, e); } });
  cv.addEventListener('pointercancel', (e) => { if (RT.onUp) { const p = pt(e); RT.onUp(p.x, p.y, e); } });
};
V96.ctxOf = function(cv, W_, H_, capDpr){
  /* v151: 선택 4번째 인자 capDpr — 게임별 DPR 상한(기본 2, 타일 트리오는 1.5) */
  const dpr = Math.min(capDpr || 2, window.devicePixelRatio || 1);
  const pw = Math.round(W_ * dpr), ph = Math.round(H_ * dpr);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return x;
};
V96.startLoop = function(id, G, step){
  G._raf && cancelAnimationFrame(G._raf);
  RT.G = G; RT.active = id;
  let last = performance.now();
  const frame = (ts) => {
    if (!G.active || W.arcade.active !== id) { G._raf = null; return; }
    let dt = (ts - last) / 1000; last = ts; if (!(dt > 0)) dt = 0.016; if (dt > 0.05) dt = 0.05;
    if (W.arcade.paused) { G._raf = requestAnimationFrame(frame); return; }
    /* v147: 포식 히트스탑 — 오션 먹방! 이 큰 한입 순간 세팅한 G.hitstopT(25~40ms) 동안 월드 스텝을 건너뛴다(화면은 그대로) */
    if (G.hitstopT > 0) { G.hitstopT = Math.max(0, G.hitstopT - dt); G._raf = requestAnimationFrame(frame); return; }
    G.t += dt;
    try { if (G._forceEnd && !G.over) { const a = G._forceEnd; G._forceEnd = null; V96.end(id, G, Object.assign({ win: true, stage: G.stage || 1, stars: 3, coins: 120, xp: 24, score: 999, maxCombo: 5 }, a)); } else step(dt); } catch (e) { console.error('[v96 ' + id + ']', e); }
    G._raf = requestAnimationFrame(frame);
  };
  G._raf = requestAnimationFrame(frame);
};
V96.end = function(id, G, r){
  if (G.over) return G.res || null;
  G.over = true;
  const res = D.arcadeResult(id, r) || {};
  G.res = res; G.won = !!r.win; W.arcade.lastResult = res;
  if (r.win) { V96.sfx('win'); V96.confetti(G.root || document.body, 44); } else V96.sfx('err');
  setTimeout(() => { try { if (typeof W.onArcadeEnd === 'function') W.onArcadeEnd(id, res); } catch (e) {} }, r.win ? 520 : 320);
  return res;
};
/* 공통 라운드 백드롭 (원색 버스트 + 물방울/별) */
V96.backdrop = function(x, W_, H_, pal, t){
  const g = x.createLinearGradient(0, 0, 0, H_); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]); x.fillStyle = g; x.fillRect(0, 0, W_, H_);
  // 선버스트 레이
  x.save(); x.translate(W_ / 2, H_ * 0.42); x.globalAlpha = 0.16; x.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) { x.rotate(TAU / 12 + (t || 0) * 0.04); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, Math.max(W_, H_) * 0.9, -0.13, 0.13); x.closePath(); x.fill(); }
  x.restore();
  x.save(); x.globalAlpha = 0.12; x.fillStyle = '#ffffff';
  for (let i = 0; i < 16; i++) { const px = ((i * 97) % W_); const py = ((i * 151 + (t || 0) * 12 * (i % 3 + 1)) % H_); const r = 3 + (i % 4) * 2; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
  x.restore();
};
/* 공통 라운드 사각형 */
V96.rr = function(x, px, py, w, h, r){ if (!(w > 0) || !(h > 0)) return; r = Math.max(0, Math.min(r, w / 2, h / 2)); x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); };
/* 글로시 타일 (잉크 외곽 + 상단 하이라이트 + 하단 베벨) */
V96.glossy = function(x, px, py, w, h, r, base, light, dark){
  V96.rr(x, px, py + 3, w, h, r); x.fillStyle = dark || 'rgba(20,16,40,.45)'; x.fill();
  V96.rr(x, px, py, w, h, r); x.fillStyle = base; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke();
  V96.rr(x, px + 4, py + 4, w - 8, Math.max(4, h * 0.34), Math.max(2, r - 2)); x.fillStyle = light || 'rgba(255,255,255,.42)'; x.fill();
};
/* 원형 버튼 탭 판정 */

function v96ActiveCanvas(){
  const map = { bungeo: 'bungeoHud', blockblast: 'blockHud', arrow: 'arrowHud', potionsort: 'potionHud', helix: 'helixHud', tidy: 'tidyHud', tileking: 'tileHud' };
  const id = W.arcade && W.arcade.active; const hid = map[id];
  let cv = hid ? document.querySelector('#' + hid + ' .v96-cv') : null;
  if (!cv) cv = document.querySelector('.v96-hud.on .v96-cv');
  return cv;
}

function inRect(px, py, x, y, w, h){ return px >= x && px <= x + w && py >= y && py <= y + h; }

/* ================================================================ 1) 펫 붕어빵 타이쿤 — 원조 『붕어빵 타이쿤2+』 풀 리메이크 (v9.8) */
const BF = { G: null };
const BF_FILL = [
  { id: 'bean',    ko: '팥',      color: '#b23a2a', light: '#e8735c' },
  { id: 'custard', ko: '커스터드', color: '#ffc83d', light: '#fff0a8' },
  { id: 'cheese',  ko: '치즈',     color: '#ff9a1f', light: '#ffd58a' }
];
const BF_FACE = ['#FFF1C9', '#FFD9C0', '#FFE0E8', '#D8F0FF', '#E6FFD8', '#F1E0FF'];
const BF_LAY = {
  W: 420, H: 560,
  /* v10.4: 손님 카드를 104px 로 키워 초상화 1.43배 — 타이머(1~9) → 말풍선 띠(11~29) → 카드(32~136) → 황금 배너 띠(136~156) → 철판(156~472) */
  timer: { x: 20, y: 1, w: 380, h: 8 },
  cust: { x0: 14, y: 32, w: 122, h: 100, gap: 6 },
  bubble: { cy: 20, h: 18 },
  banner: { cy: 144, h: 24 },
  pan: { x: 14, y: 156, w: 392, h: 316 },
  pump: { x: 10, y: 482, w: 112, h: 66 },
  kettle: { cx: 148, cy: 519, s: 46 },
  bag: { cx: 220, cy: 518, w: 60, h: 70 },
  bean: { cx: 276, cy: 522, s: 38 },
  bonus: { x: 298, y: 482, w: 112, h: 66 }
};
/* v10.4: 손님 대사 풀 — 매 손님마다 랜덤, 같은 대사 연속 방지 */
const BF_LINES = {
  order: ['따끈한 {f} {n}개요!', '{f} 주세요~ 추워요!', '배고파요, {f} {n}개!', '여긴 {f} 맛집이죠?', '김 모락모락 {f} {n}개!'],
  hurry: ['아직 안 익었어요?', '손 시려요~ 빨리요!', '냄새는 좋은데 언제 나와요~', '어이쿠 배고파!'],
  happy: ['와 황금빛이다!', '최고! 또 올게요!', '겉바속촉 완벽해요!', '뜨끈뜨끈 행복해요~'],
  bonus: ['헉 덤까지? 복 받으세요!', '사장님 인심 최고!'],
  angry: ['너무 오래 기다렸어요!', '다음엔 빨리 주세요!', '아 늦네 간다!', '딴 데 간다!', '내 붕어빵!!'],
  raw: ['이건 설익었잖아!'],
  burnt: ['탄 걸 주면 어떻게!!']
};
let _bfLastLine = '';
function bfPickLine(kind, vars){
  const arr = BF_LINES[kind] || BF_LINES.order; let s = arr[0];
  for (let tries = 0; tries < 6; tries++) { s = arr[(Math.random() * arr.length) | 0]; if (s !== _bfLastLine || arr.length === 1) break; }
  _bfLastLine = s;
  if (vars) s = s.replace('{f}', vars.f).replace('{n}', vars.n);
  return s;
}
/* P1-12: cube-pet residents, three expressions each; only fully loaded additional characters enter the pool. */
const BF_FACES = ['a','b','c','d','e','f','g','h','i','j','k','l'];
const BF_EXPRESSIONS = ['wait','happy','angry'];
/* v10.7: 붕어빵 리그 아트팩(assets/artpack/rig — 3D 클레이 통일) + 겨울 인간 손님 상체 멀티파츠(v106-bungeo-anim, G/H/I) */
const BF_RIG_IMG = {};
function bfRigImg(n){
  let im = BF_RIG_IMG[n];
  if (!im) { im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = 'assets/artpack/rig/' + n + '.webp' + '?v=37'; BF_RIG_IMG[n] = im; }
  return im;
}
const BF_RIG_PRE = ['kettle', 'bean_bowl', 'cream_bowl', 'flour_puff', 'pour_1', 'pour_2', 'pour_3'];
/* v10.8(#45680): 붕어빵 남은 옛 스프라이트 → MASTER ARTPACK 3D 클레이 통일 버전으로 교체 (동일 규격) */
try {
  if (V96._mgImg) {
    const _apAlias = { 'bungeo-mold-cut': 'assets/artpack/griddle/four_cavity.webp', 'bungeo-burnt': 'assets/artpack/mechanics/burnt_pastry.webp', 'bungeo-bag': 'assets/artpack/extras/pastry_bag.webp' };
    [0, 45, 90, 135, 180].forEach(a => { _apAlias['v112-motion/flip-' + a] = 'assets/artpack/rig/flip_' + a + '.webp'; });
    Object.keys(_apAlias).forEach(k => { if (V96._mgImg[k]) return; const im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = _apAlias[k] + '?v=37'; V96._mgImg[k] = im; });
  }
} catch (e) {}
const BF_ANIM_BASE = 'assets/minigames/v106-bungeo-anim/';
const BF_ANIM_IMG = {};
function bfAnimImg(file){
  let im = BF_ANIM_IMG[file];
  if (!im) { im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = BF_ANIM_BASE + file + '.png' + '?v=37'; BF_ANIM_IMG[file] = im; }
  return im;
}
const BF_RIG_KEYS = ['g', 'h', 'i'];
/* 240×240 휴식 캔버스 기준 파츠 좌표(parts-meta.json) — [x, y, w, h, pivotX, pivotY], 몸통 아래 중앙 (120,236) 앵커 */
const BF_RIG_PARTS = {
  g: { name: '라이더',    body: [76, 84, 87, 131, 120, 236], armL: [52, 99, 29, 138, 81, 113], armR: [154, 98, 34, 139, 155, 113], head: [83, 3, 74, 92, 120, 91] },
  h: { name: '뽀글파마',  body: [68, 85, 97, 152, 120, 236], armL: [48, 103, 33, 128, 78, 114], armR: [151, 103, 40, 128, 153, 114], head: [68, 3, 103, 103, 117, 102] },
  i: { name: '곰아저씨',  body: [58, 70, 123, 167, 120, 236], armL: [38, 98, 43, 136, 77, 112], armR: [166, 98, 35, 136, 168, 112], head: [80, 3, 81, 94, 120, 96] }
};
function bfRigReady(k){
  const p = BF_RIG_PARTS[k]; if (!p) return false;
  return ['body', 'arm-l', 'arm-r', 'head'].every(r => { const im = bfAnimImg(k + '-' + r); return !!(im && im.complete && im.naturalWidth > 0); });
}
function bfAnimPreload(){ try { BF_RIG_KEYS.forEach(k => ['body', 'head', 'arm-l', 'arm-r'].forEach(r => bfAnimImg(k + '-' + r))); } catch (e) {} }
const bfAvailableFaces = () => {
  const out = BF_FACES.filter((id, i) => i < 6 || BF_EXPRESSIONS.every(e => V96.mgReady('v101-bungeo-cust/cust-' + id + '-' + e)));
  /* v10.7: 파츠가 모두 로드되면 G/H/I 겨울 인간 손님(리깅 모션)도 대표 손님으로 합류 */
  BF_RIG_KEYS.forEach(k => { if (bfRigReady(k)) out.push('rig-' + k); });
  return out;
};
function bfNewFace(G, slot){
  const used = new Set((G && G.cust ? G.cust : []).filter((c,i)=>c&&i!==slot).map(c=>c.face));
  const pool = bfAvailableFaces().filter(id => !used.has(id));
  const choices = pool.length ? pool : bfAvailableFaces();
  return choices[Math.floor(Math.random() * choices.length)] || 'a';
}
/* v10.8-dev/pickle-bungeo-tech: 그리지 않는 스프라이트(bungeo-gold · bungeo-bg.jpg JS Image) 프리로드 제거 —
   배경은 .v96-stage CSS url(bungeo-bg.jpg), 금빛 붕어빵은 MG_NAMES 의 bungeo-golden 만 그린다. */
const BF_PRELOAD = ['bungeo-bag','bungeo-kettle','bungeo-bean',
  ...BF_FACES.flatMap(id=>BF_EXPRESSIONS.map(e=>'v101-bungeo-cust/cust-'+id+'-'+e)),
  ...[0,45,90,135,180].map(a=>'v112-motion/flip-'+a)];
/* v10.8-dev/pickle-bungeo-tech: 캔버스 CSS 크기 재맞춤(회전·리사이즈) — 리스너는 1회만 등록해 재입장마다 쌓이지 않게 */
let _bfResizeBound = false;
function bfFitOnResize(){ const G = BF.G; if (!G || !G.active || !G.cv) return; try { V96.fitCanvas(G.cv, G.W, G.H); } catch (e) {} }
D.bungeoStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const molds = n === 1 ? 4 : n === 2 ? 6 : n === 3 ? 9 : 12;
  const cols = molds === 4 || molds === 6 ? 2 : 3;
  const rows = molds / cols;
  return {
    n, molds, cols, rows,
    time: 46 - Math.min(10, Math.floor(n * 0.25)) + (n <= 2 ? 4 : 0),
    goal: 480 + n * 190,
    centerMul: 1.25,
    /* v10.4: 굽기 템포 — 스테이지 1~2는 1.42~1.36배 여유, 3~4는 점진 가속 */
    tempo: n <= 1 ? 1.42 : n === 2 ? 1.36 : n === 3 ? 1.18 : n === 4 ? 1.02 : Math.max(0.82, 1.02 - (n - 4) * 0.03),
    seed: 7000 + n * 41
  };
};
/* 가운데 칸 = 가장자리가 아닌 안쪽 칸 (25% 빠른 가열) */
function bfCenterFlags(cols, rows){
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const rowC = rows >= 3 && r > 0 && r < rows - 1;
    const colC = cols >= 3 ? (c > 0 && c < cols - 1) : true;
    out.push(rowC && colC);
  }
  return out;
}
function bfCustPos(k){ const L = BF_LAY.cust; return { x: L.x0 + k * (L.w + L.gap) + L.w / 2, y: L.y + 42 }; }
function bfCvToScreen(G, cx, cy){
  try { const r = G.cv.getBoundingClientRect(); return { x: r.left + cx / G.W * r.width, y: r.top + cy / G.H * r.height }; } catch (e) { return { x: cx, y: cy }; }
}
function bfAddPop(G, x, y, text, c, life, size){ G.pops.push({ x, y, text: String(text), c: c || '#fff', t: 0, life: life || 0.8, size: size || 0 }); if (G.pops.length > 16) G.pops.shift(); }
function bfAddScore(G, pts){ const p = Math.round(pts * (G.feverT > 0 ? 2 : 1)); G.score += p; return p; }
function bfMaybeFever(G){
  if (G.feverT <= 0 && G.combo > 0 && G.combo % 5 === 0) {
    G.feverT = 6.5; G.feverN++;
    try { V96.fever(G.root, true, '붕어빵 러시 ×2 · 뒤집기 창 넓어짐!'); } catch (e) {}
  }
}
function bfBurst(G, cx, cy, cols, n){
  for (let k = 0; k < n; k++) G.parts.push({ x: cx, y: cy, vx: rnd(-120, 120), vy: rnd(-180, -30), life: 0.65, max: 0.65, c: cols[k % cols.length], r: rnd(2, 4.5) });
}
function bfFlyFish(G, x0, y0, to, fish, onArrive, dur, trail){
  G.fly.push({ x0, y0, x1: to.x, y1: to.y, t: 0, dur: dur || 0.42, fish, onArrive: onArrive || null, trail: !!trail, emit: 0 });
}
function bfNewCustomer(G, slot, instant){
  const n = G ? G.stage : 1;
  const maxNeed = n <= 1 ? 2 : 3;
  const need = 1 + ((Math.random() * maxNeed) | 0);
  const flavor = (Math.random() * 3) | 0;
  const patMax = (17 - Math.min(6, n * 0.4)) * (0.85 + Math.random() * 0.3);
  const p = bfCustPos(slot);
  return {
    slot, flavor, need, got: 0, patMax, patience: 1, state: 'wait', t: 0,
    face: bfNewFace(G, slot), fc: (Math.random() * BF_FACE.length) | 0,
    cx: p.x, cy: p.y, bounce: 0, shake: 0, enter: instant ? 0 : 1,
    bubble: { text: bfPickLine('order', { f: BF_FILL[flavor].ko, n: need }), t: instant ? -0.1 : -0.35 }, steam: 0, flash: 0, happyFlash: 0
  };
}
function bungeoStart(stage){
  if (BF.G) {
    BF.G.active = false;
    if (BF.G._raf) { try { cancelAnimationFrame(BF.G._raf); } catch (e) {} BF.G._raf = null; }
    if (BF.G._fitT) { try { clearTimeout(BF.G._fitT); } catch (e) {} BF.G._fitT = null; }
    BF.G._el = null;
  }
  const cfg = D.bungeoStage(stage);
  const root = V96.mkHud('bungeoHud', '펫 붕어빵 타이쿤', '반죽 → 뒤집기 → 반짝일 때 꺼내기', '');
  root.classList.remove('v96-fever');
  const W_ = BF_LAY.W, H_ = BF_LAY.H;
  const cv = V96.mountCanvas(root, W_, H_);
  try { BF_PRELOAD.forEach(n => V96.mgImg(n)); } catch (e) {}
  try { BF_RIG_PRE.forEach(n => bfRigImg(n)); bfAnimPreload(); } catch (e) {}
  const G = BF.G = {
    id: 'bungeo', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false,
    score: 0, time: cfg.time, combo: 0, bestCombo: 0, feverT: 0, feverN: 0,
    fillIdx: 0, orderDone: 0, molds: [], cust: [], bag: [], fly: [], parts: [], pops: [], hearts: [], pours: [], dollops: [],
    res: null, goldenN: 0, burntN: 0, rawN: 0, servedN: 0, completedN: 0, angryN: 0, bonusN: 0, pumpN: 0,
    heat: 0.78, speed: 1.263, pumpCd: 0, pumpAnim: 0, bonusCd: 0, kettleTilt: 0, bagPulse: 0, shake: 0, snow: [],
    banner: null, hitstopT: 0
  };
  const centers = bfCenterFlags(cfg.cols, cfg.rows);
  for (let i = 0; i < cfg.molds; i++) G.molds.push({ st: 'empty', t: 0, flipAt: 0, doneAt: 0, fill: null, quality: null, wob: 0, pop: 0, flipT: 0, flipAnim: 0, flipFlash: 0, snapT: 0, center: centers[i], heatMul: centers[i] ? cfg.centerMul : 1 });
  if (cfg.molds === 4) {
    const h = 316, w = h * 550 / 640;
    const pan = { x: (W_ - w) / 2, y: 156, w, h };
    const sc = w / 550; const cav = [[158, 165], [395, 165], [158, 340], [395, 340]];
    G.pan = pan; G.grid = { cols: 2, rows: 2, x: pan.x, y: pan.y, w, h, pan: true };
    const mw = 238 * sc, mh = 176 * sc;
    G.moldRect = (i) => { const c = cav[i % 4]; const cx = pan.x + c[0] * sc, cy = pan.y + c[1] * sc; return { x: cx - mw / 2, y: cy - mh / 2, w: mw, h: mh, cx, cy }; };
  } else {
    const cols = cfg.cols, rows = cfg.rows;
    const gx = 20, gy = 158, gw = W_ - gx * 2, gh = 306;
    const cw = gw / cols, ch = gh / rows;
    G.grid = { cols, rows, x: gx, y: gy, w: gw, h: gh, pan: false };
    G.moldRect = (i) => { const r = (i / cols) | 0, c = i % cols; const cx = gx + c * cw + cw / 2, cy = gy + r * ch + ch / 2; return { x: cx - cw / 2 + 4, y: cy - ch / 2 + 3, w: cw - 8, h: ch - 6, cx, cy }; };
  }
  for (let k = 0; k < 3; k++) G.cust.push(bfNewCustomer(G, k, true));
  for (let i = 0; i < 16; i++) G.snow.push({ x: Math.random() * W_, y: Math.random() * 130, r: 1 + Math.random() * 2, v: 8 + Math.random() * 14, ph: Math.random() * TAU });
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.goal;
  const sub = root.querySelector('.v96-subhead');
  sub.innerHTML = '<div class="v96-fills">' + BF_FILL.map((f, i) => '<button type="button" class="v96-fill' + (i === 0 ? ' on' : '') + '" data-fill="' + i + '" style="--fc:' + f.color + '"><i></i>' + f.ko + '</button>').join('') + '</div>' +
    '<div class="v96-vip" style="--fc:#FFC83D"><b>콤보</b><span><em id="bfCombo">×0</em></span></div>';
  sub.querySelectorAll('[data-fill]').forEach(b => b.addEventListener('click', () => { G.fillIdx = +b.getAttribute('data-fill'); sub.querySelectorAll('[data-fill]').forEach(q => q.classList.toggle('on', q === b)); V96.sfx('select'); }));
  root.querySelector('.v96-foot').innerHTML = '<span>① 틀 탭 = 반죽 → ② 노란 링에서 탭 = 뒤집기 → ③ 반짝일 때 탭 = 황금 붕어빵! · 펌프질로 화력 유지 · 불꽃 칸은 25% 빠름 · 남는 빵은 덤 1개</span>';
  /* v10.8-dev/pickle-bungeo-tech: 프레임마다 하던 querySelector 3회 제거 — HUD 요소 참조를 시작 때 캐시 */
  G._el = { score: root.querySelector('.v96-score'), tag: root.querySelector('.v96-tag'), combo: root.querySelector('#bfCombo') };
  RT.active = 'bungeo'; RT.onDown = (x, y) => bungeoTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  if (!_bfResizeBound) { _bfResizeBound = true; try { window.addEventListener('resize', bfFitOnResize); window.addEventListener('orientationchange', bfFitOnResize); } catch (e) {} }
  V96.fitCanvas(cv, W_, H_);
  G._fitT = setTimeout(() => { G._fitT = null; if (G.active && BF.G === G) V96.fitCanvas(cv, W_, H_); }, 60);
  V96.startLoop('bungeo', G, (dt) => bungeoStep(dt));
}
function bungeoTap(x, y){
  const G = BF.G; if (!G || !G.active || G.over) return;
  const pm = BF_LAY.pump, bn = BF_LAY.bonus;
  if (inRect(x, y, pm.x, pm.y, pm.w, pm.h)) { bfPump(G); return; }
  if (inRect(x, y, bn.x, bn.y, bn.w, bn.h)) { bfBonus(G); return; }
  for (let i = 0; i < G.molds.length; i++) { const r = G.moldRect(i); if (inRect(x, y, r.x, r.y, r.w, r.h)) { bungeoMoldTap(i); return; } }
}
function bfPump(G){
  if (G.over || G.pumpCd > 0) return;
  G.pumpCd = 0.09; G.pumpAnim = 1; G.pumpN++;
  G.heat = Math.min(1, G.heat + 0.17);
  V96.sfx('pop', 2); V96.haptic(8);
  for (let k = 0; k < 12; k++) G.parts.push({ x: rnd(24, 108), y: rnd(478, 496), vx: rnd(-40, 40), vy: rnd(-190, -70), life: rnd(0.4, 0.8), max: 0.8, c: ['#ffdd55', '#ff9a1f', '#ff5a1f', '#fff3b0'][k % 4], r: rnd(2, 4), g: -20 });
}
function bfBonusReady(G){ return G.bag.some(f => f.quality === 'crisp' || f.quality === 'gold'); }
function bfBonus(G){
  if (G.over || G.bonusCd > 0) return false;
  const idx = G.bag.findIndex(f => f.quality === 'crisp' || f.quality === 'gold');
  if (idx < 0) { V96.sfx('err'); bfAddPop(G, BF_LAY.bonus.x + 56, BF_LAY.bonus.y - 8, '봉투가 비었어요!', '#fff', 0.7); return false; }
  const f = G.bag.splice(idx, 1)[0];
  G.bonusCd = 0.9; G.bonusN++; G.bagPulse = 1;
  let k = 0; for (let j = 0; j < G.cust.length; j++) { if (G.cust[j] && G.cust[j].state === 'wait') { k = j; break; } }
  const c = G.cust[k]; if (!c) return false;
  bfFlyFish(G, BF_LAY.bag.cx, BF_LAY.bag.cy - 10, { x: c.cx, y: c.cy }, f, () => {
    const cc = G.cust[k]; if (!cc || cc.state !== 'wait') return;
    cc.bounce = 1; cc.happyFlash = 1; cc.bubble = { text: bfPickLine('bonus'), t: 0 };
    for (let h = 0; h < 6; h++) G.hearts.push({ x: cc.cx + rnd(-26, 26), y: cc.cy - 8, vy: rnd(-85, -40), vx: rnd(-18, 18), life: 0.9, max: 0.9, s: rnd(7, 12) });
    G.time = Math.min(G.cfg.time + 14, G.time + 2.5);
    G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
    bfAddScore(G, 25);
    bfAddPop(G, cc.cx, cc.cy - 24, '덤 1개! +2.5초', '#ffe14a', 1.0);
    V96.sfx('chime'); V96.haptic(12);
    bfMaybeFever(G);
  }, 0.36);
  return true;
}
function bungeoMoldTap(i){
  const G = BF.G; if (!G || G.over) return; const m = G.molds[i]; if (!m) return;
  const r = G.moldRect(i);
  if (m.st === 'empty') {
    m.st = 'cooking'; m.t = 0; m.fill = G.fillIdx; m.quality = null; m.doneAt = 0; m.dollopDone = false;
    m.flipAt = (2.35 + Math.random() * 0.5) * G.cfg.tempo;
    m.wob = 1; m.pop = 0; m.flipT = 0; m.flipAnim = 0;
    G.kettleTilt = 0.5;
    /* v10.1(36471): 주전자 기울임 + 황금 반죽 줄기 0.3초 붓기 */
    G.pours.push({ i, t: 0, dur: 0.3 });
    V96.sfx('action:batter'); V96.haptic(8);
    bfAddPop(G, r.cx, r.cy - r.h * 0.3, '반죽!', '#fff', 0.65);
    for (let k = 0; k < 5; k++) G.parts.push({ x: r.cx + rnd(-10, 10), y: r.cy + rnd(-6, 6), vx: rnd(-30, 30), vy: rnd(-70, -20), life: 0.4, max: 0.4, c: '#fff3d6', r: rnd(2, 3.5) });
  } else if (m.st === 'cooking') {
    const t = m.t, fa = m.flipAt, tolF = 0.5 * G.cfg.tempo, tolB = 0.45 * G.cfg.tempo;
    if (t >= fa - tolF && t <= fa + tolB) {
      /* v10.4: 260ms 3D 느낌 플립(가로로 접혀 뒷면으로) + 120ms 스냅 반짝임 + pitch 오르는 찰칵 사운드 */
      m.st = 'flipped'; m.t = 0; m.doneAt = (1.85 + Math.random() * 0.45) * G.cfg.tempo; m.flipT = 0.26; m.flipAnim = 0.26; m.flipFlash = 0; m.snapT = 0.12; m.wob = 1;
      V96.sfx('action:griddle'); V96.haptic(14);
      G.kettleTilt = 0;
      bfAddPop(G, r.cx, r.cy - r.h * 0.3 - 8, '뒤집기!', '#ffe14a', 0.65);
    } else if (t < fa - tolF) {
      if (t / fa < 0.33) { bfPopRaw(G, i); }
      else { V96.sfx('err'); m.wob = 0.6; bfAddPop(G, r.cx, r.cy - r.h * 0.3, '아직 익지 않았어!', '#fff', 0.6); }
    } else { bungeoBurn(G, i); }
  } else if (m.st === 'flipped') {
    const p = m.t / m.doneAt;
    if (p >= 0.55 && p < 0.94) { bfPopGolden(G, i); }
    else if (p < 0.55) { V96.sfx('err'); m.wob = 0.5; bfAddPop(G, r.cx, r.cy - r.h * 0.3, '아직 덜 익었어!', '#fff', 0.6); }
    else { bfPopCrisp(G, i); }
  } else if (m.st === 'burnt') {
    bfPopBurnt(G, i);
  }
}
function bungeoBurn(G, i){
  const m = G.molds[i]; if (!m || m.st === 'burnt') return;
  const r = G.moldRect(i);
  m.st = 'burnt'; m.t = 0; m.wob = 1; m.quality = null; m.flipAnim = 0;
  G.combo = 0; G.burntN++;
  V96.sfx('err'); try { bfFizz(); } catch (e) {} V96.haptic(16);
  G.shake = Math.max(G.shake, 0.22);
  bfAddPop(G, r.cx + (i % 2 ? 4 : -4), r.cy - r.h * 0.34, '탔어요!', '#ffd0c0', 0.8);
}
function bfFizz(){ V96.sfx('action:burnt'); }
function bfMoldPopCleanup(m){ m.st = 'empty'; m.t = 0; m.pop = 1; m.wob = 0; m.flipT = 0; m.flipAnim = 0; m.quality = null; }
function bfPopCrisp(G, i){
  const m = G.molds[i]; const r = G.moldRect(i);
  const fish = { flavor: m.fill, quality: 'crisp' };
  bfMoldPopCleanup(m);
  G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
  const pts = bfAddScore(G, 18);
  V96.sfx('coin'); V96.haptic(8);
  bfBurst(G, r.cx, r.cy, ['#ffc83d', '#fff3b0', '#ff8000'], 9);
  bfFlyFish(G, r.cx, r.cy, { x: BF_LAY.bag.cx, y: BF_LAY.bag.cy - 10 }, fish, () => { G.bag.push(fish); G.bagPulse = 1; bfAutoServe(G); }, 0.42);
  bfAddPop(G, r.cx, r.cy - r.h * 0.34 - (i % 2 ? 6 : 0), '+' + pts, '#fff7c0', 0.7);
  bfMaybeFever(G);
}
function bfPopGolden(G, i){
  const m = G.molds[i]; const r = G.moldRect(i);
  const fish = { flavor: m.fill, quality: 'gold' };
  bfMoldPopCleanup(m);
  G.goldenN++; G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
  const pts = bfAddScore(G, 50);
  /* v10.4: 50ms 히트스톱 + 별 스파클 + 올라가는 콤보 화음 + 틀 위 대형 황금 배너(팝업과 절대 안 겹침) */
  G.hitstopT = Math.max(G.hitstopT || 0, 0.05);
  G.banner = { text: '황금 붕어빵!', t: 0, dur: 0.95 };
  V96.sfx('action:baked', G.combo, 1.1);
  V96.haptic([14, 24, 14]);
  bfBurst(G, r.cx, r.cy, ['#FFE14A', '#FFF8C0', '#FFB300', '#FFFFFF'], 24);
  try {
    const FXb = D.FX || window.FX;
    if (FXb && FXb.boom) { const p = bfCvToScreen(G, r.cx, r.cy); FXb.boom({ x: p.x, y: p.y, intensity: 1.05, color: '#FFC83D', kind: 'star', sound: false, spread: 0.75, shakeMs: 120 }); }
  } catch (e) {}
  bfFlyFish(G, r.cx, r.cy, { x: BF_LAY.bag.cx, y: BF_LAY.bag.cy - 10 }, fish, () => { G.bag.push(fish); G.bagPulse = 1; bfAutoServe(G); }, 0.46, true);
  bfAddPop(G, r.cx + (i % 2 ? 6 : -6), r.cy - r.h * 0.34 - (i % 2 ? 10 : 0), '+' + pts, '#ffe14a', 1.0, 22);
  bfMaybeFever(G);
}
function bfPopRaw(G, i){
  const m = G.molds[i]; const r = G.moldRect(i);
  const fish = { flavor: m.fill, quality: 'raw' };
  bfMoldPopCleanup(m);
  G.rawN++; G.combo = 0;
  V96.sfx('err'); V96.haptic(18);
  bfAddPop(G, r.cx, r.cy - 40, '설익었어요!', '#fff', 0.8);
  const c = G.cust[0];
  if (c && c.state === 'wait') bfFlyFish(G, r.cx, r.cy, { x: c.cx, y: c.cy }, fish, () => bfAngryServe(G, 0, 'raw'), 0.42);
}
function bfPopBurnt(G, i){
  const m = G.molds[i]; const r = G.moldRect(i);
  const fish = { flavor: m.fill, quality: 'burnt' };
  m.st = 'empty'; m.t = 0; m.pop = 0.8; m.wob = 0; m.quality = null;
  const c = G.cust[0];
  if (c && c.state === 'wait') bfFlyFish(G, r.cx, r.cy, { x: c.cx, y: c.cy }, fish, () => bfAngryServe(G, 0, 'burnt'), 0.42);
}
function bfAngryServe(G, k, reason){
  const c = G.cust[k]; if (!c || c.state !== 'wait') return;
  c.state = 'angry'; c.t = 0; c.shake = 1; c.steam = 1; c.flash = 1;
  c.patience = Math.max(0, c.patience - 0.34);
  G.combo = 0; G.angryN++;
  c.bubble = { text: reason === 'raw' ? bfPickLine('raw') : reason === 'burnt' ? bfPickLine('burnt') : bfPickLine('angry'), t: 0 };
  c.dirX = k === 0 ? -1 : 1;
  V96.sfx('err'); V96.haptic(24);
  G.shake = Math.max(G.shake, 0.3);
  bfAddPop(G, c.cx, c.cy - 22, '버럭!', '#ff8a7a', 0.9);
}
function bfApplyServe(G, c, f){
  const gain = f.quality === 'gold' ? 2 : 1;
  c.got = Math.min(c.need, c.got + gain);
  c.bounce = 1; c.happyFlash = Math.max(c.happyFlash || 0, 0.5);
  G.servedN += gain;
  const pts = bfAddScore(G, f.quality === 'gold' ? 46 : 18);
  bfAddPop(G, c.cx + rnd(-10, 10), c.cy - 4, '+' + pts, f.quality === 'gold' ? '#ffe14a' : '#fff7c0', 0.75);
  if (f.quality === 'gold') { c.bubble = { text: bfPickLine('happy'), t: 0 }; V96.sfx('chime'); } else V96.sfx('pop', 1);
  V96.haptic(f.quality === 'gold' ? 18 : 8);
  for (let h = 0; h < (f.quality === 'gold' ? 5 : 2); h++) G.hearts.push({ x: c.cx + rnd(-22, 22), y: c.cy - 8, vy: rnd(-70, -36), vx: rnd(-14, 14), life: 0.8, max: 0.8, s: rnd(6, 10) });
  if (c.got >= c.need) bfCompleteOrder(G, c);
}
function bfCompleteOrder(G, c){
  c.state = 'happy'; c.t = 0; c.bounce = 1; c.happyFlash = 1;
  G.completedN++; G.orderDone++;
  G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
  const pts = bfAddScore(G, 34 + c.need * 12);
  G.time = Math.min(G.cfg.time + 12, G.time + 1.6);
  c.bubble = { text: bfPickLine('happy'), t: 0 };
  for (let h = 0; h < 9; h++) G.hearts.push({ x: c.cx + rnd(-30, 30), y: c.cy - 6, vy: rnd(-95, -45), vx: rnd(-22, 22), life: 1.0, max: 1.0, s: rnd(8, 14) });
  bfAddPop(G, c.cx, c.cy - 20, '주문 완성! +' + pts, '#ffe14a', 1.1);
  V96.sfx('chime'); V96.haptic([12, 22, 12]); try { V96.confetti(G.root, 14); } catch (e) {}
  bfMaybeFever(G);
}
function bfAutoServe(G){
  for (let k = 0; k < G.cust.length; k++) {
    const c = G.cust[k]; if (!c || c.state !== 'wait') continue;
    let guard = 0;
    while (c.got < c.need && guard++ < 6) {
      const idx = G.bag.findIndex(f => f.flavor === c.flavor && (f.quality === 'crisp' || f.quality === 'gold'));
      if (idx < 0) break;
      const f = G.bag.splice(idx, 1)[0];
      bfFlyFish(G, BF_LAY.bag.cx, BF_LAY.bag.cy - 10, { x: c.cx, y: c.cy }, f, null, f.quality === 'gold' ? 0.42 : 0.34, f.quality === 'gold');
      bfApplyServe(G, c, f);
    }
  }
}
function bfFinish(G){
  if (G.over) return;
  const goal = G.cfg.goal;
  const stars = G.score >= goal * 1.5 ? 3 : G.score >= goal * 1.25 ? 2 : G.score >= goal ? 1 : 0;
  V96.end('bungeo', G, { win: G.score >= goal, stage: G.stage, stars, coins: 28 + G.stage * 7 + Math.round(G.score / 5), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo });
}
function bungeoStep(dt){
  const G = BF.G; if (!G || !G.active) return;
  if (!(dt > 0)) dt = 0; else if (dt > 0.05) dt = 0.05; /* startLoop 클램프(0.05s)와 별개로 직접 호출·NaN 도 방어 */
  if (!G.over) {
    G.time -= dt;
    if (G.time <= 0) { G.time = 0; bfFinish(G); }
  }
  if (G.over) { if (G.feverT > 0) { G.feverT = 0; try { V96.fever(G.root, false); } catch (e) {} } bungeoDraw(); bungeoSync(); return; }
  /* v10.4: 짧은 히트스톱(50ms) — 황금 붕어빵 성공 순간 박자감 */
  if (G.hitstopT > 0) { G.hitstopT = Math.max(0, G.hitstopT - dt); bungeoDraw(); bungeoSync(); return; }
  if (G.feverT > 0) { G.feverT = Math.max(0, G.feverT - dt); if (G.feverT === 0) { try { V96.fever(G.root, false); } catch (e) {} } }
  G.heat = Math.max(0.1, G.heat - dt * 0.022 * (G.feverT > 0 ? 0.5 : 1));
  G.speed = (0.6 + G.heat * 0.85) * (G.feverT > 0 ? 1.12 : 1);
  G.pumpCd = Math.max(0, G.pumpCd - dt); G.pumpAnim = Math.max(0, G.pumpAnim - dt * 3.2);
  G.bonusCd = Math.max(0, G.bonusCd - dt); G.bagPulse = Math.max(0, G.bagPulse - dt * 3.4);
  G.kettleTilt = Math.max(0, G.kettleTilt - dt); G.shake = Math.max(0, G.shake - dt);
  for (let k = 0; k < G.cust.length; k++) {
    const c = G.cust[k]; if (!c) continue;
    c.t += dt; c.bounce = Math.max(0, c.bounce - dt * 3.2); c.shake = Math.max(0, c.shake - dt * 2.4);
    c.happyFlash = Math.max(0, c.happyFlash - dt * 2.2); c.flash = Math.max(0, c.flash - dt * 2.2);
    if (c.enter > 0) c.enter = Math.max(0, c.enter - dt * 3.5);
    if (c.bubble) { c.bubble.t += dt; if (c.bubble.t > 2.4) c.bubble = null; }
    if (c.state === 'wait') {
      const rate = k === 0 ? 1 : 0.55;
      c.patience -= dt * rate / c.patMax;
      if (c.patience <= 0) { c.patience = 0; bfAngryServe(G, k, 'timeout'); }
      else if (c.patience < 0.4 && !c.bubble && Math.random() < dt * 1.5) c.bubble = { text: bfPickLine('hurry'), t: 0 };
    } else if (c.state === 'happy' || c.state === 'angry') {
      if (c.t > 0.78) { G.cust[k] = bfNewCustomer(G, k, false); bfAutoServe(G); }
    }
  }
  for (const q of G.pours) q.t += dt; G.pours = G.pours.filter(q => q.t < q.dur);
  for (const q of G.dollops) q.t += dt; G.dollops = G.dollops.filter(q => q.t < q.dur);
  for (let i = 0; i < G.molds.length; i++) {
    const m = G.molds[i];
    m.wob *= Math.max(0, 1 - dt * 6); m.pop = Math.max(0, m.pop - dt * 1.0 * 3.2 * 0.3125); if (m.flipT > 0) m.flipT = Math.max(0, m.flipT - dt);
    if (m.snapT > 0) m.snapT = Math.max(0, m.snapT - dt); if (m.flipFlash > 0) m.flipFlash = Math.max(0, m.flipFlash - dt);
    if (m.flipAnim > 0) {
      m.flipAnim = Math.max(0, m.flipAnim - dt);
      if (!m.flipFlash && m.flipAnim <= 0.13) { /* t≈0.5 중간 전환점: 은빛 플래시 + 김/기포 퍼프 4개 */
        m.flipFlash = 0.14; const r0 = G.moldRect(i);
        for (let k = 0; k < 4; k++) G.parts.push({ x: r0.cx + rnd(-r0.w * 0.32, r0.w * 0.32), y: r0.cy + rnd(-r0.h * 0.2, r0.h * 0.18), vx: rnd(-44, 44), vy: rnd(-110, -50), life: rnd(0.35, 0.6), max: 0.6, c: k % 2 ? '#FFF7E0' : '#FFE9A0', r: rnd(3, 5.5) });
        try { V96.sfx('pop', 3); } catch (e) {}
      }
    }
    /* v10.1(36471): 반죽이 퍼진 뒤 앙금을 톡 떨어뜨리는 달콤한 스쿼시 + 지글 링 */
    if (m.st === 'cooking' && !m.dollopDone && m.t >= Math.max(0.32, (m.flipAt || 2) * 0.2)) { m.dollopDone = true; G.dollops.push({ i, t: 0, dur: 0.5, fill: m.fill }); V96.sfx('action:filling'); V96.haptic(8); }
    if (m.st === 'cooking' || m.st === 'flipped') m.t += dt * G.speed * m.heatMul;
    if (m.st === 'cooking' && m.t > m.flipAt + 0.45 * G.cfg.tempo) bungeoBurn(G, i);
    else if (m.st === 'flipped' && m.t >= m.doneAt) bfPopCrisp(G, i);
    else if (m.st === 'burnt') { m.t += dt; if (m.t > 2.6) { m.st = 'empty'; m.t = 0; bfAddPop(G, G.moldRect(i).cx, G.moldRect(i).cy - 30, '치웠어요', '#ffe8d0', 0.6); } }
  }
  for (const f of G.fly) {
    f.t += dt;
    if (f.trail) { const u0 = clamp(f.t / f.dur, 0, 1); const ex = f.x0 + (f.x1 - f.x0) * u0, ey = f.y0 + (f.y1 - f.y0) * u0 - Math.sin(u0 * Math.PI) * 34; f.emit = (f.emit || 0) + dt; if (f.emit > 0.03) { f.emit = 0; G.parts.push({ x: ex + rnd(-7, 7), y: ey + rnd(-5, 5), vx: rnd(-18, 18), vy: rnd(-26, -4), life: 0.32, max: 0.32, c: (Math.random() < 0.5 ? '#FFE9A0' : '#FFFFFF'), r: rnd(1.6, 3.2) }); } }
    if (f.t >= f.dur) { f.done = true; if (f.onArrive) { try { f.onArrive(); } catch (e) { console.error('[bungeo fly]', e); } } }
  }
  G.fly = G.fly.filter(f => !f.done);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g == null ? 320 : p.g) * dt; }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const h of G.hearts) { h.life -= dt; h.x += (h.vx || 0) * dt; h.y += h.vy * dt; h.vy *= 0.97; }
  G.hearts = G.hearts.filter(h => h.life > 0);
  for (const q of G.pops) q.t += dt; G.pops = G.pops.filter(q => q.t < (q.life || 0.8));
  if (G.banner) { G.banner.t += dt; if (G.banner.t >= G.banner.dur) G.banner = null; }
  for (const s of G.snow) { s.y += s.v * dt; s.ph += dt; if (s.y > 140) { s.y = -4; s.x = Math.random() * G.W; } }
  bungeoDraw(); bungeoSync();
}
function bungeoSync(){
  const G = BF.G; if (!G) return;
  const el = G._el || (G._el = { score: G.root.querySelector('.v96-score'), tag: G.root.querySelector('.v96-tag'), combo: G.root.querySelector('#bfCombo') });
  const sc = el.score; if (sc && sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = el.tag; if (tag) { const txt = Math.ceil(G.time) + '초' + (G.feverT > 0 ? ' · FEVER ×2 ' + G.feverT.toFixed(1) + '초' : '') + (G.combo >= 2 ? ' · 콤보 ×' + G.combo : ''); if (tag.textContent !== txt) tag.textContent = txt; }
  const cb = el.combo; if (cb) { const t2 = '×' + G.combo; if (cb.textContent !== t2) cb.textContent = t2; }
}
/* -------- 붕어빵 캔버스 드로잉 헬퍼 -------- */
function bfStar(x, cx, cy, r, c){
  x.save(); x.fillStyle = c; x.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2; const rad = i % 2 === 0 ? r : r * 0.34; const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad; if (i === 0) x.moveTo(px, py); else x.lineTo(px, py); }
  x.closePath(); x.fill(); x.restore();
}
function bfHeart(x, cx, cy, r, c){
  x.save(); x.translate(cx, cy); x.fillStyle = c;
  x.beginPath(); x.moveTo(0, r * 0.9);
  x.bezierCurveTo(-r * 1.3, r * 0.05, -r * 0.7, -r * 1.05, 0, -r * 0.35);
  x.bezierCurveTo(r * 0.7, -r * 1.05, r * 1.3, r * 0.05, 0, r * 0.9);
  x.closePath(); x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(26,28,32,.85)'; x.stroke(); x.restore();
}
function bfFlame(x, cx, cy, r, t){
  const w = Math.sin(t * 8) * 0.08;
  x.save(); x.translate(cx, cy);
  x.beginPath(); x.moveTo(0, r * 1.05);
  x.bezierCurveTo(-r * 1.05, r * 0.75, -r * 0.8, -r * 0.1, r * w, -r * 1.15);
  x.bezierCurveTo(r * 0.35, -r * 0.35, r * 1.05, r * 0.05, r * 0.7, r * 0.65);
  x.bezierCurveTo(r * 0.55, r * 0.95, r * 0.2, r * 1.05, 0, r * 1.05);
  x.closePath(); x.fillStyle = '#ff8a1f'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#7a2a08'; x.stroke();
  x.beginPath(); x.moveTo(0, r * 0.85); x.bezierCurveTo(-r * 0.5, r * 0.6, -r * 0.25, r * 0.1, r * 0.05, -r * 0.35); x.bezierCurveTo(r * 0.55, r * 0.15, r * 0.5, r * 0.6, 0, r * 0.85); x.closePath(); x.fillStyle = '#ffe14a'; x.fill();
  x.restore();
}
function bfDrawFace(x, cx, cy, r, face, color, mood, t){
  x.save(); x.translate(cx, cy);
  x.lineWidth = 3; x.strokeStyle = P.ink; x.fillStyle = color; x.lineJoin = 'round';
  if (face === 0) {
    for (const s of [-1, 1]) { x.save(); x.translate(s * r * 0.45, -r * 0.6); x.rotate(s * 0.22); V96.rr(x, -r * 0.22, -r * 0.85, r * 0.44, r * 1.05, r * 0.22); x.fillStyle = color; x.fill(); x.stroke(); V96.rr(x, -r * 0.1, -r * 0.68, r * 0.2, r * 0.7, r * 0.1); x.fillStyle = '#ffb3c7'; x.fill(); x.restore(); }
  } else if (face === 1 || face === 4) {
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * r * 0.92, -r * 0.32); x.lineTo(s * (face === 4 ? 0.7 : 0.62) * r, -r * (face === 4 ? 1.18 : 1.12)); x.lineTo(s * r * 0.14, -r * 0.7); x.closePath(); x.fillStyle = color; x.fill(); x.stroke(); }
  } else if (face === 2) {
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * r * 0.72, -r * 0.7, r * 0.34, 0, TAU); x.fillStyle = color; x.fill(); x.stroke(); }
  } else {
    x.beginPath(); x.moveTo(-r * 0.2, -r * 0.85); x.quadraticCurveTo(0, -r * 1.35, r * 0.24, -r * 0.82); x.closePath(); x.fillStyle = '#ffd23a'; x.fill(); x.stroke();
  }
  x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fillStyle = color; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke();
  x.fillStyle = 'rgba(255,120,150,.35)';
  x.beginPath(); x.ellipse(-r * 0.56, r * 0.22, r * 0.2, r * 0.13, 0, 0, TAU); x.fill();
  x.beginPath(); x.ellipse(r * 0.56, r * 0.22, r * 0.2, r * 0.13, 0, 0, TAU); x.fill();
  x.strokeStyle = P.ink; x.fillStyle = P.ink; x.lineWidth = 2.6; x.lineCap = 'round';
  const ey = -r * 0.12, ex = r * 0.36;
  if (mood === 'happy') {
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * ex, ey + 2, r * 0.2, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    x.beginPath(); x.arc(0, r * 0.24, r * 0.28, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  } else if (mood === 'angry') {
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * ex, ey + 1, r * 0.11, 0, TAU); x.fill(); }
    x.beginPath(); x.moveTo(-ex - r * 0.24, -r * 0.42); x.lineTo(-ex + r * 0.16, -r * 0.26); x.stroke();
    x.beginPath(); x.moveTo(ex + r * 0.24, -r * 0.42); x.lineTo(ex - r * 0.16, -r * 0.26); x.stroke();
    x.beginPath(); x.arc(0, r * 0.62, r * 0.26, Math.PI * 1.2, Math.PI * 1.8); x.stroke();
  } else {
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * ex, ey, r * 0.115, 0, TAU); x.fill(); x.beginPath(); x.arc(s * ex - r * 0.04, ey - r * 0.04, r * 0.045, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.fillStyle = P.ink; }
    if (mood === 'worried') { x.beginPath(); x.arc(0, r * 0.58, r * 0.18, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
    else { x.beginPath(); x.arc(0, r * 0.3, r * 0.2, 0.1 * Math.PI, 0.9 * Math.PI); x.stroke(); }
  }
  if (face === 3) { x.beginPath(); x.moveTo(-r * 0.14, r * 0.24); x.lineTo(r * 0.14, r * 0.24); x.lineTo(0, r * 0.46); x.closePath(); x.fillStyle = '#ff9a1f'; x.fill(); x.lineWidth = 2; x.stroke(); }
  x.restore();
}
function bungeoDrawCustomer(x, G, k){
  const c = G.cust[k]; if (!c) return;
  const L = BF_LAY.cust; const w = L.w, h = L.h;
  const x0 = L.x0 + k * (w + L.gap), y0 = L.y + (c.enter || 0) * 18;
  const cx = x0 + w / 2, cy = y0 + h / 2;
  const F = BF_FILL[c.flavor];
  const happy = c.state === 'happy', angry = c.state === 'angry';
  const mood = (!happy && !angry) ? (c.patience < 0.25 ? 2 : c.patience <= 0.4 ? 1 : 0) : 0; /* v10.4: 40% 이하 = 재촉 */
  const b = Math.sin(clamp(c.bounce, 0, 1) * Math.PI);
  const stormU = angry ? clamp(c.t / 0.78, 0, 1) : 0;
  /* v10.8(#45680): 화내고 퇴장 드리프트를 캔버스 안으로 클램프 — 우측 3번째 카드가 화면 밖으로 삐져나오지 않음 */
  /* v10.8-dev/pickle-bungeo-tech: L.W(BF_LAY.cust 엔 없음)=undefined → NaN 이라 우측 카드 드리프트가 통째로 무시되던 것 수정 — 캔버스 폭 G.W 사용 */
  const _dMax = (c.dirX || 1) > 0 ? Math.max(0, Math.min(26, G.W - 8 - (x0 + w))) : Math.max(0, Math.min(26, x0 - 8));
  const drift = angry ? (c.dirX || 1) * _dMax * stormU * stormU : 0; /* 화내고 휙 돌아서 가 버림(화면 안에서) */
  const _angFade = angry ? 1 - 0.30 * stormU : 1;
  const T = G.t;
  /* v10.4 상태별 액션: 대기 호흡·끄덕임 / 재촉 까딱+발동동 / 만족 점프 / 화남 흔들림 */
  let ax = 0, ay = 0, rot = 0, sx = 1, sy = 1;
  if (happy) {
    const ju = clamp(c.t / 0.46, 0, 1), jump = Math.sin(ju * Math.PI);
    ay = -jump * 18; sy = 1 + 0.08 * jump; sx = 1 - 0.05 * jump;
  } else if (!angry) {
    if (mood === 0) { ay = Math.sin(T * 2.4 + k * 1.7) * 1.3; rot = Math.sin(T * 1.5 + k * 0.9) * 0.012; sy = 1 + 0.014 * Math.sin(T * 2.4 + k * 1.7); }
    else if (mood === 1) { ax = Math.sin(T * 23 + k * 2) * 1.8; ay = Math.abs(Math.sin(T * 13 + k)) * 1.8 - 2; rot = Math.sin(T * 19 + k) * 0.028; }
    else { ax = Math.sin(T * 44 + k) * 2.4; ay = -Math.abs(Math.sin(T * 21 + k)) * 1.6; rot = Math.sin(T * 32 + k * 1.3) * 0.034; }
  }
  x.save();
  x.globalAlpha = angry ? Math.max(0, 1 - Math.max(0, (c.t - 0.26) / 0.32)) : 1 - (c.enter || 0) * 0.5;
  x.translate(cx + drift + ax, cy + ay - b * 8 + (angry ? Math.sin(T * 70) * 3 * c.shake : 0));
  if (angry) x.rotate((c.dirX || 1) * stormU * 0.16 + Math.sin(T * 60) * 0.03 * c.shake);
  else if (rot) x.rotate(rot);
  const sc = (1 + 0.06 * b) * _angFade; x.scale(sx * sc, sy * sc);
  x.translate(-cx, -cy);
  /* 카드 */
  V96.rr(x, x0, y0 + 3, w, h, 18); x.fillStyle = 'rgba(10,8,20,.45)'; x.fill();
  V96.rr(x, x0, y0, w, h, 18); x.fillStyle = angry ? '#FFD6CC' : happy ? '#FFF7D6' : mood === 2 ? '#FFE8DC' : mood === 1 ? '#FFF2DC' : '#FFF8E8'; x.fill();
  x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke();
  if (c.happyFlash > 0.05) { V96.rr(x, x0, y0, w, h, 18); x.lineWidth = 4; x.strokeStyle = 'rgba(255,61,156,' + clamp(c.happyFlash, 0, 1).toFixed(2) + ')'; x.stroke(); }
  // 얼굴 아바타 — v10.4: 지름 62px(1.43배) 로 확대, 실제 손님 초상화 PNG
  const fx = x0 + 37, fy = y0 + 47, fr = 30;
  const _expr = happy ? 'happy' : (angry || mood === 2) ? 'angry' : 'wait';
  const _isRig = typeof c.face === 'string' && c.face.indexOf('rig-') === 0;
  const _rigKey = _isRig ? c.face.slice(4) : null;
  if (_isRig && BF_RIG_PARTS[_rigKey] && bfRigReady(_rigKey)) {
    /* v10.7: 대표 손님 G/H/I 상체 파츠 리깅 모션 — 호흡·고개 끄덕임·깜빡임·팔 들썩임(만세/화남 흔들기) */
    const P_ = BF_RIG_PARTS[_rigKey]; const s = 0.30; const bottomY = y0 + h - 19; const cxr = x0 + 36;
    const ph = k * 1.9 + (c.slot || 0) * 1.3;
    let bodyScaleY = 1 + 0.016 * Math.sin(T * 2.3 + ph), bounce = 0, headRot = 0, armL = 0, armR = 0;
    const blinkT = (T + ph) % 3.4, blink = blinkT > 3.22 && blinkT < 3.36;
    if (happy) {
      const ju = clamp(c.t / 0.5, 0, 1), jump = Math.sin(ju * Math.PI);
      /* 캔버스 회전 부호: 왼팔 +각 = 바깥·위로 들림, 오른팔 -각 = 바깥·위로 들림 */
      bounce = -jump * 4.5; armL = (1.30 + 0.22 * Math.sin(T * 16)); armR = -(1.30 + 0.22 * Math.sin(T * 16 + 1.2));
      headRot = 0.07 * Math.sin(T * 14); bodyScaleY = 1 + 0.05 * jump;
    } else if (angry) {
      const sh = Math.sin(T * 52) * 0.10 * (c.shake || 1);
      headRot = sh * 0.9; armL = 0.30 + sh; armR = -0.30 + sh; bounce = -Math.abs(Math.sin(T * 26)) * 2;
    } else if (mood >= 1) {
      const fast = mood === 2 ? 1.6 : 1;
      headRot = Math.sin(T * 9 * fast + ph) * 0.07;
      armL = 0.16 + 0.22 * Math.abs(Math.sin(T * 8 * fast + ph)); armR = -(0.16 + 0.22 * Math.abs(Math.sin(T * 8 * fast + ph + 1.1)));
      bounce = -Math.abs(Math.sin(T * 12 * fast + ph)) * 2.5; bodyScaleY = 1 + 0.02 * Math.sin(T * 10 * fast + ph);
    } else {
      headRot = Math.sin(T * 2.3 + ph) * 0.055 + (Math.sin(T * 1.1 + ph * 0.7) > 0.86 ? 0.07 : 0);
      armL = 0.05 + 0.06 * Math.sin(T * 2.3 + ph); armR = -(0.05 + 0.06 * Math.sin(T * 2.3 + ph + 0.7));
      bounce = Math.sin(T * 2.3 + ph) * 0.6; bodyScaleY = 1 + 0.018 * Math.sin(T * 2.3 + ph);
    }
    x.save(); x.globalAlpha = 0.16; x.fillStyle = '#4A3321'; x.beginPath(); x.ellipse(cxr, bottomY + 1, 20, 4, 0, 0, TAU); x.fill(); x.restore();
    x.save(); x.translate(cxr, bottomY + bounce); x.scale(s, s * bodyScaleY); x.translate(-120, -236);
    const part = (role, rot, file) => { const im = bfAnimImg(_rigKey + '-' + file); if (!im.complete || !im.naturalWidth) return; const q = P_[role]; x.save(); x.translate(q[4], q[5]); x.rotate(rot || 0); if (role === 'head' && blink) x.scale(1, 0.93); x.translate(-q[4], -q[5]); x.drawImage(im, q[0], q[1], q[2], q[3]); x.restore(); };
    part('body', 0, 'body'); part('armL', armL, 'arm-l'); part('armR', armR, 'arm-r'); part('head', headRot, 'head');
    x.restore();
  } else {
  const _fi = _isRig ? 0 : (typeof c.face === 'number' ? c.face : BF_FACES.indexOf(c.face)) % BF_FACES.length;
  const _cim = V96.mgImg('v101-bungeo-cust/cust-' + BF_FACES[_fi < 0 ? 0 : _fi] + '-' + _expr);
  if (_cim && _cim.complete && _cim.naturalWidth) {
    x.save(); x.beginPath(); x.arc(fx, fy, fr + 1.5, 0, TAU); x.fillStyle = happy ? '#FFF3C4' : angry ? '#FFD6CC' : '#FFF7E6'; x.fill(); x.clip();
    /* v10.7: 초상화에도 부드러운 호흡·고개 끄덕임(상하 미세 이동 + 세로 호흡) */
    const bobY = mood === 0 ? Math.sin(T * 2.3 + k * 1.7) * 1.3 : (mood >= 1 ? Math.abs(Math.sin(T * 9 + k)) * 1.2 : 0);
    const brY = 1 + 0.012 * Math.sin(T * 2.3 + k * 1.7);
    x.translate(fx, fy + bobY); x.scale(1, brY); x.translate(-fx, -fy);
    x.drawImage(_cim, fx - fr - 1.5, fy - fr - 1.5, (fr + 1.5) * 2, (fr + 1.5) * 2); x.restore();
    x.lineWidth = 3.5; x.strokeStyle = P.ink; x.beginPath(); x.arc(fx, fy, fr + 1.5, 0, TAU); x.stroke();
    x.lineWidth = 1.6; x.strokeStyle = 'rgba(255,247,230,.9)'; x.beginPath(); x.arc(fx, fy, fr - 1.2, 0, TAU); x.stroke();
  } else {
    bfDrawFace(x, fx, fy, fr, _fi < 0 ? 0 : _fi, BF_FACE[c.fc], happy ? 'happy' : (angry || mood === 2) ? 'angry' : mood === 1 ? 'worried' : 'wait', T);
  }
  }
  // 만족 스파클 2~3개
  if (happy) {
    const sa = clamp(c.t / 0.16, 0, 1) * clamp(1 - (c.t - 0.5) / 0.3, 0, 1);
    if (sa > 0.02) { x.save(); x.globalAlpha = sa; bfStar(x, fx - 25, fy - 24 - c.t * 6, 5.5, '#FFE14A'); bfStar(x, fx + 27, fy - 16 - c.t * 8, 4.5, '#FFFFFF'); bfStar(x, fx + 20, fy + 24 - c.t * 4, 3.6, '#FFD75E'); x.restore(); }
  }
  // 재촉 땀방울
  if (!happy && !angry && mood >= 1) {
    const sh = 0.6 + 0.4 * Math.sin(T * 11 + k);
    x.save(); x.globalAlpha = 0.9 * sh; x.translate(fx + 24, fy - 26 + Math.sin(T * 8 + k) * 2);
    x.beginPath(); x.moveTo(0, -7); x.quadraticCurveTo(5.5, 0.5, 0, 5.5); x.quadraticCurveTo(-5.5, 0.5, 0, -7); x.closePath();
    x.fillStyle = mood === 2 ? '#7FC8FF' : '#9FE0FF'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#2C6BA8'; x.stroke(); x.restore();
  }
  // 주문: 맛 칩(자동 폭) + 남은 개수 · 진행 핍
  const ox = x0 + 72;
  x.font = '800 10px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const flW = clamp(x.measureText(F.ko).width + 12, 28, Math.min(54, w - 72 - 4));
  V96.rr(x, ox, y0 + 7, flW, 19, 9.5); x.fillStyle = F.color; x.fill(); x.lineWidth = 2; x.strokeStyle = P.ink; x.stroke();
  x.lineWidth = 3; x.strokeStyle = 'rgba(26,28,32,.9)'; x.strokeText(F.ko, ox + flW / 2, y0 + 17); x.fillStyle = '#fff'; x.fillText(F.ko, ox + flW / 2, y0 + 17);
  const _remain = Math.max(0, c.need - c.got); const _cntTxt = '×' + _remain;
  x.font = '800 21px Jalnan, sans-serif'; x.textAlign = 'left';
  x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = '#FFFDF6'; x.strokeText(_cntTxt, ox, y0 + 44); x.fillStyle = P.ink; x.fillText(_cntTxt, ox, y0 + 44); x.lineJoin = 'miter';
  for (let i = 0; i < c.need; i++) {
    const px = x0 + w - 13 - i * 11.5, py = y0 + 65;
    x.beginPath(); x.arc(px, py, 4.4, 0, TAU); x.fillStyle = i < c.got ? F.color : 'rgba(26,28,32,.14)'; x.fill(); x.lineWidth = 2; x.strokeStyle = P.ink; x.stroke();
    if (i < c.got) { x.beginPath(); x.arc(px - 1.2, py - 1.2, 1.5, 0, TAU); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill(); }
  }
  // 인내심 바
  const bx = x0 + 10, by = y0 + h - 15, bw = w - 20, bh = 10;
  V96.rr(x, bx, by, bw, bh, 5); x.fillStyle = 'rgba(26,28,32,.78)'; x.fill();
  if (c.patience > 0.02) {
    const pf = clamp(c.patience, 0, 1);
    V96.rr(x, bx + 1.5, by + 1.5, Math.max(3, (bw - 3) * pf), bh - 3, 3.5);
    x.fillStyle = pf > 0.5 ? '#3ddc6a' : pf > 0.25 ? '#ffc83d' : '#ff4646'; x.fill();
  }
  x.restore();
  // 화난 빨간 김 뿜뿜 (폭발 직전 무드에서도 김솟음)
  if (angry || mood === 2) {
    const n2 = angry ? 4 : 2;
    for (let k2 = 0; k2 < n2; k2++) {
      const u = (((angry ? c.t : T) * 1.9 + k2 * 0.27) % 1);
      const sx = x0 + 16 + k2 * 28 + Math.sin(T * 9 + k2) * 3, sy = y0 - 2 - u * 22;
      x.save(); x.globalAlpha = (1 - u) * 0.85;
      x.beginPath(); x.arc(sx, sy, 6 + u * 8, 0, TAU); x.fillStyle = k2 % 2 ? '#FF6A5A' : '#FFB0A4'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(180,40,30,.55)'; x.stroke();
      x.restore();
    }
    x.save(); x.globalAlpha = 0.95; x.strokeStyle = '#E8232E'; x.lineWidth = 3; x.lineCap = 'round';
    { const hx = x0 + w - 14, hy = y0 + 14 + Math.sin(T * 12) * 1.5; for (let q = 0; q < 4; q++) { const a0 = q * Math.PI / 2 + 0.25; x.beginPath(); x.arc(hx + Math.cos(a0) * 4, hy + Math.sin(a0) * 4, 5, a0 + 2.2, a0 + 4.1); x.stroke(); } } x.restore();
  }
  // 말풍선 — v10.4: 불투명 크림 #FFF7E6 + 코코아 테두리 #4A3321(1.5px) + 굵은 코코아 글씨 + 아래쪽 작은 꼬리
  if (c.bubble && c.bubble.t >= 0) {
    const maxW = L.w, bt = c.bubble.text;
    let fs = 10.5; x.font = '700 ' + fs + "px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    while (x.measureText(bt).width + 16 > maxW && fs > 7.5) { fs -= 0.5; x.font = '700 ' + fs + "px 'Jalnan', sans-serif"; }
    const tw = Math.min(maxW, Math.max(46, x.measureText(bt).width + 16)), bh2 = BF_LAY.bubble.h;
    const bx2 = clamp(cx, tw / 2 + 3, G.W - tw / 2 - 3), by2 = BF_LAY.bubble.cy;
    const a = c.bubble.t <= 2.1 ? 1 : clamp((2.4 - c.bubble.t) / 0.3, 0, 1);
    x.save(); x.globalAlpha = a;
    x.beginPath(); x.moveTo(bx2 - 5, by2 + bh2 / 2 - 0.5); x.lineTo(bx2, by2 + bh2 / 2 + 5); x.lineTo(bx2 + 5, by2 + bh2 / 2 - 0.5); x.closePath();
    x.fillStyle = '#FFF7E6'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#4A3321'; x.stroke();
    V96.rr(x, bx2 - tw / 2, by2 - bh2 / 2, tw, bh2, bh2 / 2); x.fillStyle = '#FFF7E6'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#4A3321'; x.stroke();
    x.fillStyle = '#4A3321'; x.fillText(bt, bx2, by2 + 0.6, tw - 10);
    x.restore();
  }
}
function bungeoDrawMold(x, G, i){
  const m = G.molds[i]; const r = G.moldRect(i); const cx = r.cx, cy = r.cy;
  const cw = r.w, ch = r.h;
  const R = Math.min(52, Math.min(cw, ch) * 0.46);
  const fu = m.flipT > 0 ? m.flipT / 0.26 : 0, fs = Math.sin(clamp(fu, 0, 1) * Math.PI);
  const popS = m.pop > 0 ? 1 + 0.26 * Math.sin(clamp(m.pop, 0, 1) * Math.PI) : 1;
  const pw = cw * 0.84, ph = ch * 0.78;
  // 가운데 칸 = 25% 빠른 가열 표시 (화력 글로우 + 불꽃 배지)
  if (m.center) {
    const gl = 0.16 + 0.09 * Math.sin(G.t * 4 + i) + Math.max(0, G.heat - 0.4) * 0.2;
    const grd = x.createRadialGradient(cx, cy, 2, cx, cy, Math.max(cw, ch) * 0.62);
    grd.addColorStop(0, 'rgba(255,140,30,' + clamp(gl, 0, 0.52).toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,140,30,0)');
    x.fillStyle = grd; x.beginPath(); x.ellipse(cx, cy, cw * 0.56, ch * 0.56, 0, 0, TAU); x.fill();
    bfFlame(x, r.x + 13, r.y + 13, 7.5, G.t + i);
  }
  x.save();
  if (m.wob > 0.02) { x.translate(cx, cy); x.rotate(Math.sin(G.t * 47) * 0.05 * m.wob); x.translate(-cx, -cy); }
  /* v10.4: 꺼낼 때 뚜껑/틀 리프트 — 통통 튀어 오르는 짧은 y bump + 스케일 */
  if (m.pop > 0) { const lu = Math.sin(clamp(m.pop, 0, 1) * Math.PI); x.translate(cx, cy - lu * 7); x.scale(popS, popS); x.translate(-cx, -cy); }
  const p = m.st === 'cooking' ? m.t / (m.flipAt || 2) : m.st === 'flipped' ? m.t / (m.doneAt || 2) : 0;
  /* v10.1(36471): 낱개 붕어빵 스프라이트가 철판 틀 구멍에 꽉 차게 (정사각 2마리 시트 → 낱개 fish fit) */
  const fw = cw * 1.1, fh = ch * 1.08;
  const fish = (name, sx, sy, alpha) => {
    x.save();
    if (sx != null || sy != null) { const ay = cy + ch * 0.30; x.translate(cx, ay); x.scale(sx == null ? 1 : sx, sy == null ? 1 : sy); x.translate(-cx, -ay); }
    const ok = V96.mgDraw(x, name, cx, cy, fw, fh, alpha == null ? 1 : alpha);
    x.restore(); return ok;
  };
  if (m.flipAnim > 0) {
    /* v10.4: 260ms 3D-느낌 플립 — 가로로 접혔다 반대면으로 촥 펼쳐짐(앞면 raw → 뒷면 golden) + 미세 그림자 이동 */
    const fu = clamp(1-m.flipAnim/.26,0,1);
    const pose=D.MinigameMotion?.flip(fu) || {frame:0,lift:Math.sin(fu*Math.PI),angle:Math.PI*fu,front:fu<.5};
    const frame='v112-motion/flip-'+pose.frame;
    const fsx=Math.max(.08,Math.abs(Math.cos(pose.angle))), bump=pose.lift;
    x.save();x.globalAlpha=.28;x.fillStyle='#120b08';x.beginPath();x.ellipse(cx,r.y+r.h-5,cw*.34+6,5.5,0,0,TAU);x.fill();x.restore();
    const ready=D.MinigameMotion&&V96.mgReady(frame);
    if(ready){ V96.mgDraw(x,frame,cx,cy-bump*ch*.16,cw*1.12,ch*1.16,1-pose.reveal); if(pose.reveal>0)fish('bungeo-golden',1,1,pose.reveal); }
    else { x.save();x.translate(cx,cy-bump*10);x.scale(fsx,1);x.translate(-cx,-cy);
      V96.mgDraw(x,pose.front?'bungeo-raw':'bungeo-golden',cx,cy,fw,fh,1);x.restore(); }
  } else if (m.st === 'empty') {
    /* v10.1(43264): 빈 구멍에는 아무것도 그리지 않는다 — 큰 배경 철판 물고기 구멍이 깨끗이 보이게 */
  } else if (m.st === 'cooking') {
    const ws = 1 + 0.03 * Math.sin(G.t * 20);
    const F = BF_FILL[m.fill] || BF_FILL[0];
    const pourU = clamp(m.t / 0.3, 0, 1);
    if (m.t < 0.3) fish('bungeo-raw', 1, 0.25 + 0.75 * pourU, 0.5 + 0.5 * pourU); /* 반죽이 차오르는 중 */
    else if (p < 0.5) { fish('bungeo-raw', ws, ws, 1); x.save(); x.globalAlpha = clamp((p - 0.18) / 0.14, 0, 0.66); x.fillStyle = F.color; x.beginPath(); x.ellipse(cx - 2, cy + 2, cw * 0.2, ch * 0.15, 0, 0, TAU); x.fill(); x.restore(); }
    else fish('bungeo-raw', ws, ws, 1);
  } else if (m.st === 'flipped') {
    if (p < 0.55) fish('bungeo-golden', 1, 1, 1);
    else if (p < 0.94) { x.save(); x.shadowColor = '#ffd23a'; x.shadowBlur = 22 + Math.sin(G.t * 18) * 8; fish('bungeo-golden', 1.06, 1.06, 1); x.restore(); }
    else fish('bungeo-golden', 1, 1, 1);
  } else if (m.st === 'burnt') {
    fish('bungeo-burnt', 1.04, 1.04, 1); /* 탄 붕어빵도 구멍을 꽉 채우게 */
  }
  /* v10.4: 뒤집기 중간 은빛 철판 번쩍 + 스냅 반짝임 */
  if (m.flipFlash > 0) {
    const a = m.flipFlash / 0.14;
    x.save(); x.globalAlpha = a * 0.9; x.strokeStyle = '#FFFFFF'; x.shadowColor = '#FFFFFF'; x.shadowBlur = 18; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, R + 4 + (1 - a) * 20, 0, TAU); x.stroke(); x.restore();
    x.save(); x.globalAlpha = a * 0.34; V96.rr(x, r.x, r.y, r.w, r.h, 14); x.fillStyle = '#FFFFFF'; x.fill(); x.restore();
  }
  if (m.snapT > 0) { const a = m.snapT / 0.12; x.save(); x.globalAlpha = a * 0.85; x.strokeStyle = '#FFF7C0'; x.shadowColor = '#FFE14A'; x.shadowBlur = 14; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R + 6 + (1 - a) * 12, 0, TAU); x.stroke(); x.restore(); }
  /* ==== v10.1(36471) 붓기 · 앙금 · 반짝임 · 연기 FX ==== */
  const pr = (G.pours || []).find(q => q.i === i && q.t < q.dur);
  if (pr) {
    const u = clamp(pr.t / pr.dur, 0, 1);
    x.save();
    const flow = D.MinigameMotion?.pour(u,cx,cy,cw,ch);
    const k = flow?.k || 1;
    /* v10.7: 주전자 붓기 3프레임 미니 애니메이션 (assets/artpack/rig/pour_1~3.webp, 100ms 간격·오버레이라 히트박스/클릭 영향 0) */
    const pframe = 'pour_' + (pr.t < 0.105 ? 1 : pr.t < 0.205 ? 2 : 3);
    const rim = bfRigImg(pframe);
    const ps = Math.min(cw, ch) * 1.62;
    const px0 = cx + ps * 0.07, py0 = cy - ps * 0.27 - (1 - Math.min(1, pr.t / 0.07)) * 12 - Math.sin(u * Math.PI) * 3;
    const rimOk = !!(rim.complete && rim.naturalWidth > 0);
    if (rimOk) {
      x.save(); x.translate(px0, py0); x.rotate(0.045 * Math.sin(u * Math.PI));
      x.drawImage(rim, -ps / 2, -ps / 2, ps, ps); x.restore();
    } else if (flow) {
      x.save(); x.translate(flow.kx ?? cx + 46, flow.ky ?? cy - 58); x.rotate(flow.angle ?? -0.7); V96.mgDraw(x, 'bungeo-kettle', 0, 0, 64 * k, 64 * k, 1); x.restore();
    }
    if (!rimOk && flow && flow.flow > 0) {
      const sw = flow.flow * 7; const sg = x.createLinearGradient(flow.sx, flow.sy, cx, cy);
      sg.addColorStop(0, '#fff4cf'); sg.addColorStop(1, '#e2a34b');
      x.save(); x.lineCap = 'round'; x.lineWidth = sw + 1.5; x.strokeStyle = 'rgba(112,69,30,.45)';
      x.beginPath(); x.moveTo(flow.sx, flow.sy); x.quadraticCurveTo(flow.sx - 6, cy - 15, cx, cy + 2); x.stroke();
      x.lineWidth = sw; x.strokeStyle = sg; x.stroke();
      x.globalAlpha = flow.fill * .72; x.fillStyle = '#fff1bd'; x.beginPath(); x.ellipse(cx, cy + 2, cw * .27 * flow.fill, ch * .16 * flow.fill, 0, 0, TAU); x.fill(); x.restore();
    }
    x.restore();
    /* The input event emits droplets once; the render loop must not spawn random particles. */
  }
  const dl = (G.dollops || []).find(q => q.i === i && q.t < q.dur);
  if (dl) {
    const u = clamp(dl.t / dl.dur, 0, 1); const FF = BF_FILL[dl.fill] || BF_FILL[0];
    const drop = Math.max(0, 1 - u * 2.2); const sq = Math.sin(clamp((u - 0.45) / 0.55, 0, 1) * Math.PI);
    x.save(); x.globalAlpha = clamp(1.1 - u * 0.3, 0, 1);
    x.beginPath(); x.ellipse(cx + 2, cy - 2 - drop * 46, 17 + sq * 7, 12 - sq * 3 + drop * 4, 0, 0, TAU); x.fillStyle = FF.color; x.fill(); x.lineWidth = 2.5; x.strokeStyle = P.ink; x.stroke();
    x.beginPath(); x.ellipse(cx - 3, cy - 5 - drop * 46, 5, 3, -0.5, 0, TAU); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill();
    if (u > 0.4) { const ru = clamp((u - 0.4) / 0.6, 0, 1); x.globalAlpha = (1 - ru) * 0.85; x.strokeStyle = '#FFE9A0'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy + 4, 26 + ru * 42, 10 + ru * 16, 0, 0, TAU); x.stroke(); }
    x.restore();
  }
  if (m.st === 'flipped' && p >= 0.55 && p < 0.94) {
    const pu = 0.5 + 0.5 * Math.sin(G.t * 12 + i);
    x.save(); x.globalAlpha = 0.55 + 0.35 * pu; x.strokeStyle = '#FFE9A0'; x.lineWidth = 3.5; x.beginPath(); x.ellipse(cx, cy, cw * 0.52 + pu * 6, ch * 0.5 + pu * 3, 0, 0, TAU); x.stroke();
    x.globalAlpha = 0.22 + 0.18 * pu; x.fillStyle = '#FFD75E'; x.beginPath(); x.ellipse(cx, cy, cw * 0.5, ch * 0.46, 0, 0, TAU); x.fill(); x.restore();
  }
  if (m.st === 'burnt') {
    for (let k = 0; k < 5; k++) {
      const u = ((G.t * 0.55 + k * 0.2) % 1); const wx = cx + Math.sin(u * 6.5 + k * 1.9 + i) * (10 + u * 22); const wy = cy - ch * 0.12 - u * 72; const rad = 9 + u * 20;
      const a = (1 - u) * 0.62 * Math.min(1, u * 5);
      const grd = x.createRadialGradient(wx, wy, 1, wx, wy, rad); grd.addColorStop(0, 'rgba(46,40,44,' + a.toFixed(3) + ')'); grd.addColorStop(0.6, 'rgba(80,72,78,' + (a * 0.5).toFixed(3) + ')'); grd.addColorStop(1, 'rgba(90,84,90,0)');
      x.fillStyle = grd; x.beginPath(); x.arc(wx, wy, rad, 0, TAU); x.fill();
    }
  }
  x.restore();
  // 게이지 링 + 타이밍 안내
  if (m.st === 'cooking') {
    const t = m.t, fa = m.flipAt, tolF = 0.5 * G.cfg.tempo, tolB = 0.45 * G.cfg.tempo;
    const inWin = t >= fa - tolF && t <= fa + tolB;
    const remS = (fa - t) / Math.max(0.2, G.speed), pre = !inWin && remS > 0 && remS <= 0.6;
    x.lineWidth = 6; x.strokeStyle = 'rgba(22,14,10,.62)'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, Math.PI * 1.5); x.stroke();
    x.strokeStyle = inWin ? '#ffe14a' : '#ff8000'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.min(1, t / fa) * TAU); x.stroke();
    /* v10.4 3박자 예고: 뒤집기 0.6초 전부터 두근두근 금빛 펄스 + 김이 피어오름 */
    if (pre) {
      const pu = 0.5 + 0.5 * Math.sin(G.t * 14);
      x.save(); x.strokeStyle = '#FFE14A'; x.shadowColor = '#FFD75E'; x.shadowBlur = 16; x.globalAlpha = 0.55 + 0.4 * pu; x.lineWidth = 4 + pu * 2;
      x.beginPath(); x.arc(cx, cy, R + 5 + pu * 4, 0, TAU); x.stroke(); x.restore();
      for (let k = 0; k < 3; k++) { const u = ((G.t * 0.9 + k * 0.33) % 1), px0 = cx + Math.sin(G.t * 4 + k * 2) * 10, wy = cy - ch * 0.12 - u * 34, rad = 8 + u * 12, a2 = (1 - u) * 0.5; const grd = x.createRadialGradient(px0, wy, 1, px0, wy, rad); grd.addColorStop(0, 'rgba(255,250,235,' + a2.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,250,235,0)'); x.fillStyle = grd; x.beginPath(); x.arc(px0, wy, rad, 0, TAU); x.fill(); }
    }
    if (inWin) {
      x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R + 6, -Math.PI / 2, Math.PI * 1.5); x.stroke();
      x.font = '800 16px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.lineJoin = 'round'; x.strokeStyle = P.ink;
      x.strokeText('뒤집기!', cx, cy + R * 0.96); x.fillStyle = '#ffe14a'; x.fillText('뒤집기!', cx, cy + R * 0.96);
    }
  } else if (m.st === 'flipped') {
    const shim = p >= 0.55 && p < 0.94;
    const pRemS = (0.55 - p) * (m.doneAt || 2) / Math.max(0.2, G.speed), pre2 = !shim && p < 0.55 && pRemS > 0 && pRemS <= 0.6;
    x.lineWidth = 6; x.strokeStyle = 'rgba(22,14,10,.62)'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, Math.PI * 1.5); x.stroke();
    x.strokeStyle = shim ? '#ffe14a' : '#ffb300'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.min(1, p) * TAU); x.stroke();
    /* v10.4 3박자 예고: 황금 창 0.6초 전 두근두근 금빛 펄스 + 김 */
    if (pre2) {
      const pu = 0.5 + 0.5 * Math.sin(G.t * 14);
      x.save(); x.strokeStyle = '#FFE14A'; x.shadowColor = '#FFD75E'; x.shadowBlur = 16; x.globalAlpha = 0.55 + 0.4 * pu; x.lineWidth = 4 + pu * 2;
      x.beginPath(); x.arc(cx, cy, R + 5 + pu * 4, 0, TAU); x.stroke(); x.restore();
      for (let k = 0; k < 3; k++) { const u = ((G.t * 0.9 + k * 0.33) % 1), px0 = cx + Math.sin(G.t * 4 + k * 2) * 10, wy = cy - ch * 0.12 - u * 34, rad = 8 + u * 12, a2 = (1 - u) * 0.5; const grd = x.createRadialGradient(px0, wy, 1, px0, wy, rad); grd.addColorStop(0, 'rgba(255,250,235,' + a2.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,250,235,0)'); x.fillStyle = grd; x.beginPath(); x.arc(px0, wy, rad, 0, TAU); x.fill(); }
    }
    if (shim) {
      const pul = 0.55 + 0.45 * Math.sin(G.t * 16);
      x.save(); x.globalAlpha = 0.5 + 0.4 * pul; x.strokeStyle = '#fff7b0'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R + 6 + pul * 2, -Math.PI / 2, Math.PI * 1.5); x.stroke(); x.restore();
      for (let k = 0; k < 5; k++) {
        const a = k * TAU / 5 + G.t * 1.7;
        const rr = R + 8 + Math.sin(G.t * 9 + k) * 5;
        const sx2 = cx + Math.cos(a) * rr * 1.12, sy2 = cy + Math.sin(a) * rr * 0.78;
        const ss = 4 + 3 * Math.abs(Math.sin(G.t * 12 + k * 1.7));
        bfStar(x, sx2, sy2, ss, k % 2 ? '#fff' : '#fff7b0');
      }
      x.font = '800 16px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.lineJoin = 'round'; x.strokeStyle = P.ink;
      x.strokeText('꺼내기!', cx, cy + R * 0.96); x.fillStyle = '#ffe14a'; x.fillText('꺼내기!', cx, cy + R * 0.96);
    }
  } else if (m.st === 'burnt') {
    for (let k = 0; k < 3; k++) {
      const u = ((G.t * 0.7 + k * 0.3) % 1);
      x.globalAlpha = (1 - u) * 0.55; x.fillStyle = '#35303a';
      x.beginPath(); x.arc(cx + (k - 1) * 14 + Math.sin(G.t * 3 + k) * 4, cy - ch * 0.2 - u * 32, 7 + u * 12, 0, TAU); x.fill();
    }
    x.globalAlpha = 1;
    x.font = '800 13px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeStyle = P.ink;
    x.strokeText('탭!', cx, cy + R * 0.9); x.fillStyle = '#ffd0c0'; x.fillText('탭!', cx, cy + R * 0.9);
  }
  /* v10.4: 타기 직전 경고 테두리 — 노랑 → 주황 → 붉은 + 빠른 틱 맥동 */
  if (m.st === 'cooking') {
    const fa = m.flipAt, tolB = 0.45 * G.cfg.tempo, left = (fa + tolB - m.t) / Math.max(0.2, G.speed);
    if (left > 0 && left <= 0.95) {
      const u = 1 - left / 0.95, col = u < 0.34 ? '#FFE14A' : u < 0.68 ? '#FF9A1F' : '#FF4646';
      const tick = 0.5 + 0.5 * Math.sin(G.t * (14 + u * 26));
      x.save(); x.globalAlpha = 0.5 + 0.5 * tick; x.strokeStyle = col; x.shadowColor = col; x.shadowBlur = 10 + u * 14; x.lineWidth = 3.5 + u * 2.5; V96.rr(x, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 15); x.stroke(); x.restore();
    }
  }
  // 뚜껑 힌지 플립 모션 (뒤집기 순간 위쪽 경첩을 축으로 철판 뚜껑이 열리며 반동!)
  if (m.flipT > 0 && fs > 0.01) {
    const u = 1 - m.flipT / 0.26;
    const open = Math.sin(clamp(u, 0, 1) * Math.PI);
    x.save();
    x.translate(cx, r.y + 5);
    x.scale(1 + open * 0.05, Math.max(0.12, 1 - open * 0.9));
    V96.rr(x, -cw * 0.46, 0, cw * 0.92, ch * 0.9, 10);
    const lg = x.createLinearGradient(0, 0, 0, ch * 0.9); lg.addColorStop(0, '#6a5548'); lg.addColorStop(0.5, '#4a3a30'); lg.addColorStop(1, '#33261f');
    x.fillStyle = lg; x.fill(); x.lineWidth = 3; x.strokeStyle = '#150e0b'; x.stroke();
    if (open < 0.5) { V96.rr(x, -cw * 0.36, 4, cw * 0.72, ch * 0.16, 6); x.fillStyle = 'rgba(255,220,170,.28)'; x.fill(); }
    for (const sx3 of [-cw * 0.34, cw * 0.34]) { x.beginPath(); x.arc(sx3, 0, 5, 0, TAU); x.fillStyle = '#2a1c15'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#120b08'; x.stroke(); }
    x.restore();
    x.save(); x.globalAlpha = open * 0.8; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R + 10 + (1 - open) * 16, 0, TAU); x.stroke();
    x.strokeStyle = '#ffe14a'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, R + 15 + (1 - open) * 18, 0, TAU); x.stroke(); x.restore();
  }
  // 지글지글 기포 + 모락모락 김 (골든 임박 시 풍성, 거의 탐 → 짙은 연기)
  if (m.st === 'cooking') {
    for (let k = 0; k < 6; k++) {
      const a2 = k * 1.05 + m.t * 1.1;
      const bx = cx + Math.cos(a2) * (pw * 0.32 + Math.sin(G.t * 5 + k) * 3);
      const by = cy + Math.sin(a2 * 1.3) * (ph * 0.3) + 2;
      const br = 1.8 + (Math.sin(G.t * 16 + k * 2.3) + 1) * 1.9;
      x.save(); x.globalAlpha = 0.78; x.fillStyle = '#fffbe8'; x.strokeStyle = 'rgba(150,90,30,.55)'; x.lineWidth = 1; x.beginPath(); x.arc(bx, by, br, 0, TAU); x.fill(); x.stroke(); x.restore();
    }
    const nearBurn = p > 1.0; const nW = nearBurn ? 4 : 3;
    for (let k = 0; k < nW; k++) {
      const u = ((G.t * (0.42 + k * 0.05) + k * 0.21 + i * 0.17) % 1);
      const wx = cx + Math.sin(u * 5.2 + k * 2.1 + i * 1.3) * (6 + u * 12);
      const wy = cy - r.h * 0.16 - u * (30 + Math.min(1.3, p) * 18);
      const rad = 6 + u * 10;
      const a = (1 - u) * (nearBurn ? 0.5 : 0.3) * Math.min(1, u * 6);
      const grd = x.createRadialGradient(wx, wy, 1, wx, wy, rad);
      if (nearBurn) { grd.addColorStop(0, 'rgba(50,36,30,' + a.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(50,36,30,0)'); }
      else { grd.addColorStop(0, 'rgba(255,250,240,' + a.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,250,240,0)'); }
      x.fillStyle = grd; x.beginPath(); x.arc(wx, wy, rad, 0, TAU); x.fill();
    }
  } else if (m.st === 'flipped') {
    for (let k = 0; k < 3; k++) {
      const u = ((G.t * 0.5 + k * 0.33 + i * 0.2) % 1);
      const wx = cx + Math.sin(u * 4 + k * 2 + i) * (8 + u * 10), wy = cy - r.h * 0.16 - u * 30, rad = 5 + u * 9, a = (1 - u) * 0.24 * Math.min(1, u * 6);
      const grd = x.createRadialGradient(wx, wy, 1, wx, wy, rad); grd.addColorStop(0, 'rgba(255,250,240,' + a.toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,250,240,0)');
      x.fillStyle = grd; x.beginPath(); x.arc(wx, wy, rad, 0, TAU); x.fill();
    }
  }
}
function bungeoDrawBottom(x, G){
  // --- 펌프질! 버튼
  const pm = BF_LAY.pump; const low = G.heat < 0.3; const pa = G.pumpAnim;
  x.save();
  if (pa > 0) { const k2 = 1 + 0.05 * Math.sin(pa * Math.PI); x.translate(pm.x + pm.w / 2, pm.y + pm.h / 2); x.scale(k2, k2); x.translate(-(pm.x + pm.w / 2), -(pm.y + pm.h / 2)); }
  V96.rr(x, pm.x, pm.y + 4, pm.w, pm.h, 18); x.fillStyle = 'rgba(10,8,20,.5)'; x.fill();
  const pg = x.createLinearGradient(0, pm.y, 0, pm.y + pm.h); pg.addColorStop(0, low ? '#a35a3a' : '#ffb02e'); pg.addColorStop(1, low ? '#6e2a1a' : '#e83a0a');
  V96.rr(x, pm.x, pm.y, pm.w, pm.h, 18); x.fillStyle = pg; x.fill(); x.lineWidth = 3.5; x.strokeStyle = P.ink; x.stroke();
  if (low) { const pul = 0.5 + 0.5 * Math.sin(G.t * 10); V96.rr(x, pm.x - 3, pm.y - 3, pm.w + 6, pm.h + 6, 21); x.lineWidth = 4; x.strokeStyle = 'rgba(255,70,50,' + (0.35 + 0.55 * pul).toFixed(2) + ')'; x.stroke(); }
  bfFlame(x, pm.x + 24, pm.y + 27, 12, G.t);
  x.font = '800 18px Jalnan, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = P.ink;
  x.strokeText('펌프질!', pm.x + 42, pm.y + 26); x.fillStyle = '#fff'; x.fillText('펌프질!', pm.x + 42, pm.y + 26);
  const hb = { x: pm.x + 12, y: pm.y + 46, w: pm.w - 24, h: 11 };
  V96.rr(x, hb.x, hb.y, hb.w, hb.h, 5.5); x.fillStyle = 'rgba(20,14,10,.72)'; x.fill();
  const hf = clamp(G.heat, 0, 1);
  if (hf > 0.01) { V96.rr(x, hb.x + 1.5, hb.y + 1.5, Math.max(4, (hb.w - 3) * hf), hb.h - 3, 4); x.fillStyle = hf > 0.55 ? '#ffe14a' : hf > 0.3 ? '#ffa62e' : '#ff5a3a'; x.fill(); }
  x.restore();
  // --- 반죽 주전자 (v10.7: 3D 클레이 리그 kettle.webp — 하단 아이콘 톤 통일)
  const kt = BF_LAY.kettle;
  x.save(); x.translate(kt.cx, kt.cy); if (G.kettleTilt > 0) x.rotate(-0.34 * Math.sin(clamp(G.kettleTilt / 0.5, 0, 1) * Math.PI));
  { const kim = bfRigImg('kettle'); const ks = kt.s + 4; if (kim.complete && kim.naturalWidth) x.drawImage(kim, -ks / 2, -ks / 2, ks, ks); else V96.mgDraw(x, 'bungeo-kettle', 0, 0, kt.s, kt.s); }
  x.restore();
  // --- 앙금 그릇 소품 (팥 = bean_bowl.webp · 커스터드/치즈 = cream_bowl.webp — 같은 3D 클레이 톤)
  const bn2 = BF_LAY.bean;
  { const bowl = bfRigImg(G.fillIdx === 0 ? 'bean_bowl' : 'cream_bowl'); const bs = bn2.s + 2;
    if (bowl.complete && bowl.naturalWidth) x.drawImage(bowl, bn2.cx - bs / 2, bn2.cy - bs / 2, bs, bs); else V96.mgDraw(x, 'bungeo-bean', bn2.cx, bn2.cy, bn2.s, bn2.s); }
  // --- 종이봉투
  const bg = BF_LAY.bag;
  const bp = G.bagPulse > 0 ? Math.sin(clamp(G.bagPulse, 0, 1) * Math.PI) : 0;
  x.save(); x.translate(bg.cx, bg.cy); x.scale(1 + 0.08 * bp, 1 + 0.08 * bp);
  x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 8; x.shadowOffsetY = 4; V96.mgDraw(x, 'bungeo-bag', 0, 0, bg.w, bg.h); x.restore();
  const nb = G.bag.length;
  x.beginPath(); x.arc(bg.w * 0.34, -bg.h * 0.34, 13, 0, TAU); x.fillStyle = nb ? '#ffc83d' : '#9aa0aa'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = P.ink; x.stroke();
  x.font = '800 14px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = P.ink; x.fillText(String(nb), bg.w * 0.34, -bg.h * 0.34 + 1);
  if (nb > 0) { const shown = Math.min(nb, 4); for (let i2 = 0; i2 < shown; i2++) { x.beginPath(); x.arc(-bg.w * 0.3 + (i2 % 2) * 13, -bg.h * 0.24 + ((i2 / 2) | 0) * 13, 5, 0, TAU); x.fillStyle = BF_FILL[G.bag[i2].flavor].color; x.fill(); x.lineWidth = 1.5; x.strokeStyle = P.ink; x.stroke(); } }
  x.restore();
  // --- 덤 1개 버튼
  const bn = BF_LAY.bonus; const ready = bfBonusReady(G) && G.bonusCd <= 0;
  x.save();
  V96.rr(x, bn.x, bn.y + 4, bn.w, bn.h, 18); x.fillStyle = 'rgba(10,8,20,.5)'; x.fill();
  const bgd = x.createLinearGradient(0, bn.y, 0, bn.y + bn.h); bgd.addColorStop(0, ready ? '#ff8fc8' : '#8a8f9a'); bgd.addColorStop(1, ready ? '#ff3d9c' : '#5a5f6a');
  V96.rr(x, bn.x, bn.y, bn.w, bn.h, 18); x.fillStyle = bgd; x.fill(); x.lineWidth = 3.5; x.strokeStyle = P.ink; x.stroke();
  if (ready) { const pul = 0.5 + 0.5 * Math.sin(G.t * 6); V96.rr(x, bn.x - 2, bn.y - 2, bn.w + 4, bn.h + 4, 20); x.lineWidth = 3; x.strokeStyle = 'rgba(255,225,74,' + (0.25 + 0.5 * pul).toFixed(2) + ')'; x.stroke(); }
  bfHeart(x, bn.x + 23, bn.y + 24, 9, ready ? '#fff' : '#d5d8de');
  x.font = '800 17px Jalnan, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = P.ink;
  x.strokeText('덤 1개', bn.x + 38, bn.y + 24); x.fillStyle = '#fff'; x.fillText('덤 1개', bn.x + 38, bn.y + 24);
  x.font = '800 11px Jalnan, sans-serif'; x.textAlign = 'center';
  x.strokeText('+2.5초 · 콤보', bn.x + bn.w / 2, bn.y + 49); x.fillStyle = ready ? '#ffe14a' : '#c8ccd2'; x.fillText('+2.5초 · 콤보', bn.x + bn.w / 2, bn.y + 49);
  x.restore();
}
function bungeoDraw(){
  const G = BF.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 매 프레임 지움 */
  x.globalAlpha = 1; x.lineCap = 'butt'; x.lineJoin = 'miter'; /* v10.3: 프레임 시작 상태 초기화(누수 방지) */
  const Wd = G.W, Hd = G.H;
  // 1) v10.2: 겨울 밤 노점 배경은 .v96-screen 풀블리드 CSS 아트(bungeo-bg.jpg) — 캔버스는 투명하게 눈·타이머·손님·철판만 그림
  x.save(); x.globalAlpha = 0.6; x.fillStyle = '#ffffff';
  for (const s of G.snow) { x.beginPath(); x.arc(s.x + Math.sin(s.ph) * 6, s.y, s.r, 0, TAU); x.fill(); }
  x.restore();
  // 2) 타이머 바
  V96.rr(x, BF_LAY.timer.x, BF_LAY.timer.y, BF_LAY.timer.w, BF_LAY.timer.h, 6); x.fillStyle = 'rgba(16,18,28,.62)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.6)'; x.stroke();
  { const tf = clamp(G.time / G.cfg.time, 0, 1); if (tf > 0) { V96.rr(x, BF_LAY.timer.x + 2, BF_LAY.timer.y + 2, Math.max(6, (BF_LAY.timer.w - 4) * tf), BF_LAY.timer.h - 4, 4); x.fillStyle = G.time < 10 ? '#ff4646' : '#ffe14a'; x.fill(); } }
  // 3) 줄 서는 손님 3명
  for (let k = 0; k < 3; k++) bungeoDrawCustomer(x, G, k);
  // 4) 철판 팬 + 캐비티
  x.save();
  if (G.shake > 0) x.translate(Math.sin(G.t * 70) * 4 * G.shake, Math.cos(G.t * 60) * 2.5 * G.shake);
  const gr = G.grid;
  if (gr.pan) {
    const pan = G.pan;
    x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 18; x.shadowOffsetY = 9;
    const okPan = V96.mgDraw(x, 'bungeo-mold-cut', pan.x + pan.w / 2, pan.y + pan.h / 2, pan.w, pan.h);
    x.restore();
    if (!okPan) { V96.rr(x, pan.x, pan.y, pan.w, pan.h, 24); x.fillStyle = '#3a2a24'; x.fill(); x.lineWidth = 5; x.strokeStyle = P.ink; x.stroke(); }
  } else {
    const gx = gr.x - 8, gy = gr.y - 8, gw = gr.w + 16, gh = gr.h + 16;
    x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 16; x.shadowOffsetY = 8;
    V96.rr(x, gx, gy, gw, gh, 24); x.fillStyle = '#3b2a21'; x.fill(); x.restore();
    V96.rr(x, gx, gy, gw, gh, 24); x.lineWidth = 6; x.strokeStyle = '#150e0b'; x.stroke();
    V96.rr(x, gx + 5, gy + 5, gw - 10, gh - 10, 19); x.lineWidth = 2.5; x.strokeStyle = 'rgba(255,190,120,.35)'; x.stroke();
    for (const hx of [gx + 30, gx + gw - 30]) { V96.rr(x, hx - 12, gy - 10, 24, 16, 6); x.fillStyle = '#2a1c15'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#120b08'; x.stroke(); }
    const src = [[36, 76, 238, 176], [278, 76, 238, 176], [36, 252, 238, 176], [278, 252, 238, 176]];
    for (let i = 0; i < G.molds.length; i++) {
      const r = G.moldRect(i); const q0 = src[i % 4]; const dw = r.w + 8, dh = r.h + 8;
      /* v10.4: 칸 비율에 맞춰 원본 크롭 창을 다듬어 늘어짐 0 (6/9/12틀 검증) */
      const da = dw / dh, sa = q0[2] / q0[3]; let q = q0;
      if (da > sa) { const sh = q0[2] / da; q = [q0[0], q0[1] + (q0[3] - sh) / 2, q0[2], sh]; }
      else if (da < sa) { const sw = q0[3] * da; q = [q0[0] + (q0[2] - sw) / 2, q0[1], sw, q0[3]]; }
      const ok = V96.mgDrawCrop(x, 'bungeo-mold-cut', q[0], q[1], q[2], q[3], r.cx, r.cy, dw, dh);
      if (!ok) { V96.rr(x, r.x, r.y, r.w, r.h, 14); x.fillStyle = '#3a2a24'; x.fill(); x.lineWidth = 3; x.strokeStyle = P.ink; x.stroke(); }
    }
  }
  for (let i = 0; i < G.molds.length; i++) bungeoDrawMold(x, G, i);
  x.restore();
  // 5) 날아가는 붕어빵 (틀 → 봉투 / 봉투 → 손님)
  for (const f of G.fly) {
    const u = clamp(f.t / f.dur, 0, 1); const e = u * u * (3 - 2 * u);
    const fx = f.x0 + (f.x1 - f.x0) * e, fy = f.y0 + (f.y1 - f.y0) * e - Math.sin(u * Math.PI) * 34;
    const qn = f.fish.quality;
    const _gsp = qn === 'gold' ? 'bungeo-golden' : qn === 'raw' ? 'bungeo-raw' : qn === 'burnt' ? 'bungeo-burnt' : 'bungeo-golden';
    const name = _gsp;
    const sw = qn === 'gold' ? 66 : 48, sh = qn === 'gold' ? 54 : 38;
    x.save(); x.translate(fx, fy); x.rotate(Math.sin(u * Math.PI) * (f.x1 > f.x0 ? 0.22 : -0.22));
    if (qn === 'gold') { x.shadowColor = '#ffd23a'; x.shadowBlur = 14; }
    V96.mgDraw(x, name, 0, 0, sw, sh, 1);
    x.restore();
  }
  // 6) 파티클 · 하트 · 팝업 텍스트
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); }
  x.globalAlpha = 1;
  for (const h of G.hearts) { const a = clamp(h.life / h.max, 0, 1); x.globalAlpha = a; bfHeart(x, h.x, h.y, h.s * (0.55 + 0.45 * a), '#ff4d8d'); }
  x.globalAlpha = 1;
  for (const q of G.pops) {
    const a = clamp(1 - q.t / (q.life || 0.8), 0, 1); x.globalAlpha = a;
    const pfs = q.size || 18;
    x.font = '800 ' + pfs + 'px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = P.ink;
    const py = q.y - q.t * 26; x.strokeText(q.text, q.x, py); x.fillStyle = q.c; x.fillText(q.text, q.x, py);
  }
  x.globalAlpha = 1;
  /* v10.4: 대형 황금 배너 — 손님 카드 하단(136)~철판 상단(156) 띠에 표시해 팝업 텍스트와 절대 안 겹침 */
  if (G.banner) {
    const bn = G.banner, bu = clamp(bn.t / bn.dur, 0, 1);
    const bsc = bu < 0.16 ? 0.62 + (bu / 0.16) * 0.5 : 1.12 - Math.min(0.12, (bu - 0.16) * 0.5);
    const ba = bu > 0.78 ? clamp((1 - bu) / 0.22, 0, 1) : 1;
    x.save(); x.globalAlpha = ba; x.translate(210, BF_LAY.banner.cy); x.scale(bsc, bsc);
    x.font = "800 20px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    const bw = Math.max(190, x.measureText(bn.text).width + 64), bh = BF_LAY.banner.h;
    x.save(); x.shadowColor = '#FFC83D'; x.shadowBlur = 14;
    V96.rr(x, -bw / 2, -bh / 2, bw, bh, bh / 2); x.fillStyle = '#FFD75E'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = '#4A3321'; x.stroke(); x.restore();
    V96.rr(x, -bw / 2 + 3, -bh / 2 + 2.5, bw - 6, 5, 2.5); x.fillStyle = 'rgba(255,255,255,.5)'; x.fill();
    bfStar(x, -bw / 2 + 19, 0, 7.5, '#FFF7E6'); bfStar(x, bw / 2 - 19, 0, 7.5, '#FFF7E6');
    x.lineWidth = 3; x.lineJoin = 'round'; x.strokeStyle = '#FFF7E6'; x.strokeText(bn.text, 0, 0.8); x.fillStyle = '#4A3321'; x.fillText(bn.text, 0, 0.8);
    x.restore();
  }
  // 7) 하단 바: 펌프질 · 주전자 · 봉투 · 덤 1개
  bungeoDrawBottom(x, G);
  // 8) 화력 경고
  if (G.heat < 0.3 && !G.over) {
    const pul = 0.6 + 0.4 * Math.sin(G.t * 9);
    x.save(); x.globalAlpha = pul; x.font = '800 14px Jalnan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = P.ink;
    x.strokeText('불이 약해요! 펌프질!', 210, 460); x.fillStyle = '#ffd0c0'; x.fillText('불이 약해요! 펌프질!', 210, 460); x.restore();
  }
}
W.startV96_bungeo = bungeoStart;
W.bungeoState = function(){
  const G = BF.G; if (!G) return null;
  const pm = BF_LAY.pump, bn = BF_LAY.bonus;
  return {
    active: !!G.active, stage: G.stage, score: G.score, goal: G.cfg.goal, time: +G.time.toFixed(1), over: G.over, won: G.won,
    combo: G.combo, bestCombo: G.bestCombo, feverT: +G.feverT.toFixed(1),
    golden: G.goldenN, burnt: G.burntN, raw: G.rawN, served: G.servedN, completed: G.completedN, orderDone: G.orderDone, angry: G.angryN, bonusN: G.bonusN, pumpN: G.pumpN,
    moldCount: G.molds.length, cols: G.grid.cols, rows: G.grid.rows, centerMul: G.cfg.centerMul,
    heat: +G.heat.toFixed(2), speed: +G.speed.toFixed(2),
    bag: G.bag.map(f => ({ flavor: f.flavor, q: f.quality })),
    bonusReady: bfBonusReady(G),
    customers: G.cust.map(c => c ? ({ flavor: c.flavor, flavorKo: BF_FILL[c.flavor].ko, need: c.need, got: c.got, patience: +c.patience.toFixed(2), state: c.state, slot: c.slot, cx: Math.round(c.cx), cy: Math.round(c.cy), face: c.face, faceKey: (typeof c.face === 'string' ? c.face : BF_FACES[(c.face | 0) % BF_FACES.length]), rigFace: typeof c.face === 'string', bubble: c.bubble ? c.bubble.text : null }) : null),
    molds: G.molds.map(m => ({ st: m.st, fill: m.fill, golden: !!m.golden, quality: m.quality || null, t: +m.t.toFixed(2), flipAt: +((m.flipAt || 0)).toFixed(2), doneAt: +((m.doneAt || 0)).toFixed(2), flipAnim: +((m.flipAnim || 0)).toFixed(2), center: !!m.center, heatMul: m.heatMul })),
    tempo: G.cfg.tempo, banner: G.banner ? +G.banner.t.toFixed(2) : null, hitstopT: +((G.hitstopT || 0)).toFixed(3), bubbleNow: G.cust.map(c => c && c.bubble ? c.bubble.text : null),
    centers: G.molds.map((_, i) => G.moldRect(i)).map(r => ({ x: Math.round(r.cx), y: Math.round(r.cy) })),
    fillIdx: G.fillIdx,
    pump: { x: pm.x + pm.w / 2, y: pm.y + pm.h / 2, w: pm.w, h: pm.h },
    bonus: { x: bn.x + bn.w / 2, y: bn.y + bn.h / 2, w: bn.w, h: bn.h },
    vip: null
  };
};
W.stopV96_bungeo = function(){
  if (BF.G) {
    BF.G.active = false;
    if (BF.G._raf) { try { cancelAnimationFrame(BF.G._raf); } catch (e) {} BF.G._raf = null; }
    if (BF.G._fitT) { try { clearTimeout(BF.G._fitT); } catch (e) {} BF.G._fitT = null; }
    try { BF.G.root && BF.G.root.classList.remove('v96-fever'); } catch (e) {}
    BF.G._el = null;
  }
  /* v10.8-dev/pickle-bungeo-tech: 이탈 후 RT 에 남던 활성 게임·탭 핸들러 정리 (재입장 때 다시 설정됨) */
  if (RT.active === 'bungeo') { RT.active = null; RT.G = null; RT.onDown = null; RT.onMove = null; RT.onUp = null; }
};
/* v10.7 검수용: 리깅 손님(G/H/I) 얼굴·표정 상태·틀 탭·리그 이미지 로드 상태 */
V96.bungeoDebug = {
  setFaces(list){ const G = BF.G; if (!G) return null; (list || ['rig-g', 'rig-h', 'rig-i']).forEach((f, k) => { const c = G.cust[k]; if (c) { c.face = f; c.enter = 0; c.state = 'wait'; c.t = 0; c.patience = 0.9; } }); return G.cust.map(c => c.face); },
  setCust(k, state){ const G = BF.G; if (!G || !G.cust[k]) return null; const c = G.cust[k]; c.state = state; c.t = state === 'happy' || state === 'angry' ? 0.14 : 0; c.patience = state === 'angry' ? 0.2 : state === 'wait' ? 0.55 : c.patience; if (state === 'angry') { c.shake = 1; c.steam = 1; } return { state: c.state, face: c.face }; },
  tapMold(i){ bungeoMoldTap(i); const G = BF.G; return G ? { mold: G.molds[i].st, pours: (G.pours || []).length } : null; },
  debug(){ const G = BF.G; if (!G) return null; return { rigReady: BF_RIG_KEYS.map(k => ({ k: k, ok: bfRigReady(k) })), rigImgs: BF_RIG_PRE.map(n => ({ n: n, ok: !!(BF_RIG_IMG[n] && BF_RIG_IMG[n].complete && BF_RIG_IMG[n].naturalWidth > 0) })), faces: G.cust.map(c => c && c.face), pours: (G.pours || []).slice(), fillIdx: G.fillIdx }; }
};

/* ================================================================ 2) 펫 블럭 블라스트 (8×8) */
const BB = { G: null };
const BB_COLS = [
  { c: '#1f8bff', l: '#8fd0ff', d: '#0e4ea8' }, { c: '#ff3d9c', l: '#ffa8d0', d: '#a8135e' }, { c: '#3ddf5a', l: '#a8ffb8', d: '#178a2c' },
  { c: '#ffc83d', l: '#fff2a8', d: '#b07a00' }, { c: '#9c3de8', l: '#d6a8ff', d: '#5a1a94' }, { c: '#ff8000', l: '#ffc98a', d: '#a84a00' }, { c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8' }
];
/* v9.7: Kenney Puzzle Pack 2 보석 블럭 스프라이트 (색 인덱스 1..7 → 6종 PNG + 사이언 폴백) */
const BB_SPR = [null, 'block-blue', 'block-pink', 'block-green', 'block-yellow', 'block-red', 'block-orange', 'block-blue'];
function bbBlockImg(x, v, px, py, w, h, alpha){
  const name = BB_SPR[v];
  if (V96.gemCell(x,[null,'blue','pink','green','yellow','purple','orange','cyan'][v],px+w/2,py+h/2,w,h,alpha)) return true;
  if (name && V96.mgDraw(x, name, px + w / 2, py + h / 2, w, h, alpha == null ? 1 : alpha)) return true;
  const C = BB_COLS[v - 1]; V96.glossy(x, px, py, w, h, Math.min(9, w * 0.22), C.c, C.l, C.d); return false;
}
const BB_SHAPES = [
  { w: 1, h: 1, cells: [[0, 0]] }, { w: 2, h: 1, cells: [[0, 0], [0, 1]] }, { w: 3, h: 1, cells: [[0, 0], [0, 1], [0, 2]] },
  { w: 4, h: 1, cells: [[0, 0], [0, 1], [0, 2], [0, 3]] }, { w: 1, h: 2, cells: [[0, 0], [1, 0]] }, { w: 1, h: 3, cells: [[0, 0], [1, 0], [2, 0]] },
  { w: 1, h: 4, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] }, { w: 2, h: 2, cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  { w: 3, h: 2, cells: [[0, 0], [0, 1], [0, 2], [1, 1]] }, { w: 2, h: 2, cells: [[0, 0], [0, 1], [1, 1]] },
  { w: 2, h: 2, cells: [[0, 1], [1, 0], [1, 1]] }, { w: 3, h: 2, cells: [[0, 0], [1, 0], [1, 1], [1, 2]] },
  { w: 2, h: 3, cells: [[0, 1], [1, 0], [1, 1], [2, 0]] }, { w: 3, h: 1, cells: [[0, 0], [0, 1], [0, 2]] }, { w: 2, h: 3, cells: [[0, 0], [0, 1], [1, 0], [2, 0]] }
];
D.blockStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  return { n, goal: 2200 + n * 520, seed: 8100 + n * 29 };
};
function bbNewShapes(G){
  const out = []; for (let i = 0; i < 3; i++) { const s = BB_SHAPES[(Math.random() * BB_SHAPES.length) | 0]; out.push({ shape: s, color: 1 + ((Math.random() * BB_COLS.length) | 0) }); } return out;
}
function blockStart(stage){
  if (BB.G) { BB.G.active = false; if (BB.G._raf) { try { cancelAnimationFrame(BB.G._raf); } catch (e) {} BB.G._raf = null; } }
  const cfg = D.blockStage(stage);
  try { V96.bgImg('blockblast-bg'); } catch (e) {}
  const root = V96.mkHud('blockHud', '펫 블럭 블라스트', '8×8 로열 블루 보드 · 한 줄 가득 = 콤보 폭발!', '');
  const W_ = 420, H_ = 600;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = BB.G = { id: 'blockblast', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, grid: new Array(64).fill(0), tray: bbNewShapes(), sel: -1, combo: 0, bestCombo: 0, lines: 0, clears: 0, flash: [], pops: [], parts: [], res: null, placed: 0, allClearN: 0, shake: 0 };
  G.cell = 42; G.gx = 42; G.gy = 30;
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.goal;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>① 아래 블럭 선택 → ② 보드에 탭!</b><span class="v96-combo-lbl"></span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>가로·세로 한 줄을 가득 채우면 네온 글로우와 함께 폭발 · 동시에 2줄 = 레인보우 블래스트!</span>';
  /* v9.9 (#42052): 블럭 블라스트 진짜 블록 블라스트식 드래그 배치 (손가락보다 40 위에 블럭이 떠서 엄지에 안 가림) + 탭-선택→탭-배치 모두 지원 */
  RT.active = 'blockblast'; RT.onDown = (x, y) => blockDown(x, y); RT.onMove = (x, y) => blockMove(x, y); RT.onUp = (x, y) => blockUp(x, y);
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('blockblast', G, (dt) => blockStep(dt));
}
function bbTrayRects(G){ const y = 388; const slot = 128; const x0 = (420 - slot * 3) / 2; return G.tray.map((_, i) => ({ x: x0 + i * slot + 6, y, w: slot - 12, h: 150, cx: x0 + i * slot + slot / 2, cy: y + 75 })); }
function bbCanPlace(G, shape, aR, aC){
  if (aR < 0 || aC < 0 || aR + shape.h > 8 || aC + shape.w > 8) return false;
  for (const [r, c] of shape.cells) if (G.grid[(aR + r) * 8 + (aC + c)]) return false;
  return true;
}
function bbAnyFit(G){
  return G.tray.some(t => { if (!t) return false; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (bbCanPlace(G, t.shape, r, c)) return true; return false; });
}
function bbPreviewLines(G, shape, aR, aC){
  const tmp = G.grid.slice(); for (const [r, c] of shape.cells) tmp[(aR + r) * 8 + (aC + c)] = 1;
  const rows = [], cols = [];
  for (let r = 0; r < 8; r++) { let full = true; for (let c = 0; c < 8; c++) if (!tmp[r * 8 + c]) { full = false; break; } if (full) rows.push(r); }
  for (let c = 0; c < 8; c++) { let full = true; for (let r = 0; r < 8; r++) if (!tmp[r * 8 + c]) { full = false; break; } if (full) cols.push(c); }
  return { rows, cols };
}
function bbAnchorAt(G, sh, x, y){
  const c = Math.floor((x - G.gx) / G.cell), r = Math.floor((y - G.gy) / G.cell);
  if (c < 0 || c >= 8 || r < 0 || r >= 8) return null;
  let best = null, bestD = 1e9;
  for (let dr = 0; dr < sh.h; dr++) for (let dc = 0; dc < sh.w; dc++) {
    if (!sh.cells.some(q => q[0] === dr && q[1] === dc)) continue;
    const aR = r - dr, aC = c - dc;
    if (!bbCanPlace(G, sh, aR, aC)) continue;
    const d = Math.abs((aR + (sh.h - 1) / 2) - r) + Math.abs((aC + (sh.w - 1) / 2) - c);
    if (d < bestD) { bestD = d; best = { aR, aC }; }
  }
  return best;
}
function blockDown(x, y){
  const G = BB.G; if (!G || !G.active || G.over) return;
  const tr = bbTrayRects(G);
  for (let i = 0; i < 3; i++) if (G.tray[i] && inRect(x, y, tr[i].x, tr[i].y, tr[i].w, tr[i].h)) {
    G.sel = i; G.drag = { i, x, y, t0: performance.now() };
    V96.sfx('select'); V96.haptic(6); return;
  }
  G.drag = null; blockTap(x, y);
}
function blockMove(x, y){ const G = BB.G; if (!G || !G.drag) return; G.drag.x = x; G.drag.y = y; }
function blockUp(x, y){
  const G = BB.G; if (!G || !G.drag) return; const dr = G.drag; G.drag = null;
  const t = G.tray[dr.i]; if (!t) return;
  if (performance.now() - dr.t0 < 90 && Math.hypot(x - dr.x, y - dr.y) < 6) { return; } // 짧은 탭 = 선택만 유지 (탭→탭 배치 경로)
  const fy = y - 40; // v9.9: 손가락보다 40 위에 블럭이 떠서 엄지에 가리지 않음
  const anchor = bbAnchorAt(G, t.shape, x, fy);
  if (anchor) { bbPlace(G, dr.i, anchor.aR, anchor.aC); return; }
  const tr = bbTrayRects(G);
  if (inRect(x, y, tr[dr.i].x, tr[dr.i].y, tr[dr.i].w, tr[dr.i].h) || y > 392) { return; } // 트레이로 되돌림 = 선택 유지
  G.shake = 0.4; V96.sfx('err'); V96.haptic(16);
}
function blockTap(x, y){
  const G = BB.G; if (!G || !G.active || G.over) return;
  const tr = bbTrayRects(G);
  for (let i = 0; i < 3; i++) if (G.tray[i] && inRect(x, y, tr[i].x, tr[i].y, tr[i].w, tr[i].h)) { G.sel = G.sel === i ? -1 : i; V96.sfx('select'); V96.haptic(6); return; }
  if (G.sel < 0 || !G.tray[G.sel]) return;
  const c = Math.floor((x - G.gx) / G.cell), r = Math.floor((y - G.gy) / G.cell);
  if (r < 0 || r >= 8 || c < 0 || c >= 8) return;
  const sh = G.tray[G.sel].shape;
  // (r,c)를 덮도록 놓을 수 있는 가장 중앙에 가까운 앵커 선택
  let best = null, bestD = 1e9;
  for (let dr = 0; dr < sh.h; dr++) for (let dc = 0; dc < sh.w; dc++) {
    if (!sh.cells.some(q => q[0] === dr && q[1] === dc)) continue;
    const aR = r - dr, aC = c - dc;
    if (!bbCanPlace(G, sh, aR, aC)) continue;
    const d = Math.abs((aR + (sh.h - 1) / 2) - r) + Math.abs((aC + (sh.w - 1) / 2) - c);
    if (d < bestD) { bestD = d; best = { aR, aC }; }
  }
  if (!best) { G.shake = 0.5; V96.sfx('err'); V96.haptic(20); return; }
  bbPlace(G, G.sel, best.aR, best.aC);
}
function bbPlace(G, ti, aR, aC){
  const t = G.tray[ti]; const col = t.color; const sh = t.shape;
  for (const [r, c] of sh.cells) { G.grid[(aR + r) * 8 + (aC + c)] = col; G.pops.push({ r: aR + r, c: aC + c, t: 0 }); }
  G.tray[ti] = null; G.sel = -1; G.placed++; V96.sfx('action:blockSnap'); V96.haptic(10);
  G.score += sh.cells.length * 12;
  const rows = [], cols = [];
  for (let r = 0; r < 8; r++) { let full = true; for (let c = 0; c < 8; c++) if (!G.grid[r * 8 + c]) { full = false; break; } if (full) rows.push(r); }
  for (let c = 0; c < 8; c++) { let full = true; for (let r = 0; r < 8; r++) if (!G.grid[r * 8 + c]) { full = false; break; } if (full) cols.push(c); }
  const nLines = rows.length + cols.length;
  if (nLines > 0) {
    G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); G.lines += nLines; G.clears++;
    const mult = G.combo + (nLines - 1) * 0.5; const gain = Math.round((nLines * 120 + nLines * nLines * 30) * mult);
    G.score += gain;
    for (const r of rows) for (let c = 0; c < 8; c++) { const i = r * 8 + c; if (G.grid[i]) { G.flash.push({ r, c, t: 0.32 }); bbBurst(G, r, c, BB_COLS[G.grid[i] - 1].c); } G.grid[i] = 0; }
    for (const c of cols) for (let r = 0; r < 8; r++) { const i = r * 8 + c; if (G.grid[i]) { G.flash.push({ r, c, t: 0.32 }); bbBurst(G, r, c, BB_COLS[G.grid[i] - 1].c); } G.grid[i] = 0; }
    G.shake = 0.45 + Math.min(0.4, nLines * 0.12);
    V96.haptic(24); V96.sfx('action:blockClear', G.combo, Math.min(1.2, .65+nLines*.18)); if (nLines >= 2) { V96.confetti(G.root, 30); V96.banner(G.root, nLines >= 3 ? 'RAINBOW COMBO ×' + G.combo + '!' : 'DOUBLE BLAST!', 'fever'); } else { V96.banner(G.root, 'BLAST! ×' + G.combo, ''); }
    G.comboPulse = 0.7;
  } else { G.combo = 0; }
  // 올클리어
  if (G.grid.every(v => !v)) { G.allClearN++; G.score += 500; V96.confetti(G.root, 60); V96.sfx('fever'); V96.banner(G.root, 'ALL CLEAR! +500', 'fever'); }
  // 트레이 리필
  if (G.tray.every(x => !x)) G.tray = bbNewShapes(G);
  if (G.score >= G.cfg.goal) { V96.end('blockblast', G, { win: true, stage: G.stage, stars: G.score >= G.cfg.goal * 1.35 ? 3 : G.score >= G.cfg.goal * 1.15 ? 2 : 1, coins: 30 + G.stage * 7 + Math.round(G.score / 60), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo }); return; }
  if (!bbAnyFit(G)) { V96.end('blockblast', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); return; }
  if (G.tray.every(x => !x)) G.tray = bbNewShapes(G);
}
function bbBurst(G, r, c, col){ const cx = G.gx + c * G.cell + G.cell / 2, cy = G.gy + r * G.cell + G.cell / 2; for (let k = 0; k < 6; k++) G.parts.push({ x: cx, y: cy, vx: rnd(-120, 120), vy: rnd(-160, 40), life: 0.6, max: 0.6, c: col, r: rnd(2, 5) }); }
function blockStep(dt){
  const G = BB.G; if (!G || !G.active) return;
  G.shake = Math.max(0, G.shake - dt); G.comboPulse = Math.max(0, (G.comboPulse || 0) - dt);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const f of G.flash) f.t -= dt; G.flash = G.flash.filter(f => f.t > 0);
  for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 0.28);
  blockDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.combo >= 2 ? '콤보 ×' + G.combo : (G.combo === 1 ? '콤보 시작!' : '블럭을 놓아 보세요'); if (cl.textContent !== ct) cl.textContent = ct;
  const tag = G.root.querySelector('.v96-tag'); const tt = '배치 ' + G.placed + ' · 줄 ' + G.lines; if (tag.textContent !== tt) tag.textContent = tt;
}
function blockDraw(){
  const G = BB.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  if (!V96.drawBg(x, 'blockblast-bg', G.W, G.H, 0.18)) V96.backdrop(x, G.W, G.H, ['#1a3f9c', '#0d1e5c'], G.t);
  x.save(); if (G.shake > 0) x.translate(Math.sin(G.t * 70) * 5 * G.shake, Math.cos(G.t * 60) * 3 * G.shake);
  const cell = G.cell, gx = G.gx, gy = G.gy;
  // 보드 프레임 (로열 블루 네온)
  V96.rr(x, gx - 12, gy - 12, 8 * cell + 24, 8 * cell + 24, 24); x.fillStyle = '#08143c'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#3de0ff'; x.shadowColor = '#3de0ff'; x.shadowBlur = 18; x.stroke(); x.shadowBlur = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const px = gx + c * cell, py = gy + r * cell;
    V96.rr(x, px + 2, py + 2, cell - 4, cell - 4, 8); x.fillStyle = ((r + c) % 2 ? '#12307a' : '#163a8e'); x.fill();
    const v = G.grid[r * 8 + c];
    if (v) { const sc = 1 + (G.pops.some(p => p.r === r && p.c === c) ? 0.12 : 0); x.save(); x.translate(px + cell / 2, py + cell / 2); x.scale(sc, sc); bbBlockImg(x, v, -cell / 2 + 1, -cell / 2 + 1, cell - 2, cell - 2, 1); x.restore(); }
  }
  // 선택 블럭 미리보기 글로우 (같은 줄 완성 라인 하이라이트)
  if (G.sel >= 0 && G.tray[G.sel] && !G.drag) {
    const sh = G.tray[G.sel].shape; const C = BB_COLS[G.tray[G.sel].color - 1];
    // 가능한 배치의 완성 줄 미리보기: 가장 좋은 앵커 하나
    let best = null, bestN = -1;
    for (let r = 0; r <= 8 - sh.h; r++) for (let c = 0; c <= 8 - sh.w; c++) { if (!bbCanPlace(G, sh, r, c)) continue; const pv = bbPreviewLines(G, sh, r, c); const n = pv.rows.length + pv.cols.length; if (n > bestN) { bestN = n; best = { r, c, pv }; } }
    if (best) {
      for (const r of best.pv.rows) { V96.rr(x, gx + 2, gy + r * cell + 2, 8 * cell - 4, cell - 4, 8); x.fillStyle = 'rgba(61,224,255,.28)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#3de0ff'; x.stroke(); }
      for (const c of best.pv.cols) { V96.rr(x, gx + c * cell + 2, gy + 2, cell - 4, 8 * cell - 4, 8); x.fillStyle = 'rgba(61,224,255,.28)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#3de0ff'; x.stroke(); }
      for (const [rr, cc] of sh.cells) bbBlockImg(x, G.tray[G.sel].color, gx + (best.c + cc) * cell + 2, gy + (best.r + rr) * cell + 2, cell - 4, cell - 4, 0.42);
    }
  }
  // v9.9: 드래그 중 — 스냅 고스트 + 완성될 줄 하이라이트 + 손가락 위로 40 뜬 블럭
  if (G.drag && G.tray[G.drag.i]) {
    const tt = G.tray[G.drag.i]; const sh = tt.shape; const fy = G.drag.y - 40;
    const anchor = bbAnchorAt(G, sh, G.drag.x, fy);
    if (anchor) {
      const pv = bbPreviewLines(G, sh, anchor.aR, anchor.aC);
      for (const r of pv.rows) { V96.rr(x, gx + 2, gy + r * cell + 2, 8 * cell - 4, cell - 4, 8); x.fillStyle = 'rgba(255,224,51,.34)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#ffe033'; x.stroke(); }
      for (const c of pv.cols) { V96.rr(x, gx + c * cell + 2, gy + 2, cell - 4, 8 * cell - 4, 8); x.fillStyle = 'rgba(255,224,51,.34)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#ffe033'; x.stroke(); }
      for (const [rr, cc] of sh.cells) bbBlockImg(x, tt.color, gx + (anchor.aC + cc) * cell + 2, gy + (anchor.aR + rr) * cell + 2, cell - 4, cell - 4, 0.62);
    }
    const sz = 26; const sh2 = tt.shape; const ox = G.drag.x - sh2.w * sz / 2, oy = fy - sh2.h * sz / 2;
    x.save(); x.globalAlpha = 0.94; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 8; x.shadowOffsetY = 4;
    for (const [rr, cc] of sh2.cells) bbBlockImg(x, tt.color, ox + cc * sz + 1, oy + rr * sz + 1, sz - 2, sz - 2, 1);
    x.restore();
  }
  // 우주 배경 별
  x.globalAlpha = 0.5; for (let i = 0; i < 18; i++) { const sx = (i * 53 + 20) % 420, sy = (i * 37 + 6) % 600; x.fillStyle = ['#3de0ff', '#ff3d9c', '#ffc83d', '#fff'][i % 4]; x.beginPath(); x.arc(sx, sy, 1.5 + (i % 2), 0, TAU); x.fill(); } x.globalAlpha = 1;
  // 트레이
  const tr = bbTrayRects(G);
  for (let i = 0; i < 3; i++) {
    const t = G.tray[i]; const r = tr[i];
    V96.rr(x, r.x, r.y, r.w, r.h, 18); x.fillStyle = G.sel === i ? '#2a5fd0' : '#0d2466'; x.fill(); x.lineWidth = 4; x.strokeStyle = G.sel === i ? '#ffc83d' : '#3de0ff'; x.stroke();
    if (!t) continue;
    const sz = 26; const sh = t.shape;
    const ox = r.cx - sh.w * sz / 2, oy = r.cy - sh.h * sz / 2 - 6;
    for (const [rr, cc] of sh.cells) bbBlockImg(x, t.color, ox + cc * sz + 1, oy + rr * sz + 1, sz - 2, sz - 2, 1);
  }
  // 파티클/플래시
  for (const f of G.flash) { const px = gx + f.c * cell, py = gy + f.r * cell; V96.rr(x, px + 1, py + 1, cell - 2, cell - 2, 8); x.fillStyle = 'rgba(255,255,255,' + clamp(f.t / 0.32, 0, 1) * 0.85 + ')'; x.fill(); }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  x.restore();
}
W.startV96_blockblast = blockStart;
W.blockState = function(){ const G = BB.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, goal: G.cfg.goal, over: G.over, won: G.won, combo: G.combo, lines: G.lines, placed: G.placed, allClear: G.allClearN, sel: G.sel, grid: G.grid.slice(), tray: G.tray.map(t => t ? { w: t.shape.w, h: t.shape.h, cells: t.shape.cells, color: t.color } : null), board: { gx: G.gx, gy: G.gy, cell: G.cell }, trayRects: bbTrayRects(G).map(r => ({ x: Math.round(r.cx), y: Math.round(r.cy) })), drag: G.drag ? { i: G.drag.i, x: +G.drag.x.toFixed(1), y: +G.drag.y.toFixed(1), anchor: (function(){ const t = G.tray[G.drag.i]; if (!t) return null; const a = bbAnchorAt(G, t.shape, G.drag.x, G.drag.y - 40); return a ? [a.aR, a.aC] : null; })() } : null, cell: G.cell, gx: G.gx, gy: G.gy }; };
W.stopV96_blockblast = function(){ if (BB.G) { BB.G.active = false; BB.G._raf && cancelAnimationFrame(BB.G._raf); } };

/* ================================================================ 3) 펫 애로우 이스케이프 */
const AW = { G: null };
const AW_DIRS = [{ id: 'up', dr: -1, dc: 0, ko: '위', c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8' }, { id: 'right', dr: 0, dc: 1, ko: '오른쪽', c: '#ff8000', l: '#ffc98a', d: '#a84a00' }, { id: 'down', dr: 1, dc: 0, ko: '아래', c: '#ff3d9c', l: '#ffa8d0', d: '#a8135e' }, { id: 'left', dr: 0, dc: -1, ko: '왼쪽', c: '#3ddf5a', l: '#a8ffb8', d: '#178a2c' }];
D.arrowStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const size = n <= 4 ? 5 : n <= 10 ? 6 : n <= 18 ? 7 : 8;
  return { n, size, seed: 9100 + n * 53, par: size * size * 2 };
};
function awGen(size){
  // 역순 구성: 마지막에 놓인(먼저 탈출하는) 블록부터 — 자신의 진행 방향 경로가 비어 있을 때만 배치
  const grid = new Array(size * size).fill(null); const empties = [];
  for (let i = 0; i < size * size; i++) empties.push(i);
  for (let i = empties.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = empties[i]; empties[i] = empties[j]; empties[j] = t; }
  const cells = empties.slice(0, Math.round(size * size * (size <= 6 ? 0.62 : 0.54)));
  const order = [];
  // place in order: empties; for each candidate cell check direction path free among already placed
  const placedSet = new Set();
  for (const idx of cells) {
    const r = (idx / size) | 0, c = idx % size; const dirs = [];
    for (let d = 0; d < 4; d++) {
      const dir = AW_DIRS[d]; let ok = true, rr = r + dir.dr, cc = c + dir.dc;
      while (rr >= 0 && rr < size && cc >= 0 && cc < size) { if (grid[rr * size + cc]) { ok = false; break; } rr += dir.dr; cc += dir.dc; }
      if (ok) dirs.push(d);
    }
    if (!dirs.length) continue;
    const d = dirs[(Math.random() * dirs.length) | 0];
    grid[idx] = { dir: d, hue: (Math.random() * 6) | 0, fly: null }; placedSet.add(idx);
  }
  // 비어버린 칸은 다시 채움(실패 시 두 번 시도)
  if (placedSet.size < Math.round(size * size * 0.4)) return awGen(size);
  return { grid, size, total: placedSet.size };
}
function arrowStart(stage){
  const cfg = D.arrowStage(stage);
  const root = V96.mkHud('arrowHud', '펫 애로우 이스케이프', '화살표 방향이 막혀 있지 않으면 쌩— 탈출!', '');
  const W_ = 420, H_ = 560;
  const cv = V96.mountCanvas(root, W_, H_);
  const gen = awGen(cfg.size);
  const G = AW.G = { id: 'arrow', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, grid: gen.grid, size: gen.size, total: gen.total, left: gen.total, chain: 0, bestChain: 0, taps: 0, misses: 0, flying: [], parts: [], pops: [], shake: null, res: null };
  G.board = { x: (420 - 364) / 2, y: 60, cell: Math.floor(364 / G.size), pad: 6 }; G.board.size = G.board.cell * G.size;
  root.querySelector('.v96-goal').textContent = '/ ' + G.total;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>탭 = 탈출!</b><span class="v96-combo-lbl">연쇄 탈출 콤보를 노려 보세요</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>진행 방향으로 다른 블럭이 없어야 날아가요 · 막혀 있으면 흔들! 길을 먼저 뚫어 주세요</span>';
  RT.active = 'arrow'; RT.onDown = (x, y) => arrowTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('arrow', G, (dt) => arrowStep(dt));
}
function arrowTap(x, y){
  const G = AW.G; if (!G || !G.active || G.over) return;
  const b = G.board; const c = Math.floor((x - b.x) / b.cell), r = Math.floor((y - b.y) / b.cell);
  if (r < 0 || r >= G.size || c < 0 || c >= G.size) return;
  const i = r * G.size + c; const cell = G.grid[i]; if (!cell || cell.fly) return;
  G.taps++;
  const dir = AW_DIRS[cell.dir]; let rr = r + dir.dr, cc = c + dir.dc; let blocked = false;
  while (rr >= 0 && rr < G.size && cc >= 0 && cc < G.size) { if (G.grid[rr * G.size + cc]) { blocked = true; break; } rr += dir.dr; cc += dir.dc; }
  if (blocked) { G.misses++; G.chain = 0; G.shake = { i, t: 0.35 }; V96.sfx('err'); V96.haptic(18); G.pops.push({ x: b.x + c * b.cell + b.cell / 2, y: b.y + r * b.cell + 10, text: '막혔어!', c: '#ffd0c0', t: 0 }); return; }
  G.grid[i] = null; G.left--; G.chain++; G.bestChain = Math.max(G.bestChain, G.chain);
  const pts = 10 + (G.chain - 1) * 6; G.score += pts;
  G.flying.push({ x: b.x + c * b.cell + b.cell / 2, y: b.y + r * b.cell + b.cell / 2, dir: cell.dir, hue: cell.hue, t: 0, pts });
  V96.sfx('pop', Math.min(4, G.chain)); V96.haptic(8 + Math.min(12, G.chain * 2));
  for (let k = 0; k < 6; k++) G.parts.push({ x: b.x + c * b.cell + b.cell / 2, y: b.y + r * b.cell + b.cell / 2, vx: rnd(-90, 90) - dir.dc * 140, vy: rnd(-90, 90) - dir.dr * 140, life: 0.5, max: 0.5, c: dir.c, r: rnd(2, 4) });
  if (G.chain >= 3) { V96.banner(G.root, 'CHAIN ×' + G.chain + '!', G.chain >= 6 ? 'fever' : ''); if (G.chain >= 5) V96.confetti(G.root, 20); }
  if (G.left <= 0) {
    V96.end('arrow', G, { win: true, stage: G.stage, stars: G.misses === 0 ? 3 : G.misses <= 2 ? 2 : 1, coins: 30 + G.stage * 7 + G.bestChain * 4, xp: 18 + G.stage * 3, score: G.score + G.cfg.par, maxCombo: G.bestChain });
  }
}
function arrowStep(dt){
  const G = AW.G; if (!G || !G.active) return; G.t += dt;
  for (const f of G.flying) f.t += dt; G.flying = G.flying.filter(f => f.t < 0.5);
  if (G.shake) G.shake.t -= dt; if (G.shake && G.shake.t <= 0) G.shake = null;
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } G.parts = G.parts.filter(p => p.life > 0);
  for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 0.8);
  arrowDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = G.root.querySelector('.v96-tag'); const tt = '남은 블럭 ' + G.left + (G.chain >= 2 ? ' · 콤보 ×' + G.chain : ''); if (tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.bestChain >= 2 ? '최고 연쇄 ×' + G.bestChain : '연쇄 탈출 콤보를 노려 보세요'; if (cl.textContent !== ct) cl.textContent = ct;
}
function awArrow(x, cx, cy, sz, dirIdx){
  const dir = AW_DIRS[dirIdx]; x.save(); x.translate(cx, cy); x.rotate(Math.atan2(dir.dr, dir.dc));
  x.fillStyle = '#fff'; x.strokeStyle = P.ink; x.lineWidth = 3; x.lineJoin = 'round';
  const s = sz * 0.3; x.beginPath(); x.moveTo(s, 0); x.lineTo(-s * 0.55, -s * 0.8); x.lineTo(-s * 0.2, 0); x.lineTo(-s * 0.55, s * 0.8); x.closePath(); x.fill(); x.stroke();
  x.restore();
}
function arrowDraw(){
  const G = AW.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H);
  if (!V96.drawBg(x, 'v100/arrow-bg', G.W, G.H, 0.06)) V96.backdrop(x, G.W, G.H, ['#2fd07a', '#0b7a46'], G.t);
  const b = G.board; const cell = b.cell;
  x.save(); if (G.shake) x.translate(Math.sin(G.t * 80) * 6, 0);
  V96.rr(x, b.x - 10, b.y - 10, b.size + 20, b.size + 20, 24); x.fillStyle = '#064a2c'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#1a1c20'; x.stroke();
  for (let r = 0; r < G.size; r++) for (let c = 0; c < G.size; c++) {
    const px = b.x + c * cell, py = b.y + r * cell;
    V96.rr(x, px + 2, py + 2, cell - 4, cell - 4, 10); x.fillStyle = ((r + c) % 2 ? '#0f8a52' : '#0c7d49'); x.fill();
    const ce = G.grid[r * G.size + c]; if (!ce) continue;
    const dir = AW_DIRS[ce.dir]; const wob = G.shake && G.shake.i === r * G.size + c ? Math.sin(G.shake.t * 90) * 5 : 0;
    x.save(); x.translate(wob, 0);
    /* v10.0: v100 광택 타일 PNG (arrow-up/right/down/left) */
    if (!V96.mgDraw(x, 'v100/arrow-' + dir.id, px + cell / 2, py + cell / 2, cell - 6, cell - 6, 1)) {
      V96.glossy(x, px + 5, py + 5, cell - 10, cell - 10, 12, dir.c, dir.l, dir.d);
      awArrow(x, px + cell / 2, py + cell / 2, cell * 0.86, ce.dir);
    }
    x.restore();
  }
  for (const f of G.flying) {
    const dir = AW_DIRS[f.dir]; const dist = f.t * 620; const px = f.x + dir.dc * dist, py = f.y + dir.dr * dist; const a = clamp(1 - f.t / 0.5, 0, 1);
    x.globalAlpha = a; x.fillStyle = dir.c; x.beginPath(); x.arc(px, py, cell * 0.32, 0, TAU); x.fill();
    for (let k = 1; k <= 3; k++) { x.globalAlpha = a * (0.4 - k * 0.1); x.beginPath(); x.arc(px - dir.dc * k * 18, py - dir.dr * k * 18, cell * (0.28 - k * 0.05), 0, TAU); x.fill(); }
    x.globalAlpha = a; x.font = '800 20px Jalnan, sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = P.ink; x.strokeText('+' + f.pts, px, py - 20); x.fillStyle = '#fff'; x.fillText('+' + f.pts, px, py - 20);
    x.globalAlpha = 1;
  }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  for (const q of G.pops) { x.globalAlpha = clamp(1 - q.t / 0.8, 0, 1); x.font = '800 22px Jalnan, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = P.ink; x.strokeText(q.text, q.x, q.y - q.t * 30); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - q.t * 30); x.globalAlpha = 1; }
  x.restore();
}
W.startV96_arrow = arrowStart;
W.arrowState = function(){ const G = AW.G; if (!G) return null; return { active: !!G.active, stage: G.stage, size: G.size, score: G.score, left: G.left, total: G.total, chain: G.chain, bestChain: G.bestChain, taps: G.taps, misses: G.misses, over: G.over, won: G.won, grid: G.grid.map(c => c ? { dir: c.dir } : null), board: G.board }; };
W.stopV96_arrow = function(){ if (AW.G) { AW.G.active = false; AW.G._raf && cancelAnimationFrame(AW.G._raf); } };

/* ================================================================ 4) 펫 포션 소트 */
const PT = { G: null };
const PT_COLORS = [
  { c: '#ff3d9c', l: '#ffa8d0', d: '#a8135e', ko: '딸기' }, { c: '#3de0ff', l: '#c0f6ff', d: '#0e88a8', ko: '소다' }, { c: '#ffc83d', l: '#fff2a8', d: '#b07a00', ko: '레몬' },
  { c: '#3ddf5a', l: '#a8ffb8', d: '#178a2c', ko: '민트' }, { c: '#9c3de8', l: '#d6a8ff', d: '#5a1a94', ko: '포도' }, { c: '#ff8000', l: '#ffc98a', d: '#a84a00', ko: '오렌지' }, { c: '#e8232e', l: '#ff9a9a', d: '#8a0a12', ko: '체리' }
];
D.potionStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const colors = n <= 3 ? 4 : n <= 10 ? 5 : n <= 20 ? 6 : 7;
  const tubes = colors + 2;
  return { n, colors, tubes, cap: 4, moves: 34 + Math.floor((30 - n) / 2), seed: 10100 + n * 61 };
};
function ptGen(colors, tubes, cap){
  for (let attempt = 0; attempt < 60; attempt++) {
    const balls = []; for (let c = 0; c < colors; c++) for (let k = 0; k < cap; k++) balls.push(c);
    for (let i = balls.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = balls[i]; balls[i] = balls[j]; balls[j] = t; }
    const arr = []; for (let t = 0; t < tubes; t++) arr.push(t < colors ? balls.slice(t * cap, (t + 1) * cap) : []);
    // 이미 완성된 관/4개 연속 같은색 방지
    const done = arr.filter(a => a.length === cap && a.every(v => v === a[0])).length;
    if (done > 0) continue;
    if (arr.some(a => a.length >= 3 && a[a.length - 1] === a[a.length - 2] && a[a.length - 2] === a[a.length - 3])) continue;
    return arr;
  }
  const balls = []; for (let c = 0; c < colors; c++) for (let k = 0; k < cap; k++) balls.push(c);
  const arr = []; for (let t = 0; t < tubes; t++) arr.push(t < colors ? balls.slice(t * cap, (t + 1) * cap) : []); return arr;
}
function potionStart(stage){
  const cfg = D.potionStage(stage);
  const root = V96.mkHud('potionHud', '펫 포션 소트', '같은 색 포션끼리 부어 정렬 · 가득 차면 뽕!', '');
  const W_ = 420, H_ = 560;
  const cv = V96.mountCanvas(root, W_, H_);
  const G = PT.G = { id: 'potionsort', active: true, t: 0, stage, cfg, root, cv, W: W_, H: H_, over: false, won: false, score: 0, tubes: ptGen(cfg.colors, cfg.tubes, cfg.cap), sel: -1, moves: cfg.moves, doneTubes: 0, combo: 0, bestCombo: 0, pops: [], parts: [], cork: [], shakeT: 0, pour: null, splash: null, mascot: null, mascotCheer: 0, res: null };
  root.querySelector('.v96-goal').textContent = '/ ' + cfg.colors;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>① 관 선택 → ② 부을 관 선택!</b><span class="v96-combo-lbl"></span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>같은 색이 위에 있거나 빈 관에만 부을 수 있어요 · 한 관을 같은 색 4개로 채우면 코르크가 뿅!</span>';
  RT.active = 'potionsort'; RT.onDown = (x, y) => potionTap(x, y); RT.onMove = null; RT.onUp = null;
  V96.bindTap(cv, W_, H_, () => {});
  V96.fitCanvas(cv, W_, H_); setTimeout(() => V96.fitCanvas(cv, W_, H_), 60);
  V96.startLoop('potionsort', G, (dt) => potionStep(dt));
}
function ptLayout(G){
  /* v10.1(43279): 두 줄 사이 넉넉한 숨(36px) · 알약상자 위에 깔끔히 중앙 정렬 */
  const n = G.cfg.tubes; const perRow = n <= 6 ? 3 : 4; const rows = Math.ceil(n / perRow);
  const cw = 388 / perRow, tw = Math.min(82, cw - 22), th = 146, gapY = 36; const out = [];
  const totalH = rows * th + (rows - 1) * gapY; const y0 = Math.round((560 - totalH) / 2 - 16);
  for (let i = 0; i < n; i++) { const r = (i / perRow) | 0, c = i % perRow; const inRow = Math.min(perRow, n - r * perRow); const rowW = inRow * cw; const x0 = (420 - rowW) / 2; out.push({ x: x0 + c * cw + (cw - tw) / 2, y: y0 + r * (th + gapY), w: tw, h: th, cx: x0 + c * cw + cw / 2 }); }
  return out;
}
function ptTopRun(tube){ if (!tube.length) return 0; const c = tube[tube.length - 1]; let n = 1; for (let i = tube.length - 2; i >= 0; i--) { if (tube[i] === c) n++; else break; } return n; }
function ptComplete(tube, cap){ return tube.length === cap && tube.every(v => v === tube[0]); }
function potionTap(x, y){
  const G = PT.G; if (!G || !G.active || G.over) return;
  if (G.pour) return; /* v10.1: 따르는 중에는 입력 잠금 */
  const L = ptLayout(G); let hit = -1;
  for (let i = 0; i < L.length; i++) if (inRect(x, y, L[i].x - 6, L[i].y - 10, L[i].w + 12, L[i].h + 20)) { hit = i; break; }
  if (hit < 0) return;
  const cap = G.cfg.cap;
  if (G.sel < 0) { const t = G.tubes[hit]; if (!t.length || ptComplete(t, cap)) { V96.sfx('err'); return; } G.sel = hit; V96.sfx('select'); V96.haptic(6); return; }
  if (G.sel === hit) { G.sel = -1; V96.sfx('cancel'); return; }
  const from = G.sel; const a = G.tubes[from], b = G.tubes[hit];
  if (ptComplete(b, cap)) { V96.sfx('err'); G.sel = hit; return; }
  const col = a[a.length - 1]; const run = ptTopRun(a);
  if (b.length && b[b.length - 1] !== col) { V96.sfx('err'); G.shakeT = 0.3; G.shakeIdx = hit; G.sel = hit; V96.haptic(16); return; }
  const space = cap - b.length; const mv = Math.min(run, space);
  if (mv <= 0) { G.sel = hit; return; }
  /* v10.1(42936): 들기 → 이동 → 55° 기울임 → 유리 같은 곡선 줄기 → 물결·기포 → 별 마개 뿅! */
  G.sel = -1;
  G.pour = { from, to: hit, col, mv, t: 0, dur: 0.82, applied: false, dir: L[hit].cx >= L[from].cx ? 1 : -1 };
  V96.sfx('select'); V96.haptic(8);
  try { V96.mgImg('tile-cat'); } catch (e) {}
}
function ptApplyPour(G){
  const P0 = G.pour; if (!P0 || P0.applied) return; P0.applied = true;
  const cap = G.cfg.cap; const a = G.tubes[P0.from], b = G.tubes[P0.to]; if (!a || !b || !a.length) return;
  const col = a[a.length - 1]; const mv = Math.min(P0.mv, ptTopRun(a), cap - b.length);
  for (let k = 0; k < mv; k++) b.push(a.pop());
  G.moves--; G.splash = { i: P0.to, t: 0, col };
  V96.sfx('action:potionPour', mv); V96.haptic(8);
  if (ptComplete(b, cap)) {
    G.doneTubes++; G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); G.score += 120 + G.combo * 30;
    const L = ptLayout(G); G.cork.push({ i: P0.to, t: 0, star: true }); V96.sfx('action:cork', G.combo); V96.haptic(20);
    for (let k = 0; k < 18; k++) G.parts.push({ x: L[P0.to].cx, y: L[P0.to].y - 6, vx: rnd(-140, 140), vy: rnd(-260, -60), life: 0.8, max: 0.8, c: PT_COLORS[col % PT_COLORS.length].c, r: rnd(2, 5) });
    try { D.FX.boom({ x: (G.cv.getBoundingClientRect().left + L[P0.to].cx / G.W * G.cv.getBoundingClientRect().width), y: (G.cv.getBoundingClientRect().top + L[P0.to].y / G.H * G.cv.getBoundingClientRect().height), intensity: 1.1, text: 'POP!', color: PT_COLORS[col % PT_COLORS.length].c, sound: false, spread: 0.7 }); } catch (e) {}
    V96.banner(G.root, 'POP! ' + PT_COLORS[col % PT_COLORS.length].ko + ' 완성!', 'fever');
    G.mascotCheer = 1;
  } else { G.combo = 0; }
  const allDone = G.tubes.every(t => !t.length || ptComplete(t, cap));
  if (allDone || G.doneTubes >= G.cfg.colors) {
    G.score += G.moves * 12;
    V96.end('potionsort', G, { win: true, stage: G.stage, stars: G.moves >= G.cfg.moves * 0.45 ? 3 : G.moves >= G.cfg.moves * 0.2 ? 2 : 1, coins: 30 + G.stage * 7 + Math.round(G.score / 8), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo });
    return;
  }
  if (G.moves <= 0) { V96.end('potionsort', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); }
}
function potionStep(dt){
  const G = PT.G; if (!G || !G.active) return; G.t += dt;
  G.shakeT = Math.max(0, G.shakeT - dt);
  if (G.pour) {
    G.pour.t += dt;
    if (!G.pour.applied && G.pour.t >= 0.44) ptApplyPour(G);
    if (G.pour.t >= G.pour.dur) G.pour = null;
  }
  if (G.splash) { G.splash.t += dt; if (G.splash.t > 0.6) G.splash = null; }
  if (G.mascotCheer > 0) G.mascotCheer = Math.max(0, G.mascotCheer - dt * 1.6);
  for (const c of G.cork) c.t += dt; G.cork = G.cork.filter(c => c.t < 0.9);
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; } G.parts = G.parts.filter(p => p.life > 0);
  potionDraw();
  const sc = G.root.querySelector('.v96-score'); const v = G.score + G.doneTubes * 100; if (sc.textContent !== String(v)) sc.textContent = v;
  const tag = G.root.querySelector('.v96-tag'); const tt = '이동 ' + G.moves + ' · 완성 ' + G.doneTubes + '/' + G.cfg.colors; if (tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.pour ? '콸— 따르는 중!' : G.bestCombo >= 2 ? '최고 연속 완성 ×' + G.bestCombo : '같은 색 포션을 모아 보세요'; if (cl.textContent !== ct) cl.textContent = ct;
}
function ptTubePath(x, px, py, w, h, radTop, radBot){
  const rt = Math.min(w / 2, radTop == null ? 10 : radTop), rb = Math.min(w / 2, radBot == null ? w * 0.44 : radBot);
  x.beginPath(); x.moveTo(px + rt, py); x.lineTo(px + w - rt, py); x.quadraticCurveTo(px + w, py, px + w, py + rt);
  x.lineTo(px + w, py + h - rb); x.quadraticCurveTo(px + w, py + h, px + w - rb, py + h);
  x.lineTo(px + rb, py + h); x.quadraticCurveTo(px, py + h, px, py + h - rb); x.lineTo(px, py + rt); x.quadraticCurveTo(px, py, px + rt, py); x.closePath();
}
function ptDrawTube(x, G, i, r, ox, oy, rot, alpha){
  const cap = G.cfg.cap; const tube = G.tubes[i]; const done = ptComplete(tube, cap);
  x.save(); x.globalAlpha = alpha == null ? 1 : alpha;
  x.translate(r.cx + (ox || 0), r.y + r.h + (oy || 0)); x.rotate(rot || 0); x.translate(-r.cx, -(r.y + r.h));
  if (G.sel === i) x.translate(0, -14);
  if (G.shakeT > 0 && G.shakeIdx === i) x.translate(Math.sin(G.t * 90) * 5, 0);
  const gx = r.x + 4, gy = r.y + 8, gw = r.w - 8, gh = r.h - 10;
  /* 바닥 그림자 */
  x.save(); x.globalAlpha *= 0.28; x.fillStyle = '#4A3321'; x.beginPath(); x.ellipse(r.cx + 2, r.y + r.h + 4, r.w * 0.46, 8, 0, 0, TAU); x.fill(); x.restore();
  /* 유리 몸통 (벡터 시험관) */
  ptTubePath(x, gx, gy, gw, gh, 12, gw * 0.46); x.fillStyle = 'rgba(255,255,255,.20)'; x.fill();
  /* 액체 — 유리 내부 클립으로만 */
  x.save(); ptTubePath(x, gx + 2.5, gy + 2.5, gw - 5, gh - 6, 10, (gw - 5) * 0.44); x.clip();
  const topY = gy + 16, baseY = gy + gh - 6, span = baseY - topY, unit = span / cap;
  /* 빈 유리 뒤판 살짝 어둡게 (액체 대비) */
  x.fillStyle = 'rgba(74,51,33,.10)'; x.fillRect(gx, gy, gw, gh);
  for (let k = 0; k < tube.length; k++) {
    const C = PT_COLORS[tube[k] % PT_COLORS.length]; const py = baseY - (k + 1) * unit;
    const lg = x.createLinearGradient(gx, 0, gx + gw, 0); lg.addColorStop(0, C.c); lg.addColorStop(0.42, C.l); lg.addColorStop(0.62, C.c); lg.addColorStop(1, C.c);
    x.fillStyle = lg; x.fillRect(gx, py, gw, unit + 0.8);
    x.fillStyle = 'rgba(255,255,255,.30)'; x.fillRect(gx, py, gw, 2.4);
    x.fillStyle = 'rgba(20,12,40,.22)'; x.fillRect(gx, py + unit - 2, gw, 2.4);
  }
  /* 윗면 물결 (액체가 있으면) */
  if (tube.length) { const C = PT_COLORS[tube[tube.length - 1] % PT_COLORS.length]; const wy = baseY - tube.length * unit; x.save(); x.globalAlpha *= 0.85; x.fillStyle = C.l; x.beginPath(); x.moveTo(gx, wy + 1.5); for (let k = 0; k <= 4; k++) x.quadraticCurveTo(gx + (k + 0.5) * gw / 4, wy + (k % 2 ? -2.6 : 3.4) + Math.sin(G.t * 4.2 + k + i) * 1.2, gx + (k + 1) * gw / 4, wy + 1.5); x.lineTo(gx + gw, wy + 4); x.lineTo(gx, wy + 4); x.closePath(); x.fill(); x.restore(); }
  /* 유리 하이라이트 (클립 안) */
  x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(gx + gw * 0.26, gy + gh * 0.42, gw * 0.09, gh * 0.30, 0.06, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.ellipse(gx + gw * 0.78, gy + gh * 0.66, gw * 0.05, gh * 0.18, -0.05, 0, TAU); x.fill();
  x.restore();
  /* 유리 테두리 */
  ptTubePath(x, gx, gy, gw, gh, 12, gw * 0.46); x.lineWidth = 4; x.strokeStyle = done ? '#F3C25A' : 'rgba(74,51,33,.92)'; x.stroke();
  ptTubePath(x, gx + 2.6, gy + 2.6, gw - 5.2, gh - 5.2, 10, (gw - 5.2) * 0.44); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke();
  /* 입구 림 */
  x.fillStyle = done ? '#F3C25A' : '#FFF7E6'; V96.rr(x, r.x - 1, r.y + 2, r.w + 2, 12, 6); x.fill(); x.lineWidth = 3; x.strokeStyle = '#4A3321'; x.stroke();
  /* 코르크 (완성 시 황금 별 코르크) */
  if (done) {
    const cg = x.createLinearGradient(r.cx - 18, 0, r.cx + 18, 0); cg.addColorStop(0, '#F3C25A'); cg.addColorStop(0.5, '#FFE9A0'); cg.addColorStop(1, '#E09A2A');
    V96.rr(x, r.cx - 18, r.y - 14, 36, 20, 7); x.fillStyle = cg; x.fill(); x.lineWidth = 3; x.strokeStyle = '#4A3321'; x.stroke();
    x.save(); x.translate(r.cx, r.y - 6); x.rotate(Math.sin(G.t * 3 + i) * 0.2); x.fillStyle = '#FFF7E6'; x.strokeStyle = '#4A3321'; x.lineWidth = 2.2; x.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 3.2 : 7.5; const a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); x.stroke(); x.restore();
  } else {
    V96.rr(x, r.cx - 13, r.y - 6, 26, 12, 4); x.fillStyle = '#C98A4B'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#4A3321'; x.stroke();
  }
  if (done) { const pu = 0.5 + 0.5 * Math.sin(G.t * 6 + i); x.save(); x.globalAlpha = 0.5 + 0.4 * pu; x.lineWidth = 3; x.strokeStyle = '#FFE14A'; ptTubePath(x, gx - 4, gy - 4, gw + 8, gh + 8, 14, gw * 0.48); x.stroke(); x.restore(); }
  if (G.sel === i) { x.font = "700 14px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = '#4A3321'; x.strokeText('선택!', r.cx, r.y + r.h + 22); x.fillStyle = '#FFE14A'; x.fillText('선택!', r.cx, r.y + r.h + 22); }
  x.restore();
}
function potionDraw(){
  const G = PT.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 매 프레임 지움 */
  /* v10.2: 배경은 .v96-screen 풀블리드 CSS 아트(potion-bg) — 캔버스는 투명하게 게임 요소만 그림 */
  const L = ptLayout(G); const cap = G.cfg.cap; const pour = G.pour;
  for (let i = 0; i < L.length; i++) {
    if (pour && i === pour.from) continue; /* 따르는 관은 따로 그림 */
    ptDrawTube(x, G, i, L[i], 0, 0, 0, 1);
  }
  /* ==== v10.1: 붓기 애니메이션 (들기 → 이동 → 55° 기울임 → 곡선 줄기 + 물결·기포) ==== */
  if (pour) {
    const r0 = L[pour.from], r1 = L[pour.to]; const t = pour.t;
    /* 스테이지별 목표 위치 */
    const hovX = r1.cx - pour.dir * 112, hovY = r1.y - 118;
    let px, py, rot;
    if (t < 0.2) { const u = clamp(t / 0.2, 0, 1), e = 1 - Math.pow(1 - u, 3); px = r0.cx + (hovX - r0.cx) * e; py = r0.y + (hovY - r0.y) * e - Math.sin(u * Math.PI) * 22; rot = pour.dir * 0.10 * e; }
    else if (t < 0.32) { const u = (t - 0.2) / 0.12; px = hovX; py = hovY - Math.sin(u * Math.PI) * 6; rot = 0; }
    else if (t < 0.66) { const u = clamp((t - 0.32) / 0.12, 0, 1), e = u * u * (3 - 2 * u); px = hovX; py = hovY; rot = pour.dir * 0.96 * e; }
    else { const u = clamp((t - 0.66) / 0.16, 0, 1), e = 1 - Math.pow(1 - u, 2); px = hovX + (r0.cx - hovX) * e; py = hovY + (r0.y - hovY) * e - Math.sin(u * Math.PI) * 18; rot = pour.dir * 0.96 * (1 - e); }
    /* 곡선 줄기 (0.40 ~ 0.70) */
    if (t >= 0.40 && t <= 0.70) {
      const C = PT_COLORS[pour.col % PT_COLORS.length]; const su = clamp((t - 0.40) / 0.06, 0, 1), eu = clamp((0.70 - t) / 0.06, 0, 1); const flow = Math.min(su, eu);
      const mouthX = r1.cx + pour.dir * 4, mouthY = r1.y - 54; /* 기울어진 관 입구에서 곧게 떨어지는 줄기 */
      const tx = r1.cx, ty = r1.y + 12;
      const cpx = r1.cx + pour.dir * 10, cpy = r1.y - 24;
      x.save(); x.globalAlpha = flow; x.lineCap = 'round';
      x.lineWidth = 16 + Math.sin(G.t * 40) * 1.5; x.strokeStyle = 'rgba(20,12,40,.55)';
      x.beginPath(); x.moveTo(mouthX, mouthY); x.quadraticCurveTo(cpx, cpy, tx, ty); x.stroke();
      x.lineWidth = 13 + Math.sin(G.t * 40) * 1.5; x.strokeStyle = C.c; x.beginPath(); x.moveTo(mouthX, mouthY); x.quadraticCurveTo(cpx, cpy, tx, ty); x.stroke();
      x.lineWidth = 4.5; x.strokeStyle = C.l; x.globalAlpha = flow * 0.85; x.beginPath(); x.moveTo(mouthX - 3, mouthY); x.quadraticCurveTo(cpx - 3, cpy, tx - 2, ty - 2); x.stroke();
      /* 떨어지는 방울 + 기포 */
      for (let k = 0; k < 4; k++) { const du = ((G.t * 2.2 + k * 0.25) % 1); const dx2 = mouthX + (tx - mouthX) * du, dy2 = mouthY + (ty - mouthY) * du - Math.sin(du * Math.PI) * 8; x.globalAlpha = flow * (1 - du * 0.4); x.fillStyle = k % 2 ? C.l : '#fff'; x.beginPath(); x.arc(dx2 + Math.sin(G.t * 20 + k) * 3, dy2, 2.4 + (k % 2), 0, TAU); x.fill(); }
      x.restore();
    }
    /* 물결 + 기포 (대상 관 안) */
    const su2 = G.splash ? clamp(G.splash.t / 0.55, 0, 1) : 0;
    if (t >= 0.44 && t <= 0.72 || (G.splash && G.splash.t < 0.55)) {
      const C = PT_COLORS[pour.col % PT_COLORS.length]; const wy = r1.y + r1.h * 0.5 + 10;
      x.save(); x.globalAlpha = 0.75;
      for (let k = 0; k < 3; k++) { const u = ((G.t * 2.6 + k * 0.33) % 1); x.globalAlpha = (1 - u) * 0.7; x.strokeStyle = C.l; x.lineWidth = 2.6; x.beginPath(); x.ellipse(r1.cx, wy + k * 8, 14 + u * 14, 5 + u * 4, 0, 0, TAU); x.stroke(); }
      for (let k = 0; k < 5; k++) { const bu = ((G.t * 1.8 + k * 0.21) % 1); x.globalAlpha = (1 - bu) * 0.85; x.fillStyle = k % 2 ? '#fff' : C.l; x.beginPath(); x.arc(r1.cx + Math.sin(G.t * 9 + k * 2) * 12, wy + 6 - bu * 44, 2 + bu * 3, 0, TAU); x.fill(); }
      x.restore();
    }
    ptDrawTube(x, G, pour.from, r0, px - r0.cx, py - r0.y, rot, 1);
  }
  /* ==== v10.1: 코르크 별 마개 뿅! ==== */
  for (const c of G.cork) { const r = L[c.i]; const a = clamp(1 - c.t / 0.9, 0, 1); for (let k = 0; k < 8; k++) { const ang = k / 8 * TAU; const d = 20 + c.t * 120; x.globalAlpha = a; V96.rr(x, r.cx + Math.cos(ang) * d - 5, r.y - 20 + Math.sin(ang) * d - 5 + c.t * c.t * 200, 10, 10, 3); x.fillStyle = ['#ffe14a', '#ff3d9c', '#3de0ff', '#fff'][k % 4]; x.fill(); } x.globalAlpha = 1;
    /* 황금 별 코르크 팝 */
    const sy = r.y - 10 - c.t * 70 + c.t * c.t * 90; x.save(); x.globalAlpha = clamp(1 - c.t / 0.9, 0, 1); x.translate(r.cx, sy); x.rotate(c.t * 5); x.fillStyle = '#FFE14A'; x.strokeStyle = P.ink; x.lineWidth = 3; x.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 7 : 16; const ang = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } x.closePath(); x.fill(); x.stroke(); x.restore(); }
  for (const p of G.parts) { x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  /* ==== v10.4: 연금술사 고양이 마스코트 — 실제 스프라이트(tile-cat.png) + 드롭섀도 + 숨쉬기/통통 바운스 (도형 땜빵 제거) ==== */
  try {
    const bob = Math.sin(G.t * 2.6) * 3.5;
    const cheer = G.mascotCheer > 0 ? Math.abs(Math.sin(G.t * 14)) * 16 * G.mascotCheer : 0;
    const mx = 352, my = 512 + bob - cheer;
    x.save();
    x.globalAlpha = 0.30; x.fillStyle = '#1A0F2E'; x.beginPath(); x.ellipse(mx, 543, 28 - bob * 0.8, 6.5, 0, 0, TAU); x.fill(); x.restore();
    x.save(); x.shadowColor = 'rgba(20,10,40,.55)'; x.shadowBlur = 10; x.shadowOffsetY = 5;
    V96.mgDraw(x, 'tile-cat', mx, my, 80, 68, 1);
    x.restore();
    if (G.pour || G.mascotCheer > 0.05) {
      const txt = G.pour ? '콸~' : '짠!'; const bx = mx + 4, by = my - 44;
      x.save(); x.font = "700 11px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      const tw = x.measureText(txt).width + 16;
      V96.rr(x, bx - tw / 2, by - 10, tw, 20, 10); x.fillStyle = '#FFF7E6'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#4A3321'; x.stroke();
      x.fillStyle = '#4A3321'; x.fillText(txt, bx, by + 0.5); x.restore();
    }
  } catch (e) {}
}
W.startV96_potionsort = potionStart;
W.potionState = function(){ const G = PT.G; if (!G) return null; return { active: !!G.active, stage: G.stage, score: G.score, moves: G.moves, colors: G.cfg.colors, cap: G.cfg.cap, sel: G.sel, done: G.doneTubes, over: G.over, won: G.won, tubes: G.tubes.map(t => t.slice()), centers: ptLayout(G).map(r => ({ x: Math.round(r.cx), y: Math.round(r.y + r.h / 2) })) }; };
W.stopV96_potionsort = function(){ if (PT.G) { PT.G.active = false; PT.G._raf && cancelAnimationFrame(PT.G._raf); } };


/* -------- API: 논리 좌표 탭/드래그 (테스트 · 접근성) -------- */
Object.assign(V96.api, {
  v96Tap(x, y){
    const cv = v96ActiveCanvas(); if (!cv) return false;
    const r = cv.getBoundingClientRect(); const cx = r.left + x / (cv._lw || 420) * r.width, cy = r.top + y / (cv._lh || 560) * r.height;
    try { cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: cx, clientY: cy, bubbles: true, pointerId: 11, pointerType: 'touch', isPrimary: true })); cv.dispatchEvent(new PointerEvent('pointerup', { clientX: cx, clientY: cy, bubbles: true, pointerId: 11, pointerType: 'touch', isPrimary: true })); } catch (e) { return false; }
    return true;
  },
  v96Drag(x0, y0, x1, y1){
    const cv = v96ActiveCanvas(); if (!cv) return false;
    const r = cv.getBoundingClientRect(); const P = (x, y) => ({ clientX: r.left + x / (cv._lw || 420) * r.width, clientY: r.top + y / (cv._lh || 560) * r.height });
    try {
      cv.dispatchEvent(new PointerEvent('pointerdown', Object.assign(P(x0, y0), { bubbles: true, pointerId: 12, pointerType: 'touch', isPrimary: true })));
      for (let i = 1; i <= 6; i++) cv.dispatchEvent(new PointerEvent('pointermove', Object.assign(P(x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6), { bubbles: true, pointerId: 12, pointerType: 'touch', isPrimary: true })));
      cv.dispatchEvent(new PointerEvent('pointerup', Object.assign(P(x1, y1), { bubbles: true, pointerId: 12, pointerType: 'touch', isPrimary: true })));
    } catch (e) { return false; }
    return true;
  }
});


Object.assign(V96.api, {
  v96Finish(res){ const G = RT.G; if (!G || !G.active) return false; G._forceEnd = res || { win: true, stars: 3 }; return true; },
  v96Active(){ return RT.active; }
});

/* -------- 스톱퍼 & 업데이트 훅 등록 (v96-core 가 W.arcadeStart 를 감싸므로 여기서는 개별 stop 만 노출) -------- */
W.v96StopA = function(){ ['bungeo', 'blockblast', 'arrow', 'potionsort'].forEach(id => { const f = W['stopV96_' + id]; if (f) try { f(); } catch (e) {} }); };
V96.stoppers = (V96.stoppers || []).concat(['bungeo', 'blockblast', 'arrow', 'potionsort']);

})(window.CPL);
