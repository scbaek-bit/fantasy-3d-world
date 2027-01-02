/* 🎮 v163 병렬 2 — 미니게임 5종 손맛·원작 리듬 심화 팩 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 1) 콤보/피버 손맛 마이크로 피드백 (window.JuicePack)
        · 미니게임 5종(오션 먹방! · 팡팡 러시! · 몬스터 웨이브! · 스위트 팡팡! · 타일 트리오!) 공통
        · 연속 득점 · 처치 · 매치 시 화면 외곽 은은한 골드/아쿠아 비네팅 펄스
            → opacity 전용 (중앙 60% 완전 투명 — 시야 방해 0)
        · 짧은 스케일 히트 피드백 → GPU transform 전용 (레이아웃 리플로우 0)
        · SfxJuice 안전 연동 (없거나 던져도 예외 0 · 스로틀/뮤트는 SfxJuice 가 그대로 존중)
   ■ 2) 오락실 원작 정석 리듬 가이드
        · 게임 시작 직후 1.6초 간결한 한 줄 미션 카드 — 상단 미니 배너로 자동 페이드아웃
        · 5종 문구: 오션 먹방! · 몬스터 웨이브! · 팡팡 러시! · 스위트 팡팡! · 타일 트리오!
        · 2D 스티커/방해 0 · pointer-events:none · HUD 스택(≤164px) 아래 전용 밴드(172px)
   ■ 3) 종료 직후 "한 판 더" 즉시 루프 피드백
        · 최고 기록(NEW BEST) 갱신 시 축하 팡파르(SfxJuice.bossKill) + NEW BEST 배지
        · 콤보/생존/처치 요약 칩을 결과 카드 안(.res-btns 앞)에 깔끔하게 표시
   ■ 4) 기능성 폰트 기호 0 (#68762 영구 규칙) — 모든 아이콘은 인라인 벡터 <svg> 만
   ■ 5) 기존 파일 무접촉 · 충돌 0 — 상태 게터/결과 표시 래핑(멱등 · 원본 반환 보존) + 자체 DOM 만 사용
        · SAVE_KEY / SAVE_VERSION / localStorage 무접촉
        · prefers-reduced-motion: 스케일 히트/전환/애니메이션 전부 정지
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 공개 API — window.JuicePack (별칭 CPL.JuicePack · CPL.V163JuicePack)
        boot(opts) · shutdown() · tick(now) · installCss(doc) · ensureDom() · attachHooks() · unhook()
        showMission(gameId) · hideMission() · missionFor(gameId)
        pulse(kind, opts) · registerHit(gameId, snap?, now?) · observe(gameId, state, now?)
        buildSummary(res, gameId) · decorateResult(card, res, gameId) · onResult(res, gameId)
        missionRect(vw, vh, safeTop) · hudReservedRect(vw, safeTop) · overlapArea(a, b)
        state() · stats() · reset() · _setClock(fn) · isReducedMotion()
   ■ CSS — js 가 <link id="v163-juice-pack-css"> 를 자동 주입 (index.html <link> 미추가 · ?v=168)
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var doc = root && root.document;
var VERSION = 163;
var NAME = 'JuicePack';
var STYLE_ID = 'v163-juice-pack-css';
var CSS_HREF = 'style-v163-juice-pack.css?v=168';

var GAME_IDS = ['aqua', 'rush', 'survival', 'match3', 'tileking'];

/* 손맛 상수 — 전부 이 파일 안에서만 쓰는 독립 값 */
var MISSION_MS = 1600;        /* 미션 카드 노출 시간 (1.6초) */
var TICK_MS = 110;            /* 폴링 주기 (틱) */
var COMBO_WINDOW_MS = 1400;   /* 이 시간 안의 연속 득점은 같은 콤보 체인 */
var PULSE_MS = 260;           /* 비네팅 opacity 감쇠 시간 */
var HIT_MS = 120;             /* 스케일 히트 피크 유지 */
var HIT_SCALE = 1.024;        /* 짧은 스케일 히트 배율 (은은하게) */
var VIG_BASE = 0.14;          /* 비네팅 기본 농도 */
var VIG_STEP = 0.016;         /* 콤보 1회당 추가 농도 */
var VIG_MAX = 0.42;           /* 비네팅 최대 농도 (초록/아쿠아 비네팅 과폭발 0) */
var OBS_GAP_MS = 45;          /* 같은 게임 상태 관찰 최소 간격 */
var STALE_MS = 420;           /* 상태 게터가 이 시간 동안 안 불리면 tick 이 대신 읽음 */
var HUD_STACK_BOTTOM = 164;   /* 상단 HUD(v59) 스택이 차지하는 최대 높이 (px, safe-area 아래) */
var MISSION_TOP = 172;        /* 미션 미니 배너 top (HUD 스택 + 8px 여유) */
var SFX_MILESTONES = [3, 5, 8, 12, 16, 20, 30, 50, 80];

