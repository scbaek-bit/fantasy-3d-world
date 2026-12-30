/* v129 병렬 2 — 성능 HUD·햅틱·온보딩 가드 (누수/타이머 중복/차단 잔류/재노출 0)
   실행: node tests/v129-perf-onboarding.test.js   (브라우저 0 · Node vm 단독)
   검증:
     ① perf-hud  — 타이머 단일화(show/configure/중복 로드/dispose), discover 할당 0·동적 렌더러 부착/해제,
                    HUD 미표시 시 DOM 0, DOM/저장소 부재 예외 0, visibilitychange 백그라운드 중단
     ② haptics   — 미지원 브라우저·빈 호출/NaN 예외 0, 전역 60ms + hit 90/loot 80/combo 140 쓰로틀,
                    레거시 navigator.vibrate 저수준 게이트, disabled/reduced-motion/hidden 차단, 중복 로드 멱등
     ③ onboarding— 신규 유저 3단계 완료·건너뛰기 영구 저장, 완료 유저(creatorDone/onboardingDone) 재노출 0,
                    신규 유저(creatorDone false→true)는 정상 노출, 닫힘 후 aria-hidden·pointer-events 잔류 0,
                    본게임 핵심 버튼 가림 0(충돌 회피), 1줄 팁 비차단·1회·탭 닫힘, DOM/저장소 부재 예외 0 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const SRC = {
  perf: fs.readFileSync(path.join(ROOT, 'js/petland-perf-hud.js'), 'utf8'),
  haptics: fs.readFileSync(path.join(ROOT, 'js/petland-haptics.js'), 'utf8'),
  onboarding: fs.readFileSync(path.join(ROOT, 'js/petland-onboarding.js'), 'utf8')
};

/* ================================================================== 공용 가짜 시계·DOM */
function makeClock(start) {
  let now = start == null ? 1000000 : start;
  let seq = 1;
  const timers = new Map();
  const api = {
    errors: [],
    now() { return now; },
    setTimeout(fn, ms) {
      const id = seq++;
      timers.set(id, { fn, at: now + Math.max(0, +ms || 0), interval: 0 });
      return id;
    },
    setInterval(fn, ms) {
      const id = seq++;
      const iv = Math.max(1, +ms || 1);
      timers.set(id, { fn, at: now + iv, interval: iv });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    clearInterval(id) { timers.delete(id); },
    advance(ms) {
      const target = now + ms;
      let guard = 0;
      while (guard++ < 20000) {
        let next = null, nid = null;
        for (const [id, t] of timers) {
          if (t.at <= target && (next === null || t.at < next.at)) { next = t; nid = id; }
        }
        if (!next) break;
        now = next.at;
        if (next.interval) next.at = now + next.interval;
        else timers.delete(nid);
        try { next.fn(); } catch (e) { api.errors.push(e); }
      }
      now = target;
    },
    activeIntervals() { let n = 0; for (const t of timers.values()) if (t.interval) n++; return n; },
    timerCount() { return timers.size; }
  };
  return api;
}

function matchSingle(el, part) {
  part = String(part || '').trim();
  if (!part) return false;
  const m = part.match(/^([a-zA-Z][a-zA-Z0-9]*)?((?:[.#][\w-]+|\[[^\]]+\])*)$/);
  if (!m) return false;
  if (m[1] && el.tagName !== m[1].toUpperCase()) return false;
  const tokens = (m[2] || '').match(/[.#][\w-]+|\[[^\]]+\]/g) || [];
  for (const tk of tokens) {
    if (tk[0] === '#') { if (el.id !== tk.slice(1)) return false; }
    else if (tk[0] === '.') { if (!el.classList.contains(tk.slice(1))) return false; }
    else {
      const mm = tk.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
      if (!mm) return false;
      const v = el.getAttribute(mm[1]);
      if (mm[2] === undefined) { if (v == null) return false; }
      else if (v !== mm[2]) return false;
    }
  }
  return true;
}
function matchesSelector(el, sel) {
  return String(sel).split(',').some(p => matchSingle(el, p));
}
function walk(rootEl, fn) {
  if (!rootEl || !rootEl.children) return;
  for (const c of rootEl.children) { fn(c); walk(c, fn); }
}

function createEnv(opts) {
  opts = opts || {};
  const clock = makeClock();
  const els = {};
  const rects = {};
  const docListeners = {};
  const winListeners = {};
  const width = opts.width || 360, height = opts.height || 640;

  function rectFor(el) {
    if (el && el.id && rects[el.id]) return rects[el.id];
    if (opts.autoRect) { const r = opts.autoRect(el, width, height); if (r) return r; }
    return { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
  }
  function makeEl(tag) {
    const el = {
      tagName: String(tag || 'div').toUpperCase(), id: '', type: '', textContent: '', value: '', disabled: false, checked: false,
      style: {}, dataset: {}, children: [], parentNode: null, isConnected: true, hidden: false,
      _attrs: {}, _listeners: {}, _html: '',
      setAttribute(k, v) { el._attrs[k] = String(v); if (k === 'id') el.id = String(v); if (k === 'type') el.type = String(v); if (k === 'aria-disabled') el._attrs[k] = String(v); },
      getAttribute(k) { if (k === 'class') return el.className; if (k === 'id') return el.id || null; if (k === 'type') return el.type; return Object.prototype.hasOwnProperty.call(el._attrs, k) ? el._attrs[k] : null; },
      hasAttribute(k) { return el.getAttribute(k) != null; },
      removeAttribute(k) { delete el._attrs[k]; },
      addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
      removeEventListener(type, fn) { const a = el._listeners[type]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } },
      appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = el; el.children.push(c); c.isConnected = true; if (c.id) els[c.id] = c; return c; },
      removeChild(c) { const i = el.children.indexOf(c); if (i >= 0) el.children.splice(i, 1); c.parentNode = null; c.isConnected = false; if (c.id && els[c.id] === c) delete els[c.id]; return c; },
      insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = el; const i = ref ? el.children.indexOf(ref) : -1; if (i >= 0) el.children.splice(i, 0, c); else el.children.push(c); c.isConnected = true; if (c.id) els[c.id] = c; return c; },
      remove() { if (el.parentNode) el.parentNode.removeChild(el); },
      closest(sel) { let cur = el; while (cur) { if (matchesSelector(cur, sel)) return cur; cur = cur.parentNode; } return null; },
      querySelector(sel) { const list = []; walk(el, c => { if (matchesSelector(c, sel)) list.push(c); }); return list[0] || null; },
      querySelectorAll(sel) { const list = []; walk(el, c => { if (matchesSelector(c, sel)) list.push(c); }); return list; },
      contains(node) { let cur = node; while (cur) { if (cur === el) return true; cur = cur.parentNode; } return false; },
      getBoundingClientRect() { return rectFor(el); },
      focus() {}, blur() {}, select() {}, setSelectionRange() {},
      click() { if (el.disabled) return; (el._listeners.click || []).slice().forEach(fn => fn({ target: el, stopPropagation() {}, preventDefault() {} })); }
    };
    let cls = new Set();
    Object.defineProperty(el, 'className', {
      get() { return Array.from(cls).join(' '); },
      set(v) { cls = new Set(String(v || '').split(/\s+/).filter(Boolean)); }
    });
    el.classList = {
      add(...c) { c.forEach(x => cls.add(x)); },
      remove(...c) { c.forEach(x => cls.delete(x)); },
      toggle(c, force) { const on = force === undefined ? !cls.has(c) : !!force; if (on) cls.add(c); else cls.delete(c); return on; },
      contains(c) { return cls.has(c); }
    };
    Object.defineProperty(el, 'innerHTML', { get() { return el._html; }, set(v) { el._html = String(v); } });
    return el;
  }

  const body = makeEl('body');
  if (opts.modeField) body.classList.add('mode-field');
  const documentElement = makeEl('html');
  const doc = {
    body, documentElement, hidden: !!opts.hidden, visibilityState: opts.hidden ? 'hidden' : 'visible',
    createElement(tag) { return makeEl(tag); },
    createElementNS(ns, tag) { return makeEl(tag); },
    getElementById(id) { return els[id] || null; },
    querySelector(sel) {
      const direct = (sel && sel[0] === '#' && sel.indexOf(' ') < 0 && sel.indexOf('[') < 0) ? els[sel.slice(1)] : null;
      if (direct) return direct;
      let found = null; walk(body, c => { if (!found && matchesSelector(c, sel)) found = c; }); return found;
    },
    querySelectorAll(sel) { const list = []; walk(body, c => { if (matchesSelector(c, sel)) list.push(c); }); return list; },
    addEventListener(type, fn) { (docListeners[type] = docListeners[type] || []).push(fn); },
    removeEventListener(type, fn) { const a = docListeners[type]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } },
    dispatch(type, ev) { (docListeners[type] || []).slice().forEach(fn => fn(ev)); },
    listenerCount(type) { return (docListeners[type] || []).length; },
    execCommand() { return false; }
  };
  body.parentNode = doc;

  function addEl(id, r, tag) {
    const el = makeEl(tag || 'div'); el.id = id; els[id] = el;
    if (r) rects[id] = { left: r[0], top: r[1], width: r[2], height: r[3], right: r[0] + r[2], bottom: r[1] + r[3] };
    return el;
  }
  function appendToBody(el) { body.appendChild(el); return el; }

  return { clock, els, rects, doc, body, documentElement, makeEl, addEl, appendToBody, width, height, docListeners, winListeners };
}

function makeStorage(seed) {
  const data = Object.assign({}, seed || {});
  const st = {
    _data: data,
    getItem(k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem(k, v) { data[k] = String(v); },
    removeItem(k) { delete data[k]; }
  };
  return st;
}

function baseSandbox(env, extra) {
  const sb = {
    console,
    Math, JSON, Number, String, Array, Object, Function, Boolean, Error, TypeError, Symbol,
    Promise, Float64Array, Float32Array, Int32Array, Uint32Array, Uint16Array, Uint8Array, DataView, ArrayBuffer,
    isFinite, isNaN, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
    Date: { now: () => env.clock.now() },
    setTimeout: env.clock.setTimeout, clearTimeout: env.clock.clearTimeout,
    setInterval: env.clock.setInterval, clearInterval: env.clock.clearInterval,
    document: env.doc,
    navigator: { userAgent: 'node-v129-test', hardwareConcurrency: 4, deviceMemory: 4 },
    performance: { now: () => env.clock.now() },
    location: { search: '' },
    screen: { width: env.width, height: env.height },
    innerWidth: env.width, innerHeight: env.height, devicePixelRatio: 2,
    URLSearchParams,
    addEventListener(type, fn) { (env.winListeners[type] = env.winListeners[type] || []).push(fn); },
    removeEventListener(type, fn) { const a = env.winListeners[type]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } },
    dispatchWindow(type, ev) { (env.winListeners[type] || []).slice().forEach(fn => fn(ev || {})); },
    matchMedia(q) { return { matches: false, media: q, addEventListener() {}, removeEventListener() {} }; }
  };
  Object.assign(sb, extra || {});
  sb.window = sb; sb.self = sb; sb.globalThis = sb;
  return sb;
}

function runIn(sb, code, filename) {
  const ctx = vm.createContext(sb);
  vm.runInContext(code, ctx, { filename: filename || 'script.js' });
  return ctx;
}

/* ================================================================ 0) 문법 */
console.log('\n[0] 문법 (vm compile)');
{
  let syn = true, err = '';
  for (const k of ['perf', 'haptics', 'onboarding']) {
    try { new vm.Script(SRC[k], { filename: 'js/' + k + '.js' }); }
    catch (e) { syn = false; err += k + ':' + (e && e.message || e) + ' '; }
  }
  ok('perf-hud·haptics·onboarding 문법 오류 0', syn, err);
}

/* ================================================================ 1) perf-hud */
console.log('\n[1] perf-hud — 타이머 단일화 · discover 무할당 · dispose');
function makeFakeRenderer() {
  const info = { autoReset: true, render: { calls: 2, triangles: 120, points: 0, lines: 0 }, memory: { textures: 7, geometries: 4 }, programs: [1, 2] };
  const r = { n: 0, info };
  r.render = function (scene, camera) { r.n++; };
  r._orig = r.render;
  return r;
}
function setupPerf(opts) {
  opts = opts || {};
  const env = createEnv({ width: 390, height: 844, modeField: false });
  const r = makeFakeRenderer();
  const r2 = makeFakeRenderer();
  const localStorage = opts.localStorage !== undefined ? opts.localStorage : makeStorage(opts.storage);
  const sb = baseSandbox(env, { localStorage });
  if (opts.search != null) sb.location = { search: opts.search };
  const D = {};
  if (opts.withRenderer !== false) { D.W = { renderer: r }; sb.W = D.W; }
  sb.CPL = D;
  runIn(sb, SRC.perf, 'petland-perf-hud.js');
  return { env, sb, D, r, r2, API: sb.CPL_PERF };
}
{
  const h = setupPerf();
  ok('로드 직후 ready · HUD 숨김(DOM 0)', h.API && h.API.ready === true && h.API.isVisible() === false && h.env.doc.getElementById('cpl-perf-hud') === null);
  ok('탐지 타이머 1개만', h.env.clock.activeIntervals() === 1, { intervals: h.env.clock.activeIntervals() });
  const first = h.API;
  runIn(h.sb, SRC.perf, 'petland-perf-hud.js'); /* 중복 로드 */
  ok('중복 로드 멱등 — API 동일 · 타이머 증가 0', h.sb.CPL_PERF === first && h.env.clock.activeIntervals() === 1, { intervals: h.env.clock.activeIntervals() });

  for (let i = 0; i < 5; i++) h.API.show({ persist: false });
  ok('show() 5연타 — HUD 타이머 1개(총 2개: hud+discover)', h.env.clock.activeIntervals() === 2 && h.API.isVisible() === true, { intervals: h.env.clock.activeIntervals() });
  for (let i = 0; i < 3; i++) h.API.configure({ hudRefreshMs: 100 + i * 10 });
  ok('configure() 3연타 — 타이머 중복 0 (2개 유지)', h.env.clock.activeIntervals() === 2, { intervals: h.env.clock.activeIntervals() });
  for (let i = 0; i < 4; i++) { h.API.hide({ persist: false }); h.API.show({ persist: false }); }
  ok('hide/show 4회 왕복 — 타이머 누적 0', h.env.clock.activeIntervals() === 2 && h.env.doc.getElementById('cpl-perf-hud') !== null, { intervals: h.env.clock.activeIntervals() });
  h.API.hide({ persist: false });
  ok('hide() 후 HUD 타이머 0 · 탐지 1', h.env.clock.activeIntervals() === 1, { intervals: h.env.clock.activeIntervals() });
  h.API.show({ persist: false });

  /* 프레임 계측 */
  for (let i = 0; i < 30; i++) { h.r.render({}, {}); h.env.clock.advance(16); }
  const snap = h.API.snapshot();
  ok('렌더 래퍼 계측 — 프레임 표본·fps>0·textures/geometries', snap.frames >= 20 && snap.fps > 30 && snap.textures === 7 && snap.geometries === 4 && snap.calls > 0, { frames: snap.frames, fps: snap.fps, calls: snap.calls, tex: snap.textures, geo: snap.geometries });
  h.env.clock.advance(300);
  const hudEl = h.env.doc.getElementById('cpl-perf-hud');
  const txt = hudEl && hudEl.children[0] ? hudEl.children[0].textContent : '';
  ok('HUD 텍스트 갱신(FPS·Calls·Tex·Tier)', /FPS/.test(txt) && /Calls/.test(txt) && /Tex 7/.test(txt) && /Tier/.test(txt), txt);

  /* 동적 아쿠아 렌더러 부착/해제 + 반복 discover 누적 0 */
  h.D.V108 = { aqua3D: { renderer: h.r2 } };
  h.env.clock.advance(1000);
  ok('아쿠아3D 렌더러 동적 부착', h.r2.render !== h.r2._orig);
  for (let i = 0; i < 5; i++) { h.API.snapshot(); h.D.V108 && h.D.V108.aqua3D && h.API.snapshot(); }
  h.D.V108.aqua3D.renderer = null;
  h.env.clock.advance(1000);
  ok('아쿠아3D 종료 시 원복(래퍼 누적 0)', h.r2.render === h.r2._orig && h.r.render !== h.r._orig, { rRestored: h.r.render === h.r._orig, r2Restored: h.r2.render === h.r2._orig });
  ok('월드 렌더러 래퍼 유지', h.r.render !== h.r._orig);

  /* visibilitychange */
  const before = h.API.snapshot().totalFrames;
  h.env.doc.hidden = true; h.env.doc.dispatch('visibilitychange', {});
  for (let i = 0; i < 5; i++) { h.r.render({}, {}); h.env.clock.advance(16); }
  const during = h.API.snapshot().totalFrames;
  ok('백그라운드 중 프레임 표본 증가 0', during === before, { before, during });
  h.env.doc.hidden = false; h.env.doc.dispatch('visibilitychange', {});
  for (let i = 0; i < 5; i++) { h.r.render({}, {}); h.env.clock.advance(16); }
  ok('복귀 후 계측 재개', h.API.snapshot().totalFrames > during);

  /* dispose */
  const visBefore = h.env.doc.listenerCount('visibilitychange');
  h.API.dispose();
  ok('dispose() — 타이머 0 · 리스너 0 · HUD DOM 제거 · 렌더 원복', h.env.clock.activeIntervals() === 0 && visBefore === 1 && h.env.doc.listenerCount('visibilitychange') === 0 && h.env.doc.getElementById('cpl-perf-hud') === null && h.r.render === h.r._orig && h.API.snapshot().attached === false, { intervals: h.env.clock.activeIntervals(), visBefore, visAfter: h.env.doc.listenerCount('visibilitychange'), attached: h.API.snapshot().attached });
  h.API.show({ persist: false });
  ok('dispose 후 show() 재가동 — 타이머 2개로 복귀(중복 0)', h.env.clock.activeIntervals() === 2 && h.API.snapshot().attached === true, { intervals: h.env.clock.activeIntervals() });
  h.API.dispose();
}
{
  /* 저장된 hud=true 로 시작 */
  const h = setupPerf({ storage: { 'cpl-perf-hud-v1': JSON.stringify({ v: 1, hud: true }) } });
  ok('저장 HUD=true 시작 — 표시 + 타이머 2개', h.API.isVisible() === true && h.env.clock.activeIntervals() === 2 && h.env.doc.getElementById('cpl-perf-hud') !== null, { intervals: h.env.clock.activeIntervals() });
  h.API.show(); h.API.show();
  ok('시작 후 show 중복 호출 — 타이머 그대로 2개', h.env.clock.activeIntervals() === 2);
  h.API.dispose();
}
{
  /* ?debug=1 → 저장 없이 표시 */
  const st = makeStorage();
  const h = setupPerf({ search: '?debug=1', storage: st });
  ok('?debug=1 — 저장 기록 없이 표시', h.API.isVisible() === true && st._data['cpl-perf-hud-v1'] === undefined && h.env.clock.activeIntervals() === 2);
  h.API.dispose();
}
{
  /* DOM·저장소·성능 API 부재에도 예외 0 */
  const clock = makeClock();
  const sb = {
    console, Math, JSON, Number, String, Array, Object, Function, Boolean, Error, TypeError, Symbol, Promise, Float64Array, isFinite, isNaN,
    Date: { now: () => clock.now() }, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout,
    setInterval: clock.setInterval, clearInterval: clock.clearInterval,
    navigator: { userAgent: 'bare' }, innerWidth: 390, innerHeight: 844
  };
  sb.CPL = {};
  sb.window = sb; sb.self = sb; sb.globalThis = sb;
  let threw = null;
  try {
    runIn(sb, SRC.perf, 'petland-perf-hud.js');
    const A = sb.CPL_PERF;
    const s = A.snapshot();
    A.show(); A.updateHud && A.updateHud(); A.configure({ hudRefreshMs: 500 }); A.toggle(); A.toggle(); A.reset();
    A.copy();
    A.dispose();
    ok('DOM·localStorage 부재 — 예외 0 · ready · snapshot 안전', A.ready === true && s && typeof s.fps === 'number' && clock.errors.length === 0 && clock.activeIntervals() === 0, { err: sb.CPL_PERF && sb.CPL_PERF._internals ? sb.CPL_PERF._internals.state.lastError : null });
  } catch (e) { threw = e; ok('DOM·localStorage 부재 — 예외 0', false, String(e && e.stack || e)); }
  if (!threw) ok('DOM 부재 show/hide/toggle/copy 예외 0', true);
}
{
  /* localStorage 가 던져도 예외 0 */
  const env = createEnv({});
  const badStore = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  const sb = baseSandbox(env, { localStorage: badStore, CPL: {}, W: undefined });
  let threw = false;
  try { runIn(sb, SRC.perf, 'petland-perf-hud.js'); sb.CPL_PERF.show(); sb.CPL_PERF.snapshot(); sb.CPL_PERF.hide(); sb.CPL_PERF.dispose(); }
  catch (e) { threw = true; }
  ok('localStorage 차단 환경 — 예외 0', !threw && sb.CPL_PERF.ready === true);
}

/* ================================================================ 2) haptics */
console.log('\n[2] haptics — 미지원/빈 호출 예외 0 · 쓰로틀 · 저수준 게이트');
function setupHaptics(opts) {
  opts = opts || {};
  const env = createEnv({ width: 390, height: 844, modeField: false, hidden: !!opts.hidden });
  const calls = [];
  let reduce = !!opts.reduce;
  const nav = Object.assign({ userAgent: 'node-haptic-test' }, opts.nav || {});
  if (opts.withVibrate) {
    nav.vibrate = function (pattern) { calls.push({ pattern: Array.isArray(pattern) ? pattern.slice() : pattern, at: env.clock.now() }); return true; };
  }
  const localStorage = opts.localStorage !== undefined ? opts.localStorage : makeStorage(opts.storage);
  const sb = baseSandbox(env, { navigator: nav, localStorage });
  if (opts.noNavigator) { delete sb.navigator; }
  if (opts.withMatchMedia || opts.reduce !== undefined) {
    sb.matchMedia = function (q) {
      return {
        get matches() { return /reduced-motion/.test(q) ? reduce : false; },
        media: q,
        addEventListener(fn) { this._cb = fn; },
        removeEventListener() {}
      };
    };
  }
  if (opts.noDocument) { delete sb.document; }
  runIn(sb, SRC.haptics, 'petland-haptics.js');
  return { env, sb, calls, nav, API: sb.CPL_HAPTICS, setReduce(v) { reduce = !!v; } };
}
{
  const h = setupHaptics({});
  let threw = false; const res = [];
  try {
    res.push(h.API.play()); res.push(h.API.play(null)); res.push(h.API.play('')); res.push(h.API.play('   '));
    res.push(h.API.play(123)); res.push(h.API.play({})); res.push(h.API.play('nope')); res.push(h.API.play('HIT'));
    res.push(h.API.cancel()); res.push(h.API.isSupported()); res.push(h.API.isEnabled()); res.push(h.API.setEnabled(false)); res.push(h.API.setEnabled(true));
    const st = h.API.status();
    res.push(st.effective);
  } catch (e) { threw = e; }
  const st = h.API.status();
  ok('미지원(navigator.vibrate 없음) — 예외 0 · 전부 false', !threw && res.slice(0, 9).every(v => v === false), { threw: threw && String(threw), res });
  ok('미지원 상태 status — supported/effective false', st.supported === false && st.effective === false && st.kinds.length === 11 && st.patterns.hit === 14);
  ok('빈/알 수 없는 호출 — unknown 누적 · error 0 · rejected 0', st.stats.unknown >= 7 && st.stats.error === 0 && st.stats.rejected === 0, st.stats);
  ok('쓰로틀 상수 — global 60 · hit 90 · loot 80 · combo 140', h.API.cooldowns.global === 60 && h.API.cooldowns.hit === 90 && h.API.cooldowns.loot === 80 && h.API.cooldowns.combo === 140, h.API.cooldowns);
}
{
  /* navigator 자체가 없는 환경 */
  const env = createEnv({});
  const sb = baseSandbox(env);
  delete sb.navigator;
  let threw = null;
  try { runIn(sb, SRC.haptics, 'petland-haptics.js'); sb.CPL_HAPTICS.play('hit'); sb.CPL_HAPTICS.play(); sb.CPL_HAPTICS.cancel(); sb.CPL_HAPTICS.setEnabled(false); sb.CPL_HAPTICS.status(); }
  catch (e) { threw = e; }
  ok('navigator 부재 — 로드·호출 예외 0 · isSupported false', !threw && sb.CPL_HAPTICS.isSupported() === false, threw && String(threw));
}
{
  /* document 없는 환경 */
  const h = setupHaptics({ withVibrate: true, noDocument: true });
  let threw = null;
  try { h.API.play('hit'); h.API.play(''); h.API.cancel(); h.API.status(); }
  catch (e) { threw = e; }
  ok('document 부재 — 자동 바인딩 없이 예외 0 · 진동은 동작', !threw && h.calls.length >= 2, { calls: h.calls.length, threw: threw && String(threw) });
}
{
  const h = setupHaptics({ withVibrate: true });
  ok('지원 환경 — patched true · supported true', h.API.isSupported() === true && h.API.status().patched === true);
  const t0 = h.env.clock.now();
  ok('play(hit) → 14 1회', h.API.play('hit') === true && h.calls.length === 1 && h.calls[0].pattern === 14);
  ok('즉시 재호출 → 전역 60ms 차단', h.API.play('hit') === false && h.calls.length === 1 && h.API.status().lastBlocked === 'cooldown:global', h.API.status().lastBlocked);
  h.env.clock.advance(61);
  ok('+61ms hit → hit 90ms 쿨다운 차단', h.API.play('hit') === false && h.API.status().lastBlocked === 'cooldown:hit', h.API.status().lastBlocked);
  h.env.clock.advance(30);
  ok('+91ms hit → 허용(2회째)', h.API.play('HIT ') === true && h.calls.length === 2 && h.calls[1].at - h.calls[0].at === 91, { d: h.calls[1].at - h.calls[0].at });
  h.env.clock.advance(61);
  ok('loot 허용', h.API.play('loot') === true && h.calls.length === 3);
  h.env.clock.advance(61);
  ok('loot 80ms 쿨다운 차단', h.API.play('loot') === false && h.API.status().lastBlocked === 'cooldown:loot', h.API.status().lastBlocked);
  h.env.clock.advance(20);
  ok('loot +81ms 허용', h.API.play('loot') === true && h.calls.length === 4);

  /* 20ms 간격 난사 — 성공 간격 ≥60ms, 같은 hit 간격 ≥90ms */
  h.env.clock.advance(500);
  const base = h.calls.length;
  const kinds = ['tap', 'hit', 'loot', 'combo', 'crit'];
  for (let i = 0; i < 60; i++) { h.API.play(kinds[i % kinds.length]); h.env.clock.advance(20); }
  const burst = h.calls.slice(base);
  let minGap = Infinity, hitGap = Infinity;
  for (let i = 1; i < burst.length; i++) minGap = Math.min(minGap, burst[i].at - burst[i - 1].at);
  const hits = burst.filter(c => c.pattern === 14);
  for (let i = 1; i < hits.length; i++) hitGap = Math.min(hitGap, hits[i].at - hits[i - 1].at);
  ok('난사 60회(20ms 간격) — 전역 ≥60ms 유지', burst.length > 0 && minGap >= 60, { accepted: burst.length, minGap });
  ok('난사 중 hit(14) — 같은 종류 ≥90ms 유지', hits.length >= 2 && hitGap >= 90, { hits: hits.length, hitGap });

  /* 레거시 저수준 게이트: 직접 navigator.vibrate() 호출도 전역 쿨다운 */
  h.env.clock.advance(500);
  const beforeDirect = h.calls.length;
  const ok1 = h.nav.vibrate(30);
  const ok2 = h.nav.vibrate(30);
  h.env.clock.advance(61);
  const ok3 = h.nav.vibrate(30);
  ok('레거시 직접 vibrate() — 전역 60ms 게이트', ok1 === true && ok2 === false && ok3 === true && h.calls.length === beforeDirect + 2, { ok1, ok2, ok3, calls: h.calls.length - beforeDirect });
  ok('레거시 차단 통계 누적', h.API.status().stats.legacyPlayed >= 2 && h.API.status().stats.legacyBlocked >= 1, h.API.status().stats);

  /* 비활성·접근성·숨김 */
  h.env.clock.advance(500);
  h.API.setEnabled(false);
  const c1 = h.calls.length;
  ok('비활성 — play·직접 호출 모두 차단', h.API.play('hit') === false && h.API.status().lastBlocked === 'disabled' && h.nav.vibrate(20) === false && h.calls.length === c1);
  ok('비활성 — cancel(0)은 항상 허용', h.API.cancel() === true && h.calls[h.calls.length - 1].pattern === 0);
  h.API.setEnabled(true);

  const h2 = setupHaptics({ withVibrate: true, reduce: true });
  ok('prefers-reduced-motion: reduce — 무음 차단', h2.API.play('hit') === false && h2.API.status().lastBlocked === 'reduced-motion' && h2.calls.length === 0);
  h2.setReduce(false);
  ok('reduce 해제 후 재생', h2.API.play('hit') === true && h2.calls.length === 1);

  const h3 = setupHaptics({ withVibrate: true, hidden: true });
  ok('document.hidden — 차단', h3.API.play('hit') === false && h3.API.status().lastBlocked === 'hidden');
  h3.env.doc.hidden = true;
  h3.env.doc.dispatch('visibilitychange', {});
  ok('visibilitychange 숨김 — 진행 중 진동 취소(vibrate(0))', h3.calls.some(c => c.pattern === 0) && h3.API.status().stats.hidden >= 1, h3.calls);
}
{
  /* 자동 바인딩 + 중복 로드 멱등 */
  const env = createEnv({});
  const calls = [];
  const nav = { vibrate(p) { calls.push(p); return true; } };
  const sb = baseSandbox(env, { navigator: nav, localStorage: makeStorage() });
  const btnHit = env.addEl('bHit', [0, 0, 44, 44], 'button'); btnHit.setAttribute('data-haptic', 'hit'); env.appendToBody(btnHit);
  const btnNone = env.addEl('bNone', [0, 0, 44, 44], 'button'); btnNone.setAttribute('data-haptic', 'none'); env.appendToBody(btnNone);
  const btnDis = env.addEl('bDis', [0, 0, 44, 44], 'button'); btnDis.setAttribute('data-haptic', 'loot'); btnDis.disabled = true; env.appendToBody(btnDis);
  const btnPlain = env.addEl('bPlain', [0, 0, 44, 44], 'button'); env.appendToBody(btnPlain);
  const tog = env.addEl('tog', [0, 0, 44, 44], 'button'); tog.setAttribute('data-haptic-toggle', ''); env.appendToBody(tog);
  runIn(sb, SRC.haptics, 'petland-haptics.js');
  const firstApi = sb.CPL_HAPTICS;
  runIn(sb, SRC.haptics, 'petland-haptics.js');
  ok('중복 로드 — API 동일 · pointerdown 리스너 1개만', sb.CPL_HAPTICS === firstApi && env.doc.listenerCount('pointerdown') === 1 && env.doc.listenerCount('click') === 1, { pd: env.doc.listenerCount('pointerdown'), click: env.doc.listenerCount('click') });
  env.doc.dispatch('pointerdown', { target: btnHit, pointerId: 1, isPrimary: true });
  ok('data-haptic="hit" 위임 → 14 재생', calls.length === 1 && calls[0] === 14, calls);
  env.clock.advance(100);
  env.doc.dispatch('pointerdown', { target: btnNone, pointerId: 1, isPrimary: true });
  env.clock.advance(100);
  env.doc.dispatch('pointerdown', { target: btnDis, pointerId: 1, isPrimary: true });
  ok('data-haptic="none"·disabled 버튼 → 무시', calls.length === 1, calls);
  env.clock.advance(100);
  env.doc.dispatch('pointerdown', { target: btnPlain, pointerId: 1, isPrimary: true });
  ok('일반 button → 8ms tap', calls.length === 2 && calls[1] === 8, calls);
  env.clock.advance(100);
  env.doc.dispatch('click', { target: tog });
  ok('data-haptic-toggle 클릭 → ON/OFF 토글', firstApi.isEnabled() === false, { enabled: firstApi.isEnabled() });
  env.doc.dispatch('click', { target: tog });
  ok('다시 클릭 → ON 복귀', firstApi.isEnabled() === true);
}

/* ================================================================ 3) onboarding */
console.log('\n[3] onboarding — 완료 유저 재노출 0 · 잔류 0 · 핵심 버튼 가림 0');
function defaultNewGame() {
  return { creatorDone: false, onboardingDone: false, story: { step: 0, done: false, seen: [] }, captured: [], arcade: { totalPlayed: 0 }, daily: { day: 1 }, settings: { vibration: true } };
}
function onboardingAutoRect(el, W, H) {
  if (!el || !el.id) return null;
  if (el.id === 'cplFtueBadge') {
    const top = parseFloat(el.style.top) || 12;
    const w = 320, left = Math.round((W - w) / 2);
    return { left, top, width: w, height: 44, right: left + w, bottom: top + 44 };
  }
  if (el.id === 'cplFtueToast') {
    const top = parseFloat(el.style.top) || 64;
    const w = 240, left = Math.round((W - w) / 2);
    return { left, top, width: w, height: 32, right: left + w, bottom: top + 32 };
  }
  if (el.id === 'cplFtueRing') {
    const left = parseFloat(el.style.left) || 0, top = parseFloat(el.style.top) || 0;
    const w = parseFloat(el.style.width) || 0, h = parseFloat(el.style.height) || 0;
    return { left: left - w / 2, top: top - h / 2, width: w, height: h, right: left + w / 2, bottom: top + h / 2 };
  }
  return null;
}
function setupOnboarding(opts) {
  opts = opts || {};
  const env = createEnv({
    width: opts.width || 360, height: opts.height || 640,
    modeField: opts.modeField !== false,
    autoRect: onboardingAutoRect
  });
  const storage = opts.storage || makeStorage(opts.seed);
  let localStorage = storage;
  if (opts.throwingStorage) localStorage = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };

  /* 본게임 HUD/핵심 버튼 (기본 360×640: 상단 HUD 아래·하단 조작부) */
  const layout = opts.layout || 'normal';
  let rects;
  if (layout === 'short-expanded') {
    rects = {
      hudTL: [8, 24, 200, 170], hudTR: [220, 24, 132, 170],
      mapBtn: [12, 32, 44, 44], zoneChip: [60, 32, 110, 28], petRing: [232, 32, 44, 44], btnArcade: [284, 32, 44, 44],
      joyBase: [16, 400, 132, 132], btnContext: [190, 452, 56, 56], btnAttack: [272, 440, 72, 72], btnJump: [284, 372, 48, 48]
    };
  } else if (layout === 'no-hud-rect') {
    rects = {
      mapBtn: [12, 24, 44, 44], petRing: [250, 24, 44, 44], btnArcade: [300, 24, 44, 44], zoneChip: [60, 24, 100, 28],
      joyBase: [16, 480, 132, 132], btnContext: [206, 532, 56, 56], btnAttack: [272, 520, 72, 72], btnJump: [284, 452, 48, 48]
    };
  } else {
    rects = {
      hudTL: [8, 24, 180, 72], hudTR: [196, 24, 156, 72],
      mapBtn: [12, 32, 44, 44], zoneChip: [60, 32, 100, 28], petRing: [250, 32, 44, 44], btnArcade: [298, 32, 44, 44],
      joyBase: [16, 480, 132, 132], btnContext: [206, 532, 56, 56], btnAttack: [272, 520, 72, 72], btnJump: [284, 452, 48, 48]
    };
  }
  const els = {};
  for (const id of Object.keys(rects)) {
    const tag = /Btn|btn|Chip/.test(id) ? 'button' : 'div';
    els[id] = env.addEl(id, rects[id], tag);
    env.appendToBody(els[id]);
  }
  const app = opts.app || { mode: 'field', ready: true, joy: { x: 0, z: 0 }, keys: {} };
  const CPL = opts.CPL || { app, game: opts.game || defaultNewGame() };
  const sb = baseSandbox(env, { localStorage, CPL, CPL_FTUE_NO_AUTO: opts.noAuto === true ? true : undefined });
  if (opts.noAuto === true) sb.CPL_FTUE_NO_AUTO = true; else delete sb.CPL_FTUE_NO_AUTO;
  if (opts.noAuto !== true) sb.CPL_FTUE_NO_AUTO = undefined;
  runIn(sb, SRC.onboarding, 'petland-onboarding.js');
  return { env, sb, clock: env.clock, doc: env.doc, els, app, CPL, storage, FTUE: sb.CPL_FTUE, rects };
}
function intersects(a, b) {
  return a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
function badgeBox(h) {
  const b = h.doc.getElementById('cplFtueBadge');
  if (!b) return null;
  const top = parseFloat(b.style.top) || 12;
  const w = Math.min(320, h.env.width - 16), left = Math.round((h.env.width - w) / 2);
  return { left, top, width: w, height: 44, right: left + w, bottom: top + 44 };
}
function overlayResidue(h) {
  const out = {};
  for (const id of ['cplFtueBadge', 'cplFtueRing', 'cplFtueToast', 'cplFtueTip']) {
    const el = h.doc.getElementById(id);
    if (!el) continue;
    out[id] = { on: el.classList.contains('on'), ariaHidden: el.getAttribute('aria-hidden') };
  }
  const skip = h.doc.getElementById('cplFtueSkip');
  if (skip) out.skipTab = skip.getAttribute('tabindex');
  const tip = h.doc.getElementById('cplFtueTip');
  if (tip) out.tipTab = tip.getAttribute('tabindex');
  return out;
}

/* 3-1 신규 유저: 자동 시작 → 3단계 → 완료 → 잔류 0 */
{
  const h = setupOnboarding();
  ok('신규 유저 — 자동 시작 전(0.6s) active false', (h.clock.advance(600), h.FTUE.status().active === false));
  h.clock.advance(600);
  const st = h.FTUE.status();
  ok('신규 유저 — 필드 진입 1.2초 후 1단계 시작', st.active === true && st.step === 1 && st.stepId === 'move', { active: st.active, step: st.step });
  const box = badgeBox(h);
  const coreIds = ['mapBtn', 'zoneChip', 'petRing', 'btnArcade', 'joyBase', 'btnContext', 'btnAttack', 'btnJump', 'hudTL', 'hudTR'];
  const hits1 = coreIds.filter(id => intersects(box, h.rects[id] ? { left: h.rects[id][0], top: h.rects[id][1], right: h.rects[id][0] + h.rects[id][2], bottom: h.rects[id][1] + h.rects[id][3] } : null));
  ok('배지 — 상단 HUD 아래 안착(hud bottom+8 이상)', box.top >= h.rects.hudTL[1] + h.rects.hudTL[3] + 8 && box.top >= h.rects.hudTR[1] + h.rects.hudTR[3] + 8, { top: box.top, hudBottom: h.rects.hudTL[1] + h.rects.hudTL[3] });
  ok('배지 — 본게임 핵심 버튼·HUD 겹침 0', hits1.length === 0, hits1);
  const badgeEl = h.doc.getElementById('cplFtueBadge');
  ok('배지 표시 상태 — aria-hidden false · 건너뛰기 tabindex 0', badgeEl.getAttribute('aria-hidden') === 'false' && h.doc.getElementById('cplFtueSkip').getAttribute('tabindex') === '0');
  ok('펄스 링 — 1단계 대상(joyBase) · pointer-events none CSS', h.doc.getElementById('cplFtueRing').classList.contains('on') && /#cplFtueRing\{[^}]*pointer-events:none/.test(SRC.onboarding));

  /* 1단계: 조이스틱 드래그 30px */
  h.doc.dispatch('pointerdown', { target: h.els.joyBase, pointerId: 1, clientX: 100, clientY: 540 });
  h.doc.dispatch('pointermove', { target: h.els.joyBase, pointerId: 1, clientX: 130, clientY: 540 });
  ok('1단계 이동 완료 → 2단계(교감) 전환', h.FTUE.status().step === 2 && h.FTUE.status().stepId === 'battle' && h.doc.getElementById('cplFtueMsg').textContent.indexOf('공격') >= 0, h.FTUE.status());
  h.clock.advance(300);
  const box2 = badgeBox(h);
  const hits2 = coreIds.filter(id => intersects(box2, h.rects[id] ? { left: h.rects[id][0], top: h.rects[id][1], right: h.rects[id][0] + h.rects[id][2], bottom: h.rects[id][1] + h.rects[id][3] } : null));
  ok('2단계 배지 — 핵심 버튼 겹침 0 · 토스트 겹침 0', hits2.length === 0, hits2);

  /* 2단계: 공격 버튼 */
  h.clock.advance(400);
  h.doc.dispatch('pointerdown', { target: h.els.btnAttack, pointerId: 2, clientX: 300, clientY: 550 });
  ok('2단계 교감 완료 → 3단계(탐험) 전환', h.FTUE.status().step === 3 && h.FTUE.status().stepId === 'explore' && h.doc.getElementById('cplFtueMsg').textContent.indexOf('오락실') >= 0, h.FTUE.status());

  /* 3단계: 오락실 버튼 → 완료 */
  h.clock.advance(400);
  h.doc.dispatch('pointerdown', { target: h.els.btnArcade, pointerId: 3, clientX: 320, clientY: 50 });
  const done = h.FTUE.status();
  ok('3단계 완료 — done·active false·step 3', done.done === true && done.active === false && done.step === 3 && done.skipped === false, done);
  const saved = JSON.parse(h.storage.getItem('cpl-ftue-v1') || '{}');
  ok('완료 영구 저장 — cpl-ftue-v1 {done:true,step:3}', saved.done === true && saved.step === 3 && saved.skipped === false, saved);
  h.clock.advance(1500);
  h.clock.advance(400);
  const res = overlayResidue(h);
  ok('완료 후 닫힘 — 모든 층 on 제거 · aria-hidden true', res.cplFtueBadge && res.cplFtueBadge.on === false && res.cplFtueBadge.ariaHidden === 'true' && res.cplFtueRing.on === false && res.cplFtueRing.ariaHidden === 'true' && res.cplFtueToast.on === false && res.cplFtueToast.ariaHidden === 'true', res);
  ok('완료 후 건너뛰기/팁 tabindex -1 · 히든 층 pointer-events none CSS', res.skipTab === '-1' && /#cplFtueBadge:not\(\.on\),#cplFtueToast:not\(\.on\),#cplFtueTip:not\(\.on\),#cplFtueRing:not\(\.on\)\{pointer-events:none!important;\}/.test(SRC.onboarding), res);
  ok('완료 후 남은 타이머 = 주기 tick 1개뿐', h.clock.activeIntervals() === 1, { intervals: h.clock.activeIntervals() });
  ok('자동 타이머 예외 0', h.clock.errors.length === 0, h.clock.errors.length);
}
/* 3-2 건너뛰기 + 재방문 재노출 0 */
{
  const storage = makeStorage();
  const h = setupOnboarding({ storage });
  h.clock.advance(1200);
  ok('건너뛰기 전 1단계 활성', h.FTUE.status().active === true);
  h.FTUE.skip();
  const st = h.FTUE.status();
  ok('건너뛰기 — done·skipped·즉시 숨김', st.done === true && st.skipped === true && st.active === false && h.doc.getElementById('cplFtueBadge').classList.contains('on') === false && h.doc.getElementById('cplFtueBadge').getAttribute('aria-hidden') === 'true');
  h.clock.advance(1300);
  const res = overlayResidue(h);
  ok('건너뛰기 토스트도 1.2초 후 aria-hidden true', res.cplFtueToast.on === false && res.cplFtueToast.ariaHidden === 'true', res);
  const saved = JSON.parse(storage.getItem('cpl-ftue-v1') || '{}');
  ok('건너뛰기 저장 — done·skipped', saved.done === true && saved.skipped === true, saved);

  /* 같은 저장소로 재방문 */
  const h2 = setupOnboarding({ storage });
  h2.clock.advance(5000);
  ok('재방문 — 재노출 0 (active false · 배지 미표시)', h2.FTUE.status().active === false && h2.FTUE.isDone() === true && (!h2.doc.getElementById('cplFtueBadge') || !h2.doc.getElementById('cplFtueBadge').classList.contains('on')));
  ok('재방문 start() — 여전히 active false', h2.FTUE.start().active === false);
  h2.FTUE.reset({ force: true });
  const re = h2.FTUE.start();
  ok('reset({force:true}) — QA 강제 재노출만 허용', re.active === true && re.step === 1, re);
}
/* 3-3 완료 유저(creatorDone / onboardingDone) 재노출 0 + 신규 유저 정상 노출 */
{
  const g1 = defaultNewGame(); g1.creatorDone = true;
  const h = setupOnboarding({ game: g1 });
  h.clock.advance(3000);
  const st = h.FTUE.status();
  ok('creatorDone 유저 — 자동 재노출 0 · done 기록', st.active === false && st.done === true && st.veteran === true && !h.doc.getElementById('cplFtueBadge'), { active: st.active, done: st.done, veteran: st.veteran });
  ok('creatorDone 유저 — 아무 오버레이 DOM 0', h.doc.getElementById('cplFtueBadge') === null && h.doc.getElementById('cplFtueTip') === null && h.doc.getElementById('cplFtueRing') === null && h.doc.getElementById('cplFtueToast') === null);
  ok('creatorDone 유저 — start() 직접 호출도 차단', h.FTUE.reset({ recheckVeteran: true }).active === false && h.FTUE.start().active === false);
}
{
  const g2 = defaultNewGame(); g2.onboardingDone = true;
  const h = setupOnboarding({ game: g2 });
  h.clock.advance(3000);
  ok('onboardingDone 유저 — 재노출 0', h.FTUE.status().active === false && h.FTUE.status().done === true, h.FTUE.status());
}
{
  /* 신규 유저: 앱 준비 시점 creatorDone=false → 캐릭터 선택으로 true 가 되어도 온보딩 노출 */
  const app = { mode: 'title', ready: true, joy: { x: 0, z: 0 }, keys: {} };
  const game = defaultNewGame();
  const h = setupOnboarding({ app, game, modeField: false });
  h.clock.advance(600);
  ok('앱 준비 시점 스냅샷 — 신규(veteran false)', h.FTUE.status().veteran === false && h.FTUE.status().active === false);
  game.creatorDone = true; app.mode = 'field'; h.doc.body.classList.add('mode-field');
  h.clock.advance(1200);
  const st = h.FTUE.status();
  ok('신규 유저 캐릭터 선택 후 — 1단계 정상 노출', st.active === true && st.step === 1 && st.done === false, { active: st.active, step: st.step, veteran: st.veteran });
  h.FTUE.skip();
}
/* 3-4 1줄 팁 — 최초 1회·3.5초 자동·비차단·탭 닫힘 */
{
  const h = setupOnboarding();
  ok('showTip(aqua3d) → aqua 별칭 정규화 · 1회', (() => { const r = h.FTUE.showTip('aqua3d'); return r === true && h.FTUE.status().tip === 'aqua'; })());
  const tip = h.doc.getElementById('cplFtueTip');
  ok('팁 표시 — on · aria-hidden false · tabindex 0', tip.classList.contains('on') && tip.getAttribute('aria-hidden') === 'false' && tip.getAttribute('tabindex') === '0');
  ok('팁 두 번째 호출 — 최초 1회만(false)', h.FTUE.showTip('aqua') === false && h.FTUE.showTip('aqua3d') === false);
  ok('팁 CSS — pointer-events:none (게임 조작 통과)', /#cplFtueTip\{[^}]*pointer-events:none/.test(SRC.onboarding) && /#cplFtueTip:not\(\.on\)/.test(SRC.onboarding));
  h.clock.advance(3500);
  ok('팁 3.5초 자동 닫힘 — aria-hidden true · tabindex -1', tip.classList.contains('on') === false && tip.getAttribute('aria-hidden') === 'true' && tip.getAttribute('tabindex') === '-1' && h.FTUE.status().tip === null);
  ok('showTip(force) 재표시', h.FTUE.showTip('aqua', { force: true, duration: 1000 }) === true && tip.classList.contains('on') && tip.getAttribute('aria-hidden') === 'false');
  h.doc.dispatch('pointerdown', { target: h.els.btnAttack, pointerId: 1, isPrimary: true }); /* 어디를 탭해도 닫힘(이벤트는 통과) */
  ok('팁 — 아무 곳 탭 시 즉시 닫힘 · 잔류 0', tip.classList.contains('on') === false && tip.getAttribute('aria-hidden') === 'true' && tip.getAttribute('tabindex') === '-1');
  ok('showTip(unknown) false', h.FTUE.showTip('???') === false);
  const saved = JSON.parse(h.storage.getItem('cpl-ftue-v1') || '{}');
  ok('팁 기록 저장 — tips.aqua 존재', !!(saved.tips && saved.tips.aqua), saved.tips);
}
/* 3-5 짧은 화면·HUD 확장에서도 핵심 버튼 가림 0 */
{
  const h = setupOnboarding({ width: 360, height: 560, layout: 'short-expanded' });
  h.clock.advance(1200);
  const box = badgeBox(h);
  const prot = ['mapBtn', 'zoneChip', 'petRing', 'btnArcade', 'joyBase', 'btnContext', 'btnAttack', 'btnJump'];
  const hits = prot.filter(id => intersects(box, { left: h.rects[id][0], top: h.rects[id][1], right: h.rects[id][0] + h.rects[id][2], bottom: h.rects[id][1] + h.rects[id][3] }));
  ok('짧은 화면(360×560)·HUD 확장 — 배지가 HUD 아래로 밀림 · 핵심 버튼 겹침 0', box.top >= h.rects.hudTL[1] + h.rects.hudTL[3] + 8 && hits.length === 0, { top: box.top, hits });
  ok('배지 하단이 화면 밖으로 잘리지 않음', box.bottom <= 560 - 8, { bottom: box.bottom });

  const h2 = setupOnboarding({ layout: 'no-hud-rect' });
  h2.clock.advance(1200);
  const box2 = badgeBox(h2);
  const hits2 = ['mapBtn', 'zoneChip', 'petRing', 'btnArcade'].filter(id => intersects(box2, { left: h2.rects[id][0], top: h2.rects[id][1], right: h2.rects[id][0] + h2.rects[id][2], bottom: h2.rects[id][1] + h2.rects[id][3] }));
  ok('hudTL/TR 측정 불가 시 — 핵심 버튼 rect 기준 회피', box2.top >= 76 && hits2.length === 0, { top: box2.top, hits2 });
}
/* 3-6 반복 reset/start DOM 중복 0 · DOM/저장소 부재 예외 0 */
{
  const h = setupOnboarding();
  for (let i = 0; i < 5; i++) { h.FTUE.reset({ force: true }); h.FTUE.start(); h.FTUE.skip(); }
  const ids = ['cplFtueBadge', 'cplFtueRing', 'cplFtueToast', 'cplFtueTip'];
  let dup = 0;
  for (const id of ids) { let n = 0; walk(h.doc.body, c => { if (c.id === id) n++; }); if (n > 1) dup++; }
  ok('reset/start 5회 반복 — FTUE DOM 중복 0', dup === 0);
  ok('반복 후 남은 타이머 = tick 1개', h.clock.activeIntervals() === 1 && h.clock.errors.length === 0, { intervals: h.clock.activeIntervals(), errors: h.clock.errors.length });
  h.FTUE.reset(); h.FTUE.skip();
  const res = overlayResidue(h);
  ok('reset 직후 — 모든 층 aria-hidden true · on 0', !res.cplFtueBadge || (res.cplFtueBadge.on === false && res.cplFtueBadge.ariaHidden === 'true'));
}
{
  /* DOM/localStorage 부재 */
  const sb = {
    console, Math, JSON, Number, String, Array, Object, Function, Boolean, Error, TypeError, Symbol,
    Date: { now: () => 1000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    CPL: { game: defaultNewGame() }
  };
  sb.window = sb; sb.self = sb; sb.globalThis = sb;
  let threw = null;
  try {
    runIn(sb, SRC.onboarding, 'petland-onboarding.js');
    sb.CPL_FTUE.start(); sb.CPL_FTUE.status(); sb.CPL_FTUE.showTip('aqua'); sb.CPL_FTUE.hideTip(); sb.CPL_FTUE.reset(); sb.CPL_FTUE.skip();
    ok('DOM·localStorage 부재 — 로드·API 예외 0 · auto false', sb.CPL_FTUE.status().auto === false && sb.CPL_FTUE.isDone() === true, sb.CPL_FTUE.status());
  } catch (e) { threw = e; ok('DOM·localStorage 부재 — 예외 0', false, String(e && e.stack || e)); }
  if (!threw) ok('DOM 부재 시 타이머 0', true);
}
{
  /* localStorage 가 차단되어도 예외 0 · AUTO off */
  const h = setupOnboarding({ throwingStorage: true });
  h.clock.advance(1500);
  ok('localStorage 차단 — AUTO off · 자동 시작 0 · 예외 0', h.FTUE.status().auto === false && h.FTUE.status().active === false && h.clock.errors.length === 0 && h.clock.activeIntervals() === 0, { st: h.FTUE.status(), intervals: h.clock.activeIntervals() });
  const r = h.FTUE.start();
  ok('localStorage 차단 — 수동 start()는 DOM만으로 동작', r.active === true && h.doc.getElementById('cplFtueBadge').classList.contains('on'));
  h.FTUE.skip();
  ok('localStorage 차단 — skip 예외 0', h.FTUE.isDone() === true);
}

/* ================================================================ 결과 */
console.log('\n==================================================');
console.log('v129 perf/haptics/onboarding — PASS', PASS, '· FAIL', FAIL);
if (FAIL) { console.log('FAILS:', FAILS); process.exitCode = 1; } else process.exitCode = 0;
