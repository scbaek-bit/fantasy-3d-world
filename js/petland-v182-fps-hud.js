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
   ────────────────────────────────────────────────────────────────────────────────────────────
   v183 병렬 1 (실기기 44717 5fps · 44722 들판 23fps 대응):
   · 배지가 '지금 활성 렌더러'를 읽는다 — 오션 먹방! 은 아쿠아 자체 렌더러(V106.aqua3D.renderer)+아쿠아 씬,
     팡팡 러시!·몬스터 웨이브! 는 W.renderer+각 씬, 스위트 팡팡!·타일 트리오! 등 2D 게임은 fps · ms · dpr · t 만.
     (v182 는 늘 W.renderer + field.scene 을 읽어, 아쿠아 중에도 '들판 마지막 프레임' dc812/tri538k/sm165 를 표시했다)
   · t = perfTier — W.arcadeDebug.v182 가 있는 곳(CPL.W.arcadeDebug)을 읽는다. v182 는 CPL.arcadeDebug 를 읽어
     실기기에서 늘 t0 이었다. 오션 먹방! 은 아쿠아 자체 tier183(aqua3D.tier183)을 표시.
   · 모바일 본게임(mode field/title/2D 미니게임) DPR 안전 캡: t0 ≤1.5 · t1 ≤1.25 · t2 ≤1.0 (실기기 dpr2.3 → 1.5)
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
var stats = { updates: 0, textWrites: 0, toggles: 0, samples: 0, lastMs: 0, lastFps: 0, lastDc: 0, lastTri: 0, lastSm: 0, lastDpr: 1, lastTier: 0, lastGame: null, errors: 0 };
/* v185: 모바일 DPR 안전 캡 — 사용자 화질 등급(W.qualityMode)을 존중한다.
   · 절약(low) 1.0 고정 · 자동/보통(auto·mid) 상한 1.5, 35fps 미만 지속 저프레임에서만 1.25 강등(1.0 바닥 추락 0)
   · 높음(high) min(devicePixelRatio, 2.0), 저프레임 시 1.5 — #73365 "그래픽 높음인데 왜 낮음으로 보이지" 해소 */
var V185_DPR_STD = [1.5, 1.25];
var V185_DPR_HIGH = [2.0, 1.5];
var V185_DPR_LOW = 1.0;
var V185_SLOW_FPS = 35;
var dprGuard = { cap: 0, applied: 0, hits: 0, games: 0 };
function gfxProfile(){
  try {
    var w = W(); var m = w && w.qualityMode;
    if (m === 'high') return 'high';
    if (m === 'low' || m === 'ultra') return 'low';
    if (m === 'auto' || m === 'mid') return 'std';
    if (w && (w.quality === 'low' || w.quality === 'ultra')) return 'low';
  } catch (e) {}
  return 'std';
}
function isSlowFps(){ return fpsAvg > 0 && fpsAvg < V185_SLOW_FPS; }

function nowMs(){ try { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); } catch (e) { return Date.now(); } }
function doc(){ try { return (typeof document !== 'undefined' && document) ? document : null; } catch (e) { return null; } }
function W(){ try { return (C && C.W) || null; } catch (e) { return null; } }

