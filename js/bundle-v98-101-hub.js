/* ══════════════════════════════════════════════════════════════════════════════
   js/bundle-v98-101-hub.js — v175 병렬 3 런타임 JS 번들 (연속 Concat · index.html 로드 순서 100% 동일)
   원본 6개: petland-v98-hub.js → petland-v100.js → petland-v101-games.js → petland-v101.js → petland-content.js → petland-campaign.js
   각 청크 앞 ─── [i/n] 원본파일명 ─── 마커 · 청크 경계 \n;\n 안전 구분자(세미콜론 누락 대비)
   원본 텍스트 무수정(1바이트도 변경 없음) — 생성 2027-01-02 v175
   ══════════════════════════════════════════════════════════════════════════════ */

/* ─── [1/6] petland-v98-hub.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.8 — 본게임 메인 타이틀 로고 + 오락실 목록형 허브 (v9.8-A)
   · #titleScr .title-logo-wrap 안의 구 버스트 워드마크를 v9.8 Supercell-style 3단 로고(SVG)로 교체
   · UI.arcade.renderHub 를 목록형 허브(실제 플레이 썸네일 + 게임별 개성 타이틀 배지 + PLAY!)로 교체
   ※ 기존 petland-arcade-ui.js 의 DOM 계약(#arcadeClose, [data-arc-mode], .arc-card, .arc-toggle-stages,
     [data-arc-start], [data-sv-mode], #svShopOpen, #arcHotChip, #arcMasterFill)을 그대로 유지한다. */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
if (!UI || !UI.arcade || !D.ARCADE_GAMES) return;
const AUI = UI.arcade;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const IC = UI.ICON || {};
const V98 = D.V98 = D.V98 || {};

V98.VERSION = '9.8.0';
V98.THUMB_BASE = 'assets/hub-thumbs/';
V98.THUMB = {
  rush: 'rush.png', petdoku: 'petdoku.png', survival: 'survival.png', match3: 'match3.png', mole: 'mole.png',
  bungeo: 'bungeo.png', blockblast: 'blockblast.png', arrow: 'arrow.png', potionsort: 'potionsort.png', helix: 'helix.png', tidy: 'tidy.png', tileking: 'tileking.png'
};
/* 게임별 개성 타이틀 배지 + 빠른 태그 + 대표 아이콘 */
V98.META = {
  rush:       { short: '팡팡 러시!',         tag: '게이트 돌파', icon: 'bolt' },
  petdoku:    { short: '펫도쿠',            tag: '숫자 퍼즐',   icon: 'choco' },
  survival:   { short: '몬스터 웨이브!',   tag: '3분·10분·무한', icon: 'aura' },
  match3:     { short: '스위트 팡팡!',     tag: '캔디 퍼즐',   icon: 'candy' },
  mole:       { short: '두더지 팡!',        tag: '순발력',      icon: 'mallet' },
  bungeo:     { short: '붕어빵 타이쿤',     tag: '요리 타이쿤', icon: 'flame' },
  blockblast: { short: '블럭 블라스트',     tag: '보석 블록',   icon: 'box' },
  arrow:      { short: '애로우 이스케이프', tag: '탈출 퍼즐',   icon: 'next' },
  potionsort: { short: '포션 소트',         tag: '색 정렬',     icon: 'luck' },
  helix:      { short: '헬릭스 점프',       tag: '타워 액션',   icon: 'spin' },
  tidy:       { short: '정리 하우스',       tag: '수납 정리',   icon: 'home' },
  tileking:   { short: '타일 트리오!',     tag: '타일 매치',   icon: 'crown' }
};
/* v128: 허브 카드 소개문 전수 대조 — 정의원본(petland-v96-core.js·v106-games.js·data.js)은 무접촉(병렬 충돌 0),
   실제 규칙과 어긋난 소개문만 허브 표시용으로 정정한다.
   · aqua: '(구) 60초마다 먹이 폭주' → v89 부터 콤보 게이지 100 충전형 FRENZY 6초(성장·XP ×2), AI 라이벌 8 → 9마리(aqDesiredBots 10-1-친구)
   · match3: 4개=로켓 · L/T=폭탄 · 5개=무지개 에 2×2=프로펠러(v57 규칙) 누락분 보완
   · tileking: 도구 4종(되돌리기·마법봉·섞기·올리기)인데 '3종'으로 적혀 있던 것 정정 */
V98.DESC = {
  aqua: '넓은 바다를 헤엄치며 작은 물고기를 냠냠! 먹을수록 몸집이 커지고 AI 라이벌 9마리와 TOP 5 경쟁! 콤보 게이지를 채우면 FRENZY 6초(성장·XP ×2), 황금 금붕어를 먹으면 5초 피버 먹방!',
  match3: '간식을 3개 이상 나란히 매치! 4개는 로켓 · L/T자 폭탄 · 5개는 무지개 간식 · 2×2는 프로펠러로 연쇄 폭발을 터뜨리세요.',
  tileking: '겹겹이 쌓인 비스듬한 젤리 타일! 맨 위 타일을 탭해 7칸 트레이에 모으고 같은 타일 3개를 매치! 되돌리기·마법봉·섞기·올리기 4종 아이템!'
};
/* v128: 아쿠아 허브 한 줄 이야기 — v106-games 의 CUSTOM_ROUTE.aqua.humor 는 '라이벌 8마리'(구 8봇 시절)라서
   현재 aqDesiredBots(10-1-친구, 기본 9마리)와 어긋난 숫자만 허브 표시용으로 정정(원본 파일 무접촉). */
V98.STORY = { aqua: '배고픈 금붕어가 라이벌 9마리를 제치고 바다 먹방 왕좌에 오른다.' };

/* ================================================================ 1) 본게임 메인 타이틀 로고 (Supercell-style chunky 3D wordmark) */
V98.LOGO_SVG = `<svg class="title-wordmark v98-logo" viewBox="-14 -12 788 452" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="PANGPANG PET WORLD 팡팡 펫 월드"><defs><linearGradient id="ppGold1" gradientUnits="userSpaceOnUse" x1="0" y1="52" x2="0" y2="150"><stop offset="0" stop-color="#FFF6C2"/><stop offset="0.36" stop-color="#FFD62E"/><stop offset="0.72" stop-color="#FF9A14"/><stop offset="1" stop-color="#F06A00"/></linearGradient><linearGradient id="ppGold2" gradientUnits="userSpaceOnUse" x1="0" y1="178" x2="0" y2="276"><stop offset="0" stop-color="#FFF6C2"/><stop offset="0.36" stop-color="#FFD62E"/><stop offset="0.72" stop-color="#FF9A14"/><stop offset="1" stop-color="#F06A00"/></linearGradient><linearGradient id="ppRib" gradientUnits="userSpaceOnUse" x1="0" y1="302" x2="0" y2="372"><stop offset="0" stop-color="#3D52C2"/><stop offset="1" stop-color="#121A48"/></linearGradient><filter id="ppShadow" x="-15%" y="-15%" width="130%" height="145%"><feDropShadow dx="0" dy="13" stdDeviation="6" flood-color="#05031A" flood-opacity="0.42"/></filter><clipPath id="ppHi1"><rect x="0" y="46" width="760" height="30"/></clipPath><clipPath id="ppHi2"><rect x="0" y="172" width="760" height="30"/></clipPath><linearGradient id="ppSide" gradientUnits="userSpaceOnUse" x1="0" y1="52" x2="0" y2="290"><stop offset="0" stop-color="#2B2168"/><stop offset="1" stop-color="#120D34"/></linearGradient></defs><g font-family="'Luckiest Guy','Fredoka','Jalnan','YGJalnan','Jua',sans-serif" font-size="132" text-anchor="middle" filter="url(#ppShadow)"><g transform="translate(0,15)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="81.7" y="150.0" transform="rotate(-4 81.7 102.0)">P</text><text x="162.9" y="150.0" transform="rotate(3 162.9 102.0)">A</text><text x="250.6" y="150.0" transform="rotate(-2 250.6 102.0)">N</text><text x="338.4" y="150.0" transform="rotate(4 338.4 102.0)">G</text><text x="419.6" y="150.0" transform="rotate(-3 419.6 102.0)">P</text><text x="500.8" y="150.0" transform="rotate(2 500.8 102.0)">A</text><text x="588.6" y="150.0" transform="rotate(-4 588.6 102.0)">N</text><text x="676.3" y="150.0" transform="rotate(3 676.3 102.0)">G</text></g><g transform="translate(0,13)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="81.7" y="150.0" transform="rotate(-4 81.7 102.0)">P</text><text x="162.9" y="150.0" transform="rotate(3 162.9 102.0)">A</text><text x="250.6" y="150.0" transform="rotate(-2 250.6 102.0)">N</text><text x="338.4" y="150.0" transform="rotate(4 338.4 102.0)">G</text><text x="419.6" y="150.0" transform="rotate(-3 419.6 102.0)">P</text><text x="500.8" y="150.0" transform="rotate(2 500.8 102.0)">A</text><text x="588.6" y="150.0" transform="rotate(-4 588.6 102.0)">N</text><text x="676.3" y="150.0" transform="rotate(3 676.3 102.0)">G</text></g><g transform="translate(0,11)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="81.7" y="150.0" transform="rotate(-4 81.7 102.0)">P</text><text x="162.9" y="150.0" transform="rotate(3 162.9 102.0)">A</text><text x="250.6" y="150.0" transform="rotate(-2 250.6 102.0)">N</text><text x="338.4" y="150.0" transform="rotate(4 338.4 102.0)">G</text><text x="419.6" y="150.0" transform="rotate(-3 419.6 102.0)">P</text><text x="500.8" y="150.0" transform="rotate(2 500.8 102.0)">A</text><text x="588.6" y="150.0" transform="rotate(-4 588.6 102.0)">N</text><text x="676.3" y="150.0" transform="rotate(3 676.3 102.0)">G</text></g><g transform="translate(0,9)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="81.7" y="150.0" transform="rotate(-4 81.7 102.0)">P</text><text x="162.9" y="150.0" transform="rotate(3 162.9 102.0)">A</text><text x="250.6" y="150.0" transform="rotate(-2 250.6 102.0)">N</text><text x="338.4" y="150.0" transform="rotate(4 338.4 102.0)">G</text><text x="419.6" y="150.0" transform="rotate(-3 419.6 102.0)">P</text><text x="500.8" y="150.0" transform="rotate(2 500.8 102.0)">A</text><text x="588.6" y="150.0" transform="rotate(-4 588.6 102.0)">N</text><text x="676.3" y="150.0" transform="rotate(3 676.3 102.0)">G</text></g><g transform="translate(0,7)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="81.7" y="150.0" transform="rotate(-4 81.7 102.0)">P</text><text x="162.9" y="150.0" transform="rotate(3 162.9 102.0)">A</text><text x="250.6" y="150.0" transform="rotate(-2 250.6 102.0)">N</text><text x="338.4" y="150.0" transform="rotate(4 338.4 102.0)">G</text><text x="419.6" y="150.0" transform="rotate(-3 419.6 102.0)">P</text><text x="500.8" y="150.0" transform="rotate(2 500.8 102.0)">A</text><text x="588.6" y="150.0" transform="rotate(-4 588.6 102.0)">N</text><text x="676.3" y="150.0" transform="rotate(3 676.3 102.0)">G</text></g><g transform="translate(0,5)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="81.7" y="150.0" transform="rotate(-4 81.7 102.0)">P</text><text x="162.9" y="150.0" transform="rotate(3 162.9 102.0)">A</text><text x="250.6" y="150.0" transform="rotate(-2 250.6 102.0)">N</text><text x="338.4" y="150.0" transform="rotate(4 338.4 102.0)">G</text><text x="419.6" y="150.0" transform="rotate(-3 419.6 102.0)">P</text><text x="500.8" y="150.0" transform="rotate(2 500.8 102.0)">A</text><text x="588.6" y="150.0" transform="rotate(-4 588.6 102.0)">N</text><text x="676.3" y="150.0" transform="rotate(3 676.3 102.0)">G</text></g><g transform="translate(0,3)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="81.7" y="150.0" transform="rotate(-4 81.7 102.0)">P</text><text x="162.9" y="150.0" transform="rotate(3 162.9 102.0)">A</text><text x="250.6" y="150.0" transform="rotate(-2 250.6 102.0)">N</text><text x="338.4" y="150.0" transform="rotate(4 338.4 102.0)">G</text><text x="419.6" y="150.0" transform="rotate(-3 419.6 102.0)">P</text><text x="500.8" y="150.0" transform="rotate(2 500.8 102.0)">A</text><text x="588.6" y="150.0" transform="rotate(-4 588.6 102.0)">N</text><text x="676.3" y="150.0" transform="rotate(3 676.3 102.0)">G</text></g><g fill="url(#ppGold1)" stroke="#FFFFFF" stroke-width="14" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke"><text x="81.7" y="150.0" transform="rotate(-4 81.7 102.0)">P</text><text x="162.9" y="150.0" transform="rotate(3 162.9 102.0)">A</text><text x="250.6" y="150.0" transform="rotate(-2 250.6 102.0)">N</text><text x="338.4" y="150.0" transform="rotate(4 338.4 102.0)">G</text><text x="419.6" y="150.0" transform="rotate(-3 419.6 102.0)">P</text><text x="500.8" y="150.0" transform="rotate(2 500.8 102.0)">A</text><text x="588.6" y="150.0" transform="rotate(-4 588.6 102.0)">N</text><text x="676.3" y="150.0" transform="rotate(3 676.3 102.0)">G</text></g><g clip-path="url(#ppHi1)" fill="#FFFFFF" opacity="0.34" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round" paint-order="stroke"><text x="81.7" y="150.0" transform="rotate(-4 81.7 102.0)">P</text><text x="162.9" y="150.0" transform="rotate(3 162.9 102.0)">A</text><text x="250.6" y="150.0" transform="rotate(-2 250.6 102.0)">N</text><text x="338.4" y="150.0" transform="rotate(4 338.4 102.0)">G</text><text x="419.6" y="150.0" transform="rotate(-3 419.6 102.0)">P</text><text x="500.8" y="150.0" transform="rotate(2 500.8 102.0)">A</text><text x="588.6" y="150.0" transform="rotate(-4 588.6 102.0)">N</text><text x="676.3" y="150.0" transform="rotate(3 676.3 102.0)">G</text></g></g><g font-family="'Luckiest Guy','Fredoka','Jalnan','YGJalnan','Jua',sans-serif" font-size="132" text-anchor="middle" filter="url(#ppShadow)"><g transform="translate(0,15)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="88.9" y="276.0" transform="rotate(3 88.9 228.0)">P</text><text x="160.2" y="276.0" transform="rotate(-3 160.2 228.0)">E</text><text x="227.5" y="276.0" transform="rotate(2 227.5 228.0)">T</text><text x="349.6" y="276.0" transform="rotate(0 349.6 228.0)">W</text><text x="451.9" y="276.0" transform="rotate(-3 451.9 228.0)">O</text><text x="534.4" y="276.0" transform="rotate(3 534.4 228.0)">R</text><text x="604.4" y="276.0" transform="rotate(-2 604.4 228.0)">L</text><text x="672.4" y="276.0" transform="rotate(3 672.4 228.0)">D</text></g><g transform="translate(0,13)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="88.9" y="276.0" transform="rotate(3 88.9 228.0)">P</text><text x="160.2" y="276.0" transform="rotate(-3 160.2 228.0)">E</text><text x="227.5" y="276.0" transform="rotate(2 227.5 228.0)">T</text><text x="349.6" y="276.0" transform="rotate(0 349.6 228.0)">W</text><text x="451.9" y="276.0" transform="rotate(-3 451.9 228.0)">O</text><text x="534.4" y="276.0" transform="rotate(3 534.4 228.0)">R</text><text x="604.4" y="276.0" transform="rotate(-2 604.4 228.0)">L</text><text x="672.4" y="276.0" transform="rotate(3 672.4 228.0)">D</text></g><g transform="translate(0,11)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="88.9" y="276.0" transform="rotate(3 88.9 228.0)">P</text><text x="160.2" y="276.0" transform="rotate(-3 160.2 228.0)">E</text><text x="227.5" y="276.0" transform="rotate(2 227.5 228.0)">T</text><text x="349.6" y="276.0" transform="rotate(0 349.6 228.0)">W</text><text x="451.9" y="276.0" transform="rotate(-3 451.9 228.0)">O</text><text x="534.4" y="276.0" transform="rotate(3 534.4 228.0)">R</text><text x="604.4" y="276.0" transform="rotate(-2 604.4 228.0)">L</text><text x="672.4" y="276.0" transform="rotate(3 672.4 228.0)">D</text></g><g transform="translate(0,9)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="88.9" y="276.0" transform="rotate(3 88.9 228.0)">P</text><text x="160.2" y="276.0" transform="rotate(-3 160.2 228.0)">E</text><text x="227.5" y="276.0" transform="rotate(2 227.5 228.0)">T</text><text x="349.6" y="276.0" transform="rotate(0 349.6 228.0)">W</text><text x="451.9" y="276.0" transform="rotate(-3 451.9 228.0)">O</text><text x="534.4" y="276.0" transform="rotate(3 534.4 228.0)">R</text><text x="604.4" y="276.0" transform="rotate(-2 604.4 228.0)">L</text><text x="672.4" y="276.0" transform="rotate(3 672.4 228.0)">D</text></g><g transform="translate(0,7)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="88.9" y="276.0" transform="rotate(3 88.9 228.0)">P</text><text x="160.2" y="276.0" transform="rotate(-3 160.2 228.0)">E</text><text x="227.5" y="276.0" transform="rotate(2 227.5 228.0)">T</text><text x="349.6" y="276.0" transform="rotate(0 349.6 228.0)">W</text><text x="451.9" y="276.0" transform="rotate(-3 451.9 228.0)">O</text><text x="534.4" y="276.0" transform="rotate(3 534.4 228.0)">R</text><text x="604.4" y="276.0" transform="rotate(-2 604.4 228.0)">L</text><text x="672.4" y="276.0" transform="rotate(3 672.4 228.0)">D</text></g><g transform="translate(0,5)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="88.9" y="276.0" transform="rotate(3 88.9 228.0)">P</text><text x="160.2" y="276.0" transform="rotate(-3 160.2 228.0)">E</text><text x="227.5" y="276.0" transform="rotate(2 227.5 228.0)">T</text><text x="349.6" y="276.0" transform="rotate(0 349.6 228.0)">W</text><text x="451.9" y="276.0" transform="rotate(-3 451.9 228.0)">O</text><text x="534.4" y="276.0" transform="rotate(3 534.4 228.0)">R</text><text x="604.4" y="276.0" transform="rotate(-2 604.4 228.0)">L</text><text x="672.4" y="276.0" transform="rotate(3 672.4 228.0)">D</text></g><g transform="translate(0,3)" fill="url(#ppSide)" stroke="url(#ppSide)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><text x="88.9" y="276.0" transform="rotate(3 88.9 228.0)">P</text><text x="160.2" y="276.0" transform="rotate(-3 160.2 228.0)">E</text><text x="227.5" y="276.0" transform="rotate(2 227.5 228.0)">T</text><text x="349.6" y="276.0" transform="rotate(0 349.6 228.0)">W</text><text x="451.9" y="276.0" transform="rotate(-3 451.9 228.0)">O</text><text x="534.4" y="276.0" transform="rotate(3 534.4 228.0)">R</text><text x="604.4" y="276.0" transform="rotate(-2 604.4 228.0)">L</text><text x="672.4" y="276.0" transform="rotate(3 672.4 228.0)">D</text></g><g fill="url(#ppGold2)" stroke="#FFFFFF" stroke-width="14" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke"><text x="88.9" y="276.0" transform="rotate(3 88.9 228.0)">P</text><text x="160.2" y="276.0" transform="rotate(-3 160.2 228.0)">E</text><text x="227.5" y="276.0" transform="rotate(2 227.5 228.0)">T</text><text x="349.6" y="276.0" transform="rotate(0 349.6 228.0)">W</text><text x="451.9" y="276.0" transform="rotate(-3 451.9 228.0)">O</text><text x="534.4" y="276.0" transform="rotate(3 534.4 228.0)">R</text><text x="604.4" y="276.0" transform="rotate(-2 604.4 228.0)">L</text><text x="672.4" y="276.0" transform="rotate(3 672.4 228.0)">D</text></g><g clip-path="url(#ppHi2)" fill="#FFFFFF" opacity="0.34" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round" paint-order="stroke"><text x="88.9" y="276.0" transform="rotate(3 88.9 228.0)">P</text><text x="160.2" y="276.0" transform="rotate(-3 160.2 228.0)">E</text><text x="227.5" y="276.0" transform="rotate(2 227.5 228.0)">T</text><text x="349.6" y="276.0" transform="rotate(0 349.6 228.0)">W</text><text x="451.9" y="276.0" transform="rotate(-3 451.9 228.0)">O</text><text x="534.4" y="276.0" transform="rotate(3 534.4 228.0)">R</text><text x="604.4" y="276.0" transform="rotate(-2 604.4 228.0)">L</text><text x="672.4" y="276.0" transform="rotate(3 672.4 228.0)">D</text></g></g><g><rect x="196" y="309" width="368" height="70" rx="35" fill="#140F33"/><rect x="196" y="302" width="368" height="70" rx="35" fill="url(#ppRib)" stroke="#140F33" stroke-width="7"/><rect x="218" y="310" width="324" height="15" rx="7.5" fill="#FFFFFF" opacity="0.20"/><text x="380" y="357" font-family="'Jalnan','YGJalnan','여기어때 잘난체','Jua',sans-serif" font-size="52" text-anchor="middle" fill="#FFFFFF" stroke="#121A48" stroke-width="6" stroke-linejoin="round" paint-order="stroke" letter-spacing="1">팡팡 펫 월드</text></g><g transform="translate(380 21) rotate(0) scale(0.72)"><path d="M0 -24 L6.5 -6.5 L24 0 L6.5 6.5 L0 24 L-6.5 6.5 L-24 0 L-6.5 -6.5 Z" fill="#FFE24A" stroke="#140F33" stroke-width="5.2" stroke-linejoin="round"/></g><g transform="translate(704 318) rotate(14) scale(0.78)"><path d="M0 -24 L6.5 -6.5 L24 0 L6.5 6.5 L0 24 L-6.5 6.5 L-24 0 L-6.5 -6.5 Z" fill="#3DE0FF" stroke="#140F33" stroke-width="5.2" stroke-linejoin="round"/></g><g transform="translate(58 320) rotate(-8) scale(0.72)"><path d="M0 -24 L6.5 -6.5 L24 0 L6.5 6.5 L0 24 L-6.5 6.5 L-24 0 L-6.5 -6.5 Z" fill="#FF86C6" stroke="#140F33" stroke-width="5.2" stroke-linejoin="round"/></g></svg>`;

