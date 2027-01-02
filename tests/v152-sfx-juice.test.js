/* v152 병렬 8 — 전 게임 효과음(SFX) 재미·손맛 고도화 엔진 (window.SfxJuice) 단위 테스트
   실행: node tests/v152-sfx-juice.test.js   (Node 전용 · Chromium/jsdom 0 · Mock AudioContext + 실제 js/audio.js vm 로드)
   검증:
     [A] node --check · window.SfxJuice 노출 · 전 SFX API 19종 · 펜타토닉 상수 · 금지 토큰 0 (SAVE_KEY/자체 AudioContext 생성/localStorage/fetch)
     [B] GameAudio AudioContext 재사용(자동 생성 0 · 로드 전/후 · 훅 추적 · 컴프레서 체인 합류) · AC 부재/suspended/hidden 무해 no-op
     [C] 콤보 펜타토닉 상승(C5→D5→E5→G5→A5→C6→D6→E6) · 상한/하한 클램프 · 1.8초 자동 0 리셋 · match/coinStreak · 스로틀
     [D] 전투 5종 — hit(±6% 랜덤 피치·로우컷 노이즈·펀치) · crit(금속 스파크) · bossHorn · bossKill(3단 팡파르) · ultBoom(충전↑→착탄 붐)
     [E] 생활·미니게임 11종 — eggCrack/eggHatch/mergeOk/cafeServe/cafeFail/cafeBell/fishChomp/fishSplash/uiClick/uiTab/upgrade
     [F] 뮤트 · 효과음 볼륨 0 차단 · 볼륨 비례 스케일(슬라이더 100% 존중)
     [G] attach() 안전 래핑(기존 함수 유지 · 재귀 0 · 멱등) · 전역 이벤트 브릿지(v152:sfx · cpl:combo · cpl:boss 송수신 루프 0) · V96.sfx 래핑
     [H] 장애 내성(노드 throw) · 300회 스트레스 예외 0 · stats 복사본 · reset() · window/document 부재 샌드박스
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MOD_PATH = path.join(ROOT, 'js/petland-v152-sfx-juice.js');
const AUD_PATH = path.join(ROOT, 'js/audio.js');
const MOD_SRC = fs.readFileSync(MOD_PATH, 'utf8');
const AUD_SRC = fs.readFileSync(AUD_PATH, 'utf8');
const PENTA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
const SFX_NAMES = ['combo', 'match', 'coinStreak', 'hit', 'crit', 'bossHorn', 'bossKill', 'ultBoom',
  'eggCrack', 'eggHatch', 'mergeOk', 'cafeServe', 'cafeFail', 'cafeBell', 'fishChomp', 'fishSplash',
  'uiClick', 'uiTab', 'upgrade'];
const ELEVEN = ['eggCrack', 'eggHatch', 'mergeOk', 'cafeServe', 'cafeFail', 'cafeBell', 'fishChomp', 'fishSplash', 'uiClick', 'uiTab', 'upgrade'];

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-4 : eps);

/* ================================================================ Mock AudioContext */
function makeParam(init) {
  return {
    value: init, events: [],
    setValueAtTime(v, t) { this.value = v; this.events.push({ op: 'set', v, t: t == null ? 0 : t }); return this; },
    exponentialRampToValueAtTime(v, t) { this.value = v; this.events.push({ op: 'exp', v, t: t == null ? 0 : t }); return this; },
    linearRampToValueAtTime(v, t) { this.value = v; this.events.push({ op: 'lin', v, t: t == null ? 0 : t }); return this; },
    cancelScheduledValues() { return this; },
    cancelAndHoldAtTime() { return this; },
    setTargetAtTime(v) { this.value = v; return this; }
  };
}
function makeMockAC(opts) {
  opts = opts || {};
  const log = { instances: [], created: [], osc: 0, noise: 0, connects: [], comps: [] };
  function makeNode(kind, extra) {
    const n = Object.assign({
      _kind: kind, _to: [],
      connect(dest) { this._to.push(dest); log.connects.push([kind, (dest && dest._kind) || 'dest']); return dest; },
      disconnect() {}
    }, extra || {});
    log.created.push(n);
    return n;
  }
  function AC() {
    this.state = opts.initialState || 'suspended';
    this.currentTime = 0; this.sampleRate = 48000;
    this.destination = { _kind: 'destination', connect() {}, disconnect() {} };
    this.resumeCalls = 0;
    log.instances.push(this);
  }
  AC.prototype.resume = function () { this.resumeCalls++; if (opts.resumeStaySuspended) return Promise.resolve(); this.state = 'running'; return Promise.resolve(); };
  AC.prototype.suspend = function () { this.state = 'suspended'; return Promise.resolve(); };
  AC.prototype.createGain = function () { return makeNode('gain', { context: this, gain: makeParam(1) }); };
  AC.prototype.createOscillator = function () {
    log.osc++;
    return makeNode('osc', { context: this, type: 'sine', frequency: makeParam(440), detune: makeParam(0),
      start(t) { this._start = t; }, stop(t) { this._stop = t; } });
  };
  AC.prototype.createBiquadFilter = function () { return makeNode('filter', { context: this, type: 'lowpass', frequency: makeParam(350), Q: makeParam(1), gain: makeParam(0) }); };
  AC.prototype.createBufferSource = function () {
    log.noise++;
    return makeNode('src', { context: this, buffer: null, loop: false, playbackRate: makeParam(1),
      start(t) { this._start = t; }, stop(t) { this._stop = t; } });
  };
  AC.prototype.createBuffer = function (ch, len) {
    const arr = new Float32Array(Math.max(1, Math.min(len || 1, 4800)));
    return { duration: (len || 1) / 48000, numberOfChannels: ch || 1, getChannelData() { return arr; } };
  };
  AC.prototype.createConvolver = function () { return makeNode('conv', { context: this, buffer: null }); };
  AC.prototype.createDynamicsCompressor = function () {
    const c = makeNode('comp', { context: this, threshold: makeParam(-24), knee: makeParam(30), ratio: makeParam(12), attack: makeParam(0.003), release: makeParam(0.25), reduction: 0 });
    log.comps.push(c); return c;
  };
  AC.prototype.decodeAudioData = function (ab, res) { const b = { duration: 0.5 }; if (typeof res === 'function') res(b); return Promise.resolve(b); };
  return { AC, log };
}

