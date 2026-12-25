/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v10.1 — petland-v101-games.js
   ① 『펫 버스 탈출』 (Bus Jam, id 'arrow' 슬롯 업그레이드 · v101-busjam 13종 에셋)
   ② 『펫 테트리스』 (신규 id 'tetris' · 7-bag · 고스트 · NEXT · HOLD · 모바일 버튼) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const inRect = (px, py, x, y, w, h) => px >= x && px <= x + w && py >= y && py <= y + h;
const V101 = D.V101 = D.V101 || {};

/* ================================================================ 0) 등록 (테트리스 신규 · 애로우 → 펫 버스 탈출) */
D.NEW_GAME_DEFS.tetris = {
  id: 'tetris', ko: '펫 테트리스', en: 'PET TETRIS', icon: 'block', color: '#3D7DE8', bg: 'royal',
  desc: '보석 블록이 위에서 떨어져요! 좌우 이동·회전·하드드롭으로 한 줄을 가득 채워 팡! 4줄 동시 클리어는 TETRIS!',
  counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
  pity: [10, 30, 50], pityRewards: [
    { id: 'p1', label: '진화 사탕 ×5', icon: 'candy' },
    { id: 'p2', label: '오락실 티켓 ×10', icon: 'ticket' },
    { id: 'p3', label: '신화 큐브 펫 확정!', icon: 'crown' }
  ]
};
D.ARCADE_GAMES.tetris = D.NEW_GAME_DEFS.tetris;
if (D.NEW_GAME_ORDER.indexOf('tetris') < 0) D.NEW_GAME_ORDER.push('tetris');
if (D.ARCADE_GAME_ORDER.indexOf('tetris') < 0) { const ai = D.ARCADE_GAME_ORDER.indexOf('arrow'); D.ARCADE_GAME_ORDER.splice(ai >= 0 ? ai + 1 : D.ARCADE_GAME_ORDER.length, 0, 'tetris'); }

Object.assign(D.ARCADE_GAMES.arrow, {
  ko: '펫 버스 탈출', en: 'PET BUS JAM',
  desc: '막힌 차량을 뚫고 출발! 정류장에 도착한 버스에 같은 색 큐브 펫 승객이 폴짝폴짝 타고 빵빵— 출발!'
});
try {
  const V98 = D.V98;
  if (V98) {
    V98.META.arrow = { short: '펫 버스 탈출', tag: '주차 탈출', icon: 'next' };
    V98.META.tetris = { short: '펫 테트리스', tag: '블록 퍼즐', icon: 'block' };
    V98.THUMB.arrow = 'busjam.png'; V98.THUMB.tetris = 'tetris.png';
  }
  if (UI.ICON && !UI.ICON.bus) {
    UI.ICON.bus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="14" rx="3"/><path d="M4 10h16"/><circle cx="8" cy="18" r="1.6"/><circle cx="16" cy="18" r="1.6"/><path d="M8 7.5h2M14 7.5h2"/></svg>';
  }
  if (UI.arcade && UI.arcade.updateHubLive) { /* no-op */ }
} catch (e) {}

/* ================================================================ 공용 사운드 (WebAudio 미니비프) */
let _bjAC = null;
function bjTone(freqs, dur, type, vol, gap){
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!_bjAC) _bjAC = new AC();
    if (_bjAC.state === 'suspended' && _bjAC.resume) _bjAC.resume();
    const t0 = _bjAC.currentTime; const g0 = gap == null ? 0.14 : gap;
    freqs.forEach((f, i) => {
      const o = _bjAC.createOscillator(), g = _bjAC.createGain(); o.type = type || 'square';
      o.frequency.setValueAtTime(f, t0 + i * g0);
      g.gain.setValueAtTime(0.0001, t0 + i * g0);
      g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + i * g0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * g0 + dur);
      o.connect(g); g.connect(_bjAC.destination); o.start(t0 + i * g0); o.stop(t0 + i * g0 + dur + 0.03);
    });
  } catch (e) {}
}

/* ================================================================ 1) 『펫 버스 탈출』 BUS JAM */
const BJ = { G: null };
const BJW = 420, BJH = 640;
const BJ_COLS = 5, BJ_ROWS = 5, BJ_CELL = 64, BJ_GX = 50, BJ_GY = 158;
const BJ_COL = ['red', 'blue', 'yellow', 'green'];
const BJ_HEX = { red: '#e85555', blue: '#4f8fe8', yellow: '#f2c53d', green: '#58c97a' };
const BJ_STOP = { x: 96, y: 72 };
const BJ_MOOD_NAME = ['day', 'sunset', 'night'];

D.busjamStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const count = Math.min(12, 4 + Math.round(n * 0.5));
  const buses = Math.min(count - 1, Math.floor(n / 2));
  const waitSlots = n <= 2 ? 8 : n <= 4 ? 7 : n <= 6 ? 6 : 5;
  const mood = n <= 4 ? 0 : n <= 9 ? 1 : 2;
  return { n, count, buses, waitSlots, mood, seed: 17100 + n * 37 };
};
function bjShuffle(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function bjPlacements(dir, len){
  const out = [];
  if (dir === 'U') { for (let c = 0; c < BJ_COLS; c++) for (let r0 = 0; r0 + len <= BJ_ROWS; r0++) { const cells = []; for (let k = 0; k < len; k++) cells.push([r0 + k, c]); out.push({ cells }); } }
  else { for (let r = 0; r < BJ_ROWS; r++) for (let c0 = 0; c0 + len <= BJ_COLS; c0++) { const cells = []; for (let k = 0; k < len; k++) cells.push([r, c0 + k]); out.push({ cells }); } }
  return out;
}
function bjBlockMap(vs){
  const g = new Int8Array(BJ_COLS * BJ_ROWS).fill(-1);
  vs.forEach((v, i) => { if (v.state === 'gone') return; v.cells.forEach(([r, c]) => { g[r * BJ_COLS + c] = i; }); });
  return g;
}
function bjIsBlocked(vs, i, map){
  const v = vs[i]; const g = map || bjBlockMap(vs);
  if (v.dir === 'U') { const col = v.cells[0][1]; const top = Math.min.apply(null, v.cells.map(c => c[0])); for (let r = 0; r < top; r++) { const o = g[r * BJ_COLS + col]; if (o >= 0 && o !== i) return true; } return false; }
  if (v.dir === 'R') { const row = v.cells[0][0]; const right = Math.max.apply(null, v.cells.map(c => c[1])); for (let c = right + 1; c < BJ_COLS; c++) { const o = g[row * BJ_COLS + c]; if (o >= 0 && o !== i) return true; } return false; }
  const row = v.cells[0][0]; const left = Math.min.apply(null, v.cells.map(c => c[1])); for (let c = 0; c < left; c++) { const o = g[row * BJ_COLS + c]; if (o >= 0 && o !== i) return true; } return false;
}
function bjSolvable(vs){
  const alive = vs.map(() => true); let left = vs.length;
  for (let step = 0; step < vs.length + 2; step++) {
    let moved = false;
    const g = new Int8Array(BJ_COLS * BJ_ROWS).fill(-1);
    vs.forEach((v, i) => { if (alive[i]) v.cells.forEach(([r, c]) => { g[r * BJ_COLS + c] = i; }); });
    for (let i = 0; i < vs.length; i++) { if (!alive[i]) continue; if (!bjIsBlocked(vs, i, g)) { alive[i] = false; left--; moved = true; } }
    if (left <= 0) return true;
    if (!moved) return false;
  }
  return left <= 0;
}
function bjGen(cfg){
  for (let attempt = 0; attempt < 500; attempt++) {
    const occ = new Int8Array(BJ_COLS * BJ_ROWS).fill(-1); const vs = []; let ok = true;
    for (let i = 0; i < cfg.count; i++) {
      const bus = i < cfg.buses; const len = bus ? 3 : 2;
      const dirs = bjShuffle(['U', 'R', 'L', 'U', 'R', 'L', 'U', 'R']);
      let placed = null;
      for (const dir of dirs) {
        const cands = bjPlacements(dir, len).filter(p => p.cells.every(([r, c]) => occ[r * BJ_COLS + c] < 0));
        if (!cands.length) continue;
        placed = Object.assign({ dir }, cands[(Math.random() * cands.length) | 0]); break;
      }
      if (!placed) { ok = false; break; }
      placed.cells.forEach(([r, c]) => { occ[r * BJ_COLS + c] = i; });
      vs.push({ id: i, bus, color: null, dir: placed.dir, cells: placed.cells, seats: bus ? 3 : 2, filled: 0, state: 'parked', shake: 0, pop: 0, t: 0, px: 0, py: 0, ang: 0, scale: 1 });
    }
    if (!ok) continue;
    if (!bjSolvable(vs)) continue;
    const colors = bjShuffle(Array.from({ length: cfg.count }, (_, i) => BJ_COL[i % 4]));
    vs.forEach((v, i) => { v.color = colors[i]; });
    const pax = []; vs.forEach(v => { for (let k = 0; k < v.seats; k++) pax.push(v.color); });
    const queue = bjShuffle(pax).map((c, i) => ({ id: i, color: c }));
    /* 시작부터 최소 1대는 뚫려 있는지 확인 */
    const m = bjBlockMap(vs); let anyFree = false; for (let i = 0; i < vs.length; i++) if (!bjIsBlocked(vs, i, m)) { anyFree = true; break; }
    if (!anyFree) continue;
    return { vehicles: vs, queue, totalPax: pax.length, attempts: attempt + 1 };
  }
  /* 폴백: 차량 1대만 */
  const vs = [{ id: 0, bus: false, color: 'red', dir: 'U', cells: [[0, 2], [1, 2]], seats: 2, filled: 0, state: 'parked', shake: 0, pop: 0, t: 0, px: 0, py: 0, ang: 0, scale: 1 }];
  return { vehicles: vs, queue: [{ id: 0, color: 'red' }, { id: 1, color: 'red' }], totalPax: 2, attempts: 500 };
}
function bjAng(dir){ return dir === 'U' ? 0 : dir === 'R' ? Math.PI / 2 : -Math.PI / 2; }
function bjDirVec(dir){ return dir === 'U' ? { x: 0, y: -1 } : dir === 'R' ? { x: 1, y: 0 } : { x: -1, y: 0 }; }
function bjVehCenter(v){
  let r0 = 9, r1 = -1, c0 = 9, c1 = -1; v.cells.forEach(([r, c]) => { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); });
  return { x: BJ_GX + (c0 + c1 + 1) / 2 * BJ_CELL, y: BJ_GY + (r0 + r1 + 1) / 2 * BJ_CELL };
}
function bjVehDim(v){ return v.bus ? { w: 54, h: 176 } : { w: 52, h: 108 }; }
function bjVehRect(v){ const d = bjVehDim(v); const p = bjVehCenter(v); const wide = v.dir !== 'U'; const w = wide ? d.h : d.w, h = wide ? d.w : d.h; return { x: p.x - w / 2, y: p.y - h / 2, w, h }; }
function bjQSize(G){ return Math.min(38, Math.floor(236 / G.cfg.waitSlots)); }
function bjQueuePos(G, idx){ const s = bjQSize(G), per = G.cfg.waitSlots; const row = Math.floor(idx / per), col = idx % per; return { x: 176 + col * s + s / 2, y: 16 + row * (s + 2) + s / 2, s }; }

