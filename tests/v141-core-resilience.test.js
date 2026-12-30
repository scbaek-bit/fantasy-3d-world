/* v141 병렬 4 — 저장 호환(SAVE_KEY)·오디오 피크/리미터·WSS 8인 멀티 전수 점검 회귀 테스트 (브라우저 0 · Node vm 전용)
   실행: node tests/v141-core-resilience.test.js
   검증:
   ① 게임 세이브 cube-pet-land-v37-save — v24·v36·v35 구버전 마이그레이션 · 빈 객체/잘린 JSON/비객체 손상 복구(원문 백업) ·
      숫자/문자열/구조 손상 정화(NaN 0) · __proto__ 프로토타입 오염 0 · 캡처/파티/nextUid 정규화 · 최신 버전 저장본 보호
   ② js/audio.js — 2단 리미터(소프트 컴프 -14dB 8:1 → 브릭월 리미터 -3dB 20:1) · 폭주 SFX 보이스 캡(9) · 예외 0 ·
      백그라운드 복귀 safeResume 중복 호출 0(Pending Promise 누수 0) · 무음/음소거 복구
   ③ js/petland-wss-mp.js — 절전 복귀 20회 재연결(소켓/타이머/리스너 누수 0) · 8인 정원 초과 결정적 분산 · 방 분리(광장/방코드/아쿠아/점수) ·
      중복 닉네임 자동 구분(실제 D.ensureUniqueName) · __proto__·깨진 패킷·분할/병합 MQTT 패킷 방어 */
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
function section(t) { console.log('\n' + t); }
const srcOf = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const tick = () => new Promise(r => setImmediate(r));
async function flush(n) { for (let i = 0; i < (n || 8); i++) await tick(); }

function makeStore(seed) {
  const map = Object.create(null);
  Object.keys(seed || {}).forEach(k => { map[k] = typeof seed[k] === 'string' ? seed[k] : JSON.stringify(seed[k]); });
  const touched = [];
  const store = {
    _map: map, _touched: touched, _throwGet: false, _throwSet: false,
    getItem(k) { k = String(k); touched.push(['get', k]); if (store._throwGet) throw new Error('get-boom'); return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem(k, v) { k = String(k); touched.push(['set', k]); if (store._throwSet) throw new Error('quota'); map[k] = String(v); },
    removeItem(k) { k = String(k); touched.push(['remove', k]); delete map[k]; }
  };
  return store;
}
function scanNonFinite(obj, prefix, depth, out) {
  if (depth > 7 || obj == null) return out;
  if (typeof obj === 'number') { if (!Number.isFinite(obj)) out.push(prefix + '=' + obj); return out; }
  if (typeof obj === 'object') {
    let keys = []; try { keys = Object.keys(obj); } catch (e) {}
    for (const k of keys) { let v; try { v = obj[k]; } catch (e) { continue; } scanNonFinite(v, prefix + '.' + k, depth + 1, out); }
  }
  return out;
}

/* ================================================================ 하네스 ① 게임 세이브 (실제 petland-data.js + petland-v96-core.js) */
function loadGameSave(store) {
  const logs = [];
  const sandbox = {
    console: { log() { }, warn() { }, error(...a) { logs.push(a.map(x => (x && x.stack) || String(x)).join(' ')); } },
    localStorage: store, Date,
    setTimeout() { return 1; }, clearTimeout() { }, setInterval() { return 1; }, clearInterval() { },
    document: { querySelector() { return null; }, querySelectorAll() { return []; }, getElementById() { return null; }, createElement() { return { style: { setProperty() { } }, setAttribute() { }, appendChild() { }, classList: { add() { }, remove() { }, toggle() { } } }; }, addEventListener() { } },
    Image: function () { this.complete = false; this.naturalWidth = 0; }, navigator: {}, addEventListener() { }
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  sandbox.CPL = { W: {}, UI: {} };   /* 실제 부팅에서는 petland-world/ui 가 먼저 채운다 */
  const ctx = vm.createContext(sandbox);
  const errs = [];
  for (const f of ['js/petland-data.js', 'js/petland-v96-core.js']) {
    try { vm.runInContext(srcOf(f), ctx, { filename: f }); } catch (e) { errs.push(f + ': ' + (e && e.message)); }
  }
  return { sandbox, ctx, D: sandbox.CPL, logs, errs };
}
function saveCase(seed) {
  const store = makeStore(seed); const h = loadGameSave(store); const D = h.D;
  if (!D) return { store, h, D: null, err: 'CPL missing', ret: null };
  let ret = null, err = null;
  try { ret = D.load(); } catch (e) { err = e && e.message; }
  return { store, h, D, ret, err };
}

/* ================================================================ 하네스 ② 오디오 (가짜 AudioContext — 게인/커넥트 정밀 기록) */
function makeFakeAC(opts) {
  opts = opts || {};
  const log = { gainOps: [], connects: [], comps: [], sources: 0, nodes: 0 };
  function param(v, sink) {
    return {
      value: v == null ? 0 : v,
      setValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'set', v: v2, t: t }); return this; },
      exponentialRampToValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'exp', v: v2, t: t }); return this; },
      linearRampToValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'lin', v: v2, t: t }); return this; },
      cancelScheduledValues() { return this; }, cancelAndHoldAtTime() { return this; }
    };
  }
  function node(kind, extra) { log.nodes++; return Object.assign({ _kind: kind, _to: [], connect(dest) { this._to.push(dest); log.connects.push([kind, (dest && dest._kind) || '?']); }, disconnect() { } }, extra || {}); }
  function AC() { this.state = opts.initialState || 'suspended'; this.currentTime = 0; this.sampleRate = 44100; this.destination = { _kind: 'destination' }; this.resumeCalls = 0; this.suspendCalls = 0; AC.instances.push(this); }
  AC.instances = [];
  AC.prototype.resume = function () {
    this.resumeCalls++;
    if (opts.resumeThrows) throw new Error('resume-boom');
    if (opts.resumeUndefined) return undefined;
    if (opts.resumeStaySuspended) { this._pendingResume = Promise.resolve(); return this._pendingResume; }
    this.state = 'running'; return Promise.resolve();
  };
  AC.prototype.suspend = function () { this.suspendCalls++; if (opts.suspendThrows) throw new Error('suspend-boom'); this.state = 'suspended'; return Promise.resolve(); };
  AC.prototype.createGain = function () { return node('gain', { gain: param(0, log.gainOps) }); };
  AC.prototype.createOscillator = function () { log.sources++; return node('osc', { type: 'sine', frequency: param(440), detune: param(0), start() { }, stop() { } }); };
  AC.prototype.createBiquadFilter = function () { return node('filter', { type: 'lowpass', frequency: param(1000), Q: param(1), gain: param(0) }); };
  AC.prototype.createBufferSource = function () { log.sources++; return node('bufsrc', { buffer: null, loop: false, playbackRate: param(1), start() { }, stop() { } }); };
  AC.prototype.createConvolver = function () { return node('conv', { buffer: null }); };
  AC.prototype.createDynamicsCompressor = function () {
    if (opts.dcThrowsAt && opts.dcThrowsAt.indexOf(log.comps.length) >= 0) throw new Error('dc-boom');
    const c = node('comp', { threshold: param(-24), knee: param(30), ratio: param(12), attack: param(0.003), release: param(0.25), reduction: 0 });
    log.comps.push(c); return c;
  };
  AC.prototype.createBuffer = function () { return { duration: 0.5, getChannelData() { return new Float32Array(1); } }; };
  AC.prototype.decodeAudioData = function (ab, res) { res({ duration: 0.5 }); };
  return { AC, log };
}
function loadAudio(opts) {
  opts = opts || {};
  const { AC, log } = makeFakeAC(opts);
  const listeners = { window: {}, document: {} }; const intervals = []; const pref = Object.assign({}, opts.pref || {});
  const doc = { hidden: false, addEventListener(t, fn) { (listeners.document[t] = listeners.document[t] || []).push(fn); }, removeEventListener() { } };
  let wall = opts.wall || 1700000000000;
  function VmDate(...a) { return a.length ? new Date(...a) : new Date(wall); }
  VmDate.now = () => wall; VmDate.UTC = Date.UTC; VmDate.parse = Date.parse; VmDate.prototype = Date.prototype;
  const sandbox = {
    console, document: doc, Date: VmDate,
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14)', platform: 'Linux', maxTouchPoints: 0 },
    localStorage: { getItem(k) { return Object.prototype.hasOwnProperty.call(pref, k) ? pref[k] : null; }, setItem(k, v) { pref[k] = String(v); }, removeItem(k) { delete pref[k]; } },
    setInterval(fn, ms) { intervals.push({ fn: fn, ms: ms }); return intervals.length; }, clearInterval() { },
    setTimeout() { return 1; }, clearTimeout() { },
    fetch() { return Promise.resolve({ ok: false, status: 404 }); },
    Audio: function (src) { this.src = src; this.paused = true; this.volume = 0; this.loop = false; this.preload = ''; this.crossOrigin = ''; this.addEventListener = function () { }; this.play = function () { this.paused = false; return Promise.resolve(); }; this.pause = function () { this.paused = true; }; },
    addEventListener(t, fn) { (listeners.window[t] = listeners.window[t] || []).push(fn); }, removeEventListener() { }
  };
  sandbox.AudioContext = AC;
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  let err = null; try { vm.runInContext(srcOf('js/audio.js'), ctx, { filename: 'audio.js' }); } catch (e) { err = e; }
  return {
    err, sandbox, ctx, GA: sandbox.GameAudio, doc, intervals, listeners, log, AC,
    fire(where, t) { (listeners[where][t] || []).forEach(fn => fn({ type: t })); },
    setWall(v) { wall = v; }, getWall() { return wall; },
    listenerCount() { let n = 0; Object.keys(listeners.window).forEach(k => n += listeners.window[k].length); Object.keys(listeners.document).forEach(k => n += listeners.document[k].length); return n; }
  };
}