/* ================================================================ vm 샌드박스 + 실제 audio.js + SfxJuice 로드 */
function loadEnv(opts) {
  opts = opts || {};
  const mock = makeMockAC(opts);
  const pref = Object.assign({}, opts.pref || {});
  const listeners = { window: {}, document: {} };
  const events = [];
  let wall = 1700000000000;
  function VmDate(...a) { return a.length ? new Date(...a) : new Date(wall); }
  VmDate.now = () => wall; VmDate.UTC = Date.UTC; VmDate.parse = Date.parse; VmDate.prototype = Date.prototype;
  const doc = {
    hidden: !!opts.hidden,
    addEventListener(t, fn) { (listeners.document[t] = listeners.document[t] || []).push(fn); },
    removeEventListener() {}
  };
  const sandbox = {
    console, document: doc, Date: VmDate,
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36', platform: 'Linux', maxTouchPoints: 5 },
    localStorage: {
      getItem(k) { return Object.prototype.hasOwnProperty.call(pref, k) ? pref[k] : null; },
      setItem(k, v) { pref[k] = String(v); },
      removeItem(k) { delete pref[k]; }
    },
    setInterval() { return 1; }, clearInterval() {}, setTimeout() { return 1; }, clearTimeout() {},
    fetch() { return Promise.resolve({ ok: false, status: 404 }); },
    Audio: function (src) {
      this.src = src; this.paused = true; this.volume = 0; this.loop = false; this.preload = ''; this.crossOrigin = '';
      this.addEventListener = function () {}; this.play = function () { this.paused = false; return Promise.resolve(); }; this.pause = function () { this.paused = true; };
    },
    CustomEvent: function (type, init) { this.type = type; this.detail = init ? init.detail : undefined; },
    addEventListener(t, fn) { (listeners.window[t] = listeners.window[t] || []).push(fn); },
    removeEventListener() {},
    dispatchEvent(ev) {
      events.push({ type: ev.type, detail: ev.detail });
      (listeners.window[ev.type] || []).slice().forEach(fn => { try { fn(ev); } catch (e) {} });
      return true;
    }
  };
  if (!opts.noAC) sandbox.AudioContext = mock.AC;
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const M = Object.create(Math); M.random = mulberry32(opts.seed == null ? 777 : opts.seed);
  sandbox.Math = M;
  const ctx = vm.createContext(sandbox);
  let audioErr = null;
  if (opts.loadAudio !== false) { try { vm.runInContext(AUD_SRC, ctx, { filename: 'audio.js' }); } catch (e) { audioErr = e; } }
  const env = {
    sandbox, win: sandbox, doc, mock, AC: mock.AC, log: mock.log, listeners, events, pref, audioErr, modErr: null,
    GA: undefined, SJ: undefined,
    advance(sec) { mock.log.instances.forEach(ac => { ac.currentTime += sec; }); wall += sec * 1000; },
    fire(type, detail) { const ev = { type, detail }; (listeners.window[type] || []).slice().forEach(fn => { try { fn(ev); } catch (e) {} }); },
    dispatch(type, detail) { return sandbox.dispatchEvent(new sandbox.CustomEvent(type, { detail })); }
  };
  if (opts.beforeModule) opts.beforeModule(sandbox, mock, pref, env);
  try { vm.runInContext(MOD_SRC, ctx, { filename: 'petland-v152-sfx-juice.js' }); } catch (e) { env.modErr = e; }
  env.GA = sandbox.GameAudio;
  env.SJ = sandbox.SfxJuice;
  return env;
}
/* 실행 1회 스냅샷 — 생성된 osc/src/filter/gain 노드와 파라미터 이벤트를 요약 */
function snap(env, fn) {
  const lg = env.log;
  lg.created = []; lg.osc = 0; lg.noise = 0;
  const ac = lg.instances[0];
  const t0 = ac ? ac.currentTime : 0;
  let ret, err = null;
  try { ret = fn(); } catch (e) { err = e; }
  const created = lg.created.slice();
  const oscs = created.filter(n => n._kind === 'osc');
  const srcs = created.filter(n => n._kind === 'src');
  const gains = created.filter(n => n._kind === 'gain');
  const filters = created.filter(n => n._kind === 'filter');
  const tones = oscs.map(o => {
    const ev = o.frequency.events;
    const se = ev.find(e => e.op === 'set');
    const rp = ev.find(e => e.op === 'exp' || e.op === 'lin');
    return { freq: se ? se.v : null, to: rp ? rp.v : null, type: o.type, start: (o._start != null ? o._start : 0) - t0, dur: (o._stop != null ? o._stop : 0) - (o._start != null ? o._start : 0) };
  });
  const noises = srcs.map(s => {
    const flt = s._to && s._to[0];
    const ev = (flt && flt.frequency) ? flt.frequency.events : [];
    const se = ev.find(e => e.op === 'set');
    const rp = ev.find(e => e.op === 'exp' || e.op === 'lin');
    return { f0: se ? se.v : null, f1: rp ? rp.v : null, type: flt ? flt.type : null, q: flt && flt.Q ? flt.Q.value : null, start: (s._start != null ? s._start : 0) - t0, dur: (s._stop != null ? s._stop : 0) - (s._start != null ? s._start : 0) };
  });
  let peakGain = 0;
  for (const g of gains) for (const e of g.gain.events) if (e.v > peakGain) peakGain = e.v;
  return { ret, err, created, oscs, srcs, gains, filters, tones, noises, peakGain, t0, ac };
}
function fresh(env) { if (env.SJ) env.SJ.reset(); env.advance(0.5); }
function emitted(env, type) { return env.events.filter(e => e.type === type && e.detail && e.detail._src === 'sfxjuice'); }

/* ================================================================ [A] 문법 · 정적 게이트 · API */
section('=== [A] node --check · window.SfxJuice · 전 SFX API 19종 · 금지 토큰 0 ===');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-v152-sfx-juice.js', 'tests/v152-sfx-juice.test.js']) {
    try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; msg = f + ': ' + String(e.stderr || e).slice(0, 300); }
  }
  ok('node --check 2파일 통과 (모듈 · 테스트)', syn, msg);

  const env = loadEnv({ loadAudio: false });
  const SJ = env.SJ;
  ok('로드 예외 0 · window.SfxJuice 노출 · version 152 · CPL.SfxJuice 별칭', env.modErr == null && !!SJ && SJ.version === 152 && SJ.name === 'SfxJuice' && env.win.CPL && env.win.CPL.SfxJuice === SJ, env.modErr ? String(env.modErr) : 'ok');
  ok('SFX API 19종 전수 함수', SFX_NAMES.every(n => typeof SJ[n] === 'function'), SFX_NAMES.filter(n => typeof SJ[n] !== 'function'));
  ok('보조 API (attach · stats · state · reset · play · dispatch · playSfx · getContext · refreshContext)',
    ['attach', 'stats', 'state', 'reset', 'play', 'dispatch', 'playSfx', 'getContext', 'refreshContext'].every(k => typeof SJ[k] === 'function'));
  ok('names 19종 일치', SJ.names.length === 19 && SFX_NAMES.every(n => SJ.names.indexOf(n) >= 0), SJ.names.length);
  ok('펜타토닉 상수 C5→D5→E5→G5→A5→C6→D6→E6', JSON.stringify(SJ.penta) === JSON.stringify(PENTA), SJ.penta.join(','));
  ok('콤보 리셋 1.8초 상수', SJ.v152.resetSec === 1.8 && SJ.v152.penta.length === 8, SJ.v152.resetSec);
  ok('스로틀 간격 19종 전부 양수', SFX_NAMES.every(n => typeof SJ.v152.gaps[n] === 'number' && SJ.v152.gaps[n] > 0), Object.keys(SJ.v152.gaps).length);

  ok('금지 토큰 0 — SAVE_KEY · SAVE_VERSION · localStorage · sessionStorage', !/SAVE_KEY|SAVE_VERSION|localStorage|sessionStorage/.test(MOD_SRC));
  ok('자체 AudioContext 생성 0 — new AudioContext/webkitAudioContext 리터럴 없음', !/\bnew\s+(?:window\.)?(?:webkit)?AudioContext\b/.test(MOD_SRC) && !/new\s+AC\b/.test(MOD_SRC));
  ok('네트워크·DOM 생성 0 — fetch · XMLHttpRequest · createElement 없음', !/\bfetch\s*\(|XMLHttpRequest|createElement/.test(MOD_SRC));
  ok('GameAudio 재사용 흔적 — __v79Comp · __v135Limiter · isMuted · getVolumes 접근', ['__v79Comp', '__v135Limiter', 'isMuted', 'getVolumes'].every(t => MOD_SRC.indexOf(t) >= 0));
  ok('전역 이벤트 3종 브릿지 토큰 존재 (v152:sfx · cpl:combo · cpl:boss)', ['v152:sfx', 'cpl:combo', 'cpl:boss'].every(t => MOD_SRC.indexOf(t) >= 0));
  ok('모듈 파일 크기 > 15KB (실구현)', MOD_SRC.length > 15000, MOD_SRC.length);
}

