/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.3 — 오락실 신작 「펫 간식 매치-3」 (Royal Match 스타일)
   8×8 보드 · 30단계 · 콤보 캐스케이드 · 4줄 로켓(row/col) · L/T 폭탄 · 5줄 무지개 간식 · 콤보/점수 · 목표 수집 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const $ = (s) => document.querySelector(s);
const Sfx = () => window.GameAudio || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wait = (ms) => new Promise(r => setTimeout(r, ms));

const N = 8;
const M3 = W.arcade.m3 = W.arcade.m3 || { active: false, grid: [], cells: [], stage: 1, runId: 0 };

/* ---------------- 간식 타입 아이콘 (인라인 SVG · 이모지 금지) ---------------- */
const TART = [
  { ko: '쿠키', c: '#d79a55', d: '#8a5a26', hi: '#f3c98a' },
  { ko: '사탕', c: '#ff6f91', d: '#b23a5a', hi: '#ffc2d2' },
  { ko: '도넛', c: '#ffb24a', d: '#b06f12', hi: '#ffe0a8' },
  { ko: '컵케이크', c: '#a98bff', d: '#5a3fbf', hi: '#dccfff' },
  { ko: '롤리팝', c: '#45c9ff', d: '#1a7dab', hi: '#c4efff' },
  { ko: '마카롱', c: '#63d97a', d: '#238b3e', hi: '#c6f5cf' }
];
const INK = '#2a1e12';
/* v10.0: v100 간식 PNG (m3-candy-1..6) + 특수(로켓 가로/세로 · 폭탄 · 무지개) */
const M3Q = (function(){ try { const b = (D.V96 && D.V96.MG_BASE) || ''; const q = b.indexOf('?'); return q >= 0 ? b.slice(q) : '?v=37'; } catch (e) { return '?v=37'; } })();
function tileImg(t, sp){
  const q = M3Q;
  if (sp === 'row') return '<img class="m3-candy-img sp" src="assets/minigames/v100/m3-rocket-h.png' + q + '" alt="" draggable="false">';
  if (sp === 'col') return '<img class="m3-candy-img sp" src="assets/minigames/v100/m3-rocket-v.png' + q + '" alt="" draggable="false">';
  if (sp === 'bomb') return '<img class="m3-candy-img sp" src="assets/minigames/v100/m3-bomb.png' + q + '" alt="" draggable="false">';
  if (sp === 'rainbow') return '<img class="m3-candy-img sp" src="assets/minigames/v100/m3-rainbow.png' + q + '" alt="" draggable="false">';
  return '<img class="m3-candy-img" src="assets/minigames/v100/m3-candy-' + ((t % 6) + 1) + '.png' + q + '" alt="" draggable="false">';
}
function tileSvg(t){
  const a = TART[t % TART.length]; const k = t % TART.length;
  const gA = 'm3ga' + k, gB = 'm3gb' + k;
  const defs = '<defs><radialGradient id="' + gA + '" cx="34%" cy="26%" r="82%"><stop offset="0%" stop-color="' + a.hi + '"/><stop offset="52%" stop-color="' + a.c + '"/><stop offset="100%" stop-color="' + a.d + '"/></radialGradient>' +
    '<linearGradient id="' + gB + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + a.hi + '"/><stop offset="100%" stop-color="' + a.c + '"/></linearGradient></defs>';
  const O = ' stroke="#3a1f0c" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"';
  const G = '<ellipse cx="18.5" cy="15.5" rx="6" ry="3" fill="rgba(255,255,255,.82)" transform="rotate(-24 18.5 15.5)"/>';
  const SH = '<ellipse cx="24" cy="43.5" rx="13" ry="2.6" fill="rgba(58,31,12,.22)"/>';
  if (k === 0) return '<svg viewBox="0 0 48 48">' + defs + SH + '<circle cx="24" cy="24" r="17.5" fill="url(#' + gA + ')"' + O + '/><circle cx="17" cy="20" r="2.7" fill="' + a.d + '"' + O + '/><circle cx="29.5" cy="17.5" r="2.5" fill="' + a.d + '"' + O + '/><circle cx="31" cy="29.5" r="2.9" fill="' + a.d + '"' + O + '/><circle cx="19" cy="31" r="2.5" fill="' + a.d + '"' + O + '/>' + G + '</svg>';
  if (k === 1) return '<svg viewBox="0 0 48 48">' + defs + SH + '<path d="M17 24l-11-8v16z" fill="url(#' + gB + ')"' + O + '/><path d="M31 24l11-8v16z" fill="url(#' + gB + ')"' + O + '/><rect x="13.5" y="13.5" width="21" height="21" rx="9" fill="url(#' + gA + ')"' + O + '/><path d="M22 14.5l-4 19M28 14.5l-4 19" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="2.6" stroke-linecap="round"/>' + G + '</svg>';
  if (k === 2) return '<svg viewBox="0 0 48 48">' + defs + SH + '<circle cx="24" cy="24" r="17.5" fill="url(#' + gA + ')"' + O + '/><circle cx="24" cy="24" r="7.2" fill="#fff3dd"' + O + '/><path d="M12 20c2.5-5 7-8 12-8.5" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="3" stroke-linecap="round"/><path d="M16 34l1.6-2.6M23 36l-.8-2.8M30 34l-1.8-2.6M35 28l-2.2-1.8" stroke="' + a.hi + '" stroke-width="2.8" stroke-linecap="round"/></svg>';
  if (k === 3) return '<svg viewBox="0 0 48 48">' + defs + SH + '<path d="M13 26h22l-2.6 16H15.6z" fill="url(#' + gB + ')"' + O + '/><path d="M17 30v9M24 30v9M31 30v9" stroke="' + a.d + '" stroke-width="1.8" stroke-linecap="round" opacity=".55"/><path d="M12 27c-1.5-7 4.5-11 8-11 0-4.5 8.5-4.5 8.5 0 3.5 0 9.5 4 8 11z" fill="url(#' + gA + ')"' + O + '/><circle cx="24" cy="10.5" r="3.4" fill="#ff5f7a"' + O + '/><ellipse cx="19" cy="20" rx="5" ry="2.6" fill="rgba(255,255,255,.8)" transform="rotate(-22 19 20)"/></svg>';
  if (k === 4) return '<svg viewBox="0 0 48 48">' + defs + SH + '<path d="M24 27v15" stroke="' + a.d + '" stroke-width="4.6" stroke-linecap="round"/><path d="M24 27v15" stroke="#fff3dd" stroke-width="1.6" stroke-linecap="round"/><circle cx="24" cy="20" r="16" fill="url(#' + gA + ')"' + O + '/><path d="M24 20a5.5 5.5 0 0 1 5.5 5.5M24 20a10 10 0 0 0-9-4.5M24 20a4.5 4.5 0 0 0-4.5 4.5" fill="none" stroke="' + a.hi + '" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="17" cy="11.5" rx="4.6" ry="2.4" fill="rgba(255,255,255,.8)" transform="rotate(-28 17 11.5)"/></svg>';
  return '<svg viewBox="0 0 48 48">' + defs + SH + '<ellipse cx="24" cy="32" rx="16.5" ry="8.5" fill="url(#' + gB + ')"' + O + '/><rect x="10" y="21" width="28" height="7.5" rx="3.6" fill="#fff7ea"' + O + '/><ellipse cx="24" cy="17" rx="16.5" ry="9" fill="url(#' + gA + ')"' + O + '/><path d="M13 24.5c5 2.4 17 2.4 22 0" fill="none" stroke="' + a.hi + '" stroke-width="2" stroke-linecap="round" opacity=".7"/><ellipse cx="17.5" cy="12.5" rx="5.4" ry="2.6" fill="rgba(255,255,255,.85)" transform="rotate(-18 17.5 12.5)"/></svg>';
}
function spBadge(sp){
  /* v9.9 (#41940): 뭉개진 특수 타일 표시 → Royal Match / Anipang 풍 선명한 벡터 아이콘
     row/col = 양방향 발광 로켓 화살 · bomb = 반짝 심지 둥근 폭탄 · rainbow = 광택 무지개 별 */
  if (sp === 'row') return '<i class="m3-spb sp-row" aria-hidden="true"><svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="rgba(20,40,80,.88)" stroke="#3DE0FF" stroke-width="2"/><path d="M5 14h3M20 14h3" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M4.5 14l4.2-4.2v8.4zM23.5 14l-4.2-4.2v8.4z" fill="#5FD0FF" stroke="#181C28" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 17.2c-2.1-1.8-2.1-4.6 0-8 2.1 3.4 2.1 6.2 0 8z" fill="#FFE033" stroke="#181C28" stroke-width="1.4"/></svg></i>';
  if (sp === 'col') return '<i class="m3-spb sp-col" aria-hidden="true"><svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="rgba(20,40,80,.88)" stroke="#3DE0FF" stroke-width="2"/><path d="M14 5v3M14 20v3" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M14 4.5l4.2 4.2h-8.4zM14 23.5l4.2-4.2h-8.4z" fill="#5FD0FF" stroke="#181C28" stroke-width="1.5" stroke-linejoin="round"/><path d="M17.2 14c-1.8-2.1-4.6-2.1-8 0 3.4 2.1 6.2 2.1 8 0z" fill="#FFE033" stroke="#181C28" stroke-width="1.4"/></svg></i>';
  if (sp === 'bomb') return '<i class="m3-spb sp-bomb" aria-hidden="true"><svg viewBox="0 0 28 28"><circle cx="13" cy="16" r="9.2" fill="#3A3350" stroke="#181C28" stroke-width="2.2"/><circle cx="10" cy="12.6" r="2.6" fill="rgba(255,255,255,.55)"/><path d="M20 9.5c.6-2.4 2.4-3.4 4.6-3" fill="none" stroke="#8A6A3A" stroke-width="2.2" stroke-linecap="round"/><circle cx="25" cy="6.4" r="2.6" fill="#FFE033" stroke="#FF5A3C" stroke-width="1.4"/><path d="M25 2.4v1.4M25 9v1.4M21 6.4h1.4M27.6 6.4H29" stroke="#FF8A3C" stroke-width="1.4" stroke-linecap="round"/></svg></i>';
  if (sp === 'rainbow') return '<i class="m3-spb sp-rainbow" aria-hidden="true"><svg viewBox="0 0 28 28"><defs><linearGradient id="m3Rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF5C9E"/><stop offset=".35" stop-color="#FFC83D"/><stop offset=".7" stop-color="#3DE0FF"/><stop offset="1" stop-color="#8CE690"/></linearGradient></defs><path d="M14 2.2l3.4 7.4 8 .9-6 5.4 1.7 7.9L14 19.8 6.9 23.8 8.6 15.9l-6-5.4 8-.9z" fill="url(#m3Rb)" stroke="#181C28" stroke-width="2.2" stroke-linejoin="round"/><path d="M10.4 10.2c1-1.6 2.4-2.6 4.2-3" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="1.8" stroke-linecap="round"/></svg></i>';
  return '';
}

