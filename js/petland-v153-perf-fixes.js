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
