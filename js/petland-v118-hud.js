/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=149 — HUD 하단 가림(주소창) 보정 보조
   #59170 · 43749: 삼성 인터넷 등 하단 주소창이 있는 브라우저에서 visualViewport 가 실제로 줄어드는 만큼
   --v118-vvbot 을 올려 하단 버튼(결투장 교체·기술!·공격!, 본게임 액션·퀵슬롯)이 주소창 위로 편안히 뜨게 한다. */
(function () {
  'use strict';
  var root = document.documentElement;
  var last = -1;
  function syncVV() {
    var vv = window.visualViewport;
    var occl = 0;
    if (vv) {
      occl = Math.round(window.innerHeight - vv.height - (vv.offsetTop || 0));
      if (occl < 0) occl = 0;
      if (occl > 220) occl = 220;
    }
    if (occl !== last) { last = occl; root.style.setProperty('--v118-vvbot', occl + 'px'); }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncVV);
    window.visualViewport.addEventListener('scroll', syncVV);
  }
  window.addEventListener('resize', syncVV);
  window.addEventListener('orientationchange', syncVV);
  syncVV();
  setInterval(syncVV, 1500);
})();
