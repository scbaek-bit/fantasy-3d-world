/* ⚔️ 판타지 3D 월드 — Quaternius Medieval Village + Stylized Nature + Fantasy Props + UAL1/2 + Fantasy Outfits + Cute Monsters */
(function(){
'use strict';
const TAU = Math.PI * 2;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

/* 시드 고정 난수(월드 배치 재현) */
let _seed = 20261224;
function srand(){ _seed = (_seed * 1664525 + 1013904223) % 4294967296; return _seed / 4294967296; }
function srange(a,b){ return a + srand()*(b-a); }
function spick(arr){ return arr[(srand()*arr.length)|0]; }

/* ---------------------------------------------------------------- 렌더러/씬 */
function showFatal(msg){
  try {
    const loading = $('#loading'); if (loading) loading.classList.remove('done');
    const fill = $('#loadFill'); if (fill) fill.style.width = '100%';
    const sub = $('#loadSub'); if (sub) sub.textContent = msg;
    const card = document.querySelector('.load-card'); if (card) card.classList.add('error');
  } catch (e) {}
}
const canvas = $('#scene');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e1) {
  // 일부 안드로이드 WebView 는 antialias:true 에서 컨텍스트 생성에 실패한다 → 끄고 재시도
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'default' }); }
  catch (e2) {
    showFatal('이 기기에서는 3D 그래픽(WebGL)을 열 수 없어요. 브라우저를 최신 버전으로 업데이트하거나 다른 기기에서 다시 열어 주세요.');
    return;
  }
}
if (!renderer) { showFatal('3D 그래픽을 시작하지 못했어요. 잠시 후 다시 열어 주세요.'); return; }
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  showFatal('3D 그래픽이 일시적으로 끊겼어요. 화면을 다시 열어 주세요.');
}, false);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe2ff, 110, 320);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 420);
const SUN_DIR = new THREE.Vector3(-0.52, 0.74, 0.42).normalize();

/* ---------------------------------------------------------------- 사운드 (따뜻한 어쿠스틱 WebAudio + 리버브 + 잔잔한 하프 BGM) */
const Sfx = (function(){
  let ctx = null, master = null, dryBus = null, wetBus = null, noiseBuf = null, muted = false, bgmTimer = null, bgmStep = 0;
  function makeReverb(c){
    const len = Math.floor(c.sampleRate * 1.15);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.6);
        d[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    const conv = c.createConvolver(); conv.buffer = buf;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    const g = c.createGain(); g.gain.value = 0.28;
    conv.connect(lp); lp.connect(g); g.connect(master);
    return conv;
  }
  function ensure(){
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.62; master.connect(ctx.destination);
      dryBus = ctx.createGain(); dryBus.gain.value = 0.9; dryBus.connect(master);
      wetBus = makeReverb(ctx);
      const len = Math.floor(ctx.sampleRate * 1.0);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }
  function route(node, wet){
    node.connect(dryBus);
    if (wet && wetBus) {
      const wg = ctx.createGain(); wg.gain.value = wet;
      node.connect(wg); wg.connect(wetBus);
    }
  }
  function tone(o){
    if (!ctx || muted) return;
    try {
      const t = ctx.currentTime + (o.delay || 0), dur = o.dur || 0.22;
      const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, o.freq), t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
      flt.type = 'lowpass'; flt.frequency.setValueAtTime(o.cutoff || 2600, t);
      if (o.cutoffTo) flt.frequency.exponentialRampToValueAtTime(Math.max(80, o.cutoffTo), t + dur);
      const v = Math.max(0.0002, o.vol == null ? 0.16 : o.vol);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.012));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(flt); flt.connect(g); route(g, o.wet == null ? 0.22 : o.wet);
      osc.start(t); osc.stop(t + dur + 0.04);
    } catch (e) {}
  }
  function harp(freq, vol, delay, dur){
    tone({ freq, type: 'triangle', cutoff: 1900, cutoffTo: 700, vol: vol || 0.08, delay: delay || 0, dur: dur || 0.72, attack: 0.014, wet: 0.55 });
    tone({ freq: freq * 2, type: 'sine', cutoff: 2600, vol: (vol || 0.08) * 0.28, delay: delay || 0, dur: (dur || 0.72) * 0.65, attack: 0.01, wet: 0.48 });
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
      const v = Math.max(0.0002, o.vol == null ? 0.18 : o.vol);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.015));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); route(g, o.wet == null ? 0.18 : o.wet);
      src.start(t); src.stop(t + dur + 0.04);
    } catch (e) {}
  }
  /* F 장조 지브리/젤다풍 잔잔한 마을 하프·패드 루프 */
  const CHORDS = [
    [174.61, 220.00, 261.63, 329.63], // Fmaj7
    [146.83, 220.00, 261.63, 349.23], // Dm7
    [116.54, 174.61, 220.00, 293.66], // Bbmaj7
    [130.81, 196.00, 261.63, 329.63], // Cmaj
  ];
  const MEL = [523.25, 0, 659.25, 587.33, 523.25, 0, 440.00, 0, 392.00, 0, 440.00, 523.25, 587.33, 0, 523.25, 0];
  function startBgm(){
    if (bgmTimer || !ctx) return;
    bgmTimer = setInterval(() => {
      if (!ctx || muted || ctx.state !== 'running') return;
      const chord = CHORDS[Math.floor(bgmStep / 4) % CHORDS.length];
      const sub = bgmStep % 4;
      if (sub === 0) {
        tone({ freq: chord[0], type: 'sine', cutoff: 520, vol: 0.036, dur: 2.35, attack: 0.35, wet: 0.6 });
        tone({ freq: chord[2], type: 'sine', cutoff: 680, vol: 0.022, dur: 2.25, attack: 0.45, wet: 0.6 });
      }
      harp(chord[sub] * 2, 0.032, 0, 1.15);
      const m = MEL[bgmStep % MEL.length];
      if (m) harp(m, 0.04, 0.14, 1.05);
      bgmStep++;
    }, 560);
  }
  function unlock(){
    const c = ensure();
    if (c && c.state === 'suspended') { try { c.resume().catch(()=>{}); } catch (e) {} }
    startBgm();
  }
  return {
    unlock,
    toggle(){ muted = !muted; if (master) master.gain.value = muted ? 0 : 0.62; return muted; },
    isMuted(){ return muted; },
    click(){
      tone({ freq: 420, to: 210, type: 'sine', cutoff: 1400, dur: 0.055, vol: 0.1, attack: 0.004, wet: 0.12 });
      noise({ type: 'bandpass', f0: 1800, f1: 900, q: 2.2, dur: 0.03, vol: 0.05, wet: 0.08 });
    },
    whoosh(i){
      noise({ type: 'bandpass', f0: 360 + i * 110, f1: 1450 + i * 220, q: 1.4, dur: 0.21, vol: 0.16, attack: 0.025, wet: 0.28 });
      tone({ freq: 240 + i * 35, to: 110, type: 'sine', cutoff: 900, dur: 0.14, vol: 0.06, wet: 0.2 });
    },
    hit(crit){
      noise({ type: 'lowpass', f0: 460, f1: 110, q: 0.8, dur: 0.14, vol: 0.28, attack: 0.006, wet: 0.22 });
      tone({ freq: 148, to: 48, type: 'sine', cutoff: 420, dur: 0.17, vol: 0.3, attack: 0.005, wet: 0.18 });
      tone({ freq: 880, to: 660, type: 'triangle', cutoff: 2000, dur: 0.11, vol: 0.055, wet: 0.35 });
      if (crit) { harp(1046.5, 0.085, 0.01, 0.55); harp(1567.98, 0.06, 0.055, 0.5); }
    },
    hurt(){
      tone({ freq: 175, to: 72, type: 'triangle', cutoff: 620, cutoffTo: 180, dur: 0.22, vol: 0.22, attack: 0.008, wet: 0.25 });
      noise({ type: 'lowpass', f0: 380, f1: 110, dur: 0.18, vol: 0.22, wet: 0.2 });
    },
    roll(){
      noise({ type: 'bandpass', f0: 260, f1: 720, q: 0.9, dur: 0.26, vol: 0.13, attack: 0.035, wet: 0.25 });
    },
    jump(){
      tone({ freq: 290, to: 520, type: 'sine', cutoff: 1400, dur: 0.16, vol: 0.11, attack: 0.015, wet: 0.32 });
      noise({ type: 'bandpass', f0: 600, f1: 1400, q: 1.5, dur: 0.11, vol: 0.045, wet: 0.2 });
    },
    land(){
      noise({ type: 'lowpass', f0: 240, f1: 80, dur: 0.12, vol: 0.2, attack: 0.006, wet: 0.18 });
      tone({ freq: 92, to: 44, type: 'sine', cutoff: 260, dur: 0.12, vol: 0.16, wet: 0.16 });
    },
    telegraph(){
      harp(698.46, 0.065, 0, 0.28);
      harp(880.00, 0.055, 0.08, 0.26);
    },
    bite(){
      noise({ type: 'bandpass', f0: 440, f1: 190, q: 1.0, dur: 0.14, vol: 0.22, wet: 0.2 });
      tone({ freq: 185, to: 78, type: 'triangle', cutoff: 540, dur: 0.14, vol: 0.14, wet: 0.2 });
    },
    defeat(){
      harp(523.25, 0.08, 0, 0.65);
      harp(392.00, 0.075, 0.11, 0.72);
      harp(329.63, 0.07, 0.24, 0.85);
    },
    respawn(){
      [349.23, 440.00, 523.25, 659.25, 698.46].forEach((f, i) => harp(f, 0.075, i * 0.085, 0.85));
    },
    combo(n){
      const scale = [349.23, 392.00, 440.00, 523.25, 587.33, 698.46, 783.99, 880.00];
      harp(scale[Math.min(scale.length - 1, Math.max(0, n - 1))], 0.075, 0, 0.48);
    }
  };
})();

