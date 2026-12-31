/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=144 — 모달·시트·팝업 우상단 닫기 버튼 접근성 통일 (#59832)
   · 모든 닫기 버튼(✕ 아이콘 단독)에 aria-label="닫기" 부여 (CSS: style-v121-modal-x.css)
   · 동적으로 생성되는 모달(던전 지도 · 알까기 · 8인 방 · 스킬 교체 · 주사위 파크 · 랭킹 · 출석 · 매치-3 도움말)도 MutationObserver 로 즉시 적용 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
var SELS = [
  '.v9-sheet > .sheet-head > .v9-back',
  '#arenaLadder > .sheet-head > .v9-back',
  '#hudMenu .hm-head > .v9-back',
  '#aquaEggModal .aeg-x', '#aquaRoomModal .aqr-x',
  '#v105SkillSheet .v105-ss-head > button',
  '#dgMapPanel #dgMapClose',
  '#cplArcadePark .pk-x', '#cplRankSheet .cplrk-x', '#cplRetOverlay .cpl-ret-close',
  '#m3HelpSheet .m3-help-x'
];
var SEL = SELS.join(',');
function mark(el){
  try {
    if (!el || el.nodeType !== 1) return;
    if (el.getAttribute('aria-label') !== '닫기') el.setAttribute('aria-label', '닫기');
    if (el.getAttribute('title')) el.removeAttribute('title');
  } catch (e) {}
}
function scan(root){
  try {
    var r = root && root.nodeType === 1 ? root : document;
    if (r.matches && r.matches(SEL)) mark(r);
    var list = r.querySelectorAll ? r.querySelectorAll(SEL) : [];
    for (var i = 0; i < list.length; i++) mark(list[i]);
  } catch (e) {}
}
function boot(){
  scan(document);
  try {
    var mo = new MutationObserver(function(muts){
      for (var i = 0; i < muts.length; i++) {
        var ad = muts[i].addedNodes;
        for (var j = 0; j < ad.length; j++) if (ad[j].nodeType === 1) scan(ad[j]);
      }
    });
    mo.observe(document.body || document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
D.V121_UI = { sel: SELS, scan: scan };
})(window.CPL);
