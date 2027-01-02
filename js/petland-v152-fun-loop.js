/* 🎉 v152 병렬 10 + v158 병렬 2 — 전 게임 재미 요소: 연속 콤보 피버 팝 · 오늘의 미니 3미션 · 깜짝 보물상자 · 7일 연속 출석 체크 보드 (window.FunLoop)
   ────────────────────────────────────────────────────────────────────────────────────────────
   독립 모듈 — 기존 JS/CSS/index.html 무접촉! (신규 js/petland-v152-fun-loop.js + style-v152-fun-loop.css + tests/v152-fun-loop.test.js)
   저장은 D.game.funLoop 하위 키만 사용한다. SAVE_KEY · SAVE_VERSION 불변(기존 세이브 스키마 무수정).
   CSS 는 installCss() 가 <link id="v152-fun-loop-css"> 로 스스로 주입한다.

   ■ 1) 연속 콤보 피버 팝 & 보너스
        · window 의 'cpl:combo' 이벤트(detail = 숫자 | {combo|count|n|chain|streak}) 또는 FunLoop.recordCombo(n) 을 감지.
        · 5 / 10 / 20 / 30 달성 시 황금 리워드 칩 팝: "5콤보! +10코인" · "10콤보 FEVER! +25코인" · "20콤보 FEVER! +50코인" · "30콤보 FEVER! +80코인"
        · 같은 콤보 체인 안에서 같은 마일스톤은 1회만 · 같은 마일스톤 재지급 방어(1.5초 디듀프) · 체인 리셋(n<=1 또는 n 감소 또는 2.6초 무입력) 시 새 체인.
        · 팝은 상단 안전 위치(세로: top 216px = 상단 HUD ≤208 아래 · 가로: hud 아래 76px) 중앙, 최대폭 calc(100vw - 208px) → 우측 미니 칩과 8px 이상 이격 · 중앙 3D 시야 무가림.
   ■ 2) 오늘의 미니 3미션 (라이트 재미 루프)
        · 하루 3개(전투/플레이 · 카페 · 소셜/보스)가 날짜별로 자동 회전 · D.game.funLoop.date 기준 매일 자동 리셋.
        · 진행은 실제 게임 훅을 감싸서 자동 기록:
            D.arcadeResult(승리) → 미니게임 클리어   /  W.wildState().kills 증가 → 야생 몹 처치 (pollWild)
            D.placeFurniture(place) → 가구 배치       /  W.cafeServeVisitor(ok) → 카페 대접
            W.cafeInteract(ok) → 펫 쓰다듬기·놀아주기 · 간식   /  D.dungeonBossReward → 보스 처치
            D.vipServe(done) → VIP 대접 완료   /  recordCombo(n>=10) → 10콤보 달성
          그 밖에 FunLoop.notify(type, n) / window 'cpl:visit' · 'cpl:heart' 이벤트로도 기록 가능(친구 집 방문 등 확장).
        · 완료 즉시 받기! 황금 칩 노출 → 탭 시 코인/간식 보상 + SfxJuice.upgrade() (0예외 가드 — 없거나 던져도 성공).
        · 평소에는 초경량 미니 칩 1개("미션 0/3")만 · 탭 시 100% 불투명 웜크림 카드 열림(3줄 + 받기! 버튼).
        · 우측 상단 도구(#hudTR)·좌측 카드(#hudTL)·모달과 0px²: 위치는 placeUI() 가 실측(hudTL/hudTR/toast/banner/actionCluster)으로 계산,
          자리가 없으면 겹치지 않고 숨긴다. 가로모드(vw>vh)에서는 좌상단 HUD 아래 왼쪽 모서리(left 8 · top 76)로 자동 전환.
   ■ 3) 깜짝 보물상자 이벤트 API rollSurpriseBox(source)
        · 미니게임 클리어(minigame 25%) · 보스 처치(boss 35%) · 집 방문 완료(visit 30%) · 야생(wild 20%) 확률 → 언제나 20~35%.
        · 당첨 시 +코인(30~80) 50% / +간식(1~3) 35% / +티켓(1) 15% 랜덤 보상 → D.game 반영 + D.save() + 팝.
        · 2번째 인자 { rng } 로 난수 주입 가능(테스트 결정론).
   ■ 4) v158 병렬 2 — 7일 연속 출석 체크 보드 (D.game.funLoop.attendance)
        · 1일 1회 수령 · 1~7일차 코인/간식/진화 사탕(treats) 보상 · 7일차 특별 보상(코인+간식+진화 사탕+황금 진화 사탕 1, 전용 연출).
        · 같은 날 중복 수령 완벽 차단(reason 'already') · 시계 역행 차단('clock') · 하루 건너뛰면 연속 리셋(1일차부터) · 7일 완주 후 다음 날 새 사이클(1일차).
        · 값은 D.game.funLoop.attendance = { v, streak, lastClaimDate, totalClaims, cycles, bestStreak } 에만 기록 · _preLoad 보호(_save 가드) 동일.
        · 미션 카드(#flCard) 안에 '오늘의 미션 | 출석 7일' 2탭 토글 — 기본 탭 '오늘의 미션' 100% 보존, 출석 탭에 4+3 보드.
        · 보상 수령 시 window.SfxJuice?.uiClick · upgrade 안전 호출(없거나 던져도 성공).
   ■ 표현 규칙 — 평면 라인원/스프라이트 0개(인라인 SVG 원 0 · 캔버스 2D 0), 치비 PNG 아이콘 + 100% 불투명 웜크림(#FFF9EF) · 딥틸(#0F766E/#0B5F59) · 골드(#F2C96B/#F4B63F) 1톤.

     공개 API — window.FunLoop (별칭 CPL.FunLoop · CPL.V152FunLoop)
       version · name · STYLE_ID · CSS_HREF · LAYOUT · COMBO_MILESTONES · SURPRISE_CHANCE · REWARD · POP_MS
       defaultFunLoop() · dateStr(ts?) · dayNumber(dateStr) · missionsFor(dateStr) · ensureState(now?) · missionViews(now?) · getMissions(now?) · state()
       recordCombo(n, opts?) · notify(type, n?, meta?, opts?) · report(별칭)
       claimMission(idOrIndex) · claimNext() · openCard(tab?) · closeCard() · toggleCard() · setTab(tab)
       ATTENDANCE_CYCLE(7) · ATTENDANCE_DAYS · defaultAttendance() · ensureAttendance(now?) · attendanceState(now?) · attendanceViews(now?) · claimAttendance(now?)
       rollSurpriseBox(source, opts?) · pollWild()
       chipRect(vw, vh, opt?) · popRect(vw, vh, opt?) · cardRect(vw, vh, opt?) · overlapArea(a, b) · resolveTop(o)
       installCss(doc?) · ensureDom() · updateUI() · placeUI() · bindEvents() · showPop(text, kind?, duration?) · hidePop() · tick(now?) · stop() · boot() · hookDataApi()
       stats (live) · _setClock(fn) · _resetClock()

     ■ 부팅 순서 안전장치 — 모듈 평가 시점에 즉시 hookDataApi() : D.load · D.defaultGame 래핑.
        게임이 D.load() 를 부르기 전(_preLoad)에는 절대 D.save() 하지 않는다 — 부트 순서상 D.game 이 아직 기본값이라
        먼저 저장하면 플레이어 세이브를 기본값으로 덮어쓰게 된다. D.load 래퍼가 _loaded=true 로 표시한 뒤에만 기록.
        D.defaultGame 래핑으로 base 에 funLoop 키가 생겨, petland-data D.load 의 `Object.keys(base)` 복사 루프가 funLoop 를 보존한다.
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var VERSION = 152;
var NAME = 'FunLoop';
var STYLE_ID = 'v152-fun-loop-css';
var CSS_HREF = 'style-v152-fun-loop.css?v=168';
var TICK_MS = 400;
var POP_MS = 1700;

var D = root.CPL = root.CPL || {};

/* ================================================================ 0) 상수 — style-v152-fun-loop.css 와 1:1 */
/* 미니 칩 기하(순수 계산용). right 12 · w 84 · h 28 · top 216(세로) / left 8 · top 76(가로) */
var LAYOUT = { chipW: 84, chipH: 28, right: 12, left: 8, top: 216, landTop: 76, gap: 8, popH: 32, cardW: 300, cardH: 214, popGapX: 104, shortH: 700 };

var COMBO_MILESTONES = [
  { at: 5,  coins: 10, label: '5콤보! +10코인',        fever: false },
  { at: 10, coins: 25, label: '10콤보 FEVER! +25코인',  fever: true },
  { at: 20, coins: 50, label: '20콤보 FEVER! +50코인',  fever: true },
  { at: 30, coins: 80, label: '30콤보 FEVER! +80코인',  fever: true }
];
var COMBO_RESET_MS = 2600;    /* 이 시간 동안 콤보 입력이 없으면 새 체인 */
var COMBO_DEDUPE_MS = 1500;   /* 같은 마일스톤 재지급 방어(이벤트·직접 호출 이중 공급 차단) */

/* 깜짝 보물상자 — 모든 확률 20~35% */
var SURPRISE_CHANCE = { minigame: 0.25, boss: 0.35, visit: 0.30, wild: 0.20, 'default': 0.20 };
var SURPRISE_ALIAS = {
  arcade: 'minigame', clear: 'minigame', minigameclear: 'minigame', game: 'minigame',
  dungeon: 'boss', bosskill: 'boss', kill: 'boss',
  house: 'visit', friend: 'visit', visithouse: 'visit', myhome: 'visit', home: 'visit',
  mob: 'wild', wildkill: 'wild', field: 'wild'
};
var REWARD = { coinMin: 30, coinMax: 80, snackMin: 1, snackMax: 3, ticketMin: 1, ticketMax: 1, coinCut: 0.50, snackCut: 0.85 };