/* ---------------------------------------------------------------- 절차적 텍스처 */
function makeTex(w, h, draw, repeat){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 4;
  return t;
}
const TEX = {};
TEX.grass = makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#5f9c3c'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1700; i++) {
    const r = Math.random();
    x.fillStyle = r < 0.32 ? 'rgba(74,138,52,.55)' : r < 0.6 ? 'rgba(118,176,70,.5)' : r < 0.85 ? 'rgba(56,112,44,.4)' : 'rgba(158,200,96,.34)';
    x.beginPath();
    x.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1 + Math.random() * 2, Math.random() * 3, 0, TAU);
    x.fill();
  }
}, [20, 20]);
TEX.cobble = makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#8a7048'; x.fillRect(0, 0, w, h);
  const cols = 5, rows = 5, cw = w / cols, ch = h / rows;
  const pal = ['#e2cfa4', '#d6bf90', '#cab17e', '#dcbf91', '#c5a873', '#ead9b3'];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ox = (r % 2 ? cw * 0.5 : 0), jx = (Math.random() - 0.5) * 4, jy = (Math.random() - 0.5) * 4;
    x.fillStyle = pal[(Math.random() * pal.length) | 0];
    const px = c * cw + ox + jx, py = r * ch + jy;
    const rw = cw - 5, rh = ch - 5;
    const rr = 9;
    for (const wrap of [0, -w]) {
      x.beginPath();
      x.moveTo(px + wrap + rr, py); x.arcTo(px + wrap + rw, py, px + wrap + rw, py + rh, rr);
      x.arcTo(px + wrap + rw, py + rh, px + wrap, py + rh, rr); x.arcTo(px + wrap, py + rh, px + wrap, py, rr);
      x.arcTo(px + wrap, py, px + wrap + rw, py, rr); x.closePath(); x.fill();
    }
  }
  for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(90,70,45,.12)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
}, [3, 3]);
TEX.dirt = makeTex(128, 128, (x, w, h) => {
  x.fillStyle = '#d3b27e'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 360; i++) {
    x.fillStyle = Math.random() < 0.5 ? 'rgba(176,140,92,.4)' : 'rgba(232,206,160,.4)';
    x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2, 0, 0, TAU); x.fill();
  }
}, [4, 4]);
TEX.glow = makeTex(128, 128, (x, w, h) => {
  const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
TEX.spark = makeTex(64, 64, (x, w, h) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,240,190,.85)'); g.addColorStop(1, 'rgba(255,200,90,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,255,255,.9)';
  for (let k = 0; k < 2; k++) {
    x.save(); x.translate(32, 32); x.rotate(k * Math.PI / 2);
    x.beginPath(); x.ellipse(0, 0, 30, 3.2, 0, 0, TAU); x.fill(); x.restore();
  }
});
TEX.dust = makeTex(64, 64, (x, w, h) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,248,232,.95)'); g.addColorStop(0.5, 'rgba(240,226,198,.5)'); g.addColorStop(1, 'rgba(230,214,180,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
TEX.blob = makeTex(128, 128, (x, w, h) => {
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(18,28,10,.78)'); g.addColorStop(0.55, 'rgba(18,28,10,.42)'); g.addColorStop(1, 'rgba(18,28,10,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
const BLOB_GEO = new THREE.PlaneGeometry(1, 1);
function makeBlob(scale){
  const m = new THREE.Mesh(BLOB_GEO, new THREE.MeshBasicMaterial({ map: TEX.blob, transparent: true, opacity: 0.5, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.setScalar(scale); m.renderOrder = 2;
  return m;
}
TEX.cloud = makeTex(256, 128, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  for (let i = 0; i < 22; i++) {
    const px = 40 + Math.random() * (w - 80), py = 58 + (Math.random() - 0.5) * 42, r = 18 + Math.random() * 30;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.24)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
  }
});

/* ---------------------------------------------------------------- 하늘·태양·구름·조명 */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {
    cTop: { value: new THREE.Color('#1c6fd6').convertSRGBToLinear() },
    cMid: { value: new THREE.Color('#6fbdff').convertSRGBToLinear() },
    cBot: { value: new THREE.Color('#ffe2b0').convertSRGBToLinear() }
  },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'varying vec3 vP; uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cBot; void main(){ float h = normalize(vP).y; vec3 c = mix(cBot, cMid, smoothstep(-0.03, 0.22, h)); c = mix(c, cTop, smoothstep(0.16, 0.78, h)); gl_FragColor = vec4(c, 1.0); }'
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(210, 32, 18), skyMat);
sky.renderOrder = -10;
scene.add(sky);

const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xfff2c4, transparent: true, opacity: 0.95, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
sunSprite.position.copy(SUN_DIR).multiplyScalar(160);
sunSprite.scale.setScalar(70);
scene.add(sunSprite);

const cloudSprites = [];
for (let i = 0; i < 6; i++) {
  const m = new THREE.SpriteMaterial({ map: TEX.cloud, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const s = new THREE.Sprite(m);
  const a = srange(0, TAU), r = srange(55, 120);
  s.position.set(Math.cos(a) * r, srange(26, 46), Math.sin(a) * r);
  s.scale.set(srange(34, 60), srange(15, 26), 1);
  s.userData.spd = srange(0.4, 1.1);
  scene.add(s); cloudSprites.push(s);
}

/* 햇살(Zelda풍): 따뜻한 황금빛 태양 키라이트 + 차가운 하늘색 그림자 바운스, 평평한 회백색 세척광 최소화 */
const hemi = new THREE.HemisphereLight(0x9fd0ff, 0x4c6b32, 0.5);
scene.add(hemi);
const ambient = new THREE.AmbientLight(0xbdd6ff, 0.12);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffe0a0, 2.15);
sun.position.copy(SUN_DIR).multiplyScalar(46);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -28; sun.shadow.camera.right = 28;
sun.shadow.camera.top = 28; sun.shadow.camera.bottom = -28;
sun.shadow.camera.near = 5; sun.shadow.camera.far = 112;
sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.022;
scene.add(sun); scene.add(sun.target);
const skyFill = new THREE.DirectionalLight(0x86b7ff, 0.38);
skyFill.position.set(-SUN_DIR.x * 32, 16, -SUN_DIR.z * 32);
scene.add(skyFill);

/* ---------------------------------------------------------------- 에셋 목록 */
const ASSET_BASE = 'assets/models/';
const CATS = {
  village: ['wall_plaster_straight','wall_plaster_window_wide_round','wall_plaster_door_round','wall_plaster_window_thin_round','wall_uneven_brick_straight','wall_uneven_brick_window_wide_round','wall_uneven_brick_door_round','wall_arch','corner_exterior_wood','corner_exterior_brick','corner_exterior_wide_wood','roof_round_tiles_4x4','roof_round_tiles_6x6','roof_round_tiles_4x8','roof_front_brick4','roof_front_brick6','roof_tower_round_tiles','prop_chimney','door_1_round','door_4_round','window_wide_round1','window_thin_round1','prop_crate','prop_wagon','prop_wooden_fence_single','prop_wooden_fence_extension1','prop_metal_fence_simple','prop_vine1','prop_vine2','prop_vine4','stairs_exterior_straight','stairs_exterior_platform','floor_uneven_brick','roof_dormer_round_tile','wall_bottom_cover'],
  nature: ['common_tree_1','common_tree_3','common_tree_5','pine_1','pine_5','bush_common','bush_common_flowers','flower_3_single','flower_4_group','clover_1','fern_1','plant_1_big','grass_common_short','grass_common_tall','grass_wispy_tall','rock_medium_1','rock_medium_2','rock_path_round_small_1','pebble_round_1','pebble_square_1','mushroom_common','mushroom_laetiporus'],
  props: ['stall_empty','stall_cart_empty','crate_wooden','barrel','lantern_wall','torch_metal','candle_stick','cauldron','banner_1','banner_2','bench','table_large','stool','anvil','dummy','farm_crate_apple','bucket_wooden_1','coin_pile'],
  monsters: ['demon','green_demon','cyclops','ghost'],
  characters: ['male_ranger','female_ranger','male_peasant','female_peasant','hero_extras'],
  anim: ['ual1_core','ual2_core'],
  weapons: ['sword']
};
const LIB = { village: {}, nature: {}, props: {}, monsters: {}, characters: {}, anim: {}, weapons: {} };

/* ---------------------------------------------------------------- 월드 컨테이너 & 충돌체 */
const world = new THREE.Group(); scene.add(world);
const OBB = [];    // 건물 충돌 박스
const CIRCLES = []; // 소품 원형 충돌
const SWAY = [];   // 바람 흔들림
const flickerLights = [];
const WORLD_R = 33;

function collideXZ(p, radius){
  for (let i = 0; i < OBB.length; i++) {
    const o = OBB[i];
    const dx = p.x - o.x, dz = p.z - o.z;
    let lx = dx * o.cos - dz * o.sin, lz = dx * o.sin + dz * o.cos;
    const ex = o.hw + radius, ez = o.hd + radius;
    if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
      const px = ex - Math.abs(lx), pz = ez - Math.abs(lz);
      if (px < pz) lx = (lx < 0 ? -1 : 1) * ex; else lz = (lz < 0 ? -1 : 1) * ez;
      p.x = o.x + lx * o.cos + lz * o.sin;
      p.z = o.z - lx * o.sin + lz * o.cos;
    }
  }
  for (let i = 0; i < CIRCLES.length; i++) {
    const c = CIRCLES[i];
    const dx = p.x - c.x, dz = p.z - c.z, min = c.r + radius;
    const d2 = dx * dx + dz * dz;
    if (d2 < min * min && d2 > 1e-6) {
      const d = Math.sqrt(d2), s = min / d;
      p.x = c.x + dx * s; p.z = c.z + dz * s;
    }
  }
  const dl = Math.hypot(p.x, p.z);
  if (dl > WORLD_R) { p.x *= WORLD_R / dl; p.z *= WORLD_R / dl; }
}

/* ---------------------------------------------------------------- 모델 인스턴스/배치 도우미 */
function cloneModel(gltf){ return THREE.SkeletonUtils.clone(gltf.scene); }

function placeStatic(cat, name, x, z, opts){
  opts = opts || {};
  const gltf = LIB[cat][name];
  if (!gltf) return null;
  const g = new THREE.Group();
  const m = cloneModel(gltf);
  if (opts.scale) m.scale.setScalar(opts.scale);
  if (opts.ry) m.rotation.y = opts.ry;
  g.add(m);
  g.position.set(x, opts.y || 0, z);
  if (opts.rotY) g.rotation.y = opts.rotY;
  world.add(g);
  if (!opts.noGround) {
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g);
    g.position.y += (opts.y || 0) - box.min.y;
  }
  if (opts.collide) CIRCLES.push({ x, z, r: opts.collide });
  if (opts.sway) SWAY.push({ obj: g, amp: opts.sway, speed: 0.9 + srand() * 0.7, phase: srand() * TAU });
  return g;
}

/* ---------------------------------------------------------------- 지면·광장·길 */
function buildGround(){
  const grassMat = new THREE.MeshStandardMaterial({ map: TEX.grass, roughness: 0.96, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(74, 56), grassMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  world.add(ground);

  const plaza = new THREE.Mesh(new THREE.CircleGeometry(9.3, 48), new THREE.MeshStandardMaterial({ map: TEX.cobble, color: 0xfff0d2, roughness: 0.92, metalness: 0 }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.035; plaza.receiveShadow = true;
  world.add(plaza);

  const curb = new THREE.Mesh(new THREE.RingGeometry(9.3, 10.05, 56), new THREE.MeshStandardMaterial({ color: 0xa38d68, roughness: 0.95 }));
  curb.rotation.x = -Math.PI / 2; curb.position.y = 0.03; curb.receiveShadow = true;
  world.add(curb);

  const dirtMat = new THREE.MeshStandardMaterial({ map: TEX.dirt, color: 0xe9d2aa, roughness: 0.97, metalness: 0 });
  const paths = [
    [0, 14.9, 3.6, 11.5, 0],
    [0, -11.3, 3.2, 4.2, 0],
    [9.6, 1.4, 7.4, 3.2, 0.22],
    [-8.4, 4.6, 5.6, 2.8, -0.35],
    [-5.4, -8.4, 3.0, 7.2, 0.72],
    [6.0, -9.0, 3.0, 8.0, -0.62]
  ];
  paths.forEach(p => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p[2], p[3]), dirtMat);
    m.rotation.x = -Math.PI / 2; m.rotation.z = p[4]; m.position.set(p[0], 0.028, p[1]); m.receiveShadow = true;
    world.add(m);
  });
}

/* ---------------------------------------------------------------- 중세 마을 모듈 조립 */
function addWallRow(house, list, w, d, style){
  // list: [{x, z, rot, type, door?, win?}]
  list.forEach(it => {
    const wallName = it.type;
    const wm = cloneModel(LIB.village[wallName]);
    wm.position.set(it.x, 0, it.z);
    wm.rotation.y = it.rot;
    if (it.flip) wm.scale.x = -1;
    house.add(wm);
    // 문/창 장식
    const ox = Math.sin(it.rot), oz = Math.cos(it.rot); // 로컬 +z의 월드 방향
    if (it.door) {
      const dm = cloneModel(LIB.village[it.door]);
      dm.position.set(it.x + ox * 0.05 + (it.localDoorX || 0.5) * Math.cos(it.rot) * (it.flip ? -1 : 1),
                       0, it.z + oz * 0.05 - (it.localDoorX || 0.5) * Math.sin(it.rot) * (it.flip ? -1 : 1));
      dm.rotation.y = it.rot;
      house.add(dm);
    }
    if (it.win) {
      const nm = it.win === 'wide' ? 'window_wide_round1' : 'window_thin_round1';
      const wm2 = cloneModel(LIB.village[nm]);
      wm2.position.set(it.x + ox * 0.06, 0, it.z + oz * 0.06);
      wm2.rotation.y = it.rot;
      house.add(wm2);
    }
  });
}

function makeHouse(spec){
  const { x, z, w, d, rot, style, roofName, roofY, doorIdx, vine, banner } = spec;
  const house = new THREE.Group();
  house.position.set(x, 0, z);
  house.rotation.y = rot;
  world.add(house);
  const H = 3.12;
  const nx = Math.round(w / 2), nz = Math.round(d / 2);
  const M = {
    straight: style === 'brick' ? 'wall_uneven_brick_straight' : 'wall_plaster_straight',
    door: style === 'brick' ? 'wall_uneven_brick_door_round' : 'wall_plaster_door_round',
    winWide: style === 'brick' ? 'wall_uneven_brick_window_wide_round' : 'wall_plaster_window_wide_round',
    winThin: style === 'brick' ? 'wall_uneven_brick_straight' : 'wall_plaster_window_thin_round'
  };
  const walls = [];
  // 앞면 (+z, rot 0)
  for (let i = 0; i < nx; i++) {
    const cx = -w / 2 + 1 + i * 2;
    if (i === doorIdx) walls.push({ x: cx, z: d / 2, rot: 0, type: M.door, door: style === 'brick' ? 'door_4_round' : 'door_1_round', localDoorX: 0.51 });
    else if ((i + doorIdx) % 2 === 1) walls.push({ x: cx, z: d / 2, rot: 0, type: M.winWide, win: 'wide' });
    else walls.push({ x: cx, z: d / 2, rot: 0, type: M.straight });
  }
  // 뒷면 (-z, rot π)
  for (let i = 0; i < nx; i++) {
    const cx = -w / 2 + 1 + i * 2;
    if (i === (nx - 1 - doorIdx) || i === 0) walls.push({ x: cx, z: -d / 2, rot: Math.PI, type: M.winThin, win: 'thin' });
    else walls.push({ x: cx, z: -d / 2, rot: Math.PI, type: M.straight });
  }
  // 오른쪽 (+x, rot π/2)
  for (let i = 0; i < nz; i++) {
    const cz = -d / 2 + 1 + i * 2;
    if (i === Math.floor(nz / 2)) walls.push({ x: w / 2, z: cz, rot: Math.PI / 2, type: M.winWide, win: 'wide' });
    else walls.push({ x: w / 2, z: cz, rot: Math.PI / 2, type: M.straight });
  }
  // 왼쪽 (-x, rot -π/2)
  for (let i = 0; i < nz; i++) {
    const cz = -d / 2 + 1 + i * 2;
    if (i === Math.floor((nz - 1) / 2) && nz > 2) walls.push({ x: -w / 2, z: cz, rot: -Math.PI / 2, type: M.winThin, win: 'thin' });
    else walls.push({ x: -w / 2, z: cz, rot: -Math.PI / 2, type: M.straight });
  }
  addWallRow(house, walls, w, d, style);

  // 모서리 기둥
  const cornerName = style === 'brick' ? 'corner_exterior_brick' : 'corner_exterior_wood';
  [[-w / 2, d / 2], [w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2]].forEach(([cx, cz]) => {
    const c = cloneModel(LIB.village[cornerName]);
    c.position.set(cx, 0, cz);
    c.rotation.y = Math.atan2(cx, cz);
    house.add(c);
  });

  // 지붕
  const roof = cloneModel(LIB.village[roofName]);
  roof.position.set(0, roofY || H, 0);
  house.add(roof);

  // 박공벽(앞·뒤 삼각형 벽체) — 지붕 앞뒤가 뚫려 보이지 않게 채운다
  const gableName = w >= 6 ? 'roof_front_brick6' : 'roof_front_brick4';
  if (LIB.village[gableName]) {
    const gf = cloneModel(LIB.village[gableName]);
    gf.position.set(0, roofY || H, d / 2 + 0.01);
    house.add(gf);
    const gb = cloneModel(LIB.village[gableName]);
    gb.position.set(0, roofY || H, -(d / 2 + 0.01));
    gb.rotation.y = Math.PI;
    house.add(gb);
  }

  // 굴뚝
  const ch = cloneModel(LIB.village['prop_chimney']);
  ch.position.set(w * 0.22, (roofY || H) + 0.85, -d * 0.14);
  house.add(ch);

  // 담쟁이 넝쿨
  if (vine !== false) {
    const vn = cloneModel(LIB.village[vine || 'prop_vine1']);
    const vx = -w / 2 + (doorIdx === 0 ? 1.75 : 0.35);
    vn.position.set(vx, H - 0.28, d / 2 + 0.12);
    house.add(vn);
  }
  // 현수막
  if (banner) {
    const bn = cloneModel(LIB.props[banner]);
    const bx = -w / 2 + 1 + doorIdx * 2 - 1.05;
    bn.position.set(bx, H - 0.85, d / 2 + 0.16);
    house.add(bn);
  }
  // 벽등 (발광 창문 옆)
  const ln = cloneModel(LIB.props['lantern_wall']);
  ln.position.set(-w / 2 + 1 + doorIdx * 2 + 1.05, 1.15, d / 2 + 0.42);
  ln.rotation.y = 0;
  house.add(ln);

  house.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // 충돌 OBB (회전)
  OBB.push({ x, z, hw: w / 2 + 0.28, hd: d / 2 + 0.28, cos: Math.cos(rot), sin: Math.sin(rot) });
  return house;
}

function buildVillage(){
  // 북쪽 대장간/여관 (6x6 벽돌집)
  makeHouse({ x: 0, z: -16.2, w: 6, d: 6, rot: 0, style: 'brick', roofName: 'roof_round_tiles_6x6', doorIdx: 1, vine: 'prop_vine2', banner: 'banner_1' });
  // 서쪽 4x8 회랑집
  makeHouse({ x: -15.2, z: -6.4, w: 4, d: 8, rot: Math.atan2(15.2, 6.4), style: 'plaster', roofName: 'roof_round_tiles_4x8', doorIdx: 0, vine: 'prop_vine4', banner: 'banner_2' });
  // 동쪽 4x4 집
  makeHouse({ x: 15.6, z: -7.6, w: 4, d: 4, rot: Math.atan2(-15.6, 7.6), style: 'plaster', roofName: 'roof_round_tiles_4x4', doorIdx: 1, vine: 'prop_vine1' });
  // 남서 4x4
  makeHouse({ x: -13.4, z: 10.6, w: 4, d: 4, rot: Math.atan2(13.4, -10.6), style: 'brick', roofName: 'roof_round_tiles_4x4', doorIdx: 0, vine: 'prop_vine2' });
  // 남동 4x4
  makeHouse({ x: 13.6, z: 11.6, w: 4, d: 4, rot: Math.atan2(-13.6, -11.6), style: 'plaster', roofName: 'roof_round_tiles_4x4', doorIdx: 1, vine: 'prop_vine4' });

  // 북문 아치 + 철제 울타리
  placeStatic('village', 'prop_metal_fence_simple', -2.9, -11.6, { rotY: 0 });
  placeStatic('village', 'prop_metal_fence_simple', 2.9, -11.6, { rotY: 0 });
  placeStatic('village', 'wall_arch', 0, -11.6, { rotY: 0 });
  // 나무 울타리 (남쪽 길 양옆)
  for (let i = 0; i < 3; i++) {
    placeStatic('village', i === 1 ? 'prop_wooden_fence_extension1' : 'prop_wooden_fence_single', -3.1, 13.2 + i * 2.0, { rotY: Math.PI / 2 });
    placeStatic('village', i === 1 ? 'prop_wooden_fence_extension1' : 'prop_wooden_fence_single', 3.1, 13.2 + i * 2.0, { rotY: Math.PI / 2 });
  }
  // 마차 & 나무 상자
  placeStatic('village', 'prop_wagon', -5.6, -3.4, { rotY: 0.9, collide: 1.5 });
  placeStatic('village', 'prop_crate', 4.6, -5.0, { rotY: 0.4 });
  placeStatic('village', 'prop_crate', 5.7, -5.4, { rotY: -0.2, scale: 0.85 });
  // 광장 가장자리 석재 바닥 장식
  placeStatic('village', 'floor_uneven_brick', 0, 10.4, { rotY: 0, y: 0.03 });
  placeStatic('village', 'floor_uneven_brick', -4.6, 7.6, { rotY: 0.5, y: 0.03 });
  placeStatic('village', 'floor_uneven_brick', 4.8, 7.4, { rotY: -0.4, y: 0.03 });
}

/* ---------------------------------------------------------------- 소품·시장·모닥불 */
const fireEmbers = [];
let campfire = null;
function buildProps(){
  // 동쪽 시장
  placeStatic('props', 'stall_empty', 8.8, -0.6, { rotY: -Math.PI / 2 - 0.15, collide: 1.1 });
  placeStatic('props', 'stall_cart_empty', 9.2, 4.0, { rotY: -Math.PI / 2 + 0.35, collide: 1.3 });
  placeStatic('props', 'crate_wooden', 7.0, 2.2, { rotY: 0.3, collide: 0.55 });
  placeStatic('props', 'barrel', 6.2, -2.4, { rotY: 0.2, collide: 0.45 });
  placeStatic('props', 'barrel', 6.9, -2.7, { rotY: 1.1, collide: 0.45 });
  placeStatic('props', 'barrel', 8.3, 2.5, { rotY: 0.6, collide: 0.45 });
  placeStatic('props', 'farm_crate_apple', 7.6, 1.4, { rotY: 0.4 });
  placeStatic('props', 'bucket_wooden_1', 6.1, -1.6, { rotY: 0.5 });
  placeStatic('props', 'table_large', 11.4, 3.0, { rotY: 0.35, collide: 1.0 });
  placeStatic('props', 'bench', 11.2, 1.4, { rotY: -0.4, collide: 0.9 });
  placeStatic('props', 'candle_stick', 11.4, 3.0, { y: 0.81 });
  placeStatic('props', 'coin_pile', 11.7, 3.2, { y: 0.81 });

  // 서쪽 모닥불 (가마솥)
  campfire = new THREE.Group();
  campfire.position.set(-7.2, 0, 5.6);
  const cauldron = cloneModel(LIB.props['cauldron']);
  cauldron.position.y = 0.28; campfire.add(cauldron);
  // 돌 테두리
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9b958a, roughness: 0.95 });
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), stoneMat);
    const a = i / 8 * TAU;
    s.position.set(Math.cos(a) * 0.72, 0.11, Math.sin(a) * 0.72);
    s.scale.set(1.15, 0.75, 1.0); s.rotation.y = a; s.castShadow = true; s.receiveShadow = true;
    campfire.add(s);
  }
  // 화염 코어 (발광)
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa733, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 8), flameMat);
  flame.position.y = 0.42; campfire.add(flame);
  campfire.userData.flame = flame;
  const fl = new THREE.PointLight(0xff9a3c, 1.6, 12, 2);
  fl.position.set(0, 1.0, 0); campfire.add(fl);
  flickerLights.push({ light: fl, base: 1.6, speed: 9 });
  // 화염 스프라이트
  const fglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xff9a3c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  fglow.position.y = 0.5; fglow.scale.setScalar(1.5); campfire.add(fglow);
  campfire.userData.glow = fglow;
  world.add(campfire);
  CIRCLES.push({ x: -7.2, z: 5.6, r: 1.05 });
  placeStatic('props', 'stool', -5.9, 6.1, { rotY: 0.4 });
  placeStatic('props', 'bench', -8.9, 6.3, { rotY: 0.75, collide: 0.9 });
  placeStatic('props', 'bucket_wooden_1', -7.6, 4.6, { rotY: 0.1 });
  placeStatic('props', 'barrel', -9.6, 4.2, { rotY: 0.3, collide: 0.45 });

  // 모닥불 불티 파티클
  const emberGeo = new THREE.BufferGeometry();
  const N = 26, pos = new Float32Array(N * 3), data = [];
  for (let i = 0; i < N; i++) {
    const a = Math.random() * TAU, r = Math.random() * 0.25;
    data.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: Math.random() * 1.6, vy: 0.5 + Math.random() * 0.9, sway: Math.random() * TAU, life: Math.random() });
    pos[i * 3] = -7.2 + data[i].x; pos[i * 3 + 1] = 0.4 + data[i].y; pos[i * 3 + 2] = 5.6 + data[i].z;
  }
  emberGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const emberMat = new THREE.PointsMaterial({ map: TEX.spark, color: 0xffb046, size: 0.18, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const embers = new THREE.Points(emberGeo, emberMat);
  embers.frustumCulled = false; world.add(embers);
  fireEmbers.push({ points: embers, data, N });

  // 훈련용 허수아비 & 대장간
  placeStatic('props', 'dummy', 4.5, 7.4, { rotY: -0.5, collide: 0.55 });
  placeStatic('props', 'anvil', -9.8, -0.6, { rotY: 0.7, collide: 0.6 });
  placeStatic('props', 'banner_2', -11.6, -0.4, { y: 2.4, rotY: Math.PI / 2, noGround: true });
}

/* ---------------------------------------------------------------- 자연 (나무·풀·꽃·바위) */
function buildNature(){
  const treeTypes = ['common_tree_1', 'common_tree_3', 'common_tree_5', 'pine_1', 'pine_5'];
  const houses = [{ x: 0, z: -16.2, r: 6 }, { x: -15.2, z: -6.4, r: 5.8 }, { x: 15.6, z: -7.6, r: 4.4 }, { x: -13.4, z: 10.6, r: 4.4 }, { x: 13.6, z: 11.6, r: 4.4 }];
  function clearOf(x, z, pad){
    pad = pad || 0;
    if (Math.hypot(x, z) < 10.8 + pad) return false;
    if (Math.abs(x) < 3.4 + pad && z > 9 && z < 21) return false; // 남쪽 길
    for (const h of houses) if (Math.hypot(x - h.x, z - h.z) < h.r + pad) return false;
    return true;
  }
  // 바깥 숲 고리
  let placed = 0, tries = 0;
  const treeSpots = [];
  while (placed < 24 && tries < 300) {
    tries++;
    const a = srange(0, TAU), r = srange(21.5, 31.5);
    const x = Math.cos(a) * r + srange(-1, 1), z = Math.sin(a) * r + srange(-1, 1);
    if (!clearOf(x, z, 1.6)) continue;
    if (treeSpots.some(s => Math.hypot(s.x - x, s.z - z) < 3.4)) continue;
    treeSpots.push({ x, z });
    const type = spick(treeTypes);
    const sc = type.startsWith('pine') ? srange(0.85, 1.2) : srange(0.82, 1.12);
    placeStatic('nature', type, x, z, { scale: sc, rotY: srange(0, TAU), sway: 0.012, collide: 0.45 });
    placed++;
  }
  // 마을 안쪽 포인트 나무
  [[-17.6, 2.6, 'common_tree_3', 0.82], [17.4, 2.2, 'pine_5', 1.0], [-9.8, 13.6, 'common_tree_5', 0.9], [10.2, 15.2, 'common_tree_5', 0.85], [-18.6, 14.5, 'pine_1', 0.9], [18.4, 15.5, 'common_tree_1', 0.8]].forEach(t => {
    placeStatic('nature', t[2], t[0], t[1], { scale: t[3], rotY: srange(0, TAU), sway: 0.013, collide: 0.45 });
  });
  // 집 뒤·마을 외곽을 감싸는 프레이밍 나무
  [[-7.4, -21.0, 'common_tree_3', 0.95], [7.2, -21.4, 'common_tree_1', 0.9], [-21.2, -13.2, 'pine_1', 0.95], [21.4, -14.0, 'common_tree_5', 0.88],
   [-20.4, 3.8, 'common_tree_3', 0.85], [20.2, 5.2, 'pine_5', 0.95], [-7.8, 22.8, 'common_tree_5', 0.9], [8.2, 23.2, 'pine_1', 0.9]].forEach(t => {
    placeStatic('nature', t[2], t[0], t[1], { scale: t[3], rotY: srange(0, TAU), sway: 0.013, collide: 0.45 });
  });

  // 덤불
  for (let i = 0; i < 18; i++) {
    const a = srange(0, TAU), r = srange(11.5, 24);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clearOf(x, z, 0.4)) continue;
    if (Math.hypot(x - 8.8, z + 0.6) < 3.2 || Math.hypot(x + 7.2, z - 5.6) < 2.4) continue;
    placeStatic('nature', srand() < 0.4 ? 'bush_common_flowers' : 'bush_common', x, z, { scale: srange(0.6, 0.95), rotY: srange(0, TAU), sway: 0.02 });
  }
  // 바위
  [[-11.5, 7.4, 'rock_medium_1', 0.55], [13.2, 6.6, 'rock_medium_2', 0.6], [19.6, -1.5, 'rock_medium_1', 0.7], [-19.2, -1.8, 'rock_medium_2', 0.65], [2.5, 21.6, 'rock_medium_2', 0.5], [-8.5, -11.8, 'rock_medium_1', 0.45]].forEach(r => {
    placeStatic('nature', r[2], r[0], r[1], { scale: r[3], rotY: srange(0, TAU), collide: 0.75 * r[3] * 1.6 });
  });
  // 밟는 돌길 (광장 남쪽 → 영웅 출발점)
  for (let i = 0; i < 7; i++) {
    const z = 10.6 + i * 1.25;
    placeStatic('nature', 'rock_path_round_small_1', srange(-0.7, 0.7), z, { scale: srange(0.7, 0.95), rotY: srange(0, TAU), noGround: true, y: 0.045 });
  }
  // 풀숲·꽃·클로버·양치·버섯
  const flowers = ['flower_3_single', 'flower_3_single', 'flower_4_group', 'flower_4_group', 'clover_1', 'clover_1', 'fern_1', 'plant_1_big'];
  for (let i = 0; i < 64; i++) {
    const a = srange(0, TAU), r = srange(10.6, 25);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clearOf(x, z, 0.1)) continue;
    if (Math.hypot(x - 0, z - 14) < 2.2) continue;
    const roll = srand();
    let name, sc;
    if (roll < 0.42) { name = spick(['grass_common_short', 'grass_common_tall', 'grass_common_tall', 'grass_wispy_tall']); sc = srange(0.3, 0.5); }
    else if (roll < 0.78) { name = spick(['flower_3_single', 'flower_3_single', 'flower_4_group', 'flower_4_group', 'clover_1', 'fern_1', 'plant_1_big']); sc = srange(0.28, 0.46); }
    else if (roll < 0.9) { name = 'mushroom_common'; sc = srange(0.8, 1.25); }
    else { name = spick(['pebble_round_1', 'pebble_square_1', 'mushroom_laetiporus']); sc = srange(0.6, 0.9); }
    if (name === 'fern_1') sc *= 0.5;
    if (name === 'plant_1_big') sc *= 0.6;
    placeStatic('nature', name, x, z, { scale: sc, rotY: srange(0, TAU), sway: name.indexOf('flower') === 0 || name.indexOf('grass') === 0 || name === 'clover_1' || name === 'plant_1_big' ? 0.035 : 0 });
  }
  // 광장 주변 꽃 화단 포인트
  [[-2.6, 9.6, 'flower_4_group', 0.42], [2.8, 9.8, 'flower_3_single', 0.4], [-9.9, 1.6, 'flower_4_group', 0.4], [4.2, -8.9, 'flower_3_single', 0.4], [-4.4, -8.6, 'clover_1', 0.42], [10.8, -4.4, 'bush_common_flowers', 0.55]].forEach(f => {
    placeStatic('nature', f[2], f[0], f[1], { scale: f[3], rotY: srange(0, TAU), sway: 0.03 });
  });

  // 풍성한 언덕 지형 · 원경 숲 · 마을 생기(램프·꽃) 추가
  buildTerrain();
  buildFarForest();
  buildVillageLife();
}

