/* ⚔️ 팡팡 펫 월드 v152 병렬 7 — 「팡팡 러시!」 라스트워(Last Warzone / Last War: Survival) 정석 업그레이드 (독립 확장 모듈 · Node 고속)
   ────────────────────────────────────────────────────────────────────────────────────────────────
   기존 js/petland-arcade.js · index.html · style-*.css 는 단 1바이트도 건드리지 않는 신규 독립 모듈.
   런타임 훅: W.arcadeStart · W.updateArcade · W.arcadeQuit · W.onArcadeEnd · W.arcadeState 안전 래핑(+lazy 재후킹)
   + 신규 3D 오브젝트/ HUD DOM / 로비·결과 강화 보드를 이 모듈이 직접 만든다. SAVE_KEY/SAVE_VERSION 불변
   (D.game.arcade.lastwar 하위 키에만 영구 저장 → 구 세이브 자동 호환).

   5대 Last War 루프
     ① 숫자 배럴/타이어 장벽 — 좌/우 레인에 HP 숫자 3D 판(25 → 10K 스케일) · 쏴서 HP 0 → 뒤 게이트 해방
        (+1 아군 / ATK +150% / 연사 ×2 / +코인). 안 부수고 지나가면 충돌 피해, 반대 레인으로 피하면 무피해.
     ② 우측 세로 진행도 바(0→100% · 상단 보스 마크 · 하단 출발 · 내 펫 아이콘 이동) + NEW BEST! + 코인 100% 보존.
     ③ 로비 4종 영구 업그레이드 머신 — v160 리뉴얼: 소프트 팔레트(연사 #4A78D0 · 공격력 #D06A57 · 수익 #C98A2E · 시작 분대원 #7C65C9)
        · 카드별 정확 지표(발사속도/공격력/수익 배율/분대원) · 한글 전용 · 구매 가능 시 딥틸 #167C6E(분대원 웜골드 #D99326) 버튼 + 구매 직후 "공격력 UP! +X DPS" 팝업.
        · 펼침 카드 안 [전체 지도][▶ 바로 플레이] 바로 아래에 배치 — 카드 헤더·시작 버튼·보드가 한 화면에 함께 보인다.
     ④ 감금 영웅(HELP!) 구출 — 코스 46% 측면 우리를 쏴서 부수면 빅 웨폰 영웅 합류(+5 분대 · ATK ×2 · 3D 영웅 추격).
     ⑤ 막판 거대 보스 「LAST WAR 워로드」 — 75%부터 HP 바 노출 · 압박 돌진(3회 돌파 시 분대 붕괴)
        → 도달 전 녹이면 VICTORY! + 별 1~3 + 대량 보상, 실패해도 NEW BEST! + 코인 보존 + 바로 강화 유도.
     + lwSfx: WebAudio 기반 라스트워 전용 찰진 효과음 8종(barrelHit·barrelBreak·gateGood·gateBad·rescue·upgrade·newBest·victory)
       — GameAudio 뮤트/볼륨 설정 존중, audio.js 무수정.

   금지: 평면 RingGeometry · Sprite · 캔버스 원호(ctx.arc) 0개 — 모든 비주얼은 3D 메쉬 + 웜크림/딥틸 고대비 UI.
   공개: window.LastWar = window.CPL.LASTWAR = V (version 152)
   ──────────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';
if (!root) return;

var VERSION = 152;
var TAU = Math.PI * 2;

/* ================================================================ 0) 공용 헬퍼 · 토큰 */
function getD() { return root.CPL || null; }
function getW() { return (root.CPL && root.CPL.W) ? root.CPL.W : null; }
function getDoc() { return root.document || null; }
function num(v, d) { v = +v; return isFinite(v) ? v : d; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function nowMs() { try { return (root.performance && root.performance.now) ? root.performance.now() : Date.now(); } catch (e) { return Date.now(); } }

/* v160 리뉴얼: 원색 100% 채도 → 채도 35~50% 소프트 팔레트 (accent / tint / ink).
   --lwc(강조) · --lwTint(카드 상단 소프트 틴트) · --lwInk(틴트 위 글자) */
var COL = {
  cream: '#FFF9EE', paper: '#F3EFE8', teal: '#1E5B52', tealDark: '#123B38', ink: '#1F2933', sub: '#6E787C',
  gold: '#D99326', green: '#167C6E', hp: '#E84545',
  blue: '#4A78D0', blueTint: '#EAF1FB', blueInk: '#2B58A8',
  red: '#D06A57', redTint: '#FCECE8', redInk: '#B04632',
  orange: '#C98A2E', orangeTint: '#FBF1DF', orangeInk: '#94600F',
  purple: '#7C65C9', purpleTint: '#F0ECFA', purpleInk: '#593F9E'
};

/* ================================================================ 1) 4종 영구 업그레이드 정의 */
var UPGRADES = [
  { id: 'rate',  ko: '연사',      en: 'FIRE RATE', color: COL.blue,   tint: COL.blueTint,   ink: COL.blueInk,   statKo: '발사속도', ic: 'rate',  cur: 'coins',  curKo: '코인', max: 10, base: 35, growth: 1.42, per: 0.08,
    desc: '초당 발사수 +8% / Lv' },
  { id: 'atk',   ko: '공격력',    en: 'DAMAGE',    color: COL.red,    tint: COL.redTint,    ink: COL.redInk,    statKo: '공격력',   ic: 'atk',   cur: 'coins',  curKo: '코인', max: 10, base: 40, growth: 1.45, per: 0.10,
    desc: '탄 데미지 +10% / Lv' },
  { id: 'rev',   ko: '수익',      en: 'REVENUE',   color: COL.orange, tint: COL.orangeTint, ink: COL.orangeInk, statKo: '수익 배율', ic: 'rev',   cur: 'coins',  curKo: '코인', max: 10, base: 30, growth: 1.40, per: 0.15,
    desc: '처치·장벽 코인 +15% / Lv' },
  { id: 'squad', ko: '시작 분대원', en: 'SOLDIER',   color: COL.purple, tint: COL.purpleTint, ink: COL.purpleInk, statKo: '분대원',   ic: 'squad', cur: 'treats', curKo: '진화 사탕', max: 5, base: 1, growth: 1, step: 1, linear: true, per: 1,
    desc: '시작 아군 +1명 / Lv' }
];
var UP_BY_ID = {};
for (var _u = 0; _u < UPGRADES.length; _u++) UP_BY_ID[UPGRADES[_u].id] = UPGRADES[_u];

/* 인런 장벽 해방 보상 사이클 — +1 아군 / ATK +150% / 연사 ×2 / +코인 */
var REWARD_CYCLE = ['squad', 'atk', 'rate', 'coin', 'atk'];
var REWARD_META = {
  squad: { ko: '+1 아군', short: '+1 아군', color: '#16A34A' },
  atk:   { ko: 'ATK +150%', short: 'ATK +150%', color: '#DC2626' },
  rate:  { ko: '연사 ×2', short: '연사 ×2', color: '#2563EB' },
  coin:  { ko: '+코인', short: '+코인', color: '#EA580C' }
};
var BARRIER_FRACS = [0.08, 0.20, 0.32, 0.58, 0.68];   /* 장벽이 분대 앞에 닿는 진행률 */
var RESCUE_FRAC = 0.46;                                /* HELP! 감금 영웅 */
var BOSS_FRAC = 0.75;                                  /* 막판 거대 보스 워로드 */
var BARRIER_HALF_W = 1.35, BARRIER_LANE_X = 2.5;
var RESCUE_X = 3.75, RESCUE_HALF_W = 0.95;
var BOSS_HOLD_Z = -13.0, BOSS_DASH_Z = -4.6, BOSS_HALF_W = 1.72;
var SQUAD_CAP = 140;
var ATK_MULT_CAP = 8, RATE_MUL_CAP = 4;
var FIRECD_FLOOR = 0.022;
/* v162: 배럴 파괴 손맛 — 연속 격파 콤보 창 · 미세 셰이크 세기/쿨다운(상한 RUSH_SHAKE_MAX 0.03 이하) */
var LW_BREAK_COMBO_WINDOW = 2.6;   /* 초 안에 다음 장벽을 부수면 연속 격파 */
var LW_BREAK_SHAKE = 0.02;         /* 미세 흔들림(≤0.03) — 일반 피격 0.03 보다 약하게 */
var LW_BREAK_SHAKE_CD = 0.16;      /* 연속 격파가 겹쳐도 셰이크는 0.16초에 1회만(과도한 진동 0) */

/* ================================================================ 2) 순수 로직 (업그레이드 · 장벽 · 진행도 · 별) */
function cost(id, lv) {
  var u = UP_BY_ID[id]; if (!u) return 0;
  lv = Math.max(0, Math.floor(num(lv, 0)));
  if (u.linear) return Math.max(1, Math.round(u.base + (u.step || 1) * lv));
  return Math.max(1, Math.round(u.base * Math.pow(u.growth, lv)));
}
function maxLv(id) { var u = UP_BY_ID[id]; return u ? u.max : 0; }
function upgradeEffect(id, lv) {
  var u = UP_BY_ID[id]; if (!u) return 0;
  lv = Math.max(0, Math.min(u.max, Math.floor(num(lv, 0))));
  return u.per * lv;
}
/* 업그레이드 4종의 출발 DPS 견적 — 분대원 1명 = 5 DPS(탄 데미지 1 × 초당 5발) 기준 */
function estimateDps(lvls) {
  lvls = lvls || {};
  var sq = 1 + Math.max(0, num(lvls.squad, 0));
  var atk = 1 + 0.10 * Math.max(0, num(lvls.atk, 0));
  var rate = 1 + 0.08 * Math.max(0, num(lvls.rate, 0));
  return Math.round(sq * 5 * atk * rate * 10) / 10;
}
function popupText(id, delta) {
  var u = UP_BY_ID[id]; if (!u) return '';
  if (id === 'rev') return '수익 UP! +15% 코인';
  return u.ko + ' UP! +' + (Math.round(num(delta, 0) * 10) / 10) + ' DPS';
}
function effText(id, lv) {
  var u = UP_BY_ID[id]; if (!u) return '';
  lv = Math.max(0, Math.min(u.max, Math.floor(num(lv, 0))));
  if (id === 'rate') return '초당 발사 +' + Math.round(u.per * lv * 100) + '% → +' + Math.round(u.per * (lv + 1) * 100) + '%';
  if (id === 'atk') return '공격력 +' + Math.round(u.per * lv * 100) + '% → +' + Math.round(u.per * (lv + 1) * 100) + '%';
  if (id === 'rev') return '코인 수익 +' + Math.round(u.per * lv * 100) + '% → +' + Math.round(u.per * (lv + 1) * 100) + '%';
  if (id === 'squad') return '시작 아군 ' + (1 + lv) + '명 → ' + (2 + lv) + '명';
  return '';
}
/* v160: 카드별 현재 지표 — 전 카드 "DPS 5" 중복 표기 제거, 카드에 맞는 값만 정확히 표시 */
function statValue(id, lv) {
  var u = UP_BY_ID[id]; if (!u) return { ko: '', val: '' };
  lv = Math.max(0, Math.min(u.max, Math.floor(num(lv, 0))));
  if (id === 'squad') return { ko: u.statKo, val: (1 + lv) + '명' };
  return { ko: u.statKo, val: '×' + (1 + u.per * lv).toFixed(2) };
}

/* 장벽 HP — 스테이지 1의 25 에서 스테이지 30의 ~10K 까지 (idx 는 판 안 순번) */
function barrierHP(stage, idx) {
  stage = Math.max(1, Math.floor(num(stage, 1)));
  idx = Math.max(0, Math.floor(num(idx, 0)));
  return Math.max(5, Math.round(25 * Math.pow(1.20, stage - 1) * Math.pow(1.18, idx)));
}
function fmtHP(hp) {
  hp = Math.max(0, Math.round(num(hp, 0)));
  if (hp < 1000) return String(hp);
  var k = Math.round(hp / 100) / 10;
  return (k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)) + 'K';
}
function fmtNum(n) { n = Math.max(0, Math.round(num(n, 0))); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function rewardOf(idx) { return REWARD_CYCLE[((Math.max(0, idx | 0) % REWARD_CYCLE.length) + REWARD_CYCLE.length) % REWARD_CYCLE.length]; }
function barrierXOf(idx) { return (idx % 2 === 0) ? -BARRIER_LANE_X : BARRIER_LANE_X; }
function rescueHP(stage) { return Math.max(30, Math.round(barrierHP(stage, 2) * 0.8)); }
function bossHP(dps, stage) {
  dps = Math.max(0, num(dps, 0)); stage = Math.max(1, Math.floor(num(stage, 1)));
  /* v163(44263): 스테이지별 보스 HP 스케일링 상향 — S.1 9초 · S.2 10초는 기존 그대로, S.3+ 는 10 + (stage-2)×2 초 */
  var secs = stage <= 2 ? (8 + (stage % 3)) : (10 + (stage - 2) * 2);
  return Math.max(80, Math.round(dps * secs));
}
function starsFor(trample) { trample = Math.max(0, trample | 0); return trample <= 0 ? 3 : (trample === 1 ? 2 : 1); }
function pctOf(traveled, length) {
  length = Math.max(1e-6, num(length, 1));
  return Math.floor(clamp(num(traveled, 0) / length, 0, 1) * 100 + 1e-6);
}
function starGlyphs(n) { var s = '', k = Math.max(0, Math.min(3, n | 0)); for (var i = 0; i < 3; i++) s += (i < k ? '★' : '☆'); return s; }

/* ================================================================ 3) 영구 저장 (D.game.arcade.lastwar) */
function ensure(Dd) {
  Dd = Dd || getD(); if (!Dd) return null;
  var a = Dd.game && Dd.game.arcade; if (!a) return null;
  var st = a.lastwar;
  if (!st || typeof st !== 'object') st = a.lastwar = {};
  if (!st.lv || typeof st.lv !== 'object') st.lv = {};
  for (var i = 0; i < UPGRADES.length; i++) {
    var u = UPGRADES[i];
    st.lv[u.id] = clamp(Math.floor(num(st.lv[u.id], 0)), 0, u.max);
  }
  st.bestPct = clamp(Math.floor(num(st.bestPct, 0)), 0, 100);
  st.bestStage = Math.max(0, Math.floor(num(st.bestStage, 0)));
  st.runs = Math.max(0, Math.floor(num(st.runs, 0)));
  st.wins = Math.max(0, Math.floor(num(st.wins, 0)));
  st.coinsEarned = Math.max(0, Math.floor(num(st.coinsEarned, 0)));
  return st;
}
function canBuy(Dd, id) {
  Dd = Dd || getD(); var u = UP_BY_ID[id]; if (!Dd || !u) return { ok: false, reason: 'unknown' };
  var st = ensure(Dd); if (!st) return { ok: false, reason: 'nostate' };
  var lv = st.lv[id] | 0; if (lv >= u.max) return { ok: false, reason: 'max', lv: lv, cost: 0, cur: u.cur, have: 0 };
  var c = cost(id, lv); var have = +(Dd.game && Dd.game[u.cur]) || 0;
  return { ok: have >= c, reason: have >= c ? null : 'poor', lv: lv, cost: c, cur: u.cur, have: have };
}
function buy(Dd, id) {
  Dd = Dd || getD(); if (!Dd) return { ok: false, reason: 'noctx' };
  var u = UP_BY_ID[id]; if (!u) return { ok: false, reason: 'unknown' };
  var st = ensure(Dd); if (!st) return { ok: false, reason: 'nostate' };
  var lv = st.lv[id] | 0; if (lv >= u.max) return { ok: false, reason: 'max', id: id, lv: lv };
  var c = cost(id, lv); var have = +(Dd.game[u.cur] || 0);
  if (have < c) return { ok: false, reason: 'poor', id: id, lv: lv, cost: c, cur: u.cur, have: have };
  var before = estimateDps(st.lv);
  Dd.game[u.cur] = have - c; st.lv[id] = lv + 1;
  var after = estimateDps(st.lv);
  try { if (typeof Dd.save === 'function') Dd.save(); } catch (e) {}
  var delta = Math.round((after - before) * 10) / 10;
  return { ok: true, id: id, lv: lv + 1, cost: c, cur: u.cur, dps: after, delta: delta, pop: popupText(id, delta) };
}

/* ================================================================ 4) lwSfx — 라스트워 전용 WebAudio 효과음 8종
   기존 audio.js 는 무수정. GameAudio.isMuted()/getVolumes() 와 D.game.settings 를 존중해 뮤트면 0(무음·false).
   모든 호출은 예외 0 · 스로틀 · 오디오 미지원(jsdom 등) 안전 강등. */
var lwSfx = (function () {
  var ctx = null, last = {}, stats = { plays: 0, blocked: 0, errors: 0, byName: {} };
  var MIN = { barrelHit: 0.06, barrelBreak: 0.05, gateGood: 0.08, gateBad: 0.12, rescue: 0.25, upgrade: 0.08, newBest: 0.4, victory: 0.5 };
  var NAMES = ['barrelHit', 'barrelBreak', 'gateGood', 'gateBad', 'rescue', 'upgrade', 'newBest', 'victory'];
  function volK() {
    try {
      var GA = root.GameAudio || null, k = 1, used = false;
      if (GA) {
        if (typeof GA.isMuted === 'function' && GA.isMuted()) return 0;
        if (typeof GA.getVolumes === 'function') {
          var vv = GA.getVolumes();
          if (vv && vv.sfx != null) { var s = +vv.sfx; if (!(s > 0)) return 0; k = clamp(s, 0, 1); used = true; }
        }
      }
      var Dd = getD(); var st = Dd && Dd.game && Dd.game.settings;
      if (st) {
        if (st.muted) return 0;
        if (!used && st.sfx != null) { var s2 = +st.sfx; if (!(s2 > 0)) return 0; k = clamp(s2, 0, 1); }
      }
      return k;
    } catch (e) { return 0; }
  }
  function getCtx() {
    try {
      if (ctx) { if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) {} } return ctx; }
      var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
      ctx = new AC();
      if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) {} }
      return ctx;
    } catch (e) { stats.errors++; ctx = null; return null; }
  }
  function tone(c, t0, o) {
    var dur = Math.max(0.02, o.dur || 0.15), vol = Math.max(0.0002, o.vol || 0.15);
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'triangle';
    if (osc.frequency) {
      if (osc.frequency.setValueAtTime) osc.frequency.setValueAtTime(o.f, t0);
      else osc.frequency.value = o.f;
      if (o.to != null && osc.frequency.exponentialRampToValueAtTime) { try { osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + dur); } catch (e) { try { osc.frequency.value = o.to; } catch (e2) {} } }
    }
    var out = osc;
    if (o.lp && c.createBiquadFilter) { var fl = c.createBiquadFilter(); fl.type = 'lowpass'; try { fl.frequency.value = o.lp; } catch (e) {} try { osc.connect(fl); } catch (e) {} out = fl; }
    try { out.connect(g); g.connect(c.destination); } catch (e) {}
    try {
      var a = Math.min(dur * 0.5, o.attack || 0.006);
      if (g.gain.setValueAtTime) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); }
      else g.gain.value = vol;
    } catch (e) { try { g.gain.value = vol; } catch (e2) {} }
    try { osc.start(t0); osc.stop(t0 + dur + 0.03); } catch (e) {}
  }
  function noise(c, t0, o) {
    var dur = Math.max(0.02, o.dur || 0.08), vol = Math.max(0.0002, o.vol || 0.08), sr = 22050;
    if (!c.createBuffer || !c.createBufferSource) return;
    var buf = null;
    try { buf = c.createBuffer(1, Math.max(8, Math.floor(sr * dur)), sr); } catch (e) {}
    if (!buf) return;
    try { var d = buf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); } catch (e) {}
    var src = c.createBufferSource(); try { src.buffer = buf; } catch (e) {}
    var out = src, fl = null;
    if (c.createBiquadFilter) {
      fl = c.createBiquadFilter(); try { fl.type = o.ftype || 'bandpass'; fl.frequency.value = o.f || 1200; if (o.q != null) fl.Q.value = o.q; } catch (e) {}
      try { src.connect(fl); } catch (e) {} out = fl;
    }
    var g = c.createGain(); try { out.connect(g); g.connect(c.destination); } catch (e) {}
    try { if (g.gain.setValueAtTime) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); } else g.gain.value = vol; } catch (e) {}
    try { src.start(t0); src.stop(t0 + dur + 0.02); } catch (e) {}
  }
  function play(name, build) {
    stats.byName[name] = stats.byName[name] || 0;
    try {
      var k = volK(); if (!(k > 0)) { stats.blocked++; return false; }
      var t = nowMs(); if (last[name] != null && (t - last[name]) < (MIN[name] || 0) * 1000) { stats.blocked++; return false; }
      var c = getCtx(); if (!c || c.state !== 'running') { stats.blocked++; return false; }
      last[name] = t;
      build(c, num(c.currentTime, 0), k);
      stats.plays++; stats.byName[name]++;
      return true;
    } catch (e) { stats.errors++; return false; }
  }
  var api = {
    /* 장벽 타격 — 짧은 고음 "탁!" (연속 피격 스로틀 60ms) */
    barrelHit: function () { return play('barrelHit', function (c, t, k) {
      tone(c, t, { f: 1480, to: 880, type: 'square', dur: 0.045, vol: 0.085 * k, lp: 4200, attack: 0.002 });
      tone(c, t, { f: 2100, to: 1680, type: 'triangle', dur: 0.03, vol: 0.05 * k, attack: 0.002 });
      noise(c, t, { f: 2600, q: 1.0, dur: 0.03, vol: 0.06 * k });
    }); },
    /* 장벽 파괴 — 묵직한 팝 + 동전 반짝임 */
    barrelBreak: function () { return play('barrelBreak', function (c, t, k) {
      tone(c, t, { f: 180, to: 48, type: 'sine', dur: 0.22, vol: 0.34 * k, attack: 0.004 });
      noise(c, t, { f: 900, q: 0.8, dur: 0.13, vol: 0.14 * k });
      tone(c, t + 0.05, { f: 1318.5, type: 'triangle', dur: 0.12, vol: 0.10 * k });
      tone(c, t + 0.11, { f: 1760, type: 'sine', dur: 0.14, vol: 0.09 * k });
      tone(c, t + 0.17, { f: 2637, type: 'sine', dur: 0.10, vol: 0.05 * k });
    }); },
    /* +N / ×2 게이트 통과 — 상승 아르페지오 "띠링!" */
    gateGood: function () { return play('gateGood', function (c, t, k) {
      var ns = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < ns.length; i++) tone(c, t + i * 0.055, { f: ns[i], type: 'triangle', dur: 0.16, vol: 0.13 * k });
      tone(c, t + 0.22, { f: 1568, type: 'sine', dur: 0.14, vol: 0.06 * k });
      noise(c, t + 0.04, { ftype: 'highpass', f: 5200, dur: 0.16, vol: 0.035 * k });
    }); },
    /* -N 게이트 — 짧은 하강 버저 */
    gateBad: function () { return play('gateBad', function (c, t, k) {
      tone(c, t, { f: 330, to: 185, type: 'square', dur: 0.26, vol: 0.10 * k, lp: 1400 });
      tone(c, t + 0.02, { f: 165, to: 110, type: 'sawtooth', dur: 0.24, vol: 0.07 * k, lp: 700 });
    }); },
    /* HELP! 영웅 구출 합류 — 영웅 팡파르 */
    rescue: function () { return play('rescue', function (c, t, k) {
      var ns = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < ns.length; i++) {
        tone(c, t + i * 0.085, { f: ns[i], type: 'triangle', dur: 0.18, vol: 0.14 * k });
        tone(c, t + i * 0.085, { f: ns[i] * 1.5, type: 'sine', dur: 0.16, vol: 0.06 * k });
      }
      var ch = [1046.5, 1318.5, 1568];
      for (var j = 0; j < ch.length; j++) tone(c, t + 0.36, { f: ch[j], type: 'triangle', dur: 0.4, vol: 0.09 * k });
      noise(c, t + 0.3, { ftype: 'highpass', f: 6200, dur: 0.32, vol: 0.04 * k });
    }); },
    /* 강화 구매 — 경쾌한 "철컥 + 띠링!" */
    upgrade: function () { return play('upgrade', function (c, t, k) {
      noise(c, t, { f: 3400, q: 1.2, dur: 0.045, vol: 0.10 * k });
      tone(c, t + 0.01, { f: 190, to: 78, type: 'sine', dur: 0.09, vol: 0.22 * k });
      tone(c, t + 0.07, { f: 783.99, type: 'triangle', dur: 0.14, vol: 0.12 * k });
      tone(c, t + 0.13, { f: 1046.5, type: 'triangle', dur: 0.18, vol: 0.11 * k });
      tone(c, t + 0.19, { f: 1568, type: 'sine', dur: 0.16, vol: 0.06 * k });
    }); },
    /* NEW BEST! 갱신 징글 */
    newBest: function () { return play('newBest', function (c, t, k) {
      var ns = [659.25, 783.99, 1046.5, 1318.5, 1567.98];
      for (var i = 0; i < ns.length; i++) tone(c, t + i * 0.07, { f: ns[i], type: 'triangle', dur: 0.2, vol: 0.12 * k });
      tone(c, t + 0.36, { f: 2093, type: 'sine', dur: 0.22, vol: 0.06 * k });
      noise(c, t + 0.1, { ftype: 'highpass', f: 7000, dur: 0.3, vol: 0.035 * k });
    }); },
    /* 보스 격파 VICTORY! 축하 화음 */
    victory: function () { return play('victory', function (c, t, k) {
      var chord = [261.63, 329.63, 392, 523.25];
      for (var i = 0; i < chord.length; i++) tone(c, t, { f: chord[i], type: 'sawtooth', dur: 0.5, vol: 0.07 * k, lp: 2400 });
      tone(c, t, { f: 65.4, type: 'sine', dur: 0.6, vol: 0.3 * k });
      var arp = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var j = 0; j < arp.length; j++) tone(c, t + 0.05 + j * 0.08, { f: arp[j], type: 'triangle', dur: 0.18, vol: 0.11 * k });
      tone(c, t + 0.5, { f: 1568, type: 'triangle', dur: 0.5, vol: 0.09 * k });
      tone(c, t + 0.5, { f: 2093, type: 'sine', dur: 0.5, vol: 0.05 * k });
      noise(c, t + 0.2, { ftype: 'highpass', f: 5600, dur: 0.5, vol: 0.045 * k });
    }); },
    names: NAMES.slice(),
    unlock: function () { try { return !!getCtx(); } catch (e) { return false; } },
    _resetThrottle: function () { last = {}; return true; },
    _stats: function () { return { plays: stats.plays, blocked: stats.blocked, errors: stats.errors, byName: Object.assign({}, stats.byName), hasCtx: !!ctx, state: ctx ? ctx.state : null }; },
    _reset: function () { last = {}; stats.plays = 0; stats.blocked = 0; stats.errors = 0; stats.byName = {}; ctx = null; return true; },
    _setCtx: function (c) { ctx = c || null; return true; }
  };
  return api;
})();

