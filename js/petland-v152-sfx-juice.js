/* 🔊 v152 병렬 8 — 전 게임 효과음(SFX) 재미·손맛 고도화 엔진 (window.SfxJuice)
   · 기존 js/audio.js · index.html 무접촉! 독립 확장 모듈.
   · GameAudio 의 WebAudio AudioContext 를 그대로 재사용(자체 AudioContext 생성 0 → 없으면 무해 no-op, 예외 0).
   · 뮤트/효과음 볼륨 슬라이더 100% 존중 · 스로틀(중복 폭주 방지) · 제스처 잠금(suspended) 안전.
   · 펜타토닉 콤보 피치 상승(C5→D5→E5→G5→A5→C6→D6→E6 · 1.8초 쉬면 0 리셋 · 상한 클램프)
   · 전투(hit/crit/bossHorn/bossKill/ultBoom) · 생활/미니게임(eggCrack/eggHatch/mergeOk/cafeServe/cafeFail/cafeBell/fishChomp/fishSplash/uiClick/uiTab/upgrade)
   · v172(#71383) 원신 판타지 톤 리뉴얼 — 히트/베기 = 따뜻한 금속 공명(밴드패스)+짧은 저음 타격 · 콤보/획득 = 크리스탈/하프/글로켄슈필 펜타토닉 상행 · square 0 · sawtooth는 저역 컷오프만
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
/* 저음 펀치(사인 서브) + 중역 어택(밴드패스 노이즈) — 얇은 비프 대신 3층 바디 (v172: 컷오프·Q 따뜻하게) */
function punch(freq, to, vol, dur, mid){
  tone({ freq: freq, to: to, type: 'sine', cutoff: 560, dur: dur, vol: vol, attack: 0.002 });
  if (mid) noise({ type: 'bandpass', f0: mid, f1: 320, q: 0.9, dur: Math.min(0.07, dur + 0.005), vol: vol * 0.42, attack: 0.002, delay: 0.002 });
}
/* ================================================================ v172(#71383) 원신 판타지 톤 — 크리스탈/하프/글로켄슈필 + 따뜻한 금속 공명
   · 히트/베기 = 묵직하고 깔끔한 금속 공명(밴드패스) + 짧은 타격 저음(따뜻한 lowpass 컷오프)
   · 콤보/획득 = 영롱한 크리스탈/하프/글로켄슈필 펜타토닉 상행(배음·디케이 부드럽게)
   · 고주파 띡띡(square 0 · sawtooth 는 저역 컷오프만) 절제 · 스로틀 GAP 유지 */
