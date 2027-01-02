/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v182 병렬 3 — 실시간 초소형 진단 배지 (#72663 · #72701 <10fps 실기기 확정용)
   ────────────────────────────────────────────────────────────────────────────────────────────
   실기기 갤럭시에서 "10프레임도 안나오는. 끊어짐"을 눈으로 확정하기 위한 1줄(11px) 진단 칩:
     예) 58fps · 17ms · dc82 · tri39k · sm18 · dpr1.0 · t0
   · fps/ms = 실제 rAF 간격 250ms 창 평균 (게임 루프와 독립된 자체 rAF 1개 — 자체 오버헤드 0에 가깝게)
   · dc = renderer.info.render.calls (드로우콜) · tri = triangles · sm = 화면에 보이는 SkinnedMesh 수(부모 visible 체인 반영)
   · dpr = renderer.getPixelRatio() · t = 팡팡 러시! perfTier(0/1/2 자동 경량화 단계)
   · 우하단 구석(bottom: safe-area + 2px) · 11px · 반투명 · pointer-events: none(터치 통과) · blur 0 · text-stroke 0
   · 숨김 토글: 같은 자리 3탭(700ms 안에 3번) → 표시/숨김 (숨긴 뒤에도 같은 자리 3탭으로 복귀)
   · 저장/네트워크 호출 0 · DOM 없이도 로드 가능(단위 테스트) · setInterval/MutationObserver 0 · shadowBlur 0
   ──────────────────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (root, C) {
'use strict';

var VERSION = 182;
var HUD_ID = 'v182FpsHud';
var UPDATE_MS = 250;      /* 배지 갱신 주기(ms) — 이 사이엔 DOM 쓰기 0 */
var TAP_WINDOW_MS = 700;  /* 3탭 숨김 토글 창 */
var TAP_NEED = 3;

var started = false, rafId = 0;
var shown = true, el = null, lastRect = null;
var frames = 0, acc = 0, lastT = 0, msAvg = 16.7, fpsAvg = 60, lastText = '';
var taps = [];
var stats = { updates: 0, textWrites: 0, toggles: 0, samples: 0, lastMs: 0, lastFps: 0, lastDc: 0, lastTri: 0, lastSm: 0, lastDpr: 1, lastTier: 0, errors: 0 };

function nowMs(){ try { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); } catch (e) { return Date.now(); } }
function doc(){ try { return (typeof document !== 'undefined' && document) ? document : null; } catch (e) { return null; } }
function W(){ try { return (C && C.W) || null; } catch (e) { return null; } }