/* ---------------------------------------------------------------- 풍성한 언덕 지형과 원경 숲 */
function buildTerrain(){
  const hillGeo = new THREE.SphereGeometry(1, 16, 10);
  function hill(x, z, sx, sy, sz, color, rotY){
    const m = new THREE.Mesh(hillGeo, new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0 }));
    m.position.set(x, -sy * 0.34, z); m.scale.set(sx, sy, sz); m.rotation.y = rotY || 0;
    m.castShadow = false; m.receiveShadow = false;
    world.add(m);
  }
  // 1겹: 마을을 둘러싼 완만한 풀언덕 (가장자리 ~34m 밖부터)
  const innerCols = [0x5f9c40, 0x57943a, 0x69a648, 0x529038, 0x70aa4c, 0x5a9640];
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU + srange(-0.08, 0.08);
    const d = srange(49, 68);
    const sx = srange(10, 15), sy = srange(3.4, 7.0), sz = srange(9, 14);
    hill(Math.cos(a) * d, Math.sin(a) * d, sx, sy, sz, spick(innerCols), srange(0, TAU));
  }
  // 2겹: 조금 멀고 푸른 기운이 도는 언덕
  const farCols = [0x46834a, 0x3f7a4c, 0x4d874a, 0x3a7248];
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * TAU + srange(-0.1, 0.1);
    const d = srange(78, 108);
    const sx = srange(18, 28), sy = srange(8.5, 15), sz = srange(16, 25);
    hill(Math.cos(a) * d, Math.sin(a) * d, sx, sy, sz, spick(farCols), srange(0, TAU));
  }
  // 먼 능선: 회색 콘 봉우리 대신 둥근 산줄기 레이어
  const ridgeCols = [0x1b4658, 0x1e4f4c, 0x173d52, 0x22545a];
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU + srange(-0.07, 0.07);
    const d = srange(126, 162);
    const sx = srange(28, 46), sy = srange(15, 30), sz = srange(26, 42);
    hill(Math.cos(a) * d, Math.sin(a) * d, sx, sy, sz, spick(ridgeCols), srange(0, TAU));
  }
}

function buildFarForest(){
  // 원경 숲은 저폴리 소나무/참나무(pine_5·common_tree_5·pine_1) 위주로 골라 모바일 삼각형 수를 억제
  const types = ['pine_5', 'pine_5', 'pine_5', 'common_tree_5', 'common_tree_5', 'pine_1'];
  const spots = [];
  // 1차: 마을 바깥 숲벽 (r 34~47)
  for (let i = 0; i < 36; i++) {
    const a = i / 36 * TAU + srange(-0.06, 0.06);
    const r = srange(34.5, 47);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 3.4 && z > 18) continue; // 남쪽 길 축은 시야가 트이게 비움
    spots.push({ x, z, s: srange(1.0, 1.5), t: spick(types) });
  }
  // 2차: 바깥 배경 숲 클러스터 (r 40~56)
  for (let i = 0; i < 14; i++) {
    const a = srange(0, TAU), r = srange(40, 56);
    spots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: srange(1.1, 1.6), t: spick(types) });
  }
  // 타입별 InstancedMesh 로 그려 호출 수를 아낀다
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  types.forEach(t => {
    const list = spots.filter(s => s.t === t);
    if (!list.length) return;
    const gltf = LIB.nature[t]; if (!gltf) return;
    const tmpl = gltf.scene; tmpl.updateMatrixWorld(true);
    const parts = [];
    tmpl.traverse(o => { if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material, local: o.matrixWorld.clone() }); });
    parts.forEach(part => {
      const inst = new THREE.InstancedMesh(part.geo, part.mat, list.length);
      inst.castShadow = false; inst.receiveShadow = false; inst.frustumCulled = false;
      list.forEach((s, i) => {
        q.setFromAxisAngle(up, srange(0, TAU));
        v.set(s.x, 0, s.z); sc.set(s.s, s.s, s.s);
        m4.compose(v, q, sc).multiply(part.local);
        inst.setMatrixAt(i, m4);
      });
      inst.instanceMatrix.needsUpdate = true;
      world.add(inst);
    });
  });
}