/* ---------------- 순수 보드 로직 ---------------- */
function rndType(){ return (Math.random() * M3.colors) | 0; }
function newCell(t){ return { t: t != null ? t : rndType(), sp: 0 }; }
function cloneGrid(g){ return g.map(c => c ? { t: c.t, sp: c.sp || 0 } : null); }

function findRuns(grid){
  const runs = [];
  for (let r = 0; r < N; r++) { let c = 0; while (c < N) { const cell = grid[r * N + c]; if (!cell || cell.sp === 'rainbow') { c++; continue; } let e = c + 1; while (e < N && grid[r * N + e] && grid[r * N + e].sp !== 'rainbow' && grid[r * N + e].t === cell.t) e++; if (e - c >= 3) { const idx = []; for (let x = c; x < e; x++) idx.push(r * N + x); runs.push({ dir: 'h', t: cell.t, idx, len: e - c }); } c = e; } }
  for (let c = 0; c < N; c++) { let r = 0; while (r < N) { const cell = grid[r * N + c]; if (!cell || cell.sp === 'rainbow') { r++; continue; } let e = r + 1; while (e < N && grid[e * N + c] && grid[e * N + c].sp !== 'rainbow' && grid[e * N + c].t === cell.t) e++; if (e - r >= 3) { const idx = []; for (let y = r; y < e; y++) idx.push(y * N + c); runs.push({ dir: 'v', t: cell.t, idx, len: e - r }); } r = e; } }
  return runs;
}
function findComplexes(grid){
  const runs = findRuns(grid); if (!runs.length) return [];
  const parent = runs.map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };
  const owner = new Map();
  runs.forEach((run, i) => { for (const idx of run.idx) { if (owner.has(idx)) union(i, owner.get(idx)); else owner.set(idx, i); } });
  const map = new Map();
  runs.forEach((run, i) => { const k = find(i); if (!map.has(k)) map.set(k, { t: run.t, runs: [], cells: new Set() }); const g = map.get(k); g.runs.push(run); for (const idx of run.idx) g.cells.add(idx); });
  return Array.from(map.values());
}
function swapCells(grid, a, b){ const t = grid[a]; grid[a] = grid[b]; grid[b] = t; }
function findAnyMove(grid){
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const idx = r * N + c; const a = grid[idx]; if (!a) continue;
    if (a.sp === 'rainbow') { for (const [dr, dc] of [[0, 1], [1, 0]]) { const r2 = r + dr, c2 = c + dc; if (r2 < N && c2 < N && grid[r2 * N + c2]) return [idx, r2 * N + c2]; } }
    for (const [dr, dc] of [[0, 1], [1, 0]]) { const r2 = r + dr, c2 = c + dc; if (r2 >= N || c2 >= N) continue; const j = r2 * N + c2; const bb = grid[j]; if (!bb) continue; if (bb.sp === 'rainbow' || (a.sp && bb.sp)) return [idx, j]; swapCells(grid, idx, j); const ok = findRuns(grid).some(run => run.idx.includes(idx) || run.idx.includes(j)); swapCells(grid, idx, j); if (ok) return [idx, j]; }
  }
  return null;
}