var V172_TONE = { ver: 172, tone: 'genshin-fantasy', crystalMaxCut: 6400, metalBand: [1480, 720], metalCut: 2500, squareCount: 0 };
function crystal(freq, o){
  o = o || {};
  var f = Math.max(60, +freq || 523.25);
  var dur = o.dur || 0.38, vol = o.vol == null ? 0.075 : o.vol, dl = o.delay || 0;
  var cut = Math.min(V172_TONE.crystalMaxCut, 1500 + f * 2.0);   /* 따뜻한 상한 — 찌르는 고역 억제 */
  /* 하프/글로켄슈필 기본음 — 부드러운 어택 + 완만한 지수 디케이 */
  tone({ freq: f, to: f, type: 'triangle', cutoff: cut, dur: dur, vol: vol, attack: 0.006, delay: dl });
  /* 크리스탈 배음 — 옥타브(부드러운 사인) + 12도(아주 약하게) */
  if (o.oct !== false) tone({ freq: f * 2, to: f * 2, type: 'sine', cutoff: Math.min(7000, cut * 1.15), dur: dur * 0.64, vol: vol * 0.34, attack: 0.004, delay: dl + 0.008 });
  if (!o.light) tone({ freq: f * 3, to: f * 3, type: 'sine', cutoff: Math.min(7400, cut * 1.2), dur: dur * 0.36, vol: vol * 0.12, attack: 0.004, delay: dl + 0.014 });
  /* 글로켄슈필 반짝임 — 고역 하이패스 대신 낮은 밴드패스 노이즈 한 점 */
  if (o.sparkle !== false) noise({ type: 'bandpass', f0: Math.min(3600, f * 2.4), f1: Math.min(4400, f * 2.8), q: 1.6, dur: Math.min(0.16, 0.05 + dur * 0.28), vol: vol * 0.17, attack: 0.01, delay: dl + 0.006 });
}
function metalReso(p, vol, opt){
  p = p || 1; vol = vol == null ? 1 : vol; opt = opt || {};
  var dl = opt.delay || 0;
  /* 묵직하고 깔끔한 금속 공명 — 따뜻한 밴드패스 "팅" + 낮은 사인 부분음 2개 */
  noise({ type: 'bandpass', f0: 1480 * p, f1: 720 * p, q: 2.2, dur: opt.dur || 0.075, vol: 0.085 * vol, attack: 0.0025, delay: dl });
  tone({ freq: 587.33 * p, to: 587.33 * p, type: 'sine', cutoff: V172_TONE.metalCut, dur: 0.13, vol: 0.036 * vol, attack: 0.003, delay: dl + 0.004 });
  tone({ freq: 880 * p, to: 880 * p, type: 'sine', cutoff: V172_TONE.metalCut + 400, dur: 0.095, vol: 0.023 * vol, attack: 0.003, delay: dl + 0.006 });
}
/* 크리티컬 금속-크리스탈 공명 (v172: 비조화 배음 중 고역은 아주 약한 사인으로 절제) */
function critLayers(p){
  p = p || 1;
  var parts = [1174.66, 1760, 2637, 4698.6];
  for (var i = 0; i < parts.length; i++) {
    tone({ freq: parts[i] * p, to: parts[i] * p * 0.985, type: i < 2 ? 'triangle' : 'sine', cutoff: 5200,
      dur: 0.27 - i * 0.05, vol: 0.055 - i * 0.011, attack: 0.002, delay: 0.004 + i * 0.006 });
  }
  /* 절제된 공기 반짝임 — 하이패스 5200 유지하되 음량·길이 대폭 축소(쨍 히스 제거) */
  noise({ type: 'highpass', f0: 5200 * p, f1: 7800 * p, q: 0.7, dur: 0.085, vol: 0.032, attack: 0.004, delay: 0.004 });
  tone({ freq: 880 * p, to: 1318.51 * p, type: 'sine', cutoff: 4000, dur: 0.13, vol: 0.04, attack: 0.003, delay: 0.002 });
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
    /* v172: 영롱한 크리스탈/하프/글로켄슈필 펜타토닉 상행 — 따뜻한 저음 펀치 + 부드러운 배음·디케이 */
    punch(170 + idx * 9, 70 + idx * 2, 0.24, 0.075, 880 + idx * 40);
    crystal(f, { dur: 0.38 + Math.min(0.18, idx * 0.02), vol: 0.085, light: idx < 3, sparkle: true });
    if (idx >= 3) crystal(f * 2, { dur: 0.24, vol: 0.02, delay: 0.05, light: true, sparkle: false });
    if (idx >= 5) crystal(f * 1.5, { dur: 0.28, vol: 0.022, delay: 0.07, light: true, sparkle: false });
    emit('cpl:combo', { source: 'combo', n: idx + 1, step: idx, pitch: f });
    return { idx: idx, pitch: f, tone: 'genshin-fantasy' };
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
    /* v172: 크리스탈 아르페지오 상행 — 하프/글로켄슈필 배음 */
    punch(180 + idx * 10, 82, 0.24, 0.07, 1050);
    crystal(f, { dur: 0.40, vol: 0.08, light: idx < 4 });
    crystal(f2, { dur: 0.30, vol: 0.042, delay: 0.042, light: true, sparkle: false });
    if (idx >= 2) crystal(PENTA[Math.min(7, idx + 2)], { dur: 0.30, vol: 0.034, delay: 0.084, light: true, sparkle: false });
    emit('cpl:combo', { source: 'match', n: idx + 1, chain: idx + 1, step: idx, pitch: f });
    return { idx: idx, pitch: f, chain: idx + 1, tone: 'genshin-fantasy' };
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
    /* v172: 금빛 크리스탈 차임 2음 + 글로켄슈필 윤슬 — 고역 하이패스 히스 폐지 */
    crystal(f, { dur: 0.30, vol: 0.072, light: true, sparkle: false });
    crystal(f2, { dur: 0.44, vol: 0.07, delay: 0.055, light: true });
    crystal(f2 * 2, { dur: 0.30, vol: 0.018, delay: 0.062, light: true, sparkle: false });
    emit('cpl:combo', { source: 'coinStreak', n: idx + 1, streak: idx + 1, step: idx, pitch: f });
    return { idx: idx, pitch: f, streak: idx + 1, tone: 'genshin-fantasy' };
  });
}