function buildVillageLife(){
  // 광장 모서리 등불 기둥 4개 (중앙 시야는 비워 둠)
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6b4424, roughness: 0.85, metalness: 0 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffe6a6, emissive: 0xffb347, emissiveIntensity: 1.15, roughness: 0.5, metalness: 0 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x3c2a18, roughness: 0.8, metalness: 0 });
  [[-7.8, 7.8], [7.8, 7.8], [-7.8, -7.8], [7.8, -7.8]].forEach(p => {
    const x = p[0], z = p[1];
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.2, 8), postMat); pole.position.y = 1.1; pole.castShadow = true; g.add(pole);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.25), lanternMat); glow.position.y = 2.16; g.add(glow);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), capMat); head.position.y = 2.37; head.castShadow = true; g.add(head);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.3), capMat); base.position.y = 1.97; g.add(base);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.24, 4), capMat); top.position.y = 2.62; top.rotation.y = Math.PI / 4; g.add(top);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffc46b, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.y = 2.16; sp.scale.setScalar(1.5); g.add(sp);
    world.add(g); CIRCLES.push({ x, z, r: 0.28 });
  });
  // 가장자리·집 앞 꽃과 덤불 보강
  [[-10.4, 4.0, 'flower_4_group', 0.45], [-9.8, 8.6, 'flower_3_single', 0.42], [9.6, 8.8, 'flower_4_group', 0.45], [10.6, 2.4, 'flower_3_single', 0.4],
   [-5.8, -11.4, 'flower_4_group', 0.44], [5.6, -11.2, 'flower_3_single', 0.42], [-11.8, -1.8, 'bush_common_flowers', 0.62], [12.0, -2.2, 'bush_common_flowers', 0.62],
   [-6.2, 20.4, 'flower_4_group', 0.5], [6.4, 20.2, 'flower_3_single', 0.46], [-4.4, 16.4, 'clover_1', 0.44], [4.2, 16.8, 'flower_3_single', 0.4],
   [-19.0, 8.8, 'bush_common_flowers', 0.7], [18.8, 9.4, 'bush_common_flowers', 0.7], [-19.4, -14.2, 'bush_common', 0.8], [19.6, -14.8, 'bush_common', 0.8],
   [1.8, -11.0, 'flower_4_group', 0.4], [-1.4, -10.8, 'flower_3_single', 0.38]].forEach(f => {
    placeStatic('nature', f[2], f[0], f[1], { scale: f[3], rotY: srange(0, TAU), sway: 0.03 });
  });
}

/* ---------------------------------------------------------------- 공중 황금 꽃가루 */
let pollen = null;
function buildPollen(){
  const N = 240;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) {
    seed.push({ a: Math.random() * TAU, r: 3 + Math.random() * 28, y: Math.random() * 7.5, sp: 0.12 + Math.random() * 0.3, ph: Math.random() * TAU, w: 0.3 + Math.random() * 0.8 });
    pos[i * 3] = Math.cos(seed[i].a) * seed[i].r; pos[i * 3 + 1] = seed[i].y; pos[i * 3 + 2] = Math.sin(seed[i].a) * seed[i].r;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: TEX.spark, color: 0xffe08a, size: 0.21, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  pollen = new THREE.Points(geo, mat);
  pollen.frustumCulled = false;
  scene.add(pollen);
}

/* ---------------------------------------------------------------- 이펙트 시스템 */
const FX = { puffs: [], bursts: [], rings: [], slashes: [], active: [] };

function spawnPuff(x, y, z, opt){
  opt = opt || {};
  const n = opt.count || 1;
  for (let i = 0; i < n; i++) {
    const mat = new THREE.SpriteMaterial({ map: TEX.dust, color: opt.color || 0xf6ead2, transparent: true, opacity: opt.opacity || 0.55, depthWrite: false });
    const s = new THREE.Sprite(mat);
    s.position.set(x + rand(-0.15, 0.15), y + rand(0, 0.1), z + rand(-0.15, 0.15));
    const sc = (opt.size || 0.35) * rand(0.8, 1.2);
    s.scale.setScalar(sc);
    scene.add(s);
    FX.puffs.push({ s, life: 0, dur: opt.dur || 0.5, sc0: sc, sc1: sc * (opt.grow || 2.4), vy: opt.vy != null ? opt.vy : 0.4, vx: rand(-0.5, 0.5), vz: rand(-0.5, 0.5), op: opt.opacity || 0.55 });
  }
}
function spawnBurst(x, y, z, color, opt){
  opt = opt || {};
  const n = opt.count || 16;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) {
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    const a = Math.random() * TAU, e = rand(-0.35, 1.0), sp = (opt.speed || 5) * rand(0.45, 1.0);
    vel.push((Math.cos(a) * sp * 0.7) + (opt.dir ? opt.dir.x * sp * 0.6 : 0), (e * sp * 0.9) + (opt.up || 1.2), (Math.sin(a) * sp * 0.7) + (opt.dir ? opt.dir.z * sp * 0.6 : 0));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: TEX.spark, color: color || 0xfff0b0, size: opt.size || 0.24, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; scene.add(pts);
  FX.bursts.push({ pts, vel, life: 0, dur: opt.dur || 0.42, size: opt.size || 0.24, grav: opt.grav == null ? 7.5 : opt.grav });
}
function spawnRing(x, z, opt){
  opt = opt || {};
  const geo = new THREE.RingGeometry(0.72, 1.0, 40);
  const mat = new THREE.MeshBasicMaterial({ color: opt.color || 0xffe7a3, transparent: true, opacity: opt.opacity || 0.9, depthWrite: false, blending: opt.normal ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2; m.position.set(x, opt.y != null ? opt.y : 0.08, z);
  m.scale.setScalar(opt.r0 || 0.5);
  scene.add(m);
  FX.rings.push({ m, life: 0, dur: opt.dur || 0.45, r0: opt.r0 || 0.5, r1: opt.r1 || 2.2, op: opt.opacity || 0.9 });
}

/* 검기 크레센트 */
const SLASH_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const SLASH_FS = 'uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv; void main(){ float g = pow(smoothstep(0.0, 1.0, vUv.y), 2.2); float ends = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x); float core = smoothstep(0.8, 0.985, vUv.y); float a = clamp((g * ends * 0.85 + core * ends * 0.55) * uOpacity, 0.0, 0.92); vec3 col = mix(uColor, vec3(1.0, 0.98, 0.9), core * 0.65) * (1.0 + 0.12 * vUv.y); gl_FragColor = vec4(col, a); }';
function makeSlashGeo(r0, r1, arc, seg, taper){
  const N = seg || 30;
  const pos = [], uv = [], idx = [];
  const thick = r1 * (taper || 0.28);
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = -arc / 2 + arc * t;
    const tap = 1 - Math.pow(Math.abs(t - 0.5) * 2, 1.7);
    const rout = r1 * (0.94 + 0.06 * Math.sin(t * Math.PI));
    const rin = Math.max(r0, rout - thick * tap - 0.02);
    const sx = Math.sin(a), cy = Math.cos(a);
    pos.push(sx * rin, cy * rin, 0, sx * rout, cy * rout, 0);
    uv.push(t, 0, t, 1);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
function spawnSlash(cfg){
  const group = new THREE.Group();
  const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
  // 카메라를 향하는 화면 크레센트 (2D 검기 잔상 느낌)
  const dir = cfg.dir || 1;
  const defs = cfg.heavy ? [
    { r1: 2.0, arc: 2.2, op: 1.0, tilt: -0.72, spin: 1.3, th: 0.3 },
    { r1: 1.7, arc: 1.9, op: 0.85, tilt: 0.8, spin: -1.15, th: 0.26 }
  ] : [{ r1: Math.max(1.0, cfg.range * 0.36), arc: 2.05, op: 1.0, tilt: dir > 0 ? -0.7 : 0.7, spin: dir > 0 ? 1.4 : -1.4, th: 0.32 }];
  const maxR = Math.max.apply(null, defs.map(d => d.r1));
  group.position.set(player.pos.x + fx * 0.95, 1.12 + player.pos.y - maxR * 0.8, player.pos.z + fz * 0.95);
  const tcx = camera.position.x - group.position.x, tcz = camera.position.z - group.position.z;
  group.rotation.y = Math.atan2(tcx, tcz);
  const meshes = [];
  defs.forEach((L, i) => {
    const geo = makeSlashGeo(0.25, L.r1, L.arc, 30, L.th);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(cfg.color) }, uOpacity: { value: 0 } },
      vertexShader: SLASH_VS, fragmentShader: SLASH_FS, transparent: true, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.z = L.tilt; m.position.z = i * 0.05;
    m.renderOrder = 8;
    group.add(m); meshes.push({ m, baseOp: L.op, tilt: L.tilt, spin: L.spin });
  });
  scene.add(group);
  FX.slashes.push({ group, meshes, life: 0, dur: cfg.dur || 0.3, heavy: cfg.heavy });
}

function spawnDamage(x, y, z, text, cls){
  const el = document.createElement('div');
  el.className = 'dmg' + (cls ? ' ' + cls : '');
  el.textContent = text;
  const p = project(x, y, z);
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  $('#fxLayer').appendChild(el);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 820);
}

function updateFX(dt, t){
  // puffs
  for (let i = FX.puffs.length - 1; i >= 0; i--) {
    const p = FX.puffs[i]; p.life += dt;
    const k = p.life / p.dur;
    if (k >= 1) { scene.remove(p.s); p.s.material.dispose(); FX.puffs.splice(i, 1); continue; }
    p.s.scale.setScalar(lerp(p.sc0, p.sc1, 1 - Math.pow(1 - k, 2)));
    p.s.position.x += p.vx * dt; p.s.position.z += p.vz * dt; p.s.position.y += p.vy * dt;
    p.s.material.opacity = p.op * (1 - k) * (1 - k * 0.3);
  }
  // bursts
  for (let i = FX.bursts.length - 1; i >= 0; i--) {
    const b = FX.bursts[i]; b.life += dt;
    const k = b.life / b.dur;
    if (k >= 1) { scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); FX.bursts.splice(i, 1); continue; }
    const arr = b.pts.geometry.attributes.position.array;
    for (let j = 0; j < b.vel.length / 3; j++) {
      b.vel[j * 3 + 1] -= b.grav * dt;
      arr[j * 3] += b.vel[j * 3] * dt; arr[j * 3 + 1] += b.vel[j * 3 + 1] * dt; arr[j * 3 + 2] += b.vel[j * 3 + 2] * dt;
    }
    b.pts.geometry.attributes.position.needsUpdate = true;
    b.pts.material.opacity = 1 - k;
    b.pts.material.size = b.size * (1 - 0.45 * k);
  }
  // rings
  for (let i = FX.rings.length - 1; i >= 0; i--) {
    const r = FX.rings[i]; r.life += dt;
    const k = r.life / r.dur;
    if (k >= 1) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); FX.rings.splice(i, 1); continue; }
    r.m.scale.setScalar(lerp(r.r0, r.r1, 1 - Math.pow(1 - k, 2.2)));
    r.m.material.opacity = r.op * (1 - k);
  }
  // slashes
  for (let i = FX.slashes.length - 1; i >= 0; i--) {
    const s = FX.slashes[i]; s.life += dt;
    const k = s.life / s.dur;
    if (k >= 1) {
      scene.remove(s.group);
      s.meshes.forEach(o => { o.m.geometry.dispose(); o.m.material.dispose(); });
      FX.slashes.splice(i, 1); continue;
    }
    const ease = 1 - Math.pow(1 - k, 2.3);
    const sc = lerp(0.86, 1.16, ease);
    s.group.scale.setScalar(sc);
    const op = k < 0.1 ? 0.75 + 0.25 * (k / 0.1) : (k < 0.45 ? 1 : Math.pow(1 - (k - 0.45) / 0.55, 1.15));
    s.meshes.forEach((o) => {
      o.m.rotation.z = o.tilt + o.spin * (ease - 0.25);
      o.m.material.uniforms.uOpacity.value = o.baseOp * op;
    });
    // 스파클 잔상
    if (!s.dustDone && k > 0.1) { s.dustDone = true; }
  }
}

/* ---------------------------------------------------------------- 영웅 & 애니메이션 */
let SWORD_ROT = { x: 0.9, y: 0, z: 0 };
let SWORD_POS = { x: 0, y: 0, z: 0 };
const HEROES = {  male_ranger: { file: 'male_ranger', name: '숲의 레인저', short: '레인저', role: '공격형', speed: 1.0, icon: 'bow' },
  female_ranger: { file: 'female_ranger', name: '달빛 레인저', short: '달빛', role: '민첩형', speed: 1.06, icon: 'dagger' },
  male_peasant: { file: 'male_peasant', name: '마을 청년', short: '청년', role: '균형형', speed: 1.0, icon: 'sword' },
  female_peasant: { file: 'female_peasant', name: '들꽃 소녀', short: '들꽃', role: '균형형', speed: 1.03, icon: 'flower' }
};
const HERO_ICON = {
  bow: '<path d="M12 28c8-2 14-9 15-20M12 28l15-20M11 21l7 7" fill="none" stroke="#ffe7a3" stroke-width="2.6" stroke-linecap="round"/><circle cx="26" cy="9" r="2.4" fill="#ffe7a3"/>',
  dagger: '<path d="M10 28L26 10l4-1-1 4-16 16z" fill="#d7edff" stroke="#ffe7a3" stroke-width="2" stroke-linejoin="round"/><path d="M9 25l6 6" stroke="#ffe7a3" stroke-width="2.8" stroke-linecap="round"/>',
  sword: '<path d="M28 10l4-1-1 4-15 15-4 1 1-4z" fill="#ffe7a3" stroke="#fff6dc" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 24l6 6M8 30l4 2" stroke="#ffe7a3" stroke-width="2.6" stroke-linecap="round"/>',
  flower: '<circle cx="20" cy="16" r="4.2" fill="#ffe7a3"/><g fill="#ffd0d9"><circle cx="20" cy="9.5" r="3.4"/><circle cx="26" cy="16" r="3.4"/><circle cx="14" cy="16" r="3.4"/><circle cx="20" cy="22.5" r="3.4"/></g><path d="M20 26v8M20 30c4 0 6-2 6-5" stroke="#c9f0a8" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
};
const TINTS = [
  { id: 'orig', name: '기본', color: '#ffffff', dot: '#e7d7b8' },
  { id: 'sun', name: '햇살', color: '#ffe2a8', dot: '#f6c552' },
  { id: 'rose', name: '장미', color: '#ffb8b0', dot: '#e7635a' },
  { id: 'sky', name: '하늘', color: '#bfe6ff', dot: '#57aee8' },
  { id: 'leaf', name: '숲', color: '#c6f0b4', dot: '#5aa947' }
];

let CLIPS = {};
let heroRoot = null, heroModel = null, heroMixer = null, heroActions = {}, currentAction = null, currentAnimName = '';
let heroOutfitMats = [], currentTint = '#ffffff';
let swordHolder = null, heroBlob = null;

/* 아웃핏에 없는 머리·눈·눈썹·머리카락(Universal Base Characters)을
   영웅 모델의 같은 이름 본에 다시 묶는다 (65관절 Humanoid 리그 공유) */
function attachHeroExtras(model, key){
  const ex = LIB.characters.hero_extras;
  if (!ex || !ex.scene) return;
  const female = key.indexOf('female') === 0;
  const ranger = key.indexOf('ranger') > 0;
  const sfx = female ? 'Female' : 'Male';
  const names = ['Head_' + sfx, 'Eyes_' + sfx, 'Eyebrows_' + sfx];
  if (!ranger) names.push('Hair_' + sfx);
  const parts = {};
  ex.scene.traverse(o => { if (o.isSkinnedMesh || o.isMesh) parts[o.name] = o; });
  names.forEach(pn => {
    const src = parts[pn];
    if (!src || !src.isSkinnedMesh) return;
    const bones = src.skeleton.bones.map(b => model.getObjectByName(b.name) || b);
    const skel = new THREE.Skeleton(bones, src.skeleton.boneInverses.map(m => m.clone()));
    const mat = src.material.clone();
    if (mat.map) { mat.map.anisotropy = 4; }
    const mesh = new THREE.SkinnedMesh(src.geometry, mat);
    mesh.name = 'HeroExtra_' + pn;
    mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
    mesh.bind(skel, new THREE.Matrix4());
    model.add(mesh);
  });
}

function playHero(name, opt){
  opt = opt || {};
  const next = heroActions[name];
  if (!next) return;
  const fade = opt.fade == null ? 0.14 : opt.fade;
  const ts = opt.ts == null ? 1 : opt.ts;
  if (currentAction === next && currentAction && opt.loop !== false && !opt.restart) { next.setEffectiveTimeScale(ts); return; }
  next.reset();
  next.setEffectiveTimeScale(ts); next.setEffectiveWeight(1);
  if (opt.once) { next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = !!opt.clamp; }
  else { next.setLoop(THREE.LoopRepeat, Infinity); next.clampWhenFinished = false; }
  next.play();
  if (currentAction && currentAction !== next && fade > 0) next.crossFadeFrom(currentAction, fade, false);
  else if (currentAction && currentAction !== next) currentAction.stop();
  currentAction = next; currentAnimName = name;
}

