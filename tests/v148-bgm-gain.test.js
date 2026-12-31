/* v148 병렬 4 — BGM vol.bgm 이중 곱셈 제거 + minigameMood 즉시 재생 전환 (#65852 · #65831)  (브라우저 0 · Node vm 전용)
   실행: node tests/v148-bgm-gain.test.js

   검증:
   ① 이중 곱셈 제거(#65852) — _bgmTargetGain() 안에서 vol.bgm 을 더 이상 곱하지 않는다(musicGain 한 곳에서만).
      vol.bgm = 0.62 / 0.30 / 1.00 에서 실효 음량(bus × musicGain × master)이 슬라이더 값에 정확히 선형 비례(기울기 1.0).
      · 버스 목표 게인은 0.60605(= 0.34 × 1.55 × 1.15) 상수 · musicGain = vol.bgm · 실효 = 0.60605 × vol.bgm(× 0.92)
      · 수정 전(vol.bgm² 이중 곱셈) 대비: 0.62 → 1.61×, 0.30 → 3.33×, 1.00 → 1.00× 커졌는지 수치 대조
      · combat(×0.55)·night(×0.95) 배수에서도 vol.bgm 의존 0 (버스 목표는 배수만큼만 변한다)
      · vol.bgm = 0 이면 bgmTick 이 마디 스케줄을 멈춘다(실효 음량 < 0.004) — v146 3-c 유지
   ② minigameMood 즉시 재생(#65831) — 5개 미니게임(rush·survival·match3·mole·helix) 각각:
      · 반환 'mg_<id>' · 곡 이름/무드 = mg_<id> · bar=1 · barsPlayed=1 (마디 카운터 리셋)
      · 새 버스 env 페이드인 = 0.45초(BGM_FAST_IN) · 첫 마디는 now + 0.08초에 스케줄(nextT 리셋)
      · 기존 버스는 120ms 페이드아웃 · fastIn 은 1회성 → 다음 일반 전환(setMood)은 다시 1.35초 크로스페이드
      · 미지원 id → 'arcade' 폴백 · 잠금 전(unlocked=false) 호출 안전 → 첫 터치 시 mg_<id> 즉시 스케줄
   ③ 소스 불변식 · 문법 오류 0 · SAVE_KEY/SAVE_VERSION 무접촉. */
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
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ================================================================ 가짜 AudioContext + 하네스 */
function makeFakeAC(opts) {
  opts = opts || {};
  const log = { gainOps: [], connects: [], comps: [], sources: 0, nodes: 0, oscStarted: 0, oscStarts: [] };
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
    if (opts.resumeNeverResolves) return new Promise(function () { });
    if (opts.resumeStaySuspended) return Promise.resolve();
    this.state = 'running'; return Promise.resolve();
  };
  AC.prototype.suspend = function () { this.suspendCalls++; this.state = 'suspended'; return Promise.resolve(); };
  AC.prototype.createGain = function () { return node('gain', { gain: param(0, log.gainOps) }); };
  AC.prototype.createOscillator = function () {
    log.sources++;
    return node('osc', { type: 'sine', frequency: param(440), detune: param(0), start(t) { log.oscStarted++; log.oscStarts.push(t == null ? 0 : t); }, stop() { } });
  };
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
    setWall(v) { wall = v; }, getWall() { return wall; }, advWall(ms) { wall += ms; }
  };
}

/* 상수: audio.js 기본값과 수정 전/후 공식 (수치 대조용) */
const BGM_VOL_DEFAULT = 0.34;                   // bgmVol
const BUS_TARGET_NEW = BGM_VOL_DEFAULT * 1.55 * 1.15; // 0.60605 — vol.bgm 과 무관한 버스 목표
const MASTER = 0.92;
const OLD_BUS_TARGET = (v) => Math.min(0.9, BGM_VOL_DEFAULT * 1.55 * v * 1.15); // 수정 전: vol.bgm 을 버스에서도 곱함
const OLD_EFF = (v) => OLD_BUS_TARGET(v) * v * MASTER;                          // 버스 × musicGain(vol.bgm) × master = vol.bgm²
const NEW_EFF = (v) => BUS_TARGET_NEW * v * MASTER;                             // 버스(상수) × musicGain(vol.bgm) × master = 선형

