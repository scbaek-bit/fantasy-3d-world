/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v183 병렬 4 — 루트 FPS 게이트 (신규 단독 · 기존 번들 무접촉)
   ───────────────────────────────────────────────────────────────────────────────
   실기기 ?v=184 배지 실측:
     · 44724/44728 타일 트리오!(2D) 12fps · dc596 · tri518.4k · sm128  ← 2D 게임인데 본게임 3D 수치(이전 프레임 잔존값)가 그대로 표시
     · 44738 스위트 팡팡!(2D)  8fps · dc228 · tri137.5k · sm130
     · 44742 몬스터 웨이브!   7fps(149ms) · t0  ← perfTier 가 안 올라감
   이 모듈은 ① 2D 미니게임 활성 중 본게임 3D 렌더/월드 업데이트를 이중 잠금(0회 보장·카운터)
   ② 모바일 아케이드(rush·survival) DPR 1.0 계약을 setPixelRatio 래퍼로 고정(불필요한 캔버스 버퍼 재할당 0)
   ③ 타일 트리오 '획득!' POP 을 보드 정중앙 → 보드 위 상단 안전 구역으로 이동.

   공개 API — window.CPL.RootFps
     install()          래퍼 장착(멱등 · W.renderer 없으면 안전 통과) · 상태 변경 시 재호출 가능
     is2DActive()       2D 미니게임 활성 여부(본게임 3D 정지 대상)
     state()            { blocked3d, blockedWorld, allowedRender, dprBlocked, dprNoop, popMoved, is2DActive, mode }
   의존성 0 · 타이머 0 · 저장/네트워크 0 · DOM 없이도 로드 가능 */
