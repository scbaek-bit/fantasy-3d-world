/* ============================================================================
   ♻️ 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=182 — v175 병렬 4
   미니게임 5종 ↔ 본게임 유기적 순환 보상 루프 + 「오션 먹방!」 퀘스트 DOM 패널
   (js/petland-v175-econ-loop.js · style-v175-econ-loop.css — 독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────
   배경 (사용자 #74587 · v170 2차-5 보고)
     "게임들이 연관성 유기적인 관계들 이런게 없고 그냥 대충 구속 맞추기 같아 ㅠㅠ"
     · 「오션 먹방!」 좌측 3칩 중 '퀘스트' 버튼이 캔버스 aqToast 뿐 → 별도 DOM 패널이 없었다.

   ■ 1) 미니게임 5종 → 본게임 실보상 1순환 루프 — localStorage 'cpl_econ_v175' 누적 + 본게임 안전 합산
       스위트 팡팡! (match3)    → 카페 재료 berry · sugar · cocoa  (g.dishes 요리 golden/moon/spicy 로 합산)
       타일 트리오! (tileking)  → 가구 설계도 조각 furnPart + 오락실 티켓 arcadeTicket (g.shop.tickets)
       오션 먹방!   (aqua)      → 진화 사탕 treats (g.treats) + 알 조각 eggShard
       팡팡 러시!   (rush)      → 무기 강화석 enhanceStone + 무기 도면 조각 weaponPlan
       몬스터 웨이브!(survival) → 스킬북 skillBook + 본게임 EXP (D.addHeroXp)
     · 정산 훅: D.arcadeResult(gameId, res) 래핑 — 원본 결과 그대로 반환 · 중복 래핑 0(__v175el 마커)
     · 지급: cpl_econ_v175.inv/totals/byGame/log 누적 + 본게임(g.treats · g.shop.tickets · g.dishes ·
       D.addHeroXp · g.questTame.materials) 안전 합산 + D.save()
     · 획득 배지 토스트 #v175GrantToast.v175-gt — 항상 최대 1개(재사용·교체) ·
       전역 토스트 안전 구역(top: safe-area + 204px · 가로 +166px) 준수 · z 109(#toastLayer 110 아래)

   ■ 2) 마을/오락실 허브 순환 가이드 요약 카드 — #arcadeBody 맨 위 #v175LoopGuide.v175-lg
       D.UI.arcade.renderHub 래핑 → 렌더 직후 1회 주입(중복 0) · 한눈에 5줄 연결 칩

   ■ 3) 「오션 먹방!」 진짜 퀘스트 DOM 패널 #v175AqQuestPanel.v175-aq-qp
     · 좌측 '퀘스트' 칩([data-aq168="quest"]) 캡처 클릭 → 임시 aqToast 대신 모달 오픈
       (v168-aqua-roblox.js 무접촉 — document 캡처 리스너에서 가로채 원래 칩 핸들러 차단)
     · 일일 2종 — q_eat 먹이 먹기 30마리(진화 사탕 +1) · q_frenzy 먹이 폭주 체험 1회(오락실 티켓 +1)
       성장 2종 — q_size 크기 100cm 달성(알 조각 +2) · q_hatch 알 부화하기 1회(진화 사탕 +2 · 알 조각 +1)
     · 진행도: W.aquaState() 스냅샷 델타(eats · cm · frenzy.count · hatchN) — 새 판에서 수치가 줄면
       새 판 시작으로 보고 그대로 누적 · 일일은 KST 날짜가 바뀌면 리셋
     · 진행도 게이지 + [수령] 버튼 → claimQuest(id) → 진화 사탕 · 알 조각 · 오락실 티켓 즉시 지급
     · 원신 다크 슬레이트 + 골드 림 · z-index 사다리 var(--z-modal, 700) · backdrop-filter none ·
       닫기 X 40×40 여백 넉넉 · 여는 동안 W.arcade.paused 정지(해제 시 복원) · 닫을 때 캔버스 포커스 복구

   ■ 공개 API — window.CPL.V175EconLoop (별칭 window.EconLoop · CPL.EconLoop · CPL.D.EconLoop)
       version · name · STORE_KEY · STYLE_ID · CSS_HREF · GAMES · LOOP_ORDER · LOOPS · ITEMS · ITEM_ORDER · QUESTS
       state() · ensureState() · load() · save() · defaultState() · sanitize(o) · dayKey(now?) · _resetAll()
       rewardsFor(gameId, res) · grantBundle(bundle, opt?) · onArcadeResult(gameId, res) · grantMinigame(gameId, res)
       observeAqua(st) · pollAqua() · questViews() · claimQuest(id) · rewardText(r) · guideChips()
       installCss(doc?) · ensureDom() · renderQuestPanel(force?) · updateQuestPanel() · openQuestPanel() · closeQuestPanel()
       toggleQuestPanel() · isQuestPanelOpen() · restoreCanvasFocus() · showGrantToast(granted) · hideGrantToast()
       ensureGuide() · injectGuide() · hookDataApi() · hookHub() · bindEvents() · install() · boot() · tick() · stop()
       stats() · _setClock(fn) · _resetClock() · _aqLast()
   ============================================================================ */