/* ---------------- 보드 렌더 ---------------- */
function cellEl(idx){
  let el = M3.cells[idx];
  if (!el) {
    el = document.createElement('button'); el.type = 'button'; el.className = 'm3-cell'; el.setAttribute('data-idx', idx);
    el.setAttribute('data-r', (idx / N) | 0); el.setAttribute('data-c', idx % N);
    el.setAttribute('aria-label', ((idx / N) | 0) + 1 + '행 ' + (idx % N + 1) + '열 간식');
    M3.cells[idx] = el;
  }
  return el;
}
function renderBoard(opt){
  opt = opt || {};
  const board = $('#m3Board'); if (!board) return;
  if (!M3.cells.length || M3._boardRef !== board) { board.innerHTML = ''; M3.cells = []; M3._boardRef = board; for (let i = 0; i < N * N; i++) board.appendChild(cellEl(i)); }
  for (let i = 0; i < N * N; i++) {
    const el = cellEl(i); const c = M3.grid[i];
    const key = c ? (c.t + ':' + (c.sp || 0)) : 'x';
    el.classList.remove('suggested');
    el.classList.toggle('sel', M3.sel === i);
    el.setAttribute('aria-pressed', String(M3.sel === i));
    el.classList.toggle('empty', !c);
    if (el.getAttribute('data-k') === key) continue;
    el.setAttribute('data-k', key);
    const kind = c && ({row:'가로 로켓', col:'세로 로켓', bomb:'폭탄', rainbow:'무지개'})[c.sp];
    el.setAttribute('aria-label', (Math.floor(i/N)+1) + '행 ' + (i%N+1) + '열 ' +
      (c ? '간식 ' + (c.t+1) + (kind ? ' ' + kind : '') : '빈칸'));
    if (!c) { el.innerHTML = ''; continue; }
    el.innerHTML = '<span class="m3-tile t' + c.t + (c.sp ? ' sp-' + c.sp : '') + '">' + tileImg(c.t, c.sp || 0) + '</span>';
  }
  if (opt.falls) {
    const sz = (board.clientWidth || 360) / N;
    opt.falls.forEach((rows, idx) => { if (!rows) return; const el = cellEl(idx); const tile = el.querySelector('.m3-tile'); if (!tile || !tile.animate) return; try { tile.animate([{ transform: 'translateY(' + (-rows * sz) + 'px) scale(1.06)', opacity: 0.85 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 210 + Math.min(160, rows * 26), easing: 'cubic-bezier(.25,.9,.35,1.15)' }); } catch (e) {} });
  }
  if (opt.born) for (const idx of opt.born) { const tile = cellEl(idx).querySelector('.m3-tile'); if (tile && tile.animate) { try { tile.animate([{ transform: 'scale(0.3) rotate(-30deg)' }, { transform: 'scale(1.25) rotate(8deg)' }, { transform: 'scale(1) rotate(0)' }], { duration: 320, easing: 'ease-out' }); } catch (e) {} } }
  if (opt.pop) for (const idx of opt.pop) { const tile = cellEl(idx).querySelector('.m3-tile'); if (tile) tile.classList.add('pop'); }
  if (opt.specialFx) for (const idx of opt.specialFx) { const tile = cellEl(idx).querySelector('.m3-tile'); if (tile) tile.classList.add('blast'); }
  if (opt.shake) for (const idx of opt.shake) { const el = cellEl(idx); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
}
function updateHud(){
  const st = M3.stageCfg; if (!st) return;
  const set = (id, v) => { const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; };
  set('#m3Stage', 'STAGE ' + M3.stage);
  set('#m3Moves', '이동 ' + M3.moves);
  set('#m3Score', M3.score);
  const mv = $('#m3Moves'); if (mv) { mv.classList.toggle('low', M3.moves <= 3 && !M3.over); mv.classList.toggle('last', M3.moves === 1 && !M3.over); }
  const goals = $('#m3Goals');
  if (goals) {
    const html = M3.goals.map((g, i) => { const a = TART[g.t]; const done = g.got >= g.need; return '<span class="m3-goal' + (done ? ' done' : '') + '" data-gi="' + i + '"><i class="m3-goal-ico t' + g.t + '">' + tileImg(g.t, 0) + '</i><b>' + Math.min(g.got, g.need) + '<small>/' + g.need + '</small></b></span>'; }).join('');
    if (goals.getAttribute('data-h') !== html) { goals.innerHTML = html; goals.setAttribute('data-h', html); }
  }
  const cb = $('#m3Combo'); if (cb) { const on = M3.combo >= 2; cb.classList.toggle('on', on); const txt = on ? ('COMBO ×' + M3.combo) : ''; if (cb.textContent !== txt) cb.textContent = txt; }
  // v9.5: FEVER 미터
  const ff = $('#m3FeverFill'); if (ff) { const pct = M3.feverT > 0 ? (M3.feverT / 8 * 100) : (M3.fever || 0); const w = clamp(pct, 0, 100).toFixed(1) + '%'; if (ff.style.width !== w) ff.style.width = w; }
  const fb = $('#m3FeverBar'); if (fb) fb.classList.toggle('hot', M3.feverT > 0);
  const ft = $('#m3FeverTxt'); if (ft) { const txt = M3.feverT > 0 ? ('FEVER ×2! ' + M3.feverT.toFixed(1) + '초') : (M3.fever >= 100 ? 'FEVER 준비 완료!' : '콤보 캐스케이드로 채워요 ' + Math.round(M3.fever || 0) + '%'); if (ft.textContent !== txt) ft.textContent = txt; }
  const hint = $('#m3Hint');
  if (hint) {
    let txt = M3.rescue ? '철창 옆에서 맞추거나 특수 간식으로 구출하세요' : '4개 일렬은 로켓 · L자와 T자는 폭탄 · 5개 일렬은 무지개';
    if (!M3.over && M3.moves === 1) txt = '마지막 한 수! 목표를 채우면 클리어!';
    else if (!M3.over && M3.moves <= 3) txt = '이동이 ' + M3.moves + '번 남았어요! 콤보로 한 번에 몰아치세요!';
    if (hint.textContent !== txt) hint.textContent = txt;
  }
  const board = $('#m3Board'); if (board) board.classList.toggle('win-pulse', !!M3.over && M3.won);
}
function floatAt(idx, text, cls){
  const layer = $('#m3Float'); const board = $('#m3Board'); if (!layer || !board) return;
  const b = board.getBoundingClientRect(); const sz = b.width / N; const r = (idx / N) | 0, c = idx % N;
  const el = document.createElement('span'); el.className = 'm3-fl ' + (cls || ''); el.textContent = text;
  el.style.left = (b.left + (c + 0.5) * sz) + 'px'; el.style.top = (b.top + (r + 0.4) * sz) + 'px';
  layer.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 760);
}
/* ---------------- v9.4 주스 VFX: 팝 파티클 · 로켓 빔 · 폭탄 충격파 · 번개 · 콤보 배너 ---------------- */
function fxLayer(){ const wrap = $('.m3-wrap'); if (!wrap) return null; let fx = wrap.querySelector('.m3-fx'); if (!fx) { fx = document.createElement('div'); fx.className = 'm3-fx'; wrap.appendChild(fx); } return fx; }
function boardMetrics(){ const b = $('#m3Board'); const w = $('.m3-wrap'); if (!b || !w) return null; const br = b.getBoundingClientRect(), wr = w.getBoundingClientRect(); const sz = br.width / N; return { x: br.left - wr.left, y: br.top - wr.top, sz }; }
function cellCenter(idx){ const m = boardMetrics(); if (!m) return null; return { x: m.x + ((idx % N) + 0.5) * m.sz, y: m.y + (((idx / N) | 0) + 0.5) * m.sz, sz: m.sz, m }; }
function fxBurst(idx, color){ const fx = fxLayer(); const c = cellCenter(idx); if (!fx || !c) return; for (let i = 0; i < 6; i++) { const d = document.createElement('i'); d.className = 'm3-p'; d.style.left = c.x + 'px'; d.style.top = c.y + 'px'; d.style.background = color; const ang = Math.random() * Math.PI * 2, dist = c.sz * (0.45 + Math.random() * 0.75); d.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px'); d.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'px'); d.style.width = d.style.height = (c.sz * (0.12 + Math.random() * 0.1)).toFixed(1) + 'px'; fx.appendChild(d); setTimeout(() => { try { d.remove(); } catch (e) {} }, 540); } }
function fxBeam(idx, dir, color){ const fx = fxLayer(); const c = cellCenter(idx); if (!fx || !c) return; const el = document.createElement('i'); el.className = 'm3-beam ' + (dir === 'v' ? 'v' : 'h'); const b = $('#m3Board').getBoundingClientRect(); const w = $('.m3-wrap').getBoundingClientRect(); const bx = b.left - w.left, by = b.top - w.top, bw = b.width; if (dir === 'v') { el.style.left = (bx + (idx % N) * c.sz) + 'px'; el.style.top = by + 'px'; el.style.width = c.sz + 'px'; el.style.height = bw + 'px'; } else { el.style.left = bx + 'px'; el.style.top = (by + ((idx / N) | 0) * c.sz) + 'px'; el.style.width = bw + 'px'; el.style.height = c.sz + 'px'; } el.style.setProperty('--bc', color); fx.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 430); }
function fxShock(idx, color){ const fx = fxLayer(); const c = cellCenter(idx); if (!fx || !c) return; const el = document.createElement('i'); el.className = 'm3-shock'; el.style.left = c.x + 'px'; el.style.top = c.y + 'px'; el.style.width = el.style.height = (c.sz * 1.6) + 'px'; el.style.borderColor = color; fx.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 480); }
function fxZap(color){ const fx = fxLayer(); const m = boardMetrics(); if (!fx || !m) return; const pts = []; for (let i = 0; i <= 8; i++) { pts.push((m.x + (i / 8) * m.sz * N + (i ? (Math.random() - 0.5) * m.sz * 0.9 : 0)).toFixed(0) + ',' + (m.y + (Math.random() * 0.9 + 0.05) * m.sz * N).toFixed(0)); } const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'm3-zap'); sv.setAttribute('width', '100%'); sv.setAttribute('height', '100%'); const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); pl.setAttribute('points', pts.join(' ')); pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', color); pl.setAttribute('stroke-width', '5'); pl.setAttribute('stroke-linejoin', 'round'); pl.setAttribute('stroke-linecap', 'round'); sv.appendChild(pl); fx.appendChild(sv); setTimeout(() => { try { sv.remove(); } catch (e) {} }, 430); }
function fxBanner(text, cls){ const fx = fxLayer(); if (!fx) return; const old = fx.querySelector('.m3-banner'); if (old) try { old.remove(); } catch (e) {} const el = document.createElement('div'); el.className = 'm3-banner ' + (cls || ''); el.textContent = text; fx.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) {} }, 760); }

