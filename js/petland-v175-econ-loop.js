/* ============================================================================
   ♻️ 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=174 — v175 병렬 4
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
var CSS_HREF = 'style-v175-econ-loop.css?v=174';
var AV = '?v=174';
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

var stats = { installs: 0, ticks: 0, grants: 0, claims: 0, toasts: 0, opens: 0, observed: 0, guides: 0, saves: 0, loads: 0, errors: 0 };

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
  if (gid === 'aqua' && panelOpen) { try { closeQuestPanel({ silent: true }); } catch (e2) {} }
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

/* ================================================================ 5) CSS 주입 · DOM (퀘스트 패널 · 획득 토스트 · 허브 가이드) */
var panelEl = null, listEl = null, toastEl = null, toastT = 0;
var panelOpen = false, panelSig = '', pausedByPanel = false, prevArcadePaused = false;
var tickTimer = 0, docBound = false;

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
    refreshDaily(); try { pollAqua(); } catch (e0) {}
    panelOpen = true;
    panelEl.classList.add('open');
    panelEl.setAttribute('aria-hidden', 'false');
    try { doc.body.classList.add('v175-aq-qopen'); } catch (e1) {}
    renderQuestPanel(true);
    /* 패널이 열려 있으면 획득 토스트는 카드 헤더 바로 아래에 인라인으로 — 모달(z 700) 뒤에 묻히지 않고 어느 화면비에서도 겹침 0 */
    _placeToastInPanel(toastEl);
    pausedByPanel = false; prevArcadePaused = false;
    try {
      if (W.arcade && W.arcade.active === 'aqua') {
        prevArcadePaused = !!W.arcade.paused;
        if (!prevArcadePaused) { W.arcade.paused = true; pausedByPanel = true; }
      }
    } catch (e2) {}
    try { var xb = panelEl.querySelector ? panelEl.querySelector('[data-v175q-close]') : null; if (xb && xb.focus) xb.focus({ preventScroll: true }); } catch (e3) {}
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
    var doc = _doc();
    if (!panelOpen && !panelEl) return false;
    panelOpen = false;
    if (panelEl) { panelEl.classList.remove('open'); panelEl.setAttribute('aria-hidden', 'true'); }
    try { if (doc && doc.body) doc.body.classList.remove('v175-aq-qopen'); } catch (e1) {}
    /* 패널 밖으로 나오면 획득 토스트는 다시 body 직속(전역 안전 구역)으로 */
    try { if (doc && doc.body && toastEl && toastEl.parentNode && toastEl.parentNode !== doc.body) doc.body.appendChild(toastEl); } catch (eT) {}
    try {
      if (pausedByPanel && W.arcade && W.arcade.active === 'aqua' && !_anyBlockingModalOpen()) W.arcade.paused = false;
    } catch (e2) {}
    pausedByPanel = false;
    if (!opt.silent) restoreCanvasFocus();
    return true;
  } catch (e) { stats.errors++; return false; }
}
function toggleQuestPanel() { return panelOpen ? closeQuestPanel() : openQuestPanel(); }

/* ---- 획득 배지 토스트 — 항상 최대 1개(요소 재사용 · 내용 교체 · 타이머 리셋) ---- */
function _placeToastInPanel(el) {
  try {
    if (!panelOpen || !panelEl || !el || !panelEl.querySelector) return false;
    var card = panelEl.querySelector('.v175-aq-qp-card'); var head = panelEl.querySelector('.v175-aq-qp-head');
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
    } else if (panelOpen) _placeToastInPanel(toastEl);
    return toastEl;
  } catch (e) { stats.errors++; return null; }
}
function showGrantToast(granted, opt) {
  try {
    var el = ensureToastEl(); if (!el) return null;
    if (panelOpen) _placeToastInPanel(el);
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
        /* ① 「오션 먹방!」 좌측 퀘스트 칩 → 임시 aqToast 대신 진짜 DOM 패널 (원래 v168 칩 핸들러로 전파 차단) */
        var chip = t.closest('[data-aq168="quest"]');
        if (chip) {
          try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {}
          try { if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); } catch (e1) {}
          if (panelOpen) closeQuestPanel(); else openQuestPanel();
          return;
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
      try { if (panelOpen && ev && (ev.key === 'Escape' || ev.keyCode === 27)) { try { ev.preventDefault(); } catch (e0) {} closeQuestPanel(); } } catch (e) { stats.errors++; }
    }, true);
    return true;
  } catch (e) { stats.errors++; return false; }
}

/* ================================================================ 7) 틱 · 설치 */
function tick() {
  stats.ticks++;
  try {
    refreshDaily();
    pollAqua();
    if (panelOpen) {
      if (W.arcade && W.arcade.active && W.arcade.active !== 'aqua') closeQuestPanel({ silent: true });
      else updateQuestPanel();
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
    hookDataApi(); hookHub(); bindEvents(); installCss(); ensureDom(); startTick();
    stats.installs++;
    return true;
  } catch (e) { stats.errors++; return false; }
}
function boot() { return install(); }
function statsView() { return { installs: stats.installs, ticks: stats.ticks, grants: stats.grants, claims: stats.claims, toasts: stats.toasts, opens: stats.opens, observed: stats.observed, guides: stats.guides, saves: stats.saves, loads: stats.loads, errors: stats.errors }; }

function _resetAll(opt) {
  try { stop(); } catch (e0) {}
  S = null; AQ_LAST.eats = 0; AQ_LAST.hatchN = 0; AQ_LAST.frenzy = 0;
  panelSig = ''; panelOpen = false; pausedByPanel = false; prevArcadePaused = false;
  try { if (panelEl) { panelEl.classList.remove('open'); panelEl.setAttribute('aria-hidden', 'true'); } } catch (e1) {}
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
  installCss: installCss, ensureDom: ensureDom, renderQuestPanel: renderQuestPanel, updateQuestPanel: updateQuestPanel,
  openQuestPanel: openQuestPanel, closeQuestPanel: closeQuestPanel, toggleQuestPanel: toggleQuestPanel, isQuestPanelOpen: isQuestPanelOpen,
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
