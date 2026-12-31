/* 📳 팡팡 펫 월드 (PANGPANG PET WORLD) v112 — 상용 햅틱·마이크로 쥬스 엔진 (window.CPL_HAPTICS)
   ---------------------------------------------------------------------------------------
   · Android Chrome/WebView : navigator.vibrate(pattern) 정밀 패턴 11종
   · iOS Safari · 데스크톱 · 헤드리스 : 조용한 no-op 폴백 — 어떤 환경에서도 예외 0
   · 과진동 절대 방지 : 전역 60ms + 액션별 최소 간격 (hit 90 · loot 80 · combo 140)
   · 설정 / 접근성 : localStorage 'cpl-haptics-v1'(기본 ON) · prefers-reduced-motion: reduce → 무음
                     · document.hidden → 차단(+ 진행 중인 진동 즉시 취소)
   · 자동 바인딩(가벼운 훅)
       1) navigator.vibrate 저수준 게이트 — 기존 코드의 직접 vibrate() 호출까지 전역 쿨다운·설정·접근성 적용
       2) [data-haptic="kind"] 위임 pointerdown → 해당 패턴 / 일반 버튼 → 8ms tap
          ([data-haptic="none"] · [data-no-haptic] → 무시)
       3) [data-haptic-toggle] → ON/OFF 토글 + 기존 #optVibration 스위치 ↔ CPL.game.settings.vibration 동기화
       4) visibilitychange(숨김 → 취소) · prefers-reduced-motion 변경 감지

   공개 API (window.CPL_HAPTICS)
     play(kind)          → boolean  11종 액션 패턴 재생 (쿨다운·설정·접근성 자동 검사)
     setEnabled(bool)    → boolean  진동 효과 ON/OFF 저장 + 기존 게임 설정 미러링
     isEnabled()         → boolean  사용자 설정값 (기본 true)
     status()            → object   현재 상태·패턴·쿨다운·통계 스냅샷(사본)
     cancel()            → boolean  진행 중인 진동 즉시 취소 (navigator.vibrate(0))
     isSupported()       → boolean  이 환경이 진동 API를 제공하는지
     patterns            → 11종 패턴 동결 사본
     cooldowns           → { global: 60, hit: 90, loot: 80, combo: 140 }

   패턴: tap 8 · hit 14 · crit [22,18,12] · dodge [10,22,18] · loot 12 · combo [8,14,8]
         eggHatch [30,30,40,30,65] · dinoRoar [45,25,45] · levelUp [20,20,20,20,50]
         bossPhase [50,30,80] · victory [25,30,25,30,60]
*/
(function(root){
'use strict';
if (!root) return;
if (root.CPL_HAPTICS) return; /* 중복 로드 멱등 */

var VERSION = '112';
var STORE_KEY = 'cpl-haptics-v1';
var GLOBAL_CD = 60;
var CD = { hit: 90, loot: 80, combo: 140 };

var PATTERNS = {
  tap: 8,
  hit: 14,
  crit: [22, 18, 12],
  dodge: [10, 22, 18],
  loot: 12,
  combo: [8, 14, 8],
  eggHatch: [30, 30, 40, 30, 65],
  dinoRoar: [45, 25, 45],
  levelUp: [20, 20, 20, 20, 50],
  bossPhase: [50, 30, 80],
  victory: [25, 30, 25, 30, 60]
};
var KINDS = Object.keys(PATTERNS);
var ALIAS = {};
(function(){
  for (var i = 0; i < KINDS.length; i++) {
    var kn = KINDS[i];
    ALIAS[kn] = kn;
    ALIAS[kn.toLowerCase()] = kn;
  }
  ALIAS.egg_hatch = 'eggHatch';
  ALIAS.dino_roar = 'dinoRoar';
  ALIAS.level_up = 'levelUp';
  ALIAS.boss_phase = 'bossPhase';
})();

/* ---------------- 환경 접근 (전부 예외 0 가드) ---------------- */
function doc(){ try { return root.document || (typeof document !== 'undefined' ? document : null); } catch (e) { return null; } }
function nav(){ try { return root.navigator || (typeof navigator !== 'undefined' ? navigator : null); } catch (e) { return null; } }
function store(){ try { return root.localStorage || (typeof localStorage !== 'undefined' ? localStorage : null); } catch (e) { return null; } }
function match(q){
  try { if (typeof root.matchMedia === 'function') return root.matchMedia(q); } catch (e) {}
  try { if (typeof matchMedia === 'function') return matchMedia(q); } catch (e) {}
  return null;
}
function nowMs(){ try { return Date.now(); } catch (e) { return 0; } }
function has(o, k){ try { return Object.prototype.hasOwnProperty.call(o, k); } catch (e) { return false; } }

/* ---------------- 상태 ---------------- */
var enabled = true;
var mqlRef = null;
var nativeInfo = null; /* { n: navigator, fn: 원본 navigator.vibrate } */
var nativeProbed = false; /* 미지원 환경 재탐색 방지(매 입력마다 프로퍼티 접근 0) */
var patched = false;   /* 저수준 게이트 장착 여부 */
var autoBound = false;
var lastAnyAt = null;
var lastKindAt = {};
var last = { kind: null, pattern: null, at: null, blocked: null };
var stats = {
  played: 0, blocked: 0, cooldown: 0, disabled: 0, reducedMotion: 0, hidden: 0,
  unsupported: 0, unknown: 0, rejected: 0, error: 0, legacyPlayed: 0, legacyBlocked: 0
};

/* ---------------- 설정 영속 (localStorage 'cpl-haptics-v1') ---------------- */
function readRaw(){
  var s = store(); if (!s) return null;
  try { var raw = s.getItem(STORE_KEY); return raw == null ? null : String(raw); } catch (e) { return null; }
}
function parseEnabled(raw){
  if (raw == null) return null;
  var v = raw;
  try { v = JSON.parse(raw); } catch (e) { /* 평문 값 폴백 */ }
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') {
    var t = v.replace(/^\s+|\s+$/g, '').toLowerCase();
    if (t === 'true' || t === '1' || t === 'on') return true;
    if (t === 'false' || t === '0' || t === 'off') return false;
    return null;
  }
  if (v && typeof v === 'object' && typeof v.enabled === 'boolean') return v.enabled;
  return null;
}
function persist(){
  var s = store(); if (!s) return false;
  try { s.setItem(STORE_KEY, JSON.stringify({ enabled: enabled })); return true; } catch (e) { return false; }
}
function legacySetting(){
  /* 기존 게임 설정 CPL.game.settings.vibration (v96+ 코드·#optVibration 스위치) — 있으면 읽기만 한다 */
  try {
    var C = root.CPL;
    if (C && C.game && C.game.settings && typeof C.game.settings.vibration === 'boolean') {
      return C.game.settings.vibration !== false;
    }
  } catch (e) {}
  return null;
}
function mirrorLegacy(){
  /* 우리 설정을 바꿨을 때 기존 게임 스위치도 같은 값으로 맞춰 둔다(시각·이중 관문 불일치 방지) */
  try {
    var C = root.CPL;
    if (C && C.game && C.game.settings && typeof C.game.settings === 'object') {
      if (C.game.settings.vibration !== enabled) {
        C.game.settings.vibration = enabled;
        if (typeof C.save === 'function') C.save();
      }
    }
  } catch (e) {}
}

/* ---------------- 접근성 · 표시 상태 ---------------- */
function setupMotionWatch(){
  try {
    mqlRef = match('(prefers-reduced-motion: reduce)') || null;
    if (!mqlRef) return;
    var h = function(){ try { if (isReducedMotion()) cancel(); } catch (e) {} };
    if (typeof mqlRef.addEventListener === 'function') mqlRef.addEventListener('change', h);
    else if (typeof mqlRef.addListener === 'function') mqlRef.addListener(h);
  } catch (e) { mqlRef = null; }
}
function isReducedMotion(){
  try {
    if (mqlRef && typeof mqlRef.matches === 'boolean') return mqlRef.matches;
    var m = match('(prefers-reduced-motion: reduce)');
    return !!(m && m.matches);
  } catch (e) { return false; }
}
function isHidden(){
  var d = doc(); if (!d) return false;
  try { return d.hidden === true || d.visibilityState === 'hidden'; } catch (e) { return false; }
}

/* ---------------- 저수준 vibrate 게이트 ---------------- */
function ensureNative(){
  if (nativeInfo) return nativeInfo;
  if (nativeProbed) return null; /* 미지원 확정 — 이후 호출은 즉시 no-op */
  nativeProbed = true;
  var n = nav(); if (!n) return null;
  var fn = null;
  try { fn = n.vibrate; } catch (e) { fn = null; }
  if (typeof fn !== 'function') return null;
  if (fn.__cplHapticGate) { /* 이미 다른 인스턴스가 감쌈 — 이중 래핑 없이 그 게이트를 그대로 사용 */
    nativeInfo = { n: n, fn: fn };
    return nativeInfo;
  }
  nativeInfo = { n: n, fn: fn };
  var gate = function(pattern){
    try {
      if (pattern === 0 || pattern == null) return callNative(0); /* 취소는 항상 허용 */
      var now = nowMs();
      var reason = gateReason();
      if (reason) { last.blocked = reason; stats.legacyBlocked++; return false; }
      var cd = cooldownReason(null, now);
      if (cd) { last.blocked = cd; stats.legacyBlocked++; return false; }
      var ok = callNative(pattern);
      if (ok) { lastAnyAt = now; stats.legacyPlayed++; }
      return ok;
    } catch (e) { return false; }
  };
  gate.__cplHapticGate = true;
  try {
    n.vibrate = gate;
    patched = (n.vibrate === gate);
  } catch (e) { patched = false; }
  return nativeInfo;
}
function callNative(pattern){
  try {
    var info = nativeInfo || ensureNative();
    if (!info || typeof info.fn !== 'function') return false;
    var r = info.fn.call(info.n, pattern);
    return r !== false;
  } catch (e) { return false; }
}
function supported(){
  try { return !!(ensureNative() && nativeInfo && typeof nativeInfo.fn === 'function'); } catch (e) { return false; }
}

/* ---------------- 관문 · 쿨다운 ---------------- */
function gateReason(){
  if (!enabled) return 'disabled';
  if (isReducedMotion()) return 'reduced-motion';
  if (isHidden()) return 'hidden';
  if (!supported()) return 'unsupported';
  return null;
}
function cooldownReason(kind, now){
  if (lastAnyAt != null) {
    var g = now - lastAnyAt;
    if (g >= 0 && g < GLOBAL_CD) return 'cooldown:global';
  }
  if (kind) {
    var cd = CD[kind];
    if (cd) {
      var prev = lastKindAt[kind];
      if (prev != null) {
        var e = now - prev;
        if (e >= 0 && e < cd) return 'cooldown:' + kind;
      }
    }
  }
  return null;
}
function resolveKind(kind){
  if (typeof kind !== 'string') return null;
  if (has(ALIAS, kind)) return ALIAS[kind];
  var k = kind.replace(/^\s+|\s+$/g, '').toLowerCase();
  if (has(ALIAS, k)) return ALIAS[k];
  return null;
}
function block(reason){
  try {
    last.blocked = reason;
    stats.blocked++;
    if (reason === 'disabled') stats.disabled++;
    else if (reason === 'reduced-motion') stats.reducedMotion++;
    else if (reason === 'hidden') stats.hidden++;
    else if (reason === 'unsupported') stats.unsupported++;
    else if (reason === 'unknown') stats.unknown++;
    else if (reason === 'rejected') stats.rejected++;
    else if (reason === 'cooldown:global' || reason.indexOf('cooldown:') === 0) stats.cooldown++;
    else stats.error++;
  } catch (e) {}
}

/* ---------------- 공개 동작 ---------------- */
function play(kind){
  try {
    var k = resolveKind(kind);
    if (!k) { block('unknown'); return false; }
    var reason = gateReason();
    if (reason) { block(reason); return false; }
    var now = nowMs();
    var cd = cooldownReason(k, now);
    if (cd) { block(cd); return false; }
    var pat = PATTERNS[k];
    var arg = Array.isArray(pat) ? pat.slice() : pat;
    var ok = callNative(arg);
    if (!ok) { block('rejected'); return false; }
    lastAnyAt = now;
    lastKindAt[k] = now;
    last.kind = k;
    last.pattern = arg;
    last.at = now;
    last.blocked = null;
    stats.played++;
    return true;
  } catch (e) {
    block('error');
    return false;
  }
}

function cancel(){
  try {
    var info = ensureNative();
    if (!info) return false;
    var r = info.fn.call(info.n, 0);
    return r !== false;
  } catch (e) { return false; }
}

function setEnabled(v){
  var next = !!v;
  var changed = enabled !== next;
  enabled = next;
  persist();
  if (!enabled) cancel();
  mirrorLegacy();
  if (changed) {
    syncToggles();
    emitChange();
  }
  return enabled;
}

function isEnabled(){ return enabled; }

function copyPattern(p){ return Array.isArray(p) ? p.slice() : p; }
function copyPatterns(){
  var out = {};
  for (var i = 0; i < KINDS.length; i++) {
    var k = KINDS[i];
    out[k] = copyPattern(PATTERNS[k]);
  }
  return out;
}
function freezePatterns(){
  var out = {};
  for (var i = 0; i < KINDS.length; i++) {
    var k = KINDS[i];
    var p = PATTERNS[k];
    out[k] = Array.isArray(p) ? Object.freeze(p.slice()) : p;
  }
  return Object.freeze(out);
}

function status(){
  var sup = supported();
  var rm = isReducedMotion();
  var hid = isHidden();
  return {
    version: VERSION,
    storageKey: STORE_KEY,
    enabled: enabled,
    supported: sup,
    patched: patched,
    reducedMotion: rm,
    hidden: hid,
    effective: !!(enabled && !rm && !hid && sup),
    autoBound: autoBound,
    kinds: KINDS.slice(),
    patterns: copyPatterns(),
    cooldowns: { global: GLOBAL_CD, hit: CD.hit, loot: CD.loot, combo: CD.combo },
    lastKind: last.kind,
    lastPattern: copyPattern(last.pattern),
    lastAt: last.at,
    lastBlocked: last.blocked,
    stats: {
      played: stats.played, blocked: stats.blocked, cooldown: stats.cooldown,
      disabled: stats.disabled, reducedMotion: stats.reducedMotion, hidden: stats.hidden,
      unsupported: stats.unsupported, unknown: stats.unknown, rejected: stats.rejected,
      error: stats.error, legacyPlayed: stats.legacyPlayed, legacyBlocked: stats.legacyBlocked
    }
  };
}

/* ---------------- 자동 바인딩(가벼운 훅) ---------------- */
function closestOf(t, sel){
  try { return t && typeof t.closest === 'function' ? t.closest(sel) : null; } catch (e) { return null; }
}
function isDisabledEl(el){
  try { return el.disabled === true || (el.getAttribute && el.getAttribute('aria-disabled') === 'true'); } catch (e) { return false; }
}
function onPointerDown(ev){
  try {
    if (!ev) return;
    if (ev.isPrimary === false) return;
    var t = ev.target; if (!t) return;
    if (ev.pointerType === 'mouse' && typeof ev.button === 'number' && ev.button > 0) return;
    if (closestOf(t, '[data-no-haptic],[data-haptic="none"]')) return;
    var h = closestOf(t, '[data-haptic]');
    if (h) {
      if (isDisabledEl(h)) return;
      var kind = null;
      try { kind = h.getAttribute('data-haptic'); } catch (e) {}
      if (!kind) kind = 'tap';
      if (kind === 'none') return;
      play(kind);
      return;
    }
    var btn = closestOf(t, 'button,[role="button"],input[type="button"],input[type="submit"],.btn');
    if (btn) {
      if (isDisabledEl(btn)) return;
      play('tap');
    }
  } catch (e) {}
}
function onClick(ev){
  try {
    var t = ev && ev.target; if (!t) return;
    var tog = closestOf(t, '[data-haptic-toggle]');
    if (tog) {
      var tag = '', typ = '';
      try { tag = String(tog.tagName || '').toUpperCase(); } catch (e) {}
      try { typ = String(tog.type || '').toLowerCase(); } catch (e) {}
      var next = (tag === 'INPUT' && typ === 'checkbox') ? !!tog.checked : !enabled;
      setEnabled(next);
      if (next) play('tap');
      return;
    }
    var opt = closestOf(t, '#optVibration');
    if (opt) {
      /* 기존 게임 스위치(petland-arcade-ui) 클릭은 요소 핸들러 뒤 버블에서 도착하므로 토글된 값을 읽는다 */
      var legacy = legacySetting();
      if (legacy === true || legacy === false) {
        if (enabled !== legacy) {
          setEnabled(legacy);
          if (legacy) play('tap');
        }
      }
    }
  } catch (e) {}
}
function onVisibility(){
  try { if (isHidden()) cancel(); } catch (e) {}
}
function syncToggles(){
  var d = doc(); if (!d || typeof d.querySelectorAll !== 'function') return;
  try {
    var els = d.querySelectorAll('[data-haptic-toggle]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i]; if (!el) continue;
      var tag = '', typ = '';
      try { tag = String(el.tagName || '').toUpperCase(); } catch (e) {}
      try { typ = String(el.type || '').toLowerCase(); } catch (e) {}
      if (tag === 'INPUT' && typ === 'checkbox') el.checked = enabled;
      else if (typeof el.setAttribute === 'function') el.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    }
  } catch (e) {}
}
function emitChange(){
  try {
    var detail = { enabled: enabled, effective: !!(enabled && !isReducedMotion() && !isHidden() && supported()) };
    var ev = null;
    if (typeof root.CustomEvent === 'function') {
      ev = new root.CustomEvent('cpl-haptics-change', { detail: detail });
    } else {
      var d = doc();
      if (d && typeof d.createEvent === 'function') {
        ev = d.createEvent('CustomEvent');
        if (ev && typeof ev.initCustomEvent === 'function') ev.initCustomEvent('cpl-haptics-change', false, false, detail);
      }
    }
    if (ev && typeof root.dispatchEvent === 'function') root.dispatchEvent(ev);
  } catch (e) {}
}
function autoBind(){
  if (autoBound) return true;
  var d = doc();
  if (!d || typeof d.addEventListener !== 'function') return false;
  try {
    try { d.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true }); }
    catch (e) { d.addEventListener('pointerdown', onPointerDown, true); }
    d.addEventListener('click', onClick, false);
    d.addEventListener('visibilitychange', onVisibility, false);
    autoBound = true;
  } catch (e) { autoBound = false; }
  return autoBound;
}

/* ---------------- 초기화 ---------------- */
(function init(){
  try {
    var parsed = parseEnabled(readRaw());
    if (parsed === true || parsed === false) enabled = parsed;
    else {
      var seed = legacySetting();
      if (seed === true || seed === false) enabled = seed;
    }
  } catch (e) {}
  try { setupMotionWatch(); } catch (e) {}
  try { ensureNative(); } catch (e) {}
  try { autoBind(); } catch (e) {}
  try { syncToggles(); } catch (e) {}
})();

root.CPL_HAPTICS = {
  version: VERSION,
  storageKey: STORE_KEY,
  patterns: freezePatterns(),
  cooldowns: Object.freeze({ global: GLOBAL_CD, hit: CD.hit, loot: CD.loot, combo: CD.combo }),
  play: play,
  cancel: cancel,
  setEnabled: setEnabled,
  isEnabled: isEnabled,
  isSupported: supported,
  status: status
};
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
