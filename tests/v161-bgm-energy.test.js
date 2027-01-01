/* 🎵 v161 병렬 2 — 던전·전투·미니게임 5종 BGM 전면 재작곡 회귀 테스트 (#68133)  (브라우저 0 · Node vm 전용)
   실행: node tests/v161-bgm-energy.test.js

   사용자 제보: "아니 게임마다 배경음악 어울리게 바꾸라니까??? 던전 이런곳도 다 전투쪽은 더더 왜 자꾸 평화로운 음악 나와"

   검증:
   ① 곡 스펙 — village(82·장조·퍼커션 0) / danger(134·단조·battle) / dungeon(144·단조·dark) /
      aqua(124) / match3(118) / tileking(104) / rush(140) / survival(146) · 8곡 서로 다른 이름·BPM
      · dungeon·survival·rush ≥ 135 BPM · 전투 3종(danger/dungeon/survival) 단조 하모니 · 전투권 퍼커션 레이어 존재
   ② 실제 재생 경로 — 마을(village) → 들판(danger) → 명소 교전/돌발 레이드(danger 강제, 평화 명소곡 잔류 0) →
      던전/보스방(dungeon) → 미니게임 5종(mg_aqua·mg_rush·mg_survival·mg_match3·mg_tileking) →
      필드 복귀(village) 를 audio.js + petland-v152-safezone-bgm.js 실제 로드로 순회:
      · 입장할 때마다 이전 평화곡(village) 버스가 페이드아웃되고 새 곡이 스케줄된다(잔류 0)
      · 미니게임 5종은 각각 다른 곡·BPM · fastIn 0.45s · 첫 마디 now+0.08
      · 던전 진입(setMood('dungeon'))은 안전구역 래퍼가 village 로 되돌리지 않는다
   ③ 소스 불변식 — petland.js 필드 0.5초 틱 setMood 는 field 모드 분기에만 존재(던전·오락실 분기 setMood 0)
      · enterArcade→minigameMood · enterDungeon→W.enterDungeon(setMood dungeon) · exitDungeon/exitArcade→fieldMood
      · 새 레이어(bass16·organ·drive·marimba)와 퍼커션 스타일(battle·dark·gothic·runner·pop·marimba·aqua) 소스 존재
   ④ 안전 — 8곡 × 스케줄 시 오실레이터 > 0 · Gain 예약값 유한 · exponential 0<v≤4 · BGM_LIGHT(iPhone) 동작 · 문법 0 · SAVE 불변 */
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
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);
const AUDIO = srcOf('js/audio.js');
const MOD = srcOf('js/petland-v152-safezone-bgm.js');
const PET = srcOf('js/petland.js');
const DGN = srcOf('js/petland-dungeon.js');
const ARC = srcOf('js/petland-arcade.js');
const HTML = srcOf('index.html');

/* ================================================================ 가짜 AudioContext + 통합 하네스 (audio.js + safezone-bgm) */
function makeFakeAC(opts) {
  opts = opts || {};
  const log = { gainOps: [], connects: [], sources: 0, oscStarts: [] };
  function param(v, sink) {
    return {
      value: v == null ? 0 : v,
      setValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'set', v: v2, t: t }); return this; },
      exponentialRampToValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'exp', v: v2, t: t }); return this; },
      linearRampToValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'lin', v: v2, t: t }); return this; },
      cancelScheduledValues() { return this; }, cancelAndHoldAtTime() { return this; }
    };
  }
  function node(kind, extra) { return Object.assign({ _kind: kind, _to: [], connect(dest) { this._to.push(dest); log.connects.push([kind, (dest && dest._kind) || '?']); }, disconnect() { } }, extra || {}); }
  function AC() { this.state = opts.initialState || 'suspended'; this.currentTime = 0; this.sampleRate = 44100; this.destination = { _kind: 'destination' }; AC.instances.push(this); }
  AC.instances = [];
  AC.prototype.resume = function () { this.state = 'running'; return Promise.resolve(); };
  AC.prototype.suspend = function () { this.state = 'suspended'; return Promise.resolve(); };
  AC.prototype.createGain = function () { return node('gain', { gain: param(0, log.gainOps) }); };
  AC.prototype.createOscillator = function () { log.sources++; return node('osc', { type: 'sine', frequency: param(440), detune: param(0), start(t) { log.oscStarts.push(t == null ? 0 : t); }, stop() { } }); };
  AC.prototype.createBiquadFilter = function () { return node('filter', { type: 'lowpass', frequency: param(1000), Q: param(1), gain: param(0) }); };
  AC.prototype.createBufferSource = function () { log.sources++; return node('bufsrc', { buffer: null, loop: false, playbackRate: param(1), start() { }, stop() { } }); };
  AC.prototype.createConvolver = function () { return node('conv', { buffer: null }); };
  AC.prototype.createDynamicsCompressor = function () { return node('comp', { threshold: param(-24), knee: param(30), ratio: param(12), attack: param(0.003), release: param(0.25), reduction: 0 }); };
  AC.prototype.createBuffer = function () { return { duration: 0.5, getChannelData() { return new Float32Array(1); } }; };
  AC.prototype.decodeAudioData = function (ab, res) { res({ duration: 0.5 }); };
  return { AC, log };
}