/* 라스트워 SFX — 첫 사용자 제스처(포인터/터치/키/클릭)에서 AudioContext 잠금 해제 */
function armSfxUnlock() {
  try {
    if (root.__lwSfxArmed) return; var doc = getDoc(); if (!doc || !doc.addEventListener) return;
    root.__lwSfxArmed = true;
    var on = function () { try { lwSfx.unlock(); } catch (e) {} };
    ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'click'].forEach(function (ev) { try { doc.addEventListener(ev, on, { passive: true }); } catch (e) { try { doc.addEventListener(ev, on, false); } catch (e2) {} } });
  } catch (e) {}
}

/* ================================================================ 5) 3D 오브젝트 — 전부 3D 메쉬(평면 링·스프라이트·ctx.arc 0) */
function T3() { return root.THREE || null; }
function disposeObj(obj) {
  if (!obj) return;
  try { if (obj.parent) obj.parent.remove(obj); } catch (e) {}
  try {
    obj.traverse(function (o) {
      if (o.geometry && o.geometry.dispose) { try { o.geometry.dispose(); } catch (e) {} }
      if (o.material) {
        var ms = Array.isArray(o.material) ? o.material : [o.material];
        for (var i = 0; i < ms.length; i++) {
          var m = ms[i]; if (!m) continue;
          try { if (m.map && m.map.dispose) m.map.dispose(); } catch (e) {}
          try { if (m.dispose) m.dispose(); } catch (e) {}
        }
      }
    });
  } catch (e) {}
}
/* 웜크림/딥틸 숫자·문구 판 — 캔버스 텍스처를 3D Box 정면에 입힌다(원호 0 · 사각 프레임) */
function makePlate(w, h) {
  var doc = getDoc(), T = T3(); if (!doc || !doc.createElement || !T) return null;
  try {
    var c = doc.createElement('canvas'); c.width = w; c.height = h;
    var tex = new T.CanvasTexture(c);
    try { if (T.sRGBEncoding != null) tex.encoding = T.sRGBEncoding; } catch (e) {}
    try { if (T.LinearFilter) { tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearFilter; } } catch (e) {}
    tex.needsUpdate = true;
    return { canvas: c, tex: tex };
  } catch (e) { return null; }
}
function drawPlate(pair, o) {
  if (!pair || !pair.canvas) return false;
  try {
    var c = pair.canvas, x = c.getContext && c.getContext('2d'); if (!x) return false;
    var W = c.width, H = c.height;
    x.fillStyle = o.bg || COL.cream; x.fillRect(0, 0, W, H);
    var bw = Math.max(10, Math.round(H * 0.11));
    x.fillStyle = o.border || COL.teal;
    x.fillRect(0, 0, W, bw); x.fillRect(0, H - bw, W, bw); x.fillRect(0, 0, bw, H); x.fillRect(W - bw, 0, bw, H);
    x.fillStyle = o.fg || COL.tealDark;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 ' + Math.round(H * (o.sub ? 0.46 : 0.74)) + 'px Jalnan, "여기어때 잘난체", sans-serif';
    x.fillText(String(o.text == null ? '' : o.text), W / 2, o.sub ? H * 0.40 : H * 0.54);
    if (o.sub) {
      x.font = '800 ' + Math.round(H * 0.24) + 'px Jalnan, "여기어때 잘난체", sans-serif';
      x.fillText(String(o.sub), W / 2, H * 0.77);
    }
    if (pair.tex) pair.tex.needsUpdate = true;
    return true;
  } catch (e) { return false; }
}