function applyTint(hex){
  currentTint = hex;
  const c = new THREE.Color(hex);
  heroOutfitMats.forEach(m => { m.color.copy(c); });
}

function setHero(key){
  if (!HEROES[key] || !LIB.characters[HEROES[key].file]) key = 'male_ranger';
  const def = HEROES[key];
  if (heroModel) { heroRoot.remove(heroModel); heroModel.traverse(o => { if (o.isMesh && o.material) o.material.dispose(); }); }
  const m = cloneModel(LIB.characters[def.file]);
  m.rotation.y = Math.PI; // Quaternius 모델 정면(-Z) → 게임 규약(+Z)
  m.traverse(o => {
    if (o.isMesh || o.isSkinnedMesh) {
      o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      if (o.material) o.material = o.material.clone();
    }
  });
  attachHeroExtras(m, key);
  heroModel = m; heroRoot.add(m);
  heroMixer = new THREE.AnimationMixer(m);
  heroActions = {};
  Object.keys(CLIPS).forEach(n => { heroActions[n] = heroMixer.clipAction(CLIPS[n]); });
  currentAction = null; currentAnimName = '';
  heroOutfitMats = [];
  m.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.material && !/Regular|Skin|Male_|Female_/i.test(o.material.name || '')) heroOutfitMats.push(o.material); });
  if (!heroOutfitMats.length) m.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.material) heroOutfitMats.push(o.material); });
  applyTint(currentTint);
  // 무기(검) 오른손 본에 부착
  swordHolder = null;
  try {
    const hand = m.getObjectByName('hand_r') || m.getObjectByName('Hand_R') || m.getObjectByName('Fist.R');
    if (hand && LIB.weapons.sword) {
      const sword = cloneModel(LIB.weapons.sword);
      sword.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
      sword.scale.setScalar(0.22);
      sword.position.set(0, 0.19, 0);
      const holder = new THREE.Group();
      holder.rotation.set(SWORD_ROT.x, SWORD_ROT.y, SWORD_ROT.z);
      holder.position.set(SWORD_POS.x, SWORD_POS.y, SWORD_POS.z);
      holder.add(sword);
      hand.add(holder);
      swordHolder = holder;
    }
  } catch (e) {}
  player.heroKey = key;
  player.speedMul = def.speed;
  playHero('Idle_Loop', { loop: true, fade: 0 });
  $('#heroName').textContent = def.name;
  document.querySelectorAll('.hcard').forEach(el => el.classList.toggle('on', el.dataset.hero === key));
}

/* ---------------------------------------------------------------- 플레이어 */
const COMBO = [
  { clip: 'Sword_Regular_A', dur: 0.44, ts: 1.1, hitAt: 0.15, dmg: 18, range: 2.9, arc: 2.1, knock: 3.2, color: 0xffd96e, sweep: 2.0, dir: 1, shake: 0.05, stop: 0, sfx: 0 },
  { clip: 'Sword_Regular_B', dur: 0.52, ts: 1.1, hitAt: 0.17, dmg: 23, range: 3.1, arc: 2.2, knock: 4.0, color: 0x5fe6ff, sweep: 2.2, dir: -1, shake: 0.06, stop: 0.018, sfx: 1 },
  { clip: 'Sword_Regular_C', dur: 1.05, ts: 1.85, hitAt: 0.36, dmg: 42, range: 3.9, arc: 2.9, knock: 7.5, color: 0xff9a2e, sweep: 2.8, dir: 1, shake: 0.16, stop: 0.06, heavy: true, sfx: 2 }
];

const player = {
  pos: new THREE.Vector3(0, 0, 11.6), y: 0, vy: 0, facing: Math.PI,
  state: 'idle', stateT: 0, hp: 100, maxHp: 100, sp: 100, maxSp: 100,
  spDelay: 0, invuln: 0, rollCd: 0, attackIdx: 0, attackHit: false, comboQueued: false,
  comboCount: 0, comboTimer: 0, knock: new THREE.Vector3(), rollDir: new THREE.Vector3(), rollSpeed: 0,
  heroKey: 'male_ranger', speedMul: 1, stepT: 0, jumpStage: '', moving: false, speed: 0,
  previewQueue: [], previewIdx: 0, previewT: 0
};

function faceDirInput(){
  const d = getMoveDir();
  if (d.lengthSq() > 0.01) { player.facing = Math.atan2(d.x, d.z); return true; }
  return false;
}

function startAttack(idx){
  const c = COMBO[idx];
  // 입력 방향이 있으면 그쪽, 없으면 근처 적 자동 조준
  if (!faceDirInput()) {
    let best = null, bd = 4.4;
    for (const e of enemies) {
      if (e.state === 'dead') continue;
      const dx = e.pos.x - player.pos.x, dz = e.pos.y - player.pos.z, d = Math.hypot(dx, dz);
      if (d < bd) { bd = d; best = e; }
    }
    if (best) player.facing = Math.atan2(best.pos.x - player.pos.x, best.pos.y - player.pos.z);
  }
  player.state = 'attack'; player.stateT = 0; player.attackIdx = idx; player.attackHit = false; player.comboQueued = false;
  playHero(c.clip, { once: true, fade: 0.06, ts: c.ts, restart: true });
}

function doSlashHit(c){
  spawnSlash({ range: c.range, arc: c.arc, color: c.color, sweep: c.sweep, dir: c.dir, dur: c.heavy ? 0.4 : 0.26, heavy: !!c.heavy });
  Sfx.whoosh(c.sfx);
  const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
  let landed = 0;
  for (const e of enemies) {
    if (e.state === 'dead') continue;
    const ex = e.pos.x - player.pos.x, ez = e.pos.y - player.pos.z;
    const d = Math.hypot(ex, ez);
    if (d > c.range + e.radius) continue;
    const ang = Math.acos(clamp((ex * fx + ez * fz) / (d || 0.001), -1, 1));
    if (ang > c.arc * 0.5 + 0.25 && d > 1.15) continue;
    const crit = Math.random() < 0.16;
    const dmg = Math.round(c.dmg * (crit ? 1.7 : 1) * rand(0.92, 1.08));
    const dir = { x: ex / (d || 1), z: ez / (d || 1) };
    e.takeHit(dmg, dir, c.knock * (crit ? 1.25 : 1), crit);
    const hp = project(e.pos.x, 1.3 + e.height * 0.9, e.pos.y);
    spawnDamage(e.pos.x, 1.4 + e.height * 0.85, e.pos.y, String(dmg), crit ? 'crit' : '');
    spawnBurst(e.pos.x - dir.x * 0.35, 1.05 + e.height * 0.25, e.pos.y - dir.z * 0.35, crit ? 0xfff0a0 : 0xffe2b0, { count: crit ? 22 : 14, speed: crit ? 7 : 5.2, dir: { x: dir.x, z: dir.z }, size: crit ? 0.3 : 0.24 });
    spawnPuff(e.pos.x, 1.0, e.pos.y, { count: 2, size: 0.3, color: 0xfff0cc, opacity: 0.4, dur: 0.35 });
    landed++;
    player.comboCount = player.comboTimer > 0 ? player.comboCount + 1 : 1;
    player.comboTimer = 1.5;
    updateComboUI();
    Sfx.hit(crit || c.heavy);
    if (crit) Sfx.combo(player.comboCount);
  }
  if (landed) {
    shake = Math.max(shake, c.shake + (landed > 1 ? 0.04 : 0));
    if (c.stop) hitstop = Math.max(hitstop, c.stop + (landed > 1 ? 0.015 : 0));
  } else {
    shake = Math.max(shake, c.shake * 0.45);
  }
  if (c.heavy) {
    spawnRing(player.pos.x + fx * 1.6, player.pos.z + fz * 1.6, { color: 0xffa62e, r0: 0.6, r1: 3.4, dur: 0.5, opacity: 0.85, normal: true });
    spawnRing(player.pos.x + fx * 1.6, player.pos.z + fz * 1.6, { color: 0xfff0c0, r0: 0.4, r1: 2.6, dur: 0.34, opacity: 0.7, y: 0.1 });
  }
}

player.hurt = function(amount, fromPos2){
  if (player.invuln > 0 || player.state === 'down') return;
  if (player.state === 'roll' && player.stateT > 0.1 && player.stateT < 0.52) {
    spawnDamage(player.pos.x, 2.0, player.pos.z, '회피!', 'dodge');
    return;
  }
  player.hp = Math.max(0, player.hp - amount);
  player.state = 'hit'; player.stateT = 0;
  const dx = player.pos.x - fromPos2.x, dz = player.pos.z - fromPos2.y;
  const dl = Math.hypot(dx, dz) || 1;
  player.knock.set(dx / dl * 5.2, 0, dz / dl * 5.2);
  playHero('Hit_Knockback', { once: true, ts: 2.1, fade: 0.04, restart: true });
  spawnDamage(player.pos.x, 1.95, player.pos.z, '-' + amount, 'hurt');
  spawnBurst(player.pos.x, 1.1, player.pos.z, 0xff7a5a, { count: 12, speed: 4.2 });
  hurtVignette();
  shake = Math.max(shake, 0.2);
  hitstop = Math.max(hitstop, 0.035);
  Sfx.hurt();
  updateHpUI();
  if (player.hp <= 0) downPlayer();
};

function downPlayer(){
  player.state = 'down'; player.stateT = 0;
  playHero('Death01', { once: true, ts: 1.15, fade: 0.08, clamp: true, restart: true });
  $('#defeatVeil').classList.add('on');
  Sfx.defeat();
}

function respawnPlayer(){
  player.hp = player.maxHp; player.sp = player.maxSp;
  player.pos.set(0, 0, 11.6); player.y = 0; player.vy = 0; player.knock.set(0, 0, 0);
  player.facing = Math.PI; player.state = 'idle'; player.stateT = 0; player.invuln = 1.8;
  player.comboCount = 0; player.comboTimer = 0; updateComboUI();
  $('#defeatVeil').classList.remove('on');
  playHero('Idle_Loop', { loop: true, fade: 0.2, restart: true });
  spawnRing(player.pos.x, player.pos.z, { color: 0xffe7a3, r0: 0.4, r1: 2.8, dur: 0.7, opacity: 0.95 });
  spawnBurst(player.pos.x, 0.8, player.pos.z, 0xffe9a8, { count: 26, speed: 3.4, up: 2.4 });
  Sfx.respawn();
  updateHpUI();
}