/* ================================================================ 하네스 ③ WSS (가짜 WebSocket + MQTT + 실제 D.ensureUniqueName) */
const TE_H = new TextEncoder();
function encVar(n) { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; }
function mqttPublish(topic, payloadStr, qos, pid) {
  const tb = TE_H.encode(String(topic)), pb = TE_H.encode(String(payloadStr));
  const pidLen = qos ? 2 : 0;
  const body = new Uint8Array(2 + tb.length + pidLen + pb.length);
  body[0] = (tb.length >> 8) & 255; body[1] = tb.length & 255; body.set(tb, 2);
  if (qos) { body[2 + tb.length] = ((pid || 1) >> 8) & 255; body[3 + tb.length] = (pid || 1) & 255; }
  body.set(pb, 2 + tb.length + pidLen);
  const rl = encVar(body.length);
  const out = new Uint8Array(1 + rl.length + body.length); out[0] = 0x30 | ((qos || 0) << 1); out.set(rl, 1); out.set(body, 1 + rl.length);
  return out;
}
/* 실제 petland-data.js 의 cleanPlayerName · ensureUniqueName 을 그대로 사용하기 위한 데이터 샌드박스 */
const DATA_CTX = (function () {
  const st = makeStore({});
  const sb = { console: { log() { }, warn() { }, error() { } }, localStorage: st, Date, setTimeout() { return 1; }, clearTimeout() { }, setInterval() { return 1; }, clearInterval() { } };
  sb.window = sb; sb.globalThis = sb;
  const c = vm.createContext(sb);
  try { vm.runInContext(srcOf('js/petland-data.js'), c, { filename: 'petland-data.js' }); } catch (e) { }
  return sb.CPL;
})();

