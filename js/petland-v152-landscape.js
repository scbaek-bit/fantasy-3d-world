/* ============================================================================
   📱 팡팡 펫 월드 — js/petland-v152-landscape.js · v152 병렬 6 "전 화면 가로모드 완벽 대응"
   ────────────────────────────────────────────────────────────────────────────
   신규 독립 모듈 — 기존 JS/CSS/index.html 무접촉. index.html 에 이 스크립트 1줄만 붙이면 끝난다.

   하는 일 (3가지)
     ① 스타일 자동 주입   — <link id="v152LandscapeCss" rel="stylesheet" href="style-v152-landscape.css?v=158"> 를
                            <head> 끝에 1회만 추가한다(중복 주입 0 — id · data 속성 · 모듈 전역 플래그 3중 가드).
     ② html.is-landscape — (orientation: landscape) and (max-height: 560px) 일 때만 <html> 에 is-landscape 클래스 토글.
                            CSS 의 모든 규칙이 `@media (...) { html.is-landscape ... }` 이중 가드라 세로·데스크톱 영향 0.
     ③ 리사이즈 대응      — resize · orientationchange · visualViewport.resize · screen.orientation.change ·
                            matchMedia('change') · pageshow · visibilitychange · DOMContentLoaded · load 에서
                            다시 계산한다(같은 상태면 클래스 변경 없음 — 불필요한 리플로 0).
     + 레이아웃 산술용 CSS 변수 --v152-vw / --v152-vh (px) 를 <html> 에 기록하고 data-landscape="on|off" 도 동기화.

   판정
     · window.matchMedia 가 있으면 미디어 쿼리 그대로 사용(브라우저·주소창 높이 변화까지 정확).
     · 없거나 matches 가 boolean 이 아니면 innerWidth > innerHeight && innerHeight <= 560 산술 폴백.
   노출
     window.PetlandLandscape (CPL.PetlandLandscape 별칭) · CommonJS module.exports (테스트용)
       .init() / .update() / .isOn() / .state() / .ensureCss() / .query / .maxHeight / .htmlClass / .cssId / .cssHref
   ============================================================================ */