/* ================================================================ [B] AudioContext 재사용 · 무해 강등 */
section('=== [B] GameAudio AudioContext 재사용(자동 생성 0) · 부재/잠금/가림 무해 no-op ===');
{
  // B1: 모듈 로드 → GameAudio.unlock() → 추적된 같은 컨텍스트 재사용
  const env = loadEnv({ seed: 11 });
  const { SJ, GA } = env;
  ok('실제 audio.js 로드 성공 · GameAudio Proxy 존재', env.audioErr == null && !!GA && typeof GA.unlock === 'function', env.audioErr ? String(env.audioErr) : 'ok');
  fresh(env);
  const before = snap(env, () => SJ.hit());
  ok('unlock 전: hit() false · AudioContext 자동 생성 0 · 노드 0', before.ret === false && before.err == null && env.log.instances.length === 0 && before.created.length === 0, { ret: before.ret, ac: env.log.instances.length, n: before.created.length });
  fresh(env);
  ok('unlock 전: blocked.noCtx 누적 · errors 0', SJ.stats().blocked.noCtx >= 1 && SJ.stats().errors === 0, SJ.stats().blocked);

  GA.unlock();
  const ac = env.log.instances[0];
  ok('GA.unlock() → AudioContext 정확히 1개 · running', env.log.instances.length === 1 && ac && ac.state === 'running', env.log.instances.length);
  ok('SJ.getContext() === GameAudio 의 AudioContext (재사용)', SJ.getContext() === ac && SJ.refreshContext() === true && SJ.getContext() === ac);
  fresh(env);
  const after = snap(env, () => SJ.hit());
  ok('재사용 컨텍스트에서 hit() 발음 · osc ≥ 2 · noise ≥ 2 · 예외 0', after.ret === true && after.err == null && after.oscs.length >= 2 && after.srcs.length >= 2 && after.oscs.every(o => o.context === ac), { osc: after.oscs.length, noise: after.srcs.length });
  ok('출력이 GameAudio 마스터 컴프레서 체인(__v79Comp)으로 합류', after.gains.some(g => g._to.indexOf(env.win.__v79Comp) >= 0) && env.win.__v79Comp && env.win.__v79Comp.context === ac);

  // B1-b: 컴프레서 전역 제거 후에도 생성자 훅 추적으로 같은 컨텍스트 발견
  delete env.win.__v79Comp; delete env.win.__v135Limiter;
  ok('컴프레서 참조 제거 후 refreshContext → 생성자 훅 추적 컨텍스트 재발견', SJ.refreshContext() === true && SJ.getContext() === ac);
  fresh(env);
  ok('훅 경로에서도 uiClick 발음 성공', snap(env, () => SJ.uiClick()).ret === true);

  // B2: audio.js 언락이 모듈 로드보다 먼저(늦게 로드) — 컴프레서 .context 경로
  const env2 = loadEnv({ seed: 12, beforeModule(sb) { sb.GameAudio.unlock(); } });
  const ac2 = env2.log.instances[0];
  ok('늦은 로드(먼저 unlock): AudioContext 1개 · getContext() 가 그 컨텍스트', env2.log.instances.length === 1 && env2.SJ.getContext() === ac2 && ac2.state === 'running');
  fresh(env2);
  const lateHit = snap(env2, () => env2.SJ.hit());
  ok('늦은 로드에서도 hit() 발음 · 같은 컨텍스트', lateHit.ret === true && lateHit.oscs.every(o => o.context === ac2));

  // B3: AudioContext 자체가 없는 환경 — 자동 생성 0 · 무해 no-op
  const env3 = loadEnv({ loadAudio: false, noAC: true });
  let noAcThrew = null, allFalse = true;
  try { for (const n of SFX_NAMES) { const r = env3.SJ[n]((n === 'mergeOk') ? 2 : undefined); if (r !== false) allFalse = false; } }
  catch (e) { noAcThrew = String(e); }
  ok('AudioContext 부재: 19종 전부 false · 예외 0 · errors 0', allFalse && noAcThrew === null && env3.SJ.stats().errors === 0 && env3.SJ.stats().blocked.noCtx >= 19, { err: noAcThrew, blocked: env3.SJ.stats().blocked.noCtx });
  ok('AudioContext 부재 환경에서 AudioContext 객체 생성 0', env3.log.instances.length === 0 && env3.win.AudioContext === undefined);

  // B4: suspended(제스처 잠금) — 노드 생성 0 · 예외 0
  const env4 = loadEnv({ seed: 14 });
  env4.GA.unlock();
  const ac4 = env4.log.instances[0];
  ac4.state = 'suspended';
  fresh(env4);
  const susp = snap(env4, () => env4.SJ.hit());
  ok('suspended: hit() false · 생성 노드 0 · blocked.suspended', susp.ret === false && susp.err == null && susp.created.length === 0 && env4.SJ.stats().blocked.suspended >= 1, { created: susp.created.length, blk: env4.SJ.stats().blocked.suspended });
  ac4.state = 'running';
  fresh(env4);
  ok('running 복귀 후 즉시 hit() 발음 재개', snap(env4, () => env4.SJ.hit()).ret === true);

  // B5: document.hidden — 백그라운드 탭 소리 0
  env4.doc.hidden = true;
  fresh(env4);
  const hid = snap(env4, () => env4.SJ.uiClick());
  ok('document.hidden: uiClick() false · 노드 0 · blocked.hidden', hid.ret === false && hid.created.length === 0 && env4.SJ.stats().blocked.hidden >= 1);
  env4.doc.hidden = false;
  fresh(env4);
  ok('hidden 해제 후 발음 재개', snap(env4, () => env4.SJ.uiClick()).ret === true);

  // B6: GameAudio 없는 순수 환경 — __v79Comp.context 만으로 동작 · 기본 볼륨 0.95
  const env5 = loadEnv({ loadAudio: false, seed: 15 });
  const ac5 = new env5.win.AudioContext(); ac5.state = 'running';
  env5.win.__v79Comp = { _kind: 'comp', context: ac5, connect() {} };
  env5.advance(1);
  const solo = snap(env5, () => env5.SJ.hit());
  ok('GameAudio 없이도 컴텍스트 재사용 발음 · 기본 볼륨 0.95 · muted false', solo.ret === true && near(env5.SJ.stats().sfxVol, 0.95) && env5.SJ.stats().muted === false && solo.oscs.length >= 2);
}

/* ================================================================ [C] 콤보 펜타토닉 · 클램프 · 1.8초 리셋 */
section('=== [C] 콤보 펜타토닉 상승(C5→…→E6) · 클램프 · 1.8초 리셋 · match/coinStreak ===');
{
  const env = loadEnv({ seed: 21 });
  env.GA.unlock();
  const SJ = env.SJ;
  fresh(env);
  const comboPitches = [];
  let comboOk = true, comboErr = null;
  for (let i = 1; i <= 8; i++) {
    env.advance(0.1);
    const s = snap(env, () => SJ.combo(i));
    if (s.ret !== true || s.err) { comboOk = false; comboErr = s.err; }
    comboPitches.push(SJ.stats().last.pitch);
    if (!s.tones.some(t => Math.abs(t.freq - PENTA[i - 1]) < 0.01)) comboOk = false;
  }
  ok('combo(1..8) → 8음 펜타토닉 정확히 C5→D5→E5→G5→A5→C6→D6→E6', comboOk && comboPitches.every((f, i) => Math.abs(f - PENTA[i]) < 0.001), comboPitches);
  let strictUp = true; for (let i = 1; i < comboPitches.length; i++) if (!(comboPitches[i] > comboPitches[i - 1])) strictUp = false;
  ok('콤보 인덱스↑ → 피치 단조 상승', strictUp && comboPitches[7] / comboPitches[0] > 2.5, +(comboPitches[7] / comboPitches[0]).toFixed(3));

  env.advance(0.2);
  const clampHi = snap(env, () => SJ.combo(99));
  ok('combo(99) → 상한 클램프 E6(1318.51 · idx 7)', clampHi.ret === true && SJ.stats().last.idx === 7 && Math.abs(SJ.stats().last.pitch - PENTA[7]) < 0.001, SJ.stats().last);
  env.advance(0.2);
  const clampLo = snap(env, () => SJ.combo(-5));
  ok('combo(-5) · combo(0) → 하한 클램프 C5(523.25 · idx 0)', clampLo.ret === true && SJ.stats().last.idx === 0 && Math.abs(SJ.stats().last.pitch - PENTA[0]) < 0.001);
  env.advance(0.2);
  ok('combo(0) → C5 클램프', SJ.combo(0) === true && Math.abs(SJ.stats().last.pitch - PENTA[0]) < 0.001);

  // 암묵 스텝 + 1.8초 리셋
  fresh(env);
  const implicit = [];
  for (let k = 0; k < 10; k++) { env.advance(0.1); SJ.combo(); implicit.push(SJ.stats().last.idx); }
  ok('combo() 암묵 호출 10회 → idx 0..7 후 7 고정(클램프)', JSON.stringify(implicit) === JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7, 7, 7]), implicit);
  env.advance(1.7);
  SJ.combo();
  ok('1.7초 간격(≤1.8s) → 리셋 안 됨 (idx 7 유지)', SJ.stats().last.idx === 7, SJ.stats().last.idx);
  env.advance(1.85);
  SJ.combo();
  ok('1.85초 쉬면 자동 0 리셋 → C5(idx 0)부터 다시 상승', SJ.stats().last.idx === 0 && Math.abs(SJ.stats().last.pitch - PENTA[0]) < 0.001, SJ.stats().last);
  env.advance(0.1); SJ.combo();
  ok('리셋 후 다음 콤보는 D5(idx 1)', SJ.stats().last.idx === 1);

  // 스로틀
  fresh(env); env.advance(1);
  const t1 = SJ.combo(3);
  const t2 = SJ.combo(3);
  const blkTh = SJ.stats().blocked.throttle;
  env.advance(0.03);
  const t3 = SJ.combo(3);
  ok('스로틀: 같은 시각 연속 combo 2번째 false · 0.03초 후 재허용', t1 === true && t2 === false && t3 === true && blkTh >= 1, [t1, t2, t3, blkTh]);

  // match(chain)
  fresh(env);
  const matchPitches = []; let matchOk = true;
  for (let i = 1; i <= 8; i++) {
    env.advance(0.1);
    const s = snap(env, () => SJ.match(i));
    if (s.ret !== true || s.err) matchOk = false;
    matchPitches.push(SJ.stats().last.pitch);
    if (!s.tones.some(t => Math.abs(t.freq - PENTA[i - 1]) < 0.01)) matchOk = false;
    // 노이즈/펀치 동반
    if (s.oscs.length < 3 || s.srcs.length < 1) matchOk = false;
  }
  ok('match(1..8) → 펜타토닉 상승 8음 · 펀치+아르페지오+스파클 동반', matchOk && matchPitches.every((f, i) => Math.abs(f - PENTA[i]) < 0.001), matchPitches);
  env.advance(0.2);
  ok('match(99) → E6 클램프', SJ.match(99) === true && Math.abs(SJ.stats().last.pitch - PENTA[7]) < 0.001);
  fresh(env); env.advance(1);
  SJ.match(); const m0 = SJ.stats().last.idx;
  env.advance(0.1); SJ.match(); const m1 = SJ.stats().last.idx;
  env.advance(1.85); SJ.match(); const m2 = SJ.stats().last.idx;
  ok('match() 암묵: 0 → 1 → (1.85초 쉼) 0 리셋', m0 === 0 && m1 === 1 && m2 === 0, [m0, m1, m2]);

  // coinStreak(n)
  fresh(env);
  const coinPitches = []; let coinOk = true;
  for (let i = 1; i <= 8; i++) {
    env.advance(0.1);
    const s = snap(env, () => SJ.coinStreak(i));
    if (s.ret !== true || s.err || s.oscs.length < 2 || s.srcs.length < 1) coinOk = false;
    coinPitches.push(SJ.stats().last.pitch);
  }
  ok('coinStreak(1..8) → 펜타토닉 상승 8음 2음 코인 차임 + 스파클', coinOk && coinPitches.every((f, i) => Math.abs(f - PENTA[i]) < 0.001), coinPitches);
  env.advance(0.2);
  ok('coinStreak(99) → E6 클램프', SJ.coinStreak(99) === true && Math.abs(SJ.stats().last.pitch - PENTA[7]) < 0.001);
  fresh(env); env.advance(1);
  SJ.coinStreak(); const c0 = SJ.stats().last.idx;
  env.advance(0.1); SJ.coinStreak(); const c1 = SJ.stats().last.idx;
  env.advance(1.85); SJ.coinStreak(); const c2 = SJ.stats().last.idx;
  ok('coinStreak() 암묵: 0 → 1 → (1.85초 쉼) 0 리셋', c0 === 0 && c1 === 1 && c2 === 0, [c0, c1, c2]);
}

