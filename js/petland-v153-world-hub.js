/* 🗺️ 큐브 펫 랜드 v153 병렬 7 — 로블록스식 「게임 속 세상」 월드 포탈 허브 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   사용자 비전 #67426: "로블록스 처럼 나중에는 그런 게임 방식으로 확장할거야 게임속 세상"

   ■ 1) 테마 월드 6종 레지스트리 — window.WorldHub.WORLDS
        plaza    햇살 광장   기본 홈 (필드 · 광장)
        forest   에메랄드 숲  숲 테마 월드  (v162 근경 랜드마크 + 외곽 자연 소품 + 테마 색감)
        medieval 중세 왕국   중세 테마 월드 (v162 근경 랜드마크 + 외곽 성·마을 소품 + 테마 색감)
        city     모던 시티   도시 테마 월드 (v162 근경 랜드마크 + 외곽 빌딩·도로 소품 + 테마 색감)
        arcade   오락실 파크  미니게임 허브 → UI.arcade.openHub()
        aqua     오션 먹방   심해 아쿠아 → 오션 먹방! 미니게임
        각 월드: id · name · emoji(버튼·토스트용) · accentColor · desc · kaykitTheme · status('ready'|'preview') · badge · enter()

   ■ 2) 「게임 속 세상」 월드 선택 모달 — open() / close() / toggle()  [v162 디자인 리뉴얼]
        · #v153WorldModal.v9-modal (기존 .v9-modal.open → worldBlocked() 가 뒤쪽 3D rAF 를 자동 스킵)
        · 100% 불투명 웜크림(#FFF9EF) / 딥틸(#0F766E) 카드 · 상단 고정(sticky) 헤더 + ✕ 인라인 SVG 닫기
        · 월드 카드 2열(세로) · 가로모드(max-height 560px) 3열 · 카드마다 현재 테마 'current' 표시
        · 카드 = 16:10 컬러 그라디언트 썸네일 헤더(미니 SVG 실루엣 엠블럼) + 짧은 이름 + 상태 배지 딱 1개 + 짧은 소개 한 줄
          — 카드 이모지 0 · 좌측 색띠 0 · 중복 배지 0 · 개발자 문구(에셋 수/CC0) 0
        · KayKitCatalog 연동 준비 상태(counts.total, 없으면 정적 105/159/41)는 kaykitInfo() 숫자만 유지(화면 미노출)
          · loadCatalog() 는 조용히 prime
        · 선택 시 안전 이동
            plaza/forest/medieval/city → (다른 모드면 exit* 로 복귀) + 광장 스폰(0, 5.6) + 테마 뱃지/배경 색감
            arcade → 오락실 허브(UI.arcade.openHub) · aqua → 오션 먹방!(UI.arcade.startFromHub('aqua', stage))
            실패 시 무해 폴백(버튼 클릭 → 없으면 ok:false, 저장/이벤트 없음)
        · 선택 성공 시: D.game.worldHub 하위 키(theme·lastWorld·visited·lastAt·v) 저장
          (SAVE_KEY · SAVE_VERSION 불변 · D.defaultGame/D.load/D.reset 안전 래핑)
        · window 로 'cpl:world' CustomEvent 브로드캐스트(detail = id/world/theme/name/emoji/accent/
          kaykitTheme/status/action/mode/at/source)
        · FunLoop.notify('visit', 1, { world, via:'worldHub' }) 안전 연동 (없거나 던져도 무해 no-op)
        · 테마 배경 색감: #v153WorldTint (fixed inset 0 · pointer-events none · 가장자리 틴트 alpha ≤ .14)

   ■ 3) 우상단 미니 월드 진입 버튼 — #v153WorldBtn  (v163 #69073 — 상단 동그라미와 1:1 원형)
        · body 직속(fixed) · #hudTR 안에 넣지 않는다 · 포커스 가능한 실제 <button> · aria-label="월드"
        · 텍스트 알약(84×32) 폐기 → 상단 원형(#hudTR .v9-iconbtn)과 같은 원형 지구 SVG 아이콘 버튼
          세로 34×34(아이콘 22px = 65%) · 가로 28×28(아이콘 17px = 61%) · 웜크림 · var(--v125-sh) · 무테두리
        · 자리: 상단 원형 그리드의 «맨 아래 오른쪽 칸» — 오른쪽 원형 열과 정확히 수직 정렬
          (세로 390×844 → x 346..380 · y 100..134 = #hudTR(307..380, 22..134)의 빈 오른쪽 아래 칸, 접힘 5칸 · 펼침 9칸이면 178..212
           가로 844×390 → x 808..836 · y 36..64 = #hudTR 1행(bottom 32) 바로 아래 + 4, 오른쪽 정렬)
        · 모드는 CSS 로만: body.mode-field 일 때만 표시 · 모달(.v9-modal.open 등)·미니게임
          (#arcadePlay.show · #arcadeResult.show · #svDraft.show 등)·HUD 편집 시 자동 숨김
        · 0px² — 순수 기하 모델(candidateSlots · modelObstacles · chooseSlot · overlapArea) +
          실행 중 실측(placeUI: getBoundingClientRect). 세로는 #hudTR 실측 bbox 의 맨 아래 오른쪽 칸이
          보이는 상단 원형 버튼(tight)과 겹침 0 일 때만 쓰고, 아니면 바로 아래 줄 → 못 쓰면 숨김(noslot).
            세로  P1 그리드 빈 칸(맨 아래 오른쪽) → P2 그리드 바로 아래 줄 오른쪽 정렬 → 숨김
            가로(max-height 560px)  L1 #hudTR 바로 아래 오른쪽 → L2 바로 아래 왼쪽 → L3 좌측 상단 아래 → 숨김
        · #hudTR 이 접힘/펼침으로 바뀌면(body.tr-collapsed MutationObserver) 실측 칸이 달라지므로 곧바로 재배치
        · 원형 버튼은 상단 동그라미와 같은 border-radius:50% · 지구 아이콘은 <circle> 없이 path·ellipse 만

     공개 API — window.WorldHub (별칭 CPL.WorldHub · CPL.V153WorldHub)
       version · name · STYLE_ID · CSS_HREF · MODAL_ID · BTN_ID · TINT_ID · LAYOUT · GAP
       WORLDS · WORLD_BY_ID · worldIds() · getWorld(id)
       defaultWorldHubState() · ensureState() · getTheme() · applyTheme(id, silent) · restoreTheme()
       kaykitInfo(world) · kaykitCount(theme) · primeKaykit()
       open(opts?) · close() · toggle() · isOpen() · renderCards() · refreshButton() · syncButton()
       shouldShow(env) · enterWorld(id, opts?) · go(id, opts?) (별칭)
       layoutMode(vw, vh) · candidateSlots(vw, vh) · modelObstacles(vw, vh, present?) ·
       btnRect(vw, vh, present?) · chooseSlot(vw, vh, obstacles?) · overlapArea(a, b) · placeUI()
       installCss(doc?) · ensureDom(doc?) · bindEvents() · hookDataApi() · boot() · stats
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 153;
var NAME = 'WorldHub';
var STYLE_ID = 'v153-world-hub-css';
var CSS_HREF = 'style-v153-world-hub.css?v=172';
var MODAL_ID = 'v153WorldModal';
var BTN_ID = 'v153WorldBtn';
var TINT_ID = 'v153WorldTint';
var SUBKEY = 'worldHub';
var STATE_V = 1;
var GAP = 8;                    /* 상단 HUD·칩과 최소 간격(px) — chooseSlot 이 장애물을 GAP 만큼 부풀려 검사 */
var PLAZA_SPAWN = { x: 0, z: 5.6, facing: Math.PI };

/* ================================================================ 0) 기하 상수 — style-v153-world-hub.css 와 1:1 */
var LAYOUT = {
  /* 버튼 크기 (세로 / 가로) — 상단 원형(#hudTR .v9-iconbtn)과 동일 */
  pW: 34, pH: 34, lW: 28, lH: 28,
  /* 세로 슬롯 기본값 — #hudTR(오른쪽 원형 그리드 · right 10 · top 22 · 73×112 · bottom 134)의 «맨 아래 오른쪽 칸»
     접힘 5개(petRing·오락실·가방·더보기·접기) → 빈 칸 (346,100) · 펼침 9개 → 빈 칸 (346,178)
     같은 34×34 · 줄 간격 5 · 오른쪽 끝 = #hudTR 오른쪽 끝(380) → 상단 원형 오른쪽 열과 정확히 수직 정렬 */
  pRight: 10, pGap: 5,
  /* 가로(max-height 560px) 슬롯 기본값 — #hudTR(1행 · right 8 · top 4 · 156×28 · bottom 32) 바로 아래, 오른쪽 정렬 (808,36) */
  lRight: 8, lTop: 36, lGap: 4, lLeft: 8, lAltTop: 112,
  /* 기존 HUD 실측 모델 (#hudTR · #hudTL · #v152mhCtx · #v152FunChip/#flMini) — 390×844 / 844×390 실측 */
  hudTR:    { right: 10, top: 22, w: 73,  h: 112 },   /* 세로: 34 + 5 + (34 + 5 + 34) — 접힘 기본 */
  hudTL:    { left: 0,   top: 10, w: 200, h: 190 },   /* 세로 좌상단(미니맵+칩) 보수적 최대 */
  funChip:  { right: 12, top: 216, w: 84, h: 28 },    /* 세로 FunLoop 칩 */
  mh:       { right: 8,  w: 232, h: 52, bottomMin: 302, bottomMax: 356, vhGap: 356 }, /* #v152mhCtx */
  landHudTL:{ left: 8,  top: 4, w: 255, h: 38 },      /* 가로 슬림 HUD (v152 가로모드) */
  landHudTR:{ right: 8, top: 4, w: 156, h: 28 },      /* 가로 1행: 펫링 28 + 4 + 도구 124 */
  landHero: { left: 8,  top: 46, w: 132, h: 22 },
  landFun:  { left: 8,  top: 76, w: 84, h: 28 }
};

/* ================================================================ 1) 월드 레지스트리 (6종)
   v162: 카드 = 16:10 그라디언트 썸네일(실루엣 엠블럼) + 짧은 이름 + 상태 배지 딱 1개 + 짧은 소개.
   `badge` 는 월드마다 정확히 1개 · `gradient` 는 썸네일 배경 2색(위→아래 밝음→진함) · `emblem` 은 실루엣 SVG 키. */
