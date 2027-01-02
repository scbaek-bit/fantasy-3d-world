/* 🏠 큐브 펫 랜드 v152 병렬 9 — 마이홈 놀러 가기 · 하트 · 간식 선물 · 방명록 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   ■ 무엇을 — 「마이홈 8채」 집 문 앞에 다가가면 웜크림/딥틸 컨텍스트 버튼이 뜨고, 누르면 방문 미니 모달이 열린다.
        · 내 집   : 집 이름 · 한 줄 인사말 편집 / 문패 보석 · 지붕 색 선택 / 오늘 방문 기록
        · 친구·주민 집 : 하트(좋아요 +1 · 하루 1회/집) / 간식 선물(서로 코인 · 우정 보너스) / 한 줄 방명록
        · 빈 집   : 안내만 표시 (하트 · 선물 · 방명록 잠금)
   ■ 연동
        · window.VillageExpand.nearestPlot(x, z, r=3.4) — 있으면 그대로 사용(집 좌표·주민은 VillageExpand 이 정답).
          없거나 예외가 나면 모듈 내장 8채 좌표(PLOT_DEFS · VillageExpand 과 동일 값)로 안전 폴백한다.
        · window.SfxJuice — uiClick · cafeBell · upgrade (없으면 무해 no-op · try/catch).
        · 세이브: SAVE_KEY/SAVE_VERSION 불변 — D.game.myhome 하위 키에 저장(구 세이브 자동 호환).
          D.defaultGame · D.load · D.reset 를 안전 래핑해 myhome 기본값을 보장한다(기존 동작 그대로).
   ■ 60fps — 필드 updateField 를 감싸 0.08초 스로틀 근접 판정 1회(1e-4 ms 수준) · DOM 갱신은 근접 집이 바뀔 때만.
            모달은 게임 공용 .v9-modal(.open) → worldBlocked() 가 뒤쪽 3D rAF 를 자동 스킵.
   ■ 0px² — 컨텍스트 버튼 우하단 고정(right 8 · bottom clamp(302, 100vh-356, 356)) · #btnContext.show 동시 표시 시
            48px 위로(:has + 실행 가드 placeButton) · #poke --guide-clearance 424/478px.
   ■ 공개 API — window.MyHomeVisit (별칭 CPL.MyHomeVisit · CPL.V152MyHomeVisit)
        open(target) · close() · isOpen() · probe(x, z) · update(dt) · nearestAt(x, z, r)
        getView(target) · plotList() · like(target) · gift(target) · addNote(target, text)
        saveHome(target, { name, greeting }) · setColors(target, { roof, gem }) · recordVisit(target)
        ctxLabelFor(hit) · placeButton() · overlapArea(a, b) · boot() · ensureDom() · installCss()
        stats() · defaultMyHome() · ensureMyHome() · setToday(day) · _state
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 152;
var NAME = 'MyHomeVisit';
var STYLE_ID = 'v152-myhome-visit-css';
var CSS_HREF = 'style-v152-myhome-visit.css?v=173';

var VISIT_RADIUS = 3.4;
var MAX_NAME = 14;
var MAX_GREETING = 40;
var MAX_NOTE = 40;
var MAX_NOTES = 10;
var MAX_LOG = 12;
var LOG_CAP = 24;
var GIFT_COIN = 10;
var GIFT_FRIENDSHIP = 2;
var GIFT_HOUSE_COIN = 10;
var LIKE_DAILY = 1;          /* 하루 1회/집 */
var GIFT_DAILY = 1;          /* 하루 1회/집 */

/* ================================================================ 0) 에셋 (기존 치비 게임 아이콘 · 고객 펫 초상) */
var ICON_HOME  = 'assets/icons/chibi/128/home_plaza.png';
var ICON_HEART = 'assets/icons/chibi/128/heart_hp.png';
var ICON_GIFT  = 'assets/icons/chibi/128/gift_box.png';
var ICON_SNACK = 'assets/icons/chibi/128/snack.png';
var ICON_BOOK  = 'assets/icons/chibi/128/book_dex.png';
var PET_ART = {
  dog: 'dog_happy.webp', cat: 'cat_happy.webp', bunny: 'rabbit_happy.webp', rabbit: 'rabbit_happy.webp',
  chick: 'chick_happy.webp', pig: 'pig_happy.webp', fox: 'fox_happy.webp', penguin: 'penguin_happy.webp'
};

/* ================================================================ 1) 집 터 8채 — VillageExpand.PLOT_DEFS 와 1:1 (폴백용 사본) */
var PLOT_DEFS = [
  { id: 'home-1', ko: '해님 언덕',   x: 41,    z: 10.5,  wall: 0xFFF1D6, roof: 0xD9534F, accent: 0xFFD45E },
  { id: 'home-2', ko: '꽃바람 언덕', x: 15,    z: 26,    wall: 0xFFE4D2, roof: 0x2E9E8F, accent: 0xFF9A5C },
  { id: 'home-3', ko: '노을 언덕',   x: 12.2,  z: 39.4,  wall: 0xE6F0FF, roof: 0x3F6FB5, accent: 0x8FD3FF },
  { id: 'home-4', ko: '달빛 언덕',   x: -5.6,  z: 41,    wall: 0xF0E8FF, roof: 0x6B4FA8, accent: 0xC8A2FF },
  { id: 'home-5', ko: '솔바람 언덕', x: -23,   z: 13,    wall: 0xE8F5E0, roof: 0x3E8E5A, accent: 0x9BE07A },
  { id: 'home-6', ko: '별빛 언덕',   x: -38.7, z: 11.7,  wall: 0xFFF3D8, roof: 0xE08A2E, accent: 0xFFD45E },
  { id: 'home-7', ko: '이끼 언덕',   x: -18,   z: -33,   wall: 0xE9F7F2, roof: 0xB5527A, accent: 0xFF7FA8 },
  { id: 'home-8', ko: '구름 언덕',   x: 26,    z: -5,    wall: 0xE4F4FF, roof: 0x4A9AC7, accent: 0x63C7F5 }
];
var VILLAGERS = [
  { name: '몽글이', pet: 'dog',   ko: '강아지' },
  { name: '달이',   pet: 'cat',   ko: '고양이' },
  { name: '보리',   pet: 'bunny', ko: '토끼' }
];

/* 지붕 · 문패 보석 팔레트 (앞의 8색은 8채 기본 테마색) */
var ROOF_COLORS = ['#D9534F', '#2E9E8F', '#3F6FB5', '#6B4FA8', '#3E8E5A', '#E08A2E', '#B5527A', '#4A9AC7'];
var GEM_COLORS  = ['#FFD45E', '#FF9A5C', '#8FD3FF', '#C8A2FF', '#9BE07A', '#FF7FA8', '#63C7F5', '#FFF1D6'];

var KIND_KO = { me: '내 집', peer: '친구 집', villager: '마을 주민', empty: '빈 집' };

/* 인라인 SVG — 컨텍스트 버튼 쉐브론 / 모달 닫기 ✕ (아이콘 본체는 치비 PNG) */
var CTX_ICON = '<span class="v152mh-ctx-ico" aria-hidden="true"><img src="' + ICON_HOME + '" alt="" draggable="false"></span>';
var CTX_CHEV = '<span class="v152mh-ctx-chev" aria-hidden="true"><svg viewBox="0 0 12 12" focusable="false">' +
  '<path d="M4 2.2L7.8 6 4 9.8" fill="none" stroke="#0D7A70" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
var X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
  '<path d="M6.2 6.2l11.6 11.6M17.8 6.2L6.2 17.8" fill="none" stroke="#0D7A70" stroke-width="3" stroke-linecap="round"/></svg>';