/* v158 병렬 2 — 7일 연속 출석 체크 보드. 1일 1회 수령 · 1~7일차 코인/간식/진화 사탕 · 7일차 특별 보상 */
var ATTENDANCE_CYCLE = 7;
var ATTENDANCE_DAYS = [
  { day: 1, coins: 30,  snacks: 1, treats: 0, evoGold: 0, icon: 'coin',       main: '코인 30',  sub: '간식 1',      grand: false, pop: '출석 1일차! 코인 +30' },
  { day: 2, coins: 45,  snacks: 1, treats: 0, evoGold: 0, icon: 'coin',       main: '코인 45',  sub: '간식 1',      grand: false, pop: '출석 2일차! 코인 +45' },
  { day: 3, coins: 50,  snacks: 0, treats: 1, evoGold: 0, icon: 'evo_candy',  main: '코인 50',  sub: '사탕 1',      grand: false, pop: '출석 3일차! 코인 +50' },
  { day: 4, coins: 70,  snacks: 2, treats: 0, evoGold: 0, icon: 'coin',       main: '코인 70',  sub: '간식 2',      grand: false, pop: '출석 4일차! 코인 +70' },
  { day: 5, coins: 60,  snacks: 0, treats: 2, evoGold: 0, icon: 'evo_candy',  main: '사탕 2',   sub: '코인 60',     grand: false, pop: '출석 5일차! 사탕 +2' },
  { day: 6, coins: 100, snacks: 0, treats: 2, evoGold: 0, icon: 'evo_candy',  main: '코인 100', sub: '사탕 2',      grand: false, pop: '출석 6일차! 코인 +100' },
  { day: 7, coins: 150, snacks: 3, treats: 3, evoGold: 1, icon: 'gold_candy', main: '특별 보상', sub: '황금사탕 1', grand: true,  pop: '7일차 특별 보상!' }
];

/* 오늘의 미니 3미션 — 슬롯(play · cafe · social)별 풀, 날짜로 자동 회전 */
var MISSION_POOL = {
  play: [
    { id: 'clear3',  title: '미니게임 3판 클리어', short: '미니게임 3판', icon: 'arcade_machine', events: ['minigameClear'], goal: 3, reward: { coins: 70, snacks: 1 } },
    { id: 'wild3',   title: '야생 몹 3마리 처치',   short: '야생 몹 3마리', icon: 'sword',          events: ['wildKill'],      goal: 3, reward: { coins: 60, snacks: 1 } },
    { id: 'combo10', title: '한 번에 10콤보 달성',   short: '10콤보 달성',   icon: 'flame_hot',      events: ['combo10'],       goal: 1, reward: { coins: 60, snacks: 1 } }
  ],
  cafe: [
    { id: 'furnish1', title: '가구 1개 배치하기',    short: '가구 배치 1회', icon: 'furniture_gift', events: ['furnish'],    goal: 1, reward: { coins: 50, snacks: 1 } },
    { id: 'serve2',   title: '카페 손님 2명 대접하기', short: '카페 대접 2회', icon: 'cafe_cup',       events: ['cafeServe'],  goal: 2, reward: { coins: 65, snacks: 2 } }
  ],
  social: [
    { id: 'heart1', title: '펫 쓰다듬기(하트) 1회',   short: '펫 하트 1회',   icon: 'heart_hp',       events: ['heart'],      goal: 1, reward: { coins: 45, snacks: 1 } },
    { id: 'pet2',   title: '펫 놀아주기·간식 2회',   short: '펫 케어 2회',   icon: 'paw',            events: ['petCare'],    goal: 2, reward: { coins: 55, snacks: 1 } },
    { id: 'boss1',  title: '던전 보스 처치 1회',     short: '보스 처치 1회', icon: 'crown_rank',     events: ['bossKill'],   goal: 1, reward: { coins: 80, snacks: 2 } }
  ]
};
var NOTIFY_ALIAS = {
  minigame: 'minigameClear', arcade: 'minigameClear', clear: 'minigameClear', minigameclear: 'minigameClear',
  wild: 'wildKill', wildkill: 'wildKill', mob: 'wildKill',
  combo: 'combo10', combo10: 'combo10',
  furn: 'furnish', furniture: 'furnish', place: 'furnish',
  serve: 'cafeServe', cafeserve: 'cafeServe', cafe: 'cafeServe',
  pet: 'heart', heart: 'heart', petcare: 'petCare', care: 'petCare',
  boss: 'bossKill', bosskill: 'bossKill', dungeon: 'bossKill',
  vip: 'vipServe', vipsServe: 'vipServe', vips: 'vipServe', vipserve: 'vipServe',
  visit: 'visit', house: 'visit'
};

/* ================================================================ 1) 유틸 */
var _nowFn = function () { return Date.now(); };
function _now() { try { var t = _nowFn(); return isFinite(t) ? t : Date.now(); } catch (e) { return Date.now(); } }
function _num(v, d) { var n = +v; return isFinite(n) ? n : d; }
function _clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function _pad2(n) { return (n < 10 ? '0' : '') + n; }
function _esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
var _doc = function () { try { return root.document || null; } catch (e) { return null; } };
function _game() { try { return (D && D.game && typeof D.game === 'object') ? D.game : null; } catch (e) { return null; } }
/* 게임 부트 전(아직 D.load() 를 부르지 않은 상태)에는 절대 저장하지 않는다 — 부팅 순서상 D.game 은 아직 기본값이라
   여기서 save 하면 플레이어의 기존 세이브를 기본값으로 덮어쓴다. D.load 가 한 번이라도 호출된 뒤에만 기록한다. */
var _loaded = false;
function _preLoad() { return !_loaded && typeof D.load === 'function'; }
function _save() { try { if (_preLoad()) return false; if (D && typeof D.save === 'function') { D.save(); return true; } } catch (e) {} return false; }
function _refreshHud() { try { if (D && D.UI && typeof D.UI.refreshHud === 'function') D.UI.refreshHud(); } catch (e) {} }
function _chibi(id) { return 'assets/icons/chibi/128/' + id + '.png?v=168'; }