var WORLDS = [
  {
    id: 'plaza', name: '햇살 광장', emoji: '🌞', accentColor: '#E0A020',
    desc: '햇살 가득한 분수 광장',
    gradient: ['#FFD35C', '#E58A16'], emblem: 'sun',
    kaykitTheme: null, kaykitCount: 0,
    status: 'ready', badge: '기본 홈', kind: 'field',
    enter: function (opts) { return enterWorld('plaza', opts); }
  },
  {
    id: 'forest', name: '에메랄드 숲', emoji: '🌲', accentColor: '#2F8F5B',
    desc: '초록 숲 테마 마을',
    gradient: ['#63C78A', '#1F7A4D'], emblem: 'forest',
    kaykitTheme: 'forest', kaykitCount: 105,
    status: 'preview', badge: '숲 테마', kind: 'field',
    enter: function (opts) { return enterWorld('forest', opts); }
  },
  {
    id: 'medieval', name: '중세 왕국', emoji: '🏰', accentColor: '#6B4FA8',
    desc: '성과 시장이 있는 마을',
    gradient: ['#A88BE0', '#5B3E9E'], emblem: 'castle',
    kaykitTheme: 'medieval', kaykitCount: 159,
    status: 'preview', badge: '중세 테마', kind: 'field',
    enter: function (opts) { return enterWorld('medieval', opts); }
  },
  {
    id: 'city', name: '모던 시티', emoji: '🏙️', accentColor: '#3B7DD8',
    desc: '빌딩과 도로의 도시',
    gradient: ['#7DB7FF', '#2D6BC4'], emblem: 'city',
    kaykitTheme: 'city', kaykitCount: 41,
    status: 'preview', badge: '도시 테마', kind: 'field',
    enter: function (opts) { return enterWorld('city', opts); }
  },
  {
    id: 'arcade', name: '오락실 파크', emoji: '🕹️', accentColor: '#E8703D',
    desc: '미니게임 5종 오락실',
    gradient: ['#FF9A6B', '#D9541F'], emblem: 'arcade',
    kaykitTheme: null, kaykitCount: 0,
    status: 'ready', badge: '미니게임 허브', kind: 'arcade',
    enter: function (opts) { return enterWorld('arcade', opts); }
  },
  {
    id: 'aqua', name: '오션 먹방', emoji: '🐠', accentColor: '#12A6D8',
    desc: '심해에서 먹고 커져요',
    gradient: ['#5BD5F2', '#0B7EB5'], emblem: 'fish',
    kaykitTheme: null, kaykitCount: 0,
    status: 'ready', badge: '심해 아쿠아', kind: 'aqua',
    enter: function (opts) { return enterWorld('aqua', opts); }
  }
];

/* v168(#44425): 카드 풀블리드 멀티 레이어 월드 일러스트 — viewBox 0 0 160 100 · 16:10 · <circle> 0 · 외부 요청 0
   세계마다 하늘 그라디언트 · 광원 · 원경 · 지형 · 랜드마크 · 전경 디테일을 겹쳐 «한눈에 어떤 세상인지» 구분되게 그린다.
   id 는 무대별 접두어(v168p-·f-·m-·c-·a-·q-)로 겹치지 않는다. */
