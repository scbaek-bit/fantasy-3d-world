/* v146 병렬 4 — 음악(BGM) 무음 버그 근본 수정 회귀 테스트 (#65250)  (브라우저 0 · Node vm 전용)
   실행: node tests/v146-bgm-fix.test.js

   검증:
   ① 첫 터치 깨우기(_wake)만으로 BGM 스케줄러가 시작된다 — startTitle 이 호출되지 않는 재방문 세션
      (sessionStorage 오프닝 스킵) · 저사양 오프닝 · 타이틀 드래그/오프닝 건너뛰기 등 어떤 첫 터치든
      bgmStarted=true → bgmSwitch(plaza) → barsPlayed ≥ 1 · 실제 오실레이터 스케줄 · 버스 게인 > 0.
      (6개 터치 이벤트 pointerdown·touchstart·touchend·mousedown·click·keydown 전부 단독으로 성립)
   ② safeResume() 1.5초 stale 해제 + 유저 제스처(force) 재시도 — 모바일 WebView/삼성 인터넷에서
      resume() Promise 가 resolve/reject 없이 묶여도 영구 고착하지 않는다.
      · v141 중복 방지 유지: 한 번의 탭 6이벤트 → 제스처 pending 1건으로 합침(중복 호출 0)
      · 비-제스처 pending(startTitle 를 제스처 전에 호출) → 첫 제스처(_wake/unlock)에서 즉시 재시도
      · 제스처 pending 도 1.5초 초과 시 stale 해제 → bgmTick 0.8초 자동 복구가 재시도
   ③ 무드/음소거/볼륨 경로 전수 — stopAllBgm('silent') 뒤 setMood 복구 · 미니게임 무드 ·
      muted 로드 → 해제 시 재개 · vol.bgm 0→복구 · 모든 MOOD_ALIAS 대상 곡 존재 ·
      stopAllBgm 호출 뒤 setMood 동반(코드 전수) · 라이브 기본값(muted=false · bgm 0.6).
   ④ SAVE_KEY / SAVE_VERSION 무접촉 · 문법 오류 0. */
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

/* ================================================================ 가짜 AudioContext + 하네스 */
function makeFakeAC(opts) {
  opts = opts || {};
  const log = { gainOps: [], connects: [], comps: [], sources: 0, nodes: 0, oscStarted: 0 };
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
  /* control: opts.resumeNeverResolves → resolve/reject 없이 묶이는 Promise (삼성 인터넷/WebView 재현)
              opts.resumeStaySuspended → Promise 는 resolve 되지만 state 는 suspended 로 남음 */
  AC.prototype.resume = function () {
    this.resumeCalls++;
    if (opts.resumeNeverResolves) return new Promise(function () { });
    if (opts.resumeStaySuspended) return Promise.resolve();
    this.state = 'running'; return Promise.resolve();
  };
  AC.prototype.suspend = function () { this.suspendCalls++; this.state = 'suspended'; return Promise.resolve(); };
  AC.prototype.createGain = function () { return node('gain', { gain: param(0, log.gainOps) }); };
  AC.prototype.createOscillator = function () { log.sources++; const self = this; return node('osc', { type: 'sine', frequency: param(440), detune: param(0), start() { log.oscStarted++; }, stop() { } }); };
  AC.prototype.createBiquadFilter = function () { return node('filter', { type: 'lowpass', frequency: param(1000), Q: param(1), gain: param(0) }); };
  AC.prototype.createBufferSource = function () { log.sources++; return node('bufsrc', { buffer: null, loop: false, playbackRate: param(1), start() { }, stop() { } }); };
  AC.prototype.createConvolver = function () { return node('conv', { buffer: null }); };
  AC.prototype.createDynamicsCompressor = function () { const c = node('comp', { threshold: param(-24), knee: param(30), ratio: param(12), attack: param(0.003), release: param(0.25), reduction: 0 }); log.comps.push(c); return c; };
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
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36', platform: 'Linux', maxTouchPoints: 5 },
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
    err, sandbox, ctx, GA: sandbox.GameAudio, doc, intervals, listeners, log, AC, pref,
    fire(where, t) { (listeners[where][t] || []).forEach(fn => fn({ type: t })); },
    tick50() { intervals.filter(iv => iv.ms === 50).forEach(iv => { try { iv.fn(); } catch (e) { } }); },
    setWall(v) { wall = v; }, getWall() { return wall; }, advWall(ms) { wall += ms; },
    listenerCount() { let n = 0; Object.keys(listeners.window).forEach(k => n += listeners.window[k].length); Object.keys(listeners.document).forEach(k => n += listeners.document[k].length); return n; }
  };
}