/* ================================================================ [D] 전투 5종 */
section('=== [D] 전투 5종 — hit(±6% 랜덤 피치) · crit · bossHorn · bossKill · ultBoom ===');
{
  const env = loadEnv({ seed: 31 });
  env.GA.unlock();
  const SJ = env.SJ;
  fresh(env);

  // hit: ±6% 랜덤 피치 · 로우컷 노이즈 + 짧은 펀치 · 기계음 0
  const pitches = []; let hitOk = true, hitErr = null, noiseOk = true, punchOk = true;
  for (let i = 0; i < 60; i++) {
    env.advance(0.05);
    const s = snap(env, () => SJ.hit());
    if (s.ret !== true || s.err) { hitOk = false; hitErr = s.err; }
    const p = SJ.stats().lastHitPitch;
    pitches.push(p);
    if (!(p >= 0.94 - 1e-9 && p <= 1.06 + 1e-9)) hitOk = false;
    if (s.oscs.length < 2 || s.srcs.length < 2) hitOk = false;
    // 첫 펀치: 150p → 52p · 사인 · 0.085초
    const pu = s.tones[0];
    if (!pu || Math.abs(pu.freq - 150 * p) > 0.01 || !near(pu.to, 52 * p, 0.01) || pu.type !== 'sine' || !(pu.dur <= 0.115)) punchOk = false;
    // 로우컷 밴드패스 노이즈 900p→300p
    const n0 = s.noises[0];
    if (!n0 || n0.type !== 'bandpass' || Math.abs(n0.f0 - 900 * p) > 0.01 || !near(n0.f1, 300 * p, 0.01)) noiseOk = false;
  }
  const distinct = new Set(pitches.map(p => p.toFixed(4))).size;
  ok('hit 60회: ±6% 범위 내 랜덤 피치 · 전부 발음 · 예외 0', hitOk && hitErr == null && pitches.length === 60, { err: hitErr && String(hitErr) });
  ok('hit 미세 랜덤 피치로 기계음 0 (60회 중 서로 다른 피치 > 20종)', distinct > 20 && Math.min(...pitches) < 0.955 && Math.max(...pitches) > 1.045, { distinct, min: +Math.min(...pitches).toFixed(3), max: +Math.max(...pitches).toFixed(3) });
  ok('hit: 로우컷 노이즈(900p→300p 밴드패스) + 짧은 사인 펀치(150p→52p)', noiseOk && punchOk);
  const againHit = SJ.hit();
  ok('hit 스로틀: 직후 재호출 false(같은 시각) · 0.04초 후 true', againHit === false && (env.advance(0.04), SJ.hit() === true));

  // crit: 금속 스파크 오버톤
  fresh(env); env.advance(0.2);
  const cr = snap(env, () => SJ.crit());
  const crMax = Math.max(...cr.tones.map(t => t.freq));
  ok('crit: 금속 스파크 비조화 오버톤(≥4300Hz) · 고역 노이즈 · osc ≥ 6', cr.ret === true && cr.err == null && cr.oscs.length >= 6 && crMax >= 4300 && cr.noises.some(n => n.type === 'highpass' && n.f0 >= 5000), { osc: cr.oscs.length, max: crMax });
  ok('crit 스로틀: 직후 false · 0.06초 후 true', SJ.crit() === false && (env.advance(0.06), SJ.crit() === true));
  fresh(env); env.advance(0.2);
  const hc = snap(env, () => SJ.hit({ crit: true }));
  ok('hit({crit:true}) → 금속 오버톤 추가 레이어 + crit 메타', hc.ret === true && hc.oscs.length >= 7 && Math.max(...hc.tones.map(t => t.freq)) >= 4300 && SJ.stats().last.crit === true, { osc: hc.oscs.length, max: Math.max(...hc.tones.map(t => t.freq)) });

  // bossHorn
  fresh(env); env.events.length = 0; env.advance(1);
  const bh = snap(env, () => SJ.bossHorn());
  const subTone = bh.tones.find(t => t.freq <= 60 && t.to != null && t.to <= 33);
  const maxDur = Math.max(...bh.tones.map(t => t.dur));
  ok('bossHorn: 묵직한 서브 드롭(≤60Hz→≤33Hz) · 사각/톱니 브라스 · 0.9초 이상 지속', bh.ret === true && bh.err == null && !!subTone && bh.tones.some(t => t.type === 'sawtooth') && maxDur >= 0.85 && bh.noises.some(n => n.type === 'lowpass'), { osc: bh.oscs.length, maxDur: +maxDur.toFixed(2) });
  ok('bossHorn → cpl:boss {phase:appear} 전역 이벤트 송신', emitted(env, 'cpl:boss').some(e => e.detail.phase === 'appear'));
  ok('bossHorn 스로틀: 직후 false · 0.75초 후 true', SJ.bossHorn() === false && (env.advance(0.75), SJ.bossHorn() === true));

  // bossKill
  fresh(env); env.events.length = 0; env.advance(1);
  const bk = snap(env, () => SJ.bossKill());
  const starts = bk.tones.map(t => t.start).sort((a, b) => a - b);
  const stage0 = bk.tones.filter(t => t.start < 0.1 && [523.25, 659.25, 783.99].every(f => bk.tones.some(x => Math.abs(x.freq - f) < 0.01)));
  const hasStage2 = bk.tones.some(t => Math.abs(t.freq - 2093) < 0.01 && t.start >= 0.33);
  const boom = bk.tones.find(t => Math.abs(t.freq - 120) < 0.01 && t.to != null && Math.abs(t.to - 36) < 0.01 && t.start >= 0.33);
  ok('bossKill: 3단 축하 팡파르 — C장조 1단(+0s) · F장조 2단(+0.16s) · 고음 화음 3단(+0.34s)', bk.ret === true && bk.err == null && stage0.length >= 3 && hasStage2 && bk.oscs.length >= 13, { osc: bk.oscs.length, maxF: Math.max(...bk.tones.map(t => t.freq)) });
  ok('bossKill: 3단 화음 시작점 3클러스터(0 / 0.16 / 0.34s) + 서브 붐(120→36Hz)', starts.some(s => s < 0.02) && starts.some(s => Math.abs(s - 0.16) < 0.03) && !!boom && bk.noises.length >= 2);
  ok('bossKill → cpl:boss {phase:kill} 전역 이벤트 송신', emitted(env, 'cpl:boss').some(e => e.detail.phase === 'kill'));
  ok('bossKill 스로틀: 직후 false · 0.55초 후 true', SJ.bossKill() === false && (env.advance(0.55), SJ.bossKill() === true));

  // ultBoom
  fresh(env); env.events.length = 0; env.advance(1);
  const ub = snap(env, () => SJ.ultBoom());
  const charge = ub.tones.find(t => Math.abs(t.freq - 140) < 0.01 && t.to != null && Math.abs(t.to - 680) < 0.01 && t.start < 0.02);
  const impact = ub.tones.find(t => Math.abs(t.freq - 130) < 0.01 && t.to != null && Math.abs(t.to - 32) < 0.01 && t.start >= 0.27);
  const shimmer = ub.tones.filter(t => t.freq >= 1500 && t.start >= 0.33).length;
  ok('ultBoom: 충전 우웅↑(140→680Hz 상승 스윕) → 0.28초 뒤 착탄 서브 붐(130→32Hz)', ub.ret === true && ub.err == null && !!charge && !!impact && ub.oscs.length >= 7, { osc: ub.oscs.length });
  ok('ultBoom: 착탄 노이즈 3층 + 반짝임 화음 ≥3 + 지연 스케줄링', ub.noises.length >= 4 && shimmer >= 3 && ub.noises.some(n => n.start >= 0.27 && n.type === 'lowpass'));
  ok('ultBoom 스로틀: 직후 false · 0.32초 후 true', SJ.ultBoom() === false && (env.advance(0.32), SJ.ultBoom() === true));
}