var ART = {
  /* 햇살 광장 — 노을빛 광장 · 분수 · 햇살 · 시장 천막 */
  sun: '<defs>' +
    '<linearGradient id="v168p-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF2BE"/><stop offset=".52" stop-color="#FFC85C"/><stop offset="1" stop-color="#F79228"/></linearGradient>' +
    '<radialGradient id="v168p-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF8D2" stop-opacity=".95"/><stop offset="1" stop-color="#FFF8D2" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="v168p-gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE6A6"/><stop offset="1" stop-color="#EE9526"/></linearGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168p-sky)"/>' +
    '<ellipse cx="46" cy="31" rx="46" ry="38" fill="url(#v168p-glow)"/>' +
    '<g fill="#FFF6C4" opacity=".9">' +
      '<polygon points="62.9,27.9 62.9,32.1 73,30"/><polygon points="59.4,40.5 56.5,43.4 65,48.8"/><polygon points="43.9,47 48.1,47 46,57"/><polygon points="32.6,43.4 35.5,40.5 27,48.8"/>' +
      '<polygon points="29.1,32.1 29.1,27.9 19,30"/><polygon points="32.6,19.5 35.5,16.6 27,11.2"/><polygon points="48.1,13 43.9,13 46,3"/><polygon points="56.5,16.6 59.4,19.5 65,11.2"/>' +
    '</g>' +
    '<ellipse cx="46" cy="31" rx="13" ry="13" fill="#FFF9D6"/>' +
    '<ellipse cx="42" cy="27" rx="5" ry="3.4" fill="#FFFFFF" opacity=".55"/>' +
    '<g fill="#FFFFFF" opacity=".82"><ellipse cx="108" cy="18" rx="11" ry="5"/><ellipse cx="117" cy="16" rx="8" ry="4.4"/><ellipse cx="100" cy="20" rx="7" ry="3.6"/><ellipse cx="138" cy="30" rx="8" ry="3.4"/><ellipse cx="145" cy="29" rx="5.5" ry="2.8"/></g>' +
    '<path d="M0 63 Q18 50 36 58 T72 56 T108 60 T160 53 V100 H0 Z" fill="#F3B04C" opacity=".62"/>' +
    '<path d="M0 67 Q30 60 62 66 T128 63 T160 67 V100 H0 Z" fill="#8FCB62"/>' +
    '<path d="M0 73 Q40 66 80 69 T160 70 V100 H0 Z" fill="url(#v168p-gnd)"/>' +
    '<g fill="#FFF6D2" opacity=".4"><polygon points="78,70 82,70 104,100 56,100"/><polygon points="46,70 48,70 30,100 20,100"/><polygon points="112,70 114,70 142,100 132,100"/></g>' +
    '<g><ellipse cx="80" cy="86" rx="27" ry="8" fill="#FFEFC2"/><ellipse cx="80" cy="84.4" rx="21" ry="5.6" fill="#63CFF2"/><ellipse cx="80" cy="83.6" rx="14" ry="3.4" fill="#9BE4FB"/><rect x="77.4" y="69" width="5.2" height="15" rx="1" fill="#FFE7A8"/><rect x="80.4" y="69" width="2.2" height="15" fill="#E2A84C"/><ellipse cx="80" cy="68.6" rx="9.6" ry="3.2" fill="#FFF1C6"/><ellipse cx="80" cy="68" rx="6.6" ry="1.9" fill="#7FDBF7"/><ellipse cx="80" cy="62.4" rx="1.5" ry="4.4" fill="#C6F2FF"/><ellipse cx="74.6" cy="64.6" rx="1.2" ry="3" fill="#C6F2FF" opacity=".9"/><ellipse cx="85.4" cy="64.6" rx="1.2" ry="3" fill="#C6F2FF" opacity=".9"/></g>' +
    '<g><ellipse cx="10" cy="72" rx="9" ry="6.4" fill="#4FA857"/><ellipse cx="18" cy="73" rx="7" ry="5.4" fill="#6DC06C"/><ellipse cx="6" cy="69.4" rx="2.2" ry="2.2" fill="#FF6B7A"/><ellipse cx="13" cy="67.6" rx="2" ry="2" fill="#FFD84D"/><ellipse cx="21" cy="70" rx="2" ry="2" fill="#FFB3C4"/></g>' +
    '<g><rect x="136.4" y="72" width="2.6" height="12" fill="#B97A3C"/><rect x="126" y="59" width="24" height="13" rx="1.5" fill="#FFF3D6"/><polygon points="129,59 134,59 134,72 129,72" fill="#F26B4B"/><polygon points="139,59 144,59 144,72 139,72" fill="#F26B4B"/><polygon points="122,59 154,59 150,50 126,50" fill="#E8573A"/><polygon points="126,50 150,50 148,55 124,55" fill="#FF8A66" opacity=".55"/></g>' +
    '<g fill="none" stroke="#8A4A12" stroke-width="1.1" stroke-linecap="round" opacity=".75"><path d="M112 25 q3 -3 6 0 q3 -3 6 0"/><path d="M97 30 q2.4 -2.4 4.8 0 q2.4 -2.4 4.8 0"/></g>',

  /* 에메랄드 숲 — 빛줄기 · 겹겹 소나무 · 버섯 · 반딧불 */
  forest: '<defs>' +
    '<linearGradient id="v168f-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDFBE8"/><stop offset=".5" stop-color="#8BDDAE"/><stop offset="1" stop-color="#2F9C64"/></linearGradient>' +
    '<linearGradient id="v168f-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#48B67C"/><stop offset="1" stop-color="#1E7A50"/></linearGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168f-sky)"/>' +
    '<g fill="#FFFFFF"><polygon points="58,0 76,0 100,72 76,72" opacity=".16"/><polygon points="92,0 103,0 124,68 108,68" opacity=".11"/><polygon points="30,0 38,0 46,60 34,60" opacity=".08"/></g>' +
    '<path d="M0 54 Q30 40 58 52 T112 48 T160 54 V100 H0 Z" fill="#56BB86" opacity=".7"/>' +
    '<path d="M0 64 Q34 54 66 62 T130 60 T160 64 V100 H0 Z" fill="url(#v168f-hill)"/>' +
    '<g fill="#1C6B49" opacity=".85"><polygon points="20,34 30,52 10,52"/><polygon points="20,42 33,64 7,64"/><rect x="18" y="64" width="4" height="8" fill="#14563A"/><polygon points="140,40 148,55 132,55"/><polygon points="140,47 151,66 129,66"/><rect x="138.4" y="66" width="3.2" height="7" fill="#14563A"/></g>' +
    '<g><rect x="80" y="74" width="4" height="10" rx="1" fill="#6E4A2A"/><polygon points="82,54 94,74 70,74" fill="#39B274"/><polygon points="82,46 92,62 72,62" fill="#2E9C62"/><polygon points="82,46 82,62 72,62" fill="#8AE6B0" opacity=".4"/></g>' +
    '<g><rect x="51.4" y="70" width="5.4" height="18" rx="1" fill="#7A5230"/><polygon points="54,44 79,78 29,78" fill="#2A9860"/><polygon points="54,30 75,62 33,62" fill="#3BBE74"/><polygon points="54,16 70,44 38,44" fill="#2FA862"/><polygon points="54,44 54,78 29,78" fill="#8BEBB2" opacity=".3"/><polygon points="54,30 54,62 33,62" fill="#8BEBB2" opacity=".38"/><polygon points="54,16 54,44 38,44" fill="#8BEBB2" opacity=".42"/></g>' +
    '<g><rect x="108" y="66" width="4.4" height="16" rx="1" fill="#7A5230"/><polygon points="110,48 132,79 88,79" fill="#2F9F64"/><polygon points="110,36 128,64 92,64" fill="#44C480"/><polygon points="110,22 125,48 95,48" fill="#33A96A"/><polygon points="110,48 110,79 88,79" fill="#93EDB8" opacity=".28"/><polygon points="110,36 110,64 92,64" fill="#93EDB8" opacity=".36"/><polygon points="110,22 110,48 95,48" fill="#93EDB8" opacity=".4"/></g>' +
    '<path d="M0 80 Q40 73 80 77 T160 76 V100 H0 Z" fill="#1F7A52"/>' +
    '<g fill="#17603F" opacity=".8"><polygon points="8,86 10,80 12,86"/><polygon points="14,87 16,81 18,87"/><polygon points="144,86 146,80 148,86"/><polygon points="36,92 38,86 40,92"/></g>' +
    '<g><ellipse cx="30" cy="80" rx="4.2" ry="2.6" fill="#F25C54"/><rect x="28.6" y="79.6" width="2.8" height="4.8" rx="1" fill="#FFF3D6"/><ellipse cx="28.6" cy="79.2" rx="1" ry=".8" fill="#FFFFFF" opacity=".7"/></g>' +
    '<g><ellipse cx="20" cy="90" rx="1.8" ry="1.8" fill="#FFE36B"/><ellipse cx="126" cy="88" rx="1.8" ry="1.8" fill="#FF8FB0"/><ellipse cx="142" cy="92" rx="1.6" ry="1.6" fill="#FFE36B"/></g>' +
    '<g fill="#FFF6A8"><ellipse cx="68" cy="38" rx="1.3" ry="1.3"/><ellipse cx="97" cy="30" rx="1.1" ry="1.1"/><ellipse cx="44" cy="52" rx="1.1" ry="1.1"/><ellipse cx="126" cy="46" rx="1.2" ry="1.2"/><ellipse cx="88" cy="56" rx="1" ry="1"/></g>',

  /* 중세 왕국 — 보랏빛 황혼 · 성채와 첨탑 · 깃발 · 불빛 창 */
  castle: '<defs>' +
    '<linearGradient id="v168m-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B1450"/><stop offset=".45" stop-color="#4E3396"/><stop offset=".82" stop-color="#A55FC8"/><stop offset="1" stop-color="#F0A468"/></linearGradient>' +
    '<radialGradient id="v168m-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF2C2" stop-opacity=".9"/><stop offset="1" stop-color="#FFF2C2" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="v168m-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E55C4"/><stop offset="1" stop-color="#3C2C84"/></linearGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168m-sky)"/>' +
    '<g fill="#FFFFFF" opacity=".85"><rect x="15.2" y="11.2" width="1.6" height="1.6" rx=".8"/><rect x="35.3" y="21.3" width="1.4" height="1.4" rx=".7"/><rect x="57.1" y="9.1" width="1.8" height="1.8" rx=".9"/><rect x="91.3" y="13.3" width="1.4" height="1.4" rx=".7"/><rect x="103.3" y="29.3" width="1.4" height="1.4" rx=".7"/><rect x="147.2" y="25.2" width="1.6" height="1.6" rx=".8"/><rect x="7.4" y="33.4" width="1.2" height="1.2" rx=".6"/><rect x="71.4" y="7.4" width="1.2" height="1.2" rx=".6"/></g>' +
    '<ellipse cx="122" cy="20" rx="26" ry="22" fill="url(#v168m-glow)"/>' +
    '<ellipse cx="122" cy="20" rx="9" ry="9" fill="#FFEBAE"/><ellipse cx="119" cy="17" rx="2.6" ry="2" fill="#FFF7D8" opacity=".8"/>' +
    '<path d="M0 66 L22 46 L40 60 L60 42 L84 66 L110 48 L136 62 L160 50 V100 H0 Z" fill="#3A2A7A"/>' +
    '<g><rect x="52" y="54" width="56" height="34" fill="url(#v168m-wall)"/><rect x="52" y="49" width="6" height="6" fill="#5A44A8"/><rect x="62" y="49" width="6" height="6" fill="#5A44A8"/><rect x="72" y="49" width="6" height="6" fill="#5A44A8"/><rect x="82" y="49" width="6" height="6" fill="#5A44A8"/><rect x="92" y="49" width="6" height="6" fill="#5A44A8"/><rect x="102" y="49" width="6" height="6" fill="#5A44A8"/></g>' +
    '<g><rect x="43" y="40" width="14" height="48" fill="#5B45AA"/><rect x="43" y="40" width="4.4" height="48" fill="#7E67CE" opacity=".6"/><polygon points="41,40 50,23 59,40" fill="#8E5BD0"/><polygon points="50,23 41,40 50,40" fill="#BE97F0" opacity=".55"/></g>' +
    '<g><rect x="103" y="44" width="13" height="44" fill="#5B45AA"/><rect x="103" y="44" width="4" height="44" fill="#7E67CE" opacity=".6"/><polygon points="101,44 109.5,28 118,44" fill="#8E5BD0"/><polygon points="109.5,28 101,44 109.5,44" fill="#BE97F0" opacity=".55"/></g>' +
    '<g><rect x="68" y="32" width="24" height="56" fill="#6A50BE"/><rect x="68" y="32" width="7" height="56" fill="#8F78DD" opacity=".55"/><polygon points="65,32 80,13 95,32" fill="#A46BE0"/><polygon points="80,13 65,32 80,32" fill="#CFA8F8" opacity=".55"/></g>' +
    '<g><rect x="79.2" y="3" width="1.6" height="11" rx=".8" fill="#E9D8FF"/><polygon points="80.8,4 92,7.4 80.8,10.8" fill="#FFD45C"/></g>' +
    '<path d="M72 88 V76 Q72 65 80 65 Q88 65 88 76 V88 Z" fill="#231656"/><path d="M72 88 V76 Q72 65 80 65 Q88 65 88 76" fill="none" stroke="#B99AF0" stroke-width="1.4" opacity=".65"/>' +
    '<g fill="#FFD36B"><rect x="74.6" y="42" width="4" height="7" rx="2"/><rect x="81.4" y="42" width="4" height="7" rx="2"/><rect x="47.6" y="50" width="3" height="5.4" rx="1.5"/><rect x="107" y="52" width="3" height="5.4" rx="1.5"/><rect x="56.4" y="60" width="3" height="5" rx="1.5"/><rect x="100.6" y="60" width="3" height="5" rx="1.5"/></g>' +
    '<g><rect x="8" y="72" width="19" height="14" fill="#3A2C7E"/><polygon points="4,72 17.5,61 31,72" fill="#6B4FA8"/><polygon points="17.5,61 4,72 17.5,72" fill="#9A7FDC" opacity=".5"/><rect x="15" y="77" width="4.4" height="4.4" rx="1.5" fill="#FFD36B"/></g>' +
    '<g><rect x="132" y="70" width="20" height="16" fill="#3A2C7E"/><polygon points="128,70 142,59 156,70" fill="#6B4FA8"/><polygon points="142,59 128,70 142,70" fill="#9A7FDC" opacity=".5"/><rect x="139" y="76" width="4.4" height="4.4" rx="1.5" fill="#FFD36B"/></g>' +
    '<path d="M0 86 Q40 82 80 84 T160 84 V100 H0 Z" fill="#2A1F60"/>' +
    '<polygon points="74,86 86,86 98,100 62,100" fill="#4C3A92" opacity=".75"/>' +
    '<g fill="#4C3A92" opacity=".7"><polygon points="80,89 82,89 84,93 78,93"/><polygon points="80,95 83,95 86,100 77,100"/></g>' +
    '<g><rect x="62.4" y="82" width="1.2" height="9" fill="#1C1248"/><rect x="96.4" y="82" width="1.2" height="9" fill="#1C1248"/><ellipse cx="63" cy="81" rx="3.6" ry="3.6" fill="#FFB347" opacity=".55"/><ellipse cx="63" cy="81" rx="1.4" ry="1.8" fill="#FFE08A"/><ellipse cx="97" cy="81" rx="3.6" ry="3.6" fill="#FFB347" opacity=".55"/><ellipse cx="97" cy="81" rx="1.4" ry="1.8" fill="#FFE08A"/></g>',

  /* 모던 시티 — 푸른 저녁 하늘 · 마천루 스카이라인 · 불 켜진 창 · 도로 */
  city: '<defs>' +
    '<linearGradient id="v168c-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B7E6FF"/><stop offset=".5" stop-color="#5CA8F2"/><stop offset="1" stop-color="#2A5FBA"/></linearGradient>' +
    '<linearGradient id="v168c-b1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E8AE0"/><stop offset="1" stop-color="#2452A2"/></linearGradient>' +
    '<linearGradient id="v168c-b2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#64A0EE"/><stop offset="1" stop-color="#2C5CB4"/></linearGradient>' +
    '<radialGradient id="v168c-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF8D2" stop-opacity=".9"/><stop offset="1" stop-color="#FFF8D2" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168c-sky)"/>' +
    '<ellipse cx="124" cy="19" rx="26" ry="22" fill="url(#v168c-glow)"/><ellipse cx="124" cy="19" rx="8" ry="8" fill="#FFF8DC"/>' +
    '<g fill="#FFFFFF" opacity=".6"><ellipse cx="34" cy="16" rx="12" ry="4.4"/><ellipse cx="43" cy="14" rx="8" ry="3.6"/><ellipse cx="70" cy="24" rx="9" ry="3"/></g>' +
    '<g fill="#8FC2F7" opacity=".55"><rect x="4" y="46" width="11" height="42" rx="1"/><rect x="17" y="54" width="8" height="34" rx="1"/><rect x="112" y="48" width="13" height="40" rx="1"/><rect x="127" y="56" width="9" height="32" rx="1"/><rect x="137" y="44" width="12" height="44" rx="1"/><rect x="150" y="52" width="10" height="36" rx="1"/></g>' +
    '<g><rect x="12" y="40" width="25" height="48" fill="url(#v168c-b1)"/><rect x="12" y="40" width="6" height="48" fill="#7FB4F4" opacity=".55"/><g fill="#FFE08A"><rect x="21" y="46" width="4" height="4" rx="1"/><rect x="28" y="46" width="4" height="4" rx="1"/><rect x="21" y="53" width="4" height="4" rx="1"/><rect x="28" y="53" width="4" height="4" rx="1"/><rect x="21" y="60" width="4" height="4" rx="1"/><rect x="28" y="60" width="4" height="4" rx="1"/><rect x="21" y="67" width="4" height="4" rx="1"/><rect x="28" y="74" width="4" height="4" rx="1"/><rect x="21" y="81" width="4" height="4" rx="1"/></g></g>' +
    '<g><rect x="44" y="22" width="26" height="66" fill="url(#v168c-b2)"/><rect x="44" y="22" width="7" height="66" fill="#9CC8FA" opacity=".55"/><rect x="56" y="9" width="2" height="13" fill="#2A5FBA"/><ellipse cx="57" cy="9" rx="2" ry="2" fill="#FF6B6B"/><g fill="#FFF1B8"><rect x="49" y="28" width="4" height="4" rx="1"/><rect x="56" y="28" width="4" height="4" rx="1"/><rect x="63" y="28" width="4" height="4" rx="1"/><rect x="49" y="36" width="4" height="4" rx="1"/><rect x="63" y="36" width="4" height="4" rx="1"/><rect x="56" y="44" width="4" height="4" rx="1"/><rect x="63" y="44" width="4" height="4" rx="1"/><rect x="49" y="52" width="4" height="4" rx="1"/><rect x="56" y="52" width="4" height="4" rx="1"/><rect x="49" y="60" width="4" height="4" rx="1"/><rect x="63" y="60" width="4" height="4" rx="1"/><rect x="56" y="68" width="4" height="4" rx="1"/><rect x="49" y="76" width="4" height="4" rx="1"/><rect x="63" y="76" width="4" height="4" rx="1"/></g><g fill="#9CD0FF"><rect x="56" y="36" width="4" height="4" rx="1"/><rect x="49" y="44" width="4" height="4" rx="1"/><rect x="63" y="52" width="4" height="4" rx="1"/><rect x="56" y="60" width="4" height="4" rx="1"/><rect x="49" y="68" width="4" height="4" rx="1"/><rect x="63" y="68" width="4" height="4" rx="1"/></g></g>' +
    '<g><rect x="75" y="46" width="21" height="42" fill="url(#v168c-b1)"/><rect x="75" y="46" width="5" height="42" fill="#7FB4F4" opacity=".5"/><g fill="#FFE08A"><rect x="83" y="52" width="4" height="4" rx="1"/><rect x="90" y="52" width="4" height="4" rx="1"/><rect x="83" y="60" width="4" height="4" rx="1"/><rect x="90" y="68" width="4" height="4" rx="1"/><rect x="83" y="76" width="4" height="4" rx="1"/></g></g>' +
    '<g><rect x="99" y="34" width="18" height="54" fill="url(#v168c-b2)"/><rect x="99" y="34" width="5" height="54" fill="#9CC8FA" opacity=".55"/><rect x="99" y="30" width="18" height="5" rx="1" fill="#2A5FBA"/><g fill="#FFF1B8"><rect x="106" y="42" width="4" height="4" rx="1"/><rect x="112" y="42" width="4" height="4" rx="1"/><rect x="106" y="50" width="4" height="4" rx="1"/><rect x="112" y="58" width="4" height="4" rx="1"/><rect x="106" y="66" width="4" height="4" rx="1"/><rect x="112" y="74" width="4" height="4" rx="1"/></g></g>' +
    '<g><rect x="120" y="52" width="22" height="36" fill="url(#v168c-b1)"/><rect x="120" y="52" width="6" height="36" fill="#7FB4F4" opacity=".5"/><rect x="128" y="44" width="8" height="8" rx="1" fill="#24509A"/><g fill="#FFE08A"><rect x="128" y="58" width="4" height="4" rx="1"/><rect x="135" y="58" width="4" height="4" rx="1"/><rect x="128" y="66" width="4" height="4" rx="1"/><rect x="135" y="74" width="4" height="4" rx="1"/></g></g>' +
    '<g><rect x="144" y="62" width="14" height="26" fill="url(#v168c-b2)"/><g fill="#FFF1B8"><rect x="148" y="68" width="4" height="4" rx="1"/><rect x="153" y="76" width="4" height="4" rx="1"/></g></g>' +
    '<rect x="0" y="83" width="160" height="4" fill="#4E7BC4"/><rect x="0" y="87" width="160" height="13" fill="#27477E"/>' +
    '<g fill="#FFE08A" opacity=".9"><rect x="6" y="92.4" width="13" height="2" rx="1"/><rect x="28" y="92.4" width="13" height="2" rx="1"/><rect x="50" y="92.4" width="13" height="2" rx="1"/><rect x="72" y="92.4" width="13" height="2" rx="1"/><rect x="94" y="92.4" width="13" height="2" rx="1"/><rect x="116" y="92.4" width="13" height="2" rx="1"/><rect x="138" y="92.4" width="13" height="2" rx="1"/></g>' +
    '<g><rect x="70" y="64" width="1.6" height="20" fill="#1E3C70"/><ellipse cx="70.8" cy="62.6" rx="4" ry="3" fill="#FFE08A" opacity=".35"/><ellipse cx="70.8" cy="62.6" rx="2.2" ry="1.8" fill="#FFF3B8"/></g>',

  /* 오락실 파크 — 석양 · 네온 오락기 · 천장 현수막 깃발 */
  arcade: '<defs>' +
    '<linearGradient id="v168a-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD27A"/><stop offset=".46" stop-color="#FF8C45"/><stop offset="1" stop-color="#CE4520"/></linearGradient>' +
    '<linearGradient id="v168a-scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#45E8FF"/><stop offset=".5" stop-color="#636BFF"/><stop offset="1" stop-color="#C24BFF"/></linearGradient>' +
    '<radialGradient id="v168a-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF3C4" stop-opacity=".92"/><stop offset="1" stop-color="#FFF3C4" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168a-sky)"/>' +
    '<ellipse cx="128" cy="32" rx="34" ry="30" fill="url(#v168a-glow)"/><ellipse cx="128" cy="32" rx="11" ry="11" fill="#FFF3C4"/>' +
    '<path d="M0 11 Q40 25 80 13 Q120 25 160 11" fill="none" stroke="#7A2A12" stroke-width="1.2" opacity=".8"/>' +
    '<g><polygon points="7,15 13,16.6 10,22" fill="#FFE066"/><polygon points="19,19 25,20.6 22,26" fill="#6FE3FF"/><polygon points="31,22 37,23.4 34,29" fill="#FF7BA8"/><polygon points="43,22.4 49,22.6 46,28.6" fill="#FFE066"/><polygon points="55,19.6 61,18.4 58,25" fill="#9CFF8A"/><polygon points="67,14.2 73,12.4 70,19.4" fill="#6FE3FF"/><polygon points="87,14.2 93,12.4 90,19.4" fill="#FF7BA8"/><polygon points="99,19.6 105,18.4 102,25" fill="#FFE066"/><polygon points="111,22.4 117,22.6 114,28.6" fill="#9CFF8A"/><polygon points="123,22 129,23.4 126,29" fill="#6FE3FF"/><polygon points="135,19 141,20.6 138,26" fill="#FF7BA8"/><polygon points="147,15 153,16.6 150,22" fill="#FFE066"/></g>' +
    '<ellipse cx="130" cy="88" rx="26" ry="7" fill="#5E1A0E" opacity=".45"/>' +
    '<g><rect x="26" y="34" width="52" height="56" rx="5" fill="#2B1B57"/><rect x="26" y="34" width="52" height="12" rx="5" fill="#FFD84D"/><rect x="26" y="42" width="52" height="4" fill="#FFD84D"/>' +
      '<g fill="#FFFBE0"><ellipse cx="31" cy="40" rx="1.7" ry="1.7"/><ellipse cx="38.5" cy="40" rx="1.7" ry="1.7"/><ellipse cx="46" cy="40" rx="1.7" ry="1.7"/><ellipse cx="60" cy="40" rx="1.7" ry="1.7"/><ellipse cx="67.5" cy="40" rx="1.7" ry="1.7"/><ellipse cx="75" cy="40" rx="1.7" ry="1.7"/></g>' +
      '<polygon points="53,36.4 54.5,39.4 57.8,39.8 55.4,42 56,45.2 53,43.6 50,45.2 50.6,42 48.2,39.8 51.5,39.4" fill="#E8412F"/>' +
      '<rect x="32" y="50" width="40" height="26" rx="2.5" fill="url(#v168a-scr)"/><polygon points="32,50 55,50 39,76 32,76" fill="#FFFFFF" opacity=".16"/>' +
      '<g fill="#FFFFFF" opacity=".95"><rect x="41" y="56" width="3" height="3"/><rect x="47" y="56" width="3" height="3"/><rect x="39" y="59.5" width="13" height="5" rx="1"/><rect x="37.5" y="62.5" width="3" height="3"/><rect x="50.5" y="62.5" width="3" height="3"/><rect x="42" y="65" width="2.6" height="2.6"/><rect x="46.4" y="65" width="2.6" height="2.6"/></g>' +
      '<polygon points="63,55.5 64.3,58.4 67.4,58.8 65.1,60.9 65.7,64 63,62.5 60.3,64 60.9,60.9 58.6,58.8 61.7,58.4" fill="#FFE066"/><rect x="59.5" y="67" width="8" height="2.4" rx="1" fill="#FF9AD2"/><rect x="61" y="71" width="5" height="2.4" rx="1" fill="#9CFF8A"/>' +
      '<polygon points="20,90 84,90 76,79 28,79" fill="#E8412F"/><polygon points="28,79 76,79 74,83 26,83" fill="#FF7A5E" opacity=".7"/>' +
      '<rect x="40" y="67" width="2.8" height="12" fill="#1B1038"/><ellipse cx="41.4" cy="66" rx="5" ry="5" fill="#FFD84D"/><ellipse cx="39.8" cy="64.4" rx="1.6" ry="1.4" fill="#FFF6C0"/><ellipse cx="58" cy="85" rx="3.6" ry="3" fill="#FFD84D"/><ellipse cx="68" cy="85" rx="3.6" ry="3" fill="#6FE3FF"/><rect x="46" y="86.6" width="10" height="2.8" rx="1.2" fill="#120A28"/>' +
    '</g>' +
    '<g><rect x="112" y="74" width="34" height="18" rx="2" fill="#FFF3D6"/><polygon points="116,74 122,74 122,92 116,92" fill="#FF5A4A"/><polygon points="128,74 134,74 134,92 128,92" fill="#FF5A4A"/><polygon points="140,74 144,74 144,92 140,92" fill="#FF5A4A"/><polygon points="108,74 150,74 145,63 113,63" fill="#E8412F"/><polygon points="113,63 145,63 143,67 111,67" fill="#FF8A6E" opacity=".6"/><ellipse cx="122" cy="94" rx="4" ry="4" fill="#2B1B57"/><ellipse cx="136" cy="94" rx="4" ry="4" fill="#2B1B57"/><ellipse cx="122" cy="94" rx="1.6" ry="1.6" fill="#FFD84D"/><ellipse cx="136" cy="94" rx="1.6" ry="1.6" fill="#FFD84D"/></g>' +
    '<path d="M0 91 Q50 87 100 90 T160 89 V100 H0 Z" fill="#7A2716"/>' +
    '<g opacity=".9"><ellipse cx="10" cy="60" rx="1.6" ry="1.6" fill="#FFE066"/><ellipse cx="18" cy="48" rx="1.2" ry="1.2" fill="#6FE3FF"/><ellipse cx="92" cy="44" rx="1.4" ry="1.4" fill="#FF7BA8"/><ellipse cx="106" cy="54" rx="1.2" ry="1.2" fill="#FFE066"/><ellipse cx="14" cy="78" rx="1.2" ry="1.2" fill="#9CFF8A"/></g>',

  /* 오션 먹방 — 심해 빛줄기 · 아기포식자 물고기 · 산호 · 해초 · 모래 */
  fish: '<defs>' +
    '<linearGradient id="v168q-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7EEBFF"/><stop offset=".34" stop-color="#2CB4EA"/><stop offset=".7" stop-color="#0F6FB8"/><stop offset="1" stop-color="#083A72"/></linearGradient>' +
    '<linearGradient id="v168q-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE7B0"/><stop offset="1" stop-color="#E8B96A"/></linearGradient>' +
    '</defs>' +
    '<rect width="160" height="100" fill="url(#v168q-sea)"/>' +
    '<g fill="#FFFFFF"><polygon points="18,0 34,0 58,72 34,72" opacity=".13"/><polygon points="66,0 78,0 96,66 80,66" opacity=".1"/><polygon points="118,0 128,0 142,62 128,62" opacity=".09"/></g>' +
    '<path d="M0 9 Q20 5 40 9 T80 9 T120 9 T160 9" fill="none" stroke="#FFFFFF" stroke-width="1.2" opacity=".38"/>' +
    '<g fill="#FFFFFF" opacity=".32"><ellipse cx="30" cy="26" rx="2.4" ry="2.4"/><ellipse cx="44" cy="40" rx="1.6" ry="1.6"/><ellipse cx="132" cy="48" rx="2" ry="2"/><ellipse cx="96" cy="22" rx="1.3" ry="1.3"/><ellipse cx="64" cy="16" rx="1.8" ry="1.8"/><ellipse cx="146" cy="26" rx="1.2" ry="1.2"/></g>' +
    '<g fill="none" stroke="#FFFFFF" stroke-width=".9" opacity=".55"><ellipse cx="120" cy="30" rx="3.2" ry="3.2"/><ellipse cx="110" cy="18" rx="2" ry="2"/><ellipse cx="150" cy="38" rx="2.2" ry="2.2"/></g>' +
    '<g><polygon points="140,40 149,35.4 149,44.6" fill="#0A4E8C" opacity=".55"/><ellipse cx="136" cy="40" rx="4.4" ry="2.2" fill="#0A4E8C" opacity=".55"/><polygon points="24,58 15,54 15,62" fill="#0A4E8C" opacity=".4"/><ellipse cx="28" cy="58" rx="4" ry="2" fill="#0A4E8C" opacity=".4"/></g>' +
    '<path d="M0 87 Q26 81 52 86 T104 84 T160 88 V100 H0 Z" fill="url(#v168q-sand)"/>' +
    '<g fill="#FF7E9D"><rect x="10" y="74" width="3.4" height="14" rx="1.7"/><rect x="15" y="69" width="3.4" height="19" rx="1.7"/><rect x="20" y="76" width="3.4" height="12" rx="1.7"/><rect x="25" y="72" width="3.4" height="16" rx="1.7"/><ellipse cx="11.7" cy="74" rx="2.4" ry="2.4"/><ellipse cx="16.7" cy="69" rx="2.6" ry="2.6"/><ellipse cx="21.7" cy="76" rx="2.4" ry="2.4"/><ellipse cx="26.7" cy="72" rx="2.4" ry="2.4"/></g>' +
    '<g fill="#FFB45C"><rect x="138" y="76" width="3" height="12" rx="1.5"/><rect x="143" y="72" width="3" height="16" rx="1.5"/><rect x="148" y="78" width="3" height="10" rx="1.5"/><ellipse cx="139.5" cy="76" rx="2.2" ry="2.2"/><ellipse cx="144.5" cy="72" rx="2.4" ry="2.4"/><ellipse cx="149.5" cy="78" rx="2.2" ry="2.2"/></g>' +
    '<g fill="none" stroke="#2FD39A" stroke-width="2.2" stroke-linecap="round"><path d="M52 90 Q47 81 52 73 Q57 65 52 57"/><path d="M58 90 Q63 84 58 78"/><path d="M108 90 Q113 82 108 74 Q103 66 108 58"/><path d="M115 90 Q111 84 115 79"/></g>' +
    '<g><polygon points="93,56 110,42 105,56 110,70" fill="#F0701F"/><polygon points="72,44 80,33 86,45" fill="#FF7E2E"/><polygon points="73,68 79,77 84,67" fill="#FF7E2E"/><ellipse cx="72" cy="56" rx="23" ry="12.6" fill="#FF9A3D"/><ellipse cx="73" cy="61" rx="18" ry="6.6" fill="#FFD08A" opacity=".9"/><polygon points="64,44 69,44 75,68 70,68" fill="#FFFFFF" opacity=".55"/><polygon points="78,44 83,44 89,68 84,68" fill="#FFFFFF" opacity=".55"/><polygon points="69,57 76,52 79,60" fill="#FFB35C"/><ellipse cx="57" cy="52" rx="4" ry="4" fill="#FFFFFF"/><ellipse cx="56.2" cy="52.3" rx="2.1" ry="2.1" fill="#17233F"/><ellipse cx="55.4" cy="51.4" rx=".8" ry=".8" fill="#FFFFFF"/><ellipse cx="61.6" cy="60" rx="2.6" ry="1.6" fill="#FF5A4A" opacity=".4"/><path d="M49.6 58.6 Q52.6 60.6 56 58.4" fill="none" stroke="#A84E12" stroke-width="1.3" stroke-linecap="round"/></g>' +
    '<g><polygon points="30,45 23,41 23,49" fill="#3FD0F5"/><ellipse cx="30" cy="45" rx="7" ry="3.6" fill="#6FE3FF"/><ellipse cx="27.8" cy="44.4" rx="1.2" ry="1.2" fill="#123A66"/><polygon points="29,42 32,39 34,43" fill="#3FD0F5"/></g>' +
    '<g><polygon points="118,68 128,61 128,75" fill="#E8502E"/><ellipse cx="119" cy="68" rx="9" ry="4.6" fill="#FF6B4A"/><rect x="114" y="63.4" width="3.4" height="9.2" rx="1.6" fill="#FFF6E6"/><rect x="121" y="63.4" width="3.4" height="9.2" rx="1.6" fill="#FFF6E6"/><ellipse cx="112" cy="66.6" rx="1.4" ry="1.4" fill="#17233F"/></g>' +
    '<g><polygon points="98,89 99.6,92.4 103.4,92.8 100.6,95.4 101.3,99 98,97.2 94.7,99 95.4,95.4 92.6,92.8 96.4,92.4" fill="#FF8A5C"/></g>'
};
function emblemSvg(w) {
  var inner = (w && own(ART, w.emblem)) ? ART[w.emblem] : ART.sun;
  return '<svg class="v153-wh-emblem" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + inner + '</svg>';
}

