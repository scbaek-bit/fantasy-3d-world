/* ✨ 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=167 — v169 병렬 1 + 병렬 3(마감)
   원신 느낌 플로팅 HUD — 스킬 다이얼 아이콘 치비 통일 보조 모듈
   ────────────────────────────────────────────────────────────────────────────────
   · 승인 시안(tmp-v169-3styles/style-2-genshin.png)의 스킬 3슬롯 = 치비 풀컬러 PNG.
   · 게임의 v161 병렬 4 모듈은 3슬롯·ULT 에 48종 인라인 SVG(data URI)를 `--v143-ico` 로 주입한다.
     이 모듈은 그 값을 건드리지 않고, 현재 장착 스킬(V143.slotDef(cls,i).icon)의 치비 PNG 를
     `--v169-ico` 로 따로 내려준다 → style-v169-genshin-hud.css 가 우선 사용한다.
     · 클래스 · 스킬 편성 변경 시 자동 갱신 (350ms 폴링 · 값이 같으면 쓰기 0)
     · ULT 아이콘은 CSS 고정(assets/icons/v169/ult_burst.png — 황금 검 폭발)
   · #70225 "안맞는 아이콘만 수정" — 치비 세트에서 평면 별(sparkle_pop)만 톤이 얕아
     풍부한 치비 `thunder_bow`(번개 활 · 44472 MP 40 자리)로 바꿔 내려준다.
     (kite_shield · wind_dagger 등 나머지 치비는 그대로)
   · v171(44575) MP 40 단순 노란 별(star_gold) 잔존 — FIX 맵에 star_gold→fire_staff 추가.
     팔라딘 기본 편성 ③«심판의 빛»(MP 40)이 star_gold 라 교체표에 없던 것이 원인.
   · 저장 · 상태 변경 · 게임 로직 0. UI 표시용 CSS 변수만 설정한다.
   ──────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var V = '?v=167';
  var BASE = 'assets/icons/chibi/128/';
  var BTN = ['btnSkill', 'btnSkill2', 'btnSkill3'];
  /* 치비 세트에서 톤이 얕은 아이콘만 풍부한 치비로 교체 (#70225 · v171 44575)
     · sparkle_pop(평면 별) → thunder_bow(번개 활)
     · star_gold(단순 노란 별 — 팔라딘 ③ MP 40 · 마녀 ① · 성직자 ①) → fire_staff(불꽃 지팡이) */
  var FIX = { sparkle_pop: 'thunder_bow', star_gold: 'fire_staff' };
  function fixId(id) { return (id && FIX[id]) || id; }
  function url(id) { return 'url("' + BASE + id + '.png' + V + '")'; }
  function v143() { return (D && D.V143S) || window.CPL.V143 || null; }
  function clsOf() { try { var g = (D.D && D.D.game) || (window.CPL && window.CPL.D && window.CPL.D.game) || {}; return (g.hero && g.hero.cls) || 'knight'; } catch (e) { return 'knight'; } }

  var lastKey = '';
  function sync(force) {
    try {
      var api = v143();
      if (!api || typeof api.slotDef !== 'function') return false;
      var cls = clsOf();
      var ids = [], i;
      for (i = 0; i < 3; i++) {
        var def = null;
        try { def = api.slotDef(cls, i); } catch (e) { def = null; }
        ids.push(fixId(def && def.icon ? String(def.icon) : ''));
      }
      var key = cls + '|' + ids.join(',');
      if (!force && key === lastKey) return true;
      lastKey = key;
      for (i = 0; i < 3; i++) {
        var btn = document.getElementById(BTN[i]);
        if (!btn || !ids[i]) continue;
        var want = url(ids[i]);
        if (btn.style.getPropertyValue('--v169-ico') !== want) btn.style.setProperty('--v169-ico', want);
      }
      return true;
    } catch (e) { return false; }
  }

  function tick() { sync(false); }
  /* 이 스크립트는 </body> 직전(index.html 끝)에서 실행 → HUD 버튼 DOM 은 이미 존재한다. 즉시 1회 + DOMContentLoaded 보강 */
  sync(true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { sync(true); });
  setInterval(tick, 350);
  setTimeout(function () { sync(true); }, 900);
  setTimeout(function () { sync(true); }, 2400);

  window.CPL.V169 = { version: 169, sync: sync, clsOf: clsOf, iconUrl: url, fix: FIX, fixId: fixId, BTN: BTN.slice() };
})(window.CPL);