function goalsDone(){ return M3.goals.every(g => g.got >= g.need); }
function goalsRemain(){ return M3.goals.reduce((n, g) => n + Math.max(0, g.need - g.got), 0); }

/* ---------------- 시작 / 종료 ---------------- */
// 두세 색을 고르게 모으도록 중복 목표를 피하고 후반 이동 여유를 줄인다.
const baseStage = D.match3Stage;
D.match3Stage = function(stage){
  const st = baseStage(stage), n = st.n;
  st.moves = 36 - Math.floor(n / 6);
  const count = n <= 3 ? 2 : 3;
  const total = 45 + Math.floor(n * 0.75);
  st.targets = Array.from({ length: count }, (_, i) => ({
    t: (2 * n + i) % st.colors, need: Math.floor((total + i) / count)
  }));
  return st;
};
W.startMatch3 = function(stage){
  const st = D.match3Stage(stage);
  // 구출 목표도 마지막 이동까지 시도할 수 있도록 용암을 이동 수에 맞춘다.
  if (st.rescue) st.lavaStep = 100 / (st.moves + 1);
  const bd = D.match3Board(stage);
  M3.runId++; const runId = M3.runId;
  M3.active = true; M3.stage = st.n; M3.stageCfg = st; M3.colors = st.colors;
  M3.grid = bd.grid.map((t, i) => newCell(t));
  M3.moves = st.moves; M3.score = 0; M3.combo = 0; M3.maxChain = 0; M3.chain = 0; M3.sel = null;
  M3.over = false; M3.won = false; M3.busy = false; M3.result = null; M3.time = 0; M3.cleared = 0; M3.specialsMade = 0; M3.cascades = 0;
  // v9.5 (#39927/#39914): 캔디 베이커리 FEVER 미터 — 콤보 캐스케이드로 채우면 8초 ×2 점수!
  M3.fever = 0; M3.feverT = 0; M3.feverCount = 0; M3.lastGain = 0;
  M3.goals = st.targets.map(t => ({ t: t.t, need: t.need, got: 0 }));
  try { if (W.m3RescueInit) W.m3RescueInit(M3, st); else M3.rescue = null; } catch (e) { M3.rescue = null; }
  M3.runId = runId;
  M3._hintMove = findAnyMove(cloneGrid(M3.grid));
  /* v50(#48746): 시작 보드에 가능한 매치가 0개면 즉시 재배치(소프트락 0) */
  if (!M3._hintMove) { shuffleBoard(); M3._hintMove = findAnyMove(cloneGrid(M3.grid)); }
  const board = $('#m3Board'); if (board) { board.classList.remove('win-pulse'); board.setAttribute('data-n', N); board.style.setProperty('--n', N); }
  const fl = $('#m3Float'); if (fl) fl.innerHTML = '';
  renderBoard(); updateHud();
  try { Sfx().uiOpen && Sfx().uiOpen(); Sfx().annStart && Sfx().annStart(); } catch (e) {}
  return { ok: true, stage: M3.stage, moves: M3.moves, goals: M3.goals.map(g => ({ t: g.t, need: g.need })) };
};
W.stopMatch3 = function(){ M3.runId++; M3.active = false; M3.busy = false; M3.sel = null; M3._hintT = 0; try { if (W.m3RescueClear) W.m3RescueClear(); } catch (e) {} };