var WORLD_BY_ID = {};
for (var wi = 0; wi < WORLDS.length; wi++) WORLD_BY_ID[WORLDS[wi].id] = WORLDS[wi];
var FIELD_IDS = { plaza: 1, forest: 1, medieval: 1, city: 1 };

var stats = {
  opens: 0, closes: 0, enters: 0, broadcasts: 0, funLoopNotify: 0,
  saved: 0, placed: 0, slotHidden: 0, kaykitErrors: 0, errors: 0, boots: 0
};
var currentThemeId = 'plaza';
var _loaded = false;
var _booted = false;
var _bound = false;

function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function num(v, d) { var n = +v; return isFinite(n) ? n : d; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
}

function worldIds() { var a = []; for (var i = 0; i < WORLDS.length; i++) a.push(WORLDS[i].id); return a; }
function getWorld(id) { return (id != null && own(WORLD_BY_ID, String(id))) ? WORLD_BY_ID[String(id)] : null; }

/* ================================================================ 2) 세이브 — D.game.worldHub 하위 키만 (SAVE_KEY/SAVE_VERSION 불변) */
function defaultWorldHubState() {
  return { v: STATE_V, theme: 'plaza', lastWorld: 'plaza', visited: [], lastAt: 0 };
}
function _preLoad() { return !_loaded && typeof D.load === 'function'; }

