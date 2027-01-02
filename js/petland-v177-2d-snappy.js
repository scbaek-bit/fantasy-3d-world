/* 🐾 팡팡 펫 월드 v177 병렬 2 — 「스위트 팡팡!」 · 「타일 트리오!」 즉각 반응(스냅) · 스케일업 · 시원한 타격감 (Royal Match / Tile Master 정석)
   ────────────────────────────────────────────────────────────────────────────────────────────────────────────
   ■ 왜 번들을 직접 고치지 않는가
     js/bundle-minigames-v92-151.js(match3) · js/bundle-v96-mega.js(tileking) 는 tests/v175-js-bundle.test.js 가
     번들 sha256·바이트·청크 sha256 을 원본 그대로 고정한다(무접촉 계약). 그래서 이 파일은 '런타임 후킹 전용 독립 모듈'이다.
   ■ 스위트 팡팡!(match3) — 실기기 44656 "반응이 왜이리 느려 맞추면 바로바로 반응해야지 / 시원한맛도 없고 / 스케일좀 키우고"
     ① setTimeout 스택 스코프 후킹: match3 클로저의 wait()/hitstop() 만 골라 대기 시간을 스냅 값으로 단축
        (MapM3Delay — 스왑 178→84ms · 무효 스왑 196→94ms · 팝 홀드 190→82ms · 빈 대기 40→0ms · 낙하 228~404→96~150ms · 연쇄 재체크 즉시)
     ② Element.prototype.animate 후킹: #m3Board .m3-tile 의 WAAPI(스왑 185→84 · 무효 205→94 · 생성 150→86 · 낙하 230~394→96~150ms)
        + .m3-wrap 쿼크(fxQuake 170/240→90/104ms)
     ③ 캡처 단계 입력 처리: 탭-탭·스와이프를 자체 처리하고 busy 중 입력은 '버퍼링'해 락이 풀리는 첫 프레임에 실행(연속 손놀림 씹힘 0)
     ④ MutationObserver: .m3-tile.pop 이 붙는 순간 기존 단일 캔버스 PFX(W.match3Debug.pfxEmit)로 별·스프링클 스파크를 추가 방출(블러 0 · 원호 0)
   ■ 타일 트리오!(tileking) — Tile Master급 즉각 반응
     ① D.V96.rt.G 실시간 상태 조정(독립 rAF 워치독): 비행 dur 0.155→0.095s(≤160ms) · 3매치 합체 연출 dur 0.44→0.24s ·
        빈칸 좌측 재정렬 스프링(trayShift/trayVel) 감쇠 가속 → 120ms 내 스냅 · trayPop 팝인 가속 · 콤보/도구 연출 dur 단축
     ② 새 콤보 합체·타일 탭 순간 DOM 스파크(.v177tk-fx, 원호 0 · transform/opacity 전용)로 탄성 팝 피드백
   ■ 스타일은 style-v177-2d-snappy.css (블러 0 · 텍스트 외곽선 0). 이 파일만으로도 동작하며 DOM 이 없으면 훅 설치만 건너뛴다.
   ■ 검증: tests/v177-2d-snappy.test.js (순수 Node · Playwright/Chromium/스크린샷 0) */
