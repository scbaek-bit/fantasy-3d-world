/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v113 — 실기기 성능·누수 자동 감시 진단 HUD (window.CPL_PERF)
   petland-lowspec.js 바로 다음에 드롭인(다른 파일 수정 0 · 외부 CSS 0 · 인라인 스타일만). 제공 기능:
   1) 초경량 링버퍼 프로파일러(GC 0 · 프레임 영향 < 0.05ms)
      · 최근 120프레임: fps · avgMs(프레임 간격 평균) · p95Ms · maxMs · jankCount(>50ms) · longFrames(>100ms) · cpuAvgMs/cpuP95Ms(render 호출 CPU 시간)
      · renderer.info 자동 탐지: calls · tris · points · lines · textures · geometries · programs
      · JS Heap(performance.memory, 지원 시) · 환경(UA·DPR·뷰포트·코어·메모리)
   2) 자동 누수 급증 감시기
      · 10초 윈도우별 textures/geometries 추세 기록(trend, 최근 30윈도우)
      · 3연속 급증(윈도우마다 +40 이상) → leakAlerts 기록 + 선택 콜백 onLeak(report)
      · CPL_LOWSPEC 자동 등급(tier·mode·dpr·avgFps…) 상태를 통합 스냅샷에 포함
   3) 콤팩트 진단 오버레이 (?debug=1 또는 CPL_PERF.toggle()/show())
      · 평소엔 완전 숨김(DOM·타이머 0, 유저 화면 방해 0)
      · 표시 시에만 좌하단 초슬림 무테두리 60% 알약: `FPS · p95 · Calls · Tex · Tier` + 1탭 `복사`(리포트 JSON 클립보드)
      · localStorage 키 `cpl-perf-hud-v1` 에 표시 상태 저장 · 모든 API/DOM/WebGL 부재 시에도 예외 0

   API (window.CPL_PERF · window.CPL.PERF):
     CPL_PERF.show() / hide() / toggle() / isVisible()
     CPL_PERF.snapshot()            통합 스냅샷(위 1~3 전부)
     CPL_PERF.copy()                리포트 JSON 클립보드 복사 → Promise<boolean>
     CPL_PERF.leakAlerts            누수 급증 알림 배열(복사본)
     CPL_PERF.onLeak = fn           누수 알림 콜백 fn(report) · CPL_PERF.setLeakCallback(fn)
     CPL_PERF.trend()               10초 윈도우 추세 배열(복사본)
     CPL_PERF.attach(renderer, name) 추가 렌더러(미니게임 등) 수동 계측
     CPL_PERF.configure({ leakWindowMs, leakThreshold, leakStreak, onLeak, hudRefreshMs, … })
     CPL_PERF.reset()
   통합(1줄): <script src="js/petland-perf-hud.js?v=144"></script> 를 petland-lowspec.js <script> 바로 다음에 추가 */