function ensureState() {
  var g = null;
  try { g = D.game; } catch (e) {}
  if (!g || typeof g !== 'object') return defaultWorldHubState();
  var s = g[SUBKEY];
  if (!s || typeof s !== 'object' || Array.isArray(s)) s = g[SUBKEY] = defaultWorldHubState();
  if (typeof s.theme !== 'string' || !FIELD_IDS[s.theme]) s.theme = 'plaza';
  if (typeof s.lastWorld !== 'string' || !own(WORLD_BY_ID, s.lastWorld)) s.lastWorld = s.theme;
  if (!Array.isArray(s.visited)) s.visited = [];
  var clean = [];
  for (var i = 0; i < s.visited.length; i++) {
    var id = s.visited[i];
    if (typeof id === 'string' && own(WORLD_BY_ID, id) && clean.indexOf(id) < 0) clean.push(id);
  }
  s.visited = clean;
  if (typeof s.lastAt !== 'number' || !isFinite(s.lastAt)) s.lastAt = 0;
  if (typeof s.v !== 'number' || !isFinite(s.v)) s.v = STATE_V;
  return s;
}

function persist() {
  if (_preLoad()) return false;
  try {
    if (typeof D.save === 'function') {
      var ok = D.save();
      if (ok) stats.saved++;
      return !!ok;
    }
  } catch (e) { stats.errors++; }
  return false;
}

function getTheme() {
  try {
    var g = D.game;
    var s = g && g[SUBKEY];
    if (s && typeof s.theme === 'string' && FIELD_IDS[s.theme]) return s.theme;
  } catch (e) {}
  return currentThemeId;
}

/* ================================================================ 3) KayKitCatalog 연동 준비 상태 (유/무 폴백) */
function kaykitInfo(world) {
  if (!world) return { ready: false, count: 0, text: '', source: 'none', note: '' };
  var note = world.kind === 'arcade' ? '미니게임 5종' : world.kind === 'aqua' ? '심해 아쿠아' : '기본 홈';
  if (!world.kaykitTheme) {
    return { ready: false, count: 0, text: '', source: 'none', note: note, theme: null };
  }
  var count = num(world.kaykitCount, 0);
  var source = 'static';
  var KC = root.KayKitCatalog;
  if (KC && typeof KC.getTheme === 'function') {
    try {
      var t = KC.getTheme(world.kaykitTheme);
      var c = t ? num((t.counts && t.counts.total) != null ? t.counts.total : (t.models && t.models.length), 0) : 0;
      if (c > 0) { count = c; source = 'catalog'; }
      else if (typeof KC.isReady === 'function' && !KC.isReady()) source = 'catalog-pending';
    } catch (e) { stats.kaykitErrors++; }
  }
  /* v162: 개발자 문구(에셋 수/CC0)는 화면에 내보내지 않는다 — count·source 는 진단용 숫자만 유지, text 는 빈 문자열 */
  return {
    ready: count > 0, count: count, theme: world.kaykitTheme, source: source,
    text: '', note: ''
  };
}
function kaykitCount(theme) {
  var w = null;
  for (var i = 0; i < WORLDS.length; i++) if (WORLDS[i].kaykitTheme === theme) w = WORLDS[i];
  if (!w) return 0;
  return kaykitInfo(w).count;
}
function primeKaykit() {
  var KC = root.KayKitCatalog;
  if (!KC) return false;
  try {
    if (typeof KC.isReady === 'function' && KC.isReady()) return true;
    if (typeof KC.loadCatalog === 'function') {
      var p = KC.loadCatalog();
      if (p && typeof p.then === 'function') {
        try { p.then(function () { try { if (isOpen()) renderCards(); } catch (e) {} }, function () {}); } catch (e) {}
      }
    }
  } catch (e) { stats.kaykitErrors++; }
  return false;
}

/* ================================================================ 4) 테마 적용 — 뱃지 · 배경 색감 */
function applyTheme(id, silent) {
  var w = getWorld(id);
  if (!w || w.kind !== 'field') return false;
  currentThemeId = w.id;
  var doc = root.document;
  try {
    if (doc && doc.body && doc.body.setAttribute) doc.body.setAttribute('data-v153-world', w.id);
    var de = doc && doc.documentElement;
    if (de && de.style && typeof de.style.setProperty === 'function') de.style.setProperty('--v153-world-accent', w.accentColor);
    var tint = doc && doc.getElementById ? doc.getElementById(TINT_ID) : null;
    if (tint) tint.setAttribute('data-world', w.id);
  } catch (e) { stats.errors++; }
  refreshButton();
  if (!silent) { /* 조용한 복원 외에는 추가 효과 없음(틴트는 CSS 전환) */ }
  return true;
}
function restoreTheme() {
  var t = getTheme();
  return applyTheme(t, true);
}

/* ================================================================ 5) 순수 기하 — 0px² 슬롯 선택 모델 */
function overlapArea(a, b) {
  if (!a || !b) return 0;
  var ax2 = a.x + a.w, ay2 = a.y + a.h, bx2 = b.x + b.w, by2 = b.y + b.h;
  var w = Math.min(ax2, bx2) - Math.max(a.x, b.x);
  var h = Math.min(ay2, by2) - Math.max(a.y, b.y);
  return (w > 0 && h > 0) ? w * h : 0;
}
function inflate(r, g) { return { x: r.x - g, y: r.y - g, w: r.w + 2 * g, h: r.h + 2 * g }; }
function layoutMode(vw, vh) {
  return (vw > vh && vh <= 560) ? 'landscape' : 'portrait';
}
function mhCtxRect(vw, vh) {
  var m = LAYOUT.mh;
  var bottom = clamp(vh - m.vhGap, m.bottomMin, m.bottomMax);
  return { x: vw - m.right - m.w, y: vh - bottom - m.h, w: m.w, h: m.h };
}
/* hudRect(선택): 실측 #hudTR {x,y,w,h} — 있으면 그 아래·오른쪽에 붙는 슬롯을 실측값으로 만든다(펼침/접힘·가로/세로 공용).
   없으면 CSS 와 1:1 인 LAYOUT 기본값(접힘 세로 390×844 → 그리드 맨 아래 오른쪽 칸 346,100 · 가로 844×390 → 바로 아래 줄 808,36)을 쓴다. */
