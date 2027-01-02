/* 🎪 팡팡 펫 월드 (PANGPANG PET WORLD) v14.4 — 오락실 파크 (window.CPL_PARK)
   · v172 (44605): 캡슐 머신 = 럭셔리 딥 사파이어 & 브러시드 골드 SVG — 투명 유리 돔 + 하이라이트 반사 + 등급별 보석 캡슐 10개(실버·블루·퍼플·골드) + 골드 코인 투입구 + 회전 다이얼·핸들
     · 캡슐 오픈 등급별 빛 폭발 컬러(일반 실버 #D0D8E8 · 희귀 블루 #5BB4FF · 영웅 퍼플 #C07EFF · 전설 골드 무지개 #FFE27A) + "짜잔!" 리빌 + 실제 획득 보상 치비 아이콘 1:1 (GACHA_ICON)
     · 비활성 뽑기 버튼 글씨 밝은 실버/크림(#D4DEEC · #A8B7CC) + 얇은 골드 림 — 다크 슬레이트 위 WCAG AA ≥ 4.5:1 (style-v170-genshin-modals.css 8-B)
   · v144: 5×3 슬림 보드(1화면 고정 수납) + CSS 3D 정육면체 주사위 던지기 + 입체 캡슐 머신 3단계 개봉
   · 스타일은 style-v144-park.css (index.html 링크) — JS 인라인 CSS 주입 없음
   ---------------------------------------------------------------------------------------
   주사위 12칸 순환 보드 + 오락실 캡슐 뽑기(가챠) 미니 허브 — 기존 파일(index.html · CSS · JS) 무접촉.
   · 저장: localStorage 'cpl-arcade-park-v1' 전용 키 (깨진 데이터 자동 복구 · 모든 DOM/API 부재 시 예외 0)
   · 날짜 기준: Asia/Seoul(UTC+9) YYYY-MM-DD · 자정마다 무료 주사위 5개 충전(최대 30 보유)

   ① 동화풍 주사위 보드 — 12칸 순환 코스 (43685 '미니게임 단계' 챕터 카드 톤 100% 일치)
        곡선 점선 길 + 원형 노드 12개 + 3D map-props 소품 + 펫 토큰의 통통 바운스 이동
        1  코인 주머니      코인 +80
        2  간식 · 물약      간식 +2 · 물약 +1
        3  뒤로 2칸! (함정)  방패 보유 시 자동 방어
        4  미니게임 보너스   주사위 +1 · 코인 +50
        5  수호 부적        부적 +1
        6  미끄럼틀 -3칸! (함정) 방패 보유 시 자동 방어
        7  황금 뽑기 티켓    뽑기 티켓 +1 (arcade.tickets)
        8  황금 주사위       황금 주사위 +1 — 원하는 1~6 눈을 직접 지정!
        9  찬스!            무작위 보상 (코인·2배 카드·주사위·티켓·간식·부적·황금 주사위·사탕·황금 사탕)
        10 코인 떨구기!      절반 확률 동전 줍기 +25 / 절반 확률 떨구기 -40 (방패 자동 방어 · 코인 0 미만 없음)
        11 함정 방패        함정 방패 +1 — 다음 함정 1회 자동 방어
        12 대박 잭팟!       코인 +500 · 뽑기 티켓 +1 · 진화 사탕 +2
        · 한 바퀴 완주(1번 칸 통과)마다 코인 +120
        · '다음 칸 2배 카드': 다음 보상 칸(함정 제외)의 보상을 2배로 (함정 칸에서는 소모되지 않고 유지)
        · 매일 무료 주사위 5개 · 미니게임 1판 클리어마다 주사위 +1 (하루 최대 10개, onMinigameClear())
        · 주사위가 없으면 코인 120으로 1개 충전 (하루 최대 5회)
   ② 오락실 캡슐 뽑기(가챠) 머신 — 티켓 1장 또는 코인 150
        투명 돔 + 6색 캡슐 + 레버 → 캡슐이 굴러나와 빵! 열리는 탄성 연출 + 건너뛰기(스킵) 가능
        정직 확률표 공개: 일반 55% · 희귀 30% · 영웅 12% · 전설 3%
        보상: 코인 · 간식 · 물약 · 부적 · 진화 사탕 · 황금 진화 사탕 · 황금 주사위 · 2배 카드 · 희귀 펫 알
   ③ 상용 동화풍 1톤 UI 시트 open(tab) / close() — tab: 'dice' | 'gacha'
        표면 #FAF8F4 웜 크림 · 포인트 #1E5B52 딥틸 · border:0 · backdrop-filter:none · text-shadow:none
        플랫 × · 터치 44px+ · tabular-nums · 세로 선/갈색 네모 박스 0 · 3D 컬러 아이콘만 사용

   【index.html 1줄 통합】 (petland-haptics.js 다음 줄)
     <script src="js/petland-arcade-park.js?v=171"></script>

   【호출 예시】
     오락실 파크 열기      → CPL_PARK.open('dice')  ·  CPL_PARK.open('gacha')  ·  CPL_PARK.close()
     미니게임 1판 클리어   → W.onArcadeEnd 자동 래핑으로 자동 지급(승리 res.win) · 직접 호출도 가능: CPL_PARK.onMinigameClear()
   --------------------------------------------------------------------------------------- */
