/* 🎪 큐브 펫 랜드 (CUBE PET LAND) v11.4 — 오락실 파크 (window.CPL_PARK)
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
     <script src="js/petland-arcade-park.js?v=123"></script>

   【호출 예시】
     오락실 파크 열기      → CPL_PARK.open('dice')  ·  CPL_PARK.open('gacha')  ·  CPL_PARK.close()
     미니게임 1판 클리어   → W.onArcadeEnd 자동 래핑으로 자동 지급(승리 res.win) · 직접 호출도 가능: CPL_PARK.onMinigameClear()
   --------------------------------------------------------------------------------------- */
(function (root) {
'use strict';
if (!root) return;
if (root.CPL_PARK && root.CPL_PARK.__installed) return; /* 중복 로드 멱등 */

var VERSION = '114';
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
  coin:        'assets/minigames/v100-extra/item-coin-bag.png',
  snack:       'assets/artpack/suika/snack.webp',
  potion:      'assets/minigames/v100-extra/item-hp-potion.png',
  arrowLeft:   'assets/artpack/mechanics/arrow_left.webp',
  arcade:      'assets/ui/unified/u-arcade-cabinet.webp',
  clover:      'assets/artpack/extras/clover.webp',
  reverse:     'assets/artpack/boosters-b/reverse.webp',
  ticket:      'assets/artpack/boosters-a/star_ticket.webp',
  chance:      'assets/artpack/boosters-a/wild_cube.webp',
  bomb:        'assets/artpack/mechanics/bomb_skull.webp',
  shield:      'assets/artpack/boosters-a/shield_bubble.webp',
  crown:       'assets/artpack/extras/crown.webp',
  candy:       'assets/artpack/mechanics/candy.webp',
  evoGold:     'assets/minigames/v100-extra/item-gold-evo-candy.png',
  double:      'assets/artpack/boosters-a/double_point.webp',
  egg:         'assets/minigames/v100-extra/item-pet-egg.png',
  arcadeTicket:'assets/minigames/v100-extra/item-arcade-ticket.png',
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
  { no: 8,  id: 'goldDice',  kind: 'item',    name: '황금 주사위',    sub: '원하는 1~6 눈 지정!',          icon: '', cssDie: true,   grant: { goldenDice: 1 } },
  { no: 9,  id: 'chance',    kind: 'chance',  name: '찬스!',          sub: '무슨 보상이 나올까?',          icon: ASSET.chance },
  { no: 10, id: 'trapCoin',  kind: 'trap',    name: '코인 떨구기!',    sub: '동전 줍기 / 떨구기 · 방패로 방어', icon: ASSET.bomb,   trap: { coins: 40, lucky: 25 } },
  { no: 11, id: 'shield',    kind: 'item',    name: '함정 방패',      sub: '함정 1회 자동 방어',           icon: ASSET.shield,   grant: { shields: 1 } },
  { no: 12, id: 'jackpot',   kind: 'jackpot', name: '대박 잭팟!',     sub: '코인 +500 · 티켓 +1 · 사탕 +2', icon: ASSET.crown,   grant: { coins: 500, tickets: 1, treats: 2 } }
];

/* ---- 12개 노드 좌표 (viewBox 340 × 392) — 4×4 고리 모양 순환 ---- */
var NODE_POS = [
  { x: 44,  y: 316 }, { x: 128, y: 316 }, { x: 212, y: 316 }, { x: 296, y: 316 },
  { x: 296, y: 236 }, { x: 296, y: 156 }, { x: 296, y: 76  }, { x: 212, y: 76  },
  { x: 128, y: 76  }, { x: 44,  y: 76  }, { x: 44,  y: 156 }, { x: 44,  y: 236 }
];
var VB_W = 340, VB_H = 392;

/* ---- 찬스! 확률 테이블 (가중치 · 합 102) ---- */
var CHANCE_TABLE = [
  { id: 'coin',     w: 20, label: '황금 코인 자루!',     icon: ASSET.coin,   grant: { coins: 150 } },
  { id: 'double',   w: 14, label: '다음 칸 2배 카드!',   icon: ASSET.double, grant: { doubleCards: 1 } },
  { id: 'snack',    w: 14, label: '간식 보따리!',        icon: ASSET.snack,  grant: { snacks: 3, potions: 1 } },
  { id: 'dice',     w: 12, label: '주사위 선물!',        icon: '', cssDie: true, grant: { dice: 2 } },
  { id: 'ticket',   w: 12, label: '뽑기 티켓 발견!',     icon: ASSET.ticket, grant: { tickets: 1 } },
  { id: 'charm',    w: 10, label: '행운의 부적!',        icon: ASSET.clover, grant: { charms: 1 } },
  { id: 'goldDice', w: 8,  label: '황금 주사위 획득!',   icon: '', cssDie: true, gold: true, grant: { goldenDice: 1 } },
  { id: 'treats',   w: 8,  label: '진화 사탕 주머니!',   icon: ASSET.candy,  grant: { treats: 2 } },
  { id: 'evoGold',  w: 4,  label: '대박! 황금 진화 사탕!', icon: ASSET.evoGold, grant: { evoGold: 1 } }
];

/* ---- 캡슐 뽑기(가챠) 등급 · 정직 확률표 ---- */
var GACHA_RATES = [
  { tier: 'common', ko: '일반', pct: 55, color: '#7B8890', ink: '#4A5559', light: '#E9E4DA', short: '코인 · 간식 · 물약' },
  { tier: 'rare',   ko: '희귀', pct: 30, color: '#3B82E6', ink: '#1F5FBF', light: '#DCEBFB', short: '코인 · 진화 사탕 · 부적 · 2배 카드 · 간식' },
  { tier: 'epic',   ko: '영웅', pct: 12, color: '#8A5CE0', ink: '#5B34B8', light: '#EAE0FB', short: '진화 사탕 · 황금 주사위 · 황금 사탕 · 희귀 펫 알' },
  { tier: 'legend', ko: '전설', pct: 3,  color: '#E3A008', ink: '#8A5A00', light: '#FBEFCF', short: '희귀 펫 알 · 황금 진화 사탕 +3 · 진화 사탕 +5' }
];
var TIER_RANK = { common: 1, rare: 2, epic: 3, legend: 4 };
var TIER_BY_NAME = {};
(function () { for (var i = 0; i < GACHA_RATES.length; i++) TIER_BY_NAME[GACHA_RATES[i].tier] = GACHA_RATES[i]; })();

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
var CAP_BY_TIER = {
  common: null,                       /* 일반은 6색 중 무작위 */
  rare:   ['#4CC9F0', '#B8ECFB'],
  epic:   ['#B388EB', '#DCCBFA'],
  legend: ['#FFC83D', '#FFF0B8']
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
  var out = { tier: tier, tierKo: meta.ko, tierColor: meta.color, tierInk: meta.ink, tierLight: meta.light, id: pick.id, amount: 0, label: '', lines: [], icon: '', cssDie: false, gold: false, egg: false, pet: '' };
  if (pick.id === 'egg') {
    var eg = grantRareEgg();
    out.egg = true; out.label = eg.label; out.lines = [eg.label]; out.icon = ASSET.egg; out.pet = eg.pet || ''; out.fallback = !!eg.fallback;
  } else {
    var n = randInt(pick.min, pick.max);
    var grant = {}; grant[pick.key] = n;
    out.amount = n;
    out.lines = applyGrant(grant, 1);
    out.label = out.lines.length ? out.lines[0] : (LABEL[pick.key] + ' +' + n);
    if (pick.id === 'goldenDice') { out.cssDie = true; out.gold = true; out.icon = ''; }
    else out.icon = ASSET[pick.id] || '';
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

/* ================================================================ 7) 상용 동화풍 1톤 UI CSS (prefix pk-) */
var CSS = [
  '#cplArcadePark.pk-ov{position:fixed;inset:0;z-index:410;margin:0;padding:0;background:rgba(18,26,24,.58);display:flex;align-items:flex-end;justify-content:center;border:0;backdrop-filter:none;-webkit-backdrop-filter:none;text-shadow:none;}',
  '#cplArcadePark .pk-sheet{width:100%;max-width:460px;max-height:94vh;max-height:94dvh;margin:0;background:#FAF8F4;color:#1F2933;border:0;border-radius:20px 20px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;text-shadow:none;font-family:inherit;font-size:14px;line-height:1.35;text-align:left;}',
  '#cplArcadePark .pk-sheet *,#cplArcadePark .pk-sheet *::before,#cplArcadePark .pk-sheet *::after{box-sizing:border-box;border:0;text-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;}',
  '#cplArcadePark button{font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;appearance:none;-webkit-appearance:none;background:transparent;color:inherit;margin:0;padding:0;border:0;text-shadow:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;-webkit-tap-highlight-color:transparent;}',
  '#cplArcadePark button:focus-visible{outline:2px solid #1E5B52;outline-offset:2px;}',
  '#cplArcadePark img{max-width:100%;}',
  /* 헤더 · 탭 */
  '#cplArcadePark .pk-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 16px 8px;background:#FAF8F4;flex-shrink:0;}',
  '#cplArcadePark .pk-titlewrap{min-width:0;display:flex;flex-direction:column;}',
  '#cplArcadePark .pk-title{margin:0;font-size:19px;line-height:1.2;font-weight:800;color:#1F2933;letter-spacing:-.01em;white-space:nowrap;}',
  '#cplArcadePark .pk-sub{margin:4px 0 0;font-size:12px;line-height:1.3;color:#6E787C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
  '#cplArcadePark .pk-x{min-width:44px;min-height:44px;width:44px;height:44px;border-radius:12px;background:transparent;color:#1F2933;font-size:26px;line-height:1;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;}',
  '#cplArcadePark .pk-x:active{background:#F3EFE8;}',
  '#cplArcadePark .pk-tabs{display:flex;gap:6px;margin:0 16px 8px;padding:4px;background:#F3EFE8;border-radius:14px;flex-shrink:0;}',
  '#cplArcadePark .pk-tab{flex:1;min-height:44px;border-radius:11px;background:transparent;color:#6E787C;font-size:14px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px;}',
  '#cplArcadePark .pk-tab.is-on{background:#1E5B52;color:#FAF8F4;}',
  '#cplArcadePark .pk-tab img{width:20px;height:20px;object-fit:contain;display:block;flex-shrink:0;}',
  '#cplArcadePark .pk-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:4px 16px calc(14px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px;}',
  '#cplArcadePark .pk-panel{display:none;flex-direction:column;gap:10px;}',
  '#cplArcadePark .pk-panel.is-on{display:flex;}',
  /* 지갑 칩 */
  '#cplArcadePark .pk-wallet{display:flex;gap:6px;flex-wrap:nowrap;overflow:hidden;flex-shrink:0;}',
  '#cplArcadePark .pk-wchip{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:4px;min-height:36px;padding:0 4px;border-radius:12px;background:#F3EFE8;font-size:12px;font-weight:800;color:#1F2933;white-space:nowrap;font-variant-numeric:tabular-nums;overflow:hidden;}',
  '#cplArcadePark .pk-wchip img{width:20px;height:20px;object-fit:contain;display:block;flex-shrink:0;}',
  '#cplArcadePark .pk-wchip b{overflow:hidden;text-overflow:ellipsis;font-weight:800;}',
  /* 주사위 보드 (43685 챕터 카드 톤) */
  '#cplArcadePark .pk-board-wrap{position:relative;width:100%;flex-shrink:0;}',
  '#cplArcadePark .pk-board{position:relative;width:100%;height:0;padding-top:115.294%;border-radius:20px;background:#63C56E;background:linear-gradient(180deg,#B9F27E 0%,#63C56E 46%,#2F9E58 100%);overflow:hidden;}',
  '#cplArcadePark .pk-board-svg{position:absolute;left:0;top:0;width:100%;height:100%;display:block;}',
  '#cplArcadePark .pk-prop{filter:drop-shadow(0 2px 1.6px rgba(10,28,26,.30));}',
  '#cplArcadePark .pk-board-chip{position:absolute;left:10px;top:9px;display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 10px;border-radius:999px;background:rgba(255,255,255,.94);color:#14532D;font-size:12px;font-weight:900;white-space:nowrap;box-shadow:0 2px 4px rgba(10,30,26,.18);z-index:3;}',
  '#cplArcadePark .pk-board-chip small{font-size:12px;font-weight:800;opacity:.62;font-variant-numeric:tabular-nums;}',
  '#cplArcadePark .pk-board-laps{position:absolute;right:10px;top:9px;display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:999px;background:rgba(255,255,255,.94);color:#14532D;font-size:12px;font-weight:900;white-space:nowrap;box-shadow:0 2px 4px rgba(10,30,26,.18);font-variant-numeric:tabular-nums;z-index:3;}',
  '#cplArcadePark .pk-board-foot{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);display:inline-flex;align-items:center;height:24px;padding:0 12px;border-radius:999px;background:rgba(255,255,255,.90);color:#14532D;font-size:12px;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums;z-index:3;}',
  '#cplArcadePark .pk-node{position:absolute;width:48px;height:48px;border-radius:50%;background:#FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;transform:translate(-50%,-50%);box-shadow:inset 0 0 0 2.5px var(--ring,#0D9488),0 2px 5px rgba(10,40,34,.22);z-index:2;pointer-events:none;}',
  '#cplArcadePark .pk-node img{width:24px;height:24px;object-fit:contain;display:block;pointer-events:none;}',
  '#cplArcadePark .pk-node .pk-no{font-size:11px;line-height:1;font-weight:900;color:#1E5B52;font-variant-numeric:tabular-nums;margin-top:1px;}',
  '#cplArcadePark .pk-node.is-trap{--ring:#E0524A;background:#FFF5F3;}',
  '#cplArcadePark .pk-node.is-jackpot{--ring:#F0A81E;background:#FFF9E8;}',
  '#cplArcadePark .pk-node.is-chance{--ring:#1E5B52;}',
  '#cplArcadePark .pk-node.is-cur{--ring:#0D9488;box-shadow:inset 0 0 0 3px #0D9488,0 2px 5px rgba(10,40,34,.22);}',
  '#cplArcadePark .pk-curring{display:none;position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;pointer-events:none;}',
  '#cplArcadePark .pk-node.is-cur .pk-curring{display:block;animation:pkSpin 9s linear infinite;}',
  '@keyframes pkSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}',
  '#cplArcadePark .pk-node.is-land{animation:pkLand .42s cubic-bezier(.34,1.56,.64,1);}',
  '@keyframes pkLand{0%{transform:translate(-50%,-50%) scale(1)}45%{transform:translate(-50%,-50%) scale(1.2)}100%{transform:translate(-50%,-50%) scale(1)}}',
  /* 펫 토큰 */
  '#cplArcadePark .pk-token{position:absolute;width:34px;height:34px;border-radius:50%;background:#FFFFFF;transform:translate(-50%,-50%);box-shadow:inset 0 0 0 2.4px #0D9488,0 3px 6px rgba(8,30,26,.32);z-index:4;display:flex;align-items:center;justify-content:center;pointer-events:none;}',
  '#cplArcadePark .pk-token img.pk-token-face{width:28px;height:28px;border-radius:50%;object-fit:cover;display:block;}',
  '#cplArcadePark .pk-token .pk-token-crown{position:absolute;left:50%;top:-15px;width:18px;height:18px;margin-left:-9px;object-fit:contain;display:block;}',
  '#cplArcadePark .pk-token-dot{width:12px;height:12px;border-radius:50%;background:#1E5B52;display:block;}',
  /* 결과 카드 */
  '#cplArcadePark .pk-result{position:absolute;left:50%;top:50%;width:80%;max-width:272px;transform:translate(-50%,-50%);background:#FAF8F4;border-radius:18px;padding:14px 14px 12px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;z-index:8;box-shadow:0 10px 28px rgba(8,26,24,.38);animation:pkResultIn .28s cubic-bezier(.34,1.56,.64,1) both;}',
  '#cplArcadePark .pk-result[hidden]{display:none;}',
  '@keyframes pkResultIn{0%{transform:translate(-50%,-50%) scale(.78);opacity:0}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}',
  '#cplArcadePark .pk-result-ico{width:56px;height:56px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#F3EFE8;flex-shrink:0;}',
  '#cplArcadePark .pk-result-ico img{width:40px;height:40px;object-fit:contain;display:block;}',
  '#cplArcadePark .pk-result-kicker{font-size:12px;font-weight:900;color:#1E5B52;letter-spacing:.02em;line-height:1.2;}',
  '#cplArcadePark .pk-result.is-bad .pk-result-kicker{color:#C43F38;}',
  '#cplArcadePark .pk-result.is-jackpot .pk-result-kicker{color:#8A5A00;}',
  '#cplArcadePark .pk-result-title{margin:0;font-size:15px;line-height:1.25;font-weight:900;color:#1F2933;word-break:keep-all;}',
  '#cplArcadePark .pk-result-lines{display:flex;flex-direction:column;gap:1px;font-size:13px;font-weight:800;color:#1F2933;font-variant-numeric:tabular-nums;line-height:1.3;}',
  '#cplArcadePark .pk-result-double{font-size:12px;font-weight:900;color:#8A5A00;background:#FBEFCF;border-radius:999px;padding:3px 9px;line-height:1.2;}',
  '#cplArcadePark .pk-result-ok{width:100%;min-height:44px;margin-top:4px;border-radius:14px;background:#1E5B52;color:#FAF8F4;font-size:14px;font-weight:800;display:flex;align-items:center;justify-content:center;}',
  '#cplArcadePark .pk-result-ok:active{background:#16453F;}',
  /* 주사위 액션 */
  '#cplArcadePark .pk-actions{display:flex;flex-direction:column;gap:8px;}',
  '#cplArcadePark .pk-roll{width:100%;min-height:54px;border-radius:16px;background:#1E5B52;color:#FAF8F4;font-size:15px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:10px;padding:0 14px;flex-shrink:0;}',
  '#cplArcadePark .pk-roll:active{background:#16453F;}',
  '#cplArcadePark .pk-roll.is-off{background:#E4DFD5;color:#6E787C;cursor:default;}',
  '#cplArcadePark .pk-roll small{font-size:12px;font-weight:800;color:rgba(250,248,244,.86);font-variant-numeric:tabular-nums;white-space:nowrap;}',
  '#cplArcadePark .pk-roll.is-off small{color:#6E787C;}',
  '#cplArcadePark .pk-roll.is-busy{background:#16453F;}',
  '#cplArcadePark .pk-subrow{display:flex;gap:8px;}',
  '#cplArcadePark .pk-ghost{flex:1;min-width:0;min-height:48px;border-radius:14px;background:#E6F5F3;color:#1E5B52;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;white-space:nowrap;flex-shrink:0;}',
  '#cplArcadePark .pk-ghost:active{background:#D5ECE8;}',
  '#cplArcadePark .pk-ghost.is-off{background:#F3EFE8;color:#6E787C;cursor:default;}',
  '#cplArcadePark .pk-ghost img{width:22px;height:22px;object-fit:contain;display:block;flex-shrink:0;}',
  '#cplArcadePark .pk-ghost small{font-size:12px;font-weight:800;opacity:.78;font-variant-numeric:tabular-nums;}',
  '#cplArcadePark .pk-goldgrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;background:#F3EFE8;border-radius:14px;padding:8px;}',
  '#cplArcadePark .pk-goldnum{min-height:48px;border-radius:12px;background:#FAF8F4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#1E5B52;font-size:13px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1.1;}',
  '#cplArcadePark .pk-goldnum:active{background:#E6F5F3;}',
  '#cplArcadePark .pk-goldnum b{font-size:16px;font-weight:900;color:#1E5B52;}',
  '#cplArcadePark .pk-goldnum small{font-size:11px;font-weight:800;color:#6E787C;line-height:1;}',
  /* 내 아이템 */
  '#cplArcadePark .pk-items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}',
  '#cplArcadePark .pk-item{background:#F3EFE8;border-radius:14px;padding:8px 4px 7px;display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center;min-height:82px;}',
  '#cplArcadePark .pk-item-ico{width:28px;height:28px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}',
  '#cplArcadePark .pk-item-ico img{width:26px;height:26px;object-fit:contain;display:block;}',
  '#cplArcadePark .pk-item b{font-size:12px;font-weight:900;color:#1F2933;line-height:1.15;white-space:nowrap;}',
  '#cplArcadePark .pk-item span{font-size:12px;font-weight:800;color:#6E787C;line-height:1.2;font-variant-numeric:tabular-nums;white-space:nowrap;}',
  '#cplArcadePark .pk-item.is-has{background:#E6F5F3;}',
  '#cplArcadePark .pk-item.is-has span{color:#1E5B52;}',
  '#cplArcadePark .pk-hint{margin:0;font-size:12px;line-height:1.4;color:#6E787C;text-align:center;word-break:keep-all;}',
  '#cplArcadePark .pk-last{margin:0;font-size:12px;line-height:1.3;color:#1F2933;background:#F3EFE8;border-radius:12px;padding:8px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums;}',
  /* 주사위 그래픽 */
  '#cplArcadePark .pk-die{position:relative;display:inline-block;flex-shrink:0;border-radius:24%;background:#FAF8F4;box-shadow:inset 0 0 0 2px #1E5B52,inset 0 -2px 0 rgba(30,91,82,.16);}',
  '#cplArcadePark .pk-die i{position:absolute;width:16%;height:16%;border-radius:50%;background:#1E5B52;transform:translate(-50%,-50%);display:block;}',
  '#cplArcadePark .pk-die.is-gold{background:#FFD46A;box-shadow:inset 0 0 0 2px #D99A1E,inset 0 -2px 0 rgba(160,100,0,.22);}',
  '#cplArcadePark .pk-die.is-gold i{background:#7A4400;}',
  '#cplArcadePark .pk-die.pk-die-sm{width:26px;height:26px;}',
  '#cplArcadePark .pk-die.pk-die-md{width:34px;height:34px;}',
  '#cplArcadePark .pk-die.pk-die-lg{width:44px;height:44px;}',
  '#cplArcadePark .pk-die.is-rolling{animation:pkDieShake .16s linear infinite;}',
  '#cplArcadePark .pk-die.is-pop{animation:pkDiePop .32s cubic-bezier(.34,1.56,.64,1);}',
  '@keyframes pkDieShake{0%{transform:rotate(-12deg) scale(1.06)}50%{transform:rotate(12deg) scale(.94)}100%{transform:rotate(-12deg) scale(1.06)}}',
  '@keyframes pkDiePop{0%{transform:scale(1.34)}60%{transform:scale(.94)}100%{transform:scale(1)}}',
  /* 캡슐 뽑기 머신 */
  '#cplArcadePark .pk-machine-card{position:relative;border-radius:20px;background:#F6B96E;background:linear-gradient(180deg,#FFE7B8 0%,#F6B96E 100%);padding:14px 14px 12px;display:flex;flex-direction:column;align-items:center;gap:8px;overflow:hidden;flex-shrink:0;}',
  '#cplArcadePark .pk-mchip{position:absolute;left:10px;top:9px;display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:999px;background:rgba(255,255,255,.94);color:#7A4400;font-size:12px;font-weight:900;white-space:nowrap;box-shadow:0 2px 4px rgba(90,50,10,.18);z-index:5;}',
  '#cplArcadePark .pk-machine{position:relative;width:196px;height:226px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;margin-top:16px;}',
  '#cplArcadePark .pk-machine.is-shake{animation:pkMachShake .42s ease-in-out;}',
  '@keyframes pkMachShake{0%,100%{transform:translate(0,0) rotate(0deg)}20%{transform:translate(-3px,1px) rotate(-1.6deg)}40%{transform:translate(3px,-1px) rotate(1.6deg)}60%{transform:translate(-2px,1px) rotate(-1deg)}80%{transform:translate(2px,0) rotate(1deg)}}',
  '#cplArcadePark .pk-dome{position:relative;width:170px;height:170px;border-radius:50%;background:rgba(255,255,255,.48);box-shadow:inset 0 0 0 4px rgba(255,255,255,.72),inset 0 -10px 0 rgba(30,91,82,.10),0 4px 10px rgba(80,50,10,.18);overflow:hidden;flex-shrink:0;}',
  '#cplArcadePark .pk-dome::after{content:"";position:absolute;left:24px;top:16px;width:52px;height:26px;border-radius:50%;background:rgba(255,255,255,.72);transform:rotate(-28deg);pointer-events:none;}',
  '#cplArcadePark .pk-capdot{position:absolute;border-radius:50%;box-shadow:inset 0 -3px 0 rgba(0,0,0,.12);display:block;}',
  '#cplArcadePark .pk-capdot::after{content:"";position:absolute;left:22%;top:16%;width:32%;height:18%;border-radius:50%;background:rgba(255,255,255,.7);transform:rotate(-24deg);}',
  '#cplArcadePark .pk-base{position:relative;width:196px;height:62px;margin-top:-14px;border-radius:16px 16px 22px 22px;background:#1E5B52;box-shadow:inset 0 -6px 0 #16453F;display:block;z-index:2;flex-shrink:0;}',
  '#cplArcadePark .pk-knob{position:absolute;left:16px;top:14px;width:26px;height:26px;border-radius:50%;background:#F4B63F;box-shadow:inset 0 -3px 0 #C98A14;display:block;}',
  '#cplArcadePark .pk-chute{position:absolute;left:50%;bottom:11px;width:64px;height:15px;margin-left:-32px;border-radius:999px;background:#FAF8F4;box-shadow:inset 0 2px 0 rgba(16,40,36,.35);display:block;}',
  '#cplArcadePark .pk-capsule-stage{position:relative;width:100%;min-height:98px;display:flex;align-items:center;justify-content:center;padding:4px 0 2px;flex-shrink:0;}',
  '#cplArcadePark .pk-stage-hint{margin:0;font-size:12px;font-weight:800;color:#7A5A2E;text-align:center;line-height:1.45;word-break:keep-all;}',
  '#cplArcadePark .pk-cap{position:absolute;left:50%;top:0;width:74px;height:74px;z-index:3;transform:translateX(-50%);}',
  '#cplArcadePark .pk-cap.pk-cap-roll{animation:pkCapDrop .8s cubic-bezier(.32,.72,.42,1) both;}',
  '@keyframes pkCapDrop{0%{transform:translate(-50%,-88px) rotate(0deg) scale(.86);opacity:0}12%{opacity:1}45%{transform:translate(-50%,4px) rotate(170deg) scale(1)}60%{transform:translate(-50%,-16px) rotate(205deg)}74%{transform:translate(-50%,4px) rotate(230deg)}86%{transform:translate(-50%,-5px) rotate(238deg)}100%{transform:translate(-50%,0) rotate(242deg)}}',
  '#cplArcadePark .pk-cap-top,#cplArcadePark .pk-cap-bot{position:absolute;left:0;width:74px;height:37px;display:block;transition:transform .42s cubic-bezier(.34,1.56,.64,1),opacity .42s ease;}',
  '#cplArcadePark .pk-cap-top{top:0;border-radius:37px 37px 0 0;background:var(--cc,#FF6B6B);}',
  '#cplArcadePark .pk-cap-bot{bottom:0;border-radius:0 0 37px 37px;background:var(--cc2,#FFB8B8);}',
  '#cplArcadePark .pk-cap-shine{position:absolute;left:14px;top:9px;width:20px;height:11px;border-radius:50%;background:rgba(255,255,255,.72);transform:rotate(-26deg);display:block;}',
  '#cplArcadePark .pk-cap.is-open .pk-cap-top{transform:translate(-30px,-38px) rotate(-42deg);opacity:0;}',
  '#cplArcadePark .pk-cap.is-open .pk-cap-bot{transform:translate(26px,34px) rotate(34deg);opacity:0;}',
  '#cplArcadePark .pk-burst{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;box-shadow:0 0 0 0 rgba(255,255,255,.92);animation:pkBurst .5s ease-out both;pointer-events:none;display:block;z-index:2;}',
  '@keyframes pkBurst{0%{box-shadow:0 0 0 0 rgba(255,255,255,.92);opacity:1}100%{box-shadow:0 0 0 34px rgba(255,255,255,0);opacity:0}}',
  '#cplArcadePark .pk-reveal{display:flex;align-items:center;gap:10px;width:100%;background:#FAF8F4;border-radius:16px;padding:10px 12px;box-shadow:0 4px 12px rgba(90,50,10,.16);animation:pkRevealIn .34s cubic-bezier(.34,1.56,.64,1) both;}',
  '@keyframes pkRevealIn{0%{transform:scale(.72);opacity:0}100%{transform:scale(1);opacity:1}}',
  '#cplArcadePark .pk-reveal-ico{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:var(--rl,#E9E4DA);}',
  '#cplArcadePark .pk-reveal-ico img{width:38px;height:38px;object-fit:contain;display:block;}',
  '#cplArcadePark .pk-reveal-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}',
  '#cplArcadePark .pk-reveal-tier{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:900;color:var(--rc,#4A5559);letter-spacing:.02em;line-height:1.2;font-variant-numeric:tabular-nums;}',
  '#cplArcadePark .pk-reveal-tier i{width:8px;height:8px;border-radius:50%;display:block;flex-shrink:0;}',
  '#cplArcadePark .pk-reveal-label{margin:0;font-size:14px;line-height:1.25;font-weight:900;color:#1F2933;word-break:keep-all;}',
  '#cplArcadePark .pk-pull-main{width:100%;min-height:52px;border-radius:16px;background:#1E5B52;color:#FAF8F4;font-size:15px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 12px;flex-shrink:0;}',
  '#cplArcadePark .pk-pull-main:active{background:#16453F;}',
  '#cplArcadePark .pk-pull-main.is-off{background:#E4DFD5;color:#6E787C;cursor:default;}',
  '#cplArcadePark .pk-pull-alt{width:100%;min-height:44px;border-radius:14px;background:#FAF8F4;color:#1E5B52;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:inset 0 0 0 1.5px rgba(30,91,82,.22);flex-shrink:0;}',
  '#cplArcadePark .pk-pull-alt:active{background:#E6F5F3;}',
  '#cplArcadePark .pk-pull-alt.is-off{color:#6E787C;background:#F3EFE8;box-shadow:inset 0 0 0 1.5px rgba(110,120,124,.16);cursor:default;}',
  '#cplArcadePark .pk-pull-main img,#cplArcadePark .pk-pull-alt img{width:22px;height:22px;object-fit:contain;display:block;flex-shrink:0;}',
  '#cplArcadePark .pk-pull-main small,#cplArcadePark .pk-pull-alt small{font-size:12px;font-weight:800;opacity:.82;font-variant-numeric:tabular-nums;white-space:nowrap;}',
  '#cplArcadePark .pk-skip{position:absolute;right:10px;top:8px;min-height:44px;padding:0 14px;border-radius:999px;background:#FAF8F4;color:#1E5B52;font-size:13px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(80,50,10,.2);z-index:6;}',
  '#cplArcadePark .pk-skip[hidden]{display:none;}',
  /* 확률표 · 최근 뽑기 */
  '#cplArcadePark .pk-card{background:#F3EFE8;border-radius:16px;padding:12px;flex-shrink:0;}',
  '#cplArcadePark .pk-sec-title{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 0 6px;}',
  '#cplArcadePark .pk-sec-title b{font-size:14px;font-weight:800;color:#1F2933;white-space:nowrap;}',
  '#cplArcadePark .pk-sec-title span{font-size:12px;color:#6E787C;text-align:right;}',
  '#cplArcadePark .pk-rate{display:flex;align-items:center;gap:8px;background:#FAF8F4;border-radius:12px;padding:8px 10px;margin-top:6px;min-height:44px;}',
  '#cplArcadePark .pk-rate i{width:10px;height:10px;border-radius:50%;flex-shrink:0;display:block;}',
  '#cplArcadePark .pk-rate b{font-size:13px;font-weight:900;color:#1F2933;width:30px;flex-shrink:0;white-space:nowrap;}',
  '#cplArcadePark .pk-rate em{font-style:normal;font-size:13px;font-weight:900;color:#1F2933;width:40px;text-align:right;flex-shrink:0;font-variant-numeric:tabular-nums;white-space:nowrap;}',
  '#cplArcadePark .pk-rate small{flex:1;min-width:0;font-size:12px;line-height:1.25;color:#6E787C;word-break:keep-all;}',
  '#cplArcadePark .pk-empty{margin:0;font-size:12px;line-height:1.4;color:#6E787C;text-align:center;padding:6px 4px;word-break:keep-all;}',
  '#cplArcadePark .pk-recent-list{display:flex;flex-direction:column;gap:6px;}',
  '#cplArcadePark .pk-hrow{display:flex;align-items:center;gap:6px;background:#FAF8F4;border-radius:10px;padding:7px 10px;font-size:12px;font-weight:800;color:#1F2933;min-height:34px;font-variant-numeric:tabular-nums;}',
  '#cplArcadePark .pk-hrow i{width:8px;height:8px;border-radius:50%;flex-shrink:0;display:block;}',
  '#cplArcadePark .pk-hrow b{flex-shrink:0;font-weight:900;}',
  '#cplArcadePark .pk-hrow span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;color:#3A464B;}'
].join('\n');

function injectStyle() {
  try {
    if (!doc) return;
    if (doc.getElementById('cplParkStyle')) return;
    var head = doc.head || doc.getElementsByTagName('head')[0];
    if (!head) return;
    var st = doc.createElement('style');
    st.id = 'cplParkStyle';
    st.type = 'text/css';
    st.appendChild(doc.createTextNode(CSS));
    head.appendChild(st);
  } catch (e) {}
}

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
function loopPathD() {
  var d = 'M' + NODE_POS[0].x + ' ' + NODE_POS[0].y;
  var cx = 170, cy = 196;
  for (var i = 0; i < BOARD_SIZE; i++) {
    var a = NODE_POS[i], b = NODE_POS[(i + 1) % BOARD_SIZE];
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var dx = mx - cx, dy = my - cy;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var bx = mx + dx / len * 6, by = my + dy / len * 6;
    d += ' Q' + bx.toFixed(1) + ' ' + by.toFixed(1) + ' ' + b.x + ' ' + b.y;
  }
  return d;
}
/* 상단 챕터 카드 배경 + 곡선 점선 길 + map-props 소품 (43685 톤) */
function boardSVG() {
  var d = loopPathD();
  var s = '<svg class="pk-board-svg" viewBox="0 0 ' + VB_W + ' ' + VB_H + '" aria-hidden="true" focusable="false">';
  s += '<ellipse cx="170" cy="334" rx="176" ry="44" fill="#FFFFFF" opacity=".10"/>';
  s += '<circle cx="302" cy="42" r="48" fill="#FFFFFF" opacity=".10"/>';
  s += '<circle cx="38" cy="336" r="40" fill="#FFFFFF" opacity=".08"/>';
  s += '<path d="' + d + '" fill="none" stroke="rgba(8,26,26,.22)" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#FFE7B0" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#FFF7DE" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="#C9852E" stroke-width="3.2" stroke-dasharray="1 10" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>';
  var props = [
    [ASSET.propTree, 234, 138, 36], [ASSET.propMushroom, 106, 138, 36],
    [ASSET.propCottage, 170, 150, 58], [ASSET.propStall, 114, 226, 44],
    [ASSET.propShrine, 226, 226, 44], [ASSET.propBridge, 170, 250, 50]
  ];
  for (var i = 0; i < props.length; i++) {
    var p = props[i], sz = p[3];
    s += '<image class="pk-prop" href="' + props[i][0] + '" x="' + (p[1] - sz / 2) + '" y="' + (p[2] - sz / 2) + '" width="' + sz + '" height="' + sz + '" preserveAspectRatio="xMidYMid meet"/>';
  }
  s += '</svg>';
  return s;
}
function nodeIconHTML(t) {
  if (t.cssDie) return dieHTML(5, 'node', true);
  return imgTag(t.icon);
}
function boardHTML() {
  var s = '<div class="pk-board" id="pkBoard" role="img" aria-label="오락실 파크 주사위 보드 12칸">';
  s += boardSVG();
  s += '<div class="pk-board-chip">오락실 파크 <small>1~12</small></div>';
  s += '<div class="pk-board-laps">완주 ' + state.laps + '바퀴</div>';
  s += '<div class="pk-board-foot">한 바퀴 완주 보너스 코인 +' + LAP_BONUS_COINS + '</div>';
  for (var i = 0; i < BOARD_SIZE; i++) {
    var t = TILES[i], p = NODE_POS[i];
    var cls = 'pk-node' + (t.kind === 'trap' ? ' is-trap' : t.kind === 'jackpot' ? ' is-jackpot' : t.kind === 'chance' ? ' is-chance' : '') + (i === state.pos ? ' is-cur' : '');
    s += '<div class="' + cls + '" data-node="' + i + '" style="left:' + pctPx(p.x, VB_W) + '%;top:' + pctPx(p.y, VB_H) + '%;">' +
      '<svg class="pk-curring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-dasharray="4.5 5"></circle></svg>' +
      nodeIconHTML(t) + '<span class="pk-no">' + t.no + '</span></div>';
  }
  var pp = portraitUrl();
  var tp = NODE_POS[state.pos];
  s += '<div class="pk-token" id="pkToken" style="left:' + pctPx(tp.x, VB_W) + '%;top:' + pctPx(tp.y, VB_H) + '%;">' +
    imgTag(ASSET.crown, 'pk-token-crown') +
    (pp ? imgTag(pp, 'pk-token-face') : '<span class="pk-token-dot"></span>') +
    '</div>';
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
  return '<span class="pk-result-ico">' + landingIconHTML(ld) + '</span>' +
    '<span class="pk-result-kicker">' + esc(kicker) + '</span>' +
    '<p class="pk-result-title">' + esc(ld.title) + '</p>' +
    dbl + '<div class="pk-result-lines">' + lines + '</div>' +
    '<button type="button" class="pk-result-ok" data-pk="result-ok">계속</button>';
}
function walletStripDice() {
  var diceFace = state.dice > 6 ? 6 : (state.dice > 0 ? state.dice : 1);
  return '<div class="pk-wallet">' +
    '<span class="pk-wchip">' + dieHTML(diceFace, 'sm') + '<b>' + state.dice + '</b></span>' +
    '<span class="pk-wchip">' + imgTag(ASSET.ticket) + '<b>' + fmtCompact(walletGet('tickets')) + '</b></span>' +
    '<span class="pk-wchip">' + imgTag(ASSET.coin) + '<b>' + fmtCompact(walletGet('coins')) + '</b></span>' +
    '<span class="pk-wchip">' + imgTag(ASSET.shield) + '<b>' + state.shields + '</b></span>' +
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
    dieHTML(lastDieFace, 'md', false, 'pkRollDie') + '<span>주사위 굴리기</span><small>보유 ' + state.dice + '개</small></button>';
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
function machineHTML() {
  var dots = [
    ['#FF6B6B', 42, 44, 40], ['#FFB703', 92, 32, 38], ['#4CC9F0', 60, 90, 42],
    ['#52B788', 108, 78, 36], ['#B388EB', 18, 88, 34], ['#FF8FAB', 72, 126, 34]
  ];
  var shaking = (uiBusy && uiMode === 'gacha');
  var s = '<div class="pk-machine' + (shaking ? ' is-shake' : '') + '" id="pkMachine" aria-hidden="true"><div class="pk-dome">';
  for (var i = 0; i < dots.length; i++) {
    var d = dots[i];
    s += '<span class="pk-capdot" style="left:' + d[1] + 'px;top:' + d[2] + 'px;width:' + d[3] + 'px;height:' + d[3] + 'px;background:' + d[0] + ';"></span>';
  }
  s += '</div><div class="pk-base"><span class="pk-knob"></span><span class="pk-chute"></span></div></div>';
  return s;
}
function revealIconHTML(res) {
  if (res.cssDie) return dieHTML(5, 'lg', true);
  if (res.icon) return imgTag(res.icon);
  return imgTag(ASSET.coin);
}
function revealHTML(res) {
  var meta = tierMeta(res.tier);
  return '<div class="pk-reveal">' +
    '<span class="pk-reveal-ico" style="--rl:' + meta.light + '">' + revealIconHTML(res) + '</span>' +
    '<span class="pk-reveal-txt">' +
      '<span class="pk-reveal-tier" style="--rc:' + meta.ink + '"><i style="background:' + meta.color + '"></i>' + meta.ko + ' · ' + meta.pct + '%</span>' +
      '<p class="pk-reveal-label">' + esc(res.label) + '</p>' +
    '</span></div>';
}
function stageHTML() {
  if (uiBusy && uiMode === 'gacha') {
    var cc = gachaAnimColor || CAP_COLORS[0];
    return '<div class="pk-capsule-stage" id="pkStage">' +
      '<div class="pk-cap' + (gachaOpenState ? ' is-open' : ' pk-cap-roll') + '" id="pkCap" style="--cc:' + cc[0] + ';--cc2:' + cc[1] + ';">' +
      '<span class="pk-cap-top"><i class="pk-cap-shine"></i></span><span class="pk-cap-bot"></span></div>' +
      (gachaOpenState && lastReveal ? '<i class="pk-burst"></i>' + revealHTML(lastReveal) : '') +
      '</div>';
  }
  if (lastReveal) return '<div class="pk-capsule-stage" id="pkStage">' + revealHTML(lastReveal) + '</div>';
  return '<div class="pk-capsule-stage" id="pkStage"><p class="pk-stage-hint">레버를 눌러 캡슐을 뽑아요!<br>투명 캡슐 안에 무슨 보상이 들었을까요?</p></div>';
}
function gachaPanelHTML() {
  var tickets = walletGet('tickets'), coins = walletGet('coins');
  var canTicket = tickets >= GACHA_TICKET_COST && !uiBusy;
  var canCoin = coins >= GACHA_COIN_COST && !uiBusy;
  var s = '';
  s += '<div class="pk-wallet">' +
    '<span class="pk-wchip">' + imgTag(ASSET.ticket) + '<b>' + fmtCompact(tickets) + '</b></span>' +
    '<span class="pk-wchip">' + imgTag(ASSET.coin) + '<b>' + fmtCompact(coins) + '</b></span>' +
    '<span class="pk-wchip">' + imgTag(ASSET.egg) + '<b>' + fmt(state.gacha.pulls) + '회</b></span>' +
    '</div>';
  s += '<section class="pk-machine-card" aria-label="오락실 캡슐 뽑기 머신">';
  s += '<span class="pk-mchip">캡슐 뽑기 머신</span>';
  s += '<button type="button" class="pk-skip" data-pk="skip"' + ((uiBusy && uiMode === 'gacha') ? '' : ' hidden') + '>건너뛰기</button>';
  s += machineHTML();
  s += stageHTML();
  s += '<button type="button" class="pk-pull-main' + (canTicket ? '' : ' is-off') + '" data-pk="pull" data-pay="ticket" aria-label="티켓 1장으로 캡슐 뽑기">' + imgTag(ASSET.ticket) + '<span>티켓 1장으로 뽑기</span><small>보유 ' + fmt(tickets) + '</small></button>';
  s += '<button type="button" class="pk-pull-alt' + (canCoin ? '' : ' is-off') + '" data-pk="pull" data-pay="coin" aria-label="코인 ' + GACHA_COIN_COST + '으로 캡슐 뽑기">' + imgTag(ASSET.coin) + '<span>코인 ' + GACHA_COIN_COST + '으로 뽑기</span><small>보유 ' + fmt(coins) + '</small></button>';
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
  uiBusy = false; animLock = false; uiMode = null; goldenOpen = false; shownResult = null;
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
function startDiceAnim(res) {
  if (!canAnimate()) { finishDiceAnim(res); return; }
  clearTimers();
  uiBusy = true; animLock = true; uiMode = 'dice';
  var die = null;
  try { die = doc.getElementById('pkRollDie'); } catch (e) {}
  if (die) { try { die.className = 'pk-die pk-die-md is-rolling'; } catch (e) {} }
  sfx('roll'); haptic('tap');
  var fid = root.setInterval(function () {
    try { if (die) die.innerHTML = diePips(1 + Math.floor(Math.random() * 6)); } catch (e) {}
  }, 65);
  intervals.push(fid);
  addTimer(function () {
    try { root.clearInterval(fid); } catch (e) {}
    try {
      if (die) { die.className = 'pk-die pk-die-md is-pop'; die.innerHTML = diePips(res.value); }
    } catch (e) {}
    sfx('pop');
    hopStart(res);
  }, 520);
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
  var q = hopQueue(res);
  var idx = 0;
  var prev = res.from;
  var DUR = 165;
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
      addTimer(function () { finishDiceAnim(res); }, 90);
      return;
    }
    var to = q[idx++];
    hopTo(to, function () {
      markCur(to);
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
    if (res.tier === 'legend') { haptic('victory'); sfx('casinoWin', 3); popText('전설!', shortLabel(res), 'crit'); }
    else if (res.tier === 'epic') { haptic('victory'); sfx('fever'); popText('영웅!', shortLabel(res), 'levelup'); }
    else if (res.tier === 'rare') { haptic('loot'); sfx('chime'); }
    else { haptic('loot'); sfx('pop'); }
  } catch (e) {}
}
function finishGachaAnim(res) {
  clearTimers();
  uiBusy = false; animLock = false; uiMode = null;
  lastReveal = res;
  renderGacha();
  renderDice();
}
function startGachaAnim(res) {
  if (!canAnimate()) {
    lastReveal = res; uiBusy = false; animLock = false; uiMode = null;
    renderGacha(); renderDice();
    announceGacha(res);
    return;
  }
  clearTimers();
  uiBusy = true; animLock = true; uiMode = 'gacha';
  gachaOpenState = false; gachaAnnounced = false;
  gachaAnimRes = res;
  gachaAnimColor = capColorsFor(res.tier);
  lastReveal = null;
  renderGacha();
  var mach = null; try { mach = doc.getElementById('pkMachine'); if (mach) mach.classList.add('is-shake'); } catch (e) {}
  sfx('casinoSpin'); haptic('tap');
  addTimer(function () {
    if (!uiBusy || uiMode !== 'gacha') return;
    gachaOpenState = true;
    try {
      var m2 = doc.getElementById('pkMachine'); if (m2) m2.classList.remove('is-shake');
      var cap = doc.getElementById('pkCap'); if (cap) cap.classList.add('is-open');
      var stage = doc.getElementById('pkStage');
      if (stage) stage.insertAdjacentHTML('beforeend', '<i class="pk-burst"></i>' + revealHTML(res));
    } catch (e) {}
    try {
      if (res.tier === 'legend') { haptic('victory'); sfx('casinoWin', 3); popText('전설!', shortLabel(res), 'crit'); }
      else if (res.tier === 'epic') { haptic('victory'); sfx('fever'); popText('영웅!', shortLabel(res), 'levelup'); }
      else if (res.tier === 'rare') { haptic('loot'); sfx('chime'); }
      else { haptic('loot'); sfx('pop'); }
    } catch (e) {}
    gachaAnnounced = true;
  }, 820);
  addTimer(function () { if (uiBusy && uiMode === 'gacha') finishGachaAnim(res); }, 1500);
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