/* ================================================================ [E] 생활·미니게임 11종 */
section('=== [E] 생활·미니게임 11종 — 전부 발음 · 개별 손맛 검증 ===');
{
  const env = loadEnv({ seed: 41 });
  env.GA.unlock();
  const SJ = env.SJ;
  fresh(env);

  // 11종 공통 스모크
  let smokeOk = true, smokeErr = null, smokeDetail = [];
  for (const n of ELEVEN) {
    env.advance(1);
    const arg = n === 'mergeOk' ? 2 : undefined;
    const before = SJ.stats().byName[n] || 0;
    const s = snap(env, () => SJ[n](arg));
    const after = SJ.stats().byName[n] || 0;
    if (s.ret !== true || s.err != null || s.created.length === 0 || after !== before + 1) { smokeOk = false; smokeErr = { n, ret: s.ret, err: s.err && String(s.err), created: s.created.length }; }
    smokeDetail.push(n + ':' + (s.oscs.length + '+' + s.srcs.length));
  }
  ok('11종 전부 true · 예외 0 · 노드 생성(osc+noise) · byName 카운트 +1', smokeOk, smokeErr || smokeDetail.join(' '));
  ok('11종 발음 후 stats.errors 0', SJ.stats().errors === 0, SJ.stats().errors);

  // eggCrack: 쩍! 2연속 크랙 노이즈
  fresh(env); env.advance(1);
  const ec = snap(env, () => SJ.eggCrack());
  ok('eggCrack: 짧은 크랙 노이즈 2연타(≤0.03s · 2번째 +0.032s) + 저음 톡', ec.ret === true && ec.srcs.length >= 2 && ec.noises[0].dur <= 0.05 && ec.noises[1] && Math.abs(ec.noises[1].start - 0.032) < 0.005 && ec.oscs.length >= 2, { noises: ec.noises.map(x => [x.type, x.start && +x.start.toFixed(3), +x.dur.toFixed(3)]) });
  ok('eggCrack 스로틀: 직후 false · 0.035초 후 true', SJ.eggCrack() === false && (env.advance(0.035), SJ.eggCrack() === true));

  // eggHatch: 펑! + 펜타토닉 상승 아르페지오
  fresh(env); env.advance(1);
  const eh = snap(env, () => SJ.eggHatch());
  const arpFreqs = [523.25, 659.25, 783.99, 1046.50];
  const arp = arpFreqs.map(f => eh.tones.find(t => Math.abs(t.freq - f) < 0.01));
  const arpOrdered = arp.every(Boolean) && arp[0].start < arp[1].start && arp[1].start < arp[2].start && arp[2].start < arp[3].start;
  ok('eggHatch: 펑!(220→70Hz 팝 + 밴드패스 버스트) + C5·E5·G5·C6 상승 아르페지오 + E6 반짝임', eh.ret === true && eh.tones.some(t => Math.abs(t.freq - 220) < 0.01 && Math.abs(t.to - 70) < 0.01) && arpOrdered && eh.tones.some(t => Math.abs(t.freq - 1318.51) < 0.01), { osc: eh.oscs.length, noise: eh.srcs.length });
  ok('eggHatch 스로틀: 직후 false · 0.26초 후 true', SJ.eggHatch() === false && (env.advance(0.26), SJ.eggHatch() === true));

  // mergeOk: 상위 등급 합성일수록 높은 신디 차임
  fresh(env); env.advance(1);
  const m1 = snap(env, () => SJ.mergeOk(1)); const p1 = SJ.stats().last.pitch; const o1 = m1.oscs.length;
  env.advance(1);
  const m5 = snap(env, () => SJ.mergeOk(5)); const p5 = SJ.stats().last.pitch; const o5 = m5.oscs.length;
  env.advance(1);
  const m99 = snap(env, () => SJ.mergeOk(99)); const p99 = SJ.stats().last.pitch;
  env.advance(1);
  const m0 = snap(env, () => SJ.mergeOk(0)); const p0 = SJ.stats().last.pitch;
  ok('mergeOk: 등급↑ → 차임 피치 상승(1→C5 · 5→A5 · 99→E6 클램프) · 0/누락→C5', m1.ret && m5.ret && m99.ret && m0.ret && Math.abs(p1 - PENTA[0]) < 0.001 && Math.abs(p5 - PENTA[4]) < 0.001 && Math.abs(p99 - PENTA[7]) < 0.001 && Math.abs(p0 - PENTA[0]) < 0.001, { p1, p5, p99, p0 });
  ok('mergeOk: 상위 등급은 화음 음 추가(등급 5 > 등급 1 osc) · 펀치 + 스파클 노이즈', m5.oscs.length > m1.oscs.length && m1.srcs.length >= 1 && m5.srcs.length >= 1, { o1, o5 });
  ok('mergeOk 스로틀: 직후 false · 0.05초 후 true', SJ.mergeOk(2) === false && (env.advance(0.05), SJ.mergeOk(2) === true));

  // cafeServe: 성공 벨
  fresh(env); env.advance(1);
  const cs = snap(env, () => SJ.cafeServe());
  ok('cafeServe: 성공 벨 화음(1318.51·1760·2637Hz · 0.5초 지속) + 팝 + 스파클', cs.ret === true && cs.oscs.length >= 4 && cs.tones.some(t => Math.abs(t.freq - 1760) < 0.01 && t.dur >= 0.4) && cs.tones.some(t => Math.abs(t.freq - 1318.51) < 0.01 && t.dur >= 0.48) && cs.srcs.length >= 1, { osc: cs.oscs.length });
  ok('cafeServe 스로틀: 직후 false · 0.11초 후 true', SJ.cafeServe() === false && (env.advance(0.11), SJ.cafeServe() === true));

  // cafeFail: 실패 삐익
  fresh(env); env.advance(1);
  const cf = snap(env, () => SJ.cafeFail());
  const sq = cf.tones.filter(t => t.type === 'triangle');
  ok('cafeFail(v172: 사각 버즈 폐지): 따뜻한 하강 트라이앵글 2단(220→180Hz · +0.105s 180→120Hz · 저역 컷) · square 0', cf.ret === true && cf.tones.filter(t => t.type === 'square').length === 0 && sq.length === 2 && sq[0].to < sq[0].freq && sq[1].to < sq[1].freq && Math.abs(sq[1].start - 0.105) < 0.005 && cf.filters.some(f => f.type === 'lowpass'));
  ok('cafeFail 스로틀: 직후 false · 0.11초 후 true', SJ.cafeFail() === false && (env.advance(0.11), SJ.cafeFail() === true));

  // cafeBell: VIP 딩동
  fresh(env); env.advance(1);
  const cb = snap(env, () => SJ.cafeBell());
  const ding = cb.tones.find(t => Math.abs(t.freq - 1318.51) < 0.01);
  const dong = cb.tones.find(t => Math.abs(t.freq - 1046.50) < 0.01 && t.start >= 0.27);
  ok('cafeBell: VIP 딩동 벨 — E6(0s) → C6(+0.28s) · 긴 여운(0.55/0.8s) + 배음', cb.ret === true && !!ding && !!dong && ding.dur >= 0.54 && dong.dur >= 0.78 && cb.tones.length >= 4, { osc: cb.oscs.length });
  ok('cafeBell 스로틀: 직후 false · 0.36초 후 true', SJ.cafeBell() === false && (env.advance(0.36), SJ.cafeBell() === true));

  // fishChomp: 크런치 포식
  fresh(env); env.advance(1);
  const fc = snap(env, () => SJ.fishChomp());
  ok('fishChomp: 크런치 밴드패스(1800→350Hz) + 고역 스냅 + 저음 펀치(180→60Hz) + 2차 크런치', fc.ret === true && fc.tones.some(t => Math.abs(t.freq - 180) < 0.01 && Math.abs(t.to - 60) < 0.01) && fc.noises.some(n => n.type === 'bandpass' && Math.abs(n.f0 - 1800) < 0.01 && Math.abs(n.f1 - 350) < 0.01) && fc.srcs.length >= 3, { noise: fc.srcs.length });
  ok('fishChomp 스로틀: 직후 false · 0.04초 후 true', SJ.fishChomp() === false && (env.advance(0.04), SJ.fishChomp() === true));

  // fishSplash: 물보라
  fresh(env); env.advance(1);
  const fs2 = snap(env, () => SJ.fishSplash());
  const splashNoise = fs2.noises.find(n => n.type === 'bandpass' && Math.abs(n.f0 - 1400) < 0.01 && Math.abs(n.f1 - 380) < 0.01);
  const bubbles = fs2.tones.filter(t => t.to != null && t.to > t.freq);
  ok('fishSplash: 물보라 밴드패스 스윕(1400→380Hz · 0.32s) + 거품 상승 처프 3종', fs2.ret === true && !!splashNoise && splashNoise.dur >= 0.3 && bubbles.length === 3, { bubbles: bubbles.length });
  ok('fishSplash 스로틀: 직후 false · 0.11초 후 true', SJ.fishSplash() === false && (env.advance(0.11), SJ.fishSplash() === true));

  // uiClick: 부드러운 웜 목금 팝
  fresh(env); env.advance(1);
  const uc = snap(env, () => SJ.uiClick());
  ok('uiClick: 짧은 웜 목금 팝(520→380Hz 트라이앵글 · 소리 길이 ≤0.06s) + 저음 톡 + 소프트 노이즈', uc.ret === true && uc.tones.some(t => Math.abs(t.freq - 520) < 0.01 && Math.abs(t.to - 380) < 0.01 && (t.dur - 0.03) <= 0.061) && uc.tones.some(t => Math.abs(t.freq - 240) < 0.01) && uc.filters.some(f => f.type === 'lowpass'), { osc: uc.oscs.length });
  ok('uiClick 스로틀: 직후 false · 0.035초 후 true', SJ.uiClick() === false && (env.advance(0.035), SJ.uiClick() === true));

  // uiTab: 탭 스위치
  fresh(env); env.advance(1);
  const ut = snap(env, () => SJ.uiTab());
  const tA = ut.tones.find(t => Math.abs(t.freq - 620) < 0.01);
  const tB = ut.tones.find(t => Math.abs(t.freq - 780) < 0.01);
  ok('uiTab: 2연속 상승 틱(620→660Hz 0s · 780→880Hz +0.04s) + 고역 틱', ut.ret === true && !!tA && !!tB && tB.start > tA.start && ut.srcs.length >= 1);
  ok('uiTab 스로틀: 직후 false · 0.045초 후 true', SJ.uiTab() === false && (env.advance(0.045), SJ.uiTab() === true));

  // upgrade: 철컥 + 띠링!
  fresh(env); env.advance(1);
  const up = snap(env, () => SJ.upgrade());
  const clunkLow = up.tones.find(t => Math.abs(t.freq - 120) < 0.01 && Math.abs(t.to - 50) < 0.01 && t.start < 0.02);
  const clunkSq = up.tones.find(t => Math.abs(t.freq - 150) < 0.01 && t.type === 'triangle');
  const ringNotes = [1318.51, 1567.98, 2093.00].map(f => up.tones.find(t => Math.abs(t.freq - f) < 0.01 && t.start >= 0.09));
  const ringOrdered = ringNotes.every(Boolean) && ringNotes[0].start < ringNotes[1].start && ringNotes[1].start < ringNotes[2].start;
  ok('upgrade(v172: 사각파 폐지): 철컥(150→70Hz 트라이앵글 컷 + 120→50Hz 서브 펀치 + 밴드패스 노이즈) → 띠링!(E6·G6·C7 크리스탈 상승 차임 0.1s~ + 윤슬) · square 0', up.ret === true && !!clunkLow && !!clunkSq && up.tones.filter(t => t.type === 'square').length === 0 && ringOrdered && up.tones.some(t => Math.abs(t.freq - 2637.02) < 0.01) && up.srcs.length >= 2, { osc: up.oscs.length });
  ok('upgrade 스로틀: 직후 false · 0.21초 후 true', SJ.upgrade() === false && (env.advance(0.21), SJ.upgrade() === true));

  // 11종 전부 스로틀 표 확인
  fresh(env);
  let thrOk = true; const thrBad = [];
  for (const n of ELEVEN) {
    env.advance(2);
    const a1 = SJ[n](n === 'mergeOk' ? 1 : undefined);
    const a2 = SJ[n](n === 'mergeOk' ? 1 : undefined);
    if (!(a1 === true && a2 === false)) { thrOk = false; thrBad.push(n); }
  }
  ok('11종 전부 스로틀: 같은 시각 연속 2번째 false', thrOk, thrBad);
}