(function (root) {
'use strict';

var VERSION = 175;
var NAME = 'EconLoop';
var STORE_KEY = 'cpl_econ_v175';
var STYLE_ID = 'v175-el-css';
var CSS_HREF = 'style-v175-econ-loop.css?v=182';
var AV = '?v=182';
var CHIBI = 'assets/icons/chibi/128/';
var TICK_MS = 400;
var TOAST_MS = 2400;
var LOG_MAX = 12;

var D = root.CPL = root.CPL || {};
var W = D.W || (D.W = {});
if (D.V175EconLoop && D.V175EconLoop.version === VERSION) return;

/* ================================================================ 0) 유틸 */
var _nowFn = function () { return Date.now(); };
function _now() { try { var t = _nowFn(); return isFinite(t) ? t : Date.now(); } catch (e) { return Date.now(); } }
function _num(v, d) { var n = +v; return isFinite(n) ? n : d; }
function _clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function _esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
function _own(o, k) { return !!(o && Object.prototype.hasOwnProperty.call(o, k)); }
function _doc() { try { return root.document || null; } catch (e) { return null; } }
function _ls() { try { return root.localStorage || null; } catch (e) { return null; } }
function _game() { try { return (D && D.game && typeof D.game === 'object') ? D.game : null; } catch (e) { return null; } }
function _fmtNum(v) { var n = _num(v, 0); return Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : String(Math.round(n * 10) / 10); }

var stats = { installs: 0, ticks: 0, grants: 0, claims: 0, toasts: 0, opens: 0, observed: 0, guides: 0, saves: 0, loads: 0, buys: 0, errors: 0 };

/* ================================================================ 1) 데이터 — 아이템 · 순환 루프 · 퀘스트 */
var ITEMS = {
  berry:        { ko: '베리',            icon: 'cupcake_berry',   kind: 'cafe', dish: 'golden' },
  sugar:        { ko: '설탕',            icon: 'donut_pink',      kind: 'cafe', dish: 'moon' },
  cocoa:        { ko: '코코아',          icon: 'cafe_cake',       kind: 'cafe', dish: 'spicy' },
  furnPart:     { ko: '가구 설계도 조각', icon: 'furniture_gift',  kind: 'inv' },
  arcadeTicket: { ko: '오락실 티켓',      icon: 'arcade_ticket',   kind: 'game' },
  treats:       { ko: '진화 사탕',        icon: 'evo_candy',       kind: 'game' },
  eggShard:     { ko: '알 조각',          icon: 'egg',             kind: 'inv' },
  enhanceStone: { ko: '무기 강화석',      icon: 'upgrade_stone',   kind: 'mixed' },
  weaponPlan:   { ko: '무기 도면 조각',   icon: 'sword',           kind: 'inv' },
  skillBook:    { ko: '스킬북',           icon: 'spell_tome',      kind: 'mixed' },
  xp:           { ko: '경험치',           icon: 'star_gold',       kind: 'hero' }
};
var ITEM_ORDER = ['berry', 'sugar', 'cocoa', 'furnPart', 'arcadeTicket', 'treats', 'eggShard', 'enhanceStone', 'weaponPlan', 'skillBook', 'xp'];

/* 미니게임 5종 → 본게임 보상 1순환 루프 (정산 res 를 표준화한 r = { win, stars, stage, lv } 로 계산) */
var LOOPS = {
  match3: {
    id: 'match3', ko: '스위트 팡팡!', target: '카페 재료', gives: ['berry', 'sugar', 'cocoa'], icon: 'candy',
    rewards: function (r) {
      var berry = 1 + (r.win ? 1 : 0) + (r.stars >= 2 ? 1 : 0);
      var sugar = r.win ? (1 + (r.stars >= 3 ? 1 : 0)) : 0;
      var cocoa = (r.win && (r.stars >= 3 || r.stage % 5 === 0)) ? (1 + (r.stars >= 3 ? 1 : 0)) : 0;
      return { berry: berry, sugar: sugar, cocoa: cocoa };
    }
  },
  tileking: {
    id: 'tileking', ko: '타일 트리오!', target: '가구 설계도 조각 · 오락실 티켓', gives: ['furnPart', 'arcadeTicket'], icon: 'shop_bag',
    rewards: function (r) {
      var furnPart = 1 + (r.win ? 1 : 0) + (r.stars >= 2 ? 1 : 0);
      var arcadeTicket = r.win ? (1 + (r.stars >= 3 ? 1 : 0)) : 0;
      return { furnPart: furnPart, arcadeTicket: arcadeTicket };
    }
  },
  aqua: {
    id: 'aqua', ko: '오션 먹방!', target: '진화 사탕 · 알 조각', gives: ['treats', 'eggShard'], icon: 'fish_clown',
    rewards: function (r) {
      var treats = (r.win ? 1 : 0) + (r.stars >= 2 ? 1 : 0);
      var eggShard = 1 + (r.win ? 1 : 0) + (r.lv >= 10 ? 1 : 0);
      return { treats: treats, eggShard: eggShard };
    }
  },
  rush: {
    id: 'rush', ko: '팡팡 러시!', target: '무기 강화석 · 무기 도면 조각', gives: ['enhanceStone', 'weaponPlan'], icon: 'bolt_energy',
    rewards: function (r) {
      var enhanceStone = 1 + (r.win ? 1 : 0) + (r.stars >= 3 ? 1 : 0);
      var weaponPlan = r.win ? (1 + (r.stars >= 2 ? 1 : 0)) : 0;
      return { enhanceStone: enhanceStone, weaponPlan: weaponPlan };
    }
  },
  survival: {
    id: 'survival', ko: '몬스터 웨이브!', target: '스킬북 · 본게임 EXP', gives: ['skillBook', 'xp'], icon: 'flame_hot',
    rewards: function (r) {
      var skillBook = (r.win ? 1 : 0) + (r.stars >= 3 ? 1 : 0);
      var xp = 12 + r.stage * 4 + (r.win ? 12 : 0) + (r.stars >= 2 ? 8 : 0);
      return { skillBook: skillBook, xp: xp };
    }
  }
};
var LOOP_ORDER = ['match3', 'tileking', 'aqua', 'rush', 'survival'];

/* 「오션 먹방!」 퀘스트 4종 — 일일 2(먹이 먹기 · 먹이 폭주 체험) + 성장 2(크기 달성 · 알 부화하기) */
var QUESTS = [
  { id: 'q_eat',    kind: 'daily',  ko: '먹이 먹기',     icon: 'fish_clown',    unit: '마리', target: 30,  desc: '오션 먹방!에서 먹이 30마리 먹기', reward: { treats: 1 } },
  { id: 'q_size',   kind: 'growth', ko: '크기 달성',     icon: 'starfish_cute', unit: 'cm',   target: 100, desc: '한 판에서 몸집 100cm 달성하기',    reward: { eggShard: 2 } },
  { id: 'q_frenzy', kind: 'daily',  ko: '먹이 폭주 체험', icon: 'flame_hot',     unit: '회',   target: 1,   desc: '먹이 폭주!를 1번 체험하기',        reward: { arcadeTicket: 1 } },
  { id: 'q_hatch',  kind: 'growth', ko: '알 부화하기',   icon: 'egg',           unit: '개',   target: 1,   desc: '알을 1개 부화하기',                reward: { treats: 2, eggShard: 1 } }
];

function _questOf(id) { for (var i = 0; i < QUESTS.length; i++) if (QUESTS[i].id === id) return QUESTS[i]; return null; }

/* ================================================================ 2) 상태 · 저장 (localStorage 'cpl_econ_v175') */
function defaultState() {
  return {
    v: VERSION,
    inv: {},
    totals: { runs: 0, grants: 0, xp: 0, byItem: {} },
    byGame: {},
    quest: { day: '', daily: {}, dailyClaimed: {}, growth: {}, growthClaimed: {}, totals: { eats: 0, frenzies: 0, hatches: 0, maxCm: 0 } },
    log: []
  };
}
function sanitize(o) {
  var s = defaultState();
  if (!o || typeof o !== 'object') return s;
  var inv = (o.inv && typeof o.inv === 'object') ? o.inv : {};
  for (var k in inv) if (_own(inv, k) && ITEMS[k]) { var n = Math.floor(_num(inv[k], 0)); if (n > 0) s.inv[k] = n; }
  var t = (o.totals && typeof o.totals === 'object') ? o.totals : {};
  s.totals.runs = Math.max(0, Math.floor(_num(t.runs, 0)));
  s.totals.grants = Math.max(0, Math.floor(_num(t.grants, 0)));
  s.totals.xp = Math.max(0, Math.floor(_num(t.xp, 0)));
  var bi = (t.byItem && typeof t.byItem === 'object') ? t.byItem : {};
  for (var k2 in bi) if (_own(bi, k2) && ITEMS[k2]) { var bn = Math.floor(_num(bi[k2], 0)); if (bn > 0) s.totals.byItem[k2] = bn; }
  var bg = (o.byGame && typeof o.byGame === 'object') ? o.byGame : {};
  for (var gid in bg) if (_own(bg, gid) && LOOPS[gid]) {
    var e = (bg[gid] && typeof bg[gid] === 'object') ? bg[gid] : {};
    s.byGame[gid] = { runs: Math.max(0, Math.floor(_num(e.runs, 0))), wins: Math.max(0, Math.floor(_num(e.wins, 0))), lastAt: Math.max(0, _num(e.lastAt, 0)), last: (e.last && typeof e.last === 'object') ? e.last : null };
  }
  var q = (o.quest && typeof o.quest === 'object') ? o.quest : {};
  s.quest.day = (typeof q.day === 'string') ? q.day : '';
  var qd = (q.daily && typeof q.daily === 'object') ? q.daily : {};
  var qdc = (q.dailyClaimed && typeof q.dailyClaimed === 'object') ? q.dailyClaimed : {};
  var qg = (q.growth && typeof q.growth === 'object') ? q.growth : {};
  var qgc = (q.growthClaimed && typeof q.growthClaimed === 'object') ? q.growthClaimed : {};
  for (var i = 0; i < QUESTS.length; i++) {
    var qq = QUESTS[i];
    if (qq.kind === 'daily') { s.quest.daily[qq.id] = Math.max(0, _num(qd[qq.id], 0)); s.quest.dailyClaimed[qq.id] = !!qdc[qq.id]; }
    else { s.quest.growth[qq.id] = Math.max(0, _num(qg[qq.id], 0)); s.quest.growthClaimed[qq.id] = !!qgc[qq.id]; }
  }
  var qt = (q.totals && typeof q.totals === 'object') ? q.totals : {};
  s.quest.totals.eats = Math.max(0, Math.floor(_num(qt.eats, 0)));
  s.quest.totals.frenzies = Math.max(0, Math.floor(_num(qt.frenzies, 0)));
  s.quest.totals.hatches = Math.max(0, Math.floor(_num(qt.hatches, 0)));
  s.quest.totals.maxCm = Math.max(0, _num(qt.maxCm, 0));
  if (Object.prototype.toString.call(o.log) === '[object Array]') {
    for (var j = Math.max(0, o.log.length - LOG_MAX); j < o.log.length; j++) { var L = o.log[j]; if (L && typeof L === 'object') s.log.push(L); }
  }
  return s;
}
var S = null;
function load() {
  stats.loads++;
  try {
    var ls = _ls(); if (!ls || typeof ls.getItem !== 'function') return defaultState();
    var raw = ls.getItem(STORE_KEY); if (!raw) return defaultState();
    return sanitize(JSON.parse(raw));
  } catch (e) { return defaultState(); }
}
function _save() {
  try {
    var ls = _ls(); if (!ls || typeof ls.setItem !== 'function') return false;
    S.v = VERSION; ls.setItem(STORE_KEY, JSON.stringify(S)); stats.saves++; return true;
  } catch (e) { stats.errors++; return false; }
}
function ensureState() { if (!S || typeof S !== 'object') S = load(); return S; }
function state() { return ensureState(); }
function save() { ensureState(); return _save(); }

/* KST(UTC+9) 날짜 키 — 일일 퀘스트 리셋 기준 */
function dayKey(now) {
  try {
    var t = (now == null) ? _now() : +now;
    return new Date(t + 9 * 3600 * 1000).toISOString().slice(0, 10);
  } catch (e) { return '0000-00-00'; }
}
function refreshDaily(now) {
  var s = ensureState(); var dk = dayKey(now);
  if (s.quest.day === dk) return false;
  var first = !s.quest.day;
  s.quest.day = dk;
  for (var i = 0; i < QUESTS.length; i++) if (QUESTS[i].kind === 'daily') { s.quest.daily[QUESTS[i].id] = 0; s.quest.dailyClaimed[QUESTS[i].id] = false; }
  if (!first) _save();
  return true;
}

/* ================================================================ 3) 보상 계산 · 지급 (본게임 안전 합산) */
function rewardsFor(gameId, res) {
  var def = LOOPS[String(gameId == null ? '' : gameId).toLowerCase()]; if (!def) return null;
  res = (res && typeof res === 'object') ? res : {};
  var norm = {
    win: !!res.win,
    stars: _clamp(Math.round(_num(res.stars, 0)), 0, 3),
    stage: Math.max(1, Math.round(_num(res.stage, 1))),
    lv: Math.max(1, Math.round(_num(res.lv, 1))),
    outcome: res.outcome || null
  };
  var out = {}; var b = def.rewards(norm) || {};
  for (var i = 0; i < ITEM_ORDER.length; i++) { var key = ITEM_ORDER[i]; var n = Math.floor(_num(b[key], 0)); if (n > 0) out[key] = n; }
  return out;
}

function mirrorItem(key, n, g) {
  if (!g) return false;
  if (key === 'treats') { g.treats = _num(g.treats, 0) + n; return true; }
  if (key === 'arcadeTicket') {
    if (!g.shop || typeof g.shop !== 'object') { try { g.shop = (typeof D.v96DefaultShop === 'function') ? D.v96DefaultShop() : { tickets: 0, gems: 0 }; } catch (e) { g.shop = { tickets: 0, gems: 0 }; } }
    if (!g.shop || typeof g.shop !== 'object') g.shop = { tickets: 0, gems: 0 };
    g.shop.tickets = _num(g.shop.tickets, 0) + n; return true;
  }
  var it = ITEMS[key];
  if (it && it.dish) {
    if (!g.dishes || typeof g.dishes !== 'object') g.dishes = { golden: 0, spicy: 0, moon: 0 };
    g.dishes[it.dish] = _num(g.dishes[it.dish], 0) + n; return true;
  }
  if (key === 'enhanceStone' || key === 'skillBook') {
    var qm = g.questTame && g.questTame.materials;
    if (qm && typeof qm === 'object') { qm[key] = _num(qm[key], 0) + n; return true; }
    return false;
  }
  return false;   /* furnPart · weaponPlan · eggShard → cpl_econ_v175 인벤토리 */
}

function grantBundle(bundle, opt) {
  var s = ensureState(); var g = _game(); var out = [];
  if (!bundle || typeof bundle !== 'object') return out;
  for (var i = 0; i < ITEM_ORDER.length; i++) {
    var key = ITEM_ORDER[i]; var it = ITEMS[key]; if (!it) continue;
    var n = Math.floor(_num(bundle[key], 0)); if (!(n > 0)) continue;
    if (key === 'xp') {
      var xr = null; try { if (typeof D.addHeroXp === 'function') xr = D.addHeroXp(n); } catch (e) { stats.errors++; }
      s.totals.xp += n;
      out.push({ key: key, n: n, label: it.ko + ' +' + n, kind: it.kind, level: xr ? xr.lvl : 0, ups: xr ? xr.ups : 0, mirrored: true });
    } else {
      s.inv[key] = _num(s.inv[key], 0) + n;
      var mirrored = false;
      try { mirrored = mirrorItem(key, n, g); } catch (e2) { stats.errors++; }
      out.push({ key: key, n: n, label: it.ko + ' +' + n, kind: it.kind, mirrored: mirrored });
    }
    s.totals.byItem[key] = _num(s.totals.byItem[key], 0) + n;
  }
  if (out.length) {
    s.totals.grants++;
    try { if (g && typeof D.save === 'function') D.save(); } catch (e3) { stats.errors++; }
  }
  return out;
}

function _trimLog(s) { while (s.log.length > LOG_MAX) s.log.shift(); }

/* 정산 결과 훅 본체 — D.arcadeResult 래퍼가 원본 결과를 받은 뒤 1회 호출 */
function onArcadeResult(gameId, res) {
  var gid = String(gameId == null ? '' : gameId).toLowerCase();
  if (!LOOPS[gid]) return null;
  if (!res || typeof res !== 'object') return null;
  var s = ensureState(); refreshDaily();
  var bundle = rewardsFor(gid, res);
  var granted = grantBundle(bundle, { gameId: gid });
  var ent = s.byGame[gid] || (s.byGame[gid] = { runs: 0, wins: 0, lastAt: 0, last: null });
  ent.runs++; if (res.win) ent.wins++;
  ent.lastAt = _now();
  ent.last = { win: !!res.win, stars: _clamp(Math.round(_num(res.stars, 0)), 0, 3), stage: Math.max(1, Math.round(_num(res.stage, 1))) };
  s.totals.runs++;
  s.log.push({ at: ent.lastAt, src: 'arcade', gameId: gid, granted: granted.map(function (x) { return { key: x.key, n: x.n }; }) });
  _trimLog(s); _save();
  if (granted.length) { try { showGrantToast(granted, { gameId: gid }); } catch (e) { stats.errors++; } }
  if (gid === 'aqua' && _anyPanelOpen()) { try { closeAllPanels({ silent: true }); } catch (e2) {} }
  stats.grants++;
  return { gameId: gid, granted: granted, bundle: bundle };
}
function grantMinigame(gameId, res) { return onArcadeResult(gameId, res); }

/* ================================================================ 4) 「오션 먹방!」 퀘스트 진행 추적 */
var AQ_LAST = { eats: 0, hatchN: 0, frenzy: 0 };
function _aqLast() { return { eats: AQ_LAST.eats, hatchN: AQ_LAST.hatchN, frenzy: AQ_LAST.frenzy }; }

function observeAqua(st) {
  if (!st || typeof st !== 'object') return null;
  var s = ensureState(); refreshDaily();
  var changed = false;
  /* 먹이 먹기 — 판 안에서 G.eats 는 증가만 한다. 줄었으면 새 판 시작(eats 그대로 누적) */
  var eats = Math.max(0, Math.floor(_num(st.eats, 0)));
  var dEats = (eats >= AQ_LAST.eats) ? (eats - AQ_LAST.eats) : eats;
  if (dEats > 0) { s.quest.daily.q_eat = Math.min(99999, _num(s.quest.daily.q_eat, 0) + dEats); s.quest.totals.eats += dEats; changed = true; }
  AQ_LAST.eats = eats;
  /* 알 부화하기 — G.hatchN (판 부화 + 알까기 부화 모두 증가) */
  var hN = Math.max(0, Math.floor(_num(st.hatchN, 0)));
  var dH = (hN >= AQ_LAST.hatchN) ? (hN - AQ_LAST.hatchN) : hN;
  if (dH > 0) { s.quest.growth.q_hatch = _num(s.quest.growth.q_hatch, 0) + dH; s.quest.totals.hatches += dH; changed = true; }
  AQ_LAST.hatchN = hN;
  /* 먹이 폭주 체험 — G.frenzyN (aqStartFrenzy 마다 +1) */
  var fN = (st.frenzy && typeof st.frenzy === 'object') ? Math.max(0, Math.floor(_num(st.frenzy.count, 0))) : 0;
  var dF = (fN >= AQ_LAST.frenzy) ? (fN - AQ_LAST.frenzy) : fN;
  if (dF > 0) { s.quest.daily.q_frenzy = _num(s.quest.daily.q_frenzy, 0) + dF; s.quest.totals.frenzies += dF; changed = true; }
  AQ_LAST.frenzy = fN;
  /* 크기 달성 — 최고 기록(cm) 갱신 */
  var cm = Math.max(0, _num(st.cm, 0));
  var cmR = Math.round(cm * 10) / 10;
  if (cmR > _num(s.quest.growth.q_size, 0)) { s.quest.growth.q_size = cmR; changed = true; }
  if (cmR > _num(s.quest.totals.maxCm, 0)) { s.quest.totals.maxCm = cmR; changed = true; }
  if (changed) { _save(); stats.observed++; }
  return { changed: changed, eats: eats, cm: cmR, hatchN: hN, frenzy: fN };
}

function pollAqua() {
  try {
    if (typeof W.aquaState !== 'function') return null;
    var on = false;
    try { var doc = _doc(); var h = doc && doc.getElementById ? doc.getElementById('aquaHud') : null; on = !!(h && h.classList && h.classList.contains('on')); } catch (e0) {}
    if (!on && !(W.arcade && W.arcade.active === 'aqua')) return null;
    var st = W.aquaState();
    if (!st) return null;
    observeAqua(st);
    return st;
  } catch (e) { stats.errors++; return null; }
}

function rewardText(r) {
  var out = [];
  if (!r) return '';
  for (var i = 0; i < ITEM_ORDER.length; i++) {
    var key = ITEM_ORDER[i]; var n = Math.floor(_num(r[key], 0));
    if (n > 0 && ITEMS[key]) out.push(ITEMS[key].ko + ' +' + n);
  }
  return out.join(' · ');
}

function questViews() {
  var s = ensureState(); refreshDaily();
  var out = [];
  for (var i = 0; i < QUESTS.length; i++) {
    var q = QUESTS[i]; var raw, claimed;
    if (q.kind === 'daily') { raw = _num(s.quest.daily[q.id], 0); claimed = !!s.quest.dailyClaimed[q.id]; }
    else { raw = _num(s.quest.growth[q.id], 0); claimed = !!s.quest.growthClaimed[q.id]; }
    var prog = _clamp(raw, 0, q.target);
    var done = raw >= q.target;
    out.push({
      id: q.id, kind: q.kind, kindKo: (q.kind === 'daily') ? '일일' : '성장', ko: q.ko, desc: q.desc, icon: q.icon,
      unit: q.unit, target: q.target, raw: raw, progress: prog, pct: Math.round(_clamp(prog / q.target, 0, 1) * 100),
      done: done, claimed: claimed, claimable: (done && !claimed), reward: q.reward, rewardText: rewardText(q.reward)
    });
  }
  return out;
}

function claimQuest(id) {
  var q = _questOf(id);
  if (!q) return { ok: false, reason: 'unknown' };
  var s = ensureState(); refreshDaily();
  var views = questViews(); var v = null;
  for (var i = 0; i < views.length; i++) if (views[i].id === id) v = views[i];
  if (!v || v.claimed) return { ok: false, reason: 'claimed', id: id };
  if (!v.done) return { ok: false, reason: 'locked', id: id, progress: v.progress, target: v.target };
  var granted = grantBundle(q.reward, { src: 'quest', questId: id });
  if (q.kind === 'daily') s.quest.dailyClaimed[id] = true; else s.quest.growthClaimed[id] = true;
  s.log.push({ at: _now(), src: 'quest', questId: id, granted: granted.map(function (x) { return { key: x.key, n: x.n }; }) });
  _trimLog(s); _save();
  if (granted.length) { try { showGrantToast(granted, { questId: id }); } catch (e) { stats.errors++; } }
  try { updateQuestPanel(); } catch (e2) {}
  stats.claims++;
  return { ok: true, id: id, granted: granted, reward: q.reward };
}

/* ================================================================ 5) CSS 주입 · DOM (퀘스트 · 상점 · 물고기 로그 패널 · 획득 토스트 · 허브 가이드) */
var panelEl = null, listEl = null, shopEl = null, shopListEl = null, shopWalletEl = null, logEl = null, logBodyEl = null, toastEl = null, toastT = 0;
var panelOpen = false, shopOpen = false, logOpen = false;
var panelSig = '', shopSig = '', logSig = '', pausedByPanel = false, prevArcadePaused = false;
var tickTimer = 0, docBound = false;

/* 44641: 좌측 '상점' 칩 전용 — 성장 · 속도 · XP 배율 강화 3종만 큼직하고 선명하게 */
var SHOP_DEFS = [
  { key: 'growth', ko: '성장',    desc: '성장 속도 +10%', icon: 'starfish_cute' },
  { key: 'speed',  ko: '속도',    desc: '이동 속도 +7%',  icon: 'bolt_energy' },
  { key: 'xpMul',  ko: 'XP 배율', desc: 'XP 획득 +15%',   icon: 'star_gold' }
];
var SHOP_MAX_LV = 20;

function installCss(doc) {
  try {
    doc = doc || _doc(); if (!doc || !doc.head) return null;
    var ex = doc.getElementById(STYLE_ID);
    if (!ex && doc.querySelector) ex = doc.querySelector('link[data-v175-el]');
    if (ex) return ex;
    var links = doc.querySelectorAll ? doc.querySelectorAll('link[rel="stylesheet"]') : [];
    for (var i = 0; i < links.length; i++) { var h = links[i].getAttribute ? (links[i].getAttribute('href') || '') : ''; if (h.indexOf('style-v175-econ-loop.css') >= 0) return links[i]; }
    var link = doc.createElement('link');
    link.rel = 'stylesheet'; link.id = STYLE_ID; link.href = CSS_HREF; link.setAttribute('data-v175-el', '1');
    doc.head.appendChild(link);
    return link;
  } catch (e) { stats.errors++; return null; }
}

function ensureDom() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    if (!panelEl) panelEl = doc.getElementById('v175AqQuestPanel');
    if (!panelEl) {
      panelEl = doc.createElement('section');
      panelEl.id = 'v175AqQuestPanel';
      panelEl.className = 'v175-aq-qp';
      panelEl.setAttribute('role', 'dialog');
      panelEl.setAttribute('aria-modal', 'true');
      panelEl.setAttribute('aria-label', '오션 먹방! 퀘스트');
      panelEl.setAttribute('aria-hidden', 'true');
      panelEl.innerHTML =
        '<div class="v175-aq-qp-card">' +
          '<div class="v175-aq-qp-head">' +
            '<span class="v175-aq-qp-ico"><img src="' + CHIBI + 'book_dex.png' + AV + '" alt="" draggable="false"></span>' +
            '<div class="v175-aq-qp-ttl"><b>오션 퀘스트</b><small>일일 · 성장 퀘스트</small></div>' +
            '<button type="button" class="v175-aq-qp-x" data-v175q-close="1" aria-label="퀘스트 닫기"><img src="' + CHIBI + 'close_x.png' + AV + '" alt="" draggable="false"></button>' +
          '</div>' +
          '<div class="v175-aq-qp-list" id="v175AqQuestList"></div>' +
          '<p class="v175-aq-qp-foot">보상을 받으면 진화 사탕 · 알 조각 · 오락실 티켓이 본게임으로 바로 들어와요.</p>' +
        '</div>';
      doc.body.appendChild(panelEl);
    }
    listEl = doc.getElementById('v175AqQuestList');
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ---- 44641: 상점 패널 DOM (성장/속도/XP 배율 강화 전용) ---- */
function ensureShopDom() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    if (!shopEl) shopEl = doc.getElementById('v175AqShopPanel');
    if (!shopEl) {
      shopEl = doc.createElement('section');
      shopEl.id = 'v175AqShopPanel';
      shopEl.className = 'v175-aq-qp v175-aq-shop';
      shopEl.setAttribute('role', 'dialog');
      shopEl.setAttribute('aria-modal', 'true');
      shopEl.setAttribute('aria-label', '성장 강화 상점');
      shopEl.setAttribute('aria-hidden', 'true');
      shopEl.innerHTML =
        '<div class="v175-aq-qp-card">' +
          '<div class="v175-aq-qp-head">' +
            '<span class="v175-aq-qp-ico"><img src="' + CHIBI + 'shop_bag.png' + AV + '" alt="" draggable="false"></span>' +
            '<div class="v175-aq-qp-ttl"><b>성장 강화 상점</b><small>코인으로 성장 · 속도 · XP 배율 강화</small></div>' +
            '<button type="button" class="v175-aq-qp-x" data-v175sh-close="1" aria-label="상점 닫기"><img src="' + CHIBI + 'close_x.png' + AV + '" alt="" draggable="false"></button>' +
          '</div>' +
          '<div class="v175-sh-wallet" id="v175AqShopWallet"></div>' +
          '<div class="v175-aq-qp-list" id="v175AqShopList"></div>' +
          '<p class="v175-aq-qp-foot">강화는 지금 이번 판에서 바로 적용돼요 · 코인은 물고기를 먹으면 늘어나요</p>' +
        '</div>';
      doc.body.appendChild(shopEl);
    }
    shopWalletEl = doc.getElementById('v175AqShopWallet');
    shopListEl = doc.getElementById('v175AqShopList');
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ---- 44641: 물고기 로그 패널 DOM (어획 기록 · 실시간 순위 · 내 물고기 도감) ---- */
function ensureLogDom() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    if (!logEl) logEl = doc.getElementById('v175AqLogPanel');
    if (!logEl) {
      logEl = doc.createElement('section');
      logEl.id = 'v175AqLogPanel';
      logEl.className = 'v175-aq-qp v175-aq-log';
      logEl.setAttribute('role', 'dialog');
      logEl.setAttribute('aria-modal', 'true');
      logEl.setAttribute('aria-label', '물고기 로그');
      logEl.setAttribute('aria-hidden', 'true');
      logEl.innerHTML =
        '<div class="v175-aq-qp-card">' +
          '<div class="v175-aq-qp-head">' +
            '<span class="v175-aq-qp-ico"><img src="' + CHIBI + 'chest_treasure.png' + AV + '" alt="" draggable="false"></span>' +
            '<div class="v175-aq-qp-ttl"><b>물고기 로그</b><small>이번 판 어획 · 실시간 순위 · 내 물고기 도감</small></div>' +
            '<button type="button" class="v175-aq-qp-x" data-v175lg-close="1" aria-label="물고기 로그 닫기"><img src="' + CHIBI + 'close_x.png' + AV + '" alt="" draggable="false"></button>' +
          '</div>' +
          '<div class="v175-log-body" id="v175AqLogBody"></div>' +
          '<p class="v175-aq-qp-foot">먹은 기록은 한 판마다 새로 쌓여요 · 퀘스트 · 상점과 함께 성장하세요</p>' +
        '</div>';
      doc.body.appendChild(logEl);
    }
    logBodyEl = doc.getElementById('v175AqLogBody');
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ---- 공통: 지금 열린 패널 목록 · 일시정지/해제 ---- */
function _openPanelEls() {
  var out = [];
  if (panelOpen && panelEl) out.push(panelEl);
  if (shopOpen && shopEl) out.push(shopEl);
  if (logOpen && logEl) out.push(logEl);
  return out;
}
function _anyPanelOpen() { return !!(panelOpen || shopOpen || logOpen); }
function _pauseForPanel() {
  if (pausedByPanel) return;
  try {
    if (W.arcade && W.arcade.active === 'aqua') {
      prevArcadePaused = !!W.arcade.paused;
      if (!prevArcadePaused) { W.arcade.paused = true; pausedByPanel = true; }
    }
  } catch (e) {}
}
function _resumeAfterPanel() {
  if (!pausedByPanel) return;
  try {
    if (W.arcade && W.arcade.active === 'aqua' && !_anyBlockingModalOpen()) W.arcade.paused = false;
  } catch (e) {}
  pausedByPanel = false;
}
function _setBodyOpenClass(on) {
  try { var doc = _doc(); if (doc && doc.body && doc.body.classList) doc.body.classList.toggle('v175-aq-qopen', !!on); } catch (e) {}
}
function _panelCardOf(el) { try { return (el && el.querySelector) ? el.querySelector('.v175-aq-qp-card') : null; } catch (e) { return null; } }
function _afterPanelClosed(opt) {
  opt = opt || {};
  if (_anyPanelOpen()) { _placeToastInPanel(toastEl); return; }
  if (opt.keepPause) return;
  _setBodyOpenClass(false);
  /* 패널 밖으로 나오면 획득 토스트는 다시 body 직속(전역 안전 구역)으로 */
  try { var doc = _doc(); if (doc && doc.body && toastEl && toastEl.parentNode && toastEl.parentNode !== doc.body) doc.body.appendChild(toastEl); } catch (eT) {}
  _resumeAfterPanel();
  if (!opt.silent) restoreCanvasFocus();
}

function _questRowHtml(v) {
  var btnCls = v.claimed ? 'claimed' : (v.claimable ? 'can' : 'wait');
  var btnTxt = v.claimed ? '완료' : (v.claimable ? '수령' : '진행 중');
  var btnDis = (v.claimed || !v.claimable) ? ' disabled' : '';
  return '<div class="v175-aq-qrow' + (v.claimed ? ' claimed' : (v.done ? ' done' : '')) + '" data-v175q-row="' + v.id + '">' +
    '<span class="v175-aq-qic"><img src="' + CHIBI + v.icon + '.png' + AV + '" alt="" draggable="false"></span>' +
    '<div class="v175-aq-qmain">' +
      '<div class="v175-aq-qtop"><span class="v175-aq-qkind ' + v.kind + '">' + v.kindKo + '</span><b class="v175-aq-qname">' + _esc(v.ko) + '</b>' +
        '<span class="v175-aq-qn">' + _fmtNum(v.progress) + '/' + v.target + ' ' + _esc(v.unit) + '</span></div>' +
      '<div class="v175-aq-qbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + v.target + '" aria-valuenow="' + _fmtNum(v.progress) + '"><i style="width:' + v.pct + '%"></i></div>' +
      '<div class="v175-aq-qdesc">' + _esc(v.desc) + ' · 보상 ' + _esc(v.rewardText) + '</div>' +
    '</div>' +
    '<button type="button" class="v175-aq-qbtn ' + btnCls + '" data-v175q-claim="' + v.id + '"' + btnDis + '>' + btnTxt + '</button>' +
  '</div>';
}

function renderQuestPanel(force) {
  if (!ensureDom() || !listEl) return false;
  var views = questViews();
  var sig = dayKey() + '|';
  for (var i = 0; i < views.length; i++) sig += views[i].id + ':' + views[i].raw + ':' + views[i].done + ':' + views[i].claimed + ';';
  if (!force && sig === panelSig) return false;
  panelSig = sig;
  var html = '';
  for (var j = 0; j < views.length; j++) html += _questRowHtml(views[j]);
  listEl.innerHTML = html;
  return true;
}
function updateQuestPanel() { if (!panelOpen) return false; return renderQuestPanel(false); }

/* ---- 44641: 상점 — 성장/속도/XP 배율 강화 상태·렌더·구매 ---- */
function shopState() {
  var st = null; try { st = (typeof W.aquaState === 'function') ? W.aquaState() : null; } catch (e) { st = null; }
  var coins = st ? Math.max(0, Math.floor(_num(st.coins, 0))) : 0;
  var lv = (st && st.statLv && typeof st.statLv === 'object') ? st.statLv : {};
  var stt = (st && st.stats && typeof st.stats === 'object') ? st.stats : {};
  var items = [];
  for (var i = 0; i < SHOP_DEFS.length; i++) {
    var d = SHOP_DEFS[i]; var L = _clamp(Math.floor(_num(lv[d.key], 0)), 0, SHOP_MAX_LV);
    var cost = 8 + L * 6;
    try { if (D.V106 && D.V106.aquaSlim && typeof D.V106.aquaSlim.statCost === 'function') cost = Math.floor(_num(D.V106.aquaSlim.statCost(L), cost)); } catch (e1) {}
    var maxed = L >= SHOP_MAX_LV;
    items.push({ key: d.key, ko: d.ko, desc: d.desc, icon: d.icon, lv: L, maxed: maxed, cost: cost, can: (!maxed && coins >= cost), mult: _num(stt[d.key], 1) });
  }
  return { coins: coins, items: items, live: !!st };
}
function _shopRowHtml(it) {
  var btnCls = it.maxed ? 'max' : (it.can ? 'can' : 'off');
  var btnTxt = it.maxed ? 'MAX' : ('<img src="' + CHIBI + 'coin.png' + AV + '" alt="" draggable="false"><b>' + it.cost + '</b>');
  var btnDis = it.can ? '' : ' disabled';
  var aria = it.ko + ' 강화 구매 — 코인 ' + it.cost + (it.can ? '' : (it.maxed ? ' · 최고 레벨' : ' · 코인 부족'));
  var multTxt = '×' + (_num(it.mult, 1)).toFixed(2);
  return '<div class="v175-sh-row' + (it.can ? ' can' : '') + (it.maxed ? ' maxed' : '') + '" data-v175sh-row="' + it.key + '">' +
    '<span class="v175-sh-ic"><img src="' + CHIBI + it.icon + '.png' + AV + '" alt="" draggable="false"></span>' +
    '<div class="v175-sh-main">' +
      '<div class="v175-sh-top"><b class="v175-sh-name">' + _esc(it.ko) + '</b><span class="v175-sh-lv">Lv.' + it.lv + '</span><em class="v175-sh-mult">' + multTxt + '</em></div>' +
      '<div class="v175-sh-desc">' + _esc(it.desc) + ' / Lv</div>' +
    '</div>' +
    '<button type="button" class="v175-sh-buy ' + btnCls + '" data-v175sh-buy="' + it.key + '" aria-label="' + _esc(aria) + '"' + btnDis + '>' + btnTxt + '</button>' +
  '</div>';
}
function renderShopPanel(force) {
  if (!ensureShopDom() || !shopListEl) return false;
  var st = shopState();
  var sig = 'c' + st.coins;
  for (var i = 0; i < st.items.length; i++) sig += '|' + st.items[i].key + ':' + st.items[i].lv + ':' + st.items[i].can + ':' + st.items[i].cost;
  if (!force && sig === shopSig) return false;
  shopSig = sig;
  if (shopWalletEl) shopWalletEl.innerHTML = '<img src="' + CHIBI + 'coin.png' + AV + '" alt="" draggable="false"><span>보유 코인</span><b id="v175AqShopCoins">' + st.coins + '</b>';
  var html = '';
  for (var j = 0; j < st.items.length; j++) html += _shopRowHtml(st.items[j]);
  shopListEl.innerHTML = html;
  return true;
}
function updateShopPanel() { if (!shopOpen) return false; return renderShopPanel(false); }
function buyShopStat(key) {
  var st = shopState(); var it = null;
  for (var i = 0; i < st.items.length; i++) if (st.items[i].key === key) it = st.items[i];
  if (!it) return { ok: false, reason: 'unknown' };
  if (it.maxed) return { ok: false, reason: 'max', key: key };
  if (!it.can) return { ok: false, reason: 'coins', key: key, cost: it.cost, coins: st.coins };
  var r = null;
  try { if (D.V106 && D.V106.aquaSlim && typeof D.V106.aquaSlim.buyStat === 'function') r = D.V106.aquaSlim.buyStat(key); } catch (e) { stats.errors++; }
  if (r === false) return { ok: false, reason: 'denied', key: key, cost: it.cost };
  shopSig = ''; renderShopPanel(true);
  stats.buys++;
  return { ok: true, key: key, cost: it.cost, lv: it.lv + 1 };
}

/* ---- 44641: 물고기 로그 — 이번 판 어획 · TOP 5 · 내 물고기 도감 ---- */
function logData() {
  var st = null; try { st = (typeof W.aquaState === 'function') ? W.aquaState() : null; } catch (e) { st = null; }
  var s = st || {};
  var top = [];
  try {
    var src = (s.top5 && s.top5.length) ? s.top5 : (s.allRanks || []);
    for (var i = 0; i < src.length && i < 5; i++) { var r = src[i] || {}; top.push({ rank: _num(r.rank, i + 1), name: String(r.name == null ? '' : r.name), isPlayer: !!r.isPlayer, cm: _num(r.cm, 0), lv: _num(r.lv, 1) }); }
  } catch (e1) { top = []; }
  var col = null;
  try { if (D.V106 && D.V106.aquaDebug && typeof D.V106.aquaDebug.collection === 'function') col = D.V106.aquaDebug.collection(); } catch (e2) { col = null; }
  var ownedLabels = [];
  if (col && col.owned && col.owned.length) {
    for (var j = 0; j < col.owned.length; j++) {
      var k = col.owned[j]; var lab = k;
      try { if (D.V106.aquaVariants && typeof D.V106.aquaVariants.label === 'function') lab = D.V106.aquaVariants.label(k) || k; } catch (e3) {}
      ownedLabels.push(String(lab));
    }
  }
  var eqLabel = '';
  if (col && col.equipped) { try { eqLabel = (D.V106.aquaVariants && D.V106.aquaVariants.label) ? (D.V106.aquaVariants.label(col.equipped) || col.equipped) : String(col.equipped); } catch (e4) { eqLabel = String(col.equipped); } }
  return {
    live: !!st,
    eats: Math.max(0, Math.floor(_num(s.eats, 0))), goldEats: Math.max(0, Math.floor(_num(s.goldEats, 0))), rivalEats: Math.max(0, Math.floor(_num(s.rivalEats, 0))),
    bestCombo: Math.max(0, Math.floor(_num(s.bestCombo, 0))), hatchN: Math.max(0, Math.floor(_num(s.hatchN, 0))),
    lv: Math.max(1, Math.floor(_num(s.lv, 1))), rank: Math.max(0, Math.floor(_num(s.rank, 0))), score: Math.max(0, Math.floor(_num(s.score, 0))),
    cmTxt: String(s.cmTxt || ((_num(s.cm, 0)).toFixed(1) + 'cm')),
    top: top,
    col: col ? { ownedCount: Math.max(0, Math.floor(_num(col.ownedCount, ownedLabels.length))), total: Math.max(0, Math.floor(_num(col.total, 0))), equippedLabel: eqLabel, ownedLabels: ownedLabels } : null
  };
}
function _logHtml(d) {
  var cells = [
    ['먹은 수', d.eats + '마리', 'fish_clown'],
    ['황금 먹이', d.goldEats + '마리', 'star_gold'],
    ['라이벌 포식', d.rivalEats + '마리', 'shark_mini'],
    ['최고 콤보', '×' + d.bestCombo, 'flame_hot'],
    ['부화한 알', d.hatchN + '개', 'egg'],
    ['지금 크기', d.cmTxt, 'starfish_cute']
  ];
  var grid = '';
  for (var i = 0; i < cells.length; i++) grid += '<span class="v175-log-cell"><img src="' + CHIBI + cells[i][2] + '.png' + AV + '" alt="" draggable="false"><em>' + cells[i][0] + '</em><b>' + _esc(cells[i][1]) + '</b></span>';
  var ranks = '';
  if (d.top.length) {
    for (var j = 0; j < d.top.length; j++) { var t = d.top[j]; var nm = String(t.name || (t.isPlayer ? '나' : '') || '이름 없음'); ranks += '<span class="v175-log-row' + (t.isPlayer ? ' me' : '') + '"><i class="v175-log-rk">' + t.rank + '위</i><b class="v175-log-nm">' + _esc(nm) + (t.isPlayer && nm !== '나' ? ' · 나' : '') + '</b><em class="v175-log-cm">' + _num(t.cm, 0).toFixed(1) + 'cm</em></span>'; }
  } else ranks = '<span class="v175-log-empty">지금은 순위를 불러오는 중이에요</span>';
  var dex = '';
  if (d.col) {
    dex = '<div class="v175-log-dex-top"><b>보유 ' + d.col.ownedCount + ' / ' + d.col.total + '</b>' + (d.col.equippedLabel ? '<span>장착 · ' + _esc(d.col.equippedLabel) + '</span>' : '') + '</div>';
    if (d.col.ownedLabels.length) {
      var tags = ''; var cap = Math.min(d.col.ownedLabels.length, 10);
      for (var k = 0; k < cap; k++) tags += '<span class="v175-log-tag">' + _esc(d.col.ownedLabels[k]) + '</span>';
      if (d.col.ownedLabels.length > cap) tags += '<span class="v175-log-tag more">+' + (d.col.ownedLabels.length - cap) + '</span>';
      dex += '<div class="v175-log-tags">' + tags + '</div>';
    }
  } else dex = '<span class="v175-log-empty">도감 정보를 불러오는 중이에요</span>';
  return '<div class="v175-log-sec"><div class="v175-log-sec-t"><span>이번 판 어획</span><em>Lv.' + d.lv + ' · ' + d.rank + '위</em></div><div class="v175-log-grid">' + grid + '</div></div>' +
    '<div class="v175-log-sec"><div class="v175-log-sec-t"><span>실시간 순위 TOP 5</span><em>점수 ' + d.score + '</em></div><div class="v175-log-rank">' + ranks + '</div></div>' +
    '<div class="v175-log-sec"><div class="v175-log-sec-t"><span>내 물고기 도감</span><em></em></div>' + dex + '</div>';
}
function renderLogPanel(force) {
  if (!ensureLogDom() || !logBodyEl) return false;
  var d = logData();
  var sig = d.eats + '|' + d.goldEats + '|' + d.rivalEats + '|' + d.bestCombo + '|' + d.hatchN + '|' + d.lv + '|' + d.rank + '|' + d.score + '|' + d.cmTxt + '|' + (d.col ? d.col.ownedCount + '/' + d.col.total + '/' + d.col.equippedLabel : 'x') + '|' + d.top.map(function (t) { return t.rank + t.name + t.cm; }).join(',');
  if (!force && sig === logSig) return false;
  logSig = sig;
  logBodyEl.innerHTML = _logHtml(d);
  return true;
}
function updateLogPanel() { if (!logOpen) return false; return renderLogPanel(false); }

function isQuestPanelOpen() { return !!panelOpen; }

function _anyBlockingModalOpen() {
  try {
    var doc = _doc(); if (!doc) return false;
    var em = doc.getElementById('aquaEggModal'); if (em && em.classList && em.classList.contains('open')) return true;
    var ap = doc.getElementById('arcadePause'); if (ap && (ap.open || ap.getAttribute('open') != null)) return true;
    if (doc.body && doc.body.classList && doc.body.classList.contains('aeg-open')) return true;
    return false;
  } catch (e) { return false; }
}

function openQuestPanel(opt) {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    if (!ensureDom() || !panelEl) return false;
    if (shopOpen) closeShopPanel({ silent: true, keepPause: true });
    if (logOpen) closeLogPanel({ silent: true, keepPause: true });
    refreshDaily(); try { pollAqua(); } catch (e0) {}
    panelOpen = true;
    panelEl.classList.add('open');
    panelEl.setAttribute('aria-hidden', 'false');
    _setBodyOpenClass(true);
    renderQuestPanel(true);
    /* 패널이 열려 있으면 획득 토스트는 카드 헤더 바로 아래에 인라인으로 — 모달(z 700) 뒤에 묻히지 않고 어느 화면비에서도 겹침 0 */
    _placeToastInPanel(toastEl);
    _pauseForPanel();
    try { var xb = panelEl.querySelector ? panelEl.querySelector('[data-v175q-close]') : null; if (xb && xb.focus) xb.focus({ preventScroll: true }); } catch (e3) {}
    stats.opens++;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function openShopPanel(opt) {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    if (!ensureShopDom() || !shopEl) return false;
    if (panelOpen) closeQuestPanel({ silent: true, keepPause: true });
    if (logOpen) closeLogPanel({ silent: true, keepPause: true });
    shopOpen = true;
    shopEl.classList.add('open');
    shopEl.setAttribute('aria-hidden', 'false');
    _setBodyOpenClass(true);
    renderShopPanel(true);
    _placeToastInPanel(toastEl);
    _pauseForPanel();
    try { var xb = shopEl.querySelector ? shopEl.querySelector('[data-v175sh-close]') : null; if (xb && xb.focus) xb.focus({ preventScroll: true }); } catch (e3) {}
    stats.opens++;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function openLogPanel(opt) {
  try {
    var doc = _doc(); if (!doc || !doc.body) return false;
    if (!ensureLogDom() || !logEl) return false;
    if (panelOpen) closeQuestPanel({ silent: true, keepPause: true });
    if (shopOpen) closeShopPanel({ silent: true, keepPause: true });
    logOpen = true;
    logEl.classList.add('open');
    logEl.setAttribute('aria-hidden', 'false');
    _setBodyOpenClass(true);
    renderLogPanel(true);
    _placeToastInPanel(toastEl);
    _pauseForPanel();
    try { var xb = logEl.querySelector ? logEl.querySelector('[data-v175lg-close]') : null; if (xb && xb.focus) xb.focus({ preventScroll: true }); } catch (e3) {}
    stats.opens++;
    return true;
  } catch (e) { stats.errors++; return false; }
}

function restoreCanvasFocus() {
  try {
    var doc = _doc(); if (!doc) return null;
    var cv = null;
    try { cv = (doc.querySelector && (doc.querySelector('#aquaHud canvas.v108-aq3d') || doc.querySelector('#aquaHud canvas') || doc.querySelector('#arcadePlay canvas'))) || null; } catch (e0) { cv = null; }
    if (!cv) return null;
    try { if (cv.hasAttribute && !cv.hasAttribute('tabindex')) cv.setAttribute('tabindex', '-1'); } catch (e1) {}
    try { if (cv.focus) cv.focus({ preventScroll: true }); } catch (e2) { try { cv.focus(); } catch (e3) {} }
    return cv;
  } catch (e) { stats.errors++; return null; }
}

function closeQuestPanel(opt) {
  opt = opt || {};
  try {
    if (!panelOpen && !panelEl) return false;
    panelOpen = false;
    if (panelEl) { panelEl.classList.remove('open'); panelEl.setAttribute('aria-hidden', 'true'); }
    _afterPanelClosed(opt);
    return true;
  } catch (e) { stats.errors++; return false; }
}
function closeShopPanel(opt) {
  opt = opt || {};
  try {
    if (!shopOpen && !shopEl) return false;
    shopOpen = false;
    if (shopEl) { shopEl.classList.remove('open'); shopEl.setAttribute('aria-hidden', 'true'); }
    _afterPanelClosed(opt);
    return true;
  } catch (e) { stats.errors++; return false; }
}
function closeLogPanel(opt) {
  opt = opt || {};
  try {
    if (!logOpen && !logEl) return false;
    logOpen = false;
    if (logEl) { logEl.classList.remove('open'); logEl.setAttribute('aria-hidden', 'true'); }
    _afterPanelClosed(opt);
    return true;
  } catch (e) { stats.errors++; return false; }
}
function closeAllPanels(opt) {
  opt = opt || {};
  var any = false;
  try {
    if (panelOpen) { panelOpen = false; if (panelEl) { panelEl.classList.remove('open'); panelEl.setAttribute('aria-hidden', 'true'); } any = true; }
    if (shopOpen) { shopOpen = false; if (shopEl) { shopEl.classList.remove('open'); shopEl.setAttribute('aria-hidden', 'true'); } any = true; }
    if (logOpen) { logOpen = false; if (logEl) { logEl.classList.remove('open'); logEl.setAttribute('aria-hidden', 'true'); } any = true; }
    if (any) _afterPanelClosed(opt);
  } catch (e) { stats.errors++; }
  return any;
}
function toggleQuestPanel() { return panelOpen ? closeQuestPanel() : openQuestPanel(); }
function isShopPanelOpen() { return !!shopOpen; }
function isLogPanelOpen() { return !!logOpen; }

/* ---- 획득 배지 토스트 — 항상 최대 1개(요소 재사용 · 내용 교체 · 타이머 리셋) ---- */
function _placeToastInPanel(el) {
  try {
    if (!el || !_anyPanelOpen()) return false;
    var els = _openPanelEls(); var host = els.length ? els[els.length - 1] : null;
    if (!host || !host.querySelector) return false;
    var card = host.querySelector('.v175-aq-qp-card'); var head = host.querySelector('.v175-aq-qp-head');
    if (card && head && head.parentNode === card && el.parentNode !== card) { card.insertBefore(el, head.nextSibling); return true; }
    return false;
  } catch (e) { return false; }
}
function ensureToastEl() {
  try {
    var doc = _doc(); if (!doc || !doc.body) return null;
    if (toastEl && toastEl.parentNode) return toastEl;
    toastEl = doc.getElementById('v175GrantToast');
    if (!toastEl) {
      toastEl = doc.createElement('div');
      toastEl.id = 'v175GrantToast';
      toastEl.className = 'v175-gt';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      toastEl.setAttribute('aria-hidden', 'true');
      if (!_placeToastInPanel(toastEl)) doc.body.appendChild(toastEl);
    } else if (_anyPanelOpen()) _placeToastInPanel(toastEl);
    return toastEl;
  } catch (e) { stats.errors++; return null; }
}
function showGrantToast(granted, opt) {
  try {
    var el = ensureToastEl(); if (!el) return null;
    if (_anyPanelOpen()) _placeToastInPanel(el);
    var list = [];
    if (granted) for (var i = 0; i < granted.length; i++) { var x = granted[i]; if (x && _num(x.n, 0) > 0 && ITEMS[x.key]) list.push({ key: x.key, n: Math.floor(_num(x.n, 0)) }); }
    if (!list.length) return null;
    var html = '<span class="v175-gt-k">획득!</span>';
    for (var j = 0; j < list.length && j < 3; j++) {
      html += '<span class="v175-gt-it"><img src="' + CHIBI + ITEMS[list[j].key].icon + '.png' + AV + '" alt="" draggable="false"><b>' + _esc(ITEMS[list[j].key].ko) + ' +' + list[j].n + '</b></span>';
    }
    el.innerHTML = html;
    el.setAttribute('aria-hidden', 'false');
    try { el.classList.add('on'); } catch (e0) {}
    try { if (toastT && typeof clearTimeout === 'function') clearTimeout(toastT); } catch (e1) {}
    toastT = 0;
    if (typeof setTimeout === 'function') {
      toastT = setTimeout(function () { try { el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); } catch (e) {} toastT = 0; }, TOAST_MS);
    }
    stats.toasts++;
    return { el: el, count: list.length, text: list.map(function (x) { return ITEMS[x.key].ko + ' +' + x.n; }).join(' · ') };
  } catch (e) { stats.errors++; return null; }
}
function hideGrantToast() {
  try { if (toastT && typeof clearTimeout === 'function') clearTimeout(toastT); } catch (e0) {}
  toastT = 0;
  try { if (toastEl) { toastEl.classList.remove('on'); toastEl.setAttribute('aria-hidden', 'true'); } } catch (e1) {}
  return true;
}

/* ---- 마을/오락실 허브 순환 가이드 요약 카드 (#arcadeBody 맨 위) ---- */
function guideChips() {
  var out = [];
  for (var i = 0; i < LOOP_ORDER.length; i++) { var d = LOOPS[LOOP_ORDER[i]]; out.push({ gameId: d.id, ko: d.ko, target: d.target, gives: d.gives.slice() }); }
  return out;
}
function ensureGuide() {
  try {
    var doc = _doc(); if (!doc) return null;
    var body = doc.getElementById ? doc.getElementById('arcadeBody') : null; if (!body) return null;
    var el = doc.getElementById('v175LoopGuide');
    var chips = '';
    for (var i = 0; i < LOOP_ORDER.length; i++) {
      var d = LOOPS[LOOP_ORDER[i]]; var it = ITEMS[d.gives[0]] || { icon: 'gift_box' };
      chips += '<span class="v175-lg-chip" data-v175l-game="' + d.id + '">' +
        '<img src="' + CHIBI + it.icon + '.png' + AV + '" alt="" draggable="false">' +
        '<b>' + _esc(d.ko) + '</b><i aria-hidden="true">→</i><em>' + _esc(d.target) + '</em></span>';
    }
    var html = '<div class="v175-lg-head"><img src="' + CHIBI + 'refresh_retry.png' + AV + '" alt="" draggable="false"><b>미니게임 → 본게임 순환 보상</b><span>한 판이 본게임 성장으로 이어져요</span></div>' +
      '<div class="v175-lg-chips">' + chips + '</div>';
    if (!el) {
      el = doc.createElement('section');
      el.id = 'v175LoopGuide';
      el.className = 'v175-lg';
      el.setAttribute('aria-label', '미니게임 → 본게임 순환 보상');
      if (body.firstChild && body.insertBefore) body.insertBefore(el, body.firstChild); else body.appendChild(el);
    }
    if (el.__v175html !== html) { el.innerHTML = html; el.__v175html = html; }
    stats.guides++;
    return el;
  } catch (e) { stats.errors++; return null; }
}
function injectGuide() { return ensureGuide(); }

/* ================================================================ 6) 런타임 훅 (기존 파일 무접촉 — 함수 감싸기) */
function hookOnce(obj, key, factory) {
  try {
    if (!obj || typeof obj[key] !== 'function') return false;
    if (obj[key].__v175el) return true;
    var orig = obj[key];
    var wrapped = factory(orig);
    wrapped.__v175el = true; wrapped.__v175elOrig = orig;
    obj[key] = wrapped; return true;
  } catch (e) { stats.errors++; return false; }
}
function hookDataApi() {
  try {
    hookOnce(D, 'arcadeResult', function (orig) {
      return function (gameId, res) {
        var out = orig.apply(this, arguments);
        try { if (out && typeof out === 'object') onArcadeResult(gameId, res); } catch (e) { stats.errors++; }
        return out;
      };
    });
    return true;
  } catch (e) { stats.errors++; return false; }
}
function hookHub() {
  try {
    var A = D.UI && D.UI.arcade; if (!A) return false;
    return hookOnce(A, 'renderHub', function (orig) {
      return function () {
        var out = orig.apply(this, arguments);
        try { ensureGuide(); } catch (e) { stats.errors++; }
        return out;
      };
    });
  } catch (e) { stats.errors++; return false; }
}

function bindEvents() {
  try {
    var doc = _doc(); if (!doc || typeof doc.addEventListener !== 'function') return false;
    if (docBound) return true;
    docBound = true;
    doc.addEventListener('click', function (ev) {
      try {
        var t = ev && ev.target; if (!t || typeof t.closest !== 'function') return;
        /* ① 「오션 먹방!」 좌측 칩 3종 — 각자 이름에 딱 맞는 전용 패널 (원래 v168 칩 핸들러로 전파 차단)
              물고기 로그 → #v175AqLogPanel · 상점 → #v175AqShopPanel · 퀘스트 → #v175AqQuestPanel */
        var chip = t.closest('[data-aq168]');
        if (chip) {
          var key = chip.getAttribute('data-aq168');
          if (key === 'quest' || key === 'shop' || key === 'log') {
            try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {}
            try { if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); } catch (e1) {}
            if (key === 'quest') { if (panelOpen) closeQuestPanel(); else openQuestPanel(); }
            else if (key === 'shop') { if (shopOpen) closeShopPanel(); else openShopPanel(); }
            else { if (logOpen) closeLogPanel(); else openLogPanel(); }
            return;
          }
        }
        /* 상점 패널 — 구매·닫기·백드롭 */
        if (shopOpen && shopEl && shopEl.contains && shopEl.contains(t)) {
          var sx = t.closest('[data-v175sh-close]');
          if (sx) { try { ev.preventDefault(); } catch (eS0) {} closeShopPanel(); return; }
          var sb = t.closest('[data-v175sh-buy]');
          if (sb) { try { ev.preventDefault(); } catch (eS1) {} if (!sb.disabled) buyShopStat(sb.getAttribute('data-v175sh-buy')); return; }
          if (t === shopEl) { closeShopPanel(); return; }
        }
        /* 물고기 로그 패널 — 닫기·백드롭 */
        if (logOpen && logEl && logEl.contains && logEl.contains(t)) {
          var lx = t.closest('[data-v175lg-close]');
          if (lx) { try { ev.preventDefault(); } catch (eL0) {} closeLogPanel(); return; }
          if (t === logEl) { closeLogPanel(); return; }
        }
        if (panelOpen && panelEl && panelEl.contains && panelEl.contains(t)) {
          var xb = t.closest('[data-v175q-close]');
          if (xb) { try { ev.preventDefault(); } catch (e2) {} closeQuestPanel(); return; }
          var cb = t.closest('[data-v175q-claim]');
          if (cb) { try { ev.preventDefault(); } catch (e3) {} if (!cb.disabled) claimQuest(cb.getAttribute('data-v175q-claim')); return; }
          if (t === panelEl) { closeQuestPanel(); return; }
        }
      } catch (e) { stats.errors++; }
    }, true);
    doc.addEventListener('keydown', function (ev) {
      try { if (_anyPanelOpen() && ev && (ev.key === 'Escape' || ev.keyCode === 27)) { try { ev.preventDefault(); } catch (e0) {} closeAllPanels(); } } catch (e) { stats.errors++; }
    }, true);
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* 44641: 좌측 칩 빨간 배지 — 숫자가 0 이면 숨김(data-v175zero=1 → CSS display:none) */
function syncChipBadges() {
  try {
    var doc = _doc(); if (!doc || !doc.querySelectorAll) return 0;
    var els = doc.querySelectorAll('#aqV168Chips .aqv168-chip-n');
    var changed = 0;
    for (var i = 0; i < els.length; i++) {
      var el = els[i]; var txt = String(el.textContent == null ? '' : el.textContent).trim();
      var zero = (!txt || txt === '0' || txt === 'NaN' || txt === '0%' || /^0(\s|$)/.test(txt));
      var want = zero ? '1' : '0';
      var cur = el.getAttribute ? el.getAttribute('data-v175zero') : null;
      if (cur !== want) { if (el.setAttribute) el.setAttribute('data-v175zero', want); changed++; }
    }
    return changed;
  } catch (e) { stats.errors++; return 0; }
}

/* ================================================================ 7) 틱 · 설치 */
function tick() {
  stats.ticks++;
  try {
    /* v181 병렬 3 (#72484): 미니게임 배타 모드(아쿠아 패널 제외)에서는 400ms 본게임 칩·배지 동기화 0 */
    try { var _MX = (typeof window !== 'undefined' && window.CPL && window.CPL.MinigameExclusive); var _AR = W && W.arcade; if (_MX && _MX.isOn && _MX.isOn() && !(_AR && _AR.active === 'aqua')) { stats.skipped = (stats.skipped || 0) + 1; return stats.ticks; } } catch (e0) {}
    refreshDaily();
    pollAqua();
    syncChipBadges();
    if (_anyPanelOpen()) {
      if (W.arcade && W.arcade.active && W.arcade.active !== 'aqua') closeAllPanels({ silent: true });
      else { if (panelOpen) updateQuestPanel(); if (shopOpen) updateShopPanel(); if (logOpen) updateLogPanel(); }
    }
  } catch (e) { stats.errors++; }
  return stats.ticks;
}
function startTick() {
  try {
    if (tickTimer || typeof setInterval !== 'function') return tickTimer;
    tickTimer = setInterval(function () { try { tick(); } catch (e) {} }, TICK_MS);
  } catch (e) { tickTimer = 0; }
  return tickTimer;
}
function stop() {
  try { if (tickTimer && typeof clearInterval === 'function') clearInterval(tickTimer); } catch (e0) {}
  tickTimer = 0;
  try { if (toastT && typeof clearTimeout === 'function') clearTimeout(toastT); } catch (e1) {}
  toastT = 0;
  return true;
}
function install() {
  try {
    ensureState();
    hookDataApi(); hookHub(); bindEvents(); installCss(); ensureDom(); ensureShopDom(); ensureLogDom(); startTick();
    stats.installs++;
    return true;
  } catch (e) { stats.errors++; return false; }
}
function boot() { return install(); }
function statsView() { return { installs: stats.installs, ticks: stats.ticks, grants: stats.grants, claims: stats.claims, toasts: stats.toasts, opens: stats.opens, observed: stats.observed, guides: stats.guides, saves: stats.saves, loads: stats.loads, buys: stats.buys, errors: stats.errors }; }

function _resetAll(opt) {
  try { stop(); } catch (e0) {}
  S = null; AQ_LAST.eats = 0; AQ_LAST.hatchN = 0; AQ_LAST.frenzy = 0;
  panelSig = ''; shopSig = ''; logSig = ''; panelOpen = false; shopOpen = false; logOpen = false; pausedByPanel = false; prevArcadePaused = false;
  try { if (panelEl) { panelEl.classList.remove('open'); panelEl.setAttribute('aria-hidden', 'true'); } } catch (e1) {}
  try { if (shopEl) { shopEl.classList.remove('open'); shopEl.setAttribute('aria-hidden', 'true'); } } catch (e1b) {}
  try { if (logEl) { logEl.classList.remove('open'); logEl.setAttribute('aria-hidden', 'true'); } } catch (e1c) {}
  try { var doc = _doc(); if (doc && doc.body) doc.body.classList.remove('v175-aq-qopen'); } catch (e2) {}
  try { hideGrantToast(); } catch (e3) {}
  if (!opt || opt.store !== false) { try { var ls = _ls(); if (ls && ls.removeItem) ls.removeItem(STORE_KEY); } catch (e4) {} }
  return true;
}

/* ================================================================ 8) 공개 API */
var API = {
  version: VERSION, name: NAME, STORE_KEY: STORE_KEY, STYLE_ID: STYLE_ID, CSS_HREF: CSS_HREF, AV: AV, CHIBI: CHIBI,
  GAMES: LOOP_ORDER.slice(), LOOP_ORDER: LOOP_ORDER.slice(), LOOPS: LOOPS, ITEMS: ITEMS, ITEM_ORDER: ITEM_ORDER.slice(), QUESTS: QUESTS,
  TICK_MS: TICK_MS, TOAST_MS: TOAST_MS, LOG_MAX: LOG_MAX,
  defaultState: defaultState, sanitize: sanitize, state: state, ensureState: ensureState, load: load, save: save, dayKey: dayKey,
  rewardsFor: rewardsFor, rewardText: rewardText, grantBundle: grantBundle, onArcadeResult: onArcadeResult, grantMinigame: grantMinigame,
  observeAqua: observeAqua, pollAqua: pollAqua, questViews: questViews, claimQuest: claimQuest, guideChips: guideChips, _aqLast: _aqLast,
  installCss: installCss, ensureDom: ensureDom, ensureShopDom: ensureShopDom, ensureLogDom: ensureLogDom,
  renderQuestPanel: renderQuestPanel, updateQuestPanel: updateQuestPanel,
  openQuestPanel: openQuestPanel, closeQuestPanel: closeQuestPanel, toggleQuestPanel: toggleQuestPanel, isQuestPanelOpen: isQuestPanelOpen,
  shopState: shopState, renderShopPanel: renderShopPanel, updateShopPanel: updateShopPanel,
  openShopPanel: openShopPanel, closeShopPanel: closeShopPanel, isShopPanelOpen: isShopPanelOpen, buyShopStat: buyShopStat,
  logData: logData, renderLogPanel: renderLogPanel, updateLogPanel: updateLogPanel,
  openLogPanel: openLogPanel, closeLogPanel: closeLogPanel, isLogPanelOpen: isLogPanelOpen,
  closeAllPanels: closeAllPanels, syncChipBadges: syncChipBadges, SHOP_DEFS: SHOP_DEFS, SHOP_MAX_LV: SHOP_MAX_LV,
  restoreCanvasFocus: restoreCanvasFocus, showGrantToast: showGrantToast, hideGrantToast: hideGrantToast,
  ensureGuide: ensureGuide, injectGuide: injectGuide, hookDataApi: hookDataApi, hookHub: hookHub, bindEvents: bindEvents,
  install: install, boot: boot, tick: tick, stop: stop, stats: statsView, _resetAll: _resetAll,
  _setClock: function (fn) { _nowFn = (typeof fn === 'function') ? fn : function () { return Date.now(); }; },
  _resetClock: function () { _nowFn = function () { return Date.now(); }; }
};

D.V175EconLoop = API; D.EconLoop = API; root.V175EconLoop = API; root.EconLoop = API;
try { if (!root.D) root.D = D; if (root.D) root.D.V175EconLoop = API; } catch (e) {}
root.CPL = D;

try { boot(); } catch (e) {}

})(typeof window !== 'undefined' ? window : this);
