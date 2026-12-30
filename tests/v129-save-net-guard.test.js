/* v129 병렬 1 — 저장·WSS 8인 멀티·오디오 안정성 가드 테스트 (브라우저 0 · Node vm 전용)
   실행: node tests/v129-save-net-guard.test.js
   검증:
   ① 세이브/복원 무결성 — 손상 JSON·비객체·누락 필드·구버전 세이브 로드 시 예외 0 · 원문 백업(덮어쓰기 사고 방지)
      · __proto__/toString 상속 키 미션 id 거부 · 과대 배열 순회 상한 · 시계 되돌림 가드 · 게임 SAVE_KEY 불변
   ② WSS 8인 멀티 — pagehide/pageshow·visibilitychange 복귀 재연결 · 절전(벽시계 stale) 재연결 · 후보 브로커 전환·백오프
      · 악성 패킷(__proto__·constructor·Infinity/NaN/과대 좌표·과대 문자열·과대 MQTT 패킷·잘린 PUBLISH) 방어
   ③ 오디오 — 첫 터치 전/절전 복귀/iOS interrupted 시 resume 안전 호출(undefined·throw·reject 모두 무해)
      · 누락 별칭 호출 시 예외 0 · 전 API 무인자 호출 무예외 */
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

/* ================================================================ 하네스 ① 저장소 + 리텐션 */
function makeStore(seed) {
  const map = Object.create(null);
  Object.keys(seed || {}).forEach(k => { map[k] = String(seed[k]); });
  const accessed = [];
  const store = {
    _map: map, _accessed: accessed, _throwSet: false, _throwGet: false,
    getItem(k) { k = String(k); accessed.push(['get', k]); if (store._throwGet) throw new Error('get-boom'); return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem(k, v) { k = String(k); accessed.push(['set', k]); if (store._throwSet) throw new Error('quota'); map[k] = String(v); },
    removeItem(k) { k = String(k); accessed.push(['remove', k]); delete map[k]; }
  };
  return store;
}
/* v136: 리텐션 테스트 시계 고정 — 실제 날짜(2026-12-31 이후)에 따라 미션 롤·출석 판정이 바뀌지 않도록 기준일 고정 */
const RET_NOW = Date.UTC(2026, 11, 30, 3, 0, 0); /* 2026-12-30 12:00 KST */
function fixedDate(ms) {
  function VmDate(...a) { return a.length ? new Date(...a) : new Date(ms); }
  VmDate.now = () => ms; VmDate.UTC = Date.UTC; VmDate.parse = Date.parse; VmDate.prototype = Date.prototype;
  return VmDate;
}
function loadRetention(store) {
  const sandbox = {
    console, localStorage: store, Date: fixedDate(RET_NOW),
    setTimeout() { return 1; }, clearTimeout() { },
    addEventListener() { }, removeEventListener() { }
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  let err = null;
  try { vm.runInContext(srcOf('js/petland-retention.js'), ctx, { filename: 'petland-retention.js' }); }
  catch (e) { err = e; }
  return { sandbox, ctx, api: sandbox.CPL_RETENTION, err };
}

/* ================================================================ 하네스 ② WSS 멀티 (가짜 WebSocket + MQTT) */
function encVar(n) { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; }
const TE_H = new TextEncoder();
function mqttPublish(topic, payloadStr) {
  const tb = TE_H.encode(String(topic)), pb = TE_H.encode(String(payloadStr));
  const body = new Uint8Array(2 + tb.length + pb.length);
  body[0] = (tb.length >> 8) & 255; body[1] = tb.length & 255; body.set(tb, 2); body.set(pb, 2 + tb.length);
  const rl = encVar(body.length);
  const out = new Uint8Array(1 + rl.length + body.length); out[0] = 0x30; out.set(rl, 1); out.set(body, 1 + rl.length);
  return out.buffer;
}
function loadWss() {
  const state = { now: 1000, wall: 1700000000000 };
  const docListeners = {}, winListeners = {};
  const recv = [], sockets = [];
  class FakeWS {
    constructor(url, proto) { this.url = url; this.proto = proto; this.readyState = 0; this.sent = []; sockets.push(this); }
    send(b) { this.sent.push(b); }
    close() { this.readyState = 3; }
  }
  const doc = {
    hidden: false,
    addEventListener(t, fn) { (docListeners[t] = docListeners[t] || []).push(fn); }, removeEventListener() { },
    querySelector() { return null; }, getElementById() { return null; },
    createElement() { return { style: {}, setAttribute() { }, addEventListener() { }, appendChild() { }, insertBefore() { }, classList: { add() { }, remove() { }, toggle() { }, contains() { return false; } } }; }
  };
  const MP = { peers: Object.create(null), conns: [], auto: { on: false, idx: 1, busy: false, timer: null, gen: 0, errType: '' }, status: 'solo', _onData(id, data) { recv.push({ id: id, data: data }); } };
  const D = {
    W: { multiplayer: MP }, UI: { toast() { }, arcade: null },
    game: { time: 0.3, daily: { day: 1 }, dayCount: 1 },
    playerName() { return '테스터'; },
    cleanPlayerName(s) { return String(s == null ? '' : s).replace(/[^\w가-힣\s]/g, '').trim().slice(0, 10); },
    ensureUniqueName(n) { return n; }, leader() { return { key: 'dog' }; }
  };
  function VmDate(...a) { return a.length ? new Date(...a) : new Date(state.wall); }
  VmDate.now = () => state.wall; VmDate.UTC = Date.UTC; VmDate.parse = Date.parse; VmDate.prototype = Date.prototype;
  const timers = { t: new Map(), i: new Map(), id: 1 };
  const sandbox = {
    console, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, Map, Promise, Date: VmDate,
    performance: { now: () => state.now }, document: doc, WebSocket: FakeWS, CPL: D,
    setTimeout(fn, ms) { const id = timers.id++; timers.t.set(id, { fn: fn, at: state.now + (ms || 0) }); return id; },
    clearTimeout(id) { timers.t.delete(id); },
    setInterval(fn, ms) { const id = timers.id++; timers.i.set(id, { fn: fn, ms: ms || 0, at: state.now + (ms || 0) }); return id; },
    clearInterval(id) { timers.i.delete(id); },
    addEventListener(t, fn) { (winListeners[t] = winListeners[t] || []).push(fn); }, removeEventListener() { }
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  let err = null;
  try { vm.runInContext(srcOf('js/petland-wss-mp.js'), ctx, { filename: 'petland-wss-mp.js' }); }
  catch (e) { err = e; }
  const api = sandbox.CPL_WSS_MP;
  return {
    err, sandbox, ctx, D, MP, api, recv, sockets, doc, state, docListeners, winListeners, timers,
    fireDoc(t) { (docListeners[t] || []).forEach(fn => { fn({ type: t }); }); },
    fireWin(t, ev) { (winListeners[t] || []).forEach(fn => { fn(ev || { type: t }); }); },
    connect(sock) {
      sock.readyState = 1; if (sock.onopen) sock.onopen();
      sock.readyState = 1; if (sock.onmessage) sock.onmessage({ data: new Uint8Array([0x20, 0x02, 0x00, 0x00]).buffer });
    },
    publish(sock, topic, payload) { if (sock.onmessage) sock.onmessage({ data: mqttPublish(topic, payload) }); },
    raw(sock, bytes) { if (sock.onmessage) sock.onmessage({ data: bytes instanceof ArrayBuffer ? bytes : new Uint8Array(bytes).buffer }); },
    advance(ms) {
      state.now += ms;
      for (const ent of [...timers.t]) { if (ent[1].at <= state.now) { timers.t.delete(ent[0]); ent[1].fn(); } }
    }
  };
}

/* ================================================================ 하네스 ③ 오디오 (가짜 AudioContext) */
function makeFakeAC(opts) {
  opts = opts || {};
  function param(v) {
    return {
      value: v == null ? 0 : v,
      setValueAtTime(v2) { this.value = v2; return this; },
      exponentialRampToValueAtTime(v2) { this.value = v2; return this; },
      linearRampToValueAtTime(v2) { this.value = v2; return this; },
      cancelScheduledValues() { return this; }, cancelAndHoldAtTime() { return this; }
    };
  }
  function node(extra) {
    return Object.assign({ connect() { }, disconnect() { } }, extra || {});
  }
  function AC() {
    this.state = opts.initialState || 'suspended';
    this.currentTime = 0; this.sampleRate = 44100; this.destination = {};
    this.resumeCalls = 0; this.suspendCalls = 0; this.resumeCaught = 0;
    AC.instances.push(this);
  }
  AC.instances = [];
  AC.prototype.resume = function () {
    this.resumeCalls++;
    if (opts.resumeThrows) throw new Error('resume-boom');
    if (opts.resumeUndefined) return undefined;
    if (opts.resumeThenable) { const self = this; return { catch(fn) { self.resumeCaught++; return this; }, then() { return this; } }; }
    this.state = 'running'; return Promise.resolve();
  };
  AC.prototype.suspend = function () {
    this.suspendCalls++;
    if (opts.suspendThrows) throw new Error('suspend-boom');
    if (opts.suspendUndefined) return undefined;
    this.state = 'suspended'; return Promise.resolve();
  };
  AC.prototype.createGain = function () { return node({ gain: param(0) }); };
  AC.prototype.createOscillator = function () { return node({ type: 'sine', frequency: param(440), detune: param(0), start() { }, stop() { } }); };
  AC.prototype.createBiquadFilter = function () { return node({ type: 'lowpass', frequency: param(1000), Q: param(1), gain: param(0) }); };
  AC.prototype.createBufferSource = function () { return node({ buffer: null, loop: false, playbackRate: param(1), start() { }, stop() { } }); };
  AC.prototype.createConvolver = function () { return node({ buffer: null }); };
  AC.prototype.createDynamicsCompressor = function () { return node({ threshold: param(-24), knee: param(30), ratio: param(12), attack: param(0.003), release: param(0.25) }); };
  AC.prototype.createBuffer = function (ch, len) { return { duration: 0.5, getChannelData() { return new Float32Array(len); } }; };
  AC.prototype.decodeAudioData = function (ab, res) { res({ duration: 0.5 }); };
  return AC;
}
function loadAudio(opts) {
  opts = opts || {};
  const listeners = { window: {}, document: {} };
  const intervals = [];
  const pref = {};
  const doc = { hidden: false, addEventListener(t, fn) { (listeners.document[t] = listeners.document[t] || []).push(fn); }, removeEventListener() { } };
  const sandbox = {
    console, document: doc,
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14)', platform: 'Linux', maxTouchPoints: 0 },
    localStorage: { getItem(k) { return Object.prototype.hasOwnProperty.call(pref, k) ? pref[k] : null; }, setItem(k, v) { pref[k] = String(v); }, removeItem(k) { delete pref[k]; } },
    setInterval(fn, ms) { intervals.push({ fn: fn, ms: ms }); return intervals.length; }, clearInterval() { },
    setTimeout() { return 1; }, clearTimeout() { },
    fetch() { return Promise.resolve({ ok: false, status: 404 }); },
    Audio: function (src) { this.src = src; this.paused = true; this.volume = 0; this.loop = false; this.preload = ''; this.crossOrigin = ''; this.addEventListener = function () { }; this.play = function () { this.paused = false; return Promise.resolve(); }; this.pause = function () { this.paused = true; }; },
    addEventListener(t, fn) { (listeners.window[t] = listeners.window[t] || []).push(fn); }, removeEventListener() { }
  };
  if (opts.AudioContext) sandbox.AudioContext = opts.AudioContext;
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  let err = null;
  try { vm.runInContext(srcOf('js/audio.js'), ctx, { filename: 'audio.js' }); }
  catch (e) { err = e; }
  return {
    err, sandbox, ctx, GA: sandbox.GameAudio, doc, intervals, listeners,
    fire(where, t) { (listeners[where][t] || []).forEach(fn => { fn({ type: t }); }); }
  };
}

(async function main() {

  /* ================================================================ 0) 문법 · 불변 키 */
  section('[0] 문법 · SAVE_KEY 불변');
  {
    let syn = true, err = '';
    for (const f of ['js/petland-retention.js', 'js/petland-wss-mp.js', 'js/audio.js']) {
      try { new vm.Script(srcOf(f), { filename: f }); } catch (e) { syn = false; err += f + ': ' + (e && e.message) + ' '; }
    }
    ok('3파일 문법 오류 0', syn, err);
    const core = srcOf('js/petland-v96-core.js');
    ok("게임 SAVE_KEY 불변 (petland-v96-core.js D.SAVE_KEY = 'cube-pet-land-v37-save')", /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(core));
    ok('리텐션 전용 키 유지 (cpl-retention-v1 · 백업 cpl-retention-v1-corrupt)', /STORE_KEY\s*=\s*'cpl-retention-v1'/.test(srcOf('js/petland-retention.js')) && /CORRUPT_KEY\s*=\s*'cpl-retention-v1-corrupt'/.test(srcOf('js/petland-retention.js')));
  }

  /* ================================================================ 1) 세이브/복원 무결성 */
  section('[1] 리텐션 세이브/복원 무결성');
  {
    // 1-a) 손상 JSON → 예외 0 · 원문 백업 · 기본 상태 복구
    const st1 = makeStore({ 'cpl-retention-v1': '{bad-json' });
    const r1 = loadRetention(st1);
    ok('손상 JSON 로드: 예외 0 · API 설치', !r1.err && !!r1.api, r1.err && r1.err.message);
    const li1 = r1.api._loadInfo();
    ok('손상 JSON 감지(corrupt-json) + 원문 백업됨', li1.state === 'corrupt-json' && li1.backedUp === true, li1);
    const bk1 = JSON.parse(st1._map['cpl-retention-v1-corrupt']);
    ok('백업에 손상 원문 보존(다음 저장으로 원문 유실 0)', bk1.raw === '{bad-json' && bk1.reason === 'json', { len: bk1.raw.length, reason: bk1.reason });
    ok('손상 이후 저장본은 정상 기본 상태(복구)', (() => { try { const s = JSON.parse(st1._map['cpl-retention-v1']); return s && s.v === 1 && Array.isArray(s.history) && s.attendance && s.missions; } catch (e) { return false; } })());
    const snap1 = r1.api.snapshot();
    ok('복구 후 snapshot 정상(예외 0)', snap1 && snap1.attendance && Array.isArray(snap1.missions) && snap1.missions.length === 3, { missionCount: snap1.missions.length });

    // 1-b) 잘린 JSON
    const st2 = makeStore({ 'cpl-retention-v1': '{"attendance":{"streak":4,"lastClaimDate":"2026-12-' });
    const r2 = loadRetention(st2);
    ok('잘린 JSON: 예외 0 · corrupt-json 백업', !r2.err && r2.api._loadInfo().state === 'corrupt-json' && JSON.parse(st2._map['cpl-retention-v1-corrupt']).raw.indexOf('{"attendance"') === 0);

    // 1-c) 비객체/인식 불가 JSON
    const badShapes = ['null', '[]', '123', '"string"', 'true', '{"foo":1,"bar":2}'];
    let shapeOk = true, shapeDetail = [];
    for (const raw of badShapes) {
      const st = makeStore({ 'cpl-retention-v1': raw });
      const r = loadRetention(st);
      const li = r.api && r.api._loadInfo ? r.api._loadInfo() : null;
      const backed = st._map['cpl-retention-v1-corrupt'];
      if (r.err || !li || li.state !== 'corrupt-shape' || !li.backedUp || !backed || JSON.parse(backed).raw !== raw) { shapeOk = false; shapeDetail.push({ raw: raw, li: li, err: r.err && r.err.message }); }
    }
    ok('비객체·인식 불가 JSON 6종: 예외 0 · 백업 후 기본 상태', shapeOk, shapeDetail);

    // 1-d) 구버전/누락 필드 세이브 → 보존 + 보정
    const oldSave = {
      attendance: { streak: 5, lastClaimDate: '2026-12-29', totalClaims: 12, cycle: 1 },
      missions: { date: '2026-12-30', ids: ['kill_5', 'play_1', 'bond_3'], progress: { kill_5: 9, play_1: 'abc', bond_3: 999 }, claimed: { kill_5: true } },
      queue: [{ reward: { type: 'coins', amount: '700' }, source: 'x', at: '123' }, { reward: { type: 'hack', amount: 5 } }, 'junk', null],
      history: [{ at: 100, date: '2026-12-29', source: 'attendance', title: 'DAY 5 출석', rewards: [{ type: 'egg', amount: 1, rare: true }, { type: 'nope', amount: 2 }] }]
      // v · createdAt · lastSeenAt 등 누락 · 구버전(v 없음)
    };
    const st3 = makeStore({ 'cpl-retention-v1': JSON.stringify(oldSave) });
    const r3 = loadRetention(st3);
    ok('구버전(누락 필드) 세이브: 예외 0 · ok 로드', !r3.err && r3.api._loadInfo().state === 'ok', r3.err && r3.err.message);
    const cur3 = r3.api._inspect();
    ok('구버전 데이터 보존: 출석 streak 5 · totalClaims 12 · lastClaimDate 유지', cur3.attendance.streak === 5 && cur3.attendance.totalClaims === 12 && cur3.attendance.lastClaimDate === '2026-12-29', cur3.attendance);
    ok('미션 진행도 보정: kill_5=5(target) · play_1=0 · bond_3=3(target) · claimed 유지', cur3.missions.progress.kill_5 === 5 && cur3.missions.progress.play_1 === 0 && cur3.missions.progress.bond_3 === 3 && cur3.missions.claimed.kill_5 === true, cur3.missions);
    ok('오염 큐 항목 제거 · 정상 항목 보존(coins 700)', cur3.queue.length === 1 && cur3.queue[0].reward.type === 'coins' && cur3.queue[0].reward.amount === 700, cur3.queue);
    ok('히스토리 보존 · 잘못된 보상 제거(egg rare 1개만)', cur3.history.length === 1 && cur3.history[0].rewards.length === 1 && cur3.history[0].rewards[0].rare === true, cur3.history);
    ok('버전 보정 v=1 · 누락 필드 기본값', cur3.v === 1 && cur3.createdAt > 0 && Array.isArray(cur3.comeback.claimedEpisodes), { v: cur3.v });

    // 1-e) 상속 키(toString/constructor/__proto__) 미션 id · 프로토타입 오염 차단
    const evil = JSON.parse('{"v":1,"__proto__":{"polluted":true},"missions":{"date":"2026-12-30","ids":["toString","constructor","__proto__"],"progress":{"toString":3},"claimed":{"toString":true}},"attendance":{"streak":2,"lastClaimDate":"2026-12-29","polluted2":true}}');
    const st4 = makeStore({ 'cpl-retention-v1': JSON.stringify(evil) });
    const r4 = loadRetention(st4);
    const cur4 = r4.api._inspect();
    ok('상속 키 미션 id(toString·constructor·__proto__) 전부 거부 → 정상 미션 3개로 롤', !r4.err && cur4.missions.ids.length === 3 && cur4.missions.ids.every(id => ['kill_5', 'kill_12', 'floor_1', 'catch_3', 'boss_1', 'play_1', 'win_1', 'play_2', 'bond_3', 'bond_5', 'hatch_1', 'coins_200'].indexOf(id) >= 0), cur4.missions.ids);
    ok('프로토타입 오염 0 (__proto__ 키 무시 · Object.prototype 청결)', vm.runInContext('Object.prototype.polluted === undefined && Object.prototype.polluted2 === undefined && ({}).polluted === undefined', r4.ctx));
    ok('출석 데이터는 정상 보존(streak 2)', cur4.attendance.streak === 2 && cur4.attendance.lastClaimDate === '2026-12-29', cur4.attendance);
    const claimBad = r4.api.claim('toString');
    ok("claim('toString') → unknown 거부 · 예외 0", claimBad && claimBad.ok === false && claimBad.reason === 'unknown', claimBad);
    ok("claim('__proto__') → unknown 거부", r4.api.claim('__proto__').ok === false && r4.api.claim('constructor').ok === false);

    // 1-f) 과대 배열 순회 상한 (성능·DoS 방어)
    const hugeIds = new Array(200000).fill('nope');
    const hugeQueue = new Array(5000).fill({ reward: { type: 'coins', amount: 1 }, source: 's', at: 1 });
    const hugeHist = []; for (let i = 0; i < 5000; i++) hugeHist.push({ at: i, date: '2026-12-30', source: 's', title: 't' + i, rewards: [{ type: 'coins', amount: 1 }] });
    const huge = { v: 1, missions: { date: '2026-12-30', ids: hugeIds, progress: {}, claimed: {} }, queue: hugeQueue, history: hugeHist, comeback: { claimedEpisodes: new Array(50000).fill('ep') } };
    const st5 = makeStore({ 'cpl-retention-v1': JSON.stringify(huge) });
    const t0 = Date.now();
    const r5 = loadRetention(st5);
    const dt = Date.now() - t0;
    const cur5 = r5.api._inspect();
    ok('과대 배열(20만 ids·5천 queue·5천 history): 빠른 로드(<1500ms) · 예외 0', !r5.err && dt < 1500, dt + 'ms');
    ok('queue 상한 60 · history 끝 40개만 보존', cur5.queue.length === 60 && cur5.history.length === 40 && cur5.history[39].title === 't4999', { q: cur5.queue.length, h: cur5.history.length, last: cur5.history[39] && cur5.history[39].title });
    ok('claimedEpisodes 상한 20', cur5.comeback.claimedEpisodes.length === 20, cur5.comeback.claimedEpisodes.length);

    // 1-g) 데이터 덮어쓰기/초기화 사고 방지 — 저장 실패(quota) 시 원본 보존 · 예외 0
    const goodRaw = JSON.stringify({ v: 1, attendance: { streak: 3, lastClaimDate: '2026-12-30', totalClaims: 3, cycle: 1 }, createdAt: 100, lastSeenAt: RET_NOW - 1000 });
    const st6 = makeStore({ 'cpl-retention-v1': goodRaw });
    st6._throwSet = true;
    const r6 = loadRetention(st6);
    const b6 = r6.api.begin(RET_NOW, true);
    const t6 = r6.api.track('monsterKill', 3, RET_NOW);
    const cl6 = r6.api.claimAttendance(RET_NOW);
    ok('저장 실패(quota) 중에도 예외 0 · API 정상 응답', !r6.err && b6 && typeof t6.changed === 'number' && cl6 && typeof cl6.ok === 'boolean', { t: t6 && t6.changed, cl: cl6 && cl6.reason });
    ok('저장 실패 시 기존 저장 원문 무손상(덮어쓰기 0)', st6._map['cpl-retention-v1'] === goodRaw);
    st6._throwSet = false;
    const okSave = r6.api.touch(RET_NOW + 1000);
    ok('저장 복구 후 정상 저장', okSave && JSON.parse(st6._map['cpl-retention-v1']).attendance.streak === 3);

    // 1-h) localStorage 접근 자체가 예외를 던져도 예외 0
    const st7 = makeStore({});
    st7._throwGet = true;
    const r7 = loadRetention(st7);
    const snap7 = r7.api && r7.api.snapshot ? r7.api.snapshot() : null;
    ok('localStorage.getItem 예외에도 로드·snapshot 예외 0', !r7.err && !!snap7 && snap7.missions.length === 3, r7.err && r7.err.message);

    // 1-i) 게임 SAVE_KEY 절대 미접촉
    const touchedKeys = new Set();
    for (const st of [st1, st2, st3, st4, st5, st6, st7]) st._accessed.forEach(a => touchedKeys.add(a[1]));
    ok("리텐션은 게임 SAVE_KEY('cube-pet-land-v37-save')를 읽지도 쓰지도 않음", !touchedKeys.has('cube-pet-land-v37-save'), [...touchedKeys]);

    // 1-j) 기기 시계 되돌림 가드 — lastSeenAt 을 뒤로 당기지 않음
    const futureT = RET_NOW + 10 * 24 * 3600 * 1000;
    const st8 = makeStore({ 'cpl-retention-v1': JSON.stringify({ v: 1, createdAt: 100, lastSeenAt: futureT, lastActiveDate: '2027-01-09', attendance: { streak: 1, lastClaimDate: '2027-01-09', totalClaims: 1, cycle: 1 } }) });
    const r8 = loadRetention(st8);
    r8.api.begin(RET_NOW, false);
    const cur8 = r8.api._inspect();
    ok('시계 되돌림 시 lastSeenAt·lastActiveDate 유지(기록 유실 0)', cur8.lastSeenAt === futureT && cur8.lastActiveDate === '2027-01-09', { lastSeenAt: cur8.lastSeenAt === futureT, lastActiveDate: cur8.lastActiveDate });
    const attState8 = r8.api.attendanceState(RET_NOW);
    ok('시계 되돌림 중 출석 수령 불가(rollback 잠금)', attState8.rollback === true && attState8.claimable === false, { rollback: attState8.rollback, claimable: attState8.claimable });

    // 1-k) 정상 세이브 → 정상 복원 왕복
    const st9 = makeStore({});
    const r9 = loadRetention(st9);
    const now9 = RET_NOW;
    r9.api.claimAttendance(now9, { silent: true });
    r9.api.track('monsterKill', 5, now9);
    const cur9 = r9.api._inspect();
    const saved9 = JSON.parse(st9._map['cpl-retention-v1']);
    ok('정상 저장 왕복: 출석 totalClaims 1 · 미션 진행 저장', saved9.attendance.totalClaims === 1 && Object.values(saved9.missions.progress).some(v => v > 0), { totalClaims: saved9.attendance.totalClaims, progress: saved9.missions.progress });
    ok('저장 데이터 v=1 · updatedAt 기록', saved9.v === 1 && saved9.updatedAt > 0, { v: saved9.v });
  }

  /* ================================================================ 2) WSS 8인 멀티 */
  section('[2] WSS 8인 멀티 재연결 · 악성 패킷 방어');
  {
    const h = loadWss();
    ok('WSS 모듈 로드 예외 0 · API 설치', !h.err && !!h.api, h.err && h.err.message);
    ok('부팅 시 1순위 브로커(Coreflux 443)로 WebSocket 연결 시작', h.sockets.length === 1 && h.sockets[0].url === 'wss://iot.coreflux.cloud:443/mqtt', h.sockets.map(s => s.url));
    h.connect(h.sockets[0]); await flush();
    ok('CONNECT 패킷 전송(0x10)', h.sockets[0].sent.length > 0 && h.sockets[0].sent[0][0] === 0x10);
    let st = h.api.status();
    ok('CONNACK 후 레인 online · 공용 1번 방(cpl-v1/pub/1) · 정원 8', st.ok && st.online && st.topic === 'cpl-v1/pub/1' && st.max === 8 && h.api._lanes[0].state === 'online', { ok: st.ok, online: st.online, topic: st.topic, max: st.max });
    const topic = 'cpl-v1/pub/1';

    // 2-a) 정상 상태 패킷
    h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: 'pfriend', mid: 'm1', name: '친구', cls: 'mage', lead: 'dragon', x: 12.34, z: -5.5, f: 1.5, wt: 0.4, dc: 2 }));
    let p = h.MP.peers['pfriend'];
    ok('정상 상태 패킷 → 피어 생성 · 좌표/클래스 반영', !!p && p.cls === 'mage' && p.lead === 'dragon' && p.x === 12.34 && p.z === -5.5 && p.f === 1.5 && p.wt === 0.4 && p.dc === 2, p && { x: p.x, z: p.z, cls: p.cls, wt: p.wt, dc: p.dc });
    ok('status().peers 에 피어 노출(count=2/8)', (() => { const s2 = h.api.status(); return s2.count === 2 && s2.others === 1 && s2.peers.some(x => x.id === 'pfriend'); })());

    // 2-b) 위험 id 거부
    const peerN = Object.keys(h.MP.peers).length;
    h.publish(h.sockets[0], topic, '{"t":"s","id":"__proto__","name":"evil","x":1,"z":1,"mid":"evil1"}');
    h.publish(h.sockets[0], topic, '{"t":"s","id":"constructor","name":"evil","x":1,"z":1,"mid":"evil2"}');
    h.publish(h.sockets[0], topic, '{"t":"s","id":"prototype","name":"evil","x":1,"z":1,"mid":"evil3"}');
    h.publish(h.sockets[0], topic, '{"t":"s","id":"a b!","name":"evil","x":1,"z":1,"mid":"evil4"}');
    h.publish(h.sockets[0], topic, '{"t":"s","id":"' + 'x'.repeat(40) + '","name":"evil","x":1,"z":1,"mid":"evil5"}');
    ok('위험/형식 위반 id(__proto__·constructor·prototype·공백·40자) 전부 거부', Object.keys(h.MP.peers).length === peerN, Object.keys(h.MP.peers));
    ok('MP.peers 는 null-proto 맵', Object.getPrototypeOf(h.MP.peers) === null);

    // 2-c) __proto__ / constructor 페이로드 키 제거 (프로토타입 오염 0)
    h.publish(h.sockets[0], topic, '{"t":"s","id":"pbad","__proto__":{"polluted":1},"constructor":{"prototype":{"polluted2":2}},"x":1,"z":2,"mid":"bad1"}');
    ok('상태 패킷 __proto__/constructor 키 제거 · Object.prototype 오염 0', vm.runInContext('Object.prototype.polluted === undefined && Object.prototype.polluted2 === undefined && ({}).polluted === undefined && ({}).polluted2 === undefined', h.ctx));
    ok('피어에 __proto__ own-key 없음', !![h.MP.peers['pbad']] && !Object.prototype.hasOwnProperty.call(h.MP.peers['pbad'], '__proto__'));
    h.publish(h.sockets[0], topic, '{"t":"list","id":"pcustom","__proto__":{"polluted3":1},"constructor":"x","arr":[1,2],"mid":"bad2"}');
    const customMsg = h.recv.filter(r => r.data && r.data.arr).pop();
    ok('커스텀 메시지 _onData 전달 시에도 __proto__/constructor 키 제거', !!customMsg && !Object.prototype.hasOwnProperty.call(customMsg.data, '__proto__') && !Object.prototype.hasOwnProperty.call(customMsg.data, 'constructor') && vm.runInContext('Object.prototype.polluted3 === undefined', h.ctx), customMsg && Object.keys(customMsg.data));

    // 2-d) NaN/Infinity/문자열 좌표 · 과대 좌표 클램프
    h.publish(h.sockets[0], topic, '{"t":"s","id":"pnan","name":"나나","x":1e999,"z":3,"mid":"nan1"}');
    const pnan = h.MP.peers['pnan'];
    ok('Infinity(1e999) 좌표 거부(다른 축은 유지)', !!pnan && pnan.x === undefined && pnan.z === 3, pnan && { x: pnan.x, z: pnan.z });
    h.publish(h.sockets[0], topic, '{"t":"s","id":"pnan2","name":"나나2","x":"NaN","z":null,"mid":"nan2"}');
    const pnan2 = h.MP.peers['pnan2'];
    ok("문자열 'NaN'·null 좌표 거부", !!pnan2 && pnan2.x === undefined && pnan2.z === undefined, pnan2 && { x: pnan2.x, z: pnan2.z });
    h.publish(h.sockets[0], topic, '{"t":"s","id":"pbig","name":"빅","x":1e9,"z":-1e9,"f":1e9,"wt":99,"dc":-5,"cls":"<script>","lead":"dog","mid":"big1"}');
    const pbig = h.MP.peers['pbig'];
    ok('과대 좌표 ±2000 클램프 · f/wt/dc 클램프 · cls 화이트리스트', !!pbig && pbig.x === 2000 && pbig.z === -2000 && pbig.f === 100000 && pbig.wt === 1 && pbig.dc === 1 && pbig.cls === 'knight', pbig && { x: pbig.x, z: pbig.z, f: pbig.f, wt: pbig.wt, dc: pbig.dc, cls: pbig.cls });

    // 2-e) 과대 문자열 · 채팅 상한 · 중복 제거
    const peerN2 = Object.keys(h.MP.peers).length;
    const bigJson = '{"t":"s","id":"phuge","name":"' + 'A'.repeat(5000) + '","x":1,"z":1,"mid":"huge1"}';
    h.publish(h.sockets[0], topic, bigJson);
    ok('과대 문자열 패킷(>4096자) 무시', !h.MP.peers['phuge'] && Object.keys(h.MP.peers).length === peerN2);
    h.publish(h.sockets[0], topic, JSON.stringify({ t: 'c', id: 'pchat', name: '채팅', text: '가'.repeat(300), mid: 'chat1' }));
    const chat = h.recv.filter(r => r.data && r.data.t === 'c').pop();
    ok('채팅 120자 상한 초과분 절단', !!chat && chat.data.text.length === 120, chat && chat.data.text.length);
    h.publish(h.sockets[0], topic, JSON.stringify({ t: 'c', id: 'pmid', name: '엠', text: '하이', mid: 'M'.repeat(500) }));
    const pmidChats = h.recv.filter(r => r.data && r.data.t === 'c' && r.data.id === 'pmid');
    ok('과대 mid(500자) → 파생 mid 로 대체 · 메시지 처리', pmidChats.length === 1 && pmidChats[0].data.text === '하이', pmidChats.length);
    h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: 'pdup', name: '중복', x: 5, z: 5, mid: 'dup-1' }));
    h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: 'pdup', name: '중복', x: 99, z: 99, mid: 'dup-1' }));
    ok('같은 mid 중복 패킷 무시(첫 좌표 유지)', h.MP.peers['pdup'] && h.MP.peers['pdup'].tx === 5, h.MP.peers['pdup'] && h.MP.peers['pdup'].tx);
    h.api._inject('lane-extra', JSON.stringify({ t: 's', id: 'pdup2', name: '중복2', x: 7, z: 7, mid: 'dup-2' }));
    h.api._inject('lane-extra2', JSON.stringify({ t: 's', id: 'pdup2', name: '중복2', x: 88, z: 88, mid: 'dup-2' }));
    ok('레인 간 같은 mid 중복 제거', h.MP.peers['pdup2'] && h.MP.peers['pdup2'].tx === 7, h.MP.peers['pdup2'] && h.MP.peers['pdup2'].tx);

    // 2-f) 손상/비객체 JSON · 잘못된 MQTT 패킷 → 예외 0 · 링크 정상 유지
    ['{bad', '[]', 'null', '"str"', '123', ''].forEach(s => h.publish(h.sockets[0], topic, s));
    ok('손상/비객체 JSON 6종 무시 · 링크 오류 0', h.api.status().lanes[0].err === null, h.api.status().lanes[0].err);
    h.raw(h.sockets[0], [0x30, 0xFF, 0xFF, 0xFF, 0x7F]);                 // 남은 길이 268,435,455 선언 → 즉시 폐기
    h.raw(h.sockets[0], [0x30, 0x80, 0x80, 0x80, 0x80, 0x80]);           // 5바이트 연속 비트 → 폐기
    h.raw(h.sockets[0], [0x30, 0x02, 0x00]);                             // 잘린 PUBLISH 본문
    h.raw(h.sockets[0], new Uint8Array(300000).fill(0x41));              // 버퍼 상한(256KB) 초과 스트림 → 버퍼 폐기
    ok('과대 MQTT 패킷·잘린 PUBLISH·과대 스트림 폐기 후에도 예외 0', h.api.status().lanes[0].err === null, h.api.status().lanes[0].err);
    h.publish(h.sockets[0], topic, JSON.stringify({ t: 's', id: 'pafter', name: '복구', x: 3, z: 4, mid: 'after1' }));
    ok('악성 패킷 이후에도 정상 패킷 처리(링크 회복)', !!h.MP.peers['pafter'] && h.MP.peers['pafter'].x === 3);

    // 2-g) 백오프 수식
    ok('재연결 백오프 1s→2s→4s→8s→10s(상한)', h.api._backoff(1) === 1000 && h.api._backoff(2) === 2000 && h.api._backoff(3) === 4000 && h.api._backoff(4) === 8000 && h.api._backoff(5) === 10000 && h.api._backoff(30) === 10000, [1, 2, 3, 4, 5, 30].map(x => h.api._backoff(x)));

    // 2-h) 아쿠아 채널 악성 패킷
    h.api.aqua.join(1);
    h.api.aqua._inject(JSON.stringify({ t: 'a', id: 'pfish', name: '물고기', lv: 999, sz: 1e9, cm: -5, art: '<svg onload=alert(1)>', x: 1e9, y: -1e9, vx: 1e9, vy: -1e9, dead: 0, mid: 'aq1' }));
    const fish = h.api.aqua.list().filter(x => x.id === 'pfish')[0];
    ok('아쿠아 과대 좌표·lv·sz·vx 클램프 · art 정화', !!fish && fish.lv === 30 && fish.sz === 900 && fish.cm === 0 && fish.x === 20000 && fish.y === -12000 && fish.vx === 1200 && fish.art === '<svg onload=alert(1)>'.replace(/[^a-z0-9_-]/gi, '').slice(0, 24), fish);
    h.api.aqua._inject('{"t":"a","id":"__proto__","x":1,"y":2,"mid":"aqbad1"}');
    h.api.aqua._inject('{"t":"a","id":"pfish2","name":"오염","__proto__":{"polluted4":1},"x":5,"y":5,"mid":"aq2"}');
    ok('아쿠아 위험 id 거부 · __proto__ 키 제거', vm.runInContext('Object.prototype.polluted4 === undefined', h.ctx) && !Object.prototype.hasOwnProperty.call(h.api.aqua._state.peers, '__proto__'));
    h.api.aqua._inject('{"t":"a","id":"pfish3","name":"' + 'A'.repeat(5000) + '","x":1,"y":1,"mid":"aq3"}');
    ok('아쿠아 과대 문자열 패킷 무시', !h.api.aqua.list().some(x => x.id === 'pfish3'));
    h.api.aqua._inject('{bad');
    ok('아쿠아 손상 JSON 무시 · 예외 0', true);

    // 2-i) 오락실 점수 피드 악성 패킷
    h.api.score.join('rush');
    h.api.score._inject('cpl-v1/score/rush', JSON.stringify({ t: 'sc', id: 'pscore', name: '점수', g: 'rush<>', s: -50, b: 1e12, mid: 'sc1', ts: 1 }));
    const sp = h.api.score.status().peers.filter(x => x.id === 'pscore')[0];
    ok('점수 피드 음수/과대 점수 클램프', !!sp && sp.s === 0 && sp.b === 99999999, sp);
    const sj = h.api.score.join('RuSh<>');
    ok('점수 피드 game 문자열 정화(영소문자·16자)', sj.ok && sj.game === 'rush' && sj.topic === 'cpl-v1/score/rush', sj);
    h.api.score._inject('cpl-v1/score/rush', '{"t":"sc","id":"__proto__","s":1,"b":1,"mid":"scbad"}');
    ok('점수 피드 위험 id 거부', !h.api.score.status().peers.some(x => x.id === '__proto__'));

    // 2-j) 방 코드 · 공용 방 번호 검증
    ok('방 코드 형식 검증(잘못된 코드 거부)', h.api.join('bad!').reason === 'code' && h.api.join('ab').reason === 'code' && h.api.join('abcdefg').reason === 'code', [h.api.join('bad!'), h.api.join('ab'), h.api.join('abcdefg')]);
    const jr = h.api.join('abcd');
    ok('방 코드 4~6자 허용 · 대문자 정규화 · 토픽 cpl-v1/room/ABCD', jr.ok && jr.code === 'ABCD' && h.api.status().topic === 'cpl-v1/room/ABCD', jr);
    ok('공용 방 번호 1..24 클램프', h.api.joinPub(999).room === 24 && h.api.joinPub(-5).room === 1 && h.api.joinPub(3).room === 3);
    ok('MP.send/emote/broadcast 이상 입력에도 예외 0 · 길이 상한', h.MP.send(null) === false && h.MP.broadcast(null) === false && h.MP.send('가'.repeat(500)) === true && h.api.leave() === true);
  }

  /* ---- 2-2) 재연결: pagehide/pageshow · visibilitychange · 절전(벽시계 stale) ---- */
  section('[2-2] 백그라운드 복귀 · 절전 복귀 재연결');
  {
    const h2 = loadWss();
    h2.connect(h2.sockets[0]); await flush();
    const lane = h2.api._lanes[0];
    ok('초기 연결 online', h2.api.status().online && lane.state === 'online' && h2.sockets.length === 1);
    const reconnBefore = lane.reconnects;

    // 짧은 가림 → 복귀: 재연결 없이 ping
    h2.doc.hidden = true; h2.fireDoc('visibilitychange');
    h2.doc.hidden = false; h2.fireDoc('visibilitychange');
    ok('짧은 탭 복귀: 재연결 없이 ping(0xC0)만 전송', h2.sockets.length === 1 && h2.sockets[0].sent.some(b => b && b[0] === 0xC0) && lane.state === 'online');

    // pagehide → 링크 정리 + bye
    h2.fireWin('pagehide');
    ok('pagehide: 링크 정리(state idle·link null) · 소켓 종료 · bye 발행', lane.state === 'idle' && lane.link === null && h2.sockets[0].readyState === 3 && h2.sockets[0].sent.some(b => b && b[0] === 0x30 && new TextDecoder().decode(b).indexOf('"t":"bye"') >= 0), { state: lane.state, rs: h2.sockets[0].readyState });
    // pageshow → 즉시 재연결
    h2.fireWin('pageshow');
    ok('pageshow: 백오프 기다리지 않고 즉시 재연결(새 소켓)', h2.sockets.length === 2 && lane.state === 'connecting', { socks: h2.sockets.length, state: lane.state });
    h2.connect(h2.sockets[1]); await flush();
    ok('재연결 CONNACK 후 online 복구 · reconnects 증가', lane.state === 'online' && h2.api.status().online && lane.reconnects === reconnBefore + 1, { state: lane.state, reconnects: lane.reconnects });

    // 절전: performance.now 정지(그대로) + 벽시계만 2분 경과 → wall stale 판정으로 재연결
    h2.state.wall += 120000;
    h2.doc.hidden = false; h2.fireDoc('visibilitychange');
    ok('절전 복귀(벽시계 2분 경과·perf 시계 정지): stale 판정 후 즉시 재연결', h2.sockets.length === 3 && lane.state === 'connecting' && h2.sockets[1].readyState === 3, { socks: h2.sockets.length, state: lane.state, oldRs: h2.sockets[1].readyState });
    h2.connect(h2.sockets[2]); await flush();
    ok('절전 복귀 재연결 후 online', lane.state === 'online' && h2.api.status().online, lane.state);
    const stH = h2.api.status();
    ok('재연결 후 배지 카운트 정상(공용 1번 · 1/8)', stH.idx === 1 && stH.count === 1 && stH.kind === 'pub', { idx: stH.idx, count: stH.count });

    // online 이벤트 복귀도 즉시 재연결
    h2.state.wall += 120000;
    h2.fireWin('online');
    ok('online 이벤트(네트워크 복구)에서도 stale 재연결', h2.sockets.length === 4 && lane.state === 'connecting', h2.sockets.length);
  }

  /* ---- 2-3) 후보 브로커 전환(장애 시 다음 후보) ---- */
  section('[2-3] 후보 브로커 전환 · 전체 실패 시 대기');
  {
    const h3 = loadWss();
    // 후보 1 실패(연결 전 close)
    h3.sockets[0].readyState = 1; if (h3.sockets[0].onopen) h3.sockets[0].onopen();
    h3.sockets[0].readyState = 3; if (h3.sockets[0].onclose) h3.sockets[0].onclose({ code: 1006 });
    await flush();
    ok('후보 1 실패 → 후보 2(Shiftr 443)로 자동 전환', h3.sockets.length === 2 && h3.sockets[1].url === 'wss://public.cloud.shiftr.io/mqtt', h3.sockets.map(s => s.url));
    // 후보 2·3·4 모두 실패 → waiting + 1초 백오프 예약
    let guard = 0;
    while (h3.sockets.length < 4 && guard++ < 6) {
      const s = h3.sockets[h3.sockets.length - 1];
      s.readyState = 1; if (s.onopen) s.onopen();
      s.readyState = 3; if (s.onclose) s.onclose({ code: 1006 });
      await flush();
    }
    const last = h3.sockets[h3.sockets.length - 1];
    last.readyState = 1; if (last.onopen) last.onopen();
    last.readyState = 3; if (last.onclose) last.onclose({ code: 1006 });
    await flush();
    const l3 = h3.api._lanes[0];
    ok('4개 후보 전부 실패 → waiting · fails=1 · retryInMs 1000', l3.state === 'waiting' && l3.fails === 1 && l3.retryInMs === 1000, { state: l3.state, fails: l3.fails, retryInMs: l3.retryInMs });
    ok('후보 URL 순서(Coreflux→Shiftr→EMQX→HiveMQ) 준수', h3.sockets.map(s => s.url).join(',') === 'wss://iot.coreflux.cloud:443/mqtt,wss://public.cloud.shiftr.io/mqtt,wss://broker.emqx.io:8084/mqtt,wss://broker.hivemq.com:8884/mqtt', h3.sockets.map(s => s.url));
    // 1초 후 자동 재시도 → 새 소켓
    h3.advance(1000); await flush();
    ok('백오프 1초 경과 → 자동 재시도 소켓 생성', h3.sockets.length === 5, h3.sockets.length);
    // 재시도 성공 → online
    h3.connect(h3.sockets[4]); await flush();
    ok('재시도 성공 시 online · fails 0 리셋', l3.state === 'online' && l3.fails === 0, { state: l3.state, fails: l3.fails });
  }

  /* ================================================================ 3) 오디오 재생 안정성 */
  section('[3] 오디오 재생 안정성 (첫 터치 전 · 절전 복귀 · 누락 별칭)');
  {
    // 3-a) AudioContext 미지원 브라우저: 전 API 무예외
    const hA = loadAudio({});
    ok('오디오 모듈 로드 예외 0 · GameAudio 설치', !hA.err && !!hA.GA, hA.err && hA.err.message);
    ok('AudioContext 미지원: hasAC=false · isRunning=false', hA.GA.status().hasAC === false && hA.GA.isRunning() === false);
    let noAcErrs = [];
    for (const k of Object.keys(hA.GA)) {
      if (typeof hA.GA[k] !== 'function') continue;
      try { hA.GA[k](); } catch (e) { noAcErrs.push(k + ': ' + e.message); }
    }
    ok('AudioContext 미지원에서 전 API 무인자 호출 예외 0 (' + Object.keys(hA.GA).filter(k => typeof hA.GA[k] === 'function').length + '종)', noAcErrs.length === 0, noAcErrs);
    let argErrs = [];
    try {
      hA.GA.unlock(); hA.GA.startTitle(); hA.GA.setMood('plaza'); hA.GA.minigameMood('rush'); hA.GA.stopAllBgm();
      hA.GA.step('water'); hA.GA.combo(3); hA.GA.arcadeAction('batter', 3, 1); hA.GA.impact(true, 2, 'boss', 5, 'sword_1handed');
      hA.GA.voice('attack', { chance: 1, gap: 0 }); hA.GA.announce('annFight'); hA.GA.clash({ heavy: true }); hA.GA.sizzle(true); hA.GA.sizzle(false);
      hA.GA.arcadeActionIds(); hA.GA.bgmSongs(); hA.GA.bgmInfo(); hA.GA.audioProbe(); hA.GA.moodAliases(); hA.GA.status2();
    } catch (e) { argErrs.push(e.message); }
    ok('AudioContext 미지원에서 인자 호출(fx·unlock·mood·impact 등) 예외 0', argErrs.length === 0, argErrs);

    // 3-b) 누락 별칭: 호출 지점 전수 스캔 + 미정의 별칭 no-op
    const hB = loadAudio({ AudioContext: makeFakeAC({}) });
    const callNames = new Set();
    const pat = /(?:window\.)?(?:GameAudio|Sfx(?:\(\))?)\.([A-Za-z_$][A-Za-z0-9_$]*)/g;
    const jsFiles = fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'));
    for (const f of jsFiles) {
      if (f === 'audio.js') continue;
      const text = srcOf('js/' + f);
      let m; while ((m = pat.exec(text))) callNames.add(m[1]);
    }
    const missing = [...callNames].filter(n => typeof hB.GA[n] !== 'function');
    ok('코드베이스 호출 별칭 ' + callNames.size + '종 전부 typeof function (누락 0)', missing.length === 0, missing);
    let aliasAddErr = null; let failRet, clangRet;
    try { failRet = hB.GA.fail(); clangRet = hB.GA.clang(); } catch (e) { aliasAddErr = e.message; }
    ok('기존 누락 별칭 fail·clang 추가됨(호출 예외 0)', typeof hB.GA.fail === 'function' && typeof hB.GA.clang === 'function' && aliasAddErr === null, { aliasAddErr: aliasAddErr, failRet: failRet });
    let aliasErr = null;
    try { hB.GA.fail(); hB.GA.clang(); hB.GA['no_such_alias_v129'](); hB.GA['도깨비별칭'](); } catch (e) { aliasErr = e.message; }
    ok('미정의 별칭 호출도 예외 0 · false 반환', aliasErr === null && hB.GA['no_such_alias_v129']() === false, aliasErr);
    ok('GameAudio 는 thenable 아님(then === undefined)', typeof hB.GA.then === 'undefined' && typeof hB.GA.catch === 'undefined');

    // 3-c) 첫 터치 전: SFX 호출은 AudioContext 를 만들지 않고 예외 0
    let preErr = [];
    try { hB.GA.click(); hB.GA.hit(true, 1, 'armor', 2, 'sword_1handed'); hB.GA.whoosh(1, 'sword_1handed'); hB.GA.setMood('plaza'); hB.GA.setCombatMode('boss'); hB.GA.stopAllBgm(); } catch (e) { preErr.push(e.message); }
    ok('첫 터치 전 SFX 호출: 예외 0 · AudioContext 미생성', preErr.length === 0 && hB.sandbox.AudioContext.instances.length === 0, { errs: preErr, inst: hB.sandbox.AudioContext.instances.length });

    // 3-d) 첫 터치(pointerdown) → unlock: AudioContext 생성 + resume 안전 호출
    hB.fire('window', 'pointerdown');
    const ac1 = hB.sandbox.AudioContext.instances[0];
    ok('첫 터치 시 AudioContext 1개 생성 · resume 호출 · unlocked', hB.sandbox.AudioContext.instances.length === 1 && ac1 && ac1.resumeCalls >= 1 && hB.GA.status().unlocked === true && hB.GA.isRunning() === true, { inst: hB.sandbox.AudioContext.instances.length, resume: ac1 && ac1.resumeCalls });

    // 3-e) 탭 숨김 → suspend · 복귀 → resume (절전 복귀)
    hB.doc.hidden = true; hB.fire('document', 'visibilitychange');
    ok('탭 숨김 시 AudioContext.suspend 안전 호출', ac1.suspendCalls === 1 && ac1.state === 'suspended', { calls: ac1.suspendCalls, state: ac1.state });
    hB.doc.hidden = false; hB.fire('document', 'visibilitychange');
    ok('탭 복귀 시 resume() 재개 · running 복구', ac1.resumeCalls >= 2 && ac1.state === 'running' && hB.GA.isRunning() === true, { resume: ac1.resumeCalls, state: ac1.state });
    hB.fire('window', 'pagehide'); hB.fire('window', 'pageshow');
    ok('pagehide/pageshow 에서도 suspend→resume 예외 0', ac1.state === 'running' && ac1.resumeCalls >= 3, { resume: ac1.resumeCalls, state: ac1.state });

    // 3-f) 그 상태에서 전 API 무인자 호출 + 인터벌 콜백 무예외
    let runErrs = [];
    for (const k of Object.keys(hB.GA)) {
      if (typeof hB.GA[k] !== 'function') continue;
      try { hB.GA[k](); } catch (e) { runErrs.push(k + ': ' + e.message); }
    }
    ok('오디오 running 상태에서 전 API 무인자 호출 예외 0', runErrs.length === 0, runErrs);
    let ivErrs = [];
    for (const iv of hB.intervals) {
      for (const hidden of [false, true]) {
        hB.doc.hidden = hidden;
        try { iv.fn(); } catch (e) { ivErrs.push(iv.ms + 'ms hidden=' + hidden + ' ' + e.message); }
      }
    }
    hB.doc.hidden = false;
    ok('내부 인터벌(music·bgmTick·fade·ambience) hidden/visible 실행 예외 0', ivErrs.length === 0, ivErrs);

    // 3-g) resume() 가 undefined 반환(구형 Safari) · 동기 throw · reject(Promise 계열) 모두 무해
    for (const mode of ['resumeUndefined', 'resumeThrows', 'resumeThenable']) {
      const acOpts = { initialState: 'suspended' }; acOpts[mode] = true;
      const ACm = makeFakeAC(acOpts);
      const hm = loadAudio({ AudioContext: ACm });
      let e1 = null, e2 = null, e3 = null;
      try { hm.fire('window', 'pointerdown'); hm.GA.unlock(); hm.GA.startTitle(); } catch (e) { e1 = e.message; }
      try { hm.doc.hidden = true; hm.fire('document', 'visibilitychange'); hm.doc.hidden = false; hm.fire('document', 'visibilitychange'); } catch (e) { e2 = e.message; }
      try { hm.GA.toggle(); hm.GA.toggle(); hm.GA.click(); hm.GA.setCombatMode('combat'); } catch (e) { e3 = e.message; }
      const acm = ACm.instances[0];
      const rejectCaught = mode !== 'resumeThenable' || (acm && acm.resumeCaught >= 1);
      ok('resume ' + mode + ': 예외 0 · resume 호출·거부 처리', e1 === null && e2 === null && e3 === null && ACm.instances.length === 1 && acm.resumeCalls >= 2 && rejectCaught, { e1: e1, e2: e2, e3: e3, resume: acm && acm.resumeCalls, caught: acm && acm.resumeCaught });
    }
    // suspend 도 undefined/throw 여도 무해
    {
      const ACs = makeFakeAC({ initialState: 'running', suspendThrows: true });
      const hs = loadAudio({ AudioContext: ACs });
      let es = null;
      try { hs.fire('window', 'pointerdown'); hs.doc.hidden = true; hs.fire('document', 'visibilitychange'); } catch (e) { es = e.message; }
      ok('suspend() 동기 throw 에도 예외 0', es === null && ACs.instances[0].suspendCalls >= 1, { es: es, calls: ACs.instances[0] && ACs.instances[0].suspendCalls });
    }

    // 3-h) iOS interrupted 상태에서 복귀 · bgmTick 자동 재개 시도
    {
      const ACi = makeFakeAC({ initialState: 'interrupted' });
      const hi = loadAudio({ AudioContext: ACi });
      hi.fire('window', 'pointerdown');
      const aci = ACi.instances[0];
      ok('iOS interrupted 초기 상태에서도 첫 터치로 resume 호출 · running', aci.resumeCalls >= 1 && aci.state === 'running' && hi.GA.isRunning(), { resume: aci.resumeCalls, state: aci.state });
      // 터치 후 다시 interrupted(전화·앱 전환) → 탭 복귀 시 resume 호출
      aci.state = 'interrupted'; const rBefore = aci.resumeCalls;
      hi.doc.hidden = true; hi.fire('document', 'visibilitychange');
      hi.doc.hidden = false; hi.fire('document', 'visibilitychange');
      ok('iOS interrupted 상태 복귀: resume 호출로 running 복구', aci.resumeCalls === rBefore + 1 && aci.state === 'running' && hi.GA.isRunning(), { rBefore: rBefore, resume: aci.resumeCalls, state: aci.state });
      // 다시 interrupted 로 두고 bgmTick(50ms 인터벌) 자동 재개 시도
      aci.state = 'interrupted'; const before = aci.resumeCalls;
      const tickIv = hi.intervals.filter(iv => iv.ms === 50);
      tickIv.forEach(iv => { try { iv.fn(); } catch (e) { } });
      ok('bgmTick: interrupted 컨텍스트 자동 resume 시도', aci.resumeCalls === before + 1 && aci.state === 'running', { before: before, after: aci.resumeCalls, state: aci.state });
    }

    // 3-i) 첫 터치 전 visibilitychange(복귀)는 컨텍스트를 만들지 않음
    {
      const ACp = makeFakeAC({});
      const hp = loadAudio({ AudioContext: ACp });
      hp.doc.hidden = true; hp.fire('document', 'visibilitychange');
      hp.doc.hidden = false; hp.fire('document', 'visibilitychange');
      hp.fire('window', 'pageshow');
      ok('첫 터치 전 복귀 이벤트: AudioContext 미생성 · resume 미호출(예외 0)', ACp.instances.length === 0);
    }

    // 3-j) setVolumes 이상 입력에도 예외 0 · 값 범위 유지
    {
      const ACv = makeFakeAC({});
      const hv = loadAudio({ AudioContext: ACv });
      let ev = null;
      try { hv.GA.setVolumes({ bgm: 'abc', sfx: -5, voice: 99 }); hv.GA.setVolumes(null); hv.GA.setMuted(true); hv.GA.setMuted(false); } catch (e) { ev = e.message; }
      const vv = hv.GA.getVolumes();
      ok('setVolumes 이상 입력: 예외 0 · 0~1 클램프', ev === null && vv.bgm === 0 && vv.sfx === 0 && vv.voice === 1, { ev: ev, vv: vv });
    }
  }

  console.log('\n============================');
  console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