/* 로컬 날짜 문자열 YYYY-MM-DD (게임의 todayKey 규칙과 동일) */
function dateStr(ts) {
  var d;
  if (ts == null) d = new Date(_now());
  else if (typeof ts === 'object' && ts && typeof ts.getFullYear === 'function') d = ts;
  else d = new Date(ts);
  if (!d || !isFinite(d.getTime())) d = new Date(_now());
  return d.getFullYear() + '-' + _pad2(d.getMonth() + 1) + '-' + _pad2(d.getDate());
}
function dayNumber(dateStrIn) {
  var p = String(dateStrIn || '').split('-');
  var y = +p[0], m = +p[1], d = +p[2];
  if (!(y > 1970 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return 0;
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

/* ================================================================ 2) 상태 · 미션 정의 */
function defaultFunLoop() {
  return { v: 1, date: '', missions: [], bestCombo: 0, claimedTotal: 0, coinsTotal: 0, boxes: 0, attendance: defaultAttendance() };
}

function rewardLabel(r) {
  r = r || {};
  var parts = [];
  if (r.coins) parts.push('코인 +' + r.coins);
  if (r.snacks) parts.push('간식 +' + r.snacks);
  if (r.treats) parts.push('진화 사탕 +' + r.treats);
  if (r.evoGold) parts.push('황금 진화 사탕 +' + r.evoGold);
  return parts.join(' · ');
}
(function () { for (var i = 0; i < ATTENDANCE_DAYS.length; i++) ATTENDANCE_DAYS[i].label = rewardLabel(ATTENDANCE_DAYS[i]); })();

/* 7일 출석 상태 기본값 · 정규화 (D.game.funLoop.attendance 하위 키만) */
function defaultAttendance() {
  return { v: 1, streak: 0, lastClaimDate: '', totalClaims: 0, cycles: 0, bestStreak: 0 };
}
function _isDateStr(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && dayNumber(v) > 0; }
function _intIn(v, lo, hi, d) {
  var n = Math.floor(_num(v, d));
  if (!isFinite(n)) n = d;
  if (n < lo) n = lo;
  if (hi != null && n > hi) n = hi;
  return n;
}
/* 날짜 전환 동기화 — 하루 건너뛰면 연속 리셋 · 7일 완주 후 다음 날 새 사이클 · 시계 역행은 무변화(수령 차단) */
function syncAttendance(s, today) {
  var a = s.attendance, changed = false;
  if (!a || typeof a !== 'object' || Array.isArray(a)) { a = s.attendance = defaultAttendance(); changed = true; }
  if (typeof a.v !== 'number') { a.v = 1; changed = true; }
  if (!_isDateStr(a.lastClaimDate)) {
    if (a.lastClaimDate !== '') { a.lastClaimDate = ''; changed = true; }
    if (a.streak !== 0) { a.streak = 0; changed = true; }
  }
  var st = _intIn(a.streak, 0, ATTENDANCE_CYCLE, 0);
  if (st !== a.streak) { a.streak = st; changed = true; }
  var tc = _intIn(a.totalClaims, 0, null, 0);
  if (tc !== a.totalClaims) { a.totalClaims = tc; changed = true; }
  var cy = _intIn(a.cycles, 0, null, 0);
  if (cy !== a.cycles) { a.cycles = cy; changed = true; }
  var bs = _intIn(a.bestStreak, 0, ATTENDANCE_CYCLE, 0);
  if (bs !== a.bestStreak) { a.bestStreak = bs; changed = true; }
  if (a.lastClaimDate) {
    var diff = dayNumber(today) - dayNumber(a.lastClaimDate);
    if (diff >= 2 && a.streak !== 0) { a.streak = 0; changed = true; }
    else if (diff === 1 && a.streak >= ATTENDANCE_CYCLE) { a.streak = 0; changed = true; }
  }
  if (a.streak > a.bestStreak) { a.bestStreak = a.streak; changed = true; }
  return changed;
}

/* 날짜 → 오늘의 3미션 정의 (결정론적 자동 회전 · 풀 3×2×3 = 18조합, 36일 주기) */
function missionsFor(dateStrIn) {
  var n = dayNumber(dateStrIn);
  if (n < 0) n = 0;
  var play = MISSION_POOL.play[n % MISSION_POOL.play.length];
  var cafe = MISSION_POOL.cafe[Math.floor(n / 2) % MISSION_POOL.cafe.length];
  var social = MISSION_POOL.social[Math.floor(n / 3) % MISSION_POOL.social.length];
  var slots = [['play', play], ['cafe', cafe], ['social', social]];
  var out = [];
  for (var i = 0; i < slots.length; i++) {
    var kind = slots[i][0], def = slots[i][1];
    out.push({
      slot: i, kind: kind, id: def.id, title: def.title, short: def.short, icon: def.icon,
      events: def.events.slice(), goal: def.goal,
      reward: { coins: def.reward.coins, snacks: def.reward.snacks },
      rewardLabel: rewardLabel(def.reward)
    });
  }
  return out;
}

/* D.game.funLoop 보장 · date 가 오늘과 다르면 자동 리셋 */
function ensureState(now) {
  var g = _game(); if (!g) return null;
  var today = dateStr(now == null ? _now() : now);
  var s = g.funLoop;
  if (!s || typeof s !== 'object' || Array.isArray(s)) { s = g.funLoop = defaultFunLoop(); }
  if (typeof s.v !== 'number') s.v = 1;
  if (typeof s.date !== 'string') s.date = '';
  if (!isFinite(Number(s.bestCombo))) s.bestCombo = 0;
  if (!isFinite(Number(s.claimedTotal))) s.claimedTotal = 0;
  if (!isFinite(Number(s.coinsTotal))) s.coinsTotal = 0;
  if (!isFinite(Number(s.boxes))) s.boxes = 0;
  s.bestCombo = Math.max(0, Math.floor(Number(s.bestCombo) || 0));
  s.claimedTotal = Math.max(0, Math.floor(Number(s.claimedTotal) || 0));
  s.coinsTotal = Math.max(0, Math.floor(Number(s.coinsTotal) || 0));
  s.boxes = Math.max(0, Math.floor(Number(s.boxes) || 0));
  var attChanged = syncAttendance(s, today);
  var defs = missionsFor(today);
  if (s.date !== today) {
    s.date = today;
    s.missions = defs.map(function (d) { return { id: d.id, progress: 0, claimed: false }; });
    try { stats.resets++; } catch (e) {}
    _save();
    uiChanged = true;
    return { reset: true, s: s, today: today, attChanged: attChanged };
  }
  var old = Array.isArray(s.missions) ? s.missions : [];
  var byId = {};
  for (var i = 0; i < old.length; i++) { if (old[i] && typeof old[i] === 'object' && old[i].id) byId[old[i].id] = old[i]; }
  var changed = (old.length !== defs.length);
  var next = [];
  for (var j = 0; j < defs.length; j++) {
    var d = defs[j], m = byId[d.id];
    var p = m ? _clamp(Math.floor(_num(m.progress, 0)), 0, d.goal) : 0;
    var c = m ? !!m.claimed : false;
    if (!m || m.id !== d.id) changed = true;
    next.push({ id: d.id, progress: p, claimed: c });
  }
  if (changed) { s.missions = next; uiChanged = true; }
  if (attChanged) { uiChanged = true; _save(); }
  return { reset: false, s: s, today: today, attChanged: attChanged };
}

function missionViews(now) {
  var es = ensureState(now); if (!es || !es.s) return [];
  var s = es.s, defs = missionsFor(s.date), out = [];
  for (var i = 0; i < defs.length; i++) {
    var def = defs[i], m = s.missions[i] || { id: def.id, progress: 0, claimed: false };
    var progress = _clamp(Math.floor(_num(m.progress, 0)), 0, def.goal);
    var claimed = !!m.claimed;
    out.push({
      id: def.id, slot: i, kind: def.kind, title: def.title, short: def.short, icon: def.icon,
      goal: def.goal, progress: progress, claimed: claimed, done: progress >= def.goal,
      reward: { coins: def.reward.coins, snacks: def.reward.snacks }, rewardLabel: def.rewardLabel
    });
  }
  return out;
}

function counts() {
  var v = missionViews();
  var claimed = 0, done = 0, claimable = 0;
  for (var i = 0; i < v.length; i++) { if (v[i].claimed) claimed++; if (v[i].done) done++; if (v[i].done && !v[i].claimed) claimable++; }
  return { total: v.length, claimed: claimed, done: done, claimable: claimable };
}

/* ================================================================ 3) 통계 · 소리 · 팝 상태 */
var stats = {
  booted: 0, comboGrants: 0, comboCoins: 0, missionClaims: 0, missionCoins: 0,
  missionSnacks: 0, boxesRolled: 0, boxesHit: 0, boxCoins: 0, boxSnacks: 0, boxTickets: 0,
  attendanceClaims: 0, attendanceCoins: 0, attendanceSnacks: 0, attendanceTreats: 0, attendanceEvoGold: 0,
  resets: 0, notifies: 0, popShows: 0, errors: 0
};
var comboRun = { count: 0, granted: {}, lastAt: -1e9, lastGrantAt: {} };
var pop = { on: false, text: '', kind: 'reward', until: 0, queue: [], shows: 0 };
var uiChanged = true;
var place = { top: LAYOUT.top, visible: true };

function playSfx(kind) {
  try {
    var SJ = root.SfxJuice || (D && D.SfxJuice);
    if (SJ && typeof SJ[kind] === 'function') { SJ[kind](); return true; }
  } catch (e) { stats.errors++; }
  try {
    var GA = root.GameAudio;
    if (GA) {
      if (kind === 'upgrade') { if (typeof GA.levelup === 'function') { GA.levelup(); return true; } }
      if (typeof GA.coin === 'function') { GA.coin(); return true; }
    }
  } catch (e) { stats.errors++; }
  return false;
}

/* ================================================================ 4) 콤보 마일스톤 */
function grantCoins(amount, src) {
  var g = _game(); if (!g) return 0;
  var cur = Number(g.coins); if (!isFinite(cur)) cur = 0;
  g.coins = cur + amount;
  g.funLoop = g.funLoop && typeof g.funLoop === 'object' ? g.funLoop : defaultFunLoop();
  g.funLoop.coinsTotal = (Number(g.funLoop.coinsTotal) || 0) + amount;
  _save();
  return amount;
}

function recordCombo(n, opts) {
  opts = opts || {};
  var now = opts.now != null ? _num(opts.now, _now()) : _now();
  var v = (typeof n === 'string' && n.trim() !== '') ? Number(n) : n;
  if (typeof v !== 'number' || !isFinite(v)) return { ok: false, reason: 'invalid', n: n, granted: [], coins: 0, milestone: null };
  v = Math.floor(v);
  if (v <= 0) {
    comboRun.count = 0; comboRun.granted = {}; comboRun.lastAt = now;
    return { ok: true, n: 0, reset: true, newRun: true, granted: [], coins: 0, milestone: null, label: null };
  }
  var newRun = false;
  if (v <= 1) newRun = true;
  else if (v < comboRun.count) newRun = true;
  else if (now - comboRun.lastAt > COMBO_RESET_MS) newRun = true;
  if (newRun) comboRun.granted = {};
  comboRun.count = v; comboRun.lastAt = now;

  var g = _game();
  if (g) {
    var es = ensureState(now);
    if (es && es.s && v > es.s.bestCombo) { es.s.bestCombo = v; }
  }

  var got = [], coins = 0, last = null, skippedDedupe = 0;
  for (var i = 0; i < COMBO_MILESTONES.length; i++) {
    var ms = COMBO_MILESTONES[i];
    if (v < ms.at) continue;
    if (comboRun.granted[ms.at]) continue;
    var prev = comboRun.lastGrantAt[ms.at];
    comboRun.granted[ms.at] = true;
    if (prev != null && (now - prev) < COMBO_DEDUPE_MS) { skippedDedupe++; continue; }
    comboRun.lastGrantAt[ms.at] = now;
    got.push(ms.at); coins += ms.coins; last = ms;
    stats.comboGrants++;
  }
  if (last) {
    var coinsApplied = grantCoins(coins, 'combo');
    stats.comboCoins += coinsApplied;
    playSfx('upgrade');
    showPop(last.label, 'combo', POP_MS);
    coins = coinsApplied;
  }
  if (v >= 10) { try { notify('combo10', 1, { combo: v }, { silent: true }); } catch (e) {} }
  if (last) { try { updateUI(); placeUI(); } catch (e) {} }
  return { ok: true, n: v, reset: false, newRun: newRun, granted: got, coins: coins, milestone: last, label: last ? last.label : null, skippedDedupe: skippedDedupe };
}

function extractCount(d) {
  if (typeof d === 'number') return d;
  if (typeof d === 'string' && d.trim() !== '') { var s = Number(d); return isFinite(s) ? s : null; }
  if (d && typeof d === 'object') {
    var keys = ['combo', 'count', 'n', 'chain', 'streak', 'value'];
    for (var i = 0; i < keys.length; i++) {
      if (d[keys[i]] != null && isFinite(Number(d[keys[i]]))) return Number(d[keys[i]]);
    }
  }
  return null;
}
function onComboEvent(ev) {
  try {
    var d = ev && ev.detail;
    var n = extractCount(d);
    if (n != null) recordCombo(n, { source: 'event' });
  } catch (e) { stats.errors++; }
}
function onEventNotify(type) {
  return function (ev) {
    try {
      var d = ev && ev.detail;
      var n = extractCount(d);
      notify(type, (n != null && n > 0) ? n : 1, null, { silent: true });
    } catch (e) { stats.errors++; }
  };
}

/* ================================================================ 5) 미션 진행 · 수령 */
function normalizeType(type) {
  var t = String(type == null ? '' : type).trim();
  var lk = t.toLowerCase();
  if (NOTIFY_ALIAS[lk]) return NOTIFY_ALIAS[lk];
  if (NOTIFY_ALIAS[t]) return NOTIFY_ALIAS[t];
  var pool = ['minigameClear', 'wildKill', 'combo10', 'furnish', 'cafeServe', 'heart', 'petCare', 'bossKill', 'vipServe', 'visit'];
  for (var i = 0; i < pool.length; i++) if (pool[i].toLowerCase() === lk) return pool[i];
  return t;
}
function notify(type, amount, meta, opts) {
  opts = opts || {};
  try {
    stats.notifies++;
    var key = normalizeType(type);
    var amt = (amount == null) ? 1 : Math.floor(_num(amount, 1));
    if (amt <= 0) amt = 1;
    var es = ensureState();
    if (!es || !es.s) return { ok: false, reason: 'nostate', type: key, changed: [] };
    var s = es.s, defs = missionsFor(s.date), changed = [], newlyDone = false;
    for (var i = 0; i < defs.length; i++) {
      var def = defs[i], m = s.missions[i];
      if (!m || m.id !== def.id) continue;
      if (m.claimed) continue;
      if (def.events.indexOf(key) < 0) continue;
      if (m.progress >= def.goal) continue;
      var before = m.progress;
      m.progress = Math.min(def.goal, m.progress + amt);
      if (m.progress !== before) {
        var isDone = m.progress >= def.goal;
        changed.push({ id: def.id, from: before, to: m.progress, goal: def.goal, done: isDone });
        if (isDone) newlyDone = true;
      }
    }
    if (changed.length) {
      _save();
      uiChanged = true;
      if (newlyDone && !opts.silent) showPop('미션 완료! 받기!', 'mission', POP_MS);
      if (!opts.silent) { try { updateUI(); placeUI(); } catch (e) {} }
    }
    return { ok: true, type: key, changed: changed, newlyDone: newlyDone };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error', type: normalizeType(type), changed: [] }; }
}

function claimMission(idOrIndex) {
  try {
    var es = ensureState(); if (!es || !es.s) return { ok: false, reason: 'nostate' };
    var g = _game(), s = es.s, defs = missionsFor(s.date);
    var idx = -1;
    if (typeof idOrIndex === 'number') { idx = Math.floor(idOrIndex); }
    else { for (var i = 0; i < defs.length; i++) if (defs[i].id === idOrIndex) { idx = i; break; } }
    if (!(idx >= 0 && idx < defs.length)) return { ok: false, reason: 'no' };
    var def = defs[idx], m = s.missions[idx];
    if (!m || m.id !== def.id) return { ok: false, reason: 'mismatch' };
    if (m.claimed) return { ok: false, reason: 'claimed' };
    if (m.progress < def.goal) return { ok: false, reason: 'notDone', progress: m.progress, goal: def.goal };
    m.claimed = true;
    var reward = { coins: def.reward.coins || 0, snacks: def.reward.snacks || 0 };
    if (reward.coins) { var c = Number(g.coins); g.coins = (isFinite(c) ? c : 0) + reward.coins; }
    if (reward.snacks) { var sn = Number(g.snacks); g.snacks = (isFinite(sn) ? sn : 0) + reward.snacks; }
    s.claimedTotal = (Number(s.claimedTotal) || 0) + 1;
    s.coinsTotal = (Number(s.coinsTotal) || 0) + reward.coins;
    stats.missionClaims++;
    stats.missionCoins += reward.coins;
    stats.missionSnacks += reward.snacks;
    _save();
    _refreshHud();
    playSfx('upgrade');
    var label = '받기! 코인 +' + reward.coins + (reward.snacks ? ' · 간식 +' + reward.snacks : '');
    showPop(label, 'claim', POP_MS);
    uiChanged = true;
    try { updateUI(); placeUI(); } catch (e) {}
    return { ok: true, id: def.id, index: idx, reward: reward, label: label, claimed: counts().claimed, total: defs.length };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error' }; }
}

function claimNext() {
  try {
    var v = missionViews();
    for (var i = 0; i < v.length; i++) if (v[i].done && !v[i].claimed) return claimMission(i);
    return { ok: false, reason: 'none' };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error' }; }
}

/* ================================================================ 5b) v158 병렬 2 — 7일 연속 출석 체크 보드 */
function ensureAttendance(now) {
  try {
    var es = ensureState(now);
    if (!es || !es.s) return null;
    return es.s.attendance || null;
  } catch (e) { stats.errors++; return null; }
}

/* 출석 보드 뷰 — 1~7일차 각 셀 상태(done/today/locked) + 오늘 수령 가능 여부 */
function attendanceState(now) {
  try {
    var es = ensureState(now); if (!es || !es.s) return null;
    var a = es.s.attendance, today = es.today;
    var tn = dayNumber(today), ln = a.lastClaimDate ? dayNumber(a.lastClaimDate) : 0;
    var clockBlocked = !!(a.lastClaimDate && tn < ln);
    var claimedToday = (a.lastClaimDate === today);
    var canClaim = !clockBlocked && !claimedToday && a.streak < ATTENDANCE_CYCLE;
    var todayDay = canClaim ? a.streak + 1 : 0;
    var days = [];
    for (var i = 0; i < ATTENDANCE_DAYS.length; i++) {
      var d = ATTENDANCE_DAYS[i];
      var st = d.day <= a.streak ? 'done' : ((canClaim && d.day === todayDay) ? 'today' : 'locked');
      days.push({
        day: d.day, coins: d.coins, snacks: d.snacks, treats: d.treats, evoGold: d.evoGold,
        icon: d.icon, main: d.main, sub: d.sub, grand: !!d.grand, label: d.label, state: st
      });
    }
    return {
      date: today, streak: a.streak, bestStreak: a.bestStreak, totalClaims: a.totalClaims, cycles: a.cycles,
      lastClaimDate: a.lastClaimDate, claimedToday: claimedToday, clockBlocked: clockBlocked,
      canClaim: canClaim, claimable: canClaim, todayDay: todayDay, days: days
    };
  } catch (e) { stats.errors++; return null; }
}

function claimAttendance(now) {
  try {
    var es = ensureState(now == null ? _now() : now);
    if (!es || !es.s) return { ok: false, reason: 'nostate' };
    var g = _game(); if (!g) return { ok: false, reason: 'nostate' };
    var s = es.s, a = s.attendance, today = es.today;
    /* 중복 수령 완벽 차단 — 오늘 이미 받았으면 거절 */
    if (a.lastClaimDate === today) {
      return { ok: false, reason: 'already', day: a.streak, streak: a.streak, claimedToday: true, reward: null, coins: 0, label: null };
    }
    /* 시계 역행 방어 — 마지막 수령일보다 과거 날짜면 거절 */
    if (a.lastClaimDate && dayNumber(today) < dayNumber(a.lastClaimDate)) {
      return { ok: false, reason: 'clock', day: 0, streak: a.streak, claimedToday: false, reward: null, coins: 0, label: null };
    }
    if (a.streak >= ATTENDANCE_CYCLE) {
      return { ok: false, reason: 'cycleDone', day: a.streak, streak: a.streak, claimedToday: false, reward: null, coins: 0, label: null };
    }
    var day = a.streak + 1;
    var def = ATTENDANCE_DAYS[day - 1];
    var reward = { coins: def.coins || 0, snacks: def.snacks || 0, treats: def.treats || 0, evoGold: def.evoGold || 0 };
    if (reward.coins) { var c = Number(g.coins); g.coins = (isFinite(c) ? c : 0) + reward.coins; }
    if (reward.snacks) { var sn = Number(g.snacks); g.snacks = (isFinite(sn) ? sn : 0) + reward.snacks; }
    if (reward.treats) { var tr = Number(g.treats); g.treats = (isFinite(tr) ? tr : 0) + reward.treats; }
    if (reward.evoGold) { var eg = Number(g.evoGold); g.evoGold = (isFinite(eg) ? eg : 0) + reward.evoGold; }
    a.streak = day;
    a.lastClaimDate = today;
    a.totalClaims = (Number(a.totalClaims) || 0) + 1;
    if (a.streak > a.bestStreak) a.bestStreak = a.streak;
    if (day >= ATTENDANCE_CYCLE) a.cycles = (Number(a.cycles) || 0) + 1;
    stats.attendanceClaims++;
    stats.attendanceCoins += reward.coins;
    stats.attendanceSnacks += reward.snacks;
    stats.attendanceTreats += reward.treats;
    stats.attendanceEvoGold += reward.evoGold;
    _save();
    _refreshHud();
    playSfx('uiClick');
    playSfx('upgrade');
    var label = def.pop || ('출석 ' + day + '일차!');
    showPop(label, def.grand ? 'box' : 'claim', def.grand ? POP_MS + 500 : POP_MS);
    uiChanged = true;
    try { updateUI(); placeUI(); } catch (e) {}
    return {
      ok: true, day: day, grand: !!def.grand, reward: reward, rewardLabel: def.label, label: label,
      streak: a.streak, totalClaims: a.totalClaims, cycles: a.cycles, claimedToday: true,
      nextDay: day >= ATTENDANCE_CYCLE ? 1 : day + 1
    };
  } catch (e) { stats.errors++; return { ok: false, reason: 'error' }; }
}

/* ================================================================ 6) 깜짝 보물상자 */
function normalizeSource(src) {
  var lk = String(src == null ? '' : src).trim().toLowerCase();
  if (SURPRISE_CHANCE[lk] != null) return lk;
  if (SURPRISE_ALIAS[lk]) return SURPRISE_ALIAS[lk];
  return 'default';
}
function rollSurpriseBox(source, opts) {
  opts = opts || {};
  try {
    var key = normalizeSource(source);
    var chance = SURPRISE_CHANCE[key];
    var rng = (typeof opts.rng === 'function') ? opts.rng : Math.random;
    var roll = _num(rng(), 1); roll = _clamp(roll, 0, 1);
    stats.boxesRolled++;
    if (!(roll < chance)) return { hit: false, source: key, chance: chance, roll: roll, reward: null, label: null, applied: false };
    var kindRoll = _num(rng(), 0.999); kindRoll = _clamp(kindRoll, 0, 0.999999);
    var kind, amount, label;
    if (kindRoll < REWARD.coinCut) {
      kind = 'coin';
      var r3 = _clamp(_num(rng(), 0), 0, 0.999999);
      amount = REWARD.coinMin + Math.floor(r3 * (REWARD.coinMax - REWARD.coinMin + 1));
      label = '코인 +' + amount;
    } else if (kindRoll < REWARD.snackCut) {
      kind = 'snack';
      var r4 = _clamp(_num(rng(), 0), 0, 0.999999);
      amount = REWARD.snackMin + Math.floor(r4 * (REWARD.snackMax - REWARD.snackMin + 1));
      label = '간식 +' + amount;
    } else {
      kind = 'ticket'; amount = REWARD.ticketMin; label = '티켓 +' + amount;
    }
    var g = _game(), applied = false;
    if (g) {
      if (kind === 'coin') { var c = Number(g.coins); g.coins = (isFinite(c) ? c : 0) + amount; stats.boxCoins += amount; }
      else if (kind === 'snack') { var sn = Number(g.snacks); g.snacks = (isFinite(sn) ? sn : 0) + amount; stats.boxSnacks += amount; }
      else { if (!g.arcade || typeof g.arcade !== 'object') g.arcade = {}; var tk = Number(g.arcade.tickets); g.arcade.tickets = (isFinite(tk) ? tk : 0) + amount; stats.boxTickets += amount; }
      var es = ensureState();
      if (es && es.s) es.s.boxes = (Number(es.s.boxes) || 0) + 1;
      _save();
      _refreshHud();
      applied = true;
    }
    stats.boxesHit++;
    playSfx('upgrade');
    var full = '깜짝 보물상자! ' + label;
    showPop(full, 'box', POP_MS + 500);
    uiChanged = true;
    try { updateUI(); placeUI(); } catch (e) {}
    return { hit: true, source: key, chance: chance, roll: roll, reward: { kind: kind, amount: amount, label: label }, label: full, applied: applied };
  } catch (e) { stats.errors++; return { hit: false, source: 'default', chance: 0, roll: 1, reward: null, label: null, applied: false, error: true }; }
}

/* ================================================================ 7) 야생 몹 처치 폴링 (W.wildState().kills 증가분) */
var _lastWildKills = null;
function pollWild() {
  try {
    var W = D && D.W;
    if (!W || typeof W.wildState !== 'function') return { polled: false, delta: 0 };
    var st = W.wildState();
    if (!st || typeof st !== 'object') return { polled: false, delta: 0 };
    var kills = Math.max(0, Math.floor(_num(st.kills, 0)));
    if (_lastWildKills == null) { _lastWildKills = kills; return { polled: true, kills: kills, delta: 0, baseline: true }; }
    var delta = kills - _lastWildKills; _lastWildKills = kills;
    if (delta > 0) notify('wildKill', delta, { kills: kills });
    return { polled: true, kills: kills, delta: delta > 0 ? delta : 0 };
  } catch (e) { stats.errors++; return { polled: false, delta: 0, error: true }; }
}

/* ================================================================ 8) 순수 기하 — 0px² 검산용 (CSS 상수와 1:1) */
function isLandscapeWh(vw, vh) { return _num(vw, 390) > _num(vh, 844); }
function overlapArea(a, b) {
  if (!a || !b) return 0;
  var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  var h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return (w > 0 && h > 0) ? +(w * h).toFixed(2) : 0;
}
/* 미니 칩 사각형 — 세로: 우측 12 / top 216, 가로: 좌측 8 / top 76 */
function chipRect(vw, vh, opt) {
  vw = _num(vw, 390); vh = _num(vh, 844); opt = opt || {};
  var land = opt.land != null ? !!opt.land : isLandscapeWh(vw, vh);
  var top = opt.top != null ? _num(opt.top, 0) : (land ? LAYOUT.landTop : LAYOUT.top);
  if (land) return { x: LAYOUT.left, y: top, w: LAYOUT.chipW, h: LAYOUT.chipH, r: LAYOUT.left + LAYOUT.chipW, b: top + LAYOUT.chipH, anchor: 'left' };
  return { x: vw - LAYOUT.right - LAYOUT.chipW, y: top, w: LAYOUT.chipW, h: LAYOUT.chipH, r: vw - LAYOUT.right, b: top + LAYOUT.chipH, anchor: 'right' };
}
/* 리워드 팝 사각형 — 상단 중앙, 최대폭 calc(100vw - 2*(12+84+8)) = 100vw - 208 */
function popRect(vw, vh, opt) {
  vw = _num(vw, 390); vh = _num(vh, 844); opt = opt || {};
  var land = opt.land != null ? !!opt.land : isLandscapeWh(vw, vh);
  var top = opt.top != null ? _num(opt.top, 0) : (land ? LAYOUT.landTop : LAYOUT.top);
  var maxW = Math.max(0, vw - 2 * (LAYOUT.right + LAYOUT.chipW + LAYOUT.gap));
  var w = Math.min(opt.w != null ? _num(opt.w, maxW) : 170, maxW);
  var x = Math.round((vw - w) / 2);
  return { x: x, y: top, w: w, h: LAYOUT.popH, r: x + w, b: top + LAYOUT.popH };
}
/* 미션 카드 — 상단 중앙, width min(300, 100vw-24) */
function cardRect(vw, vh, opt) {
  vw = _num(vw, 390); vh = _num(vh, 844); opt = opt || {};
  var w = Math.min(LAYOUT.cardW, vw - 24);
  var x = Math.round((vw - w) / 2);
  var top = opt.top != null ? _num(opt.top, LAYOUT.top) : (isLandscapeWh(vw, vh) ? LAYOUT.landTop : LAYOUT.top);
  var maxTop = vh - 12 - LAYOUT.cardH;
  if (maxTop > 0 && top > maxTop) top = maxTop;
  return { x: x, y: top, w: w, h: LAYOUT.cardH, r: x + w, b: top + LAYOUT.cardH };
}
/* 실제 배치 top 계산 — 상단 HUD/토스트/배너 아래 +8, maxTop(액션 버튼/던전 배지)을 넘으면 visible=false */
function resolveTop(o) {
  o = o || {};
  var minTop = (o.minTop != null && isFinite(o.minTop)) ? _num(o.minTop, LAYOUT.top) : LAYOUT.top;
  var top = Math.max(minTop, _num(o.base, 0));
  if (o.hudBottom != null && isFinite(o.hudBottom) && o.hudBottom > 0) top = Math.max(top, Math.round(o.hudBottom) + LAYOUT.gap);
  if (o.toastBottom != null && isFinite(o.toastBottom) && o.toastBottom > 0) top = Math.max(top, Math.round(o.toastBottom) + LAYOUT.gap);
  if (o.bannerBottom != null && isFinite(o.bannerBottom) && o.bannerBottom > 0) top = Math.max(top, Math.round(o.bannerBottom) + LAYOUT.gap);
  if (o.extraBottom != null && isFinite(o.extraBottom) && o.extraBottom > 0) top = Math.max(top, Math.round(o.extraBottom) + LAYOUT.gap);
  var h = _num(o.h, LAYOUT.chipH);
  var maxTop = (o.maxTop != null && isFinite(o.maxTop)) ? _num(o.maxTop, 1e9) : 1e9;
  return { top: top, h: h, bottom: top + h, maxTop: maxTop, visible: (top + h) <= maxTop };
}

/* ================================================================ 9) 런타임 훅 (기존 파일 무접촉 — 함수 감싸기) */
function hasMarker(fn) {
  var n = 0;
  while (typeof fn === 'function' && n++ < 30) {
    if (fn.__v152fl) return true;
    fn = fn.__v152flOrig;
  }
  return false;
}
function hookOnce(obj, key, factory) {
  try {
    if (!obj || typeof obj[key] !== 'function') return false;
    var cur = obj[key];
    if (hasMarker(cur)) return true;
    var wrapped = factory(cur);
    wrapped.__v152fl = true;
    wrapped.__v152flOrig = cur;
    obj[key] = wrapped;
    return true;
  } catch (e) { stats.errors++; return false; }
}
function hookDataApi() {
  try {
    var W = D.W || (D.W = {});
    hookOnce(D, 'load', function (orig) {
      return function () {
        var ok = orig.apply(this, arguments);
        try {
          _loaded = true;
          if (D.game && typeof D.game === 'object' && (!D.game.funLoop || typeof D.game.funLoop !== 'object')) D.game.funLoop = defaultFunLoop();
        } catch (e) {}
        return ok;
      };
    });
    hookOnce(D, 'defaultGame', function (orig) {
      return function () {
        var g = orig.apply(this, arguments);
        try { if (g && typeof g === 'object' && (!g.funLoop || typeof g.funLoop !== 'object')) g.funLoop = defaultFunLoop(); } catch (e) {}
        return g;
      };
    });
    hookOnce(D, 'arcadeResult', function (orig) {
      return function (gameId, res) {
        var out = orig.apply(this, arguments);
        try {
          if (res && res.win) {
            notify('minigameClear', 1, { gameId: gameId });
            rollSurpriseBox('minigame');
          }
        } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(D, 'dungeonBossReward', function (orig) {
      return function (floor) {
        var out = orig.apply(this, arguments);
        try { notify('bossKill', 1, { floor: floor }); rollSurpriseBox('boss'); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(D, 'placeFurniture', function (orig) {
      return function (id) {
        var out = orig.apply(this, arguments);
        try { if (out && out.ok && out.action === 'place') notify('furnish', 1, { id: id }); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(D, 'vipServe', function (orig) {
      return function (dishId) {
        var out = orig.apply(this, arguments);
        try { if (out && out.ok && out.done) notify('vipServe', 1, { dishId: dishId }); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(W, 'cafeServeVisitor', function (orig) {
      return function (idx, opt) {
        var out = orig.apply(this, arguments);
        try { if (out && out.ok) notify('cafeServe', 1, { idx: idx }); } catch (e) { stats.errors++; }
        return out;
      };
    });
    hookOnce(W, 'cafeInteract', function (orig) {
      return function (uid, act) {
        var out = orig.apply(this, arguments);
        try { if (out && out.ok) notify(act === 'pet' ? 'heart' : 'petCare', 1, { act: act }); } catch (e) { stats.errors++; }
        return out;
      };
    });
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ================================================================ 10) CSS 주입 · DOM UI */
function installCss(doc) {
  try {
    doc = doc || _doc();
    if (!doc || !doc.head) return null;
    var ex = doc.getElementById(STYLE_ID) || (doc.querySelector ? doc.querySelector('link[data-v152-fl]') : null);
    if (ex) return ex;
    var link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.id = STYLE_ID;
    link.href = CSS_HREF;
    link.setAttribute('data-v152-fl', '1');
    doc.head.appendChild(link);
    return link;
  } catch (e) { stats.errors++; return null; }
}

var chipEl = null, popEl = null, popTxEl = null, popIcoEl = null, cardEl = null, cardBodyEl = null;
var cardOpen = false, domBound = false;
var cardTab = 'missions';   /* v158 병렬 2 — 'missions' | 'attendance' 2탭 */
var _lastCardKey = '';
var FL_OPEN_BODY_CLASS = 'v152-fl-open';   /* v159 병렬 1 — 카드 열림 중 body 클래스: 월드/미션 칩·말풍선 레이어 숨김(CSS) */

function setCardOpenClass(on) {
  try {
    var doc = _doc(); if (!doc || !doc.body || !doc.body.classList) return false;
    doc.body.classList.toggle(FL_OPEN_BODY_CLASS, !!on);
    return true;
  } catch (e) { stats.errors++; return false; }
}

var POP_ICON = { combo: 'flame_hot', claim: 'check_ok', box: 'chest_treasure', mission: 'sparkle_pop', reward: 'star_gold' };

function iconImg(id) {
  return '<img class="v152-fl-ico-img" src="' + _chibi(id) + '" alt="" draggable="false">';
}

function ensureDom() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    var host = doc.getElementById('hud') || doc.body;
    if (!chipEl || !chipEl.parentNode) {
      chipEl = doc.getElementById('flMini');
      if (!chipEl) {
        chipEl = doc.createElement('button');
        chipEl.type = 'button';
        chipEl.id = 'flMini';
        chipEl.className = 'v152-fl-chip v152-fl-mini';
        chipEl.setAttribute('aria-label', '오늘의 미션');
      }
      if (chipEl.parentNode !== host) host.appendChild(chipEl);
    }
    if (!popEl || !popEl.parentNode) {
      popEl = doc.getElementById('flPop');
      if (!popEl) {
        popEl = doc.createElement('div');
        popEl.id = 'flPop';
        popEl.className = 'v152-fl-pop';
        popEl.setAttribute('role', 'status');
        popEl.setAttribute('aria-live', 'polite');
        popEl.setAttribute('aria-hidden', 'true');
        popEl.innerHTML = '<img class="v152-fl-ico-img v152-fl-popico" src="' + _chibi('star_gold') + '" alt="" draggable="false"><b class="v152-fl-poptx"></b>';
      }
      if (popEl.parentNode !== host) host.appendChild(popEl);
    }
    if (!cardEl || !cardEl.parentNode) {
      cardEl = doc.getElementById('flCard');
      if (!cardEl) {
        cardEl = doc.createElement('div');
        cardEl.id = 'flCard';
        cardEl.className = 'v152-fl-card';
        cardEl.setAttribute('role', 'dialog');
        cardEl.setAttribute('aria-label', '오늘의 미션');
        cardEl.setAttribute('aria-hidden', 'true');
      }
      if (cardEl.parentNode !== host) host.appendChild(cardEl);
    }
    popTxEl = popEl ? popEl.querySelector('.v152-fl-poptx') : null;
    popIcoEl = popEl ? popEl.querySelector('.v152-fl-popico') : null;
    cardBodyEl = cardEl;
    bindDomEvents();
    return true;
  } catch (e) { stats.errors++; return false; }
}

function bindDomEvents() {
  try {
    var doc = _doc(); if (!doc || domBound) return;
    if (chipEl) {
      chipEl.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
        if (counts().claimable > 0) claimNext(); else toggleCard();
      });
    }
    if (cardEl) {
      cardEl.addEventListener('click', function (ev) {
        try {
          var t = ev.target;
          if (!t || !t.closest) return;
          var tb = t.closest('[data-fl-tab]');
          if (tb) { ev.preventDefault(); ev.stopPropagation(); setTab(tb.getAttribute('data-fl-tab')); return; }
          if (t.closest('[data-fl-att]')) { ev.preventDefault(); ev.stopPropagation(); claimAttendance(); return; }
          var cb = t.closest('[data-fl-claim]');
          if (cb) { ev.preventDefault(); ev.stopPropagation(); claimMission(cb.getAttribute('data-fl-claim')); return; }
          if (t.closest('#flClose')) { ev.preventDefault(); ev.stopPropagation(); closeCard(); }
        } catch (e) { stats.errors++; }
      });
    }
    doc.addEventListener('pointerdown', function (ev) {
      try {
        if (!cardOpen) return;
        var t = ev.target;
        if (t && t.closest && (t.closest('#flCard') || t.closest('#flMini'))) return;
        closeCard();
      } catch (e) {}
    }, true);
    doc.addEventListener('keydown', function (ev) {
      try { if (cardOpen && ev && (ev.key === 'Escape' || ev.key === 'Esc')) closeCard(); } catch (e) {}
    });
    domBound = true;
  } catch (e) { stats.errors++; }
}

function canShowUI() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    var cl = doc.body.classList;
    if (!cl || !cl.contains('mode-field')) return false;
    if (cl.contains('hud-edit')) return false;
    if (doc.querySelector && doc.querySelector('.v9-modal.open, .v9-modal[aria-hidden="false"], #arcadePlay.show, #arcadeResult.show, #hudMenu.open')) return false;
    var hud = doc.getElementById('hud');
    if (hud && hud.classList && hud.classList.contains('hidden')) return false;
    return true;
  } catch (e) { return false; }
}

function renderPop() {
  try {
    if (!popEl) return;
    if (popTxEl) popTxEl.textContent = pop.text;
    if (popIcoEl) popIcoEl.src = _chibi(POP_ICON[pop.kind] || POP_ICON.reward);
    if (pop.on) { popEl.classList.add('on'); popEl.setAttribute('aria-hidden', 'false'); }
    else { popEl.classList.remove('on'); popEl.setAttribute('aria-hidden', 'true'); }
  } catch (e) {}
}

function showPop(text, kind, duration) {
  try {
    var dur = (duration != null && duration > 0) ? duration : POP_MS;
    pop.text = String(text == null ? '' : text);
    pop.kind = kind || 'reward';
    pop.until = _now() + dur;
    pop.shows++; stats.popShows++;
    pop.on = true;
    if (popEl && canShowUI()) { try { placeUI(); } catch (e) {} renderPop(); }
    else if (popEl) {
      /* 모달/결과창 등으로 지금 못 보여주면 큐에 넣고 필드 복귀 시 표시 */
      pop.queue.push({ text: pop.text, kind: pop.kind, duration: dur });
      if (pop.queue.length > 4) pop.queue.shift();
      pop.on = false;
    } else if (!popEl) { /* DOM 없는 순수 샌드박스 — 상태만 기록 */ }
    return { text: pop.text, kind: pop.kind, until: pop.until };
  } catch (e) { stats.errors++; return { text: '', kind: '', until: 0 }; }
}
function hidePop() {
  pop.on = false;
  try { if (popEl) { popEl.classList.remove('on'); popEl.setAttribute('aria-hidden', 'true'); } } catch (e) {}
}

function chipTextNow() {
  var c = counts();
  if (c.claimable > 0) return '받기!';
  return '미션 ' + c.claimed + '/' + c.total;
}

function tabsHTML(av) {
  var dot = (av && av.canClaim) ? '<i class="v152-fl-tabdot" aria-hidden="true"></i>' : '';
  var onM = cardTab === 'missions', onA = cardTab === 'attendance';
  return '<div class="v152-fl-head">' +
      '<div class="v152-fl-tabs" role="tablist" aria-label="펀 루프">' +
        '<button type="button" class="v152-fl-tab' + (onM ? ' on' : '') + '" data-fl-tab="missions" role="tab" aria-selected="' + (onM ? 'true' : 'false') + '">오늘의 미션</button>' +
        '<button type="button" class="v152-fl-tab' + (onA ? ' on' : '') + '" data-fl-tab="attendance" role="tab" aria-selected="' + (onA ? 'true' : 'false') + '">출석 7일' + dot + '</button>' +
      '</div>' +
      /* v162(#68762·#68772): 닫기 ✕ 폰트 기호 금지 — 이 모듈의 규칙(인라인 SVG 0 · 치비 PNG만)에 맞춰 치비 close_x PNG */
      '<button type="button" class="v152-fl-x" id="flClose" aria-label="미션 카드 닫기">' + iconImg('close_x') + '</button>' +
    '</div>';
}

function cardHTML(views, av) {
  var rows = '';
  for (var i = 0; i < views.length; i++) {
    var v = views[i];
    var pct = Math.round(_clamp(v.progress / v.goal, 0, 1) * 100);
    var cls = v.claimed ? ' done' : (v.done ? ' ready' : '');
    var state;
    if (v.claimed) state = '<span class="v152-fl-state done">완료</span>';
    else if (v.done) state = '<button type="button" class="v152-fl-claimbtn" data-fl-claim="' + _esc(v.id) + '">받기!</button>';
    else state = '<span class="v152-fl-state">' + v.progress + '/' + v.goal + '</span>';
    rows +=
      '<div class="v152-fl-row' + cls + '" data-fl-id="' + _esc(v.id) + '">' +
        '<span class="v152-fl-ico" aria-hidden="true">' + iconImg(v.icon) + '</span>' +
        '<div class="v152-fl-mid">' +
          '<b class="v152-fl-title">' + _esc(v.title) + '</b>' +
          '<span class="v152-fl-sub">' + (v.claimed ? '보상 지급 완료' : _esc(v.rewardLabel)) + '</span>' +
          '<i class="v152-fl-bar" aria-hidden="true"><em style="width:' + pct + '%"></em></i>' +
        '</div>' +
        state +
      '</div>';
  }
  return tabsHTML(av) +
      '<div class="v152-fl-rows">' + rows + '</div>' +
      '<div class="v152-fl-foot">완료하면 <b>받기!</b> 로 코인 · 간식 보상</div>';
}

/* v158 병렬 2 — 7일 연속 출석 보드 (4+3 그리드 · 오늘 셀/버튼 수령 · 7일차 특별 보상) */
function attendanceHTML(av) {
  if (!av) av = attendanceState();
  if (!av) return '';
  var cells = '';
  for (var i = 0; i < av.days.length; i++) {
    var d = av.days[i];
    var cls = 'v152-fl-att-cell ' + (d.state === 'done' ? 'done' : (d.state === 'today' ? 'ready' : 'locked')) + (d.grand ? ' grand' : '');
    var inner =
      '<span class="v152-fl-att-day">' + d.day + '일차</span>' +
      '<span class="v152-fl-att-ico" aria-hidden="true">' + iconImg(d.icon) + '</span>' +
      '<b class="v152-fl-att-main">' + _esc(d.main) + '</b>' +
      '<span class="v152-fl-att-sub">' + _esc(d.sub) + '</span>';
    if (d.state === 'done') inner += '<span class="v152-fl-att-stamp" aria-hidden="true">' + iconImg('check_ok') + '</span>';
    var aria = _esc('출석 ' + d.day + '일차 — ' + d.label + (d.state === 'done' ? ' (수령 완료)' : (d.state === 'today' ? ' (오늘 받기)' : '')));
    if (d.state === 'today') cells += '<button type="button" class="' + cls + '" data-att-day="' + d.day + '" data-fl-att="claim" aria-label="' + aria + '">' + inner + '</button>';
    else cells += '<div class="' + cls + '" data-att-day="' + d.day + '" aria-label="' + aria + '">' + inner + '</div>';
  }
  var statusText;
  if (av.clockBlocked) statusText = '날짜 확인 필요';
  else if (av.claimedToday) statusText = av.streak >= ATTENDANCE_CYCLE ? '7일 완주!' : '오늘 출석 완료';
  else if (av.canClaim) statusText = '오늘 ' + av.todayDay + '일차';
  else statusText = '출석 준비';
  var foot;
  if (av.canClaim) {
    var dd = ATTENDANCE_DAYS[av.todayDay - 1];
    foot = '<button type="button" class="v152-fl-att-btn" data-fl-att="claim">' +
      iconImg(dd.icon) + '<span>' + (dd.grand ? '7일차 특별 보상 받기!' : '오늘 ' + av.todayDay + '일차 보상 받기!') + '</span></button>';
  } else if (av.claimedToday) {
    foot = '<div class="v152-fl-att-done">' + iconImg('check_ok') + '<span>' + (av.streak >= ATTENDANCE_CYCLE ? '7일 완주! 내일 1일차 새 사이클' : '내일 ' + (av.streak + 1) + '일차 보상 준비!') + '</span></div>';
  } else if (av.clockBlocked) {
    foot = '<div class="v152-fl-att-done">' + iconImg('timer_watch') + '<span>날짜가 바뀌면 다시 받을 수 있어요</span></div>';
  } else {
    foot = '<div class="v152-fl-att-done">' + iconImg('timer_watch') + '<span>오늘 보상 준비 중</span></div>';
  }
  return tabsHTML(av) +
    '<div class="v152-fl-att">' +
      '<div class="v152-fl-att-top">' +
        '<b class="v152-fl-att-streak">' + iconImg('timer_watch') + '<span>연속 <em>' + av.streak + '일</em> 출석</span></b>' +
        '<span class="v152-fl-att-status">' + _esc(statusText) + '</span>' +
      '</div>' +
      '<div class="v152-fl-att-grid">' + cells + '</div>' +
      '<div class="v152-fl-att-foot">' + foot + '</div>' +
    '</div>';
}

function updateUI() {
  try {
    if (!ensureDom()) return false;
    var v = missionViews();
    if (!v.length) return false;
    var c = counts();
    var claim = c.claimable > 0;
    var allDone = c.claimed >= c.total && c.total > 0;
    var txt = claim ? '받기!' : ('미션 ' + c.claimed + '/' + c.total);
    if (chipEl) {
      chipEl.classList.toggle('claim', claim);
      chipEl.classList.toggle('alldone', !claim && allDone);
      chipEl.setAttribute('aria-label', claim ? '오늘의 미션 보상 받기 — 받기!' : '오늘의 미션 — ' + txt);
      var icoId = claim ? 'chest_treasure' : (allDone ? 'check_ok' : 'target_aim');
      var key = txt + '|' + icoId + '|' + (claim ? 1 : 0);
      if (chipEl._v152flKey !== key) {
        chipEl._v152flKey = key;
        chipEl.innerHTML = iconImg(icoId) + '<b class="v152-fl-txt">' + _esc(txt) + '</b>';
      }
    }
    if (cardEl && cardOpen) {
      var av = attendanceState();
      var html = (cardTab === 'attendance') ? attendanceHTML(av) : cardHTML(v, av);
      if (_lastCardKey !== html) { _lastCardKey = html; cardEl.innerHTML = html; }
    }
    uiChanged = false;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function openCard(tab) {
  try {
    ensureState(); ensureDom();
    if (!cardEl) return false;
    if (tab === 'attendance' || tab === 'missions') cardTab = tab;
    cardOpen = true;
    _lastCardKey = '';
    setCardOpenClass(true);
    try { var W = root.W || D.W; if (W && typeof W.fairyHide === 'function') W.fairyHide(); } catch (e) {}
    updateUI();
    cardEl.classList.add('open');
    cardEl.setAttribute('aria-hidden', 'false');
    placeUI();
    playSfx('uiClick');
    return true;
  } catch (e) { stats.errors++; return false; }
}
function closeCard() {
  cardOpen = false;
  setCardOpenClass(false);
  try { if (cardEl) { cardEl.classList.remove('open'); cardEl.setAttribute('aria-hidden', 'true'); } } catch (e) {}
}
function toggleCard() { if (cardOpen) { closeCard(); return false; } return openCard(); }
/* 오늘의 미션 | 출석 7일 2탭 전환 */
function setTab(tab) {
  try {
    var nt = (tab === 'attendance') ? 'attendance' : 'missions';
    if (cardTab === nt) return cardTab;
    cardTab = nt; _lastCardKey = '';
    playSfx('uiClick');
    try { updateUI(); placeUI(); } catch (e) {}
    return cardTab;
  } catch (e) { stats.errors++; return cardTab; }
}

/* ---- 실측 배치: 상단 HUD·토스트·배너 아래 +8 · 액션 버튼/던전 배지 위로는 숨김 ---- */
function _rectOf(el) {
  try { if (!el || typeof el.getBoundingClientRect !== 'function') return null; var r = el.getBoundingClientRect(); if (!r || !(r.width > 1 || r.height > 1)) return null; return r; } catch (e) { return null; }
}
function placeUI() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return { top: LAYOUT.top, visible: true };
    var vw = _num(root.innerWidth, 390), vh = _num(root.innerHeight, 844);
    var land = vw > vh;
    var tl = _rectOf(doc.getElementById('hudTL'));
    var tr = _rectOf(doc.getElementById('hudTR'));
    var toastR = _rectOf(doc.getElementById('toastLayer'));
    var bn = doc.getElementById('fieldRaidBanner');
    var bnR = (bn && bn.classList && bn.classList.contains('on')) ? _rectOf(bn) : null;
    var fb = doc.getElementById('cplFtueBadge');
    var fbR = (fb && fb.classList && fb.classList.contains('on')) ? _rectOf(fb) : null;
    var ultR = _rectOf(doc.getElementById('btnUlt'));
    var acR = _rectOf(doc.getElementById('actionCluster'));
    var heroR = _rectOf(doc.getElementById('heroHud'));
    var dgbR = null;
    try { dgbR = doc.querySelector ? _rectOf(doc.querySelector('.v152-de-badge.show')) : null; } catch (e) {}
    var joyR = _rectOf(doc.getElementById('joyBase'));

    /* 1) 칩 */
    if (chipEl) chipEl.classList.toggle('v152-fl-left', land);
    var chipX1 = land ? LAYOUT.left : (vw - LAYOUT.right - LAYOUT.chipW);
    var chipX2 = chipX1 + LAYOUT.chipW;
    var hbChip = 0;
    if (tl) hbChip = Math.max(hbChip, tl.bottom);
    if (land) { if (heroR) hbChip = Math.max(hbChip, heroR.bottom); }   /* 가로: heroHud 는 #hudTL 밖 fixed 자식(46..68) — 따로 잰다 */
    if (!land && tr) hbChip = Math.max(hbChip, tr.bottom);
    var minTop = land ? LAYOUT.left : LAYOUT.top;
    var oChip = { base: minTop, minTop: minTop, h: LAYOUT.chipH };
    if (hbChip > 0) oChip.hudBottom = hbChip;
    if (toastR && toastR.right > chipX1 - LAYOUT.gap && toastR.left < chipX2 + LAYOUT.gap) oChip.toastBottom = toastR.bottom;
    if (bnR) oChip.bannerBottom = bnR.bottom;
    if (fbR) oChip.extraBottom = fbR.bottom;
    var maxTopChip = vh - 8;
    if (!land) {
      if (ultR) maxTopChip = Math.min(maxTopChip, ultR.top);
      if (acR) maxTopChip = Math.min(maxTopChip, acR.top);
      if (dgbR) maxTopChip = Math.min(maxTopChip, dgbR.top);
    } else {
      if (joyR && joyR.right > chipX1 - LAYOUT.gap && joyR.left < chipX2 + LAYOUT.gap) maxTopChip = Math.min(maxTopChip, joyR.top);
    }
    oChip.maxTop = maxTopChip - LAYOUT.gap;
    var resChip = resolveTop(oChip);
    if (land && resChip.top < LAYOUT.left) resChip.top = LAYOUT.left;

    /* 2) 팝 (상단 중앙) — 세로 제약은 화면 안까지만 */
    var hbPop = 0;
    if (tl) hbPop = Math.max(hbPop, tl.bottom);
    if (tr) hbPop = Math.max(hbPop, tr.bottom);
    if (land && heroR) hbPop = Math.max(hbPop, heroR.bottom);
    var oPop = { base: minTop, minTop: minTop, h: LAYOUT.popH, maxTop: vh - 4 };
    if (hbPop > 0) oPop.hudBottom = hbPop;
    if (toastR) oPop.toastBottom = toastR.bottom;
    if (bnR) oPop.bannerBottom = bnR.bottom;
    if (fbR) oPop.extraBottom = fbR.bottom;
    var resPop = resolveTop(oPop);

    try {
      /* v161 병렬 1 — CSS 기본값이 html body 에 선언돼 있어 documentElement(html) 에 넣은 값은 body 선언에 진다.
         실제 상속 기준인 doc.body 에 설정해야 세로/가로 실측 top(가로 76px 등)이 --v152-fl-top · --v152-fl-pop-top 에 반영된다. */
      var de = doc.body || doc.documentElement;
      if (de && de.style && typeof de.style.setProperty === 'function') {
        de.style.setProperty('--v152-fl-top', Math.round(resChip.visible ? resChip.top : Math.max(minTop, resChip.top)) + 'px');
        de.style.setProperty('--v152-fl-pop-top', Math.round(resPop.top) + 'px');
      }
    } catch (e) {}

    /* 3) 카드 — 화면 안에 들어오도록 top 보정 */
    var cardTopOut = null;
    if (cardEl) {
      var cTop = Math.max(minTop, resChip.top);
      var cardH = _num(cardEl.offsetHeight, 0);   /* 실제 렌더 높이(열림 중) — 없으면 기본값 */
      /* v160 병렬 1 — 짧은 세로(360×640 · 360×600 · 375×667 등 ≤ shortH):
         CSS 컴팩트 카드를 상단 HUD 실측 바로 아래로 당기고, 남은 하단 조작(공격·스킬1·회피·조이스틱) 위로 bottom 을 보정해 0px².
         (하단 보조 버튼 #btnUlt/#btnSkill2/#btnSkill3/#btnJump 는 카드 열림 중 CSS 가 숨김 → _rectOf 가 null) */
      if (!land && vh <= LAYOUT.shortH) {
        var hudB = 0;
        if (tl) hudB = Math.max(hudB, tl.bottom);
        if (tr) hudB = Math.max(hudB, tr.bottom);
        var cBase = Math.max(8, Math.min(minTop, hudB > 0 ? hudB + LAYOUT.gap : minTop));
        cTop = cBase;
        var bTop = vh;
        var ctrl = ['btnAttack', 'btnSkill', 'btnDodge', 'btnContext', 'joyBase'];
        for (var ci = 0; ci < ctrl.length; ci++) {
          var cR = _rectOf(doc.getElementById(ctrl[ci]));
          if (cR && cR.top < bTop) bTop = cR.top;
        }
        if (cardH > 0 && bTop < vh) {
          var maxB = bTop - LAYOUT.gap;
          if (cTop + cardH > maxB) cTop = Math.max(cBase, maxB - cardH);
        }
      }
      var lim = vh - 12 - (cardH > 0 ? cardH : LAYOUT.cardH);
      if (lim > minTop && cTop > lim) cTop = lim;
      try { cardEl.style.setProperty('--v152-fl-card-top', Math.round(cTop) + 'px'); } catch (e) {}
      cardTopOut = Math.round(cTop);
    }

    try { if (chipEl) chipEl.classList.toggle('v152-fl-off', !resChip.visible); } catch (e) {}
    try { if (popEl) popEl.classList.toggle('v152-fl-off', !resPop.visible); } catch (e) {}
    place.top = resChip.top; place.visible = resChip.visible; place.popTop = resPop.top; place.land = land;
    if (cardTopOut != null) place.cardTop = cardTopOut;
    return { top: resChip.top, visible: resChip.visible, popTop: resPop.top, land: land, cardTop: cardTopOut };
  } catch (e) { stats.errors++; return { top: LAYOUT.top, visible: true }; }
}

/* ================================================================ 11) 이벤트 · 틱 · 부팅 */
var evtBound = false, timerId = null, timerStarted = false;
function bindEvents() {
  try {
    if (evtBound || !root.addEventListener) return;
    root.addEventListener('cpl:combo', onComboEvent);
    root.addEventListener('cpl:visit', onEventNotify('visit'));
    root.addEventListener('cpl:heart', onEventNotify('heart'));
    evtBound = true;
  } catch (e) { stats.errors++; }
}

function tick(now) {
  try {
    now = now == null ? _now() : now;
    ensureState(now);
    pollWild();
    if (pop.on && now >= pop.until) { hidePop(); }
    if (!pop.on && pop.queue.length && canShowUI()) {
      var q = pop.queue.shift();
      pop.text = q.text; pop.kind = q.kind; pop.until = now + (q.duration > 0 ? q.duration : POP_MS); pop.on = true;
      renderPop();
    }
    if (cardOpen && !canShowUI()) closeCard();
    if (uiChanged || cardOpen || pop.on) updateUI();
    if (!pop.on && popEl) renderPop();
    placeUI();
    hookDataApi();
  } catch (e) { stats.errors++; }
  return true;
}

function stop() {
  try { if (timerId != null && root.clearInterval) root.clearInterval(timerId); } catch (e) {}
  timerId = null; timerStarted = false;
  return true;
}

function boot() {
  try {
    hookDataApi();
    installCss();
    ensureDom();
    bindEvents();
    ensureState();
    updateUI();
    placeUI();
    if (!timerStarted && root.setInterval) {
      timerStarted = true;
      try { timerId = root.setInterval(function () { tick(); }, TICK_MS); } catch (e) { timerStarted = false; }
    }
    stats.booted++;
  } catch (e) { stats.errors++; }
  return API;
}

/* ================================================================ 12) 공개 API */
function snapshot() {
  var es = ensureState();
  var views = missionViews();
  var c = counts();
  var s = es && es.s ? es.s : null;
  return {
    date: s ? s.date : '', missions: views,
    claimedCount: c.claimed, doneCount: c.done, claimableCount: c.claimable, total: c.total,
    bestCombo: s ? s.bestCombo : 0, claimedTotal: s ? s.claimedTotal : 0, coinsTotal: s ? s.coinsTotal : 0, boxes: s ? s.boxes : 0,
    combo: { count: comboRun.count, granted: Object.keys(comboRun.granted) },
    pop: { on: pop.on, text: pop.text, kind: pop.kind, until: pop.until, queued: pop.queue.length },
    place: { top: place.top, visible: place.visible, popTop: place.popTop, land: !!place.land },
    tab: cardTab,
    attendance: (function () {
      var a = attendanceState();
      if (!a) return null;
      return { date: a.date, streak: a.streak, bestStreak: a.bestStreak, totalClaims: a.totalClaims, cycles: a.cycles, lastClaimDate: a.lastClaimDate, claimedToday: a.claimedToday, claimable: a.canClaim, todayDay: a.todayDay, days: a.days.length };
    })(),
    stats: stats
  };
}

var API = {
  version: VERSION, name: NAME, STYLE_ID: STYLE_ID, CSS_HREF: CSS_HREF,
  LAYOUT: LAYOUT, COMBO_MILESTONES: COMBO_MILESTONES, SURPRISE_CHANCE: SURPRISE_CHANCE, SURPRISE_ALIAS: SURPRISE_ALIAS,
  REWARD: REWARD, POP_MS: POP_MS, TICK_MS: TICK_MS, MISSION_POOL: MISSION_POOL,
  ATTENDANCE_CYCLE: ATTENDANCE_CYCLE, ATTENDANCE_DAYS: ATTENDANCE_DAYS,
  defaultFunLoop: defaultFunLoop, defaultAttendance: defaultAttendance, dateStr: dateStr, dayNumber: dayNumber, missionsFor: missionsFor,
  ensureState: ensureState, missionViews: missionViews, getMissions: missionViews, state: snapshot, counts: counts,
  ensureAttendance: ensureAttendance, attendanceState: attendanceState, attendanceViews: attendanceState, claimAttendance: claimAttendance,
  recordCombo: recordCombo, notify: notify, report: notify,
  claimMission: claimMission, claimNext: claimNext,
  openCard: openCard, closeCard: closeCard, toggleCard: toggleCard, setTab: setTab,
  rollSurpriseBox: rollSurpriseBox, pollWild: pollWild,
  isLandscapeWh: isLandscapeWh, chipRect: chipRect, popRect: popRect, cardRect: cardRect, overlapArea: overlapArea, resolveTop: resolveTop,
  FL_OPEN_BODY_CLASS: FL_OPEN_BODY_CLASS,
  installCss: installCss, ensureDom: ensureDom, updateUI: updateUI, placeUI: placeUI, bindEvents: bindEvents,
  showPop: showPop, hidePop: hidePop, tick: tick, stop: stop, boot: boot, hookDataApi: hookDataApi,
  stats: stats,
  _setClock: function (fn) { if (typeof fn === 'function') _nowFn = fn; return true; },
  _resetClock: function () { _nowFn = function () { return Date.now(); }; return true; },
  _comboRun: comboRun
};
D.FunLoop = API;
D.V152FunLoop = API;
try { root.FunLoop = API; } catch (e) {}

/* ---- 자동 부팅 (DOM 준비 후) ---- */
/* 스크립트 평가 시점에 즉시 훅(메인 petland.js 의 DOMContentLoaded 부트가 D.load() 를 먼저 부르더라도 훅이 걸려 있도록) */
try { hookDataApi(); } catch (e) {}
try {
  var doc0 = _doc();
  if (doc0) {
    if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', function () { boot(); });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
