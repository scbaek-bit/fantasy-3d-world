/* 🎵 몽글 용사단 사운드 — 진짜 녹음된 CC0 효과음/음악 + 따뜻한 리버브 + 합성 폴백 */
window.GameAudio = (function(){
  'use strict';
  const BASE = 'assets/audio/';
  const POOLS = {
    click: ['sfx-click-1.ogg'],
    swing: ['sfx-swing-1.ogg', 'sfx-swing-2.ogg', 'sfx-swing-3.ogg'],
    hit: ['sfx-hit-1.ogg', 'sfx-hit-2.ogg', 'sfx-hit-3.ogg'],
    crit: ['sfx-crit-1.ogg'],
    metal: ['sfx-metal-1.ogg'],
    hurt: ['sfx-hurt-1.ogg', 'sfx-hurt-2.ogg'],
    land: ['sfx-land-1.ogg'],
    wood: ['sfx-wood-1.ogg'],
    roll: ['sfx-roll-1.ogg'],
    jump: ['sfx-jump-1.ogg'],
    step: ['sfx-step-0.ogg', 'sfx-step-1.ogg', 'sfx-step-2.ogg', 'sfx-step-3.ogg', 'sfx-step-4.ogg'],
    mhurt: ['sfx-mhurt-1.ogg', 'sfx-mhurt-2.ogg'],
    mdie: ['sfx-mdie-1.ogg', 'sfx-mdie-2.ogg'],
    roar: ['sfx-roar-1.ogg', 'sfx-roar-2.ogg', 'sfx-roar-3.ogg'],
    coin: ['sfx-coin-1.ogg', 'sfx-coin-2.ogg'],
    gem: ['sfx-gem-1.ogg', 'sfx-gem-2.ogg', 'sfx-gem-3.ogg'],
    spell: ['sfx-spell-1.ogg']
  };

  let ctx = null, master = null, wet = null, noiseBuf = null;
  let muted = false, unlocked = false, loading = false, loadedCount = 0, totalCount = 0;
  const buffers = {}; // name -> [AudioBuffer]
  let bgmDay = null, bgmNight = null, bgmMood = 'day', bgmStarted = false;
  let bgmVol = 0.34;

  function makeReverb(c){
    const len = Math.floor(c.sampleRate * 1.25);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.4);
        d[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
    }
    const conv = c.createConvolver(); conv.buffer = buf;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    const g = c.createGain(); g.gain.value = 0.3;
    conv.connect(lp); lp.connect(g); g.connect(master);
    return conv;
  }

  function ensure(){
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ctx.destination);
      wet = makeReverb(ctx);
      const len = Math.floor(ctx.sampleRate * 0.8);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }

  function loadBuffers(){
    if (loading || !ctx) return; loading = true;
    const names = Object.keys(POOLS);
    totalCount = 0; names.forEach(n => { totalCount += POOLS[n].length; });
    names.forEach(name => {
      buffers[name] = buffers[name] || [];
      POOLS[name].forEach(file => {
        fetch(BASE + file).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('http ' + r.status)))
          .then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
          .then(buf => { buffers[name].push(buf); loadedCount++; })
          .catch(() => { loadedCount++; });
      });
    });
  }

  function makeBgmEl(file){
    const a = new Audio(BASE + file);
    a.loop = true; a.preload = 'none'; a.volume = 0; a.crossOrigin = 'anonymous';
    a.addEventListener('error', () => {});
    return a;
  }

  function ensureBgm(){
    if (bgmDay) return;
    try {
      bgmDay = makeBgmEl('bgm-village.mp3');
      bgmNight = makeBgmEl('bgm-mystic.ogg');
      try { bgmDay.preload = 'auto'; } catch (e) {}
    } catch (e) { bgmDay = null; bgmNight = null; }
  }

  function fadeBgm(){
    if (!bgmDay) return;
    const targetDay = (bgmStarted && !muted && bgmMood === 'day') ? bgmVol : 0;
    const targetNight = (bgmStarted && !muted && bgmMood === 'night') ? bgmVol * 0.9 : 0;
    try {
      bgmDay.volume = Math.max(0, Math.min(1, bgmDay.volume + (targetDay - bgmDay.volume) * 0.08));
      bgmNight.volume = Math.max(0, Math.min(1, bgmNight.volume + (targetNight - bgmNight.volume) * 0.08));
      if (bgmStarted && !muted) {
        if (bgmMood === 'day') { if (bgmDay.paused) bgmDay.play().catch(() => {}); if (!bgmNight.paused) bgmNight.pause(); }
        else { if (bgmNight.paused) bgmNight.play().catch(() => {}); if (!bgmDay.paused) bgmDay.pause(); }
      }
    } catch (e) {}
  }
  setInterval(fadeBgm, 120);
  /* v6 아기자기 환경음 스케줄러 (밤 귀뚜라미 / 모닥불 타닥) */
  let ambNight = false, ambFire = false, ambT = 0;
  setInterval(() => {
    if (!ctx || muted || !unlocked) return;
    ambT += 0.5;
    if (ambNight && Math.random() < 0.55) {
      const n = Math.random() < 0.5 ? 3 : 4;
      for (let i = 0; i < n; i++) tone({ freq: 4100 + Math.random() * 500, type: 'sine', cutoff: 6000, dur: 0.05, vol: 0.018, delay: i * 0.09, wet: 0.15 });
    }
    if (ambFire && Math.random() < 0.7) {
      noise({ type: 'bandpass', f0: 1800 + Math.random() * 1400, q: 2.2, dur: 0.07, vol: 0.05 + Math.random() * 0.04, attack: 0.004, wet: 0.05 });
      if (Math.random() < 0.28) noise({ type: 'lowpass', f0: 420, q: 0.8, dur: 0.16, vol: 0.06, attack: 0.01, wet: 0.05 });
    }
  }, 500);

  function playBuf(name, opt){
    opt = opt || {};
    if (!ctx || muted) return false;
    const pool = buffers[name];
    if (!pool || !pool.length) return false;
    try {
      const buf = pool[(Math.random() * pool.length) | 0];
      const t = ctx.currentTime + (opt.delay || 0);
      const src = ctx.createBufferSource(); src.buffer = buf;
      if (opt.rate) src.playbackRate.value = opt.rate;
      const g = ctx.createGain();
      const v = Math.max(0.0002, opt.vol == null ? 0.75 : opt.vol);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + (opt.attack || 0.006));
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(buf.duration / (opt.rate || 1), opt.dur || 9));
      src.connect(g); g.connect(master);
      if (opt.wet) { const wg = ctx.createGain(); wg.gain.value = opt.wet; g.connect(wg); wg.connect(wet); }
      src.start(t);
      return true;
    } catch (e) { return false; }
  }

  /* ---- v7 레이어드 임팩트 엔진 (L1 트랜지언트 · L2 서브 · L3 크런치 · L4 재질 · L5 치명 · L6 피니셔) ---- */
  let impactTimes = [], duckT = 0, baseMasterGain = 0.85;
  function duckBgm(amount, sec){
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(muted ? 0 : baseMasterGain * (1 - amount), t);
      master.gain.linearRampToValueAtTime(muted ? 0 : baseMasterGain, t + (sec || 0.16));
    } catch (e) {}
  }
  function impact(crit, stage, material){
    if (!ctx || muted) return;
    const st = Math.max(0, Math.min(2, stage == null ? (crit ? 1 : 0) : stage));
    const now = ctx.currentTime;
    impactTimes = impactTimes.filter(t => now - t < 0.09); impactTimes.push(now);
    const cap = impactTimes.length > 5 ? 0.55 : 1; // 동시 발음 상한 5 (초과 시 감쇠)
    const rate = 0.94 + Math.random() * 0.12;
    // L0 피니셔 프리-스웰
    if (st === 2) noise({ type: 'highpass', f0: 1800, f1: 5200, q: 0.7, dur: 0.07, vol: 0.1 * cap, attack: 0.06, wet: 0.1 });
    // L1 트랜지언트 (2–5kHz 클릭)
    noise({ type: 'highpass', f0: 2600 + Math.random() * 1400, q: 0.8, dur: 0.008, vol: 0.3 * cap, attack: 0.001, wet: 0.05 });
    // L2 서브 펀치 130→45Hz
    tone({ freq: 130 - st * 10, to: 45 - st * 4, type: 'sine', cutoff: 420, dur: 0.11 + st * 0.035, vol: (0.36 + st * 0.07) * cap, attack: 0.003, wet: 0.08 });
    // L3 바디: 샘플 + 밴드패스 크런치
    const ok = playBuf('hit', { vol: (0.86 + st * 0.08) * cap, rate: rate * (1.04 - st * 0.12), wet: 0.1 });
    if (!ok) noise({ type: 'lowpass', f0: 640 + st * 160, f1: 110, dur: 0.15 + st * 0.03, vol: 0.32 * cap, wet: 0.14 });
    noise({ type: 'bandpass', f0: 1600 - st * 200 + Math.random() * 500, f1: 520, q: 0.9, dur: 0.055 + st * 0.02, vol: (0.24 + st * 0.05) * cap, attack: 0.003, wet: 0.1 });
    // L4 재질 레이어
    const mat = material || 'flesh';
    if (mat === 'armor') { playBuf('metal', { vol: 0.55 * cap, rate: 0.95 + Math.random() * 0.1, wet: 0.22 }); tone({ freq: 2100 + Math.random() * 600, to: 1500, type: 'triangle', cutoff: 5200, dur: 0.15, vol: 0.1 * cap, wet: 0.3 }); }
    else if (mat === 'wood') { tone({ freq: 420 + Math.random() * 80, to: 150, type: 'triangle', cutoff: 1400, dur: 0.09, vol: 0.2 * cap, wet: 0.1 }); noise({ type: 'bandpass', f0: 900, q: 2.2, dur: 0.05, vol: 0.16 * cap, wet: 0.08 }); }
    else if (mat === 'ice') { tone({ freq: 3200, to: 2400, type: 'sine', cutoff: 6000, dur: 0.12, vol: 0.12 * cap, wet: 0.3 }); noise({ type: 'highpass', f0: 4200, dur: 0.05, vol: 0.14 * cap, wet: 0.2 }); }
    else if (mat === 'ghost') { noise({ type: 'bandpass', f0: 700, f1: 240, q: 1.6, dur: 0.24, vol: 0.2 * cap, attack: 0.03, wet: 0.35 }); tone({ freq: 320, to: 140, type: 'sine', cutoff: 900, dur: 0.22, vol: 0.1 * cap, wet: 0.3 }); }
    else if (mat === 'boss') { tone({ freq: 82, to: 32, type: 'sine', cutoff: 280, dur: 0.3, vol: 0.34 * cap, wet: 0.1 }); playBuf('metal', { vol: 0.4 * cap, rate: 0.72, wet: 0.24 }); noise({ type: 'lowpass', f0: 800, f1: 120, dur: 0.18, vol: 0.2 * cap, wet: 0.12 }); }
    else { noise({ type: 'lowpass', f0: 760, f1: 180, q: 0.8, dur: 0.06, vol: 0.16 * cap, attack: 0.002, wet: 0.08 }); }
    // L5 치명 액센트
    if (crit) {
      playBuf('crit', { vol: 0.85, wet: 0.22 }); playBuf('metal', { vol: 0.45, wet: 0.24 });
      tone({ freq: 1760, to: 2637, type: 'triangle', cutoff: 5200, dur: 0.22, vol: 0.15, attack: 0.002, wet: 0.35 });
      chime([1318.5, 1975.5, 2637], 0.085, 0.04, 0.5);
    }
    // L6 피니셔: 서브 붐 + BGM 덕킹
    if (st === 2) {
      noise({ type: 'lowpass', f0: 900, f1: 90, dur: 0.26, vol: 0.3 * cap, attack: 0.004, wet: 0.18 });
      tone({ freq: 60, to: 28, type: 'sine', cutoff: 240, dur: 0.28, vol: 0.42 * cap, attack: 0.004, wet: 0.12 });
      duckBgm(0.22, 0.17);
    }
  }
  function skinMaterial(key){
    if (!key) return 'flesh';
    if (['demon', 'demon2', 'dragon', 'dragon_lord'].indexOf(key) >= 0) return 'boss';
    if (['yeti', 'yeti2', 'yeti_king', 'ghost', 'ghostskull', 'ghost_king', 'hywirl'].indexOf(key) >= 0) return 'ice';
    if (['cactus', 'mushroom', 'mushroom_king'].indexOf(key) >= 0) return 'wood';
    if (['giant', 'orc', 'wizard', 'zombie'].indexOf(key) >= 0) return 'armor';
    return 'flesh';
  }

  /* 따뜻한 합성 폴백 (square/sawtooth 금지 — 사인·트라이앵글·필터 노이즈만) */
  function tone(o){
    if (!ctx || muted) return;
    try {
      const t = ctx.currentTime + (o.delay || 0), dur = o.dur || 0.22;
      const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, o.freq), t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
      flt.type = 'lowpass'; flt.frequency.setValueAtTime(o.cutoff || 2200, t);
      const v = Math.max(0.0002, o.vol == null ? 0.14 : o.vol);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.012));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(flt); flt.connect(g); g.connect(master);
      if (o.wet) { const wg = ctx.createGain(); wg.gain.value = o.wet; g.connect(wg); wg.connect(wet); }
      osc.start(t); osc.stop(t + dur + 0.04);
    } catch (e) {}
  }
  function noise(o){
    if (!ctx || muted || !noiseBuf) return;
    try {
      const t = ctx.currentTime + (o.delay || 0), dur = o.dur || 0.2;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass';
      f.frequency.setValueAtTime(Math.max(30, o.f0 || 900), t);
      if (o.f1) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1), t + dur);
      f.Q.value = o.q == null ? 1.1 : o.q;
      const g = ctx.createGain();
      const v = Math.max(0.0002, o.vol == null ? 0.16 : o.vol);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.015));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(master);
      if (o.wet) { const wg = ctx.createGain(); wg.gain.value = o.wet; g.connect(wg); wg.connect(wet); }
      src.start(t); src.stop(t + dur + 0.04);
    } catch (e) {}
  }
  function chime(freqs, vol, gap, dur){
    freqs.forEach((f, i) => {
      tone({ freq: f, type: 'triangle', cutoff: 2400, cutoffTo: 900, vol: vol || 0.07, delay: i * (gap || 0.07), dur: dur || 0.7, attack: 0.008, wet: 0.5 });
      tone({ freq: f * 2, type: 'sine', cutoff: 3200, vol: (vol || 0.07) * 0.3, delay: i * (gap || 0.07), dur: (dur || 0.7) * 0.6, attack: 0.006, wet: 0.4 });
    });
  }

  function unlock(){
    const c = ensure();
    if (c && c.state === 'suspended') { try { c.resume().catch(() => {}); } catch (e) {} }
    if (!unlocked) { unlocked = true; loadBuffers(); ensureBgm(); }
    if (!bgmStarted) {
      bgmStarted = true;
      try { if (bgmDay) bgmDay.play().catch(() => {}); } catch (e) {}
    }
    return c;
  }

  return {
    unlock,
    toggle(){ muted = !muted; if (master) master.gain.value = muted ? 0 : 0.85; fadeBgm(); return muted; },
    isMuted(){ return muted; },
    setMood(m){ bgmMood = m === 'night' ? 'night' : 'day'; fadeBgm(); },
    getMood(){ return bgmMood; },
    status(){ return { hasAC: !!(window.AudioContext || window.webkitAudioContext), unlocked, muted, bgmMood, buffers: buffers ? Object.keys(buffers).reduce((n, k) => n + buffers[k].length, 0) : 0, pending: totalCount - loadedCount }; },
    click(){ if (!playBuf('click', { vol: 0.55, wet: 0.1 })) tone({ freq: 420, to: 240, type: 'sine', cutoff: 1500, dur: 0.07, vol: 0.1, wet: 0.12 }); },
    whoosh(i){
      const rate = 2.0 - (i || 0) * 0.16;
      if (!playBuf('swing', { vol: i >= 2 ? 0.9 : 0.72, rate, wet: 0.16 })) {
        noise({ type: 'bandpass', f0: 420 + (i || 0) * 120, f1: 1600 + (i || 0) * 200, q: 1.3, dur: 0.22, vol: 0.16, attack: 0.03, wet: 0.24 });
      }
    },
    hit(crit, stage, material){ impact(crit, stage, material); },
    impact, skinMaterial,
    /* ---- v6 추가: 주문서/대장간/생활/펫/필살기/완벽회피 ---- */
    anvil(){ playBuf('metal', { vol: 0.9, rate: 0.95, wet: 0.2 }); tone({ freq: 1250, to: 880, type: 'triangle', cutoff: 4200, dur: 0.16, vol: 0.16, wet: 0.3 }); noise({ type: 'bandpass', f0: 2600, f1: 700, q: 2.4, dur: 0.09, vol: 0.2, wet: 0.18 }); },
    forgeSuccess(){ chime([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.095, 0.06, 0.85); playBuf('gem', { vol: 0.7, wet: 0.3 }); noise({ type: 'highpass', f0: 3000, dur: 0.3, vol: 0.08, wet: 0.25 }); },
    forgeFail(){ noise({ type: 'lowpass', f0: 700, f1: 140, q: 0.7, dur: 0.45, vol: 0.3, wet: 0.18 }); tone({ freq: 180, to: 68, type: 'triangle', cutoff: 600, dur: 0.36, vol: 0.18, wet: 0.2 }); },
    perfectDodge(){ const ok = playBuf('roll', { vol: 0.8, rate: 1.7, wet: 0.2 }); tone({ freq: 880, to: 1760, type: 'sine', cutoff: 4200, dur: 0.2, vol: 0.14, wet: 0.35 }); chime([1567.98, 2093, 2637], 0.075, 0.035, 0.5); },
    justStrike(){ playBuf('crit', { vol: 0.95, wet: 0.25 }); playBuf('metal', { vol: 0.6, wet: 0.25 }); tone({ freq: 220, to: 880, type: 'triangle', cutoff: 5000, dur: 0.2, vol: 0.16, wet: 0.3 }); },
    ult(){ tone({ freq: 174.61, to: 261.63, type: 'triangle', cutoff: 1300, dur: 0.6, vol: 0.1, attack: 0.08, wet: 0.45 }); chime([392, 523.25, 659.25, 783.99, 1046.5], 0.1, 0.05, 0.9); noise({ type: 'bandpass', f0: 400, f1: 3200, q: 1.0, dur: 0.5, vol: 0.18, wet: 0.3 }); },
    water(){ noise({ type: 'bandpass', f0: 1200, f1: 3200, q: 1.4, dur: 0.36, vol: 0.14, wet: 0.2 }); tone({ freq: 620, to: 980, type: 'sine', cutoff: 2400, dur: 0.16, vol: 0.05, wet: 0.3 }); },
    harvest(){ tone({ freq: 520, to: 1240, type: 'sine', cutoff: 3200, dur: 0.16, vol: 0.16, wet: 0.25 }); chime([880, 1318.5], 0.07, 0.05, 0.35); noise({ type: 'highpass', f0: 2600, dur: 0.08, vol: 0.08, wet: 0.15 }); },
    door(){ tone({ freq: 170, to: 120, type: 'triangle', cutoff: 700, dur: 0.42, vol: 0.1, wet: 0.25 }); noise({ type: 'bandpass', f0: 520, f1: 240, q: 1.8, dur: 0.4, vol: 0.07, wet: 0.2 }); },
    craft(){ noise({ type: 'bandpass', f0: 1700, f1: 720, q: 2.2, dur: 0.07, vol: 0.22, wet: 0.1 }); tone({ freq: 760, to: 520, type: 'triangle', cutoff: 2600, dur: 0.08, vol: 0.1, wet: 0.12 }); },
    petWhine(){ tone({ freq: 520, to: 360, type: 'sine', cutoff: 1500, dur: 0.36, vol: 0.07, wet: 0.2 }); tone({ freq: 440, to: 300, type: 'sine', cutoff: 1200, dur: 0.32, vol: 0.06, delay: 0.22, wet: 0.2 }); },
    petHappy(){ chime([783.99, 1046.5, 1318.5], 0.08, 0.05, 0.45); },
    bonk(){ tone({ freq: 340, to: 120, type: 'triangle', cutoff: 1000, dur: 0.14, vol: 0.22, wet: 0.1 }); noise({ type: 'lowpass', f0: 900, f1: 220, dur: 0.1, vol: 0.16, wet: 0.1 }); },
    eggShake(){ tone({ freq: 640, to: 760, type: 'triangle', cutoff: 2400, dur: 0.1, vol: 0.09, wet: 0.3 }); },
    eggPop(){ chime([783.99, 1046.5, 1318.5, 1567.98, 2093], 0.095, 0.06, 0.95); playBuf('gem', { vol: 0.85, wet: 0.35 }); },
    setAmbient(night, fire){ ambNight = !!night; ambFire = !!fire; },
    hurt(){
      if (!playBuf('hurt', { vol: 0.85, wet: 0.1 })) { tone({ freq: 175, to: 72, type: 'triangle', cutoff: 620, cutoffTo: 180, dur: 0.22, vol: 0.22, wet: 0.2 }); noise({ type: 'lowpass', f0: 380, f1: 110, dur: 0.18, vol: 0.22, wet: 0.16 }); }
    },
    roll(){ if (!playBuf('roll', { vol: 0.7, rate: 1.15, wet: 0.1 })) noise({ type: 'bandpass', f0: 260, f1: 720, q: 0.9, dur: 0.26, vol: 0.13, wet: 0.2 }); },
    jump(){ if (!playBuf('jump', { vol: 0.55, rate: 1.2, wet: 0.12 })) tone({ freq: 280, to: 520, type: 'sine', cutoff: 1400, dur: 0.16, vol: 0.1, wet: 0.25 }); },
    land(){ if (!playBuf('land', { vol: 0.7, wet: 0.08 })) noise({ type: 'lowpass', f0: 240, f1: 80, dur: 0.12, vol: 0.2, wet: 0.12 }); },
    step(surface){ if (surface === 'stone') { tone({ freq: 180 + Math.random() * 50, to: 90, type: 'triangle', cutoff: 900, dur: 0.07, vol: 0.09, wet: 0.12 }); noise({ type: 'bandpass', f0: 1100, q: 2, dur: 0.045, vol: 0.09, wet: 0.1 }); } playBuf('step', { vol: 0.3, rate: 0.92 + Math.random() * 0.2, wet: 0.05 }); },
    telegraph(){ if (!playBuf('roar', { vol: 0.55, rate: 1.25, wet: 0.25 })) { chime([698.46, 880], 0.05, 0.08, 0.3); } },
    bite(){ if (!playBuf('roar', { vol: 0.7, rate: 1.05, wet: 0.2 })) noise({ type: 'bandpass', f0: 440, f1: 190, q: 1.0, dur: 0.14, vol: 0.2, wet: 0.18 }); },
    monsterHurt(){ if (!playBuf('mhurt', { vol: 0.62, wet: 0.16 })) tone({ freq: 220, to: 120, type: 'triangle', cutoff: 900, dur: 0.16, vol: 0.14, wet: 0.2 }); },
    monsterDie(){ if (!playBuf('mdie', { vol: 0.75, wet: 0.2 })) tone({ freq: 260, to: 70, type: 'triangle', cutoff: 800, dur: 0.35, vol: 0.16, wet: 0.25 }); },
    defeat(){ if (!playBuf('mdie', { vol: 0.8, rate: 0.72, wet: 0.3 })) chime([523.25, 392, 329.63], 0.07, 0.11, 0.8); },
    respawn(){ if (!playBuf('spell', { vol: 0.6, wet: 0.35 })) chime([349.23, 440, 523.25, 659.25, 698.46], 0.065, 0.085, 0.8); },
    combo(n){
      if (!playBuf('gem', { vol: 0.42, rate: 1 + Math.min(8, n) * 0.06, wet: 0.25 })) chime([[349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880][Math.min(7, Math.max(0, n - 1))]], 0.065, 0, 0.45);
    },
    coin(){ if (!playBuf('coin', { vol: 0.6, wet: 0.15 })) chime([880, 1174.66], 0.06, 0.05, 0.4); },
    gem(){ if (!playBuf('gem', { vol: 0.6, wet: 0.3 })) chime([1046.5, 1318.5, 1567.98], 0.06, 0.06, 0.5); },
    wood(){ playBuf('wood', { vol: 0.8, rate: 0.95 + Math.random() * 0.15, wet: 0.1 }); },
    captureThrow(){ if (!playBuf('swing', { vol: 0.5, rate: 1.6, wet: 0.15 })) noise({ type: 'bandpass', f0: 700, f1: 1800, dur: 0.16, vol: 0.1, wet: 0.2 }); },
    captureShake(i){ tone({ freq: 520 + i * 90, to: 640 + i * 90, type: 'triangle', cutoff: 2400, dur: 0.12, vol: 0.08, wet: 0.3 }); },
    capturePop(){ playBuf('gem', { vol: 0.8, rate: 0.85, wet: 0.35 }); chime([783.99, 1046.5, 1318.5, 1567.98], 0.07, 0.06, 0.75); },
    rest(){ chime([523.25, 659.25, 783.99, 1046.5], 0.06, 0.09, 0.9); },
    horn(){ tone({ freq: 174.61, to: 261.63, type: 'triangle', cutoff: 1300, dur: 0.6, vol: 0.16, attack: 0.08, wet: 0.45 }); tone({ freq: 261.63, type: 'sine', cutoff: 1500, dur: 0.9, vol: 0.1, attack: 0.12, wet: 0.45 }); },
    bell(){ chime([392, 523.25, 659.25], 0.08, 0.02, 1.3); noise({ type: 'bandpass', f0: 1200, f1: 600, q: 2, dur: 0.5, vol: 0.1, wet: 0.4 }); },
    fire(){ noise({ type: 'lowpass', f0: 900, f1: 300, dur: 0.35, vol: 0.18, wet: 0.25 }); tone({ freq: 140, to: 70, type: 'sine', cutoff: 600, dur: 0.3, vol: 0.14, wet: 0.2 }); }
  };
})();