/* ---------------------------------------------------------------- 적 몬스터 */
const enemies = [];
const TELE_VS = SLASH_VS;
class Enemy {
  constructor(def){
    this.def = def; this.key = def.key; this.name = def.name;
    this.home = new THREE.Vector2(def.home[0], def.home[1]);
    this.pos = new THREE.Vector2(def.home[0], def.home[1]);
    this.radius = 0.8 * def.scale + 0.15;
    this.scale = def.scale;
    this.maxHp = def.hp; this.hp = def.hp;
    this.state = 'idle'; this.stateT = 0; this.facing = srange(0, TAU);
    this.knock = new THREE.Vector2(); this.zonePos = new THREE.Vector2();
    this.zoneR = 1.9; this.attackCd = 0; this.flashT = 0; this.hitDone = false;
    this.respawnT = 0; this.wanderTarget = null; this.wanderT = 0; this.anim = '';
    this.deadScale = 1;

    const tpl = LIB.monsters[this.key];
    const m = cloneModel(tpl);
    m.traverse(o => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
        if (o.material) {
          const mm = o.material.clone();
          mm.color.multiply(new THREE.Color(def.tint || '#ffffff'));
          mm.roughness = 0.72; mm.metalness = 0;
          o.material = mm;
        }
      }
    });
    this.model = m;
    this.group = new THREE.Group();
    this.group.add(m);
    this.mats = [];
    m.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.material) this.mats.push(o.material); });
    m.scale.setScalar(def.scale);
    m.rotation.y = Math.PI; // Quaternius 몬스터 정면(-Z) → 게임 규약(+Z)
    this.group.position.set(this.pos.x, 0, this.pos.y);
    scene.add(this.group);
    // 접지 그림자 블롭
    this.blob = makeBlob(2.0 * def.scale + 0.35);
    this.blob.position.y = 0.05;
    this.group.add(this.blob);

    // 바닥 고정
    m.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m);
    this.height = (box.max.y - box.min.y);
    m.position.y -= box.min.y;

    this.mixer = new THREE.AnimationMixer(m);
    this.actions = {};
    (tpl.animations || []).forEach(clip => { this.actions[clip.name] = this.mixer.clipAction(clip); });
    this.play('Idle', { loop: true });

    // 공격 예고 표시 (선명한 붉은 경고장 — 밝은 석재 위에서도 또렷하게 노멀 블렌딩)
    this.tele = new THREE.Group();
    const discMat = new THREE.MeshBasicMaterial({ color: 0xff2a14, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff1f0a, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
    this.teleDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 44), discMat);
    this.teleDisc.rotation.x = -Math.PI / 2;
    this.teleRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 56), ringMat);
    this.teleRing.rotation.x = -Math.PI / 2; this.teleRing.position.y = 0.012;
    this.teleRingInner = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.62, 48), ringMat.clone());
    this.teleRingInner.rotation.x = -Math.PI / 2; this.teleRingInner.position.y = 0.012;
    this.tele.add(this.teleDisc); this.tele.add(this.teleRing); this.tele.add(this.teleRingInner);
    this.tele.visible = false; this.tele.renderOrder = 4;
    scene.add(this.tele);

    // HP 바 DOM
    this.barEl = document.createElement('div');
    this.barEl.className = 'ebar';
    this.barEl.innerHTML = '<span class="ename"></span><span class="ewarn">!</span><div class="ehp"><i></i></div>';
    this.barEl.querySelector('.ename').textContent = def.name;
    this.barFill = this.barEl.querySelector('.ehp i');
    $('#bars').appendChild(this.barEl);
  }
  play(name, opt){
    opt = opt || {};
    const next = this.actions[name];
    if (!next) return;
    if (this.anim === name && this.cur === next && opt.loop !== false && !opt.restart) { next.setEffectiveTimeScale(opt.ts == null ? 1 : opt.ts); return; }
    next.reset();
    next.setEffectiveTimeScale(opt.ts == null ? 1 : opt.ts); next.setEffectiveWeight(1);
    if (opt.once) { next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = !!opt.clamp; }
    else { next.setLoop(THREE.LoopRepeat, Infinity); next.clampWhenFinished = false; }
    next.play();
    if (this.cur && this.cur !== next) next.crossFadeFrom(this.cur, opt.fade == null ? 0.12 : opt.fade, false);
    this.cur = next; this.anim = name;
  }
  takeHit(dmg, dir, knock, crit){
    if (this.state === 'dead') return;
    this.hp = Math.max(0, this.hp - dmg);
    this.flashT = 0.12;
    this.knock.set(dir.x * knock, dir.z * knock);
    this.hideTele();
    if (this.hp <= 0) { this.die(); return; }
    this.state = 'hit'; this.stateT = 0;
    this.play('HitRecieve', { once: true, ts: 1.8, fade: 0.04, restart: true });
    this.updateBar();
  }  die(){
    this.state = 'dead'; this.stateT = 0; this.respawnT = 6.5;
    this.play('Death', { once: true, ts: 1.25, clamp: true, restart: true });
    this.hideTele();
    this.barEl.classList.add('dead');
    Sfx.defeat();
    spawnRing(this.pos.x, this.pos.y, { color: 0xffd27a, r0: 0.4, r1: 2.4, dur: 0.5, opacity: 0.8 });
    spawnBurst(this.pos.x, 0.9, this.pos.y, 0xffd27a, { count: 18, speed: 4.4, up: 2.2 });
  }
  respawn(){
    this.frozen = false; this.hp = this.maxHp; this.state = 'idle'; this.stateT = 0;
    this.pos.copy(this.home); this.knock.set(0, 0);
    this.group.scale.setScalar(1); this.group.visible = true;
    this.barEl.classList.remove('dead');
    this.updateBar();
    this.play('Idle', { loop: true, restart: true, fade: 0 });
    spawnRing(this.pos.x, this.pos.y, { color: 0xb7f5ff, r0: 0.3, r1: 2.2, dur: 0.7, opacity: 0.9 });
    spawnBurst(this.pos.x, 0.8, this.pos.y, 0xb7f5ff, { count: 16, speed: 3.2, up: 2.5 });
  }
  showTele(){
    this.tele.position.set(this.zonePos.x, 0.075, this.zonePos.y);
    this.tele.scale.setScalar(this.zoneR);
    this.tele.visible = true;
    this.barEl.classList.add('warn');
  }
  hideTele(){
    this.tele.visible = false;
    this.barEl.classList.remove('warn');
  }
  updateBar(){ this.barFill.style.width = (this.hp / this.maxHp * 100) + '%'; }
  update(dt, t){
    if (this.state === 'dead') {
      this.stateT += dt; this.respawnT -= dt;
      this.mixer.update(dt);
      if (this.stateT > 1.05) {
        const k = clamp(1 - (this.stateT - 1.05) / 0.55, 0, 1);
        this.group.scale.setScalar(Math.max(0.001, k));
        this.group.position.y = -(1 - k) * 0.4;
      }
      if (this.respawnT <= 0) { this.group.position.y = 0; this.respawn(); }
      this.updateDomBar();
      return;
    }
    if (this.frozen) {
      this.group.position.x = this.pos.x; this.group.position.z = this.pos.y;
      this.group.rotation.y = this.facing; this.mixer.update(dt); this.updateDomBar(); return;
    }
    this.stateT += dt;
    // 넉백
    if (this.knock.lengthSq() > 0.01) {
      this.pos.addScaledVector(this.knock, dt);
      this.knock.multiplyScalar(Math.exp(-8.5 * dt));
    }
    const px = player.pos.x, pz = player.pos.z;
    const dx = px - this.pos.x, dz = pz - this.pos.y;
    const dist = Math.hypot(dx, dz) || 0.001;
    const playerDown = player.state === 'down';

    switch (this.state) {
      case 'idle': {
        if (dist < 7.4 && !playerDown) { this.state = 'chase'; this.stateT = 0; this.play('Walk', { loop: true, ts: 1.15 }); break; }
        this.wanderT -= dt;
        if (!this.wanderTarget || this.wanderT <= 0 || this.pos.distanceTo(this.wanderTarget) < 0.35) {
          const a = srange(0, TAU), r = srange(1.2, 3.4);
          this.wanderTarget = new THREE.Vector2(this.home.x + Math.cos(a) * r, this.home.y + Math.sin(a) * r);
          this.wanderT = srange(2.6, 5.0);
        }
        const wx = this.wanderTarget.x - this.pos.x, wz = this.wanderTarget.y - this.pos.y;
        const wd = Math.hypot(wx, wz);
        if (wd > 0.25) {
          this.pos.x += wx / wd * 1.05 * dt; this.pos.y += wz / wd * 1.05 * dt;
          this.faceTo(wx, wz, 6 * dt);
          this.play('Walk', { loop: true, ts: 0.95 });
        } else {
          this.play('Idle', { loop: true });
        }
        break;
      }
      case 'chase': {
        if (dist > 12 || playerDown) { this.state = 'idle'; this.stateT = 0; this.wanderTarget = null; this.play('Idle', { loop: true }); break; }
        if (dist < 2.55) {
          this.state = 'telegraph'; this.stateT = 0; this.hitDone = false;
          this.faceTo(dx, dz, 1);
          this.zonePos.set(this.pos.x + dx / dist * 0.9, this.pos.y + dz / dist * 0.9);
          this.zoneR = 1.85 * (this.def.big ? 1.15 : 1);
          this.showTele();
          this.play('Idle', { loop: true, ts: 2.4, restart: true });
          Sfx.telegraph();
          break;
        }
        const sp = 2.45;
        this.pos.x += dx / dist * sp * dt; this.pos.y += dz / dist * sp * dt;
        this.faceTo(dx, dz, 9 * dt);
        this.play('Walk', { loop: true, ts: 1.5 });
        break;
      }
      case 'telegraph': {
        const k = clamp(this.stateT / 0.45, 0, 1);
        this.teleDisc.scale.setScalar(0.3 + 0.7 * k);
        this.teleDisc.material.opacity = 0.22 + 0.34 * k;
        this.teleRing.material.opacity = 0.65 + 0.35 * Math.abs(Math.sin(t * 26));
        this.teleRing.scale.setScalar(1 + 0.045 * Math.sin(t * 26));
        this.teleRingInner.material.opacity = 0.5 + 0.35 * Math.abs(Math.sin(t * 18 + 1));
        // 서서히 대상 방향으로 살짝 회전
        this.faceTo(dx, dz, 2.2 * dt);
        if (this.stateT >= 0.45) {
          this.state = 'attack'; this.stateT = 0; this.hitDone = false;
          this.hideTele();
          this.play('Bite_Front', { once: true, ts: 1.6, fade: 0.05, restart: true });
          Sfx.bite();
          spawnRing(this.zonePos.x, this.zonePos.y, { color: 0xff2f14, r0: this.zoneR * 0.6, r1: this.zoneR * 1.3, dur: 0.32, opacity: 0.9, y: 0.09, normal: true });
        }
        break;
      }
      case 'attack': {
        if (this.stateT < 0.2) {
          const tx = this.zonePos.x - this.pos.x, tz = this.zonePos.y - this.pos.y;
          const tl = Math.hypot(tx, tz);
          if (tl > 0.05) { this.pos.x += tx / tl * 4.6 * dt; this.pos.y += tz / tl * 4.6 * dt; }
        }
        if (!this.hitDone && this.stateT >= 0.12) {
          this.hitDone = true;
          const pd = Math.hypot(px - this.zonePos.x, pz - this.zonePos.y);
          if (pd < this.zoneR + 0.32 && !playerDown) player.hurt(this.def.dmg, this.pos);
        }
        if (this.stateT >= 0.42) { this.state = 'recover'; this.stateT = 0; this.play('Idle', { loop: true, ts: 1.3, restart: true }); }
        break;
      }
      case 'recover': {
        if (this.stateT >= 0.6) {
          this.state = dist < 9 && !playerDown ? 'chase' : 'idle'; this.stateT = 0;
          if (this.state === 'chase') this.play('Walk', { loop: true, ts: 1.4 }); else this.play('Idle', { loop: true });
        }
        break;
      }
      case 'hit': {
        if (this.stateT >= 0.26) {
          this.state = dist < 9 && !playerDown ? 'chase' : 'idle'; this.stateT = 0;
          this.play(this.state === 'chase' ? 'Walk' : 'Idle', { loop: true, ts: 1.4, restart: true });
        }
        break;
      }
    }

    // 충돌 (건물/경계/서로)
    const tmp = { x: this.pos.x, z: this.pos.y };
    collideXZ(tmp, this.radius);
    for (const o of enemies) {
      if (o === this || o.state === 'dead') continue;
      const ox = tmp.x - o.pos.x, oz = tmp.z - o.pos.y, d = Math.hypot(ox, oz), min = this.radius + o.radius;
      if (d < min && d > 0.001) { tmp.x = o.pos.x + ox / d * min; tmp.z = o.pos.y + oz / d * min; }
    }
    this.pos.set(tmp.x, tmp.z);

    // 모델 반영
    this.group.position.x = this.pos.x; this.group.position.z = this.pos.y;
    // facing 보정: 모델 정면(+Z) 기준
    this.group.rotation.y = this.facing;

    // 피격 플래시
    if (this.flashT > 0) {
      this.flashT = Math.max(0, this.flashT - dt);
      const k = this.flashT / 0.16;
      this.mats.forEach(m => { if (m.emissive) { m.emissive.setRGB(1, 0.92, 0.78); m.emissiveIntensity = k * 0.5; } });
    } else if (this.flashT === 0 && this._flashing) {
      this.mats.forEach(m => { if (m.emissive) { m.emissive.setRGB(0, 0, 0); m.emissiveIntensity = 1; } });
      this._flashing = false;
    }
    if (this.flashT > 0) this._flashing = true;

    this.mixer.update(dt);
    this.updateDomBar();
  }
  faceTo(dx, dz, t){
    const target = Math.atan2(dx, dz);
    let d = target - this.facing;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    this.facing += d * clamp(t, 0, 1);
  }
  updateDomBar(){
    const alive = this.state !== 'dead';
    if (!alive) return;
    const p = project(this.pos.x, this.height + 0.55, this.pos.y);
    if (!p.visible || p.x < 14 || p.x > window.innerWidth - 14 || p.y < -20 || p.y > window.innerHeight + 20 || Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.y) > 26) {
      this.barEl.style.opacity = '0';
      return;
    }
    this.barEl.style.opacity = '1';
    this.barEl.style.transform = 'translate(' + (p.x - 37) + 'px,' + (p.y - 24) + 'px)';
  }
}

/* ---------------------------------------------------------------- 월드 객체 생성 순서 */
let heroRootInit = false;

function buildHeroAndEnemies(){
  heroRoot = new THREE.Group();
  heroRoot.position.copy(player.pos);
  scene.add(heroRoot);
  heroBlob = makeBlob(1.5);
  heroBlob.position.set(player.pos.x, 0.052, player.pos.z);
  scene.add(heroBlob);
  setHero('male_ranger');

  const defs = [
    { key: 'demon', name: '붉은 임프', scale: 0.72, hp: 68, dmg: 11, tint: '#ffffff', home: [7.6, 2.6] },
    { key: 'green_demon', name: '숲의 임프', scale: 0.68, hp: 60, dmg: 10, tint: '#efffe0', home: [-9.2, 8.2] },
    { key: 'cyclops', name: '외눈 트롤', scale: 0.86, hp: 96, dmg: 15, tint: '#ffe7c6', home: [8.4, -5.6], big: true },
    { key: 'ghost', name: '안개 유령', scale: 0.8, hp: 52, dmg: 12, tint: '#d4f2ff', home: [-8.8, -3.4] }
  ];
  defs.forEach(d => { const e = new Enemy(d); enemies.push(e); });
}

/* ---------------------------------------------------------------- 카메라 & 입력 */
const cam = { yaw: 0, pitch: 0.34, dist: 11.4, ty: 1.35, target: new THREE.Vector3(0, 1.5, 11.6), pos: new THREE.Vector3(0, 5, 22) };
let shake = 0, hitstop = 0, timeNow = 0;

const keys = Object.create(null);
const joy = { active: false, id: null, x: 0, y: 0, cx: 0, cy: 0, maxR: 46 };
const pointers = new Map();
let pinchDist = 0;

function getMoveDir(){
  let ix = 0, iy = 0;
  if (joy.active) { ix += joy.x; iy += -joy.y; }
  if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
  if (keys['KeyW'] || keys['ArrowUp']) iy += 1;
  if (keys['KeyS'] || keys['ArrowDown']) iy -= 1;
  const len = Math.hypot(ix, iy);
  if (len > 1) { ix /= len; iy /= len; }
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  return new THREE.Vector3(fx * iy + rx * ix, 0, fz * iy + rz * ix);
}
function inputMagnitude(){ const d = getMoveDir(); return Math.min(1, Math.hypot(d.x, d.z)); }

function tryAttack(){
  Sfx.unlock();
  if (player.state === 'attack') { if (player.stateT > 0.02) player.comboQueued = true; return; }
  if (player.state === 'idle' || player.state === 'move') startAttack(0);
  else if (player.state === 'jump' && player.y < 0.35) startAttack(0);
}
function tryRoll(){
  Sfx.unlock();
  if (player.state !== 'idle' && player.state !== 'move') return;
  if (player.rollCd > 0 || player.sp < 18 || player.y > 0.05) return;
  player.sp -= 18; player.spDelay = 0.65; player.rollCd = 0.78;
  player.state = 'roll'; player.stateT = 0;
  const d = getMoveDir();
  if (d.lengthSq() > 0.02) { player.rollDir.copy(d).normalize(); player.facing = Math.atan2(d.x, d.z); }
  else { player.rollDir.set(Math.sin(player.facing), 0, Math.cos(player.facing)); }
  player.rollSpeed = 8.6;
  playHero('Roll', { once: true, ts: 2.0, fade: 0.05, restart: true });
  spawnPuff(player.pos.x, 0.18, player.pos.z, { count: 4, size: 0.4, color: 0xf3e6cc, opacity: 0.5, dur: 0.45 });
  Sfx.roll();
  updateSpUI();
}
function tryJump(){
  Sfx.unlock();
  if ((player.state !== 'idle' && player.state !== 'move') || player.y > 0.02) return;
  player.state = 'jump'; player.stateT = 0; player.vy = 6.6; player.jumpStage = 'start';
  playHero('Jump_Start', { once: true, ts: 1.35, fade: 0.07, restart: true });
  Sfx.jump();
  spawnPuff(player.pos.x, 0.1, player.pos.z, { count: 3, size: 0.3, opacity: 0.4, dur: 0.4 });
}

/* 포인터: 캔버스 카메라 회전 / 핀치 */
function isUiTarget(t){ return !!(t && t.closest && t.closest('button, .drawer, .vitals, .top-tools, #joyZone, #actions, .hint')); }
canvas.addEventListener('pointerdown', (e) => {
  Sfx.unlock();
  try { canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); } catch (err) {}
  if (e.pointerType === 'mouse' && e.button === 2) { tryRoll(); return; }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0, type: e.pointerType });
  if (pointers.size === 2) {
    const arr = [...pointers.values()];
    pinchDist = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
  }
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
  if (pointers.size === 2) {
    const arr = [...pointers.values()];
    const d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
    if (pinchDist > 0) { cam.dist = clamp(cam.dist * (pinchDist / Math.max(1, d)), 5.2, 16.5); }
    pinchDist = d;
    return;
  }
  if (p.moved > 3) {
    cam.yaw -= dx * 0.0068;
    cam.pitch = clamp(cam.pitch + dy * 0.0042, 0.06, 1.08);
    hideHint();
  }
});
function endPointer(e){
  const p = pointers.get(e.pointerId);
  if (!p) return;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinchDist = 0;
  if (p.type === 'mouse' && e.button === 0 && p.moved < 6 && performance.now() - p.t < 350) tryAttack();
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); pinchDist = 0; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist = clamp(cam.dist * (1 + Math.sign(e.deltaY) * 0.09), 5.2, 16.5); }, { passive: false });

