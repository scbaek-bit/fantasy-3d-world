/* 🐾 보물 쿡! v7 — Animalese 말소리 (Animal Crossing식 절차적 포먼트 블립, WebAudio 전용) */
window.Animalese = (function(){
  'use strict';
  const VOICES = {
    mina:    { basePitch: 300, rate: 16, jitter: 1.0, vibrato: 0,   gain: 0.075 },
    onion:   { basePitch: 210, rate: 12, jitter: 1.5, vibrato: 0.014, gain: 0.07 },
    gren:    { basePitch: 110, rate: 10, jitter: 0.8, vibrato: 0,   gain: 0.085 },
    noris:   { basePitch: 240, rate: 20, jitter: 1.0, vibrato: 0,   gain: 0.07 },
    thief:   { basePitch: 180, rate: 14, jitter: 1.2, vibrato: 0,   gain: 0.07 },
    merchant:{ basePitch: 150, rate: 11, jitter: 1.0, vibrato: 0,   gain: 0.055 },
    dragon:  { basePitch: 75,  rate: 6,  jitter: 0.6, vibrato: 0,   rumbly: true, gain: 0.11 },
    hero:    { basePitch: 340, rate: 17, jitter: 1.1, vibrato: 0,   gain: 0.08 },
    system:  { basePitch: 420, rate: 18, jitter: 0.5, vibrato: 0,   gain: 0.045 }
  };
  // 모음 포먼트 (F1, F2) — 설계서 §3.3
  const VOWELS = {
    a: [800, 1200], e: [500, 1900], i: [300, 2300], o: [500, 900], u: [350, 800], y: [300, 1500]
  };
  const HANGUL_V = ['a', 'a', 'a', 'a', 'e', 'e', 'e', 'e', 'o', 'o', 'o', 'o', 'u', 'u', 'u', 'u', 'i', 'i', 'i', 'i', 'e'];
  const CONS = 'ㄱㄲㄳㄴㄵㄶㄷㄸㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅃㅄㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  let ctx = null, master = null, muted = false, unlocked = false;
  let vol = 0.80; // v7.5: 말소리 볼륨 (0~1)
  const active = []; // current scheduled oscillators (for stop)
  let lastBlipAt = 0;

  function ensure(){
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC({ latencyHint: 'playback' }); } catch (eLat) { ctx = new AC(); }
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9 * vol; master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function unlock(){
    const c = ensure(); if (!c) return;
    if (c.state === 'suspended') { try { c.resume().catch(() => {}); } catch (e) {} }
    unlocked = true;
  }
  function setMuted(v){ muted = !!v; if (master) master.gain.value = muted ? 0 : 0.9 * vol; if (muted) stop(); }
  function isMuted(){ return muted; }
  function setVolume(v){ vol = Math.max(0, Math.min(1, +v || 0)); if (master) master.gain.value = muted ? 0 : 0.9 * vol; return vol; }
  function getVolume(){ return vol; }

  /* 한 글자를 음절 블립으로: 모음 포먼트 밴드패스 45~55ms + 자음 노이즈 12ms */
  function blipChar(ch, voiceName, i){
    if (muted) return 0;
    const c = ctx || ensure(); if (!c || !unlocked) return 0;
    const V = VOICES[voiceName] || VOICES.mina;
    const code = ch.charCodeAt(0);
    let vowel = 'a', cons = false, bang = 0;
    if (code >= 0xAC00 && code <= 0xD7A3) {
      const idx = code - 0xAC00;
      const vIdx = Math.floor((idx % 588) / 28);
      vowel = HANGUL_V[Math.min(HANGUL_V.length - 1, vIdx)] || 'a';
      cons = idx >= 28; // 초성이 있으면 자음 노이즈
    } else if (/[aeiou]/i.test(ch)) {
      vowel = ch.toLowerCase(); cons = i > 0;
    } else if (/[bdfhkmpstz]/i.test(ch)) {
      cons = true; vowel = 'e';
    } else if (ch === '?') { bang = 2; vowel = 'i'; }
    else if (ch === '!') { bang = 3; vowel = 'a'; }
    else if (/\s/.test(ch) || /[.,…~'"()]/.test(ch)) return 0; // 공백·문장부호 정지
    else { cons = true; vowel = 'a'; }
    const now = c.currentTime;
    if (now - lastBlipAt < 0.045) return 0; // 최소 45ms 간격
    lastBlipAt = now;
    const jit = 1 + (Math.random() * 2 - 1) * (V.jitter || 0) * 0.03;
    const f = [VOWELS[vowel] ? VOWELS[vowel][0] : 600, VOWELS[vowel] ? VOWELS[vowel][1] : 1400];
    const semis = Math.pow(2, (bang * 2) / 12);
    const gainVal = V.gain * (bang === 3 ? 1.26 : 1);
    const dur = 0.05;
    try {
      // 모음 포먼트 2밴드
      for (let k = 0; k < 2; k++) {
        const tent = 1 - ((V.basePitch * jit) % 1) * 0.0; // noop anchor
        const osc = c.createOscillator();
        osc.type = k === 0 ? 'sawtooth' : 'triangle';
        const base = (V.rumbly ? f[k] * 0.28 : f[k] * 0.46) * (V.basePitch / 300) * jit;
        osc.frequency.setValueAtTime(Math.max(30, base * semis * tent), now);
        if (bang) osc.frequency.linearRampToValueAtTime(Math.max(30, base * semis * 1.06), now + dur);
        if (V.vibrato) osc.frequency.linearRampToValueAtTime(Math.max(30, base * semis), now + dur * 0.5);
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f[k] * (V.rumbly ? 0.55 : 1); bp.Q.value = 4.5;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainVal * (k === 0 ? 1 : 0.55)), now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(bp); bp.connect(g); g.connect(master);
        osc.start(now); osc.stop(now + dur + 0.02);
        active.push(osc);
      }
      if (cons) {
        const len = Math.floor(c.sampleRate * 0.03);
        const buf = c.createBuffer(1, len, c.sampleRate);
        const d = buf.getChannelData(0);
        for (let n = 0; n < len; n++) d[n] = (Math.random() * 2 - 1) * (1 - n / len);
        const src = c.createBufferSource(); src.buffer = buf;
        const hp = c.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = V.rumbly ? 1200 : 2500; hp.Q.value = 1.4;
        const cg = c.createGain(); cg.gain.value = gainVal * 0.5;
        src.connect(hp); hp.connect(cg); cg.connect(master);
        src.start(now);
      }
      if (V.rumbly && bang === 0 && Math.random() < 0.4) {
        const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.setValueAtTime(52, now); o2.frequency.exponentialRampToValueAtTime(38, now + 0.16);
        const g2 = c.createGain(); g2.gain.setValueAtTime(0.0001, now); g2.gain.exponentialRampToValueAtTime(0.06, now + 0.01); g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        o2.connect(g2); g2.connect(master); o2.start(now); o2.stop(now + 0.2); active.push(o2);
      }
    } catch (e) {}
    while (active.length > 24) { const o = active.shift(); try { o.stop(); } catch (e) {} }
    return 1;
  }

  /* 전체 문장을 한번에 (컷신 자막용) — 글자 수 × rate 간격으로 예약 재생 */
  let timer = null;
  function speak(text, voiceName, opt){
    opt = opt || {};
    unlock();
    if (timer) { clearInterval(timer); timer = null; }
    const V = VOICES[voiceName] || VOICES.mina;
    const step = opt.step || (1 / (V.rate * 0.5)); // 글자당 간격(초) → rate 16이면 약 0.125s
    let i = 0; const chars = Array.from(String(text || ''));
    const tick = () => {
      let n = 0;
      while (i < chars.length && n < (opt.chunk || 1)) { blipChar(chars[i], voiceName, i); i++; n++; }
      if (i >= chars.length) { clearInterval(timer); timer = null; if (opt.onEnd) opt.onEnd(); }
    };
    tick();
    timer = setInterval(tick, Math.max(45, step * 1000));
  }
  function stop(){
    if (timer) { clearInterval(timer); timer = null; }
    active.forEach(o => { try { o.stop(); } catch (e) {} }); active.length = 0;
  }
  return { VOICES, unlock, blipChar, speak, stop, setMuted, isMuted, setVolume, getVolume, status(){ return { hasAC: !!ctx, unlocked, muted, volume: vol, gain: master ? +master.gain.value.toFixed(3) : null }; } };
})();