V98.installTitleLogo = function(){
  try {
    const wrap = document.querySelector('#titleScr .title-logo-wrap'); if (!wrap) return false;
    if (wrap.getAttribute('data-brand') === 'p1' || wrap.getAttribute('data-v98-logo') === '1') return true;
    wrap.innerHTML = V98.LOGO_SVG;
    wrap.setAttribute('data-v98-logo', '1');
    return true;
  } catch (e) { return false; }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', V98.installTitleLogo);
else V98.installTitleLogo();
setTimeout(V98.installTitleLogo, 700);
setTimeout(V98.installTitleLogo, 2200);

/* 타이틀 말풍선·이모트가 v9.8 로고를 가리지 않도록 가드 보강 (세로/가로 모두) */
function logoRect(){ try { const w = document.querySelector('#titleScr .title-logo-wrap'); if (!w) return null; const r = w.getBoundingClientRect(); return r.width ? { l: r.left, r: r.right, t: r.top, b: r.bottom } : null; } catch (e) { return null; } }
function hitsLogo(x, y, z, pad){
  try {
    const g = logoRect(); const T = W && W.title; if (!g || !T || !T.cam || !window.THREE) return false;
    const v = new window.THREE.Vector3(x, y, z).project(T.cam); if (v.z >= 1) return false;
    const px = (v.x * 0.5 + 0.5) * window.innerWidth, py = (-v.y * 0.5 + 0.5) * window.innerHeight;
    return px > g.l - pad && px < g.r + pad && py < g.b + pad && py > g.t - 140;
  } catch (e) { return false; }
}
if (W && typeof W.titleBubble === 'function') {
  const _tb98 = W.titleBubble;
  W.titleBubble = function(text, x, y, z){ if (hitsLogo(x, y, z, 48)) return; return _tb98.apply(this, arguments); };
}
if (W && typeof W.titleEmote === 'function') {
  const _te98 = W.titleEmote;
  W.titleEmote = function(kind, x, y, z){ if (hitsLogo(x, y, z, 16)) return; return _te98.apply(this, arguments); };
}

/* ================================================================ 2) 오락실 목록형 허브 */
function fmtTime(sec){ sec = Math.max(0, Math.round(sec)); const mm = Math.floor(sec / 60), ss = sec % 60; return mm + ':' + String(ss).padStart(2, '0'); }
function starStr(n, max){ let s = ''; for (let i = 0; i < (max || 3); i++) s += '<i class="st ' + (i < n ? 'on' : '') + '">' + IC.star + '</i>'; return '<span class="stars">' + s + '</span>'; }
function pityBlock(gameId){
  const def = D.ARCADE_GAMES[gameId]; const ag = D.arcadeGame(gameId); const cnt = D.arcadeCounter(gameId); const pity = ag.pity || 0;
  const rows = def.pity.map((th, i) => { const rw = def.pityRewards[i]; const done = !!ag.claimed[rw.id]; const ready = !done && pity >= th; return '<div class="pity-step ' + (done ? 'done' : ready ? 'ready' : '') + '"><span class="ps-th">' + th + def.counterKo + '</span>' + UI.icon(rw.icon) + '<span class="ps-label">' + esc(rw.label) + '</span>' + (done ? '<i class="ps-ok">' + IC.check + '</i>' : '') + '</div>'; }).join('');
  const nextIdx = def.pity.findIndex((th, i) => !ag.claimed[def.pityRewards[i].id]);
  const lo = nextIdx > 0 ? def.pity[nextIdx - 1] : 0; const hi = nextIdx >= 0 ? def.pity[nextIdx] : def.pity[def.pity.length - 1];
  const pct = nextIdx < 0 ? 100 : clamp((pity - lo) / Math.max(1, hi - lo), 0, 1) * 100;
  return '<div class="pity-gauge"><div class="pg-top"><span>누적 천장 <b>' + pity + '</b>' + (nextIdx >= 0 ? ' / 다음 보상 ' + def.pity[nextIdx] + def.counterKo : ' · 모두 획득!') + '</span><span>' + (nextIdx >= 0 ? esc(def.pityRewards[nextIdx].label) : '완료') + '</span></div><div class="pg-bar"><i style="width:' + pct.toFixed(0) + '%"></i></div><div class="pity-steps">' + rows + '</div></div>';
}
function svShopEntry(){
  const a = D.game.arcade; const sg = a.survivalGold || 0;
  return '<div class="sv-shop-entry"><button type="button" class="arc-shop-btn" id="svShopOpen">' + UI.icon('shop') + '<b>강화 상점</b><span class="sv-shop-gold">' + UI.icon('coin') + '생존 골드 <b>' + sg + '</b></span></button><span class="sv-shop-note">영구 강화 · 환불 없음</span></div>';
}
function extraChips(gid, a, g, ag, def){
  let s = '';
  if (gid === 'petdoku') s += '<span class="ac-chip">' + UI.icon('ticket') + '뽑기권 ' + a.tickets + '</span>';
  if (gid === 'rush') s += '<span class="ac-chip">' + UI.icon('wave') + '버프 티켓 ' + a.buffTickets + '</span>';
  if (gid === 'survival') s += '<span class="ac-chip">' + UI.icon('aura') + '오라 조각 ' + a.shards + '</span>';
  if (gid === 'match3' || gid === 'mole') s += '<span class="ac-chip">' + UI.icon('candy') + '진화 사탕 ' + g.treats + '</span>';
  if (gid === 'mole') s += '<span class="ac-chip">' + UI.icon('spark') + '최고 점수 ' + (ag.bestScore || 0) + '</span>';
  return s;
}

/* ================================================================ v117 테마 · 소품 1:1 매핑 (모든 경로는 저장소 실파일 확인 완료)
   #58263·#43704·#43720: 예전에는 gid 해시로 6바이옴(숲/사막/설원/늪/화산/하늘)을 순환해 아쿠아·서바이벌 밑에
   용암·대장간·화산 소품이 나오는 버그가 있었다. 이제 5게임 각각의 실제 테마 에셋만 1:1로 쓴다. */
V98.THEMES = {
  aqua: {
    ko: '오션 먹방!', place: '산호초 바다', deep: '#0B4A6B', accent: '#12A6D8',
    bg: 'assets/artpack/backgrounds/aquarium.webp',
    icon: 'assets/icons/chibi/128/fish_cute.png',
    /* v132: 아쿠아·바다 소품 4종을 치비 PNG 로 통일 (진주 조개 · 산호 보석 · 불가사리 · 아기 문어)
       v133: 해양 치비 8종(fish8) 추가 — 허브 소품 8종(기존 4 + 흰동가리·복어·아기 바다거북·꽃게), 로드맵 pool 에 8종 전부 */
    props: ['assets/icons/chibi/128/pearl_shell.png', 'assets/icons/chibi/128/coral_gem.png', 'assets/icons/chibi/128/starfish_cute.png', 'assets/icons/chibi/128/baby_octopus.png', 'assets/icons/chibi/128/fish_clown.png', 'assets/icons/chibi/128/fish_puffer.png', 'assets/icons/chibi/128/sea_turtle.png', 'assets/icons/chibi/128/crab_red.png'],
    pool: ['assets/artpack/extras/shell.webp', 'assets/artpack/survival-aqua/pearl.webp', 'assets/artpack/survival-aqua/bubble.webp', 'assets/artpack/survival-aqua/fish-clownfish.webp', 'assets/artpack/survival-aqua/fish-blue_tang.webp', 'assets/artpack/suika/fish.webp', 'assets/icons/chibi/128/pearl_shell.png', 'assets/icons/chibi/128/coral_gem.png', 'assets/icons/chibi/128/starfish_cute.png', 'assets/icons/chibi/128/baby_octopus.png', 'assets/icons/chibi/128/fish_clown.png', 'assets/icons/chibi/128/fish_puffer.png', 'assets/icons/chibi/128/sea_turtle.png', 'assets/icons/chibi/128/whale_cute.png', 'assets/icons/chibi/128/seahorse_gold.png', 'assets/icons/chibi/128/jellyfish_pink.png', 'assets/icons/chibi/128/crab_red.png', 'assets/icons/chibi/128/shark_mini.png'],
    chapters: ['산호초 초입', '진주 조개마을', '해초 숲길', '난파선 해구', '심해 발광굴', '바다 왕좌']
  },
  survival: {
    ko: '몬스터 웨이브!', place: '숲의 수호대', deep: '#14532D', accent: '#2F9E58',
    bg: 'assets/artpack/backgrounds/survival.webp',
    icon: 'assets/artpack/map-props/forest_shrine.webp',
    props: ['assets/artpack/map-props/forest_mushroom.webp', 'assets/artpack/map-props/forest_tree.webp', 'assets/artpack/map-props/forest_shrine.webp', 'assets/artpack/map-props/forest_cottage.webp'],
    pool: ['assets/artpack/map-props/forest_mushroom.webp', 'assets/artpack/map-props/forest_tree.webp', 'assets/artpack/map-props/forest_shrine.webp', 'assets/artpack/map-props/forest_cottage.webp', 'assets/artpack/map-props/forest_bridge.webp', 'assets/artpack/map-props/forest_stall.webp'],
    chapters: ['숲의 입구', '버섯 언덕', '고목 다리', '숲의 신전', '달빛 개울', '수호대 성채']
  },
  rush: {
    ko: '팡팡 러시!', place: '성문 전령', deep: '#7A2E12', accent: '#E86800',
    bg: 'assets/artpack/backgrounds/rush.webp',
    icon: 'assets/artpack/map-props/sky_gate.webp',
    props: ['assets/artpack/map-props/sky_gate.webp', 'assets/items/p1-tiers/legendary-shield.webp', 'assets/artpack/extras/crown.webp', 'assets/artpack/milestones/quest_board.webp'],
    pool: ['assets/artpack/map-props/sky_gate.webp', 'assets/items/p1-tiers/legendary-shield.webp', 'assets/artpack/extras/crown.webp', 'assets/artpack/milestones/quest_board.webp', 'assets/artpack/milestones/exploration_flag.webp', 'assets/heroes/portrait/knight.webp'],
    chapters: ['왕성 앞 광장', '방패 병영', '깃발의 거리', '기사의 대로', '성벽 회랑', '왕좌의 탑']
  },
  match3: {
    ko: '스위트 팡팡!', place: '별빛 디저트 공방', deep: '#7A1F4E', accent: '#FF3D9C',
    bg: 'assets/artpack/backgrounds/match3.webp',
    icon: 'assets/icons/chibi/128/cupcake_berry.png',
    /* v132: 디저트 소품 4종을 치비 PNG 로 통일 (딸기 컵케이크 · 핑크 도넛 · 아이스크림 · 롤리팝) */
    props: ['assets/icons/chibi/128/cupcake_berry.png', 'assets/icons/chibi/128/donut_pink.png', 'assets/icons/chibi/128/icecream_cone.png', 'assets/icons/chibi/128/evo_candy.png'],
    pool: ['assets/artpack/mechanics/candy.webp', 'assets/artpack/mechanics/lollipop.webp', 'assets/artpack/mechanics/macaron.webp', 'assets/artpack/mechanics/cupcake.webp', 'assets/artpack/mechanics/donut.webp', 'assets/artpack/mechanics/cookie.webp', 'assets/icons/chibi/128/cupcake_berry.png', 'assets/icons/chibi/128/donut_pink.png', 'assets/icons/chibi/128/icecream_cone.png', 'assets/icons/chibi/128/evo_candy.png'],
    chapters: ['사탕 가게', '마카롱 골목', '컵케이크 오븐', '초콜릿 공방', '도넛 광장', '무지개 베이커리']
  },
  tileking: {
    ko: '타일 트리오!', place: '고대 도감 보관소', deep: '#0B5F59', accent: '#0F766E',
    bg: 'assets/artpack/backgrounds/tileking.webp',
    icon: 'assets/minigames/tile-moonflower.png',
    props: ['assets/minigames/tile-moonflower.png', 'assets/minigames/tile-cat.png', 'assets/minigames/tile-lantern.png', 'assets/minigames/v100-extra/tile-crown.png'],
    pool: ['assets/minigames/tile-moonflower.png', 'assets/minigames/tile-cat.png', 'assets/minigames/tile-lantern.png', 'assets/minigames/v100-extra/tile-crown.png', 'assets/artpack/extras/watering.webp', 'assets/artpack/extras/clover.webp'],
    chapters: ['달빛 정원문', '고양이 등불길', '달꽃 온실', '도감 보관소', '크라운 연못', '타일 신전']
  }
};
V98.THEME_IDS = ['tileking', 'aqua', 'rush', 'survival', 'match3'];
V98.themeFor = function(gid){ return (V98.THEMES && V98.THEMES[gid]) || null; };

/* ================================================================ v120 → v126 로드맵 게임별 고유 6챕터 바이옴
   #59465 승철님 "미니게임 단계도 아니 같은 배경사진 쭈욱 연결해서 이어지면 무슨 의미냐고 단계마다 이미지가 달라져야지!"
   #60482·#60497·#60499 승철님 "미니게임 단계는 다 똑같이 나오는데…" "각 게임에 주인공이 거기 올라와 있어야지"
   → v126: 5개 게임이 같은 6장(ch1~ch6)을 돌려쓰지 않는다. 게임마다 전용 6챕터 배경 일러스트(총 30장, WebP)와
     전용 팔레트(deep 글자 · ring 노드 링 · soft 패턴 · chip 라벨 바탕 · seam 경계 띠 · dot 점선 · glow 현재 글로우)를
     따로 가진다. 챕터 이름도 각 게임 V98.THEMES[gid].chapters 와 1:1로 맞춘다.
   V98.BIOMES 는 미지원 gid 용 안전 폴백(구 공용 6장)으로만 남긴다. */
V98.STAGES_PER_CHAPTER = 5;
V98.CHAPTER_COUNT = 6;
V98.BIOMES = [
  { id: 'meadow',  ko: '초록 초원',    bg: 'assets/images/roadmap/ch1-meadow.webp',        deep: '#1D6B3C', ring: '#3FA34D', soft: '#B9E6A0', chip: '#EEF8E2', seam: '#8FD27F', dot: '#4E9A3A', glow: '#FFF1A8' },
  { id: 'whisper', ko: '속삭임 숲',    bg: 'assets/images/roadmap/ch2-whisper-forest.webp', deep: '#0E5A52', ring: '#16A394', soft: '#9EDFD2', chip: '#E4F5EF', seam: '#59C2AF', dot: '#12897D', glow: '#D9FFB8' },
  { id: 'coral',   ko: '산호 바다',    bg: 'assets/images/roadmap/ch3-coral-sea.webp',      deep: '#0B5C7A', ring: '#12A6D8', soft: '#A6DFF2', chip: '#E3F4FA', seam: '#5CC6E8', dot: '#0E90C2', glow: '#C8F4FF' },
  { id: 'desert',  ko: '황금 사막',    bg: 'assets/images/roadmap/ch4-golden-desert.webp',  deep: '#8A4B0F', ring: '#E8842B', soft: '#F6D3A6', chip: '#FDF0DD', seam: '#F0A85C', dot: '#C4721B', glow: '#FFE9A8' },
  { id: 'snow',    ko: '크리스탈 설원', bg: 'assets/images/roadmap/ch5-crystal-snow.webp',   deep: '#28558A', ring: '#4FA8E8', soft: '#BFE0F7', chip: '#E8F3FC', seam: '#9CCDF0', dot: '#3185C8', glow: '#DFF4FF' },
  { id: 'sky',     ko: '하늘섬 성',    bg: 'assets/images/roadmap/ch6-sky-castle.webp',     deep: '#4B3C9E', ring: '#8B7BE8', soft: '#D3CCF7', chip: '#F1EEFC', seam: '#B4A6F2', dot: '#6F5DD6', glow: '#F0E4FF' }
];
V98.BIOMES_BY_GAME = {
  aqua: [
    { id: 'aqua-coral-gate',     ko: '산호초 초입',    bg: 'assets/images/roadmap/aqua-01-coral-gate.webp',        deep: '#06466B', ring: '#17A9DC', soft: '#A6E4F6', chip: '#E2F5FC', seam: '#58C8EE', dot: '#0E93C4', glow: '#C4F2FF', motif: 'bubble' },
    { id: 'aqua-pearl-village',  ko: '진주 조개마을',  bg: 'assets/images/roadmap/aqua-02-pearl-village.webp',     deep: '#155D86', ring: '#5CC4E8', soft: '#BCE8F7', chip: '#EAF6FB', seam: '#A5DDF2', dot: '#3E9EC9', glow: '#FFF3D6', motif: 'bubble' },
    { id: 'aqua-kelp-path',      ko: '해초 숲길',      bg: 'assets/images/roadmap/aqua-03-kelp-path.webp',         deep: '#0B5F58', ring: '#18B39A', soft: '#9FE3D4', chip: '#E2F5EF', seam: '#63D3BC', dot: '#10937F', glow: '#C9FFE0', motif: 'bubble' },
    { id: 'aqua-shipwreck',      ko: '난파선 해구',    bg: 'assets/images/roadmap/aqua-04-shipwreck-trench.webp',  deep: '#1B3F63', ring: '#3B7FB5', soft: '#A9C6E2', chip: '#E3EDF8', seam: '#7EA8CE', dot: '#2E6C9C', glow: '#FFE3A8', motif: 'bubble' },
    { id: 'aqua-glow-cave',      ko: '심해 발광굴',    bg: 'assets/images/roadmap/aqua-05-glow-cave.webp',         deep: '#10284F', ring: '#3D6FE0', soft: '#A7BBF4', chip: '#E1E9FA', seam: '#6D96EE', dot: '#2E59C4', glow: '#7FF6FF', motif: 'bubble' },
    { id: 'aqua-sea-throne',     ko: '바다 왕좌',      bg: 'assets/images/roadmap/aqua-06-sea-throne.webp',        deep: '#0A3A66', ring: '#E0A62E', soft: '#F2D9A2', chip: '#FBF1DB', seam: '#49B6D8', dot: '#C88E1E', glow: '#FFE9A8', motif: 'bubble' }
  ],
  survival: [
    { id: 'survival-forest-gate',   ko: '숲의 입구',    bg: 'assets/images/roadmap/survival-01-forest-gate.webp',    deep: '#14532D', ring: '#2F9E58', soft: '#A9DDB7', chip: '#E7F5E7', seam: '#68C487', dot: '#248852', glow: '#E3FFB5', motif: 'leaf' },
    { id: 'survival-mushroom-hill', ko: '버섯 언덕',    bg: 'assets/images/roadmap/survival-02-mushroom-hill.webp', deep: '#4A5A1C', ring: '#8FAF2E', soft: '#D4E2A0', chip: '#F0F6E0', seam: '#B8CC6D', dot: '#6A8F1E', glow: '#FFE7A0', motif: 'leaf' },
    { id: 'survival-ancient-bridge',ko: '고목 다리',    bg: 'assets/images/roadmap/survival-03-ancient-bridge.webp', deep: '#3F4A22', ring: '#7C8B3A', soft: '#C6CDA0', chip: '#EFF1E0', seam: '#A6B071', dot: '#5F6E28', glow: '#D9F7C0', motif: 'leaf' },
    { id: 'survival-forest-shrine', ko: '숲의 신전',    bg: 'assets/images/roadmap/survival-04-forest-shrine.webp', deep: '#0E4F40', ring: '#19A487', soft: '#9EDFD2', chip: '#E0F4EE', seam: '#5BC9B0', dot: '#128A72', glow: '#B8FFE3', motif: 'leaf' },
    { id: 'survival-moonlit-brook', ko: '달빛 개울',    bg: 'assets/images/roadmap/survival-05-moonlit-brook.webp', deep: '#164E63', ring: '#38B6D6', soft: '#A9DCEB', chip: '#E3F4F8', seam: '#7ED2E6', dot: '#2292B0', glow: '#E6FBFF', motif: 'leaf' },
    { id: 'survival-guard-citadel', ko: '수호대 성채',  bg: 'assets/images/roadmap/survival-06-guard-citadel.webp', deep: '#1C4A2E', ring: '#C49A2C', soft: '#E3D29C', chip: '#F6F1DE', seam: '#6E9A54', dot: '#A07E1E', glow: '#FFE9A0', motif: 'leaf' }
  ],
  rush: [
    { id: 'rush-castle-plaza',    ko: '왕성 앞 광장',  bg: 'assets/images/roadmap/rush-01-castle-plaza.webp',    deep: '#1D4E89', ring: '#3D8FE0', soft: '#A9CBF2', chip: '#E5F0FB', seam: '#78B4EE', dot: '#2C74C4', glow: '#FFE9A0', motif: 'diamond' },
    { id: 'rush-shield-barracks', ko: '방패 병영',     bg: 'assets/images/roadmap/rush-02-shield-barracks.webp', deep: '#414B59', ring: '#7C8A9C', soft: '#C3CCD8', chip: '#EDF0F4', seam: '#A7B3C2', dot: '#5F6C7E', glow: '#FFD98A', motif: 'diamond' },
    { id: 'rush-banner-street',   ko: '깃발의 거리',   bg: 'assets/images/roadmap/rush-03-banner-street.webp',   deep: '#8A3B1F', ring: '#E0682A', soft: '#F2B48F', chip: '#FCEDE2', seam: '#EF9A6B', dot: '#C04F1A', glow: '#FFD36B', motif: 'diamond' },
    { id: 'rush-knight-avenue',   ko: '기사의 대로',   bg: 'assets/images/roadmap/rush-04-knight-avenue.webp',   deep: '#6B4E1B', ring: '#D6A02C', soft: '#EED49A', chip: '#FBF2DC', seam: '#E8C36E', dot: '#B0821E', glow: '#FFF0B0', motif: 'diamond' },
    { id: 'rush-wall-corridor',   ko: '성벽 회랑',     bg: 'assets/images/roadmap/rush-05-wall-corridor.webp',   deep: '#3C4A57', ring: '#8C9AA8', soft: '#CBD3DB', chip: '#EEF1F4', seam: '#B4BEC8', dot: '#64717E', glow: '#FFE7B0', motif: 'diamond' },
    { id: 'rush-throne-tower',    ko: '왕좌의 탑',     bg: 'assets/images/roadmap/rush-06-throne-tower.webp',    deep: '#7A2E12', ring: '#E8A020', soft: '#F2CE8A', chip: '#FBF0D8', seam: '#F0C45A', dot: '#C4811A', glow: '#FFE08A', motif: 'diamond' }
  ],
  match3: [
    { id: 'match3-candy-shop',    ko: '사탕 가게',     bg: 'assets/images/roadmap/match3-01-candy-shop.webp',    deep: '#9C2B5E', ring: '#FF5FA2', soft: '#FFB3D3', chip: '#FFE6F0', seam: '#FF9AC4', dot: '#E2438A', glow: '#FFE3F1', motif: 'sprinkle' },
    { id: 'match3-macaron-alley', ko: '마카롱 골목',   bg: 'assets/images/roadmap/match3-02-macaron-alley.webp', deep: '#A85A6B', ring: '#FF9AB0', soft: '#FFCAD6', chip: '#FFEEF1', seam: '#FFC0CE', dot: '#E57E97', glow: '#FFF0D6', motif: 'sprinkle' },
    { id: 'match3-cupcake-oven',  ko: '컵케이크 오븐', bg: 'assets/images/roadmap/match3-03-cupcake-oven.webp',  deep: '#9A5320', ring: '#F2A03D', soft: '#FAD0A0', chip: '#FFF0DD', seam: '#F7C27D', dot: '#D8802B', glow: '#FFE9B8', motif: 'sprinkle' },
    { id: 'match3-choco-workshop',ko: '초콜릿 공방',   bg: 'assets/images/roadmap/match3-04-choco-workshop.webp',deep: '#5A3218', ring: '#A9642E', soft: '#DDB894', chip: '#F5E7DC', seam: '#C99265', dot: '#7E4C22', glow: '#FFD9A8', motif: 'sprinkle' },
    { id: 'match3-donut-plaza',   ko: '도넛 광장',     bg: 'assets/images/roadmap/match3-05-donut-plaza.webp',   deep: '#A84E7C', ring: '#FF7AB8', soft: '#FFBEDD', chip: '#FFE9F4', seam: '#FFA6D2', dot: '#E25797', glow: '#FFF0C2', motif: 'sprinkle' },
    { id: 'match3-rainbow-bakery',ko: '무지개 베이커리', bg: 'assets/images/roadmap/match3-06-rainbow-bakery.webp', deep: '#3D5E8C', ring: '#FF6FA8', soft: '#FFC7DB', chip: '#FFF0F5', seam: '#7FD0E8', dot: '#E0558F', glow: '#FFF2A8', motif: 'sprinkle' }
  ],
  tileking: [
    { id: 'tileking-moon-gate',      ko: '달빛 정원문',   bg: 'assets/images/roadmap/tileking-01-moon-gate.webp',            deep: '#23306E', ring: '#5C7BE0', soft: '#B6C2F2', chip: '#E7EBFA', seam: '#93A8EE', dot: '#3F59C4', glow: '#CFE0FF', motif: 'lantern' },
    { id: 'tileking-cat-lantern',    ko: '고양이 등불길', bg: 'assets/images/roadmap/tileking-02-cat-lantern-path.webp',    deep: '#6B4A10', ring: '#E8B23A', soft: '#F2D48C', chip: '#FCF2DA', seam: '#F2CE7C', dot: '#C08E1E', glow: '#FFE7A0', motif: 'lantern' },
    { id: 'tileking-moonflower',     ko: '달꽃 온실',     bg: 'assets/images/roadmap/tileking-03-moonflower-greenhouse.webp', deep: '#1C5B57', ring: '#3DC7AE', soft: '#A6E8DD', chip: '#E2F5F1', seam: '#7CDFCE', dot: '#249887', glow: '#D8FFF4', motif: 'lantern' },
    { id: 'tileking-codex-archive',  ko: '도감 보관소',   bg: 'assets/images/roadmap/tileking-04-codex-archive.webp',        deep: '#2B3A6E', ring: '#6C86D8', soft: '#B4C2EE', chip: '#E9EEF9', seam: '#9FB3E8', dot: '#4C63B5', glow: '#FFE9A8', motif: 'lantern' },
    { id: 'tileking-crown-pond',     ko: '크라운 연못',   bg: 'assets/images/roadmap/tileking-05-crown-pond.webp',           deep: '#174B66', ring: '#37A7CE', soft: '#A2D6E8', chip: '#E3F2F9', seam: '#7BCBE4', dot: '#2186A9', glow: '#FFF0B0', motif: 'lantern' },
    { id: 'tileking-tile-temple',    ko: '타일 신전',     bg: 'assets/images/roadmap/tileking-06-tile-temple.webp',          deep: '#26265E', ring: '#E8C052', soft: '#F2DC9C', chip: '#F7F0DC', seam: '#6E78CC', dot: '#B4912A', glow: '#FFE7A0', motif: 'lantern' }
  ]
};
V98.GAME_MOTIF = { aqua: 'bubble', survival: 'leaf', rush: 'diamond', match3: 'sprinkle', tileking: 'lantern' };
V98.gameBiomes = function(gid){
  return (gid && V98.BIOMES_BY_GAME && V98.BIOMES_BY_GAME[gid]) || V98.BIOMES;
};
V98.biomeForChapter = function(ch, gid){
  const arr = V98.gameBiomes(gid);
  return arr[Math.max(0, Math.min(arr.length - 1, +ch || 0))] || arr[0];
};
V98.biomeAt = function(stage, gid){
  const n = Math.max(1, Math.min(30, +stage || 1));
  const ch = Math.floor((n - 1) / V98.STAGES_PER_CHAPTER), inCh = ((n - 1) % V98.STAGES_PER_CHAPTER) + 1;
  const B = V98.biomeForChapter(ch, gid);
  return { ch: ch, inCh: inCh, biome: B, label: 'Ch.' + (ch + 1) + ' ' + B.ko };
};

/* 주사위 파크 아이콘 — 사탕(🍬) 대신 3D풍 주사위 (금지: 단색 선 아이콘) */
V98.DICE_SVG = '<svg class="v117-die" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="v117DieG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#EFE0C4"/></linearGradient></defs><rect x="3.6" y="3.6" width="24.8" height="24.8" rx="7.4" fill="url(#v117DieG)" stroke="#1E5B52" stroke-width="2.8"/><path d="M8.4 8.6 Q16 5.8 23.6 8.6" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity=".9"/><circle cx="10.6" cy="10.6" r="2.25" fill="#1E5B52"/><circle cx="21.4" cy="10.6" r="2.25" fill="#1E5B52"/><circle cx="16" cy="16" r="2.25" fill="#1E5B52"/><circle cx="10.6" cy="21.4" r="2.25" fill="#1E5B52"/><circle cx="21.4" cy="21.4" r="2.25" fill="#1E5B52"/></svg>';
V98.MAP_ICO = '<img class="v117-mapico" src="assets/ui/menu-map.png?v=174" alt="" draggable="false">';

/* ================================================================ v117 허브 CSS — 기본 접힘 · 1행 상단 · 1쌍 버튼
   (style-v98-hub.css / v101-ds / v109-clean / v112·v114 폴리시를 덮지 않고, 런타임 <style> 로 마지막에 덧댄다) */
V98.HUB_CSS = [
'html body #arcadeHubModal #arcadeBody.v117-hub{ gap:10px!important; padding:10px 12px 16px!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .v98-toprow{ display:grid!important; grid-template-columns:repeat(2,minmax(0,1fr))!important; gap:8px!important; width:100%!important; margin:0!important; padding:0!important; box-sizing:border-box!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .v98-toprow .v98-top-btn{ -webkit-appearance:none!important; appearance:none!important; display:inline-flex!important; align-items:center!important; justify-content:center!important; gap:7px!important; width:100%!important; height:46px!important; min-height:46px!important; padding:0 10px!important; margin:0!important; border:0!important; border-radius:14px!important; background:#F1EDE6!important; background-image:none!important; box-shadow:none!important; color:#1E5B52!important; font-family:var(--cln-font)!important; font-size:13.5px!important; font-weight:900!important; line-height:1!important; letter-spacing:0!important; white-space:nowrap!important; cursor:pointer!important; box-sizing:border-box!important; -webkit-tap-highlight-color:transparent!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .v98-toprow .v98-top-btn:active{ transform:scale(.97)!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .v98-toprow .v98-top-btn .v117-die{ width:26px!important; height:26px!important; min-width:26px!important; flex:0 0 26px!important; display:block!important; filter:drop-shadow(0 2px 2px rgba(24,44,42,.18))!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .v98-toprow .v98-top-btn > img{ width:24px!important; height:24px!important; min-width:24px!important; flex:0 0 24px!important; object-fit:contain!important; display:block!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .v98-list{ display:flex!important; flex-direction:column!important; gap:8px!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row{ position:relative!important; display:grid!important; grid-template-columns:minmax(0,1fr)!important; column-gap:0!important; row-gap:0!important; align-items:center!important; padding:9px!important; border-radius:18px!important; background:#F3EFE8!important; background-image:none!important; border:0!important; box-shadow:none!important; color:#232B2E!important; cursor:pointer!important; transition:box-shadow .2s ease,background .2s ease!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row.open{ background:#FFFDF9!important; box-shadow:0 0 0 2.5px var(--v120-acc,#0F766E), 0 6px 16px rgba(16,44,40,.16)!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-main{ position:relative!important; grid-column:1 / -1!important; display:grid!important; grid-template-columns:64px minmax(0,1fr)!important; gap:10px!important; align-items:center!important; min-width:0!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-thumb{ position:relative!important; width:64px!important; height:64px!important; border-radius:14px!important; border:0!important; box-shadow:none!important; background:#E7E1D8!important; overflow:hidden!important; padding:0!important; cursor:pointer!important; transition:box-shadow .2s ease!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row.open .v98-thumb{ box-shadow:0 0 0 2.5px var(--v120-acc,#0F766E)!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-thumb img{ width:100%!important; height:100%!important; object-fit:cover!important; border-radius:14px!important; display:block!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-thumb-stars{ position:absolute!important; top:4px!important; right:4px!important; background:rgba(23,32,34,.72)!important; color:#fff!important; border:0!important; border-radius:999px!important; padding:2px 6px!important; font-size:11.5px!important; font-weight:800!important; line-height:1.2!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-info{ -webkit-appearance:none!important; appearance:none!important; display:flex!important; flex-direction:column!important; align-items:flex-start!important; justify-content:center!important; gap:3px!important; min-width:0!important; width:100%!important; margin:0!important; padding:0 30px 0 0!important; border:0!important; background:transparent!important; box-shadow:none!important; text-align:left!important; font-family:var(--cln-font)!important; color:#232B2E!important; cursor:pointer!important; -webkit-tap-highlight-color:transparent!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-titlerow{ display:flex!important; align-items:center!important; gap:6px!important; min-width:0!important; max-width:100%!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-badge, html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-badge[class*="b-"]{ display:block!important; max-width:100%!important; padding:0!important; margin:0!important; background:none!important; background-image:none!important; border:0!important; box-shadow:none!important; border-radius:0!important; color:#1E5B52!important; font-family:var(--cln-font)!important; font-weight:900!important; font-size:16px!important; line-height:1.2!important; letter-spacing:-.3px!important; white-space:nowrap!important; overflow:hidden!important; text-overflow:ellipsis!important; text-shadow:none!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-badge > span::before, html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-badge > span::after{ content:none!important; display:none!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-sub{ display:flex!important; align-items:center!important; gap:5px!important; min-width:0!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-qtag{ display:inline-block!important; padding:0!important; margin:0!important; background:transparent!important; border:0!important; color:#6E787C!important; font-style:normal!important; font-weight:800!important; font-size:11.5px!important; line-height:1.3!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-en{ display:none!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-caret{ position:absolute!important; right:0!important; top:50%!important; display:flex!important; align-items:center!important; justify-content:center!important; width:24px!important; height:24px!important; margin:0!important; border:0!important; border-radius:999px!important; background:#E7E1D8!important; color:#6E787C!important; font-style:normal!important; font-size:13px!important; font-weight:900!important; line-height:1!important; transform:translateY(-50%)!important; transition:transform .22s ease,background .22s ease,color .22s ease!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row.open .v120-caret{ transform:translateY(-50%) rotate(180deg)!important; background:var(--v120-acc,#0F766E)!important; color:#FFFFFF!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-chips{ display:flex!important; flex-wrap:wrap!important; align-items:center!important; gap:0 5px!important; margin:1px 0 0!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-chips .v98-chip{ display:inline-flex!important; align-items:center!important; gap:2px!important; padding:0!important; margin:0!important; background:transparent!important; border:0!important; box-shadow:none!important; border-radius:0!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:800!important; line-height:1.35!important; white-space:nowrap!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-chips .v98-chip + .v98-chip::before{ content:"·"!important; margin-right:4px!important; color:#B4ADA0!important; font-weight:800!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-chips .ch-best{ color:#0F766E!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-chips .ch-star{ color:#A85E00!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-act{ grid-column:1 / -1!important; display:grid!important; grid-template-columns:repeat(2,minmax(0,1fr))!important; align-items:center!important; gap:8px!important; margin:0!important; width:100%!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-play{ grid-column:auto!important; grid-row:auto!important; flex:none!important; display:inline-flex!important; align-items:center!important; justify-content:center!important; gap:4px!important; width:100%!important; height:42px!important; min-height:42px!important; max-height:42px!important; padding:0 8px!important; margin:0!important; border:0!important; border-radius:13px!important; background:#0F766E!important; background-image:none!important; color:#fff!important; font-family:var(--cln-font)!important; font-size:13.5px!important; font-weight:900!important; line-height:1!important; letter-spacing:-.2px!important; white-space:nowrap!important; box-shadow:0 2px 0 #0A5650!important; text-shadow:none!important; cursor:pointer!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-playico{ display:inline-block!important; font-size:9px!important; line-height:1!important; opacity:.92!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-play:active{ transform:translateY(2px)!important; box-shadow:0 0 0 #0A5650!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-map-btn{ grid-column:auto!important; grid-row:auto!important; -webkit-appearance:none!important; appearance:none!important; display:inline-flex!important; align-items:center!important; justify-content:center!important; gap:4px!important; width:100%!important; height:42px!important; min-height:42px!important; max-height:42px!important; padding:0 8px!important; margin:0!important; border:0!important; border-radius:13px!important; background:#FFFFFF!important; background-image:none!important; box-shadow:inset 0 0 0 1.5px rgba(15,118,110,.36),0 2px 0 rgba(15,92,85,.20)!important; color:#0F5C55!important; font-family:var(--cln-font)!important; font-size:13px!important; font-weight:900!important; line-height:1!important; white-space:nowrap!important; cursor:pointer!important; -webkit-tap-highlight-color:transparent!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-map-btn .v117-mapico{ width:17px!important; height:17px!important; min-width:17px!important; object-fit:contain!important; display:block!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-map-btn:active{ transform:scale(.96)!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-detail{ grid-column:1 / -1!important; display:grid!important; grid-template-rows:0fr!important; margin:0!important; padding:0!important; border:0!important; text-align:left!important; transition:grid-template-rows .24s ease!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row.open .v98-detail{ grid-template-rows:1fr!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-detail > .v120-roll{ overflow:hidden!important; min-height:0!important; display:flex!important; flex-direction:column!important; gap:9px!important; margin:0!important; padding:0!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row.open .v98-detail > .v120-roll{ padding-top:9px!important; border-top:1px solid #ECE7DF!important; }',
'/* v120(#59478): 선택 카드의 깔끔한 단일 패널 — 현재 챕터/단계 + 최고 · 5단계 칩 · [바로 플레이][전체 지도] 50:50 */',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-sel{ display:flex!important; flex-direction:column!important; gap:8px!important; padding:10px!important; border-radius:14px!important; background:#F1EDE6!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-selhead{ display:flex!important; align-items:center!important; gap:5px!important; min-width:0!important; line-height:1.2!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-chlab{ display:inline-flex!important; align-items:center!important; gap:5px!important; font-family:var(--cln-font)!important; font-size:13px!important; font-weight:900!important; color:#1E5B52!important; white-space:nowrap!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-chdot{ display:inline-block!important; width:8px!important; height:8px!important; border-radius:50%!important; background:var(--v120-acc,#0F766E)!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-seldot{ font-size:12px!important; font-weight:900!important; color:#9AA3A6!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-selprog{ font-family:var(--cln-font)!important; font-size:13px!important; font-weight:800!important; color:#3B474A!important; white-space:nowrap!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-selbest{ margin-left:auto!important; font-family:var(--cln-font)!important; font-size:11.5px!important; font-weight:800!important; color:#0F766E!important; white-space:nowrap!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-stages{ display:grid!important; grid-template-columns:repeat(5,minmax(0,1fr))!important; gap:6px!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-stg{ position:relative!important; -webkit-appearance:none!important; appearance:none!important; display:flex!important; align-items:center!important; justify-content:center!important; height:40px!important; min-height:40px!important; max-height:40px!important; margin:0!important; padding:0!important; border:0!important; border-radius:12px!important; background:#FFFDF9!important; color:#1E5B52!important; font-family:var(--cln-font)!important; cursor:pointer!important; -webkit-tap-highlight-color:transparent!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-stg b{ font-size:14.5px!important; font-weight:900!important; line-height:1!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-stg.open{ box-shadow:inset 0 0 0 1.6px rgba(15,118,110,.45)!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-stg.done{ background:#E2F2EA!important; color:#0F766E!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-stg.cur{ background:var(--v120-acc,#0F766E)!important; color:#FFFFFF!important; box-shadow:0 2px 0 rgba(10,40,37,.32)!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-stg.lock{ background:#E9E4DC!important; color:#A7AEAF!important; cursor:default!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-stg:active:not(.lock):not(.cur){ transform:scale(.96)!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-stgck{ position:absolute!important; top:3px!important; right:5px!important; font-style:normal!important; font-size:9px!important; font-weight:900!important; line-height:1!important; color:#0F766E!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-more{ display:flex!important; flex-direction:column!important; gap:8px!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v117-theme{ display:flex!important; align-items:center!important; justify-content:space-between!important; gap:10px!important; padding:11px 12px!important; border-radius:14px!important; background:#F1EDE6!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v117-theme-tx{ flex:1 1 auto!important; min-width:0!important; display:flex!important; flex-direction:column!important; gap:2px!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v117-theme-tx b{ display:block!important; margin:0!important; font-family:var(--cln-font)!important; font-size:15.5px!important; font-weight:900!important; line-height:1.2!important; color:#1E5B52!important; white-space:normal!important; word-break:keep-all!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v117-theme-tx small{ display:block!important; font-size:11.5px!important; font-weight:800!important; color:#0F766E!important; line-height:1.3!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v117-theme-tx p{ margin:2px 0 0!important; font-size:12px!important; font-weight:600!important; line-height:1.45!important; color:#4B5558!important; white-space:normal!important; word-break:keep-all!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v117-theme-ico{ flex:0 0 52px!important; width:52px!important; height:52px!important; object-fit:contain!important; background:transparent!important; background-image:none!important; border:0!important; border-radius:0!important; box-shadow:none!important; filter:drop-shadow(0 2px 3px rgba(24,44,42,.18))!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v117-props{ display:flex!important; align-items:flex-end!important; justify-content:space-around!important; gap:6px!important; padding:2px 4px 0!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v117-props img{ flex:1 1 0!important; min-width:0!important; width:46px!important; height:46px!important; max-width:54px!important; object-fit:contain!important; display:block!important; filter:drop-shadow(0 2px 3px rgba(24,44,42,.16))!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-desc{ margin:0!important; font-size:12px!important; line-height:1.5!important; font-weight:600!important; color:#4B5558!important; word-break:keep-all!important; }',
'/* v96 보상·패스 바 — 상단 1행을 해치지 않게 목록 아래 조용한 보조 블록으로 내린다 */',
'html body #arcadeHubModal #arcadeBody.v117-hub #v96HubBar{ display:flex!important; flex-direction:column!important; gap:8px!important; margin:2px 0 0!important; padding:10px!important; border-radius:18px!important; background:#F1EDE6!important; }',
'/* v120(#59490): 재화 바(티켓·보석·코인) — 아이콘+숫자 모든 칩 수직 중앙 0px 오차 (inline-flex center · gap 4 · line-height 1 · 아이콘 16×16 · 높이 28px 알약) */',
'html body #arcadeHubModal #arcadeBody.v117-hub #v96HubBar .v96-meta-chips{ display:flex!important; align-items:center!important; justify-content:center!important; gap:8px!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub #v96HubBar .v96-meta-chips > span:not(.ico){ display:inline-flex!important; align-items:center!important; justify-content:center!important; gap:4px!important; height:28px!important; min-height:28px!important; max-height:28px!important; padding:0 10px!important; margin:0!important; background:#FAF8F4!important; color:#232B2E!important; border:0!important; border-radius:999px!important; box-shadow:none!important; font-family:var(--cln-font)!important; font-weight:800!important; font-size:12px!important; line-height:1!important; white-space:nowrap!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub #v96HubBar .v96-meta-chips span.ico{ display:inline-flex!important; align-items:center!important; justify-content:center!important; width:16px!important; height:16px!important; min-width:16px!important; max-width:16px!important; flex:0 0 16px!important; margin:0!important; padding:0!important; background:transparent!important; border:0!important; border-radius:0!important; box-shadow:none!important; color:#0F766E!important; line-height:1!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub #v96HubBar .v96-meta-chips span.ico svg{ display:block!important; width:16px!important; height:16px!important; margin:0!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub #v96HubBar .v96-meta-chips > span b{ display:inline-block!important; margin:0!important; color:#0F766E!important; font-family:var(--cln-font)!important; font-size:12px!important; font-weight:900!important; line-height:1!important; }',
'/* v120(#59490): 허브 내 동급 박스는 전부 같은 축(가로 좌측 아이콘 + 우측 텍스트) · 같은 radius 14 · 같은 패딩 0 10 · gap 6 */',
'html body #arcadeHubModal #arcadeBody.v117-hub #v96HubBar .v96-hubbtns{ display:grid!important; grid-template-columns:repeat(2,minmax(0,1fr))!important; gap:8px!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub #v96HubBar .v96-hbtn{ display:inline-flex!important; flex-direction:row!important; align-items:center!important; justify-content:center!important; gap:6px!important; height:42px!important; min-height:42px!important; max-height:42px!important; padding:0 10px!important; margin:0!important; border-radius:14px!important; background:#FAF8F4!important; color:#1E5B52!important; font-family:var(--cln-font)!important; font-weight:800!important; font-size:12.5px!important; line-height:1!important; white-space:nowrap!important; overflow:hidden!important; text-overflow:ellipsis!important; box-shadow:none!important; border:0!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub #v96HubBar .v96-hbtn .ico{ display:inline-flex!important; align-items:center!important; justify-content:center!important; width:18px!important; height:18px!important; min-width:18px!important; flex:0 0 18px!important; margin:0!important; padding:0!important; background:transparent!important; border:0!important; line-height:1!important; color:#0F766E!important; }',
'html body #arcadeHubModal #arcadeBody.v117-hub #v96HubBar .v96-hbtn .ico svg{ display:block!important; width:18px!important; height:18px!important; margin:0!important; }',
'/* v133 (실기기 43821·#62175): 오락실 허브 — 헤더 제목/부제목·게임 카드 제목/부제목/별 줄/테마 블록의 line-height·gap 이 좁아 위아래 글씨가 붙어 찔려 보이던 것 완치 */',
'html body #arcadeHubModal#arcadeHubModal .sheet-head .sheet-title{ gap:4px!important; line-height:1.25!important; padding-bottom:1px!important; }',
'html body #arcadeHubModal#arcadeHubModal .sheet-head .sheet-title b{ line-height:1.25!important; margin-bottom:0!important; padding-bottom:1px!important; }',
'html body #arcadeHubModal#arcadeHubModal .sheet-head .sheet-title span{ line-height:1.35!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v98-info{ gap:4px!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v98-titlerow{ line-height:1.25!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v98-badge, html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v98-badge[class*="b-"]{ line-height:1.25!important; padding-bottom:1px!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v98-sub{ line-height:1.35!important; gap:4px!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v98-qtag{ line-height:1.35!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v98-chips{ margin-top:2px!important; line-height:1.35!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v98-chips .v98-chip{ line-height:1.35!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v117-theme-tx{ gap:4px!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v117-theme-tx b{ line-height:1.35!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v117-theme-tx small{ line-height:1.35!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v120-selhead{ line-height:1.35!important; gap:4px!important; }',
'html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub .arc-card.v98-row .v120-chlab{ line-height:1.35!important; }',
'@media (max-width:340px){ html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-play{ font-size:12.5px!important; } html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-map-btn{ font-size:12px!important; } html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-chlab{ font-size:11.5px!important; } html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-selprog{ font-size:11.5px!important; } html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v120-selbest{ font-size:10.5px!important; } }'
].join('\n');
V98.installHubStyle = function(){
  try {
    if (document.getElementById('v117HubStyle')) return;
    const st = document.createElement('style'); st.id = 'v117HubStyle'; st.textContent = V98.HUB_CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
};
V98.installHubStyle();

V98.rowHtml = function(gid, a, g){
  const def = D.ARCADE_GAMES[gid]; const ag = a.games[gid];
  if (!def || !ag) return '';
  const meta = V98.META[gid] || { short: def.ko, tag: '미니게임', icon: 'gamepad' };
  /* v128: 별·클리어는 지도 범위(1~30단계)만 센다 — v84 31+ 무한 연속에서 기록된 별까지 더해 '★ 99/90'·'33/30 클리어'로 넘치던 버그 수정(지도 starTotal 과 동일 규칙) */
  const starMap = ag.stars || {};
  let stars = 0, clearedN = 0, maxStarStage = 0;
  for (let n = 1; n <= 30; n++) { const sv = Math.max(0, Math.min(3, +starMap[n] || 0)); stars += sv; if (sv > 0) { clearedN++; if (n > maxStarStage) maxStarStage = n; } }
  const bestReal = ag.best || 0;
  const best = clamp(bestReal, 0, 30);
  const unlockedMax = Math.min(30, 1 + maxStarStage);
  const stage = bestReal >= 30 ? bestReal + 1 : Math.max(1, unlockedMax);
  const custom = V98.CUSTOM_ROUTE && V98.CUSTOM_ROUTE[gid];
  const location = D.Campaign && D.Campaign.profile(gid);
  const TH = V98.themeFor(gid) || {};
  const routeTitle = TH.place || (custom ? custom.place : (location ? location.place : def.ko));
  const routeSub = def.ko + ' · ' + clearedN + '/30 클리어';
  const routeStory = (V98.STORY && V98.STORY[gid]) || (custom && custom.humor ? custom.humor : (location ? location.humor : def.desc));
  const routeIcon = TH.icon || (custom && custom.icon ? custom.icon : 'assets/artpack/map-props/forest_shrine.webp');
  const props4 = (TH.props || []).map(src => '<img src="' + src + '?v=174" alt="" draggable="false" loading="lazy">').join('');
  /* v46(#47333): 서바이벌 맵 3종 글라스 칩 (속삭임 숲 · 황금 사막 · 달빛 유적) */
  const curMap = (D.game.survivalMap && W.SV_THEMES && W.SV_THEMES[D.game.survivalMap]) ? D.game.survivalMap : 'forest';
  const mapChips = (W.SV_THEME_ORDER || ['forest', 'desert', 'ruins']).map(k => { const th = (W.SV_THEMES && W.SV_THEMES[k]) || { ko: k, col: '#7FF3BF', sub: '' }; return '<button type="button" class="arc-sv-map' + (k === curMap ? ' on' : '') + '" data-sv-map="' + k + '" style="--mc:' + th.col + '" title="' + esc(th.sub || th.ko) + '">' + esc(th.ko) + '</button>'; }).join('');
  const modeBtns = gid === 'survival' ? '<div class="arc-sv-modes"><span>모드</span><button type="button" data-sv-mode="quick" class="on">3분 빠른 판</button><button type="button" data-sv-mode="regular">10분 정규</button><button type="button" data-sv-mode="infinite">무한 모드</button></div>' + '<div class="arc-sv-modes arc-sv-maps"><span>맵</span>' + mapChips + '</div>' + svShopEntry() : '';
  const extras = extraChips(gid, a, g, ag, def);
  const thumb = V98.THUMB_BASE + (V98.THUMB[gid] || (gid + '.png'));
  const playLbl = gid === 'aqua' ? '헤엄치기' : gid === 'survival' ? '준비하기' : bestReal >= 30 ? stage + '단계 계속' : stage + '단계 시작';
  /* v120(#59478): 선택한 게임만 깔끔하게 펼쳐지는 단일 카드 — 현재 챕터/단계 + 최고 기록 · 5단계 칩 1행
     v150(#66375 · 44071): "시작이 오른쪽에" — 좌측 보조 [전체 지도] ↔ 우측 주 버튼 [▶ 바로 플레이] 50:50 (타이틀의 처음부터 시작↔이어하기와 동일한 우측 시작 원칙) */
  const chInfo = V98.biomeAt(stage, gid);
  const acc = TH.accent || '#0F766E';
  let stageChips = '';
  for (let j = 0; j < V98.STAGES_PER_CHAPTER; j++) {
    const n = chInfo.ch * V98.STAGES_PER_CHAPTER + j + 1;
    const st = Math.max(0, Math.min(3, +((ag.stars && ag.stars[n]) || 0)));
    const done = st > 0, lock = n > unlockedMax, isCur = !done && !lock && n === stage;
    const cls = 'v120-stg' + (done ? ' done' : '') + (isCur ? ' cur' : '') + (lock ? ' lock' : '') + (!done && !isCur && !lock ? ' open' : '');
    const attr = lock ? ' disabled aria-disabled="true"' : ' data-arc-start="' + gid + '" data-stage="' + n + '"';
    stageChips += '<button type="button" class="' + cls + '" data-v120-n="' + n + '"' + attr + ' aria-label="' + n + '단계' + (lock ? ' 잠김' : done ? ' 클리어 ' + st + '별' : isCur ? ' 지금 도전' : ' 도전 가능') + '">' +
      '<b>' + n + '</b>' + (done ? '<i class="v120-stgck" aria-hidden="true">✓</i>' : '') + '</button>';
  }
  return '<section class="arc-card v98-row g-' + gid + '" data-game="' + gid + '" data-chapter="' + (chInfo.ch + 1) + '" style="--v120-acc:' + acc + '">' +
    '<div class="v98-main" data-v120-select="' + gid + '">' +
      '<div class="v98-thumb" role="img" aria-label="' + esc(def.ko) + ' 실제 플레이 미리보기">' +
        '<img src="' + thumb + '?v=174" alt="' + esc(def.ko) + ' 실제 플레이 미리보기" width="136" height="136" loading="lazy" decoding="async">' +
        '<span class="v98-thumb-stars">★ ' + stars + '</span>' +
      '</div>' +
      '<button type="button" class="v98-info v117-toggle" aria-expanded="false" aria-label="' + esc(def.ko) + ' 단계 펼치기">' +
        '<span class="v98-titlerow"><span class="v98-badge b-' + gid + '"><span>' + esc(meta.short) + '</span></span></span>' +
        '<span class="v98-sub"><em class="v98-qtag">' + esc(meta.tag) + '</em></span>' +
        '<span class="v98-chips">' +
          '<span class="v98-chip ch-best">' + (bestReal > 0 ? '최고 ' + bestReal + '단계' : '첫 도전!') + '</span>' +
          '<span class="v98-chip ch-star">★ ' + stars + '/90</span>' +
        '</span>' +
      '</button>' +
      '<i class="v117-caret v120-caret" aria-hidden="true"><svg class="v162-gl v162-gl-up" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 15L12 8.5 18.5 15"/></svg></i>' +
    '</div>' +
    '<div class="v98-detail"><div class="v120-roll">' +
      '<div class="v120-sel">' +
        '<div class="v120-selhead">' +
          '<span class="v120-chlab"><i class="v120-chdot" aria-hidden="true"></i>' + esc(chInfo.label) + '</span>' +
          '<span class="v120-seldot" aria-hidden="true">·</span>' +
          '<span class="v120-selprog">' + chInfo.inCh + ' / ' + V98.STAGES_PER_CHAPTER + '단계</span>' +
          '<span class="v120-selbest">최고 ' + bestReal + '단계</span>' +
        '</div>' +
        '<div class="v120-stages" role="group" aria-label="' + esc(chInfo.biome.ko) + ' 단계 선택">' + stageChips + '</div>' +
        '<div class="v98-act">' +
          '<button type="button" class="v98-map-btn" data-v101-roadmap="' + gid + '" aria-label="' + esc(def.ko) + ' 전체 지도 열기">' + V98.MAP_ICO + '<span>전체 지도</span></button>' +
          '<button type="button" class="arc-play-btn v98-play" data-arc-start="' + gid + '" data-stage="' + stage + '"><span class="v120-playico" aria-hidden="true">▶</span>바로 플레이</button>' +
        '</div>' +
      '</div>' +
      '<div class="v120-more">' +
        '<div class="v117-theme"><div class="v117-theme-tx"><b>' + esc(routeTitle) + '</b><small>' + esc(routeSub) + '</small>' + (routeStory ? '<p>' + esc(routeStory) + '</p>' : '') + '</div><img class="v117-theme-ico" src="' + routeIcon + '?v=174" width="52" height="52" alt="" draggable="false"></div>' +
        (props4 ? '<div class="v117-props" aria-hidden="true">' + props4 + '</div>' : '') +
        '<p class="v98-desc">' + esc((V98.DESC && V98.DESC[gid]) || def.desc) + '</p>' +
        (extras ? '<div class="ac-meta">' + extras + '</div>' : '') +
        modeBtns + pityBlock(gid) +
      '</div>' +
    '</div></div>' +
  '</section>';
};

function renderListHub(body){
  if (!body) return;
  const g = D.game; const a = g && g.arcade; if (!a) return;
  /* v10.5 (#43799 승철님 "헬릭스 점프 그냥 빼자"): 허브 카드 목록에서만 헬릭스 숨김 — 내부 데이터·진행도·직접 실행(arcadeStart('helix'))은 그대로 보존 */
  /* v10.10(?v=41 승철님 "수박 게임은 빼자"): 허브 목록에서만 수박게임(suika) 제거 — 데이터·파일·직접 실행 경로는 보존 */
  /* v10.12(?v=43 사람 확정 — 오락실 허브 5종 집중): 타일 트리오! · 오션 먹방! · 팡팡 러시! · 몬스터 웨이브! · 스위트 팡팡! 만 노출.
     나머지 10종은 허브 노출만 숨김 — 파일·코드·데이터·직접 실행 경로(arcadeStart)는 절대 삭제하지 않는다. */
  const HIDDEN_HUB_GAMES = (V98.HIDDEN_HUB_GAMES || (V98.HIDDEN_HUB_GAMES = ['helix', 'suika', 'petdoku', 'mole', 'bungeo', 'blockblast', 'arrow', 'potionsort', 'tidy', 'tetris']));
  ['helix', 'suika', 'petdoku', 'mole', 'bungeo', 'blockblast', 'arrow', 'potionsort', 'tidy', 'tetris'].forEach(id => { if (HIDDEN_HUB_GAMES.indexOf(id) < 0) HIDDEN_HUB_GAMES.push(id); });
  const HUB_FIVE = ['tileking', 'aqua', 'rush', 'survival', 'match3'];
  /* v10.6: P1-14 14게임 캠페인 데이터(D.ARCADE_GAME_ORDER)를 건드리지 않고 독립 슬롯 게임을 허브 목록 끝에 추가 */
  const EXTRA_HUB = (V98.EXTRA_HUB_GAMES || []).filter(id => D.ARCADE_GAME_ORDER.indexOf(id) < 0 && HIDDEN_HUB_GAMES.indexOf(id) < 0);
  const order = D.ARCADE_GAME_ORDER.filter(id => HIDDEN_HUB_GAMES.indexOf(id) < 0).concat(EXTRA_HUB)
    .sort((x, y) => { const ix = HUB_FIVE.indexOf(x), iy = HUB_FIVE.indexOf(y); return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy); });
  body.classList.add('v117-hub');
  /* v117(#58263·#43704): 상단 중복(마스터 카드·상시/핫타임 모드 버튼·5종 미니게임/그림 힌트) 제거 → 주사위 파크 · 랭킹 1행만.
     게임 카드는 모두 기본 접힘 — [플레이] + [지도] 1쌍, 제목을 누르면 소개·테마 소품·천장이 펼쳐진다. */
  body.innerHTML =
    '<div class="v98-toprow v114-hub-links">' +
      '<button type="button" class="v114-hub-link v98-top-btn v98-park" id="v114ParkBtn" aria-label="주사위 파크 열기">' + V98.DICE_SVG + '<span>주사위 파크</span></button>' +
      '<button type="button" class="v114-hub-link v98-top-btn v98-rank" id="v114RankBtn" aria-label="통합 랭킹 열기"><img src="assets/icons/chibi/128/crown_rank.png?v=174" alt="" draggable="false"><span>랭킹</span></button>' +
    '</div>' +
    '<div class="v98-list">' + order.map(gid => V98.rowHtml(gid, a, g)).join('') + '</div>';
  V98._v120Open = null;
  /* v96 상단 보상·패스 바(#v96HubBar)는 기능 보존을 위해 목록 아래 보조 블록으로 그대로 붙인다 (V98.renderHub 래퍼가 재부착) */
}

/* 기존 renderHub 체인(v9.6 상단 액션 바 #v96HubBar 포함)을 보존한 채 목록형 허브로 교체 */
const _v98PrevRender = AUI.renderHub;
AUI.renderHub = function(){
  let bar = null;
  try { if (typeof _v98PrevRender === 'function') _v98PrevRender.apply(this, arguments); } catch (e) {}
  const body = $('#arcadeBody'); if (!body) return;
  try { bar = body.querySelector('#v96HubBar'); if (bar && bar.parentNode) bar.parentNode.removeChild(bar); } catch (e) { bar = null; }
  try { renderListHub(body); } catch (e) {}
  try { if (bar) body.appendChild(bar); } catch (e) {}
};

/* v120(#59478): 게임 카드를 누르면 그 게임만 '선택'되어 펼쳐진다 — 단일 아코디언(동시 다중 펼침 금지)
   다른 게임을 누르면 이전 펼침은 접히고 새 게임만 열린다. 제목·정보 탭도 같은 토글. */
V98.setOpenRow = function(card, open){
  try {
    const rows = document.querySelectorAll('#arcadeBody .v98-row');
    if (open) rows.forEach(r => { if (r !== card) { r.classList.remove('open'); r.querySelectorAll('.v117-toggle').forEach(b => b.setAttribute('aria-expanded', 'false')); } });
    card.classList.toggle('open', !!open);
    card.querySelectorAll('.v117-toggle').forEach(b => b.setAttribute('aria-expanded', open ? 'true' : 'false'));
    V98._v120Open = open ? (card.getAttribute('data-game') || null) : null;
  } catch (e) {}
};
document.addEventListener('click', (e) => {
  try {
    const t = e.target; if (!t || !t.closest) return;
    const card = t.closest('#arcadeBody .v98-row'); if (!card) return;
    /* 플레이·지도·단계 칩·모드/맵·상점 등 동작 버튼은 펼침 토글과 분리 */
    if (t.closest('[data-arc-start], [data-v101-roadmap], [data-sv-mode], [data-sv-map], #svShopOpen, .v120-stg, a, input, select, textarea')) return;
    const tg = t.closest('.v117-toggle');
    if (tg) { e.preventDefault(); V98.setOpenRow(card, !card.classList.contains('open')); return; }
    /* 단계 상세 내부의 안내(천장·소품)를 누를 때는 닫지 않는다 */
    if (t.closest('.v98-detail')) return;
    V98.setOpenRow(card, !card.classList.contains('open'));
  } catch (er) {}
}, false);
/* v114-wire 미로드 시 폴백 (로드되면 v114-wire 의 문서 클릭 핸들러가 처리) */
document.addEventListener('click', (e) => {
  try {
    if (window.CPL_V114WIRE) return;
    const t = e.target; if (!t || !t.closest) return;
    if (t.closest('#v114ParkBtn')) { e.preventDefault(); if (window.CPL_PARK && window.CPL_PARK.open) window.CPL_PARK.open('dice'); return; }
    if (t.closest('#v114RankBtn')) { e.preventDefault(); if (window.CPL_RANKING && window.CPL_RANKING.open) window.CPL_RANKING.open('codex'); return; }
  } catch (er) {}
}, false);

/* ================================================================ 3) 테스트/검증 API */
V98.api = {
  titleLogo: function(){
    const wrap = document.querySelector('#titleScr .title-logo-wrap');
    const svg = wrap ? wrap.querySelector('.gds-brand-name,svg.v98-logo') : null;
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    return { installed: wrap.getAttribute('data-brand') === 'p1' || wrap.getAttribute('data-v98-logo') === '1', w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom), label: svg.getAttribute('aria-label') || svg.getAttribute('alt') || svg.textContent };
  },
  hub: function(){
    const rows = Array.from(document.querySelectorAll('#arcadeBody .v98-row'));
    return {
      count: rows.length,
      topRow: Array.from(document.querySelectorAll('#arcadeBody .v98-toprow .v98-top-btn')).map(b => (b.textContent || '').trim()),
      rows: rows.map(x => ({ g: x.getAttribute('data-game'), open: x.classList.contains('open'), props: Array.from(x.querySelectorAll('.v117-props img')).map(im => im.getAttribute('data-src') || im.getAttribute('src') || ''), play: !!x.querySelector('.v98-play'), map: !!x.querySelector('.v98-map-btn[data-v101-roadmap]'), chapter: (x.querySelector('.v120-chlab') || {}).textContent || '', sel: ((x.querySelector('.v120-selhead') || {}).textContent || '').trim(), chips: Array.from(x.querySelectorAll('.v120-stg')).map(b => ({ n: +b.getAttribute('data-v120-n'), cur: b.classList.contains('cur'), done: b.classList.contains('done'), lock: b.classList.contains('lock'), disabled: !!b.disabled })) })),
      selected: rows.filter(x => x.classList.contains('open')).map(x => x.getAttribute('data-game')),
      thumbs: rows.map(x => { const im = x.querySelector('.v98-thumb img'); return { g: x.getAttribute('data-game'), src: im ? im.getAttribute('src') : null, ok: !!(im && im.complete && im.naturalWidth > 0), badge: (x.querySelector('.v98-badge span') || {}).textContent || '', play: !!x.querySelector('.v98-play'), playH: x.querySelector('.v98-play') ? Math.round(x.querySelector('.v98-play').getBoundingClientRect().height) : 0 }; }),
      tag: (document.querySelector('.v98-count') || {}).textContent || ''
    };
  }
};
function bindFantasy(){ try { if (window.FANTASY && window.FANTASY.api) window.FANTASY.api.v98 = V98.api; } catch (e) {} }
bindFantasy();
window.addEventListener('DOMContentLoaded', bindFantasy);
setTimeout(bindFantasy, 1200);


/* ================================================================ 4) v9.8-C 통합 가드 (모달 열림 시 타이틀 말풍선/이모트 숨김 · Rule #17 변경권 경로) */
function anyModalOpen(){ try { return !!document.querySelector('.v9-modal.open, #arcadeHubModal.open, #creatorScr.open, #v96Cutscene') || document.body.classList.contains('cutting'); } catch (e) { return false; } }
function titleLive(){ return !!(D.app && D.app.mode === 'title') && !anyModalOpen(); }
(function(){
  if (W && typeof W.titleBubble === 'function') { const prev = W.titleBubble; W.titleBubble = function(){ if (!titleLive()) return; return prev.apply(this, arguments); }; }
  if (W && typeof W.titleEmote === 'function') { const prev = W.titleEmote; W.titleEmote = function(){ if (!titleLive()) return; return prev.apply(this, arguments); }; }
  const clearBubbles = () => { try { (UI._bubbles || []).forEach(b => { try { b.el.remove(); } catch (e) {} }); UI._bubbles.length = 0; (UI._emotes || []).forEach(e => { try { e.img.remove(); } catch (e) {} }); UI._emotes.length = 0; } catch (e) {} };
  /* v181 병렬 3 (#72473): body 전역 class 감시 — 지울 말풍선·이모트가 없으면 전체 문서 querySelector(anyModalOpen) 를 돌리지 않는다 */
  try { const mo = new MutationObserver(() => { try { if (!((UI._bubbles && UI._bubbles.length) || (UI._emotes && UI._emotes.length))) return; if (anyModalOpen()) clearBubbles(); } catch (e) {} }); mo.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] }); } catch (e) {}
  /* Rule #17: 옛 모험가 선택 모달(무료 변경) → 캐릭터 선택(변경권 소모) 화면으로 통일 */
  if (AUI) {
    AUI.openHeroPicker = function(){ try { UI.closeMenu && UI.closeMenu(true); } catch (e) {} try { UI.openCreator({ mode: 'switch' }); } catch (e) {} return true; };
    const hm = document.getElementById('heroModal');
    if (hm) hm.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('[data-hero-pick]')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  }
  if (V98.api) {
    V98.api.titleGuards = function(){ return { modal: anyModalOpen(), mode: D.app && D.app.mode, bubbles: (UI._bubbles || []).length, emotes: (UI._emotes || []).length }; };
    V98.api.emote = function(kind, x, y, z){ try { const Fd = W.field; if (Fd && Fd.cam && Fd.player) { UI.emoteAt(kind, x != null ? x : Fd.player.x, y != null ? y : 1.7, z != null ? z : Fd.player.z, Fd.cam, 1.5); return (UI._emotes || []).length; } } catch (e) {} return 0; };
    V98.api.tickets = function(){ const S = D.game.shop || {}; return { clsChange: S.clsChange || 0, nameChange: S.nameChange || 0 }; };
  }