/* 조이스틱 (안드로이드 주소창/dvh 오차 방지 — joyBase/joyZone 모두 반응 + window 추적) */
const joyZone = $('#joyZone'), joyBase = $('#joyBase'), joyKnob = $('#joyKnob');
function positionJoyRest(){
  if (!joy.active) {
    joyBase.style.left = '';
    joyBase.style.top = '';
    joyBase.style.bottom = '';
    joyBase.style.transform = '';
  }
}
positionJoyRest();
function startJoy(e){
  if (joy.active) return;
  e.preventDefault(); e.stopPropagation(); Sfx.unlock();
  joy.active = true; joy.id = e.pointerId;
  joy.cx = e.clientX; joy.cy = e.clientY;
  joyBase.style.left = joy.cx + 'px';
  joyBase.style.top = joy.cy + 'px';
  joyBase.style.bottom = 'auto';
  joyBase.style.transform = 'translate(-50%,-50%)';
  joyBase.classList.add('active');
  joy.x = 0; joy.y = 0; joyKnob.style.transform = 'translate(0px,0px)';
  hideHint();
}
function moveJoy(e){
  if (!joy.active || e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy;
  const d = Math.hypot(dx, dy);
  if (d > joy.maxR) { dx = dx / d * joy.maxR; dy = dy / d * joy.maxR; }
  joy.x = dx / joy.maxR; joy.y = dy / joy.maxR;
  joyKnob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
}
function endJoy(e){
  if (!joy.active || e.pointerId !== joy.id) return;
  joy.active = false; joy.x = 0; joy.y = 0; joyKnob.style.transform = 'translate(0px,0px)';
  joyBase.classList.remove('active'); positionJoyRest();
}
joyZone.addEventListener('pointerdown', startJoy);
joyBase.addEventListener('pointerdown', startJoy);
window.addEventListener('pointermove', moveJoy);
window.addEventListener('pointerup', endJoy);
window.addEventListener('pointercancel', endJoy);

/* 키보드 */
window.addEventListener('keydown', (e) => {
  if (e.repeat) { keys[e.code] = true; return; }
  keys[e.code] = true;
  Sfx.unlock();
  if (e.code === 'Space') { e.preventDefault(); tryJump(); }
  else if (e.code === 'KeyJ' || e.code === 'KeyF') { tryAttack(); }
  else if (e.code === 'KeyK' || e.code === 'ShiftRight') { if (e.code === 'KeyK') tryRoll(); }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

/* 버튼 */
function bindHold(el, fn){
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('pressed'); fn(); });
  const up = () => el.classList.remove('pressed');
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  el.addEventListener('click', (e) => { if (e.detail === 0) fn(); }); // 키보드 접근성
}
bindHold($('#btnAttack'), tryAttack);
bindHold($('#btnRoll'), tryRoll);
bindHold($('#btnJump'), tryJump);
$('#btnZoomIn').addEventListener('click', () => { Sfx.unlock(); Sfx.click(); cam.dist = clamp(cam.dist * 0.86, 5.2, 16.5); });
$('#btnZoomOut').addEventListener('click', () => { Sfx.unlock(); Sfx.click(); cam.dist = clamp(cam.dist * 1.16, 5.2, 16.5); });
$('#btnSound').addEventListener('click', () => {
  Sfx.unlock(); const muted = Sfx.toggle();
  $('#btnSound').classList.toggle('muted', muted);
  $('#btnSound').setAttribute('aria-pressed', muted ? 'true' : 'false');
  $('#btnSound').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  if (!muted) Sfx.click();
});

/* 드로어 */
function openDrawer(open){
  const d = $('#drawer');
  d.classList.toggle('open', open);
  $('#hud').classList.toggle('drawer-open', open);
  d.setAttribute('aria-hidden', open ? 'false' : 'true');
  if (open) Sfx.click();
}
$('#btnSwitch').addEventListener('click', () => { Sfx.unlock(); openDrawer(!$('#drawer').classList.contains('open')); });
$('#btnDrawerClose').addEventListener('click', () => { Sfx.click(); openDrawer(false); });

function buildDrawerUI(){
  // 영웅 카드
  const cards = $('#heroCards');
  Object.keys(HEROES).forEach(k => {
    const def = HEROES[k];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'hcard'; b.dataset.hero = k;
    b.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true">' + (HERO_ICON[def.icon] || '') + '</svg><span>' + def.short + '</span><small>' + def.role + '</small>';
    b.addEventListener('click', () => {
      Sfx.unlock(); Sfx.click();
      if (player.state === 'preview') endPreview();
      setHero(k);
      spawnRing(player.pos.x, player.pos.z, { color: 0xffe7a3, r0: 0.3, r1: 1.8, dur: 0.45, opacity: 0.85 });
      spawnBurst(player.pos.x, 1.0, player.pos.z, 0xffe7a3, { count: 14, speed: 2.6, up: 1.8 });
    });
    cards.appendChild(b);
  });
  // 색상 스와치
  const tints = $('#tints');
  TINTS.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip swatch' + (i === 0 ? ' on' : ''); b.dataset.tint = t.id;
    b.setAttribute('aria-label', t.name + ' 색'); b.title = t.name;
    b.innerHTML = '<i style="background:' + t.dot + '"></i>';
    b.addEventListener('click', () => {
      Sfx.click(); applyTint(t.color);
      tints.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
    });
    tints.appendChild(b);
  });
  // 동작 미리보기 칩
  const prev = $('#previewChips');
  const PREV = [
    ['대기', ['Idle_Loop'], 1.6, 1],
    ['걷기', ['Walk_Loop'], 1.4, 1],
    ['달리기', ['Sprint_Loop'], 1.4, 1],
    ['점프', ['Jump_Start', 'Jump_Loop', 'Jump_Land'], 1.7, 1],
    ['구르기', ['Roll'], 0.78, 2.0],
    ['3연격', ['Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C'], 2.35, 1.15]
  ];
  PREV.forEach(p => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = p[0];
    b.addEventListener('click', () => { Sfx.unlock(); Sfx.click(); startPreview(p); });
    prev.appendChild(b);
  });
}

function startPreview(p){
  if (player.state !== 'idle' && player.state !== 'move') return;
  player.state = 'preview'; player.stateT = 0;
  player.previewClips = p[1]; player.previewDur = p[2]; player.previewTs = p[3]; player.previewIdx = -1;
  player.previewSlash = (p[0] === '3연격');
  previewAdvance(0);
  hideHint();
}
function previewAdvance(t){
  player.previewT = t;
  const clips = player.previewClips;
  let acc = 0, idx = 0;
  const ts = player.previewTs;
  // 각 클립의 대략 길이(초) — clip duration / ts
  const durs = { Idle_Loop: 2.53, Walk_Loop: 1.37, Sprint_Loop: 0.7, Jump_Start: 1.37, Jump_Loop: 2.53, Jump_Land: 1.3, Roll: 1.5, Sword_Regular_A: 0.47, Sword_Regular_B: 0.57, Sword_Regular_C: 2.03 };
  for (let i = 0; i < clips.length; i++) {
    const d = (durs[clips[i]] || 1) / ts;
    if (t < acc + d || i === clips.length - 1) { idx = i; break; }
    acc += d;
  }
  if (idx !== player.previewIdx) {
    player.previewIdx = idx;
    const name = clips[idx];
    const ts2 = name === 'Roll' ? 2.0 : ts;
    const loop = (name === 'Idle_Loop' || name === 'Walk_Loop' || name === 'Sprint_Loop' || (name === 'Jump_Loop' && clips.length > 1));
    // 점프는 각 단계 원샷
    const once = (clips.length === 1 && !loop) || (clips.length > 1);
    playHero(name, { once: once, loop: loop && !once, ts: ts2, fade: 0.08, restart: true });
    if (player.previewSlash && name.indexOf('Sword') === 0) {
      const cmap = { Sword_Regular_A: COMBO[0], Sword_Regular_B: COMBO[1], Sword_Regular_C: COMBO[2] };
      const c = cmap[name];
      spawnSlash({ range: c.range, arc: c.arc, color: c.color, sweep: c.sweep, dir: c.dir, dur: c.heavy ? 0.38 : 0.26, heavy: !!c.heavy });
      Sfx.whoosh(c.sfx);
    }
  }
}
function endPreview(){
  player.state = 'idle'; player.stateT = 0; player.previewClips = null;
  playHero('Idle_Loop', { loop: true, fade: 0.18 });
}

/* ---------------------------------------------------------------- HUD 업데이트 */
function updateHpUI(){
  $('#hpFill').style.width = (player.hp / player.maxHp * 100) + '%';
  $('#hpText').textContent = Math.max(0, Math.round(player.hp));
}
function updateSpUI(){ $('#spFill').style.width = (player.sp / player.maxSp * 100) + '%'; }
function updateComboUI(){
  const badge = $('#comboBadge');
  if (player.comboCount >= 2 && player.comboTimer > 0) {
    $('#comboNum').textContent = player.comboCount;
    badge.classList.add('on');
  } else badge.classList.remove('on');
}
let vignetteT = 0;
function hurtVignette(){
  const v = $('#hitVignette'); v.classList.add('on'); vignetteT = 0.18;
}
let hintHidden = false;
function hideHint(){ if (hintHidden) return; hintHidden = true; $('#hint').classList.add('gone'); }

/* ---------------------------------------------------------------- 플레이어 업데이트 */
function updatePlayer(dt, t){
  // 타이머
  player.invuln = Math.max(0, player.invuln - dt);
  player.rollCd = Math.max(0, player.rollCd - dt);
  if (player.comboTimer > 0) { player.comboTimer -= dt; if (player.comboTimer <= 0) { player.comboCount = 0; updateComboUI(); } }
  player.hurtFlashT = Math.max(0, (player.hurtFlashT || 0) - dt);

  // 기력 회복
  if (player.spDelay > 0) player.spDelay -= dt;
  else if (player.state !== 'roll') player.sp = Math.min(player.maxSp, player.sp + 22 * dt);

  const dir = getMoveDir();
  const mag = Math.min(1, Math.hypot(dir.x, dir.z));
  const kbMoving = !!(keys['KeyW'] || keys['KeyA'] || keys['KeyS'] || keys['KeyD'] || keys['ArrowUp'] || keys['ArrowDown'] || keys['ArrowLeft'] || keys['ArrowRight']);
  player.moving = false; player.speed = 0;

  switch (player.state) {
    case 'idle':
    case 'move': {
      let speed = 0, sprint = false;
      if (mag > 0.04) {
        // 달리기: Shift(데스크톱) 또는 조이스틱을 끝까지 밀면 달리기(모바일)
        sprint = (keys['ShiftLeft'] || keys['ShiftRight'] || (joy.active && !kbMoving && mag > 0.93)) && player.sp > 1;
        const base = sprint ? 5.1 : 2.75;
        speed = base * mag * player.speedMul;
        if (sprint) player.sp = Math.max(0, player.sp - 12.5 * dt), player.spDelay = 0.55;
        const nx = dir.x / (Math.hypot(dir.x, dir.z) || 1), nz = dir.z / (Math.hypot(dir.x, dir.z) || 1);
        player.pos.x += nx * speed * dt; player.pos.z += nz * speed * dt;
        const target = Math.atan2(nx, nz);
        let da = target - player.facing; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        player.facing += da * Math.min(1, 14 * dt);
        player.moving = true; player.speed = speed;
        if (speed < 1.65) playHero('Walk_Loop', { loop: true, ts: clamp(speed / 1.35, 0.9, 1.5) });
        else if (sprint) playHero('Sprint_Loop', { loop: true, ts: clamp(speed / 4.6, 0.95, 1.25) });
        else playHero('Jog_Fwd_Loop', { loop: true, ts: clamp(speed / 2.7, 0.95, 1.3) });
        // 발걸음 먼지
        player.stepT -= dt;
        if (player.stepT <= 0) {
          player.stepT = sprint ? 0.2 : 0.3;
          spawnPuff(player.pos.x - nx * 0.25, 0.08, player.pos.z - nz * 0.25, { count: 1, size: sprint ? 0.34 : 0.24, opacity: 0.32, dur: 0.38, vy: 0.25 });
        }
      } else {
        playHero('Idle_Loop', { loop: true, ts: 1 });
      }
      player.state = mag > 0.04 ? 'move' : 'idle';
      player.stateT += dt;
      break;
    }
    case 'jump': {
      player.stateT += dt;
      // 공중 이동
      if (mag > 0.04) {
        const nl = Math.hypot(dir.x, dir.z) || 1;
        const sp = 3.1 * mag * player.speedMul;
        player.pos.x += dir.x / nl * sp * dt; player.pos.z += dir.z / nl * sp * dt;
        const target = Math.atan2(dir.x, dir.z);
        let da = target - player.facing; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        player.facing += da * Math.min(1, 9 * dt);
      }
      player.vy -= 17.5 * dt;
      player.y += player.vy * dt;
      if (player.vy < 0 && player.jumpStage !== 'fall') {
        player.jumpStage = 'fall';
        playHero('Jump_Loop', { loop: true, ts: 1.25, fade: 0.1, restart: true });
      }
      if (player.y <= 0) {
        player.y = 0; player.vy = 0; player.state = 'idle'; player.stateT = 0; player.jumpStage = '';
        playHero('Jump_Land', { once: true, ts: 1.3, fade: 0.05, restart: true });
        spawnRing(player.pos.x, player.pos.z, { color: 0xfff0c0, r0: 0.25, r1: 1.35, dur: 0.36, opacity: 0.75, y: 0.07 });
        spawnPuff(player.pos.x, 0.1, player.pos.z, { count: 4, size: 0.34, opacity: 0.42, dur: 0.4 });
        Sfx.land();
      }
      break;
    }
    case 'roll': {
      player.stateT += dt;
      const k = clamp(player.stateT / 0.62, 0, 1);
      const sp = player.rollSpeed * (1 - k * 0.62);
      player.pos.x += player.rollDir.x * sp * dt; player.pos.z += player.rollDir.z * sp * dt;
      if (Math.random() < dt * 26) spawnPuff(player.pos.x, 0.14, player.pos.z, { count: 1, size: 0.34, opacity: 0.42, dur: 0.4, vy: 0.3 });
      if (player.stateT >= 0.62) {
        player.state = 'idle'; player.stateT = 0;
        playHero('Idle_Loop', { loop: true, fade: 0.12 });
      }
      break;
    }
    case 'attack': {
      const c = COMBO[player.attackIdx];
      player.stateT += dt;
      // 살짝 앞으로 파고들기
      if (player.stateT < c.hitAt) {
        const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
        player.pos.x += fx * (c.heavy ? 1.3 : 1.9) * dt; player.pos.z += fz * (c.heavy ? 1.3 : 1.9) * dt;
      }
      if (!player.attackHit && player.stateT >= c.hitAt) {
        player.attackHit = true;
        doSlashHit(c);
      }
      if (player.stateT >= c.dur) {
        if (player.comboQueued) {
          const next = (player.attackIdx + 1) % 3;
          startAttack(next);
        } else {
          player.state = 'idle'; player.stateT = 0;
          playHero('Idle_Loop', { loop: true, fade: 0.16 });
        }
      }
      break;
    }
    case 'hit': {
      player.stateT += dt;
      if (player.stateT >= 0.34) { player.state = 'idle'; player.stateT = 0; playHero('Idle_Loop', { loop: true, fade: 0.14 }); }
      break;
    }
    case 'down': {
      player.stateT += dt;
      if (player.stateT >= 1.9) respawnPlayer();
      break;
    }
    case 'preview': {
      player.stateT += dt;
      previewAdvance(player.stateT);
      if (player.stateT >= player.previewDur) endPreview();
      break;
    }
  }

  // 넉백 적용
  if (player.knock.lengthSq() > 0.01) {
    player.pos.x += player.knock.x * dt; player.pos.z += player.knock.z * dt;
    player.knock.multiplyScalar(Math.exp(-9 * dt));
  }
  collideXZ(player.pos, 0.42);

  // 영웅 그룹 반영
  heroRoot.position.set(player.pos.x, player.y, player.pos.z);
  heroRoot.rotation.y = player.facing;
  const blink = player.invuln > 0.55 && player.state !== 'down' ? (Math.floor(t * 16) % 2 === 0) : true;
  heroModel.visible = blink;
  if (heroMixer) heroMixer.update(dt);
  if (heroBlob) {
    heroBlob.position.set(player.pos.x, 0.052, player.pos.z);
    const bk = clamp(1 - player.y * 0.24, 0.5, 1);
    heroBlob.scale.set(1.5 * bk, 1.5 * bk, 1);
    heroBlob.material.opacity = 0.5 * bk;
    heroBlob.visible = player.state !== 'down';
  }

  updateSpUI();
  if (player.hp < player.maxHp && player.state !== 'down') { /* 체력 회복 없음 */ }
}

/* ---------------------------------------------------------------- 카메라 업데이트 */
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();
function updateCamera(dt){
  _camTarget.set(player.pos.x, cam.ty + player.y * 0.55, player.pos.z);
  cam.target.lerp(_camTarget, 1 - Math.exp(-7 * dt));
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  _camPos.set(cam.target.x + Math.sin(cam.yaw) * cp * cam.dist, cam.target.y + sp * cam.dist, cam.target.z + Math.cos(cam.yaw) * cp * cam.dist);
  // 지면 아래로 내려가지 않게
  if (_camPos.y < 0.6) _camPos.y = 0.6;
  cam.pos.lerp(_camPos, 1 - Math.exp(-8 * dt));
  camera.position.copy(cam.pos);
  if (shake > 0.001) {
    camera.position.x += (Math.random() - 0.5) * shake;
    camera.position.y += (Math.random() - 0.5) * shake;
    camera.position.z += (Math.random() - 0.5) * shake;
    shake *= Math.exp(-11 * dt);
  }
  camera.lookAt(cam.target.x, cam.target.y + 0.25, cam.target.z);
  sun.position.set(player.pos.x + SUN_DIR.x * 46, SUN_DIR.y * 46, player.pos.z + SUN_DIR.z * 46);
  sun.target.position.set(player.pos.x, 0, player.pos.z);
}