/* ================================================================ [F] 뮤트 · 볼륨 */
section('=== [F] 뮤트 · 효과음 볼륨 0 차단 · 볼륨 비례 스케일 ===');
{
  const env = loadEnv({ seed: 51 });
  env.GA.unlock();
  const { SJ, GA } = env;
  fresh(env);

  GA.setMuted(true);
  let mutedAllFalse = true, mutedNodes = 0, mutedErr = null;
  try {
    for (const n of SFX_NAMES) {
      env.advance(0.5);
      const s = snap(env, () => SJ[n](n === 'mergeOk' ? 2 : undefined));
      if (s.ret !== false) mutedAllFalse = false;
      mutedNodes += s.created.length;
      if (s.err) mutedErr = s.err;
    }
  } catch (e) { mutedErr = e; }
  const stM = SJ.stats();
  ok('GA.setMuted(true): 19종 전부 false · 생성 노드 0 · 예외 0 · blocked.mute ≥19', mutedAllFalse && mutedNodes === 0 && mutedErr === null && stM.blocked.mute >= 19 && stM.errors === 0, { nodes: mutedNodes, mute: stM.blocked.mute });
  GA.setMuted(false);
  fresh(env);
  ok('뮤트 해제 후 hit() 즉시 발음', snap(env, () => SJ.hit()).ret === true);

  GA.setVolumes({ sfx: 0 });
  let zeroAllFalse = true, zeroNodes = 0;
  try {
    for (const n of SFX_NAMES) {
      env.advance(0.5);
      const s = snap(env, () => SJ[n](n === 'mergeOk' ? 2 : undefined));
      if (s.ret !== false) zeroAllFalse = false;
      zeroNodes += s.created.length;
    }
  } catch (e) { zeroAllFalse = false; }
  ok('효과음 볼륨 0: 19종 전부 false · 생성 노드 0 · blocked.volume ≥19', zeroAllFalse && zeroNodes === 0 && SJ.stats().blocked.volume >= 19, { nodes: zeroNodes, vol: SJ.stats().blocked.volume });

  // 볼륨 비례 스케일
  GA.setVolumes({ sfx: 0.9 }); fresh(env); env.advance(1);
  const p90 = snap(env, () => SJ.uiClick()).peakGain;
  GA.setVolumes({ sfx: 0.45 }); fresh(env); env.advance(1);
  const p45 = snap(env, () => SJ.uiClick()).peakGain;
  GA.setVolumes({ sfx: 0.18 }); fresh(env); env.advance(1);
  const p18 = snap(env, () => SJ.uiClick()).peakGain;
  ok('볼륨 비례 스케일: 0.9 → 0.45 → 0.18 peakGain 비율 0.5 · 0.2', p90 > 0 && near(p45 / p90, 0.5, 0.01) && near(p18 / p90, 0.2, 0.01), { p90: +p90.toFixed(4), p45: +p45.toFixed(4), p18: +p18.toFixed(4) });

  // 최소 가짜 GA (isMuted 만) — status/getVolumes 없이도 뮤트 존중
  const env2 = loadEnv({
    loadAudio: false, seed: 52,
    beforeModule(sb) { sb.GameAudio = { _m: true, isMuted() { return this._m; } }; }
  });
  const ac2 = new env2.win.AudioContext(); ac2.state = 'running';
  env2.win.__v79Comp = { _kind: 'comp', context: ac2, connect() {} };
  env2.advance(1);
  const gm1 = env2.SJ.hit();
  env2.win.GameAudio._m = false; env2.advance(0.1);
  const gm2 = env2.SJ.hit();
  ok('최소 GameAudio(isMuted 만): 뮤트 true → false 발음 차단 · 해제 → 발음(기본 볼륨 0.95)', gm1 === false && gm2 === true && near(env2.SJ.stats().sfxVol, 0.95), [gm1, gm2]);
}