/* ================================================================ 2) 전투·타격감 레이어 */
function hit(opt){
  return play('hit', GAP.hit, function(){
    var p = 1 + (Math.random() * 2 - 1) * 0.06;   /* ±6% 미세 랜덤 피치 — 기계음 0 */
    stats.lastHitPitch = p;
    /* v172(#71383): 묵직하고 깔끔한 금속 공명 + 짧은 타격 저음(따뜻한 lowpass/bandpass 컷오프) — 고역 하이패스 히스 폐지 */
    tone({ freq: 150 * p, to: 52 * p, type: 'sine', cutoff: 480, dur: 0.085, vol: 0.35, attack: 0.002 });
    noise({ type: 'bandpass', f0: 900 * p, f1: 300 * p, q: 0.8, dur: 0.062, vol: 0.17, attack: 0.0015 });
    metalReso(p, 1.0);
    tone({ freq: 300 * p, to: 150 * p, type: 'triangle', cutoff: 1500, dur: 0.06, vol: 0.075, attack: 0.002, delay: 0.004 });
    var isCrit = !!(opt && (opt.crit || opt.critical));
    if (isCrit) critLayers(p);
    return { pitch: Math.round(p * 10000) / 10000, crit: isCrit, tone: 'genshin-fantasy' };
  });
}
function crit(){
  return play('crit', GAP.crit, function(){
    var p = 1 + (Math.random() * 2 - 1) * 0.04;
    stats.lastHitPitch = p;
    /* v172: 크리티컬 = 더 묵직한 저음 타격 + 금속 공명 + 영롱한 크리스탈 공명(배음 절제) */
    tone({ freq: 210 * p, to: 60 * p, type: 'sine', cutoff: 460, dur: 0.12, vol: 0.36, attack: 0.002 });
    tone({ freq: 420 * p, to: 180 * p, type: 'triangle', cutoff: 1500, dur: 0.07, vol: 0.085, attack: 0.002 });
    noise({ type: 'bandpass', f0: 950 * p, f1: 320, q: 1.1, dur: 0.075, vol: 0.17, attack: 0.0015 });
    metalReso(p * 1.18, 1.25, { dur: 0.095 });
    critLayers(p);
    return { pitch: Math.round(p * 10000) / 10000, tone: 'genshin-fantasy' };
  });
}
function bossHorn(){
  return play('bossHorn', GAP.bossHorn, function(){
    /* v172: 다크 판타지 뿔나팔 — 낮은 톱니는 컷오프 420의 따뜻한 브라스로만(사각파 폐지) */
    tone({ freq: 110, to: 55, type: 'sawtooth', cutoff: 420, dur: 0.9, vol: 0.2, attack: 0.045 });
    tone({ freq: 82.4, to: 41.2, type: 'triangle', cutoff: 300, dur: 0.86, vol: 0.16, attack: 0.035, delay: 0.02 });
    tone({ freq: 55, to: 32, type: 'sine', cutoff: 240, dur: 1.02, vol: 0.32, attack: 0.02 });
    tone({ freq: 164.81, to: 110, type: 'triangle', cutoff: 520, dur: 0.72, vol: 0.09, attack: 0.06, delay: 0.28 });
    noise({ type: 'lowpass', f0: 380, f1: 80, q: 0.8, dur: 0.72, vol: 0.15, attack: 0.05 });
    emit('cpl:boss', { phase: 'appear' });
    return { phase: 'appear', tone: 'genshin-fantasy' };
  });
}
function bossKill(){
  return play('bossKill', GAP.bossKill, function(){
    var stages = [
      { d: 0.00, notes: [523.25, 659.25, 783.99] },
      { d: 0.16, notes: [698.46, 880.00, 1046.50] },
      { d: 0.34, notes: [1046.50, 1318.51, 1567.98, 2093.00] }
    ];
    /* v172: 영롱한 하프/글로켄슈필 3단 상승 화음 + 묵직한 서브 붐(고역 하이패스 폐지) */
    for (var s = 0; s < stages.length; s++) {
      var st = stages[s];
      for (var i = 0; i < st.notes.length; i++) {
        crystal(st.notes[i], { dur: s === 2 ? 0.62 : 0.34, vol: s === 2 ? 0.055 : 0.05, delay: st.d + i * 0.014, light: true, sparkle: s === 2 });
      }
      tone({ freq: st.notes[0] / 2, to: st.notes[0] / 2, type: 'sine', cutoff: 1000, dur: 0.26, vol: 0.05, attack: 0.006, delay: st.d });
    }
    tone({ freq: 120, to: 36, type: 'sine', cutoff: 520, dur: 0.44, vol: 0.34, attack: 0.003, delay: 0.34 });
    noise({ type: 'lowpass', f0: 900, f1: 80, dur: 0.42, vol: 0.2, attack: 0.003, delay: 0.34 });
    noise({ type: 'bandpass', f0: 2200, f1: 3200, q: 1.2, dur: 0.34, vol: 0.045, attack: 0.03, delay: 0.36 });
    emit('cpl:boss', { phase: 'kill' });
    return { phase: 'kill', stages: 3, tone: 'genshin-fantasy' };
  });
}
function ultBoom(){
  return play('ultBoom', GAP.ultBoom, function(){
    /* v172: 충전은 따뜻한 상승 스웰(톱니는 컷오프 520 저역만) → 착탄 서브 붐 + 크리스탈 윤슬 */
    tone({ freq: 140, to: 680, type: 'sawtooth', cutoff: 520, dur: 0.28, vol: 0.08, attack: 0.035 });
    tone({ freq: 140, to: 680, type: 'triangle', cutoff: 2400, dur: 0.28, vol: 0.10, attack: 0.03 });
    noise({ type: 'bandpass', f0: 380, f1: 2600, q: 0.9, dur: 0.28, vol: 0.055, attack: 0.035 });
    /* 착탄 서브 붐 + 배열 */
    var d = 0.28;
    tone({ freq: 130, to: 32, type: 'sine', cutoff: 460, dur: 0.42, vol: 0.42, attack: 0.002, delay: d });
    tone({ freq: 260, to: 70, type: 'triangle', cutoff: 1400, dur: 0.16, vol: 0.09, attack: 0.002, delay: d + 0.004 });
    noise({ type: 'lowpass', f0: 1000, f1: 80, q: 0.8, dur: 0.46, vol: 0.28, attack: 0.003, delay: d });
    noise({ type: 'bandpass', f0: 1500, f1: 480, q: 0.9, dur: 0.16, vol: 0.15, attack: 0.002, delay: d + 0.01 });
    noise({ type: 'bandpass', f0: 2800, f1: 3600, q: 1.3, dur: 0.24, vol: 0.05, attack: 0.02, delay: d + 0.06 });
    var sh = [1568, 2093, 2637];
    for (var i = 0; i < sh.length; i++) crystal(sh[i], { dur: 0.34, vol: 0.034, delay: d + 0.06 + i * 0.035, light: true, sparkle: false });
    return { charge: 0.28, stages: 2, tone: 'genshin-fantasy' };
  });
}