/* v9.9 (#42395): 전체 메뉴 6타일 PNG 배지 (2×3) — 직업 변경 · 지도 · 뽑기 · 멀티 · 장비 · 배치 */
(function(){
  try {
    const MP = { hmClassSwitch: ['menu-class.png', '직업 변경', '클래스 변경권 필요'], hmMap: ['menu-map.png', '월드 맵', '빠른 이동'], hmGacha: ['menu-gacha.png', '보물 뽑기', '1× · 5× · 스킵'], hmMulti: ['menu-party.png', '멀티 · 방 초대', '친구와 함께'], hmHero: ['menu-equip.png', '캐릭터', '클래스 · 스킬'], hmHudEdit: ['menu-layout.png', '배치', 'HUD 정렬 · 반전'] };
    function applyMenuIcons(){
      try {
        Object.keys(MP).forEach(id => { const b = document.getElementById(id); if (!b || b.getAttribute('data-png') === '1') return; const m = MP[id]; b.innerHTML = '<img class="hm-png" src="assets/ui/' + m[0] + '?v=85" alt="" draggable="false"><span class="hm-txt"><b>' + m[1] + '</b><small>' + m[2] + '</small></span>'; b.setAttribute('data-png', '1'); });
        const rs = document.getElementById('hmHudReset'); if (rs) rs.style.display = 'none';
      } catch (e) {}
    }
    ['openHudMenu', 'openMenu', 'renderMenu'].forEach(k => { const prev = UI[k]; if (typeof prev !== 'function') return; UI[k] = function(){ const r = prev.apply(this, arguments); applyMenuIcons(); return r; }; });
    document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('#btnHudMenu')) setTimeout(applyMenuIcons, 30); }, true);
    if (document.readyState !== 'loading') setTimeout(applyMenuIcons, 400); else document.addEventListener('DOMContentLoaded', () => setTimeout(applyMenuIcons, 400));
  } catch (e) {}
})();
})();
})(window.CPL);

;

/* ─── [2/6] petland-v100.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.0 — petland-v100.js
   ① 캔버스 폰트 전역 Jalnan 강제  ② 타이틀 잠금 + 전환 커튼  ③ v100 에셋 프리로드
   ④ 경품 교환소·상점 변경권·가방·결과 카드 아이템 PNG 연동  ⑤ 카페 12종 메뉴 보드
   ⑥ 월드 라벨 크리스프 pill  ⑦ 기타 마무리 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const Q = '?v=37';
const MG = (p) => /^assets\//.test(p) ? p : 'assets/minigames/' + p + (/[.](png|jpg|jpeg|webp)$/i.test(p) ? '' : '.png') + Q;
const SRC_OF = (p) => /^assets\//.test(p) ? p + (p.indexOf('?') >= 0 ? '' : '?v=54') : MG(p);

/* ---------------- ① 캔버스 폰트: 여기어때 잘난체 단일 ---------------- */
try {
  const proto = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;
  const desc = proto && Object.getOwnPropertyDescriptor(proto, 'font');
  if (desc && desc.set) {
    Object.defineProperty(proto, 'font', {
      configurable: true, enumerable: desc.enumerable,
      get: desc.get,
      set: function(v){
        let s = String(v == null ? '' : v);
        const m = s.match(/^\s*((?:\d+\s+)?[\d.]+px(?:\s*\/\s*[\d.]+)?)\s+/);
        if (m) s = m[1] + " 'Jalnan', 'yg-jalnan', sans-serif";
        try { desc.set.call(this, s); } catch (e) {}
      }
    });
  }
} catch (e) {}

/* ---------------- ② 타이틀 잠금 + 전환 커튼 ---------------- */
(function initTitleAndCurtain(){
  const cur = document.createElement('div'); cur.id = 'v100Curtain'; cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<div class="gds-front gds-brand gds-brand-small"><img class="gds-brand-name gds-brand-logo" src="assets/brand/title-logo.webp" alt="PANGPANG PET WORLD" decoding="async"><span class="gds-brand-ko">팡팡 펫 월드</span></div>';
  document.body.appendChild(cur);
  let offT = null;
  D.v100Curtain = {
    on(){ if (offT) { clearTimeout(offT); offT = null; } cur.classList.add('on'); },
    off(ms){ if (offT) clearTimeout(offT); offT = setTimeout(() => { cur.classList.remove('on'); offT = null; }, ms == null ? 0 : ms); }
  };
  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest && e.target.closest('#crStart')) { D.v100Curtain.on(); setTimeout(() => { if (!$('#v96Cutscene')) D.v100Curtain.off(0); }, 240); setTimeout(() => D.v100Curtain.off(0), 520); }
    if (e.target && e.target.closest && e.target.closest('#v96CutSkip')) { D.v100Curtain.on(); D.v100Curtain.off(620); }
  }, true);
  /* 컷신 DOM 이 사라지는 순간 → 필드 전환 커튼 0.35s 페이드아웃 */
  try {
    const mo = new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.removedNodes) { if (n && n.id === 'v96Cutscene') { D.v100Curtain.on(); setTimeout(() => D.v100Curtain.off(0), 40); setTimeout(() => D.v100Curtain.off(0), 120); } }
    });
    mo.observe(document.body, { childList: true });
  } catch (e) {}

})();

/* ---------------- ③ v100 / v100-extra 에셋 프리로드 ---------------- */
try {
  const names = ['v100/m3-candy-1','v100/m3-candy-2','v100/m3-candy-3','v100/m3-candy-4','v100/m3-candy-5','v100/m3-candy-6','v100/m3-rocket-h','v100/m3-rocket-v','v100/m3-bomb','v100/m3-rainbow',
    'v100/arrow-up','v100/arrow-right','v100/arrow-down','v100/arrow-left','v100/potion-flask-2','v100/potion-flask-cap','v100/potion-cap-star',
    'v100-extra/bf-step-open','v100-extra/bf-step-batter','v100-extra/bf-step-bean','v100-extra/bf-step-cream','v100-extra/bf-step-closed','v100-extra/bf-step-burnt'];
  names.forEach(n => { try { V96.mgImg(n); } catch (e) {} });
  ['v100/arrow-bg','v100/potion-bg','v100/helix-bg','v100/match3-bg','v100/petdoku-bg','v100/arena-cup-bg'].forEach(n => { try { V96.bgImg(n); } catch (e) {} });
} catch (e) {}

/* ---------------- ⑥ 월드 라벨 크리스프 pill (CSS 보강용 클래스) ---------------- */
try {
  const st = document.createElement('style'); st.id = 'v100-inline';
  st.textContent = "@media (orientation:landscape) and (max-height:500px){ #v100Curtain .v100-cd-logo{ font-size:20px; } }\n" +
    ".wild-label{ background:rgba(255,248,236,.94) !important; color:#181c28 !important; border:2px solid #4a3321 !important; box-shadow:0 2px 0 rgba(74,51,33,.55); font-family:'Jalnan',sans-serif !important; font-weight:400 !important; font-size:12px !important; padding:1px 8px 2px !important; }\n" +
    ".wild-label.near{ background:#FFE08A !important; color:#181c28 !important; border-color:#181c28 !important; }\n" +
    ".poi-label{ font-family:'Jalnan',sans-serif !important; }\n" +
    "#cafeMenuBoard{ position:absolute; left:12px; right:12px; top:calc(env(safe-area-inset-top,0px) + 176px); z-index:70; display:flex; gap:6px; overflow-x:auto; padding:6px 8px; background:rgba(255,248,236,.94); border:2.5px solid #4a3321; border-radius:16px; box-shadow:0 4px 0 rgba(74,51,33,.5); pointer-events:auto; scrollbar-width:none; }\n" +
    "#cafeMenuBoard::-webkit-scrollbar{ display:none; }\n" +
    "#cafeMenuBoard .cm-item{ flex:none; width:58px; display:flex; flex-direction:column; align-items:center; gap:2px; background:transparent; border:0; padding:0; color:#181c28; font-family:'Jalnan',sans-serif; }\n" +
    "#cafeMenuBoard .cm-item img{ width:50px; height:50px; object-fit:contain; display:block; filter:drop-shadow(0 2px 0 rgba(74,51,33,.25)); }\n" +
    "#cafeMenuBoard .cm-item b{ font-size:12px; font-weight:400; white-space:nowrap; }\n" +
    "body:not(.mode-cafe) #cafeMenuBoard{ display:none !important; }\n" +
    ".v100-item-ico{ width:36px; height:36px !important; display:inline-grid !important; place-items:center; }\n" +
    ".v100-item-ico img{ width:36px; height:36px; object-fit:contain; display:block; }\n" +
    ".v100-shop-itemimg{ width:56px !important; height:56px !important; object-fit:contain; }\n" +
    "#arcadeResult .res-reward img.v100-rw-img, .v100-rw-img{ width:26px; height:26px; object-fit:contain; vertical-align:middle; }\n";
  document.head.appendChild(st);
} catch (e) {}

/* ---------------- ④ 아이템 PNG 연동 (교환소 · 상점 변경권 · 가방 · 결과 카드) ---------------- */
const ITEM_PNG = {
  coin: 'assets/icons/chibi/128/coin.png?v=174', candy: 'assets/icons/chibi/128/evo_candy.png?v=174', gacha: 'assets/icons/chibi/128/gacha_ticket.png?v=174', egg: 'assets/icons/chibi/128/egg.png?v=174',
  scroll: 'assets/icons/chibi/128/upgrade_stone.png?v=174', decor: 'assets/icons/chibi/128/furniture_gift.png?v=174', goldcandy: 'assets/icons/chibi/128/gold_candy.png?v=174', legendgear: 'assets/icons/chibi/128/dragon_blade.png?v=174',
  clsChange: 'assets/icons/chibi/128/ticket_class.png?v=174', nameChange: 'assets/icons/chibi/128/ticket_name.png?v=174',
  spicy_grill: 'assets/icons/chibi/128/spicy_grill.png?v=174', buff_ticket: 'assets/icons/chibi/128/buff_ticket.png?v=174', aura_shard: 'assets/icons/chibi/128/aura_shard.png?v=174',
  potion: 'assets/icons/chibi/128/potion.png?v=174', mpPotion: 'assets/icons/chibi/128/mp_potion.png?v=174', treasure: 'v100-extra/item-treasure-map', gem: 'assets/icons/chibi/128/gem.png?v=174'
};
function decorateItems(root){
  if (!root) return;
  /* 경품 교환소 */
  root.querySelectorAll('.v96-exitem').forEach(el => {
    const b = el.querySelector('[data-ex-buy]'); if (!b) return; const id = b.getAttribute('data-ex-buy'); const p = ITEM_PNG[id]; if (!p) return;
    const ico = el.querySelector('.vex-ico'); if (ico && (!ico.querySelector('img') || ico.querySelector('img').getAttribute('src') !== SRC_OF(p))) { ico.classList.add('v100-item-ico'); ico.innerHTML = '<img src="' + SRC_OF(p) + '" alt="" draggable="false">'; }
  });
  /* 상점 변경권 카드 */
  root.querySelectorAll('.shop-card').forEach(el => {
    const b = el.querySelector('[data-shop-buy^="ticket:"]'); if (!b) return; const id = (b.getAttribute('data-shop-buy') || '').split(':')[1]; const p = ITEM_PNG[id]; if (!p) return;
    const th = el.querySelector('.shop-thumb'); if (th) { if (th.getAttribute('data-item-png') === p) return; th.setAttribute('data-item-png', p); th.classList.add('v100-shop-itemimg'); th.classList.remove('ph'); th.innerHTML = '<img src="' + MG(p) + '" alt="" draggable="false">'; }
  });
  /* 가방: 변경권/소모품 옆 아이콘 */
  root.querySelectorAll('.bag-body [data-bag-item], .bag-body .bag-card, .bag-body .v96-bagrow').forEach(el => {});
}
try {
  const _ex = V96.openExchange;
  if (_ex) V96.openExchange = function(){ const r = _ex.apply(this, arguments); try { decorateItems($('#v96ExchangeModal') || document); } catch (e) {} return r; };
  if (W.renderShop) { const _rs = W.renderShop; W.renderShop = function(){ const r = _rs.apply(this, arguments); try { decorateItems($('#shopBody')); } catch (e) {} return r; }; }
  /* v181 병렬 3 (#72473): body 전역 childList 감시 — 문서 어디서나 바뀌는 HUD 숫자 textContent 마다 decorateItems(상점 전체 스캔)가 돌던 것 차단.
     실제로 교환소/상점 노드가 바뀐 mutation 만 반응한다(관련 없으면 즉시 return · 0 scan) */
  const mo = new MutationObserver((muts) => {
    try {
      let rel = false;
      for (let i = 0; i < muts.length && !rel; i++) {
        const mm = muts[i]; const t = mm.target;
        if (t && t.closest && (t.closest('#shopBody') || t.closest('#shopModal') || t.closest('#v96ExchangeModal'))) { rel = true; break; }
        const an = mm.addedNodes;
        if (an && an.length) for (let j = 0; j < an.length; j++) {
          const n = an[j]; if (!n || n.nodeType !== 1) continue;
          if (n.id === 'v96ExchangeModal' || n.id === 'shopBody' || (n.closest && (n.closest('#shopModal') || n.closest('#v96ExchangeModal'))) || (n.querySelector && n.querySelector('#v96ExchangeModal, #shopBody'))) { rel = true; break; }
        }
      }
      if (!rel) return;
      if ($('#v96ExchangeModal')) decorateItems($('#v96ExchangeModal'));
      if ($('#shopBody')) decorateItems($('#shopBody'));
    } catch (e) {}
  });
  mo.observe(document.body, { childList: true, subtree: true });
} catch (e) {}
/* 결과 카드 보상 아이콘: 코인/간식/진화사탕/티켓 문구를 PNG로 치환 */
try {
  const mo2 = new MutationObserver((muts) => {
    const res = $('#arcadeResult'); if (!res || !res.classList.contains('on')) return;
    /* v181 병렬 3 (#72473): 결과 카드(#arcadeResult) 밖 mutation 은 즉시 무시 — body 전역 감시 비용을 관련 변화로 한정 */
    let rel = false;
    for (let i = 0; i < muts.length && !rel; i++) {
      const t = muts[i].target;
      if (t === res || (t && res.contains && res.contains(t))) { rel = true; break; }
      const an = muts[i].addedNodes;
      if (an) for (let j = 0; j < an.length; j++) { const n = an[j]; if (n === res || (n && n.nodeType === 1 && n.querySelector && n.querySelector('#arcadeResult'))) { rel = true; break; } }
    }
    if (!rel) return;
    res.querySelectorAll('.res-reward span, .res-rewards span, .res-row span').forEach(sp => {
      if (sp.querySelector('img.v100-rw-img')) return; const t = sp.textContent || '';
      let p = null; if (/코인/.test(t)) p = 'assets/icons/chibi/128/coin.png?v=174'; else if (/진화\s*사탕/.test(t)) p = 'assets/icons/chibi/128/evo_candy.png?v=174'; else if (/티켓/.test(t)) p = 'assets/icons/chibi/128/arcade_ticket.png?v=174'; else if (/보석/.test(t)) p = 'assets/icons/chibi/128/gem.png?v=174'; else if (/뽑기권/.test(t)) p = 'assets/icons/chibi/128/gacha_ticket.png?v=174'; else if (/포션|체력/.test(t)) p = 'assets/icons/chibi/128/potion.png?v=174';
      if (p) { sp.insertAdjacentHTML('afterbegin', '<img class="v100-rw-img" src="' + MG(p) + '" alt="">'); }
    });
  });
  mo2.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
} catch (e) {}

/* ---------------- ⑤ 카페 12종 메뉴 보드 ---------------- */
/* v133: 카페 메뉴 12종 전면 치비화 — assets/ 전체 경로(?v=174)라 MG(p) 그대로 통과 */
const CAFE_MENU = [
  ['assets/icons/chibi/128/cafe_latte.png?v=174', '라떼'], ['assets/icons/chibi/128/cafe_cake.png?v=174', '케이크'], ['assets/icons/chibi/128/cafe_waffle.png?v=174', '와플'], ['assets/icons/chibi/128/cafe_parfait.png?v=174', '파르페'], ['assets/icons/chibi/128/cafe_tea.png?v=174', '티'], ['assets/icons/chibi/128/cafe_croissant.png?v=174', '크루아상'],
  ['assets/icons/chibi/128/cafe_macchiato.png?v=174', '마키아또'], ['assets/icons/chibi/128/icecream_cone.png?v=174', '아이스크림'], ['assets/icons/chibi/128/cafe_muffin.png?v=174', '머핀'], ['assets/icons/chibi/128/cafe_bubbletea.png?v=174', '버블티'], ['assets/icons/chibi/128/cafe_pudding.png?v=174', '푸딩'], ['assets/icons/chibi/128/cafe_sandwich.png?v=174', '샌드위치']
];
(function initCafeMenu(){
  const cafe = $('#cafeUI'); if (!cafe || $('#cafeMenuBoard')) return;
  const b = document.createElement('div'); b.id = 'cafeMenuBoard'; b.setAttribute('aria-label', '카페 오늘의 메뉴 12종');
  b.innerHTML = CAFE_MENU.map(([p, ko]) => '<button type="button" class="cm-item" data-cafe-menu="' + ko + '"><img src="' + MG(p) + '" alt="" draggable="false"><b>' + ko + '</b></button>').join('');
  const top = cafe.querySelector('.cafe-top'); if (top && top.parentNode) top.parentNode.insertBefore(b, top.nextSibling); else cafe.appendChild(b);
  b.addEventListener('click', (e) => {
    const it = e.target.closest('[data-cafe-menu]'); if (!it) return;
    try { window.GameAudio && GameAudio.click && GameAudio.click(); } catch (er) {}
    const ko = it.getAttribute('data-cafe-menu');
    /* v87: 메뉴 보드 서빙도 카페 주문/수익 피드백(+코인 팝·가벼운 팡파르)과 연결 — 대기 주문과 맞으면 그 손님에게 서빙 */
    let tip = 0;
    try { if (W.cafeServeDish) { const r = W.cafeServeDish(ko); tip = (r && r.pay) || 0; } } catch (er) {}
    if (!tip) { tip = 5 + ((Math.random() * 10) | 0); const g = D.game; g.coins = (g.coins || 0) + tip; try { D.save(); UI.refreshHud && UI.refreshHud(); } catch (er) {} }
    try { D.save(); } catch (er) {}
    UI.toast(ko + ' 한 잔 서빙! 손님이 팁 +' + tip + ' 코인을 남겼어요', 'good');
  });
})();

})(window.CPL);

;

/* ─── [3/6] petland-v101-games.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.1 — petland-v101-games.js
   ① 『펫 버스 탈출』 (Bus Jam, id 'arrow' 슬롯 업그레이드 · v101-busjam 13종 에셋)
   ② 『펫 테트리스』 (신규 id 'tetris' · 7-bag · 고스트 · NEXT · HOLD · 모바일 버튼) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const inRect = (px, py, x, y, w, h) => px >= x && px <= x + w && py >= y && py <= y + h;
const V101 = D.V101 = D.V101 || {};

/* ================================================================ 0) 등록 (테트리스 신규 · 애로우 → 펫 버스 탈출) */
D.NEW_GAME_DEFS.tetris = {
  id: 'tetris', ko: '펫 테트리스', en: 'PET TETRIS', icon: 'block', color: '#3D7DE8', bg: 'royal',
  desc: '보석 블록이 위에서 떨어져요! 좌우 이동·회전·하드드롭으로 한 줄을 가득 채워 팡! 4줄 동시 클리어는 TETRIS!',
  counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
  pity: [10, 30, 50], pityRewards: [
    { id: 'p1', label: '진화 사탕 ×5', icon: 'candy' },
    { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' },
    { id: 'p3', label: '신화 팡팡 펫 확정!', icon: 'crown' }
  ]
};
D.ARCADE_GAMES.tetris = D.NEW_GAME_DEFS.tetris;
if (D.NEW_GAME_ORDER.indexOf('tetris') < 0) D.NEW_GAME_ORDER.push('tetris');
if (D.ARCADE_GAME_ORDER.indexOf('tetris') < 0) { const ai = D.ARCADE_GAME_ORDER.indexOf('arrow'); D.ARCADE_GAME_ORDER.splice(ai >= 0 ? ai + 1 : D.ARCADE_GAME_ORDER.length, 0, 'tetris'); }

Object.assign(D.ARCADE_GAMES.arrow, {
  ko: '펫 버스 탈출', en: 'PET BUS JAM',
  desc: '막힌 차량을 뚫고 출발! 정류장에 도착한 버스에 같은 색 팡팡 펫 승객이 폴짝폴짝 타고 빵빵— 출발!'
});
try {
  const V98 = D.V98;
  if (V98) {
    V98.META.arrow = { short: '펫 버스 탈출', tag: '주차 탈출', icon: 'next' };
    V98.META.tetris = { short: '펫 테트리스', tag: '블록 퍼즐', icon: 'block' };
    V98.THUMB.arrow = 'busjam.png'; V98.THUMB.tetris = 'tetris.png';
  }
  if (UI.ICON && !UI.ICON.bus) {
    UI.ICON.bus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="14" rx="3"/><path d="M4 10h16"/><circle cx="8" cy="18" r="1.6"/><circle cx="16" cy="18" r="1.6"/><path d="M8 7.5h2M14 7.5h2"/></svg>';
  }
  if (UI.arcade && UI.arcade.updateHubLive) { /* no-op */ }
} catch (e) {}

/* ================================================================ 공용 사운드 (WebAudio 미니비프) */


/* ================================================================ 1) 『펫 버스 탈출』 BUS JAM */
const BJ = { G: null };
const BJW = 420, BJH = 640;
const BJ_COLS = 5, BJ_ROWS = 5, BJ_CELL = 64, BJ_GX = 50, BJ_GY = 158;
const BJ_COL = ['red', 'blue', 'yellow', 'green'];
const BJ_HEX = { red: '#e85555', blue: '#4f8fe8', yellow: '#f2c53d', green: '#58c97a' };
const BJ_STOP = { x: 96, y: 72 };
const BJ_MOOD_NAME = ['day', 'sunset', 'night'];

D.busjamStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  // 5×5: each row fits at most two vehicles, including at most one bus.
  const count = Math.min(10, 4 + Math.round(n * 0.5));
  const buses = Math.min(5, count - 1, Math.floor(n / 2));
  const waitSlots = n <= 2 ? 8 : n <= 4 ? 7 : n <= 6 ? 6 : 5;
  const mood = n <= 4 ? 0 : n <= 9 ? 1 : 2;
  return { n, count, buses, waitSlots, mood, seed: 17100 + n * 37 };
};
function bjShuffle(a, rng = Math.random){ a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function bjPlacements(dir, len){
  const out = [];
  if (dir === 'U') { for (let c = 0; c < BJ_COLS; c++) for (let r0 = 0; r0 + len <= BJ_ROWS; r0++) { const cells = []; for (let k = 0; k < len; k++) cells.push([r0 + k, c]); out.push({ cells }); } }
  else { for (let r = 0; r < BJ_ROWS; r++) for (let c0 = 0; c0 + len <= BJ_COLS; c0++) { const cells = []; for (let k = 0; k < len; k++) cells.push([r, c0 + k]); out.push({ cells }); } }
  return out;
}
function bjBlockMap(vs){
  const g = new Int8Array(BJ_COLS * BJ_ROWS).fill(-1);
  vs.forEach((v, i) => { if (v.state === 'gone') return; v.cells.forEach(([r, c]) => { g[r * BJ_COLS + c] = i; }); });
  return g;
}
function bjIsBlocked(vs, i, map){
  const v = vs[i]; const g = map || bjBlockMap(vs);
  if (v.dir === 'U') { const col = v.cells[0][1]; const top = Math.min.apply(null, v.cells.map(c => c[0])); for (let r = 0; r < top; r++) { const o = g[r * BJ_COLS + col]; if (o >= 0 && o !== i) return true; } return false; }
  if (v.dir === 'R') { const row = v.cells[0][0]; const right = Math.max.apply(null, v.cells.map(c => c[1])); for (let c = right + 1; c < BJ_COLS; c++) { const o = g[row * BJ_COLS + c]; if (o >= 0 && o !== i) return true; } return false; }
  const row = v.cells[0][0]; const left = Math.min.apply(null, v.cells.map(c => c[1])); for (let c = 0; c < left; c++) { const o = g[row * BJ_COLS + c]; if (o >= 0 && o !== i) return true; } return false;
}
function bjSolvable(vs){
  const alive = vs.map(() => true); let left = vs.length;
  for (let step = 0; step < vs.length + 2; step++) {
    let moved = false;
    const g = new Int8Array(BJ_COLS * BJ_ROWS).fill(-1);
    vs.forEach((v, i) => { if (alive[i]) v.cells.forEach(([r, c]) => { g[r * BJ_COLS + c] = i; }); });
    for (let i = 0; i < vs.length; i++) { if (!alive[i]) continue; if (!bjIsBlocked(vs, i, g)) { alive[i] = false; left--; moved = true; } }
    if (left <= 0) return true;
    if (!moved) return false;
  }
  return left <= 0;
}
function bjGen(cfg){
  const rng = D._rng(cfg.seed);
  const make = (i, bus, dir, cells) => ({ id: i, bus, color: null, dir, cells, seats: bus ? 3 : 2, filled: 0, state: 'parked', shake: 0, pop: 0, t: 0, px: 0, py: 0, ang: 0, scale: 1 });
  const finish = (vs, attempts, fallback = false) => {
    const colors = bjShuffle(Array.from({ length: vs.length }, (_, i) => BJ_COL[i % 4]), rng);
    const pax = [];
    vs.forEach((v, i) => { v.color = colors[i]; for (let k = 0; k < v.seats; k++) pax.push(v.color); });
    return { vehicles: vs, queue: bjShuffle(pax, rng).map((color, id) => ({id, color})), totalPax: pax.length, attempts, fallback };
  };
  for (let attempt = 0; attempt < 64; attempt++) {
    const occ = new Int8Array(BJ_COLS * BJ_ROWS).fill(-1); const vs = [];
    for (let i = 0; i < cfg.count; i++) {
      const bus = i < cfg.buses; const len = bus ? 3 : 2;
      let placed = null;
      for (const dir of bjShuffle(['U', 'R', 'L'], rng)) {
        const cands = bjPlacements(dir, len).filter(p => p.cells.every(([r, c]) => occ[r * BJ_COLS + c] < 0));
        if (cands.length) { placed = Object.assign({dir}, cands[(rng() * cands.length) | 0]); break; }
      }
      if (!placed) break;
      placed.cells.forEach(([r, c]) => { occ[r * BJ_COLS + c] = i; });
      vs.push(make(i, bus, placed.dir, placed.cells));
    }
    if (vs.length === cfg.count && bjSolvable(vs)) return finish(vs, attempt + 1);
  }
  // Guaranteed packing: distribute buses across distinct rows, fill remaining slots
  // with cars. Each row can be cleared independently even with same-direction pairs.
  const rows = bjShuffle([0,1,2,3,4], rng).map(r => ({r, vehicles: []}));
  for (let i = 0; i < cfg.buses; i++) rows[i].vehicles.push(true);
  let cars = cfg.count - cfg.buses;
  for (const row of rows) while (cars > 0 && row.vehicles.length < 2) { row.vehicles.push(false); cars--; }
  const vs = [];
  for (const row of rows) {
    const order = bjShuffle(row.vehicles, rng);
    const width = order.reduce((sum, bus) => sum + (bus ? 3 : 2), 0);
    let col = Math.floor(rng() * (BJ_COLS - width + 1));
    const dir = rng() < 0.5 ? 'L' : 'R';
    for (const bus of order) {
      const len = bus ? 3 : 2;
      vs.push(make(vs.length, bus, dir, Array.from({length: len}, (_, k) => [row.r, col + k])));
      col += len;
    }
  }
  return finish(vs, 64, true);
}
function bjAng(dir){ return dir === 'U' ? 0 : dir === 'R' ? Math.PI / 2 : -Math.PI / 2; }
function bjDirVec(dir){ return dir === 'U' ? { x: 0, y: -1 } : dir === 'R' ? { x: 1, y: 0 } : { x: -1, y: 0 }; }
function bjVehCenter(v){
  let r0 = 9, r1 = -1, c0 = 9, c1 = -1; v.cells.forEach(([r, c]) => { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); });
  return { x: BJ_GX + (c0 + c1 + 1) / 2 * BJ_CELL, y: BJ_GY + (r0 + r1 + 1) / 2 * BJ_CELL };
}
function bjVehDim(v){ return v.bus ? { w: 54, h: 176 } : { w: 52, h: 108 }; }
function bjVehRect(v){ const d = bjVehDim(v); const p = bjVehCenter(v); const wide = v.dir !== 'U'; const w = wide ? d.h : d.w, h = wide ? d.w : d.h; return { x: p.x - w / 2, y: p.y - h / 2, w, h }; }
function bjQSize(G){ const rows = Math.max(1, Math.ceil(G.totalPax / G.cfg.waitSlots)); return Math.min(38, Math.floor(236 / G.cfg.waitSlots), Math.floor(132 / rows) - 2); }
function bjQueuePos(G, idx){ const s = bjQSize(G), per = G.cfg.waitSlots; const row = Math.floor(idx / per), col = idx % per; return { x: 176 + col * s + s / 2, y: 16 + row * (s + 2) + s / 2, s }; }

