/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-v153-155-world.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 7개: petland-v153-mobile-perf.js → petland-v153-perf-fixes.js → petland-v153-kaykit-catalog.js → petland-v153-world-hub.js → petland-v153-kaykit-worlds.js → petland-v153-wardrobe.js → petland-v155-wardrobe-attach.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/7] petland-v153-mobile-perf.js ─── */
/* 🐾 큐브 펫 랜드 v153 병렬4 — 모바일 GPU·셰이더·메모리 최적화 엔진 (window.MobilePerf)
   Three.js r149 호환 · 독립 모듈(기존 파일 무접촉 · index.html 무접촉 · 외부 CSS 0 · window 전역 1개)
   근거(공식 문서·해외 사례): docs/V153-MOBILE-OPTIMIZATION.md 참조
     · three.js r149 WebGLRenderer docs — info / compile / initTexture / shadowMap(autoUpdate·needsUpdate·type) / dispose
       (r149 에는 compileAsync 없음 → renderer.compile(scene, camera) 만 안전 사용)
     · MDN WebGL best practices — VAO·셰이더/텍스처 선업로드·블로킹 호출 회피·VRAM 예산
     · glitchless.gg "Three.js performance optimization" (2026-10-27) — renderer.info + p95 프레임, dispose, warmup,
       light.visible 토글 금지(intensity 0), 그림자 정적화(autoUpdate=false + needsUpdate), DPR 캡, 프레임 내 할당 금지
   제공 API (window.MobilePerf · window.CPL.MOBILE_PERF):
     1) MobilePerf.sample(renderer, t?) / report() / reset()      — renderer.info 계측 + 최근 120프레임 avg/p95/max(ms)
     2) MobilePerf.snapshot(renderer) / diff(a, b)                — memory.geometries/textures/programs 누수 감지
     3) MobilePerf.warmup(renderer, scene, camera, opts?)         — 로딩 시 renderer.compile + 고유 map/재질 텍스처 initTexture
     4) MobilePerf.applyShadowPolicy(renderer, tier, opts?)       — low/모바일: autoUpdate=false + PCFShadowMap 강제
        MobilePerf.requestShadowUpdate(renderer, t?)              — 1회성 needsUpdate=true, 최대 4Hz(250ms) 스로틀
     5) MobilePerf.setLightEnabled(light, on, baseIntensity?)     — light.visible 대신 intensity 0/복원(셰이더 재컴파일 방지)
     6) MobilePerf.disposeTree(obj, opts?)                        — geometry·재질(배열 포함)·텍스처 전수 해제(+skipShared 공유 보호)
        MobilePerf.markShared(res) / unmarkShared(res)            — 공유 캐시로 등록(disposeTree skipShared 시 보존)
     보조: MobilePerf.createMonitor(opts) — 독립 모니터 인스턴스, MobilePerf.collectTextures(scene) — 장면 고유 텍스처 목록
   모든 API 는 어떤 인자·환경에서도 예외를 밖으로 던지지 않는다(최적화 모듈이 게임을 멈추면 안 됨). */
(function (root) {
'use strict';
if (!root || (root.MobilePerf && root.MobilePerf.ready)) return;

var VERSION = 'v153-mobile-perf-1';
var PCF_SHADOW_MAP = 1;             /* THREE.PCFShadowMap === 1 (r149) */
var TUNE = {
  windowFrames: 120,                /* 통계 창 = 최근 120프레임 */
  gapResetMs: 3000,                 /* 3초 초과 프레임 간격 = 백그라운드 복귀·일시정지 → 표본 제외 */
  shadowMinIntervalMs: 250,         /* 그림자 갱신 최소 간격 = 최대 4Hz */
  leakGeomDelta: 1,                 /* snapshot diff 누수 판정: geometries +1 이상 */
  leakTexDelta: 1,                  /* textures +1 이상 */
  leakProgramDelta: 1               /* programs +1 이상 */
};
var hasWeakMap = (typeof WeakMap === 'function');
var hasWeakSet = (typeof WeakSet === 'function');

/* ---------- 유틸 ---------- */
function nowMs() {
  try { if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') return performance.now(); } catch (e0) {}
  return Date.now();
}
function isFiniteNum(n) { return typeof n === 'number' && isFinite(n); }
function round3(n) { return Math.round(n * 1000) / 1000; }
function str(e) { try { return String((e && e.message) || e); } catch (e2) { return 'err'; } }
function detectMobile() {
  try {
    var ua = (typeof navigator !== 'undefined' && navigator && navigator.userAgent) || '';
    if (/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua)) return true;
    if (/Macintosh/i.test(ua) && typeof document !== 'undefined' && document && 'ontouchend' in document) return true;
  } catch (e) {}
  return false;
}

/* ---------- renderer.info 읽기 (필드 부재·예외 0) ---------- */
function readInfo(r) {
  var out = { calls: 0, triangles: 0, points: 0, lines: 0, geometries: 0, textures: 0, programs: 0 };
  try {
    var info = r && r.info;
    if (!info) return out;
    var rd = info.render || {};
    out.calls = +rd.calls || 0; out.triangles = +rd.triangles || 0;
    out.points = +rd.points || 0; out.lines = +rd.lines || 0;
    var mem = info.memory || {};
    out.geometries = +mem.geometries || 0; out.textures = +mem.textures || 0;
    if (info.programs && typeof info.programs.length === 'number') out.programs = info.programs.length;
    else out.programs = +info.programs || 0;
  } catch (e) {}
  return out;
}

/* ---------- 1) 프레임 타임 p95 모니터 ---------- */
function createMonitor(opts) {
  opts = opts || {};
  var cap = Math.max(1, Math.min(600, (opts.windowFrames | 0) || TUNE.windowFrames));
  var buf = new Array(cap);
  var head = 0, len = 0;           /* 링버퍼: head = 다음 기록 위치 */
  var lastT = null;
  var lastMs = null;
  var lastInfo = readInfo(null);
  var total = 0;

  function quantile(sorted, q) {
    if (!sorted.length) return 0;
    var idx = Math.ceil(q * sorted.length) - 1;
    if (idx < 0) idx = 0; if (idx > sorted.length - 1) idx = sorted.length - 1;
    return sorted[idx];
  }
  var mon = {
    cap: cap,
    sample: function (renderer, t) {
      try {
        t = (isFiniteNum(t)) ? t : nowMs();
        var info = readInfo(renderer);
        var ms = null;
        if (lastT !== null) { ms = t - lastT; if (!(ms >= 0)) ms = 0; }
        lastT = t;
        lastInfo = info; lastMs = ms; total++;
        if (ms !== null && ms <= TUNE.gapResetMs) {
          buf[head] = ms; head = (head + 1) % cap; if (len < cap) len++;
        }
        return { ms: ms, calls: info.calls, triangles: info.triangles, geometries: info.geometries, textures: info.textures, programs: info.programs };
      } catch (e) { return { ms: null, calls: 0, triangles: 0, geometries: 0, textures: 0, programs: 0 }; }
    },
    report: function () {
      var out = { frames: 0, avgMs: 0, p95Ms: 0, maxMs: 0, minMs: 0, lastMs: 0,
        calls: lastInfo.calls, triangles: lastInfo.triangles, points: lastInfo.points, lines: lastInfo.lines,
        geometries: lastInfo.geometries, textures: lastInfo.textures, programs: lastInfo.programs, total: total };
      try {
        out.lastMs = lastMs == null ? 0 : round3(lastMs);
        if (!len) { out.total = total; return out; }
        var arr = new Array(len), sum = 0;
        for (var i = 0; i < len; i++) { arr[i] = buf[i]; sum += buf[i]; }
        var sorted = arr.slice().sort(function (a, b) { return a - b; });
        out.frames = len;
        out.avgMs = round3(sum / len);
        out.p95Ms = round3(quantile(sorted, 0.95));
        out.maxMs = round3(sorted[len - 1]);
        out.minMs = round3(sorted[0]);
      } catch (e) {}
      return out;
    },
    reset: function () {
      head = 0; len = 0; lastT = null; lastMs = null; total = 0; lastInfo = readInfo(null);
    }
  };
  return mon;
}

/* ---------- 2) 누수 감지: snapshot / diff ---------- */
function snapshot(renderer) {
  var info = readInfo(renderer);
  return { geometries: info.geometries, textures: info.textures, programs: info.programs, calls: info.calls, triangles: info.triangles };
}
function diff(a, b) {
  a = a || {}; b = b || {};
  var dg = (+b.geometries || 0) - (+a.geometries || 0);
  var dt = (+b.textures || 0) - (+a.textures || 0);
  var dp = (+b.programs || 0) - (+a.programs || 0);
  var leak = dg >= TUNE.leakGeomDelta || dt >= TUNE.leakTexDelta || dp >= TUNE.leakProgramDelta;
  return { geometries: dg, textures: dt, programs: dp, leak: leak, grew: dg > 0 || dt > 0 || dp > 0 };
}

/* ---------- 3) 로딩 시 셰이더·텍스처 선컴파일 ---------- */
function collectTextures(scene, limit) {
  var out = [];
  if (!scene) return out;
  var seen = hasWeakSet ? new WeakSet() : null;
  var guard = 0;
  function addTex(v) {
    if (!v || !v.isTexture) return;
    if (seen) { if (seen.has(v)) return; seen.add(v); }
    else if (out.indexOf(v) >= 0) return;
    out.push(v);
  }
  function scanMaterial(m) {
    if (!m) return;
    if (Array.isArray(m)) { for (var k = 0; k < m.length; k++) scanMaterial(m[k]); return; }
    var key;
    for (key in m) {
      if (!Object.prototype.hasOwnProperty.call(m, key)) continue;
      var v;
      try { v = m[key]; } catch (e1) { continue; }
      if (v && v.isTexture) addTex(v);
    }
    try {
      if (m.uniforms && typeof m.uniforms === 'object') {
        for (key in m.uniforms) { var u = m.uniforms[key]; if (u && u.value && u.value.isTexture) addTex(u.value); }
      }
    } catch (e2) {}
  }
  function visit(o) {
    if (!o || guard > 200000) return; guard++;
    if (o.material) scanMaterial(o.material);
    if (o.isSprite && o.material) scanMaterial(o.material);
  }
  try {
    if (typeof scene.traverse === 'function') scene.traverse(visit);
    else if (Array.isArray(scene)) { for (var i = 0; i < scene.length; i++) visit(scene[i]); }
    else visit(scene);
  } catch (e3) {}
  if (limit && out.length > limit) out.length = limit;
  return out;
}

var warmedMap = hasWeakMap ? new WeakMap() : null;
var warmedList = [];   /* WeakMap 없는 환경 폴백: [{scene, camera}] */
function wasWarmed(scene, camera) {
  if (warmedMap) return warmedMap.get(scene) === camera;
  for (var i = 0; i < warmedList.length; i++) if (warmedList[i].scene === scene && warmedList[i].camera === camera) return true;
  return false;
}
function markWarmed(scene, camera) {
  if (warmedMap) { warmedMap.set(scene, camera); return; }
  warmedList.push({ scene: scene, camera: camera });
}
function warmup(renderer, scene, camera, opts) {
  opts = opts || {};
  var res = { ok: false, skipped: false, compiled: false, textures: 0, texTotal: 0, ms: 0, errors: 0, reason: '' };
  try {
    if (!renderer) { res.reason = 'no-renderer'; return res; }
    if (!scene) { res.reason = 'no-scene'; return res; }
    if (!opts.force && wasWarmed(scene, camera)) { res.ok = true; res.skipped = true; res.reason = 'already-warmed'; return res; }
    var t0 = nowMs();
    /* r149: compileAsync 없음 → renderer.compile(scene, camera) 만 사용. 예외는 삼킨다. */
    if (typeof renderer.compile === 'function') {
      try { renderer.compile(scene, camera); res.compiled = true; }
      catch (e1) { res.errors++; res.reason = 'compile-failed:' + str(e1); }
    } else { res.reason = 'no-compile'; }
    var texs = collectTextures(scene);
    res.texTotal = texs.length;
    if (typeof renderer.initTexture === 'function') {
      for (var i = 0; i < texs.length; i++) {
        try { renderer.initTexture(texs[i]); res.textures++; }
        catch (e2) { res.errors++; }
      }
    }
    res.ms = round3(Math.max(0, nowMs() - t0));
    res.ok = true;
    if (res.compiled || res.textures > 0) markWarmed(scene, camera);
  } catch (e3) { res.errors++; res.reason = 'warmup-failed:' + str(e3); }
  return res;
}

/* ---------- 4) 정적 그림자 정책 ---------- */
var shadowStates = hasWeakMap ? new WeakMap() : null;
var shadowStateList = [];   /* 폴백 */
function stateOf(renderer, create) {
  var st = null;
  if (shadowStates) st = shadowStates.get(renderer) || null;
  else { for (var i = 0; i < shadowStateList.length; i++) if (shadowStateList[i].r === renderer) { st = shadowStateList[i].s; break; } }
  if (!st && create) {
    st = { throttled: false, lastAt: null, updates: 0, skipped: 0, typeSet: false, prevType: null, mobile: false };
    if (shadowStates) shadowStates.set(renderer, st);
    else shadowStateList.push({ r: renderer, s: st });
  }
  return st;
}
function applyShadowPolicy(renderer, tier, opts) {
  opts = opts || {};
  var out = { ok: false, throttled: false, autoUpdate: null, type: null, intervalMs: 0, mobile: false, needsUpdate: false };
  try {
    if (!renderer || !renderer.shadowMap) return out;
    var sm = renderer.shadowMap;
    var mobile = (typeof opts.mobile === 'boolean') ? opts.mobile : detectMobile();
    var t = String(tier == null ? 'auto' : tier).toLowerCase();
    var throttled = (t === 'low' || t === 'ultra' || t === 'mid') || mobile;
    var st = stateOf(renderer, true);
    var now = isFiniteNum(opts.now) ? opts.now : nowMs();
    st.mobile = mobile; st.throttled = throttled;
    if (throttled) {
      sm.autoUpdate = false;
      /* PCFShadowMap(1) 강제 — PCFSoft/VSM 은 모바일에서 프래그먼트 비용이 크다 */
      if (typeof sm.type === 'number' && sm.type !== PCF_SHADOW_MAP) {
        if (!st.typeSet) { st.prevType = sm.type; st.typeSet = true; }
        sm.type = PCF_SHADOW_MAP;
      }
      sm.needsUpdate = true;            /* 씬 전환 첫 프레임은 즉시 1회 갱신 */
      st.lastAt = now; st.updates++;
      out.intervalMs = TUNE.shadowMinIntervalMs;
    } else {
      sm.autoUpdate = true;
      if (st.typeSet && typeof st.prevType === 'number') { sm.type = st.prevType; st.typeSet = false; }
      out.intervalMs = 0;
    }
    out.ok = true; out.throttled = throttled; out.autoUpdate = sm.autoUpdate; out.type = sm.type;
    out.mobile = mobile; out.needsUpdate = !!sm.needsUpdate;
  } catch (e) {}
  return out;
}
function requestShadowUpdate(renderer, t) {
  try {
    if (!renderer || !renderer.shadowMap) return false;
    var sm = renderer.shadowMap;
    var st = stateOf(renderer, false);
    if (!st) { if (sm.autoUpdate === false) st = stateOf(renderer, true); else return false; }
    if (sm.autoUpdate !== false) return false;        /* 자동 갱신이면 요청 불필요 */
    var now = isFiniteNum(t) ? t : nowMs();
    if (st.lastAt === null || (now - st.lastAt) >= TUNE.shadowMinIntervalMs) {
      sm.needsUpdate = true; st.lastAt = now; st.updates++;
      return true;
    }
    st.skipped++;
    return false;
  } catch (e) { return false; }
}

/* ---------- 5) 조명 visible 토글 대신 intensity 0 ---------- */
function setLightEnabled(light, on, baseIntensity) {
  if (!light) return light;
  try {
    var ud = light.userData || (light.userData = {});
    if (isFiniteNum(baseIntensity) && baseIntensity > 0) ud._mpBaseIntensity = baseIntensity;
    if (!(ud._mpBaseIntensity > 0)) ud._mpBaseIntensity = (light.intensity > 0 ? light.intensity : 1);
    light.intensity = on ? ud._mpBaseIntensity : 0;
  } catch (e) {}
  return light;
}

/* ---------- 6) 안전한 재귀 dispose ---------- */
var sharedSet = hasWeakSet ? new WeakSet() : null;
var sharedList = [];
function markShared(res) {
  if (!res || (typeof res !== 'object' && typeof res !== 'function')) return res;
  try {
    if (sharedSet) { sharedSet.add(res); return res; }
    if (sharedList.indexOf(res) < 0) sharedList.push(res);
  } catch (e) {}
  return res;
}
function unmarkShared(res) {
  if (!res || typeof res !== 'object') return res;
  try {
    if (sharedSet) { sharedSet['delete'](res); return res; }
    var i = sharedList.indexOf(res); if (i >= 0) sharedList.splice(i, 1);
  } catch (e) {}
  return res;
}
function isShared(res) {
  try {
    if (res && res.userData && (res.userData.mpShared === true || res.userData.shared === true)) return true;
    if (sharedSet && sharedSet.has(res)) return true;
    if (!sharedSet && sharedList.indexOf(res) >= 0) return true;
  } catch (e) {}
  return false;
}
function disposeTree(obj, opts) {
  opts = opts || {};
  var skipShared = !!opts.skipShared;
  var out = { nodes: 0, geometries: 0, materials: 0, textures: 0, skipped: 0, errors: 0 };
  if (!obj) return out;
  var doneG = hasWeakSet ? new WeakSet() : null, doneM = hasWeakSet ? new WeakSet() : null, doneT = hasWeakSet ? new WeakSet() : null;
  var listG = [], listM = [], listT = [];
  function seen(set, list, x) {
    if (set) { if (set.has(x)) return true; set.add(x); return false; }
    if (list.indexOf(x) >= 0) return true; list.push(x); return false;
  }
  function kill(res) { try { if (res && typeof res.dispose === 'function') { res.dispose(); return true; } } catch (e) { out.errors++; } return false; }
  function doTexture(t) {
    if (!t || !t.isTexture) return;
    if (seen(doneT, listT, t)) return;
    if (skipShared && isShared(t)) { out.skipped++; return; }
    if (kill(t)) out.textures++;
  }
  function doMaterial(m) {
    if (!m) return;
    if (Array.isArray(m)) { for (var k = 0; k < m.length; k++) doMaterial(m[k]); return; }
    if (typeof m !== 'object') return;
    if (seen(doneM, listM, m)) return;
    if (skipShared && isShared(m)) { out.skipped++; return; }
    var key;
    for (key in m) {
      var v;
      try { v = m[key]; } catch (e1) { continue; }
      if (v && v.isTexture) doTexture(v);
    }
    try {
      if (m.uniforms && typeof m.uniforms === 'object') {
        for (key in m.uniforms) {
          var u = m.uniforms[key];
          if (u && u.value && u.value.isTexture) doTexture(u.value);
          else if (Array.isArray(u && u.value)) { for (var j = 0; j < u.value.length; j++) if (u.value[j] && u.value[j].isTexture) doTexture(u.value[j]); }
        }
      }
    } catch (e2) {}
    if (kill(m)) out.materials++;
  }
  function visit(o) {
    if (!o || typeof o !== 'object') return;
    out.nodes++;
    try {
      var g = o.geometry;
      /* Sprite 는 three.js 전체가 공유하는 단일 내부 BufferGeometry 를 쓴다 → 해제하면 다른 스프라이트가 깨짐. 기본 보호. */
      if (g && !o.isSprite && !seen(doneG, listG, g)) {
        if (skipShared && isShared(g)) out.skipped++;
        else if (kill(g)) out.geometries++;
      }
    } catch (e3) { out.errors++; }
    try { if (o.material) doMaterial(o.material); } catch (e4) { out.errors++; }
  }
  try {
    if (typeof obj.traverse === 'function') obj.traverse(visit);
    else if (Array.isArray(obj)) { for (var i = 0; i < obj.length; i++) visit(obj[i]); }
    else visit(obj);
  } catch (e5) { out.errors++; }
  return out;
}

/* ---------- 공개 API ---------- */
var defaultMonitor = createMonitor();
var MobilePerf = {
  ready: true,
  VERSION: VERSION,
  TUNE: TUNE,
  createMonitor: createMonitor,
  sample: function (renderer, t) { return defaultMonitor.sample(renderer, t); },
  report: function () { return defaultMonitor.report(); },
  reset: function () { return defaultMonitor.reset(); },
  snapshot: snapshot,
  diff: diff,
  collectTextures: collectTextures,
  warmup: warmup,
  applyShadowPolicy: applyShadowPolicy,
  requestShadowUpdate: requestShadowUpdate,
  setLightEnabled: setLightEnabled,
  disposeTree: disposeTree,
  markShared: markShared,
  unmarkShared: unmarkShared,
  isShared: isShared
};
root.MobilePerf = MobilePerf;
try { root.CPL = root.CPL || {}; root.CPL.MOBILE_PERF = MobilePerf; } catch (e6) {}
})(typeof window !== 'undefined' && window ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [2/7] petland-v153-perf-fixes.js ─── */
/* 🐾 큐브 펫 랜드 v153 병렬6 — 모바일 GPU 병목 Top 5 실전 패치 런타임 (window.CPL.PERF_FIXES · window.CPLPerfFixes)
   기준: /workspace/work-v151-deploy @ fd3d13ee (?v=151) · Three.js r149 · 기존 파일(petland-lowspec.js 등) 무접촉 독립 모듈
   근거 문서: docs/V153-MOBILE-OPTIMIZATION.md §4 (병목 Top 5 · 전수 스캔 실측 파일:줄)

   패치 대상 5건 (실제 호출 지점):
     ① petland-v108-aqua3d.js buildScene — preserveDrawingBuffer:false(readback 0곳 검증)
        · antialias: 모바일 끔 · 모바일 PCFShadowMap · 그림자 맵 512(데스크톱 1024) · DPR 모바일 상한 1.75
     ② petland-arcade.js rushRewardTex / rushBombTex — anisotropy 8 하드코딩 → Math.min(4, maxAniso)
     ③ petland-arcade.js updateArcade(rush·survival) — 매 프레임 shadowMap.autoUpdate=true 제거
        → 모바일/low·ultra 티어는 autoUpdate=false 존중 + 1회성 needsUpdate=true (최대 4Hz/250ms)
     ④ 이 모듈 — 위 계산을 한곳에 모아 Node 로 검증 가능하게 한 순수 런타임 헬퍼(예외 0)
     ⑤ petland-v153-mobile-perf.js(window.MobilePerf · 9352133) 연동 —
        window.MobilePerf 가 있으면 applyShadowPolicy(정책 1회)·requestShadowUpdate(4Hz 스로틀)에 위임.
        없으면 같은 정책을 자체 구현(250ms 스로틀·PCFShadowMap)으로 안전하게 대체.

   모든 API 는 어떤 인자·환경에서도 예외를 밖으로 던지지 않는다(최적화 모듈이 게임을 멈추면 안 됨). */
(function (root) {
'use strict';
if (!root) return;
try { root.CPL = root.CPL || {}; } catch (e0) {}
if (root.CPL && root.CPL.PERF_FIXES && root.CPL.PERF_FIXES.ready) {
  try { root.CPLPerfFixes = root.CPL.PERF_FIXES; } catch (e1) {}
  return;
}

var VERSION = 'v153-perf-fixes-1';
var PCF_SHADOW_MAP = 1;            /* THREE.PCFShadowMap (r149) */
var PCF_SOFT_SHADOW_MAP = 2;       /* THREE.PCFSoftShadowMap (r149) */
var TUNE = {
  MOBILE_DPR_CAP: 1.75,            /* 아쿠아3D 모바일 DPR 상한 (데스크톱 2) */
  DESKTOP_DPR_CAP: 2,
  MOBILE_SHADOW_SIZE: 512,         /* 모바일 그림자 맵 (데스크톱 1024) */
  DESKTOP_SHADOW_SIZE: 1024,
  ANISO_CAP: 4,                    /* anisotropy 하드코딩 8 → 최대 4 */
  SHADOW_MIN_INTERVAL_MS: 250      /* 1회성 그림자 갱신 최소 간격 = 최대 4Hz */
};
var hasWeakMap = (typeof WeakMap === 'function');

function nowMs() {
  try { if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') return performance.now(); } catch (e0) {}
  return Date.now();
}
function isFiniteNum(n) { return typeof n === 'number' && isFinite(n); }

/* ---------- 모바일 판정 (W.isMobile 우선 → LOWSPEC → UA/coarse pointer) ---------- */
function detectMobileUA() {
  try {
    var nav = root.navigator;
    var ua = (nav && nav.userAgent) || '';
    if (/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua)) return true;
    if (typeof root.matchMedia === 'function') {
      var mq = root.matchMedia('(pointer: coarse)');
      if (mq && mq.matches) return true;
    }
  } catch (e) {}
  return false;
}
function isMobileDevice(W) {
  try {
    if (W && typeof W.isMobile === 'boolean') return W.isMobile;
  } catch (e0) {}
  try {
    var ls = root.CPL_LOWSPEC;
    if (ls && ls._internals && typeof ls._internals.isMobileDevice === 'function') return !!ls._internals.isMobileDevice();
  } catch (e1) {}
  return detectMobileUA();
}

/* ---------- ① 아쿠아3D 렌더러 옵션·DPR·그림자 ---------- */
function dprCap(dpr, isMobile) {
  var cap = isMobile ? TUNE.MOBILE_DPR_CAP : TUNE.DESKTOP_DPR_CAP;
  var d = +dpr;
  if (!(d > 0) || !isFinite(d)) return cap;
  return Math.min(d, cap);
}
function aquaRendererOptions(isMobile) {
  return {
    antialias: !isMobile,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  };
}
function aquaShadowType(THREE, isMobile) {
  if (isMobile) return (THREE && typeof THREE.PCFShadowMap === 'number') ? THREE.PCFShadowMap : PCF_SHADOW_MAP;
  return (THREE && typeof THREE.PCFSoftShadowMap === 'number') ? THREE.PCFSoftShadowMap : PCF_SOFT_SHADOW_MAP;
}
function shadowMapSize(isMobile) {
  return isMobile ? TUNE.MOBILE_SHADOW_SIZE : TUNE.DESKTOP_SHADOW_SIZE;
}

/* ---------- ② anisotropy 8 하드코딩 → Math.min(4, maxAniso) ---------- */
function anisotropyCap(renderer) {
  var maxAniso = 0;
  try {
    if (renderer && renderer.capabilities && typeof renderer.capabilities.getMaxAnisotropy === 'function') {
      maxAniso = +renderer.capabilities.getMaxAnisotropy() || 0;
    }
  } catch (e) {}
  if (!(maxAniso > 0)) maxAniso = TUNE.ANISO_CAP;   /* 미확인 → 4 (getMaxAnisotropy?.() || 4) */
  return Math.min(TUNE.ANISO_CAP, maxAniso);
}

/* ---------- ③ 아케이드 그림자 — 모바일/low·ultra: autoUpdate=false + 1회성 needsUpdate(4Hz) ---------- */
var policyMarks = hasWeakMap ? new WeakMap() : null;
var policyList = [];
var shadowMarks = hasWeakMap ? new WeakMap() : null;
var shadowList = [];
function getRecord(marks, list, key) {
  if (marks) { try { return marks.get(key) || null; } catch (e) { return null; } }
  for (var i = 0; i < list.length; i++) if (list[i].r === key) return list[i].s;
  return null;
}
function setRecord(marks, list, key, val) {
  if (marks) { try { marks.set(key, val); return; } catch (e) {} }
  for (var i = 0; i < list.length; i++) if (list[i].r === key) { list[i].s = val; return; }
  list.push({ r: key, s: val });
}

/* 1회성 그림자 갱신 요청 — MobilePerf.requestShadowUpdate 가 있으면 그 스로툴에 위임 */
function requestShadowUpdate(rr, t) {
  try {
    if (!rr || !rr.shadowMap) return false;
    var mp = root.MobilePerf;
    if (mp && typeof mp.requestShadowUpdate === 'function') {
      try { return !!mp.requestShadowUpdate(rr, t); } catch (e0) {}
    }
    var sm = rr.shadowMap;
    if (sm.autoUpdate !== false) return false;   /* 자동 갱신이면 요청 불필요 */
    var now = isFiniteNum(t) ? t : nowMs();
    var last = getRecord(shadowMarks, shadowList, rr);
    if (!last || typeof last.lastAt !== 'number') last = { lastAt: -1e9, updates: 0, skipped: 0 };
    if ((now - last.lastAt) >= TUNE.SHADOW_MIN_INTERVAL_MS) {
      sm.needsUpdate = true; last.lastAt = now; last.updates++;
      setRecord(shadowMarks, shadowList, rr, last);
      return true;
    }
    last.skipped++;
    setRecord(shadowMarks, shadowList, rr, last);
    return false;
  } catch (e1) { return false; }
}

/* 아케이드(rush·survival) 그림자 정책 — 매 프레임 불러도 정책 적용은 등급/기기 변경 시 1회만.
   반환: { ok, throttled, autoUpdate, needsUpdate, requested, policyApplied, via, type, quality }
   opts: { mobile?: boolean, t?: number, now?: number, mobilePerf?: object } */
function applyArcadeShadow(rr, quality, opts) {
  var out = { ok: false, throttled: false, autoUpdate: null, needsUpdate: false, requested: false, policyApplied: false, via: 'none', type: null, quality: quality == null ? '' : String(quality) };
  try {
    if (!rr || !rr.shadowMap) return out;
    var sm = rr.shadowMap;
    var o = opts || {};
    var mobile = (typeof o.mobile === 'boolean') ? o.mobile : isMobileDevice(root.CPL && root.CPL.W);
    var q = String(quality == null ? '' : quality).toLowerCase();
    var lowTier = (q === 'low' || q === 'ultra');
    var throttled = !!(mobile || lowTier);
    var mp = o.mobilePerf || root.MobilePerf;
    var key = (q || 'auto') + '|' + (mobile ? 'm' : 'd');
    var rec = getRecord(policyMarks, policyList, rr);
    out.throttled = throttled;
    out.type = (typeof sm.type === 'number') ? sm.type : null;

    if (throttled) {
      sm.autoUpdate = false;
      if (!rec || rec.key !== key) {
        var prevType = out.type;
        /* MobilePerf.applyShadowPolicy 는 호출 시마다 needsUpdate=true → 정책은 1회만 적용 */
        if (mp && typeof mp.applyShadowPolicy === 'function') {
          try {
            var pr = mp.applyShadowPolicy(rr, q || (mobile ? 'mid' : 'low'), { mobile: mobile, now: isFiniteNum(o.now) ? o.now : undefined });
            if (pr && pr.ok) { out.policyApplied = true; out.via = 'mobile-perf'; }
          } catch (e0) {}
        }
        if (!out.policyApplied) {
          if (typeof sm.type === 'number' && sm.type > PCF_SHADOW_MAP) sm.type = PCF_SHADOW_MAP;
          sm.needsUpdate = true;                 /* 첫 프레임 1회 갱신 */
          out.via = 'inline';
        }
        setRecord(policyMarks, policyList, rr, { key: key, throttled: true, via: out.via, prevType: prevType });
      } else {
        out.via = rec.via || 'inline';
      }
      out.requested = requestShadowUpdate(rr, isFiniteNum(o.t) ? o.t : undefined);
      out.needsUpdate = !!sm.needsUpdate;
      out.autoUpdate = sm.autoUpdate;
      out.type = (typeof sm.type === 'number') ? sm.type : null;
      out.ok = true;
      return out;
    }

    /* 데스크톱 mid/high — 기존 동작 유지(매 프레임 자동 갱신) */
    sm.autoUpdate = true;
    if (rec && rec.throttled) {
      if (mp && typeof mp.applyShadowPolicy === 'function' && rec.via === 'mobile-perf') {
        try { mp.applyShadowPolicy(rr, q || 'high', { mobile: false, now: isFiniteNum(o.now) ? o.now : undefined }); } catch (e1) {}
      } else if (rec.via === 'inline' && typeof sm.type === 'number' && sm.type === PCF_SHADOW_MAP && typeof rec.prevType === 'number') {
        sm.type = rec.prevType;
      }
      setRecord(policyMarks, policyList, rr, { key: key, throttled: false, via: 'desktop', prevType: null });
    } else if (!rec) {
      setRecord(policyMarks, policyList, rr, { key: key, throttled: false, via: 'desktop', prevType: null });
    }
    out.autoUpdate = true;
    out.type = (typeof sm.type === 'number') ? sm.type : null;
    out.via = 'desktop';
    out.ok = true;
    return out;
  } catch (e2) {}
  return out;
}

/* 테스트용 상태 초기화 */
function resetShadowState() {
  try {
    policyMarks = hasWeakMap ? new WeakMap() : null;
    policyList = [];
    shadowMarks = hasWeakMap ? new WeakMap() : null;
    shadowList = [];
    var mp = root.MobilePerf;
    if (mp && typeof mp._resetShadowState === 'function') { try { mp._resetShadowState(); } catch (e0) {} }
  } catch (e1) {}
}

var API = {
  ready: true,
  VERSION: VERSION,
  TUNE: TUNE,
  isMobileDevice: isMobileDevice,
  dprCap: dprCap,
  aquaRendererOptions: aquaRendererOptions,
  aquaShadowType: aquaShadowType,
  shadowMapSize: shadowMapSize,
  anisotropyCap: anisotropyCap,
  applyArcadeShadow: applyArcadeShadow,
  requestShadowUpdate: requestShadowUpdate,
  resetShadowState: resetShadowState
};

try { root.CPL.PERF_FIXES = API; } catch (e2) {}
try { root.CPLPerfFixes = API; } catch (e3) {}
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [3/7] petland-v153-kaykit-catalog.js ─── */
/* 📦 v153 병렬 3 — KayKit CC0 4팩 테마 카탈로그 로더 (`window.KayKitCatalog`)
   "다 추가해" / "다 활용할 방법도 생각하도" / "로블록스 처럼 나중에는 그런 게임 방식으로 확장할거야 게임속 세상"

   데이터: assets/models/kaykit/catalog.json (schema `kaykit-catalog/1`)
     - 4팩: adventurers(모험가 옷장) · forest(자연 숲) · medieval(중세 마을) · city(현대 시티) — 전부 CC0 1.0
     - 333모델 · 676파일 · 11.02MB (경량 선별 — CREDITS.md·catalog.packs[*].omitted 참고)
   이 모듈은 데이터를 복제하지 않는다 — catalog.json 하나만 읽어 인덱스를 만든다.

   사용법 (브라우저):
     KayKitCatalog.loadCatalog().then(function(){
        return KayKitCatalog.loadTheme('medieval');        // 테마 대표 모델(중세 37종)을 GLTFLoader 캐시로 로드
     }).then(function(res){ res.models.forEach(function(m){ scene.add(m.gltf.scene.clone(true)); }); });
     var e = KayKitCatalog.getModel('forest', 'tree_1_a_color1');   // 조회(동기)
     KayKitCatalog.loadModel(e).then(function(gltf){ ... });       // 같은 모델은 캐시 1회만 요청

   API 요약:
     카탈로그  setCatalog(cat) · getCatalog() · isReady() · loadCatalog(opts?) → Promise<catalog>
     조회      packIds() · themeIds() · getPack(id) · getTheme(id) · resolveTheme(id) (미지 테마 → 기본 테마 폴백)
              getModel(pack, id) / getModel('pack/id') · listModels(pack, filter?) · themeModels(theme) · resolvePath(x)
     로더      loadModel(model|pack, id?) → Promise<gltf> (키 단위 캐시·중복 요청 0)
              loadPack(pack, filter?) → Promise<{pack, models[], failed[]}>
              loadTheme(theme, opts?) → Promise<{theme, requested, fallback, label, emoji, block, models[], failed[]}>
              clearCache() · cacheSize() · stats() · getStats()
*/
(function (root) {
  'use strict';

  var ROOT_DIR = 'assets/models/kaykit/';
  var CATALOG_URL = ROOT_DIR + 'catalog.json';
  var DEFAULT_THEME = 'forest';
  var SCHEMA = 'kaykit-catalog/1';

  var catalog = null;
  var catalogPromise = null;
  var index = { models: Object.create(null), packs: Object.create(null), themes: Object.create(null) };
  var cache = Object.create(null);              /* key → Promise<gltf> */
  var stats = { catalogLoads: 0, requests: 0, loaded: 0, failed: 0, cacheHits: 0, themeLoads: 0 };

  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function copy(o) { var r = {}; for (var k in o) if (own(o, k)) r[k] = o[k]; return r; }

  /* ------------------------------------------------------------------ 카탈로그 */
  function buildIndex(cat) {
    var models = Object.create(null), packs = Object.create(null), themes = Object.create(null);
    for (var pid in cat.packs) {
      if (!own(cat.packs, pid)) continue;
      var pk = cat.packs[pid];
      packs[pid] = pk;
      var list = pk.models || [];
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        var e = copy(m);
        e.pack = pid;
        e.id = String(m.id);
        e.key = pid + '/' + e.id.toLowerCase();
        e.path = ROOT_DIR + m.file;
        models[e.key] = e;
      }
    }
    for (var tid in cat.themes) {
      if (own(cat.themes, tid)) themes[tid] = cat.themes[tid];
    }
    index.models = models; index.packs = packs; index.themes = themes;
  }

  function setCatalog(cat) {
    if (!cat || typeof cat !== 'object' || !cat.packs || typeof cat.packs !== 'object') {
      throw new TypeError('KayKitCatalog: invalid catalog (packs missing)');
    }
    catalog = cat;
    buildIndex(cat);
    return catalog;
  }

  function getCatalog() { return catalog; }
  function isReady() { return !!catalog; }

  function loadCatalog(opts) {
    if (catalog) return Promise.resolve(catalog);
    if (catalogPromise) return catalogPromise;
    var url = (opts && opts.url) || CATALOG_URL;
    var p;
    if (typeof root.fetch === 'function') {
      p = root.fetch(url).then(function (res) {
        if (!res || (res.ok === false)) throw new Error('KayKitCatalog: catalog fetch failed (' + (res && res.status) + ') ' + url);
        return res.json();
      }).then(function (json) {
        stats.catalogLoads++;
        return setCatalog(json);
      });
    } else if (typeof root.XMLHttpRequest === 'function') {
      p = new Promise(function (resolve, reject) {
        try {
          var xhr = new root.XMLHttpRequest();
          xhr.open('GET', url, true);
          xhr.onload = function () {
            if (xhr.status && xhr.status >= 400) { reject(new Error('KayKitCatalog: catalog XHR failed (' + xhr.status + ') ' + url)); return; }
            try { stats.catalogLoads++; resolve(setCatalog(JSON.parse(xhr.responseText))); } catch (e) { reject(e); }
          };
          xhr.onerror = function () { reject(new Error('KayKitCatalog: catalog XHR network error ' + url)); };
          xhr.send();
        } catch (e) { reject(e); }
      });
    } else {
      p = Promise.reject(new Error('KayKitCatalog: no fetch/XHR to load ' + url + ' — call setCatalog() with the parsed JSON'));
    }
    catalogPromise = p;
    /* 실패하면 다음 호출이 다시 시도할 수 있게 약속을 비운다 */
    p.then(null, function () { catalogPromise = null; });
    return p;
  }

  /* ------------------------------------------------------------------ 조회 */
  function packIds() { var a = [], k; for (k in index.packs) a.push(k); return a; }
  function themeIds() { var a = [], k; for (k in index.themes) a.push(k); return a; }
  function getPack(packId) { return (packId != null && own(index.packs, packId)) ? index.packs[packId] : null; }
  function getTheme(themeId) { return (themeId != null && own(index.themes, themeId)) ? index.themes[themeId] : null; }

  /* 미지 테마 → 기본 테마(forest)로 폴백하고 fallback:true 로 알린다 */
  function resolveTheme(themeId) {
    if (!catalog) return null;
    var requested = themeId == null ? null : String(themeId);
    var t = requested != null ? getTheme(requested) : null;
    if (t) return { id: t.id, theme: t, fallback: false, requested: requested };
    var d = getTheme(DEFAULT_THEME);
    if (!d) { var ids = themeIds(); d = ids.length ? getTheme(ids[0]) : null; }
    if (!d) return null;
    return { id: d.id, theme: d, fallback: true, requested: requested };
  }

  function getModel(a, b) {
    if (!catalog) return null;
    if (b !== undefined && b !== null) {
      var k1 = String(a) + '/' + String(b).toLowerCase();
      return own(index.models, k1) ? index.models[k1] : null;
    }
    var key = String(a);
    var slash = key.indexOf('/');
    if (slash >= 0) {
      var k2 = key.slice(0, slash) + '/' + key.slice(slash + 1).toLowerCase();
      return own(index.models, k2) ? index.models[k2] : null;
    }
    var low = key.toLowerCase(), hit = null;
    for (var k in index.models) { if (index.models[k].id.toLowerCase() === low) { hit = index.models[k]; break; } }
    return hit;
  }

  function matchFilter(e, f) {
    if (!f) return true;
    if (f.category && e.category !== f.category) return false;
    if (f.role && e.role !== f.role) return false;
    if (f.format && e.format !== f.format) return false;
    if (f.tag && (e.tags || []).indexOf(f.tag) < 0) return false;
    return true;
  }

  function listModels(packId, filter) {
    var pk = getPack(packId);
    if (!pk) return [];
    var out = [], list = pk.models || [];
    for (var i = 0; i < list.length; i++) {
      var e = index.models[packId + '/' + String(list[i].id).toLowerCase()];
      if (e && matchFilter(e, filter)) out.push(e);
    }
    return out;
  }

  /* 테마 대표(featured) 모델 목록 — 미지 테마면 기본 테마로 폴백 */
  function themeModels(themeId) {
    var r = resolveTheme(themeId);
    if (!r || !r.theme) return [];
    var out = [], ids = r.theme.featured || [];
    for (var i = 0; i < ids.length; i++) {
      var e = getModel(r.theme.pack, ids[i]);
      if (e) out.push(e);
    }
    return out;
  }

  function resolvePath(x) {
    if (!x) return null;
    if (typeof x === 'string') return x.indexOf(ROOT_DIR) === 0 ? x : ROOT_DIR + x;
    if (x.file) return ROOT_DIR + x.file;
    if (x.path) return x.path;
    return null;
  }

  /* ------------------------------------------------------------------ GLTFLoader 캐시 로더 */
  function asEntry(a, b) {
    if (a && typeof a === 'object') {
      if (a.key && own(index.models, a.key)) return index.models[a.key];
      /* v155: 옷장 아이템({slot,id,file,...})처럼 key 없이 id 만 가진 객체도 카탈로그 항목으로 해석 */
      if (a.id != null && catalog) {
        var hit = (a.pack ? getModel(a.pack, a.id) : null) || getModel(a.id);
        if (hit) return hit;
      }
      return a;
    }
    if (b !== undefined && b !== null) return getModel(a, b);
    return getModel(a);
  }

  function loadModel(a, b, opts) {
    var entry = asEntry(a, b);
    if (!entry || !entry.file) {
      return Promise.reject(new Error('KayKitCatalog: unknown model ' + (typeof a === 'object' ? JSON.stringify(a && (a.key || a.id) || null) : a + (b !== undefined && b !== null ? '/' + b : ''))));
    }
    var key = entry.key || ('file:' + entry.file);
    if (cache[key]) { stats.cacheHits++; return cache[key]; }
    var url = ROOT_DIR + entry.file + ((opts && opts.version) ? ('?v=' + opts.version) : '');
    var p = new Promise(function (resolve, reject) {
      try {
        var THREE = root.THREE;
        if (!THREE || typeof THREE.GLTFLoader !== 'function') throw new Error('KayKitCatalog: THREE.GLTFLoader unavailable');
        stats.requests++;
        var loader = new THREE.GLTFLoader();
        loader.load(url, function (gltf) {
          stats.loaded++;
          resolve(gltf);
        }, undefined, function (err) {
          stats.failed++;
          reject((err && err.message) ? err : new Error('KayKitCatalog: load failed ' + url));
        });
      } catch (e) {
        stats.failed++;
        reject(e);
      }
    });
    cache[key] = p;
    /* 실패(동기 throw 포함)하면 이 키만 캐시에서 지운다 — 다음 호출이 다시 시도할 수 있게 */
    p.then(null, function () { if (cache[key] === p) delete cache[key]; });
    return p;
  }

  function loadPack(packId, filter, opts) {
    var list = listModels(packId, filter);
    if (!list.length) return Promise.resolve({ pack: packId, models: [], failed: [] });
    var jobs = list.map(function (e) {
      return loadModel(e, undefined, opts).then(
        function (gltf) { return { entry: e, gltf: gltf }; },
        function (err) { return { entry: e, error: err }; }
      );
    });
    return Promise.all(jobs).then(function (rs) {
      var models = [], failed = [];
      for (var i = 0; i < rs.length; i++) {
        var r = rs[i], e = r.entry;
        if (r.error) { failed.push({ key: e.key, pack: e.pack, id: e.id, file: e.file, error: String((r.error && r.error.message) || r.error) }); continue; }
        models.push({ key: e.key, pack: e.pack, id: e.id, name: e.name, file: e.file, path: e.path, category: e.category, role: e.role, tags: e.tags, size: e.size, gltf: r.gltf });
      }
      return { pack: packId, models: models, failed: failed };
    });
  }

  /* 테마 단위 로드 — 기본은 featured 대표 모델만(경량), opts.all === true 면 그 팩 전체 */
  function loadTheme(themeId, opts) {
    if (!catalog) return Promise.reject(new Error('KayKitCatalog: catalog not loaded — call loadCatalog() or setCatalog() first'));
    var r = resolveTheme(themeId);
    if (!r || !r.theme) return Promise.reject(new Error('KayKitCatalog: no themes in catalog'));
    stats.themeLoads++;
    var pack = r.theme.pack;
    var ids;
    if (opts && opts.all) {
      ids = listModels(pack).map(function (e) { return e.id; });
    } else {
      ids = (r.theme.featured || []).slice();
    }
    var jobs = ids.map(function (id) {
      var e = getModel(pack, id);
      if (!e) return Promise.resolve({ entry: { key: pack + '/' + id, pack: pack, id: id, file: '' }, error: new Error('KayKitCatalog: unknown featured id ' + pack + '/' + id) });
      return loadModel(e, undefined, opts).then(
        function (gltf) { return { entry: e, gltf: gltf }; },
        function (err) { return { entry: e, error: err }; }
      );
    });
    return Promise.all(jobs).then(function (rs) {
      var models = [], failed = [];
      for (var i = 0; i < rs.length; i++) {
        var x = rs[i], e = x.entry;
        if (x.error) { failed.push({ key: e.key, pack: e.pack, id: e.id, file: e.file, error: String((x.error && x.error.message) || x.error) }); continue; }
        models.push({ key: e.key, pack: e.pack, id: e.id, name: e.name, file: e.file, path: e.path, category: e.category, role: e.role, tags: e.tags, size: e.size, gltf: x.gltf });
      }
      return {
        theme: r.id, requested: r.requested, fallback: r.fallback,
        label: r.theme.label, emoji: r.theme.emoji, block: r.theme.block,
        pack: pack, models: models, failed: failed
      };
    });
  }

  function clearCache() {
    var n = 0; for (var k in cache) if (own(cache, k)) n++;
    cache = Object.create(null);
    return n;
  }
  function cacheSize() { var n = 0; for (var k in cache) if (own(cache, k)) n++; return n; }
  function statsCopy() { return copy(stats); }

  var API = {
    ROOT_DIR: ROOT_DIR, CATALOG_URL: CATALOG_URL, DEFAULT_THEME: DEFAULT_THEME, SCHEMA: SCHEMA,
    setCatalog: setCatalog, getCatalog: getCatalog, isReady: isReady, loadCatalog: loadCatalog,
    packIds: packIds, themeIds: themeIds, getPack: getPack, getTheme: getTheme, resolveTheme: resolveTheme,
    getModel: getModel, listModels: listModels, themeModels: themeModels, resolvePath: resolvePath,
    loadModel: loadModel, loadPack: loadPack, loadTheme: loadTheme,
    clearCache: clearCache, cacheSize: cacheSize, stats: statsCopy, getStats: statsCopy
  };

  root.KayKitCatalog = API;
  if (root.CPL && typeof root.CPL === 'object') root.CPL.KayKitCatalog = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [4/7] petland-v153-world-hub.js ─── */
/* 🗺️ 큐브 펫 랜드 v153 병렬 7 — 로블록스식 「게임 속 세상」 월드 포탈 허브 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   사용자 비전 #67426: "로블록스 처럼 나중에는 그런 게임 방식으로 확장할거야 게임속 세상"

   ■ 1) 테마 월드 6종 레지스트리 — window.WorldHub.WORLDS
        plaza    햇살 광장   기본 홈 (필드 · 광장)
        forest   에메랄드 숲  숲 테마 월드  (v162 근경 랜드마크 + 외곽 자연 소품 + 테마 색감)
        medieval 중세 왕국   중세 테마 월드 (v162 근경 랜드마크 + 외곽 성·마을 소품 + 테마 색감)
        city     모던 시티   도시 테마 월드 (v162 근경 랜드마크 + 외곽 빌딩·도로 소품 + 테마 색감)
        arcade   오락실 파크  미니게임 허브 → UI.arcade.openHub()
        aqua     오션 먹방   심해 아쿠아 → 오션 먹방! 미니게임
        각 월드: id · name · emoji(버튼·토스트용) · accentColor · desc · kaykitTheme · status('ready'|'preview') · badge · enter()

   ■ 2) 「게임 속 세상」 월드 선택 모달 — open() / close() / toggle()  [v162 디자인 리뉴얼]
        · #v153WorldModal.v9-modal (기존 .v9-modal.open → worldBlocked() 가 뒤쪽 3D rAF 를 자동 스킵)
        · 100% 불투명 웜크림(#FFF9EF) / 딥틸(#0F766E) 카드 · 상단 고정(sticky) 헤더 + ✕ 인라인 SVG 닫기
        · 월드 카드 2열(세로) · 가로모드(max-height 560px) 3열 · 카드마다 현재 테마 'current' 표시
        · 카드 = 16:10 컬러 그라디언트 썸네일 헤더(미니 SVG 실루엣 엠블럼) + 짧은 이름 + 상태 배지 딱 1개 + 짧은 소개 한 줄
          — 카드 이모지 0 · 좌측 색띠 0 · 중복 배지 0 · 개발자 문구(에셋 수/CC0) 0
        · KayKitCatalog 연동 준비 상태(counts.total, 없으면 정적 105/159/41)는 kaykitInfo() 숫자만 유지(화면 미노출)
          · loadCatalog() 는 조용히 prime
        · 선택 시 안전 이동
            plaza/forest/medieval/city → (다른 모드면 exit* 로 복귀) + 광장 스폰(0, 5.6) + 테마 뱃지/배경 색감
            arcade → 오락실 허브(UI.arcade.openHub) · aqua → 오션 먹방!(UI.arcade.startFromHub('aqua', stage))
            실패 시 무해 폴백(버튼 클릭 → 없으면 ok:false, 저장/이벤트 없음)
        · 선택 성공 시: D.game.worldHub 하위 키(theme·lastWorld·visited·lastAt·v) 저장
          (SAVE_KEY · SAVE_VERSION 불변 · D.defaultGame/D.load/D.reset 안전 래핑)
        · window 로 'cpl:world' CustomEvent 브로드캐스트(detail = id/world/theme/name/emoji/accent/
          kaykitTheme/status/action/mode/at/source)
        · FunLoop.notify('visit', 1, { world, via:'worldHub' }) 안전 연동 (없거나 던져도 무해 no-op)
        · 테마 배경 색감: #v153WorldTint (fixed inset 0 · pointer-events none · 가장자리 틴트 alpha ≤ .14)

   ■ 3) 우상단 미니 월드 진입 버튼 — #v153WorldBtn  (v163 #69073 — 상단 동그라미와 1:1 원형)
        · body 직속(fixed) · #hudTR 안에 넣지 않는다 · 포커스 가능한 실제 <button> · aria-label="월드"
        · 텍스트 알약(84×32) 폐기 → 상단 원형(#hudTR .v9-iconbtn)과 같은 원형 지구 SVG 아이콘 버튼
          세로 34×34(아이콘 22px = 65%) · 가로 28×28(아이콘 17px = 61%) · 웜크림 · var(--v125-sh) · 무테두리
        · 자리: 상단 원형 그리드의 «맨 아래 오른쪽 칸» — 오른쪽 원형 열과 정확히 수직 정렬
          (세로 390×844 → x 346..380 · y 100..134 = #hudTR(307..380, 22..134)의 빈 오른쪽 아래 칸, 접힘 5칸 · 펼침 9칸이면 178..212
           가로 844×390 → x 808..836 · y 36..64 = #hudTR 1행(bottom 32) 바로 아래 + 4, 오른쪽 정렬)
        · 모드는 CSS 로만: body.mode-field 일 때만 표시 · 모달(.v9-modal.open 등)·미니게임
          (#arcadePlay.show · #arcadeResult.show · #svDraft.show 등)·HUD 편집 시 자동 숨김
        · 0px² — 순수 기하 모델(candidateSlots · modelObstacles · chooseSlot · overlapArea) +
          실행 중 실측(placeUI: getBoundingClientRect). 세로는 #hudTR 실측 bbox 의 맨 아래 오른쪽 칸이
          보이는 상단 원형 버튼(tight)과 겹침 0 일 때만 쓰고, 아니면 바로 아래 줄 → 못 쓰면 숨김(noslot).
            세로  P1 그리드 빈 칸(맨 아래 오른쪽) → P2 그리드 바로 아래 줄 오른쪽 정렬 → 숨김
            가로(max-height 560px)  L1 #hudTR 바로 아래 오른쪽 → L2 바로 아래 왼쪽 → L3 좌측 상단 아래 → 숨김
        · #hudTR 이 접힘/펼침으로 바뀌면(body.tr-collapsed MutationObserver) 실측 칸이 달라지므로 곧바로 재배치
        · 원형 버튼은 상단 동그라미와 같은 border-radius:50% · 지구 아이콘은 <circle> 없이 path·ellipse 만

     공개 API — window.WorldHub (별칭 CPL.WorldHub · CPL.V153WorldHub)
       version · name · STYLE_ID · CSS_HREF · MODAL_ID · BTN_ID · TINT_ID · LAYOUT · GAP
       WORLDS · WORLD_BY_ID · worldIds() · getWorld(id)
       defaultWorldHubState() · ensureState() · getTheme() · applyTheme(id, silent) · restoreTheme()
       kaykitInfo(world) · kaykitCount(theme) · primeKaykit()
       open(opts?) · close() · toggle() · isOpen() · renderCards() · refreshButton() · syncButton()
       shouldShow(env) · enterWorld(id, opts?) · go(id, opts?) (별칭)
       layoutMode(vw, vh) · candidateSlots(vw, vh) · modelObstacles(vw, vh, present?) ·
       btnRect(vw, vh, present?) · chooseSlot(vw, vh, obstacles?) · overlapArea(a, b) · placeUI()
       installCss(doc?) · ensureDom(doc?) · bindEvents() · hookDataApi() · boot() · stats
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 153;
var NAME = 'WorldHub';
var STYLE_ID = 'v153-world-hub-css';
var CSS_HREF = 'style-v153-world-hub.css?v=174';
var MODAL_ID = 'v153WorldModal';
var BTN_ID = 'v153WorldBtn';
var TINT_ID = 'v153WorldTint';
var SUBKEY = 'worldHub';
var STATE_V = 1;
var GAP = 8;                    /* 상단 HUD·칩과 최소 간격(px) — chooseSlot 이 장애물을 GAP 만큼 부풀려 검사 */
var PLAZA_SPAWN = { x: 0, z: 5.6, facing: Math.PI };

/* ================================================================ 0) 기하 상수 — style-v153-world-hub.css 와 1:1 */
var LAYOUT = {
  /* 버튼 크기 (세로 / 가로) — 상단 원형(#hudTR .v9-iconbtn)과 동일 */
  pW: 34, pH: 34, lW: 28, lH: 28,
  /* 세로 슬롯 기본값 — #hudTR(오른쪽 원형 그리드 · right 10 · top 22 · 73×112 · bottom 134)의 «맨 아래 오른쪽 칸»
     접힘 5개(petRing·오락실·가방·더보기·접기) → 빈 칸 (346,100) · 펼침 9개 → 빈 칸 (346,178)
     같은 34×34 · 줄 간격 5 · 오른쪽 끝 = #hudTR 오른쪽 끝(380) → 상단 원형 오른쪽 열과 정확히 수직 정렬 */
  pRight: 10, pGap: 5,
  /* 가로(max-height 560px) 슬롯 기본값 — #hudTR(1행 · right 8 · top 4 · 156×28 · bottom 32) 바로 아래, 오른쪽 정렬 (808,36) */
  lRight: 8, lTop: 36, lGap: 4, lLeft: 8, lAltTop: 112,
  /* 기존 HUD 실측 모델 (#hudTR · #hudTL · #v152mhCtx · #v152FunChip/#flMini) — 390×844 / 844×390 실측 */
  hudTR:    { right: 10, top: 22, w: 73,  h: 112 },   /* 세로: 34 + 5 + (34 + 5 + 34) — 접힘 기본 */
  hudTL:    { left: 0,   top: 10, w: 200, h: 190 },   /* 세로 좌상단(미니맵+칩) 보수적 최대 */
  funChip:  { right: 12, top: 216, w: 84, h: 28 },    /* 세로 FunLoop 칩 */
  mh:       { right: 8,  w: 232, h: 52, bottomMin: 302, bottomMax: 356, vhGap: 356 }, /* #v152mhCtx */
  landHudTL:{ left: 8,  top: 4, w: 255, h: 38 },      /* 가로 슬림 HUD (v152 가로모드) */
  landHudTR:{ right: 8, top: 4, w: 156, h: 28 },      /* 가로 1행: 펫링 28 + 4 + 도구 124 */
  landHero: { left: 8,  top: 46, w: 132, h: 22 },
  landFun:  { left: 8,  top: 76, w: 84, h: 28 }
};

/* ================================================================ 1) 월드 레지스트리 (6종)
   v162: 카드 = 16:10 그라디언트 썸네일(실루엣 엠블럼) + 짧은 이름 + 상태 배지 딱 1개 + 짧은 소개.
   `badge` 는 월드마다 정확히 1개 · `gradient` 는 썸네일 배경 2색(위→아래 밝음→진함) · `emblem` 은 실루엣 SVG 키. */
var WORLDS = [
  {
    id: 'plaza', name: '햇살 광장', emoji: '🌞', accentColor: '#E0A020',
    desc: '햇살 가득한 분수 광장',
    gradient: ['#FFD35C', '#E58A16'], emblem: 'sun',
    kaykitTheme: null, kaykitCount: 0,
    status: 'ready', badge: '기본 홈', kind: 'field',
    enter: function (opts) { return enterWorld('plaza', opts); }
  },
  {
    id: 'forest', name: '에메랄드 숲', emoji: '🌲', accentColor: '#2F8F5B',
    desc: '초록 숲 테마 마을',
    gradient: ['#63C78A', '#1F7A4D'], emblem: 'forest',
    kaykitTheme: 'forest', kaykitCount: 105,
    status: 'preview', badge: '숲 테마', kind: 'field',
    enter: function (opts) { return enterWorld('forest', opts); }
  },
  {
    id: 'medieval', name: '중세 왕국', emoji: '🏰', accentColor: '#6B4FA8',
    desc: '성과 시장이 있는 마을',
    gradient: ['#A88BE0', '#5B3E9E'], emblem: 'castle',
    kaykitTheme: 'medieval', kaykitCount: 159,
    status: 'preview', badge: '중세 테마', kind: 'field',
    enter: function (opts) { return enterWorld('medieval', opts); }
  },
  {
    id: 'city', name: '모던 시티', emoji: '🏙️', accentColor: '#3B7DD8',
    desc: '빌딩과 도로의 도시',
    gradient: ['#7DB7FF', '#2D6BC4'], emblem: 'city',
    kaykitTheme: 'city', kaykitCount: 41,
    status: 'preview', badge: '도시 테마', kind: 'field',
    enter: function (opts) { return enterWorld('city', opts); }
  },
  {
    id: 'arcade', name: '오락실 파크', emoji: '🕹️', accentColor: '#E8703D',
    desc: '미니게임 5종 오락실',
    gradient: ['#FF9A6B', '#D9541F'], emblem: 'arcade',
    kaykitTheme: null, kaykitCount: 0,
    status: 'ready', badge: '미니게임 허브', kind: 'arcade',
    enter: function (opts) { return enterWorld('arcade', opts); }
  },
  {
    id: 'aqua', name: '오션 먹방', emoji: '🐠', accentColor: '#12A6D8',
    desc: '심해에서 먹고 커져요',
    gradient: ['#5BD5F2', '#0B7EB5'], emblem: 'fish',
    kaykitTheme: null, kaykitCount: 0,
    status: 'ready', badge: '심해 아쿠아', kind: 'aqua',
    enter: function (opts) { return enterWorld('aqua', opts); }
  }
];

/* v168(#44425): 카드 풀블리드 멀티 레이어 월드 일러스트 — viewBox 0 0 160 100 · 16:10 · <circle> 0 · 외부 요청 0
   세계마다 하늘 그라디언트 · 광원 · 원경 · 지형 · 랜드마크 · 전경 디테일을 겹쳐 «한눈에 어떤 세상인지» 구분되게 그린다.
   id 는 무대별 접두어(v168p-·f-·m-·c-·a-·q-)로 겹치지 않는다. */
var ART = {
  /* 햇살 광장 — 노을빛 광장 · 분수 · 햇살 · 시장 천막 */
  sun: '<defs>' +
    '<linearGradient id="v168p-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF2BE"/><stop offset=".52" stop-color="#FFC85C"/><stop offset="1" stop-color="#F79228"/></linearGradient>' +
    '<radialGradient id="v168p-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF8D2" stop-opacity=".95"/><stop offset="1" stop-color="#FFF8D2" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="v168p-gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE6A6"/><stop offset="1" stop-color="#EE9526"/></linearGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168p-sky)"/>' +
    '<ellipse cx="46" cy="31" rx="46" ry="38" fill="url(#v168p-glow)"/>' +
    '<g fill="#FFF6C4" opacity=".9">' +
      '<polygon points="62.9,27.9 62.9,32.1 73,30"/><polygon points="59.4,40.5 56.5,43.4 65,48.8"/><polygon points="43.9,47 48.1,47 46,57"/><polygon points="32.6,43.4 35.5,40.5 27,48.8"/>' +
      '<polygon points="29.1,32.1 29.1,27.9 19,30"/><polygon points="32.6,19.5 35.5,16.6 27,11.2"/><polygon points="48.1,13 43.9,13 46,3"/><polygon points="56.5,16.6 59.4,19.5 65,11.2"/>' +
    '</g>' +
    '<ellipse cx="46" cy="31" rx="13" ry="13" fill="#FFF9D6"/>' +
    '<ellipse cx="42" cy="27" rx="5" ry="3.4" fill="#FFFFFF" opacity=".55"/>' +
    '<g fill="#FFFFFF" opacity=".82"><ellipse cx="108" cy="18" rx="11" ry="5"/><ellipse cx="117" cy="16" rx="8" ry="4.4"/><ellipse cx="100" cy="20" rx="7" ry="3.6"/><ellipse cx="138" cy="30" rx="8" ry="3.4"/><ellipse cx="145" cy="29" rx="5.5" ry="2.8"/></g>' +
    '<path d="M0 63 Q18 50 36 58 T72 56 T108 60 T160 53 V100 H0 Z" fill="#F3B04C" opacity=".62"/>' +
    '<path d="M0 67 Q30 60 62 66 T128 63 T160 67 V100 H0 Z" fill="#8FCB62"/>' +
    '<path d="M0 73 Q40 66 80 69 T160 70 V100 H0 Z" fill="url(#v168p-gnd)"/>' +
    '<g fill="#FFF6D2" opacity=".4"><polygon points="78,70 82,70 104,100 56,100"/><polygon points="46,70 48,70 30,100 20,100"/><polygon points="112,70 114,70 142,100 132,100"/></g>' +
    '<g><ellipse cx="80" cy="86" rx="27" ry="8" fill="#FFEFC2"/><ellipse cx="80" cy="84.4" rx="21" ry="5.6" fill="#63CFF2"/><ellipse cx="80" cy="83.6" rx="14" ry="3.4" fill="#9BE4FB"/><rect x="77.4" y="69" width="5.2" height="15" rx="1" fill="#FFE7A8"/><rect x="80.4" y="69" width="2.2" height="15" fill="#E2A84C"/><ellipse cx="80" cy="68.6" rx="9.6" ry="3.2" fill="#FFF1C6"/><ellipse cx="80" cy="68" rx="6.6" ry="1.9" fill="#7FDBF7"/><ellipse cx="80" cy="62.4" rx="1.5" ry="4.4" fill="#C6F2FF"/><ellipse cx="74.6" cy="64.6" rx="1.2" ry="3" fill="#C6F2FF" opacity=".9"/><ellipse cx="85.4" cy="64.6" rx="1.2" ry="3" fill="#C6F2FF" opacity=".9"/></g>' +
    '<g><ellipse cx="10" cy="72" rx="9" ry="6.4" fill="#4FA857"/><ellipse cx="18" cy="73" rx="7" ry="5.4" fill="#6DC06C"/><ellipse cx="6" cy="69.4" rx="2.2" ry="2.2" fill="#FF6B7A"/><ellipse cx="13" cy="67.6" rx="2" ry="2" fill="#FFD84D"/><ellipse cx="21" cy="70" rx="2" ry="2" fill="#FFB3C4"/></g>' +
    '<g><rect x="136.4" y="72" width="2.6" height="12" fill="#B97A3C"/><rect x="126" y="59" width="24" height="13" rx="1.5" fill="#FFF3D6"/><polygon points="129,59 134,59 134,72 129,72" fill="#F26B4B"/><polygon points="139,59 144,59 144,72 139,72" fill="#F26B4B"/><polygon points="122,59 154,59 150,50 126,50" fill="#E8573A"/><polygon points="126,50 150,50 148,55 124,55" fill="#FF8A66" opacity=".55"/></g>' +
    '<g fill="none" stroke="#8A4A12" stroke-width="1.1" stroke-linecap="round" opacity=".75"><path d="M112 25 q3 -3 6 0 q3 -3 6 0"/><path d="M97 30 q2.4 -2.4 4.8 0 q2.4 -2.4 4.8 0"/></g>',

  /* 에메랄드 숲 — 빛줄기 · 겹겹 소나무 · 버섯 · 반딧불 */
  forest: '<defs>' +
    '<linearGradient id="v168f-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDFBE8"/><stop offset=".5" stop-color="#8BDDAE"/><stop offset="1" stop-color="#2F9C64"/></linearGradient>' +
    '<linearGradient id="v168f-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#48B67C"/><stop offset="1" stop-color="#1E7A50"/></linearGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168f-sky)"/>' +
    '<g fill="#FFFFFF"><polygon points="58,0 76,0 100,72 76,72" opacity=".16"/><polygon points="92,0 103,0 124,68 108,68" opacity=".11"/><polygon points="30,0 38,0 46,60 34,60" opacity=".08"/></g>' +
    '<path d="M0 54 Q30 40 58 52 T112 48 T160 54 V100 H0 Z" fill="#56BB86" opacity=".7"/>' +
    '<path d="M0 64 Q34 54 66 62 T130 60 T160 64 V100 H0 Z" fill="url(#v168f-hill)"/>' +
    '<g fill="#1C6B49" opacity=".85"><polygon points="20,34 30,52 10,52"/><polygon points="20,42 33,64 7,64"/><rect x="18" y="64" width="4" height="8" fill="#14563A"/><polygon points="140,40 148,55 132,55"/><polygon points="140,47 151,66 129,66"/><rect x="138.4" y="66" width="3.2" height="7" fill="#14563A"/></g>' +
    '<g><rect x="80" y="74" width="4" height="10" rx="1" fill="#6E4A2A"/><polygon points="82,54 94,74 70,74" fill="#39B274"/><polygon points="82,46 92,62 72,62" fill="#2E9C62"/><polygon points="82,46 82,62 72,62" fill="#8AE6B0" opacity=".4"/></g>' +
    '<g><rect x="51.4" y="70" width="5.4" height="18" rx="1" fill="#7A5230"/><polygon points="54,44 79,78 29,78" fill="#2A9860"/><polygon points="54,30 75,62 33,62" fill="#3BBE74"/><polygon points="54,16 70,44 38,44" fill="#2FA862"/><polygon points="54,44 54,78 29,78" fill="#8BEBB2" opacity=".3"/><polygon points="54,30 54,62 33,62" fill="#8BEBB2" opacity=".38"/><polygon points="54,16 54,44 38,44" fill="#8BEBB2" opacity=".42"/></g>' +
    '<g><rect x="108" y="66" width="4.4" height="16" rx="1" fill="#7A5230"/><polygon points="110,48 132,79 88,79" fill="#2F9F64"/><polygon points="110,36 128,64 92,64" fill="#44C480"/><polygon points="110,22 125,48 95,48" fill="#33A96A"/><polygon points="110,48 110,79 88,79" fill="#93EDB8" opacity=".28"/><polygon points="110,36 110,64 92,64" fill="#93EDB8" opacity=".36"/><polygon points="110,22 110,48 95,48" fill="#93EDB8" opacity=".4"/></g>' +
    '<path d="M0 80 Q40 73 80 77 T160 76 V100 H0 Z" fill="#1F7A52"/>' +
    '<g fill="#17603F" opacity=".8"><polygon points="8,86 10,80 12,86"/><polygon points="14,87 16,81 18,87"/><polygon points="144,86 146,80 148,86"/><polygon points="36,92 38,86 40,92"/></g>' +
    '<g><ellipse cx="30" cy="80" rx="4.2" ry="2.6" fill="#F25C54"/><rect x="28.6" y="79.6" width="2.8" height="4.8" rx="1" fill="#FFF3D6"/><ellipse cx="28.6" cy="79.2" rx="1" ry=".8" fill="#FFFFFF" opacity=".7"/></g>' +
    '<g><ellipse cx="20" cy="90" rx="1.8" ry="1.8" fill="#FFE36B"/><ellipse cx="126" cy="88" rx="1.8" ry="1.8" fill="#FF8FB0"/><ellipse cx="142" cy="92" rx="1.6" ry="1.6" fill="#FFE36B"/></g>' +
    '<g fill="#FFF6A8"><ellipse cx="68" cy="38" rx="1.3" ry="1.3"/><ellipse cx="97" cy="30" rx="1.1" ry="1.1"/><ellipse cx="44" cy="52" rx="1.1" ry="1.1"/><ellipse cx="126" cy="46" rx="1.2" ry="1.2"/><ellipse cx="88" cy="56" rx="1" ry="1"/></g>',

  /* 중세 왕국 — 보랏빛 황혼 · 성채와 첨탑 · 깃발 · 불빛 창 */
  castle: '<defs>' +
    '<linearGradient id="v168m-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B1450"/><stop offset=".45" stop-color="#4E3396"/><stop offset=".82" stop-color="#A55FC8"/><stop offset="1" stop-color="#F0A468"/></linearGradient>' +
    '<radialGradient id="v168m-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF2C2" stop-opacity=".9"/><stop offset="1" stop-color="#FFF2C2" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="v168m-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E55C4"/><stop offset="1" stop-color="#3C2C84"/></linearGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168m-sky)"/>' +
    '<g fill="#FFFFFF" opacity=".85"><rect x="15.2" y="11.2" width="1.6" height="1.6" rx=".8"/><rect x="35.3" y="21.3" width="1.4" height="1.4" rx=".7"/><rect x="57.1" y="9.1" width="1.8" height="1.8" rx=".9"/><rect x="91.3" y="13.3" width="1.4" height="1.4" rx=".7"/><rect x="103.3" y="29.3" width="1.4" height="1.4" rx=".7"/><rect x="147.2" y="25.2" width="1.6" height="1.6" rx=".8"/><rect x="7.4" y="33.4" width="1.2" height="1.2" rx=".6"/><rect x="71.4" y="7.4" width="1.2" height="1.2" rx=".6"/></g>' +
    '<ellipse cx="122" cy="20" rx="26" ry="22" fill="url(#v168m-glow)"/>' +
    '<ellipse cx="122" cy="20" rx="9" ry="9" fill="#FFEBAE"/><ellipse cx="119" cy="17" rx="2.6" ry="2" fill="#FFF7D8" opacity=".8"/>' +
    '<path d="M0 66 L22 46 L40 60 L60 42 L84 66 L110 48 L136 62 L160 50 V100 H0 Z" fill="#3A2A7A"/>' +
    '<g><rect x="52" y="54" width="56" height="34" fill="url(#v168m-wall)"/><rect x="52" y="49" width="6" height="6" fill="#5A44A8"/><rect x="62" y="49" width="6" height="6" fill="#5A44A8"/><rect x="72" y="49" width="6" height="6" fill="#5A44A8"/><rect x="82" y="49" width="6" height="6" fill="#5A44A8"/><rect x="92" y="49" width="6" height="6" fill="#5A44A8"/><rect x="102" y="49" width="6" height="6" fill="#5A44A8"/></g>' +
    '<g><rect x="43" y="40" width="14" height="48" fill="#5B45AA"/><rect x="43" y="40" width="4.4" height="48" fill="#7E67CE" opacity=".6"/><polygon points="41,40 50,23 59,40" fill="#8E5BD0"/><polygon points="50,23 41,40 50,40" fill="#BE97F0" opacity=".55"/></g>' +
    '<g><rect x="103" y="44" width="13" height="44" fill="#5B45AA"/><rect x="103" y="44" width="4" height="44" fill="#7E67CE" opacity=".6"/><polygon points="101,44 109.5,28 118,44" fill="#8E5BD0"/><polygon points="109.5,28 101,44 109.5,44" fill="#BE97F0" opacity=".55"/></g>' +
    '<g><rect x="68" y="32" width="24" height="56" fill="#6A50BE"/><rect x="68" y="32" width="7" height="56" fill="#8F78DD" opacity=".55"/><polygon points="65,32 80,13 95,32" fill="#A46BE0"/><polygon points="80,13 65,32 80,32" fill="#CFA8F8" opacity=".55"/></g>' +
    '<g><rect x="79.2" y="3" width="1.6" height="11" rx=".8" fill="#E9D8FF"/><polygon points="80.8,4 92,7.4 80.8,10.8" fill="#FFD45C"/></g>' +
    '<path d="M72 88 V76 Q72 65 80 65 Q88 65 88 76 V88 Z" fill="#231656"/><path d="M72 88 V76 Q72 65 80 65 Q88 65 88 76" fill="none" stroke="#B99AF0" stroke-width="1.4" opacity=".65"/>' +
    '<g fill="#FFD36B"><rect x="74.6" y="42" width="4" height="7" rx="2"/><rect x="81.4" y="42" width="4" height="7" rx="2"/><rect x="47.6" y="50" width="3" height="5.4" rx="1.5"/><rect x="107" y="52" width="3" height="5.4" rx="1.5"/><rect x="56.4" y="60" width="3" height="5" rx="1.5"/><rect x="100.6" y="60" width="3" height="5" rx="1.5"/></g>' +
    '<g><rect x="8" y="72" width="19" height="14" fill="#3A2C7E"/><polygon points="4,72 17.5,61 31,72" fill="#6B4FA8"/><polygon points="17.5,61 4,72 17.5,72" fill="#9A7FDC" opacity=".5"/><rect x="15" y="77" width="4.4" height="4.4" rx="1.5" fill="#FFD36B"/></g>' +
    '<g><rect x="132" y="70" width="20" height="16" fill="#3A2C7E"/><polygon points="128,70 142,59 156,70" fill="#6B4FA8"/><polygon points="142,59 128,70 142,70" fill="#9A7FDC" opacity=".5"/><rect x="139" y="76" width="4.4" height="4.4" rx="1.5" fill="#FFD36B"/></g>' +
    '<path d="M0 86 Q40 82 80 84 T160 84 V100 H0 Z" fill="#2A1F60"/>' +
    '<polygon points="74,86 86,86 98,100 62,100" fill="#4C3A92" opacity=".75"/>' +
    '<g fill="#4C3A92" opacity=".7"><polygon points="80,89 82,89 84,93 78,93"/><polygon points="80,95 83,95 86,100 77,100"/></g>' +
    '<g><rect x="62.4" y="82" width="1.2" height="9" fill="#1C1248"/><rect x="96.4" y="82" width="1.2" height="9" fill="#1C1248"/><ellipse cx="63" cy="81" rx="3.6" ry="3.6" fill="#FFB347" opacity=".55"/><ellipse cx="63" cy="81" rx="1.4" ry="1.8" fill="#FFE08A"/><ellipse cx="97" cy="81" rx="3.6" ry="3.6" fill="#FFB347" opacity=".55"/><ellipse cx="97" cy="81" rx="1.4" ry="1.8" fill="#FFE08A"/></g>',

  /* 모던 시티 — 푸른 저녁 하늘 · 마천루 스카이라인 · 불 켜진 창 · 도로 */
  city: '<defs>' +
    '<linearGradient id="v168c-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B7E6FF"/><stop offset=".5" stop-color="#5CA8F2"/><stop offset="1" stop-color="#2A5FBA"/></linearGradient>' +
    '<linearGradient id="v168c-b1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E8AE0"/><stop offset="1" stop-color="#2452A2"/></linearGradient>' +
    '<linearGradient id="v168c-b2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#64A0EE"/><stop offset="1" stop-color="#2C5CB4"/></linearGradient>' +
    '<radialGradient id="v168c-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF8D2" stop-opacity=".9"/><stop offset="1" stop-color="#FFF8D2" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168c-sky)"/>' +
    '<ellipse cx="124" cy="19" rx="26" ry="22" fill="url(#v168c-glow)"/><ellipse cx="124" cy="19" rx="8" ry="8" fill="#FFF8DC"/>' +
    '<g fill="#FFFFFF" opacity=".6"><ellipse cx="34" cy="16" rx="12" ry="4.4"/><ellipse cx="43" cy="14" rx="8" ry="3.6"/><ellipse cx="70" cy="24" rx="9" ry="3"/></g>' +
    '<g fill="#8FC2F7" opacity=".55"><rect x="4" y="46" width="11" height="42" rx="1"/><rect x="17" y="54" width="8" height="34" rx="1"/><rect x="112" y="48" width="13" height="40" rx="1"/><rect x="127" y="56" width="9" height="32" rx="1"/><rect x="137" y="44" width="12" height="44" rx="1"/><rect x="150" y="52" width="10" height="36" rx="1"/></g>' +
    '<g><rect x="12" y="40" width="25" height="48" fill="url(#v168c-b1)"/><rect x="12" y="40" width="6" height="48" fill="#7FB4F4" opacity=".55"/><g fill="#FFE08A"><rect x="21" y="46" width="4" height="4" rx="1"/><rect x="28" y="46" width="4" height="4" rx="1"/><rect x="21" y="53" width="4" height="4" rx="1"/><rect x="28" y="53" width="4" height="4" rx="1"/><rect x="21" y="60" width="4" height="4" rx="1"/><rect x="28" y="60" width="4" height="4" rx="1"/><rect x="21" y="67" width="4" height="4" rx="1"/><rect x="28" y="74" width="4" height="4" rx="1"/><rect x="21" y="81" width="4" height="4" rx="1"/></g></g>' +
    '<g><rect x="44" y="22" width="26" height="66" fill="url(#v168c-b2)"/><rect x="44" y="22" width="7" height="66" fill="#9CC8FA" opacity=".55"/><rect x="56" y="9" width="2" height="13" fill="#2A5FBA"/><ellipse cx="57" cy="9" rx="2" ry="2" fill="#FF6B6B"/><g fill="#FFF1B8"><rect x="49" y="28" width="4" height="4" rx="1"/><rect x="56" y="28" width="4" height="4" rx="1"/><rect x="63" y="28" width="4" height="4" rx="1"/><rect x="49" y="36" width="4" height="4" rx="1"/><rect x="63" y="36" width="4" height="4" rx="1"/><rect x="56" y="44" width="4" height="4" rx="1"/><rect x="63" y="44" width="4" height="4" rx="1"/><rect x="49" y="52" width="4" height="4" rx="1"/><rect x="56" y="52" width="4" height="4" rx="1"/><rect x="49" y="60" width="4" height="4" rx="1"/><rect x="63" y="60" width="4" height="4" rx="1"/><rect x="56" y="68" width="4" height="4" rx="1"/><rect x="49" y="76" width="4" height="4" rx="1"/><rect x="63" y="76" width="4" height="4" rx="1"/></g><g fill="#9CD0FF"><rect x="56" y="36" width="4" height="4" rx="1"/><rect x="49" y="44" width="4" height="4" rx="1"/><rect x="63" y="52" width="4" height="4" rx="1"/><rect x="56" y="60" width="4" height="4" rx="1"/><rect x="49" y="68" width="4" height="4" rx="1"/><rect x="63" y="68" width="4" height="4" rx="1"/></g></g>' +
    '<g><rect x="75" y="46" width="21" height="42" fill="url(#v168c-b1)"/><rect x="75" y="46" width="5" height="42" fill="#7FB4F4" opacity=".5"/><g fill="#FFE08A"><rect x="83" y="52" width="4" height="4" rx="1"/><rect x="90" y="52" width="4" height="4" rx="1"/><rect x="83" y="60" width="4" height="4" rx="1"/><rect x="90" y="68" width="4" height="4" rx="1"/><rect x="83" y="76" width="4" height="4" rx="1"/></g></g>' +
    '<g><rect x="99" y="34" width="18" height="54" fill="url(#v168c-b2)"/><rect x="99" y="34" width="5" height="54" fill="#9CC8FA" opacity=".55"/><rect x="99" y="30" width="18" height="5" rx="1" fill="#2A5FBA"/><g fill="#FFF1B8"><rect x="106" y="42" width="4" height="4" rx="1"/><rect x="112" y="42" width="4" height="4" rx="1"/><rect x="106" y="50" width="4" height="4" rx="1"/><rect x="112" y="58" width="4" height="4" rx="1"/><rect x="106" y="66" width="4" height="4" rx="1"/><rect x="112" y="74" width="4" height="4" rx="1"/></g></g>' +
    '<g><rect x="120" y="52" width="22" height="36" fill="url(#v168c-b1)"/><rect x="120" y="52" width="6" height="36" fill="#7FB4F4" opacity=".5"/><rect x="128" y="44" width="8" height="8" rx="1" fill="#24509A"/><g fill="#FFE08A"><rect x="128" y="58" width="4" height="4" rx="1"/><rect x="135" y="58" width="4" height="4" rx="1"/><rect x="128" y="66" width="4" height="4" rx="1"/><rect x="135" y="74" width="4" height="4" rx="1"/></g></g>' +
    '<g><rect x="144" y="62" width="14" height="26" fill="url(#v168c-b2)"/><g fill="#FFF1B8"><rect x="148" y="68" width="4" height="4" rx="1"/><rect x="153" y="76" width="4" height="4" rx="1"/></g></g>' +
    '<rect x="0" y="83" width="160" height="4" fill="#4E7BC4"/><rect x="0" y="87" width="160" height="13" fill="#27477E"/>' +
    '<g fill="#FFE08A" opacity=".9"><rect x="6" y="92.4" width="13" height="2" rx="1"/><rect x="28" y="92.4" width="13" height="2" rx="1"/><rect x="50" y="92.4" width="13" height="2" rx="1"/><rect x="72" y="92.4" width="13" height="2" rx="1"/><rect x="94" y="92.4" width="13" height="2" rx="1"/><rect x="116" y="92.4" width="13" height="2" rx="1"/><rect x="138" y="92.4" width="13" height="2" rx="1"/></g>' +
    '<g><rect x="70" y="64" width="1.6" height="20" fill="#1E3C70"/><ellipse cx="70.8" cy="62.6" rx="4" ry="3" fill="#FFE08A" opacity=".35"/><ellipse cx="70.8" cy="62.6" rx="2.2" ry="1.8" fill="#FFF3B8"/></g>',

  /* 오락실 파크 — 석양 · 네온 오락기 · 천장 현수막 깃발 */
  arcade: '<defs>' +
    '<linearGradient id="v168a-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD27A"/><stop offset=".46" stop-color="#FF8C45"/><stop offset="1" stop-color="#CE4520"/></linearGradient>' +
    '<linearGradient id="v168a-scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#45E8FF"/><stop offset=".5" stop-color="#636BFF"/><stop offset="1" stop-color="#C24BFF"/></linearGradient>' +
    '<radialGradient id="v168a-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF3C4" stop-opacity=".92"/><stop offset="1" stop-color="#FFF3C4" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168a-sky)"/>' +
    '<ellipse cx="128" cy="32" rx="34" ry="30" fill="url(#v168a-glow)"/><ellipse cx="128" cy="32" rx="11" ry="11" fill="#FFF3C4"/>' +
    '<path d="M0 11 Q40 25 80 13 Q120 25 160 11" fill="none" stroke="#7A2A12" stroke-width="1.2" opacity=".8"/>' +
    '<g><polygon points="7,15 13,16.6 10,22" fill="#FFE066"/><polygon points="19,19 25,20.6 22,26" fill="#6FE3FF"/><polygon points="31,22 37,23.4 34,29" fill="#FF7BA8"/><polygon points="43,22.4 49,22.6 46,28.6" fill="#FFE066"/><polygon points="55,19.6 61,18.4 58,25" fill="#9CFF8A"/><polygon points="67,14.2 73,12.4 70,19.4" fill="#6FE3FF"/><polygon points="87,14.2 93,12.4 90,19.4" fill="#FF7BA8"/><polygon points="99,19.6 105,18.4 102,25" fill="#FFE066"/><polygon points="111,22.4 117,22.6 114,28.6" fill="#9CFF8A"/><polygon points="123,22 129,23.4 126,29" fill="#6FE3FF"/><polygon points="135,19 141,20.6 138,26" fill="#FF7BA8"/><polygon points="147,15 153,16.6 150,22" fill="#FFE066"/></g>' +
    '<ellipse cx="130" cy="88" rx="26" ry="7" fill="#5E1A0E" opacity=".45"/>' +
    '<g><rect x="26" y="34" width="52" height="56" rx="5" fill="#2B1B57"/><rect x="26" y="34" width="52" height="12" rx="5" fill="#FFD84D"/><rect x="26" y="42" width="52" height="4" fill="#FFD84D"/>' +
      '<g fill="#FFFBE0"><ellipse cx="31" cy="40" rx="1.7" ry="1.7"/><ellipse cx="38.5" cy="40" rx="1.7" ry="1.7"/><ellipse cx="46" cy="40" rx="1.7" ry="1.7"/><ellipse cx="60" cy="40" rx="1.7" ry="1.7"/><ellipse cx="67.5" cy="40" rx="1.7" ry="1.7"/><ellipse cx="75" cy="40" rx="1.7" ry="1.7"/></g>' +
      '<polygon points="53,36.4 54.5,39.4 57.8,39.8 55.4,42 56,45.2 53,43.6 50,45.2 50.6,42 48.2,39.8 51.5,39.4" fill="#E8412F"/>' +
      '<rect x="32" y="50" width="40" height="26" rx="2.5" fill="url(#v168a-scr)"/><polygon points="32,50 55,50 39,76 32,76" fill="#FFFFFF" opacity=".16"/>' +
      '<g fill="#FFFFFF" opacity=".95"><rect x="41" y="56" width="3" height="3"/><rect x="47" y="56" width="3" height="3"/><rect x="39" y="59.5" width="13" height="5" rx="1"/><rect x="37.5" y="62.5" width="3" height="3"/><rect x="50.5" y="62.5" width="3" height="3"/><rect x="42" y="65" width="2.6" height="2.6"/><rect x="46.4" y="65" width="2.6" height="2.6"/></g>' +
      '<polygon points="63,55.5 64.3,58.4 67.4,58.8 65.1,60.9 65.7,64 63,62.5 60.3,64 60.9,60.9 58.6,58.8 61.7,58.4" fill="#FFE066"/><rect x="59.5" y="67" width="8" height="2.4" rx="1" fill="#FF9AD2"/><rect x="61" y="71" width="5" height="2.4" rx="1" fill="#9CFF8A"/>' +
      '<polygon points="20,90 84,90 76,79 28,79" fill="#E8412F"/><polygon points="28,79 76,79 74,83 26,83" fill="#FF7A5E" opacity=".7"/>' +
      '<rect x="40" y="67" width="2.8" height="12" fill="#1B1038"/><ellipse cx="41.4" cy="66" rx="5" ry="5" fill="#FFD84D"/><ellipse cx="39.8" cy="64.4" rx="1.6" ry="1.4" fill="#FFF6C0"/><ellipse cx="58" cy="85" rx="3.6" ry="3" fill="#FFD84D"/><ellipse cx="68" cy="85" rx="3.6" ry="3" fill="#6FE3FF"/><rect x="46" y="86.6" width="10" height="2.8" rx="1.2" fill="#120A28"/>' +
    '</g>' +
    '<g><rect x="112" y="74" width="34" height="18" rx="2" fill="#FFF3D6"/><polygon points="116,74 122,74 122,92 116,92" fill="#FF5A4A"/><polygon points="128,74 134,74 134,92 128,92" fill="#FF5A4A"/><polygon points="140,74 144,74 144,92 140,92" fill="#FF5A4A"/><polygon points="108,74 150,74 145,63 113,63" fill="#E8412F"/><polygon points="113,63 145,63 143,67 111,67" fill="#FF8A6E" opacity=".6"/><ellipse cx="122" cy="94" rx="4" ry="4" fill="#2B1B57"/><ellipse cx="136" cy="94" rx="4" ry="4" fill="#2B1B57"/><ellipse cx="122" cy="94" rx="1.6" ry="1.6" fill="#FFD84D"/><ellipse cx="136" cy="94" rx="1.6" ry="1.6" fill="#FFD84D"/></g>' +
    '<path d="M0 91 Q50 87 100 90 T160 89 V100 H0 Z" fill="#7A2716"/>' +
    '<g opacity=".9"><ellipse cx="10" cy="60" rx="1.6" ry="1.6" fill="#FFE066"/><ellipse cx="18" cy="48" rx="1.2" ry="1.2" fill="#6FE3FF"/><ellipse cx="92" cy="44" rx="1.4" ry="1.4" fill="#FF7BA8"/><ellipse cx="106" cy="54" rx="1.2" ry="1.2" fill="#FFE066"/><ellipse cx="14" cy="78" rx="1.2" ry="1.2" fill="#9CFF8A"/></g>',

  /* 오션 먹방 — 심해 빛줄기 · 아기포식자 물고기 · 산호 · 해초 · 모래 */
  fish: '<defs>' +
    '<linearGradient id="v168q-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7EEBFF"/><stop offset=".34" stop-color="#2CB4EA"/><stop offset=".7" stop-color="#0F6FB8"/><stop offset="1" stop-color="#083A72"/></linearGradient>' +
    '<linearGradient id="v168q-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE7B0"/><stop offset="1" stop-color="#E8B96A"/></linearGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168q-sea)"/>' +
    '<g fill="#FFFFFF"><polygon points="18,0 34,0 58,72 34,72" opacity=".13"/><polygon points="66,0 78,0 96,66 80,66" opacity=".1"/><polygon points="118,0 128,0 142,62 128,62" opacity=".09"/></g>' +
    '<path d="M0 9 Q20 5 40 9 T80 9 T120 9 T160 9" fill="none" stroke="#FFFFFF" stroke-width="1.2" opacity=".38"/>' +
    '<g fill="#FFFFFF" opacity=".32"><ellipse cx="30" cy="26" rx="2.4" ry="2.4"/><ellipse cx="44" cy="40" rx="1.6" ry="1.6"/><ellipse cx="132" cy="48" rx="2" ry="2"/><ellipse cx="96" cy="22" rx="1.3" ry="1.3"/><ellipse cx="64" cy="16" rx="1.8" ry="1.8"/><ellipse cx="146" cy="26" rx="1.2" ry="1.2"/></g>' +
    '<g fill="none" stroke="#FFFFFF" stroke-width=".9" opacity=".55"><ellipse cx="120" cy="30" rx="3.2" ry="3.2"/><ellipse cx="110" cy="18" rx="2" ry="2"/><ellipse cx="150" cy="38" rx="2.2" ry="2.2"/></g>' +
    '<g><polygon points="140,40 149,35.4 149,44.6" fill="#0A4E8C" opacity=".55"/><ellipse cx="136" cy="40" rx="4.4" ry="2.2" fill="#0A4E8C" opacity=".55"/><polygon points="24,58 15,54 15,62" fill="#0A4E8C" opacity=".4"/><ellipse cx="28" cy="58" rx="4" ry="2" fill="#0A4E8C" opacity=".4"/></g>' +
    '<path d="M0 87 Q26 81 52 86 T104 84 T160 88 V100 H0 Z" fill="url(#v168q-sand)"/>' +
    '<g fill="#FF7E9D"><rect x="10" y="74" width="3.4" height="14" rx="1.7"/><rect x="15" y="69" width="3.4" height="19" rx="1.7"/><rect x="20" y="76" width="3.4" height="12" rx="1.7"/><rect x="25" y="72" width="3.4" height="16" rx="1.7"/><ellipse cx="11.7" cy="74" rx="2.4" ry="2.4"/><ellipse cx="16.7" cy="69" rx="2.6" ry="2.6"/><ellipse cx="21.7" cy="76" rx="2.4" ry="2.4"/><ellipse cx="26.7" cy="72" rx="2.4" ry="2.4"/></g>' +
    '<g fill="#FFB45C"><rect x="138" y="76" width="3" height="12" rx="1.5"/><rect x="143" y="72" width="3" height="16" rx="1.5"/><rect x="148" y="78" width="3" height="10" rx="1.5"/><ellipse cx="139.5" cy="76" rx="2.2" ry="2.2"/><ellipse cx="144.5" cy="72" rx="2.4" ry="2.4"/><ellipse cx="149.5" cy="78" rx="2.2" ry="2.2"/></g>' +
    '<g fill="none" stroke="#2FD39A" stroke-width="2.2" stroke-linecap="round"><path d="M52 90 Q47 81 52 73 Q57 65 52 57"/><path d="M58 90 Q63 84 58 78"/><path d="M108 90 Q113 82 108 74 Q103 66 108 58"/><path d="M115 90 Q111 84 115 79"/></g>' +
    '<g><polygon points="93,56 110,42 105,56 110,70" fill="#F0701F"/><polygon points="72,44 80,33 86,45" fill="#FF7E2E"/><polygon points="73,68 79,77 84,67" fill="#FF7E2E"/><ellipse cx="72" cy="56" rx="23" ry="12.6" fill="#FF9A3D"/><ellipse cx="73" cy="61" rx="18" ry="6.6" fill="#FFD08A" opacity=".9"/><polygon points="64,44 69,44 75,68 70,68" fill="#FFFFFF" opacity=".55"/><polygon points="78,44 83,44 89,68 84,68" fill="#FFFFFF" opacity=".55"/><polygon points="69,57 76,52 79,60" fill="#FFB35C"/><ellipse cx="57" cy="52" rx="4" ry="4" fill="#FFFFFF"/><ellipse cx="56.2" cy="52.3" rx="2.1" ry="2.1" fill="#17233F"/><ellipse cx="55.4" cy="51.4" rx=".8" ry=".8" fill="#FFFFFF"/><ellipse cx="61.6" cy="60" rx="2.6" ry="1.6" fill="#FF5A4A" opacity=".4"/><path d="M49.6 58.6 Q52.6 60.6 56 58.4" fill="none" stroke="#A84E12" stroke-width="1.3" stroke-linecap="round"/></g>' +
    '<g><polygon points="30,45 23,41 23,49" fill="#3FD0F5"/><ellipse cx="30" cy="45" rx="7" ry="3.6" fill="#6FE3FF"/><ellipse cx="27.8" cy="44.4" rx="1.2" ry="1.2" fill="#123A66"/><polygon points="29,42 32,39 34,43" fill="#3FD0F5"/></g>' +
    '<g><polygon points="118,68 128,61 128,75" fill="#E8502E"/><ellipse cx="119" cy="68" rx="9" ry="4.6" fill="#FF6B4A"/><rect x="114" y="63.4" width="3.4" height="9.2" rx="1.6" fill="#FFF6E6"/><rect x="121" y="63.4" width="3.4" height="9.2" rx="1.6" fill="#FFF6E6"/><ellipse cx="112" cy="66.6" rx="1.4" ry="1.4" fill="#17233F"/></g>' +
    '<g><polygon points="98,89 99.6,92.4 103.4,92.8 100.6,95.4 101.3,99 98,97.2 94.7,99 95.4,95.4 92.6,92.8 96.4,92.4" fill="#FF8A5C"/></g>'
};
function emblemSvg(w) {
  var inner = (w && own(ART, w.emblem)) ? ART[w.emblem] : ART.sun;
  return '<svg class="v153-wh-emblem" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + inner + '</svg>';
}

var WORLD_BY_ID = {};
for (var wi = 0; wi < WORLDS.length; wi++) WORLD_BY_ID[WORLDS[wi].id] = WORLDS[wi];
var FIELD_IDS = { plaza: 1, forest: 1, medieval: 1, city: 1 };

var stats = {
  opens: 0, closes: 0, enters: 0, broadcasts: 0, funLoopNotify: 0,
  saved: 0, placed: 0, slotHidden: 0, kaykitErrors: 0, errors: 0, boots: 0
};
var currentThemeId = 'plaza';
var _loaded = false;
var _booted = false;
var _bound = false;

function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function num(v, d) { var n = +v; return isFinite(n) ? n : d; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
}

function worldIds() { var a = []; for (var i = 0; i < WORLDS.length; i++) a.push(WORLDS[i].id); return a; }
function getWorld(id) { return (id != null && own(WORLD_BY_ID, String(id))) ? WORLD_BY_ID[String(id)] : null; }

/* ================================================================ 2) 세이브 — D.game.worldHub 하위 키만 (SAVE_KEY/SAVE_VERSION 불변) */
function defaultWorldHubState() {
  return { v: STATE_V, theme: 'plaza', lastWorld: 'plaza', visited: [], lastAt: 0 };
}
function _preLoad() { return !_loaded && typeof D.load === 'function'; }

function ensureState() {
  var g = null;
  try { g = D.game; } catch (e) {}
  if (!g || typeof g !== 'object') return defaultWorldHubState();
  var s = g[SUBKEY];
  if (!s || typeof s !== 'object' || Array.isArray(s)) s = g[SUBKEY] = defaultWorldHubState();
  if (typeof s.theme !== 'string' || !FIELD_IDS[s.theme]) s.theme = 'plaza';
  if (typeof s.lastWorld !== 'string' || !own(WORLD_BY_ID, s.lastWorld)) s.lastWorld = s.theme;
  if (!Array.isArray(s.visited)) s.visited = [];
  var clean = [];
  for (var i = 0; i < s.visited.length; i++) {
    var id = s.visited[i];
    if (typeof id === 'string' && own(WORLD_BY_ID, id) && clean.indexOf(id) < 0) clean.push(id);
  }
  s.visited = clean;
  if (typeof s.lastAt !== 'number' || !isFinite(s.lastAt)) s.lastAt = 0;
  if (typeof s.v !== 'number' || !isFinite(s.v)) s.v = STATE_V;
  return s;
}

function persist() {
  if (_preLoad()) return false;
  try {
    if (typeof D.save === 'function') {
      var ok = D.save();
      if (ok) stats.saved++;
      return !!ok;
    }
  } catch (e) { stats.errors++; }
  return false;
}

function getTheme() {
  try {
    var g = D.game;
    var s = g && g[SUBKEY];
    if (s && typeof s.theme === 'string' && FIELD_IDS[s.theme]) return s.theme;
  } catch (e) {}
  return currentThemeId;
}

/* ================================================================ 3) KayKitCatalog 연동 준비 상태 (유/무 폴백) */
function kaykitInfo(world) {
  if (!world) return { ready: false, count: 0, text: '', source: 'none', note: '' };
  var note = world.kind === 'arcade' ? '미니게임 5종' : world.kind === 'aqua' ? '심해 아쿠아' : '기본 홈';
  if (!world.kaykitTheme) {
    return { ready: false, count: 0, text: '', source: 'none', note: note, theme: null };
  }
  var count = num(world.kaykitCount, 0);
  var source = 'static';
  var KC = root.KayKitCatalog;
  if (KC && typeof KC.getTheme === 'function') {
    try {
      var t = KC.getTheme(world.kaykitTheme);
      var c = t ? num((t.counts && t.counts.total) != null ? t.counts.total : (t.models && t.models.length), 0) : 0;
      if (c > 0) { count = c; source = 'catalog'; }
      else if (typeof KC.isReady === 'function' && !KC.isReady()) source = 'catalog-pending';
    } catch (e) { stats.kaykitErrors++; }
  }
  /* v162: 개발자 문구(에셋 수/CC0)는 화면에 내보내지 않는다 — count·source 는 진단용 숫자만 유지, text 는 빈 문자열 */
  return {
    ready: count > 0, count: count, theme: world.kaykitTheme, source: source,
    text: '', note: ''
  };
}
function kaykitCount(theme) {
  var w = null;
  for (var i = 0; i < WORLDS.length; i++) if (WORLDS[i].kaykitTheme === theme) w = WORLDS[i];
  if (!w) return 0;
  return kaykitInfo(w).count;
}
function primeKaykit() {
  var KC = root.KayKitCatalog;
  if (!KC) return false;
  try {
    if (typeof KC.isReady === 'function' && KC.isReady()) return true;
    if (typeof KC.loadCatalog === 'function') {
      var p = KC.loadCatalog();
      if (p && typeof p.then === 'function') {
        try { p.then(function () { try { if (isOpen()) renderCards(); } catch (e) {} }, function () {}); } catch (e) {}
      }
    }
  } catch (e) { stats.kaykitErrors++; }
  return false;
}

/* ================================================================ 4) 테마 적용 — 뱃지 · 배경 색감 */
function applyTheme(id, silent) {
  var w = getWorld(id);
  if (!w || w.kind !== 'field') return false;
  currentThemeId = w.id;
  var doc = root.document;
  try {
    if (doc && doc.body && doc.body.setAttribute) doc.body.setAttribute('data-v153-world', w.id);
    var de = doc && doc.documentElement;
    if (de && de.style && typeof de.style.setProperty === 'function') de.style.setProperty('--v153-world-accent', w.accentColor);
    var tint = doc && doc.getElementById ? doc.getElementById(TINT_ID) : null;
    if (tint) tint.setAttribute('data-world', w.id);
  } catch (e) { stats.errors++; }
  refreshButton();
  if (!silent) { /* 조용한 복원 외에는 추가 효과 없음(틴트는 CSS 전환) */ }
  return true;
}
function restoreTheme() {
  var t = getTheme();
  return applyTheme(t, true);
}

/* ================================================================ 5) 순수 기하 — 0px² 슬롯 선택 모델 */
function overlapArea(a, b) {
  if (!a || !b) return 0;
  var ax2 = a.x + a.w, ay2 = a.y + a.h, bx2 = b.x + b.w, by2 = b.y + b.h;
  var w = Math.min(ax2, bx2) - Math.max(a.x, b.x);
  var h = Math.min(ay2, by2) - Math.max(a.y, b.y);
  return (w > 0 && h > 0) ? w * h : 0;
}
function inflate(r, g) { return { x: r.x - g, y: r.y - g, w: r.w + 2 * g, h: r.h + 2 * g }; }
function layoutMode(vw, vh) {
  return (vw > vh && vh <= 560) ? 'landscape' : 'portrait';
}
function mhCtxRect(vw, vh) {
  var m = LAYOUT.mh;
  var bottom = clamp(vh - m.vhGap, m.bottomMin, m.bottomMax);
  return { x: vw - m.right - m.w, y: vh - bottom - m.h, w: m.w, h: m.h };
}
/* hudRect(선택): 실측 #hudTR {x,y,w,h} — 있으면 그 아래·오른쪽에 붙는 슬롯을 실측값으로 만든다(펼침/접힘·가로/세로 공용).
   없으면 CSS 와 1:1 인 LAYOUT 기본값(접힘 세로 390×844 → 그리드 맨 아래 오른쪽 칸 346,100 · 가로 844×390 → 바로 아래 줄 808,36)을 쓴다. */
function candidateSlots(vw, vh, hudRect) {
  var L = [], mode = layoutMode(vw, vh);
  var land = mode === 'landscape';
  var base = land ? LAYOUT.landHudTR : LAYOUT.hudTR;
  var hr = (hudRect && hudRect.w > 0 && hudRect.h > 0) ? hudRect : null;
  var hrX = hr ? hr.x : (vw - base.right - base.w), hrY = hr ? hr.y : base.top;
  var hrW = hr ? hr.w : base.w, hrH = hr ? hr.h : base.h;
  var hrR = hrX + hrW, hrB = hrY + hrH;
  var w = land ? LAYOUT.lW : LAYOUT.pW, h = land ? LAYOUT.lH : LAYOUT.pH, gap = land ? LAYOUT.lGap : LAYOUT.pGap;
  if (land) {
    /* L1: #hudTR 1행 바로 아래 — 오른쪽 끝을 #hudTR 오른쪽 끝에 맞춘다 (808,36) */
    L.push({ id: 'l-under-hud', anchor: 'hudTR', rect: { x: hrR - w, y: hrB + gap, w: w, h: h } });
    /* L2: 바로 아래 줄 왼쪽 열 정렬 */
    L.push({ id: 'l-under-hud-left', anchor: 'hudTR', rect: { x: hrX, y: hrB + gap, w: w, h: h } });
    L.push({ id: 'l-left', rect: { x: LAYOUT.lLeft, y: LAYOUT.lAltTop, w: w, h: h } });
  } else {
    /* P1: #hudTR 그리드의 «맨 아래 오른쪽 칸» — 34×34 · 줄 간격 5 그대로, 오른쪽 열(petRing·더보기)과 수직 정렬.
       칸이 비어 있을 때만(겹치는 상단 원형 버튼 0) 이 자리를 쓴다(tight: 상단 버튼은 정확히 겹침 0 만 검사) */
    L.push({ id: 'p-grid-cell', anchor: 'hudTR', inside: true, tight: true, rect: { x: hrR - w, y: hrB - h, w: w, h: h } });
    /* P2: 그리드가 꽉 차 있으면 바로 아래 줄 오른쪽 정렬(겹침 0 + 다른 장애물과 8px) */
    L.push({ id: 'p-below-block', anchor: 'hudTR', rect: { x: hrR - w, y: hrB + gap, w: w, h: h } });
  }
  return L;
}
/* present: { hudTR, hudTL, heroHud, funChip, mhCtx } — 기본은 전부 표시(가장 보수적) */
function modelObstacles(vw, vh, present) {
  var p = present || {};
  var on = function (k) { return p[k] !== false; };
  var out = [], mode = layoutMode(vw, vh);
  if (mode === 'landscape') {
    if (on('hudTL')) out.push({ name: 'hudTL', x: LAYOUT.landHudTL.left, y: LAYOUT.landHudTL.top, w: LAYOUT.landHudTL.w, h: LAYOUT.landHudTL.h });
    if (on('hudTR')) out.push({ name: 'hudTR', x: vw - LAYOUT.landHudTR.right - LAYOUT.landHudTR.w, y: LAYOUT.landHudTR.top, w: LAYOUT.landHudTR.w, h: LAYOUT.landHudTR.h });
    if (on('heroHud')) out.push({ name: 'heroHud', x: LAYOUT.landHero.left, y: LAYOUT.landHero.top, w: LAYOUT.landHero.w, h: LAYOUT.landHero.h });
    if (on('funChip')) out.push({ name: 'v152FunChip', x: LAYOUT.landFun.left, y: LAYOUT.landFun.top, w: LAYOUT.landFun.w, h: LAYOUT.landFun.h });
  } else {
    if (on('hudTR')) out.push({ name: 'hudTR', x: vw - LAYOUT.hudTR.right - LAYOUT.hudTR.w, y: LAYOUT.hudTR.top, w: LAYOUT.hudTR.w, h: LAYOUT.hudTR.h });
    if (on('hudTL')) out.push({ name: 'hudTL', x: LAYOUT.hudTL.left, y: LAYOUT.hudTL.top, w: LAYOUT.hudTL.w, h: LAYOUT.hudTL.h });
    if (on('funChip')) out.push({ name: 'v152FunChip', x: vw - LAYOUT.funChip.right - LAYOUT.funChip.w, y: LAYOUT.funChip.top, w: LAYOUT.funChip.w, h: LAYOUT.funChip.h });
    /* v163: 접힘 기본 5칸(petRing·오락실·가방·더보기·접기) → 오른쪽 열 오락실/더보기, 왼쪽 열 오락실/가방/접기. 맨 아래 오른쪽 칸만 비어 있다 */
    if (on('hudBtn')) {
      var hx2 = vw - LAYOUT.hudTR.right - LAYOUT.hudTR.w, hy0 = LAYOUT.hudTR.top;
      out.push({ name: 'hudBtn', tight: true, x: hx2, y: hy0, w: LAYOUT.pW, h: LAYOUT.pH });
      out.push({ name: 'hudBtn', tight: true, x: hx2 + LAYOUT.pW + LAYOUT.pGap, y: hy0, w: LAYOUT.pW, h: LAYOUT.pH });
      out.push({ name: 'hudBtn', tight: true, x: hx2, y: hy0 + (LAYOUT.pH + LAYOUT.pGap), w: LAYOUT.pW, h: LAYOUT.pH });
      out.push({ name: 'hudBtn', tight: true, x: hx2 + LAYOUT.pW + LAYOUT.pGap, y: hy0 + (LAYOUT.pH + LAYOUT.pGap), w: LAYOUT.pW, h: LAYOUT.pH });
      out.push({ name: 'hudBtn', tight: true, x: hx2, y: hy0 + 2 * (LAYOUT.pH + LAYOUT.pGap), w: LAYOUT.pW, h: LAYOUT.pH });
    }
  }
  if (on('mhCtx')) { var r = mhCtxRect(vw, vh); r.name = 'v152mhCtx'; out.push(r); }
  return out;
}
/* 후보 슬롯을 순서대로 검사 → 모든 장애물과 GAP 이상 떨어진 첫 슬롯. 없으면 null(숨김).
   anchor 슬롯은 붙는 기준인 hudTR bbox 안이면(inside: 그리드 칸) 기준 검사를 건너뛰고, 밖이면(#hudTR 바로 아래 줄) 겹침 0 만 본다.
   tight 장애물(보이는 상단 원형 버튼 하나하나)은 줄 간격 그대로 이웃하므로 정확히 겹침 0 만 본다. 나머지는 GAP 8 검사. */
function chooseSlot(vw, vh, obstacles, slots) {
  var list = slots || candidateSlots(vw, vh), obs = obstacles || [];
  for (var i = 0; i < list.length; i++) {
    var sl = list[i], r = sl.rect;
    if (r.x < 4 || r.y < 2 || r.x + r.w > vw - 4 || r.y + r.h > vh - 2) continue;
    var ok = true;
    for (var j = 0; j < obs.length; j++) {
      var o = obs[j];
      if (sl.anchor && o.name === sl.anchor) { if (sl.inside) continue; if (overlapArea(r, o) > 0) { ok = false; break; } continue; }
      /* 칸 이웃(상단 원형 버튼)은 그리드 줄 간격(5px) 그대로 붙으므로 정확히 겹침 0 만 본다 */
      if (o.tight || (sl.tight && o.name === 'hudBtn')) { if (overlapArea(r, o) > 0) { ok = false; break; } continue; }
      if (overlapArea(r, inflate(o, GAP)) > 0.5) { ok = false; break; }
    }
    if (ok) return { id: sl.id, rect: { x: r.x, y: r.y, w: r.w, h: r.h } };
  }
  return null;
}
function btnRect(vw, vh, present) {
  var c = chooseSlot(vw, vh, modelObstacles(vw, vh, present));
  return c ? c.rect : null;
}

/* ================================================================ 6) 표시 규칙 (순수) */
function shouldShow(env) {
  env = env || {};
  if (env.mode !== 'field') return false;
  if (env.modalOpen || env.arcadePlay || env.arcadeResult || env.hudMenuOpen || env.hudEdit) return false;
  return true;
}

/* ================================================================ 7) DOM — CSS 자동 주입 · 버튼 · 모달 · 틴트 */
function installCss(doc) {
  doc = doc || root.document;
  if (!doc || !doc.head) return null;
  var ex = doc.getElementById(STYLE_ID) || (doc.querySelector ? doc.querySelector('link[data-v153-wh]') : null);
  if (ex) return ex;
  var link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.id = STYLE_ID;
  link.href = CSS_HREF;
  link.setAttribute('data-v153-wh', '1');
  doc.head.appendChild(link);
  return link;
}

var SVG_X = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
  '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

/* v168(#44425): 헤더 「옷장」 — OS 셔츠 이모지 폐기 · viewBox 0 0 24 24 인라인 벡터 코트 아이콘(<circle> 0) */
var SVG_COAT = '<svg class="v153-wh-coat" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
  '<path d="M9.2 3.9 12 6.1l2.8-2.2 4.1 2.7-1.6 3.3-1.6-.8v9.4a1.2 1.2 0 0 1-1.2 1.2H8.5a1.2 1.2 0 0 1-1.2-1.2V9.1l-1.6.8-1.6-3.3z"/>' +
  '<path d="M12 6.1v13.6"/></svg>';

/* v163(#69073): 월드 버튼 원형 지구 SVG — 상단 원형 아이콘 비율 65%(22/34) · <circle> 없이 path·ellipse 만 */
var GLOBE_SVG = '<svg class="v153-wh-globe" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
  '<path d="M12 2.6a9.4 9.4 0 1 0 0 18.8a9.4 9.4 0 1 0 0-18.8Z"/>' +
  '<ellipse cx="12" cy="12" rx="4.1" ry="9.4"/>' +
  '<path d="M2.9 8.7h18.2M2.9 15.3h18.2"/></svg>';

function modalHTML() {
  return '' +
    '<div class="v153-wh-sheet" id="v153WhSheet" role="dialog" aria-modal="true" aria-labelledby="v153WhTitle">' +
      '<header class="v153-wh-head">' +
        '<div class="v153-wh-titlewrap">' +
          '<span class="v153-wh-kicker">GAME WORLD HUB</span>' +
          '<h2 class="v153-wh-title" id="v153WhTitle">게임 속 세상</h2>' +
        '</div>' +
        '<button type="button" id="v153WhWardrobe" class="v153-wh-wardrobe" aria-label="모험가 옷장 열기">' + SVG_COAT + '<span class="v153-wh-wardtext">옷장</span></button>' +
        '<button type="button" id="v153WhClose" class="v153-wh-close" aria-label="닫기">' + SVG_X + '</button>' +
      '</header>' +
      '<div class="v153-wh-grid" id="v153WhGrid" role="list" aria-label="월드 목록"></div>' +
      '<p class="v153-wh-foot" id="v153WhFoot">월드를 고르면 바로 이동해요</p>' +
    '</div>';
}

function ensureDom(doc) {
  doc = doc || root.document;
  if (!doc || !doc.body) return null;
  installCss(doc);

  var btn = doc.getElementById(BTN_ID);
  if (!btn) {
    btn = doc.createElement('button');
    btn.type = 'button';
    btn.id = BTN_ID;
    btn.className = 'v153-wh-btn v153-wh-off';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-label', '월드');
    btn.innerHTML = GLOBE_SVG;
    doc.body.appendChild(btn);
  }

  var modal = doc.getElementById(MODAL_ID);
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = MODAL_ID;
    modal.className = 'v9-modal v153-wh-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = modalHTML();
    doc.body.appendChild(modal);
  }

  var tint = doc.getElementById(TINT_ID);
  if (!tint) {
    tint = doc.createElement('div');
    tint.id = TINT_ID;
    tint.className = 'v153-wh-tint';
    tint.setAttribute('aria-hidden', 'true');
    tint.setAttribute('data-world', getTheme());
    doc.body.appendChild(tint);
  }
  return { btn: btn, modal: modal, tint: tint };
}

function refreshButton() {
  var doc = root.document;
  if (!doc || !doc.getElementById) return false;
  var btn = doc.getElementById(BTN_ID);
  if (!btn) return false;
  var w = getWorld(getTheme()) || WORLDS[0];
  btn.setAttribute('data-world', w.id);
  btn.setAttribute('aria-label', '월드');
  btn.title = '게임 속 세상 — 지금 ' + w.name;
  return true;
}

function renderCards() {
  var doc = root.document;
  var grid = doc && doc.getElementById ? doc.getElementById('v153WhGrid') : null;
  if (!grid) return false;
  var cur = getTheme();
  var html = '';
  for (var i = 0; i < WORLDS.length; i++) {
    var w = WORLDS[i];
    var isCur = w.id === cur;
    var g = (w.gradient && w.gradient.length >= 2) ? w.gradient : [w.accentColor, w.accentColor];
    /* v168(#44425): 썸네일은 배지가 덮지 않는 풀블리드 16:10 일러스트 — 배지는 이름 옆 칩, 선택 카드는 금색 「현재」 칩 */
    html += '<button type="button" class="v153-wh-card' + (isCur ? ' current' : '') + '" role="listitem"' +
      ' data-world="' + w.id + '" data-kind="' + w.kind + '"' +
      ' style="--v153-c:' + w.accentColor + ';--v153-g1:' + g[0] + ';--v153-g2:' + g[1] + '"' +
      (isCur ? ' aria-current="true"' : '') + ' aria-label="' + esc(w.name + ' — ' + w.desc + ' · ' + w.badge) + '">' +
      '<span class="v153-wh-thumb">' + emblemSvg(w) + '</span>' +
      '<span class="v153-wh-info">' +
        '<span class="v153-wh-namerow">' +
          '<span class="v153-wh-tag ' + (w.status === 'preview' ? 'preview' : 'ready') + '">' + esc(w.badge) + '</span>' +
          (isCur ? '<span class="v153-wh-cur">현재</span>' : '') +
        '</span>' +
        '<b class="v153-wh-name">' + esc(w.name) + '</b>' +
        '<span class="v153-wh-desc">' + esc(w.desc) + '</span>' +
      '</span>' +
    '</button>';
  }
  grid.innerHTML = html;
  return true;
}

function isOpen() {
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  return !!(m && m.classList && m.classList.contains('open'));
}
function open(opts) {
  ensureDom();
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  renderCards();
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  stats.opens++;
  primeKaykit();
  syncButton();
  if (!opts || opts.focus !== false) {
    try {
      var first = m.querySelector ? m.querySelector('.v153-wh-card') : null;
      if (first && typeof first.focus === 'function') first.focus();
    } catch (e) {}
  }
  return true;
}
function close() {
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  var was = m.classList.contains('open');
  m.classList.remove('open');
  m.setAttribute('aria-hidden', 'true');
  if (was) stats.closes++;
  syncButton();
  return was;
}
function toggle() { return isOpen() ? (close(), false) : open(); }

function syncButton() {
  var doc = root.document;
  if (!doc || !doc.getElementById) return false;
  var btn = doc.getElementById(BTN_ID);
  if (!btn) return false;
  var body = doc.body;
  var env = {
    mode: (D.app && D.app.mode) ? D.app.mode : ((body && body.classList && body.classList.contains('mode-field')) ? 'field' : 'boot'),
    modalOpen: !!(doc.querySelector && doc.querySelector('.v9-modal.open, .v96-modal.open')),
    arcadePlay: !!(doc.querySelector && doc.querySelector('#arcadePlay.show')),
    arcadeResult: !!(doc.querySelector && doc.querySelector('#arcadeResult.show')),
    hudMenuOpen: !!(doc.querySelector && doc.querySelector('#hudMenu.open')),
    hudEdit: !!(body && body.classList && body.classList.contains('hud-edit'))
  };
  var known = (env.mode === 'field' || env.mode === 'arcade' || env.mode === 'cafe' || env.mode === 'arena' || env.mode === 'dungeon');
  if (!known) { btn.classList.remove('v153-wh-off'); return false; }   /* boot/title: CSS(body:not(.mode-field)) 에 맡김 */
  var show = shouldShow(env) && !btn.classList.contains('v153-wh-noslot');
  btn.classList.toggle('v153-wh-off', !show);
  return show;
}

/* ================================================================ 8) 실행 중 실측 배치 (placeUI) */
function _isVisible(doc, el) {
  if (!el) return false;
  try {
    var cs = root.getComputedStyle ? root.getComputedStyle(el) : null;
    if (cs) {
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      if (cs.opacity !== '' && cs.opacity != null && +cs.opacity < 0.05) return false;
    }
  } catch (e) {}
  return true;
}
function _rectOf(el) {
  try {
    var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (!r || !(r.width > 0) || !(r.height > 0)) return null;
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  } catch (e) { return null; }
}
/* 실측 레이아웃이 있으면(브라우저) 장애물 rect 배열, 없으면(jsdom) null → CSS 기본값 사용 */
function measureObstacles(doc) {
  if (!doc || !doc.getElementById) return null;
  var hudTR = doc.getElementById('hudTR');
  var probe = _rectOf(hudTR);
  if (!probe) return null;
  var out = [];
  var seen = [];
  /* [name, selector] — name 은 modelObstacles 와 같은 이름(anchor 'hudTR' 판정에 쓴다) */
  var sels = [['hudTR', '#hudTR'], ['hudTL', '#hudTL'], ['v152mhCtx', '#v152mhCtx'], ['funChip', '#flMini'], ['v152FunChip', '#v152FunChip'], ['funChip', '.v152-fl-chip']];
  for (var i = 0; i < sels.length; i++) {
    var list = [];
    try { var el = doc.querySelector(sels[i][1]); if (el) list.push(el); } catch (e) {}
    for (var j = 0; j < list.length; j++) {
      var e2 = list[j];
      if (seen.indexOf(e2) >= 0) continue;
      seen.push(e2);
      if (e2.id === BTN_ID || !_isVisible(doc, e2)) continue;
      var r = _rectOf(e2);
      if (r) { r.name = sels[i][0]; out.push(r); }
    }
  }
  /* v163: #hudTR 안의 보이는 원형 버튼 하나하나(겹침 0 만 보는 tight 장애물) — 그리드의 빈 칸인지 실측으로 확인한다 */
  try {
    var btns = doc.querySelectorAll ? doc.querySelectorAll('#hudTR .v9-iconbtn, #hudTR #petRing, #hudTR button') : [];
    for (var bi = 0; bi < btns.length; bi++) {
      var be = btns[bi];
      if (seen.indexOf(be) >= 0 || be.id === BTN_ID || !_isVisible(doc, be)) continue;
      seen.push(be);
      var br = _rectOf(be);
      if (br && br.w > 4 && br.h > 4) { br.name = 'hudBtn'; br.tight = true; out.push(br); }
    }
  } catch (e) {}
  return out;
}
function _setImp(el, prop, val) { try { el.style.setProperty(prop, val, 'important'); } catch (e) {} }
function _clrImp(el, prop) { try { el.style.removeProperty(prop); } catch (e) {} }

function placeUI() {
  var doc = root.document;
  var btn = doc && doc.getElementById ? doc.getElementById(BTN_ID) : null;
  if (!btn) return null;
  var vw = num(root.innerWidth, 0), vh = num(root.innerHeight, 0);
  if (vw < 1 || vh < 1) return null;
  var mode = layoutMode(vw, vh);
  btn.classList.toggle('v153-wh-land', mode === 'landscape');
  _clrImp(btn, 'left'); _clrImp(btn, 'right'); _clrImp(btn, 'top'); _clrImp(btn, 'bottom');
  var obs = measureObstacles(doc);
  if (!obs) { btn.classList.remove('v153-wh-noslot'); btn.removeAttribute('data-slot'); return null; } /* jsdom: CSS 기본 슬롯 */
  var hudR = null;
  for (var hi = 0; hi < obs.length; hi++) if (obs[hi].name === 'hudTR') { hudR = obs[hi]; break; }
  var choice = chooseSlot(vw, vh, obs, candidateSlots(vw, vh, hudR));
  if (!choice) {
    btn.classList.add('v153-wh-noslot');
    btn.removeAttribute('data-slot');
    stats.slotHidden++;
    syncButton();
    return null;
  }
  btn.classList.remove('v153-wh-noslot');
  btn.setAttribute('data-slot', choice.id);
  _setImp(btn, 'left', choice.rect.x + 'px');
  _setImp(btn, 'top', choice.rect.y + 'px');
  _setImp(btn, 'right', 'auto');
  _setImp(btn, 'bottom', 'auto');
  stats.placed++;
  syncButton();
  return choice;
}

/* ================================================================ 9) 월드 이동 — 기존 모드/구역으로 안전 이동 */
function leaveToField(mode) {
  var app = D.app || {};
  try {
    if (mode === 'arcade') {
      try { if (D.UI && D.UI.arcade && typeof D.UI.arcade.closeHub === 'function') D.UI.arcade.closeHub(true); } catch (e) {}
      try { if (typeof app.exitArcade === 'function') app.exitArcade(false); } catch (e) {}
    } else if (mode === 'cafe') {
      try { if (typeof app.exitCafe === 'function') app.exitCafe(true); } catch (e) {}
    } else if (mode === 'arena') {
      try { if (typeof app.exitArena === 'function') app.exitArena(true); } catch (e) {}
    } else if (mode === 'dungeon') {
      try { if (typeof app.exitDungeon === 'function') app.exitDungeon(true); } catch (e) {}
    }
  } catch (e) { stats.errors++; }
}
function enterFieldWorld(w, res) {
  var app = D.app;
  var mode = (app && app.mode) || '';
  if (mode && mode !== 'field') { leaveToField(mode); res.leftMode = mode; }
  var moved = false;
  try {
    var f = D.W && D.W.field;
    if (f && f.player) {
      f.player.x = PLAZA_SPAWN.x; f.player.z = PLAZA_SPAWN.z; f.player.y = 0;
      f.player.vx = 0; f.player.vz = 0; f.player.vy = 0; f.player.facing = PLAZA_SPAWN.facing;
      moved = true;
    }
    if (D.W && typeof D.W.resetFieldCameraAndBasis === 'function') D.W.resetFieldCameraAndBasis();
    else if (D.W && typeof D.W.resetCam === 'function') D.W.resetCam();
  } catch (e) { stats.errors++; }
  res.action = 'plaza';
  res.moved = moved;
  res.ok = true;
  return res;
}
function enterArcadeWorld(w, res) {
  res.action = 'arcadeHub';
  var A = D.UI && D.UI.arcade;
  if (A && typeof A.openHub === 'function') {
    try { A.openHub(); res.ok = true; res.via = 'openHub'; return res; } catch (e) { stats.errors++; }
  }
  var doc = root.document;
  var btn = doc && doc.getElementById ? doc.getElementById('btnArcade') : null;
  if (btn && typeof btn.click === 'function') {
    try { btn.click(); res.ok = true; res.via = 'button'; return res; } catch (e) { stats.errors++; }
  }
  res.ok = false; res.reason = 'arcade-unavailable';
  return res;
}
function enterAquaWorld(w, res) {
  res.action = 'aqua';
  var stage = 1;
  try {
    var ag = D.game && D.game.arcade && D.game.arcade.games && D.game.arcade.games.aqua;
    if (ag && ag.best) stage = clamp(ag.best | 0, 1, 30);
  } catch (e) {}
  res.stage = stage;
  var A = D.UI && D.UI.arcade;
  if (A && typeof A.startFromHub === 'function') {
    try {
      A.startFromHub('aqua', stage, { mode: 'quick', hot: !!(A.hubMode && A.hubMode.hotMode) });
      res.ok = true; res.via = 'startFromHub'; return res;
    } catch (e) { stats.errors++; }
  }
  if (D.app && typeof D.app.enterArcade === 'function' && D.ARCADE_GAMES && D.ARCADE_GAMES.aqua) {
    try { D.app.enterArcade('aqua', stage, {}); res.ok = true; res.via = 'enterArcade'; return res; } catch (e) { stats.errors++; }
  }
  if (A && typeof A.openHub === 'function') {
    try { A.openHub(); res.ok = true; res.via = 'hub-fallback'; res.action = 'arcadeHub'; return res; } catch (e) { stats.errors++; }
  }
  res.ok = false; res.reason = 'aqua-unavailable';
  return res;
}

function broadcast(w, res) {
  var detail = {
    id: w.id, world: w.id, theme: getTheme(), name: w.name, emoji: w.emoji,
    accent: w.accentColor, kaykitTheme: w.kaykitTheme, status: w.status,
    action: res.action || '', via: res.via || '', mode: (D.app && D.app.mode) || '',
    at: Date.now(), source: 'worldHub'
  };
  try {
    var ev = null;
    if (typeof root.CustomEvent === 'function') {
      try { ev = new root.CustomEvent('cpl:world', { detail: detail }); } catch (e) { ev = null; }
    }
    if (!ev && root.document && typeof root.document.createEvent === 'function') {
      ev = root.document.createEvent('CustomEvent');
      ev.initCustomEvent('cpl:world', false, false, detail);
    }
    if (!ev) ev = { type: 'cpl:world', detail: detail };
    if (typeof root.dispatchEvent === 'function') root.dispatchEvent(ev);
    stats.broadcasts++;
  } catch (e) { stats.errors++; }
  return detail;
}
function notifyFunLoop(w) {
  try {
    var FL = root.FunLoop || D.FunLoop;
    if (FL && typeof FL.notify === 'function') {
      FL.notify('visit', 1, { world: w.id, via: 'worldHub' });
      stats.funLoopNotify++;
    }
  } catch (e) { stats.errors++; }
}

function enterWorld(id, opts) {
  opts = opts || {};
  var w = getWorld(id);
  if (!w) return { ok: false, id: id, reason: 'unknown-world' };
  if (isOpen()) close();
  var res = { ok: true, id: w.id, action: 'plaza', moved: false, via: 'field' };
  if (w.kind === 'arcade') res = enterArcadeWorld(w, res);
  else if (w.kind === 'aqua') res = enterAquaWorld(w, res);
  else res = enterFieldWorld(w, res);
  if (!res.ok) return res;

  var st = ensureState();
  st.lastWorld = w.id;
  st.lastAt = Date.now();
  if (w.kind === 'field') st.theme = w.id;
  if (st.visited.indexOf(w.id) < 0) st.visited.push(w.id);
  if (w.kind === 'field') applyTheme(w.id, !!opts.silent);
  res.saved = persist();
  res.theme = getTheme();
  res.mode = (D.app && D.app.mode) || '';
  res.detail = broadcast(w, res);
  notifyFunLoop(w);
  if (!opts.silent && w.kind === 'field' && D.UI && typeof D.UI.toast === 'function') {
    try {
      D.UI.toast(w.emoji + ' ' + w.name + (w.status === 'preview' ? ' — 테마 적용!' : ' — 광장으로 이동!'), 'good');
    } catch (e) {}
  }
  refreshButton();
  syncButton();
  stats.enters++;
  return res;
}
function go(id, opts) { return enterWorld(id, opts); }

/* ================================================================ 10) 이벤트 바인딩 */
function bindEvents() {
  if (_bound) return true;
  var doc = root.document;
  if (!doc) return false;
  ensureDom(doc);
  var btn = doc.getElementById(BTN_ID);
  var modal = doc.getElementById(MODAL_ID);
  if (btn) {
    btn.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); toggle(); return false; };
  }
  if (modal) {
    modal.onclick = function (e) {
      var t = e && e.target;
      if (t === modal) { close(); return; }
      if (t && t.closest && t.closest('#v153WhWardrobe')) {
        /* v154: 옷장 진입 버튼 — 월드 허브를 닫고 모험가 옷장 모달을 연다 */
        var wd = root.Wardrobe || (D && D.Wardrobe) || (root.CPL && root.CPL.Wardrobe);
        if (wd && typeof wd.open === 'function') { close(); wd.open(); }
        return;
      }
      if (t && t.closest && t.closest('#v153WhClose')) { close(); return; }
      var card = t && t.closest ? t.closest('.v153-wh-card[data-world]') : null;
      if (card) { enterWorld(card.getAttribute('data-world')); return; }
    };
  }
  try {
    doc.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      var k = e && (e.key || e.keyCode);
      if (k === 'Escape' || k === 'Esc' || k === 27) { close(); if (e.preventDefault) e.preventDefault(); }
    });
  } catch (e) {}
  try {
    /* v163: #hudTR 접힘/펼침(body.tr-collapsed)이 바뀌면 그리드 칸 수가 달라진다 → 실측 재배치 */
    if (root.MutationObserver && doc.body) {
      var _moC = doc.body.classList.contains('tr-collapsed');
      var _mo = new root.MutationObserver(function () {
        var c = doc.body.classList.contains('tr-collapsed');
        if (c !== _moC) {
          _moC = c;
          placeUI();
          /* 새로 나타난 원형 버튼이 등장 애니메이션(스케일·이동) 중이면 그 순간 실측 rect 가 어긋나므로 잠시 뒤 한 번 더 맞춘다 */
          try { setTimeout(function () { try { placeUI(); } catch (e) {} }, 90); setTimeout(function () { try { placeUI(); } catch (e) {} }, 330); } catch (e) {}
        }
      });
      _mo.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
    }
  } catch (e) {}
  try {
    root.addEventListener('resize', function () { placeUI(); });
    root.addEventListener('orientationchange', function () { placeUI(); });
    if (doc.addEventListener) doc.addEventListener('visibilitychange', function () { if (!doc.hidden) { syncButton(); } });
  } catch (e) {}
  _bound = true;
  return true;
}

/* ================================================================ 11) UI 훅 — 필드 진입/모드 전환/문맥 버튼 변화 때만 재배치 (스로틀) */
var _placeAt = 0, _ctxAt = 0, _ctxMhShown = false;
function onHudRefresh() {
  try {
    syncButton();
    var now = Date.now();
    if (now - _placeAt > 250) { _placeAt = now; placeUI(); }
  } catch (e) {}
}
function onContextTick() {
  var now = Date.now();
  if (now - _ctxAt < 400) return;
  _ctxAt = now;
  try {
    var doc = root.document;
    var el = doc && doc.querySelector ? doc.querySelector('#v152mhCtx') : null;
    var shown = !!(el && el.classList && el.classList.contains('show'));
    if (shown !== _ctxMhShown) { _ctxMhShown = shown; placeUI(); }
  } catch (e) {}
}
function hookUI() {
  try {
    if (D.UI && typeof D.UI.refreshHud === 'function') {
      hookOnce(D.UI, 'refreshHud', function (orig) {
        return function () {
          var r = orig.apply(this, arguments);
          onHudRefresh();
          return r;
        };
      });
    }
    if (D.UI && typeof D.UI.updateContextLabel === 'function') {
      hookOnce(D.UI, 'updateContextLabel', function (orig) {
        return function () {
          var r = orig.apply(this, arguments);
          onContextTick();
          return r;
        };
      });
    }
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ================================================================ 12) 데이터 훅 (defaultGame · load · reset — 중복 래핑 0) */
function hookOnce(obj, key, wrap) {
  if (!obj || typeof obj[key] !== 'function') return false;
  if (obj[key].__v153whHooked) return true;
  var orig = obj[key];
  var wrapped = wrap(orig);
  wrapped.__v153whHooked = true;
  wrapped.__v153whOrig = orig;
  obj[key] = wrapped;
  return true;
}
function hookDataApi() {
  try {
    hookOnce(D, 'defaultGame', function (orig) {
      return function () {
        var g = orig.apply(this, arguments);
        try {
          if (g && typeof g === 'object' && (!g[SUBKEY] || typeof g[SUBKEY] !== 'object' || Array.isArray(g[SUBKEY]))) {
            g[SUBKEY] = defaultWorldHubState();
          }
        } catch (e) { stats.errors++; }
        return g;
      };
    });
    hookOnce(D, 'load', function (orig) {
      return function () {
        var ok = orig.apply(this, arguments);
        try {
          _loaded = true;
          ensureState();
          restoreTheme();
        } catch (e) { stats.errors++; }
        return ok;
      };
    });
    hookOnce(D, 'reset', function (orig) {
      return function () {
        var r = orig.apply(this, arguments);
        try { currentThemeId = 'plaza'; ensureState(); applyTheme('plaza', true); refreshButton(); } catch (e) { stats.errors++; }
        return r;
      };
    });
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ================================================================ 13) 부팅 */
function boot() {
  hookDataApi();
  hookUI();
  installCss();
  ensureDom();
  bindEvents();
  try { restoreTheme(); } catch (e) {}
  try { refreshButton(); } catch (e) {}
  try { syncButton(); } catch (e) {}
  try { placeUI(); } catch (e) {}
  primeKaykit();
  if (!_booted) { _booted = true; stats.boots++; }
  return true;
}

/* ================================================================ 14) 공개 API */
var API = {
  version: VERSION,
  name: NAME,
  STYLE_ID: STYLE_ID,
  CSS_HREF: CSS_HREF,
  MODAL_ID: MODAL_ID,
  BTN_ID: BTN_ID,
  TINT_ID: TINT_ID,
  LAYOUT: LAYOUT,
  GAP: GAP,
  PLAZA_SPAWN: PLAZA_SPAWN,
  WORLDS: WORLDS,
  WORLD_BY_ID: WORLD_BY_ID,
  stats: stats,
  worldIds: worldIds,
  getWorld: getWorld,
  defaultWorldHubState: defaultWorldHubState,
  ensureState: ensureState,
  getTheme: getTheme,
  applyTheme: applyTheme,
  restoreTheme: restoreTheme,
  kaykitInfo: kaykitInfo,
  kaykitCount: kaykitCount,
  primeKaykit: primeKaykit,
  overlapArea: overlapArea,
  inflate: inflate,
  layoutMode: layoutMode,
  candidateSlots: candidateSlots,
  modelObstacles: modelObstacles,
  chooseSlot: chooseSlot,
  btnRect: btnRect,
  shouldShow: shouldShow,
  installCss: installCss,
  ensureDom: ensureDom,
  renderCards: renderCards,
  refreshButton: refreshButton,
  syncButton: syncButton,
  placeUI: placeUI,
  measureObstacles: measureObstacles,
  open: open,
  close: close,
  toggle: toggle,
  isOpen: isOpen,
  enterWorld: enterWorld,
  go: go,
  bindEvents: bindEvents,
  hookDataApi: hookDataApi,
  hookUI: hookUI,
  boot: boot
};
root.WorldHub = API;
D.WorldHub = API;
D.V153WorldHub = API;

try { hookUI(); } catch (e) {}

try { hookDataApi(); } catch (e) {}

/* ---- 자동 부팅 (DOM 준비 후) ---- */
try {
  var doc0 = root.document;
  if (doc0) {
    if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', function () { boot(); });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [5/7] petland-v153-kaykit-worlds.js ─── */
/* 🌍 큐브 펫 랜드 v153 병렬 8 — WorldHub ↔ KayKit 333모델 실제 3D 테마 월드 스포너 (window.KayKitWorlds)
   ────────────────────────────────────────────────────────────────────────────────────────────
   사용자 비전 #67422 · #67426: "로블록스 처럼 나중에는 그런 게임 방식으로 확장할거야 게임속 세상"
   · 월드 허브(WorldHub)가 쏘는 `cpl:world` 이벤트를 받아, 필드 씬(scene)에 KayKit CC0 3D 소품을 실제로 배치한다.
   · 독립 모듈(기존 파일 무접촉 · index.html 무접촉 · CSS 0 · Node 전용 검증) — 병합 시 스크립트 1줄만 추가.

   ■ 테마 4종 (cpl:world detail.world / id)
     plaza    🌞 햇살 광장  — 추가 3D 테마 그룹 숨김/제거. 기본 광장 그대로.
     forest   🌲 에메랄드 숲 — KayKitCatalog.loadTheme('forest') → 나무 · 바위 · 덤불
     medieval 🏰 중세 왕국  — KayKitCatalog.loadTheme('medieval') → 성 · 풍차 · 시장 · 가옥 · 가로등(city/streetlight)
     city     🏙️ 모던 시티  — KayKitCatalog.loadTheme('city') → 빌딩 · 도로 · 자동차 · 가로등 · 신호등
     · arcade / aqua 등 필드 월드가 아닌 이벤트는 조용히 무시(현재 테마 유지).

   ■ v158 테마 무드 — 테마 월드 전용 하늘·조명·안개 + 도착 1줄 토스트
     · forest/medieval/city 진입 시 D.W.field 의 fog(color·near·far) · hemi(color·groundColor·intensity) ·
       sun(color·intensity) 에 테마 색 틴트를 0.45초 lerp 로 부드럽게 입힌다(하루 시간대 TOD 계산 뒤에 덧입힘).
     · 진입 직전 plaza 기본값을 100% 스냅샷 저장 → plaza 복귀 시 스냅샷 값 그대로 정확히 원복.
     · 씬/라이트(D.W.field.scene.fog · hemi · sun)가 없으면 예외 없이 조용히 스킵. arcade/aqua 무시 유지.
     · 도착 토스트 1줄: "🌲 에메랄드 숲에 도착했어요!" · "🏰 중세 왕국에 도착했어요!" · "🏙️ 모던 시티에 도착했어요!"

   ■ v162 밝은 낮 톤·질감 정합 — 테마 무드 틴트의 휘도를 본게임 낮 기준 이하로 낮추고(하얗게 들뜸 0),
     테마 소품 PBR 재질을 본게임 필드 기준(envMapIntensity 0.2 · roughness 0.62~0.92 · metalness 0)으로 1회 정렬한다.
   ■ v162 근경 테마 랜드마크 — 반경 10~17m · 플레이어 눈앞 동선을 막지 않는 5곳 (NEAR_PLANS / NEAR_SLOTS)
     · forest   = 거대 나무 4 + 큰 덤불 1 (전면 좌·우 + 양사이드 + 좌전방)
     · medieval = 성문 탑 · 석벽 · 성 · 여관 · 깃발
     · city     = 거대 가로등 · 빌딩 3 · 공원 벤치
     · 앵커마다 대체 앵커(앵글·반경)를 순서대로 검사 · 정적/동적(솔리드·가림체·부스) 장애물·흙길·광장 중앙(r 8.5)을 피한다.
     · 결과는 planNearPositions(theme, opts) 로 결정적 계산 · 외곽 24~44m 배치(planPositions)는 그대로 유지.

   ■ 외곽 안전 링 — 반경 24~44m (중심 거리). 안전지대(r 20) 안쪽 침범 0.
     충돌 회피(정적 + 동적 장애물):
       · 기존 15개 캠프 앵커(CAMP_DEFS, petland-wild-v93.js 와 1:1) — 여유 6.0m
       · 필드 고정 랜드마크(연못·카페·결투장·던전·유적·분수·v58 소품·들판 우물) + 야생 펫 출현 지점 19곳
       · 흙길 — 필드 CatmullRom 흙길 8개(제어점 폴리라인) + 외곽 흙길 스트립 8개 + 성채 시야 회랑
       · 실행 중 동적: Fd.solids(충돌체) · Fd.occluders(기존 나무·바위·구조물)
       · 이미 배치한 소품끼리 겹침 0
     → 황금각(137.5°) 시드 배치 + 최대 44회 재시도. 테마·시드 고정 = 매번 같은 자리(결정적).

   ■ 메모리 · 60fps 철칙 (MobilePerf 호환)
     · 테마당 최대 24개(저사양 low/ultra 12개) 경량 클론 — 원본 GLTF 는 KayKitCatalog 캐시 1벌 공유.
       클론은 geometry·material·texture 를 원본과 공유한다(새 GPU 자원 0). 배치 지점만 감싸는 Group 1개.
     · 테마 전환 시: 이전 그룹을 scene 에서 완전히 떼고 자식 0 · visible=false 로 만든 뒤
       비공유 disposeTree(MobilePerf.disposeTree(group,{skipShared:true}), 없으면 자체 폴백) 실행.
       공유 원본(GLTF 캐시)은 절대 dispose 하지 않는다 → GPU 누수 0 · 재전환 시 재다운로드 0.
     · 배치한 고체 소품은 Fd.solids 에 v153 표식과 함께 등록하고 전환 시 그 표식만 정확히 제거.
     · 평면 링·라인·스프라이트 0개 — Geometry 를 새로 만들지 않는다(오직 KayKit GLTF 클론만).
     · KayKitCatalog · THREE.GLTFLoader · scene 미로드 → 예외 없이 { ok:false, reason } 조용히 반환.
     · 저장 키 · 저장 버전 불변(저장 호출 0). WorldHub 가 이미 저장을 담당한다.

   ■ 공개 API — window.KayKitWorlds (별칭 CPL.KayKitWorlds · CPL.V153KayKitWorlds)
     상수   version · name · MAX_NORMAL(24) · MAX_LOW(12) · RING{min:24,max:44} · SAFE_R(20)
            FIELD_THEMES · CAMP_ANCHORS · LANDMARKS · WILD_PET_SPOTS · PATH_DEFS · SIZES · PLANS
     순수   distToSegment · eligibility · ringBounds · footprintOf · makeRng · buildObstacles
            checkSpot(x,z,footR,obstacles,placed,gap) · planPositions(theme, opts) · capFor(lowSpec?) · isLowSpec()
     실행   applyTheme(themeId, opts?) → Promise<result> · applyFromEvent(detail) · syncFromGame()
            disposeCurrent() · currentTheme() · getGroup() · placedList() · inspect()
            setLowSpec(v|null) · setCap(n|null) · bindEvents() · hookFieldBuild() · boot() · stats
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 153;
var NAME = 'KayKitWorlds';
var GROUP_KIND = 'kaykit-theme';
var MAX_NORMAL = 24;
var MAX_LOW = 12;
var RING = { min: 24, max: 44 };
var SAFE_R = 20;                       /* petland-wild-v93: WILD.safeR = 20 (광장 안전지대) */
var FIELD_THEMES = ['plaza', 'forest', 'medieval', 'city'];
var THEME_SET = { plaza: 1, forest: 1, medieval: 1, city: 1 };
var THEME_PACK = { forest: 'forest', medieval: 'medieval', city: 'city' };
var THEME_LABEL = {
  plaza: { ko: '햇살 광장', emoji: '🌞' },
  forest: { ko: '에메랄드 숲', emoji: '🌲' },
  medieval: { ko: '중세 왕국', emoji: '🏰' },
  city: { ko: '모던 시티', emoji: '🏙️' }
};
/* ================================================================ v158 테마 무드 정의 (색 틴트 = 배율 · TOD 색 위에 곱해 하루 시간대를 보존) */
var MOOD_DUR = 0.45;                   /* 테마 전환 색 보간 시간(초) */
var MOODS = {
  /* v162(본게임 밝은 낮 톤 정합): 테마 색 틴트는 안개·하늘광 명도(휘도)를 본게임 낮 기준(1.0) 위로 올리지 않는다.
     색은 더 짙고 또렷하게(채도 ↑), 밝기는 낮 기준 이하(휘도 ≤ 1.0) — 새 테마가 하얗게 들뜨지 않고
     본게임 낮 풍경과 나란히 서도록. 기존 v158 계약(방향성: 숲 초록·중세 금빛·시티 하늘빛) 유지. */
  forest: {
    toast: '🌲 에메랄드 숲에 도착했어요!',
    fog: [0.78, 1.02, 0.74], fogNear: 0.92, fogFar: 0.88,
    hemiSky: [0.88, 1.02, 0.86], hemiGround: [0.84, 1.04, 0.82], hemiI: 1.01,
    sun: [0.96, 1.02, 0.84], sunI: 1.02
  },
  medieval: {
    toast: '🏰 중세 왕국에 도착했어요!',
    fog: [1.05, 0.94, 0.70], fogNear: 0.94, fogFar: 0.88,
    hemiSky: [1.00, 0.95, 0.82], hemiGround: [1.00, 0.96, 0.84], hemiI: 0.95,
    sun: [1.04, 0.96, 0.80], sunI: 1.03
  },
  city: {
    toast: '🏙️ 모던 시티에 도착했어요!',
    fog: [0.74, 0.94, 1.04], fogNear: 1.03, fogFar: 1.04,
    hemiSky: [0.86, 0.95, 1.04], hemiGround: [0.90, 0.97, 1.02], hemiI: 1.01,
    sun: [0.94, 0.98, 1.04], sunI: 1.01
  }
};
/* ================================================================ v162 본게임 톤·질감 정합 — KayKit 테마 소품 재질을 본게임 필드 PBR 기준으로 1:1 정렬
   본게임 petland-world.js buildFieldScene() 끝의 PBR 정리(비투명 MeshStandardMaterial 전부 envMapIntensity 0.2)와
   같은 기준을 테마 소품에도 적용한다. 클론은 원본 GLTF 재질을 공유하므로(새 GPU 자원 0) 재질당 1회만 값만 맞춘다. */
var TONE = {
  envMapIntensity: 0.20,                  /* 본게임 필드 PBR 기준값 (petland-world.js: env 0.2) */
  roughnessMin: 0.62, roughnessMax: 0.92, /* 본게임 로우폴리 매트 범위(잔디 0.96 · 돌 0.86~0.95 · 목재 0.82~0.9) */
  metalness: 0.0                          /* 비금속 로우폴리 — 금속 반사로 들뜨지 않게 0 */
};
var CAMP_CLEAR = 6.0;                  /* 캠프 앵커 중심 → 소품 가장자리 최소 여유(m) */
var PATH_CLEAR = 0.8;                  /* 흙길 가장자리 → 소품 가장자리 여유(m) */
var PROP_GAP = 1.2;                    /* 소품끼리 최소 간격(m) */
var TRY_MAX = 44;
var GOLDEN = 2.399963229728653;        /* 137.508° (rad) — 황금각 */
var TAU = Math.PI * 2;
var SEED = { forest: 153081, medieval: 153082, city: 153083 };
var THEME_ANGLE = { forest: 0.42, medieval: 1.31, city: 2.24 };
var DEG = Math.PI / 180;

/* ================================================================ 0) 정적 지형 데이터 (게임 소스와 1:1) */
/* petland-wild-v93.js CAMP_DEFS 15개 — [x, z, boss] */
var CAMP_ANCHORS = [
  [0, -30, 0], [34, 6, 0], [-34, -4, 0], [4, 34, 0], [-24, -27, 0], [27, -24, 1],
  [-88, -70, 0], [-93, -38, 0], [-56, -90, 0], [72, -52, 0], [88, -30, 0],
  [0, -68, 0], [-18, -86, 1], [18, -86, 1], [46, -79.5, 1]
];

/* 필드 고정 구조물 — petland-world.js buildFieldScene() 의 blocked() 예약 반경과 동일 */
var LANDMARKS = [
  { name: 'pond', x: -30, z: 24, r: 7.8 },
  { name: 'cafe', x: -16, z: -6.5, r: 5.4 },
  { name: 'arena', x: 22.5, z: 7.8, r: 8.8 },
  { name: 'arenaArch', x: 15.6, z: 5.0, r: 4.6 },
  { name: 'dungeon', x: 44, z: -22, r: 6.8 },
  { name: 'ruins', x: 34, z: 32, r: 7.8 },
  { name: 'arcade', x: 0, z: -10.9, r: 3.8 },
  { name: 'meadowWell', x: 26.5, z: -24, r: 5.8 },
  { name: 'snow', x: 46, z: -74, r: 19.2 },
  { name: 'fountain', x: 0, z: -2.5, r: 3.0 },
  { name: 'forestZone', x: -36, z: -34, r: 7.0 },
  { name: 'meadowZone', x: 30, z: -26, r: 4.0 },
  { name: 'v58Well', x: -15.8, z: 10.6, r: 2.4 },
  { name: 'v58Lumber', x: 33.4, z: -20.2, r: 2.2 },
  { name: 'v58East', x: 38.2, z: -30.2, r: 5.0 },
  { name: 'v58Cart1', x: 22.5, z: -21.0, r: 1.6 },
  { name: 'v58Cart2', x: 36.3, z: -26.3, r: 1.6 },
  { name: 'v58Cart3', x: 30.6, z: -18.8, r: 1.3 }
];

/* petland-data.js D.PETS → acquire.type === 'wild' 19곳 */
var WILD_PET_SPOTS = [
  [4.6, 10.6], [-25.0, 24.0], [-24.0, -20.0], [26.0, -22.0], [21.0, -28.0],
  [34.0, 32.0], [-32.0, 32.0], [-26.0, 33.0], [-34.0, -30.0], [-41.0, 18.0],
  [35.0, -24.0], [-29.0, 35.0], [-28.0, -40.0], [-42.0, -28.0], [41.0, -33.0],
  [-46.0, -38.0], [-38.0, -46.0]
];

/* 흙길 — 필드 CatmullRom(curvePath) 8개 + 외곽 스트립(petland-wild-v93) 8개 + 성채 시야 회랑 */
var PATH_DEFS = [
  { pts: [[0, 3], [-3.6, 1.2], [-7.6, -2.0], [-11.2, -4.4], [-13.1, -5.3]], w: 2.6, name: 'field-cafe' },
  { pts: [[2.2, 3], [6, 2.8], [10, 3.9], [14.2, 4.6]], w: 2.6, name: 'field-arena' },
  { pts: [[-1.5, 4.5], [-5.5, 9], [-11.5, 14.5], [-19, 18.6], [-25.5, 20.6], [-28.8, 23.0]], w: 2.3, name: 'field-pond' },
  { pts: [[-2.5, 0.5], [-5.5, -6], [-10.5, -12.5], [-18, -19.5], [-24, -23.5], [-27.5, -26.5]], w: 2.3, name: 'field-southwest' },
  { pts: [[3.5, 0.5], [8.5, -4.5], [15, -11.5], [21.5, -19], [26, -23.5], [29, -25]], w: 2.3, name: 'field-meadow' },
  { pts: [[6.5, 3.5], [14, 8.5], [21, 15], [26, 23.5], [29.5, 29], [32.4, 31.6]], w: 2.1, name: 'field-ruins' },
  { pts: [[7.8, -4.6], [17, -8.8], [27, -13.6], [36, -18], [41.2, -20.5]], w: 2.2, name: 'field-dungeon' },
  { pts: [[8.6, 2.0], [10.4, -1.2], [8.4, -4.4]], w: 1.5, name: 'field-arena-link' },
  { pts: [[0, -46], [0, -82]], w: 3.8, name: 'outer-north' },
  { pts: [[-42, -42], [-62, -54]], w: 2.8, name: 'outer-sw1' },
  { pts: [[-62, -54], [-86, -68]], w: 2.8, name: 'outer-sw2' },
  { pts: [[-86, -68], [-90, -38]], w: 2.4, name: 'outer-sw3' },
  { pts: [[32, -28], [70, -54]], w: 2.8, name: 'outer-se' },
  { pts: [[-36, 28], [-62, 52]], w: 2.8, name: 'outer-south' },
  { pts: [[0, -40], [-18, -80]], w: 2.4, name: 'outer-nw' },
  { pts: [[0, -40], [18, -80]], w: 2.4, name: 'outer-ne' },
  { pts: [[0, -18], [0, -46]], w: 9.0, name: 'citadel-corridor' }
];

/* KayKit catalog.json 의 size [x,y,z] (원본 단위) — 계획에 쓰는 모델 전부 내장(카탈로그 없이도 순수 계산) */
var SIZES = {
  /* forest (featured 17 중 14) */
  'tree_1_c_color1': [6.69, 7.81, 5.75], 'tree_2_d_color1': [4.74, 8.09, 4.03], 'tree_3_a_color1': [3.09, 3.51, 3.09],
  'tree_1_a_color1': [3.18, 4.16, 3.25], 'tree_4_a_color1': [2.01, 5.27, 2.0], 'tree_2_a_color1': [2.6, 4.67, 2.0],
  'tree_bare_1_a_color1': [1.13, 2.86, 1.03], 'rock_1_j_color1': [3.39, 3.36, 3.76], 'rock_3_a_color1': [0.96, 0.86, 0.81],
  'rock_1_a_color1': [0.58, 0.54, 0.61], 'bush_3_a_color1': [1.03, 0.49, 1.03], 'bush_4_a_color1': [0.58, 0.43, 0.58],
  'bush_1_a_color1': [0.27, 0.23, 0.23], 'bush_2_a_color1': [0.53, 0.53, 0.53],
  /* medieval (featured 37 중 23) */
  'building_castle_blue': [1.98, 3.98, 2.26], 'building_windmill_blue': [1.13, 1.46, 0.82], 'building_market_blue': [1.8, 0.98, 1.32],
  'building_tavern_blue': [1.17, 1.4, 1.33], 'building_church_blue': [1.03, 1.65, 1.16], 'building_tower_a_blue': [0.99, 2.19, 1.15],
  'building_home_a_blue': [0.79, 0.93, 0.85], 'building_home_b_blue': [0.87, 1.28, 1.1], 'building_blacksmith_blue': [1.29, 0.99, 1.25],
  'building_well_blue': [0.65, 0.83, 0.75], 'building_watermill_blue': [1.05, 1.57, 1.24], 'building_lumbermill_blue': [1.37, 1.71, 1.19],
  'building_mine_blue': [1.61, 1.14, 1.92], 'tent': [0.52, 0.52, 0.52], 'flag_blue': [0.06, 0.28, 0.26],
  'barrel': [0.2, 0.21, 0.2], 'crate_a_big': [0.21, 0.21, 0.21], 'wheelbarrow': [0.24, 0.19, 0.51],
  'sack': [0.11, 0.06, 0.16], 'weaponrack': [0.2, 0.24, 0.13], 'trees_a_medium': [1.75, 1.3, 1.81],
  'fence_stone_straight': [0.2, 0.27, 1.15], 'wall_straight': [2, 1.1, 0.8],
  /* city (featured 28 중 27) */
  'building_a': [2, 1.65, 2], 'building_b': [2, 1.65, 2], 'building_c': [2, 2.98, 2], 'building_d': [2, 2.97, 2.02],
  'building_e': [2.01, 2.35, 2], 'building_f': [2.01, 2.35, 2], 'building_g': [2.01, 2.98, 2], 'building_h': [2.01, 3.05, 2],
  'road_straight': [2, 0.1, 2], 'road_corner': [2, 0.1, 2], 'road_junction': [2, 0.1, 2.0], 'road_tsplit': [2, 0.1, 2],
  'road_straight_crossing': [2, 0.1, 2], 'road_corner_curved': [2, 0.1, 2],
  'car_taxi': [0.42, 0.43, 0.94], 'car_police': [0.42, 0.41, 0.94], 'car_sedan': [0.42, 0.37, 0.94],
  'car_hatchback': [0.42, 0.37, 0.81], 'car_stationwagon': [0.42, 0.37, 0.94],
  'streetlight': [0.27, 0.96, 0.07], 'trafficlight_a': [0.17, 0.73, 0.15], 'watertower': [0.5, 0.67, 0.5],
  'bench': [0.4, 0.1, 0.15], 'dumpster': [0.57, 0.32, 0.35], 'firehydrant': [0.14, 0.22, 0.13],
  'box_a': [0.2, 0.18, 0.2], 'bush': [0.19, 0.38, 0.2]
};

/* 테마별 배치 계획 — [모델 id, 역할, 배율, (선택) { pack, turn, jitter, gap, y }]
   순서 = 우선순위. 저사양(12캡)은 앞 12개만 배치되어도 테마 핵심 구성이 모두 들어간다. */
var PLANS = {
  forest: [
    ['tree_1_c_color1', 'tree', 0.95], ['tree_2_d_color1', 'tree', 1.0], ['tree_3_a_color1', 'tree', 1.35],
    ['tree_1_a_color1', 'tree', 1.25], ['tree_4_a_color1', 'tree', 1.5], ['tree_2_a_color1', 'tree', 1.45],
    ['rock_1_j_color1', 'rock', 1.15], ['bush_3_a_color1', 'bush', 2.4], ['bush_4_a_color1', 'bush', 3.2],
    ['rock_3_a_color1', 'rock', 1.9], ['tree_bare_1_a_color1', 'tree', 1.9], ['rock_1_a_color1', 'rock', 2.6],
    ['tree_2_d_color1', 'tree', 0.85], ['tree_1_c_color1', 'tree', 0.8], ['tree_3_a_color1', 'tree', 1.15],
    ['tree_1_a_color1', 'tree', 1.5], ['tree_4_a_color1', 'tree', 1.2], ['tree_2_a_color1', 'tree', 1.7],
    ['bush_1_a_color1', 'bush', 6.5], ['bush_2_a_color1', 'bush', 4.0], ['rock_1_j_color1', 'rock', 0.95],
    ['rock_3_a_color1', 'rock', 2.4], ['tree_bare_1_a_color1', 'tree', 1.5], ['bush_3_a_color1', 'bush', 3.0],
    ['tree_1_a_color1', 'tree', 1.05], ['rock_1_a_color1', 'rock', 3.4], ['tree_4_a_color1', 'tree', 1.0],
    ['bush_4_a_color1', 'bush', 2.6], ['tree_3_a_color1', 'tree', 0.95], ['tree_2_a_color1', 'tree', 1.25],
    ['rock_1_j_color1', 'rock', 1.35], ['bush_2_a_color1', 'bush', 5.0], ['bush_3_a_color1', 'bush', 1.8],
    ['tree_2_d_color1', 'tree', 1.1], ['tree_1_c_color1', 'tree', 0.7], ['rock_3_a_color1', 'rock', 1.5],
    ['bush_1_a_color1', 'bush', 5.2], ['tree_bare_1_a_color1', 'tree', 2.2], ['bush_4_a_color1', 'bush', 3.6],
    ['rock_1_a_color1', 'rock', 2.2]
  ],
  medieval: [
    ['building_castle_blue', 'building', 4.4], ['building_windmill_blue', 'building', 5.0], ['building_market_blue', 'building', 4.4],
    ['building_tavern_blue', 'building', 4.4], ['building_church_blue', 'building', 4.4], ['building_tower_a_blue', 'building', 4.4],
    ['building_home_a_blue', 'building', 4.8], ['building_home_b_blue', 'building', 4.6], ['building_blacksmith_blue', 'building', 4.5],
    ['streetlight', 'lamp', 4.5, { pack: 'city' }], ['streetlight', 'lamp', 4.5, { pack: 'city' }], ['building_well_blue', 'building', 4.4],
    ['building_watermill_blue', 'building', 4.4], ['building_lumbermill_blue', 'building', 4.2], ['building_mine_blue', 'building', 4.0],
    ['building_home_a_blue', 'building', 4.8], ['building_home_b_blue', 'building', 4.6], ['streetlight', 'lamp', 4.5, { pack: 'city' }],
    ['streetlight', 'lamp', 4.5, { pack: 'city' }], ['tent', 'prop', 5.0], ['flag_blue', 'prop', 5.0], ['barrel', 'prop', 5.0],
    ['crate_a_big', 'prop', 4.5], ['wheelbarrow', 'prop', 4.0], ['sack', 'prop', 5.0], ['weaponrack', 'prop', 4.5],
    ['trees_a_medium', 'tree', 2.2], ['fence_stone_straight', 'wall', 4.0], ['wall_straight', 'wall', 4.0],
    ['streetlight', 'lamp', 4.5, { pack: 'city' }], ['streetlight', 'lamp', 4.5, { pack: 'city' }],
    ['flag_blue', 'prop', 5.0], ['crate_a_big', 'prop', 4.5], ['barrel', 'prop', 5.0], ['trees_a_medium', 'tree', 2.2],
    ['building_tower_a_blue', 'building', 4.0], ['fence_stone_straight', 'wall', 4.0], ['tent', 'prop', 4.5],
    ['building_home_a_blue', 'building', 4.4], ['building_home_b_blue', 'building', 4.4], ['streetlight', 'lamp', 4.2, { pack: 'city' }]
  ],
  city: [
    ['building_h', 'building', 3.4], ['building_g', 'building', 3.2], ['building_c', 'building', 3.2], ['building_d', 'building', 3.2],
    ['building_e', 'building', 3.2], ['streetlight', 'street', 4.4], ['car_sedan', 'car', 3.4], ['road_junction', 'road', 2.8],
    ['watertower', 'building', 4.2], ['trafficlight_a', 'street', 4.2], ['car_taxi', 'car', 3.4], ['road_straight', 'road', 2.8],
    ['building_f', 'building', 3.2], ['building_a', 'building', 3.2], ['building_b', 'building', 3.2], ['streetlight', 'street', 4.4],
    ['streetlight', 'street', 4.4], ['car_police', 'car', 3.4], ['car_hatchback', 'car', 3.4], ['road_straight', 'road', 2.8],
    ['road_corner', 'road', 2.8], ['road_tsplit', 'road', 2.8], ['road_straight_crossing', 'road', 2.8],
    ['car_stationwagon', 'car', 3.4], ['bench', 'prop', 3.6], ['dumpster', 'prop', 3.8], ['firehydrant', 'prop', 4.0],
    ['box_a', 'prop', 4.0], ['bush', 'prop', 4.0], ['streetlight', 'street', 4.4], ['building_e', 'building', 3.2],
    ['road_corner_curved', 'road', 2.8], ['car_taxi', 'car', 3.4], ['bench', 'prop', 3.6], ['trafficlight_a', 'street', 4.2],
    ['firehydrant', 'prop', 4.0], ['building_d', 'building', 3.0], ['road_straight', 'road', 2.8], ['streetlight', 'street', 4.4],
    ['car_sedan', 'car', 3.2], ['dumpster', 'prop', 3.4]
  ]
};

/* ================================================================ 0-a) v162 근경 테마 랜드마크 (반경 10~17m · 플레이어 눈앞)
   - 슬롯 순서 = [front-right(전면 우), front-left(전면 좌), right(우측), left(좌측), front-mid(전면 안쪽 우)]
   - 각 앵커 [각도°, 반경m] — 첫 앵커부터 검사해 막히면 다음 앵커로 폴백한다.
   - 실게임 동적 장애물(솔리드·가림체·오락실 부스)까지 피하도록 설계된 좌표:
       front-right  (310°,15.4) = (9.90,-11.80)  · front-left (245°,16.6) = (-7.02,-15.04)
       right        (350°,16.4) = (16.15,-2.85)  · left       (168°,16.8) = (-16.43,3.49)
       front-mid    (292°,15.0) = (5.62,-13.91)
   - 모두 시작 스폰 (0,5.6)보다 z가 작아(전방) – 플레이어 시선 앞쪽, 광장 내부(r 8.5)와 흙길을 막지 않는다. */
var NEAR_RING = { min: 10, max: 17 };
var NEAR_CLEAR = 0.6;                 /* 근경 랜드마크 ↔ 장애물 여유(m) */
var NEAR_GAP = 0.8;                    /* 근경 랜드마크끼리 최소 간격(m) */
var NEAR_PATH_CLEAR = 1.0;             /* 흙길 가장자리 → 근경 랜드마크 여유(m) */
var PLAZA_CLEAR = 8.5;                 /* 광장 중앙 동선(r 8.5) 안쪽은 건드리지 않는다 */
var NEAR_SLOTS = [
  { id: 'front-right', anchors: [[310, 15.4], [311, 15.6], [310, 15.8], [309, 15.2]] },
  { id: 'front-left',  anchors: [[245, 16.6], [245, 16.4], [245, 16.0]] },
  { id: 'right',       anchors: [[350, 16.4], [349, 16.2], [350, 16.2], [349, 16.0]] },
  { id: 'left',        anchors: [[168, 16.8], [167, 16.5], [170, 16.6], [168, 16.4]] },
  { id: 'front-mid',   anchors: [[292, 15.0], [292, 14.8], [293, 14.8], [294, 14.6]] }
];
/* [모델 id, 역할, 배율, (선택) 옵션] — SLOTS 순서와 1:1 (5종). 전부 각 테마 PLANS 에 있는 featured 모델 */
var NEAR_PLANS = {
  forest: [
    ['tree_4_a_color1', 'tree', 1.45], ['tree_2_d_color1', 'tree', 0.84],
    ['tree_1_c_color1', 'tree', 0.77], ['tree_2_a_color1', 'tree', 2.38],
    ['bush_4_a_color1', 'bush', 4.2]
  ],
  medieval: [
    ['building_tower_a_blue', 'building', 2.5], ['wall_straight', 'wall', 1.95],
    ['building_castle_blue', 'building', 2.25], ['building_tavern_blue', 'building', 4.5],
    ['flag_blue', 'prop', 10.0, { turn: 'face' }]
  ],
  city: [
    ['streetlight', 'street', 10.0], ['building_e', 'building', 1.95],
    ['building_h', 'building', 2.5], ['building_c', 'building', 3.05],
    ['bench', 'prop', 6.5, { turn: 'face' }]
  ]
};

/* 경로 → 선분 목록 (모듈 로드 시 1회) */
var SEGMENTS = [];
(function buildSegments() {
  for (var i = 0; i < PATH_DEFS.length; i++) {
    var p = PATH_DEFS[i], pts = p.pts;
    for (var k = 0; k < pts.length - 1; k++) {
      SEGMENTS.push({ x1: pts[k][0], z1: pts[k][1], x2: pts[k + 1][0], z2: pts[k + 1][1], w: p.w, name: p.name });
    }
  }
})();

/* ================================================================ 1) 런타임 상태 */
var stats = {
  boots: 0, binds: 0, hookBuilds: 0, events: 0, ignored: 0, applies: 0, teardown: 0,
  placed: 0, sharedMarked: 0, disposed: 0, skippedShared: 0, solidsAdded: 0, solidsRemoved: 0,
  themeLoads: 0, extraLoads: 0, superseded: 0, errors: 0, blockedNoCatalog: 0,
  moodEnters: 0, moodRestores: 0, moodSkips: 0, moodToasts: 0, toneMaterials: 0
};
var current = null;               /* { theme, group, placed, solids, scene, at } */
var currentThemeId = 'plaza';
var lastReason = '';
var seq = 0;
var _bound = false;
var _booted = false;
var lowSpecOverride = null;       /* null = 자동, true/false = 강제 */
var capOverride = null;           /* null = 자동 (24 / 12) */
var sharedSet = (typeof WeakSet === 'function') ? new WeakSet() : null;
var sharedList = [];
var sourceDone = (typeof WeakSet === 'function') ? new WeakSet() : null;
var sourceList = [];

/* ================================================================ 2) 유틸 */
function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function num(v, d) { var n = +v; return isFinite(n) ? n : d; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function round2(v) { return Math.round(v * 100) / 100; }
function round3(v) { return Math.round(v * 1000) / 1000; }
function str(e) { try { return String((e && e.message) || e); } catch (e2) { return 'error'; } }
function isFieldTheme(id) { return id != null && own(THEME_SET, String(id)); }
function resultOf(ok, theme, extra) {
  var r = {
    ok: !!ok, theme: theme == null ? '' : String(theme), requested: theme == null ? '' : String(theme),
    placed: 0, cap: capFor(), lowSpec: isLowSpec(), ring: [RING.min, RING.max], reason: '',
    removed: 0, disposed: 0, skippedShared: 0, missing: [], reused: false, hidden: false
  };
  if (extra) for (var k in extra) if (own(extra, k)) r[k] = extra[k];
  return r;
}
function fail(reason, theme, extra) {
  lastReason = reason;
  return resultOf(false, theme, (function () { var o = extra || {}; o.reason = reason; return o; })());
}
function copy(o) { var r = {}; for (var k in o) if (own(o, k)) r[k] = o[k]; return r; }

/* mulberry32 — 결정적 PRNG */
function makeRng(seed) {
  var a = (seed | 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distToSegment(px, pz, x1, z1, x2, z2) {
  var dx = x2 - x1, dz = z2 - z1;
  var l2 = dx * dx + dz * dz;
  var t = l2 ? ((px - x1) * dx + (pz - z1) * dz) / l2 : 0;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t));
}

/* ================================================================ 3) 저사양 · 캡 */
function detectLowSpec() {
  try {
    var ls = root.CPL_LOWSPEC || (D && D.LOWSPEC) || null;
    if (ls) { var t = String(ls.tier || '').toLowerCase(); if (t === 'low' || t === 'ultra') return true; }
    var de = root.document && root.document.documentElement;
    if (de && typeof de.getAttribute === 'function') {
      var a = String(de.getAttribute('data-cpl-lowspec') || '').toLowerCase();
      if (a === 'low' || a === 'ultra') return true;
    }
    var W = D && D.W;
    if (W) {
      var q = String(W.quality || W.graphics || '').toLowerCase();
      if (q === 'low' || q === 'ultra') return true;
      if (num(W.particleScale, 1) <= 0.5) return true;
    }
    var mp = root.MobilePerf;
    if (mp) { var mt = String(mp.tier || mp.quality || '').toLowerCase(); if (mt === 'low' || mt === 'ultra') return true; }
  } catch (e) { /* 감지 실패 = 고사양 취급 */ }
  return false;
}
function isLowSpec() {
  if (lowSpecOverride !== null) return !!lowSpecOverride;
  return detectLowSpec();
}
function capFor(lowSpecArg) {
  if (capOverride !== null) return capOverride;
  var low = (typeof lowSpecArg === 'boolean') ? lowSpecArg : isLowSpec();
  return low ? MAX_LOW : MAX_NORMAL;
}
function setLowSpec(v) {
  if (v === null || v === undefined) lowSpecOverride = null;
  else lowSpecOverride = !!v;
  return isLowSpec();
}
function setCap(n) {
  if (n === null || n === undefined) { capOverride = null; return capFor(); }
  var c = Math.round(+n);
  if (!isFinite(c) || c < 0) c = 0;
  capOverride = Math.min(64, c);
  return capOverride;
}

/* ================================================================ 4) 장애물 · 배치 순수 모델 */
function staticObstacles() {
  var out = [];
  for (var i = 0; i < CAMP_ANCHORS.length; i++) out.push({ x: CAMP_ANCHORS[i][0], z: CAMP_ANCHORS[i][1], r: CAMP_CLEAR, kind: 'camp' });
  for (var j = 0; j < LANDMARKS.length; j++) out.push({ x: LANDMARKS[j].x, z: LANDMARKS[j].z, r: LANDMARKS[j].r, kind: LANDMARKS[j].name });
  for (var k = 0; k < WILD_PET_SPOTS.length; k++) out.push({ x: WILD_PET_SPOTS[k][0], z: WILD_PET_SPOTS[k][1], r: 2.8, kind: 'wildpet' });
  return out;
}
function dynamicObstacles() {
  var out = [];
  try {
    var f = D.W && D.W.field;
    if (!f) return out;
    var i, a;
    if (f.solids && f.solids.length) {
      for (i = 0; i < f.solids.length; i++) {
        a = f.solids[i];
        if (!a || a.v153 || !isFinite(+a.x) || !isFinite(+a.z)) continue;
        out.push({ x: +a.x, z: +a.z, r: Math.max(0.3, num(a.r, 0.5)) + 0.4, kind: 'solid' });
      }
    }
    if (f.occluders && f.occluders.length) {
      for (i = 0; i < f.occluders.length; i++) {
        a = f.occluders[i];
        if (!a || a.v153 || !isFinite(+a.x) || !isFinite(+a.z)) continue;
        out.push({ x: +a.x, z: +a.z, r: Math.max(0.4, num(a.r, 1)) + 0.3, kind: 'occ' });
      }
    }
    /* v162: 광장 오락실 부스(colR)도 근경 랜드마크가 피하도록 동적 장애물에 포함 */
    if (f.booths && f.booths.length) {
      for (i = 0; i < f.booths.length; i++) {
        a = f.booths[i];
        if (!a || !isFinite(+a.x) || !isFinite(+a.z)) continue;
        out.push({ x: +a.x, z: +a.z, r: Math.max(0.6, num(a.colR, 0.8)) + 0.4, kind: 'booth' });
      }
    }
  } catch (e) { stats.errors++; }
  return out;
}
function buildObstacles(extra) {
  var a = staticObstacles();
  var d = dynamicObstacles();
  for (var i = 0; i < d.length; i++) a.push(d[i]);
  if (extra && extra.length) for (var j = 0; j < extra.length; j++) if (extra[j]) a.push(extra[j]);
  return a;
}

function sizeOf(entry) {
  var s = entry && SIZES[entry.id];
  if (!s && entry && entry.size && entry.size.length >= 3) s = entry.size;
  return s || [1, 1, 1];
}
function footprintOf(entry) {
  var s = sizeOf(entry);
  var sc = num(entry && entry.scale, 1);
  var rad = Math.max(+s[0] || 1, +s[2] || 1) * 0.5 * sc;
  var role = entry && entry.role;
  if (role === 'road') rad = Math.max(0.8, rad * 0.85);     /* 평평한 도로 타일 — 불필요하게 넓게 잡지 않는다 */
  return round2(Math.max(0.3, rad));
}
function heightOf(entry) {
  var s = sizeOf(entry);
  return round2((+s[1] || 1) * num(entry && entry.scale, 1));
}

/* 외곽 안전 링 경계 — 중심 거리 [max(24, 20+발자국), 44] */
function ringBounds(footR) {
  var rMin = Math.max(RING.min, SAFE_R + (+footR || 0));
  var rMax = RING.max;
  if (rMin > rMax) { rMin = RING.min; }
  return [rMin, rMax];
}

/* 한 자리 검사 — { ok, reason } */
function checkSpot(x, z, footR, obstacles, placed, gap) {
  var d0 = Math.hypot(x, z);
  if (d0 < RING.min - 1e-6 || d0 > RING.max + 1e-6) return { ok: false, reason: 'ring' };
  if (d0 - footR < SAFE_R - 1e-6) return { ok: false, reason: 'safe-zone' };
  var i;
  if (obstacles) {
    for (i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (!o) continue;
      if (Math.hypot(x - o.x, z - o.z) < (+o.r || 0) + footR) return { ok: false, reason: 'obstacle' };
    }
  }
  if (SEGMENTS) {
    for (i = 0; i < SEGMENTS.length; i++) {
      var s = SEGMENTS[i];
      if (distToSegment(x, z, s.x1, s.z1, s.x2, s.z2) < s.w * 0.5 + footR + PATH_CLEAR) return { ok: false, reason: 'path' };
    }
  }
  if (placed && placed.length) {
    var g = (gap == null) ? PROP_GAP : gap;
    for (i = 0; i < placed.length; i++) {
      var p = placed[i];
      if (Math.hypot(x - p.x, z - p.z) < footR + (+p.footR || 0) + g) return { ok: false, reason: 'overlap' };
    }
  }
  return { ok: true, reason: '' };
}

function defaultTurn(role) {
  if (role === 'tree' || role === 'bush' || role === 'rock' || role === 'prop') return 'random';
  if (role === 'road' || role === 'car') return 'tangent';
  return 'face';                                     /* building · lamp · wall · street */
}
function normalizeEntry(theme, raw, k) {
  var id = String(raw[0]);
  var role = String(raw[1] || 'prop');
  var scale = num(raw[2], 1);
  var opt = raw[3] || {};
  var e = {
    index: k, id: id, role: role, scale: scale,
    pack: opt.pack || THEME_PACK[theme] || theme,
    turn: opt.turn || defaultTurn(role),
    jitter: (opt.jitter === undefined) ? (role === 'tree' || role === 'bush' || role === 'rock' || role === 'car' || role === 'prop') : !!opt.jitter,
    gap: (opt.gap !== undefined) ? +opt.gap : (role === 'road' ? 0.4 : (role === 'car' ? 0.8 : PROP_GAP)),
    y: (opt.y !== undefined) ? +opt.y : ((role === 'road' || role === 'car') ? 0.05 : 0),
    cast: opt.cast !== undefined ? !!opt.cast : !(role === 'road')
  };
  e.key = e.pack + '/' + e.id.toLowerCase();
  e.size = SIZES[e.id] || [1, 1, 1];
  return e;
}
function entryJitter(e, rng) {
  if (!e.jitter) return 1;
  return 0.92 + rng() * 0.18;
}

/* 순수 배치 — THREE 없이 좌표만 계산한다. 결정적(시드 고정). */
function planPositions(theme, opts) {
  opts = opts || {};
  var plan = PLANS[theme];
  if (!plan) return [];
  var cap = (opts.cap != null) ? Math.max(0, Math.min(64, Math.round(+opts.cap) || 0)) : capFor(opts.lowSpec);
  var obstacles = opts.obstacles || buildObstacles();
  var rng = makeRng((opts.seed != null ? +opts.seed : SEED[theme]) || 1);
  var placed = [];
  var baseAng = THEME_ANGLE[theme] || 0;
  for (var k = 0; k < plan.length && placed.length < cap; k++) {
    var e = normalizeEntry(theme, plan[k], k);
    var jit = entryJitter(e, rng);
    var sc = round3(e.scale * jit);
    var sized = { id: e.id, role: e.role, scale: sc, size: e.size };
    var footR = footprintOf(sized);
    var b = ringBounds(footR);
    var span = Math.max(0.01, b[1] - b[0]);
    var a0 = baseAng + k * GOLDEN + (rng() - 0.5) * 0.42;
    var baseR = b[0] + rng() * span;
    var hit = null, ang = 0, rr = 0;
    for (var t = 0; t < TRY_MAX; t++) {
      ang = a0 + t * 0.83;                                   /* 47.5° 씩 넓게 재탐색 */
      rr = b[0] + (((baseR - b[0]) + t * 2.93) % span);
      var x = Math.cos(ang) * rr, z = Math.sin(ang) * rr;
      if (checkSpot(x, z, footR, obstacles, placed, e.gap).ok) { hit = { x: x, z: z }; break; }
    }
    if (!hit) continue;
    var ry;
    if (e.turn === 'random') ry = rng() * TAU;
    else if (e.turn === 'tangent') ry = -ang;
    else ry = ang - Math.PI / 2;                             /* +Z 정면이 광장 중심을 향하게 */
    placed.push({
      index: k, id: e.id, pack: e.pack, key: e.key, role: e.role,
      x: round2(hit.x), z: round2(hit.z), r: round2(rr), angle: round3(ang),
      footR: footR, scale: sc, height: heightOf(sized), ry: round3(ry), y: e.y, cast: e.cast, gap: e.gap
    });
  }
  return placed;
}

/* ================================================================ 4-b) v162 근경 랜드마크 — 눈앞 10~17m 배치 (순수 · 결정적) */
function checkNearSpot(x, z, footR, obstacles, placed, gap) {
  var d0 = Math.hypot(x, z);
  if (d0 < NEAR_RING.min - 1e-6 || d0 > NEAR_RING.max + 1e-6) return { ok: false, reason: 'near-ring' };
  if (d0 - footR < PLAZA_CLEAR - 1e-6) return { ok: false, reason: 'plaza-clear' };
  var i;
  if (obstacles) {
    for (i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (!o) continue;
      if (Math.hypot(x - o.x, z - o.z) < (+o.r || 0) + footR + NEAR_CLEAR) return { ok: false, reason: 'obstacle' };
    }
  }
  if (SEGMENTS) {
    for (i = 0; i < SEGMENTS.length; i++) {
      var s = SEGMENTS[i];
      if (distToSegment(x, z, s.x1, s.z1, s.x2, s.z2) < s.w * 0.5 + footR + NEAR_PATH_CLEAR) return { ok: false, reason: 'path' };
    }
  }
  if (placed && placed.length) {
    var g = (gap == null) ? NEAR_GAP : gap;
    for (i = 0; i < placed.length; i++) {
      var p = placed[i];
      if (Math.hypot(x - p.x, z - p.z) < footR + (+p.footR || 0) + g) return { ok: false, reason: 'overlap' };
    }
  }
  return { ok: true, reason: '' };
}
function planNearPositions(theme, opts) {
  opts = opts || {};
  var plan = NEAR_PLANS[theme];
  if (!plan) return [];
  var obstacles = opts.obstacles || buildObstacles();
  var rng = makeRng(((opts.seed != null ? +opts.seed : SEED[theme]) || 1) + 700);
  var placed = [];
  for (var k = 0; k < plan.length && k < NEAR_SLOTS.length; k++) {
    var slot = NEAR_SLOTS[k];
    var e = normalizeEntry(theme, plan[k], 1000 + k);
    var sc = round3(e.scale);                          /* 근경 랜드마크는 지터 없이 계획 배율 그대로(결정적) */
    var sized = { id: e.id, role: e.role, scale: sc, size: e.size };
    var footR = footprintOf(sized);
    var chosen = null;
    for (var ai = 0; ai < slot.anchors.length; ai++) {
      var a = slot.anchors[ai];
      var ang = a[0] * DEG, rr = a[1];
      var x = Math.cos(ang) * rr, z = Math.sin(ang) * rr;
      if (checkNearSpot(x, z, footR, obstacles, placed, NEAR_GAP).ok) { chosen = { x: x, z: z, ang: ang, rr: rr }; break; }
    }
    if (!chosen) continue;
    var ry;
    if (e.turn === 'random') ry = rng() * TAU;
    else if (e.turn === 'tangent') ry = -chosen.ang;
    else ry = chosen.ang - Math.PI / 2;                /* +Z 정면이 광장 중심을 향하게 */
    placed.push({
      index: 1000 + k, id: e.id, pack: e.pack, key: e.key, role: e.role,
      x: round2(chosen.x), z: round2(chosen.z), r: round2(chosen.rr), angle: round3(chosen.ang),
      footR: footR, scale: sc, height: heightOf(sized), ry: round3(ry), y: e.y, cast: e.cast, gap: e.gap,
      near: true, slot: slot.id
    });
  }
  return placed;
}

/* ================================================================ 5) 공유 자원 표시 · 비공유 dispose */
function sharedAdd(res) {
  if (!res || (typeof res !== 'object' && typeof res !== 'function')) return false;
  try {
    if (sharedSet) { if (sharedSet.has(res)) return false; sharedSet.add(res); }
    else { if (sharedList.indexOf(res) >= 0) return false; sharedList.push(res); }
    res.userData = res.userData || {};
    res.userData._v153Shared = true;
    stats.sharedMarked++;
    return true;
  } catch (e) { return false; }
}
function isSharedRes(res) {
  if (!res || (typeof res !== 'object' && typeof res !== 'function')) return false;
  try {
    if (sharedSet && sharedSet.has(res)) return true;
    if (!sharedSet && sharedList.indexOf(res) >= 0) return true;
    if (res.userData && (res.userData._v153Shared === true || res.userData.shared === true)) return true;
  } catch (e) {}
  return false;
}
function markSharedAll(res) {
  if (!res || typeof res !== 'object') return;
  sharedAdd(res);
  try {
    var MP = root.MobilePerf;
    if (MP && typeof MP.markShared === 'function') MP.markShared(res);
  } catch (e) {}
}
function eachMaterial(m, fn) {
  if (!m) return;
  if (Array.isArray(m)) { for (var i = 0; i < m.length; i++) eachMaterial(m[i], fn); return; }
  if (typeof m === 'object') fn(m);
}
function eachTextureOf(m, fn) {
  if (!m || typeof m !== 'object') return;
  for (var k in m) {
    if (!own(m, k)) continue;
    var v;
    try { v = m[k]; } catch (e) { continue; }
    if (v && v.isTexture) fn(v);
  }
  try {
    if (m.uniforms && typeof m.uniforms === 'object') {
      for (var u in m.uniforms) {
        var uv = m.uniforms[u] && m.uniforms[u].value;
        if (uv && uv.isTexture) fn(uv);
      }
    }
  } catch (e2) {}
}
function walkTree(obj, fn) {
  if (!obj) return;
  try {
    if (typeof obj.traverse === 'function') { obj.traverse(fn); return; }
    fn(obj);
    var ch = obj.children || [];
    for (var i = 0; i < ch.length; i++) walkTree(ch[i], fn);
  } catch (e) {}
}
/* 원본 GLTF(scene)의 자원을 공유로 등록 — dispose 대상에서 제외된다 */
function registerSource(scene) {
  if (!scene) return 0;
  try {
    if (sourceDone) { if (sourceDone.has(scene)) return 0; sourceDone.add(scene); }
    else { if (sourceList.indexOf(scene) >= 0) return 0; sourceList.push(scene); }
  } catch (e) {}
  var n = 0;
  walkTree(scene, function (node) {
    if (!node) return;
    if (node.geometry) { markSharedAll(node.geometry); n++; }
    eachMaterial(node.material, function (m) {
      markSharedAll(m); n++;
      eachTextureOf(m, function (t) { markSharedAll(t); n++; });
    });
  });
  return n;
}
function disposeMaterialTextures(m, out) {
  eachTextureOf(m, function (t) {
    if (isSharedRes(t)) { out.skipped++; return; }
    try { if (typeof t.dispose === 'function') { t.dispose(); out.textures++; } } catch (e) { out.errors++; }
  });
}
/* 자체 폴백 비공유 dispose — 공유(GLTF 캐시) 자원은 절대 건드리지 않는다 */
function ownDisposeTree(group) {
  var out = { nodes: 0, geometries: 0, materials: 0, textures: 0, skipped: 0, errors: 0, via: 'own' };
  walkTree(group, function (node) {
    if (!node || typeof node !== 'object') return;
    out.nodes++;
    try {
      if (node.geometry) {
        if (isSharedRes(node.geometry)) out.skipped++;
        else if (typeof node.geometry.dispose === 'function') { node.geometry.dispose(); out.geometries++; }
      }
    } catch (e) { out.errors++; }
    eachMaterial(node.material, function (m) {
      if (isSharedRes(m)) { out.skipped++; return; }
      disposeMaterialTextures(m, out);
      try { if (typeof m.dispose === 'function') { m.dispose(); out.materials++; } } catch (e2) { out.errors++; }
    });
  });
  return out;
}
function disposeGroup(group) {
  if (!group) return { nodes: 0, geometries: 0, materials: 0, textures: 0, skipped: 0, errors: 0, via: 'none' };
  var out = null;
  var MP = root.MobilePerf;
  if (MP && typeof MP.disposeTree === 'function') {
    try {
      var r = MP.disposeTree(group, { skipShared: true });
      if (r && typeof r === 'object') {
        out = { nodes: num(r.nodes, 0), geometries: num(r.geometries, 0), materials: num(r.materials, 0), textures: num(r.textures, 0), skipped: num(r.skipped, 0), errors: num(r.errors, 0), via: 'MobilePerf' };
      }
    } catch (e) { out = null; }
  }
  if (!out) out = ownDisposeTree(group);
  stats.disposed += out.geometries + out.materials + out.textures;
  stats.skippedShared += out.skipped;
  return out;
}
/* 그룹 완전 제거: scene 에서 떼고 · 자식 0 · visible=false */
function detachGroup(group, scene) {
  try { if (group.parent && typeof group.parent.remove === 'function') group.parent.remove(group); } catch (e) {}
  try { if (group.parent && typeof scene.remove === 'function') scene.remove(group); } catch (e2) {}
  try { group.visible = false; } catch (e3) {}
  try { if (group.children && group.children.length) group.children.length = 0; } catch (e4) {}
  try { group.parent = null; } catch (e5) {}
}

/* ================================================================ 6) 테마 그룹 해제 */
function removeOwnSolids(list) {
  var n = 0;
  try {
    var f = D.W && D.W.field;
    var solids = f && f.solids;
    if (list && list.length && solids && solids.length) {
      for (var i = solids.length - 1; i >= 0; i--) {
        var s = solids[i];
        if (s && s.v153 && list.indexOf(s) >= 0) { solids.splice(i, 1); n++; }
      }
    }
  } catch (e) { stats.errors++; }
  stats.solidsRemoved += n;
  return n;
}
function teardownCurrent() {
  var info = { removed: 0, disposed: 0, skipped: 0, via: '', solidsRemoved: 0, geometries: 0, materials: 0, textures: 0 };
  if (!current) return info;
  var cur = current;
  current = null;
  currentThemeId = 'plaza';
  info.solidsRemoved = removeOwnSolids(cur.solids);
  var res = disposeGroup(cur.group);
  detachGroup(cur.group, cur.scene);
  info.disposed = res.geometries + res.materials + res.textures;
  info.skipped = res.skipped;
  info.geometries = res.geometries; info.materials = res.materials; info.textures = res.textures;
  info.via = res.via;
  info.removed = 1;
  stats.teardown++;
  return info;
}
/* scene 에 남은 우리 테마 그룹 흔적 청소(방어적) */
function sweepOrphans(scene) {
  var n = 0;
  try {
    if (!scene || !scene.children) return 0;
    for (var i = scene.children.length - 1; i >= 0; i--) {
      var c = scene.children[i];
      if (c && c.userData && c.userData.v153 && c.userData.kind === GROUP_KIND) {
        disposeGroup(c); detachGroup(c, scene); n++;
      }
    }
  } catch (e) {}
  return n;
}

/* ================================================================ 7) 씬 · 클론 */
function resolveScene(opts) {
  try {
    if (opts && opts.scene) return opts.scene;
    var f = D.W && D.W.field;
    return (f && f.scene) || null;
  } catch (e) { return null; }
}
function cloneModel(gltf) {
  try {
    if (!gltf) return null;
    var src = gltf.scene || gltf;
    if (!src || typeof src.clone !== 'function') return null;
    registerSource(src);
    var c = src.clone(true);
    if (!c) return null;
    return c;
  } catch (e) { stats.errors++; return null; }
}

/* ================================================================ 8) 적용 */
function collectExtras(theme, map) {
  var plan = PLANS[theme] || [], keys = [], seen = {};
  for (var i = 0; i < plan.length; i++) {
    var e = normalizeEntry(theme, plan[i], i);
    if (e.pack === THEME_PACK[theme]) continue;
    if (map[e.key] || seen[e.key]) continue;
    seen[e.key] = 1; keys.push(e.key);
  }
  return keys;
}
function buildModelMap(theme, res) {
  var map = {};
  var list = (res && res.models) || [];
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (!m || !m.id) continue;
    var pack = m.pack || THEME_PACK[theme];
    var key = pack + '/' + String(m.id).toLowerCase();
    if (!map[key] && m.gltf) map[key] = m;
  }
  return map;
}
function registerSolids(placed) {
  var added = [];
  try {
    var f = D.W && D.W.field;
    var solids = f && f.solids;
    if (!solids || !solids.length && !Array.isArray(solids)) return added;
    for (var i = 0; i < placed.length; i++) {
      var p = placed[i];
      if (p.role === 'road') continue;
      var sr = Math.max(0.32, round2(p.footR * 0.72));
      if (p.role === 'car') sr = Math.max(0.9, round2(p.footR * 0.8));
      if (p.role === 'lamp' || p.role === 'street') sr = Math.max(0.3, sr);
      var s = { x: p.x, z: p.z, r: sr, kind: 'theme-' + p.role, v153: true };
      solids.push(s); added.push(s);
    }
    stats.solidsAdded += added.length;
  } catch (e) { stats.errors++; }
  return added;
}

/* v162: 테마 소품 재질 1회 톤 정렬 — 원본 GLTF 재질 공유를 그대로 두고 값만 본게임 필드 기준으로 맞춘다.
   fake THREE 등 값이 없는 재질은 조용히 건너뛴다(예외 0). */
function tuneThemeMaterial(mat) {
  var n = 0;
  if (!mat) return 0;
  var list = (mat.length != null && typeof mat !== 'string') ? mat : [mat];
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (!m || typeof m !== 'object') continue;
    var ud = m.userData || (m.userData = {});
    if (ud._v162Tone === true) continue;
    try {
      if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
        if (m.envMapIntensity == null || typeof m.envMapIntensity === 'number') { m.envMapIntensity = TONE.envMapIntensity; n++; }
        if (typeof m.roughness === 'number' && isFinite(m.roughness)) { m.roughness = Math.max(TONE.roughnessMin, Math.min(TONE.roughnessMax, m.roughness)); n++; }
        if (typeof m.metalness === 'number' && isFinite(m.metalness)) { m.metalness = Math.min(m.metalness, TONE.metalness); n++; }
      }
    } catch (e) { /* 값이 막힌 재질은 그대로 */ }
    ud._v162Tone = true;
    if (n) { stats.toneMaterials++; try { m.needsUpdate = true; } catch (e2) {} }
  }
  return n;
}
function finalizeApply(theme, opts, mySeq, td, map, sceneFallback) {
  if (mySeq !== seq) { stats.superseded++; return fail('superseded', theme, { removed: td.removed, disposed: td.disposed, skippedShared: td.skipped }); }
  var THREE = root.THREE;
  var scene = resolveScene(opts) || sceneFallback;
  if (!scene) return fail('no-scene', theme, { removed: td.removed, disposed: td.disposed, skippedShared: td.skipped });
  var cap = capFor(opts.lowSpec);
  var obstacles = (opts && opts.obstacles) ? opts.obstacles : buildObstacles();
  /* v162: 근경 랜드마크(10~17m · 5종) 먼저 + 외곽 테마 소품(24~44m · cap 24/12) */
  var near = planNearPositions(theme, { obstacles: obstacles, seed: opts.seed });
  var outer = planPositions(theme, { cap: cap, obstacles: obstacles, lowSpec: opts.lowSpec, seed: opts.seed });
  var planned = near.concat(outer);
  var group;
  try { group = new THREE.Group(); } catch (e) { return fail('no-three-group', theme); }
  try {
    group.name = 'v153-kaykit-worlds-' + theme;
    group.userData = { v153: true, kind: GROUP_KIND, theme: theme, count: 0, ring: [RING.min, RING.max], lowSpec: isLowSpec(), cap: cap };
  } catch (e2) {}
  var placed = [], missing = [], i;
  for (i = 0; i < planned.length; i++) {
    var p = planned[i];
    var m = map[p.key];
    if (!m || !m.gltf) { missing.push(p.id); continue; }
    var clone = cloneModel(m.gltf);
    if (!clone) { missing.push(p.id); continue; }
    try {
      var holder = new THREE.Group();
      holder.name = 'v153-' + theme + '-' + p.id;
      if (holder.position && typeof holder.position.set === 'function') holder.position.set(p.x, p.y, p.z);
      if (holder.rotation) holder.rotation.y = p.ry;
      if (holder.scale && typeof holder.scale.setScalar === 'function') holder.scale.setScalar(p.scale);
      holder.userData = { v153: true, kind: 'theme-prop', theme: theme, modelId: p.id, role: p.role, footR: p.footR };
      holder.add(clone);
      walkTree(clone, function (n) {
        if (!n || !(n.isMesh || n.isSkinnedMesh)) return;
        try { n.castShadow = !!p.cast; n.receiveShadow = true; } catch (e3) {}
        try { tuneThemeMaterial(n.material); } catch (e5) {}
      });
      group.add(holder);
      placed.push(p);
    } catch (e4) { stats.errors++; missing.push(p.id); }
  }
  if (!placed.length) {
    disposeGroup(group); detachGroup(group, scene);
    return fail('no-clone', theme, { removed: td.removed, disposed: td.disposed, skippedShared: td.skipped, missing: missing });
  }
  try { group.userData.count = placed.length; } catch (e5) {}
  try { scene.add(group); } catch (e6) { disposeGroup(group); return fail('scene-add-failed', theme, {}); }
  var solids = registerSolids(placed);
  current = { theme: theme, group: group, placed: placed, solids: solids, scene: scene, at: Date.now() };
  currentThemeId = theme;
  stats.applies++;
  stats.placed += placed.length;
  try {
    var MP = root.MobilePerf;
    if (MP && typeof MP.requestShadowUpdate === 'function') MP.requestShadowUpdate();
  } catch (e7) {}
  lastReason = '';
  var roles = {};
  for (i = 0; i < placed.length; i++) roles[placed[i].role] = (roles[placed[i].role] || 0) + 1;
  var nearPlaced = 0;
  for (i = 0; i < placed.length; i++) if (placed[i].near) nearPlaced++;
  return resultOf(true, theme, {
    reason: '', placed: placed.length, cap: cap, roles: roles, missing: missing,
    nearPlaced: nearPlaced, nearCap: near.length, outerPlaced: placed.length - nearPlaced,
    removed: td.removed, disposed: td.disposed, skippedShared: td.skipped,
    positions: placed.map(function (q) { return { id: q.id, x: q.x, z: q.z, r: q.r, role: q.role, near: !!q.near, nearSlot: q.slot || '' }; }),
    source: (opts && opts.source) || 'api', at: current.at
  });
}

function applyPlaza(opts) {
  seq++;                                              /* 진행 중 로드 무효화 */
  var td = teardownCurrent();
  var scene = resolveScene(opts);
  var swept = sweepOrphans(scene);
  currentThemeId = 'plaza';
  stats.applies++;
  lastReason = '';
  return resultOf(true, 'plaza', {
    placed: 0, hidden: true, removed: td.removed + swept, disposed: td.disposed, skippedShared: td.skipped,
    source: (opts && opts.source) || 'api', roles: {}, missing: [], positions: []
  });
}

function applyThemeCore(themeId, opts) {
  opts = opts || {};
  try {
    var theme = (themeId == null) ? '' : String(themeId);
    if (!isFieldTheme(theme)) {
      stats.ignored++;
      return Promise.resolve(fail('unknown-theme', theme));
    }
    if (theme === 'plaza') return Promise.resolve(applyPlaza(opts));
    /* 같은 테마 재요청 — 같은 scene 에 이미 떠 있으면 재사용 */
    if (!opts.force && current && current.theme === theme && current.group && current.group.parent &&
        current.scene === resolveScene(opts)) {
      var reuse = resultOf(true, theme, {
        placed: current.placed.length, reused: true, source: opts.source || 'api',
        positions: current.placed.map(function (q) { return { id: q.id, x: q.x, z: q.z, r: q.r, role: q.role }; })
      });
      return Promise.resolve(reuse);
    }
    var mySeq = ++seq;
    var td = teardownCurrent();
    var tdInfo = { removed: td.removed, disposed: td.disposed, skipped: td.skipped, skippedShared: td.skipped };

    var KC = root.KayKitCatalog;
    if (!KC) { stats.blockedNoCatalog++; return Promise.resolve(fail('no-kaykit-catalog', theme, tdInfo)); }
    var THREE = root.THREE;
    if (!THREE || typeof THREE.GLTFLoader !== 'function') return Promise.resolve(fail('no-gltf-loader', theme, tdInfo));
    var scene0 = resolveScene(opts);
    if (!scene0) return Promise.resolve(fail('no-scene', theme, tdInfo));
    if (typeof THREE.Group !== 'function') return Promise.resolve(fail('no-three-group', theme, tdInfo));

    stats.themeLoads++;
    var chain = Promise.resolve();
    if (typeof KC.isReady === 'function' && !KC.isReady()) {
      if (typeof KC.loadCatalog !== 'function') return Promise.resolve(fail('catalog-not-ready', theme, tdInfo));
      chain = chain.then(function () { return KC.loadCatalog(); }).then(null, function (err) {
        var e = new Error('catalog-load-failed: ' + str(err)); e.v153Reason = 'catalog-load-failed'; throw e;
      }).then(function () {
        if (typeof KC.isReady === 'function' && !KC.isReady()) { var e2 = new Error('catalog-not-ready'); e2.v153Reason = 'catalog-not-ready'; throw e2; }
      });
    }
    return chain.then(function () {
      if (typeof KC.loadTheme !== 'function') { var e3 = new Error('no-loadTheme'); e3.v153Reason = 'no-load-theme'; throw e3; }
      return KC.loadTheme(theme);
    }).then(function (res) {
      if (mySeq !== seq) { stats.superseded++; return fail('superseded', theme, tdInfo); }
      if (!res || !res.models || !res.models.length) return fail('no-models', theme, tdInfo);
      var map = buildModelMap(theme, res);
      var extras = collectExtras(theme, map);
      if (!extras.length) return finalizeApply(theme, opts, mySeq, td, map, scene0);
      return Promise.all(extras.map(function (key) {
        var slash = key.indexOf('/');
        var pack = key.slice(0, slash), id = key.slice(slash + 1);
        if (typeof KC.loadModel !== 'function') return null;
        stats.extraLoads++;
        return Promise.resolve().then(function () { return KC.loadModel(pack, id); }).then(function (gltf) {
          if (gltf) map[key] = { id: id, pack: pack, gltf: gltf, key: key, size: SIZES[id] || null };
        }, function () { /* 보조 모델 실패는 조용히 건너뛴다 */ });
      })).then(function () {
        return finalizeApply(theme, opts, mySeq, td, map, scene0);
      });
    }).then(null, function (err) {
      if (mySeq !== seq) { stats.superseded++; return fail('superseded', theme, tdInfo); }
      stats.errors++;
      var reason = (err && err.v153Reason) ? err.v153Reason : 'theme-load-failed';
      var f = fail(reason, theme, tdInfo);
      f.error = str(err);
      return f;
    });
  } catch (e) {
    stats.errors++;
    return Promise.resolve(fail('exception', themeId, { error: str(e) }));
  }
}

/* ================================================================ 8.5) v158 테마 무드 — 하늘·조명·안개 틴트 + plaza 스냅샷 원복 + 도착 토스트 */
var MOOD_KEYS = ['fogR', 'fogG', 'fogB', 'fogNear', 'fogFar', 'hemiR', 'hemiG', 'hemiB', 'hemiGr', 'hemiGg', 'hemiGb', 'hemiI', 'sunR', 'sunG', 'sunB', 'sunI'];
var mood = {
  theme: 'plaza', active: false, prog: 1, from: null,
  snapshot: null, refs: null, lastBase: null, lastOut: null, hookW: null,
  transitions: 0, restores: 0, frames: 0, skips: 0, toasts: 0, errors: 0
};

function moodColorRGB(c, r, g, b) {
  try { if (c && typeof c.setRGB === 'function') { c.setRGB(r, g, b); return; } } catch (e) {}
  try { if (c) { c.r = r; c.g = g; c.b = b; } } catch (e2) {}
}
function readMoodValues(L) {
  return {
    fogR: +L.fog.color.r, fogG: +L.fog.color.g, fogB: +L.fog.color.b,
    fogNear: +L.fog.near, fogFar: +L.fog.far,
    hemiR: +L.hemi.color.r, hemiG: +L.hemi.color.g, hemiB: +L.hemi.color.b,
    hemiGr: +L.hemi.groundColor.r, hemiGg: +L.hemi.groundColor.g, hemiGb: +L.hemi.groundColor.b,
    hemiI: +L.hemi.intensity,
    sunR: +L.sun.color.r, sunG: +L.sun.color.g, sunB: +L.sun.color.b,
    sunI: +L.sun.intensity
  };
}
function writeMoodValues(L, v) {
  moodColorRGB(L.fog.color, v.fogR, v.fogG, v.fogB);
  try { L.fog.near = v.fogNear; L.fog.far = v.fogFar; } catch (e) {}
  moodColorRGB(L.hemi.color, v.hemiR, v.hemiG, v.hemiB);
  moodColorRGB(L.hemi.groundColor, v.hemiGr, v.hemiGg, v.hemiGb);
  try { L.hemi.intensity = v.hemiI; } catch (e2) {}
  moodColorRGB(L.sun.color, v.sunR, v.sunG, v.sunB);
  try { L.sun.intensity = v.sunI; } catch (e3) {}
}
/* D.W.field 의 현재 씬·안개·라이트 — 하나라도 없으면 null (조용히 스킵) */
function fieldLights() {
  try {
    var f = D.W && D.W.field;
    if (!f || !f.scene) return null;
    var fog = f.scene.fog, hemi = f.hemi, sun = f.sun;
    if (!fog || !fog.color || !hemi || !hemi.color || !hemi.groundColor || !sun || !sun.color) return null;
    if (!isFinite(+fog.near) || !isFinite(+fog.far) || !isFinite(+hemi.intensity) || !isFinite(+sun.intensity)) return null;
    var cols = [fog.color, hemi.color, hemi.groundColor, sun.color];
    for (var i = 0; i < cols.length; i++) {
      if (!isFinite(+cols[i].r) || !isFinite(+cols[i].g) || !isFinite(+cols[i].b)) return null;
    }
    return { scene: f.scene, fog: fog, hemi: hemi, sun: sun };
  } catch (e) { return null; }
}
function sameMoodRefs(L) {
  return !!(mood.refs && L && mood.refs.scene === L.scene && mood.refs.fog === L.fog && mood.refs.hemi === L.hemi && mood.refs.sun === L.sun);
}
function captureMoodSnapshot(L) {
  return { scene: L.scene, fog: L.fog, hemi: L.hemi, sun: L.sun, values: readMoodValues(L) };
}
/* 기준값 읽기 — updateField 가 새로 써 주지 않았으면(직전에 우리가 쓴 값 그대로면) 저장해 둔 기준값을 쓴다(틴트 중첩 0) */
function readMoodBase(L) {
  var cur = readMoodValues(L);
  if (!mood.lastOut || !mood.lastBase || !sameMoodRefs(L)) return cur;
  var out = {};
  for (var i = 0; i < MOOD_KEYS.length; i++) {
    var k = MOOD_KEYS[i];
    out[k] = (Math.abs(cur[k] - mood.lastOut[k]) < 1e-9) ? mood.lastBase[k] : cur[k];
  }
  return out;
}
function moodClampColor(v) { return v < 0 ? 0 : (v > 2 ? 2 : v); }
function moodTargetValues(theme, base) {
  var m = own(MOODS, theme) ? MOODS[theme] : null;
  if (!m) return null;
  var t = {
    fogR: moodClampColor(base.fogR * m.fog[0]), fogG: moodClampColor(base.fogG * m.fog[1]), fogB: moodClampColor(base.fogB * m.fog[2]),
    fogNear: Math.max(1, base.fogNear * m.fogNear), fogFar: Math.max(2, base.fogFar * m.fogFar),
    hemiR: moodClampColor(base.hemiR * m.hemiSky[0]), hemiG: moodClampColor(base.hemiG * m.hemiSky[1]), hemiB: moodClampColor(base.hemiB * m.hemiSky[2]),
    hemiGr: moodClampColor(base.hemiGr * m.hemiGround[0]), hemiGg: moodClampColor(base.hemiGg * m.hemiGround[1]), hemiGb: moodClampColor(base.hemiGb * m.hemiGround[2]),
    hemiI: base.hemiI * m.hemiI,
    sunR: moodClampColor(base.sunR * m.sun[0]), sunG: moodClampColor(base.sunG * m.sun[1]), sunB: moodClampColor(base.sunB * m.sun[2]),
    sunI: base.sunI * m.sunI
  };
  if (t.fogFar <= t.fogNear) t.fogFar = t.fogNear + 1;
  return t;
}
/* D.W.updateField 를 1회 래핑 — 하루 시간대(TOD) 계산 뒤에 테마 무드를 덧입힌다 */
var _moodHookDone = false;   /* v171(44593): 테마 전환 · 재호출 때도 이중 래핑 0 (모듈 스코프 1회) */
function ensureMoodHook() {
  try {
    var W = D.W;
    if (_moodHookDone) { if (W && W.updateField && W.updateField.__v153kwMoodHooked) { mood.hookW = W; return true; } return false; }
    if (!W || typeof W.updateField !== 'function') return false;
    if (W.updateField.__v153kwMoodHooked) { mood.hookW = W; _moodHookDone = true; return true; }
    var orig = W.updateField;
    var wrapped = function (dt) {
      var r = orig.apply(this, arguments);
      try { tickMood(typeof dt === 'number' && isFinite(dt) ? dt : 0); } catch (e) { mood.errors++; }
      return r;
    };
    wrapped.__v153kwMoodHooked = true;
    wrapped.__v153kwMoodOrig = orig;
    W.updateField = wrapped;
    mood.hookW = W; _moodHookDone = true;
    return true;
  } catch (e2) { mood.errors++; return false; }
}
function moodHooked() {
  try { return !!(D.W && D.W.updateField && D.W.updateField.__v153kwMoodHooked === true); } catch (e) { return false; }
}
/* 프레임 보간 — prog 0→1 을 0.45초에 걸쳐 lerp, prog 1 이후엔 매 프레임 목표 틴트 유지 */
function tickMood(dt) {
  if (!mood.active) return false;
  var L = fieldLights();
  if (!L) return false;
  if (!sameMoodRefs(L)) {
    /* 씬/라이트가 새로 만들어졌으면(새로고침 복원 등) 새 기준선으로 다시 스냅샷 */
    mood.snapshot = captureMoodSnapshot(L);
    mood.refs = { scene: L.scene, fog: L.fog, hemi: L.hemi, sun: L.sun };
    mood.lastBase = null; mood.lastOut = null;
    mood.from = readMoodValues(L);
    mood.prog = 0;
  }
  var base = readMoodBase(L);
  var target = moodTargetValues(mood.theme, base);
  if (!target) return false;
  if (mood.prog < 1) {
    var step = (dt > 0 ? dt : 0) / MOOD_DUR;
    mood.prog = Math.min(1, mood.prog + step);
  }
  var a = clamp(mood.prog, 0, 1);
  var out = {}, i, k;
  if (a >= 1 || !mood.from) {
    for (i = 0; i < MOOD_KEYS.length; i++) { k = MOOD_KEYS[i]; out[k] = target[k]; }
  } else {
    for (i = 0; i < MOOD_KEYS.length; i++) { k = MOOD_KEYS[i]; out[k] = mood.from[k] + (target[k] - mood.from[k]) * a; }
  }
  writeMoodValues(L, out);
  mood.lastBase = base; mood.lastOut = out;
  mood.frames++;
  return true;
}
function moodToastText(theme) {
  var m = own(MOODS, theme) ? MOODS[theme] : null;
  return (m && m.toast) || '';
}
function shouldToastMood(theme, opts) {
  if (!theme || theme === 'plaza' || !moodToastText(theme)) return false;
  if (opts && (opts.silent === true || opts.toast === false)) return false;
  var src = String((opts && opts.source) || '');
  if (src === 'boot' || src === 'scene-rebuild') return false;
  return true;
}
function showMoodToast(theme) {
  var text = moodToastText(theme);
  if (!text) return false;
  try {
    var UI = D.UI;
    if (UI && typeof UI.toast === 'function') {
      UI.toast(text, 'good');
      mood.toasts++; stats.moodToasts++;
      return true;
    }
  } catch (e) { mood.errors++; }
  return false;
}
/* 테마 진입 — plaza 기준값 스냅샷 후 0.45초 보간 시작 (+ 도착 토스트 1줄) */
function startMood(theme, opts) {
  opts = opts || {};
  if (!theme || theme === 'plaza' || !own(MOODS, theme)) {
    if (theme === 'plaza') stopMood();
    return { ok: false, theme: theme || '', reason: 'no-mood' };
  }
  ensureMoodHook();
  var toasted = false;
  if (shouldToastMood(theme, opts)) toasted = showMoodToast(theme);
  var L = fieldLights();
  if (!L) {
    mood.skips++; stats.moodSkips++;
    return { ok: false, theme: theme, reason: 'no-lights', toast: toasted };
  }
  if (!sameMoodRefs(L)) {
    mood.snapshot = captureMoodSnapshot(L);        /* plaza 기본 외형·조명·안개 값 100% 스냅샷 */
    mood.refs = { scene: L.scene, fog: L.fog, hemi: L.hemi, sun: L.sun };
    mood.lastBase = null; mood.lastOut = null;
  } else if (!mood.snapshot) {
    mood.snapshot = captureMoodSnapshot(L);
  }
  mood.from = readMoodValues(L);
  mood.theme = theme;
  mood.active = true;
  mood.prog = 0;
  mood.transitions++;
  stats.moodEnters++;
  var hooked = moodHooked();
  if (!hooked) tickMood(MOOD_DUR);               /* updateField 훅이 없으면 즉시 적용 */
  return { ok: true, theme: theme, toast: toasted, hooked: hooked, prog: mood.prog };
}
/* plaza 복귀 — 스냅샷 값 그대로 정확히 원복하고 무드 해제 */
function stopMood() {
  var restored = false;
  if (mood.active || mood.snapshot) {
    try {
      var L = fieldLights();
      if (L && mood.snapshot && sameMoodRefs(L)) {
        writeMoodValues(L, mood.snapshot.values);
        restored = true; mood.restores++; stats.moodRestores++;
      }
    } catch (e) { mood.errors++; }
  }
  mood.theme = 'plaza'; mood.active = false; mood.prog = 1; mood.from = null;
  mood.snapshot = null; mood.refs = null; mood.lastBase = null; mood.lastOut = null;
  return { ok: true, theme: 'plaza', restored: restored };
}
function moodInfo() {
  return {
    theme: mood.theme, active: mood.active, prog: round3(mood.prog), dur: MOOD_DUR,
    hasSnapshot: !!mood.snapshot, hasLights: !!fieldLights(), hooked: moodHooked(),
    transitions: mood.transitions, restores: mood.restores, frames: mood.frames, skips: mood.skips, toasts: mood.toasts, errors: mood.errors,
    snapshot: mood.snapshot ? copy(mood.snapshot.values) : null
  };
}
/* applyTheme 공개 래퍼 — 성공 시 무드 진입, plaza/실패(그룹 없음) 시 정확 원복 */
function applyTheme(themeId, opts) {
  var p;
  try { p = applyThemeCore(themeId, opts); } catch (e) { p = Promise.resolve(fail('exception', themeId, { error: str(e) })); }
  return Promise.resolve(p).then(function (r) {
    try {
      if (r && r.ok) {
        if (r.theme && r.theme !== 'plaza') {
          if (r.reused) ensureMoodHook();
          else startMood(r.theme, opts || {});
        } else if (r.theme === 'plaza') {
          stopMood();
        }
      } else if (!current && (!mood.active || mood.theme !== 'plaza')) {
        stopMood();
      }
    } catch (e2) { mood.errors++; }
    return r;
  });
}

function applyFromEvent(detail) {
  stats.events++;
  var d = detail || {};
  var id = null;
  if (d.world != null && isFieldTheme(d.world)) id = String(d.world);
  else if (d.id != null && isFieldTheme(d.id)) id = String(d.id);
  else { stats.ignored++; return Promise.resolve({ ok: false, reason: 'not-field-world', ignored: true, world: d.world != null ? d.world : (d.id != null ? d.id : null) }); }
  return applyTheme(id, { source: 'cpl:world' });
}

function gameTheme() {
  try {
    var WH = root.WorldHub || D.WorldHub;
    if (WH && typeof WH.getTheme === 'function') {
      var t = WH.getTheme();
      if (isFieldTheme(t)) return String(t);
    }
    var g = D.game;
    var s = g && g.worldHub;
    if (s && isFieldTheme(s.theme)) return String(s.theme);
  } catch (e) {}
  return 'plaza';
}
function syncFromGame(opts) {
  var o = { source: 'sync' };
  if (opts) for (var k in opts) if (own(opts, k)) o[k] = opts[k];
  return applyTheme(gameTheme(), o);
}

/* ================================================================ 9) 이벤트 · 훅 · 부팅 */
function bindEvents() {
  if (_bound) return true;
  if (typeof root.addEventListener !== 'function') return false;
  try {
    root.addEventListener('cpl:world', function (ev) {
      try {
        var p = applyFromEvent(ev && ev.detail);
        if (p && typeof p.then === 'function') p.then(null, function () { stats.errors++; });
      } catch (e) { stats.errors++; }
    });
    _bound = true; stats.binds++;
    return true;
  } catch (e2) { stats.errors++; return false; }
}
function hookFieldBuild() {
  try {
    var W = D.W;
    if (!W || typeof W.buildFieldScene !== 'function') return false;
    if (W.buildFieldScene.__v153kwHooked) return true;
    var orig = W.buildFieldScene;
    var wrapped = function () {
      var r = orig.apply(this, arguments);
      try {
        ensureMoodHook();
        var scNow = resolveScene();
        /* v155: 새로고침 복원 — 부팅 시 첫 buildFieldScene 은 D.load 이후라 저장 테마(worldHub.theme)가 gameTheme() 에 있다.
           currentThemeId 는 아직 'plaza' 이므로 비어 있으면 gameTheme() 에서 이어받아 3D 테마 월드를 되살린다. */
        var t = currentThemeId;
        if (!t || t === 'plaza') t = gameTheme();
        if (t && t !== 'plaza' && (!current || (scNow && current.scene !== scNow))) {
          applyTheme(t, { force: true, source: 'scene-rebuild' });
        }
      } catch (e) { stats.errors++; }
      return r;
    };
    wrapped.__v153kwHooked = true;
    wrapped.__v153kwOrig = orig;
    W.buildFieldScene = wrapped;
    try { ensureMoodHook(); } catch (e3) {}
    stats.hookBuilds++;
    return true;
  } catch (e2) { stats.errors++; return false; }
}
function boot() {
  bindEvents();
  hookFieldBuild();
  try {
    var t = gameTheme();
    if (t && t !== 'plaza' && !current) {
      var p = applyTheme(t, { source: 'boot', silent: true });
      if (p && typeof p.then === 'function') p.then(null, function () { stats.errors++; });
    }
  } catch (e) { stats.errors++; }
  if (!_booted) { _booted = true; stats.boots++; }
  return true;
}

/* ================================================================ 10) 조회 */
function currentTheme() { return currentThemeId; }
function getGroup() { return current ? current.group : null; }
function placedList() { return current ? current.placed.slice() : []; }
function disposeCurrent() { seq++; var td = teardownCurrent(); stopMood(); return td; }
function inspect() {
  var g = current && current.group;
  var meshes = 0, lines = 0, sprites = 0, points = 0, rings = 0, geoms = 0, mats = 0, unshared = 0;
  if (g) {
    walkTree(g, function (n) {
      if (!n) return;
      if (n.isMesh || n.isSkinnedMesh) meshes++;
      if (n.isLine || n.isLineSegments || /^Line/.test(String(n.type || ''))) lines++;
      if (n.isSprite) sprites++;
      if (n.isPoints) points++;
      if (n.geometry) {
        geoms++;
        var tn = String((n.geometry && (n.geometry.type || n.geometry.name)) || '');
        if (/ring|circle/i.test(tn)) rings++;
        if (!isSharedRes(n.geometry)) unshared++;
      }
      eachMaterial(n.material, function (m) { mats++; if (!isSharedRes(m)) unshared++; });
    });
  }
  return {
    version: VERSION, name: NAME, theme: currentThemeId, hasGroup: !!g, groupParented: !!(g && g.parent),
    placed: current ? current.placed.length : 0, cap: capFor(), lowSpec: isLowSpec(),
    meshes: meshes, lines: lines, sprites: sprites, points: points, rings: rings, geometries: geoms, materials: mats, unshared: unshared,
    solids: current ? current.solids.length : 0, lastReason: lastReason, mood: moodInfo(), stats: copy(stats)
  };
}

/* ================================================================ 11) 공개 API */
var API = {
  version: VERSION, name: NAME,
  MAX_NORMAL: MAX_NORMAL, MAX_LOW: MAX_LOW, RING: RING, SAFE_R: SAFE_R, PROP_GAP: PROP_GAP,
  CAMP_CLEAR: CAMP_CLEAR, PATH_CLEAR: PATH_CLEAR, TRY_MAX: TRY_MAX,
  FIELD_THEMES: FIELD_THEMES.slice(), THEME_PACK: copy(THEME_PACK), THEME_LABEL: copy(THEME_LABEL),
  CAMP_ANCHORS: CAMP_ANCHORS, LANDMARKS: LANDMARKS, WILD_PET_SPOTS: WILD_PET_SPOTS, PATH_DEFS: PATH_DEFS, SEGMENTS: SEGMENTS,
  SIZES: SIZES, PLANS: PLANS,
  NEAR_RING: NEAR_RING, NEAR_CLEAR: NEAR_CLEAR, NEAR_GAP: NEAR_GAP, NEAR_PATH_CLEAR: NEAR_PATH_CLEAR, PLAZA_CLEAR: PLAZA_CLEAR,
  NEAR_SLOTS: NEAR_SLOTS, NEAR_PLANS: NEAR_PLANS, checkNearSpot: checkNearSpot, planNearPositions: planNearPositions,
  MOOD_DUR: MOOD_DUR, MOODS: MOODS,
  TONE: TONE, tuneThemeMaterial: tuneThemeMaterial,
  moodInfo: moodInfo, startMood: startMood, stopMood: stopMood, ensureMoodHook: ensureMoodHook,
  stats: stats,
  makeRng: makeRng, distToSegment: distToSegment, staticObstacles: staticObstacles, dynamicObstacles: dynamicObstacles,
  buildObstacles: buildObstacles, sizeOf: sizeOf, footprintOf: footprintOf, heightOf: heightOf, ringBounds: ringBounds,
  checkSpot: checkSpot, planPositions: planPositions, normalizeEntry: normalizeEntry,
  isLowSpec: isLowSpec, capFor: capFor, setLowSpec: setLowSpec, setCap: setCap,
  isSharedRes: isSharedRes, disposeGroup: disposeGroup, ownDisposeTree: ownDisposeTree,
  applyTheme: applyTheme, applyFromEvent: applyFromEvent, syncFromGame: syncFromGame,
  currentTheme: currentTheme, getGroup: getGroup, placedList: placedList, disposeCurrent: disposeCurrent, inspect: inspect,
  bindEvents: bindEvents, hookFieldBuild: hookFieldBuild, boot: boot
};
root.KayKitWorlds = API;
D.KayKitWorlds = API;
D.V153KayKitWorlds = API;

/* ---- 자동 부팅 (브라우저 문서가 있을 때만) ---- */
try {
  var doc0 = root.document;
  if (doc0) {
    if (doc0.readyState === 'loading' && typeof doc0.addEventListener === 'function') doc0.addEventListener('DOMContentLoaded', function () { boot(); });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [6/7] petland-v153-wardrobe.js ─── */
/* 🧥 큐브 펫 랜드 v153 병렬 9 — KayKit Adventurers 모험가 꾸미기 옷장 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   사용자 비전 #67390: "혹시 캐릭터 더 꾸기 좋은 3d 캐릭터 풍경 있나? 로블록스 처럼?"
   사용자 지시 #67422: "다 활용할 방법도 생각하도"
   데이터: KayKit Character Pack: Adventurers (CC0 1.0) — 무기 12 · 방패 9 · 액세서리 6 = 27종
     · window.KayKitCatalog 가 있으면 adventurers 팩(listModels('adventurers', {category}))을 실제로 읽어
       id·file·path·tags 를 보강하고, 없거나 미로드/예외여도 아래 정적 목록(27종)으로 100% 폴백한다.
     · 이 모듈은 에셋을 복제하지 않는다 — 표시용 메타(이름·이모지)만 두고 file/path 는 카탈로그에서 읽는다.

   ■ 1) 3슬롯 장착 — window.Wardrobe   [v162 직업 전용 + 실제 보유 필터]
        무기(weapon 12) · 방패(shield 9) · 액세서리(accessory 6) + 「장착 해제」 버튼
        · 현재 직업(D.game.hero.cls)이 쓸 수 있고 보유한 아이템만 '사용 가능' 구역에 먼저 ·
          타 직업/미보유 아이템은 '잠금' 구역에 자물쇠 SVG + 짧은 안내(다른 직업 전용 / 아직 미보유)로 표시
        · 잠긴 아이템은 equip() 이 { ok:false, reason:'locked', lock:'class'|'owned' } 로 거부(저장/이벤트 0)
        · CLASS_ITEMS(직업별 사용 가능 무기/방패) · ownedIds()/setOwned() 로 보유 목록 오버라이드(기본 = 직업 전용 세트)
        · 아이콘 27종+탭 3종 — 48×48 정사각 viewBox + preserveAspectRatio="xMidYMid meet" + 1.4 선 폭(찌그러짐 0)
        · 선택 즉시 D.game.wardrobe = { weapon, shield, accessory } 에 저장 (SAVE_KEY/SAVE_VERSION 불변)
        · window 로 'cpl:wardrobe' CustomEvent 발송 (detail: action·slot·id·item·prev·equipped·at·source)
        · SfxJuice.uiTab(탭 전환) / SfxJuice.upgrade(장착) / SfxJuice.uiClick(해제) 안전 호출 — 없거나 던져도 예외 0
        · 모든 선택·해제·탭 전환·열기/닫기에서 stats 로 추적

   ■ 2) 옷장 미니 모달 — open() / close() / toggle()
        · #v153WardrobeModal.v9-modal (기존 .v9-modal.open → worldBlocked() 가 뒤쪽 3D rAF 를 자동 스킵)
        · 100% 불투명 웜크림(#FFF9EF) / 딥틸(#0F766E) 카드 · 상단 고정(sticky) 헤더 + ✕ 인라인 SVG 닫기
        · 탭 3개(무기·방패·액세서리) + 현재 장착 요약 바 + 「장착 해제」 버튼
        · 그리드 안 섹션 헤더 「사용 가능 (전사 N)」 → 「잠금 (M)」 순서 · 잠긴 카드는 흐린 톤 + 자물쇠 칩 + 짧은 안내
        · 하단 개발자 문구 삭제 → 짧은 한 줄 안내("고르면 바로 내 캐릭터에 적용돼요")
        · 장착 그리드 3열(세로) · 4열(가로 orientation:landscape + max-height:560px) · 현재 장착 카드 골드 림(.equipped)
        · 가로(max-height 560px) 안전 스크롤: 시트 max-height calc(100dvh - 16px) · 그리드 flex:1 min-height:0 overflow-y:auto
        · 평면 링/라인원 0개 — border-radius:50% · 999px · <circle> · RingGeometry 0
        · 배경(백드롭) 클릭 · ✕ 버튼 · Escape 로 닫기

   ■ 3) WorldHub / MyHomeVisit 연동 준비
        · getEquipped() → { weapon, shield, accessory } (복사본 — 변조해도 상태 불변)
        · equippedItem(slot) → 장착 아이템 전체 메타 { slot,id,name,en,emoji,file,path,tags }
        · document.body 데이터 속성 data-v153-weapon / data-v153-shield / data-v153-accessory 동기화
          (미장착 슬롯은 'none' · 로드/리셋/장착/해제 즉시 반영)
        · subscribe(fn) → 장착 변경 구독(해제 함수 반환) · detail 은 cpl:wardrobe 와 같은 형태
        · 카탈로그 path/file 로 KayKitCatalog.loadModel(item) → 3D 모험가에 부착하는 후속 모듈 지원

     공개 API — window.Wardrobe (별칭 CPL.Wardrobe · CPL.V153Wardrobe)
       version · name · STYLE_ID · CSS_HREF · MODAL_ID · SUBKEY · SLOTS · SLOT_KO · TABS
       stats · tabIds() · counts() · source() · catalogInfo() · primeKaykit()
       itemsFor(slot) (별칭 items) · getItem(slot, id) · hasItem(slot, id)
       defaultState() (별칭 defaultWardrobeState) · ensureState()
       getEquipped() · equippedItem(slot) · equip(slot, id) · unequip(slot) · unequipAll() · toggleEquip(slot, id)
       getTab() (별칭 activeTab) · setTab(tab)
       open(opts?) · close() · toggle() · isOpen() · render() · renderTabs() · renderSummary() · renderGrid()
       syncBodyAttrs(doc?) · installCss(doc?) · ensureDom(doc?) · bindEvents() · hookDataApi() · wrapSaveModel() · boot()
       subscribe(fn) (별칭 onChange)
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 153;
var NAME = 'Wardrobe';
var STYLE_ID = 'v153-wardrobe-css';
var CSS_HREF = 'style-v153-wardrobe.css?v=174';
var MODAL_ID = 'v153WardrobeModal';
var SUBKEY = 'wardrobe';
var PACK_ID = 'adventurers';
var CATALOG_ROOT = 'assets/models/kaykit/';

var SLOTS = ['weapon', 'shield', 'accessory'];
var SLOT_KO = { weapon: '무기', shield: '방패', accessory: '액세서리' };

var TABS = [
  { id: 'weapon', label: '무기', emoji: '⚔️' },
  { id: 'shield', label: '방패', emoji: '🛡️' },
  /* v155: 탭 버튼 라벨은 「장식」(360·390 폭 모두 … 없이 한 줄) — 슬롯 이름(SLOT_KO)은 「액세서리」 그대로 */
  { id: 'accessory', label: '장식', full: '액세서리', emoji: '🎒' }
];
var TAB_BY_ID = {};
for (var ti = 0; ti < TABS.length; ti++) TAB_BY_ID[TABS[ti].id] = TABS[ti];

/* ================================================================ 0) 정적 폴백 목록 (KayKit Adventurers 27종)
   카탈로그(assets/models/kaykit/catalog.json · schema kaykit-catalog/1)와 1:1 —
   무기 12 · 방패 9 · 액세서리 6. 카탈로그가 없거나 미로드여도 이 목록으로 완전 동작한다. */
var STATIC_BY_SLOT = {
  weapon: [
    { id: 'sword_1handed',       name: '한손 검',        en: 'Sword 1handed',       emoji: '⚔️', file: 'adventurers/sword_1handed.gltf' },
    { id: 'sword_2handed',       name: '양손 검',        en: 'Sword 2handed',       emoji: '⚔️', file: 'adventurers/sword_2handed.gltf' },
    { id: 'sword_2handed_color', name: '양손 검 · 컬러', en: 'Sword 2handed Color', emoji: '⚔️', file: 'adventurers/sword_2handed_color.gltf' },
    { id: 'axe_1handed',         name: '한손 도끼',      en: 'Axe 1handed',         emoji: '⚔️', file: 'adventurers/axe_1handed.gltf' },
    { id: 'axe_2handed',         name: '양손 도끼',      en: 'Axe 2handed',         emoji: '⚔️', file: 'adventurers/axe_2handed.gltf' },
    { id: 'dagger',              name: '단검',           en: 'Dagger',              emoji: '⚔️', file: 'adventurers/dagger.gltf' },
    { id: 'crossbow_1handed',    name: '한손 석궁',      en: 'Crossbow 1handed',    emoji: '⚔️', file: 'adventurers/crossbow_1handed.gltf' },
    { id: 'crossbow_2handed',    name: '양손 석궁',      en: 'Crossbow 2handed',    emoji: '⚔️', file: 'adventurers/crossbow_2handed.gltf' },
    { id: 'staff',               name: '마법 지팡이',    en: 'Staff',               emoji: '⚔️', file: 'adventurers/staff.gltf' },
    { id: 'wand',                name: '완드',           en: 'Wand',                emoji: '⚔️', file: 'adventurers/wand.gltf' },
    { id: 'arrow',               name: '화살',           en: 'Arrow',               emoji: '⚔️', file: 'adventurers/arrow.gltf' },
    { id: 'arrow_bundle',        name: '화살 묶음',      en: 'Arrow Bundle',        emoji: '⚔️', file: 'adventurers/arrow_bundle.gltf' }
  ],
  shield: [
    { id: 'shield_badge',           name: '배지 방패',        en: 'Shield Badge',           emoji: '🛡️', file: 'adventurers/shield_badge.gltf' },
    { id: 'shield_badge_color',     name: '배지 방패 · 컬러', en: 'Shield Badge Color',     emoji: '🛡️', file: 'adventurers/shield_badge_color.gltf' },
    { id: 'shield_round',           name: '원형 방패',        en: 'Shield Round',           emoji: '🛡️', file: 'adventurers/shield_round.gltf' },
    { id: 'shield_round_barbarian', name: '야만 원형 방패',   en: 'Shield Round Barbarian', emoji: '🛡️', file: 'adventurers/shield_round_barbarian.gltf' },
    { id: 'shield_round_color',     name: '원형 방패 · 컬러', en: 'Shield Round Color',     emoji: '🛡️', file: 'adventurers/shield_round_color.gltf' },
    { id: 'shield_spikes',          name: '가시 방패',        en: 'Shield Spikes',          emoji: '🛡️', file: 'adventurers/shield_spikes.gltf' },
    { id: 'shield_spikes_color',    name: '가시 방패 · 컬러', en: 'Shield Spikes Color',    emoji: '🛡️', file: 'adventurers/shield_spikes_color.gltf' },
    { id: 'shield_square',          name: '사각 방패',        en: 'Shield Square',          emoji: '🛡️', file: 'adventurers/shield_square.gltf' },
    { id: 'shield_square_color',    name: '사각 방패 · 컬러', en: 'Shield Square Color',    emoji: '🛡️', file: 'adventurers/shield_square_color.gltf' }
  ],
  accessory: [
    { id: 'quiver',           name: '화살통',        en: 'Quiver',           emoji: '🎒', file: 'adventurers/quiver.gltf' },
    { id: 'spellbook_closed', name: '마법서 · 닫힘', en: 'Spellbook Closed', emoji: '🎒', file: 'adventurers/spellbook_closed.gltf' },
    { id: 'spellbook_open',   name: '마법서 · 펼침', en: 'Spellbook Open',   emoji: '🎒', file: 'adventurers/spellbook_open.gltf' },
    { id: 'smokebomb',        name: '연막탄',        en: 'Smokebomb',        emoji: '🎒', file: 'adventurers/smokebomb.gltf' },
    { id: 'mug_empty',        name: '빈 머그컵',     en: 'Mug Empty',        emoji: '🎒', file: 'adventurers/mug_empty.gltf' },
    { id: 'mug_full',         name: '가득 찬 머그컵', en: 'Mug Full',        emoji: '🎒', file: 'adventurers/mug_full.gltf' }
  ]
};

/* 빠른 유효성 검사 — 정적 id 집합 (slot 별) */
var STATIC_ID = { weapon: {}, shield: {}, accessory: {} };
var STATIC_BY_ID = {};
for (var si = 0; si < SLOTS.length; si++) {
  var sK = SLOTS[si], arr = STATIC_BY_SLOT[sK];
  for (var ai = 0; ai < arr.length; ai++) {
    STATIC_ID[sK][arr[ai].id] = 1;
    STATIC_BY_ID[arr[ai].id] = { slot: sK, base: arr[ai] };
  }
}

/* ================================================================ 0-a) v162 직업 전용 + 보유 필터
   12클래스(petland-hero.js 5 + petland-v96-characters.js 7) · 직업별 사용 가능 무기/방패.
   방패는 방패 직업 4종(전사·버서커·성기사·흑기사)만, 액세서리(장식)는 전 직업 공용.
   카탈로그 전용 추가 모델처럼 표에 없는 id 는 전 직업 사용 가능으로 둔다. */
var ALL_CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
var CLASS_KO_FALLBACK = {
  knight: '전사', barbarian: '버서커', mage: '마법사', rogue: '로그', ranger: '궁수',
  paladin: '성기사', ninja: '닌자', witch: '마녀', blackknight: '흑기사',
  vampire: '뱀파이어', druid: '드루이드', cleric: '사제'
};
var SHIELD_CLASSES = ['knight', 'barbarian', 'paladin', 'blackknight'];
var CASTER_CLASSES = ['mage', 'witch', 'druid', 'cleric'];
var HEAVY_CLASSES = ['barbarian', 'paladin', 'blackknight'];
var CLASS_ITEMS = {
  weapon: {
    sword_1handed: ['knight', 'paladin', 'blackknight', 'vampire'],
    sword_2handed: ['knight', 'barbarian', 'paladin', 'blackknight'],
    sword_2handed_color: ['barbarian', 'blackknight'],
    axe_1handed: ['knight', 'barbarian', 'paladin'],
    axe_2handed: ['knight', 'barbarian', 'paladin', 'blackknight'],
    dagger: ['rogue', 'ninja', 'vampire'],
    crossbow_1handed: ['ranger', 'rogue', 'ninja'],
    crossbow_2handed: ['ranger'],
    staff: CASTER_CLASSES,
    wand: CASTER_CLASSES,
    arrow: ['ranger'],
    arrow_bundle: ['ranger']
  },
  shield: {
    shield_badge: SHIELD_CLASSES,
    shield_badge_color: SHIELD_CLASSES,
    shield_round: SHIELD_CLASSES,
    shield_round_barbarian: SHIELD_CLASSES,
    shield_round_color: SHIELD_CLASSES,
    shield_spikes: SHIELD_CLASSES,
    shield_spikes_color: SHIELD_CLASSES,
    shield_square: SHIELD_CLASSES,
    shield_square_color: SHIELD_CLASSES
  },
  accessory: {
    quiver: ALL_CLASSES, spellbook_closed: ALL_CLASSES, spellbook_open: ALL_CLASSES,
    smokebomb: ALL_CLASSES, mug_empty: ALL_CLASSES, mug_full: ALL_CLASSES
  }
};
var LOCK_LABEL = { 'class': '다른 직업 전용', owned: '아직 미보유' };
var LOCK_SVG = '<svg class="v153-wd-locksvg" viewBox="0 0 24 24" width="14" height="14" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
  '<rect x="5" y="10.5" width="14" height="10" rx="2.6" fill="#7A4A00"/>' +
  '<path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#7A4A00" stroke-width="2.2" stroke-linecap="round"/>' +
  '<path d="M12 14.2v2.8" fill="none" stroke="#FFF3D6" stroke-width="1.8" stroke-linecap="round"/></svg>';

/* ================================================================ 0-b) v156 고유 벡터 아이콘 세트 (27종 + 탭 3종 · v162 정사각 1:1 정비)
   이전 이모지 대용(🌈·📦·✨·🪶·🎯·🛞·🎨·🌵·🪖·🟦·🔷 등)을 전면 교체.
   단일 팔레트 — 딥틸(#0F766E/#0B5F59/#3BB3A5) · 골드(#F4B63F/#FFD874/#B97C10) ·
   우드(#A9713E/#7A4E28/#C98F58) · 실버(#F2F7F8/#CFDBDE/#A9BCC0/#6E8489).
   <circle> 0 (평면 링 금지 규칙) · 48×48 viewBox · preserveAspectRatio xMidYMid meet · 아이템별 고유 실루엣 27종.
   v162: 양손 검·컬러 / 한손·양손 석궁 / 화살 / 화살 묶음 / 양손 도끼를 정사각 비율로 다시 그렸다(찌그러짐 0). */
var WD_ICONS = {
  /* ── 무기 12 ── */
  sword_1handed: '<g transform="rotate(-45 24 24)">' +
    '<polygon points="24,2 28.5,11 19.5,11" fill="#F2F7F8"/>' +
    '<rect x="19.5" y="10" width="9" height="18" fill="#CFDBDE"/>' +
    '<rect x="21.2" y="10" width="2.6" height="17" fill="#F2F7F8" stroke="none"/>' +
    '<rect x="13" y="27" width="22" height="5" rx="2" fill="#F4B63F"/>' +
    '<rect x="20.5" y="32" width="7" height="9" fill="#A9713E"/>' +
    '<rect x="20.5" y="35.5" width="7" height="1.6" fill="#7A4E28" stroke="none"/>' +
    '<rect x="18.5" y="40" width="11" height="5" rx="2" fill="#FFD874"/>' +
    '</g>',
  sword_2handed: '<polygon points="24,1 31,6 31,29 24,33 17,29 17,6" fill="#CFDBDE"/>' +
    '<polygon points="24,1 31,6 31,29 24,33" fill="#A9BCC0" stroke="none"/>' +
    '<rect x="23" y="8" width="2" height="20" fill="#6E8489" stroke="none"/>' +
    '<rect x="9" y="27" width="30" height="5" rx="2" fill="#F4B63F"/>' +
    '<rect x="20.5" y="32" width="7" height="10" fill="#7A4E28"/>' +
    '<line x1="20.5" y1="35.5" x2="27.5" y2="35.5" stroke="#C98F58" stroke-width="1.4"/>' +
    '<line x1="20.5" y1="39" x2="27.5" y2="39" stroke="#C98F58" stroke-width="1.4"/>' +
    '<polygon points="24,41 29,44 24,47 19,44" fill="#FFD874"/>',
  sword_2handed_color: '<polygon points="24,2 31,7 31,29 24,34 17,29 17,7" fill="#0F766E"/>' +
    '<polygon points="24,2 31,7 31,29 24,34" fill="#0B5F59" stroke="none"/>' +
    '<polygon points="24,5 28,9 28,26 24,31 20,26 20,9" fill="#3BB3A5" stroke="none"/>' +
    '<rect x="9" y="26" width="30" height="6" rx="2.5" fill="#F4B63F"/>' +
    '<polygon points="24,26 28.5,29 24,32 19.5,29" fill="#FFF3D6"/>' +
    '<rect x="20.5" y="32" width="7" height="8" rx="1.5" fill="#7A4E28"/>' +
    '<line x1="20.5" y1="35.4" x2="27.5" y2="35.4" stroke="#C98F58" stroke-width="1.4"/>' +
    '<polygon points="24,41 29,44 24,47 19,44" fill="#FFD874"/>',
  axe_1handed: '<g transform="rotate(20 24 24)">' +
    '<rect x="21.5" y="9" width="5" height="36" rx="2" fill="#A9713E"/>' +
    '<rect x="21.5" y="9" width="2" height="36" fill="#C98F58" stroke="none"/>' +
    '<path d="M26 5 L35 4 Q44 12 42 24 Q39 30 33 30 L26 23 Z" fill="#CFDBDE"/>' +
    '<path d="M19 9 L26 7 L26 22 L19 20 Z" fill="#A9BCC0"/>' +
    '<path d="M37 7 Q42 15 39 27" fill="none" stroke="#F2F7F8" stroke-width="2.4"/>' +
    '<rect x="20" y="38" width="8" height="4" rx="1.5" fill="#F4B63F"/>' +
    '</g>',
  axe_2handed: '<rect x="21.75" y="8" width="4.5" height="38" rx="2" fill="#7A4E28"/>' +
    '<rect x="21.75" y="8" width="1.8" height="38" fill="#A9713E" stroke="none"/>' +
    '<polygon points="21,8 11,4 6,10 6,22 11,28 21,24" fill="#CFDBDE"/>' +
    '<polygon points="27,8 37,4 42,10 42,22 37,28 27,24" fill="#CFDBDE"/>' +
    '<path d="M11 5 L7.5 10.5 L7.5 21.5 L11 27" fill="none" stroke="#F2F7F8" stroke-width="2.2"/>' +
    '<path d="M37 5 L40.5 10.5 L40.5 21.5 L37 27" fill="none" stroke="#F2F7F8" stroke-width="2.2"/>' +
    '<rect x="19.5" y="11" width="9" height="7" rx="2" fill="#F4B63F"/>' +
    '<rect x="20.5" y="41" width="7" height="4.5" rx="1.5" fill="#F4B63F"/>',
  dagger: '<g transform="rotate(-45 24 24)">' +
    '<polygon points="24,6 29,17 27.5,27 20.5,27 19,17" fill="#CFDBDE"/>' +
    '<polygon points="24,6 29,17 27.5,27 24,27" fill="#A9BCC0" stroke="none"/>' +
    '<rect x="15" y="26" width="18" height="4.5" rx="2" fill="#F4B63F"/>' +
    '<rect x="21" y="30.5" width="6" height="9" rx="1.5" fill="#0F766E"/>' +
    '<line x1="21" y1="34" x2="27" y2="34" stroke="#FFD874" stroke-width="1.6"/>' +
    '<polygon points="24,39.5 28,42.5 24,46 20,42.5" fill="#FFD874"/>' +
    '</g>',
  crossbow_1handed: '<rect x="21.5" y="13" width="5" height="31" rx="2" fill="#A9713E"/>' +
    '<rect x="21.5" y="13" width="1.8" height="31" fill="#C98F58" stroke="none"/>' +
    '<path d="M5 10 Q14 22 24 19 Q34 22 43 10 L43 16 Q34 28 24 25 Q14 28 5 16 Z" fill="#CFDBDE"/>' +
    '<rect x="3" y="8" width="4.5" height="10" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="40.5" y="8" width="4.5" height="10" rx="1.5" fill="#F4B63F"/>' +
    '<line x1="6" y1="13" x2="24" y2="30" stroke="#FFF3D6" stroke-width="1.5"/>' +
    '<line x1="42" y1="13" x2="24" y2="30" stroke="#FFF3D6" stroke-width="1.5"/>' +
    '<polygon points="24,3 29,12 19,12" fill="#F2F7F8"/>' +
    '<rect x="22.6" y="10" width="2.8" height="22" fill="#FFD874"/>' +
    '<rect x="19" y="31" width="10" height="4.5" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="19.5" y="39" width="9" height="5" rx="1.5" fill="#7A4E28"/>',
  crossbow_2handed: '<path d="M19.5 15 L28.5 15 L28 35 L33 44 L15 44 L20 35 Z" fill="#7A4E28"/>' +
    '<path d="M3 8 Q13 24 24 20 Q35 24 45 8 L45 15 Q35 31 24 27 Q13 31 3 15 Z" fill="#CFDBDE"/>' +
    '<rect x="1.5" y="6" width="4.5" height="11" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="42" y="6" width="4.5" height="11" rx="1.5" fill="#F4B63F"/>' +
    '<line x1="4" y1="12" x2="24" y2="32" stroke="#FFF3D6" stroke-width="1.5"/>' +
    '<line x1="44" y1="12" x2="24" y2="32" stroke="#FFF3D6" stroke-width="1.5"/>' +
    '<polygon points="24,2 29,11 19,11" fill="#F2F7F8"/>' +
    '<rect x="22.5" y="9" width="3" height="24" fill="#FFD874"/>' +
    '<rect x="19" y="31" width="10" height="4.5" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="18" y="38" width="12" height="5" rx="1.5" fill="#A9713E"/>' +
    '<rect x="13.5" y="26" width="4" height="6" rx="1.5" fill="#0F766E"/>' +
    '<rect x="30.5" y="26" width="4" height="6" rx="1.5" fill="#0F766E"/>',
  staff: '<rect x="22" y="20" width="4" height="24" rx="2" fill="#A9713E"/>' +
    '<rect x="22" y="20" width="1.6" height="24" fill="#C98F58" stroke="none"/>' +
    '<polygon points="24,2 31,10 24,19 17,10" fill="#3BB3A5"/>' +
    '<polygon points="24,2 31,10 24,19" fill="#0F766E" stroke="none"/>' +
    '<polygon points="24,5 28,10 24,15 20,10" fill="#BFF3EA" stroke="none"/>' +
    '<rect x="19" y="18" width="10" height="4" rx="2" fill="#F4B63F"/>' +
    '<rect x="20.5" y="41" width="7" height="4.5" rx="1.5" fill="#FFD874"/>',
  wand: '<g transform="rotate(32 24 24)">' +
    '<polygon points="24,1.5 26.2,6.9 32.1,7.4 27.6,11.2 29,16.9 24,13.8 19,16.9 20.4,11.2 15.9,7.4 21.8,6.9" fill="#FFD874"/>' +
    '<rect x="22.3" y="16" width="3.4" height="24" rx="1.5" fill="#C98F58"/>' +
    '<rect x="20.5" y="16" width="7" height="3" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="22.3" y="25" width="3.4" height="3" fill="#0F766E" stroke="none"/>' +
    '<rect x="22.3" y="33" width="3.4" height="3" fill="#0F766E" stroke="none"/>' +
    '</g>' +
    '<polygon points="38,10 39,12.6 41.6,13.6 39,14.6 38,17.2 37,14.6 34.4,13.6 37,12.6" fill="#F4B63F"/>' +
    '<polygon points="11,22 11.8,23.8 13.6,24.6 11.8,25.4 11,27.2 10.2,25.4 8.4,24.6 10.2,23.8" fill="#0F766E"/>',
  arrow: '<g transform="rotate(-45 24 24)">' +
    '<polygon points="24,4 30,14 18,14" fill="#CFDBDE"/>' +
    '<polygon points="24,4 30,14 24,14" fill="#A9BCC0" stroke="none"/>' +
    '<rect x="22.8" y="13" width="2.4" height="27" fill="#C98F58"/>' +
    '<polygon points="22.8,30 16,35 16,41 22.8,38" fill="#0F766E"/>' +
    '<polygon points="25.2,30 32,35 32,41 25.2,38" fill="#0F766E"/>' +
    '<rect x="21.5" y="29" width="5" height="2.5" rx="1" fill="#F4B63F"/>' +
    '</g>',
  arrow_bundle: '<rect x="16" y="12" width="2.6" height="30" fill="#C98F58"/>' +
    '<rect x="22.7" y="10" width="2.6" height="32" fill="#A9713E"/>' +
    '<rect x="29.4" y="12" width="2.6" height="30" fill="#C98F58"/>' +
    '<polygon points="17.3,3 21,13 13.6,13" fill="#CFDBDE"/>' +
    '<polygon points="24,1 28,12 20,12" fill="#F2F7F8"/>' +
    '<polygon points="30.7,3 34.4,13 27,13" fill="#CFDBDE"/>' +
    '<polygon points="16.5,37 11,41 11,45 16.5,42.5" fill="#0F766E"/>' +
    '<polygon points="31.5,37 37,41 37,45 31.5,42.5" fill="#0F766E"/>' +
    '<rect x="12.5" y="23" width="23" height="5" rx="2" fill="#F4B63F"/>' +
    '<rect x="12.5" y="29.5" width="23" height="3" rx="1.5" fill="#0B5F59"/>',

  /* ── 방패 9 ── */
  shield_badge: '<path d="M24 4 L41 9 V23 C41 33 33 40 24 45 C15 40 7 33 7 23 V9 Z" fill="#F4B63F"/>' +
    '<path d="M24 8 L37 12 V23 C37 31 31 37 24 41 C17 37 11 31 11 23 V12 Z" fill="#CFDBDE"/>' +
    '<polygon points="24,15 32,24 24,33 16,24" fill="#0F766E"/>' +
    '<polygon points="24,19 28.5,24 24,29 19.5,24" fill="#F4B63F"/>' +
    '<polygon points="24,22 26,24 24,26 22,24" fill="#FFF3D6" stroke="none"/>',
  shield_badge_color: '<path d="M24 2 L14 6 L5 4 L9 12 L16 11 Z" fill="#FFD874"/>' +
    '<path d="M24 2 L34 6 L43 4 L39 12 L32 11 Z" fill="#FFD874"/>' +
    '<path d="M24 7 L41 11 V25 C41 34 33 40 24 44 C15 40 7 34 7 25 V11 Z" fill="#F4B63F"/>' +
    '<path d="M24 11 L37 14 V25 C37 32 31 37 24 40 C17 37 11 32 11 25 V14 Z" fill="#0F766E"/>' +
    '<polygon points="24,17 30,24 24,31 18,24" fill="#FFD874"/>' +
    '<polygon points="24,21 27,24 24,27 21,24" fill="#FFF3D6" stroke="none"/>',
  shield_round: '<polygon points="44,24 41.3,34 34,41.3 24,44 14,41.3 6.7,34 4,24 6.7,14 14,6.7 24,4 34,6.7 41.3,14" fill="#0F766E"/>' +
    '<polygon points="39.5,24 37.4,31.8 31.8,37.4 24,39.5 16.3,37.4 10.6,31.8 8.5,24 10.6,16.2 16.2,10.6 24,8.5 31.8,10.6 37.4,16.2" fill="#A9713E"/>' +
    '<line x1="15.5" y1="14" x2="15.5" y2="34" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<line x1="32.5" y1="14" x2="32.5" y2="34" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<line x1="24" y1="9.5" x2="24" y2="38.5" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<polygon points="24,15 33,24 24,33 15,24" fill="#F4B63F"/>' +
    '<polygon points="24,19 29,24 24,29 19,24" fill="#CFDBDE"/>',
  shield_round_barbarian: '<polygon points="40.7,20.8 47,24 40.7,27.2" fill="#CFDBDE"/>' +
    '<polygon points="38.1,33.5 40.3,40.3 33.5,38.1" fill="#CFDBDE"/>' +
    '<polygon points="27.2,40.7 24,47 20.8,40.7" fill="#CFDBDE"/>' +
    '<polygon points="14.5,38.1 7.7,40.3 9.9,33.5" fill="#CFDBDE"/>' +
    '<polygon points="7.3,27.2 1,24 7.3,20.8" fill="#CFDBDE"/>' +
    '<polygon points="9.9,14.5 7.7,7.7 14.5,9.9" fill="#CFDBDE"/>' +
    '<polygon points="20.8,7.3 24,1 27.2,7.3" fill="#CFDBDE"/>' +
    '<polygon points="33.5,9.9 40.3,7.7 38.1,14.5" fill="#CFDBDE"/>' +
    '<polygon points="41,24 38.7,32.5 32.5,38.7 24,41 15.5,38.7 9.3,32.5 7,24 9.3,15.5 15.5,9.3 24,7 32.5,9.3 38.7,15.5" fill="#6E8489"/>' +
    '<polygon points="37,24 35.3,30.5 30.5,35.3 24,37 17.5,35.3 12.7,30.5 11,24 12.7,17.5 17.5,12.7 24,11 30.5,12.7 35.3,17.5" fill="#7A4E28"/>' +
    '<rect x="23.2" y="12" width="1.6" height="24" fill="#5B3A1E" stroke="none"/>' +
    '<polygon points="24,15 32,24 24,33 16,24" fill="#F4B63F"/>' +
    '<polygon points="24,19 28,24 24,29 20,24" fill="#FFF3D6"/>',
  shield_round_color: '<polygon points="24,0.5 28,5.5 24,9.5 20,5.5" fill="#FFD874"/>' +
    '<polygon points="44,24 41.3,34 34,41.3 24,44 14,41.3 6.7,34 4,24 6.7,14 14,6.7 24,4 34,6.7 41.3,14" fill="#F4B63F"/>' +
    '<polygon points="39.5,24 37.4,31.8 31.8,37.4 24,39.5 16.3,37.4 10.6,31.8 8.5,24 10.6,16.2 16.2,10.6 24,8.5 31.8,10.6 37.4,16.2" fill="#0F766E"/>' +
    '<rect x="22.5" y="9.5" width="3" height="29" fill="#FFD874"/>' +
    '<rect x="9.5" y="22.5" width="29" height="3" fill="#FFD874"/>' +
    '<polygon points="24,16 32,24 24,32 16,24" fill="#FFD874"/>' +
    '<polygon points="24,20 28,24 24,28 20,24" fill="#FFF3D6"/>' +
    '<polygon points="17,43 20,45 23,44 20,47" fill="#0F766E"/>' +
    '<polygon points="31,43 28,45 25,44 28,47" fill="#0F766E"/>',
  shield_spikes: '<polygon points="10,11 13,2 17,10" fill="#F2F7F8"/>' +
    '<polygon points="19,9 24,0 29,9" fill="#F2F7F8"/>' +
    '<polygon points="31,10 35,2 38,11" fill="#F2F7F8"/>' +
    '<path d="M10 10 L24 13 L38 10 L40 26 C38 35 31 40 24 44 C17 40 10 35 8 26 Z" fill="#CFDBDE"/>' +
    '<path d="M14 15 L24 17 L34 15 L35 26 C34 32 30 36 24 40 C18 36 14 32 13 26 Z" fill="#A9BCC0" stroke="none"/>' +
    '<polygon points="24,19 30,26 24,33 18,26" fill="#0F766E"/>' +
    '<polygon points="24,23 27,26 24,29 21,26" fill="#FFD874"/>',
  shield_spikes_color: '<polygon points="9,15 2,19 9,23" fill="#FFD874"/>' +
    '<polygon points="39,15 46,19 39,23" fill="#FFD874"/>' +
    '<polygon points="9,27 3,31 9,35" fill="#FFD874"/>' +
    '<polygon points="39,27 45,31 39,35" fill="#FFD874"/>' +
    '<path d="M24 5 L39 10 L39 25 C39 33 32 39 24 43 C16 39 9 33 9 25 L9 10 Z" fill="#F4B63F"/>' +
    '<path d="M24 9 L35 13 V25 C35 31 30 36 24 39 C18 36 13 31 13 25 V13 Z" fill="#0F766E"/>' +
    '<polygon points="24,16 31,24 24,32 17,24" fill="#FFD874"/>' +
    '<polygon points="24,20 27.5,24 24,28 20.5,24" fill="#FFF3D6" stroke="none"/>',
  shield_square: '<rect x="13" y="5" width="22" height="38" rx="4" fill="#CFDBDE"/>' +
    '<rect x="13" y="5" width="22" height="7" rx="3" fill="#F4B63F"/>' +
    '<rect x="13" y="36" width="22" height="7" rx="3" fill="#F4B63F"/>' +
    '<rect x="22.3" y="11" width="3.4" height="26" fill="#F4B63F"/>' +
    '<polygon points="24,17 31,24 24,31 17,24" fill="#0F766E"/>' +
    '<polygon points="24,21 27,24 24,27 21,24" fill="#FFF3D6" stroke="none"/>' +
    '<polygon points="17,9 19,7 21,9 19,11" fill="#FFF3D6" stroke="none"/>' +
    '<polygon points="27,39 29,37 31,39 29,41" fill="#FFF3D6" stroke="none"/>',
  shield_square_color: '<polygon points="14,5 34,5 39,24 24,45 9,24" fill="#F4B63F"/>' +
    '<polygon points="17,9 31,9 34.5,23 24,38.5 13.5,23" fill="#0F766E"/>' +
    '<polygon points="24,9 24,38.5 13.5,23 17,9" fill="#0B5F59" stroke="none"/>' +
    '<polygon points="24,15 31,24 24,33 17,24" fill="#FFD874"/>' +
    '<polygon points="24,20 27.5,24 24,28 20.5,24" fill="#FFF3D6" stroke="none"/>',

  /* ── 장식(액세서리) 6 ── */
  quiver: '<g transform="rotate(16 24 24)">' +
    '<line x1="19.5" y1="16" x2="19" y2="5" stroke="#C98F58" stroke-width="2.4"/>' +
    '<line x1="24" y1="16" x2="24" y2="4" stroke="#A9713E" stroke-width="2.4"/>' +
    '<line x1="28.5" y1="16" x2="29" y2="5" stroke="#C98F58" stroke-width="2.4"/>' +
    '<polygon points="19,4 13.5,2 13.5,8 19,10" fill="#0F766E"/>' +
    '<polygon points="24,3 18.5,1 18.5,7 24,9" fill="#3BB3A5"/>' +
    '<polygon points="29,4 34.5,2 34.5,8 29,10" fill="#0F766E"/>' +
    '<path d="M14 16 L34 16 L29 45 L19 45 Z" fill="#A9713E"/>' +
    '<path d="M14 16 L26 16 L25 20 L15 20 Z" fill="#7A4E28"/>' +
    '<rect x="13" y="14" width="22" height="4" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="15" y="29" width="18" height="4" rx="1.5" fill="#F4B63F"/>' +
    '<rect x="17" y="37" width="15" height="3" rx="1.5" fill="#0B5F59"/>' +
    '</g>',
  spellbook_closed: '<rect x="35" y="8" width="5" height="32" rx="1.5" fill="#FFF3D6"/>' +
    '<rect x="10" y="5" width="28" height="38" rx="4" fill="#0F766E"/>' +
    '<rect x="10" y="5" width="7" height="38" rx="3" fill="#0B5F59"/>' +
    '<polygon points="30,5 38,5 38,13" fill="#F4B63F"/>' +
    '<polygon points="30,43 38,43 38,35" fill="#F4B63F"/>' +
    '<polygon points="24,16 31,24 24,32 17,24" fill="#FFD874"/>' +
    '<polygon points="24,20 27.5,24 24,28 20.5,24" fill="#FFF3D6" stroke="none"/>' +
    '<rect x="33" y="21" width="10" height="6" rx="2" fill="#F4B63F"/>' +
    '<polygon points="38,22.5 40.5,24 38,25.5 35.5,24" fill="#0F766E" stroke="none"/>',
  spellbook_open: '<polygon points="24,14 5,10 5,38 24,43" fill="#0B5F59"/>' +
    '<polygon points="24,14 43,10 43,38 24,43" fill="#0B5F59"/>' +
    '<polygon points="24,12 8,9 8,36 24,40" fill="#FFF3D6"/>' +
    '<polygon points="24,12 40,9 40,36 24,40" fill="#F2E9D2"/>' +
    '<line x1="24" y1="12" x2="24" y2="40" stroke="#F4B63F" stroke-width="2.4"/>' +
    '<line x1="11" y1="16" x2="20" y2="18" stroke="#0F766E" stroke-width="1.6"/>' +
    '<line x1="11" y1="22" x2="20" y2="24" stroke="#0F766E" stroke-width="1.6"/>' +
    '<line x1="11" y1="28" x2="20" y2="30" stroke="#0F766E" stroke-width="1.6"/>' +
    '<line x1="28" y1="18" x2="37" y2="16" stroke="#0F766E" stroke-width="1.6"/>' +
    '<line x1="28" y1="24" x2="37" y2="22" stroke="#0F766E" stroke-width="1.6"/>' +
    '<line x1="28" y1="30" x2="37" y2="28" stroke="#0F766E" stroke-width="1.6"/>' +
    '<polygon points="24,1 27,5 24,9 21,5" fill="#3BB3A5"/>' +
    '<polygon points="38,3 39.2,5 41.2,5.6 39.2,6.4 38,8.4 36.8,6.4 34.8,5.6 36.8,5" fill="#F4B63F"/>' +
    '<polygon points="10,3 11,4.8 12.8,5.4 11,6.2 10,8 9,6.2 7.2,5.4 9,4.8" fill="#F4B63F"/>',
  smokebomb: '<path d="M24 13 C34 13 41 20 41 29 C41 38 34 44 24 44 C14 44 7 38 7 29 C7 20 14 13 24 13 Z" fill="#263238"/>' +
    '<path d="M14 25 C15 20 18 17 23 16 C19 19 17 22 16 27 Z" fill="#3BB3A5" stroke="none"/>' +
    '<rect x="19" y="8" width="10" height="6" rx="1.5" fill="#6E8489"/>' +
    '<path d="M24 8 C26 5 30 6 31 2" fill="none" stroke="#F4B63F" stroke-width="2.4"/>' +
    '<polygon points="33,0.5 34.2,3.3 37,4.5 34.2,5.7 33,8.5 31.8,5.7 29,4.5 31.8,3.3" fill="#FFD874"/>',
  mug_empty: '<path d="M33 18 H37 Q42 18 42 23 V31 Q42 36 37 36 H33" fill="none" stroke="#1F2933" stroke-width="6"/>' +
    '<path d="M33 18 H37 Q42 18 42 23 V31 Q42 36 37 36 H33" fill="none" stroke="#A9713E" stroke-width="3.2"/>' +
    '<rect x="12" y="13" width="22" height="29" rx="3" fill="#A9713E"/>' +
    '<line x1="19" y1="15" x2="19" y2="40" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<line x1="27" y1="15" x2="27" y2="40" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<rect x="12" y="14" width="22" height="4.5" fill="#F4B63F"/>' +
    '<rect x="12" y="35" width="22" height="4.5" fill="#F4B63F"/>' +
    '<rect x="15" y="14" width="16" height="3.5" rx="1.5" fill="#5B3A1E"/>' +
    '<polygon points="23,22 28,27 23,32 18,27" fill="#0F766E"/>',
  mug_full: '<path d="M34 19 H38 Q43 19 43 24 V31 Q43 36 38 36 H34" fill="none" stroke="#1F2933" stroke-width="6"/>' +
    '<path d="M34 19 H38 Q43 19 43 24 V31 Q43 36 38 36 H34" fill="none" stroke="#A9713E" stroke-width="3.2"/>' +
    '<rect x="11" y="14" width="24" height="29" rx="3" fill="#A9713E"/>' +
    '<line x1="18" y1="16" x2="18" y2="41" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<line x1="27" y1="16" x2="27" y2="41" stroke="#7A4E28" stroke-width="1.4"/>' +
    '<rect x="11" y="34" width="24" height="4.5" fill="#F4B63F"/>' +
    '<rect x="11" y="15" width="24" height="4" fill="#F4B63F"/>' +
    '<rect x="13" y="15" width="20" height="3" fill="#E0A020" stroke="none"/>' +
    '<path d="M9 14 Q7 8 13 8 Q15 3 21 6 Q26 1 31 6 Q37 5 37 11 Q38 14 35 15 Z" fill="#FFF3D6"/>' +
    '<path d="M14 10 Q16 8 18 9" fill="none" stroke="#E0C98A" stroke-width="1.4"/>' +
    '<polygon points="23,22 29,28 23,34 17,28" fill="#0F766E"/>' +
    '<polygon points="23,25.5 26,28 23,30.5 20,28" fill="#FFD874"/>',

  /* ── 탭 3 (무기 · 방패 · 장식) ── */
  tab_weapon: '<g transform="rotate(-45 24 24)">' +
    '<polygon points="24,2 29,12 19,12" fill="#F2F7F8"/>' +
    '<rect x="19" y="11" width="10" height="17" fill="#F2F7F8"/>' +
    '<rect x="22" y="11" width="2" height="16" fill="#A9BCC0" stroke="none"/>' +
    '<rect x="12" y="26" width="24" height="6" rx="2.5" fill="#F4B63F"/>' +
    '<rect x="20" y="32" width="8" height="9" fill="#7A4E28"/>' +
    '<rect x="18" y="40" width="12" height="6" rx="2.5" fill="#FFD874"/>' +
    '</g>',
  tab_shield: '<path d="M24 4 L41 9 V23 C41 33 33 40 24 45 C15 40 7 33 7 23 V9 Z" fill="#F4B63F"/>' +
    '<path d="M24 8 L37 12 V23 C37 31 31 37 24 41 C17 37 11 31 11 23 V12 Z" fill="#CFDBDE"/>' +
    '<polygon points="24,16 31,24 24,32 17,24" fill="#0F766E"/>',
  tab_accessory: '<path d="M17 15 Q17 5 24 5 Q31 5 31 15" fill="none" stroke="#1F2933" stroke-width="5"/>' +
    '<path d="M17 15 Q17 5 24 5 Q31 5 31 15" fill="none" stroke="#F4B63F" stroke-width="2.4"/>' +
    '<rect x="10" y="14" width="28" height="29" rx="6" fill="#A9713E"/>' +
    '<path d="M10 20 Q10 14 16 14 H32 Q38 14 38 20 V24 H10 Z" fill="#7A4E28"/>' +
    '<rect x="20" y="22" width="8" height="7" rx="2" fill="#F4B63F"/>' +
    '<polygon points="24,34 30,39 24,44 18,39" fill="#0F766E"/>'
};

function hasIcon(id) { return own(WD_ICONS, String(id)); }
function iconSvg(id, slot) {
  var key = String(id == null ? '' : id);
  if (!own(WD_ICONS, key)) key = own(WD_ICONS, 'tab_' + slot) ? 'tab_' + slot : '';
  if (!key) return '';
  /* v162: 48×48 정사각 viewBox + preserveAspectRatio xMidYMid meet + 1.4 선 폭 — 찌그러짐 0, 모든 방향에서 1:1 */
  return '<svg class="v153-wd-svg" viewBox="0 0 48 48" width="32" height="32" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
    '<g stroke="#1F2933" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">' + WD_ICONS[key] + '</g></svg>';
}


var stats = {
  opens: 0, closes: 0, equips: 0, unequips: 0, tabChanges: 0, broadcasts: 0,
  saves: 0, saveFails: 0, juice: 0, juiceErrors: 0, kaykitErrors: 0, catalogHits: 0,
  listenerErrors: 0, errors: 0, boots: 0, renders: 0, syncs: 0, feedbacks: 0,
  lockedClicks: 0, lockedEquips: 0
};
var activeTab = 'weapon';
var _bound = false;
var _booted = false;
var _listeners = [];

function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
}
function normSlot(slot) {
  var s = slot == null ? '' : String(slot);
  return own(SLOT_KO, s) ? s : null;
}
function tabIds() { var a = []; for (var i = 0; i < TABS.length; i++) a.push(TABS[i].id); return a; }

/* ================================================================ 1) KayKitCatalog 연동 (유/무 폴백) */
function _kcReady(KC) {
  if (!KC) return false;
  try {
    if (typeof KC.isReady === 'function') return !!KC.isReady();
    return typeof KC.listModels === 'function' || typeof KC.getPack === 'function';
  } catch (e) { stats.kaykitErrors++; return false; }
}
function _catalogModels(slot) {
  var KC = root.KayKitCatalog;
  if (!KC || !_kcReady(KC)) return null;
  try {
    var list = null;
    if (typeof KC.listModels === 'function') list = KC.listModels(PACK_ID, { category: slot });
    if (!list || !list.length) {
      /* listModels 가 필터를 무시하는 구현이면 getPack 에서 직접 거른다 */
      var pk = (typeof KC.getPack === 'function') ? KC.getPack(PACK_ID) : null;
      if (pk && pk.models && pk.models.length) {
        list = [];
        for (var i = 0; i < pk.models.length; i++) {
          if (pk.models[i] && pk.models[i].category === slot) list.push(pk.models[i]);
        }
      }
    }
    return (list && list.length) ? list : null;
  } catch (e) { stats.kaykitErrors++; return null; }
}
function copyItem(base, model, slot) {
  var s = slot || base.slot;
  var file = (model && model.file) || base.file || (PACK_ID + '/' + base.id + '.gltf');
  var path = (model && model.path) ? model.path : (CATALOG_ROOT + file);
  var tags = (model && model.tags && model.tags.length) ? model.tags.slice() : [];
  return {
    slot: s, id: base.id,
    name: base.name || (model && model.name) || base.id,
    en: base.en || (model && model.name) || base.id,
    emoji: base.emoji || TAB_BY_ID[s].emoji,
    file: file, path: path, tags: tags,
    nameEn: (model && model.name) || base.en || base.id
  };
}
function itemsFor(slot) {
  var s = normSlot(slot);
  if (!s) return [];
  var base = STATIC_BY_SLOT[s];
  var models = _catalogModels(s);
  var out = [], seen = {}, i;
  if (models) {
    var byId = {};
    for (i = 0; i < models.length; i++) {
      var m = models[i];
      if (m && m.id != null) byId[String(m.id)] = m;
    }
    for (i = 0; i < base.length; i++) {
      var sb = base[i];
      out.push(copyItem(sb, byId[sb.id] || null, s));
      seen[sb.id] = 1;
    }
    for (i = 0; i < models.length; i++) {
      var mo = models[i];
      var mid = mo && mo.id != null ? String(mo.id) : '';
      if (!mid || seen[mid]) continue;
      seen[mid] = 1;
      out.push(copyItem({ id: mid, name: mo.name || mid, en: mo.name || mid, emoji: TAB_BY_ID[s].emoji, file: null }, mo, s));
    }
    stats.catalogHits++;
    return out;
  }
  for (i = 0; i < base.length; i++) out.push(copyItem(base[i], null, s));
  return out;
}
function getItem(slot, id) {
  var s = normSlot(slot);
  if (!s || id == null) return null;
  var key = String(id);
  var list = itemsFor(s);
  for (var i = 0; i < list.length; i++) if (list[i].id === key) return list[i];
  return null;
}
function hasItem(slot, id) { return !!getItem(slot, id); }

/* ================================================================ 1-b) v162 직업 전용 + 실제 보유 판정 (순수·무해)
   currentClass() = D.game.hero.cls (없거나 이상하면 knight) · classKo() = 표시 이름
   ownedOverride = null 이면 '내 직업이 쓸 수 있는 아이템 = 보유' · setOwned([...ids]) 로 보유 목록 지정 가능 */
var ownedOverride = null;
function currentHero() {
  var g = _game();
  var h = g && g.hero;
  return (h && typeof h === 'object' && !Array.isArray(h)) ? h : null;
}
function currentClass() {
  var h = currentHero();
  var c = h && typeof h.cls === 'string' ? h.cls : 'knight';
  return own(CLASS_KO_FALLBACK, c) ? c : 'knight';
}
function classKo(cls) {
  var c = cls == null ? currentClass() : String(cls);
  var hc = (D.HERO_CLASSES && D.HERO_CLASSES[c]) || null;
  return (hc && hc.ko) || CLASS_KO_FALLBACK[c] || c;
}
function classAllows(slot, id, cls) {
  var s = normSlot(slot);
  if (!s || id == null) return false;
  var tbl = CLASS_ITEMS[s];
  if (!tbl) return true;
  var key = String(id);
  if (!own(tbl, key)) return true;          /* 카탈로그 전용 추가 모델 등 표에 없는 id 는 전 직업 허용 */
  var c = cls == null ? currentClass() : String(cls);
  return tbl[key].indexOf(c) >= 0;
}
function setOwned(list) {
  ownedOverride = Array.isArray(list) ? list.map(String) : null;
  return ownedIds();
}
function isOwned(slot, id, cls) {
  return itemAccess(slot, id, cls).owned;
}
function ownedIds(slot, cls) {
  var c = cls == null ? currentClass() : String(cls);
  var s = slot ? normSlot(slot) : null;
  var slots = s ? [s] : SLOTS;
  var out = [];
  for (var i = 0; i < slots.length; i++) {
    var list = itemsFor(slots[i]);
    for (var j = 0; j < list.length; j++) {
      var id = list[j].id;
      var ok = ownedOverride ? ownedOverride.indexOf(String(id)) >= 0 : classAllows(slots[i], id, c);
      if (ok && out.indexOf(id) < 0) out.push(id);
    }
  }
  return out;
}
function itemAccess(slot, id, cls) {
  var s = normSlot(slot);
  var c = cls == null ? currentClass() : String(cls);
  var out = { slot: s, id: id == null ? null : String(id), cls: c, classOk: false, owned: false, usable: false, locked: false, reason: '', label: '' };
  if (!s || id == null) return out;
  out.classOk = classAllows(s, id, c);
  out.owned = ownedOverride ? ownedOverride.indexOf(String(id)) >= 0 : out.classOk;
  out.usable = out.classOk && out.owned;
  out.locked = !out.usable;
  if (!out.classOk) { out.reason = 'class'; out.label = LOCK_LABEL['class']; }
  else if (!out.owned) { out.reason = 'owned'; out.label = LOCK_LABEL.owned; }
  return out;
}

function source() {
  var KC = root.KayKitCatalog;
  if (!KC || !_kcReady(KC)) return 'static';
  try {
    for (var i = 0; i < SLOTS.length; i++) {
      var m = _catalogModels(SLOTS[i]);
      if (m && m.length) return 'catalog';
    }
  } catch (e) { stats.kaykitErrors++; }
  return 'static';
}
function counts() {
  var c = { weapon: 0, shield: 0, accessory: 0, total: 0 };
  for (var i = 0; i < SLOTS.length; i++) {
    c[SLOTS[i]] = itemsFor(SLOTS[i]).length;
    c.total += c[SLOTS[i]];
  }
  return c;
}
function catalogInfo() {
  var KC = root.KayKitCatalog;
  var src = source();
  return {
    source: src,
    ready: src === 'catalog',
    pack: PACK_ID,
    counts: counts(),
    hasCatalog: !!KC,
    total: counts().total
  };
}
function primeKaykit() {
  var KC = root.KayKitCatalog;
  if (!KC) return false;
  try {
    if (_kcReady(KC)) return true;
    if (typeof KC.loadCatalog === 'function') {
      var p = KC.loadCatalog();
      if (p && typeof p.then === 'function') {
        try {
          p.then(function () { try { if (isOpen()) render(); } catch (e) {} }, function () {});
        } catch (e) {}
      }
    }
  } catch (e) { stats.kaykitErrors++; }
  return false;
}

/* ================================================================ 2) 세이브 — D.game.wardrobe 하위 키만 (SAVE_KEY/SAVE_VERSION 불변) */
function defaultState() {
  return { weapon: null, shield: null, accessory: null };
}
var defaultWardrobeState = defaultState;

function _game() {
  var g = null;
  try { g = D.game; } catch (e) {}
  return (g && typeof g === 'object' && !Array.isArray(g)) ? g : null;
}

function ensureState() {
  var g = _game();
  if (!g) return defaultState();
  var w = g[SUBKEY];
  if (!w || typeof w !== 'object' || Array.isArray(w)) w = g[SUBKEY] = defaultState();
  for (var i = 0; i < SLOTS.length; i++) {
    var s = SLOTS[i];
    var v = w[s];
    if (typeof v !== 'string' || !v || !isValidForSlot(s, v)) w[s] = null;
  }
  /* 알 수 없는 키는 남겨두지 않는다 — { weapon, shield, accessory } 3키로 정규화 */
  for (var k in w) {
    if (own(w, k) && k !== 'weapon' && k !== 'shield' && k !== 'accessory') { try { delete w[k]; } catch (e) {} }
  }
  return w;
}
function isValidForSlot(slot, id) {
  if (own(STATIC_ID[slot], id)) return true;
  /* 카탈로그에만 있는 추가 모델도 허용 */
  try {
    var m = _catalogModels(slot);
    if (m) for (var i = 0; i < m.length; i++) if (m[i] && String(m[i].id) === id) return true;
  } catch (e) {}
  return false;
}

function persist() {
  try {
    if (typeof D.save === 'function') {
      var ok = D.save();
      if (ok === false) { stats.saveFails++; return false; }
      stats.saves++;
      return true;
    }
  } catch (e) { stats.errors++; stats.saveFails++; }
  return false;
}

function getEquipped() {
  var st = ensureState();
  return {
    weapon: typeof st.weapon === 'string' ? st.weapon : null,
    shield: typeof st.shield === 'string' ? st.shield : null,
    accessory: typeof st.accessory === 'string' ? st.accessory : null
  };
}
function equippedItem(slot) {
  var s = normSlot(slot);
  if (!s) return null;
  var id = getEquipped()[s];
  return id ? getItem(s, id) : null;
}

/* ================================================================ 3) SfxJuice 안전 호출 · 이벤트 · 구독 */
function juice(name) {
  try {
    var sj = root.SfxJuice;
    if (!sj) return false;
    var fn = sj[name];
    if (typeof fn === 'function') {
      try { fn(); stats.juice++; return true; } catch (e1) { stats.juiceErrors++; return false; }
    }
    if (typeof sj.play === 'function') {
      try { sj.play(name); stats.juice++; return true; } catch (e2) { stats.juiceErrors++; return false; }
    }
    return false;
  } catch (e) { stats.juiceErrors++; return false; }
}

function broadcast(action, slot, id, item, prev) {
  var detail = {
    type: 'wardrobe', action: action, slot: slot, tab: slot,
    id: id == null ? null : String(id),
    item: item ? { slot: item.slot, id: item.id, name: item.name, en: item.en, emoji: item.emoji, file: item.file, path: item.path } : null,
    prev: prev == null ? null : String(prev),
    equipped: getEquipped(),
    at: Date.now(), source: 'wardrobe'
  };
  try {
    var ev = null;
    if (typeof root.CustomEvent === 'function') {
      try { ev = new root.CustomEvent('cpl:wardrobe', { detail: detail }); } catch (e) { ev = null; }
    }
    if (!ev && root.document && typeof root.document.createEvent === 'function') {
      ev = root.document.createEvent('CustomEvent');
      ev.initCustomEvent('cpl:wardrobe', false, false, detail);
    }
    if (!ev) ev = { type: 'cpl:wardrobe', detail: detail };
    if (typeof root.dispatchEvent === 'function') root.dispatchEvent(ev);
    stats.broadcasts++;
  } catch (e) { stats.errors++; }
  return detail;
}

function notifyListeners(detail) {
  for (var i = 0; i < _listeners.length; i++) {
    try { _listeners[i](detail); } catch (e) { stats.listenerErrors++; }
  }
}
function subscribe(fn) {
  if (typeof fn !== 'function') return function () {};
  _listeners.push(fn);
  return function () {
    var i = _listeners.indexOf(fn);
    if (i >= 0) _listeners.splice(i, 1);
  };
}

/* ================================================================ 4) 장착 / 해제 / 탭 */
/* v157: 가벼운 인라인 피드백 — 푸터 자리 위에 1.8초 표시(레이아웃 변화 0 · aria-live polite) */
var _fbTimer = null;
function feedback(msg, kind) {
  var doc = root.document;
  var fb = doc && doc.getElementById ? doc.getElementById('v153WdFeedback') : null;
  if (!fb) return false;
  try {
    if (_fbTimer) { try { clearTimeout(_fbTimer); } catch (e) {} _fbTimer = null; }
    fb.textContent = msg == null ? '' : String(msg);
    fb.setAttribute('data-kind', kind || 'equip');
    if (!msg) { fb.classList.remove('show'); return false; }
    fb.classList.add('show');
    stats.feedbacks++;
    _fbTimer = setTimeout(function () {
      _fbTimer = null;
      try { fb.classList.remove('show'); } catch (e) {}
    }, 1800);
    return true;
  } catch (e) { stats.errors++; return false; }
}
function clearFeedback() {
  if (_fbTimer) { try { clearTimeout(_fbTimer); } catch (e) {} _fbTimer = null; }
  try { feedback('', 'equip'); } catch (e) {}
}

function syncBodyAttrs(doc) {
  doc = doc || root.document;
  var body = doc && doc.body;
  if (!body || typeof body.setAttribute !== 'function') return false;
  var eq = getEquipped();
  try {
    for (var i = 0; i < SLOTS.length; i++) {
      var s = SLOTS[i];
      body.setAttribute('data-v153-' + s, eq[s] || 'none');
    }
    body.setAttribute('data-v153-wardrobe', (eq.weapon || eq.shield || eq.accessory) ? 'on' : 'off');
    stats.syncs++;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function refreshUi() {
  if (isOpen()) render();
  else { try { renderSummary(); } catch (e) {} }
}

function equip(slot, id) {
  var s = normSlot(slot);
  if (!s) return { ok: false, reason: 'unknown-slot', slot: slot };
  if (id === null || id === undefined || id === '') return unequip(s);
  var key = String(id);
  var item = getItem(s, key);
  if (!item) return { ok: false, reason: 'unknown-item', slot: s, id: key };
  /* v162: 직업 전용/보유 필터 — 잠긴 아이템은 장착 거부(저장/이벤트/소리 0) */
  var acc = itemAccess(s, key);
  if (!acc.usable) {
    stats.lockedEquips++;
    return {
      ok: false, reason: 'locked', lock: acc.reason, label: acc.label,
      slot: s, id: key, cls: acc.cls, classKo: classKo(acc.cls), item: item
    };
  }
  var st = ensureState();
  var prev = typeof st[s] === 'string' ? st[s] : null;
  var changed = prev !== key;
  st[s] = key;
  var saved = persist();
  syncBodyAttrs();
  refreshUi();
  var detail = broadcast('equip', s, key, item, prev);
  notifyListeners(detail);
  if (changed) { stats.equips++; juice('upgrade'); feedback('✓ ' + item.name + ' 장착 완료', 'equip'); }
  else feedback('이미 장착 중 — ' + item.name, 'info');
  return {
    ok: true, action: 'equip', slot: s, id: key, item: item,
    changed: changed, saved: saved, equipped: getEquipped(), detail: detail
  };
}

function unequip(slot) {
  var s = normSlot(slot);
  if (!s) return { ok: false, reason: 'unknown-slot', slot: slot };
  var st = ensureState();
  var prev = typeof st[s] === 'string' ? st[s] : null;
  if (!prev) {
    return { ok: true, action: 'unequip', slot: s, id: null, changed: false, saved: false, equipped: getEquipped() };
  }
  st[s] = null;
  var saved = persist();
  syncBodyAttrs();
  refreshUi();
  var detail = broadcast('unequip', s, null, null, prev);
  notifyListeners(detail);
  stats.unequips++;
  juice('uiClick');
  var prevItem = getItem(s, prev);
  feedback('✓ ' + (prevItem ? prevItem.name : '장착') + ' 해제 완료', 'unequip');
  return { ok: true, action: 'unequip', slot: s, id: null, prev: prev, changed: true, saved: saved, equipped: getEquipped(), detail: detail };
}

function unequipAll() {
  var st = ensureState();
  var had = false;
  for (var i = 0; i < SLOTS.length; i++) if (st[SLOTS[i]]) had = true;
  if (!had) return { ok: true, changed: false, equipped: getEquipped() };
  var prev = getEquipped();
  for (var j = 0; j < SLOTS.length; j++) st[SLOTS[j]] = null;
  var saved = persist();
  syncBodyAttrs();
  refreshUi();
  var detail = broadcast('unequip', 'all', null, null, null);
  detail.prevEquipped = prev;
  notifyListeners(detail);
  stats.unequips++;
  juice('uiClick');
  feedback('✓ 전체 장착 해제 완료', 'unequip');
  return { ok: true, action: 'unequip-all', changed: true, saved: saved, equipped: getEquipped(), detail: detail };
}

function toggleEquip(slot, id) {
  var s = normSlot(slot);
  if (!s) return { ok: false, reason: 'unknown-slot', slot: slot };
  var key = id == null ? '' : String(id);
  if (key && getEquipped()[s] === key) return unequip(s);
  return equip(s, key);
}

function getTab() { return activeTab; }
function setTab(tab, opts) {
  var t = tab == null ? '' : String(tab);
  if (!own(TAB_BY_ID, t)) return false;
  var changed = t !== activeTab;
  activeTab = t;
  if (changed) stats.tabChanges++;
  if (!opts || opts.juice !== false) juice('uiTab');
  try { render(); } catch (e) { stats.errors++; }
  return true;
}

/* ================================================================ 5) DOM — CSS 자동 주입 · 모달 골격 */
function installCss(doc) {
  doc = doc || root.document;
  if (!doc || !doc.head) return null;
  var ex = doc.getElementById(STYLE_ID);
  if (ex) return ex;
  var link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.id = STYLE_ID;
  link.href = CSS_HREF;
  link.setAttribute('data-v153-wd', '1');
  doc.head.appendChild(link);
  return link;
}

var SVG_X = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
  '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

function modalHTML() {
  return '' +
    '<div class="v153-wd-sheet" id="v153WdSheet" role="dialog" aria-modal="true" aria-labelledby="v153WdTitle">' +
      '<header class="v153-wd-head">' +
        '<div class="v153-wd-titlewrap">' +
          '<span class="v153-wd-kicker">ADVENTURER WARDROBE</span>' +
          '<h2 class="v153-wd-title" id="v153WdTitle">모험가 옷장</h2>' +
        '</div>' +
        '<button type="button" id="v153WdClose" class="v153-wd-close" aria-label="닫기">' + SVG_X + '</button>' +
      '</header>' +
      '<div class="v153-wd-tabs" id="v153WdTabs" role="tablist" aria-label="옷장 분류"></div>' +
      '<div class="v153-wd-eqbar" id="v153WdEqBar">' +
        '<span class="v153-wd-eqlabel">현재 장착</span>' +
        '<span class="v153-wd-eqtext" id="v153WdEqText">무기 · 비어 있음</span>' +
        '<button type="button" id="v153WdUnequip" class="v153-wd-unequip" data-slot="weapon" aria-disabled="true" disabled>장착 해제</button>' +
      '</div>' +
      '<div class="v153-wd-grid" id="v153WdGrid" role="list" aria-label="장착 목록"></div>' +
      '<p class="v153-wd-foot" id="v153WdFoot">' +
        '<span class="v153-wd-footbase" id="v153WdFootBase">고르면 바로 내 캐릭터에 적용돼요</span>' +
        '<span class="v153-wd-feedback" id="v153WdFeedback" role="status" aria-live="polite"></span>' +
      '</p>' +
    '</div>';
}

function ensureDom(doc) {
  doc = doc || root.document;
  if (!doc || !doc.body) return null;
  installCss(doc);
  var modal = doc.getElementById(MODAL_ID);
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = MODAL_ID;
    modal.className = 'v9-modal v153-wd-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = modalHTML();
    doc.body.appendChild(modal);
  }
  return { modal: modal };
}

/* ================================================================ 6) 렌더 — 탭 · 현재 장착 · 그리드 */
function renderTabs() {
  var doc = root.document;
  var wrap = doc && doc.getElementById ? doc.getElementById('v153WdTabs') : null;
  if (!wrap) return false;
  var c = counts();
  var html = '';
  for (var i = 0; i < TABS.length; i++) {
    var t = TABS[i];
    var on = t.id === activeTab;
    html += '<button type="button" class="v153-wd-tab' + (on ? ' active' : '') + '" data-tab="' + t.id + '"' +
      ' role="tab" id="v153WdTab-' + t.id + '" aria-selected="' + (on ? 'true' : 'false') + '"' +
      ' aria-controls="v153WdGrid" tabindex="' + (on ? '0' : '-1') + '">' +
      '<span class="v153-wd-tabemoji" aria-hidden="true">' + iconSvg('tab_' + t.id, t.id) + '</span>' +
      '<span class="v153-wd-tablabel">' + esc(t.label) + '</span>' +
      '<span class="v153-wd-count">' + (c[t.id] || 0) + '</span>' +
      '</button>';
  }
  wrap.innerHTML = html;
  return true;
}

function renderSummary() {
  var doc = root.document;
  var txt = doc && doc.getElementById ? doc.getElementById('v153WdEqText') : null;
  var btn = doc && doc.getElementById ? doc.getElementById('v153WdUnequip') : null;
  if (!txt && !btn) return false;
  var eq = getEquipped();
  var cur = eq[activeTab];
  var item = cur ? getItem(activeTab, cur) : null;
  if (txt) txt.textContent = SLOT_KO[activeTab] + ' · ' + (item ? item.name : '비어 있음');
  if (btn) {
    btn.setAttribute('data-slot', activeTab);
    btn.setAttribute('aria-disabled', cur ? 'false' : 'true');
    try { btn.disabled = !cur; } catch (e) {}
    if (cur) btn.removeAttribute('disabled'); else btn.setAttribute('disabled', '');
  }
  return true;
}

function cardHtml(it, on, acc) {
  var locked = !!(acc && acc.locked);
  var cls = 'v153-wd-card' + (on ? ' equipped' : '') + (locked ? ' locked' : ' usable');
  if (!locked) {
    return '<button type="button" class="' + cls + '"' +
      ' role="listitem" data-slot="' + esc(it.slot) + '" data-id="' + esc(it.id) + '" data-access="usable"' +
      ' aria-pressed="' + (on ? 'true' : 'false') + '"' +
      ' aria-label="' + esc(it.name + (on ? ' — 장착 중, 다시 누르면 해제' : ' — 장착')) + '">' +
      '<span class="v153-wd-ico" aria-hidden="true">' + iconSvg(it.id, it.slot) + '</span>' +
      '<span class="v153-wd-name">' + esc(it.name) + '</span>' +
      '<span class="v153-wd-sub">' + esc(it.en) + '</span>' +
      (on ? '<span class="v153-wd-check" aria-hidden="true">장착 중</span>' : '') +
      '</button>';
  }
  return '<button type="button" class="' + cls + '"' +
    ' role="listitem" data-slot="' + esc(it.slot) + '" data-id="' + esc(it.id) + '" data-access="locked" data-locked="' + esc(acc.reason) + '"' +
    ' aria-pressed="' + (on ? 'true' : 'false') + '" aria-disabled="true"' +
    ' aria-label="' + esc(it.name + ' — ' + acc.label + ', 사용할 수 없음') + '">' +
    '<span class="v153-wd-ico" aria-hidden="true">' + iconSvg(it.id, it.slot) + '</span>' +
    '<span class="v153-wd-name">' + esc(it.name) + '</span>' +
    '<span class="v153-wd-sub">' + esc(it.en) + '</span>' +
    '<span class="v153-wd-lock" aria-hidden="true">' + LOCK_SVG + '</span>' +
    '<span class="v153-wd-lockmsg">' + esc(acc.label) + '</span>' +
    '</button>';
}

function renderGrid() {
  var doc = root.document;
  var grid = doc && doc.getElementById ? doc.getElementById('v153WdGrid') : null;
  if (!grid) return false;
  var list = itemsFor(activeTab);
  var eq = getEquipped()[activeTab] || null;
  var cls = currentClass();
  var ko = classKo(cls);
  var usable = [], locked = [];
  for (var i = 0; i < list.length; i++) {
    var it = list[i];
    var acc = itemAccess(it.slot, it.id, cls);
    if (acc.usable) usable.push({ it: it, acc: acc }); else locked.push({ it: it, acc: acc });
  }
  var html = '';
  /* 사용 가능 구역 — 현재 직업 + 보유 아이템이 항상 맨 위 */
  html += '<div class="v153-wd-sec usable" role="presentation">' +
    '<span class="v153-wd-secbar" aria-hidden="true"></span>' +
    '<span class="v153-wd-sectitle">사용 가능</span>' +
    '<span class="v153-wd-secmeta">' + esc(ko) + ' · ' + usable.length + '</span></div>';
  for (var u = 0; u < usable.length; u++) html += cardHtml(usable[u].it, usable[u].it.id === eq, usable[u].acc);
  if (usable.length === 0) {
    html += '<p class="v153-wd-empty">' + esc(ko) + '가 쓸 수 있는 아이템이 아직 없어요</p>';
  }
  if (locked.length) {
    html += '<div class="v153-wd-sec locked" role="presentation">' +
      '<span class="v153-wd-secbar" aria-hidden="true"></span>' +
      '<span class="v153-wd-sectitle">잠금</span>' +
      '<span class="v153-wd-secmeta">' + locked.length + '</span></div>';
    for (var l = 0; l < locked.length; l++) html += cardHtml(locked[l].it, locked[l].it.id === eq, locked[l].acc);
  }
  grid.innerHTML = html;
  grid.setAttribute('data-tab', activeTab);
  grid.setAttribute('data-source', source());
  grid.setAttribute('data-cls', cls);
  grid.setAttribute('data-usable', String(usable.length));
  grid.setAttribute('data-locked', String(locked.length));
  return true;
}

function lockedClick(slot, id) {
  var s = normSlot(slot);
  if (!s || id == null) return { ok: false, reason: 'unknown-slot' };
  var item = getItem(s, id);
  var acc = itemAccess(s, id);
  if (!item) return { ok: false, reason: 'unknown-item' };
  if (acc.usable) return toggleEquip(s, id);
  stats.lockedClicks++;
  juice('uiClick');
  var msg = acc.reason === 'owned' ? (item.name + ' — 아직 미보유') : (item.name + ' — 다른 직업 전용');
  feedback(msg, 'lock');
  return { ok: false, reason: 'locked', lock: acc.reason, label: acc.label, slot: s, id: String(id), cls: acc.cls, item: item };
}

function render() {
  ensureDom();
  renderTabs();
  renderSummary();
  renderGrid();
  stats.renders++;
  return true;
}

/* ================================================================ 7) 모달 open / close / toggle */
function isOpen() {
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  return !!(m && m.classList && m.classList.contains('open'));
}

function open(opts) {
  opts = opts || {};
  ensureDom();
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  if (opts.tab != null && own(TAB_BY_ID, String(opts.tab))) activeTab = String(opts.tab);
  render();
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  stats.opens++;
  syncBodyAttrs();
  primeKaykit();
  if (opts.focus !== false) {
    try {
      var target = m.querySelector ? (m.querySelector('.v153-wd-card.equipped') || m.querySelector('.v153-wd-tab.active') || m.querySelector('.v153-wd-card')) : null;
      if (target && typeof target.focus === 'function') target.focus();
    } catch (e) {}
  }
  return true;
}

function close() {
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  var was = m.classList.contains('open');
  m.classList.remove('open');
  m.setAttribute('aria-hidden', 'true');
  if (was) stats.closes++;
  try { clearFeedback(); } catch (e) {}
  return was;
}

function toggle(opts) { return isOpen() ? (close(), false) : open(opts); }

/* ================================================================ 8) 이벤트 바인딩 */
function bindEvents() {
  if (_bound) return true;
  var doc = root.document;
  if (!doc) return false;
  ensureDom(doc);
  var modal = doc.getElementById(MODAL_ID);
  if (modal) {
    modal.onclick = function (e) {
      var t = e && e.target;
      if (!t) return;
      if (t === modal) { close(); return; }
      if (t.closest) {
        if (t.closest('#v153WdClose')) { close(); return; }
        var tab = t.closest('.v153-wd-tab[data-tab]');
        if (tab) { setTab(tab.getAttribute('data-tab')); return; }
        if (t.closest('#v153WdUnequip')) { unequip(activeTab); return; }
        var card = t.closest('.v153-wd-card[data-id]');
        if (card) {
          var slot = card.getAttribute('data-slot') || activeTab;
          var id = card.getAttribute('data-id');
          if (card.getAttribute('data-access') === 'locked' || card.classList.contains('locked')) lockedClick(slot, id);
          else toggleEquip(slot, id);
          return;
        }
      }
    };
  }
  try {
    doc.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      var k = e && (e.key || e.keyCode);
      if (k === 'Escape' || k === 'Esc' || k === 27) {
        close();
        if (e.preventDefault) e.preventDefault();
      }
    });
  } catch (e) {}
  _bound = true;
  return true;
}

/* ================================================================ 9) 데이터 훅 — defaultGame · load · reset (중복 래핑 0) */
function hookDataApi() {
  var changed = false;
  try {
    if (typeof D.defaultGame === 'function' && !D.defaultGame.__v153wd) {
      var odg = D.defaultGame;
      var wdg = function () {
        var g = odg.apply(this, arguments);
        try {
          if (g && typeof g === 'object' && (!g[SUBKEY] || typeof g[SUBKEY] !== 'object' || Array.isArray(g[SUBKEY]))) {
            g[SUBKEY] = defaultState();
          }
        } catch (e) { stats.errors++; }
        return g;
      };
      wdg.__v153wd = true; wdg.__v153wdOrig = odg;
      D.defaultGame = wdg; changed = true;
    }
    if (typeof D.load === 'function' && !D.load.__v153wd) {
      var oldLoad = D.load;
      var wload = function () {
        var ok = false;
        try { ok = oldLoad.apply(this, arguments); } catch (e) {}
        try { ensureState(); syncBodyAttrs(); if (isOpen()) render(); } catch (e2) { stats.errors++; }
        return ok;
      };
      wload.__v153wd = true; wload.__v153wdOrig = oldLoad;
      D.load = wload; changed = true;
    }
    if (typeof D.reset === 'function' && !D.reset.__v153wd) {
      var oldReset = D.reset;
      var wreset = function () {
        var r = oldReset.apply(this, arguments);
        try { ensureState(); syncBodyAttrs(); if (isOpen()) render(); } catch (e) { stats.errors++; }
        return r;
      };
      wreset.__v153wd = true; wreset.__v153wdOrig = oldReset;
      D.reset = wreset; changed = true;
    }
  } catch (e) { stats.errors++; }
  return changed;
}
var wrapSaveModel = hookDataApi;

/* ================================================================ 10) 부팅 */
function boot() {
  hookDataApi();
  installCss();
  ensureDom();
  bindEvents();
  try { ensureState(); } catch (e) { stats.errors++; }
  try { syncBodyAttrs(); } catch (e) {}
  try { if (isOpen()) render(); } catch (e) {}
  primeKaykit();
  if (!_booted) { _booted = true; stats.boots++; }
  return true;
}

/* ================================================================ 11) 공개 API */
var API = {
  version: VERSION,
  name: NAME,
  STYLE_ID: STYLE_ID,
  CSS_HREF: CSS_HREF,
  MODAL_ID: MODAL_ID,
  SUBKEY: SUBKEY,
  PACK_ID: PACK_ID,
  SLOTS: SLOTS.slice(),
  SLOT_KO: SLOT_KO,
  TABS: TABS,
  stats: stats,
  tabIds: tabIds,
  iconSvg: iconSvg,
  itemsFor: itemsFor,
  items: itemsFor,
  getItem: getItem,
  hasItem: hasItem,
  /* v162: 직업 전용 + 보유 필터 공개 API */
  ALL_CLASSES: ALL_CLASSES.slice(),
  CLASS_ITEMS: CLASS_ITEMS,
  LOCK_LABEL: LOCK_LABEL,
  currentClass: currentClass,
  classKo: classKo,
  classAllows: classAllows,
  itemAccess: itemAccess,
  isOwned: isOwned,
  ownedIds: ownedIds,
  setOwned: setOwned,
  lockedClick: lockedClick,
  lockSvg: function () { return LOCK_SVG; },
  counts: counts,
  source: source,
  catalogInfo: catalogInfo,
  primeKaykit: primeKaykit,
  defaultState: defaultState,
  defaultWardrobeState: defaultState,
  ensureState: ensureState,
  getEquipped: getEquipped,
  equippedItem: equippedItem,
  equip: equip,
  unequip: unequip,
  unequipAll: unequipAll,
  toggleEquip: toggleEquip,
  getTab: getTab,
  activeTab: getTab,
  setTab: setTab,
  syncBodyAttrs: syncBodyAttrs,
  installCss: installCss,
  ensureDom: ensureDom,
  render: render,
  renderTabs: renderTabs,
  renderSummary: renderSummary,
  renderGrid: renderGrid,
  feedback: feedback,
  clearFeedback: clearFeedback,
  open: open,
  close: close,
  toggle: toggle,
  isOpen: isOpen,
  bindEvents: bindEvents,
  hookDataApi: hookDataApi,
  wrapSaveModel: wrapSaveModel,
  subscribe: subscribe,
  onChange: subscribe,
  boot: boot
};
root.Wardrobe = API;
D.Wardrobe = API;
D.V153Wardrobe = API;

/* ---- 세이브 래핑은 스크립트 실행 즉시 (petland.js 의 DOMContentLoaded 부팅 → D.load 보다 먼저!) ---- */
try { hookDataApi(); } catch (e) {}
try { if (_game()) ensureState(); } catch (e) {}

/* ---- 자동 부팅 (DOM 준비 후) ---- */
try {
  var doc0 = root.document;
  if (doc0) {
    if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;

/* ─── [7/7] petland-v155-wardrobe-attach.js ─── */
/* ⚔️🛡️🎒 팡팡 펫 월드 v155 병렬 3 — Wardrobe 실제 3D 모험가 무기·방패·액세서리 실시간 부착 (독립 모듈 · 기존 파일 무접촉)
   ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
   v155 병렬 2 감사 근거:
     · 히어로 그룹: D.W.field.hero.group (makeClassHero) · 손뼈: handslotr(오른손 무기) / handslotl(왼손 방패)
     · 기존 절차 무기·방패: 손뼈 자식 `held_prop` 홀더 (+ V134W `held_prop_v134w/l` · 네이티브 리그 내장 무기/방패 메시)
     · KayKitCatalog.loadModel(item) 가 Wardrobe 아이템({slot,id,file,path,…})을 카탈로그 항목으로 해석해 캐시 공유 로드
   동작:
     1) `cpl:wardrobe` 이벤트 구독 (+ addEventListener 없으면 Wardrobe.subscribe 폴백)
     2) D.W.buildFieldScene · D.W.refreshFieldHero · D.load 래핑 → 씬 재구축 · 새로고침 · 직업 변경 시 저장된 장착 자동 재부착
     3) 슬롯별 부착:
          weapon    → handslotr  (KayKit 네이티브 1H_Sword/2H_Sword 정착 변환: t(0,0.0333,0) · Ry(π))
          shield    → handslotl  (KayKit 네이티브 Round_Shield 정착 변환: t(0,0.0170,0.1559) · 무회전)
          accessory → 몸통/등/머리 뼈 (chest/spine/back/head, 없으면 hero root 폴백) + 아이템별 오프셋
        · 무기·방패 장착 중에는 그 손의 기존 무기/방패 노드(held_prop·held_prop_v134*·내장 메시)를 숨기고,
          해제·교체 시 원래 visible 상태를 그대로 복원한다. (장식 슬롯은 기존 노드를 건드리지 않는다)
     4) Box3 자동 정규화 — 로드한 GLTF 원본 바운딩 maxDim = 슬롯/아이템별 목표 월드 크기(m),
        그립 비율 지점을 원점으로 피벗 정렬. 뼈 월드 스케일 역수 홀더로 월드 미터 스케일 보정.
     5) 메모리 — 인스턴스마다 지오메트리·재질을 clone 하고 해제/교체/재구축 시 dispose.
        공유 캐시(gltf.scene)는 절대 변조·dispose 하지 않는다.
     6) latest-wins 토큰 — 슬롯별 요청 토큰으로 급속 교체·재구축 중 늦게 도착한 로드는 버린다(중복 부착 0).
     7) plaza / forest / medieval / city 테마 전환(cpl:world · KayKitWorlds)과 무관 — 히어로 뼈만 다룬다.
   공개 API — window.WardrobeAttach (별칭 CPL.WardrobeAttach · CPL.V155WardrobeAttach)
     version · name · SLOTS · stats · TARGET_SIZE · GRIP
     applySlot(slot,id) (별칭 attachSlot) · detachSlot(slot) · detachAll() · syncNow() (별칭 syncFromWardrobe·reattach)
     hookBuild() · hookRefreshHero() · hookLoad() · bindEvents() · boot()
     inspect() · getAttachment(slot) · sizeFor(item,slot) · gripFor(item,slot) · resolveHero()
   ───────────────────────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 155;
var NAME = 'WardrobeAttach';
var HOLDER_PREFIX = 'v155wa_';
var PACK_PREFIX = 'assets/models/kaykit/';
var SLOTS = ['weapon', 'shield', 'accessory'];

/* ================================================================ 0) 정규화 목표 크기(m) · 그립 비율
   KayKit Adventurers 원본 비율(네이티브 단위 × 히어로 스케일 ≈ 0.62)을 유지한 월드 미터 값.
   카탈로그에만 있는 미지 아이템은 슬롯 기본값으로 폴백한다. */
var TARGET_SIZE = {
  /* 무기 12 */
  sword_1handed: 1.10, sword_2handed: 1.47, sword_2handed_color: 1.47,
  axe_1handed: 0.78, axe_2handed: 1.07, dagger: 0.75,
  crossbow_1handed: 0.76, crossbow_2handed: 0.89,
  staff: 1.33, wand: 0.60, arrow: 0.47, arrow_bundle: 0.45,
  /* 방패 9 */
  shield_badge: 0.63, shield_badge_color: 0.63,
  shield_round: 0.55, shield_round_barbarian: 0.55, shield_round_color: 0.55,
  shield_spikes: 0.64, shield_spikes_color: 0.64,
  shield_square: 0.74, shield_square_color: 0.74,
  /* 액세서리 6 */
  quiver: 0.58, spellbook_closed: 0.35, spellbook_open: 0.51,
  smokebomb: 0.26, mug_empty: 0.33, mug_full: 0.34
};
var SLOT_DEFAULT_SIZE = { weapon: 1.00, shield: 0.62, accessory: 0.40 };
var SLOT_DEFAULT_GRIP = { weapon: 0.20, shield: 0.50, accessory: 0.50 };
var GRIP = {
  sword_1handed: 0.13, sword_2handed: 0.13, sword_2handed_color: 0.13,
  axe_1handed: 0.22, axe_2handed: 0.22, dagger: 0.17,
  crossbow_1handed: 0.50, crossbow_2handed: 0.50,
  staff: 0.22, wand: 0.26, arrow: 0.50, arrow_bundle: 0.50
};

/* 손뼈 부착 정착 변환 — KayKit 네이티브 리그(knight.glb)의 1H_Sword · Round_Shield 노드 값 그대로 */
var HAND_ATTACH = {
  weapon: { names: ['handslotr', 'handslot.r', 'handr', 'hand.r'], pos: [0, 0.0333, 0], rot: [0, Math.PI, 0], fallbackPos: [0.32, 0.68, 0.16], propKey: 'prop' },
  shield: { names: ['handslotl', 'handslot.l', 'handl', 'hand.l'], pos: [0, 0.0170, 0.1559], rot: [0, 0, 0], fallbackPos: [-0.32, 0.68, 0.16], propKey: 'shieldProp' }
};
/* 액세서리 — 몸통/등/머리 뼈 + 월드 미터 오프셋(뼈 로컬 = 오프셋 / 뼈 월드 스케일) */
var ACC_ATTACH = {
  quiver:           { bones: ['chest', 'spine', 'back'], pos: [0, 0.08, -0.22], rot: [0, Math.PI, 0] },
  spellbook_closed: { bones: ['spine', 'chest'],        pos: [0.17, -0.02, 0.04], rot: [0, 0, 0] },
  spellbook_open:   { bones: ['spine', 'chest'],        pos: [0.17, -0.02, 0.04], rot: [0, 0, 0] },
  smokebomb:        { bones: ['spine', 'chest'],        pos: [0.16, -0.08, 0.02], rot: [0, 0, 0] },
  mug_empty:        { bones: ['spine', 'chest'],        pos: [-0.18, -0.04, 0.02], rot: [0, 0, 0] },
  mug_full:         { bones: ['spine', 'chest'],        pos: [-0.18, -0.04, 0.02], rot: [0, 0, 0] },
  _default:         { bones: ['chest', 'spine', 'back', 'head'], pos: [0, -0.02, -0.20], rot: [0, 0, 0] }
};
var FALLBACK_ROOT_POS = { weapon: [0.32, 0.68, 0.16], shield: [-0.32, 0.68, 0.16], accessory: [0.18, 0.92, -0.15] };
var FALLBACK_ROOT_ROT = { weapon: [0, Math.PI, 0], shield: [0, 0, 0], accessory: [0, 0, 0] };

var stats = {
  boots: 0, events: 0, hooks: 0, rebuilds: 0, refreshes: 0, loads: 0, fallbackLoads: 0, loadFails: 0,
  attaches: 0, detaches: 0, superseded: 0, staleHero: 0, hiddenNodes: 0, restored: 0, disposedGeos: 0,
  disposedMats: 0, pending: 0, errors: 0, subscribes: 0
};
var _state = { weapon: null, shield: null, accessory: null };
var _token = { weapon: 0, shield: 0, accessory: 0 };
var _bound = false, _booted = false, _subscribed = false, _unsub = null;
var _lastEventKey = '', _lastEventAt = 0;

function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function isSlot(s) { return s === 'weapon' || s === 'shield' || s === 'accessory'; }
function copyStats() { var o = {}; for (var k in stats) if (own(stats, k)) o[k] = stats[k]; return o; }
function three() { return root.THREE || null; }
function ward() { return (root.Wardrobe || D.Wardrobe || D.V153Wardrobe || null); }

/* ================================================================ 1) 히어로 · 뼈 탐색 */
function resolveHero() {
  var W = D.W;
  var h = null;
  try { h = (W && W.field && W.field.hero) || null; } catch (e) { h = null; }
  if (!h) return null;
  if (!h.group && !h.model) return null;
  return h;
}
function modelOf(hero) { return hero ? (hero.model || null) : null; }
function findBone(hero, names) {
  if (!hero || !names) return null;
  var m = modelOf(hero);
  var i, o;
  if (m && typeof m.getObjectByName === 'function') {
    for (i = 0; i < names.length; i++) {
      try { o = m.getObjectByName(names[i]); } catch (e) { o = null; }
      if (o) return o;
    }
  }
  /* 모델 탐색 실패 시 hero API 직접 참조 폴백 */
  if (names[0] === 'handslotr' || names[0] === 'handslot.r') return hero.boneR || hero.boneRight || null;
  if (names[0] === 'handslotl' || names[0] === 'handslot.l') return hero.boneL || hero.boneLeft || null;
  return null;
}
function worldScaleOf(obj) {
  var T = three();
  if (!obj) return 1;
  try {
    if (typeof obj.getWorldScale === 'function' && T && typeof T.Vector3 === 'function') {
      var v = new T.Vector3();
      obj.getWorldScale(v);
      var s = Math.max(Math.abs(v.x) || 0, Math.abs(v.y) || 0, Math.abs(v.z) || 0);
      if (isFinite(s) && s > 0.0001) return s;
    }
    if (obj.matrixWorld && typeof obj.matrixWorld.getMaxScaleOnAxis === 'function') {
      var s2 = obj.matrixWorld.getMaxScaleOnAxis();
      if (isFinite(s2) && s2 > 0.0001) return s2;
    }
  } catch (e) {}
  return 1;
}

/* ================================================================ 2) 크기 · 그립 설정 */
function sizeFor(item, slot) {
  var id = (item && item.id != null) ? String(item.id) : '';
  if (id && own(TARGET_SIZE, id)) return TARGET_SIZE[id];
  var s = slot || (item && item.slot);
  return own(SLOT_DEFAULT_SIZE, s) ? SLOT_DEFAULT_SIZE[s] : 1.0;
}
function gripFor(item, slot) {
  var id = (item && item.id != null) ? String(item.id) : '';
  if (id && own(GRIP, id)) return GRIP[id];
  var s = slot || (item && item.slot);
  return own(SLOT_DEFAULT_GRIP, s) ? SLOT_DEFAULT_GRIP[s] : 0.5;
}

/* ================================================================ 3) 인스턴스 구성 — clone · Box3 정규화 · dispose 소유권 */
function buildInstance(T, gltf, item, slot) {
  var src = gltf && (gltf.scene || gltf);
  if (!src || typeof src.clone !== 'function') return null;
  var root = src.clone(true);
  var ownedGeos = [], ownedMats = [];
  try {
    root.traverse(function (o) {
      if (!o || !(o.isMesh || o.isSkinnedMesh)) return;
      o.frustumCulled = false;
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.geometry && typeof o.geometry.clone === 'function') {
        try { o.geometry = o.geometry.clone(); ownedGeos.push(o.geometry); } catch (e) {}
      }
      if (o.material) {
        if (Array.isArray(o.material)) {
          var arr = [];
          for (var i = 0; i < o.material.length; i++) {
            var m = o.material[i];
            if (m && typeof m.clone === 'function') { var cm = m.clone(); ownedMats.push(cm); arr.push(cm); }
            else arr.push(m);
          }
          o.material = arr;
        } else if (typeof o.material.clone === 'function') {
          var c1 = o.material.clone(); ownedMats.push(c1); o.material = c1;
        }
      }
    });
  } catch (e) {
    stats.errors++;
  }
  var box = null, size = null, ctr = null;
  try {
    if (typeof root.updateMatrixWorld === 'function') root.updateMatrixWorld(true);
    box = new T.Box3().setFromObject(root);
    size = box.getSize(new T.Vector3());
    ctr = box.getCenter(new T.Vector3());
  } catch (e2) { box = null; }
  var md = 1, k = 1, pivotX = 0, pivotY = 0, pivotZ = 0;
  var target = sizeFor(item, slot), grip = gripFor(item, slot);
  if (box && size && ctr && md > 0) {
    var empty = (typeof box.isEmpty === 'function') ? box.isEmpty() : false;
    if (!empty && isFinite(size.x) && isFinite(size.y) && isFinite(size.z)) {
      md = Math.max(size.x, size.y, size.z) || 1;
      k = target / md;
      pivotX = ctr.x; pivotZ = ctr.z;
      pivotY = box.min.y + size.y * grip;
    } else {
      md = 1; k = 1; pivotX = 0; pivotY = 0; pivotZ = 0;
    }
  }
  try {
    if (root.scale && typeof root.scale.setScalar === 'function') root.scale.setScalar(k);
    if (root.position && typeof root.position.set === 'function') root.position.set(-pivotX * k, -pivotY * k, -pivotZ * k);
  } catch (e3) {}
  var inst = null;
  try { inst = new T.Group(); } catch (e4) { inst = root; }
  inst.name = 'v155wa_inst_' + (slot || '') + '_' + ((item && item.id) || '');
  inst.userData = { v155wa: true, slot: slot, id: (item && item.id) || null, target: target, grip: grip, nativeMax: md, scale: k };
  if (inst !== root) inst.add(root);
  return {
    inst: inst, ownedGeos: ownedGeos, ownedMats: ownedMats,
    scale: k, nativeMax: md, target: target,
    nativeSize: size ? { x: size.x, y: size.y, z: size.z } : null
  };
}

function disposeRecord(rec) {
  if (!rec) return 0;
  var n = 0, i;
  try {
    if (rec.ownedGeos) {
      for (i = 0; i < rec.ownedGeos.length; i++) {
        try { if (rec.ownedGeos[i] && typeof rec.ownedGeos[i].dispose === 'function') { rec.ownedGeos[i].dispose(); stats.disposedGeos++; n++; } } catch (e) {}
      }
    }
    if (rec.ownedMats) {
      for (i = 0; i < rec.ownedMats.length; i++) {
        try { if (rec.ownedMats[i] && typeof rec.ownedMats[i].dispose === 'function') { rec.ownedMats[i].dispose(); stats.disposedMats++; n++; } } catch (e) {}
      }
    }
  } catch (e) {}
  rec.ownedGeos = []; rec.ownedMats = [];
  return n;
}

/* ================================================================ 4) 기존 무기/방패 숨김 · 복원 */
function hideExisting(bone) {
  var hidden = [];
  if (!bone || !bone.children) return hidden;
  var kids = bone.children.slice();
  for (var i = 0; i < kids.length; i++) {
    var ch = kids[i];
    if (!ch) continue;
    if (ch.userData && ch.userData.v155wa) continue;
    var prev = (ch.visible !== false);
    hidden.push({ node: ch, prev: prev, name: ch.name || ch.type || '' });
    try { ch.visible = false; } catch (e) {}
    stats.hiddenNodes++;
  }
  return hidden;
}
function hideHeroProp(hero, slot) {
  var hidden = [];
  if (!hero) return hidden;
  var cfg = HAND_ATTACH[slot];
  var node = cfg ? hero[cfg.propKey] : null;
  if (node && !(node.userData && node.userData.v155wa)) {
    var prev = (node.visible !== false);
    hidden.push({ node: node, prev: prev, name: node.name || node.type || cfg.propKey });
    try { node.visible = false; } catch (e) {}
    stats.hiddenNodes++;
  }
  return hidden;
}
function restoreHidden(rec) {
  if (!rec || !rec.hidden || !rec.hidden.length) return 0;
  var n = 0;
  for (var i = 0; i < rec.hidden.length; i++) {
    var h = rec.hidden[i];
    if (!h || !h.node) continue;
    try { h.node.visible = !!h.prev; n++; stats.restored++; } catch (e) {}
  }
  return n;
}

/* ================================================================ 5) 부착 대상 결정 */
function resolveTarget(T, hero, slot, item) {
  var id = (item && item.id != null) ? String(item.id) : '';
  var root = hero.group || hero.model || null;
  if (slot === 'weapon' || slot === 'shield') {
    var cfg = HAND_ATTACH[slot];
    var bone = findBone(hero, cfg.names);
    if (bone) {
      return { bone: bone, boneName: bone.name || cfg.names[0], pos: cfg.pos.slice(), posUnit: 'bone', rot: cfg.rot.slice(), root: root };
    }
    return {
      bone: null, boneName: 'root', root: root,
      pos: FALLBACK_ROOT_POS[slot].slice(), posUnit: 'root', rot: FALLBACK_ROOT_ROT[slot].slice()
    };
  }
  /* accessory — 몸통/등/머리 뼈 → 없으면 hero root */
  var spec = (id && own(ACC_ATTACH, id)) ? ACC_ATTACH[id] : ACC_ATTACH._default;
  for (var i = 0; i < spec.bones.length; i++) {
    var bn = spec.bones[i];
    var b = findBone(hero, [bn]);
    if (b) return { bone: b, boneName: b.name || bn, pos: spec.pos.slice(), posUnit: 'meter', rot: spec.rot.slice(), root: root };
  }
  return {
    bone: null, boneName: 'root', root: root,
    pos: FALLBACK_ROOT_POS.accessory.slice(), posUnit: 'root', rot: FALLBACK_ROOT_ROT.accessory.slice()
  };
}

/* ================================================================ 6) 모델 로드 — KayKitCatalog 캐시 우선 · 자체 GLTFLoader 폴백 */
function loadItemModel(item, cb) {
  var KC = root.KayKitCatalog;
  if (KC && typeof KC.loadModel === 'function') {
    try {
      var p = KC.loadModel(item);
      if (p && typeof p.then === 'function') {
        stats.loads++;
        p.then(function (g) { cb(null, g); }, function (e) { cb(e || new Error('wardrobe load failed')); });
        return 'catalog';
      }
    } catch (e1) { /* 폴백 로더로 */ }
  }
  try {
    var T = three();
    if (!T || typeof T.GLTFLoader !== 'function' || !item || !item.file) {
      cb(new Error('no loader'));
      return 'none';
    }
    var url = item.path || (PACK_PREFIX + item.file);
    stats.loads++; stats.fallbackLoads++;
    new T.GLTFLoader().load(url, function (g) { cb(null, g); }, undefined, function (err) { cb(err || new Error('load failed ' + url)); });
    return 'gltf';
  } catch (e2) { cb(e2 || new Error('load threw')); return 'none'; }
}

/* ================================================================ 7) 부착 / 해제 */
function detachSlot(slot, opts) {
  opts = opts || {};
  if (!isSlot(slot)) return false;
  if (!opts.keepToken) _token[slot] = (_token[slot] || 0) + 1;
  var rec = _state[slot];
  if (!rec) return false;
  _state[slot] = null;
  try { if (rec.holder && rec.holder.parent && typeof rec.holder.parent.remove === 'function') rec.holder.parent.remove(rec.holder); } catch (e) {}
  disposeRecord(rec);
  restoreHidden(rec);
  rec.holder = null; rec.inst = null; rec.bone = null; rec.parentRef = null; rec.hidden = [];
  stats.detaches++;
  return true;
}
function detachAll() {
  var n = 0;
  for (var i = 0; i < SLOTS.length; i++) if (detachSlot(SLOTS[i])) n++;
  return n;
}

function applySlot(slot, id) {
  if (!isSlot(slot)) return { ok: false, reason: 'unknown-slot', slot: slot };
  var key = (id === null || id === undefined || id === '') ? null : String(id);
  var token = ++_token[slot];
  detachSlot(slot, { keepToken: true });
  if (!key) return { ok: true, action: 'detach', slot: slot };
  var hero = resolveHero();
  if (!hero) { stats.pending++; return { ok: false, reason: 'no-hero', slot: slot, id: key }; }
  var Wd = ward();
  var item = null;
  try { if (Wd && typeof Wd.getItem === 'function') item = Wd.getItem(slot, key); } catch (e) { item = null; }
  if (!item) {
    item = { slot: slot, id: key, file: 'adventurers/' + key + '.gltf', path: PACK_PREFIX + 'adventurers/' + key + '.gltf' };
  }
  if (!item.slot) item.slot = slot;
  var src = loadItemModel(item, function (err, gltf) {
    if (_token[slot] !== token) { stats.superseded++; return; }
    var heroNow = resolveHero();
    if (!heroNow || heroNow !== hero) { stats.superseded++; stats.staleHero++; return; }
    if (err || !gltf) { stats.loadFails++; return; }
    attachModel(slot, key, item, heroNow, gltf, token);
  });
  return { ok: true, action: 'loading', slot: slot, id: key, source: src };
}

function attachModel(slot, id, item, hero, gltf, token) {
  var T = three();
  if (!T) { stats.errors++; return false; }
  var built = buildInstance(T, gltf, item, slot);
  if (!built || !built.inst) { stats.errors++; return false; }
  var target = resolveTarget(T, hero, slot, item);
  var holder = null;
  try { holder = new T.Group(); } catch (e) { disposeRecord({ ownedGeos: built.ownedGeos, ownedMats: built.ownedMats }); stats.errors++; return false; }
  holder.name = HOLDER_PREFIX + slot + '_' + id;
  holder.userData = { v155wa: true, slot: slot, id: id };
  var hidden = [];
  var parentRef = null, boneName = target.boneName, fallback = false;
  try {
    if (target.bone) {
      var ws = worldScaleOf(target.bone);
      holder.scale.setScalar(1 / Math.max(0.0001, ws));
      if (target.posUnit === 'meter') holder.position.set(target.pos[0] / ws, target.pos[1] / ws, target.pos[2] / ws);
      else holder.position.set(target.pos[0], target.pos[1], target.pos[2]);
      holder.rotation.set(target.rot[0], target.rot[1], target.rot[2]);
      target.bone.add(holder);
      parentRef = target.bone;
      if (slot === 'weapon' || slot === 'shield') hidden = hideExisting(target.bone);
    } else {
      fallback = true;
      var rootObj = target.root;
      if (!rootObj) { disposeRecord({ ownedGeos: built.ownedGeos, ownedMats: built.ownedMats }); stats.errors++; return false; }
      holder.scale.setScalar(1);
      if (target.posUnit === 'root') holder.position.set(target.pos[0], target.pos[1], target.pos[2]);
      else holder.position.set(target.pos[0], target.pos[1], target.pos[2]);
      holder.rotation.set(target.rot[0], target.rot[1], target.rot[2]);
      rootObj.add(holder);
      parentRef = rootObj;
      if (slot === 'weapon' || slot === 'shield') hidden = hideHeroProp(hero, slot);
    }
    holder.add(built.inst);
  } catch (e2) {
    try { if (holder.parent) holder.parent.remove(holder); } catch (e3) {}
    disposeRecord({ ownedGeos: built.ownedGeos, ownedMats: built.ownedMats });
    stats.errors++;
    return false;
  }
  _state[slot] = {
    slot: slot, id: id, item: item, hero: hero, holder: holder, inst: built.inst,
    bone: target.bone || null, boneName: boneName, parentRef: parentRef, fallback: fallback,
    hidden: hidden, ownedGeos: built.ownedGeos, ownedMats: built.ownedMats,
    scale: built.scale, target: built.target, token: token, at: Date.now()
  };
  stats.attaches++;
  return true;
}

/* ================================================================ 8) 저장 장착 상태 동기화 */
function equippedFromWardrobe() {
  var Wd = ward();
  var eq = { weapon: null, shield: null, accessory: null };
  if (Wd && typeof Wd.getEquipped === 'function') {
    try { var g = Wd.getEquipped(); if (g) eq = g; } catch (e) {}
  } else {
    try {
      var g2 = D.game && D.game.wardrobe;
      if (g2) eq = g2;
    } catch (e2) {}
  }
  return {
    weapon: (typeof eq.weapon === 'string' && eq.weapon) ? eq.weapon : null,
    shield: (typeof eq.shield === 'string' && eq.shield) ? eq.shield : null,
    accessory: (typeof eq.accessory === 'string' && eq.accessory) ? eq.accessory : null
  };
}
function isAlive(rec, hero) {
  if (!rec || !rec.holder) return false;
  if (rec.hero !== hero) return false;
  if (rec.holder.parent !== rec.parentRef) return false;
  return true;
}
function syncNow() {
  var hero = resolveHero();
  var eq = equippedFromWardrobe();
  var out = { hero: !!hero, applied: [], detached: [], kept: [] };
  for (var i = 0; i < SLOTS.length; i++) {
    var slot = SLOTS[i];
    var want = eq[slot];
    var cur = _state[slot];
    if (!want) {
      if (cur) { detachSlot(slot); out.detached.push(slot); }
      continue;
    }
    if (cur && cur.id === want && isAlive(cur, hero)) { out.kept.push(slot); continue; }
    if (cur) out.detached.push(slot);
    var r = applySlot(slot, want);
    out.applied.push({ slot: slot, id: want, ok: !!(r && r.ok) });
  }
  return out;
}

/* ================================================================ 9) 이벤트 구독 — cpl:wardrobe (+ subscribe 폴백) */
function handleDetail(detail) {
  if (!detail || typeof detail !== 'object') { syncNow(); return; }
  var key = String(detail.action || '') + '|' + String(detail.slot || '') + '|' + String(detail.id || '') + '|' + String(detail.at || '');
  var now = Date.now();
  if (key === _lastEventKey && (now - _lastEventAt) < 30) return; /* 이벤트+구독 중복 전달 1회만 */
  _lastEventKey = key; _lastEventAt = now;
  stats.events++;
  var act = detail.action || '';
  var slot = detail.slot || '';
  if (act === 'equip') {
    if (isSlot(slot)) applySlot(slot, detail.id);
    else syncNow();
  } else if (act === 'unequip') {
    if (slot === 'all') {
      var eq = equippedFromWardrobe();
      for (var i = 0; i < SLOTS.length; i++) if (!eq[SLOTS[i]]) detachSlot(SLOTS[i]);
      syncNow();
    } else if (isSlot(slot)) {
      /* 해제(또는 null 장착) — 저장 상태를 다시 읽어 확실히 비운다 */
      applySlot(slot, null);
      var eq2 = equippedFromWardrobe();
      if (eq2[slot]) applySlot(slot, eq2[slot]);
    } else syncNow();
  } else syncNow();
}
function onWardrobeEvent(ev) {
  try { handleDetail(ev && ev.detail); } catch (e) { stats.errors++; }
}
function bindEvents() {
  if (_bound) return true;
  try {
    if (typeof root.addEventListener === 'function') {
      root.addEventListener('cpl:wardrobe', onWardrobeEvent);
      _bound = true;
    }
  } catch (e) {}
  if (!_bound) {
    var Wd = ward();
    if (Wd && typeof Wd.subscribe === 'function' && !_subscribed) {
      try {
        _unsub = Wd.subscribe(function (detail) { try { handleDetail(detail); } catch (e2) { stats.errors++; } });
        _subscribed = true; _bound = true; stats.subscribes++;
      } catch (e3) {}
    }
  }
  return _bound;
}

/* ================================================================ 10) 씬 재구축 · 직업 변경 · 로드 훅 */
function onHeroChanged() {
  try { syncNow(); } catch (e) { stats.errors++; }
}
function hookBuild() {
  var W = D.W;
  if (!W || typeof W.buildFieldScene !== 'function' || W.buildFieldScene.__v155waHooked) return false;
  var orig = W.buildFieldScene;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    stats.rebuilds++;
    onHeroChanged();
    return r;
  };
  wrapped.__v155waHooked = true;
  wrapped.__v155waOrig = orig;
  W.buildFieldScene = wrapped;
  stats.hooks++;
  return true;
}
function hookRefreshHero() {
  var W = D.W;
  if (!W || typeof W.refreshFieldHero !== 'function' || W.refreshFieldHero.__v155waHooked) return false;
  var orig = W.refreshFieldHero;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    stats.refreshes++;
    onHeroChanged();
    return r;
  };
  wrapped.__v155waHooked = true;
  wrapped.__v155waOrig = orig;
  W.refreshFieldHero = wrapped;
  stats.hooks++;
  return true;
}
function hookLoad() {
  if (typeof D.load !== 'function' || D.load.__v155wa) return false;
  var orig = D.load;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { syncNow(); } catch (e) { stats.errors++; }
    return r;
  };
  wrapped.__v155wa = true;
  wrapped.__v155waOrig = orig;
  D.load = wrapped;
  stats.hooks++;
  return true;
}

/* ================================================================ 11) 부팅 · 상태 점검 */
function boot() {
  hookBuild();
  hookRefreshHero();
  hookLoad();
  bindEvents();
  try { syncNow(); } catch (e) { stats.errors++; }
  if (!_booted) { _booted = true; stats.boots++; }
  return true;
}
function inspect() {
  var out = { version: VERSION, name: NAME, boots: stats.boots, stats: copyStats(), slots: {} };
  for (var i = 0; i < SLOTS.length; i++) {
    var slot = SLOTS[i], rec = _state[slot];
    if (!rec) { out.slots[slot] = null; continue; }
    out.slots[slot] = {
      id: rec.id, bone: rec.boneName, fallback: !!rec.fallback,
      holder: rec.holder ? rec.holder.name : null,
      parent: rec.holder && rec.holder.parent ? (rec.holder.parent.name || rec.holder.parent.type || 'parent') : null,
      attached: !!(rec.holder && rec.parentRef && rec.holder.parent === rec.parentRef),
      hidden: rec.hidden.map(function (h) { return { name: h.name, prev: h.prev }; }),
      hiddenCount: rec.hidden.length,
      scale: rec.scale, target: rec.target
    };
  }
  return out;
}
function getAttachment(slot) { return isSlot(slot) ? _state[slot] : null; }

/* ================================================================ 12) 공개 API */
var API = {
  version: VERSION,
  name: NAME,
  SLOTS: SLOTS.slice(),
  HOLDER_PREFIX: HOLDER_PREFIX,
  TARGET_SIZE: TARGET_SIZE,
  GRIP: GRIP,
  stats: stats,
  applySlot: applySlot,
  attachSlot: applySlot,
  detachSlot: detachSlot,
  detachAll: detachAll,
  syncNow: syncNow,
  syncFromWardrobe: syncNow,
  reattach: syncNow,
  hookBuild: hookBuild,
  hookRefreshHero: hookRefreshHero,
  hookLoad: hookLoad,
  bindEvents: bindEvents,
  boot: boot,
  inspect: inspect,
  getAttachment: getAttachment,
  sizeFor: sizeFor,
  gripFor: gripFor,
  resolveHero: resolveHero
};
root.WardrobeAttach = API;
D.WardrobeAttach = API;
D.V155WardrobeAttach = API;

/* ---- 배선은 스크립트 실행 즉시(다른 모듈이 씬을 만들기 전) + 준비되면 부팅 ---- */
try { hookBuild(); } catch (e) {}
try { hookRefreshHero(); } catch (e) {}
try { hookLoad(); } catch (e) {}
try { bindEvents(); } catch (e) {}
try {
  var doc0 = root.document;
  if (!doc0) { boot(); }
  else if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
  else boot();
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

;