var MODAL_HTML =
  '<div class="v152mh-card" role="dialog" aria-modal="true" aria-labelledby="v152mhTitle">' +
    '<div class="v152mh-head">' +
      '<span class="v152mh-head-ico" aria-hidden="true"><img src="' + ICON_HOME + '" alt="" draggable="false"></span>' +
      '<b class="v152mh-title" id="v152mhTitle">우리 집</b>' +
      '<button type="button" class="v152mh-x" id="v152mhClose" data-v152mh-act="close" aria-label="닫기">' + X_SVG + '</button>' +
    '</div>' +
    '<div class="v152mh-body" id="v152mhBody"></div>' +
  '</div>';

/* ================================================================ 2) 상태 · 순수 헬퍼 */
var state = {
  booted: false, css: false, dom: false,
  ctxBtn: null, modal: null, bodyEl: null, titleEl: null,
  near: null, openId: null, draft: {}, flash: null,
  acc: 0, probes: 0, opens: 0, closes: 0, likes: 0, gifts: 0, notes: 0, saves: 0, colorPicks: 0, visits: 0, nudges: 0,
  dayOverride: null
};

function _num(v, d) { v = +v; return isFinite(v) ? v : d; }
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function toHex(n) { return '#' + ('000000' + ((n >>> 0) & 0xFFFFFF).toString(16)).slice(-6).toUpperCase(); }
function colorHex(v, def) {
  if (typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v)) return v.toUpperCase();
  if (typeof v === 'number' && isFinite(v)) return toHex(v);
  return def;
}
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function cleanText(raw, max) {
  var s = String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (max && s.length > max) s = Array.from ? Array.from(s).slice(0, max).join('') : s.slice(0, max);
  return s;
}
function hashStr(s) {
  var h = 5381; s = String(s);
  for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h >>> 0;
}
function today() {
  if (state.dayOverride) return String(state.dayOverride);
  var d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
function nowHM() { var d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
function isLightHex(hex) {
  var s = String(hex || '').replace('#', '');
  if (s.length !== 6) return false;
  var r = parseInt(s.slice(0, 2), 16) / 255, g = parseInt(s.slice(2, 4), 16) / 255, b = parseInt(s.slice(4, 6), 16) / 255;
  function lin(c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  var L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return L > 0.45;
}
function swCheck(hex) {
  return '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.2 8.4l3 3 6.6-7" fill="none" stroke="' +
    (isLightHex(hex) ? '#0D7A70' : '#FFFFFF') + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function cpl() { return root.CPL || D; }
function G() {
  try { var c = root.CPL; var g = c && c.game; return (g && typeof g === 'object') ? g : null; }
  catch (e) { return null; }
}
function petArtUrl(pet) {
  var f = pet ? PET_ART[pet] : null;
  return f ? ('assets/artpack/customers/' + f) : ICON_HOME;
}
function sfx(name) {
  try {
    var S = root.SfxJuice || (root.CPL && root.CPL.SfxJuice) || null;
    if (S && typeof S[name] === 'function') { S[name](); return true; }
  } catch (e) {}
  return false;
}
function save() {
  try { var c = root.CPL; if (c && typeof c.save === 'function') return c.save() !== false; } catch (e) {}
  return false;
}

/* ================================================================ 3) 세이브 — D.game.myhome (SAVE_KEY/SAVE_VERSION 불변) */
function defaultMyHome() { return { v: 1, day: '', plots: {} }; }

function ensureMyHome() {
  var g = G(); if (!g) return null;
  if (!g.myhome || typeof g.myhome !== 'object' || Array.isArray(g.myhome)) g.myhome = defaultMyHome();
  var m = g.myhome;
  if (typeof m.v !== 'number') m.v = 1;
  if (!m.plots || typeof m.plots !== 'object' || Array.isArray(m.plots)) m.plots = {};
  if (typeof m.day !== 'string') m.day = '';
  return m;
}
function store(create) {
  var g = G(); if (!g) return null;
  if (!g.myhome || typeof g.myhome !== 'object' || Array.isArray(g.myhome)) {
    if (!create) return null;
    g.myhome = defaultMyHome();
  }
  var m = g.myhome;
  if (!m.plots || typeof m.plots !== 'object' || Array.isArray(m.plots)) {
    if (!create) return null;
    m.plots = {};
  }
  return m;
}
function rec(plotId, create) {
  if (!plotId) return null;
  var s = String(plotId);
  if (s === '__proto__' || s === 'constructor' || s === 'prototype') return null;
  var m = store(!!create); if (!m) return null;
  if (!Object.prototype.hasOwnProperty.call(m.plots, s)) {
    if (!create) return null;
    m.plots[s] = {};
  }
  var r = m.plots[s];
  if (!r || typeof r !== 'object' || Array.isArray(r)) {
    if (!create) return null;
    r = {}; m.plots[s] = r;
  }
  return r;
}

/* D.defaultGame · D.load · D.reset 래핑 — 새 키(myhome)만 얹고 기존 동작·키는 그대로 */
function wrapSaveModel() {
  var c = root.CPL; if (!c) return false;
  var changed = false;
  if (typeof c.defaultGame === 'function' && !c.defaultGame.__v152mh) {
    var odg = c.defaultGame;
    var wdg = function () {
      var g = odg.apply(this, arguments);
      try { if (g && typeof g === 'object' && !g.myhome) g.myhome = defaultMyHome(); } catch (e) {}
      return g;
    };
    wdg.__v152mh = true; wdg.__v152mhOrig = odg;
    c.defaultGame = wdg; changed = true;
  }
  if (typeof c.load === 'function' && !c.load.__v152mh) {
    var old = c.load;
    var wld = function () {
      var ok = false;
      try { ok = old.apply(this, arguments); } catch (e) {}
      try { ensureMyHome(); } catch (e2) {}
      return ok;
    };
    wld.__v152mh = true; wld.__v152mhOrig = old;
    c.load = wld; changed = true;
  }
  if (typeof c.reset === 'function' && !c.reset.__v152mh) {
    var oreset = c.reset;
    var wreset = function () {
      var r = oreset.apply(this, arguments);
      try { ensureMyHome(); } catch (e) {}
      return r;
    };
    wreset.__v152mh = true; wreset.__v152mhOrig = oreset;
    c.reset = wreset; changed = true;
  }
  try { ensureMyHome(); } catch (e) {}
  return changed;
}

/* ================================================================ 4) 플레이어 · 집 목록 · 근접 판정 */
function myProfile() {
  var g = G();
  var name = (g && typeof g.playerName === 'string') ? cleanText(g.playerName, 10) : '';
  if (!name) name = '큐비';
  var pet = 'dog', petKo = '강아지';
  try {
    var pets = (root.CPL && root.CPL.PETS) || null;
    var party = (g && Array.isArray(g.party)) ? g.party : [];
    var cap = (g && Array.isArray(g.captured)) ? g.captured : [];
    var uid = party[0], ent = null;
    for (var i = 0; i < cap.length; i++) if (cap[i] && cap[i].uid === uid) { ent = cap[i]; break; }
    if (!ent && cap.length) ent = cap[0];
    if (ent && ent.key) {
      pet = ent.key;
      if (pets && pets[pet] && pets[pet].ko) petKo = pets[pet].ko;
    }
  } catch (e) {}
  return { name: name, pet: pet, petKo: petKo };
}

function doorOf(x, z) {
  /* VillageExpand.computePlotFrame 과 같은 식: yaw = atan2(-x, -z) · 문 = 중심 + rotXZ(0, 1.45, yaw) */
  x = _num(x, 0); z = _num(z, 0);
  var r = Math.hypot(x, z) || 1;
  return { x: +(x - 1.45 * x / r).toFixed(3), z: +(z - 1.45 * z / r).toFixed(3) };
}

function getVE() {
  try {
    var ve = root.VillageExpand || (root.CPL && root.CPL.VillageExpand) || null;
    if (!ve || typeof ve !== 'object') return null;
    if (Array.isArray(ve.plots) && ve.plots.length) return ve;
    if (typeof ve.nearestPlot === 'function') return ve;
  } catch (e) {}
  return null;
}

function toPlot(p, i) {
  if (!p || typeof p !== 'object') return null;
  var res = (p.resident && typeof p.resident === 'object') ? p.resident : null;
  var kind = (res && res.kind) ? res.kind : (p.kind || 'empty');
  var idx = (p.index != null && isFinite(p.index)) ? (p.index | 0) : i;
  var id = p.id ? String(p.id) : ('home-' + (idx + 1));
  var nm = res ? (res.name || '') : (p.name || '');
  return {
    index: idx, id: id, ko: p.ko || '',
    x: _num(p.x, 0), z: _num(p.z, 0),
    wall: p.wall, roof: p.roof, accent: p.accent,
    resident: res, kind: kind, name: nm
  };
}

function fallbackPlots() {
  var me = myProfile();
  var out = [];
  for (var i = 0; i < PLOT_DEFS.length; i++) {
    var d = PLOT_DEFS[i];
    var door = doorOf(d.x, d.z);
    var res, kind;
    if (i === 0) {
      kind = 'me';
      res = { kind: 'me', id: 'me', name: me.name, pet: me.pet, petKo: me.petKo, label: '내 집' };
    } else if (i <= VILLAGERS.length) {
      var v = VILLAGERS[i - 1];
      kind = 'villager';
      res = { kind: 'villager', id: 'villager-' + (i - 1), name: v.name, pet: v.pet, petKo: v.ko, label: '마을 주민' };
    } else {
      kind = 'empty';
      res = { kind: 'empty', id: null, name: '빈 집', pet: null, petKo: '', label: '이사 오세요!' };
    }
    out.push({
      index: i, id: d.id, ko: d.ko, x: d.x, z: d.z,
      door: door, gate: { x: d.x, z: d.z },
      wall: d.wall, roof: d.roof, accent: d.accent,
      resident: res, kind: kind, name: res.name
    });
  }
  return out;
}

function currentPlots() {
  var VE = getVE();
  if (VE && Array.isArray(VE.plots) && VE.plots.length) {
    var out = [];
    for (var i = 0; i < VE.plots.length; i++) { var q = toPlot(VE.plots[i], i); if (q) out.push(q); }
    if (out.length) return out;
  }
  return fallbackPlots();
}

function plotAt(target) {
  if (target == null) return null;
  var list = currentPlots();
  if (typeof target === 'number' && isFinite(target)) {
    var i = Math.floor(target);
    return (i >= 0 && i < list.length) ? list[i] : null;
  }
  if (typeof target === 'object') {
    if (target.id != null) return plotAt(String(target.id));
    if (target.index != null) return plotAt(target.index);
    return null;
  }
  var s = String(target);
  for (var k = 0; k < list.length; k++) if (list[k].id === s) return list[k];
  return null;
}

function nearestFallback(x, z, lim) {
  var list = fallbackPlots();
  var best = null, bd = Infinity;
  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    var d = Math.hypot(x - p.door.x, z - p.door.z);
    if (d < bd) { bd = d; best = p; }
  }
  if (!best || bd > lim) return null;
  return {
    index: best.index, id: best.id, ko: best.ko, dist: +bd.toFixed(3),
    kind: best.kind, name: best.name,
    doorX: best.door.x, doorZ: best.door.z, source: 'fallback'
  };
}

function nearestAt(x, z, r) {
  x = _num(x, 0); z = _num(z, 0);
  var lim = (r == null) ? VISIT_RADIUS : +r;
  if (!isFinite(lim)) lim = VISIT_RADIUS;
  if (lim < 0) lim = Infinity;
  var VE = getVE();
  if (VE && typeof VE.nearestPlot === 'function') {
    try {
      var h = VE.nearestPlot(x, z, lim);
      if (h && h.id != null && h.index != null) {
        return {
          index: h.index, id: String(h.id), ko: h.ko || '',
          dist: +_num(h.dist, 0).toFixed(3),
          kind: h.kind || 'empty', name: h.name || '',
          doorX: h.doorX, doorZ: h.doorZ, source: 'village'
        };
      }
      if (h === null || h === undefined) return null;   /* VillageExpand 이 "근처 없음" 이라고 답함 */
    } catch (e) { /* 예외 → 내장 좌표 폴백 */ }
  }
  return nearestFallback(x, z, lim);
}

/* ================================================================ 5) 방문 뷰 모델 */
function baseLikes(p, kind) {
  if (kind === 'peer') return 1;
  if (kind === 'villager') return 3 + ((p.index | 0) % 3);
  return 0;
}
function defaultGreeting(kind, p) {
  if (kind === 'me') return '우리 집에 놀러 와 주셔서 고마워요!';
  if (kind === 'peer') return '함께 노는 시간이 제일 좋아요!';
  if (kind === 'villager') return '따뜻한 차 한 잔 대접할게요!';
  return '아직 주인이 없는 집이에요';
}
function simVisitors(id, day, kind) {
  if (!kind || kind === 'empty' || kind === 'me') return 0;
  return 1 + (hashStr(String(id) + '|' + day + '|v') % 5);
}
function simTime(id, day, i) {
  var h = hashStr(String(id) + '|' + day + '|t|' + i);
  var m = 9 * 60 + (h % (12 * 60));
  return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
}
function ensureOwnDay(p, r, day) {
  if (!r.receivedVisits || typeof r.receivedVisits !== 'object' || Array.isArray(r.receivedVisits)) r.receivedVisits = {};
  if (!Array.isArray(r.log)) r.log = [];
  if (r.receivedVisits[day] == null) {
    var n = 1 + (hashStr(String(p.id) + '|' + day + '|own') % 4);
    var made = [];
    for (var i = 0; i < n; i++) {
      var vg = VILLAGERS[i % VILLAGERS.length];
      made.push({ day: day, t: simTime(p.id, day, i), who: vg.name, text: vg.name + '님이 다녀갔어요' });
    }
    r.log = made.concat(r.log);
    if (r.log.length > LOG_CAP) r.log.length = LOG_CAP;
    r.receivedVisits[day] = n;
  }
  return Math.max(0, r.receivedVisits[day] | 0);
}
function normLog(arr, day) {
  var out = [];
  if (!Array.isArray(arr)) return out;
  for (var i = 0; i < arr.length && out.length < MAX_LOG; i++) {
    var e = arr[i]; if (!e || typeof e !== 'object') continue;
    if (day && e.day !== day) continue;
    var tx = cleanText(e.text, 60);
    if (!tx) continue;
    out.push({ day: cleanText(e.day, 10), t: cleanText(e.t, 5), who: cleanText(e.who, 12), text: tx });
  }
  return out;
}
function normNotes(arr) {
  var out = [];
  if (!Array.isArray(arr)) return out;
  for (var i = 0; i < arr.length && out.length < MAX_NOTES; i++) {
    var e = arr[i]; if (!e || typeof e !== 'object') continue;
    var tx = cleanText(e.text, MAX_NOTE);
    if (!tx) continue;
    out.push({ from: cleanText(e.from, 12) || '친구', text: tx, day: cleanText(e.day, 10), t: cleanText(e.t, 5) });
  }
  return out;
}

function getView(target) {
  var p = plotAt(target); if (!p) return null;
  var day = today();
  var kind = p.kind || 'empty';
  var r = rec(p.id, false);
  var owner = (p.resident && p.resident.name) ? String(p.resident.name) : (p.name || '');
  if (kind === 'empty') owner = '';
  var defName = p.ko || '우리 집';
  var nm = (r && typeof r.name === 'string') ? cleanText(r.name, MAX_NAME) : '';
  if (!nm) nm = defName;
  if (kind === 'empty') nm = defName;
  var greet = (r && typeof r.greeting === 'string') ? cleanText(r.greeting, MAX_GREETING) : '';
  if (!greet) greet = defaultGreeting(kind, p);
  var roof = (r && ROOF_COLORS.indexOf(r.roof) >= 0) ? r.roof : colorHex(p.roof, ROOF_COLORS[0]);
  if (ROOF_COLORS.indexOf(roof) < 0) roof = ROOF_COLORS[0];
  var gem = (r && GEM_COLORS.indexOf(r.gem) >= 0) ? r.gem : colorHex(p.accent, GEM_COLORS[0]);
  if (GEM_COLORS.indexOf(gem) < 0) gem = GEM_COLORS[0];
  var likes = (r && isFinite(r.likes)) ? Math.max(0, Math.floor(r.likes)) : baseLikes(p, kind);
  var likedToday = !!(r && r.likedDay === day);
  var giftedToday = !!(r && r.giftedDay === day);
  var friendship = (r && isFinite(r.friendship)) ? Math.max(0, Math.floor(r.friendship)) : 0;
  var houseCoins = (r && isFinite(r.houseCoins)) ? Math.max(0, Math.floor(r.houseCoins)) : 0;
  var selfVisits = (r && r.selfVisits && isFinite(r.selfVisits[day])) ? Math.max(0, r.selfVisits[day] | 0) : 0;
  var todayVisitors;
  if (kind === 'me') todayVisitors = (r && r.receivedVisits && isFinite(r.receivedVisits[day])) ? Math.max(0, r.receivedVisits[day] | 0) : 0;
  else if (kind === 'empty') todayVisitors = 0;
  else todayVisitors = simVisitors(p.id, day, kind) + selfVisits;
  var log = (kind === 'me' && r) ? normLog(r.log, day) : [];
  var notes = (kind === 'peer' || kind === 'villager') ? normNotes(r && r.notes) : [];
  var pet = (p.resident && p.resident.pet) ? p.resident.pet : null;
  var petKo = (p.resident && p.resident.petKo) ? p.resident.petKo : '';
  var title;
  if (kind === 'me') title = nm + ' · 내 집';
  else if (kind === 'empty') title = (p.ko || '빈 집') + ' · 빈 집';
  else title = (owner || '이웃') + '님의 집';
  return {
    id: p.id, index: p.index, ko: p.ko || '', kind: kind, owner: owner,
    name: nm, greeting: greet, roof: roof, gem: gem, wall: colorHex(p.wall, '#FFF1D6'),
    pet: pet, petKo: petKo, title: title,
    likes: likes, todayVisitors: todayVisitors,
    likedToday: likedToday, giftedToday: giftedToday,
    friendship: friendship, houseCoins: houseCoins, day: day,
    log: log, notes: notes,
    editable: kind === 'me',
    canLike: (kind === 'peer' || kind === 'villager') && !likedToday,
    canGift: (kind === 'peer' || kind === 'villager') && !giftedToday,
    canNote: (kind === 'peer' || kind === 'villager'),
    likeDaily: LIKE_DAILY, giftDaily: GIFT_DAILY,
    giftCoin: GIFT_COIN, giftFriendship: GIFT_FRIENDSHIP
  };
}

/* ================================================================ 6) 행동 — 하트 · 선물 · 방명록 · 내 집 편집 (중복 방어 포함) */
/* FunLoop 연결(선택 · 안전 가드) — 집 방문·하트 성공 시 재미 루프에 알린다(없으면 무해 no-op) */
function notifyFun(type, n) {
  try {
    var FL = root.FunLoop || (D && D.FunLoop);
    if (FL && typeof FL.notify === 'function') FL.notify(type, (n != null && n > 0) ? n : 1, null, { silent: true });
  } catch (e) {}
}
function like(target) {
  var p = plotAt(target); if (!p) return { ok: false, reason: 'unknown' };
  var kind = p.kind || 'empty';
  if (kind === 'empty') return { ok: false, reason: 'empty' };
  if (kind === 'me') return { ok: false, reason: 'self' };
  var day = today();
  var r = rec(p.id, true); if (!r) return { ok: false, reason: 'no-save' };
  var cur = isFinite(r.likes) ? Math.max(0, Math.floor(r.likes)) : baseLikes(p, kind);
  if (r.likedDay === day) return { ok: false, reason: 'already', likes: cur, day: day, id: p.id };
  r.likes = cur + 1;
  r.likedDay = day;
  save();
  state.likes++;
  sfx('cafeBell');
  notifyFun('visit');
  return { ok: true, likes: r.likes, day: day, id: p.id, reason: null };
}

function gift(target) {
  var p = plotAt(target); if (!p) return { ok: false, reason: 'unknown' };
  var kind = p.kind || 'empty';
  if (kind === 'empty') return { ok: false, reason: 'empty' };
  if (kind === 'me') return { ok: false, reason: 'self' };
  var day = today();
  var r = rec(p.id, true); if (!r) return { ok: false, reason: 'no-save' };
  var fs0 = isFinite(r.friendship) ? Math.max(0, Math.floor(r.friendship)) : 0;
  if (r.giftedDay === day) return { ok: false, reason: 'already', friendship: fs0, day: day, id: p.id };
  r.giftedDay = day;
  r.friendship = fs0 + GIFT_FRIENDSHIP;
  r.houseCoins = (isFinite(r.houseCoins) ? Math.max(0, Math.floor(r.houseCoins)) : 0) + GIFT_HOUSE_COIN;
  var g = G(); var coins = null;
  if (g && isFinite(g.coins)) { g.coins = Math.max(0, Math.round(g.coins)) + GIFT_COIN; coins = g.coins; }
  save();
  state.gifts++;
  sfx('upgrade');
  return {
    ok: true, gained: GIFT_COIN, coins: coins, friendship: r.friendship, houseCoins: r.houseCoins,
    day: day, id: p.id, reason: null
  };
}

function addNote(target, text) {
  var p = plotAt(target); if (!p) return { ok: false, reason: 'unknown' };
  var kind = p.kind || 'empty';
  if (kind === 'empty') return { ok: false, reason: 'empty' };
  if (kind === 'me') return { ok: false, reason: 'self' };
  var t = cleanText(text, MAX_NOTE);
  if (!t) return { ok: false, reason: 'empty-text' };
  var day = today();
  var r = rec(p.id, true); if (!r) return { ok: false, reason: 'no-save' };
  if (!Array.isArray(r.notes)) r.notes = [];
  var entry = { from: myProfile().name, text: t, day: day, t: nowHM() };
  r.notes.unshift(entry);
  if (r.notes.length > MAX_NOTES) r.notes.length = MAX_NOTES;
  save();
  state.notes++;
  return { ok: true, entry: entry, notes: r.notes.length, day: day, id: p.id, reason: null };
}

function saveHome(target, patch) {
  var p = plotAt(target); if (!p) return { ok: false, reason: 'unknown' };
  if ((p.kind || 'empty') !== 'me') return { ok: false, reason: 'not-mine' };
  var r = rec(p.id, true); if (!r) return { ok: false, reason: 'no-save' };
  if (!patch || typeof patch !== 'object') return { ok: false, reason: 'bad-patch' };
  if (typeof patch.name === 'string') {
    r.name = cleanText(patch.name, MAX_NAME) || (p.ko || '우리 집');
  }
  if (typeof patch.greeting === 'string') {
    r.greeting = cleanText(patch.greeting, MAX_GREETING) || defaultGreeting('me', p);
  }
  save();
  state.saves++;
  sfx('upgrade');
  var v = getView(p);
  return { ok: true, id: p.id, name: v.name, greeting: v.greeting, reason: null };
}

function setColors(target, colors) {
  var p = plotAt(target); if (!p) return { ok: false, reason: 'unknown' };
  if ((p.kind || 'empty') !== 'me') return { ok: false, reason: 'not-mine' };
  if (!colors || typeof colors !== 'object') return { ok: false, reason: 'bad-color' };
  var any = false;
  var roofUp = null, gemUp = null;
  if (colors.roof !== undefined) {
    roofUp = String(colors.roof == null ? '' : colors.roof).toUpperCase();
    if (ROOF_COLORS.indexOf(roofUp) < 0) return { ok: false, reason: 'bad-color', field: 'roof' };
  }
  if (colors.gem !== undefined) {
    gemUp = String(colors.gem == null ? '' : colors.gem).toUpperCase();
    if (GEM_COLORS.indexOf(gemUp) < 0) return { ok: false, reason: 'bad-color', field: 'gem' };
  }
  var r = rec(p.id, true); if (!r) return { ok: false, reason: 'no-save' };
  if (roofUp != null) { r.roof = roofUp; any = true; }
  if (gemUp != null) { r.gem = gemUp; any = true; }
  if (!any) return { ok: false, reason: 'bad-color' };
  save();
  state.saves++;
  state.colorPicks++;
  sfx('upgrade');
  var v = getView(p);
  return { ok: true, id: p.id, roof: v.roof, gem: v.gem, reason: null };
}

function recordVisit(target) {
  var p = plotAt(target); if (!p) return null;
  var kind = p.kind || 'empty';
  if (kind === 'empty') return null;
  var day = today();
  var r = rec(p.id, true); if (!r) return null;
  if (kind === 'me') {
    ensureOwnDay(p, r, day);
    r.receivedVisits[day] = Math.max(0, r.receivedVisits[day] | 0) + 1;
    if (!Array.isArray(r.log)) r.log = [];
    var me = myProfile();
    r.log.unshift({ day: day, t: nowHM(), who: me.name, text: me.name + '님이 집에 들어왔어요' });
    if (r.log.length > LOG_CAP) r.log.length = LOG_CAP;
  } else {
    if (!r.selfVisits || typeof r.selfVisits !== 'object' || Array.isArray(r.selfVisits)) r.selfVisits = {};
    r.selfVisits[day] = Math.max(0, r.selfVisits[day] | 0) + 1;
  }
  save();
  state.visits++;
  try { notifyFun('visit'); } catch (e) {}
  return getView(p).todayVisitors;
}

/* ================================================================ 7) 컨텍스트 버튼 — 표시 · 라벨 · 겹침 가드 */
function ctxLabelFor(hit) {
  var kind = (hit && hit.kind) || 'empty';
  if (kind === 'me') return '내 집 들어가기';
  if (kind === 'empty') return '빈 집 둘러보기';
  var nm = String((hit && hit.name) || '').trim();
  return (nm ? (nm + '님 집 놀러 가기!') : '놀러 가기!');
}
function overlapArea(a, b) {
  if (!a || !b) return 0;
  var w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
  var h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
  return (w > 0 && h > 0) ? w * h : 0;
}

function ctxMarkup(hit) {
  var label = ctxLabelFor(hit);
  var sub = (hit && hit.ko) ? String(hit.ko) : '';
  return CTX_ICON +
    '<span class="v152mh-ctx-txt">' +
      '<span class="v152mh-ctx-title">' + esc(label) + '</span>' +
      '<span class="v152mh-ctx-sub">' + esc(sub) + '</span>' +
    '</span>' + CTX_CHEV;
}

function showCtx(hit) {
  var b = state.ctxBtn; if (!b) return;
  var kind = hit.kind || 'empty';
  var key = String(hit.id) + '|' + kind + '|' + (hit.name || '') + '|' + (hit.ko || '');
  if (!state.near || state.near.key !== key) {
    var label = ctxLabelFor(hit);
    var sub = hit.ko ? String(hit.ko) : '';
    b.setAttribute('data-plot', String(hit.id));
    b.setAttribute('data-kind', kind);
    b.setAttribute('aria-label', label + (sub ? ' — ' + sub : ''));
    b.title = label;
    b.innerHTML = ctxMarkup(hit);
    state.near = { key: key, index: hit.index, id: hit.id, kind: kind, name: hit.name || '', ko: hit.ko || '', label: label };
  }
  b.classList.add('show');
  b.setAttribute('aria-hidden', 'false');
  placeButton();
}

function hideCtx() {
  var b = state.ctxBtn;
  state.near = null;
  if (!b) return;
  b.classList.remove('show');
  b.setAttribute('aria-hidden', 'true');
  try { b.style.removeProperty('bottom'); } catch (e) {}
}

function placeButton() {
  var b = state.ctxBtn; var doc = root.document;
  if (!b || !doc) return 0;
  try { b.style.removeProperty('bottom'); } catch (e) {}
  if (!b.classList || !b.classList.contains('show')) return 0;
  try {
    var vh = _num(root.innerHeight, 0);
    if (vh <= 0) return 0;
    var other = doc.getElementById('btnContext');
    if (!other || !other.classList || !other.classList.contains('show')) return 0;
    var a = b.getBoundingClientRect ? b.getBoundingClientRect() : null;
    var o = other.getBoundingClientRect ? other.getBoundingClientRect() : null;
    if (!a || !o || !(a.width > 0) || !(o.width > 0)) return 0;
    if (overlapArea(a, o) <= 0) return 0;
    if (!(o.top > 0)) return 0;
    var nb = Math.max(0, Math.round(vh - o.top + 8));
    b.style.setProperty('bottom', nb + 'px', 'important');
    state.nudges++;
    return state.nudges;
  } catch (e) { return 0; }
}

function probe(x, z) {
  ensureDom();
  if (state.openId) { if (state.near) hideCtx(); return null; }
  var hit = nearestAt(x, z, VISIT_RADIUS);
  state.probes++;
  if (!hit) { if (state.near) hideCtx(); return null; }
  showCtx(hit);
  return hit;
}

function update(dt) {
  var d = +dt; if (!isFinite(d) || d < 0) d = 0;
  state.acc += d;
  if (state.acc < 0.08) return null;
  state.acc = 0;
  var doc = root.document;
  if (doc && doc.hidden) return null;
  var c = root.CPL || {};
  if (!c.app || c.app.mode !== 'field') { if (state.near || (state.ctxBtn && state.ctxBtn.classList.contains('show'))) hideCtx(); return null; }
  var f = c.W && c.W.field; var p = f && f.player;
  if (!p || !isFinite(p.x) || !isFinite(p.z)) {
    if (state.near || (state.ctxBtn && state.ctxBtn.classList.contains('show'))) hideCtx();
    return null;
  }
  return probe(p.x, p.z);
}

var _mhUpdateHooked = false;   /* v171(44593): 다른 모듈이 W.updateField 위에 래퍼를 얹은 뒤 재시도해도 이중 래핑 0 */
function wrapUpdateField() {
  if (_mhUpdateHooked) return true;
  _mhUpdateHooked = true;
  var c = root.CPL; var W = c && c.W;
  if (!W || typeof W.updateField !== 'function') return false;
  if (W.updateField.__v152mh) return true;
  var orig = W.updateField;
  var wrapped = function (dt, input) {
    var r = orig.apply(this, arguments);
    try { update(dt); } catch (e) {}
    return r;
  };
  wrapped.__v152mh = true; wrapped.__v152mhOrig = orig;
  W.updateField = wrapped;
  return true;
}

/* ================================================================ 8) DOM — CSS 주입 · 버튼 · 모달 */
function installCss() {
  var doc = root.document; if (!doc) return false;
  if (doc.getElementById(STYLE_ID)) { state.css = true; return true; }
  try {
    var link = doc.createElement('link');
    link.id = STYLE_ID;
    link.rel = 'stylesheet';
    link.href = CSS_HREF;
    link.setAttribute('data-v152mh', '1');
    var host = doc.head || doc.documentElement || doc.body;
    if (!host) return false;
    host.appendChild(link);
    state.css = true;
    return true;
  } catch (e) { return false; }
}

function onCtxClick(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  var n = state.near; if (!n) return;
  sfx('uiClick');
  open(n.id != null ? n.id : n.index);
}

function onKey(e) {
  if (e && (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27)) {
    if (state.openId) {
      /* v161: 집 안 3D 구경(HouseInterior)이 위에 열려 있으면 Escape 는 실내만 닫는다 */
      try { var HI = root.HouseInterior || (D && D.HouseInterior); if (HI && typeof HI.isOpen === 'function' && HI.isOpen()) return; } catch (er) {}
      if (e.preventDefault) e.preventDefault(); close();
    }
  }
}

function ensureDom() {
  var doc = root.document; if (!doc || !doc.body) return false;
  if (state.dom && state.ctxBtn && state.modal && state.modal.parentNode === doc.body) return true;
  var btn = state.ctxBtn && state.ctxBtn.parentNode ? state.ctxBtn : doc.getElementById('v152mhCtx');
  if (!btn) {
    btn = doc.createElement('button');
    btn.id = 'v152mhCtx';
    btn.type = 'button';
    btn.className = 'v152mh-ctx';
    btn.setAttribute('aria-hidden', 'true');
    btn.setAttribute('aria-label', '마이홈 놀러 가기');
    doc.body.appendChild(btn);
    btn.addEventListener('click', onCtxClick);
  }
  var modal = state.modal && state.modal.parentNode ? state.modal : doc.getElementById('v152mhModal');
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = 'v152mhModal';
    modal.className = 'v9-modal v152mh-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = MODAL_HTML;
    doc.body.appendChild(modal);
    modal.addEventListener('click', onModalClick);
    modal.addEventListener('input', onModalInput);
  }
  state.ctxBtn = btn;
  state.modal = modal;
  state.bodyEl = doc.getElementById('v152mhBody');
  state.titleEl = doc.getElementById('v152mhTitle');
  try { if (doc.addEventListener && !ensureDom.__key) { doc.addEventListener('keydown', onKey); ensureDom.__key = true; } } catch (e) {}
  state.dom = true;
  return true;
}

function onModalInput(e) {
  var t = e && e.target; if (!t || !t.id) return;
  if (!state.draft) state.draft = {};
  if (t.id === 'v152mhName') state.draft.name = String(t.value == null ? '' : t.value);
  else if (t.id === 'v152mhGreet') state.draft.greeting = String(t.value == null ? '' : t.value);
  else if (t.id === 'v152mhNote') state.draft.note = String(t.value == null ? '' : t.value);
}

function onModalClick(e) {
  var modal = state.modal, doc = root.document;
  if (e && e.target === modal) { close(); return; }
  var t = (e && e.target && e.target.closest) ? e.target.closest('[data-v152mh-act]') : null;
  if (!t) return;
  var act = t.getAttribute('data-v152mh-act');
  var id = state.openId;
  if (act === 'close') { close(); return; }
  if (!id) return;
  if (e && e.preventDefault) e.preventDefault();
  sfx('uiClick');
  if (act === 'interior') {
    var opened = false;
    try {
      var HI = root.HouseInterior || (D && D.HouseInterior) || (root.CPL && root.CPL.HouseInterior);
      if (HI && typeof HI.open === 'function') { var ro = HI.open(id); opened = !!(ro && ro.ok); }
    } catch (e) {}
    if (!opened) { state.flash = { text: '집 안 3D 구경을 열 수 없어요.', tone: 'warn' }; renderModal(); }
    return;
  } else if (act === 'like') {
    var r1 = like(id);
    if (r1.ok) state.flash = { text: '하트를 눌렀어요! ♥ ' + r1.likes, tone: 'ok' };
    else if (r1.reason === 'already') state.flash = { text: '오늘은 이미 하트를 눌렀어요. 내일 또 눌러 주세요!', tone: 'warn' };
    else state.flash = { text: '지금은 하트를 누를 수 없어요.', tone: 'warn' };
  } else if (act === 'gift') {
    var r2 = gift(id);
    if (r2.ok) state.flash = { text: '간식을 선물했어요! 코인 +' + r2.gained + ' · 우정 +' + GIFT_FRIENDSHIP, tone: 'ok' };
    else if (r2.reason === 'already') state.flash = { text: '오늘은 이미 간식을 선물했어요. 내일 또 선물해 주세요!', tone: 'warn' };
    else state.flash = { text: '지금은 선물을 줄 수 없어요.', tone: 'warn' };
  } else if (act === 'save-home') {
    var nameEl = doc.getElementById('v152mhName'), greetEl = doc.getElementById('v152mhGreet');
    var r3 = saveHome(id, { name: nameEl ? nameEl.value : '', greeting: greetEl ? greetEl.value : '' });
    if (r3.ok) { state.draft = {}; state.flash = { text: '집 이름과 인사말을 저장했어요!', tone: 'ok' }; }
    else state.flash = { text: '저장하지 못했어요.', tone: 'warn' };
  } else if (act === 'pick-roof' || act === 'pick-gem') {
    var col = t.getAttribute('data-v152mh-color') || '';
    var r4 = setColors(id, act === 'pick-roof' ? { roof: col } : { gem: col });
    if (r4.ok) state.flash = { text: act === 'pick-roof' ? '지붕 색을 바꿨어요!' : '문패 보석 색을 바꿨어요!', tone: 'ok' };
    else state.flash = { text: '이 색은 고를 수 없어요.', tone: 'warn' };
  } else if (act === 'note-submit') {
    var noteEl = doc.getElementById('v152mhNote');
    var r5 = addNote(id, noteEl ? noteEl.value : '');
    if (r5.ok) { if (!state.draft) state.draft = {}; state.draft.note = ''; state.flash = { text: '방명록을 남겼어요!', tone: 'ok' }; }
    else if (r5.reason === 'empty-text') state.flash = { text: '한 줄 내용을 적어 주세요.', tone: 'warn' };
    else state.flash = { text: '방명록을 남기지 못했어요.', tone: 'warn' };
  }
  renderModal();
}

function renderModal() {
  var bodyEl = state.bodyEl;
  if (!bodyEl) return false;
  var v = state.openId ? getView(state.openId) : null;
  if (!v) return false;
  if (state.titleEl) state.titleEl.textContent = v.title;
  var kind = v.kind;
  var h = '';
  var flash = state.flash; state.flash = null;
  var art = petArtUrl(v.pet);
  var tint = v.roof + '33';
  var kindKo = KIND_KO[kind] || '집';

  /* 배너 — 대표 펫 · 집 색상 테마 */
  h += '<div class="v152mh-banner" style="--v152mh-roof:' + v.roof + ';--v152mh-tint:' + tint + ';--v152mh-wall:' + v.wall + ';">' +
         '<span class="v152mh-avatar"><img src="' + esc(art) + '" alt="" draggable="false"></span>' +
         '<span class="v152mh-btxt">' +
           '<em class="v152mh-kind k-' + esc(kind) + '">' + esc(kindKo) + '</em>' +
           '<b class="v152mh-hname" title="' + esc(v.name) + '">' + esc(v.name) + '</b>' +
           '<span class="v152mh-greet">' + esc(v.greeting) + '</span>' +
         '</span>' +
       '</div>';

  /* v161(#44184): 집 안 구경하기 — 카드를 닫지 않고 그 위로 3D 실내 구경 모듈(petland-v161-house-interior.js)을 연다 */
  h += '<button type="button" class="v152mh-btn interior" data-v152mh-act="interior" aria-label="집 안 구경하기 — 3D 실내 둘러보기">' +
         '<span class="v152mh-btn-top"><span class="v152mh-room-ico" aria-hidden="true">🚪</span><span>집 안 구경하기</span></span>' +
         '<em>3D 실내</em>' +
       '</button>';

  /* 통계 — 오늘 방문자 · 하트 · (친구/주민) 우정 */
  var withFri = (kind === 'peer' || kind === 'villager');
  h += '<div class="v152mh-stats' + (withFri ? ' three' : '') + '">' +
         '<div class="v152mh-stat"><span>오늘 방문자</span><b>' + (v.todayVisitors | 0) + '명</b></div>' +
         '<div class="v152mh-stat"><span>' + (kind === 'me' ? '받은 하트' : '하트') + '</span><b><img class="v152mh-inline-ico" src="' + ICON_HEART + '" alt="" draggable="false"> ' + (v.likes | 0) + '</b></div>' +
         (withFri ? '<div class="v152mh-stat"><span>우정</span><b>' + (v.friendship | 0) + '</b></div>' : '') +
       '</div>';

  /* 상태 메시지 (aria-live) */
  var msgTone = (flash && flash.tone === 'warn') ? ' warn' : '';
  h += '<div class="v152mh-msg' + msgTone + '" id="v152mhMsg" role="status" aria-live="polite">' + (flash ? esc(flash.text) : '') + '</div>';

  if (kind === 'me') {
    /* ① 내 집 — 이름/인사말 편집 */
    var dName = (state.draft && typeof state.draft.name === 'string') ? state.draft.name : v.name;
    var dGreet = (state.draft && typeof state.draft.greeting === 'string') ? state.draft.greeting : v.greeting;
    h += '<div class="v152mh-sec">' +
           '<div class="v152mh-sec-t"><img src="' + ICON_HOME + '" alt="" draggable="false">집 이름 · 한 줄 인사말</div>' +
           '<label class="v152mh-lbl" for="v152mhName">집 이름</label>' +
           '<input id="v152mhName" class="v152mh-input" type="text" maxlength="' + MAX_NAME + '" value="' + esc(dName) + '" placeholder="집 이름 (최대 ' + MAX_NAME + '자)" autocomplete="off">' +
           '<label class="v152mh-lbl" for="v152mhGreet">한 줄 인사말</label>' +
           '<input id="v152mhGreet" class="v152mh-input" type="text" maxlength="' + MAX_GREETING + '" value="' + esc(dGreet) + '" placeholder="놀러 오는 친구에게 한 마디 (최대 ' + MAX_GREETING + '자)" autocomplete="off">' +
           '<button type="button" class="v152mh-btn primary" data-v152mh-act="save-home">집 이름 · 인사말 저장</button>' +
         '</div>';

    /* ② 내 집 — 문패 보석 · 지붕 색 */
    h += '<div class="v152mh-sec">' +
           '<div class="v152mh-sec-t">문패 보석 · 지붕 색</div>' +
           '<div class="v152mh-lbl">지붕 색</div><div class="v152mh-swatches">';
    for (var ri = 0; ri < ROOF_COLORS.length; ri++) {
      var rc = ROOF_COLORS[ri]; var onR = (rc === v.roof);
      h += '<button type="button" class="v152mh-sw' + (onR ? ' on' : '') + '" data-v152mh-act="pick-roof" data-v152mh-color="' + rc + '" style="background-color:' + rc + ';" aria-label="지붕 색 ' + (ri + 1) + '" aria-pressed="' + (onR ? 'true' : 'false') + '">' + (onR ? swCheck(rc) : '') + '</button>';
    }
    h += '</div><div class="v152mh-lbl">문패 보석</div><div class="v152mh-swatches">';
    for (var gi = 0; gi < GEM_COLORS.length; gi++) {
      var gc = GEM_COLORS[gi]; var onG = (gc === v.gem);
      h += '<button type="button" class="v152mh-sw' + (onG ? ' on' : '') + '" data-v152mh-act="pick-gem" data-v152mh-color="' + gc + '" style="background-color:' + gc + ';" aria-label="문패 보석 색 ' + (gi + 1) + '" aria-pressed="' + (onG ? 'true' : 'false') + '">' + (onG ? swCheck(gc) : '') + '</button>';
    }
    h += '</div></div>';

    /* ③ 내 집 — 오늘 방문 기록 */
    h += '<div class="v152mh-sec">' +
           '<div class="v152mh-sec-t"><img src="' + ICON_BOOK + '" alt="" draggable="false">오늘 방문 기록<em>' + (v.todayVisitors | 0) + '명 방문</em></div>' +
           '<ul class="v152mh-log">';
    if (v.log.length) {
      for (var li = 0; li < v.log.length; li++) {
        var le = v.log[li];
        h += '<li><span>' + esc(le.text) + '</span><time>' + esc(le.t) + '</time></li>';
      }
    } else {
      h += '<li class="v152mh-none">아직 오늘 방문 기록이 없어요</li>';
    }
    h += '</ul></div>';
  } else if (kind === 'peer' || kind === 'villager') {
    /* ① 하트 · ② 간식 선물 */
    h += '<div class="v152mh-acts">' +
           '<button type="button" class="v152mh-btn like" data-v152mh-act="like"' + (v.likedToday ? ' disabled' : '') + '>' +
             '<span class="v152mh-btn-top"><img src="' + ICON_HEART + '" alt="" draggable="false"><span>' + (v.likedToday ? '오늘 하트 완료' : '하트 누르기') + '</span></span>' +
             (v.likedToday ? '' : '<em>+1</em>') +
           '</button>' +
           '<button type="button" class="v152mh-btn gift" data-v152mh-act="gift"' + (v.giftedToday ? ' disabled' : '') + '>' +
             '<span class="v152mh-btn-top"><img src="' + ICON_SNACK + '" alt="" draggable="false"><span>' + (v.giftedToday ? '오늘 선물 완료' : '간식 선물 주기') + '</span></span>' +
             (v.giftedToday ? '' : '<em>+' + GIFT_COIN + ' 코인</em>') +
           '</button>' +
         '</div>' +
         '<small class="v152mh-hint">하트는 집마다 하루 1번! 간식을 선물하면 나도 +' + GIFT_COIN + ' 코인 · 우리 우정 +' + GIFT_FRIENDSHIP + '!</small>';

    /* ③ 한 줄 방명록 */
    var dNote = (state.draft && typeof state.draft.note === 'string') ? state.draft.note : '';
    h += '<div class="v152mh-sec">' +
           '<div class="v152mh-sec-t"><img src="' + ICON_BOOK + '" alt="" draggable="false">한 줄 방명록<em>' + v.notes.length + '개</em></div>' +
           '<div class="v152mh-noterow">' +
             '<input id="v152mhNote" class="v152mh-input" type="text" maxlength="' + MAX_NOTE + '" value="' + esc(dNote) + '" placeholder="한 줄 인사 남기기 (최대 ' + MAX_NOTE + '자)" autocomplete="off">' +
             '<button type="button" class="v152mh-btn primary v152mh-notebtn" data-v152mh-act="note-submit">남기기</button>' +
           '</div>';
    if (v.notes.length) {
      h += '<ul class="v152mh-notes">';
      for (var ni = 0; ni < v.notes.length; ni++) {
        var ne = v.notes[ni];
        var when = (ne.day || '') + (ne.t ? ' ' + ne.t : '');
        h += '<li class="v152mh-note">' +
               '<div class="v152mh-note-h"><b>' + esc(ne.from) + '</b><em>' + esc(when) + '</em></div>' +
               '<p>' + esc(ne.text) + '</p>' +
             '</li>';
      }
      h += '</ul>';
    } else {
      h += '<div class="v152mh-nonotes">아직 방명록이 비어 있어요. 첫 한 줄을 남겨 보세요!</div>';
    }
    h += '</div>';
  } else {
    /* 빈 집 — 안내만 */
    h += '<div class="v152mh-empty">' +
           '<img src="' + ICON_HOME + '" alt="" draggable="false">' +
           '<b>아직 주인이 없는 빈 집이에요</b>' +
           '<p>친구가 마을에 놀러 오면 이 집에 살게 돼요. 주인이 생기면 하트 · 간식 선물 · 방명록을 남길 수 있어요!</p>' +
         '</div>';
  }

  bodyEl.innerHTML = h;
  return true;
}

function open(target) {
  installCss();
  ensureDom();
  var p = plotAt(target);
  if (!p) return { ok: false, reason: 'unknown' };
  state.openId = p.id;
  state.draft = {};
  state.flash = null;
  recordVisit(p.id);
  state.opens++;
  renderModal();
  var modal = state.modal;
  if (modal) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }
  hideCtx();
  sfx('cafeBell');
  return { ok: true, id: p.id, kind: p.kind || 'empty', index: p.index };
}

function close() {
  var modal = state.modal;
  var was = state.openId;
  if (modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }
  state.openId = null;
  state.draft = {};
  state.flash = null;
  if (was) { state.closes++; sfx('uiClick'); }
  return { ok: true, was: was };
}

function isOpen() { return !!state.openId; }

/* ================================================================ 9) 부팅 · 공개 API */
function boot() {
  if (state.booted) {
    try { wrapSaveModel(); } catch (e) {}
    try { installCss(); } catch (e) {}
    try { ensureDom(); } catch (e) {}
    try { wrapUpdateField(); } catch (e) {}
    return true;
  }
  state.booted = true;
  try { wrapSaveModel(); } catch (e) {}
  try { installCss(); ensureDom(); } catch (e) {}
  try { wrapUpdateField(); } catch (e) {}
  /* 월드가 아직 없으면 잠시 후 재시도 (최대 20회 · 500ms 간격) */
  try {
    if (root.document && typeof root.setTimeout === 'function') {
      var tries = 0;
      var step = function () {
        try { wrapSaveModel(); wrapUpdateField(); } catch (e) {}
        var c = root.CPL; var W = c && c.W;
        if ((W && typeof W.updateField === 'function' && W.updateField.__v152mh) || ++tries > 20) return;
        root.setTimeout(step, 500);
      };
      root.setTimeout(step, 400);
    }
  } catch (e) {}
  return true;
}

function setToday(day) {
  state.dayOverride = (day == null || day === '') ? null : String(day);
  return state.dayOverride;
}

function plotList() {
  return currentPlots().map(function (p) {
    return { index: p.index, id: p.id, ko: p.ko, kind: p.kind, name: p.name, owner: p.resident ? p.resident.name : '' };
  });
}

function stats() {
  var VE = getVE();
  return {
    version: VERSION, name: NAME, booted: !!state.booted, css: !!state.css, dom: !!state.dom,
    shown: !!(state.ctxBtn && state.ctxBtn.classList && state.ctxBtn.classList.contains('show')),
    near: state.near ? state.near.id : null, openId: state.openId,
    probes: state.probes, opens: state.opens, closes: state.closes,
    likes: state.likes, gifts: state.gifts, notes: state.notes, saves: state.saves,
    colorPicks: state.colorPicks, visits: state.visits, nudges: state.nudges,
    source: VE && typeof VE.nearestPlot === 'function' ? 'village' : 'fallback',
    plots: currentPlots().length, day: today(),
    limits: { visitRadius: VISIT_RADIUS, name: MAX_NAME, greeting: MAX_GREETING, note: MAX_NOTE, notes: MAX_NOTES, log: MAX_LOG, likeDaily: LIKE_DAILY, giftDaily: GIFT_DAILY },
    gift: { coin: GIFT_COIN, friendship: GIFT_FRIENDSHIP, houseCoin: GIFT_HOUSE_COIN },
    sfx: !!(root.SfxJuice || (root.CPL && root.CPL.SfxJuice))
  };
}

var API = {
  version: VERSION, name: NAME,
  VISIT_RADIUS: VISIT_RADIUS,
  MAX_NAME: MAX_NAME, MAX_GREETING: MAX_GREETING, MAX_NOTE: MAX_NOTE, MAX_NOTES: MAX_NOTES, MAX_LOG: MAX_LOG,
  GIFT_COIN: GIFT_COIN, GIFT_FRIENDSHIP: GIFT_FRIENDSHIP, GIFT_HOUSE_COIN: GIFT_HOUSE_COIN,
  ROOF_COLORS: ROOF_COLORS.slice(), GEM_COLORS: GEM_COLORS.slice(),
  PLOT_DEFS: PLOT_DEFS, VILLAGERS: VILLAGERS,
  defaultMyHome: defaultMyHome, ensureMyHome: ensureMyHome,
  plotList: plotList, getView: getView, nearestAt: nearestAt, nearestFallback: nearestFallback, doorOf: doorOf,
  probe: probe, update: update, ctxLabelFor: ctxLabelFor, placeButton: placeButton, overlapArea: overlapArea,
  open: open, close: close, isOpen: isOpen,
  like: like, gift: gift, addNote: addNote, saveHome: saveHome, setColors: setColors, recordVisit: recordVisit,
  installCss: installCss, ensureDom: ensureDom, boot: boot, wrapSaveModel: wrapSaveModel, wrapUpdateField: wrapUpdateField,
  stats: stats, setToday: setToday,
  _state: state
};
root.MyHomeVisit = API;
D.MyHomeVisit = API;
D.V152MyHomeVisit = API;

/* ---- 세이브 래핑은 스크립트 실행 즉시 (petland.js 의 DOMContentLoaded 부팅 → D.load 보다 먼저!) ----
   petland.js 가 먼저 DOMContentLoaded 리스너를 등록해 loadGame() 을 부르므로,
   부팅을 기다리면 첫 D.load 에서 myhome 저장본이 기본값으로 덮여 사라진다. */
try { wrapSaveModel(); } catch (e) {}

/* ---- 자동 부팅 (브라우저에서만 · Node/VM 단위 테스트에서는 호출자가 제어) ---- */
try {
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    } else {
      boot();
    }
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