function busjamStart(stage){
  const cfg = D.busjamStage(stage);
  try { V96.bgImg('v101-busjam/busjam-bg'); } catch (e) {}
  ['red', 'blue', 'yellow', 'green'].forEach(c => { try { V96.mgImg('v101-busjam/veh-bus-' + c); V96.mgImg('v101-busjam/veh-car-' + c); V96.mgImg('v101-busjam/pax-' + c); } catch (e) {} });
  const root = V96.mkHud('arrowHud', '펫 버스 탈출', '막힌 차를 뚫고 출발! 같은 색 승객을 태워 보내세요', '');
  const cv = V96.mountCanvas(root, BJW, BJH);
  if (BJ.G) { BJ.G.active = false; if (BJ.G._raf) { try { cancelAnimationFrame(BJ.G._raf); } catch (e) {} } }
  const gen = bjGen(cfg);
  const G = BJ.G = {
    id: 'arrow', active: true, t: 0, stage, cfg, root, cv, W: BJW, H: BJH, over: false, won: false, score: 0,
    vehicles: gen.vehicles, queue: gen.queue, totalPax: gen.totalPax, boarded: 0, misses: 0,
    stopV: null, pending: [], hops: [], parts: [], pops: [], flash: 0, res: null, mood: cfg.mood
  };
  root.querySelector('.v96-goal').textContent = '/ ' + gen.totalPax;
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>뚫린 차를 탭 → 정류장 출발!</b><span class="v96-combo-lbl">' + (cfg.mood === 2 ? '🌙 밤 네온 타운' : cfg.mood === 1 ? '🌇 노을 주차장' : '☀️ 낮의 주차장') + ' · 대기칸 ' + cfg.waitSlots + '</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>회색으로 가려진 차는 길이 막혀 있어요 · 같은 색 승객이 모두 타면 빵빵— 출발!</span>';
  const store = { tap: null, up: null };
  V96.bindTap(cv, BJW, BJH, () => {});
  RT_set('arrow', (x, y) => bjTap(x, y), null, null);
  V96.fitCanvas(cv, BJW, BJH); setTimeout(() => V96.fitCanvas(cv, BJW, BJH), 60);
  V96.visibleHud && V96.visibleHud('arrowHud');
  V96.startLoop('arrow', G, (dt) => bjStep(dt));
}
function RT_set(id, onDown, onMove, onUp){ if (V96.rt) { V96.rt.active = id; V96.rt.onDown = onDown; V96.rt.onMove = onMove; V96.rt.onUp = onUp; } }
function bjHonk(big){ V96.sfx('action:busHorn', big ? 3 : 0, big ? 1 : .65); }
function bjSqueak(hi){ V96.sfx(hi ? 'action:busBoard' : 'action:busHop'); }

function bjDepart(G, v){
  if (!v || v.state !== 'parked') return;
  const c = bjVehCenter(v);
  v.state = 'drive'; v.t = 0; v.px = c.x; v.py = c.y; v.ang = bjAng(v.dir); v.fromX = c.x; v.fromY = c.y;
  G.stopV = v;
  G.pops.push({ x: c.x, y: c.y - 50, text: '빵빵!', t: 0, dur: 0.9, c: '#FFE9A0', size: 24 });
  G.score += 10;
  bjHonk(false); try { V96.haptic && V96.haptic(10); } catch (e) {}
  const dv = bjDirVec(v.dir);
  for (let k = 0; k < 6; k++) G.parts.push({ x: c.x - dv.x * 34 + rnd(-8, 8), y: c.y - dv.y * 34 + rnd(-8, 8), vx: -dv.x * rnd(10, 40) + rnd(-14, 14), vy: -dv.y * rnd(10, 40) + rnd(-18, -4), life: 0.5, max: 0.5, r: rnd(5, 10), c: 'rgba(255,255,255,0.85)' });
}
function bjTap(x, y){
  const G = BJ.G; if (!G || !G.active || G.over) return;
  const map = bjBlockMap(G.vehicles);
  let hit = null, hi = -1;
  for (let i = G.vehicles.length - 1; i >= 0; i--) { const v = G.vehicles[i]; if (v.state !== 'parked') continue; const r = bjVehRect(v); if (inRect(x, y, r.x - 6, r.y - 6, r.w + 12, r.h + 12)) { hit = v; hi = i; break; } }
  if (!hit) return;
  if (bjIsBlocked(G.vehicles, hi, map)) {
    hit.shake = 0.32; G.misses++; V96.sfx('err'); try { V96.haptic && V96.haptic(14); } catch (e) {}
    G.pops.push({ x: hit.px || bjVehCenter(hit).x, y: (hit.py || bjVehCenter(hit).y) - 44, text: '막혔어요!', t: 0, dur: 0.7, c: '#FFD0C0', size: 20 });
    return;
  }
  if (G.stopV || (G.pending && G.pending.length)) { if (G.pending.length < 3) { G.pending.push(hit.id); V96.sfx('select'); G.pops.push({ x: bjVehCenter(hit).x, y: bjVehCenter(hit).y - 40, text: '출발 대기!', t: 0, dur: 0.6, c: '#FFF7E6', size: 17 }); } return; }
  bjDepart(G, hit);
}
function bjCheckWin(G){
  if (G.over) return;
  if (G.vehicles.every(v => v.state === 'gone')) {
    const perfect = (G.misses === 0 && G.boarded >= G.totalPax);
    G.score += G.boarded * 12 + (G.misses === 0 ? 60 : 0);
    V96.end('arrow', G, { win: true, stage: G.stage, stars: perfect ? 3 : G.misses <= 2 ? 2 : 1, coins: 32 + G.stage * 7 + G.boarded * 2, xp: 18 + G.stage * 3, score: G.score, maxCombo: G.boarded });
  }
}
function bjStep(dt){
  const G = BJ.G; if (!G || !G.active) return;
  G.t += dt;
  if (!G.over) {
    /* 예약 출발 */
    if (!G.stopV && G.pending.length) { const id = G.pending.shift(); const v = G.vehicles.find(q => q.id === id); if (v && v.state === 'parked') bjDepart(G, v); }
    for (const v of G.vehicles) {
      v.pop = Math.max(0, v.pop - dt * 2.2); v.shake = Math.max(0, v.shake - dt); v.bounce = Math.max(0, (v.bounce || 0) - dt * 4);
      if (v.state === 'parked') { const c = bjVehCenter(v); v.px = c.x; v.py = c.y; v.ang = bjAng(v.dir); v.scale = 1; }
      else if (v.state === 'drive') {
        v.t += dt; const u = Math.min(1, v.t / 0.24), e = u * u; const dv = bjDirVec(v.dir);
        v.px = v.fromX + dv.x * e * 460; v.py = v.fromY + dv.y * e * 460; v.ang = bjAng(v.dir); v.scale = 1;
        if (Math.random() < 0.5) G.parts.push({ x: v.px - dv.x * 40 + rnd(-8, 8), y: v.py - dv.y * 40 + rnd(-8, 8), vx: rnd(-12, 12), vy: rnd(-24, -6), life: 0.45, max: 0.45, r: rnd(4, 8), c: 'rgba(255,255,255,0.8)' });
        if (u >= 1) { v.state = 'arrive'; v.t = 0; v.fromX = v.px; v.fromY = v.py; v.fromAng = bjAng(v.dir); }
      } else if (v.state === 'arrive') {
        v.t += dt; const u = Math.min(1, v.t / 0.26), e = 1 - Math.pow(1 - u, 3);
        v.px = v.fromX + (BJ_STOP.x - v.fromX) * e; v.py = v.fromY + (BJ_STOP.y - v.fromY) * e - Math.sin(u * Math.PI) * 36;
        v.ang = (v.fromAng || 0) * (1 - e); v.scale = 1 + Math.sin(u * Math.PI) * 0.1;
        if (u >= 1) { v.state = 'board'; v.t = 0; v.px = BJ_STOP.x; v.py = BJ_STOP.y; v.ang = 0; v.scale = 1; v.nextHop = 0.12; }
      } else if (v.state === 'board') {
        v.t += dt; v.nextHop -= dt;
        const idx = G.queue.findIndex(q => q.color === v.color);
        if (v.filled < v.seats && idx >= 0 && v.nextHop <= 0) {
          const qp = bjQueuePos(G, idx); G.queue.splice(idx, 1);
          G.hops.push({ color: v.color, fx: qp.x, fy: qp.y, tx: BJ_STOP.x + rnd(-7, 7), ty: BJ_STOP.y + rnd(-12, 4), t: 0, dur: 0.26, done: false, v });
          v.nextHop = 0.27; bjSqueak(false);
        }
        const anyMatch = G.queue.some(q => q.color === v.color);
        if (v.filled >= v.seats || (!anyMatch && v.t > 0.5 && !G.hops.some(h => h.v === v)) || v.t > 2.6) {
          v.state = 'leave'; v.t = 0; v.fromX = v.px; v.fromY = v.py; G.stopV = null;
          bjHonk(true);
          G.pops.push({ x: BJ_STOP.x, y: BJ_STOP.y - 54, text: '출발!', t: 0, dur: 0.8, c: '#C8FFD0', size: 22 });
        }
      } else if (v.state === 'leave') {
        v.t += dt; const u = Math.min(1, v.t / 0.5), e = u * u * u;
        v.px = v.fromX + e * 600; v.py = v.fromY - Math.sin(u * Math.PI) * 12; v.ang = 0; v.scale = 1;
        if (Math.random() < 0.6) G.parts.push({ x: v.px - 24 + rnd(-8, 8), y: v.py + 28 + rnd(-10, 10), vx: rnd(-34, -8), vy: rnd(-18, 2), life: 0.45, max: 0.45, r: rnd(4, 9), c: 'rgba(255,255,255,0.8)' });
        if (u >= 1) { v.state = 'gone'; bjCheckWin(G); }
      }
    }
    /* 탑승 점프 */
    for (const h of G.hops) {
      h.t += dt; const u = Math.min(1, h.t / h.dur);
      if (u >= 1 && !h.done) {
        h.done = true; h.v.filled++; h.v.bounce = 1; G.boarded++; G.score += 20;
        G.pops.push({ x: BJ_STOP.x + rnd(-10, 10), y: BJ_STOP.y - 46, text: '+1', t: 0, dur: 0.6, c: '#FFF7A0', size: 19 });
        bjSqueak(true); try { V96.haptic && V96.haptic(6); } catch (e) {}
        for (let k = 0; k < 5; k++) G.parts.push({ x: BJ_STOP.x, y: BJ_STOP.y - 8, vx: rnd(-70, 70), vy: rnd(-130, -30), life: 0.45, max: 0.45, r: rnd(2, 4), c: ['#FFD75E', '#FFF7E6', BJ_HEX[h.color]][k % 3] });
      }
    }
    G.hops = G.hops.filter(h => h.t < h.dur + 0.02);
  }
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const q of G.pops) q.t += dt;
  G.pops = G.pops.filter(q => q.t < q.dur);
  bjDraw();
  const sc = G.root.querySelector('.v96-score'); if (sc && sc.textContent !== String(G.score)) sc.textContent = G.score;
  const tag = G.root.querySelector('.v96-tag'); const remain = G.vehicles.filter(v => v.state !== 'gone').length;
  const tt = '남은 차 ' + remain + ' · 탑승 ' + G.boarded + '/' + G.totalPax; if (tag && tag.textContent !== tt) tag.textContent = tt;
}
function bjDrawVeh(x, v, px, py, ang, scale, alpha){
  const dim = bjVehDim(v); const im = V96.mgImg('v101-busjam/veh-' + (v.bus ? 'bus' : 'car') + '-' + v.color);
  x.save(); x.translate(px, py); x.rotate(ang || 0); const s = scale || 1; if (alpha != null) x.globalAlpha = alpha;
  x.save(); x.fillStyle = 'rgba(30,20,10,.22)'; x.beginPath(); x.ellipse(0, 8, dim.w * 0.44 * s, dim.h * 0.46 * s, 0, 0, TAU); x.fill(); x.restore();
  if (im && im.complete && im.naturalWidth) { const w = dim.w * s, h = dim.h * s; x.drawImage(im, -w / 2, -h / 2, w, h); }
  else { V96.rr(x, -dim.w * s / 2, -dim.h * s / 2, dim.w * s, dim.h * s, 12); x.fillStyle = BJ_HEX[v.color]; x.fill(); x.lineWidth = 3; x.strokeStyle = '#4A3321'; x.stroke(); }
  x.restore();
}
function bjDraw(){
  const G = BJ.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 매 프레임 지움 */ const t = G.t;
  /* v10.2: 배경 아트는 .v96-screen 풀블리드 CSS(busjam-bg) — 캔버스는 차량·승객·주차칸만 그림. 분위기(낮→노을→밤)는 data-mood 로 CSS 전체 오버레이 */
  try { if (G.root && G.root.getAttribute('data-mood') !== String(G.cfg.mood || 0)) G.root.setAttribute('data-mood', String(G.cfg.mood || 0)); } catch (e) {}
  /* 정류장 매트 + 승객 대기 영역 */
  x.save(); V96.rr(x, 24, 12, 146, 126, 22); x.fillStyle = G.cfg.mood === 2 ? 'rgba(40,44,110,.55)' : 'rgba(255,247,230,.62)'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(74,51,33,.55)'; x.stroke();
  V96.rr(x, 164, 8, 246, 132, 20); x.fillStyle = G.cfg.mood === 2 ? 'rgba(30,34,92,.5)' : 'rgba(255,247,230,.5)'; x.fill(); x.strokeStyle = 'rgba(74,51,33,.4)'; x.lineWidth = 2.5; x.stroke(); x.restore();
  /* 주차 칸 */
  x.save();
  for (let r = 0; r < BJ_ROWS; r++) for (let c = 0; c < BJ_COLS; c++) {
    V96.rr(x, BJ_GX + c * BJ_CELL + 4, BJ_GY + r * BJ_CELL + 4, BJ_CELL - 8, BJ_CELL - 8, 12);
    x.fillStyle = G.cfg.mood === 2 ? 'rgba(20,22,70,.30)' : 'rgba(255,255,255,.26)'; x.fill();
    x.lineWidth = 2; x.strokeStyle = G.cfg.mood === 2 ? 'rgba(255,240,200,.22)' : 'rgba(74,51,33,.28)'; x.stroke();
  }
  x.restore();
  /* 주차된 차량 + 출발 중 차량 */
  const map = bjBlockMap(G.vehicles);
  for (let i = 0; i < G.vehicles.length; i++) {
    const v = G.vehicles[i]; if (v.state === 'gone' || v.state === 'arrive' || v.state === 'board' || v.state === 'leave') continue;
    let px = v.px, py = v.py;
    if (v.state === 'parked') { const c = bjVehCenter(v); px = c.x; py = c.y; }
    if (v.shake > 0) px += Math.sin(t * 70) * 6 * v.shake;
    const blocked = v.state === 'parked' && bjIsBlocked(G.vehicles, i, map);
    const alpha = v.state === 'parked' ? (blocked ? 0.56 : 1) : 1;
    if (v.state === 'parked' && !blocked) {
      x.save(); const pulse = 0.5 + 0.5 * Math.sin(t * 4 + i); x.globalAlpha = 0.35 + pulse * 0.35; x.lineWidth = 4; x.strokeStyle = '#FFE9A0';
      const rr = bjVehRect(v); V96.rr(x, rr.x - 2, rr.y - 2, rr.w + 4, rr.h + 4, 16); x.stroke(); x.restore();
    }
    bjDrawVeh(x, v, px, py, v.ang, v.scale, alpha);
    if (v.state === 'parked' && blocked) {
      x.save(); x.fillStyle = 'rgba(26,28,32,.62)'; V96.rr(x, px - 26, py + 20, 52, 22, 11); x.fill(); x.fillStyle = '#FFF2D8'; x.font = "800 12px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('막힘', px, py + 35); x.restore();
    }
  }
  /* 대기 승객 */
  const qs = bjQSize(G);
  for (let i = 0; i < G.queue.length; i++) {
    const q = G.queue[i]; const p = bjQueuePos(G, i);
    const bob = Math.sin(t * 5 + i * 1.3) * 2.2; const im = V96.mgImg('v101-busjam/pax-' + q.color);
    x.save(); x.translate(p.x, p.y + bob - 2);
    x.fillStyle = 'rgba(30,20,10,.20)'; x.beginPath(); x.ellipse(0, qs * 0.42, qs * 0.3, qs * 0.11, 0, 0, TAU); x.fill();
    const wave = Math.sin(t * 8 + i) * 0.16;
    if (im && im.complete && im.naturalWidth) { x.save(); x.rotate(wave); x.drawImage(im, -qs * 0.5, -qs * 0.56, qs, qs); x.restore(); }
    else { x.fillStyle = BJ_HEX[q.color]; x.beginPath(); x.arc(0, -2, qs * 0.36, 0, TAU); x.fill(); }
    x.restore();
  }
  /* 정류장 차량 (도착/탑승/출발) */
  const sv = G.stopV;
  if (sv && (sv.state === 'arrive' || sv.state === 'board' || sv.state === 'leave')) {
    const bounce = sv.bounce ? Math.sin(sv.bounce * Math.PI) * 0.12 : 0;
    bjDrawVeh(x, sv, sv.px, sv.py, sv.ang, (sv.scale || 1) + bounce, 1);
    if (sv.state === 'board') {
      const seats = []; for (let k = 0; k < sv.seats; k++) seats.push(k < sv.filled);
      for (let k = 0; k < sv.seats; k++) { const sx = BJ_STOP.x - (sv.seats - 1) * 9 + k * 18, sy = BJ_STOP.y + 56; x.save(); x.beginPath(); x.arc(sx, sy, 6, 0, TAU); x.fillStyle = seats[k] ? BJ_HEX[sv.color] : 'rgba(255,255,255,.55)'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#4A3321'; x.stroke(); x.restore(); }
    }
  }
  /* 탑승 점프 승객 */
  for (const h of G.hops) {
    const u = Math.min(1, h.t / h.dur); const px = h.fx + (h.tx - h.fx) * u, py = h.fy + (h.ty - h.fy) * u - Math.sin(u * Math.PI) * 58;
    const im = V96.mgImg('v101-busjam/pax-' + h.color); const sz = 36;
    if (im && im.complete && im.naturalWidth) x.drawImage(im, px - sz / 2, py - sz / 2, sz, sz);
    else { x.fillStyle = BJ_HEX[h.color]; x.beginPath(); x.arc(px, py, 12, 0, TAU); x.fill(); }
  }
  /* 파티클 · 팝 */
  for (const p of G.parts) { x.save(); x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r * (0.6 + 0.4 * (p.life / p.max)), 0, TAU); x.fill(); x.restore(); }
  for (const q of G.pops) {
    const u = q.t / q.dur; x.save(); x.globalAlpha = clamp(1 - u * u, 0, 1); x.font = "800 " + (q.size || 20) + "px 'Jalnan', sans-serif"; x.textAlign = 'center';
    x.lineWidth = 6; x.strokeStyle = 'rgba(52,32,16,.92)'; x.strokeText(q.text, q.x, q.y - u * 34); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - u * 34); x.restore();
  }
  /* 하단 정보 패널 */
  x.save(); V96.rr(x, 14, 490, G.W - 28, 136, 22); x.fillStyle = G.cfg.mood === 2 ? 'rgba(34,36,96,.78)' : 'rgba(255,247,230,.92)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#4A3321'; x.stroke();
  x.fillStyle = G.cfg.mood === 2 ? '#FFF2D8' : '#4A3321'; x.font = "400 15px 'Jalnan', sans-serif"; x.textAlign = 'left';
  x.fillText('정류장에 같은 색 승객을 태워 출발!', 30, 518);
  /* 색깔별 남은 승객 수 */
  const cnt = { red: 0, blue: 0, yellow: 0, green: 0 }; G.queue.forEach(q => { cnt[q.color]++; });
  BJ_COL.forEach((c, i) => {
    const bx = 34 + i * 94, by = 560;
    x.save(); V96.rr(x, bx - 6, by - 26, 86, 42, 14); x.fillStyle = G.cfg.mood === 2 ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.75)'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = BJ_HEX[c]; x.stroke();
    x.fillStyle = BJ_HEX[c]; x.beginPath(); x.arc(bx + 14, by - 5, 11, 0, TAU); x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#4A3321'; x.stroke();
    x.fillStyle = G.cfg.mood === 2 ? '#FFF2D8' : '#4A3321'; x.font = "800 17px 'Jalnan', sans-serif"; x.fillText('×' + cnt[c], bx + 32, by + 2); x.restore();
  });
  x.fillStyle = G.cfg.mood === 2 ? '#C9CCF2' : '#7a6450'; x.font = "400 12px 'Jalnan', sans-serif"; x.fillText('탑승 ' + G.boarded + ' / ' + G.totalPax + ' · 남은 차량 ' + G.vehicles.filter(v => v.state !== 'gone').length + ' · 실수 ' + G.misses, 30, 608);
  x.restore();
}
W.startV96_arrow = busjamStart;
W.stopV96_arrow = function(){ if (BJ.G) { BJ.G.active = false; if (BJ.G._raf) { try { cancelAnimationFrame(BJ.G._raf); } catch (e) {} BJ.G._raf = null; } } };
W.busjamState = function(){
  const G = BJ.G; if (!G) return null; const map = bjBlockMap(G.vehicles);
  return {
    active: !!G.active, stage: G.stage, over: G.over, won: G.won, score: G.score, misses: G.misses, boarded: G.boarded, totalPax: G.totalPax,
    mood: BJ_MOOD_NAME[G.cfg.mood], waitSlots: G.cfg.waitSlots, queue: G.queue.map(q => q.color),
    vehicles: G.vehicles.map((v, i) => ({ id: v.id, bus: v.bus, color: v.color, dir: v.dir, seats: v.seats, filled: v.filled, state: v.state, blocked: v.state === 'parked' ? bjIsBlocked(G.vehicles, i, map) : false, cx: Math.round(bjVehCenter(v).x), cy: Math.round(bjVehCenter(v).y), rect: bjVehRect(v) })),
    stop: G.stopV ? { id: G.stopV.id, state: G.stopV.state, color: G.stopV.color, filled: G.stopV.filled } : null, pending: G.pending.slice()
  };
};
V101.busjamTap = function(x, y){ bjTap(x, y); return W.busjamState(); };

/* ================================================================ 2) 『펫 테트리스』 TETRIS */
const TT = { G: null };
const TTW = 420, TTH = 600;
const TT_COLS = 10, TT_ROWS = 20, TT_CELL = 21, TT_BX = 122, TT_BY = 62;
const TT_SHAPES = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
};
const TT_KEYS = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
const TT_SPR = { I: 'block-blue', O: 'block-yellow', T: 'block-pink', S: 'block-green', Z: 'block-red', J: 'block-orange', L: 'block-green' };
const TT_HEX = { I: '#4f9fe8', O: '#f2c53d', T: '#f06aa8', S: '#58c97a', Z: '#e85555', J: '#f2973d', L: '#7fd65a' };
D.tetrisStage = function(n){
  n = clamp(Math.round(n || 1), 1, 30);
  const goal = 5 + Math.min(25, n * 2);
  const grav = Math.max(0.10, 0.74 - n * 0.018);
  return { n, goal, grav, seed: 18100 + n * 53 };
};
function ttBags(){ const bag = []; for (let i = 0; i < 7; i++) bag.push(TT_KEYS[i]); for (let i = 6; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = bag[i]; bag[i] = bag[j]; bag[j] = t; } return bag; }
function ttRotate(m, dir){ const n = m.length; const out = []; for (let r = 0; r < n; r++) out.push(new Array(n).fill(0)); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (dir > 0) out[c][n - 1 - r] = m[r][c]; else out[n - 1 - c][r] = m[r][c]; } return out; }
function ttCollide(G, m, x, y){
  for (let r = 0; r < m.length; r++) for (let c = 0; c < m.length; c++) { if (!m[r][c]) continue; const bc = x + c, br = y + r; if (bc < 0 || bc >= TT_COLS || br >= TT_ROWS) return true; if (br >= 0 && G.board[br][bc]) return true; }
  return false;
}
function ttGhostY(G){ if (!G.cur) return 0; let y = G.cur.y; while (!ttCollide(G, G.cur.m, G.cur.x, y + 1)) y++; return y; }
/* v10.4: 역할별 포인트 컬러 글라스 버튼 — 이동=스타라이트 네이비/스카이, 회전=앰버/골드, 소프트=민트, 하드드롭=코랄(가장 크게) */
const TT_BTN = {
  move:   { fill: 'rgba(28, 56, 118, 0.84)', stroke: 'rgba(143, 200, 255, 0.88)', ic: '#D6EBFF', glow: 'rgba(90,160,255,.45)' },
  rotate: { fill: 'rgba(94, 66, 16, 0.88)', stroke: 'rgba(255, 214, 94, 0.95)', ic: '#FFE39A', glow: 'rgba(255,200,60,.5)' },
  soft:   { fill: 'rgba(16, 76, 86, 0.86)', stroke: 'rgba(126, 240, 220, 0.92)', ic: '#B8FFF0', glow: 'rgba(80,220,200,.5)' },
  hard:   { fill: 'rgba(255, 104, 56, 0.95)', stroke: '#FFE2C8', ic: '#FFF7E6', glow: 'rgba(255,120,60,.7)' }
};
function ttButtons(){ const y = 496, w = 66, h = 86, gap = 4, cgap = 16, x0 = 14, hw = 100, hh = 96;
  const xL = x0, xR = xL + w + 2, xRot = xR + w + cgap, xSoft = xRot + w + gap, xHard = xSoft + w + gap;
  return [
    { act: 'left', label: '◀', x: xL, y, w, h, tone: 'move' }, { act: 'right', label: '▶', x: xR, y, w, h, tone: 'move' },
    { act: 'rotate', label: '⟳', x: xRot, y, w, h, tone: 'rotate' }, { act: 'soft', label: '▼', x: xSoft, y, w, h, tone: 'soft' },
    { act: 'hard', label: '⤓', x: xHard, y: y - 10, w: hw, h: hh, tone: 'hard' }
  ];
}
function ttPanel(x, px, py, w, h, r){
  /* v10.4: 밤하늘 심리스 — 반투명 네이비 글라스 + 1px 골드/민트 림라이트 + 소프트 글로우(저비용 레이어) */
  V96.rr(x, px, py, w, h, r); x.lineWidth = 7; x.strokeStyle = 'rgba(90,150,255,.10)'; x.stroke();
  V96.rr(x, px, py, w, h, r); x.fillStyle = 'rgba(16, 26, 62, 0.72)'; x.fill();
  V96.rr(x, px, py, w, h, r); x.lineWidth = 1; x.strokeStyle = 'rgba(160, 230, 220, 0.38)'; x.stroke();
}
function ttHoldRect(){ return { x: 12, y: 62, w: 100, h: 92 }; }

