/* 👑 팡팡 펫 월드 ?v=170 — petland-v145-title-emblem.js
   --------------------------------------------------------------------------
   · 타이틀 메인 로고 = 사용자 확정 `D · 클린 엠블럼` (assets/ui/title-emblem-v145.webp)
     — index.html `#titleEmblem` <img> · 숨쉬기/팝은 style-v145-emblem-title.css
   · 기울기 패럴랙스: 타이틀 위 포인터/터치 위치를 ±1 로 정규화 → 엠블럼 rotateX/rotateY
     (CSS 변수 --v145-rx / --v145-ry · ±3° / ±4.5°, 0.08 lerp — 미세하게만 움직인다)
   · 타이틀을 벗어나면 기울기를 0으로 되돌린다 · 무접촉(다른 모듈 래핑 없음)
   -------------------------------------------------------------------------- */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  const V145 = D.V145 = D.V145 || {};
  const SRC = 'assets/ui/title-emblem-v145.webp';
  const W = 808, H = 549;
  const MAXY = 3.0, MAXX = 4.5;              /* 상하 ±3° · 좌우 ±4.5° */
  const st = { tx: 0, ty: 0, cx: 0, cy: 0, raf: 0, on: false, reads: 0 };

  function tsEl() { return document.getElementById('titleScr'); }
  function titleVisible() {
    const ts = tsEl(); const app = D.app || {};
    return !!(app.mode === 'title' && ts && !ts.inert && ts.getAttribute('aria-hidden') !== 'true' && !ts.classList.contains('done'));
  }
  function apply() {
    const ts = tsEl(); if (!ts) return;
    ts.style.setProperty('--v145-ry', (st.cx * MAXX).toFixed(2) + 'deg');
    ts.style.setProperty('--v145-rx', (-st.cy * MAXY).toFixed(2) + 'deg');
  }
  function reset() {
    st.tx = st.ty = st.cx = st.cy = 0; st.on = false; apply();
  }
  function tick() {
    st.raf = 0;
    if (!titleVisible()) { reset(); return; }
    st.cx += (st.tx - st.cx) * 0.08; st.cy += (st.ty - st.cy) * 0.08;
    apply(); st.reads++;
    if (Math.abs(st.tx - st.cx) > 0.004 || Math.abs(st.ty - st.cy) > 0.004) schedule();
  }
  function schedule() {
    if (st.raf) return;
    if (typeof requestAnimationFrame !== 'function') { st.cx = st.tx; st.cy = st.ty; apply(); return; }
    st.raf = requestAnimationFrame(tick);
  }
  function onPointer(e) {
    if (!titleVisible()) { if (st.on) reset(); return; }
    const w = window.innerWidth || 1, h = window.innerHeight || 1;
    const px = (e && typeof e.clientX === 'number') ? e.clientX : w / 2;
    const py = (e && typeof e.clientY === 'number') ? e.clientY : h / 2;
    st.tx = Math.max(-1, Math.min(1, (px / w) * 2 - 1));
    st.ty = Math.max(-1, Math.min(1, (py / h) * 2 - 1));
    st.on = true; schedule();
  }
  function bind() {
    if (st.bound) return; st.bound = true;
    try { window.addEventListener('pointermove', onPointer, { passive: true }); } catch (e) {}
    try { window.addEventListener('touchmove', onPointer, { passive: true }); } catch (e) {}
    try { window.addEventListener('pointerleave', function () { if (st.on) { st.tx = 0; st.ty = 0; schedule(); } }, { passive: true }); } catch (e) {}
  }
  function init() {
    bind(); reset();
    const img = document.getElementById('titleEmblem');
    if (img) {
      img.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      try { if (img.decode && !img.complete) img.decode().catch(function () {}); } catch (e) {}
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  V145.emblem = {
    VERSION: '145', SRC: SRC, W: W, H: H, aspect: +(W / H).toFixed(4),
    maxTilt: { rx: MAXY, ry: MAXX },
    info: function () {
      const img = document.getElementById('titleEmblem');
      return {
        version: '145', src: SRC, loaded: !!(img && img.complete && img.naturalWidth > 0),
        natural: img ? [img.naturalWidth, img.naturalHeight] : null,
        tilt: [+st.cx.toFixed(3), +st.cy.toFixed(3)], reads: st.reads, title: titleVisible()
      };
    },
    setTilt: function (x, y) { st.tx = Math.max(-1, Math.min(1, +x || 0)); st.ty = Math.max(-1, Math.min(1, +y || 0)); st.on = true; schedule(); },
    reset: reset
  };
})(window.CPL);