/* ---------------- 콤보 해소 (매치 → 특수 → 낙하 → 재매치) ---------------- */
function expandSpecials(clearSet){
  const q = Array.from(clearSet); const added = [];
  const add = (i) => { if (i >= 0 && i < N * N && !clearSet.has(i) && M3.grid[i]) { clearSet.add(i); q.push(i); added.push(i); } };
  while (q.length) {
    const i = q.pop(); const c = M3.grid[i]; if (!c || !c.sp) continue; const r = (i / N) | 0, cc = i % N; const sp = c.sp;
    if (sp === 'row') { for (let x = 0; x < N; x++) add(r * N + x); }
    else if (sp === 'col') { for (let y = 0; y < N; y++) add(y * N + cc); }
    else if (sp === 'bomb') {
      /* v50(#48746): L/T 폭탄 3×3 + 2차 폭발(상하좌우 2칸 추가) — 캔디크러쉬 폭탄의 강한 연출 */
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, c2 = cc + dc; if (rr >= 0 && rr < N && c2 >= 0 && c2 < N) add(rr * N + c2); }
      for (const d of [[-2, 0], [2, 0], [0, -2], [0, 2]]) { const rr = r + d[0], c2 = cc + d[1]; if (rr >= 0 && rr < N && c2 >= 0 && c2 < N) add(rr * N + c2); }
      try { setTimeout(() => { try { fxShock(i, '#ffd45e'); } catch (e) {} }, 120); } catch (e) {}
    }
    else if (sp === 'rainbow') { let tt = c.rainbowT; if (tt == null) { const cnt = {}; for (const x of M3.grid) if (x) cnt[x.t] = (cnt[x.t] || 0) + 1; tt = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; tt = tt != null ? +tt : 0; } for (let j = 0; j < N * N; j++) if (M3.grid[j] && M3.grid[j].t === tt) add(j); }
  }
  return added;
}
async function resolveCascades(runId, initial){
  M3.chain = 0; let firstAdd = initial ? Array.from(initial) : null;
  while (M3.runId === runId) {
    let clearSet = new Set();
    let creates = [];
    if (firstAdd) { firstAdd.forEach(i => clearSet.add(i)); firstAdd = null; expandSpecials(clearSet); }
    else {
      const comps = findComplexes(M3.grid); if (!comps.length) break;
      for (const g of comps) for (const i of g.cells) clearSet.add(i);
      for (const g of comps) {
        const hRun = g.runs.filter(r => r.dir === 'h').sort((a, b) => b.len - a.len)[0];
        const vRun = g.runs.filter(r => r.dir === 'v').sort((a, b) => b.len - a.len)[0];
        const hLen = hRun ? hRun.len : 0, vLen = vRun ? vRun.len : 0, best = Math.max(hLen, vLen);
        let sp = 0;
        if (best >= 5) sp = 'rainbow'; else if (hLen >= 3 && vLen >= 3) sp = 'bomb'; else if (best === 4) sp = (hLen === 4 ? 'row' : 'col');
        if (!sp) continue;
        const run = hLen >= vLen ? hRun : vRun;
        const anchor = sp === 'bomb'
          ? hRun.idx.find(i => g.runs.some(v => v.dir === 'v' && v.idx.includes(i)))
          : (!M3.chain && M3.lastSwap?.find(i => run.idx.includes(i))) ?? run.idx[Math.floor(run.len / 2)];
        creates.push({ idx: anchor, sp, t: g.t });
      }

      // 이전 특수 효과를 먼저 처리하고 새로 만든 특수 블록을 보호한다.
      expandSpecials(clearSet);
      creates.forEach(c => clearSet.delete(c.idx));
    }
    if (!clearSet.size && !creates.length) break;
    M3.chain++; M3.cascades++; M3.maxChain = Math.max(M3.maxChain, M3.chain);
    const feverOn = M3.feverT > 0;
    if (M3.feverT > 0) { M3.feverT = Math.max(0, M3.feverT - 0.30); }
    const chainMul = (1 + (M3.chain - 1) * 0.5) * (feverOn ? 2 : 1);
    const clearArr = Array.from(clearSet).filter(i => M3.grid[i]);
    if (M3.rescue && W.m3RescueHit) { try { W.m3RescueHit(M3, clearArr, creates); } catch (e) {} }
    // v9.5: FEVER 게이지 충전 (콤보·특수 생성·동시 제거량 비례)
    if (!feverOn) {
      M3.fever = Math.min(100, (M3.fever || 0) + clearArr.length * 3 + creates.length * 18 + (M3.chain >= 2 ? 8 : 0));
      if (M3.fever >= 100) { M3.fever = 0; M3.feverT = 8; M3.feverCount = (M3.feverCount || 0) + 1; try { fxBanner('FEVER! ×2 점수!', 'fever'); fxShock(clearArr[0] != null ? clearArr[0] : 27, '#ff8ad0'); Sfx().m3Combo && Sfx().m3Combo(8); Sfx().moleFever && Sfx().moleFever(); } catch (e) {} try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(28); } catch (e) {} }
    }
    // v9.4: 청키 팝 파티클 · 로켓 빔 · 폭탄 충격파 · 무지개 번개 · 콤보 배너
    try {
      for (const i of clearArr) { const sp = M3.grid[i].sp; if (!sp) continue; if (sp === 'row') fxBeam(i, 'h', '#5fd0ff'); else if (sp === 'col') fxBeam(i, 'v', '#5fd0ff'); else if (sp === 'bomb') fxShock(i, '#ffb24a'); else if (sp === 'rainbow') { fxZap('#ff8ad0'); fxZap('#63d97a'); fxBanner('RAINBOW!', 'rainbow'); } }
      clearArr.forEach((i, k) => { if (k % 2 === 0 || clearArr.length < 6) fxBurst(i, TART[M3.grid[i].t % TART.length].c); });
      if (M3.chain >= 2 && !(feverOn && M3.chain === 1)) fxBanner(M3.chain === 2 ? 'GOOD!' : M3.chain === 3 ? 'SWEET!' : M3.chain === 4 ? 'GREAT!' : 'JACKPOT!', M3.chain >= 4 ? 'fever' : 'good');
    } catch (e) {}
    // 점수 · 목표 · 연출
    let gain = 0, cx = 0, cz = 0; const popArr = [];
    for (const i of clearArr) {
      const c = M3.grid[i]; if (!c) continue;
      const tt = c.t; const gi = M3.goals.findIndex(g => g.t === tt); if (gi >= 0) M3.goals[gi].got++;
      const pts = Math.round(30 * chainMul); gain += pts; M3.cleared++;
      popArr.push(i); cx += (i % N); cz += ((i / N) | 0);
    }
    for (const cr of creates) { const c = M3.grid[cr.idx]; if (!c) continue; c.sp = cr.sp; if (cr.sp === 'rainbow') c.rainbowT = null; M3.specialsMade++; gain += 120; floatAt(cr.idx, cr.sp === 'rainbow' ? '무지개 간식!' : cr.sp === 'bomb' ? '폭탄 간식!' : '로켓 간식!', 'sp'); }
    M3.score += gain; M3.combo = M3.chain;
    if (clearArr.length) {
      const ci = clearArr[Math.floor(clearArr.length / 2)];
      floatAt(ci, '+' + gain + (M3.chain >= 2 ? '  콤보×' + M3.chain : ''), M3.chain >= 2 ? 'combo' : '');
    }
    // v9.5 (#39964): 특수 타일 생성 시 — 주변 매치 칸들이 타깃 칸으로 쏙 빨려 들어갔다가(merge pull) → 흰빛 플래시 + 팝 + 충격파!
    if (creates.length) {
      try {
        for (const cr of creates) {
          const ar2 = (cr.idx / N) | 0, ac2 = cr.idx % N; fxShock(cr.idx, TART[cr.t % TART.length].c);
          for (const i of clearArr) { if (i === cr.idx) continue; const r2 = (i / N) | 0, c2 = i % N; if (Math.abs(r2 - ar2) + Math.abs(c2 - ac2) > 2) continue; const tile = cellEl(i).querySelector('.m3-tile'); if (tile && tile.animate) { try { tile.animate([{ transform: 'translate(0,0) scale(1)', filter: 'brightness(1)' }, { transform: 'translate(' + ((ac2 - c2) * 105) + '%,' + ((ar2 - r2) * 105) + '%) scale(.42)', filter: 'brightness(2.2)' }], { duration: 150, easing: 'cubic-bezier(.55,0,.9,.45)', fill: 'forwards' }); } catch (e) {} } }
        }
      } catch (e) {}
      await wait(155); if (M3.runId !== runId) return;
    }
    renderBoard({ pop: popArr, born: creates.map(c => c.idx), specialFx: clearArr.filter(i => M3.grid[i] && M3.grid[i].sp) });
    try { Sfx().m3Pop && Sfx().m3Pop(M3.chain, Math.min(6, clearArr.length)); if (clearArr.length >= 5 || creates.length) Sfx().m3Special && Sfx().m3Special(); if (M3.chain >= 2) Sfx().m3Combo && Sfx().m3Combo(M3.chain); } catch (e) {}
    updateHud();
    const shk = $('#m3Board'); if (shk && M3.chain >= 2) { shk.classList.remove('cascade'); void shk.offsetWidth; shk.classList.add('cascade'); }
    await wait(190); if (M3.runId !== runId) return;
    // 제거
    for (const i of clearArr) M3.grid[i] = null;
    renderBoard();
    await wait(40); if (M3.runId !== runId) return;
    // 낙하 + 리필
    const falls = new Array(N * N).fill(0);
    for (let c = 0; c < N; c++) {
      let write = N - 1;
      for (let r = N - 1; r >= 0; r--) { const cell = M3.grid[r * N + c]; if (cell) { if (write !== r) { M3.grid[write * N + c] = cell; M3.grid[r * N + c] = null; falls[write * N + c] = write - r; } write--; } }
      const newCount = write + 1; const colT = [];
      for (let r = write; r >= 0; r--) { const cell = newCell(); M3.grid[r * N + c] = cell; falls[r * N + c] = newCount + (write - r) * 0.6; }
    }
    renderBoard({ falls });
    try { Sfx().m3Swap && Sfx().m3Swap(); } catch (e) {}
    await wait(230); if (M3.runId !== runId) return;
    M3.lastSwap = null;
    if (M3.chain >= 12) break;
  }
}