/* 미션 카드 문구 — 오락실 원작 정석 리듬 가이드 (한 줄) */
var MISSIONS = {
  aqua:     { id: 'aqua',     title: '오션 먹방!',      text: '나보다 작은 먹이를 먹고 커지세요!' },
  rush:     { id: 'rush',     title: '팡팡 러시!',      text: '배럴을 깨고 분대를 키워 보스까지!' },
  survival: { id: 'survival', title: '몬스터 웨이브!',  text: '15분 버티고 최종 왕을 쓰러뜨리세요!' },
  match3:   { id: 'match3',   title: '스위트 팡팡!',    text: '목표 블록을 모아 3별 클리어!' },
  tileking: { id: 'tileking', title: '타일 트리오!',    text: '같은 타일 3개씩 트레이 넘치기 전에!' }
};

/* 인라인 벡터 SVG 아이콘 — 기능성 폰트 기호 0 (#68762) */
var ICON = {
  aqua:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12c3-4.5 8-6 12-4l5-3-1.5 7L20 17l-5-3c-4 2-9 .5-12-2z"/><circle cx="8" cy="11" r="1" fill="currentColor" stroke="none"/></svg>',
  rush:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 2.5L5 13.5h5.2L9.5 21.5 19 10h-5.4z"/></svg>',
  survival: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c3 3.6 5.5 6 5.5 9.6A5.5 5.5 0 0 1 12 18a5.5 5.5 0 0 1-5.5-5.4C6.5 10 8 8.4 9.3 6.6c.4 1.4.9 2.3 1.6 3 .3-2 .6-4.4 1.1-6.6z"/><path d="M12 21v-3"/></svg>',
  match3:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M8 12L4 8.5v7zM16 12l4 3.5v-7z"/></svg>',
  tileking: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="10" height="10" rx="2"/><rect x="10" y="10" width="10" height="10" rx="2"/></svg>',
  combo:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2.5L5.5 13H11L9.5 21.5 18.5 10H13z"/></svg>',
  time:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  score:    '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.6l-5.8 3.1 1.1-6.5L2.6 9.6l6.5-.9z"/></svg>',
  kills:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"/><path d="M17 4h3v3M7 4H4v3"/></svg>',
  squad:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M15.5 14.5a4.6 4.6 0 0 1 5 4.5"/></svg>',
  level:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  best:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4.5a2 2 0 0 0 2.5 4M17 6h2.5a2 2 0 0 1-2.5 4"/><path d="M12 14v4M8 21h8M9.5 18h5"/></svg>'
};

/* ---------------------------------------------------------------- 상태 */
function newSession(gid) {
  return { gid: gid || '', startAt: 0, hits: 0, kills: 0, eats: 0, maxCombo: 0, bestSquad: 0, levelups: 0, t: 0, score: 0, feverSeen: false };
}
var S = {
  booted: false, css: null, hooks: false, dom: false,
  layer: null, vigGold: null, vigAqua: null, hitEl: null, missionEl: null,
  game: null, round: 0,
  session: newSession(''),
  base: null, lastSnap: null, lastObsAt: -1e9, lastObsGid: '',
  feverWas: false, streak: 0, streakAt: -1e9,
  vig: { gold: { peak: 0, at: -1e9 }, aqua: { peak: 0, at: -1e9 } },
  hit: { on: false, until: 0, offAt: 0, n: 0 },
  mission: { gid: null, on: false, shownAt: 0, until: 0, count: 0, timer: null },
  result: { lastAt: 0, lastGid: '', count: 0 },
  stats: { starts: 0, missions: 0, hits: 0, pulses: 0, feverPulses: 0, sfxCalls: 0, sfxErrors: 0, newBests: 0, summaries: 0, errors: 0, wraps: 0 },
  wraps: [],
  timer: null
};
var _clock = null;

/* ---------------------------------------------------------------- 공용 헬퍼 */
function cplD() { return root.CPL = root.CPL || {}; }
function getW() { var d = cplD(); return d.W || (d.W = {}); }
function hasDOM() { return !!(doc && doc.createElement && doc.getElementById); }
function nowMs() {
  try { if (_clock) { var v = +_clock(); if (isFinite(v)) return v; } } catch (e) {}
  try { if (root.performance && typeof root.performance.now === 'function') return root.performance.now(); } catch (e) {}
  try { return Date.now(); } catch (e2) { return 0; }
}
function clamp(v, a, b) { v = +v; if (!isFinite(v)) v = a; return v < a ? a : (v > b ? b : v); }
function round3(v) { return Math.round((+v || 0) * 1000) / 1000; }
function toNum(v) { v = +v; return isFinite(v) ? v : 0; }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function fmtNum(n) {
  n = Math.round(toNum(n));
  var neg = n < 0; var s = String(Math.abs(n)); var out = '';
  while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
  return (neg ? '-' : '') + s + out;
}
function fmtClock(sec) {
  sec = Math.max(0, Math.floor(toNum(sec)));
  var m = Math.floor(sec / 60), s = sec % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}
function copyObj(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }

