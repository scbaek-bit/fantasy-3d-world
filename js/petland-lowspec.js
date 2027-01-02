/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v126 — 저사양·예산폰 60fps 최적화 모듈 (window.CPL_LOWSPEC) — 그래픽 '높음' DPR 2.5 선명화
   petland-world.js 바로 다음에 드롭인(다른 파일 수정 0). 제공 기능:
   1) 하드웨어 자동 감지 → ultra(초절약) / low / mid / high 초기 등급
      · deviceMemory · hardwareConcurrency · iOS Safari · 저사양 GPU(Adreno 3xx/4xx/50x, Mali-4xx/T7xx/T8xx/G31/G51, PowerVR, SwiftShader)
      · 정상 실행 중인 모바일은 ultra/low 오판 없이 mid(medium)~high — 모바일 예비점수 제거, 4코어·4GB 를 저사양으로 몰지 않음
      · ultra 프리셋: DPR 1.0(★선명 하한) · 실시간 그림자 OFF · 파티클 0.4× · 안개/시야 거리 단축(원경 컬링) · 2D 효과/장식 밀도 0.5×
        (W.particleScale 을 FX.boom·3D 파티클 이미터가 읽으므로 2D 캔버스 효과 밀도도 자동 감축. W.decoScale·W.fxScale 도 노출)
   2) 동적 해상도 스케일링(DRS) — 2초 롤링 평균 FPS + 히스테리시스(핑퐁 방지)
      · ★ v114: 실기기 기본 해상도 하한 minDpr = DPR 1.0 고정 — 갤럭시 디테일(모자·이펙트)이 계단처럼 뭉개지지 않는다
      · <25fps 가 5초 연속 이어지는 '진짜 저사양'일 때만 단계적 하향: 1.0 → 0.90 → 0.85 (그 아래 없음)
      · ≥56fps 6초 연속 → 1단계 상향(등급 최대까지 복귀) · 실제 값이 바뀔 때만 renderer.setPixelRatio 호출
      · ★ v126 DPR 사다리 [0.85, 0.90, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5]
        - v151(#66638) 모바일 화질 복구: high = 모바일 2.25 / 데스크톱 2.0 · mid = 1.75 (모바일·데스크톱 공통)
        - high(수동 고정·고사양 자동): min(devicePixelRatio, 모바일 2.25 · 데스크톱 2.0) 즉시 적용 · 수동 고정 시 DRS 정지
        - mid(수동·중급 자동): min(devicePixelRatio || 1.75, 1.75) — v151: 1.5→1.75 선명도 복구
        - low / ultra: 기존 1.0 하한 유지(프리셋은 1.0, 0.85 는 자동 DRS 의 <25fps 5초 비상 단계에서만)
        - v144 모바일 그림자 스로틀: shadowMap.autoUpdate=false + 10Hz needsUpdate(씬 전환·dirty 시 즉시) — 매 프레임 shadow pass 제거
      · W.setQuality('auto'|'low'|'mid'|'high'|'ultra', 별칭 'medium') 완전 호환
      · 수동 고정(low/mid/high/ultra) 시 DRS 자동 정지 — setGraphics 수동 제어 100% 유지
      · ★ v126 high 텍스처 선명도: renderer.capabilities.getMaxAnisotropy() 확인 → W.tex·W.shadowTex 의 anisotropy = Math.min(8, max) 1회 적용(헬퍼, 실패해도 무해)
   3) GC·백그라운드·메모리 보호 가드
      · visibilitychange hidden: 렌더 호출 차단 + FPS 창 초기화 · 페이지 복귀 시 자동 재개
      · disposeObject(obj): geometry / material / 각종 map / ShaderMaterial uniforms / SkinnedMesh boneTexture 안전 재귀 해제
      · 힙 압박(performance.memory) 은 1.0 위에서만(1.25·1.5 → 1.0) 1단계 하향 — 선명 하한 아래로 내리지 않음 · 매 프레임 경로 할당 0(고정 Float64Array 링 버퍼)
   4) 진단: window.CPL_LOWSPEC.status() → { tier, dpr, minDpr, avgFps, shadowOn, particleScale, reason, ... }
   통합(1줄): <script src="js/petland-lowspec.js?v=173"></script> 를 petland-world.js <script> 바로 다음에 추가 */