function tetrisStart(stage){
  const cfg = D.tetrisStage(stage);
  ['block-blue', 'block-yellow', 'block-pink', 'block-green', 'block-red', 'block-orange'].forEach(n => { try { V96.mgImg(n); } catch (e) {} });
  const root = V96.mkHud('tetrisHud', '펫 테트리스', '한 줄 가득 팡! 4줄 = TETRIS!', '');
  const cv = V96.mountCanvas(root, TTW, TTH);
  if (TT.G) { TT.G.active = false; if (TT.G._raf) { try { cancelAnimationFrame(TT.G._raf); } catch (e) {} } }
  const G = TT.G = {
    id: 'tetris', active: true, t: 0, stage, cfg, root, cv, W: TTW, H: TTH, over: false, won: false, score: 0, lines: 0, level: 1, combo: 0, bestCombo: 0,
    board: Array.from({ length: TT_ROWS }, () => new Array(TT_COLS).fill(0)),
    bag: [], next: [], cur: null, hold: null, canHold: true, gravT: 0, lockT: 0, softDown: false, clearing: null, flash: 0, parts: [], pops: [], res: null, pieces: 0, startT: 0,
    streaks: [], banner: null, shake: 0, petJump: 0, petSay: null
  };
  try { V96.mgImg('tile-cat'); } catch (e) {}
  G.bag = ttBags(); for (let i = 0; i < 5; i++) G.next.push(ttNext(G));
  G.cur = ttSpawn(G);
  /* v10.4: 우측 배지 — '0 / 7 줄' 과 아래 '점수 62 · Lv.1' 분리 표기(점수·목표 혼동 제거) */
  const sb = root.querySelector('.v96-scorebox');
  if (sb) sb.innerHTML = '<b class="tt-goal-line"><span id="ttGoalNum">0</span><i> / ' + cfg.goal + ' 줄</i></b><span class="v96-tag" id="ttScoreLine">점수 0 · Lv.1</span>';
  root.querySelector('.v96-subhead').innerHTML = '<div class="v96-hintbar"><b>◀▶ 이동 · ⟳ 회전 · ▼ 소프트 · ⤓ 드롭</b><span class="v96-combo-lbl">HOLD 탭 = 보관!</span></div>';
  root.querySelector('.v96-foot').innerHTML = '<span>한 줄 완성 = 팡! · 4줄 동시 완성 = TETRIS! · 바닥까지 쌓이면 아쉬워요</span>';
  RT_set('tetris', (x, y) => ttTapDown(G, x, y), null, (x, y) => { G.softDown = false; });
  V96.bindTap(cv, TTW, TTH, () => {});
  V96.fitCanvas(cv, TTW, TTH); setTimeout(() => V96.fitCanvas(cv, TTW, TTH), 60);
  V96.visibleHud && V96.visibleHud('tetrisHud');
  ttKey = (e) => {
    const g = TT.G; if (!g || !g.active || g.over) return;
    if (e.code === 'ArrowLeft') { ttMove(g, -1); e.preventDefault(); }
    else if (e.code === 'ArrowRight') { ttMove(g, 1); e.preventDefault(); }
    else if (e.code === 'ArrowDown') { g.softDown = true; e.preventDefault(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyZ' || e.code === 'KeyX') { ttRotateCur(g, e.code === 'KeyZ' ? -1 : 1); e.preventDefault(); }
    else if (e.code === 'Space') { ttHardDrop(g); e.preventDefault(); }
    else if (e.code === 'KeyC' || e.code === 'ShiftLeft') { ttHold(g); e.preventDefault(); }
  };
  ttKeyUp = (e) => { const g = TT.G; if (g && e.code === 'ArrowDown') g.softDown = false; };
  window.addEventListener('keydown', ttKey); window.addEventListener('keyup', ttKeyUp);
  V96.startLoop('tetris', G, (dt) => ttStep(dt));
}
let ttKey = null, ttKeyUp = null;
function ttNext(G){ if (!G.bag.length) G.bag = ttBags(); return G.bag.shift(); }
function ttSpawn(G){
  const key = G.next.shift(); G.next.push(ttNext(G));
  const m = TT_SHAPES[key].map(r => r.slice());
  const x = Math.floor((TT_COLS - m.length) / 2) + (key === 'I' ? 0 : 0); const y = key === 'I' ? -1 : 0;
  const cur = { key, m, x, y };
  G.canHold = true; G.lockT = 0; G.gravT = 0; G.pieces++;
  if (ttCollide(G, m, x, y)) { ttLose(G); return null; }
  return cur;
}
function ttMove(G, dx){ if (!G.cur || G.clearing) return false; if (!ttCollide(G, G.cur.m, G.cur.x + dx, G.cur.y)) { G.cur.x += dx; G.lockT = Math.min(G.lockT, 0.2); return true; } return false; }
function ttRotateCur(G, dir){ if (!G.cur || G.clearing) return false; const nm = ttRotate(G.cur.m, dir || 1); for (const k of [0, -1, 1, -2, 2]) { if (!ttCollide(G, nm, G.cur.x + k, G.cur.y)) { G.cur.m = nm; G.cur.x += k; G.lockT = Math.min(G.lockT, 0.2); try { V96.sfx('select'); } catch (e) {} return true; } } return false; }
function ttStepDown(G, soft){
  if (!G.cur || G.clearing) return;
  if (!ttCollide(G, G.cur.m, G.cur.x, G.cur.y + 1)) { G.cur.y++; G.lockT = 0; if (soft) G.score += 1; }
  else { G.lockT += soft ? 0.03 : 0.016; }
}
function ttHardDrop(G){ if (!G.cur || G.clearing) return; const gy = ttGhostY(G); const d = gy - G.cur.y; if (d > 0) G.score += d * 2; G.cur.y = gy; ttLock(G); }
function ttHold(G){
  if (!G.cur || !G.canHold || G.clearing) return;
  const cur = G.cur; const key = cur.key;
  if (G.hold == null) { G.hold = key; G.cur = ttSpawn(G); }
  else { const h = G.hold; G.hold = key; const m = TT_SHAPES[h].map(r => r.slice()); G.cur = { key: h, m, x: Math.floor((TT_COLS - m.length) / 2), y: h === 'I' ? -1 : 0 }; if (ttCollide(G, G.cur.m, G.cur.x, G.cur.y)) { ttLose(G); return; } }
  G.canHold = false; G.lockT = 0; G.gravT = 0; try { V96.sfx('flip'); } catch (e) {}
}
function ttLock(G){
  const c = G.cur; if (!c) return;
  for (let r = 0; r < c.m.length; r++) for (let cc = 0; cc < c.m.length; cc++) { if (!c.m[r][cc]) continue; const br = c.y + r, bc = c.x + cc; if (br < 0) { ttLose(G); return; } G.board[br][bc] = c.key; }
  G.cur = null;
  const rows = []; for (let r = 0; r < TT_ROWS; r++) { let full = true; for (let cc = 0; cc < TT_COLS; cc++) if (!G.board[r][cc]) { full = false; break; } if (full) rows.push(r); }
  if (rows.length) {
    G.clearing = { rows, t: 0.24 };
    /* v10.4: 줄 완성 쾌감 — 섬광 스트릭 + 별가루 + 미세 흔들림 + 4줄 TETRIS! 팝 배너 + 팡팡 펫 점프 */
    G.streaks = rows.map(r => ({ r, t: 0, dur: 0.34 }));
    G.shake = Math.min(0.34, 0.12 + rows.length * 0.07);
    G.petJump = 1; G.petSay = { text: rows.length >= 4 ? '신나요!!' : rows.length >= 2 ? '대박! 신나요!' : '신나요!', t: 0 };
    if (rows.length >= 4) G.banner = { text: 'TETRIS!', t: 0, dur: 1.1 };
    else if (rows.length >= 2) G.banner = { text: '×' + rows.length + ' COMBO!', t: 0, dur: 0.75 };
    for (const r of rows) for (let k = 0; k < 10; k++) G.parts.push({ x: TT_BX + Math.random() * TT_COLS * TT_CELL, y: TT_BY + (r + 0.5) * TT_CELL + rnd(-5, 5), vx: rnd(-90, 90), vy: rnd(-120, -10), life: rnd(0.35, 0.6), max: 0.6, r: rnd(2, 4.5), c: ['#FFE39A', '#FFF7E6', '#8FE8FF', '#FFC0E0'][k % 4] });
    for (let k = 0; k < 6; k++) G.parts.push({ x: 375 + rnd(-28, 28), y: 390 + rnd(-24, 10), vx: rnd(-70, 70), vy: rnd(-130, -50), life: rnd(0.5, 0.8), max: 0.8, r: rnd(3, 5.5), c: k % 2 ? '#FF7AA8' : '#FFE39A' });
    const add = [0, 100, 300, 500, 800][rows.length] * G.level;
    G.score += add; G.lines += rows.length; G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
    V96.sfx('action:lineClear', G.combo, Math.min(1.2,.55+rows.length*.16));
    const cx = TT_BX + TT_COLS * TT_CELL / 2, cy = TT_BY + (rows[0] + 0.5) * TT_CELL;
    try {
      /* v10.4: 텍스트 배너는 캔버스가 단독으로 그린다(FX 텍스트 중복 제거) — FX 는 별가루/링 폭발 담당 */
      if (rows.length >= 4) D.FX.boom({ x: cx, y: cy, intensity: 2.0, color: '#FFD75E', sound: false, spread: 1.4 });
      else D.FX.boom({ x: cx, y: cy, intensity: 0.9 + rows.length * 0.2, color: '#7fe0ff', sound: false, shake: rows.length > 1 });
    } catch (e) {}
    G.pops.push({ x: cx, y: cy - 18, text: '+' + add, t: 0, dur: 0.8, c: '#FFF7A0', size: 22 });
    for (let k = 0; k < 14 * rows.length; k++) G.parts.push({ x: cx + rnd(-90, 90), y: cy + rnd(-8, 8), vx: rnd(-140, 140), vy: rnd(-200, -20), life: rnd(0.4, 0.7), max: 0.7, r: rnd(2, 5), c: ['#FFD75E', '#FF7AB8', '#7FE0FF', '#9CF08A'][k % 4] });
  } else { G.combo = 0; try { V96.sfx('action:pieceLock'); } catch (e) {} G._spawnAfter = true; }
}
function ttAfterClear(G){
  const rows = G.clearing.rows; G.clearing = null;
  for (const r of rows.slice().sort((a, b) => b - a)) { G.board.splice(r, 1); G.board.unshift(new Array(TT_COLS).fill(0)); }
  if (G.lines >= G.cfg.goal) {
    G.score += Math.round(G.cfg.goal) * 30 + Math.max(0, Math.round(180 - G.t)) * 2;
    V96.end('tetris', G, { win: true, stage: G.stage, stars: G.t <= G.cfg.goal * 9 ? 3 : G.t <= G.cfg.goal * 15 ? 2 : 1, coins: 34 + G.stage * 7 + Math.round(G.score / 30), xp: 18 + G.stage * 3, score: G.score, maxCombo: G.bestCombo });
    return;
  }
  G.cur = ttSpawn(G);
}
function ttLose(G){ if (G.over) return; V96.end('tetris', G, { win: false, stage: G.stage, stars: 0, coins: 10 + G.stage * 2, xp: 8 + G.stage, score: G.score, maxCombo: G.bestCombo }); }
function ttTapDown(G, x, y){
  if (!G || !G.active || G.over) return;
  const hr = ttHoldRect(); if (inRect(x, y, hr.x, hr.y, hr.w, hr.h)) { ttHold(G); return; }
  for (const b of ttButtons()) {
    if (!inRect(x, y, b.x, b.y, b.w, b.h)) continue;
    if (b.act === 'left') ttMove(G, -1);
    else if (b.act === 'right') ttMove(G, 1);
    else if (b.act === 'rotate') ttRotateCur(G, 1);
    else if (b.act === 'soft') { G.softDown = true; ttStepDown(G, true); }
    else if (b.act === 'hard') ttHardDrop(G);
    try { V96.haptic && V96.haptic(6); } catch (e) {}
    return;
  }
}
function ttAct(act){
  const G = TT.G; if (!G || !G.active || G.over) return null;
  if (act === 'left') ttMove(G, -1); else if (act === 'right') ttMove(G, 1); else if (act === 'rotate') ttRotateCur(G, 1); else if (act === 'soft') ttStepDown(G, true); else if (act === 'hard') ttHardDrop(G); else if (act === 'hold') ttHold(G);
  return W.tetrisState();
}
function ttStep(dt){
  const G = TT.G; if (!G || !G.active) return;
  if (!G.over) {
    if (G.clearing) {
      G.clearing.t -= dt;
      if (G.clearing.t <= 0) ttAfterClear(G);
    } else if (G.cur) {
      const grav = G.softDown ? 0.045 : G.cfg.grav;
      G.gravT += dt;
      if (G.gravT >= grav) { G.gravT = 0; if (!ttCollide(G, G.cur.m, G.cur.x, G.cur.y + 1)) { G.cur.y++; G.lockT = 0; if (G.softDown) G.score += 1; } else G.lockT += grav; }
      if (ttCollide(G, G.cur.m, G.cur.x, G.cur.y + 1)) { G.lockT += dt; if (G.lockT >= 0.34) ttLock(G); } else G.lockT = 0;
    } else if (G._spawnAfter) { G._spawnAfter = false; G.cur = ttSpawn(G); }
  }
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 360 * dt; }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const q of G.pops) q.t += dt;
  G.pops = G.pops.filter(q => q.t < q.dur);
  if (G.streaks) { for (const s of G.streaks) s.t += dt; G.streaks = G.streaks.filter(s => s.t < s.dur); }
  if (G.banner) { G.banner.t += dt; if (G.banner.t >= G.banner.dur) G.banner = null; }
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 1.8);
  if (G.petJump > 0) G.petJump = Math.max(0, G.petJump - dt * 2.6);
  if (G.petSay) { G.petSay.t += dt; if (G.petSay.t > 1.1) G.petSay = null; }
  ttDraw();
  const gn = G.root.querySelector('#ttGoalNum'); if (gn && gn.textContent !== String(G.lines)) gn.textContent = G.lines;
  const tag = G.root.querySelector('#ttScoreLine') || G.root.querySelector('.v96-tag'); const tt = '점수 ' + G.score + ' · Lv.' + G.level; if (tag && tag.textContent !== tt) tag.textContent = tt;
  const cl = G.root.querySelector('.v96-combo-lbl'); const ct = G.combo >= 2 ? '콤보 ×' + G.combo + '!' : 'HOLD 탭 = 보관!'; if (cl && cl.textContent !== ct) cl.textContent = ct;
}
function ttDrawBlock(x, key, cx, cy, size, alpha){
  if(V96.gemCell(x,{I:'blue',O:'yellow',T:'pink',S:'green',Z:'red',J:'orange',L:'cyan'}[key],cx,cy,size,size,alpha))return;
  const im = V96.mgImg(TT_SPR[key] || 'block-blue'); const s = size;
  if (alpha != null) x.globalAlpha = alpha;
  if (im && im.complete && im.naturalWidth) x.drawImage(im, cx - s / 2, cy - s / 2, s, s);
  else { V96.rr(x, cx - s / 2, cy - s / 2, s, s, s * 0.22); x.fillStyle = TT_HEX[key] || '#4f9fe8'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.7)'; x.stroke(); }
  if (alpha != null) x.globalAlpha = 1;
}
function ttDrawPieceMini(x, key, cx, cy, cell){
  const m = TT_SHAPES[key]; const n = m.length;
  let minR = 9, maxR = -1, minC = 9, maxC = -1; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) { minR = Math.min(minR, r); maxR = Math.max(maxR, r); minC = Math.min(minC, c); maxC = Math.max(maxC, c); }
  const w = (maxC - minC + 1) * cell, h = (maxR - minR + 1) * cell; const ox = cx - w / 2, oy = cy - h / 2;
  for (let r = minR; r <= maxR; r++) for (let c = minC; c <= maxC; c++) if (m[r][c]) ttDrawBlock(x, key, ox + (c - minC + 0.5) * cell, oy + (r - minR + 0.5) * cell, cell);
}
function ttDraw(){
  const G = TT.G; if (!G) return; const x = V96.ctxOf(G.cv, G.W, G.H); x.clearRect(0, 0, G.W, G.H); /* v10.2: 투명 캔버스 — 매 프레임 지움 */ const t = G.t;
  /* v10.2: 밤하늘 배경은 .v96-screen 풀블리드 CSS(tetris-bg) — 캔버스는 별·보드·블록만 그림 */
  /* 별 반짝 배경 */
  x.save(); for (let i = 0; i < 26; i++) { x.globalAlpha = 0.2 + 0.3 * Math.abs(Math.sin(t * 1.2 + i)); x.fillStyle = '#cfe4ff'; x.beginPath(); x.arc((i * 89) % G.W, (i * 47 + 40) % 480, 1.2 + (i % 2), 0, TAU); x.fill(); } x.restore();
  x.save();
  const shk = G.shake || 0; if (shk > 0.01) x.translate(Math.sin(t * 72) * 4 * shk, Math.cos(t * 61) * 2.6 * shk);
  /* v10.4: 보드 프레임 — 밤하늘 심리스: 반투명 네이비 글라스 + 1px 스카이/골드 림라이트 + 부드러운 이너 글로우 */
  const bx = TT_BX - 8, by = TT_BY - 8, bw = TT_COLS * TT_CELL + 16, bh = TT_ROWS * TT_CELL + 16;
  V96.rr(x, bx, by, bw, bh, 20); x.lineWidth = 10; x.strokeStyle = 'rgba(90,160,255,.10)'; x.stroke();
  V96.rr(x, bx, by, bw, bh, 20); x.fillStyle = 'rgba(8,12,38,.74)'; x.fill();
  V96.rr(x, bx, by, bw, bh, 20); x.lineWidth = 1.2; x.strokeStyle = 'rgba(206,230,255,.62)'; x.stroke();
  V96.rr(x, bx + 4, by + 4, bw - 8, bh - 8, 16); x.lineWidth = 1; x.strokeStyle = 'rgba(255, 224, 130, .38)'; x.stroke();
  V96.rr(x, TT_BX, TT_BY, TT_COLS * TT_CELL, TT_ROWS * TT_CELL, 9); x.fillStyle = 'rgba(6,10,32,.42)'; x.fill();
  /* 격자 — 은은하게 정돈(5칸마다 살짝 진하게) */
  x.save();
  for (let c = 1; c < TT_COLS; c++) { x.strokeStyle = c === 5 ? 'rgba(170,200,255,.18)' : 'rgba(160,190,255,.09)'; x.lineWidth = 1; x.beginPath(); x.moveTo(TT_BX + c * TT_CELL, TT_BY); x.lineTo(TT_BX + c * TT_CELL, TT_BY + TT_ROWS * TT_CELL); x.stroke(); }
  for (let r = 1; r < TT_ROWS; r++) { x.strokeStyle = r % 5 === 0 ? 'rgba(170,200,255,.18)' : 'rgba(160,190,255,.09)'; x.lineWidth = 1; x.beginPath(); x.moveTo(TT_BX, TT_BY + r * TT_CELL); x.lineTo(TT_BX + TT_COLS * TT_CELL, TT_BY + r * TT_CELL); x.stroke(); }
  x.restore();
  /* 고정 블록 */
  for (let r = 0; r < TT_ROWS; r++) for (let c = 0; c < TT_COLS; c++) { const k = G.board[r][c]; if (!k) continue; const clearing = G.clearing && G.clearing.rows.indexOf(r) >= 0; const cx = TT_BX + c * TT_CELL + TT_CELL / 2, cy = TT_BY + r * TT_CELL + TT_CELL / 2; ttDrawBlock(x, k, cx, cy, TT_CELL - 1.5); if (clearing) { const u = clamp(1 - G.clearing.t / 0.24, 0, 1); x.save(); x.globalAlpha = 0.8 * (1 - u); x.fillStyle = '#FFFFFF'; V96.rr(x, TT_BX + c * TT_CELL + 1, cy - (TT_CELL - 2) / 2, TT_CELL - 2, TT_CELL - 2, 6); x.fill(); x.restore(); } }
  /* v10.4: 줄 클리어 횡방향 빛나는 섬광 스트릭 */
  for (const s of (G.streaks || [])) {
    const u = clamp(s.t / s.dur, 0, 1), y = TT_BY + (s.r + 0.5) * TT_CELL, w = TT_COLS * TT_CELL * (0.3 + 0.7 * Math.min(1, u * 2.4)), cx0 = TT_BX + TT_COLS * TT_CELL / 2;
    x.save(); x.globalAlpha = (1 - u) * 0.95; x.globalCompositeOperation = 'lighter';
    const lg = x.createLinearGradient(cx0 - w / 2, 0, cx0 + w / 2, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.22, 'rgba(255,227,154,.9)'); lg.addColorStop(0.5, 'rgba(255,255,255,1)'); lg.addColorStop(0.78, 'rgba(255,227,154,.9)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = lg; x.fillRect(cx0 - w / 2, y - 3 - (1 - u) * 8, w, 6 + (1 - u) * 16);
    x.shadowColor = '#FFF3C0'; x.shadowBlur = 18; x.fillStyle = 'rgba(255,255,255,' + (0.85 * (1 - u)).toFixed(2) + ')'; x.fillRect(cx0 - w / 2, y - 1.2, w, 2.4); x.restore();
  }
  /* 고스트 + 현재 블록 — 고스트를 한눈에 띄게(밝기↑ + 골드 외곽선) */
  const cur = G.cur;
  if (cur) {
    const gy = ttGhostY(G);
    for (let r = 0; r < cur.m.length; r++) for (let c = 0; c < cur.m.length; c++) { if (!cur.m[r][c]) continue; const br = gy + r, bc = cur.x + c; if (br < 0) continue; const gx = TT_BX + bc * TT_CELL + TT_CELL / 2, gyy = TT_BY + br * TT_CELL + TT_CELL / 2; ttDrawBlock(x, cur.key, gx, gyy, TT_CELL - 2, 0.36); x.save(); x.globalAlpha = 0.85; V96.rr(x, gx - (TT_CELL - 2) / 2, gyy - (TT_CELL - 2) / 2, TT_CELL - 2, TT_CELL - 2, 4); x.lineWidth = 1.4; x.strokeStyle = 'rgba(255, 227, 154, 0.9)'; x.stroke(); x.restore(); }
    const bob = (G.lockT > 0.2) ? Math.sin(t * 40) * 1.2 : 0;
    for (let r = 0; r < cur.m.length; r++) for (let c = 0; c < cur.m.length; c++) { if (!cur.m[r][c]) continue; const br = cur.y + r, bc = cur.x + c; if (br < 0) continue; const cx = TT_BX + bc * TT_CELL + TT_CELL / 2, cy = TT_BY + br * TT_CELL + TT_CELL / 2 + bob; ttDrawBlock(x, cur.key, cx, cy, TT_CELL - 1.5); }
  }
  /* 좌측 패널: HOLD */
  const hr = ttHoldRect(); ttPanel(x, hr.x, hr.y, hr.w, hr.h, 16);
  x.fillStyle = '#FFE39A'; x.font = "700 12px 'Jalnan', sans-serif"; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText('HOLD', hr.x + 11, hr.y + 20);
  if (G.hold) ttDrawPieceMini(x, G.hold, hr.x + hr.w / 2, hr.y + hr.h / 2 + 6, 18);
  else { x.fillStyle = '#9FB3E6'; x.font = "400 11px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('비어 있음', hr.x + hr.w / 2, hr.y + hr.h / 2 + 5); }
  /* 좌측: SCORE / LINES */
  ttPanel(x, 12, 170, 100, 150, 16);
  x.fillStyle = '#FFE39A'; x.font = "700 11px 'Jalnan', sans-serif"; x.textAlign = 'left'; x.fillText('SCORE', 23, 194);
  x.fillStyle = '#FFF7E6'; x.font = "800 22px 'Jalnan', sans-serif"; x.fillText(String(G.score), 23, 221);
  x.fillStyle = '#FFE39A'; x.font = "700 11px 'Jalnan', sans-serif"; x.fillText('LINES', 23, 252);
  x.fillStyle = '#FFF7E6'; x.font = "800 22px 'Jalnan', sans-serif"; x.fillText(G.lines + ' / ' + G.cfg.goal, 23, 278);
  V96.rr(x, 22, 290, 80, 12, 6); x.fillStyle = 'rgba(255,255,255,.14)'; x.fill();
  V96.rr(x, 22, 290, Math.max(6, 80 * clamp(G.lines / G.cfg.goal, 0, 1)), 12, 6); x.fillStyle = '#FFD75E'; x.fill();
  /* 우측: NEXT — 첫 조각 하이라이트 */
  ttPanel(x, 340, 62, 70, 262, 16);
  x.fillStyle = '#FFE39A'; x.font = "700 12px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('NEXT', 375, 82);
  V96.rr(x, 349, 90, 52, 42, 10); x.fillStyle = 'rgba(255, 224, 130, .14)'; x.fill(); x.lineWidth = 1; x.strokeStyle = 'rgba(255, 224, 130, .55)'; x.stroke();
  for (let i = 0; i < Math.min(5, G.next.length); i++) {
    if (i > 0) { x.save(); x.globalAlpha = 0.9; ttDrawPieceMini(x, G.next[i], 375, 138 + i * 44, 11); x.restore(); }
    else ttDrawPieceMini(x, G.next[i], 375, 111, 15);
  }
  /* v10.4: 팡팡 펫 마스코트 (tile-cat 실스프라이트) — NEXT 아래 빈 공간, 줄 지울 때 통통 점프 + '신나요!' */
  {
    const jump = Math.sin(clamp(G.petJump || 0, 0, 1) * Math.PI) * 16, bob = Math.sin(t * 2.4) * 2.5;
    x.save(); x.globalAlpha = 0.28; x.fillStyle = '#050818'; x.beginPath(); x.ellipse(375, 431, 25 - jump * 0.5, 5.5, 0, 0, TAU); x.fill(); x.restore();
    x.save(); V96.mgDraw(x, 'tile-cat', 375, 401 + bob - jump, 72, 60, 1); x.restore();
    if (G.petSay) {
      const a = clamp((1.1 - G.petSay.t) / 0.22, 0, 1);
      x.save(); x.globalAlpha = a; x.font = "700 10px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      const tw = x.measureText(G.petSay.text).width + 16, by2 = 358;
      x.beginPath(); x.moveTo(370, by2 + 9); x.lineTo(375, by2 + 15); x.lineTo(380, by2 + 9); x.closePath(); x.fillStyle = '#FFF7E6'; x.fill(); x.lineWidth = 1; x.strokeStyle = '#4A3321'; x.stroke();
      V96.rr(x, 375 - tw / 2, by2 - 10, tw, 20, 10); x.fillStyle = '#FFF7E6'; x.fill(); x.lineWidth = 1; x.strokeStyle = '#4A3321'; x.stroke();
      x.fillStyle = '#4A3321'; x.fillText(G.petSay.text, 375, by2 + 0.5); x.restore();
    }
  }
  /* 하단 버튼 — [◀][▶] 클러스터 | [⟳][▼][⤓] 클러스터, 1px 림라이트 글라스 */
  for (const b of ttButtons()) {
    const pressed = (b.act === 'soft' && G.softDown) || (b.act === 'hard' && G.lockT > 0.2);
    const T = TT_BTN[b.tone], yy = b.y + (pressed ? 3 : 0);
    V96.rr(x, b.x, yy, b.w, b.h, 18); x.lineWidth = b.tone === 'hard' ? 7 : 5; x.strokeStyle = T.fill; x.globalAlpha = 0.28; x.stroke(); x.globalAlpha = 1;
    V96.rr(x, b.x, yy, b.w, b.h, 18); x.fillStyle = T.fill; x.fill();
    V96.rr(x, b.x, yy, b.w, b.h, 18); x.lineWidth = 1.1; x.strokeStyle = T.stroke; x.stroke();
    V96.rr(x, b.x + 7, yy + 6, b.w - 14, 12, 6); x.fillStyle = 'rgba(255,255,255,.14)'; x.fill();
    x.fillStyle = T.ic; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "800 " + (b.tone === 'hard' ? 34 : 27) + "px 'Jalnan', sans-serif";
    x.fillText(b.label, b.x + b.w / 2, yy + b.h * (b.tone === 'hard' ? 0.45 : 0.54));
    if (b.tone === 'hard') { x.font = "700 9px 'Jalnan', sans-serif"; x.fillStyle = '#FFF7E6'; x.fillText('드롭!', b.x + b.w / 2, yy + b.h - 12); }
    x.textBaseline = 'alphabetic';
  }
  /* v10.4: 줄 클리어 팝 배너 (4줄 = TETRIS!) */
  if (G.banner) {
    const bn = G.banner, bu = clamp(bn.t / bn.dur, 0, 1);
    const bsc = bu < 0.16 ? 0.6 + (bu / 0.16) * 0.55 : 1.15 - Math.min(0.15, (bu - 0.16) * 0.5);
    const ba = bu > 0.78 ? clamp((1 - bu) / 0.22, 0, 1) : 1, big = bn.text === 'TETRIS!';
    x.save(); x.globalAlpha = ba; x.translate(TT_BX + TT_COLS * TT_CELL / 2, TT_BY + TT_ROWS * TT_CELL * 0.42); x.scale(bsc, bsc); x.rotate(-0.04);
    x.font = "800 " + (big ? 40 : 26) + "px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.save(); x.shadowColor = big ? '#FFC83D' : '#8FE8FF'; x.shadowBlur = 20; x.lineWidth = big ? 8 : 6; x.strokeStyle = '#141A3A'; x.strokeText(bn.text, 0, 0); x.restore();
    x.fillStyle = big ? '#FFE39A' : '#D6F4FF'; x.fillText(bn.text, 0, 0);
    if (big) { x.fillStyle = '#FFF7E6'; for (const [sx2, sy2, sr] of [[-84, -18, 7], [86, 14, 6], [-72, 20, 4.5], [76, -20, 5]]) { x.save(); x.translate(sx2, sy2); x.rotate(t * 2 + sx2); x.beginPath(); for (let k = 0; k < 8; k++) { const rr = k % 2 ? sr * 0.36 : sr, ang = k * Math.PI / 4; x.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } x.closePath(); x.fill(); x.restore(); } }
    x.restore();
  }
  x.restore();
  /* 파티클 · 팝 */
  for (const p of G.parts) { x.save(); x.globalAlpha = clamp(p.life / p.max, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); x.restore(); }
  for (const q of G.pops) { const u = q.t / q.dur; x.save(); x.globalAlpha = clamp(1 - u * u, 0, 1); x.font = "800 " + (q.size || 20) + "px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = 'rgba(20,16,50,.92)'; x.strokeText(q.text, q.x, q.y - u * 30); x.fillStyle = q.c; x.fillText(q.text, q.x, q.y - u * 30); x.restore(); }
}

W.startV96_tetris = tetrisStart;
W.stopV96_tetris = function(){
  if (TT.G) { TT.G.active = false; if (TT.G._raf) { try { cancelAnimationFrame(TT.G._raf); } catch (e) {} TT.G._raf = null; } }
  try { if (ttKey) window.removeEventListener('keydown', ttKey); if (ttKeyUp) window.removeEventListener('keyup', ttKeyUp); } catch (e) {}
};
W.tetrisState = function(){
  const G = TT.G; if (!G) return null;
  return { active: !!G.active, stage: G.stage, over: G.over, won: G.won, score: G.score, lines: G.lines, goal: G.cfg.goal, combo: G.combo, bestCombo: G.bestCombo, hold: G.hold, next: G.next.slice(), bagLeft: G.bag.length,
    cur: G.cur ? { key: G.cur.key, x: G.cur.x, y: G.cur.y, cells: (function(){ const o = []; for (let r = 0; r < G.cur.m.length; r++) for (let c = 0; c < G.cur.m.length; c++) if (G.cur.m[r][c]) o.push([G.cur.x + c, G.cur.y + r]); return o; })() } : null,
    ghostY: G.cur ? ttGhostY(G) : null, board: G.board.map(r => r.map(v => v ? 1 : 0)), clearing: !!G.clearing, buttons: ttButtons(), holdRect: ttHoldRect(), streaks: (G.streaks || []).length, banner: G.banner ? G.banner.text : null, petJump: +((G.petJump || 0)).toFixed(2), petSay: G.petSay ? G.petSay.text : null, shake: +((G.shake || 0)).toFixed(2) };
};
V101.tetrisAct = ttAct;
V101.tetrisTap = function(x, y){ if (TT.G) ttTapDown(TT.G, x, y); return W.tetrisState(); };

/* ================================================================ 3) 정리: 종료/상태 훅 보강 */
try {
  const _quit = W.arcadeQuit;
  W.arcadeQuit = function(){
    try { W.stopV96_tetris && W.stopV96_tetris(); } catch (e) {}
    try { W.stopV96_arrow && W.stopV96_arrow(); } catch (e) {}
    return _quit ? _quit.apply(this, arguments) : true;
  };
  const _state = W.arcadeState;
  W.arcadeState = function(){ const s = _state ? _state.apply(this, arguments) : {}; try { s.busjam = W.busjamState ? W.busjamState() : null; s.tetris = W.tetrisState ? W.tetrisState() : null; } catch (e) {} return s; };
  const _hud = W.arcadeHud;
  W.arcadeHud = function(){ const h = _hud ? _hud.apply(this, arguments) : {}; try { if (W.arcade.active === 'arrow' && W.busjamState) h.arrow = W.busjamState(); if (W.arcade.active === 'tetris' && W.tetrisState) h.tetris = W.tetrisState(); } catch (e) {} return h; };
} catch (e) {}
Object.assign(V96.api, {
  busjamState(){ return W.busjamState ? W.busjamState() : null; },
  tetrisState(){ return W.tetrisState ? W.tetrisState() : null; },
  tetrisAct(a){ return V101.tetrisAct ? V101.tetrisAct(a) : null; },
  /* v10.4: 검증용 — 4줄 동시 클리어 직전 보드 세팅 (테스트 전용) */
  tetrisTestClear(n){ const G = TT.G; if (!G) return null; const rows = Math.max(1, Math.min(4, n || 4)); for (let r = TT_ROWS - rows; r < TT_ROWS; r++) for (let c = 0; c < TT_COLS; c++) if (c !== 8) G.board[r][c] = 'O'; G.cur = { key: 'I', m: [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]], x: 7, y: TT_ROWS - rows }; G.clearing = null; G._spawnAfter = false; return true; }
});

})(window.CPL);

;

/* ─── [4/6] petland-v101.js ─── */
/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.1 — petland-v101.js
   ① 동화풍 단일 UI 배선 보조 (월드맵 핀 · 오락실 로드맵 · 결과 카드 아이템 PNG)
   ② 전면 스테이지 로드맵 (S자 길 · 점프하는 펫 · 10/30/50 보물상자)
   ③ ← 나가기 → 오락실 허브 라우팅 통일 · 블럭 블라스트 문구 정리
   ④ 서바이벌: 조합표 접기 · 무기 아이콘↔3D 투사체 매칭 · 황금 코인/보석
   ⑤ 레이디얼 스킬 선택기 · NPC 말풍선 초상화 칩 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const AUI = UI && UI.arcade;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const Q = '?v=55';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const V101 = D.V101 = D.V101 || {};
V101.VERSION = '10.8.0';
try { D.VERSION = '10.8.0'; } catch (e) {}

/* ================================================================ 1) ← 나가기 → 오락실 허브 라우팅 통일 */
/* One pause menu for the five hub games. Preserve the aquarium's settlement handler. */
(function arcadeMenu(){
  const tips = {
    match3:'두 간식의 위치를 바꿔 목표를 채우세요. 특수 간식끼리 바꾸면 함께 터져요.',
    tileking:'트레이에 같은 타일 3개를 나란히 모으세요. 올리기로 최대 5개를 잠시 보관할 수 있어요.',
    rush:'좌우로 움직여 파란 게이트를 통과하세요. 보스의 돌진 예고가 보이면 보스 앞에 화력을 모으세요.',
    survival:'드래그로 이동하고 공격은 자동으로 맡기세요. 바닥의 젬을 모으면 새 능력을 고를 수 있어요.',
    aqua:'작은 물고기를 먹고 성장하세요. 초록 이름=먹이 · 빨강 이름=천적! 나가면 지금까지의 기록을 정산해요.'
  };
  const menu = document.createElement('dialog');
  menu.id = 'arcadePause';
  menu.setAttribute('aria-labelledby','pauseTitle');
  menu.innerHTML = '<small></small><h2 id="pauseTitle">잠시 쉬는 중</h2><p></p>' +
    '<button type="button" autofocus>계속하기</button><button type="button" class="leave">오락실로 나가기</button>';
  document.body.appendChild(menu);
  const selector = '#arcadeQuitBtn,#rushExit,#svExit,#m3Exit,#aquaHud [data-v96-exit],#tileHud [data-v96-exit]';
  const play = $('#arcadePlay');
  let pending = null;
  function promptExit(button){
    const ar = W.arcade, id = ar.active;
    if (!tips[id] || !play.classList.contains('show') || menu.open || ar.lastResult || $('#arcadeResult.show')) return;
    if (id === 'aqua' && $('#aquaRoomModal.open')) return; /* v103: 자동 공용 방(.on)은 일시정지·정산을 막지 않는다 */
    if (id === 'survival' && ar.sv.paused) return;
    if (id === 'match3' && ar.m3.busy) {
      if (!ar.m3.over) pending = button;
      return;
    }
    pending = null;
    ar.paused = true;
    menu.querySelector('small').textContent = D.ARCADE_GAMES[id].ko;
    menu.querySelector('p').textContent = tips[id];
    { const lvb = menu.querySelector('.leave'); lvb.textContent = id === 'aqua' ? '정산하고 나가기' : '이번 판 종료하기'; lvb.setAttribute('data-aqua', id === 'aqua' ? '1' : '0'); }
    menu.showModal();
  }
  function resume(){
    pending = null;
    if (!menu.open) return;
    W.arcade.paused = false;
    menu.close();
  }
  AUI.resumeArcade = resume;
  AUI.checkPendingPause = () => {
    if (pending) promptExit(pending);
  };
  menu.querySelector('button').onclick = resume;
  menu.oncancel = e => { e.preventDefault(); resume(); };
  menu.querySelector('.leave').onclick = () => {
    const aqua = W.arcade.active === 'aqua';
    resume();
    if (aqua) {
      const button = $('#aquaHud [data-v96-exit]');
      settling = true;
      try { button.click(); } finally { settling = false; }
    } else AUI.exitGameToHub();
  };
  let settling = false;
  const route = e => {
    const button = e.target.closest?.(selector + ',#pdExit,#suikaExit,#moleExit');
    if (!button || settling) return;
    const id = W.arcade.active;
    if (id === 'aqua' && $('#aquaRoomModal.open')) return; /* v103: 자동 공용 방(.on)은 일시정지·정산을 막지 않는다 */
    e.stopImmediatePropagation();
    if (e.type !== 'click') return;
    e.preventDefault();
    if (tips[id]) promptExit(button);
    else AUI.exitGameToHub();
  };
  document.addEventListener('pointerdown', route, true);
  document.addEventListener('click', route, true);
  document.addEventListener('keydown', e => {
    if (e.code !== 'Escape' || !play.classList.contains('show') || !tips[W.arcade.active]) return;
    if (!menu.open && ($('#arcadeResult.show') || $('#aquaRoomModal[aria-hidden="false"]') || $('#aquaRoomModal.open'))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) menu.open ? resume() : promptExit(play);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) promptExit(play);
  });
})();

/* ================================================================ 2) 월드맵 핀 (동화풍 pin-parchment / pin-gold / pin-flag) */
try {
  const _openWM = AUI.openWorldMap;
  AUI.openWorldMap = function(){
    const r = _openWM.apply(this, arguments);
    try {
      const pins = $('#worldMapPins'); if (!pins) return r;
      pins.classList.add('v101-wm');
      pins.querySelectorAll('.wm-pin').forEach(b => {
        const id = b.getAttribute('data-wm-go');
        const flag = ['dungeon', 'citadel', 'ruins', 'lake'].indexOf(id) >= 0;
        const gold = ['plaza', 'arcade', 'cafe', 'arena'].indexOf(id) >= 0;
        b.classList.add(flag ? 'v101-pin-flag' : gold ? 'v101-pin-gold' : 'v101-pin-parch');
      });
    } catch (e) {}
    return r;
  };
} catch (e) {}

/* ================================================================ 3) 오락실 허브: 로드맵 버튼 주입 + 결과 카드 장식 */
try {
  const V98 = D.V98;
  if (V98 && typeof V98.rowHtml === 'function') {
    const _row = V98.rowHtml;
    V98.rowHtml = function(gid){
      let h = _row.apply(this, arguments);
      try {
        if (h && h.indexOf('data-v101-roadmap') < 0) {
          h = h.replace('<button type="button" class="arc-toggle-stages v98-more"', '<button type="button" class="v101-rm-btn" data-v101-roadmap="' + gid + '">' + UI.icon('map') + '<span>미니게임 단계</span></button><button type="button" class="arc-toggle-stages v98-more"');
        }
      } catch (e) {}
      return h;
    };
  }
} catch (e) {}
try {
  const _showResult = AUI.showResult;
  AUI.showResult = function(res, gameId){
    const r = _showResult.apply(this, arguments);
    try {
      const el = $('#arcadeResult'); if (!el) return r;
      const gid = (res && res.gameId) || gameId;
      el.querySelectorAll('.saga-map').forEach(n => { try { n.remove(); } catch (e) {} });
      const chipIco = (sel, src) => { el.querySelectorAll(sel).forEach(ch => { if (ch.querySelector('img.v101-chip-ico')) return; ch.insertAdjacentHTML('afterbegin', '<img class="v101-chip-ico" src="' + src + Q + '" alt="" draggable="false">'); }); };
      chipIco('.res-chips .chip.coin', 'assets/icons/chibi/128/coin.png');
      chipIco('.res-chips .chip.candy', 'assets/icons/chibi/128/evo_candy.png');
      el.querySelectorAll('.res-grants .grant-chip, .res-chips .chip').forEach(ch => {
        if (ch.querySelector('img.v101-chip-ico')) return; const t = ch.textContent || '';
        let src = null; if (/진화 사탕|사탕/.test(t)) src = 'assets/icons/chibi/128/evo_candy.png'; else if (/티켓/.test(t)) src = 'assets/icons/chibi/128/arcade_ticket.png'; else if (/코인/.test(t)) src = 'assets/icons/chibi/128/coin.png'; else if (/보석/.test(t)) src = 'assets/icons/chibi/128/gem.png';
        if (src) ch.insertAdjacentHTML('afterbegin', '<img class="v101-chip-ico" src="' + src + Q + '" alt="" draggable="false">');
      });
      const card = el.querySelector('.res-card'); if (card) card.classList.add('v101-res');
      const btns = el.querySelector('.res-btns');
      if (btns && gid !== 'aqua' && !btns.querySelector('[data-v101-res-roadmap]')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'v9-btn v101-res-rm'; b.setAttribute('data-v101-res-roadmap', gid); b.innerHTML = '미니게임 단계'; /* v85: 선 SVG 제거 — 결과 버튼 ::before 3D 지도 아이콘 */
        const hub = btns.querySelector('[data-res-hub]'); if (hub) btns.insertBefore(b, hub); else btns.appendChild(b);
      }
    } catch (e) {}
    return r;
  };
} catch (e) {}

/* ================================================================ 4) S자 동화풍 스테이지 로드맵 (v117 재설계 · 전체 화면)
   #58251: ?v=114 티저 축소에 그친 보완 — Candy Crush · Royal Match 문법으로
   ① 게임 테마 1:1 일러스트 챕터 배경(6챕터, 배경 세로 크롭 이동) ② 매끄러운 S자 곡선 점선 길(Catmull-Rom)
   ③ 원형 스테이지 노드(완료 = 황금 링 + 별 3개 / 현재 = 펄스 링 + 글로우 / 잠김 = 자물쇠) ④ 길 밖 여백 소품(노드·숫자 겹침 0)
   좌표계: viewBox 0 0 360 VH, 6챕터 × 5단계 = 30단계. 순수 기하 함수(V101.rm)는 Node 테스트에서 겹침 0 을 검증한다. */
let RM_GID = null;
const RMV = D.V117RM = D.V117RM || {};
RMV.GEO = { W: 360, PADX: 8, BW: 344, TOP: 86, DY: 38, CHGAP: 92, AMP: 112, CX: 180, R: 18, RCUR: 21, BTOP: 78, BBOT: 38, PROP: 46, NPCH: 5, NCH: 6, LABEL_FS: 11, RANGE_FS: 9.5 };
RMV.CHEST_ICON = { 10: 'forest_chest.webp', 30: 'grand_trophy.webp', 50: 'puzzle_crown.webp' };
RMV.theme = function(gid){
  const T = (D.V98 && D.V98.THEMES && D.V98.THEMES[gid]) || null;
  if (T) return T;
  return { ko: (D.ARCADE_GAMES[gid] ? D.ARCADE_GAMES[gid].ko : '오락실'), place: '', deep: '#14532D', accent: '#2F9E58', bg: 'assets/artpack/backgrounds/arcade_lobby.webp', icon: '', props: [], pool: ['assets/artpack/map-props/forest_shrine.webp', 'assets/artpack/map-props/forest_tree.webp', 'assets/artpack/map-props/forest_mushroom.webp', 'assets/artpack/map-props/forest_cottage.webp'], chapters: ['첫 장', '둘째 장', '셋째 장', '넷째 장', '다섯째 장', '여섯째 장'] };
};
const r1 = (v) => Math.round(v * 10) / 10;
/* v120(#59465) → v126(#60482): 챕터별 바이옴(배경 일러스트·팔레트) — 게임별 전용 세트(V98.BIOMES_BY_GAME[gid])를 우선 읽는다.
   미지원 gid 만 구 공용 V98.BIOMES 로 폴백한다. */
