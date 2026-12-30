/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.8 — 본게임 메인 타이틀 로고 + 오락실 목록형 허브 (v9.8-A)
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
  rush:       { short: '펫 러시',           tag: '게이트 돌파', icon: 'bolt' },
  petdoku:    { short: '펫도쿠',            tag: '숫자 퍼즐',   icon: 'choco' },
  survival:   { short: '펫 서바이벌',       tag: '3분·10분·무한', icon: 'aura' },
  match3:     { short: '매치-3',            tag: '캔디 퍼즐',   icon: 'candy' },
  mole:       { short: '두더지 팡!',        tag: '순발력',      icon: 'mallet' },
  bungeo:     { short: '붕어빵 타이쿤',     tag: '요리 타이쿤', icon: 'flame' },
  blockblast: { short: '블럭 블라스트',     tag: '보석 블록',   icon: 'box' },
  arrow:      { short: '애로우 이스케이프', tag: '탈출 퍼즐',   icon: 'next' },
  potionsort: { short: '포션 소트',         tag: '색 정렬',     icon: 'luck' },
  helix:      { short: '헬릭스 점프',       tag: '타워 액션',   icon: 'spin' },
  tidy:       { short: '정리 하우스',       tag: '수납 정리',   icon: 'home' },
  tileking:   { short: '타일 킹',           tag: '타일 매치',   icon: 'crown' }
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
V98.LOGO_SVG = `<svg class="title-wordmark v98-logo" viewBox="0 0 760 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="CUBE PET LAND 큐브 펫 랜드"><defs><linearGradient id="v98Badge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#63CFFF"/><stop offset="0.42" stop-color="#2384FF"/><stop offset="1" stop-color="#143CBA"/></linearGradient><radialGradient id="v98Glow" cx="0.5" cy="0.28" r="0.62"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.38"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient><linearGradient id="v98Cube" gradientUnits="userSpaceOnUse" x1="0" y1="108" x2="0" y2="200"><stop offset="0" stop-color="#C9F4FF"/><stop offset="0.35" stop-color="#56C8FF"/><stop offset="0.72" stop-color="#1F9BFF"/><stop offset="1" stop-color="#1263E0"/></linearGradient><linearGradient id="v98Pet" gradientUnits="userSpaceOnUse" x1="0" y1="108" x2="0" y2="200"><stop offset="0" stop-color="#E6FFA8"/><stop offset="0.38" stop-color="#6BEE7C"/><stop offset="0.75" stop-color="#22C766"/><stop offset="1" stop-color="#0E9E50"/></linearGradient><linearGradient id="v98Land" gradientUnits="userSpaceOnUse" x1="0" y1="228" x2="0" y2="360"><stop offset="0" stop-color="#FFF8A6"/><stop offset="0.36" stop-color="#FFD62E"/><stop offset="0.72" stop-color="#FFA114"/><stop offset="1" stop-color="#FF7A00"/></linearGradient><linearGradient id="v98Ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF86C6"/><stop offset="0.5" stop-color="#FF3D9C"/><stop offset="1" stop-color="#D2126F"/></linearGradient><clipPath id="v98BurstClip"><path d="M362.5 39.3 Q380.0 16.0 397.5 39.3 L418.5 67.3 Q438.3 93.7 470.4 74.8 L504.4 54.7 Q532.7 38.0 535.9 63.3 L539.7 93.6 Q543.4 122.3 581.4 114.6 L621.6 106.4 Q655.2 99.6 643.5 121.8 L629.4 148.6 Q616.1 173.8 652.5 178.8 L691.0 184.2 Q723.2 188.6 698.8 203.4 L669.6 221.2 Q642.0 238.0 669.6 254.8 L698.8 272.6 Q723.2 287.4 691.0 291.8 L652.5 297.2 Q616.1 302.2 629.4 327.4 L643.5 354.2 Q655.2 376.4 621.6 369.6 L581.4 361.4 Q543.4 353.7 539.7 382.4 L535.9 412.7 Q532.7 438.0 504.4 421.3 L470.4 401.2 Q438.3 382.3 418.5 408.7 L397.5 436.7 Q380.0 460.0 362.5 436.7 L341.5 408.7 Q321.7 382.3 289.6 401.2 L255.6 421.3 Q227.3 438.0 224.1 412.7 L220.3 382.4 Q216.6 353.7 178.6 361.4 L138.4 369.6 Q104.8 376.4 116.5 354.2 L130.6 327.4 Q143.9 302.2 107.5 297.2 L69.0 291.8 Q36.8 287.4 61.2 272.6 L90.4 254.8 Q118.0 238.0 90.4 221.2 L61.2 203.4 Q36.8 188.6 69.0 184.2 L107.5 178.8 Q143.9 173.8 130.6 148.6 L116.5 121.8 Q104.8 99.6 138.4 106.4 L178.6 114.6 Q216.6 122.3 220.3 93.6 L224.1 63.3 Q227.3 38.0 255.6 54.7 L289.6 74.8 Q321.7 93.7 341.5 67.3 Z"/></clipPath><clipPath id="v98Top1"><rect x="60" y="107" width="650" height="38"/></clipPath><clipPath id="v98Bot1"><rect x="60" y="168" width="650" height="32"/></clipPath><clipPath id="v98Top2"><rect x="110" y="226" width="560" height="50"/></clipPath><clipPath id="v98Bot2"><rect x="110" y="316" width="560" height="44"/></clipPath><pattern id="v98Dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="4.4" fill="#1A1C20"/></pattern></defs><g transform="translate(10,13)"><path d="M362.5 39.3 Q380.0 16.0 397.5 39.3 L418.5 67.3 Q438.3 93.7 470.4 74.8 L504.4 54.7 Q532.7 38.0 535.9 63.3 L539.7 93.6 Q543.4 122.3 581.4 114.6 L621.6 106.4 Q655.2 99.6 643.5 121.8 L629.4 148.6 Q616.1 173.8 652.5 178.8 L691.0 184.2 Q723.2 188.6 698.8 203.4 L669.6 221.2 Q642.0 238.0 669.6 254.8 L698.8 272.6 Q723.2 287.4 691.0 291.8 L652.5 297.2 Q616.1 302.2 629.4 327.4 L643.5 354.2 Q655.2 376.4 621.6 369.6 L581.4 361.4 Q543.4 353.7 539.7 382.4 L535.9 412.7 Q532.7 438.0 504.4 421.3 L470.4 401.2 Q438.3 382.3 418.5 408.7 L397.5 436.7 Q380.0 460.0 362.5 436.7 L341.5 408.7 Q321.7 382.3 289.6 401.2 L255.6 421.3 Q227.3 438.0 224.1 412.7 L220.3 382.4 Q216.6 353.7 178.6 361.4 L138.4 369.6 Q104.8 376.4 116.5 354.2 L130.6 327.4 Q143.9 302.2 107.5 297.2 L69.0 291.8 Q36.8 287.4 61.2 272.6 L90.4 254.8 Q118.0 238.0 90.4 221.2 L61.2 203.4 Q36.8 188.6 69.0 184.2 L107.5 178.8 Q143.9 173.8 130.6 148.6 L116.5 121.8 Q104.8 99.6 138.4 106.4 L178.6 114.6 Q216.6 122.3 220.3 93.6 L224.1 63.3 Q227.3 38.0 255.6 54.7 L289.6 74.8 Q321.7 93.7 341.5 67.3 Z" fill="#1A1C20" stroke="#1A1C20" stroke-width="16" stroke-linejoin="round"/></g><path d="M362.5 39.3 Q380.0 16.0 397.5 39.3 L418.5 67.3 Q438.3 93.7 470.4 74.8 L504.4 54.7 Q532.7 38.0 535.9 63.3 L539.7 93.6 Q543.4 122.3 581.4 114.6 L621.6 106.4 Q655.2 99.6 643.5 121.8 L629.4 148.6 Q616.1 173.8 652.5 178.8 L691.0 184.2 Q723.2 188.6 698.8 203.4 L669.6 221.2 Q642.0 238.0 669.6 254.8 L698.8 272.6 Q723.2 287.4 691.0 291.8 L652.5 297.2 Q616.1 302.2 629.4 327.4 L643.5 354.2 Q655.2 376.4 621.6 369.6 L581.4 361.4 Q543.4 353.7 539.7 382.4 L535.9 412.7 Q532.7 438.0 504.4 421.3 L470.4 401.2 Q438.3 382.3 418.5 408.7 L397.5 436.7 Q380.0 460.0 362.5 436.7 L341.5 408.7 Q321.7 382.3 289.6 401.2 L255.6 421.3 Q227.3 438.0 224.1 412.7 L220.3 382.4 Q216.6 353.7 178.6 361.4 L138.4 369.6 Q104.8 376.4 116.5 354.2 L130.6 327.4 Q143.9 302.2 107.5 297.2 L69.0 291.8 Q36.8 287.4 61.2 272.6 L90.4 254.8 Q118.0 238.0 90.4 221.2 L61.2 203.4 Q36.8 188.6 69.0 184.2 L107.5 178.8 Q143.9 173.8 130.6 148.6 L116.5 121.8 Q104.8 99.6 138.4 106.4 L178.6 114.6 Q216.6 122.3 220.3 93.6 L224.1 63.3 Q227.3 38.0 255.6 54.7 L289.6 74.8 Q321.7 93.7 341.5 67.3 Z" fill="url(#v98Badge)" stroke="#1A1C20" stroke-width="14" stroke-linejoin="round"/><g clip-path="url(#v98BurstClip)"><rect x="0" y="0" width="760" height="480" fill="url(#v98Glow)"/><g fill="#FFFFFF" opacity="0.13">M380 238 L1079 215 L1079 266 ZM380 238 L1065 330 L1043 379 ZM380 238 L1004 438 L963 482 ZM380 238 L900 533 L843 569 ZM380 238 L761 608 L691 633 ZM380 238 L596 658 L518 671 ZM380 238 L417 679 L336 679 ZM380 238 L234 670 L157 656 ZM380 238 L62 631 L-7 606 ZM380 238 L-88 566 L-145 530 ZM380 238 L-207 478 L-247 434 ZM380 238 L-286 374 L-306 325 ZM380 238 L-319 261 L-319 210 ZM380 238 L-305 146 L-283 97 ZM380 238 L-244 38 L-203 -6 ZM380 238 L-140 -57 L-83 -93 ZM380 238 L-1 -132 L69 -157 ZM380 238 L164 -182 L242 -195 ZM380 238 L343 -203 L424 -203 ZM380 238 L526 -194 L603 -180 ZM380 238 L698 -155 L767 -130 ZM380 238 L848 -90 L905 -54 ZM380 238 L967 -2 L1007 42 ZM380 238 L1046 102 L1066 151 Z</g><g fill="url(#v98Dots)" opacity="0.30"><rect x="28" y="22" width="190" height="150"/><rect x="544" y="316" width="200" height="150"/></g></g><path d="M362.5 39.3 Q380.0 16.0 397.5 39.3 L418.5 67.3 Q438.3 93.7 470.4 74.8 L504.4 54.7 Q532.7 38.0 535.9 63.3 L539.7 93.6 Q543.4 122.3 581.4 114.6 L621.6 106.4 Q655.2 99.6 643.5 121.8 L629.4 148.6 Q616.1 173.8 652.5 178.8 L691.0 184.2 Q723.2 188.6 698.8 203.4 L669.6 221.2 Q642.0 238.0 669.6 254.8 L698.8 272.6 Q723.2 287.4 691.0 291.8 L652.5 297.2 Q616.1 302.2 629.4 327.4 L643.5 354.2 Q655.2 376.4 621.6 369.6 L581.4 361.4 Q543.4 353.7 539.7 382.4 L535.9 412.7 Q532.7 438.0 504.4 421.3 L470.4 401.2 Q438.3 382.3 418.5 408.7 L397.5 436.7 Q380.0 460.0 362.5 436.7 L341.5 408.7 Q321.7 382.3 289.6 401.2 L255.6 421.3 Q227.3 438.0 224.1 412.7 L220.3 382.4 Q216.6 353.7 178.6 361.4 L138.4 369.6 Q104.8 376.4 116.5 354.2 L130.6 327.4 Q143.9 302.2 107.5 297.2 L69.0 291.8 Q36.8 287.4 61.2 272.6 L90.4 254.8 Q118.0 238.0 90.4 221.2 L61.2 203.4 Q36.8 188.6 69.0 184.2 L107.5 178.8 Q143.9 173.8 130.6 148.6 L116.5 121.8 Q104.8 99.6 138.4 106.4 L178.6 114.6 Q216.6 122.3 220.3 93.6 L224.1 63.3 Q227.3 38.0 255.6 54.7 L289.6 74.8 Q321.7 93.7 341.5 67.3 Z" fill="none" stroke="#FFFFFF" stroke-opacity="0.30" stroke-width="5" stroke-linejoin="round" transform="translate(380 238) scale(0.935) translate(-380 -238)"/><g transform="translate(100 100) rotate(-14) scale(1.42)"><g stroke="#1A1C20" stroke-width="7.5" stroke-linejoin="round"><path d="M0 -34 L32 -17 L0 0 L-32 -17 Z" fill="#FFF6A8"/><path d="M-32 -17 L0 0 L0 36 L-32 19 Z" fill="#29B6FF"/><path d="M32 -17 L0 0 L0 36 L32 19 Z" fill="#1B8FE0"/><circle cx="-15" cy="13" r="5" fill="#1A1C20" stroke="none"/><circle cx="15" cy="13" r="5" fill="#1A1C20" stroke="none"/><path d="M-8 22 Q0 29 8 22" fill="none" stroke-width="4.6" stroke-linecap="round"/></g><g stroke="#1A1C20" stroke-width="6" stroke-linejoin="round"><path d="M-24 -42 L-28 -66 L-11 -54 L0 -74 L11 -54 L28 -66 L24 -42 Z" fill="#FFD22B"/><circle cx="0" cy="-50" r="4.5" fill="#FF3D9C" stroke-width="4"/></g></g><g font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" font-weight="800"><g transform="translate(10,12)" fill="#1A1C20" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,22)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,20)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,18)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,16)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,14)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,12)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,10)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,8)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,6)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,4)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(0,2)" fill="#0B3F9A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g fill="url(#v98Cube)" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g clip-path="url(#v98Top1)" fill="#FFFFFF" opacity=".36"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g clip-path="url(#v98Bot1)" fill="#082E73" opacity=".22"><text x="154.6" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-7 154.6 153.8)">C</text><text x="227.0" y="188.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 227.0 145.8)">U</text><text x="304.4" y="200.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 304.4 157.8)">B</text><text x="372.9" y="192.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(4 372.9 149.8)">E</text></g><g transform="translate(10,12)" fill="#1A1C20" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,22)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,20)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,18)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,16)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,14)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,12)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,10)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,8)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,6)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,4)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(0,2)" fill="#0A6B3A" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g fill="url(#v98Pet)" stroke="#1A1C20" stroke-width="20" stroke-linejoin="round" paint-order="stroke"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g clip-path="url(#v98Top1)" fill="#FFFFFF" opacity=".36"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g clip-path="url(#v98Bot1)" fill="#064A27" opacity=".22"><text x="470.4" y="202.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-4 470.4 159.8)">P</text><text x="539.5" y="190.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(3 539.5 147.8)">E</text><text x="604.8" y="196.0" font-size="128" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 604.8 153.8)">T</text></g><g transform="translate(10,12)" fill="#1A1C20" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,26)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,24)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,22)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,20)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,18)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,16)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,14)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,12)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,10)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,8)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,6)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,4)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g transform="translate(0,2)" fill="#C25400" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g fill="url(#v98Land)" stroke="#1A1C20" stroke-width="26" stroke-linejoin="round" paint-order="stroke"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g clip-path="url(#v98Top2)" fill="#FFFFFF" opacity=".36"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g><g clip-path="url(#v98Bot2)" fill="#8A3200" opacity=".22"><text x="199.8" y="356.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-5 199.8 294.6)">L</text><text x="300.3" y="348.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(2 300.3 286.6)">A</text><text x="424.0" y="360.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(-2 424.0 298.6)">N</text><text x="543.0" y="350.0" font-size="186" font-family="'Luckiest Guy','Fredoka','Jua',sans-serif" text-anchor="middle" transform="rotate(5 543.0 288.6)">D</text></g></g><g transform="translate(238 64) scale(1.0)"><path d="M0 -24 L6.5 -6.5 L24 0 L6.5 6.5 L0 24 L-6.5 6.5 L-24 0 L-6.5 -6.5 Z" fill="#FFE24A" stroke="#1A1C20" stroke-width="5.5" stroke-linejoin="round"/></g><g transform="translate(676 122) scale(0.88)"><path d="M0 -24 L6.5 -6.5 L24 0 L6.5 6.5 L0 24 L-6.5 6.5 L-24 0 L-6.5 -6.5 Z" fill="#3DE0FF" stroke="#1A1C20" stroke-width="5.5" stroke-linejoin="round"/></g><g transform="translate(84 268) scale(0.72)"><path d="M0 -24 L6.5 -6.5 L24 0 L6.5 6.5 L0 24 L-6.5 6.5 L-24 0 L-6.5 -6.5 Z" fill="#FF86C6" stroke="#1A1C20" stroke-width="5.5" stroke-linejoin="round"/></g><g transform="translate(646 300) rotate(16) scale(1.12)" fill="#2FE69D" stroke="#1A1C20" stroke-width="6.5" stroke-linejoin="round"><ellipse cx="4" cy="-28" rx="9" ry="12"/><ellipse cx="24" cy="-21" rx="9" ry="12"/><ellipse cx="-16" cy="-21" rx="9" ry="12"/><ellipse cx="-34" cy="-9" rx="8" ry="11"/><path d="M-20 22c-18-8-22-30-4-38 8-4 16-2 24-2s16-2 24 2c18 8 14 30-4 38-10 5-30 5-40 0z"/></g><g transform="translate(380 436)"><g transform="translate(0 7)" fill="#1A1C20" stroke="#1A1C20" stroke-width="9" stroke-linejoin="round"><path d="M-128 -21 L-186 -21 L-162 0 L-186 21 L-128 21 Z"/><path d="M128 -21 L186 -21 L162 0 L186 21 L128 21 Z"/><rect x="-156" y="-29" width="312" height="58" rx="29"/></g><g fill="#C4126F" stroke="#1A1C20" stroke-width="9" stroke-linejoin="round"><path d="M-128 -21 L-186 -21 L-162 0 L-186 21 L-128 21 Z"/><path d="M128 -21 L186 -21 L162 0 L186 21 L128 21 Z"/></g><rect x="-156" y="-29" width="312" height="58" rx="29" fill="url(#v98Ribbon)" stroke="#1A1C20" stroke-width="9"/><rect x="-140" y="-23" width="280" height="11" rx="5.5" fill="#FFFFFF" opacity="0.30"/><text x="0" y="15" font-size="43" font-family="'Jua','Jalnan',sans-serif" text-anchor="middle" fill="#FFFFFF" stroke="#1A1C20" stroke-width="9" stroke-linejoin="round" paint-order="stroke" letter-spacing="1">큐브 펫 랜드</text></g></svg>`;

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
    ko: '아쿠아 먹방', place: '산호초 바다', deep: '#0B4A6B', accent: '#12A6D8',
    bg: 'assets/artpack/backgrounds/aquarium.webp',
    icon: 'assets/icons/chibi/128/fish_cute.png',
    /* v132: 아쿠아·바다 소품 4종을 치비 PNG 로 통일 (진주 조개 · 산호 보석 · 불가사리 · 아기 문어)
       v133: 해양 치비 8종(fish8) 추가 — 허브 소품 8종(기존 4 + 흰동가리·복어·아기 바다거북·꽃게), 로드맵 pool 에 8종 전부 */
    props: ['assets/icons/chibi/128/pearl_shell.png', 'assets/icons/chibi/128/coral_gem.png', 'assets/icons/chibi/128/starfish_cute.png', 'assets/icons/chibi/128/baby_octopus.png', 'assets/icons/chibi/128/fish_clown.png', 'assets/icons/chibi/128/fish_puffer.png', 'assets/icons/chibi/128/sea_turtle.png', 'assets/icons/chibi/128/crab_red.png'],
    pool: ['assets/artpack/extras/shell.webp', 'assets/artpack/survival-aqua/pearl.webp', 'assets/artpack/survival-aqua/bubble.webp', 'assets/artpack/survival-aqua/fish-clownfish.webp', 'assets/artpack/survival-aqua/fish-blue_tang.webp', 'assets/artpack/suika/fish.webp', 'assets/icons/chibi/128/pearl_shell.png', 'assets/icons/chibi/128/coral_gem.png', 'assets/icons/chibi/128/starfish_cute.png', 'assets/icons/chibi/128/baby_octopus.png', 'assets/icons/chibi/128/fish_clown.png', 'assets/icons/chibi/128/fish_puffer.png', 'assets/icons/chibi/128/sea_turtle.png', 'assets/icons/chibi/128/whale_cute.png', 'assets/icons/chibi/128/seahorse_gold.png', 'assets/icons/chibi/128/jellyfish_pink.png', 'assets/icons/chibi/128/crab_red.png', 'assets/icons/chibi/128/shark_mini.png'],
    chapters: ['산호초 초입', '진주 조개마을', '해초 숲길', '난파선 해구', '심해 발광굴', '바다 왕좌']
  },
  survival: {
    ko: '펫 서바이벌', place: '숲의 수호대', deep: '#14532D', accent: '#2F9E58',
    bg: 'assets/artpack/backgrounds/survival.webp',
    icon: 'assets/artpack/map-props/forest_shrine.webp',
    props: ['assets/artpack/map-props/forest_mushroom.webp', 'assets/artpack/map-props/forest_tree.webp', 'assets/artpack/map-props/forest_shrine.webp', 'assets/artpack/map-props/forest_cottage.webp'],
    pool: ['assets/artpack/map-props/forest_mushroom.webp', 'assets/artpack/map-props/forest_tree.webp', 'assets/artpack/map-props/forest_shrine.webp', 'assets/artpack/map-props/forest_cottage.webp', 'assets/artpack/map-props/forest_bridge.webp', 'assets/artpack/map-props/forest_stall.webp'],
    chapters: ['숲의 입구', '버섯 언덕', '고목 다리', '숲의 신전', '달빛 개울', '수호대 성채']
  },
  rush: {
    ko: '펫 러시', place: '성문 전령', deep: '#7A2E12', accent: '#E86800',
    bg: 'assets/artpack/backgrounds/rush.webp',
    icon: 'assets/artpack/map-props/sky_gate.webp',
    props: ['assets/artpack/map-props/sky_gate.webp', 'assets/items/p1-tiers/legendary-shield.webp', 'assets/artpack/extras/crown.webp', 'assets/artpack/milestones/quest_board.webp'],
    pool: ['assets/artpack/map-props/sky_gate.webp', 'assets/items/p1-tiers/legendary-shield.webp', 'assets/artpack/extras/crown.webp', 'assets/artpack/milestones/quest_board.webp', 'assets/artpack/milestones/exploration_flag.webp', 'assets/heroes/portrait/knight.webp'],
    chapters: ['왕성 앞 광장', '방패 병영', '깃발의 거리', '기사의 대로', '성벽 회랑', '왕좌의 탑']
  },
  match3: {
    ko: '매치-3', place: '별빛 디저트 공방', deep: '#7A1F4E', accent: '#FF3D9C',
    bg: 'assets/artpack/backgrounds/match3.webp',
    icon: 'assets/icons/chibi/128/cupcake_berry.png',
    /* v132: 디저트 소품 4종을 치비 PNG 로 통일 (딸기 컵케이크 · 핑크 도넛 · 아이스크림 · 롤리팝) */
    props: ['assets/icons/chibi/128/cupcake_berry.png', 'assets/icons/chibi/128/donut_pink.png', 'assets/icons/chibi/128/icecream_cone.png', 'assets/icons/chibi/128/evo_candy.png'],
    pool: ['assets/artpack/mechanics/candy.webp', 'assets/artpack/mechanics/lollipop.webp', 'assets/artpack/mechanics/macaron.webp', 'assets/artpack/mechanics/cupcake.webp', 'assets/artpack/mechanics/donut.webp', 'assets/artpack/mechanics/cookie.webp', 'assets/icons/chibi/128/cupcake_berry.png', 'assets/icons/chibi/128/donut_pink.png', 'assets/icons/chibi/128/icecream_cone.png', 'assets/icons/chibi/128/evo_candy.png'],
    chapters: ['사탕 가게', '마카롱 골목', '컵케이크 오븐', '초콜릿 공방', '도넛 광장', '무지개 베이커리']
  },
  tileking: {
    ko: '타일 킹', place: '고대 도감 보관소', deep: '#0B5F59', accent: '#0F766E',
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
V98.MAP_ICO = '<img class="v117-mapico" src="assets/ui/menu-map.png?v=133" alt="" draggable="false">';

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
'html body #arcadeHubModal #arcadeBody.v117-hub .arc-card.v98-row .v98-map-btn{ grid-column:auto!important; grid-row:auto!important; -webkit-appearance:none!important; appearance:none!important; display:inline-flex!important; align-items:center!important; justify-content:center!important; gap:4px!important; width:100%!important; height:42px!important; min-height:42px!important; max-height:42px!important; padding:0 8px!important; margin:0!important; border:0!important; border-radius:13px!important; background:#FFFFFF!important; background-image:none!important; box-shadow:inset 0 0 0 1.5px #CFE0DB!important; color:#0F766E!important; font-family:var(--cln-font)!important; font-size:13px!important; font-weight:900!important; line-height:1!important; white-space:nowrap!important; cursor:pointer!important; -webkit-tap-highlight-color:transparent!important; }',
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
  const props4 = (TH.props || []).map(src => '<img src="' + src + '?v=133" alt="" draggable="false" loading="lazy">').join('');
  /* v46(#47333): 서바이벌 맵 3종 글라스 칩 (속삭임 숲 · 황금 사막 · 달빛 유적) */
  const curMap = (D.game.survivalMap && W.SV_THEMES && W.SV_THEMES[D.game.survivalMap]) ? D.game.survivalMap : 'forest';
  const mapChips = (W.SV_THEME_ORDER || ['forest', 'desert', 'ruins']).map(k => { const th = (W.SV_THEMES && W.SV_THEMES[k]) || { ko: k, col: '#7FF3BF', sub: '' }; return '<button type="button" class="arc-sv-map' + (k === curMap ? ' on' : '') + '" data-sv-map="' + k + '" style="--mc:' + th.col + '" title="' + esc(th.sub || th.ko) + '">' + esc(th.ko) + '</button>'; }).join('');
  const modeBtns = gid === 'survival' ? '<div class="arc-sv-modes"><span>모드</span><button type="button" data-sv-mode="quick" class="on">3분 빠른 판</button><button type="button" data-sv-mode="regular">10분 정규</button><button type="button" data-sv-mode="infinite">무한 모드</button></div>' + '<div class="arc-sv-modes arc-sv-maps"><span>맵</span>' + mapChips + '</div>' + svShopEntry() : '';
  const extras = extraChips(gid, a, g, ag, def);
  const thumb = V98.THUMB_BASE + (V98.THUMB[gid] || (gid + '.png'));
  const playLbl = gid === 'aqua' ? '헤엄치기' : gid === 'survival' ? '준비하기' : bestReal >= 30 ? stage + '단계 계속' : stage + '단계 시작';
  /* v120(#59478): 선택한 게임만 깔끔하게 펼쳐지는 단일 카드 — 현재 챕터/단계 + 최고 기록 · 5단계 칩 1행 · [바로 플레이][전체 지도] 50:50 */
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
        '<img src="' + thumb + '?v=133" alt="' + esc(def.ko) + ' 실제 플레이 미리보기" width="136" height="136" loading="lazy" decoding="async">' +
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
      '<i class="v117-caret v120-caret" aria-hidden="true">▾</i>' +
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
          '<button type="button" class="arc-play-btn v98-play" data-arc-start="' + gid + '" data-stage="' + stage + '"><span class="v120-playico" aria-hidden="true">▶</span>바로 플레이</button>' +
          '<button type="button" class="v98-map-btn" data-v101-roadmap="' + gid + '" aria-label="' + esc(def.ko) + ' 전체 지도 열기">' + V98.MAP_ICO + '<span>전체 지도</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="v120-more">' +
        '<div class="v117-theme"><div class="v117-theme-tx"><b>' + esc(routeTitle) + '</b><small>' + esc(routeSub) + '</small>' + (routeStory ? '<p>' + esc(routeStory) + '</p>' : '') + '</div><img class="v117-theme-ico" src="' + routeIcon + '?v=133" width="52" height="52" alt="" draggable="false"></div>' +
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
  /* v10.12(?v=43 사람 확정 — 오락실 허브 5종 집중): 타일 킹 · 아쿠아 먹방 · 펫 러시 · 펫 서바이벌 · 펫 간식 매치-3 만 노출.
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
      '<button type="button" class="v114-hub-link v98-top-btn v98-rank" id="v114RankBtn" aria-label="통합 랭킹 열기"><img src="assets/icons/chibi/128/crown_rank.png?v=133" alt="" draggable="false"><span>랭킹</span></button>' +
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
  try { const mo = new MutationObserver(() => { if (anyModalOpen()) clearBubbles(); else if (!W.titleBubble._v98) { /* noop */ } }); mo.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] }); } catch (e) {}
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