/* ① 장벽: 배럴 피라미드 / 타이어 스택 + HP 숫자 판 + 뒤 해방 게이트 */
function buildBarrier3D(R, bar) {
  var T = T3(); if (!T || !R || !R.scene) return null;
  try {
    var g = new T.Group(); g.name = 'LW_BARRIER_' + bar.idx;
    var stack = new T.Group();
    var bodyMat = new T.MeshLambertMaterial({ color: bar.variant === 0 ? 0xC0392B : 0x2E3A40 });
    var bandMat = new T.MeshLambertMaterial({ color: 0x23272C });
    if (bar.variant === 0) {
      var bpos = [[-0.86, 0.42], [0, 0.42], [0.86, 0.42], [-0.43, 1.24], [0.43, 1.24], [0, 2.06]];
      var bc = new T.CylinderGeometry(0.40, 0.40, 0.80, 10), br = new T.TorusGeometry(0.41, 0.06, 6, 12);
      for (var i = 0; i < bpos.length; i++) {
        var cyl = new T.Mesh(bc, bodyMat); cyl.position.set(bpos[i][0], bpos[i][1], 0); stack.add(cyl);
        var rg = new T.Mesh(br, bandMat); rg.rotation.x = Math.PI / 2; rg.position.set(bpos[i][0], bpos[i][1] + 0.17, 0); stack.add(rg);
      }
    } else {
      var tc = new T.TorusGeometry(0.40, 0.19, 6, 14);
      for (var k = 0; k < 4; k++) for (var s = 0; s < 2; s++) {
        var tr = new T.Mesh(tc, bandMat); tr.rotation.x = Math.PI / 2; tr.position.set(s === 0 ? -0.52 : 0.52, 0.2 + k * 0.38, 0); stack.add(tr);
      }
      var cap = new T.Mesh(new T.BoxGeometry(1.9, 0.14, 0.9), bodyMat); cap.position.set(0, 1.72, 0); stack.add(cap);
    }
    g.add(stack);

    var plate = makePlate(384, 128);
    drawPlate(plate, { text: bar.shown, bg: COL.cream, fg: COL.tealDark, border: COL.teal });
    var pm = new T.MeshBasicMaterial({ map: plate.tex, toneMapped: false, transparent: true });
    var sideM = new T.MeshLambertMaterial({ color: 0x1E5B52 });
    var hpMesh = new T.Mesh(new T.BoxGeometry(2.5, 0.86, 0.1), [sideM, sideM, sideM, sideM, pm, sideM]);
    hpMesh.position.set(0, 2.86, 0.12); g.add(hpMesh);
    bar.plate = plate; bar.tex = plate.tex; bar.hpMat = pm; bar.hpMesh = hpMesh;

    var rw = REWARD_META[bar.reward] || REWARD_META.coin;
    var gate = new T.Group(); gate.position.set(0, 0, -2.3);
    var pillarMat = new T.MeshLambertMaterial({ color: 0x1E5B52 });
    var pgeo = new T.BoxGeometry(0.18, 2.1, 0.18);
    var pillarL = new T.Mesh(pgeo, pillarMat); pillarL.position.set(-1.02, 1.05, 0);
    var pillarR = new T.Mesh(pgeo, pillarMat); pillarR.position.set(1.02, 1.05, 0);
    var beam = new T.Mesh(new T.BoxGeometry(2.3, 0.24, 0.24), pillarMat); beam.position.set(0, 2.22, 0);
    var gp = makePlate(384, 104); drawPlate(gp, { text: rw.short, bg: COL.cream, fg: rw.color, border: rw.color });
    var gpm = new T.MeshBasicMaterial({ map: gp.tex, toneMapped: false, transparent: true, opacity: 0.62 });
    var gs = new T.MeshLambertMaterial({ color: 0x1E5B52 });
    var gplate = new T.Mesh(new T.BoxGeometry(2.1, 0.58, 0.08), [gs, gs, gs, gs, gpm, gs]); gplate.position.set(0, 1.6, 0.02);
    gate.add(pillarL, pillarR, beam, gplate);
    g.add(gate);
    bar.gate = gate; bar.gatePlateObj = gp; bar.gateMat = gpm; bar.gateSide = gs; bar.pillarMat = pillarMat; bar.gateMesh = gplate;

    g.position.set(bar.x, 0, bar.z);
    R.scene.add(g);
    bar.group = g;
    return g;
  } catch (e) { bar.group = null; return null; }
}
function openGate(bar) {
  try {
    var rw = REWARD_META[bar.reward] || REWARD_META.coin;
    if (bar.gateMat) { bar.gateMat.opacity = 1; try { bar.gateMat.color && bar.gateMat.color.setHex(0xffffff); } catch (e) {} }
    if (bar.pillarMat) { try { bar.pillarMat.color.setHex(0xE8B04A); } catch (e) {} }
    drawPlate(bar.gatePlateObj, { text: 'OPEN!', sub: rw.short, bg: '#FFF6D8', fg: rw.color, border: '#E8A21A' });
    var T = T3();
    if (T && bar.gate && !bar.star) {
      var star = new T.Mesh(new T.OctahedronGeometry(0.42, 0), new T.MeshBasicMaterial({ color: 0xF4B63F, toneMapped: false }));
      star.position.set(0, 2.72, 0); star.name = 'LW_STAR'; bar.gate.add(star); bar.star = star;
    }
  } catch (e) {}
}

/* ④ HELP! 감금 영웅 우리 + 구출 후 빅 웨폰 영웅 */
function buildRescue3D(R, rc) {
  var T = T3(); if (!T || !R || !R.scene) return null;
  try {
    var g = new T.Group(); g.name = 'LW_RESCUE';
    var dark = new T.MeshLambertMaterial({ color: 0x39424B }), gold = new T.MeshLambertMaterial({ color: 0xE8B04A });
    /* 측면 플랫폼 */
    var plat = new T.Mesh(new T.BoxGeometry(2.3, 0.22, 1.5), new T.MeshLambertMaterial({ color: 0x6E7F86 })); plat.position.set(0, 0.02, 0); g.add(plat);
    /* 우리 기둥 4 + 위아래 토러스 링(3D) */
    var barGeo = new T.CylinderGeometry(0.05, 0.05, 2.0, 6);
    var bx = [-0.6, 0.6, -0.6, 0.6], bz = [-0.4, -0.4, 0.4, 0.4];
    for (var i = 0; i < 4; i++) { var b = new T.Mesh(barGeo, dark); b.position.set(bx[i], 1.08, bz[i]); g.add(b); }
    var ringGeo = new T.TorusGeometry(0.64, 0.085, 6, 16);
    var r1 = new T.Mesh(ringGeo, gold); r1.rotation.x = Math.PI / 2; r1.position.set(0, 0.2, 0); g.add(r1);
    var r2 = new T.Mesh(ringGeo, gold); r2.rotation.x = Math.PI / 2; r2.position.set(0, 2.06, 0); g.add(r2);
    /* 갇힌 영웅 — v164(44298): 원시 원통+원뿔 도형 → 실제 3D 클래스 영웅(1.5m · 무기 없이 우리 안에 갇힘) */
    var hero = new T.Group();
    rc.heroApi = null;
    try {
      var Wd0 = getW(); var Dbg0 = Wd0 && Wd0.arcadeDebug;
      if (Dbg0 && Dbg0.v164 && typeof Dbg0.v164.makeAlly === 'function') {
        var ca = Dbg0.v164.makeAlly(R, { name: 'LW_CAGED', scale: 1.0, height: 1.5, weapon: false });
        if (ca && ca.group) { ca.group.scale.setScalar(1.0); hero.add(ca.group); rc.heroApi = ca; }
      }
    } catch (eH) {}
    hero.position.set(0, 0.12, 0); g.add(hero); rc.gHero = hero;
    /* HELP! 간판 + HP 숫자 판 */
    var helpP = makePlate(320, 120); drawPlate(helpP, { text: 'HELP!', bg: '#DC2626', fg: '#FCFAF7', border: '#FCFAF7' });
    var helpM = new T.MeshBasicMaterial({ map: helpP.tex, toneMapped: false, transparent: true });
    var hs = new T.MeshLambertMaterial({ color: 0x7F1D1D });
    var helpMesh = new T.Mesh(new T.BoxGeometry(1.5, 0.56, 0.08), [hs, hs, hs, hs, helpM, hs]); helpMesh.position.set(0, 2.86, 0.05); g.add(helpMesh);
    var hpP = makePlate(320, 100); drawPlate(hpP, { text: fmtHP(rc.hp), bg: COL.cream, fg: COL.tealDark, border: '#E8A21A' });
    var hpM = new T.MeshBasicMaterial({ map: hpP.tex, toneMapped: false, transparent: true });
    var hps = new T.MeshLambertMaterial({ color: 0x1E5B52 });
    var hpMesh = new T.Mesh(new T.BoxGeometry(1.35, 0.42, 0.08), [hps, hps, hps, hps, hpM, hps]); hpMesh.position.set(0, 2.26, 0.05); g.add(hpMesh);
    rc.plateObj = hpP; rc.plateMat = hpM; rc.helpPlate = helpP; rc.helpMat = helpM;
    g.position.set(rc.x, 0, rc.z); R.scene.add(g); rc.group = g;
    return g;
  } catch (e) { rc.group = null; return null; }
}
/* v164(44298): HELP! 구출 영웅 — 원시 원통+원뿔+박스 대검 폐기.
   실제 3D 클래스 영웅(1.55m) + 3D GLB 대검(V134W · Sword_Big.glb)을 arcade 의 v164.makeAlly 로 빌려 온다.
   리더(1.55m × 1.11)와 같은 계열 스케일(×1.16)이라 갑자기 커지거나 작아 보이지 않는다. group.name='LW_HERO' 계약 유지. */
function disposeHero3D(h) {
  if (!h) return;
  try { if (h.api && h.api.dispose) h.api.dispose(); } catch (e) {}
  try { if (h.group && h.group.parent) h.group.parent.remove(h.group); } catch (e) {}
}
function disposeRescue3D(rc) {
  if (!rc) return;
  try { if (rc.heroApi && rc.heroApi.dispose) rc.heroApi.dispose(); } catch (e) {}
  rc.heroApi = null;
  try { if (rc.group) disposeObj(rc.group); } catch (e) {}
  rc.group = null;
}
function buildHero3D(R) {
  var Wd = getW();
  var api = null;
  try {
    var Dbg = Wd && Wd.arcadeDebug;
    if (Dbg && Dbg.v164 && typeof Dbg.v164.makeAlly === 'function') api = Dbg.v164.makeAlly(R, { name: 'LW_HERO', scale: 1.16, weapon: 'flame', height: 1.55 });
  } catch (e) { api = null; }
  if (!api || !api.group) {
    /* 폴백 — arcade v164 훅이 없어도 실제 클래스 영웅으로만 만든다(원시 도형 영웅 0) */
    try {
      var T = T3();
      if (T && Wd && Wd.makeClassHero) {
        var hero = Wd.makeClassHero('barbarian', { height: 1.55 });
        if (hero && hero.group) {
          var g = new T.Group(); g.name = 'LW_HERO'; g.add(hero.group); g.scale.setScalar(1.16);
          R.scene.add(g);
          api = { group: g, api: hero, play: function (n, ts) { try { if (hero.play) hero.play(n, ts || 1); } catch (e) {} }, update: function (dt) { try { if (hero.update) hero.update(dt); } catch (e) {} },
            dispose: function () { try { if (hero.dispose) hero.dispose(); } catch (e) {} try { if (g.parent) g.parent.remove(g); } catch (e) {} } };
        }
      }
    } catch (e2) { api = null; }
  }
  if (!api || !api.group) return null;
  try { R.scene.add(api.group); } catch (e3) {}
  return { group: api.group, weapon: null, api: api, name: 'LW_HERO' };
}