function busjamStart(stage){
  const cfg = D.busjamStage(stage);
  try { V96.bgImg('v101-busjam/busjam-bg'); } catch (e) {}
  ['red', 'blue', 'yellow', 'green'].forEach(c => { try { V96.mgImg('v101-busjam/veh-bus-' + c); V96.mgImg('v101-busjam/veh-car-' + c); V96.mgImg('v101-busjam/pax-' + c); } catch (e) {} });
  const root = V96.mkHud('arrowHud', '펫 버스 탈출', '막힌 차를 뚫고 출발! 같은 색 승객을 태워 보내세요', '');
  const cv = V96.mountCanvas(root, BJW, BJH);
  if (BJ.G) { BJ.G.active = false; if (BJ.G._raf) { try { cancelAnimationFrame(BJ.G._raf); } catch (e) {} } }
  const gen = bjGen(cfg);
  const G = BJ.G = {
    id: 'arrow', active: true, t: 0, stage, cfg, root, cv, W: BJW, H: BJH, over: false, won: false, score: 0,
    vehicles: gen.vehicles, queue: gen.queue, totalPax: gen.totalPax, boarded: 0, misses: 0,
    stopV: null, pending: [], hops: [], parts: [], pops: [], flash: 0, res: null, mood: cfg.mood
  };
  root.querySelector('.v96-goal').textContent = '/ ' + gen.totalPax;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>뚫린 차를 탭 → 정류장 출발!</b><span class="v96-combo-lbl">' + (cfg.mood === 2 ? '🌙 밤 네온 타운' : cfg.mood === 1 ? '🌇 노을 주차장' : '☀️ 낮의 주차장') + ' · 대기칸 ' + cfg.waitSlots + '</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>회색으로 가려진 차는 길이 막혀 있어요 · 같은 색 승객이 모두 타면 빵빵— 출발!</span>';
  const store = { tap: null, up: null };
  V96.bindTap(cv, BJW, BJH, () => {});
  RT_set('arrow', (x, y) => bjTap(x, y), null, null);
  V96.fitCanvas(cv, BJW, BJH); setTimeout(() => V96.fitCanvas(cv, BJW, BJH), 60);
  V96.visibleHud && V96.visibleHud('arrowHud');
  V96.startLoop('arrow', G, (dt) => bjStep(dt));
}
function RT_set(id, onDown, onMove, onUp){ if (V96.rt) { V96.rt.active = id; V96.rt.onDown = onDown; V96.rt.onMove = onMove; V96.rt.onUp = onUp; } }
function bjHonk(big){ bjTone(big ? [392, 494, 294] : [330, 415], 0.15, 'square', 0.075, 0.17); }
function bjSqueak(hi){ bjTone([hi ? 880 : 760, hi ? 1250 : 980], 0.06, 'triangle', 0.07, 0.07); }

