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
var CSS_HREF = 'style-v153-world-hub.css?v=163';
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
    desc: '햇살 가득한 기본 홈',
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
    desc: '빌딩과 도로가 있는 도시',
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

/* v162: 카드 썸네일 실루엣 엠블럼 — 64×40 viewBox · <circle> 0 (path/polygon/rect 만) · 흰 실루엣 */
var EMBLEMS = {
  sun: '<path d="M4 37 L19 25 L28 32 L40 21 L60 37 Z" fill="#FFFFFF" fill-opacity=".38"/>' +
    '<polygon points="32,3 35.4,12.2 45,10.5 38.4,18.2 43.6,27 32,22.6 20.4,27 25.6,18.2 19,10.5 28.6,12.2" fill="#FFFFFF" fill-opacity=".94"/>' +
    '<polygon points="32,9 34,14.6 32,19.4 30,14.6" fill="#FFFFFF" fill-opacity=".55"/>',
  forest: '<polygon points="19,4 29.5,20 8.5,20" fill="#FFFFFF" fill-opacity=".94"/>' +
    '<polygon points="19,12 32.5,31 5.5,31" fill="#FFFFFF" fill-opacity=".94"/>' +
    '<rect x="16" y="31" width="6" height="7" fill="#FFFFFF" fill-opacity=".72"/>' +
    '<polygon points="45,15 52.5,26 37.5,26" fill="#FFFFFF" fill-opacity=".7"/>' +
    '<polygon points="45,22 54.5,34 35.5,34" fill="#FFFFFF" fill-opacity=".7"/>' +
    '<rect x="43" y="34" width="4" height="4" fill="#FFFFFF" fill-opacity=".55"/>' +
    '<rect x="4" y="37.5" width="56" height="2" rx="1" fill="#FFFFFF" fill-opacity=".45"/>',
  castle: '<path d="M7 37 V16 H12 V20 H16 V16 H21 V20 H24 V9 H29 V4 L33 7.5 V9 H35 V20 H38 V16 H43 V20 H48 V16 H52 V20 H57 V37 Z" fill="#FFFFFF" fill-opacity=".94"/>' +
    '<path d="M27 37 V27 Q27 22.5 32 22.5 Q37 22.5 37 27 V37 Z" fill="#FFFFFF" fill-opacity=".42"/>' +
    '<rect x="12" y="25" width="4" height="6" rx="1.5" fill="#FFFFFF" fill-opacity=".42"/>' +
    '<rect x="48" y="25" width="4" height="6" rx="1.5" fill="#FFFFFF" fill-opacity=".42"/>',
  city: '<rect x="6" y="15" width="13" height="23" rx="1.5" fill="#FFFFFF" fill-opacity=".8"/>' +
    '<rect x="21" y="7" width="15" height="31" rx="1.5" fill="#FFFFFF" fill-opacity=".94"/>' +
    '<rect x="38" y="19" width="11" height="19" rx="1.5" fill="#FFFFFF" fill-opacity=".8"/>' +
    '<rect x="51" y="12" width="8" height="26" rx="1.5" fill="#FFFFFF" fill-opacity=".72"/>' +
    '<rect x="24.5" y="11" width="3.2" height="3.6" fill="#2D6BC4" fill-opacity=".55"/><rect x="30" y="11" width="3.2" height="3.6" fill="#2D6BC4" fill-opacity=".55"/>' +
    '<rect x="24.5" y="18" width="3.2" height="3.6" fill="#2D6BC4" fill-opacity=".55"/><rect x="30" y="18" width="3.2" height="3.6" fill="#2D6BC4" fill-opacity=".55"/>' +
    '<rect x="24.5" y="25" width="3.2" height="3.6" fill="#2D6BC4" fill-opacity=".55"/><rect x="30" y="25" width="3.2" height="3.6" fill="#2D6BC4" fill-opacity=".55"/>' +
    '<rect x="9.5" y="19" width="3" height="3.2" fill="#2D6BC4" fill-opacity=".45"/><rect x="13" y="19" width="3" height="3.2" fill="#2D6BC4" fill-opacity=".45"/>' +
    '<rect x="9.5" y="25" width="3" height="3.2" fill="#2D6BC4" fill-opacity=".45"/><rect x="13" y="25" width="3" height="3.2" fill="#2D6BC4" fill-opacity=".45"/>',
  arcade: '<rect x="11" y="13" width="42" height="22" rx="11" fill="#FFFFFF" fill-opacity=".94"/>' +
    '<rect x="16.5" y="21.2" width="11" height="3.6" rx="1.4" fill="#D9541F" fill-opacity=".75"/>' +
    '<rect x="20.3" y="17.4" width="3.6" height="11" rx="1.4" fill="#D9541F" fill-opacity=".75"/>' +
    '<polygon points="39.5,19 42,22.2 39.5,25.4 37,22.2" fill="#D9541F" fill-opacity=".75"/>' +
    '<polygon points="45,22.5 47.5,25.7 45,28.9 42.5,25.7" fill="#D9541F" fill-opacity=".75"/>' +
    '<rect x="29" y="18.5" width="4" height="3" rx="1.2" fill="#D9541F" fill-opacity=".6"/>' +
    '<rect x="31" y="31" width="4" height="6" rx="1.4" fill="#FFFFFF" fill-opacity=".72"/>',
  fish: '<polygon points="6,20 21,9 34,12 40,20 34,28 21,31" fill="#FFFFFF" fill-opacity=".94"/>' +
    '<polygon points="39,20 56,9 51,20 56,31" fill="#FFFFFF" fill-opacity=".8"/>' +
    '<polygon points="23,12 30,5 33,13" fill="#FFFFFF" fill-opacity=".6"/>' +
    '<polygon points="16,20 19,17.4 22,20 19,22.6" fill="#0B7EB5" fill-opacity=".75"/>' +
    '<polygon points="47,6 48.4,8.4 47,10.8 45.6,8.4" fill="#FFFFFF" fill-opacity=".6"/>' +
    '<polygon points="54,3 55,4.6 54,6.2 53,4.6" fill="#FFFFFF" fill-opacity=".45"/>'
};
function emblemSvg(w) {
  var inner = (w && own(EMBLEMS, w.emblem)) ? EMBLEMS[w.emblem] : EMBLEMS.sun;
  return '<svg class="v153-wh-emblem" viewBox="0 0 64 40" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' + inner + '</svg>';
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
        '<button type="button" id="v153WhWardrobe" class="v153-wh-wardrobe" aria-label="모험가 옷장 열기">🧥 옷장</button>' +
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
    html += '<button type="button" class="v153-wh-card' + (isCur ? ' current' : '') + '" role="listitem"' +
      ' data-world="' + w.id + '" data-kind="' + w.kind + '"' +
      ' style="--v153-c:' + w.accentColor + ';--v153-g1:' + g[0] + ';--v153-g2:' + g[1] + '"' +
      (isCur ? ' aria-current="true"' : '') + ' aria-label="' + esc(w.name + ' — ' + w.desc + ' · ' + w.badge) + '">' +
      '<span class="v153-wh-thumb">' + emblemSvg(w) +
        '<span class="v153-wh-tag ' + (w.status === 'preview' ? 'preview' : 'ready') + '">' + esc(w.badge) + '</span>' +
      '</span>' +
      '<span class="v153-wh-info">' +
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