/* ⑤ 막판 거대 보스 「LAST WAR 워로드」 — v163(44261): 회색 박스 임시 보스 → Quaternius big/demon(레드 데몬) 풀 리깅 GLB 보스
   + 앤티크 골드 왕관 · 붉은 코어 · 거대 전쟁 도끼(3D 메쉬). GLB 미로드 시에만 기존 박스 골렘으로 폴백. */
function buildBoss3D(R, B) {
  var T = T3(); if (!T || !R || !R.scene) return null;
  try {
    var g = new T.Group(); g.name = 'LW_WARLORD';
    var Wd = getW();
    var trim = new T.MeshLambertMaterial({ color: 0xD9B877 }), iron = new T.MeshLambertMaterial({ color: 0x2E4B4A }), red = new T.MeshBasicMaterial({ color: 0xFF3B2F, toneMapped: false });
    var core = null, axe = null, eye = null, baseScale = 1.15, glb = null;
    try {
      if (Wd && typeof Wd.monClone === 'function') {
        glb = Wd.monClone('big/demon', { h: 4.7, shadow: true, tint: 0x5a1610, tintK: 0.12, emissive: 0x3a0c08, emissiveI: 0.32 });
      }
    } catch (eM) { glb = null; }
    if (glb && glb.group) {
      /* ⑥ 진짜 리깅 3D GLB 보스 — 레드 데몬(Idle/Walk/Run/Punch 클립) */
      g.add(glb.group);
      B.mon = glb.mon || glb; B.mixer = glb.mixer || null; B.acts = glb.acts || null; B.glb = true; baseScale = 1.0;
      var runAct = (glb.acts && (glb.acts.run || glb.acts.walk || glb.acts.idle)) || null;
      if (runAct && runAct.play) { try { runAct.play(); } catch (eA) {} }
      B.run = runAct; B.atk = (glb.acts && glb.acts.atk) || null;
      /* 머리 위 앤티크 골드 왕관(3D 메쉬) — 워로드 표식 */
      var crown = new T.Group(); crown.name = 'LW_CROWN';
      var cband = new T.Mesh(new T.CylinderGeometry(0.50, 0.58, 0.26, 8), trim); crown.add(cband);
      for (var ci = 0; ci < 5; ci++) { var sp = new T.Mesh(new T.ConeGeometry(0.12, 0.36, 5), trim); var ca = ci / 5 * TAU; sp.position.set(Math.sin(ca) * 0.44, 0.26, Math.cos(ca) * 0.44); crown.add(sp); }
      crown.position.set(0, 4.56, 0.05); g.add(crown);
      /* 가슴 붉은 코어(옥타헤드론) — 돌진 경고 중 반짝임 */
      core = new T.Mesh(new T.OctahedronGeometry(0.34, 0), red); core.position.set(0, 2.35, 1.05); core.name = 'LW_CORE'; g.add(core);
      /* 거대 전쟁 도끼 — 압박 돌진의 위압감(3D 메쉬) */
      axe = new T.Group();
      var handle = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 3.3, 6), trim); handle.position.y = 1.65; axe.add(handle);
      var blade = new T.Mesh(new T.BoxGeometry(1.5, 1.1, 0.18), iron); blade.position.set(0.55, 2.9, 0); axe.add(blade);
      var edge = new T.Mesh(new T.BoxGeometry(0.26, 1.2, 0.24), red); edge.position.set(1.32, 2.9, 0); axe.add(edge);
      axe.position.set(2.15, 0.4, 0.15); axe.rotation.z = -0.16; g.add(axe);
    } else {
      /* 폴백 — GLB 미로드 환경(오프라인 등)에서도 보스가 사라지지 않는 박스 골렘 */
      var body = new T.Mesh(new T.BoxGeometry(2.5, 2.1, 1.6), iron); body.position.y = 2.2; g.add(body);
      var chest = new T.Mesh(new T.BoxGeometry(1.5, 0.7, 1.7), trim); chest.position.y = 2.9; g.add(chest);
      var head = new T.Mesh(new T.BoxGeometry(1.05, 0.85, 0.95), iron); head.position.y = 3.72; g.add(head);
      var hornGeo = new T.ConeGeometry(0.2, 0.8, 6);
      var h1 = new T.Mesh(hornGeo, trim); h1.position.set(-0.42, 4.42, 0); g.add(h1);
      var h2 = new T.Mesh(hornGeo, trim); h2.position.set(0.42, 4.42, 0); g.add(h2);
      eye = new T.Mesh(new T.BoxGeometry(0.5, 0.14, 0.1), red); eye.position.set(0, 3.8, 0.5); g.add(eye);
      core = new T.Mesh(new T.OctahedronGeometry(0.46, 0), red); core.position.set(0, 2.2, 0.95); core.name = 'LW_CORE'; g.add(core);
      var shGeo = new T.CylinderGeometry(0.62, 0.62, 1.15, 8);
      var s1 = new T.Mesh(shGeo, trim); s1.rotation.z = Math.PI / 2; s1.position.set(-1.72, 3.0, 0); g.add(s1);
      var s2 = new T.Mesh(shGeo, trim); s2.rotation.z = Math.PI / 2; s2.position.set(1.72, 3.0, 0); g.add(s2);
      var legGeo = new T.BoxGeometry(0.78, 1.25, 0.95);
      var l1 = new T.Mesh(legGeo, iron); l1.position.set(-0.66, 0.62, 0); g.add(l1);
      var l2 = new T.Mesh(legGeo, iron); l2.position.set(0.66, 0.62, 0); g.add(l2);
      axe = new T.Group();
      var axHandle = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 3.4, 6), trim); axHandle.position.y = 1.7; axe.add(axHandle);
      var axBlade = new T.Mesh(new T.BoxGeometry(1.75, 1.25, 0.2), iron); axBlade.position.set(0.62, 3.0, 0); axe.add(axBlade);
      var axEdge = new T.Mesh(new T.BoxGeometry(0.3, 1.35, 0.26), red); axEdge.position.set(1.5, 3.0, 0); axe.add(axEdge);
      axe.position.set(2.05, 0.5, 0.2); axe.rotation.z = -0.16; g.add(axe);
    }
    g.scale.setScalar(baseScale);
    g.position.set(B.x, 0, B.z);
    R.scene.add(g);
    B.group = g; B.core = core; B.axe = axe; B.eye = eye; B.baseScale = baseScale;
    return g;
  } catch (e) { return null; }
}
function disposeBoss3D(B) {
  if (!B || !B.group) return;
  try { if (B.glb) {
    try { if (B.mixer && B.mixer.stopAllAction) B.mixer.stopAllAction(); } catch (eM) {}
    try { if (B.group.parent) B.group.parent.remove(B.group); } catch (eR) {}
    B.group = null; return;
  } } catch (e) {}
  disposeObj(B.group); B.group = null;
}

/* ================================================================ 6) 런타임 — 시작 · 틱 · 장벽/구출/보스 갱신 */
var run = null;

function dpsOfRun(R) {
  try {
    var Wd = getW();
    var bag = [Wd && Wd.arcadeDebug && Wd.arcadeDebug.v127, Wd && Wd.arcade && Wd.arcade.v127];
    for (var i = 0; i < bag.length; i++) {
      if (bag[i] && typeof bag[i].dps === 'function') { var d = +bag[i].dps(R); if (isFinite(d) && d > 0) return d; }
    }
  } catch (e) {}
  return Math.max(1, (R && R.squadN ? R.squadN : 1) * 5);
}

function cleanupWorld() {
  try {
    if (!run) return;
    var i, b;
    for (i = 0; i < (run.barriers || []).length; i++) { b = run.barriers[i]; if (b.group) disposeObj(b.group); b.group = null; }
    if (run.rescue) { disposeRescue3D(run.rescue); run.rescue = null; }
    if (run.boss) disposeBoss3D(run.boss);
    if (run.hero) { disposeHero3D(run.hero); run.hero = null; }
  } catch (e) {}
}

function beginRun(stage) {
  var Wd = getW(), Dd = getD(); if (!Wd) return null;
  var AR = Wd.arcade; if (!AR) return null;
  var R = AR.rush; if (!R || !R.cfg) return null;
  cleanupWorld();
  var st = ensure(Dd) || { lv: {}, bestPct: 0 };
  var lv = st.lv || {};
  var stg = Math.max(1, Math.floor(num(stage, R.stage || 1)));
  run = {
    on: true, settled: false, stage: stg, R: R, t: 0,
    pct: 0, progress: 0, bestPct: st.bestPct | 0, newBest: false,
    coins: 0, broken: 0, rescued: 0, trample: 0, victory: false, stars: 0, victoryBonus: 0,
    atkK: 1 + 0.10 * (lv.atk | 0), rateK: 1 + 0.08 * (lv.rate | 0), revK: 1 + 0.15 * (lv.rev | 0), startSquad: 1 + (lv.squad | 0),
    atkMult: 1, rateMul: 1,
    barriers: [], spawned: {}, rescue: null, rescueSpawned: false,
    boss: null, bossSpawned: false, bossDead: false,
    prevFireCd: num(R.fireCd, 0), prevAlive: new Set(), hero: null, lastHitSfx: -9, pops: [],
    /* v162: 배럴 파괴 손맛 — 연속 격파 콤보 · 숫자 팝 스케일 펀치 · 셰이크 쿨다운 */
    breakCombo: 0, bestBreakCombo: 0, lastBreakT: -99, lastBreakShakeT: -99, punchN: 0, lastPunch: null
  };
  try { V._lastRes = null; } catch (e) {}
  if (run.startSquad > 1) {
    R.squadN = Math.min(SQUAD_CAP, Math.max(R.squadN || 1, run.startSquad));
    if (R.bestSquad != null) R.bestSquad = Math.max(R.bestSquad, R.squadN);
  }
  ensureDom(); resetHudDom(); showHud(true);
  return run;
}

function applyFireRate(R) {
  var fc = num(R.fireCd, 0);
  if (fc > run.prevFireCd + 0.0005) {
    var k = Math.min(8, run.rateK * run.rateMul);
    if (k > 1.0001) { fc = Math.max(FIRECD_FLOOR, fc / k); R.fireCd = fc; }
  }
}
function applyBulletAtk(R) {
  var mult = run.atkK * run.atkMult;
  var bs = R.bullets || [];
  for (var i = 0; i < bs.length; i++) {
    var b = bs[i]; if (!b || !b.alive) continue;
    var prevZ = b._lwZ;
    /* 탄은 앞(−z)으로만 나가므로 z 가 커졌다(또는 처음 봤다) = 이번에 막 새로 발사된 탄 */
    if ((prevZ === undefined || b.z > prevZ + 0.001) && mult > 1.0001) b.dmg = Math.round(num(b.dmg, 1) * mult * 10) / 10;
    b._lwZ = b.z;
  }
}

function addBarrier(R, idx, z) {
  if (!run || !R) return null;
  var hp = barrierHP(run.stage, idx);
  var bar = { idx: idx, x: barrierXOf(idx), z: z != null ? z : -26, halfW: BARRIER_HALF_W, hp: hp, maxHp: hp,
    reward: rewardOf(idx), broken: false, expired: false, hitT: 0, fxT: 0, shown: fmtHP(hp), variant: idx % 2,
    group: null, plate: null, gate: null, gatePlateObj: null, star: null };
  buildBarrier3D(R, bar);
  run.barriers.push(bar);
  return bar;
}
function removeBarrierAt(i) {
  var bar = run.barriers[i]; if (!bar) return;
  if (bar.group) { disposeObj(bar.group); bar.group = null; }
  run.barriers.splice(i, 1);
}
function spawnDue(R, len, prog) {
  var traveled = num(R.traveled, 0);
  for (var i = 0; i < BARRIER_FRACS.length; i++) {
    if (run.spawned['b' + i]) continue;
    var at = Math.max(0, BARRIER_FRACS[i] * len - 26);
    if (traveled >= at) { run.spawned['b' + i] = 1; addBarrier(R, i, -26); }
  }
  if (!run.rescueSpawned && traveled >= Math.max(0, RESCUE_FRAC * len - 24)) { run.rescueSpawned = true; spawnRescue(R); }
  if (!run.bossSpawned && prog >= BOSS_FRAC) { run.bossSpawned = true; spawnBoss(R); }
}

function moveBarriers(R, dt) {
  var scroll = num(R.scrollSpeed, 0);
  for (var i = run.barriers.length - 1; i >= 0; i--) {
    var bar = run.barriers[i];
    if (bar.broken) {
      bar.fxT += dt;
      if (bar.group) {
        var k = Math.max(0.02, 1 + 0.14 * Math.min(1, bar.fxT / 0.18) - (bar.fxT > 0.3 ? (bar.fxT - 0.3) / 0.45 : 0));
        bar.group.scale.set(k, k, k);
      }
      if (bar.fxT >= 0.75) removeBarrierAt(i);
      continue;
    }
    bar.z += scroll * dt;
    if (bar.hitT > 0) bar.hitT = Math.max(0, bar.hitT - dt);
    if (bar.group) {
      bar.group.position.z = bar.z;
      var s = 1 + 0.07 * (bar.hitT / 0.12);
      bar.group.scale.set(s, s, 1);
      /* v162: 타격 순간 HP 숫자 판이 톡 튀는 스케일 펀치(피격 중에만, 끝나면 1 로 복귀) */
      if (bar.hpMesh) { var ps2 = 1 + 0.10 * (bar.hitT > 0 ? bar.hitT / 0.12 : 0); bar.hpMesh.scale.set(ps2, ps2, 1); }
      if (bar.star) bar.star.rotation.y = run.t * 4.2;
    }
    if (bar.expired && bar.z > 6) removeBarrierAt(i);
  }
}