/* ---------------------------------------------------------------- CSS 주입 (index.html <link> 미추가) */
function installCss(d) {
  d = d || doc; if (!d) return null;
  var head = d.head || d.documentElement; if (!head) return null;
  var cur = d.getElementById ? d.getElementById(STYLE_ID) : null; if (cur) { S.css = cur; return cur; }
  var links = d.querySelectorAll ? d.querySelectorAll('link[href*="style-v163-juice-pack.css"]') : [];
  if (links && links.length) { try { links[0].id = STYLE_ID; } catch (e) {} S.css = links[0]; return links[0]; }
  if (!d.createElement) return null;
  var l = d.createElement('link');
  l.id = STYLE_ID; l.rel = 'stylesheet'; l.href = CSS_HREF;
  head.appendChild(l); S.css = l;
  return l;
}

/* ---------------------------------------------------------------- DOM 생성 — 레이어(장식) + 미션 배너 */
function ensureDom() {
  if (!hasDOM()) return false;
  if (S.layer && S.layer.parentNode && S.missionEl) return true;
  var host = doc.getElementById('arcadePlay') || doc.body || doc.documentElement;
  if (!host) return false;
  var layer = doc.getElementById('v163JpLayer');
  if (!layer) {
    layer = doc.createElement('div');
    layer.id = 'v163JpLayer'; layer.className = 'v163-jp-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<div class="v163-jp-vig v163-jp-vig-gold" id="v163JpVigGold" aria-hidden="true"></div>' +
      '<div class="v163-jp-vig v163-jp-vig-aqua" id="v163JpVigAqua" aria-hidden="true"></div>' +
      '<div class="v163-jp-hit" id="v163JpHit" aria-hidden="true"></div>';
    host.appendChild(layer);
  }
  var mis = doc.getElementById('v163JpMission');
  if (!mis) {
    mis = doc.createElement('div');
    mis.id = 'v163JpMission'; mis.className = 'v163-jp-mission';
    mis.setAttribute('role', 'status'); mis.setAttribute('aria-live', 'polite');
    host.appendChild(mis);
  }
  S.layer = layer;
  S.vigGold = doc.getElementById('v163JpVigGold');
  S.vigAqua = doc.getElementById('v163JpVigAqua');
  S.hitEl = doc.getElementById('v163JpHit');
  S.missionEl = mis;
  S.dom = !!(S.vigGold && S.vigAqua && S.hitEl && S.missionEl);
  return S.dom;
}

/* ---------------------------------------------------------------- 모션 · SFX */
function isReducedMotion() {
  try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}
function sfxCall(name, args) {
  try {
    var sj = root.SfxJuice || (cplD() && cplD().SfxJuice) || null;
    if (!sj || typeof sj[name] !== 'function') return false;
    S.stats.sfxCalls++;
    try { sj[name].apply(sj, args || []); return true; }
    catch (e2) { S.stats.sfxErrors++; return false; }
  } catch (e) { S.stats.sfxErrors++; return false; }
}

/* ---------------------------------------------------------------- 1) 비네팅(opacity 전용) · 히트 스케일(transform 전용) */
function paintVig(t) {
  if (t == null) t = nowMs();
  var keys = ['gold', 'aqua'];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i]; var v = S.vig[k]; var op = 0;
    if (v.peak > 0) {
      var u = (t - v.at) / PULSE_MS;
      if (!(u >= 0)) u = 0;
      if (u >= 1) { v.peak = 0; op = 0; } else op = v.peak * (1 - u);
    }
    var el = k === 'gold' ? S.vigGold : S.vigAqua;
    if (el && el.style) {
      var str = op > 0 ? String(round3(op)) : '0';
      if (el.style.opacity !== str) el.style.opacity = str;
    }
  }
}
function resetHit(t) {
  if (!S.hitEl || !S.hitEl.style) return;
  if (S.hit.on && t >= S.hit.until) {
    S.hit.on = false;
    try { S.hitEl.style.transform = 'scale(1)'; } catch (e) {}
    if (!S.hit.offAt) S.hit.offAt = t + 140;
  }
  if (S.hit.offAt && t >= S.hit.offAt) {
    S.hit.offAt = 0;
    try { S.hitEl.style.opacity = '0'; } catch (e) {}
  }
}
/* kind: 'gold' | 'aqua' · opts: { peak } */
function pulse(kind, opts) {
  try {
    kind = (kind === 'aqua') ? 'aqua' : 'gold';
    opts = opts || {};
    var t = (opts.now != null && isFinite(+opts.now)) ? +opts.now : nowMs();
    var peak = clamp(opts.peak == null ? VIG_BASE : opts.peak, 0.05, VIG_MAX);
    var v = S.vig[kind];
    v.at = t; v.peak = Math.max(v.peak || 0, peak);
    S.stats.pulses++;
    paintVig(t);
    if (S.hitEl && S.hitEl.style) {
      S.hit.n++;
      if (!isReducedMotion()) {
        S.hit.on = true; S.hit.until = t + HIT_MS; S.hit.offAt = 0;
        try { S.hitEl.style.transform = 'scale(' + round3(HIT_SCALE) + ')'; } catch (e) {}
        try { S.hitEl.style.opacity = '1'; } catch (e) {}
      }
    }
    return { kind: kind, peak: round3(v.peak), at: t };
  } catch (e) { S.stats.errors++; return null; }
}

