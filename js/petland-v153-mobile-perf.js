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
