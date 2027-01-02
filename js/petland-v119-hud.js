/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=168 — HUD 접기/펼치기 보조
   #59440: 우상단 도구 그리드 끝(메뉴 옆)에 슬림 26px 원형 토글(#trToggle)을 추가.
   · 접힘(기본): 핵심(오락실 · 전체 메뉴 · 토글) + 대표 펫 링만 — 랭킹·카페·가방·전체화면·설정 숨김
   · 펼침: 7개 도구 전부 + 토글
   상태는 D.game.hudPrefs.trCollapsed 에 저장한다. */
(function () {
  'use strict';
  function pref() {
    try {
      var D = window.CPL && window.CPL.D;
      if (!D || !D.game) return null;
      if (!D.game.hudPrefs || typeof D.game.hudPrefs !== 'object') D.game.hudPrefs = {};
      return D.game.hudPrefs;
    } catch (e) { return null; }
  }
  function isCollapsed() {
    var p = pref();
    if (!p) return true;
    return p.trCollapsed !== false;
  }
  function apply() {
    var c = isCollapsed();
    try { document.body.classList.toggle('tr-collapsed', c); } catch (e) {}
    var t = document.getElementById('trToggle');
    if (t) {
      t.setAttribute('aria-expanded', c ? 'false' : 'true');
      t.setAttribute('aria-label', c ? '우상단 도구 펼치기' : '우상단 도구 접기');
    }
  }
  function toggle() {
    var p = pref(); var cur = isCollapsed();
    if (p) {
      p.trCollapsed = !cur;
      try { var D = window.CPL.D; D.save && D.save(); } catch (e) {}
    }
    apply();
    try { var s = window.GameAudio; s && s.click && s.click(); } catch (e) {}
  }
  /* v144(#64398): 우상단 9아이콘 서랍이 화면 오른쪽을 너무 차지 → v144 첫 실행에 한 번 '기본 접힘'으로 되돌린다(이후 사용자 선택 유지) */
  function ensureV144Collapsed() {
    try {
      var LS = 'pp-v144-tr-collapsed';
      if (localStorage.getItem(LS) === '1') return;
      var p = pref();
      if (p) { p.trCollapsed = true; try { var D = window.CPL.D; D.save && D.save(); } catch (e) {} }
      localStorage.setItem(LS, '1');
    } catch (e) {}
  }
  function ensure() {
    ensureV144Collapsed();
    var tools = document.querySelector('#hudTR .v9-tr-tools');
    if (!tools) return;
    var b = document.getElementById('trToggle');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = 'trToggle'; b.className = 'v9-iconbtn tr-toggle';
      b.setAttribute('aria-label', '우상단 도구 접기'); b.setAttribute('aria-expanded', 'true');
      b.innerHTML = '<svg class="v119-chev" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 5.8 8 10.6l4.8-4.8"/></svg>';
      b.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
        toggle();
      });
      tools.appendChild(b);
    }
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  else ensure();
  setTimeout(ensure, 700);
  setTimeout(ensure, 2200);
  window.addEventListener('resize', function () { apply(); });
  window.addEventListener('load', ensure);
})();