/* ---------------------------------------------------------------- 프로젝션 헬퍼 */
const _pv = new THREE.Vector3();
function project(x, y, z){
  _pv.set(x, y, z).project(camera);
  return { x: (_pv.x * 0.5 + 0.5) * window.innerWidth, y: (-_pv.y * 0.5 + 0.5) * window.innerHeight, visible: _pv.z < 1 && _pv.z > -1 };
}

/* ---------------------------------------------------------------- 프레임 루프 */
const clock = new THREE.Clock();
let frameCount = 0;

function updateAmbient(dt, t){
  // 바람에 흔들리는 나무·풀·꽃
  for (let i = 0; i < SWAY.length; i++) {
    const s = SWAY[i];
    s.obj.rotation.z = Math.sin(t * s.speed + s.phase) * s.amp;
    s.obj.rotation.x = Math.cos(t * s.speed * 0.8 + s.phase * 1.3) * s.amp * 0.55;
  }
  // 꽃가루
  if (pollen) {
    const arr = pollen.geometry.attributes.position.array;
    const n = arr.length / 3;
    for (let i = 0; i < n; i++) {
      arr[i * 3 + 1] += dt * 0.16;
      arr[i * 3] += Math.sin(t * 0.5 + i) * dt * 0.25 + dt * 0.12;
      arr[i * 3 + 2] += Math.cos(t * 0.4 + i * 1.7) * dt * 0.2;
      if (arr[i * 3 + 1] > 8.6) arr[i * 3 + 1] = 0.25;
      const r = Math.hypot(arr[i * 3], arr[i * 3 + 2]);
      if (r > 32) { arr[i * 3] *= 0.35; arr[i * 3 + 2] *= 0.35; arr[i * 3 + 1] = 0.6 + Math.random() * 3; }
    }
    pollen.geometry.attributes.position.needsUpdate = true;
    pollen.material.opacity = 0.62 + 0.22 * Math.sin(t * 0.8);
  }
  // 구름
  for (const c of cloudSprites) {
    c.position.x += c.userData.spd * dt;
    if (c.position.x > 135) c.position.x = -135;
  }
  // 모닥불
  if (campfire) {
    const f = campfire.userData.flame, gl = campfire.userData.glow;
    const fl = 0.85 + 0.25 * Math.sin(t * 17) * Math.sin(t * 5.3);
    f.scale.set(1, fl, 1); f.rotation.y = t * 2.5;
    f.material.opacity = 0.65 + 0.25 * Math.sin(t * 21);
    gl.scale.setScalar(1.35 + 0.25 * Math.sin(t * 11));
  }
  for (const L of flickerLights) L.light.intensity = L.base * (0.82 + 0.22 * Math.sin(t * L.speed) * Math.sin(t * 3.7 + 1));
  for (const fe of fireEmbers) {
    const arr = fe.points.geometry.attributes.position.array;
    for (let i = 0; i < fe.N; i++) {
      const d = fe.data[i];
      d.y += d.vy * dt;
      if (d.y > 2.4) { d.y = 0.35 + Math.random() * 0.2; d.x = (Math.random() - 0.5) * 0.5; d.z = (Math.random() - 0.5) * 0.5; }
      arr[i * 3] = -7.2 + d.x + Math.sin(t * 2.4 + d.sway) * 0.16;
      arr[i * 3 + 1] = d.y;
      arr[i * 3 + 2] = 5.6 + d.z + Math.cos(t * 2.1 + d.sway) * 0.16;
    }
    fe.points.geometry.attributes.position.needsUpdate = true;
    fe.points.material.opacity = 0.7 + 0.25 * Math.sin(t * 13);
  }
  if (vignetteT > 0) { vignetteT -= dt; if (vignetteT <= 0) $('#hitVignette').classList.remove('on'); }
}

function frame(){
  requestAnimationFrame(frame);
  const realDt = Math.min(clock.getDelta(), 0.05);
  let dt = realDt;
  if (hitstop > 0) { hitstop -= realDt; dt = realDt * 0.05; }
  timeNow += dt;
  frameCount++;

  updatePlayer(dt, timeNow);
  for (const e of enemies) e.update(dt, timeNow);
  updateFX(dt, timeNow);
  updateAmbient(dt, timeNow);
  updateCamera(realDt);
  renderer.render(scene, camera);
}

/* ---------------------------------------------------------------- 리사이즈 */
function onResize(){
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // 세로 화면(모바일)에서는 살짝 넓은 화각
  camera.fov = w / h < 0.8 ? 56 : 50;
  camera.updateProjectionMatrix();
  positionJoyRest();
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 200));

/* ---------------------------------------------------------------- 로딩 & 시작 */
function collectUrls(){
  const list = [];
  Object.keys(CATS).forEach(cat => {
    CATS[cat].forEach(name => {
      const path = cat === 'anim' ? ASSET_BASE + 'anim/' + name + '.glb' : ASSET_BASE + cat + '/' + name + '.glb';
      list.push({ cat, name, path });
    });
  });
  return list;
}
/* GLB는 .glb 확장자를 미니앱 폴더에 담지 못해 assets/pack-*.js(base64) 로 포장해 두었다 */
function b64ToBuf(b64){
  const bin = atob(b64); const len = bin.length; const u8 = new Uint8Array(len);
  for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
  return u8.buffer;
}
const loadedLog = [];
function loadAll(){
  return new Promise((resolve) => {
    const items = collectUrls();
    const loader = new THREE.GLTFLoader();
    const failed = [];
    const PACK = window.GLB_DATA || {};
    let idx = 0, done = 0;
    const total = items.length;
    function setProgress(){
      const pct = Math.round(done / total * 100);
      const fill = $('#loadFill'); if (fill) fill.style.width = pct + '%';
      const sub = $('#loadSub'); if (sub) sub.textContent = '마을을 짓는 중… ' + pct + '%';
    }
    // 템플릿 후처리
    function postProcess(gltf){
      gltf.scene.traverse(o => {
        if (o.isMesh || o.isSkinnedMesh) {
          o.castShadow = true; o.receiveShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => {
            if (!m) return;
            if (m.map) { m.map.anisotropy = 4; }
            if (/WindowGlass/i.test(m.name || '')) {
              m.emissive = new THREE.Color('#ffb55a'); m.emissiveIntensity = 0.55; m.roughness = 0.15; m.metalness = 0;
            }
            if (m.transparent) { m.depthWrite = false; }
          });
        }
      });
    }
    function parseOne(it){
      return new Promise(res => {
        const key = it.cat + '/' + it.name;
        const b64 = PACK[key];
        if (!b64) { failed.push(key); done++; res(); return; }
        let buf;
        try { buf = b64ToBuf(b64); }
        catch (e) { console.warn('디코딩 실패', key, e); failed.push(key); done++; res(); return; }
        delete PACK[key]; // base64 문자열을 파싱 직후 바로 해제 (모바일 RAM 절약)
        try {
          loader.parse(buf, '', (gltf) => {
            postProcess(gltf);
            LIB[it.cat][it.name] = gltf;
            loadedLog.push(key);
            done++; res();
          }, (err) => {
            console.warn('파싱 실패', key, err); failed.push(key); done++; res();
          });
        } catch (e) {
          console.warn('로드 예외', key, e); failed.push(key); done++; res();
        }
      });
    }
    const BATCH = 3; // 3개씩 처리하고 프레임을 양보해 로딩 바가 실제로 0%→100%로 흐르게
    async function step(){
      try {
        const end = Math.min(idx + BATCH, total);
        while (idx < end) {
          await parseOne(items[idx++]);
          setProgress();
        }
        if (idx < total) {
          setTimeout(step, 16);
        } else {
          window.GLB_DATA = null; // 21.7MB base64 전역 참조 해제
          if (failed.length) { console.warn('일부 에셋 로드 실패:', failed); }
          resolve({ failed });
        }
      } catch (err) {
        window.GLB_DATA = null;
        resolve({ failed, error: err });
      }
    }
    setProgress();
    step();
  });
}

let _booted = false;
function boot(){
  if (_booted) return; _booted = true;
  try {
    onResize();
    if (window.innerWidth / window.innerHeight < 0.8) { cam.dist = 12.4; cam.pitch = 0.35; } else { cam.dist = 11.2; cam.pitch = 0.32; }
    updateHpUI(); updateSpUI();
    loadAll().then(({ failed, error }) => {
      if (error) {
        console.error(error);
        showFatal('마을을 불러오는 중 문제가 생겼어요: ' + (error && error.message ? error.message : error));
        return;
      }
      if (!loadedLog.length) {
        showFatal('게임 데이터를 불러오지 못했어요. 앱을 완전히 닫았다가 다시 열어 주세요.');
        return;
      }
      try {
        // 클립 결합 (UAL1 + UAL2)
        const clips = {};
        [LIB.anim.ual1_core, LIB.anim.ual2_core].forEach(g => { if (g && g.animations) g.animations.forEach(c => { clips[c.name] = c; }); });
        CLIPS = clips;
        buildGround();
        buildVillage();
        buildProps();
        buildNature();
        buildPollen();
        buildHeroAndEnemies();
        buildDrawerUI();
        player.pos.set(0, 0, 11.6); player.facing = Math.PI;
        heroRoot.position.copy(player.pos); heroRoot.rotation.y = player.facing;
        camera.position.set(0, 5.4, 22);
        // 첫 프레임 렌더 후 로딩 숨김
        renderer.render(scene, camera);
        requestAnimationFrame(frame);
        setTimeout(() => {
          $('#loading').classList.add('done');
          $('#hud').classList.remove('hidden');
          window.FANTASY.ready = true;
        }, 260);
        setTimeout(hideHint, 6500);
        console.log('[판타지 3D 월드] loaded', loadedLog.length, 'assets; clips', Object.keys(CLIPS).length);
      } catch (err) {
        console.error(err);
        showFatal('마을을 짓는 중 문제가 생겼어요: ' + (err && err.message ? err.message : err));
      }
    }).catch(err => {
      console.error(err);
      showFatal('마을을 불러오지 못했어요: ' + (err && err.message ? err.message : err));
    });
  } catch (err) {
    console.error(err);
    showFatal('시작 중 문제가 생겼어요: ' + (err && err.message ? err.message : err));
  }
}

/* ---------------------------------------------------------------- 테스트/검증 훅 */
window.FANTASY = {
  ready: false,
  three: THREE.REVISION,
  state(){
    return {
      ready: this.ready, frames: frameCount, time: +timeNow.toFixed(2),
      hero: player.heroKey, heroName: HEROES[player.heroKey].name, hp: player.hp, sp: +player.sp.toFixed(1),
      state: player.state, stateT: +player.stateT.toFixed(2), x: +player.pos.x.toFixed(2), y: +player.y.toFixed(2), z: +player.pos.z.toFixed(2), facing: +player.facing.toFixed(2),
      anim: currentAnimName, mixerTime: heroMixer ? +heroMixer.time.toFixed(2) : 0,
      combo: player.comboCount,
      enemies: enemies.map(e => ({ key: e.key, name: e.name, hp: e.hp, maxHp: e.maxHp, state: e.state, x: +e.pos.x.toFixed(2), z: +e.pos.y.toFixed(2), anim: e.anim })),
      stats: { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries },
      loaded: loadedLog.length, clips: Object.keys(CLIPS),
      fx: { slashes: FX.slashes.length, bursts: FX.bursts.length, puffs: FX.puffs.length, rings: FX.rings.length },
      cam: { yaw: +cam.yaw.toFixed(2), pitch: +cam.pitch.toFixed(2), dist: +cam.dist.toFixed(2) },
      audio: { hasAC: !!(window.AudioContext || window.webkitAudioContext), muted: Sfx.isMuted() }
    };
  },
  api: {
    teleport(x, z, facing){ player.pos.set(x, 0, z); if (facing != null) player.facing = facing; player.state = 'idle'; player.knock.set(0, 0, 0); },
    attack(){ tryAttack(); },
    roll(){ tryRoll(); },
    jump(){ tryJump(); },
    setHero(k){ setHero(k); },
    openDrawer(v){ openDrawer(v !== false); },
    preview(name){ const map = { '대기': ['Idle_Loop'], '걷기': ['Walk_Loop'], '달리기': ['Sprint_Loop'], '점프': ['Jump_Start', 'Jump_Loop', 'Jump_Land'], '구르기': ['Roll'], '3연격': ['Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C'] }; startPreview([name, map[name], name === '3연격' ? 2.35 : 1.4, name === '구르기' ? 2.0 : 1.1]); },
    setCam(yaw, pitch, dist, ty){ if (yaw != null) cam.yaw = yaw; if (pitch != null) cam.pitch = pitch; if (dist != null) cam.dist = dist; if (ty != null) cam.ty = ty; },
    snapCam(){ cam.target.set(player.pos.x, cam.ty, player.pos.z); const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch); cam.pos.set(cam.target.x + Math.sin(cam.yaw) * cp * cam.dist, cam.target.y + sp * cam.dist, cam.target.z + Math.cos(cam.yaw) * cp * cam.dist); camera.position.copy(cam.pos); },
    hurt(n){ player.invuln = 0; player.hurt(n, enemies[0] ? enemies[0].pos : { x: 0, y: 0 }); },
    heal(){ player.hp = player.maxHp; player.invuln = 0; updateHpUI(); },
    moveEnemy(i, x, z, facing){ const e = enemies[i]; if (e) { e.pos.set(x, z); e.home.set(x, z); if (facing != null) e.facing = facing; } },
    sword(rot, pos){ if (rot) SWORD_ROT = rot; if (pos) SWORD_POS = pos; if (swordHolder) { if (rot) swordHolder.rotation.set(rot.x, rot.y, rot.z); if (pos) swordHolder.position.set(pos.x, pos.y, pos.z); } },
    reset(){ respawnPlayer(); enemies.forEach(e => { if (e.state === 'dead') { e.respawnT = 0.01; } }); },
    damageEnemy(i, n){ const e = enemies[i]; if (e) e.takeHit(n, { x: 0, z: -1 }, 2, false); },
    staggerEnemy(i, st){ const e = enemies[i]; if (e) { e.frozen = false; e.state = 'telegraph'; e.stateT = st == null ? 0.15 : st; e.hitDone = false; const dx = player.pos.x - e.pos.x, dz = player.pos.z - e.pos.y; const d = Math.hypot(dx, dz) || 1; e.faceTo(dx, dz, 1); e.zonePos.set(e.pos.x + dx / d * 0.9, e.pos.y + dz / d * 0.9); e.showTele(); e.play('Idle', { loop: true, ts: 2.4, restart: true }); } },
    freezeEnemy(i, v){ const e = enemies[i]; if (e) { e.frozen = !!v; if (!v && e.state === 'telegraph') { e.hideTele(); e.state = 'idle'; } } },
    menuAudio(){ Sfx.click(); },
    stats(){ return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures }; },
    _dbg(){ return { FX, camera, scene, renderer, cam, player }; },
    boneInfo(name){ if (!heroModel) return null; const b = heroModel.getObjectByName(name); if (!b) return null; b.updateWorldMatrix(true, false); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); b.matrixWorld.decompose(p, q, s); const ex = new THREE.Vector3(1, 0, 0).applyQuaternion(q), ey = new THREE.Vector3(0, 1, 0).applyQuaternion(q), ez = new THREE.Vector3(0, 0, 1).applyQuaternion(q); return { pos: p.toArray().map(v => +v.toFixed(2)), x: ex.toArray().map(v => +v.toFixed(2)), y: ey.toArray().map(v => +v.toFixed(2)), z: ez.toArray().map(v => +v.toFixed(2)) }; }
  }
};

window.addEventListener('DOMContentLoaded', boot);
if (document.readyState !== 'loading') boot();
})();