(async function main() {

  /* ================================================================ 0) 문법 · 소스 불변식 */
  section('[0] 문법 · 소스 불변식 — _bgmTargetGain() 에 vol.bgm 이중 곱셈 없음');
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
    const m = audio.match(/function _bgmTargetGain\(\)\{([\s\S]*?)\n  \}/);
    ok('_bgmTargetGain() 추출', !!m);
    const body = (m ? m[1] : '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    ok('_bgmTargetGain() 본문에 vol.bgm 없음 (이중 곱셈 제거)', !/vol\.bgm/.test(body), body.replace(/\s+/g, ' ').trim().slice(0, 160));
    ok('_bgmTargetGain() 선형 공식 = bgmVol * 1.55 * 1.15 * mult (× nightMul)', /const v = Math\.min\(0\.9,\s*bgmVol \* 1\.55 \* 1\.15 \* mult\) \* nightMul;/.test(body));
    ok('musicGain 한 곳에서만 vol.bgm 적용 (ensure + setVolumes)',
      /musicGain = ctx\.createGain\(\); musicGain\.gain\.value = vol\.bgm;/.test(audio) &&
      /if \(musicGain\) musicGain\.gain\.value = vol\.bgm;/.test(audio));
    ok('vol.bgm 이 _bgmTargetGain 밖 다른 BGM 게인 공식에 등장하지 않음 (bgmVol 공식 1곳뿐)',
      (audio.match(/bgmVol \* 1\.55/g) || []).length === 1);
    ok('minigameMood: bgmStopAll(120) 직후 nextT=0 · fastIn=true · unlocked 시 bgmStarted=true',
      /minigameMood\(id\)\{[^\n]*bgmStopAll\(120\); bgmEngine\.nextT = 0; bgmEngine\.fastIn = true; bgmMood = k; ensureBgm\(\); if \(unlocked\) bgmStarted = true;/.test(audio));
    ok('BGM_FAST_IN = 0.45 · bgmSwitch 가 fastIn 1회성으로 소비',
      /const BGM_FAST_IN = 0\.45;/.test(audio) &&
      /const xfIn = bgmEngine\.fastIn \? BGM_FAST_IN : bgmEngine\.xfadeIn; bgmEngine\.fastIn = false;/.test(audio) &&
      /exponentialRampToValueAtTime\(1, t \+ xfIn\)/.test(audio));
    ok('bgmStopAll 이 fastIn 초기화 (잠금 전 fastIn 잔류 누수 0)', (audio.match(/bgmEngine\.fastIn = false/g) || []).length >= 3);
    ok('vol.bgm=0 스케줄 정지: 실효 음량(target × vol.bgm) < 0.004 체크 유지', /if \(target \* vol\.bgm < 0\.004\) return;/.test(audio));
    ok('audio.js 기본 vol.bgm = 0.62 유지', /const vol = \{ bgm: 0\.62, sfx: 0\.95, voice: 0\.95 \};/.test(audio));
  }

  /* ================================================================ 1) vol.bgm 선형 비례 (이중 곱셈 제거) */
  section('[1] vol.bgm = 0.62 / 0.30 / 1.00 — 실효 음량 선형 1:1 (수정 전 vol.bgm² 대조)');
  {
    const VOLS = [0.62, 0.30, 1.00];
    const rows = [];
    for (const v of VOLS) {
      const h = loadAudio({});
      ok('[' + v + '] 로드 오류 0', !h.err, h.err && h.err.message);
      h.fire('window', 'pointerdown'); /* 첫 터치 → plaza BGM */
      const ac = h.AC.instances[0];
      h.GA.setVolumes({ bgm: v });
      ac.currentTime = 1.5; h.tick50(); /* 볼륨 반영·램프 안정 */
      const st = h.GA.status(), bi = h.GA.bgmInfo();
      const busGain = bi.gain;                  /* env × vol 버스 (env=1) */
      const musicGain = st.musicGain;
      const masterGain = st.masterGain;
      const eff = busGain * musicGain * masterGain;
      rows.push({ v, busGain, musicGain, masterGain, eff, oldEff: OLD_EFF(v), newEff: NEW_EFF(v) });
      ok('[' + v + '] musicGain = ' + v + ' · masterGain = 0.92 · env = 1', musicGain === v && masterGain === MASTER && st.bgm.env === 1, { musicGain, masterGain, env: st.bgm.env });
      ok('[' + v + '] 버스 목표 게인 = 0.606 (vol.bgm 과 무관한 상수, 수정 전 ' + OLD_BUS_TARGET(v).toFixed(4) + ')',
        near(busGain, BUS_TARGET_NEW, 1e-3), { busGain, expect: +BUS_TARGET_NEW.toFixed(5) });
      ok('[' + v + '] 실효 음량(bus×musicGain×master) = ' + NEW_EFF(v).toFixed(4) + ' (수정 전 ' + OLD_EFF(v).toFixed(4) + ')',
        near(eff, NEW_EFF(v), 2e-3), { eff: +eff.toFixed(4), expect: +NEW_EFF(v).toFixed(4) });
      ok('[' + v + '] 수정 전 대비 ' + (v === 1 ? '1.00' : (1 / v).toFixed(2)) + '× — vol.bgm² 이중 곱셈 해소',
        near(eff / OLD_EFF(v), 1 / v, 0.02), { ratio: +(eff / OLD_EFF(v)).toFixed(3), expect: +(1 / v).toFixed(3) });
    }
    /* 선형 기울기(로그-로그) = 1.0 — 수정 전이면 2.0 이 나온다 */
    const slope = (a, b) => Math.log(a.eff / b.eff) / Math.log(a.v / b.v);
    const s1 = slope(rows[0], rows[1]), s2 = slope(rows[0], rows[2]);
    ok('로그-로그 기울기 0.30↔0.62 = 1.00 (vol.bgm 1승 — 2승이면 이중 곱셈)', near(s1, 1.0, 0.01), +s1.toFixed(4));
    ok('로그-로그 기울기 0.62↔1.00 = 1.00', near(s2, 1.0, 0.01), +s2.toFixed(4));
    ok('실효 음량 비 = 슬라이더 비 (0.62:0.30 = 2.0667) — SFX(sfxGain=vol.sfx)와 같은 선형 커브',
      near(rows[0].eff / rows[1].eff, 0.62 / 0.30, 0.01), { bgmRatio: +(rows[0].eff / rows[1].eff).toFixed(4), sliderRatio: +(0.62 / 0.30).toFixed(4) });
    /* SFX 게인도 단일 곱셈(vol.sfx) 확인 — 같은 선형 규칙 */
    {
      const h = loadAudio({}); h.fire('window', 'pointerdown');
      h.GA.setVolumes({ sfx: 0.5, bgm: 0.5 });
      const st = h.GA.status();
      ok('SFX 기준: sfxGain = vol.sfx(0.5) 단일 곱셈 · BGM musicGain = vol.bgm(0.5) 동일 선형', st.sfxGain === 0.5 && st.musicGain === 0.5, { sfxGain: st.sfxGain, musicGain: st.musicGain });
    }
    console.log('  ─ 게인 표 (master 0.92 · combat none · night 없음) ─');
    rows.forEach(r => console.log('    vol.bgm ' + r.v.toFixed(2) + ' | 수정 전 bus ' + OLD_BUS_TARGET(r.v).toFixed(4) + ' × music ' + r.v + ' → eff ' + r.oldEff.toFixed(4) +
      ' | 수정 후 bus ' + BUS_TARGET_NEW.toFixed(4) + ' × music ' + r.v + ' → eff ' + r.newEff.toFixed(4) + ' (' + (r.newEff / r.oldEff).toFixed(2) + '×)'));
  }
  /* 1-b) vol.bgm = 0 이면 마디 스케줄 정지 · 복구 시 재개 (v146 3-c 회귀) */
  {
    const h = loadAudio({}); h.fire('window', 'pointerdown');
    const ac = h.AC.instances[0];
    h.GA.setVolumes({ bgm: 0 }); ac.currentTime = 3.2; h.tick50();
    const barsZero = h.GA.bgmInfo().barsPlayed;
    ok('vol.bgm=0: musicGain 0 · 실효 0 < 0.004 → 추가 마디 스케줄 0 (barsPlayed 1 유지)', h.GA.status().musicGain === 0 && barsZero === 1, { bars: barsZero });
    h.GA.setVolumes({ bgm: 0.6 }); ac.currentTime = 6.3; h.tick50();
    ok('vol.bgm 0.6 복구 → barsPlayed ≥ 2 재개', h.GA.status().musicGain === 0.6 && h.GA.bgmInfo().barsPlayed >= 2, { bars: h.GA.bgmInfo().barsPlayed });
  }
  /* 1-c) combat(×0.55)·night(×0.95) 에서도 vol.bgm 의존 0 — 버스 목표는 배수만큼만 변한다 */
  {
    const readBus = (setup) => {
      const h = loadAudio({}); h.fire('window', 'pointerdown');
      const ac = h.AC.instances[0];
      setup(h, ac);
      ac.currentTime = 2.0; h.tick50(); ac.currentTime = 2.6; h.tick50();
      return { bus: h.GA.bgmInfo().gain, mg: h.GA.status().musicGain, h };
    };
    const a = readBus((h, ac) => { h.GA.setCombatMode('combat'); h.GA.setVolumes({ bgm: 0.62 }); });
    const b = readBus((h, ac) => { h.GA.setCombatMode('combat'); h.GA.setVolumes({ bgm: 0.30 }); });
    ok('전투 모드: vol.bgm 0.62/0.30 모두 버스 목표 0.333(= 0.60605 × 0.55) 동일 · musicGain 만 0.62/0.30',
      near(a.bus, BUS_TARGET_NEW * 0.55, 1e-3) && near(b.bus, BUS_TARGET_NEW * 0.55, 1e-3) && a.mg === 0.62 && b.mg === 0.30,
      { bus62: a.bus, bus30: b.bus, mg62: a.mg, mg30: b.mg });
    const n = readBus((h, ac) => { h.GA.setMood('night'); h.GA.setVolumes({ bgm: 0.30 }); });
    ok('밤 무드: 버스 목표 = 0.60605 × 0.95 = 0.576 (vol.bgm 미포함)', near(n.bus, BUS_TARGET_NEW * 0.95, 1e-3), { bus: n.bus });
  }
  /* 1-d) 프리셋(저장된 사용자 볼륨 0.6) 반영 경로 */
  {
    const h = loadAudio({ pref: { 'cpl-audio-pref-v1': JSON.stringify({ muted: false, bgm: 0.6, sfx: 0.95, voice: 0.95 }) } });
    h.fire('window', 'pointerdown');
    const st = h.GA.status(), bi = h.GA.bgmInfo();
    ok('저장 볼륨 bgm 0.6 로드: musicGain 0.6 · 버스 0.606 · 실효 0.335 (수정 전 0.201)', st.musicGain === 0.6 && near(bi.gain, BUS_TARGET_NEW, 1e-3) && near(bi.gain * st.musicGain * st.masterGain, NEW_EFF(0.6), 2e-3),
      { eff: +(bi.gain * st.musicGain * st.masterGain).toFixed(4), old: +OLD_EFF(0.6).toFixed(4) });
  }

  /* ================================================================ 2) minigameMood 5개 — 즉시 재생 전환 */
  section('[2] minigameMood(rush·survival·match3·mole·helix) — 곡 전환 · 카운터 리셋 · 0.45s 페이드인 · now+0.08 첫 마디');
  {
    const MGS = ['rush', 'survival', 'match3', 'mole', 'helix'];
    for (const id of MGS) {
      const h = loadAudio({});
      h.fire('window', 'pointerdown'); /* plaza 시작 */
      const ac = h.AC.instances[0];
      ac.currentTime = 5.0; h.tick50(); ac.currentTime = 5.0; h.tick50();
      const before = h.GA.bgmInfo();
      const oscBefore = h.log.oscStarts.length, opsBefore = h.log.gainOps.length;
      const ret = h.GA.minigameMood(id);
      const bi = h.GA.bgmInfo(), st = h.GA.status();
      const songs = h.GA.bgmSongs();
      const key = 'mg_' + id;
      ok('[' + id + '] 반환 "' + key + '" · mood/moodReq = ' + key + ' · 곡 "' + songs[key].name + '" · scheduled', ret === key && bi.mood === key && bi.moodReq === key && bi.name === songs[key].name && st.bgm.scheduled === true,
        { ret, mood: bi.mood, name: bi.name });
      ok('[' + id + '] 이전 plaza(' + before.barsPlayed + '마디) → 카운터 리셋: bar=1 · barsPlayed=1', bi.bar === 1 && bi.barsPlayed === 1, { bar: bi.bar, bars: bi.barsPlayed, prevBars: before.barsPlayed });
      const newOps = h.log.gainOps.slice(opsBefore);
      const envRamps = newOps.filter(g => g.op === 'exp' && g.v === 1);
      ok('[' + id + '] 새 버스 env 페이드인 0.45s (t = 5.00 + 0.45 · 1.35 아님)', envRamps.length >= 1 && near(envRamps[envRamps.length - 1].t, 5.0 + 0.45, 1e-6),
        { fade: envRamps.length ? +(envRamps[envRamps.length - 1].t - 5.0).toFixed(3) : null });
      const oldStop = newOps.filter(g => g.op === 'exp' && near(g.v, 0.0001, 1e-9) && g.t > 5.0 && g.t < 5.3);
      ok('[' + id + '] 기존 버스는 120ms 페이드아웃 (t = 5.12)', oldStop.some(g => near(g.t, 5.12, 1e-6)), oldStop.length);
      const newStarts = h.log.oscStarts.slice(oscBefore);
      const first = newStarts.length ? Math.min.apply(null, newStarts) : null;
      ok('[' + id + '] nextT 리셋 → 첫 마디가 now+0.08(5.08)에 즉시 스케줄 (오실레이터 ' + newStarts.length + '개)', first != null && near(first, 5.08, 1e-6), { first });
      ok('[' + id + '] xfadeIn 기본값 1.35 유지 (fastIn 은 1회성)', bi.xfadeIn === 1.35 && bi.xfadeOut === 1.15, { xfadeIn: bi.xfadeIn });
      /* 다음 일반 전환은 다시 1.35초 크로스페이드 */
      ac.currentTime = 5.5; h.GA.setMood('day');
      const afterOps = h.log.gainOps.slice(opsBefore).filter(g => g.op === 'exp' && g.v === 1);
      ok('[' + id + '] 다음 일반 전환(setMood day)은 1.35s 크로스페이드 (5.50 + 1.35)', afterOps.length >= 2 && near(afterOps[afterOps.length - 1].t, 5.5 + 1.35, 1e-6),
        { last: afterOps.length ? +(afterOps[afterOps.length - 1].t - 5.5).toFixed(3) : null });
      /* 같은 미니게임 재진입도 리셋·빠른 페이드인 */
      ac.currentTime = 7.0; const oscB2 = h.log.oscStarts.length, opsB2 = h.log.gainOps.length;
      const ret2 = h.GA.minigameMood(id);
      const bi2 = h.GA.bgmInfo();
      const ramp2 = h.log.gainOps.slice(opsB2).filter(g => g.op === 'exp' && g.v === 1);
      const st2 = h.log.oscStarts.slice(oscB2);
      ok('[' + id + '] 재진입: 반환 ' + key + ' · bar=1 · barsPlayed=1 · 0.45s 페이드인 · 첫 마디 7.08',
        ret2 === key && bi2.mood === key && bi2.bar === 1 && bi2.barsPlayed === 1 &&
        ramp2.length >= 1 && near(ramp2[ramp2.length - 1].t, 7.0 + 0.45, 1e-6) &&
        st2.length > 0 && near(Math.min.apply(null, st2), 7.08, 1e-6),
        { bar: bi2.bar, bars: bi2.barsPlayed, fade: ramp2.length ? +(ramp2[ramp2.length - 1].t - 7.0).toFixed(3) : null, first: st2.length ? +Math.min.apply(null, st2).toFixed(2) : null });
    }
  }
  /* 2-b) 미지원 id → arcade 폴백 · 잠금 전(unlocked=false) 호출 안전 → 첫 터치 시 즉시 스케줄 */
  section('[2-b] 폴백 · 잠금 전 minigameMood 안전');
  {
    const h = loadAudio({}); h.fire('window', 'pointerdown');
    const ret = h.GA.minigameMood('no-such-game');
    const bi = h.GA.bgmInfo();
    ok("미지원 id → 'arcade' 폴백 · 무드 arcade · barsPlayed ≥ 1", ret === 'arcade' && bi.mood === 'arcade' && bi.barsPlayed >= 1 && h.GA.status().bgm.scheduled === true, { ret, mood: bi.mood, bars: bi.barsPlayed });
  }
  {
    const h = loadAudio({});
    const ret = h.GA.minigameMood('rush'); /* 첫 터치 전 — ctx 없음 */
    ok('잠금 전 minigameMood: 크래시 0 · AudioContext 미생성 · moodReq mg_rush · started false', !h.err && ret === 'mg_rush' && h.AC.instances.length === 0 && h.GA.bgmInfo().moodReq === 'mg_rush' && h.GA.bgmInfo().started === false,
      { ret, inst: h.AC.instances.length, started: h.GA.bgmInfo().started });
    h.fire('window', 'pointerdown'); /* 첫 터치(_wake) */
    const bi = h.GA.bgmInfo();
    const ramp = h.log.gainOps.filter(g => g.op === 'exp' && g.v === 1);
    const starts = h.log.oscStarts;
    ok('이어서 첫 터치 → unlocked · bgmStarted true · mg_rush "팡팡 러시 질주" 스케줄 · barsPlayed ≥ 1',
      h.GA.status().unlocked === true && bi.started === true && bi.mood === 'mg_rush' && bi.name === '팡팡 러시 질주' && bi.barsPlayed >= 1 && h.GA.status().bgm.scheduled === true,
      { started: bi.started, mood: bi.mood, bars: bi.barsPlayed });
    ok('잠금 전 켜둔 fastIn 유지 → 첫 스위치도 0.45s 페이드인 · 첫 마디 0.08', ramp.length >= 1 && near(ramp[ramp.length - 1].t, 0.45, 1e-6) && starts.length > 0 && near(Math.min.apply(null, starts), 0.08, 1e-6),
      { fade: ramp.length ? +ramp[ramp.length - 1].t.toFixed(3) : null, first: starts.length ? +Math.min.apply(null, starts).toFixed(3) : null });
  }
  /* 2-c) stopAllBgm 뒤 minigameMood 복구 (오락실 재진입 패턴) — silent 고착 0 */
  {
    const h = loadAudio({}); h.fire('window', 'pointerdown');
    h.GA.stopAllBgm(120);
    h.tick50();
    const ac = h.AC.instances[0]; ac.currentTime = 3.0;
    const ret = h.GA.minigameMood('survival');
    const bi = h.GA.bgmInfo();
    ok('stopAllBgm(silent) 뒤 minigameMood(survival) → mg_survival 스케줄 · barsPlayed=1 · 0.45s', ret === 'mg_survival' && bi.mood === 'mg_survival' && bi.barsPlayed === 1 && h.GA.status().bgm.scheduled === true,
      { mood: bi.mood, bars: bi.barsPlayed });
  }

  console.log('\n============================');
  console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