function loadWss(opts) {
  opts = opts || {};
  const state = { now: 1000, wall: 1700000000000 };
  const docListeners = {}, winListeners = {}; const recv = [], sockets = [];
  class FakeWS { constructor(url, proto) { this.url = url; this.proto = proto; this.readyState = 0; this.sent = []; sockets.push(this); } send(b) { this.sent.push(b); } close() { this.readyState = 3; } }
  const doc = { hidden: false, addEventListener(t, fn) { (docListeners[t] = docListeners[t] || []).push(fn); }, removeEventListener() { }, querySelector() { return null; }, getElementById() { return null; }, createElement() { return { style: { }, setAttribute() { }, addEventListener() { }, appendChild() { }, insertBefore() { }, classList: { add() { }, remove() { }, toggle() { }, contains() { return false; } } }; } };
  const MP = { peers: Object.create(null), conns: [], auto: { on: false, idx: 1, busy: false, timer: null, gen: 0, errType: '' }, status: 'solo', _onData(id, data) { recv.push({ id: id, data: data }); } };
  const D = {
    W: { multiplayer: MP }, UI: { toast() { }, arcade: null }, game: { time: 0.3, daily: { day: 1 }, dayCount: 1 },
    playerName() { return opts.myName || '테스터'; },
    cleanPlayerName(s, allowEmpty) { return DATA_CTX.cleanPlayerName(s, allowEmpty); },
    ensureUniqueName(name, peers) { return DATA_CTX.ensureUniqueName(name, peers); },
    leader() { return { key: 'dog' }; }
  };
  function VmDate(...a) { return a.length ? new Date(...a) : new Date(state.wall); }
  VmDate.now = () => state.wall; VmDate.UTC = Date.UTC; VmDate.parse = Date.parse; VmDate.prototype = Date.prototype;
  const timers = { t: new Map(), i: new Map(), id: 1 };
  const M = Object.create(Math); M.random = () => (opts.rand != null ? opts.rand : 0.5);
  const sandbox = {
    console, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, Map, Promise, Date: VmDate, Math: M, performance: { now: () => state.now }, document: doc, WebSocket: FakeWS, CPL: D,
    setTimeout(fn, ms) { const id = timers.id++; timers.t.set(id, { fn: fn, at: state.now + (ms || 0) }); return id; }, clearTimeout(id) { timers.t.delete(id); },
    setInterval(fn, ms) { const id = timers.id++; timers.i.set(id, { fn: fn, ms: ms || 0, at: state.now + (ms || 0) }); return id; }, clearInterval(id) { timers.i.delete(id); },
    addEventListener(t, fn) { (winListeners[t] = winListeners[t] || []).push(fn); }, removeEventListener() { }
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  let err = null; try { vm.runInContext(srcOf('js/petland-wss-mp.js'), ctx, { filename: 'petland-wss-mp.js' }); } catch (e) { err = e; }
  const api = sandbox.CPL_WSS_MP;
  return {
    err, sandbox, ctx, D, MP, api, recv, sockets, doc, state, docListeners, winListeners, timers,
    fireDoc(t) { (docListeners[t] || []).forEach(fn => fn({ type: t })); },
    fireWin(t, ev) { (winListeners[t] || []).forEach(fn => fn(ev || { type: t })); },
    connect(sock) { sock.readyState = 1; if (sock.onopen) sock.onopen(); sock.readyState = 1; if (sock.onmessage) sock.onmessage({ data: new Uint8Array([0x20, 0x02, 0x00, 0x00]).buffer }); },
    publish(sock, topic, payload) { if (sock.onmessage) sock.onmessage({ data: mqttPublish(topic, payload).buffer }); },
    raw(sock, bytes) { if (sock.onmessage) sock.onmessage({ data: bytes instanceof ArrayBuffer ? bytes : bytes.buffer.slice(bytes.byteOffset || 0, (bytes.byteOffset || 0) + bytes.byteLength) }); },
    advance(ms) {
      const end = state.now + ms;
      while (state.now < end) {
        const step = Math.min(end - state.now, 50); state.now += step; state.wall += step;
        for (const ent of [...timers.t]) { if (ent[1].at <= state.now) { timers.t.delete(ent[0]); try { ent[1].fn(); } catch (e) { } } }
        for (const ent of [...timers.i]) { if (ent[1].at <= state.now) { ent[1].at += ent[1].ms || 1; try { ent[1].fn(); } catch (e) { } } }
      }
    }
  };
}
function sentTexts(sock) { return sock.sent.map(b => { try { return new TextDecoder().decode(b); } catch (e) { return ''; } }); }

(async function main() {

  /* ================================================================ 0) 문법 · 불변 키 */
  section('[0] 문법 · 불변 키');
  {
    let syn = true, err = '';
    for (const f of ['js/petland-data.js', 'js/petland-v96-core.js', 'js/audio.js', 'js/petland-wss-mp.js']) {
      try { new vm.Script(srcOf(f), { filename: f }); } catch (e) { syn = false; err += f + ': ' + (e && e.message) + ' '; }
    }
    ok('4파일 문법 오류 0', syn, err);
    const core = srcOf('js/petland-v96-core.js');
    ok("SAVE_KEY 불변 = 'cube-pet-land-v37-save'", /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(core));
    ok('SAVE_VERSION 불변 = 37', /D\.SAVE_VERSION\s*=\s*37\s*;/.test(core));
    ok('ranking SAVE_KEY 도 v37 동일', /var SAVE_KEY = 'cube-pet-land-v37-save';/.test(srcOf('js/petland-ranking.js')));
    ok('LEGACY_SAVE_KEYS 상수 문자열 그대로(v34~v19)', /D\.LEGACY_SAVE_KEYS = \['cube-pet-land-v34-save', 'cube-pet-land-v33-save', 'cube-pet-land-v32-save', 'cube-pet-land-v31-save', 'cube-pet-land-v30-save', 'cube-pet-land-v29-save', 'cube-pet-land-v28-save', 'cube-pet-land-v27-save', 'cube-pet-land-v26-save', 'cube-pet-land-v25-save', 'cube-pet-land-v24-save', 'cube-pet-land-v23-save', 'cube-pet-land-v22-save', 'cube-pet-land-v21-save', 'cube-pet-land-v20-save', 'cube-pet-land-v19-save'\];/.test(core));
  }

  /* ================================================================ 1) 게임 세이브 SAVE_KEY */
  section('[1] 게임 세이브 cube-pet-land-v37-save — 마이그레이션 · 손상 복구 · NaN 0');
  {
    const v24 = { version: 24, coins: 777, snacks: 12, treats: 9, captured: [{ uid: 1, key: 'dog', lvl: 5, xp: 30, aura: 'none' }], party: [1], nextUid: 2, hero: { cls: 'mage', gearLv: 2, lvl: 7, xp: 5, tint: 0 }, playerName: '옛날', arcade: { games: { rush: { best: 99, plays: 3 } } } };
    const v36 = Object.assign({}, v24, { version: 36 });
    const v35 = Object.assign({}, v24, { version: 35 });

    // 1-a) v24 레거시 키만 있을 때 → 마이그레이션 + 데이터 보존 + 원본 키 유지
    {
      const r = saveCase({ 'cube-pet-land-v24-save': v24 });
      ok('v24 레거시 키: 예외 0 · 로드 성공 · saveBlocked 없음', !r.h.errs.length && r.err === null && r.ret === true && !r.D.saveBlockedReason, r.h.errs.concat(r.err || []));
      const g = r.D.game;
      ok('v24 데이터 유실 0 (coins 777 · pet 1마리 · hero mage Lv7 · 닉네임 옛날)', g.coins === 777 && g.captured.length === 1 && g.captured[0].key === 'dog' && g.hero.cls === 'mage' && g.hero.lvl === 7 && g.playerName === '옛날', { coins: g.coins, cap: g.captured.length, hero: g.hero, name: g.playerName });
      ok('v24 → v37 승격 저장 · 원본 v24 키 보존', r.D.save() === true && JSON.parse(r.store._map['cube-pet-land-v37-save']).version === 37 && !!r.store._map['cube-pet-land-v24-save']);
      ok('v24 로드 후 비정상 숫자 0', scanNonFinite(g, 'g', 0, []).length === 0, scanNonFinite(g, 'g', 0, []));
    }
    // 1-b) v36·v35 레거시 키도 보완 마이그레이션
    for (const [label, payload, ver] of [['v36', v36, 36], ['v35', v35, 35]]) {
      const r = saveCase({ ['cube-pet-land-' + label + '-save']: payload });
      ok(label + ' 레거시 키: 로드 성공 · 데이터 보존(coins 777 · hero mage Lv7) · v37 승격', r.ret === true && !r.D.saveBlockedReason && r.D.game.coins === 777 && r.D.game.hero.lvl === 7 && r.D.save() && JSON.parse(r.store._map['cube-pet-land-v37-save']).version === 37, { ret: r.ret, blocked: r.D.saveBlockedReason, coins: r.D.game.coins });
      ok(label + ' 키(version ' + ver + ') → v37 비정상 숫자 0', scanNonFinite(r.D.game, 'g', 0, []).length === 0);
    }
    // 1-c) v36 페이로드가 현재 키(v37)에 들어 있어도 보존
    {
      const r = saveCase({ 'cube-pet-land-v37-save': v36 });
      ok('v37 키에 v36 페이로드(version 36): 데이터 보존 · v37 승격', r.ret === true && r.D.game.coins === 777 && r.D.game.playerName === '옛날' && r.D.save() && JSON.parse(r.store._map['cube-pet-land-v37-save']).version === 37);
    }
    // 1-d) 빈 객체 · 잘린 JSON · 비객체 JSON → 손상 복구(원문 백업 + 기본 상태 + 부팅 계속)
    const corruptShapes = [
      ['빈 객체 {}', '{}', 'shape'],
      ['잘린 JSON', '{"version":37,"coins":120,"captured":[', 'json'],
      ['null', 'null', 'shape'],
      ['배열 []', '[]', 'shape'],
      ['숫자 123', '123', 'shape'],
      ['문자열 "x"', '"x"', 'shape'],
      ['인식 불가 객체 {foo:1}', '{"foo":1,"bar":2}', 'shape']
    ];
    for (const [label, raw, reason] of corruptShapes) {
      const r = saveCase({ 'cube-pet-land-v37-save': raw });
      const backupRaw = r.store._map['cube-pet-land-v37-save-corrupt'];
      let backup = null; try { backup = JSON.parse(backupRaw); } catch (e) { }
      ok('손상 세이브(' + label + '): 예외 0 · 차단 없음 · 기본 상태 복구', !r.h.errs.length && r.err === null && r.ret === true && !r.D.saveBlockedReason && r.D.game.coins === 120 && Array.isArray(r.D.game.captured), { ret: r.ret, blocked: r.D.saveBlockedReason, err: r.err });
      ok('손상 원문 백업(cube-pet-land-v37-save-corrupt): raw 보존 · reason ' + reason, !!backup && backup.raw === raw && backup.reason === reason && backup.saveKey === 'cube-pet-land-v37-save', backup && { reason: backup.reason, len: (backup.raw || '').length });
      const savedNow = (() => { try { return JSON.parse(r.store._map['cube-pet-land-v37-save']); } catch (e) { return null; } })();
      ok('복구 후 v37 키 정상 저장본으로 교체 · NaN 0', !!savedNow && savedNow.version === 37 && scanNonFinite(r.D.game, 'g', 0, []).length === 0);
    }
    // 1-e) 더 최신 버전 저장본은 덮어쓰지 않고 자동 저장 차단(보호)
    {
      const raw = JSON.stringify({ version: 99, coins: 5, captured: [] });
      const r = saveCase({ 'cube-pet-land-v37-save': raw });
      ok('최신 버전(99) 저장본: 덮어쓰기 차단(saveBlockedReason) · load false · 원문 보존', r.ret === false && !!r.D.saveBlockedReason && r.store._map['cube-pet-land-v37-save'] === raw && !r.store._map['cube-pet-land-v37-save-corrupt'], { ret: r.ret, blocked: !!r.D.saveBlockedReason });
      ok('최신 버전 차단 중 D.save() false(자동 저장 중단)', r.D.save() === false);
    }
    // 1-f) 부분 손상(문자열/객체/배열이 숫자·구조 자리에) → 예외 0 · NaN 0 · 타입 정화
    {
      const bad = {
        version: 37, coins: 'abc', snacks: null, treats: {}, nextUid: { a: 1 },
        captured: [{ key: 'dog', lvl: {}, xp: {} }, { uid: 5, key: 'cat', lvl: 999, xp: -5, color: {}, aura: 'weird' }, null, 'junk', { key: 'nope' }],
        party: [5, 5, 99, null],
        hero: { cls: 'mage', lvl: 'z', xp: {}, gearLv: 'q' },
        arcade: { games: { rush: 'x' }, master: [1, 2], tickets: 'many', svUpgrades: { atk: 'x' } },
        daily: { day: 'x', coinsEarned: 'oops' }, dungeon: 7, vip: [1], market: 9, story: [1, 2],
        furniture: { rug: 5 }, settings: { muted: 'yes', sfx: 'loud' }, gacha: 'x', shop: 'x', storyAI: [1, 2],
        grants: 'x', hudLayout: 'x', furnSlots: [1, 2], furnSlots2: 'x', playerName: 12345
      };
      bad.furniture = { rug: 5, table: { n: 'x', lv: 'y' }, bad: null };
      const r = saveCase({ 'cube-pet-land-v37-save': JSON.stringify(bad) });
      const g = r.D.game;
      const nonFinite = scanNonFinite(g, 'g', 0, []);
      ok('부분 손상 저장본: 예외 0 · 차단 없음 · 로드 성공', !r.h.errs.length && r.err === null && r.ret === true && !r.D.saveBlockedReason, { ret: r.ret, err: r.err });
      ok('부분 손상: NaN/Infinity 0 (전 필드 재귀 스캔)', nonFinite.length === 0, nonFinite.slice(0, 8));
      ok('숫자 자리 문자열/객체 → 정화(coins 는 number · hero.lvl 1 · hero.xp 0 · 장비 1)', typeof g.coins === 'number' && g.coins === 120 && g.hero.lvl === 1 && g.hero.xp === 0 && g.hero.gearLv === 1 && (g.coins + 1) === 121, { coins: g.coins, hero: g.hero });
      ok('불리언 자리 문자열 muted:\'yes\' → 실제 boolean · sfx "loud" → 기본 0.95', typeof g.settings.muted === 'boolean' && typeof g.settings.sfx === 'number' && g.settings.sfx === 0.95, g.settings);
      ok('captured 정화: 잡항목 제거(2마리) · lvl 1..30 · xp≥0 · uid 양의 정수 · color/aura 정리', g.captured.length === 2 && g.captured.every(c => Number.isInteger(c.uid) && c.uid >= 1 && c.lvl >= 1 && c.lvl <= 30 && c.xp >= 0 && typeof c.color === 'string' && (c.aura === 'none' || !!r.D.AURA[c.aura])) && g.captured[1].lvl === 30, g.captured);
      ok('party 중복 제거([5,5,99,null] → [5])', g.party.length === 1 && g.party[0] === 5, g.party);
      ok('nextUid 유한 정수 ≥ 최대 uid+1', Number.isInteger(g.nextUid) && g.nextUid >= Math.max(1, ...g.captured.map(c => c.uid + 1)), g.nextUid);
      ok('furniture 구조 정화(rug n/lv 숫자 · table · 손상 항목 제외)', g.furniture.rug && typeof g.furniture.rug.n === 'number' && typeof g.furniture.rug.lv === 'number' && g.furniture.table && typeof g.furniture.table.n === 'number' && !g.furniture.bad, g.furniture);
      ok('arcade/tickets/daily 숫자 정화 · arena 응답 예외 0', typeof g.arcade.tickets === 'number' && typeof g.daily.day === 'number' && typeof g.arcade.games.rush.best === 'number' && typeof g.arcade.svUpgrades.atk === 'number', { tickets: g.arcade.tickets, day: g.daily.day });
      ok('playerName 숫자 → 문자열 정리', typeof g.playerName === 'string', g.playerName);
    }
    // 1-g) __proto__ / constructor 오염 0 (top-level · nested)
    {
      const raw = '{"version":37,"__proto__":{"polluted":true},"settings":{"__proto__":{"polluted2":true,"sfx":"x"},"muted":false},"hero":{"__proto__":{"hacked":1}},"captured":[{"uid":1,"key":"dog","lvl":1,"xp":0,"__proto__":{"p3":1}}],"arcade":{"__proto__":{"p4":1},"games":{}}}';
      const r = saveCase({ 'cube-pet-land-v37-save': raw });
      const g = r.D.game;
      ok('_proto_ 최상위·settings·hero·captured·arcade 키 제거 · 오염 0', r.ret === true && ({}).polluted === undefined && g.settings.polluted2 === undefined && g.hero.hacked === undefined && !Object.prototype.hasOwnProperty.call(g.settings, '__proto__') && !Object.prototype.hasOwnProperty.call(g.hero, '__proto__') && vm.runInContext('Object.prototype.polluted === undefined && ({}).polluted2 === undefined && ({}).hacked === undefined', r.h.ctx), { sp: g.settings.polluted2, hh: g.hero.hacked });
      ok('오염 시도 후에도 settings.muted boolean · sfx 숫자 정상', typeof g.settings.muted === 'boolean' && typeof g.settings.sfx === 'number');
    }
    // 1-h) 현재 키 손상 + 살릴 구버전(v24) → 구버전 복구 + 손상 원문 백업
    {
      const r = saveCase({ 'cube-pet-land-v37-save': '{bad', 'cube-pet-land-v24-save': v24 });
      ok('현재 키 손상 + 정상 v24 레거시: v24 데이터(coins 777) 복구 · 차단 없음', r.ret === true && !r.D.saveBlockedReason && r.D.game.coins === 777 && r.D.game.playerName === '옛날', { ret: r.ret, coins: r.D.game.coins });
      ok('손상 원문 백업 유지 · v24 원본 키 유지', JSON.parse(r.store._map['cube-pet-land-v37-save-corrupt']).raw === '{bad' && !!r.store._map['cube-pet-land-v24-save']);
    }
    // 1-i) 레거시 키만 깨져 있을 때 → 차단 없이 새 게임 시작 · 깨진 레거시 원문 보존
    {
      const r = saveCase({ 'cube-pet-land-v24-save': '{broken' });
      ok('깨진 레거시만 존재: 차단 없음 · 새 기본 상태로 부팅 계속 · 레거시 원문 보존', r.ret === true && !r.D.saveBlockedReason && r.D.game.coins === 120 && r.store._map['cube-pet-land-v24-save'] === '{broken', { ret: r.ret, blocked: r.D.saveBlockedReason });
      ok('깨진 레거시 원문은 corrupt 백업에도 기록', (() => { try { return JSON.parse(r.store._map['cube-pet-land-v37-save-corrupt']).reason === 'legacy'; } catch (e) { return false; } })());
    }
    // 1-j) 정상 왕복 + 현재 키 우선순위 + v24에는 없는 새 필드 기본값
    {
      const st = makeStore({});
      const r = loadGameSave(st); const D = r.D; const had0 = D.load();
      D.game.coins = 4321; D.game.captured.push({ uid: 1, key: 'dog', lvl: 9, xp: 77, aura: 'fire', color: 'gold' }); D.game.party = [1]; D.game.hero = { cls: 'rogue', gearLv: 3, lvl: 12, xp: 200, tint: 0 }; D.game.playerName = '테스터'; D.game.evoGold = 4; D.game.shop.gems = 55;
      const saved = D.save();
      const r2 = loadGameSave(st); const D2 = r2.D; const had = D2.load();
      ok('빈 저장소: load false → 새 게임 · 정상 왕복 저장/복원 데이터 동일', had0 === false && saved === true && had === true && D2.game.coins === 4321 && D2.game.captured[0].lvl === 9 && D2.game.captured[0].color === 'gold' && D2.game.hero.cls === 'rogue' && D2.game.hero.lvl === 12 && D2.game.playerName === '테스터' && D2.game.evoGold === 4 && D2.game.shop.gems === 55, { coins: D2.game.coins, hero: D2.game.hero });
      ok('정상 저장본 로드 후 NaN 0', scanNonFinite(D2.game, 'g', 0, []).length === 0);
    }
    {
      const r = saveCase({ 'cube-pet-land-v37-save': { version: 37, coins: 999, hero: { cls: 'knight' } }, 'cube-pet-land-v24-save': v24 });
      ok('현재 키(v37) 우선: 레거시보다 v37 값(coins 999) 사용', r.ret === true && r.D.game.coins === 999);
    }
    // 1-k) v24 에 없던 v96 필드 기본값 보장
    {
      const r = saveCase({ 'cube-pet-land-v24-save': v24 });
      const g = r.D.game;
      ok('v24 → v96 신규 구조 기본값 생성(shop.gems 120 · gacha.pity · storyAI · 신규 7게임)', !!g.shop && g.shop.gems === 120 && !!g.gacha.pity && !!g.storyAI && !!g.arcade.games.tileking && typeof g.arcade.games.tileking.best === 'number', { gems: g.shop && g.shop.gems });
    }
    // 1-l) 저장소 쓰기 실패(quota) 중 손상 복구도 예외 0
    {
      const st = makeStore({ 'cube-pet-land-v37-save': '{}' }); const h = loadGameSave(st);
      st._throwSet = true; let e = null, ret = null;
      try { ret = h.D.load(); } catch (err) { e = err.message; }
      ok('quota(쓰기 실패) 상태에서도 손상 복구 로드 예외 0 · 차단 없음', e === null && ret === true && !h.D.saveBlockedReason, { e: e, ret: ret });
      ok('quota 중 D.save() false 반환(예외 0)', h.D.save() === false);
    }
    // 1-m) 과대 도감(2만 마리) — 빠른 로드 · NaN 0
    {
      const big = { version: 37, coins: 10, captured: new Array(20000).fill(0).map((_, i) => ({ uid: i + 1, key: 'dog', lvl: 1, xp: 0 })) };
      const t0 = Date.now(); const r = saveCase({ 'cube-pet-land-v37-save': JSON.stringify(big) }); const dt = Date.now() - t0;
      ok('도감 2만 마리 저장본: 로드 <3000ms · nextUid 20001 · NaN 0', r.ret === true && dt < 3000 && r.D.game.nextUid === 20001 && r.D.game.captured.length === 20000 && scanNonFinite(r.D.game, 'g', 0, []).length === 0, dt + 'ms');
    }
    // 1-n) D.reset 은 v37 · 보완 레거시(v36/v35)·corrupt 백업까지 정리
    {
      const st = makeStore({ 'cube-pet-land-v37-save': '{}', 'cube-pet-land-v36-save': v36, 'cube-pet-land-v35-save': v35 }); const h = loadGameSave(st);
      h.D.load(); h.D.reset();
      ok('D.reset: v37·v36·v35·corrupt 백업 제거 후 새 v37 저장', !st._map['cube-pet-land-v36-save'] && !st._map['cube-pet-land-v35-save'] && !st._map['cube-pet-land-v37-save-corrupt'] && JSON.parse(st._map['cube-pet-land-v37-save']).version === 37, Object.keys(st._map));
    }
  }

  /* ================================================================ 2) 오디오 */
  section('[2] js/audio.js — 2단 리미터(−3dB) · SFX 폭주 · safeResume 누수 0 · 무음 복구');
  {
    // 2-a) 리미터 2단 체인 설정·배선
    {
      const h = loadAudio({});
      ok('오디오 로드 예외 0 · GameAudio 설치', !h.err && !!h.GA, h.err && h.err.message);
      let e0 = null; try { h.fire('window', 'pointerdown'); } catch (e) { e0 = e.message; }
      const ac = h.AC.instances[0];
      ok('첫 터치 → AudioContext 1개 · running · unlocked', e0 === null && h.AC.instances.length === 1 && ac && ac.resumeCalls === 1 && h.GA.isRunning() === true, { inst: h.AC.instances.length, resume: ac && ac.resumeCalls });
      const comp = h.GA.v135.compSettings(), lim = h.GA.v135.limiterSettings();
      ok('1단 소프트 컴프레서 -14dB · 8:1 (knee 8)', comp && comp.threshold === -14 && comp.ratio === 8 && h.log.comps[0] && h.log.comps[0].knee.value === 8, comp);
      ok('2단 브릭월 리미터 -3dB · 20:1 (knee 0) · limiterOn true', lim && lim.threshold === -3 && lim.ratio === 20 && h.GA.v135.limiterOn() === true && h.log.comps[1] && h.log.comps[1].knee.value === 0, lim);
      const kinds = h.log.connects.map(c => c.join('>'));
      ok('마스터 배선 master → comp → limiter → destination', kinds.indexOf('gain>comp') >= 0 && kinds.filter(k => k === 'comp>comp').length >= 1 && kinds.indexOf('comp>destination') >= 0, kinds.slice(0, 5));
      ok('마스터 게인 0.92 · sfxGain 0.95 · musicGain 0.62 (무음 아님)', h.GA.status().masterGain === 0.92 && h.GA.status().sfxGain === 0.95 && h.GA.status().musicGain === 0.62, { m: h.GA.status().masterGain, s: h.GA.status().sfxGain });
      // 리미터 정적 전달함수: 어떤 입력에도 0 dBFS(1.0) 미달 → 클리핑 0
      const throughLimiter = (inp) => { const db = 20 * Math.log10(inp); let c = db; if (c > -14) c = -14 + (c + 14) / 8; let d = c; if (d > -3) d = -3 + (d + 3) / 20; return Math.pow(10, d / 20); };
      let worstReal = 0, worstExtreme = 0;
      for (const inp of [0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024]) worstReal = Math.max(worstReal, throughLimiter(inp));
      for (const inp of [1024, 4096, 65536, 1e6]) worstExtreme = Math.max(worstExtreme, throughLimiter(inp));
      ok('2단 리미터 전달함수: 현실 폭주 입력(≤1024) 출력 ≤ 0.71(-3dB) · 극단(1e6)도 < 1.0(0dBFS) → 하드 클리핑 0', worstReal <= 0.71 && worstExtreme < 1.0, { worstRealDb: +(20 * Math.log10(worstReal)).toFixed(2), worstExtremeDb: +(20 * Math.log10(worstExtreme)).toFixed(2) });
    }
    // 2-b) 리미터 생성 실패 폴백 — 예외 0 · 연결 유지 · 재생 가능
    for (const [label, cfg, expectLim] of [['컴프 생성 실패', { dcThrowsAt: [0] }, false], ['리미터만 생성 실패', { dcThrowsAt: [1] }, false], ['둘 다 실패', { dcThrowsAt: [0, 1] }, false]]) {
      const h = loadAudio(cfg); let e = null;
      try { h.fire('window', 'pointerdown'); h.GA.click(); h.GA.impact(true, 2, 'boss', 3, 'sword_1handed'); } catch (err) { e = err.message; }
      const kinds = h.log.connects.map(c => c.join('>'));
      const hasDest = kinds.indexOf('gain>destination') >= 0 || kinds.indexOf('comp>destination') >= 0;
      ok(label + ': 예외 0 · destination 연결 유지 · limiterOn ' + expectLim, e === null && h.AC.instances.length === 1 && h.GA.isRunning() && h.GA.v135.limiterOn() === expectLim && hasDest, { e: e, kinds: kinds.slice(0, 4) });
    }
    // 2-c) SFX 폭주 (30라운드 × 전 API + impact/boom) — 예외 0 · 보이스 캡 9 · 비정상 게인 0
    {
      const h = loadAudio({}); h.fire('window', 'pointerdown');
      const ac = h.AC.instances[0];
      const names = Object.keys(h.GA).filter(k => typeof h.GA[k] === 'function');
      const skip = ['unlock', 'toggle', 'setMuted', 'setVolumes', 'stopAllBgm', 'setMood', 'minigameMood', 'setAmbient', 'sizzle', 'setCombatMode', 'startTitle'];
      let errs = {}, maxVoices = 0, maxPerRoundSources = 0; const rounds = 30;
      for (let r = 0; r < rounds; r++) {
        ac.currentTime = r * 0.5;
        const before = h.log.sources;
        for (const n of names) {
          if (skip.indexOf(n) >= 0) continue;
          try { h.GA[n](r, 1, 'sword_1handed'); } catch (e) { errs[n] = e.message; }
        }
        try {
          h.GA.impact(true, 2, 'boss', 8, 'sword_1handed'); h.GA.impact(false, 1, 'armor', 3, 'axe_1handed');
          h.GA.hit(true, 2, 'boss', 8, 'sword_1handed'); h.GA.hit(false, 0, 'flesh', 0, 'dagger');
          h.GA.whoosh(2, 'sword_1handed'); h.GA.arcadeAction('blockClear', 5, 1); h.GA.m3Combo(6); h.GA.boom(); h.GA.overdrive(); h.GA.parry(); h.GA.bossFanfare(); h.GA.bowShot();
        } catch (e) { errs.loop = e.message; }
        maxVoices = Math.max(maxVoices, h.GA.status().sfxVoices);
        maxPerRoundSources = Math.max(maxPerRoundSources, h.log.sources - before);
      }
      ok('SFX 폭주 30라운드: 예외 0', Object.keys(errs).length === 0, errs);
      ok('보이스 캡: 활성 보이스 최대 ≤ 9 (sfxCap ' + h.GA.status().sfxCap + ')', maxVoices <= 9 && h.GA.status().sfxCap === 9, { maxVoices: maxVoices });
      ok('라운드당 소스 생성 상한 ≤ 9 (무제한 증식 0)', maxPerRoundSources <= 9, maxPerRoundSources);
      const bad = h.log.gainOps.filter(g => typeof g.v !== 'number' || !Number.isFinite(g.v) || (g.op === 'exp' && g.v <= 0) || (g.op === 'exp' && g.v > 4));
      ok('폭주 중 모든 Gain 예약값 유한 · exponential 0<v≤4 (NaN/0 램프 0)', bad.length === 0, bad.slice(0, 3));
      ok('폭주 후 마스터/효과 게인 유지(무음 고착 0)', h.GA.status().masterGain === 0.92 && h.GA.status().sfxGain === 0.95 && h.GA.isRunning() === true);
    }
    // 2-d) 이상 인자(undefined·NaN·Infinity·객체·문자열·음수) 전 API — 예외 0 · NaN 램프 0
    {
      const h = loadAudio({}); h.fire('window', 'pointerdown');
      const names = Object.keys(h.GA).filter(k => typeof h.GA[k] === 'function');
      const skip = ['unlock', 'toggle', 'setMuted', 'setVolumes', 'stopAllBgm', 'setAmbient', 'sizzle', 'setCombatMode'];
      const weird = [undefined, null, NaN, Infinity, -Infinity, -1, 1e9, 'abc', {}, [], true];
      let errs = {};
      for (const n of names) {
        if (skip.indexOf(n) >= 0) continue;
        for (const a of weird) { try { h.GA[n](a, a, a); } catch (e) { errs[n] = (errs[n] || '') + ' ' + e.message; } }
      }
      const bad = h.log.gainOps.filter(g => typeof g.v !== 'number' || !Number.isFinite(g.v) || (g.op === 'exp' && g.v <= 0));
      ok('이상 인자 전 API 호출: 예외 0 · NaN/0 exponential 램프 0', Object.keys(errs).length === 0 && bad.length === 0, { errs: errs, bad: bad.slice(0, 3) });
    }
    // 2-e) safeResume Pending Promise 누수 0 — 한 번의 탭(6이벤트)·복귀가 겹쳐도 resume 1건만
    {
      const h = loadAudio({}); h.fire('window', 'pointerdown'); await flush(2);
      const ac = h.AC.instances[0];
      ac.state = 'suspended';
      let resolvers = []; let calls = 0;
      ac.resume = function () { calls++; return new Promise(res => { resolvers.push(res); }); };
      let e = null;
      try { ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach(t => h.fire('window', t)); } catch (err) { e = err.message; }
      ok('한 번의 탭(6 이벤트) 중 resume 요청은 정확히 1건 (Pending Promise 중복 0)', e === null && calls === 1 && resolvers.length === 1, { calls: calls });
      h.doc.hidden = false; h.fire('document', 'visibilitychange');
      ok('같은 Pending 중 복귀 이벤트 추가 → 여전히 resume 1건', calls === 1, calls);
      resolvers.forEach(r => r()); await flush(2);
      h.fire('window', 'pointerdown');
      ok('Pending 해소 후 다음 복귀에서 재시도 1건(resume 누적 2)', calls === 2 && resolvers.length === 2, calls);
      resolvers[1](); await flush(2);
    }
    // 2-f) bgmTick 자동 재개 스로틀(800ms) — 같은 시각 50틱 연속에도 resume 1건
    {
      const h = loadAudio({ resumeStaySuspended: true }); h.fire('window', 'pointerdown');
      await flush(2);
      const ac = h.AC.instances[0];
      const base = ac.resumeCalls;
      const tickIv = h.intervals.filter(iv => iv.ms === 50);
      let thrown = 0;
      for (let i = 0; i < 50; i++) { try { tickIv.forEach(iv => iv.fn()); } catch (e) { thrown++; } }
      await flush(2);
      const afterBurst = ac.resumeCalls - base;
      h.setWall(h.getWall() + 801); tickIv.forEach(iv => iv.fn()); await flush(2);
      const after801 = ac.resumeCalls - base;
      ok('bgmTick: suspended 50틱 연속(같은 시각) → 자동 resume 1건 · 801ms 후 1건 추가 (스로틀 정상)', thrown === 0 && afterBurst === 1 && after801 === 2, { afterBurst: afterBurst, after801: after801, thrown: thrown });
    }
    // 2-g) 백그라운드 hide/show 50회 왕복 — 컨텍스트/인터벌/리스너 누수 0 · resume/suspend 1:1
    {
      const h = loadAudio({}); h.fire('window', 'pointerdown'); await flush(2);
      const ac = h.AC.instances[0];
      const r0 = ac.resumeCalls, s0 = ac.suspendCalls, iv0 = h.intervals.length, lc0 = h.listenerCount();
      let errs = 0;
      for (let i = 0; i < 50; i++) {
        try {
          h.doc.hidden = true; h.fire('document', 'visibilitychange'); await flush(1);
          h.doc.hidden = false; h.fire('document', 'visibilitychange'); await flush(1);
        } catch (e) { errs++; }
      }
      ok('hide/show 50회: 예외 0 · resume 50 · suspend 50 · AudioContext 1개 유지', errs === 0 && ac.resumeCalls - r0 === 50 && ac.suspendCalls - s0 === 50 && h.AC.instances.length === 1, { r: ac.resumeCalls - r0, s: ac.suspendCalls - s0, inst: h.AC.instances.length });
      ok('hide/show 50회: 인터벌·리스너 수 증가 0 (누수 0)', h.intervals.length === iv0 && h.listenerCount() === lc0, { iv: h.intervals.length, iv0: iv0, lc: h.listenerCount(), lc0: lc0 });
      ok('복귀 후 상태 running · isRunning true · masterGain 0.92', ac.state === 'running' && h.GA.isRunning() === true && h.GA.status().masterGain === 0.92);
    }
    // 2-h) 무음/음소거 복구 — 저장된 muted=true 로드 → 해제 → 소리 복원 · 볼륨 0→복구
    {
      const h = loadAudio({ pref: { 'cpl-audio-pref-v1': JSON.stringify({ muted: true, bgm: 0.5, sfx: 0.7, voice: 0.8 }) } });
      h.fire('window', 'pointerdown'); await flush(2);
      const s1 = h.GA.status();
      ok('저장된 muted=true 복원: masterGain 0 · unlocked', s1.muted === true && s1.masterGain === 0 && h.GA.isMuted() === true, { m: s1.masterGain, muted: s1.muted });
      h.GA.setMuted(false);
      ok('음소거 해제 → masterGain 0.92 · isRunning · 소리 복구', h.GA.status().masterGain === 0.92 && h.GA.isRunning() === true && h.GA.isMuted() === false);
      h.GA.setVolumes({ sfx: 0, bgm: 0, voice: 0 });
      const s2 = h.GA.status();
      h.GA.setVolumes({ sfx: 0.95, bgm: 0.62, voice: 0.95 });
      const s3 = h.GA.status();
      ok('효과음 볼륨 0→0.95 복구 · sfxGain 반영', s2.sfxGain === 0 && s3.sfxGain === 0.95 && s3.musicGain === 0.62, { s2: s2.sfxGain, s3: s3.sfxGain });
      let e = null; try { h.GA.click(); h.GA.impact(true, 1, 'armor', 2, 'sword_1handed'); h.GA.overdrive(); } catch (err) { e = err.message; }
      ok('복구 후 SFX 호출 예외 0 · 보이스 활성', e === null && h.GA.status().sfxVoices > 0, { e: e, v: h.GA.status().sfxVoices });
      h.GA.setMuted(true); h.doc.hidden = true; h.fire('document', 'visibilitychange'); h.doc.hidden = false; h.fire('document', 'visibilitychange'); await flush(2); h.GA.setMuted(false);
      ok('음소거 중 백그라운드 왕복 후 해제 → masterGain 0.92 유지(무음 고착 0)', h.GA.status().masterGain === 0.92 && h.GA.isRunning() === true);
    }
    // 2-i) sizzle 반복 호출에도 인터벌 1개 · 백그라운드 복귀 후 정리
    {
      const h = loadAudio({}); h.fire('window', 'pointerdown'); await flush(2);
      const iv0 = h.intervals.length;
      for (let i = 0; i < 10; i++) h.GA.sizzle(true);
      const iv1 = h.intervals.length;
      h.GA.sizzle(false);
      ok('sizzle(true) 10회 반복 → 인터벌 +1개만 (누수 0)', iv1 - iv0 === 1, { d: iv1 - iv0 });
    }
  }

  /* ================================================================ 3) WSS 8인 멀티 */
  section('[3] js/petland-wss-mp.js — 절전 복귀 재연결 · 8인 정원 · 방 분리 · 중복 닉네임 · 악성 패킷');
  {
    // 3-a) 부팅 · 공용 1번 방 · 정원 8
    {
      const h = loadWss({ rand: 0.5 }); await flush();
      ok('WSS 로드 예외 0 · API 설치 · 부팅 시 1순위 브로커(Coreflux 443)', !h.err && !!h.api && h.sockets.length === 1 && h.sockets[0].url === 'wss://iot.coreflux.cloud:443/mqtt', h.err && h.err.message);
      h.connect(h.sockets[0]); await flush();
      const st = h.api.status();
      ok('CONNACK 후 online · 공용 1번(cpl-v1/pub/1) · 정원 8 · 1/8', st.ok && st.online && st.topic === 'cpl-v1/pub/1' && st.max === 8 && st.count === 1 && st.others === 0, { topic: st.topic, count: st.count });
    }
    // 3-b) 중복 닉네임 자동 구분 (실제 D.ensureUniqueName)
    {
      const h = loadWss({ myName: '큐비' }); h.connect(h.sockets[0]); await flush();
      const topic = 'cpl-v1/pub/1';
      h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: 'pa001', name: '큐비', x: 1, z: 1, mid: 'n1' }));
      h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: 'pa002', name: '큐비', x: 2, z: 2, mid: 'n2' }));
      h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: 'pa003', name: '큐비', x: 3, z: 3, mid: 'n3' }));
      h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: 'pa004', name: '큐비2', x: 4, z: 4, mid: 'n4' }));
      const disps = Object.keys(h.MP.peers).map(k => h.MP.peers[k].disp);
      const uniq = new Set(disps);
      ok('중복 닉네임 4명(큐비×3·큐비2) 전부 서로 다른 표시명(내 닉네임 큐비와도 충돌 0)', uniq.size === 4 && disps.indexOf('큐비') < 0 && disps.every(d => typeof d === 'string' && d.length <= 10), disps);
      ok('번호 접미 규칙(큐비2·큐비3·큐비4·큐비5)', ['큐비2', '큐비3', '큐비4', '큐비5'].every(d => uniq.has(d)), disps);
      h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: 'pa001', name: '큐비5', x: 5, z: 5, mid: 'n5' }));
      const after = Object.keys(h.MP.peers).map(k => h.MP.peers[k].disp);
      ok('피어 이름 변경(큐비→큐비5) 후에도 표시명 중복 0', new Set(after).size === after.length && h.MP.peers.pa001.name === '큐비5', after);
      const noticeSeen = h.recv.length;
      ok('표시명 길이 10 이하 · HTML 특수문자 0', after.every(d => d.length <= 10 && !/[<>"']/.test(d)));
    }
    // 3-c) 8인 정원 — 8명(나 포함) 유지, 9명째(8명 다른 사람) 가장 큰 peerId 1명만 다음 방으로
    {
      const h = loadWss({ rand: 0.99 }); h.connect(h.sockets[0]); await flush();
      const myId = h.api.status().myId; const topic = 'cpl-v1/pub/1';
      const smaller = []; for (let i = 1; i <= 8; i++) smaller.push('a00000' + i);
      // 7명 추가 = 나 포함 8명 → 이동 0
      for (let i = 0; i < 7; i++) h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: smaller[i], name: '친구' + i, x: i, z: i, mid: 'f' + i }));
      h.advance(1100); await flush();
      ok('나 포함 8명(정원 가득): 이동 0 · pub/1 유지 · count 8/8', h.api.status().idx === 1 && h.api.status().count === 8, { idx: h.api.status().idx, count: h.api.status().count });
      // 8번째 다른 사람 추가 = 9명 → 내 id 'p…' 가 가장 큼 → 내가 pub/2 로 이동
      h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: smaller[7], name: '친구7', x: 7, z: 7, mid: 'f7' }));
      ok('9명째 입장 직후 overflow 전 count 9(다른 8)', h.api.status().others === 8);
      h.advance(1100); await flush();
      const st = h.api.status();
      ok('9명(8+나): 가장 큰 peerId 인 내가 pub/2 로 자동 분산 · 새 방 피어 0 · count 1/8', myId > smaller[7] && st.idx === 2 && st.topic === 'cpl-v1/pub/2' && st.others === 0 && st.count === 1, { myId: myId, idx: st.idx, topic: st.topic });
      const rawSent = h.sockets[0].sent;
      const hasUnsubPub1 = rawSent.some(b => b && b[0] === 0xA2 && new TextDecoder().decode(b).indexOf('cpl-v1/pub/1') >= 0);
      const hasSubPub2 = rawSent.some(b => b && b[0] === 0x82 && new TextDecoder().decode(b).indexOf('cpl-v1/pub/2') >= 0);
      ok('이동 시 pub/1 에 bye 발행 · pub/1 UNSUBSCRIBE(0xA2) · pub/2 SUBSCRIBE(0x82) 패킷 전송', sentTexts(h.sockets[0]).some(t => t.indexOf('"t":"bye"') >= 0) && hasUnsubPub1 && hasSubPub2, { bye: sentTexts(h.sockets[0]).some(t => t.indexOf('"t":"bye"') >= 0), unsub: hasUnsubPub1, sub: hasSubPub2 });
      h.advance(1100); await flush();
      ok('pub/2 에서 추가 분산 없음(idx 2 유지)', h.api.status().idx === 2);
    }
    // 3-c-2) 내가 가장 큰 id 가 아니면 이동하지 않음
    {
      const h = loadWss({ rand: 0.5 }); h.connect(h.sockets[0]); await flush();
      const myId = h.api.status().myId; const topic = 'cpl-v1/pub/1';
      const others = ['z9zzzzz', 'a000001', 'a000002', 'a000003', 'a000004', 'a000005', 'a000006', 'a000007'];
      ok('준비: z9zzzzz > 내 id > a000001', 'z9zzzzz' > myId && myId > 'a000007', { myId: myId });
      others.forEach((id, i) => h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: id, name: '손' + i, x: i, z: i, mid: 'g' + i })));
      h.advance(1100); await flush();
      ok('9명 중 가장 큰 id(z9zzzzz)가 따로 있으면 나는 이동하지 않음(pub/1 유지 · 9명)', h.api.status().idx === 1 && h.api.status().others === 8, { idx: h.api.status().idx, others: h.api.status().others });
    }
    // 3-c-3) MAX_PUB(24) 상한 — 24번 방에선 더 넘기지 않음
    {
      const h = loadWss({ rand: 0.99 }); h.connect(h.sockets[0]); await flush();
      h.api.joinPub(24); h.advance(50); await flush();
      const topic = 'cpl-v1/pub/24';
      for (let i = 1; i <= 8; i++) h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: 'a00000' + i, name: '친' + i, x: i, z: i, mid: 'q' + i }));
      h.advance(1100); await flush();
      ok('공용 24번 방(상한): 정원 초과여도 25번으로 넘기지 않음', h.api.status().idx === 24 && h.api.status().topic === 'cpl-v1/pub/24', h.api.status().idx);
    }
    // 3-c-4) 고스트(12초 무응답) 는 정원 계산에서 제외
    {
      const h = loadWss({ rand: 0.99 }); h.connect(h.sockets[0]); await flush();
      for (let i = 1; i <= 8; i++) h.publish(h.sockets[0], 'cpl-v1/pub/1', JSON.stringify({ t: 's', id: 'a00000' + i, name: '유령' + i, x: i, z: i, mid: 'gh' + i }));
      // 8명 모두 13초 무응답 상태로 만든 뒤 틱 → 고스트 정리 후 정원 계산에서 제외되어야 함
      Object.keys(h.MP.peers).forEach(id => { h.MP.peers[id].last = h.state.now - 13000; });
      h.advance(100); await flush();
      ok('12초 무응답 고스트 8명 → 정리 후 정원에서 제외되어 이동 0(pub/1 유지 · peers 0)', h.api.status().idx === 1 && h.api.status().others === 0, { idx: h.api.status().idx, others: h.api.status().others });
    }
    // 3-d) 방 분리 — 광장/방코드/아쿠아/점수 토픽 상호 격리
    {
      const h = loadWss({ rand: 0.5 }); h.connect(h.sockets[0]); await flush();
      h.publish(h.sockets[0], 'cpl-v1/pub/1', JSON.stringify({ t: 's', id: 'plobby', name: '광장', x: 1, z: 1, mid: 'lob1' }));
      const jr = h.api.join('abcd');
      ok('방 코드 입장: 소문자→대문자 정규화 · 토픽 cpl-v1/room/ABCD · 광장 피어 즉시 정리', jr.ok && jr.code === 'ABCD' && h.api.status().topic === 'cpl-v1/room/ABCD' && h.api.status().others === 0, { jr: jr, topic: h.api.status().topic });
      h.publish(h.sockets[0], 'cpl-v1/pub/1', JSON.stringify({ t: 's', id: 'poldpub', name: '옛광장', x: 1, z: 1, mid: 'old1' }));
      ok('방 코드 방에서 광장(pub/1) 패킷 무시', !h.MP.peers.poldpub && h.api.status().others === 0);
      h.publish(h.sockets[0], 'cpl-v1/room/ABCD', JSON.stringify({ t: 's', id: 'proom', name: '방친구', x: 2, z: 2, mid: 'room1' }));
      ok('방 코드 토픽 패킷만 수신(피어 1명)', !!h.MP.peers.proom && h.api.status().others === 1);
      const ar = h.api.aqua.join(1);
      ok('아쿠아 방 입장(cpl-v1/aqua/1): 광장/방 피어 즉시 정리 · 광장 토픽 null', ar.ok && ar.topic === 'cpl-v1/aqua/1' && h.api.status().topic === null && h.api.status().others === 0 && h.api.aqua.status().on === true);
      h.publish(h.sockets[0], 'cpl-v1/aqua/1', JSON.stringify({ t: 'a', id: 'pfish', name: '물고기', lv: 3, sz: 40, x: 100, y: 200, vx: 1, vy: 2, mid: 'aq1' }));
      ok('아쿠아 토픽 → 아쿠아 피어에만 추가(광장 MP.peers 0)', h.api.aqua.list().length === 1 && h.api.aqua.list()[0].id === 'pfish' && Object.keys(h.MP.peers).length === 0, { aqua: h.api.aqua.list().length, lobby: Object.keys(h.MP.peers).length });
      h.publish(h.sockets[0], 'cpl-v1/room/ABCD', JSON.stringify({ t: 's', id: 'pstale', name: '잔재', x: 1, z: 1, mid: 'st1' }));
      ok('아쿠아 방에 있는 동안 이전 방 코드 패킷 무시', !h.MP.peers.pstale && h.api.aqua.list().length === 1);
      const sj = h.api.score.join('rush');
      h.publish(h.sockets[0], 'cpl-v1/score/rush', JSON.stringify({ t: 'sc', id: 'pscore', name: '점수왕', s: 120, b: 300, g: 'rush', mid: 'sc1' }));
      ok('점수 피드(cpl-v1/score/rush) → 점수 피어에만 · 아쿠아/광장과 격리', sj.ok && h.api.score.status().count === 1 && h.api.score.status().peers[0].id === 'pscore' && h.api.aqua.list().length === 1 && Object.keys(h.MP.peers).length === 0, h.api.score.status().count);
      ok('방 코드 검증: 잘못된 코드 거부(1~3자·7자·기호)', h.api.join('ab').reason === 'code' && h.api.join('bad!').reason === 'code' && h.api.join('abcdefg').reason === 'code');
    }
    // 3-e) 절전 복귀 20회 재연결 — 소켓/타이머/리스너 누수 0 · online 복구
    {
      const h = loadWss({ rand: 0.5 }); h.connect(h.sockets[0]); await flush();
      const lane = h.api._lanes[0];
      let okAll = true, detail = null;
      for (let cycle = 0; cycle < 20; cycle++) {
        h.state.wall += 120000;                       /* 절전 2분: 벽시계만 흐르고 perf.now 는 정지 */
        h.doc.hidden = false; h.fireDoc('visibilitychange');
        const last = h.sockets[h.sockets.length - 1];
        if (!last || last.readyState !== 0) { okAll = false; detail = { cycle: cycle, n: h.sockets.length }; break; }
        h.connect(last); await flush();
        if (lane.state !== 'online' || !h.api.status().online) { okAll = false; detail = { cycle: cycle, state: lane.state }; break; }
      }
      ok('절전 복귀 20회(벽시계 2분·perf 정지): 매 회 새 연결로 online 복구 · 예외 0', okAll, detail);
      ok('재연결 20회: reconnects 20 · 총 소켓 21 · 열린 소켓 1개(나머지 closed)', lane.reconnects === 20 && h.sockets.length === 21 && h.sockets.filter(s => s.readyState !== 3).length === 1, { rec: lane.reconnects, socks: h.sockets.length, open: h.sockets.filter(s => s.readyState !== 3).length });
      ok('재연결 20회: 대기 타이머 0 · 인터벌 2(메인 틱·ping) · 이벤트 리스너 누적 0', h.timers.t.size === 0 && h.timers.i.size === 2 && h.winListeners.pageshow.length === 1 && h.winListeners.online.length === 1 && h.winListeners.focus.length === 1 && h.winListeners.pagehide.length === 1 && h.docListeners.visibilitychange.length === 1, { t: h.timers.t.size, i: h.timers.i.size });
      // 이미 online 이고 신선한 상태에서 pageshow/focus/online → 새 소켓 0
      const n0 = h.sockets.length; h.fireWin('pageshow'); h.fireWin('focus'); h.fireWin('online'); await flush();
      ok('online 정상 상태에서 pageshow·focus·online 이벤트 → 새 소켓 0 · ping 만', h.sockets.length === n0 && h.sockets[n0 - 1].sent.some(b => b && b[0] === 0xC0), h.sockets.length - n0);
      // pagehide 3연속 → 즉시 정리 · pageshow → 정확히 1개 새 연결
      const n1 = h.sockets.length;
      h.fireWin('pagehide'); h.fireWin('pagehide'); h.fireWin('pagehide');
      ok('pagehide 3연속: 상태 idle · link null · 타이머 0 (중복 정리 예외 0)', lane.state === 'idle' && lane.link === null && h.timers.t.size === 0, { state: lane.state, t: h.timers.t.size });
      h.fireWin('pageshow'); h.fireWin('pageshow');
      ok('pageshow 연속 2회: 새 소켓 정확히 1개(connecting 중복 연결 0)', h.sockets.length === n1 + 1 && lane.state === 'connecting', { d: h.sockets.length - n1, state: lane.state });
      h.connect(h.sockets[h.sockets.length - 1]); await flush();
      ok('복귀 후 CONNACK → online · 공용 1번 1/8 배지 상태', lane.state === 'online' && h.api.status().idx === 1 && h.api.status().count === 1);
    }
    // 3-f) 연결 끊김 → 1s 백오프 재시도 → 복구
    {
      const h = loadWss({ rand: 0.5 }); h.connect(h.sockets[0]); await flush();
      const lane = h.api._lanes[0]; const sock = h.sockets[0];
      sock.readyState = 3; sock.onclose({ code: 1006 }); await flush();
      ok('연결 끊김(onclose): waiting · fails 1 · retryInMs 1000 · 재연결 배지', lane.state === 'waiting' && lane.fails === 1 && lane.retryInMs === 1000, { state: lane.state, fails: lane.fails, retry: lane.retryInMs });
      h.advance(1000); await flush();
      ok('1초 후 자동 재시도 소켓 생성', h.sockets.length === 2 && lane.state === 'connecting', h.sockets.length);
      h.connect(h.sockets[1]); await flush();
      ok('재시도 성공 → online · reconnects 1 · fails 0', lane.state === 'online' && lane.reconnects === 1 && lane.fails === 0, { rec: lane.reconnects, fails: lane.fails });
    }
    // 3-g) 악성 패킷 — __proto__(중첩 포함) · 깨진 패킷 · 분할/병합 MQTT · 과대 패킷 · 중복
    {
      const h = loadWss({ rand: 0.5 }); h.connect(h.sockets[0]); await flush();
      const topic = 'cpl-v1/pub/1'; const sock = h.sockets[0];
      h.publish(sock, topic, JSON.stringify({ t: 's', id: 'pnorm', name: '정상', x: 12.5, z: -3.5, mid: 'ok1' }));
      ok('정상 상태 패킷 처리', !!h.MP.peers.pnorm && h.MP.peers.pnorm.x === 12.5);
      const before = Object.keys(h.MP.peers).length;
      h.publish(sock, topic, '{"t":"s","id":"__proto__","name":"evil","x":1,"z":1,"mid":"e1"}');
      h.publish(sock, topic, '{"t":"s","id":"constructor","name":"evil","x":1,"z":1,"mid":"e2"}');
      h.publish(sock, topic, '{"t":"s","id":"prototype","name":"evil","x":1,"z":1,"mid":"e3"}');
      h.publish(sock, topic, '{"t":"s","id":"a b!","name":"evil","x":1,"z":1,"mid":"e4"}');
      ok('위험/형식 위반 id(__proto__·constructor·prototype·공백) 전부 거부', Object.keys(h.MP.peers).length === before, Object.keys(h.MP.peers));
      ok('MP.peers null-proto 맵', Object.getPrototypeOf(h.MP.peers) === null);
      h.publish(sock, topic, '{"t":"s","id":"pnest","__proto__":{"polluted":1},"constructor":{"prototype":{"polluted2":2}},"x":1,"z":2,"mid":"bad1"}');
      h.publish(sock, topic, '{"t":"list","id":"pnest","arr":[{"__proto__":{"polluted3":3},"constructor":{"prototype":{"polluted4":4}},"safe":1}],"mid":"bad2"}');
      const nested = h.recv.filter(r => r.data && r.data.arr).pop();
      ok('중첩 __proto__/constructor 키 제거 · Object.prototype 오염 0', vm.runInContext('Object.prototype.polluted === undefined && Object.prototype.polluted2 === undefined && Object.prototype.polluted3 === undefined && Object.prototype.polluted4 === undefined && ({}).polluted === undefined', h.ctx) && nested && nested.data.arr[0].safe === 1 && !Object.prototype.hasOwnProperty.call(nested.data.arr[0], '__proto__') && !Object.prototype.hasOwnProperty.call(nested.data.arr[0], 'constructor'), nested && Object.keys(nested.data.arr[0]));
      ok('피어에 __proto__ own-key 없음', !Object.prototype.hasOwnProperty.call(h.MP.peers.pnest, '__proto__'));
      h.publish(sock, topic, '{"t":"s","id":"pnum","name":"수","x":1e999,"z":"NaN","f":1e9,"wt":99,"dc":-5,"cls":"<script>","mid":"num1"}');
      const pn = h.MP.peers.pnum;
      ok('Infinity/문자열 좌표 거부 · 과대 f/wt/dc 클램프 · cls 화이트리스트', pn && pn.x === undefined && pn.z === undefined && pn.f === 100000 && pn.wt === 1 && pn.dc === 1 && pn.cls === 'knight', pn && { x: pn.x, z: pn.z, f: pn.f, wt: pn.wt, dc: pn.dc, cls: pn.cls });
      h.publish(sock, topic, JSON.stringify({ t: 's', id: 'pbig', name: '<img src=x onerror=1>', x: 1e9, z: -1e9, mid: 'big1' }));
      const pb = h.MP.peers.pbig;
      ok('과대 좌표 ±2000 클램프 · 닉네임 HTML 특수문자 제거·10자 제한', pb && pb.x === 2000 && pb.z === -2000 && !/[<>"']/.test(pb.name) && pb.name.length <= 10, pb && { x: pb.x, z: pb.z, name: pb.name });
      const cnt2 = Object.keys(h.MP.peers).length;
      h.publish(sock, topic, '{"t":"s","id":"phuge","name":"' + 'A'.repeat(5000) + '","x":1,"z":1,"mid":"huge1"}');
      ok('과대 문자열 패킷(4096자 초과) 무시', !h.MP.peers.phuge && Object.keys(h.MP.peers).length === cnt2);
      ['{bad', '[]', 'null', '"str"', '123', ''].forEach(s => h.publish(sock, topic, s));
      h.raw(sock, new Uint8Array([0x30, 0xFF, 0xFF, 0xFF, 0x7F]));
      h.raw(sock, new Uint8Array([0x30, 0x02, 0x00]));
      h.raw(sock, new Uint8Array(300000).fill(0x41));
      ok('손상/비객체 JSON 6종 · 과대 MQTT 길이 · 잘린 PUBLISH · 256KB 초과 스트림 → 예외 0 · 링크 정상', h.api.status().lanes[0].err === null, h.api.status().lanes[0].err);
      // 분할 MQTT 패킷: 바이트를 쪼개 두 프레임으로 보내도 완성 시 처리
      const split = mqttPublish(topic, JSON.stringify({ t: 's', id: 'psplit', name: '분할', x: 7, z: 8, mid: 'split1' }));
      h.raw(sock, split.subarray(0, 3));
      ok('분할 MQTT 패킷 1/2 프레임: 아직 미처리(예외 0)', !h.MP.peers.psplit);
      h.raw(sock, split.subarray(3));
      ok('분할 MQTT 패킷 2/2 프레임 도착: 정상 처리(psplit x=7)', !!h.MP.peers.psplit && h.MP.peers.psplit.tx === 7, h.MP.peers.psplit && h.MP.peers.psplit.tx);
      // 병합 MQTT 패킷: 한 프레임에 두 PUBLISH
      const a = mqttPublish(topic, JSON.stringify({ t: 's', id: 'pmerge1', name: '병합1', x: 1, z: 1, mid: 'mg1' }));
      const b = mqttPublish(topic, JSON.stringify({ t: 's', id: 'pmerge2', name: '병합2', x: 2, z: 2, mid: 'mg2' }));
      const cat = new Uint8Array(a.length + b.length); cat.set(a, 0); cat.set(b, a.length);
      h.raw(sock, cat);
      ok('한 프레임에 병합된 PUBLISH 2개 모두 처리', !!h.MP.peers.pmerge1 && !!h.MP.peers.pmerge2, [!!h.MP.peers.pmerge1, !!h.MP.peers.pmerge2]);
      // QoS1 PUBLISH → PUBACK 응답 + 처리
      const q1 = mqttPublish(topic, JSON.stringify({ t: 's', id: 'pqos1', name: 'Q1', x: 3, z: 3, mid: 'q1' }), 1, 7);
      const sentBefore = sock.sent.length; h.raw(sock, q1);
      ok('QoS1 PUBLISH: 처리 + PUBACK(0x40) 회신', !!h.MP.peers.pqos1 && sock.sent.length > sentBefore && sock.sent[sock.sent.length - 1][0] === 0x40);
      // 중복 mid 무시
      h.publish(sock, topic, JSON.stringify({ t: 's', id: 'pdup', name: '중복', x: 5, z: 5, mid: 'dup-1' }));
      h.publish(sock, topic, JSON.stringify({ t: 's', id: 'pdup', name: '중복', x: 99, z: 99, mid: 'dup-1' }));
      ok('같은 mid 중복 패킷 무시(첫 좌표 유지)', h.MP.peers.pdup && h.MP.peers.pdup.tx === 5, h.MP.peers.pdup && h.MP.peers.pdup.tx);
      h.publish(sock, topic, JSON.stringify({ t: 's', id: 'pafter', name: '복구', x: 3, z: 4, mid: 'after1' }));
      ok('악성 패킷 이후에도 정상 패킷 처리(링크 회복)', !!h.MP.peers.pafter && h.MP.peers.pafter.x === 3);
      // 아쿠아·점수 피드 악성 패킷
      h.api.aqua.join(1);
      h.api.aqua._inject(JSON.stringify({ t: 'a', id: 'pfish', name: '물고기', lv: 999, sz: 1e9, cm: -5, art: '<svg onload=alert(1)>', x: 1e9, y: -1e9, vx: 1e9, vy: -1e9, mid: 'aq1' }));
      const fish = h.api.aqua.list().filter(x => x.id === 'pfish')[0];
      ok('아쿠아 과대 lv/sz/cm/좌표/속도 클램프 · art 정화', !!fish && fish.lv === 30 && fish.sz === 900 && fish.cm === 0 && fish.x === 20000 && fish.y === -12000 && fish.vx === 1200 && fish.art === 'svgonloadalert1', fish);
      h.api.aqua._inject('{"t":"a","id":"pfish2","name":"오염","__proto__":{"polluted5":1},"x":5,"y":5,"mid":"aq2"}');
      h.api.aqua._inject('{"t":"a","id":"__proto__","x":1,"y":2,"mid":"aq3"}');
      ok('아쿠아 __proto__ 키 제거 · 위험 id 거부', vm.runInContext('Object.prototype.polluted5 === undefined', h.ctx) && !Object.prototype.hasOwnProperty.call(h.api.aqua._state.peers, '__proto__') && !h.api.aqua.list().some(f => f.id === '__proto__'));
      h.api.score.join('rush');
      h.api.score._inject('cpl-v1/score/rush', JSON.stringify({ t: 'sc', id: 'pscore', name: '점수', g: 'rush<>', s: -50, b: 1e12, mid: 'sc1', ts: 1 }));
      const sp = h.api.score.status().peers.filter(x => x.id === 'pscore')[0];
      ok('점수 피드 음수/과대 점수 클램프', !!sp && sp.s === 0 && sp.b === 99999999, sp);
      const sj = h.api.score.join('RuSh<>');
      ok('점수 피드 game 문자열 정화(영소문자·16자)', sj.ok && sj.game === 'rush' && sj.topic === 'cpl-v1/score/rush', sj);
    }
  }

  console.log('\n============================');
  console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