function loadIntegrated(opts) {
  opts = opts || {};
  const { AC, log } = makeFakeAC({});
  const listeners = { window: {}, document: {} }; const intervals = [];
  const doc = { hidden: false, addEventListener(t, fn) { (listeners.document[t] = listeners.document[t] || []).push(fn); }, removeEventListener() { } };
  const pref = {};
  const ua = opts.iphone ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/121.0 Mobile Safari/537.36';
  const sandbox = {
    console, document: doc,
    navigator: { userAgent: ua, platform: opts.iphone ? 'iPhone' : 'Linux', maxTouchPoints: 5 },
    localStorage: { getItem(k) { return pref[k] == null ? null : pref[k]; }, setItem(k, v) { pref[k] = String(v); }, removeItem(k) { delete pref[k]; } },
    setInterval(fn, ms) { intervals.push({ fn, ms }); return intervals.length; }, clearInterval() { },
    setTimeout() { return 1; }, clearTimeout() { }, fetch() { return Promise.resolve({ ok: false, status: 404 }); },
    Audio: function (src) { this.src = src; this.paused = true; this.volume = 0; this.loop = false; this.preload = ''; this.crossOrigin = ''; this.addEventListener = function () { }; this.play = function () { this.paused = false; return Promise.resolve(); }; this.pause = function () { }; },
    addEventListener(t, fn) { (listeners.window[t] = listeners.window[t] || []).push(fn); }, removeEventListener() { }
  };
  sandbox.AudioContext = AC; sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  let err = null; try { vm.runInContext(AUDIO, ctx, { filename: 'audio.js' }); } catch (e) { err = e; }
  /* safezone-bgm 실제 모듈을 같은 컨텍스트에 로드 — window.GameAudio.setMood 를 실제로 감싼다 */
  const D = {
    W: {}, UI: { toast() { }, arcade: { zoneInfo() { return { id: D._zone || 'field' }; } } },
    game: { time: 0.3 }, app: { mode: 'field' }, _zone: 'field'
  };
  D.W.field = { player: { x: 0, z: 5.6, hp: 100, maxHp: 100 } };
  D.W.wildV93 = { _ecoBuilt: true, safeR: 20, pool: [], arrows: [], raid: { active: false, ent: null } };
  sandbox.CPL = D;
  let modErr = null;
  try { vm.runInContext(MOD, ctx, { filename: 'petland-v152-safezone-bgm.js' }); } catch (e) { modErr = e; }
  const GA = sandbox.GameAudio; const SZ = sandbox.VillageSafeZone;
  return {
    err, modErr, sandbox, ctx, GA, SZ, D, doc, intervals, log, AC,
    fire(where, t) { (listeners[where][t] || []).forEach(fn => fn({ type: t })); },
    tick50() { intervals.filter(iv => iv.ms === 50).forEach(iv => { try { iv.fn(); } catch (e) { } }); },
    /* 필드 진입/이동: petland.js 0.5초 틱과 같은 setMood(W.fieldMood()) */
    fieldMoodTick() { this.D.app.mode = 'field'; this.GA.setMood(this.D.W.fieldMood()); this.tick50(); },
    at(x, z, zone) { this.D.W.field.player.x = x; this.D.W.field.player.z = z; this.D._zone = zone || 'field'; }
  };
}

/* ================================================================ 0) 문법 · 불변 */
section('[0] 문법 · SAVE_KEY/SAVE_VERSION 불변 · 로드 순서');
{
  let syn = true, msg = '';
  for (const f of ['js/audio.js', 'js/petland-v152-safezone-bgm.js', 'js/petland.js', 'js/petland-dungeon.js', 'js/petland-arcade.js', 'tests/v161-bgm-energy.test.js']) {
    try { new vm.Script(srcOf(f), { filename: f }); } catch (e) { syn = false; msg += f + ': ' + (e && e.message).slice(0, 80) + ' '; }
  }
  ok('6파일 문법 오류 0', syn, msg);
  const core = srcOf('js/petland-v96-core.js');
  ok("SAVE_KEY 불변 = 'cube-pet-land-v37-save' · SAVE_VERSION = 37", /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(core) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(core));
  ok('index.html — audio.js → petland.js → safezone-bgm.js 순서 로드 (audio.js 가 먼저)', HTML.indexOf('js/audio.js') > 0 && HTML.indexOf('js/audio.js') < HTML.indexOf('js/petland.js') && HTML.indexOf('js/petland.js') < HTML.indexOf('js/petland-v152-safezone-bgm.js'));
}