function resolveRenderer(){
  try { var w = W(); return (w && w.renderer) || null; } catch (e) { return null; }
}
/* v183 병렬 4: 2D 미니게임 목록 — 이 동안에는 본게임 renderer.info(직전 3D 프레임 잔존값)를 읽지 않고 dc0·tri0·sm0 으로 표시 */
var GAMES_2D = ['match3', 'tileking', 'suika', 'mole', 'petdoku', 'bungeo', 'blockblast', 'arrow', 'potionsort', 'helix', 'tidy'];
function arcadeGame(){ try { var w = W(); var A = w && w.arcade; return (A && A.active) ? String(A.active).toLowerCase() : ''; } catch (e) { return ''; } }
function is2DGame(){
  try {
    var g = arcadeGame(); if (g && GAMES_2D.indexOf(g) >= 0) return true;
    if (!g) { var am = C && C.ActiveMode; if (am && am.current) { var m = String(am.current() || '').toLowerCase(); if (GAMES_2D.indexOf(m) >= 0) return true; } }
    return false;
  } catch (e) { return false; }
}
function resolveScene(){
  try {
    if (is2DGame()) return null;   /* v183: 2D 게임에서는 본게임/아케이드 3D 씬을 세지 않는다(sm 0) */
    var w = W(); if (!w) return null;
    var A = w.arcade;
    if (A && A.active === 'aqua') return null;   /* v183: 아쿠아는 자체 렌더러 — 본게임 씬 스킨을 세지 않는다 */
    if (A && A.active === 'rush' && A.rush && A.rush.scene) return A.rush.scene;
    if (A && A.active === 'survival' && A.sv && A.sv.scene) return A.sv.scene;
    if (w.field && w.field.scene) return w.field.scene;
    if (w.title && w.title.scene) return w.title.scene;
    return null;
  } catch (e) { return null; }
}
/* 화면에 실제로 그려지는 SkinnedMesh 수 — 부모 체인 visible 이 하나라도 false 면 제외 */
function countSkinned(){
  var sc = resolveScene(); if (!sc) return 0;
  var n = 0;
  try {
    var walk = function (o) {
      if (!o || o.visible === false) return;
      if (o.isSkinnedMesh) n++;
      var ch = o.children; if (!ch) return;
      for (var i = 0; i < ch.length; i++) walk(ch[i]);
    };
    walk(sc);
  } catch (e) {}
  return n;
}
function perfTier(){
  try {
    var D = C;
    /* v183: 실제 perfTier 는 W.arcadeDebug(CPL.W.arcadeDebug)에 있다 — v182 는 CPL.arcadeDebug 만 읽어 항상 t0 이었다 */
    var ad = (D && D.arcadeDebug) || (D && D.W && D.W.arcadeDebug) || null;
    if (ad && ad.v182 && ad.v182.tier) return ad.v182.tier() | 0;
    var w = W(); var a2 = w && w.arcadeDebug;
    if (a2 && a2.v182 && a2.v182.tier) return a2.v182.tier() | 0;
  } catch (e) {}
  return 0;
}
/* v183: 오션 맛방! 은 자체 렌더러(V108.aqua3D.renderInfo)의 dc/tri/dpr 을 사용 — 본게임 renderer.info 잔존값 표시 0 */
function aquaRenderInfo(){
  try {
    var D = C; var V108 = D && D.V108; var A3 = V108 && V108.aqua3D;
    if (!A3) { var w = W(); var V106 = w && w.V106; A3 = V106 && V106.aqua3D; }
    if (A3 && A3.renderInfo) return A3.renderInfo;
  } catch (e) {}
  return null;
}
function buildText(){
  var dc = 0, tri = 0, dpr = 1;
  var game = arcadeGame();
  var twoD = is2DGame();
  try {
    var rr = resolveRenderer();
    if (rr) {
      if (rr.getPixelRatio) dpr = +rr.getPixelRatio() || 1;
      if (game === 'aqua') {
        var ari = aquaRenderInfo();
        if (ari) { dc = ari.calls | 0; tri = ari.tris | 0; if (ari.dpr) dpr = +ari.dpr || dpr; }   /* 자체 렌더러 실측 — 없으면 0 */
      } else if (!twoD && rr.info && rr.info.render) { dc = rr.info.render.calls | 0; tri = rr.info.render.triangles | 0; }
    }
  } catch (e) {}
  var sm = (twoD || game === 'aqua') ? 0 : countSkinned();
  var tier = perfTier();
  var fps = Math.round(fpsAvg), ms = Math.round(msAvg);
  var triTxt = tri >= 1000 ? Math.round(tri / 100) / 10 + 'k' : String(tri);
  stats.lastFps = fps; stats.lastMs = ms; stats.lastDc = dc; stats.lastTri = tri; stats.lastSm = sm; stats.lastDpr = dpr; stats.lastTier = tier;
  return fps + 'fps · ' + ms + 'ms · dc' + dc + ' · tri' + triTxt + ' · sm' + sm + ' · dpr' + dpr.toFixed(1) + ' · t' + tier;
}
function ensureEl(){
  if (el) return el;
  var d = doc(); if (!d || !d.body && !d.documentElement) return null;
  try {
    var e = d.getElementById(HUD_ID);
    if (!e) {
      e = d.createElement('div'); e.id = HUD_ID;
      e.setAttribute('aria-hidden', 'true');
      (d.body || d.documentElement).appendChild(e);
    }
    /* blur 0 · text-stroke 0 · pointer-events none · 11px 1줄 · 우하단 구석 */
    e.style.cssText = [
      'position:fixed', 'right:max(2px,env(safe-area-inset-right,0px))', 'bottom:max(2px,env(safe-area-inset-bottom,0px))',
      'z-index:2147483600', 'pointer-events:none', 'user-select:none', '-webkit-user-select:none',
      'font:600 11px/14px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace', 'font-variant-numeric:tabular-nums',
      'letter-spacing:0', 'white-space:nowrap', 'color:rgba(232,255,232,.92)', 'background:rgba(0,0,0,.42)',
      'border-radius:4px', 'padding:0 4px', 'height:14px', 'max-width:calc(100vw - 4px)', 'overflow:hidden',
      'text-shadow:none', '-webkit-text-stroke:0', 'filter:none', 'backdrop-filter:none', '-webkit-backdrop-filter:none',
      'box-shadow:none', 'contain:layout style paint', 'display:' + (shown ? 'block' : 'none')
    ].join(';') + ';';
    e.textContent = lastText || '--fps';
    el = e;
  } catch (er) { stats.errors++; el = null; }
  return el;
}
function updateBadge(force){
  ensureEl();
  var txt = buildText();
  if (force || txt !== lastText) {
    lastText = txt;
    if (el) { try { el.textContent = txt; stats.textWrites++; } catch (e) {} }
  }
  stats.updates++;
  try { if (el && el.getBoundingClientRect) lastRect = el.getBoundingClientRect(); } catch (e) {}
  return txt;
}
function toggle(){
  shown = !shown;
  ensureEl();
  if (el) { try { el.style.display = shown ? 'block' : 'none'; } catch (e) {} }
  stats.toggles++;
  return shown;
}
function onPointerDown(e){
  try {
    if (!e) return;
    var r = lastRect; if (!r && el && el.getBoundingClientRect) { r = lastRect = el.getBoundingClientRect(); }
    if (!r) return;
    var x = (e.clientX != null) ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : -1);
    var y = (e.clientY != null) ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : -1);
    if (x < r.left - 4 || x > r.right + 4 || y < r.top - 4 || y > r.bottom + 4) { taps.length = 0; return; }
    var t = nowMs();
    taps.push(t);
    while (taps.length && (t - taps[0]) > TAP_WINDOW_MS) taps.shift();
    if (taps.length >= TAP_NEED) { taps.length = 0; toggle(); }
  } catch (er) { stats.errors++; }
}
function sample(ts){
  var t = (typeof ts === 'number' && ts > 0) ? ts : nowMs();
  if (lastT) {
    var dt = t - lastT;
    if (dt > 0 && dt < 1000) { frames++; acc += dt; }
  }
  lastT = t;
  if (acc >= UPDATE_MS) {
    var ms = acc / frames;
    if (ms > 0) { msAvg = msAvg + (ms - msAvg) * 0.65; fpsAvg = 1000 / Math.max(0.001, msAvg); }
    frames = 0; acc = 0; stats.samples++;
    updateBadge(false);
  }
  return { ms: msAvg, fps: fpsAvg };
}
function tick(ts){
  rafId = 0;
  try { sample(ts); } catch (e) { stats.errors++; }
  if (started) { try { rafId = root.requestAnimationFrame(tick); } catch (e) { rafId = 0; } }
}
function start(){
  if (started) return true;
  started = true;
  try { installMobilePerfGuards(); } catch (e) {}
  ensureEl();
  try { if (root.addEventListener) root.addEventListener('pointerdown', onPointerDown, true); } catch (e) {}
  try {
    if (root.requestAnimationFrame) { lastT = 0; rafId = root.requestAnimationFrame(tick); }
  } catch (e) {}
  return true;
}
function stop(){
  started = false;
  try { if (rafId && root.cancelAnimationFrame) root.cancelAnimationFrame(rafId); } catch (e) {}
  rafId = 0; lastT = 0; frames = 0; acc = 0;
  try { if (root.removeEventListener) root.removeEventListener('pointerdown', onPointerDown, true); } catch (e) {}
}
function hide(){ if (shown) toggle(); return !shown; }
function show(){ if (!shown) toggle(); return shown; }

