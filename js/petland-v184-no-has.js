/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v184 병렬 1 — 전 CSS :has() 제거 · 상태 클래스 미러 (신규 단독 · 번들 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   실기기 ?v=182 배지: 타일 트리오!(순수 2D dc0) 12fps(85ms) · 스위트 팡팡!(dc0) 8fps(129ms) ·
   몬스터 웨이브! 일시정지 37fps → 플레이 7fps(149ms). GPU와 무관하게 2D 게임까지 처참한 이유:
   루트 CSS 37장에 :has(...) 셀렉터 294개(활성 규칙 151개) — 점수·타이머·타일·파티클·데미지 숫자가
   DOM에 1글자 바뀔 때마다 Chromium 이 전체 문서 Style Recalc 를 :has() 로 재평가했다.

   이 모듈은 그 :has(...) 294개를 1:1 등가의 일반 클래스(v184-h-*)로 미러링한다.
     · 전역 상태 45종 — body:has(X) / html:has(X) → html·body 에 v184-h-<key> 클래스 (문서 내 X 존재 여부)
     · 요소별 미러 27종 — SUBJ:has(X) → SUBJ 에 v184-h-<key> 클래스 (SUBJ 안에 X 존재 여부)
     · CSS 선택자는 :has() 원래 명시도(specificity)까지 동일하게 보존하도록 :is() 재료를 쓴다.
     · 동기화: 클릭·포인터·키·입력 이벤트(캡처) + ActiveMode 'cpl-active-mode' + visibilitychange +
       250ms 저비용 체크(document.hidden 스킵). 무필터 body childList+subtree MutationObserver 0.
     · 전역 평가는 대부분 getElementById/getElementsByClassName 토큰 매처(초저비용), 복잡한 9종만
       querySelector. 요소별 미러는 id 15종 getElementById + 클래스 8종 querySelectorAll.
   의존성 0 · 저장/네트워크 0 · 번들 11개 무접촉 · DOM 없이도 로드 가능(단위 테스트)

   공개 API — window.CPL.NoHas (CPL.W.NoHas)
     sync()              지금 DOM 상태를 즉시 미러링(멱등) → 변경 수 반환
     schedule()          다음 마이크로태스크에 1회 동기화 예약
     install()           이벤트·타이머 훅 장착(스크립트 로드 시 자동 1회)
     state()             검증용 스냅샷(싱크·변경·오류·타이머 횟수)
     keys()              ['v184-h-…'] 전체 키 67종
     KEY_BY_ARG / GLOBALS / MIRRORS  데이터 표
   ──────────────────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (root, C) {
'use strict';

var VERSION = 184;
if (C.NoHas && C.NoHas.VERSION === VERSION) return;

var PREFIX = 'v184-h-';
var TICK_MS = 250;

/* ── 전역 상태 45종: [key, 매칭 인자, 대상(1=body · 2=html)] ── */
var GLOBALS = [
  ["aqrank-collapsed", "#aqRankMini.collapsed", 1],
  ["aqua-curtain-nonoff", "#aquaCurtain:not(.off)", 1],
  ["aqua-egg-aqua", "#arcadePlay[data-game=\"aqua\"] #aquaEggModal.open", 1],
  ["aqua-egg-open", "#aquaEggModal.open", 1],
  ["aqua-fish-on", "#aquaFishPick.on", 1],
  ["aqua-fish-open", "#aquaFishPick.open", 1],
  ["aqua-hud-on", "#aquaHud.on", 1],
  ["aqua-info-drawer", "#arcadePlay[data-game=\"aqua\"] #v59InfoDrawer.on", 1],
  ["aqua-play-show", "#arcadePlay.show[data-game=\"aqua\"]", 1],
  ["aqua-room-aqua", "#arcadePlay[data-game=\"aqua\"] #aquaRoomModal.open", 1],
  ["aqua-room-open", "#aquaRoomModal.open", 1],
  ["arcade-exists", "#arcadePlay", 1],
  ["arcade-result-show", "#arcadeResult.show", 1],
  ["arcade-show", "#arcadePlay.show", 1],
  ["arcade-show-4game", "#arcadePlay.show:is([data-game=\"rush\"],[data-game=\"match3\"],[data-game=\"tileking\"],[data-game=\"survival\"])", 1],
  ["arcadehub-open", "#arcadeHubModal.open", 1],
  ["arena-result", "#arenaUI.result", 1],
  ["arena-show", "#arenaUI.show", 1],
  ["btncontext-dungeon", "#btnContext.show[data-type=\"dungeon\"]", 1],
  ["btncontext-show", "#btnContext.show", 1],
  ["cafe-menu-open", "#cafeUI.cafe-menu-open", 1],
  ["chatdrawer-open", "#chatDrawer.open", 1],
  ["float-span", "#arcadePlay #arcadeFloatLayer > span", 1],
  ["hudmenu-open", "#hudMenu.open", 1],
  ["info-drawer-on", "#v59InfoDrawer.on", 1],
  ["loading-done", "#loading.done", 2],
  ["lw-boss-on", "#arcadePlay #lwBossBar.on", 1],
  ["lw-pop", "#arcadePlay #lwFx .lw-pop", 1],
  ["lw-prog", "#arcadePlay #lwProg", 1],
  ["mhctx-show", "#v152mhCtx.v152mh-ctx.show", 1],
  ["modal-open-10", "#arcadeHubModal.open, .v9-modal.open, .v9-modal[aria-hidden=\"false\"], .sheet.open, .modal.open, #arcadePlay.show, #arenaUI.show, #creatorScr.open, #hudMenu.open, #chatDrawer.open", 1],
  ["modal-open-27", ".v9-modal.open, .v9-modal[aria-hidden=\"false\"], .v96-modal.open, .sheet.open, .modal.open, .mh-modal.on, [data-modal-open=\"1\"], #arcadeHubModal.open, #arcadePlay.show, #arcadeResult.show, #arenaUI.show, #svDraft.on, #svChest.show, #hudMenu.open, #chatDrawer.open, #creatorScr.open, #menuDrawer.open, #drawer.open, #shopPanel.open, #dialog.open, #v105SkillSheet.open, #v143SkillSheet.open, #aquaEggModal.open, #aquaRoomModal.open, #dgMapPanel.open, #cplArcadePark, #cplRetOverlay", 1],
  ["modal-open-28", ".v9-modal.open, .v9-modal[aria-hidden=\"false\"], .v96-modal.open, .sheet.open, .modal.open, .mh-modal.on, [data-modal-open=\"1\"], #arcadeHubModal.open, #arcadePlay.show, #arcadeResult.show, #arenaUI.show, #svDraft.on, #svChest.show, #hudMenu.open, #chatDrawer.open, #creatorScr.open, #menuDrawer.open, #drawer.open, #shopPanel.open, #dialog.open, #v105SkillSheet.open, #v143SkillSheet.open, #aquaEggModal.open, #aquaRoomModal.open, #dgMapPanel.open, #cplArcadePark, #cplRetOverlay, #poke.on", 1],
  ["poke-on", "#poke.on", 1],
  ["qt-drawer-open", "#qtDrawer.open", 1],
  ["rush-play-show", "#arcadePlay.show[data-game=\"rush\"]", 1],
  ["rush-wave-on", "#arcadePlay #rushWaveBadge.on", 1],
  ["svchest-show", "#svChest.show", 1],
  ["svchest-svchest-on", "#svChest.sv-chest.on", 1],
  ["svdraft-on", "#svDraft.on", 1],
  ["svdraft-svdraft-on", "#svDraft.sv-draft.on", 1],
  ["svshop-open", "#svShopModal.open", 1],
  ["v96modal-open", ".v96-modal.open", 1],
  ["v9modal-aria-false", ".v9-modal[aria-hidden=\"false\"]", 1],
  ["v9modal-open", ".v9-modal.open", 1]

];

/* ── 요소별 미러 27종: [key, 대상 셀렉터, 자손 인자] ── */
var MIRRORS = [
  ["aqua-egg-open", "#arcadePlay", "#aquaEggModal.open"],
  ["aqua-room-open", "#arcadePlay", "#aquaRoomModal.open"],
  ["arena-victory-on", "#arenaUI", "#arenaVictoryFx.on"],
  ["cafe-bottom-open", "#cafeUI", ".cafe-bottom.open"],
  ["cafe-top3-open", "#cafeUI", "#cafeTop3:not(.collapsed)"],
  ["cafe-vip-on", "#cafeUI", "#cafeVip.on"],
  ["combat-count-empty", "#btnSkill", ".gds-combat-count:empty"],
  ["combat-count-nonempty", "#btnSkill", ".gds-combat-count:not(:empty)"],
  ["ct-badge", ".ct-card", ".ct-badge"],
  ["float-span", "#arcadePlay", "#arcadeFloatLayer > span"],
  ["gds-icon-svg", ".gds-full-icon", "svg"],
  ["info-drawer-on", "#arcadePlay", "#v59InfoDrawer.on"],
  ["res-card-rush", "#arcadeResult", ".res-card.rush"],
  ["res-next", ".res-btns", "[data-res-next]"],
  ["route-props", ".arc-stages", ".v114-route-props"],
  ["route-track", ".arc-stages", ".route-track"],
  ["rush-evo-banner-on", "#rush143Hud", "#rushEvoBanner.on"],
  ["sv-evofx-on", "#arcadePlay", ".sv-evofx.on"],
  ["svdraft-evo-detail", "#svDraft", "#svDraftEvo .svf-detail:not([hidden])"],
  ["svdraft-svdraft-on", "#arcadePlay", "#svDraft.sv-draft.on"],
  ["svf-detail-open", "#svDraftEvo", ".svf-detail:not([hidden])"],
  ["svzone-low", ".sv-top", "#svZone.low"],
  ["tip-brief-toast", "#toastLayer", ".v9-toast.tip-brief"],
  ["title-replay-hidden", ".gds-title-secondary", "#titleReplay[hidden]"],
  ["title-reset-hidden", ".gds-title-menu", "#btnTitleReset[hidden]"],
  ["v96hud-on", "#arcadePlay", ".v96-hud.on"],
  ["v9sheet-tiny", ".v9-modal", ".v9-sheet.tiny"]
];

var S = { installs: 0, syncs: 0, changes: 0, errors: 0, events: 0, timerTicks: 0, skippedHidden: 0, wrappedStart: 0, wrappedQuit: 0 };
var installed = false, timerId = null, pending = false, compiledGlobal = null, mirrorsCompiled = null;

function doc() { try { return (typeof document !== 'undefined' && document) ? document : null; } catch (e) { return null; } }
function htmlEl() { var d = doc(); try { return d && d.documentElement ? d.documentElement : null; } catch (e) { return null; } }
function bodyEl() { var d = doc(); try { return d && d.body ? d.body : null; } catch (e) { return null; } }
function byId(d, id) { try { return d.getElementById ? d.getElementById(id) : null; } catch (e) { return null; } }

/* ── 초경량 토큰 매처: #id.cls[attr="v"]:not(.x) 형태를 셀렉터 엔진 없이 검사 ── */
function parseToken(tok) {
  var t = tok.trim(); if (!t) return null;
  var rec = { id: null, cls: [], notCls: [], attrName: null, attrVal: null };
  var i = 0, m;
  while (i < t.length) {
    var rest = t.slice(i);
    if (rest.charAt(0) === '#') { m = /^#([\w-]+)/.exec(rest); if (!m) return null; rec.id = m[1]; i += m[0].length; continue; }
    if (rest.charAt(0) === '.') { m = /^\.([\w-]+)/.exec(rest); if (!m) return null; rec.cls.push(m[1]); i += m[0].length; continue; }
    if (rest.charAt(0) === '[') { m = /^\[([\w-]+)(?:="([^"]*)")?\]/.exec(rest); if (!m) return null; rec.attrName = m[1]; rec.attrVal = (m[2] !== undefined ? m[2] : null); i += m[0].length; continue; }
    if (rest.indexOf(':not(.') === 0) { m = /^:not\(\.([\w-]+)\)/.exec(rest); if (!m) return null; rec.notCls.push(m[1]); i += m[0].length; continue; }
    return null;
  }
  if (!rec.id && !rec.cls.length && !rec.attrName) return null;
  return rec;
}
function attrOk(e, name, val) {
  try { if (val === null) return !!(e.hasAttribute && e.hasAttribute(name)); return !!(e.getAttribute && e.getAttribute(name) === val); } catch (err) { return false; }
}
function tokenHit(d, t) {
  if (t.id) {
    var e = byId(d, t.id); if (!e || !e.classList) return false;
    var cl = e.classList, i;
    for (i = 0; i < t.cls.length; i++) if (!cl.contains(t.cls[i])) return false;
    for (i = 0; i < t.notCls.length; i++) if (cl.contains(t.notCls[i])) return false;
    if (t.attrName && !attrOk(e, t.attrName, t.attrVal)) return false;
    return true;
  }
  if (t.cls.length) {
    var els;
    try { els = d.getElementsByClassName(t.cls[0]); } catch (err) { return false; }
    for (var k = 0; k < els.length; k++) {
      var el = els[k], cl2 = el.classList; if (!cl2 || !cl2.contains(t.cls[0])) continue;
      var ok = true, c;
      for (c = 1; c < t.cls.length; c++) if (!cl2.contains(t.cls[c])) { ok = false; break; }
      if (ok) for (c = 0; c < t.notCls.length; c++) if (cl2.contains(t.notCls[c])) { ok = false; break; }
      if (ok && t.attrName) ok = attrOk(el, t.attrName, t.attrVal);
      if (ok) return true;
    }
    return false;
  }
  try {
    var sel = '[' + t.attrName + (t.attrVal !== null ? '="' + t.attrVal + '"' : '') + ']';
    return !!d.querySelector(sel);
  } catch (err2) { return false; }
}
function splitTopCommas(s) {
  var out = [], cur = '', d = 0, br = 0, q = null;
  for (var i = 0; i < s.length; i++) {
    var c = s.charAt(i);
    if (q) { cur += c; if (c === q && s.charAt(i - 1) !== '\\') q = null; continue; }
    if (c === '"' || c === "'") { q = c; cur += c; continue; }
    if (c === '(') d++; else if (c === ')') d--; else if (c === '[') br++; else if (c === ']') br--;
    if (c === ',' && d === 0 && br === 0) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim()) out.push(cur);
  return out;
}
function compileArg(arg) {
  var toks = splitTopCommas(arg), parsed = [], allTokens = true;
  for (var i = 0; i < toks.length; i++) { var p = parseToken(toks[i]); if (!p) { allTokens = false; break; } parsed.push(p); }
  if (allTokens && parsed.length) return { kind: 'tokens', tokens: parsed };
  return { kind: 'selector', sel: arg };
}
function evalCompiled(d, c) {
  if (c.kind === 'tokens') { for (var i = 0; i < c.tokens.length; i++) if (tokenHit(d, c.tokens[i])) return true; return false; }
  try { return !!d.querySelector(c.sel); } catch (e) { return false; }
}

/* ── 미러 대상(셀렉터) 컴파일: id 1개면 getElementById, 클래스면 querySelectorAll ── */
function compileSubject(sel) {
  var m = /^#([\w-]+)$/.exec(sel);
  if (m) return { kind: 'id', id: m[1] };
  return { kind: 'all', sel: sel };
}
function buildCompiled() {
  if (compiledGlobal) return;
  compiledGlobal = [];
  for (var i = 0; i < GLOBALS.length; i++) compiledGlobal.push({ key: GLOBALS[i][0], cls: PREFIX + GLOBALS[i][0], arg: GLOBALS[i][1], mask: GLOBALS[i][2], comp: compileArg(GLOBALS[i][1]) });
  mirrorsCompiled = [];
  for (var j = 0; j < MIRRORS.length; j++) mirrorsCompiled.push({ key: MIRRORS[j][0], cls: PREFIX + MIRRORS[j][0], subj: MIRRORS[j][1], arg: MIRRORS[j][2], sc: compileSubject(MIRRORS[j][1]) });
}

function setCls(el, cls, on) {
  if (!el || !el.classList) return false;
  try {
    var had = el.classList.contains(cls);
    if (had === on) return false;
    if (on) el.classList.add(cls); else el.classList.remove(cls);
    return true;
  } catch (e) { S.errors++; return false; }
}

function sync() {
  var d = doc(); if (!d) return 0;
  buildCompiled();
  S.syncs++;
  var changes = 0;
  var he = htmlEl(), be = bodyEl();
  /* 1) 전역 상태 — 토큰 매처(저비용) 또는 querySelector */
  for (var i = 0; i < compiledGlobal.length; i++) {
    var g = compiledGlobal[i];
    var on = false;
    try { on = evalCompiled(d, g.comp); } catch (e) { S.errors++; on = false; }
    if (g.mask & 1) { if (setCls(be, g.cls, on)) changes++; }
    if (g.mask & 2) { if (setCls(he, g.cls, on)) changes++; }
  }
  /* 2) 요소별 미러 — 대상 안에 인자가 존재하는지 */
  for (var j = 0; j < mirrorsCompiled.length; j++) {
    var m = mirrorsCompiled[j];
    if (m.sc.kind === 'id') {
      var el = byId(d, m.sc.id);
      if (el) { var hit = false; try { hit = !!el.querySelector(m.arg); } catch (e2) { S.errors++; }
        if (setCls(el, m.cls, hit)) changes++; }
    } else {
      var list;
      try { list = d.querySelectorAll(m.sc.sel); } catch (e3) { S.errors++; continue; }
      for (var k = 0; k < list.length; k++) {
        var e4 = list[k], h2 = false;
        try { h2 = !!e4.querySelector(m.arg); } catch (e5) { S.errors++; }
        if (setCls(e4, m.cls, h2)) changes++;
      }
    }
  }
  if (changes) S.changes += changes;
  return changes;
}

function schedule() {
  if (pending) return;
  pending = true;
  try {
    if (typeof Promise === 'function') {
      Promise.resolve().then(function () { pending = false; try { sync(); } catch (e) { S.errors++; } });
      return;
    }
  } catch (e2) {}
  pending = false;
  try { sync(); } catch (e3) { S.errors++; }
}
function onEvent() { S.events++; schedule(); }

function install() {
  if (installed) return true;
  installed = true; S.installs++;
  var d = doc(); if (!d) return false;
  try { d.addEventListener('cpl-active-mode', onEvent, true); } catch (e) {}
  var evs = ['click', 'pointerdown', 'touchend', 'keydown', 'change', 'input'];
  for (var i = 0; i < evs.length; i++) { try { d.addEventListener(evs[i], onEvent, true); } catch (e2) {} }
  try { d.addEventListener('visibilitychange', onEvent, true); } catch (e3) {}
  try { root.addEventListener('pageshow', onEvent); root.addEventListener('load', onEvent); root.addEventListener('focus', onEvent); } catch (e4) {}
  try {
    if (typeof root.setInterval === 'function') {
      timerId = root.setInterval(function () {
        var dd = doc(); if (dd && dd.hidden) { S.skippedHidden++; return; }
        S.timerTicks++;
        try { sync(); } catch (e5) { S.errors++; }
      }, TICK_MS);
    }
  } catch (e6) {}
  try { sync(); } catch (e7) { S.errors++; }
  return true;
}

function keys() { var seen = {}, out = []; for (var i = 0; i < GLOBALS.length; i++) { var a = PREFIX + GLOBALS[i][0]; if (!seen[a]) { seen[a] = 1; out.push(a); } } for (var j = 0; j < MIRRORS.length; j++) { var b = PREFIX + MIRRORS[j][0]; if (!seen[b]) { seen[b] = 1; out.push(b); } } return out; }
function state() {
  var uniq = {}, ks = keys();
  for (var i = 0; i < ks.length; i++) uniq[ks[i]] = 1;
  return {
    version: VERSION, installs: S.installs, syncs: S.syncs, changes: S.changes, errors: S.errors, events: S.events,
    timerTicks: S.timerTicks, skippedHidden: S.skippedHidden, installed: installed, tickMs: TICK_MS,
    globals: GLOBALS.length, mirrors: MIRRORS.length, keyCount: Object.keys(uniq).length
  };
}

var API = {
  VERSION: VERSION, version: VERSION, name: 'NoHas',
  PREFIX: PREFIX, TICK_MS: TICK_MS,
  GLOBALS: GLOBALS, MIRRORS: MIRRORS,
  sync: sync, schedule: schedule, install: install, state: state, keys: keys
};
try {
  C.NoHas = API;
  if (C.W && typeof C.W === 'object') C.W.NoHas = API;
} catch (e) {}

try {
  if (doc() && doc().body) install();
  else if (doc() && doc().addEventListener) doc().addEventListener('DOMContentLoaded', function () { try { install(); } catch (e) {} });
} catch (e8) {}

})(typeof window !== 'undefined' ? window : this, window.CPL || (window.CPL = {}));