function bulletsVsWorld(R) {
  var bs = R.bullets || [];
  for (var bi = 0; bi < bs.length; bi++) {
    var b = bs[bi]; if (!b || !b.alive) continue;
    var bz = num(b.z, 0), pz = (b.pz != null) ? num(b.pz, bz) : bz;
    var k, bar;
    for (k = 0; k < run.barriers.length; k++) {
      bar = run.barriers[k]; if (bar.broken || bar.expired) continue;
      if (bz > bar.z + 0.5 || pz < bar.z - 0.5) continue;
      if (Math.abs(num(b.x, 0) - bar.x) > bar.halfW + 0.3) continue;
      var dmg = num(b.dmg, 1);
      if (b.pierce > 0) b.pierce--; else b.alive = false;
      hitBarrier(R, bar, dmg, b);
      if (!b.alive) break;
    }
    if (!b.alive) continue;
    var rc = run.rescue;
    if (rc && !rc.done && !rc.missed && bz <= rc.z + 0.5 && pz >= rc.z - 0.5 && Math.abs(num(b.x, 0) - rc.x) <= rc.halfW + 0.3) {
      var rd = num(b.dmg, 1);
      if (b.pierce > 0) b.pierce--; else b.alive = false;
      hitRescue(R, rc, rd);
      if (!b.alive) continue;
    }
    var B = run.boss;
    if (B && !B.dead && bz <= B.z + 1.5 && pz >= B.z - 1.5 && Math.abs(num(b.x, 0) - B.x) <= BOSS_HALF_W + 0.25) {
      var bd = num(b.dmg, 1);
      if (b.pierce > 0) b.pierce--; else b.alive = false;
      hitBoss(R, B, bd);
      if (!b.alive) continue;
    }
  }
}

function hitBarrier(R, bar, dmg) {
  if (bar.broken) return;
  bar.hp -= dmg; bar.hitT = 0.12;
  var t = nowMs();
  if (t - (run.lastHitSfx || 0) >= 60) { run.lastHitSfx = t; lwSfx.barrelHit(); }
  var txt = fmtHP(Math.max(0, bar.hp));
  if (txt !== bar.shown) { bar.shown = txt; drawHpPlate(bar); }
  if (bar.hp <= 0) breakBarrier(R, bar);
}
function drawHpPlate(bar) {
  var low = bar.hp > 0 && bar.hp <= bar.maxHp * 0.3;
  if (low) drawPlate(bar.plate, { text: bar.shown, bg: '#FFE9E5', fg: '#B91C1C', border: '#DC2626' });
  else drawPlate(bar.plate, { text: bar.shown, bg: COL.cream, fg: COL.tealDark, border: COL.teal });
}
function breakBarrier(R, bar) {
  if (bar.broken) return;
  bar.broken = true; bar.hp = 0; bar.fxT = 0;
  run.broken++;
  drawPlate(bar.plate, { text: 'OPEN!', bg: '#FFF6D8', fg: '#B45309', border: '#E8A21A' });
  openGate(bar);
  var info = applyReward(run, bar.reward, R, run.stage, run.revK);
  bar.rewardInfo = info;
  lwSfx.barrelBreak();
  /* v162: 연속 격파 콤보 — 2.6초 안에 다음 장벽을 부수면 콤보 누적 · 최고 기록 유지 */
  if (run.lastBreakT != null && (run.t - run.lastBreakT) <= LW_BREAK_COMBO_WINDOW) run.breakCombo = (run.breakCombo | 0) + 1;
  else run.breakCombo = 1;
  run.lastBreakT = run.t;
  if (run.breakCombo > (run.bestBreakCombo | 0)) run.bestBreakCombo = run.breakCombo;
  /* v162: 짧은 숫자 팝 스케일 펀치(popFx punch) + 연속 격파 문구 */
  run.punchN = (run.punchN | 0) + 1;
  run.lastPunch = { t: Math.round(run.t * 100) / 100, combo: run.breakCombo };
  var bSub = info.sub + (run.breakCombo >= 2 ? ' · ' + run.breakCombo + '연속 격파!' : '');
  popFx(info.text, bSub, info.color, 'reward', { punch: true, combo: run.breakCombo });
  /* v162: 미세 화면 셰이크 — 쿨다운 0.16초에 1회만 · 세기 0.02(≤0.03) — 연타로도 과도한 흔들림 0 */
  if (run.t - (run.lastBreakShakeT == null ? -9 : run.lastBreakShakeT) >= LW_BREAK_SHAKE_CD) {
    run.lastBreakShakeT = run.t;
    R.shake = Math.max(R.shake || 0, LW_BREAK_SHAKE);
  }
  try { R.hitstop = Math.max(R.hitstop || 0, 0.035 + Math.min(0.02, Math.max(0, (run.breakCombo | 0) - 1) * 0.006)); } catch (e) {}
}
function applyReward(runObj, key, R, stage, revK) {
  runObj = runObj || run; revK = revK == null ? 1 : revK;
  var info = { key: key, text: '', sub: '', color: COL.teal };
  if (!runObj || !R) return info;
  if (key === 'squad') {
    var before = Math.max(1, R.squadN | 0);
    R.squadN = Math.min(SQUAD_CAP, before + 1);
    if (R.bestSquad != null) R.bestSquad = Math.max(R.bestSquad, R.squadN);
    info.text = '+1 아군!'; info.sub = '분대 ' + before + ' → ' + R.squadN; info.color = REWARD_META.squad.color;
  } else if (key === 'atk') {
    runObj.atkMult = Math.min(ATK_MULT_CAP, num(runObj.atkMult, 1) + 1.5);
    info.text = 'ATK +150%!'; info.sub = '공격력 ×' + runObj.atkMult.toFixed(1); info.color = REWARD_META.atk.color;
  } else if (key === 'rate') {
    runObj.rateMul = Math.min(RATE_MUL_CAP, num(runObj.rateMul, 1) * 2);
    if (R.fireCd > 0.02) R.fireCd = 0.02;
    info.text = '연사 ×2!'; info.sub = '발사 속도 ×' + runObj.rateMul; info.color = REWARD_META.rate.color;
  } else if (key === 'coin') {
    var amt = Math.round((12 + Math.max(1, stage | 0) * 2) * revK);
    runObj.coins = (runObj.coins | 0) + amt;
    info.text = '+' + amt + ' 코인!'; info.sub = '수익 ×' + (Math.round(revK * 100) / 100); info.color = REWARD_META.coin.color;
  }
  return info;
}
function updateBarriersState(R) {
  for (var i = run.barriers.length - 1; i >= 0; i--) {
    var bar = run.barriers[i]; if (bar.broken || bar.expired) continue;
    if (bar.z <= -0.5) continue;
    if (Math.abs(num(R.squadX, 0) - bar.x) < bar.halfW + 0.3) crashBarrier(R, bar);
    else bar.expired = true;   /* 반대 레인으로 피했다 — 보상 없음 · 무피해 */
  }
}
function crashBarrier(R, bar) {
  if (bar.broken) return;
  bar.broken = true; bar.fxT = 0.3; bar.expired = true;
  var sq = Math.max(0, R.squadN | 0), loss = 0;
  if (sq > 1) loss = Math.max(1, Math.min(sq - 1, Math.round(sq * 0.13 * (1.4 + run.stage * 0.03))));
  if (loss > 0) {
    R.squadN = sq - loss;
    R.redFlash = Math.max(R.redFlash || 0, 0.185);
    R.shake = Math.max(R.shake || 0, 0.03);
    R.hitstop = Math.max(R.hitstop || 0, 0.05);
    R.invulnT = Math.max(R.invulnT || 0, 0.5);
    R.overCause = '배럴 장벽!';
  }
  drawPlate(bar.plate, { text: 'MISS', bg: '#FFE9E5', fg: '#B91C1C', border: '#DC2626' });
  lwSfx.gateBad();
  popFx(loss > 0 ? ('배럴 충돌! −' + loss) : '배럴 충돌!', '장벽을 부수지 못했다!', '#DC2626', 'warn');
}

/* ---- ④ HELP! 감금 영웅 ---- */
function spawnRescue(R) {
  var hp = rescueHP(run.stage);
  var rc = { x: RESCUE_X, z: -24, halfW: RESCUE_HALF_W, hp: hp, maxHp: hp, done: false, missed: false, fxT: 0, hitT: 0, shown: fmtHP(hp), group: null };
  run.rescue = rc;
  buildRescue3D(R, rc);
  popFx('HELP! 감금 영웅!', '오른쪽 우리를 쏴서 부숴 구출하라!', '#7C3AED', 'warn');
}
function hitRescue(R, rc, dmg) {
  if (!rc || rc.done) return;
  rc.hp -= dmg; rc.hitT = 0.12;
  var t = nowMs(); if (t - (run.lastHitSfx || 0) >= 60) { run.lastHitSfx = t; lwSfx.barrelHit(); }
  var txt = fmtHP(Math.max(0, rc.hp));
  if (txt !== rc.shown) { rc.shown = txt; drawPlate(rc.plateObj, { text: txt, bg: COL.cream, fg: COL.tealDark, border: '#E8A21A' }); }
  if (rc.hp <= 0) rescueHero(R, rc);
}
function rescueHero(R, rc) {
  if (rc.done) return;
  rc.done = true; rc.hp = 0; rc.fxT = 0; run.rescued = 1;
  drawPlate(rc.plateObj, { text: 'RESCUED!', bg: '#EDE9FE', fg: '#5B21B6', border: '#7C3AED' });
  drawPlate(rc.helpPlate, { text: '구출!', bg: '#16A34A', fg: '#FCFAF7', border: '#FCFAF7' });
  var before = Math.max(1, R.squadN | 0);
  R.squadN = Math.min(SQUAD_CAP, before + 5);
  if (R.bestSquad != null) R.bestSquad = Math.max(R.bestSquad, R.squadN);
  run.atkMult = Math.min(ATK_MULT_CAP, num(run.atkMult, 1) + 1.0);
  if (!run.hero) { var h = buildHero3D(R); run.hero = h || { group: null, weapon: null }; }
  lwSfx.rescue();
  popFx('HELP! 영웅 구출!!', '+5 분대 · ATK ×' + run.atkMult.toFixed(1) + ' · 빅 웨폰 합류', '#7C3AED', 'reward');
}
function updateRescue(R, dt) {
  var rc = run.rescue; if (!rc) return;
  var scroll = num(R.scrollSpeed, 0);
  rc.z += scroll * dt;
  if (rc.done) {
    rc.fxT += dt;
    if (rc.group) { var k = Math.max(0.02, 1 - rc.fxT / 0.45); rc.group.scale.set(k, k, k); }
    if (rc.fxT >= 0.5) { disposeRescue3D(rc); run.rescue = null; }
    return;
  }
  if (rc.hitT > 0) rc.hitT = Math.max(0, rc.hitT - dt);
  if (rc.group) {
    rc.group.position.z = rc.z;
    var s = 1 + 0.07 * (rc.hitT / 0.12); rc.group.scale.set(s, s, 1);
    if (rc.gHero) rc.gHero.position.y = Math.sin(run.t * 5) * 0.04;
    if (rc.heroApi && rc.heroApi.update) { try { rc.heroApi.update(dt); } catch (eH) {} }
  }
  if (rc.z > -0.5) {
    rc.missed = true;
    disposeRescue3D(rc); run.rescue = null;
  }
}
function updateHero(R, dt) {
  var h = run.hero; if (!h || !h.group) return;
  var sx = num(R.squadX, 0);
  h.group.position.set(clamp(sx + 1.55, -4.2, 4.2), 0.02 + Math.abs(Math.sin(run.t * 6)) * 0.05, 0.55);
  h.group.rotation.y = Math.PI + Math.sin(run.t * 2.4) * 0.16 - 0.05;
  if (h.api) {
    try { if (h.api.play) h.api.play('Running_A', 1.05); } catch (eP) {}
    try { if (h.api.update) h.api.update(dt || 0.016); } catch (eU) {}
  } else if (h.weapon) h.weapon.rotation.z = -0.22 + Math.sin(run.t * 8.5) * 0.28;
}