window.CPL = window.CPL || {};
(function (D) {
'use strict';
if (window.CPL_PERF && window.CPL_PERF.ready) return; /* 중복 로드 가드(이중 래핑 방지) */

var VERSION = 'v113-perf-hud-1';
var STORE_KEY = 'cpl-perf-hud-v1';
var HUD_ID = 'cpl-perf-hud';

/* ---------- 상수 (테스트/튜닝용으로 _internals.TUNE 으로도 접근) ---------- */
var TUNE = {
  ringCap: 128,          /* 링버퍼 용량(2의 거듭제곱) */
  windowFrames: 120,     /* 통계 창 = 최근 120프레임 */
  jankMs: 50,            /* > 50ms = jank */
  longMs: 100,           /* > 100ms = long frame */
  gapResetMs: 3000,      /* 3초 초과 프레임 공백 = 일시정지·백그라운드 복귀 → 표본 제외 */
  sameFrameMs: 1,        /* 1ms 안의 연속 render 호출 = 같은 프레임(멀티패스·이중 렌더러)으로 합산 */
  leakWindowMs: 10000,   /* 누수 추세 윈도우 10초 */
  leakThreshold: 40,     /* 윈도우당 급증 기준(+40 이상) */
  leakStreak: 3,         /* 3연속 급증 시 알림 */
  leakTrendCap: 30,      /* 추세 보관 윈도우 수 */
  leakAlertCap: 20,      /* 알림 보관 수 */
  heapCheckMs: 1000,     /* performance.memory 읽기 스로틀 */
  hudRefreshMs: 250,     /* 알약 갱신 주기(표시 중에만) */
  copyFeedbackMs: 1200,  /* 복사됨 표시 시간 */
  discoverMs: 1000       /* 렌더러 자동 탐지 주기 */
};

/* ---------- 시계·유틸 ---------- */
var _perf = null;
try { if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') _perf = performance; } catch (e0) {}
if (!_perf) { try { if (window.performance && typeof window.performance.now === 'function') _perf = window.performance; } catch (e1) {} }
function nowMs() { try { return _perf ? _perf.now() : Date.now(); } catch (e) { return Date.now(); } }
function wallNow() { try { return Date.now(); } catch (e) { return 0; } }
function round(v, d) { var m = Math.pow(10, d == null ? 1 : d); return Math.round((+v || 0) * m) / m; }
function unrefTimer(t) { try { if (t && typeof t.unref === 'function') t.unref(); } catch (e) {} }
function setIntervalSafe(fn, ms) {
  if (typeof fn !== 'function') return 0;
  try { if (typeof setInterval === 'function') { var t = setInterval(fn, ms); unrefTimer(t); return t || 0; } } catch (e) {}
  return 0;
}
function clearIntervalSafe(t) { try { if (t && typeof clearInterval === 'function') clearInterval(t); } catch (e) {} }
function setTimeoutSafe(fn, ms) {
  try { if (typeof setTimeout === 'function') { var t = setTimeout(fn, ms); unrefTimer(t); return t || 0; } } catch (e) {}
  return 0;
}
function clearTimeoutSafe(t) { try { if (t && typeof clearTimeout === 'function') clearTimeout(t); } catch (e) {} }
function getNavigator() {
  try { if (typeof navigator !== 'undefined' && navigator) return navigator; } catch (e0) {}
  try { if (window.navigator) return window.navigator; } catch (e1) {}
  return null;
}
function hasDom() { try { return (typeof document !== 'undefined') && !!document && typeof document.createElement === 'function'; } catch (e) { return false; } }

/* ---------- 상태 ---------- */
var S = {
  ready: false,
  entries: [],          /* [{ renderer, name, orig, wrapped, live, secondary, auto }] */
  active: null,         /* 마지막으로 프레임을 시작한 렌더러 엔트리 */
  memEntry: null,       /* 현재 textures/geometries 를 읽고 있는 렌더러(메모리 값은 렌더러별) */
  lastFrameStart: -1,   /* -1 = 아직 프레임 없음(0 도 유효한 시각이므로 별도 센티널) */
  accCalls: 0, accTris: 0, accPoints: 0, accLines: 0, accCpu: 0,   /* 현재 프레임 누적(멀티패스 합산) */
  framesTotal: 0,
  hidden: false,
  hudVisible: false,
  hudEl: null, hudTxt: null, hudBtn: null,
  hudTimer: 0, copyTimer: 0, discoverTimer: 0,
  hudTimerMs: 0,
  domReadyHooked: false, visBound: false, disposed: false,
  onLeak: null,
  lastError: null,
  startedAt: wallNow()
};

/* ---------- 최신 renderer.info (매 프레임 갱신, 할당 0) ---------- */
var info = { calls: 0, tris: 0, points: 0, lines: 0, textures: 0, geometries: 0, programs: 0 };

/* ---------- JS Heap 캐시 ---------- */
var heap = { supported: false, usedMB: 0, totalMB: 0, limitMB: 0, pct: 0, readAt: 0 };

/* ---------- 프레임 링버퍼 (매 프레임 할당 0) ---------- */
var RING_MASK = TUNE.ringCap - 1;
var dtBuf = new Float64Array(TUNE.ringCap);    /* 프레임 간격 ms */
var cpuBuf = new Float64Array(TUNE.ringCap);   /* render 호출 CPU ms */
var rbHead = 0, rbLen = 0;
var scratchA = new Float64Array(TUNE.ringCap); /* p95 계산용(할당 0) */
var scratchB = new Float64Array(TUNE.ringCap);
var win = { frames: 0, fps: 0, avgMs: 0, p95Ms: 0, maxMs: 0, jankCount: 0, longFrames: 0, cpuAvgMs: 0, cpuP95Ms: 0 };

/* ---------- 누수 감시 상태 ---------- */
var leak = {
  winStart: 0,
  prevTex: 0, prevGeo: 0,
  hasBaseline: false,
  streakTex: 0, streakGeo: 0,
  trend: [],
  alerts: []
};

/* ================================================================== 1) 링버퍼·통계 */
function pushSample(dt, cpu) {
  dtBuf[rbHead] = dt;
  cpuBuf[rbHead] = cpu > 0 ? cpu : 0;
  rbHead = (rbHead + 1) & RING_MASK;
  if (rbLen < TUNE.ringCap) rbLen++;
  S.framesTotal++;
}

/* 120개 소규모 삽입 정렬(할당 0) */
function sortSmall(a, n) {
  for (var i = 1; i < n; i++) {
    var v = a[i], j = i - 1;
    while (j >= 0 && a[j] > v) { a[j + 1] = a[j]; j--; }
    a[j + 1] = v;
  }
}

/* 최근 min(rbLen, windowFrames) 프레임 통계를 win 에 계산(공유 객체 · 할당 0) */
function computeWindow() {
  var cap = TUNE.ringCap;
  var n = rbLen < TUNE.windowFrames ? rbLen : TUNE.windowFrames;
  win.frames = n;
  if (n <= 0) {
    win.fps = 0; win.avgMs = 0; win.p95Ms = 0; win.maxMs = 0;
    win.jankCount = 0; win.longFrames = 0; win.cpuAvgMs = 0; win.cpuP95Ms = 0;
    return win;
  }
  var sum = 0, csum = 0, mx = 0, jank = 0, lng = 0;
  var idx = rbHead - 1;
  for (var k = 0; k < n; k++) {
    if (idx < 0) idx += cap;
    var v = dtBuf[idx], c = cpuBuf[idx];
    scratchA[k] = v; scratchB[k] = c;
    sum += v; csum += c;
    if (v > mx) mx = v;
    if (v > TUNE.jankMs) jank++;
    if (v > TUNE.longMs) lng++;
    idx--;
  }
  sortSmall(scratchA, n);
  sortSmall(scratchB, n);
  var pi = Math.ceil(0.95 * n) - 1;   /* nearest-rank p95 */
  if (pi < 0) pi = 0;
  if (pi >= n) pi = n - 1;
  win.avgMs = sum / n;
  win.fps = win.avgMs > 0 ? 1000 / win.avgMs : 0;
  win.p95Ms = scratchA[pi];
  win.maxMs = mx;
  win.jankCount = jank;
  win.longFrames = lng;
  win.cpuAvgMs = csum / n;
  win.cpuP95Ms = scratchB[pi];
  return win;
}

/* ================================================================== 2) 누수 급증 감시 */
function leakRebase() {
  leak.hasBaseline = false;
  leak.prevTex = 0; leak.prevGeo = 0;
  leak.streakTex = 0; leak.streakGeo = 0;
  leak.winStart = 0;
}

function copyAlerts() {
  var out = [];
  for (var i = 0; i < leak.alerts.length; i++) {
    var a = leak.alerts[i];
    out.push({ type: a.type, at: a.at, wallAt: a.wallAt, metric: a.metric, delta: a.delta, value: a.value, threshold: a.threshold, streak: a.streak, windowMs: a.windowMs });
  }
  return out;
}

function copyTrend() {
  var out = [];
  for (var i = 0; i < leak.trend.length; i++) {
    var e = leak.trend[i];
    out.push({ t: e.t, textures: e.textures, geometries: e.geometries, dTex: e.dTex, dGeo: e.dGeo });
  }
  return out;
}

function emitLeak(t, metric, delta, value) {
  var recent = [];
  var start = leak.trend.length - TUNE.leakStreak;
  if (start < 0) start = 0;
  for (var i = start; i < leak.trend.length; i++) {
    var e = leak.trend[i];
    recent.push({ t: e.t, textures: e.textures, geometries: e.geometries, dTex: e.dTex, dGeo: e.dGeo });
  }
  var alert = {
    type: 'leak', at: Math.round(t), wallAt: wallNow(), metric: metric, delta: delta, value: value,
    threshold: TUNE.leakThreshold, streak: TUNE.leakStreak, windowMs: TUNE.leakWindowMs
  };
  leak.alerts.push(alert);
  if (leak.alerts.length > TUNE.leakAlertCap) leak.alerts.shift();
  var cb = S.onLeak;
  if (typeof cb === 'function') {
    var report = null;
    try {
      report = snapshot();
      report.alert = alert;
      report.recent = recent;
      report.metric = metric;
      report.delta = delta;
      report.value = value;
    } catch (e2) { report = { alert: alert, recent: recent, metric: metric, delta: delta, value: value }; }
    try { cb(report); } catch (e3) { try { S.lastError = 'onLeak: ' + String((e3 && e3.message) || e3); } catch (e4) {} }
  }
}

/* 10초 윈도우 종료 시 1회 호출(윈도우당 1개 소형 객체만 생성) */
function evaluateLeakWindow(t, textures, geometries) {
  textures = +textures || 0; geometries = +geometries || 0;
  var dTex = null, dGeo = null;
  if (leak.hasBaseline) {
    dTex = textures - leak.prevTex;
    dGeo = geometries - leak.prevGeo;
  }
  leak.trend.push({ t: Math.round(t), textures: textures, geometries: geometries, dTex: dTex, dGeo: dGeo });
  if (leak.trend.length > TUNE.leakTrendCap) leak.trend.shift();
  if (leak.hasBaseline) {
    if (dTex >= TUNE.leakThreshold) leak.streakTex++; else leak.streakTex = 0;
    if (dGeo >= TUNE.leakThreshold) leak.streakGeo++; else leak.streakGeo = 0;
    if (leak.streakTex >= TUNE.leakStreak) { leak.streakTex = 0; emitLeak(t, 'textures', dTex, textures); }
    if (leak.streakGeo >= TUNE.leakStreak) { leak.streakGeo = 0; emitLeak(t, 'geometries', dGeo, geometries); }
  }
  leak.prevTex = textures; leak.prevGeo = geometries;
  leak.hasBaseline = true;
}

/* 프레임 경로에서 호출 — 10초마다 한 번만 실제 평가(그 외 비용: 뺄셈 1회) */
function maybeLeakTick(t, entry) {
  if (entry !== S.memEntry) return;
  if (leak.winStart === 0 || t < leak.winStart) { leak.winStart = t; return; }
  if (t - leak.winStart >= TUNE.leakWindowMs) {
    leak.winStart = t;
    evaluateLeakWindow(t, info.textures, info.geometries);
  }
}

/* ================================================================== 3) renderer.info · heap · lowspec */
function readHeapThrottled(t) {
  if (t - heap.readAt < TUNE.heapCheckMs) return;
  heap.readAt = t;
  try {
    var pm = null;
    try { if (typeof performance !== 'undefined' && performance && performance.memory) pm = performance.memory; } catch (e0) {}
    if (!pm) { try { if (window.performance && window.performance.memory) pm = window.performance.memory; } catch (e1) {} }
    if (pm && typeof pm.usedJSHeapSize === 'number') {
      heap.supported = true;
      heap.usedMB = round(pm.usedJSHeapSize / 1048576, 1);
      heap.totalMB = round((pm.totalJSHeapSize || 0) / 1048576, 1);
      heap.limitMB = round((pm.jsHeapSizeLimit || 0) / 1048576, 1);
      heap.pct = pm.jsHeapSizeLimit ? round(pm.usedJSHeapSize / pm.jsHeapSizeLimit * 100, 1) : 0;
    } else {
      heap.supported = false;
    }
  } catch (e) { heap.supported = false; }
}

/* render 호출 직후 info 를 읽는다(할당 0 · 예외는 밖에서 삼킴) */
function readInfoInto(entry, t1) {
  var r = entry.renderer;
  var inf = r && r.info;
  if (S.memEntry !== entry) {      /* 렌더러 전환 = 메모리 수치 비교 불가 → 기준 재설정 */
    S.memEntry = entry;
    leakRebase();
    leak.winStart = t1;
  }
  if (!inf) {
    info.calls = 0; info.tris = 0; info.points = 0; info.lines = 0;
    info.textures = 0; info.geometries = 0; info.programs = 0;
    return;
  }
  var rd = inf.render || null;
  if (rd) {
    var c = +rd.calls || 0, tr = +rd.triangles || 0, pt = +rd.points || 0, ln = +rd.lines || 0;
    if (inf.autoReset === false) { S.accCalls = c; S.accTris = tr; S.accPoints = pt; S.accLines = ln; } /* 앱이 직접 누적·리셋하는 경우 합산 금지 */
    else { S.accCalls += c; S.accTris += tr; S.accPoints += pt; S.accLines += ln; }
    info.calls = S.accCalls | 0; info.tris = S.accTris | 0; info.points = S.accPoints | 0; info.lines = S.accLines | 0;
  }
  var mem = inf.memory || null;
  if (mem) { info.textures = (+mem.textures || 0) | 0; info.geometries = (+mem.geometries || 0) | 0; }
  var pr = inf.programs;
  if (pr && typeof pr.length === 'number') info.programs = pr.length | 0;
  else if (typeof pr === 'number') info.programs = pr | 0;
  else info.programs = 0;
}

function readLowspec() {
  try {
    var ls = (typeof window !== 'undefined' && window.CPL_LOWSPEC) || D.LOWSPEC || null;
    if (!ls) return null;
    if (typeof ls.status === 'function') {
      var st = ls.status();
      if (st && typeof st === 'object') return st;
    }
    return null;
  } catch (e) { return null; }
}

function getTier() {
  var st = readLowspec();
  if (st && st.tier) return String(st.tier);
  try { var wl = (typeof window !== 'undefined') ? window.CPL_LOWSPEC : null; if (wl && wl.tier) return String(wl.tier); } catch (eW) {}
  try { if (D.LOWSPEC && D.LOWSPEC.tier) return String(D.LOWSPEC.tier); } catch (e0) {}
  try { var W = D.W || window.W; if (W && W.quality) return String(W.quality); } catch (e1) {}
  return null;
}

/* ================================================================== 4) 렌더 래퍼(프레임 계측) */
function readRendererCandidates() {
  var out = [];
  function add(r, name) {
    if (r && typeof r.render === 'function' && out.indexOf(r) === -1) out.push({ r: r, name: name });
  }
  try { if (D.W) add(D.W.renderer, 'world'); } catch (e0) {}
  try { if (window.W && (!D.W || window.W !== D.W)) add(window.W.renderer, 'world'); } catch (e1) {}
  try { var a3 = D.V108 && D.V108.aqua3D; if (a3) add(a3.renderer, 'aqua3d'); } catch (e2) {}
  return out;
}

function hookEntry(entry) {
  var r = entry.renderer;
  if (!r || typeof r.render !== 'function') return false;
  if (r.__cplPerfEntry && r.__cplPerfEntry.live) return false;
  var orig = r.render;
  entry.orig = orig;
  var wrapped = function (scene, camera) {
    if (S.hidden) return orig.call(this, scene, camera);
    var t0 = nowMs();
    var newFrame = (S.lastFrameStart < 0) || ((t0 - S.lastFrameStart) >= TUNE.sameFrameMs) || (t0 < S.lastFrameStart);
    if (newFrame) {
      if (S.lastFrameStart >= 0) {
        var dt = t0 - S.lastFrameStart;
        if (dt > 0 && dt <= TUNE.gapResetMs) pushSample(dt, S.accCpu);
      }
      S.lastFrameStart = t0;
      S.accCalls = 0; S.accTris = 0; S.accPoints = 0; S.accLines = 0; S.accCpu = 0;
      S.active = entry;
    }
    var ret;
    try {
      ret = (arguments.length === 2) ? orig.call(this, scene, camera) : orig.apply(this, arguments);
    } catch (err) {
      try { S.lastError = 'render: ' + String((err && err.message) || err); } catch (e1) {}
      throw err;
    }
    var t1 = nowMs();
    try {
      S.accCpu += (t1 - t0);
      readInfoInto(entry, t1);
      maybeLeakTick(t1, entry);
      readHeapThrottled(t1);
    } catch (e2) { try { S.lastError = 'perf: ' + String((e2 && e2.message) || e2); } catch (e3) {} }
    return ret;
  };
  try {
    r.render = wrapped;
    r.__cplPerfEntry = entry;
  } catch (e4) { return false; }
  entry.wrapped = wrapped;
  entry.live = true;
  return true;
}

function attach(renderer, name, secondary, auto) {
  if (!renderer || typeof renderer.render !== 'function') return false;
  var ex = renderer.__cplPerfEntry;
  if (ex && ex.live) return true;
  var entry = { renderer: renderer, name: name || 'custom', orig: null, wrapped: null, live: false, secondary: !!secondary, auto: !!auto };
  if (!hookEntry(entry)) return false;
  S.entries.push(entry);
  return true;
}

function detachEntry(entry) {
  if (!entry) return;
  entry.live = false;
  try {
    if (entry.renderer && entry.renderer.__cplPerfEntry === entry) {
      entry.renderer.render = entry.orig;
      entry.renderer.__cplPerfEntry = null;
    }
  } catch (e) {}
  var i = S.entries.indexOf(entry);
  if (i >= 0) S.entries.splice(i, 1);
  if (S.active === entry) S.active = null;
  if (S.memEntry === entry) { S.memEntry = null; leakRebase(); }
}

/* 자동 탐지: W.renderer(영구) + 아쿠아3D 등 동적 렌더러(활성인 동안만) — 매 주기 할당 0 */
function discover() {
  try {
    if (S.disposed) return; /* dispose 이후 재부착 금지 */
    if (typeof document !== 'undefined' && document && document.hidden) return; /* 백그라운드에서는 탐색 중단 */
    var wr = null, wName = 'world';
    try { if (D.W) wr = D.W.renderer || null; } catch (e0) {}
    if (wr && typeof wr.render === 'function') {
      var ex = wr.__cplPerfEntry;
      if (!(ex && ex.live)) attach(wr, wName, false, false);
    }
    try {
      if (window.W && window.W !== D.W) {
        var wr2 = window.W.renderer || null;
        if (wr2 && typeof wr2.render === 'function') {
          var ex1 = wr2.__cplPerfEntry;
          if (!(ex1 && ex1.live)) attach(wr2, wName, false, false);
        }
      }
    } catch (eW) {}
    var a3r = null;
    try { var a3 = D.V108 && D.V108.aqua3D; if (a3) a3r = a3.renderer || null; } catch (e2) {}
    for (var i = S.entries.length - 1; i >= 0; i--) {
      var en = S.entries[i];
      if (en.auto && en.renderer !== a3r) detachEntry(en);
    }
    if (a3r && typeof a3r.render === 'function') {
      var ex2 = a3r.__cplPerfEntry;
      if (!(ex2 && ex2.live)) attach(a3r, 'aqua3d', true, true);
    }
  } catch (e1) { try { S.lastError = 'discover: ' + String((e1 && e1.message) || e1); } catch (e2) {} }
}

function bindVisibility() {
  if (S.visBound) return;
  try {
    if (typeof document !== 'undefined' && document && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', onVisibilityChange);
      S.visBound = true;
    }
  } catch (e) {}
}
function unbindVisibility() {
  if (!S.visBound) return;
  try { if (typeof document !== 'undefined' && document && typeof document.removeEventListener === 'function') document.removeEventListener('visibilitychange', onVisibilityChange); } catch (e) {}
  S.visBound = false;
}

function stopHudTimer() {
  if (S.hudTimer) clearIntervalSafe(S.hudTimer);
  S.hudTimer = 0;
  S.hudTimerMs = 0;
}
/* HUD 갱신 타이머는 항상 하나만 — 새로 걸기 전에 반드시 기존 것을 지운다 */
function startHudTimer() {
  stopHudTimer();
  if (!hasDom()) return 0;
  S.hudTimerMs = TUNE.hudRefreshMs;
  S.hudTimer = setIntervalSafe(updateHud, S.hudTimerMs);
  return S.hudTimer;
}
function ensureHudTimer() {
  if (S.hudTimer) return S.hudTimer;
  return startHudTimer();
}
function startDiscoverTimer() {
  if (S.discoverTimer) return S.discoverTimer;
  S.discoverTimer = setIntervalSafe(discover, TUNE.discoverMs);
  return S.discoverTimer;
}

function onVisibilityChange() {
  try {
    S.hidden = !!(typeof document !== 'undefined' && document && document.hidden);
    S.lastFrameStart = -1;
    leakRebase();
  } catch (e) {}
}

/* ================================================================== 5) 통합 스냅샷 */
function readEnv() {
  var out = { ua: '', dpr: 0, vw: 0, vh: 0, sw: 0, sh: 0, cores: 0, mem: 0, hidden: false };
  try {
    var nav = getNavigator();
    if (nav) { out.ua = String(nav.userAgent || '').slice(0, 128); out.cores = nav.hardwareConcurrency || 0; out.mem = nav.deviceMemory || 0; }
  } catch (e0) {}
  try { out.dpr = round(window.devicePixelRatio || 0, 2); out.vw = window.innerWidth || 0; out.vh = window.innerHeight || 0; } catch (e1) {}
  try { if (window.screen) { out.sw = window.screen.width || 0; out.sh = window.screen.height || 0; } } catch (e2) {}
  try { out.hidden = !!(typeof document !== 'undefined' && document && document.hidden); } catch (e3) {}
  return out;
}

function snapshot() {
  try { discover(); } catch (e0) {}
  computeWindow();
  var ls = readLowspec();
  var tier = (ls && ls.tier) ? String(ls.tier) : null;
  if (!tier) { try { var wl = (typeof window !== 'undefined') ? window.CPL_LOWSPEC : null; if (wl && wl.tier) tier = String(wl.tier); } catch (eW) {} }
  if (!tier) { try { if (D.LOWSPEC && D.LOWSPEC.tier) tier = String(D.LOWSPEC.tier); } catch (e1) {} }
  if (!tier) { try { var W = D.W || window.W; if (W && W.quality) tier = String(W.quality); } catch (e2) {} }
  var act = S.active;
  return {
    v: 1,
    version: VERSION,
    at: wallNow(),
    attached: S.entries.length > 0,
    renderer: act ? act.name : null,
    windowFrames: TUNE.windowFrames,
    frames: win.frames,
    totalFrames: S.framesTotal,
    fps: round(win.fps, 1),
    avgMs: round(win.avgMs, 2),
    p95Ms: round(win.p95Ms, 2),
    maxMs: round(win.maxMs, 1),
    jankCount: win.jankCount,
    longFrames: win.longFrames,
    cpuAvgMs: round(win.cpuAvgMs, 2),
    cpuP95Ms: round(win.cpuP95Ms, 2),
    calls: info.calls | 0,
    tris: info.tris | 0,
    points: info.points | 0,
    lines: info.lines | 0,
    textures: info.textures | 0,
    geometries: info.geometries | 0,
    programs: info.programs | 0,
    heap: { supported: !!heap.supported, usedMB: heap.usedMB, totalMB: heap.totalMB, limitMB: heap.limitMB, pct: heap.pct },
    tier: tier,
    lowspec: ls,
    leak: { windowMs: TUNE.leakWindowMs, threshold: TUNE.leakThreshold, streakTarget: TUNE.leakStreak, alertCount: leak.alerts.length, trend: copyTrend() },
    leakAlerts: copyAlerts(),
    hud: !!S.hudVisible,
    env: readEnv(),
    lastError: S.lastError || null
  };
}

/* ================================================================== 6) 콤팩트 진단 오버레이 */
function readStoredHud() {
  try {
    var st = window.localStorage;
    if (!st) return null;
    var raw = st.getItem(STORE_KEY);
    if (!raw) return null;
    var o = JSON.parse(raw);
    if (o && typeof o === 'object') return { hud: !!o.hud };
    if (typeof o === 'boolean') return { hud: o };
  } catch (e) {}
  return null;
}

function writeStoredHud(visible) {
  try {
    var st = window.localStorage;
    if (!st) return false;
    st.setItem(STORE_KEY, JSON.stringify({ v: 1, hud: !!visible, updatedAt: wallNow() }));
    return true;
  } catch (e) { return false; }
}

function isDebugQuery() {
  try {
    var search = '';
    if (window.location && typeof window.location.search === 'string') search = window.location.search;
    if (!search) return false;
    if (typeof URLSearchParams !== 'undefined') {
      var v = new URLSearchParams(search).get('debug');
      if (v === null) return false;
      v = String(v).toLowerCase();
      return v === '1' || v === 'true' || v === 'on' || v === 'yes';
    }
    return /[?&]debug=(1|true|on|yes)(?:&|$)/i.test(search);
  } catch (e) { return false; }
}

function ensureHudEl() {
  if (S.hudEl) return S.hudEl;
  if (!hasDom()) return null;
  var root = null;
  try { root = document.body || document.documentElement || null; } catch (e0) {}
  if (!root) {
    try {
      if (document.addEventListener && !S.domReadyHooked) {
        S.domReadyHooked = true;
        document.addEventListener('DOMContentLoaded', function () { S.domReadyHooked = false; if (S.hudVisible) updateHud(); });
      }
    } catch (e1) {}
    return null;
  }
  var el = document.createElement('div');
  try {
    el.id = HUD_ID;
    el.setAttribute('data-cpl-perf', 'hud');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', '성능 진단 HUD');
    var st = el.style;
    st.position = 'fixed';
    st.left = 'calc(8px + env(safe-area-inset-left, 0px))';
    st.bottom = 'calc(8px + env(safe-area-inset-bottom, 0px))';
    st.zIndex = '99998';
    st.display = 'inline-flex';
    st.alignItems = 'center';
    st.maxWidth = 'calc(100vw - 16px)';
    st.margin = '0';
    st.padding = '0 2px 0 10px';
    st.border = '0';
    st.borderRadius = '999px';
    st.background = 'rgba(0, 0, 0, 0.6)';
    st.color = '#ffffff';
    st.fontFamily = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';
    st.fontSize = '12px';
    st.fontWeight = '600';
    st.lineHeight = '1.2';
    st.letterSpacing = '0';
    st.whiteSpace = 'nowrap';
    st.boxSizing = 'border-box';
    st.overflow = 'hidden';
    st.pointerEvents = 'auto';
    st.textAlign = 'left';
    st.userSelect = 'none';
    st.webkitUserSelect = 'none';
    st.touchAction = 'manipulation';

    var txt = document.createElement('span');
    txt.setAttribute('data-cpl-perf', 'text');
    txt.style.minWidth = '0';
    txt.style.overflow = 'hidden';
    txt.style.textOverflow = 'ellipsis';
    txt.style.letterSpacing = '0';
    txt.textContent = 'FPS –';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-cpl-perf', 'copy');
    btn.setAttribute('aria-label', '성능 진단 리포트 복사');
    btn.textContent = '복사';
    var bs = btn.style;
    bs.margin = '0 0 0 4px';
    bs.padding = '4px 9px';
    bs.border = '0';
    bs.borderRadius = '999px';
    bs.background = 'rgba(255, 255, 255, 0.22)';
    bs.color = '#ffffff';
    bs.fontFamily = 'inherit';
    bs.fontSize = '12px';
    bs.fontWeight = '700';
    bs.lineHeight = '1.15';
    bs.whiteSpace = 'nowrap';
    bs.cursor = 'pointer';
    bs.outline = 'none';
    bs.flex = '0 0 auto';
    bs.minHeight = '24px';
    bs.display = 'inline-block';
    bs.touchAction = 'manipulation';
    bs.webkitTapHighlightColor = 'transparent';
    btn.addEventListener('click', function (ev) {
      try { if (ev && ev.stopPropagation) ev.stopPropagation(); } catch (e2) {}
      try { copyReport(); } catch (e3) {}
    });

    el.appendChild(txt);
    el.appendChild(btn);
    root.appendChild(el);
    S.hudEl = el; S.hudTxt = txt; S.hudBtn = btn;
  } catch (e) {
    try { S.lastError = 'hud: ' + String((e && e.message) || e); } catch (e4) {}
    return null;
  }
  updateHud();
  return el;
}

function updateHud() {
  if (!S.hudVisible) return;
  try {
    if (!S.hudEl) { if (!ensureHudEl()) return; }
    if (!S.hudTxt) return;
    try { discover(); } catch (e0) {}
    computeWindow();
    var fr = win.frames;
    var tier = getTier() || '—';
    var s = 'FPS ' + (fr ? Math.round(win.fps) : '–')
      + ' · p95 ' + (fr ? Math.round(win.p95Ms) + 'ms' : '–')
      + ' · Calls ' + (info.calls | 0)
      + ' · Tex ' + (info.textures | 0)
      + ' · Tier ' + tier;
    if (S.hudTxt.textContent !== s) S.hudTxt.textContent = s;
  } catch (e1) { try { S.lastError = 'hudUpdate: ' + String((e1 && e1.message) || e1); } catch (e2) {} }
}

function setCopyLabel(text, resetMs) {
  var btn = S.hudBtn;
  if (!btn) return;
  try { btn.textContent = text; } catch (e0) {}
  if (S.copyTimer) { clearTimeoutSafe(S.copyTimer); S.copyTimer = 0; }
  if (resetMs > 0) {
    S.copyTimer = setTimeoutSafe(function () {
      S.copyTimer = 0;
      try { if (S.hudBtn) S.hudBtn.textContent = '복사'; } catch (e1) {}
    }, resetMs);
  }
}

function fallbackCopy(text) {
  try {
    if (!hasDom() || !document.body || typeof document.execCommand !== 'function') return false;
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'readonly');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    var ok = false;
    try {
      if (typeof ta.select === 'function') ta.select();
      if (typeof ta.setSelectionRange === 'function') ta.setSelectionRange(0, text.length);
      ok = !!document.execCommand('copy');
    } catch (e1) { ok = false; }
    try { if (ta.parentNode && ta.parentNode.removeChild) ta.parentNode.removeChild(ta); } catch (e2) {}
    return ok;
  } catch (e3) { return false; }
}

function resolved(value) {
  try { if (typeof Promise !== 'undefined' && Promise.resolve) return Promise.resolve(value); } catch (e) {}
  return value;
}

function copyReport() {
  var json = '';
  try { json = JSON.stringify(snapshot()); } catch (e0) { json = '{}'; }
  function done(ok) {
    try { setCopyLabel(ok ? '복사됨' : '복사 실패', TUNE.copyFeedbackMs); } catch (e1) {}
    return !!ok;
  }
  try {
    var nav = getNavigator();
    var cb = nav && nav.clipboard;
    if (cb && typeof cb.writeText === 'function') {
      var p = cb.writeText(json);
      if (p && typeof p.then === 'function') {
        return p.then(function () { return done(true); }, function () { return done(fallbackCopy(json)); });
      }
      return resolved(done(true));
    }
  } catch (e2) {}
  return resolved(done(fallbackCopy(json)));
}

function show(opts) {
  try {
    S.disposed = false;
    S.hudVisible = true;
    if (!opts || opts.persist !== false) writeStoredHud(true);
    bindVisibility();
    startDiscoverTimer();
    ensureHudEl();
    updateHud();
    ensureHudTimer();
    return true;
  } catch (e) { try { S.lastError = 'show: ' + String((e && e.message) || e); } catch (e1) {} return !!S.hudVisible; }
}

function hide(opts) {
  try {
    S.hudVisible = false;
    if (!opts || opts.persist !== false) writeStoredHud(false);
    stopHudTimer();
    if (S.copyTimer) { clearTimeoutSafe(S.copyTimer); S.copyTimer = 0; }
    var el = S.hudEl;
    if (el && el.parentNode && el.parentNode.removeChild) {
      try { el.parentNode.removeChild(el); } catch (e0) {}
    }
    S.hudEl = null; S.hudTxt = null; S.hudBtn = null;
  } catch (e) {}
  return false;
}

function toggle() { return S.hudVisible ? hide() : show(); }

/* ================================================================== 7) 설정·초기화 리셋 */
function reset() {
  rbHead = 0; rbLen = 0;
  S.framesTotal = 0;
  S.lastFrameStart = -1;
  S.accCalls = 0; S.accTris = 0; S.accPoints = 0; S.accLines = 0; S.accCpu = 0;
  info.calls = 0; info.tris = 0; info.points = 0; info.lines = 0;
  info.textures = 0; info.geometries = 0; info.programs = 0;
  heap.supported = false; heap.usedMB = 0; heap.totalMB = 0; heap.limitMB = 0; heap.pct = 0; heap.readAt = 0;
  leak.trend.length = 0;
  leak.alerts.length = 0;
  leakRebase();
  computeWindow();
  return true;
}

function configure(opts) {
  if (!opts || typeof opts !== 'object') return API;
  function num(k, min, max) {
    var v = opts[k];
    if (typeof v === 'number' && isFinite(v) && v >= min && v <= max) TUNE[k] = v;
  }
  num('leakWindowMs', 100, 3600000);
  num('leakThreshold', 1, 100000);
  num('leakStreak', 1, 100);
  num('hudRefreshMs', 50, 60000);
  num('jankMs', 1, 10000);
  num('longMs', 1, 10000);
  num('gapResetMs', 100, 600000);
  num('copyFeedbackMs', 100, 10000);
  if ('onLeak' in opts) S.onLeak = (typeof opts.onLeak === 'function') ? opts.onLeak : null;
  if (S.hudVisible || S.hudTimer) startHudTimer(); /* 새 주기로 재가동 — 이전 타이머는 stopHudTimer 가 먼저 정리 */
  return API;
}

function dispose() {
  try { hide({ persist: false }); } catch (e0) {}
  if (S.discoverTimer) { clearIntervalSafe(S.discoverTimer); S.discoverTimer = 0; }
  unbindVisibility();
  S.disposed = true;
  for (var i = S.entries.length - 1; i >= 0; i--) detachEntry(S.entries[i]);
}

var API = {
  version: VERSION,
  show: show,
  hide: hide,
  toggle: toggle,
  isVisible: function () { return !!S.hudVisible; },
  snapshot: snapshot,
  copy: copyReport,
  copyReport: copyReport,
  trend: copyTrend,
  setLeakCallback: function (fn) { S.onLeak = (typeof fn === 'function') ? fn : null; return API; },
  configure: configure,
  attach: function (renderer, name) { return attach(renderer, name, true); },
  reset: reset,
  dispose: dispose,
  _internals: {
    TUNE: TUNE, state: S, info: info, heap: heap, leak: leak, win: win,
    computeWindow: computeWindow, pushSample: pushSample, sortSmall: sortSmall,
    evaluateLeakWindow: evaluateLeakWindow, maybeLeakTick: maybeLeakTick,
    readInfoInto: readInfoInto, readHeapThrottled: readHeapThrottled,
    readLowspec: readLowspec, getTier: getTier, snapshot: snapshot,
    discover: discover, attach: attach, detachEntry: detachEntry, hookEntry: hookEntry,
    updateHud: updateHud, ensureHudEl: ensureHudEl, copyReport: copyReport, fallbackCopy: fallbackCopy,
    isDebugQuery: isDebugQuery, readStoredHud: readStoredHud, writeStoredHud: writeStoredHud,
    onVisibilityChange: onVisibilityChange, dispose: dispose, nowMs: nowMs,
    startHudTimer: startHudTimer, stopHudTimer: stopHudTimer, ensureHudTimer: ensureHudTimer,
    startDiscoverTimer: startDiscoverTimer, bindVisibility: bindVisibility, unbindVisibility: unbindVisibility
  }
};
Object.defineProperty(API, 'ready', { enumerable: true, get: function () { return !!S.ready; } });
Object.defineProperty(API, 'visible', { enumerable: true, get: function () { return !!S.hudVisible; } });
Object.defineProperty(API, 'tier', { enumerable: true, get: function () { return getTier(); } });
Object.defineProperty(API, 'leakAlerts', { enumerable: true, get: function () { return copyAlerts(); } });
Object.defineProperty(API, 'onLeak', {
  enumerable: true,
  get: function () { return S.onLeak; },
  set: function (fn) { S.onLeak = (typeof fn === 'function') ? fn : null; }
});
window.CPL_PERF = API;
D.PERF = API;

/* ================================================================== 8) 초기화 */
function init() {
  try {
    if (hasDom()) {
      try { S.hidden = !!document.hidden; } catch (e0) {}
      bindVisibility();
    }
    discover();
    var stored = readStoredHud();
    var want = isDebugQuery() || !!(stored && stored.hud);
    S.ready = true;
    if (want) show({ persist: false });   /* ?debug=1 · 저장된 설정 모두 '저장' 없이 표시 */
    startDiscoverTimer();                 /* 탐지 타이머도 단일 인스턴스만 */
  } catch (e2) {
    try { S.lastError = 'init: ' + String((e2 && e2.message) || e2); } catch (e3) {}
    S.ready = true;
  }
}

try { init(); } catch (e4) {
  try { console.warn('[CPL_PERF init]', e4); } catch (e5) {}
  S.ready = true;
}
})(window.CPL);