/* ================================================================ [G] attach() 래핑 · 이벤트 브릿지 */
section('=== [G] attach() 안전 래핑(기존 유지 · 재귀 0 · 멱등) · 전역 이벤트 브릿지 ===');
{
  // G1: 실제 GameAudio Proxy — playSfx/sfx 설치 · 디스패치 · 별칭
  const env = loadEnv({ seed: 61 });
  env.GA.unlock();
  const { SJ, GA } = env;
  fresh(env);
  const ownPlay = Object.prototype.hasOwnProperty.call(GA, 'playSfx');
  const ownSfx = Object.prototype.hasOwnProperty.call(GA, 'sfx');
  ok('attach(): GameAudio Proxy 에 playSfx · sfx own 속성 설치 + 래핑 마커', ownPlay && ownSfx && typeof GA.playSfx === 'function' && GA.playSfx.__v152SfxJuice === true && GA.sfx.__v152SfxJuice === true, { ownPlay, ownSfx });
  const beforeHit = SJ.stats().byName.hit || 0;
  const g1 = snap(env, () => GA.playSfx('hit'));
  ok('GA.playSfx("hit") → true · hit 발음 · osc/noise 생성 · 카운트 +1', g1.ret === true && g1.err == null && g1.oscs.length >= 2 && (SJ.stats().byName.hit || 0) === beforeHit + 1 && SJ.stats().last.name === 'hit');
  env.advance(0.2);
  ok('GA.sfx("coin") → coinStreak 별칭 발음(C5)', GA.sfx('coin') === true && SJ.stats().last.name === 'coinStreak' && Math.abs(SJ.stats().last.pitch - PENTA[0]) < 0.001);
  env.advance(0.2);
  ok('GA.playSfx("combo", 5) → 펜타토닉 A5(PENTA[4]) 발음', GA.playSfx('combo', 5) === true && Math.abs(SJ.stats().last.pitch - PENTA[4]) < 0.001);
  env.advance(0.2);
  ok('GA.playSfx("click") → uiClick 별칭', GA.playSfx('click') === true && SJ.stats().last.name === 'uiClick');
  env.advance(0.2);
  const unk = GA.playSfx('zzz_아무없는이름');
  ok('알 수 없는 이름 → 예외 0 · false/무해 폴백', unk === false && SJ.stats().errors === 0);

  // G2: attach() 멱등 — 중복 래핑 0 · 한 번 호출에 한 번만 발음
  const fnRef = GA.playSfx;
  SJ.attach(); SJ.attach(); SJ.attach();
  ok('attach() 3회 추가 호출 → playSfx 참조 동일 (중복 래핑 0)', GA.playSfx === fnRef);
  env.advance(0.3);
  const b4 = SJ.stats().byName.hit || 0;
  GA.playSfx('hit');
  ok('멱등 attach 후 GA.playSfx("hit") 1회 → 발음 정확히 1회', (SJ.stats().byName.hit || 0) === b4 + 1);

  // G3: 기존 원본 함수 유지 + 자기 재귀 0
  const calls = [];
  const env2 = loadEnv({
    loadAudio: false, seed: 62,
    beforeModule(sb) {
      const fakeGA = {
        _m: false,
        isMuted() { return this._m; },
        getVolumes() { return { bgm: 0.6, sfx: 0.9, voice: 0.9 }; },
        playSfx(name, a, b) { calls.push([name, a, b]); if (name === 'hit' && calls.length === 1) fakeGA.playSfx('hit', a, b); return 'ORIG:' + name; }
      };
      sb.GameAudio = fakeGA;
    }
  });
  const ac2 = new env2.win.AudioContext(); ac2.state = 'running';
  env2.win.__v79Comp = { _kind: 'comp', context: ac2, connect() {} };
  const GA2 = env2.win.GameAudio, SJ2 = env2.SJ;
  const ownOrig = Object.prototype.hasOwnProperty.call(GA2, 'playSfx') && GA2.playSfx.__v152SfxJuice === true;
  env2.advance(1);
  let recErr = null, r1;
  try { r1 = GA2.playSfx('hit', 2, 3); } catch (e) { recErr = String(e); }
  ok('기존 playSfx 원본 유지: 반환값 ORIG:hit 그대로 · 원본은 정확히 1회 호출(자기 재귀 0)', ownOrig && recErr === null && r1 === 'ORIG:hit' && calls.length === 1 && calls[0][0] === 'hit', { ret: r1, calls: calls.length, err: recErr });
  ok('원본 래핑 + 주스 레이어 동시 보강: hit 발음 1회 · 예외 0', (SJ2.stats().byName.hit || 0) === 1 && SJ2.stats().errors === 0);
  env2.advance(0.2);
  const cBefore = calls.length;
  const r2 = GA2.playSfx('crit');
  ok('두 번째 호출: 원본 1회 추가 호출 · crit 주스 발음 · 반환값 보존', r2 === 'ORIG:crit' && calls.length === cBefore + 1 && (SJ2.stats().byName.crit || 0) === 1);
  SJ2.attach(); SJ2.attach();
  ok('추가 attach() 후에도 원본 1회만(중복 래핑 0)', GA2.playSfx.__v152SfxJuice === true && (env2.advance(0.2), GA2.playSfx('uiClick') === 'ORIG:uiClick' && calls.length === cBefore + 2));

  // G4: 전역 이벤트 브릿지 — 수신(v152:sfx · cpl:combo · cpl:boss) + 송신 · 루프 0
  const env3 = loadEnv({ seed: 63 });
  env3.GA.unlock();
  const SJ3 = env3.SJ;
  fresh(env3);
  env3.events.length = 0;
  const h0 = SJ3.stats().byName.hit || 0;
  env3.dispatch('v152:sfx', { name: 'hit' });
  ok('수신 v152:sfx {name:"hit"} → 발음 1회 · 자체 송신 이벤트(루프) 무시해 중복 0', (SJ3.stats().byName.hit || 0) === h0 + 1 && emitted(env3, 'v152:sfx').length === 1 && emitted(env3, 'v152:sfx')[0].detail.name === 'hit');
  env3.advance(0.2);
  const u0 = SJ3.stats().byName.uiClick || 0;
  env3.dispatch('v152:sfx', 'uiClick');
  ok('수신 v152:sfx 문자열 "uiClick" → uiClick 발음', (SJ3.stats().byName.uiClick || 0) === u0 + 1 && SJ3.stats().last.name === 'uiClick');
  env3.advance(0.2);
  env3.dispatch('v152:sfx', { name: 'combo', n: 5 });
  ok('수신 v152:sfx {name:"combo", n:5} → A5(PENTA[4]) 피치 콤보 발음', SJ3.stats().last.name === 'combo' && Math.abs(SJ3.stats().last.pitch - PENTA[4]) < 0.001);
  env3.advance(0.2);
  env3.dispatch('v152:sfx', { type: 'cafeBell' });
  ok('수신 v152:sfx {type:"cafeBell"} → cafeBell 발음', SJ3.stats().last.name === 'cafeBell');
  env3.advance(0.2);
  env3.events.length = 0;
  const cp0 = SJ3.stats().byName.combo || 0;
  env3.dispatch('cpl:combo', { n: 3 });
  ok('수신 cpl:combo {n:3} → E5 피치 콤보 발음 1회 · 송신 cpl:combo 동반(루프 0)', (SJ3.stats().byName.combo || 0) === cp0 + 1 && Math.abs(SJ3.stats().last.pitch - PENTA[2]) < 0.001 && emitted(env3, 'cpl:combo').some(e => e.detail.n === 3 && e.detail.source === 'combo'));
  env3.advance(0.2);
  env3.events.length = 0;
  env3.dispatch('cpl:boss', { phase: 'appear' });
  ok('수신 cpl:boss {phase:"appear"} → bossHorn 발음 · 송신 cpl:boss{phase:"appear"}', SJ3.stats().last.name === 'bossHorn' && emitted(env3, 'cpl:boss').some(e => e.detail.phase === 'appear'));
  env3.advance(1);
  const bk0 = SJ3.stats().byName.bossKill || 0;
  env3.dispatch('cpl:boss', 'kill');
  ok('수신 cpl:boss 문자열 "kill" → bossKill 발음 · 송신 cpl:boss{phase:"kill"}', (SJ3.stats().byName.bossKill || 0) === bk0 + 1 && emitted(env3, 'cpl:boss').some(e => e.detail.phase === 'kill'));
  env3.advance(0.6);
  const bk1 = SJ3.stats().byName.bossKill || 0;
  env3.dispatch('cpl:boss', { type: 'defeat' });
  ok('수신 cpl:boss {type:"defeat"} → bossKill', (SJ3.stats().byName.bossKill || 0) === bk1 + 1);

  // G5: V96.sfx 기존 게임 디스패처 래핑 — 원본 유지 + pop/coin/flip/select/boom 레이어
  const v96calls = []; let v96recursed = false;
  const env4 = loadEnv({
    seed: 64,
    beforeModule(sb) {
      sb.CPL = sb.CPL || {};
      sb.CPL.V96 = {
        sfx: function (name, a, b) {
          v96calls.push([name, a, b]);
          if (name === 'pop' && !v96recursed) { v96recursed = true; sb.CPL.V96.sfx('pop', a, b); }
          return 'V96:' + name;
        }
      };
    }
  });
  env4.GA.unlock();
  const SJ4 = env4.SJ;
  const v96 = env4.win.CPL.V96;
  fresh(env4);
  ok('CPL.V96.sfx 래핑 마커 · 원본 보존', typeof v96.sfx === 'function' && v96.sfx.__v152SfxJuice === true);
  const pc0 = SJ4.stats().byName.combo || 0;
  const vr = v96.sfx('pop', 4, 1);
  ok('V96.sfx("pop",4): 반환값 V96:pop 유지 · 원본 1회(자기 재귀 0) · 콤보 레이어 G5 발음', vr === 'V96:pop' && v96calls.length === 1 && (SJ4.stats().byName.combo || 0) === pc0 + 1 && Math.abs(SJ4.stats().last.pitch - PENTA[3]) < 0.001, { ret: vr, calls: v96calls.length });
  env4.advance(0.2);
  const vcoin = v96.sfx('coin');
  ok('V96.sfx("coin"): 원본 유지 · coinStreak 레이어 발음', vcoin === 'V96:coin' && v96calls.length === 2 && SJ4.stats().last.name === 'coinStreak');
  env4.advance(0.2);
  const vunk = v96.sfx('알수없음');
  ok('V96.sfx(미등재): 원본 유지 · 레이어 예외 0', vunk === 'V96:알수없음' && v96calls.length === 3 && SJ4.stats().errors === 0);
  SJ4.attach(); SJ4.attach();
  env4.advance(0.2);
  v96.sfx('select');
  ok('추가 attach()에도 V96.sfx 중복 래핑 0 (원본 호출 1회)', v96calls.length === 4 && SJ4.stats().last.name === 'uiTab');
}