RMV.biome = function(ch, gid){
  const i = Math.max(0, Math.min(5, +ch || 0));
  const byGame = (gid && D.V98 && D.V98.BIOMES_BY_GAME && D.V98.BIOMES_BY_GAME[gid]) || null;
  const B = byGame || (D.V98 && D.V98.BIOMES) || [];
  return B[i] || { id: 'ch' + (i + 1), ko: (i + 1) + '장', bg: '', deep: '#14532D', ring: '#2F9E58', soft: '#B9E6A0', chip: '#EEF8E2', seam: '#8FD27F', dot: '#4E9A3A', glow: '#FFF1A8', motif: 'bubble' };
};
RMV.tw = function(s, fs){ let w = 0; for (const ch of String(s)) w += ch === ' ' ? fs * 0.3 : (ch === '·' ? fs * 0.45 : (/[0-9]/.test(ch) ? fs * 0.6 : fs * 0.98)); return w; };
/* S자 곡선: 노드 k(0..29)는 코사인 한 주기(6노드)를 정확히 반복한다 → x = 68 ↔ 292, 연속 노드 최소거리 67.7 */
RMV.nodeX = function(k){ return RMV.GEO.CX - RMV.GEO.AMP * Math.cos(2 * Math.PI * (k / 6)); };
RMV.nodeY = function(k){ const G = RMV.GEO; const ch = Math.floor(k / G.NPCH), j = k % G.NPCH; return G.TOP + ch * (G.NPCH * G.DY + G.CHGAP) + j * G.DY; };
/* Catmull-Rom → cubic Bezier (a..b 노드 구간만, 앞뒤 이웃 노드 문맥은 전체 pts 에서 가져와 전체 곡선과 정확히 일치) */
RMV.pathRange = function(pts, a, b){
  a = Math.max(0, a | 0); b = Math.min(pts.length - 1, b | 0);
  if (b <= a) return '';
  let d = 'M' + r1(pts[a].x) + ' ' + r1(pts[a].y);
  for (let i = a; i < b; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || pts[i + 1];
    d += ' C' + r1(p1.x + (p2.x - p0.x) / 6) + ' ' + r1(p1.y + (p2.y - p0.y) / 6) + ' ' + r1(p2.x - (p3.x - p1.x) / 6) + ' ' + r1(p2.y - (p3.y - p1.y) / 6) + ' ' + r1(p2.x) + ' ' + r1(p2.y);
  }
  return d;
};
/* Catmull-Rom → cubic Bezier (count 개 노드까지) */
RMV.pathD = function(pts, count){
  count = Math.min(count || pts.length, pts.length);
  if (count < 2) return '';
  let d = 'M' + r1(pts[0].x) + ' ' + r1(pts[0].y);
  for (let i = 0; i < count - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || pts[i + 1];
    d += ' C' + r1(p1.x + (p2.x - p0.x) / 6) + ' ' + r1(p1.y + (p2.y - p0.y) / 6) + ' ' + r1(p2.x - (p3.x - p1.x) / 6) + ' ' + r1(p2.y - (p3.y - p1.y) / 6) + ' ' + r1(p2.x) + ' ' + r1(p2.y);
  }
  return d;
};
RMV.sample = function(pts){
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || pts[i + 1];
    for (let s = 0; s < 8; s++) {
      const t = s / 8, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
      });
    }
  }
  out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
  return out;
};
RMV.distSeg = function(px, py, a, b){
  const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
  if (!L) return Math.hypot(px - a.x, py - a.y);
  let t = ((px - a.x) * dx + (py - a.y) * dy) / L; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
};
RMV.distPoly = function(poly, px, py, pad){
  let m = 1e9; pad = pad || 48;
  for (let i = 0; i < poly.length - 1; i++) {
    const a = poly[i], b = poly[i + 1];
    if ((a.y < py - pad && b.y < py - pad) || (a.y > py + pad && b.y > py + pad)) continue;
    const d = RMV.distSeg(px, py, a, b); if (d < m) m = d;
  }
  return m;
};
RMV.chapters = function(gid){
  const G = RMV.GEO, out = [];
  for (let i = 0; i < G.NCH; i++) {
    const y1 = RMV.nodeY(i * G.NPCH), y5 = RMV.nodeY(i * G.NPCH + 4);
    const top = y1 - G.BTOP, bottom = y5 + G.BBOT;
    const BM = RMV.biome(i, gid);
    const label = (i + 1) + '장 · ' + BM.ko;
    const range = (i * G.NPCH + 1) + '~' + (i * G.NPCH + 5);
    const tw1 = RMV.tw(label, G.LABEL_FS), tw2 = RMV.tw(range, G.RANGE_FS);
    const labelW = 10 + tw1 + 5 + tw2 + 10;
    const chest = (i === 1 || i === 3 || i === 5) ? { th: i === 1 ? 10 : i === 3 ? 30 : 50, x: G.W - 12 - 70, y: top + 8, w: 70, h: 24 } : null;
    out.push({ i: i, top: top, bottom: bottom, h: bottom - top, label: label, range: range, tw1: tw1, labelX: 16, labelY: top + 8, labelW: labelW, chest: chest, biome: BM, props: [] });
  }
  return out;
};
/* 길 밖 여백 소품 배치: 노드(반지름+12)·점선 길(반폭 12+여유)·챕터 칩·다른 소품과 모두 겹치지 않는 자리를 결정적으로 고른다 */
RMV._propCache = RMV._propCache || {};
RMV.placeProps = function(gid, chapters, nodes, poly, marker){
  const G = RMV.GEO, TH = RMV.theme(gid), PS = G.PROP, PR = PS / 2, pool = TH.pool || [];
  const blocked = nodes.map(n => ({ x: n.x, y: n.y }));
  chapters.forEach((c, ci) => {
    const local = blocked.filter(n => n.y >= c.top - 12 && n.y <= c.bottom + 12);
    const picked = [];
    for (let s = 0; s < 2; s++) {
      let best = null;
      for (let y = c.top + 44 + PR; y <= c.bottom - 8 - PR; y += 3) {
        for (let x = 24 + PR; x <= G.W - 24 - PR; x += 4) {
          let clr = 1e9;
          for (let k = 0; k < local.length; k++) { const n = local[k]; const d = Math.hypot(x - n.x, y - n.y) - (G.R + 12) - PR; if (d < clr) clr = d; }
          const dp = RMV.distPoly(poly, x, y, 44) - 12 - PR; if (dp < clr) clr = dp;
          for (let k = 0; k < picked.length; k++) { const p = picked[k]; const d = Math.hypot(x - p.x, y - p.y) - PS; if (d < clr) clr = d; }
          if (!(x + PR < c.labelX - 8 || x - PR > c.labelX + c.labelW + 8 || y + PR < c.labelY - 6 || y - PR > c.labelY + 30)) clr = Math.min(clr, -1);
          if (c.chest) { const ch = c.chest; if (!(x + PR < ch.x - 4 || x - PR > ch.x + ch.w + 4 || y + PR < ch.y - 4 || y - PR > ch.y + ch.h + 4)) clr = Math.min(clr, -1); }
          /* v126: 주인공 마커 핀·현재 태그와도 겹치지 않게 */
          if (marker) { const dm = Math.hypot(x - marker.x, y - marker.y) - (PR + RMV.HERO.R + 4); if (dm < clr) clr = dm; const hb = { x0: marker.x - RMV.HERO.TAG_W / 2, x1: marker.x + RMV.HERO.TAG_W / 2, y0: marker.y + RMV.HERO.TAG_Y0, y1: marker.y + RMV.HERO.TAG_Y1 }; const dt = RMV.boxDist(hb, x, y) - PR - 3; if (dt < clr) clr = dt; }
          if (!best || clr > best.clr) best = { clr: clr, x: x, y: y };
        }
      }
      if (best && best.clr > 2) picked.push({ x: best.x, y: best.y, src: pool[(ci * 2 + s) % pool.length] });
    }
    c.props = picked.map(p => ({ src: p.src, x: p.x, y: p.y, size: PS }));
  });
  return chapters;
};
/* ================================================================ v126 주인공 마커(현재 단계 노드 위 둥근 핀)
   #60497·#60499 승철님 "각 게임에 주인공이 거기에 올라와 있어야지"
   — 현재 클래스 초상화(assets/heroes/portrait/<cls>.webp)를 둥근 핀에 담고, 노드 숫자·별·잠금·점선 길·
     챕터 라벨 칩·상자·소품과 절대 겹치지 않는 오프셋을 결정적으로 고른다. */
/* v139: 주인공 마커가 지도 카드(둥근 모서리 20px · overflow hidden) 밖으로 잘리지 않도록
   태그·핀 박스의 카드 안쪽 안전 여백(뷰박스 단위) — 어느 노드(1~30단계)에서도 100% 카드 안쪽. */
RMV.HERO = { R: 14.5, TAG_W: 32, TAG_H: 15, TAG_Y0: -28.5, TAG_Y1: -13.5, SAFE: { side: 12, top: 8, bottom: 8 } };
RMV.boxDist = function(bx, px, py){
  const dx = Math.max(bx.x0 - px, 0, px - bx.x1), dy = Math.max(bx.y0 - py, 0, py - bx.y1);
  return Math.hypot(dx, dy);
};
RMV.boxGap = function(a, b){ return Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1); };
RMV.heroBox = function(mx, my){ const H = RMV.HERO; return { x0: mx - H.TAG_W / 2, x1: mx + H.TAG_W / 2, y0: my + H.TAG_Y0, y1: my + H.TAG_Y1 }; };
RMV.heroClear = function(mx, my, nodes, chaps, poly){
  const H = RMV.HERO; const box = RMV.heroBox(mx, my); let clr = 1e9;
  const put = (d) => { if (d < clr) clr = d; };
  nodes.forEach(n => {
    put(Math.hypot(mx - n.x, my - n.y) - H.R - n.r - (n.cur ? 7 : 2)); /* 현재 노드 펄스 링(r≈27) 밖으로 */
    put(RMV.boxDist(box, n.x, n.y) - n.r - 2);                           /* 태그 ↔ 노드 숫자 원 */
    if (n.done) {
      const sb = { x0: n.x - 17, x1: n.x + 17, y0: n.y + 16, y1: n.y + 44 };
      put(RMV.boxDist(sb, mx, my) - H.R - 2);
      put(RMV.boxGap(box, sb) - 2);
    }
  });
  let dp = 1e9, db = 1e9;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]; const d = Math.hypot(mx - p.x, my - p.y); if (d < dp) dp = d;
    const d2 = RMV.boxDist(box, p.x, p.y); if (d2 < db) db = d2;
  }
  put(dp - H.R - 12.5); /* 점선 길 리본(반폭 11.5) 밖 */
  put(db - 12.5);
  chaps.forEach(c => {
    const lb = { x0: c.labelX - 2, x1: c.labelX + c.labelW + 2, y0: c.labelY - 2, y1: c.labelY + 30 };
    put(RMV.boxDist(lb, mx, my) - H.R - 2);
    put(RMV.boxGap(box, lb) - 2);
    if (c.chest) {
      const ch = c.chest, cb = { x0: ch.x - 2, x1: ch.x + ch.w + 2, y0: ch.y - 2, y1: ch.y + ch.h + 2 };
      put(RMV.boxDist(cb, mx, my) - H.R - 2);
      put(RMV.boxGap(box, cb) - 2);
    }
  });
  /* v139: 카드(지도) 가장자리 안전 여백 — 태그 박스·핀 원이 둥근 카드 밖으로 잘리지 않는다.
     (1장 1단계처럼 왼쪽 끝 노드는 안전 여백이 없으면 태그 x0=8 로 카드 테두리에 붙었다.) */
  const SW = RMV.GEO.W, SF = H.SAFE;
  put(box.x0 - SF.side);
  put((SW - SF.side) - box.x1);
  put(box.y0 - SF.top);
  const SVH = chaps.length ? chaps[chaps.length - 1].bottom + 14 : 0;
  if (SVH) put((SVH - SF.bottom) - (my + H.R));
  return clr;
};
RMV.heroMarkerAt = function(gid, nodes, stage, chaps, poly){
  const idx = Math.max(0, Math.min(29, (+stage || 1) - 1));
  const p = nodes[idx]; const sx = p.x <= RMV.GEO.CX ? 1 : -1;
  /* 선호 순서: 노드 바로 위·안쪽(중앙) 방향 → 챕터 첫 노드는 라벨 칩을 피해 낮게 → 바깥쪽/먼 대안.
     앞에서부터 '겹침 없이(clearance ≥ 2.5) 붙어 있는' 첫 자리를 고른다 — 멀리 떠내려가지 않게. */
  const offs = [
    [0, -50], [sx * 10, -50], [-sx * 10, -50], [sx * 22, -42], [sx * 30, -36], [sx * 36, -28], [sx * 42, -18], [sx * 46, -8],
    [sx * 16, -46], [sx * 34, -46], [sx * 44, -30], [sx * 50, -16], [sx * 40, -40], [sx * 24, -52],
    [-sx * 30, -36], [-sx * 36, -28], [-sx * 42, -18], [-sx * 44, -8], [-sx * 44, -6], [-sx * 16, -46],
    [-sx * 46, -8], [-sx * 50, -16], [-sx * 34, -46], [-sx * 40, -40], [-sx * 24, -52], [-sx * 52, -28],
    [sx * 54, -10], [sx * 10, -58], [-sx * 10, -58], [sx * 50, -40],
    /* v139: 1장 1단계처럼 왼쪽 끝 노드가 카드 안전 여백에 막혀 후보가 모두 2.5 미만이던 자리 —
       노드 오른쪽 살짝 위(안쪽) 자리 (전 게임 공통, 겹침 0 · 안전 여백 46 이상) */
    [sx * 46, -4], [sx * 46, 2], [sx * 48, 4]
  ];
  const SW = RMV.GEO.W, SF = RMV.HERO.SAFE, HW = RMV.HERO.TAG_W / 2, HR = RMV.HERO.R;
  const SVH = chaps.length ? chaps[chaps.length - 1].bottom + 14 : 0;
  /* 최종 안전 클램프 — 어떤 경우에도 태그·핀이 카드 안쪽(안전 여백)을 벗어나지 않는다 */
  const clampCand = (c) => {
    const x = Math.max(SF.side + HW, Math.min(SW - SF.side - HW, c.x));
    let y = Math.max(SF.top - RMV.HERO.TAG_Y0, c.y);
    if (SVH) y = Math.min(SVH - SF.bottom - HR, y);
    return (x === c.x && y === c.y) ? c : { x: r1(x), y: r1(y), clr: c.clr, k: c.k };
  };
  let best = null;
  for (let k = 0; k < offs.length; k++) {
    const o = offs[k]; const mx = r1(p.x + o[0]), my = r1(p.y + o[1]);
    const c = RMV.heroClear(mx, my, nodes, chaps, poly);
    const cand = { x: mx, y: my, clr: c, k: k };
    if (c >= 2.5) return clampCand(cand);
    if (!best || c > best.clr + 0.001) best = cand;
  }
  return clampCand(best);
};

