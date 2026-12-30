/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v11.3 — 상용 리텐션 엔진 (window.CPL_RETENTION)
   ---------------------------------------------------------------------------------------
   펫랜드 리텐션 루프를 한 파일로 독립 구현 — 기존 파일(index.html · CSS · JS) 무접촉.
   · 저장: localStorage 'cpl-retention-v1' 전용 키 (게임 세이브 cube-pet-land-v37-save 와 무관 · 깨진 데이터 자동 복구 · 예외 0)
   · v129: 깨진/구버전 JSON 은 원문을 'cpl-retention-v1-corrupt' 에 백업한 뒤 복구(다음 저장으로 원문 유실 0) ·
           __proto__/toString 같은 상속 키 미션 id 거부(Object.create(null) 맵) · 과대 배열 순회 상한 · 시계 되돌림 시 lastSeenAt 유지
   · 날짜 기준: Asia/Seoul(UTC+9) YYYY-MM-DD · 자정마다 일일 미션 자동 리롤

   ① 7일 연속 출석 달력 — 하루 1칸 · 연속 접속 시 다음 칸(1→7) · 끊기면 1일차부터 · 7일차 대보상
        DAY1 코인 200 / DAY2 간식 3 / DAY3 부적 2 / DAY4 코인 350+간식 2 / DAY5 펫 알 1
        DAY6 부적 2+진화 사탕 2 / DAY7 대보상(코인 1000+보석 100+황금 진화 사탕 1+희귀+ 확정 알 1)
   ② 복귀 보너스 — 마지막 접속 후 24시간 이상 미접속 → 복귀 선물 / 72시간(3일) 이상 → 장기 복귀 대선물
        같은 미접속 회차는 중복 수령 불가(claimedEpisodes 로 차단). begin() · open() · visibilitychange 시 자동 감지.
   ③ 일일 미션 3종 — 날짜 키 시드(FNV-1a + mulberry32)로 결정적 로테이션
        슬롯 A(전투: 처치·던전 층·보스·포획) / 슬롯 B(오락실: 1판·1승·2판) / 슬롯 C(양육: 교감·알 부화·코인 모으기)
        track(eventKey, amount) 로 진행도 누적 → claim(id) / claimAll() → 안전 보상 지급
        CPL 준비 시 즉시 지급(코인·간식·부적·사탕·보석·티켓·알 부화) · 없으면 queue 에 보관 → CPL 생기면 flushQueue 자동 지급
        pendingCount() / pendingParts() → 메뉴 레드닷 배지 수
   ④ 상용 1톤 UI 시트 open() / close() — DESIGN-RULES 준수
        표면 #FAF8F4 완전 불투명 웜 크림 · 포인트 #1E5B52 딥틸 · border:0 · backdrop-filter:none · text-shadow:none
        터치 44px+ · tabular-nums · 플랫 × · 기존 3D/아트팩 비트맵 아이콘만 사용(단색 선 SVG 0)
        CPL_HAPTICS?.play('loot' | 'victory') · CPL_POP?.show(...) · CPL.UI.toast 안전 옵셔널 연동

   【index.html 1줄 통합】 (petland-v110.js 다음 줄)
     <script src="js/petland-retention.js?v=130"></script>

   【이벤트 연결 예시 — 호출만 하면 진행도·레드닷이 자동】
     몬스터 처치      → CPL_RETENTION.track('monsterKill', 1)
     오락실 시작/클리어 → CPL_RETENTION.track('minigamePlay', 1) · 승리 → track('minigameWin', 1)
     펫 간식·쓰다듬기 → CPL_RETENTION.track('petBond', 1)
     알 부화          → CPL_RETENTION.track('eggHatch', 1)
     던전 층 돌파     → CPL_RETENTION.track('dungeonFloor', 1) · 보스 → track('dungeonBoss', 1)
     야생 펫 포획     → CPL_RETENTION.track('petCatch', 1)
     코인 획득 n      → CPL_RETENTION.track('coinsEarned', n)
     메뉴 버튼        → onclick="CPL_RETENTION.open()" + 배지: CPL_RETENTION.pendingCount()
   --------------------------------------------------------------------------------------- */
