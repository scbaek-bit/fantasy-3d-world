/* 🎵 보물 쿡! 사운드 — 진짜 녹음된 CC0 효과음/음악 + 따뜻한 리버브 + 합성 폴백 */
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
    spell: ['sfx-spell-1.ogg'],
    /* v7.9 — 진짜 녹음 CC0 보이스/무기 충돌/금속 타격 (HaelDB yelling, Kenney Voiceover Fighter, StarNinjas Sword, BMacZero Metal Impacts, LPC clangs) */
    atkvoice: ['voice-attack-1.ogg','voice-attack-2.ogg','voice-attack-3.ogg','voice-attack-4.ogg','voice-attack-5.ogg','voice-attack-6.ogg','voice-attack-7.ogg','voice-attack-8.ogg','voice-attack-9.ogg','voice-attack-10.ogg'],
    jumpvoice: ['voice-jump-1.ogg','voice-jump-2.ogg','voice-jump-3.ogg'],
    hurtvoice: ['voice-hurt-1.ogg','voice-hurt-2.ogg','voice-hurt-3.ogg','voice-hurt-4.ogg'],
    cheer: ['voice-cheer-1.ogg','voice-cheer-2.ogg','voice-cheer-3.ogg','voice-cheer-4.ogg'],
    ko: ['voice-ko-1.ogg','voice-ko-2.ogg','voice-ko-3.ogg'],
    clash: ['clash-1.ogg','clash-2.ogg','clash-3.ogg','clash-4.ogg','clash-5.ogg','clash-6.ogg','clash-7.ogg','clash-8.ogg','clash-9.ogg','clash-10.ogg'],
    slash: ['slash-1.ogg','slash-2.ogg','slash-3.ogg','slash-4.ogg','slash-5.ogg','slash-6.ogg'],
    clink: ['metal-clink-1.ogg','metal-clink-2.ogg','metal-clink-3.ogg'],
    clang: ['metal-clang-1.ogg','metal-clang-2.ogg','metal-clang-3.ogg','metal-clang-4.ogg'],
    bing: ['metal-bing.ogg'],
    bong: ['metal-bong.ogg'],
    thudm: ['metal-thud-1.ogg','metal-thud-2.ogg'],
    annFight: ['ann-fight.ogg'], annCombo: ['ann-combo.ogg'], annComboBreaker: ['ann-combo-breaker.ogg'],
    annWinner: ['ann-winner.ogg'], annYouWin: ['ann-you-win.ogg'], annYouLose: ['ann-you-lose.ogg'],
    annChoose: ['ann-choose-character.ogg'], annPrepare: ['ann-prepare.ogg'], annReady: ['ann-ready.ogg'],
    annMultiKill: ['ann-multi-kill.ogg'], annFlawless: ['ann-flawless.ogg'], annFinalRound: ['ann-final-round.ogg'],
    annSuddenDeath: ['ann-sudden-death.ogg'], annGameOver: ['ann-game-over.ogg'],
    /* v9.1 Kenney CC0 — 오락실 · UI · 카지노 · 디지털 · 징글 */
    uiSelect: ['kn-ui-select1.ogg', 'kn-ui-select2.ogg', 'kn-ui-select3.ogg'],
    uiClick: ['kn-ui-click1.ogg', 'kn-ui-click2.ogg'],
    uiOpen: ['kn-ui-open1.ogg'], uiClose: ['kn-ui-close1.ogg'], uiConfirm: ['kn-ui-confirm1.ogg'], uiError: ['kn-ui-error1.ogg'],
    uiToggle: ['kn-ui-toggle1.ogg'], uiQuestion: ['kn-ui-question1.ogg'], uiDrop: ['kn-ui-drop1.ogg'], uiMax: ['kn-ui-max1.ogg'],
    casCard: ['kn-cas-card1.ogg', 'kn-cas-card2.ogg', 'kn-cas-card3.ogg'], casPlace: ['kn-cas-place1.ogg'], casChip: ['kn-cas-chip1.ogg'],
    casShake: ['kn-cas-shake1.ogg'], casThrow: ['kn-cas-throw1.ogg'],
    digLaser: ['kn-dig-laser1.ogg', 'kn-dig-laser2.ogg', 'kn-dig-laser3.ogg'], digPower: ['kn-dig-power1.ogg', 'kn-dig-power2.ogg', 'kn-dig-power3.ogg'],
    digPhase: ['kn-dig-phase1.ogg'], digUp: ['kn-dig-up1.ogg'], digPep: ['kn-dig-pep1.ogg', 'kn-dig-pep2.ogg'], digZap: ['kn-dig-zap1.ogg'],
    jingleWin1: ['kn-jingle-win1.ogg'], jingleWin2: ['kn-jingle-win2.ogg'], jingleLevel: ['kn-jingle-levelup.ogg'], jingleJackpot: ['kn-jingle-jackpot.ogg']
  };

  let ctx = null, master = null, wet = null, noiseBuf = null;
  let sfxGain = null, musicGain = null;
  /* v7.5: 개별 볼륨 (0~1) — BGM / 효과음 / 말소리 슬라이더와 연동 */
  const vol = { bgm: 0.62, sfx: 0.95, voice: 0.95 };
  /* v106: iOS(iPhone/iPad) 백그라운드 BGM 부담 축소 플래그 */
  const BGM_LIGHT = (function(){ try { return /iP(hone|ad|od)/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1); } catch (e) { return false; } })();
  let muted = false, unlocked = false, loading = false, loadedCount = 0, totalCount = 0;
  /* v86(?v=86): 사운드 설정 영속 — 음소거·볼륨을 localStorage 에도 저장해 새로고침/재진입 직후에도 유지 */
  const PREF_KEY = 'cpl-audio-pref-v1';
  function readPref(){ try { const j = JSON.parse(localStorage.getItem(PREF_KEY) || 'null'); return (j && typeof j === 'object') ? j : null; } catch (e) { return null; } }
  function writePref(){ try { localStorage.setItem(PREF_KEY, JSON.stringify({ muted: !!muted, bgm: vol.bgm, sfx: vol.sfx, voice: vol.voice })); } catch (e) {} }
  (function initPref(){ const p = readPref(); if (!p) return; try { if (typeof p.muted === 'boolean') muted = p.muted; if (typeof p.bgm === 'number') vol.bgm = Math.max(0, Math.min(1, p.bgm)); if (typeof p.sfx === 'number') vol.sfx = Math.max(0, Math.min(1, p.sfx)); if (typeof p.voice === 'number') vol.voice = Math.max(0, Math.min(1, p.voice)); } catch (e) {} })();
  const buffers = {}; // name -> [AudioBuffer]
  let bgmDay = null, bgmNight = null, bgmMood = 'day', bgmStarted = false;
  const bgmEls = {}; const BGM_FILES = { plaza: 'kn-bgm-plaza.ogg', cafe: 'kn-bgm-cafe.ogg', arena: 'kn-bgm-dungeon.ogg', arcade: 'kn-bgm-arcade.ogg', night: 'bgm-mystic.ogg' };
  // v9.5 (#39826): 존별 BGM — plaza/forest/lake/citadel/dungeon/cafe/arena/arcade (+night)
  /* v111: 장면·바이옴별 BGM 무드 — snow(글로켄슈필·윈드벨) · aqua(수중 아르페지오) · rush/survival(업템포 펄스) */
  const MOOD_ALIAS = { day: 'plaza', plaza: 'plaza', forest: 'forest', lake: 'lake', citadel: 'citadel', dungeon: 'dungeon', cafe: 'cafe', arena: 'arena', arcade: 'arcade', casino: 'arcade', night: 'night', snow: 'snow', snowfield: 'snow', frost: 'snow', aqua: 'aqua', underwater: 'aqua', mg_aqua: 'aqua', rush: 'mg_rush', survival: 'mg_survival', /* v152(#66941): 마을 안전 구역(village) ↔ 몬스터 구역(danger) */ village: 'village', safe: 'village', danger: 'danger', field: 'danger', combat: 'danger' };
  let bgmVol = 0.34;
  /* v7.3 다이내믹 BGM: 마을 ↔ 전투 ↔ 보스 (1.2초 크로스페이드 + 절차적 리듬 레이어) */
  let combatMode = 'none', combatBus = null, bossBus = null, seqStep = 0, seqNext = 0;
  function ensureCombatBuses(){
    if (combatBus || !ctx) return;
    try {
      combatBus = ctx.createGain(); combatBus.gain.value = 0; combatBus.connect(musicGain || master);
      bossBus = ctx.createGain(); bossBus.gain.value = 0; bossBus.connect(musicGain || master);
    } catch (e) { combatBus = null; bossBus = null; }
  }
  function setCombatMode(m){
    combatMode = m === 'boss' ? 'boss' : (m === 'combat' ? 'combat' : 'none');
    ensureCombatBuses();
    if (!ctx || !combatBus || !bossBus) return;
    try {
      const t = ctx.currentTime;
      const targetC = combatMode === 'combat' ? 0.9 : 0.0, targetB = combatMode === 'boss' ? 0.95 : 0.0;
      combatBus.gain.cancelScheduledValues(t); bossBus.gain.cancelScheduledValues(t);
      combatBus.gain.setValueAtTime(combatBus.gain.value, t); bossBus.gain.setValueAtTime(bossBus.gain.value, t);
      combatBus.gain.linearRampToValueAtTime(targetC, t + 1.2);
      bossBus.gain.linearRampToValueAtTime(targetB, t + 1.2);
      if (combatMode !== 'none' && ctx.state !== 'running') safeResume();
    } catch (e) {}
    fadeBgm();
  }
  /* v111: 전투/보스 리듬 레이어 — 스케줄 루프에서 객체·배열 리터럴을 만들지 않는다 (GC 0 지향) */
  const SEQ_BASS_COMBAT = [82.41, 82.41, 98.0, 73.42, 82.41, 82.41, 110.0, 61.74];
  const SEQ_ARP_COMBAT = [329.63, 392.0, 493.88, 587.33];
  const SEQ_BASS_BOSS = [65.41, 65.41, 73.42, 61.74, 65.41, 65.41, 77.78, 55.0];
  const SEQ_CHORD_BOSS = [130.81, 123.47, 146.83, 110.0];
  function seqNote(t, type, freq, to, cutoff, dur, vol, bus){
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq < 20 ? 20 : freq, t);
      if (to) osc.frequency.exponentialRampToValueAtTime(to < 20 ? 20 : to, t + dur);
      flt.type = 'lowpass'; flt.frequency.value = cutoff;
      const v = vol < 0.0002 ? 0.0002 : vol;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(flt); flt.connect(g); g.connect(bus || musicGain || master); osc.start(t); osc.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function seqNoise(t, type, f0, q, dur, vol, bus){
    if (!ctx || muted || !noiseBuf) return;
    try {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(bus || musicGain || master); src.start(t); src.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function musicTick(){
    if (!ctx || muted || !unlocked || combatMode === 'none' || ctx.state !== 'running') return;
    if (document.hidden) { seqNext = 0; return; } /* v111: 백그라운드 탭에서는 전투 레이어도 정지 */
    ensureCombatBuses(); if (!combatBus || !bossBus) return;
    const boss = combatMode === 'boss';
    const bus = boss ? bossBus : combatBus;
    const spb = boss ? 0.108 : 0.126;
    const now = ctx.currentTime;
    if (seqNext < now) seqNext = now + 0.06;
    if (seqNext > now + 0.45) seqNext = now + 0.06;
    let guard = 0;
    while (seqNext < now + 0.25 && guard++ < 8) {
      const t = seqNext;
      const st = seqStep & 7, bar4 = (seqStep >> 3) & 3;
      if (!boss) {
        if (st === 0 || st === 3 || st === 6) seqNote(t, 'sine', 118, 44, 300, 0.15, 0.5, bus);
        if (st === 2 || st === 6) seqNoise(t, 'bandpass', 1700, 0.9, 0.09, 0.16, bus);
        if ((st & 1) === 1) seqNoise(t, 'highpass', 6500, 0.7, 0.03, 0.07, bus);
        if ((st & 1) === 0) seqNote(t, 'triangle', SEQ_BASS_COMBAT[st], 0, 480, spb * 1.7, 0.26, bus);
        if ((st & 1) === 0) seqNote(t + spb * 0.5, 'triangle', SEQ_ARP_COMBAT[(seqStep >> 1) & 3], 0, 2200, 0.11, 0.085, bus);
      } else {
        if (st === 0 || st === 2 || st === 3 || st === 5 || st === 7) seqNote(t, 'sine', 96, 36, 280, 0.17, 0.55, bus);
        if (st === 2 || st === 6) seqNoise(t, 'bandpass', 1400, 0.8, 0.12, 0.2, bus);
        if ((st & 1) === 1) seqNoise(t, 'highpass', 5600, 0.7, 0.035, 0.08, bus);
        if ((st & 1) === 0) seqNote(t, 'triangle', SEQ_BASS_BOSS[st], 0, 420, spb * 1.7, 0.3, bus);
        if (st === 0) seqNote(t, 'triangle', SEQ_CHORD_BOSS[bar4], 0, 700, 0.55, 0.14, bus);
        if ((seqStep & 15) === 0) seqNoise(t, 'highpass', 3800, 0.7, 0.3, 0.1, bus);
      }
      seqNext += spb; seqStep++;
    }
  }
  setInterval(musicTick, 60);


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
      try { ctx = new AC({ latencyHint: 'playback' }); } catch (eLat) { ctx = new AC(); } /* v106: iOS 경합 완화 — playback latencyHint */
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.92; try {
        /* v135: 안전 마감 — 소프트 컴프레서(-14dB·8:1) → 브릭월 리미터(-3dB·20:1) 2단 체인으로 찢어짐 0 */
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 8; comp.attack.value = 0.002; comp.release.value = 0.16; window.__v79Comp = comp;
        let lim = null; try { lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.06; window.__v135Limiter = lim; } catch (eLim) { lim = null; }
        master.connect(comp); if (lim) { comp.connect(lim); lim.connect(ctx.destination); } else { comp.connect(ctx.destination); }
      } catch (e) { master.connect(ctx.destination); }
      sfxGain = ctx.createGain(); sfxGain.gain.value = vol.sfx; sfxGain.connect(master);
      musicGain = ctx.createGain(); musicGain.gain.value = vol.bgm; musicGain.connect(master);
      wet = makeReverb(ctx);
      const len = Math.floor(ctx.sampleRate * 0.8);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }

  /* v129: AudioContext.resume()/suspend() 안전 호출 — 미지원 · undefined 반환 · 동기 예외 · 거부(Promise) 모두 무해
     (첫 터치 전 · iOS 인터럽션 · 모바일 절전 복귀에서 예외 0)
     v141: resume() Promise 가 진행 중이면 중복 호출하지 않는다 — 복귀·첫 터치(pointerdown·touchstart·click…)가
     한꺼번에 들어와도 resume 요청 1건만 유지(Pending Promise 누수 0). 완료/실패 시 해제되어 다음 복귀에서 재시도.
     v146(#65250): 모바일 WebView·삼성 인터넷에서 resume() Promise 가 resolve/reject 없이 묶여도 락이 영구 고착되지 않게
      ① 1.5초 초과한 pending 은 stale 해제 후 재시도  ② 유저 제스처(force: _wake·unlock)는 비-제스처 pending 락을 밀어내고 재시도.
      같은 제스처에서 겹치는 6개 이벤트(pointerdown·touchstart·touchend·mousedown·click·keydown)는 제스처 pending 1건으로 합친다. */
  let _resumePending = null;
  const RESUME_PENDING_TTL_MS = 1500;
  function safeResume(force){
    try {
      if (!ctx || typeof ctx.resume !== 'function') return false;
      if (ctx.state === 'running') { _resumePending = null; return true; }
      const now = Date.now();
      if (_resumePending) {
        const same = _resumePending.state === ctx.state;
        const stale = (now - (_resumePending.at || 0)) > RESUME_PENDING_TTL_MS;
        const supersede = !!force && !_resumePending.gesture; /* 유저 제스처는 비-제스처 대기 락을 무시하고 재시도 */
        if (same && !stale && !supersede) return true;
      }
      const p = ctx.resume();
      if (p && typeof p.then === 'function' && Object.prototype.toString.call(p) === '[object Promise]') {
        const token = { p: p, state: ctx.state, at: now, gesture: !!force };
        _resumePending = token;
        const clear = () => { if (_resumePending === token) _resumePending = null; };
        try { p.then(clear, clear); } catch (e) { clear(); }
      } else if (p && typeof p.catch === 'function') { try { p.catch(() => {}); } catch (e) {} }
      return true;
    } catch (e) { return false; }
  }
  function safeSuspend(){
    try {
      if (!ctx || typeof ctx.suspend !== 'function') return false;
      if (ctx.state !== 'running') return true;
      _resumePending = null;
      const p = ctx.suspend();
      if (p && typeof p.catch === 'function') { try { p.catch(() => {}); } catch (e) {} }
      return true;
    } catch (e) { return false; }
  }
  function safePlay(el){
    try {
      if (!el || el.paused === false || typeof el.play !== 'function') return;
      const p = el.play();
      if (p && typeof p.catch === 'function') { try { p.catch(() => {}); } catch (e) {} }
    } catch (e) {}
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
      ['plaza', 'cafe', 'arena', 'arcade', 'night'].forEach(k => { bgmEls[k] = makeBgmEl(BGM_FILES[k]); });
      bgmDay = bgmEls.plaza; bgmNight = bgmEls.night;
      try { bgmDay.preload = 'auto'; } catch (e) {}
    } catch (e) { bgmDay = null; bgmNight = null; }
  }

  /* 5가지 무드 BGM 크로스페이드 (광장 / 카페 / 결투장·던전 / 오락실 / 밤) */
  function fadeBgm(){
    // v9.2: 짧은 10초 루프 HTMLAudio 대신 절차적 Web Audio 편곡(BGM 엔진)을 사용한다 — 여기서는 기존 요소만 조용히 정지
    try { ['plaza', 'cafe', 'arena', 'arcade', 'night'].forEach(k => { const el = bgmEls[k]; if (el && !el.paused) { try { el.pause(); } catch (e) {} } }); } catch (e) {}
  }
  setInterval(fadeBgm, 500);

  /* ================================================================ v9.2 절차적 BGM 엔진
     16~32마디(≥30~70초) 무중단 · currentTime 룩어헤드 스케줄링 · 저역통과 필터 + 소프트 컴프레서 · 무드별 크로스페이드 */
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const MARIMBA_SEQ = [0, 2, 1, 3, 2, 3, 1, 2]; /* v161: 마림바 오스티나토 패턴 */
  const CH = { 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10], 'm9': [0, 3, 7, 10, 14], 'maj9': [0, 4, 7, 11, 14], '7sus': [0, 5, 7, 10], 'add9': [0, 4, 7, 14], 'm7b5': [0, 3, 6, 10], 'six': [0, 4, 7, 9], 'maj': [0, 4, 7], 'm': [0, 3, 7] };
  // 각 곡: 16 또는 32마디 · 코드 진행(마디마다) · 멜로디(8마디 프레이즈 × 섹션) · 아르페지오 · 베이스
  const BGM_SONGS = {
    plaza: {
      name: '햇살 광장', bpm: 82, bars: 16, beatPerBar: 4, cutoff: 3100, padVol: 0.052, padType: 'triangle', bassVol: 0.082, arpVol: 0.036, arpDiv: 2, arpPattern: [0, 1, 2, 3, 2, 1, 2, 3], melVol: 0.05, swing: 0.05, musicBox: true, ukulele: true,
      chords: [[60, 'maj7'], [57, 'm7'], [53, 'maj7'], [55, '7sus'], [60, 'maj7'], [52, 'm7'], [53, 'maj9'], [55, '7sus'], [57, 'm7'], [53, 'maj7'], [60, 'maj7'], [55, 'six'], [53, 'maj7'], [52, 'm7'], [50, 'm7'], [55, '7sus']],
      melody: [
        [[0, 76, 1.5], [1.5, 79, 0.5], [2, 76, 1], [3, 74, 1]], [[0, 72, 2], [2, 74, 1], [3, 76, 1]], [[0, 77, 1.5], [1.5, 76, 0.5], [2, 74, 1], [3, 72, 1]], [[0, 74, 2.5], [3, 72, 0.5], [3.5, 71, 0.5]],
        [[0, 76, 1], [1, 79, 1], [2, 81, 1.5], [3.5, 79, 0.5]], [[0, 76, 1.5], [1.5, 74, 0.5], [2, 72, 2]], [[0, 74, 1], [1, 76, 1], [2, 77, 1.5], [3.5, 76, 0.5]], [[0, 74, 2], [2, 71, 1], [3, 72, 1]],
        [[0, 76, 1], [1, 79, 0.5], [1.5, 76, 0.5], [2, 72, 1], [3, 72, 1]], [[0, 72, 1.5], [1.5, 74, 0.5], [2, 76, 1], [3, 74, 1]], [[0, 79, 1.5], [1.5, 76, 0.5], [2, 74, 1], [3, 72, 1]], [[0, 74, 2], [2, 76, 0.5], [2.5, 74, 0.5], [3, 72, 1]],
        [[0, 77, 1], [1, 76, 0.5], [1.5, 74, 0.5], [2, 72, 1.5], [3.5, 74, 0.5]], [[0, 76, 1], [1, 72, 1], [2, 71, 1], [3, 74, 1]], [[0, 74, 1], [1, 71, 1], [2, 69, 1], [3, 72, 1]], [[0, 74, 2], [2, 76, 1], [3, 79, 1]]
      ]
    },
    cafe: {
      name: '포근한 카페', bpm: 76, bars: 16, beatPerBar: 4, cutoff: 2600, padVol: 0.056, padType: 'sine', bassVol: 0.075, arpVol: 0.032, arpDiv: 2, arpPattern: [0, 2, 1, 3, 2, 1, 3, 2], melVol: 0.048, swing: 0.08,
      chords: [[53, 'maj7'], [50, 'm7'], [46, 'maj7'], [48, 'add9'], [53, 'maj9'], [52, 'm7'], [50, 'm7'], [48, '7sus'], [53, 'maj7'], [57, 'm7'], [58, 'maj7'], [55, 'maj7'], [53, 'maj7'], [50, 'm7'], [46, 'maj7'], [48, 'add9']],
      melody: [
        [[0, 72, 1], [1, 77, 1.5], [2.5, 76, 0.5], [3, 72, 1]], [[0, 74, 1], [1, 77, 1], [2, 81, 2]], [[0, 79, 1.5], [1.5, 77, 0.5], [2, 74, 1], [3, 72, 1]], [[0, 76, 2], [2, 72, 1], [3, 69, 1]],
        [[0, 72, 1], [1, 76, 1], [2, 77, 1.5], [3.5, 76, 0.5]], [[0, 74, 2], [2, 72, 1], [3, 74, 1]], [[0, 77, 1], [1, 74, 1], [2, 72, 2]], [[0, 74, 1.5], [1.5, 76, 0.5], [2, 72, 2]],
        [[0, 81, 1], [1, 77, 1], [2, 76, 1.5], [3.5, 72, 0.5]], [[0, 74, 1], [1, 76, 1], [2, 77, 2]], [[0, 74, 1.5], [1.5, 72, 0.5], [2, 70, 1], [3, 69, 1]], [[0, 70, 2], [2, 72, 1], [3, 74, 1]],
        [[0, 72, 1], [1, 77, 1], [2, 76, 1], [3, 74, 1]], [[0, 72, 1.5], [1.5, 69, 0.5], [2, 74, 2]], [[0, 77, 1], [1, 74, 1], [2, 72, 1.5], [3.5, 69, 0.5]], [[0, 72, 2], [2, 76, 1], [3, 72, 1]]
      ]
    },
    night: {
      name: '달빛 자장가', bpm: 68, bars: 16, beatPerBar: 4, cutoff: 2400, padVol: 0.06, padType: 'sine', bassVol: 0.07, arpVol: 0.03, arpDiv: 1, arpPattern: [0, 2, 4, 1, 3, 2, 4, 1], melVol: 0.042, swing: 0, musicBox: true,
      chords: [[57, 'm9'], [53, 'maj7'], [60, 'maj7'], [55, 'add9'], [57, 'm9'], [53, 'maj9'], [50, 'm7'], [52, 'm7'], [57, 'm9'], [53, 'maj7'], [60, 'maj7'], [55, 'six'], [53, 'maj7'], [50, 'm7'], [55, '7sus'], [57, 'm9']],
      melody: [
        [[0, 76, 2], [2, 72, 1], [3, 71, 1]], [[0, 72, 2.5], [3, 69, 1]], [[0, 76, 1], [1, 79, 1], [2, 76, 2]], [[0, 74, 2], [2, 71, 1], [3, 74, 1]],
        [[0, 72, 2], [2, 76, 1], [3, 79, 1]], [[0, 81, 2], [2, 79, 1], [3, 76, 1]], [[0, 74, 1.5], [1.5, 72, 0.5], [2, 71, 2]], [[0, 69, 2], [2, 72, 1], [3, 76, 1]],
        [[0, 76, 2], [2, 74, 0.5], [2.5, 72, 0.5], [3, 71, 1]], [[0, 72, 2], [2, 69, 2]], [[0, 67, 1], [1, 72, 1], [2, 76, 1], [3, 79, 1]], [[0, 79, 2], [2, 76, 1], [3, 74, 1]],
        [[0, 72, 2], [2, 76, 1], [3, 77, 1]], [[0, 76, 1], [1, 74, 1], [2, 72, 2]], [[0, 74, 2], [2, 71, 1], [3, 69, 1]], [[0, 69, 3], [3, 72, 1]]
      ]
    },
    arena: {
      name: '콜로세움 전장', bpm: 106, bars: 32, beatPerBar: 4, cutoff: 3000, padVol: 0.045, padType: 'triangle', bassVol: 0.09, arpVol: 0.04, arpDiv: 4, arpPattern: [0, 1, 2, 1, 0, 2, 3, 2, 0, 1, 2, 1, 3, 2, 1, 2], melVol: 0.05, swing: 0, perc: 'soft',
      chords: [[50, 'm7'], [46, 'maj7'], [53, 'maj7'], [48, 'add9'], [50, 'm7'], [46, 'maj7'], [43, 'm7'], [45, 'add9'], [50, 'm7'], [46, 'maj7'], [53, 'maj7'], [48, 'add9'], [50, 'm7'], [45, '7sus'], [43, 'm7'], [45, 'add9'], [50, 'm7'], [51, 'maj7'], [53, 'maj7'], [48, 'add9'], [50, 'm7'], [46, 'maj7'], [43, 'm7'], [45, 'add9'], [53, 'maj7'], [52, 'm7'], [50, 'm7'], [48, 'add9'], [46, 'maj7'], [45, '7sus'], [50, 'm7'], [50, 'm7']],
      melody: [
        [[0, 74, 1], [1, 77, 1], [2, 74, 0.5], [2.5, 72, 0.5], [3, 69, 1]], [[0, 72, 1], [1, 74, 1], [2, 76, 2]], [[0, 77, 1], [1, 79, 1], [2, 77, 0.5], [2.5, 76, 0.5], [3, 74, 1]], [[0, 76, 1.5], [1.5, 74, 0.5], [2, 72, 1], [3, 69, 1]],
        [[0, 74, 1], [1, 77, 1], [2, 81, 1.5], [3.5, 79, 0.5]], [[0, 77, 1], [1, 74, 1], [2, 72, 2]], [[0, 74, 1], [1, 72, 0.5], [1.5, 71, 0.5], [2, 69, 2]], [[0, 69, 1], [1, 72, 1], [2, 74, 1], [3, 76, 1]],
        [[0, 74, 1], [1, 77, 1], [2, 74, 0.5], [2.5, 72, 0.5], [3, 69, 1]], [[0, 72, 1], [1, 74, 1], [2, 76, 2]], [[0, 77, 1], [1, 79, 1], [2, 81, 1], [3, 79, 1]], [[0, 76, 1.5], [1.5, 74, 0.5], [2, 72, 1], [3, 76, 1]],
        [[0, 74, 1], [1, 77, 1], [2, 81, 1], [3, 79, 1]], [[0, 76, 1], [1, 72, 1], [2, 69, 2]], [[0, 71, 1], [1, 74, 1], [2, 72, 1], [3, 69, 1]], [[0, 69, 2], [2, 71, 1], [3, 74, 1]],
        [[0, 76, 1], [1, 79, 1], [2, 76, 0.5], [2.5, 74, 0.5], [3, 72, 1]], [[0, 74, 1], [1, 76, 1], [2, 79, 2]], [[0, 77, 1], [1, 76, 0.5], [1.5, 74, 0.5], [2, 72, 1], [3, 69, 1]], [[0, 72, 1.5], [1.5, 74, 0.5], [2, 76, 1], [3, 74, 1]],
        [[0, 77, 1], [1, 79, 1], [2, 81, 1.5], [3.5, 79, 0.5]], [[0, 77, 1], [1, 74, 1], [2, 72, 2]], [[0, 74, 1], [1, 72, 1], [2, 71, 1], [3, 69, 1]], [[0, 69, 2], [2, 72, 1], [3, 74, 1]],
        [[0, 77, 1], [1, 74, 0.5], [1.5, 77, 0.5], [2, 81, 1], [3, 77, 1]], [[0, 79, 1], [1, 77, 1], [2, 76, 1], [3, 74, 1]], [[0, 76, 1], [1, 74, 1], [2, 72, 1], [3, 76, 1]], [[0, 74, 1], [1, 72, 0.5], [1.5, 69, 0.5], [2, 72, 2]], [[0, 69, 1], [1, 72, 1], [2, 74, 1], [3, 77, 1]], [[0, 76, 2], [2, 74, 1], [3, 71, 1]], [[0, 69, 2], [2, 72, 1], [3, 74, 1]], [[0, 69, 4]]
      ]
    },
    arcade: {
      name: '오락실 아케이드', bpm: 120, bars: 32, beatPerBar: 4, cutoff: 4200, padVol: 0.038, padType: 'triangle', bassVol: 0.085, arpVol: 0.04, arpDiv: 4, arpPattern: [0, 2, 1, 3, 2, 3, 1, 2, 0, 2, 1, 3, 2, 1, 3, 2], melVol: 0.052, swing: 0, perc: 'arcade',
      chords: [[55, 'maj7'], [52, 'm7'], [48, 'maj7'], [50, 'add9'], [55, 'maj7'], [52, 'm7'], [57, 'm7'], [50, 'add9'], [55, 'maj7'], [52, 'm7'], [48, 'maj7'], [50, 'six'], [55, 'maj9'], [52, 'm7'], [48, 'maj7'], [50, 'add9'], [55, 'maj7'], [52, 'm7'], [48, 'maj7'], [50, 'add9'], [55, 'maj7'], [57, 'm7'], [52, 'm7'], [50, 'add9'], [53, 'maj7'], [52, 'm7'], [50, 'm7'], [48, 'maj7'], [57, 'm7'], [52, 'm7'], [48, 'maj7'], [50, 'add9']],
      melody: [
        [[0, 79, 0.5], [0.5, 83, 0.5], [1, 79, 0.5], [1.5, 76, 0.5], [2, 79, 1], [3, 74, 1]], [[0, 76, 0.5], [0.5, 79, 0.5], [1, 76, 0.5], [1.5, 72, 0.5], [2, 74, 1], [3, 76, 1]], [[0, 72, 0.5], [0.5, 76, 0.5], [1, 79, 0.5], [1.5, 84, 0.5], [2, 83, 1], [3, 79, 1]], [[0, 81, 1], [1, 78, 0.5], [1.5, 81, 0.5], [2, 74, 2]],
        [[0, 79, 0.5], [0.5, 83, 0.5], [1, 86, 1], [2, 83, 0.5], [2.5, 79, 0.5], [3, 76, 1]], [[0, 76, 0.5], [0.5, 72, 0.5], [1, 76, 1], [2, 79, 1], [3, 81, 1]], [[0, 81, 0.5], [0.5, 79, 0.5], [1, 76, 1], [2, 74, 1], [3, 76, 1]], [[0, 74, 1], [1, 78, 1], [2, 81, 2]],
        [[0, 79, 0.5], [0.5, 83, 0.5], [1, 79, 0.5], [1.5, 76, 0.5], [2, 79, 1], [3, 74, 1]], [[0, 76, 0.5], [0.5, 79, 0.5], [1, 76, 0.5], [1.5, 72, 0.5], [2, 74, 1], [3, 76, 1]], [[0, 72, 0.5], [0.5, 76, 0.5], [1, 79, 0.5], [1.5, 84, 0.5], [2, 83, 1], [3, 79, 1]], [[0, 78, 1], [1, 81, 1], [2, 83, 1], [3, 86, 1]],
        [[0, 83, 0.5], [0.5, 81, 0.5], [1, 79, 1], [2, 83, 1], [3, 86, 1]], [[0, 84, 0.5], [0.5, 83, 0.5], [1, 79, 1], [2, 76, 1], [3, 79, 1]], [[0, 84, 1], [1, 83, 0.5], [1.5, 81, 0.5], [2, 79, 1], [3, 76, 1]], [[0, 78, 0.5], [0.5, 76, 0.5], [1, 74, 1], [2, 78, 1], [3, 81, 1]],
        [[0, 79, 0.5], [0.5, 83, 0.5], [1, 86, 1], [2, 83, 0.5], [2.5, 79, 0.5], [3, 76, 1]], [[0, 72, 0.5], [0.5, 76, 0.5], [1, 79, 1], [2, 81, 1], [3, 79, 1]], [[0, 76, 0.5], [0.5, 79, 0.5], [1, 81, 1], [2, 79, 1], [3, 76, 1]], [[0, 74, 1], [1, 76, 1], [2, 78, 1], [3, 81, 1]],
        [[0, 81, 0.5], [0.5, 84, 0.5], [1, 81, 0.5], [1.5, 78, 0.5], [2, 81, 1], [3, 76, 1]], [[0, 79, 0.5], [0.5, 76, 0.5], [1, 72, 1], [2, 76, 1], [3, 79, 1]], [[0, 74, 0.5], [0.5, 76, 0.5], [1, 79, 1], [2, 82, 1], [3, 81, 1]], [[0, 79, 1], [1, 76, 1], [2, 72, 2]],
        [[0, 81, 0.5], [0.5, 78, 0.5], [1, 74, 1], [2, 78, 1], [3, 81, 1]], [[0, 79, 0.5], [0.5, 76, 0.5], [1, 72, 1], [2, 76, 1], [3, 79, 1]], [[0, 76, 1], [1, 79, 1], [2, 81, 1], [3, 84, 1]], [[0, 83, 0.5], [0.5, 81, 0.5], [1, 79, 1], [2, 76, 2]]
      ]
    }
    ,
    forest: {
      name: '속삭임 숲의 산책', bpm: 88, bars: 16, beatPerBar: 4, cutoff: 2900, padVol: 0.05, padType: 'triangle', bassVol: 0.078, arpVol: 0.036, arpDiv: 2, arpPattern: [0, 2, 1, 3, 2, 3, 1, 2], melVol: 0.048, swing: 0.06,
      chords: [[55, 'maj7'], [52, 'm7'], [57, 'm7'], [50, 'add9'], [55, 'maj9'], [53, 'maj7'], [52, 'm7'], [48, 'add9'], [55, 'maj7'], [59, 'm7'], [57, 'maj7'], [52, 'm7'], [53, 'maj7'], [52, 'm7'], [50, 'm7'], [48, 'add9']],
      melody: [
        [[0, 74, 1], [1, 79, 1], [2, 78, 1], [3, 74, 1]], [[0, 76, 1.5], [1.5, 74, 0.5], [2, 72, 2]], [[0, 74, 1], [1, 76, 0.5], [1.5, 79, 0.5], [2, 81, 1], [3, 79, 1]], [[0, 76, 2], [2, 74, 1], [3, 72, 1]],
        [[0, 74, 1], [1, 79, 1], [2, 83, 1.5], [3.5, 81, 0.5]], [[0, 79, 1.5], [1.5, 76, 0.5], [2, 74, 2]], [[0, 72, 1], [1, 74, 1], [2, 76, 1.5], [3.5, 74, 0.5]], [[0, 74, 2], [2, 71, 1], [3, 72, 1]],
        [[0, 79, 1], [1, 76, 1], [2, 74, 1.5], [3.5, 76, 0.5]], [[0, 78, 1], [1, 79, 1], [2, 83, 2]], [[0, 81, 1], [1, 79, 0.5], [1.5, 78, 0.5], [2, 76, 1], [3, 74, 1]], [[0, 76, 2], [2, 72, 1], [3, 74, 1]],
        [[0, 72, 1], [1, 76, 1], [2, 79, 1], [3, 76, 1]], [[0, 74, 1], [1, 71, 1], [2, 74, 2]], [[0, 76, 1.5], [1.5, 74, 0.5], [2, 72, 1], [3, 74, 1]], [[0, 72, 2.5], [3, 67, 1]]
      ]
    },
    lake: {
      name: '달빛 호수의 아르페지오', bpm: 72, bars: 16, beatPerBar: 4, cutoff: 2500, padVol: 0.06, padType: 'sine', bassVol: 0.068, arpVol: 0.04, arpDiv: 2, arpPattern: [0, 1, 2, 3, 2, 1, 2, 3], melVol: 0.04, swing: 0, musicBox: true,
      chords: [[57, 'm9'], [53, 'maj7'], [60, 'maj7'], [55, 'add9'], [57, 'm9'], [52, 'm7'], [53, 'maj9'], [55, '7sus'], [57, 'm9'], [60, 'maj7'], [53, 'm7'], [55, 'add9'], [57, 'm9'], [53, 'maj7'], [52, 'm7'], [55, '7sus']],
      melody: [
        [[0, 76, 2], [2, 79, 1], [3, 76, 1]], [[0, 74, 2], [2, 72, 2]], [[0, 76, 1], [1, 81, 1], [2, 79, 2]], [[0, 76, 2], [2, 74, 1], [3, 71, 1]],
        [[0, 72, 2], [2, 76, 1], [3, 79, 1]], [[0, 81, 2], [2, 79, 1], [3, 76, 1]], [[0, 74, 1.5], [1.5, 72, 0.5], [2, 71, 2]], [[0, 69, 2], [2, 72, 1], [3, 76, 1]],
        [[0, 79, 2], [2, 76, 1], [3, 72, 1]], [[0, 74, 2], [2, 72, 1], [3, 69, 1]], [[0, 72, 2], [2, 76, 1], [3, 79, 1]], [[0, 81, 2], [2, 79, 2]],
        [[0, 76, 2], [2, 72, 1], [3, 76, 1]], [[0, 74, 2], [2, 71, 2]], [[0, 72, 2], [2, 69, 1], [3, 72, 1]], [[0, 74, 3], [3, 76, 1]]
      ]
    },
    citadel: {
      name: '해골 성채의 위압', bpm: 96, bars: 16, beatPerBar: 4, cutoff: 2400, padVol: 0.056, padType: 'triangle', bassVol: 0.1, arpVol: 0.03, arpDiv: 4, arpPattern: [0, 1, 2, 1, 0, 1, 3, 1], melVol: 0.05, swing: 0, perc: 'soft',
      chords: [[50, 'm7'], [48, 'm7b5'], [53, 'm7'], [52, 'm7'], [50, 'm7'], [46, 'maj7'], [48, 'm7b5'], [45, 'add9'], [50, 'm7'], [48, 'm7b5'], [53, 'm7b5'], [51, 'maj7'], [50, 'm7'], [52, 'm7'], [48, 'm7'], [45, '7sus']],
      melody: [
        [[0, 74, 1.5], [1.5, 72, 0.5], [2, 69, 1], [3, 67, 1]], [[0, 69, 2], [2, 72, 1], [3, 74, 1]], [[0, 76, 1.5], [1.5, 74, 0.5], [2, 72, 1], [3, 69, 1]], [[0, 71, 2], [2, 74, 1], [3, 72, 1]],
        [[0, 74, 1], [1, 77, 1], [2, 76, 1.5], [3.5, 74, 0.5]], [[0, 72, 1], [1, 74, 1], [2, 69, 2]], [[0, 67, 1], [1, 71, 1], [2, 72, 1.5], [3.5, 74, 0.5]], [[0, 69, 2], [2, 72, 1], [3, 76, 1]],
        [[0, 81, 1], [1, 79, 0.5], [1.5, 77, 0.5], [2, 74, 1], [3, 72, 1]], [[0, 74, 2], [2, 77, 1], [3, 74, 1]], [[0, 72, 1], [1, 75, 1], [2, 72, 1], [3, 69, 1]], [[0, 71, 2], [2, 74, 1], [3, 76, 1]],
        [[0, 74, 1.5], [1.5, 72, 0.5], [2, 69, 1], [3, 67, 1]], [[0, 64, 1], [1, 67, 1], [2, 69, 2]], [[0, 72, 1], [1, 71, 1], [2, 69, 1], [3, 67, 1]], [[0, 69, 2.5], [3, 72, 0.5]]
      ]
    },
    dungeon: {
      name: '고대 던전의 메아리', bpm: 144, bars: 16, beatPerBar: 4, cutoff: 4800, padVol: 0.048, padType: 'triangle', bassVol: 0.12, arpVol: 0.044, arpDiv: 4, arpPattern: [0, 1, 2, 1, 0, 2, 3, 2, 0, 1, 2, 1, 3, 2, 1, 2], melVol: 0.052, swing: 0, harp: false, pedal: true, heartbeat: true, perc: 'dark', bass16: true, organ: true,
      chords: [[45, 'm9'], [41, 'm7'], [48, 'm7'], [43, 'm7b5'], [45, 'm9'], [52, 'm7'], [50, 'm7'], [43, 'm7b5'], [45, 'm9'], [48, 'm7b5'], [41, 'm7'], [43, 'maj7'], [45, 'm9'], [40, 'm7'], [43, 'm7b5'], [45, 'm7']],
      melody: [
        [[0, 69, 0.5], [0.5, 69, 0.25], [0.75, 72, 0.25], [1, 76, 0.5], [1.5, 74, 0.5], [2, 72, 0.25], [2.25, 71, 0.25], [2.5, 69, 0.5], [3, 74, 0.5], [3.5, 76, 0.5]], [[0, 77, 0.5], [0.5, 76, 0.25], [0.75, 74, 0.25], [1, 72, 0.5], [1.5, 69, 0.5], [2, 65, 0.5], [2.5, 69, 0.5], [3, 72, 0.5], [3.5, 74, 0.5]], [[0, 76, 0.5], [0.5, 76, 0.25], [0.75, 79, 0.25], [1, 84, 0.5], [1.5, 83, 0.5], [2, 79, 0.25], [2.25, 76, 0.25], [2.5, 74, 0.5], [3, 72, 0.5], [3.5, 71, 0.5]], [[0, 71, 0.5], [0.5, 74, 0.25], [0.75, 71, 0.25], [1, 67, 0.5], [1.5, 71, 0.5], [2, 74, 0.5], [2.5, 77, 0.5], [3, 76, 1]],
        [[0, 69, 0.5], [0.5, 69, 0.25], [0.75, 72, 0.25], [1, 76, 0.5], [1.5, 79, 0.5], [2, 81, 0.5], [2.5, 79, 0.5], [3, 76, 0.5], [3.5, 74, 0.5]], [[0, 76, 0.5], [0.5, 79, 0.25], [0.75, 76, 0.25], [1, 72, 0.5], [1.5, 71, 0.5], [2, 69, 0.5], [2.5, 72, 0.5], [3, 74, 1]], [[0, 74, 0.5], [0.5, 72, 0.25], [0.75, 71, 0.25], [1, 69, 0.5], [1.5, 67, 0.5], [2, 69, 0.5], [2.5, 71, 0.5], [3, 72, 0.5], [3.5, 74, 0.5]], [[0, 71, 0.5], [0.5, 74, 0.5], [1, 79, 0.5], [1.5, 77, 0.5], [2, 76, 2]],
        [[0, 81, 0.5], [0.5, 79, 0.25], [0.75, 76, 0.25], [1, 72, 0.5], [1.5, 69, 0.5], [2, 72, 0.5], [2.5, 76, 0.5], [3, 74, 0.5], [3.5, 72, 0.5]], [[0, 71, 0.5], [0.5, 74, 0.25], [0.75, 71, 0.25], [1, 67, 0.5], [1.5, 71, 0.5], [2, 74, 0.5], [2.5, 77, 0.5], [3, 79, 1]], [[0, 84, 0.5], [0.5, 83, 0.25], [0.75, 81, 0.25], [1, 79, 0.5], [1.5, 76, 0.5], [2, 74, 0.5], [2.5, 72, 0.5], [3, 69, 0.5], [3.5, 71, 0.5]], [[0, 67, 0.5], [0.5, 69, 0.5], [1, 72, 0.5], [1.5, 74, 0.5], [2, 76, 2]],
        [[0, 69, 0.5], [0.5, 72, 0.25], [0.75, 74, 0.25], [1, 76, 0.5], [1.5, 79, 0.5], [2, 81, 0.5], [2.5, 84, 0.5], [3, 83, 0.5], [3.5, 81, 0.5]], [[0, 79, 0.5], [0.5, 76, 0.25], [0.75, 72, 0.25], [1, 69, 0.5], [1.5, 67, 0.5], [2, 64, 0.5], [2.5, 67, 0.5], [3, 69, 1]], [[0, 71, 0.5], [0.5, 69, 0.25], [0.75, 67, 0.25], [1, 64, 0.5], [1.5, 67, 0.5], [2, 71, 0.5], [2.5, 74, 0.5], [3, 71, 0.5], [3.5, 69, 0.5]], [[0, 69, 2], [2, 72, 0.5], [2.5, 71, 0.5], [3, 69, 1]]
      ]
    },
    /* v111: 설원 — 맑은 글로켄슈필 메아리 + 윈드벨 (D 장조 · 96BPM) */
    snow: {
      name: '눈꽃 설원의 윈드벨', bpm: 96, bars: 16, beatPerBar: 4, cutoff: 4600, padVol: 0.05, padType: 'sine', bassVol: 0.068, arpVol: 0.038, arpDiv: 2, arpPattern: [0, 2, 1, 3, 2, 1, 3, 2], melVol: 0.052, swing: 0.04, glock: true, windBell: true,
      chords: [[62, 'maj9'], [59, 'm7'], [55, 'maj7'], [57, 'add9'], [62, 'maj9'], [59, 'm7'], [55, 'maj7'], [57, '7sus'], [62, 'maj7'], [66, 'm7'], [64, 'm7'], [57, 'add9'], [55, 'maj7'], [64, 'm7'], [57, '7sus'], [62, 'maj9']],
      melody: [
        [[0, 86, 1.5], [1.5, 81, 0.5], [2, 78, 1], [3, 81, 1]], [[0, 83, 1], [1, 78, 1], [2, 74, 2]], [[0, 79, 1.5], [1.5, 78, 0.5], [2, 76, 1], [3, 79, 1]], [[0, 81, 2], [2, 76, 1], [3, 74, 1]],
        [[0, 86, 1], [1, 88, 1], [2, 90, 1.5], [3.5, 88, 0.5]], [[0, 86, 1.5], [1.5, 83, 0.5], [2, 81, 2]], [[0, 83, 1], [1, 86, 1], [2, 83, 1.5], [3.5, 81, 0.5]], [[0, 81, 2], [2, 78, 1], [3, 76, 1]],
        [[0, 78, 1], [1, 81, 1], [2, 86, 1.5], [3.5, 83, 0.5]], [[0, 81, 2], [2, 85, 1], [3, 88, 1]], [[0, 88, 1], [1, 86, 1], [2, 83, 1.5], [3.5, 79, 0.5]], [[0, 83, 2], [2, 81, 1], [3, 76, 1]],
        [[0, 79, 1], [1, 81, 1], [2, 83, 1], [3, 86, 1]], [[0, 83, 2], [2, 79, 1], [3, 76, 1]], [[0, 76, 1], [1, 79, 1], [2, 81, 1], [3, 83, 1]], [[0, 78, 2], [2, 81, 1], [3, 86, 1]]
      ]
    },
    /* v161: 오션 먹방! — 청량하고 경쾌한 언더워터 신스 팝 (D 장조 · 124BPM · 버블 아르페지오 + 워터 퍼커션) */
    aqua: {
      name: '오션 먹방 언더워터', bpm: 124, bars: 16, beatPerBar: 4, cutoff: 4600, padVol: 0.04, padType: 'triangle', bassVol: 0.09, arpVol: 0.046, arpDiv: 4, arpPattern: [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 1, 3, 4, 3, 2, 0], melVol: 0.056, swing: 0.03, underwater: true, perc: 'aqua',
      chords: [[62, 'maj7'], [59, 'm7'], [55, 'maj7'], [57, 'add9'], [62, 'maj9'], [59, 'm7'], [55, 'maj7'], [57, '7sus'], [62, 'maj7'], [59, 'm7'], [55, 'maj7'], [57, 'add9'], [64, 'm7'], [59, 'm7'], [57, '7sus'], [62, 'maj9']],
      melody: [
        [[0, 74, 0.5], [0.5, 78, 0.5], [1, 81, 0.5], [1.5, 78, 0.5], [2, 81, 0.5], [2.5, 86, 0.5], [3, 83, 0.5], [3.5, 81, 0.5]], [[0, 78, 0.5], [0.5, 81, 0.5], [1, 83, 1], [2, 81, 0.5], [2.5, 78, 0.5], [3, 76, 0.5], [3.5, 74, 0.5]], [[0, 79, 0.5], [0.5, 83, 0.5], [1, 86, 0.5], [1.5, 83, 0.5], [2, 79, 0.5], [2.5, 83, 0.5], [3, 86, 1]], [[0, 81, 0.5], [0.5, 78, 0.5], [1, 74, 0.5], [1.5, 78, 0.5], [2, 81, 1], [3, 83, 0.5], [3.5, 85, 0.5]],
        [[0, 86, 0.5], [0.5, 83, 0.5], [1, 81, 0.5], [1.5, 78, 0.5], [2, 81, 0.5], [2.5, 83, 0.5], [3, 86, 0.5], [3.5, 90, 0.5]], [[0, 88, 0.5], [0.5, 86, 0.5], [1, 83, 1], [2, 81, 0.5], [2.5, 83, 0.5], [3, 86, 0.5], [3.5, 83, 0.5]], [[0, 79, 0.5], [0.5, 83, 0.5], [1, 86, 0.5], [1.5, 83, 0.5], [2, 79, 0.5], [2.5, 81, 0.5], [3, 83, 1]], [[0, 81, 0.5], [0.5, 78, 0.5], [1, 76, 0.5], [1.5, 74, 0.5], [2, 78, 1], [3, 81, 0.5], [3.5, 78, 0.5]],
        [[0, 74, 0.5], [0.5, 78, 0.5], [1, 81, 0.5], [1.5, 86, 0.5], [2, 88, 0.5], [2.5, 86, 0.5], [3, 81, 0.5], [3.5, 78, 0.5]], [[0, 83, 0.5], [0.5, 81, 0.5], [1, 78, 0.5], [1.5, 81, 0.5], [2, 83, 1], [3, 86, 0.5], [3.5, 88, 0.5]], [[0, 86, 0.5], [0.5, 83, 0.5], [1, 79, 0.5], [1.5, 83, 0.5], [2, 86, 0.5], [2.5, 83, 0.5], [3, 78, 1]], [[0, 81, 0.5], [0.5, 78, 0.5], [1, 76, 0.5], [1.5, 74, 0.5], [2, 76, 1], [3, 78, 0.5], [3.5, 81, 0.5]],
        [[0, 76, 0.5], [0.5, 79, 0.5], [1, 83, 0.5], [1.5, 86, 0.5], [2, 88, 0.5], [2.5, 86, 0.5], [3, 83, 0.5], [3.5, 79, 0.5]], [[0, 78, 0.5], [0.5, 81, 0.5], [1, 83, 0.5], [1.5, 86, 0.5], [2, 83, 1], [3, 81, 0.5], [3.5, 78, 0.5]], [[0, 79, 0.5], [0.5, 83, 0.5], [1, 86, 0.5], [1.5, 88, 0.5], [2, 86, 0.5], [2.5, 83, 0.5], [3, 81, 0.5], [3.5, 79, 0.5]], [[0, 86, 0.5], [0.5, 83, 0.5], [1, 81, 0.5], [1.5, 78, 0.5], [2, 74, 2]]
      ]
    },
    /* v161: 마을 안전 구역 — 따뜻하고 평화로운 어쿠스틱 (G 장조 · 82BPM · 오르골+우쿨렐레, 퍼커션 0) */
    village: {
      name: '포근한 마을', bpm: 82, bars: 16, beatPerBar: 4, cutoff: 3300, padVol: 0.05, padType: 'triangle', bassVol: 0.074, arpVol: 0.032, arpDiv: 2, arpPattern: [0, 1, 2, 3, 2, 1, 2, 3], melVol: 0.052, swing: 0.07, musicBox: true, ukulele: true,
      chords: [[55, 'maj7'], [52, 'm7'], [48, 'maj7'], [50, '7sus'], [55, 'maj9'], [52, 'm7'], [57, 'm7'], [50, '7sus'], [55, 'maj7'], [52, 'm7'], [48, 'maj7'], [50, 'six'], [57, 'm7'], [52, 'm7'], [48, 'maj7'], [50, 'add9']],
      melody: [
        [[0, 74, 1.5], [1.5, 79, 0.5], [2, 78, 1], [3, 74, 1]], [[0, 76, 1], [1, 74, 1], [2, 71, 2]], [[0, 72, 1.5], [1.5, 76, 0.5], [2, 74, 1], [3, 72, 1]], [[0, 74, 2.5], [3, 76, 0.5], [3.5, 74, 0.5]],
        [[0, 79, 1], [1, 83, 0.5], [1.5, 81, 0.5], [2, 78, 1], [3, 79, 1]], [[0, 81, 1.5], [1.5, 78, 0.5], [2, 76, 2]], [[0, 74, 1], [1, 76, 1], [2, 79, 1.5], [3.5, 76, 0.5]], [[0, 74, 2], [2, 71, 1], [3, 74, 1]],
        [[0, 71, 1], [1, 74, 1], [2, 79, 1], [3, 78, 1]], [[0, 76, 1.5], [1.5, 74, 0.5], [2, 71, 2]], [[0, 72, 1], [1, 76, 1], [2, 79, 1.5], [3.5, 76, 0.5]], [[0, 78, 1], [1, 76, 0.5], [1.5, 74, 0.5], [2, 72, 1.5], [3.5, 74, 0.5]],
        [[0, 76, 1], [1, 74, 1], [2, 72, 1], [3, 69, 1]], [[0, 71, 1], [1, 74, 1], [2, 76, 2]], [[0, 79, 1.5], [1.5, 76, 0.5], [2, 74, 1], [3, 72, 1]], [[0, 74, 2], [2, 71, 1], [3, 69, 1]]
      ]
    },
    /* v161: 마을 밖 몬스터 구역/들판 전투/돌발 레이드 — 긴장감 100% 단조 비트 (D 단조 · 134BPM · 16분 베이스 + 킥/스네어/하이햇) */
    danger: {
      name: '위험한 몬스터 구역', bpm: 134, bars: 16, beatPerBar: 4, cutoff: 4600, padVol: 0.03, padType: 'triangle', bassVol: 0.116, arpVol: 0.046, arpDiv: 4, arpPattern: [0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 1, 0, 3, 0, 2, 1], melVol: 0.054, swing: 0, perc: 'battle', bass16: true,
      chords: [[50, 'm7'], [50, 'm7'], [46, 'maj7'], [46, 'maj7'], [50, 'm7'], [50, 'm7'], [48, 'maj7'], [57, 'maj'], [50, 'm7'], [50, 'm7'], [46, 'maj7'], [46, 'maj7'], [53, 'maj'], [55, 'm7'], [57, '7sus'], [57, 'maj']],
      melody: [
        [[0, 74, 0.75], [0.75, 74, 0.25], [1, 77, 1], [2, 76, 0.5], [2.5, 74, 0.5], [3, 72, 1]], [[0, 74, 1.5], [1.5, 72, 0.5], [2, 69, 2]], [[0, 70, 1], [1, 74, 1], [2, 77, 1.5], [3.5, 74, 0.5]], [[0, 72, 1], [1, 74, 1], [2, 70, 2]],
        [[0, 74, 0.75], [0.75, 74, 0.25], [1, 77, 1], [2, 79, 0.5], [2.5, 77, 0.5], [3, 74, 1]], [[0, 76, 1], [1, 74, 0.5], [1.5, 72, 0.5], [2, 69, 2]], [[0, 72, 1], [1, 76, 1], [2, 79, 1], [3, 76, 1]], [[0, 73, 1.5], [1.5, 76, 0.5], [2, 81, 2]],
        [[0, 81, 1], [1, 79, 0.5], [1.5, 77, 0.5], [2, 74, 1], [3, 77, 1]], [[0, 74, 1.5], [1.5, 76, 0.5], [2, 77, 2]], [[0, 74, 1], [1, 77, 1], [2, 79, 1.5], [3.5, 77, 0.5]], [[0, 74, 2], [2, 70, 2]],
        [[0, 72, 1], [1, 77, 1], [2, 81, 1.5], [3.5, 79, 0.5]], [[0, 79, 1], [1, 77, 1], [2, 74, 2]], [[0, 76, 1], [1, 74, 1], [2, 72, 1], [3, 69, 1]], [[0, 73, 2], [2, 69, 1], [3, 73, 1]]
      ]
    }
  };

  /* ================================================================ v9.8-C Rule #16 — 미니게임별 고유 BGM 테마 (게임마다 다른 조·템포·리듬·음색)
     기존 BGM_SONGS(광장/카페/밤/아레나/오락실/숲/호수/성채/던전) 위에 mg_* 13곡을 추가한다. */
  function mgBuildSong(t){
    const chords = t.chords; const bars = chords.length;
    const hook = t.hook, rhythm = t.rhythm;
    const melody = [];
    for (let b = 0; b < bars; b++) {
      const [root, type] = chords[b]; const iv = CH[type] || CH.maj7; const tones = iv.map(x => root + x);
      const h = hook[b % hook.length]; const r = rhythm[b % rhythm.length]; const bar = [];
      for (let k = 0; k < h.length && k < r.length; k++) {
        if (h[k] < 0) continue;
        const m = tones[h[k] % tones.length] + 12 + (h[k] >= tones.length ? 12 : 0);
        bar.push([r[k][0], m, r[k][1]]);
      }
      melody.push(bar);
    }
    return Object.assign({ name: t.name, bpm: t.bpm, bars, beatPerBar: 4, cutoff: 3600, padVol: 0.04, padType: 'triangle', bassVol: 0.085, arpVol: 0.038, arpDiv: 2, arpPattern: [0, 1, 2, 3, 2, 1, 2, 3], melVol: 0.05, swing: 0 }, t, { chords, melody });
  }
  const R4 = [[0, 1], [1, 1], [2, 1], [3, 1]];
  const R8 = [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]];
  const R8b = [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1], [3, 0.5], [3.5, 0.5]];
  const R6 = [[0, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [3, 0.5], [3.5, 0.5]];
  const R4d = [[0, 0.5], [0.5, 0.5], [1, 1], [2, 0.5], [2.5, 0.5], [3, 1]];
  const MG_THEMES = {
    tetris: { // v10.1: 펫 테트리스 — 또각또각 내려오는 신나는 128BPM 블록 퍼즐
      name: '펫 테트리스 또각또각', bpm: 128, cutoff: 4200, padType: 'square', padVol: 0.022, bassVol: 0.09, arpVol: 0.04, arpDiv: 4, arpPattern: [0, 3, 1, 2, 0, 3, 2, 1, 0, 3, 1, 2, 1, 3, 0, 2], melVol: 0.055, perc: 'arcade', swing: 0,
      chords: [[60, 'maj'], [55, 'maj'], [57, 'm'], [53, 'maj'], [60, 'maj'], [55, 'maj'], [57, 'm'], [53, '7sus']],
      hook: [[0, 3, 2, 1], [2, 3, 1, 0], [0, 2, 3, 1], [3, 1, 2, -1]], rhythm: [R8b, R8, R8b, R8]
    },
    rush: { // v161: 팡팡 러시! — 하이텐션 아케이드/록 러너 (E 단조 · 140BPM · 드라이브 신스 + 16분 베이스 + 4분 킥)
      name: '팡팡 러시 질주', bpm: 140, cutoff: 5400, padType: 'triangle', padVol: 0.026, bassVol: 0.105, arpVol: 0.05, arpDiv: 4, arpPattern: [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2], melVol: 0.058, perc: 'runner', swing: 0, bass16: true, drive: true,
      chords: [[52, 'm'], [48, 'maj'], [55, 'maj'], [50, 'maj'], [52, 'm'], [48, 'maj'], [55, 'maj'], [50, '7sus']],
      hook: [[0, 2, 3, 2, 1, 2, 3, 4], [1, 3, 2, 1, 0, 2, 1, 3], [0, 2, 3, 4, 3, 2, 1, 0], [2, 1, 0, -1, 0, 1, 2, 3]], rhythm: [R8b, R8, R8b, R8]
    },
    petdoku: { // 펫도쿠 — 생각하는 오르골 퍼즐 84BPM
      name: '펫도쿠 생각 오르골', bpm: 84, cutoff: 3000, padType: 'sine', padVol: 0.05, bassVol: 0.07, arpVol: 0.036, arpDiv: 2, arpPattern: [0, 1, 2, 3, 2, 1, 3, 2], melVol: 0.042, swing: 0.05, musicBox: true,
      chords: [[60, 'maj7'], [57, 'm7'], [53, 'maj9'], [55, 'add9'], [60, 'maj7'], [52, 'm7'], [53, 'maj7'], [55, '7sus']],
      hook: [[0, 1, 2, 3], [2, 3, 1, 0], [1, 2, 3, 2], [3, 2, 1, -1]], rhythm: [R4, R4d, R4, R4d]
    },
    survival: { // v161: 몬스터 웨이브! — 고딕 오르간/신스 146BPM 단조 · 16분 베이스 · 묵직한 행진 퍼커션
      name: '몬스터 웨이브 어둠의 행진', bpm: 146, cutoff: 4800, padType: 'triangle', padVol: 0.044, bassVol: 0.112, arpVol: 0.038, arpDiv: 4, arpPattern: [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 3, 1, 0, 2, 1, 2], melVol: 0.05, perc: 'gothic', swing: 0, bass16: true, organ: true,
      chords: [[45, 'm'], [45, 'm'], [41, 'm'], [41, 'm'], [43, 'maj'], [43, 'maj'], [40, 'm'], [40, 'm']],
      hook: [[0, 2, 1, -1, 0, 2, 3, 2], [1, 2, 0, 2, 3, 2, 1, 0], [0, 1, 2, 1, 2, 3, 2, -1], [2, 1, 0, -1, 0, -1, 2, 1]], rhythm: [R4, R4d, R4, R6]
    },
    match3: { // v161: 스위트 팡팡! — 통통 튀는 밝은 퍼즐 팝 (C 장조 · 118BPM · 오르골 스파클 + 팝 퍼커션)
      name: '스위트 팡팡 캔디 팝', bpm: 118, cutoff: 4800, padType: 'triangle', padVol: 0.032, bassVol: 0.085, arpVol: 0.046, arpDiv: 4, arpPattern: [0, 2, 1, 3, 2, 3, 1, 2, 0, 2, 3, 1, 2, 1, 3, 2], melVol: 0.058, swing: 0.06, perc: 'pop', musicBox: true,
      chords: [[60, 'maj'], [55, 'maj'], [57, 'm7'], [53, 'maj7'], [60, 'six'], [52, 'm7'], [53, 'maj7'], [55, 'add9']],
      hook: [[0, 2, 3, 2, 1, 3, 2, -1], [2, 1, 2, 0, 3, 2, 1, 2], [1, 3, 2, 1, 0, 2, 3, 2], [3, 2, 1, -1, 0, 1, 2, 0]], rhythm: [R8b, R8, R8, R8b]
    },
    suika: { // 수박게임 — 통통 튀는 96BPM
      name: '수박 머지 통통', bpm: 96, cutoff: 3200, padType: 'sine', padVol: 0.045, bassVol: 0.08, arpVol: 0.038, arpDiv: 2, arpPattern: [0, 1, 2, 1, 3, 1, 2, 1], melVol: 0.048, swing: 0.1,
      chords: [[55, 'six'], [60, 'maj'], [57, 'm7'], [50, 'add9'], [55, 'six'], [52, 'm7'], [57, 'maj7'], [53, 'maj']],
      hook: [[0, 1, 3, 2], [1, 2, 3, -1], [2, 3, 1, 2], [3, 2, 1, 0]], rhythm: [R4d, R6, R4d, R4]
    },
    mole: { // 두더지 팡! — 분주한 슬랩스틱 156BPM
      name: '두더지 팡 슬랩스틱', bpm: 156, cutoff: 4600, padType: 'triangle', padVol: 0.028, bassVol: 0.092, arpVol: 0.04, arpDiv: 4, arpPattern: [0, 2, 0, 1, 3, 1, 0, 2, 0, 2, 1, 3, 2, 1, 0, 2], melVol: 0.054, perc: 'arcade', swing: 0,
      chords: [[62, 'maj'], [57, 'maj'], [59, 'm7'], [55, 'maj'], [62, 'maj'], [57, 'maj'], [59, 'm7'], [55, '7sus']],
      hook: [[0, 2, 1, 2], [1, 3, 1, 2], [0, 1, 2, 3], [2, 3, 2, -1]], rhythm: [R8, R8, R8b, R8]
    },
    bungeo: { // 붕어빵 타이쿤 — 따뜻한 골목길 104BPM 스윙
      name: '붕어빵 골목 스윙', bpm: 104, cutoff: 3000, padType: 'triangle', padVol: 0.044, bassVol: 0.08, arpVol: 0.032, arpDiv: 2, arpPattern: [0, 2, 1, 2, 3, 2, 1, 2], melVol: 0.048, swing: 0.12,
      chords: [[65, 'maj'], [62, 'm7'], [58, 'maj7'], [60, '7sus'], [65, 'six'], [62, 'm7'], [58, 'maj'], [60, 'add9']],
      hook: [[0, 2, 1, 2], [1, 2, 3, -1], [0, 1, 2, 1], [3, 2, 1, 0]], rhythm: [R4d, R4, R4d, R4]
    },
    blockblast: { // 블럭 블라스트 — 네온 클럽 128BPM
      name: '블럭 블라스트 네온', bpm: 128, cutoff: 4400, padType: 'triangle', padVol: 0.032, bassVol: 0.09, arpVol: 0.042, arpDiv: 4, arpPattern: [0, 1, 2, 3, 1, 2, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2], melVol: 0.05, perc: 'arcade', swing: 0,
      chords: [[55, 'm9'], [52, 'm7'], [57, 'm7'], [50, 'add9'], [55, 'm9'], [52, 'm7'], [48, 'maj7'], [50, 'add9']],
      hook: [[0, 3, 2, 1], [1, 3, 2, -1], [2, 1, 3, 2], [0, 2, 1, 3]], rhythm: [R8b, R8, R8, R8b]
    },
    arrow: { // 애로우 이스케이프 — 살금살금 미스터리 112BPM
      name: '애로우 살금살금', bpm: 112, cutoff: 2800, padType: 'triangle', padVol: 0.04, bassVol: 0.088, arpVol: 0.036, arpDiv: 2, arpPattern: [0, 1, 2, 3, 2, 1, 0, 1], melVol: 0.046, swing: 0.04,
      chords: [[57, 'm7'], [52, 'm7b5'], [53, 'maj7'], [55, 'm7'], [57, 'm7'], [50, 'm7'], [52, 'm7b5'], [55, '7sus']],
      hook: [[0, 2, 1, -1], [2, 1, 0, 1], [1, 2, 3, 1], [2, 3, 2, -1]], rhythm: [R6, R4d, R6, R4]
    },
    potionsort: { // 포션 소트 — 신비로운 오르골 92BPM
      name: '포션 소트 마법 오르골', bpm: 92, cutoff: 3200, padType: 'sine', padVol: 0.05, bassVol: 0.072, arpVol: 0.038, arpDiv: 2, arpPattern: [0, 1, 2, 3, 4, 3, 2, 1], melVol: 0.042, swing: 0.03, musicBox: true,
      chords: [[57, 'maj9'], [53, 'maj7'], [60, 'maj9'], [55, 'add9'], [57, 'm9'], [52, 'm7'], [53, 'maj7'], [55, '7sus']],
      hook: [[0, 1, 2, 3], [2, 3, 4, 3], [1, 2, 3, 2], [3, 2, 1, 0]], rhythm: [R4, R4d, R4, R4d]
    },
    helix: { // 헬릭스 점프 — 하이텐션 142BPM
      name: '헬릭스 하이텐션', bpm: 142, cutoff: 4200, padType: 'triangle', padVol: 0.03, bassVol: 0.09, arpVol: 0.042, arpDiv: 4, arpPattern: [0, 2, 1, 3, 1, 2, 3, 1, 0, 2, 1, 3, 2, 3, 1, 2], melVol: 0.052, perc: 'arcade', swing: 0,
      chords: [[64, 'maj'], [60, 'maj'], [62, 'm7'], [57, 'maj'], [64, 'maj'], [60, 'maj'], [62, 'm7'], [57, '7sus']],
      hook: [[0, 3, 2, 3], [1, 2, 3, -1], [0, 2, 1, 3], [2, 1, 3, 2]], rhythm: [R8, R8b, R8, R8]
    },
    tidy: { // 정리 하우스 — 포근한 오후 100BPM
      name: '정리 하우스 포근한 오후', bpm: 100, cutoff: 2600, padType: 'sine', padVol: 0.05, bassVol: 0.075, arpVol: 0.034, arpDiv: 2, arpPattern: [0, 2, 1, 3, 2, 1, 3, 2], melVol: 0.044, swing: 0.08,
      chords: [[53, 'maj7'], [50, 'm7'], [55, 'maj9'], [48, 'add9'], [53, 'maj7'], [52, 'm7'], [48, 'maj7'], [55, '7sus']],
      hook: [[0, 1, 2, 1], [2, 3, 2, -1], [1, 2, 3, 2], [3, 2, 1, 0]], rhythm: [R4d, R4, R4d, R4]
    },
    tileking: { // v161: 타일 트리오! — 집중되는 경쾌한 마림바 그루브 (C 장조 · 104BPM · 마림바 오스티나토 + 우드 클라베)
      name: '타일 트리오 마림바 그루브', bpm: 104, cutoff: 3800, padType: 'sine', padVol: 0.042, bassVol: 0.09, arpVol: 0.04, arpDiv: 2, arpPattern: [0, 1, 2, 3, 2, 3, 1, 2], melVol: 0.054, swing: 0.05, perc: 'marimba', marimba: true,
      chords: [[60, 'maj'], [57, 'maj7'], [53, 'maj7'], [55, 'maj'], [60, 'maj'], [52, 'm7'], [53, 'maj'], [55, '7sus']],
      hook: [[0, 2, 3, 2, 1, 2, 3, 2], [1, 2, 3, 1, 2, 3, 2, 1], [0, 1, 2, 3, 2, 1, 2, 3], [3, 2, 1, 0, 1, 2, 1, -1]], rhythm: [R8b, R8, R8b, R8]
    }
  };
  Object.keys(MG_THEMES).forEach(id => { const key = 'mg_' + id; BGM_SONGS[key] = mgBuildSong(MG_THEMES[id]); MOOD_ALIAS[key] = key; });
  MOOD_ALIAS.silent = 'silent';
  function _bgmCloseLater(old, sec){
    try { setTimeout(function(){ try { old.filt.disconnect(); } catch (e) {} try { old.gain.disconnect(); } catch (e) {} try { if (old.vol) old.vol.disconnect(); } catch (e) {} }, Math.max(60, sec * 1000)); } catch (e) {}
  }
  function bgmStopAll(ms){
    if (!ctx) { bgmEngine.bus = null; bgmEngine.song = null; bgmEngine.filt = null; bgmEngine.mood = null; bgmEngine.started = false; bgmEngine.fading = []; bgmEngine.fastIn = false; return; }
    const t = ctx.currentTime; const fade = ms == null ? 0.12 : Math.max(0.02, ms / 1000);
    if (bgmEngine.bus) {
      const old = bgmEngine.bus;
      try {
        const p = old.gain.gain;
        if (typeof p.cancelAndHoldAtTime === 'function') { p.cancelAndHoldAtTime(t); p.exponentialRampToValueAtTime(0.0001, t + fade); }
        else { p.cancelScheduledValues(t); p.setValueAtTime(Math.max(0.0001, p.value), t); p.exponentialRampToValueAtTime(0.0001, t + fade); }
      } catch (e) {}
      _bgmCloseLater(old, fade + 0.15);
    }
    bgmEngine.bus = null; bgmEngine.song = null; bgmEngine.filt = null; bgmEngine.mood = null; bgmEngine.started = false; bgmEngine.fading = []; bgmEngine.fastIn = false;
  }

  const bgmEngine = { song: null, mood: null, bus: null, filt: null, nextT: 0, bar: 0, barsPlayed: 0, started: false, fading: [], xfadeIn: 1.35, xfadeOut: 1.15, fastIn: false, switches: 0, lastFade: null };
  const BGM_FAST_IN = 0.45; /* v148(#65831): 미니게임 진입 즉시 재생 — 1회성 fastIn 페이드인(초) */
  /* v152(#66941): 구역(마을 village ↔ 몬스터 구역 danger ↔ 던전 dungeon ↔ 밤 night) 전환은 0.6~1.0s 짧은 크로스페이드 — 나머지 전환은 기존 1.35s/1.15s 유지 */
  const BGM_ZONE_XFADE_IN = 0.8, BGM_ZONE_XFADE_OUT = 0.7;
  const BGM_ZONE_MOODS = { village: 1, danger: 1, dungeon: 1, night: 1 };
  const BGM_BASE_XFADE_IN = 1.35, BGM_BASE_XFADE_OUT = 1.15;

  /* v111: 크로스페이드 버스 — filt → env(페이드 인/아웃 0..1) → vol(목표 음량) → musicGain.
     기존에는 매 tick gain.value 를 덮어써 페이드 인이 사라졌다 → env/vol 분리로 끊김 없는 전환 */
  function bgmMakeBus(mood){
    const song = BGM_SONGS[mood]; if (!song || !ctx) return null;
    try {
      const env = ctx.createGain(); env.gain.value = 0.0001;
      const vg = ctx.createGain(); vg.gain.value = 0.0001;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = song.cutoff || 3000; f.Q.value = 0.5;
      f.connect(env); env.connect(vg); vg.connect(musicGain || master);
      return { gain: env, vol: vg, filt: f, target: -1 };
    } catch (e) { return null; }
  }
  function _bgmTargetGain(){
    const mult = combatMode === 'none' ? 1 : 0.55;
    const nightMul = bgmEngine.mood === 'night' ? 0.95 : 1.0;
    /* v148(#65852): vol.bgm 은 musicGain 한 곳에서만 곱한다 — 여기서 또 곱해 vol.bgm²(기본 0.38 · 30% 설정 시 0.09)로 SFX보다 4~8배 작아지던 이중 곱셈 제거 */
    const v = Math.min(0.9, bgmVol * 1.55 * 1.15 * mult) * nightMul;
    return v > 0.0001 ? v : 0.0001;
  }
  function _bgmApplyVolume(){
    if (!ctx || !bgmEngine.bus) return 0;
    const bus = bgmEngine.bus; const target = _bgmTargetGain();
    if (Math.abs(target - bus.target) > 0.003) {
      const t = ctx.currentTime;
      try {
        const g = bus.vol.gain;
        if (typeof g.cancelAndHoldAtTime === 'function') { g.cancelAndHoldAtTime(t); g.linearRampToValueAtTime(target, t + 0.25); }
        else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(target, t + 0.25); }
      } catch (e) {}
      bus.target = target;
    }
    return target;
  }
  function bgmSwitch(mood){
    if (!ctx || !musicGain) return;
    const song = BGM_SONGS[mood]; if (!song) return;
    const t = ctx.currentTime;
    const prevMood = bgmEngine.mood;
    /* v148(#65831): minigameMood 가 켠 fastIn 1회성 플래그 → 0.45초 빠른 페이드인(일반 전환은 1.35초 유지) */
    const xfIn = bgmEngine.fastIn ? BGM_FAST_IN : bgmEngine.xfadeIn; bgmEngine.fastIn = false;
    /* v152(#66941): 전환 기록 — bgmTick 이 구역 전환에서만 xfadeIn/xfadeOut 을 0.8/0.7 로 잠시 낮춰 둔다 */
    bgmEngine.lastFade = { in: xfIn, out: bgmEngine.xfadeOut, zone: (prevMood && BGM_ZONE_MOODS[prevMood] && BGM_ZONE_MOODS[mood]) ? 1 : 0 };
    // 이전 곡은 1.15초 페이드아웃 · 새 곡은 1.35초 페이드인 → 두 곡이 겹치며 부드럽게 크로스페이드
    if (bgmEngine.bus) {
      const old = bgmEngine.bus;
      try {
        const p = old.gain.gain;
        if (typeof p.cancelAndHoldAtTime === 'function') { p.cancelAndHoldAtTime(t); p.exponentialRampToValueAtTime(0.0001, t + bgmEngine.xfadeOut); }
        else { p.cancelScheduledValues(t); p.setValueAtTime(Math.max(0.0001, p.value), t); p.exponentialRampToValueAtTime(0.0001, t + bgmEngine.xfadeOut); }
      } catch (e) {}
      _bgmCloseLater(old, bgmEngine.xfadeOut + 0.2);
    }
    const bus = bgmMakeBus(mood); if (!bus) return;
    bgmEngine.song = song; bgmEngine.mood = mood; bgmEngine.bus = bus; bgmEngine.filt = bus.filt;
    const target = _bgmTargetGain(); bus.target = target;
    try {
      bus.vol.gain.setValueAtTime(target, t);
      const g = bus.gain.gain; g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(1, t + xfIn);
    } catch (e) {}
    bgmEngine.nextT = t + 0.08; bgmEngine.bar = 0; bgmEngine.barsPlayed = 0; bgmEngine.started = true;
    bgmEngine.switches = (bgmEngine.switches || 0) + 1;
  }
  /* v111: bgmTone/bgmSlide/bgmNoise — 위치 인자 · 객체/배열 할당 0 (GC 0 지향) */
  function bgmTone(t, type, freq, dur, atk, rel, vol, detune){
    if (!ctx || !bgmEngine.filt) return;
    try {
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq < 20 ? 20 : freq, t);
      if (detune) osc.detune.setValueAtTime(detune, t);
      const v = vol < 0.0002 ? 0.0002 : vol; const a = atk < 0.003 ? 0.003 : atk;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + a);
      const hold = t + dur - rel; g.gain.setValueAtTime(v, hold > t + a ? hold : t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
      osc.connect(g); g.connect(bgmEngine.filt);
      osc.start(t); osc.stop(t + dur + 0.06);
    } catch (e) {}
  }
  function bgmSlide(t, type, f0, f1, dur, atk, rel, vol){
    if (!ctx || !bgmEngine.filt) return;
    try {
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(f0 < 20 ? 20 : f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1 < 20 ? 20 : f1, t + dur);
      const v = vol < 0.0002 ? 0.0002 : vol; const a = atk < 0.003 ? 0.003 : atk;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
      osc.connect(g); g.connect(bgmEngine.filt);
      osc.start(t); osc.stop(t + dur + 0.06);
    } catch (e) {}
  }
  function bgmNoise(t, type, f0, q, dur, vol){
    if (!ctx || !noiseBuf || !bgmEngine.filt) return;
    try {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q;
      const g = ctx.createGain(); const v = vol < 0.0002 ? 0.0002 : vol;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(bgmEngine.filt);
      src.start(t); src.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function bgmScheduleBar(song, barIdx, start){
    const beat = 60 / song.bpm; const barDur = beat * song.beatPerBar;
    const ch = song.chords[barIdx % song.chords.length]; const root = ch[0]; const ivs = CH[ch[1]] || CH.maj7; const nIv = ivs.length;
    const sec = ((barIdx / 8) | 0) % Math.max(1, Math.ceil(song.bars / 8));
    const light = BGM_LIGHT; const padType = song.padType || 'triangle';
    // 1) 패드 코드 (마디 전체 길게, 느린 어택)
    for (let i = 0; i < nIv; i++) {
      const m = root + ivs[i];
      bgmTone(start, padType, mtof(m), barDur * 1.02, 0.5, 0.8, song.padVol * (i === 0 ? 1.15 : 0.8), (i & 1) ? 4 : -3);
      if (!light) bgmTone(start, 'sine', mtof(m + 12), barDur, 0.7, 0.9, song.padVol * 0.33, 0);
    }
    // 1b) v111 장면 레이어 — 하프 롤·저음 페달(던전) · 우쿨렐레 스트럼(광장)
    if (song.harp) {
      bgmTone(start, 'triangle', mtof(root), 1.7, 0.006, 1.25, 0.052, 0);
      bgmTone(start + 0.05, 'triangle', mtof(root + 7), 1.55, 0.006, 1.15, 0.036, 0);
      bgmTone(start + 0.1, 'triangle', mtof(root + 12), 1.45, 0.006, 1.05, 0.03, 0);
      bgmTone(start + beat * 2 + 0.02, 'triangle', mtof(root + ivs[nIv - 1]), 1.15, 0.008, 0.85, 0.03, 0);
      if (!light) bgmTone(start + beat * 1.5, 'triangle', mtof(root + ivs[nIv > 2 ? 2 : 1]), 0.9, 0.008, 0.6, 0.022, 0);
    }
    if (song.pedal) {
      bgmTone(start, 'sine', mtof(root - 24), barDur * 1.05, 0.6, 0.9, 0.062, -3);
      if (!light) bgmTone(start, 'sine', mtof(root - 24), barDur * 1.05, 0.6, 0.9, 0.046, 4);
    }
    if (song.ukulele) {
      for (let s = 1; s <= 3; s += 2) {
        const st = start + beat * s; const lim = light ? 2 : (nIv < 3 ? nIv : 3);
        for (let i = 0; i < lim; i++) bgmTone(st + i * 0.018, 'triangle', mtof(root + ivs[i] + 12), 0.2, 0.006, 0.13, i === 0 ? 0.024 : 0.018, (i - 1) * 2);
      }
      if (!light) for (let b2 = 0; b2 < 4; b2++) bgmTone(start + beat * (b2 + 0.5), 'sine', mtof(root + ivs[(b2 + 1) % nIv] + 24), 0.16, 0.004, 0.11, 0.011, 0);
    }
    // 2) 부드러운 베이스
    bgmTone(start, 'sine', mtof(root - 24), beat * 1.9, 0.03, 0.35, song.bassVol, 0);
    if (song.beatPerBar >= 4) bgmTone(start + beat * 2, 'triangle', mtof(root - 12), beat * 1.6, 0.03, 0.35, song.bassVol * 0.7, 0);
    if (song.bars >= 32 && (barIdx & 1) === 1) bgmTone(start + beat * 3.5, 'sine', mtof(root - 17), beat * 0.5, 0.02, 0.15, song.bassVol * 0.5, 0);
    // 3) 아르페지오 (부드러운 8분/16분)
    const steps = song.beatPerBar * song.arpDiv; const stepDur = beat / song.arpDiv;
    const patArr = song.arpPattern; const patLen = patArr.length; const secOct = (sec & 1) ? 12 : 0;
    const arpType = song.harp ? 'triangle' : (song.musicBox ? 'sine' : 'triangle');
    const arpMod = song.arpDiv === 4 ? 4 : 2;
    for (let k = 0; k < steps; k++) {
      const pat = patArr[k % patLen] % nIv; const m = root + ivs[pat] + (pat >= 3 ? 12 : 0) + secOct;
      const sw = song.swing ? ((k & 1) ? song.swing * stepDur : 0) : 0;
      bgmTone(start + k * stepDur + sw, arpType, mtof(m), stepDur * 1.5, 0.008, stepDur * 0.6, song.arpVol * ((k % arpMod === 0) ? 1.15 : 0.78), 0);
    }
    // 4) 멜로디 (8마디 프레이즈 반복, 섹션마다 옥타브/음량 미세 변화)
    const mel = song.melody; const melLen = mel ? mel.length : 0;
    if (melLen > 0) {
      const melBar = mel[(((barIdx / 8) | 0) * 8 + (barIdx & 7)) % melLen];
      if (melBar && melBar.length) {
        const oct = (sec === 2 && song.bars >= 32) ? 12 : 0;
        const mvol = song.melVol * (sec === 0 ? 0.85 : sec === 1 ? 1.0 : sec === 2 ? 0.95 : 0.8);
        const mType = song.harp ? 'triangle' : (song.musicBox ? 'sine' : 'triangle');
        for (let j = 0; j < melBar.length; j++) {
          const ev = melBar[j]; const b = ev[0], m = ev[1], d = ev[2]; const mt = start + b * beat;
          bgmTone(mt, mType, mtof(m + oct), Math.max(0.12, d * beat * 0.95), 0.018, Math.min(0.4, d * beat * 0.5), mvol, 0);
          if (song.musicBox && !light) bgmTone(mt, 'sine', mtof(m + oct + 12), Math.max(0.1, d * beat * 0.6), 0.01, 0.25, mvol * 0.28, 0);
          if (song.glock) {
            bgmTone(mt, 'sine', mtof(m + oct + 12), Math.max(0.09, d * beat * 0.5), 0.004, 0.2, mvol * 0.42, 0);
            if (!light) bgmTone(mt, 'sine', mtof(m + oct + 19), Math.max(0.07, d * beat * 0.4), 0.003, 0.16, mvol * 0.2, 0);
          }
        }
      }
    }
    // 4b) v111 설원 윈드벨 · 수중 거품/소나르 · 업템포 펄스
    if (song.windBell) {
      const k1 = (barIdx * 7) % nIv; const k2 = (barIdx * 5 + 2) % nIv;
      bgmTone(start + beat * 1.5, 'sine', mtof(root + ivs[k1] + 24), 0.9, 0.004, 0.72, 0.02, 0);
      bgmTone(start + beat * 3.25, 'sine', mtof(root + ivs[k2] + 24), 1.1, 0.004, 0.88, 0.016, 0);
      if (!light) bgmTone(start + beat * 2.25, 'sine', mtof(root + 19 + 12), 0.75, 0.003, 0.6, 0.008, 0);
    }
    if (song.underwater) {
      const b1 = (barIdx * 3) % 4;
      bgmSlide(start + beat * (0.5 + b1 * 0.5), 'sine', 230 + (barIdx % 3) * 40, 500 + (barIdx % 3) * 60, 0.18, 0.02, 0.12, 0.024);
      if (!light) bgmSlide(start + beat * (2.25 + ((barIdx * 5) % 3) * 0.4), 'sine', 320, 650, 0.14, 0.015, 0.1, 0.017);
      if ((barIdx & 3) === 0) bgmTone(start, 'sine', mtof(root + 24), 2.4, 0.02, 2.0, 0.03, 0);
      if ((barIdx & 3) === 2 && !light) bgmTone(start + beat * 2, 'sine', mtof(root + 31), 2.0, 0.02, 1.7, 0.021, 0);
    }
    if (song.pulse) {
      const step8 = beat * 0.5;
      for (let q8 = 0; q8 < 8; q8++) {
        const acc = (q8 & 1) === 0;
        const pf = mtof(root - 12 + (((q8 & 3) === 2) ? 7 : 0));
        bgmTone(start + q8 * step8, 'triangle', pf, step8 * 0.85, 0.004, 0.055, acc ? 0.055 : 0.032, 0);
      }
    }
    /* v161: 16분 베이스 펄스 · 고딕 오르간 스탭 · 드라이브 신스 · 마림바 오스티나토 (노드/리터럴 할당 0) */
    if (song.bass16) {
      const s16 = beat * 0.25;
      for (let k16 = 0; k16 < 16; k16++) {
        const acc = (k16 & 3) === 0;
        const f8 = mtof(root - 12 + (((k16 & 7) === 6) ? 7 : 0) + ((k16 & 7) === 2 ? 12 : 0));
        bgmTone(start + k16 * s16, 'triangle', f8, s16 * 1.9, 0.004, s16 * 0.9, acc ? 0.062 : 0.038, 0);
      }
    }
    if (song.organ) {
      const limO = light ? 1 : 3;
      for (let qo = 0; qo < 4; qo += 2) {
        const stO = start + beat * qo;
        for (let io = 0; io < limO; io++) bgmTone(stO, 'triangle', mtof(root + 12 + ivs[io]), beat * 0.92, 0.02, 0.35, 0.032, io === 1 ? 3 : -3);
        if (!light) bgmTone(stO, 'sine', mtof(root), beat * 0.92, 0.02, 0.4, 0.045, 0);
      }
    }
    if (song.drive) {
      const s16d = beat * 0.25;
      for (let kd = 0; kd < 8; kd++) {
        const stD = start + (kd * 2 + 1) * s16d;
        const mD = root + 24 + ivs[(kd * 2 + 1) % nIv];
        bgmTone(stD, 'triangle', mtof(mD), s16d * 1.7, 0.006, s16d * 0.7, 0.026, 0);
        if (!light) bgmTone(stD, 'sine', mtof(mD + 12), s16d * 1.4, 0.005, s16d * 0.6, 0.012, 0);
      }
    }
    if (song.marimba) {
      const step8m = beat * 0.5;
      const mseq = MARIMBA_SEQ;
      for (let qm = 0; qm < 8; qm++) {
        const mM = root + 12 + ivs[mseq[qm] % nIv] + (qm === 5 ? 12 : 0);
        bgmTone(start + qm * step8m + ((qm & 1) ? 0.012 : 0), 'triangle', mtof(mM), 0.22, 0.004, 0.16, qm === 0 ? 0.05 : 0.036, 0);
        if (!light) bgmTone(start + qm * step8m, 'sine', mtof(mM + 12), 0.14, 0.003, 0.1, 0.016, 0);
      }
    }
    // 5) 아주 옅은 리듬 (아케이드/아레나/던전 심장박동)
    if (song.heartbeat) {
      bgmSlide(start, 'sine', 66, 34, 0.14, 0.006, 0.1, 0.095);
      bgmSlide(start + beat * 0.33, 'sine', 56, 30, 0.12, 0.006, 0.085, 0.065);
      if (!light && (barIdx & 1) === 1) {
        bgmSlide(start + beat * 2, 'sine', 62, 32, 0.13, 0.006, 0.09, 0.075);
        bgmSlide(start + beat * 2.33, 'sine', 52, 28, 0.11, 0.006, 0.08, 0.05);
      }
    }
    if (song.perc === 'soft') {
      if ((barIdx & 1) === 0) bgmSlide(start, 'sine', 62, 40, 0.16, 0.005, 0.12, 0.09);
      if ((barIdx & 3) === 2) bgmNoise(start + beat * 2, 'highpass', 5200, 0.7, 0.06, 0.012);
    } else if (song.perc === 'arcade') {
      bgmSlide(start, 'sine', 70, 42, 0.11, 0.004, 0.08, 0.075);
      bgmSlide(start + beat * 2, 'sine', 70, 42, 0.11, 0.004, 0.08, 0.065);
      bgmNoise(start + beat * 1, 'highpass', 6800, 0.7, 0.035, 0.014);
      bgmNoise(start + beat * 3, 'highpass', 6800, 0.7, 0.035, 0.014);
      bgmNoise(start + beat * 3.5, 'highpass', 7800, 0.7, 0.02, 0.008);
    } else if (song.perc === 'tense') {
      /* v152(#66941): 몬스터 구역 — 낮은 드럼 펄스(쿵) + 오프비트 하이햇 + 2마디마다 경고 드럼 */
      bgmSlide(start, 'sine', 88, 44, 0.16, 0.004, 0.1, 0.11);
      bgmSlide(start + beat * 2, 'sine', 84, 42, 0.14, 0.004, 0.1, 0.085);
      if (!light) {
        bgmNoise(start + beat * 0.5, 'highpass', 6200, 0.8, 0.03, 0.011);
        bgmNoise(start + beat * 1.5, 'highpass', 6200, 0.8, 0.03, 0.012);
        bgmNoise(start + beat * 2.5, 'highpass', 6200, 0.8, 0.03, 0.011);
        bgmNoise(start + beat * 3.5, 'highpass', 6600, 0.8, 0.03, 0.012);
        if ((barIdx & 1) === 1) { bgmSlide(start + beat * 3, 'sine', 70, 38, 0.2, 0.005, 0.14, 0.07); bgmNoise(start + beat * 3, 'bandpass', 1800, 1.2, 0.08, 0.02); }
      }
    } else if (song.perc === 'battle') {
      /* v161: 들판 전투 · 돌발 레이드 — 134BPM 킥(0·1.5·2·3.5박) + 2·4박 스네어 + 16분 하이햇 + 4마디 톰 필 */
      const s16b = beat * 0.25;
      bgmSlide(start, 'sine', 128, 40, 0.17, 0.004, 0.11, 0.13);
      bgmSlide(start + beat * 1.5, 'sine', 120, 42, 0.13, 0.004, 0.09, 0.085);
      bgmSlide(start + beat * 2, 'sine', 124, 40, 0.16, 0.004, 0.1, 0.115);
      bgmSlide(start + beat * 3.5, 'sine', 118, 44, 0.12, 0.004, 0.085, 0.08);
      bgmNoise(start + beat * 1, 'bandpass', 1900, 0.9, 0.12, 0.085);
      bgmNoise(start + beat * 3, 'bandpass', 1700, 0.9, 0.12, 0.09);
      bgmNoise(start + beat * 1, 'highpass', 5200, 0.7, 0.035, 0.03);
      bgmNoise(start + beat * 3, 'highpass', 5200, 0.7, 0.035, 0.032);
      if (!light) for (let hb = 0; hb < 16; hb += 2) bgmNoise(start + hb * s16b, 'highpass', 6800, 0.8, 0.02, (hb & 2) ? 0.014 : 0.02);
      if ((barIdx & 3) === 3) { bgmSlide(start + beat * 3.25, 'sine', 150, 70, 0.09, 0.004, 0.06, 0.07); bgmSlide(start + beat * 3.75, 'sine', 130, 60, 0.08, 0.004, 0.055, 0.065); }
      if (barIdx % 8 === 0) bgmNoise(start, 'highpass', 4200, 0.7, 0.3, 0.035);
    } else if (song.perc === 'dark') {
      /* v161: 던전 · 보스전 — 144BPM 묵직한 더블킥(0·3·6·8·11·14) + 2·4박 스네어 + 16분 햇 + 4마디 톰 롤 + 8마디 크래시 */
      const s16k = beat * 0.25;
      bgmSlide(start, 'sine', 150, 34, 0.19, 0.004, 0.12, 0.16);
      bgmSlide(start + s16k * 3, 'sine', 138, 36, 0.13, 0.004, 0.09, 0.11);
      bgmSlide(start + s16k * 6, 'sine', 140, 36, 0.13, 0.004, 0.09, 0.12);
      bgmSlide(start + beat * 2, 'sine', 146, 34, 0.18, 0.004, 0.11, 0.15);
      bgmSlide(start + s16k * 11, 'sine', 132, 38, 0.12, 0.004, 0.085, 0.1);
      bgmSlide(start + s16k * 14, 'sine', 136, 38, 0.12, 0.004, 0.085, 0.105);
      bgmNoise(start + beat * 1, 'bandpass', 1500, 0.8, 0.14, 0.1);
      bgmNoise(start + beat * 1, 'highpass', 4600, 0.7, 0.05, 0.035);
      bgmNoise(start + beat * 3, 'bandpass', 1400, 0.8, 0.15, 0.11);
      bgmNoise(start + beat * 3, 'highpass', 4600, 0.7, 0.05, 0.038);
      if ((barIdx & 3) === 3) { bgmSlide(start + beat * 3, 'sine', 170, 84, 0.1, 0.004, 0.07, 0.09); bgmSlide(start + beat * 3.5, 'sine', 150, 74, 0.1, 0.004, 0.07, 0.095); bgmSlide(start + s16k * 15, 'sine', 134, 66, 0.09, 0.004, 0.06, 0.1); }
      if (!light) for (let hk = 0; hk < 16; hk++) { if (hk === 14) continue; bgmNoise(start + hk * s16k, 'highpass', 7200, 0.8, 0.02, (hk & 3) === 2 ? 0.014 : 0.009); }
      if ((barIdx & 7) === 0) { bgmNoise(start, 'highpass', 3600, 0.7, 0.42, 0.05); bgmTone(start, 'triangle', mtof(root - 12), 0.9, 0.01, 0.7, 0.06, 0); }
    } else if (song.perc === 'gothic') {
      /* v161: 몬스터 웨이브! — 146BPM 고딕 행진 (4분 킥 + 2·4박 스네어 + 8분 햇 + 8마디 파이프 오르간 종 + 4마디 톰 필) */
      const s16g = beat * 0.25;
      for (let qg = 0; qg < 4; qg++) bgmSlide(start + beat * qg, 'sine', qg === 2 ? 120 : 132, 40, 0.14, 0.004, 0.09, qg === 2 ? 0.12 : 0.1);
      bgmSlide(start + s16g * 10, 'sine', 118, 44, 0.11, 0.004, 0.08, 0.08);
      bgmNoise(start + beat * 1, 'bandpass', 1700, 0.9, 0.11, 0.075);
      bgmNoise(start + beat * 3, 'bandpass', 1600, 0.9, 0.11, 0.08);
      if (!light) for (let hg = 0; hg < 8; hg++) bgmNoise(start + hg * beat * 0.5, 'highpass', 6600, 0.8, 0.022, (hg & 1) ? 0.011 : 0.02);
      if ((barIdx & 7) === 0) { bgmTone(start, 'sine', mtof(root - 12), 1.6, 0.02, 1.2, 0.06, 0); bgmTone(start, 'triangle', mtof(root + 7), 1.2, 0.02, 0.9, 0.04, 0); bgmNoise(start, 'highpass', 3200, 0.7, 0.5, 0.04); }
      if ((barIdx & 3) === 3) { bgmSlide(start + beat * 3.25, 'sine', 150, 76, 0.09, 0.004, 0.06, 0.075); bgmSlide(start + beat * 3.75, 'sine', 132, 68, 0.09, 0.004, 0.06, 0.08); }
    } else if (song.perc === 'runner') {
      /* v161: 팡팡 러시! — 140BPM 록 러너 (4분 킥 + 2·4박 스네어 + 16분 햇 + 오프비트 오픈햇 + 크래시) */
      const br = beat;
      for (let qr = 0; qr < 4; qr++) bgmSlide(start + br * qr, 'sine', 148, 40, 0.13, 0.004, 0.085, qr === 0 ? 0.14 : 0.11);
      bgmNoise(start + br * 1, 'bandpass', 2000, 0.9, 0.11, 0.085);
      bgmNoise(start + br * 3, 'bandpass', 1900, 0.9, 0.11, 0.09);
      bgmNoise(start + br * 1, 'highpass', 5600, 0.7, 0.03, 0.03);
      bgmNoise(start + br * 3, 'highpass', 5600, 0.7, 0.03, 0.032);
      if (!light) { for (let hr = 0; hr < 8; hr++) bgmNoise(start + hr * br * 0.5, 'highpass', 7400, 0.8, 0.018, (hr & 1) ? 0.007 : 0.016); for (let orr = 0; orr < 4; orr++) bgmNoise(start + (orr + 0.5) * br, 'bandpass', 5200, 1.2, 0.05, 0.026); }
      if ((barIdx & 3) === 0) bgmNoise(start, 'highpass', 4000, 0.7, 0.34, 0.05);
      if ((barIdx & 3) === 3) bgmNoise(start + br * 3.5, 'bandpass', 2600, 0.8, 0.26, 0.04);
    } else if (song.perc === 'pop') {
      /* v161: 스위트 팡팡! — 118BPM 통통 튀는 팝 퍼커션 (킥 + 클랩 + 16분 셰이커 + 블룹) */
      const s16p = beat * 0.25;
      bgmSlide(start, 'sine', 120, 52, 0.12, 0.004, 0.08, 0.1);
      bgmSlide(start + beat * 2, 'sine', 116, 50, 0.12, 0.004, 0.08, 0.09);
      bgmSlide(start + s16p * 11, 'sine', 110, 54, 0.09, 0.004, 0.06, 0.06);
      bgmNoise(start + beat * 1, 'bandpass', 2200, 1.1, 0.07, 0.06);
      bgmNoise(start + beat * 3, 'bandpass', 2300, 1.1, 0.07, 0.065);
      if (!light) for (let hp = 0; hp < 16; hp++) bgmNoise(start + hp * s16p, 'highpass', 7800, 0.9, 0.015, (hp & 3) === 2 ? 0.012 : 0.007);
      bgmSlide(start + beat * 1.5, 'sine', 480, 900, 0.06, 0.006, 0.04, 0.02);
      bgmSlide(start + beat * 2.5, 'sine', 520, 1040, 0.06, 0.006, 0.04, 0.022);
    } else if (song.perc === 'marimba') {
      /* v161: 타일 트리오! — 104BPM 마림바 그루브 (소프트 킥 + 우드 클라베 + 8분 셰이커) */
      bgmSlide(start, 'sine', 104, 50, 0.11, 0.004, 0.07, 0.075);
      bgmSlide(start + beat * 2, 'sine', 98, 48, 0.1, 0.004, 0.07, 0.065);
      bgmNoise(start + beat * 0.5, 'bandpass', 1700, 3.5, 0.03, 0.03);
      bgmNoise(start + beat * 1.5, 'highpass', 7000, 0.9, 0.018, 0.012);
      bgmNoise(start + beat * 2.5, 'bandpass', 1900, 3.5, 0.03, 0.032);
      bgmNoise(start + beat * 3, 'highpass', 7000, 0.9, 0.018, 0.01);
      bgmNoise(start + beat * 3.5, 'highpass', 7600, 0.9, 0.018, 0.013);
      bgmNoise(start + beat * 1.75, 'bandpass', 1500, 3, 0.025, 0.018);
    } else if (song.perc === 'aqua') {
      /* v161: 오션 먹방! — 124BPM 물결 퍼커션 (통통 킥 + 버블 셰이커 + 블룹 슬라이드) */
      const s16a = beat * 0.25;
      bgmSlide(start, 'sine', 110, 56, 0.12, 0.006, 0.07, 0.09);
      bgmSlide(start + beat * 2, 'sine', 104, 54, 0.11, 0.006, 0.07, 0.08);
      if (!light) for (let ha = 0; ha < 8; ha++) bgmNoise(start + (ha + 0.5) * beat * 0.5, 'bandpass', 2400, 1.6, 0.035, 0.022);
      bgmNoise(start + beat * 1, 'highpass', 6800, 0.9, 0.022, 0.02);
      bgmNoise(start + beat * 3, 'highpass', 6800, 0.9, 0.022, 0.022);
      bgmSlide(start + beat * 0.75, 'sine', 420, 960, 0.07, 0.006, 0.04, 0.022);
      bgmSlide(start + beat * 2.75, 'sine', 520, 1180, 0.07, 0.006, 0.04, 0.024);
      bgmSlide(start + s16a * 14, 'sine', 360, 820, 0.06, 0.006, 0.04, 0.018);
    }
  }
  /* v111: iOS 백그라운드 복귀 시 suspended/interrupted 컨텍스트 안전 재개 */
  let _audioHidden = false, _lastAutoResumeMs = 0;
  function bgmTick(){
    if (!ctx || !musicGain) return;
    if (document.hidden || _audioHidden) { bgmEngine.nextT = 0; return; } /* v106/v111: 백그라운드 탭에서는 BGM 스케줄 중단 */
    if (ctx.state !== 'running') {
      // v111: iOS 인터럽션(전화·앱 전환) 후 suspended/interrupted 로 남으면 0.8초 간격으로 스스로 복구 시도
      if (unlocked && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
        const nowMs = Date.now();
        if (nowMs - _lastAutoResumeMs > 800) { _lastAutoResumeMs = nowMs; safeResume(); }
      }
      return;
    }
    if (!bgmStarted || muted) return;
    if (bgmMood === 'silent') { if (bgmEngine.bus) bgmStopAll(80); return; }
    const mood = MOOD_ALIAS[bgmMood] || 'plaza';
    const want = BGM_SONGS[mood] ? mood : 'plaza';
    if (bgmEngine.mood !== want) {
      /* v152(#66941): 구역 간 전환은 0.8s/0.7s 크로스페이드 — 전환이 끝나면 기본값(1.35/1.15)으로 되돌린다 */
      const _zoneX = !!(bgmEngine.mood && BGM_ZONE_MOODS[bgmEngine.mood] && BGM_ZONE_MOODS[want]) && !bgmEngine.fastIn;
      if (_zoneX) { bgmEngine.xfadeIn = BGM_ZONE_XFADE_IN; bgmEngine.xfadeOut = BGM_ZONE_XFADE_OUT; }
      bgmSwitch(want);
      if (_zoneX) { bgmEngine.xfadeIn = BGM_BASE_XFADE_IN; bgmEngine.xfadeOut = BGM_BASE_XFADE_OUT; }
    }
    if (!bgmEngine.song || !bgmEngine.bus) return;
    // 볼륨 반영 (BGM 슬라이더 · 음소거 · 볼륨 0) — env 페이드 인/아웃은 건드리지 않고 vol 버스만 0.25초 램프
    const target = _bgmApplyVolume();
    if (target * vol.bgm < 0.004) return; /* v148(#65852): 실효 BGM 음량(버스 목표 × musicGain) 0이면 스케줄 정지 — vol.bgm 0 에서 마디 낭비 0 */
    const now = ctx.currentTime; const song = bgmEngine.song; const beat = 60 / song.bpm; const barDur = beat * song.beatPerBar;
    if (bgmEngine.nextT < now - 0.2) bgmEngine.nextT = now + 0.06;
    let guard = 0;
    while (bgmEngine.nextT < now + 0.65 && guard++ < 4) {
      bgmScheduleBar(song, bgmEngine.bar, bgmEngine.nextT);
      bgmEngine.nextT += barDur; bgmEngine.bar++; bgmEngine.barsPlayed++;
    }
  }
  setInterval(bgmTick, 50);

  /* v6 아기자기 환경음 스케줄러 (밤 귀뚜라미 / 모닥불 타닥) */
  let ambNight = false, ambFire = false, ambT = 0;
  setInterval(() => {
    if (!ctx || muted || !unlocked || _audioHidden || ctx.state !== 'running') return;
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

  /* v106: 동시 SFX 보이스 최대 6개 캡 — iOS 오디오 경합 끊김 완치
     v111: 매 호출 filter()/push() 배열 할당 제거 — 고정 Float32Array 슬롯 테이블 (GC 0 지향) */
  const SFX_MAX_VOICES = 9; /* v135: 3층 레이어드(저음 펀치·중역 어택·고역 스파클)가 잘리지 않게 6 → 9 (고정 배열·하드 캡 유지, 마스터 2단 리미터로 포화 방지) */
  const _sfxEnds = new Float32Array(SFX_MAX_VOICES);
  function _sfxSlot(dur){
    try {
      if (!ctx) return true;
      const now = ctx.currentTime;
      const end = now + Math.max(0.02, dur || 0.1);
      for (let i = 0; i < SFX_MAX_VOICES; i++) {
        if (_sfxEnds[i] <= now) { _sfxEnds[i] = end; return true; }
      }
      return false;
    } catch (e) { return true; }
  }
  function _sfxActive(){
    if (!ctx) return 0;
    const now = ctx.currentTime; let n = 0;
    for (let i = 0; i < SFX_MAX_VOICES; i++) if (_sfxEnds[i] > now) n++;
    return n;
  }
  function _sfxReset(){ for (let i = 0; i < SFX_MAX_VOICES; i++) _sfxEnds[i] = 0; }
  function playBuf(name, opt){
    opt = opt || {};
    if (!ctx || muted || ctx.state !== 'running') return false;
    const pool = buffers[name];
    if (!pool || !pool.length) return false;
    try {
      const buf = pool[(Math.random() * pool.length) | 0];
      const _dur = Math.min(buf.duration / (opt.rate || 1), opt.dur || 9) + (opt.delay || 0);
      if (!_sfxSlot(_dur)) return false;
      const t = ctx.currentTime + (opt.delay || 0);
      const src = ctx.createBufferSource(); src.buffer = buf;
      if (opt.rate) src.playbackRate.value = opt.rate;
      const g = ctx.createGain();
      const v = Math.max(0.0002, opt.vol == null ? 0.85 : opt.vol);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + (opt.attack || 0.006));
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(buf.duration / (opt.rate || 1), opt.dur || 9));
      src.connect(g); g.connect(sfxGain || master);
      if (opt.wet) { const wg = ctx.createGain(); wg.gain.value = opt.wet; g.connect(wg); wg.connect(wet); }
      src.start(t);
      return true;
    } catch (e) { return false; }
  }

  /* ---- v7 레이어드 임팩트 엔진 (L1 트랜지언트 · L2 서브 · L3 크런치 · L4 재질 · L5 치명 · L6 피니셔) ---- */
  let impactTimes = [], duckT = 0, baseMasterGain = 0.92;
  function duckBgm(amount, sec){
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(muted ? 0 : baseMasterGain * (1 - amount), t);
      master.gain.linearRampToValueAtTime(muted ? 0 : baseMasterGain, t + (sec || 0.16));
    } catch (e) {}
  }
  function impact(crit, stage, material, combo, weapon){
    if (!ctx || muted) return;
    const st = Math.max(0, Math.min(2, stage == null ? (crit ? 1 : 0) : stage));
    const now = ctx.currentTime;
    impactTimes = impactTimes.filter(t => now - t < 0.09); impactTimes.push(now);
    const cap = impactTimes.length > 5 ? 0.55 : 1; // 동시 발음 상한 5 (초과 시 감쇠)
    // v7.3 연격 피치 상승: 1→2→3→치명타로 갈수록 톤이 반음씩 올라간다
    const cb = Math.min(8, Math.max(0, combo || 0));
    const pitch = 1 + cb * 0.045 + (crit ? 0.06 : 0);
    const rate = (0.94 + Math.random() * 0.12) * pitch;
    // L0 피니셔 프리-스웰 (v172: 하이패스 → 따뜻한 밴드패스)
    if (st === 2) noise({ type: 'bandpass', f0: 1100 * pitch, f1: 2400 * pitch, q: 1.1, dur: 0.08, vol: 0.055 * cap, attack: 0.06, wet: 0.1 });
    // L1 트랜지언트 — v172: 2–5kHz 쨍한 클릭 → 따뜻한 금속 밴드패스 "팅" + 낮은 공명(고역 띡띡 절제)
    noise({ type: 'bandpass', f0: (1750 + Math.random() * 500) * pitch, f1: 1050 * pitch, q: 2.1, dur: 0.042, vol: (0.17 + st * 0.03) * cap, attack: 0.0015, wet: 0.06 });
    v172Metal(pitch * (1 + st * 0.04), (0.6 + st * 0.18) * cap, { dur: 0.1 + st * 0.03, delay: 0.002 });
    // L2 서브 펀치 130→45Hz (v172: 컷오프 420→380 따뜻하게)
    tone({ freq: (130 - st * 10) * pitch, to: (45 - st * 4) * pitch, type: 'sine', cutoff: 380, dur: 0.11 + st * 0.035, vol: (0.36 + st * 0.07) * cap, attack: 0.003, wet: 0.08 });
    /* v135 중역 어택 — 800~2.4kHz 짧은 바디로 '퍽' 소리에 살을 붙인다 */
    noise({ type: 'bandpass', f0: 1500 + st * 280 + Math.random() * 400, f1: 620, q: 1.3, dur: 0.045 + st * 0.012, vol: (0.2 + st * 0.05) * cap, attack: 0.002, wet: 0.1 });
    tone({ freq: (250 + st * 40) * pitch, to: (150 + st * 20) * pitch, type: 'triangle', cutoff: 2600, dur: 0.055 + st * 0.02, vol: (0.12 + st * 0.04) * cap, attack: 0.002, wet: 0.1 });
    // 연격 상승 톤 (콤보 1부터 반음씩 상승하는 짧은 트라이앵글)
    if (cb >= 1) { const _vf = v135Pitch(cb - 1, 659.25); tone({ freq: _vf, to: _vf * 1.5, type: 'triangle', cutoff: 5200, dur: 0.09 + Math.min(0.05, cb * 0.006), vol: 0.07 + Math.min(0.06, cb * 0.008), attack: 0.002, wet: 0.2 }); if (cb >= 2) v135Sparkle(cb - 1, 0.5 + Math.min(0.55, cb * 0.06)); } /* v135: 반음 → 펜타토닉 계단 + 크리스프 스파클 */
    if (crit) v135Sparkle(Math.min(11, cb + 4), 1.0, { base: 880, dur: 0.22 }); /* v135 치명타: 고역 크리스프 스파클을 앞쪽 슬롯에 배치 */
    // L3 바디: 샘플 + 밴드패스 크런치
    const ok = playBuf('hit', { vol: (0.86 + st * 0.08) * cap, rate: rate * (1.04 - st * 0.12), wet: 0.1 });
    if (!ok) noise({ type: 'lowpass', f0: 640 + st * 160, f1: 110, dur: 0.15 + st * 0.03, vol: 0.32 * cap, wet: 0.14 });
    noise({ type: 'bandpass', f0: 1600 - st * 200 + Math.random() * 500, f1: 520, q: 0.9, dur: 0.055 + st * 0.02, vol: (0.24 + st * 0.05) * cap, attack: 0.003, wet: 0.1 });
    // L4 재질 레이어
    const mat = material || 'flesh';
    if (mat === 'armor') { clash({ heavy: st >= 1 || crit, vol: 0.72 * cap }); playBuf('metal', { vol: 0.55 * cap, rate: 0.95 + Math.random() * 0.1, wet: 0.22 }); tone({ freq: 2100 + Math.random() * 600, to: 1500, type: 'triangle', cutoff: 5200, dur: 0.15, vol: 0.1 * cap, wet: 0.3 }); }
    else if (mat === 'wood') { tone({ freq: 420 + Math.random() * 80, to: 150, type: 'triangle', cutoff: 1400, dur: 0.09, vol: 0.2 * cap, wet: 0.1 }); noise({ type: 'bandpass', f0: 900, q: 2.2, dur: 0.05, vol: 0.16 * cap, wet: 0.08 }); }
    else if (mat === 'ice') { tone({ freq: 3200, to: 2400, type: 'sine', cutoff: 4600, dur: 0.12, vol: 0.1 * cap, wet: 0.3 }); noise({ type: 'bandpass', f0: 2800, f1: 2000, q: 1.5, dur: 0.06, vol: 0.09 * cap, wet: 0.2 }); } /* v172: 고역 하이패스 → 따뜻한 밴드패스 */
    else if (mat === 'ghost') { noise({ type: 'bandpass', f0: 700, f1: 240, q: 1.6, dur: 0.24, vol: 0.2 * cap, attack: 0.03, wet: 0.35 }); tone({ freq: 320, to: 140, type: 'sine', cutoff: 900, dur: 0.22, vol: 0.1 * cap, wet: 0.3 }); }
    else if (mat === 'boss') { tone({ freq: 82, to: 32, type: 'sine', cutoff: 280, dur: 0.3, vol: 0.34 * cap, wet: 0.1 }); noise({ type: 'bandpass', f0: 1200 + Math.random() * 400, f1: 420, q: 1.1, dur: 0.09, vol: 0.22 * cap, attack: 0.002, wet: 0.12 }); tone({ freq: 210, to: 120, type: 'triangle', cutoff: 2200, dur: 0.1, vol: 0.13 * cap, attack: 0.002, wet: 0.1 }); noise({ type: 'bandpass', f0: 2800, f1: 3600, q: 1.3, dur: 0.16, vol: 0.05 * cap, attack: 0.006, wet: 0.26, delay: 0.01 }); /* v172: 하이패스 6000→10000 → 밴드패스 윤슬 */ clash({ heavy: true, vol: 0.55 * cap }); playBuf('metal', { vol: 0.4 * cap, rate: 0.72, wet: 0.24 }); noise({ type: 'lowpass', f0: 800, f1: 120, dur: 0.18, vol: 0.2 * cap, wet: 0.12 }); }
    else { noise({ type: 'lowpass', f0: 760, f1: 180, q: 0.8, dur: 0.06, vol: 0.16 * cap, attack: 0.002, wet: 0.08 }); }
    // v7.8 무기별 레이어드 폴리 (검=쉭+쨍 / 둔기·도끼=퍽+목울림 / 단검=촥 / 지팡이=수정차임+번쩍)
    const _wk = weapon || '';
    if (_wk === 'sword_1handed' || _wk === 'sword_2handed' || _wk === 'legend_sword' || _wk === 'rusty_blade') {
      noise({ type: 'bandpass', f0: 1900, f1: 780, q: 1.7, dur: 0.1, vol: 0.11 * cap, attack: 0.004, wet: 0.2 });
      clash({ heavy: st >= 2 || crit, vol: 0.62 * cap });
      playBuf('metal', { vol: 0.4 * cap, rate: 1.25, wet: 0.28 });
      tone({ freq: 1975, to: 1568, type: 'triangle', cutoff: 3800, dur: 0.14, vol: 0.05 * cap, wet: 0.3 });
    } else if (_wk === 'axe_1handed' || _wk === 'axe_2handed' || _wk === 'wood_stick') {
      tone({ freq: 150, to: 52, type: 'sine', cutoff: 420, dur: 0.2, vol: 0.34 * cap, attack: 0.002, wet: 0.12 });
      noise({ type: 'bandpass', f0: 700, f1: 260, q: 1.8, dur: 0.09, vol: 0.2 * cap, wet: 0.1 });
      tone({ freq: 520, to: 260, type: 'triangle', cutoff: 1300, dur: 0.07, vol: 0.08 * cap, wet: 0.1 });
    } else if (_wk === 'dagger') {
      noise({ type: 'bandpass', f0: 2400, f1: 1600, q: 1.7, dur: 0.05, vol: 0.1 * cap, attack: 0.002, wet: 0.15 });
      tone({ freq: 2200, to: 1800, type: 'triangle', cutoff: 4200, dur: 0.07, vol: 0.055 * cap, wet: 0.2 });
    } else if (_wk === 'staff') {
      chime([1318.5, 1760, 2349.3], 0.05, 0.028, 0.3);
      tone({ freq: 900, to: 1800, type: 'sine', cutoff: 5200, dur: 0.1, vol: 0.08 * cap, wet: 0.3 });
    }
    // 해골 '딱그락!' 뼈 부딪힘 레이어
    if (mat === 'flesh' || mat === 'armor' || mat === 'boss' || mat === 'wood') {
      if (Math.random() < 0.6) playBuf('clink', { vol: 0.2 * cap, rate: 1.5 + Math.random() * 0.4, wet: 0.14 });
      for (let bi = 0; bi < 3; bi++) noise({ type: 'bandpass', f0: 1700 + Math.random() * 900, q: 4.5, dur: 0.022, vol: 0.11 * cap, attack: 0.001, wet: 0.08, delay: 0.012 + bi * 0.028 });
    }
    // L5 치명 액센트 — 찰나의 정적(덕킹) → 쾅!
    if (crit) {
      duckBgm(0.15, 0.09);
      noise({ type: 'lowpass', f0: 950, f1: 80, dur: 0.26, vol: 0.3 * cap, delay: 0.055, wet: 0.16 });
      tone({ freq: 72, to: 30, type: 'sine', cutoff: 260, dur: 0.3, vol: 0.46 * cap, delay: 0.055, wet: 0.12 });
      playBuf('crit', { vol: 0.85, wet: 0.22 }); playBuf('metal', { vol: 0.45, wet: 0.24 });
      tone({ freq: 1760, to: 2637, type: 'triangle', cutoff: 5200, dur: 0.22, vol: 0.15, attack: 0.002, wet: 0.35 });
      chime([1318.5, 1975.5, 2637], 0.085, 0.04, 0.5);
      /* v135 치명타: 고역 크리스프 스파클 + 펜타토닉 상승 반짝임 */
      v135Sparkle(Math.min(11, cb + 4), 1.0, { base: 880, dur: 0.22 });
      noise({ type: 'bandpass', f0: 3000, f1: 4200, q: 1.3, dur: 0.2, vol: 0.055, attack: 0.012, wet: 0.3 }); /* v172: 하이패스 히스 → 부드러운 밴드패스 윤슬 */
    }
    // L6 피니셔: 서브 붐 + BGM 덕킹
    if (st === 2) {
      noise({ type: 'lowpass', f0: 900, f1: 90, dur: 0.26, vol: 0.3 * cap, attack: 0.004, wet: 0.18 });
      tone({ freq: 60, to: 28, type: 'sine', cutoff: 240, dur: 0.28, vol: 0.42 * cap, attack: 0.004, wet: 0.12 });
      duckBgm(0.22, 0.17);
    }
  }
  /* ---- v7.9: 진짜 보이스/무기 충돌/금속 폴리 ---- */
  let _lastAtkVoice = 0, _lastClashSfx = 0, _voiceCount = 0, _clashCount = 0, _annCount = 0;
  const VOICE_POOL = { attack: 'atkvoice', jump: 'jumpvoice', hurt: 'hurtvoice', cheer: 'cheer', ko: 'ko' };
  // v9.5 (#39737): 귀여운 보이스 — 낮고 거친 전사 그런트를 피치업(×1.45~1.9)한 통통한 치이프로
  const VOICE_PITCH = { attack: 1.58, jump: 1.86, hurt: 1.42, cheer: 1.38, ko: 1.6 };
  const VOICE_VOL = { attack: 0.5, jump: 0.55, hurt: 0.62, cheer: 0.78, ko: 0.7 };
  function voice(kind, opt){
    opt = opt || {};
    if (!ctx || muted) return false;
    const pool = VOICE_POOL[kind || 'attack']; if (!pool) return false;
    const now = ctx.currentTime;
    const gap = kind === 'attack' ? (opt.gap == null ? 0.34 : opt.gap) : 0.25;
    if (now - _lastAtkVoice < gap) return false;
    if (kind === 'attack' && Math.random() > (opt.chance == null ? 0.5 : opt.chance)) return false;
    const pitch = VOICE_PITCH[kind || 'attack'] || 1.5; const vk = VOICE_VOL[kind || 'attack'] || 0.6;
    const ok = playBuf(pool, { vol: (opt.vol == null ? 0.9 : opt.vol) * vk * Math.min(1, vol.voice / 0.95 + 0.05), rate: (opt.rate || 1) * pitch * (0.94 + Math.random() * 0.14), wet: 0.16, dur: opt.dur || 1.1 });
    if (ok) { _lastAtkVoice = now; _voiceCount++; }
    return ok;
  }
  function announce(name, opt){
    opt = opt || {};
    if (!ctx || muted) return false;
    const ok = playBuf(name, { vol: opt.vol == null ? 0.95 : opt.vol, rate: opt.rate || 1, wet: 0.1 });
    if (ok) _annCount++;
    return ok;
  }
  function clash(opt){
    opt = opt || {}; // 강도 1=보통 검 vs 뼈/갑옷 2=강한 충돌(패링/치명)
    if (!ctx || muted) return false;
    const now = ctx.currentTime;
    if (now - _lastClashSfx < 0.035) return false;
    _lastClashSfx = now;
    const heavy = opt.heavy ? 1 : 0;
    let ok = playBuf('clash', { vol: (0.95 + heavy * 0.2) * (opt.vol == null ? 1 : opt.vol), rate: (0.9 + Math.random() * 0.22) * (heavy ? 0.88 : 1), wet: 0.24 });
    if (ok) _clashCount++;
    playBuf(heavy ? 'clang' : 'clink', { vol: heavy ? 0.42 : 0.32, rate: heavy ? 0.85 + Math.random() * 0.25 : 0.9 + Math.random() * 0.3, wet: 0.3 });
    if (heavy) playBuf('bong', { vol: 0.34, rate: 0.9 + Math.random() * 0.2, wet: 0.24 });
    /* v172(#71383): 쨍한 고역 벨 → 따뜻한 청동 공명 + 짧은 금속 밴드패스(금속 = 묵직하고 깔끔하게) */
    const p = heavy ? 0.86 : 1.0;
    v172Metal(p, heavy ? 1.25 : 0.9, { dur: heavy ? 0.24 : 0.13, delay: 0.002 });
    tone({ freq: (1568 + Math.random() * 260) * p, to: 1318.51 * p, type: 'triangle', cutoff: 3600, dur: heavy ? 0.24 : 0.13, vol: heavy ? 0.1 : 0.065, attack: 0.003, wet: 0.32 });
    noise({ type: 'bandpass', f0: 1900 * p, f1: 860 * p, q: 1.8, dur: heavy ? 0.07 : 0.045, vol: heavy ? 0.16 : 0.1, attack: 0.002, wet: 0.14 });
    return ok;
  }
  let sizzleOn = false, sizzleT = 0, sizzleIv = null;
  function sizzle(on){
    sizzleOn = !!on;
    if (!on) return;
    if (sizzleIv) return;
    sizzleIv = setInterval(() => {
      if (!sizzleOn || !ctx || muted) return;
      noise({ type: 'bandpass', f0: 5200 + Math.random() * 2600, q: 1.6, dur: 0.09 + Math.random() * 0.05, vol: 0.12 + Math.random() * 0.08, attack: 0.004, wet: 0.06 });
      if (Math.random() < 0.55) noise({ type: 'highpass', f0: 6800 + Math.random() * 2200, q: 2.2, dur: 0.03, vol: 0.1, attack: 0.001, wet: 0.04 });
      if (Math.random() < 0.3) tone({ freq: 2400 + Math.random() * 1800, to: 3600, type: 'sine', cutoff: 7000, dur: 0.035, vol: 0.035, wet: 0.1 });
    }, 95);
  }
  function panFlip(){
    if (!ctx || muted) return false;
    const ok = playBuf('bing', { vol: 0.9, rate: 0.86 + Math.random() * 0.1, wet: 0.28 });
    playBuf('clang', { vol: 0.5, rate: 1.05 + Math.random() * 0.15, wet: 0.34, dur: 0.9 });
    playBuf('thudm', { vol: 0.45, rate: 1.1, wet: 0.16 });
    noise({ type: 'bandpass', f0: 500, f1: 2400, q: 1.2, dur: 0.2, vol: 0.22, attack: 0.03, wet: 0.2 });
    tone({ freq: 1870, to: 2340, type: 'triangle', cutoff: 6000, dur: 0.22, vol: 0.11, attack: 0.002, wet: 0.3 });
    return ok;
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
    if (!ctx || muted || ctx.state !== 'running') return false; /* v111: suspended 중 예약발음 금지(복귀 시 폭주 방지) */
    if (!_sfxSlot((o.dur || 0.22) + (o.delay || 0))) return false;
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
      osc.connect(flt); flt.connect(g); g.connect(o.bus || sfxGain || master);
      if (o.wet) { const wg = ctx.createGain(); wg.gain.value = o.wet; g.connect(wg); wg.connect(wet); }
      osc.start(t); osc.stop(t + dur + 0.04);
      return true;
    } catch (e) { return false; }
  }
  function noise(o){
    if (!ctx || muted || !noiseBuf || ctx.state !== 'running') return false;
    if (!_sfxSlot((o.dur || 0.2) + (o.delay || 0))) return false;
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
      src.connect(f); f.connect(g); g.connect(o.bus || sfxGain || master);
      if (o.wet) { const wg = ctx.createGain(); wg.gain.value = o.wet; g.connect(wg); wg.connect(wet); }
      src.start(t); src.stop(t + dur + 0.04);
      return true;
    } catch (e) { return false; }
  }
  const _v86snd = { floorUp: -9, bossFan: -9, gateMul: -9 }; /* v86: 같은 효과음 겹침 방지 타임스탬프 */
  const _v111snd = { eggHatch: -9, dinoRoar: -9, potionDrink: -9, charmBuff: -9 }; /* v111: 신규 SFX 겹침 방지 타임스탬프 */
  const _v135snd = { overdrive: -9 }; /* v135: 오버드라이브 겹침 방지 */
  function chime(freqs, vol, gap, dur){
    freqs.forEach((f, i) => {
      tone({ freq: f, type: 'triangle', cutoff: 2400, cutoffTo: 900, vol: vol || 0.07, delay: i * (gap || 0.07), dur: dur || 0.7, attack: 0.008, wet: 0.5 });
      tone({ freq: f * 2, type: 'sine', cutoff: 3200, vol: (vol || 0.07) * 0.3, delay: i * (gap || 0.07), dur: (dur || 0.7) * 0.6, attack: 0.006, wet: 0.4 });
    });
  }
  /* v135: 사운드 타격감 업그레이드 — 저음 펀치 + 중역 어택 + 고역 크리스프 스파클 + 콤보 펜타토닉 계단 */
  const V135_PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26]; /* C 메이저 펜타토닉 2옥타브 (반음 없는 중독성 음계) */
  function v135Pitch(combo, base){ const c = Math.max(0, Math.min(11, (combo | 0) || 0)); return (base || 523.25) * Math.pow(2, V135_PENTA[c] / 12); }
  /* 저음 펀치(사인 서브) + 중역 어택(밴드패스 노이즈·트라이앵글) — 얇은 비프 대신 3층 바디 */
  function v135Punch(opt){
    opt = opt || {}; const v = opt.vol == null ? 1 : opt.vol; const dl = opt.delay || 0;
    const f = opt.freq || 120;
    tone({ freq: f, to: (opt.to || 42), type: 'sine', cutoff: 320, dur: opt.dur || 0.13, vol: 0.3 * v, attack: 0.002, wet: 0.06, delay: dl });
    noise({ type: 'bandpass', f0: (opt.mid || 900) + Math.random() * 300, f1: 380, q: 1.2, dur: 0.05, vol: 0.18 * v, attack: 0.002, wet: 0.08, delay: dl + 0.004 });
    if (!opt.noAttack) tone({ freq: (opt.attack || 320), to: (opt.attackTo || 190), type: 'triangle', cutoff: 2600, dur: 0.06, vol: 0.12 * v, attack: 0.002, wet: 0.08, delay: dl + 0.003 });
  }
  /* v172(#71383): 원신 판타지 톤 — 크리스탈/하프/글로켄슈필 + 따뜻한 금속 공명 (과한 고역 띡띡 절제) */
  function v172Crystal(freq, opt){
    opt = opt || {}; const f = Math.max(60, +freq || 523.25); const v = opt.vol == null ? 0.07 : opt.vol; const dl = opt.delay || 0;
    const dur = opt.dur || 0.34, cut = Math.min(6400, 1500 + f * 2.0), wet = opt.wet == null ? 0.3 : opt.wet;
    tone({ freq: f, type: 'triangle', cutoff: cut, dur: dur, vol: v, attack: 0.006, wet: wet, delay: dl });
    if (opt.oct !== false) tone({ freq: f * 2, type: 'sine', cutoff: Math.min(7000, cut * 1.15), dur: dur * 0.64, vol: v * 0.34, attack: 0.004, wet: wet, delay: dl + 0.008 });
    if (!opt.light) tone({ freq: f * 3, type: 'sine', cutoff: Math.min(7400, cut * 1.2), dur: dur * 0.36, vol: v * 0.12, attack: 0.004, wet: wet, delay: dl + 0.014 });
    if (opt.sparkle) noise({ type: 'bandpass', f0: Math.min(3600, f * 2.4), f1: Math.min(4400, f * 2.8), q: 1.6, dur: Math.min(0.16, 0.05 + dur * 0.28), vol: v * 0.16, attack: 0.01, wet: wet * 0.8, delay: dl + 0.006 });
  }
  function v172Metal(p, vol, opt){
    p = p || 1; vol = vol == null ? 1 : vol; opt = opt || {}; const dl = opt.delay || 0;
    noise({ type: 'bandpass', f0: 1480 * p, f1: 720 * p, q: 2.2, dur: opt.dur || 0.07, vol: 0.085 * vol, attack: 0.0025, wet: 0.1, delay: dl });
    tone({ freq: 587.33 * p, type: 'sine', cutoff: 2500, dur: 0.13, vol: 0.034 * vol, attack: 0.003, wet: 0.16, delay: dl + 0.004 });
    tone({ freq: 880 * p, type: 'sine', cutoff: 2900, dur: 0.095, vol: 0.022 * vol, attack: 0.003, wet: 0.16, delay: dl + 0.006 });
  }
  /* 고역 크리스프 스파클 — v172: 하이패스 히스 → 부드러운 크리스탈 배음 + 밴드패스 윤슬 */
  function v135Sparkle(combo, vol, opt){
    opt = opt || {}; const vl = vol == null ? 1 : vol; const f = v135Pitch(combo, opt.base || 1046.5); const dl = opt.delay || 0;
    tone({ freq: f, type: 'sine', cutoff: 5200, dur: opt.dur || 0.22, vol: 0.07 * vl, attack: 0.004, wet: 0.32, delay: dl });
    tone({ freq: f * 2, type: 'sine', cutoff: 6000, dur: (opt.dur || 0.22) * 0.6, vol: 0.026 * vl, attack: 0.003, wet: 0.3, delay: dl + 0.008 });
    noise({ type: 'bandpass', f0: 2600, f1: 3400, q: 1.5, dur: 0.11, vol: 0.04 * vl, attack: 0.01, wet: 0.24, delay: dl });
  }

  function unlock(){
    ensure();
    ensureCombatBuses();
    safeResume(true); /* v146: 유저 제스처 — 비-제스처 pending 락을 밀어내고 반드시 재시도 */
    if (!unlocked) { unlocked = true; loadBuffers(); ensureBgm(); }
    if (!bgmStarted) bgmStarted = true;
    safePlay(bgmDay);
    if (ctx && ctx.state === 'running') { try { bgmTick(); } catch (e) {} }
    return ctx;
  }
  /* v7.9: 첫 터치 어디서든(타이틀·크리에이터 포함) AudioContext 를 확실히 깨운다 */
  try {
    const _wake = () => {
      _audioHidden = false;
      try {
        ensure(); safeResume(true);
        if (!unlocked) { unlocked = true; loadBuffers(); ensureBgm(); }
        /* v146(#65250): 첫 터치가 타이틀 소리 버튼·시작하기가 아니어도(오프닝 건너뛰기·타이틀 드래그 등)
           BGM 스케줄러를 깨운다 — 예전에는 bgmStarted 가 꺼진 채 남아 타이틀 음악이 영영 안 나왔다.
           (startTitle 이 호출되지 않는 재방문 세션 · 저사양 오프닝 스킵 · 첫 터치 경로 전부 커버) */
        if (!bgmStarted) bgmStarted = true;
        if (ctx && ctx.state === 'running') { try { bgmTick(); } catch (e) {} }
      } catch (e) {}
    };
    ['pointerdown','touchstart','touchend','mousedown','click','keydown'].forEach(ev => window.addEventListener(ev, _wake, { passive: true, capture: true }));
  } catch (e) {}
  /* v111: iOS Safari — 탭 숨김/이탈(pagehide) 시 스케줄 정지 + 컨텍스트 suspend, 복귀 시 안전 재개(resume) */
  function _audioPauseForHide(){
    _audioHidden = true;
    bgmEngine.nextT = 0; seqNext = 0;
    _sfxReset();
    safeSuspend();
  }
  function _audioResumeFromHide(){
    _audioHidden = false;
    bgmEngine.nextT = 0; seqNext = 0;
    if (!ctx || !unlocked) return; /* 첫 터치 전에는 컨텍스트를 만들지 않고 조용히 대기 */
    safeResume();
    try { bgmTick(); } catch (e) {}
  }
  try {
    document.addEventListener('visibilitychange', function(){ try { if (document.hidden) _audioPauseForHide(); else _audioResumeFromHide(); } catch (e) {} });
    window.addEventListener('pagehide', function(){ try { _audioPauseForHide(); } catch (e) {} });
    window.addEventListener('pageshow', function(){ try { _audioResumeFromHide(); } catch (e) {} });
  } catch (e) {}
  /* v162(#68864): 전체화면(전체창) 진입·해제 순간 오디오 무음 버그 완치 —
     모바일 브라우저는 전체화면 전환 때 visibilitychange 없이 컨텍스트만 잠시 suspended/interrupted 로 떨어지거나
     pagehide 만 오고 복귀 이벤트가 누락된다(그래서 100% 음소거를 안 했는데도 소리가 꺼졌다).
     fullscreenchange · webkitfullscreenchange · focus(창 복귀) 마다: unlocked && !muted 이고 ctx.state !== 'running' 이면
     즉시 resume() + BGM 스케줄러(bgmTick) 자동 복구. 상태 전이가 몇십 ms 늦게 도착하는 기기를 위해 짧은 지연 재시도도 건다. */
  function _audioRecoverFromFullscreen(){
    try {
      if (document.hidden) return false;
      _audioHidden = false;
      bgmEngine.nextT = 0; seqNext = 0;
      if (!ctx || !unlocked || muted) return false;
      if (ctx.state !== 'running') safeResume(true);
      if (!bgmStarted) bgmStarted = true;
      try { bgmTick(); } catch (e) {}
      return ctx.state === 'running';
    } catch (e) { return false; }
  }
  function _audioRecoverSchedule(){
    try { _audioRecoverFromFullscreen(); } catch (e) {}
    try { setTimeout(function(){ try { _audioRecoverFromFullscreen(); } catch (e) {} }, 140); } catch (e) {}
    try { setTimeout(function(){ try { _audioRecoverFromFullscreen(); } catch (e) {} }, 460); } catch (e) {}
  }
  try {
    document.addEventListener('fullscreenchange', _audioRecoverSchedule);
    document.addEventListener('webkitfullscreenchange', _audioRecoverSchedule);
    window.addEventListener('focus', _audioRecoverSchedule);
  } catch (e) {}


  // P1-13: original, short physical SFX, layered on the existing bus. No new AudioContext.
  const arcadeActionTimes = new Map();
  const arcadeProfiles = Object.freeze({
    batter: {f:280,to:160,d:.23,n:950,n2:1900,nv:.11,p:'casThrow',pv:.20},
    filling: {f:520,to:240,d:.10,n:1100,n2:380,nv:.09,p:'casPlace',pv:.22},
    griddle: {f:230,to:95,d:.12,n:3600,n2:800,nv:.17,p:'clink',pv:.34},
    baked: {f:680,to:1280,d:.16,n:2500,n2:5100,nv:.08,p:'gem',pv:.40},
    burnt: {f:170,to:65,d:.25,n:3200,n2:700,nv:.14,p:'',pv:0},
    blockSnap: {f:240,to:115,d:.075,n:1900,n2:520,nv:.08,p:'casPlace',pv:.27},
    blockClear: {f:330,to:920,d:.18,n:800,n2:3300,nv:.12,p:'gem',pv:.35},
    potionPour: {f:410,to:720,d:.20,n:1350,n2:3400,nv:.10,p:'',pv:0},
    cork: {f:760,to:250,d:.11,n:1700,n2:450,nv:.12,p:'casThrow',pv:.30},
    busHorn: {f:310,to:440,d:.15,n:700,n2:1100,nv:.05,p:'',pv:0},
    busHop: {f:550,to:1080,d:.075,n:1200,n2:500,nv:.03,p:'',pv:0},
    busBoard: {f:920,to:480,d:.10,n:1600,n2:700,nv:.05,p:'casPlace',pv:.20},
    helixPass: {f:540,to:980,d:.09,n:1100,n2:2800,nv:.07,p:'',pv:0},
    helixSlam: {f:150,to:48,d:.20,n:850,n2:150,nv:.18,p:'hit',pv:.35},
    tidyPick: {f:630,to:880,d:.075,n:1300,n2:2600,nv:.035,p:'casCard',pv:.20},
    tidySet: {f:420,to:1050,d:.16,n:1500,n2:4200,nv:.08,p:'gem',pv:.30},
    tilePick: {f:450,to:240,d:.08,n:2100,n2:550,nv:.055,p:'casPlace',pv:.22},
    tileMatch: {f:520,to:1320,d:.15,n:1600,n2:5100,nv:.075,p:'gem',pv:.33},
    lineClear: {f:240,to:960,d:.20,n:780,n2:3800,nv:.13,p:'gem',pv:.36},
    pieceLock: {f:180,to:86,d:.09,n:1200,n2:240,nv:.08,p:'casPlace',pv:.25}
  });
  function arcadeAction(id, combo, strength){
    const p = Object.prototype.hasOwnProperty.call(arcadeProfiles,id) && arcadeProfiles[id];
    if (!p || !ctx || muted || vol.sfx <= 0 || ctx.state !== 'running') return false;
    const t = ctx.currentTime, last = arcadeActionTimes.get(id);
    if (last != null && t-last < .055) return false;
    arcadeActionTimes.set(id,t);
    const c=Math.min(8,Math.max(0,Number(combo)||0)), lift=1+c*.035;
    const power=Math.min(1.2,Math.max(.45,Number(strength)||.85));
    tone({freq:p.f*lift,to:p.to*lift,type:'triangle',dur:p.d,vol:.105*power,attack:.004,wet:.08,cutoff:2200});
    noise({f0:p.n,f1:p.n2,dur:p.d,vol:p.nv*power,attack:.004,wet:.07,q:.9});
    if(p.p) playBuf(p.p,{vol:p.pv*power,rate:lift,wet:.08,dur:Math.max(.12,p.d)});
    if(c>=3 && /Clear|Match|Set|baked|Slam/.test(id)) tone({freq:p.to*1.45,to:p.to*2.1,dur:.13,vol:.055*power,attack:.004,delay:.045,wet:.15,cutoff:3600});
    return true;
  }

  const _api = {
    arcadeAction,
    arcadeActionIds: ()=>Object.keys(arcadeProfiles),
    unlock,
    toggle(){ muted = !muted; if (master) master.gain.value = muted ? 0 : 0.92; fadeBgm(); writePref(); return muted; },
    setMuted(v){ muted = !!v; if (master) master.gain.value = muted ? 0 : 0.92; fadeBgm(); writePref(); return muted; },
    isMuted(){ return muted; },
    setVolumes(v){ v = v || {}; if (v.bgm != null) vol.bgm = Math.max(0, Math.min(1, +v.bgm || 0)); if (v.sfx != null) vol.sfx = Math.max(0, Math.min(1, +v.sfx || 0)); if (v.voice != null) vol.voice = Math.max(0, Math.min(1, +v.voice || 0)); if (sfxGain) sfxGain.gain.value = vol.sfx; if (musicGain) musicGain.gain.value = vol.bgm; fadeBgm(); writePref(); return { bgm: vol.bgm, sfx: vol.sfx, voice: vol.voice }; },
    getVolumes(){ return { bgm: vol.bgm, sfx: vol.sfx, voice: vol.voice }; },
    setMood(m){ bgmMood = MOOD_ALIAS[m] ? MOOD_ALIAS[m] : 'plaza'; ensureBgm(); if (!bgmStarted && unlocked) bgmStarted = true; fadeBgm(); try { bgmTick(); } catch (e) {} },
    getMood(){ return bgmMood; },
    stopAllBgm(ms){ bgmStopAll(ms); bgmMood = 'silent'; return true; },
    minigameMood(id){ const k = MOOD_ALIAS['mg_' + id] ? 'mg_' + id : 'arcade'; bgmStopAll(120); bgmEngine.nextT = 0; bgmEngine.fastIn = true; bgmMood = k; ensureBgm(); if (unlocked) bgmStarted = true; try { bgmTick(); } catch (e) {} return k; },
    status(){ return { hasAC: !!(window.AudioContext || window.webkitAudioContext), unlocked, muted, bgmMood, state: ctx ? ctx.state : null, sfxVoices: _sfxActive(), sfxCap: SFX_MAX_VOICES, bgmLight: BGM_LIGHT, sfxAudioHidden: _audioHidden, voiceCount: _voiceCount, clashCount: _clashCount, annCount: _annCount, buffers: buffers ? Object.keys(buffers).reduce((n, k) => n + buffers[k].length, 0) : 0, pending: totalCount - loadedCount, volumes: { bgm: vol.bgm, sfx: vol.sfx, voice: vol.voice }, sfxGain: sfxGain ? +sfxGain.gain.value.toFixed(3) : null, musicGain: musicGain ? +musicGain.gain.value.toFixed(3) : null, masterGain: master ? +master.gain.value.toFixed(3) : null, bgmElDay: 0, bgmElNight: 0, bgm: { engine: 'procedural-v92', mood: bgmEngine.mood, name: bgmEngine.song ? bgmEngine.song.name : null, bars: bgmEngine.song ? bgmEngine.song.bars : 0, bpm: bgmEngine.song ? bgmEngine.song.bpm : 0, loopSec: bgmEngine.song ? +(bgmEngine.song.bars * 4 * 60 / bgmEngine.song.bpm).toFixed(1) : 0, bar: bgmEngine.bar, barsPlayed: bgmEngine.barsPlayed, scheduled: !!bgmEngine.bus, gain: bgmEngine.bus ? +(bgmEngine.bus.gain.gain.value * bgmEngine.bus.vol.gain.value).toFixed(3) : 0, env: bgmEngine.bus ? +bgmEngine.bus.gain.gain.value.toFixed(3) : 0, cutoff: bgmEngine.song ? bgmEngine.song.cutoff : 0, xfadeIn: bgmEngine.xfadeIn, xfadeOut: bgmEngine.xfadeOut, switches: bgmEngine.switches || 0, lastFade: bgmEngine.lastFade || null } }; },
    click(){ if (!playBuf('click', { vol: 0.55, wet: 0.1 })) tone({ freq: 420, to: 240, type: 'sine', cutoff: 1400, dur: 0.07, vol: 0.1, wet: 0.12 }); try { v172Crystal(783.99, { vol: 0.02, dur: 0.16, light: true }); } catch (e) {} }, /* v172: 은은한 크리스탈 글린트 */
    whoosh(i, weapon){
      const rate = 2.0 - (i || 0) * 0.16;
      if (!playBuf('swing', { vol: i >= 2 ? 0.9 : 0.72, rate, wet: 0.16 })) {
        noise({ type: 'bandpass', f0: 420 + (i || 0) * 120, f1: 1600 + (i || 0) * 200, q: 1.3, dur: 0.22, vol: 0.16, attack: 0.03, wet: 0.24 });
      }
      // v7.8 무기별 스윙 폴리
      const _wk = weapon || '';
      try {
        if (_wk === 'sword_1handed' || _wk === 'sword_2handed' || _wk === 'legend_sword' || _wk === 'rusty_blade') noise({ type: 'bandpass', f0: 1900, f1: 1050, q: 1.4, dur: 0.13, vol: 0.085, attack: 0.025, wet: 0.2 }); /* v172: 하이패스 → 따뜻한 밴드패스 베기 */
        else if (_wk === 'axe_1handed' || _wk === 'axe_2handed' || _wk === 'wood_stick') noise({ type: 'bandpass', f0: 260, f1: 700, q: 1.6, dur: 0.2, vol: 0.13, attack: 0.03, wet: 0.16 });
        else if (_wk === 'dagger') noise({ type: 'bandpass', f0: 2500, f1: 1600, q: 1.6, dur: 0.08, vol: 0.085, attack: 0.012, wet: 0.15 });
        else if (_wk === 'staff') tone({ freq: 1320, to: 1760, type: 'triangle', cutoff: 5200, dur: 0.12, vol: 0.05, wet: 0.3 });
        if (_wk === 'sword_1handed' || _wk === 'sword_2handed' || _wk === 'legend_sword' || _wk === 'rusty_blade' || _wk === 'dagger' || _wk === 'axe_1handed') playBuf('slash', { vol: 0.5, rate: 1.05 - (i || 0) * 0.06, wet: 0.18 });
      } catch (e) {}
      // v7.9: 공격 보이스("하앗!") — 연격마다 조금씩 높게
      try { voice('attack', { rate: 1.0 + (i || 0) * 0.05, vol: 0.86 }); } catch (e) {}
      try { tone({ freq: 740 + Math.random() * 200, to: 1100 + Math.random() * 260, type: 'sine', cutoff: 3600, dur: 0.07, vol: 0.03 + (i || 0) * 0.006, attack: 0.005, wet: 0.28 }); } catch (e) {} /* v172: 980→1620 고역 글린트 → 따뜻한 시인 바람 */
    },
    hit(crit, stage, material, combo, weapon){ impact(crit, stage, material, combo, weapon); },
    setCombatMode, getCombatMode(){ return combatMode; },
    status2(){ return { combatMode, combatGain: combatBus ? +combatBus.gain.value.toFixed(2) : 0, bossGain: bossBus ? +bossBus.gain.value.toFixed(2) : 0 }; },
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
    /* ---- v111: 전설 공룡 알 부화 팡파르 · 야생 공룡 포효 · 물약 회복 · 부적 보호막 공명 (보이스 캡 6 준수) ---- */
    eggHatch(){
      if (!ctx || muted || ctx.state !== 'running') return false;
      const now = ctx.currentTime; if (now - _v111snd.eggHatch < 0.5) return false; _v111snd.eggHatch = now;
      let ok = false;
      // 1) 팡파르 징글 (녹음 샘플 1보이스 — 실패 시 잭팟 징글로 폴백)
      if (playBuf('jingleWin2', { vol: 0.86, wet: 0.24 })) ok = true;
      else if (playBuf('jingleJackpot', { vol: 0.8, wet: 0.24 })) ok = true;
      // 2) 상승 팡파르 아르페지오 D5 → A6 (보이스 캡 안에서 3음)
      if (tone({ freq: 587.33, type: 'triangle', cutoff: 4800, dur: 0.44, vol: 0.08, attack: 0.006, wet: 0.38 })) ok = true;
      if (tone({ freq: 880, type: 'triangle', cutoff: 5000, dur: 0.44, vol: 0.08, attack: 0.006, delay: 0.085, wet: 0.4 })) ok = true;
      if (tone({ freq: 1174.66, type: 'triangle', cutoff: 5400, dur: 0.5, vol: 0.085, attack: 0.006, delay: 0.17, wet: 0.42 })) ok = true;
      // 3) 알 껍질 크랙 + 금빛 반짝임
      if (noise({ type: 'bandpass', f0: 1900, f1: 4200, q: 2.2, dur: 0.05, vol: 0.1, attack: 0.002, wet: 0.2 })) ok = true;
      if (noise({ type: 'highpass', f0: 4200, f1: 7600, q: 0.8, dur: 0.3, vol: 0.06, attack: 0.05, delay: 0.12, wet: 0.3 })) ok = true;
      return ok;
    },
    dinoRoar(){
      if (!ctx || muted || ctx.state !== 'running') return false;
      const now = ctx.currentTime; if (now - _v111snd.dinoRoar < 0.35) return false; _v111snd.dinoRoar = now;
      let ok = false;
      // 실제 포효 샘플을 낮은 피치(0.68~0.76×)로 — T-Rex 저음 포효 (1보이스)
      if (playBuf('roar', { vol: 0.95, rate: 0.68 + Math.random() * 0.08, wet: 0.28 })) ok = true;
      // 저음 서브 그로울 92→36Hz
      if (tone({ freq: 92, to: 36, type: 'sine', cutoff: 320, dur: 0.72, vol: 0.3, attack: 0.03, wet: 0.22 })) ok = true;
      // 거친 목소리 대역 노이즈
      if (noise({ type: 'bandpass', f0: 300, f1: 82, q: 0.9, dur: 0.66, vol: 0.2, attack: 0.05, wet: 0.26 })) ok = true;
      // 짧은 트라이앵글 배음 — iOS(BGM_LIGHT)에서는 생략해 보이스·부하 절약
      if (!BGM_LIGHT && tone({ freq: 138, to: 62, type: 'triangle', cutoff: 620, dur: 0.46, vol: 0.085, attack: 0.02, delay: 0.04, wet: 0.3 })) ok = true;
      return ok;
    },
    potionDrink(){
      if (!ctx || muted || ctx.state !== 'running') return false;
      const now = ctx.currentTime; if (now - _v111snd.potionDrink < 0.18) return false; _v111snd.potionDrink = now;
      let ok = false;
      // 맑은 거품 상승 “보글” 2연타
      if (tone({ freq: 380, to: 760, type: 'sine', cutoff: 3200, dur: 0.16, vol: 0.1, attack: 0.012, wet: 0.3 })) ok = true;
      if (tone({ freq: 460, to: 900, type: 'sine', cutoff: 3600, dur: 0.14, vol: 0.085, attack: 0.01, delay: 0.07, wet: 0.3 })) ok = true;
      // 회복 상승음 (G4→C5→G5)
      if (tone({ freq: 392, to: 523.25, type: 'triangle', cutoff: 4200, dur: 0.2, vol: 0.08, attack: 0.006, delay: 0.03, wet: 0.34 })) ok = true;
      if (tone({ freq: 523.25, to: 783.99, type: 'triangle', cutoff: 4600, dur: 0.26, vol: 0.085, attack: 0.006, delay: 0.15, wet: 0.36 })) ok = true;
      // 물방울 반짝임
      if (tone({ freq: 1318.51, to: 1567.98, type: 'sine', cutoff: 5600, dur: 0.3, vol: 0.055, attack: 0.004, delay: 0.26, wet: 0.42 })) ok = true;
      // 보글거리는 거품 쉬익 (iOS BGM_LIGHT 에서는 생략)
      if (!BGM_LIGHT && noise({ type: 'bandpass', f0: 1500, f1: 3600, q: 1.3, dur: 0.22, vol: 0.06, attack: 0.02, wet: 0.2 })) ok = true;
      return ok;
    },
    charmBuff(){
      if (!ctx || muted || ctx.state !== 'running') return false;
      const now = ctx.currentTime; if (now - _v111snd.charmBuff < 0.5) return false; _v111snd.charmBuff = now;
      let ok = false;
      // 부적 보호막 15초를 지탱하는 따뜻한 공명 스웰 (C4 + G4)
      if (tone({ freq: 261.63, type: 'sine', cutoff: 2000, dur: 1.8, vol: 0.085, attack: 0.18, wet: 0.5 })) ok = true;
      if (tone({ freq: 392, type: 'triangle', cutoff: 2400, dur: 1.7, vol: 0.055, attack: 0.2, wet: 0.5 })) ok = true;
      // 공명 벨 (E5 → B5) — 부적이 감싸는 3연 공명
      if (tone({ freq: 659.25, type: 'sine', cutoff: 5200, dur: 1.2, vol: 0.07, attack: 0.01, delay: 0.06, wet: 0.55 })) ok = true;
      if (tone({ freq: 987.77, type: 'sine', cutoff: 5600, dur: 1.1, vol: 0.055, attack: 0.01, delay: 0.22, wet: 0.55 })) ok = true;
      if (!BGM_LIGHT) {
        if (tone({ freq: 1318.51, type: 'sine', cutoff: 6200, dur: 1.0, vol: 0.04, attack: 0.008, delay: 0.38, wet: 0.6 })) ok = true;
        if (noise({ type: 'highpass', f0: 4800, f1: 7600, q: 0.8, dur: 0.5, vol: 0.045, attack: 0.12, delay: 0.08, wet: 0.4 })) ok = true;
      }
      return ok;
    },
    setAmbient(night, fire){ ambNight = !!night; ambFire = !!fire; },
    hurt(){
      voice('hurt', { vol: 0.92, gap: 0.15, rate: 1.25 });
      if (!playBuf('hurt', { vol: 0.85, wet: 0.1 })) { tone({ freq: 175, to: 72, type: 'triangle', cutoff: 620, cutoffTo: 180, dur: 0.22, vol: 0.22, wet: 0.2 }); noise({ type: 'lowpass', f0: 380, f1: 110, dur: 0.18, vol: 0.22, wet: 0.16 }); }
    },
    roll(){ if (!playBuf('roll', { vol: 0.7, rate: 1.15, wet: 0.1 })) noise({ type: 'bandpass', f0: 260, f1: 720, q: 0.9, dur: 0.26, vol: 0.13, wet: 0.2 }); },
    // v9.5 (#39737): 점프 = 가볍고 통통 튀는 스프링 boing + 짧은 귀여운 hop (사망/비명 보이스 금지!)
    jump(){
      tone({ freq: 330, to: 840, type: 'sine', cutoff: 2800, dur: 0.14, vol: 0.11, attack: 0.004, wet: 0.22 });
      tone({ freq: 660, to: 1320, type: 'triangle', cutoff: 4200, dur: 0.1, vol: 0.06, delay: 0.03, attack: 0.003, wet: 0.2 });
      chime([1174.66, 1567.98], 0.045, 0.035, 0.18);
      playBuf('jump', { vol: 0.3, rate: 1.65, wet: 0.12 });
    },
    cuteChirp(kind){ const base = kind === 'jump' ? 880 : kind === 'cheer' ? 1046 : 740; tone({ freq: base, to: base * 1.5, type: 'sine', cutoff: 5200, dur: 0.07, vol: 0.05, attack: 0.004, wet: 0.25 }); tone({ freq: base * 1.34, to: base * 1.9, type: 'triangle', cutoff: 5200, dur: 0.05, vol: 0.03, delay: 0.045, wet: 0.25 }); },
    land(){ if (!playBuf('land', { vol: 0.7, wet: 0.08 })) noise({ type: 'lowpass', f0: 240, f1: 80, dur: 0.12, vol: 0.2, wet: 0.12 }); },
    step(surface){
      if (surface === 'water') { noise({ type: 'bandpass', f0: 1500 + Math.random() * 600, f1: 2600, q: 1.3, dur: 0.14, vol: 0.11, attack: 0.008, wet: 0.18 }); tone({ freq: 480 + Math.random() * 120, to: 760, type: 'sine', cutoff: 2400, dur: 0.09, vol: 0.035, wet: 0.25 }); return; }
      if (surface === 'stone') { tone({ freq: 180 + Math.random() * 50, to: 90, type: 'triangle', cutoff: 900, dur: 0.07, vol: 0.09, wet: 0.12 }); noise({ type: 'bandpass', f0: 1100, q: 2, dur: 0.045, vol: 0.09, wet: 0.1 }); }
      playBuf('step', { vol: 0.3, rate: 0.92 + Math.random() * 0.2, wet: 0.05 });
    },
    telegraph(){ if (!playBuf('roar', { vol: 0.55, rate: 1.25, wet: 0.25 })) { chime([698.46, 880], 0.05, 0.08, 0.3); } },
    bite(){ if (!playBuf('roar', { vol: 0.7, rate: 1.05, wet: 0.2 })) noise({ type: 'bandpass', f0: 440, f1: 190, q: 1.0, dur: 0.14, vol: 0.2, wet: 0.18 }); },
    monsterHurt(){ if (!playBuf('mhurt', { vol: 0.85, wet: 0.16 })) tone({ freq: 220, to: 120, type: 'triangle', cutoff: 900, dur: 0.16, vol: 0.14, wet: 0.2 }); if (Math.random() < 0.5) playBuf('thudm', { vol: 0.3, rate: 0.8, wet: 0.12 }); },
    monsterDie(){ if (!playBuf('mdie', { vol: 0.95, wet: 0.2 })) tone({ freq: 260, to: 70, type: 'triangle', cutoff: 800, dur: 0.35, vol: 0.16, wet: 0.25 }); playBuf('thudm', { vol: 0.45, rate: 0.72, wet: 0.16 }); },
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
    fire(){ noise({ type: 'lowpass', f0: 900, f1: 300, dur: 0.35, vol: 0.18, wet: 0.25 }); tone({ freq: 140, to: 70, type: 'sine', cutoff: 600, dur: 0.3, vol: 0.14, wet: 0.2 }); },
    /* ---- v7.5: 시네마틱·연출용 추가 효과음 ---- */
    roar(){ if (!playBuf('roar', { vol: 1.0, rate: 0.82, wet: 0.24 })) { noise({ type: 'bandpass', f0: 320, f1: 90, q: 0.8, dur: 0.6, vol: 0.34, attack: 0.04, wet: 0.2 }); tone({ freq: 120, to: 48, type: 'triangle', cutoff: 520, dur: 0.55, vol: 0.24, wet: 0.22 }); } },
    /* ---- v7.9 신규 API ---- */
    voice, announce, clash, sizzle, panFlip,
    grito(kind){
      const k = kind === 1 ? 1.25 : kind === 2 ? 1.45 : kind === 3 ? 1.12 : 1.0;
      const ok = voice('cheer', { vol: 0.95, gap: 0, rate: 0.95 + (k - 1) * 0.5 });
      if (!ok) voice('attack', { vol: 0.9, gap: 0, rate: k, chance: 1 });
      tone({ freq: 520 * k, to: 300 * k, type: 'triangle', cutoff: 2600, dur: 0.16, vol: 0.12, attack: 0.006, wet: 0.2 });
    },
    parry(){ const ok = clash({ heavy: true, vol: 1.05 }); playBuf('bing', { vol: 0.55, rate: 1.1, wet: 0.3 }); tone({ freq: 1760, to: 2637, type: 'triangle', cutoff: 6000, dur: 0.2, vol: 0.12, wet: 0.32 }); return ok; },
    victory(){ const ok = announce('annWinner', { vol: 0.95 }); voice('cheer', { vol: 0.95, gap: 0 }); return ok; },
    koCall(){ const ok = announce('annGameOver', { vol: 0.95 }); voice('ko', { vol: 0.95, gap: 0 }); return ok; },
    annFight(){ return announce('annFight', { vol: 0.9 }); },
    annCombo(){ if (Math.random() < 0.5) return announce('annCombo', { vol: 0.85, rate: 1.05 }); return false; },
    annChoose(){ return announce('annChoose', { vol: 0.88 }); },
    audioProbe(){ return { voiceCount: _voiceCount, clashCount: _clashCount, annCount: _annCount, pools: Object.keys(POOLS).length, files: Object.keys(POOLS).reduce((n, k) => n + POOLS[k].length, 0), loaded: buffers ? Object.keys(buffers).reduce((n, k) => n + buffers[k].length, 0) : 0, comp: !!window.__v79Comp, sizzle: sizzleOn }; },
    spell(){ if (!playBuf('spell', { vol: 0.82, rate: 1.05, wet: 0.3 })) chime([659.25, 880, 1174.66], 0.07, 0.05, 0.5); },
    whistle(){ tone({ freq: 880, to: 1650, type: 'sine', cutoff: 3200, dur: 0.16, vol: 0.11, wet: 0.2 }); tone({ freq: 1320, to: 660, type: 'sine', cutoff: 2800, dur: 0.18, vol: 0.09, delay: 0.13, wet: 0.2 }); },
    thud(){ v135Punch({ freq: 110, to: 36, vol: 1.15, mid: 700, attack: 260, attackTo: 150, dur: 0.2 }); noise({ type: 'lowpass', f0: 520, f1: 70, q: 0.8, dur: 0.34, vol: 0.4, attack: 0.003, wet: 0.14 }); tone({ freq: 96, to: 34, type: 'sine', cutoff: 240, dur: 0.4, vol: 0.42, attack: 0.004, wet: 0.12 }); noise({ type: 'bandpass', f0: 1600, f1: 1100, q: 1.8, dur: 0.08, vol: 0.06, attack: 0.002, wet: 0.18 }); },
    /* ---- v7.5: 타이틀 BGM (첫 터치 즉시 재생 · 차단 여부 확인) ---- */
    startTitle(){ ensure(); ensureBgm(); if (!bgmStarted) bgmStarted = true; safeResume(); safePlay(bgmDay); if (ctx && ctx.state === 'running') { try { bgmTick(); } catch (e) {} } return !!(ctx && ctx.state === 'running'); },
    /* ---- v9.1 오락실 · 카지노 · 디지털 · UI 사운드 ---- */
    uiSelect(){ if (!playBuf('uiSelect', { vol: 0.55, wet: 0.08 })) tone({ freq: 660, to: 880, type: 'triangle', cutoff: 2200, dur: 0.07, vol: 0.075 }); try { v172Crystal(880, { vol: 0.024, dur: 0.18, light: true }); } catch (e) {} }, /* v172: 원신 판타지 UI 글라스-골드 톤 */
    uiConfirm(){ if (!playBuf('uiConfirm', { vol: 0.6, wet: 0.1 })) chime([659.25, 880], 0.07, 0.05, 0.4); try { v172Crystal(880, { vol: 0.03, dur: 0.3, sparkle: true }); } catch (e) {} }, /* v172: 확인 = 크리스탈 2음 화음 */
    uiOpen(){ playBuf('uiOpen', { vol: 0.5, wet: 0.1 }); },
    uiClose(){ playBuf('uiClose', { vol: 0.5, wet: 0.1 }); },
    open(){ playBuf('uiOpen', { vol: 0.5, wet: 0.1 }); },
    close(){ playBuf('uiClose', { vol: 0.5, wet: 0.1 }); },
    confirm(){ playBuf('uiConfirm', { vol: 0.6, wet: 0.1 }); },
    error(){ playBuf('uiError', { vol: 0.55, wet: 0.08 }); },
    uiError(){ playBuf('uiError', { vol: 0.55, wet: 0.08 }); },
    pdMark(){ if (!playBuf('uiSelect', { vol: 0.45, rate: 0.9, wet: 0.08 })) tone({ freq: 520, to: 420, type: 'triangle', cutoff: 2400, dur: 0.05, vol: 0.07 }); },
    pdPick(){ playBuf('casCard', { vol: 0.55, wet: 0.1 }); },
    pdPlace(){ playBuf('casPlace', { vol: 0.7, wet: 0.12 }); if (!playBuf('digPep', { vol: 0.3, wet: 0.1 })) chime([783.99, 1046.5], 0.07, 0.04, 0.3); },
    pdError(){ playBuf('uiError', { vol: 0.6, wet: 0.06 }); tone({ freq: 200, to: 130, type: 'triangle', cutoff: 900, dur: 0.16, vol: 0.16, wet: 0.05 }); },
    pdWin(){ playBuf('jingleWin2', { vol: 0.85, wet: 0.2 }); chime([659.25, 783.99, 1046.5, 1318.5, 1567.98], 0.08, 0.05, 0.9); noise({ type: 'highpass', f0: 3200, dur: 0.35, vol: 0.07, wet: 0.25 }); },
    hint(){ playBuf('uiQuestion', { vol: 0.55, wet: 0.1 }); chime([880, 1174.66], 0.06, 0.05, 0.35); },
    casinoSpin(){ playBuf('casShake', { vol: 0.7, wet: 0.12 }); tone({ freq: 330, to: 660, type: 'triangle', cutoff: 3000, dur: 0.25, vol: 0.08, wet: 0.15 }); },
    casinoWin(spins){ playBuf('jingleJackpot', { vol: 0.85, wet: 0.24 }); playBuf('casThrow', { vol: 0.6, wet: 0.12 }); chime([523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98], 0.095, 0.055, 1.1); if ((spins || 1) >= 3) { playBuf('jingleWin1', { vol: 0.8, wet: 0.25 }); noise({ type: 'highpass', f0: 3000, dur: 0.4, vol: 0.08, wet: 0.25 }); } },
    jingleWin(){ if (!playBuf('jingleWin1', { vol: 0.78, wet: 0.22 })) chime([523.25, 659.25, 783.99, 1046.5], 0.09, 0.06, 0.9); },
    levelup(){ playBuf('jingleLevel', { vol: 0.8, wet: 0.2 }); playBuf('digUp', { vol: 0.5, wet: 0.15 }); chime([659.25, 880, 1174.66, 1567.98], 0.085, 0.05, 0.8); },
    cardShow(){ playBuf('casCard', { vol: 0.55, rate: 1.15, wet: 0.15 }); },
    cardPick(){ playBuf('uiConfirm', { vol: 0.65, wet: 0.12 }); playBuf('digPower', { vol: 0.45, wet: 0.15 }); },
    rushShoot(){ playBuf('digLaser', { vol: 0.32, rate: 1.5 + Math.random() * 0.3, wet: 0.08 }); },
    gateGood(){ playBuf('digPhase', { vol: 0.6, wet: 0.15 }); playBuf('digPep', { vol: 0.5, wet: 0.12 }); chime([783.99, 1174.66], 0.07, 0.05, 0.45); },
    /* ---- v86(?v=86): 던전 다음 층 · 보스 팡파르 · ×2 게이트 합류 — 볼륨/피치 겹침 없이 깔끔하게 ---- */
    floorUp(){ if (!ctx || muted) return false; const now = ctx.currentTime; if (now - _v86snd.floorUp < 0.25) return false; _v86snd.floorUp = now;
      noise({ type: 'bandpass', f0: 520, f1: 1800, q: 1.1, dur: 0.34, vol: 0.09, attack: 0.05, wet: 0.2 });
      chime([392, 523.25, 659.25], 0.06, 0.085, 0.42);
      tone({ freq: 130.81, type: 'sine', cutoff: 500, dur: 0.3, vol: 0.09, attack: 0.02, wet: 0.12 });
      return true; },
    bossFanfare(){ if (!ctx || muted) return false; const now = ctx.currentTime; if (now - _v86snd.bossFan < 0.6) return false; _v86snd.bossFan = now;
      try { announce('annWinner', { vol: 0.8, rate: 0.98 }); } catch (e) {}
      try { voice('cheer', { vol: 0.72, gap: 0, rate: 1.02 }); } catch (e) {}
      chime([523.25, 659.25, 783.99, 1046.5], 0.075, 0.1, 0.55);
      noise({ type: 'highpass', f0: 4200, f1: 6800, q: 0.8, dur: 0.26, vol: 0.05, attack: 0.02, wet: 0.18, delay: 0.3 });
      return true; },
    gateMul(val){ if (!ctx || muted) return false; const now = ctx.currentTime; if (now - _v86snd.gateMul < 0.12) return false; _v86snd.gateMul = now; const k = Math.max(0, Math.min(7, Math.round(Math.log2(Math.max(1, Number(val) || 2)) * 2))); const base = v135Pitch(k + 2, 523.25); v135Punch({ freq: 150, to: 52, vol: 0.7, dur: 0.1, mid: 1000, attack: 340, attackTo: 220 }); chime([base, base * 1.25, base * 1.5], 0.06, 0.055, 0.32); noise({ type: 'highpass', f0: 5200, f1: 9600, q: 0.8, dur: 0.14, vol: 0.07, attack: 0.003, wet: 0.32, delay: 0.02 }); if (!playBuf('digPep', { vol: 0.34, rate: 1.12, wet: 0.12 })) tone({ freq: base * 0.75, to: base * 1.5, type: 'triangle', cutoff: 3200, dur: 0.14, vol: 0.06, wet: 0.15 }); return true; },
    gateJoin(i){ if (!ctx || muted) return false; const n = Math.min(5, Math.max(0, i | 0)); const f = 660 * Math.pow(2, n / 12);
      tone({ freq: f, to: f * 1.26, type: 'triangle', cutoff: 3400, dur: 0.07, vol: 0.055, attack: 0.004, wet: 0.14 });
      return true; },
    gateBad(){ playBuf('digZap', { vol: 0.55, wet: 0.1 }); tone({ freq: 330, to: 110, type: 'sawtooth', cutoff: 1400, dur: 0.2, vol: 0.12, wet: 0.1 }); },
    annStart(){ playBuf('digPower', { vol: 0.55, wet: 0.18 }); chime([523.25, 659.25, 783.99], 0.07, 0.05, 0.5); },
    gemChime(n){ const k = Math.max(0, Math.min(10, n || 0)); const base = v135Pitch(k, 880); chime([base, base * 1.5], 0.055, 0.035, 0.3); tone({ freq: base * 2, type: 'sine', cutoff: 7600, dur: 0.14, vol: 0.035, attack: 0.002, wet: 0.4, delay: 0.02 }); if (n >= 5) chime([v135Pitch(k + 1, 880), base * 1.5, base * 2], 0.05, 0.03, 0.34); if (n >= 9) chime([v135Pitch(k + 2, 880), base * 2, base * 2.5, base * 3], 0.045, 0.028, 0.4); if (n >= 8) playBuf('gem', { vol: 0.35, rate: 1.3 + Math.min(4, (n - 8) * 0.1), wet: 0.25 }); },
    m3Swap(){ if (!playBuf('casCard', { vol: 0.5, wet: 0.1 })) tone({ freq: 520, to: 720, type: 'triangle', cutoff: 2800, dur: 0.06, vol: 0.08 }); },
    m3Bad(){ if (!playBuf('uiError', { vol: 0.42, wet: 0.06 })) tone({ freq: 240, to: 150, type: 'triangle', cutoff: 900, dur: 0.14, vol: 0.12 }); },
    m3Pop(chain, idx){ if (!ctx || muted || ctx.state !== 'running') return false; const ch = Math.max(1, chain || 1), id = Math.max(0, idx || 0); const ci = Math.min(11, (ch - 1) * 2 + id); const base = v135Pitch(ci, 523.25); v135Punch({ freq: 190 + ch * 10, to: 86, vol: 0.55, dur: 0.07, mid: 1300, noAttack: true }); tone({ freq: base, to: base * 1.5, type: 'triangle', cutoff: 5200, dur: 0.2, vol: 0.085, attack: 0.003, wet: 0.28 }); tone({ freq: base * 1.5, to: base * 2, type: 'sine', cutoff: 6800, dur: 0.14, vol: 0.045, attack: 0.002, wet: 0.34, delay: 0.028 }); noise({ type: 'highpass', f0: 6200, f1: 9800, q: 0.8, dur: 0.06 + Math.min(0.08, ch * 0.012), vol: 0.05 + Math.min(0.05, ch * 0.008), attack: 0.002, wet: 0.3 }); if (ch >= 2) { const top = v135Pitch(Math.min(11, ci + 2), 523.25); tone({ freq: top, to: top * 1.335, type: 'sine', cutoff: 7400, dur: 0.2, vol: 0.05 + Math.min(0.04, ch * 0.008), attack: 0.002, delay: 0.05, wet: 0.4 }); } if (ch >= 3) playBuf('gem', { vol: 0.28, rate: 1.15 + Math.min(0.55, ch * 0.07), wet: 0.24 }); return true; },
    m3Special(kind){ v135Punch({ freq: 130, to: 44, vol: 1.05, dur: 0.16, mid: 900, attack: 360, attackTo: 180 }); if (!playBuf('digPower', { vol: 0.5, wet: 0.16 })) chime([783.99, 1046.5, 1318.5, 1567.98], 0.065, 0.045, 0.55); tone({ freq: 220, to: 1040, type: 'triangle', cutoff: 5200, dur: 0.2, vol: 0.1, wet: 0.3 }); noise({ type: 'highpass', f0: 4200, f1: 9600, q: 0.8, dur: 0.24, vol: 0.09, attack: 0.01, wet: 0.34, delay: 0.04 }); if (kind === 'rainbow') chime([1046.5, 1318.5, 1567.98, 2093], 0.055, 0.045, 0.5); },
    m3Combo(n){ if (!ctx || muted || ctx.state !== 'running') return false; const ch = Math.max(2, n || 2); const baseIdx = Math.min(7, (ch - 2) * 2); v135Punch({ freq: 150 + ch * 8, to: 60, vol: 0.55, dur: 0.1, mid: 1200, attack: 320, attackTo: 200 }); for (let k = 0; k < 3; k++) { const f = v135Pitch(baseIdx + k, 523.25); tone({ freq: f, to: f * 1.5, type: 'triangle', cutoff: 5600, dur: 0.22 + Math.min(0.1, ch * 0.012), vol: 0.085, attack: 0.004, delay: k * 0.038, wet: 0.36 }); } noise({ type: 'highpass', f0: 5600, f1: 10000, q: 0.8, dur: 0.12 + Math.min(0.12, ch * 0.02), vol: 0.05 + Math.min(0.06, ch * 0.012), attack: 0.003, wet: 0.35, delay: 0.02 }); return true; },
    gateShoot(){ playBuf('digLaser', { vol: 0.4, wet: 0.08 }); },
    /* v9.5 — 수박게임 · 두더지 팡! 전용 SFX */
    suikaDrop(){ if (!playBuf('casThrow', { vol: 0.38, rate: 1.3, wet: 0.1 })) tone({ freq: 640, to: 380, type: 'sine', cutoff: 2400, dur: 0.09, vol: 0.07, wet: 0.15 }); },
    suikaMerge(tier, combo){ const t = Math.max(0, (tier || 1) - 1); const cn = Math.max(0, (combo || 1) - 1); const idx = Math.min(11, t + cn); const base = v135Pitch(idx, 523.25); v135Punch({ freq: 190 + t * 6, to: 84, vol: 0.5 + Math.min(0.4, t * 0.04), dur: 0.08, mid: 1300, attack: 350, attackTo: 240 }); chime([base, base * 1.5], 0.06, 0.035, 0.3 + Math.min(0.3, t * 0.03)); if (cn >= 1) chime([v135Pitch(Math.min(11, idx + 2), 523.25), base * 3], 0.05, 0.03, 0.35); noise({ type: 'highpass', f0: 6000, f1: 9800, q: 0.8, dur: 0.1, vol: 0.05 + Math.min(0.05, cn * 0.01), attack: 0.002, wet: 0.3 }); if (t >= 6) { playBuf('gem', { vol: 0.55, rate: 1.05 + t * 0.03, wet: 0.3 }); noise({ type: 'highpass', f0: 3000, dur: 0.2, vol: 0.06, wet: 0.25 }); } },
    suikaBoom(){ playBuf('jingleJackpot', { vol: 0.8, wet: 0.25 }); chime([523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093], 0.085, 0.05, 1.0); noise({ type: 'highpass', f0: 2800, dur: 0.42, vol: 0.08, wet: 0.25 }); },
    suikaSteady(){ playBuf('uiSelect', { vol: 0.42, rate: 0.78, wet: 0.08 }); tone({ freq: 320, to: 420, type: 'sine', cutoff: 1800, dur: 0.08, vol: 0.06, wet: 0.1 }); },
    moleBonk(gold, combo){ const n = Math.max(0, Math.min(11, ((combo || 1) * 0.5) | 0)); const f = v135Pitch(n, gold ? 880 : 560); v135Punch({ freq: gold ? 180 : 160, to: 80, vol: 0.55, dur: 0.07, mid: 1500, attack: 380, attackTo: 250 }); tone({ freq: f, to: f * 1.6, type: 'triangle', cutoff: 3600, dur: 0.08, vol: 0.14, attack: 0.003, wet: 0.18 }); noise({ type: 'lowpass', f0: 1200, f1: 260, dur: 0.06, vol: 0.14, wet: 0.08 }); noise({ type: 'highpass', f0: 6200, f1: 10000, q: 0.8, dur: 0.1, vol: 0.05 + Math.min(0.05, n * 0.008), attack: 0.002, wet: 0.3 }); if (gold) chime([1318.5, 1760, 2349.3], 0.055, 0.035, 0.3); if ((combo || 1) >= 5) chime([v135Pitch(n + 2, 560), f * 2], 0.04, 0.03, 0.22); },
    moleBomb(){ noise({ type: 'lowpass', f0: 900, f1: 90, dur: 0.3, vol: 0.32, attack: 0.003, wet: 0.16 }); tone({ freq: 110, to: 42, type: 'sine', cutoff: 500, dur: 0.3, vol: 0.3, wet: 0.1 }); tone({ freq: 420, to: 120, type: 'sawtooth', cutoff: 1200, dur: 0.18, vol: 0.07, wet: 0.1 }); },
    moleFever(){ playBuf('jingleLevel', { vol: 0.8, wet: 0.22 }); chime([659.25, 880, 1174.66, 1567.98, 2093], 0.075, 0.045, 0.7); noise({ type: 'highpass', f0: 3600, dur: 0.3, vol: 0.06, wet: 0.22 }); },
    moleScare(){ tone({ freq: 520, to: 300, type: 'sine', cutoff: 1600, dur: 0.12, vol: 0.06, wet: 0.12 }); noise({ type: 'bandpass', f0: 900, f1: 400, q: 1.4, dur: 0.1, vol: 0.08, wet: 0.1 }); },
    /* v10.8(#45692): 빈 굴 헛스윙 — 통통 튀는 boing + 바람 휙 소리 */
    moleWhiff(){ tone({ freq: 220, to: 110, type: 'triangle', cutoff: 1200, dur: 0.11, vol: 0.09, wet: 0.12 }); tone({ freq: 140, to: 330, type: 'sine', cutoff: 1400, dur: 0.12, vol: 0.07, delay: 0.04, wet: 0.16 }); noise({ type: 'highpass', f0: 1800, f1: 900, dur: 0.09, vol: 0.05, wet: 0.12 }); },
    /* v116(감사 3 C1): 코드가 호출하지만 export 에 빠져 있던 별칭 9종 — 기존 SFX 로 안전 연결 */
    /* v129: 호출 지점이 있으나 export 에 없던 fail·clang 추가 */
    fail(){ if (!playBuf('uiError', { vol: 0.5, wet: 0.06 })) tone({ freq: 300, to: 180, type: 'triangle', cutoff: 1200, dur: 0.18, vol: 0.12, wet: 0.1 }); },
    clang(){ return clash({ heavy: true, vol: 0.85 }); },
    uiClick(){ if (!playBuf('click', { vol: 0.55, wet: 0.1 })) tone({ freq: 420, to: 240, type: 'sine', cutoff: 1500, dur: 0.07, vol: 0.1, wet: 0.12 }); },
    err(){ playBuf('uiError', { vol: 0.55, wet: 0.08 }); },
    select(){ if (!playBuf('uiSelect', { vol: 0.55, wet: 0.08 })) tone({ freq: 660, to: 880, type: 'triangle', cutoff: 3200, dur: 0.07, vol: 0.08 }); },
    uiDrop(){ playBuf('uiDrop', { vol: 0.5, wet: 0.1 }); },
    jingleLevel(){ playBuf('jingleLevel', { vol: 0.8, wet: 0.2 }); playBuf('digUp', { vol: 0.5, wet: 0.15 }); chime([659.25, 880, 1174.66, 1567.98], 0.085, 0.05, 0.8); },
    jingleJackpot(){ tone({ freq: 140, to: 40, type: 'sine', cutoff: 320, dur: 0.22, vol: 0.34, attack: 0.002, wet: 0.06 }); noise({ type: 'highpass', f0: 5200, f1: 10400, q: 0.8, dur: 0.34, vol: 0.09, attack: 0.004, wet: 0.34, delay: 0.06 }); playBuf('jingleJackpot', { vol: 0.85, wet: 0.24 }); chime([523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98], 0.095, 0.055, 1.1); },
    /* v135: 오버드라이브 — 서브 펀치 + 펜타토닉 상승 아르페지오 + 크리스프 스파클 + BGM 덕킹 */
    /* v135: 오버드라이브 — 서브 펀치 + 펜타토닉 상승 아르페지오 + 크리스프 스파클 + BGM 덕킹 */
    overdrive(){ if (!ctx || muted || ctx.state !== 'running') return false; const now = ctx.currentTime; if (now - _v135snd.overdrive < 0.25) return false; _v135snd.overdrive = now; duckBgm(0.18, 0.22); tone({ freq: 150, to: 44, type: 'sine', cutoff: 320, dur: 0.2, vol: 0.36, attack: 0.002, wet: 0.08 }); noise({ type: 'bandpass', f0: 1000 + Math.random() * 300, f1: 420, q: 1.2, dur: 0.07, vol: 0.2, attack: 0.002, wet: 0.12 }); for (let i = 0; i < 4; i++) { const f = 523.25 * Math.pow(2, V135_PENTA[i * 2] / 12); tone({ freq: f, to: f * 1.26, type: 'triangle', cutoff: 5600, dur: 0.16, vol: 0.095, attack: 0.004, delay: i * 0.055, wet: 0.36 }); } noise({ type: 'highpass', f0: 5200, f1: 9800, q: 0.8, dur: 0.22, vol: 0.07, attack: 0.01, wet: 0.34, delay: 0.16 }); return true; },
    boom(){ v135Punch({ freq: 96, to: 32, vol: 1.2, dur: 0.24, mid: 820, attack: 280, attackTo: 130 }); noise({ type: 'lowpass', f0: 1100, f1: 80, dur: 0.34, vol: 0.34, attack: 0.003, wet: 0.16 }); noise({ type: 'bandpass', f0: 1900, f1: 520, q: 0.9, dur: 0.14, vol: 0.18, attack: 0.002, wet: 0.12, delay: 0.01 }); noise({ type: 'highpass', f0: 4800, f1: 9000, q: 0.7, dur: 0.2, vol: 0.1, attack: 0.002, wet: 0.3, delay: 0.02 }); tone({ freq: 620, to: 140, type: 'triangle', cutoff: 3200, dur: 0.16, vol: 0.1, wet: 0.2, delay: 0.012 }); },
    bowShot(){ if (!playBuf('swing', { vol: 0.5, rate: 1.7, wet: 0.12 })) noise({ type: 'highpass', f0: 2400, f1: 5200, q: 1.1, dur: 0.1, vol: 0.1, attack: 0.01, wet: 0.16 }); },
    moleTap(){ const f = 560; tone({ freq: f, to: f * 1.6, type: 'triangle', cutoff: 3600, dur: 0.08, vol: 0.14, attack: 0.003, wet: 0.18 }); noise({ type: 'lowpass', f0: 1200, f1: 260, dur: 0.06, vol: 0.14, wet: 0.08 }); },
    isRunning(){ return !!(ctx && ctx.state === 'running' && unlocked); },
    bgmInfo(){ return { started: bgmStarted, running: !!(ctx && ctx.state === 'running'), unlocked, paused: false, engine: 'procedural-v95', mood: bgmEngine.mood, moodReq: bgmMood, name: bgmEngine.song ? bgmEngine.song.name : null, bars: bgmEngine.song ? bgmEngine.song.bars : 0, loopSec: bgmEngine.song ? +(bgmEngine.song.bars * 4 * 60 / bgmEngine.song.bpm).toFixed(1) : 0, bar: bgmEngine.bar, barsPlayed: bgmEngine.barsPlayed, gain: bgmEngine.bus ? +(bgmEngine.bus.gain.gain.value * bgmEngine.bus.vol.gain.value).toFixed(3) : 0, env: bgmEngine.bus ? +bgmEngine.bus.gain.gain.value.toFixed(3) : 0, cutoff: bgmEngine.song ? bgmEngine.song.cutoff : 0, xfadeIn: bgmEngine.xfadeIn, xfadeOut: bgmEngine.xfadeOut, switches: bgmEngine.switches || 0, lastFade: bgmEngine.lastFade || null }; },
    bgmSongs(){ const o = {}; Object.keys(BGM_SONGS).forEach(k => { const s2 = BGM_SONGS[k]; o[k] = { name: s2.name, bpm: s2.bpm, bars: s2.bars, loopSec: +(s2.bars * 4 * 60 / s2.bpm).toFixed(1), chords: s2.chords.length, melodyBars: s2.melody.length, cutoff: s2.cutoff || 0, layers: ['musicBox', 'ukulele', 'harp', 'pedal', 'heartbeat', 'glock', 'windBell', 'underwater', 'pulse', 'bass16', 'organ', 'drive', 'marimba', 'perc'].filter(f => f === 'perc' ? !!s2.perc : !!s2[f]) }; }); return o; },
    /* v111: 테스트·디버그용 — 무드 별칭 표 */
    moodAliases(){ return Object.assign({}, MOOD_ALIAS); },
    /* v135: 펜타토닉 콤보 피치·리미터 검증용 */
    v135: { penta: V135_PENTA.slice(), pitch: v135Pitch, sfxCap: SFX_MAX_VOICES, limiterOn: function(){ return !!window.__v135Limiter; }, compSettings: function(){ return window.__v79Comp ? { threshold: window.__v79Comp.threshold.value, ratio: window.__v79Comp.ratio.value } : null; }, limiterSettings: function(){ return window.__v135Limiter ? { threshold: window.__v135Limiter.threshold.value, ratio: window.__v135Limiter.ratio.value } : null; } },
  };
  /* v129: 누락 별칭을 호출해도 예외 0 — 미정의 메서드는 무해한 no-op(false) 으로 응답 */
  function _missingAlias(){ return false; }
  if (typeof Proxy === 'function') {
    try {
      return new Proxy(_api, {
        get(t, prop){
          if (prop in t) return t[prop];
          if (typeof prop === 'symbol' || prop === 'then' || prop === 'catch' || prop === 'finally' || prop === 'toJSON' || prop === 'valueOf') return undefined;
          return _missingAlias;
        }
      });
    } catch (e) {}
  }
  return _api;
})();
