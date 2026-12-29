/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v114 — 신규 모듈 런타임 연결 (window.CPL.V114WIRE)
   · 오락실 허브 상단에 '주사위 파크' · '랭킹' 진입 버튼 주입 (CPL_PARK · CPL_RANKING)
   · 본게임 우상단 트로피(#btnRank) → 통합 랭킹 시트
   · 아쿠아 랭킹 칩([data-v59rank])은 petland-arcade-ui.js 에서 CPL_RANKING.open('aqua') 우선으로 연결
   · 어떤 모듈이 없어도 예외 0 (전부 옵셔널 가드) */
(function (root) {
'use strict';
if (!root || root.CPL_V114WIRE) return;
root.CPL_V114WIRE = { version: '114', ready: true };

function AUI() { try { return root.CPL && root.CPL.UI && root.CPL.UI.arcade; } catch (e) { return null; } }

function hubLinksHtml() {
  return '<div class="v114-hub-links">' +
    '<button type="button" class="v114-hub-link" id="v114ParkBtn" aria-label="주사위 파크 열기">' +
      '<img src="assets/artpack/mechanics/candy.webp?v=114" alt="" draggable="false"><span>주사위 파크</span></button>' +
    '<button type="button" class="v114-hub-link" id="v114RankBtn" aria-label="통합 랭킹 열기">' +
      '<img src="assets/artpack/milestones/champion_medal.webp?v=114" alt="" draggable="false"><span>랭킹</span></button>' +
  '</div>';
}
function injectHubLinks() {
  try {
    var body = document.getElementById('arcadeBody'); if (!body) return;
    if (body.querySelector('.v114-hub-links')) return;
    var anchor = body.querySelector('.v98-mode-row') || body.querySelector('.arc-mode-row') || body.querySelector('.arc-top');
    if (!anchor) return;
    anchor.insertAdjacentHTML('afterend', hubLinksHtml());
  } catch (e) {}
}
function wrapHub() {
  try {
    var a = AUI(); if (!a || typeof a.renderHub !== 'function' || a.renderHub.__v114w) return;
    var orig = a.renderHub;
    var wrapped = function () {
      var r = orig.apply(this, arguments);
      try { injectHubLinks(); } catch (e) {}
      return r;
    };
    wrapped.__v114w = true;
    a.renderHub = wrapped;
  } catch (e) {}
}
function openRank(tab) {
  try {
    if (root.CPL_RANKING && typeof root.CPL_RANKING.open === 'function') { root.CPL_RANKING.open(tab || 'codex'); return true; }
  } catch (e) {}
  return false;
}
function openPark(tab) {
  try {
    if (root.CPL_PARK && typeof root.CPL_PARK.open === 'function') { root.CPL_PARK.open(tab || 'dice'); return true; }
  } catch (e) {}
  return false;
}
function onDocClick(e) {
  try {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#btnRank')) { e.preventDefault(); openRank('codex'); return; }
    if (t.closest('#v114RankBtn')) { e.preventDefault(); openRank('codex'); return; }
    if (t.closest('#v114ParkBtn')) { e.preventDefault(); openPark('dice'); return; }
  } catch (er) {}
}

function boot() {
  wrapHub();
  try { document.addEventListener('click', onDocClick, false); } catch (e) {}
  /* 허브가 이미 열려 있으면 버튼 바로 주입 */
  try { if (document.getElementById('arcadeBody')) injectHubLinks(); } catch (e) {}
}
/* 다른 스크립트가 모두 로드된 뒤(이 스크립트는 </body> 직전) + DOMContentLoaded 재시도 */
try { boot(); } catch (e) {}
try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true }); } catch (e) {}
try { setTimeout(boot, 800); } catch (e) {}

root.CPL_V114WIRE.wire = function () { wrapHub(); injectHubLinks(); return true; };
root.CPL_V114WIRE.openRank = openRank;
root.CPL_V114WIRE.openPark = openPark;
})(typeof window !== 'undefined' ? window : globalThis);