window.CPL = window.CPL || {};
(function (C) {
  'use strict';

  var VERSION = 183;
  if (C.RootFps && C.RootFps.VERSION === VERSION) return;

  var root = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});

  /* 2D(또는 자체 렌더러) 미니게임 — 이 동안 본게임 W.renderer.render()·월드 업데이트는 0회여야 한다 */
  var GAMES_2D = ['match3', 'tileking', 'suika', 'mole', 'petdoku', 'bungeo', 'blockblast', 'arrow', 'potionsort', 'helix', 'tidy'];
  var WORLD_FNS = ['updateField', 'updateTitle', 'updateCafe', 'updateArena', 'updateArenaCrowd', 'updateDungeon'];

  var S = {
    installed: 0, renderWrapped: 0, dprWrapped: 0, worldWrapped: 0, popWrapped: 0,
    blocked3d: 0, blockedWorld: 0, allowedRender: 0, dprBlocked: 0, dprNoop: 0, popMoved: 0, errors: 0
  };

  function cplW() { try { return (C.W || root.W || null); } catch (e) { return null; } }
  function cplAM() { try { return C.ActiveMode || null; } catch (e) { return null; } }
  function inList(list, v) { for (var i = 0; i < list.length; i++) if (list[i] === v) return true; return false; }
  function norm(v) { return v == null ? '' : String(v).toLowerCase(); }

  function currentGame() {
    var W = cplW();
    try { if (W && W.arcade && W.arcade.active) return norm(W.arcade.active); } catch (e) {}
    try { var am = cplAM(); if (am && am.current) return norm(am.current()); } catch (e2) {}
    return '';
  }
  function appMode() {
    try { return (C.app && C.app.mode) || (root.D && root.D.app && root.D.app.mode) || ''; } catch (e) { return ''; }
  }
  /* 본게임 3D 가 정지해야 하는가 — 2D 미니게임(목록) 또는 ActiveMode.isMainWorldPaused() */
  function is2DActive() {
    try {
      var am = cplAM();
      if (am && typeof am.isMainWorldPaused === 'function' && am.isMainWorldPaused()) return true;
      var g = currentGame();
      if (g && inList(GAMES_2D, g)) return true;
      return false;
    } catch (e) { S.errors++; return false; }
  }
  function isMobile() { var W = cplW(); try { return !!(W && (W.isMobile || (W.device && W.device.isMobile))); } catch (e) { return false; } }
  /* 모바일 아케이드 DPR 1.0 계약 대상(rush·survival 은 본게임 W.renderer 공유 + v182 모바일 1.0 고정) */
  function fixedDprArcade() {
    try {
      var g = currentGame();
      return isMobile() && (g === 'rush' || g === 'survival');
    } catch (e) { return false; }
  }

  /* ── ① 본게임 3D 렌더 차단(이중 잠금) ─────────────────────────────── */
  function wrapRender(W) {
    var r = W && W.renderer;
    if (!r || typeof r.render !== 'function' || r.__v183RenderGate) return false;
    var orig = r.render;
    var wrapped = function (scene, camera) {
      try {
        if (is2DActive()) { S.blocked3d++; return undefined; }
        S.allowedRender++;
      } catch (e) { S.errors++; }
      return orig.apply(this, arguments);
    };
    try { wrapped.__v183RenderGate = true; wrapped.__v183Orig = orig; } catch (e) {}
    try { r.render = wrapped; } catch (e) { return false; }
    S.renderWrapped++; return true;
  }

  /* ── ② setPixelRatio — 같은 값 무시 · 모바일 아케이드 등급별 DPR 상한 ─────────
     v185: 1.0 고정 폐지 — 절약(low) 1.0 · 자동/보통 min(dpr,1.5) · 높음(high) min(dpr,2.0) 상한으로만 제한 */
  var FIXED_DPR = 1.0;
  function arcadeDprCap() { return arcadeDprRange().cap; }
  function arcadeDprRange() {
    var W = cplW(); var mode = W && W.qualityMode;
    var prof = 'std';
    if (mode === 'high') prof = 'high';
    else if (mode === 'low' || mode === 'ultra') prof = 'low';
    else if (mode === 'auto' || mode === 'mid') prof = 'std';
    else if (W && (W.quality === 'low' || W.quality === 'ultra')) prof = 'low';
    var raw = 0; try { raw = +root.devicePixelRatio || 0; } catch (e) { raw = 0; }
    if (!(raw > 0)) raw = 1;
    var cap = prof === 'high' ? Math.min(raw, 2.0) : (prof === 'low' ? 1.0 : Math.min(raw, 1.5));
    var floor = prof === 'high' ? 1.5 : (prof === 'low' ? 1.0 : 1.25);
    if (floor > cap) floor = cap;
    return { cap: cap, floor: floor, profile: prof };
  }
  function wrapDpr(W) {
    var r = W && W.renderer;
    if (!r || typeof r.setPixelRatio !== 'function' || r.__v183DprGate) return false;
    var orig = r.setPixelRatio;
    var wrapped = function (v) {
      try {
        var want = +v;
        if (!isFinite(want) || want <= 0) return undefined;
        if (fixedDprArcade()) {
          var rng = arcadeDprRange();
          if (want > rng.cap + 0.001) { S.dprBlocked++; want = rng.cap; }        /* 등급 상한 초과 차단(높음 2.0 · 자동 1.5 · 절약 1.0) */
          else if (want < rng.floor - 0.001) { S.dprBlocked++; want = rng.floor; } /* 등급 하한 미만 차단(자동 1.25 · 높음 1.5 — 1.0 바닥 추락 0) */
        }
        var cur = 0;
        try { cur = (typeof r.getPixelRatio === 'function') ? (+r.getPixelRatio() || 0) : 0; } catch (e2) {}
        if (cur > 0 && Math.abs(cur - want) <= 0.001) { S.dprNoop++; return cur; }   /* same value → canvas buffer 재할당 0 */
        return orig.call(this, want);
      } catch (e) { S.errors++; return orig.apply(this, arguments); }
    };
    try { wrapped.__v183DprGate = true; wrapped.__v183Orig = orig; } catch (e) {}
    try { r.setPixelRatio = wrapped; } catch (e2) { return false; }
    S.dprWrapped++; return true;
  }

  /* ── 월드 업데이트 함수 이중 잠금 ─────────────────────────────────── */
  function wrapWorld(W) {
    if (!W) return;
    for (var i = 0; i < WORLD_FNS.length; i++) {
      (function (k) {
        var f = W[k];
        if (typeof f !== 'function' || f.__v183Gate) return;
        var wrapped = function () {
          try { if (is2DActive()) { S.blockedWorld++; return undefined; } } catch (e) { S.errors++; }
          return f.apply(this, arguments);
        };
        try { wrapped.__v183Gate = true; wrapped.__v183Orig = f; } catch (e) {}
        try { W[k] = wrapped; S.worldWrapped++; } catch (e2) {}
      })(WORLD_FNS[i]);
    }
  }

  /* ── ③ 타일 트리오 POP(획득!) → 보드 위 상단 안전 구역 ─────────────── */
  function tilekingSafeY(y, h) {
    try {
      if (!root.document || !root.document.querySelector) return y;
      var cv = root.document.querySelector('#tileHud canvas') || root.document.querySelector('#tileHud .v96-stage canvas');
      if (!cv || typeof cv.getBoundingClientRect !== 'function') return y;
      var r = cv.getBoundingClientRect();
      if (!r || !(r.top > 0)) return y;
      /* 보드 위쪽 여백(HUD 아래 ~ 보드 상단) 중앙 — POP 높이 약 70px 이므로 보드 top-34px 중심이면 보드를 덮지 않는다 */
      var safe = Math.max(120, r.top - 34);
      if (y != null && y > safe) { S.popMoved++; return safe; }
      return y;
    } catch (e) { S.errors++; return y; }
  }
  function wrapPop(P) {
    if (!P || typeof P.show !== 'function' || P.__v183PopWrap) return P;
    var orig = P.show;
    var wrapped = function (text, sub, kind, x, y) {
      var ny = y;
      try { if (currentGame() === 'tileking' || (cplAM() && cplAM().current && cplAM().current() === 'tileking')) ny = tilekingSafeY(y); } catch (e) { S.errors++; }
      if (ny !== y && arguments.length > 4) return orig.call(this, text, sub, kind, x, ny);
      if (ny !== y) return orig.call(this, text, sub, kind, x, ny);
      return orig.apply(this, arguments);
    };
    try { wrapped.__v183PopWrap = true; wrapped.__v183Orig = orig; } catch (e) {}
    try { P.show = wrapped; S.popWrapped++; } catch (e2) {}
    return P;
  }
  function hookPopGlobal() {
    try {
      if (root.document && root.document.getElementById && root.document.getElementById('cplPopLayer')) {
        if (root.CPL_POP) { wrapPop(root.CPL_POP); if (root.CPL_POP.__v183PopWrap) S.popWrapped = Math.max(S.popWrapped, 1); }
      }
      if (!Object.getOwnPropertyDescriptor(root, 'CPL_POP')) {
        var cur = root.CPL_POP || null;
        if (cur) wrapPop(cur);
        try {
          Object.defineProperty(root, 'CPL_POP', {
            configurable: true, enumerable: true,
            get: function () { return cur; },
            set: function (v) { try { cur = wrapPop(v); } catch (e) { cur = v; } }
          });
        } catch (e2) {}
      } else if (root.CPL_POP) wrapPop(root.CPL_POP);
    } catch (e) { S.errors++; }
  }

  function install() {
    var W = cplW();
    if (W) {
      wrapRender(W); wrapDpr(W); wrapWorld(W);
    }
    hookPopGlobal();
    S.installed++;
    return state();
  }

  function state() {
    var W = cplW();
    return {
      VERSION: VERSION, installed: S.installed,
      renderWrapped: S.renderWrapped, dprWrapped: S.dprWrapped, worldWrapped: S.worldWrapped, popWrapped: S.popWrapped,
      blocked3d: S.blocked3d, blockedWorld: S.blockedWorld, allowedRender: S.allowedRender,
      dprBlocked: S.dprBlocked, dprNoop: S.dprNoop, popMoved: S.popMoved, errors: S.errors,
      is2DActive: is2DActive(), mode: currentGame(), appMode: appMode(),
      hasRenderer: !!(W && W.renderer)
    };
  }
  /* 테스트 전용 리셋(런타임 호출 0) */
  function _resetCounters() {
    S.blocked3d = 0; S.blockedWorld = 0; S.allowedRender = 0; S.dprBlocked = 0; S.dprNoop = 0; S.popMoved = 0; S.errors = 0;
    return true;
  }

  var API = { VERSION: VERSION, name: 'RootFps', install: install, is2DActive: is2DActive, state: state, arcadeDprCap: arcadeDprCap, GAMES_2D: GAMES_2D.slice(), _resetCounters: _resetCounters };
  C.RootFps = API;

  try {
    install();
    if (root.document && root.document.addEventListener) {
      root.document.addEventListener('DOMContentLoaded', function () { try { install(); } catch (e) {} });
    }
    if (root.addEventListener) root.addEventListener('load', function () { try { install(); } catch (e) {} });
  } catch (e) { S.errors++; }

  /* CommonJS(단위 테스트) — window 없이 require 가능 */
  try { if (typeof module !== 'undefined' && module.exports) module.exports = API; } catch (e) {}
})((typeof window !== 'undefined' && window.CPL) || (typeof globalThis !== 'undefined' && (globalThis.CPL = globalThis.CPL || {})) || {});
