/* 🔊 v152 병렬 8 — 전 게임 효과음(SFX) 재미·손맛 고도화 엔진 (window.SfxJuice)
   · 기존 js/audio.js · index.html 무접촉! 독립 확장 모듈.
   · GameAudio 의 WebAudio AudioContext 를 그대로 재사용(자체 AudioContext 생성 0 → 없으면 무해 no-op, 예외 0).
   · 뮤트/효과음 볼륨 슬라이더 100% 존중 · 스로틀(중복 폭주 방지) · 제스처 잠금(suspended) 안전.
   · 펜타토닉 콤보 피치 상승(C5→D5→E5→G5→A5→C6→D6→E6 · 1.8초 쉬면 0 리셋 · 상한 클램프)
   · 전투(hit/crit/bossHorn/bossKill/ultBoom) · 생활/미니게임(eggCrack/eggHatch/mergeOk/cafeServe/cafeFail/cafeBell/fishChomp/fishSplash/uiClick/uiTab/upgrade)
   · attach(): GameAudio.playSfx/sfx·CPL.V96.sfx/W.sfx 안전 래핑(기존 함수 유지 · 재귀 0 · try/catch) + 전역 이벤트(v152:sfx · cpl:combo · cpl:boss) 브릿지
*/
(function(){
'use strict';
var win = (typeof window !== 'undefined') ? window : ((typeof globalThis !== 'undefined') ? globalThis : {});
var VERSION = 152;

/* C 메이저 펜타토닉 1옥타브+ (C5→D5→E5→G5→A5→C6→D6→E6) — 연속 타격/매치/동전 피치 상승 */
var PENTA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
var COMBO_RESET_SEC = 1.8;

/* 중복 폭주 방지 최소 간격(초) */
var GAP = {
  combo: 0.022, match: 0.025, coinStreak: 0.03,
  hit: 0.035, crit: 0.055, bossHorn: 0.7, bossKill: 0.5, ultBoom: 0.3,
  eggCrack: 0.03, eggHatch: 0.25, mergeOk: 0.045,
  cafeServe: 0.1, cafeFail: 0.1, cafeBell: 0.35,
  fishChomp: 0.035, fishSplash: 0.1,
  uiClick: 0.03, uiTab: 0.04, upgrade: 0.2
};
var SFX_NAMES = ['combo', 'match', 'coinStreak', 'hit', 'crit', 'bossHorn', 'bossKill', 'ultBoom',
  'eggCrack', 'eggHatch', 'mergeOk', 'cafeServe', 'cafeFail', 'cafeBell', 'fishChomp', 'fishSplash',
  'uiClick', 'uiTab', 'upgrade'];
var ALIAS = {
  coin: 'coinStreak', streak: 'coinStreak', pop: 'match', match3: 'match',
  boss: 'bossHorn', horn: 'bossHorn', bosshorn: 'bossHorn',
  kill: 'bossKill', bosskill: 'bossKill',
  ult: 'ultBoom', ultboom: 'ultBoom',
  egg: 'eggCrack', eggcrack: 'eggCrack', hatch: 'eggHatch', egghatch: 'eggHatch',
  merge: 'mergeOk', mergeok: 'mergeOk',
  serve: 'cafeServe', cafeserve: 'cafeServe', fail: 'cafeFail', cafefail: 'cafeFail',
  bell: 'cafeBell', cafebell: 'cafeBell',
  chomp: 'fishChomp', fishchomp: 'fishChomp', splash: 'fishSplash', fishsplash: 'fishSplash',
  click: 'uiClick', uiclick: 'uiClick', tab: 'uiTab', uitab: 'uiTab'
};

var stats = {
  plays: 0, errors: 0, osc: 0, noise: 0, events: 0,
  blocked: { noCtx: 0, mute: 0, volume: 0, suspended: 0, throttle: 0, hidden: 0 },
  byName: {}, last: null, lastFreqs: [], lastHitPitch: null
};
var _last = {};                       /* key -> ctx.currentTime 최근 발음 */
var _combo = { step: 0, at: -1e9 };
var _match = { step: 0, at: -1e9 };
var _coin  = { step: 0, at: -1e9 };
var _curFreqs = null;
var _api = null;

/* ---------------------------------------------------------------- AudioContext 재사용 (자체 생성 0) */
var _ctx = null;
var _ctxs = [];                       /* 모듈 로드 후 GameAudio 가 생성한 AudioContext 인스턴스 추적(생성자 훅) */
var _hookedCtors = [];
var _noiseBuf = null, _noiseCtx = null;

function recordCtx(inst){
  try {
    if (inst && typeof inst.createOscillator === 'function' && _ctxs.indexOf(inst) < 0) {
      _ctxs.push(inst);
      if (_ctxs.length > 6) _ctxs.shift();
    }
  } catch(e){}
}
function wrapCtor(Orig){
  if (!Orig || _hookedCtors.indexOf(Orig) >= 0) return Orig;
  try {
    _hookedCtors.push(Orig);
    if (typeof Proxy === 'function' && typeof Reflect === 'object' && typeof Reflect.construct === 'function') {
      return new Proxy(Orig, {
        construct: function(target, args){
          var inst = Reflect.construct(target, args);
          recordCtx(inst);
          return inst;
        }
      });
    }
  } catch(e){}
  return Orig;
}
function installCtxHook(){
  try {
    if (!win) return;
    var AC = win.AudioContext;
    if (AC && _hookedCtors.indexOf(AC) < 0) { var w1 = wrapCtor(AC); if (w1 !== AC) win.AudioContext = w1; }
    var WAC = win.webkitAudioContext;
    if (WAC && _hookedCtors.indexOf(WAC) < 0) { var w2 = wrapCtor(WAC); if (w2 !== WAC) win.webkitAudioContext = w2; }
  } catch(e){}
}
function getCtx(){
  try {
    if (_ctx && _ctx.state !== 'closed' && typeof _ctx.createOscillator === 'function') return _ctx;
    var c = null;
    /* 1) GameAudio 마스터 체인의 컴프레서/리미터 노드 → .context (AudioNode.context) */
    try { var comp = win.__v79Comp; if (comp && comp.context && typeof comp.context.createOscillator === 'function') c = comp.context; } catch(e){}
    try { if (!c) { var lim = win.__v135Limiter; if (lim && lim.context && typeof lim.context.createOscillator === 'function') c = lim.context; } } catch(e){}
    /* 2) GameAudio 가 직접 노출한 컨텍스트(있으면) */
    if (!c) {
      try {
        var GA = win.GameAudio;
        if (GA) {
          var cc = null;
          if (typeof GA.getContext === 'function') { try { cc = GA.getContext(); } catch(e){} }
          if (!cc && GA.ctx && typeof GA.ctx.createOscillator === 'function') cc = GA.ctx;
          if (!cc && GA._ctx && typeof GA._ctx.createOscillator === 'function') cc = GA._ctx;
          if (!cc && GA.audioCtx && typeof GA.audioCtx.createOscillator === 'function') cc = GA.audioCtx;
          if (cc && typeof cc.createOscillator === 'function') c = cc;
        }
      } catch(e){}
    }
    /* 3) 로드 이후 GameAudio 가 생성한 AudioContext 인스턴스(생성자 훅 추적) */
    if (!c) {
      for (var i = 0; i < _ctxs.length; i++) {
        var x = _ctxs[i];
        if (x && x.state !== 'closed' && typeof x.createOscillator === 'function') { c = x; break; }
      }
    }
    if (c) _ctx = c;
    return c || null;
  } catch(e){ return null; }
}
function outNode(ctx){
  /* GameAudio 마스터 체인(컴프레서→리미터→destination)이 같은 컨텍스트면 그쪽으로 합류 — 찌그러짐 0 */
  try {
    var comp = win.__v79Comp;
    if (comp && typeof comp.connect === 'function' && comp.context === ctx) return comp;
  } catch(e){}
  return ctx.destination;
}

/* ---------------------------------------------------------------- 뮤트/볼륨/가림 판정 (GameAudio 100% 존중) */
function isMuted(){
  try {
    var GA = win.GameAudio;
    if (GA) {
      if (typeof GA.isMuted === 'function') return !!GA.isMuted();
      if (typeof GA.status === 'function') { var s = GA.status(); if (s && typeof s.muted === 'boolean') return s.muted; }
    }
  } catch(e){}
  return false;
}
function sfxVol(){
  var v = 0.95;
  try {
    var GA = win.GameAudio;
    if (GA) {
      if (typeof GA.getVolumes === 'function') {
        var o = GA.getVolumes();
        if (o && typeof o.sfx === 'number' && isFinite(o.sfx)) v = o.sfx;
      } else if (typeof GA.status === 'function') {
        var s = GA.status();
        if (s && s.volumes && typeof s.volumes.sfx === 'number' && isFinite(s.volumes.sfx)) v = s.volumes.sfx;
      }
    }
  } catch(e){}
  if (!(v >= 0)) v = 0;
  if (v > 1) v = 1;
  return v;
}
function isHidden(){
  try { if (win.document && win.document.hidden) return true; } catch(e){}
  return false;
}

/* ---------------------------------------------------------------- 저수준 합성 헬퍼 (try/catch 0예외) */
function getNoiseBuf(ctx){
  try {
    if (_noiseBuf && _noiseCtx === ctx) return _noiseBuf;
    var sr = ctx.sampleRate || 44100;
    var len = Math.max(1, Math.floor(sr * 0.4));
    var buf = ctx.createBuffer(1, len, sr);
    try {
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch(e){}
    _noiseBuf = buf; _noiseCtx = ctx;
    return buf;
  } catch(e){ return null; }
}
function rampFreq(p, v, t){
  try { p.exponentialRampToValueAtTime(v, t); return; } catch(e){}
  try { p.linearRampToValueAtTime(v, t); return; } catch(e){}
  try { p.value = v; } catch(e){}
}
function tone(o){
  var ctx = getCtx(); if (!ctx) return false;
  var t = (ctx.currentTime || 0) + (o.delay || 0);
  var dur = Math.max(0.02, o.dur || 0.2);
  var att = Math.max(0.001, Math.min(o.attack || 0.004, dur * 0.6));
  var f = Math.max(20, Number(o.freq) || 440);
  var osc = ctx.createOscillator();
  var g = ctx.createGain();
  osc.type = o.type || 'sine';
  try { osc.frequency.setValueAtTime(f, t); } catch(e){}
  if (o.to && o.to !== f) rampFreq(osc.frequency, Math.max(20, o.to), t + dur);
  var last = osc;
  if (o.cutoff) {
    var flt = ctx.createBiquadFilter();
    flt.type = o.filterType || 'lowpass';
    try { flt.frequency.setValueAtTime(Math.max(20, o.cutoff), t); } catch(e){}
    if (o.q != null && flt.Q) { try { flt.Q.setValueAtTime(o.q, t); } catch(e){} }
    osc.connect(flt); last = flt;
  }
  var v = Math.max(0.0001, (o.vol == null ? 0.1 : o.vol) * sfxVol());
  try {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  } catch(e){ try { g.gain.value = v; } catch(e2){} }
  last.connect(g); g.connect(outNode(ctx));
  osc.start(t); osc.stop(t + dur + 0.03);
  stats.osc++;
  if (_curFreqs) _curFreqs.push(f);
  return true;
}
function noise(o){
  var ctx = getCtx(); if (!ctx) return false;
  var t = (ctx.currentTime || 0) + (o.delay || 0);
  var dur = Math.max(0.012, o.dur || 0.1);
  var att = Math.max(0.001, Math.min(o.attack || 0.003, dur * 0.6));
  var f0 = Math.max(20, o.f0 || 1800);
  var src = ctx.createBufferSource();
  try { var buf = getNoiseBuf(ctx); if (buf) { src.buffer = buf; src.loop = true; } } catch(e){}
  try { if (src.playbackRate && src.playbackRate.setValueAtTime) src.playbackRate.setValueAtTime(o.rate || 1, t); } catch(e){}
  var flt = ctx.createBiquadFilter();
  flt.type = o.type || 'bandpass';
  try { flt.frequency.setValueAtTime(f0, t); } catch(e){}
  if (o.f1 && o.f1 !== f0) rampFreq(flt.frequency, Math.max(20, o.f1), t + dur);
  if (o.q != null && flt.Q) { try { flt.Q.setValueAtTime(o.q, t); } catch(e){} }
  var g = ctx.createGain();
  var v = Math.max(0.0001, (o.vol == null ? 0.1 : o.vol) * sfxVol());
  try {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  } catch(e){ try { g.gain.value = v; } catch(e2){} }
  src.connect(flt); flt.connect(g); g.connect(outNode(ctx));
  src.start(t); src.stop(t + dur + 0.02);
  stats.noise++;
  return true;
}
/* 저음 펀치(사인 서브) + 중역 어택(밴드패스 노이즈) — 얇은 비프 대신 3층 바디 */
function punch(freq, to, vol, dur, mid){
  tone({ freq: freq, to: to, type: 'sine', cutoff: 900, dur: dur, vol: vol, attack: 0.002 });
  if (mid) noise({ type: 'bandpass', f0: mid, f1: 380, q: 1.1, dur: Math.min(0.07, dur + 0.005), vol: vol * 0.55, attack: 0.002, delay: 0.002 });
}
/* 크리티컬 금속 스파크 오버톤 (비조화 배음 + 고역 노이즈) */
function critLayers(p){
  p = p || 1;
  var parts = [1568, 2349.3, 3520, 4698.6];
  for (var i = 0; i < parts.length; i++) {
    tone({ freq: parts[i] * p, to: parts[i] * p * 0.94, type: i % 2 ? 'triangle' : 'sine', cutoff: 11000,
      dur: 0.14 - i * 0.02, vol: 0.05 - i * 0.008, attack: 0.001, delay: 0.004 + i * 0.006 });
  }
  noise({ type: 'highpass', f0: 5200 * p, f1: 10400 * p, q: 0.7, dur: 0.13, vol: 0.085, attack: 0.002, delay: 0.004 });
  tone({ freq: 880 * p, to: 2200 * p, type: 'triangle', cutoff: 6000, dur: 0.09, vol: 0.05, attack: 0.002, delay: 0.002 });
}

/* ---------------------------------------------------------------- 게이트 (스로틀 · 뮤트 · 볼륨 · 잠금) */
function gate(key, gap){
  if (isHidden()) { stats.blocked.hidden++; return false; }
  var ctx = getCtx();
  if (!ctx) { stats.blocked.noCtx++; return false; }
  if (isMuted()) { stats.blocked.mute++; return false; }
  var v = sfxVol();
  if (!(v > 0.0001)) { stats.blocked.volume++; return false; }
  if (ctx.state !== 'running') { stats.blocked.suspended++; return false; }
  var now = ctx.currentTime || 0;
  if (gap > 0 && _last[key] != null && (now - _last[key]) < gap) { stats.blocked.throttle++; return false; }
  _last[key] = now;
  return true;
}
function play(key, gap, fn){
  try { if (!gate(key, gap)) return false; } catch(e){ stats.errors++; return false; }
  try {
    _curFreqs = [];
    var meta = fn();
    if (meta === false) { _curFreqs = null; return false; }
    stats.plays++;
    stats.byName[key] = (stats.byName[key] || 0) + 1;
    stats.lastFreqs = _curFreqs.slice();
    _curFreqs = null;
    var info = { name: key };
    if (meta && typeof meta === 'object') {
      for (var k in meta) if (Object.prototype.hasOwnProperty.call(meta, k)) info[k] = meta[k];
    }
    stats.last = info;
    emit('v152:sfx', info);
    return true;
  } catch(e){ stats.errors++; _curFreqs = null; return false; }
}

/* ---------------------------------------------------------------- 전역 이벤트 브릿지 (재귀 0 마커) */
function emit(type, detail){
  try {
    if (!win || typeof win.dispatchEvent !== 'function') return;
    var d = {};
    if (detail) for (var k in detail) if (Object.prototype.hasOwnProperty.call(detail, k)) d[k] = detail[k];
    d._src = 'sfxjuice';
    var ev;
    if (typeof win.CustomEvent === 'function') ev = new win.CustomEvent(type, { detail: d });
    else { ev = { type: type, detail: d }; try { if (typeof Event === 'function') ev = new Event(type); ev.detail = d; } catch(e){} }
    win.dispatchEvent(ev);
    stats.events++;
  } catch(e){}
}

/* ================================================================ 1) 콤보 피치 상승 엔진 */
function combo(n){
  return play('combo', GAP.combo, function(){
    var ctx = getCtx(); var now = ctx.currentTime || 0;
    var fresh = (now - _combo.at) > COMBO_RESET_SEC;
    if (fresh) _combo.step = 0;
    var idx;
    if (n == null || !isFinite(Number(n))) {
      idx = fresh ? 0 : Math.min(7, _combo.step + 1);
      _combo.step = idx;
    } else {
      var k = Math.max(1, Math.floor(Number(n)));
      idx = Math.min(7, k - 1);
      _combo.step = idx;
    }
    _combo.at = now;
    var f = PENTA[idx];
    punch(170 + idx * 9, 70 + idx * 2, 0.3, 0.075, 1000 + idx * 60);
    tone({ freq: f, to: f * 1.5, type: 'triangle', cutoff: 5200, dur: 0.2, vol: 0.085, attack: 0.003 });
    tone({ freq: f * 1.5, to: f * 2, type: 'sine', cutoff: 6800, dur: 0.13, vol: 0.04, attack: 0.002, delay: 0.026 });
    noise({ type: 'highpass', f0: 6000, f1: 9800, q: 0.8, dur: 0.05 + Math.min(0.07, idx * 0.009), vol: 0.042, attack: 0.002 });
    if (idx >= 4) tone({ freq: PENTA[Math.min(7, idx)] * 2, to: 0, type: 'sine', cutoff: 7600, dur: 0.16, vol: 0.03, attack: 0.002, delay: 0.05 });
    emit('cpl:combo', { source: 'combo', n: idx + 1, step: idx, pitch: f });
    return { idx: idx, pitch: f };
  });
}
function match(chain){
  return play('match', GAP.match, function(){
    var ctx = getCtx(); var now = ctx.currentTime || 0;
    var fresh = (now - _match.at) > COMBO_RESET_SEC;
    if (fresh) _match.step = 0;
    var idx;
    if (chain == null || !isFinite(Number(chain))) {
      idx = fresh ? 0 : Math.min(7, _match.step + 1);
      _match.step = idx;
    } else {
      var k = Math.max(1, Math.floor(Number(chain)));
      idx = Math.min(7, k - 1);
      _match.step = idx;
    }
    _match.at = now;
    var f = PENTA[idx];
    var f2 = PENTA[Math.min(7, idx + 1)];
    punch(180 + idx * 10, 82, 0.3, 0.07, 1250);
    tone({ freq: f, to: f * 1.5, type: 'triangle', cutoff: 5400, dur: 0.2, vol: 0.085, attack: 0.003 });
    tone({ freq: f2, to: f2 * 1.25, type: 'sine', cutoff: 6800, dur: 0.16, vol: 0.05, attack: 0.002, delay: 0.042 });
    if (idx >= 2) tone({ freq: PENTA[Math.min(7, idx + 2)], to: 0, type: 'sine', cutoff: 7400, dur: 0.18, vol: 0.04, attack: 0.002, delay: 0.084 });
    noise({ type: 'highpass', f0: 6200, f1: 9800, q: 0.8, dur: 0.07 + Math.min(0.07, idx * 0.01), vol: 0.045, attack: 0.002 });
    emit('cpl:combo', { source: 'match', n: idx + 1, chain: idx + 1, step: idx, pitch: f });
    return { idx: idx, pitch: f, chain: idx + 1 };
  });
}
function coinStreak(n){
  return play('coinStreak', GAP.coinStreak, function(){
    var ctx = getCtx(); var now = ctx.currentTime || 0;
    var fresh = (now - _coin.at) > COMBO_RESET_SEC;
    if (fresh) _coin.step = 0;
    var idx;
    if (n == null || !isFinite(Number(n))) {
      idx = fresh ? 0 : Math.min(7, _coin.step + 1);
      _coin.step = idx;
    } else {
      var k = Math.max(1, Math.floor(Number(n)));
      idx = Math.min(7, k - 1);
      _coin.step = idx;
    }
    _coin.at = now;
    var f = PENTA[idx], f2 = PENTA[Math.min(7, idx + 1)];
    tone({ freq: f, to: f, type: 'triangle', cutoff: 6000, dur: 0.07, vol: 0.075, attack: 0.002 });
    tone({ freq: f2, to: f2 * 1.06, type: 'triangle', cutoff: 7200, dur: 0.16, vol: 0.08, attack: 0.002, delay: 0.055 });
    tone({ freq: f2 * 2, to: 0, type: 'sine', cutoff: 9000, dur: 0.12, vol: 0.025, attack: 0.002, delay: 0.06 });
    noise({ type: 'highpass', f0: 6800, f1: 10400, q: 0.7, dur: 0.07, vol: 0.035, attack: 0.002, delay: 0.05 });
    emit('cpl:combo', { source: 'coinStreak', n: idx + 1, streak: idx + 1, step: idx, pitch: f });
    return { idx: idx, pitch: f, streak: idx + 1 };
  });
}

/* ================================================================ 2) 전투·타격감 레이어 */
function hit(opt){
  return play('hit', GAP.hit, function(){
    var p = 1 + (Math.random() * 2 - 1) * 0.06;   /* ±6% 미세 랜덤 피치 — 기계음 0 */
    stats.lastHitPitch = p;
    tone({ freq: 150 * p, to: 52 * p, type: 'sine', cutoff: 700, dur: 0.085, vol: 0.34, attack: 0.002 });
    tone({ freq: 340 * p, to: 150 * p, type: 'triangle', cutoff: 2400, dur: 0.055, vol: 0.09, attack: 0.002, delay: 0.003 });
    noise({ type: 'bandpass', f0: 900 * p, f1: 300 * p, q: 0.9, dur: 0.06, vol: 0.18, attack: 0.001 });
    noise({ type: 'highpass', f0: 3600 * p, f1: 5200 * p, q: 0.8, dur: 0.025, vol: 0.05, attack: 0.001, delay: 0.002 });
    var isCrit = !!(opt && (opt.crit || opt.critical));
    if (isCrit) critLayers(p);
    return { pitch: Math.round(p * 10000) / 10000, crit: isCrit };
  });
}
function crit(){
  return play('crit', GAP.crit, function(){
    var p = 1 + (Math.random() * 2 - 1) * 0.04;
    stats.lastHitPitch = p;
    tone({ freq: 210 * p, to: 60 * p, type: 'sine', cutoff: 800, dur: 0.11, vol: 0.38, attack: 0.002 });
    tone({ freq: 420 * p, to: 180 * p, type: 'triangle', cutoff: 2600, dur: 0.06, vol: 0.1, attack: 0.002 });
    noise({ type: 'bandpass', f0: 1100 * p, f1: 340, q: 1.0, dur: 0.07, vol: 0.2, attack: 0.001 });
    critLayers(p);
    return { pitch: Math.round(p * 10000) / 10000 };
  });
}
function bossHorn(){
  return play('bossHorn', GAP.bossHorn, function(){
    tone({ freq: 110, to: 55, type: 'sawtooth', cutoff: 480, dur: 0.9, vol: 0.22, attack: 0.04 });
    tone({ freq: 82.4, to: 41.2, type: 'square', cutoff: 320, dur: 0.85, vol: 0.12, attack: 0.03, delay: 0.02 });
    tone({ freq: 55, to: 32, type: 'sine', cutoff: 260, dur: 1.0, vol: 0.32, attack: 0.02 });
    tone({ freq: 110, to: 73.4, type: 'sawtooth', cutoff: 420, dur: 0.7, vol: 0.13, attack: 0.05, delay: 0.3 });
    noise({ type: 'lowpass', f0: 420, f1: 80, q: 0.8, dur: 0.7, vol: 0.16, attack: 0.05 });
    emit('cpl:boss', { phase: 'appear' });
    return { phase: 'appear' };
  });
}
function bossKill(){
  return play('bossKill', GAP.bossKill, function(){
    var stages = [
      { d: 0.00, notes: [523.25, 659.25, 783.99] },
      { d: 0.16, notes: [698.46, 880.00, 1046.50] },
      { d: 0.34, notes: [1046.50, 1318.51, 1567.98, 2093.00] }
    ];
    for (var s = 0; s < stages.length; s++) {
      var st = stages[s];
      for (var i = 0; i < st.notes.length; i++) {
        tone({ freq: st.notes[i], to: 0, type: (s === 2 ? 'sine' : 'triangle'), cutoff: 6500,
          dur: (s === 2 ? 0.5 : 0.24), vol: (s === 2 ? 0.075 : 0.065), attack: 0.004, delay: st.d + i * 0.012 });
      }
      tone({ freq: st.notes[0] / 2, to: 0, type: 'sine', cutoff: 1200, dur: 0.22, vol: 0.05, attack: 0.004, delay: st.d });
    }
    tone({ freq: 120, to: 36, type: 'sine', cutoff: 700, dur: 0.42, vol: 0.36, attack: 0.003, delay: 0.34 });
    noise({ type: 'lowpass', f0: 1100, f1: 80, dur: 0.4, vol: 0.22, attack: 0.003, delay: 0.34 });
    noise({ type: 'highpass', f0: 5200, f1: 10400, q: 0.7, dur: 0.36, vol: 0.08, attack: 0.004, delay: 0.36 });
    emit('cpl:boss', { phase: 'kill' });
    return { phase: 'kill', stages: 3 };
  });
}
function ultBoom(){
  return play('ultBoom', GAP.ultBoom, function(){
    /* 충전 우웅↑ (140→680Hz 상승 스윕) */
    tone({ freq: 140, to: 680, type: 'sawtooth', cutoff: 2400, dur: 0.28, vol: 0.12, attack: 0.03 });
    tone({ freq: 140, to: 680, type: 'triangle', cutoff: 3000, dur: 0.28, vol: 0.08, attack: 0.03 });
    noise({ type: 'bandpass', f0: 400, f1: 3200, q: 0.9, dur: 0.28, vol: 0.06, attack: 0.03 });
    /* 착탄 서브 붐 + 반짝임 */
    var d = 0.28;
    tone({ freq: 130, to: 32, type: 'sine', cutoff: 700, dur: 0.4, vol: 0.44, attack: 0.002, delay: d });
    tone({ freq: 260, to: 70, type: 'triangle', cutoff: 1800, dur: 0.16, vol: 0.1, attack: 0.002, delay: d + 0.004 });
    noise({ type: 'lowpass', f0: 1200, f1: 80, q: 0.8, dur: 0.44, vol: 0.3, attack: 0.003, delay: d });
    noise({ type: 'bandpass', f0: 1900, f1: 500, q: 0.9, dur: 0.16, vol: 0.18, attack: 0.002, delay: d + 0.01 });
    noise({ type: 'highpass', f0: 4800, f1: 10000, q: 0.7, dur: 0.26, vol: 0.08, attack: 0.004, delay: d + 0.06 });
    var sh = [1568, 2093, 2637];
    for (var i = 0; i < sh.length; i++) tone({ freq: sh[i], to: 0, type: 'sine', cutoff: 9000, dur: 0.24, vol: 0.045, attack: 0.003, delay: d + 0.06 + i * 0.035 });
    return { charge: 0.28, stages: 2 };
  });
}

/* ================================================================ 3) 생활·미니게임 전용 효과음 */
function eggCrack(){
  return play('eggCrack', GAP.eggCrack, function(){
    noise({ type: 'highpass', f0: 2800, f1: 4200, q: 0.9, dur: 0.028, vol: 0.13, attack: 0.001 });
    noise({ type: 'bandpass', f0: 1900, f1: 900, q: 1.1, dur: 0.045, vol: 0.15, attack: 0.001, delay: 0.032 });
    tone({ freq: 720, to: 380, type: 'triangle', cutoff: 2600, dur: 0.045, vol: 0.06, attack: 0.001, delay: 0.032 });
    tone({ freq: 120, to: 70, type: 'sine', cutoff: 500, dur: 0.05, vol: 0.08, attack: 0.001, delay: 0.032 });
    return { cracks: 2 };
  });
}
function eggHatch(){
  return play('eggHatch', GAP.eggHatch, function(){
    tone({ freq: 220, to: 70, type: 'sine', cutoff: 600, dur: 0.13, vol: 0.32, attack: 0.002 });
    noise({ type: 'bandpass', f0: 1500, f1: 400, q: 0.9, dur: 0.15, vol: 0.17, attack: 0.001 });
    var arp = [523.25, 659.25, 783.99, 1046.50];
    for (var i = 0; i < arp.length; i++) tone({ freq: arp[i], to: 0, type: 'triangle', cutoff: 6000, dur: 0.22, vol: 0.075, attack: 0.003, delay: 0.07 + i * 0.05 });
    tone({ freq: 1318.51, to: 0, type: 'sine', cutoff: 9000, dur: 0.3, vol: 0.045, attack: 0.003, delay: 0.27 });
    noise({ type: 'highpass', f0: 5600, f1: 10000, q: 0.7, dur: 0.26, vol: 0.06, attack: 0.004, delay: 0.22 });
    return { notes: arp.length };
  });
}
function mergeOk(tier){
  return play('mergeOk', GAP.mergeOk, function(){
    var t = Number(tier); if (!isFinite(t)) t = 1;
    var k = Math.max(0, Math.min(7, Math.floor(t) - 1));
    var f = PENTA[k];
    punch(170 + k * 6, 80, 0.24, 0.06, 1000);
    tone({ freq: f, to: f * 1.5, type: 'triangle', cutoff: 6000, dur: 0.2, vol: 0.08, attack: 0.003 });
    tone({ freq: PENTA[Math.min(7, k + 1)], to: 0, type: 'sine', cutoff: 7600, dur: 0.24, vol: 0.05, attack: 0.003, delay: 0.05 });
    if (k >= 2) tone({ freq: PENTA[Math.min(7, k + 2)], to: 0, type: 'sine', cutoff: 8600, dur: 0.28, vol: 0.04, attack: 0.003, delay: 0.1 });
    tone({ freq: f * 2, to: 0, type: 'sine', cutoff: 9000, dur: 0.22, vol: 0.032, attack: 0.002, delay: 0.055 });
    noise({ type: 'highpass', f0: 5600, f1: 9800, q: 0.8, dur: 0.08, vol: 0.04, attack: 0.002, delay: 0.02 });
    return { tier: k + 1, pitch: f, idx: k };
  });
}
function cafeServe(){
  return play('cafeServe', GAP.cafeServe, function(){
    tone({ freq: 420, to: 180, type: 'sine', cutoff: 1400, dur: 0.07, vol: 0.11, attack: 0.002 });
    var bell = [[1318.51, 0.5, 0.085], [1760, 0.42, 0.06], [2637.02, 0.3, 0.035]];
    for (var i = 0; i < bell.length; i++) tone({ freq: bell[i][0], to: 0, type: 'sine', cutoff: 10000, dur: bell[i][1], vol: bell[i][2], attack: 0.003, delay: 0.02 });
    noise({ type: 'highpass', f0: 6200, f1: 10400, q: 0.8, dur: 0.11, vol: 0.035, attack: 0.003, delay: 0.02 });
    return { bell: true };
  });
}
function cafeFail(){
  return play('cafeFail', GAP.cafeFail, function(){
    tone({ freq: 220, to: 180, type: 'square', cutoff: 1300, dur: 0.11, vol: 0.085, attack: 0.003 });
    tone({ freq: 180, to: 120, type: 'square', cutoff: 1000, dur: 0.16, vol: 0.085, attack: 0.003, delay: 0.105 });
    noise({ type: 'lowpass', f0: 700, f1: 300, dur: 0.12, vol: 0.05, attack: 0.003, delay: 0.105 });
    return { fail: true };
  });
}
function cafeBell(){
  return play('cafeBell', GAP.cafeBell, function(){
    var notes = [[1318.51, 0.0, 0.55, 0.09], [1046.50, 0.28, 0.8, 0.1]];
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      tone({ freq: n[0], to: 0, type: 'sine', cutoff: 10000, dur: n[2], vol: n[3], attack: 0.003, delay: n[1] });
      tone({ freq: n[0] * 1.5, to: 0, type: 'sine', cutoff: 11000, dur: n[2] * 0.7, vol: n[3] * 0.4, attack: 0.003, delay: n[1] + 0.004 });
    }
    noise({ type: 'highpass', f0: 6800, f1: 10400, q: 0.7, dur: 0.14, vol: 0.03, attack: 0.004, delay: 0.02 });
    return { notes: 2, ding: 1318.51, dong: 1046.5 };
  });
}
function fishChomp(){
  return play('fishChomp', GAP.fishChomp, function(){
    tone({ freq: 180, to: 60, type: 'sine', cutoff: 650, dur: 0.1, vol: 0.3, attack: 0.002 });
    noise({ type: 'bandpass', f0: 1800, f1: 350, q: 1.2, dur: 0.09, vol: 0.19, attack: 0.001 });
    noise({ type: 'highpass', f0: 4200, f1: 6000, q: 0.8, dur: 0.03, vol: 0.075, attack: 0.001, delay: 0.01 });
    noise({ type: 'lowpass', f0: 900, f1: 200, dur: 0.07, vol: 0.13, attack: 0.002, delay: 0.052 });
    return { chomp: true };
  });
}
function fishSplash(){
  return play('fishSplash', GAP.fishSplash, function(){
    noise({ type: 'bandpass', f0: 1400, f1: 380, q: 0.8, dur: 0.32, vol: 0.16, attack: 0.01 });
    noise({ type: 'highpass', f0: 3000, f1: 6000, q: 0.7, dur: 0.18, vol: 0.06, attack: 0.006, delay: 0.02 });
    tone({ freq: 380, to: 720, type: 'sine', cutoff: 3000, dur: 0.08, vol: 0.06, attack: 0.004, delay: 0.08 });
    tone({ freq: 520, to: 980, type: 'sine', cutoff: 3600, dur: 0.07, vol: 0.05, attack: 0.004, delay: 0.16 });
    tone({ freq: 640, to: 1100, type: 'sine', cutoff: 4200, dur: 0.06, vol: 0.04, attack: 0.004, delay: 0.23 });
    return { splash: true, bubbles: 3 };
  });
}
function uiClick(){
  return play('uiClick', GAP.uiClick, function(){
    tone({ freq: 520, to: 380, type: 'triangle', cutoff: 1800, dur: 0.05, vol: 0.1, attack: 0.002 });
    tone({ freq: 240, to: 160, type: 'sine', cutoff: 900, dur: 0.05, vol: 0.07, attack: 0.002 });
    noise({ type: 'lowpass', f0: 1200, f1: 600, dur: 0.02, vol: 0.04, attack: 0.001 });
    return { click: true };
  });
}
function uiTab(){
  return play('uiTab', GAP.uiTab, function(){
    tone({ freq: 620, to: 660, type: 'triangle', cutoff: 2400, dur: 0.045, vol: 0.06, attack: 0.002 });
    tone({ freq: 780, to: 880, type: 'triangle', cutoff: 3000, dur: 0.06, vol: 0.06, attack: 0.002, delay: 0.04 });
    noise({ type: 'highpass', f0: 3000, f1: 4600, dur: 0.015, vol: 0.03, attack: 0.001 });
    return { tab: true };
  });
}
function upgrade(){
  return play('upgrade', GAP.upgrade, function(){
    /* 철컥 */
    tone({ freq: 150, to: 70, type: 'square', cutoff: 500, dur: 0.08, vol: 0.12, attack: 0.002 });
    tone({ freq: 120, to: 50, type: 'sine', cutoff: 600, dur: 0.09, vol: 0.22, attack: 0.002 });
    noise({ type: 'bandpass', f0: 1200, f1: 500, q: 1.0, dur: 0.05, vol: 0.1, attack: 0.001 });
    /* 띠링! */
    var notes = [1318.51, 1567.98, 2093.00];
    for (var i = 0; i < notes.length; i++) tone({ freq: notes[i], to: 0, type: (i === 2 ? 'sine' : 'triangle'), cutoff: 8000, dur: 0.34, vol: 0.065 - i * 0.008, attack: 0.003, delay: 0.1 + i * 0.045 });
    tone({ freq: 2637.02, to: 0, type: 'sine', cutoff: 10000, dur: 0.3, vol: 0.03, attack: 0.003, delay: 0.19 });
    noise({ type: 'highpass', f0: 6200, f1: 10400, q: 0.8, dur: 0.3, vol: 0.06, attack: 0.004, delay: 0.12 });
    return { clunk: true, ring: 3 };
  });
}

/* ================================================================ 4) 안전 래핑 · 이벤트 브릿지 */
var _listeners = [];
var _listenerAttached = false;
var _gWrapDepth = 0;
var _vWrapDepth = 0;
var _attached = false;
var _wraps = [];

function markWrapped(fn){
  try { Object.defineProperty(fn, '__v152SfxJuice', { value: true, configurable: true }); }
  catch(e){ try { fn.__v152SfxJuice = true; } catch(e2){} }
  return fn;
}
function dispatch(name, a, b){
  try {
    var raw = String(name == null ? '' : name).trim();
    var key = ALIAS[raw] || ALIAS[raw.toLowerCase()] || raw;
    if (SFX_NAMES.indexOf(key) >= 0) return _api[key](a, b);
    /* 알 수 없는 이름은 기존 GameAudio 메서드로 안전 폴백(Proxy 미정의 별칭은 무해 no-op) */
    var GA = win.GameAudio;
    if (GA) {
      var f = GA[key];
      if (typeof f === 'function' && !f.__v152SfxJuice) return f(a, b);
    }
    return false;
  } catch(e){ stats.errors++; return false; }
}
function wrapOwnGameAudio(host, prop, orig){
  try {
    var w = function(name, a, b){
      if (_gWrapDepth > 0) return false;   /* 래퍼 재진입 = 재귀 0 */
      var res;
      _gWrapDepth++;
      try { res = orig.apply(this, arguments); } catch(e){ stats.errors++; res = false; }
      _gWrapDepth--;
      try { var r2 = dispatch(name, a, b); if (res === undefined) res = r2; }
      catch(e){ stats.errors++; }
      return res;
    };
    markWrapped(w);
    host[prop] = w;
    _wraps.push({ host: host, prop: prop });
    return w;
  } catch(e){ return orig; }
}
function installOwnGameAudio(host, prop){
  try {
    var fn = markWrapped(function(name, a, b){ return dispatch(name, a, b); });
    host[prop] = fn;
    return fn;
  } catch(e){ return null; }
}
function ensureGameAudioHooks(){
  try {
    var GA = win && win.GameAudio;
    if (!GA) return;
    var props = ['playSfx', 'sfx'];
    for (var i = 0; i < props.length; i++) {
      var p = props[i];
      var own = false, cur = null;
      try { own = Object.prototype.hasOwnProperty.call(GA, p); cur = own ? GA[p] : null; } catch(e){}
      if (cur && cur.__v152SfxJuice) continue;             /* 이미 래핑됨 — 중복 래핑 0 */
      if (typeof cur === 'function') wrapOwnGameAudio(GA, p, cur);
      else installOwnGameAudio(GA, p);
    }
  } catch(e){}
}
/* V96.sfx · W.sfx 같은 기존 게임 디스패처: 원본 100% 유지 + 큐레이션된 손맛 레이어만 얹음 */
function enhanceDispatcherSfx(name, a, b){
  var raw = String(name == null ? '' : name);
  if (raw === 'pop') return combo(a != null ? a : 1);
  if (raw === 'coin') return coinStreak(a != null ? a : undefined);
  if (raw === 'flip') return uiClick();
  if (raw === 'select') return uiTab();
  if (raw === 'boom') return crit();
  return false;
}
function wrapSfxDispatcher(host, prop, enhance){
  try {
    if (!host) return;
    var orig = host[prop];
    if (typeof orig !== 'function' || orig.__v152SfxJuice) return;
    var w = function(name, a, b){
      if (_vWrapDepth > 0) return undefined;             /* 자기 재진입 = 재귀 0 */
      var res;
      _vWrapDepth++;
      try { res = orig.apply(this, arguments); } catch(e){ stats.errors++; }
      _vWrapDepth--;
      try { if (enhance) enhance(name, a, b); } catch(e){ stats.errors++; }
      return res;
    };
    markWrapped(w);
    host[prop] = w;
    _wraps.push({ host: host, prop: prop });
  } catch(e){}
}
function onEvt(type, fn){
  try {
    if (win && typeof win.addEventListener === 'function') {
      win.addEventListener(type, fn);
      _listeners.push({ type: type, fn: fn });
    }
  } catch(e){}
}
function attachListeners(){
  if (_listenerAttached) return;
  _listenerAttached = true;
  onEvt('v152:sfx', function(ev){
    try {
      var d = ev && ev.detail;
      if (d && d._src === 'sfxjuice') return;
      if (typeof d === 'string') { dispatch(d); return; }
      if (d && typeof d === 'object') {
        var nm = d.name || d.type || d.sfx;
        var arg = d.n != null ? d.n : (d.value != null ? d.value : (d.chain != null ? d.chain : (d.count != null ? d.count : d.arg)));
        dispatch(nm, arg, d.b);
      }
    } catch(e){ stats.errors++; }
  });
  onEvt('cpl:combo', function(ev){
    try {
      var d = ev && ev.detail;
      if (d && d._src === 'sfxjuice') return;
      var n = (typeof d === 'number') ? d : (d && (d.n != null ? d.n : (d.count != null ? d.count : (d.combo != null ? d.combo : d.value))));
      combo(n != null ? n : undefined);
    } catch(e){ stats.errors++; }
  });
  onEvt('cpl:boss', function(ev){
    try {
      var d = ev && ev.detail;
      if (d && d._src === 'sfxjuice') return;
      var ph = (typeof d === 'string') ? d : (d && (d.phase || d.type || d.name || d.event)) || '';
      if (/kill|die|dead|defeat|down|victory/i.test(String(ph))) bossKill(); else bossHorn();
    } catch(e){ stats.errors++; }
  });
  /* 지연 로드(늦게 정의되는 V96 등) 대비 — 첫 제스처 1회 재부착(멱등) */
  onEvt('pointerdown', function(){ try { attach(); } catch(e){} });
}
function attach(){
  installCtxHook();
  ensureGameAudioHooks();
  try {
    var C = win && win.CPL;
    if (C) {
      if (C.V96 && C.V96.sfx) wrapSfxDispatcher(C.V96, 'sfx', enhanceDispatcherSfx);
      if (C.W && C.W.sfx) wrapSfxDispatcher(C.W, 'sfx', enhanceDispatcherSfx);
    }
  } catch(e){}
  attachListeners();
  _attached = true;
  return _api;
}

/* ================================================================ 상태 · 리셋 · 공개 API */
function state(){
  var ctx = getCtx();
  var now = ctx ? (ctx.currentTime || 0) : 0;
  return {
    version: VERSION,
    hasCtx: !!ctx,
    ctxState: ctx ? ctx.state : null,
    muted: isMuted(),
    sfxVol: Math.round(sfxVol() * 1000) / 1000,
    combo: { step: _combo.step, idle: ctx ? Math.round((now - _combo.at) * 100) / 100 : null },
    match: { step: _match.step, at: _match.at },
    coin: { step: _coin.step, at: _coin.at },
    attached: _attached,
    listeners: _listeners.length
  };
}
function reset(){
  _last = {};
  _combo = { step: 0, at: -1e9 };
  _match = { step: 0, at: -1e9 };
  _coin  = { step: 0, at: -1e9 };
  stats.lastHitPitch = null;
  return true;
}
function statsSnap(){
  var ctx = getCtx();
  var byName = {};
  for (var k in stats.byName) if (Object.prototype.hasOwnProperty.call(stats.byName, k)) byName[k] = stats.byName[k];
  var lastCopy = null;
  if (stats.last) { lastCopy = {}; for (var k2 in stats.last) if (Object.prototype.hasOwnProperty.call(stats.last, k2)) lastCopy[k2] = stats.last[k2]; }
  return {
    version: VERSION,
    plays: stats.plays,
    errors: stats.errors,
    osc: stats.osc,
    noise: stats.noise,
    blocked: { noCtx: stats.blocked.noCtx, mute: stats.blocked.mute, volume: stats.blocked.volume,
      suspended: stats.blocked.suspended, throttle: stats.blocked.throttle, hidden: stats.blocked.hidden },
    byName: byName,
    events: stats.events,
    last: lastCopy,
    lastFreqs: (stats.lastFreqs || []).slice(),
    lastHitPitch: stats.lastHitPitch,
    hasCtx: !!ctx,
    ctxState: ctx ? ctx.state : null,
    muted: isMuted(),
    sfxVol: sfxVol(),
    attached: _attached,
    wraps: _wraps.length,
    listeners: _listeners.length
  };
}

_api = {
  version: VERSION,
  name: 'SfxJuice',
  combo: combo,
  match: match,
  coinStreak: coinStreak,
  hit: hit,
  crit: crit,
  bossHorn: bossHorn,
  bossKill: bossKill,
  ultBoom: ultBoom,
  eggCrack: eggCrack,
  eggHatch: eggHatch,
  mergeOk: mergeOk,
  cafeServe: cafeServe,
  cafeFail: cafeFail,
  cafeBell: cafeBell,
  fishChomp: fishChomp,
  fishSplash: fishSplash,
  uiClick: uiClick,
  uiTab: uiTab,
  upgrade: upgrade,
  play: dispatch,
  dispatch: dispatch,
  playSfx: dispatch,
  attach: attach,
  stats: statsSnap,
  state: state,
  reset: reset,
  getContext: getCtx,
  refreshContext: function(){ _ctx = null; return !!getCtx(); },
  names: SFX_NAMES.slice(),
  penta: PENTA.slice(),
  v152: {
    penta: PENTA.slice(),
    resetSec: COMBO_RESET_SEC,
    gaps: (function(){ var o = {}; for (var k in GAP) if (Object.prototype.hasOwnProperty.call(GAP, k)) o[k] = GAP[k]; return o; })(),
    names: SFX_NAMES.slice()
  }
};

try {
  if (win) {
    win.SfxJuice = _api;
    try { if (!win.CPL) win.CPL = {}; win.CPL.SfxJuice = _api; } catch(e){}
    attach();   /* 런타임 자동 부착 — 멱등 · 예외 0 */
  }
} catch(e){ stats.errors++; }
})();