/* ---------------------------------------------------------------- 2) 미션 배너 (1.6초 자동 페이드아웃) */
function missionFor(gid) {
  var m = MISSIONS[gid]; return m ? { id: m.id, title: m.title, text: m.text } : null;
}
function showMission(gid) {
  try {
    var m = MISSIONS[gid]; if (!m) return null;
    if (!S.dom) ensureDom();
    var el = S.missionEl; if (!el) return null;
    var t = nowMs();
    el.innerHTML = '<span class="v163-jp-m-ico" aria-hidden="true">' + (ICON[gid] || '') + '</span>' +
      '<b class="v163-jp-m-title">' + esc(m.title) + '</b>' +
      '<span class="v163-jp-m-txt">' + esc(m.text) + '</span>';
    try { el.setAttribute('data-game', gid); } catch (e) {}
    try { el.classList.add('on'); } catch (e2) {}
    S.mission.gid = gid; S.mission.on = true; S.mission.shownAt = t; S.mission.until = t + MISSION_MS;
    S.mission.count++; S.stats.missions++;
    if (S.mission.timer) { try { root.clearTimeout(S.mission.timer); } catch (e3) {} S.mission.timer = null; }
    var round = S.round;
    if (S.booted && !_clock && typeof root.setTimeout === 'function') {
      try {
        S.mission.timer = root.setTimeout(function () { S.mission.timer = null; if (S.round === round) hideMission(); }, MISSION_MS + 30);
      } catch (e4) {}
    }
    return el;
  } catch (e) { S.stats.errors++; return null; }
}
function hideMission() {
  try {
    var el = S.missionEl;
    if (el) {
      try { el.classList.remove('on'); } catch (e) {}
      try { if (el.removeAttribute) el.removeAttribute('data-game'); } catch (e2) {}
    }
    if (S.mission.timer) { try { root.clearTimeout(S.mission.timer); } catch (e3) {} S.mission.timer = null; }
    S.mission.on = false; S.mission.gid = null;
    return true;
  } catch (e) { S.stats.errors++; return false; }
}

/* ---------------------------------------------------------------- 3) 상태 → 손맛 신호 (5종 공통) */
function extract(gid, st) {
  if (!st || typeof st !== 'object') return null;
  if (gid === 'aqua') {
    if (st.active === false) return null;
    return { score: toNum(st.score), kills: toNum(st.eats), combo: toNum(st.combo), fever: !!(st.frenzy && st.frenzy.active), t: toNum(st.t), lv: toNum(st.lv) };
  }
  if (gid === 'rush') {
    return { score: toNum(st.score), kills: toNum(st.kills), combo: 0, fever: !!(st.od && st.od.on), squad: toNum(st.squad), bestSquad: toNum(st.bestSquad), progress: toNum(st.progress) };
  }
  if (gid === 'survival') {
    return { score: toNum(st.kills), kills: toNum(st.kills), combo: 0, fever: !!(st.fever && st.fever.on), levelups: toNum(st.levelups), t: toNum(st.t), lv: toNum(st.lvl) };
  }
  if (gid === 'match3') {
    if (st.active === false) return null;
    return { score: toNum(st.score), kills: 0, combo: toNum(st.combo), chain: toNum(st.chain), fever: toNum(st.feverT) > 0, t: 0 };
  }
  if (gid === 'tileking') {
    if (st.active === false) return null;
    return { score: toNum(st.score), kills: 0, combo: toNum(st.combo), fever: toNum(st.feverT) > 0, timeLeft: toNum(st.time), trayFree: st.trayFree };
  }
  return null;
}

function registerHit(gid, snap, at) {
  try {
    if (GAME_IDS.indexOf(gid) < 0) return 0;
    var t = (at != null && isFinite(+at)) ? +at : nowMs();
    S.stats.hits++;
    var ses = S.session;
    if (!ses || ses.gid !== gid) { ses = S.session = newSession(gid); }
    ses.hits++;
    if (t - S.streakAt <= COMBO_WINDOW_MS) S.streak++; else S.streak = 1;
    S.streakAt = t;
    var comboView = Math.max(S.streak, snap ? toNum(snap.combo) : 0);
    if (comboView > ses.maxCombo) ses.maxCombo = comboView;
    var fever = !!(snap && snap.fever);
    var weight = VIG_BASE + Math.min(12, Math.max(0, S.streak - 1)) * VIG_STEP + (fever ? 0.10 : 0);
    pulse(fever ? 'aqua' : 'gold', { peak: weight, now: t });
    if (SFX_MILESTONES.indexOf(S.streak) >= 0) sfxCall('combo', [Math.min(8, S.streak)]);
    return comboView;
  } catch (e) { S.stats.errors++; return 0; }
}