function candidateSlots(vw, vh, hudRect) {
  var L = [], mode = layoutMode(vw, vh);
  var land = mode === 'landscape';
  var base = land ? LAYOUT.landHudTR : LAYOUT.hudTR;
  var hr = (hudRect && hudRect.w > 0 && hudRect.h > 0) ? hudRect : null;
  var hrX = hr ? hr.x : (vw - base.right - base.w), hrY = hr ? hr.y : base.top;
  var hrW = hr ? hr.w : base.w, hrH = hr ? hr.h : base.h;
  var hrR = hrX + hrW, hrB = hrY + hrH;
  var w = land ? LAYOUT.lW : LAYOUT.pW, h = land ? LAYOUT.lH : LAYOUT.pH, gap = land ? LAYOUT.lGap : LAYOUT.pGap;
  if (land) {
    /* L1: #hudTR 1행 바로 아래 — 오른쪽 끝을 #hudTR 오른쪽 끝에 맞춘다 (808,36) */
    L.push({ id: 'l-under-hud', anchor: 'hudTR', rect: { x: hrR - w, y: hrB + gap, w: w, h: h } });
    /* L2: 바로 아래 줄 왼쪽 열 정렬 */
    L.push({ id: 'l-under-hud-left', anchor: 'hudTR', rect: { x: hrX, y: hrB + gap, w: w, h: h } });
    L.push({ id: 'l-left', rect: { x: LAYOUT.lLeft, y: LAYOUT.lAltTop, w: w, h: h } });
  } else {
    /* P1: #hudTR 그리드의 «맨 아래 오른쪽 칸» — 34×34 · 줄 간격 5 그대로, 오른쪽 열(petRing·더보기)과 수직 정렬.
       칸이 비어 있을 때만(겹치는 상단 원형 버튼 0) 이 자리를 쓴다(tight: 상단 버튼은 정확히 겹침 0 만 검사) */
    L.push({ id: 'p-grid-cell', anchor: 'hudTR', inside: true, tight: true, rect: { x: hrR - w, y: hrB - h, w: w, h: h } });
    /* P2: 그리드가 꽉 차 있으면 바로 아래 줄 오른쪽 정렬(겹침 0 + 다른 장애물과 8px) */
    L.push({ id: 'p-below-block', anchor: 'hudTR', rect: { x: hrR - w, y: hrB + gap, w: w, h: h } });
  }
  return L;
}
/* present: { hudTR, hudTL, heroHud, funChip, mhCtx } — 기본은 전부 표시(가장 보수적) */
function modelObstacles(vw, vh, present) {
  var p = present || {};
  var on = function (k) { return p[k] !== false; };
  var out = [], mode = layoutMode(vw, vh);
  if (mode === 'landscape') {
    if (on('hudTL')) out.push({ name: 'hudTL', x: LAYOUT.landHudTL.left, y: LAYOUT.landHudTL.top, w: LAYOUT.landHudTL.w, h: LAYOUT.landHudTL.h });
    if (on('hudTR')) out.push({ name: 'hudTR', x: vw - LAYOUT.landHudTR.right - LAYOUT.landHudTR.w, y: LAYOUT.landHudTR.top, w: LAYOUT.landHudTR.w, h: LAYOUT.landHudTR.h });
    if (on('heroHud')) out.push({ name: 'heroHud', x: LAYOUT.landHero.left, y: LAYOUT.landHero.top, w: LAYOUT.landHero.w, h: LAYOUT.landHero.h });
    if (on('funChip')) out.push({ name: 'v152FunChip', x: LAYOUT.landFun.left, y: LAYOUT.landFun.top, w: LAYOUT.landFun.w, h: LAYOUT.landFun.h });
  } else {
    if (on('hudTR')) out.push({ name: 'hudTR', x: vw - LAYOUT.hudTR.right - LAYOUT.hudTR.w, y: LAYOUT.hudTR.top, w: LAYOUT.hudTR.w, h: LAYOUT.hudTR.h });
    if (on('hudTL')) out.push({ name: 'hudTL', x: LAYOUT.hudTL.left, y: LAYOUT.hudTL.top, w: LAYOUT.hudTL.w, h: LAYOUT.hudTL.h });
    if (on('funChip')) out.push({ name: 'v152FunChip', x: vw - LAYOUT.funChip.right - LAYOUT.funChip.w, y: LAYOUT.funChip.top, w: LAYOUT.funChip.w, h: LAYOUT.funChip.h });
    /* v163: 접힘 기본 5칸(petRing·오락실·가방·더보기·접기) → 오른쪽 열 오락실/더보기, 왼쪽 열 오락실/가방/접기. 맨 아래 오른쪽 칸만 비어 있다 */
    if (on('hudBtn')) {
      var hx2 = vw - LAYOUT.hudTR.right - LAYOUT.hudTR.w, hy0 = LAYOUT.hudTR.top;
      out.push({ name: 'hudBtn', tight: true, x: hx2, y: hy0, w: LAYOUT.pW, h: LAYOUT.pH });
      out.push({ name: 'hudBtn', tight: true, x: hx2 + LAYOUT.pW + LAYOUT.pGap, y: hy0, w: LAYOUT.pW, h: LAYOUT.pH });
      out.push({ name: 'hudBtn', tight: true, x: hx2, y: hy0 + (LAYOUT.pH + LAYOUT.pGap), w: LAYOUT.pW, h: LAYOUT.pH });
      out.push({ name: 'hudBtn', tight: true, x: hx2 + LAYOUT.pW + LAYOUT.pGap, y: hy0 + (LAYOUT.pH + LAYOUT.pGap), w: LAYOUT.pW, h: LAYOUT.pH });
      out.push({ name: 'hudBtn', tight: true, x: hx2, y: hy0 + 2 * (LAYOUT.pH + LAYOUT.pGap), w: LAYOUT.pW, h: LAYOUT.pH });
    }
  }
  if (on('mhCtx')) { var r = mhCtxRect(vw, vh); r.name = 'v152mhCtx'; out.push(r); }
  return out;
}
/* 후보 슬롯을 순서대로 검사 → 모든 장애물과 GAP 이상 떨어진 첫 슬롯. 없으면 null(숨김).
   anchor 슬롯은 붙는 기준인 hudTR bbox 안이면(inside: 그리드 칸) 기준 검사를 건너뛰고, 밖이면(#hudTR 바로 아래 줄) 겹침 0 만 본다.
   tight 장애물(보이는 상단 원형 버튼 하나하나)은 줄 간격 그대로 이웃하므로 정확히 겹침 0 만 본다. 나머지는 GAP 8 검사. */
function chooseSlot(vw, vh, obstacles, slots) {
  var list = slots || candidateSlots(vw, vh), obs = obstacles || [];
  for (var i = 0; i < list.length; i++) {
    var sl = list[i], r = sl.rect;
    if (r.x < 4 || r.y < 2 || r.x + r.w > vw - 4 || r.y + r.h > vh - 2) continue;
    var ok = true;
    for (var j = 0; j < obs.length; j++) {
      var o = obs[j];
      if (sl.anchor && o.name === sl.anchor) { if (sl.inside) continue; if (overlapArea(r, o) > 0) { ok = false; break; } continue; }
      /* 칸 이웃(상단 원형 버튼)은 그리드 줄 간격(5px) 그대로 붙으므로 정확히 겹침 0 만 본다 */
      if (o.tight || (sl.tight && o.name === 'hudBtn')) { if (overlapArea(r, o) > 0) { ok = false; break; } continue; }
      if (overlapArea(r, inflate(o, GAP)) > 0.5) { ok = false; break; }
    }
    if (ok) return { id: sl.id, rect: { x: r.x, y: r.y, w: r.w, h: r.h } };
  }
  return null;
}
function btnRect(vw, vh, present) {
  var c = chooseSlot(vw, vh, modelObstacles(vw, vh, present));
  return c ? c.rect : null;
}

/* ================================================================ 6) 표시 규칙 (순수) */
function shouldShow(env) {
  env = env || {};
  if (env.mode !== 'field') return false;
  if (env.modalOpen || env.arcadePlay || env.arcadeResult || env.hudMenuOpen || env.hudEdit) return false;
  return true;
}

/* ================================================================ 7) DOM — CSS 자동 주입 · 버튼 · 모달 · 틴트 */
function installCss(doc) {
  doc = doc || root.document;
  if (!doc || !doc.head) return null;
  var ex = doc.getElementById(STYLE_ID) || (doc.querySelector ? doc.querySelector('link[data-v153-wh]') : null);
  if (ex) return ex;
  var link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.id = STYLE_ID;
  link.href = CSS_HREF;
  link.setAttribute('data-v153-wh', '1');
  doc.head.appendChild(link);
  return link;
}

var SVG_X = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
  '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

/* v168(#44425): 헤더 「옷장」 — OS 셔츠 이모지 폐기 · viewBox 0 0 24 24 인라인 벡터 코트 아이콘(<circle> 0) */
var SVG_COAT = '<svg class="v153-wh-coat" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
  '<path d="M9.2 3.9 12 6.1l2.8-2.2 4.1 2.7-1.6 3.3-1.6-.8v9.4a1.2 1.2 0 0 1-1.2 1.2H8.5a1.2 1.2 0 0 1-1.2-1.2V9.1l-1.6.8-1.6-3.3z"/>' +
  '<path d="M12 6.1v13.6"/></svg>';

/* v163(#69073): 월드 버튼 원형 지구 SVG — 상단 원형 아이콘 비율 65%(22/34) · <circle> 없이 path·ellipse 만 */
var GLOBE_SVG = '<svg class="v153-wh-globe" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
  '<path d="M12 2.6a9.4 9.4 0 1 0 0 18.8a9.4 9.4 0 1 0 0-18.8Z"/>' +
  '<ellipse cx="12" cy="12" rx="4.1" ry="9.4"/>' +
  '<path d="M2.9 8.7h18.2M2.9 15.3h18.2"/></svg>';

function modalHTML() {
  return '' +
    '<div class="v153-wh-sheet" id="v153WhSheet" role="dialog" aria-modal="true" aria-labelledby="v153WhTitle">' +
      '<header class="v153-wh-head">' +
        '<div class="v153-wh-titlewrap">' +
          '<span class="v153-wh-kicker">GAME WORLD HUB</span>' +
          '<h2 class="v153-wh-title" id="v153WhTitle">게임 속 세상</h2>' +
        '</div>' +
        '<button type="button" id="v153WhWardrobe" class="v153-wh-wardrobe" aria-label="모험가 옷장 열기">' + SVG_COAT + '<span class="v153-wh-wardtext">옷장</span></button>' +
        '<button type="button" id="v153WhClose" class="v153-wh-close" aria-label="닫기">' + SVG_X + '</button>' +
      '</header>' +
      '<div class="v153-wh-grid" id="v153WhGrid" role="list" aria-label="월드 목록"></div>' +
      '<p class="v153-wh-foot" id="v153WhFoot">월드를 고르면 바로 이동해요</p>' +
    '</div>';
}

function ensureDom(doc) {
  doc = doc || root.document;
  if (!doc || !doc.body) return null;
  installCss(doc);

  var btn = doc.getElementById(BTN_ID);
  if (!btn) {
    btn = doc.createElement('button');
    btn.type = 'button';
    btn.id = BTN_ID;
    btn.className = 'v153-wh-btn v153-wh-off';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-label', '월드');
    btn.innerHTML = GLOBE_SVG;
    doc.body.appendChild(btn);
  }

  var modal = doc.getElementById(MODAL_ID);
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = MODAL_ID;
    modal.className = 'v9-modal v153-wh-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = modalHTML();
    doc.body.appendChild(modal);
  }

  var tint = doc.getElementById(TINT_ID);
  if (!tint) {
    tint = doc.createElement('div');
    tint.id = TINT_ID;
    tint.className = 'v153-wh-tint';
    tint.setAttribute('aria-hidden', 'true');
    tint.setAttribute('data-world', getTheme());
    doc.body.appendChild(tint);
  }
  return { btn: btn, modal: modal, tint: tint };
}