/* v182 실기기 <10fps 공통 가드:
   ① 모바일 DPR 1.0 고정 — 2D 미니게임 캔버스(V96.ctxOf: sweet/tile/suika/mole/petdoku) 의 DPR 2(백업스토어 4배 픽셀) → 1.0
   ② 아쿠아 3D(자체 렌더러) — W.__v182AquaDpr 플래그로 3D·2D 오버레이 DPR 1.0 고정 (기존 v179 계약은 플래그 없을 때 그대로) */
function isMobDevice(){
  try {
    var w = W(); if (w && w.isMobile) return true;
    if (root.matchMedia && root.matchMedia('(pointer: coarse)').matches) return true;
    var ua = (root.navigator && root.navigator.userAgent) || '';
    return /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  } catch (e) { return false; }
}
var guards = { mobile: false, aquaFlag: false, ctxWrapped: false };
function installMobilePerfGuards(){
  guards.mobile = isMobDevice();
  try { var w = W(); if (guards.mobile && w) { w.__v182AquaDpr = true; guards.aquaFlag = true; } } catch (e) {}
  try {
    var D = C; var V96 = D && D.V96;
    if (V96 && typeof V96.ctxOf === 'function' && !V96.__v182ctx) {
      var orig = V96.ctxOf;
      V96.ctxOf = function (cv, ww, hh, capDpr) {
        var c = capDpr;
        if (guards.mobile) c = 1; /* 모바일 2D 캔버스 DPR 1.0 — 논리 좌표(W×H)는 그대로, 백업스토어만 1/4 */
        return orig.call(V96, cv, ww, hh, c);
      };
      try { V96.__v182ctx = true; } catch (e) {}
      guards.ctxWrapped = true;
    }
  } catch (e) {}
  return { mobile: guards.mobile, aquaFlag: guards.aquaFlag, ctxWrapped: guards.ctxWrapped };
}