function bjDepart(G, v){
  if (!v || v.state !== 'parked') return;
  const c = bjVehCenter(v);
  v.state = 'drive'; v.t = 0; v.px = c.x; v.py = c.y; v.ang = bjAng(v.dir); v.fromX = c.x; v.fromY = c.y;
  G.stopV = v;
  G.pops.push({ x: c.x, y: c.y - 50, text: '빵빵!', t: 0, dur: 0.9, c: '#FFE9A0', size: 24 });
  G.score += 10;
  bjHonk(false); try { V96.haptic && V96.haptic(10); } catch (e) {}
  const dv = bjDirVec(v.dir);
  for (let k = 0; k < 6; k++) G.parts.push({ x: c.x - dv.x * 34 + rnd(-8, 8), y: c.y - dv.y * 34 + rnd(-8, 8), vx: -dv.x * rnd(10, 40) + rnd(-14, 14), vy: -dv.y * rnd(10, 40) + rnd(-18, -4), life: 0.5, max: 0.5, r: rnd(5, 10), c: 'rgba(255,255,255,0.85)' });
}
function bjTap(x, y){
  const G = BJ.G; if (!G || !G.active || G.over) return;
  const map = bjBlockMap(G.vehicles);
  let hit = null, hi = -1;
  for (let i = G.vehicles.length - 1; i >= 0; i--) { const v = G.vehicles[i]; if (v.state !== 'parked') continue; const r = bjVehRect(v); if (inRect(x, y, r.x - 6, r.y - 6, r.w + 12, r.h + 12)) { hit = v; hi = i; break; } }
  if (!hit) return;
  if (bjIsBlocked(G.vehicles, hi, map)) {
    hit.shake = 0.32; G.misses++; V96.sfx('err'); try { V96.haptic && V96.haptic(14); } catch (e) {}
    G.pops.push({ x: hit.px || bjVehCenter(hit).x, y: (hit.py || bjVehCenter(hit).y) - 44, text: '막혔어요!', t: 0, dur: 0.7, c: '#FFD0C0', size: 20 });
    return;
  }
  if (G.stopV || (G.pending && G.pending.length)) { if (G.pending.length < 3) { G.pending.push(hit.id); V96.sfx('select'); G.pops.push({ x: bjVehCenter(hit).x, y: bjVehCenter(hit).y - 40, text: '출발 대기!', t: 0, dur: 0.6, c: '#FFF7E6', size: 17 }); } return; }
  bjDepart(G, hit);
}
function bjCheckWin(G){
  if (G.over) return;
  if (G.vehicles.every(v => v.state === 'gone')) {
    const perfect = (G.misses === 0 && G.boarded >= G.totalPax);
    G.score += G.boarded * 12 + (G.misses === 0 ? 60 : 0);
    V96.end('arrow', G, { win: true, stage: G.stage, stars: perfect ? 3 : G.misses <= 2 ? 2 : 1, coins: 32 + G.stage * 7 + G.boarded * 2, xp: 18 + G.stage * 3, score: G.score, maxCombo: G.boarded });
  }
}
function bjStep(dt){
  const G = BJ.G; if (!G || !G.active) return;
  G.t += dt;
  if (!G.over) {
    /* 예약 출발 */
    if (!G.stopV && G.pending.length) { const id = G.pending.shift(); const v = G.vehicles.find(q => q.id === id); if (v && v.state === 'parked') bjDepart(G, v); }
    for (const v of G.vehicles) {
      v.pop = Math.max(0, v.pop - dt * 2.2); v.shake = Math.max(0, v.shake - dt); v.bounce = Math.max(0, (v.bounce || 0) - dt * 4);
      if (v.state === 'parked') { const c = bjVehCenter(v); v.px = c.x; v.py = c.y; v.ang = bjAng(v.dir); v.scale = 1; }
      else if (v.state === 'drive') {
        v.t += dt; const u = Math.min(1, v.t / 0.24), e = u * u; const dv = bjDirVec(v.dir);
        v.px = v.fromX + dv.x * e * 460; v.py = v.fromY + dv.y * e * 460; v.ang = bjAng(v.dir); v.scale = 1;
        if (Math.random() < 0.5) G.parts.push({ x: v.px - dv.x * 40 + rnd(-8, 8), y: v.py - dv.y * 40 + rnd(-8, 8), vx: rnd(-12, 12), vy: rnd(-24, -6), life: 0.45, max: 0.45, r: rnd(4, 8), c: 'rgba(255,255,255,0.8)' });
        if (u >= 1) { v.state = 'arrive'; v.t = 0; v.fromX = v.px; v.fromY = v.py; v.fromAng = bjAng(v.dir); }
      } else if (v.state === 'arrive') {
        v.t += dt; const u = Math.min(1, v.t / 0.26), e = 1 - Math.pow(1 - u, 3);
        v.px = v.fromX + (BJ_STOP.x - v.fromX) * e; v.py = v.fromY + (BJ_STOP.y - v.fromY) * e - Math.sin(u * Math.PI) * 36;
        v.ang = (v.fromAng || 0) * (1 - e); v.scale = 1 + Math.sin(u * Math.PI) * 0.1;
        if (u >= 1) { v.state = 'board'; v.t = 0; v.px = BJ_STOP.x; v.py = BJ_STOP.y; v.ang = 0; v.scale = 1; v.nextHop = 0.12; }
      } else if (v.state === 'board') {
        v.t += dt; v.nextHop -= dt;
        const idx = G.queue.findIndex(q => q.color === v.color);
        if (v.filled < v.seats && idx >= 0 && v.nextHop <= 0) {
          const qp = bjQueuePos(G, idx); G.queue.splice(idx, 1);
          G.hops.push({ color: v.color, fx: qp.x, fy: qp.y, tx: BJ_STOP.x + rnd(-7, 7), ty: BJ_STOP.y + rnd(-12, 4), t: 0, dur: 0.26, done: false, v });
          v.nextHop = 0.27; bjSqueak(false);
        }
        const anyMatch = G.queue.some(q => q.color === v.color);
        if (v.filled >= v.seats || (!anyMatch && v.t > 0.5 && !G.hops.some(h => h.v === v)) || v.t > 2.6) {
          v.state = 'leave'; v.t = 0; v.fromX = v.px; v.fromY = v.py; G.stopV = null;
          bjHonk(true);
          G.pops.push({ x: BJ_STOP.x, y: BJ_STOP.y - 54, text: '출발!', t: 0, dur: 0.8, c: '#C8FFD0', size: 22 });
        }
      } else if (v.state === 'leave') {
        v.t += dt; const u = Math.min(1, v.t / 0.5), e = u * u * u;
        v.px = v.fromX + e * 600; v.py = v.fromY - Math.sin(u * Math.PI) * 12; v.ang = 0; v.scale = 1;
        if (Math.random() < 0.6) G.parts.push({ x: v.px - 24 + rnd(-8, 8), y: v.py + 28 + rnd(-10, 10), vx: rnd(-34, -8), vy: rnd(-18, 2), life: 0.45, max: 0.45, r: rnd(4, 9), c: 'rgba(255,255,255,0.8)' });
        if (u >= 1) { v.state = 'gone'; bjCheckWin(G); }
      }
    }
    /* 탑승 점프 */
    for (const h of G.hops) {
      h.t += dt; const u = Math.min(1, h.t / h.dur);
      if (u >= 1 && !h.done) {
        h.done = true; h.v.filled++; h.v.bounce = 1; G.boarded++; G.score += 20;
        G.pops.push({ x: BJ_STOP.x + rnd(-10, 10), y: BJ_STOP.y - 46, text: '+1', t: 0, dur: 0.6, c: '#FFF7A0', size: 19 });
        bjSqueak(true); try { V96.haptic && V96.haptic(6); } catch (e) {}
        for (let k = 0; k < 5; k++) G.parts.push({ x: BJ_STOP.x, y: BJ_STOP.y - 8, vx: rnd(-70, 70), vy: rnd(-130, -30), life: 0.45, max: 0.45, r: rnd(2, 4), c: ['#FFD75E', '#FFF7E6', BJ_HEX[h.color]][k % 3] });
      }
    }
    G.hops = G.hops.filter(h => h.t < h.dur + 0.02);
  }
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const q of G.pops) q.t += dt;
  G.pops = G.pops.filter(q => q.t < q.dur);
  bjDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc && sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = G.root.querySelector('.v96-tag'); const remain = G.vehicles.filter(v => v.state !== 'gone').length;
  const tt = '남은 차 ' + remain + ' · 탑승 ' + G.boarded + '/' + G.totalPax; if (tag && tag.textContent !== tt) tag.textContent = tt;
}
function bjDrawVeh(x, v, px, py, ang, scale, alpha){
  const dim = bjVehDim(v); const im = V96.mgImg('v101-busjam/veh-' + (v.bus ? 'bus' : 'car') + '-' + v.color);
  x.save(); x.translate(px, py); x.rotate(ang || 0); const s = scale || 1; if (alpha != null) x.globalAlpha = alpha;
  x.save(); x.fillStyle = 'rgba(30,20,10,.22)'; x.beginPath(); x.ellipse(0, 8, dim.w * 0.44 * s, dim.h * 0.46 * s, 0, 0, TAU); x.fill(); x.restore();
  if (im && im.complete && im.naturalWidth) { const w = dim.w * s, h = dim.h * s; x.drawImage(im, -w / 2, -h / 2, w, h); }
  else { V96.rr(x, -dim.w * s / 2, -dim.h * s / 2, dim.w * s, dim.h * s, 12); x.fillStyle = BJ_HEX[v.color]; x.fill(); x.lineWidth = 3; x.strokeStyle = '#4A3321'; x.stroke(); }
  x.restore();
}
function bjDraw(){
  const G = BJ.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 매 프레임 지움 */ const t = G.t;
  /* v10.2: 배경 아트는 .v96-screen 풀블리드 CSS(busjam-bg) — 캔버스는 차량·승객·주차칸만 그림. 분위기(낮→노을→밤)는 data-mood 로 CSS 전체 오버레이 */
  try { if (G.root && G.root.getAttribute('data-mood') !== String(G.cfg.mood || 0)) G.root.setAttribute('data-mood', String(G.cfg.mood || 0)); } catch (e) {}
  /* 정류장 매트 + 승객 대기 영역 */
  x.save(); V96.rr(x, 24, 12, 146, 126, 22); x.fillStyle = G.cfg.mood === 2 ? 'rgba(40,44,110,.55)' : 'rgba(255,247,230,.62)'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(74,51,33,.55)'; x.stroke();
  V96.rr(x, 164, 8, 246, 132, 20); x.fillStyle = G.cfg.mood === 2 ? 'rgba(30,34,92,.5)' : 'rgba(255,247,230,.5)'; x.fill(); x.strokeStyle = 'rgba(74,51,33,.4)'; x.lineWidth = 2.5; x.stroke(); x.restore();
  /* 주차 칸 */
  x.save();
  for (let r = 0; r < BJ_ROWS; r++) for (let c = 0; c < BJ_COLS; c++) {
    V96.rr(x, BJ_GX + c * BJ_CELL + 4, BJ_GY + r * BJ_CELL + 4, BJ_CELL - 8, BJ_CELL - 8, 12);
    x.fillStyle = G.cfg.mood === 2 ? 'rgba(20,22,70,.30)' : 'rgba(255,255,255,.26)'; x.fill();
    x.lineWidth = 2; x.strokeStyle = G.cfg.mood === 2 ? 'rgba(255,240,200,.22)' : 'rgba(74,51,33,.28)'; x.stroke();
  }
  x.restore();
  /* 주차된 차량 + 출발 중 차량 */
  const map = bjBlockMap(G.vehicles);
  for (let i = 0; i < G.vehicles.length; i++) {
    const v = G.vehicles[i]; if (v.state === 'gone' || v.state === 'arrive' || v.state === 'board' || v.state === 'leave') continue;
    let px = v.px, py = v.py;
    if (v.state === 'parked') { const c = bjVehCenter(v); px = c.x; py = c.y; }
    if (v.shake > 0) px += Math.sin(t * 70) * 6 * v.shake;
    const blocked = v.state === 'parked' && bjIsBlocked(G.vehicles, i, map);
    const alpha = v.state === 'parked' ? (blocked ? 0.56 : 1) : 1;
    if (v.state === 'parked' && !blocked) {
      x.save(); const pulse = 0.5 + 0.5 * Math.sin(t * 4 + i); x.globalAlpha = 0.35 + pulse * 0.35; x.lineWidth = 4; x.strokeStyle = '#FFE9A0';
      const rr = bjVehRect(v); V96.rr(x, rr.x - 2, rr.y - 2, rr.w + 4, rr.h + 4, 16); x.stroke(); x.restore();
    }
    bjDrawVeh(x, v, px, py, v.ang, v.scale, alpha);
    if (v.state === 'parked' && blocked) {
      x.save(); x.fillStyle = 'rgba(26,28,32,.62)'; V96.rr(x, px - 26, py + 20, 52, 22, 11); x.fill(); x.fillStyle = '#FFF2D8'; x.font = "800 12px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('막힘', px, py + 35); x.restore();
    }
  }
  /* 대기 승객 */
  const qs = bjQSize(G);
  for (let i = 0; i < G.queue.length; i++) {
    const q = G.queue[i]; const p = bjQueuePos(G, i);
    const bob = Math.sin(t * 5 + i * 1.3) * 2.2; const im = V96.mgImg('v101-busjam/pax-' + q.color);
    x.save(); x.translate(p.x, p.y + bob - 2);
    x.fillStyle = 'rgba(30,20,10,.20)'; x.beginPath(); x.ellipse(0, qs * 0.42, qs * 0.3, qs * 0.11, 0, 0, TAU); x.fill();
    const wave = Math.sin(t * 8 + i) * 0.16;
    if (im && im.complete && im.naturalWidth) { x.save(); x.rotate(wave); x.drawImage(im, -qs * 0.5, -qs * 0.56, qs, qs); x.restore(); }
    else { x.fillStyle = BJ_HEX[q.color]; x.beginPath(); x.arc(0, -2, qs * 0.36, 0, TAU); x.fill(); }
    x.restore();
  }
  /* 정류장 차량 (도착/탑승/출발) */
  const sv = G.stopV;
  if (sv && (sv.state === 'arrive' || sv.state === 'board' || sv.state === 'leave')) {
    const bounce = sv.bounce ? Math.sin(sv.bounce * Math.PI) * 0.12 : 0;
    bjDrawVeh(x, sv, sv.px, sv.py, sv.ang, (sv.scale || 1) + bounce, 1);
    if (sv.state === 'board') {
      const seats = []; for (let k = 0; k < sv.seats; k++) seats.push(k < sv.filled);
      for (let k = 0; k < sv.seats; k++) { const sx = BJ_STOP.x - (sv.seats - 1) * 9 + k * 18, sy = BJ_STOP.y + 56; x.save(); x.beginPath(); x.arc(sx, sy, 6, 0, TAU); x.fillStyle = seats[k] ? BJ_HEX[sv.color] : 'rgba(255,255,255,.55)'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#4A3321'; x.stroke(); x.restore(); }
    }
  }
  /* 탑승 점프 승객 */
  for (const h of G.hops) {
    const u = Math.min(1, h.t / h.dur); const px = h.fx + (h.tx - h.fx) * u, py = h.fy + (h.ty - h.fy) * u - Math.sin(u * Math.PI) * 58;
    const im = V96.mgImg('v101-busjam/pax-' + h.color); const sz = 36;
    if (im && im.complete && im.naturalWidth) x.drawImage(im, px - sz / 2, py - sz / 2, sz, sz);
    else { x.fillStyle = BJ_HEX[h.color]; x.beginPath(); x.arc(px, py, 12, 0, TAU); x.fill(); }
  }
  /* 파티클 · 팝 */
  for (const p of G.parts) { x.save(); x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r * (0.6 + 0.4 * (p.life / p.max)), 0, TAU); x.fill(); x.restore(); }
  for (const q of G.pops) {
    const u = q.t / q.dur; x.save(); x.globalAlpha = clamp(1 - u * u, 0, 1); x.font = "800 " + (q.size || 20) + "px 'Jalnan', sans-serif"; x.textAlign = 'center';
    x.lineWidth = 6; x.strokeStyle = 'rgba(52,32,16,.92)'; x.strokeText(q.text, q.x, q.y - u * 34); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - u * 34); x.restore();
  }
  /* 하단 정보 패널 */
  x.save(); V96.rr(x, 14, 490, G.W - 28, 136, 22); x.fillStyle = G.cfg.mood === 2 ? 'rgba(34,36,96,.78)' : 'rgba(255,247,230,.92)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#4A3321'; x.stroke();
  x.fillStyle = G.cfg.mood === 2 ? '#FFF2D8' : '#4A3321'; x.font = "400 15px 'Jalnan', sans-serif"; x.textAlign = 'left';
  x.fillText('정류장에 같은 색 승객을 태워 출발!', 30, 518);
  /* 색깔별 남은 승객 수 */
  const cnt = { red: 0, blue: 0, yellow: 0, green: 0 }; G.queue.forEach(q => { cnt[q.color]++; });
  BJ_COL.forEach((c, i) => {
    const bx = 34 + i * 94, by = 560;
    x.save(); V96.rr(x, bx - 6, by - 26, 86, 42, 14); x.fillStyle = G.cfg.mood === 2 ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.75)'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = BJ_HEX[c]; x.stroke();
    x.fillStyle = BJ_HEX[c]; x.beginPath(); x.arc(bx + 14, by - 5, 11, 0, TAU); x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#4A3321'; x.stroke();
    x.fillStyle = G.cfg.mood === 2 ? '#FFF2D8' : '#4A3321'; x.font = "800 17px 'Jalnan', sans-serif"; x.fillText('×' + cnt[c], bx + 32, by + 2); x.restore();
  });
  x.fillStyle = G.cfg.mood === 2 ? '#C9CCF2' : '#7a6450'; x.font = "400 12px 'Jalnan', sans-serif"; x.fillText('탑승 ' + G.boarded + ' / ' + G.totalPax + ' · 남은 차량 ' + G.vehicles.filter(v => v.state !== 'gone').length + ' · 실수 ' + G.misses, 30, 608);
  x.restore();
}
W.startV96_arrow = busjamStart;
W.stopV96_arrow = function(){ if (BJ.G) { BJ.G.active = false; if (BJ.G._raf) { try { cancelAnimationFrame(BJ.G._raf); } catch (e) {} BJ.G._raf = null; } } };
W.busjamState = function(){
  const G = BJ.G; if (!G) return null; const map = bjBlockMap(G.vehicles);
  return {
    active: !!G.active, stage: G.stage, over: G.over, won: G.won, score: G.score, misses: G.misses, boarded: G.boarded, totalPax: G.totalPax,
    mood: BJ_MOOD_NAME[G.cfg.mood], waitSlots: G.cfg.waitSlots, queue: G.queue.map(q => q.color),
    vehicles: G.vehicles.map((v, i) => ({ id: v.id, bus: v.bus, color: v.color, dir: v.dir, seats: v.seats, filled: v.filled, state: v.state, blocked: v.state === 'parked' ? bjIsBlocked(G.vehicles, i, map) : false, cx: Math.round(bjVehCenter(v).x), cy: Math.round(bjVehCenter(v).y), rect: bjVehRect(v) })),
    stop: G.stopV ? { id: G.stopV.id, state: G.stopV.state, color: G.stopV.color, filled: G.stopV.filled } : null, pending: G.pending.slice()
  };
};
V101.busjamTap = function(x, y){ bjTap(x, y); return W.busjamState(); };