/* ---- ⑤ 막판 거대 보스 「LAST WAR 워로드」 ---- */
function spawnBoss(R) {
  var dps = dpsOfRun(R);
  var hp = bossHP(dps, run.stage);
  var B = { x: 0, z: BOSS_HOLD_Z, holdZ: BOSS_HOLD_Z, dashZ: BOSS_DASH_Z, halfW: BOSS_HALF_W, hp: hp, maxHp: hp,
    state: 'hold', chargeT: 4.2, warnT: 0, dashT: 0, dashX: null, retreatT: 0, z0: BOSS_HOLD_Z, dead: false, fxT: 0, hitT: 0,
    group: null, core: null, axe: null, eye: null };
  run.boss = B; run.bossSpawned = true;
  try { R.bossSpawned = true; } catch (e) {}   /* 기존 T-Rex 대신 라스트워 보스가 막판을 지킨다 */
  buildBoss3D(R, B);
  popFx('WARLORD 등장!', '거대 보스 — 도달 전에 녹여라!', '#DC2626', 'warn');
  return B;
}
function updateBoss(R, dt) {
  var B = run.boss; if (!B) return;
  if (B.dead) {
    B.fxT += dt;
    var bs = B.baseScale || 1.15;
    if (B.group) { var kk = Math.max(0.02, 1 - B.fxT / 0.5) * bs; B.group.scale.set(kk, kk, kk); B.group.rotation.y += dt * 9; }
    if (B.fxT >= 0.55) { disposeBoss3D(B); }
    return;
  }
  try { R.bossSpawned = true; } catch (e) {}
  if (B.mixer) { try { B.mixer.update(dt); } catch (eMx) {} } /* v163: 리깅 GLB 보스 애니메이션 */
  if (B.hitT > 0) B.hitT = Math.max(0, B.hitT - dt);
  var sx = num(R.squadX, 0);
  if (B.state === 'hold') {
    B.x = Math.sin(run.t * 0.7) * 1.7 + Math.sin(run.t * 1.9) * 0.25;
    B.z = B.holdZ;
    B.chargeT -= dt;
    if (B.chargeT <= 0) { B.state = 'warn'; B.warnT = 0.9; }
  } else if (B.state === 'warn') {
    B.warnT -= dt;
    B.x += (clamp(sx, -2.6, 2.6) - B.x) * Math.min(1, dt * 4.5);
    if (B.warnT <= 0) { B.state = 'dash'; B.dashT = 0; B.dashX = clamp(sx, -3.0, 3.0); } /* v171(44597): 돌진 시작 순간의 예고 레인 고정 */
  } else if (B.state === 'dash') {
    B.dashT += dt;
    var u = Math.min(1, B.dashT / 0.42), e = u * u;
    B.z = B.holdZ + (B.dashZ - B.holdZ) * e;
    /* v171(44597): 대시 중 추적 0 — 시작 시 고정된 레인(dashX)으로만 돌진해 옆으로 피할 수 있다 */
    var _dx = (B.dashX != null ? B.dashX : clamp(sx, -3.0, 3.0));
    B.x += (_dx - B.x) * Math.min(1, dt * 12.0);
    if (u >= 1) { trampleCheck(R, B); B.state = 'retreat'; B.retreatT = 0; B.z0 = B.z; }
  } else if (B.state === 'retreat') {
    B.retreatT += dt;
    var v = Math.min(1, B.retreatT / 0.85);
    B.z = B.z0 + (B.holdZ - B.z0) * v;
    if (v >= 1) { B.state = 'hold'; B.chargeT = 4.6; }
  }
  if (B.group) {
    var jitter = (B.state === 'warn') ? Math.sin(run.t * 46) * 0.08 : 0;
    B.group.position.set(B.x + jitter, Math.sin(run.t * 3.2) * 0.07, B.z);
    B.group.rotation.y = Math.sin(run.t * 1.3) * 0.12;
    if (B.core) { B.core.rotation.y = run.t * 3.4; B.core.rotation.x = run.t * 1.9; }
    if (B.axe) B.axe.rotation.z = -0.16 + Math.sin(run.t * 2.6) * 0.16 + (B.state === 'dash' ? -0.7 : 0);
    if (B.run) { try { B.run.timeScale = B.state === 'dash' ? 2.1 : B.state === 'warn' ? 1.5 : B.state === 'retreat' ? 0.85 : 0.55; } catch (eTs) {} }
    var hs = 1 + 0.05 * (B.hitT / 0.12);
    var gs = (B.baseScale || 1.15) * hs; if (Math.abs(B.group.scale.x - gs) > 0.002) B.group.scale.set(gs, gs, gs);
  }
}
function trampleCheck(R, B) {
  var sx = num(R.squadX, 0);
  if (Math.abs(sx - B.x) > B.halfW + 0.35) { popFx('돌진 회피!', '잘 피했다!', '#16A34A', 'small'); return false; }
  /* v171(44597): 피격 무적 프레임 — 직전 피격 직후라면 돌진 피해가 겹치지 않는다 */
  if ((R.invulnT || 0) > 0 || (R.gateGuardT || 0) > 0) { popFx('돌진 회피!', '무적 프레임!', '#16A34A', 'small'); return false; }
  run.trample++;
  var sq = Math.max(0, R.squadN | 0);
  /* v171(44597): 1회 최대 −3명 상한 — 분대가 커도 한 번에 무너지지 않는다(기존 −30% · 3회째 즉시 전멸 코드 삭제) */
  var loss = Math.min(3, Math.max(1, Math.round(sq * 0.12)));
  R.squadN = Math.max(0, sq - loss);
  R.redFlash = Math.max(R.redFlash || 0, 0.185);
  R.shake = Math.max(R.shake || 0, 0.03);
  R.hitstop = Math.max(R.hitstop || 0, 0.06);
  R.invulnT = Math.max(R.invulnT || 0, 0.5);
  R.overCause = '워로드 돌진!';
  lwSfx.gateBad();
  if (R.squadN <= 0) {
    R.squadN = 0; R.overCause = '워로드 돌파!'; R.invulnT = 0; R.gateGuardT = 0;
    popFx('워로드 돌파!', '분대가 무너졌다…', '#DC2626', 'warn');
  } else {
    popFx('워로드 돌진! −' + loss, '돌진 ' + run.trample + '회 · 1회 최대 −3명', '#DC2626', 'warn');
  }
  return true;
}
function hitBoss(R, B, dmg) {
  if (!B || B.dead) return;
  B.hp = Math.max(0, B.hp - dmg); B.hitT = 0.12;
  var t = nowMs(); if (t - (run.lastHitSfx || 0) >= 60) { run.lastHitSfx = t; lwSfx.barrelHit(); }
  /* v162: HP 바에 0으로 표시되는 잔여분(반올림 0 · 예 0.1·3e-14)으로 'HP 0 인데 살아있는' 유령 보스 방지 — 0.5 미만은 사망 처리 */
  if (B.hp < 0.5) { B.hp = 0; killBoss(R, B); }
}
function killBoss(R, B) {
  if (!B || B.dead) return;
  B.dead = true; B.fxT = 0;
  run.victory = true; run.stars = starsFor(run.trample);
  var bonus = Math.round((40 + run.stage * 6) * run.revK);
  run.victoryBonus = bonus; run.coins = (run.coins | 0) + bonus;
  try { R.bossDead = true; R.bossSpawned = true; } catch (e) {}
  lwSfx.victory();
  popFx('VICTORY!', starGlyphs(run.stars) + ' · +' + bonus + ' 코인', '#F4B63F', 'victory');
}

/* ---- 메인 틱 (W.updateArcade 래퍼에서 매 프레임 호출) ---- */
function tick(dt) {
  var Wd = getW(); if (!Wd || !run || !run.on) return;
  var AR = Wd.arcade; if (!AR) return;
  var R = AR.rush; if (!R || !R.cfg || run.R !== R) return;
  if (AR.active !== 'rush') return;
  if (AR.paused) return;
  if (R.over) { run.on = false; hideHud(); return; }
  dt = Math.min(0.05, Math.max(0, num(dt, 0))); if (!(dt > 0)) return;
  run.t += dt;
  var len = Math.max(1, num(R.cfg.length, 1));
  var prog = clamp(num(R.traveled, 0) / len, 0, 1);
  run.progress = prog;
  run.pct = Math.floor(prog * 100 + 1e-6);
  applyFireRate(R);
  applyBulletAtk(R);
  spawnDue(R, len, prog);
  moveBarriers(R, dt);
  bulletsVsWorld(R);
  updateBarriersState(R);
  updateRescue(R, dt);
  updateBoss(R, dt);
  updateHero(R, dt);
  updateHudDom(R);
  run.prevFireCd = num(R.fireCd, 0);
}

/* ================================================================ 7) HUD DOM — 우측 세로 진행도 바 · NEW BEST! · 보스 HP 바 · 팝업 */
var SVG = {
  skull: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5c-4.4 0-8 3.3-8 7.4 0 2.5 1.3 4.4 3 5.6V18h3v-1.8h4V18h3v-2.5c1.7-1.2 3-3.1 3-5.6 0-4.1-3.6-7.4-8-7.4z"/><circle cx="9" cy="10.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="10.5" r="1.6" fill="currentColor" stroke="none"/><path d="M10.5 21v-3M13.5 21v-3"/></svg>',
  crown: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" stroke="none" aria-hidden="true"><path d="M3 8l4.2 3.4L12 4l4.8 7.4L21 8l-1.6 9.5H4.6z"/></svg>',
  flag: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21V3"/><path d="M6 4h11l-2.5 4L17 12H6"/></svg>'
};
var ICONS = {
  rate: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h11M3 12h15M3 17h9"/><path d="M18 5l3 2-3 2M19 10l3 2-3 2"/></svg>',
  atk: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 3.5l6 6-9.5 9.5H7v-4z"/><path d="M4 20l3-3M13 7l4 4"/></svg>',
  rev: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.6l1.4 2.8 3.1.4-2.2 2.2.5 3.1-2.8-1.5-2.8 1.5.5-3.1-2.2-2.2 3.1-.4z"/></svg>',
  squad: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c.6-3.6 3.4-5.6 7-5.6s6.4 2 7 5.6"/></svg>'
};
var ui = { prog: null, fill: null, pet: null, pct: null, badge: null, boss: null, bossFill: null, bossHp: null, bossWarn: null, fx: null,
  lastPct: -1, lastBoss: '', lastWarn: '', bossOn: false };
/* v164 병렬 2: .lw-pop 단일 순차 FIFO 큐 — HELP!·WARLORD 등이 같은 순간에 트리거돼도 한 번에 1개만 활성(.on) 표시 */
var LW_POP_MS = 1500, LW_POP_VICTORY_MS = 2300, LW_POP_QUEUE_MAX = 6;
var popQ = [], popCur = null, popTimer = null;

function ensureDom() {
  var doc = getDoc(); if (!doc || !doc.getElementById) return null;
  var ap = doc.getElementById('arcadePlay'); if (!ap) return null;
  try {
    if (!ui.prog || !ui.prog.parentNode) {
      var p = doc.getElementById('lwProg');
      if (!p) {
        p = doc.createElement('div'); p.id = 'lwProg'; p.className = 'lw-prog'; p.setAttribute('aria-hidden', 'true');
        p.innerHTML = '<div class="lw-prog-boss">' + SVG.skull + '<span class="lw-prog-crown">' + SVG.crown + '</span></div>' +
          '<div class="lw-prog-track"><i class="lw-prog-fill"></i><span class="lw-prog-tick t25"></span><span class="lw-prog-tick t50"></span><span class="lw-prog-tick t75"></span>' +
          '<div class="lw-prog-pet"><img src="assets/icons/chibi/128/paw.png" alt="" draggable="false"></div></div>' +
          '<div class="lw-prog-start">' + SVG.flag + '</div>' +
          '<div class="lw-prog-pct">0%</div>' +
          '<div class="lw-newbest">NEW BEST!</div>';
        ap.appendChild(p);
      }
      ui.prog = p;
      ui.fill = p.querySelector('.lw-prog-fill');
      ui.pet = p.querySelector('.lw-prog-pet');
      ui.pct = p.querySelector('.lw-prog-pct');
      ui.badge = p.querySelector('.lw-newbest');
    }
    if (!ui.boss || !ui.boss.parentNode) {
      var bb = doc.getElementById('lwBossBar');
      if (!bb) {
        bb = doc.createElement('div'); bb.id = 'lwBossBar'; bb.className = 'lw-boss'; bb.setAttribute('aria-hidden', 'true');
        /* v170(44523): 보스전 중앙 시야 확보 — 작은 단일 상단 HP 바(제목 최소) + 짧은 1줄 경고(평소엔 빈칸) */
        bb.innerHTML = '<div class="lw-boss-head"><b>워로드</b><em class="lw-boss-warn"></em></div>' +
          '<div class="lw-boss-bar"><i class="lw-boss-fill"></i></div>' +
          '<div class="lw-boss-hp">0 / 0 HP</div>';
        ap.appendChild(bb);
      }
      ui.boss = bb;
      ui.bossFill = bb.querySelector('.lw-boss-fill');
      ui.bossHp = bb.querySelector('.lw-boss-hp');
      ui.bossWarn = bb.querySelector('.lw-boss-warn');
    }
    if (!ui.fx || !ui.fx.parentNode) {
      var fx = doc.getElementById('lwFx');
      if (!fx) { fx = doc.createElement('div'); fx.id = 'lwFx'; fx.className = 'lw-fx'; fx.setAttribute('aria-hidden', 'true'); ap.appendChild(fx); }
      ui.fx = fx;
    }
  } catch (e) { return null; }
  return ui;
}
function resetHudDom() {
  ui.lastPct = -1; ui.lastBoss = ''; ui.lastWarn = ''; ui.bossOn = false;
  try {
    if (ui.badge) { ui.badge.classList.remove('on'); ui.badge.textContent = 'NEW BEST!'; }
    if (ui.boss) { ui.boss.classList.remove('on', 'warn'); }
    clearPopQueue(); bossLineEl = null; if (bossLineT) { try { clearTimeout(bossLineT); } catch (e0) {} bossLineT = null; }
    if (ui.fx) ui.fx.innerHTML = '';
    if (ui.fill) ui.fill.style.height = '0%';
    if (ui.pet) ui.pet.style.bottom = '0%';
    if (ui.pct) ui.pct.textContent = '0%';
  } catch (e) {}
}
function showHud(on) {
  try {
    if (ui.prog) ui.prog.classList.toggle('on', !!on);
    if (ui.fx) ui.fx.classList.toggle('on', !!on);
    if (!on && ui.boss) ui.boss.classList.remove('on');
  } catch (e) {}
}
function hideHud() {
  try { if (ui.prog) ui.prog.classList.remove('on'); if (ui.boss) ui.boss.classList.remove('on'); if (ui.fx) ui.fx.classList.remove('on'); } catch (e) {}
}
/* v164 병렬 2: 알림 큐 초기화 · FIFO 1개씩 표시(짧은 표시 후 다음 1개) */
function clearPopQueue() {
  popQ = []; popCur = null;
  if (popTimer) { try { clearTimeout(popTimer); } catch (e) {} popTimer = null; }
}
function showNextPop() {
  if (popTimer) { try { clearTimeout(popTimer); } catch (e) {} popTimer = null; }
  popCur = null;
  if (!ui.fx) return;
  var next = null;
  while (popQ.length) {
    var cand = popQ.shift();
    if (cand && cand.parentNode === ui.fx) { next = cand; break; }
  }
  if (!next) return;
  popCur = next;
  try { next.classList.add('on'); } catch (e) {}
  var dur = next.classList.contains('victory') ? LW_POP_VICTORY_MS : LW_POP_MS;
  popTimer = setTimeout(function () {
    try { if (next.parentNode) next.parentNode.removeChild(next); } catch (e) {}
    if (popCur === next) showNextPop();
  }, dur);
}
var bossLineEl = null, bossLineT = null;
function bossAliveNow() { return !!(run && run.boss && !run.boss.dead); }
function showBossLine(text) {
  try {
    if (!ui.fx) ensureDom();
    var doc = getDoc(); if (!doc || !ui.fx) return;
    if (!bossLineEl || !bossLineEl.parentNode) { bossLineEl = doc.createElement('div'); bossLineEl.className = 'lw-pop lw-bossline on'; ui.fx.appendChild(bossLineEl); }
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (t.length > 16) t = t.slice(0, 15) + '…';
    bossLineEl.textContent = t; bossLineEl.classList.add('on');
    if (bossLineT) { try { clearTimeout(bossLineT); } catch (e) {} }
    bossLineT = setTimeout(function () { try { if (bossLineEl) bossLineEl.classList.remove('on'); } catch (e) {} }, 1200);
  } catch (e) {}
}
function popFx(text, sub, color, kind, opts) {
  opts = opts || {};
  if (run) { run.pops = run.pops || []; run.pops.push(String(text == null ? '' : text)); if (run.pops.length > 24) run.pops.shift(); }
  /* v170(44523): 보스전엔 중앙 팝업 전부 금지 — 작은 상단 1줄 경고만(보스·도로 시야 100% 확보). VICTORY 만 예외 */
  if (bossAliveNow() && kind !== 'victory') {
    try { clearPopQueue(); if (ui.fx && ui.fx.querySelectorAll) { var olds = ui.fx.querySelectorAll('.lw-pop:not(.lw-bossline)'); for (var oi = 0; oi < olds.length; oi++) if (olds[oi].parentNode) olds[oi].parentNode.removeChild(olds[oi]); } } catch (e0) {}
    showBossLine(text);
    return;
  }
  try {
    if (!ui.fx) ensureDom();
    var doc = getDoc(); if (!doc || !ui.fx) return;
    var k = kind || 'reward';
    var d = doc.createElement('div');
    /* v162: punch = 짧은 숫자 팝 스케일 펀치 · combo(2+) = 연속 격파 강조 */
    d.className = 'lw-pop ' + k + (opts.punch ? ' punch' : '') + (opts.combo >= 2 ? ' combo' : '');
    if (opts.combo >= 2) { try { d.setAttribute('data-combo', String(opts.combo)); } catch (e) {} }
    if (color) { try { d.style.setProperty('--pc', color); } catch (e) { try { d.style.color = color; } catch (e2) {} } }
    d.innerHTML = '<b></b>' + (sub ? '<span></span>' : '');
    var b = d.querySelector ? d.querySelector('b') : null; if (b) b.textContent = String(text == null ? '' : text);
    var sp = d.querySelector ? d.querySelector('span') : null; if (sp && sub) sp.textContent = String(sub);
    ui.fx.appendChild(d);
    /* v164 병렬 2: DOM 에는 대기 노드가 남지만 CSS 로 display:none — 활성(.on) 은 항상 1개뿐 */
    popQ.push(d);
    while (popQ.length > LW_POP_QUEUE_MAX) {
      var drop = popQ[0];
      if (drop === popCur) break;
      popQ.shift();
      try { if (drop && drop.parentNode) drop.parentNode.removeChild(drop); } catch (e) {}
    }
    if (!popCur) showNextPop();
  } catch (e) {}
}
function updateHudDom(R) {
  if (!run) return;
  try {
    var pct = run.pct | 0;
    if (pct !== ui.lastPct) {
      ui.lastPct = pct;
      if (ui.fill) ui.fill.style.height = pct + '%';
      if (ui.pet) ui.pet.style.bottom = pct + '%';
      if (ui.pct) ui.pct.textContent = pct + '%';
    }
    if (!run.newBest && pct > run.bestPct) {
      run.newBest = true;
      if (ui.badge) { ui.badge.classList.add('on'); ui.badge.textContent = 'NEW BEST! ' + pct + '%'; }
      lwSfx.newBest();
    } else if (run.newBest && ui.badge) {
      var bt = 'NEW BEST! ' + pct + '%'; if (ui.badge.textContent !== bt) ui.badge.textContent = bt;
    }
    var B = run.boss;
    var showB = !!(B && !B.dead);
    if (ui.boss) {
      if (showB !== ui.bossOn) { ui.bossOn = showB; ui.boss.classList.toggle('on', showB); }
      if (showB) {
        var f = Math.max(0, Math.min(100, Math.round(B.hp / Math.max(1, B.maxHp) * 100)));
        var key = f + '|' + Math.round(B.hp) + '|' + B.maxHp;
        if (key !== ui.lastBoss) {
          ui.lastBoss = key;
          if (ui.bossFill) ui.bossFill.style.width = f + '%';
          if (ui.bossHp) ui.bossHp.textContent = fmtNum(B.hp) + ' / ' + fmtNum(B.maxHp) + ' HP';
        }
        var w = (B.state === 'warn' || B.state === 'dash') ? 'warn' : 'calm';
        if (w !== ui.lastWarn) {
          ui.lastWarn = w; ui.boss.classList.toggle('warn', w === 'warn');
          if (ui.bossWarn) ui.bossWarn.textContent = w === 'warn' ? (B.state === 'dash' ? '돌진!' : '돌진 경고!') : ''; /* v170(44523): 경고 중에만 짧은 1줄 */
        }
      }
    }
  } catch (e) {}
}