(function (root) {
  'use strict';

  var VERSION = 152;
  var CSS_ID = 'v152LandscapeCss';
  var CSS_HREF = 'style-v152-landscape.css?v=158';
  var QUERY = '(orientation: landscape) and (max-height: 560px)';
  var MAX_H = 560;
  var HTML_CLASS = 'is-landscape';
  var DATA_ATTR = 'data-v152-landscape';

  /* 이미 로드된 경우(중복 <script> · 재실행) — 아무것도 다시 만들지 않는다 */
  try {
    if (root && root.PetlandLandscape && root.PetlandLandscape.version === VERSION) return;
  } catch (e) {}

  var bound = false;
  var mql = null;
  var cssInjected = false;
  var state = { on: false, w: 0, h: 0, source: 'none', updates: 0 };

  function getDoc() {
    try { return (root && root.document) ? root.document : null; } catch (e) { return null; }
  }
  function getHtml() {
    var d = getDoc();
    try { return d ? (d.documentElement || null) : null; } catch (e) { return null; }
  }

  /* ① CSS 자동 주입 — 중복 방지: id 조회 → data 속성 조회 → 플래그 */
  function ensureCss() {
    var d = getDoc();
    if (!d) return false;
    try {
      if (typeof d.getElementById === 'function' && d.getElementById(CSS_ID)) { cssInjected = true; return true; }
      if (typeof d.querySelector === 'function' && d.querySelector('link[' + DATA_ATTR + ']')) { cssInjected = true; return true; }
      if (cssInjected) return true;
      var host = d.head || d.documentElement || d.body;
      if (!host || typeof host.appendChild !== 'function' || typeof d.createElement !== 'function') return false;
      var lk = d.createElement('link');
      lk.id = CSS_ID;
      lk.rel = 'stylesheet';
      lk.href = CSS_HREF;
      if (typeof lk.setAttribute === 'function') lk.setAttribute(DATA_ATTR, '1');
      host.appendChild(lk);
      cssInjected = true;
      return true;
    } catch (e) { return false; }
  }

  function measure() {
    var w = 0, h = 0;
    try { w = +root.innerWidth || 0; h = +root.innerHeight || 0; } catch (e) {}
    if (!w || !h) {
      try {
        var de = getHtml();
        if (de) { w = w || (+de.clientWidth || 0); h = h || (+de.clientHeight || 0); }
      } catch (e) {}
    }
    return { w: w, h: h };
  }

  function compute() {
    try {
      if (root && typeof root.matchMedia === 'function') {
        if (!mql) mql = root.matchMedia(QUERY);
        if (mql && typeof mql.matches === 'boolean') return { on: !!mql.matches, source: 'matchMedia' };
      }
    } catch (e) {}
    var m = measure();
    return { on: m.w > m.h && m.h > 0 && m.h <= MAX_H, source: 'size' };
  }

  /* ② + ③ 클래스 토글 · 치수 변수 기록 */
  function apply() {
    var de = getHtml();
    if (!de) return false;
    ensureCss();
    var c = compute();
    var m = measure();
    var on = !!c.on;
    try {
      if (de.classList && typeof de.classList.toggle === 'function') de.classList.toggle(HTML_CLASS, on);
      else if (de.classList && typeof de.classList.add === 'function') { if (on) de.classList.add(HTML_CLASS); else de.classList.remove(HTML_CLASS); }
      else if (typeof de.className === 'string') {
        var has = (' ' + de.className + ' ').indexOf(' ' + HTML_CLASS + ' ') >= 0;
        if (on && !has) de.className = (de.className + ' ' + HTML_CLASS).replace(/^\s+/, '');
        if (!on && has) de.className = de.className.replace(new RegExp('(^|\\s)' + HTML_CLASS + '(?=\\s|$)', 'g'), ' ').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
      }
      if (de.style && typeof de.style.setProperty === 'function') {
        de.style.setProperty('--v152-vw', m.w + 'px');
        de.style.setProperty('--v152-vh', m.h + 'px');
      }
      if (typeof de.setAttribute === 'function') de.setAttribute('data-landscape', on ? 'on' : 'off');
    } catch (e) {}
    state.on = on; state.w = m.w; state.h = m.h; state.source = c.source; state.updates++;
    return on;
  }

  function onResize() { try { apply(); } catch (e) {} }

  function bind() {
    if (bound || !root) return;
    bound = true;
    try {
      if (typeof root.addEventListener === 'function') {
        root.addEventListener('resize', onResize, { passive: true });
        root.addEventListener('orientationchange', onResize, { passive: true });
        root.addEventListener('pageshow', onResize, { passive: true });
        root.addEventListener('load', onResize, { passive: true });
      }
    } catch (e) {}
    try {
      if (root.visualViewport && typeof root.visualViewport.addEventListener === 'function') {
        root.visualViewport.addEventListener('resize', onResize, { passive: true });
      }
    } catch (e) {}
    try {
      if (root.screen && root.screen.orientation && typeof root.screen.orientation.addEventListener === 'function') {
        root.screen.orientation.addEventListener('change', onResize);
      }
    } catch (e) {}
    try {
      if (typeof root.matchMedia === 'function') {
        if (!mql) mql = root.matchMedia(QUERY);
        if (mql) {
          if (typeof mql.addEventListener === 'function') mql.addEventListener('change', onResize);
          else if (typeof mql.addListener === 'function') mql.addListener(onResize);
        }
      }
    } catch (e) {}
    try {
      var d = getDoc();
      if (d && typeof d.addEventListener === 'function') {
        d.addEventListener('visibilitychange', onResize, { passive: true });
        if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', onResize, { passive: true });
      }
    } catch (e) {}
  }

  var API = {
    version: VERSION,
    query: QUERY,
    maxHeight: MAX_H,
    htmlClass: HTML_CLASS,
    cssId: CSS_ID,
    cssHref: CSS_HREF,
    cssDataAttr: DATA_ATTR,
    init: function () { bind(); return apply(); },
    update: function () { return apply(); },
    ensureCss: ensureCss,
    isOn: function () { return !!state.on; },
    state: function () {
      return {
        version: VERSION, on: !!state.on, w: state.w, h: state.h,
        source: state.source, updates: state.updates, css: !!cssInjected, bound: bound
      };
    }
  };

  try { root.PetlandLandscape = API; } catch (e) {}
  try {
    if (root.CPL) root.CPL.PetlandLandscape = API;
    else root.CPL = { PetlandLandscape: API };
  } catch (e) {}
  if (typeof module !== 'undefined' && module.exports) { try { module.exports = API; } catch (e) {} }

  /* 즉시 1회 실행 — 스크립트가 </body> 앞에서 로드되므로 <head> 는 이미 존재한다 */
  try { API.init(); } catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