/* ================================================================ 2) 『펫 테트리스』 TETRIS */
const TT = { G: null };
const TTW = 420, TTH = 600;
const TT_COLS = 10, TT_ROWS = 20, TT_CELL = 21, TT_BX = 122, TT_BY = 62;
const TT_SHAPES = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
};
const TT_KEYS = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
const TT_SPR = { I: 'block-blue', O: 'block-yellow', T: 'block-pink', S: 'block-green', Z: 'block-red', J: 'block-orange', L: 'block-green' };
const TT_HEX = { I: '#4f9fe8', O: '#f2c53d', T: '#f06aa8', S: '#58c97a', Z: '#e85555', J: '#f2973d', L: '#7fd65a' };
D.tetrisStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const goal = 5 + Math.min(25, n * 2);
  const grav = Math.max(0.10, 0.74 - n * 0.018);
  return { n, goal, grav, seed: 18100 + n * 53 };
};
function ttBags(){ const bag = []; for (let i = 0; i < 7; i++) bag.push(TT_KEYS[i]); for (let i = 6; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = bag[i]; bag[i] = bag[j]; bag[j] = t; } return bag; }
function ttRotate(m, dir){ const n = m.length; const out = []; for (let r = 0; r < n; r++) out.push(new Array(n).fill(0)); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (dir > 0) out[c][n - 1 - r] = m[r][c]; else out[n - 1 - c][r] = m[r][c]; } return out; }
function ttCollide(G, m, x, y){
  for (let r = 0; r < m.length; r++) for (let c = 0; c < m.length; c++) { if (!m[r][c]) continue; const bc = x + c, br = y + r; if (bc < 0 || bc >= TT_COLS || br >= TT_ROWS) return true; if (br >= 0 && G.board[br][bc]) return true; }
  return false;
}
function ttGhostY(G){ if (!G.cur) return 0; let y = G.cur.y; while (!ttCollide(G, G.cur.m, G.cur.x, y + 1)) y++; return y; }
/* v10.4: 역할별 포인트 컬러 글라스 버튼 — 이동=스타라이트 네이비/스카이, 회전=앰버/골드, 소프트=민트, 하드드롭=코랄(가장 크게) */
const TT_BTN = {
  move:   { fill: 'rgba(28, 56, 118, 0.84)', stroke: 'rgba(143, 200, 255, 0.88)', ic: '#D6EBFF', glow: 'rgba(90,160,255,.45)' },
  rotate: { fill: 'rgba(94, 66, 16, 0.88)', stroke: 'rgba(255, 214, 94, 0.95)', ic: '#FFE39A', glow: 'rgba(255,200,60,.5)' },
  soft:   { fill: 'rgba(16, 76, 86, 0.86)', stroke: 'rgba(126, 240, 220, 0.92)', ic: '#B8FFF0', glow: 'rgba(80,220,200,.5)' },
  hard:   { fill: 'rgba(255, 104, 56, 0.95)', stroke: '#FFE2C8', ic: '#FFF7E6', glow: 'rgba(255,120,60,.7)' }
};
function ttButtons(){ const y = 496, w = 66, h = 86, gap = 4, cgap = 16, x0 = 14, hw = 100, hh = 96;
  const xL = x0, xR = xL + w + 2, xRot = xR + w + cgap, xSoft = xRot + w + gap, xHard = xSoft + w + gap;
  return [
    { act: 'left', label: '◀', x: xL, y, w, h, tone: 'move' }, { act: 'right', label: '▶', x: xR, y, w, h, tone: 'move' },
    { act: 'rotate', label: '⟳', x: xRot, y, w, h, tone: 'rotate' }, { act: 'soft', label: '▼', x: xSoft, y, w, h, tone: 'soft' },
    { act: 'hard', label: '⤓', x: xHard, y: y - 10, w: hw, h: hh, tone: 'hard' }
  ];
}
function ttPanel(x, px, py, w, h, r){
  /* v10.4: 밤하늘 심리스 — 반투명 네이비 글라스 + 1px 골드/민트 림라이트 + 소프트 글로우(저비용 레이어) */
  V96.rr(x, px, py, w, h, r); x.lineWidth = 7; x.strokeStyle = 'rgba(90,150,255,.10)'; x.stroke();
  V96.rr(x, px, py, w, h, r); x.fillStyle = 'rgba(16, 26, 62, 0.72)'; x.fill();
  V96.rr(x, px, py, w, h, r); x.lineWidth = 1; x.strokeStyle = 'rgba(160, 230, 220, 0.38)'; x.stroke();
}
function ttHoldRect(){ return { x: 12, y: 62, w: 100, h: 92 }; }

