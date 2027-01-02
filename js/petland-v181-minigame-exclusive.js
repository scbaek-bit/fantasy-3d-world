/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v181 병렬 3 — 미니게임 배타 모드 (#72484 · #72473 · #72462)
   ────────────────────────────────────────────────────────────────────────────────────────────
   "본게임만 그나마 덜 끊어짐" — 미니게임(rush·survival·aqua·match3·tileking) 5종이 도는 동안에는
   본게임(필드) 월드 레이어와 루프가 하나도 돌지 않게 잠재워 미니게임이 CPU·GPU 100% 를 독점한다.

   · 미니게임 5종 진입(CPL.ActiveMode.set → cpl-active-mode 이벤트) 즉시:
       body.mg-exclusive  (+ 2D·자체 렌더러 3종은 mg-exclusive-2d)
       → 본게임 전용 DOM 레이어(#hudTL · #hudTR · #heroHud · #actionCluster · #joyZone · #joyBase ·
         #poke · #v105Quick · #qtChip · #flMini · #enemyHpLayer · #v96Retort · #v163vlLayer …) display:none
       → match3·tileking·aqua 는 본게임 3D 캔버스(#scene)까지 display:none (GPU 합성 레이어 제거)
       → rush·survival 은 본게임과 W.renderer/#scene 를 공유하므로 캔버스는 유지하고
         본게임 월드 업데이트·렌더는 frame() arcade 분기만 돈다(본게임 tick 0 · 포털 rAF 0)
   · 종료(다른 모드로 전환) → 클래스만 제거 = 100% 원복(인라인 style 무수정 · 누락 0 · 예외 시 forceRestore)
   · 예외 안전: sync() 가 던져도 forceRestore() 로 클래스 잔존 0 · pagehide 에서도 원복
   · 의존성 0 · DOM 없이도 로드 가능(단위 테스트) · 저장/네트워크 호출 0

   공개 API — window.CPL.MinigameExclusive
     isOn()          지금 미니게임 배타 모드인가
     current()       현재 배타 모드 이름(null)
     isMinigame(m)   m 이 미니게임 5종인가
     workAllowed()   본게임 보조 루프(setInterval 등)가 일해도 되는가 (= !isOn())
     enter(mode) · exit() · forceRestore() · sync(mode)
     state()         검증용 스냅샷
   ──────────────────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (root, C) {
'use strict';

var VERSION = 181;
var MINIGAMES = ['rush', 'survival', 'aqua', 'match3', 'tileking'];
/* 2D(스위트 팡팡!·타일 트리오!) + 자체 WebGLRenderer 아쿠아 → 본게임 #scene 캔버스까지 숨긴다.
   rush·survival 은 본게임과 같은 W.renderer/#scene 에 그리므로 캔버스 유지(본게임 월드 업데이트·렌더만 0) */
var CANVAS_HIDE = ['match3', 'tileking', 'aqua'];
/* 본게임(필드) 전용 DOM 레이어 — 미니게임 DOM(#arcadePlay·#arcadeResult·#v59Hud·#match3Hud …)은 건드리지 않는다 */
var HIDE_IDS = [
  'hudTL', 'hudTR', 'hudBottom', 'heroHud', 'actionCluster', 'joyZone', 'joyBase', 'poiLayer', 'poke',
  'codexChip', 'minimap', 'fieldHurtVig', 'fieldFlash', 'evoFlash', 'v143UltFx', 'hudSnapGuides', 'hudEditBar',
  'comboHud', 'v105Quick', 'v105MiniFeed', 'v105ChatLayer', 'v105LootPopLayer', 'v101Radial', 'v96Retort',
  'v96Npc', 'v96StoryChip', 'v96HubBar', 'enemyHpLayer', 'fieldRaidBanner', 'v163vlLayer', 'cafeOrderLayer',
  'flMini', 'flPop', 'v153WorldBtn', 'trToggle', 'v173WdAvatarBtn'
];
var CLS = 'mg-exclusive', CLS2 = 'mg-exclusive-2d', CSS_ID = 'mgExclusiveCss';

var stats = { installs: 0, enters: 0, exits: 0, restores: 0, errors: 0, events: 0, css: 0 };
var S = { on: false, mode: null, twoD: false, canvasHidden: false };

function doc() { try { return (typeof document !== 'undefined' && document) ? document : null; } catch (e) { return null; } }
function body() { var d = doc(); try { return d && d.body ? d.body : null; } catch (e) { return null; } }
function norm(m) { if (m == null) return null; var s = String(m).trim().toLowerCase(); return s || null; }
function inList(list, v) { for (var i = 0; i < list.length; i++) if (list[i] === v) return true; return false; }
function isMinigame(m) { m = norm(m); return !!m && inList(MINIGAMES, m); }

function cssText() {
  var sel = [];
  for (var i = 0; i < HIDE_IDS.length; i++) sel.push('html body.' + CLS + ' #' + HIDE_IDS[i]);
  var out = sel.join(',\n') + '{display:none !important;visibility:hidden !important;pointer-events:none !important;}\n' +
    'html body.' + CLS + '.' + CLS2 + ' #scene{display:none !important;}\n' +
    'html body.' + CLS + ' #hud{background:none !important;}\n';
  return out;
}
function ensureCss() {
  var d = doc(); if (!d || !d.getElementById) return false;
  try {
    if (d.getElementById(CSS_ID)) return true;
    var head = d.head || d.documentElement; if (!head || !d.createElement) return false;
    var st = d.createElement('style'); st.id = CSS_ID; st.textContent = cssText();
    head.appendChild(st); stats.css++;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function restore() {
  var b = body();
  try {
    if (b && b.classList) { b.classList.remove(CLS); b.classList.remove(CLS2); }
    if (S.on) stats.exits++;
    S.on = false; S.mode = null; S.twoD = false; S.canvasHidden = false;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function apply(mode) {
  var m = norm(mode);
  if (!m || !isMinigame(m)) { if (S.on) restore(); return false; }
  try {
    ensureCss();
    var b = body(); if (!b || !b.classList) return false;
    var twoD = inList(CANVAS_HIDE, m);
    if (!S.on) stats.enters++;
    S.on = true; S.mode = m; S.twoD = twoD; S.canvasHidden = twoD;
    if (!b.classList.contains(CLS)) b.classList.add(CLS);
    if (twoD) { if (!b.classList.contains(CLS2)) b.classList.add(CLS2); }
    else if (b.classList.contains(CLS2)) b.classList.remove(CLS2);
    return true;
  } catch (e) { stats.errors++; forceRestore(); return false; }
}

function forceRestore() {
  try { stats.restores++; } catch (e0) {}
  try {
    var b = body(); if (b && b.classList) { b.classList.remove(CLS); b.classList.remove(CLS2); }
    var d = doc(); if (d && d.documentElement && d.documentElement.classList) { /* root 에는 붙이지 않는다 */ }
  } catch (e) { stats.errors++; }
  S.on = false; S.mode = null; S.twoD = false; S.canvasHidden = false;
  return true;
}

function sync(mode) {
  try { return apply(mode); }
  catch (e) { stats.errors++; try { return forceRestore(); } catch (e2) { return false; } }
}

function state() {
  var b = body(); var cls = '';
  try { cls = (b && b.classList) ? String(b.className || '') : ''; } catch (e) {}
  return {
    version: VERSION, on: S.on, mode: S.mode, twoD: S.twoD, canvasHidden: S.canvasHidden,
    bodyClass: cls, cssInjected: !!(doc() && doc().getElementById && doc().getElementById(CSS_ID)),
    enters: stats.enters, exits: stats.exits, restores: stats.restores, errors: stats.errors, events: stats.events, installs: stats.installs,
    hideIds: HIDE_IDS.slice(), canvasHide: CANVAS_HIDE.slice()
  };
}

var MX = {
  VERSION: VERSION, version: VERSION, name: 'MinigameExclusive',
  MINIGAMES: MINIGAMES.slice(), CANVAS_HIDE: CANVAS_HIDE.slice(), HIDE_IDS: HIDE_IDS.slice(),
  CLS: CLS, CLS2: CLS2, CSS_ID: CSS_ID,
  isOn: function () { return !!S.on; }, current: function () { return S.mode; }, isMinigame: isMinigame,
  workAllowed: function () { return !S.on; },
  enter: apply, exit: restore, forceRestore: forceRestore, sync: sync, ensureCss: ensureCss, state: state
};

try {
  C.MinigameExclusive = MX;
  if (C.W && typeof C.W === 'object') C.W.MinigameExclusive = MX;
  if (C.D && typeof C.D === 'object') C.D.MinigameExclusive = MX;
} catch (e) {}

/* ---------------------------------------------------------------- 설치 */
function install() {
  stats.installs++;
  try { ensureCss(); } catch (e) {}
  var d = doc();
  if (d && d.addEventListener) {
    /* ActiveMode.set() 이 동기 emit 하는 cpl-active-mode 를 그대로 받는다 — 진입 즉시(첫 프레임 전) 잠금 */
    try {
      d.addEventListener('cpl-active-mode', function (ev) {
        stats.events++;
        var m = null; try { m = ev && ev.detail ? ev.detail.mode : null; } catch (e0) { m = null; }
        sync(m);
      });
    } catch (e1) {}
  }
  /* ActiveMode 루프 목록에도 등재(검증·상태 확인용) — 같은 전환에서 pause/resume 가 한 번 더 불려도 멱등 */
  try {
    var AM = C.ActiveMode;
    if (AM && typeof AM.register === 'function') {
      AM.register('v181-exclusive', {
        when: function (m) { return isMinigame(m); },
        pause: function () { restore(); },
        resume: function (m) { apply(m || (AM.current && AM.current())); }
      });
      try { sync(AM.current && AM.current()); } catch (e2) {}
    }
  } catch (e3) {}
  try {
    if (root && root.addEventListener) root.addEventListener('pagehide', function () { try { forceRestore(); } catch (e) {} });
  } catch (e4) {}
  return true;
}
try { install(); } catch (e) {}

})(typeof window !== 'undefined' ? window : this, window.CPL);