/* 지금 활성 미니게임 id — W.arcade.active 우선, 없으면 V96 루프 rt.active, 없으면 ActiveMode */
function activeGame(){
  try {
    var w = W(); var A = w && w.arcade;
    if (A && A.active) return String(A.active).toLowerCase();
    var V96 = C && C.V96; if (V96 && V96.rt && V96.rt.active) return String(V96.rt.active).toLowerCase();
    var am = C && C.ActiveMode; if (am && am.current) { var m = am.current(); if (m) return String(m).toLowerCase(); }
  } catch (e) {}
  return null;
}
function aqua3D(){
  try { return (C && ((C.V106 && C.V106.aqua3D) || (C.V108 && C.V108.aqua3D))) || null; } catch (e) { return null; }
}
function is3DGame(g){ return g === 'rush' || g === 'survival' || g === 'aqua'; }
/* v183 병합: 3D 미니게임(rush·survival·aqua)이 아닌 활성 미니게임은 전부 2D — 이 동안에는 본게임 renderer.info 잔존값을 읽지 않고 dc0·tri0·sm0 으로 표시 */
var GAMES_2D = ['match3', 'tileking', 'suika', 'mole', 'petdoku', 'bungeo', 'blockblast', 'arrow', 'potionsort', 'helix', 'tidy'];
function is2DGame(g){
  try {
    if (g === undefined) g = activeGame();
    if (g) return !is3DGame(g);
    var am = C && C.ActiveMode; if (am && am.current) { var m = String(am.current() || '').toLowerCase(); if (GAMES_2D.indexOf(m) >= 0) return true; }
    return false;
  } catch (e) { return false; }
}
function resolveRenderer(){
  try {
    var w = W(); if (!w) return null;
    var g = activeGame();
    if (g === 'aqua') { var a = aqua3D(); return (a && a.renderer) || null; }   /* v183: 아쿠아 자체 렌더러 */
    return w.renderer || null;
  } catch (e) { return null; }
}
function resolveScene(){
  try {
    if (is2DGame()) return null;   /* v183: 2D 게임에서는 본게임/아케이드 3D 씬을 세지 않는다(sm 0) */
    var w = W(); if (!w) return null;
    var A = w.arcade;
    if (A && A.active === 'aqua') { var a = aqua3D(); return (a && a.scene && a.active) ? a.scene : null; }   /* v183: 아쿠아 씬만 센다 — 들판 씬 165개 혼입 금지 */
    if (A && A.active === 'rush' && A.rush && A.rush.scene) return A.rush.scene;
    if (A && A.active === 'survival' && A.sv && A.sv.scene) return A.sv.scene;
    if (A && A.active) return null;   /* 2D 미니게임 — 본게임 씬 카운트 금지 */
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
    var g = activeGame();
    if (g === 'aqua') { var a = aqua3D(); if (a && typeof a.tier183 === 'number') return a.tier183 | 0; }   /* v183: 아쿠아 자체 tier */
    var w = W(); var ad = (w && w.arcadeDebug) || C.arcadeDebug;   /* v183: 실제 부착 위치는 CPL.W.arcadeDebug (v182 는 CPL.arcadeDebug 를 읽어 늘 t0) */
    if (ad && ad.v182 && ad.v182.tier) return ad.v182.tier() | 0;
  } catch (e) {}
  return 0;
}
/* v183: 오션 먹방! 은 자체 렌더러(V106/V108.aqua3D.renderInfo 또는 aqua renderer.info.render)의 dc/tri/dpr 을 사용 — 본게임 renderer.info 잔존값 표시 0 */
function aquaRenderInfo(){
  try {
    var a = aqua3D();
    if (a && a.renderInfo) return a.renderInfo;
    if (a && a.renderer && a.renderer.info && a.renderer.info.render) return a.renderer.info.render;
  } catch (e) {}
  return null;
}
/* 2D 미니게임 캔버스 실효 DPR — V96.ctxOf 가드가 기록(V96.__ctxDpr) → 활성 렌더러 DPR → devicePixelRatio */
function dpr2D(){
  try { var V96 = C && C.V96; if (V96 && +V96.__ctxDpr > 0) return +V96.__ctxDpr; } catch (e) {}
  try { var rr = resolveRenderer(); if (rr && rr.getPixelRatio) { var p = +rr.getPixelRatio(); if (p > 0) return p; } } catch (e) {}
  try { return Math.min(2, +root.devicePixelRatio || 1); } catch (e) { return 1; }
}
function buildText(){
  var g = activeGame();
  var tier = perfTier();
  var fps = Math.round(fpsAvg), ms = Math.round(msAvg);
  stats.lastGame = g; stats.lastFps = fps; stats.lastMs = ms; stats.lastTier = tier;
  if (is2DGame(g)) {
    /* 2D 미니게임(스위트 팡팡! · 타일 트리오! 등) — 3D 렌더러 통계 없음: dc0 · tri0 · sm0 · fps · ms · dpr · t */
    var d2 = dpr2D();
    stats.lastDc = 0; stats.lastTri = 0; stats.lastSm = 0; stats.lastDpr = d2;
    return fps + 'fps · ' + ms + 'ms · dc0 · tri0 · sm0 · dpr' + d2.toFixed(1) + ' · t' + tier;
  }
  var dc = 0, tri = 0, dpr = 1;
  try {
    var rr = resolveRenderer();
    if (rr) {
      if (rr.getPixelRatio) dpr = +rr.getPixelRatio() || 1;
      if (g === 'aqua') {
        var ari = aquaRenderInfo();
        if (ari) { dc = ari.calls | 0; tri = (ari.tris != null ? ari.tris : ari.triangles) | 0; if (ari.dpr) dpr = +ari.dpr || dpr; }   /* 자체 렌더러 실측 — 없으면 0 */
      } else if (rr.info && rr.info.render) { dc = rr.info.render.calls | 0; tri = rr.info.render.triangles | 0; }
    } else if (g === 'aqua') {
      var ari2 = aquaRenderInfo();
      if (ari2) { dc = ari2.calls | 0; tri = (ari2.tris != null ? ari2.tris : ari2.triangles) | 0; if (ari2.dpr) dpr = +ari2.dpr || dpr; }
    } else { var d0 = dpr2D(); dpr = d0; }   /* v183: 아쿠아 3D 실패(2D 폴백) 등 렌더러 없음 → 2D DPR */
  } catch (e) {}
  var sm = countSkinned();
  var triTxt = tri >= 1000 ? Math.round(tri / 100) / 10 + 'k' : String(tri);
  stats.lastDc = dc; stats.lastTri = tri; stats.lastSm = sm; stats.lastDpr = dpr;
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
/* v185: 모바일 본게임 DPR 안전 캡 — 등급 기준(절약 1.0 · 자동/보통 1.5→1.25 · 높음 2.0→1.5). 3D 미니게임은 자체 등급별 DPR 을 쓴다 */
function mobileDprCap(){
  var p = gfxProfile();
  if (p === 'low') return V185_DPR_LOW;
  var slow = isSlowFps();
  if (p === 'high') return slow ? V185_DPR_HIGH[1] : V185_DPR_HIGH[0];
  return slow ? V185_DPR_STD[1] : V185_DPR_STD[0];
}
function enforceMobileDprCap(){
  try {
    if (!isMobDevice()) { dprGuard.cap = 0; return 0; }
    var g = activeGame();
    if (is3DGame(g)) { dprGuard.cap = 0; return 0; }
    var w = W(); var rr = w && w.renderer;
    if (!rr || typeof rr.setPixelRatio !== 'function' || typeof rr.getPixelRatio !== 'function') return 0;
    var cap = mobileDprCap(); dprGuard.cap = cap;
    var cur = +rr.getPixelRatio() || 0;
    if (cur > cap + 0.001) { rr.setPixelRatio(cap); dprGuard.applied = cap; dprGuard.hits++; return cap; }
    dprGuard.applied = cur;
  } catch (e) {}
  return 0;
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
    enforceMobileDprCap();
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
  /* v185: 아쿠아 1.0 고정 폐지(등급별 DPR 은 아쿠아 자체 계산) — 플래그는 호환용으로만 유지 */
  try { var w = W(); if (guards.mobile && w) { w.__v182AquaDpr = false; w.__v183AquaShadowOff = (gfxProfile() === 'low'); w.__v183AquaMobile = true; guards.aquaFlag = true; } } catch (e) {}
  try {
    var D = C; var V96 = D && D.V96;
    if (V96 && typeof V96.ctxOf === 'function' && !V96.__v182ctx) {
      var orig = V96.ctxOf;
      V96.ctxOf = function (cv, ww, hh, capDpr) {
        var c = capDpr;
        if (guards.mobile) {
          /* v185: 2D 캔버스 DPR 도 등급 기준 — 절약 1.0 · 자동/보통 1.5(저프레임 1.25) · 높음 2.0(저프레임 1.5). 타일 트리오 등 게임별 capDpr 은 넘지 않는다 */
          var p = gfxProfile();
          if (p === 'low') c = 1;
          else { var lim = p === 'high' ? (isSlowFps() ? V185_DPR_HIGH[1] : V185_DPR_HIGH[0]) : (isSlowFps() ? V185_DPR_STD[1] : V185_DPR_STD[0]); c = Math.max(1, Math.min(capDpr || 2, lim)); }
        }
        try { V96.__ctxDpr = Math.min(c || 2, +root.devicePixelRatio || 1); } catch (eD) {}
        return orig.call(V96, cv, ww, hh, c);
      };
      try { V96.__v182ctx = true; } catch (e) {}
      guards.ctxWrapped = true;
    }
  } catch (e) {}
  try { enforceMobileDprCap(); } catch (e) {}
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
  guards: function () { return { mobile: guards.mobile, aquaFlag: guards.aquaFlag, ctxWrapped: guards.ctxWrapped, dprCap: dprGuard.cap, dprApplied: dprGuard.applied, dprHits: dprGuard.hits, gfx: gfxProfile(), slow: isSlowFps() }; },
  installMobilePerfGuards: installMobilePerfGuards,
  enforceMobileDprCap: enforceMobileDprCap,
  mobileDprCap: mobileDprCap,
  gfxProfile: gfxProfile,
  activeGame: activeGame,
  state: function () {
    return { version: VERSION, started: started, shown: shown, hasEl: !!el, updateMs: UPDATE_MS, tapNeed: TAP_NEED, tapWindowMs: TAP_WINDOW_MS,
      lastText: lastText, msAvg: +msAvg.toFixed(2), fpsAvg: +fpsAvg.toFixed(1), stats: Object.assign({}, stats), game: activeGame(), dprGuard: { cap: dprGuard.cap, applied: dprGuard.applied, hits: dprGuard.hits } };
  },
  _internals: { buildText: buildText, countSkinned: countSkinned, ensureEl: ensureEl, updateBadge: updateBadge, sample: sample, onPointerDown: onPointerDown, resolveScene: resolveScene, resolveRenderer: resolveRenderer, is2DGame: is2DGame, perfTier: perfTier, dpr2D: dpr2D, aquaRenderInfo: aquaRenderInfo }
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