function refreshButton() {
  var doc = root.document;
  if (!doc || !doc.getElementById) return false;
  var btn = doc.getElementById(BTN_ID);
  if (!btn) return false;
  var w = getWorld(getTheme()) || WORLDS[0];
  btn.setAttribute('data-world', w.id);
  btn.setAttribute('aria-label', '월드');
  btn.title = '게임 속 세상 — 지금 ' + w.name;
  return true;
}

function renderCards() {
  var doc = root.document;
  var grid = doc && doc.getElementById ? doc.getElementById('v153WhGrid') : null;
  if (!grid) return false;
  var cur = getTheme();
  var html = '';
  for (var i = 0; i < WORLDS.length; i++) {
    var w = WORLDS[i];
    var isCur = w.id === cur;
    var g = (w.gradient && w.gradient.length >= 2) ? w.gradient : [w.accentColor, w.accentColor];
    /* v168(#44425): 썸네일은 배지가 덮지 않는 풀블리드 16:10 일러스트 — 배지는 이름 옆 칩, 선택 카드는 금색 「현재」 칩 */
    html += '<button type="button" class="v153-wh-card' + (isCur ? ' current' : '') + '" role="listitem"' +
      ' data-world="' + w.id + '" data-kind="' + w.kind + '"' +
      ' style="--v153-c:' + w.accentColor + ';--v153-g1:' + g[0] + ';--v153-g2:' + g[1] + '"' +
      (isCur ? ' aria-current="true"' : '') + ' aria-label="' + esc(w.name + ' — ' + w.desc + ' · ' + w.badge) + '">' +
      '<span class="v153-wh-thumb">' + emblemSvg(w) + '</span>' +
      '<span class="v153-wh-info">' +
        '<span class="v153-wh-namerow">' +
          '<span class="v153-wh-tag ' + (w.status === 'preview' ? 'preview' : 'ready') + '">' + esc(w.badge) + '</span>' +
          (isCur ? '<span class="v153-wh-cur">현재</span>' : '') +
        '</span>' +
        '<b class="v153-wh-name">' + esc(w.name) + '</b>' +
        '<span class="v153-wh-desc">' + esc(w.desc) + '</span>' +
      '</span>' +
    '</button>';
  }
  grid.innerHTML = html;
  return true;
}

function isOpen() {
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  return !!(m && m.classList && m.classList.contains('open'));
}
function open(opts) {
  ensureDom();
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  renderCards();
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  stats.opens++;
  primeKaykit();
  syncButton();
  if (!opts || opts.focus !== false) {
    try {
      var first = m.querySelector ? m.querySelector('.v153-wh-card') : null;
      if (first && typeof first.focus === 'function') first.focus();
    } catch (e) {}
  }
  return true;
}
function close() {
  var doc = root.document;
  var m = doc && doc.getElementById ? doc.getElementById(MODAL_ID) : null;
  if (!m) return false;
  var was = m.classList.contains('open');
  m.classList.remove('open');
  m.setAttribute('aria-hidden', 'true');
  if (was) stats.closes++;
  syncButton();
  return was;
}
function toggle() { return isOpen() ? (close(), false) : open(); }

function syncButton() {
  var doc = root.document;
  if (!doc || !doc.getElementById) return false;
  var btn = doc.getElementById(BTN_ID);
  if (!btn) return false;
  var body = doc.body;
  var env = {
    mode: (D.app && D.app.mode) ? D.app.mode : ((body && body.classList && body.classList.contains('mode-field')) ? 'field' : 'boot'),
    modalOpen: !!(doc.querySelector && doc.querySelector('.v9-modal.open, .v96-modal.open')),
    arcadePlay: !!(doc.querySelector && doc.querySelector('#arcadePlay.show')),
    arcadeResult: !!(doc.querySelector && doc.querySelector('#arcadeResult.show')),
    hudMenuOpen: !!(doc.querySelector && doc.querySelector('#hudMenu.open')),
    hudEdit: !!(body && body.classList && body.classList.contains('hud-edit'))
  };
  var known = (env.mode === 'field' || env.mode === 'arcade' || env.mode === 'cafe' || env.mode === 'arena' || env.mode === 'dungeon');
  if (!known) { btn.classList.remove('v153-wh-off'); return false; }   /* boot/title: CSS(body:not(.mode-field)) 에 맡김 */
  var show = shouldShow(env) && !btn.classList.contains('v153-wh-noslot');
  btn.classList.toggle('v153-wh-off', !show);
  return show;
}

/* ================================================================ 8) 실행 중 실측 배치 (placeUI) */
function _isVisible(doc, el) {
  if (!el) return false;
  try {
    var cs = root.getComputedStyle ? root.getComputedStyle(el) : null;
    if (cs) {
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      if (cs.opacity !== '' && cs.opacity != null && +cs.opacity < 0.05) return false;
    }
  } catch (e) {}
  return true;
}
function _rectOf(el) {
  try {
    var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (!r || !(r.width > 0) || !(r.height > 0)) return null;
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  } catch (e) { return null; }
}
/* 실측 레이아웃이 있으면(브라우저) 장애물 rect 배열, 없으면(jsdom) null → CSS 기본값 사용 */
function measureObstacles(doc) {
  if (!doc || !doc.getElementById) return null;
  var hudTR = doc.getElementById('hudTR');
  var probe = _rectOf(hudTR);
  if (!probe) return null;
  var out = [];
  var seen = [];
  /* [name, selector] — name 은 modelObstacles 와 같은 이름(anchor 'hudTR' 판정에 쓴다) */
  var sels = [['hudTR', '#hudTR'], ['hudTL', '#hudTL'], ['v152mhCtx', '#v152mhCtx'], ['funChip', '#flMini'], ['v152FunChip', '#v152FunChip'], ['funChip', '.v152-fl-chip']];
  for (var i = 0; i < sels.length; i++) {
    var list = [];
    try { var el = doc.querySelector(sels[i][1]); if (el) list.push(el); } catch (e) {}
    for (var j = 0; j < list.length; j++) {
      var e2 = list[j];
      if (seen.indexOf(e2) >= 0) continue;
      seen.push(e2);
      if (e2.id === BTN_ID || !_isVisible(doc, e2)) continue;
      var r = _rectOf(e2);
      if (r) { r.name = sels[i][0]; out.push(r); }
    }
  }
  /* v163: #hudTR 안의 보이는 원형 버튼 하나하나(겹침 0 만 보는 tight 장애물) — 그리드의 빈 칸인지 실측으로 확인한다 */
  try {
    var btns = doc.querySelectorAll ? doc.querySelectorAll('#hudTR .v9-iconbtn, #hudTR #petRing, #hudTR button') : [];
    for (var bi = 0; bi < btns.length; bi++) {
      var be = btns[bi];
      if (seen.indexOf(be) >= 0 || be.id === BTN_ID || !_isVisible(doc, be)) continue;
      seen.push(be);
      var br = _rectOf(be);
      if (br && br.w > 4 && br.h > 4) { br.name = 'hudBtn'; br.tight = true; out.push(br); }
    }
  } catch (e) {}
  return out;
}
function _setImp(el, prop, val) { try { el.style.setProperty(prop, val, 'important'); } catch (e) {} }
function _clrImp(el, prop) { try { el.style.removeProperty(prop); } catch (e) {} }

function placeUI() {
  var doc = root.document;
  var btn = doc && doc.getElementById ? doc.getElementById(BTN_ID) : null;
  if (!btn) return null;
  var vw = num(root.innerWidth, 0), vh = num(root.innerHeight, 0);
  if (vw < 1 || vh < 1) return null;
  var mode = layoutMode(vw, vh);
  btn.classList.toggle('v153-wh-land', mode === 'landscape');
  _clrImp(btn, 'left'); _clrImp(btn, 'right'); _clrImp(btn, 'top'); _clrImp(btn, 'bottom');
  var obs = measureObstacles(doc);
  if (!obs) { btn.classList.remove('v153-wh-noslot'); btn.removeAttribute('data-slot'); return null; } /* jsdom: CSS 기본 슬롯 */
  var hudR = null;
  for (var hi = 0; hi < obs.length; hi++) if (obs[hi].name === 'hudTR') { hudR = obs[hi]; break; }
  var choice = chooseSlot(vw, vh, obs, candidateSlots(vw, vh, hudR));
  if (!choice) {
    btn.classList.add('v153-wh-noslot');
    btn.removeAttribute('data-slot');
    stats.slotHidden++;
    syncButton();
    return null;
  }
  btn.classList.remove('v153-wh-noslot');
  btn.setAttribute('data-slot', choice.id);
  _setImp(btn, 'left', choice.rect.x + 'px');
  _setImp(btn, 'top', choice.rect.y + 'px');
  _setImp(btn, 'right', 'auto');
  _setImp(btn, 'bottom', 'auto');
  stats.placed++;
  syncButton();
  return choice;
}

/* ================================================================ 9) 월드 이동 — 기존 모드/구역으로 안전 이동 */
function leaveToField(mode) {
  var app = D.app || {};
  try {
    if (mode === 'arcade') {
      try { if (D.UI && D.UI.arcade && typeof D.UI.arcade.closeHub === 'function') D.UI.arcade.closeHub(true); } catch (e) {}
      try { if (typeof app.exitArcade === 'function') app.exitArcade(false); } catch (e) {}
    } else if (mode === 'cafe') {
      try { if (typeof app.exitCafe === 'function') app.exitCafe(true); } catch (e) {}
    } else if (mode === 'arena') {
      try { if (typeof app.exitArena === 'function') app.exitArena(true); } catch (e) {}
    } else if (mode === 'dungeon') {
      try { if (typeof app.exitDungeon === 'function') app.exitDungeon(true); } catch (e) {}
    }
  } catch (e) { stats.errors++; }
}
function enterFieldWorld(w, res) {
  var app = D.app;
  var mode = (app && app.mode) || '';
  if (mode && mode !== 'field') { leaveToField(mode); res.leftMode = mode; }
  var moved = false;
  try {
    var f = D.W && D.W.field;
    if (f && f.player) {
      f.player.x = PLAZA_SPAWN.x; f.player.z = PLAZA_SPAWN.z; f.player.y = 0;
      f.player.vx = 0; f.player.vz = 0; f.player.vy = 0; f.player.facing = PLAZA_SPAWN.facing;
      moved = true;
    }
    if (D.W && typeof D.W.resetFieldCameraAndBasis === 'function') D.W.resetFieldCameraAndBasis();
    else if (D.W && typeof D.W.resetCam === 'function') D.W.resetCam();
  } catch (e) { stats.errors++; }
  res.action = 'plaza';
  res.moved = moved;
  res.ok = true;
  return res;
}
function enterArcadeWorld(w, res) {
  res.action = 'arcadeHub';
  var A = D.UI && D.UI.arcade;
  if (A && typeof A.openHub === 'function') {
    try { A.openHub(); res.ok = true; res.via = 'openHub'; return res; } catch (e) { stats.errors++; }
  }
  var doc = root.document;
  var btn = doc && doc.getElementById ? doc.getElementById('btnArcade') : null;
  if (btn && typeof btn.click === 'function') {
    try { btn.click(); res.ok = true; res.via = 'button'; return res; } catch (e) { stats.errors++; }
  }
  res.ok = false; res.reason = 'arcade-unavailable';
  return res;
}
function enterAquaWorld(w, res) {
  res.action = 'aqua';
  var stage = 1;
  try {
    var ag = D.game && D.game.arcade && D.game.arcade.games && D.game.arcade.games.aqua;
    if (ag && ag.best) stage = clamp(ag.best | 0, 1, 30);
  } catch (e) {}
  res.stage = stage;
  var A = D.UI && D.UI.arcade;
  if (A && typeof A.startFromHub === 'function') {
    try {
      A.startFromHub('aqua', stage, { mode: 'quick', hot: !!(A.hubMode && A.hubMode.hotMode) });
      res.ok = true; res.via = 'startFromHub'; return res;
    } catch (e) { stats.errors++; }
  }
  if (D.app && typeof D.app.enterArcade === 'function' && D.ARCADE_GAMES && D.ARCADE_GAMES.aqua) {
    try { D.app.enterArcade('aqua', stage, {}); res.ok = true; res.via = 'enterArcade'; return res; } catch (e) { stats.errors++; }
  }
  if (A && typeof A.openHub === 'function') {
    try { A.openHub(); res.ok = true; res.via = 'hub-fallback'; res.action = 'arcadeHub'; return res; } catch (e) { stats.errors++; }
  }
  res.ok = false; res.reason = 'aqua-unavailable';
  return res;
}