async function trySwap(a, b){
  if (M3.busy || M3.over) return false;
  const runId = M3.runId; M3.busy = true; M3.sel = null;
  const board = $('#m3Board'); const sz = (board && board.clientWidth || 360) / N;
  const ar = (a / N) | 0, ac = a % N, br = (b / N) | 0, bc = b % N;
  const ca = M3.grid[a], cb = M3.grid[b];
  if (!ca || !cb) { M3.busy = false; return false; }
  const aHadSp = !!ca.sp, bHadSp = !!cb.sp;
  swapCells(M3.grid, a, b); M3.lastSwap = [a, b];
  renderBoard();
  // 스왑 애니메이션 (두 타일이 서로의 자리에서 미끄러져 들어옴)
  [[a, bc - ac, br - ar], [b, ac - bc, ar - br]].forEach(([idx, dx, dy]) => { const tile = cellEl(idx).querySelector('.m3-tile'); if (tile && tile.animate) { try { tile.animate([{ transform: 'translate(' + (dx * sz) + 'px,' + (dy * sz) + 'px) scale(1.08)' }, { transform: 'translate(0,0) scale(1)' }], { duration: 130, easing: 'cubic-bezier(.3,.8,.3,1.1)' }); } catch (e) {} } });
  try { Sfx().m3Swap && Sfx().m3Swap(); } catch (e) {}
  await wait(140); if (M3.runId !== runId) return false;
  const comps = findComplexes(M3.grid);
  const aNow = M3.grid[a], bNow = M3.grid[b];
  const rainbowSwap = (aNow && aNow.sp === 'rainbow') || (bNow && bNow.sp === 'rainbow');
  const bothSpecial = aHadSp && bHadSp;
  if (!comps.length && !rainbowSwap && !bothSpecial) {
    // 되돌리기 + 흔들림
    swapCells(M3.grid, a, b); M3.lastSwap = null; renderBoard({ shake: [a, b] });
    try { Sfx().m3Bad && Sfx().m3Bad(); } catch (e) {}
    if (navigator.vibrate && D.game.settings.vibration !== false) { try { navigator.vibrate(8); } catch (e) {} }
    await wait(170); if (M3.runId !== runId) return false;
    M3.busy = false; updateHud(); UI.arcade?.checkPendingPause?.(); return false;
  }
  // 유효한 수: 이동 소모
  M3.moves = Math.max(0, M3.moves - 1);
  let initial = null;
  if (rainbowSwap || bothSpecial) {
    initial = new Set([a, b]);
    if (rainbowSwap) {
      const other = aNow.sp === 'rainbow' ? bNow : aNow;
      let horizontal = false;
      M3.grid.forEach((cell, i) => {
        if (other.sp !== 'rainbow' && cell.t !== other.t) return;
        initial.add(i);
        if (!cell.sp && other.sp && other.sp !== 'rainbow') {
          horizontal = !horizontal;
          cell.sp = other.sp === 'bomb' ? 'bomb' : horizontal ? 'row' : 'col';
        }
      });
      // 선택한 색만 지우고 기본 무지개 자동 발동은 건너뛴다.
      for (const cell of [aNow, bNow]) if (cell.sp === 'rainbow') cell.sp = 0;
      fxZap('#ff8ad0'); fxZap('#63d97a'); fxBanner('RAINBOW!', 'rainbow');
    } else {
      const bombs = Number(aNow.sp === 'bomb') + Number(bNow.sp === 'bomb');
      aNow.sp = bNow.sp = 0;
      for (let i = 0; i < N * N; i++) {
        const dy = Math.abs(Math.floor(i / N) - br), dx = Math.abs(i % N - bc);
        if (bombs === 2 ? Math.max(dx, dy) <= 2 : Math.min(dx, dy) <= bombs) initial.add(i);
      }
      if (bombs < 2) for (let d = -bombs; d <= bombs; d++) {
        if (br + d >= 0 && br + d < N) fxBeam(b + d * N, 'h', '#5fd0ff');
        if (bc + d >= 0 && bc + d < N) fxBeam(b + d, 'v', '#ffb24a');
      }
      fxShock(b, '#ffb24a');
    }
    renderBoard();
    await wait(95);
    if (runId !== M3.runId) return false;
  }
  updateHud();
  await resolveCascades(runId, initial);
  if (M3.runId !== runId) return false;
  renderBoard(); updateHud();
  // v9.6: 간식 매치-3 구출 스테이지 — 이동마다 용암 상승 + 구출 판정
  if (M3.rescue && W.m3RescueMove) { try { const lr = W.m3RescueMove(M3); if (lr && lr.lose) { await match3Lose(runId); return true; } } catch (e) {} }
  // 승리 / 패배 판정
  if (goalsDone() && (!M3.rescue || M3.rescue.freed >= M3.rescue.need)) { await match3Win(runId); return true; }
  if (M3.moves <= 0) { await match3Lose(runId); return true; }
  // 남은 수 체크 + 막힌 보드 섞기
  const mv = findAnyMove(cloneGrid(M3.grid)); M3._hintMove = mv;
  if (!mv) { shuffleBoard(); renderBoard(); updateHud(); fxBanner('셔플!', 'good'); floatCenter('이동할 수 있는 수가 없어 섞었어요!'); M3._hintMove = findAnyMove(cloneGrid(M3.grid)); await wait(260); if (M3.runId !== runId) return true; }
  M3.busy = false; M3.lastSwap = null; updateHud(); UI.arcade?.checkPendingPause?.();
  return true;
}
function floatCenter(text){
  const layer = $('#m3Float'); const board = $('#m3Board'); if (!layer || !board) return;
  const b = board.getBoundingClientRect(); const el = document.createElement('span'); el.className = 'm3-fl big'; el.textContent = text;
  el.style.left = (b.left + b.width / 2) + 'px'; el.style.top = (b.top + b.height * 0.42) + 'px'; layer.appendChild(el);
  setTimeout(() => { try { el.remove(); } catch (e) {} }, 900);
}
function shuffleBoard(){
  const cells = cloneGrid(M3.grid);
  for (let attempt = 0; attempt < 60; attempt++) {
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      swapCells(cells, i, j);
    }
    if (!findRuns(cells).length && findAnyMove(cells)) { M3.grid = cells; return; }
  }
  // 무작위 재배치가 실패하면 이동 가능한 시작 배치에 특수 속성을 보존한다.
  const board = D.match3Board(M3.stage);
  M3.grid = board.grid.map((t, i) => ({ t, sp: cells[i].sp }));
}
/* v50(#48746): 캔디크러쉬 사가 'Sugar Crush' — 클리어 시 남은 이동 수만큼 보드를 특수 간식으로 바꿔 연쇄 폭발 */
async function sugarCrush(runId){
  const moves = M3.moves; if (moves <= 0) return 0;
  const free = []; for (let i = 0; i < N * N; i++) if (M3.grid[i]) free.push(i);
  for (let k = 0; k < free.length; k++) { const j = k + Math.floor(Math.random() * (free.length - k)); const t = free[k]; free[k] = free[j]; free[j] = t; }
  const n = Math.min(moves, free.length, 9); if (!n) return 0;
  const kinds = ['row', 'col', 'bomb', 'rainbow']; const made = [];
  for (let k = 0; k < n; k++) { const c = M3.grid[free[k]]; if (!c) continue; c.sp = kinds[k % 4]; if (c.sp === 'rainbow') c.rainbowT = null; made.push(free[k]); M3.specialsMade++; }
  fxBanner('SUGAR CRUSH!', 'fever');
  try { Sfx().m3Special && Sfx().m3Special(); Sfx().m3Combo && Sfx().m3Combo(8); } catch (e) {}
  renderBoard({ born: made });
  await wait(220); if (M3.runId !== runId) return 0;
  const clearSet = new Set(made);
  for (const i of made) { const c = M3.grid[i]; if (!c) continue; if (c.sp === 'row') fxBeam(i, 'h', '#5fd0ff'); else if (c.sp === 'col') fxBeam(i, 'v', '#5fd0ff'); else if (c.sp === 'bomb') fxShock(i, '#ffb24a'); else if (c.sp === 'rainbow') { fxZap('#ff8ad0'); fxZap('#63d97a'); } }
  expandSpecials(clearSet);
  const arr = Array.from(clearSet).filter(i => M3.grid[i]); let gain = 0;
  for (const i of arr) { const c = M3.grid[i]; if (!c) continue; const gi = M3.goals.findIndex(g => g.t === c.t); if (gi >= 0) M3.goals[gi].got++; gain += 60; M3.cleared++; fxBurst(i, TART[c.t % TART.length].c); }
  M3.score += gain; M3.chain = Math.max(M3.chain, 1); M3.maxChain = Math.max(M3.maxChain, M3.chain);
  renderBoard({ pop: arr }); try { Sfx().m3Pop && Sfx().m3Pop(3, 6); } catch (e) {} updateHud();
  await wait(280); if (M3.runId !== runId) return 0;
  for (const i of arr) M3.grid[i] = null;
  renderBoard(); updateHud();
  return gain;
}
async function match3Win(runId){
  M3.busy = true; M3.over = true; M3.won = true;
  // v50(#48746): Sugar Crush — 남은 이동 수를 특수 블록으로 변환해 연쇄 보너스 폭발
  let scBonus = 0;
  if (M3.moves > 0) { try { scBonus = await sugarCrush(runId); } catch (e) {} if (M3.runId !== runId) return; if (scBonus > 0) { M3.moves = 0; floatCenter('슈가 크러시! +' + scBonus + '!'); await wait(300); if (M3.runId !== runId) return; } }
  // 남은 이동 보너스: 남은 수 × 90점 + 무지개 간식으로 마무리 폭발
  const bonus = M3.moves * 90; M3.score += bonus;
  if (M3.rescue) { const rb = 500 + M3.rescue.need * 250; M3.score += rb; floatCenter('구출 보너스 +' + rb + '!'); try { if (W.m3RescueWin) W.m3RescueWin(M3); } catch (e) {} }
  if (bonus > 0) floatCenter('남은 이동 보너스 +' + bonus + '!');
  updateHud();
  try { Sfx().m3Combo && Sfx().m3Combo(6); } catch (e) {}
  await wait(520); if (M3.runId !== runId) return;
  const st = M3.stageCfg;
  const stars = M3.score >= st.star3 ? 3 : M3.score >= st.star2 ? 2 : 1;
  const coins = Math.round(30 + M3.stage * 8 + stars * 10 + Math.min(60, Math.floor(M3.score / 400)));
  const res = D.arcadeResult('match3', { win: true, stage: M3.stage, stars, coins, xp: 18 + M3.stage * 3, score: M3.score, maxCombo: M3.maxChain });
  M3.result = res; W.arcade.lastResult = res;
  const board = $('#m3Board'); if (board) board.classList.add('win-pulse');
  try { Sfx().pdWin && Sfx().pdWin(); } catch (e) {}
  setTimeout(() => { if (M3.runId === runId && typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('match3', res); } catch (e) {} } }, 260);
}
async function match3Lose(runId){
  M3.busy = true; M3.over = true; M3.won = false;
  floatCenter(goalsRemain() <= 2 ? '한 끗 차이! 거의 다 됐어요!' : '이동을 모두 썼어요!');
  updateHud();
  try { Sfx().error && Sfx().error(); } catch (e) {}
  await wait(520); if (M3.runId !== runId) return;
  const res = D.arcadeResult('match3', { win: false, stage: M3.stage, stars: 0, coins: Math.round(8 + M3.stage * 2), xp: 8 + M3.stage, score: M3.score, maxCombo: M3.maxChain });
  if (goalsRemain() <= 2) res.bonus = '한 끗 차이! 다시 도전하면 충분해요';
  M3.result = res; W.arcade.lastResult = res;
  try { Sfx().defeat && Sfx().defeat(); } catch (e) {}
  setTimeout(() => { if (M3.runId === runId && typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('match3', res); } catch (e) {} } }, 220);
}