/* ================================================================ 8) 로비/결과 강화 보드 — 4색 카드 (파랑·빨강·주황·보라) */
function boardHtml() {
  var Dd = getD(); if (!Dd) return '';
  var st = ensure(Dd); if (!st) return '';
  var coins = +(Dd.game && Dd.game.coins) || 0, treats = +(Dd.game && Dd.game.treats) || 0;
  var cards = '';
  for (var i = 0; i < UPGRADES.length; i++) {
    var u = UPGRADES[i]; var lv = st.lv[u.id] | 0; var max = lv >= u.max;
    var c = max ? 0 : cost(u.id, lv);
    var have = u.cur === 'coins' ? coins : treats;
    var can = !max && have >= c;
    var pips = '';
    for (var p = 0; p < u.max; p++) pips += '<i' + (p < lv ? ' class="on"' : '') + '></i>';
    var btn = max ? '완료' : (u.cur === 'coins' ? ('코인 ' + c) : ('사탕 ' + c));
    var sv = statValue(u.id, lv);
    cards += '<div class="lw-card' + (max ? ' max' : (can ? ' can' : '')) + '" data-lw-card="' + u.id + '" style="--lwc:' + u.color + ';--lwTint:' + u.tint + ';--lwInk:' + u.ink + '">' +
      '<div class="lw-card-hd"><span class="lw-ic">' + ICONS[u.ic] + '</span><b>' + u.ko + '</b></div>' +
      '<div class="lw-num"><b class="lw-lv">Lv.' + lv + '</b><span class="lw-stat"><i>' + sv.ko + '</i><b>' + sv.val + '</b></span></div>' +
      '<div class="lw-pips">' + pips + '</div>' +
      '<small class="lw-eff">' + effText(u.id, lv) + '</small>' +
      '<button type="button" class="lw-buy' + (can ? ' can' : '') + '" data-lw-buy="' + u.id + '"' + (can ? '' : ' disabled') + '>' + btn + '</button>' +
      '</div>';
  }
  return '<div class="lw-board" data-lw-board="1">' +
    '<div class="lw-board-head"><span class="lw-title"><b>LAST WAR 강화</b><i class="lw-badge">영구 강화</i></span><span class="lw-wallet">' +
      '<i class="lw-w-coin"><img src="assets/icons/chibi/128/coin.png" alt="" draggable="false">코인 ' + fmtNum(coins) + '</i>' +
      '<i class="lw-w-candy"><img src="assets/icons/chibi/128/evo_candy.png" alt="" draggable="false">사탕 ' + fmtNum(treats) + '</i>' +
    '</span></div>' +
    '<div class="lw-cards">' + cards + '</div></div>';
}
function injectHub() {
  var doc = getDoc(); if (!doc || !doc.getElementById) return false;
  try {
    var body = doc.getElementById('arcadeBody'); if (!body) return false;
    var card = body.querySelector('.arc-card.arc-rush') || body.querySelector('.arc-card.g-rush') || body.querySelector('.arc-card[data-game="rush"]');
    if (!card || !card.parentNode) return false;
    if (body.querySelector('.lw-board-wrap[data-lw-where="hub"]')) return true;
    var w = doc.createElement('div'); w.className = 'lw-board-wrap hub'; w.setAttribute('data-lw-where', 'hub');
    w.innerHTML = boardHtml();
    /* v160: 펼침 카드 안 [전체 지도][▶ 바로 플레이] 바로 아래에 배치 —
       카드 헤더 · 시작 버튼 · 영구 강화 보드가 한 화면에 함께 들어온다 */
    var roll = card.querySelector('.v98-detail .v120-roll') || card.querySelector('.v120-roll');
    if (roll) {
      w.className = 'lw-board-wrap hub in-card';
      var sel = roll.querySelector('.v120-sel');
      if (sel && sel.parentNode === roll) roll.insertBefore(w, sel.nextSibling);
      else roll.insertBefore(w, roll.firstChild);
      return true;
    }
    card.parentNode.insertBefore(w, card.nextSibling);
    return true;
  } catch (e) { return false; }
}
function injectResult() {
  var doc = getDoc(); if (!doc || !doc.getElementById) return false;
  try {
    var res = doc.getElementById('arcadeResult'); if (!res) return false;
    if (!res.classList || !res.classList.contains('show')) return false;
    var card = res.querySelector('.res-card.rush'); if (!card) return false;
    if (card.querySelector('.lw-board-wrap[data-lw-where="result"]')) return true;
    var lw = (V._lastRes && V._lastRes.lw) || null;
    var head = '';
    if (lw) {
      if (lw.victory) head += '<div class="lw-res-victory">VICTORY! ' + starGlyphs(lw.stars) + '</div>';
      if (lw.newBest) head += '<div class="lw-res-newbest">NEW BEST! 도달 ' + lw.pct + '% · 최고 ' + lw.bestPct + '%</div>';
      if (!lw.victory && !lw.newBest) head += '<div class="lw-res-pct">도달 ' + lw.pct + '% · 최고 ' + lw.bestPct + '%</div>';
    }
    var w = doc.createElement('div'); w.className = 'lw-board-wrap result'; w.setAttribute('data-lw-where', 'result');
    w.innerHTML = head + boardHtml();
    var btns = card.querySelector('.res-btns');
    if (btns && btns.parentNode === card) card.insertBefore(w, btns); else card.appendChild(w);
    return true;
  } catch (e) { return false; }
}
function refreshBoards(id, popText) {
  var doc = getDoc(); if (!doc || !doc.querySelectorAll) return;
  try {
    var wraps = doc.querySelectorAll('.lw-board-wrap[data-lw-where]');
    for (var i = 0; i < wraps.length; i++) {
      var w = wraps[i];
      w.innerHTML = boardHtml();
      if (popText) {
        var p = doc.createElement('div'); p.className = 'lw-buy-pop'; p.setAttribute('role', 'status'); p.textContent = popText;
        w.appendChild(p);
        (function (node) { try { setTimeout(function () { try { if (node.parentNode) node.parentNode.removeChild(node); } catch (e) {} }, 1700); } catch (e) {} })(p);
      }
    }
  } catch (e) {}
}
function onDocClick(ev) {
  try {
    var t = ev && ev.target; var btn = (t && t.closest) ? t.closest('[data-lw-buy]') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-lw-buy');
    var r = buy(getD(), id);
    if (r && r.ok) { lwSfx.upgrade(); refreshBoards(id, r.pop); }
    else { lwSfx.gateBad(); }
  } catch (e) {}
}
var obs = [];
function startObservers() {
  var doc = getDoc(); if (!doc || !root.MutationObserver) return;
  try {
    var mount = function (el, fn) {
      if (!el || !el.querySelector) return;
      var o = new root.MutationObserver(function () { try { fn(); } catch (e) {} });
      o.observe(el, { childList: true });
      obs.push(o);
    };
    if (!obs.length) { mount(doc.getElementById('arcadeBody'), injectHub); mount(doc.getElementById('arcadeResult'), injectResult); }
  } catch (e) {}
}
function injectCss() {
  var doc = getDoc(); if (!doc || !doc.head || !doc.createElement) return false;
  try {
    if (!doc.getElementById('lwStyle') && !(doc.querySelector && doc.querySelector('link[href*="style-v152-lastwar.css"]'))) {
      var l = doc.createElement('link'); l.id = 'lwStyle'; l.rel = 'stylesheet'; l.href = 'style-v152-lastwar.css?v=170';
      doc.head.appendChild(l);
    }
    /* v164(44298): 러시 HUD 토스트 간격 · 행동 규칙 CSS 1장 추가 주입(index.html 링크 수 불변) */
    if (!doc.getElementById('lw164Style') && !(doc.querySelector && doc.querySelector('link[href*="style-v164-rush-44298.css"]'))) {
      var l2 = doc.createElement('link'); l2.id = 'lw164Style'; l2.rel = 'stylesheet'; l2.href = 'style-v164-rush-44298.css?v=170';
      doc.head.appendChild(l2);
    }
    /* v170(44523): 보스전 컴팩트 HUD 오버라이드 — 작은 단일 상단 HP 바 + 짧은 1줄 경고만 (중앙 시야 개방) */
    if (!doc.getElementById('lwV170Css')) {
      var st = doc.createElement('style'); st.id = 'lwV170Css';
      st.textContent = [
        'html body #arcadePlay #lwBossBar{top:calc(var(--safe,8px) + 8px)!important;width:min(58vw,214px)!important;gap:2px!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-head{justify-content:center!important;gap:4px!important;min-height:0!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-head b{display:none!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-warn{font-size:11px!important;line-height:1.15!important;padding:1px 8px!important;box-shadow:0 0 0 1.5px #F8FAFC!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-warn:empty{display:none!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-bar{height:10px!important;box-shadow:0 0 0 1.5px #F8FAFC,0 0 0 3px #0F172A!important;}',
        'html body #arcadePlay #lwBossBar .lw-boss-hp{font-size:10px!important;line-height:1.3!important;padding:0 7px!important;box-shadow:0 0 0 1.5px #F8FAFC!important;}',
        'html body #arcadePlay #lwFx .lw-pop.lw-bossline{display:none!important;position:absolute!important;left:50%!important;top:calc(var(--safe,8px) + 46px)!important;right:auto!important;bottom:auto!important;transform:translateX(-50%)!important;z-index:98!important;flex-direction:row!important;align-items:center!important;gap:0!important;animation:none!important;opacity:1!important;font-size:12px!important;font-weight:900!important;line-height:1.2!important;color:#fff!important;background:rgba(15,23,42,.82)!important;border-radius:999px!important;padding:3px 12px!important;white-space:nowrap!important;max-width:84vw!important;overflow:hidden!important;text-overflow:ellipsis!important;box-shadow:none!important;text-shadow:none!important;}',
        'html body #arcadePlay #lwFx .lw-pop.lw-bossline.on{display:flex!important;}'
      ].join('');
      doc.head.appendChild(st);
    }
    return true;
  } catch (e) { return false; }
}