var API = {
  version: VERSION,
  id: HUD_ID,
  updateMs: UPDATE_MS,
  tapNeed: TAP_NEED,
  tapWindowMs: TAP_WINDOW_MS,
  start: start, stop: stop, toggle: toggle, hide: hide, show: show,
  visible: function () { return shown; },
  text: function () { return lastText || updateBadge(true); },
  refresh: function () { return updateBadge(true); },
  sample: sample,
  /* 테스트용 — 250ms 창을 강제로 닫고 즉시 갱신 */
  pushFrame: function (dtMs) { return sample(nowMs() + (+dtMs || 16.7)); },
  tapAt: function (x, y) { onPointerDown({ clientX: x, clientY: y }); return { shown: shown, taps: taps.length, toggles: stats.toggles }; },
  guards: function () { return { mobile: guards.mobile, aquaFlag: guards.aquaFlag, ctxWrapped: guards.ctxWrapped }; },
  installMobilePerfGuards: installMobilePerfGuards,
  state: function () {
    return { version: VERSION, started: started, shown: shown, hasEl: !!el, updateMs: UPDATE_MS, tapNeed: TAP_NEED, tapWindowMs: TAP_WINDOW_MS,
      lastText: lastText, msAvg: +msAvg.toFixed(2), fpsAvg: +fpsAvg.toFixed(1), stats: Object.assign({}, stats) };
  },
  _internals: { buildText: buildText, countSkinned: countSkinned, ensureEl: ensureEl, updateBadge: updateBadge, sample: sample, onPointerDown: onPointerDown, resolveScene: resolveScene, is2DGame: is2DGame, perfTier: perfTier }
};
C.FpsHud = API;
if (root) root.CPLFpsHud = API;

try {
  var d = doc();
  if (d && d.readyState === 'loading' && d.addEventListener) {
    d.addEventListener('DOMContentLoaded', function () { try { start(); } catch (e) {} });
  } else {
    start();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : this, (window.CPL = window.CPL || {}));