(function (root) {
'use strict';
if (!root) return;
if (root.CPL_RETENTION && root.CPL_RETENTION.__installed) return; /* 중복 로드 멱등 */

var VERSION = '113';
var SCHEMA = 1;
var STORE_KEY = 'cpl-retention-v1';
var TZ_MS = 9 * 3600 * 1000;      /* Asia/Seoul — DST 없음 */
var DAY_MS = 86400000;
var HOUR_MS = 3600000;
var COMEBACK_T1_MS = 24 * HOUR_MS;
var COMEBACK_T2_MS = 72 * HOUR_MS;
var QUEUE_MAX = 60;
var HISTORY_MAX = 40;

/* ================================================================ 0) 날짜 · 시드 유틸 (Asia/Seoul) */
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function clock() {
  if (clockFn) { try { var v = +clockFn(); if (isFinite(v)) return v; } catch (e) {} }
  return Date.now();
}
var clockFn = null;
function toMs(t) {
  if (t == null) return clock();
  if (t instanceof Date) return t.getTime();
  var n = +t;
  return isFinite(n) ? n : clock();
}
function dateKey(t) {
  var ms = toMs(t);
  var d = new Date(ms + TZ_MS);
  return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
}
function validDate(k) {
  if (typeof k !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
  var p = k.split('-'); var y = +p[0], m = +p[1], d = +p[2];
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  var dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function dayIndex(k) {
  var p = String(k).split('-');
  return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY_MS);
}
function diffDays(a, b) { return dayIndex(b) - dayIndex(a); }
function hashStr(s) {
  var h = 2166136261 >>> 0;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function num(v, d, min, max) {
  var n = +v;
  if (!isFinite(n)) n = d;
  if (min != null && n < min) n = min;
  if (max != null && n > max) n = max;
  return n;
}
function intv(v, d, min, max) { return Math.floor(num(v, d, min, max)); }
function str(v, d) { return typeof v === 'string' ? v : d; }
function copyRewards(list) {
  var out = [];
  for (var i = 0; i < (list || []).length; i++) {
    var r = list[i]; if (!r) continue;
    var c = { type: r.type, amount: r.amount };
    if (r.rare) c.rare = true;
    out.push(c);
  }
  return out;
}

/* ================================================================ 1) 보상 카탈로그 · 출석 · 복귀 · 미션 정의 */
var REWARD_META = {
  coins:         { short: '코인',     label: '코인',          unit: '개', icon: 'assets/icons/chibi/128/coin.png?v=130' },
  snacks:        { short: '간식',     label: '펫 간식',       unit: '개', icon: 'assets/icons/chibi/128/snack.png?v=130' },
  charms:        { short: '부적',     label: '수호 부적',     unit: '개', icon: 'assets/icons/chibi/128/barrier_shield.png?v=130' },
  egg:           { short: '펫 알',    label: '신비한 펫 알',  unit: '개', icon: 'assets/icons/chibi/128/egg.png?v=130' },
  treats:        { short: '진화 사탕', label: '진화 사탕',    unit: '개', icon: 'assets/icons/chibi/128/evo_candy.png?v=130' },
  gems:          { short: '보석',     label: '보석',          unit: '개', icon: 'assets/icons/chibi/128/gem.png?v=130' },
  evoGold:       { short: '황금 사탕', label: '황금 진화 사탕', unit: '개', icon: 'assets/minigames/v100-extra/item-gold-evo-candy.png' },
  arcadeTickets: { short: '오락실권', label: '오락실 티켓',   unit: '장', icon: 'assets/icons/chibi/128/arcade_ticket.png?v=130' },
  gachaTickets:  { short: '뽑기권',   label: '뽑기권',        unit: '장', icon: 'assets/icons/chibi/128/gacha_ticket.png?v=130' },
  potions:       { short: '물약',     label: '회복 물약',     unit: '개', icon: 'assets/icons/chibi/128/potion.png?v=130' }
};
var REWARD_TYPES = Object.keys(REWARD_META);

var ATTENDANCE_REWARDS = [
  { day: 1, rewards: [{ type: 'coins', amount: 200 }] },
  { day: 2, rewards: [{ type: 'snacks', amount: 3 }] },
  { day: 3, rewards: [{ type: 'charms', amount: 2 }] },
  { day: 4, rewards: [{ type: 'coins', amount: 350 }, { type: 'snacks', amount: 2 }] },
  { day: 5, rewards: [{ type: 'egg', amount: 1 }] },
  { day: 6, rewards: [{ type: 'charms', amount: 2 }, { type: 'treats', amount: 2 }] },
  { day: 7, grand: true, rewards: [{ type: 'coins', amount: 1000 }, { type: 'gems', amount: 100 }, { type: 'evoGold', amount: 1 }, { type: 'egg', amount: 1, rare: true }] }
];

var COMEBACK = {
  t1: { tier: 1, hours: 24, title: '복귀 선물', sub: '24시간 만에 다시 만났어요!', icon: 'assets/artpack/extras/crown.webp', rewards: [{ type: 'coins', amount: 300 }, { type: 'snacks', amount: 2 }] },
  t2: { tier: 2, hours: 72, title: '장기 복귀 대선물', sub: '3일 만에 돌아왔어요!', icon: 'assets/ui/unified/u-aqua-egg-rainbow.webp', rewards: [{ type: 'coins', amount: 800 }, { type: 'gems', amount: 60 }, { type: 'evoGold', amount: 1 }, { type: 'charms', amount: 2 }] }
};

/* 미션 풀 — 슬롯마다 하루 1종 결정적 선택(슬롯 0=전투 · 1=오락실 · 2=양육) */
var MISSION_DEFS = [
  { id: 'kill_5',    slot: 0, eventKey: 'monsterKill',  title: '몬스터 5마리 처치',   desc: '야생 몬스터를 처치해요', target: 5,   rewards: [{ type: 'coins', amount: 120 }] },
  { id: 'kill_12',   slot: 0, eventKey: 'monsterKill',  title: '몬스터 12마리 처치',  desc: '오늘은 사냥의 날!',     target: 12,  rewards: [{ type: 'coins', amount: 240 }, { type: 'snacks', amount: 1 }] },
  { id: 'floor_1',   slot: 0, eventKey: 'dungeonFloor', title: '던전 1층 돌파',       desc: '던전의 층을 하나 깨요', target: 1,   rewards: [{ type: 'coins', amount: 200 }, { type: 'charms', amount: 1 }] },
  { id: 'catch_3',   slot: 0, eventKey: 'petCatch',     title: '야생 펫 3마리 포획',  desc: '새 친구를 맞아요',      target: 3,   rewards: [{ type: 'coins', amount: 160 }, { type: 'treats', amount: 1 }] },
  { id: 'boss_1',    slot: 0, eventKey: 'dungeonBoss',  title: '던전 보스 격파',      desc: '보스를 무찌르면 큰 보상', target: 1,  rewards: [{ type: 'coins', amount: 300 }, { type: 'gems', amount: 20 }] },

  { id: 'play_1',    slot: 1, eventKey: 'minigamePlay', title: '오락실 미니게임 1판', desc: '한 판만 즐겨봐요',      target: 1,   rewards: [{ type: 'coins', amount: 100 }, { type: 'arcadeTickets', amount: 1 }] },
  { id: 'win_1',     slot: 1, eventKey: 'minigameWin',  title: '오락실 미니게임 1승', desc: '오늘의 첫 승리를 챙겨요', target: 1,  rewards: [{ type: 'coins', amount: 180 }, { type: 'gachaTickets', amount: 1 }] },
  { id: 'play_2',    slot: 1, eventKey: 'minigamePlay', title: '오락실 미니게임 2판', desc: '두 판이면 더 신나요',   target: 2,   rewards: [{ type: 'coins', amount: 200 }, { type: 'arcadeTickets', amount: 2 }] },

  { id: 'bond_3',    slot: 2, eventKey: 'petBond',      title: '펫과 교감 3번',       desc: '간식 주기·쓰다듬기',    target: 3,   rewards: [{ type: 'snacks', amount: 2 }, { type: 'coins', amount: 80 }] },
  { id: 'bond_5',    slot: 2, eventKey: 'petBond',      title: '펫과 교감 5번',       desc: '오늘은 더 다정하게',    target: 5,   rewards: [{ type: 'snacks', amount: 3 }, { type: 'treats', amount: 1 }] },
  { id: 'hatch_1',   slot: 2, eventKey: 'eggHatch',     title: '펫 알 1개 부화',      desc: '새 식구를 만나요',      target: 1,   rewards: [{ type: 'treats', amount: 2 }, { type: 'coins', amount: 150 }] },
  { id: 'coins_200', slot: 2, eventKey: 'coinsEarned',  title: '코인 200개 모으기',   desc: '열심히 모아봐요',       target: 200, rewards: [{ type: 'snacks', amount: 2 }, { type: 'charms', amount: 1 }] }
];
var MISSION_BY_ID = Object.create(null); /* v129: 상속 키(toString·constructor·__proto__) 차단 */
var MISSION_SLOTS = [[], [], []];
(function () {
  for (var i = 0; i < MISSION_DEFS.length; i++) {
    var d = MISSION_DEFS[i];
    MISSION_BY_ID[d.id] = d;
    MISSION_SLOTS[d.slot].push(d.id);
  }
})();
function missionById(id) {
  if (typeof id !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(MISSION_BY_ID, id) ? MISSION_BY_ID[id] : null;
}
var EVENT_KEYS = ['monsterKill', 'minigamePlay', 'minigameWin', 'petBond', 'eggHatch', 'dungeonFloor', 'dungeonBoss', 'petCatch', 'coinsEarned'];

function rollMissions(key) {
  var seed = hashStr('cpl-ret-v113|' + key);
  var out = [];
  for (var si = 0; si < MISSION_SLOTS.length; si++) {
    var rnd = mulberry32((seed ^ Math.imul(0x9e3779b1, si + 1)) >>> 0);
    var pool = MISSION_SLOTS[si];
    var id = pool[Math.floor(rnd() * pool.length) % pool.length];
    out.push(MISSION_BY_ID[id]);
  }
  return out;
}

/* ================================================================ 2) 상태 · 저장소 (깨진 데이터 복구 · 예외 0) */
function defaultState() {
  return {
    v: SCHEMA,
    createdAt: 0,
    lastSeenAt: 0,
    lastActiveDate: '',
    attendance: { streak: 0, lastClaimDate: '', totalClaims: 0, cycle: 0 },
    comeback: { pendingTier: 0, episode: '', gapMs: 0, detectedAt: 0, claimedEpisodes: [] },
    missions: { date: '', ids: [], progress: {}, claimed: {}, claimedCount: 0 },
    queue: [],
    queueApplied: 0,
    lastClaimAt: 0,
    history: [],
    updatedAt: 0
  };
}
function sanitizeReward(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.type !== 'string' || REWARD_TYPES.indexOf(raw.type) < 0) return null;
  var amount = Math.max(1, Math.floor(num(raw.amount, 1, 1, 100000)));
  var r = { type: raw.type, amount: amount };
  if (raw.rare === true) r.rare = true;
  return r;
}
function sanitizeQueueEntry(e) {
  if (!e || typeof e !== 'object') return null;
  var r = sanitizeReward(e.reward);
  if (!r) return null;
  return { reward: r, source: str(e.source, '').slice(0, 60), at: num(e.at, 0, 0) };
}
function sanitize(raw) {
  try { return sanitizeInner(raw); } catch (e) { return defaultState(); }
}
function sanitizeInner(raw) {
  var s = defaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
  s.createdAt = num(raw.createdAt, 0, 0);
  s.lastSeenAt = num(raw.lastSeenAt, 0, 0);
  s.lastActiveDate = validDate(raw.lastActiveDate) ? raw.lastActiveDate : '';

  var a = raw.attendance && typeof raw.attendance === 'object' && !Array.isArray(raw.attendance) ? raw.attendance : {};
  s.attendance = {
    streak: intv(a.streak, 0, 0, 100000),
    lastClaimDate: validDate(a.lastClaimDate) ? a.lastClaimDate : '',
    totalClaims: intv(a.totalClaims, 0, 0, 10000000),
    cycle: intv(a.cycle, 0, 0, 100000)
  };
  if (!s.attendance.lastClaimDate) { s.attendance.streak = 0; s.attendance.cycle = 0; }

  var c = raw.comeback && typeof raw.comeback === 'object' && !Array.isArray(raw.comeback) ? raw.comeback : {};
  var eps = [];
  if (Array.isArray(c.claimedEpisodes)) {
    var epLimit = Math.min(c.claimedEpisodes.length, 200); /* v129: 과대 배열 순회 상한 */
    for (var i = 0; i < epLimit && eps.length < 20; i++) {
      if (typeof c.claimedEpisodes[i] === 'string' && c.claimedEpisodes[i]) eps.push(c.claimedEpisodes[i].slice(0, 80));
    }
  }
  s.comeback = {
    pendingTier: (c.pendingTier === 1 || c.pendingTier === 2) ? c.pendingTier : 0,
    episode: str(c.episode, '').slice(0, 80),
    gapMs: num(c.gapMs, 0, 0),
    detectedAt: num(c.detectedAt, 0, 0),
    claimedEpisodes: eps
  };
  if (!s.comeback.pendingTier) { s.comeback.gapMs = 0; s.comeback.detectedAt = 0; }

  var m = raw.missions && typeof raw.missions === 'object' && !Array.isArray(raw.missions) ? raw.missions : {};
  var mdate = validDate(m.date) ? m.date : '';
  var ids = [];
  if (Array.isArray(m.ids)) {
    var idLimit = Math.min(m.ids.length, 16); /* v129: 과대 배열 순회 상한 */
    for (var j = 0; j < idLimit && ids.length < 3; j++) {
      var id = m.ids[j];
      var midDef = missionById(id);
      if (midDef && ids.indexOf(id) < 0) ids.push(id);
    }
  }
  var progress = {}; var claimed = {};
  if (ids.length === 3 && mdate) {
    var mp = (m.progress && typeof m.progress === 'object' && !Array.isArray(m.progress)) ? m.progress : {};
    var mc = (m.claimed && typeof m.claimed === 'object' && !Array.isArray(m.claimed)) ? m.claimed : {};
    for (var k = 0; k < ids.length; k++) {
      var def = missionById(ids[k]);
      if (!def) continue;
      progress[ids[k]] = intv(mp[ids[k]], 0, 0, def.target);
      if (mc[ids[k]] === true) claimed[ids[k]] = true;
    }
  } else { ids = []; mdate = ''; }
  s.missions = { date: mdate, ids: ids, progress: progress, claimed: claimed, claimedCount: intv(m.claimedCount, 0, 0, 10000000) };

  if (Array.isArray(raw.queue)) {
    var qLimit = Math.min(raw.queue.length, QUEUE_MAX * 4); /* v129: 과대 배열 순회 상한 */
    for (var q = 0; q < qLimit && s.queue.length < QUEUE_MAX; q++) {
      var e = sanitizeQueueEntry(raw.queue[q]);
      if (e) s.queue.push(e);
    }
  }
  s.queueApplied = intv(raw.queueApplied, 0, 0, 100000000);
  s.lastClaimAt = num(raw.lastClaimAt, 0, 0);
  if (Array.isArray(raw.history)) {
    /* v129: 끝 HISTORY_MAX 개만 순회(과대 history 배열 O(1) 상한) */
    var hStart = Math.max(0, raw.history.length - HISTORY_MAX);
    var hEnd = Math.min(raw.history.length, hStart + HISTORY_MAX);
    for (var h = hStart; h < hEnd; h++) {
      var item = raw.history[h];
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      var rs = [];
      if (Array.isArray(item.rewards)) { var rLimit = Math.min(item.rewards.length, 32); for (var x = 0; x < rLimit && rs.length < 8; x++) { var sr = sanitizeReward(item.rewards[x]); if (sr) rs.push(sr); } }
      s.history.push({ at: num(item.at, 0, 0), date: validDate(item.date) ? item.date : '', source: str(item.source, '').slice(0, 20), title: str(item.title, '').slice(0, 80), rewards: rs });
    }
    if (s.history.length > HISTORY_MAX) s.history = s.history.slice(-HISTORY_MAX);
  }
  s.updatedAt = num(raw.updatedAt, 0, 0);
  s.v = SCHEMA;
  return s;
}
function getStore() {
  try { return root.localStorage || null; } catch (e) { return null; }
}
var CORRUPT_KEY = 'cpl-retention-v1-corrupt'; /* v129: 깨진 원문 백업 키(전용 · 게임 세이브와 무관) */
var BACKUP_MAX = 120000;
var lastLoad = { state: 'empty', backedUp: false };
function backupCorrupt(st, raw, reason) {
  /* 다음 saveState 가 원문을 덮어쓰기 전에 원문을 보존 — 복구/문의 근거 유실 방지 */
  try {
    if (!st || typeof raw !== 'string' || !raw) return false;
    var prev = null; try { prev = st.getItem(CORRUPT_KEY); } catch (e) { prev = null; }
    if (prev && prev.indexOf(raw) >= 0) return true; /* 같은 원문은 한 번만 */
    var rec = JSON.stringify({ at: clock(), reason: reason || 'corrupt', len: raw.length, raw: raw.slice(0, BACKUP_MAX) });
    st.setItem(CORRUPT_KEY, rec);
    return true;
  } catch (e) { return false; }
}
function rawLooksLikeState(o) {
  return !!(o && typeof o === 'object' && !Array.isArray(o) &&
    ['v', 'createdAt', 'lastSeenAt', 'lastActiveDate', 'attendance', 'comeback', 'missions', 'queue', 'history', 'updatedAt', 'lastClaimAt', 'queueApplied']
      .some(function (k) { return Object.prototype.hasOwnProperty.call(o, k); }));
}
function loadState() {
  lastLoad = { state: 'empty', backedUp: false };
  var st = getStore();
  if (!st) return defaultState();
  try {
    var raw = st.getItem(STORE_KEY);
    if (!raw) return defaultState();
    var parsed = null, parseFailed = false;
    try { parsed = JSON.parse(raw); } catch (e) { parsed = null; parseFailed = true; }
    if (parseFailed || !rawLooksLikeState(parsed)) {
      /* 손상 JSON · 배열 · 인식 불가 객체 → 원문 백업 후 기본 상태로 복구 (예외 0) */
      var backed = backupCorrupt(st, raw, parseFailed ? 'json' : 'shape');
      lastLoad = { state: parseFailed ? 'corrupt-json' : 'corrupt-shape', backedUp: !!backed };
      return defaultState();
    }
    var s = sanitize(parsed);
    lastLoad = { state: 'ok', backedUp: false };
    return s;
  } catch (e) {
    lastLoad = { state: 'error', backedUp: false };
    return defaultState();
  }
}
function saveState(s) {
  if (!s || typeof s !== 'object') return false;
  try { s.updatedAt = clock(); } catch (e) {}
  var st = getStore();
  if (!st) return false;
  var text;
  try { text = JSON.stringify(s); } catch (e) { return false; } /* 직렬화 실패 시 저장본 무접촉 */
  if (typeof text !== 'string' || text.length < 2) return false;
  try { st.setItem(STORE_KEY, text); return true; } catch (e) { return false; }
}

var cur = null;
function syncMissions(s, key) {
  if (!validDate(key)) return s.missions;
  var m = s.missions;
  if (m.date === key && m.ids.length === 3) return m;
  if (m.date && key < m.date) return m; /* 기기 시계 되돌림 방어 — 진행 중 미션 유지 */
  var rolled = rollMissions(key);
  s.missions = { date: key, ids: rolled.map(function (d) { return d.id; }), progress: {}, claimed: {}, claimedCount: m.claimedCount || 0 };
  saveState(s);
  return s.missions;
}
function ensureState(now) {
  if (!cur) cur = loadState();
  syncMissions(cur, dateKey(now == null ? clock() : now));
  return cur;
}

/* ================================================================ 3) 안전 보상 지급 · 큐 · 이펙트 안전 옵셔널 */
function haptic(kind) {
  try { var H = root.CPL_HAPTICS; if (H && typeof H.play === 'function') H.play(kind || 'loot'); } catch (e) {}
}
function pop(text, sub, kind) {
  try {
    var P = root.CPL_POP; if (!P || typeof P.show !== 'function') return;
    var w = (root.innerWidth || 390) * 0.5, h = (root.innerHeight || 700) * 0.42;
    P.show(text, sub, kind || 'crit', w, h);
  } catch (e) {}
}
function toast(msg, cls) {
  try { var U = root.CPL && root.CPL.UI; if (U && typeof U.toast === 'function') U.toast(msg, cls || 'good'); } catch (e) {}
}
function rewardText(r) {
  var meta = r && REWARD_META[r.type]; if (!meta) return r ? String(r.type) : '';
  var suffix = r.type === 'egg' && r.rare ? ' (희귀+ 확정)' : '';
  return meta.label + suffix + ' ' + r.amount + meta.unit;
}
function compactReward(r) {
  var meta = r && REWARD_META[r.type]; if (!meta) return '';
  if (r.type === 'egg' && r.rare) return '희귀 알 ' + r.amount;
  return meta.short + ' ' + r.amount;
}
function summaryRewards(list) {
  var parts = [];
  for (var i = 0; i < (list || []).length; i++) parts.push(rewardText(list[i]));
  return parts.join(' + ');
}
function summaryCompact(list) {
  var parts = [];
  for (var i = 0; i < (list || []).length; i++) parts.push(compactReward(list[i]));
  return parts.join(' · ');
}
function pickEggPet(C, rarOrder) {
  var keys = [];
  var all = (C.PET_KEYS && C.PET_KEYS.length) ? C.PET_KEYS : ((C.PETS && Object.keys(C.PETS)) || []);
  for (var i = 0; i < all.length; i++) { if (!C.PETS || C.PETS[all[i]]) keys.push(all[i]); }
  if (!keys.length) return null;
  function matchRar(k) { var p = C.PETS && C.PETS[k]; return !rarOrder || (p && rarOrder.indexOf(p.rarity) >= 0); }
  function owned(k) {
    try { if (typeof C.hasPet === 'function') return !!C.hasPet(k); } catch (e) {}
    var cap = (C.game && C.game.captured) || [];
    for (var j = 0; j < cap.length; j++) if (cap[j] && cap[j].key === k) return true;
    return false;
  }
  var pool = [], i2;
  for (i2 = 0; i2 < keys.length; i2++) if (matchRar(keys[i2]) && !owned(keys[i2])) pool.push(keys[i2]);
  if (!pool.length) for (i2 = 0; i2 < keys.length; i2++) if (matchRar(keys[i2])) pool.push(keys[i2]);
  if (!pool.length) pool = keys;
  return pool[Math.floor(Math.random() * pool.length) % pool.length];
}
function applyReward(reward) {
  var C = root.CPL;
  if (!C || !C.game) return { applied: false, reason: 'no-cpl' };
  var r = sanitizeReward(reward);
  if (!r) return { applied: false, reason: 'invalid' };
  var g = C.game;
  var n = r.amount;
  var detail = '';
  try {
    switch (r.type) {
      case 'coins':
        g.coins = (+g.coins || 0) + n;
        try { if (typeof C.trackDaily === 'function') C.trackDaily('coinsEarned', n); else if (C.D && typeof C.D.trackDaily === 'function') C.D.trackDaily('coinsEarned', n); } catch (e) {}
        detail = '코인 +' + n; break;
      case 'snacks': g.snacks = (+g.snacks || 0) + n; detail = '펫 간식 +' + n; break;
      case 'charms': g.charms = (+g.charms || 0) + n; detail = '수호 부적 +' + n; break;
      case 'treats': g.treats = (+g.treats || 0) + n; detail = '진화 사탕 +' + n; break;
      case 'gems':
        g.shop = g.shop || {};
        g.shop.gems = (+g.shop.gems || 0) + n; detail = '보석 +' + n; break;
      case 'arcadeTickets':
        g.shop = g.shop || {};
        g.shop.tickets = (+g.shop.tickets || 0) + n; detail = '오락실 티켓 +' + n; break;
      case 'gachaTickets':
        g.arcade = g.arcade || {};
        g.arcade.tickets = (+g.arcade.tickets || 0) + n; detail = '뽑기권 +' + n; break;
      case 'evoGold': g.evoGold = (+g.evoGold || 0) + n; detail = '황금 진화 사탕 +' + n; break;
      case 'potions': g.potions = (+g.potions || 0) + n; detail = '회복 물약 +' + n; break;
      case 'egg': {
        if (typeof C.grantPet !== 'function') return { applied: false, reason: 'no-grantPet' };
        var keys = (C.PET_KEYS && C.PET_KEYS.length) ? C.PET_KEYS : ((C.PETS && Object.keys(C.PETS)) || []);
        if (!keys.length) return { applied: false, reason: 'no-pets' };
        var names = [];
        for (var i = 0; i < n; i++) {
          var key = pickEggPet(C, r.rare ? ['rare', 'legendary'] : null);
          if (!key) { g.treats = (+g.treats || 0) + 1; names.push('진화 사탕 +1'); continue; }
          var opt = { allowDup: true };
          try { if (typeof C.nextVariantColor === 'function') opt.color = C.nextVariantColor(key); } catch (e) {}
          var ent = C.grantPet(key, opt);
          var nm = (C.PETS && C.PETS[key] && C.PETS[key].ko) || key;
          var col = (opt.color && C.PET_COLOR_BY_ID && C.PET_COLOR_BY_ID[opt.color]) ? ' · ' + C.PET_COLOR_BY_ID[opt.color].ko : '';
          names.push(nm + col);
        }
        detail = '알 부화 → ' + names.join(', ');
        break;
      }
      default: return { applied: false, reason: 'unknown-type' };
    }
  } catch (e) { return { applied: false, reason: 'error' }; }
  try { if (typeof C.save === 'function') C.save(); } catch (e) {}
  try { if (C.UI && typeof C.UI.refreshHud === 'function') C.UI.refreshHud(); } catch (e) {}
  return { applied: true, detail: detail };
}

/* ================================================================ 4) 복귀 감지 · 접속 하트비트 */
/* v116(감사 3 B1): 자동 begin() 은 부트 D.load() 완료(D.app.started) 전에 flushQueue 를 돌리지 않는다 —
   기본 세이브에 보상을 적용했다가 실제 세이브로 덮이거나 기존 세이브를 덮어쓰는 위험 차단 */
var deferredFlushT = null;
function appStarted(){
  try { var C = root.CPL; return !!(C && C.app && C.app.started); } catch (e) { return false; }
}
function scheduleDeferredFlush(){
  if (appStarted()) { try { flushQueue(clock(), true); } catch (e) {} return; }
  if (deferredFlushT) return;
  (function wait(){
    deferredFlushT = setTimeout(function(){
      deferredFlushT = null;
      if (appStarted()) { try { flushQueue(clock(), true); } catch (e) {} return; }
      wait();
    }, 700);
  })();
}
function begin(t, fromAuto) {
  var now = toMs(t);
  var s = ensureState(now);
  var out = { tier: 0, pending: false, detected: false, first: (s.attendance.totalClaims || 0) === 0 };
  if (s.lastSeenAt > 0) {
    var gap = now - s.lastSeenAt;
    if (gap >= COMEBACK_T1_MS) {
      var prevDate = dateKey(s.lastSeenAt), today = dateKey(now);
      var episode = prevDate + '>' + today;
      var tier = gap >= COMEBACK_T2_MS ? 2 : 1;
      if (s.comeback.claimedEpisodes.indexOf(episode) < 0) {
        if (s.comeback.pendingTier > 0 && s.comeback.episode && s.comeback.episode !== episode) {
          /* 이전에 못 받은 복귀 선물이 있으면 더 높은 등급으로만 올려 두고, 회차는 하나만 유지 */
          if (tier > s.comeback.pendingTier) { s.comeback.pendingTier = tier; s.comeback.gapMs = gap; s.comeback.detectedAt = now; out.detected = true; }
        } else if (s.comeback.pendingTier === 0 || s.comeback.episode !== episode) {
          s.comeback.pendingTier = tier; s.comeback.episode = episode; s.comeback.gapMs = gap; s.comeback.detectedAt = now;
          out.detected = true;
        }
      }
    }
  }
  if (!s.createdAt) s.createdAt = now;
  /* v129: 기기 시계 되돌림 시 lastSeenAt 을 뒤로 당기지 않는다(복귀 보상 오판·기록 유실 방지) */
  if (!s.lastSeenAt || now > s.lastSeenAt) s.lastSeenAt = now;
  var bToday = dateKey(now);
  if (!s.lastActiveDate || bToday > s.lastActiveDate) s.lastActiveDate = bToday;
  saveState(s);
  try { if (fromAuto && !appStarted()) scheduleDeferredFlush(); else flushQueue(now, true); } catch (e) {}
  out.pending = s.comeback.pendingTier > 0;
  out.tier = s.comeback.pendingTier || 0;
  return out;
}
function touch(t) {
  var now = toMs(t);
  var s = ensureState(now);
  if (now > (s.lastSeenAt || 0)) s.lastSeenAt = now;
  var key = dateKey(now);
  if (!s.lastActiveDate || key > s.lastActiveDate) s.lastActiveDate = key;
  saveState(s);
  return { lastSeenAt: s.lastSeenAt };
}

/* ================================================================ 5) 보상 콜백 (CPL 즉시 지급 or 큐 보관) */
function grantReward(reward, opts) {
  var r = sanitizeReward(reward);
  if (!r) return { ok: false, reason: 'invalid' };
  opts = opts || {};
  var now = toMs(opts.now);
  var s = ensureState(now);
  if (typeof api.onGrant === 'function') {
    try {
      var hr = api.onGrant(r);
      if (hr === true || (hr && (hr.applied || hr.ok))) return { ok: true, applied: true, queued: false, detail: (hr && hr.detail) || '' };
    } catch (e) {}
  }
  var res = applyReward(r);
  if (res.applied) return { ok: true, applied: true, queued: false, detail: res.detail };
  s.queue.push({ reward: r, source: String(opts.source || '').slice(0, 60), at: clock() });
  if (s.queue.length > QUEUE_MAX) s.queue = s.queue.slice(-QUEUE_MAX);
  saveState(s);
  return { ok: true, applied: false, queued: true, reason: res.reason || 'no-cpl', detail: '' };
}
function grantList(rewards, source, now) {
  var applied = 0, queued = 0, details = [];
  for (var i = 0; i < (rewards || []).length; i++) {
    var g = grantReward(rewards[i], { source: source, now: now });
    if (g.applied) { applied++; if (g.detail) details.push(g.detail); }
    else if (g.queued) queued++;
  }
  return { applied: applied, queued: queued, details: details };
}
function flushQueue(t, silent) {
  var now = toMs(t);
  var s = ensureState(now);
  if (!s.queue.length) return { applied: 0, remaining: 0, details: [] };
  var rest = [], applied = 0, details = [];
  for (var i = 0; i < s.queue.length; i++) {
    var e = s.queue[i];
    var r = sanitizeReward(e && e.reward);
    if (!r) continue; /* 손상된 큐 항목은 버림 */
    var res = applyReward(r);
    if (res.applied) { applied++; if (res.detail) details.push(res.detail); }
    else rest.push(e);
  }
  if (applied || rest.length !== s.queue.length) {
    s.queue = rest;
    if (applied) s.queueApplied = (s.queueApplied || 0) + applied;
    saveState(s);
  }
  if (applied && !silent) {
    haptic('loot');
    pop('+' + applied + ' 보상', '보관함에서 지급', 'levelup');
    toast('밀린 보상 ' + applied + '개를 지급했어요!', 'good');
  }
  return { applied: applied, remaining: s.queue.length, details: details };
}
function pushHistory(s, now, source, title, rewards) {
  s.history.push({ at: now, date: dateKey(now), source: source, title: String(title || '').slice(0, 80), rewards: copyRewards(rewards) });
  if (s.history.length > HISTORY_MAX) s.history = s.history.slice(-HISTORY_MAX);
}

/* ================================================================ 6) 7일 출석 · 복귀 · 일일 미션 */
function attClaimable(s, today) {
  var last = s.attendance.lastClaimDate;
  return last !== today && !(last && today < last);
}
function claimAttendance(t, opts) {
  opts = opts || {};
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  var a = s.attendance;
  if (a.lastClaimDate === today) return { ok: false, reason: 'already', id: 'attendance', pending: pendingCount(now) };
  if (a.lastClaimDate && today < a.lastClaimDate) return { ok: false, reason: 'clock', id: 'attendance', pending: pendingCount(now) };
  var streak;
  if (a.lastClaimDate && diffDays(a.lastClaimDate, today) === 1) streak = (a.streak || 0) + 1;
  else streak = 1;
  if (streak < 1) streak = 1;
  var day = ((streak - 1) % 7) + 1;
  var cycle = Math.floor((streak - 1) / 7) + 1;
  var def = ATTENDANCE_REWARDS[day - 1];
  a.streak = streak; a.lastClaimDate = today; a.cycle = cycle; a.totalClaims = (a.totalClaims || 0) + 1;
  var grants = grantList(def.rewards, 'attendance-d' + day, now);
  pushHistory(s, now, 'attendance', 'DAY ' + day + ' 출석', def.rewards);
  s.lastClaimAt = now;
  saveState(s);
  if (!opts.silent) {
    haptic(def.grand ? 'victory' : 'loot');
    if (def.grand) pop('7일 대보상!', '연속 7일 출석', 'levelup');
    else pop('+' + compactReward(def.rewards[0]), 'DAY ' + day + ' 출석', 'crit');
    toast('DAY ' + day + ' 출석 보상: ' + summaryRewards(def.rewards), 'good');
  }
  return { ok: true, id: 'attendance', day: day, cycle: cycle, streak: streak, grand: !!def.grand, title: 'DAY ' + day + (def.grand ? ' 대보상' : ' 출석'), rewards: copyRewards(def.rewards), grant: grants, pending: pendingCount(now) };
}
function claimComeback(t, opts) {
  opts = opts || {};
  var now = toMs(t);
  var s = ensureState(now);
  var c = s.comeback;
  if (!c.pendingTier) return { ok: false, reason: 'none', id: 'comeback', pending: pendingCount(now) };
  var tier = c.pendingTier >= 2 ? 2 : 1;
  var def = tier === 2 ? COMEBACK.t2 : COMEBACK.t1;
  var ep = c.episode || (dateKey(s.lastSeenAt || now) + '>' + dateKey(now));
  if (c.claimedEpisodes.indexOf(ep) >= 0) {
    c.pendingTier = 0; c.gapMs = 0; c.detectedAt = 0; saveState(s);
    return { ok: false, reason: 'dup', id: 'comeback', pending: pendingCount(now) };
  }
  c.pendingTier = 0; c.gapMs = 0; c.detectedAt = 0; c.episode = ep;
  c.claimedEpisodes.push(ep);
  if (c.claimedEpisodes.length > 20) c.claimedEpisodes = c.claimedEpisodes.slice(-20);
  var grants = grantList(def.rewards, 'comeback-t' + tier, now);
  pushHistory(s, now, 'comeback', def.title, def.rewards);
  s.lastClaimAt = now;
  saveState(s);
  if (!opts.silent) {
    haptic('victory');
    pop(tier === 2 ? '복귀 대선물!' : '복귀 선물!', tier === 2 ? '3일 만의 귀환' : '다시 만났어요', 'levelup');
    toast(def.title + ': ' + summaryRewards(def.rewards), 'good');
  }
  return { ok: true, id: 'comeback', tier: tier, episode: ep, title: def.title, rewards: copyRewards(def.rewards), grant: grants, pending: pendingCount(now) };
}
function claimMission(id, t, opts) {
  opts = opts || {};
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  if (s.missions.date && today < s.missions.date) return { ok: false, reason: 'clock', id: id, pending: pendingCount(now) };
  syncMissions(s, today);
  var def = missionById(id);
  if (!def || s.missions.ids.indexOf(id) < 0) return { ok: false, reason: 'unknown', id: id, pending: pendingCount(now) };
  if (s.missions.claimed[id]) return { ok: false, reason: 'claimed', id: id, pending: pendingCount(now) };
  var prog = Math.max(0, Math.min(def.target, s.missions.progress[id] || 0));
  if (prog < def.target) return { ok: false, reason: 'progress', id: id, progress: prog, target: def.target, pending: pendingCount(now) };
  s.missions.claimed[id] = true;
  s.missions.claimedCount = (s.missions.claimedCount || 0) + 1;
  var grants = grantList(def.rewards, 'mission-' + id, now);
  pushHistory(s, now, 'mission', def.title, def.rewards);
  s.lastClaimAt = now;
  saveState(s);
  if (!opts.silent) {
    haptic('loot');
    pop('+' + compactReward(def.rewards[0]), '일일 미션 완료', 'crit');
    toast('미션 완료: ' + def.title + ' → ' + summaryRewards(def.rewards), 'good');
  }
  return { ok: true, id: id, title: def.title, rewards: copyRewards(def.rewards), grant: grants, pending: pendingCount(now) };
}
function claim(id, t) {
  var now = toMs(t);
  if (id === 'attendance' || id === 'att' || id === 'attendance-today') return claimAttendance(now);
  if (id === 'comeback') return claimComeback(now);
  return claimMission(id, now);
}
function claimAll(t) {
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  if (s.missions.date && today < s.missions.date) return { ok: false, reason: 'clock', count: 0, did: [], items: [], rewards: [], grant: { applied: 0, queued: 0, details: [] }, pending: pendingCount(now) };
  syncMissions(s, today);
  var did = [], items = [], allRewards = [], totals = { applied: 0, queued: 0, details: [] };
  function add(res) {
    if (!res || !res.ok) return;
    did.push(res.id);
    items.push({ id: res.id, title: res.title || '', day: res.day, tier: res.tier, rewards: res.rewards });
    for (var i = 0; i < (res.rewards || []).length; i++) allRewards.push(res.rewards[i]);
    if (res.grant) {
      totals.applied += res.grant.applied || 0; totals.queued += res.grant.queued || 0;
      for (var j = 0; j < (res.grant.details || []).length; j++) totals.details.push(res.grant.details[j]);
    }
  }
  add(claimAttendance(now, { silent: true }));
  add(claimComeback(now, { silent: true }));
  var ids = s.missions.ids.slice();
  for (var i = 0; i < ids.length; i++) add(claimMission(ids[i], now, { silent: true }));
  if (did.length) {
    haptic('victory');
    pop('+' + did.length + ' 보상', '모두 받기', 'levelup');
    toast('보상 ' + did.length + '개를 한 번에 받았어요!', 'good');
    saveState(s);
  }
  return { ok: did.length > 0, reason: did.length ? null : 'none', count: did.length, did: did, items: items, rewards: allRewards, grant: totals, pending: pendingCount(now) };
}
function pendingParts(t) {
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  var att = attClaimable(s, today) ? 1 : 0;
  var cb = s.comeback.pendingTier > 0 ? 1 : 0;
  var mis = 0;
  if (!(s.missions.date && today < s.missions.date)) {
    syncMissions(s, today);
    for (var i = 0; i < s.missions.ids.length; i++) {
      var id = s.missions.ids[i]; var d = missionById(id);
      if (d && !s.missions.claimed[id] && (s.missions.progress[id] || 0) >= d.target) mis++;
    }
  }
  return { attendance: att, comeback: cb, missions: mis, total: att + cb + mis };
}
function pendingCount(t) { return pendingParts(t).total; }

function attendanceState(t) {
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  var a = s.attendance;
  var claimedToday = a.lastClaimDate === today;
  var rollback = !!(a.lastClaimDate && today < a.lastClaimDate);
  var claimable = !claimedToday && !rollback;
  var nextStreak;
  if (claimedToday) nextStreak = a.streak || 1;
  else if (a.lastClaimDate && !rollback && diffDays(a.lastClaimDate, today) === 1) nextStreak = (a.streak || 0) + 1;
  else nextStreak = 1;
  if (nextStreak < 1) nextStreak = 1;
  var slotDay = ((nextStreak - 1) % 7) + 1;
  var cycle = Math.floor((nextStreak - 1) / 7) + 1;
  var days = [];
  for (var i = 0; i < ATTENDANCE_REWARDS.length; i++) {
    var r = ATTENDANCE_REWARDS[i];
    var st;
    if (rollback) st = 'locked';
    else if (claimedToday) st = r.day <= slotDay ? 'claimed' : 'locked';
    else st = r.day < slotDay ? 'claimed' : (r.day === slotDay ? 'today' : 'locked');
    days.push({ day: r.day, grand: !!r.grand, state: st, rewards: copyRewards(r.rewards) });
  }
  return {
    today: today, claimedToday: claimedToday, claimable: claimable, rollback: rollback,
    streak: a.streak || 0, nextStreak: nextStreak, day: slotDay, cycle: cycle,
    lastClaimDate: a.lastClaimDate || '', totalClaims: a.totalClaims || 0, days: days
  };
}
function comebackState(t) {
  var now = toMs(t);
  var s = ensureState(now);
  var c = s.comeback;
  var tier = c.pendingTier >= 2 ? 2 : 1;
  var def = c.pendingTier ? (tier === 2 ? COMEBACK.t2 : COMEBACK.t1) : null;
  return {
    pending: c.pendingTier > 0, tier: c.pendingTier || 0,
    title: def ? def.title : '', sub: def ? def.sub : '', icon: def ? def.icon : '',
    rewards: def ? copyRewards(def.rewards) : [],
    gapMs: c.gapMs || 0, gapHours: Math.floor((c.gapMs || 0) / HOUR_MS),
    episode: c.episode || '', claimedEpisodes: c.claimedEpisodes.slice(),
    tiers: { t1Hours: 24, t2Hours: 72 }
  };
}
function missions(t) {
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  var rollback = !!(s.missions.date && today < s.missions.date);
  syncMissions(s, today);
  var out = [];
  for (var i = 0; i < s.missions.ids.length; i++) {
    var id = s.missions.ids[i]; var def = missionById(id); if (!def) continue;
    var prog = Math.max(0, Math.min(def.target, s.missions.progress[id] || 0));
    var claimed = !!s.missions.claimed[id];
    out.push({
      id: id, slot: def.slot, eventKey: def.eventKey, title: def.title, desc: def.desc,
      target: def.target, progress: prog, claimed: claimed,
      claimable: !claimed && !rollback && prog >= def.target,
      progressPct: Math.min(100, Math.round((prog / def.target) * 100)),
      rewards: copyRewards(def.rewards)
    });
  }
  return out;
}
function track(eventKey, amount, t) {
  if (typeof eventKey !== 'string' || !eventKey) return { ok: false, changed: 0, ready: [], readyMissions: [] };
  var n = amount == null ? 1 : Math.floor(+amount);
  if (!isFinite(n) || n <= 0) return { ok: true, changed: 0, ready: [], readyMissions: [], pending: pendingCount(t) };
  var now = toMs(t);
  var s = ensureState(now);
  var today = dateKey(now);
  if (s.missions.date && today < s.missions.date) return { ok: true, changed: 0, ready: [], readyMissions: [], clock: true, pending: pendingCount(now) };
  syncMissions(s, today);
  var changed = 0, ready = [];
  for (var i = 0; i < s.missions.ids.length; i++) {
    var id = s.missions.ids[i]; var def = missionById(id); if (!def) continue;
    if (def.eventKey !== eventKey) continue;
    if (s.missions.claimed[id]) continue;
    var curv = Math.min(def.target, Math.max(0, s.missions.progress[id] || 0));
    if (curv >= def.target) continue;
    var nv = Math.min(def.target, curv + n);
    s.missions.progress[id] = nv; changed += (nv - curv);
    if (nv >= def.target) ready.push({ id: id, title: def.title, rewards: copyRewards(def.rewards) });
  }
  if (now > (s.lastSeenAt || 0)) s.lastSeenAt = now;
  if (!s.lastActiveDate || today > s.lastActiveDate) s.lastActiveDate = today;
  if (changed) saveState(s);
  if (ready.length) { haptic('loot'); toast('일일 미션 완료! 보상을 받아가세요', 'good'); }
  return { ok: true, changed: changed, ready: ready.map(function (r) { return r.id; }), readyMissions: ready, pending: pendingCount(now) };
}
function snapshot(t) {
  var now = toMs(t);
  var s = ensureState(now);
  return {
    today: dateKey(now), pending: pendingCount(now), pendingParts: pendingParts(now),
    attendance: attendanceState(now), comeback: comebackState(now), missions: missions(now),
    queue: s.queue.length, queueApplied: s.queueApplied || 0,
    lastSeenAt: s.lastSeenAt, lastActiveDate: s.lastActiveDate, createdAt: s.createdAt,
    totalClaims: s.attendance.totalClaims || 0, missionClaimedTotal: s.missions.claimedCount || 0
  };
}
function rotationFor(key) {
  if (!validDate(key)) return [];
  return rollMissions(key).map(function (d) { return { id: d.id, slot: d.slot, eventKey: d.eventKey, title: d.title, target: d.target, rewards: copyRewards(d.rewards) }; });
}

/* ================================================================ 7) 상용 1톤 UI 시트 (DESIGN-RULES) */
var doc = null;
try { doc = root.document || null; } catch (e) { doc = null; }
var overlay = null;

var CSS = [
  '#cplRetOverlay.cpl-ret-overlay{position:fixed;inset:0;z-index:400;margin:0;padding:0;background:rgba(18,26,24,.58);display:flex;align-items:flex-end;justify-content:center;border:0;backdrop-filter:none;-webkit-backdrop-filter:none;text-shadow:none;}',
  '#cplRetOverlay .cpl-ret-sheet{width:100%;max-width:460px;max-height:92vh;margin:0;background:#FAF8F4;color:#1F2933;border:0;border-radius:20px 20px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;text-shadow:none;font-family:inherit;font-size:14px;line-height:1.35;text-align:left;}',
  '#cplRetOverlay .cpl-ret-sheet *,#cplRetOverlay .cpl-ret-sheet *::before,#cplRetOverlay .cpl-ret-sheet *::after{box-sizing:border-box;border:0;text-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;}',
  '#cplRetOverlay button{font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;appearance:none;-webkit-appearance:none;background:transparent;color:inherit;margin:0;padding:0;border:0;text-shadow:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;-webkit-tap-highlight-color:transparent;}',
  '#cplRetOverlay button:focus-visible{outline:2px solid #1E5B52;outline-offset:2px;}',
  '#cplRetOverlay .cpl-ret-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 16px 10px;background:#FAF8F4;flex-shrink:0;}',
  '#cplRetOverlay .cpl-ret-titlewrap{min-width:0;display:flex;flex-direction:column;}',
  '#cplRetOverlay .cpl-ret-title{margin:0;font-size:19px;line-height:1.2;font-weight:800;color:#1F2933;letter-spacing:-.01em;}',
  '#cplRetOverlay .cpl-ret-sub{margin:4px 0 0;font-size:12px;line-height:1.3;color:#6E787C;}',
  '#cplRetOverlay .cpl-ret-close{min-width:44px;min-height:44px;width:44px;height:44px;padding:0;border:0;border-radius:12px;background:transparent;color:#1F2933;font-size:26px;line-height:1;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;}',
  '#cplRetOverlay .cpl-ret-close:active{background:#F3EFE8;}',
  '#cplRetOverlay .cpl-ret-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:2px 16px 10px;display:flex;flex-direction:column;gap:12px;}',
  '#cplRetOverlay .cpl-ret-card{margin:0;background:#F3EFE8;border:0;border-radius:16px;padding:14px;}',
  '#cplRetOverlay .cpl-ret-sec-title{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 0 10px;}',
  '#cplRetOverlay .cpl-ret-sec-title b{font-size:15px;font-weight:800;color:#1F2933;}',
  '#cplRetOverlay .cpl-ret-sec-title span{font-size:12px;color:#6E787C;text-align:right;}',
  '#cplRetOverlay .cpl-ret-num{font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1;}',
  '#cplRetOverlay .cpl-ret-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}',
  '#cplRetOverlay .cpl-ret-tile{background:#FAF8F4;border:0;border-radius:14px;padding:10px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:112px;text-align:center;}',
  '#cplRetOverlay .cpl-ret-tile.is-today,#cplRetOverlay .cpl-ret-tile.is-done{background:#E6F5F3;}',
  '#cplRetOverlay .cpl-ret-day{font-size:12px;font-weight:800;color:#6E787C;line-height:1.2;}',
  '#cplRetOverlay .cpl-ret-tile.is-today .cpl-ret-day,#cplRetOverlay .cpl-ret-tile.is-done .cpl-ret-day{color:#1E5B52;}',
  '#cplRetOverlay .cpl-ret-tile img{width:28px;height:28px;object-fit:contain;display:block;flex-shrink:0;}',
  '#cplRetOverlay .cpl-ret-rw{font-size:12px;font-weight:700;color:#1F2933;line-height:1.2;word-break:keep-all;}',
  '#cplRetOverlay .cpl-ret-tile.is-locked .cpl-ret-rw{color:#6E787C;font-weight:700;}',
  '#cplRetOverlay .cpl-ret-state{margin-top:auto;font-size:12px;font-weight:800;color:#1E5B52;line-height:1.2;min-height:16px;}',
  '#cplRetOverlay .cpl-ret-state.is-lock{color:#6E787C;font-weight:700;}',
  '#cplRetOverlay .cpl-ret-mini-btn{min-height:44px;width:100%;margin-top:auto;padding:0 6px;border-radius:12px;background:#1E5B52;color:#FAF8F4;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;}',
  '#cplRetOverlay .cpl-ret-mini-btn:active{background:#16453F;}',
  '#cplRetOverlay .cpl-ret-tile.day7{grid-column:1/-1;flex-direction:row;align-items:center;text-align:left;gap:10px;min-height:80px;padding:12px;}',
  '#cplRetOverlay .cpl-ret-tile.day7 img{width:38px;height:38px;}',
  '#cplRetOverlay .cpl-ret-d7txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}',
  '#cplRetOverlay .cpl-ret-d7txt .cpl-ret-state{margin-top:0;}',
  '#cplRetOverlay .cpl-ret-tile.day7 .cpl-ret-mini-btn,#cplRetOverlay .cpl-ret-tile.day7 .cpl-ret-state{width:auto;flex-shrink:0;margin-top:0;}',
  '#cplRetOverlay .cpl-ret-tile.day7 .cpl-ret-mini-btn{padding:0 16px;}',
  '#cplRetOverlay .cpl-ret-d7txt .cpl-ret-mini-btn{align-self:flex-start;width:auto;margin-top:4px;}',
  '#cplRetOverlay .cpl-ret-mlist{display:flex;flex-direction:column;gap:8px;}',
  '#cplRetOverlay .cpl-ret-mission{display:flex;align-items:center;gap:10px;background:#FAF8F4;border:0;border-radius:14px;padding:10px 10px 10px 12px;}',
  '#cplRetOverlay .cpl-ret-mmain{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px;}',
  '#cplRetOverlay .cpl-ret-mtitle{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
  '#cplRetOverlay .cpl-ret-mtitle b{font-size:14px;font-weight:800;color:#1F2933;line-height:1.25;}',
  '#cplRetOverlay .cpl-ret-mprog{font-size:12px;font-weight:800;color:#1E5B52;white-space:nowrap;}',
  '#cplRetOverlay .cpl-ret-bar{height:6px;border-radius:999px;background:#E4DFD5;overflow:hidden;}',
  '#cplRetOverlay .cpl-ret-bar i{display:block;height:100%;border-radius:999px;background:#1E5B52;}',
  '#cplRetOverlay .cpl-ret-mreward{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}',
  '#cplRetOverlay .cpl-ret-chip{display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:2px 7px 2px 4px;border-radius:999px;background:#F3EFE8;font-size:12px;font-weight:700;color:#1F2933;line-height:1.1;white-space:nowrap;}',
  '#cplRetOverlay .cpl-ret-chip img{width:18px;height:18px;object-fit:contain;display:block;flex-shrink:0;}',
  '#cplRetOverlay .cpl-ret-btn{min-height:44px;min-width:84px;padding:0 12px;border-radius:14px;background:#1E5B52;color:#FAF8F4;font-size:13px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;white-space:nowrap;}',
  '#cplRetOverlay .cpl-ret-btn:active{background:#16453F;}',
  '#cplRetOverlay .cpl-ret-btn.is-off{background:#E4DFD5;color:#6E787C;cursor:default;}',
  '#cplRetOverlay .cpl-ret-btn.is-done{background:#E6F5F3;color:#1E5B52;cursor:default;}',
  '#cplRetOverlay .cpl-ret-comeback{display:flex;align-items:center;gap:12px;background:#1E5B52;border:0;border-radius:16px;padding:14px;color:#FAF8F4;}',
  '#cplRetOverlay .cpl-ret-comeback img{width:44px;height:44px;object-fit:contain;display:block;flex-shrink:0;}',
  '#cplRetOverlay .cpl-ret-cbtxt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}',
  '#cplRetOverlay .cpl-ret-cbtxt b{font-size:15px;font-weight:800;color:#FAF8F4;line-height:1.25;}',
  '#cplRetOverlay .cpl-ret-cbtxt p{margin:0;font-size:12px;line-height:1.3;color:rgba(250,248,244,.8);}',
  '#cplRetOverlay .cpl-ret-cbrew{font-size:12px;font-weight:800;line-height:1.3;color:#FAF8F4;}',
  '#cplRetOverlay .cpl-ret-comeback .cpl-ret-btn{background:#FAF8F4;color:#1E5B52;}',
  '#cplRetOverlay .cpl-ret-comeback .cpl-ret-btn:active{background:#E6F5F3;}',
  '#cplRetOverlay .cpl-ret-foot{flex-shrink:0;display:flex;flex-direction:column;gap:6px;padding:10px 16px calc(12px + env(safe-area-inset-bottom,0px));background:#FAF8F4;}',
  '#cplRetOverlay .cpl-ret-all{width:100%;min-height:50px;border-radius:14px;background:#1E5B52;color:#FAF8F4;font-size:15px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px;}',
  '#cplRetOverlay .cpl-ret-all:active{background:#16453F;}',
  '#cplRetOverlay .cpl-ret-all.is-off{background:#E4DFD5;color:#6E787C;cursor:default;}',
  '#cplRetOverlay .cpl-ret-footnote{margin:0;font-size:12px;line-height:1.3;color:#6E787C;text-align:center;}'
].join('\n');

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
}
function iconImg(type) {
  var meta = REWARD_META[type]; if (!meta || !meta.icon) return '';
  return '<img src="' + esc(meta.icon) + '" alt="" draggable="false" loading="lazy">';
}
function injectStyle() {
  try {
    if (!doc) return;
    if (doc.getElementById('cpl-ret-style')) return;
    var head = doc.head || doc.getElementsByTagName('head')[0];
    if (!head) return;
    var st = doc.createElement('style');
    st.id = 'cpl-ret-style';
    st.type = 'text/css';
    st.appendChild(doc.createTextNode(CSS));
    head.appendChild(st);
  } catch (e) {}
}
function attTileHTML(d) {
  var def = ATTENDANCE_REWARDS[d.day - 1];
  var cls = 'cpl-ret-tile' + (d.grand ? ' day7' : '') + (d.state === 'today' ? ' is-today' : d.state === 'claimed' ? ' is-done' : ' is-locked');
  var icon = iconImg(def.rewards[0].type);
  var title = d.grand ? 'DAY 7 대보상' : 'DAY ' + d.day;
  var rw = summaryCompact(def.rewards);
  var state = '';
  if (d.state === 'today') state = '<button type="button" class="cpl-ret-mini-btn" data-ret-claim="attendance" aria-label="' + esc(title + ' 보상 받기') + '">받기</button>';
  else if (d.state === 'claimed') state = '<span class="cpl-ret-state">✓ 받음</span>';
  else state = '<span class="cpl-ret-state is-lock">잠김</span>';
  if (d.grand) {
    return '<div class="' + cls + '" data-day="' + d.day + '">' + icon +
      '<div class="cpl-ret-d7txt"><span class="cpl-ret-day">' + title + '</span><span class="cpl-ret-rw cpl-ret-num">' + esc(rw) + '</span>' + state + '</div>' +
      (d.state === 'today' ? '' : '') + '</div>';
  }
  return '<div class="' + cls + '" data-day="' + d.day + '">' + icon +
    '<span class="cpl-ret-day">' + title + '</span>' +
    '<span class="cpl-ret-rw cpl-ret-num">' + esc(rw) + '</span>' + state + '</div>';
}
function missionCardHTML(m) {
  var prog = Math.min(m.target, m.progress);
  var pct = Math.min(100, Math.round((prog / m.target) * 100));
  var btn;
  if (m.claimed) btn = '<span class="cpl-ret-btn is-done">✓ 받음</span>';
  else if (m.claimable) btn = '<button type="button" class="cpl-ret-btn" data-ret-claim="' + esc(m.id) + '" aria-label="' + esc(m.title + ' 보상 받기') + '">받기</button>';
  else btn = '<span class="cpl-ret-btn is-off">' + (prog > 0 ? '진행 중' : '도전') + '</span>';
  var chips = '';
  for (var i = 0; i < m.rewards.length; i++) {
    chips += '<span class="cpl-ret-chip">' + iconImg(m.rewards[i].type) + '<span class="cpl-ret-num">' + esc(compactReward(m.rewards[i])) + '</span></span>';
  }
  return '<div class="cpl-ret-mission' + (m.claimed ? ' is-done' : m.claimable ? ' is-ready' : '') + '" data-mid="' + esc(m.id) + '">' +
    '<div class="cpl-ret-mmain">' +
      '<div class="cpl-ret-mtitle"><b>' + esc(m.title) + '</b><span class="cpl-ret-mprog cpl-ret-num">' + prog + '/' + m.target + '</span></div>' +
      '<div class="cpl-ret-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="cpl-ret-mreward">' + chips + '</div>' +
    '</div>' + btn + '</div>';
}
function comebackHTML(cb) {
  var rw = summaryCompact(cb.rewards);
  return '<div class="cpl-ret-comeback" data-tier="' + cb.tier + '">' +
    (cb.icon ? '<img src="' + esc(cb.icon) + '" alt="" draggable="false">' : '') +
    '<div class="cpl-ret-cbtxt"><b>' + esc(cb.title) + '</b><p>' + esc(cb.sub) + '</p><span class="cpl-ret-cbrew cpl-ret-num">' + esc(rw) + '</span></div>' +
    '<button type="button" class="cpl-ret-btn" data-ret-claim="comeback" aria-label="' + esc(cb.title + ' 받기') + '">받기</button>' +
  '</div>';
}
function bodyHTML() {
  var now = clock();
  var cb = comebackState(now);
  var att = attendanceState(now);
  var ms = missions(now);
  var html = '';
  if (cb.pending) html += comebackHTML(cb);
  var streakNow = att.claimedToday ? att.streak : Math.max(0, att.nextStreak - 1);
  html += '<section class="cpl-ret-card" aria-label="7일 연속 출석">' +
    '<div class="cpl-ret-sec-title"><b>7일 연속 출석</b><span class="cpl-ret-num">' + (att.claimedToday ? '오늘 DAY ' + att.day + ' 완료' : '오늘 DAY ' + att.day + ' 차례') + ' · 연속 ' + streakNow + '일</span></div>' +
    '<div class="cpl-ret-grid">' + att.days.map(attTileHTML).join('') + '</div>' +
  '</section>';
  html += '<section class="cpl-ret-card" aria-label="오늘의 미션">' +
    '<div class="cpl-ret-sec-title"><b>오늘의 미션 3</b><span>매일 자정 새로 열려요</span></div>' +
    '<div class="cpl-ret-mlist">' + ms.map(missionCardHTML).join('') + '</div>' +
  '</section>';
  return html;
}
function render() {
  if (!isOpen()) return false;
  try {
    var body = doc.getElementById('cplRetBody');
    if (!body) return false;
    var sc = body.scrollTop || 0;
    body.innerHTML = bodyHTML();
    try { body.scrollTop = sc; } catch (e) {}
    var parts = pendingParts(clock());
    var allBtn = doc.getElementById('cplRetAll');
    var nEl = doc.getElementById('cplRetAllN');
    var note = doc.getElementById('cplRetNote');
    if (nEl) nEl.textContent = parts.total > 0 ? '(' + parts.total + ')' : '';
    if (allBtn) {
      allBtn.classList.toggle('is-off', parts.total === 0);
      allBtn.setAttribute('aria-disabled', parts.total === 0 ? 'true' : 'false');
    }
    if (note) note.textContent = parts.total > 0 ? '출석 · 복귀 · 미션 보상을 한 번에 받아요' : '오늘 받을 보상이 없어요 · 내일 다시 만나요!';
    return true;
  } catch (e) { return false; }
}
function upTo(node, test) {
  var n = node, guard = 0;
  while (n && n !== doc && guard++ < 40) {
    if (n.nodeType === 1 && test(n)) return n;
    n = n.parentNode;
  }
  return null;
}
function onOverlayClick(e) {
  try {
    var t = e && e.target;
    if (!t) return;
    if (t === overlay || (t.id === 'cplRetOverlay')) { close(); return; }
    var claimEl = upTo(t, function (n) { return n.hasAttribute && n.hasAttribute('data-ret-claim'); });
    if (claimEl) {
      var id = claimEl.getAttribute('data-ret-claim');
      var now = clock();
      if (id === 'attendance') claimAttendance(now);
      else if (id === 'comeback') claimComeback(now);
      else claim(id, now);
      render();
      return;
    }
    var allEl = upTo(t, function (n) { return n.id === 'cplRetAll'; });
    if (allEl) {
      var parts = pendingParts(clock());
      if (parts.total > 0) { claimAll(clock()); render(); }
      return;
    }
    var closeEl = upTo(t, function (n) { return n.id === 'cplRetClose'; });
    if (closeEl) { close(); return; }
  } catch (err) {}
}
function onKeyDown(e) {
  try { if (e && (e.key === 'Escape' || e.keyCode === 27)) close(); } catch (err) {}
}
function isOpen() {
  try { return !!(doc && doc.getElementById('cplRetOverlay')); } catch (e) { return false; }
}
function open(tab, t) {
  if (!doc || !doc.body) return false;
  try {
    begin(t);
    injectStyle();
    var existing = doc.getElementById('cplRetOverlay');
    if (existing) { overlay = existing; render(); return true; }
    var ov = doc.createElement('div');
    ov.id = 'cplRetOverlay';
    ov.className = 'cpl-ret-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', '출석 · 일일 미션');
    ov.innerHTML =
      '<div class="cpl-ret-sheet" id="cplRetSheet" role="document">' +
        '<div class="cpl-ret-head">' +
          '<div class="cpl-ret-titlewrap"><h2 class="cpl-ret-title">출석 · 일일 미션</h2><p class="cpl-ret-sub" id="cplRetSub">매일 출석하고 미션을 깨면 보상이 쏟아져요!</p></div>' +
          '<button type="button" class="cpl-ret-close" id="cplRetClose" aria-label="닫기">×</button>' +
        '</div>' +
        '<div class="cpl-ret-body" id="cplRetBody"></div>' +
        '<div class="cpl-ret-foot">' +
          '<button type="button" class="cpl-ret-all" id="cplRetAll"><span>모두 받기</span> <span id="cplRetAllN" class="cpl-ret-num"></span></button>' +
          '<p class="cpl-ret-footnote" id="cplRetNote"></p>' +
        '</div>' +
      '</div>';
    doc.body.appendChild(ov);
    overlay = ov;
    ov.addEventListener('click', onOverlayClick);
    if (doc.addEventListener) doc.addEventListener('keydown', onKeyDown);
    render();
    return true;
  } catch (e) {
    try { close(); } catch (er) {}
    return false;
  }
}
function close() {
  try { if (doc && doc.removeEventListener) doc.removeEventListener('keydown', onKeyDown); } catch (e) {}
  try {
    var el = overlay;
    if (!el || !el.parentNode) el = doc && doc.getElementById('cplRetOverlay');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  } catch (e) {}
  overlay = null;
  return true;
}

/* ================================================================ 8) 공개 API (window.CPL_RETENTION) */
var api = {
  __installed: true,
  VERSION: VERSION,
  SCHEMA: SCHEMA,
  STORE_KEY: STORE_KEY,
  REWARD_META: REWARD_META,
  DAY_REWARDS: ATTENDANCE_REWARDS,
  COMEBACK_REWARDS: COMEBACK,
  MISSION_DEFS: MISSION_DEFS,
  EVENT_KEYS: EVENT_KEYS,

  /* 접속 · 복귀 감지 */
  begin: begin, init: begin, touch: touch,
  /* 일일 미션 */
  track: track, claim: claim, claimAll: claimAll,
  claimAttendance: claimAttendance, claimComeback: claimComeback,
  missions: missions, getMissions: missions, rotationFor: rotationFor,
  pendingCount: pendingCount, pendingParts: pendingParts,
  /* 상태 */
  attendanceState: attendanceState, comebackState: comebackState, snapshot: snapshot, state: snapshot,
  /* 보상 */
  grantReward: grantReward, applyReward: applyReward, flushQueue: flushQueue,
  rewardLabel: rewardText,
  /* UI */
  open: open, close: close, isOpen: isOpen, refresh: render,
  /* 유틸 · 테스트 훅 */
  dateKey: dateKey,
  _now: clock,
  _setClock: function (fn) { clockFn = (typeof fn === 'function') ? fn : null; return true; },
  _reset: function (t) {
    try { close(); } catch (e) {}
    try { var st = getStore(); if (st) st.removeItem(STORE_KEY); } catch (e) {}
    cur = defaultState();
    return begin(t == null ? clock() : t);
  },
  _inspect: function () { return cur; },
  _loadInfo: function () { return { state: lastLoad.state, backedUp: lastLoad.backedUp, corruptKey: CORRUPT_KEY }; }
};

root.CPL_RETENTION = api;

/* 자동 시작 — 접속 시각 기록 + 복귀 감지 + 밀린 보상 지급 */
try { begin(clock(), true); } catch (e) {}
try {
  if (doc && doc.addEventListener) {
    doc.addEventListener('visibilitychange', function () { try { if (!doc.hidden) begin(clock(), true); } catch (e) {} });
  }
  if (root.addEventListener) {
    root.addEventListener('pagehide', function () { try { touch(clock()); } catch (e) {} });
  }
} catch (e) {}
try {
  if (typeof setTimeout === 'function') {
    setTimeout(function () { try { if (root.FANTASY && root.FANTASY.api) root.FANTASY.api.retention = api; } catch (e) {} }, 0);
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : globalThis);