function broadcast(w, res) {
  var detail = {
    id: w.id, world: w.id, theme: getTheme(), name: w.name, emoji: w.emoji,
    accent: w.accentColor, kaykitTheme: w.kaykitTheme, status: w.status,
    action: res.action || '', via: res.via || '', mode: (D.app && D.app.mode) || '',
    at: Date.now(), source: 'worldHub'
  };
  try {
    var ev = null;
    if (typeof root.CustomEvent === 'function') {
      try { ev = new root.CustomEvent('cpl:world', { detail: detail }); } catch (e) { ev = null; }
    }
    if (!ev && root.document && typeof root.document.createEvent === 'function') {
      ev = root.document.createEvent('CustomEvent');
      ev.initCustomEvent('cpl:world', false, false, detail);
    }
    if (!ev) ev = { type: 'cpl:world', detail: detail };
    if (typeof root.dispatchEvent === 'function') root.dispatchEvent(ev);
    stats.broadcasts++;
  } catch (e) { stats.errors++; }
  return detail;
}
function notifyFunLoop(w) {
  try {
    var FL = root.FunLoop || D.FunLoop;
    if (FL && typeof FL.notify === 'function') {
      FL.notify('visit', 1, { world: w.id, via: 'worldHub' });
      stats.funLoopNotify++;
    }
  } catch (e) { stats.errors++; }
}

function enterWorld(id, opts) {
  opts = opts || {};
  var w = getWorld(id);
  if (!w) return { ok: false, id: id, reason: 'unknown-world' };
  if (isOpen()) close();
  var res = { ok: true, id: w.id, action: 'plaza', moved: false, via: 'field' };
  if (w.kind === 'arcade') res = enterArcadeWorld(w, res);
  else if (w.kind === 'aqua') res = enterAquaWorld(w, res);
  else res = enterFieldWorld(w, res);
  if (!res.ok) return res;

  var st = ensureState();
  st.lastWorld = w.id;
  st.lastAt = Date.now();
  if (w.kind === 'field') st.theme = w.id;
  if (st.visited.indexOf(w.id) < 0) st.visited.push(w.id);
  if (w.kind === 'field') applyTheme(w.id, !!opts.silent);
  res.saved = persist();
  res.theme = getTheme();
  res.mode = (D.app && D.app.mode) || '';
  res.detail = broadcast(w, res);
  notifyFunLoop(w);
  if (!opts.silent && w.kind === 'field' && D.UI && typeof D.UI.toast === 'function') {
    try {
      D.UI.toast(w.emoji + ' ' + w.name + (w.status === 'preview' ? ' — 테마 적용!' : ' — 광장으로 이동!'), 'good');
    } catch (e) {}
  }
  refreshButton();
  syncButton();
  stats.enters++;
  return res;
}
function go(id, opts) { return enterWorld(id, opts); }

/* ================================================================ 10) 이벤트 바인딩 */
function bindEvents() {
  if (_bound) return true;
  var doc = root.document;
  if (!doc) return false;
  ensureDom(doc);
  var btn = doc.getElementById(BTN_ID);
  var modal = doc.getElementById(MODAL_ID);
  if (btn) {
    btn.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); toggle(); return false; };
  }
  if (modal) {
    modal.onclick = function (e) {
      var t = e && e.target;
      if (t === modal) { close(); return; }
      if (t && t.closest && t.closest('#v153WhWardrobe')) {
        /* v154: 옷장 진입 버튼 — 월드 허브를 닫고 모험가 옷장 모달을 연다 */
        var wd = root.Wardrobe || (D && D.Wardrobe) || (root.CPL && root.CPL.Wardrobe);
        if (wd && typeof wd.open === 'function') { close(); wd.open(); }
        return;
      }
      if (t && t.closest && t.closest('#v153WhClose')) { close(); return; }
      var card = t && t.closest ? t.closest('.v153-wh-card[data-world]') : null;
      if (card) { enterWorld(card.getAttribute('data-world')); return; }
    };
  }
  try {
    doc.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      var k = e && (e.key || e.keyCode);
      if (k === 'Escape' || k === 'Esc' || k === 27) { close(); if (e.preventDefault) e.preventDefault(); }
    });
  } catch (e) {}
  try {
    /* v163: #hudTR 접힘/펼침(body.tr-collapsed)이 바뀌면 그리드 칸 수가 달라진다 → 실측 재배치 */
    if (root.MutationObserver && doc.body) {
      var _moC = doc.body.classList.contains('tr-collapsed');
      var _mo = new root.MutationObserver(function () {
        var c = doc.body.classList.contains('tr-collapsed');
        if (c !== _moC) {
          _moC = c;
          placeUI();
          /* 새로 나타난 원형 버튼이 등장 애니메이션(스케일·이동) 중이면 그 순간 실측 rect 가 어긋나므로 잠시 뒤 한 번 더 맞춘다 */
          try { setTimeout(function () { try { placeUI(); } catch (e) {} }, 90); setTimeout(function () { try { placeUI(); } catch (e) {} }, 330); } catch (e) {}
        }
      });
      _mo.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
    }
  } catch (e) {}
  try {
    root.addEventListener('resize', function () { placeUI(); });
    root.addEventListener('orientationchange', function () { placeUI(); });
    if (doc.addEventListener) doc.addEventListener('visibilitychange', function () { if (!doc.hidden) { syncButton(); } });
  } catch (e) {}
  _bound = true;
  return true;
}

/* ================================================================ 11) UI 훅 — 필드 진입/모드 전환/문맥 버튼 변화 때만 재배치 (스로틀) */
var _placeAt = 0, _ctxAt = 0, _ctxMhShown = false;
function onHudRefresh() {
  try {
    syncButton();
    var now = Date.now();
    if (now - _placeAt > 250) { _placeAt = now; placeUI(); }
  } catch (e) {}
}
function onContextTick() {
  var now = Date.now();
  if (now - _ctxAt < 400) return;
  _ctxAt = now;
  try {
    var doc = root.document;
    var el = doc && doc.querySelector ? doc.querySelector('#v152mhCtx') : null;
    var shown = !!(el && el.classList && el.classList.contains('show'));
    if (shown !== _ctxMhShown) { _ctxMhShown = shown; placeUI(); }
  } catch (e) {}
}
function hookUI() {
  try {
    if (D.UI && typeof D.UI.refreshHud === 'function') {
      hookOnce(D.UI, 'refreshHud', function (orig) {
        return function () {
          var r = orig.apply(this, arguments);
          onHudRefresh();
          return r;
        };
      });
    }
    if (D.UI && typeof D.UI.updateContextLabel === 'function') {
      hookOnce(D.UI, 'updateContextLabel', function (orig) {
        return function () {
          var r = orig.apply(this, arguments);
          onContextTick();
          return r;
        };
      });
    }
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ================================================================ 12) 데이터 훅 (defaultGame · load · reset — 중복 래핑 0) */
function hookOnce(obj, key, wrap) {
  if (!obj || typeof obj[key] !== 'function') return false;
  if (obj[key].__v153whHooked) return true;
  var orig = obj[key];
  var wrapped = wrap(orig);
  wrapped.__v153whHooked = true;
  wrapped.__v153whOrig = orig;
  obj[key] = wrapped;
  return true;
}
function hookDataApi() {
  try {
    hookOnce(D, 'defaultGame', function (orig) {
      return function () {
        var g = orig.apply(this, arguments);
        try {
          if (g && typeof g === 'object' && (!g[SUBKEY] || typeof g[SUBKEY] !== 'object' || Array.isArray(g[SUBKEY]))) {
            g[SUBKEY] = defaultWorldHubState();
          }
        } catch (e) { stats.errors++; }
        return g;
      };
    });
    hookOnce(D, 'load', function (orig) {
      return function () {
        var ok = orig.apply(this, arguments);
        try {
          _loaded = true;
          ensureState();
          restoreTheme();
        } catch (e) { stats.errors++; }
        return ok;
      };
    });
    hookOnce(D, 'reset', function (orig) {
      return function () {
        var r = orig.apply(this, arguments);
        try { currentThemeId = 'plaza'; ensureState(); applyTheme('plaza', true); refreshButton(); } catch (e) { stats.errors++; }
        return r;
      };
    });
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ================================================================ 13) 부팅 */
function boot() {
  hookDataApi();
  hookUI();
  installCss();
  ensureDom();
  bindEvents();
  try { restoreTheme(); } catch (e) {}
  try { refreshButton(); } catch (e) {}
  try { syncButton(); } catch (e) {}
  try { placeUI(); } catch (e) {}
  primeKaykit();
  if (!_booted) { _booted = true; stats.boots++; }
  return true;
}

/* ================================================================ 14) 공개 API */
var API = {
  version: VERSION,
  name: NAME,
  STYLE_ID: STYLE_ID,
  CSS_HREF: CSS_HREF,
  MODAL_ID: MODAL_ID,
  BTN_ID: BTN_ID,
  TINT_ID: TINT_ID,
  LAYOUT: LAYOUT,
  GAP: GAP,
  PLAZA_SPAWN: PLAZA_SPAWN,
  WORLDS: WORLDS,
  WORLD_BY_ID: WORLD_BY_ID,
  stats: stats,
  worldIds: worldIds,
  getWorld: getWorld,
  defaultWorldHubState: defaultWorldHubState,
  ensureState: ensureState,
  getTheme: getTheme,
  applyTheme: applyTheme,
  restoreTheme: restoreTheme,
  kaykitInfo: kaykitInfo,
  kaykitCount: kaykitCount,
  primeKaykit: primeKaykit,
  overlapArea: overlapArea,
  inflate: inflate,
  layoutMode: layoutMode,
  candidateSlots: candidateSlots,
  modelObstacles: modelObstacles,
  chooseSlot: chooseSlot,
  btnRect: btnRect,
  shouldShow: shouldShow,
  installCss: installCss,
  ensureDom: ensureDom,
  renderCards: renderCards,
  refreshButton: refreshButton,
  syncButton: syncButton,
  placeUI: placeUI,
  measureObstacles: measureObstacles,
  open: open,
  close: close,
  toggle: toggle,
  isOpen: isOpen,
  enterWorld: enterWorld,
  go: go,
  bindEvents: bindEvents,
  hookDataApi: hookDataApi,
  hookUI: hookUI,
  boot: boot
};
root.WorldHub = API;
D.WorldHub = API;
D.V153WorldHub = API;

try { hookUI(); } catch (e) {}

try { hookDataApi(); } catch (e) {}

/* ---- 자동 부팅 (DOM 준비 후) ---- */
try {
  var doc0 = root.document;
  if (doc0) {
    if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', function () { boot(); });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