/* ================================================================ 3) 생활·미니게임 전용 효과음 */
function eggCrack(){
  return play('eggCrack', GAP.eggCrack, function(){
    /* v172: 고역 하이패스 대신 따뜻한 밴드패스 크랙 — 껍질 "짜각"이 둥글게 */
    noise({ type: 'bandpass', f0: 2100, f1: 1500, q: 1.6, dur: 0.03, vol: 0.11, attack: 0.0015 });
    noise({ type: 'bandpass', f0: 1500, f1: 760, q: 1.3, dur: 0.05, vol: 0.14, attack: 0.0015, delay: 0.032 });
    tone({ freq: 660, to: 420, type: 'triangle', cutoff: 1800, dur: 0.05, vol: 0.055, attack: 0.002, delay: 0.032 });
    tone({ freq: 120, to: 70, type: 'sine', cutoff: 420, dur: 0.055, vol: 0.075, attack: 0.002, delay: 0.032 });
    return { cracks: 2, tone: 'genshin-fantasy' };
  });
}
function eggHatch(){
  return play('eggHatch', GAP.eggHatch, function(){
    /* v172: 펑! + 크리스탈/하프 펜타토닉 상승 아르페지오 + 글로켄슈필 윤슬 */
    tone({ freq: 220, to: 70, type: 'sine', cutoff: 520, dur: 0.14, vol: 0.3, attack: 0.002 });
    noise({ type: 'bandpass', f0: 1400, f1: 420, q: 0.9, dur: 0.15, vol: 0.15, attack: 0.0015 });
    var arp = [523.25, 659.25, 783.99, 1046.50];
    for (var i = 0; i < arp.length; i++) crystal(arp[i], { dur: 0.4, vol: 0.062, delay: 0.07 + i * 0.055, oct: false, light: true, sparkle: i === arp.length - 1 });
    crystal(1318.51, { dur: 0.52, vol: 0.04, delay: 0.30, light: true, sparkle: false });
    return { notes: arp.length, tone: 'genshin-fantasy' };
  });
}
function mergeOk(tier){
  return play('mergeOk', GAP.mergeOk, function(){
    var t = Number(tier); if (!isFinite(t)) t = 1;
    var k = Math.max(0, Math.min(7, Math.floor(t) - 1));
    var f = PENTA[k];
    /* v172: 크리스탈 화음 상승 — 등급이 높을수록 배음·화음이 풍성해진다 */
    punch(170 + k * 6, 80, 0.22, 0.06, 900);
    crystal(f, { dur: 0.46, vol: 0.08, light: k < 2 });
    crystal(PENTA[Math.min(7, k + 1)], { dur: 0.4, vol: 0.046, delay: 0.05, light: true, sparkle: false });
    if (k >= 2) crystal(PENTA[Math.min(7, k + 2)], { dur: 0.42, vol: 0.036, delay: 0.1, light: true, sparkle: false });
    if (k >= 3) crystal(f * 2, { dur: 0.34, vol: 0.024, delay: 0.07, light: true, sparkle: false });
    return { tier: k + 1, pitch: f, idx: k, tone: 'genshin-fantasy' };
  });
}
function cafeServe(){
  return play('cafeServe', GAP.cafeServe, function(){
    /* v172: 성공 = 따뜻한 팝 + 크리스탈/글로켄슈필 3음 벨(배음 부드럽게) */
    tone({ freq: 420, to: 180, type: 'sine', cutoff: 1100, dur: 0.07, vol: 0.1, attack: 0.002 });
    crystal(1318.51, { dur: 0.52, vol: 0.062, delay: 0.02, light: true, sparkle: false });
    crystal(1760, { dur: 0.46, vol: 0.045, delay: 0.02, light: true, sparkle: true });
    crystal(2637.02, { dur: 0.34, vol: 0.024, delay: 0.026, light: true, sparkle: false });
    return { bell: true, tone: 'genshin-fantasy' };
  });
}
function cafeFail(){
  return play('cafeFail', GAP.cafeFail, function(){
    /* v172: 사각 버즈 폐지 — 따뜻한 저음 하강 2단(트라이앵글·낮은 컷오프)으로 은근하게 */
    tone({ freq: 220, to: 180, type: 'triangle', cutoff: 760, dur: 0.12, vol: 0.085, attack: 0.006 });
    tone({ freq: 180, to: 120, type: 'triangle', cutoff: 640, dur: 0.17, vol: 0.085, attack: 0.006, delay: 0.105 });
    noise({ type: 'lowpass', f0: 600, f1: 260, dur: 0.13, vol: 0.045, attack: 0.004, delay: 0.105 });
    return { fail: true, tone: 'genshin-fantasy' };
  });
}
function cafeBell(){
  return play('cafeBell', GAP.cafeBell, function(){
    /* v172: VIP 딩동 벨 — 크리스탈/하프 긴 여운, 고역 하이패스 폐지 */
    crystal(1318.51, { dur: 0.56, vol: 0.062, delay: 0, light: true, sparkle: false });
    crystal(1046.50, { dur: 0.82, vol: 0.07, delay: 0.28, light: true, sparkle: true });
    return { notes: 2, ding: 1318.51, dong: 1046.5, tone: 'genshin-fantasy' };
  });
}
function fishChomp(){
  return play('fishChomp', GAP.fishChomp, function(){
    tone({ freq: 180, to: 60, type: 'sine', cutoff: 520, dur: 0.1, vol: 0.3, attack: 0.002 });
    noise({ type: 'bandpass', f0: 1800, f1: 350, q: 1.1, dur: 0.09, vol: 0.17, attack: 0.0015 });
    noise({ type: 'bandpass', f0: 3000, f1: 2100, q: 1.4, dur: 0.035, vol: 0.05, attack: 0.002, delay: 0.012 }); /* v172: 고역 스냅 → 따뜻한 밴드패스 */
    noise({ type: 'lowpass', f0: 820, f1: 200, dur: 0.075, vol: 0.12, attack: 0.002, delay: 0.052 });
    return { chomp: true, tone: 'genshin-fantasy' };
  });
}
function fishSplash(){
  return play('fishSplash', GAP.fishSplash, function(){
    noise({ type: 'bandpass', f0: 1400, f1: 380, q: 0.8, dur: 0.32, vol: 0.16, attack: 0.01 });
    noise({ type: 'bandpass', f0: 2400, f1: 3600, q: 1.1, dur: 0.16, vol: 0.042, attack: 0.008, delay: 0.02 }); /* v172: 하이패스 → 밴드패스 */
    tone({ freq: 380, to: 720, type: 'sine', cutoff: 2600, dur: 0.08, vol: 0.06, attack: 0.004, delay: 0.08 });
    tone({ freq: 520, to: 980, type: 'sine', cutoff: 3000, dur: 0.07, vol: 0.05, attack: 0.004, delay: 0.16 });
    tone({ freq: 640, to: 1100, type: 'sine', cutoff: 3400, dur: 0.06, vol: 0.04, attack: 0.004, delay: 0.23 });
    return { splash: true, bubbles: 3, tone: 'genshin-fantasy' };
  });
}
function uiClick(){
  return play('uiClick', GAP.uiClick, function(){
    /* v172: 원신 다크 슬레이트+골드 UI — 따뜻한 목금 팝 + 은은한 크리스탈 글린트 */
    tone({ freq: 520, to: 380, type: 'triangle', cutoff: 1400, dur: 0.05, vol: 0.095, attack: 0.003 });
    tone({ freq: 240, to: 160, type: 'sine', cutoff: 700, dur: 0.055, vol: 0.065, attack: 0.003 });
    noise({ type: 'lowpass', f0: 900, f1: 420, dur: 0.022, vol: 0.032, attack: 0.0015 });
    crystal(783.99, { dur: 0.14, vol: 0.016, delay: 0.006, light: true, sparkle: false });
    return { click: true, tone: 'genshin-fantasy' };
  });
}
function uiTab(){
  return play('uiTab', GAP.uiTab, function(){
    /* v172: 탭 전환 — 글라스/골드 두 단 톡 + 부드러운 윤슬(하이패스 틱 폐지) */
    tone({ freq: 620, to: 660, type: 'triangle', cutoff: 1600, dur: 0.05, vol: 0.06, attack: 0.003 });
    tone({ freq: 780, to: 880, type: 'triangle', cutoff: 2000, dur: 0.065, vol: 0.06, attack: 0.003, delay: 0.04 });
    noise({ type: 'bandpass', f0: 1900, f1: 2600, q: 1.4, dur: 0.04, vol: 0.026, attack: 0.004, delay: 0.004 });
    return { tab: true, tone: 'genshin-fantasy' };
  });
}
function upgrade(){
  return play('upgrade', GAP.upgrade, function(){
    /* v172: 철컥(사각파 폐지 → 따뜻한 트라이앵글·낮은 컷오프) → 크리스탈/하프 상승 차임 */
    tone({ freq: 150, to: 70, type: 'triangle', cutoff: 620, dur: 0.085, vol: 0.12, attack: 0.003 });
    tone({ freq: 120, to: 50, type: 'sine', cutoff: 480, dur: 0.095, vol: 0.21, attack: 0.002 });
    noise({ type: 'bandpass', f0: 1100, f1: 480, q: 1.1, dur: 0.055, vol: 0.09, attack: 0.0015 });
    var notes = [1318.51, 1567.98, 2093.00];
    for (var i = 0; i < notes.length; i++) crystal(notes[i], { dur: 0.46, vol: 0.056 - i * 0.006, delay: 0.1 + i * 0.045, light: i === 2, sparkle: i === 2 });
    crystal(2637.02, { dur: 0.42, vol: 0.026, delay: 0.19, light: true, sparkle: false });
    return { clunk: true, ring: 3, tone: 'genshin-fantasy' };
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
  },
  /* v172(#71383): 원신 판타지 톤 리뉴얼 — 크리스탈/하프/글로켄슈필 + 따뜻한 금속 공명 */
  v172: {
    tone: V172_TONE.tone, crystalMaxCut: V172_TONE.crystalMaxCut, metalBand: V172_TONE.metalBand.slice(), metalCut: V172_TONE.metalCut,
    crystal: crystal, metalReso: metalReso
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