(function(){
'use strict';
var root = (typeof window !== 'undefined') ? window : null;
if (!root) return;
var D = root.CPL;
if (!D) return;
if (D.V177Snappy && D.V177Snappy.__installed) return;

var VERSION = 177;
var NAME = '2dSnappy';
var AV = '?v=184';
var doc = root.document || null;

/* ================================================================ 타이밍 상수 (전 → 후, ms) */
var M3T = {
  /* trySwap */
  swapMs: 178, swapNew: 84,        /* 스왑 대기: 178 → 84ms (목표 ≤95) */
  swapAnimMs: 185, swapAnimNew: 84,/* 스왑 슬라이드 WAAPI: 185 → 84ms */
  badMs: 196, badNew: 94,          /* 무효 스왑 되돌림: 196 → 94ms (목표 ≤110) */
  badAnimMs: 205, badAnimNew: 94,  /* 무효 스왑 슬라이드 WAAPI: 205 → 94ms */
  fusionStopMs: 28, fusionStopNew: 14, /* 특수 합체 히트스톱: 28 → 14ms */
  fusionMs: 95, fusionNew: 46,     /* 합체 정착 대기: 95 → 46ms */
  autoShuffleMs: 240,              /* 자동 섞기 대기: 240 → 낙하 매핑(≈111ms) */
  /* resolveCascades */
  popHoldMax: 190, popHoldNew: 82, /* 팝 홀드: 190-_hs → 82ms (팝 CSS 100ms 와 정합) */
  popCssMs: 100,                   /* .m3-tile.pop CSS 애니메이션: 190 → 100ms (목표 ≤110) */
  popBlastCssMs: 104,
  gapMs: 40, gapNew: 0,            /* 터짐→낙하 빈 대기: 40 → 0ms (즉시 낙하) */
  createsMs: 155, createsNew: 64,  /* 특수 생성 합체 대기: 155 → 64ms */
  createsAnimMs: 150, createsAnimNew: 86, /* 합체 빨려들기 WAAPI: 150 → 86ms */
  bornMs: 300, bornNew: 190,       /* 특수 생성 탄성 WAAPI: 300 → 190ms */
  fallMul: 0.42, fallMin: 96, fallMax: 150, /* 낙하 애니메이션: 230~394 → 96~150ms (목표 ≤150) */
  fallWaitOffset: 24,              /* fallWait(ms) = m3FallDur + 16 → 낙하 dur = fallWait + 24 */
  sugarA: 220, sugarANew: 120, sugarB: 280, sugarBNew: 160, winWait: 520, winWaitNew: 280,
  /* fxQuake (.m3-wrap WAAPI) */
  quakeSmMs: 170, quakeSmNew: 90, quakeMdMs: 240, quakeMdNew: 104,
  /* 보드/아이콘 스케일 (CSS 와 1:1 · 테스트 단언용) */
  iconScale: 1.19, spIconScale: 1.18, boardPadPx: 4, boardGapPx: 2, boardSideVw: 95, boardMaxPx: 410
};

var TKT = {
  flyDurOrig: 0.155, flyDur: 0.095,     /* 타일 비행: 0.155 → 0.095s (≤160ms · 3매치 착지·터짐 ≤100ms) */
  matchFxDurOrig: 0.44, matchFxDur: 0.24, /* 3매치 합체 연출: 0.44 → 0.24s */
  comboFxDurOrig: 0.95, comboFxDur: 0.55,
  shimmerDurOrig: 0.72, shimmerDur: 0.45,
  reorderHalf: 0.5, reorderSnap: 0.5,   /* trayShift 스프링 감쇠 가속 → 빈칸 좌측 정렬 ≤120ms */
  reorderTargetMs: 120,
  trayPopExtra: 0.14,                   /* trayPop 팝인 감속 가속 (1/7s → ~67ms) */
  toolFxMul: 0.72
};

/* ================================================================ 순수 매핑 함수 (테스트에서 직접 호출) */
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

/* 낙하 애니메이션 길이 매핑: 원본 dur → 96~150ms */
function mapM3FallDur(dur){
  return clamp(Math.round(dur * M3T.fallMul), M3T.fallMin, M3T.fallMax);
}

/* wait(ms) / hitstop(ms) 대기값 매핑 (전 → 후) */
function mapM3Delay(ms){
  if (typeof ms !== 'number' || !(ms > 0)) return ms;
  var r = Math.round(ms);
  if (r === M3T.swapMs) return M3T.swapNew;            /* 178 → 84 */
  if (r === M3T.badMs) return M3T.badNew;              /* 196 → 94 */
  if (r === M3T.createsMs) return M3T.createsNew;      /* 155 → 64 */
  if (r === M3T.fusionMs) return M3T.fusionNew;        /* 95 → 46 */
  if (r === M3T.gapMs) return M3T.gapNew;              /* 40 → 0 */
  if (r === M3T.fusionStopMs) return M3T.fusionStopNew;/* 히트스톱 28 → 14 */
  if (r === M3T.sugarA) return M3T.sugarANew;
  if (r === M3T.sugarB) return M3T.sugarBNew;
  if (r === M3T.winWait) return M3T.winWaitNew;
  /* 팝 홀드(190 - _hsMs = 150~190) → 82ms */
  if (r >= 150 && r <= 190) return M3T.popHoldNew;
  /* 낙하 대기(fallWait = m3FallDur + 16 = 228~404, maxFall 0 → 246 · 자동 섞기 240 포함) → 낙하 dur 매핑 */
  if (r >= 206 && r <= 410) return mapM3FallDur(r + M3T.fallWaitOffset);
  return ms;
}

/* #m3Board .m3-tile WAAPI duration 매핑 */
function mapM3AnimDur(dur){
  if (typeof dur !== 'number' || !(dur > 0)) return dur;
  if (dur === M3T.swapAnimMs) return M3T.swapAnimNew;     /* 185 → 84 */
  if (dur === M3T.badAnimMs) return M3T.badAnimNew;       /* 205 → 94 */
  if (dur === M3T.bornMs) return M3T.bornNew;             /* 300 → 190 */
  if (dur === M3T.createsAnimMs) return M3T.createsAnimNew; /* 150 → 86 */
  if (dur >= M3T.createsAnimMs + 1 && dur <= 410) return mapM3FallDur(dur); /* 230~394 → 96~150 */
  return dur;
}

/* .m3-wrap 쿼크 WAAPI 매핑 (fxQuake) */
function mapQuakeDur(dur){
  if (dur === M3T.quakeSmMs) return M3T.quakeSmNew; /* 170 → 90 */
  if (dur === M3T.quakeMdMs) return M3T.quakeMdNew; /* 240 → 104 */
  return dur;
}

/* setTimeout 스택 판별 — match3 클로저의 wait()/hitstop() 호출만 통과 */
function isM3WaitStack(stack){
  var s = String(stack || '');
  if (!/bundle-minigames/.test(s)) return false;
  return /(at\s+wait\s*\(|\bwait\s*\(.*bundle-minigames)/.test(s) || /\bat\s+hitstop\b/.test(s) || /trySwap|resolveCascades|sugarCrush|match3Win|match3Lose/.test(s) || /\bwait\b/.test(s);
}

/* ================================================================ 상태 */
var inst = {
  __installed: false, version: VERSION, name: NAME, av: AV,
  M3T: M3T, TKT: TKT,
  mapM3Delay: mapM3Delay, mapM3AnimDur: mapM3AnimDur, mapM3FallDur: mapM3FallDur, mapQuakeDur: mapQuakeDur, isM3WaitStack: isM3WaitStack,
  stats: {
    m3WaitShortened: 0, m3AnimShortened: 0, m3QuakeShortened: 0,
    m3Taps: 0, m3Swaps: 0, m3Buffered: 0, m3BufferedRun: 0, m3TapSwaps: 0,
    m3PopObserved: 0, m3SparksAdded: 0, m3SparksSkipped: 0
  },
  tkStats: {
    flyShort: 0, fxShort: 0, reorderN: 0, reorderLastMs: 0, reorderT0: 0, reorderMaxMs: 0,
    tapPops: 0, matchPops: 0, frames: 0, _lastComboFx: null, _lastTok: 0
  }
};

function m3Obj(){ try { return (D.W && D.W.arcade && D.W.arcade.m3) || null; } catch (e) { return null; } }
function m3Active(){ var m = m3Obj(); return !!(m && m.active); }
function m3Dbg(){ try { return D.W && D.W.match3Debug; } catch (e) { return null; } }
function nowMs(){ try { return (root.performance && root.performance.now) ? root.performance.now() : Date.now(); } catch (e) { return Date.now(); } }
function tkActiveG(){
  try {
    var V = D.V96; var rt = V && V.rt; if (!rt || rt.active !== 'tileking') return null;
    var G = rt.G; if (!G || G.id !== 'tileking' || !G.active) return null;
    return G;
  } catch (e) { return null; }
}

/* ================================================================ 스위트 팡팡! — 대기/애니메이션 타임 스냅 */
var origST = root.setTimeout;
function installMatch3Timers(){
  if (typeof origST !== 'function' || origST._v177) return;
  var wrapped = function(fn, ms){
    try {
      if (typeof ms === 'number' && ms > 0) {
        var m = m3Obj();
        if (m && m.active) {
          var st = new Error().stack;
          if (isM3WaitStack(st)) {
            /* 히트스톱(hitstop)은 별도 매핑 — 28 → 14ms 만, 나머지(14~40)는 그대로(탁 멈춤 유지) */
            var d = /\bat\s+hitstop\b/.test(String(st)) ? (Math.round(ms) === M3T.fusionStopMs ? M3T.fusionStopNew : ms) : mapM3Delay(ms);
            if (d !== ms && d >= 0) { inst.stats.m3WaitShortened++; ms = d; }
          }
        }
      }
    } catch (e) {}
    return origST.call(root, fn, ms);
  };
  wrapped._v177 = true;
  try { root.setTimeout = wrapped; } catch (e) {}
}

/* WAAPI — .m3-tile(보드 안) · .m3-wrap(쿼크) 만 스코프 */
function installAnimateHook(){
  try {
    var EP = root.Element && root.Element.prototype;
    if (!EP || typeof EP.animate !== 'function' || EP.animate._v177) return;
    var orig = EP.animate;
    var wrapped = function(kf, opts){
      try {
        if (opts && typeof opts === 'object' && typeof opts.duration === 'number' && this && this.classList) {
          var nd = null, el = this;
          if (el.classList.contains('m3-tile') && el.closest && el.closest('#m3Board')) nd = mapM3AnimDur(opts.duration);
          else if (el.classList.contains('m3-wrap') && el.closest && el.closest('#match3Hud')) nd = mapQuakeDur(opts.duration);
          if (nd != null && nd !== opts.duration) {
            var o2 = {}, k; for (k in opts) { if (Object.prototype.hasOwnProperty.call(opts, k)) o2[k] = opts[k]; }
            o2.duration = nd; opts = o2;
            inst.stats.m3AnimShortened++;
            if (el.classList.contains('m3-wrap')) inst.stats.m3QuakeShortened++;
          }
        }
      } catch (e) {}
      return orig.call(this, kf, opts);
    };
    wrapped._v177 = true;
    EP.animate = wrapped;
  } catch (e) {}
}

/* ================================================================ 스위트 팡팡! — 캡처 입력 + busy 버퍼링 */
var queue = { tap: null, swap: null }, qTimer = 0, qBusyFlush = false;

function m3N(){
  try {
    var b = doc && doc.getElementById('m3Board');
    var n = b && +b.getAttribute('data-n');
    if (n >= 4 && n <= 12) return n;
  } catch (e) {}
  var m = m3Obj(); if (m && m.grid && m.grid.length) return Math.round(Math.sqrt(m.grid.length)) || 6;
  return 6;
}
function m3Render(){ var d = m3Dbg(); if (d && d.render) { try { d.render(); } catch (e) {} } }
function m3ClearHint(){ var d = m3Dbg(); if (d && d.clearAutoHint) { try { d.clearAutoHint(); } catch (e) {} } }
function m3SelectSfx(){ try { var A = root.GameAudio; if (A && A.uiSelect) A.uiSelect(); } catch (e) {} }

function queuePend(){ return queue.swap != null || queue.tap != null; }
function clearQueue(){ queue.tap = null; queue.swap = null; }
function armQueue(){
  if (qTimer || !queuePend()) return;
  qTimer = root.setInterval(function(){
    if (!queuePend()) { try { root.clearInterval(qTimer); } catch (e) {} qTimer = 0; return; }
    flushQueue();
  }, 24);
}
function flushQueue(){
  if (qBusyFlush) return;
  var m = m3Obj(); if (!m) return;
  if (!m.active || m.over) { clearQueue(); return; }
  if (m.busy) return;
  qBusyFlush = true;
  try {
    if (queue.swap != null) {
      var pr = queue.swap; queue.swap = null; queue.tap = null;
      inst.stats.m3BufferedRun++;
      doSwap(pr[0], pr[1]);
    } else if (queue.tap != null) {
      var idx = queue.tap; queue.tap = null;
      inst.stats.m3BufferedRun++;
      m3TapNow(idx);
    }
  } catch (e) {}
  qBusyFlush = false;
}

function doSwap(a, b){
  var m = m3Obj(); if (!m || !m.active || m.over) return null;
  m.sel = null;
  var dbg = m3Dbg(); if (!dbg || !dbg.swapPair) return null;
  m._idleT = 0; m3ClearHint();
  inst.stats.m3Swaps++;
  var p = dbg.swapPair(a, b);
  if (p && typeof p.then === 'function') {
    var done = function(){ try { flushQueue(); } catch (e) {} };
    p.then(done, done);
  }
  return p;
}
function requestSwap(a, b){
  var m = m3Obj(); if (!m) return null;
  if (m.busy) { queue.swap = [a, b]; queue.tap = null; inst.stats.m3Buffered++; armQueue(); return null; }
  return doSwap(a, b);
}

function m3TapDeliver(idx, fromBuf){
  var m = m3Obj(); if (!m) return { ok: false };
  if (!m.active || m.over) return { ok: false };
  if (m.busy) {
    if (!fromBuf) { queue.tap = idx; queue.swap = null; inst.stats.m3Buffered++; armQueue(); }
    return { ok: true, buffered: true, sel: m.sel };
  }
  return m3TapNow(idx);
}
function m3TapNow(idx){
  var m = m3Obj(); if (!m) return { ok: false };
  if (!m.active || m.over) return { ok: false };
  if (m.busy) { queue.tap = idx; inst.stats.m3Buffered++; armQueue(); return { ok: true, buffered: true }; }
  inst.stats.m3Taps++;
  m._idleT = 0; m3ClearHint();
  if (m.sel == null) { m.sel = idx; m3Render(); m3SelectSfx(); return { ok: true, sel: idx }; }
  if (m.sel === idx) { m.sel = null; m3Render(); return { ok: true, sel: null }; }
  var N = m3N();
  var a = m.sel, ar = (a / N) | 0, ac = a % N, br = (idx / N) | 0, bc = idx % N;
  if (Math.abs(ar - br) + Math.abs(ac - bc) === 1) {
    m.sel = null; m3Render();
    inst.stats.m3TapSwaps++;
    var pr = requestSwap(a, idx); /* busy 면 큐에 쌓여 락 해제 첫 프레임에 실행 */
    return { ok: true, swap: true, promise: pr };
  }
  m.sel = idx; m3Render(); m3SelectSfx();
  return { ok: true, sel: idx };
}

var m3Drag = null; /* { idx, r, c, x, y, t } */

function cellOf(target){
  try { return (target && target.closest) ? target.closest('#m3Board .m3-cell') : null; } catch (e) { return null; }
}
function cellAtPoint(x, y){
  try { if (doc && doc.elementFromPoint && typeof x === 'number' && typeof y === 'number') { var el = doc.elementFromPoint(x, y); var c = cellOf(el); if (c) return c; } } catch (e) {}
  return null;
}
function m3OnDown(e){
  if (!m3Active()) return;
  var cell = cellOf(e.target); if (!cell) return;
  var m = m3Obj(); try { if (m._helpT) { var d = m3Dbg(); if (d && d.helpClose) d.helpClose(); } } catch (er) {}
  try { e.stopPropagation(); } catch (er) {}
  var idx = +cell.getAttribute('data-idx');
  if (!(idx >= 0)) return;
  m3Drag = { idx: idx, r: +cell.getAttribute('data-r'), c: +cell.getAttribute('data-c'), x: e.clientX, y: e.clientY, t: nowMs() };
  try { m._idleT = 0; } catch (er) {}
  m3ClearHint();
}
function m3OnMove(e){
  if (!m3Drag || !m3Active()) return;
  try { e.stopPropagation(); } catch (er) {}
  var m = m3Obj(); if (!m || m.busy || m.over) return;
  var dx = e.clientX - m3Drag.x, dy = e.clientY - m3Drag.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
  var N = m3N(); var tr = m3Drag.r, tc = m3Drag.c;
  if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1; else tr += dy > 0 ? 1 : -1;
  if (tr < 0 || tr >= N || tc < 0 || tc >= N) return;
  var a = m3Drag.idx; m3Drag = null; m.sel = null; m3Render();
  requestSwap(a, tr * N + tc);
}
function m3OnUp(e){
  if (!m3Drag || !m3Active()) { m3Drag = null; return; }
  try { e.stopPropagation(); } catch (er) {}
  var m = m3Obj(); if (!m) { m3Drag = null; return; }
  var d = m3Drag; m3Drag = null;
  var cell = cellAtPoint(e.clientX, e.clientY) || cellOf(e.target);
  var upIdx = cell ? +cell.getAttribute('data-idx') : -1;
  if (upIdx < 0) return; /* 보드 밖에서 손 뗌 = 취소 */
  var N = m3N();
  if (upIdx !== d.idx && (nowMs() - d.t) < 420) {
    var dr = Math.abs(((d.idx / N) | 0) - ((upIdx / N) | 0)), dc = Math.abs((d.idx % N) - (upIdx % N));
    if (dr + dc === 1) {
      var a = m.sel != null ? m.sel : d.idx; m.sel = null; m3Render();
      requestSwap(a, upIdx);
      return;
    }
  }
  m3TapDeliver(upIdx, false);
}
function m3OnCancel(){
  m3Drag = null;
}

function installMatch3Input(){
  if (!doc || !doc.addEventListener) return;
  try {
    doc.addEventListener('pointerdown', m3OnDown, true);
    doc.addEventListener('pointermove', m3OnMove, true);
    doc.addEventListener('pointerup', m3OnUp, true);
    doc.addEventListener('pointercancel', m3OnCancel, true);
  } catch (e) {}
  try {
    var W = D.W;
    if (W) {
      W.match3Tap = function(idx){ return m3TapDeliver(idx, false); };
      if (D.UI) D.UI.match3Tap = W.match3Tap;
    }
  } catch (e) {}
}

/* ================================================================ 스위트 팡팡! — 매치 팝 추가 스파크 (단일 캔버스 PFX 재사용 · 원호 0) */
var M3_SPARK_COL = ['#FFD27A', '#FF8FAE', '#FFC46B', '#B9A6FF', '#7FD8FF', '#8FE89A'];
var m3Obs = null;
function tileTypeColor(tile){
  try {
    var cls = tile.className || ''; var m = /\bt([0-5])\b/.exec(cls);
    if (m) return M3_SPARK_COL[+m[1] % M3_SPARK_COL.length];
  } catch (e) {}
  return '#FFE27A';
}
function m3AddPopSparks(tile, isBlast){
  var dbg = m3Dbg(); if (!dbg || !dbg.pfxEmit) return 0;
  try {
    if (dbg.pfxParts && dbg.pfxParts().length > 360) { inst.stats.m3SparksSkipped++; return 0; }
    var cell = tile.closest ? tile.closest('.m3-cell') : null; if (!cell) return 0;
    var wrap = doc.querySelector('.m3-wrap'); if (!wrap) return 0;
    var cr = cell.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    if (!(cr.width > 4) || !(wr.width > 4)) return 0;
    var px = cr.left - wr.left + cr.width / 2, py = cr.top - wr.top + cr.height / 2, sz = cr.width;
    var col = tileTypeColor(tile);
    var chain = 0; try { var m = m3Obj(); chain = (m && m.chain) || 0; } catch (e) {}
    var nStar = isBlast ? 5 : (chain >= 2 ? 4 : 3);
    inst.stats.m3PopObserved++;
    var ok1 = dbg.pfxEmit('star', px, py, col, nStar, isBlast ? 1.55 : 1.3, sz * 1.08, null, null);
    var ok2 = dbg.pfxEmit('sprinkle', px, py, col, isBlast ? 4 : 2, isBlast ? 1.6 : 1.28, sz * 1.05, null, M3_SPARK_COL);
    if (ok1 || ok2) { inst.stats.m3SparksAdded += (ok1 ? nStar : 0) + (ok2 ? (isBlast ? 4 : 2) : 0); return 1; }
  } catch (e) {}
  return 0;
}
function onM3Mutations(muts){
  try {
    for (var i = 0; i < muts.length; i++) {
      var t = muts[i].target; if (!t || !t.classList || !t.classList.contains('m3-tile')) continue;
      if (t._v177Spark) continue;
      if (!t.classList.contains('pop') && !t.classList.contains('blast')) continue;
      t._v177Spark = 1;
      m3AddPopSparks(t, t.classList.contains('blast'));
    }
  } catch (e) {}
}
function ensureM3Observer(){
  if (!doc || typeof root.MutationObserver !== 'function') return;
  try {
    var board = doc.getElementById('m3Board'); if (!board || board._v177Obs) return;
    board._v177Obs = true;
    m3Obs = new root.MutationObserver(onM3Mutations);
    m3Obs.observe(board, { subtree: true, attributes: true, attributeFilter: ['class'] });
    inst._m3Obs = m3Obs;
  } catch (e) {}
}

/* ================================================================ 타일 트리오! — rAF 워치독 (G 실시간 상태 조정 + DOM 탄성 팝) */
function tkDomBurst(G, kind, src){
  try {
    if (!doc || !G) return;
    var rootEl = G.root || doc.getElementById('tileHud'); if (!rootEl) return;
    var host = rootEl.querySelector('.v177tk-fx');
    if (!host) { host = doc.createElement('div'); host.className = 'v177tk-fx'; host.setAttribute('aria-hidden', 'true'); rootEl.appendChild(host); }
    var cr = G.cv && G.cv.getBoundingClientRect ? G.cv.getBoundingClientRect() : null; if (!cr || cr.width < 20) return;
    var hr = host.getBoundingClientRect(); if (hr.width < 10) return;
    var cvx = cr.width / 420, cvy = cr.height / (G.H || 788);
    var x, y, n;
    if (kind === 'tap') {
      if (src.x0 == null || src.y0 == null) return;
      x = cr.left - hr.left + src.x0 * cvx; y = cr.top - hr.top + src.y0 * cvy; n = 4;
      inst.tkStats.tapPops = (inst.tkStats.tapPops || 0) + 1;
    } else {
      var g = G._geom; var lx = g ? (g.tx + g.Kt * 219) : 219, ly = g ? (g.ty + g.Kt * 474) : 474;
      x = cr.left - hr.left + lx * cvx; y = cr.top - hr.top + ly * cvy;
      n = Math.min(6, 3 + ((src && src.n) || 1));
      inst.tkStats.matchPops = (inst.tkStats.matchPops || 0) + 1;
    }
    for (var i = 0; i < n; i++) {
      var el = doc.createElement('i');
      el.className = 'v177tk-sp ' + (kind === 'match' ? 'match' : 'tap');
      el.style.left = x.toFixed(1) + 'px'; el.style.top = y.toFixed(1) + 'px';
      var ang = (Math.PI * 2 * i / n) + Math.random() * 0.6;
      var dist = (kind === 'match' ? 24 : 14) + Math.random() * 12;
      el.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      el.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'px');
      el.style.setProperty('--rot', (Math.random() * 160 - 80).toFixed(0) + 'deg');
      host.appendChild(el);
      (function(node){ origST.call(root, function(){ try { node.remove(); } catch (er) {} }, 340); })(el);
    }
    if (host.childNodes && host.childNodes.length > 36) { for (var k = 0; k < 12 && host.firstChild; k++) { try { host.removeChild(host.firstChild); } catch (er) {} } }
  } catch (e) {}
}

function tkFrame(G, now){
  if (!G) return;
  var st = inst.tkStats; st.frames++;
  var i;
  /* ① 클릭 → 슬롯 비행: 0.155 → 0.095s */
  if (G.fly && G.fly.length) {
    for (i = 0; i < G.fly.length; i++) {
      var f = G.fly[i]; if (!f || f._v177) continue;
      if ((f.dur || TKT.flyDurOrig) > TKT.flyDur) { f.dur = TKT.flyDur; }
      f._v177 = 1; st.flyShort++;
    }
    var lf = G.fly[G.fly.length - 1];
    if (lf && lf.tok !== st._lastTok) { st._lastTok = lf.tok; tkDomBurst(G, 'tap', lf); }
  }
  /* ② 합체·콤보·도구 연출 dur 스냅 */
  function clampFx(fx, dur){ if (fx && !fx._v177 && (fx.dur || 0) > dur) { fx.dur = dur; fx._v177 = 1; st.fxShort++; } }
  clampFx(G.trayMatchFx, TKT.matchFxDur);
  clampFx(G.comboFx, TKT.comboFxDur);
  clampFx(G.trayShimmerFx, TKT.shimmerDur);
  if (G.toolSlotFx && !G.toolSlotFx._v177) { G.toolSlotFx.dur = Math.max(0.16, (G.toolSlotFx.dur || 0.42) * TKT.toolFxMul); G.toolSlotFx._v177 = 1; st.fxShort++; }
  if (G.undoFly && !G.undoFly._v177) { G.undoFly.dur = (G.undoFly.dur || 0.34) * TKT.toolFxMul; G.undoFly._v177 = 1; st.fxShort++; }
  if (G.shuffleFx && !G.shuffleFx._v177) { G.shuffleFx.dur = (G.shuffleFx.dur || 0.36) * TKT.toolFxMul; G.shuffleFx._v177 = 1; st.fxShort++; }
  /* ③ trayPop 팝인 가속 */
  if (G.trayPop) for (i = 0; i < G.trayPop.length; i++) { if (G.trayPop[i] > 0) G.trayPop[i] = Math.max(0, G.trayPop[i] - TKT.trayPopExtra); }
  /* ④ 빈칸 즉시 좌측 정렬 — trayShift 스프링 감쇠 가속(≤120ms 스냅) */
  var sh = G.trayShift, vl = G.trayVel;
  if (sh && sh.length) {
    var any = false;
    for (i = 0; i < sh.length; i++) {
      var s = sh[i] || 0, v = (vl && vl[i]) || 0;
      if (Math.abs(s) < 0.05 && Math.abs(v) < 0.6) { sh[i] = 0; if (vl) vl[i] = 0; continue; }
      s *= TKT.reorderHalf; v *= TKT.reorderHalf;
      if (Math.abs(s) < TKT.reorderSnap && Math.abs(v) < 8) { s = 0; v = 0; }
      sh[i] = s; if (vl) vl[i] = v;
      if (s !== 0 || v !== 0) any = true;
    }
    if (any) { if (!st.reorderT0) st.reorderT0 = now || nowMs(); }
    else if (st.reorderT0) {
      var ms = Math.max(0, Math.round((now || nowMs()) - st.reorderT0));
      st.reorderLastMs = ms; if (ms > st.reorderMaxMs) st.reorderMaxMs = ms;
      st.reorderT0 = 0; st.reorderN++;
    }
  }
  /* ⑤ 새 합체 = DOM 탄성 스파크 */
  if (G.comboFx && G.comboFx !== st._lastComboFx) { st._lastComboFx = G.comboFx; tkDomBurst(G, 'match', G.comboFx); }
}

var rafId = 0, loopScheduled = false;
function loopFn(){
  rafId = 0;
  var a = m3Active(), tkG = tkActiveG();
  try { if (a) ensureM3Observer(); } catch (e) {}
  try { if (tkG) tkFrame(tkG, nowMs()); } catch (e) {}
  try { if (queuePend()) flushQueue(); } catch (e) {}
  if (a || tkG || queuePend()) scheduleLoop(); else loopScheduled = false;
}
function scheduleLoop(){
  if (rafId) return;
  loopScheduled = true;
  try {
    if (typeof root.requestAnimationFrame === 'function') rafId = root.requestAnimationFrame(loopFn);
    else rafId = origST.call(root, loopFn, 16);
  } catch (e) { rafId = 0; }
}
function kick(){
  if (!loopScheduled || !rafId) scheduleLoop();
}

/* ================================================================ 설치 */
function install(){
  if (inst.__installed) return inst;
  try {
    if (root.document && root.document.documentElement && root.document.documentElement.classList) root.document.documentElement.classList.add('v177sn');
  } catch (e) {}
  installMatch3Timers();
  installAnimateHook();
  if (doc && doc.addEventListener) {
    installMatch3Input();
    /* 시작 훅 — 게임 시작 순간 워치독 가동 */
    try {
      var W = D.W || (D.W = {});
      if (typeof W.startMatch3 === 'function' && !W.startMatch3._v177) {
        var oSM3 = W.startMatch3;
        var wSM3 = function(){ var r = oSM3.apply(this, arguments); try { ensureM3Observer(); } catch (e) {} kick(); return r; };
        wSM3._v177 = true; W.startMatch3 = wSM3;
      }
      if (typeof W.startV96_tileking === 'function' && !W.startV96_tileking._v177) {
        var oTK = W.startV96_tileking;
        var wTK = function(){ var r = oTK.apply(this, arguments); try { inst.tkStats._lastComboFx = null; inst.tkStats._lastTok = 0; } catch (e) {} kick(); return r; };
        wTK._v177 = true; W.startV96_tileking = wTK;
      }
    } catch (e) {}
    kick();
    /* 시작 훅을 놓친 경우를 위한 저빈도 가드(500ms) — 활성 미니게임이 보이면 워치독만 재가동 */
    try {
      var gi = root.setInterval(function(){
        if (loopScheduled) return;
        try { if (m3Active() || tkActiveG() || queuePend()) kick(); } catch (e) {}
      }, 500);
      inst._guardTimer = gi;
    } catch (e) {}
  }
  inst.__installed = true;
  return inst;
}
inst.install = install;
inst.tkFrame = tkFrame;
inst.tkDomBurst = tkDomBurst;
inst.m3TapDeliver = m3TapDeliver;
inst.m3TapNow = m3TapNow;
inst.requestSwap = requestSwap;
inst.flushQueue = flushQueue;
inst.queueState = function(){ return { tap: queue.tap, swap: queue.swap && queue.swap.slice() }; };
inst.kick = kick;
inst.ensureM3Observer = ensureM3Observer;
inst._onM3Mutations = onM3Mutations;

D.V177Snappy = inst;
try { root.V177Snappy = inst; } catch (e) {}
install();
})();