function observe(gid, st, at) {
  try {
    if (!S.game || S.game !== gid) return false;
    var snap = extract(gid, st); if (!snap) return false;
    var t = (at != null && isFinite(+at)) ? +at : nowMs();
    if (S.lastObsGid === gid && (t - S.lastObsAt) < OBS_GAP_MS) return false;
    S.lastObsAt = t; S.lastObsGid = gid; S.lastSnap = snap;
    var ses = S.session;
    if (!ses || ses.gid !== gid) { ses = S.session = newSession(gid); }
    if (snap.kills > ses.kills) ses.kills = snap.kills;
    if (snap.score > ses.score) ses.score = snap.score;
    if (snap.t > ses.t) ses.t = snap.t;
    if (snap.bestSquad > ses.bestSquad) ses.bestSquad = snap.bestSquad;
    if (snap.squad > ses.bestSquad) ses.bestSquad = snap.squad;
    if (snap.levelups > ses.levelups) ses.levelups = snap.levelups;
    var prev = S.base;
    S.base = snap;
    if (snap.fever && !S.feverWas) {
      S.feverWas = true; ses.feverSeen = true; S.stats.feverPulses++;
      pulse('aqua', { peak: Math.max(0.30, VIG_BASE + 0.12), now: t });
      sfxCall('crit');
    } else if (!snap.fever) {
      S.feverWas = false;
    }
    if (!prev) return true;
    var gain = 0;
    if (snap.score > prev.score) gain += (snap.score - prev.score);
    if (snap.kills > prev.kills) gain += (snap.kills - prev.kills);
    if (gain > 0) registerHit(gid, snap, t);
    return true;
  } catch (e) { S.stats.errors++; return false; }
}

/* ---------------------------------------------------------------- 게임 세션 */
function startSession(gid, src) {
  try {
    if (GAME_IDS.indexOf(gid) < 0) return false;
    var t = nowMs();
    S.round++;
    S.game = gid;
    S.session = newSession(gid); S.session.startAt = t;
    S.base = null; S.lastSnap = null; S.lastObsAt = -1e9; S.lastObsGid = '';
    S.feverWas = false; S.streak = 0; S.streakAt = -1e9;
    S.vig.gold.peak = 0; S.vig.aqua.peak = 0; paintVig(t);
    S.stats.starts++;
    if (!S.dom) ensureDom();
    showMission(gid);
    return true;
  } catch (e) { S.stats.errors++; return false; }
}
function endSession() {
  hideMission();
  S.game = null; S.base = null; S.lastSnap = null; S.lastObsGid = '';
  return true;
}
function detectGameFromDom() {
  if (!hasDOM()) return null;
  var ap = doc.getElementById('arcadePlay');
  if (!ap) { if (S.game) endSession(); return null; }
  var showing = false;
  try { showing = !!(ap.classList && ap.classList.contains('show')); } catch (e) {}
  var gid = showing && ap.getAttribute ? ap.getAttribute('data-game') : null;
  if (gid && GAME_IDS.indexOf(gid) >= 0) {
    if (S.game !== gid) startSession(gid, 'dom');
    return gid;
  }
  if (S.game) endSession();
  return null;
}

/* ---------------------------------------------------------------- 4) 종료 직후 요약 칩 · NEW BEST */
function buildSummary(res, gid) {
  res = res || {};
  var ses = (S.session && S.session.gid === gid) ? S.session : null;
  var score = Math.round(toNum(res.score));
  var chips = [];
  if (gid === 'aqua' || gid === 'match3' || gid === 'tileking') {
    var combo = Math.max(Math.round(toNum(res.maxCombo)), ses ? ses.maxCombo : 0);
    if (combo >= 2) chips.push({ ico: 'combo', label: '최고 콤보', val: String(combo) });
  }
  if (gid === 'aqua') {
    var sec = toNum(res.survival) || (ses ? ses.t : 0);
    if (sec > 0) chips.push({ ico: 'time', label: '생존', val: fmtClock(sec) });
    if (score > 0) chips.push({ ico: 'score', label: '점수', val: fmtNum(score) });
  } else if (gid === 'survival') {
    var kills = Math.max(score, ses ? ses.kills : 0);
    if (kills > 0) chips.push({ ico: 'kills', label: '처치', val: fmtNum(kills) });
    var t2 = ses ? ses.t : 0;
    if (t2 > 0) chips.push({ ico: 'time', label: '생존', val: fmtClock(t2) });
    if (ses && ses.levelups > 0) chips.push({ ico: 'level', label: '레벨업', val: String(ses.levelups) });
  } else if (gid === 'rush') {
    var sq = ses ? ses.bestSquad : 0;
    if (sq > 0) chips.push({ ico: 'squad', label: '최고 분대', val: String(sq) });
    if (ses && ses.kills > 0) chips.push({ ico: 'kills', label: '처치', val: fmtNum(ses.kills) });
    if (score > 0) chips.push({ ico: 'score', label: '점수', val: fmtNum(score) });
  } else if (gid === 'match3' || gid === 'tileking') {
    if (score > 0) chips.push({ ico: 'score', label: '점수', val: fmtNum(score) });
  }
  return chips.slice(0, 3);
}