/* ================================================================ 9) 정산 — 실패해도 코인 100% 보존 · NEW BEST! · VICTORY! */
function settleRun(res) {
  if (!run || run.settled) return null;
  var Dd = getD(); var st = ensure(Dd);
  run.settled = true; run.on = false;
  if (!st) return null;
  var pctLive = run.pct | 0;
  try { var RR = run.R; if (RR && RR.cfg) { var pv = pctOf(RR.traveled, RR.cfg.length); if (pv > pctLive) pctLive = pv; } } catch (e) {}
  var pct = clamp(pctLive, 0, 100);
  run.pct = pct;
  var newBest = pct > (st.bestPct | 0);
  if (newBest) st.bestPct = pct;
  st.runs = (st.runs | 0) + 1;
  var won = !!(res && res.win) || !!run.victory;
  if (won) st.wins = (st.wins | 0) + 1;
  st.bestStage = Math.max(st.bestStage | 0, run.stage | 0);
  var extra = run.coins | 0;
  st.coinsEarned = (st.coinsEarned | 0) + extra;
  run.newBest = newBest; run.bestPct = st.bestPct | 0; run.won = won;
  if (res) {
    res.coins = (+res.coins || 0) + extra;
    res.lw = { pct: pct, newBest: newBest, bestPct: st.bestPct | 0, coins: extra, victory: !!run.victory, stars: run.victory ? (run.stars | 0) : 0,
      broken: run.broken | 0, rescued: run.rescued | 0, trample: run.trample | 0, victoryBonus: run.victoryBonus | 0 };
    if (extra > 0) {
      var line = '배럴·구출 보상 +' + extra;
      res.bonusDetail = res.bonusDetail ? (res.bonusDetail + ' · ' + line) : line;
      if (!res.bonus) res.bonus = line;
    }
    if (run.victory) res.stars = Math.max(res.stars | 0, run.stars | 0);
    V._lastRes = res;
  }
  try { if (Dd && Dd.game) Dd.game.coins = (+Dd.game.coins || 0) + extra; } catch (e) {}
  try { if (Dd && typeof Dd.save === 'function') Dd.save(); } catch (e) {}
  hideHud();
  cleanupWorld();
  return res;
}
function leaveRun() {
  if (run) { run.on = false; run.settled = true; }
  cleanupWorld(); hideHud();
  V._lastRes = null;
  try { clearPopQueue(); bossLineEl = null; if (ui.fx) ui.fx.innerHTML = ''; } catch (e) {}
}
function snapshot() {
  if (!run) return null;
  return {
    on: !!run.on, settled: !!run.settled, won: !!run.won, stage: run.stage, t: Math.round(run.t * 100) / 100,
    pct: run.pct | 0, bestPct: run.bestPct | 0, newBest: !!run.newBest,
    coins: run.coins | 0, broken: run.broken | 0, rescued: run.rescued | 0, trample: run.trample | 0,
    victory: !!run.victory, stars: run.stars | 0, victoryBonus: run.victoryBonus | 0,
    atkMult: Math.round(run.atkMult * 100) / 100, rateMul: run.rateMul, atkK: Math.round(run.atkK * 100) / 100,
    rateK: Math.round(run.rateK * 100) / 100, revK: Math.round(run.revK * 100) / 100, startSquad: run.startSquad,
    barriers: (run.barriers || []).map(function (b) { return { idx: b.idx, x: b.x, z: Math.round(b.z * 100) / 100, hp: Math.max(0, Math.round(b.hp)), maxHp: b.maxHp, reward: b.reward, broken: !!b.broken, expired: !!b.expired }; }),
    rescue: run.rescue ? { hp: Math.max(0, Math.round(run.rescue.hp)), maxHp: run.rescue.maxHp, done: !!run.rescue.done, z: Math.round(run.rescue.z * 10) / 10 } : null,
    hero: !!(run.hero && run.hero.group),
    boss: run.boss ? { hp: Math.max(0, Math.round(run.boss.hp)), maxHp: run.boss.maxHp, x: Math.round(run.boss.x * 100) / 100, z: Math.round(run.boss.z * 100) / 100, state: run.boss.state, dead: !!run.boss.dead, halfW: run.boss.halfW, glb: !!run.boss.glb, mon: run.boss.mon ? (run.boss.mon.id || null) : null } : null,
    bossSpawned: !!run.bossSpawned, bossDead: !!run.bossDead, pops: (run.pops || []).slice(),
    /* v162: 배럴 파괴 손맛 상태 — 연속 격파 콤보 · 숫자 팝 펀치 횟수 · 마지막 펀치 */
    breakCombo: run.breakCombo | 0, bestBreakCombo: run.bestBreakCombo | 0, punchN: run.punchN | 0, lastPunch: run.lastPunch || null
  };
}

/* ================================================================ 10) 훅 설치 (lazy · 멱등) */
var installedFlag = false;
function install() {
  var Wd = getW(), doc = getDoc(); if (!Wd || !Wd.arcade) return false;
  var ok = true;
  try {
    if (typeof Wd.updateArcade === 'function' && !Wd.updateArcade.__lw) {
      var prevU = Wd.updateArcade;
      var wrapU = function (dt, input) { var r = prevU.apply(this, arguments); try { tick(dt); } catch (e) {} return r; };
      wrapU.__lw = true; Wd.updateArcade = wrapU;
    }
    if (!Wd.updateArcade || !Wd.updateArcade.__lw) ok = false;
  } catch (e) { ok = false; }
  try {
    if (typeof Wd.arcadeStart === 'function' && !Wd.arcadeStart.__lw) {
      var prevS = Wd.arcadeStart;
      var wrapS = function (gameId, stage, opts) {
        var r = prevS.apply(this, arguments);
        try { if (gameId === 'rush' && r && r.ok !== false) beginRun(stage || (r && r.stage) || 1); } catch (e) {}
        return r;
      };
      wrapS.__lw = true; Wd.arcadeStart = wrapS;
    }
    if (!Wd.arcadeStart || !Wd.arcadeStart.__lw) ok = false;
  } catch (e) { ok = false; }
  try {
    if (typeof Wd.arcadeQuit === 'function' && !Wd.arcadeQuit.__lw) {
      var prevQ = Wd.arcadeQuit;
      var wrapQ = function () { try { leaveRun(); } catch (e) {} return prevQ.apply(this, arguments); };
      wrapQ.__lw = true; Wd.arcadeQuit = wrapQ;
    }
  } catch (e) {}
  try {
    if (typeof Wd.onArcadeEnd === 'function' && !Wd.onArcadeEnd.__lw) {
      var prevE = Wd.onArcadeEnd;
      var wrapE = function (game, res) {
        try { if (game === 'rush') settleRun(res); } catch (e) {}
        var r = prevE.apply(this, arguments);
        try { if (game === 'rush') injectResult(); } catch (e) {}
        return r;
      };
      wrapE.__lw = true; Wd.onArcadeEnd = wrapE;
    } else if (typeof Wd.onArcadeEnd !== 'function') ok = false;
  } catch (e) {}
  try {
    if (typeof Wd.arcadeState === 'function' && !Wd.arcadeState.__lw) {
      var prevSt = Wd.arcadeState;
      var wrapSt = function () { var s = prevSt.apply(this, arguments) || {}; try { s.lastwar = snapshot(); } catch (e) {} return s; };
      wrapSt.__lw = true; Wd.arcadeState = wrapSt;
    }
  } catch (e) {}
  try { ensure(getD()); } catch (e) {}
  try { armSfxUnlock(); } catch (e) {}
  try {
    if (doc && doc.addEventListener && !doc.__lwClick) { doc.__lwClick = true; doc.addEventListener('click', onDocClick, false); }
  } catch (e) {}
  try { startObservers(); } catch (e) {}
  try { injectCss(); } catch (e) {}
  try { injectHub(); injectResult(); } catch (e) {}
  if (ok) installedFlag = true;
  return ok;
}

/* ================================================================ 11) 공개 API (window.LastWar · CPL.LASTWAR) */
var V = {
  version: VERSION, name: 'LastWar',
  COL: COL, UPGRADES: UPGRADES, REWARD_CYCLE: REWARD_CYCLE.slice(), REWARD_META: REWARD_META,
  BARRIER_FRACS: BARRIER_FRACS.slice(), RESCUE_FRAC: RESCUE_FRAC, BOSS_FRAC: BOSS_FRAC,
  BARRIER_HALF_W: BARRIER_HALF_W, BARRIER_LANE_X: BARRIER_LANE_X, RESCUE_X: RESCUE_X, BOSS_HALF_W: BOSS_HALF_W,
  BREAK_COMBO_WINDOW: LW_BREAK_COMBO_WINDOW, BREAK_SHAKE: LW_BREAK_SHAKE, BREAK_SHAKE_CD: LW_BREAK_SHAKE_CD,
  POP_MS: LW_POP_MS, POP_VICTORY_MS: LW_POP_VICTORY_MS, POP_QUEUE_MAX: LW_POP_QUEUE_MAX,
  cost: cost, maxLv: maxLv, upgradeEffect: upgradeEffect, estimateDps: estimateDps, popupText: popupText, effText: effText, statValue: statValue,
  barrierHP: barrierHP, fmtHP: fmtHP, fmtNum: fmtNum, rewardOf: rewardOf, barrierXOf: barrierXOf,
  rescueHP: rescueHP, bossHP: bossHP, starsFor: starsFor, pctOf: pctOf, starGlyphs: starGlyphs,
  state: ensure, canBuy: canBuy, buy: buy, applyReward: applyReward,
  lwSfx: lwSfx,
  install: install, installed: function () { return !!installedFlag; },
  runState: snapshot, snapshot: snapshot,
  render: { boardHtml: boardHtml, hub: injectHub, result: injectResult, refresh: refreshBoards },
  debug: {
    addBarrier: function (idx, z) { return run && run.R ? addBarrier(run.R, idx, z) : null; },
    hitBarrier: function (i, dmg) { if (!run) return null; var bar = run.barriers[i]; if (!bar) return null; hitBarrier(run.R, bar, dmg == null ? 999999 : dmg); return { hp: Math.max(0, Math.round(bar.hp)), broken: !!bar.broken, reward: bar.reward, rewardInfo: bar.rewardInfo || null }; },
    setBarrierZ: function (i, z) { var bar = run && run.barriers[i]; if (!bar) return null; bar.z = z; if (bar.group) bar.group.position.z = z; return bar.z; },
    spawnRescue: function (z) { if (!run) return null; if (!run.rescue) spawnRescue(run.R); if (run.rescue && z != null) { run.rescue.z = z; if (run.rescue.group) run.rescue.group.position.z = z; } return run.rescue ? { hp: run.rescue.hp, x: run.rescue.x, maxHp: run.rescue.maxHp } : null; },
    hitRescue: function (dmg) { if (!run || !run.rescue) return null; hitRescue(run.R, run.rescue, dmg == null ? 999999 : dmg); return { hp: run.rescue ? Math.max(0, Math.round(run.rescue.hp)) : 0, rescued: run.rescued, done: !!(run.rescue && run.rescue.done) }; },
    spawnBoss: function () { if (!run) return null; if (!run.boss) spawnBoss(run.R); return snapshot().boss; },
    hitBoss: function (dmg) { if (!run || !run.boss) return null; hitBoss(run.R, run.boss, dmg == null ? 999999 : dmg); return { hp: Math.max(0, Math.round(run.boss.hp)), dead: !!run.boss.dead, victory: !!run.victory, stars: run.stars }; },
    forceDash: function () { var B = run && run.boss; if (!B) return null; B.state = 'dash'; B.dashT = 0.40; B.z = B.dashZ; B.x = num(run.R.squadX, 0); return true; },
    popState: function () { var act = null; try { act = popCur && popCur.querySelector ? popCur.querySelector('b').textContent : null; } catch (e) {} return { active: !!popCur, activeText: act, pending: popQ.length, queued: popQ.map(function (n) { try { return n.querySelector('b').textContent; } catch (e) { return ''; } }) }; },
    setPopMs: function (ms) { var n = Math.max(200, Math.floor(num(ms, LW_POP_MS))); LW_POP_MS = n; return n; },
    tick: tick
  }
};
V._lastRes = null;
root.LastWar = V;
try { root.CPL = root.CPL || {}; root.CPL.LASTWAR = V; } catch (e) {}

/* ================================================================ 12) 자동 설치 (즉시 + DOMContentLoaded + load + 짧은 재시도) */
try { install(); } catch (e) {}
try {
  var _doc = getDoc();
  if (_doc && _doc.addEventListener) {
    if (_doc.readyState === 'loading') _doc.addEventListener('DOMContentLoaded', function () { try { install(); } catch (e) {} });
  }
  if (root.addEventListener) root.addEventListener('load', function () { try { install(); } catch (e) {} });
} catch (e) {}
try {
  var _tries = 0;
  var _retry = function () {
    try {
      if (installedFlag || _tries++ >= 12) return;
      install();
      if (!installedFlag) setTimeout(_retry, 150);
    } catch (e) {}
  };
  if (!installedFlag) setTimeout(_retry, 0);
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);