window.CPL = window.CPL || {};
(function (D) {
'use strict';
if (window.CPL_LOWSPEC && window.CPL_LOWSPEC.ready) return; /* 중복 로드 가드(이중 래핑 방지) */

var VERSION = 'v144-lowspec-mobile-60fps-1';
var W = D.W;

/* ---------- 상수 (테스트/튜닝용으로 _internals 에도 노출) ---------- */
/* v114: 사다리에 0.90 을 추가하고 기본 하한을 DPR 1.0(CRISP_IDX)으로 고정.
   0.90·0.85 는 진짜 <25fps 5초 연속일 때만 1단계씩 내려가는 '비상 단계'.
   v126: 고해상도 폰(갤럭시 DPR 2.625~3.0)에서 '높음'이 1.5 에 묶여 뿌옇던 문제 — 사다리를 1.75·2.0·2.5 까지 확장.
   high = 2.5(인덱스 7) · mid = 1.75(인덱스 5) · low/ultra = 1.0(인덱스 2) 유지. */
var DPR_STEPS = [0.85, 0.90, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5];  /* DRS 사다리(오름차순 인덱스 0..7) */
var CRISP_IDX = 2;                                             /* index 2 = DPR 1.0 — 실기기 선명 하한 */
var DPR_MIN_CRISP = DPR_STEPS[CRISP_IDX];
var DPR_MAX_HIGH_MOBILE = 2.25;                                /* v151(#66638): 모바일 '높음' 상한 1.75→2.25 — 최신 갤럭시(QHD+ 2.625) 선명도 복구 */
var DPR_MAX_HIGH_DESKTOP = 2.0;                                /* v144: 데스크톱 '높음' 상한 — 2.5 → 2.0 */
var DPR_MAX_HIGH = DPR_MAX_HIGH_DESKTOP;                       /* v144: 현재 기기의 '높음' 상한 (syncDprCaps 가 모바일 2.25 / 데스크톱 2.0 로 갱신) */
var DPR_MAX_MID = 1.75;                                        /* v151(#66638): '중간' 상한 1.5→1.75 — 뿌옇던 모바일 화질 복구 */
var TIER_BASE_IDX = { ultra: 2, low: 2, mid: 4, high: 6 };     /* v144: 등급별 시작 DPR — ultra·low 1.0 · mid 1.5 · high 데스크톱 2.0 (모바일 1.75 는 syncDprCaps) */
var TIER_MAX_IDX  = { ultra: 2, low: 2, mid: 4, high: 6 };     /* v144: 등급별 상향 상한(초기값, syncDprCaps 가 기기별로 갱신) */
/* v144: 모바일 그림자 스로틀 설정 — 매 프레임 shadow pass 를 막고 mobileMs 주기로만 갱신 */
var SHADOW_THROTTLE = { enabled: true, mobileMs: 100 };
/* v149: 저사양/저FPS 그림자 갱신 주기 — low/ultra·비상 DPR·지속 저FPS 에서는 4Hz(250ms)로 절감 */
var SHADOW_LOW_MS = 250;
/* v149: 그림자 맵 해상도 상한 — 지속 저FPS 시 high 1024 → 512 (1/4 픽셀) 로 낮췄다가 회복 시 원복 */
var SHADOW_LOW_SIZE = 512;
var TIER_VIEW     = { ultra: 0.6, low: 0.8, mid: 1, high: 1 };  /* 안개·카메라 far 배율(원경 컬링) */
var TIER_DECO     = { ultra: 0.5, low: 0.75, mid: 1, high: 1 }; /* 2D 캔버스 효과·장식 밀도 배율 */
var ULTRA_PRESET  = { dpr: 1.0, shadow: false, shadowSize: 256, particle: 0.4 }; /* v114: DPR 1.0 선명 하한 */
var TUNE = {
  windowMs: 2000,          /* 2초 롤링 창 */
  evalMinSpanMs: 1000,     /* 창이 최소 1초 이상 차야 평균 FPS 판정 */
  severeFps: 25,           /* v114: < 25fps 가 … */
  severeHoldMs: 5000,      /* … 5초 연속 이어질 때만 1단계 하향(진짜 저사양) */
  highFps: 56,             /* ≥ 56fps 6초 연속 : 1단계 상향 (히스테리시스) */
  highHoldMs: 6000,
  cooldownMs: 4000,
  gapResetMs: 400,         /* 렌더 공백(모달·일시정지) → 창 초기화 */
  sampleCap: 512,
  skyFarGuard: 245,        /* 하늘 돔(반지름 220) 클리핑 방지 최소 far */
  memCheckMs: 5000,
  memPressure: 0.88,
  /* v149: DRS 상향 회복 히스테리시스 — 내려간 뒤 다시 빠르면 바로 올렸다가 또 내려가는 떨림(flap) 방지.
     상향 직후 flapWindowMs 안에 다시 하향되면 flapCount+1 → 다음 상향 요구 시간이 flapHoldStepMs 씩 늘어난다(최대 flapHoldMaxMs). */
  flapWindowMs: 12000,
  flapHoldStepMs: 6000,
  flapHoldMaxMs: 24000,
  /* v149: 지속 저FPS 상태(그림자 스로틀·해상도·FX 풀 50% 캡에 사용) — 진입/회복 모두 유예 시간으로 히스테리시스 */
  lowFpsTh: 42,
  lowFpsRecover: 52,
  lowFpsEnterMs: 2500,
  lowFpsExitMs: 4000
};
/* 저사양 GPU 패턴: Adreno 3xx/4xx/50x · Mali-4xx/T7xx/T8xx/G31/G51 · PowerVR · SwiftShader(소프트웨어) */
var GPU_LOW_RE = /(adreno[^0-9]{0,6}(?:3\d\d|4\d\d|50\d))|(mali[-\s]?4\d\d)|(mali[-\s]?t[78]\d\d)|(mali[-\s]?g(?:31|51)\b)|(powervr)|(swiftshader)|(llvmpipe)|(softpipe)|(basic render)/i;

/* ---------- 상태 ---------- */
var S = {
  ready: false,
  applying: false,
  mode: 'auto',
  tier: 'mid',
  stepIdx: 2,
  drsActive: false,
  avgFps: 0,
  reason: '',
  hwReason: '',
  hw: null,
  lastChangeAt: -1e9,
  highSince: 0,
  lastRenderAt: 0,
  hidden: false,
  bgSkipped: 0,
  drsChanges: 0,
  lastDrsReason: '',
  lastMemCheck: 0,
  memMB: 0,
  severeSince: 0,          /* v114: <25fps 연속 구간 시작 시각 */
  degraded: false,         /* v114: true = 선명 하한(1.0) 아래로 내려간 비상 상태(0.90/0.85) */
  anisoApplied: false,     /* v126: high 텍스처 anisotropy 1회 적용 완료 여부 */
  anisoTarget: 0,          /* v126: 적용한 anisotropy 값 */
  anisoCount: 0,           /* v126: anisotropy 를 올린 텍스처 수 */
  lastUpAt: -1e9,          /* v149: 마지막 DRS 상향 시각(떨림 판정) */
  flapCount: 0,            /* v149: 상향 직후 재하향 횟수 — 회복 요구 시간 연장 */
  lowFps: false,           /* v149: 지속 저FPS 상태(히스테리시스) */
  lowFpsSince: 0,
  goodFpsSince: 0,
  lowFpsSteps: 0,
  shadowInterval: 0,       /* v149: 현재 그림자 갱신 주기(ms) */
  shadowResBase: 0,        /* v149: 그림자 해상도 캡 적용 전 원본 */
  shadowResCap: 0          /* v149: 적용한 그림자 해상도 캡 */
};
/* FPS 링 버퍼 — 매 프레임 할당 0 (GC 가드) */
var tsBuf = new Float64Array(TUNE.sampleCap);
var tsHead = 0, tsLen = 0;
/* 씬/카메라별 base 값 추적 — 게임이 매 프레임/테마 전환으로 덮어써도 배율이 누적되지 않게 */
var fogRecs = new WeakMap();
var camRecs = new WeakMap();
var skyRecs = new WeakMap();

function nowMs() {
  try { if (typeof window !== 'undefined' && window.performance && window.performance.now) return window.performance.now(); } catch (e) {}
  try { if (typeof performance !== 'undefined' && performance.now) return performance.now(); } catch (e) {}
  return Date.now();
}
function fmt1(v) { return Math.round((+v || 0) * 10) / 10; }
function shortGpu(s) { s = String(s || ''); return s.length > 48 ? s.slice(0, 46) + '…' : s; }

/* ================================================================== 1) 하드웨어 감지 */
function readGpuString() {
  try {
    var r = W && W.renderer;
    if (!r) return '';
    var gl = (typeof r.getContext === 'function') ? r.getContext() : (r.context || null);
    if (!gl || typeof gl.getParameter !== 'function') return '';
    var ext = (typeof gl.getExtension === 'function') ? gl.getExtension('WEBGL_debug_renderer_info') : null;
    var s = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null;
    if (!s) s = gl.getParameter(gl.RENDERER);
    return String(s || '');
  } catch (e) { return ''; }
}

function collectEnv() {
  var nav = (typeof navigator !== 'undefined' && navigator) ? navigator : {};
  var ua = String(nav.userAgent || '');
  var platform = String(nav.platform || '');
  var maxTouch = nav.maxTouchPoints || 0;
  var isIOS = /iP(hone|ad|od)/.test(ua) || (platform === 'MacIntel' && maxTouch > 1);
  var isIOSSafari = isIOS && /Safari/i.test(ua) && !/(CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium)/i.test(ua);
  var coarse = false, innerW = 0;
  try { coarse = !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) {}
  try { innerW = (typeof window !== 'undefined' && window.innerWidth) || 0; } catch (e) {}
  return {
    deviceMemory: (typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0) ? nav.deviceMemory : null,
    hardwareConcurrency: (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0) ? nav.hardwareConcurrency : null,
    gpu: readGpuString(),
    userAgent: ua,
    isIOS: isIOS,
    isIOSSafari: isIOSSafari,
    mobile: coarse || (innerW > 0 && innerW < 900)
  };
}

/* env 를 직접 받는 순수 함수(단위 테스트용) → { tier, reason, score, ... } */
function detectHardware(env) {
  env = env || {};
  var mem = (typeof env.deviceMemory === 'number' && env.deviceMemory > 0) ? env.deviceMemory : null;
  var cores = (typeof env.hardwareConcurrency === 'number' && env.hardwareConcurrency > 0) ? env.hardwareConcurrency : null;
  var gpu = String(env.gpu || '');
  var iosSafari = !!env.isIOSSafari;
  var mobile = !!env.mobile;
  var m = GPU_LOW_RE.exec(gpu);
  var weakGpu = m ? String(m[0] || '').trim() : '';
  var reasons = [];
  var tier, score = 0;
  if (weakGpu) {
    tier = 'ultra'; reasons.push('저사양 GPU ' + weakGpu);
  } else if (mem != null && mem <= 2) {
    tier = 'ultra'; reasons.push('RAM ' + mem + 'GB');
  } else if (cores != null && cores <= 2) {
    tier = 'ultra'; reasons.push('CPU ' + cores + '코어');
  } else {
    if (mem != null) {
      if (mem <= 3) { score += 2; reasons.push('RAM ' + mem + 'GB'); }
      else if (mem <= 4) { score += 1; reasons.push('RAM ' + mem + 'GB'); }
      else if (mem >= 8) score -= 1;
    }
    if (cores != null) {
      if (cores <= 2) { score += 2; reasons.push('CPU ' + cores + '코어'); }
      else if (cores <= 4) { score += mobile ? 1 : 2; reasons.push('CPU ' + cores + '코어'); }
      else if (cores >= 8) score -= 1;
    }
    if (iosSafari) { score += 2; reasons.push('iOS Safari'); }
    else if (mobile) { reasons.push('모바일'); } /* v114: 모바일 +1 예비점수 제거 → ultra/low 오판 방지 */
    if (mobile) {
      /* v114: 모바일 기본 mid(medium)~high — 점수가 아주 나쁠 때만 low, ultra 는 GPU/RAM/코어 하드 플래그에서만 */
      if (score >= 3) tier = 'low';
      else if (score >= 0) tier = 'mid';
      else tier = 'high';
    } else {
      if (score >= 4) tier = 'ultra';
      else if (score >= 2) tier = 'low';
      else if (score >= 0) tier = 'mid';
      else tier = 'high';
    }
  }
  /* 저사양 하한: v114 — RAM ≤2GB 또는 2코어 이하만 low 상한 (3~4GB/4코어 모바일은 mid 유지 = 선명) */
  if (!weakGpu && (tier === 'mid' || tier === 'high') && ((mem != null && mem <= 2) || (cores != null && cores <= 2))) {
    tier = 'low'; reasons.push('저사양 하한 → low');
  }
  /* iOS Safari 상한 — 발열·메모리 보호: low 상한 (DPR 1.0 선명 · 그림자 OFF) */
  if (iosSafari && tier !== 'ultra' && tier !== 'low') { tier = 'low'; reasons.push('iOS Safari 상한'); }
  if (!reasons.length) reasons.push('기본값');
  var reason = 'hw[' + tier + '] ' + reasons.join(' · ') + (gpu ? ' [GPU ' + shortGpu(gpu) + ']' : '');
  return {
    tier: tier, reason: reason, score: score, gpu: gpu, weakGpu: weakGpu,
    deviceMemory: mem, hardwareConcurrency: cores, isIOSSafari: iosSafari, mobile: mobile
  };
}

/* ================================================================== 2) DRS (동적 해상도) */
function rawDeviceDpr() {
  try {
    var raw = (typeof window !== 'undefined' && window.devicePixelRatio) || 0;
    return (typeof raw === 'number' && raw > 0) ? raw : 0;
  } catch (e) { return 0; }
}
/* v126: 등급별 상한 — high min(dpr||2, 2.5) · mid min(dpr||1.5, 1.75) · low/ultra min(dpr||1, 1.0).
   사다리 인덱스(stepIdx)가 곧 상한이므로 DRS 하향도 그대로 적용된다. */
function computeTargetPr() {
  var raw = rawDeviceDpr();
  if (raw <= 0) raw = (S.tier === 'high') ? 2 : ((S.tier === 'mid') ? 1.5 : 1);  /* 기기값 없을 때 기본 */
  var cap = DPR_STEPS[S.stepIdx];
  if (S.tier === 'high' && cap > DPR_MAX_HIGH) cap = DPR_MAX_HIGH;
  else if (S.tier === 'mid' && cap > DPR_MAX_MID) cap = DPR_MAX_MID;
  /* v162(44252): 아케이드(러시) 대량 분대 중에는 최소 DPR 하한(W.arcadeMinDpr) 밑으로 내리지 않는다 —
     프레임이 떨어져도 해상도가 뭉개져 그래픽이 깨져 보이지 않게(성능은 이펙트 예산 상한으로 유지). */
  var _minArc = 0; try { if (W.arcade && W.arcade.active === 'rush') _minArc = +W.arcadeMinDpr || 0; } catch (e) {}
  if (_minArc > 0 && cap < _minArc) cap = _minArc;
  /* v171(44595): 러시 캔버스 DPR 상한(W.arcadeMaxDpr 1.5 · 저사양 1.0) — 프레임 끊김 완화 */
  var _maxArc = 0; try { if (W.arcade && W.arcade.active === 'rush') _maxArc = +W.arcadeMaxDpr || 0; } catch (e) {}
  if (_maxArc > 0 && cap > _maxArc) cap = Math.max(_minArc, _maxArc);
  return Math.min(raw, cap);
}
function currentPr() {
  try { var r = W.renderer; return (r && typeof r.getPixelRatio === 'function') ? (+r.getPixelRatio() || 0) : 0; } catch (e) { return 0; }
}
/* v144: DPR 값 → 사다리 인덱스(같거나 큰 첫 단계) */
function dprIdxOf(v) {
  for (var i = 0; i < DPR_STEPS.length; i++) { if (DPR_STEPS[i] >= v - 1e-6) return i; }
  return DPR_STEPS.length - 1;
}
/* v144: 모바일 기기 여부 — 하드웨어 감지 결과 우선, 없으면 petland-world 의 W.isMobile */
function isMobileDevice() {
  if (S.hw && typeof S.hw.mobile === 'boolean') return S.hw.mobile;
  return !!(W && W.isMobile);
}
/* v151(#66638): 기기별 DPR 상한 표를 갱신 — 모바일 high 2.25(idx 7, 상한 2.25) · 데스크톱 high 2.0(idx 6) · mid 1.75(idx 5) */
function syncDprCaps() {
  var mobile = isMobileDevice();
  DPR_MAX_HIGH = mobile ? DPR_MAX_HIGH_MOBILE : DPR_MAX_HIGH_DESKTOP;
  DPR_MAX_MID = 1.75;   /* v151: 1.5 → 1.75 */
  var hIdx = dprIdxOf(DPR_MAX_HIGH), mIdx = dprIdxOf(DPR_MAX_MID);
  TIER_BASE_IDX.high = hIdx; TIER_MAX_IDX.high = hIdx;
  TIER_BASE_IDX.mid = mIdx; TIER_MAX_IDX.mid = mIdx;
  return { mobile: mobile, highIdx: hIdx, midIdx: mIdx, dprMaxHigh: DPR_MAX_HIGH, dprMaxMid: DPR_MAX_MID };
}
/* v144: 모바일 그림자 스로틀 — renderer.shadowMap.autoUpdate=false + 10Hz needsUpdate
   (씬 전환 첫 프레임 · W._shadowDirty 시 즉시 갱신, 데스크톱은 기존 매 프레임 유지)
   v149: low/ultra·비상 DPR(degraded)·지속 저FPS(lowFps) 에서는 4Hz(250ms)로 추가 절감 — 데스크톱 고사양 정상 상태는 그대로 매 프레임(autoUpdate true) */
var shadowState = { lastScene: null, lastUpdateAt: 0, applied: false, updates: 0, skipped: 0 };
function shadowIntervalMs() {
  var low = (S.tier === 'low' || S.tier === 'ultra') || S.degraded || S.lowFps;
  /* v172 병렬 5 (#71271): 오락실 미니게임(rush·survival = 본게임 W.renderer 공유) 중에는 그림자 패스 4Hz(250ms) 상한 —
     아케이드 자체 정책(arArcadeShadow 250ms)과 일치시켜 모바일 10Hz 그림자 재렌더를 막는다 */
  var mini = false; try { mini = !!(D.app && D.app.mode === 'arcade'); } catch (e) {}
  return (low || mini) ? SHADOW_LOW_MS : SHADOW_THROTTLE.mobileMs;
}
function shadowThrottle(r, scene, now) {
  try {
    if (!SHADOW_THROTTLE.enabled) return;
    var sm = r && r.shadowMap; if (!sm || !sm.enabled) return;
    var wantThrottle = isMobileDevice() || S.tier === 'low' || S.tier === 'ultra' || S.degraded || S.lowFps;
    if (!wantThrottle) {
      if (shadowState.applied && sm.autoUpdate === false) { sm.autoUpdate = true; shadowState.applied = false; }
      S.shadowInterval = 0;
      return;
    }
    if (sm.autoUpdate !== false) sm.autoUpdate = false;
    shadowState.applied = true;
    S.shadowInterval = shadowIntervalMs();
    var force = (scene !== shadowState.lastScene) || (W && W._shadowDirty);
    if (force || (now - shadowState.lastUpdateAt) >= S.shadowInterval) {
      sm.needsUpdate = true;
      shadowState.lastUpdateAt = now;
      shadowState.updates++;
      if (scene !== shadowState.lastScene) shadowState.lastScene = scene;
    } else {
      shadowState.skipped++;
    }
  } catch (e) {}
}
/* v149: 그림자 맵 해상도 절감 — 지속 저FPS(mid/high)에서 512 상한으로 낮추고, 회복 시 원복 (전환 때만 비용 발생) */
function applyShadowResCap() {
  try {
    if (!W) return;
    var need = S.lowFps && (S.tier === 'mid' || S.tier === 'high');
    if (need) {
      if (!S.shadowResBase) S.shadowResBase = W.shadowSize || 1024;
      if (S.shadowResBase > SHADOW_LOW_SIZE) {
        if (W.shadowSize !== SHADOW_LOW_SIZE) {
          W.shadowSize = SHADOW_LOW_SIZE;
          if (typeof W.applyShadowSize === 'function') W.applyShadowSize();
        }
        S.shadowResCap = SHADOW_LOW_SIZE;
      }
    } else if (S.shadowResBase) {
      if (W.shadowSize !== S.shadowResBase) {
        W.shadowSize = S.shadowResBase;
        if (typeof W.applyShadowSize === 'function') W.applyShadowSize();
      }
      S.shadowResBase = 0; S.shadowResCap = 0;
    }
  } catch (e) {}
}
/* 실제 값이 달라질 때만 setPixelRatio 호출(불필요한 리사이즈·프레임 드랍 방지) */
function applyDpr() {
  try {
    var r = W.renderer; if (!r || typeof r.setPixelRatio !== 'function') return false;
    var next = computeTargetPr();
    var cur = currentPr();
    if (Math.abs(next - cur) < 0.001) return false;
    r.setPixelRatio(next);
    return true;
  } catch (e) { return false; }
}
function composeReason() {
  S.reason = S.hwReason + (S.lastDrsReason ? ' | DRS: ' + S.lastDrsReason : '');
}
function resetWindow() { tsHead = 0; tsLen = 0; S.highSince = 0; S.severeSince = 0; S.lowFpsSince = 0; S.goodFpsSince = 0; }
function syncDegraded() { S.degraded = S.stepIdx < CRISP_IDX; }

function stepDown(now, avg, kind, label) {
  if (S.stepIdx <= 0) return false;   /* 0.85 하한(비상 최저) */
  /* v149: 상향 직후 flapWindowMs 안에 다시 내려가면 떨림(flap)으로 보고 다음 회복 요구 시간을 늘린다 */
  if (S.lastUpAt > -1e8 && (now - S.lastUpAt) < TUNE.flapWindowMs && S.flapCount < 3) S.flapCount++;
  var from = DPR_STEPS[S.stepIdx];
  S.stepIdx -= 1;
  S.lastChangeAt = now; S.drsChanges++; resetWindow(); S.lastRenderAt = now;
  S.lastDrsReason = (label || ((kind === 'mem')
    ? '힙 압박'
    : ('2초 평균 ' + fmt1(avg) + 'fps < ' + TUNE.severeFps + ' · ' + Math.round(TUNE.severeHoldMs / 1000) + '초 연속')))
    + ' → DPR ' + from + '→' + DPR_STEPS[S.stepIdx];
  syncDegraded();
  composeReason();
  syncCaps();
  applyDpr();
  return true;
}
function stepUp(now, avg) {
  var maxIdx = (TIER_MAX_IDX[S.tier] != null) ? TIER_MAX_IDX[S.tier] : S.stepIdx;
  if (S.stepIdx >= maxIdx) return false;
  var from = DPR_STEPS[S.stepIdx];
  S.stepIdx += 1;
  S.lastChangeAt = now; S.lastUpAt = now; S.drsChanges++; resetWindow(); S.lastRenderAt = now;
  S.lastDrsReason = '2초 평균 ' + fmt1(avg) + 'fps ≥ ' + TUNE.highFps + ' ' + Math.round(recoverHoldMs() / 1000) + '초 지속 → DPR ' + from + '→' + DPR_STEPS[S.stepIdx];
  syncDegraded();
  composeReason();
  syncCaps();
  applyDpr();
  return true;
}

/* v114 DRS 규칙
   · 하향은 오직 <25fps 가 5초 연속 이어질 때만 1단계씩 — 1.25/1.5 → 1.0(선명 하한) → 0.90 → 0.85
   · 상향은 ≥56fps 6초 연속 + 쿨다운 경과 → 1단계(등급 최대까지) */
/* v149: 회복(상향) 요구 시간 — 떨림 횟수에 따라 6초 → 12초 → 18초 → 24초(상한) */
function recoverHoldMs() {
  return Math.min(TUNE.flapHoldMaxMs, TUNE.highHoldMs + (S.flapCount || 0) * TUNE.flapHoldStepMs);
}
/* v149: 지속 저FPS 상태 — 평균 <42fps 가 2.5초 이어지면 ON, ≥52fps 가 4초 이어지면 OFF (중간 구간 동결) */
function updateLowFps(now, avg) {
  if (avg < TUNE.lowFpsTh) {
    if (!S.lowFpsSince) S.lowFpsSince = now;
    S.goodFpsSince = 0;
    if (!S.lowFps && (now - S.lowFpsSince) >= TUNE.lowFpsEnterMs) {
      S.lowFps = true; S.lowFpsSteps++;
      applyShadowResCap(); syncCaps();
    }
  } else if (avg >= TUNE.lowFpsRecover) {
    if (!S.goodFpsSince) S.goodFpsSince = now;
    S.lowFpsSince = 0;
    if (S.lowFps && (now - S.goodFpsSince) >= TUNE.lowFpsExitMs) {
      S.lowFps = false;
      applyShadowResCap(); syncCaps();
    }
  } else { S.lowFpsSince = 0; S.goodFpsSince = 0; }
}

function evaluateDrs(now, avg) {
  var maxIdx = (TIER_MAX_IDX[S.tier] != null) ? TIER_MAX_IDX[S.tier] : S.stepIdx;
  if (avg >= TUNE.highFps) { if (!S.highSince) S.highSince = now; } else S.highSince = 0;
  var since = now - S.lastChangeAt;
  if (avg < TUNE.severeFps) {
    if (!S.severeSince) S.severeSince = now;
    if ((now - S.severeSince) >= TUNE.severeHoldMs && S.stepIdx > 0) {
      stepDown(now, avg, 'severe');
      S.severeSince = now;   /* 다음 단계(0.90→0.85)도 또 5초 연속을 요구 */
    }
    return;
  }
  S.severeSince = 0;
  /* v149: flapWindowMs 동안 ≥56fps 가 안정적으로 유지되면 떨림 횟수 초기화 */
  if (S.flapCount > 0 && S.highSince && (now - S.highSince) >= TUNE.flapWindowMs) S.flapCount = 0;
  if (S.stepIdx < maxIdx && S.highSince && (now - S.highSince) >= recoverHoldMs() && since >= TUNE.cooldownMs) {
    stepUp(now, avg);
  }
}

/* 렌더 1회마다 호출 — 2초 롤링 평균 FPS 계산 + DRS 판정 */
function pushFrame(now) {
  if (S.lastRenderAt) {
    var gap = now - S.lastRenderAt;
    if (gap > TUNE.gapResetMs || gap < 0) { resetWindow(); }   /* 모달·일시정지·시계 역행 → 창 초기화 */
  }
  S.lastRenderAt = now;
  tsBuf[tsHead] = now;
  tsHead = (tsHead + 1) % TUNE.sampleCap;
  if (tsLen < TUNE.sampleCap) tsLen++;
  var cut = now - TUNE.windowMs;
  while (tsLen > 1) {
    var oldestIdx = (tsHead - tsLen + TUNE.sampleCap) % TUNE.sampleCap;
    if (tsBuf[oldestIdx] < cut) tsLen--; else break;
  }
  if (tsLen < 2) return;
  var firstIdx = (tsHead - tsLen + TUNE.sampleCap) % TUNE.sampleCap;
  var span = now - tsBuf[firstIdx];
  if (span < TUNE.evalMinSpanMs) return;
  var avg = (tsLen - 1) * 1000 / span;
  S.avgFps = fmt1(avg);
  if (S.hidden) return;
  updateLowFps(now, avg);   /* v149: 수동 고정 등급에서도 지속 저FPS 감지(그림자·FX 캡) */
  if (!S.drsActive) return;
  evaluateDrs(now, avg);
}

/* ================================================================== 2.5) v126 텍스처 선명도 (high anisotropy) */
function getMaxAnisotropy(r) {
  try {
    if (r && r.capabilities && typeof r.capabilities.getMaxAnisotropy === 'function') {
      var m = r.capabilities.getMaxAnisotropy();
      return (typeof m === 'number' && m > 0) ? m : 0;
    }
  } catch (e) {}
  return 0;
}
/* high 등급일 때 renderer 가 지원하는 만큼(최대 8) 텍스처 anisotropy 를 1회 적용.
   W.tex(중첩 사전·배열)·W.shadowTex 만 순회하며, 지원값을 모르면 아무것도 건드리지 않는다.
   어떤 예외가 나도 게임/렌더를 멈추지 않는다. 반환값 = anisotropy 를 바꾼 텍스처 수. */
function applyHighAnisotropy() {
  try {
    if (S.tier !== 'high') return 0;
    if (S.anisoApplied) return 0;                         /* 1회 가드 */
    var maxA = getMaxAnisotropy(W && W.renderer);
    if (maxA <= 0) return 0;                              /* 능력 미확인 → 기존 anisotropy 유지 */
    var target = Math.min(8, maxA);
    var seen = (typeof Set !== 'undefined') ? new Set() : null;
    var stack = [];
    if (W && W.tex) stack.push(W.tex);
    if (W && W.shadowTex) stack.push(W.shadowTex);
    var count = 0, guard = 0;
    while (stack.length && guard++ < 4000) {
      var o = stack.pop();
      if (!o || typeof o !== 'object') continue;
      if (seen) { if (seen.has(o)) continue; seen.add(o); }
      if (o.isTexture || typeof o.anisotropy === 'number') {
        try {
          if (o.anisotropy !== target) {
            o.anisotropy = target;
            if (typeof o.needsUpdate !== 'undefined') o.needsUpdate = true;   /* GPU 재업로드(1회) */
            count++;
          }
        } catch (e) {}
        continue;
      }
      if (Array.isArray(o)) {
        for (var i = 0; i < o.length; i++) stack.push(o[i]);
        continue;
      }
      var proto = null;
      try { proto = Object.getPrototypeOf ? Object.getPrototypeOf(o) : null; } catch (e) { proto = null; }
      if (proto === Object.prototype || proto === null) {
        for (var k in o) {
          if (Object.prototype.hasOwnProperty.call(o, k)) stack.push(o[k]);
        }
      }
    }
    S.anisoApplied = true;
    S.anisoTarget = target;
    S.anisoCount = count;
    return count;
  } catch (e) { return 0; }
}

/* ================================================================== 3) 시야 거리(원경 컬링) */
function sceneHasSky(scene) {
  var v = skyRecs.get(scene);
  if (v !== undefined) return v;
  v = false;
  try { v = !!(scene.getObjectByName && scene.getObjectByName('sky')); } catch (e) {}
  skyRecs.set(scene, v);
  return v;
}
function applyViewBudget(scene, camera) {
  var view = TIER_VIEW[S.tier] || 1;
  if (scene && scene.fog) {
    var fog = scene.fog;
    var rec = fogRecs.get(fog);
    if (!rec) { rec = { baseNear: fog.near, baseFar: fog.far, baseDensity: fog.density, appliedNear: NaN, appliedFar: NaN, appliedDensity: NaN }; fogRecs.set(fog, rec); }
    if (fog.isFogExp2) {
      if (fog.density !== rec.appliedDensity) rec.baseDensity = fog.density;
      var nd = view < 1 ? rec.baseDensity / Math.max(0.25, view) : rec.baseDensity;
      if (nd !== fog.density) fog.density = nd;
      rec.appliedDensity = fog.density;
    } else if (typeof fog.far === 'number') {
      if (fog.far !== rec.appliedFar) rec.baseFar = fog.far;   /* 게임이 새 far 를 쓸 때마다 base 갱신(누적 방지) */
      if (fog.near !== rec.appliedNear) rec.baseNear = fog.near;
      var nf = view < 1 ? rec.baseFar * view : rec.baseFar;
      var nn = view < 1 ? rec.baseNear * view : rec.baseNear;
      if (fog.far !== nf) fog.far = nf;
      if (fog.near !== nn) fog.near = nn;
      rec.appliedFar = fog.far; rec.appliedNear = fog.near;
    }
  }
  if (camera && typeof camera.far === 'number') {
    var c = camRecs.get(camera);
    if (!c) { c = { baseFar: camera.far, appliedFar: NaN }; camRecs.set(camera, c); }
    if (camera.far !== c.appliedFar) c.baseFar = camera.far;
    var tf = view < 1 ? c.baseFar * view : c.baseFar;
    if (view < 1 && scene && sceneHasSky(scene)) tf = Math.max(tf, TUNE.skyFarGuard); /* 하늘 돔은 자르지 않음 */
    if (tf > c.baseFar) tf = c.baseFar;
    if (Math.abs(camera.far - tf) > 1e-3) {
      camera.far = tf;
      try { if (typeof camera.updateProjectionMatrix === 'function') camera.updateProjectionMatrix(); } catch (e) {}
    }
    c.appliedFar = camera.far;
  }
}

/* ================================================================== 4) 가드들 */
function syncCaps() {
  try {
    /* v151(#66638): W.dprCap 도 등급 상한(모바일 high 2.25 · mid 1.75)으로 캡 — 아쿠아3D·서바이벌이 사다리 2.5 를 그대로 쓰지 않게 */
    var dprCapNow = DPR_STEPS[S.stepIdx];
    if (S.tier === 'high' && dprCapNow > DPR_MAX_HIGH) dprCapNow = DPR_MAX_HIGH;
    else if (S.tier === 'mid' && dprCapNow > DPR_MAX_MID) dprCapNow = DPR_MAX_MID;
    W.dprCap = dprCapNow;                 /* 아쿠아3D·서바이벌 등 다른 렌더러도 같은 상한 사용 */
    W.decoScale = TIER_DECO[S.tier] != null ? TIER_DECO[S.tier] : 1;
    W.fxScale = W.decoScale;
    /* v149: 저사양/비상/지속 저FPS → FX 풀·파티클 상한 50% (게임성·몹 수는 그대로) */
    var lowPool = (S.tier === 'low' || S.tier === 'ultra') || S.degraded || S.lowFps;
    W.fxPoolScale = lowPool ? 0.5 : 1;
    W.lowFps = !!S.lowFps;
  } catch (e) {}
}
function enforceGuards() {
  try {
    var r = W.renderer;
    var preset = (W.QUALITY_PRESETS && W.QUALITY_PRESETS[S.tier]) || null;
    /* 그림자 가드: 그림자 OFF 등급(ultra·low)에서 다른 코드(예: 아케이드 루프)가 다시 켜면 즉시 차단 */
    if (preset && preset.shadow === false && r.shadowMap && r.shadowMap.enabled) {
      r.shadowMap.enabled = false; W._shadowDirty = true;
    }
    /* v149: 모바일은 PCFSoft(2)/VSM(3) 금지 — PCF(1) 상한 고정 (아쿠아3D 등 타 모듈이 PCFSoft 로 덮어써도 복구) */
    if (r.shadowMap && typeof r.shadowMap.type === 'number' && r.shadowMap.type > 1 && isMobileDevice()) {
      r.shadowMap.type = 1; W._shadowDirty = true;
    }
    /* 픽셀비 가드: 외부 코드가 목표보다 '높게' 되돌린 경우만 복구(서바이벌 자체 하향 스케일은 존중) */
    var target = computeTargetPr();
    var cur = currentPr();
    if (cur > target + 0.001) { try { r.setPixelRatio(target); } catch (e) {} }
    /* v126: high 인데 아직 텍스처 anisotropy 를 못 올렸으면 1회 시도(성공하면 이후 프레임은 0비용) */
    if (S.tier === 'high' && !S.anisoApplied) applyHighAnisotropy();
  } catch (e) {}
}
function memoryGuard(now) {
  if (now - S.lastMemCheck < TUNE.memCheckMs) return;
  S.lastMemCheck = now;
  try {
    var mem = window.performance && window.performance.memory;
    if (!mem || !mem.jsHeapSizeLimit) return;
    S.memMB = Math.round(mem.usedJSHeapSize / 1048576);
    var ratio = mem.usedJSHeapSize / mem.jsHeapSizeLimit;
    /* v114: 메모리 압박은 선명 하한(1.0) 위에서만 1단계 하향 — 1.0 아래로는 <25fps 5초 연속(진짜 저사양)만 */
    if (ratio > TUNE.memPressure && S.drsActive && S.stepIdx > CRISP_IDX && (now - S.lastChangeAt) >= TUNE.cooldownMs) {
      stepDown(now, S.avgFps, 'mem', '힙 ' + Math.round(ratio * 100) + '% (' + S.memMB + 'MB) 압박');
    }
  } catch (e) {}
}
function onVisibility() {
  try {
    S.hidden = !!(typeof document !== 'undefined' && document.hidden);
    resetWindow();
    S.lastRenderAt = 0;
  } catch (e) {}
}

/* 렌더 래퍼: 백그라운드 차단 → 가드 → 시야 예산 → FPS 계측(DRS) → 원본 렌더 */
function lowRender(r, scene, camera, orig) {
  try {
    if (typeof document !== 'undefined' && document.hidden) { S.bgSkipped++; resetWindow(); S.lastRenderAt = 0; return; }
    if (S.hidden) S.hidden = false;
    var now = nowMs();
    enforceGuards();
    if (scene) applyViewBudget(scene, camera);
    memoryGuard(now);
    shadowThrottle(r, scene, now);
    pushFrame(now);
  } catch (e) { /* 최적화 모듈 오류가 렌더를 멈추면 안 됨 */ }
  return orig.call(r, scene, camera);
}

/* ================================================================== 5) W.setQuality 래퍼 */
function origSetQuality() { return W._cplOrigSetQuality; }

/* v114: 수동 그래픽 제어 — setGraphics('high'|'medium'|'low') · 'mid' · 'ultra' · 'auto' 100% 호환('medium' 은 'mid' 별칭) */
function normMode(q) {
  if (q === 'medium') q = 'mid';
  return (q === 'auto' || q === 'ultra' || q === 'low' || q === 'mid' || q === 'high') ? q : 'auto';
}
function setQuality(q) {
  var mode = normMode(q);
  var tier = (mode === 'auto') ? ((S.hw && S.hw.tier) || 'mid') : mode;
  var out = null;
  S.applying = true;
  try {
    if (mode === 'auto' || mode === 'ultra') {
      W._autoTier = tier;
      out = origSetQuality().call(W, 'auto');   /* 원본 'auto' 경로가 W._autoTier + QUALITY_PRESETS[tier] 적용 */
      W.qualityMode = mode;                      /* 'ultra' 수동 고정 시 원본이 'auto' 로 덮어쓴 것 복원 */
    } else {
      out = origSetQuality().call(W, mode);
    }
  } catch (e) {
    try { console.warn('[CPL_LOWSPEC setQuality]', e); } catch (e2) {}
  } finally { S.applying = false; }

  S.mode = mode;
  S.tier = tier;
  syncDprCaps();
  S.stepIdx = (TIER_BASE_IDX[tier] != null) ? TIER_BASE_IDX[tier] : CRISP_IDX;
  S.drsActive = (mode === 'auto');
  S.lastChangeAt = -1e9;
  S.drsChanges = 0; S.lastDrsReason = ''; S.lastMemCheck = 0;
  /* v149: 등급 변경 시 떨림·저FPS·그림자 해상도 캡 상태 초기화(원본 setQuality 가 프리셋 shadowSize 를 다시 적용) */
  S.lastUpAt = -1e9; S.flapCount = 0;
  S.lowFps = false; S.lowFpsSince = 0; S.goodFpsSince = 0;
  S.shadowInterval = 0; S.shadowResBase = 0; S.shadowResCap = 0;
  resetWindow(); S.lastRenderAt = 0;
  syncDegraded();
  composeReason();
  syncCaps();
  applyDpr();   /* v114: 등급 프리셋과 DRS 하한을 항상 일치시켜 재적용(선명 하한 1.0 보장) */
  /* v126: high 전환 시 텍스처 anisotropy 를 1회 적용(등급 변경마다 1회 가드 초기화) */
  S.anisoApplied = false;
  if (tier === 'high') applyHighAnisotropy();
  try { if (document.documentElement && document.documentElement.setAttribute) document.documentElement.setAttribute('data-cpl-lowspec', tier); } catch (e) {}
  /* ultra 는 원본 프리셋(shadow:false) 적용 후 다른 코드가 켜 둔 그림자도 차단 */
  try {
    var preset = (W.QUALITY_PRESETS && W.QUALITY_PRESETS[tier]) || null;
    if (preset && preset.shadow === false && W.renderer && W.renderer.shadowMap && W.renderer.shadowMap.enabled) {
      W.renderer.shadowMap.enabled = false; W._shadowDirty = true;
    }
  } catch (e) {}
  var p = (W.QUALITY_PRESETS && W.QUALITY_PRESETS[tier]) || {};
  return {
    mode: mode, tier: tier,
    pr: currentPr(), dpr: DPR_STEPS[S.stepIdx],
    shadow: !!p.shadow, shadowSize: W.shadowSize, particle: W.particleScale,
    drs: S.drsActive, reason: S.reason, orig: out
  };
}

/* ================================================================== 6) disposeObject (안전 재귀 해제) */
var TEX_KEYS = ['map', 'alphaMap', 'aoMap', 'bumpMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap', 'displacementMap', 'emissiveMap', 'envMap', 'gradientMap', 'iridescenceMap', 'iridescenceThicknessMap', 'lightMap', 'metalnessMap', 'normalMap', 'roughnessMap', 'sheenColorMap', 'sheenRoughnessMap', 'specularColorMap', 'specularIntensityMap', 'specularMap', 'thicknessMap', 'transmissionMap', 'anisotropyMap'];

function disposeTexture(tex, seenTex) {
  if (!tex || typeof tex !== 'object' || seenTex.has(tex)) return 0;
  seenTex.add(tex);
  var n = 0;
  try { if (typeof tex.dispose === 'function') { tex.dispose(); n++; } } catch (e) {}
  return n;
}
function disposeMaterial(mat, seenMat, seenTex) {
  if (!mat || typeof mat !== 'object' || seenMat.has(mat)) return 0;
  seenMat.add(mat);
  var n = 0, i, k, u, uv, j;
  for (i = 0; i < TEX_KEYS.length; i++) { k = TEX_KEYS[i]; if (mat[k]) n += disposeTexture(mat[k], seenTex); }
  /* ShaderMaterial uniforms 안의 Texture(배열 포함) */
  try {
    if (mat.uniforms) {
      for (u in mat.uniforms) {
        uv = mat.uniforms[u] && mat.uniforms[u].value;
        if (uv && uv.isTexture) n += disposeTexture(uv, seenTex);
        else if (uv && Array.isArray(uv)) {
          for (j = 0; j < uv.length; j++) if (uv[j] && uv[j].isTexture) n += disposeTexture(uv[j], seenTex);
        }
      }
    }
  } catch (e) {}
  try { if (typeof mat.dispose === 'function') { mat.dispose(); n++; } } catch (e) {}
  return n;
}
function disposeSkeleton(skel, seenSkel, seenTex) {
  if (!skel || typeof skel !== 'object' || seenSkel.has(skel)) return 0;
  seenSkel.add(skel);
  var n = 0;
  try {
    if (skel.boneTexture) { n += disposeTexture(skel.boneTexture, seenTex); try { skel.boneTexture = null; } catch (e) {} }
  } catch (e) {}
  try { if (typeof skel.dispose === 'function') { skel.dispose(); n++; } } catch (e) {}
  return n;
}
/* obj(씬·그룹·메시) 하위 전체를 순환·중복 없이 안전 해제. 반환값 = 해제한 리소스 수.
   opts.detach === true 이면 부모에서도 분리. userData.noDispose === true 인 노드(공유 에셋)는 건너뜀. */
function disposeObject(obj, opts) {
  if (!obj || typeof obj !== 'object') return 0;
  var detach = !!(opts && opts.detach);
  var seenObj = new Set(), seenGeo = new Set(), seenMat = new Set(), seenTex = new Set(), seenSkel = new Set();
  var count = 0;
  var stack = [obj];
  while (stack.length) {
    var o = stack.pop();
    if (!o || typeof o !== 'object' || seenObj.has(o)) continue;
    seenObj.add(o);
    if (o.userData && o.userData.noDispose) continue;
    if (o.geometry && !seenGeo.has(o.geometry)) {
      seenGeo.add(o.geometry);
      try { if (typeof o.geometry.dispose === 'function') { o.geometry.dispose(); count++; } } catch (e) {}
    }
    if (o.material) {
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      for (var mi = 0; mi < mats.length; mi++) count += disposeMaterial(mats[mi], seenMat, seenTex);
    }
    if (o.skeleton) count += disposeSkeleton(o.skeleton, seenSkel, seenTex);
    if (o.children && o.children.length) {
      for (var ci = 0; ci < o.children.length; ci++) stack.push(o.children[ci]);
    }
  }
  if (detach && obj.parent && typeof obj.parent.remove === 'function') {
    try { obj.parent.remove(obj); count++; } catch (e) {}
  }
  return count;
}

/* ================================================================== 7) status · API */
function status() {
  var preset = (W && W.QUALITY_PRESETS && W.QUALITY_PRESETS[S.tier]) || {};
  var r = (W && W.renderer) || {};
  /* v151: 사다리 인덱스 값이 등급 상한(모바일 high 2.25)보다 크면 상한으로 보고 */
  var stepD = DPR_STEPS[S.stepIdx];
  if (S.tier === 'high' && stepD > DPR_MAX_HIGH) stepD = DPR_MAX_HIGH;
  else if (S.tier === 'mid' && stepD > DPR_MAX_MID) stepD = DPR_MAX_MID;
  var maxIdx = (TIER_MAX_IDX[S.tier] != null) ? TIER_MAX_IDX[S.tier] : S.stepIdx;
  var maxD = DPR_STEPS[maxIdx];
  if (S.tier === 'high' && maxD > DPR_MAX_HIGH) maxD = DPR_MAX_HIGH;
  else if (S.tier === 'mid' && maxD > DPR_MAX_MID) maxD = DPR_MAX_MID;
  return {
    version: VERSION,
    ready: !!S.ready,
    tier: S.tier,
    mode: S.mode,
    dpr: Math.round(currentPr() * 1000) / 1000,
    dprStep: stepD,
    dprIndex: S.stepIdx,
    minDpr: DPR_MIN_CRISP,
    crispFloor: DPR_MIN_CRISP,
    maxDpr: maxD,
    dprMaxHigh: DPR_MAX_HIGH,
    dprMaxMid: DPR_MAX_MID,
    mobile: isMobileDevice(),
    shadowThrottle: { applied: !!shadowState.applied, intervalMs: S.shadowInterval || SHADOW_THROTTLE.mobileMs, mobileMs: SHADOW_THROTTLE.mobileMs, lowMs: SHADOW_LOW_MS, updates: shadowState.updates, skipped: shadowState.skipped },
    lowFps: !!S.lowFps,
    lowFpsSteps: S.lowFpsSteps,
    flapCount: S.flapCount || 0,
    recoverHoldMs: recoverHoldMs(),
    shadowResCap: S.shadowResCap || 0,
    fxPoolScale: (W && W.fxPoolScale != null) ? W.fxPoolScale : 1,
    anisoApplied: !!S.anisoApplied,
    anisoTarget: S.anisoTarget,
    anisoCount: S.anisoCount,
    degraded: !!S.degraded,
    severeSince: S.severeSince,
    severeHoldMs: TUNE.severeHoldMs,
    severeFps: TUNE.severeFps,
    avgFps: S.avgFps,
    shadowOn: !!(r.shadowMap && r.shadowMap.enabled),
    particleScale: (W && W.particleScale != null) ? W.particleScale : preset.particle,
    decoScale: (W && W.decoScale != null) ? W.decoScale : (TIER_DECO[S.tier] != null ? TIER_DECO[S.tier] : 1),
    viewScale: TIER_VIEW[S.tier] != null ? TIER_VIEW[S.tier] : 1,
    reason: S.reason,
    drsActive: S.drsActive,
    drsChanges: S.drsChanges,
    hidden: S.hidden,
    bgSkipped: S.bgSkipped,
    memMB: S.memMB,
    hw: S.hw ? { tier: S.hw.tier, gpu: S.hw.gpu, deviceMemory: S.hw.deviceMemory, hardwareConcurrency: S.hw.hardwareConcurrency, isIOSSafari: S.hw.isIOSSafari, mobile: S.hw.mobile, score: S.hw.score } : null
  };
}

function refreshHardware() {
  S.hw = detectHardware(collectEnv());
  S.hwReason = S.hw.reason;
  composeReason();
  syncDprCaps();
  return S.hw;
}

var API = {
  version: VERSION,
  disposeObject: disposeObject,
  status: status,
  detect: function () { return detectHardware(collectEnv()); },
  refreshHardware: refreshHardware,
  setQuality: function (q) { return (W && typeof W.setQuality === 'function') ? W.setQuality(q) : null; },
  _internals: {
    TUNE: TUNE, DPR_STEPS: DPR_STEPS, DPR_MIN_CRISP: DPR_MIN_CRISP, CRISP_IDX: CRISP_IDX,
    get DPR_MAX_HIGH() { return DPR_MAX_HIGH; }, get DPR_MAX_MID() { return DPR_MAX_MID; },
    DPR_MAX_HIGH_MOBILE: DPR_MAX_HIGH_MOBILE, DPR_MAX_HIGH_DESKTOP: DPR_MAX_HIGH_DESKTOP,
    SHADOW_THROTTLE: SHADOW_THROTTLE, SHADOW_LOW_MS: SHADOW_LOW_MS, SHADOW_LOW_SIZE: SHADOW_LOW_SIZE, shadowState: shadowState,
    dprIdxOf: dprIdxOf, isMobileDevice: isMobileDevice, syncDprCaps: syncDprCaps, shadowThrottle: shadowThrottle,
    shadowIntervalMs: shadowIntervalMs, applyShadowResCap: applyShadowResCap, updateLowFps: updateLowFps, recoverHoldMs: recoverHoldMs,
    TIER_BASE_IDX: TIER_BASE_IDX, TIER_MAX_IDX: TIER_MAX_IDX,
    TIER_VIEW: TIER_VIEW, TIER_DECO: TIER_DECO, ULTRA_PRESET: ULTRA_PRESET, GPU_LOW_RE: GPU_LOW_RE,
    detectHardware: detectHardware, collectEnv: collectEnv, state: S, normMode: normMode,
    computeTargetPr: computeTargetPr, applyHighAnisotropy: applyHighAnisotropy, getMaxAnisotropy: getMaxAnisotropy
  }
};
Object.defineProperty(API, 'tier', { enumerable: true, get: function () { return S.tier; } });
Object.defineProperty(API, 'ready', { enumerable: true, get: function () { return S.ready; } });
window.CPL_LOWSPEC = API;
D.LOWSPEC = API;

/* ================================================================== 8) 초기화 */
function init() {
  if (!W || !W.renderer || !W.QUALITY_PRESETS || typeof W.setQuality !== 'function') return false;
  if (S.ready) return true;
  if (!W.QUALITY_PRESETS.ultra) W.QUALITY_PRESETS.ultra = ULTRA_PRESET;
  try { if (typeof window.W === 'undefined') window.W = W; } catch (e) {} /* 브리프 표기 window.W ↔ 실제 window.CPL.W 별칭(기존 정의 없음) */

  S.hw = detectHardware(collectEnv());
  S.hwReason = S.hw.reason;
  syncDprCaps();
  S.hidden = !!(typeof document !== 'undefined' && document.hidden);

  /* 원본 setQuality 저장 후 래핑 */
  W._cplOrigSetQuality = W.setQuality;
  W.setQuality = function (q) { return setQuality(q); };
  /* 원본 2초 FPS 프로브(첫 2초 뒤 low/mid/high 덮어쓰기) 대체 — DRS 가 상시 담당 */
  W.startAutoFpsProbe = function () { if (S.applying || !S.ready) return true; if (S.mode === 'auto') S.drsActive = true; return true; };

  /* 렌더 래퍼 */
  var r = W.renderer;
  var origRender = r.render;
  r.render = function (scene, camera) { return lowRender(r, scene, camera, origRender); };

  /* 백그라운드 가드 */
  try {
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', onVisibility);
  } catch (e) {}

  S.ready = true;
  setQuality('auto');   /* 감지된 등급 즉시 적용(게임 boot 의 applySettings 가 저장된 gfxMode 로 다시 호출 가능) */
  return true;
}

try { init(); } catch (e) { try { console.warn('[CPL_LOWSPEC init]', e); } catch (e2) {} }
})(window.CPL);