RMV.layout = function(gid, stars, best){
  const G = RMV.GEO;
  stars = stars || {};
  const clearedStages = Object.keys(stars).filter(k => (+k >= 1 && +k <= 30) && (stars[k] || 0) > 0).map(k => +k);
  const clearedN = clearedStages.length;
  const maxCleared = clearedN ? Math.max.apply(null, clearedStages) : 0;
  const bestReal = +best || 0;
  const best30 = Math.max(0, Math.min(30, bestReal));
  const unlockedMax = Math.min(30, Math.max(1, maxCleared + 1));
  const nextStage = bestReal >= 30 ? 30 : Math.min(unlockedMax, best30 + 1);
  const nodes = [];
  for (let k = 0; k < 30; k++) {
    const n = k + 1, st = Math.max(0, Math.min(3, +(stars[n] || 0)));
    const lock = n > unlockedMax, cur = !lock && !(st > 0) && n === nextStage;
    nodes.push({ n: n, x: r1(RMV.nodeX(k)), y: r1(RMV.nodeY(k)), ch: Math.floor(k / G.NPCH), j: k % G.NPCH, st: st, done: st > 0, lock: lock, cur: cur, r: cur ? G.RCUR : G.R });
  }
  const chapters = RMV.chapters(gid);
  const poly = RMV.sample(nodes.map(n => ({ x: n.x, y: n.y })));
  const heroMarker = RMV.heroMarkerAt(gid, nodes, nextStage, chapters, poly);
  const prevStage = Math.max(1, nextStage - 1);
  const heroFrom = prevStage === nextStage ? heroMarker : RMV.heroMarkerAt(gid, nodes, prevStage, chapters, poly);
  const ck = gid + '|' + chapters.map(c => c.labelW.toFixed(0)).join(',') + '|' + nextStage;
  if (RMV._propCache[ck]) {
    const cc = RMV._propCache[ck];
    chapters.forEach((c, i) => { c.props = cc[i].map(p => ({ src: p.src, x: p.x, y: p.y, size: p.size })); });
  } else {
    RMV.placeProps(gid, chapters, nodes, poly, heroMarker);
    RMV._propCache[ck] = chapters.map(c => c.props.map(p => ({ src: p.src, x: p.x, y: p.y, size: p.size })));
  }
  const VH = chapters[chapters.length - 1].bottom + 14;
  return { gid: gid, theme: RMV.theme(gid), VW: G.W, VH: VH, nodes: nodes, chapters: chapters, poly: poly, nextStage: nextStage, curStage: nextStage, heroMarker: heroMarker, heroFrom: heroFrom, best: best30, bestReal: bestReal, clearedN: clearedN, maxCleared: maxCleared, unlockedMax: unlockedMax, starTotal: Object.keys(stars).reduce((a, k) => (+k >= 1 && +k <= 30 ? a + Math.max(0, Math.min(3, +(stars[k] || 0))) : a), 0) };
};
RMV.CSS = [
'html body #v101Roadmap.v117-rm{ z-index:120!important; background:rgba(24,38,36,.56)!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-sheet{ background:#FCFAF7!important; border:0!important; border-radius:26px!important; box-shadow:0 12px 36px rgba(10,30,28,.30)!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-head{ background:#FCFAF7!important; border-bottom:1px solid #ECE7DF!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-body{ padding:8px 10px 12px!important; gap:8px!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-badge b{ color:#1E5B52!important; font-family:var(--cln-font)!important; font-size:18px!important; font-weight:900!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-badge span{ color:#6E787C!important; font-family:var(--cln-font)!important; font-size:12px!important; font-weight:700!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-stats span{ background:#F1EDE6!important; border:0!important; border-radius:999px!important; padding:4px 9px!important; color:#1E5B52!important; font-family:var(--cln-font)!important; font-size:11.5px!important; font-weight:800!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-stats .rm-ic img{ width:14px!important; height:14px!important; object-fit:contain!important; display:block!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-map{ border:0!important; border-radius:20px!important; background:#EDE5D6!important; box-shadow:inset 0 2px 8px rgba(20,44,40,.12)!important; padding:0!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-svg{ display:block!important; width:100%!important; height:auto!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-svg text{ font-family:var(--cln-font)!important; user-select:none!important; -webkit-user-select:none!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-svg{ -webkit-tap-highlight-color:transparent!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-node{ cursor:pointer!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-node.lock{ cursor:default!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-node.cur .v117-node-halo{ animation:v117RmHalo 1.5s ease-in-out infinite!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-node.cur .v117-node-pulse{ animation:v117RmSpin 9s linear infinite!important; transform-origin:0 0!important; }',
'html body #v101Roadmap.v117-rm .v117-dotpath{ animation:v117RmDash 1.5s linear infinite!important; }',
'@keyframes v117RmDash{ to{ stroke-dashoffset:-22.2; } }',
'@keyframes v117RmHalo{ 0%,100%{ opacity:.6; } 50%{ opacity:1; } }',
'@keyframes v117RmSpin{ to{ transform:rotate(360deg); } }',
'html body #v101Roadmap.v117-rm .v117-rm-hero .v117-hero-bob{ animation:v117HeroBob 1.9s ease-in-out infinite!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-hero .v117-hero-pulse{ animation:v117HeroPulse 1.8s ease-out infinite!important; transform-origin:0 0!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-hero .v117-hero-pulse2{ animation-delay:.9s!important; }',
'@keyframes v117HeroBob{ 0%,100%{ transform:translateY(0px); } 50%{ transform:translateY(-2.4px); } }',
'@keyframes v117HeroPulse{ 0%{ transform:scale(.9); opacity:.9; } 72%{ transform:scale(1.55); opacity:0; } 100%{ transform:scale(1.55); opacity:0; } }',
'html body #v101Roadmap.v117-rm .v101-rm-foot{ padding:2px 2px 0!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-play{ background:#109386!important; background-image:none!important; color:#fff!important; border:0!important; border-radius:16px!important; box-shadow:0 3px 0 #095C55!important; padding:13px 10px!important; font-family:var(--cln-font)!important; font-size:16.5px!important; font-weight:900!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-play:active{ transform:translateY(2px)!important; box-shadow:0 0 0 #095C55!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-play .ico svg{ width:18px!important; height:18px!important; }',
/* v135(#43832·#62597·#62618): 클리어 보상 1줄 · 누적 보상 띠 · 별 상자 보상 팝업 */
'html body #v101Roadmap.v117-rm .v101-rm-foot{ display:flex!important; flex-direction:column!important; gap:6px!important; padding:0 0 2px!important; }',
'html body #v101Roadmap.v117-rm .v101-rm-play{ width:100%!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-rw{ display:flex!important; align-items:center!important; justify-content:center!important; gap:5px!important; flex-wrap:nowrap!important; min-width:0!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-rw-lab{ flex:none!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:900!important; color:#1E5B52!important; white-space:nowrap!important; letter-spacing:-.2px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-chip{ flex:none!important; display:inline-flex!important; align-items:center!important; gap:3px!important; padding:5px 10px!important; line-height:1.3!important; word-break:keep-all!important; white-space:nowrap!important; background:#F1EDE6!important; border:0!important; border-radius:999px!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:800!important; color:#1E5B52!important; box-sizing:border-box!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-chip img{ width:14px!important; height:14px!important; object-fit:contain!important; display:block!important; flex:none!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-chip.lead{ background:#0F766E!important; color:#FFFFFF!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity{ display:flex!important; flex-direction:column!important; gap:4px!important; padding:6px 10px 7px!important; background:#EEF6F2!important; border:0!important; border-radius:14px!important; box-sizing:border-box!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity-row{ display:flex!important; align-items:center!important; gap:6px!important; min-width:0!important; flex-wrap:nowrap!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity-lab{ flex:none!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:900!important; color:#0F766E!important; white-space:nowrap!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity .v135-rm-chip{ background:#FFFFFF!important; color:#1E5B52!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity-rem{ flex:none!important; margin-left:auto!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:900!important; color:#0F766E!important; white-space:nowrap!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity-bar{ height:4px!important; border-radius:999px!important; background:rgba(15,118,110,.14)!important; overflow:hidden!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-pity-bar i{ display:block!important; height:100%!important; border-radius:999px!important; background:#109386!important; }',
'html body #v101Roadmap.v117-rm .v117-rm-chest{ cursor:pointer!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop{ position:fixed!important; inset:0!important; z-index:9!important; display:none!important; align-items:center!important; justify-content:center!important; padding:24px!important; background:rgba(14,36,33,.46)!important; box-sizing:border-box!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop.on{ display:flex!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-card{ position:relative!important; width:min(88vw,330px)!important; background:#FCFAF7!important; border-radius:22px!important; box-shadow:0 14px 40px rgba(10,30,28,.32)!important; padding:16px 14px 12px!important; box-sizing:border-box!important; display:flex!important; flex-direction:column!important; gap:10px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-x{ position:absolute!important; top:8px!important; right:8px!important; width:30px!important; height:30px!important; border:0!important; border-radius:999px!important; background:#F1EDE6!important; color:#1E5B52!important; font-family:var(--cln-font)!important; font-size:14px!important; font-weight:900!important; line-height:1!important; cursor:pointer!important; padding:0!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-head{ display:flex!important; flex-direction:column!important; gap:2px!important; padding-right:30px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-head b{ font-family:var(--cln-font)!important; font-size:17px!important; font-weight:900!important; color:#1E5B52!important; line-height:1.2!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-head span{ font-family:var(--cln-font)!important; font-size:12px!important; font-weight:800!important; color:#0F766E!important; line-height:1.3!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-list{ display:flex!important; flex-direction:column!important; gap:6px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-row{ display:flex!important; align-items:center!important; gap:8px!important; padding:7px 9px!important; border-radius:14px!important; background:#F4F0E9!important; box-sizing:border-box!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-row.sel{ background:#EEF6F2!important; box-shadow:inset 0 0 0 1.6px #109386!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-row.done{ background:#FFF6DE!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-chest{ width:30px!important; height:30px!important; object-fit:contain!important; display:block!important; flex:none!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-tx{ display:flex!important; flex-direction:column!important; gap:1px!important; min-width:0!important; flex:1 1 auto!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-tx b{ font-family:var(--cln-font)!important; font-size:12px!important; font-weight:900!important; color:#1E5B52!important; line-height:1.25!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-tx span{ font-family:var(--cln-font)!important; font-size:12.5px!important; font-weight:800!important; color:#3E4A4D!important; line-height:1.3!important; word-break:keep-all!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-st{ flex:none!important; font-style:normal!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:900!important; color:#0F766E!important; white-space:nowrap!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-row.done .v135-rm-cpop-st{ color:#B45309!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-note{ margin:0!important; font-family:var(--cln-font)!important; font-size:11px!important; font-weight:700!important; color:#6E787C!important; line-height:1.4!important; word-break:keep-all!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-cpop-ok{ width:100%!important; border:0!important; border-radius:14px!important; background:#109386!important; color:#FFFFFF!important; font-family:var(--cln-font)!important; font-size:14.5px!important; font-weight:900!important; padding:10px 8px!important; cursor:pointer!important; box-shadow:0 3px 0 #095C55!important; }',
/* 좁은 화면(≤370) 또는 칩 4개(첫 클리어 보너스 포함)는 타이포를 한 단계 조여 1줄 고정 */
'html body #v101Roadmap.v117-rm .v135-rm-rw.many{ gap:4px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-rw.many .v135-rm-rw-lab{ font-size:10px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-rw.many .v135-rm-chip{ font-size:10px!important; padding:4px 7px!important; gap:2px!important; }',
'html body #v101Roadmap.v117-rm .v135-rm-rw.many .v135-rm-chip img{ width:12px!important; height:12px!important; }',
'@media (max-width:370px){ html body #v101Roadmap.v117-rm .v135-rm-rw{ gap:4px!important; } html body #v101Roadmap.v117-rm .v135-rm-rw .v135-rm-rw-lab{ font-size:10px!important; } html body #v101Roadmap.v117-rm .v135-rm-rw .v135-rm-chip{ font-size:10px!important; padding:4px 7px!important; gap:2px!important; } html body #v101Roadmap.v117-rm .v135-rm-rw .v135-rm-chip img{ width:12px!important; height:12px!important; } html body #v101Roadmap.v117-rm .v135-rm-pity-lab, html body #v101Roadmap.v117-rm .v135-rm-pity-rem{ font-size:10px!important; } html body #v101Roadmap.v117-rm .v135-rm-pity .v135-rm-chip{ font-size:10px!important; padding:4px 7px!important; } }'
].join('\n');
/* v126: 게임별 고유 패턴 모티프 — 물방울/나뭇잎/깃발 마름모/스프링클/등불 (챕터 band 위에 은은하게) */
RMV.motifShapes = function(kind, col){
  const c = esc(col);
  if (kind === 'leaf') return '<g fill="' + c + '"><path d="M8 6 q5 4 0 12 q-5 -8 0 -12 z"/><path d="M30 26 q5 4 0 12 q-5 -8 0 -12 z" opacity=".75"/><circle cx="34" cy="10" r="2.2"/><circle cx="12" cy="34" r="1.8"/></g>';
  if (kind === 'diamond') return '<g fill="' + c + '"><path d="M10 4 l5 6 -5 6 -5 -6 z"/><path d="M32 22 l6 7 -6 7 -6 -7 z" opacity=".75"/><path d="M22 14 l3.4 4 -3.4 4 -3.4 -4 z"/></g>';
  if (kind === 'sprinkle') return '<g fill="' + c + '"><rect x="7" y="8" width="12" height="3.4" rx="1.7" transform="rotate(-24 13 10)"/><rect x="26" y="14" width="11" height="3.4" rx="1.7" transform="rotate(32 31 16)" opacity=".8"/><circle cx="14" cy="30" r="2.6"/><rect x="26" y="34" width="10" height="3.2" rx="1.6" transform="rotate(-14 31 36)" opacity=".7"/></g>';
  if (kind === 'lantern') return '<g fill="' + c + '"><path d="M10 8 l5 6 -5 6 -5 -6 z"/><circle cx="10" cy="14" r="1.8" fill="#FFF9E6"/><path d="M32 24 l6 7 -6 7 -6 -7 z" opacity=".75"/><circle cx="32" cy="31" r="2" fill="#FFF9E6"/><path d="M30 8 l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2 -2.8 -2.8 -1.2 2.8 -1.2 z"/></g>';
  return '<g fill="' + c + '"><circle cx="12" cy="12" r="4"/><circle cx="32" cy="20" r="2.6" opacity=".8"/><circle cx="16" cy="34" r="2.2"/><circle cx="34" cy="40" r="3.4" opacity=".7"/></g>';
};
RMV.installStyle = function(){
  try {
    if (document.getElementById('v117RmStyle')) return;
    const st = document.createElement('style'); st.id = 'v117RmStyle'; st.textContent = RMV.CSS;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
};
RMV.installStyle();
V101.rm = RMV;

/* ================================================================ v135(#43832·#62597 · #62618 "뭐 줘야 깨고싶지 보이게 하라고")
   단계 지도 보상 안내 — 숫자는 전부 실제 정산 코드에서 확인한 값만 쓴다.
   · 클리어 보상 1줄 = petland-data.js D.arcadeResult(코인) + petland-v96-meta.js 4기둥(오락실 티켓 1+★ · 조각) + 게임별 진화 사탕/버프 티켓/희귀 펫
   · 10/30/50 별 상자 = D.ARCADE_GAMES[gid].pityRewards[idx] — D.grantPity 로 실제 지급(누적 천장과 같은 보상 · 먼저 달성한 쪽 1회)
   · 누적 보상 띠 = D.arcadeCounter(gid) · def.pity([10,30,50], survival=[10,25,50]) · ag.claimed */
const RW_IMG = {
  coin: 'assets/icons/chibi/128/coin.png', candy: 'assets/icons/chibi/128/evo_candy.png', ticket: 'assets/icons/chibi/128/arcade_ticket.png',
  gem: 'assets/icons/chibi/128/gem.png', buff: 'assets/icons/chibi/128/buff_ticket.png', paw: 'assets/icons/chibi/128/paw.png',
  shop: 'assets/icons/chibi/128/furniture_gift.png', box: 'assets/icons/chibi/128/gift_box.png', aura: 'assets/icons/chibi/128/aura_shard.png',
  crown: 'assets/icons/chibi/128/crown_rank.png', trophy: 'assets/icons/chibi/128/trophy.png', star: 'assets/icons/chibi/128/star_gold.png'
};
const RW_PITY_ICO = { candy: 'candy', arcadeTicket: 'ticket', ticket: 'ticket', trophy: 'trophy', crown: 'crown', shop: 'shop', box: 'box', aura: 'aura', coin: 'coin', gem: 'gem' };
RMV.rwImg = function(k){ const src = RW_IMG[k] || RW_IMG.star; return '<img src="' + src + '?v=174" alt="" draggable="false">'; };
RMV.pityIco = function(iconKey){ return RW_PITY_ICO[iconKey] || 'star'; };
RMV.shortRwLabel = function(label){ return String(label == null ? '' : label).replace(/\s*「[^」]*」\s*/g, ' ').replace(/\s+/g, ' ').trim(); };
RMV.CHEST_AT = [10, 30, 50];
RMV.starTotal = function(stars){ let t = 0; for (let n = 1; n <= 30; n++) t += Math.max(0, Math.min(3, +(stars && stars[n]) || 0)); return t; };
/* 현재 도전 단계(playNext)를 클리어했을 때 실제로 받는 보상 — 최소(1★)~최대(3★) 범위. */
RMV.clearReward = function(gid, stage){
  const n = Math.max(1, Math.round(+stage || 1));
  const rwStage = n <= 30 ? n : 30 + Math.floor((n - 30) * 0.5);
  const g = (D.game) || {}; const ag = ((((g.arcade || {}).games) || {})[gid]) || {};
  const chips = []; let lead = null;
  /* ① 코인 — 승리 정산식의 최소값(점수·핫타임 ×2·오락실 마스터 보너스는 더 붙는다) */
  let coins = 0;
  if (gid === 'tileking') coins = (34 + n * 7) * (n % 5 === 0 ? 2 : 1);            /* + round(score/8) · 5의 배수 판 보너스 ×2 */
  else if (gid === 'aqua') coins = 30 + n * 6;                                       /* + round(score/22) + floor(초/10)*2 */
  else if (gid === 'rush') coins = 28 + n * 7;                                       /* + round(분대*1.5 + 처치*0.4) + 보너스 */
  else if (gid === 'survival') coins = 32 + n * 8 + (20 + rwStage * 5);              /* + round(처치*0.35) + 생존 보너스 */
  else if (gid === 'match3') coins = 30 + n * 8 + 10;                               /* + 10*★ + min(60, score/400) */
  if (coins) chips.push({ k: 'coin', txt: '코인 ' + coins + '+', title: '점수 · 핫타임 ×2 · 오락실 마스터 보너스로 더 늘어요' });
  /* ② 게임별 확정 보상 */
  if (gid === 'tileking' || gid === 'aqua' || gid === 'match3') {
    const ten = n % 10 === 0 ? 2 : 0;
    chips.push({ k: 'candy', txt: '사탕 ' + (1 + ten) + '~' + (4 + ten), title: '진화 사탕 · 별 1개=1 · 2개=2 · 3개=4' + (ten ? ' · 10단계 보너스 +2' : '') });
  }
  if (gid === 'rush') chips.push({ k: 'buff', txt: '버프티켓 +1', title: '별 3개로 클리어하면 버프 티켓 +1' });
  if (gid === 'survival') chips.push({ k: 'paw', txt: '희귀 펫', title: '아직 없는 희귀 펫 확정 · 모두 있으면 진화 사탕 +3' });
  /* ③ 공통 4기둥 — 오락실 티켓 1+별 (2~4) · tileking/aqua 5·15·25단계 첫 클리어는 +15 */
  const firstBonus = ((gid === 'tileking' || gid === 'aqua') && [5, 15, 25].indexOf(n) >= 0 && !(ag.milestone && ag.milestone[n])) ? 15 : 0;
  chips.push({ k: 'ticket', txt: '티켓 ' + (2 + firstBonus) + '~' + (4 + firstBonus), title: firstBonus ? '5·15·25단계 첫 클리어 기념 오락실 티켓 +15 포함!' : '별 1개=2 · 2개=3 · 3개=4' });
  /* ④ match3 5·15·25단계 첫 클리어 — 한정 카페 가구 「펫 디저트 진열대」 */
  if (gid === 'match3' && [5, 15, 25].indexOf(n) >= 0 && !(g.furniture && g.furniture.treatstand && g.furniture.treatstand.n > 0)) {
    lead = { k: 'shop', txt: '한정 가구', title: '첫 클리어 한정 카페 가구 「펫 디저트 진열대」' };
  }
  return { lead: lead, chips: chips };
};
RMV.pityModel = function(gid){
  const def = D.ARCADE_GAMES[gid] || {}; const ag = ((((D.game || {}).arcade || {}).games || {})[gid]) || {};
  const ths = def.pity || []; const rws = def.pityRewards || []; const claimed = ag.claimed || {};
  let counter = 0; try { counter = D.arcadeCounter ? D.arcadeCounter(gid) : (ag.clears || 0); } catch (e) { counter = 0; }
  let nextIdx = -1; for (let i = 0; i < ths.length; i++) { const rw = rws[i]; if (rw && !claimed[rw.id]) { nextIdx = i; break; } }
  const prevTh = nextIdx > 0 ? ths[nextIdx - 1] : 0;
  const nextTh = nextIdx >= 0 ? ths[nextIdx] : null;
  return {
    ths: ths, rws: rws, claimed: claimed, counter: counter, nextIdx: nextIdx, nextTh: nextTh, rw: nextIdx >= 0 ? rws[nextIdx] : null, prevTh: prevTh,
    rem: nextIdx >= 0 ? Math.max(0, nextTh - counter) : 0,
    pct: nextIdx >= 0 ? Math.max(0, Math.min(1, (counter - prevTh) / Math.max(1, nextTh - prevTh))) * 100 : 100,
    counterKo: def.counterKo || '클리어'
  };
};
RMV.pityStripHtml = function(gid){
  const P = RMV.pityModel(gid);
  if (P.nextIdx < 0) {
    return '<div class="v135-rm-pity done" data-rm-pity="done"><div class="v135-rm-pity-row"><span class="v135-rm-pity-lab">누적 보상</span>' +
      '<span class="v135-rm-chip">' + RMV.rwImg('trophy') + '누적 ' + P.ths.join('·') + P.counterKo + ' 보상 모두 획득!</span><span class="v135-rm-pity-rem">완료</span></div>' +
      '<div class="v135-rm-pity-bar"><i style="width:100%"></i></div></div>';
  }
  const rw = P.rw || {};
  return '<div class="v135-rm-pity" data-rm-pity="' + P.nextTh + '"><div class="v135-rm-pity-row">' +
    '<span class="v135-rm-pity-lab">누적 보상</span>' +
    '<span class="v135-rm-chip">' + RMV.rwImg(RMV.pityIco(rw.icon)) + esc(P.nextTh + P.counterKo + ' · ' + RMV.shortRwLabel(rw.label || '')) + '</span>' +
    '<span class="v135-rm-pity-rem">' + P.rem + P.counterKo + ' 남음</span></div>' +
    '<div class="v135-rm-pity-bar"><i style="width:' + P.pct.toFixed(0) + '%"></i></div></div>';
};
RMV.starChests = function(gid){
  const def = D.ARCADE_GAMES[gid] || {}; const rws = def.pityRewards || [];
  const ag = ((((D.game || {}).arcade || {}).games || {})[gid]) || {};
  const total = RMV.starTotal(ag.stars || {}); const claimed = ag.claimed || {};
  return RMV.CHEST_AT.map(function(th, i){
    const rw = rws[i] || null; const got = !!(rw && claimed[rw.id]);
    return { th: th, i: i, rw: rw, claimed: got, done: got || total >= th, left: Math.max(0, th - total) };
  });
};
function chestPopHtml(gid, th){
  const def = D.ARCADE_GAMES[gid] || {};
  const list = RMV.starChests(gid);
  const sel = list.filter(function(x){ return x.th === th; })[0] || list[0];
  const counterKo = def.counterKo || '클리어';
  const ths = def.pity || RMV.CHEST_AT;
  let rows = '';
  list.forEach(function(x){
    const state = x.claimed ? 'done' : (x.left > 0 ? 'wait' : 'ready');
    const opened = x.done;
    const ico = opened ? ('assets/artpack/milestones/' + (RMV.CHEST_ICON[x.th] || 'forest_chest.webp')) : 'assets/items/p1/wooden-chest.webp';
    rows += '<div class="v135-rm-cpop-row ' + state + (x.th === sel.th ? ' sel' : '') + '" data-th="' + x.th + '">' +
      '<img class="v135-rm-cpop-chest" src="' + ico + '?v=174" alt="" draggable="false">' +
      '<div class="v135-rm-cpop-tx"><b>' + x.th + ' 별 상자</b><span>' + esc(x.rw ? x.rw.label : '') + '</span></div>' +
      '<em class="v135-rm-cpop-st">' + (x.claimed ? '획득!' : (x.left > 0 ? x.left + '개 남음' : '열림!')) + '</em></div>';
  });
  return '<div class="v135-rm-cpop-card" role="dialog" aria-modal="true" aria-label="' + sel.th + ' 별 상자 보상">' +
    '<button type="button" class="v135-rm-cpop-x" data-rm-cpop-close aria-label="닫기"><svg class="v162-gl v162-gl-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>' +
    '<div class="v135-rm-cpop-head"><b>' + sel.th + ' 별 상자</b><span>' + (sel.claimed ? '획득 완료!' : (sel.left > 0 ? '별 ' + sel.left + '개 더 모으면 자동 지급!' : '곧 지급!')) + '</span></div>' +
    '<div class="v135-rm-cpop-list">' + rows + '</div>' +
    '<p class="v135-rm-cpop-note">별 10·30·50개를 모으면 상자 보상이 자동으로 들어와요. 누적 ' + esc(ths.join('·') + counterKo) + ' 보상과 같은 보상이라 먼저 달성한 쪽에서 1회만 드려요.</p>' +
    '<button type="button" class="v135-rm-cpop-ok" data-rm-cpop-close>확인</button></div>';
}
function closeChestPop(){ const p = document.getElementById('v135RmChestPop'); if (p) { p.classList.remove('on'); p.setAttribute('aria-hidden', 'true'); p.innerHTML = ''; } }
function openChestPop(th){ const gid = RM_GID; const p = document.getElementById('v135RmChestPop'); if (!gid || !p) return; p.innerHTML = chestPopHtml(gid, th); p.classList.add('on'); p.setAttribute('aria-hidden', 'false'); }
/* 별 상자 실지급 — 별 10/30/50 도달 시 그 상자 보상(pityRewards[idx])을 D.grantPity 로 1회 지급.
   누적 천장(10/30/50클리어)과 같은 보상이라 ag.claimed[rw.id] 로 중복 지급을 막는다(먼저 달성한 쪽에서 1회). */
RMV.grantStarChests = function(gameId, out){
  try {
    const def = D.ARCADE_GAMES[gameId]; const rws = def && def.pityRewards; if (!rws || !rws.length) return out;
    const ag = D.game && D.game.arcade && D.game.arcade.games && D.game.arcade.games[gameId]; if (!ag) return out;
    const total = RMV.starTotal(ag.stars || {}); if (total < RMV.CHEST_AT[0]) return out;
    ag.claimed = ag.claimed || {};
    let changed = false;
    for (let i = 0; i < RMV.CHEST_AT.length; i++) {
      const rw = rws[i]; if (!rw || total < RMV.CHEST_AT[i]) continue;
      if (ag.claimed[rw.id]) continue;
      let gr = null; try { gr = D.grantPity ? D.grantPity(gameId, i, rw) : null; } catch (e) { gr = null; }
      if (!gr) continue; /* 지급 실패(미정의·예외) → claimed 표시 안 하고 다음 판에 재시도 */
      ag.claimed[rw.id] = true; changed = true;
      if (gr.pet) out.pet = gr.pet;
      out.grants = out.grants || []; out.grants.push(gr);
      if (out.pity && out.pity.claimed) out.pity.claimed[rw.id] = true;
    }
    if (changed) {
      try { if (out.pity && def.pity) out.pity.next = def.pity.filter(function(th, i){ const rw = rws[i]; return rw && !ag.claimed[rw.id]; })[0] || null; } catch (e) {}
      try { D.save && D.save(); } catch (e) {}
    }
  } catch (e) {}
  return out;
};
(function wrapArcadeResultV135(){
  const prev = D.arcadeResult;
  if (typeof prev !== 'function' || prev.__v135StarChest) return;
  const wrapped = function(gameId, res){
    const out = prev.apply(this, arguments);
    try { if (out && out.win) RMV.grantStarChests(gameId, out); } catch (e) {}
    return out;
  };
  wrapped.__v135StarChest = true;
  D.arcadeResult = wrapped;
})();

function ensureRoadmap(){
  let m = document.getElementById('v101Roadmap'); if (m) { m.classList.add('v117-rm'); RMV.installStyle(); return m; }
  m = document.createElement('div'); m.id = 'v101Roadmap'; m.className = 'v9-modal v101-rm-modal v117-rm'; m.setAttribute('aria-hidden', 'true');
  m.innerHTML = '<div class="v9-sheet glass v101-rm-sheet" role="dialog" aria-label="미니게임 단계">' +
    '<div class="sheet-head v101-rm-head"><button type="button" class="v9-back" data-v101-rm-close="1">← 닫기</button><div class="sheet-title"><b>미니게임 단계</b><span id="v101RmSub"></span></div><span class="sheet-band"></span></div>' +
    '<div id="v101RmBody" class="v101-rm-body"></div></div>' +
    '<div id="v135RmChestPop" class="v135-rm-cpop" aria-hidden="true"></div>';
  document.body.appendChild(m);
  RMV.installStyle();
  m.addEventListener('click', (e) => {
    const pop = document.getElementById('v135RmChestPop');
    if (pop && pop.classList.contains('on')) {
      if (e.target === pop || (e.target.closest && e.target.closest('[data-rm-cpop-close]'))) { closeChestPop(); return; }
    }
    const chest = e.target.closest && e.target.closest('[data-rm-chest]');
    if (chest) { openChestPop(+chest.getAttribute('data-rm-chest')); return; }
    if (e.target === m || e.target.closest('[data-v101-rm-close]')) { closeRoadmap(); return; }
    const node = e.target.closest('[data-rm-stage]');
    if (node) {
      const n = +node.getAttribute('data-rm-stage'); const gid = RM_GID; if (!gid || node.classList.contains('lock')) return;
      closeRoadmap(); try { AUI.closeHub && AUI.closeHub(true); } catch (er) {}
      try { AUI.hideResult && AUI.hideResult(); } catch (er) {}
      try { AUI.startFromHub(gid, n, { mode: 'quick', hot: AUI.hubMode && AUI.hubMode.hotMode }); } catch (er) {}
    }
  });
  return m;
}
function closeRoadmap(){ const m = document.getElementById('v101Roadmap'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } try { closeChestPop(); } catch (er) {} RM_GID = null; }
function roadmapHtml(gid){
  const def = D.ARCADE_GAMES[gid] || { ko: '오락실', counterKo: '클리어' };
  const meta = (D.V98 && D.V98.META && D.V98.META[gid]) || { short: def.ko, tag: '미니게임' };
  const ag = (D.game.arcade.games[gid] || { stars: {} }); const stars = ag.stars || {};
  const totalClears = D.arcadeCounter ? D.arcadeCounter(gid) : Object.keys(stars).filter(k => (stars[k] || 0) > 0).length;
  const L = RMV.layout(gid, stars, ag.best || 0);
  const G = RMV.GEO, TH = L.theme, deep = TH.deep || '#14532D';
  const starTotal = L.starTotal, curStage = L.curStage, nextStage = L.nextStage;
  /* v128: 지도 아래 [플레이] 목표 단계를 허브 [바로 플레이]와 1:1 통일 — v84 로 30단계 이후("계속")도 도전한다.
     · 30단계 이하: nextStage 그대로 'N단계 플레이!'
     · 30단계 이상(모두 클리어): 허브와 같은 best+1 'N단계 계속!' · 배지의 챕터도 5판 단위 6바이옴 순환 규칙(RUSH/타일/서바이벌과 동일)으로 계산 */
  const bestRealDisp = Math.max(0, L.bestReal || 0);
  const cont30 = bestRealDisp >= 30;
  const playNext = cont30 ? bestRealDisp + 1 : nextStage;
  const playLbl = cont30 ? (playNext + '단계 계속!') : (nextStage + '단계 플레이!');
  const VW = L.VW, VH = L.VH;
  const curCh = Math.max(0, Math.min(5, Math.floor((curStage - 1) / G.NPCH))), curBiome = RMV.biome(curCh, gid);
  const headCh = cont30 ? (Math.floor((playNext - 1) / G.NPCH) % 6) : curCh;
  const headBiome = RMV.biome(headCh, gid);
  let defs = '<defs>' +
    L.chapters.map(c => '<radialGradient id="v117NodeGlow' + c.i + '" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + c.biome.glow + '" stop-opacity=".98"/><stop offset="58%" stop-color="' + c.biome.glow + '" stop-opacity=".6"/><stop offset="100%" stop-color="' + c.biome.glow + '" stop-opacity="0"/></radialGradient>').join('') +
    '<linearGradient id="v117Shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF7" stop-opacity=".42"/><stop offset="0.2" stop-color="#FFFDF7" stop-opacity="0"/><stop offset="0.74" stop-color="#0B1E22" stop-opacity="0"/><stop offset="1" stop-color="#0B1E22" stop-opacity=".22"/></linearGradient>' +
    '<clipPath id="v117RmHeroClip"><circle r="' + r1(RMV.HERO.R - 2.2) + '"/></clipPath>';
  /* v126: 게임별 고유 패턴 모티프(챕터마다 soft 색) 6장 */
  const motifKind = TH.motif || (D.V98 && D.V98.GAME_MOTIF && D.V98.GAME_MOTIF[gid]) || 'bubble';
  defs += L.chapters.map((c, ci) => '<pattern id="v117Motif' + ci + '" width="44" height="44" patternUnits="userSpaceOnUse">' + RMV.motifShapes(motifKind, c.biome.soft) + '</pattern>').join('');
  /* v120(#59465): 챕터 경계 띠(능선/파도/구름) — 이전 챕터 seam 색 → 다음 챕터 seam 색 가로 그라디언트 */
  for (let s = 0; s < L.chapters.length - 1; s++) {
    defs += '<linearGradient id="v117Seam' + s + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + L.chapters[s].biome.seam + '"/><stop offset="1" stop-color="' + L.chapters[s + 1].biome.seam + '"/></linearGradient>';
  }
  defs += L.chapters.map(c => '<clipPath id="v117RmClip' + c.i + '"><rect x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" rx="22"/></clipPath>').join('');
  defs += '</defs>';
  /* 1) 챕터 배경 — v120: 챕터마다 완전히 다른 바이옴 일러스트(초원→숲→산호 바다→사막→설원→하늘섬 성) + 챕터 팔레트 스크림·테두리 */
  let bands = '';
  L.chapters.forEach(c => {
    const BM = c.biome;
    bands += '<g class="v117-rm-ch" data-ch="' + c.i + '" data-biome="' + BM.id + '">' +
      '<g clip-path="url(#v117RmClip' + c.i + ')">' +
        '<rect x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" fill="' + BM.chip + '"/>' +
        '<image class="v117-rm-bg" href="' + BM.bg + '?v=174" x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" preserveAspectRatio="xMidYMid slice"/>' +
        '<rect class="v117-rm-motif" x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" fill="url(#v117Motif' + c.i + ')" opacity=".42"/>' +
        '<rect x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" fill="url(#v117Shade)"/>' +
      '</g>' +
      '<rect x="' + G.PADX + '" y="' + r1(c.top) + '" width="' + G.BW + '" height="' + r1(c.h) + '" rx="22" fill="none" stroke="' + BM.ring + '" stroke-opacity=".55" stroke-width="1.6"/>' +
    '</g>';
  });
  /* 1b) 챕터 경계 전환 띠 — 두 챕터 사이 14px 틈에 물결/능선 모양 그라디언트 띠 */
  let seamSvg = '<g class="v117-rm-seams" aria-hidden="true">';
  for (let s = 0; s < L.chapters.length - 1; s++) {
    const a = L.chapters[s], b = L.chapters[s + 1];
    const y0 = r1(a.bottom + 1.5), y1 = r1(b.top - 1.5), ym = r1((a.bottom + b.top) / 2);
    const x0 = G.PADX + 16, x1 = G.W - G.PADX - 16, xm = r1((x0 + x1) / 2);
    const w1 = r1(x0 + (x1 - x0) * 0.25), w2 = r1(x0 + (x1 - x0) * 0.75);
    const d = 'M' + x0 + ' ' + ym + ' Q' + w1 + ' ' + r1(a.bottom + 0.5) + ' ' + xm + ' ' + ym + ' Q' + w2 + ' ' + r1(a.bottom + 0.5) + ' ' + x1 + ' ' + ym + ' L' + x1 + ' ' + r1(b.top - 2.5) + ' Q' + w2 + ' ' + r1(b.top - 1) + ' ' + xm + ' ' + r1(b.top - 2.5) + ' Q' + w1 + ' ' + r1(b.top - 1) + ' ' + x0 + ' ' + r1(b.top - 2.5) + ' Z';
    seamSvg += '<path class="v117-rm-seam" data-seam="' + s + '" d="' + d + '" fill="url(#v117Seam' + s + ')" opacity=".92"/>';
  }
  seamSvg += '</g>';
  /* 2) S자 곡선 점선 길 — 그림자 · 크림 트랙 · 밝은 중심 · v120: 챕터별 팔레트 점선(챕터 경계 넘어가는 마지막 한 칸 포함) · 클리어 구간 황금 트레일 */
  const pts = L.nodes.map(n => ({ x: n.x, y: n.y }));
  const dAll = RMV.pathD(pts);
  const dTrail = L.maxCleared >= 2 ? RMV.pathD(pts, Math.min(30, L.maxCleared)) : '';
  let dotSvg = '';
  L.chapters.forEach(c => {
    const a = c.i * G.NPCH, b = Math.min(29, c.i * G.NPCH + G.NPCH);
    const d = RMV.pathRange(pts, a, b);
    dotSvg += '<path class="v117-dotpath v117-dotpath-ch v117-dotpath-ch' + c.i + '" data-ch="' + c.i + '" d="' + d + '" fill="none" stroke="' + c.biome.dot + '" stroke-width="3.8" stroke-dasharray="0.1 11" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>';
  });
  let pathSvg = '<g class="v117-rm-path">' +
    '<path d="' + dAll + '" fill="none" stroke="rgba(16,40,36,.24)" stroke-width="23" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="' + dAll + '" fill="none" stroke="#FFE9BE" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="' + dAll + '" fill="none" stroke="#FFF9EA" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' +
    dotSvg +
    (dTrail ? '<path d="' + dTrail + '" fill="none" stroke="#FFB300" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>' : '') +
  '</g>';
  /* 3) 길 밖 여백 소품 */
  let propsSvg = '';
  L.chapters.forEach(c => { (c.props || []).forEach(p => { propsSvg += '<image class="v117-rm-prop" href="' + p.src + '?v=174" x="' + r1(p.x - p.size / 2) + '" y="' + r1(p.y - p.size / 2) + '" width="' + p.size + '" height="' + p.size + '" preserveAspectRatio="xMidYMid meet"/>'; }); });
  /* 4) 챕터 라벨 칩(챕터 팔레트 색) + 별 마일스톤 상자(10/30/50) */
  let chipsSvg = '';
  L.chapters.forEach(c => {
    const BM = c.biome;
    chipsSvg += '<g class="v117-rm-chchip"><rect x="' + c.labelX + '" y="' + r1(c.labelY) + '" width="' + r1(c.labelW) + '" height="24" rx="12" fill="' + BM.chip + '" stroke="' + BM.ring + '" stroke-opacity=".6" stroke-width="1.2"/>' +
      '<text x="' + (c.labelX + 11) + '" y="' + r1(c.labelY + 16.4) + '" font-family="var(--cln-font)" font-size="' + G.LABEL_FS + '" font-weight="900" fill="' + BM.deep + '">' + esc(c.label) + '</text>' +
      '<text x="' + r1(c.labelX + 11 + c.tw1 + 5) + '" y="' + r1(c.labelY + 16.1) + '" font-family="var(--cln-font)" font-size="' + G.RANGE_FS + '" font-weight="800" fill="' + BM.deep + '" opacity=".62">' + c.range + '</text></g>';
    if (c.chest) {
      const ch = c.chest, done = starTotal >= ch.th;
      const icon = done ? ('assets/artpack/milestones/' + (RMV.CHEST_ICON[ch.th] || 'forest_chest.webp')) : 'assets/items/p1/wooden-chest.webp';
      chipsSvg += '<g class="v117-rm-chest' + (done ? ' done' : '') + '" data-th="' + ch.th + '" data-rm-chest="' + ch.th + '" role="button" tabindex="0" aria-label="' + ch.th + ' 별 상자 보상 보기">' +
        '<rect x="' + ch.x + '" y="' + r1(ch.y) + '" width="' + ch.w + '" height="' + ch.h + '" rx="12" fill="' + (done ? 'rgba(255,252,245,.97)' : 'rgba(16,32,34,.58)') + '"/>' +
        '<image href="' + icon + '?v=174" x="' + (ch.x + 4) + '" y="' + r1(ch.y + 2) + '" width="20" height="20" preserveAspectRatio="xMidYMid meet"' + (done ? '' : ' opacity=".85"') + '/>' +
        '<text x="' + (ch.x + 27) + '" y="' + r1(ch.y + 16.4) + '" font-family="var(--cln-font)" font-size="10.5" font-weight="900" fill="' + (done ? BM.deep : '#FFFFFF') + '">' + ch.th + ' 별</text>' +
        '<text class="v117-chest-go" x="' + (ch.x + ch.w - 10) + '" y="' + r1(ch.y + 16.2) + '" text-anchor="middle" font-family="var(--cln-font)" font-size="11" font-weight="900" fill="' + (done ? BM.deep : '#FFFFFF') + '" opacity=".72">›</text></g>';
    }
  });
  /* 5) 30개 원형 노드 — v120: 챕터 팔레트로 링·글로우·숫자 색을 통일 (완료=챕터 링+황금 스트로크+별 3개 / 현재=챕터 링+펄스+글로우) */
  let nodeSvg = '';
  L.nodes.forEach(p => {
    const done = p.done, lock = p.lock, cur = p.cur, r = p.r, st = p.st;
    const BM = RMV.biome(p.ch, gid);
    nodeSvg += '<g class="v101-rm-node v117-rm-node' + (done ? ' done' : '') + (lock ? ' lock' : '') + (cur ? ' cur' : '') + '" data-rm-stage="' + p.n + '" data-chapter="' + (p.ch + 1) + '" transform="translate(' + p.x + ',' + p.y + ')" role="button" tabindex="0" aria-label="' + p.n + '단계' + (lock ? ' 잠김' : done ? ' 클리어' : cur ? ' 도전' : '') + '">';
    if (cur) {
      nodeSvg += '<circle class="v117-node-halo" r="34" fill="url(#v117NodeGlow' + p.ch + ')"/>';
      nodeSvg += '<circle class="v117-node-pulse" r="27" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-dasharray="4.5 5" opacity=".95"/>';
    }
    nodeSvg += '<ellipse cx="0" cy="' + r1(r * 0.82) + '" rx="' + r1(r * 0.82) + '" ry="' + r1(r * 0.28) + '" fill="rgba(10,26,24,.24)"/>';
    if (done) {
      nodeSvg += '<circle class="v117-node-ring" r="' + (r + 4.5) + '" fill="none" stroke="' + BM.ring + '" stroke-width="2.6" opacity=".95"/>';
      nodeSvg += '<circle r="' + r + '" fill="#FFFFFF" stroke="#F5A91E" stroke-width="3"/>';
    } else if (cur) {
      nodeSvg += '<circle class="v117-node-ring" r="' + r + '" fill="#FFFFFF" stroke="' + BM.ring + '" stroke-width="3.4"/>';
    } else if (lock) {
      nodeSvg += '<circle r="' + r + '" fill="rgba(10,24,30,.62)" stroke="rgba(255,255,255,.5)" stroke-width="1.8"/>';
    } else {
      nodeSvg += '<circle class="v117-node-ring" r="' + r + '" fill="#FFFFFF" stroke="' + BM.ring + '" stroke-width="2.4"/>';
    }
    if (lock) {
      /* v131: 선형 자물쇠 SVG → 치비 lock_gold PNG */
      nodeSvg += '<image class="v117-node-lock" href="assets/icons/chibi/128/lock_gold.png?v=174" x="-10.5" y="-13.5" width="21" height="21" preserveAspectRatio="xMidYMid meet"/>';
      nodeSvg += '<text y="12.6" text-anchor="middle" font-size="7.6" font-weight="800" fill="rgba(255,255,255,.85)" font-family="var(--cln-font)">' + p.n + '</text>';
    } else {
      nodeSvg += '<text y="' + (cur ? '5.9' : '5.2') + '" text-anchor="middle" font-size="' + (cur ? '16.5' : '13.8') + '" font-weight="900" fill="' + (cur ? BM.deep : '#1E2A2E') + '" font-family="var(--cln-font)">' + p.n + '</text>';
    }
    if (done) {
      for (let k = 0; k < 3; k++) nodeSvg += '<path d="M0 -5 L1.5 -1.5 L5.3 -1.5 L2.2 0.9 L3.3 4.4 L0 2.2 L-3.3 4.4 L-2.2 0.9 L-5.3 -1.5 L-1.5 -1.5 Z" transform="translate(' + ((k - 1) * 11.2) + ',' + r1(r + 10) + ') scale(.62)" fill="' + (k < st ? '#FFB300' : '#C9D2D8') + '" stroke="rgba(255,255,255,.95)" stroke-width="1.8" stroke-linejoin="round"/>';
    }
    nodeSvg += '</g>';
  });
  let svg = '<svg class="v101-rm-svg v117-rm-svg" viewBox="0 0 ' + VW + ' ' + VH + '" role="img" aria-label="' + esc(meta.short || def.ko) + ' 미니게임 단계 30단계 지도">' + defs + bands + seamSvg + propsSvg + pathSvg + chipsSvg + nodeSvg;
  /* v126(#60497·#60499): 현재 단계 노드 위 내 주인공(현재 클래스 초상화) 둥근 핀 마커
     — 작은 그림자 + 현재 펄스 링 + 살짝 들썩임. 노드 숫자·별·잠금·점선·챕터 칩과 겹침 0 (RMV.heroMarkerAt 회피 배치). */
  const HERO_OK = { knight: 1, mage: 1, ranger: 1, barbarian: 1, rogue: 1, paladin: 1, ninja: 1, witch: 1, blackknight: 1, vampire: 1, druid: 1, cleric: 1 };
  let heroCls = 'knight'; try { const hc = D.game && D.game.hero && D.game.hero.cls; if (hc && HERO_OK[hc]) heroCls = hc; } catch (e) {}
  const heroUrl = 'assets/heroes/portrait/' + heroCls + '.webp';
  const mk = L.heroMarker, mkFrom = L.heroFrom || mk, HR = RMV.HERO.R, tagY0 = RMV.HERO.TAG_Y0;
  svg += '<g class="v101-rm-pet v117-rm-pet v117-rm-hero" id="v101RmPet" data-hero="' + esc(heroCls) + '" data-stage="' + curStage + '" data-hero-x="' + mk.x + '" data-hero-y="' + mk.y + '" data-hero-clr="' + r1(mk.clr) + '" style="transform:translate(' + mkFrom.x + 'px,' + mkFrom.y + 'px)" data-tx="' + mk.x + '" data-ty="' + mk.y + '">' +
    '<g class="v101-rm-pet-in">' +
      '<ellipse class="v117-hero-shadow" cx="0" cy="' + r1(HR + 1.5) + '" rx="9.5" ry="2.6" fill="rgba(10,26,24,.28)"/>' +
      '<g class="v117-hero-bob">' +
        '<circle class="v117-hero-pulse" r="' + HR + '" fill="none" stroke="' + curBiome.ring + '" stroke-width="2.6"/>' +
        '<circle class="v117-hero-pulse v117-hero-pulse2" r="' + HR + '" fill="none" stroke="' + curBiome.glow + '" stroke-width="2.2"/>' +
        '<circle cx="0" cy="0" r="' + HR + '" fill="#FFFFFF" stroke="' + curBiome.ring + '" stroke-width="2.8"/>' +
        '<image class="v117-hero-face" href="' + heroUrl + '?v=124" x="-12.3" y="-12.3" width="24.6" height="24.6" clip-path="url(#v117RmHeroClip)" preserveAspectRatio="xMidYMid slice"/>' +
        '<circle cx="0" cy="0" r="' + HR + '" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1"/>' +
        '<g class="v117-hero-tag"><rect x="-16" y="' + tagY0 + '" width="32" height="15" rx="7.5" fill="' + curBiome.deep + '"/><text y="' + r1(tagY0 + 10.8) + '" text-anchor="middle" font-size="9" font-weight="900" fill="#FFFFFF">현재</text></g>' +
      '</g>' +
    '</g></g>';
  svg += '</svg>';
  /* 상단 요약 알약 — 보유 3D 컬러 아이콘 (별·트로피·사탕) */
  const RM_ICO = { star: 'assets/artpack/suika/star.webp', trophy: 'assets/icons/chibi/128/trophy.png', candy: 'assets/icons/chibi/128/evo_candy.png' };
  const rico = (k) => '<span class="ico rm-ic rm-ic-' + k + '" aria-hidden="true"><img src="' + RM_ICO[k] + '?v=174" alt="" draggable="false"></span>';
  const rwM = RMV.clearReward(gid, playNext);
  const rwChips = rwM.chips.map(function(c){
    return '<span class="v135-rm-chip v135-rm-chip-' + c.k + '"' + (c.title ? ' title="' + esc(c.title) + '"' : '') + '>' + RMV.rwImg(c.k) + esc(c.txt) + '</span>';
  }).join('');
  const rwLead = rwM.lead ? ('<span class="v135-rm-chip v135-rm-chip-' + rwM.lead.k + ' lead"' + (rwM.lead.title ? ' title="' + esc(rwM.lead.title) + '"' : '') + '>' + RMV.rwImg(rwM.lead.k) + esc(rwM.lead.txt) + '</span>') : '<span class="v135-rm-rw-lab">클리어 보상</span>';
  const rwLine = '<div class="v135-rm-rw' + (rwM.chips.length >= 4 || rwM.lead ? ' many' : '') + '" role="note" aria-label="' + esc(playNext + '단계 클리어 보상') + '">' + rwLead + rwChips + '</div>';
  const body = '<div class="v101-rm-top">' +
    '<div class="v101-rm-badge"><b>' + esc(meta.short || def.ko) + '</b><span>' + esc(headBiome.ko) + ' · ' + playNext + '단계 도전 중</span></div>' +
    '<div class="v101-rm-stats"><span>' + rico('star') + ' <b>' + starTotal + '</b>/90</span><span>' + rico('trophy') + ' 최고 <b>' + bestRealDisp + '</b>단계</span><span>' + rico('candy') + ' ' + esc(def.counterKo || '클리어') + ' <b>' + totalClears + '</b></span></div></div>' +
    '<div class="v101-rm-map v117-rm-map">' + svg + '</div>' +
    '<div class="v101-rm-foot">' + RMV.pityStripHtml(gid) + rwLine + '<button type="button" class="v101-rm-play" data-rm-go="' + playNext + '" data-rm-stage="' + playNext + '">' + UI.icon('gamepad') + ' ' + playLbl + '</button></div>';
  const pPrev = L.nodes[Math.max(0, nextStage - 2)], p0 = L.nodes[nextStage - 1];
  return { html: body, next: playNext, petFrom: pPrev, petTo: p0, petX: mk.x, petY: mk.y, hero: { cls: heroCls, x: mk.x, y: mk.y, from: mkFrom, clr: mk.clr }, vh: VH, layout: L };
}
V101.roadmapHtml = roadmapHtml;
V101.roadmapModel = function(gid, stars, best){ return RMV.layout(gid, stars, best); };
function openRoadmap(gid){
  if (!gid || !D.game || !D.game.arcade) return;
  RM_GID = gid;
  const m = ensureRoadmap();
  try {
    const out = roadmapHtml(gid);
    const sub = $('#v101RmSub'); if (sub) sub.textContent = (D.ARCADE_GAMES[gid] ? D.ARCADE_GAMES[gid].ko : '') + ' · 1~30단계 · 6개 챕터';
    const body = $('#v101RmBody'); if (body) body.innerHTML = out.html;
    try { closeChestPop(); } catch (er) {}
    m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
    try { if (window.GameAudio && GameAudio.open) GameAudio.open(); } catch (er) {}
    setTimeout(() => {
      try {
        const pet = document.getElementById('v101RmPet'); if (!pet) return;
        pet.style.transform = 'translate(' + out.petX + 'px,' + out.petY + 'px)';
        pet.classList.add('hop');
        const map = m.querySelector('.v101-rm-map'); if (map) { const r = map.getBoundingClientRect(); map.scrollTop = Math.max(0, out.petY / out.vh * map.scrollHeight - r.height * 0.45); }
      } catch (er) {}
    }, 320);
  } catch (e) { console.error('[v101 roadmap]', e); }
}
V101.openRoadmap = openRoadmap;
document.addEventListener('click', (e) => {
  try {
    const hb = e.target.closest && e.target.closest('[data-v101-roadmap]');
    if (hb) { e.preventDefault(); e.stopPropagation(); openRoadmap(hb.getAttribute('data-v101-roadmap')); return; }
    const rb = e.target.closest && e.target.closest('[data-v101-res-roadmap]');
    if (rb) { e.preventDefault(); e.stopPropagation(); openRoadmap(rb.getAttribute('data-v101-res-roadmap')); return; }
  } catch (er) {}
}, true);

/* ================================================================ 5) 블럭 블라스트 문구 정리 (잘림 제목 · 중복 힌트 3줄 → 1줄) */
try {
  const _bbStart = W.startV96_blockblast;
  if (_bbStart) {
    W.startV96_blockblast = function(){
      const r = _bbStart.apply(this, arguments);
      try {
        const root = $('#blockHud'); if (root) {
          const tb = root.querySelector('.v96-title b'); if (tb) tb.textContent = '블럭 블라스트';
          const ts = root.querySelector('.v96-title span'); if (ts) ts.textContent = '8×8 보석 블록 퍼즐';
          const sh = root.querySelector('.v96-subhead .v96-hintbar b'); if (sh) sh.textContent = '블록을 골라 보드에 놓기!';
          const ft = root.querySelector('.v96-foot span'); if (ft) ft.textContent = '한 줄 가득 = 폭발! · 동시에 2줄 = 레인보우 블래스트!';
        }
      } catch (e) {}
      return r;
    };
  }
  if (D.V98 && D.V98.META && D.V98.META.blockblast) D.V98.META.blockblast.short = '블럭 블라스트';
} catch (e) {}

/* ================================================================ 6) 몬스터 웨이브! — 조합식/버프 (v10.5: arcade-ui.evoStrip 이 초슬림 조합식+더보기 소유) */

/* ================================================================ 7) 몬스터 웨이브! — v149: 2D 아이템 아이콘 공중 스프라이트 전면 폐기 → 진짜 3D 궤적·리본·스파크
   #66252 "채찍 날아가는거 하아 ㅡㅡ 무슨 아이템 아이콘 그대로 날리냐"
   · v10.5 는 MASTER-ARTPACK-08 2D 아이템 아이콘(.webp)을 공중에 그대로 띄워 투사체·궤도·채찍·번개를 대신 그렸다 → 전면 폐기.
   · 무기 2D 아이콘 스프라이트 0: 화염구(boltPool) · 쌍도끼(axePool) · 화살(projMesh) · 성검(holySteel/holyGold) · 오라(spinOrbs·오로라)는
     petland-arcade.js 의 기존 3D 풀이 그대로 보이도록 v101 이 더 이상 숨기지 않는다.
   · v149 신규 True-3D:
       - 채찍: 뻗는 방향 곡선 3D 채찍 리본(뱅크드 테이퍼드 · 0.09s 휘둘러짐 → 0.22s 페이드) + 끝단 금빛 스냅 스파크(사면체 파편 + 방향성 옥타헤드론)
       - 번개 사슬: 체인 링크마다 24fps 프랙탈 3D 번개 스트립(CPL.V144VFX.strike) — 플레이어 → 적1 → 적2 …
       - 얼음창 · 단검: CPL.V144VFX 3D 무기 배치(빙결 크리스털 · 단검 InstancedMesh) — 2D 아이콘 대신 실제 3D 모델이 회전 비행
       - 초승달 부메랑: 3D 초승달 리본 메시(토러스 아크) 고속 회전 비행
   · 지상에 놓인 버프 음식 픽업(황금 붕어빵 · 매운 구이 · 달빛 수프)만 2D 스프라이트 유지(날아다니는 무기 아이콘이 아님). */
/* v168: 지상 픽업도 2D 텍스처 빌보드 폐지 → 각진 3D 메시(붕어빵=원반 · 구이=원뿔 · 수프=사발) + 소형 3D 광 오브.
   V101_ARTPACK 은 예전 2D 아이콘 경로 표 — 지금은 색/형태 참고용 메타데이터로만 남는다(런타임 텍스처 로드 0). */
const V101_ARTPACK = {
  'food-golden': 'assets/minigames/bungeo-golden.png', 'food-spicy': 'assets/artpack/mechanics/burnt_pastry.webp', 'food-soup': 'assets/artpack/extras/tea.webp'
};
const V101_FOOD3D = {
  'food-golden': { color: 0xFFD23A, glow: 0xFFE27A, kind: 'disc' },
  'food-spicy':  { color: 0xE8663A, glow: 0xFFA063, kind: 'cone' },
  'food-soup':   { color: 0x9FD8FF, glow: 0xDFF2FF, kind: 'bowl' },
  /* v170(#70482·#70487): 필드 자석(진공) 아이템 — 청록 마그넷 고리(토러스) + 밝은 글로우 */
  'food-magnet': { color: 0x4FD8FF, glow: 0xBFF3FF, kind: 'ring' }
};
/* 3D 풀 생성기 — 2D 스프라이트 풀(v101SpritePool) 대체. 키는 food-* 만 담는다. */
function v101FoodPool3D(S, key, n){
  S._v101 = S._v101 || {};
  if (!S._v101[key]) {
    const arr = [];
    for (let i = 0; i < n; i++) {
      const def = V101_FOOD3D[key] || V101_FOOD3D['food-golden'];
      let geo;
      if (def.kind === 'cone') geo = new THREE.ConeGeometry(0.26, 0.34, 6);
      else if (def.kind === 'bowl') geo = new THREE.CylinderGeometry(0.30, 0.20, 0.20, 8);
      else if (def.kind === 'ring') geo = new THREE.TorusGeometry(0.24, 0.085, 8, 16);
      else geo = new THREE.CylinderGeometry(0.30, 0.30, 0.10, 8);
      const grp = new THREE.Group(); grp.name = 'v101Food3D_' + key;
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: def.color, flatShading: true }));
      const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: def.glow, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false }));
      glow.renderOrder = 4;
      grp.add(mesh); grp.add(glow); grp.visible = false; S.scene.add(grp);
      grp.userData.v101 = { mesh: mesh, glow: glow };
      arr.push(grp);
    }
    S._v101[key] = arr;
  }
  return S._v101[key];
}