function decorateResult(card, res, gid) {
  try {
    res = res || {};
    if (!card || !doc || !doc.createElement) return null;
    gid = gid || res.gameId || '';
    var isBest = !!res.newRecord;
    if (card.querySelector) {
      var oldS = card.querySelector('.v163-jp-sum'); if (oldS && oldS.parentNode) oldS.parentNode.removeChild(oldS);
      var oldB = card.querySelector('.v163-jp-best'); if (oldB && oldB.parentNode) oldB.parentNode.removeChild(oldB);
    }
    var btns = card.querySelector ? card.querySelector('.res-btns') : null;
    var anchor = (btns && btns.parentNode === card) ? btns : null;
    if (isBest) {
      var b = doc.createElement('div'); b.className = 'v163-jp-best';
      b.innerHTML = '<span class="v163-jp-sumi" aria-hidden="true">' + ICON.best + '</span>' +
        '<b>NEW BEST!</b><span class="v163-jp-best-sub">최고 기록 갱신!</span>';
      if (anchor) card.insertBefore(b, anchor); else card.appendChild(b);
      S.stats.newBests++;
      sfxCall('bossKill');
    }
    var chips = buildSummary(res, gid);
    if (chips.length) {
      var sum = doc.createElement('div'); sum.className = 'v163-jp-sum';
      sum.setAttribute('role', 'group'); sum.setAttribute('aria-label', '한 판 요약');
      for (var i = 0; i < chips.length; i++) {
        var c = chips[i]; var it = doc.createElement('span'); it.className = 'v163-jp-sumitem';
        it.innerHTML = '<i class="v163-jp-sumi" aria-hidden="true">' + (ICON[c.ico] || '') + '</i>' +
          '<em>' + esc(c.label) + '</em><b>' + esc(c.val) + '</b>';
        sum.appendChild(it);
      }
      if (anchor) card.insertBefore(sum, anchor); else card.appendChild(sum);
      S.stats.summaries++;
    }
    if (isBest && btns && btns.querySelector) {
      var ag = btns.querySelector('[data-res-again]');
      if (ag && ag.classList) { try { ag.classList.add('v163-jp-again'); } catch (e) {} }
    }
    S.result.lastAt = nowMs(); S.result.lastGid = gid; S.result.count++;
    return { isBest: isBest, chips: chips.length };
  } catch (e) { S.stats.errors++; return null; }
}

function onResult(res, gidArg) {
  try {
    if (!res || typeof res !== 'object') return null;
    var gid = res.gameId || gidArg || (S.session && S.session.gid) || '';
    var host = hasDOM() ? doc.getElementById('arcadeResult') : null;
    if (!host || !host.querySelector) return null;
    var card = host.querySelector('.res-card');
    if (!card) return null;
    return decorateResult(card, res, gid);
  } catch (e) { S.stats.errors++; return null; }
}

/* ---------------------------------------------------------------- 5) 기존 모듈 무접촉 래핑 (멱등 · 원본 반환 보존) */
function wrapMethod(host, key, after, marker) {
  try {
    if (!host) return false;
    var orig = host[key];
    if (typeof orig !== 'function') return false;
    marker = marker || '__v163Jp';
    if (orig[marker]) return false;
    var w = function () {
      var res = orig.apply(this, arguments);
      try { after(res, arguments); } catch (e) { S.stats.errors++; }
      return res;
    };
    try { Object.defineProperty(w, marker, { value: orig, configurable: true, writable: true }); }
    catch (e2) { try { w[marker] = orig; } catch (e3) {} }
    host[key] = w;
    S.wraps.push({ host: host, key: key, orig: orig, wrapped: w });
    S.stats.wraps++;
    return true;
  } catch (e) { S.stats.errors++; return false; }
}

/* 결과 정산 훅 — 아쿠아·매치3·타일 트리오는 newRecord 를 직접 세팅하지 않으므로,
   원본 호출 직전 bestScore 를 보관해 NEW BEST 를 5겜 공통으로 판정한다. */