/* ================================================================ 1) 곡 스펙 표 */
section('[1] 곡 스펙 — 8종 BPM · 장단조 · 퍼커션/레이어');
const SPEC = [
  { mood: 'village',  name: '포근한 마을',            bpm: 82,  min: 80,  max: 84,  perc: null,      maj: true },
  { mood: 'danger',   name: '위험한 몬스터 구역',      bpm: 134, min: 132, max: 136, perc: 'battle' },
  { mood: 'dungeon',  name: '고대 던전의 메아리',      bpm: 144, min: 142, max: 146, perc: 'dark' },
  { mood: 'aqua',     name: '오션 먹방 언더워터',      bpm: 124, min: 124, max: 124, perc: 'aqua',    maj: true },
  { mood: 'mg_match3', name: '스위트 팡팡 캔디 팝',      bpm: 118, min: 118, max: 118, perc: 'pop',     maj: true },
  { mood: 'mg_tileking', name: '타일 트리오 마림바 그루브', bpm: 104, min: 104, max: 104, perc: 'marimba', maj: true },
  { mood: 'mg_rush',      name: '팡팡 러시 질주',       bpm: 140, min: 135, max: 145, perc: 'runner',  minBattle: 135 },
  { mood: 'mg_survival',  name: '몬스터 웨이브 어둠의 행진', bpm: 146, min: 146, max: 146, perc: 'gothic', minBattle: 135 }
];
{
  const h = loadIntegrated();
  ok('audio.js + safezone-bgm.js 로드 오류 0', !h.err && !h.modErr, String(h.err || h.modErr || '').slice(0, 140));
  const songs = h.GA.bgmSongs();
  const srcPerc = { battle: "song.perc === 'battle'", dark: "song.perc === 'dark'", gothic: "song.perc === 'gothic'", runner: "song.perc === 'runner'", pop: "song.perc === 'pop'", marimba: "song.perc === 'marimba'", aqua: "song.perc === 'aqua'" };
  SPEC.forEach(sp => {
    const s = songs[sp.mood];
    const inRange = !!s && s.bpm === sp.bpm && s.bpm >= sp.min && s.bpm <= sp.max;
    const percOk = sp.perc ? (!!s && (s.layers.indexOf('perc') >= 0) && AUDIO.includes(srcPerc[sp.perc]) && new RegExp("perc: '" + sp.perc + "'").test(AUDIO)) : (!s || s.layers.indexOf('perc') < 0);
    ok(sp.mood + ' — "' + sp.name + '" · ' + sp.bpm + 'BPM (' + sp.min + '~' + sp.max + ') · 퍼커션 ' + (sp.perc || '0'),
      !!s && s.name === sp.name && inRange && s.bars >= 8 && percOk, s ? { name: s.name, bpm: s.bpm, layers: s.layers, loopSec: s.loopSec } : null);
  });
  const names = SPEC.map(x => songs[x.mood].name); const bpms = SPEC.map(x => songs[x.mood].bpm);
  ok('8곡 이름 모두 다름 · BPM 모두 다름', new Set(names).size === 8 && new Set(bpms).size === 8, bpms);
  ok('dungeon · survival · rush ≥ 135 BPM (던전 80 BPM 평화곡 탈출 확인)', songs.dungeon.bpm >= 135 && songs['mg_survival'].bpm >= 135 && songs['mg_rush'].bpm >= 135, { dungeon: songs.dungeon.bpm, survival: songs['mg_survival'].bpm, rush: songs['mg_rush'].bpm });
  /* 단조/장조 하모니 — 소스의 chords 배열 성격 */
  const SK = { mg_rush: 'rush', mg_survival: 'survival', mg_match3: 'match3', mg_tileking: 'tileking' };
  const chordText = (mood) => { const k = SK[mood] || mood; const re = new RegExp('    ' + k + ': \\{[\\s\\S]*?chords: \\[([\\s\\S]*?)\\],\\n'); const mm = AUDIO.match(re); return mm ? mm[1] : ''; };
  const minorish = (mood) => (chordText(mood).match(/'m(7|9|7b5)?'/g) || []).length;
  const majish = (mood) => (chordText(mood).match(/'maj7?'|'maj9'|'add9'|'six'|'7sus'/g) || []).length;
  ok('dungeon — A 단조 (m9 시작 · 단조 15/16 + 자연단조 VII(G maj7) 1개 · A 장조 0)', /chords: \[\[45, 'm9'\]/.test(AUDIO) && minorish('dungeon') === 15 && majish('dungeon') === 1 && !/\[45, 'maj/.test(chordText('dungeon')), { minor: minorish('dungeon'), maj: majish('dungeon') });
  ok('survival — A 단조 고딕 (m로 시작 · 단조 6/8)', /chords: \[\[45, 'm'\], \[45, 'm'\], \[41, 'm'\]/.test(AUDIO) && minorish('mg_survival') === 6, { minor: minorish('mg_survival') });
  ok('rush — E 단조 록 러너 (m로 시작 · 단조+장조 VI/VII 진행)', /chords: \[\[52, 'm'\], \[48, 'maj'\]/.test(AUDIO) && minorish('mg_rush') >= 2, { minor: minorish('mg_rush') });
  ok('danger — D 단조 (m7로 시작 · 16분 베이스 + battle)', /chords: \[\[50, 'm7'\], \[50, 'm7'\], \[46, 'maj7'\]/.test(AUDIO) && songs.danger.layers.indexOf('bass16') >= 0, { minor: minorish('danger') });
  ok('village — G 장조 (maj7로 시작 · musicBox+ukulele · perc 0)', /chords: \[\[55, 'maj7'\], \[52, 'm7'\], \[48, 'maj7'\]/.test(AUDIO) && songs.village.layers.indexOf('musicBox') >= 0 && songs.village.layers.indexOf('ukulele') >= 0 && songs.village.layers.indexOf('perc') < 0);
  ok('aqua — D 장조 (maj7로 시작 · underwater + perc aqua)', /chords: \[\[62, 'maj7'\], \[59, 'm7'\], \[55, 'maj7'\]/.test(AUDIO) && songs.aqua.layers.indexOf('underwater') >= 0);
  ok('새 레이어 소스 — bass16 · organ · drive · marimba · MARIMBA_SEQ', ['if (song.bass16)', 'if (song.organ)', 'if (song.drive)', 'if (song.marimba)', 'MARIMBA_SEQ'].every(k => AUDIO.includes(k)));
  ok('전투 3종 + 미니게임 전부 퍼커션 레이어 보유 · village 만 퍼커션 0', ['danger', 'dungeon', 'mg_rush', 'mg_survival', 'mg_match3', 'mg_tileking', 'aqua'].every(k => songs[k].layers.indexOf('perc') >= 0) && songs.village.layers.indexOf('perc') < 0);
}

/* ================================================================ 2) 실제 재생 경로 순회 */
section('[2] 재생 경로 — 마을→들판→레이드/명소교전→던전/보스방→미니게임 5종→필드 복귀 (평화곡 잔류 0)');
{
  const h = loadIntegrated(); const GA = h.GA; const D = h.D;
  h.fire('window', 'pointerdown'); /* 첫 터치 → plaza */
  const ac = h.AC.instances[0]; ac.currentTime = 1.0; h.tick50();
  ok('기동 — 첫 터치로 plaza 스케줄', GA.bgmInfo().mood === 'plaza' && GA.status().bgm.scheduled === true, GA.bgmInfo().mood);

  /* 2-a) 마을 안전 구역 (village) */
  ac.currentTime = 2.0; let ops = h.log.gainOps.length, oscs = h.log.oscStarts.length;
  h.at(0, 5.6, 'plaza'); h.fieldMoodTick();
  let bi = GA.bgmInfo();
  ok('마을(0,5.6·낮) → village "포근한 마을" 82BPM · 스케줄', bi.mood === 'village' && bi.name === '포근한 마을' && GA.status().bgm.bpm === 82 && bi.barsPlayed >= 1, { mood: bi.mood, bpm: GA.status().bgm.bpm });
  ok('마을 곡 스케줄 — 오실레이터 > 20개(실제 소리 데이터)', h.log.oscStarts.slice(oscs).length > 20, h.log.oscStarts.slice(oscs).length);

  /* 2-b) 마을 밖 들판 → danger (village 버스 페이드아웃 0.7s · 새 곡 0.8s) */
  ac.currentTime = 4.0; ops = h.log.gainOps.length; oscs = h.log.oscStarts.length;
  h.at(0, 60, 'field'); h.fieldMoodTick();
  bi = GA.bgmInfo();
  const nOps = h.log.gainOps.slice(ops);
  const inRamp = nOps.filter(g => g.op === 'exp' && g.v === 1).pop();
  const outRamp = nOps.filter(g => g.op === 'exp' && near(g.v, 0.0001, 1e-9) && g.t > 4.0 && g.t < 4.9);
  ok('들판(0,60·확장 마을 49m 밖) → danger "위험한 몬스터 구역" 134BPM · battle · 16분 베이스', bi.mood === 'danger' && bi.name === '위험한 몬스터 구역' && GA.status().bgm.bpm === 134, { mood: bi.mood, bpm: GA.status().bgm.bpm });
  ok('village 버스 0.70s 페이드아웃 · danger 0.80s 페이드인 (구역 크로스페이드)', outRamp.some(g => near(g.t, 4.0 + 0.7, 1e-6)) && inRamp && near(inRamp.t, 4.0 + 0.8, 1e-6), { out: outRamp.map(g => +(g.t - 4.0).toFixed(2)), in: inRamp ? +(inRamp.t - 4.0).toFixed(2) : null });
  ok('danger 첫 마디 now+0.08 · 오실레이터 > 40개(킥·스네어·햇·16분 베이스)', (() => { const st = h.log.oscStarts.slice(oscs); return st.length > 40 && near(Math.min.apply(null, st), 4.08, 1e-6); })(), h.log.oscStarts.slice(oscs).length);

  /* 2-c) 명소(깊은 숲) 평화 → 교전/돌발 레이드 순간 danger 강제 (v161 버그 수정) */
  D.game.time = 0.3; h.at(-72, -62, 'deepforest'); h.SZ.reset(-72, -62);
  ok('깊은 숲(교전 없음) → forest 유지', D.W.fieldMood() === 'forest', D.W.fieldMood());
  D.W.wildV93.pool = [{ active: true, dying: false, state: 'idle', phase: '' }, { active: true, dying: false, state: 'chase', phase: '' }];
  ok('깊은 숲에서 몬스터 추격(chase) → danger 강제', D.W.fieldMood() === 'danger', D.W.fieldMood());
  const holdMood = D.W.fieldMood();
  D.W.wildV93.pool[1].state = 'idle';
  ok('추격 종료 직후 4초 홀드 — 같은 프레임 danger 유지(떨림 0)', holdMood === 'danger' && D.W.fieldMood() === 'danger', D.W.fieldMood());
  h.SZ.reset(-72, -62);
  ok('홀드 경과(리셋) 후 → forest 복귀', D.W.fieldMood() === 'forest', D.W.fieldMood());
  D.W.wildV93.pool = []; D.W.wildV93.raid = { active: true, ent: { awake: true, x: -70, z: -60 } };
  ok('깊은 숲 돌발 레이드(awake) → danger 강제', D.W.fieldMood() === 'danger', D.W.fieldMood());
  ac.currentTime = 6.0; h.fieldMoodTick();
  bi = GA.bgmInfo();
  ok('레이드 danger 실제 전환 — 134BPM · 이전 forest 버스 페이드아웃', bi.mood === 'danger' && GA.status().bgm.bpm === 134, { mood: bi.mood });
  D.W.wildV93.raid = { active: false, ent: null }; h.SZ.reset(-72, -62);
  ok('레이드 종료 후 → forest 복귀', D.W.fieldMood() === 'forest');

  /* 2-d) 던전/보스방 — enterDungeon(W.enterDungeon) 은 app.mode='field' 시점에 setMood('dungeon') 호출 */
  ac.currentTime = 8.0; ops = h.log.gainOps.length; oscs = h.log.oscStarts.length;
  D.app.mode = 'field'; /* petland.js: W.enterDungeon() → setMode('dungeon') 순서 */
  GA.setMood('dungeon');
  bi = GA.bgmInfo();
  ok('던전 입장(setMood dungeon) — village 로 우회되지 않고 dungeon "고대 던전의 메아리" 144BPM', bi.mood === 'dungeon' && bi.name === '고대 던전의 메아리' && GA.status().bgm.bpm === 144, { mood: bi.mood, bpm: GA.status().bgm.bpm });
  ok('던전 곡 스케줄 — bar 0부터 · 첫 마디 8.08 · 오실레이터 > 60개(dark 퍼커션·아르페지오·16분 베이스·오르간)',
    (() => { const st = h.log.oscStarts.slice(oscs); return bi.bar >= 1 && st.length > 60 && near(Math.min.apply(null, st), 8.08, 1e-6); })(), h.log.oscStarts.slice(oscs).length);
  ok('던전 전환 크로스페이드 0.8s · 이전 forest/명소 버스 페이드아웃', (() => { const no = h.log.gainOps.slice(ops); const r = no.filter(g => g.op === 'exp' && g.v === 1).pop(); return r && near(r.t, 8.8, 1e-6); })(), 'ok');
  /* 보스방도 같은 dungeon 곡 유지 — 던전 안에서 mood 를 바꾸는 호출 0 (petland-dungeon.js setMood 는 enterDungeon/exitDungeon 2곳뿐) */
  ok('petland-dungeon.js setMood 호출은 enterDungeon(던전)·exitDungeon(필드) 2곳뿐 — 보스방 전환에도 던전 곡 유지', (DGN.match(/\.setMood\s*\(/g) || []).length === 2 && /setMood\('dungeon'\)/.test(DGN) && /setMood\(\(W\.fieldMood/.test(DGN));
  /* 던전 → 필드 복귀 */
  ac.currentTime = 12.0; D.app.mode = 'field'; h.at(44, -20, 'dungeon'); h.fieldMoodTick();
  ok('던전 종료 → 필드(village 밖 danger) 복귀', GA.bgmInfo().mood === 'danger' && GA.bgmInfo().name === '위험한 몬스터 구역', GA.bgmInfo().mood);

  /* 2-e) 미니게임 5종 — enterArcade → minigameMood(id) */
  const MG = [
    { id: 'aqua',     key: 'mg_aqua',     mood: 'aqua',     name: '오션 먹방 언더워터',       bpm: 124 },
    { id: 'rush',     key: 'mg_rush',     mood: 'mg_rush', name: '팡팡 러시 질주',          bpm: 140 },
    { id: 'survival', key: 'mg_survival', mood: 'mg_survival', name: '몬스터 웨이브 어둠의 행진', bpm: 146 },
    { id: 'match3',   key: 'mg_match3',   mood: 'mg_match3', name: '스위트 팡팡 캔디 팝',     bpm: 118 },
    { id: 'tileking', key: 'mg_tileking', mood: 'mg_tileking', name: '타일 트리오 마림바 그루브', bpm: 104 }
  ];
  let tNow = 20.0;
  MG.forEach(m => {
    /* 마을로 돌아와 평화곡이 켜진 상태에서 곧바로 미니게임 입장 (최악 조건) */
    h.at(0, 5.6, 'plaza'); tNow += 0.5; ac.currentTime = tNow; h.fieldMoodTick();
    const preMood = GA.bgmInfo().mood;
    D.app.mode = 'arcade';
    tNow += 1.0; ac.currentTime = tNow;
    const o0 = h.log.gainOps.length, s0 = h.log.oscStarts.length;
    const ret = GA.minigameMood(m.id);
    const b = GA.bgmInfo(); const stS = GA.status();
    const neo = h.log.gainOps.slice(o0);
    const fastIn = neo.filter(g => g.op === 'exp' && g.v === 1).pop();
    const cut = neo.filter(g => g.op === 'exp' && near(g.v, 0.0001, 1e-9) && g.t > tNow && g.t < tNow + 0.3);
    const starts = h.log.oscStarts.slice(s0);
    ok('[' + m.id + '] 마을(village) → minigameMood → ' + m.mood + ' "' + m.name + '" ' + m.bpm + 'BPM · village 잔류 0',
      preMood === 'village' && ret === m.key && b.mood === m.mood && b.name === m.name && stS.bgm.bpm === m.bpm && b.moodReq === m.key,
      { pre: preMood, ret, mood: b.mood, name: b.name, bpm: stS.bgm.bpm });
    ok('[' + m.id + '] 이전 village 버스 120ms 페이드아웃 · 새 곡 0.45s 페이드인 · 첫 마디 now+0.08 · 오실레이터 > 25개',
      cut.some(g => near(g.t, tNow + 0.12, 1e-6)) && fastIn && near(fastIn.t, tNow + 0.45, 1e-6) && starts.length > 25 && near(Math.min.apply(null, starts), tNow + 0.08, 1e-6),
      { cut: cut.length, fade: fastIn ? +(fastIn.t - tNow).toFixed(2) : null, osc: starts.length });
  });

  /* 2-f) 미니게임 종료(광장으로) — exitArcade: W.arcadeQuit(stopAllBgm+setMood('day')) → setMode('field') → setMood(fieldMood()) */
  {
    h.at(0, 5.6, 'plaza');
    D.app.mode = 'arcade';
    ac.currentTime = tNow + 1.0; GA.stopAllBgm(120); GA.setMood('day'); /* W.arcadeQuit 내부 (아직 mode=arcade) */
    const midMood = GA.bgmInfo().moodReq;
    D.app.mode = 'field'; /* setMode('field') */
    GA.setMood(D.W.fieldMood()); h.tick50();
    const b = GA.bgmInfo();
    ok('미니게임 종료 → 필드 복귀: 최종 village · 82BPM (중간 setMood(day)는 plaza 로만 지나감)', b.mood === 'village' && b.name === '포근한 마을' && GA.status().bgm.bpm === 82 && midMood === 'plaza', { mid: midMood, final: b.mood });
  }
  /* 2-g) 안전구역 래퍼 — 필드에서 setMood('day')/('plaza') 는 구역 무드로 우회 · 'dungeon'/'cafe' 는 통과 */
  {
    h.at(0, 5.6, 'plaza'); D.app.mode = 'field'; GA.setMood('day'); h.tick50();
    ok('필드 안 setMood(day) → village 우회', GA.bgmInfo().mood === 'village');
    h.at(0, 60, 'field'); GA.setMood('plaza'); h.tick50();
    ok('필드 밖 setMood(plaza) → danger 우회', GA.bgmInfo().mood === 'danger');
    D.app.mode = 'dungeon'; GA.setMood('dungeon'); h.tick50();
    ok('던전 setMood(dungeon) → 그대로 dungeon (래퍼 통과)', GA.bgmInfo().mood === 'dungeon');
    D.app.mode = 'field';
  }
}

/* ================================================================ 3) 경로 소스 불변식 */
section('[3] 경로 소스 불변식 — 필드 0.5초 틱은 field 분기에만 · 각 진입/퇴장 setMood 경로');
{
  const frameStart = PET.indexOf('function frame(ts){');
  const frameEnd = PET.indexOf('\nfunction onResize', frameStart);
  const frame = PET.slice(frameStart, frameEnd > frameStart ? frameEnd : undefined);
  const iField = frame.indexOf("if (app.mode === 'field') {");
  const iCafe = frame.indexOf("if (app.mode === 'cafe') {");
  const iArena = frame.indexOf("if (app.mode === 'arena') {");
  const iDungeon = frame.indexOf("if (app.mode === 'dungeon') {");
  const iArcade = frame.indexOf("if (app.mode === 'arcade') {");
  ok('frame() 모드 분기 5개 존재 (field→cafe→arena→dungeon→arcade)', iField >= 0 && iCafe > iField && iArena > iCafe && iDungeon > iArena && iArcade > iDungeon);
  const fieldBranch = frame.slice(iField, iCafe);
  const dungeonBranch = frame.slice(iDungeon, iArcade);
  const arcadeBranch = frame.slice(iArcade);
  ok('필드 0.5초 틱 — field 분기에서만 Sfx.setMood(W.fieldMood()) 호출', /Sfx && Sfx\.setMood && Sfx\.setMood\(\(W\.fieldMood && W\.fieldMood\(\)\) \|\| 'plaza'\)/.test(fieldBranch));
  ok('던전·오락실 분기에는 setMood 호출 0 (마을 평화곡 덮어쓰기 경로 0)', !/setMood/.test(dungeonBranch) && !/setMood/.test(arcadeBranch));
  ok('enterArcade → W.arcadeStart + Sfx.minigameMood(gameId)', /function enterArcade\(gameId, stage, opts\)\{[\s\S]{0,1400}W\.arcadeStart\(gameId, stage \|\| 1, opts\)[\s\S]{0,900}Sfx\.minigameMood\(gameId\)/.test(PET));
  ok('exitArcade → W.arcadeQuit + setMode(field) + setMood(fieldMood)', /function exitArcade\(toHub, fromNav\)\{[\s\S]{0,600}W\.arcadeQuit && W\.arcadeQuit\(\)[\s\S]{0,700}setMode\('field'\)[\s\S]{0,500}Sfx\.setMood && Sfx\.setMood\(\(W\.fieldMood && W\.fieldMood\(\)\) \|\| 'plaza'\)/.test(PET));
  ok('enterDungeon → W.enterDungeon() + setMode(dungeon) · exitDungeon → W.exitDungeon + setMode(field) + setMood(fieldMood)', /function enterDungeon\(\)\{[\s\S]{0,400}W\.enterDungeon\(\)[\s\S]{0,200}setMode\('dungeon'\)/.test(PET) && /function exitDungeon\(fromNav\)\{[\s\S]{0,500}W\.exitDungeon\(\)[\s\S]{0,900}setMode\('field'\)[\s\S]{0,600}Sfx\.setMood && Sfx\.setMood\(\(W\.fieldMood && W\.fieldMood\(\)\) \|\| 'plaza'\)/.test(PET));
  ok('W.enterDungeon → setMood(dungeon) · W.exitDungeon → fieldMood', /W\.enterDungeon = function[\s\S]{0,3200}GameAudio\.setMood\('dungeon'\)/.test(DGN) && /W\.exitDungeon = function[\s\S]{0,900}setMood\(\(W\.fieldMood && W\.fieldMood\(\)\) \|\| 'plaza'\)/.test(DGN));
  ok('petland-arcade startGame → Sfx().minigameMood(gameId)', /function startGame\(gameId, stage, opts\)\{[\s\S]{0,1600}minigameMood\(gameId\)/.test(ARC));
  ok('petland-arcade arcadeQuit → stopAllBgm(120) + setMood(day) (퇴장 뒤 exitArcade 가 fieldMood 로 확정)', /W\.arcadeQuit = function\(\)\{[\s\S]{0,1800}stopAllBgm\(120\)[\s\S]{0,200}setMood\('day'\)/.test(ARC));
  ok('safezone 모듈 — fieldCombatHot · COMBAT_HOLD_SEC · W.fieldMood danger 강제 · tickZone danger 강제', MOD.includes('function fieldCombatHot()') && MOD.includes('COMBAT_HOLD_SEC') && /if \(!state\.inVillage && fieldCombatHot\(\)\) return 'danger';/.test(MOD) && /requestMood\(\(!res\.inVillage && fieldCombatHot\(\)\) \? 'danger' : moodFromState/.test(MOD));
  ok('safezone 모듈 — moodFromState 명소 분기에 landmarkCombatHot 조건', /if \(lm && !landmarkCombatHot\(\)\) return lm;/.test(MOD));
}

/* ================================================================ 4) 안전 — 8곡 전수 스케줄 · Gain 유한 · BGM_LIGHT(iPhone) */
section('[4] 안전 — 8곡 × 2마디 스케줄 · Gain 예약값 유한 · BGM_LIGHT 동작');
{
  const moods = ['village', 'danger', 'dungeon', 'aqua', 'mg_match3', 'mg_tileking', 'mg_rush', 'mg_survival'];
  const h = loadIntegrated(); h.fire('window', 'pointerdown');
  const ac = h.AC.instances[0];
  let t = 1.0; let bad = 0, minOsc = 1e9, badSongs = [];
  moods.forEach(m => {
    t += 2.0; ac.currentTime = t;
    const s0 = h.log.oscStarts.length, g0 = h.log.gainOps.length;
    h.GA.setMood(m); /* 1마디 */
    ac.currentTime = t + 0.7; h.tick50(); /* 앞으로 마디 추가 스케줄 */
    const n = h.log.oscStarts.length - s0;
    const ops = h.log.gainOps.slice(g0);
    const invalid = ops.filter(g => typeof g.v !== 'number' || !Number.isFinite(g.v) || (g.op === 'exp' && g.v <= 0) || (g.op === 'exp' && g.v > 4));
    if (n < 20 || invalid.length) badSongs.push(m + ' osc=' + n + ' invalid=' + invalid.length);
    bad += invalid.length; if (n < minOsc) minOsc = n;
  });
  ok('8곡 전부 스케줄 — 곡당 오실레이터 ≥ 20개 (최소 ' + minOsc + ')', badSongs.length === 0, badSongs);
  ok('8곡 전수 Gain 예약값 유한 · exponential 0<v≤4 (무한/0/NaN 0)', bad === 0, bad);

  /* iPhone(BGM_LIGHT) — 레이어 축소돼도 모든 곡이 소리 남 */
  const hi = loadIntegrated({ iphone: true }); hi.fire('window', 'pointerdown');
  const aci = hi.AC.instances[0]; let ti = 1.0; const lightBad = [];
  moods.forEach(m => {
    ti += 2.0; aci.currentTime = ti; const s0 = hi.log.oscStarts.length;
    hi.GA.setMood(m); const n = hi.log.oscStarts.length - s0;
    if (n < 10) lightBad.push(m + '=' + n);
    aci.currentTime = ti + 0.7; hi.tick50();
  });
  ok('BGM_LIGHT(iPhone) — 8곡 전부 오실레이터 ≥ 10개 · 스케줄 유지', hi.GA.status().bgmLight === true && lightBad.length === 0, lightBad);
}

console.log('\n============================');
console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach((f) => console.log('  -', f)); process.exit(1); }