/* ---------- v149 True-3D 채찍 리본 (뻗는 방향 곡선 리본 · 0.09s 휘둘러짐 → 0.22s 페이드) ---------- */
const V149_WHIP = { life: 0.22, stretch: 0.09, fadeFrom: 0.115, segs: 14, pool: [], active: [], plays: 0, snaps: 0, maxActive: 6 };
const V149_WHIP_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const V149_WHIP_FS = [
  'uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;',
  'void main(){',
  '  float edge = 1.0 - abs(vUv.y * 2.0 - 1.0);',
  '  float core = pow(max(edge, 0.0), 3.0);',
  '  float tip = smoothstep(0.72, 1.0, vUv.x);',
  '  vec3 col = mix(uColor * 1.5, vec3(1.0), clamp(core * 0.85 + tip * 0.35, 0.0, 1.0));',
  '  float a = (0.14 + 0.86 * pow(max(edge, 0.0), 1.25)) * uOpacity * (0.35 + 0.65 * vUv.x);',
  '  if (a < 0.004) discard;',
  '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
  '}'
].join('\n');
function v149WhipMakeMesh(){
  try {
    const T = THREE; if (!T || !T.BufferGeometry) return null;
    const N = V149_WHIP.segs; const pos = new Float32Array((N + 1) * 2 * 3), uv = new Float32Array((N + 1) * 2 * 2), idx = [];
    for (let i = 0; i <= N; i++) { const u = i / N; uv[i * 4] = u; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = u; uv[i * 4 + 3] = 1; }
    for (let i = 0; i < N; i++) { const a0 = i * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mat = new T.ShaderMaterial({
      uniforms: { uColor: { value: new T.Color(0x7fe6ff) }, uOpacity: { value: 1 } },
      vertexShader: V149_WHIP_VS, fragmentShader: V149_WHIP_FS,
      transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.name = 'CPL_V149_WhipRibbon'; mesh.visible = false;
    mesh.userData = { isV149WhipRibbon: true, kind: 'whip-ribbon', segs: N };
    return mesh;
  } catch (e) { return null; }
}
/* 리본 정점 갱신 — 손잡이(y)에서 뻗는 방향(ang)으로 head 만큼 휘둘러 나간다. 가로 곡선 + 끝단 후크 + 뱅크드 폭(3D) */
function v149WhipRibbon(mesh, e, head){
  const T = THREE; if (!mesh || !mesh.geometry) return;
  const N = V149_WHIP.segs; const pos = mesh.geometry.attributes.position; if (!pos) return;
  const ux = Math.sin(e.ang), uz = Math.cos(e.ang);          /* 채찍이 뻗는 축 */
  const sx = Math.cos(e.ang), sz = -Math.sin(e.ang);         /* 가로(휘어지는) 축 */
  const bank = e.evolved ? 0.72 : 0.58; const cb = Math.cos(bank), sb = Math.sin(bank);
  /* 폭 방향 = 위(y) 를 가로축 둘레로 bank 만큼 기울인 입체 띠 — 평면 빌보드가 아니라 어느 카메라 각도에서도 두께가 보인다 */
  const bx = sx * sb, by = cb, bz = sz * sb;
  const Len = e.len * Math.max(0.02, head);
  for (let i = 0; i <= N; i++) {
    const u = i / N; const d = Len * u;
    const curve = Math.sin(u * Math.PI * 0.95) * e.bend + Math.pow(u, 4) * e.hook;   /* 가로로 활처럼 휘었다가 끝이 살짝 말리는 스냅 */
    const cx = e.x + ux * d + sx * curve;
    const cz = e.z + uz * d + sz * curve;
    const cy = e.y + 0.34 * Math.sin(u * Math.PI) - 0.22 * u * u + Math.sin(u * 10 + e.t * 38) * 0.035 * u;  /* 떠올랐다 내려앉는 궤적 + 살아있는 흔들림 */
    const env = Math.min(1, u * 6) * Math.pow(1 - u, 0.8);  /* 손잡이에서 두꺼워져 끝에서 뾰족하게 */
    const hw = e.width * env * 0.5;
    pos.setXYZ(i * 2, cx + bx * hw, cy + by * hw, cz + bz * hw);
    pos.setXYZ(i * 2 + 1, cx - bx * hw, cy - by * hw, cz - bz * hw);
  }
  pos.needsUpdate = true;
  try { mesh.geometry.computeBoundingSphere(); } catch (err) {}
}
/* v149 채찍 발사 훅 — petland-arcade.js 채찍 분기에서 호출 (뻗는 방향·길이·좌우 1:1) */
W.svWhipLash = function(S, o){
  if (!S || !S.scene || !o) return null;
  try {
    let mesh = V149_WHIP.pool.pop();
    if (!mesh) mesh = v149WhipMakeMesh();
    if (!mesh) return null;
    if (mesh.parent !== S.scene) S.scene.add(mesh);
    const evolved = !!o.evolved;
    const e = {
      mesh: mesh, scene: S.scene, t: 0, x: +o.x || 0, z: +o.z || 0, y: o.y != null ? +o.y : 0.98, ang: +o.ang || 0,
      len: Math.max(1.6, +o.len || 4.4), width: evolved ? 0.34 : 0.26,
      bend: (o.side || 1) * (evolved ? 0.92 : 0.8), hook: (o.side || 1) * (evolved ? 0.78 : 0.62),
      col: o.color != null ? o.color : 0x7fe6ff, evolved: evolved, snapped: false, hits: o.hits || 0
    };
    mesh.visible = true; mesh.material.uniforms.uColor.value.setHex(e.col); mesh.material.uniforms.uOpacity.value = 0.95;
    v149WhipRibbon(mesh, e, 0.06);
    V149_WHIP.active.push(e); V149_WHIP.plays++;
    while (V149_WHIP.active.length > V149_WHIP.maxActive) { const old = V149_WHIP.active.shift(); if (old.mesh) { old.mesh.visible = false; V149_WHIP.pool.push(old.mesh); } }
    return e;
  } catch (err) { return null; }
};
function v149WhipTick(S, dt){
  const arr = V149_WHIP.active; if (!arr.length) return;
  const V = D.V144VFX, V3 = D.V143VFX;
  for (let i = arr.length - 1; i >= 0; i--) {
    const e = arr[i];
    if (e.scene !== S.scene) { /* 다른 판의 잔여 리본 — 새 판 scene 으로 재부착하지 않고 회수 */ if (e.mesh) e.mesh.visible = false; V149_WHIP.pool.push(e.mesh); arr.splice(i, 1); continue; }
    e.t += dt;
    if (e.t >= V149_WHIP.life) { if (e.mesh) e.mesh.visible = false; V149_WHIP.pool.push(e.mesh); arr.splice(i, 1); continue; }
    const headRaw = Math.min(1, e.t / V149_WHIP.stretch);
    const head = 1 - Math.pow(1 - headRaw, 3);          /* 빠르게 휘둘러지며 끝에서 스냅 */
    v149WhipRibbon(e.mesh, e, head);
    const fade = e.t <= V149_WHIP.fadeFrom ? 1 : Math.max(0, 1 - (e.t - V149_WHIP.fadeFrom) / (V149_WHIP.life - V149_WHIP.fadeFrom));
    e.mesh.material.uniforms.uOpacity.value = 0.95 * fade;
    if (!e.snapped && headRaw >= 1) {
      e.snapped = true; V149_WHIP.snaps++;
      const ux = Math.sin(e.ang), uz = Math.cos(e.ang), sx = Math.cos(e.ang), sz = -Math.sin(e.ang);
      const curve = Math.sin(Math.PI * 0.95) * e.bend + e.hook;
      const tx = e.x + ux * e.len + sx * curve, tz = e.z + uz * e.len + sz * curve, ty = Math.max(0.35, e.y - 0.22);
      /* 끝단 금빛 스냅 스파크 — 3D 사면체 파편(CPL.V144VFX) + 방향성 옥타헤드론(CPL.V143VFX) + 별빛 */
      if (V && V.createSparkBurst) V.createSparkBurst({ x: tx, y: ty, z: tz, scene: S.scene }, 0xffe066, e.evolved ? 10 : 7);
      if (V3 && V3.sparks) V3.sparks(S.scene, tx, ty, tz, { count: e.evolved ? 8 : 5, color: 0xffd45e, dirX: ux, dirZ: uz, speed: 0.85, up: 1.1, life: 0.18, spread: 1.2 });
      if (S.fx && S.fx.burst) S.fx.burst(tx, ty, tz, { color: 0xffe9a8, count: e.hits ? 6 : 4, speed: 2.4, up: 1.3, size: 0.26, life: 0.22, tex: 'star_08' });
      if (V && V.shockwave && e.evolved) { try { V.shockwave(S.scene, tx, tz, { color: 0xffe066, r0: 0.15, r1: 1.15, life: 0.2, opacity: 0.75, y: ty }); } catch (er) {} }
    }
  }
}

/* ---------- v149 True-3D 번개 사슬 — 체인 링크마다 24fps 프랙탈 스트립 (CPL.V144VFX.strike) ---------- */
function v149Lightning3D(S){
  const zaps = S.zaps; if (!zaps || !zaps.length) return 0;
  const V = D.V144VFX; if (!V || !V.strike) return 0;
  const P = S.player || { x: 0, z: 0 }; let made = 0;
  for (let i = 0; i < zaps.length; i++) {
    const z = zaps[i]; if (!z || z._v149) continue; z._v149 = 1;
    const fx = z.fx != null ? z.fx : P.x, fz = z.fz != null ? z.fz : P.z;
    const seed = (((S.kills || 0) * 31 + i * 17 + Math.floor((S.t || 0) * 10)) | 0) + 7;
    const rec = V.strike(S.scene, { x: fx, y: 1.32, z: fz }, { x: z.x, y: 1.02, z: z.z }, { color: z.col != null ? z.col : 0xffe84a, width: 0.30, amp: 0.22, life: 0.24, seed: seed, sparks: 4 });
    if (rec) made++;
  }
  return made;
}

/* ---------- v149 True-3D 직선 투사체 (얼음창 · 단검) — CPL.V144VFX 3D 무기 배치(InstancedMesh) ---------- */
const _V149_M = { m: null, q: null, e: null, p: null, s: null };
function v149Straight3D(S, t){
  const V = D.V144VFX; if (!V || !V.getWeaponBatch) return 0;
  if (!_V149_M.m) _V149_M.m = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3() };
  const m4 = _V149_M.m.m, q4 = _V149_M.m.q, e4 = _V149_M.m.e, p4 = _V149_M.m.p, s4 = _V149_M.m.s;
  const bs = S._v149Batch || (S._v149Batch = { ice: null, dagger: null });
  const cur = S._v149Cur || (S._v149Cur = []); cur.length = 0;
  let pushed = 0; const projs = S.projectiles || [];
  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i]; if (pr.kind !== 'straight') continue;
    const key = pr.sub === 'ice' ? 'ice' : (pr.sub === 'dagger' ? 'dagger' : null); if (!key) continue;
    let b = bs[key];
    if (!b) { b = V.getWeaponBatch(key, 128, S.scene); if (!b || !b.push) continue; if (b.begin) b.begin(t); bs[key] = b; cur.push(key); }
    const meta = (V.WEAPON_META && V.WEAPON_META[key]) || {};
    const ang = Math.atan2(pr.vx || 0, pr.vz || 0);
    const spin = meta.spinZ != null ? meta.spinZ : 22;
    e4.set(Math.sin(t * 3.1 + i) * 0.2, ang, t * spin + i * 1.7); q4.setFromEuler(e4);
    const sc = (meta.scale || 1) * (key === 'ice' ? 1.05 : 1.0) * (pr.size > 1 ? 1.1 : 1);
    p4.set(pr.x, 0.94, pr.z); s4.set(sc, sc, sc); m4.compose(p4, q4, s4);
    if (b.push(m4)) pushed++;
  }
  for (let i = 0; i < cur.length; i++) { const b = bs[cur[i]]; if (b && b.commit) b.commit(t); }
  const prev = S._v149Prev || (S._v149Prev = []);
  for (let i = 0; i < prev.length; i++) { const k = prev[i]; if (cur.indexOf(k) >= 0) continue; const b = bs[k]; if (b && b.begin) { b.begin(t); if (b.commit) b.commit(t); } }
  S._v149Prev = cur.slice();
  return pushed;
}

/* ---------- v149 True-3D 초승달 부메랑 — 토러스 아크 3D 메시 고속 회전 비행 (2D 부메랑 아이콘 폐기) ---------- */
function v149BoomerangPool(S){
  if (S._v149Boom) return S._v149Boom;
  const out = [];
  try {
    const T = THREE; if (!T || !T.TorusGeometry) return null;
    const geo = new T.TorusGeometry(0.36, 0.075, 6, 18, Math.PI * 1.18);
    geo.rotateX(Math.PI / 2);                          /* 초승달을 수평면에 눕힌다 */
    const matMain = new T.MeshLambertMaterial({ color: 0x7fe0c8, emissive: 0x1f8f74, emissiveIntensity: 0.9 });
    const matEdge = new T.MeshBasicMaterial({ color: 0xeafff8, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 12; i++) {
      const g = new T.Group(); g.name = 'CPL_V149_Boomerang';
      const b1 = new T.Mesh(geo, matMain); g.add(b1);
      const b2 = new T.Mesh(geo, matEdge); b2.scale.setScalar(1.22); b2.position.y = 0.01; g.add(b2);
      g.visible = false; g.userData = { isV149Boomerang: true };
      S.scene.add(g); out.push(g);
    }
  } catch (e) { return null; }
  S._v149Boom = out; return out;
}
function v149Boomerang3D(S, t){
  const pool = v149BoomerangPool(S); if (!pool) return 0;
  let n = 0; const projs = S.projectiles || [];
  for (let i = 0; i < projs.length; i++) {
    const pr = projs[i]; if (pr.kind !== 'boom' || pr.sub !== 'boomerang' || n >= pool.length) continue;
    const g = pool[n++]; const u = Math.min(1, (pr.dist || 0) / Math.max(0.01, pr.maxD || 1));
    const arcY = Math.sin(u * Math.PI) * 1.35 + 0.45;
    g.visible = true; g.position.set(pr.x, arcY, pr.z);
    g.rotation.set(0.14, t * 17 + n * 1.3, Math.sin(t * 9 + n) * 0.16);
    g.scale.setScalar(1.1);
  }
  for (let i = n; i < pool.length; i++) if (pool[i].visible) pool[i].visible = false;
  return n;
}

function v101SurvivalVisuals(dt){
  const S = W.arcade && W.arcade.sv; if (!S || !S.scene || !S.cfg) return;
  const t = S.t; const P = S.player; const step = dt == null ? 0.016 : Math.max(0, Math.min(0.1, +dt || 0));
  /* v149: 더 이상 3D 풀(boltPool·axePool·spinOrbs·holySteel)을 숨기지 않는다 — 2D 아이콘 스프라이트가 진짜 3D 를 가리던 코드 제거 */
  const V = D.V144VFX;
  S._v149NoBox = !!(V && V.getWeaponBatch);          /* 얼음창·단검은 projMesh 상자 대신 3D 무기 배치로 (arcade.js svUpdateModels 가 참조) */
  if (S.projectiles) {
    try { v149Straight3D(S, t); } catch (e) {}
    try { v149Boomerang3D(S, t); } catch (e) {}
  }
  try { v149Lightning3D(S); } catch (e) {}
  try { v149WhipTick(S, step); } catch (e) {}
  /* v168: 버프 음식 픽업(황금 붕어빵 · 매운 구이 · 달빛 수프)도 3D 메시 — 2D Sprite 0 */
  const foods = S.foods || [];
  ['golden', 'spicy', 'soup', 'magnet'].forEach((kind) => {
    const key = 'food-' + kind; const list = [];
    for (let i = 0; i < foods.length; i++) if (foods[i].kind === kind) list.push(foods[i]);
    for (let i = 0; i < list.length; i++) {
      const g = v101FoodPool3D(S, key, Math.max(8, i + 1))[i]; if (!g) continue;
      g.visible = true; g.position.set(list[i].x, 0.62 + Math.sin(t * 4 + i * 1.3) * 0.12, list[i].z);
      g.rotation.y = t * 1.6 + i;
      const sc = 1.05 + 0.07 * Math.sin(t * 6 + i); g.scale.setScalar(sc);
      const ud = g.userData.v101; if (ud && ud.glow) ud.glow.rotation.y = -t * 2.2;
    }
    const pool = S._v101 && S._v101[key];
    if (pool) for (let i = list.length; i < pool.length; i++) if (pool[i].visible) pool[i].visible = false;
  });
}
try {
  const _arcadeUpdate = W.updateArcade;
  W.updateArcade = function(dt, input){
    const r = _arcadeUpdate.apply(this, arguments);
    try { if (W.arcade && W.arcade.active === 'survival') v101SurvivalVisuals(dt); } catch (e) {}
    return r;
  };
} catch (e) {}
V101.svVisuals = v101SurvivalVisuals;
V101.v149 = {
  artpack: V101_ARTPACK, whip: V149_WHIP,
  state: function(){
    return { whipActive: V149_WHIP.active.length, whipPlays: V149_WHIP.plays, whipSnaps: V149_WHIP.snaps, whipPool: V149_WHIP.pool.length,
      whipLife: V149_WHIP.life, whipStretch: V149_WHIP.stretch, artpackKeys: Object.keys(V101_ARTPACK),
      weaponArtpackKeys: Object.keys(V101_ARTPACK).filter(k => k.indexOf('food-') !== 0) };
  }
};

/* ================================================================ 8) 레이디얼 스킬 선택기 (스킬 버튼 → 부채꼴 팬아웃) */
(function initRadialSkill(){
  const btn = $('#btnSkill'); if (!btn) return;
  let wrap = null, open = false;
  const close = () => { open = false; if (wrap) {wrap.classList.remove('on', 'fan');wrap.setAttribute('aria-hidden','true');} }; /* v10.2: fan 도 제거해야 부채꼴이 닫힘 */
  function itemHtml(kind, label, sub, iconHtml){
    return '<button type="button" class="v101-rad-item ' + kind + '" data-v101-rad="' + kind + '"><i class="v101-rad-ico">' + iconHtml + '</i><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></button>';
  }
  function openRadial(){
    try {
      const app = D.app; if (!app || (app.mode !== 'field' && app.mode !== 'dungeon')) return;
      const g = W.heroGear ? W.heroGear() : (D.HERO_CLASSES && D.HERO_CLASSES[D.game.hero.cls]) || { skill: '스킬', ko: '모험가' };
      if (!wrap) { wrap = document.createElement('div'); wrap.id = 'v101Radial'; wrap.className = 'v101-radial'; wrap.setAttribute('aria-hidden', 'true'); document.body.appendChild(wrap); }
      const r = btn.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      wrap.style.left = cx + 'px'; wrap.style.top = cy + 'px';
      let leader = null; try { leader = D.leader(); } catch (e) {}
      let sig = null; try { sig = leader && D.signatureOf ? D.signatureOf(leader) : null; } catch (e) {}
      const sigName = sig ? sig.name : '필살기'; const sigOk = !!(sig && sig.unlocked);
      const purl = leader && W.portrait ? W.portrait(leader.key) : '';
      wrap.innerHTML =
        itemHtml('class', g.skill || '클래스 스킬', g.ko + ' · 쿨다운', '<span class="ico">' + (UI.ICON[g.icon] || UI.ICON.sword || '') + '</span>') +
        itemHtml('pet', sigName, sigOk ? '대표 펫 필살기!' : '진화 Lv.5 해금', purl ? '<img src="' + purl + '" alt="">' : '<span class="ico">' + (UI.ICON.paw || '') + '</span>') +
        '<button type="button" class="v101-rad-close" aria-label="닫기"><svg class="v162-gl v162-gl-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>';
      wrap.querySelectorAll('.v101-rad-item').forEach((b, i) => { b.style.setProperty('--ang', (i === 0 ? -125 : -55) + 'deg'); b.classList.toggle('off', b.getAttribute('data-v101-rad') === 'pet' && !sigOk); });
      /* v10.2: ✕ 닫기 버튼 실제 동작 (v10.1 누락) */
      const cb0 = wrap.querySelector('.v101-rad-close'); if (cb0) cb0.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); close(); });
      wrap.classList.add('on'); wrap.setAttribute('aria-hidden', 'false'); open = true;
      requestAnimationFrame(() => wrap.classList.add('fan'));
      try { if (window.GameAudio && GameAudio.uiOpen) GameAudio.uiOpen(); } catch (er) {}
    } catch (e) { console.error('[v101 radial]', e); }
  }
  function fire(kind){
    const app = D.app; if (!app) return;
    if (kind === 'class') {
      if (app.mode === 'field') { const r = W.heroFieldSkill && W.heroFieldSkill(); if (r && !r.ok && r.reason === 'cd') UI.toast('스킬 쿨다운 ' + r.cd + '초!', 'warn'); else if(r?.reason==='attack_busy')UI.toast('공격 동작 중이에요','warn'); }
      else if (app.mode === 'dungeon') { const r = W.dungeonForceSkill && W.dungeonForceSkill(); if (r && !r.ok && r.reason === 'cd') UI.toast('스킬 쿨다운 ' + r.cd + '초!', 'warn'); }
    } else if (kind === 'pet') {
      try {
        const leader = D.leader(); const sig = leader && D.signatureOf ? D.signatureOf(leader) : null;
        if (!sig || !sig.unlocked) { UI.toast('필살기는 진화 Lv.5에 해금돼요!', 'warn'); return; }
        const Fd = W.field; const px = (Fd && Fd.player) ? Fd.player.x : 0, pz = (Fd && Fd.player) ? Fd.player.z : 0;
        try { const p = Fd && Fd.party && Fd.party[0]; if (p && p.pet && W.petMotion) W.petMotion(p.pet, 'slam'); } catch (e) {}
        try { if (Fd && Fd.fx) { Fd.fx.ring(px, pz, { color: 0xffd75e, r0: 0.4, r1: 4.2, life: 0.5, opacity: 0.85 }); Fd.fx.burst(px, 1.1, pz, { color: 0xffd75e, count: 16, speed: 2.8, up: 2.4, size: 0.3, life: 0.5 }); } } catch (e) {}
        try { D.FX.boom({ x: window.innerWidth / 2, y: window.innerHeight * 0.52, intensity: 1.2, text: sig.name + '!', color: '#FFD75E', sound: 'chime', haptic: false, shake: false }); } catch (e) {}
        UI.toast('「' + (leader ? D.PETS[leader.key].ko : '펫') + '」 필살기 「' + sig.name + '」 발동!', 'good');
      } catch (e) {}
    }
  }
  let hold=null,long=false,held=null;
  const cancel=()=>{if(hold!==null)clearTimeout(hold);hold=null;held=null;};
  btn.addEventListener('pointerdown',(e)=>{
    if(!['field','dungeon'].includes(D.app?.mode))return;
    e.preventDefault();e.stopImmediatePropagation();cancel();
    if(open){close();long=true;return;}
    held=e.pointerId;long=false;try{btn.setPointerCapture(e.pointerId);}catch(er){}
    hold=setTimeout(()=>{hold=null;long=true;openRadial();},400);
  },true);
  btn.addEventListener('pointerup',e=>{if(held!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();cancel();if(!long)fire('class');},true);
  btn.addEventListener('pointercancel',cancel,true);
  btn.addEventListener('lostpointercapture',cancel,true);
  btn.addEventListener('contextmenu',e=>e.preventDefault());
  btn.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();if(e.detail===0)fire('class');},true);
  document.addEventListener('pointerdown', (e) => {
    if (!open) return;
    if (wrap && wrap.contains(e.target)) return;
    close();
  }, true);
  document.addEventListener('click', (e) => {
    if (!open || !wrap) return;
    const it = e.target.closest('[data-v101-rad]'); if (!it) return;
    e.preventDefault(); e.stopPropagation();
    if (it.classList.contains('off')) { close(); return; }
    fire(it.getAttribute('data-v101-rad')); close();
  }, true);
})();

/* ================================================================ 9) NPC·카페 말풍선 초상화 칩 (원형 portrait-ring) */
try {
  const _bubbleAt = UI.bubbleAt;
  if (_bubbleAt) {
    UI.bubbleAt = function(text, x, y, z, cam, dur){
      const r = _bubbleAt.apply(this, arguments);
      try {
        /* v51(#48935): 던전 몹 말풍선에는 대표 펫 초상화 칩을 붙이지 않는다 */
        if (D.app && D.app.mode === 'dungeon') return r;
        const layer = $('#emoteLayer'); const el = layer && layer.lastElementChild;
        if (el && el.classList.contains('bubble3d') && !el.querySelector('.v101-say-chip')) {
          let purl = ''; try { const lk = D.leader(); purl = lk && W.portrait ? W.portrait(lk.key) : ''; } catch (e) {}
          /* v83: 초상화 없는 빈 칩(24px 빈 원)이 말풍선을 부풀리던 문제 — 초상화가 있을 때만 칩 삽입 */
          if (purl) { el.insertAdjacentHTML('afterbegin', '<i class="v101-say-chip"><img src="' + purl + '" alt=""></i>'); el.classList.add('v101-say', 'has-chip'); }
        }
      } catch (e) {}
      return r;
    };
  }
} catch (e) {}

/* ================================================================ 10) v10.1: 테트리스 HUD 표시 목록 확장 */
try {
  const V96 = D.V96;
  if (V96) {
    const HUD_IDS = ['rushHud', 'petdokuHud', 'survivalHud', 'match3Hud', 'suikaHud', 'moleHud', 'bungeoHud', 'blockHud', 'arrowHud', 'potionHud', 'helixHud', 'tidyHud', 'tileHud', 'tetrisHud'];
    V96.visibleHud = function(id){ HUD_IDS.forEach(h => { const e = document.getElementById(h); if (e) e.classList.toggle('on', h === id); }); };
    const _showUI = UI.arcade && UI.arcade.showGameUI;
    if (UI.arcade && typeof _showUI === 'function') {
      UI.arcade.showGameUI = function(gameId){
        _showUI.apply(this, arguments);
        try { const hm = { blockblast: 'blockHud', potionsort: 'potionHud', tileking: 'tileHud', tetris: 'tetrisHud' }; V96.visibleHud(hm[gameId] || (gameId + 'Hud')); } catch (e) {}
        try { const rr = document.querySelector('#v101Radial'); if (rr && rr.classList.contains('on')) { rr.classList.remove('on', 'fan'); rr.setAttribute('aria-hidden', 'true'); } } catch (e) {}
      };
    }
  }
} catch (e) {}

/* ================================================================ 11) (43230) 매치-3 — 목표·점수 한 줄 flex + FEVER 바는 아래 흐름에 (겹침 0) */
(function(){
  const hud = document.getElementById('match3Hud'); if (!hud) return;
  const goals = hud.querySelector('#m3Goals'), score = hud.querySelector('.m3-scorebar'), fever = hud.querySelector('#m3FeverBar'), wrap = hud.querySelector('.m3-wrap');
  if (!goals || !score || !wrap) return;
  let row = document.getElementById('v101M3Row');
  if (!row) { row = document.createElement('div'); row.id = 'v101M3Row'; hud.insertBefore(row, goals); }
  if (goals.parentNode !== row) row.appendChild(goals);
  if (score.parentNode !== row) row.appendChild(score);
  if (fever && fever.previousElementSibling !== row) hud.insertBefore(fever, wrap);
})();

/* ================================================================ 12) (#43210) 결투장 공격·기술·회피 — 버튼별 독립 pointerId 로 pointerdown 즉시 발동 (이동 중에도 OK) */
(function(){
  const W = D.W, UIa = D.UI, D0 = D;
  const buzz = (ms) => { try { if (D0.game && D0.game.settings && D0.game.settings.vibration === false) return; if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
  const click = () => { try { if (window.GameAudio && GameAudio.uiClick) GameAudio.uiClick(); } catch (e) {} };
  const bind = (sel, fn) => {
    const el = document.querySelector(sel); if (!el || el.__v101pt) return; el.__v101pt = true;
    el.addEventListener('pointerdown', (e) => {
      if (el.disabled) return;
      if (e.button != null && e.button !== 0) return;
      el.__v101t = performance.now(); el.__v101pid = e.pointerId || 1;
      try { e.preventDefault(); } catch (er) {}
      try { fn(el, e); } catch (er) { console.warn('[v101 arena btn]', sel, er); }
    }, { passive: false });
    /* 같은 탭에서 이어지는 click 은 중복 발동 금지 (450ms) */
    el.addEventListener('click', (e) => {
      if (performance.now() - (el.__v101t || 0) < 450) { try { e.preventDefault(); e.stopImmediatePropagation(); } catch (er) {} }
    }, true);
  };
  bind('#arenaAttack', () => { const r = W.arenaAttack && W.arenaAttack(); if (r && r.ok) { click(); buzz(r.hit ? 16 : 6); } UIa.updateArenaSkillUI && UIa.updateArenaSkillUI(); });
  bind('#arenaSkill', () => { const r = W.arenaSkill && W.arenaSkill(); if (r && r.ok) { UIa.toast && UIa.toast('★ ' + r.name + '!', 'good'); buzz(30); } else if (r && r.reason === 'gauge') { UIa.toast && UIa.toast('기술 게이지 ' + Math.round((r.gauge || 0) * 100) + '% — 공격으로 채우세요!', 'warn'); } UIa.updateArenaSkillUI && UIa.updateArenaSkillUI(); });
  bind('#arenaRush', () => { const r = W.arenaRush && W.arenaRush(); if (r && r.ok) { click(); buzz(12); if (r.perfect) UIa.toast && UIa.toast('PERFECT COUNTER! 2× 피해!', 'good'); } });
  bind('#arenaDash', () => { if (W.arenaDash && W.arenaDash()) { click(); buzz(12); } });
  bind('#arenaHeal', () => { if (W.arenaHeal && W.arenaHeal()) { click(); buzz(12); } });
  bind('#arenaSwap', () => { if (W.arenaSwap && W.arenaSwap()) { UIa.renderArenaBattle && UIa.renderArenaBattle(true); click(); buzz(12); } });
})();

})(window.CPL);

;

/* ─── [5/6] petland-content.js ─── */
/* CPL P1 — read-only registry over the existing registered game content.
   Legacy registries still own gameplay. New designs are proposals, never live grants. */
(function(D){
'use strict';
if (!D) return;
const fields = Object.freeze({
  rush:'rushStage', petdoku:'petdokuStage', survival:'survivalStage', match3:'match3Stage',
  suika:'suikaStage', mole:'moleStage', bungeo:'bungeoStage', blockblast:'blockStage',
  arrow:'busjamStage', potionsort:'potionStage', helix:'helixStage', tidy:'tidyStage',
  tileking:'tileKingStage', tetris:'tetrisStage'
});
const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze); Object.freeze(value);
  }
  return value;
};
const rows = (order, definitions) => (order || []).map(id => ({id, definition:clone((definitions || {})[id])}));
function itemKey(kind,id){ return kind+':'+id; }
function snapshot(){
  const items=[];
  for(const e of D.EQUIPS || []) items.push({key:itemKey('gear',e.id),kind:'gear',id:e.id,name:e.ko,rarity:{namespace:'equipment',id:e.rarity},definition:clone(e),tradeStatus:'legacy-not-listed'});
  for(const f of D.FURNITURE || []) items.push({key:itemKey('furn',f.id),kind:'furn',id:f.id,name:f.ko,rarity:null,definition:clone(f),tradeStatus:'legacy-market'});
  for(const id of D.DISH_ORDER || []){const d=D.DISHES[id]; if(d) items.push({key:itemKey('dish',id),kind:'dish',id,name:d.ko,rarity:null,definition:clone(d),tradeStatus:'legacy-market'});}
  for(const key of D.PET_KEYS || []){const p=D.PETS[key]; if(p)items.push({key:itemKey('pet',key),kind:'pet',id:key,name:p.ko,rarity:{namespace:'pet',id:p.rarity},definition:clone(p),tradeStatus:'not-enabled'});}
  return freeze({
    contentVersion:D.VERSION,saveVersion:D.SAVE_VERSION,saveKey:D.SAVE_KEY,
    classes:rows(D.HERO_ORDER,D.HERO_CLASSES),
    pets:rows(D.PET_KEYS,D.PETS),petColors:clone(D.PET_COLORS || []),
    games:rows(D.ARCADE_GAME_ORDER,D.ARCADE_GAMES).map(g=>({...g,stageFunction:fields[g.id],stageCount:D.ARCADE_STAGES})),
    items, story:clone(D.STORY || []), cups:clone(D.CUPS || []),
    rarityNamespaces:{pet:clone(D.RARITY_ORDER || []),equipment:[...new Set((D.EQUIPS || []).map(e=>e.rarity))]}
  });
}
function stage(id,n){
  const fn = Object.prototype.hasOwnProperty.call(fields,id) && fields[id];
  if (!fn || typeof D[fn] !== 'function' || !Number.isInteger(n) || n<1 || n>D.ARCADE_STAGES) return null;
  return freeze(clone(D[fn](n)));
}
function validate(){
  const data=snapshot(),errors=[],warnings=[];
  const unique=(label,ids)=>{if(new Set(ids).size!==ids.length)errors.push(label+' duplicate ID');};
  for(const kind of ['classes','pets','games']){
    unique(kind,data[kind].map(r=>r.id));
    for(const r of data[kind])if(!r.definition)errors.push(kind+' missing '+r.id);
  }
  unique('items',data.items.map(i=>i.key));
  unique('story',data.story.map(s=>s.id));
  const classes=new Set(data.classes.map(c=>c.id)),games=new Set(data.games.map(g=>g.id));
  for(const g of data.games){
    if(!g.stageFunction || typeof D[g.stageFunction]!=='function')errors.push('missing stage function '+g.id);
    if(g.stageCount!==30)warnings.push('stage count '+g.id+' '+g.stageCount);
  }
  for(const c of classes){
    const gear=data.items.filter(i=>i.kind==='gear'&&i.definition.cls===c);
    for(const suffix of ['w0','w1','w2','s0','s1'])if(!gear.some(i=>i.id===c+'_'+suffix))errors.push('missing equipment '+c+'_'+suffix);
  }
  for(const item of data.items){
    const d=item.definition;
    if(item.kind==='gear'&&!classes.has(d.cls))errors.push('invalid gear class '+item.id);
    if(item.kind==='pet'&&!data.rarityNamespaces.pet.includes(d.rarity))errors.push('invalid pet rarity '+item.id);
    if(item.kind==='furn'&&d.limited&&!games.has(d.limited))errors.push('unknown limited source '+item.id);
  }
  return freeze({ok:errors.length===0,errors,warnings,counts:{classes:data.classes.length,pets:data.pets.length,petVariants:data.pets.length*data.petColors.length,games:data.games.length,stages:data.games.reduce((s,g)=>s+(g.stageCount||0),0),items:data.items.length,story:data.story.length,cups:data.cups.length}});
}
D.Content=Object.freeze({snapshot,stage,validate});
})(window.CPL);

;

/* ─── [6/6] petland-campaign.js ─── */
/* P1-13 campaign planning registry — read only. Never grants rewards or unlocks future levels. */
(function(D){
'use strict';
const ids=['rush','petdoku','survival','match3','suika','mole','bungeo','blockblast','arrow','potionsort','helix','tidy','tileking','tetris'];
const regions=[
 ['forest','첫 친구의 숲','잃어버린 길잡이 조각을 찾아 마을에 첫 축제를 연다.'],
 ['snow','눈꽃 고개','얼어붙은 보급로를 열고 눈꽃 주민을 돕는다.'],
 ['desert','태양의 시장','길을 잃은 상단과 희귀 재료를 구하러 간다.'],
 ['volcano','불꽃 대장간','꺼져 가는 대장간을 되살리고 용암 수호자의 시험에 도전한다.'],
 ['swamp','속삭이는 늪','수몰된 옛 기록을 발견하고 주민의 오해를 푼다.'],
 ['sky','별구름 성채','잃어버린 기억의 종을 되찾고 하늘 다리를 연결한다.'],
 ['forest','봄빛 재건 축제','돌아온 주민과 새로운 마을을 세운다.'],
 ['snow','극야의 탐험','별빛이 사라진 밤의 길을 밝힌다.'],
 ['volcano','붉은 달 원정','불꽃과 서리의 균형을 되돌린다.'],
 ['sky','큐브별 대축제','모든 지역의 주민을 연결하고 축제를 완성한다.']
];
const games={
rush:['성문 전령','달리기·병력 증감·충돌','전령 휘장 조각','세 갈래 게이트, 갑옷 해골, 장애물 리듬','게이트 통과 파동, 병력 합류 팝, 무거운 충돌','경비대장이 지름길을 자꾸 막다른 길로 안내한다.'],
petdoku:['기억의 유적','드래그·논리 배치·정답 확정','기억의 문양석','색 영역, 잠긴 단서, 복합 영역','정답 스냅, 짧은 종소리, 오답은 작은 탄성','지도 연구원의 지도는 항상 거꾸로 들려 있다.'],
survival:['숲의 수호대','회피·실탄 명중·무기 진화','수호 결정','방패 적, 추적자, 보스 예고와 패턴 변주','실제 충돌에 강한 저역, 피격 반동, 진화 폭발','숲 수호대가 치즈 냄새에 홀린 해골을 돌려보낸다.'],
match3:['별빛 디저트 공방','교환·낙하·연쇄 폭발','별빛 설탕','얼음층, 자물쇠, 포장 상자, 배달 목표','연쇄 피치 상승, 로켓 궤적, 폭탄 충격파','카페 주인이 별빛 설탕 대신 소금을 넣었다!'],
suika:['햇살 과수원','낙하·물리 합체·공간 전략','황금 씨앗','크기 변화, 경계선, 씨앗 목표, 특별 상자','말랑한 충돌, 압축·복원, 거대 펫 탄생','과수원의 큐브 수박이 자기보다 작은 농부를 굴린다.'],
mole:['두더지 광산','탭·반응·표적 구별','반짝 광석','갑옷 해골, 페이크, 황금 펫, 폭탄 예고','망치 접촉, 탄성 반동, 황금 타격 보너스','해골이 헬멧을 두 겹 쓰고 몰래 나타난다.'],
bungeo:['따끈한 붕어빵 가게','붓기·뒤집기·익힘·주문','별밀가루','VIP, 속 재료 요구, 복합 주문, 온도 관리','철판 찰칵, 뽀글, 봉투 사각, 완벽 굽기 반짝','곰 손님이 자신의 얼굴 모양 붕어빵을 주문한다.'],
blockblast:['보석 건축 공방','블록 드래그·스냅·라인 제거','건축 보석','다중 라인, 석재 장애물, 제한 블록, 목표 문양','묵직한 스냅, 줄 폭발, 깨끗한 보드 보너스','장인이 집을 지으려다가 커다란 의자를 쌓았다.'],
arrow:['마을 셔틀 정류장','차량 경로·색 승객·탑승','여행 승차권','좌석 조합, 색 순서, 좁은 차로, 우선 승객','차량 출발, 발걸음, 탑승 바운스, 귀여운 경적','펭귄 손님이 계절이 다른 마을로 잘못 탔다.'],
potionsort:['연금술 공방','액체 이동·색 정렬·완성','연금 결정','다층 용량, 막힌 병, 추가 병, 이동 예산','유리 따각, 액체 흐름, 코르크 펑','연금술사가 투명 포션을 찾다가 자기 병을 잃는다.'],
helix:['하늘 풍차 탑','회전·낙하·연속 통과','바람 결정','반동, 이동 장애물, 약한 발판, 위험 구간','낙하 휘잉, 바운스, 파이어 슬램 저역','풍차 관리인이 바람 대신 재채기로 풍차를 돌린다.'],
tidy:['펫 하숙집','집기·분류·수납 콤보','수납 목재','혼합 물품, 좁은 트레이, 특별 상자, 숨은 물건','물건별 가벼운 접촉, 수납 딱, 완성 정리 파동','토끼 손님이 당근을 옷장에 숨겨 놓았다.'],
tileking:['고대 도감 보관소','타일 선택·트레이·3매치','도감 파편','다층 쌓임, 얼음, 연결 타일, 트레이 제한','타일 탁, 삼중 매치 연쇄, 도감 복원','고대 도감에서 펫이 하품하는 그림만 자꾸 나온다.'],
tetris:['별빛 벽돌 공방','회전·낙하·라인 전략','성채 벽돌','장애 행, 목표 행, 제한 블록, 속도 구간','착지 묵직, 라인 파열, 다중 라인 강한 음색','성채 벽이 너무 높아져 주민이 작은 사다리를 빌린다.']
};
function info(id,n,progress={}){
 if(!ids.includes(id)||!Number.isInteger(n)||n<1||n>300)return null;
 const chapter=Math.floor((n-1)/30), position=(n-1)%30+1, [biome,title,story]=regions[chapter];
 const liveCap=Math.max(0,Math.min(300,Number(D.ARCADE_STAGES)||30));
 const stars=progress.stars||{};const bestCleared=Object.keys(stars).filter(k=>Number.isInteger(+k)&&+k>=1&&+k<=liveCap&&+stars[k]>0).reduce((m,k)=>Math.max(m,+k),0);
 const available=n<=liveCap&&n<=bestCleared+1;
 const milestone=position===30?'chapter':position===20?'event':position%10===0?'special':position%5===0?'supply':'stage';
 return {id:`${id}:stage:${n}`,game:id,stage:n,chapter:chapter+1,position,biome,title,story,milestone,planned:n>liveCap,available,stars:Math.max(0,Math.min(3,+stars[n]||0)),x:[.50,.26,.20,.36,.68,.79,.65,.39,.23,.50][(position-1)%10],y:(position-1)*112+65,rewardPreview:milestone==='chapter'?'지역 도감·한정 외형 후보':milestone==='event'?'상점 또는 이벤트 후보':milestone==='special'?'전용 부스터 후보':milestone==='supply'?'재료 상자 후보':null};
}
function page(id,chapter,progress){if(!Number.isInteger(chapter)||chapter<1||chapter>10||!ids.includes(id))return [];return Array.from({length:30},(_,i)=>info(id,(chapter-1)*30+i+1,progress));}
function profile(id){return ids.includes(id)?{id,place:games[id][0],loop:games[id][1],material:games[id][2],challenge:games[id][3],feedback:games[id][4],humor:games[id][5]}:null;}
D.Campaign=Object.freeze({ids:Object.freeze(ids.slice()),targetPerGame:300,info,page,profile,chapters:()=>regions.map((a,i)=>({chapter:i+1,biome:a[0],title:a[1],story:a[2]}))});
})(window.CPL=window.CPL||{});

;