function wrapArcadeResult() {
  try {
    var D = cplD(); var orig = D.arcadeResult;
    if (typeof orig !== 'function' || orig.__v163JpResult) return false;
    var w = function (gameId, resArg) {
      var prev = -1;
      try {
        var ag = (D.game && D.game.arcade && D.game.arcade.games) ? D.game.arcade.games[gameId] : null;
        if (ag && GAME_IDS.indexOf(gameId) >= 0) prev = toNum(ag.bestScore);
      } catch (e) {}
      var out = orig.apply(this, arguments);
      try {
        if (out && prev >= 0 && GAME_IDS.indexOf(gameId) >= 0) {
          var sc = Math.round(toNum(out.score != null ? out.score : (resArg && resArg.score)));
          var best = Math.max(prev, sc);
          var explicit = (resArg && typeof resArg.newRecord === 'boolean') ? resArg.newRecord : null;
          var flag;
          if (explicit != null) flag = explicit;
          else flag = (sc > 0 && sc > prev);
          if (out.newRecord == null) {
            out.newRecord = flag;
            if (out.bestScore == null) out.bestScore = (flag && resArg && resArg.bestScore != null) ? Math.round(toNum(resArg.bestScore)) : best;
          }
          if (resArg && resArg.newRecord == null && flag) { resArg.newRecord = true; resArg.bestScore = best; }
        }
      } catch (e2) {}
      return out;
    };
    try { Object.defineProperty(w, '__v163JpResult', { value: orig, configurable: true, writable: true }); }
    catch (e3) { try { w.__v163JpResult = orig; } catch (e4) {} }
    D.arcadeResult = w;
    S.wraps.push({ host: D, key: 'arcadeResult', orig: orig, wrapped: w });
    S.stats.wraps++;
    return true;
  } catch (e) { S.stats.errors++; return false; }
}

function attachHooks() {
  var W = getW(); var D = cplD();
  var any = false;
  any = wrapArcadeResult() || any;
  any = wrapMethod(W, 'aquaState', function (r) { try { observe('aqua', r); } catch (e) {} }) || any;
  any = wrapMethod(W, 'arcadeHud', function (r) {
    try { if (r && r.rush) observe('rush', r.rush); if (r && r.survival) observe('survival', r.survival); } catch (e) {}
  }) || any;
  any = wrapMethod(W, 'match3Hud', function (r) { try { observe('match3', r); } catch (e) {} }) || any;
  any = wrapMethod(W, 'match3State', function (r) { try { observe('match3', r); } catch (e) {} }) || any;
  any = wrapMethod(W, 'tileState', function (r) { try { observe('tileking', r); } catch (e) {} }) || any;
  var A = D.UI && D.UI.arcade;
  if (A) {
    any = wrapMethod(A, 'showGameUI', function (res, args) {
      try {
        var gid = args && args[0];
        if (gid && GAME_IDS.indexOf(gid) >= 0) startSession(gid, 'showGameUI');
        else if (S.game) endSession();
      } catch (e) {}
    }, '__v163JpUi') || any;
    any = wrapMethod(A, 'showResult', function (res, args) {
      try { onResult(args && args[0], args && args[1]); } catch (e) {}
    }, '__v163JpUi') || any;
  }
  if (any) S.hooks = true;
  return any;
}

function unhook() {
  for (var i = S.wraps.length - 1; i >= 0; i--) {
    try { S.wraps[i].host[S.wraps[i].key] = S.wraps[i].orig; } catch (e) {}
  }
  S.wraps.length = 0;
  S.hooks = false;
  return true;
}

/* ---------------------------------------------------------------- 6) 기하 — 겹침 0 검증용 순수 계산 */
function missionRect(vw, vh, safeTop) {
  vw = +vw || 390; vh = +vh || 844; safeTop = Math.max(0, +safeTop || 0);
  var w = Math.min(vw - 20, 344);
  var h = 34;
  var left = Math.round((vw - w) / 2);
  var top = Math.round(safeTop + MISSION_TOP);
  return { left: left, top: top, width: w, height: h, right: left + w, bottom: top + h };
}
function hudReservedRect(vw, safeTop) {
  vw = +vw || 390; safeTop = Math.max(0, +safeTop || 0);
  return { left: 0, top: safeTop, width: vw, height: HUD_STACK_BOTTOM, right: vw, bottom: safeTop + HUD_STACK_BOTTOM };
}
function overlapArea(a, b) {
  if (!a || !b) return 0;
  var ow = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  var oh = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return (ow > 0 && oh > 0) ? +(ow * oh).toFixed(1) : 0;
}

/* ---------------------------------------------------------------- 7) tick · boot · shutdown */
function fallbackRead(gid, t) {
  try {
    var W = getW();
    if (gid === 'aqua' && typeof W.aquaState === 'function') {
      var a = W.aquaState(); if (!W.aquaState.__v163Jp) observe('aqua', a, t);
    } else if ((gid === 'rush' || gid === 'survival') && typeof W.arcadeHud === 'function') {
      var h = W.arcadeHud(); if (h && h[gid] && !W.arcadeHud.__v163Jp) observe(gid, h[gid], t);
    } else if (gid === 'match3') {
      var m = (typeof W.match3Hud === 'function') ? W.match3Hud() : (typeof W.match3State === 'function' ? W.match3State() : null);
      if (m && !(W.match3Hud && W.match3Hud.__v163Jp) && !(W.match3State && W.match3State.__v163Jp)) observe('match3', m, t);
    } else if (gid === 'tileking' && typeof W.tileState === 'function') {
      var tk = W.tileState(); if (!W.tileState.__v163Jp) observe('tileking', tk, t);
    }
  } catch (e) { S.stats.errors++; }
}