function tetrisStart(stage){
  const cfg = D.tetrisStage(stage);
  ['block-blue', 'block-yellow', 'block-pink', 'block-green', 'block-red', 'block-orange'].forEach(n => { try { V96.mgImg(n); } catch (e) {} });
  const root = V96.mkHud('tetrisHud', '펫 테트리스', '한 줄 가득 팡! 4줄 = TETRIS!', '');
  const cv = V96.mountCanvas(root, TTW, TTH);
  if (TT.G) { TT.G.active = false; if (TT.G._raf) { try { cancelAnimationFrame(TT.G._raf); } catch (e) {} } }
  const G = TT.G = {
    id: 'tetris', active: true, t: 0, stage, cfg, root, cv, W: TTW, H: TTH, over: false, won: false, score: 0, lines: 0, level: 1, combo: 0, bestCombo: 0,
    board: Array.from({ length: TT_ROWS }, () => new Array(TT_COLS).fill(0)),
    bag: [], next: [], cur: null, hold: null, canHold: true, gravT: 0, lockT: 0, softDown: false, clearing: null, flash: 0, parts: [], pops: [], res: null, pieces: 0, startT: 0,
    streaks: [], banner: null, shake: 0, petJump: 0, petSay: null
  };
  try { V96.mgImg('tile-cat'); } catch (e) {}
  G.bag = ttBags(); for (let i = 0; i < 5; i++) G.next.push(ttNext(G));
  G.cur = ttSpawn(G);
  /* v10.4: 우측 배지 — '0 / 7 줄' 과 아래 '점수 62 · Lv.1' 분리 표기(점수·목표 혼동 제거) */
  const sb = root.querySelector('.v96-scorebox');
  if (sb) sb.innerHTML = '<b class="tt-goal-line"><span id="ttGoalNum">0</span><i> / ' + cfg.goal + ' 줄</i></b><span class="v96-tag" id="ttScoreLine">점수 0 · Lv.1</span>';
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>◀▶ 이동 · ⟳ 회전 · ▼ 소프트 · ⤓ 드롭</b><span class="v96-combo-lbl">HOLD 탭 = 보관!</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>한 줄 완성 = 팡! · 4줄 동시 완성 = TETRIS! · 바닥까지 쌓이면 아쉬워요</span>';
  RT_set('tetris', (x, y) => ttTapDown(G, x, y), null, (x, y) => { G.softDown = false; });
  V96.bindTap(cv, TTW, TTH, () => {});
  V96.fitCanvas(cv, TTW, TTH); setTimeout(() => V96.fitCanvas(cv, TTW, TTH), 60);
  V96.visibleHud && V96.visibleHud('tetrisHud');
  ttKey = (e) => {
    const g = TT.G; if (!g || !g.active || g.over) return;
    if (e.code === 'ArrowLeft') { ttMove(g, -1); e.preventDefault(); }
    else if (e.code === 'ArrowRight') { ttMove(g, 1); e.preventDefault(); }
    else if (e.code === 'ArrowDown') { g.softDown = true; e.preventDefault(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyZ' || e.code === 'KeyX') { ttRotateCur(g, e.code === 'KeyZ' ? -1 : 1); e.preventDefault(); }
    else if (e.code === 'Space') { ttHardDrop(g); e.preventDefault(); }
    else if (e.code === 'KeyC' || e.code === 'ShiftLeft') { ttHold(g); e.preventDefault(); }
  };
  ttKeyUp = (e) => { const g = TT.G; if (g && e.code === 'ArrowDown') g.softDown = false; };
  window.addEventListener('keydown', ttKey); window.addEventListener('keyup', ttKeyUp);
  V96.startLoop('tetris', G, (dt) => ttStep(dt));
}
let ttKey = null, ttKeyUp = null;
function ttNext(G){ if (!G.bag.length) G.bag = ttBags(); return G.bag.shift(); }
function ttSpawn(G){
  const key = G.next.shift(); G.next.push(ttNext(G));
  const m = TT_SHAPES[key].map(r => r.slice());
  const x = Math.floor((TT_COLS - m.length) / 2) + (key === 'I' ? 0 : 0); const y = key === 'I' ? -1 : 0;
  const cur = { key, m, x, y };
  G.canHold = true; G.lockT = 0; G.gravT = 0; G.pieces++;
  if (ttCollide(G, m, x, y)) { ttLose(G); return null; }
  return cur;
}
function ttMove(G, dx){ if (!G.cur || G.clearing) return false; if (!ttCollide(G, G.cur.m, G.cur.x + dx, G.cur.y)) { G.cur.x += dx; G.lockT = Math.min(G.lockT, 0.2); return true; } return false; }
function ttRotateCur(G, dir){ if (!G.cur || G.clearing) return false; const nm = ttRotate(G.cur.m, dir || 1); for (const k of [0, -1, 1, -2, 2]) { if (!ttCollide(G, nm, G.cur.x + k, G.cur.y)) { G.cur.m = nm; G.cur.x += k; G.lockT = Math.min(G.lockT, 0.2); try { V96.sfx('select'); } catch (e) {} return true; } } return false; }
function ttStepDown(G, soft){
  if (!G.cur || G.clearing) return;
  if (!ttCollide(G, G.cur.m, G.cur.x, G.cur.y + 1)) { G.cur.y++; G.lockT = 0; if (soft) G.score += 1; }
  else { G.lockT += soft ? 0.03 : 0.016; }
}
function ttHardDrop(G){ if (!G.cur || G.clearing) return; const gy = ttGhostY(G); const d = gy - G.cur.y; if (d > 0) G.score += d * 2; G.cur.y = gy; ttLock(G); }
function ttHold(G){
  if (!G.cur || !G.canHold || G.clearing) return;
  const cur = G.cur; const key = cur.key;
  if (G.hold == null) { G.hold = key; G.cur = ttSpawn(G); }
  else { const h = G.hold; G.hold = key; const m = TT_SHAPES[h].map(r => r.slice()); G.cur = { key: h, m, x: Math.floor((TT_COLS - m.length) / 2), y: h === 'I' ? -1 : 0 }; if (ttCollide(G, G.cur.m, G.cur.x, G.cur.y)) { ttLose(G); return; } }
  G.canHold = false; G.lockT = 0; G.gravT = 0; try { V96.sfx('flip'); } catch (e) {}
}
function ttLock(G){
  const c = G.cur; if (!c) return;
  for (let r = 0; r < c.m.length; r++) for (let cc = 0; cc < c.m.length; cc++) { if (!c.m[r][cc]) continue; const br = c.y + r, bc = c.x + cc; if (br < 0) { ttLose(G); return; } G.board[br][bc] = c.key; }
  G.cur = null;
  const rows = []; for (let r = 0; r < TT_ROWS; r++) { let full = true; for (let cc = 0; cc < TT_COLS; cc++) if (!G.board[r][cc]) { full = false; break; } if (full) rows.push(r); }
  if (rows.length) {
    G.clearing = { rows, t: 0.24 };
    /* v10.4: 줄 완성 쾌감 — 섬광 스트릭 + 별가루 + 미세 흔들림 + 4줄 TETRIS! 팝 배너 + 큐브 펫 점프 */
    G.streaks = rows.map(r => ({ r, t: 0, dur: 0.34 }));
    G.shake = Math.min(0.34, 0.12 + rows.length * 0.07);
    G.petJump = 1; G.petSay = { text: rows.length >= 4 ? '신나요!!' : rows.length >= 2 ? '대박! 신나요!' : '신나요!', t: 0 };
    if (rows.length >= 4) G.banner = { text: 'TETRIS!', t: 0, dur: 1.1 };
    else if (rows.length >= 2) G.banner = { text: '×' + rows.length + ' COMBO!', t: 0, dur: 0.75 };
    for (const r of rows) for (let k = 0; k < 10; k++) G.parts.push({ x: TT_BX + Math.random() * TT_COLS * TT_CELL, y: TT_BY + (r + 0.5) * TT_CELL + rnd(-5, 5), vx: rnd(-90, 90), vy: rnd(-120, -10), life: rnd(0.35, 0.6), max: 0.6, r: rnd(2, 4.5), c: ['#FFE39A', '#FFF7E6', '#8FE8FF', '#FFC0E0'][k % 4] });
    for (let k = 0; k < 6; k++) G.parts.push({ x: 375 + rnd(-28, 28), y: 390 + rnd(-24, 10), vx: rnd(-70, 70), vy: rnd(-130, -50), life: rnd(0.5, 0.8), max: 0.8, r: rnd(3, 5.5), c: k % 2 ? '#FF7AA8' : '#FFE39A' });
    const add = [0, 100, 300, 500, 800][rows.length] * G.level;
    G.score += add; G.lines += rows.length; G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
    const cx = TT_BX + TT_COLS * TT_CELL / 2, cy = TT_BY + (rows[0] + 0.5) * TT_CELL;
    try {
      /* v10.4: 텍스트 배너는 캔버스가 단독으로 그린다(FX 텍스트 중복 제거) — FX 는 별가루/링 폭발 담당 */
      if (rows.length >= 4) D.FX.boom({ x: cx, y: cy, intensity: 2.0, color: '#FFD75E', sound: 'fever', spread: 1.4 });
      else D.FX.boom({ x: cx, y: cy, intensity: 0.9 + rows.length * 0.2, color: '#7fe0ff', sound: 'pop', shake: rows.length > 1 });
    } catch (e) {}
    G.pops.push({ x: cx, y: cy - 18, text: '+' + add, t: 0, dur: 0.8, c: '#FFF7A0', size: 22 });
    for (let k = 0; k < 14 * rows.length; k++) G.parts.push({ x: cx + rnd(-90, 90), y: cy + rnd(-8, 8), vx: rnd(-140, 140), vy: rnd(-200, -20), life: rnd(0.4, 0.7), max: 0.7, r: rnd(2, 5), c: ['#FFD75E', '#FF7AB8', '#7FE0FF', '#9CF08A'][k % 4] });
  } else { G.combo = 0; try { V96.sfx('flip'); } catch (e) {} G._spawnAfter = true; }
}
function ttAfterClear(G){
  const rows = G.clearing.rows; G.clearing = null;
  for (const r of rows.slice().sort((a, b) => b - a)) { G.board.splice(r, 1); G.board.unshift(new Array(TT_COLS).fill(0)); }
  if (G.lines >= G.cfg.goal) {
    G.score += Math.round(G.cfg.goal) * 30 + Math.max(0, Math.round(180 - G.t)) * 2;
    V96.end('tetris', G, { win: true, stage: G.stage, stars: G.t <= G.cfg.goal * 9 ? 3 : G.t <= G.cfg.goal * 15 ? 2 : 1, coins: 34 + G.stage * 7 + Math.round(G.score / 30), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo });
    return;
  }
  G.cur = ttSpawn(G);
}
function ttLose(G){ if (G.over) return; V96.end('tetris', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); }
function ttTapDown(G, x, y){
  if (!G || !G.active || G.over) return;
  const hr = ttHoldRect(); if (inRect(x, y, hr.x, hr.y, hr.w, hr.h)) { ttHold(G); return; }
  for (const b of ttButtons()) {
    if (!inRect(x, y, b.x, b.y, b.w, b.h)) continue;
    if (b.act === 'left') ttMove(G, -1);
    else if (b.act === 'right') ttMove(G, 1);
    else if (b.act === 'rotate') ttRotateCur(G, 1);
    else if (b.act === 'soft') { G.softDown = true; ttStepDown(G, true); }
    else if (b.act === 'hard') ttHardDrop(G);
    try { V96.haptic && V96.haptic(6); } catch (e) {}
    return;
  }
}
function ttAct(act){
  const G = TT.G; if (!G || !G.active || G.over) return null;
  if (act === 'left') ttMove(G, -1); else if (act === 'right') ttMove(G, 1); else if (act === 'rotate') ttRotateCur(G, 1); else if (act === 'soft') ttStepDown(G, true); else if (act === 'hard') ttHardDrop(G); else if (act === 'hold') ttHold(G);
  return W.tetrisState();
}
function ttStep(dt){
  const G = TT.G; if (!G || !G.active) return;
  if (!G.over) {
    if (G.clearing) {
      G.clearing.t -= dt;
      if (G.clearing.t <= 0) ttAfterClear(G);
    } else if (G.cur) {
      const grav = G.softDown ? 0.045 : G.cfg.grav;
      G.gravT += dt;
      if (G.gravT >= grav) { G.gravT = 0; if (!ttCollide(G, G.cur.m, G.cur.x, G.cur.y + 1)) { G.cur.y++; G.lockT = 0; if (G.softDown) G.score += 1; } else G.lockT += grav; }
      if (ttCollide(G, G.cur.m, G.cur.x, G.cur.y + 1)) { G.lockT += dt; if (G.lockT >= 0.34) ttLock(G); } else G.lockT = 0;
    } else if (G._spawnAfter) { G._spawnAfter = false; G.cur = ttSpawn(G); }
  }
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 360 * dt; }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const q of G.pops) q.t += dt;
  G.pops = G.pops.filter(q => q.t < q.dur);
  if (G.streaks) { for (const s of G.streaks) s.t += dt; G.streaks = G.streaks.filter(s => s.t < s.dur); }
  if (G.banner) { G.banner.t += dt; if (G.banner.t >= G.banner.dur) G.banner = null; }
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 1.8);
  if (G.petJump > 0) G.petJump = Math.max(0, G.petJump - dt * 2.6);
  if (G.petSay) { G.petSay.t += dt; if (G.petSay.t > 1.1) G.petSay = null; }
  ttDraw();
  const gn = G.root.querySelector('#ttGoalNum'); if (gn && gn.textContent !== String(G.lines)) gn.textContent = G.lines;
  const tag = G.root.querySelector('#ttScoreLine') || G.root.querySelector('.v96-tag'); const tt = '점수 ' + G.score + ' · Lv.' + G.level; if (tag && tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.combo >= 2 ? '콤보 ×' + G.combo + '!' : 'HOLD 탭 = 보관!'; if (cl && cl.textContent !== ct) cl.textContent = ct;
}
function ttDrawBlock(x, key, cx, cy, size, alpha){
  const im = V96.mgImg(TT_SPR[key] || 'block-blue'); const s = size;
  if (alpha != null) x.globalAlpha = alpha;
  if (im && im.complete && im.naturalWidth) x.drawImage(im, cx - s / 2, cy - s / 2, s, s);
  else { V96.rr(x, cx - s / 2, cy - s / 2, s, s, s * 0.22); x.fillStyle = TT_HEX[key] || '#4f9fe8'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.7)'; x.stroke(); }
  if (alpha != null) x.globalAlpha = 1;
}
function ttDrawPieceMini(x, key, cx, cy, cell){
  const m = TT_SHAPES[key]; const n = m.length;
  let minR = 9, maxR = -1, minC = 9, maxC = -1; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) { minR = Math.min(minR, r); maxR = Math.max(maxR, r); minC = Math.min(minC, c); maxC = Math.max(maxC, c); }
  const w = (maxC - minC + 1) * cell, h = (maxR - minR + 1) * cell; const ox = cx - w / 2, oy = cy - h / 2;
  for (let r = minR; r <= maxR; r++) for (let c = minC; c <= maxC; c++) if (m[r][c]) ttDrawBlock(x, key, ox + (c - minC + 0.5) * cell, oy + (r - minR + 0.5) * cell, cell);
}
function ttDraw(){
  const G = TT.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 매 프레임 지움 */ const t = G.t;
  /* v10.2: 밤하늘 배경은 .v96-screen 풀블리드 CSS(tetris-bg) — 캔버스는 별·보드·블록만 그림 */
  /* 별 반짝 배경 */
  x.save(); for (let i = 0; i < 26; i++) { x.globalAlpha = 0.2 + 0.3 * Math.abs(Math.sin(t * 1.2 + i)); x.fillStyle = '#cfe4ff'; x.beginPath(); x.arc((i * 89) % G.W, (i * 47 + 40) % 480, 1.2 + (i % 2), 0, TAU); x.fill(); } x.restore();
  x.save();
  const shk = G.shake || 0; if (shk > 0.01) x.translate(Math.sin(t * 72) * 4 * shk, Math.cos(t * 61) * 2.6 * shk);
  /* v10.4: 보드 프레임 — 밤하늘 심리스: 반투명 네이비 글라스 + 1px 스카이/골드 림라이트 + 부드러운 이너 글로우 */
  const bx = TT_BX - 8, by = TT_BY - 8, bw = TT_COLS * TT_CELL + 16, bh = TT_ROWS * TT_CELL + 16;
  V96.rr(x, bx, by, bw, bh, 20); x.lineWidth = 10; x.strokeStyle = 'rgba(90,160,255,.10)'; x.stroke();
  V96.rr(x, bx, by, bw, bh, 20); x.fillStyle = 'rgba(8,12,38,.74)'; x.fill();
  V96.rr(x, bx, by, bw, bh, 20); x.lineWidth = 1.2; x.strokeStyle = 'rgba(206,230,255,.62)'; x.stroke();
  V96.rr(x, bx + 4, by + 4, bw - 8, bh - 8, 16); x.lineWidth = 1; x.strokeStyle = 'rgba(255, 224, 130, .38)'; x.stroke();
  V96.rr(x, TT_BX, TT_BY, TT_COLS * TT_CELL, TT_ROWS * TT_CELL, 9); x.fillStyle = 'rgba(6,10,32,.42)'; x.fill();
  /* 격자 — 은은하게 정돈(5칸마다 살짝 진하게) */
  x.save();
  for (let c = 1; c < TT_COLS; c++) { x.strokeStyle = c === 5 ? 'rgba(170,200,255,.18)' : 'rgba(160,190,255,.09)'; x.lineWidth = 1; x.beginPath(); x.moveTo(TT_BX + c * TT_CELL, TT_BY); x.lineTo(TT_BX + c * TT_CELL, TT_BY + TT_ROWS * TT_CELL); x.stroke(); }
  for (let r = 1; r < TT_ROWS; r++) { x.strokeStyle = r % 5 === 0 ? 'rgba(170,200,255,.18)' : 'rgba(160,190,255,.09)'; x.lineWidth = 1; x.beginPath(); x.moveTo(TT_BX, TT_BY + r * TT_CELL); x.lineTo(TT_BX + TT_COLS * TT_CELL, TT_BY + r * TT_CELL); x.stroke(); }
  x.restore();
  /* 고정 블록 */
  for (let r = 0; r < TT_ROWS; r++) for (let c = 0; c < TT_COLS; c++) { const k = G.board[r][c]; if (!k) continue; const clearing = G.clearing && G.clearing.rows.indexOf(r) >= 0; const cx = TT_BX + c * TT_CELL + TT_CELL / 2, cy = TT_BY + r * TT_CELL + TT_CELL / 2; ttDrawBlock(x, k, cx, cy, TT_CELL - 1.5); if (clearing) { const u = clamp(1 - G.clearing.t / 0.24, 0, 1); x.save(); x.globalAlpha = 0.8 * (1 - u); x.fillStyle = '#FFFFFF'; V96.rr(x, TT_BX + c * TT_CELL + 1, cy - (TT_CELL - 2) / 2, TT_CELL - 2, TT_CELL - 2, 6); x.fill(); x.restore(); } }
  /* v10.4: 줄 클리어 횡방향 빛나는 섬광 스트릭 */
  for (const s of (G.streaks || [])) {
    const u = clamp(s.t / s.dur, 0, 1), y = TT_BY + (s.r + 0.5) * TT_CELL, w = TT_COLS * TT_CELL * (0.3 + 0.7 * Math.min(1, u * 2.4)), cx0 = TT_BX + TT_COLS * TT_CELL / 2;
    x.save(); x.globalAlpha = (1 - u) * 0.95; x.globalCompositeOperation = 'lighter';
    const lg = x.createLinearGradient(cx0 - w / 2, 0, cx0 + w / 2, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.22, 'rgba(255,227,154,.9)'); lg.addColorStop(0.5, 'rgba(255,255,255,1)'); lg.addColorStop(0.78, 'rgba(255,227,154,.9)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = lg; x.fillRect(cx0 - w / 2, y - 3 - (1 - u) * 8, w, 6 + (1 - u) * 16);
    x.shadowColor = '#FFF3C0'; x.shadowBlur = 18; x.fillStyle = 'rgba(255,255,255,' + (0.85 * (1 - u)).toFixed(2) + ')'; x.fillRect(cx0 - w / 2, y - 1.2, w, 2.4); x.restore();
  }
  /* 고스트 + 현재 블록 — 고스트를 한눈에 띄게(밝기↑ + 골드 외곽선) */
  const cur = G.cur;
  if (cur) {
    const gy = ttGhostY(G);
    for (let r = 0; r < cur.m.length; r++) for (let c = 0; c < cur.m.length; c++) { if (!cur.m[r][c]) continue; const br = gy + r, bc = cur.x + c; if (br < 0) continue; const gx = TT_BX + bc * TT_CELL + TT_CELL / 2, gyy = TT_BY + br * TT_CELL + TT_CELL / 2; ttDrawBlock(x, cur.key, gx, gyy, TT_CELL - 2, 0.36); x.save(); x.globalAlpha = 0.85; V96.rr(x, gx - (TT_CELL - 2) / 2, gyy - (TT_CELL - 2) / 2, TT_CELL - 2, TT_CELL - 2, 4); x.lineWidth = 1.4; x.strokeStyle = 'rgba(255, 227, 154, 0.9)'; x.stroke(); x.restore(); }
    const bob = (G.lockT > 0.2) ? Math.sin(t * 40) * 1.2 : 0;
    for (let r = 0; r < cur.m.length; r++) for (let c = 0; c < cur.m.length; c++) { if (!cur.m[r][c]) continue; const br = cur.y + r, bc = cur.x + c; if (br < 0) continue; const cx = TT_BX + bc * TT_CELL + TT_CELL / 2, cy = TT_BY + br * TT_CELL + TT_CELL / 2 + bob; ttDrawBlock(x, cur.key, cx, cy, TT_CELL - 1.5); }
  }
  /* 좌측 패널: HOLD */
  const hr = ttHoldRect(); ttPanel(x, hr.x, hr.y, hr.w, hr.h, 16);
  x.fillStyle = '#FFE39A'; x.font = "700 12px 'Jalnan', sans-serif"; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText('HOLD', hr.x + 11, hr.y + 20);
  if (G.hold) ttDrawPieceMini(x, G.hold, hr.x + hr.w / 2, hr.y + hr.h / 2 + 6, 18);
  else { x.fillStyle = '#9FB3E6'; x.font = "400 11px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('비어 있음', hr.x + hr.w / 2, hr.y + hr.h / 2 + 5); }
  /* 좌측: SCORE / LINES */
  ttPanel(x, 12, 170, 100, 150, 16);
  x.fillStyle = '#FFE39A'; x.font = "700 11px 'Jalnan', sans-serif"; x.textAlign = 'left'; x.fillText('SCORE', 23, 194);
  x.fillStyle = '#FFF7E6'; x.font = "800 22px 'Jalnan', sans-serif"; x.fillText(String(G.score), 23, 221);
  x.fillStyle = '#FFE39A'; x.font = "700 11px 'Jalnan', sans-serif"; x.fillText('LINES', 23, 252);
  x.fillStyle = '#FFF7E6'; x.font = "800 22px 'Jalnan', sans-serif"; x.fillText(G.lines + ' / ' + G.cfg.goal, 23, 278);
  V96.rr(x, 22, 290, 80, 12, 6); x.fillStyle = 'rgba(255,255,255,.14)'; x.fill();
  V96.rr(x, 22, 290, Math.max(6, 80 * clamp(G.lines / G.cfg.goal, 0, 1)), 12, 6); x.fillStyle = '#FFD75E'; x.fill();
  /* 우측: NEXT — 첫 조각 하이라이트 */
  ttPanel(x, 340, 62, 70, 262, 16);
  x.fillStyle = '#FFE39A'; x.font = "700 12px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('NEXT', 375, 82);
  V96.rr(x, 349, 90, 52, 42, 10); x.fillStyle = 'rgba(255, 224, 130, .14)'; x.fill(); x.lineWidth = 1; x.strokeStyle = 'rgba(255, 224, 130, .55)'; x.stroke();
  for (let i = 0; i < Math.min(5, G.next.length); i++) {
    if (i > 0) { x.save(); x.globalAlpha = 0.9; ttDrawPieceMini(x, G.next[i], 375, 138 + i * 44, 11); x.restore(); }
    else ttDrawPieceMini(x, G.next[i], 375, 111, 15);
  }
  /* v10.4: 큐브 펫 마스코트 (tile-cat 실스프라이트) — NEXT 아래 빈 공간, 줄 지울 때 통통 점프 + '신나요!' */
  {
    const jump = Math.sin(clamp(G.petJump || 0, 0, 1) * Math.PI) * 16, bob = Math.sin(t * 2.4) * 2.5;
    x.save(); x.globalAlpha = 0.28; x.fillStyle = '#050818'; x.beginPath(); x.ellipse(375, 431, 25 - jump * 0.5, 5.5, 0, 0, TAU); x.fill(); x.restore();
    x.save(); V96.mgDraw(x, 'tile-cat', 375, 401 + bob - jump, 72, 60, 1); x.restore();
    if (G.petSay) {
      const a = clamp((1.1 - G.petSay.t) / 0.22, 0, 1);
      x.save(); x.globalAlpha = a; x.font = "700 10px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      const tw = x.measureText(G.petSay.text).width + 16, by2 = 358;
      x.beginPath(); x.moveTo(370, by2 + 9); x.lineTo(375, by2 + 15); x.lineTo(380, by2 + 9); x.closePath(); x.fillStyle = '#FFF7E6'; x.fill(); x.lineWidth = 1; x.strokeStyle = '#4A3321'; x.stroke();
      V96.rr(x, 375 - tw / 2, by2 - 10, tw, 20, 10); x.fillStyle = '#FFF7E6'; x.fill(); x.lineWidth = 1; x.strokeStyle = '#4A3321'; x.stroke();
      x.fillStyle = '#4A3321'; x.fillText(G.petSay.text, 375, by2 + 0.5); x.restore();
    }
  }
  /* 하단 버튼 — [◀][▶] 클러스터 | [⟳][▼][⤓] 클러스터, 1px 림라이트 글라스 */
  for (const b of ttButtons()) {
    const pressed = (b.act === 'soft' && G.softDown) || (b.act === 'hard' && G.lockT > 0.2);
    const T = TT_BTN[b.tone], yy = b.y + (pressed ? 3 : 0);
    V96.rr(x, b.x, yy, b.w, b.h, 18); x.lineWidth = b.tone === 'hard' ? 7 : 5; x.strokeStyle = T.fill; x.globalAlpha = 0.28; x.stroke(); x.globalAlpha = 1;
    V96.rr(x, b.x, yy, b.w, b.h, 18); x.fillStyle = T.fill; x.fill();
    V96.rr(x, b.x, yy, b.w, b.h, 18); x.lineWidth = 1.1; x.strokeStyle = T.stroke; x.stroke();
    V96.rr(x, b.x + 7, yy + 6, b.w - 14, 12, 6); x.fillStyle = 'rgba(255,255,255,.14)'; x.fill();
    x.fillStyle = T.ic; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "800 " + (b.tone === 'hard' ? 34 : 27) + "px 'Jalnan', sans-serif";
    x.fillText(b.label, b.x + b.w / 2, yy + b.h * (b.tone === 'hard' ? 0.45 : 0.54));
    if (b.tone === 'hard') { x.font = "700 9px 'Jalnan', sans-serif"; x.fillStyle = '#FFF7E6'; x.fillText('드롭!', b.x + b.w / 2, yy + b.h - 12); }
    x.textBaseline = 'alphabetic';
  }
  /* v10.4: 줄 클리어 팝 배너 (4줄 = TETRIS!) */
  if (G.banner) {
    const bn = G.banner, bu = clamp(bn.t / bn.dur, 0, 1);
    const bsc = bu < 0.16 ? 0.6 + (bu / 0.16) * 0.55 : 1.15 - Math.min(0.15, (bu - 0.16) * 0.5);
    const ba = bu > 0.78 ? clamp((1 - bu) / 0.22, 0, 1) : 1, big = bn.text === 'TETRIS!';
    x.save(); x.globalAlpha = ba; x.translate(TT_BX + TT_COLS * TT_CELL / 2, TT_BY + TT_ROWS * TT_CELL * 0.42); x.scale(bsc, bsc); x.rotate(-0.04);
    x.font = "800 " + (big ? 40 : 26) + "px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.save(); x.shadowColor = big ? '#FFC83D' : '#8FE8FF'; x.shadowBlur = 20; x.lineWidth = big ? 8 : 6; x.strokeStyle = '#141A3A'; x.strokeText(bn.text, 0, 0); x.restore();
    x.fillStyle = big ? '#FFE39A' : '#D6F4FF'; x.fillText(bn.text, 0, 0);
    if (big) { x.fillStyle = '#FFF7E6'; for (const [sx2, sy2, sr] of [[-84, -18, 7], [86, 14, 6], [-72, 20, 4.5], [76, -20, 5]]) { x.save(); x.translate(sx2, sy2); x.rotate(t * 2 + sx2); x.beginPath(); for (let k = 0; k < 8; k++) { const rr = k % 2 ? sr * 0.36 : sr, ang = k * Math.PI / 4; x.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } x.closePath(); x.fill(); x.restore(); } }
    x.restore();
  }
  x.restore();
  /* 파티클 · 팝 */
  for (const p of G.parts) { x.save(); x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); x.restore(); }
  for (const q of G.pops) { const u = q.t / q.dur; x.save(); x.globalAlpha = clamp(1 - u * u, 0, 1); x.font = "800 " + (q.size || 20) + "px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = 'rgba(20,16,50,.92)'; x.strokeText(q.text, q.x, q.y - u * 30); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - u * 30); x.restore(); }
}

W.startV96_tetris = tetrisStart;
W.stopV96_tetris = function(){
  if (TT.G) { TT.G.active = false; if (TT.G._raf) { try { cancelAnimationFrame(TT.G._raf); } catch (e) {} TT.G._raf = null; } }
  try { if (ttKey) window.removeEventListener('keydown', ttKey); if (ttKeyUp) window.removeEventListener('keyup', ttKeyUp); } catch (e) {}
};
W.tetrisState = function(){
  const G = TT.G; if (!G) return null;
  return { active: !!G.active, stage: G.stage, over: G.over, won: G.won, score: G.score, lines: G.lines, goal: G.cfg.goal, combo: G.combo, bestCombo: G.bestCombo, hold: G.hold, next: G.next.slice(), bagLeft: G.bag.length,
    cur: G.cur ? { key: G.cur.key, x: G.cur.x, y: G.cur.y, cells: (function(){ const o = []; for (let r = 0; r < G.cur.m.length; r++) for (let c = 0; c < G.cur.m.length; c++) if (G.cur.m[r][c]) o.push([G.cur.x + c, G.cur.y + r]); return o; })() } : null,
    ghostY: G.cur ? ttGhostY(G) : null, board: G.board.map(r => r.map(v => v ? 1 : 0)), clearing: !!G.clearing, buttons: ttButtons(), holdRect: ttHoldRect(), streaks: (G.streaks || []).length, banner: G.banner ? G.banner.text : null, petJump: +((G.petJump || 0)).toFixed(2), petSay: G.petSay ? G.petSay.text : null, shake: +((G.shake || 0)).toFixed(2) };
};
V101.tetrisAct = ttAct;
V101.tetrisTap = function(x, y){ if (TT.G) ttTapDown(TT.G, x, y); return W.tetrisState(); };

/* ================================================================ 3) 정리: 종료/상태 훅 보강 */
try {
  const _quit = W.arcadeQuit;
  W.arcadeQuit = function(){
    try { W.stopV96_tetris && W.stopV96_tetris(); } catch (e) {}
    try { W.stopV96_arrow && W.stopV96_arrow(); } catch (e) {}
    return _quit ? _quit.apply(this, arguments) : true;
  };
  const _state = W.arcadeState;
  W.arcadeState = function(){ const s = _state ? _state.apply(this, arguments) : {}; try { s.busjam = W.busjamState ? W.busjamState() : null; s.tetris = W.tetrisState ? W.tetrisState() : null; } catch (e) {} return s; };
  const _hud = W.arcadeHud;
  W.arcadeHud = function(){ const h = _hud ? _hud.apply(this, arguments) : {}; try { if (W.arcade.active === 'arrow' && W.busjamState) h.arrow = W.busjamState(); if (W.arcade.active === 'tetris' && W.tetrisState) h.tetris = W.tetrisState(); } catch (e) {} return h; };
} catch (e) {}
Object.assign(V96.api, {
  busjamState(){ return W.busjamState ? W.busjamState() : null; },
  tetrisState(){ return W.tetrisState ? W.tetrisState() : null; },
  tetrisAct(a){ return V101.tetrisAct ? V101.tetrisAct(a) : null; },
  /* v10.4: 검증용 — 4줄 동시 클리어 직전 보드 세팅 (테스트 전용) */
  tetrisTestClear(n){ const G = TT.G; if (!G) return null; const rows = Math.max(1, Math.min(4, n || 4)); for (let r = TT_ROWS - rows; r < TT_ROWS; r++) for (let c = 0; c < TT_COLS; c++) if (c !== 8) G.board[r][c] = 'O'; G.cur = { key: 'I', m: [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]], x: 7, y: TT_ROWS - rows }; G.clearing = null; G._spawnAfter = false; return true; }
});

})(window.CPL);