/* ================================================================ [H] 장애 내성 · 스트레스 · 기타 */
section('=== [H] 노드 throw 내성 · 300회 스트레스 예외 0 · stats 복사본 · reset · bare 샌드박스 ===');
{
  // H1: 노드 생성이 throw 해도 예외 0
  const env = loadEnv({ seed: 71 });
  env.GA.unlock();
  const ac = env.log.instances[0];
  const origOsc = ac.createOscillator;
  ac.createOscillator = function () { throw new Error('osc 실패'); };
  const SJ = env.SJ;
  fresh(env);
  const errBefore = SJ.stats().errors;
  let threw = null, anyTrue = false;
  try {
    for (const n of SFX_NAMES) { env.advance(0.5); const r = SJ[n](n === 'mergeOk' ? 2 : undefined); if (r !== false) anyTrue = true; }
  } catch (e) { threw = String(e); }
  ok('createOscillator throw: 19종 전부 false · 바깥 예외 0 · 내부 errors 누적', threw === null && anyTrue === false && SJ.stats().errors >= errBefore + 19, { threw, errors: SJ.stats().errors - errBefore });
  ac.createOscillator = origOsc;
  fresh(env); env.advance(1);
  ok('노드 복구 후 정상 발음 재개', snap(env, () => SJ.hit()).ret === true);

  // H2: 300회 랜덤 스트레스
  const env2 = loadEnv({ seed: 72 });
  env2.GA.unlock();
  const SJ2 = env2.SJ;
  const rnd = mulberry32(999);
  let stressErr = null;
  try {
    for (let i = 0; i < 300; i++) {
      env2.advance(rnd() * 0.08 + 0.001);
      const name = SFX_NAMES[(rnd() * SFX_NAMES.length) | 0];
      if (name === 'combo') SJ2.combo((rnd() * 12) | 0 + 1);
      else if (name === 'match' || name === 'coinStreak') SJ2[name]((rnd() * 12) | 0 + 1);
      else if (name === 'mergeOk') SJ2.mergeOk(1 + ((rnd() * 8) | 0));
      else SJ2[name]();
    }
  } catch (e) { stressErr = String(e && e.stack || e).slice(0, 300); }
  const st = SJ2.stats();
  ok('300회 랜덤 호출: 예외 0 · errors 0 · plays > 0 · 스로틀 차단 > 0', stressErr === null && st.errors === 0 && st.plays > 0 && st.blocked.throttle > 0, { err: stressErr, plays: st.plays, thr: st.blocked.throttle, errors: st.errors });
  ok('스트레스 후에도 같은 컨텍스트 · byName 키는 19종 안', SJ2.getContext() === env2.log.instances[0] && Object.keys(st.byName).every(k => SFX_NAMES.indexOf(k) >= 0) && Object.keys(st.byName).length >= 10, Object.keys(st.byName).length);
  ok('스트레스 중 모든 생성 노드가 GameAudio 컨텍스트 소속', env2.log.created.every(n => n.context === env2.log.instances[0]));

  // H3: stats() 복사본 무결성
  const snapA = SJ2.stats();
  snapA.plays = -1; snapA.blocked.mute = -1; snapA.byName.hit = -1; snapA.lastFreqs.push(99999);
  const snapB = SJ2.stats();
  ok('stats() 반환은 복사본 — 외부 변조가 내부 상태에 영향 0', snapB.plays !== -1 && snapB.blocked.mute !== -1 && (snapB.byName.hit == null || snapB.byName.hit !== -1) && snapB.lastFreqs.indexOf(99999) < 0);

  // H4: reset() — 콤보/스로틀 초기화
  const env4 = loadEnv({ seed: 73 });
  env4.GA.unlock();
  const SJ4 = env4.SJ;
  fresh(env4);
  SJ4.combo(3);
  const beforeReset = SJ4.stats().last.pitch;
  SJ4.reset();
  env4.advance(0.1);
  SJ4.combo(1);
  ok('reset(): 콤보 피치 E5 → C5 초기화', Math.abs(beforeReset - PENTA[2]) < 0.001 && Math.abs(SJ4.stats().last.pitch - PENTA[0]) < 0.001);
  env4.advance(1);
  const rA = SJ4.hit(), rB = SJ4.hit();
  SJ4.reset();
  const rC = SJ4.hit();
  ok('reset(): 스로틀 타임스탬프 초기화(같은 시각에도 재발음)', rA === true && rB === false && rC === true);

  // H5: window/document 조차 없는 bare vm 샌드박스 — 로드/호출 예외 0
  const bareCtx = vm.createContext({ console });
  let bareErr = null, bareSJ = null;
  try { vm.runInContext(MOD_SRC, bareCtx, { filename: 'bare-sfx-juice.js' }); bareSJ = bareCtx.SfxJuice; } catch (e) { bareErr = String(e); }
  let bareCallErr = null, bareAllFalse = true;
  try { for (const n of SFX_NAMES) { if (bareSJ[n](n === 'mergeOk' ? 2 : undefined) !== false) bareAllFalse = false; } bareSJ.attach(); bareSJ.stats(); } catch (e) { bareCallErr = String(e); }
  ok('bare 샌드박스(window/document/AudioContext 전무): 로드 예외 0 · 19종 false · attach/stats 예외 0', bareErr === null && !!bareSJ && bareAllFalse && bareCallErr === null && bareSJ.stats().errors === 0, { err: bareErr, callErr: bareCallErr });
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v152 SFX JUICE ENGINE TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