(function (root) {
'use strict';
if (!root) return;
if (root.CPL_PARK && root.CPL_PARK.__installed) return; /* 중복 로드 멱등 */

var VERSION = '144';
var SCHEMA = 1;
var STORE_KEY = 'cpl-arcade-park-v1';
var TZ_MS = 9 * 3600 * 1000;

/* ---- 밸런스 상수 (감으로 조정 금지) ---- */
var BOARD_SIZE = 12;
var DAILY_DICE = 5;                 /* 매일 무료 주사위 5개 */
var DICE_STOCK_CAP = 30;            /* 최대 보유 주사위 */
var MINIGAME_DICE_PER_CLEAR = 1;    /* 미니게임 1판 클리어 보너스 */
var MINIGAME_DICE_DAILY_CAP = 10;   /* 하루 보너스 주사위 상한 */
var DICE_BUY_COST = 120;            /* 코인으로 주사위 1개 충전 */
var DICE_BUY_DAILY_CAP = 5;         /* 하루 충전 횟수 상한 */
var ITEM_CAP = 9;                   /* 황금 주사위 · 함정 방패 · 2배 카드 최대 보유 */
var ITEM_OVERFLOW_COINS = 60;       /* 아이템 가득 시 1개당 코인 환산 */
var LAP_BONUS_COINS = 120;          /* 한 바퀴 완주 보너스 */
var GACHA_TICKET_COST = 1;
var GACHA_COIN_COST = 150;
var HISTORY_MAX = 8;
var LOG_MAX = 10;

/* ---- 3D 컬러 아이콘 (단색 선 SVG 0 · 전부 기존 게임 에셋) ---- */
var ASSET = {
  coin:        'assets/icons/chibi/128/coin.png?v=171',
  snack:       'assets/icons/chibi/128/snack.png?v=171',
  potion:      'assets/icons/chibi/128/potion.png?v=171',
  arrowLeft:   'assets/artpack/mechanics/arrow_left.webp',
  arcade:      'assets/ui/unified/u-arcade-cabinet.webp',
  clover:      'assets/artpack/extras/clover.webp',
  reverse:     'assets/artpack/boosters-b/reverse.webp',
  ticket:      'assets/icons/chibi/128/gacha_ticket.png?v=171',
  amulet:      'assets/icons/chibi/128/amulet.png?v=171',
  chance:      'assets/artpack/boosters-a/wild_cube.webp',
  bomb:        'assets/artpack/mechanics/bomb_skull.webp',
  shield:      'assets/icons/chibi/128/barrier_shield.png?v=171',
  crown:       'assets/artpack/extras/crown.webp',
  candy:       'assets/icons/chibi/128/evo_candy.png?v=171',
  evoGold:     'assets/icons/chibi/128/gold_candy.png?v=171',
  double:      'assets/artpack/boosters-a/double_point.webp',
  dice:        'assets/icons/chibi/128/dice_park.png?v=171',
  egg:         'assets/icons/chibi/128/egg.png?v=171',
  arcadeTicket:'assets/icons/chibi/128/arcade_ticket.png?v=171',
  propCottage: 'assets/artpack/map-props/forest_cottage.webp',
  propStall:   'assets/artpack/map-props/forest_stall.webp',
  propShrine:  'assets/artpack/map-props/forest_shrine.webp',
  propBridge:  'assets/artpack/map-props/forest_bridge.webp',
  propTree:    'assets/artpack/map-props/forest_tree.webp',
  propMushroom:'assets/artpack/map-props/forest_mushroom.webp'
};

/* ---- 보상 키 라벨 ---- */
var LABEL = {
  coins: '코인', snacks: '간식', charms: '부적', potions: '물약', treats: '진화 사탕',
  evoGold: '황금 진화 사탕', tickets: '뽑기 티켓', dice: '주사위',
  goldenDice: '황금 주사위', shields: '함정 방패', doubleCards: '2배 카드'
};
var WALLET_KEYS = ['coins', 'snacks', 'charms', 'potions', 'treats', 'evoGold', 'tickets'];
var GRANT_ORDER = ['coins', 'tickets', 'dice', 'snacks', 'potions', 'charms', 'treats', 'evoGold', 'goldenDice', 'shields', 'doubleCards'];

/* ---- 12칸 보드 (index 0 = 1번 칸) ---- */
var TILES = [
  { no: 1,  id: 'coin',      kind: 'reward',  name: '코인 주머니',    sub: '코인 +80',                    icon: ASSET.coin,     grant: { coins: 80 } },
  { no: 2,  id: 'snack',     kind: 'reward',  name: '간식 · 물약',    sub: '간식 +2 · 물약 +1',           icon: ASSET.snack,    grant: { snacks: 2, potions: 1 } },
  { no: 3,  id: 'trapBack',  kind: 'trap',    name: '뒤로 2칸!',      sub: '함정 · 방패로 막아요',         icon: ASSET.arrowLeft, trap: { back: 2 } },
  { no: 4,  id: 'minigame',  kind: 'reward',  name: '미니게임 보너스', sub: '주사위 +1 · 코인 +50',         icon: ASSET.arcade,   grant: { coins: 50, dice: 1 } },
  { no: 5,  id: 'charm',     kind: 'reward',  name: '수호 부적',      sub: '부적 +1',                     icon: ASSET.clover,   grant: { charms: 1 } },
  { no: 6,  id: 'trapSlide', kind: 'trap',    name: '미끄럼틀 -3칸!', sub: '함정 · 방패로 막아요',         icon: ASSET.reverse,  trap: { back: 3 } },
  { no: 7,  id: 'ticket',    kind: 'reward',  name: '황금 뽑기 티켓', sub: '뽑기 티켓 +1',                 icon: ASSET.ticket,   grant: { tickets: 1 } },
  { no: 8,  id: 'goldDice',  kind: 'item',    name: '황금 주사위',    sub: '원하는 1~6 눈 지정!',          icon: ASSET.dice, gold: true, grant: { goldenDice: 1 } },
  { no: 9,  id: 'chance',    kind: 'chance',  name: '찬스!',          sub: '무슨 보상이 나올까?',          icon: ASSET.chance },
  { no: 10, id: 'trapCoin',  kind: 'trap',    name: '코인 떨구기!',    sub: '동전 줍기 / 떨구기 · 방패로 방어', icon: ASSET.bomb,   trap: { coins: 40, lucky: 25 } },
  { no: 11, id: 'shield',    kind: 'item',    name: '함정 방패',      sub: '함정 1회 자동 방어',           icon: ASSET.shield,   grant: { shields: 1 } },
  { no: 12, id: 'jackpot',   kind: 'jackpot', name: '대박 잭팟!',     sub: '코인 +500 · 티켓 +1 · 사탕 +2', icon: ASSET.crown,   grant: { coins: 500, tickets: 1, treats: 2 } }
];

/* ---- 12개 노드 좌표 (viewBox 340 × 250) — 5×3 슬림 링 순환 (1화면 고정 수납 · 43933) ----
   1~5 바닥 줄(왼→오) · 6 오른쪽 가운데 · 7~11 위 줄(오→왼) · 12 왼쪽 가운데 · 코너 4칸 = 랜드마크 타일 */
var NODE_POS = [
  { x: 44,  y: 191 }, { x: 107, y: 191 }, { x: 170, y: 191 }, { x: 233, y: 191 }, { x: 296, y: 191 },
  { x: 296, y: 125 },
  { x: 296, y: 59  }, { x: 233, y: 59  }, { x: 170, y: 59  }, { x: 107, y: 59  }, { x: 44,  y: 59  },
  { x: 44,  y: 125 }
];
var CORNERS = { 0: 1, 4: 1, 6: 1, 10: 1 };   /* 1·5·7·11 코너 랜드마크 */
var VB_W = 340, VB_H = 250;
/* 3D 정육면체 (f1 앞·f6 뒤·f3 오른쪽·f4 왼쪽·f5 위·f2 아래) — 결과 눈을 앞으로 보여 주는 최종 회전각(deg) */
var CUBE_FINAL = { 1: [0, 0], 2: [90, 0], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 6: [0, 180] };
var CUBE_TILT = [-12, 16];   /* 정지·안착 시 살짝 기울여 입체감 (앞면은 그대로 읽힘) */
function cubeRestTransform(v) {
  var f = CUBE_FINAL[v] || CUBE_FINAL[1];
  return 'rotateX(' + (f[0] + CUBE_TILT[0]) + 'deg) rotateY(' + (f[1] + CUBE_TILT[1]) + 'deg)';
}

/* ---- 찬스! 확률 테이블 (가중치 · 합 102) ---- */
var CHANCE_TABLE = [
  { id: 'coin',     w: 20, label: '황금 코인 자루!',     icon: ASSET.coin,   grant: { coins: 150 } },
  { id: 'double',   w: 14, label: '다음 칸 2배 카드!',   icon: ASSET.double, grant: { doubleCards: 1 } },
  { id: 'snack',    w: 14, label: '간식 보따리!',        icon: ASSET.snack,  grant: { snacks: 3, potions: 1 } },
  { id: 'dice',     w: 12, label: '주사위 선물!',        icon: ASSET.dice, grant: { dice: 2 } },
  { id: 'ticket',   w: 12, label: '뽑기 티켓 발견!',     icon: ASSET.ticket, grant: { tickets: 1 } },
  { id: 'charm',    w: 10, label: '행운의 부적!',        icon: ASSET.clover, grant: { charms: 1 } },
  { id: 'goldDice', w: 8,  label: '황금 주사위 획득!',   icon: ASSET.dice, gold: true, grant: { goldenDice: 1 } },
  { id: 'treats',   w: 8,  label: '진화 사탕 주머니!',   icon: ASSET.candy,  grant: { treats: 2 } },
  { id: 'evoGold',  w: 4,  label: '대박! 황금 진화 사탕!', icon: ASSET.evoGold, grant: { evoGold: 1 } }
];

/* ---- 캡슐 뽑기(가챠) 등급 · 정직 확률표 ---- */
/* v172 (44605): glow = 캡슐 오픈 등급별 빛 폭발 컬러 (일반 실버 · 희귀 블루 · 영웅 퍼플 · 전설 골드 무지개) */
var GACHA_RATES = [
  { tier: 'common', ko: '일반', pct: 55, color: '#7B8890', ink: '#4A5559', light: '#E9E4DA', glow: '#D0D8E8', glowRgba: 'rgba(208,216,232,.52)', short: '코인 · 간식 · 물약' },
  { tier: 'rare',   ko: '희귀', pct: 30, color: '#3B82E6', ink: '#1F5FBF', light: '#DCEBFB', glow: '#5BB4FF', glowRgba: 'rgba(91,180,255,.58)', short: '코인 · 진화 사탕 · 부적 · 2배 카드 · 간식' },
  { tier: 'epic',   ko: '영웅', pct: 12, color: '#8A5CE0', ink: '#5B34B8', light: '#EAE0FB', glow: '#C07EFF', glowRgba: 'rgba(192,126,255,.58)', short: '진화 사탕 · 황금 주사위 · 황금 사탕 · 희귀 펫 알' },
  { tier: 'legend', ko: '전설', pct: 3,  color: '#E3A008', ink: '#8A5A00', light: '#FBEFCF', glow: '#FFE27A', glowRgba: 'rgba(255,226,122,.62)', short: '희귀 펫 알 · 황금 진화 사탕 +3 · 진화 사탕 +5' }
];
var TIER_RANK = { common: 1, rare: 2, epic: 3, legend: 4 };
var TIER_BY_NAME = {};
(function () { for (var i = 0; i < GACHA_RATES.length; i++) TIER_BY_NAME[GACHA_RATES[i].tier] = GACHA_RATES[i]; })();
function tierGlow(tier) { var m = TIER_BY_NAME[tier] || GACHA_RATES[0]; return m.glow; }
function tierGlowRgba(tier) { var m = TIER_BY_NAME[tier] || GACHA_RATES[0]; return m.glowRgba; }

/* 등급별 보상 풀 — 확률(가중치)과 수량 범위를 고정한다 (표기 확률 55/30/12/3 과 1:1) */
var GACHA_POOLS = {
  common: [
    { id: 'coins',   w: 50, key: 'coins',   min: 40,  max: 90 },
    { id: 'snacks',  w: 25, key: 'snacks',  min: 1,   max: 2 },
    { id: 'potions', w: 25, key: 'potions', min: 1,   max: 1 }
  ],
  rare: [
    { id: 'coins',       w: 28, key: 'coins',       min: 150, max: 250 },
    { id: 'treats',      w: 24, key: 'treats',      min: 1,   max: 2 },
    { id: 'snacks',      w: 20, key: 'snacks',      min: 2,   max: 3 },
    { id: 'charms',      w: 18, key: 'charms',      min: 1,   max: 1 },
    { id: 'doubleCards', w: 10, key: 'doubleCards', min: 1,   max: 1 }
  ],
  epic: [
    { id: 'egg',        w: 30, key: 'egg' },
    { id: 'treats',     w: 24, key: 'treats',     min: 3, max: 3 },
    { id: 'evoGold',    w: 18, key: 'evoGold',    min: 1, max: 1 },
    { id: 'charms',     w: 14, key: 'charms',     min: 3, max: 3 },
    { id: 'goldenDice', w: 14, key: 'goldenDice', min: 1, max: 1 }
  ],
  legend: [
    { id: 'egg',     w: 55, key: 'egg' },
    { id: 'evoGold', w: 25, key: 'evoGold', min: 3, max: 3 },
    { id: 'treats',  w: 20, key: 'treats',  min: 5, max: 5 }
  ]
};

/* ---- 주사위 눈 위치 (%) ---- */
var PIPS = {
  1: [[50, 50]],
  2: [[29, 29], [71, 71]],
  3: [[29, 29], [50, 50], [71, 71]],
  4: [[29, 29], [71, 29], [29, 71], [71, 71]],
  5: [[29, 29], [71, 29], [50, 50], [29, 71], [71, 71]],
  6: [[29, 26], [71, 26], [29, 50], [71, 50], [29, 74], [71, 74]]
};
var CAP_COLORS = [
  ['#FF6B6B', '#FFB8B8'], ['#FFB703', '#FFE08A'], ['#4CC9F0', '#B8ECFB'],
  ['#52B788', '#B7E7CE'], ['#B388EB', '#DCCBFA'], ['#FF8FAB', '#FFC6D5']
];
/* v172 (44605): 등급별 보석 캡슐 — 일반 실버 · 희귀 블루 · 영웅 퍼플 · 전설 골드 (돔 안 캡슐·굴러 나오는 캡슐 동일) */
var CAP_BY_TIER = {
  common: ['#C9D4E6', '#EEF3FB'],
  rare:   ['#4FA8FF', '#BFE3FF'],
  epic:   ['#B477FF', '#E6D1FF'],
  legend: ['#FFD75E', '#FFF2B8']
};
/* v172 (44605): 뽑기 보상 → 실제 획득 아이템의 정확한 치비 아이콘 1:1 매칭 (기존 ASSET[pick.id] 조회는 coins/snacks/potions 가 없어 전부 코인으로 떨어지던 버그) */
var GACHA_ICON = {
  coins:       ASSET.coin,
  snacks:      ASSET.snack,
  potions:     ASSET.potion,
  treats:      ASSET.candy,
  evoGold:     ASSET.evoGold,
  charms:      ASSET.amulet,
  doubleCards: ASSET.double,
  egg:         ASSET.egg
};

/* ================================================================ 0) 유틸 */
function pad2(n) { return (n < 10 ? '0' : '') + n; }
var clockFn = null;
function clock() {
  if (clockFn) { try { var v = +clockFn(); if (isFinite(v)) return v; } catch (e) {} }
  return Date.now();
}
function toMs(t) {
  if (t == null) return clock();
  if (t instanceof Date) return t.getTime();
  var n = +t;
  return isFinite(n) ? n : clock();
}
function dateKey(t) {
  var d = new Date(toMs(t) + TZ_MS);
  return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
}
function validDate(k) {
  if (typeof k !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
  var p = k.split('-'); var y = +p[0], m = +p[1], d = +p[2];
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  var dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function num(v, d, min, max) {
  var n = +v;
  if (!isFinite(n)) n = d;
  if (min != null && n < min) n = min;
  if (max != null && n > max) n = max;
  return n;
}
function intv(v, d, min, max) { return Math.floor(num(v, d, min, max)); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
}
function fmt(n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function fmtCompact(n) {
  n = Math.round(+n || 0);
  if (n < 100000) return fmt(n);
  var w = n / 10000;
  if (w >= 100) return Math.round(w) + '만';
  return (Math.floor(w * 10) / 10) + '만';
}
function trimStr(s, max) { s = String(s == null ? '' : s); return s.length > max ? s.slice(0, max) : s; }

/* ---- 난수 (테스트 주입 가능) ---- */
var rngFn = null;
function rand() {
  if (rngFn) { try { var v = +rngFn(); if (isFinite(v) && v >= 0 && v < 1) return v; } catch (e) {} }
  return Math.random();
}
function randInt(min, max) { return min + Math.floor(rand() * (max - min + 1)); }
function weightedPick(list, wKey) {
  var tot = 0, i;
  for (i = 0; i < list.length; i++) tot += (+list[i][wKey] || 0);
  var r = rand() * tot;
  for (i = 0; i < list.length; i++) { r -= (+list[i][wKey] || 0); if (r < 0) return list[i]; }
  return list[list.length - 1];
}

/* ================================================================ 1) 저장 · 상태 */
function defaultState(now) {
  return {
    v: SCHEMA,
    createdAt: now,
    day: dateKey(now),
    lastSeenAt: now,
    dice: DAILY_DICE,
    pos: 0,
    laps: 0,
    rolls: 0,
    goldenDice: 0,
    shields: 0,
    doubleCards: 0,
    bonusToday: 0,
    boughtToday: 0,
    trapsHit: 0,
    trapsBlocked: 0,
    pulls: 0,
    gacha: { pulls: 0, best: '', history: [] },
    log: [],
    wallet: { coins: 0, snacks: 0, charms: 0, potions: 0, treats: 0, evoGold: 0, tickets: 0 }
  };
}
function sanitizeState(raw, now) {
  var s = defaultState(now);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
  try {
    if (validDate(raw.day)) s.day = raw.day;
    s.createdAt = (isFinite(+raw.createdAt) && +raw.createdAt > 0) ? +raw.createdAt : now;
    s.lastSeenAt = (isFinite(+raw.lastSeenAt) && +raw.lastSeenAt > 0) ? +raw.lastSeenAt : now;
    s.dice = intv(raw.dice, DAILY_DICE, 0, DICE_STOCK_CAP);
    s.pos = intv(raw.pos, 0, 0, BOARD_SIZE - 1);
    s.laps = intv(raw.laps, 0, 0, 999999);
    s.rolls = intv(raw.rolls, 0, 0, 9999999);
    s.goldenDice = intv(raw.goldenDice, 0, 0, ITEM_CAP);
    s.shields = intv(raw.shields, 0, 0, ITEM_CAP);
    s.doubleCards = intv(raw.doubleCards, 0, 0, ITEM_CAP);
    s.bonusToday = intv(raw.bonusToday, 0, 0, MINIGAME_DICE_DAILY_CAP);
    s.boughtToday = intv(raw.boughtToday, 0, 0, DICE_BUY_DAILY_CAP);
    s.trapsHit = intv(raw.trapsHit, 0, 0, 9999999);
    s.trapsBlocked = intv(raw.trapsBlocked, 0, 0, 9999999);
    s.pulls = intv(raw.pulls, 0, 0, 9999999);
    var g = raw.gacha;
    if (g && typeof g === 'object' && !Array.isArray(g)) {
      s.gacha.pulls = intv(g.pulls, 0, 0, 9999999);
      s.gacha.best = (typeof g.best === 'string' && TIER_BY_NAME[g.best]) ? g.best : '';
      var hist = Array.isArray(g.history) ? g.history : [];
      for (var i = 0; i < hist.length && s.gacha.history.length < HISTORY_MAX; i++) {
        var h = hist[i];
        if (!h || typeof h !== 'object' || !TIER_BY_NAME[h.tier]) continue;
        s.gacha.history.push({ tier: h.tier, ko: TIER_BY_NAME[h.tier].ko, label: trimStr(h.label, 80), icon: trimStr(h.icon, 120), at: (+h.at || 0) });
      }
    }
    if (Array.isArray(raw.log)) {
      for (var j = 0; j < raw.log.length && s.log.length < LOG_MAX; j++) {
        if (typeof raw.log[j] === 'string' && raw.log[j]) s.log.push(trimStr(raw.log[j], 90));
      }
    }
    if (raw.wallet && typeof raw.wallet === 'object' && !Array.isArray(raw.wallet)) {
      for (var k = 0; k < WALLET_KEYS.length; k++) {
        var key = WALLET_KEYS[k];
        s.wallet[key] = intv(raw.wallet[key], 0, 0, 999999999);
      }
    }
  } catch (e) { /* 어떤 손상이어도 기본값으로 복구 */ }
  return s;
}
var memStore = null;
function storageRead() {
  try { if (root.localStorage) return root.localStorage.getItem(STORE_KEY); } catch (e) {}
  return memStore;
}
function storageWrite(v) {
  try { if (root.localStorage) { root.localStorage.setItem(STORE_KEY, v); return true; } } catch (e) {}
  memStore = v;
  return false;
}
function save() {
  try { storageWrite(JSON.stringify(state)); } catch (e) {}
}
var state = defaultState(clock());
var restoreInfo = { fresh: true, recovered: false };
function restore() {
  var now = clock();
  restoreInfo = { fresh: true, recovered: false };
  var raw = null;
  try { raw = storageRead(); } catch (e) { raw = null; }
  if (raw == null || raw === '') { state = defaultState(now); save(); return restoreInfo; }
  try {
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('bad');
    state = sanitizeState(parsed, now);
    restoreInfo = { fresh: false, recovered: false };
  } catch (e) {
    state = defaultState(now);
    restoreInfo = { fresh: true, recovered: true };
    save();
  }
  return restoreInfo;
}
restore();

/* 일일 충전 (Asia/Seoul 자정 기준) — 날짜가 바뀌면 주사위 +5 (보유 상한 30) + 일일 카운터 리셋 */
function ensureDay(t) {
  var now = toMs(t);
  var key = dateKey(now);
  var changed = false;
  if (state.day !== key) {
    state.day = key;
    state.bonusToday = 0;
    state.boughtToday = 0;
    state.dice = Math.min(DICE_STOCK_CAP, state.dice + DAILY_DICE);
    changed = true;
  }
  if (now > (state.lastSeenAt || 0)) state.lastSeenAt = now;
  if (changed) save();
  return changed;
}

/* ================================================================ 2) 지갑 (CPL.game 직접 연동 · 없으면 로컬 미러) */
function gameRef() {
  try { return (root.CPL && root.CPL.game) ? root.CPL.game : null; } catch (e) { return null; }
}
function walletGet(k) {
  var g = gameRef();
  if (g) {
    try {
      if (k === 'tickets') { return Math.max(0, +((g.arcade || {}).tickets) || 0); }
      if (k === 'charms') return (typeof g.charms === 'number' && isFinite(g.charms)) ? g.charms : 2;   /* v105 기본값과 동일 */
      if (k === 'potions') return (typeof g.potions === 'number' && isFinite(g.potions)) ? g.potions : 5;
      return Math.max(0, +g[k] || 0);
    } catch (e) {}
  }
  return Math.max(0, +state.wallet[k] || 0);
}
function walletAdd(k, n) {
  n = Math.round(+n || 0); if (!n) return 0;
  var g = gameRef();
  if (g) {
    try {
      if (k === 'tickets') { g.arcade = g.arcade || {}; g.arcade.tickets = Math.max(0, (+g.arcade.tickets || 0) + n); }
      else if (k === 'charms') { g.charms = Math.max(0, ((typeof g.charms === 'number' && isFinite(g.charms)) ? g.charms : 2) + n); }
      else if (k === 'potions') { g.potions = Math.max(0, ((typeof g.potions === 'number' && isFinite(g.potions)) ? g.potions : 5) + n); }
      else g[k] = Math.max(0, (+g[k] || 0) + n);
      if (k === 'coins' && n > 0) { try { if (root.CPL && typeof root.CPL.trackDaily === 'function') root.CPL.trackDaily('coinsEarned', n); } catch (e) {} }
      return n;
    } catch (e) {}
  }
  state.wallet[k] = Math.max(0, (+state.wallet[k] || 0) + n);
  return n;
}
function commit() {
  try {
    var C = root.CPL;
    if (C) {
      if (typeof C.save === 'function') C.save();
      if (C.UI && typeof C.UI.refreshHud === 'function') C.UI.refreshHud();
    }
  } catch (e) {}
  try { save(); } catch (e) {}
}
function walletSnapshot() {
  return {
    coins: walletGet('coins'), snacks: walletGet('snacks'), charms: walletGet('charms'), potions: walletGet('potions'),
    treats: walletGet('treats'), evoGold: walletGet('evoGold'), tickets: walletGet('tickets'),
    dice: state.dice, goldenDice: state.goldenDice, shields: state.shields, doubleCards: state.doubleCards
  };
}

/* ---- 안전 옵셔널 연동 (전부 예외 0) ---- */
function haptic(kind) { try { var H = root.CPL_HAPTICS; if (H && typeof H.play === 'function') H.play(kind); } catch (e) {} }
function popText(text, sub, kind) {
  try {
    var P = root.CPL_POP;
    if (P && typeof P.show === 'function' && text) {
      var w = (root.innerWidth || 390) * 0.5, h = (root.innerHeight || 700) * 0.42;
      P.show(text, sub || '', kind || 'crit', w, h);
    }
  } catch (e) {}
}
function toast(msg, cls) { try { var U = root.CPL && root.CPL.UI; if (U && typeof U.toast === 'function') U.toast(msg, cls || 'good'); } catch (e) {} }
function trackRetention(key, n) { try { var R = root.CPL_RETENTION; if (R && typeof R.track === 'function') R.track(key, n || 1); } catch (e) {} }
function sfx(name, a, b) {
  try {
    var C = root.CPL;
    if (C && C.V96 && typeof C.V96.sfx === 'function') { C.V96.sfx(name, a, b); return; }
    var G = root.GameAudio;
    if (!G) return;
    var map = { win: 'jingleWin', select: 'uiSelect', err: 'error', pop: 'uiDrop', cancel: 'uiClose' };
    var n = map[name] || name;
    if (typeof G[n] === 'function') { G[n](a, b); return; }
    if (typeof G.click === 'function') G.click();
  } catch (e) {}
}
function addLog(text) {
  try {
    state.log.unshift(trimStr(text, 90));
    if (state.log.length > LOG_MAX) state.log.length = LOG_MAX;
  } catch (e) {}
}
function tierMeta(tier) { return TIER_BY_NAME[tier] || GACHA_RATES[0]; }
function shortLabel(res) {
  var s = String((res && res.label) || '');
  return s.length > 16 ? s.slice(0, 15) + '…' : s;
}

/* ================================================================ 3) 보상 지급 (공통) */
function addDice(n) {
  var before = state.dice;
  state.dice = Math.max(0, Math.min(DICE_STOCK_CAP, before + Math.round(+n || 0)));
  return state.dice - before;
}
function applyGrant(grant, mult) {
  var lines = [];
  if (!grant) return lines;
  mult = mult === 2 ? 2 : 1;
  for (var i = 0; i < GRANT_ORDER.length; i++) {
    var key = GRANT_ORDER[i];
    if (!grant[key]) continue;
    var n = grant[key] * mult;
    if (key === 'dice') {
      var got = addDice(n);
      if (got > 0) lines.push(LABEL.dice + ' +' + got);
      if (got < n) lines.push('주사위 가득! (최대 ' + DICE_STOCK_CAP + ')');
    } else if (key === 'goldenDice' || key === 'shields' || key === 'doubleCards') {
      var cur = state[key] || 0;
      var add = Math.max(0, Math.min(n, ITEM_CAP - cur));
      state[key] = cur + add;
      var over = n - add;
      if (add > 0) lines.push(LABEL[key] + ' +' + add);
      if (over > 0) {
        walletAdd('coins', over * ITEM_OVERFLOW_COINS);
        lines.push('가득! 코인 +' + (over * ITEM_OVERFLOW_COINS));
      }
    } else if (LABEL[key]) {
      walletAdd(key, n);
      lines.push(LABEL[key] + ' +' + n);
    }
  }
  return lines;
}

/* ---- 희귀 펫 알 부화 (CPL.grantPet 안전 연동 · 없으면 진화 사탕 +3 대체) ---- */
function hasPetKey(C, key) {
  try { if (typeof C.hasPet === 'function') return !!C.hasPet(key); } catch (e) {}
  var cap = (C.game && C.game.captured) || [];
  for (var i = 0; i < cap.length; i++) if (cap[i] && cap[i].key === key) return true;
  return false;
}
function grantRareEgg() {
  var out = { ok: false, label: '희귀 펫 알', pet: '', fallback: false };
  var C = root.CPL;
  try {
    if (C && typeof C.grantPet === 'function' && C.PETS) {
      var keys = (C.PET_KEYS && C.PET_KEYS.length) ? C.PET_KEYS : Object.keys(C.PETS);
      var rare = [], all = [];
      for (var i = 0; i < keys.length; i++) {
        var p = C.PETS[keys[i]]; if (!p) continue;
        all.push(keys[i]);
        if (p.rarity === 'rare' || p.rarity === 'legendary' || p.rarity === 'mythic') rare.push(keys[i]);
      }
      var pool = rare.length ? rare : all;
      if (pool.length) {
        var unowned = [];
        for (var j = 0; j < pool.length; j++) if (!hasPetKey(C, pool[j])) unowned.push(pool[j]);
        var src = unowned.length ? unowned : pool;
        var pick = src[Math.floor(rand() * src.length) % src.length];
        var opt = { allowDup: true };
        try { if (typeof C.nextVariantColor === 'function') opt.color = C.nextVariantColor(pick); } catch (e) {}
        var ent = C.grantPet(pick, opt);
        var nm = (C.PETS[pick] && C.PETS[pick].ko) || pick;
        var colKo = '';
        try { if (opt.color && C.PET_COLOR_BY_ID && C.PET_COLOR_BY_ID[opt.color]) colKo = ' · ' + C.PET_COLOR_BY_ID[opt.color].ko; } catch (e) {}
        out.ok = true; out.pet = pick; out.name = nm + colKo;
        out.label = '희귀 펫 알 → ' + nm + colKo;
        try { trackRetention('eggHatch', 1); } catch (e) {}
        return out;
      }
    }
  } catch (e) {}
  /* CPL 이 없는 환경(단독 테스트 등)에서는 진화 사탕 +3 으로 안전 대체 */
  applyGrant({ treats: 3 }, 1);
  out.fallback = true;
  out.label = '희귀 펫 알 → 진화 사탕 +3';
  return out;
}

/* ================================================================ 4) 주사위 보드 코어 */
var lastRoll = null;

function resolveLanding(idx) {
  var tile = TILES[idx];
  var ld = {
    tile: tile, tileNo: tile.no, tileId: tile.id, kind: tile.kind, title: tile.name,
    icon: tile.icon || '', cssDie: !!tile.cssDie, gold: tile.id === 'goldDice',
    lines: [], tone: 'good', blocked: false, doubled: false, movedBack: 0, finalPos: idx,
    outcome: null, popText: '', popSub: '', popKind: 'crit'
  };
  /* ---- 함정 칸 ---- */
  if (tile.kind === 'trap') {
    if (state.shields > 0) {
      state.shields -= 1;
      state.trapsBlocked += 1;
      ld.blocked = true; ld.tone = 'blocked';
      ld.title = tile.name + ' — 방패가 막았어요!';
      ld.lines = ['함정 방패가 막았어요! (방패 -1)'];
      ld.popText = '방패!'; ld.popSub = '함정 방어'; ld.popKind = 'dodge';
      return ld;
    }
    if (tile.trap && tile.trap.back) {
      state.trapsHit += 1; ld.tone = 'bad';
      var back = tile.trap.back;
      var np = ((idx - back) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE;
      state.pos = np; ld.finalPos = np; ld.movedBack = back;
      ld.lines = ['뒤로 ' + back + '칸! → ' + (np + 1) + '번 칸으로'];
      ld.popText = '뒤로 ' + back + '칸!'; ld.popSub = '함정'; ld.popKind = 'boom';
    } else if (tile.trap && tile.trap.coins) {
      /* 유쾌한 코인 함정: 절반 확률로 동전 줍기(+25) / 절반 확률로 떨구기(-40) */
      if (rand() < 0.5) {
        var pickN = tile.trap.lucky || 25;
        walletAdd('coins', pickN);
        ld.tone = 'good';
        ld.title = tile.name + ' — 동전을 주웠어요!';
        ld.lines = ['동전을 주워서 코인 +' + pickN];
        ld.popText = '코인 +' + pickN; ld.popSub = '횡재!'; ld.popKind = 'crit';
      } else {
        state.trapsHit += 1; ld.tone = 'bad';
        var lose = Math.min(walletGet('coins'), tile.trap.coins);
        if (lose > 0) walletAdd('coins', -lose);
        ld.lines = [lose > 0 ? ('코인 -' + lose) : '코인이 없어서 다행이에요!'];
        ld.popText = lose > 0 ? ('코인 -' + lose) : '텅장!'; ld.popSub = '함정'; ld.popKind = 'boom';
      }
    }
    return ld;
  }
  /* ---- 보상 · 아이템 · 찬스 · 잭팟 칸 ---- */
  var mult = 1;
  if (state.doubleCards > 0) { state.doubleCards -= 1; mult = 2; ld.doubled = true; }
  if (tile.kind === 'chance') {
    var oc = weightedPick(CHANCE_TABLE, 'w');
    ld.outcome = oc; ld.title = '찬스! ' + oc.label; ld.icon = oc.icon || ''; ld.cssDie = !!oc.cssDie; ld.gold = !!oc.gold;
    ld.lines = applyGrant(oc.grant, mult);
    ld.popText = mult === 2 ? '찬스 ×2!' : '찬스!'; ld.popSub = oc.label; ld.popKind = mult === 2 ? 'crit' : 'combo';
  } else if (tile.grant) {
    ld.lines = applyGrant(tile.grant, mult);
    if (tile.kind === 'jackpot') { ld.popText = '잭팟!!'; ld.popSub = mult === 2 ? '×2 대박!' : '대박 보상!'; ld.popKind = 'crit'; }
    else if (tile.kind === 'item') { ld.popText = ld.lines[0] || tile.name; ld.popSub = mult === 2 ? '×2!' : tile.sub; ld.popKind = 'levelup'; }
    else if (tile.id === 'charm' || tile.id === 'snack') { ld.popText = ld.lines[0] || tile.name; ld.popSub = mult === 2 ? '×2!' : ''; ld.popKind = 'dodge'; }
    else if (tile.id === 'minigame') { ld.popText = ld.lines[ld.lines.length - 1] || tile.name; ld.popSub = mult === 2 ? '×2!' : '미니게임 보너스'; ld.popKind = 'levelup'; }
    else { ld.popText = ld.lines[0] || tile.name; ld.popSub = mult === 2 ? '×2!' : ''; ld.popKind = 'crit'; }
  }
  return ld;
}

function walk(steps) {
  var from = state.pos;
  var path = [];
  var lapsGained = 0;
  var cur = from;
  for (var i = 0; i < steps; i++) {
    cur = (cur + 1) % BOARD_SIZE;
    if (cur === 0) lapsGained++;
    path.push(cur);
  }
  state.pos = cur;
  var lapLines = [];
  if (lapsGained > 0) {
    state.laps += lapsGained;
    var bonus = LAP_BONUS_COINS * lapsGained;
    walletAdd('coins', bonus);
    lapLines.push('한 바퀴 완주! 코인 +' + bonus);
  }
  var ld = resolveLanding(cur);
  ld.lines = lapLines.concat(ld.lines);
  return { from: from, path: path, dest: cur, lapsGained: lapsGained, landing: ld };
}

function finishRoll(res) {
  var ld = res.landing;
  var msg = '주사위 ' + res.value + ' → ' + ld.tileNo + '번 ' + ld.title;
  if (ld.lines.length) msg += ' · ' + ld.lines.join(' · ');
  addLog(msg);
  trackRetention('minigamePlay', 1);
  commit();
  res.wallet = walletSnapshot();
  res.summary = msg;
  lastRoll = res;
  return res;
}

function rollDice(value) {
  if (animLock) return { ok: false, reason: 'busy' };
  ensureDay();
  if (state.dice <= 0) return { ok: false, reason: 'no-dice', dice: state.dice };
  state.dice -= 1;
  var v = (value >= 1 && value <= 6 && Math.floor(value) === value) ? value : (1 + Math.floor(rand() * 6));
  if (v < 1) v = 1; if (v > 6) v = 6;
  state.rolls += 1;
  var mv = walk(v);
  var res = { ok: true, golden: false, value: v, dice: state.dice, from: mv.from, path: mv.path, dest: mv.dest, lapsGained: mv.lapsGained, landing: mv.landing, finalPos: state.pos };
  return finishRoll(res);
}

function rollGolden(value) {
  if (animLock) return { ok: false, reason: 'busy' };
  ensureDay();
  var v = Math.floor(+value);
  if (!(v >= 1 && v <= 6)) return { ok: false, reason: 'bad-value' };
  if (state.goldenDice <= 0) return { ok: false, reason: 'no-golden', goldenDice: 0 };
  state.goldenDice -= 1;
  state.rolls += 1;
  var mv = walk(v);
  var res = { ok: true, golden: true, value: v, dice: state.dice, from: mv.from, path: mv.path, dest: mv.dest, lapsGained: mv.lapsGained, landing: mv.landing, finalPos: state.pos };
  return finishRoll(res);
}

function onMinigameClear(n) {
  ensureDay();
  n = Math.max(1, Math.min(5, Math.floor(+n) || 1));
  var left = Math.max(0, MINIGAME_DICE_DAILY_CAP - state.bonusToday);
  if (left <= 0) return { ok: false, reason: 'daily-cap', dice: state.dice, todayBonus: state.bonusToday, cap: MINIGAME_DICE_DAILY_CAP };
  if (state.dice >= DICE_STOCK_CAP) return { ok: false, reason: 'dice-full', dice: state.dice, todayBonus: state.bonusToday, cap: MINIGAME_DICE_DAILY_CAP };
  var want = Math.min(n * MINIGAME_DICE_PER_CLEAR, left);
  var got = addDice(want);
  if (got <= 0) return { ok: false, reason: 'dice-full', dice: state.dice, todayBonus: state.bonusToday, cap: MINIGAME_DICE_DAILY_CAP };
  state.bonusToday += got;
  addLog('미니게임 클리어 보너스! 주사위 +' + got + ' (' + state.bonusToday + '/' + MINIGAME_DICE_DAILY_CAP + ')');
  haptic('loot');
  toast('오락실 파크 보너스! 주사위 +' + got, 'good');
  commit();
  return { ok: true, granted: got, dice: state.dice, todayBonus: state.bonusToday, cap: MINIGAME_DICE_DAILY_CAP };
}

function buyDice() {
  ensureDay();
  if (state.boughtToday >= DICE_BUY_DAILY_CAP) return { ok: false, reason: 'daily-cap', boughtToday: state.boughtToday, cap: DICE_BUY_DAILY_CAP };
  if (state.dice >= DICE_STOCK_CAP) return { ok: false, reason: 'dice-full', dice: state.dice };
  var coins = walletGet('coins');
  if (coins < DICE_BUY_COST) return { ok: false, reason: 'coins', coins: coins, cost: DICE_BUY_COST };
  walletAdd('coins', -DICE_BUY_COST);
  addDice(1);
  state.boughtToday += 1;
  addLog('코인 ' + DICE_BUY_COST + '으로 주사위 +1 충전');
  commit();
  return { ok: true, dice: state.dice, coins: walletGet('coins'), boughtToday: state.boughtToday, cap: DICE_BUY_DAILY_CAP };
}

/* ================================================================ 5) 캡슐 뽑기(가챠) 코어 */
function rollGachaTier(tier) {
  var pool = GACHA_POOLS[tier] || GACHA_POOLS.common;
  var pick = weightedPick(pool, 'w');
  var meta = tierMeta(tier);
  var out = { tier: tier, tierKo: meta.ko, tierColor: meta.color, tierInk: meta.ink, tierLight: meta.light, tierGlow: meta.glow, id: pick.id, reward: pick.id, amount: 0, label: '', lines: [], icon: '', cssDie: false, gold: false, egg: false, pet: '' };
  if (pick.id === 'egg') {
    var eg = grantRareEgg();
    out.egg = true; out.label = eg.label; out.lines = [eg.label]; out.icon = GACHA_ICON.egg; out.pet = eg.pet || ''; out.fallback = !!eg.fallback;
  } else {
    var n = randInt(pick.min, pick.max);
    var grant = {}; grant[pick.key] = n;
    out.amount = n;
    out.lines = applyGrant(grant, 1);
    out.label = out.lines.length ? out.lines[0] : (LABEL[pick.key] + ' +' + n);
    if (pick.id === 'goldenDice') { out.cssDie = true; out.gold = true; out.icon = ''; }
    else out.icon = GACHA_ICON[pick.id] || ASSET.coin;   /* v172: 실제 획득 보상 아이콘 1:1 (coins·snacks·potions·treats·charms·doubleCards) */
  }
  return out;
}

function pullGacha(pay) {
  if (animLock) return { ok: false, reason: 'busy' };
  ensureDay();
  pay = pay === 'coin' ? 'coin' : 'ticket';
  if (pay === 'ticket') {
    if (walletGet('tickets') < GACHA_TICKET_COST) return { ok: false, reason: 'tickets', tickets: walletGet('tickets'), cost: GACHA_TICKET_COST };
    walletAdd('tickets', -GACHA_TICKET_COST);
  } else {
    var coins = walletGet('coins');
    if (coins < GACHA_COIN_COST) return { ok: false, reason: 'coins', coins: coins, cost: GACHA_COIN_COST };
    walletAdd('coins', -GACHA_COIN_COST);
  }
  /* 정직 확률: 일반 55% · 희귀 30% · 영웅 12% · 전설 3% */
  var r = rand();
  var tier = r < 0.55 ? 'common' : r < 0.85 ? 'rare' : r < 0.97 ? 'epic' : 'legend';
  var res = rollGachaTier(tier);
  res.ok = true; res.pay = pay;
  res.tickets = walletGet('tickets'); res.coins = walletGet('coins');
  state.pulls += 1;
  state.gacha.pulls += 1;
  if ((TIER_RANK[tier] || 1) > (TIER_RANK[state.gacha.best] || 0)) state.gacha.best = tier;
  state.gacha.history.unshift({ tier: tier, ko: res.tierKo, label: res.label, icon: res.cssDie ? 'die' : res.icon, at: clock() });
  if (state.gacha.history.length > HISTORY_MAX) state.gacha.history.length = HISTORY_MAX;
  addLog('캡슐 뽑기 · ' + res.tierKo + ' · ' + res.label);
  trackRetention('minigamePlay', 1);
  commit();
  res.wallet = walletSnapshot();
  lastGacha = res;
  return res;
}

/* ================================================================ 6) UI 상태 */
var doc = null;
try { doc = root.document || null; } catch (e) { doc = null; }
var overlay = null;
var uiTab = 'dice';
var uiBusy = false;          /* 애니메이션 중 (버튼 잠금) */
var uiMode = null;           /* 'dice' | 'gacha' */
var animLock = false;        /* 코어 잠금 (애니메이션 중 중복 굴리기 방지) */
var timers = [];
var intervals = [];
var rafId = 0;
var goldenOpen = false;
var shownResult = null;
var lastReveal = null;
var lastGacha = null;
var gachaAnimRes = null;
var gachaAnimColor = CAP_COLORS[0];
var gachaOpenState = false;
var gachaAnnounced = false;
var lastDieFace = 5;
var lastDieGold = false;
var gachaPhase = null;   /* 'shuffle' | 'out' | 'open' */

function addTimer(fn, ms) {
  var id = root.setTimeout(function () { try { fn(); } catch (e) {} }, ms);
  timers.push(id);
  return id;
}
function clearTimers() {
  for (var i = 0; i < timers.length; i++) { try { root.clearTimeout(timers[i]); } catch (e) {} }
  timers = [];
  for (var j = 0; j < intervals.length; j++) { try { root.clearInterval(intervals[j]); } catch (e) {} }
  intervals = [];
  if (rafId) { try { if (root.cancelAnimationFrame) root.cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
}
function prefersReduced() {
  try { if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) {}
  return false;
}
function canAnimate() { return !!(doc && root.requestAnimationFrame && !prefersReduced()); }

/* ================================================================ 7) 스타일 — 신규 style-v144-park.css (index.html 링크 · 중복 주입 0) */
function injectStyle() { /* v144: CSS 는 style-v144-park.css 로 이동 — JS 인라인 <style> 주입 없음 */ }

/* ================================================================ 8) HTML 빌더 */
function pctPx(v, total) { return (v / total * 100).toFixed(3); }
function diePips(value) {
  var pts = PIPS[value] || PIPS[1];
  var s = '';
  for (var i = 0; i < pts.length; i++) s += '<i style="left:' + pts[i][0] + '%;top:' + pts[i][1] + '%"></i>';
  return s;
}
function dieHTML(value, size, gold, id) {
  return '<span class="pk-die pk-die-' + (size || 'md') + (gold ? ' is-gold' : '') + '"' + (id ? ' id="' + id + '"' : '') + ' aria-hidden="true">' + diePips(value) + '</span>';
}
function imgTag(src, cls) {
  return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + esc(src) + '" alt="" draggable="false">';
}
function portraitUrl() {
  try {
    var C = root.CPL;
    if (C && typeof C.leader === 'function' && C.W && typeof C.W.portrait === 'function') {
      var lk = C.leader();
      if (lk && lk.key) return C.W.portrait(lk.key) || '';
    }
  } catch (e) {}
  return '';
}
function trackPathD() {
  var p = NODE_POS;
  var d = 'M' + p[0].x + ' ' + p[0].y;
  for (var i = 1; i < BOARD_SIZE; i++) d += ' L' + p[i].x + ' ' + p[i].y;
  return d + ' Z';
}
/* 보드 바닥 — 중앙 공원 무대 + 입체 3겹 트랙 길 + 소품 4종 (43933) */
function boardSVG() {
  var d = trackPathD();
  var s = '<svg class="pk-board-svg" viewBox="0 0 ' + VB_W + ' ' + VB_H + '" aria-hidden="true" focusable="false">';
  s += '<circle cx="318" cy="34" r="34" fill="#FFFFFF" opacity=".10"/>';
  s += '<circle cx="20" cy="224" r="30" fill="#FFFFFF" opacity=".08"/>';
  s += '<circle cx="170" cy="14" r="16" fill="#FFFFFF" opacity=".07"/>';
  /* 중앙 공원 무대 바닥 (3D 주사위가 안착하는 무대) */
  s += '<ellipse cx="170" cy="128" rx="92" ry="40" fill="#0B3E28" opacity=".30"/>';
  s += '<ellipse cx="170" cy="124" rx="90" ry="37" fill="#1E5B52"/>';
  s += '<ellipse cx="170" cy="121" rx="82" ry="31" fill="#2B7A6E"/>';
  s += '<ellipse cx="170" cy="119" rx="70" ry="24" fill="#35907F" opacity=".85"/>';
  s += '<ellipse cx="170" cy="124" rx="90" ry="37" fill="none" stroke="#FFD46A" stroke-width="2.4" opacity=".9"/>';
  /* 트랙 길 — 그림자 + 옆면 + 크림 상판 + 중앙 점선 */
  s += '<path d="' + d + '" transform="translate(0,3.6)" fill="none" stroke="rgba(8,34,22,.32)" stroke-width="27" stroke-linejoin="round" stroke-linecap="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#B9772A" stroke-width="25" stroke-linejoin="round" stroke-linecap="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#FFE7B0" stroke-width="20" stroke-linejoin="round" stroke-linecap="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#FFF9E6" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#C9852E" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>';
  var props = [
    [ASSET.propTree, 97, 97, 30], [ASSET.propMushroom, 243, 97, 30],
    [ASSET.propStall, 100, 151, 31], [ASSET.propShrine, 240, 151, 31]
  ];
  for (var i = 0; i < props.length; i++) {
    var p = props[i], sz = p[3];
    s += '<image class="pk-prop" href="' + p[0] + '" x="' + (p[1] - sz / 2) + '" y="' + (p[2] - sz / 2) + '" width="' + sz + '" height="' + sz + '" preserveAspectRatio="xMidYMid meet"/>';
  }
  s += '</svg>';
  return s;
}
function nodeIconHTML(t) {
  if (t.icon) return imgTag(t.icon);
  if (t.cssDie) return dieHTML(5, 'node', !!t.gold);
  return '';
}
function cubeHTML(gold) {
  var faces = '';
  for (var f = 1; f <= 6; f++) faces += '<span class="pk-face pk-f' + f + '">' + diePips(f) + '</span>';
  return '<div class="pk-die-stage" id="pkDieStage" aria-hidden="true">' +
    '<span class="pk-die-shadow" id="pkDieShadow"></span>' +
    '<div class="pk-die3d" id="pkDie3d"><div class="pk-cube' + (gold ? ' is-gold' : '') + '" id="pkCube" style="transform:' + cubeRestTransform(lastDieFace) + '">' + faces + '</div></div>' +
    '<span class="pk-sparks" id="pkSparks"></span>' +
  '</div>';
}
function boardHTML() {
  var s = '<div class="pk-board" id="pkBoard" role="img" aria-label="오락실 파크 주사위 보드 12칸">';
  s += boardSVG();
  s += '<div class="pk-board-laps">완주 ' + state.laps + '바퀴</div>';
  s += '<div class="pk-board-step" id="pkStep" hidden></div>';
  s += '<div class="pk-board-foot">한 바퀴 완주 보너스 코인 +' + LAP_BONUS_COINS + '</div>';
  for (var i = 0; i < BOARD_SIZE; i++) {
    var t = TILES[i], p = NODE_POS[i];
    var cls = 'pk-node' + (t.kind === 'trap' ? ' is-trap' : t.kind === 'jackpot' ? ' is-jackpot' : t.kind === 'chance' ? ' is-chance' : '') + (t.gold ? ' is-gold' : '') + (CORNERS[i] ? ' is-corner' : '') + (i === state.pos ? ' is-cur' : '');
    s += '<div class="' + cls + '" data-node="' + i + '" style="left:' + pctPx(p.x, VB_W) + '%;top:' + pctPx(p.y, VB_H) + '%;" aria-label="' + t.no + '번 ' + esc(t.name) + '">' +
      nodeIconHTML(t) + '<span class="pk-no">' + t.no + '</span></div>';
  }
  var pp = portraitUrl();
  var tp = NODE_POS[state.pos];
  s += '<div class="pk-token is-idle" id="pkToken" style="left:' + pctPx(tp.x, VB_W) + '%;top:' + pctPx(tp.y, VB_H) + '%;">' +
    imgTag(ASSET.crown, 'pk-token-crown') +
    (pp ? imgTag(pp, 'pk-token-face') : '<span class="pk-token-dot"></span>') +
    '</div>';
  s += cubeHTML(!!lastDieGold);
  s += '</div>';
  return s;
}
function itemRowHTML() {
  var list = [
    { key: 'goldenDice', name: '황금 주사위', ico: dieHTML(5, 'sm', true), desc: '1~6 지정' },
    { key: 'shields', name: '함정 방패', ico: imgTag(ASSET.shield), desc: '자동 방어' },
    { key: 'doubleCards', name: '2배 카드', ico: imgTag(ASSET.double), desc: '보상 2배' }
  ];
  var s = '<div class="pk-items" aria-label="내 아이템">';
  for (var i = 0; i < list.length; i++) {
    var it = list[i], n = state[it.key] || 0;
    s += '<div class="pk-item' + (n > 0 ? ' is-has' : '') + '">' +
      '<span class="pk-item-ico">' + it.ico + '</span>' +
      '<b>' + it.name + '</b>' +
      '<span>×' + n + ' · ' + it.desc + '</span></div>';
  }
  return s + '</div>';
}
function goldGridHTML() {
  var s = '<div class="pk-goldgrid" role="group" aria-label="황금 주사위 눈 선택">';
  for (var n = 1; n <= 6; n++) {
    s += '<button type="button" class="pk-goldnum" data-pk="gold-pick" data-val="' + n + '" aria-label="황금 주사위 ' + n + '칸 이동"><b>' + n + '</b><small>' + n + '칸</small></button>';
  }
  return s + '</div>';
}
function resultToneClass(res) {
  var ld = res && res.landing;
  if (!ld) return '';
  if (ld.tone === 'bad') return ' is-bad';
  if (ld.tone === 'blocked') return ' is-blocked';
  if (ld.tile && ld.tile.kind === 'jackpot') return ' is-jackpot';
  return '';
}
function landingIconHTML(ld) {
  if (ld.cssDie) return dieHTML(ld.gold ? 5 : 4, 'md', !!ld.gold);
  if (ld.icon) return imgTag(ld.icon);
  return imgTag(ASSET.coin);
}
function resultHTML(res) {
  var ld = res.landing;
  var kicker;
  if (ld.tone === 'bad') kicker = '함정!';
  else if (ld.tone === 'blocked') kicker = '방패가 막았어요!';
  else if (ld.tile.kind === 'trap') kicker = '횡재!';
  else if (ld.tile.kind === 'jackpot') kicker = '대박 잭팟!!';
  else if (ld.tile.kind === 'chance') kicker = '찬스!';
  else if (ld.tile.kind === 'item') kicker = '아이템 획득!';
  else if (ld.tile.kind === 'reward') kicker = '도착! ' + ld.tileNo + '번 칸';
  else kicker = '도착! ' + ld.tileNo + '번 칸';
  var lines = '';
  for (var i = 0; i < ld.lines.length; i++) lines += '<span>' + esc(ld.lines[i]) + '</span>';
  var dbl = ld.doubled ? '<span class="pk-result-double">다음 칸 2배 카드 적용!</span>' : '';
  /* v170: "짜잔!" — 보상 도착 카드 첫머리에 반짝이는 감탄사 (함정은 앗!, 방어는 방패!) */
  var tadaWord = ld.tone === 'bad' ? '앗!' : ld.tone === 'blocked' ? '방패!' : '짜잔!';
  return '<span class="pk-result-ico">' + landingIconHTML(ld) + '</span>' +
    '<span class="pk-result-kicker"><b class="pk-result-tada">' + tadaWord + '</b>' + esc(kicker) + '</span>' +
    '<p class="pk-result-title">' + esc(ld.title) + '</p>' +
    dbl + '<div class="pk-result-lines">' + lines + '</div>' +
    '<button type="button" class="pk-result-ok" data-pk="result-ok">계속</button>';
}
function walletStripDice() {
  var diceFace = state.dice > 6 ? 6 : (state.dice > 0 ? state.dice : 1);
  return '<div class="pk-wallet">' +
    '<span class="pk-wchip" title="보유 주사위">' + dieHTML(diceFace, 'sm') + '<b>' + state.dice + '</b></span>' +
    '<span class="pk-wchip" title="뽑기권 (캡슐 뽑기 전용)">' + imgTag(ASSET.ticket) + '<b>' + fmtCompact(walletGet('tickets')) + '</b></span>' +
    '<span class="pk-wchip" title="코인">' + imgTag(ASSET.coin) + '<b>' + fmtCompact(walletGet('coins')) + '</b></span>' +
    '<span class="pk-wchip" title="함정 방패">' + imgTag(ASSET.shield) + '<b>' + state.shields + '</b></span>' +
    '</div>';
}
function dicePanelHTML() {
  var canRoll = state.dice > 0 && !uiBusy;
  var canGold = state.goldenDice > 0 && !uiBusy;
  var buying = canBuyDice();
  var hint;
  if (state.dice <= 0) hint = '오늘의 주사위를 다 썼어요! 미니게임 1판을 클리어하면 주사위 +1 (오늘 ' + state.bonusToday + '/' + MINIGAME_DICE_DAILY_CAP + ') · 코인 ' + DICE_BUY_COST + '으로도 충전할 수 있어요.';
  else hint = '매일 자정 주사위 ' + DAILY_DICE + '개 충전 · 미니게임 1판 클리어마다 +1 (오늘 ' + state.bonusToday + '/' + MINIGAME_DICE_DAILY_CAP + ') · 황금 주사위는 원하는 1~6 눈을 직접 지정!';
  var s = '';
  s += walletStripDice();
  s += '<div class="pk-board-wrap">' + boardHTML() + '<div class="pk-result" id="pkResult" hidden></div></div>';
  s += '<div class="pk-actions">';
  s += '<button type="button" class="pk-roll' + (canRoll ? '' : ' is-off') + (uiBusy && uiMode === 'dice' ? ' is-busy' : '') + '" data-pk="roll" aria-label="주사위 굴리기">' +
    dieHTML(lastDieFace, 'md', false, 'pkRollDie') + '<span>주사위 굴리기!</span><small>보유 ' + state.dice + '개</small></button>';
  s += '<div class="pk-subrow">' +
    '<button type="button" class="pk-ghost' + (canGold ? '' : ' is-off') + '" data-pk="golden" aria-label="황금 주사위로 눈 지정하기">' + dieHTML(6, 'sm', true) + '<span>황금 주사위</span><small>×' + state.goldenDice + '</small></button>' +
    '<button type="button" class="pk-ghost' + (buying.ok ? '' : ' is-off') + '" data-pk="buy-dice" aria-label="코인 ' + DICE_BUY_COST + '으로 주사위 1개 충전">' + imgTag(ASSET.coin) + '<span>주사위 +1</span><small>' + DICE_BUY_COST + ' 코인</small></button>' +
    '</div>';
  if (goldenOpen) s += goldGridHTML();
  s += itemRowHTML();
  s += '<p class="pk-hint">' + esc(hint) + '</p>';
  if (state.log.length) s += '<p class="pk-last">최근: ' + esc(state.log[0]) + '</p>';
  s += '</div>';
  return s;
}
function canBuyDice() {
  if (state.boughtToday >= DICE_BUY_DAILY_CAP) return { ok: false, reason: 'daily-cap' };
  if (state.dice >= DICE_STOCK_CAP) return { ok: false, reason: 'dice-full' };
  if (walletGet('coins') < DICE_BUY_COST) return { ok: false, reason: 'coins' };
  return { ok: true };
}
/* ---- v172 (44605): 럭셔리 딥 사파이어 & 브러시드 골드 캡슐 머신 SVG ----
   투명 유리 돔 + 하이라이트 반사 + 등급별 보석 캡슐 10개(실버·블루·퍼플·골드) + 골드 코인 투입구 + 회전 핸들.
   기존 초록-크림 CSS 머신(돔 span + 캡슐 span + teal base)을 대체 — 원신 다크 슬레이트 + 골드 톤 1:1. */
var MACH_CAPS = [
  { cx: 84,  cy: 58,  r: 15, tier: 'rare' },
  { cx: 118, cy: 50,  r: 14, tier: 'epic' },
  { cx: 140, cy: 70,  r: 13, tier: 'legend' },
  { cx: 70,  cy: 84,  r: 14, tier: 'common' },
  { cx: 96,  cy: 83,  r: 16, tier: 'rare' },
  { cx: 128, cy: 90,  r: 15, tier: 'epic' },
  { cx: 86,  cy: 106, r: 13, tier: 'epic' },
  { cx: 111, cy: 110, r: 15, tier: 'rare' },
  { cx: 142, cy: 103, r: 12, tier: 'common' },
  { cx: 64,  cy: 104, r: 11, tier: 'common' }
];
var MACH_GRAD = { common: 'v172pkCapCommon', rare: 'v172pkCapRare', epic: 'v172pkCapEpic', legend: 'v172pkCapLegend' };
var MACH_DEFS = '<defs>' +
  '<linearGradient id="v172pkSap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E5596"/><stop offset=".42" stop-color="#152B54"/><stop offset="1" stop-color="#070F22"/></linearGradient>' +
  '<linearGradient id="v172pkSapHi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B8EDC" stop-opacity=".42"/><stop offset=".46" stop-color="#1B325C" stop-opacity="0"/><stop offset="1" stop-color="#040A16" stop-opacity=".35"/></linearGradient>' +
  '<linearGradient id="v172pkGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D2"/><stop offset=".34" stop-color="#F0CC72"/><stop offset=".68" stop-color="#C79235"/><stop offset="1" stop-color="#845816"/></linearGradient>' +
  '<linearGradient id="v172pkGoldHi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFCEC"/><stop offset=".45" stop-color="#F4D789"/><stop offset="1" stop-color="#B8862C"/></linearGradient>' +
  '<radialGradient id="v172pkGoldRad" cx=".34" cy=".28" r=".86"><stop offset="0" stop-color="#FFFAE0"/><stop offset=".3" stop-color="#F7D986"/><stop offset=".64" stop-color="#C8953A"/><stop offset="1" stop-color="#7A5010"/></radialGradient>' +
  '<radialGradient id="v172pkGlass" cx=".34" cy=".24" r=".84"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".40"/><stop offset=".26" stop-color="#BFE0FF" stop-opacity=".16"/><stop offset=".62" stop-color="#2E4C82" stop-opacity=".20"/><stop offset="1" stop-color="#040B1B" stop-opacity=".66"/></radialGradient>' +
  '<radialGradient id="v172pkShine" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".88"/><stop offset=".58" stop-color="#FFFFFF" stop-opacity=".30"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="v172pkDomeFloor" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#040A18" stop-opacity=".55"/><stop offset="1" stop-color="#040A18" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="v172pkFloorGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE27A" stop-opacity=".22"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></radialGradient>' +
  '<linearGradient id="v172pkChuteGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".46"/><stop offset=".36" stop-color="#9CD6FF" stop-opacity=".14"/><stop offset=".55" stop-color="#FFFFFF" stop-opacity=".34"/><stop offset="1" stop-color="#0B1A34" stop-opacity=".30"/></linearGradient>' +
  '<radialGradient id="v172pkCapCommon" cx=".34" cy=".26" r=".86"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".28" stop-color="#E2E9F5"/><stop offset=".68" stop-color="#9EADC8"/><stop offset="1" stop-color="#5E6E8E"/></radialGradient>' +
  '<radialGradient id="v172pkCapRare" cx=".34" cy=".26" r=".86"><stop offset="0" stop-color="#F4FBFF"/><stop offset=".28" stop-color="#93D2FF"/><stop offset=".68" stop-color="#3A8FEF"/><stop offset="1" stop-color="#13459C"/></radialGradient>' +
  '<radialGradient id="v172pkCapEpic" cx=".34" cy=".26" r=".86"><stop offset="0" stop-color="#FCF4FF"/><stop offset=".28" stop-color="#D6AEFF"/><stop offset=".68" stop-color="#9A5BEC"/><stop offset="1" stop-color="#4F22A4"/></radialGradient>' +
  '<radialGradient id="v172pkCapLegend" cx=".34" cy=".26" r=".86"><stop offset="0" stop-color="#FFFDE6"/><stop offset=".28" stop-color="#FFE680"/><stop offset=".68" stop-color="#F2AE28"/><stop offset="1" stop-color="#A26406"/></radialGradient>' +
  '<linearGradient id="v172pkPrism" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF6B9A"/><stop offset=".25" stop-color="#FFE27A"/><stop offset=".5" stop-color="#7CF2C2"/><stop offset=".75" stop-color="#7AC8FF"/><stop offset="1" stop-color="#C07EFF"/></linearGradient>' +
  '<clipPath id="v172pkDomeClip"><circle cx="110" cy="78" r="55.2"/></clipPath>' +
  '</defs>';
function machStarPath(cx, cy, r) {
  var k = +(r * 0.26).toFixed(2);
  return 'M' + cx + ' ' + (cy - r) + 'L' + (cx + k) + ' ' + (cy - k) + 'L' + (cx + r) + ' ' + cy + 'L' + (cx + k) + ' ' + (cy + k) + 'L' + cx + ' ' + (cy + r) + 'L' + (cx - k) + ' ' + (cy + k) + 'L' + (cx - r) + ' ' + cy + 'L' + (cx - k) + ' ' + (cy - k) + 'Z';
}
function machCapSVG(c, i) {
  var gid = MACH_GRAD[c.tier] || MACH_GRAD.common;
  var x = c.cx, y = c.cy, r = c.r;
  var hx = +(x - r * 0.38).toFixed(1), hy = +(y - r * 0.42).toFixed(1);
  var s = '<g class="pk-vcap pk-vcap-' + c.tier + '" style="--jx:' + (i % 2 ? 3.5 : -3.5) + 'px;--jy:' + (i % 3 ? -4 : -2.5) + 'px;animation-delay:' + (i * 0.045).toFixed(2) + 's">';
  s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#' + gid + ')"/>';
  /* 아래 반구 그늘 */
  s += '<path d="M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 0 0 ' + (r * 2) + ' 0z" fill="#050C1A" opacity=".22"/>';
  /* 캡슐 접합선 */
  s += '<path d="M' + (x - r) + ' ' + y + 'q' + r + ' ' + +(r * 0.34).toFixed(1) + ' ' + (r * 2) + ' 0" fill="none" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="1.2"/>';
  /* 유리 하이라이트 반사 */
  s += '<ellipse cx="' + hx + '" cy="' + hy + '" rx="' + +(r * 0.36).toFixed(1) + '" ry="' + +(r * 0.2).toFixed(1) + '" fill="#FFFFFF" opacity=".84" transform="rotate(-30 ' + hx + ' ' + hy + ')"/>';
  if (c.tier === 'legend') s += '<circle cx="' + x + '" cy="' + y + '" r="' + (r - 0.5) + '" fill="url(#v172pkPrism)" opacity=".32"/>';
  if (c.tier === 'epic') s += '<circle cx="' + +(x + r * 0.34).toFixed(1) + '" cy="' + +(y - r * 0.12).toFixed(1) + '" r="1.5" fill="#FFFFFF" opacity=".7"/>';
  s += '</g>';
  return s;
}
function machineSVG(busyNow) {
  var s = '<svg class="pk-mach-svg" viewBox="0 0 220 224" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">';
  s += MACH_DEFS;
  s += '<ellipse cx="110" cy="214" rx="96" ry="9" fill="url(#v172pkFloorGlow)"/>';
  /* ① 투명 유리 돔 + 등급별 보석 캡슐 10 */
  s += '<g id="pkDome" class="pk-vdome' + (busyNow ? ' is-shuffle' : '') + '">';
  s += '<circle cx="110" cy="78" r="58" fill="url(#v172pkGlass)"/>';
  s += '<g clip-path="url(#v172pkDomeClip)">';
  for (var i = 0; i < MACH_CAPS.length; i++) s += machCapSVG(MACH_CAPS[i], i);
  s += '<ellipse cx="110" cy="130" rx="58" ry="20" fill="url(#v172pkDomeFloor)"/>';
  s += '</g>';
  /* 유리 테두리 + 하이라이트 반사 */
  s += '<circle cx="110" cy="78" r="58" fill="none" stroke="url(#v172pkGold)" stroke-width="2.4"/>';
  s += '<circle cx="110" cy="78" r="55.2" fill="none" stroke="#FFE9B0" stroke-opacity=".34" stroke-width=".9"/>';
  s += '<ellipse cx="86" cy="52" rx="22" ry="10" fill="url(#v172pkShine)" transform="rotate(-34 86 52)"/>';
  s += '<ellipse cx="75" cy="68" rx="6" ry="3.6" fill="#FFFFFF" opacity=".55" transform="rotate(-34 75 68)"/>';
  s += '<path d="M151 50A58 58 0 0 1 163 84" fill="none" stroke="#FFFFFF" stroke-opacity=".42" stroke-width="3" stroke-linecap="round"/>';
  s += '<path d="M60 102A58 58 0 0 0 84 131" fill="none" stroke="#7DD3FC" stroke-opacity=".30" stroke-width="2.4" stroke-linecap="round"/>';
  /* 돔 꼭지 (브러시드 골드 캡) */
  s += '<ellipse cx="110" cy="19" rx="14" ry="5.5" fill="url(#v172pkGold)"/>';
  s += '<circle cx="110" cy="13" r="6" fill="url(#v172pkGoldRad)"/>';
  s += '<ellipse cx="108" cy="11" rx="2.2" ry="1.3" fill="#FFFFFF" opacity=".85"/>';
  s += '</g>';
  /* ② 딥 사파이어 본체 + 골드 패널 라인 */
  s += '<rect x="12" y="132" width="196" height="84" rx="20" fill="url(#v172pkSap)"/>';
  s += '<rect x="12" y="132" width="196" height="84" rx="20" fill="url(#v172pkSapHi)"/>';
  s += '<rect x="20" y="148" width="180" height="60" rx="14" fill="none" stroke="#E8C77A" stroke-opacity=".34" stroke-width="1"/>';
  /* 돔 받침 브러시드 골드 칼라 (돔 아래·본체 위) */
  s += '<ellipse cx="110" cy="134" rx="74" ry="12.5" fill="#6E480E"/>';
  s += '<ellipse cx="110" cy="131.5" rx="74" ry="12.5" fill="url(#v172pkGold)"/>';
  s += '<ellipse cx="110" cy="129.6" rx="67" ry="9" fill="url(#v172pkGoldHi)"/>';
  s += '<ellipse cx="110" cy="131" rx="58" ry="7.2" fill="#0A1730"/>';
  /* PLAY! 골드 리본 뱃지 */
  s += '<g transform="rotate(-6 51 158)"><rect x="27" y="149" width="48" height="18" rx="7" fill="url(#v172pkGold)"/><rect x="27" y="149" width="48" height="18" rx="7" fill="none" stroke="#FFF7DC" stroke-opacity=".55" stroke-width="1"/><text class="pk-vbadge" x="51" y="162.2" text-anchor="middle" font-size="11" font-weight="900" letter-spacing=".6" fill="#2A1D04">PLAY!</text></g>';
  /* 골드 코인 투입구 */
  s += '<g class="pk-vslot">';
  s += '<circle cx="119" cy="157" r="6.6" fill="url(#v172pkGoldRad)" stroke="#6E480E" stroke-width="1.2"/><circle cx="119" cy="157" r="3.4" fill="none" stroke="#5A3708" stroke-opacity=".7" stroke-width="1.2"/><circle cx="117.2" cy="155.2" r="1.2" fill="#FFFFFF" opacity=".85"/>';
  s += '<rect x="108" y="169" width="22" height="34" rx="8" fill="url(#v172pkGold)"/><rect x="108" y="169" width="22" height="34" rx="8" fill="none" stroke="#6E480E" stroke-opacity=".7" stroke-width="1"/><rect x="114" y="175" width="10" height="22" rx="5" fill="#050C18"/><rect x="116.6" y="177.5" width="2" height="11" rx="1" fill="#FFFFFF" opacity=".22"/>';
  s += '</g>';
  /* 투명 유리 출구 슈트 */
  s += '<g class="pk-vchute">';
  s += '<rect x="28" y="176" width="70" height="28" rx="10" fill="#050D1C" stroke="url(#v172pkGold)" stroke-width="2.4"/>';
  s += '<rect class="pk-vchute-glass" x="31.5" y="179.5" width="63" height="21" rx="7.5" fill="url(#v172pkChuteGlass)"/>';
  s += '</g>';
  /* 회전 다이얼 — 골드 판 + 6스포크 + 허브 */
  s += '<circle cx="171" cy="184" r="27" fill="#08152C" stroke="url(#v172pkGold)" stroke-width="2.6"/>';
  s += '<g id="pkDial" class="pk-vdial' + (busyNow ? ' is-spin' : '') + '">';
  s += '<circle cx="171" cy="184" r="22" fill="url(#v172pkGoldRad)"/>';
  s += '<circle cx="171" cy="184" r="22" fill="none" stroke="#5A3708" stroke-opacity=".55" stroke-width="1.4"/>';
  var spokes = '';
  for (var k = 0; k < 6; k++) {
    var a = Math.PI * k / 3 + Math.PI / 6;
    spokes += 'M' + +(171 + Math.cos(a) * 9.5).toFixed(1) + ' ' + +(184 + Math.sin(a) * 9.5).toFixed(1) + 'L' + +(171 + Math.cos(a) * 18.5).toFixed(1) + ' ' + +(184 + Math.sin(a) * 18.5).toFixed(1);
  }
  s += '<path d="' + spokes + '" stroke="#5A3708" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round" fill="none"/>';
  s += '<circle class="pk-vdial-hub" cx="171" cy="184" r="8" fill="url(#v172pkGoldHi)" stroke="#5A3708" stroke-opacity=".6" stroke-width="1.2"/>';
  s += '<circle cx="168.8" cy="181.8" r="2.2" fill="#FFFFFF" opacity=".8"/>';
  s += '</g>';
  /* 당기는 골드 핸들 (회전 다이얼 중심에서 위-오른쪽으로 뻗은 손잡이) */
  s += '<g id="pkLever" class="pk-vlever' + (busyNow ? ' is-pull' : '') + '">';
  s += '<line x1="171" y1="184" x2="187" y2="161" stroke="#6E480E" stroke-width="6.6" stroke-linecap="round"/>';
  s += '<line x1="171" y1="184" x2="187" y2="161" stroke="url(#v172pkGold)" stroke-width="4" stroke-linecap="round"/>';
  s += '<circle cx="188" cy="158.5" r="9.6" fill="url(#v172pkGoldRad)" stroke="#6E480E" stroke-width="1.2"/>';
  s += '<ellipse cx="185" cy="155" rx="3.1" ry="2" fill="#FFFFFF" opacity=".82" transform="rotate(-30 185 155)"/>';
  s += '</g>';
  /* 반짝임 스파클 */
  s += '<path class="pk-vspark" d="' + machStarPath(34, 34, 7) + '" fill="#FFE27A" opacity=".85"/>';
  s += '<path class="pk-vspark pk-vspark-b" d="' + machStarPath(192, 46, 6) + '" fill="#FFE27A" opacity=".8"/>';
  s += '<path class="pk-vspark pk-vspark-c" d="' + machStarPath(198, 108, 4.5) + '" fill="#BFE3FF" opacity=".8"/>';
  s += '<path class="pk-vspark pk-vspark-b" d="' + machStarPath(20, 98, 4) + '" fill="#BFE3FF" opacity=".7"/>';
  s += '</svg>';
  return s;
}
function machineHTML() {
  var busyNow = (uiBusy && uiMode === 'gacha');
  return '<div class="pk-machine' + (busyNow ? ' is-shake' : '') + '" id="pkMachine" aria-hidden="true">' + machineSVG(busyNow) + '</div>';
}
function revealIconHTML(res) {
  if (res.cssDie) return dieHTML(5, 'lg', true);
  if (res.icon) return imgTag(res.icon, 'pk-reward-ico');
  return imgTag(ASSET.coin, 'pk-reward-ico');
}
function revealHTML(res) {
  var meta = tierMeta(res.tier);
  return '<div class="pk-reveal is-tier-' + res.tier + '" data-tier="' + esc(res.tier) + '" data-reward="' + esc(res.reward || res.id || '') + '" style="--rg:' + tierGlowRgba(res.tier) + ';--rglow:' + tierGlow(res.tier) + '">' +
    '<span class="pk-tada" aria-hidden="true">짜잔!</span>' +
    '<span class="pk-reveal-ico" style="--rl:' + meta.light + '">' + revealIconHTML(res) + '</span>' +
    '<span class="pk-reveal-txt">' +
      '<span class="pk-reveal-tier" style="--rc:' + meta.ink + '"><i style="background:' + meta.color + '"></i>' + meta.ko + ' · ' + meta.pct + '%</span>' +
      '<p class="pk-reveal-label">' + esc(res.label) + '</p>' +
    '</span></div>';
}
function stageHTML() {
  if (uiBusy && uiMode === 'gacha') {
    var cc = gachaAnimColor || CAP_COLORS[0];
    var cls = 'pk-cap' + (gachaOpenState ? ' is-open' : (gachaPhase === 'out' ? ' pk-cap-roll' : ' pk-cap-wait'));
    return '<div class="pk-capsule-stage" id="pkStage">' +
      '<div class="' + cls + '" id="pkCap" style="--cc:' + cc[0] + ';--cc2:' + cc[1] + ';">' +
      '<span class="pk-cap-top"><i class="pk-cap-shine"></i></span><span class="pk-cap-bot"></span></div>' +
      '</div>';
  }
  if (lastReveal) return '<div class="pk-capsule-stage" id="pkStage">' + revealHTML(lastReveal) + '</div>';
  return '<div class="pk-capsule-stage" id="pkStage"><p class="pk-stage-hint">손잡이를 돌려 캡슐을 뽑아요!<br>유리 돔 안 캡슐 중 어떤 보상이 나올까요?</p></div>';
}
function gachaPanelHTML() {
  var tickets = walletGet('tickets'), coins = walletGet('coins');
  var canTicket = tickets >= GACHA_TICKET_COST && !uiBusy;
  var canCoin = coins >= GACHA_COIN_COST && !uiBusy;
  var s = '';
  s += '<div class="pk-wallet pk-wallet-gacha">' +
    '<span class="pk-wchip"><img src="' + esc(ASSET.ticket) + '" alt="" draggable="false"><span class="pk-wlbl">뽑기권</span><b>' + fmtCompact(tickets) + '</b></span>' +
    '<span class="pk-wchip"><img src="' + esc(ASSET.coin) + '" alt="" draggable="false"><span class="pk-wlbl">코인</span><b>' + fmtCompact(coins) + '</b></span>' +
    '<span class="pk-wchip">' + imgTag(ASSET.egg) + '<b>' + fmt(state.gacha.pulls) + '회</b></span>' +
    '</div>';
  s += '<section class="pk-machine-card" aria-label="오락실 캡슐 뽑기 머신">';
  s += '<span class="pk-mchip">캡슐 뽑기 머신</span>';
  s += '<button type="button" class="pk-skip" data-pk="skip"' + ((uiBusy && uiMode === 'gacha') ? '' : ' hidden') + '>건너뛰기</button>';
  s += machineHTML();
  s += stageHTML();
  /* 버튼 위계 — 티켓(골드 메인 CTA) 우선, 티켓이 없으면 코인 버튼이 메인으로 자동 승격 */
  var coinLead = !canTicket && canCoin;
  var flagHtml = '<em class="pk-pull-flag">추천</em>';
  s += '<button type="button" class="pk-pull-main' + (canTicket ? ' is-lead' : ' is-off') + '" data-pk="pull" data-pay="ticket" aria-label="티켓 1장으로 1회 뽑기' + (canTicket ? ' (추천)' : ' — 티켓 없음') + '">' + imgTag(ASSET.ticket) + '<span class="pk-pull-lbl"><b>1회 뽑기!</b><small>티켓 1장 · 보유 ' + fmt(tickets) + '</small></span>' + (canTicket ? flagHtml : '') + '</button>';
  s += '<button type="button" class="pk-pull-alt' + (coinLead ? ' is-lead' : (canCoin ? ' is-sub' : ' is-off')) + '" data-pk="pull" data-pay="coin" aria-label="코인 ' + GACHA_COIN_COST + '으로 1회 뽑기' + (coinLead ? ' (추천)' : '') + '">' + imgTag(ASSET.coin) + '<span class="pk-pull-lbl"><b>코인 ' + GACHA_COIN_COST + '으로 뽑기</b><small>보유 ' + fmt(coins) + '</small></span>' + (coinLead ? flagHtml : '') + '</button>';
  s += '</section>';
  /* 정직 확률표 */
  s += '<section class="pk-card" aria-label="정직 확률표"><div class="pk-sec-title"><b>정직 확률표</b><span>뽑을 때마다 같은 확률</span></div>';
  for (var i = 0; i < GACHA_RATES.length; i++) {
    var r = GACHA_RATES[i];
    s += '<div class="pk-rate"><i style="background:' + r.color + '"></i><b>' + r.ko + '</b><em>' + r.pct + '%</em><small>' + esc(r.short) + '</small></div>';
  }
  s += '</section>';
  /* 최근 뽑기 */
  s += '<section class="pk-card" aria-label="최근 뽑기"><div class="pk-sec-title"><b>최근 뽑기</b><span>' + (state.gacha.best ? ('최고 등급 ' + tierMeta(state.gacha.best).ko) : '아직 없어요') + '</span></div>';
  if (!state.gacha.history.length) {
    s += '<p class="pk-empty">아직 뽑은 캡슐이 없어요!<br>티켓 1장 또는 코인 ' + GACHA_COIN_COST + '으로 첫 캡슐을 열어 보세요.</p>';
  } else {
    s += '<div class="pk-recent-list">';
    for (var j = 0; j < state.gacha.history.length; j++) {
      var h = state.gacha.history[j], hm = tierMeta(h.tier);
      s += '<div class="pk-hrow"><i style="background:' + hm.color + '"></i><b style="color:' + hm.ink + '">' + hm.ko + '</b><span>' + esc(h.label) + '</span></div>';
    }
    s += '</div>';
  }
  s += '</section>';
  return s;
}

/* ================================================================ 9) 렌더 · 탭 · 열기/닫기 */
function isOpen() {
  try { return !!(doc && doc.getElementById('cplArcadePark')); } catch (e) { return false; }
}
function setSubText() {
  try {
    var sub = doc.getElementById('pkSub');
    if (sub) sub.textContent = uiTab === 'gacha' ? '캡슐 머신에서 보상을 뽑아요 — 확률 정직 공개!' : '주사위를 굴려 12칸 순환 코스를 달려요!';
  } catch (e) {}
}
function updateTabs() {
  try {
    var bd = doc.getElementById('pkTabDice'), bg = doc.getElementById('pkTabGacha');
    var pd = doc.getElementById('pkPanelDice'), pg = doc.getElementById('pkPanelGacha');
    var on = 'pk-tab is-on', off = 'pk-tab';
    if (bd) { bd.className = uiTab === 'dice' ? on : off; bd.setAttribute('aria-selected', uiTab === 'dice' ? 'true' : 'false'); }
    if (bg) { bg.className = uiTab === 'gacha' ? on : off; bg.setAttribute('aria-selected', uiTab === 'gacha' ? 'true' : 'false'); }
    if (pd) pd.className = 'pk-panel' + (uiTab === 'dice' ? ' is-on' : '');
    if (pg) pg.className = 'pk-panel' + (uiTab === 'gacha' ? ' is-on' : '');
    setSubText();
  } catch (e) {}
}
function renderDice() {
  if (!isOpen()) return false;
  try {
    var p = doc.getElementById('pkPanelDice');
    if (!p) return false;
    p.innerHTML = dicePanelHTML();
    if (shownResult) {
      var rEl = doc.getElementById('pkResult');
      if (rEl) {
        rEl.className = 'pk-result' + resultToneClass(shownResult);
        rEl.innerHTML = resultHTML(shownResult);
        rEl.hidden = false;
      }
    }
    return true;
  } catch (e) { return false; }
}
function renderGacha() {
  if (!isOpen()) return false;
  try {
    var p = doc.getElementById('pkPanelGacha');
    if (!p) return false;
    p.innerHTML = gachaPanelHTML();
    return true;
  } catch (e) { return false; }
}
function renderAll() { updateTabs(); renderDice(); renderGacha(); }
function hideResultEl() {
  try { var rEl = doc.getElementById('pkResult'); if (rEl) { rEl.hidden = true; rEl.innerHTML = ''; } } catch (e) {}
}
function setTab(tab) {
  if (tab !== 'dice' && tab !== 'gacha') return false;
  if (uiBusy) return false;
  uiTab = tab;
  renderAll();
  return true;
}

/* ---- 열기/닫기 ---- */
function onOverlayClick(e) { handleClick(e); }
function onKeyDown(e) { try { if (e && (e.key === 'Escape' || e.keyCode === 27)) close(); } catch (err) {} }
function open(tab, t) {
  if (!doc || !doc.body) return false;
  try {
    ensureDay(t);
    hookArcadeEnd();
    injectStyle();
    var existing = doc.getElementById('cplArcadePark');
    if (existing) {
      overlay = existing;
      if (!uiBusy && (tab === 'dice' || tab === 'gacha')) uiTab = tab;
      renderAll();
      return true;
    }
    if (tab === 'gacha') uiTab = 'gacha'; else if (tab === 'dice') uiTab = 'dice';
    var ov = doc.createElement('div');
    ov.id = 'cplArcadePark';
    ov.className = 'pk-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', '오락실 파크');
    ov.innerHTML =
      '<div class="pk-sheet" role="document">' +
        '<div class="pk-head">' +
          '<div class="pk-titlewrap"><h2 class="pk-title">오락실 파크</h2><p class="pk-sub" id="pkSub">주사위를 굴려 12칸 순환 코스를 달려요!</p></div>' +
          '<button type="button" class="pk-x" id="pkClose" data-pk="close" aria-label="닫기">×</button>' +
        '</div>' +
        '<div class="pk-tabs" role="tablist">' +
          '<button type="button" class="pk-tab is-on" role="tab" id="pkTabDice" data-pk="tab" data-tab="dice" aria-selected="true">' + imgTag(ASSET.arcade) + '<span>주사위 보드</span></button>' +
          '<button type="button" class="pk-tab" role="tab" id="pkTabGacha" data-pk="tab" data-tab="gacha" aria-selected="false">' + imgTag(ASSET.egg) + '<span>캡슐 뽑기</span></button>' +
        '</div>' +
        '<div class="pk-body" id="pkBody">' +
          '<div class="pk-panel" id="pkPanelDice" role="tabpanel"></div>' +
          '<div class="pk-panel" id="pkPanelGacha" role="tabpanel"></div>' +
        '</div>' +
      '</div>';
    doc.body.appendChild(ov);
    overlay = ov;
    ov.addEventListener('click', onOverlayClick);
    if (doc.addEventListener) doc.addEventListener('keydown', onKeyDown);
    renderAll();
    return true;
  } catch (e) {
    try { close(); } catch (er) {}
    return false;
  }
}
function close() {
  try { if (uiMode === 'gacha' && gachaAnimRes && !lastReveal) lastReveal = gachaAnimRes; } catch (e) {}
  clearTimers();
  uiBusy = false; animLock = false; uiMode = null; goldenOpen = false; shownResult = null; gachaPhase = null;
  try { if (doc && doc.removeEventListener) doc.removeEventListener('keydown', onKeyDown); } catch (e) {}
  try {
    var el = overlay;
    if (!el || !el.parentNode) el = doc && doc.getElementById('cplArcadePark');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  } catch (e) {}
  overlay = null;
  return true;
}
function refresh() { if (!isOpen()) return false; return (renderDice() && renderGacha()); }

/* ================================================================ 10) 이벤트 핸들러 */
function upTo(node, test) {
  var n = node, guard = 0;
  while (n && n !== doc && guard++ < 40) {
    if (n.nodeType === 1 && test(n)) return n;
    n = n.parentNode;
  }
  return null;
}
function handleClick(e) {
  try {
    var t = e && e.target;
    if (!t) return;
    if (t === overlay || (t.id === 'cplArcadePark')) { close(); return; }
    var a = upTo(t, function (n) { return n.hasAttribute && n.hasAttribute('data-pk'); });
    if (!a) return;
    var act = a.getAttribute('data-pk');
    if (act === 'close') { close(); return; }
    if (act === 'tab') { setTab(a.getAttribute('data-tab')); return; }
    if (act === 'roll') { onRollClick(); return; }
    if (act === 'golden') { onGoldenClick(); return; }
    if (act === 'gold-pick') { onGoldPick(+a.getAttribute('data-val')); return; }
    if (act === 'buy-dice') { onBuyDiceClick(); return; }
    if (act === 'result-ok') { shownResult = null; renderDice(); return; }
    if (act === 'pull') { onPullClick(a.getAttribute('data-pay')); return; }
    if (act === 'skip') { skipGachaAnim(); return; }
  } catch (err) {}
}
function failToast(res) {
  var r = res && res.reason;
  if (r === 'no-dice') return '주사위가 없어요! 미니게임 1판을 클리어하거나 코인으로 충전해요.';
  if (r === 'no-golden') return '황금 주사위가 없어요! 보드 8번 칸이나 찬스에서 얻어요.';
  if (r === 'coins') return '코인이 부족해요!';
  if (r === 'tickets') return '뽑기 티켓이 부족해요! 보드 7번 칸(황금 뽑기 티켓)에서 모아요.';
  if (r === 'daily-cap') return '오늘 한도를 다 채웠어요! 내일 자정에 다시 열려요.';
  if (r === 'dice-full') return '주사위가 가득 찼어요! (최대 ' + DICE_STOCK_CAP + '개)';
  if (r === 'busy') return '';
  return '지금은 할 수 없어요!';
}
function handleFail(res) {
  if (!res || res.reason === 'busy') return;
  sfx('err'); haptic('dodge');
  toast(failToast(res), 'warn');
}

/* ---- 주사위 굴리기 (코어 → 애니메이션 → 결과 팝) ---- */
function onRollClick() {
  if (uiBusy) return;
  if (state.dice <= 0) { handleFail({ reason: 'no-dice' }); return; }
  shownResult = null; goldenOpen = false;
  hideResultEl();
  var res = rollDice();
  if (!res.ok) { handleFail(res); renderDice(); return; }
  lastDieFace = res.value;
  startDiceAnim(res);
}
function onGoldenClick() {
  if (uiBusy) return;
  if (state.goldenDice <= 0) { handleFail({ reason: 'no-golden' }); return; }
  goldenOpen = !goldenOpen;
  sfx('select');
  renderDice();
}
function onGoldPick(val) {
  if (uiBusy) return;
  if (!(val >= 1 && val <= 6)) return;
  shownResult = null; goldenOpen = false;
  hideResultEl();
  var res = rollGolden(val);
  if (!res.ok) { handleFail(res); renderDice(); return; }
  lastDieFace = val;
  startDiceAnim(res);
}
function onBuyDiceClick() {
  if (uiBusy) return;
  var res = buyDice();
  if (!res.ok) { handleFail(res); return; }
  sfx('coin'); haptic('loot'); toast('주사위 +1 충전 완료!', 'good');
  renderDice(); renderGacha();
}

/* ---- 주사위 애니메이션 ---- */
function announceResult(res) {
  var ld = res.landing;
  try {
    if (ld.tone === 'bad') { haptic('dodge'); sfx('err'); popText(ld.popText || '함정!', ld.popSub, 'boom'); }
    else if (ld.tone === 'blocked') { haptic('tap'); sfx('select'); popText('방패!', ld.popSub || '함정 방어', 'dodge'); }
    else if (ld.tile.kind === 'jackpot') { haptic('victory'); sfx('casinoWin', 3); popText(ld.popText || '잭팟!!', ld.popSub, 'crit'); }
    else if (ld.tile.kind === 'chance') { haptic('loot'); sfx('chime'); popText(ld.popText || '찬스!', ld.popSub, 'combo'); }
    else { haptic('loot'); sfx('coin'); popText(ld.popText || '획득!', ld.popSub, ld.popKind || 'crit'); }
  } catch (e) {}
}
function finishDiceAnim(res) {
  clearTimers();
  uiBusy = false; animLock = false; uiMode = null;
  shownResult = res;
  renderDice();
  renderGacha();
  announceResult(res);
}
function spawnSparksAt(vx, vy, n, palette) {
  try {
    if (!doc) return;
    var board = doc.getElementById('pkBoard'); if (!board) return;
    var layer = doc.createElement('span');
    layer.className = 'pk-sparks';
    layer.style.left = pctPx(vx, VB_W) + '%';
    layer.style.top = pctPx(vy, VB_H) + '%';
    var pal = palette || ['#FFE066', '#FFFFFF', '#7FE3C4', '#FFB703'];
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i / n) + (Math.random() * 0.5);
      var dist = 17 + Math.random() * 15;
      var sp = doc.createElement('i');
      sp.className = 'pk-spark';
      sp.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      sp.style.setProperty('--dy', (Math.sin(ang) * dist - 6).toFixed(1) + 'px');
      sp.style.setProperty('--sr', Math.round(120 + Math.random() * 240) + 'deg');
      sp.style.setProperty('--sc', pal[i % pal.length]);
      layer.appendChild(sp);
    }
    board.appendChild(layer);
    addTimer(function () { try { if (layer.parentNode) layer.parentNode.removeChild(layer); } catch (e) {} }, 620);
  } catch (e) {}
}
function boardPopAt(vx, vy, text) {
  try {
    if (!doc || !text) return;
    var board = doc.getElementById('pkBoard'); if (!board) return;
    var pop = doc.createElement('span');
    pop.className = 'pk-hop-pop';
    pop.textContent = String(text);
    pop.style.left = pctPx(vx, VB_W) + '%';
    pop.style.top = (pctPx(vy, VB_H) - 4) + '%';
    board.appendChild(pop);
    addTimer(function () { try { if (pop.parentNode) pop.parentNode.removeChild(pop); } catch (e) {} }, 780);
  } catch (e) {}
}
/* v170: 보드 상단 단계 배지 — 굴리기 → N칸 이동 → 짜잔! 맥락 안내 */
function setBoardStep(text, tone) {
  try {
    var el = doc.getElementById('pkStep'); if (!el) return;
    if (!text) { el.hidden = true; el.textContent = ''; el.className = 'pk-board-step'; return; }
    el.hidden = false;
    el.textContent = String(text);
    el.className = 'pk-board-step' + (tone ? ' is-' + tone : '');
  } catch (e) {}
}
/* 진짜 3D 정육면체 주사위 던지기 — 포물선 상승 → 3축 회전 → 2회 바운스 → 결과 눈 안착 + 착지 스파크 + 보드 미세 셰이크 */
function startDiceAnim(res) {
  if (!canAnimate()) { finishDiceAnim(res); return; }
  clearTimers();
  uiBusy = true; animLock = true; uiMode = 'dice';
  lastDieGold = !!res.golden;
  renderDice();
  setBoardStep('주사위를 굴려요…', 'roll');
  sfx('roll'); haptic('tap');
  var cube = null, d3 = null, shadow = null, board = null;
  try {
    cube = doc.getElementById('pkCube');
    d3 = doc.getElementById('pkDie3d');
    shadow = doc.getElementById('pkDieShadow');
    board = doc.getElementById('pkBoard');
  } catch (e) {}
  if (!cube || !d3 || !root.requestAnimationFrame) { addTimer(function () { hopStart(res); }, 120); return; }
  var fin = CUBE_FINAL[res.value] || CUBE_FINAL[1];
  var turnX = 1 + Math.floor(Math.random() * 2), turnY = 1 + Math.floor(Math.random() * 2);
  var rxF = fin[0] + CUBE_TILT[0] + 360 * turnX, ryF = fin[1] + CUBE_TILT[1] + 360 * turnY;
  var rx = rxF - 360 * (turnX + 1), ry = ryF - 360 * (turnY + 1);
  var rz0 = (Math.random() < 0.5 ? -1 : 1) * (360 + Math.floor(Math.random() * 2) * 360);
  var FLY = 520, B1 = 150, B2 = 110, SET = 70;
  var H = 78, H1 = 24, H2 = 9;
  var t0 = null, bounced = 0, finished = false;
  var raf = root.requestAnimationFrame;
  var palette = res.golden ? ['#FFE066', '#FFF6C9', '#FFB703', '#FFFFFF'] : ['#FFE066', '#FFFFFF', '#7FE3C4', '#FFB703'];
  function ease(p) { return 1 - Math.pow(1 - p, 3); }
  function sparks(n) {
    try {
      var layer = doc.getElementById('pkSparks'); if (!layer) return;
      layer.innerHTML = '';
      for (var i = 0; i < n; i++) {
        var ang = Math.PI + (Math.PI * i / Math.max(1, n - 1));
        var dist = 20 + Math.random() * 14;
        var sp = doc.createElement('i');
        sp.className = 'pk-spark';
        sp.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
        sp.style.setProperty('--dy', (Math.sin(ang) * dist * 0.7).toFixed(1) + 'px');
        sp.style.setProperty('--sr', Math.round(120 + Math.random() * 240) + 'deg');
        sp.style.setProperty('--sc', palette[i % palette.length]);
        layer.appendChild(sp);
      }
      addTimer(function () { try { layer.innerHTML = ''; } catch (e) {} }, 600);
    } catch (e) {}
  }
  function bump() {
    try { if (board) { board.classList.remove('is-shake'); void board.offsetWidth; board.classList.add('is-shake'); } } catch (e) {}
  }
  function done() {
    if (finished) return;
    finished = true;
    try {
      cube.style.transform = 'rotateX(' + (fin[0] + CUBE_TILT[0]) + 'deg) rotateY(' + (fin[1] + CUBE_TILT[1]) + 'deg)';
      d3.style.transform = 'translate(0px,0px) scale(1,1)';
      if (shadow) { shadow.style.transform = 'scale(1)'; shadow.style.opacity = '1'; }
    } catch (e) {}
    addTimer(function () { hopStart(res); }, 80);
  }
  function frame(ts) {
    if (finished) return;
    if (!t0) t0 = ts;
    var el = ts - t0, p, y, sc = 1;
    if (el < FLY) {
      p = el / FLY;
      y = -H * 4 * p * (1 - p);
      sc = 0.62 + 0.38 * Math.min(1, p * 2.4);
      var e = ease(p);
      cube.style.transform = 'rotateZ(' + (rz0 * (1 - e)).toFixed(1) + 'deg) rotateX(' + (rx + (rxF - rx) * e).toFixed(1) + 'deg) rotateY(' + (ry + (ryF - ry) * e).toFixed(1) + 'deg)';
      d3.style.transform = 'translate(0px,' + y.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
      if (shadow) {
        var k = Math.min(1, -y / H);
        shadow.style.transform = 'scale(' + (1 - 0.42 * k).toFixed(3) + ',1)';
        shadow.style.opacity = (1 - 0.5 * k).toFixed(2);
      }
    } else if (el < FLY + B1) {
      if (bounced === 0) { bounced = 1; bump(); sparks(6); sfx('step'); haptic('tap'); }
      p = (el - FLY) / B1;
      y = -H1 * 4 * p * (1 - p);
      cube.style.transform = 'rotateX(' + rxF + 'deg) rotateY(' + ryF + 'deg) rotateZ(' + (10 * (1 - p) * Math.sin(p * Math.PI)).toFixed(1) + 'deg)';
      d3.style.transform = 'translate(0px,' + y.toFixed(1) + 'px) scale(1)';
    } else if (el < FLY + B1 + B2) {
      if (bounced === 1) { bounced = 2; bump(); sparks(4); }
      p = (el - FLY - B1) / B2;
      y = -H2 * 4 * p * (1 - p);
      cube.style.transform = 'rotateX(' + rxF + 'deg) rotateY(' + ryF + 'deg) rotateZ(' + (5 * (1 - p) * Math.sin(p * Math.PI)).toFixed(1) + 'deg)';
      d3.style.transform = 'translate(0px,' + y.toFixed(1) + 'px) scale(1)';
    } else if (el < FLY + B1 + B2 + SET) {
      p = (el - FLY - B1 - B2) / SET;
      var sq = 1 - 0.12 * Math.sin(p * Math.PI);
      cube.style.transform = 'rotateX(' + rxF + 'deg) rotateY(' + ryF + 'deg) rotateZ(0deg)';
      d3.style.transform = 'translate(0px,0px) scale(' + (2 - sq).toFixed(3) + ',' + sq.toFixed(3) + ')';
    } else { done(); return; }
    rafId = raf(frame);
  }
  rafId = raf(frame);
}
function hopQueue(res) {
  var q = [];
  for (var i = 0; i < res.path.length; i++) q.push(res.path[i]);
  if (res.landing && res.landing.movedBack > 0) {
    var b = res.dest;
    for (var k = 1; k <= res.landing.movedBack; k++) q.push(((b - k) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE);
  }
  return q;
}
function hopStart(res) {
  var board = null, token = null;
  try { board = doc.getElementById('pkBoard'); token = doc.getElementById('pkToken'); } catch (e) {}
  if (!board || !token || !root.requestAnimationFrame) { finishDiceAnim(res); return; }
  try { token.classList.remove('is-idle'); token.style.animation = 'none'; } catch (e) {}
  var q = hopQueue(res);
  var idx = 0;
  var prev = res.from;
  var DUR = 165;
  setBoardStep('주사위 ' + res.value + '! ' + q.length + '칸 이동', 'roll');
  var raf = root.requestAnimationFrame;
  function markCur(nodeIdx) {
    try {
      var all = board.querySelectorAll('.pk-node');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('is-cur');
      var n = board.querySelector('[data-node="' + nodeIdx + '"]');
      if (n) n.classList.add('is-cur');
    } catch (e) {}
  }
  function hopTo(toIdx, done) {
    var a = NODE_POS[prev], b = NODE_POS[toIdx];
    var start = 0;
    function frame(ts) {
      if (!start) start = ts;
      var t = Math.min(1, (ts - start) / DUR);
      var x = a.x + (b.x - a.x) * t;
      var y = a.y + (b.y - a.y) * t;
      var arc = Math.sin(Math.PI * t) * 15;
      var sc = 1 + Math.sin(Math.PI * t) * 0.10;
      try {
        token.style.left = pctPx(x, VB_W) + '%';
        token.style.top = pctPx(y, VB_H) + '%';
        token.style.marginTop = (-arc).toFixed(1) + 'px';
        token.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
      } catch (e) {}
      if (t < 1) { rafId = raf(frame); }
      else {
        try { token.style.marginTop = '0px'; token.style.transform = 'translate(-50%,-50%)'; } catch (e) {}
        prev = toIdx;
        done();
      }
    }
    rafId = raf(frame);
  }
  function next() {
    if (idx >= q.length) {
      try {
        var last = board.querySelector('[data-node="' + state.pos + '"]');
        if (last) { last.classList.remove('is-land'); void last.offsetWidth; last.classList.add('is-land'); }
      } catch (e) {}
      try { token.classList.add('is-idle'); } catch (e) {}
      /* 도착 팝(+코인 등) + 스파크 — v170: 착지 칸 빛 반짝 + "짜잔!" 단계 배지 + 반짝 효과음 */
      try {
        var ld = res.landing || {};
        var goodTone = ld.tone !== 'bad' && ld.tone !== 'blocked';
        var pop = ld.popText || (ld.lines && ld.lines[0]) || (ld.tile && ld.tile.name) || '';
        setBoardStep(goodTone ? ('짜잔! ' + (ld.tileNo || (state.pos + 1)) + '번 칸') : (ld.tone === 'blocked' ? '방패로 막았어요!' : '앗! 함정!'), goodTone ? 'tada' : 'bad');
        boardPopAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, pop);
        spawnSparksAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, 8);
        if (goodTone) {
          spawnSparksAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, 6, ['#FFE27A', '#FFF6C9', '#FFC94D']);
          sfx('chime');
        }
      } catch (e) {}
      addTimer(function () { finishDiceAnim(res); }, 420);
      return;
    }
    var to = q[idx++];
    hopTo(to, function () {
      markCur(to);
      setBoardStep((idx) + ' / ' + q.length + '칸 · ' + (to + 1) + '번 칸!', 'roll');
      sfx('step'); haptic('tap');
      addTimer(next, 55);
    });
  }
  hopNextFrame();
  function hopNextFrame() { next(); }
}

/* ---- 캡슐 뽑기 (코어 → 애니메이션 → 빵! 공개) ---- */
function capColorsFor(tier) {
  var fixed = CAP_BY_TIER[tier];
  if (fixed) return fixed;
  return CAP_COLORS[Math.floor(rand() * CAP_COLORS.length) % CAP_COLORS.length];
}
function onPullClick(pay) {
  if (uiBusy) return;
  var res = pullGacha(pay === 'coin' ? 'coin' : 'ticket');
  if (!res.ok) { handleFail(res); renderGacha(); return; }
  startGachaAnim(res);
}
function announceGacha(res) {
  gachaAnnounced = true;
  try {
    sfx('chime');
    if (res.tier === 'legend') { haptic('victory'); sfx('casinoWin', 3); popText('전설!', shortLabel(res), 'crit'); }
    else if (res.tier === 'epic') { haptic('victory'); sfx('fever'); popText('영웅!', shortLabel(res), 'levelup'); }
    else if (res.tier === 'rare') { haptic('loot'); sfx('chime'); }
    else { haptic('loot'); sfx('pop'); }
  } catch (e) {}
}
function finishGachaAnim(res) {
  clearTimers();
  uiBusy = false; animLock = false; uiMode = null; gachaPhase = null;
  lastReveal = res;
  renderGacha();
  renderDice();
}
/* 캡슐 3단계 개봉 — ① 레버 회전·돔 캡슐 뒤섞임 → ② 등급색 캡슐이 슈트로 굴러 나와 확대 → ③ 반갈라짐 + 빛기둥·파편 폭죽 + 보상 팝 */
function startGachaAnim(res) {
  if (!canAnimate()) {
    lastReveal = res; uiBusy = false; animLock = false; uiMode = null; gachaPhase = null;
    renderGacha(); renderDice();
    announceGacha(res);
    return;
  }
  clearTimers();
  uiBusy = true; animLock = true; uiMode = 'gacha';
  gachaOpenState = false; gachaPhase = 'shuffle'; gachaAnnounced = false;
  gachaAnimRes = res;
  gachaAnimColor = capColorsFor(res.tier);
  lastReveal = null;
  renderGacha();
  sfx('casinoSpin'); haptic('tap');
  addTimer(function () {
    if (!uiBusy || uiMode !== 'gacha') return;
    gachaPhase = 'out';
    try {
      var cap = doc.getElementById('pkCap');
      if (cap) { cap.classList.remove('pk-cap-wait'); cap.classList.add('pk-cap-roll'); }
      var dome = doc.getElementById('pkDome'); if (dome) dome.classList.remove('is-shuffle');
      var mach = doc.getElementById('pkMachine'); if (mach) mach.classList.remove('is-shake');
    } catch (e) {}
    sfx('pop');
  }, 640);
  addTimer(function () {
    if (!uiBusy || uiMode !== 'gacha') return;
    gachaPhase = 'open'; gachaOpenState = true;
    try {
      var cap2 = doc.getElementById('pkCap'); if (cap2) cap2.classList.add('is-open');
      var stage = doc.getElementById('pkStage');
      if (stage) {
        var cc = gachaAnimColor || CAP_COLORS[0];
        var fxc = tierGlow(res.tier);
        /* v172 (44605): 등급별 빛 폭발 컬러 — 스테이지 is-fx-<tier> 클래스가 pk-flash 색을 결정 (일반 실버 · 희귀 블루 · 영웅 퍼플 · 전설 골드 무지개) */
        stage.className = 'pk-capsule-stage is-fx-' + res.tier;
        var fx = '<i class="pk-flash"></i><i class="pk-beam" style="--bc:' + fxc + ';"></i>';
        for (var i = 0; i < 10; i++) {
          var ang = (Math.PI * 2 * i / 10) + 0.2;
          var dist = 30 + (i % 3) * 10;
          fx += '<i class="pk-shard" style="--dx:' + (Math.cos(ang) * dist).toFixed(1) + 'px;--dy:' + (Math.sin(ang) * dist - 8).toFixed(1) + 'px;--sr:' + (120 + i * 40) + 'deg;--sc:' + (i % 2 ? fxc : '#FFFFFF') + ';animation-delay:' + (i * 0.012).toFixed(3) + 's;"></i>';
        }
        stage.insertAdjacentHTML('beforeend', fx + revealHTML(res));
      }
    } catch (e) {}
    try {
      sfx('chime');
      if (res.tier === 'legend') { haptic('victory'); sfx('casinoWin', 3); popText('전설!', shortLabel(res), 'crit'); }
      else if (res.tier === 'epic') { haptic('victory'); sfx('fever'); popText('영웅!', shortLabel(res), 'levelup'); }
      else if (res.tier === 'rare') { haptic('loot'); sfx('chime'); }
      else { haptic('loot'); sfx('pop'); }
    } catch (e) {}
    gachaAnnounced = true;
  }, 1210);
  addTimer(function () { if (uiBusy && uiMode === 'gacha') finishGachaAnim(res); }, 1850);
}
function skipGachaAnim() {
  if (!uiBusy || uiMode !== 'gacha' || !gachaAnimRes) return false;
  var res = gachaAnimRes;
  clearTimers();
  if (!gachaAnnounced) announceGacha(res);
  finishGachaAnim(res);
  return true;
}

/* ================================================================ 10-B) 미니게임 클리어 자동 훅 (W.onArcadeEnd 안전 래핑) */
var arcadeEndHooked = false;
function hookArcadeEnd() {
  if (arcadeEndHooked) return false;
  try {
    var C = root.CPL;
    if (!C || !C.W || typeof C.W.onArcadeEnd !== 'function') return false;
    var prev = C.W.onArcadeEnd;
    C.W.onArcadeEnd = function (game, res) {
      try { if (res && res.win) onMinigameClear(); } catch (e) {}
      return prev.apply(this, arguments);
    };
    arcadeEndHooked = true;
    return true;
  } catch (e) { return false; }
}
function tryHookArcadeEndLazy() {
  if (hookArcadeEnd()) return;
  try {
    if (doc && doc.addEventListener) doc.addEventListener('DOMContentLoaded', function () { try { hookArcadeEnd(); } catch (e) {} });
    if (root.addEventListener) {
      root.addEventListener('load', function () { try { hookArcadeEnd(); } catch (e) {} });
      root.addEventListener('cpl:ready', function () { try { hookArcadeEnd(); } catch (e) {} });
    }
  } catch (e) {}
}
tryHookArcadeEndLazy();

/* ================================================================ 11) 공개 API (window.CPL_PARK) */
function snapshot() {
  ensureDay();
  return {
    version: VERSION, schema: SCHEMA, day: state.day,
    dice: state.dice, pos: state.pos, tileNo: state.pos + 1, laps: state.laps, rolls: state.rolls,
    goldenDice: state.goldenDice, shields: state.shields, doubleCards: state.doubleCards,
    bonusToday: state.bonusToday, bonusCap: MINIGAME_DICE_DAILY_CAP,
    boughtToday: state.boughtToday, buyCap: DICE_BUY_DAILY_CAP,
    trapsHit: state.trapsHit, trapsBlocked: state.trapsBlocked, pulls: state.pulls,
    best: state.gacha.best, history: state.gacha.history.slice(), log: state.log.slice(),
    wallet: walletSnapshot(),
    open: isOpen(), tab: uiTab, busy: uiBusy
  };
}
function resetAll(t) {
  try { close(); } catch (e) {}
  try { if (root.localStorage) root.localStorage.removeItem(STORE_KEY); } catch (e) {}
  memStore = null;
  state = defaultState(t == null ? clock() : toMs(t));
  save();
  return snapshot();
}

var api = {
  __installed: true,
  VERSION: VERSION,
  SCHEMA: SCHEMA,
  STORE_KEY: STORE_KEY,
  BOARD_SIZE: BOARD_SIZE,
  TILES: TILES,
  NODE_POS: NODE_POS,
  CHANCE_TABLE: CHANCE_TABLE,
  GACHA_RATES: GACHA_RATES,
  GACHA_POOLS: GACHA_POOLS,
  GACHA_ICONS: GACHA_ICON,     /* v172 (44605): 보상 id → 실제 획득 아이콘 1:1 */
  tierGlow: tierGlow,          /* v172 (44605): 등급별 빛 폭발 컬러 */
  ITEMS: { goldenDice: '황금 주사위', shields: '함정 방패', doubleCards: '2배 카드' },
  BALANCE: {
    DAILY_DICE: DAILY_DICE, DICE_STOCK_CAP: DICE_STOCK_CAP,
    MINIGAME_DICE_PER_CLEAR: MINIGAME_DICE_PER_CLEAR, MINIGAME_DICE_DAILY_CAP: MINIGAME_DICE_DAILY_CAP,
    DICE_BUY_COST: DICE_BUY_COST, DICE_BUY_DAILY_CAP: DICE_BUY_DAILY_CAP,
    ITEM_CAP: ITEM_CAP, LAP_BONUS_COINS: LAP_BONUS_COINS,
    GACHA_TICKET_COST: GACHA_TICKET_COST, GACHA_COIN_COST: GACHA_COIN_COST
  },

  /* UI */
  open: open, close: close, isOpen: isOpen, setTab: setTab, refresh: refresh, activeTab: function () { return uiTab; },

  /* 주사위 보드 */
  rollDice: rollDice, rollGolden: rollGolden, buyDice: buyDice, onMinigameClear: onMinigameClear,

  /* 캡슐 뽑기 */
  pullGacha: pullGacha, skipGachaAnim: skipGachaAnim,

  /* 상태 · 지갑 */
  snapshot: snapshot, state: snapshot, wallet: walletSnapshot,
  tileAt: function (idx) { return TILES[((Math.floor(+idx) || 0) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE]; },
  dateKey: dateKey,

  /* 초기화 */
  reset: resetAll,

  /* 테스트 · 복구 훅 */
  _now: clock,
  _setClock: function (fn) { clockFn = (typeof fn === 'function') ? fn : null; return true; },
  _setRng: function (fn) { rngFn = (typeof fn === 'function') ? fn : null; return true; },
  _reset: resetAll,
  _restore: function () { return restore(); },
  _restoreInfo: function () { return { fresh: restoreInfo.fresh, recovered: restoreInfo.recovered }; },
  _inspect: function () { return state; },
  _lastRoll: function () { return lastRoll; }
};

root.CPL_PARK = api;

/* 자동 일일 체크 (가벼운 훅) + 미니게임 클리어 훅 + 가시성 복귀 시 날짜 갱신 */
try { ensureDay(clock()); } catch (e) {}
try { hookArcadeEnd(); } catch (e) {}
try {
  if (doc && doc.addEventListener) {
    doc.addEventListener('visibilitychange', function () { try { if (!doc.hidden) ensureDay(clock()); } catch (e) {} });
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