function tick(tArg) {
  try {
    var t = (tArg != null && isFinite(+tArg)) ? +tArg : nowMs();
    /* 늦게 정의되는 래퍼(로드 순서 변동) 대비 — 1초마다 멱등 재부착 시도 */
    S._hookTick = (S._hookTick || 0) + 1;
    if (S._hookTick % 10 === 0 && S.booted) { try { attachHooks(); } catch (e0) {} }
    try { detectGameFromDom(); } catch (e) { S.stats.errors++; }
    if (S.mission.on && t >= S.mission.until) hideMission();
    paintVig(t);
    resetHit(t);
    var resultOpen = false;
    try { var rEl = hasDOM() ? doc.getElementById('arcadeResult') : null; resultOpen = !!(rEl && rEl.classList && rEl.classList.contains('show')); } catch (e2) {}
    if (!resultOpen && S.game && GAME_IDS.indexOf(S.game) >= 0 && (t - S.lastObsAt) > STALE_MS) fallbackRead(S.game, t);
  } catch (e) { S.stats.errors++; }
  return api;
}

function boot(opts) {
  if (S.booted || !doc) return api;
  opts = opts || {};
  installCss(doc);
  ensureDom();
  attachHooks();
  S.booted = true;
  try { detectGameFromDom(); } catch (e) {}
  if (!opts.noTimer) {
    try { if (!S.timer && typeof root.setInterval === 'function') S.timer = root.setInterval(function () { tick(); }, TICK_MS); } catch (e2) {}
  }
  return api;
}

function shutdown() {
  if (S.timer) { try { root.clearInterval(S.timer); } catch (e) {} S.timer = null; }
  hideMission();
  unhook();
  S.booted = false;
  return true;
}

function reset() {
  S.streak = 0; S.streakAt = -1e9; S.feverWas = false;
  S.base = null; S.lastSnap = null; S.lastObsAt = -1e9; S.lastObsGid = '';
  S.vig.gold.peak = 0; S.vig.aqua.peak = 0; S.vig.gold.at = -1e9; S.vig.aqua.at = -1e9;
  S.hit.on = false; S.hit.until = 0; S.hit.offAt = 0; S.hit.n = 0;
  S.session = newSession(S.game || '');
  paintVig(0); resetHit(1e15);
  return true;
}

function stateSnap() {
  var ses = S.session;
  return {
    version: VERSION, name: NAME, booted: S.booted, game: S.game, round: S.round,
    session: { gid: ses.gid, hits: ses.hits, maxCombo: ses.maxCombo, kills: ses.kills, t: round3(ses.t), bestSquad: ses.bestSquad, levelups: ses.levelups, score: ses.score },
    streak: S.streak,
    vig: { gold: round3(S.vig.gold.peak), aqua: round3(S.vig.aqua.peak) },
    hit: { on: S.hit.on, n: S.hit.n },
    mission: { gid: S.mission.gid, on: S.mission.on, until: S.mission.until, count: S.mission.count },
    result: { count: S.result.count, lastGid: S.result.lastGid },
    stats: copyObj(S.stats)
  };
}
function statsSnap() { return copyObj(S.stats); }

var api = {
  version: VERSION, name: NAME,
  STYLE_ID: STYLE_ID, CSS_HREF: CSS_HREF,
  GAME_IDS: GAME_IDS.slice(), MISSIONS: MISSIONS, ICON: ICON,
  MISSION_MS: MISSION_MS, TICK_MS: TICK_MS, COMBO_WINDOW_MS: COMBO_WINDOW_MS, PULSE_MS: PULSE_MS, HIT_MS: HIT_MS, HIT_SCALE: HIT_SCALE,
  VIG_BASE: VIG_BASE, VIG_STEP: VIG_STEP, VIG_MAX: VIG_MAX, SFX_MILESTONES: SFX_MILESTONES.slice(),
  HUD_STACK_BOTTOM: HUD_STACK_BOTTOM, MISSION_TOP: MISSION_TOP,
  installCss: installCss, ensureDom: ensureDom,
  missionFor: missionFor, showMission: showMission, hideMission: hideMission,
  pulse: pulse, registerHit: registerHit, observe: observe, extract: extract,
  startSession: startSession, endSession: endSession, detectGameFromDom: detectGameFromDom,
  buildSummary: buildSummary, decorateResult: decorateResult, onResult: onResult,
  attachHooks: attachHooks, unhook: unhook,
  missionRect: missionRect, hudReservedRect: hudReservedRect, overlapArea: overlapArea,
  tick: tick, boot: boot, shutdown: shutdown, reset: reset,
  state: stateSnap, stats: statsSnap,
  isReducedMotion: isReducedMotion,
  _setClock: function (fn) { _clock = (typeof fn === 'function') ? fn : null; return !!_clock; },
  _state: S
};

try {
  if (root) {
    root.JuicePack = api;
    var D = cplD();
    D.JuicePack = api; D.V163JuicePack = api;
    if (doc && !root.__CPL_V163_NO_AUTOBOOT) {
      if (doc.readyState === 'loading' && typeof root.addEventListener === 'function') {
        root.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
      } else boot();
    }
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);
