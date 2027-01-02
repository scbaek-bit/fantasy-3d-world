/* 📳 팡팡 펫 월드 (PANGPANG PET WORLD) v182 병렬 2 — 전 게임 통합 햅틱·타격감 엔진 (window.CPL.Feel)
   ------------------------------------------------------------------------------------------------
   [#72644] "진동 타격감도 없고" · [#72655] "모든 게임 다 진동 타격감"
   · 독립 신규 모듈 — 기존 번들 11개 무접촉 · index.html 마지막 <script> 1줄 · HTML/CSS 파일 추가 0
   · 진동이 안 느껴지던 원인 3가지를 런타임에서 정면 돌파:
       (1) bundle-v105-168-systems.js CPL_HAPTICS 저수준 게이트가 navigator.vibrate 를 감싸
           전역 60ms + hit 90 / loot 80 / combo 140 쿨다운으로 연타를 조용히 버리던 것
           -> 이 모듈이 원래 navigator.vibrate(프로토타입)를 확보해 자체 게이트로 교체(전역 26ms · 우선순위 인터럽트)
       (2) prefers-reduced-motion: reduce 에서 진동까지 막던 것 -> 진동은 분리(시각 셰이크·플래시만 생략)
       (3) 8/10/12/14ms 단발 패턴이 갤럭시 리니어 모터에서 안 느껴지던 것 -> 22~65ms 묵직한 패턴으로 전면 상향
   · 전 게임 공통 타격감 4종
       haptic(kind)  : tap 14 · hit 22 · crit/combo [24,18,36] · heavy/kill/merge [32,22,48]
                       · hurt/boom [45,25,45] · boss/ult/evo/levelUp [30,20,40,20,65]
       shake(px,ms)  : 활성 캔버스/스테이지에 translate3d 감쇠 마이크로 셰이크 (GPU transform 1회 · blur 0)
       flash(color)  : 화면 가장자리 box-shadow inset 컬러 펄스 (pointer-events:none · opacity 1회 · blur 0)
       hitstop(ms)   : 20~40ms 전역 타격 멈춤 (쿨다운 180ms · rAF 토큰 지연 방식 · 취소 안전)
   · 자동 바인딩(런타임 래핑 · 원본 보존)
       1) navigator.vibrate  -> 자체 게이트 + 기존 8~14ms 직접 호출 패턴을 체감 가능 패턴으로 승격
       2) CPL_HAPTICS.play   -> CPL.Feel 로 라우팅 (hero/dungeon/boss/ult/levelUp/victory)
       3) GameAudio.*        -> hit·hurt·levelup·gate*·bossFanfare·roar·boom·victory·m3Pop·m3Combo·m3Special·m3Bad·arcadeAction
       4) CPL.V96.haptic/sfx/fever/end -> 터치 타이틀(타일 트리오·아쿠아 먹방 등) 전 이벤트
   · 전 게임 명시 연동(본게임 field·dungeon · 팡팡 러시! · 몬스터 웨이브! · 오션 먹방! · 스위트 팡팡! · 타일 트리오!)
   · 공개 API (window.CPL.Feel)
       haptic(kind, opt) / play(kind)   -> boolean   패턴 재생
       pulse(kind, opt) / hit(kind,opt) -> boolean   진동 + 셰이크 + 플래시 (+ opt.hitstop)
       shake(px, ms, opt)               -> boolean
       flash(color, opacity, ms)        -> boolean
       hitstop(ms)                      -> boolean
       setEnabled(bool) / isEnabled()   -> 설정( D.game.settings.vibration · CPL_HAPTICS 와 동기)
       patterns                         -> 동결 패턴 사본
       status()                         -> 상태·통계 스냅샷
       test(kind)                       -> 디버그 훅 (강제 1회 재생 + 상태 반환)
*/
(function (root) {
  'use strict';
  if (!root) return;
  try { if (root.CPL && root.CPL.Feel && root.CPL.Feel.version === '182') return; } catch (e) {}

  var VERSION = '182';
  var GLOBAL_GAP = 26;          /* 전역 최소 간격 — CPL_HAPTICS 60ms 의 절반 이하 */
  var PRIORITY = { tap: 1, hit: 2, merge: 3, kill: 3, heavy: 3, combo: 4, crit: 4, victory: 5, levelUp: 5, evo: 5, hurt: 5, boom: 5, boss: 6, ult: 6 };
  var PATTERNS = {
    tap: 14,
    hit: 22,
    crit: [24, 18, 36],
    combo: [24, 18, 36],
    heavy: [32, 22, 48],
    kill: [32, 22, 48],
    merge: [32, 22, 48],
    hurt: [45, 25, 45],
    boom: [45, 25, 45],
    boss: [30, 20, 40, 20, 65],
    ult: [30, 20, 40, 20, 65],
    evo: [30, 20, 40, 20, 65],
    levelUp: [30, 20, 40, 20, 65],
    victory: [30, 20, 40, 20, 65]
  };
  var KIND_CD = { tap: 34, hit: 38, merge: 55, kill: 55, heavy: 55, combo: 60, crit: 60, victory: 100, levelUp: 100, evo: 100, hurt: 80, boom: 70, boss: 110, ult: 110 };
  var ALIAS = {
    tap: 'tap', click: 'tap', select: 'tap', ui: 'tap', dodge: 'tap',
    hit: 'hit', loot: 'hit', light: 'hit',
    crit: 'crit', critical: 'crit',
    combo: 'combo', chain: 'combo',
    heavy: 'heavy', kill: 'kill', merge: 'merge',
    hurt: 'hurt', boom: 'boom', explode: 'boom', error: 'tap',
    boss: 'boss', bossPhase: 'boss', dinoRoar: 'boss',
    ult: 'ult', od: 'ult', overdrive: 'ult', fever: 'ult',
    evo: 'evo', evolve: 'evo', evolution: 'evo',
    levelUp: 'levelUp', levelup: 'levelUp', level_up: 'levelUp', eggHatch: 'levelUp',
    victory: 'victory', win: 'victory', clear: 'victory'
  };
  /* 기본 시각 타격감(종류별) — opt 로 개별 덮어쓰기 */
  var FX = {
    tap: { shake: 0 },
    hit: { shake: 1.8, shakeMs: 80, flash: null },
    crit: { shake: 4.0, shakeMs: 120, flash: '#ffe6a0', flashOp: 0.14, flashMs: 150 },
    combo: { shake: 3.0, shakeMs: 110, flash: '#bfe4ff', flashOp: 0.12, flashMs: 140 },
    heavy: { shake: 4.6, shakeMs: 130, flash: '#ffd98a', flashOp: 0.14, flashMs: 150 },
    kill: { shake: 3.6, shakeMs: 110, flash: null },
    merge: { shake: 3.2, shakeMs: 110, flash: '#ffe6a0', flashOp: 0.10, flashMs: 130 },
    hurt: { shake: 5.2, shakeMs: 150, flash: '#ff5a4a', flashOp: 0.20, flashMs: 170 },
    boom: { shake: 6.0, shakeMs: 170, flash: '#ffb04a', flashOp: 0.18, flashMs: 170 },
    boss: { shake: 6.0, shakeMs: 180, flash: '#ff8a5a', flashOp: 0.16, flashMs: 180 },
    ult: { shake: 6.0, shakeMs: 180, flash: '#ffe066', flashOp: 0.18, flashMs: 180 },
    evo: { shake: 5.0, shakeMs: 160, flash: '#ffe066', flashOp: 0.16, flashMs: 170 },
    levelUp: { shake: 3.5, shakeMs: 130, flash: '#ffe066', flashOp: 0.14, flashMs: 150 },
    victory: { shake: 3.0, shakeMs: 140, flash: '#ffe066', flashOp: 0.14, flashMs: 150 }
  };
  var LEGACY_SUPPRESS_MS = 70;   /* CPL.Feel 펄스 직후 같은 이벤트의 옛 vibrate 중복 호출 무시 */
  var HITSTOP_CD = 180;

  /* ---------------- 환경 접근 (전부 예외 0 가드) ---------------- */
  function doc() { try { return root.document || (typeof document !== 'undefined' ? document : null); } catch (e) { return null; } }
  function nav() { try { return root.navigator || (typeof navigator !== 'undefined' ? navigator : null); } catch (e) { return null; } }
  function nowMs() { try { return Date.now(); } catch (e) { return 0; } }
  function copyP(p) { return Array.isArray(p) ? p.slice() : p; }
  function isArr(p) { return !!(p && typeof p !== 'string' && typeof p.length === 'number'); }

  /* ---------------- 상태 ---------------- */
  var enabled = true;
  var raw = null;                 /* { fn: 원래 navigator.vibrate, host: navigator } */
  var gateInstalled = false;
  var mql = null;
  var unlocked = false, firstTouchAt = null;
  var lastAnyAt = null, lastPriority = 0, lastKindAt = {}, lastPulseAt = null;
  var last = { kind: null, pattern: null, at: null };
  var stats = {
    calls: 0, played: 0, pulses: 0, unknown: 0,
    blocked: { disabled: 0, cooldown: 0, unsupported: 0, hidden: 0, rejected: 0 },
    legacyCalls: 0, legacyPlayed: 0, legacyBoosted: 0, legacySuppressed: 0,
    legacyBlocked: { disabled: 0, cooldown: 0, rejected: 0 },
    shakes: 0, shakesSkipped: 0, flashes: 0, flashesSkipped: 0,
    hitstops: 0, hitstopsBlocked: 0, byKind: {}, bySrc: {}
  };
  var lastPulse = null, lastShake = null, lastFlash = null, lastHitstop = null, lastLegacy = null;
  var shakeAnim = (typeof WeakMap === 'function') ? new WeakMap() : null;
  var flashEl = null, flashAnim = null;
  var hitstopUntil = 0, lastHitstopAt = null;

  /* ---------------- reduced-motion (진동과 분리 — 시각 효과만 생략) ---------------- */
  function isReducedMotion() {
    try {
      if (mql && typeof mql.matches === 'boolean') return mql.matches;
      if (typeof root.matchMedia === 'function') { var m = root.matchMedia('(prefers-reduced-motion: reduce)'); return !!(m && m.matches); }
    } catch (e) {}
    return false;
  }
  function setupMotionWatch() {
    try {
      if (typeof root.matchMedia !== 'function') return;
      mql = root.matchMedia('(prefers-reduced-motion: reduce)') || null;
      if (mql && typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', function () { try { if (mql.matches) callRaw(0); } catch (e) {} });
      }
    } catch (e) { mql = null; }
  }
  function isHidden() {
    var d = doc(); if (!d) return false;
    try { return d.hidden === true || d.visibilityState === 'hidden'; } catch (e) { return false; }
  }

  /* ---------------- 설정 ---------------- */
  function isEnabled() {
    if (!enabled) return false;
    try { var D = root.CPL; if (D && D.game && D.game.settings && D.game.settings.vibration === false) return false; } catch (e) {}
    try { var H = root.CPL_HAPTICS; if (H && typeof H.isEnabled === 'function' && H.isEnabled() === false) return false; } catch (e) {}
    return true;
  }
  function setEnabled(v) {
    enabled = !!v;
    try { var H = root.CPL_HAPTICS; if (H && typeof H.setEnabled === 'function') H.setEnabled(enabled); } catch (e) {}
    try { var D = root.CPL; if (D && D.game && D.game.settings) D.game.settings.vibration = enabled; } catch (e) {}
    if (!enabled) callRaw(0);
    return enabled;
  }

  /* ---------------- 원래 vibrate 확보 + 자체 게이트 ---------------- */
  function notOurs(fn) { return typeof fn === 'function' && !fn.__cplHapticGate && !fn.__cplFeelGate; }
  function findRaw() {
    var n = nav(); if (!n) return null;
    var cur = null; try { cur = n.vibrate; } catch (e) { cur = null; }
    if (notOurs(cur)) return { fn: cur, host: n };
    /* CPL_HAPTICS(또는 이전 게이트)가 인스턴스에 심은 경우 -> 프로토타입에서 원본을 찾는다 */
    try {
      var p = Object.getPrototypeOf(n);
      while (p) {
        var d = Object.getOwnPropertyDescriptor(p, 'vibrate');
        if (d && notOurs(d.value)) return { fn: d.value, host: n };
        p = Object.getPrototypeOf(p);
      }
    } catch (e) {}
    return null;
  }
  function callRaw(pattern) {
    try {
      if (!raw || typeof raw.fn !== 'function') return false;
      var r = raw.fn.call(raw.host, pattern);
      return r !== false;
    } catch (e) { return false; }
  }
  /* 기존 직접 호출(8~14ms 단발)을 갤럭시 리니어 모터에서 느껴지는 세기로 승격 */
  function boostPattern(p) {
    if (typeof p === 'number') {
      if (!isFinite(p) || p <= 0) return 0;
      if (p <= 9) return 16;
      if (p <= 15) return 22;
      if (p <= 24) return 28;
      if (p <= 39) return [32, 22, 46];
      var a = Math.min(70, Math.max(40, Math.round(p)));
      return [a, 24, a];
    }
    if (isArr(p)) {
      var src = Array.prototype.slice.call(p);
      if (!src.length) return 0;
      var out = [];
      for (var i = 0; i < src.length; i++) {
        var v = Number(src[i]); if (!isFinite(v)) v = 0;
        if (i % 2 === 0) out.push(Math.max(20, Math.min(70, Math.round(v))));
        else out.push(Math.max(18, Math.min(60, Math.round(v || 18))));
      }
      return out;
    }
    return p;
  }
  function installGate() {
    var n = nav(); if (!n) return false;
    var gate = function (pattern) {
      try {
        if (pattern === 0 || pattern == null) return callRaw(0);
        stats.legacyCalls++;
        if (!isEnabled()) { stats.legacyBlocked.disabled++; return false; }
        var now = nowMs();
        if (lastPulseAt != null && now - lastPulseAt < LEGACY_SUPPRESS_MS) { stats.legacySuppressed++; return false; }
        if (lastAnyAt != null && now - lastAnyAt < GLOBAL_GAP) { stats.legacyBlocked.cooldown++; return false; }
        var boosted = boostPattern(pattern);
        var ok = callRaw(boosted);
        if (!ok) { stats.legacyBlocked.rejected++; return false; }
        lastAnyAt = now; lastPriority = Math.max(lastPriority, 2); lastPulseAt = null;
        stats.legacyPlayed++; if (boosted !== pattern) stats.legacyBoosted++;
        lastLegacy = { at: now, input: copyP(pattern), output: copyP(boosted) };
        return true;
      } catch (e) { return false; }
    };
    gate.__cplFeelGate = true;
    try { n.vibrate = gate; gateInstalled = (n.vibrate === gate); }
    catch (e) {
      try { Object.defineProperty(n, 'vibrate', { value: gate, configurable: true, writable: true }); gateInstalled = (n.vibrate === gate); }
      catch (e2) { gateInstalled = false; }
    }
    return gateInstalled;
  }

  /* ---------------- 종류 해석 ---------------- */
  function resolveKind(kind) {
    if (typeof kind !== 'string') return null;
    if (Object.prototype.hasOwnProperty.call(PATTERNS, kind)) return kind;
    var k = kind.replace(/^\s+|\s+$/g, '');
    if (Object.prototype.hasOwnProperty.call(PATTERNS, k)) return k;
    var lk = k.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(ALIAS, lk)) return ALIAS[lk];
    for (var a in ALIAS) { if (Object.prototype.hasOwnProperty.call(ALIAS, a) && a.toLowerCase() === lk) return ALIAS[a]; }
    return null;
  }
  function recordSrc(src) { if (!src) return; stats.bySrc[src] = (stats.bySrc[src] || 0) + 1; }

  /* ---------------- 진동 ---------------- */
  function haptic(kind, opt) {
    opt = opt || {};
    var k = resolveKind(kind);
    if (!k) { stats.unknown++; return false; }
    stats.calls++; stats.byKind[k] = (stats.byKind[k] || 0) + 1;
    recordSrc(opt.src);
    if (opt.haptic === false) return false;
    if (!isEnabled()) { stats.blocked.disabled++; return false; }
    if (!raw) { stats.blocked.unsupported++; return false; }
    if (isHidden() && !opt.force) { stats.blocked.hidden++; return false; }
    var now = nowMs(), pr = PRIORITY[k] || 1;
    if (!opt.force) {
      if (lastAnyAt != null && now - lastAnyAt < GLOBAL_GAP && pr <= lastPriority) { stats.blocked.cooldown++; return false; }
      var kcd = KIND_CD[k] || 40;
      if (lastKindAt[k] != null && now - lastKindAt[k] < kcd && pr <= lastPriority) { stats.blocked.cooldown++; return false; }
    }
    var pat = (opt.pattern != null) ? opt.pattern : PATTERNS[k];
    var arg = Array.isArray(pat) ? pat.slice() : pat;
    var ok = callRaw(arg);
    if (!ok) { stats.blocked.rejected++; return false; }
    lastAnyAt = now; lastPriority = pr; lastKindAt[k] = now; lastPulseAt = now;
    last.kind = k; last.pattern = copyP(arg); last.at = now;
    stats.played++;
    return true;
  }

  /* ---------------- 마이크로 셰이크 (translate3d · blur 0) ---------------- */
  function activeTarget() {
    var d = doc(); if (!d) return null;
    try {
      var W = root.CPL && root.CPL.W;
      if (W && W.arcade && W.arcade.active) {
        var ap = d.getElementById('arcadePlay');
        if (ap) {
          var cvs = ap.querySelectorAll ? ap.querySelectorAll('canvas') : [];
          for (var i = 0; i < cvs.length; i++) { var cv = cvs[i]; if (cv && (cv.width || cv.height)) return cv; }
          if (cvs.length) return cvs[0];
          var board = d.getElementById('m3Board'); if (board) return board;
          return ap;
        }
      }
    } catch (e) {}
    try { return d.getElementById('scene'); } catch (e) { return null; }
  }
  function shake(px, ms, opt) {
    px = Math.max(0, +px || 0); ms = Math.max(30, Math.min(400, +ms || 100));
    if (px <= 0) return false;
    if (isReducedMotion()) { stats.shakesSkipped++; return false; }
    var el = (opt && opt.target) || activeTarget();
    if (!el || typeof el.animate !== 'function') { stats.shakesSkipped++; return false; }
    try {
      if (shakeAnim) { var prev = shakeAnim.get(el); if (prev && typeof prev.cancel === 'function') { try { prev.cancel(); } catch (e0) {} } }
      var steps = 4, frames = [{ transform: 'translate3d(0px,0px,0px)' }];
      for (var i = 1; i <= steps; i++) {
        var k = 1 - i / (steps + 1); if (k < 0.05) k = 0.05;
        var dx = (Math.random() * 2 - 1) * px * k, dy = (Math.random() * 2 - 1) * px * k;
        frames.push({ transform: 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0px)', offset: i / (steps + 1) });
      }
      frames.push({ transform: 'translate3d(0px,0px,0px)' });
      var a = el.animate(frames, { duration: ms, easing: 'ease-out' });
      if (shakeAnim) shakeAnim.set(el, a);
      stats.shakes++; lastShake = { px: px, ms: ms, at: nowMs(), target: (el.id || el.tagName || 'el') };
      return true;
    } catch (e) { stats.shakesSkipped++; return false; }
  }

  /* ---------------- 가장자리 컬러 플래시 (inset box-shadow · blur 0 · pointer-events none) ---------------- */
  function hexToRgba(color, a) {
    try {
      var c = String(color || '').replace(/^\s+|\s+$/g, '');
      var m = /^#([0-9a-f]{3})$/i.exec(c);
      if (m) { var h3 = m[1]; return 'rgba(' + parseInt(h3[0] + h3[0], 16) + ',' + parseInt(h3[1] + h3[1], 16) + ',' + parseInt(h3[2] + h3[2], 16) + ',' + a + ')'; }
      m = /^#([0-9a-f]{6})$/i.exec(c);
      if (m) { var h6 = m[1]; return 'rgba(' + parseInt(h6.slice(0, 2), 16) + ',' + parseInt(h6.slice(2, 4), 16) + ',' + parseInt(h6.slice(4, 6), 16) + ',' + a + ')'; }
      if (/^rgba?\(/.test(c)) return c;
    } catch (e) {}
    return 'rgba(255,255,255,' + a + ')';
  }
  function ensureFlashEl() {
    var d = doc(); if (!d || !d.body || typeof d.createElement !== 'function') return null;
    try {
      if (flashEl && flashEl.isConnected !== false) return flashEl;
      var el = d.getElementById('cplFeelFlash');
      if (!el) {
        el = d.createElement('div'); el.id = 'cplFeelFlash'; el.setAttribute('aria-hidden', 'true');
        el.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:9998;opacity:0;will-change:opacity;';
        d.body.appendChild(el);
      }
      flashEl = el; return el;
    } catch (e) { return null; }
  }
  function flash(color, opacity, ms) {
    if (isReducedMotion()) { stats.flashesSkipped++; return false; }
    opacity = Math.max(0.02, Math.min(0.5, +opacity || 0.15));
    ms = Math.max(60, Math.min(500, +ms || 160));
    color = color || '#ffffff';
    var el = ensureFlashEl(); if (!el) return false;
    try {
      el.style.boxShadow = 'inset 0 0 0 4px ' + color + ', inset 0 0 0 12px ' + hexToRgba(color, 0.35);
      if (flashAnim && typeof flashAnim.cancel === 'function') { try { flashAnim.cancel(); } catch (e0) {} }
      if (typeof el.animate === 'function') flashAnim = el.animate([{ opacity: 0 }, { opacity: opacity, offset: 0.22 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
      else { el.style.opacity = String(opacity); setTimeout(function () { try { el.style.opacity = '0'; } catch (e1) {} }, Math.round(ms * 0.35)); }
      stats.flashes++; lastFlash = { color: color, opacity: opacity, ms: ms, at: nowMs() };
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- 히트스톱 (20~40ms · 쿨다운 180ms · rAF 토큰 지연) ---------------- */
  var rafRaw = null, cafRaw = null, rafQueue = null, rafSeq = 0, rafGateOn = false;
  function installRafGate() {
    try {
      if (typeof root.requestAnimationFrame !== 'function') return false;
      if (root.requestAnimationFrame.__cplFeelRaf) { rafGateOn = true; return true; }
      rafRaw = root.requestAnimationFrame.bind(root);
      cafRaw = typeof root.cancelAnimationFrame === 'function' ? root.cancelAnimationFrame.bind(root) : null;
      rafQueue = {};
      var wrapped = function (cb) {
        try {
          if (nowMs() < hitstopUntil && typeof cb === 'function') {
            var tok = -(1000000 + (++rafSeq));
            var rec = { timer: 0, rafId: null, cb: cb, cancelled: false };
            rafQueue[tok] = rec;
            var wait = Math.max(0, hitstopUntil - nowMs());
            rec.timer = setTimeout(function () {
              rec.timer = 0;
              try {
                if (rec.cancelled) { delete rafQueue[tok]; return; }
                rec.rafId = rafRaw(function (ts) { delete rafQueue[tok]; rec.cb(ts); });
              } catch (e) { delete rafQueue[tok]; }
            }, wait);
            return tok;
          }
        } catch (e) {}
        return rafRaw(cb);
      };
      wrapped.__cplFeelRaf = true;
      var wrappedCaf = function (id) {
        try {
          if (typeof id === 'number' && id <= -1000000 && rafQueue && rafQueue[id]) {
            var rec = rafQueue[id]; rec.cancelled = true;
            if (rec.timer) { clearTimeout(rec.timer); rec.timer = 0; }
            if (rec.rafId != null && cafRaw) { try { cafRaw(rec.rafId); } catch (e0) {} }
            delete rafQueue[id];
            return;
          }
        } catch (e) {}
        if (cafRaw) return cafRaw(id);
      };
      wrappedCaf.__cplFeelCaf = true;
      root.requestAnimationFrame = wrapped;
      if (typeof root.cancelAnimationFrame === 'function') root.cancelAnimationFrame = wrappedCaf;
      rafGateOn = true;
      return true;
    } catch (e) { rafGateOn = false; return false; }
  }
  function hitstop(ms) {
    ms = +ms || 24; ms = Math.max(12, Math.min(60, ms));
    var now = nowMs();
    if (lastHitstopAt != null && now - lastHitstopAt < HITSTOP_CD) { stats.hitstopsBlocked++; return false; }
    lastHitstopAt = now; hitstopUntil = Math.max(hitstopUntil, now + ms);
    stats.hitstops++; lastHitstop = { ms: ms, at: now };
    try { if (typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') root.dispatchEvent(new root.CustomEvent('cpl-feel-hitstop', { detail: { ms: ms } })); } catch (e) {}
    return true;
  }

  /* ---------------- 통합 펄스 ---------------- */
  function pulse(kind, opt) {
    opt = opt || {};
    var k = resolveKind(kind) || 'tap';
    var fx = FX[k] || FX.tap;
    var he = (opt.haptic === false) ? false : haptic(k, opt);
    var shPx = (opt.shake != null) ? +opt.shake : (fx.shake || 0);
    var shMs = (opt.shakeMs != null) ? +opt.shakeMs : (fx.shakeMs || 100);
    var fl = (opt.flash !== undefined) ? opt.flash : fx.flash;
    var flOp = (opt.flashOp != null) ? +opt.flashOp : (fx.flashOp || 0.15);
    var flMs = (opt.flashMs != null) ? +opt.flashMs : (fx.flashMs || 150);
    var didShake = false, didFlash = false, didStop = false;
    if (shPx > 0) didShake = shake(shPx, shMs, opt);
    if (fl) didFlash = flash(fl === true ? '#ffffff' : fl, flOp, flMs);
    if (opt.hitstop > 0) didStop = hitstop(opt.hitstop);
    if (he || didShake || didFlash || didStop) {
      stats.pulses++;
      lastPulse = { kind: k, src: opt.src || null, at: nowMs(), haptic: he, shake: didShake, flash: didFlash, hitstop: didStop };
    }
    return !!(he || didShake || didFlash || didStop);
  }

  /* ---------------- 런타임 래핑 헬퍼 ---------------- */
  function wrapMethod(obj, name, before) {
    try {
      if (!obj || typeof obj[name] !== 'function' || obj[name].__cplFeelWrap) return false;
      var orig = obj[name];
      var wrapped = function () {
        var args = arguments;
        try { before(args, this); } catch (e) {}
        return orig.apply(this, args);
      };
      wrapped.__cplFeelWrap = true; wrapped.__cplFeelOrig = orig;
      obj[name] = wrapped;
      return true;
    } catch (e) { return false; }
  }

  /* 1) CPL_HAPTICS.play 라우팅 — hero/dungeon/boss/ult/levelUp/victory 호출을 새 패턴+시각 타격감으로 */
  function hookLegacyHaptics() {
    var H = root.CPL_HAPTICS; if (!H || H.__cplFeelHooked) return false;
    var MAP = { tap: 'tap', hit: 'hit', crit: 'crit', dodge: 'tap', loot: 'hit', combo: 'combo', eggHatch: 'levelUp', dinoRoar: 'boss', levelUp: 'levelUp', bossPhase: 'boss', victory: 'victory' };
    try {
      H.play = function (kind) {
        try {
          var kk = String(kind == null ? '' : kind);
          var key = Object.prototype.hasOwnProperty.call(MAP, kk) ? MAP[kk] : null;
          if (!key) { var lk = kk.toLowerCase(); for (var k in MAP) { if (Object.prototype.hasOwnProperty.call(MAP, k) && k.toLowerCase() === lk) { key = MAP[k]; break; } } }
          return pulse(key || 'tap', { src: 'cplh.' + kk });
        } catch (e) { return false; }
      };
      H.cancel = function () { try { return callRaw(0); } catch (e) { return false; } };
      H.__cplFeelHooked = true;
      return true;
    } catch (e) { return false; }
  }

  /* 2) GameAudio 메서드 — 본게임/던전/러시/웨이브/스위트 팡팡 핵심 타격 이벤트 */
  function hookGameAudio() {
    var GA = root.GameAudio; if (!GA || GA.__cplFeelHooked) return false;
    wrapMethod(GA, 'hit', function (a) { pulse(a[0] ? 'crit' : 'hit', { src: 'ga.hit' }); });
    wrapMethod(GA, 'hurt', function () { pulse('hurt', { src: 'ga.hurt' }); });
    wrapMethod(GA, 'levelup', function () { pulse('levelUp', { src: 'ga.levelup' }); });
    wrapMethod(GA, 'gateGood', function () { pulse('combo', { src: 'ga.gateGood' }); });
    wrapMethod(GA, 'gateMul', function () { pulse('crit', { src: 'ga.gateMul' }); });
    wrapMethod(GA, 'gateBad', function () { pulse('tap', { src: 'ga.gateBad', shake: 2.4, shakeMs: 90 }); });
    wrapMethod(GA, 'gateJoin', function () { pulse('tap', { src: 'ga.gateJoin' }); });
    wrapMethod(GA, 'bossFanfare', function () { pulse('boss', { src: 'ga.bossFanfare' }); });
    wrapMethod(GA, 'roar', function () { pulse('boss', { src: 'ga.roar', shake: 5 }); });
    wrapMethod(GA, 'boom', function () { pulse('boom', { src: 'ga.boom' }); });
    wrapMethod(GA, 'victory', function () { pulse('victory', { src: 'ga.victory' }); });
    wrapMethod(GA, 'jingleWin', function () { pulse('victory', { src: 'ga.jingleWin' }); });
    wrapMethod(GA, 'm3Bad', function () { pulse('tap', { src: 'ga.m3Bad', shake: 2.2, shakeMs: 80 }); });
    wrapMethod(GA, 'm3Swap', function () { pulse('tap', { src: 'ga.m3Swap' }); });
    wrapMethod(GA, 'm3Pop', function (a) {
      var chain = Math.max(1, +(a[0] || 1)), cnt = Math.max(3, +(a[1] || 3));
      var k = (chain >= 2) ? ((cnt >= 4 || chain >= 3) ? 'crit' : 'combo') : (cnt >= 5 ? 'crit' : (cnt === 4 ? 'heavy' : 'hit'));
      pulse(k, { src: 'ga.m3Pop', chain: chain, match: cnt });
    });
    wrapMethod(GA, 'm3Combo', function (a) { var n = Math.max(2, +(a[0] || 2)); pulse(n >= 4 ? 'crit' : 'combo', { src: 'ga.m3Combo' }); });
    wrapMethod(GA, 'm3Special', function (a) { pulse('boom', { src: 'ga.m3Special', kind: (a && a[0]) || null }); });
    wrapMethod(GA, 'arcadeAction', function (a) {
      var id = String(a[0] || '');
      if (id === 'tilePick') pulse('tap', { src: 'ga.arcadeAction.tilePick' });
      else if (id === 'tileMatch') { var n = +(a[1] || 1); pulse(n >= 4 ? 'crit' : 'heavy', { src: 'ga.arcadeAction.tileMatch' }); }
      else if (id === 'lineClear' || id === 'blockClear') pulse('heavy', { src: 'ga.arcadeAction.' + id });
    });
    try { GA.__cplFeelHooked = true; } catch (e) {}
    return true;
  }

  /* 3) V96 터치 타이틀(타일 트리오·아쿠아 먹방·블록 등) 공통 훅 */
  function kindFromMs(ms) {
    if (isArr(ms)) {
      var sum = 0; for (var i = 0; i < ms.length; i++) sum += (+ms[i] || 0);
      if (sum >= 100) return 'boss';
      if (sum >= 50) return 'heavy';
      if (sum >= 30) return 'combo';
      if (sum >= 14) return 'hit';
      return 'tap';
    }
    var v = +ms || 0;
    if (v <= 6) return 'tap';
    if (v <= 12) return 'hit';
    if (v <= 20) return 'combo';
    if (v <= 30) return 'heavy';
    return 'boss';
  }
  function hookV96() {
    var V = (root.CPL && root.CPL.V96) || root.V96; if (!V || V.__cplFeelHooked) return false;
    wrapMethod(V, 'haptic', function (a) {
      var ms = a[0], k = kindFromMs(ms);
      var sh = k === 'tap' ? 0 : (k === 'hit' ? 1.6 : (k === 'combo' ? 2.4 : 3.2));
      pulse(k, { src: 'v96.haptic', shake: sh, shakeMs: 80 });
    });
    wrapMethod(V, 'sfx', function (a) {
      var name = String(a[0] || '').toLowerCase();
      if (name === 'action:tilepick') pulse('tap', { src: 'v96.sfx.tilePick' });
      else if (name === 'action:tilematch') { var n = +(a[1] || 1); pulse(n >= 4 ? 'crit' : 'heavy', { src: 'v96.sfx.tileMatch' }); }
      else if (name === 'err') pulse('tap', { src: 'v96.sfx.err', shake: 2.2, shakeMs: 80, flash: '#ff5a4a', flashOp: 0.10, flashMs: 120 });
      else if (name === 'fever') pulse('crit', { src: 'v96.sfx.fever' });
      else if (name === 'jingle') pulse('combo', { src: 'v96.sfx.jingle' });
      else if (name === 'action:blockclear') pulse('heavy', { src: 'v96.sfx.blockClear' });
    });
    wrapMethod(V, 'fever', function () { pulse('evo', { src: 'v96.fever' }); });
    wrapMethod(V, 'end', function (a) {
      var id = String(a[0] || ''), res = a[2] || {};
      if (res.win) pulse('victory', { src: 'v96.end.win.' + id });
      else if (String(res.outcome || '') === 'eaten') pulse('hurt', { src: 'v96.end.eaten.' + id });
      else pulse('hurt', { src: 'v96.end.lose.' + id, shake: 4, flashOp: 0.15 });
    });
    try { V.__cplFeelHooked = true; } catch (e) {}
    return true;
  }

  function hookAll() {
    try { hookLegacyHaptics(); } catch (e) {}
    try { hookGameAudio(); } catch (e) {}
    try { hookV96(); } catch (e) {}
  }

  /* ---------------- 첫 터치 언락 (모바일 Chrome vibrate 사용자 활성화) ---------------- */
  function onFirstTouch() {
    try { if (!unlocked) { unlocked = true; firstTouchAt = nowMs(); } } catch (e) {}
    hookAll();
    var d = doc();
    try { if (d) d.removeEventListener('pointerdown', onFirstTouch, true); } catch (e) {}
  }
  function bindFirstTouch() {
    try {
      var d = doc(); if (!d || typeof d.addEventListener !== 'function') return;
      d.addEventListener('pointerdown', onFirstTouch, { capture: true, passive: true });
    } catch (e) {
      try { var d2 = doc(); d2 && d2.addEventListener('pointerdown', onFirstTouch, true); } catch (e2) {}
    }
  }

  /* ---------------- 상태/테스트 ---------------- */
  function freezePatterns() {
    var out = {};
    for (var k in PATTERNS) { if (Object.prototype.hasOwnProperty.call(PATTERNS, k)) { var p = PATTERNS[k]; out[k] = Array.isArray(p) ? Object.freeze(p.slice()) : p; } }
    return Object.freeze(out);
  }
  function status() {
    hookAll();
    return {
      version: VERSION,
      enabled: isEnabled(),
      supported: !!raw,
      gateInstalled: gateInstalled,
      unlocked: unlocked,
      firstTouchAt: firstTouchAt,
      reducedMotion: isReducedMotion(),
      hidden: isHidden(),
      rafGate: rafGateOn,
      patterns: (function () { var o = {}; for (var k in PATTERNS) if (Object.prototype.hasOwnProperty.call(PATTERNS, k)) o[k] = copyP(PATTERNS[k]); return o; })(),
      cooldowns: { globalGap: GLOBAL_GAP, kind: KIND_CD, hitstop: HITSTOP_CD },
      last: { kind: last.kind, pattern: copyP(last.pattern), at: last.at },
      lastPulse: lastPulse ? { kind: lastPulse.kind, src: lastPulse.src, at: lastPulse.at, haptic: lastPulse.haptic, shake: lastPulse.shake, flash: lastPulse.flash, hitstop: lastPulse.hitstop } : null,
      lastShake: lastShake ? { px: lastShake.px, ms: lastShake.ms, target: lastShake.target, at: lastShake.at } : null,
      lastFlash: lastFlash ? { color: lastFlash.color, opacity: lastFlash.opacity, ms: lastFlash.ms, at: lastFlash.at } : null,
      lastHitstop: lastHitstop ? { ms: lastHitstop.ms, at: lastHitstop.at } : null,
      lastLegacy: lastLegacy ? { input: copyP(lastLegacy.input), output: copyP(lastLegacy.output) } : null,
      stats: {
        calls: stats.calls, played: stats.played, pulses: stats.pulses, unknown: stats.unknown,
        blocked: { disabled: stats.blocked.disabled, cooldown: stats.blocked.cooldown, unsupported: stats.blocked.unsupported, hidden: stats.blocked.hidden, rejected: stats.blocked.rejected },
        legacyCalls: stats.legacyCalls, legacyPlayed: stats.legacyPlayed, legacyBoosted: stats.legacyBoosted, legacySuppressed: stats.legacySuppressed,
        legacyBlocked: { disabled: stats.legacyBlocked.disabled, cooldown: stats.legacyBlocked.cooldown, rejected: stats.legacyBlocked.rejected },
        shakes: stats.shakes, shakesSkipped: stats.shakesSkipped, flashes: stats.flashes, flashesSkipped: stats.flashesSkipped,
        hitstops: stats.hitstops, hitstopsBlocked: stats.hitstopsBlocked,
        byKind: (function () { var o = {}; for (var k in stats.byKind) o[k] = stats.byKind[k]; return o; })(),
        bySrc: (function () { var o = {}; for (var s in stats.bySrc) o[s] = stats.bySrc[s]; return o; })()
      }
    };
  }
  function test(kind) {
    hookAll();
    var wanted = kind || 'hit';
    var rk = resolveKind(wanted) || 'hit';
    var played = haptic(rk, { force: true, src: 'feel.test' });
    return {
      ok: !!played, version: VERSION, kind: rk, pattern: copyP(PATTERNS[rk]),
      played: !!played, supported: !!raw, enabled: isEnabled(),
      unlocked: unlocked, reducedMotion: isReducedMotion(), hidden: isHidden(),
      lastLegacy: lastLegacy ? { input: copyP(lastLegacy.input), output: copyP(lastLegacy.output) } : null
    };
  }
  function cancel() { try { return callRaw(0); } catch (e) { return false; } }

  /* ---------------- 초기화 ---------------- */
  try { setupMotionWatch(); } catch (e) {}
  try { raw = findRaw(); } catch (e) { raw = null; }
  try { if (raw) installGate(); } catch (e) {}
  try { installRafGate(); } catch (e) {}
  try { bindFirstTouch(); } catch (e) {}
  try { hookAll(); } catch (e) {}

  root.CPL = root.CPL || {};
  root.CPL.Feel = {
    version: VERSION,
    patterns: freezePatterns(),
    cooldowns: Object.freeze({ globalGap: GLOBAL_GAP, kind: Object.freeze({ tap: KIND_CD.tap, hit: KIND_CD.hit, crit: KIND_CD.crit, combo: KIND_CD.combo, heavy: KIND_CD.heavy, hurt: KIND_CD.hurt, boom: KIND_CD.boom, boss: KIND_CD.boss, ult: KIND_CD.ult, evo: KIND_CD.evo, levelUp: KIND_CD.levelUp, victory: KIND_CD.victory }), hitstop: HITSTOP_CD }),
    haptic: haptic,
    play: haptic,
    pulse: pulse,
    hit: pulse,
    shake: shake,
    flash: flash,
    hitstop: hitstop,
    cancel: cancel,
    setEnabled: setEnabled,
    isEnabled: isEnabled,
    status: status,
    test: test,
    _internals: {
      isReducedMotion: isReducedMotion,
      activeTarget: activeTarget,
      boostPattern: boostPattern,
      kindFromMs: kindFromMs,
      hasRaw: function () { return !!raw; },
      gateInstalled: function () { return gateInstalled; }
    }
  };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