(async function main() {

  /* ================================================================ 0) 문법 · 불변 키 · 소스 불변식 */
  section('[0] 문법 · SAVE_KEY/SAVE_VERSION 무접촉 · 소스 불변식');
  {
    let syn = true, err = '';
    for (const f of ['js/audio.js', 'js/petland-data.js', 'js/petland-v96-core.js']) {
      try { new vm.Script(srcOf(f), { filename: f }); } catch (e) { syn = false; err += f + ': ' + (e && e.message) + ' '; }
    }
    ok('3파일 문법 오류 0', syn, err);
    const core = srcOf('js/petland-v96-core.js');
    ok("SAVE_KEY 불변 = 'cube-pet-land-v37-save'", /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(core));
    ok('SAVE_VERSION 불변 = 37', /D\.SAVE_VERSION\s*=\s*37\s*;/.test(core));
    const audio = srcOf('js/audio.js');
    ok('safeResume 1.5초 stale TTL 상수 존재', /RESUME_PENDING_TTL_MS\s*=\s*1500/.test(audio));
    ok('safeResume(force) 시그니처 + 제스처 supersede 로직', /function safeResume\(force\)/.test(audio) && /supersede\s*=\s*!!force\s*&&\s*!_resumePending\.gesture/.test(audio) && /stale\s*=\s*\(now - \(_resumePending\.at \|\| 0\)\) > RESUME_PENDING_TTL_MS/.test(audio));
    ok('_wake 가 bgmStarted=true + bgmTick 호출(첫 터치 어디서든 BGM 시작)', /const _wake = \(\) => \{[\s\S]{0,700}safeResume\(true\)[\s\S]{0,500}if \(!bgmStarted\) bgmStarted = true;[\s\S]{0,120}bgmTick\(\)/.test(audio));
    ok('_wake 가 유저 제스처 force 로 safeResume(true) 호출', /const _wake = \(\) => \{[\s\S]{0,200}safeResume\(true\)/.test(audio));
    ok('unlock() 도 유저 제스처 force 로 safeResume(true) 호출', /function unlock\(\)\{[\s\S]{0,220}safeResume\(true\)/.test(audio));
    ok('6개 첫 터치 이벤트(pointerdown·touchstart·touchend·mousedown·click·keydown) 캡처 등록 유지', /\['pointerdown','touchstart','touchend','mousedown','click','keydown'\]\.forEach\(ev => window\.addEventListener\(ev, _wake, \{ passive: true, capture: true \}\)\)/.test(audio));
  }

  /* ================================================================ 1) _wake — 첫 터치만으로 BGM 시작 (startTitle 미호출 재방문 세션) */
  section('[1] _wake — startTitle 없이 첫 터치 하나로 BGM 스케줄(barsPlayed > 0)');
  {
    // 1-a) 재방문 세션: 오프닝 스킵(sessionStorage seen) → startTitle 호출 0 → 타이틀 빈 곳 터치(pointerdown)
    {
      const h = loadAudio({});
      ok('로드 직후: ctx 없음 · bgmStarted false · barsPlayed 0', !h.GA.status().unlocked && h.GA.bgmInfo().started === false && h.GA.bgmInfo().barsPlayed === 0 && h.AC.instances.length === 0, h.GA.bgmInfo());
      h.fire('window', 'pointerdown');
      const bi = h.GA.bgmInfo(), st = h.GA.status();
      const ac = h.AC.instances[0];
      ok('첫 터치(pointerdown): AudioContext 1개 · running · resume 1건 · unlocked', !!ac && ac.state === 'running' && ac.resumeCalls === 1 && st.unlocked === true && h.GA.isRunning() === true, { resume: ac && ac.resumeCalls, state: ac && ac.state });
      ok('startTitle 없이 bgmStarted=true · mood=plaza · 곡 "햇살 광장" 스케줄', bi.started === true && bi.mood === 'plaza' && bi.name === '햇살 광장' && st.bgm.scheduled === true && st.bgm.mood === 'plaza', { started: bi.started, mood: bi.mood, name: bi.name, scheduled: st.bgm.scheduled });
      ok('barsPlayed > 0 (첫 마디 실제 스케줄 완료)', bi.barsPlayed >= 1, { barsPlayed: bi.barsPlayed, bar: bi.bar });
      ok('실제 오실레이터 소스 스케줄(≥ 20개) — 소리 데이터가 버스로 흘러감', h.log.sources >= 20 && h.log.oscStarted >= 20, { sources: h.log.sources, started: h.log.oscStarted });
      ok('버스 게인 > 0.1 · env 페이드인 1 도달 · musicGain 0.62 · master 0.92 (무음 아님)', st.bgm.gain > 0.1 && st.bgm.env === 1 && st.musicGain === 0.62 && st.masterGain === 0.92, { gain: st.bgm.gain, env: st.bgm.env });
      const eff = st.bgm.gain * st.musicGain * st.masterGain;
      ok('실효 음량(bus×music×master) > 0.1 — -20dB 이하로 죽지 않음', eff > 0.1, +eff.toFixed(3));
      ok('모든 Gain 예약값 유한 · exponential 0<v≤4', h.log.gainOps.filter(g => typeof g.v !== 'number' || !Number.isFinite(g.v) || (g.op === 'exp' && g.v <= 0) || (g.op === 'exp' && g.v > 4)).length === 0);
      // 시간 경과 → 다음 마디들도 계속 스케줄
      const b1 = bi.barsPlayed;
      ac.currentTime = 3.1; h.tick50(); ac.currentTime = 6.1; h.tick50(); ac.currentTime = 9.2; h.tick50();
      const bi2 = h.GA.bgmInfo();
      ok('시간 경과(currentTime 3.1→6.1→9.2) 후 barsPlayed 누적 증가(≥ 4)', bi2.barsPlayed >= b1 + 3 && bi2.bar >= 4, { before: b1, after: bi2.barsPlayed, bar: bi2.bar });
    }
    // 1-b) 6개 터치 이벤트 각각 단독으로도 성립 (오프닝 건너뛰기=touchstart, 키보드=keydown 등)
    for (const ev of ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown']) {
      const h = loadAudio({}); h.fire('window', ev);
      const bi = h.GA.bgmInfo(), st = h.GA.status();
      ok('첫 터치 이벤트 "' + ev + '" 단독 → bgmStarted · scheduled · barsPlayed ≥ 1', bi.started === true && st.bgm.scheduled === true && bi.barsPlayed >= 1 && h.GA.isRunning() === true, { started: bi.started, bars: bi.barsPlayed });
    }
    // 1-c) 같은 탭의 6이벤트 연속(실제 브라우저 순서) → resume 1건 · 중복 스케줄 없음(마디 1개만)
    {
      const h = loadAudio({});
      ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach(t => h.fire('window', t));
      const ac = h.AC.instances[0]; const bi = h.GA.bgmInfo();
      ok('한 번의 탭(6이벤트 연속): AudioContext 1개 · resume 1건 · barsPlayed 1 (중복 스케줄 0)', h.AC.instances.length === 1 && ac.resumeCalls === 1 && bi.barsPlayed === 1, { inst: h.AC.instances.length, resume: ac.resumeCalls, bars: bi.barsPlayed });
    }
    // 1-d) startTitle(제스처 전 호출 → 브라우저가 resume 을 막아 suspended) → 첫 터치(_wake) → 이어서 재생 (오프닝 첫 진입 세션)
    {
      const h = loadAudio({ resumeNeverResolves: true });
      const r = h.GA.startTitle();
      const ac = h.AC.instances[0];
      ok('startTitle() 단독(제스처 전): ctx suspended · 반환 false · bgmStarted true', r === false && ac.state === 'suspended' && h.GA.bgmInfo().started === true && h.GA.bgmInfo().barsPlayed === 0, { r: r, state: ac.state });
      ac.resume = function () { ac.resumeCalls++; ac.state = 'running'; return Promise.resolve(); }; /* 이제 제스처 → 허용 */
      h.fire('window', 'pointerdown');
      const bi = h.GA.bgmInfo();
      ok('이어서 첫 터치 → resume 이 실제로 걸려 running · barsPlayed ≥ 1', ac.state === 'running' && bi.barsPlayed >= 1 && h.GA.status().bgm.scheduled === true, { state: ac.state, bars: bi.barsPlayed, resume: ac.resumeCalls });
    }
  }

  /* ================================================================ 2) safeResume — v141 중복 방지 유지 + 고착 해제 */
  section('[2] safeResume — 1.5초 stale 해제 · 유저 제스처(force) 재시도 · 같은 탭 중복 0 유지');
  {
    // 2-a) v141 회귀: 한 번의 탭 6이벤트 중 resume 은 정확히 1건 (Pending Promise 중복 0)
    {
      const h = loadAudio({}); h.fire('window', 'pointerdown'); await flush(2);
      const ac = h.AC.instances[0]; ac.state = 'suspended';
      let resolvers = []; let calls = 0;
      ac.resume = function () { calls++; return new Promise(res => { resolvers.push(res); }); };
      ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach(t => h.fire('window', t));
      ok('한 번의 탭(6 이벤트) 중 제스처 resume 요청은 정확히 1건 (v141 중복 차단 유지)', calls === 1 && resolvers.length === 1, { calls: calls });
      h.doc.hidden = false; h.fire('document', 'visibilitychange');
      ok('같은 Pending 중 복귀 이벤트 추가 → 여전히 1건', calls === 1, calls);
      resolvers.forEach(r => r()); await flush(2);
      h.fire('window', 'pointerdown');
      ok('Pending 해소 후 다음 탭에서 재시도 1건(누적 2)', calls === 2 && resolvers.length === 2, calls);
      resolvers[1](); await flush(2);
    }
    // 2-b) 핵심(#65250): 제스처 전 startTitle 의 resume Promise 가 안 풀려도, 첫 유저 제스처에서 즉시 재시도
    {
      const h = loadAudio({ resumeNeverResolves: true });
      h.GA.startTitle(); /* 오프닝 시작 = 제스처 전 safeResume → non-gesture pending 락 */
      const ac = h.AC.instances[0];
      ok('제스처 전 startTitle: resume 1건(묶임) · ctx suspended · unlocked false', ac.resumeCalls === 1 && ac.state === 'suspended' && h.GA.status().unlocked === false, { resume: ac.resumeCalls, state: ac.state });
      h.fire('window', 'pointerdown'); /* 유저 첫 터치 */
      ok('첫 유저 제스처(_wake): 비-제스처 pending 락을 밀어내고 resume 재시도(누적 2)', ac.resumeCalls === 2, { resume: ac.resumeCalls });
      ['touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach(t => h.fire('window', t));
      ok('같은 탭의 나머지 5이벤트 → 제스처 pending 1건으로 합침(추가 호출 0, 누적 2)', ac.resumeCalls === 2, { resume: ac.resumeCalls });
      ok('아직 suspended: BGM 스케줄 0 (정직한 상태)', h.GA.bgmInfo().barsPlayed === 0 && ac.state === 'suspended', { bars: h.GA.bgmInfo().barsPlayed });
      // 이제 브라우저가 resume 을 받아주는 상황으로 바뀜 → 1.5초 stale 뒤 bgmTick 자동 복구가 재시도 → running → BGM 재생
      ac.resume = function () { ac.resumeCalls++; ac.state = 'running'; return Promise.resolve(); };
      h.advWall(1501);
      h.tick50(); /* bgmTick: 0.8초 스로틀 통과 + stale(1501ms>1500) → safeResume → running */
      ok('1.5초 경과 후 bgmTick 자동 복구: stale 해제 → resume 재시도(누적 3) → running', ac.resumeCalls === 3 && ac.state === 'running', { resume: ac.resumeCalls, state: ac.state });
      h.tick50();
      ok('running 복구 후 BGM 스케줄 재개(barsPlayed ≥ 1 · scheduled true)', h.GA.bgmInfo().barsPlayed >= 1 && h.GA.status().bgm.scheduled === true && h.GA.isRunning() === true, { bars: h.GA.bgmInfo().barsPlayed });
    }
    // 2-c) 제스처 pending 자체가 묶인 경우에도 1.5초 뒤 stale 해제 → bgmTick(0.8초 스로틀) 자동 재시도가 재개
    {
      const h = loadAudio({ resumeNeverResolves: true });
      h.fire('window', 'pointerdown');
      const ac = h.AC.instances[0];
      ok('제스처 resume 1건(묶임): suspended', ac.resumeCalls === 1 && ac.state === 'suspended', { resume: ac.resumeCalls });
      h.advWall(900); h.tick50(); /* 0.8초 경과 → bgmTick 자동 복구 시도하지만 pending 900ms(<1500) 이라 중복 차단 */
      ok('900ms 시점: pending 이 아직 신선(≤1.5초) → 중복 호출 0 (스로틀 정상)', ac.resumeCalls === 1, { resume: ac.resumeCalls });
      h.advWall(700); h.tick50(); /* 1600ms: 스로틀(900ms 경과) Ok 이지만 아직 stale 전 → 이 시도에서 _lastAutoResumeMs 갱신 */
      const mid = ac.resumeCalls;
      h.advWall(1501); h.tick50(); /* 이제 pending 나이 > 1.5초 → stale 해제 후 재시도 */
      ok('1.5초 초과 stale 해제 → bgmTick 자동 복구가 resume 재시도(누적 2)', mid === 1 && ac.resumeCalls === 2, { mid: mid, resume: ac.resumeCalls });
      // 브라우저가 이제 받아줌 → 다음 시도에서 running
      ac.resume = function () { ac.resumeCalls++; ac.state = 'running'; return Promise.resolve(); };
      h.advWall(1501); h.tick50(); h.tick50();
      ok('이후 자동 재시도로 running · barsPlayed ≥ 1 (영구 무음 고착 0)', ac.state === 'running' && h.GA.bgmInfo().barsPlayed >= 1, { state: ac.state, bars: h.GA.bgmInfo().barsPlayed, resume: ac.resumeCalls });
    }
    // 2-d) unlock() 도 제스처 force: 비-제스처 pending 무시하고 즉시 재시도 · 연속 unlock 은 1건으로 합침
    {
      const h = loadAudio({ resumeNeverResolves: true });
      h.GA.startTitle();
      const ac = h.AC.instances[0];
      h.GA.unlock(); h.GA.unlock();
      ok('unlock() 2연속: 비-제스처 pending 무시 후 1건만 추가(누적 2) · unlocked true', ac.resumeCalls === 2 && h.GA.status().unlocked === true, { resume: ac.resumeCalls });
    }
    // 2-e) resumeStaySuspended: bgmTick 0.8초 스로틀(같은 시각 50틱 → 1건) 유지
    {
      const h = loadAudio({ resumeStaySuspended: true }); h.fire('window', 'pointerdown'); await flush(2);
      const ac = h.AC.instances[0];
      const base = ac.resumeCalls;
      for (let i = 0; i < 50; i++) h.tick50();
      await flush(2);
      const afterBurst = ac.resumeCalls - base;
      h.advWall(801); h.tick50(); await flush(2);
      const after801 = ac.resumeCalls - base;
      ok('bgmTick: suspended 50틱 연속(같은 시각) → 자동 resume 1건 · 801ms 후 1건 추가 (스로틀 유지)', afterBurst === 1 && after801 === 2, { afterBurst: afterBurst, after801: after801 });
    }
  }

  /* ================================================================ 3) 무드 · 음소거 · 볼륨 전수 */
  section('[3] 무드/음소거/볼륨 — silent 고착 0 · muted 해제 재개 · vol.bgm 복구 · 전 무드 곡 존재');
  {
    // 3-a) stopAllBgm('silent') → setMood('plaza') 복구 (오락실/미니게임 복귀 패턴)
    {
      const h = loadAudio({}); h.fire('window', 'pointerdown');
      const ac = h.AC.instances[0];
      h.GA.stopAllBgm(120);
      ok('stopAllBgm → moodReq silent · 스케줄 정지', h.GA.bgmInfo().moodReq === 'silent' && h.GA.status().bgm.scheduled === false, { moodReq: h.GA.bgmInfo().moodReq, sched: h.GA.status().bgm.scheduled });
      h.tick50();
      h.GA.setMood('day'); h.tick50();
      ok('setMood("day") → plaza 재스케줄 · barsPlayed ≥ 1', h.GA.bgmInfo().moodReq === 'plaza' && h.GA.status().bgm.scheduled === true && h.GA.bgmInfo().barsPlayed >= 1, { mood: h.GA.bgmInfo().mood, bars: h.GA.bgmInfo().barsPlayed });
      // arcade-ui 패턴: stopAllBgm(120) → setMood('arcade')
      h.GA.stopAllBgm(120); h.GA.setMood('arcade');
      ac.currentTime = 2.0; h.tick50();
      ok('stopAllBgm(120)+setMood("arcade") 패턴 → 오락실 BGM 복구', h.GA.bgmInfo().mood === 'arcade' && h.GA.status().bgm.scheduled === true && h.GA.bgmInfo().barsPlayed >= 1, { mood: h.GA.bgmInfo().mood, bars: h.GA.bgmInfo().barsPlayed });
    }
    // 3-b) muted 저장본으로 시작 → 첫 터치(무음) → 음소거 해제 시 BGM 재개
    {
      const h = loadAudio({ pref: { 'cpl-audio-pref-v1': JSON.stringify({ muted: true, bgm: 0.6, sfx: 0.95, voice: 0.95 }) } });
      h.fire('window', 'pointerdown');
      ok('muted=true 로드: masterGain 0 · BGM 스케줄 0(음소거 중 정상)', h.GA.status().masterGain === 0 && h.GA.isMuted() === true && h.GA.bgmInfo().barsPlayed === 0, { master: h.GA.status().masterGain, bars: h.GA.bgmInfo().barsPlayed });
      h.GA.setMuted(false); h.tick50();
      ok('음소거 해제 → masterGain 0.92 · plaza 스케줄 · barsPlayed ≥ 1', h.GA.status().masterGain === 0.92 && h.GA.status().bgm.scheduled === true && h.GA.bgmInfo().barsPlayed >= 1, { master: h.GA.status().masterGain, bars: h.GA.bgmInfo().barsPlayed });
    }
    // 3-c) vol.bgm 0 → 복구
    {
      const h = loadAudio({}); h.fire('window', 'pointerdown');
      const ac = h.AC.instances[0];
      h.GA.setVolumes({ bgm: 0 }); ac.currentTime = 3.2; h.tick50();
      const barsWhileZero = h.GA.bgmInfo().barsPlayed;
      ok('vol.bgm=0: musicGain 0 · 추가 스케줄 정지(target<0.004)', h.GA.status().musicGain === 0 && barsWhileZero === 1, { bars: barsWhileZero, mg: h.GA.status().musicGain });
      h.GA.setVolumes({ bgm: 0.6 }); ac.currentTime = 6.3; h.tick50();
      ok('vol.bgm 0.6 복구 → musicGain 0.6 · barsPlayed 증가(≥ 2)', h.GA.status().musicGain === 0.6 && h.GA.bgmInfo().barsPlayed >= 2, { bars: h.GA.bgmInfo().barsPlayed });
    }
    // 3-d) 미니게임 무드 minigameMood('rush') → mg_rush 곡
    {
      const h = loadAudio({}); h.fire('window', 'pointerdown');
      h.GA.minigameMood('rush'); h.tick50();
      const bi = h.GA.bgmInfo();
      ok('minigameMood("rush") → mood mg_rush · "팡팡 러시 질주" · barsPlayed ≥ 1', bi.mood === 'mg_rush' && bi.name === '팡팡 러시 질주' && bi.barsPlayed >= 1 && h.GA.status().bgm.scheduled === true, { mood: bi.mood, name: bi.name, bars: bi.barsPlayed });
    }
    // 3-e) 모든 MOOD_ALIAS 대상 곡이 BGM_SONGS 에 존재 (별칭 오타로 무음 되는 경로 0)
    {
      const h = loadAudio({});
      const aliases = h.GA.moodAliases(); const songs = h.GA.bgmSongs();
      const keys = Object.keys(aliases).filter(k => k !== 'silent');
      const missing = [];
      keys.forEach(k => { const tgt = aliases[k]; if (tgt !== 'silent' && !songs[tgt]) missing.push(k + '→' + tgt); });
      ok('MOOD_ALIAS ' + keys.length + '종 전부 BGM_SONGS 대상 존재 (누락 0)', missing.length === 0, missing);
      const empty = Object.keys(songs).filter(k => !songs[k].bpm || !songs[k].bars || !songs[k].chords || !songs[k].melodyBars);
      ok('BGM 곡 ' + Object.keys(songs).length + '종 전부 bpm·bars·chords·melody 유효', empty.length === 0, empty);
    }
    // 3-f) 코드 전수: 라이브 모듈의 stopAllBgm 호출은 같은 줄에서 setMood/minigameMood 로 반드시 복구
    {
      const files = fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'audio.js');
      const bad = [];
      files.forEach(f => {
        const lines = srcOf('js/' + f).split('\n');
        lines.forEach((ln, i) => {
          if (!/\.stopAllBgm\s*\(/.test(ln)) return;
          if (!/setMood\s*\(|minigameMood\s*\(/.test(ln)) bad.push(f + ':' + (i + 1) + ' ' + ln.trim().slice(0, 90));
        });
      });
      ok('stopAllBgm 호출 뒤 setMood/minigameMood 동반 누락 0 (silent 고착 경로 0)', bad.length === 0, bad);
      const silent = [];
      files.forEach(f => { if (/setMood\s*\(\s*['"]silent['"]\s*\)/.test(srcOf('js/' + f))) silent.push(f); });
      ok("setMood('silent') 로 굳히는 호출 0", silent.length === 0, silent);
    }
    // 3-g) 라이브 진입점 · 기본 설정
    {
      const html = srcOf('index.html');
      const liveUsesPetland = /<script src="js\/petland\.js\?v=/.test(html) && !/<script src="js\/game\.js\?v=/.test(html);
      ok('index.html: 라이브는 petland.js (game.js 미로드) · audio.js 로드', liveUsesPetland && /<script src="js\/audio\.js\?v=/.test(html));
      const data = srcOf('js/petland-data.js');
      ok('petland-data 기본 settings: muted:false · bgm:0.6 · sfx:0.95 · voice:0.95 (무음 기본값 0)', /settings:\s*\{\s*muted:\s*false,\s*sfx:\s*0\.95,\s*bgm:\s*0\.6,\s*voice:\s*0\.95/.test(data));
      const pet = srcOf('js/petland.js');
      ok('petland.js: 부팅 applySettings → setMuted/setVolumes · 시작하기 클릭 sfxClick=unlock · beginField unlock/startTitle/setMood', /function applySettings\(\)\{[\s\S]{0,200}setMuted[\s\S]{0,120}setVolumes/.test(pet) && /\$\('#btnStart'\)\.addEventListener\('click', \(e\) => \{ e\.preventDefault\(\); sfxClick\(\); startGame\(\); \}\)/.test(pet) && /Sfx && Sfx\.unlock && Sfx\.unlock\(\); Sfx && Sfx\.startTitle && Sfx\.startTitle\(\); \} catch \(e\) \{\}\s+try \{ Sfx && Sfx\.setMood/.test(pet));
      const open = srcOf('js/petland-v143-opening.js');
      ok('v143-opening: startTitle 은 비-저사양 오프닝에서만 호출(저사양/재방문 스킵 시 미호출) — _wake 가 메꿈', /if \(!mode\) \{ try \{ const S = window\.GameAudio; if \(S && typeof S\.startTitle === 'function'\) S\.startTitle\(\); \} catch \(e\) \{\} \}/.test(open) && /if \(safeGet\(\) === '1'\) \{ markIdle\(\); return; \}/.test(open));
      const emblem = srcOf('js/petland-v145-title-emblem.js');
      ok('v145-title-emblem: 오디오 무접촉(무음 경로 추가 0)', !/setMuted|setVolumes|stopAllBgm|startTitle/.test(emblem));
      ok('PREF_KEY 음소거/볼륨 영속 키 유지(cpl-audio-pref-v1)', /PREF_KEY = 'cpl-audio-pref-v1'/.test(srcOf('js/audio.js')));
    }
  }

  console.log('\n============================');
  console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