/* ---------------- 입력 (탭-탭 + 스와이프) ---------------- */
function onTap(idx){
  if (!M3.active || M3.over || M3.busy) return { ok: false };
  if (M3.sel == null) { M3.sel = idx; renderBoard(); try { Sfx().uiSelect && Sfx().uiSelect(); } catch (e) {} return { ok: true, sel: idx }; }
  if (M3.sel === idx) { M3.sel = null; renderBoard(); return { ok: true, sel: null }; }
  const a = M3.sel; const ar = (a / N) | 0, ac = a % N, br = (idx / N) | 0, bc = idx % N;
  if (Math.abs(ar - br) + Math.abs(ac - bc) === 1) { return trySwap(a, idx); }
  M3.sel = idx; renderBoard(); try { Sfx().uiSelect && Sfx().uiSelect(); } catch (e) {} return { ok: true, sel: idx };
}
UI.match3Tap = onTap;
W.match3Tap = onTap;
W.match3FindMove = function(){ return findAnyMove(cloneGrid(M3.grid)); };

W.updateMatch3 = function(dt){ if (!M3.active) return; M3.time += dt; if (M3.feverT > 0 && !M3.busy) { M3.feverT = Math.max(0, M3.feverT - dt); if (M3.feverT === 0) updateHud(); } };

W.match3Hud = function(){
  if (!M3.active && !M3.stageCfg) return null;
  return { stage: M3.stage, moves: M3.moves, score: M3.score, goals: M3.goals.map(g => ({ t: g.t, need: g.need, got: g.got })), over: M3.over, won: M3.won, busy: M3.busy, chain: M3.chain, combo: M3.combo, fever: Math.round(M3.fever || 0), feverT: +(M3.feverT || 0).toFixed(1) };
};
W.match3State = function(){
  return { active: M3.active, stage: M3.stage, lastStage: M3.stage, N: N, colors: M3.colors || 6, moves: M3.moves, score: M3.score, chain: M3.chain, combo: M3.combo, maxChain: M3.maxChain, cascades: M3.cascades,
    goals: (M3.goals || []).map(g => ({ t: g.t, need: g.need, got: g.got })), goalsDone: M3.goals ? goalsDone() : false, goalsRemain: M3.goals ? goalsRemain() : 0,
    over: !!M3.over, won: !!M3.won, busy: !!M3.busy, sel: M3.sel, cleared: M3.cleared || 0, specialsMade: M3.specialsMade || 0, fever: Math.round(M3.fever || 0), feverT: +(M3.feverT || 0).toFixed(1), feverCount: M3.feverCount || 0,
    grid: (M3.grid || []).map(c => c ? { t: c.t, sp: c.sp || 0 } : null), result: M3.result || null, time: +(M3.time || 0).toFixed(1),
    star2: M3.stageCfg ? M3.stageCfg.star2 : 0, star3: M3.stageCfg ? M3.stageCfg.star3 : 0, movesLeftWarn: M3.moves <= 3 };
};

/* ---------------- 초기 바인딩 ---------------- */
function bind(){
  const board = $('#m3Board');
  if (board && !board._m3Bound) {
    board._m3Bound = true; let downIdx = null, downT = 0, downX = 0, downY = 0, swiped = false;
    board.addEventListener('pointerdown', (e) => { const c = e.target.closest('.m3-cell'); if (!c) return; downIdx = +c.getAttribute('data-idx'); downT = performance.now(); downX = e.clientX; downY = e.clientY; swiped = false; });
    // v9.5 (#39927): 스와이프 교환 — 18px 이상 끌면 그 방향 이웃 칸과 즉시 애니메이션 교환 (무효면 탄성 되돌림)
    board.addEventListener('pointermove', (e) => {
      if (downIdx == null || swiped || M3.busy || M3.over) return;
      const dx = e.clientX - downX, dy = e.clientY - downY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
      const r = (downIdx / N) | 0, c = downIdx % N; let tr = r, tc = c;
      if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1; else tr += dy > 0 ? 1 : -1;
      if (tr < 0 || tr >= N || tc < 0 || tc >= N) return;
      swiped = true; const a = downIdx; downIdx = null; M3.sel = null; renderBoard(); trySwap(a, tr * N + tc);
    });
    board.addEventListener('pointerup', (e) => {
      if (swiped) { swiped = false; downIdx = null; return; }
      const c = e.target.closest('.m3-cell'); if (!c) return; const upIdx = +c.getAttribute('data-idx');
      if (downIdx == null) return;
      if (upIdx !== downIdx && performance.now() - downT < 420) {
        const dr = Math.abs(((downIdx / N) | 0) - ((upIdx / N) | 0)), dc = Math.abs((downIdx % N) - (upIdx % N));
        if (dr + dc === 1) { const a = M3.sel != null ? M3.sel : downIdx; M3.sel = null; downIdx = null; trySwap(a, upIdx); return; }
      }
      downIdx = null; onTap(upIdx);
    });
    board.addEventListener('pointercancel', () => { downIdx = null; swiped = false; });
  }
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t.closest) return;
    if (t.closest('#m3Exit')) { try { Sfx().click && Sfx().click(); } catch (er) {} if (UI.arcade && UI.arcade.exitGameToField) UI.arcade.exitGameToField(); return; }
  });
  if (board && !$('#m3HintBtn')) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'm3HintBtn'; btn.textContent = '힌트 보기';
    $('#match3Hud').appendChild(btn);
    board.addEventListener('click', e => {
      const cell = e.target.closest('.m3-cell');
      if (cell && e.detail === 0) onTap(Number(cell.dataset.idx));
    });
  }
  const hintBtn = $('#m3HintBtn');
  if (hintBtn && !hintBtn._m3Bound) {
    hintBtn._m3Bound = true;
    hintBtn.addEventListener('click', () => {
      if (!M3.active || M3.busy || M3.over) return;
      const pair = W.match3FindMove(); if (!pair) return;
      M3.sel = null; renderBoard();
      for (const i of pair) cellEl(i).classList.add('suggested');
      $('#m3Hint').textContent = '표시된 두 간식의 자리를 바꿔 보세요';
    });
  }
}

D.match3Bind = bind;
})(window.CPL);
