/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.0 — 3D 월드 엔진 (타이틀 · 광장 · 카페 · 결투장) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE;
const W = D.W = {};
const TAU = Math.PI * 2;
const clamp = D.clamp;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
/* v116: 결투장 원소 아키타입 VFX(archLineFx)가 참조하는 난수 헬퍼 — 클로저 스코프에 정의 누락되던 ReferenceError(rnd is not defined) 수정 */
const rnd = (a, b) => a + Math.random() * (b - a);
/* v90(?v=90): 모바일 실전 성능 수술 — DPR 캡(모바일 1.5 · 데스크톱 2.0) · 그림자 1024 · MSAA 모바일 끔 */
const MOBILE_DEVICE = (() => { try { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (window.innerWidth || 0) < 900; } catch (e) { return (window.innerWidth || 0) < 900; } })();
/* v106: iOS Safari 자동 그래픽 등급 — 저(DPR 1.0·그림자 OFF·파티클 0.5×) / 중(1.25·512·0.8×) / 고(1.5·1024·1.0×) */
const _UA = (navigator.userAgent || '');
const IS_IOS = /iP(hone|ad|od)/.test(_UA) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
const IS_IOS_SAFARI = IS_IOS && /Safari/i.test(_UA) && !/(CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium)/i.test(_UA);
W.isIOS = IS_IOS; W.isIOSSafari = IS_IOS_SAFARI;
W.QUALITY_PRESETS = {
  low:  { dpr: 1.0,  shadow: false, shadowSize: 512,  particle: 0.5 },
  mid:  { dpr: 1.25, shadow: true,  shadowSize: 512,  particle: 0.8 },
  high: { dpr: 1.5,  shadow: true,  shadowSize: 1024, particle: 1.0 }
};
W.isMobile = MOBILE_DEVICE; W.dprCap = W.QUALITY_PRESETS.mid.dpr; W.shadowSize = W.QUALITY_PRESETS.mid.shadowSize; W.particleScale = W.QUALITY_PRESETS.mid.particle; W.particleMul = W.particleScale; W.particle = W.particleScale;

W.ASSETS = { pets: {}, furn: {}, kk: {}, vfx: {}, hero: null };
W.PORTRAITS = {};          // key -> dataURL
W.ready = false;
W.tex = {};

/* ------------------------------------------------------------------ 렌더러 */
const canvas = document.getElementById('scene');
W.canvas = canvas;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE_DEVICE, powerPreference: 'high-performance', stencil: false, depth: true });
} catch (error) {
  D.bootBlockedReason = '3D 그래픽을 시작할 수 없어요. WebGL 및 브라우저의 그래픽 가속을 확인한 후 다시 열어 주세요.';
  if (D.Front) D.Front.fail(D.bootBlockedReason);
  else { const status = document.getElementById('loadSub'); if (status) status.textContent = D.bootBlockedReason; }
  console.error('[CPL renderer]', error);
  throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, W.dprCap));
renderer.setSize(window.innerWidth, window.innerHeight, false);
W.windUniform = { value: 0 };
W.quality = 'mid'; W.qualityMode = 'auto';
W._autoTier = IS_IOS_SAFARI ? 'mid' : (MOBILE_DEVICE ? 'mid' : 'high');
function applyShadowSizeToSuns(){
  const sz = W.shadowSize;
  const list = [W.title && W.title.sun, W.field && W.field.sun, W.cafe && W.cafe.sun, W.arena && W.arena.sun].filter(Boolean);
  for (const sun of list) {
    try {
      if (sun.shadow.mapSize.x !== sz) {
        sun.shadow.mapSize.set(sz, sz);
        if (sun.shadow.map) { try { sun.shadow.map.dispose(); } catch (e) {} sun.shadow.map = null; }
        sun.shadow.needsUpdate = true;
      }
    } catch (e) {}
  }
}
W.applyShadowSize = applyShadowSizeToSuns;
/* 저/중/고 등급 프리셋 적용 — 'auto' 는 기기 자동 선택(iOS Safari·실측 FPS) */
W.setQuality = function(q){
  const mode = (q === 'low' || q === 'mid' || q === 'high' || q === 'auto') ? q : 'auto';
  W.qualityMode = mode;
  let tier;
  if (mode === 'auto') { tier = W._autoTier || 'mid'; W.startAutoFpsProbe(); }
  else tier = mode;
  const preset = W.QUALITY_PRESETS[tier] || W.QUALITY_PRESETS.mid;
  W.quality = tier;
  W.dprCap = Math.max(preset.dpr, 1.0);
  const pr = Math.min(window.devicePixelRatio || 1, preset.dpr);
  renderer.setPixelRatio(pr); renderer.setSize(window.innerWidth, window.innerHeight, false);
  const sh = preset.shadow; if (renderer.shadowMap.enabled !== sh) { renderer.shadowMap.enabled = sh; W._shadowDirty = true; }
  if (W.shadowSize !== preset.shadowSize) { W.shadowSize = preset.shadowSize; applyShadowSizeToSuns(); }
  W.particleScale = preset.particle; W.particleMul = preset.particle; W.particle = preset.particle;
  return { mode: mode, tier: tier, pr: pr, shadow: sh, shadowSize: preset.shadowSize, particle: preset.particle };
};
/* v106: 첫 2초 실측 FPS 로 자동 등급 결정 — <42 저 · 42~53 중 · ≥54 고(iOS Safari 는 중 상한 유지 = 발열 보호) */
W.startAutoFpsProbe = function(){
  if (W._fpsProbe) return;
  const st = W._fpsProbe = { t0: 0, n: 0, done: false };
  const tick = (ts) => {
    if (st.done) return;
    if (document.hidden) { st.t0 = 0; st.n = 0; requestAnimationFrame(tick); return; }
    if (!st.t0) st.t0 = ts;
    st.n++;
    const el = ts - st.t0;
    if (el >= 2000) {
      st.done = true;
      const fps = st.n / (el / 1000);
      W.autoFps = +fps.toFixed(1);
      let tier;
      if (fps < 42) tier = 'low';
      else if (fps < 54) tier = 'mid';
      else tier = IS_IOS_SAFARI ? 'mid' : 'high';
      W._autoTier = tier;
      if (W.qualityMode === 'auto') W.setQuality('auto');
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = MOBILE_DEVICE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
/* v175 병렬5: 모바일은 생성 시점부터 shadowMap.autoUpdate=false — DRS shadowThrottle 이 100~250ms 주기 needsUpdate 1회성 갱신만 수행(매 프레임 shadow pass 0) */
if (MOBILE_DEVICE) renderer.shadowMap.autoUpdate = false;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.00; /* v81(#43338): +15% 화사하게 — ACESFilmic 톤 유지 */
W.renderer = renderer;

/* ------------------------------------------------------------------ 절차적 텍스처 */
function canvasTex(w, h, draw, repeat, srgb){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb !== false) t.encoding = THREE.sRGBEncoding;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 4;
  return t;
}
W.tex.grass = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#6db84e'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) {
    const r = Math.random();
    x.strokeStyle = r < 0.35 ? 'rgba(70,140,50,.55)' : r < 0.7 ? 'rgba(140,204,94,.55)' : 'rgba(52,110,42,.4)';
    x.lineWidth = 1 + Math.random() * 1.3;
    const px = Math.random() * w, py = Math.random() * h, ln = 3 + Math.random() * 5, a = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * ln, py + Math.sin(a) * ln); x.stroke();
  }
  for (let i = 0; i < 50; i++) {
    x.fillStyle = Math.random() < 0.5 ? 'rgba(255,240,150,.55)' : 'rgba(255,255,240,.5)';
    x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.4, 0, TAU); x.fill();
  }
}, [26, 26]);
W.tex.cobble = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#a8916a'; x.fillRect(0, 0, w, h);
  const cols = 4, rows = 4, cw = w / cols, ch = h / rows;
  const pal = ['#d8c293', '#cdb582', '#c4aa76', '#dcc89b', '#bda16c'];
  /* v58(#51478): 가장자리 타일이 잘려 반복 경계(광장 중앙)에 굽은 줄무늬가 생기던 문제 — ±w/±h 복사본까지 그려 이음매 없이 타일링 */
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ox = (r % 2 ? cw * 0.5 : 0), jx = (Math.random() - 0.5) * 4, jy = (Math.random() - 0.5) * 4;
    x.fillStyle = pal[(Math.random() * pal.length) | 0];
    const px = c * cw + ox + jx, py = r * ch + jy, rw = cw - 5, rh = ch - 5, rr = 8;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      if (px + dx > w || px + dx + rw < 0 || py + dy > h || py + dy + rh < 0) continue;
      x.beginPath(); x.roundRect(px + dx, py + dy, rw, rh, rr); x.fill();
      x.strokeStyle = 'rgba(120,96,60,.5)'; x.lineWidth = 2.5; x.stroke();
    }
  }
}, [6, 6]);
W.tex.plank = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#a8693b'; x.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const base = ['#b47a48', '#a76c3c', '#bb8252', '#9d6435'][r % 4];
    x.fillStyle = base; x.fillRect(0, r * rh, w, rh - 2);
    x.fillStyle = 'rgba(110,66,34,.45)'; x.fillRect(0, r * rh + rh - 2, w, 2);
    const split = (r * 53 + 90) % w; x.fillStyle = 'rgba(110,66,34,.35)'; x.fillRect(split, r * rh, 2, rh - 2);
    for (let i = 0; i < 12; i++) { x.strokeStyle = 'rgba(110,66,34,.16)'; x.lineWidth = 1; x.beginPath(); const yy = r * rh + 4 + Math.random() * (rh - 8); x.moveTo(Math.random() * w, yy); x.lineTo(Math.random() * w, yy); x.stroke(); }
  }
}, [4, 3]);
W.tex.wall = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#ddc199'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(196,170,130,.42)'; x.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 30, 2); }
  x.fillStyle = '#d2b586'; x.fillRect(0, h - 34, w, 34);
  x.fillStyle = 'rgba(160,126,84,.5)'; x.fillRect(0, h - 36, w, 4);
}, [3, 1.4]);
W.tex.sand = canvasTex(128, 128, (x, w, h) => {
  x.fillStyle = '#e4cd9c'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 400; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(210,186,134,.5)' : 'rgba(255,248,224,.55)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
}, [8, 8]);
/* v89: 서리 설원 눈 바닥 텍스처 — 밝은 눈 + 반짝이 결정 */
W.tex.snow = canvasTex(256, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f8fdff'); g.addColorStop(0.55, '#ecf7ff'); g.addColorStop(1, '#d8ecfb');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 220; i++) { const px = Math.random() * w, py = Math.random() * h, r = 1 + Math.random() * 3.4; const gr = x.createRadialGradient(px, py, 0.2, px, py, r * 2.2); gr.addColorStop(0, 'rgba(255,255,255,.92)'); gr.addColorStop(1, 'rgba(206,232,252,0)'); x.fillStyle = gr; x.beginPath(); x.arc(px, py, r * 2.2, 0, TAU); x.fill(); }
  for (let i = 0; i < 34; i++) { const px = Math.random() * w, py = Math.random() * h, r = 10 + Math.random() * 22; const gr = x.createRadialGradient(px, py, 1, px, py, r); gr.addColorStop(0, 'rgba(178,220,250,.42)'); gr.addColorStop(1, 'rgba(178,220,250,0)'); x.fillStyle = gr; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
}, [4, 4]);
W.tex.sky = canvasTex(64, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5fb6f2'); g.addColorStop(0.45, '#9ad8ff'); g.addColorStop(0.72, '#d9f1ff'); g.addColorStop(1, '#fff2d6');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});

/* ------------------------------------------------------------------ PMREM 환경맵 (Unispawn 절차적 IBL) */
(function buildEnv(){
  try {
    const pm = new THREE.PMREMGenerator(renderer);
    const es = new THREE.Scene();
    const g = canvasTex(64, 128, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#5f9fd0'); gr.addColorStop(0.5, '#a8cfe6'); gr.addColorStop(0.55, '#96b98a'); gr.addColorStop(1, '#4a7a42');
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ map: g, side: THREE.BackSide }));
    es.add(dome);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }));
    sun.position.set(-7, 9, 5); es.add(sun);
    const warm = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
    warm.position.set(8, 3, -6); es.add(warm);
    const envTex = pm.fromScene(es, 0.04).texture;
    W.envTex = envTex;
    pm.dispose();
  } catch (e) { W.envTex = null; }
})();

/* ------------------------------------------------------------------ 스카이 돔 */
function makeSky(colors){
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(colors[0]) }, mid: { value: new THREE.Color(colors[1]) }, bot: { value: new THREE.Color(colors[2]) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h,0.0,1.0), 0.6)) : mix(mid, bot, pow(clamp(-h,0.0,1.0), 0.5)); gl_FragColor = vec4(c, 1.0); }'
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 16), mat);
  m.name = 'sky'; return m;
}

/* ------------------------------------------------------------------ 로딩 */
function loadGLB(loader, url){
  return new Promise((res, rej) => loader.load(url, g => res(g), undefined, e => rej(e)));
}
function parseGLB(loader, b64){
  return new Promise((res, rej) => {
    try {
      const bin = atob(b64); const len = bin.length; const buf = new Uint8Array(len);
      for (let i = 0; i < len; i++) buf[i] = bin.charCodeAt(i);
      loader.parse(buf.buffer, '', g => res(g), e => rej(e));
    } catch (e) { rej(e); }
  });
}

W.loadAll = function(onProgress){
  const loader = new THREE.GLTFLoader();
  const jobs = [];
  /* v121: Quaternius Ultimate Monsters (CC0 1.0) 50종 *_lite.glb 일괄 로드 — 본게임 펫 30종 + 모든 몹/보스 공용
     (기존 assets/pets/*.glb 네모 동물 · 공룡 · 해골 4종 · 인물형 7클래스 · 해양 6종 로드 제거) */
  if (W.monLoadJobs) W.monLoadJobs(loader, jobs);
  W.ASSETS.dinos = {}; W.ASSETS.skeletons = {}; W.ASSETS.foes = {}; W.ASSETS.skeleton = null;
  /* 주인공(내 캐릭터) 5클래스 + 성문 — 사람/기사 모습 그대로 유지 (v121 교체 대상 아님) */
  W.ASSETS.heroes = {};
  [['knight', 'assets/heroes/knight.glb'], ['barbarian', 'assets/heroes/barbarian.glb'], ['mage', 'assets/heroes/mage.glb'], ['rogue', 'assets/heroes/rogue_hooded.glb'], ['ranger', 'assets/heroes/rogue.glb']].forEach(([cls, file]) => jobs.push({ label: 'hero ' + cls, run: () => loadGLB(loader, file).then(g => { W.ASSETS.heroes[cls] = g; if (cls === 'knight') W.ASSETS.hero = g; }) }));
  jobs.push({ label: 'arch', run: () => loadGLB(loader, 'assets/hall/arch_gate.glb').then(g => { W.ASSETS.arch = g; }) });
  // KayKit 소품 (kk-pack.js base64) — 무대 소품만
  const KK_NEED = ['building_tavern_green', 'building_windmill_green', 'building_castle_green', 'building_market_green', 'tree_single_a', 'hills_a_trees', 'column', 'pillar', 'banner_red', 'barrel_large', 'crate_a_big', 'torch_lit', 'torch_mounted', 'flag_green', 'sack', 'chest_gold', 'bush', /* v9.9 던전 소품 */ 'crates_stacked', 'pillar_decorated', 'rubble_large', 'candle_lit', 'weaponrack', /* v58(#43338 · #43340): 풍경 소품 — 수레·천막·우물·제재소·상자 */ 'wheelbarrow', 'tent', 'building_well_green', 'building_lumbermill_green', 'chest'];
  KK_NEED.forEach(n => {
    if (window.GLB_DATA && window.GLB_DATA['kk/' + n]) jobs.push({ label: 'kk ' + n, run: () => parseGLB(loader, window.GLB_DATA['kk/' + n]).then(g => { W.ASSETS.kk[n] = g; }) });
  });
  // VFX 텍스처
  const tl = new THREE.TextureLoader();
  const vfxList = ['star_01', 'spark_01', 'circle_03', 'smoke_03', 'flame_02', 'light_01', 'magic_01', 'star_06', 'star_08', 'spark_04', 'twirl_01'];
  vfxList.forEach(n => jobs.push({ label: 'vfx ' + n, run: () => new Promise(res => { tl.load('assets/vfx/kenney/' + n + '.webp', t => { t.encoding = THREE.sRGBEncoding; W.ASSETS.vfx[n] = t; res(); }, undefined, () => res()); }) }));

  let done = 0; const total = jobs.length;
  return Promise.all(jobs.map(j => j.run().then(() => { done++; if (onProgress) onProgress(done / total); }, e => { console.warn('[CPL] load failed', j.label, e && e.message); done++; if (onProgress) onProgress(done / total); }))).then(() => { if (W.monAliasPets) W.monAliasPets(); return true; });
};

/* ------------------------------------------------------------------ 펫 모델 팩토리 (v9.1 FSM: idle·walk·run·attack·hurt·cheer·flee·sleep) */
W.FSM_STATES = ['idle', 'walk', 'run', 'attack', 'hurt', 'cheer', 'flee', 'sleep'];
W.makePet = function(key, opt){
  opt = opt || {};
  const _def0 = D.PETS[key];
  /* v121: Quaternius Ultimate Monsters — 펫 30종 전면 교체 (ID 유지 · 모델만 blob/flying 몬스터) */
  if (_def0 && _def0.mon && W.makePetMonster) return W.makePetMonster(key, opt);
  const g = W.ASSETS.pets[key]; const def = D.PETS[key];
  if (!g || !def) return null;
  const rar = D.RARITY[def.rarity];
  const model = THREE.SkeletonUtils.clone(g.scene);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  /* v110: 공룡 6종(GL 스킨드 메시)은 바인드 박스가 실제 본 포즈 크기와 달라 makePet 높이 정규화가 2~20m 로 폭주하던 문제 완치 —
     본 포즈로 정점을 실제 스키닝해 경계를 실측(velociraptor 2.02 · triceratops 2.86 · stegosaurus 3.50 · parasaurolophus 1.92 · trex 4.89 · apatosaurus 3.67) */
  if (def && def.dino) {
    try {
      let hasSkin = false; model.traverse(o => { if (o.isSkinnedMesh) hasSkin = true; });
      if (hasSkin) {
        const tmin = [Infinity, Infinity, Infinity], tmax = [-Infinity, -Infinity, -Infinity]; const tv = new THREE.Vector3();
        model.traverse(o => {
          if (!o.isMesh) return;
          if (o.isSkinnedMesh) { try { o.skeleton && o.skeleton.update && o.skeleton.update(); } catch (e) {} }
          const pos = o.geometry && o.geometry.attributes && o.geometry.attributes.position; if (!pos) return;
          const step = Math.max(1, Math.floor(pos.count / 300));
          for (let i = 0; i < pos.count; i += step) {
            tv.fromBufferAttribute(pos, i);
            if (o.isSkinnedMesh) { if (o.applyBoneTransform) o.applyBoneTransform(i, tv); else if (o.boneTransform) o.boneTransform(i, tv); }
            tv.applyMatrix4(o.matrixWorld);
            if (tv.x < tmin[0]) tmin[0] = tv.x; if (tv.y < tmin[1]) tmin[1] = tv.y; if (tv.z < tmin[2]) tmin[2] = tv.z;
            if (tv.x > tmax[0]) tmax[0] = tv.x; if (tv.y > tmax[1]) tmax[1] = tv.y; if (tv.z > tmax[2]) tmax[2] = tv.z;
          }
        });
        if (isFinite(tmin[1]) && tmax[1] > tmin[1] + 0.001) { box.min.set(tmin[0], tmin[1], tmin[2]); box.max.set(tmax[0], tmax[1], tmax[2]); }
      }
    } catch (e) {}
  }
  const rawH = Math.max(0.01, box.max.y - box.min.y);
  const targetH = (opt.height || 0.80) * (opt.rarityScale != null ? opt.rarityScale : rar.scale) * (opt.scale || 1);
  const s = targetH / rawH;
  model.scale.setScalar(s);
  model.position.y = -box.min.y * s;
  const mats = [];
  model.traverse(o => {
    if (o.isMesh || o.isSkinnedMesh) {
      o.castShadow = opt.shadow !== false; o.receiveShadow = true; o.frustumCulled = false;
      if (o.material) {
        let mm = o.material.clone();
        mm.userData = mm.userData || {};
        if (mm.roughness != null) mm.roughness = Math.max(0.42, Math.min(0.85, mm.roughness));
        if (mm.envMapIntensity != null) mm.envMapIntensity = 0.68;
        if (mm.map) mm.map = W._aniso(mm.map, 4);
        if (W.toonifyMat) mm = W.toonifyMat(mm);   /* v58: 원본 PBR(툰 OFF) */
        o.material = mm; mats.push(mm);
      }
    }
  });
  const mixer = new THREE.AnimationMixer(model);
  const byName = {}; (g.animations || []).forEach(c => { byName[c.name] = c; });
  const find = (re) => { for (const n in byName) if (re.test(n)) return byName[n]; return null; };
  const cIdle = find(/^idle$/i) || (g.animations || [])[0];
  const cWalk = find(/^walk$/i) || find(/walk/i);
  const cRun = find(/^run$/i) || find(/run/i);
  const cEat = find(/^eat$/i) || find(/eat/i);
  const cDance = find(/dance/i); const cPos = find(/gesture-positive|positive/i); const cNeg = find(/gesture-negative|negative/i);
  const CLIP = { idle: cIdle, walk: cWalk || cIdle, run: cRun || cWalk || cIdle, eat: cEat || cIdle, attack: cPos || cRun || cIdle, hurt: cNeg || cIdle, cheer: cPos || cDance || cIdle, flee: cRun || cWalk || cIdle, sleep: cIdle, dance: cDance || cPos || cIdle };
  const actions = {};
  Object.keys(CLIP).forEach(k => { if (CLIP[k] && !actions[k]) actions[k] = mixer.clipAction(CLIP[k]); });
  if (actions.idle) actions.idle.play();
  const group = new THREE.Group(); group.add(model);
  const api = {
    key, def, group, model, mixer, actions, height: targetH, scale: s, mats, rawH, uri: !!opt.noFsm,
    bounds: { w: (box.max.x - box.min.x) * s, h: (box.max.y - box.min.y) * s, d: (box.max.z - box.min.z) * s, cx: ((box.min.x + box.max.x) / 2) * s, cz: ((box.min.z + box.max.z) / 2) * s, minY: box.min.y * s },
    cur: 'idle', state: 'idle', prevState: 'idle', stateT: 0, flashT: 0, flashColor: 0xffffff, fidgetT: 2 + Math.random() * 4, fidget: 0,
    _onFinished: null,
    /* low-level clip play with phase-synced crossFadeFrom */
    play(name, opt2){
      if (!actions[name]) name = 'idle';
      const a = actions[name]; if (!a) return;
      opt2 = opt2 || {};
      if (api.cur === name && !opt2.restart && a.isRunning()) { if (opt2.timeScale) a.timeScale = opt2.timeScale; return; }
      const prev = actions[api.cur];
      const once = !!opt2.once;
      a.enabled = true; a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = once;
      a.timeScale = opt2.timeScale != null ? opt2.timeScale : 1;
      if (prev && prev !== a && prev.isRunning()) {
        a.reset();
        const nd = a.getClip().duration, pd = prev.getClip().duration;
        if (nd > 0 && pd > 0) a.time = Math.min(nd, prev.time * (nd / pd)); // 위상 동기화
        a.play(); try { a.crossFadeFrom(prev, opt2.fade || 0.16, false); } catch (e) {}
      } else { a.reset(); a.play(); }
      api.cur = name;
    },
    /* FSM 상태 전이 */
    setState(name, opt2){
      if (!actions[name] && name !== 'sleep') name = 'idle';
      opt2 = opt2 || {};
      if (api.state === name && !opt2.restart) return;
      api.prevState = api.state; api.state = name; api.stateT = 0;
      const once = name === 'attack' || name === 'hurt' || name === 'cheer';
      api.play(actions[name] ? name : 'idle', { once, restart: true, timeScale: opt2.timeScale, fade: opt2.fade });
    },
    update(dt){
      if (mixer) mixer.update(dt);
      if (api.uri) return;
      api.stateT += dt;
      if ((api.state === 'attack' || api.state === 'hurt' || api.state === 'cheer') && api.stateT > 0.62) api.setState('idle');
      if (api.state === 'idle') {
        api.fidgetT -= dt;
        if (api.fidgetT <= 0) { api.fidgetT = 4 + Math.random() * 5; api.fidget = 1.0; api.play(Math.random() < 0.5 ? 'dance' : 'cheer', { once: true, restart: true, fade: 0.2 }); }
        if (api.fidget > 0) { api.fidget -= dt; if (api.fidget <= 0 && api.state === 'idle') api.play('idle', { restart: true }); }
      }
    },
    dispose(){ try { if (api._onFinished) mixer.removeEventListener('finished', api._onFinished); } catch (e) {} try { mixer && mixer.stopAllAction(); } catch (e) {} try { group.traverse(o => { if (o.geometry && o.userData && o.userData._ownGeo) o.geometry.dispose(); }); } catch (e) {} }
  };
  api._onFinished = (e) => { if (api.state === 'attack' || api.state === 'hurt' || api.state === 'cheer') api.setState('idle'); };
  try { mixer.addEventListener('finished', api._onFinished); } catch (e) {}
  return api;
};

/* 부드러운 발밑 접지 그림자 (타이틀·무대용) */
W.shadowTex = (function(){
  try {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 6, 64, 64, 62);
    gr.addColorStop(0, 'rgba(24,32,44,0.48)'); gr.addColorStop(0.55, 'rgba(24,32,44,0.22)'); gr.addColorStop(1, 'rgba(24,32,44,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); return t;
  } catch (e) { return null; }
})();
W._geoCache = W._geoCache || {}; W._matCache = W._matCache || {};
function sharedGeo(k, fn){ return W._geoCache[k] || (W._geoCache[k] = fn()); }
function sharedMat(k, fn){ return W._matCache[k] || (W._matCache[k] = fn()); }

/* ================================================================== v58(#43338 · #43340): KayKit 원본 MeshStandardMaterial(PBR) 사용
   — v46 의 3단계 MeshToonMaterial 덮어쓰기를 메인 필드·히어로·소품·펫 전부에서 끈다. bumpMap 등 절차 노이즈 없음. */
W.PBR_RESTORED = true;
W.toonGrad = function(){
  if (W._toonGrad) return W._toonGrad;
  try {
    const data = new Uint8Array([22, 22, 22, 255, 96, 96, 96, 255, 196, 196, 196, 255]);
    const t = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    W._toonGrad = t; return t;
  } catch (e) { return null; }
};
W.toonifyMat = function(m, opt){
  /* v58: 툰 변환 OFF — 원본 PBR 재질을 그대로 사용한다 */
  return m;
};
W.toonifyScene = function(root){
  /* v58: 툰 일괄 변환 OFF */
  return 0;
};
W._aniso = function(map, n){
  try { if (map && map.isTexture) { const mx = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4; map.anisotropy = Math.min(n || 4, mx || 4); } } catch (e) {}
  return map;
};
W.addContactShadow = function(pet, radius, opacity){
  if (!W.shadowTex) return null;
  const r = radius || Math.max(0.32, pet.height * 0.46);
  const rk = Math.round(r * 100) / 100; const op = opacity != null ? opacity : 0.85;
  const m = new THREE.Mesh(sharedGeo('csh:' + rk, () => new THREE.PlaneGeometry(r * 2.3, r * 1.9)), sharedMat('cshm:' + op, () => new THREE.MeshBasicMaterial({ map: W.shadowTex, transparent: true, opacity: op, depthWrite: false })));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.name = 'contact_shadow';
  pet.group.add(m); return m;
};

/* 오라 링 · 글로우 · 왕관 (희귀도/진화 표현) */
W.addPetDecor = function(pet, rarity, aura){
  const g = pet.group; const H = pet.height;
  const glowTex = W.ASSETS.vfx.light_01 || W.ASSETS.vfx.circle_03;
  const sparkTex = W.ASSETS.vfx.spark_01 || glowTex;
  const mkRing = (r0, r1, color, op, y) => {
    const ring = new THREE.Mesh(sharedGeo('ring:' + r0 + '|' + r1, () => new THREE.RingGeometry(r0, r1, 30)), sharedMat('ringm:' + color + '|' + op, () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })));
    ring.rotation.x = -Math.PI / 2; ring.position.y = y || 0.045; g.add(ring); return ring;
  };
  const mkGlow = (color, op, scale) => {
    /* v165: 빌보드 Sprite → 로우폴리 3D 발광 오브(공유 지오메트리 + 색|투명도 캐시 재질) */
    const m = W.fx3dGlow(0, H * 0.5, 0, color, H * scale, op);
    g.add(m); return m;
  };
  const mkSpark = (color, size) => { const m = W.fx3dSpark(color, size); g.add(m); out.sparks.push(m); return m; };
  const out = { ring: null, glow: null, crown: null, sparks: [], auraRing: null, auraGlow: null };
  // 희귀도 차별화
  if (rarity === 'uncommon') out.ring = mkRing(0.30, 0.38, 0x7fe08a, 0.5);
  else if (rarity === 'rare') { out.ring = mkRing(0.32, 0.42, 0x6fb0ff, 0.62); out.crown = W.makeCrown(pet); g.add(out.crown); for (let i = 0; i < 2; i++) mkSpark(0xbfe0ff, 0.2); }
  else if (rarity === 'legendary') { out.ring = mkRing(0.36, 0.50, 0xffd45e, 0.8); out.glow = mkGlow(0xffd45e, 0.14, 1.6); out.crown = W.makeCrown(pet); g.add(out.crown); }
  else if (rarity === 'mythic') { out.ring = mkRing(0.40, 0.58, 0xff8ad0, 0.84); out.glow = mkGlow(0xff9ad8, 0.15, 1.7); out.crown = W.makeCrown(pet); g.add(out.crown); for (let i = 0; i < 3; i++) mkSpark(0xfff2b8, 0.22); }
  // 진화 오라 (불꽃/달빛/황금)
  const au = D.AURA[aura || 'none'];
  if (au.tier > 0) {
    out.auraRing = mkRing(0.42 + au.tier * 0.04, 0.54 + au.tier * 0.05, au.color, 0.8, 0.07 + au.tier * 0.015);
    out.auraGlow = mkGlow(au.color, 0.12 + au.tier * 0.02, 1.5 + au.tier * 0.12);
    for (let i = 0; i < 1 + au.tier; i++) mkSpark(au.color, 0.18);
  }
  pet.decor = out; pet.rarity = rarity; pet.aura = aura || 'none';
  return out;
};
W.makeCrown = function(pet){
  const H = pet.height; const rs = clamp(H / 0.92, 0.35, 1.1);
  const grp = new THREE.Group(); grp.name = 'cube_crown';
  const rk = Math.round(rs * 100) / 100;
  const mat = sharedMat('crownm', () => new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.85, roughness: 0.22, emissive: 0x8a5a00, emissiveIntensity: 0.45 }));
  const band = new THREE.Mesh(sharedGeo('crownB:' + rk, () => new THREE.CylinderGeometry(0.12 * rs, 0.135 * rs, 0.065 * rs, 10)), mat); band.position.y = H + 0.015; grp.add(band);
  const coneG = sharedGeo('crownC:' + rk, () => new THREE.ConeGeometry(0.032 * rs, 0.1 * rs, 4));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; const c = new THREE.Mesh(coneG, mat); c.position.set(Math.cos(a) * 0.1 * rs, H + 0.09 * rs, Math.sin(a) * 0.1 * rs); grp.add(c); }
  grp.children.forEach(c => { c.castShadow = true; });
  return grp;
};
W.spinPetDecor = function(pet, t){
  const d = pet.decor; if (!d) return;
  if (d.ring) d.ring.rotation.z = t * 0.8;
  if (d.auraRing) { d.auraRing.rotation.z = -t * 1.4; d.auraRing.material.opacity = 0.62 + 0.24 * Math.sin(t * 4); }
  if (d.auraGlow) d.auraGlow.material.opacity = 0.3 + 0.12 * Math.sin(t * 3.2);
  for (let i = 0; i < d.sparks.length; i++) { const sp = d.sparks[i]; const a = t * 1.6 + i * 2.1; const rr = 0.34 + 0.08 * i; sp.position.set(Math.cos(a) * rr, pet.height * (0.45 + 0.14 * Math.sin(t * 2 + i)), Math.sin(a) * rr); }
};

/* ------------------------------------------------------------------ 포트레이트 렌더러 (실제 3D 스냅샷) */
let _pr = null, _prScene = null, _prCam = null;
function initPortraitRig(){
  if (_pr) return;
  const c = document.createElement('canvas'); c.width = 192; c.height = 192;
  /* v144: 모바일 TBDR(Adreno/Mali) 최적화를 막는 preserveDrawingBuffer 제거 — 캡처(readPixels/toDataURL)는 render 직후 같은 태스크에서 동기 수행 */
  /* v172 병렬 5 (#71271): 모바일 antialias OFF(MSAA 백버퍼 절감) · 데스크톱만 antialias 유지 */
  _pr = new THREE.WebGLRenderer({ canvas: c, antialias: !MOBILE_DEVICE, alpha: true, preserveDrawingBuffer: false });
  _pr.setPixelRatio(1); _pr.setSize(192, 192, false);
  _pr.outputEncoding = THREE.sRGBEncoding; _pr.toneMapping = THREE.ACESFilmicToneMapping; _pr.toneMappingExposure = 1.1;
  _prScene = new THREE.Scene();
  if (W.envTex) _prScene.environment = W.envTex;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9fd0a8, 0.95); _prScene.add(hemi);
  const dir = new THREE.DirectionalLight(0xfff2d8, 1.25); dir.position.set(2.5, 4, 3.5); _prScene.add(dir);
  const rim = new THREE.DirectionalLight(0x9fd8ff, 0.5); rim.position.set(-3, 2, -3); _prScene.add(rim);
  _prCam = new THREE.PerspectiveCamera(26, 1, 0.05, 30);
}
/* v172 병렬 5 (#71271): 포트레이트 베이킹이 끝나면 보조 WebGL 컨텍스트를 즉시 해제 — 상시 살아 있는 컨텍스트 수 최소화(모바일 GPU 메모리) */
W.releasePortraitRig = function(){
  try { if (_pr) { _pr.dispose(); try { _pr.forceContextLoss(); } catch (e) {} } } catch (e) {}
  _pr = null; _prScene = null; _prCam = null;
  return true;
};
W.renderPortrait = function(key){
  if (W.PORTRAITS[key]) return W.PORTRAITS[key];
  initPortraitRig();
  const pet = W.makePet(key, { height: 1.0, rarityScale: 1, shadow: false });
  if (!pet) return null;
  // 왕관은 스냅샷에서도 살짝 (레어 이상)
  const def = D.PETS[key];
  if (def.rarity === 'rare' || def.rarity === 'legendary' || def.rarity === 'mythic') { try { pet.group.add(W.makeCrown(pet)); } catch (e) {} }
  pet.group.rotation.y = -0.35;
  _prScene.add(pet.group);
  const h = 1.0;
  /* v121: 몬스터 펫(비행형 부양·넓은 날개)도 잘리지 않게 실측 bounds 로 프레이밍 (일반 펫은 기존과 동일 0..1m) */
  const _b = pet.bounds || { w: 1, h: 1, d: 1, minY: 0 };
  const _cy = _b.minY + _b.h * 0.50;
  const _span = Math.max(_b.h, (_b.w || 0) * 0.82, (_b.d || 0) * 0.82, 0.9);
  const _dist = _span * 2.45;
  _prCam.position.set(_span * 0.16, _cy + _span * 0.12, _dist); _prCam.lookAt(0, _cy, 0);
  _pr.render(_prScene, _prCam);
  /* v76(#50174): 실기기 WebGL 지연/실패로 빈·백지 포트레이트가 캐시되지 않게 보장 */
  try {
    const _gl = _pr.getContext(); const _w = _pr.domElement.width, _h = _pr.domElement.height;
    if (_gl && _w > 0 && _h > 0) {
      const _px = new Uint8Array(_w * _h * 4); _gl.readPixels(0, 0, _w, _h, _gl.RGBA, _gl.UNSIGNED_BYTE, _px);
      let _solid = 0, _col = 0;
      for (let i = 0; i < _px.length; i += 4) { const a = _px[i + 3]; if (a > 24) { _solid++; if (a > 40 && (_px[i] < 236 || _px[i + 1] < 236 || _px[i + 2] < 236)) _col++; } }
      if (_solid < 6 || _col < 6) { _prScene.remove(pet.group); pet.dispose(); return null; }
    }
  } catch (e) {}
  let url = null;
  try { url = _pr.domElement.toDataURL('image/png'); } catch (e) {}
  _prScene.remove(pet.group);
  pet.dispose();
  if (url) W.PORTRAITS[key] = url;
  return url;
};
W.renderAllPortraits = function(){
  try {
    D.PET_KEYS.forEach(k => { try { W.renderPortrait(k); } catch (e) { console.warn('[CPL] portrait', k, e); } });
  } finally { try { W.releasePortraitRig(); } catch (e) {} }   /* v172 병렬 5 (#71271): 일괄 베이킹 후 보조 컨텍스트 해제 */
};
W.portrait = function(key){ return W.PORTRAITS[key] || W.renderPortrait(key) || ''; };

/* ------------------------------------------------------------------ 소품 배치 헬퍼 */
W.cloneGltf = function(gltf, opt){
  opt = opt || {};
  const m = THREE.SkeletonUtils.clone(gltf.scene);
  m.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(m);
  const sz = new THREE.Vector3(); box.getSize(sz);
  let s = opt.scale || 1;
  if (opt.h) s = opt.h / Math.max(0.01, sz.y);
  else if (opt.w) s = opt.w / Math.max(0.01, Math.max(sz.x, sz.z));
  m.scale.setScalar(s);
  const box2 = new THREE.Box3().setFromObject(m);
  m.position.y = -(box2.min.y);
  if (opt.center) { m.position.x = -(box2.min.x + box2.max.x) / 2; m.position.z = -(box2.min.z + box2.max.z) / 2; }
  if (opt.ry) m.rotation.y = opt.ry;
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = opt.shadow !== false; o.receiveShadow = opt.receive !== false; o.frustumCulled = false; if (o.material) { let mm = o.material.clone(); mm.userData = mm.userData || {}; if (mm.envMapIntensity != null) mm.envMapIntensity = 0.5; if (mm.map) mm.map = W._aniso(mm.map, 4); if (W.toonifyMat && opt.toon !== false) mm = W.toonifyMat(mm); o.material = mm; } } });
  return { model: m, height: sz.y * s, size: sz.clone().multiplyScalar(s) };
};


/* 그림자 맵 수동 갱신 (gate 4: static shadowMap.autoUpdate=false + 주기적 needsUpdate)
   v149: low/ultra·지속 저FPS(W.lowFps) 에서는 0.11s → 0.25s(4Hz)로 절감 */
W.tickShadow = function(light, dt){
  if (!light || !light.shadow) return;
  const _iv = (W.quality === 'low' || W.quality === 'ultra' || W.lowFps === true) ? 0.25 : 0.11;
  light.userData._st = (light.userData._st || 0) + dt;
  if (light.userData._st > _iv) { light.userData._st = 0; try { light.shadow.needsUpdate = true; } catch (e) {} }
  if (W._shadowDirty) { W._shadowDirty = false; try { light.shadow.needsUpdate = true; } catch (e) {} }
};

/* v171(44579) 그림자 텍셀 스내핑 — 히어로를 따라 매 프레임 이동하는 태양/그림자 카메라를 그림자 텍셀 격자에 고정한다.
   이동식 그림자 카메라가 텍셀 중간에 놓이면 재렌더(모바일 10Hz)마다 텍셀 경계가 밀려 그림자 테두리가 지글지글 
   깜빡인다(shadow swimming). 태양 방향은 그대로 두고 목표점만 접선 평면(빛의 right/up) 위에서 텍셀 단위로 스냅한다. */
function _shadowSnapPoint(px, pz, ox, oy, oz, extent, mapSize){
  const len = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
  const dx = ox / len, dy = oy / len, dz = oz / len;          /* target → light (그림자 카메라의 +Z) */
  let rx = dz, rz = -dx;                                      /* right = normalize(cross(up, d)) */
  const rl = Math.sqrt(rx * rx + rz * rz) || 1; rx /= rl; rz /= rl;
  const ux = dy * rz, uy = dz * rx - dx * rz, uz = -dy * rx;  /* up' = cross(d, right) — 정규직교 */
  const texel = (extent * 2) / Math.max(1, mapSize || 1);
  if (!(texel > 0) || !isFinite(texel)) return [px, 0, pz];
  const a = px * rx + pz * rz, b = px * ux + pz * uz;
  const da = Math.round(a / texel) * texel - a, db = Math.round(b / texel) * texel - b;
  let nx = px + da * rx + db * ux, ny = db * uy, nz = pz + da * rz + db * uz;
  /* 스냅점을 다시 넣어도 변하지 않게(y=0 복원) 빛 축(d) 방향으로 밀어 y 만 0 으로 되돌린다 — d⊥r·u 이므로 a·b 는 그대로(멱등) */
  if (Math.abs(dy) > 1e-4) { const ky = ny / dy; nx -= ky * dx; nz -= ky * dz; ny = 0; }
  return [nx, ny, nz];
}
W._shadowSnapPoint = _shadowSnapPoint;
W.snapShadowTarget = function(sun, px, pz, ox, oy, oz){
  if (!sun || !sun.shadow) return null;
  const sc = sun.shadow.camera || {};
  const extent = Math.max(Math.abs((sc.right || 20) - (sc.left || -20)), Math.abs((sc.top || 20) - (sc.bottom || -20))) * 0.5 || 20;
  const mapSize = (sun.shadow.mapSize && sun.shadow.mapSize.x) || W.shadowSize || 1024;
  const p = _shadowSnapPoint(+px || 0, +pz || 0, ox, oy, oz, extent, mapSize);
  sun.position.set(p[0] + ox, p[1] + oy, p[2] + oz);
  if (sun.target) { sun.target.position.set(p[0], p[1], p[2]); sun.target.updateMatrixWorld(); }
  return p;
};

/* ================================================================== v165 — 필드·결투장·카페 잔여 2D Sprite 소탕 (3D 로우폴리 + LowPolyVFX)
   ?v=163 실기기: "2d 이펙트 다 걷어 낸다면서ㅠ 게임들 느려". v164 몬스터 웨이브! Sprite 0 에 이어
   필드(petland-world.js) 의 글로우·불꽃·별가루 빌보드와 fx.burst 스프라이트 풀 호출을 로우폴리 3D + LowPolyVFX 로 교체한다.
   · 지상 픽업 아이콘(petland-v101.js food-*) 등 의미상 필요한 아이콘만 유지 — 이 파일의 빌보드는 전부 연출용이라 0개
   · 글로우/불꽃 = 공유 지오메트리(다면체 구 · 원뿔) + 색|투명도 캐시 재질의 3D 발광 메시 (빌보드 제거 · 반투명 오버드로↓)
   · 파티클 버스트 = LowPolyVFX.sparks/smoke (InstancedMesh) · 프레임 예산(고 5 / 저 3) · 저사양 50% 캡
   · W.createFX(호환 팩토리)는 v149 계약·아케이드(무접촉)용으로 원문 유지하되 필드·카페·결투장은 makeFx3D 퍼사드를 쓴다 */
const FX3D_BUDGET_HIGH = 5, FX3D_BUDGET_LOW = 3;
function fx3dGeoOrb(){ return sharedGeo('fx3dOrb', () => new THREE.IcosahedronGeometry(0.5, 1)); }
function fx3dGeoSpark(){ return sharedGeo('fx3dSpark', () => new THREE.OctahedronGeometry(0.5, 0)); }
function fx3dGeoFlame(){ return sharedGeo('fx3dFlame', () => { const g = new THREE.ConeGeometry(0.42, 1.15, 5); g.translate(0, 0.575, 0); return g; }); }
function fx3dLow(){ try { return (W.quality === 'low' || W.quality === 'ultra') || (W.particleScale != null && W.particleScale <= 0.5) || W.lowFps === true || (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42); } catch (e) { return false; } }
function fx3dMat(color, opacity, own){ /* v166: 3D 글로우 화이트아웃 제거 — NormalBlending 틴트(낮 밝은 배경에서 흰 덩어리 금지) */ const mk = () => new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }); return own ? mk() : sharedMat('fx3dGlow:' + color + '|' + opacity, mk); }
W.fx3dGlow = function(x, y, z, color, size, opacity, opt){
  opt = opt || {};
  const m = new THREE.Mesh(fx3dGeoOrb(), fx3dMat(color, opacity == null ? 0.5 : opacity, !!opt.own));
  m.position.set(x || 0, y || 0, z || 0); m.scale.setScalar(size || 1); m.renderOrder = opt.renderOrder != null ? opt.renderOrder : 4;
  m.userData.fx3d = 'glow'; m.userData.base = size || 1;
  if (opt.parent) opt.parent.add(m);
  return m;
};
W.fx3dSpark = function(color, size, opt){
  opt = opt || {};
  const mat = opt.own ? fx3dMat(color, opt.opacity == null ? 0.9 : opt.opacity, true) : sharedMat('fx3dSparkM:' + color, () => new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  const m = new THREE.Mesh(fx3dGeoSpark(), mat);
  m.scale.setScalar(size || 0.2); m.renderOrder = 4; m.userData.fx3d = 'spark';
  if (opt.parent) opt.parent.add(m);
  return m;
};
W.fx3dFlame = function(x, y, z, color, size, opacity, opt){
  opt = opt || {};
  const m = new THREE.Mesh(fx3dGeoFlame(), fx3dMat(color, opacity == null ? 0.9 : opacity, opt.own !== false));
  m.position.set(x || 0, y || 0, z || 0); m.scale.setScalar(size || 1); m.renderOrder = opt.renderOrder != null ? opt.renderOrder : 4;
  m.userData.fx3d = 'flame'; m.userData.base = size || 1;
  if (opt.parent) opt.parent.add(m);
  return m;
};
/* LowPolyVFX 3D 파편 버스트 — v164 몬스터 웨이브! arcadeLpBurst 와 같은 파라미터(시각 1:1)
   v167 F2: 8번째 인자 sizeOpt 로 불티 크기를 조절한다(기본 0.75 유지) — 결투장 승리 폭죽은 0.18(v163 arenaWinBurst 0.17 수준)로 작게 */
function fx3dLpBurst(scene, x, y, z, color, k, sizeOpt, lvK){
  try {
    const LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : (D && D.LowPolyVFX);
    if (!LP || !scene) return 0;
    LP.attach(scene);
    const c = color != null ? color : 0xffe08a;
    const want = Math.max(1, Math.min(6, Math.round(k || 3)));
    const custom = (sizeOpt != null && isFinite(+sizeOpt) && +sizeOpt > 0);
    /* v170(44476): 별 가시(Octahedron 0.75·거대 흰 다이아몬드)·회색 돌덩이 폐지 → 소프트 알파 빌보드 먼지 퍼프만 */
    const sz = custom ? Math.max(0.08, Math.min(0.34, +sizeOpt)) : 0.24;
    const lk = (lvK != null && isFinite(+lvK) && +lvK > 0) ? Math.max(0.4, Math.min(1.25, +lvK)) : 1;
    const made = LP.smoke({ x: +x || 0, y: y != null ? +y : 1.0, z: +z || 0 }, { colors: [c, 0xffffff], count: want, size: sz, power: 0.85, life: 0.48, spread: 0.2, levelK: lk });
    return made || 0;
  } catch (e) { return 0; }
}
W.fx3dLpBurst = fx3dLpBurst;
function fx3dLpBudget(fx, scene, x, y, z, color, k, force, sizeOpt){
  try {
    if (!fx) return 0;
    let n = Math.max(1, Math.min(10, Math.round(+k || 3)));
    if (!force) {
      const cap = fx3dLow() ? FX3D_BUDGET_LOW : FX3D_BUDGET_HIGH;
      if ((fx._lpFrameN || 0) >= cap) return 0;
      fx._lpFrameN = (fx._lpFrameN || 0) + 1;
      if (fx3dLow()) n = Math.max(1, Math.round(n * 0.5));   /* 저사양 50% 캡 */
    }
    return fx3dLpBurst(scene, x, y, z, color, n, sizeOpt);
  } catch (e) { return 0; }
}
/* 3D 링/충격파 — makeFx3D 와 createFX 가 공유(평면 링 지오메트리 0 · 3D 균열 데칼/아크 리본/파편) */
function fx3dRing(fx, scene, x, z, o){
  o = o || {};
  const col = o.color != null ? o.color : 0xffe08a; const r1 = Math.max(0.6, +o.r1 || 2.0); const life = o.life || 0.45;
  try {
    const V = D.V143VFX;
    if (V && V.impact && r1 >= 2.8 && life <= 0.72) {
      if (V.impact(scene, 'crack', x, z, { color: col, r: Math.min(2.2, 0.9 + r1 * 0.24), life: 1.2 + life * 1.6, debris: 6 })) return;
    }
  } catch (e) {}
  if (r1 >= 2.2 && (fx._shockFrameN || 0) < 2) {
    try {
      const V14 = D.V144VFX;
      if (V14 && V14.shockwave) {
        fx._shockFrameN = (fx._shockFrameN || 0) + 1;
        if (V14.shockwave(scene, x, z, { color: col, r0: +o.r0 || 0.2, r1: r1, life: life, opacity: o.opacity != null ? o.opacity : 0.95, y: 0.55 })) return fx3dLpBudget(fx, scene, x, 0.45, z, col, 3, false);
      }
    } catch (e) {}
  }
  return fx3dLpBudget(fx, scene, x, 0.45, z, col, Math.max(1, Math.round((3 + r1 * 2.4) * 0.6)), false);
}
W.fx3dRing = fx3dRing;
/* 스프라이트 풀(W.createFX) 퍼사드 — burst/lure/ring 전부 3D 로만 나가고 Sprite 는 한 장도 만들지 않는다.
   프레임 예산: 고 5 / 저 3회(force 예외) · 충격파 리본은 프레임당 2회 · 큰 충격은 3D 균열(V143VFX.impact) 유지. */
W.makeFx3D = function(scene, base){
  const fx = {
    _lpFrameN: 0, _shockFrameN: 0, isFx3D: true,
    burst(x, y, z, o){
      o = o || {};
      const col = o.color != null ? o.color : 0xffe08a;
      const k = Math.max(1, Math.round((o.count || 4) * 0.6));
      return fx3dLpBudget(fx, scene, x, y, z, col, k, !!o.force, o.lpSize != null ? o.lpSize : null);
    },
    ring(x, z, o){ return fx3dRing(fx, scene, x, z, o); },
    lure(x, y, z, tx, ty, tz, o){ o = o || {}; return fx3dLpBudget(fx, scene, x, y, z, o.color != null ? o.color : 0x7fd8ff, 2, false); },
    update(dt){
      fx._lpFrameN = 0; fx._shockFrameN = 0;
      if (base && base.update) base.update(dt);
      else { try { if (D.V143VFX && D.V143VFX.update) D.V143VFX.update(dt); } catch (e) {} }
    }
  };
  return fx;
};
/* 킬·타격 진동/SFX 스로틀 (v164 몬스터 웨이브! 70ms·140ms 기준) */
const _fx3dThr = {};
W.fx3dThrottle = function(kind, ms){ const n = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); if (n - (_fx3dThr[kind] || 0) < ms) return false; _fx3dThr[kind] = n; return true; };

/* ================================================================== 공용 FX — v168: 스프라이트 풀 폐지, 3D 전용 팩토리
   W.createFX 는 이제 THREE.Sprite 를 한 장도 만들지 않는다(burst·lure = LowPolyVFX 각진 파편/연기 · ring = 3D 충격파 · update = V143VFX 진행).
   호출부(아케이드 러시·몬스터 웨이브·던전·광장·카페·결투장)는 시그니처 그대로 쓴다. */
W.createFX = function(scene){
  const fx = {
    isFx3D: true, _lpFrameN: 0, _shockFrameN: 0,
    burst(x, y, z, o){
      o = o || {};
      const col = o.color != null ? o.color : 0xffe08a;
      const k = Math.max(1, Math.round((o.count || 4) * 0.6));
      return fx3dLpBurst(scene, x, y, z, col, k, o.lpSize != null ? o.lpSize : null);
    },
    ring(x, z, o){ return fx3dRing(fx, scene, x, z, o); },
    lure(x, y, z, tx, ty, tz, o){ o = o || {}; return fx3dLpBurst(scene, x, y, z, o.color != null ? o.color : 0x7fd8ff, 2); },
    update(dt){
      fx._lpFrameN = 0; fx._shockFrameN = 0;
      try { if (D.V143VFX && D.V143VFX.update) D.V143VFX.update(dt); } catch (e) {}
    }
  };
  return fx;
};


function addClouds(scene, n, yMin, yMax, rad){
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92, envMapIntensity: 0.2, fog: false });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.3, r = rad * (0.8 + (i % 3) * 0.12);
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat); b.position.set((k - 1.5) * 1.5, Math.sin(k * 1.7) * 0.4, 0); b.scale.set(1.5 + (k % 2) * 0.4, 0.85, 0.9); g.add(b); }
    g.position.set(Math.cos(a) * r, yMin + ((i * 37) % 100) / 100 * (yMax - yMin), Math.sin(a) * r);
    g.lookAt(0, g.position.y, 0); g.scale.setScalar(3.2 + (i % 3) * 1.1); scene.add(g);
  }
}

function addCloudLayer(scene, n, yMin, yMax, rad, scale){
  const grp = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.86, envMapIntensity: 0.2, fog: false });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.4, r = rad * (0.86 + (i % 3) * 0.07); const g = new THREE.Group();
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat); b.position.set((k - 1.5) * 1.6, Math.sin(k * 1.7) * 0.4, 0); b.scale.set(1.7 + (k % 2) * 0.5, 0.8, 0.9); g.add(b); }
    g.position.set(Math.cos(a) * r, yMin + ((i * 37) % 100) / 100 * (yMax - yMin), Math.sin(a) * r); g.lookAt(0, g.position.y, 0);
    g.scale.setScalar((scale || 4) * (0.8 + (i % 3) * 0.25)); grp.add(g);
  }
  scene.add(grp); return grp;
}

/* ================================================================== 타이틀 무대 — v145 햇살 왕국 히어로 앵글 */
W.title = { scene: null, cam: null, pets: [], t: 0 };
W.TITLE_V145 = {
  /* 낮은 히어로 앵글: 맑은 하늘·뭉게구름·초록 언덕·먼 성·오락실 아케이드 + 전경 3열 펫 */
  camZ: 13.0, camY: 1.8, fov: 50, lookZ: -4.0,
  /* 지평선 위치: 390×844(asp .462) ≈ 47% · 360×640(asp .5625) ≈ 41% — 짧은 화면에선 살짝 내려다본다 */
  pitchRad: function (asp) { const k = Math.max(0, Math.min(1, (asp - 0.46) / 0.10)); return (1.26 + 2.7 * k) * Math.PI / 180; }
};
W.titleCamera = function (T, t) {
  if (!T || !T.cam) return;
  const asp = window.innerWidth / Math.max(1, window.innerHeight);
  const land = asp > 1.15;
  if (land) {
    /* 가로/데스크톱 — 기존 좌측 정렬 구도 유지(로고 좌측 · 펫 중앙) */
    T.cam.filmOffset = -T.cam.getFilmWidth() * 0.16;
    T.cam.fov = 40; T.cam.aspect = asp; T.cam.updateProjectionMatrix();
    T.cam.position.set(Math.sin(t * 0.5) * 0.22, 3.22 + Math.sin(t * 0.9) * 0.06, 6.85 + Math.cos(t * 0.4) * 0.12);
    T.cam.lookAt(0.02 + Math.sin(t * 0.3) * 0.06, 0.62, 1.62);
    return;
  }
  const V = W.TITLE_V145; const pitch = V.pitchRad(asp);
  T.cam.filmOffset = 0;
  T.cam.fov = V.fov; T.cam.aspect = asp; T.cam.updateProjectionMatrix();
  const pz = V.camZ + Math.cos(t * 0.42) * 0.06, py = V.camY + Math.sin(t * 0.7) * 0.03;
  T.cam.position.set(Math.sin(t * 0.42) * 0.14, py, pz);
  T.cam.lookAt(Math.sin(t * 0.3) * 0.12, V.camY - Math.tan(pitch) * (V.camZ - V.lookZ), V.lookZ);
};

W.buildTitleScene = function () {
  const T = W.title; T.pets = [];
  const sc = new THREE.Scene(); T.scene = sc;
  /* v145: 뿌연 회색·과노출 제거 — 맑은 파란 하늘 + 뭉게구름 + 초록 언덕 + 성·오락실 아케이드 */
  sc.fog = new THREE.Fog(0xc4e6ff, 82, 240);
  if (W.envTex) sc.environment = W.envTex;
  sc.add(makeSky([0x1b6fdb, 0x63b7ff, 0xdff2ff]));
  const hemi = new THREE.HemisphereLight(0xdcefff, 0x5f9e46, 0.34); sc.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0cc, 0.90); sun.position.set(-6.5, 12, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(W.shadowSize, W.shadowSize); sun.shadow.camera.left = -11; sun.shadow.camera.right = 11; sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -9; sun.shadow.camera.near = 1; sun.shadow.camera.far = 44; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.03;
  sun.target.position.set(0, 0, 4); sc.add(sun); sc.add(sun.target);
  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 320);
  T.cam = cam; T.sun = sun;

  /* r149(legacy 색관리): hex 를 sRGB→linear 로 변환해야 화면에 원하는 채도로 나온다 */
  const srgb = (hex) => { const c = new THREE.Color(hex); try { if (c.convertSRGBToLinear) c.convertSRGBToLinear(); } catch (e) {} return c; };
  /* ---- 하늘: 뭉게구름 ---- */
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); cloudMat.toneMapped = false; /* ACES 압축 없이 순백 */
  const cloudGeo = new THREE.SphereGeometry(1, 10, 8);
  const puffCloud = (x, y, z, s, seed) => {
    const g = new THREE.Group();
    const lobes = [[0, 0, 0, 1.25], [-1.15, -0.16, 0.1, 0.9], [1.2, -0.14, -0.05, 0.95], [-0.5, 0.42, 0.05, 0.82], [0.55, 0.36, 0.12, 0.78], [1.9, -0.3, 0, 0.62], [-1.85, -0.3, 0, 0.58]];
    lobes.forEach((L, i) => { const m = new THREE.Mesh(cloudGeo, cloudMat); m.position.set(L[0] * (1 + 0.12 * Math.sin(seed + i)), L[1], L[2]); m.scale.set(L[3] * 1.38, L[3] * 0.82, L[3] * 0.9); g.add(m); });
    g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = (seed % 1) * 0.5 - 0.25; sc.add(g); return g;
  };
  T.clouds = [];
  /* 먼 하늘 뭉게구름(엠블럼 위·옆) + 지평선 근처 작은 구름 */
  [[-7.0, 6.3, -42, 1.7, 0.4], [7.2, 6.0, -43, 1.6, 1.3], [-7.2, 31.0, -72, 2.2, 2.1],
   [6.6, 31.5, -74, 2.4, 0.9], [0.6, 34.0, -84, 2.6, 2.7], [-12.8, 16.4, -52, 1.3, 1.8],
   [12.8, 16.0, -52, 1.3, 0.2], [16.5, 26.0, -80, 2.2, 0.6], [-17.5, 25.0, -80, 2.2, 1.5]
  ].forEach(c => T.clouds.push(puffCloud(c[0], c[1], c[2], c[3], c[4])));

  /* ---- 초록 들판(바닥) + 먼 언덕 ---- */
  const grass = new THREE.Mesh(new THREE.CircleGeometry(150, 56), new THREE.MeshStandardMaterial({ map: W.tex.grass, color: srgb(0xb4df98), roughness: 0.96, envMapIntensity: 0.16 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; sc.add(grass);
  const hillGeo = new THREE.SphereGeometry(1, 22, 14);
  const hillMat = [0x6cc44e, 0x5cb340, 0x7cd05c, 0x4ea338].map(c => new THREE.MeshStandardMaterial({ color: srgb(c), roughness: 1, envMapIntensity: 0.12 }));
  const hill = (x, y, z, sx, sy, sz, ci) => { const m = new THREE.Mesh(hillGeo, hillMat[ci % hillMat.length]); m.position.set(x, y, z); m.scale.set(sx, sy, sz); sc.add(m); return m; };
  hill(-16, -3.2, -58, 24, 8.2, 10, 0); hill(14, -3.4, -62, 26, 8.8, 11, 1);
  hill(0, -4.0, -68, 30, 9.4, 10, 2); hill(-6, -2.2, -36, 12, 4.4, 7, 1);
  hill(7.5, -2.4, -34, 12, 4.8, 7, 0); hill(1.5, -1.7, -24, 9, 2.9, 5, 2);
  hill(-8.5, -1.5, -16, 6.5, 2.2, 4.5, 0); hill(8.6, -1.5, -15, 6.4, 2.1, 4.4, 1);

  /* 잔디 밝은 길 — 광장에서 들판·성으로 이어지는 길 */
  const pathMat = new THREE.MeshStandardMaterial({ color: srgb(0xf0dfae), roughness: 0.95, envMapIntensity: 0.16 });
  [[0.4, -8.2, 2.0, 0.62], [-0.9, -15.5, 1.35, 0.5], [-2.2, -24, 1.0, 0.36]].forEach(p => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 30), pathMat); m.rotation.x = -Math.PI / 2; m.scale.set(p[2], p[3], 1); m.position.set(p[0], 0.03, p[1]); m.receiveShadow = true; sc.add(m);
  });

  /* ---- 광장 바닥(코블) + 분수 ---- */
  const cob = new THREE.Mesh(new THREE.CircleGeometry(8.6, 56), new THREE.MeshStandardMaterial({ map: W.tex.cobble, roughness: 0.88, envMapIntensity: 0.22 }));
  cob.rotation.x = -Math.PI / 2; cob.position.set(0, 0.02, 3.2); cob.receiveShadow = true; sc.add(cob);
  const stone = new THREE.MeshStandardMaterial({ color: srgb(0xb5aa92), roughness: 0.92, metalness: 0.02, envMapIntensity: 0.22 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: srgb(0x91866f), roughness: 0.94, envMapIntensity: 0.2 });
  const F = new THREE.Group(); F.position.set(0, 0, -1.6);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.08, 0.52, 28), stone); basin.position.y = 0.26; basin.castShadow = true; basin.receiveShadow = true; F.add(basin);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.11, 10, 32), stoneDark); rim.rotation.x = Math.PI / 2; rim.position.y = 0.54; F.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.82, 32), new THREE.MeshStandardMaterial({ color: srgb(0x2aa6e0), roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.95, envMapIntensity: 0.85 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.5; F.add(water);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.25, 14), stone); stem.position.y = 1.05; stem.castShadow = true; F.add(stem);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.42, 0.3, 20), stone); bowl.position.y = 1.72; bowl.castShadow = true; F.add(bowl);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), stoneDark); top.position.y = 2.02; F.add(top);
  sc.add(F);
  T.fountain = { water, jet: [] };
  for (let i = 0; i < 40; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshBasicMaterial({ color: 0xd6f2ff, transparent: true, opacity: 0.8 }));
    d.position.set(0, 2.05, -1.6); sc.add(d); T.fountain.jet.push({ m: d, t: Math.random(), a: Math.random() * TAU, sp: 0.7 + Math.random() * 0.5 });
  }

  /* ---- 풍경 건물·나무 (KayKit) ---- */
  const K = W.ASSETS.kk;
  const putAt = (name, x, y, z, opt) => { try { if (!K[name]) return null; const o = W.cloneGltf(K[name], opt || {}); o.model.position.set(x, y, z); sc.add(o.model); return o.model; } catch (e) { return null; } };
  putAt('building_castle_green', -2.6, 0.1, -46, { h: 7.4, ry: 0.06, center: true, shadow: false });     /* 먼 성 — 지평선 실루엣 */
  putAt('building_windmill_green', -5.9, 0.1, -30, { h: 7.0, ry: 0.32, center: true, shadow: false });   /* 왼쪽 중경 풍차 */
  putAt('building_market_green', 4.5, 0, -17.5, { h: 4.8, ry: -0.22, center: true, shadow: false });      /* 오른쪽 오락실 아케이드 */
  putAt('hills_a_trees', -12.5, 0, -30, { h: 5.2, ry: 0.2, center: true, shadow: false });
  putAt('hills_a_trees', 12.0, 0, -32, { h: 5.4, ry: 1.2, center: true, shadow: false });
  putAt('tree_single_a', -4.15, 0, -13.6, { h: 3.9, ry: 0.4, center: true, shadow: false });
  putAt('tree_single_a', 3.45, 0, -12.2, { h: 3.3, ry: 1.6, center: true, shadow: false });
  putAt('tree_single_a', -3.9, 0, -8.6, { h: 2.7, ry: 2.4, center: true, shadow: false });
  putAt('tree_single_a', 2.3, 0, -22.5, { h: 3.6, ry: 0.9, center: true, shadow: false });

  /* 오락실 마퀴 간판 — 'ARCADE' 네온 (CanvasTexture) */
  try {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#12204a'; x.fillRect(0, 0, 512, 128);
    const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#2a4b9c'); gr.addColorStop(1, '#0d1a3e');
    x.fillStyle = gr; x.fillRect(0, 0, 512, 128);
    x.strokeStyle = '#ffd24a'; x.lineWidth = 10; x.strokeRect(8, 8, 496, 112);
    x.font = '400 76px "Luckiest Guy","Jalnan","YGJalnan",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 10; x.lineJoin = 'round'; x.strokeStyle = '#0c1636'; x.strokeText('ARCADE', 256, 68);
    const tg = x.createLinearGradient(0, 26, 0, 102); tg.addColorStop(0, '#fff6c2'); tg.addColorStop(0.5, '#ffd24a'); tg.addColorStop(1, '#ff8a2a');
    x.fillStyle = tg; x.fillText('ARCADE', 256, 68);
    for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(30 + i * 56.5, 18, 5.5, 0, 6.29); x.fillStyle = i % 2 ? '#7cf2ff' : '#ff86c6'; x.fill(); x.beginPath(); x.arc(30 + i * 56.5, 110, 5.5, 0, 6.29); x.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }));
    sign.position.set(4.3, 3.05, -15.5); sign.rotation.y = -0.16; sc.add(sign);
    T.arcadeSign = sign;
  } catch (e) {}

  /* ---- 꽃밭 (InstancedMesh · 잔디 위 작은 꽃 점) ---- */
  try {
    const fN = 96; const fGeo = new THREE.SphereGeometry(1, 6, 5);
    const fMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, envMapIntensity: 0.2 });
    const flowers = new THREE.InstancedMesh(fGeo, fMat, fN); flowers.frustumCulled = false;
    const fCols = [0xff6b8a, 0xffd93d, 0xffffff, 0xff9f43, 0xc084fc, 0x7cc8ff];
    const m4f = new THREE.Matrix4(), q4f = new THREE.Quaternion(), p4f = new THREE.Vector3(), s4f = new THREE.Vector3();
    const rng = D._rng(14501);
    for (let i = 0; i < fN; i++) {
      let fx, fz;
      if (i < 44) { /* 광장 바깥 잔디 테두리 */
        const a = (i / 44) * TAU, rr = 9.1 + rng() * 2.6; fx = Math.cos(a) * rr; fz = 3.2 + Math.sin(a) * rr;
      } else { /* 앞쪽 들판(카메라 쪽으로 보이는 완충 지대) */
        const a = rng() * TAU, rr = 9.5 + rng() * 7.5; fx = Math.cos(a) * rr * 0.9; fz = 2.0 + Math.sin(a) * rr * 0.55 - 4.0;
      }
      const sc1 = 0.085 + rng() * 0.07;
      p4f.set(fx, 0.09 + sc1 * 0.6, fz); s4f.set(sc1, sc1 * 0.72, sc1); q4f.identity(); m4f.compose(p4f, q4f, s4f); flowers.setMatrixAt(i, m4f);
      try { flowers.setColorAt(i, srgb(fCols[i % fCols.length])); } catch (e) {}
    }
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    sc.add(flowers); T.flowers = flowers;
  } catch (e) {}

  /* ---- 타이틀 펫 14종 — 전경 3열(앞 4 · 가운데 5 · 뒤 5), 시작하기! 버튼 바로 위에서 논다 ---- */
  /* 앞줄 3(고양이·토끼·강아지) · 가운데 5 · 뒤 6 — 앞줄이 화면을 꽉 채우지 않게 크기·간격을 조절 */
  const layout = [
    ['cat', -0.72, 6.3, 0.20, 0.60], ['bunny', 0, 6.3, -0.10, 0.58], ['fox', 0.72, 6.3, 0.14, 0.58], ['dog', -1.45, 3.9, -0.18, 0.52],
    ['chick', -0.70, 3.9, 0.28, 0.50], ['penguin', 0, 3.9, -0.06, 0.52], ['pig', 0.70, 3.9, 0.08, 0.50], ['cow', 1.45, 3.9, -0.22, 0.52],
    ['deer', -1.65, 1.5, 0.16, 0.44], ['panda', -0.99, 1.5, 0.24, 0.44], ['bee', -0.33, 1.5, -0.14, 0.42], ['crab', 0.33, 1.5, 0.04, 0.44],
    ['tiger', 0.99, 1.5, -0.18, 0.44], ['koala', 1.65, 1.5, 0.12, 0.44]
  ];
  const SB = ['냠냠!', '야호!', '신난다!', '최고!', '내 간식!', '한 판 붙자!', '이리 와!', '두근두근'];
  layout.forEach(([key, x, z, ry, h], i) => {
    const pet = W.makePet(key, { height: h, rarityScale: 1 });
    if (!pet) return;
    pet.group.position.set(x, 0, z); pet.group.rotation.y = ry;
    const d = W.addPetDecor(pet, (D.PETS[key].rarity === 'rare' || D.PETS[key].rarity === 'legendary' || D.PETS[key].rarity === 'mythic') ? 'rare' : 'common', 'none');
    if (d && d.ring) d.ring.visible = false;
    W.addContactShadow(pet, 0.44, 0.9);
    sc.add(pet.group);
    T.pets.push({ pet, key, x, z, ry, h, ph: i * 1.13, spd: 0.5 + (i % 4) * 0.13, rx: 0.10, rz: 0.10, hop: 0.16 + (i % 3) * 0.05, spar: false, pair: (i + 1) % layout.length, rate: 6.4 + (i % 3) * 0.9, emoteAt: 1.2 + (i % 5) * 0.5, line: SB[i % SB.length], flip: 0, sq: 0, act: '' });
  });

  /* ---- 축하 색종이 (InstancedMesh) — 밝은 축제 색 ---- */
  const cN = 26; const cGeo = new THREE.PlaneGeometry(0.10, 0.07);
  const conf = new THREE.InstancedMesh(cGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), cN); conf.frustumCulled = false;
  T.confetti = { mesh: conf, data: [] };
  const cCols = [0xffd24a, 0xff7a6b, 0x2ec4b6, 0xffffff, 0xff9ad5, 0x7cc8ff];
  for (let i = 0; i < cN; i++) { const a = Math.random() * TAU, r = 1.2 + Math.random() * 4.2; T.confetti.data.push({ x: Math.cos(a) * r * 0.9, z: 3.4 + Math.sin(a) * r * 0.7, y0: 1.2 + Math.random() * 5.6, sp: 0.22 + Math.random() * 0.3, ph: Math.random() * 6, rx: Math.random() * 6, ry: Math.random() * 6 }); try { conf.setColorAt(i, srgb(cCols[i % cCols.length])); } catch (e) {} }
  if (conf.instanceColor) conf.instanceColor.needsUpdate = true; sc.add(conf);
  T.lanterns = [];
  return sc;
};
W.titleEmote = function(kind, x, y, z){ try { if (D.UI && D.UI.emoteAt) D.UI.emoteAt(kind, x, y, z, W.title.cam, 1.25); } catch (e) {} };
W.titleBubble = function(text, x, y, z){ try { if (D.UI && D.UI.bubbleAt) D.UI.bubbleAt(text, x, y, z, W.title.cam, 1.9); } catch (e) {} };
W.updateTitle = function(dt){
  if (window.CPL && window.CPL.ActiveMode && window.CPL.ActiveMode.is3DPaused && window.CPL.ActiveMode.is3DPaused()) return; /* v170 병렬 2 (#70532): 2D 미니게임 활성 중 3D 스킵 */
  if (window.CPL && window.CPL.ActiveMode && window.CPL.ActiveMode.isMainWorldPaused && window.CPL.ActiveMode.isMainWorldPaused()) return; /* v172 병렬 5 (#71271): 2D 미니게임+아쿠아 활성 중 본게임 3D 스킵 */
  const T = W.title; if (!T.scene) return;
  T.t += dt; const t = T.t;
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), e4 = new THREE.Euler();
  for (let i = 0; i < T.pets.length; i++) {
    const p = T.pets[i]; const pet = p.pet;
    /* v145: 신나는 놀이 사이클 — 뛰어놀기 → 구르기/빙글 돌기 → 공중제비 → 춤추기 (졸기는 없다 · 하트/음표/별) */
    const cyc = (t * 0.82 + p.ph * 1.7) % p.rate;
    const act = cyc < 1.8 ? 'roam' : cyc < 2.7 ? (i % 2 === 0 ? 'roll' : 'spin') : cyc < 3.4 ? 'trick' : cyc < 4.3 ? 'dance' : 'roam';
    const a = t * p.spd + p.ph;
    let x = p.x + Math.cos(a) * p.rx, z = p.z + Math.sin(a * 0.8 + p.ph) * p.rz;
    let y = Math.abs(Math.sin(t * 3.0 + p.ph)) * p.hop;
    let ry = p.ry + Math.sin(t * 1.3 + p.ph) * 0.42;
    let rx = 0, rz = Math.sin(t * 2.7 + p.ph) * 0.06, sx = 1, sy = 1, sz = 1;
    if (act === 'roll') {
      /* 옆으로 데굴데굴 구르기 */
      const u = (cyc - 1.8) / 0.9, dir = (i % 4 < 2 ? 1 : -1);
      x += dir * Math.sin(u * Math.PI) * 0.26; y = Math.abs(Math.sin(u * Math.PI * 2)) * 0.14;
      rz = dir * u * Math.PI * 2; ry = p.ry; rx = 0; sy = 1;
    } else if (act === 'spin') {
      /* 빙글빙글 점프 회전 */
      const u = (cyc - 1.8) / 0.9; y = Math.sin(u * Math.PI) * 0.52; ry = p.ry + u * Math.PI * 2; rz = Math.sin(u * Math.PI) * 0.10;
      sx = sy = sz = 1 + 0.07 * Math.sin(u * Math.PI);
    } else if (act === 'trick') {
      /* 공중제비 (앞으로 한 바퀴) */
      const u = (cyc - 2.7) / 0.7; y = Math.sin(u * Math.PI) * 0.58; rx = u * Math.PI * 2; sx = sy = sz = 1.05; ry = p.ry;
    } else if (act === 'dance') {
      /* 엉덩이 실룩실룩 춤 */
      const u = (cyc - 3.4) / 0.9, w = Math.sin(u * Math.PI * 4);
      rz = w * 0.24; ry = p.ry + Math.sin(u * Math.PI * 2) * 0.55; y = Math.abs(Math.sin(u * Math.PI * 2)) * 0.20;
      sx = 1 + 0.05 * w; sy = 1 - 0.045 * w; sz = sx;
    }
    /* 동작이 바뀌는 순간 이모트(하트·음표·별) 한 번 — 같은 펫 이모트가 겹쳐 쌓이지 않게 0.6초 간격 */
    p.emoT = (p.emoT || 0) - dt;
    if (p.act !== act) {
      p.act = act;
      if (p.emoT <= 0) {
        p.emoT = 0.6;
        if (act === 'roll') W.titleEmote(i % 2 ? 'music' : 'star', x, y + 0.90, z);
        else if (act === 'spin') W.titleEmote(i % 3 === 0 ? 'heart' : 'music', x, y + 0.90, z);
        else if (act === 'trick') W.titleEmote(i % 2 ? 'heart' : 'star', x, y + 0.95, z);
        else if (act === 'dance') W.titleEmote(i % 3 === 0 ? 'heart' : (i % 3 === 1 ? 'music' : 'faceHappy'), x, y + 0.92, z);
      }
    }
    /* 뛰어놀 때는 가끔 말풍선 (v96.titleBubble 이 로고·겹침을 막아 준다) */
    p.emoteAt -= dt;
    if (act === 'roam' && p.emoteAt <= 0 && p.emoT <= 0) {
      p.emoteAt = 3.0 + (i % 4) * 0.6; p.emoT = 0.6;
      W.titleEmote(['heart', 'star', 'faceHappy', 'music', 'exclamation'][i % 5], x, y + 0.95, z);
      if (i % 2 === 0) W.titleBubble(p.line, x, y + 1.42, z);
    }
    pet.group.position.set(x, y, z); pet.group.rotation.set(rx, ry, rz); pet.group.scale.set(sx, sy, sz);
    pet.update(dt); W.spinPetDecor(pet, t + i);
  }
  /* 색종이: 위에서 하늘하늘 떨어지며 회전 */
  if (T.confetti) {
    const c = T.confetti; for (let i = 0; i < c.data.length; i++) { const d = c.data[i]; const y = 6.9 - ((t * d.sp + d.y0) % 6.9) + 0.15; const x = d.x + Math.sin(t * 0.9 + d.ph) * 0.45, z = d.z + Math.cos(t * 0.7 + d.ph) * 0.3;
      e4.set(t * 1.3 + d.rx, t * 1.1 + d.ry, t * 0.8 + d.ph); q4.setFromEuler(e4); p4.set(x, y, z); s4.set(1, 1, 1); m4.compose(p4, q4, s4); c.mesh.setMatrixAt(i, m4); }
    c.mesh.instanceMatrix.needsUpdate = true;
  }
  if (T.lanterns && T.lanterns.length) for (const L of T.lanterns) { const k = 0.75 + 0.25 * Math.sin(t * 3 + L.ph); L.lam.material.emissiveIntensity = 0.6 + 0.5 * k; L.glow.material.opacity = 0.12 + 0.05 * k; L.glow.scale.setScalar(0.5 + 0.12 * k); }
  /* 분수 물줄기 */
  if (T.fountain) {
    T.fountain.water.material.opacity = 0.86 + 0.06 * Math.sin(t * 2.4);
    for (let i = 0; i < T.fountain.jet.length; i++) {
      const j = T.fountain.jet[i]; j.t += dt * 0.9 * j.sp; if (j.t > 1) { j.t -= 1; j.a = Math.random() * TAU; }
      const u = j.t; const r = (0.15 + u * 1.55); const yy = 2.06 + Math.sin(u * Math.PI) * 0.5 - u * 0.5;
      j.m.position.set(Math.cos(j.a) * r, Math.max(0.52, yy), -1.6 + Math.sin(j.a) * r);
      j.m.material.opacity = 0.8 * (1 - u * 0.6);
    }
  }
  /* 카메라 — 낮은 히어로 앵글(맑은 하늘·언덕·성·오락실) · 전경 3열 펫 */
  try { W.titleCamera(T, t); } catch (e) {}
  /* 타이틀 노출 고정(컷신 중에는 컷신 값 유지) */
  try { if (!(D.V96 && D.V96.cut && D.V96.cut.active)) renderer.toneMappingExposure = 1.0; } catch (e) {}
};

/* ================================================================== 필드(광장) 월드 — v9.1 광활 맵 (반경 ±62) */
const distSeg = (px, pz, x1, z1, x2, z2) => { const dx = x2 - x1, dz = z2 - z1; const l2 = dx * dx + dz * dz; let t = l2 ? ((px - x1) * dx + (pz - z1) * dz) / l2 : 0; t = clamp(t, 0, 1); return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t)); };
const F = W.field = {
  scene: null, cam: null, fx: null, t: 0,
  player: { x: 0, z: 5.6, y: 0, vy: 0, facing: Math.PI, speed: 0, jumping: false, vx: 0, vz: 0 },
  hero: null,
  party: [], wild: [], night: false, nightAmt: 0,
  sun: null, hemi: null, amb: null, fireflies: null, petals: null, farClouds: null,
  /* v88: 낮밤/날씨 점프 — 가로등·등불 점등 재질, 구역별 파티클, 시간대 색상 캐시 */
  lampMats: [], lampGlows: [], zoneFx: null, duskAmt: 0,
  ctx: null, labels: [],
  camYaw: 0, camPitch: 0.46, camDist: null, camTouched: 0,
  guide: null, guideIdx: 0, guideOrb: null, guideArrow: null, guideT: 0, guideToastT: 0, guideDots: null, guideBeam: null, guideWings: null, solids: [], fenceArcs: [],
  fairySayText: '', fairySayT: 0, fairySayDur: 0, fairySayCd: 3.5, fairySayLast: '', _fairyBubble: null, _fairySx: 0, _fairySy: 0, _fairyVis: false, _fairySaysBlocked: false, _fairyGuideId: undefined,
  heroRollT: 0, heroSquash: 0, heroReactT: 0,
  dustT: 0, lastTime: 0.30, beacons: [], instTrees: [], instGrass: null, clouds: [],
  POND: { x: -30, z: 24, r: 6.2 }, CAFE: { x: -16, z: -6.5, doorX: -13.1, doorZ: -5.3 },
  ARENA: { x: 15.6, z: 5.0, dx: 14.2, dz: 4.6 },
  FOREST: { x: -36, z: -34 }, MEADOW: { x: 30, z: -26 }, RUINS: { x: 34, z: 32 }, SNOW: { x: 46, z: -74, r: 18 },
  DUNGEON: { x: 44, z: -22, dx: 43.0, dz: -20.8 }, ARCADE: { x: 0, z: -10.9, dx: -1.1, dz: -9.7 },
  FOUNTAIN: { x: 0, z: -2.5, r: 2.25 },
  DOCK: { x1: -23.4, z1: 25.8, x2: -29.3, z2: 25.0 }
};

W.buildFieldScene = function(){
  const Fd = F;
  Fd.occluders = []; /* v82: 카메라 가림 페이드 목록을 put() 소품 등록 전에 먼저 준비 — 그동안 put 나무·기둥·건물은 push 예외로 누락됐다 */
  const sc = new THREE.Scene(); Fd.scene = sc;
  /* v144(#64398): 거리 안개를 멀리(104→430)로 밀고 하늘색 안개로 교체 — 가까이 덮던 뿌연 흰 안개 제거 */
  sc.fog = new THREE.Fog(0x9ed1ff, 104, 430);
  if (W.envTex) sc.environment = W.envTex;
  sc.add(makeSky([0x2a86e0, 0x7ec8ff, 0xd8efff]));
  Fd.sky = sc.children[sc.children.length - 1];
  addClouds(sc, 7, 20, 38, 80);
  Fd.farClouds = addCloudLayer(sc, 10, 34, 68, 150, 7);
  /* v58: 풍경 소품(우물·천막·제재소·수레·상자) 자리 — 랜덤 수목·바위·풀이 겹치지 않게 먼저 예약 */
  Fd.v58Props = [[-15.8, 10.6, 2.4], [33.4, -20.2, 2.2], [38.2, -30.2, 5.0], [22.5, -21.0, 1.6], [36.3, -26.3, 1.6], [30.6, -18.8, 1.3]];
  /* v151(#66779): 전체 과노출 완치 — 주광 1.62→1.20 · 반구 바닥광 0x84b866→0x5e8a54(차분한 자연 녹색) */
  Fd.hemi = new THREE.HemisphereLight(0xd8ecff, 0x5e8a54, 0.30); sc.add(Fd.hemi);
  Fd.amb = new THREE.AmbientLight(0xfff6e8, 0.02); sc.add(Fd.amb);
  /* v58(#43338 · #43340): 실시간 방향광 그림자 — 저녁 전 태양 고도 45°로 길고 선명한 그림자, 태양이 히어로를 따라다닌다 (좌우 ±20m · 2048) */
  const sun = new THREE.DirectionalLight(0xfff4dc, 1.20); sun.position.set(-22, 26, 14); sun.castShadow = true; /* v81: 주광 +13% · v144(#64398): 주광·하늘광 대비 ↑ = 쨍한 색감 · v151(#66779): 1.62→1.20 과노출 제거(그림자·대비 복구) */
  sun.shadow.mapSize.set(W.shadowSize, W.shadowSize); const sc2 = 20; sun.shadow.camera.left = -sc2; sun.shadow.camera.right = sc2; sun.shadow.camera.top = sc2; sun.shadow.camera.bottom = -sc2; sun.shadow.camera.near = 1; sun.shadow.camera.far = 100; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  try { sun.shadow.autoUpdate = true; sun.shadow.needsUpdate = true; } catch (e) {}
  sc.add(sun); sc.add(sun.target); Fd.sun = sun;
  /* v171(44579): near 0.1 → 0.5 — 모바일 depth buffer 정밀도를 5배로 올려 마을↔들판 경계 바닥 겹침(z-fighting) 깜빡임 차단(최소 가시거리 0.5m 는 3인칭 카메라에 영향 0) */
  const cam = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 560);
  Fd.cam = cam;

  /* ---- Tier 1: 머나먼 산맥 · 능선 · 구름 (원경 레이어) ---- */
  const mtnA = new THREE.MeshStandardMaterial({ color: 0x86a9bd, roughness: 1, flatShading: true, envMapIntensity: 0.25, fog: false });
  const mtnB = new THREE.MeshStandardMaterial({ color: 0x6f9a98, roughness: 1, flatShading: true, envMapIntensity: 0.25, fog: false });
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU + 0.17; const rr = 210 + (i % 3) * 22; const h = 28 + ((i * 37) % 5) * 9;
    const m = new THREE.Mesh(new THREE.ConeGeometry(17 + (i % 4) * 5, h, 6, 1), i % 2 ? mtnA : mtnB);
    m.position.set(Math.cos(a) * rr, h * 0.42, Math.sin(a) * rr); m.rotation.y = i * 0.7; sc.add(m);
  }
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x72ae62, roughness: 1, envMapIntensity: 0.2 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.32; const rr = 180 + (i % 2) * 12; const r = 20 + (i % 3) * 6; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), ridgeMat); m.position.set(Math.cos(a) * rr, -0.8, Math.sin(a) * rr); m.scale.y = 0.32 + (i % 2) * 0.12; sc.add(m); }

  /* ---- 땅 (잔디 260×260) ---- */
  const gTex = W.tex.grass.clone(); gTex.needsUpdate = true; gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping; gTex.repeat.set(54, 54);
  /* v171(44579): 바닥 레이어 Z-fighting 완치 — 잔디 기준면은 polygonOffset(+1)으로 뒤로 밀고, 그 위에 얹는 판(코블·흙길·결투장·물가·연못)은 Δy ≥ 0.03 + polygonOffset(-1)로 항상 앞에 오게 분리 */
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.96, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; sc.add(grass);
  /* v67(#52163): 광장 돌바닥 살짝 확장(11.2→12.7m) — 소품 사이를 지나다닐 여유 확보 */
  const cob = new THREE.Mesh(new THREE.CircleGeometry(12.7, 64), new THREE.MeshStandardMaterial({ map: W.tex.cobble, roughness: 0.86, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  cob.rotation.x = -Math.PI / 2; cob.position.y = 0.04; cob.receiveShadow = true; sc.add(cob);

  /* ---- Tier 3: 구불구불 흙길 (CatmullRom 리본) ---- */
  const sandTex = W.tex.sand.clone(); sandTex.needsUpdate = true; sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping;
  const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const curvePath = (pts, w) => {
    const cv = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], 0, q[1])), false, 'catmullrom', 0.5);
    const L = cv.getLength(); const N = Math.max(22, Math.round(L / 1.5)); const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N; const pt = cv.getPoint(u); const tg = cv.getTangent(u); const nx = -tg.z, nz = tg.x; const ww = w / 2 * (0.86 + 0.14 * Math.sin(u * 23 + 0.7));
      pos.push(pt.x + nx * ww, 0.075, pt.z + nz * ww, pt.x - nx * ww, 0.075, pt.z - nz * ww);   /* v171(44579): 0.035 → 0.075 — 광장 코블(0.04) 위로 Δ0.035 분리 */
      uv.push(u * L / 2.4, 1, u * L / 2.4, 0);
      if (i < N) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, sandMat); m.receiveShadow = true; sc.add(m); return m;
  };
  curvePath([[0, 3], [-3.6, 1.2], [-7.6, -2.0], [-11.2, -4.4], [-13.1, -5.3]], 2.6);
  curvePath([[2.2, 3], [6, 2.8], [10, 3.9], [14.2, 4.6]], 2.6);
  curvePath([[-1.5, 4.5], [-5.5, 9], [-11.5, 14.5], [-19, 18.6], [-25.5, 20.6], [-28.8, 23.0]], 2.3);
  curvePath([[-2.5, 0.5], [-5.5, -6], [-10.5, -12.5], [-18, -19.5], [-24, -23.5], [-27.5, -26.5]], 2.3);
  curvePath([[3.5, 0.5], [8.5, -4.5], [15, -11.5], [21.5, -19], [26, -23.5], [29, -25]], 2.3);
  curvePath([[6.5, 3.5], [14, 8.5], [21, 15], [26, 23.5], [29.5, 29], [32.4, 31.6]], 2.1);
  curvePath([[7.8, -4.6], [17, -8.8], [27, -13.6], [36, -18], [41.2, -20.5]], 2.2);
  curvePath([[8.6, 2.0], [10.4, -1.2], [8.4, -4.4]], 1.5);

  /* ---- 분수 (필드) ---- */
  const stone = new THREE.MeshStandardMaterial({ color: 0xc8bca0, roughness: 0.86, envMapIntensity: 0.35 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0xa79b80, roughness: 0.88, envMapIntensity: 0.35 });
  const fo = Fd.FOUNTAIN; const FX = new THREE.Group(); FX.position.set(fo.x, 0, fo.z);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.0, 0.5, 26), stone); basin.position.y = 0.25; basin.castShadow = true; basin.receiveShadow = true; FX.add(basin);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.1, 10, 30), stoneDark); rim.rotation.x = Math.PI / 2; rim.position.y = 0.52; FX.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.74, 30), new THREE.MeshStandardMaterial({ color: 0x3fb0e6, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.92, envMapIntensity: 1.2 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.48; FX.add(water);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.2, 14), stone); stem.position.y = 1.0; stem.castShadow = true; FX.add(stem);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.4, 0.28, 20), stone); bowl.position.y = 1.66; bowl.castShadow = true; FX.add(bowl);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), stoneDark); top.position.y = 1.95; FX.add(top);
  sc.add(FX);
  Fd.fountain = { water, jet: [] };
  for (let i = 0; i < 40; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.8 })); d.position.set(fo.x, 1.98, fo.z); sc.add(d); Fd.fountain.jet.push({ m: d, t: Math.random(), a: Math.random() * TAU, sp: 0.7 + Math.random() * 0.5 }); }

  /* ---- KayKit 소품 ---- */
  const K = W.ASSETS.kk;
  const put = (name, x, z, opt) => { try { if (!K[name]) return null; const o = W.cloneGltf(K[name], opt || {}); o.model.position.x = x; o.model.position.z = z; sc.add(o.model);
    /* v10.8(#41579): 카메라-히어로 시야를 가리는 나무·건물·소품 → 반투명(opacity 0.50) 페이드 대상 등록 */
    try { if (o.height >= 1.2 && !/^hills/.test(name)) { const mats = []; o.model.traverse(mm => { if ((mm.isMesh || mm.isSkinnedMesh) && mm.material) { (Array.isArray(mm.material) ? mm.material : [mm.material]).forEach(m => { if (m && !m.userData._occReg) { m.userData._occReg = true; mats.push({ m: m, tr: !!m.transparent, op: m.opacity, dw: m.depthWrite !== false }); } }); } }); if (mats.length && Fd.occluders) { const hw = Math.max(0.6, Math.min(2.6, (o.size ? Math.max(o.size.x, o.size.z) : 2) * 0.46)); Fd.occluders.push({ kind: 'obj', x: x, z: z, r: hw, cur: 1, _last: 1, _hit: false, _flag: false, mats: mats, name: name }); } } } catch (e) {}
    return o.model; } catch (e) { return null; } };
  /* v67(#52163·#52176·#49599): 광장·마을 소품 전수 원형 충돌체 — 화분·분수·벤치·가로등·바위·노점·우물·건물 등 캐릭터가 절대 통과하지 못한다 */
  Fd.solids = [];
  Fd.fenceArcs = [];   /* v170(#44508): 마을 울타리 충돌 원호 — 마을 확장 모듈이 등록, canWalk·pushOutSolid 가 읽는다 */
  /* v170(#44541): 낮은 소품 높이표 — 점프(jumpY > 0.35) 중에는 height ≤ 1.1m 소품을 뛰어넘을 수 있다(미등록 kind = 항상 막힘) */
  const LOW_PROP_H = { planter: 0.66, bench: 0.95, chest: 0.8, barrel: 1.0, sack: 0.7, prop: 0.95, rubble: 0.9, torch: 1.2, fence: 0.92 };
  Fd.LOW_PROP_H = LOW_PROP_H;
  const solid = (x, z, r, kind) => { const k = kind || 'prop'; Fd.solids.push({ x: x, z: z, r: r, kind: k, h: LOW_PROP_H[k] != null ? LOW_PROP_H[k] : 9 }); };
  // 카페 건물
  put('building_tavern_green', Fd.CAFE.x, Fd.CAFE.z, { h: 4.6, ry: 1.15, center: true });
  put('barrel_large', -13.6, -8.2, { h: 1.0, ry: 0.4, center: true }); solid(-13.6, -8.2, 0.56, 'barrel');
  put('barrel_large', -17.4, -3.6, { h: 1.0, ry: 1.1, center: true }); solid(-17.4, -3.6, 0.56, 'barrel');
  put('sack', -14.2, -4.2, { h: 0.7, ry: 0.3, center: true }); solid(-14.2, -4.2, 0.4, 'sack');
  // 결투장 아치 + 투기장 플랫폼
  if (W.ASSETS.arch) { const a = W.cloneGltf(W.ASSETS.arch, { h: 4.4, center: true }); a.model.position.set(Fd.ARENA.x, 0, Fd.ARENA.z); a.model.rotation.y = -1.9; sc.add(a.model); }
  put('column', 13.6, 2.6, { h: 3.0, center: true }); solid(13.6, 2.6, 0.52, 'column');
  put('column', 13.6, 7.4, { h: 3.0, center: true }); solid(13.6, 7.4, 0.52, 'column');
  put('banner_red', 12.9, 2.0, { h: 2.4, center: true });
  put('torch_mounted', 14.9, 2.9, { h: 1.2, center: true }); solid(14.9, 2.9, 0.24, 'torch');
  const arenaFloor = new THREE.Mesh(new THREE.CircleGeometry(6.2, 40), new THREE.MeshStandardMaterial({ map: W.tex.sand, color: 0xe0b478, roughness: 0.92, envMapIntensity: 0.28, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));  /* v168(#69682): 흰 모래 → 선명한 따뜻한 모래 톤 */
  arenaFloor.rotation.x = -Math.PI / 2; arenaFloor.position.set(22.5, 0.06, 7.8); arenaFloor.receiveShadow = true; sc.add(arenaFloor);   /* v171(44579): y 0.04 → 0.06 */
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; const cx7 = 22.5 + Math.cos(a) * 6.4, cz7 = 7.8 + Math.sin(a) * 6.4; put('column', cx7, cz7, { h: 2.5, center: true }); solid(cx7, cz7, 0.52, 'column'); }
  put('chest_gold', 21.5, 12.4, { h: 0.8, ry: 0.4, center: true }); solid(21.5, 12.4, 0.55, 'chest');

  /* ---- 달빛 연못 v10.5: 움직이는 툰 워터 셰이더 + 자연석/자갈 테두리 + 수련 잎·연꽃 + 아늑한 난간·등불 나무 부두 ---- */
  const pd = Fd.POND;
  /* v151(#66779): 우윳빛 물 복구 — 맑고 깊은 사파이어/에메랄드 (0x178fa0/0x45cdbc/0xb2f2da/0xffffff → 0x0b5c78/0x1594a8/0x48c2b8/0xdaf3ee) */
  const pondUni = { uTime: { value: 0 }, uNight: { value: 0 }, uDeep: { value: new THREE.Color(0x0b5c78) }, uMid: { value: new THREE.Color(0x1594a8) }, uShallow: { value: new THREE.Color(0x48c2b8) }, uFoam: { value: new THREE.Color(0xdaf3ee) }, uGold: { value: new THREE.Color(0xffefb8) } };
  const pondMat = new THREE.ShaderMaterial({
    uniforms: pondUni, transparent: false, depthWrite: true, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'precision highp float;',
      'varying vec2 vUv; uniform float uTime; uniform float uNight; uniform vec3 uDeep, uMid, uShallow, uFoam, uGold;',
      'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }',
      'void main(){',
      '  vec2 c = vUv - 0.5; float r = length(c) * 2.0; float ang = atan(c.y, c.x);',
      '  vec3 col = mix(uDeep, uMid, smoothstep(0.10, 0.62, r));',
      '  col = mix(col, uShallow, smoothstep(0.58, 0.985, r));',
      '  float sw = ang + sin(r * 6.0 - uTime * 0.8) * 0.5;',
      '  float w1 = sin(r * 25.0 - uTime * 1.65 + sin(ang * 5.0 + uTime * 0.55) * 0.9);',
      '  float w2 = sin(r * 15.0 - uTime * 1.05 + ang * 3.0 + sw * 0.4);',
      '  float band = smoothstep(0.66, 0.9, w1 * 0.55 + w2 * 0.45);',
      '  col = mix(col, mix(uShallow, uFoam, 0.45), band * 0.38);', /* v151: 과백색 물결 완화 */
      '  float foamZone = smoothstep(0.845, 0.895, r) * (1.0 - smoothstep(0.972, 0.998, r));',
      '  float foamWave = sin(ang * 30.0 + uTime * 1.8 + sin(ang * 7.0 + uTime * 0.8) * 1.7);',
      '  float foam = foamZone * smoothstep(0.18, 0.5, foamWave + 0.28 * sin(ang * 11.0 - uTime * 2.4));',
      '  col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.78);', /* v151: 거품 과백색 0.94→0.78 */
      '  vec2 gp = floor(vUv * 44.0);',
      '  float sp = hash(gp + floor(uTime * 1.35 + hash(gp) * 3.0));',
      '  float tw = step(0.965, sp) * smoothstep(0.18, 0.82, noise(vUv * 15.0 + vec2(uTime * 0.32, -uTime * 0.2)));',
      '  col = mix(col, uGold, tw * (0.62 + 0.42 * uNight));', /* v151: 수면 반짝임·대비 살리기 */
      '  col = mix(col, vec3(0.86, 0.94, 1.0), uNight * smoothstep(0.32, 0.48, r) * (1.0 - smoothstep(0.48, 0.66, r)) * 0.26);',
      '  col *= mix(1.0, 0.80, smoothstep(0.92, 1.0, r));',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n')
  });
  const pond = new THREE.Mesh(new THREE.CircleGeometry(pd.r - 0.15, 72), pondMat); pond.rotation.x = -Math.PI / 2; pond.position.set(pd.x, 0.09, pd.z); sc.add(pond); Fd.pondMesh = pond; Fd.pondUni = pondUni; Fd.pondMat = pondMat;   /* v171(44579): 0.05 → 0.09 (물가 띠 0.06 위 Δ0.03) */
  // 모래 물가 띠
  const shore = new THREE.Mesh(new THREE.RingGeometry(pd.r - 0.55, pd.r + 0.5, 64), new THREE.MeshStandardMaterial({ color: 0xe7d9b2, roughness: 0.96, envMapIntensity: 0.2, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  shore.rotation.x = -Math.PI / 2; shore.position.set(pd.x, 0.06, pd.z); shore.receiveShadow = true; sc.add(shore);   /* v171(44579): 0.044 → 0.06 */
  // 자연석·자갈 테두리 (불규칙한 3색 돌 46개)
  const pondRockMats = [0xcfc6b2, 0xb5ad99, 0xa3a08d, 0xd9d0ba].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true, envMapIntensity: 0.25 }));
  const rimRng = D._rng(7751);
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * TAU + (rimRng() - 0.5) * 0.08;
    const rr = pd.r + 0.02 + rimRng() * 0.5;
    const sz = 0.3 + rimRng() * 0.36;
    const geo = i % 3 === 0 ? new THREE.DodecahedronGeometry(sz, 0) : new THREE.IcosahedronGeometry(sz, 0);
    const rk = new THREE.Mesh(geo, pondRockMats[i % pondRockMats.length]);
    rk.position.set(pd.x + Math.cos(a) * rr, 0.1 + sz * 0.26, pd.z + Math.sin(a) * rr);
    rk.scale.set(1.18, 0.55 + rimRng() * 0.24, 1.0); rk.rotation.set(rimRng() * 0.5, rimRng() * TAU, rimRng() * 0.4);
    rk.receiveShadow = true; sc.add(rk);
  }
  for (let i = 0; i < 18; i++) { // 작은 자갈
    const a = rimRng() * TAU; const rr = pd.r - 0.35 + rimRng() * 0.75; const sz = 0.1 + rimRng() * 0.12;
    const pb = new THREE.Mesh(new THREE.IcosahedronGeometry(sz, 0), pondRockMats[(i + 1) % pondRockMats.length]);
    pb.position.set(pd.x + Math.cos(a) * rr, 0.07, pd.z + Math.sin(a) * rr); pb.scale.y = 0.6; pb.rotation.y = rimRng() * TAU; sc.add(pb);
  }
  // 수련 잎 + 연꽃
  const lilyA = new THREE.MeshStandardMaterial({ color: 0x58c05a, roughness: 0.72, flatShading: true, envMapIntensity: 0.3 });
  const lilyB = new THREE.MeshStandardMaterial({ color: 0x3c9c4a, roughness: 0.78, flatShading: true, envMapIntensity: 0.25 });
  Fd.lilies = [];
  const lilySpots = [[3.0, 0.7, 0.56], [-3.1, 1.5, 0.46], [1.4, -3.0, 0.5], [-1.8, -2.5, 0.4], [4.1, -2.1, 0.36], [-3.9, -1.1, 0.44], [0.3, 3.7, 0.4], [2.1, 2.7, 0.34], [-2.3, 3.1, 0.3]];
  lilySpots.forEach(([lx, lz, lr], i) => {
    const g = new THREE.Group(); g.position.set(pd.x + lx, 0.12, pd.z + lz);   /* v171(44579): 0.085 → 0.12 (연못 0.09 위 Δ0.03) */
    const pad = new THREE.Mesh(new THREE.CircleGeometry(lr, 16, 0.38, TAU - 0.55), i % 2 ? lilyA : lilyB); pad.rotation.x = -Math.PI / 2; pad.receiveShadow = false; g.add(pad);
    const pad2 = new THREE.Mesh(new THREE.CircleGeometry(lr * 0.72, 14, 0.9, TAU - 0.8), i % 2 ? lilyB : lilyA); pad2.rotation.x = -Math.PI / 2; pad2.position.y = 0.012; g.add(pad2);
    if (i % 3 === 0) {
      const fl = new THREE.Group(); fl.position.set(lr * 0.1, 0.02, -lr * 0.08);
      const petalMat = new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffc4dd : 0xfff4fa, roughness: 0.6, emissive: 0xff9ec4, emissiveIntensity: 0.12, flatShading: true });
      for (let k = 0; k < 6; k++) { const pa = k / 6 * TAU; const pt = new THREE.Mesh(new THREE.ConeGeometry(lr * 0.22, lr * 0.52, 5), petalMat); pt.position.set(Math.cos(pa) * lr * 0.24, lr * 0.3, Math.sin(pa) * lr * 0.24); pt.rotation.set(Math.sin(pa) * 0.6, 0, -Math.cos(pa) * 0.6); fl.add(pt); }
      const core = new THREE.Mesh(new THREE.SphereGeometry(lr * 0.14, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd65e, emissive: 0xffb733, emissiveIntensity: 0.5, roughness: 0.5 })); core.position.y = lr * 0.26; fl.add(core);
      g.add(fl); g.userData.flower = fl;
    }
    g.userData.ph = i * 1.37; g.userData.baseY = 0.12; sc.add(g); Fd.lilies.push(g);
  });
  // 나무 부두 (동쪽 물가 → 연못 안쪽): 판자 + 장선 + 아늑한 난간 + 끝 등불 2개
  const dockMat = new THREE.MeshStandardMaterial({ color: 0xb07a45, roughness: 0.85 });
  const dockMatD = new THREE.MeshStandardMaterial({ color: 0x8c5f34, roughness: 0.88 });
  for (let i = 0; i < 9; i++) { const u = i / 8; const px = lerp(Fd.DOCK.x1, Fd.DOCK.x2, u), pz = lerp(Fd.DOCK.z1, Fd.DOCK.z2, u); const p = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 1.2), i % 2 ? dockMat : dockMatD); p.position.set(px, 0.16, pz); p.rotation.y = 0.09; p.castShadow = true; p.receiveShadow = true; sc.add(p); }
  {
    const tx = Fd.DOCK.x2 - Fd.DOCK.x1, tz = Fd.DOCK.z2 - Fd.DOCK.z1; const len = Math.hypot(tx, tz); const ux = tx / len, uz = tz / len; const nx = -uz, nz = ux; const ang = Math.atan2(-uz, ux);
    const mx = (Fd.DOCK.x1 + Fd.DOCK.x2) / 2, mz = (Fd.DOCK.z1 + Fd.DOCK.z2) / 2;
    [0.5, -0.5].forEach(off => { const beam = new THREE.Mesh(new THREE.BoxGeometry(len + 0.3, 0.12, 0.14), dockMatD); beam.position.set(mx + nx * off, 0.095, mz + nz * off); beam.rotation.y = ang; beam.castShadow = true; sc.add(beam); });
    // 난간: 안쪽(연못 바깥쪽면) 기둥 4개 + 상단 난간대
    const postM = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.82 });
    [0.05, 0.33, 0.62, 0.95].forEach(u => { const px = lerp(Fd.DOCK.x1, Fd.DOCK.x2, u) + nx * 0.56, pz = lerp(Fd.DOCK.z1, Fd.DOCK.z2, u) + nz * 0.56; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.82, 7), postM); post.position.set(px, 0.58, pz); post.castShadow = true; sc.add(post); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd9b072, roughness: 0.6 })); knob.position.set(px, 1.02, pz); sc.add(knob); });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.2, 0.07, 0.09), postM); rail.position.set(mx + nx * 0.56, 0.92, mz + nz * 0.56); rail.rotation.y = ang; rail.castShadow = true; sc.add(rail);
    const rail2 = new THREE.Mesh(new THREE.BoxGeometry(len + 0.2, 0.05, 0.06), postM); rail2.position.set(mx + nx * 0.56, 0.6, mz + nz * 0.56); rail2.rotation.y = ang; sc.add(rail2);
    // 부두 끝 등불 2개(기둥 위 따뜻한 랜턴 + 글로우 + 포인트 라이트)
    Fd.dockLanterns = [];
    [[0.05, 1], [0.95, -1]].forEach(([u, side], li) => {
      const px = lerp(Fd.DOCK.x1, Fd.DOCK.x2, u) + nx * 0.56 * side, pz = lerp(Fd.DOCK.z1, Fd.DOCK.z2, u) + nz * 0.56 * side;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.25, 7), postM); post.position.set(px, 0.72, pz); post.castShadow = true; sc.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), postM); arm.position.set(px - nx * 0.1 * side, 1.34, pz - nz * 0.1 * side); arm.rotation.y = ang + Math.PI / 2; sc.add(arm);
      const lx = px - nx * 0.3 * side, lz = pz - nz * 0.3 * side;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.12, 6), dockMatD); cap.position.set(lx, 1.26, lz); sc.add(cap);
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.2, 6), new THREE.MeshStandardMaterial({ color: 0xfff0c4, emissive: 0xffbe58, emissiveIntensity: 1.25, roughness: 0.45 })); bulb.position.set(lx, 1.1, lz); sc.add(bulb);
      const glow = W.fx3dGlow(lx, 1.1, lz, 0xffcf7a, 0.62, 0.16, { own: true, parent: sc });
      /* v179 병렬4: 모바일은 점광원 생략(반구광+주광만) — 점광원 4개(부두 2 + 화로 2)가 모든 MeshStandard 픽셀에 더하던 루프 4회 제거 */
      let light = null;
      if (!MOBILE_DEVICE) { light = new THREE.PointLight(0xffc070, 0.95, 12, 1.8); light.position.set(lx, 1.15, lz); sc.add(light); }
      Fd.dockLanterns.push({ glow, light, bulb });
    });
  }
  put('post_lantern', -23.2, 28.4, { h: 1.8, center: true }); solid(-23.2, 28.4, 0.32, 'lamp');
  put('post_lantern', -24.6, 21.6, { h: 1.8, center: true }); solid(-24.6, 21.6, 0.32, 'lamp');
  put('tree_single_a', -37.5, 29.5, { h: 4.0, ry: 0.6, center: true }); solid(-37.5, 29.5, 0.5, 'tree');
  put('tree_single_a', -45.0, 20.5, { h: 3.6, ry: 1.8, center: true }); solid(-45.0, 20.5, 0.46, 'tree');   /* v170(#44506): 마을 안(-36,18) → 울타리 밖 호숫가로 이동 */

  /* ---- 속삭임 숲 (-36, -34) ---- */
  put('hills_a_trees', -40, -44, { h: 7.0, ry: 0.3, center: true, shadow: false }); solid(-40, -44, 4.15, 'hill');
  put('hills_a_trees', -26, -46, { h: 6.4, ry: 1.5, center: true, shadow: false }); solid(-26, -46, 3.8, 'hill');
  [[-42, -34, 5.2], [-34, -42, 4.4], [-47, -42, 4.8], [-38, -25, 4.2], [-25, -38, 4.0], [-49, -31, 4.6], [-30, -48, 4.6], [-39, -32, 4.4]].forEach(([x, z, h], i) => { put('tree_single_a', x, z, { h, ry: i * 0.8, center: true }); solid(x, z, h * 0.085 + 0.16, 'tree'); });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.9, flatShading: true });
  [[-45, -33, 1.5], [-33, -27, 1.0], [-41, -47, 1.2], [-25.5, -33.5, 0.9]].forEach(([x, z, sz]) => { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), rockMat); r.position.set(x, sz * 0.55, z); r.rotation.set(0.4, x, 0.2); r.castShadow = true; r.receiveShadow = true; sc.add(r); solid(x, z, sz * 0.86 + 0.14, 'rock'); });

  /* ---- 햇살 들판 · 풍차 언덕 (북동 30,-26) ---- */
  put('building_windmill_green', 26.5, -24.0, { h: 5.6, ry: 0.9, center: true }); solid(26.5, -24.0, 2.2, 'building');
  put('hills_a_trees', 36, -34, { h: 6.0, ry: 1.4, center: true, shadow: false }); solid(36, -34, 3.6, 'hill');
  put('flag_green', 23.0, -17.0, { h: 1.7, center: true }); solid(23.0, -17.0, 0.2, 'flag');
  put('flag_green', 33.5, -28.0, { h: 1.7, center: true }); solid(33.5, -28.0, 0.2, 'flag');
  put('wheelbarrow', 22.5, -21.0, { h: 0.9, ry: 0.6, center: true }); solid(22.5, -21.0, 0.7, 'prop');

  /* ---- 고대 유적 초원 (남동 34, 32) — v172(44601): 균일 7기둥 링 → 랜드마크 원(반경 6~7m) 강약 구도 + 이끼 석재 톤 ---- */
  const ruinSt = new THREE.MeshStandardMaterial({ color: 0xc8c3b4, roughness: 0.9, envMapIntensity: 0.3 });      /* v172: 0xd2c8b2(흰빛) → 따뜻한 이끼 석재 0xC8C3B4 */
  const ruinCapSt = new THREE.MeshStandardMaterial({ color: 0xb5b1a3, roughness: 0.93, envMapIntensity: 0.26 });  /* 주두·띠돌 0xB5B1A3 */
  const ruinMossSt = new THREE.MeshStandardMaterial({ color: 0x7f9a66, roughness: 0.96, envMapIntensity: 0.2, flatShading: true });
  const RC = Fd.RUINS;
  Fd.ruinCols = [];
  /* 큰 기둥 3(높이 4.6~5.8 · 굵기 반지름 0.62~0.74): 북서 진입로 양옆 문주 2 + 동쪽 1 · 부러진 중 2(2.1~2.7) · 부러진 소 1(1.0) */
  [
    { a: 203, r: 7.0, h: 5.8, rad: 0.74, big: true, moss: 1 },
    { a: 243, r: 6.9, h: 5.0, rad: 0.66, big: true, moss: 0 },
    { a: 18,  r: 7.0, h: 4.6, rad: 0.62, big: true, moss: 1 },
    { a: 302, r: 6.6, h: 2.7, rad: 0.54, big: false, moss: 0 },
    { a: 108, r: 6.8, h: 2.1, rad: 0.52, big: false, moss: 0 },
    { a: 62,  r: 6.1, h: 1.0, rad: 0.50, big: false, moss: 0 }
  ].forEach((c, i) => {
    const a = c.a * Math.PI / 180, px = RC.x + Math.cos(a) * c.r, pz = RC.z + Math.sin(a) * c.r;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(c.rad * 0.86, c.rad, c.h, 12), ruinSt);
    col.position.set(px, c.h / 2, pz); col.castShadow = true; col.receiveShadow = true; sc.add(col);
    if (c.big) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(c.rad * 1.07, c.rad * 1.07, 0.24, 12), ruinCapSt); band.position.set(px, c.h - 0.52, pz); band.castShadow = true; sc.add(band);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(c.rad * 2.35, 0.32, c.rad * 2.35), ruinCapSt); cap.position.set(px, c.h + 0.16, pz); cap.castShadow = true; sc.add(cap);
      const cap2 = new THREE.Mesh(new THREE.BoxGeometry(c.rad * 1.72, 0.2, c.rad * 1.72), ruinSt); cap2.position.set(px, c.h + 0.42, pz); cap2.castShadow = true; sc.add(cap2);
      if (c.moss) { const ms = new THREE.Mesh(new THREE.IcosahedronGeometry(c.rad * 0.72 + 0.16, 0), ruinMossSt); ms.position.set(px - 0.12, c.h + 0.52, pz + 0.08); ms.scale.set(1.25, 0.34, 1.05); sc.add(ms); }
    }
    solid(px, pz, c.rad + 0.12, 'column');
    Fd.ruinCols.push({ i: i, x: +px.toFixed(2), z: +pz.toFixed(2), h: c.h, rad: c.rad, big: c.big });
  });
  /* 넘어진 기둥 마디 1 (서쪽 바닥에 눕힌 원통 — 부러진 기둥의 잔해) */
  { const fa = 172 * Math.PI / 180, fx = RC.x + Math.cos(fa) * 6.3, fz = RC.z + Math.sin(fa) * 6.3; const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 1.5, 12), ruinSt); drum.position.set(fx, 0.44, fz); drum.rotation.set(0, fa + 0.55, Math.PI / 2); drum.castShadow = true; drum.receiveShadow = true; sc.add(drum); solid(fx, fz, 0.62, 'column'); }
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.5, 14), stoneDark); altar.position.set(RC.x, 0.25, RC.z); altar.receiveShadow = true; sc.add(altar);
  const runeRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.85, 32), new THREE.MeshBasicMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  runeRing.rotation.x = -Math.PI / 2; runeRing.position.set(RC.x, 0.11, RC.z); sc.add(runeRing); Fd.runeRing = runeRing;   /* v171(44579): 0.06 → 0.11 — 잔디·흙길 위로 분리 */
  const altarOrb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x4fa6ff, emissiveIntensity: 0.9, roughness: 0.2 })); altarOrb.position.set(RC.x, 1.45, RC.z); sc.add(altarOrb); Fd.altarOrb = altarOrb;
  put('rubble_large', RC.x - 4.2, RC.z + 4.4, { h: 0.9, ry: 0.3, center: true }); solid(RC.x - 4.2, RC.z + 4.4, 0.72, 'rock');
  put('rubble_large', RC.x + 4.6, RC.z - 3.6, { h: 0.8, ry: 1.4, center: true }); solid(RC.x + 4.6, RC.z - 3.6, 0.66, 'rock');
  put('banner_red', RC.x - 5.4, RC.z - 5.2, { h: 2.4, center: true });   /* v172: 문주 사이(-5.4,-5.2) 깃발만 남기고 KayKit column(-4.2+…) 제거 — 기둥 수 8 → 6 + 잔해 1 */

  /* ---- 고대 던전 관문 v10.5 (동쪽 44,-22): 이끼 석조 아치 + 이글거리는 화로 2개 + 소용돌이 보라·황금 포탈 셰이더 + 상승 룬 별가루 + `고대 던전` 현판 ---- */
  const DG = Fd.DUNGEON;
  {
    const gateG = new THREE.Group(); gateG.position.set(DG.x, 0, DG.z); gateG.rotation.y = Math.atan2(-44, 22); sc.add(gateG); Fd.gateG = gateG; /* +Z 로컬이 광장 쪽 정면 */
    const gStone = new THREE.MeshStandardMaterial({ color: 0xc4bda6, roughness: 0.93, flatShading: true, envMapIntensity: 0.3 });
    const gStoneD = new THREE.MeshStandardMaterial({ color: 0xa39c86, roughness: 0.95, flatShading: true, envMapIntensity: 0.25 });
    const gMoss = new THREE.MeshStandardMaterial({ color: 0x5f9c50, roughness: 0.96, flatShading: true, envMapIntensity: 0.2 });
    const gDark = new THREE.MeshStandardMaterial({ color: 0x4a4438, roughness: 0.92, flatShading: true });
    const gGold = new THREE.MeshStandardMaterial({ color: 0xffd45e, roughness: 0.35, metalness: 0.6, emissive: 0xffb733, emissiveIntensity: 0.55 });
    const grng = D._rng(8852);
    // 단상 계단
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.9, 0.34, 22), gStoneD); plinth.position.set(0, 0.17, 0.5); plinth.scale.z = 0.72; plinth.receiveShadow = true; gateG.add(plinth);
    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.15, 0.22, 20), gStone); step2.position.set(0, 0.45, 0.4); step2.scale.z = 0.74; step2.receiveShadow = true; gateG.add(step2);
    // 좌우 이끼 석조 기둥 (블록 5단 + 주춧돌 + 기둥머리)
    for (const s of [-1, 1]) {
      const px = s * 2.05;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.55, 1.25), gStoneD); base.position.set(px, 0.82, 0); base.rotation.y = s * 0.04; gateG.add(base);
      for (let k = 0; k < 5; k++) { const bw = 0.96 - k * 0.035 + (grng() - 0.5) * 0.05; const blk = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.02, bw), k % 2 ? gStone : gStoneD); blk.position.set(px + (grng() - 0.5) * 0.06, 1.6 + k * 1.0, 0); blk.rotation.y = (grng() - 0.5) * 0.1; blk.castShadow = false; gateG.add(blk); }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.34, 1.3), gStone); cap.position.set(px, 6.66, 0); gateG.add(cap);
      // 이끼 패치
      const m1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 9, 6), gMoss); m1.position.set(px + s * 0.32, 2.2 + grng() * 0.4, 0.42); m1.scale.set(1.15, 0.42, 0.55); gateG.add(m1);
      const m2 = new THREE.Mesh(new THREE.SphereGeometry(0.36, 9, 6), gMoss); m2.position.set(px - s * 0.2, 4.55, -0.44); m2.scale.set(1.0, 0.4, 0.5); gateG.add(m2);
      const m3 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 9, 6), gMoss); m3.position.set(px + s * 0.25, 0.92, 0.5); m3.scale.set(1.2, 0.36, 0.5); gateG.add(m3);
    }
    // 반원 아치 (위쪽 반달 토러스) + 쐐기돌
    const archT = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.46, 7, 22, Math.PI), gStone); archT.position.set(0, 4.85, 0); archT.scale.z = 1.25; gateG.add(archT);
    const archT2 = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.2, 6, 22, Math.PI), gStoneD); archT2.position.set(0, 4.85, 0.36); gateG.add(archT2);
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.92, 1.02), gStoneD); key.position.set(0, 7.12, 0); gateG.add(key);
    const keyRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), gGold); keyRune.position.set(0, 7.12, 0.56); gateG.add(keyRune); Fd.gateKeyRune = keyRune;
    const archMoss = new THREE.Mesh(new THREE.SphereGeometry(0.5, 9, 6), gMoss); archMoss.position.set(1.1, 6.82, 0.3); archMoss.scale.set(1.2, 0.36, 0.6); archMoss.rotation.z = -0.5; gateG.add(archMoss);
    // 포탈 뒤 어두운 석회 도는 원반 + 테두리 링
    const back = new THREE.Mesh(new THREE.CircleGeometry(1.62, 40), new THREE.MeshBasicMaterial({ color: 0x120b28 })); back.position.set(0, 3.42, 0.06); gateG.add(back);
    const pRing = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.17, 8, 40), gStoneD); pRing.position.set(0, 3.42, 0.12); gateG.add(pRing);
    const pRingG = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.055, 6, 40), gGold); pRingG.position.set(0, 3.42, 0.2); gateG.add(pRingG); Fd.gateRing = pRingG;
    // 소용돌이치는 보라·황금 포탈 셰이더
    const gpUni = { uTime: { value: 0 }, uA: { value: new THREE.Color(0x8a4bff) }, uB: { value: new THREE.Color(0xffd45e) }, uC: { value: new THREE.Color(0x1a0d3a) } };
    const gatePortalMat = new THREE.ShaderMaterial({
      uniforms: gpUni, transparent: true, depthWrite: false, side: THREE.FrontSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'precision highp float;',
        'varying vec2 vUv; uniform float uTime; uniform vec3 uA, uB, uC;',
        'void main(){',
        '  vec2 c = vUv - 0.5; float r = length(c) * 2.0; float ang = atan(c.y, c.x);',
        '  float spiral = ang + r * 3.1 - uTime * 1.9 + sin(r * 7.0 - uTime * 2.4) * 0.4;',
        '  float arms = 0.5 + 0.5 * sin(spiral * 3.0);',
        '  vec3 col = mix(uC, uA, smoothstep(0.1, 0.72, r));',
        '  col = mix(col, uA * 1.35, arms * smoothstep(0.15, 0.9, r) * 0.6);',
        '  col = mix(col, uB, smoothstep(0.45, 0.95, arms) * smoothstep(0.3, 0.95, r) * 0.9);',
        '  float core = smoothstep(0.55, 0.0, r);',
        '  col += vec3(1.0, 0.86, 0.55) * pow(core, 2.0) * (0.55 + 0.3 * sin(uTime * 3.2));',
        '  float rim = smoothstep(0.84, 0.97, r) * (0.62 + 0.38 * sin(ang * 9.0 + uTime * 2.4));',
        '  col = mix(col, uB, clamp(rim, 0.0, 1.0) * 0.9);',
        '  float alpha = 1.0 - smoothstep(0.975, 1.0, r);',
        '  gl_FragColor = vec4(col, alpha * (0.9 + 0.1 * sin(uTime * 4.0)));',
        '}'
      ].join('\n')
    });
    const portalMesh = new THREE.Mesh(new THREE.CircleGeometry(1.58, 48), gatePortalMat); portalMesh.position.set(0, 3.42, 0.16); gateG.add(portalMesh); Fd.portalMesh = portalMesh; Fd.gatePortalUni = gpUni;
    const portalGlow = W.fx3dGlow(0, 3.42, 0.35, 0x9d7aff, 1.0, 0.16, { own: true, parent: gateG }); Fd.portalGlow = portalGlow;
    // 상승 룬 별가루 (Points)
    try {
      const runeTex = canvasTex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,244,214,1)'); g.addColorStop(0.4, 'rgba(255,220,150,0.65)'); g.addColorStop(1, 'rgba(200,150,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,250,235,.96)'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(32, 14); x.lineTo(32, 50); x.moveTo(32, 20); x.lineTo(42, 30); x.moveTo(32, 32); x.lineTo(22, 24); x.stroke(); });
      const NR = 56; const rpos = new Float32Array(NR * 3); const rdata = [];
      for (let i = 0; i < NR; i++) { const d = { a: grng() * TAU, r: 0.25 + grng() * 1.35, y: grng() * 5.6, sp: 0.28 + grng() * 0.5 }; rdata.push(d); rpos[i * 3] = Math.cos(d.a) * d.r; rpos[i * 3 + 1] = d.y + 0.4; rpos[i * 3 + 2] = Math.sin(d.a) * d.r * 0.5 + 0.1; }
      const rgeo = new THREE.BufferGeometry(); rgeo.setAttribute('position', new THREE.BufferAttribute(rpos, 3));
      const rpts = new THREE.Points(rgeo, new THREE.PointsMaterial({ map: runeTex, size: 0.44, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xe9d4ff, sizeAttenuation: true }));
      rpts.frustumCulled = false; gateG.add(rpts); Fd.gateRunePts = rpts; Fd.gateRuneData = rdata;
    } catch (e) {}
    // 양옆 이글거리는 화로 2개 (석조 받침 + 놋그릇 + 불꽃 스프라이트 + 불티 + 주황 포인트 라이트)
    Fd.dungeonFlames = []; Fd.gateEmbers = [];
    for (const s of [-1, 1]) {
      const bx = s * 3.05, bz = 1.0;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 1.05, 9), gStoneD); ped.position.set(bx, 0.55, bz); gateG.add(ped);
      const bowlB = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.36, 0.36, 10), gDark); bowlB.position.set(bx, 1.24, bz); gateG.add(bowlB);
      const rimG = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.055, 6, 16), gGold); rimG.rotation.x = Math.PI / 2; rimG.position.set(bx, 1.42, bz); gateG.add(rimG);
      const emberBed = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.3, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0xff7a2e, emissive: 0xff5a1e, emissiveIntensity: 1.1, roughness: 0.7 })); emberBed.position.set(bx, 1.42, bz); gateG.add(emberBed);
      const fl = W.fx3dFlame(bx, 1.56, bz, 0xffa63a, 1.55, 0.9, { parent: gateG }); fl.userData.base = 1.55; Fd.dungeonFlames.push(fl);
      const gl = W.fx3dGlow(bx, 1.8, bz, 0xff9a4a, 0.8, 0.16, { parent: gateG });
      const pl = new THREE.PointLight(0xff9a4a, 1.05, 13, 1.8); if (!MOBILE_DEVICE) { pl.position.set(bx, 2.1, bz); gateG.add(pl); Fd.dungeonFlames.push(pl); } /* v179: 모바일은 화로 점광원 2개 생략(불꽃 메쉬·글로우는 유지) */
      for (let k = 0; k < 7; k++) { const em = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: 0xffb44a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); em.position.set(bx + (grng() - 0.5) * 0.4, 1.6 + grng() * 0.4, bz + (grng() - 0.5) * 0.4); gateG.add(em); Fd.gateEmbers.push({ m: em, bx, bz, y: em.position.y, t: grng(), sp: 0.5 + grng() * 0.6, ox: em.position.x - bx, oz: em.position.z - bz }); }
    }
    // `고대 던전` 상단 현판
    const signTex = canvasTex(512, 132, (x, w, h) => {
      x.clearRect(0, 0, w, h);
      x.fillStyle = 'rgba(24,15,44,0.92)'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#ffd45e'; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16);
      x.strokeStyle = 'rgba(255,222,150,.55)'; x.lineWidth = 2; x.strokeRect(18, 18, w - 36, h - 36);
      x.fillStyle = '#ffe9a8'; x.font = "700 62px 'Jalnan','Jua',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('고대 던전', w / 2, 58);
      x.fillStyle = '#d8c4ff'; x.font = "700 20px 'Jalnan',sans-serif"; x.fillText('ANCIENT DUNGEON', w / 2, 104);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.93), new THREE.MeshBasicMaterial({ map: signTex, transparent: true })); sign.position.set(0, 8.05, 0.22); gateG.add(sign);
    const signBar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.08), gDark); signBar.position.set(0, 8.56, 0.16); gateG.add(signBar);
    // 이끼 낀 관문 주변 디딤돌
    [[-3.6, 2.1, 0.62], [3.5, 2.3, 0.55], [-4.4, 0.9, 0.5], [4.5, 0.6, 0.48]].forEach(([sx, sz, sr]) => { const st0 = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr * 1.08, 0.12, 9), gStoneD); st0.position.set(sx, 0.06, sz); st0.receiveShadow = true; gateG.add(st0); });
    // v78: 관문 좌우 석조 기둥·화로도 통과 불가 — 게이트 로컬 좌표를 월드로 변환해 Fd.solids 에 등록
    { const gry = gateG.rotation.y, gcs = Math.cos(gry), gsn = Math.sin(gry); [[-2.05, 0, 0.62, 'column'], [2.05, 0, 0.62, 'column'], [-3.05, 1.0, 0.55, 'brazier'], [3.05, 1.0, 0.55, 'brazier']].forEach(([lx, lz, rr, kd]) => solid(DG.x + lx * gcs + lz * gsn, DG.z - lx * gsn + lz * gcs, rr, kd)); }
  }

  /* ---- v72(#53114): 광장 오락실 정리 — 실제로 열리는 5종만. '오락실 입구' 1개 + 각 게임기 1대씩(정확히 5대) · 중복 0 · 없는 게임 0 ----
     기존: 숨긴 미니게임(붕어빵·펫 버스 '준비 중') 부스 + 동쪽 3대 장식 오락기 + 북쪽 '오락실 게임기 줄' 2대 = 오락실 2곳·안 열리는 기계 다수 → 전부 제거하고 한 줄로 통합. */
  const ARCADE_FIVE = [
    { id: 'm-survival', name: '몬스터 웨이브!', game: 'survival', color: 0xE84545, neon: '#ff8a7a' },
    { id: 'm-aqua',     name: '오션 먹방!',     game: 'aqua',     color: 0x12A6D8, neon: '#63f0ff' },
    { id: 'm-rush',     name: '팡팡 러시!',    game: 'rush',     color: 0x7a3fe0, neon: '#c8a8ff' },
    { id: 'm-match3',   name: '스위트 팡팡!',   game: 'match3',   color: 0xFF8A1E, neon: '#ffd45e' },
    { id: 'm-tileking', name: '타일 트리오!',   game: 'tileking', color: 0xFF3D9C, neon: '#ff6ad5' }
  ];
  /* 광장 북쪽 테두리(반지름 11.7m)를 따라 6칸 — 3번째 칸이 오락실 입구, 나머지 5칸이 게임기 (왼→오른쪽 = ARCADE_FIVE 순서) */
  const ARCADE_ROW = [
    { x: -6.20, z: -9.92 }, { x: -3.85, z: -11.05 }, { x: -1.30, z: -11.63 },
    { x: 1.30, z: -11.63 }, { x: 3.85, z: -11.05 }, { x: 6.20, z: -9.92 }
  ];
  Fd.booths = [];
  Fd.boothAnim = { steam: [], bubbles: [], tankFish: [], screens: [], lanterns: [], neon: [] };
  (function buildPlazaArcade(){
    const BA = Fd.boothAnim;
    const glowTex = W.ASSETS.vfx.light_01 || W.ASSETS.vfx.circle_03 || null;
    const V96Round = (x, px2, py2, w, h, r) => { x.beginPath(); x.moveTo(px2 + r, py2); x.arcTo(px2 + w, py2, px2 + w, py2 + h, r); x.arcTo(px2 + w, py2 + h, px2, py2 + h, r); x.arcTo(px2, py2 + h, px2, py2, r); x.arcTo(px2, py2, px2 + w, py2, r); x.closePath(); };
    const makeSign = (g, w, h, y, z, draw) => { const t = canvasTex(384, Math.round(384 * h / w), draw); const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); s.position.set(0, y, z); g.add(s); return s; };
    const padMat = new THREE.MeshStandardMaterial({ color: 0x2a3350, roughness: 0.6 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a3350, roughness: 0.6 });

    /* 1) 오락실 입구 — 네온 아치 1개 (탭 → 오락실 허브) */
    {
      const slot = ARCADE_ROW[2]; const g = new THREE.Group(); g.position.set(slot.x, 0, slot.z); g.rotation.y = Math.atan2(-slot.x, -slot.z);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 1.5), padMat); pad.position.y = 0.08; pad.receiveShadow = true; pad.castShadow = true; g.add(pad);
      const pMat = new THREE.MeshStandardMaterial({ color: 0x3b2f7a, roughness: 0.5, envMapIntensity: 0.6 });
      [-0.98, 0.98].forEach(px => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.35, 0.42), pMat); pil.position.set(px, 1.33, 0); pil.castShadow = true; g.add(pil);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.05, 0.44), new THREE.MeshBasicMaterial({ color: 0x63f0ff })); strip.position.set(px * 0.86, 1.33, 0); g.add(strip);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.4, 0.5), pMat); beam.position.set(0, 2.66, 0); beam.castShadow = true; g.add(beam);
      const doorTex = canvasTex(96, 128, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(99,240,255,.55)'); gr.addColorStop(0.55, 'rgba(255,106,213,.42)'); gr.addColorStop(1, 'rgba(20,14,60,.78)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.85)'; x.font = "800 20px 'Jalnan','Jua',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OPEN', w / 2, h * 0.42); });
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.95), new THREE.MeshBasicMaterial({ map: doorTex, transparent: true, opacity: 0.95 })); door.position.set(0, 1.16, 0.08); g.add(door);
      makeSign(g, 2.05, 0.62, 3.22, 0.08, (x, w, h) => {
        x.fillStyle = 'rgba(18,10,46,0.94)'; V96Round(x, 4, 4, w - 8, h - 8, 24); x.fill(); x.strokeStyle = '#63f0ff'; x.lineWidth = 7; V96Round(x, 4, 4, w - 8, h - 8, 24); x.stroke();
        x.fillStyle = '#fff2b0'; x.font = "800 62px 'Jalnan','Jua',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('오락실', w / 2, h / 2 + 3);
      });
      const ng = W.fx3dGlow(0, 3.15, 0.35, 0x63f0ff, 0.7, 0.16, { own: true, parent: g }); BA.neon.push({ m: ng, ph: 0.3 });
      [[-0.82, 0x63f0ff], [0.82, 0xff6ad5]].forEach(([sx, cc], i) => { const s = W.fx3dGlow(sx, 1.4, 0.3, cc, 0.45, 0.14, { own: true, parent: g }); BA.neon.push({ m: s, ph: i * 1.4 + 0.6 }); });
      sc.add(g);
      Fd.booths.push({ id: 'arcade', name: '오락실 입구', go: '입장', goLabel: '입장', hub: true, game: null, soon: false, arcadeRole: 'entrance', x: slot.x, z: slot.z, colR: 1.25, nearR: 3.5, top: { x: slot.x, y: 3.75, z: slot.z }, group: g, badge: null, near: false });
    }

    /* 2) 게임기 5대 — 실제 열리는 5종 각 1대씩, 간판 이름 = 게임 이름 1:1 */
    const mSlots = [ARCADE_ROW[0], ARCADE_ROW[1], ARCADE_ROW[3], ARCADE_ROW[4], ARCADE_ROW[5]];
    ARCADE_FIVE.forEach((gm, i) => {
      const slot = mSlots[i]; const g = new THREE.Group(); g.position.set(slot.x, 0, slot.z); g.rotation.y = Math.atan2(-slot.x, -slot.z);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.96), padMat); pad.position.y = 0.07; pad.receiveShadow = true; pad.castShadow = true; g.add(pad);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.42, 0.72), new THREE.MeshStandardMaterial({ color: gm.color, roughness: 0.5, envMapIntensity: 0.6 })); cab.position.set(0, 0.86, 0); cab.castShadow = true; g.add(cab);
      const scrTex = canvasTex(128, 96, (x, w, h) => { x.fillStyle = '#0b1030'; x.fillRect(0, 0, w, h); x.fillStyle = gm.neon; for (let k = 0; k < 5; k++) x.fillRect(14 + k * 20, 40 + (k % 2) * 12, 12, 9); x.fillStyle = '#ffffff'; x.font = "bold 17px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('PLAY', w / 2, 25); x.fillStyle = gm.neon; x.fillRect(14, 72, 100, 7); });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.48), new THREE.MeshBasicMaterial({ map: scrTex })); scr.position.set(0, 1.2, 0.365); g.add(scr); BA.screens.push({ m: scr });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 0.28), new THREE.MeshStandardMaterial({ color: 0x1c2540, roughness: 0.5 })); deck.position.set(0, 0.98, 0.42); deck.rotation.x = 0.5; g.add(deck);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.16, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.4 })); stick.position.set(-0.22, 1.09, 0.46); g.add(stick);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff4d5e, roughness: 0.4 })); ball.position.set(-0.22, 1.18, 0.46); g.add(ball);
      [[0.06, 0xffd75e], [0.24, 0x63f0ff]].forEach(([bx2, bc]) => { const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), new THREE.MeshStandardMaterial({ color: bc, roughness: 0.4 })); btn.position.set(bx2, 1.06, 0.5); g.add(btn); });
      const marq = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color(gm.neon) })); marq.position.set(0, 1.72, 0.365); g.add(marq); BA.neon.push({ m: marq, ph: i * 1.1 });
      [[-0.52, 0.32], [0.52, 0.32]].forEach(([px2, pz2]) => { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.62, 6), poleMat); pole.position.set(px2, 1.96, pz2); g.add(pole); });
      makeSign(g, 1.8, 0.48, 2.28, 0.1, (x, w, h) => {
        x.fillStyle = 'rgba(18,10,46,0.94)'; V96Round(x, 4, 4, w - 8, h - 8, 20); x.fill(); x.strokeStyle = gm.neon; x.lineWidth = 6; V96Round(x, 4, 4, w - 8, h - 8, 20); x.stroke();
        const nm = gm.name; const fs = nm.length >= 8 ? 38 : nm.length > 6 ? 44 : 52;
        x.fillStyle = '#ffffff'; x.font = "800 " + fs + "px 'Jalnan','Jua',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nm, w / 2, h / 2 + 3);
      });
      sc.add(g);
      Fd.booths.push({ id: gm.id, name: gm.name, go: '플레이', goLabel: '플레이', game: gm.game, hub: false, soon: false, arcadeRole: 'machine', x: slot.x, z: slot.z, colR: 0.72, nearR: 2.7, top: { x: slot.x, y: 2.95, z: slot.z }, group: g, badge: null, near: false });
    });
  })();

  /* ---- 광장 꾸밈 (분수 둘레 꽃밭 · 벤치 · 노점 · 가로등) ---- */
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x7d5634, roughness: 0.9, envMapIntensity: 0.3 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f9447, roughness: 0.85, envMapIntensity: 0.3 });
  const petalCols = [0xff7fa8, 0xffe066, 0x8fd3ff, 0xffa25c, 0xffffff];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.39; const rx = Math.cos(a) * 3.55, rz = -2.5 + Math.sin(a) * 3.55;
    solid(rx, rz, 0.52, 'planter');   /* v170(#44541): 반경 0.68 → 0.52 — 0.34m 낮은 화단보다 충돌원이 0.37m 커서 생기던 보이지 않는 벽 제거(점프로도 넘음) */
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 0.62), bedMat); bed.position.set(rx, 0.17, rz); bed.rotation.y = -a + Math.PI / 2; bed.castShadow = true; bed.receiveShadow = true; sc.add(bed);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), leafMat); bush.position.set(rx, 0.44, rz); bush.scale.set(1.9, 0.6, 0.78); bush.rotation.y = -a + Math.PI / 2; bush.castShadow = true; sc.add(bush);
    for (let k = 0; k < 5; k++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 6), new THREE.MeshStandardMaterial({ color: petalCols[(i + k) % petalCols.length], roughness: 0.55 })); const off = (k - 2) * 0.28; fl.position.set(rx + Math.cos(-a + Math.PI / 2) * off, 0.64, rz + Math.sin(-a + Math.PI / 2) * off); sc.add(fl); }
  }
  const benchFurn = W.ASSETS.furn.chair;
  if (benchFurn) [[-8.5, 4.2, 0.6], [8.5, 4.2, -0.6], [-4.0, 8.8, 0.3], [4.4, 8.8, -0.3]].forEach(([x, z, ry]) => { try { const o = W.cloneGltf(benchFurn, { h: 0.95, ry, center: true }); o.model.position.set(x, 0, z); sc.add(o.model); } catch (e) {} solid(x, z, 0.58, 'bench'); });
  const mkStall = (x, z, ry, c1, c2) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const wood = new THREE.MeshStandardMaterial({ color: 0xb07a45, roughness: 0.85 });
    const tp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.1), wood); tp.position.y = 0.96; tp.castShadow = true; tp.receiveShadow = true; g.add(tp);
    [[-1.0, -0.45], [1.0, -0.45], [-1.0, 0.45], [1.0, 0.45]].forEach(([px, pz]) => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), wood); leg.position.set(px, 0.47, pz); leg.castShadow = true; g.add(leg); });
    for (let i = 0; i < 6; i++) { const awn = new THREE.Mesh(new THREE.BoxGeometry(2.4 / 6, 0.08, 1.5), new THREE.MeshStandardMaterial({ color: i % 2 ? c1 : c2, roughness: 0.8 })); awn.position.set(-1.0 + (i + 0.5) * (2.4 / 6), 1.95, 0.1); awn.rotation.x = 0.16; awn.castShadow = true; g.add(awn); }
    [[-0.95, -0.45], [0.95, -0.45], [-0.95, 0.45], [0.95, 0.45]].forEach(([px, pz]) => { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.05, 6), wood); pole.position.set(px, 1.45, pz * 1.5 + 0.15); g.add(pole); });
    [[-0.62, 0xff8a5c], [-0.2, 0xffd45e], [0.24, 0x8ad86a], [0.64, 0xff7fa8]].forEach(([px, col]) => { for (let k = 0; k < 4; k++) { const fr = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })); fr.position.set(px + (k % 2 ? 0.11 : -0.05), 1.11 + (k > 1 ? 0.14 : 0), 0.12 + (k % 3 - 1) * 0.14); fr.castShadow = true; g.add(fr); } });
    sc.add(g);
  };
  mkStall(-5.4, 7.6, 0.5, 0xff8a7a, 0xfff8ec); solid(-5.4, 7.6, 1.3, 'stall');
  mkStall(5.6, 7.9, -0.5, 0x63c7f5, 0xfff8ec); solid(5.6, 7.9, 1.3, 'stall');
  const plantFurn = W.ASSETS.furn.plant;
  if (plantFurn) [[-11.2, 2.4], [11.2, -1.2], [-2.5, 12.2], [2.5, 12.2]].forEach(([x, z], i) => { solid(x, z, 0.46, 'planter'); try { const o = W.cloneGltf(plantFurn, { h: 1.15, ry: i * 1.1, center: true }); o.model.position.set(x, 0, z); sc.add(o.model); } catch (e) {} });
  [[-10.4, 6.2, 3.2], [10.6, 6.4, 3.0], [-10.8, -5.6, 3.4], [10.8, -5.4, 3.1], [-6.6, 10.4, 2.7], [7.4, 10.2, 2.6]].forEach(([x, z, h], i) => { put('tree_single_a', x, z, { h, ry: i * 0.7 + 0.3, center: true }); solid(x, z, h * 0.085 + 0.16, 'tree'); });
  const lampPos = [[-6.5, 4.5], [6.5, 4.5], [-6.5, -4.2], [6.5, -4.2]];
  lampPos.forEach(([x, z]) => {
    solid(x, z, 0.26, 'lamp');
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.5, 8), new THREE.MeshStandardMaterial({ color: 0x4a5260, roughness: 0.5, metalness: 0.5 })); pole.position.set(x, 1.25, z); pole.castShadow = true; sc.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffd88a, emissiveIntensity: 0.6, roughness: 0.4 })); bulb.position.set(x, 2.62, z); sc.add(bulb);
    if (Fd.lampMats) Fd.lampMats.push(bulb.material);
    { const gs = W.fx3dGlow(x, 2.66, z, 0xffcf7a, 1.9, 0.06, { own: true, parent: sc }); if (Fd.lampGlows) Fd.lampGlows.push(gs); }
  });
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU + 0.14; if ((i % 5) === 0) continue;
    const rx = Math.cos(a) * 11.9, rz = Math.sin(a) * 11.9;
    if (Math.abs(rx) < 2.6 && (rz > 8 || rz < -8)) continue;
    if (Math.abs(rz) < 2.6 && (rx > 8 || rx < -8)) continue;
    const st2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.34, 5), new THREE.MeshStandardMaterial({ color: 0x3f8a3c })); st2.position.set(rx, 0.17, rz); sc.add(st2);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: petalCols[i % petalCols.length], roughness: 0.55 })); fl.position.set(rx, 0.4, rz); sc.add(fl);
  }

  /* ---- Tier 2/3 인스턴싱: 나무 · 바위 · 풀(바람 쐬임) · 꽃 · 꽃잎 (gate 2) ---- */
  const rng = D._rng(4242);
  const blocked = (x, z, pad) => {
    const b = pad || 0;
    if (Math.hypot(x, z) < 15.9 + b) return true;
    if (Math.hypot(x - Fd.POND.x, z - Fd.POND.z) < Fd.POND.r + 1.6 + b) return true;
    if (Math.hypot(x - Fd.CAFE.x, z - Fd.CAFE.z) < 5.4 + b) return true;
    /* v170(#44506): 내 카페 입구 앞 5.5m 시야·동선 확보 — 수목·소품 금지 */
    if (Math.hypot(x - Fd.CAFE.doorX, z - Fd.CAFE.doorZ) < 5.5 + b) return true;
    if (Math.hypot(x - 22.5, z - 7.8) < 8.8 + b) return true;
    if (Math.hypot(x - Fd.DUNGEON.x, z - Fd.DUNGEON.z) < 6.8 + b) return true;
    if (Math.hypot(x - Fd.RUINS.x, z - Fd.RUINS.z) < 7.8 + b) return true;
    if (Math.hypot(x - Fd.SNOW.x, z - Fd.SNOW.z) < Fd.SNOW.r + 1.2 + b) return true; /* v89: 서리 설원 자리 예약 */
    if (Math.hypot(x - Fd.ARCADE.x, z - Fd.ARCADE.z) < 3.8 + b) return true;
    if (Math.hypot(x - 26.5, z + 24.0) < 5.8 + b) return true;
    for (const q of Fd.v58Props) if (Math.hypot(x - q[0], z - q[1]) < q[2] + b) return true;
    for (const k in D.PETS) { const ac = D.PETS[k].acquire; if (ac.type === 'wild' && Math.hypot(x - ac.x, z - ac.z) < 2.8 + b) return true; }
    if (distSeg(x, z, -13.1, -5.3, -1, 3) < 2.4 + b) return true;
    if (distSeg(x, z, -28.8, 23.0, -1.5, 4.5) < 2.0 + b) return true;
    if (distSeg(x, z, -27.5, -26.5, -2.5, 0.5) < 2.0 + b) return true;
    if (distSeg(x, z, 29, -25, 3.5, 0.5) < 2.0 + b) return true;
    if (distSeg(x, z, 32.4, 31.6, 6.5, 3.5) < 2.0 + b) return true;
    if (distSeg(x, z, 41.2, -20.5, 7.8, -4.6) < 2.0 + b) return true;
    return false;
  };
  /* v170(#44506): 마을 울타리 안쪽(r < 49m)은 큰 수목 제외 구역 — 거대 나무는 울타리 밖/가장자리로만 배치한다 */
  const inVillageTreeZone = (x, z) => Math.hypot(x, z) < 49.0;
  // 나무 116그루
  const treeSpots = []; let tg = 0;
  /* v81(#43340): 침엽수 단일 반복 완화 — 소나무 96(숲 42·들판 20·전역) + 활엽수 76 + 열매 나무 34 + 관목 120 혼합 */
  while (treeSpots.length < 96 && tg++ < 6000) {
    let x, z; const r0 = rng();
    if (treeSpots.length < 42) { const a = rng() * TAU, r = 5 + rng() * 27; x = Fd.FOREST.x + Math.cos(a) * r; z = Fd.FOREST.z + Math.sin(a) * r; }
    else if (treeSpots.length < 62) { const a = rng() * TAU, r = 8 + rng() * 18; x = Fd.MEADOW.x + Math.cos(a) * r; z = Fd.MEADOW.z + Math.sin(a) * r * 0.8; }
    else { x = (r0 * 2 - 1) * 59; z = (rng() * 2 - 1) * 59; }
    if (Math.abs(x) > 59 || Math.abs(z) > 59 || blocked(x, z, 0.4)) continue;
    if (inVillageTreeZone(x, z)) continue;
    // v9.4: 광장→해골 성채 관문 시야 회랑(x ±11, z -14..-90)의 중경 수목 제외
    if (Math.abs(x) < 11.5 && z < -13 && z > -92) continue;
    if (treeSpots.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.5)) continue;
    treeSpots.push([x, z]);
  }
  /* v10.6: 달빛 연못·고대 던전 관문 정면 시야 통로(dist >= 7.4m) 확보 — 카메라와 대상 사이를 가리던 원뿔 수목을 통로 옆으로 이동 */
  (function(){
    const segs = [[-30, 24, -26.3, 42.0], [38.2, -19.1, 26.65, -12.63]]; // [ax,az,bx,bz] : 연못→카메라 / 관문→카메라
    const SAFE = 7.4;
    treeSpots.forEach(sp => {
      for (const sg of segs) {
        const ax = sg[0], az = sg[1], bx = sg[2], bz = sg[3];
        const dx = bx - ax, dz = bz - az; const L2 = dx * dx + dz * dz; if (L2 < 1) continue;
        let tt = ((sp[0] - ax) * dx + (sp[1] - az) * dz) / L2; tt = Math.max(0, Math.min(1, tt));
        const qx = ax + dx * tt, qz = az + dz * tt; const d = Math.hypot(sp[0] - qx, sp[1] - qz);
        if (d < SAFE) {
          let nx = sp[0] - qx, nz = sp[1] - qz; const nl = Math.hypot(nx, nz);
          if (nl < 0.05) { nx = -dz; nz = dx; const ll = Math.hypot(nx, nz) || 1; nx /= ll; nz /= ll; }
          else { nx /= nl; nz /= nl; }
          sp[0] = qx + nx * (SAFE + 0.6); sp[1] = qz + nz * (SAFE + 0.6);
        }
      }
    });
    /* v170(#44506): 시야 통로 보정으로 마을 안(r<49)으로 밀려 들어온 나무는 울타리 밖으로 되돌린다 */
    treeSpots.forEach(sp => {
      const rr = Math.hypot(sp[0], sp[1]);
      if (rr < 49.4) { const k = 49.4 / Math.max(rr, 0.01); sp[0] *= k; sp[1] *= k; }
    });
    Fd.sightCorridor = { segs: segs, safe: SAFE };
  })();
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 1.5, 6); trunkGeo.translate(0, 0.75, 0);
  const leafGeo = new THREE.ConeGeometry(1.25, 2.9, 7); leafGeo.translate(0, 2.65, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.9 }), treeSpots.length);
  const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, envMapIntensity: 0.3 }), treeSpots.length);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3(), col4 = new THREE.Color();
  Fd.treeCols = []; // v9.9: 큰 나무 줄기 원형 충돌 (안으로 합체 방지)
  const treeRad = []; /* v82: 나무별 실제 캐노피 반지름(1.25 × 스케일) — 가림 판정 반경을 나무 크기에 1:1 */
  treeSpots.forEach(([x, z], i) => {
    const sc4 = 0.8 + rng() * 0.95; q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * TAU); p4.set(x, 0, z); s4.set(sc4, sc4 * (0.9 + rng() * 0.55), sc4);
    m4.compose(p4, q4, s4); trunks.setMatrixAt(i, m4); leaves.setMatrixAt(i, m4); treeRad.push(1.25 * sc4);
    col4.setHSL(0.285 + rng() * 0.07, 0.56 + rng() * 0.14, 0.24 + rng() * 0.10); leaves.setColorAt(i, col4);
    if (sc4 >= 1.05) Fd.treeCols.push({ x, z, r: 0.3 * sc4 + 0.3 });
  });
  trunks.castShadow = true; leaves.castShadow = true; trunks.instanceMatrix.needsUpdate = true; leaves.instanceMatrix.needsUpdate = true; if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  sc.add(trunks); sc.add(leaves); Fd.instTrees = [trunks, leaves];
  /* v10.8(#41579): 인스턴스 나무별 페이드 — aFade 인스턴스 속성(셰이더 alpha 배증) */
  Fd.occluders = Fd.occluders || [];
  try {
    const _trF = _mkInstFade(trunks, treeSpots.length), _lfF = _mkInstFade(leaves, treeSpots.length);
    treeSpots.forEach(([x, z], i) => { Fd.occluders.push({ kind: 'inst', x: x, z: z, r: (treeRad[i] || 1.05) + 0.15, cur: 1, _last: 1, _hit: false, _flag: false, attrs: [[_trF, i], [_lfF, i]], mesh: leaves }); });
  } catch (e) {}
  // 바위 40개
  const rockSpots = []; let rg = 0;
  while (rockSpots.length < 40 && rg++ < 1500) { const x = (rng() * 2 - 1) * 58, z = (rng() * 2 - 1) * 58; if (blocked(x, z, 0.8)) continue; rockSpots.push([x, z]); }
  /* v9.9: 바위 = 단단한 원형 충돌 + 부술 수 있는 오브젝트 (hp 3 · 3대 맞으면 부서지고 코인/강화석 드랍 · 45초 뒤 리스폰) */
  const rocksI = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.92, flatShading: true }), rockSpots.length);
  Fd.rocks = [];
  rockSpots.forEach(([x, z], i) => { const sc4 = 0.4 + rng() * 1.1; const rq = (function(){ const e = new THREE.Euler(rng(), rng() * 6, rng() * 0.6); return new THREE.Quaternion().setFromEuler(e); })(); p4.set(x, sc4 * 0.45, z); s4.set(sc4, sc4 * 0.75, sc4); m4.compose(p4, rq, s4); rocksI.setMatrixAt(i, m4); Fd.rocks.push({ i, x, z, sc: sc4, baseY: sc4 * 0.45, quat: rq, r: sc4 * 0.8, h: sc4 * 0.86, hp: 3, maxHp: 3, alive: true, respawnT: 0, shakeT: 0, cd: 0 }); });   /* v170(#44541): h = 작은 돌 높이 — 점프로 넘을 수 있다(sc≤1.28) */
  rocksI.castShadow = true; rocksI.receiveShadow = true; rocksI.instanceMatrix.needsUpdate = true; sc.add(rocksI); Fd.instRocks = rocksI;
  try {
    const _rkF = _mkInstFade(rocksI, rockSpots.length);
    Fd.rocks.forEach(rk => { Fd.occluders.push({ kind: 'inst', x: rk.x, z: rk.z, r: Math.max(0.6, rk.sc * 0.95), cur: 1, _last: 1, _hit: false, _flag: false, attrs: [[_rkF, rk.i]], mesh: rocksI }); });
  } catch (e) {}
  // 풀숲 380개 (바람 스웨이 shader)
  const bladeGeo = new THREE.ConeGeometry(0.08, 0.52, 3); bladeGeo.translate(0, 0.26, 0);
  /* v171(44579): 풀잎 색 0x7cc65a 를 리니어로 변환 — 레거시 색관리로 인해 흰빛으로 타던 '하얀 가늘고 뾰족한 빛조각'(44579 스샷) 제거 → 자연 초록 풀잎 */
  const grassBladeCol = new THREE.Color(0x6fb84c); try { if (grassBladeCol.convertSRGBToLinear) grassBladeCol.convertSRGBToLinear(); } catch (e) {}
  const windMat = new THREE.MeshStandardMaterial({ color: grassBladeCol, roughness: 0.9, envMapIntensity: 0.25 });
  try {
    windMat.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = W.windUniform;
      sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float wpx = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.29;\n float wsw = sin(uWind * 1.9 + wpx) * 0.6 + sin(uWind * 3.3 + wpx * 1.7) * 0.3;\n transformed.x += wsw * 0.32 * max(transformed.y, 0.0);\n transformed.z += wsw * 0.18 * max(transformed.y, 0.0);\n#endif');
    };
  } catch (e) {}
  const grassI = new THREE.InstancedMesh(bladeGeo, windMat, 720);
  for (let i = 0; i < 720; i++) {
    let x, z, g3 = 0;
    do { if (i < 120) { const a = rng() * TAU, r = 4 + rng() * 18; x = Fd.MEADOW.x + Math.cos(a) * r; z = Fd.MEADOW.z + Math.sin(a) * r * 0.85; } else { x = (rng() * 2 - 1) * 58; z = (rng() * 2 - 1) * 58; } } while (blocked(x, z, -0.6) && g3++ < 10);
    const sc4 = 0.7 + rng() * 1.2; p4.set(x, 0, z); q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * TAU); s4.set(sc4, sc4 * (0.8 + rng() * 0.7), sc4); m4.compose(p4, q4, s4); grassI.setMatrixAt(i, m4);
  }
  grassI.castShadow = false; grassI.receiveShadow = true; /* v90: 풀 인스턴스 그림자 캐스터 제외(모바일 그림자 패스 절감) */ grassI.instanceMatrix.needsUpdate = true; sc.add(grassI); Fd.instGrass = grassI;
  // 꽃 170개
  const flowerI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 7, 5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, envMapIntensity: 0.3 }), 170);
  const flPal = [0xff7fa8, 0xffe066, 0x8fd3ff, 0xffa25c, 0xffffff, 0xc8a2ff];
  for (let i = 0; i < 170; i++) {
    let x, z, g4 = 0;
    do { if (i < 90) { const a = rng() * TAU, r = 1.5 + rng() * 16; x = Fd.MEADOW.x + Math.cos(a) * r; z = Fd.MEADOW.z + Math.sin(a) * r * 0.85; } else { x = (rng() * 2 - 1) * 56; z = (rng() * 2 - 1) * 56; } } while (blocked(x, z, -0.4) && g4++ < 10);
    p4.set(x, 0.3, z); s4.setScalar(0.7 + rng() * 0.8); q4.identity(); m4.compose(p4, q4, s4); flowerI.setMatrixAt(i, m4);
    col4.setHex(flPal[(i * 7) % flPal.length]); flowerI.setColorAt(i, col4);
  }
  flowerI.castShadow = false; flowerI.instanceMatrix.needsUpdate = true; /* v90: 꽃 캐스터 제외 */ if (flowerI.instanceColor) flowerI.instanceColor.needsUpdate = true; sc.add(flowerI);

  /* ================================================================ v58(#43338 · #43340): 풍경 다양화 —
     둥근 활엽수 · 열매 나무 · 관목 · 나무 울타리 · 우물/천막/제재소/수레 + 가로등 — 전부 저비용 인스턴싱/기존 팩 */
  const _spotFree = (x, z, pad, minTree) => {
    const pd = pad || 0;
    if (blocked(x, z, pd)) return true;
    for (const q of treeSpots) if (Math.hypot(q[0] - x, q[1] - z) < (minTree || 2.4) + pd) return true;
    for (const q of Fd.treeCols) if (Math.hypot(q.x - x, q.z - z) < 1.6 + pd) return true;
    for (const q of Fd.rocks) if (Math.hypot(q.x - x, q.z - z) < 1.5 + pd) return true;
    return false;
  };
  const _instFadeReg = (meshes, spots, radius) => {
    try {
      const attrs = meshes.map(mm => { const f = _mkInstFade(mm, spots.length); return [f]; });
      /* v82: 반경을 나무 크기(스케일)에 맞춰 계산 — 작은 나무만 페이드되고 큰 활엽수 캐노피엔 걸리던 빈틈 제거 */
      const rOf = typeof radius === 'function' ? radius : () => (radius || 1.15);
      spots.forEach((sp, i) => { const x = sp[0], z = sp[1]; Fd.occluders.push({ kind: 'inst', x: x, z: z, r: rOf(sp, i), cur: 1, _last: 1, _hit: false, _flag: false, attrs: attrs.map(a => [a[0], i]), mesh: meshes[meshes.length - 1] }); });
    } catch (e) {}
  };
  const mkColors = (mesh, spots, fn) => {
    for (let i = 0; i < spots.length; i++) { fn(i); mesh.setColorAt(i, col4); }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  const tmpV = new THREE.Vector3();

  // ① 둥근 활엽수 54그루 — 갈색 줄기 + 울퉁불퉁한 둥근 잎덩어리 2겹
  const broadSpots = []; let bg = 0;
  while (broadSpots.length < 76 && bg++ < 8000) {
    let x, z; const r0 = rng();
    if (broadSpots.length < 36) { const a = rng() * TAU, r = 5 + rng() * 26; x = Fd.FOREST.x + Math.cos(a) * r; z = Fd.FOREST.z + Math.sin(a) * r; }
    else if (broadSpots.length < 58) { const a = rng() * TAU, r = 7 + rng() * 17; x = Fd.MEADOW.x + Math.cos(a) * r; z = Fd.MEADOW.z + Math.sin(a) * r * 0.8; }
    else { x = (r0 * 2 - 1) * 56; z = (rng() * 2 - 1) * 56; }
    if (Math.abs(x) > 57 || Math.abs(z) > 57 || Math.abs(x) < 15.3 && Math.abs(z) < 15.3) continue;
    if (inVillageTreeZone(x, z)) continue;
    if (_spotFree(x, z, 0.4)) continue;
    if (Math.abs(x) < 11.5 && z < -13 && z > -92) continue;
    if (broadSpots.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.0)) continue;
    broadSpots.push([x, z, 0.78 + rng() * 0.55]);
  }
  const bTrunkGeo = new THREE.CylinderGeometry(0.2, 0.33, 2.1, 7); bTrunkGeo.translate(0, 1.05, 0);
  const bCanGeo = new THREE.IcosahedronGeometry(1.5, 1); bCanGeo.scale(1, 0.92, 1); bCanGeo.translate(0, 3.15, 0);
  const bCan2Geo = new THREE.IcosahedronGeometry(0.95, 1); bCan2Geo.translate(0.82, 2.55, 0.32);
  const bTrunks = new THREE.InstancedMesh(bTrunkGeo, new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.92 }), broadSpots.length);
  const bCanopy = new THREE.InstancedMesh(bCanGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, envMapIntensity: 0.22, flatShading: true }), broadSpots.length);
  const bCanopy2 = new THREE.InstancedMesh(bCan2Geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, envMapIntensity: 0.22, flatShading: true }), broadSpots.length);
  broadSpots.forEach(([x, z, s], i) => {
    q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * TAU); p4.set(x, 0, z); s4.set(s, s * (0.92 + rng() * 0.36), s); m4.compose(p4, q4, s4);
    bTrunks.setMatrixAt(i, m4); bCanopy.setMatrixAt(i, m4); bCanopy2.setMatrixAt(i, m4);
    col4.setHSL(0.325 + rng() * 0.07, 0.50 + rng() * 0.14, 0.20 + rng() * 0.09); bCanopy.setColorAt(i, col4);
    col4.setHSL(0.31 + rng() * 0.07, 0.52 + rng() * 0.14, 0.24 + rng() * 0.09); bCanopy2.setColorAt(i, col4);
    Fd.treeCols.push({ x, z, r: 0.34 * s + 0.3 });
  });
  [bTrunks, bCanopy, bCanopy2].forEach(mm => { mm.castShadow = true; mm.receiveShadow = true; mm.instanceMatrix.needsUpdate = true; if (mm.instanceColor) mm.instanceColor.needsUpdate = true; sc.add(mm); });
  _instFadeReg([bTrunks, bCanopy, bCanopy2], broadSpots, (sp) => 1.5 * sp[2] + 0.15);

  // ② 열매 나무 26그루 — 밝은 초록 캐노피 + 빨간/주황 열매(인스턴스)
  const fruitSpots = []; let fg = 0;
  while (fruitSpots.length < 34 && fg++ < 5000) {
    let x, z; const r0 = rng();
    if (fruitSpots.length < 16) { const a = rng() * TAU, r = 6 + rng() * 15; x = Fd.MEADOW.x + Math.cos(a) * r * 0.9; z = Fd.MEADOW.z + Math.sin(a) * r * 0.8; }
    else { x = (r0 * 2 - 1) * 50; z = (rng() * 2 - 1) * 50; }
    if (Math.abs(x) > 52 || Math.abs(z) > 52) continue;
    if (inVillageTreeZone(x, z)) continue;
    if (_spotFree(x, z, 0.4, 2.6)) continue;
    if (Math.abs(x) < 11.5 && z < -13 && z > -92) continue;
    if (fruitSpots.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.8)) continue;
    fruitSpots.push([x, z, 0.85 + rng() * 0.4]);
  }
  const fTrunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 1.75, 7); fTrunkGeo.translate(0, 0.875, 0);
  const fCanGeo = new THREE.IcosahedronGeometry(1.22, 1); fCanGeo.scale(1.05, 0.95, 1.05); fCanGeo.translate(0, 2.52, 0);
  const fTrunks = new THREE.InstancedMesh(fTrunkGeo, new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.92 }), fruitSpots.length);
  const fCanopy = new THREE.InstancedMesh(fCanGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, envMapIntensity: 0.22, flatShading: true }), fruitSpots.length);
  const fFruit = new THREE.InstancedMesh(new THREE.SphereGeometry(0.125, 6, 5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, envMapIntensity: 0.3, emissive: 0x330a00, emissiveIntensity: 0.25 }), fruitSpots.length * 7);
  const _frPal = [0xff4e3a, 0xff7a3a, 0xffd23c, 0xff5b6e];
  fruitSpots.forEach(([x, z, s], i) => {
    q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * TAU); p4.set(x, 0, z); s4.set(s, s * (0.9 + rng() * 0.3), s); m4.compose(p4, q4, s4);
    fTrunks.setMatrixAt(i, m4); fCanopy.setMatrixAt(i, m4);
    col4.setHSL(0.29 + rng() * 0.065, 0.56 + rng() * 0.12, 0.27 + rng() * 0.08); fCanopy.setColorAt(i, col4);
    for (let k = 0; k < 7; k++) {
      const a = k * 0.897 + i * 0.6, yy = 1.95 + ((k * 37) % 9) * 0.105, rr = 1.06 * Math.sqrt(Math.max(0.05, 1 - Math.pow((yy - 2.52) / 1.22, 2)));
      tmpV.set(Math.cos(a) * rr, yy, Math.sin(a) * rr); tmpV.multiplyScalar(s); tmpV.x += x; tmpV.z += z;
      p4.set(tmpV.x, tmpV.y, tmpV.z); q4.identity(); s4.setScalar(0.85 + ((k * 13) % 5) * 0.07); m4.compose(p4, q4, s4); fFruit.setMatrixAt(i * 7 + k, m4);
      col4.setHex(_frPal[(k + i) % _frPal.length]); fFruit.setColorAt(i * 7 + k, col4);
    }
    Fd.treeCols.push({ x, z, r: 0.32 * s + 0.28 });
  });
  [fTrunks, fCanopy, fFruit].forEach(mm => { mm.castShadow = true; mm.receiveShadow = true; mm.instanceMatrix.needsUpdate = true; if (mm.instanceColor) mm.instanceColor.needsUpdate = true; sc.add(mm); });
  _instFadeReg([fTrunks, fCanopy], fruitSpots, (sp) => 1.22 * sp[2] + 0.15);

  // ③ 둥굴 관목 96개 — 숲 가장자리·길가·광장 바깥 잔디
  const shrubSpots = []; let sg = 0;
  while (shrubSpots.length < 120 && sg++ < 6000) {
    const x = (rng() * 2 - 1) * 56, z = (rng() * 2 - 1) * 56;
    if (Math.hypot(x, z) < 14.7) continue;
    if (inVillageTreeZone(x, z)) continue;   /* v170(#44506): 마을 안 관목은 마을 확장 모듈이 정돈 배치 — world 관목은 바깥 숲으로 */
    if (blocked(x, z, -0.45)) continue;
    if (Math.hypot(x - Fd.POND.x, z - Fd.POND.z) < Fd.POND.r + 1.2) continue;
    if (Fd.treeCols.some(q => Math.hypot(q.x - x, q.z - z) < 0.9)) continue;
    shrubSpots.push([x, z, 0.65 + rng() * 0.85]);
  }
  const shrubGeo = new THREE.IcosahedronGeometry(0.55, 0); shrubGeo.scale(1.35, 0.82, 1.2); shrubGeo.translate(0, 0.3, 0);
  const shrubI = new THREE.InstancedMesh(shrubGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, envMapIntensity: 0.2, flatShading: true }), shrubSpots.length);
  shrubSpots.forEach(([x, z, s], i) => {
    q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * TAU); p4.set(x, 0, z); s4.set(s, s * (0.8 + rng() * 0.35), s); m4.compose(p4, q4, s4); shrubI.setMatrixAt(i, m4);
    col4.setHSL(0.30 + rng() * 0.09, 0.46 + rng() * 0.18, 0.19 + rng() * 0.10); shrubI.setColorAt(i, col4);
  });
  shrubI.castShadow = true; shrubI.receiveShadow = true; shrubI.instanceMatrix.needsUpdate = true; if (shrubI.instanceColor) shrubI.instanceColor.needsUpdate = true; sc.add(shrubI);

  // ④ 나무 울타리 — 초원 천막 앞 + 바람개비 뒤 목책 (기둥·가로대 인스턴스)
  const fenceLines = [
    [[29.6, -16.9], [32.7, -16.5], [35.6, -17.2], [37.3, -19.4]],
    [[19.2, -28.4], [23.2, -30.2], [27.8, -31.0], [32.6, -30.2], [35.0, -28.6]]
  ];
  const fPosts = [], fRails = [];
  const _fenceBlocked = (x, z) => Fd.treeCols.some(q => Math.hypot(q.x - x, q.z - z) < 0.62) || Fd.rocks.some(rk => Math.hypot(rk.x - x, rk.z - z) < rk.r + 0.4) || Fd.v58Props.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] * 0.75);
  fenceLines.forEach(line => {
    let prev = null;
    for (let sIdx = 0; sIdx < line.length - 1; sIdx++) {
      const [ax, az] = line[sIdx], [bx, bz] = line[sIdx + 1]; const segL = Math.hypot(bx - ax, bz - az); const n = Math.max(1, Math.round(segL / 0.92));
      for (let k = (sIdx === 0 ? 0 : 1); k <= n; k++) {
        const u = k / n; const px = ax + (bx - ax) * u, pz = az + (bz - az) * u;
        if (_fenceBlocked(px, pz)) { prev = null; continue; }
        fPosts.push([px, pz]);
        if (prev) {
          const mx = (px + prev[0]) / 2, mz = (pz + prev[1]) / 2, len = Math.hypot(px - prev[0], pz - prev[1]), ang = Math.atan2(px - prev[0], pz - prev[1]);
          fRails.push([mx, mz, ang, len]);
        }
        prev = [px, pz];
      }
    }
  });
  const postGeo = new THREE.BoxGeometry(0.13, 0.92, 0.13); postGeo.translate(0, 0.46, 0);
  const railGeoF = new THREE.BoxGeometry(0.065, 0.1, 1); railGeoF.translate(0, 0, 0.5);
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0xa9743f, roughness: 0.9, envMapIntensity: 0.18 });
  const postI = new THREE.InstancedMesh(postGeo, fenceMat, Math.max(1, fPosts.length));
  const railI = new THREE.InstancedMesh(railGeoF, fenceMat, Math.max(1, fRails.length * 2));
  fPosts.forEach(([x, z], i) => { p4.set(x, 0, z); q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * 0.3); s4.set(1, 0.94 + rng() * 0.14, 1); m4.compose(p4, q4, s4); postI.setMatrixAt(i, m4); });
  fRails.forEach(([x, z, ang, len], i) => {
    q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang);
    p4.set(x, 0.70, z); s4.set(1, 1, len); m4.compose(p4, q4, s4); railI.setMatrixAt(i, m4);
    p4.set(x, 0.38, z); s4.set(1, 1, len); m4.compose(p4, q4, s4); railI.setMatrixAt(fRails.length + i, m4);
  });
  [postI, railI].forEach(mm => { mm.castShadow = true; mm.receiveShadow = true; mm.instanceMatrix.needsUpdate = true; sc.add(mm); });
  Fd.v58Fence = { posts: fPosts.length, rails: fRails.length };

  // ⑤ 그라운디드 KK 소품 — 우물 · 천막 · 제재소 · 수레 · 보물상자 (put 은 위에서 정의된 공용 헬퍼)
  put('building_well_green', -15.8, 10.6, { h: 2.4, ry: 0.5, center: true }); solid(-15.8, 10.6, 1.55, 'well');
  put('tent', 33.4, -20.2, { h: 2.1, ry: 0.35, center: true }); solid(33.4, -20.2, 1.8, 'tent');
  put('building_lumbermill_green', 38.2, -30.2, { h: 4.4, ry: 2.3, center: true }); solid(38.2, -30.2, 2.35, 'building');
  put('wheelbarrow', 36.3, -26.3, { h: 0.9, ry: 2.1, center: true }); solid(36.3, -26.3, 0.68, 'prop');
  put('chest', 30.6, -18.8, { h: 0.7, ry: 0.7, center: true }); solid(30.6, -18.8, 0.56, 'chest');

  // ⑥ 가로등 추가 — 길목·초원·숲 입구 (같은 디자인, 그림자 켬)
  [[-11.2, 13.6], [8.2, -9.4], [19.8, -13.6], [-20.2, 21.0], [30.8, -22.6], [-4.2, -11.8], [14.6, 14.2], [-14.8, -16.2]].forEach(([x, z], i) => {
    solid(x, z, 0.26, 'lamp');
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.095, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0x4a5260, roughness: 0.45, metalness: 0.55 })); pole.position.set(x, 1.3, z); pole.castShadow = true; pole.receiveShadow = true; sc.add(pole);
    const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffd88a, emissiveIntensity: 0.75, roughness: 0.35 })); lampGlow.position.set(x, 2.72, z); lampGlow.castShadow = true; sc.add(lampGlow);
    if (Fd.lampMats) Fd.lampMats.push(lampGlow.material);
    { const gs = W.fx3dGlow(x, 2.76, z, 0xffcf7a, 2.0, 0.06, { own: true, parent: sc }); if (Fd.lampGlows) Fd.lampGlows.push(gs); }
  });
  // 꽃잎 · 바람 Points
  const petalN = 140; const petalPos = new Float32Array(petalN * 3); Fd.petalData = [];
  for (let i = 0; i < petalN; i++) { const x = rand(-30, 30), z = rand(-30, 30), y = rand(0.4, 3.4); petalPos[i * 3] = x; petalPos[i * 3 + 1] = y; petalPos[i * 3 + 2] = z; Fd.petalData.push({ x, y, z, ph: Math.random() * 6, sp: 0.7 + Math.random() * 0.8 }); }
  const petalGeo = new THREE.BufferGeometry(); petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petalTexP = canvasTex(32, 32, (x2) => { x2.clearRect(0, 0, 32, 32); x2.fillStyle = '#ffd6e4'; x2.beginPath(); x2.ellipse(16, 16, 6, 11, 0.6, 0, TAU); x2.fill(); x2.fillStyle = '#fff0b8'; x2.beginPath(); x2.ellipse(16, 16, 2.5, 5, 0.6, 0, TAU); x2.fill(); });
  const petals = new THREE.Points(petalGeo, new THREE.PointsMaterial({ map: petalTexP, size: 0.34, transparent: true, opacity: 0.9, depthWrite: false, alphaTest: 0.05 })); petals.frustumCulled = false; sc.add(petals); Fd.petals = petals;
  // 반딧불
  const ffGeo = new THREE.BufferGeometry(); const ffN = 120; const ffPos = new Float32Array(ffN * 3);
  for (let i = 0; i < ffN; i++) { ffPos[i * 3] = rand(-58, 58); ffPos[i * 3 + 1] = rand(0.4, 2.2); ffPos[i * 3 + 2] = rand(-58, 58); }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const fireflies = new THREE.Points(ffGeo, new THREE.PointsMaterial({ map: W.ASSETS.vfx.spark_01 || null, color: 0xfff2a0, size: 0.34, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); fireflies.frustumCulled = false; sc.add(fireflies); Fd.fireflies = fireflies;
  /* v80: 햇살 먼지(갓레이 모트) — 플레이어 주변 15m 안을 천천히 떠도는 작은 황금 반짝이 46개 (Points 1콜 · 밤에는 은은하게) */
  const moteN = 46; const motePos = new Float32Array(moteN * 3); Fd.moteData = [];
  for (let i = 0; i < moteN; i++) { const ma = Math.random() * TAU, mr = Math.random() * 14; const mx = Math.cos(ma) * mr, mz = Math.sin(ma) * mr, my = 0.5 + Math.random() * 3.2; motePos[i * 3] = mx; motePos[i * 3 + 1] = my; motePos[i * 3 + 2] = mz; Fd.moteData.push({ x: mx, y: my, z: mz, ph: Math.random() * 6, sp: 0.35 + Math.random() * 0.55 }); }
  const moteGeo = new THREE.BufferGeometry(); moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ map: W.vfxTex ? W.vfxTex('spark_01') : (W.ASSETS.vfx.spark_01 || null), color: 0xfff4cc, size: 0.17, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); motes.frustumCulled = false; sc.add(motes); Fd.motes = motes;
  /* v88: 구역별 분위기 파티클 — 속삭임 숲(떠다니는 나뭇잎) · 깊은 숲(빛가루) · 바람 언덕(민들레 씨) · 모래 해안(모래 먼지) · 달빛 연못/호수(물빛) · 고대 유적(불티) · 햇살 들판(꽃가루)
     Points 1드로우콜 × 8 (각 32~44개) · 플레이어가 구역 근처일 때만 갱신 → 성능 부담 0 */
  Fd.zoneFx = [];
  try {
    const leafTex = canvasTex(32, 32, (x2) => { x2.clearRect(0, 0, 32, 32); x2.fillStyle = '#a6e36a'; x2.beginPath(); x2.ellipse(16, 16, 6, 12, 0.7, 0, TAU); x2.fill(); x2.fillStyle = '#e8ffb8'; x2.beginPath(); x2.ellipse(16, 16, 2, 6.5, 0.7, 0, TAU); x2.fill(); });
    const seedTex = canvasTex(32, 32, (x2) => { x2.clearRect(0, 0, 32, 32); x2.fillStyle = 'rgba(255,255,255,.95)'; x2.beginPath(); x2.arc(16, 16, 4, 0, TAU); x2.fill(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; x2.strokeStyle = 'rgba(255,255,255,.85)'; x2.lineWidth = 1.2; x2.beginPath(); x2.moveTo(16, 16); x2.lineTo(16 + Math.cos(a) * 12, 16 + Math.sin(a) * 12); x2.stroke(); } });
    const softTex = W.vfxTex ? W.vfxTex('glow') : (W.ASSETS.vfx.spark_01 || null);
    /* v89: 눈송이 결정 텍스처 (6갈래) */
    const snowTex = canvasTex(32, 32, (x2) => { x2.clearRect(0, 0, 32, 32); x2.fillStyle = 'rgba(255,255,255,.98)'; x2.beginPath(); x2.arc(16, 16, 4.6, 0, TAU); x2.fill(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; x2.strokeStyle = 'rgba(255,255,255,.95)'; x2.lineWidth = 2.2; x2.lineCap = 'round'; x2.beginPath(); x2.moveTo(16 + Math.cos(a) * 5, 16 + Math.sin(a) * 5); x2.lineTo(16 + Math.cos(a) * 14, 16 + Math.sin(a) * 14); x2.stroke(); x2.beginPath(); x2.moveTo(16 + Math.cos(a) * 9.5, 16 + Math.sin(a) * 9.5); x2.lineTo(16 + Math.cos(a + 0.65) * 12.4, 16 + Math.sin(a + 0.65) * 12.4); x2.stroke(); } });
    const defs = [
      { key: 'forest', cx: -36, cz: -34, R: 22, n: 44, kind: 'leaf', color: 0xbfe88a, size: 0.34, map: leafTex, op: 0.92, add: false },
      { key: 'deepforest', cx: -72, cz: -62, R: 26, n: 40, kind: 'spore', color: 0xd8ffb0, size: 0.24, map: softTex, op: 0.72, add: true },
      { key: 'hill', cx: 74, cz: -56, R: 22, n: 42, kind: 'dandelion', color: 0xffffff, size: 0.3, map: seedTex, op: 0.85, add: false },
      { key: 'shore', cx: 74, cz: -56, R: 22, n: 36, kind: 'sand', color: 0xffe9b8, size: 0.2, map: softTex, op: 0.55, add: true },
      { key: 'pond', cx: -30, cz: 24, R: 13, n: 32, kind: 'water', color: 0xbfefff, size: 0.26, map: softTex, op: 0.78, add: true },
      { key: 'lake', cx: -66, cz: 56, R: 19, n: 36, kind: 'water', color: 0xbfefff, size: 0.28, map: softTex, op: 0.78, add: true },
      { key: 'ruins', cx: 34, cz: 32, R: 15, n: 34, kind: 'ember', color: 0xffc06a, size: 0.24, map: softTex, op: 0.82, add: true },
      { key: 'meadow', cx: 30, cz: -26, R: 18, n: 36, kind: 'pollen', color: 0xfff2a8, size: 0.22, map: softTex, op: 0.62, add: true },
      { key: 'snowfield', cx: 46, cz: -74, R: 20, n: 44, kind: 'snow', color: 0xffffff, size: 0.32, map: snowTex, op: 0.96, add: false }   /* v89: 서리 설원 눈송이 44개 */
    ];
    defs.forEach((d) => {
      const pos = new Float32Array(d.n * 3); const data = [];
      for (let i = 0; i < d.n; i++) { const px = rand(-12, 12), py = (d.kind === 'sand' || d.kind === 'water') ? rand(0.15, 0.7) : rand(0.4, 3.6), pz = rand(-12, 12); pos[i * 3] = px; pos[i * 3 + 1] = py; pos[i * 3 + 2] = pz; data.push({ x: px, y: py, z: pz, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 0.8 }); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ map: d.map || null, color: d.color, size: d.size, transparent: true, opacity: 0, depthWrite: false, alphaTest: d.add ? 0 : 0.04, blending: d.add ? THREE.AdditiveBlending : THREE.NormalBlending });
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; sc.add(pts);
      Fd.zoneFx.push({ def: d, pts, data, op: 0 });
    });
  } catch (e) {}

  /* ---- 포털 비콘 (문 앞 부드러운 발광 링) ---- */
  const mkBeacon = (x, z, color) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.92, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.12, z); sc.add(ring);   /* v171(44579): 0.07 → 0.12 — 광장 코블(0.04)·흙길(0.075) 위로 분리(겹침 깜빡임 0) */
    const ring2 = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    ring2.rotation.x = -Math.PI / 2; ring2.position.set(x, 0.11, z); sc.add(ring2);
    Fd.beacons.push({ x, z, ring, ring2, ph: Math.random() * 6 });
  };
  mkBeacon(Fd.CAFE.doorX, Fd.CAFE.doorZ, 0xffd45e);
  mkBeacon(Fd.ARENA.dx, Fd.ARENA.dz, 0xff9a7a);
  mkBeacon(Fd.ARCADE.dx, Fd.ARCADE.dz, 0x63c7f5);
  mkBeacon(Fd.DUNGEON.dx, Fd.DUNGEON.dz, 0xb08cff);

  /* ---- 히어로 · FX · 안내 도깨비불 ---- */
  Fd.hero = (W.makeClassHero ? W.makeClassHero((D.game.hero || {}).cls || 'knight') : W.makeHero());
  if (Fd.hero) { Fd.hero.group.position.set(Fd.player.x, 0, Fd.player.z); sc.add(Fd.hero.group); }
  Fd.fx = W.makeFx3D(sc, W.createFX(sc));   /* v165: 스프라이트 풀 → 3D 퍼사드(LowPolyVFX 파편 · 프레임 예산 고 5/저 3) */
  Fd.labels = [];
  /* v95(#55264·#55278·#55289): 가이드 요정 → 날개 달린 미니 드래곤(Quaternius Animated Monsters 'Dragon', CC0 1.0) 0.48m — 별도 날개 합성 없이 GLB 원본 그대로.
     드래곤 GLB 로드 실패 시에만 지체 없이 미니 사자(lion.glb 0.42m) + 기존 2장 새날개(ExtrudeGeometry) 폴백. */
  const fairy = new THREE.Group();
  const fairyWings = [];
  let fairyPet = null, fairyKind = 'none';
  try {
    /* v121: 가이드 요정 = Quaternius Ultimate Monsters 비행 드래곤(flying/dragon lite) — v134(#62359): 0.50m → 0.29m(≈58%, 42% 축소)로 주인공 머리·어깨를 가리지 않게 */
    const mc = W.monClone ? W.monClone('flying/dragon', { h: 0.29, shadow: false, center: true }) : null;
    if (mc) {
      mc.group.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
      fairy.add(mc.group); fairyPet = mc.group; fairyKind = 'mini-dragon';
      const a0 = mc.acts.idle || mc.acts.run || null;
      if (a0) { a0.play(); Fd._fairyMixer = mc.mixer; Fd._fairyClip = (a0.getClip() && a0.getClip().name) || ''; }
    }
  } catch (e) { fairyPet = null; fairyKind = 'none'; }
  if (!fairyPet) { /* 폴백: 모델 미로드 시 작은 크림 구체 */ const fb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.82 })); fairy.add(fb); fairyKind = 'orb'; }
  const fGlow = W.fx3dGlow(0, 0.012, -0.045, 0xffe9a8, 0.32, 0.14, { parent: fairy }); /* v134: 발광·그림자 프록시도 비례 축소 */
  fairy.scale.setScalar(1.0);
  fairy.visible = false; sc.add(fairy); Fd.guideOrb = fairy; Fd.guideWings = fairyWings;
  Fd._fairyKind = fairyKind;
  // 흐르는 황금빛 점선 길잡이 (히어로 발밑 → 목표)
  const dotGeo = new THREE.CircleGeometry(0.19, 14);
  const guideDots = [];
  for (let i = 0; i < 16; i++) {
    const dm = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb52e : 0xffd24a, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
    dm.rotation.x = -Math.PI / 2; dm.visible = false; dm.renderOrder = 3; sc.add(dm); guideDots.push(dm);
  }
  Fd.guideDots = guideDots;
  // 목표 지점 은은한 황금 빛기둥
  const beamTex = canvasTex(32, 128, (x2, w2, h2) => {
    x2.clearRect(0, 0, w2, h2); const gr = x2.createLinearGradient(0, 0, 0, h2);
    gr.addColorStop(0, 'rgba(255,214,100,0)'); gr.addColorStop(0.5, 'rgba(255,206,86,0.35)'); gr.addColorStop(1, 'rgba(255,224,120,0.92)');
    x2.fillStyle = gr; x2.fillRect(0, 0, w2, h2);
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.95, 5.2, 20, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffd45e, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.set(0, 2.6, 0); beam.visible = false; sc.add(beam); Fd.guideBeam = beam;
  Fd.guideArrow = [];
  /* v58: 필드 전체 PBR — 남은 MeshStandard 재질의 환경맵 세기를 0.28 로 낮춰 과노출을 막는다 (반투명 물·유리·커스텀 셰이더는 보존) */
  try { let envFixed = 0; sc.traverse(o => { if (!(o.isMesh || o.isSkinnedMesh || o.isInstancedMesh)) return; const mm = o.material; const arr = Array.isArray(mm) ? mm : [mm]; arr.forEach(m => { if (m && m.isMeshStandardMaterial && !m.transparent && !m.userData._envKeep && (m.envMapIntensity == null || m.envMapIntensity > 0.25)) { m.envMapIntensity = 0.2; envFixed++; } }); }); Fd.toonCount = 0; Fd.pbrEnvFixed = envFixed; } catch (e) {}
  return sc;
};

/* 히어로 (KayKit knight — 18클립 슬림본) */
W.makeHero = function(){
  const g = W.ASSETS.hero; if (!g) return null;
  const model = THREE.SkeletonUtils.clone(g.scene);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model); const rawH = Math.max(0.01, box.max.y - box.min.y);
  const s = 1.42 / rawH; model.scale.setScalar(s); model.position.y = -box.min.y * s;
  model.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) { let mm = o.material.clone(); mm.userData = mm.userData || {}; if (mm.envMapIntensity != null) mm.envMapIntensity = 0.75; if (mm.map) mm.map = W._aniso(mm.map, 4); if (W.toonifyMat) mm = W.toonifyMat(mm); o.material = mm; } } });
  const mixer = new THREE.AnimationMixer(model);
  const acts = {}; const byName = {}; (g.animations || []).forEach(c => byName[c.name] = c);
  ['Idle', 'Walking_A', 'Running_A', 'Jump_Full_Short', 'Cheer', 'Interact'].forEach(n => { if (byName[n]) acts[n] = mixer.clipAction(byName[n]); });
  if (acts.Idle) acts.Idle.play();
  const group = new THREE.Group(); group.add(model);
  return { group, model, mixer, acts, cur: 'Idle', height: 1.42,
    play(n, ts){ const a = acts[n] || acts.Idle; if (!a) return; if (this.cur === n) { if (ts) a.timeScale = ts; return; } const pv = acts[this.cur]; a.reset(); a.timeScale = ts || 1; if (pv && pv.isRunning()) { a.play(); try { a.crossFadeFrom(pv, 0.12, false); } catch (e) {} } else { a.fadeIn(0.12).play(); } this.cur = n; },
    update(dt){ if (mixer) mixer.update(dt); } };
};

/* v78: 보유 3D 몬스터 팩 공용 헬퍼 — 미스터리 7클래스(GLB 클립 없음)에 스켈레톤 리그 클립을 같은 뼈 이름으로 바인딩, 해양 생물은 idle 클립 사용 */
W.foeSharedClips = function(model, srcGltf){
  const out = {};
  try {
    if (!srcGltf || !srcGltf.animations) return out;
    const bones = new Set(); model.traverse(o => { if (o.name) bones.add(o.name); });
    srcGltf.animations.forEach(c => {
      try {
        const tr = c.tracks.filter(t => { const n = t.name || ''; const dot = n.lastIndexOf('.'); const node = n.substring(0, dot); const prop = dot >= 0 ? n.substring(dot + 1) : ''; return prop === 'quaternion' && bones.has(node) && !/^(root|hips)$/i.test(node); });
        if (tr.length) out[c.name] = new THREE.AnimationClip(c.name, c.duration, tr.map(t => t.clone()));
      } catch (e) {}
    });
  } catch (e) {}
  return out;
};
W.resolveFoeGltf = function(srcKey){
  const sk = W.ASSETS.skeletons || {}, foes = W.ASSETS.foes || {};
  return foes[srcKey] || sk[srcKey] || null;
};

/* 야생 팡팡 펫 배치 (아직 친구가 되지 않은 친구들 + 던전 보스 해금 희귀/신화) */
W.spawnWildPets = function(){
  const Fd = F; const sc = Fd.scene; if (!sc) return;
  Fd.wild.forEach(w => { try { sc.remove(w.pet.group); w.pet.dispose(); } catch (e) {} });
  Fd.wild = [];
  const addWild = (k, x, z, night, bonus) => {
    const def = D.PETS[k]; if (!def || D.hasPet(k)) return;
    const pet = W.makePet(k, { height: 0.78 }); if (!pet) return;
    pet.group.position.set(x, 0, z);
    W.addPetDecor(pet, def.rarity, 'none');
    W.addContactShadow(pet, 0.4, 0.7);
    sc.add(pet.group);
    Fd.wild.push({ key: k, def, pet, x, z, hx: x, hz: z, night: !!night, ph: Math.random() * 6, born: Fd.t, bonus: !!bonus });
  };
  D.PET_KEYS.forEach(k => { const def = D.PETS[k]; if (def.acquire.type !== 'wild') return; addWild(k, def.acquire.x, def.acquire.z, def.acquire.night, false); });
  D.dungeonWilds().forEach(w => addWild(w.key, w.x, w.z, false, true));
};

/* v142: 동행 펫 3마리 포메이션 — 좌우 날개(0·1번) + 바깥쪽 후미(2번). 가운데 통로(side 0)를 비워 카메라–주인공 시선을 가리지 않고, 슬롯 간 최소 1.2m 로 몸이 겹치지 않는다 */
W.PARTY_FORM = [
  { back: 1.22, side: -0.92 },
  { back: 1.22, side: 0.92 },
  { back: 2.06, side: -1.78 }
];
W.PARTY_SEP = 0.72;
W.partyFormation = function(slot, facing, px, pz){
  var n = W.PARTY_FORM.length; var f = W.PARTY_FORM[(((slot | 0) % n) + n) % n];
  var sf = Math.sin(facing || 0), cf = Math.cos(facing || 0);
  return { x: px - sf * f.back + cf * f.side, z: pz - cf * f.back - sf * f.side, back: f.back, side: f.side };
};
/* 동행 펫 (파티 최대 3) */
W.spawnPartyPets = function(){
  const Fd = F; const sc = Fd.scene; if (!sc) return;
  Fd.party.forEach(p => { try { sc.remove(p.pet.group); p.pet.dispose(); } catch (e) {} });
  Fd.party = [];
  const g = D.game;
  (g.party || []).slice(0, 3).forEach((uid, slot) => {
    const ent = D.petByUid(uid); if (!ent) return;
    const pet = W.makePet(ent.key, { height: 0.80 }); if (!pet) return;
    W.addPetDecor(pet, D.RARITY[D.PETS[ent.key].rarity], ent.aura);
    W.addContactShadow(pet, 0.38, 0.65);
    sc.add(pet.group);
    Fd.party.push({ uid, ent, pet, slot, x: Fd.player.x, z: Fd.player.z + 0.8 + slot * 0.7, ph: slot * 1.7, hopT: Math.random() });
  });
};

/* ---- 안내 도깨비불 목적지 후보 · 순환 ---- */
W.guideTargets = function(){
  const Fd = F; const p = Fd.player; const list = [];
  const st = D.currentStory();
  if (st) {
    if (st.id === 'friend') { const w = Fd.wild.filter(w => w.pet.group.visible && !(Fd.capture && Fd.capture.key === w.key)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (w) list.push({ id: 'wild:' + w.key, ko: w.def.ko + ' (야생)', x: w.x, z: w.z, kind: 'wild' }); }
    else if (st.id === 'battle') list.push({ id: 'arena', ko: '결투장', x: Fd.ARENA.dx, z: Fd.ARENA.dz, kind: 'arena' });
    else if (st.id === 'cafe') list.push({ id: 'cafe', ko: '내 카페', x: Fd.CAFE.doorX, z: Fd.CAFE.doorZ, kind: 'cafe' });
  }
  Fd.wild.filter(w => w.pet.group.visible).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 2).forEach(w => list.push({ id: 'wild:' + w.key, ko: w.def.ko + ' (야생)', x: w.x, z: w.z, kind: 'wild' }));
  list.push({ id: 'cafe', ko: '내 카페', x: Fd.CAFE.doorX, z: Fd.CAFE.doorZ, kind: 'cafe' });
  list.push({ id: 'arena', ko: '결투장', x: Fd.ARENA.dx, z: Fd.ARENA.dz, kind: 'arena' });
  list.push({ id: 'arcade', ko: '오락실', x: Fd.ARCADE.dx, z: Fd.ARCADE.dz, kind: 'arcade' });
  list.push({ id: 'dungeon', ko: '고대 던전', x: Fd.DUNGEON.dx, z: Fd.DUNGEON.dz, kind: 'dungeon' });
  list.push({ id: 'pond', ko: '달빛 연못', x: Fd.POND.x, z: Fd.POND.z, kind: 'zone' });
  list.push({ id: 'forest', ko: '속삭임 숲', x: Fd.FOREST.x, z: Fd.FOREST.z, kind: 'zone' });
  list.push({ id: 'ruins', ko: '고대 유적', x: Fd.RUINS.x, z: Fd.RUINS.z, kind: 'zone' });
  list.push({ id: 'meadow', ko: '햇살 들판', x: Fd.MEADOW.x, z: Fd.MEADOW.z, kind: 'zone' });
  list.push({ id: 'snowfield', ko: '서리 설원', x: Fd.SNOW.x, z: Fd.SNOW.z, kind: 'zone' }); /* v89 */
  const seen = {}; return list.filter(t => seen[t.id] ? false : (seen[t.id] = true));
};
W.currentGuide = function(){ const list = W.guideTargets(); if (!list.length) { F.guide = null; return null; } const i = ((F.guideIdx % list.length) + list.length) % list.length; const t = list[i]; F.guide = t; return t; };
W.cycleGuide = function(){
  const list = W.guideTargets(); if (!list.length) return null;
  F.guideIdx = (F.guideIdx + 1) % list.length; const t = W.currentGuide(); F.guideT = 0.6;
  if (t && F.fx) { F.fx.ring(t.x, t.z, { color: 0xffe08a, r0: 0.3, r1: 3.0, life: 0.8 }); F.fx.burst(t.x, 1.2, t.z, { color: 0xffe08a, count: 12, speed: 1.8, up: 2.2, size: 0.26, life: 0.7 }); }
  if (typeof D.UI !== 'undefined' && D.UI.toast && t) D.UI.toast('목표 전환 · ' + t.ko + ' 방향으로 천사 친구가 인도해요!', 'good');
  try { window.GameAudio && window.GameAudio.gem && window.GameAudio.gem(); } catch (e) {}
  try { if (W.fairySay) W.fairySay(W.fairyLine(), true); } catch (e) {}
  return t;
};
W.guideInfo = function(){ const t = F.guide; return t ? { id: t.id, ko: t.ko, x: +t.x.toFixed(1), z: +t.z.toFixed(1), kind: t.kind, orb: !!(F.guideOrb && F.guideOrb.visible), arrow: !!(F.guideDots && F.guideDots[0] && F.guideDots[0].visible), fairy: !!(F.guideOrb && F.guideOrb.visible), trail: !!(F.guideDots && F.guideDots[0] && F.guideDots[0].visible), beam: !!(F.guideBeam && F.guideBeam.visible), fairyYaw: F.guideOrb ? +F.guideOrb.rotation.y.toFixed(3) : null, fairyKind: F._fairyKind || null, fairyClip: F._fairyClip || null, wings: F.guideWings ? F.guideWings.length : 0, heroYaw: (F.hero && F.hero.group) ? +F.hero.group.rotation.y.toFixed(3) : null, facing: F.player ? +(+F.player.facing).toFixed(3) : null, say: F.fairySayText || '', sayOn: !!(F.fairySayText && F.fairySayT < F.fairySayDur), sayT: +(F.fairySayT || 0).toFixed(2), sayDur: +((F.fairySayDur || 0)).toFixed(2), sayCd: +((F.fairySayCd || 0)).toFixed(2), saySx: Math.round(F._fairySx || 0), saySy: Math.round(F._fairySy || 0) } : null; };

/* ---- v72(#53088): 요정 짧은 말풍선 — 상황별 한 줄 · 8~12초 쿨다운 · 클릭/이벤트 트리거 (전투·시야 방해 0) ---- */
const FAIRY_LINES = ['이쪽이야! ✨', '강아지가 기다려!', '오락실 가 볼까?', '앞에 적 조심!', '잘했어! 💛', '보물 상자다!'];
function _fairyBubbleEl(){
  const Fd = F; if (Fd._fairyBubble && document.body.contains(Fd._fairyBubble)) return Fd._fairyBubble;
  const layer = document.getElementById('emoteLayer') || document.body;
  let el = document.getElementById('fairyBubble');
  if (!el) { el = document.createElement('div'); el.id = 'fairyBubble'; el.className = 'fairy-say'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i class="fs-spark" aria-hidden="true">✦</i><span class="fs-tx"></span>'; layer.appendChild(el); }
  Fd._fairyBubble = el; return el;
}
W.fairySay = function(text, force){
  const Fd = F; if (!Fd || !Fd.guideOrb) return null;
  if (!(D.app && D.app.mode === 'field')) return null;
  try { if (D.game && D.game.settings && D.game.settings.showBubbles === false) return null; } catch (e) {}
  if (!force && Fd._fairySaysBlocked) return null;
  /* v172 병렬 5 (#44612·#44622): 월드 말풍선 전역 1개 — 요정 말풍선이 뜨면 펫·적·마을주민 말풍선을 내린다(최신 우선 교체) */
  try { if (D.UI && D.UI.clearWorldBubble) D.UI.clearWorldBubble(); } catch (e) {}
  const line = String(text || W.fairyLine() || FAIRY_LINES[0]).slice(0, 20);
  const el = _fairyBubbleEl(); const tx = el.querySelector('.fs-tx'); if (tx) tx.textContent = line;
  Fd.fairySayText = line; Fd.fairySayT = 0; Fd.fairySayDur = 2.8; Fd.fairySayLast = line; Fd.fairySayCd = 8 + Math.random() * 4;
  el.classList.add('on'); el.setAttribute('aria-hidden', 'false');
  return line;
};
W.fairyLine = function(){
  const Fd = F; const p = Fd.player || { x: 0, z: 0 }; const gt = Fd.guide;
  let line = '';
  try {
    const wv = W.wildV93; const pool = (wv && wv.pool) || [];
    for (let i = 0; i < pool.length; i++) { const m = pool[i]; if (m && m.active && !m.dying && m.hp > 0 && m.state && m.state !== 'idle' && Math.hypot(m.x - p.x, m.z - p.z) < 6) { line = '앞에 적 조심!'; break; } }
  } catch (e) {}
  if (!line && gt) {
    if (gt.kind === 'wild') line = String(gt.ko || '강아지').replace(' (야생)', '') + '가 기다려!';
    else if (gt.kind === 'arcade') line = '오락실 가 볼까?';
    else if (gt.kind === 'arena') line = '결투장 가자!';
    else if (gt.kind === 'cafe') line = '내 카페 가 볼까?';
    else if (gt.kind === 'dungeon') line = '던전 문이 저기야!';
    else line = '이쪽이야! ✨';
  }
  if (!line || line === Fd.fairySayLast) {
    const opts = FAIRY_LINES.filter(x => x !== Fd.fairySayLast);
    if (!line) line = opts[(Math.random() * opts.length) | 0] || FAIRY_LINES[0];
    else line = (gt && gt.kind === 'wild') ? '강아지가 기다려!' : '이쪽이야! ✨';
  }
  return line;
};
/* v104(#56600): 대사 카드·모달이 뜨는 순간 플로팅 힌트를 즉시 숨긴다 — 둘 중 1개만 표시(겹침 0) */
W.fairyHide = function(){
  try {
    const Fd = F; if (!Fd) return;
    Fd._fairySaysBlocked = true; Fd._fairyBlockVal = true; Fd._fairyBlockedVal = true; Fd._fairyBlockAt = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    Fd.fairySayT = Fd.fairySayDur || 0;
    const el = Fd._fairyBubble; if (el) { el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); el.style.opacity = '0'; }
  } catch (e) {}
};
function _fairySayBlocked(){
  const Fd = F; /* v106: Fd 미선언 ReferenceError 수정 — 모달/채팅 말풍선 차단이 실제로 동작하게 */
  try {
    /* v90: 매 프레임 querySelector → 스로틀 캐시(v104: 250→120ms, 카드 열림 즉시 반영) */
    const _now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (Fd._fairyBlockAt && _now - Fd._fairyBlockAt < 120) return !!Fd._fairyBlockedVal;
    Fd._fairyBlockAt = _now;
    Fd._fairyBlockVal = !!document.querySelector('.v9-modal.open, #arcadeHubModal.open, #creatorScr.open, #v96Cutscene, #hudMenu.open, #poke.on, .v9-poke.on, #bagModal.open, #menuModal.open, #codexModal.open, .dlg.open, .dlg.on');
    let _blocked = Fd._fairyBlockVal;
    if (!_blocked && document.body.classList.contains('cutting')) _blocked = true;
    if (!_blocked && D.UI && D.UI._bubbles && D.UI._bubbles.length) _blocked = true; /* 다른 NPC 말풍선과 겹침 방지 */
    /* v106: 채팅 말풍선이 활성일 때는 ✦ 강아지가 기다려! 를 숨긴다 (겹침 방지) */
    if (!_blocked && D.V105 && D.V105.chatActive && D.V105.chatActive()) _blocked = true;
    Fd._fairyBlockedVal = _blocked;
    return _blocked;
  } catch (e) {}
  return false;
}
let _fairyV3 = null;
function _fairySayTick(dt, t){
  const Fd = F; if (!Fd || !Fd.guideOrb) return;
  const inField = !!(D.app && D.app.mode === 'field');
  const orb = Fd.guideOrb; const vis = !!(inField && orb.visible && orb.parent);
  Fd._fairySaysBlocked = _fairySayBlocked();
  if (vis && Fd.cam) {
    try {
      Fd.cam.updateMatrixWorld();
      if (!_fairyV3) _fairyV3 = new THREE.Vector3();
      _fairyV3.set(orb.position.x, orb.position.y + 0.26, orb.position.z).project(Fd.cam);
      Fd._fairySx = (_fairyV3.x * 0.5 + 0.5) * window.innerWidth; Fd._fairySy = (-_fairyV3.y * 0.5 + 0.5) * window.innerHeight; Fd._fairyVis = _fairyV3.z < 1;
    } catch (e) {}
  } else Fd._fairyVis = false;
  if (inField) {
    if (vis) {
      const gid = (Fd.guide && Fd.guide.id) || '';
      if (gid && gid !== Fd._fairyGuideId) { const had = Fd._fairyGuideId !== undefined; Fd._fairyGuideId = gid; if (Fd.fairySayCd > 0.45) Fd.fairySayCd = had ? 0.45 : 0.45; }
    }
    if (Fd.fairySayCd > 0) Fd.fairySayCd -= dt;
    else if (vis && !Fd._fairySaysBlocked) W.fairySay(null);
  }
  const el = Fd._fairyBubble;
  if (el) {
    if (Fd.fairySayT < Fd.fairySayDur) {
      Fd.fairySayT += dt;
      const tt = Fd.fairySayT, dur = Fd.fairySayDur;
      const Wd = window.innerWidth, Hd = window.innerHeight;
      /* v172 병렬 5 (#44612·#44622): 요정 말풍선도 상단 중앙 안전 구역(top 18%~52%) 클램프 — ULT·스킬 버튼/조이스틱 침범 0 */
      let sx, sy;
      const _fx = Fd._fairySx || Wd / 2, _fy = (Fd._fairySy || Hd * 0.5) - 6;
      if (D.UI && typeof D.UI.worldBubbleSafe === 'function') { const _sf = D.UI.worldBubbleSafe(_fx, _fy, Wd, Hd, 150, 34); sx = _sf.x; sy = _sf.y; }
      else { sx = Math.max(78, Math.min(Wd - 78, _fx)); sy = Math.max(Hd * 0.18 + 34, Math.min(Hd * 0.52, _fy)); }
      const inn = Math.min(1, tt / 0.16), out = tt > dur - 0.4 ? Math.max(0, (dur - tt) / 0.4) : 1;
      const pop = 1 + 0.14 * Math.sin(Math.min(1, tt / 0.24) * Math.PI);
      el.style.transform = 'translate(-50%,-100%) translate(' + Math.round(sx) + 'px,' + Math.round(sy) + 'px) scale(' + (pop * (0.86 + 0.14 * inn)).toFixed(3) + ')';
      el.style.opacity = (vis && Fd._fairyVis && !Fd._fairySaysBlocked ? Math.min(1, inn) * out : 0).toFixed(2);
      if (tt >= dur) { el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); }
    } else if (el.classList.contains('on')) { el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); el.style.opacity = '0'; }
  }
}
/* 요정 클릭(탭) 트리거 — 캔버스 탭 위치가 요정 근처면 바로 한 줄 */
(function(){
  let tries = 0;
  const bind = () => {
    const cv = W.canvas; if (!cv) { if (tries++ < 40) setTimeout(bind, 250); return; }
    if (cv._fairyTapBound) return; cv._fairyTapBound = true;
    let sx = 0, sy = 0, st = 0, pid = null;
    cv.addEventListener('pointerdown', (e) => { if (D.app && D.app.mode === 'field' && pid == null) { pid = e.pointerId; sx = e.clientX; sy = e.clientY; st = performance.now(); } });
    cv.addEventListener('pointercancel', () => { pid = null; });
    cv.addEventListener('pointerup', (e) => {
      if (pid !== e.pointerId) return; pid = null;
      if (!(D.app && D.app.mode === 'field')) return;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10 || performance.now() - st > 450) return;
      const Fd = F; if (!Fd || !Fd.guideOrb || !Fd.guideOrb.visible || !Fd._fairyVis) return;
      if (Math.hypot(e.clientX - Fd._fairySx, e.clientY - (Fd._fairySy - 14)) < 46) { try { W.fairySay(null, true); } catch (er) {} }
    });
  };
  bind();
})();

/* ---- 카메라 (멀티터치 오빗 · 핀치 줌 · 자동 추적) ---- */
W.camInfo = function(){ const Fd = F; return { yaw: +Fd.camYaw.toFixed(3), pitch: +Fd.camPitch.toFixed(3), dist: +(Fd.camDist || 0).toFixed(2), fov: +Fd.cam.fov.toFixed(1), pos: Fd.cam.position.toArray().map(v => +v.toFixed(2)), basis: W.fieldBasis ? W.fieldBasis() : null }; };
W.setCam = function(o){ const Fd = F; if (!o) return W.camInfo(); if (o.yaw != null) Fd.camYaw = o.yaw; if (o.pitch != null) Fd.camPitch = clamp(o.pitch, 0.22, 1.32); if (o.dist != null) Fd.camDist = clamp(o.dist, 3.5, 42); Fd.camTouched = 2.5; return W.camInfo(); };
W.orbitCam = function(dx, dy, sens){ const Fd = F; const k = (sens || 1); Fd.camYaw -= dx * 0.0065 * k; Fd.camPitch = clamp(Fd.camPitch + dy * 0.0042 * k, 0.22, 1.32); Fd.camTouched = 2.2; };
W.zoomCam = function(pinchRatio){ const Fd = F; const base = Fd._pinchStartDist || Fd.camDist || 9.6; Fd.camDist = clamp(base * pinchRatio, 3.5, 42); Fd.camTouched = 2.0; return Fd.camDist; };
W.resetCam = function(){ const Fd = F; Fd.camYaw = 0; Fd.camPitch = 0.46; Fd.camDist = null; Fd.camTouched = 0; };
/* v9.5 (#39760/#39793): 모든 필드 진입 경로가 공유하는 카메라·이동 기준 초기화.
   카메라 yaw=0(남쪽 +z 뒤에서 북쪽 -z를 봄) → UP = 화면 안쪽(-z), RIGHT = 화면 오른쪽(+x). */
W.resetFieldCameraAndBasis = function(){
  const Fd = F; Fd.camYaw = 0; Fd.camPitch = 0.46; Fd.camDist = null; Fd.camTouched = 0;
  Fd.dodgeT = 0; Fd.dodgeVX = 0; Fd.dodgeVZ = 0; Fd.hitstop = 0; Fd.kick = 0; Fd._atkQueue = [];
  Fd.slowmoT = 0; Fd.invulnT = 0; Fd.hurtFlashT = 0;
  try { if (F._v83BlinkCleared !== true && F.hero && F.hero.group) F.hero.group.visible = true; } catch (e) {}
  if (D.app && D.app.joy) { D.app.joy.x = 0; D.app.joy.z = 0; }
  if (Fd.cam && Fd.player) { const p = Fd.player; const asp = window.innerWidth / window.innerHeight; const dist = asp < 0.85 ? 13.6 : 12.6; Fd.cam.position.set(p.x, 1.25 + Math.sin(0.46) * dist, p.z + Math.cos(0.46) * dist); Fd.cam.lookAt(p.x, 1.25, p.z); }
  if (W.updateField && W.updateField._lastInput) { /* noop */ }
  return W.fieldBasis();
};
W.fieldBasis = function(){ const Fd = F; const y = Fd.camYaw || 0; const cy = Math.cos(y), sy = Math.sin(y); return { yaw: +y.toFixed(4), fwd: [+(-sy).toFixed(4), +(-cy).toFixed(4)], right: [+cy.toFixed(4), +(-sy).toFixed(4)] }; };

/* ---- 필드 업데이트 ---- */
W.updateField = function(dt, input){
  if (window.CPL && window.CPL.ActiveMode && window.CPL.ActiveMode.is3DPaused && window.CPL.ActiveMode.is3DPaused()) return; /* v170 병렬 2 (#70532): 2D 미니게임 활성 중 3D 스킵 */
  if (window.CPL && window.CPL.ActiveMode && window.CPL.ActiveMode.isMainWorldPaused && window.CPL.ActiveMode.isMainWorldPaused()) return; /* v172 병렬 5 (#71271): 2D 미니게임+아쿠아 활성 중 본게임 3D 스킵 */
  const Fd = F; const rawDt = dt; Fd.t += dt; let t = Fd.t;
  /* v54(#50115): 대시 잔상 페이드아웃(0.24s) — 필드 루프에서도 갱신·제거 */
  try { if (W.updateDashGhosts) W.updateDashGhosts(rawDt); } catch (e) {}
  // v9.2: 히트스톱(짧은 정지) + 액션 쿨다운/콤보 타이머
  // v52: 달리며 공격할 때 발이 멈추지 않게 — 이동 입력 중이면 히트스톱 감속을 완화(72%)한다
  const _mvIn0 = Math.hypot((input && input.x) || 0, (input && input.z) || 0) > 0.08;
  if (Fd.hitstop > 0) { Fd.hitstop = Math.max(0, Fd.hitstop - rawDt); dt = rawDt * (_mvIn0 ? 0.72 : 0.12); }
  /* v83: 보스 격파 슬로모(~0.20s) — 필드 전체가 완만하게 감속 */
  if ((Fd.slowmoT || 0) > 0) { Fd.slowmoT = Math.max(0, Fd.slowmoT - rawDt); dt *= 0.28; }
  /* v9.8-C: 필드 공격 예비 스윙(0.12s) 후 커밋 — 아크·전진·적중을 같은 프레임에 */
  if (Fd._atkQueue && Fd._atkQueue.length) { for (const _q of Fd._atkQueue) _q.t -= rawDt; while (Fd._atkQueue.length && Fd._atkQueue[0].t <= 0) { const _q = Fd._atkQueue.shift(); try { _q.run(); } catch (e) { try { window.__v98err = 'atk:' + (e && e.stack || e); } catch (er) {} } } }
  Fd.skillCd = Math.max(0, (Fd.skillCd || 0) - rawDt); Fd.dodgeCd = Math.max(0, (Fd.dodgeCd || 0) - rawDt);
  Fd.comboT = Math.max(0, (Fd.comboT || 0) - rawDt); Fd.flashI = Math.max(0, (Fd.flashI || 0) - rawDt * 2.8);
  /* v83: 피격 직후 짧은 무적 시간 + 붉은 화면 테두리 비네트 플래시 타이머 */
  Fd.invulnT = Math.max(0, (Fd.invulnT || 0) - rawDt); Fd.hurtFlashT = Math.max(0, (Fd.hurtFlashT || 0) - rawDt);
  W.windUniform.value = t;
  const p = Fd.player; const g = D.game;
  // 하루 시간 (720초 = 하루) + 자정 지나면 하루 정산 트리거
  const prevT = g.time;
  g.time = (g.time + dt / 720) % 1;
  if (g.time < prevT) { try { D.onNewDay(); } catch (e) {} }
  Fd.lastTime = g.time;
  const nt = g.time; let nightAmt = 0;
  /* v88: 낮 → 저녁 → 밤을 부드럽게(smoothstep) — 0.88 경계 순간 점프 제거 */
  if (nt >= 0.86 || nt < 0.08) nightAmt = 1;
  else if (nt >= 0.58 && nt < 0.86) { const u = (nt - 0.58) / 0.28; nightAmt = u * u * (3 - 2 * u); }
  else if (nt >= 0.08 && nt < 0.2) { const u = (nt - 0.08) / 0.12; nightAmt = 1 - u * u * (3 - 2 * u); }
  /* v162: 노을 틴트 지속 구간을 일몰·일출 직전으로 대폭 축소(0.64~0.86 · 0.08~0.24 · 피크 0.85) — 하루 대부분은 맑은 낮 기준 그대로 */
  const duskAmt = clamp(0.85 * Math.max((nt >= 0.64 && nt < 0.86) ? Math.sin((nt - 0.64) / 0.22 * Math.PI) : 0, (nt >= 0.08 && nt < 0.24) ? 0.5 * Math.sin((nt - 0.08) / 0.16 * Math.PI) : 0), 0, 1);
  Fd.nightAmt = clamp(nightAmt, 0, 1); Fd.night = Fd.nightAmt > 0.55; Fd.duskAmt = duskAmt;
  const na = Fd.nightAmt;
  const TOD = Fd._tod || (Fd._tod = {
    sunDay: new THREE.Color(0xfff0cc), sunDusk: new THREE.Color(0xffc98a), sunNight: new THREE.Color(0x9db8ff),
    hemiSkyD: new THREE.Color(0xfff4e2), hemiSkyS: new THREE.Color(0xffdcba), hemiSkyN: new THREE.Color(0x5a70a8),
    hemiGndD: new THREE.Color(0x5e8a54), hemiGndS: new THREE.Color(0x6f6149), hemiGndN: new THREE.Color(0x2c3a44), /* v151: 바닥 반사광 차분한 자연 녹색 */
    ambD: new THREE.Color(0xfff6e8), ambN: new THREE.Color(0x9ab0ff),
    skyTopD: new THREE.Color(0x2a86e0), skyMidD: new THREE.Color(0x7ec8ff), skyBotD: new THREE.Color(0xd8efff),
    skyTopK: new THREE.Color(0x0c1636), skyMidK: new THREE.Color(0x1e315f), skyBotK: new THREE.Color(0x283c62),
    skyTopS: new THREE.Color(0x6d5fa6), skyMidS: new THREE.Color(0xffbb8e), skyBotS: new THREE.Color(0xffe6c4),
    c: new THREE.Color(), c2: new THREE.Color()
  });
  /* v88: 태양/달이 시간에 따라 하늘을 가로지른다 (아침 동쪽 → 정오 남중 → 저녁 서쪽 → 밤 달빛) */
  const sa = (nt - 0.30) * Math.PI * 2; const sunOx = -22 * Math.cos(sa) + 14 * Math.sin(sa), sunOz = 22 * Math.sin(sa) + 14 * Math.cos(sa);
  const sunOy = lerp(26, 19, na) * (0.82 + 0.18 * Math.max(0, Math.cos(sa)));
  Fd.sun.intensity = lerp(lerp(1.20, 0.92, duskAmt), 0.34, na); /* v151(#66779): 낮 1.62→1.20 · 일몰 1.22→0.92 과노출 제거 */
  Fd.sun.color.copy(TOD.sunDay).lerp(TOD.sunDusk, duskAmt * 0.9).lerp(TOD.sunNight, na);
  Fd.hemi.intensity = lerp(0.30, 0.21, na);
  Fd.hemi.color.copy(TOD.hemiSkyD).lerp(TOD.hemiSkyS, duskAmt * 0.8).lerp(TOD.hemiSkyN, na);
  Fd.hemi.groundColor.copy(TOD.hemiGndD).lerp(TOD.hemiGndS, duskAmt * 0.6).lerp(TOD.hemiGndN, na);
  Fd.amb.intensity = lerp(0.015, 0.04, na); Fd.amb.color.copy(TOD.ambD).lerp(TOD.ambN, na);
  /* 하늘 그라데이션: 낮(맑은 하늘) → 저녁(보랏빛 노을) → 밤(남청 별하늘) */
  if (Fd.sky && Fd.sky.material && Fd.sky.material.uniforms) { const su = Fd.sky.material.uniforms;
    su.top.value.copy(TOD.skyTopD).lerp(TOD.skyTopK, na).lerp(TOD.skyTopS, duskAmt * 0.8 * (1 - na * 0.55));
    su.mid.value.copy(TOD.skyMidD).lerp(TOD.skyMidK, na).lerp(TOD.skyMidS, duskAmt * 0.85 * (1 - na * 0.5));
    su.bot.value.copy(TOD.skyBotD).lerp(TOD.skyBotK, na).lerp(TOD.skyBotS, duskAmt * 0.9 * (1 - na * 0.45));
  }
  /* 안개 색온도: 낮 연하늘 → 저녁 복숭아 → 밤 남청 */
  { const fr = lerp(lerp(0.62, 1.0, duskAmt * 0.8), 0.11, na), fg = lerp(lerp(0.82, 0.62, duskAmt * 0.85), 0.17, na), fb = lerp(lerp(1.0, 0.40, duskAmt * 0.85), 0.32, na); Fd.scene.fog.color.setRGB(fr, fg, fb); }
  Fd.scene.fog.near = lerp(lerp(104, 90, duskAmt), 60, na); Fd.scene.fog.far = lerp(lerp(430, 330, duskAmt), 250, na);
  renderer.toneMappingExposure = lerp(lerp(1.0, 0.99, duskAmt), 0.94, na);
  /* v58: 실시간 그림자 — 태양·그림자 카메라가 히어로를 따라다니며 하루 동안 천천히 회전 */
  /* v171(44579): 그림자 카메라를 텍셀 격자에 스냅 — 달리며 그림자가 10Hz로 지글거리던 깜빡임 제거 */
  if (Fd.sun && Fd.sun.shadow) { if (W.snapShadowTarget) W.snapShadowTarget(Fd.sun, p.x, p.z, sunOx, sunOy, sunOz); else { Fd.sun.position.set(p.x + sunOx, sunOy, p.z + sunOz); Fd.sun.target.position.set(p.x, 0, p.z); Fd.sun.target.updateMatrixWorld(); } }
  /* v88: 가로등·부두 등불 밤 점등 (낮엔 은은 → 밤엔 환하게 + 은은한 깜빡임) */
  if (Fd.lampMats) for (let li = 0; li < Fd.lampMats.length; li++) { const lm = Fd.lampMats[li]; if (!lm) continue; lm.emissiveIntensity = lerp(0.55, 2.1, na) + 0.12 * Math.sin(t * 6.3 + li * 1.7) * na; try { lm.emissive.setHex(na > 0.4 ? 0xffb650 : 0xffd88a); } catch (e) {} }
  if (Fd.lampGlows) for (let li = 0; li < Fd.lampGlows.length; li++) { const lg = Fd.lampGlows[li]; lg.material.opacity = lerp(0.04, 0.16, na) * (0.86 + 0.14 * Math.sin(t * 5.1 + li * 2.2)); }
  if (Fd.fireflies) Fd.fireflies.material.opacity = na * (0.65 + 0.3 * Math.sin(t * 3));
  if (Fd.petals) Fd.petals.material.opacity = (0.9 - 0.45 * na) * (0.9 + 0.1 * Math.sin(t * 1.4));
  if (Fd.farClouds) Fd.farClouds.rotation.y = t * 0.004;
  if (Fd.portalGlow) { Fd.portalGlow.material.opacity = 0.12 + 0.04 * Math.sin(t * 2.6); Fd.portalGlow.rotation.y = t * 0.5; Fd.portalGlow.rotation.x = t * 0.23; }
  if (Fd.altarOrb) { Fd.altarOrb.position.y = 1.45 + Math.sin(t * 1.8) * 0.12; Fd.altarOrb.rotation.y = t; }
  if (Fd.runeRing) { Fd.runeRing.rotation.z = t * 0.4; Fd.runeRing.material.opacity = 0.4 + 0.2 * Math.sin(t * 2.2); }
  /* v10.5: 달빛 연못 툰 워터 셰이더 · 수련 잎/연꽃 · 부두 등불 */
  if (Fd.pondUni) { Fd.pondUni.uTime.value = t; Fd.pondUni.uNight.value = na; }
  if (Fd.lilies) for (let li = 0; li < Fd.lilies.length; li++) { const L = Fd.lilies[li]; const lph = L.userData.ph; L.position.y = L.userData.baseY + Math.sin(t * 1.6 + lph) * 0.012; L.rotation.y = Math.sin(t * 0.35 + lph) * 0.08; if (L.userData.flower) L.userData.flower.rotation.y = t * 0.25 + lph; }
  if (Fd.dockLanterns) for (let li = 0; li < Fd.dockLanterns.length; li++) { const q = Fd.dockLanterns[li]; q.glow.material.opacity = 0.62 + 0.24 * Math.sin(t * 5.2 + li * 1.7); if (q.light) q.light.intensity = 0.85 + 0.28 * Math.sin(t * 6.1 + li * 2.1); q.bulb.material.emissiveIntensity = 1.15 + 0.2 * Math.sin(t * 7.0 + li); }
  /* v10.5: 고대 던전 포탈 소용돌이 · 상승 룬 별가루 · 화로 불꽃/불티 */
  if (Fd.gatePortalUni) Fd.gatePortalUni.uTime.value = t;
  if (Fd.gateRing) Fd.gateRing.rotation.z = t * 0.35;
  if (Fd.gateKeyRune) { Fd.gateKeyRune.rotation.y = t * 1.6; Fd.gateKeyRune.position.y = 7.12 + Math.sin(t * 2.2) * 0.06; }
  if (Fd.gateRunePts && Fd.gateRuneData) { const arr = Fd.gateRunePts.geometry.attributes.position.array; for (let ri = 0; ri < Fd.gateRuneData.length; ri++) { const d = Fd.gateRuneData[ri]; d.y += dt * d.sp; if (d.y > 5.7) { d.y = 0.05; d.a = Math.random() * TAU; d.r = 0.25 + Math.random() * 1.35; } const ra = d.a + t * 0.4; arr[ri * 3] = Math.cos(ra) * d.r; arr[ri * 3 + 1] = d.y + 0.4; arr[ri * 3 + 2] = Math.sin(ra) * d.r * 0.5 + 0.1; } Fd.gateRunePts.geometry.attributes.position.needsUpdate = true; }
  if (Fd.gateEmbers) for (let ei = 0; ei < Fd.gateEmbers.length; ei++) { const em = Fd.gateEmbers[ei]; em.t += dt * em.sp; if (em.t > 1) em.t -= 1; em.m.position.set(em.bx + em.ox + Math.sin(t * 3 + ei) * 0.08, 1.5 + em.t * 1.3, em.bz + em.oz + Math.cos(t * 2.4 + ei) * 0.06); em.m.material.opacity = Math.sin(em.t * Math.PI) * 0.9; em.m.scale.setScalar(0.7 + em.t * 0.6); }
  if (Fd.dungeonFlames) for (let fi = 0; fi < Fd.dungeonFlames.length; fi++) { const fq = Fd.dungeonFlames[fi]; if (fq.isSprite || fq.isMesh) { fq.material.opacity = 0.82 + 0.16 * Math.sin(t * 11 + fi * 2.3); fq.scale.setScalar((fq.userData.base || 1.5) + 0.18 * Math.sin(t * 9 + fi * 1.3)); } else if (fq.isPointLight) { fq.intensity = 0.95 + 0.22 * Math.sin(t * 8.3 + fi * 1.9); } }
  /* v10.6: 광장 3D 부스 거리 애니메이션 — 붕어빵 김 · 아쿠아 수조 물고기/기포 · 오락실 네온 · 등불 */
  if (Fd.boothAnim) {
    const BA = Fd.boothAnim;
    for (let i = 0; i < BA.steam.length; i++) { const q = BA.steam[i]; q.t += dt * 0.5; if (q.t > 1) q.t -= 1; q.sp.position.y = 1.5 + q.t * 0.9; q.sp.position.x = q.x0 + Math.sin(q.t * 6 + i) * 0.1; q.sp.material.opacity = Math.sin(q.t * Math.PI) * 0.4; q.sp.scale.setScalar(0.32 + q.t * 0.55); }
    for (let i = 0; i < BA.bubbles.length; i++) { const q = BA.bubbles[i]; q.t += dt * q.sp; if (q.t > 1) q.t -= 1; q.s.position.set(q.cx + Math.sin(q.t * 12 + q.ph) * q.amp, 0.82 + q.t * 1.65, q.cz); q.s.material.opacity = Math.sin(q.t * Math.PI) * 0.9; }
    for (let i = 0; i < BA.tankFish.length; i++) { const q = BA.tankFish[i]; q.ph += dt * q.sp; q.s.position.set(q.cx + Math.cos(q.ph) * q.rx, q.cy + Math.sin(q.ph * 1.7) * q.ry, q.cz + Math.sin(q.ph * 0.6) * 0.26); }
    for (let i = 0; i < BA.screens.length; i++) { const q = BA.screens[i]; q.m.material.color.setScalar(0.82 + 0.18 * Math.sin(t * (5 + i) + i * 1.9)); }
    for (let i = 0; i < BA.lanterns.length; i++) { const q = BA.lanterns[i]; q.sp.material.opacity = 0.62 + 0.26 * Math.sin(t * 5.4 + q.ph); q.sp.scale.setScalar(1.0 + 0.14 * Math.sin(t * 6.2 + q.ph)); }
    for (let i = 0; i < BA.neon.length; i++) { const q = BA.neon[i]; q.m.material.opacity = 0.13 + 0.04 * Math.sin(t * 4.2 + q.ph); }
  }

  // 히어로 이동 — 빠르고 경쾌한 속도 7.4 + 카메라 기준 방향 + 민첩한 가감속
  let ix = input.x, iz = input.z; const mag = Math.hypot(ix, iz); Fd.lastInput = { x: ix, z: iz, mag: mag, at: performance.now() };
  if (mag > 1) { ix /= mag; iz /= mag; }
  const yaw = Fd.camYaw;
  // v9.5 (#39760): 카메라 기준 이동 보정 — UP(iz<0) = 카메라 전방(-sinYaw,-cosYaw), RIGHT(ix>0) = fwd×UP(cosYaw,-sinYaw)
  //   이전에는 회전 부호가 반대(yaw≠0일 때 좌우·앞뒤가 뒤집힘)여서 카메라를 돌리거나 텔레포트 후 반대로 움직였다.
  const _cy = Math.cos(yaw), _sy = Math.sin(yaw);
  const wx = ix * _cy + iz * _sy; const wz = -ix * _sy + iz * _cy;
  /* v10.8(#45181): 달빛 연못 물놀이 — 연못 안(나무다리 제외)은 ×0.72 첨벙첨벙 + 흰 물결 파문 + 물 튀김 */
  const _pd0 = Fd.POND; const inPond = Math.hypot(p.x - _pd0.x, p.z - _pd0.z) < _pd0.r - 0.15 && distSeg(p.x, p.z, Fd.DOCK.x1, Fd.DOCK.z1, Fd.DOCK.x2, Fd.DOCK.z2) > 0.72;
  Fd.pondWade = inPond; if (inPond) Fd.pondWadeT = (Fd.pondWadeT || 0) + dt; else Fd.pondWadeT = 0;
  const SPD = (p.moveSpeed ?? 7.4) * (inPond ? 0.72 : 1); const moving = mag > 0.08;
  /* v44(#47938): Sticky Target Lock 상태 — 피격·넉백·이동이 시선을 덮어쓰지 못한다 */
  Fd.facingLockT = Math.max(0, (Fd.facingLockT || 0) - rawDt);
  const _lockTgt = (W.getLockedTarget ? W.getLockedTarget('field') : null);
  if (moving) { Fd.dodgeInX = wx; Fd.dodgeInZ = wz; }
  if (Fd.dodgeT > 0) {
    // v9.2 회피/돌진 대시 (무적 프레임) — v52: 깜빡임 대신 반투명 잔상 고스트
    Fd.dodgeT -= rawDt; const ddx = Fd.dodgeVX || 0, ddz = Fd.dodgeVZ || 0;
    const nx = p.x + ddx * rawDt, nz = p.z + ddz * rawDt;
    if (W.canWalk(nx, p.z, p.y)) p.x = nx; if (W.canWalk(p.x, nz, p.y)) p.z = nz;
    if (W.pushOutSolid) { const po = W.pushOutSolid(p.x, p.z, 0.42, p.y); p.x = po[0]; p.z = po[1]; }
    p.vx = 0; p.vz = 0; p.speed = Math.hypot(ddx, ddz) * 0.6;
    Fd._ghostTick = (Fd._ghostTick == null ? 0.09 : Fd._ghostTick) - rawDt; if (Fd._ghostTick <= 0) { Fd._ghostTick = 0.085; try { W.spawnDashGhost('field', 1); } catch (e) {} if (Fd.fx) { /* v80: 대시 먼지 퍼프 + 첫 프레임 흰 링 */ Fd.fx.burst(p.x, 0.12, p.z, { color: 0xf2e7cf, count: 3, speed: 1.1, up: 0.55, size: 0.26, life: 0.34, tex: 'smoke_03' }); if (!Fd._dashRing) { Fd._dashRing = true; Fd.fx.ring(p.x, p.z, { color: 0xe6fbff, r0: 0.3, r1: 1.7, life: 0.38, opacity: 0.8 }); } } }
    if (!_lockTgt && !(Fd.facingLockT > 0) && !(Fd.hero && Fd.hero._atkT > 0)) p.facing = Math.atan2(ddx, ddz);
    if (Fd.dodgeT <= 0) { Fd.dodgeVX = 0; Fd.dodgeVZ = 0; Fd._dashRing = false; }
  } else {
    const tvx = moving ? wx * SPD * Math.min(1, mag) : 0, tvz = moving ? wz * SPD * Math.min(1, mag) : 0;
    const acc = moving ? 20 : 28;
    p.vx += (tvx - p.vx) * Math.min(1, dt * acc); p.vz += (tvz - p.vz) * Math.min(1, dt * acc);
    if (Math.abs(p.vx) < 0.03) p.vx = 0; if (Math.abs(p.vz) < 0.03) p.vz = 0;
    p.speed = Math.hypot(p.vx, p.vz);
    if (p.speed > 0.12) {
      const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
      if (W.canWalk(nx, p.z, p.y)) p.x = nx; else p.vx = 0;   /* v170(#44541): 점프 높이 전달 — 낮은 소품 점프 넘기 */
      if (W.canWalk(p.x, nz, p.y)) p.z = nz; else p.vz = 0;
      if (W.pushOutSolid) { const po = W.pushOutSolid(p.x, p.z, 0.42, p.y); p.x = po[0]; p.z = po[1]; }
      if (!(Fd.hero && Fd.hero._atkT > 0) && !_lockTgt && !(Fd.facingLockT > 0)) p.facing = Math.atan2(p.vx, p.vz); /* v10.8.1(?v=39): 공격 중에는 이동 잔상·피격 넉백이 시선을 뒤집지 못하게 잠금 · v44: 락/피격 중에도 유지 (#47938) */
    }
  }
  /* v44(#47938): Sticky Target Lock — 락된 적이 살아 있고 6.5m 안에 있으면 계속 그 적을 바라본다 (공격 중 즉시 고정 · 평소 부드럽게 추적) */
  /* v52: 단, 조이스틱(이동 입력)을 밀고 있으면 조이스틱 방향이 최우선 — 공격 중에도 그 방향으로 베고 나간다 */
  if (_lockTgt) {
    const _la = Math.atan2(_lockTgt.x - p.x, _lockTgt.z - p.z);
    if (moving && mag > 0.15) p.facing = Math.atan2(wx, wz);
    else if ((Fd.hero && (Fd.hero._atkT || 0) > 0) || (Fd._atkQueue && Fd._atkQueue.length)) p.facing = _la;
    else { let _ld = _la - p.facing; while (_ld > Math.PI) _ld -= TAU; while (_ld < -Math.PI) _ld += TAU; p.facing += _ld * Math.min(1, dt * 12); }
  } else if (moving && mag > 0.15 && ((Fd.hero && (Fd.hero._atkT || 0) > 0) || (Fd._atkQueue && Fd._atkQueue.length))) {
    p.facing = Math.atan2(wx, wz);
  }
  // 달리기 먼지 퍼프
  Fd.dustT -= dt;
  if (moving && p.speed > 3.2 && Fd.dustT <= 0 && !inPond) { Fd.dustT = 0.14; if (Fd.fx) Fd.fx.burst(p.x - Math.sin(p.facing) * 0.34, 0.14, p.z - Math.cos(p.facing) * 0.34, { color: 0xf2e7cf, count: 4, speed: 0.9, up: 0.8, size: 0.28, life: 0.45, tex: 'smoke_03' }); }
  /* v10.8(#45181): 달빛 연못 첨벙첨벙 — 흰 물결 파문 링 + 물 튀김 파티클 + 물소리 */
  if (inPond) {
    Fd.wadeFxT = (Fd.wadeFxT || 0) - dt;
    const _wMove = moving && p.speed > 0.6;
    if (Fd.wadeFxT <= 0) {
      Fd.wadeFxT = _wMove ? 0.17 : 0.55;
      if (Fd.fx) {
        Fd.fx.ring(p.x, p.z, { color: 0xffffff, r0: 0.28, r1: _wMove ? 1.5 : 1.05, life: 0.62, y: 0.13, opacity: 0.9 });
        Fd.fx.ring(p.x, p.z, { color: 0x9fe8ff, r0: 0.16, r1: _wMove ? 1.0 : 0.7, life: 0.5, y: 0.12, opacity: 0.62 });
        if (_wMove) { Fd.fx.burst(p.x, 0.16, p.z, { color: 0xe6fbff, count: 5, speed: 2.0, up: 2.4, size: 0.2, life: 0.42, tex: 'circle_03' }); Fd.fx.burst(p.x, 0.14, p.z, { color: 0xffffff, count: 3, speed: 1.2, up: 1.8, size: 0.16, life: 0.36, tex: 'circle_03' }); }
      }
      if (_wMove) { try { if (window.GameAudio && window.GameAudio.step) window.GameAudio.step('water'); } catch (e) {} }
    }
  }
  // 점프
  if (p.jumping) { p.vy -= 22 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; p.jumping = false; if (Fd.fx) { /* v80: 착지 접지 먼지 퍼프 + 링 */ Fd.fx.ring(p.x, p.z, { color: 0xf2e7cf, r0: 0.25, r1: 1.4, life: 0.34, opacity: 0.8 }); Fd.fx.burst(p.x, 0.12, p.z, { color: 0xf2e7cf, count: 8, speed: 1.7, up: 0.7, size: 0.3, life: 0.42, tex: 'smoke_03' }); } } }
  if (Fd.hero) {
    Fd.hero.group.position.set(p.x, p.y, p.z);
    let want = p.facing; let d = want - Fd.hero.group.rotation.y;
    while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    /* v44: 공격 모션 중에는 회전을 p.facing 에 정확히 고정 — 자동조준(faceNearestEnemy)이 정한 적 방향을 lerp 지연/다른 값이 덮어쓰지 못한다 */
    if ((Fd.hero._atkT || 0) > 0 || (Fd._atkQueue && Fd._atkQueue.length)) Fd.hero.group.rotation.y = want;
    else Fd.hero.group.rotation.y += d * Math.min(1, dt * 14);
    // v9.2 스쿼시&스트레치 · 회피 구르기 · 점프 · 반응 바운스
    if (Fd.heroSquash > 0) Fd.heroSquash = Math.max(0, Fd.heroSquash - rawDt * 2.8);
    const sq = Fd.heroSquash || 0; const sg = Fd.heroSquashDir || 1;
    let sx2 = 1 + sq * 0.2 * sg, sy2 = 1 - sq * 0.16 * sg;
    if (p.jumping) { const jt = clamp(p.y / 0.9, 0, 1); sy2 *= 1 + 0.1 * Math.sin(jt * Math.PI); sx2 *= 1 - 0.06 * Math.sin(jt * Math.PI); }
    /* v52: 회피 시 360° 공중제비 회전(깜빡/뒤집힘 원인) 제거 — 대신 잔상 고스트 + Dodge 클립 1회 재생 */
    let tiltX = 0; if (Fd.heroRollT > 0) { Fd.heroRollT = Math.max(0, Fd.heroRollT - rawDt); }
    if (Fd.heroReactT > 0) Fd.heroReactT = Math.max(0, Fd.heroReactT - rawDt);
    const bounce = Fd.heroReactT > 0 ? Math.abs(Math.sin(Fd.heroReactT * 16)) * 0.16 : 0;
    Fd.hero.group.scale.set(Fd.hero.nativeRig?1:sx2, Fd.hero.nativeRig?1:sy2, Fd.hero.nativeRig?1:sx2); Fd.hero.group.rotation.x = tiltX; Fd.hero.group.position.y = p.y + bounce - (inPond ? 0.16 + Math.sin(t * 9) * 0.03 : 0);
    const _oneShot = (Fd.hero._atkT || 0) > 0 && Fd.hero.cur !== 'Idle' && Fd.hero.cur !== 'Running_A' && Fd.hero.cur !== 'Walking_A';
    /* v58(#50902): heroRollT 가 undefined 이면 `undefined <= 0` 이 false 라 달리기 전환이 영영 막혔다(다리 정지 원인) → 명시 초기화 + 안전 조건 */
    /* v172(71383): 보행 자연화 — 속도 비례 재생속도(0.7~1.45) · 걷기↔달리기 히스테리시스 · 정지 감쇠 · 보폭 동기 상하 바운스 */
    const _GV = W.V161CharAnims && W.V161CharAnims.v172;
    const _gg = Fd._v172Gait || (Fd._v172Gait = (_GV ? _GV.newGait() : { mode: 'idle', clip: 'walk', k: 0, rate: 1, stride: 0.85, cadence: 0, bob: 0, speed: 0 }));
    if (_GV) { try { _GV.step(_gg, p.speed, dt); } catch (e) {} }
    else {
      const _m = p.speed > 0.25 ? ((_gg.mode === 'run' ? p.speed >= 2.55 : p.speed >= 3.0) ? 'run' : 'walk') : 'idle';
      _gg.mode = _m; if (_m !== 'idle') { _gg.clip = _m; _gg.k = Math.min(1, _gg.k + dt / 0.10); _gg.rate = clamp(p.speed / (_m === 'walk' ? 2.6 : 7.4), 0.7, 1.45); } else { _gg.k = Math.max(0, _gg.k - dt / 0.20); _gg.rate = 0.7 + (_gg.rate - 0.7) * _gg.k; }
      _gg.stride += dt * 6.2831853 * (_gg.clip === 'run' ? 1.62 : 1.05) * _gg.rate;
      _gg.bob = (_gg.clip === 'run' ? 0.052 : 0.030) * Math.abs(Math.sin(_gg.stride)) * _gg.k;
    }
    if (!p.jumping && !(Fd.heroRollT > 0) && !_oneShot) {
      /* v170(44476): '서서 미끄러짐' 완치 — 속도 3단계(정지/걷기/달리기) + 속도 비례 재생속도 + 클립 정지 워치독
         v172(71383): 모드·재생속도를 gait(_gg)가 정한다 — 걷기↔달리기 경계 떨림 0 · 정지 시 감쇠 후 Idle */
      if (_gg.mode === 'run') {
        const _ts = _gg.rate; Fd.hero.play('Running_A', _ts);
        const _ra = Fd.hero.acts && (Fd.hero.acts.Running_A || Fd.hero.acts.Run);
        if (Fd.hero.cur === 'Running_A' || Fd.hero.cur === 'Run') {
          if (_ra) { try { _ra.enabled = true; if (!_ra.isRunning()) _ra.play(); _ra.setEffectiveTimeScale(_ts); } catch (e) {} }
          /* 워치독: 클립이 멈춰 있으면(가중치 0/정지) 강제 재시작 — idle 포즈로 굳어 미끄러지는 상태 차단 */
          if (_ra && (!_ra.isRunning() || _ra.getEffectiveWeight() < 0.05 || _ra.paused)) { try { Fd.hero.cur = '__re'; Fd.hero.play('Running_A', _ts); } catch (e) {} }
        }
        Fd.hero.group.rotation.z = Math.sin(_gg.stride) * 0.040 * Math.max(0.35, _gg.k);
      } else if (_gg.mode === 'walk') {
        const _wts = _gg.rate; Fd.hero.play('Walking_A', _wts);
        const _wa = Fd.hero.acts && (Fd.hero.acts.Walking_A || Fd.hero.acts.Walk);
        if (_wa) { try { _wa.enabled = true; if (!_wa.isRunning()) _wa.play(); _wa.setEffectiveTimeScale(_wts); } catch (e) {} }
        Fd.hero.group.rotation.z = Math.sin(_gg.stride) * 0.030 * Math.max(0.35, _gg.k);
      } else if (_gg.k > 0.02) {
        /* 정지 전환 감쇠: 즉시 Idle 로 끊지 않고 마지막 보행 클립을 계속 감속하며 이어 달린다(0.2초) */
        const _fRun = _gg.clip === 'run';
        const _ftn = _fRun ? 'Running_A' : 'Walking_A';
        Fd.hero.play(_ftn, _gg.rate);
        const _fa = Fd.hero.acts && (_fRun ? (Fd.hero.acts.Running_A || Fd.hero.acts.Run) : (Fd.hero.acts.Walking_A || Fd.hero.acts.Walk));
        if (_fa) { try { _fa.enabled = true; if (!_fa.isRunning()) _fa.play(); _fa.setEffectiveTimeScale(_gg.rate); } catch (e) {} }
        Fd.hero.group.rotation.z = Math.sin(_gg.stride) * 0.030 * _gg.k;
      } else { Fd.hero.play('Idle', 1); Fd.hero.group.rotation.z = Math.sin(t * 1.8) * 0.015; }
    }
    Fd.hero.update(dt);
    /* v83: 피격 무적 깜빡임 — 0.75s 동안 14Hz 점멸, 끝나면 즉시 원복 */
    const _blink = (Fd.invulnT || 0) > 0 && Math.floor((Fd.invulnT || 0) * 14) % 2 === 0;
    if (Fd.hero.group.visible === _blink) Fd.hero.group.visible = !_blink;
  }
  /* v83: 피격 붉은 비네트 플래시 — hurtFlashT 에 비례해 opacity 구동(은은한 테두리) */
  { let _hv = Fd._hurtVigEl; if (!_hv || !_hv.isConnected) _hv = Fd._hurtVigEl = document.getElementById('fieldHurtVig'); if (_hv) { const _ho = Fd.hurtFlashT > 0 ? Math.min(1, Fd.hurtFlashT / 0.3) : 0; const _ps = _ho ? _ho.toFixed(2) : '0'; if (_hv.style.opacity !== _ps) _hv.style.opacity = _ps; } }
  /* v142: 스킬·피니셔 적중 섬광 — flashI 를 부드러운 따뜻한 광으로 구동(최대 0.18 · 화면 섬광 금지 원칙 준수) */
  { let _ff = Fd._flashEl; if (!_ff || !_ff.isConnected) _ff = Fd._flashEl = document.getElementById('fieldFlash'); if (_ff) { const _fo = (Fd.flashI || 0) > 0 ? Math.min(0.18, Fd.flashI * 0.55) : 0; const _fs = _fo ? _fo.toFixed(2) : '0'; if (_ff.style.opacity !== _fs) _ff.style.opacity = _fs; } }
  try { if (W.updateDashGhosts) W.updateDashGhosts(rawDt); } catch (e) {}
  // 무기 스윙 아크 메시 (0.22초 페이드)
  if (Fd._slashes && Fd._slashes.length) {
    for (let i = Fd._slashes.length - 1; i >= 0; i--) {
      const sl = Fd._slashes[i]; sl.t += rawDt; const u = sl.t / sl.max;
      if (u >= 1) { try { Fd.scene.remove(sl.m); sl.m.geometry.dispose(); sl.m.material.dispose(); } catch (e) {} Fd._slashes.splice(i, 1); continue; }
      sl.m.material.opacity = 0.85 * (1 - u * u); sl.m.rotation.z += sl.spin * rawDt * 8; sl.m.scale.setScalar(0.72 + u * 0.5);
    }
  }
  // 동반 펫 따라오기 (FSM run/idle) — v142: 3마리 포메이션(좌우 날개 + 바깥 후미, 가운데 통로 비움) + 펫끼리 겹침 방지
  for (let i = 0; i < Fd.party.length; i++) {
    const q = Fd.party[i]; const _pf = W.partyFormation(i, p.facing, p.x, p.z);
    const tx = _pf.x, tz = _pf.z;
    const dx = tx - q.x, dz = tz - q.z; const dist = Math.hypot(dx, dz);
    let spd = 0;
    if (dist > 0.35) { const k = Math.min(dist, (2.6 + dist * 4.2) * dt); q.x += dx / dist * k; q.z += dz / dist * k; if (W.pushOutSolid) { const po = W.pushOutSolid(q.x, q.z, 0.3); q.x = po[0]; q.z = po[1]; } spd = k / Math.max(0.001, dt); }
    /* v142: 펫끼리 최소 간격(PARTY_SEP) 유지 — 서로 0.72m 안으로 붙지 않게 밀어냄 */
    for (let j = 0; j < Fd.party.length; j++) {
      if (j === i) continue; const o = Fd.party[j]; const ox = q.x - o.x, oz = q.z - o.z; const od = Math.hypot(ox, oz);
      if (od > 0.001 && od < W.PARTY_SEP) { const push = (W.PARTY_SEP - od) * 0.5; q.x += ox / od * push; q.z += oz / od * push; }
    }
    /* 주인공 몸과도 0.8m 이상 띄운다 */
    { const hx = q.x - p.x, hz = q.z - p.z; const hd = Math.hypot(hx, hz); if (hd > 0.001 && hd < 0.8) { q.x = p.x + hx / hd * 0.8; q.z = p.z + hz / hd * 0.8; } }
    const hop = Math.abs(Math.sin(t * (dist > 0.5 ? 8.2 : 3.2) + q.ph)) * (dist > 0.5 ? 0.2 : 0.05);
    q.pet.group.position.set(q.x, hop, q.z);
    const face = Math.atan2(dx, dz); let dd = (dist > 0.5 ? face : p.facing) - q.pet.group.rotation.y;
    while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU;
    q.pet.group.rotation.y += dd * Math.min(1, dt * 9);
    if (dist > 1.5) q.pet.setState('run'); else if (dist > 0.45 && spd > 0.8) q.pet.setState('walk'); else q.pet.setState('idle');
    if (q.pet.state === 'run') q.pet.play('run', { timeScale: 1 + Math.min(0.8, spd / 7) });
    q.pet.update(dt); W.spinPetDecor(q.pet, t + i);
  }
  /* v80: 동반 펫 주변 부드러운 반짝이 — 0.55초마다 한 마리 곁에 1개 (글로우 스타) */
  Fd.petSparkT = (Fd.petSparkT || 0) - dt;
  if (Fd.petSparkT <= 0 && Fd.fx && Fd.party.length) { Fd.petSparkT = 0.55; const _pq = Fd.party[(Math.random() * Fd.party.length) | 0]; Fd.fx.burst(_pq.x + (Math.random() - 0.5) * 0.5, 0.55 + Math.random() * 0.5, _pq.z + (Math.random() - 0.5) * 0.5, { color: 0xfff2c4, count: 1, speed: 0.35, up: 0.9, size: 0.2, life: 0.55, tex: 'star_06' }); }
  // 야생 펫 — 도망·장난 돌진 + 3번 흔들기 포획 연출
  const cap = Fd.capture;
  /* v183 병렬 1: 모바일 들판 — 26m 밖 야생 펫(스킨드 메시+장식)은 숨긴다. 상호작용 3m · 포획 중인 펫은 항상 보인다 */
  /* v185: 높음(high) 등급은 야생 펫 26m 컷을 적용하지 않는다(#73365 — 높음인데 낮음처럼 보임) */
  const _qm185 = W.qualityMode; const _wHigh185 = _qm185 === 'high' || ((_qm185 === 'high') && W.quality === 'high');
  const _mw183 = (W.isMobile && W.__v183AquaMobile === true && !_wHigh185) ? 676 : 0;
  for (let i = 0; i < Fd.wild.length; i++) {
    const w = Fd.wild[i]; const _dxw183 = w.x - p.x, _dzw183 = w.z - p.z;
    const vis = (w.night ? Fd.night : true) && (!_mw183 || (cap && cap.key === w.key) || (_dxw183 * _dxw183 + _dzw183 * _dzw183) <= _mw183);
    w.pet.group.visible = vis;
    if (!vis) continue;
    if (cap && cap.key === w.key) {
      cap.t += dt; cap.nextShake -= dt;
      const shakeIdx = Math.min(2, Math.floor(cap.t / 0.62));
      const wob = Math.sin(cap.t * 17) * (0.28 + shakeIdx * 0.12);
      w.pet.group.position.set(w.x, Math.abs(Math.sin(cap.t * 17)) * 0.16, w.z);
      w.pet.group.rotation.z = wob; w.pet.group.rotation.y = t * 6;
      w.pet.group.scale.set(1 + 0.06 * Math.sin(cap.t * 17), 1 - 0.08 * Math.abs(Math.sin(cap.t * 17)), 1);
      if (cap.nextShake <= 0 && cap.shakesDone < 3) {
        cap.shakesDone++; cap.nextShake = 0.62;
        if (Fd.fx) { Fd.fx.ring(w.x, w.z, { color: 0xffd45e, r0: 0.2, r1: 1.3 + cap.shakesDone * 0.35, life: 0.42 }); Fd.fx.burst(w.x, 0.75, w.z, { color: 0xffe08a, count: 5, speed: 1.4, up: 1.8, size: 0.2, life: 0.4 }); }
        try { window.GameAudio && window.GameAudio.captureShake && window.GameAudio.captureShake(cap.shakesDone); } catch (e) {}
        if (D.UI && D.UI.toast) D.UI.toast('흔들… ( ' + cap.shakesDone + ' / 3 )', 'good');
      }
      w.pet.update(dt); W.spinPetDecor(w.pet, t + i);
      if (cap.shakesDone >= 3 && cap.nextShake <= 0) {
        const key = cap.key; Fd.capture = null;
        w.pet.group.scale.set(1, 1, 1); w.pet.group.rotation.z = 0;
        if (Fd.fx) { Fd.fx.burst(w.x, 0.8, w.z, { color: 0xffd45e, count: 26, speed: 3.2, up: 3.0, size: 0.34, life: 0.85, tex: 'star_01' }); Fd.fx.ring(w.x, w.z, { color: 0xffd45e, r0: 0.3, r1: 2.8, life: 0.6 }); }
        try { window.GameAudio && window.GameAudio.capturePop && window.GameAudio.capturePop(); } catch (e) {}
        if (typeof W.onCaptureDone === 'function') W.onCaptureDone(key, w.x, w.z);
      }
      continue;
    }
    const dxp = p.x - w.x, dzp = p.z - w.z; const dPl = Math.hypot(dxp, dzp);
    let hopY = Math.abs(Math.sin(t * 2.8 + w.ph)) * 0.12;
    if (dPl < 2.7) {
      hopY = Math.abs(Math.sin(t * 6 + w.ph)) * 0.16;
      w.pet.group.rotation.y = Math.atan2(dxp, dzp);
      w.pet.setState('idle');
      w.emoteT = (w.emoteT || 0) - rawDt;
      if (w.emoteT <= 0 && D.UI && D.UI.emoteAt) { w.emoteT = 4.5 + Math.random() * 3.5; D.UI.emoteAt(['exclamation', 'heart', 'faceHappy', 'question'][(Math.random() * 4) | 0], w.x, 1.15, w.z, Fd.cam, 1.2); }
    } else if (dPl < 5.2) {
      const rare = D.RARITY[w.def.rarity].rank >= 3;
      const sp = rare ? 2.3 : 1.6;
      const lunge = Math.sin(t * 1.4 + w.ph) > 0.72;
      const dirX = lunge ? dxp / dPl : -dxp / dPl, dirZ = lunge ? dzp / dPl : -dzp / dPl;
      w.x += dirX * sp * dt * (lunge ? 1.5 : 1); w.z += dirZ * sp * dt * (lunge ? 1.5 : 1);
      const hd = Math.hypot(w.x - w.hx, w.z - w.hz);
      if (hd > 2.8) { w.x = w.hx + (w.x - w.hx) / hd * 2.8; w.z = w.hz + (w.z - w.hz) / hd * 2.8; }
      hopY = Math.abs(Math.sin(t * (lunge ? 9 : 6.5) + w.ph)) * (lunge ? 0.24 : 0.16);
      w.pet.group.rotation.y = Math.atan2(dirX, dirZ);
      w.pet.setState(lunge ? 'attack' : 'flee');
      /* v111: 야생 공룡 덮치기 포효 (같은 개체 1.1초 스로틀) */
      if (lunge && w.def && w.def.dino && (t - (w._roarT || -9)) > 1.1) { w._roarT = t; try { window.GameAudio && window.GameAudio.dinoRoar && window.GameAudio.dinoRoar(); } catch (e) {} }
    } else {
      const act = Math.sin(t * 0.7 + w.ph) * 0.9;
      w.x = w.hx + Math.cos(act) * 0.55; w.z = w.hz + Math.sin(act) * 0.55;
      w.pet.group.rotation.y = t * 0.5 + w.ph;
      /* v170(44476): 제자리 원형 배회 — idle 포즈로 미끄러지지 않게 걷기 클립 재생 */
      w.pet.setState('walk');
    }
    w.pet.group.position.set(w.x, hopY, w.z);
    w.pet.update(dt); W.spinPetDecor(w.pet, t + i);
  }
  // 분수 물줄기
  if (Fd.fountain) for (let i = 0; i < Fd.fountain.jet.length; i++) {
    const j = Fd.fountain.jet[i]; j.t += dt * 0.9 * j.sp; if (j.t > 1) { j.t -= 1; j.a = Math.random() * TAU; }
    const u = j.t; const r = 0.15 + u * 1.5; const yy = 1.99 + Math.sin(u * Math.PI) * 0.48 - u * 0.5;
    j.m.position.set(Fd.FOUNTAIN.x + Math.cos(j.a) * r, Math.max(0.5, yy), Fd.FOUNTAIN.z + Math.sin(j.a) * r);
    j.m.material.opacity = 0.8 * (1 - u * 0.6);
  }
  // 포털 비콘 펄스
  for (let i = 0; i < Fd.beacons.length; i++) { const b = Fd.beacons[i]; const k = 0.5 + 0.5 * Math.sin(t * 2.6 + b.ph); b.ring.scale.setScalar(1 + 0.12 * k); b.ring.material.opacity = 0.38 + 0.34 * k; b.ring2.material.opacity = 0.1 + 0.14 * k; }
  // 꽃잎 바람
  if (Fd.petals && Fd.petalData) {
    const arr = Fd.petals.geometry.attributes.position.array;
    for (let i = 0; i < Fd.petalData.length; i++) {
      const d = Fd.petalData[i]; d.x += (1.25 + 0.6 * Math.sin(t * 0.7 + d.ph)) * dt * d.sp; d.z += (0.5 * Math.cos(t * 0.5 + d.ph)) * dt * d.sp; d.y += Math.sin(t * 1.7 + d.ph) * 0.35 * dt;
      let rx = d.x - p.x, rz = d.z - p.z; if (rx > 30) d.x -= 60; else if (rx < -30) d.x += 60; if (rz > 30) d.z -= 60; else if (rz < -30) d.z += 60;
      arr[i * 3] = d.x; arr[i * 3 + 1] = d.y; arr[i * 3 + 2] = d.z;
    }
    Fd.petals.geometry.attributes.position.needsUpdate = true;
  }
  /* v88: 구역별 분위기 파티클 — 플레이어가 해당 구역 근처일 때만 갱신·표시 (성능 부담 0) */
  if (Fd.zoneFx) for (let zi = 0; zi < Fd.zoneFx.length; zi++) {
    const Z = Fd.zoneFx[zi]; const zd = Z.def; const zdist = Math.hypot(p.x - zd.cx, p.z - zd.cz);
    const opT = clamp(1 - (zdist - zd.R * 0.82) / 12, 0, 1) * (0.82 + 0.18 * Math.sin(t * 1.3 + zi));
    Z.op += (opT - Z.op) * Math.min(1, dt * 3);
    if (Z.op < 0.01) { if (Z.pts.visible) Z.pts.visible = false; continue; }
    Z.pts.visible = true; Z.pts.material.opacity = zd.op * Z.op;
    const zarr = Z.pts.geometry.attributes.position.array; const kind = zd.kind; const zt = t + zi * 1.7;
    for (let i = 0; i < Z.data.length; i++) {
      const q = Z.data[i]; q.ph += dt;
      if (kind === 'leaf') { q.x += (0.9 + 0.5 * Math.sin(zt * 0.7 + q.ph * 0.3)) * dt * q.sp; q.y += (-0.28 + 0.12 * Math.sin(zt * 1.8 + q.ph)) * dt; q.z += (0.4 + 0.3 * Math.cos(zt * 0.6 + q.ph)) * dt; if (q.y < 0.25) q.y = 3.3; }
      else if (kind === 'spore') { q.x += 0.35 * Math.sin(zt * 0.5 + q.ph) * dt; q.y += (0.14 + 0.08 * Math.sin(zt * 1.1 + q.ph)) * dt; q.z += 0.35 * Math.cos(zt * 0.4 + q.ph) * dt; if (q.y > 3.8) q.y = 0.3; }
      else if (kind === 'dandelion') { q.x += (1.9 + 0.7 * Math.sin(zt * 0.9 + q.ph)) * dt * q.sp; q.z += 0.5 * Math.cos(zt * 0.6 + q.ph) * dt; q.y += 0.2 * Math.sin(zt * 1.6 + q.ph) * dt; if (q.y < 0.3) q.y = 2.6; }
      else if (kind === 'sand') { q.x += (1.1 + 0.5 * Math.sin(zt * 1.2 + q.ph)) * dt * q.sp; q.y = 0.18 + Math.abs(Math.sin(zt * 2.2 + q.ph)) * 0.32; }
      else if (kind === 'water') { q.x += 0.25 * Math.cos(zt * 0.7 + q.ph) * dt; q.z += 0.25 * Math.sin(zt * 0.6 + q.ph) * dt; q.y = 0.25 + 0.12 * Math.sin(zt * 2.4 + q.ph); }
      else if (kind === 'snow') { /* v89: 눈송이 — 좌우로 흔들리며 천천히 내리고, 바닥에 닿으면 위로 순환 */ q.x += (0.42 + 0.36 * Math.sin(zt * 0.8 + q.ph)) * dt * q.sp; q.y -= (0.58 + 0.26 * Math.sin(zt * 1.5 + q.ph)) * dt; q.z += (0.3 + 0.3 * Math.cos(zt * 0.6 + q.ph)) * dt; if (q.y < 0.12) { q.y = 4.1; } }
      else if (kind === 'ember') { q.x += 0.3 * Math.sin(zt * 1.4 + q.ph) * dt; q.y += (0.55 + 0.2 * Math.sin(zt * 2 + q.ph)) * dt * q.sp; q.z += 0.25 * Math.cos(zt * 1.1 + q.ph) * dt; if (q.y > 3.9) q.y = 0.25; }
      else { q.x += 0.3 * Math.sin(zt * 0.8 + q.ph) * dt; q.y += (0.16 + 0.08 * Math.sin(zt * 1.3 + q.ph)) * dt; q.z += 0.25 * Math.cos(zt * 0.7 + q.ph) * dt; if (q.y > 3.6) q.y = 0.3; }
      if (q.x > 12) q.x -= 24; else if (q.x < -12) q.x += 24; if (q.z > 12) q.z -= 24; else if (q.z < -12) q.z += 24;
      zarr[i * 3] = p.x + q.x; zarr[i * 3 + 1] = q.y; zarr[i * 3 + 2] = p.z + q.z;
    }
    Z.pts.geometry.attributes.position.needsUpdate = true;
  }
  /* v80: 햇살 먼지 모트 — 천천히 상승·표류하며 플레이어 주변으로 랩, 낮엔 밝게 밤엔 약하게 */
  if (Fd.motes && Fd.moteData) {
    const marr = Fd.motes.geometry.attributes.position.array;
    for (let i = 0; i < Fd.moteData.length; i++) {
      const d = Fd.moteData[i]; d.ph += dt; d.y += (0.08 + Math.sin(d.ph * 0.9) * 0.16) * dt; d.x += (0.45 + 0.3 * Math.sin(t * 0.6 + d.ph)) * d.sp * dt;
      if (d.y > 4.3) d.y = 0.35; let rx = d.x - p.x, rz = d.z - p.z; if (rx > 15) d.x -= 30; else if (rx < -15) d.x += 30; if (rz > 15) d.z -= 30; else if (rz < -15) d.z += 30;
      marr[i * 3] = d.x; marr[i * 3 + 1] = d.y; marr[i * 3 + 2] = d.z;
    }
    Fd.motes.geometry.attributes.position.needsUpdate = true;
    Fd.motes.material.opacity = (0.42 + 0.16 * Math.sin(t * 1.7)) * (1 - na * 0.55);
  }
  // 안내 도깨비불 + 지면 화살표
  Fd.guideT -= dt;
  if (Fd.guideT <= 0) { Fd.guideT = 0.5; W.currentGuide(); }
  const gt = Fd.guide;
  // v9.2 온보딩: 목표 지점에 일렁이는 발광 링 (도깨비불과 함께)
  Fd.guidePulseT = (Fd.guidePulseT || 0) - rawDt;
  if (gt && Fd.fx && Fd.guidePulseT <= 0) {
    Fd.guidePulseT = 1.15; const gc = gt.kind === 'wild' ? 0xffe08a : gt.kind === 'cafe' ? 0xffb86c : gt.kind === 'arena' ? 0xff8a7a : gt.kind === 'arcade' ? 0x63c7f5 : gt.kind === 'dungeon' ? 0xb08cff : 0xffe08a;
    Fd.fx.ring(gt.x, gt.z, { color: gc, r0: 0.5, r1: gt.kind === 'wild' ? 1.8 : 2.6, life: 0.95, opacity: 1 });
  }
  if (gt && Fd.guideOrb) {
    const dx = gt.x - p.x, dz = gt.z - p.z; const dl = Math.hypot(dx, dz);
    if (dl > 1.4) {
      const nx = dx / dl, nz = dz / dl; const rxv = -nz, rzv = nx; // 진행 방향 기준 오른쪽
      /* v67(#50052~#50101): 꼬마 천사 동물 — 히어로 어깨 뒤에 살랑살랑 (0.35× 높이, 전투 시야 방해 없음) */
      const flap = Math.sin(t * 13), bob = Math.sin(t * 2.8) * 0.032;
      Fd.guideOrb.visible = true;
      /* v134(#62359): 작아진 요정 — 어깨 옆(right 0.40·forward -0.12·높이 1.27)에 붙이고 부유 진폭도 비례 축소 */
      Fd.guideOrb.position.set(p.x + rxv * 0.40 - nx * 0.12 + Math.sin(t * 1.9) * 0.022, 1.27 + bob, p.z + rzv * 0.40 - nz * 0.12 + Math.cos(t * 1.7) * 0.022);
      /* v72(#53077): 요정은 목표 방향을 따로 보지 않고 — 항상 모험가와 같은 곳을 바라본다(hero.rotation.y 부드럽게 동기화) */
      const _fWant = (Fd.hero && Fd.hero.group) ? Fd.hero.group.rotation.y : (p.facing || 0);
      let _fd = _fWant - Fd.guideOrb.rotation.y;
      while (_fd > Math.PI) _fd -= TAU; while (_fd < -Math.PI) _fd += TAU;
      Fd.guideOrb.rotation.y += _fd * Math.min(1, dt * 12);
      Fd.guideOrb.rotation.z = Math.sin(t * 2.2) * 0.07;
      if (Fd.guideWings && Fd.guideWings.length >= 2) { Fd.guideWings[0].rotation.z = -(0.28 + 0.42 * flap); Fd.guideWings[1].rotation.z = (0.28 + 0.42 * flap); }
      if (Fd._fairyMixer) Fd._fairyMixer.update(dt); /* v95: 미니 드래곤 Flying 날갯짓(폴백 사자 idle) */
      /* 흐르는 황금빛 점선 — 히어로 발밑에서 목표 쪽으로 */
      const dn = Fd.guideDots ? Fd.guideDots.length : 0; const span = Math.min(dl - 0.4, 8.2); const flow = (t * 2.6) % 1;
      for (let i = 0; i < dn; i++) {
        const dm = Fd.guideDots[i]; const s = ((i + flow) / dn) * span;
        if (s < 0.5 || span < 0.6) { dm.visible = false; continue; }
        const sway = Math.sin(s * 1.15 - t * 3.4) * Math.min(0.22, s * 0.05);
        dm.visible = true;
        dm.position.set(p.x + nx * s + rxv * sway, 0.075, p.z + nz * s + rzv * sway);
        const k = s / Math.max(1, span);
        dm.scale.setScalar((1.15 - 0.62 * k) * (0.82 + 0.28 * Math.sin(t * 7 + i * 1.3)));
        dm.material.opacity = (0.98 - 0.45 * k) * (0.82 + 0.18 * Math.sin(t * 6.5 + i * 0.9));
      }
      /* 목표 지점 은은한 빛기둥 */
      if (Fd.guideBeam) { Fd.guideBeam.visible = true; Fd.guideBeam.position.set(gt.x, 2.6, gt.z); Fd.guideBeam.material.opacity = 0.44 + 0.14 * Math.sin(t * 2.4); Fd.guideBeam.rotation.y = t * 0.25; }
    } else {
      Fd.guideOrb.visible = false; if (Fd.guideDots) for (let i = 0; i < Fd.guideDots.length; i++) Fd.guideDots[i].visible = false; if (Fd.guideBeam) Fd.guideBeam.visible = false;
    }
  } else if (Fd.guideOrb) {
    Fd.guideOrb.visible = false; if (Fd.guideDots) for (let i = 0; i < Fd.guideDots.length; i++) Fd.guideDots[i].visible = false; if (Fd.guideBeam) Fd.guideBeam.visible = false;
  }

  // 카메라: 오빗(좌우 yaw · 상하 pitch) + 핀치 줌(3.5~42) + 자동 추적
  const asp = window.innerWidth / window.innerHeight; const portrait = asp < 0.85;
  Fd.cam.fov = portrait ? 65 : 62; Fd.cam.aspect = asp; Fd.cam.updateProjectionMatrix();
  if (Fd.camTouched > 0) Fd.camTouched -= dt;
  else if (g.settings.autoFollow && moving && Math.abs(Fd.camYaw) > 0.002) { Fd.camYaw -= Math.sign(Fd.camYaw) * Math.min(Math.abs(Fd.camYaw), dt * 0.7); }
  if (Fd.camDist == null) Fd.camDist = portrait ? 13.6 : 12.6;
  const cdist = clamp(Fd.camDist, 3.5, 42); const cpitch = clamp(Fd.camPitch, 0.22, 1.32);
  const cx = p.x + Math.sin(Fd.camYaw) * Math.cos(cpitch) * cdist;
  const cy = 1.25 + Math.sin(cpitch) * cdist;
  const cz = p.z + Math.cos(Fd.camYaw) * Math.cos(cpitch) * cdist;
  const kk = Math.min(1, dt * 8);
  Fd.cam.position.x = lerp(Fd.cam.position.x, cx, kk); Fd.cam.position.y = lerp(Fd.cam.position.y, cy, kk); Fd.cam.position.z = lerp(Fd.cam.position.z, cz, kk);
  /* v144(#64398): 주인공을 화면 세로 42~48% 지점(중앙 위)으로 — 시선 목표를 화면-아래 방향(카메라 쪽)으로 살짝 내림 */
  { const _ho = portrait ? 1.36 : 1.30; const _sp = Math.sin(cpitch), _cp = Math.cos(cpitch); Fd.cam.lookAt(p.x + Math.sin(Fd.camYaw) * _sp * _ho, 1.25 - _cp * _ho, p.z + Math.cos(Fd.camYaw) * _sp * _ho); }
  if (Fd.kick > 0) { Fd.kick = Math.max(0, Fd.kick - rawDt * 3.2); Fd.cam.position.x += (Fd.kickX || 0) * Fd.kick * 2.4; Fd.cam.position.z += (Fd.kickZ || 0) * Fd.kick * 2.4; }
  try { if (W.updateRocks) W.updateRocks(rawDt || dt); } catch (e) {}
  /* v10.8(#41579): 매 프레임(저비용) 카메라→히어로 시야를 가리는 오브젝트를 부드럽게 0.50 반투명 페이드 */
  try { _updateFieldOcclusion(Fd, dt); } catch (e) {}
  W.tickShadow(Fd.sun, dt);
  try { if (W.updateBoothBadges) W.updateBoothBadges(dt); } catch (e) {}
  try { _ehpEnsureHook(); if (W.updateEnemyHpBars) W.updateEnemyHpBars(rawDt || dt); } catch (e) {}
  if (Fd.fx) Fd.fx.update(dt);
  try { _fairySayTick(dt, t); } catch (e) {}
};

/* ================================================================ v10.8(#41579): 필드 카메라-히어로 시야 가림 페이드 (나무·바위·건물 → opacity 0.50) ============ */
W._mkInstFade = function(mesh, count){ return _mkInstFade(mesh, count); }; /* v82: 외곽 숲(petland-wild-v93)도 같은 aFade 인스턴스 페이드 공유 */
function _mkInstFade(mesh, count){
  const arr = new Float32Array(count); arr.fill(1);
  const attr = new THREE.InstancedBufferAttribute(arr, 1); attr.setUsage(THREE.DynamicDrawUsage);
  mesh.geometry.setAttribute('aFade', attr);
  const mat = mesh.material;
  mat.transparent = true;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float aFade;\nvarying float v108Fade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  v108Fade = aFade;');
    sh.fragmentShader = 'varying float v108Fade;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.a *= v108Fade;');
  };
  mat.needsUpdate = true;
  return attr;
}
function _applyOccluder(o, a){
  if (o.kind === 'inst') {
    try { for (const pr of o.attrs) { pr[0].array[pr[1]] = a; pr[0].needsUpdate = true; } } catch (e) {}
    if (o.mesh) { const now = a < 0.999; if (now !== o._flag) { o._flag = now; const u = o.mesh.userData; u._faded = Math.max(0, (u._faded || 0) + (now ? 1 : -1)); o.mesh.material.depthWrite = (u._faded === 0); } }
  } else if (o.kind === 'obj') {
    for (const rec of o.mats) { const m = rec.m; if (a < 0.999) { m.transparent = true; m.opacity = a; m.depthWrite = false; } else { m.transparent = rec.tr; m.opacity = rec.op; m.depthWrite = rec.dw; } }
  }
}
/* v82: 가림 페이드 마감 — ① 불투명도 0.50 → 0.35 ② 플레이어 바로 앞/뒤로 걸친 나무(t 0.02~1.06)까지 포함
   ③ 시선 판정은 6프레임 간격 + 0.25m 이동 시에만(부드러운 보간은 매 프레임) ④ 근접 거리 필터로 먼 오브젝트 생략 */
const _OCC_OPACITY = 0.35, _OCC_FRAME_SKIP = 6, _OCC_T_MAX = 1.06;
let _occTick = 0, _occKey = '';
function _updateFieldOcclusion(Fd, dt){
  if (!Fd || !Fd.occluders || !Fd.occluders.length || !Fd.cam || !Fd.player) return;
  const cam = Fd.cam.position, p = Fd.player;
  const ax = cam.x, az = cam.z, bx = p.x, bz = p.z;
  const dx = bx - ax, dz = bz - az; const L2 = dx * dx + dz * dz || 1; const segLen = Math.sqrt(L2);
  _occTick++;
  const key = Math.round(bx * 4) + ',' + Math.round(bz * 4) + ',' + Math.round(ax * 4) + ',' + Math.round(az * 4);
  const doTest = _occTick >= _OCC_FRAME_SKIP || key !== _occKey;
  if (doTest) { _occTick = 0; _occKey = key; }
  const kk = Math.min(1, (dt || 0.016) * 14);
  let fadedN = 0, hitN = 0;
  for (let i = 0; i < Fd.occluders.length; i++) {
    const o = Fd.occluders[i];
    if (doTest) {
      let hit = false;
      /* 근접 거리 필터: 카메라 거리 밖(플레이어 뒤쪽)에 있는 오브젝트는 시선 판정 자체를 생략 */
      if (Math.hypot(o.x - bx, o.z - bz) < segLen + o.r + 0.5) {
        const t = ((o.x - ax) * dx + (o.z - az) * dz) / L2;
        if (t > 0.02 && t < _OCC_T_MAX) { const qx = ax + dx * t, qz = az + dz * t; if (Math.hypot(o.x - qx, o.z - qz) < o.r) hit = true; }
      }
      o._hit = hit;
    }
    const target = o._hit ? _OCC_OPACITY : 1;
    o.cur += (target - o.cur) * kk;
    if (Math.abs(o.cur - target) < 0.002) o.cur = target;
    if (Math.abs(o.cur - o._last) > 0.0025) { o._last = o.cur; _applyOccluder(o, o.cur); }
    if (o._hit) hitN++;
    if (o._hit || o.cur < 0.999) fadedN++;
  }
  Fd.occlusion = { count: Fd.occluders.length, faded: fadedN, hit: hitN, camDist: +segLen.toFixed(2), opacity: _OCC_OPACITY, frameSkip: _OCC_FRAME_SKIP };
}
W.wadeState = function(){
  const Fd = F; const p = Fd && Fd.player; if (!Fd || !Fd.POND) return null;
  const pd = Fd.POND;
  return { inPond: !!Fd.pondWade, t: +(Fd.pondWadeT || 0).toFixed(2), speedMul: Fd.pondWade ? 0.72 : 1, player: p ? [+p.x.toFixed(2), +p.z.toFixed(2)] : null, pond: { x: pd.x, z: pd.z, r: pd.r }, canWalkPondEdge: W.canWalk(pd.x + 2.2, pd.z), canWalkPondCenter: W.canWalk(pd.x, pd.z) };
};
W.fieldOcclusionState = function(){
  const Fd = F; if (!Fd || !Fd.occluders) return { count: 0, faded: 0, list: [] };
  const cam = Fd.cam ? Fd.cam.position : null, p = Fd.player;
  const list = [];
  for (const o of Fd.occluders) { if (o.cur < 0.999) { list.push({ kind: o.kind, name: o.name || 'inst', x: +o.x.toFixed(1), z: +o.z.toFixed(1), fade: +o.cur.toFixed(2), opacity: o.kind === 'obj' && o.mats[0] ? +o.mats[0].m.opacity.toFixed(2) : +o.cur.toFixed(2), transparent: o.kind === 'obj' && o.mats[0] ? !!o.mats[0].m.transparent : true }); } }
  return { count: Fd.occluders.length, faded: list.length, cam: cam ? [+cam.x.toFixed(1), +cam.y.toFixed(1), +cam.z.toFixed(1)] : null, player: p ? [+p.x.toFixed(1), +p.z.toFixed(1)] : null, list: list.slice(0, 12) };
};
/* v170(#44508): 마을 울타리 원호 충돌 — 울타리(중심 a.x·a.z · 반지름 a.r · 원호 스팬 a.spans[도])를 캐릭터가 뚫지 못한다.
   canWalk = 밴드 안이면 막힘(축 분할 이동이라 자연스럽게 미끄러짐) · pushOutSolid = 원호 반지름 방향으로 부드럽게 밀어냄.
   스팬은 0~360도 [a0, a1] 이고 a1 > 360 이면 360° 를 넘어 wrap 한 원호다. 대문·출입구는 스팬 밖(열림). */
function fenceArcSpanHit(arc, deg) {
  if (!arc || !arc.spans) return false;
  var d = ((deg % 360) + 360) % 360;
  for (var i = 0; i < arc.spans.length; i++) {
    var s = arc.spans[i];
    if (d >= s[0] && d <= s[1]) return true;
    if (s[1] > 360 && d + 360 >= s[0] && d + 360 <= s[1]) return true;
  }
  return false;
}
/* v170(#44541): 점프 높이(jumpY) 가 0.35m 를 넘으면 height ≤ 1.1m 낮은 소품은 충돌을 통과한다(화단·덤불·작은 돌·벤치·낮은 울타리) */
var JUMP_CLEAR_Y = 0.35, JUMP_CLEAR_H = 1.1;
function _jumpOverLow(jy, h) { return jy > JUMP_CLEAR_Y && h != null && h <= JUMP_CLEAR_H; }
function fenceArcBlocked(arcs, x, z, rad, jy) {
  if (!arcs || !arcs.length) return false;
  var rr = rad == null ? 0 : rad;
  var jumpY = +jy || 0;
  for (var i = 0; i < arcs.length; i++) {
    var a = arcs[i]; if (!a || !a.r) continue;
    if (_jumpOverLow(jumpY, a.h)) continue;   /* v170(#44541): 낮은 울타리는 점프로 훌쩍 */
    var dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz);
    if (Math.abs(d - a.r) > (a.half == null ? 0.1 : a.half) + rr) continue;
    if (fenceArcSpanHit(a, Math.atan2(dz, dx) * 180 / Math.PI)) return true;
  }
  return false;
}
function fenceArcResolve(arcs, x, z, rad, jy) {
  if (!arcs || !arcs.length) return [x, z];
  var rr = rad == null ? 0.42 : rad, px = x, pz = z;
  var jumpY = +jy || 0;
  for (var pass = 0; pass < 2; pass++) {
    for (var i = 0; i < arcs.length; i++) {
      var a = arcs[i]; if (!a || !a.r) continue;
      if (_jumpOverLow(jumpY, a.h)) continue;   /* v170(#44541): 점프 중 낮은 울타리는 밀어내지 않는다 */
      var dx = px - a.x, dz = pz - a.z, d = Math.hypot(dx, dz);
      var band = (a.half == null ? 0.1 : a.half) + rr;
      if (Math.abs(d - a.r) >= band) continue;
      if (!fenceArcSpanHit(a, Math.atan2(dz, dx) * 180 / Math.PI)) continue;
      var target = d < a.r ? (a.r - band) : (a.r + band);
      if (d < 1e-4) { px = a.x + (a.r - band); pz = a.z; continue; }
      px = a.x + dx / d * target; pz = a.z + dz / d * target;
    }
  }
  return [px, pz];
}
W.fenceArcSpanHit = function (arc, deg) { return fenceArcSpanHit(arc, deg); };
W.fenceArcBlocked = function (arcs, x, z, rad, jy) { return fenceArcBlocked(arcs, x, z, rad, jy); };
W.fenceArcResolve = function (arcs, x, z, rad, jy) { return fenceArcResolve(arcs, x, z, rad, jy); };
W.JUMP_CLEAR_Y = JUMP_CLEAR_Y; W.JUMP_CLEAR_H = JUMP_CLEAR_H; W.jumpOverLow = _jumpOverLow;
W.canWalk = function(x, z, jy){
  const _jy = +jy || 0;
  if (Math.abs(x) > D.WORLD_BOUND || Math.abs(z) > D.WORLD_BOUND) return false;
  const Fd = F;
  if (Math.hypot(x - Fd.FOUNTAIN.x, z - Fd.FOUNTAIN.z) < Fd.FOUNTAIN.r) return false;
  /* v10.8(#45181): 달빛 연못 진입 충돌 해제 — 물속에 들어가 첨벙첨벙 물놀이! (나무다리 위는 그대로 통행 가능) */
  if (Math.hypot(x - Fd.CAFE.x, z - Fd.CAFE.z) < 3.0) return false;
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; if (Math.hypot(x - (22.5 + Math.cos(a) * 6.4), z - (7.8 + Math.sin(a) * 6.4)) < 0.45) return false; }
  if (Math.hypot(x - 26.5, z + 24.0) < 2.4) return false;       // 풍차
  if (Math.hypot(x - Fd.RUINS.x, z - Fd.RUINS.z) < 1.5) return false; // 제단
  if (Math.hypot(x - Fd.DUNGEON.x, z - Fd.DUNGEON.z) < 1.7) return false; // 던전 포탈
  /* v72(#53114): 광장 오락실 입구는 Fd.booths 의 충돌체(colR)가 담당 — 좌표 고정 충돌 제거 */
  if (Math.hypot(x - 5.6, z - 7.9) < 1.2 || Math.hypot(x + 5.4, z - 7.6) < 1.2) return false; // 노점
  /* v10.6: 광장 3D 부스 거리 충돌 */
  if (Fd.booths) for (let i = 0; i < Fd.booths.length; i++) { const b = Fd.booths[i]; if (Math.hypot(x - b.x, z - b.z) < (b.colR || 1.6)) return false; }
  /* v67(#52163·#52176·#49599): 화분·분수 둘레·벤치·가로등·바위·노점·우물 등 소품 전수 원형 충돌 */
  if (Fd.solids) for (let i = 0; i < Fd.solids.length; i++) { const sl = Fd.solids[i]; if (_jumpOverLow(_jy, sl.h)) continue; if (Math.hypot(x - sl.x, z - sl.z) < sl.r) return false; }   /* v170(#44541): 점프 중 낮은 소품 통과 */
  /* v9.9: 바위 · 큰 나무 줄기 — 안으로 합체하지 못하도록 원형 충돌 */
  if (Fd.rocks) for (let i = 0; i < Fd.rocks.length; i++) { const rk = Fd.rocks[i]; if (_jumpOverLow(_jy, rk.h)) continue; if (rk.alive && Math.hypot(x - rk.x, z - rk.z) < rk.r + 0.32) return false; }   /* v170(#44541): 작은 돌 점프 넘기 */
  if (Fd.treeCols) for (let i = 0; i < Fd.treeCols.length; i++) { const tr = Fd.treeCols[i]; if (Math.hypot(x - tr.x, z - tr.z) < tr.r) return false; }
  /* v170(#44508): 마을 울타리 원호 충돌 — 대문·출입구 스팬 밖은 열려 있고, 울타리 구간은 통과 불가(축 분할 이동으로 자연스럽게 미끄러짐) */
  if (Fd.fenceArcs && Fd.fenceArcs.length && fenceArcBlocked(Fd.fenceArcs, x, z, 0.28, _jy)) return false;
  return true;
};
/* v9.9: 바위·나무 원형 충돌체 밖으로 부드럽게 밀어내기 (히어로 · 몬스터 · 야생 펫 공용) */
W.pushOutSolid = function(x, z, rad, jy){
  const Fd = F; if (!Fd) return [x, z]; rad = rad == null ? 0.42 : rad; let px = x, pz = z;
  const _jy = +jy || 0;
  const solve = (cx, cz, cr) => { const dx = px - cx, dz = pz - cz; const d = Math.hypot(dx, dz); const min = cr + rad; if (d < min) { if (d < 0.0001) { px = cx + min; } else { px = cx + dx / d * min; pz = cz + dz / d * min; } } };
  if (Fd.solids) for (let i = 0; i < Fd.solids.length; i++) { const sl = Fd.solids[i]; if (_jumpOverLow(_jy, sl.h)) continue; solve(sl.x, sl.z, sl.r * 0.92); }
  if (Fd.rocks) for (let i = 0; i < Fd.rocks.length; i++) { const rk = Fd.rocks[i]; if (_jumpOverLow(_jy, rk.h)) continue; if (rk.alive) solve(rk.x, rk.z, rk.r * 0.92); }
  if (Fd.treeCols) for (let i = 0; i < Fd.treeCols.length; i++) solve(Fd.treeCols[i].x, Fd.treeCols[i].z, Fd.treeCols[i].r);
  if (Fd.fenceArcs && Fd.fenceArcs.length) { const fr = fenceArcResolve(Fd.fenceArcs, px, pz, rad, _jy); px = fr[0]; pz = fr[1]; }   /* v170(#44508): 울타리 안쪽/바깥쪽으로 부드럽게 밀어냄 · v170(#44541): 점프 중 낮은 울타리는 통과 */
  return [px, pz];
};
/* ================================================================ v10.6: 광장 3D 부스 '입장' 배지 · 바로 입장 */
W.ensureBoothBadges = function(){
  const Fd = F; if (Fd.boothLayer) return Fd.boothLayer;
  const layer = document.createElement('div'); layer.id = 'boothLayer';
  document.body.appendChild(layer); Fd.boothLayer = layer;
  (Fd.booths || []).forEach(b => {
    /* v70: 숨긴 미니게임 부스 '준비 중' → v72(#53114): 이름·동작 라벨 1:1 (오락실 입구=입장 / 게임기 이름=플레이) */
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'booth-badge' + (b.soon ? ' soon' : ''); btn.setAttribute('data-booth', b.id); btn.setAttribute('aria-hidden', 'true');
    btn.innerHTML = '<span class="bb-dot"></span><span class="bb-name">' + b.name + '</span><span class="bb-go' + (b.soon ? ' soon' : '') + '">' + (b.soon ? '준비 중' : (b.goLabel || b.go || '입장')) + '</span>';
    if (b.soon) { btn.disabled = true; btn.setAttribute('aria-disabled', 'true'); }
    btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (b.soon) return; try { window.GameAudio && window.GameAudio.uiSelect && window.GameAudio.uiSelect(); } catch (er) {} try { W.boothEnter(b.id); } catch (er) {} });
    layer.appendChild(btn); b.badge = btn;
  });
  return layer;
};
W.boothEnter = function(id){
  const Fd = F; const b = (Fd.booths || []).find(q => q.id === id); if (!b) return null;
  /* v70: 숨긴 부스(붕어빵·펫 버스)는 준비 중 — 숨긴 미니게임으로 입장하지 않는다 */
  if (b.soon) { try { D.UI && D.UI.toast && D.UI.toast(b.name + ' · 준비 중이에요!', 'warn'); } catch (e) {} return null; }
  if (D.app && D.app.mode && D.app.mode !== 'field') return null;
  try { if (D.UI && D.UI.arcade && D.UI.arcade.closeHub) D.UI.arcade.closeHub(true); } catch (e) {}
  try {
    if (b.hub) { if (D.UI && D.UI.arcade && D.UI.arcade.openHub) { D.UI.arcade.openHub(); return 'hub'; } return null; }
    const r = (D.app && D.app.enterArcade) ? D.app.enterArcade(b.game, 1, {}) : (W.arcadeStart ? W.arcadeStart(b.game, 1, {}) : null);
    return b.game;
  } catch (e) { return null; }
};
W.updateBoothBadges = function(dt){
  const Fd = F; if (!Fd.booths || !Fd.booths.length) return;
  if (!Fd.boothLayer) W.ensureBoothBadges();
  Fd._badgeT = (Fd._badgeT || 0) + (dt || 0.016);
  if (Fd._badgeT < 0.05) return; Fd._badgeT = 0;
  const layer = Fd.boothLayer; if (!layer) return;
  const p = Fd.player; if (!p || !Fd.cam) return;
  let modalOpen = false;
  try { modalOpen = !!document.querySelector('#arcadeHubModal.open, .v9-modal.open, #creatorScr.open, #v96Cutscene, #bagModal.open, #menuModal.open, #codexModal.open, #worldMapModal.open'); } catch (e) {}
  const active = (D.app && D.app.mode === 'field') && !modalOpen && !Fd.capture;
  if (layer.style.display !== (active ? '' : 'none')) layer.style.display = active ? '' : 'none';
  if (!active) { for (const b of Fd.booths) { if (b.badge && b.badge.classList.contains('on')) { b.badge.classList.remove('on'); b.badge.setAttribute('aria-hidden', 'true'); } b.near = false; } return; }
  const v = Fd._bv || (Fd._bv = new THREE.Vector3());
  const Wd = window.innerWidth, Hd = window.innerHeight;
  /* v69(#50277): 가장 가까운 시설 1개의 [입장] 말풍선만 표시 — 인접 부스 말풍선 겹침 0 */
  let bestB = null, bestD = 1e9;
  for (const b of Fd.booths) { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < (b.nearR || 4.8) && d < bestD) { bestD = d; bestB = b; } }
  for (const b of Fd.booths) {
    const el = b.badge; if (!el) continue;
    const near = b === bestB;
    if (!!b.near !== near) { b.near = near; el.classList.toggle('on', near); el.setAttribute('aria-hidden', near ? 'false' : 'true'); }
    if (!near) continue;
    v.set(b.top.x, b.top.y, b.top.z).project(Fd.cam);
    if (v.z > 1 || v.z < -1) { el.style.opacity = '0'; continue; }
    el.style.opacity = '';
    const sx = (v.x * 0.5 + 0.5) * Wd, sy = (-v.y * 0.5 + 0.5) * Hd;
    const bob = Math.sin((Fd.t || 0) * 3.2 + b.x) * 3;
    const bx = Math.max(92, Math.min(Wd - 92, sx)); // 화면 밖으로 넘치지 않게 좌우 클램프
    el.style.transform = 'translate(-50%,-100%) translate(' + Math.round(bx) + 'px,' + Math.round(sy - 10 + bob) + 'px)';
  }
};
/* ================================================================ v67(#50132): 적 머리 위 초슬림 #E84545 붉은 HP 바
   — 필드(wildV93) · 던전(dungeon) 몬스터 공용 DOM 오버레이. 가득 찬 HP + 멀리 있으면 숨김(화면 깨끗) */
/* v182 병렬 1 (#44709): 오락실 모달 위로 빨간 몹 HP 바가 뚫고 나오던 원인 —
   #hud(z-index 30 · position:fixed)가 스태킹 컨텍스트를 만들어 그 안의 .v9-modal(z 100)은 전부 z 30 층에 갇히는데,
   #enemyHpLayer 는 body 직속(z 30)으로 #hud 보다 뒤에 append 돼 같은 z 30 에서 DOM 순서로 이겨 모든 모달 위에 그려졌다.
   → ① #enemyHpLayer z-index 를 #hud(30) 미만 28 로 내리고 ② 어떤 모달/시트가 열려 있으면 월드 HP 바를 100% 숨긴다. */
function _ehpModalOpen(){
  try {
    if (typeof document === 'undefined' || !document.querySelector) return false;
    if (document.querySelector('.v9-modal.open, #arcadeHubModal.open, #creatorScr.open, #v96Cutscene, [data-modal-open="1"], .mh-modal.on, #arcadeResult.show, #arcadePlay.show')) return true;
    if (document.body && document.body.classList && document.body.classList.contains('cutting')) return true;
  } catch (e) {}
  return false;
}
function _ehpHideAll(){
  try {
    const Fd = F; if (!Fd || !Fd._ehpLayer) return;
    if (Fd._ehpLayer.style.display !== 'none') Fd._ehpLayer.style.display = 'none';
    const items = Fd._ehpItems || []; for (let i = 0; i < items.length; i++) if (items[i].wrap.style.opacity !== '0') items[i].wrap.style.opacity = '0';
  } catch (e) {}
}
/* v182 병렬 1 (#44709): 모달 열림 상태를 body 클래스로도 내보내 CSS 가 던전·서바이벌·러시 몹 HP 바(#v96HpBars · z 95 body 직속)까지 100% 숨긴다 */
function _ehpSyncModalClass(open){
  try {
    const b = document.body; if (!b || !b.classList) return;
    const want = !!open, has = b.classList.contains('v182-modal-hide-hp');
    if (has !== want) b.classList.toggle('v182-modal-hide-hp', want);
  } catch (e) {}
}
function _ehpEnsureHook(){
  if (W.updateDungeon && !W.updateDungeon._ehpWrapped) {
    const _orig = W.updateDungeon;
    W.updateDungeon = function(dt, input){ const r = _orig.apply(this, arguments); try { if (W.updateEnemyHpBars) W.updateEnemyHpBars(dt); } catch (e) {} return r; };
    W.updateDungeon._ehpWrapped = true;
  }
  if (!F._ehpT) F._ehpT = setInterval(function(){
    try {
      _ehpEnsureHook();
      const m = D.app && D.app.mode;
      if (((m !== 'field' && m !== 'dungeon') || _ehpModalOpen()) && F._ehpLayer && F._ehpLayer.style.display !== 'none') F._ehpLayer.style.display = 'none';
      _ehpSyncModalClass(_ehpModalOpen());
    } catch (e) {}
  }, 300);
}
W.ensureEnemyHpBars = function(){
  const Fd = F; if (Fd._ehpLayer) return Fd._ehpLayer;
  const layer = document.createElement('div'); layer.id = 'enemyHpLayer';
  layer.style.cssText = 'position:fixed;inset:0;z-index:28;pointer-events:none;overflow:hidden;display:none;';
  document.body.appendChild(layer);
  Fd._ehpLayer = layer; Fd._ehpItems = [];
  return layer;
};
function _ehpTake(){
  const Fd = F; for (let i = 0; i < Fd._ehpItems.length; i++) if (!Fd._ehpItems[i].used) { const e = Fd._ehpItems[i]; e.used = true; return e; }
  if (Fd._ehpItems.length >= 28) return null;
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:absolute;left:0;top:0;width:34px;height:5px;border-radius:99px;background:rgba(20,13,17,0.62);box-shadow:0 1px 2px rgba(0,0,0,0.4),0 0 0 1px rgba(255,255,255,0.16);overflow:hidden;opacity:0;will-change:transform;';
  const fill = document.createElement('div');
  fill.style.cssText = 'position:absolute;left:0;top:0;bottom:0;width:100%;border-radius:99px;background:#E84545;';
  wrap.appendChild(fill); Fd._ehpLayer.appendChild(wrap);
  const e = { wrap: wrap, fill: fill, used: true }; Fd._ehpItems.push(e); return e;
}
W.updateEnemyHpBars = function(dt){
  const Fd = F; const mode = D.app && D.app.mode;
  const _mo = _ehpModalOpen(); _ehpSyncModalClass(_mo);
  if (mode !== 'field' && mode !== 'dungeon') { if (Fd._ehpLayer && Fd._ehpLayer.style.display !== 'none') Fd._ehpLayer.style.display = 'none'; return; }
  /* v182 병렬 1 (#44709): 모달(오락실 허브·가방·상점·메뉴·월드맵·코덱스 등)이 열려 있으면 월드 몹 HP 바를 그리지 않는다 */
  if (_mo) { _ehpHideAll(); return; }
  const layer = W.ensureEnemyHpBars(); layer.style.display = '';
  const items = Fd._ehpItems; for (let i = 0; i < items.length; i++) items[i].used = false;
  const cam = mode === 'field' ? Fd.cam : (W.dungeon && W.dungeon.cam);
  const p = mode === 'field' ? Fd.player : (W.dungeon && W.dungeon.player);
  if (!cam || !p) { for (let i = 0; i < items.length; i++) if (items[i].wrap.style.opacity !== '0') items[i].wrap.style.opacity = '0'; return; }
  const Wd = window.innerWidth, Hd = window.innerHeight;
  const v = Fd._ehpV || (Fd._ehpV = new THREE.Vector3());
  const list = mode === 'field' ? ((W.wildV93 && W.wildV93.pool) || []) : ((W.dungeon && W.dungeon.mobs) || []);
  for (let i = 0; i < list.length; i++) {
    const m = list[i]; let x, z, hp, mx, h, engaged;
    if (mode === 'field') {
      if (!m || !m.active || m.dying || !(m.hp > 0)) continue;
      x = m.x; z = m.z; hp = m.hp; mx = m.maxHp || m.hp; engaged = !!(m.state && m.state !== 'idle');
      h = m.role === 'boss' ? 1.9 : m.role === 'warrior' ? 1.25 : m.role === 'rogue' ? 1.08 : 1.05;
    } else {
      if (!m || !m.alive || m.dying || m.active === false || !(m.hp > 0)) continue;
      x = m.x; z = m.z; hp = m.hp; mx = m.maxHp || m.hp; engaged = !!m.aggro || !!(m.state && m.state !== 'idle');
      h = (m.RT && m.RT.h) || 1.4;
    }
    const d = Math.hypot(x - p.x, z - p.z); if (d > 26) continue;
    const damaged = hp < mx - 0.01;
    if (!damaged && !engaged && d > 5.5) continue;
    v.set(x, h + 0.34, z).project(cam);
    if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.06 || Math.abs(v.y) > 1.06) continue;
    const el = _ehpTake(); if (!el) break;
    el.wrap.style.transform = 'translate(-50%,-50%) translate(' + Math.round((v.x * 0.5 + 0.5) * Wd) + 'px,' + Math.round((-v.y * 0.5 + 0.5) * Hd) + 'px)';
    const r = Math.max(0, Math.min(1, hp / mx));
    el.fill.style.width = (r * 100).toFixed(1) + '%';
    el.wrap.style.opacity = damaged ? '1' : '0.82';
  }
  for (let i = 0; i < items.length; i++) if (!items[i].used && items[i].wrap.style.opacity !== '0') items[i].wrap.style.opacity = '0';
};
W.boothsInfo = function(){
  const Fd = F; const p = Fd.player || { x: 0, z: 0 };
  return (Fd.booths || []).map(b => { const r = b.badge && b.badge.classList.contains('on') ? b.badge.getBoundingClientRect() : null; const go = b.badge && b.badge.querySelector('.bb-go') ? b.badge.querySelector('.bb-go').textContent : null; return { id: b.id, name: b.name, game: b.game, hub: !!b.hub, soon: !!b.soon, role: b.arcadeRole || null, go: go, goLabel: b.goLabel || null, disabled: !!(b.badge && b.badge.disabled), x: b.x, z: b.z, dist: +Math.hypot(b.x - p.x, b.z - p.z).toFixed(2), near: !!b.near, badgeOn: !!(b.badge && b.badge.classList.contains('on')), badgeRect: r ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : null, meshes: b.group ? (function(){ let n = 0; b.group.traverse(o => { if (o.isMesh || o.isSprite) n++; }); return n; })() : 0, top: b.top }; });
};
/* v9.9: 바위 타격 — hp 3, 맞을 때마다 흔들림 + 돌가루, 3대째 부서질 때 파편 + 코인/강화석 드랍 + FX.boom(), 45초 뒤 리스폰 */
W.hitRock = function(rock, dmg){
  const Fd = F; if (!Fd || !rock || !rock.alive || Fd.mode && Fd.mode !== 'field') return null;
  if (rock.cd > 0.05) return { broke: false, hp: rock.hp, cd: true };
  rock.cd = 0.18; rock.hp -= 1; rock.shakeT = 0.26;
  const fx = Fd.fx;
  if (fx) fx.burst(rock.x, rock.baseY + rock.sc * 0.55, rock.z, { color: 0xd8dce4, count: 8, speed: 2.4, up: 1.8, size: 0.26, life: 0.42, tex: 'smoke_03' });
  try { if (W.fx3dThrottle('rockHitSfx', 70)) { const S = window.GameAudio || {}; if (S.hit) S.hit(false); if (S.bonk) S.bonk && S.bonk(); } } catch (e) {}
  try { if (W.fx3dThrottle('rockHitVib', 120) && navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(8); } catch (e) {}
  if (rock.hp > 0) { Fd.lastRock = { hp: rock.hp, maxHp: rock.maxHp, x: rock.x, z: rock.z, broke: false, at: performance.now() }; return { broke: false, hp: rock.hp }; }
  // 부서짐
  rock.alive = false; rock.respawnT = 45; rock.shakeT = 0;
  try { const m4b = new THREE.Matrix4().makeScale(0.0001, 0.0001, 0.0001); m4b.setPosition(rock.x, -60, rock.z); Fd.instRocks.setMatrixAt(rock.i, m4b); Fd.instRocks.instanceMatrix.needsUpdate = true; } catch (e) {}
  if (fx) { fx.burst(rock.x, rock.baseY + 0.3, rock.z, { color: 0xb9c0cc, count: 26, speed: 4.6, up: 3.6, size: 0.36, life: 0.7, tex: 'smoke_03' }); fx.burst(rock.x, rock.baseY + 0.4, rock.z, { color: 0xe8ecf2, count: 14, speed: 4.0, up: 3.0, size: 0.3, life: 0.55, tex: 'star_08' }); fx.ring(rock.x, rock.z, { color: 0xd8e0ea, r0: 0.4, r1: 2.4 + rock.sc, life: 0.4 }); }
  try { const S = window.GameAudio || {}; if (S.clash) S.clash(); if (S.boom) S.boom(); } catch (e) {}
  try { const FXb = D.FX || window.FX; if (FXb && FXb.boomAt && Fd.cam) FXb.boomAt({ x: rock.x, y: 0.8, z: rock.z }, Fd.cam, { intensity: 0.85, text: '쾅!', color: '#d8e0ea', kind: 'flare', sound: false, shake: false }); } catch (e) {}
  const g = D.game; const coins = 6 + Math.floor(Math.random() * 10);
  /* v105: 바위 드랍도 발밑에 코인·진화 사탕·물약(낮은 확률)으로 떨어진다 */
  const rdrops = [{ kind: 'coin', n: coins }];
  if (Math.random() < 0.45) rdrops.push({ kind: 'treat', n: 1 });
  if (Math.random() < 0.16) rdrops.push({ kind: 'potion', n: 1 });
  if (W.Loot && W.Loot.drop) W.Loot.drop('field', rdrops, rock.x, rock.z);
  else { g.coins += coins; try { D.trackDaily && D.trackDaily('coinsEarned', coins); } catch (e) {} if (rdrops.length > 1) g.treats = (g.treats || 0) + 1; }
  try { /* v181 병렬 3 (#72473): 바위 격파 보상 저장은 1200ms 디바운스(pagehide·백그라운드 즉시 flush) */ if (D && typeof D.saveDebounced === 'function') D.saveDebounced(); else if (D && D.save) D.save(); if (D.UI && D.UI.refreshHud) D.UI.refreshHud(); } catch (e) {}
  Fd.kick = Math.max(Fd.kick || 0, 0.22);
  Fd.lastRock = { hp: 0, maxHp: rock.maxHp, x: rock.x, z: rock.z, broke: true, coins, at: performance.now() };
  return { broke: true, hp: 0, coins };
};
/* v9.9: 바위 흔들림 · 리스폰 타이머 (updateField 끝에서 매 프레임 호출) */
W.updateRocks = function(dt){
  const Fd = F; if (!Fd || !Fd.rocks || !Fd.instRocks) return;
  const t = Fd.t || 0; let dirty = false;
  const m4r = new THREE.Matrix4(), p4r = new THREE.Vector3(), s4r = new THREE.Vector3();
  for (let i = 0; i < Fd.rocks.length; i++) {
    const rk = Fd.rocks[i]; if (rk.cd > 0) rk.cd = Math.max(0, rk.cd - dt);
    if (!rk.alive) {
      rk.respawnT = Math.max(0, rk.respawnT - dt);
      if (rk.respawnT <= 0) { const pd = Math.hypot(Fd.player.x - rk.x, Fd.player.z - rk.z); if (pd > 12) { rk.alive = true; rk.hp = rk.maxHp; p4r.set(rk.x, rk.baseY, rk.z); s4r.set(rk.sc, rk.sc * 0.75, rk.sc); m4r.compose(p4r, rk.quat, s4r); Fd.instRocks.setMatrixAt(rk.i, m4r); dirty = true; } }
      continue;
    }
    if (rk.shakeT > 0) {
      rk.shakeT = Math.max(0, rk.shakeT - dt); const k = rk.shakeT / 0.26; const wob = 1 + Math.sin(rk.shakeT * 70) * 0.1 * k;
      p4r.set(rk.x + Math.sin(rk.shakeT * 55) * 0.06 * k, rk.baseY, rk.z); s4r.set(rk.sc * wob, rk.sc * 0.75 * (2 - wob), rk.sc * wob); m4r.compose(p4r, rk.quat, s4r); Fd.instRocks.setMatrixAt(rk.i, m4r); dirty = true;
      if (rk.shakeT <= 0) { p4r.set(rk.x, rk.baseY, rk.z); s4r.set(rk.sc, rk.sc * 0.75, rk.sc); m4r.compose(p4r, rk.quat, s4r); Fd.instRocks.setMatrixAt(rk.i, m4r); }
    }
  }
  if (dirty) Fd.instRocks.instanceMatrix.needsUpdate = true;
};

/* 간식 포획 연출 시작 (3번 흔들고 팡!) */
W.startCapture = function(key){
  const Fd = F; if (Fd.capture) return false;
  const w = Fd.wild.find(q => q.key === key); if (!w || !w.pet.group.visible) return false;
  Fd.capture = { key, t: 0, nextShake: 0, shakesDone: 0 };
  try { window.GameAudio && window.GameAudio.captureThrow && window.GameAudio.captureThrow(); } catch (e) {}
  if (Fd.fx) { Fd.fx.burst(w.x, 0.8, w.z, { color: 0x8ce690, count: 8, speed: 1.8, up: 2.2, size: 0.26, tex: 'star_01' }); }
  return true;
};
W.captureInfo = function(){ const c = F.capture; return c ? { active: true, key: c.key, t: +c.t.toFixed(2), shakes: c.shakesDone } : { active: false }; };

/* 상호작용 대상 찾기 */
W.findContext = function(){
  const Fd = F; const p = Fd.player; let best = null, bd = 1e9;
  if (Fd.capture) { Fd.ctx = null; return null; }
  for (let i = 0; i < Fd.wild.length; i++) {
    const w = Fd.wild[i]; if (w.night && !Fd.night) continue;
    const d = Math.hypot(w.x - p.x, w.z - p.z);
    if (d < 3.0 && d < bd) { bd = d; best = { type: 'wild', key: w.key, name: w.def.ko, d }; }
  }
  const dc = Math.hypot(Fd.CAFE.doorX - p.x, Fd.CAFE.doorZ - p.z);
  if (dc < 3.4 && dc < bd) { bd = dc; best = { type: 'cafe', d: dc }; }
  const da = Math.hypot(Fd.ARENA.dx - p.x, Fd.ARENA.dz - p.z);
  if (da < 3.6 && da < bd) { bd = da; best = { type: 'arena', d: da }; }
  const dk = Math.hypot(Fd.ARCADE.dx - p.x, Fd.ARCADE.dz - p.z);
  if (dk < 3.2 && dk < bd) { bd = dk; best = { type: 'arcade', d: dk }; }
  const dd = Math.hypot(Fd.DUNGEON.dx - p.x, Fd.DUNGEON.dz - p.z);
  if (dd < 3.8 && dd < bd) { bd = dd; best = { type: 'dungeon', d: dd }; }
  Fd.ctx = best;
  return best;
};

/* 미니맵 그리기 (2D) — 반경 ±62 */
W.drawMinimap = function(ctx, size){
  const Fd = F; const R = 126; const s = size / R; const m = (v) => size / 2 + v * s;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 1, 0, TAU); ctx.clip();
  ctx.fillStyle = Fd.night ? '#2f4a57' : '#8fd06a'; ctx.fillRect(0, 0, size, size);
  // 숲 · 들판 · 유적 초원
  ctx.fillStyle = Fd.night ? '#24443a' : '#5faa4f'; ctx.beginPath(); ctx.arc(m(Fd.FOREST.x), m(Fd.FOREST.z), 20 * s, 0, TAU); ctx.fill();
  ctx.fillStyle = Fd.night ? '#3a5037' : '#c8e474'; ctx.beginPath(); ctx.arc(m(Fd.MEADOW.x), m(Fd.MEADOW.z), 12 * s, 0, TAU); ctx.fill();
  ctx.fillStyle = Fd.night ? '#4a4a44' : '#cfd6b8'; ctx.beginPath(); ctx.arc(m(Fd.RUINS.x), m(Fd.RUINS.z), 8 * s, 0, TAU); ctx.fill();
  /* v89: 서리 설원 (외곽 북동) */
  try { ctx.fillStyle = Fd.night ? '#8fb6d8' : '#eaf7ff'; ctx.beginPath(); ctx.arc(m(Fd.SNOW.x), m(Fd.SNOW.z), Fd.SNOW.r * s, 0, TAU); ctx.fill(); } catch (e) {}
  // 길 (굵은 흐린 선)
  ctx.strokeStyle = Fd.night ? 'rgba(190,170,120,.35)' : 'rgba(240,222,176,.75)'; ctx.lineWidth = Math.max(1.5, 2.2 * s); ctx.lineCap = 'round';
  [[[0, 3], [-13.1, -5.3]], [[2, 3], [14.2, 4.6]], [[-1.5, 4.5], [-28.8, 23]], [[-2.5, 0.5], [-27.5, -26.5]], [[3.5, 0.5], [29, -25]], [[6.5, 3.5], [32.4, 31.6]], [[7.8, -4.6], [41.2, -20.5]]].forEach(pr => { ctx.beginPath(); ctx.moveTo(m(pr[0][0]), m(pr[0][1])); ctx.lineTo(m(pr[1][0]), m(pr[1][1])); ctx.stroke(); });
  // 연못
  ctx.fillStyle = Fd.night ? '#2d6a8c' : '#59c2ee'; ctx.beginPath(); ctx.arc(m(Fd.POND.x), m(Fd.POND.z), Fd.POND.r * s, 0, TAU); ctx.fill();
  // 광장
  ctx.fillStyle = Fd.night ? '#6d6a62' : '#efe0bb'; ctx.beginPath(); ctx.arc(m(0), m(0), 13.4 * s, 0, TAU); ctx.fill();
  // 투기장
  ctx.fillStyle = '#d8b98a'; ctx.beginPath(); ctx.arc(m(22.5), m(7.8), 6.2 * s, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8f7a55'; ctx.lineWidth = 1.2; ctx.stroke();
  // 카페 · 던전 · 오락실
  ctx.fillStyle = '#e08a5c'; ctx.fillRect(m(Fd.CAFE.x) - 3.0 * s, m(Fd.CAFE.z) - 3.0 * s, 6.0 * s, 6.0 * s);
  ctx.fillStyle = '#8d6bff'; ctx.beginPath(); ctx.arc(m(Fd.DUNGEON.x), m(Fd.DUNGEON.z), 3.4 * s, 0, TAU); ctx.fill();
  ctx.fillStyle = '#63c7f5'; ctx.fillRect(m(Fd.ARCADE.x) - 2.0 * s, m(Fd.ARCADE.z) - 2.0 * s, 4.0 * s, 4.0 * s);
  // 분수
  ctx.fillStyle = '#7fd4f5'; ctx.beginPath(); ctx.arc(m(0), m(-2.5), 1.9 * s, 0, TAU); ctx.fill();
  // 야생 펫 점
  const pulse = 0.6 + 0.4 * Math.sin(Fd.t * 5);
  Fd.wild.forEach(w => {
    if (w.night && !Fd.night) return;
    ctx.fillStyle = w.bonus ? 'rgba(255,138,208,' + (0.6 + 0.4 * pulse) + ')' : (w.night ? 'rgba(160,220,255,' + (0.5 + 0.5 * pulse) + ')' : 'rgba(255,214,90,' + (0.55 + 0.45 * pulse) + ')');
    ctx.beginPath(); ctx.arc(m(w.x), m(w.z), 2.3, 0, TAU); ctx.fill();
  });
  // 안내 목표 링
  if (Fd.guide) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(m(Fd.guide.x), m(Fd.guide.z), 4 + 2 * pulse, 0, TAU); ctx.stroke(); }
  // v9.4: 해골 캠프 · 미니보스 미니맵 붉은 점 마커
  try {
    const wv = W.wildV93;
    if (wv && wv.camps) wv.camps.forEach(c => {
      const mobs = c.mobs || []; const alive = mobs.some(q => q.active && !q.dying); if (!alive) return;
      const isBoss = mobs.some(q => q.role === 'boss' && q.active && !q.dying);
      const cx = m(c.x), cz = m(c.z);
      if (isBoss) { ctx.strokeStyle = 'rgba(255,70,60,' + (0.5 + 0.4 * pulse).toFixed(2) + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cz, 5.6 + pulse * 1.6, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = isBoss ? '#ff3b30' : 'rgba(255,86,72,' + (0.78 + 0.22 * pulse).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(cx, cz, isBoss ? 4.2 : 2.7, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(70,12,10,.9)'; ctx.lineWidth = 1; ctx.stroke();
    });
  } catch (e) {}
  // 플레이어 마커 (v171 · 44575) — 시야 부채꼴(cone) + 은은한 골드 펄스 링 + 화이트/골드 방향 화살표
  //   기존: 6px 흰 화살표 하나뿐 -> 84px 미니맵 + 어두운 베일 + 밝은 광장 위에서 2~3px 반점으로 보임
  const px = m(Fd.player.x), pz = m(Fd.player.z);
  const mk = size / 192;                 // 캔버스 192 기준 배율
  const mkPulse = 0.5 + 0.5 * Math.sin((Fd.t || 0) * 4.2);
  ctx.save();
  ctx.translate(px, pz); ctx.rotate(-Fd.player.facing + Math.PI);
  try {
    /* 시야 부채꼴 — 바라보는 방향으로 부드럽게 퍼지는 골드 빛 (반각 32°) */
    const coneR = 34 * mk, coneA = 0.56;
    const cg = ctx.createRadialGradient(0, 0, 1, 0, 0, coneR);
    cg.addColorStop(0, 'rgba(255,226,122,.50)');
    cg.addColorStop(0.55, 'rgba(255,226,122,.22)');
    cg.addColorStop(1, 'rgba(255,226,122,0)');
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, coneR, -Math.PI / 2 - coneA, -Math.PI / 2 + coneA); ctx.closePath();
    ctx.fillStyle = cg; ctx.fill();
  } catch (e) {}
  /* 은은한 골드 펄스 링 — 바깥으로 잔잔히 퍼졌다 오므라든다 */
  ctx.beginPath(); ctx.arc(0, 0, (10 + 3.2 * mkPulse) * mk, 0, TAU);
  ctx.strokeStyle = 'rgba(255,226,122,' + (0.72 - 0.30 * mkPulse).toFixed(2) + ')';
  ctx.lineWidth = 1.8 * mk; ctx.stroke();
  /* 화이트/골드 방향 화살표 — 어두운 외곽선 + 골드 림 + 골드 글로우 (6px -> 20px) */
  ctx.shadowColor = 'rgba(255,226,122,.92)'; ctx.shadowBlur = 6 * mk;
  ctx.beginPath(); ctx.moveTo(0, -11.5 * mk); ctx.lineTo(8.4 * mk, 8.6 * mk); ctx.lineTo(0, 4.2 * mk); ctx.lineTo(-8.4 * mk, 8.6 * mk); ctx.closePath();
  ctx.fillStyle = '#FFFFFF'; ctx.fill();
  ctx.shadowBlur = 0; ctx.lineJoin = 'round';
  ctx.lineWidth = 3.4 * mk; ctx.strokeStyle = 'rgba(18,26,42,.94)'; ctx.stroke();
  ctx.lineWidth = 1.7 * mk; ctx.strokeStyle = '#FFE27A'; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = 'bold 9px Jalnan, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', size / 2, 11);
};

/* ================================================================== 내 카페 (실내) */
const C = W.cafe = {
  scene: null, cam: null, fx: null, t: 0,
  pets: [], visitors: [], furnGroup: null, furnMeshes: [],
  tipTimers: {}, coins: [], fedT: 0, bounce: [],
  W: 14.6, D: 10.4
};

/* v87(?v=87): 내 카페 상호작용 · 시각 활력 — 주문 대기 배지/말풍선 · 탭 서빙 · +코인 팝 & 가벼운 팡파르 */
/* v133: 손님 주문 배지 12종도 카페 메뉴 보드와 같은 치비 PNG(?v=184) 1세트 */
const CAFE_ORDERS = [
  { ko: '라떼',      img: 'assets/icons/chibi/128/cafe_latte.png?v=184',      pay: 10 },
  { ko: '케이크',    img: 'assets/icons/chibi/128/cafe_cake.png?v=184',       pay: 12 },
  { ko: '와플',      img: 'assets/icons/chibi/128/cafe_waffle.png?v=184',     pay: 12 },
  { ko: '파르페',    img: 'assets/icons/chibi/128/cafe_parfait.png?v=184',    pay: 14 },
  { ko: '티',        img: 'assets/icons/chibi/128/cafe_tea.png?v=184',        pay: 10 },
  { ko: '크루아상',  img: 'assets/icons/chibi/128/cafe_croissant.png?v=184',  pay: 11 },
  { ko: '마키아또',  img: 'assets/icons/chibi/128/cafe_macchiato.png?v=184', pay: 13 },
  { ko: '아이스크림', img: 'assets/icons/chibi/128/icecream_cone.png?v=184', pay: 11 },
  { ko: '머핀',      img: 'assets/icons/chibi/128/cafe_muffin.png?v=184',    pay: 11 },
  { ko: '버블티',    img: 'assets/icons/chibi/128/cafe_bubbletea.png?v=184',      pay: 13 },
  { ko: '푸딩',      img: 'assets/icons/chibi/128/cafe_pudding.png?v=184',   pay: 12 },
  { ko: '샌드위치',  img: 'assets/icons/chibi/128/cafe_sandwich.png?v=184',  pay: 14 }
];
let _cafeTipSndT = 0;
const _cafeV3 = new THREE.Vector3();
function cafePickOrder(){ return CAFE_ORDERS[(Math.random() * CAFE_ORDERS.length) | 0]; }
function cafeOrderLayer(){
  let layer = document.getElementById('cafeOrderLayer');
  if (!layer) { layer = document.createElement('div'); layer.id = 'cafeOrderLayer'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer); }
  return layer;
}
function cafeResetOrderLayer(){ const layer = document.getElementById('cafeOrderLayer'); if (layer) { while (layer.firstChild) layer.removeChild(layer.firstChild); } }
function cafeHideOrderBadge(v){ if (v && v._badge) v._badge.style.display = 'none'; }
function cafeShowOrderBadge(v){
  if (!v || !v.order) return;
  const layer = cafeOrderLayer();
  if (!v._badge) {
    const el = document.createElement('div'); el.className = 'co-badge'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<img alt="" draggable="false"><b></b><em>주문!</em><i class="co-bar"><u></u></i>';
    layer.appendChild(el); v._badge = el;
  }
  const th = v._badge.querySelector('img'); if (th) { const src = v.order.img; if (th.getAttribute('src') !== src) th.setAttribute('src', src); }
  const nb = v._badge.querySelector('b'); if (nb) nb.textContent = v.order.ko;
  v._badge.style.display = '';
  try { v._badge.classList.remove('fresh'); void v._badge.offsetWidth; v._badge.classList.add('fresh'); } catch (e) {}
}
function cafePlaceOrderBadge(v, hop, cam){
  if (!v._badge || v._badge.style.display === 'none' || !v.order || !cam) return;
  const Wd = window.innerWidth, Hd = window.innerHeight;
  _cafeV3.set(v.x, 1.95 + (hop || 0), v.z).project(cam); /* v87: 말풍선 위로 배지 부양(겹침 0) */
  if (_cafeV3.z > 1 || _cafeV3.z < -1) { v._badge.style.display = 'none'; return; }
  let sx = (_cafeV3.x * 0.5 + 0.5) * Wd, sy = (-_cafeV3.y * 0.5 + 0.5) * Hd;
  const bw = v._badge.offsetWidth || 108, bh = v._badge.offsetHeight || 34;
  sx = Math.max(bw * 0.5 + 6, Math.min(Wd - bw * 0.5 - 6, sx));
  sy = Math.max(Hd * 0.34, Math.min(Hd - bh - 186, sy));
  v._badge.style.transform = 'translate(-50%,-100%) translate(' + sx.toFixed(0) + 'px,' + sy.toFixed(0) + 'px)';
  const bar = v._badge.querySelector('.co-bar u'); if (bar) bar.style.width = Math.max(0, Math.min(100, (v.order.t / (v.order.max || 1)) * 100)).toFixed(0) + '%';
}
/* 수익 수집 피드백(+코인 팝 + 가벼운 팡파르) — 팁·주문 서빙 공용 */
W.cafeTipPop = function(amt, x, z, opt){
  opt = opt || {}; const Cf = C; if (!Cf) return 0;
  const g = D.game; const n = Math.max(1, Math.round(amt || 0));
  g.coins += n; g.totalTips += n; g.tipsCollected += 1;
  try { if (D.trackDaily) D.trackDaily('coinsEarned', n); } catch (e) {}
  try { if (D.UI && D.UI.floatTextWorld && Cf.cam) D.UI.floatTextWorld('+' + n + ' 코인', x, (opt.y == null ? 1.42 : opt.y), z, '#FFD45E', Cf.cam, { dur: opt.big ? 1.25 : 1.0 }); } catch (e) {}
  const now = performance.now();
  if (now - _cafeTipSndT > 650) {
    _cafeTipSndT = now;
    try { const S = window.GameAudio || {}; if (S.capturePop) S.capturePop(); else if (S.coin) S.coin(); setTimeout(() => { try { S.coin && S.coin(); } catch (e) {} }, 110); } catch (e) {}
  }
  try { if (typeof W.onTip === 'function') W.onTip(n, x, z); } catch (e) {}
  return n;
};
/* 손님 탭 서빙: 주문 대기 중인 손님에게 음식을 내면 매력도 보너스 팁 + 팡파르 */
W.cafeServeVisitor = function(idx, opt){
  const Cf = C; const vs = Cf.visitors || []; const v = vs[idx];
  if (!v) return { ok: false, reason: 'nobody' };
  if (!v.order) { if (W.cafeBubble) W.cafeBubble(v, '아직 주문 전이에요~'); if (W.cafeEmote) W.cafeEmote(v, 'question'); return { ok: false, reason: 'noorder' }; }
  const ord = v.order; const charm = D.charm();
  const pay = ord.pay + Math.floor(charm / 20) + (Math.random() < 0.25 ? 2 : 0);
  v.order = null; v.orderT = rand(6.0, 10.0); v.wait = 2.2; v.tx = v.x; v.tz = v.z;
  v.cheerT = 0.85; v.serveT = 1.0; cafeHideOrderBadge(v);
  try { v.pet.setState('cheer', { restart: true }); } catch (e) {}
  if (W.cafeEmote) W.cafeEmote(v, 'heart');
  const lines = ['고마워요, 주인님!', '따뜻해~ 최고예요!', '이 맛이야! 또 올게요!'];
  if (W.cafeBubble) W.cafeBubble(v, lines[(Math.random() * lines.length) | 0]);
  if (Cf.fx) {
    Cf.fx.burst(v.x, 1.0, v.z, { color: 0xffd45e, count: 16, speed: 2.2, up: 2.8, size: 0.3, life: 0.7, tex: 'star_06' });
    Cf.fx.ring(v.x, v.z, { color: 0xffd45e, r0: 0.3, r1: 2.0, life: 0.55 });
  }
  W.cafeTipPop(pay, v.x, v.z, { y: 2.05, big: true }); /* v87: 말풍선/이모트 위로 +코인 팝 */
  return { ok: true, pay, ko: ord.ko };
};
/* 메뉴 보드(12종) 서빙 — 대기 주문과 맞으면 그 손님에게, 없으면 손님 테이블에 바로 서빙 */
W.cafeServeDish = function(ko){
  const Cf = C; const vs = Cf.visitors || [];
  const hit = vs.find(v => v.order && v.order.ko === ko);
  if (hit) { const r = W.cafeServeVisitor(vs.indexOf(hit)); if (r && r.ok) return r; }
  const pay = 5 + Math.floor(Math.random() * 6) + Math.floor(D.charm() / 25);
  const v0 = vs[0];
  if (v0) {
    v0.cheerT = 0.85; try { v0.pet.setState('cheer', { restart: true }); } catch (e) {}
    if (W.cafeBubble) W.cafeBubble(v0, ko + ' 맛있어요!');
    if (W.cafeEmote) W.cafeEmote(v0, 'heart');
    if (Cf.fx) Cf.fx.burst(v0.x, 1.0, v0.z, { color: 0xffd45e, count: 12, speed: 2.0, up: 2.6, size: 0.28, life: 0.6, tex: 'star_06' });
    W.cafeTipPop(pay, v0.x, v0.z, { y: 2.05, big: true });
  } else {
    W.cafeTipPop(pay, 0, -0.6, { y: 1.6 });
  }
  return { ok: true, pay, ko, generic: true };
};
W.cafeOrderState = function(){
  const Cf = C; return (Cf.visitors || []).map((v, i) => ({ i, ko: v.order ? v.order.ko : null, t: v.order ? +v.order.t.toFixed(1) : null, max: v.order ? v.order.max : null, x: +v.x.toFixed(2), z: +v.z.toFixed(2), badge: !!(v._badge && v._badge.style.display !== 'none') }));
};
W.buildCafeScene = function(){
  const Cf = C; const sc = new THREE.Scene(); Cf.scene = sc;
  sc.background = new THREE.Color(0xdec094);
  if (W.envTex) sc.environment = W.envTex;
  const cam = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 120); Cf.cam = cam;
  /* v168(#69682): "옛색감" 소탕 — 반구광+주광+포인트 3중 겹침으로 우드·아이보리가 크림색으로 뜨던 과노출을 걷어 내고,
     방향성 있는 주광 대비를 살려 목재 결·가구 색이 또렷해지게 재조정. */
  const hemi = new THREE.HemisphereLight(0xfff4e2, 0xc79a6d, 0.30); sc.add(hemi);
  const amb = new THREE.AmbientLight(0xffe9d0, 0.03); sc.add(amb);
  const sun = new THREE.DirectionalLight(0xffe7c4, 1.02); sun.position.set(2.5, 9, 7.5); sun.castShadow = true;
  sun.shadow.mapSize.set(W.shadowSize, W.shadowSize); sun.shadow.camera.left = -9; sun.shadow.camera.right = 9; sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -9; sun.shadow.camera.near = 1; sun.shadow.camera.far = 40; sun.shadow.bias = -0.0014; sun.shadow.normalBias = 0.03;
  sc.add(sun); Cf.sun = sun;
  const p1 = new THREE.PointLight(0xffc27a, 0.38, 12, 2); p1.position.set(-3.2, 2.9, 0.5); sc.add(p1);
  /* v179: 모바일은 카페 점광원 1개(p1)만 — 2개 → 1개(픽셀당 점광원 루프 반감) */
  let p2 = null;
  if (!MOBILE_DEVICE) { p2 = new THREE.PointLight(0xffd08c, 0.36, 12, 2); p2.position.set(3.2, 2.9, -1.2); sc.add(p2); }
  Cf.plights = p2 ? [p1, p2] : [p1];
  const HW = Cf.W / 2, HD = Cf.D / 2; // 7.3, 5.2
  // 바닥 (플랭크)
  const floorTex = W.tex.plank.clone(); floorTex.needsUpdate = true; floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(5, 4);
  const floorTex2 = floorTex.clone(); floorTex2.needsUpdate = true; floorTex2.wrapS = floorTex2.wrapT = THREE.RepeatWrapping; floorTex2.repeat.set(5, 8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(Cf.W, 21), new THREE.MeshStandardMaterial({ map: floorTex2, roughness: 0.78, envMapIntensity: 0.35 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 5.3; floor.receiveShadow = true; sc.add(floor);
  // 벽 (뒤 + 좌 + 우) — 따뜻한 아이보리
  const wallMat = new THREE.MeshStandardMaterial({ map: (() => { const t = W.tex.wall.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1.6); return t; })(), roughness: 0.92, envMapIntensity: 0.18 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(Cf.W, 4.2), wallMat); back.position.set(0, 2.1, -HD); back.receiveShadow = true; sc.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(21, 4.4), wallMat); left.rotation.y = Math.PI / 2; left.position.set(-HW, 2.2, 5.3); left.receiveShadow = true; sc.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(21, 4.4), wallMat); right.rotation.y = -Math.PI / 2; right.position.set(HW, 2.2, 5.3); right.receiveShadow = true; sc.add(right);
  // 천장 (세로 화면에서 위쪽 빈 크림 밴드 제거) — 가로에서는 숨김
  const ceil = new THREE.Group();
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xdfc28c, roughness: 0.95, envMapIntensity: 0.18, side: THREE.DoubleSide });
  const ceilMesh = new THREE.Mesh(new THREE.PlaneGeometry(Cf.W, 21), ceilMat); ceilMesh.rotation.x = Math.PI / 2; ceilMesh.position.set(0, 4.2, 5.3); ceil.add(ceilMesh);
  const beamMat = new THREE.MeshStandardMaterial({ color: 0xb98252, roughness: 0.8 });
  for (let i = 0; i < 5; i++) { const bm = new THREE.Mesh(new THREE.BoxGeometry(Cf.W, 0.18, 0.24), beamMat); bm.position.set(0, 4.08, -3.4 + i * 2.7); ceil.add(bm); }
  sc.add(ceil); Cf.ceiling = ceil;
  // 바닥 걸레받이
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xcf9a64, roughness: 0.7 });
  const bt = new THREE.Mesh(new THREE.BoxGeometry(Cf.W, 0.22, 0.12), trimMat); bt.position.set(0, 0.11, -HD + 0.06); sc.add(bt);
  const lt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, Cf.D), trimMat); lt.position.set(-HW + 0.06, 0.11, 0); sc.add(lt);
  const rt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, Cf.D), trimMat); rt.position.set(HW - 0.06, 0.11, 0); sc.add(rt);
  // 창문 (뒤벽) — 햇살 가득한 풍경
  const winTex = canvasTex(256, 160, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5fb4ef'); g.addColorStop(0.6, '#a9dcff'); g.addColorStop(1, '#add878');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff5c8'; x.beginPath(); x.arc(w * 0.78, h * 0.26, 18, 0, TAU); x.fill();
    x.fillStyle = '#8fcf72'; x.beginPath(); x.ellipse(w * 0.3, h + 8, 110, 44, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(w * 0.85, h + 12, 90, 38, 0, 0, TAU); x.fill();
  });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.5), new THREE.MeshBasicMaterial({ map: winTex }));
  win.position.set(0, 2.25, -HD + 0.03); sc.add(win);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xfdf6ea, roughness: 0.6 });
  [[0, 3.5, 4.9, 0.16], [0, 1.0, 4.9, 0.16], [-2.45, 2.25, 0.16, 2.6], [2.45, 2.25, 0.16, 2.6], [0, 2.25, 0.11, 2.5]].forEach(([x, y, w, h]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), frameMat); m.position.set(x, y, -HD + 0.08); sc.add(m); });
  // 커튼
  const curtMat = new THREE.MeshStandardMaterial({ color: 0xf3b7a5, roughness: 0.9 });
  [-2.9, 2.9].forEach(x => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.9, 0.12), curtMat); c.position.set(x, 2.2, -HD + 0.2); sc.add(c); });
  // 천장 줄전구
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff2c2, emissive: 0xffcf7a, emissiveIntensity: 1.2, roughness: 0.4 });
  const bulbs = [];
  for (let i = 0; i < 13; i++) { const x = -6 + i; const y = 3.55 - Math.abs(Math.sin(i * 0.7)) * 0.25; const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), bulbMat); b.position.set(x, y, -HD + 0.5); sc.add(b); bulbs.push(b); }
  Cf.bulbs = bulbs;
  // 카운터 뒤 선반
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xb98252, roughness: 0.75 });
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 0.5), boxMat); shelf.position.set(-4.6, 2.2, -HD + 0.36); shelf.castShadow = true; sc.add(shelf);
  const shelf2 = shelf.clone(); shelf2.position.y = 1.4; sc.add(shelf2);
  // 소품 항아리
  [0xd98a5a, 0x8fbf8a, 0xe6c25c, 0xc97070].forEach((col, i) => { const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.34, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })); jar.position.set(-5.9 + i * 0.85, 2.48, -HD + 0.36); jar.castShadow = true; sc.add(jar); });
  // 현관 매트 + 문 (오른쪽 벽 앞)
  const mat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.04, 1.2), new THREE.MeshStandardMaterial({ color: 0xd9725a, roughness: 0.95 })); mat.position.set(5.6, 0.02, 3.4); sc.add(mat);
  /* v78(#41782): 살아있는 카페 — 창가 햇살 빔 · 은은한 벽등 · 떠다니는 먼지 반짝이 · 벽시계 · OPEN 현판 · 창가 화분 */
  try {
    const beamTex = canvasTex(128, 256, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,236,180,0.55)'); g.addColorStop(0.55, 'rgba(255,228,160,0.22)'); g.addColorStop(1, 'rgba(255,220,150,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(w * 0.16, 0); x.lineTo(w * 0.84, 0); x.lineTo(w, h); x.lineTo(0, h); x.closePath(); x.fill();
    });
    const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    Cf.beams = [];
    [[-1.25, 0.10], [1.15, -0.10]].forEach(([bx, rz]) => {
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 6.9), beamMat);
      bm.position.set(bx, 1.62, -3.05); bm.rotation.set(-0.69, 0, rz); bm.renderOrder = 2; sc.add(bm); Cf.beams.push(bm);
    });
    const dn = 70; const dpos = new Float32Array(dn * 3); Cf.dustData = [];
    for (let i = 0; i < dn; i++) { const dx0 = rand(-5.4, 5.4), dy0 = rand(0.35, 3.3), dz0 = rand(-4.6, 1.4); dpos[i * 3] = dx0; dpos[i * 3 + 1] = dy0; dpos[i * 3 + 2] = dz0; Cf.dustData.push({ x: dx0, y: dy0, z: dz0, ph: Math.random() * 6.28 }); }
    const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ map: W.ASSETS.vfx.light_01 || null, color: 0xfff0c4, size: 0.10, transparent: true, opacity: 0.48, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    dust.frustumCulled = false; sc.add(dust); Cf.dust = dust;
    Cf.sconces = [];
    /* 천장 펜던트 조명 2개 — 화면 안에 들어오는 따뜻한 주광 */
    [[-2.25, -1.0], [2.25, -1.3]].forEach(([sx, sz]) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.15, 6), new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.8 })); cord.position.set(sx, 4.2 - 0.575, sz); sc.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xf0b95c, roughness: 0.55, side: THREE.DoubleSide, emissive: 0xffb347, emissiveIntensity: 0.35 })); shade.position.set(sx, 2.92, sz); sc.add(shade);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffcf7a, emissiveIntensity: 1.35, roughness: 0.4 })); cup.position.set(sx, 2.78, sz); sc.add(cup);
      const gl = W.fx3dGlow(sx, 2.74, sz, 0xffc878, 0.45, 0.15, { own: true, parent: sc }); Cf.sconces.push({ gl, cup });
    });
    const clockG = new THREE.Group(); clockG.position.set(-3.95, 3.32, -HD + 0.08);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0x9c6b3f, roughness: 0.5 })); rim.rotation.x = Math.PI / 2; clockG.add(rim);
    const faceTex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#fff8ea'; x.beginPath(); x.arc(64, 64, 60, 0, TAU); x.fill(); x.strokeStyle = '#c9a36b'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#6b4a2c'; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; x.beginPath(); x.arc(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48, k % 3 ? 2.2 : 3.6, 0, TAU); x.fill(); } });
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.31, 24), new THREE.MeshBasicMaterial({ map: faceTex })); face.position.z = 0.03; clockG.add(face);
    const handPivot = new THREE.Group(); const handTick = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.2, 0.012), new THREE.MeshBasicMaterial({ color: 0x7a4a22 })); handTick.position.set(0, 0.09, 0.045); handPivot.add(handTick); clockG.add(handPivot);
    const minPivot = new THREE.Group(); const handMin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.012), new THREE.MeshBasicMaterial({ color: 0x4a2c14 })); handMin.position.set(0, 0.06, 0.05); minPivot.rotation.z = -0.9; minPivot.add(handMin); clockG.add(minPivot);
    sc.add(clockG); Cf.clockHand = handPivot; Cf.clockMin = minPivot;
    const openTex = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#2f4a3e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f0cf8a'; x.lineWidth = 8; x.strokeRect(7, 7, w - 14, h - 14); x.fillStyle = '#fff1c9'; x.font = "800 58px 'Jalnan','Jua',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OPEN', w / 2, h / 2 + 3); });
    const openSign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: openTex })); openSign.position.set(4.2, 3.0, -HD + 0.06); sc.add(openSign);
    const plantF = W.ASSETS.furn && W.ASSETS.furn.plant;
    if (plantF) [[3.75, -4.55, 1.05, 0.4], [-3.85, -4.5, 0.95, 1.4]].forEach(([px, pz, ph2, ry]) => { try { const o = W.cloneGltf(plantF, { h: ph2, ry, center: true }); o.model.position.set(px, 0, pz); sc.add(o.model); } catch (e) {} });
  } catch (e) {}
  Cf.fx = W.makeFx3D(sc, W.createFX(sc));   /* v165: 카페도 Sprite 0 — 3D 파편 퍼사드 */
  Cf.furnGroup = new THREE.Group(); sc.add(Cf.furnGroup);
  Cf.petsGroup = new THREE.Group(); sc.add(Cf.petsGroup);
  return sc;
};

/* 카페 가구 다시 놓기 */
W.rebuildCafeFurniture = function(newId){
  const Cf = C; if (!Cf.furnGroup) return;
  while (Cf.furnGroup.children.length) { const ch = Cf.furnGroup.children.pop(); Cf.furnGroup.remove(ch); }
  Cf.furnMeshes = [];
  const g = D.game;
  const entries = Object.entries(g.furnSlots || {});
  entries.forEach(([slot, id]) => {
    const def = D.FURN_BY_ID[id]; const gltf = W.ASSETS.furn[id];
    if (!def || !gltf) return;
    const kind = def.kind; const idx = parseInt(slot.slice(1), 10);
    const pos = (kind === 'floor' ? D.FLOOR_SLOTS : D.CORNER_SLOTS)[idx]; if (!pos) return;
    const opt = { center: true };
    /* v78(#41782): 넓고 납작한 모델(책장·디저트 진열대·쿠션)은 높이 기준 스케일이면 5~8m 거대 판때기가 되던 문제 → 폭 기준으로 정확히 정규화 */
    if (id === 'books' || id === 'treatstand') opt.w = 1.65;
    else if (id === 'cushion' || id === 'molehill') opt.w = 0.72;
    else if (def.size && def.size.h) opt.h = def.size.h; else if (def.size && def.size.w) opt.w = def.size.w; else opt.h = 1;
    if (id === 'rug') opt.w = 2.6;
    const o = W.cloneGltf(gltf, opt);
    const lv = (g.furniture[id] && g.furniture[id].lv) || 1;
    const wrap = new THREE.Group();
    o.model.position.x = 0; o.model.position.z = 0;
    if (id === 'rug') { o.model.rotation.x = 0; o.model.position.y = Math.max(0.03, o.model.position.y + 0.02); }
    wrap.add(o.model);
    if (def.golden) { o.model.traverse(m => { if (m.isMesh && m.material && m.material.color) { m.material.color.lerp(new THREE.Color(0xffd45e), 0.35); if (m.material.emissive) { m.material.emissive = new THREE.Color(0x7a5200); m.material.emissiveIntensity = 0.25; } } }); }
    if (lv > 1) { wrap.scale.setScalar(1 + (lv - 1) * 0.07); }
    const px2 = g.furniturePos && g.furniturePos[slot] ? g.furniturePos[slot].x : pos.x, pz2 = g.furniturePos && g.furniturePos[slot] ? g.furniturePos[slot].z : pos.z;
    wrap.position.set(px2, 0, pz2);
    const baseRot = kind === 'corner' ? (pos.x < 0 ? 0.5 : -0.5) : (id === 'chair' ? (idx % 2 ? 0.4 : -0.4) : 0);
    wrap.rotation.y = baseRot + (((g.furnitureRot || {})[slot] || 0) * Math.PI / 2);
    Cf.furnGroup.add(wrap);
    Cf.furnMeshes.push({ id, slot, wrap, pos, lv, ko: def.ko, bounce: id === newId ? 1 : 0 });
  });
  /* v78(#41782): 배치된 가구별 펫 회피 반경 — 펫이 가구·소파·침대를 뚫고 지나가지 않게 (러그·쿠션은 낮아서 통과) */
  const BLK_R = { rug: 0, cushion: 0.26, molehill: 0.26, chair: 0.42, ptable: 0.48, table: 0.6, gtable: 0.62, burger: 0.42, sweet: 0.42, armchair: 0.72, sofa: 0.78, bed: 0.95, plant: 0.46, lamp: 0.42, shelf: 0.58, counter: 0.7, books: 0.6, stove: 0.62 };
  Cf.furnBlocks = Cf.furnMeshes.filter(fm => BLK_R[fm.id]).map(fm => ({ x: fm.wrap.position.x, z: fm.wrap.position.z, r: BLK_R[fm.id], id: fm.id, ko: fm.ko }));
};
/* v78: 카페 내부 펫·손님 가구 회피 — 가구 원형 블로커 밖으로 부드럽게 밀어내기 */
W.cafePushOut = function(x, z, rad){
  const Cf = C; const blocks = Cf.furnBlocks || []; const rr = rad == null ? 0.3 : rad;
  let px = x, pz = z;
  for (let i = 0; i < blocks.length; i++) { const b = blocks[i]; const dx = px - b.x, dz = pz - b.z; const d = Math.hypot(dx, dz), min = b.r + rr; if (d < min) { if (d < 0.001) { px = b.x + min; } else { px = b.x + dx / d * min; pz = b.z + dz / d * min; } } }
  px = Math.max(-5.2, Math.min(5.2, px)); pz = Math.max(-3.2, Math.min(3.5, pz));
  return [px, pz];
};

/* 카페 입장: 수집한 펫들이 돌아다니고, 손님 펫이 놀러 옴 */
W.spawnCafePets = function(){
  const Cf = C; if (!Cf.petsGroup) return;
  while (Cf.petsGroup.children.length) { const ch = Cf.petsGroup.children.pop(); Cf.petsGroup.remove(ch); }
  Cf.pets.forEach(p => { try { p.pet.dispose(); } catch (e) {} });
  Cf.pets = []; Cf.visitors = [];
  try { cafeResetOrderLayer(); } catch (e) {}
  const g = D.game;
  const list = (g.party || []).map(D.petByUid).filter(Boolean);
  g.captured.forEach(c => { if (list.length < 6 && !list.includes(c)) list.push(c); });
  list.slice(0, 6).forEach((ent, i) => {
    const pet = W.makePet(ent.key, { height: 0.78 }); if (!pet) return;
    W.addPetDecor(pet, D.PETS[ent.key].rarity, ent.aura);
    const px = rand(-4.6, 4.6), pz = rand(-2.6, 3.0);
    pet.group.position.set(px, 0, pz);
    Cf.petsGroup.add(pet.group);
    Cf.pets.push({ uid: ent.uid, ent, pet, x: px, z: pz, tx: px, tz: pz, wait: rand(0.5, 2), ph: i * 1.3, flipT: 0, flipY: 0, auraPulse: 0, happy: 0 });
    Cf.tipTimers[ent.uid] = rand(1.5, 4.0);
  });
  // 손님 펫 (매력도에 비례)
  const charm = D.charm();
  const nVis = Math.min(5, Math.floor(charm / 15));
  const pool = D.PET_KEYS.filter(k => !D.hasPet(k));
  for (let i = 0; i < nVis && pool.length; i++) {
    const key = pool[(i * 7 + 3) % pool.length];
    const pet = W.makePet(key, { height: 0.72 }); if (!pet) continue;
    W.addPetDecor(pet, D.PETS[key].rarity, 'none');
    const px = rand(-5.2, 5.2), pz = rand(-3.0, 3.4);
    pet.group.position.set(px, 0, pz);
    Cf.petsGroup.add(pet.group);
    Cf.visitors.push({ uid: 'vis' + i, key, pet, x: px, z: pz, tx: px, tz: pz, wait: rand(0.5, 2), ph: i * 2.1, order: null, orderT: rand(3.6, 5.6) + i * 2.2, cheerT: 0, serveT: 0, _badge: null });
  }
};

/* 요리 먹이기 연출 */
W.cafeFeed = function(uid, dishId){
  const r = D.feedDish(uid, dishId);
  if (!r.ok) return r;
  const Cf = C; const dish = D.DISHES[dishId];
  const cp = Cf.pets.find(p => p.uid === uid);
  if (cp) {
    cp.pet.play('eat', { once: true, restart: true });
    cp.flipT = 0.95; cp.flipY = 0; cp.auraPulse = 1.4;
    if (r.evolved) cp.evoT = 1.6;
    // 외형 오라 즉시 갱신
    const old = cp.pet.decor; if (old) { ['ring','glow','crown','auraRing','auraGlow'].forEach(k => { if (old[k]) cp.pet.group.remove(old[k]); }); old.sparks.forEach(s => cp.pet.group.remove(s)); }
    W.addPetDecor(cp.pet, D.PETS[cp.ent.key].rarity, r.aura);
    if (Cf.fx) {
      Cf.fx.burst(cp.x, 0.9, cp.z, { color: dish.color, count: r.evolved ? 26 : 14, speed: 2.4, up: 2.6, size: 0.3, life: 0.8 });
      Cf.fx.ring(cp.x, cp.z, { color: dish.color, r0: 0.3, r1: r.evolved ? 2.6 : 1.8, life: 0.6 });
    }
  }
  return r;
};

/* VIP 손님 등장/제거 (카페 실내) */
W.cafeVipSpawn = function(){
  const Cf = C; if (!Cf.scene) return null;
  W.cafeVipClear();
  const v = D.game.vip.active; if (!v) return null;
  const pet = W.makePet(v.guest, { height: 0.95 });
  if (!pet) return null;
  pet.group.position.set(-3.9, 0, -2.9);
  W.addPetDecor(pet, 'legendary', 'gold');
  W.addContactShadow(pet, 0.5, 0.7);
  pet.group.rotation.y = 0.6;
  Cf.scene.add(pet.group);
  Cf.vipPet = pet;
  return pet;
};
W.cafeVipClear = function(){ const Cf = C; if (Cf.vipPet) { try { Cf.scene.remove(Cf.vipPet.group); Cf.vipPet.dispose(); } catch (e) {} Cf.vipPet = null; } };
W.cafeVipPos = function(){ const Cf = C; return Cf.vipPet ? { x: Cf.vipPet.group.position.x, z: Cf.vipPet.group.position.z } : null; };

W.updateCafe = function(dt){
  const Cf = C; Cf.t += dt; const t = Cf.t;
  const g = D.game;
  // 가구 등장 바운스
  for (let i = 0; i < Cf.furnMeshes.length; i++) {
    const fm = Cf.furnMeshes[i];
    if (fm.bounce > 0) { fm.bounce = Math.max(0, fm.bounce - dt * 2.4); const u = 1 - fm.bounce; const s = 1 + Math.sin(u * Math.PI) * 0.18; fm.wrap.scale.setScalar((fm.lv > 1 ? 1 + (fm.lv - 1) * 0.07 : 1) * (0.4 + 0.6 * u) * s); }
  }
  // 줄전구 반짝
  if (Cf.bulbs) for (let i = 0; i < Cf.bulbs.length; i++) Cf.bulbs[i].material.emissiveIntensity = 1.0 + 0.35 * Math.sin(t * 3 + i * 0.9);
  if (Cf.plights) { Cf.plights[0].intensity = 0.68 + 0.08 * Math.sin(t * 5.2); if (Cf.plights[1]) Cf.plights[1].intensity = 0.64 + 0.08 * Math.sin(t * 4.3 + 1); }
  const charm = D.charm();
  const tipBase = 5.4 / (1 + charm / 50); // 매력도 ↑ → 팁 주기 ↓(더 자주)
  const tipVal = 2 + Math.floor(charm / 20);
  // 돌아다니는 펫
  for (let i = 0; i < Cf.pets.length; i++) {
    const p = Cf.pets[i];
    // 제트 플립 (요리 먹기)
    if (p.flipT > 0) {
      p.flipT -= dt; const u = clamp(1 - p.flipT / 0.95, 0, 1);
      p.flipY = Math.sin(u * Math.PI) * 1.05;
      p.pet.group.rotation.x = u * TAU;
      if (p.flipT <= 0) { p.flipT = 0; p.flipY = 0; p.pet.group.rotation.x = 0; p.pet.play('idle'); }
      p.pet.group.position.set(p.x, p.flipY, p.z);
      p.pet.update(dt); W.spinPetDecor(p.pet, t + i);
      if (Cf.fx && Math.random() < dt * 30) Cf.fx.burst(p.x + rand(-0.2, 0.2), 0.8 + p.flipY, p.z + rand(-0.2, 0.2), { color: D.AURA[p.ent.aura || 'none'].color, count: 1, speed: 0.8, up: 1.4, size: 0.22, life: 0.5 });
      continue;
    }
    p.wait -= dt;
    if (p.wait <= 0) {
      // 새 목표 (가구 블로커 밖으로 밀어낸 자리)
      p.tx = rand(-4.8, 4.8); p.tz = rand(-2.8, 3.0); { const po0 = W.cafePushOut(p.tx, p.tz, 0.32); p.tx = po0[0]; p.tz = po0[1]; } p.wait = rand(1.6, 4.2);
      if (Math.hypot(p.tx - p.x, p.tz - p.z) < 0.8) p.wait = 0.4;
    }
    const dx = p.tx - p.x, dz = p.tz - p.z, dist = Math.hypot(dx, dz);
    let moving = false;
    if (dist > 0.15) { const sp = 1.5; const k = Math.min(dist, sp * dt); p.x += dx / dist * k; p.z += dz / dist * k; { const po1 = W.cafePushOut(p.x, p.z, 0.26); p.x = po1[0]; p.z = po1[1]; } moving = true;
      let dd = Math.atan2(dx, dz) - p.pet.group.rotation.y; while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU; p.pet.group.rotation.y += dd * Math.min(1, dt * 8);
    }
    const hop = Math.abs(Math.sin(t * 5.4 + p.ph)) * (moving ? 0.16 : 0.05);
    p.pet.group.position.set(p.x, hop, p.z);
    p.pet.play(moving ? 'walk' : 'idle'); p.pet.update(dt); W.spinPetDecor(p.pet, t + i);
    // 팁 코인
    Cf.tipTimers[p.uid] = (Cf.tipTimers[p.uid] == null ? 2 : Cf.tipTimers[p.uid]) - dt;
    if (Cf.tipTimers[p.uid] <= 0) {
      Cf.tipTimers[p.uid] = tipBase * rand(0.8, 1.25);
      const amt = tipVal + Math.floor(Math.random() * 2);
      if (Cf.fx) { Cf.fx.burst(p.x, 0.9 + hop, p.z, { color: 0xffd45e, count: 8, speed: 1.4, up: 2.2, size: 0.24, life: 0.55, tex: 'circle_03' }); Cf.fx.ring(p.x, p.z, { color: 0xffd45e, r0: 0.2, r1: 1.2, life: 0.4 }); }
      W.cafeTipPop(amt, p.x, p.z, { y: 1.25 + hop });
    }
  }
  // 손님 펫 — v87: 주문 대기 배지·말풍선 · 탭 서빙 · +코인 팝 피드백
  for (let i = 0; i < Cf.visitors.length; i++) {
    const v = Cf.visitors[i]; v.wait -= dt;
    if (v.cheerT > 0) v.cheerT = Math.max(0, v.cheerT - dt);
    if (v.serveT > 0) v.serveT = Math.max(0, v.serveT - dt);
    if (v.order) {
      v.order.t -= dt;
      if (v.order.t <= 0) { v.order = null; v.orderT = rand(3.2, 6.0); cafeHideOrderBadge(v); }
    } else {
      v.orderT = (v.orderT == null ? rand(2.0, 4.0) : v.orderT) - dt;
      if (v.orderT <= 0) {
        const pending = Cf.visitors.reduce((n, q) => n + (q.order ? 1 : 0), 0);
        if (pending >= 2) { v.orderT = 1.4; }
        else {
        const ord = cafePickOrder();
        v.order = { ko: ord.ko, img: ord.img, pay: ord.pay, t: 16 + Math.random() * 6 }; v.order.max = v.order.t;
        cafeShowOrderBadge(v);
        if (W.cafeBubble) W.cafeBubble(v, ord.ko + ' 한 잔 주세요!');
        if (W.cafeEmote) W.cafeEmote(v, 'exclamation');
        v.wait = Math.max(v.wait, 3.4); v.tx = v.x; v.tz = v.z;
        }
      }
    }
    if (v.wait <= 0) { v.tx = rand(-5.2, 5.0); v.tz = rand(-3.0, 3.4); { const po2 = W.cafePushOut(v.tx, v.tz, 0.3); v.tx = po2[0]; v.tz = po2[1]; } v.wait = rand(2, 4.5); }
    const dx = v.tx - v.x, dz = v.tz - v.z, dist = Math.hypot(dx, dz); let moving = false;
    if (v.cheerT <= 0 && dist > 0.15) { const k = Math.min(dist, 1.2 * dt); v.x += dx / dist * k; v.z += dz / dist * k; { const po3 = W.cafePushOut(v.x, v.z, 0.24); v.x = po3[0]; v.z = po3[1]; } moving = true; let dd = Math.atan2(dx, dz) - v.pet.group.rotation.y; while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU; v.pet.group.rotation.y += dd * Math.min(1, dt * 7); }
    const vhop = Math.abs(Math.sin(t * 4.6 + v.ph)) * (moving ? 0.13 : 0.04) + (v.cheerT > 0 ? Math.abs(Math.sin(v.cheerT * Math.PI / 0.85)) * 0.18 : 0);
    v.pet.group.position.set(v.x, vhop, v.z);
    if (v.cheerT > 0) v.pet.update(dt); else { v.pet.play(moving ? 'walk' : 'idle'); v.pet.update(dt); } W.spinPetDecor(v.pet, t + i * 2);
    cafePlaceOrderBadge(v, vhop, Cf.cam);
  }
  /* v78(#41782): 살아있는 공간 연출 — 떠다니는 먼지·벽등 호흡·벽시계 초침·행복 반짝이 */
  if (Cf.dust && Cf.dustData) { const pa = Cf.dust.geometry.attributes.position; for (let i = 0; i < Cf.dustData.length; i++) { const d = Cf.dustData[i]; pa.array[i * 3] = d.x + Math.sin(t * 0.32 + d.ph) * 0.45; pa.array[i * 3 + 1] = d.y + Math.sin(t * 0.5 + d.ph * 1.7) * 0.22; pa.array[i * 3 + 2] = d.z + Math.cos(t * 0.27 + d.ph) * 0.3; } pa.needsUpdate = true; Cf.dust.material.opacity = 0.38 + 0.10 * Math.sin(t * 0.9); }
  if (Cf.sconces) for (let i = 0; i < Cf.sconces.length; i++) { const sc2 = Cf.sconces[i]; sc2.gl.material.opacity = 0.36 + 0.08 * Math.sin(t * 2.6 + i * 1.3); sc2.cup.material.emissiveIntensity = 1.15 + 0.2 * Math.sin(t * 2.6 + i * 1.3); }
  if (Cf.clockHand) Cf.clockHand.rotation.z = -t * 0.6; if (Cf.clockMin) Cf.clockMin.rotation.z = -0.9 - t * 0.02;
  Cf._happyT = (Cf._happyT || 0) - dt;
  if (Cf._happyT <= 0) { Cf._happyT = 1.5; if (Cf.pets.length && Cf.fx) { const hp = Cf.pets[(Math.random() * Cf.pets.length) | 0]; Cf.fx.burst(hp.x, 1.0, hp.z, { color: 0xffd45e, count: 2, speed: 0.8, up: 1.3, size: 0.2, life: 0.7, tex: 'star_06' }); } }
  // 자유 카메라 (오빗 · 핀치 줌 2.6~16 · 팬) — 기본값: 세로는 방 안 가득, 가로는 넓게
  const asp = window.innerWidth / window.innerHeight; const portrait = asp < 0.85;
  const CA = (W.cafeAI && W.cafeAI.cam) ? W.cafeAI.cam : null;
  const cyaw = CA ? CA.yaw : 0, cpitch = CA ? CA.pitch : (portrait ? 0.19 : 0.52), cdist = CA ? CA.dist : (portrait ? 11.6 : 10.6), ctx = CA ? CA.tx : 0, ctz = CA ? CA.tz : -0.6;
  Cf.cam.fov = portrait ? 68 : 46; Cf.cam.aspect = asp; Cf.cam.updateProjectionMatrix();
  const ty = 1.15;
  Cf.cam.position.set(ctx + Math.sin(cyaw) * Math.cos(cpitch) * cdist, ty + Math.sin(cpitch) * cdist, ctz + Math.cos(cyaw) * Math.cos(cpitch) * cdist);
  Cf.cam.lookAt(ctx, ty, ctz);
  if (Cf.ceiling) Cf.ceiling.visible = Cf.cam.position.y < 4.3 && (portrait || cpitch > 0.7 || cdist > 8);
  renderer.toneMappingExposure = 0.94;   /* v168(#69682): 0.88 → 0.94 — 조명을 낮춘 만큼 노출을 올려 우드 톤이 살고 바래지 않게 */
  if (W.updateCafeAI) { try { W.updateCafeAI(dt); } catch (e) {} }
  // VIP 손님 타이머 · 연출
  if (Cf.vipPet) { Cf.vipPet.group.position.y = Math.abs(Math.sin(t * 3.2)) * 0.12; Cf.vipPet.update(dt); W.spinPetDecor(Cf.vipPet, t); }
  if (D.game.vip && D.game.vip.active) { const vr = D.vipTick(dt); if (vr && vr.expired) { W.cafeVipClear(); if (D.UI && D.UI.toast) D.UI.toast('VIP 손님이 아쉽게 돌아갔어요… 다음에 더 빠르게 대접해요!', 'warn'); if (D.UI && D.UI.updateCafeHud) D.UI.updateCafeHud(); } }
  if (Cf.fx) Cf.fx.update(dt);
};

/* ================================================================== 결투장 v9.1 — 활기찬 콜로세움 · 직접 조종 · 회피 대시 · 황금 간식 · 완벽 카운터 */
const A = W.arena = {
  scene: null, cam: null, fx: null, t: 0,
  state: 'idle', cup: null, mode: 1, vsT: 0, vsDur: 2.6,
  fighters: [], team: [], bench: [], round: 1, result: null,
  hitstop: 0, kick: 0, kickDir: 1, camZoom: 0, camShake: 0, slowmo: 0,
  rushCd: 0, swapCd: 0, dashCd: 0, heals: 2, maxHeals: 2,
  sparkleDust: [], winT: 0, loseT: 0, log: [],
  playerFighter: null, input: { x: 0, z: 0 }, dashT: 0, dashVX: 0, dashVZ: 0, invuln: 0, playerBump: null,
  crowdJump: 0, crowd: null, crowdData: [], banners: [], braziers: [],
  gimmickT: 4.2, gimmickIdx: 0, snack: null, pad: null, shock: null,
  floats: [], perfectCount: 0, dashCount: 0, combo: 0, comboT: 0, maxCombo: 0,
  flashI: 0, introDone: false, shakeSeed: 0,
  /* v9.2: 수동 공격 · 기술 게이지 · 자유 카메라 · 기권 */
  skillGauge: 0, atkAnimT: 0, castT: 0, castType: null, hitCombo: 0, lastSkillName: null, skillCount: 0,
  arenaCam: { yaw: 0, pitch: 0.56, dist: 0, touched: 0 },
  /* v163(#44259): 승리 연출(1.4초 카메라 줌·승리 펫 점프/빙글·3D 폭죽·팡파르) 상태 */
  winSeq: null, winLift: 0, resultShown: false
};

W.buildArenaScene = function(){
  const Ar = A; const sc = new THREE.Scene(); Ar.scene = sc;
  /* v117(#58888): 본게임 필드와 같은 맑고 선명한 색감 — 파스텔 스카이블루 하늘 · 옅은 푸른 원경 안개 · 대비 있는 햇빛 */
  /* v168(#69682): "옛색감" 소탕 — 뿌연 베이지/과노출 안개 제거. 본게임 광장(v162 밝은 낮 톤)과 같은 선명한 채도·또렷한 그림자.
     안개를 44/134 → 78/250 로 밀어 원경까지 색이 살아 있고, 주광·하늘광 합을 낮춰 하이라이트가 크림색으로 뜨지 않게 한다. */
  sc.fog = new THREE.Fog(0xc2e4ff, 78, 250);
  if (W.envTex) sc.environment = W.envTex;
  sc.add(makeSky([0x2f8fe6, 0x8fd3ff, 0xe8f5ff]));
  Ar.farClouds = addCloudLayer(sc, 8, 22, 44, 46, 3.4);
  const hemi = new THREE.HemisphereLight(0xdcefff, 0x6f9d52, 0.26); sc.add(hemi); Ar.hemi = hemi;
  const sun = new THREE.DirectionalLight(0xfff0c8, 1.12); sun.position.set(-8, 14, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(W.shadowSize, W.shadowSize); sun.shadow.camera.left = -12; sun.shadow.camera.right = 12; sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12; sun.shadow.camera.near = 1; sun.shadow.camera.far = 44; sun.shadow.bias = -0.0014; sun.shadow.normalBias = 0.03;
  try { sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; } catch (e) {}
  sc.add(sun); Ar.sun = sun;
  const cam = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 420); Ar.cam = cam;
  /* v179: 모바일 near 0.1→0.5 — near/far 비율 4200→840 (원경 Z-fighting 0) */
  if (MOBILE_DEVICE) { cam.near = 0.5; try { cam.updateProjectionMatrix(); } catch (e) {} }

  /* v117(#58888): 결투장 바깥을 본게임 같은 생기 있는 잔디 들판으로 — 뿌연 베이지 허공 제거 */
  const gTex = W.tex.grass.clone(); gTex.needsUpdate = true; gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping; gTex.repeat.set(26, 26);
  const grass = new THREE.Mesh(new THREE.CircleGeometry(86, 48), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.96, envMapIntensity: 0.35 }));
  grass.rotation.x = -Math.PI / 2; grass.position.y = -0.03; grass.receiveShadow = true; sc.add(grass);
  /* 모래 바닥 + 스톤 링 + 중앙 전투 링 엠블럼 */
  const sandTex = W.tex.sand.clone(); sandTex.needsUpdate = true; sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping; sandTex.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(10.4, 48), new THREE.MeshStandardMaterial({ map: sandTex, color: 0xe3b673, roughness: 0.88, envMapIntensity: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
  const floorRing = new THREE.Mesh(new THREE.RingGeometry(8.57, 10.4, 64), new THREE.MeshStandardMaterial({ color: 0xd8ab6a, roughness: 0.86, envMapIntensity: 0.25 })); floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = 0.018; floorRing.receiveShadow = true; sc.add(floorRing);
  const emblemTex = canvasTex(512, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h); const c = w / 2;
    x.strokeStyle = 'rgba(224,74,60,0.95)'; x.lineWidth = 22; x.beginPath(); x.arc(c, c, 218, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(255,196,62,1)'; x.lineWidth = 12; x.beginPath(); x.arc(c, c, 190, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(255,246,226,0.95)'; x.lineWidth = 6; x.beginPath(); x.arc(c, c, 150, 0, TAU); x.stroke();
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; x.strokeStyle = 'rgba(255,246,226,0.62)'; x.lineWidth = 4; x.beginPath(); x.moveTo(c + Math.cos(a) * 194, c + Math.sin(a) * 194); x.lineTo(c + Math.cos(a) * 216, c + Math.sin(a) * 216); x.stroke(); }
    // 발도장
    x.fillStyle = 'rgba(255,246,228,0.96)'; x.strokeStyle = 'rgba(28,36,54,0.85)'; x.lineWidth = 8;
    const paw = (cx, cy, s2, rot) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s2, s2); x.beginPath(); x.ellipse(0, 34, 46, 36, 0, 0, TAU); x.fill(); x.stroke(); [[-44, -16, 16, 22], [-16, -44, 16, 22], [16, -44, 16, 22], [44, -16, 16, 22]].forEach(q => { x.beginPath(); x.ellipse(q[0], q[1], q[2], q[3], 0, 0, TAU); x.fill(); x.stroke(); }); x.restore(); };
    paw(c, c - 6, 1.25, -0.12);
    x.fillStyle = 'rgba(224,74,60,0.95)'; x.beginPath(); x.arc(c, c - 10, 16, 0, TAU); x.fill();
  });
  const emblem = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4), new THREE.MeshBasicMaterial({ map: emblemTex, transparent: true, opacity: 0.95, depthWrite: false }));
  emblem.rotation.x = -Math.PI / 2; emblem.position.y = 0.025; sc.add(emblem); Ar.emblem = emblem;
  // 전투 링 경계 라인
  const ringLine = new THREE.Mesh(new THREE.RingGeometry(8.35, 8.55, 64), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.86, side: THREE.DoubleSide })); ringLine.rotation.x = -Math.PI / 2; ringLine.position.y = 0.03; sc.add(ringLine);

  /* 계단식 석조 관중석 (InstancedMesh 3단 × 30칸) */
  const tierMat = new THREE.MeshStandardMaterial({ color: 0xdcae6e, roughness: 0.8, envMapIntensity: 0.3 });
  const tierMat2 = new THREE.MeshStandardMaterial({ color: 0xbe8c4e, roughness: 0.84, envMapIntensity: 0.3 });
  const blockGeo = new THREE.BoxGeometry(2.35, 1.05, 1.5);
  const tiers = 3, perTier = 30; const seatsA = new THREE.InstancedMesh(blockGeo, tierMat, tiers * perTier); const seatsB = new THREE.InstancedMesh(blockGeo, tierMat2, tiers * perTier);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), e4 = new THREE.Euler();
  let si = 0, sb = 0;
  for (let t2 = 0; t2 < tiers; t2++) {
    const rr = 11.1 + t2 * 1.95; const yy = 0.55 + t2 * 1.02;
    for (let k = 0; k < perTier; k++) {
      const a = k / perTier * TAU + t2 * 0.05; p4.set(Math.cos(a) * rr, yy, Math.sin(a) * rr); e4.set(0, -a + Math.PI / 2, 0); q4.setFromEuler(e4); m4.compose(p4, q4, s4);
      if ((k + t2) % 2) seatsB.setMatrixAt(sb++, m4); else seatsA.setMatrixAt(si++, m4);
    }
  }
  seatsA.count = si; seatsB.count = sb; seatsA.castShadow = seatsB.castShadow = true; seatsA.receiveShadow = seatsB.receiveShadow = true; seatsA.instanceMatrix.needsUpdate = true; seatsB.instanceMatrix.needsUpdate = true; sc.add(seatsA); sc.add(seatsB); Ar.seats = seatsA;
  // 관중석 뒤 벽 (따뜻한 돌담 + 아치 행)
  const backWall = new THREE.Mesh(new THREE.CylinderGeometry(18.4, 18.4, 5.8, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xc59a62, roughness: 0.88, side: THREE.BackSide, envMapIntensity: 0.28 }));
  backWall.position.y = 2.9; sc.add(backWall);
  // 아치 입구 4곳 (석조 문 + 황금 배너)
  const archMat = new THREE.MeshStandardMaterial({ color: 0xeed7a8, roughness: 0.76, envMapIntensity: 0.3 });
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * TAU + Math.PI / 4; const g = new THREE.Group();
    const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.6, 0.9), archMat); l2.position.set(-1.5, 1.8, 0); g.add(l2);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.6, 0.9), archMat); r2.position.set(1.5, 1.8, 0); g.add(r2);
    const top2 = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.8, 1.1), archMat); top2.position.set(0, 3.9, 0); g.add(top2);
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.0, 0.12), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xe25a4e : 0xffd45e, roughness: 0.7 })); band.position.set(0, 3.6, 0.56); g.add(band);
    g.position.set(Math.cos(a) * 13.3, 0, Math.sin(a) * 13.3); g.lookAt(0, 0, 0); sc.add(g);
  }
  // 화단/관목 (관중석 둘레 장식)
  const potMat = new THREE.MeshStandardMaterial({ color: 0xd26a3e, roughness: 0.8 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x49bd58, roughness: 0.88 });
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * TAU + 0.32; const rr = 9.6;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.46, 8), potMat); pot.position.set(Math.cos(a) * rr, 0.23, Math.sin(a) * rr); pot.castShadow = true; sc.add(pot);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), bushMat); bush.position.set(Math.cos(a) * rr, 0.72, Math.sin(a) * rr); bush.scale.y = 0.8; sc.add(bush);
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: [0xff8ad0, 0xffe033, 0xff5e4d, 0x8fd3ff][k % 4], roughness: 0.5 })); flower.position.set(Math.cos(a) * rr + 0.12, 0.98, Math.sin(a) * rr + 0.08); sc.add(flower);
  }
  // 기둥 16개 (관중석 사이) + 상단 깃발 아치
  const colMat = new THREE.MeshStandardMaterial({ color: 0xf3e3c2, roughness: 0.78, envMapIntensity: 0.3 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.2; const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 6.4, 10), colMat); col.position.set(Math.cos(a) * 17.6, 3.2, Math.sin(a) * 17.6); col.castShadow = true; sc.add(col); }
  // 나팔 깃발 (InstancedMesh 페넌트) + 펄럭임
  const bGeo = new THREE.PlaneGeometry(1.15, 1.5); const bMatR = new THREE.MeshStandardMaterial({ color: 0xe25a4e, roughness: 0.8, side: THREE.DoubleSide });
  const bMatG = new THREE.MeshStandardMaterial({ color: 0xffd45e, roughness: 0.8, side: THREE.DoubleSide });
  Ar.banners = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + 0.42; const b = new THREE.Mesh(bGeo, i % 2 ? bMatR : bMatG); const rr = 16.6;
    b.position.set(Math.cos(a) * rr, 5.4, Math.sin(a) * rr); b.lookAt(0, 5.4, 0);
    sc.add(b); Ar.banners.push({ m: b, ph: i * 0.7, baseY: 5.4 });
  }
  // 둘레 깃발 줄 (작은 삼각 페넌트 24개)
  const penGeo = new THREE.ConeGeometry(0.24, 0.62, 3);
  const pens = new THREE.InstancedMesh(penGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), 28);
  const penCols = [0xe25a4e, 0xffd45e, 0x63c7f5, 0xff8ad0];
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; p4.set(Math.cos(a) * 10.0, 4.55, Math.sin(a) * 10.0); e4.set(Math.PI, a, 0); q4.setFromEuler(e4); m4.compose(p4, q4, s4); pens.setMatrixAt(i, m4); pens.setColorAt(i, new THREE.Color(penCols[i % 4])); }
  pens.instanceMatrix.needsUpdate = true; if (pens.instanceColor) pens.instanceColor.needsUpdate = true; sc.add(pens); Ar.pens = pens;

  /* 관중 팡팡 펫 (InstancedMesh 몸통 + 귀) */
  const crowdN = 84; const crowdData = []; const crng = D._rng(777);
  const crowdCols = [0xff8a3c, 0xffd43a, 0x3fb8ff, 0xff5fa8, 0x5fe06a, 0xa070ff, 0xff4a4a, 0xfff2c8, 0x2fe0c8, 0xffa25c];
  const cBodyGeo = new THREE.BoxGeometry(0.68, 0.64, 0.62);
  const cEarGeo = new THREE.BoxGeometry(0.18, 0.24, 0.16);
  const crowd = new THREE.InstancedMesh(cBodyGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, envMapIntensity: 0.33 }), crowdN);
  const crowdEars = new THREE.InstancedMesh(cEarGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, envMapIntensity: 0.33 }), crowdN * 2);
  for (let i = 0; i < crowdN; i++) {
    const tier = i % 3; const rr = 11.2 + tier * 1.95; const slots = 28; const a = (Math.floor(i / 3) / slots) * TAU + tier * 0.12 + (crng() - 0.5) * 0.05;
    const yy = 1.2 + tier * 1.02; const col = new THREE.Color(crowdCols[i % crowdCols.length]);
    crowdData.push({ x: Math.cos(a) * rr, y: yy, z: Math.sin(a) * rr, ry: -a + Math.PI / 2, ph: crng() * 6, tier });
    crowd.setColorAt(i, col); crowdEars.setColorAt(i * 2, col); crowdEars.setColorAt(i * 2 + 1, col);
  }
  crowd.castShadow = false; crowdEars.castShadow = false; sc.add(crowd); sc.add(crowdEars); Ar.crowd = crowd; Ar.crowdEars = crowdEars; Ar.crowdData = crowdData;
  W.updateArenaCrowd(0);

  /* 화톳불 4개 + 원경 성·나무 실루엣 */
  Ar.braziers = [];
  [[-6.9, -6.1], [6.9, -6.1], [-6.9, 6.1], [6.9, 6.1], [0, -7.6], [0, 7.9]].forEach(([x, z]) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.52, 0.55, 8), new THREE.MeshStandardMaterial({ color: 0x5c4a3a, roughness: 0.9 })); base.position.set(x, 0.27, z); base.castShadow = true; sc.add(base);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.34, 0.28, 10), new THREE.MeshStandardMaterial({ color: 0x3d3028, roughness: 0.7, metalness: 0.3 })); bowl.position.set(x, 0.66, z); sc.add(bowl);
    const fl = W.fx3dFlame(x, 0.8, z, 0xff9a2c, 1.4, 0.98, { parent: sc });
    const glow = W.fx3dGlow(x, 1.15, z, 0xffb040, 0.95, 0.16, { own: true, parent: sc });
    Ar.braziers.push(fl); Ar.braziers.push(glow);
  });
  /* v117(#58888): 원경 — 생기 있는 초록 소나무 숲 · 초록 언덕 · 밝은 성곽 탑(붉은 지붕) */
  const silMat = new THREE.MeshStandardMaterial({ color: 0x3f9a4a, roughness: 0.95, flatShading: true, fog: false });
  const silMat2 = new THREE.MeshStandardMaterial({ color: 0x5cb955, roughness: 0.95, flatShading: true, fog: false });
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xe6cfa4, roughness: 0.86, flatShading: true, fog: false });
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x5fae4e, roughness: 1, envMapIntensity: 0.2 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.26; const rr = 46 + (i % 2) * 8; const r = 9 + (i % 3) * 3; const hm = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), hillMat); hm.position.set(Math.cos(a) * rr, -0.2, Math.sin(a) * rr); hm.scale.y = 0.34 + (i % 2) * 0.1; sc.add(hm); }
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + 0.13; const rr = 27 + (i % 2) * 6; const h = 7 + (i % 3) * 3.5; const m = new THREE.Mesh(new THREE.ConeGeometry(3.2 + (i % 2) * 1.4, h, 7), i % 2 ? silMat : silMat2); m.position.set(Math.cos(a) * rr, h * 0.42, Math.sin(a) * rr); sc.add(m); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; const rr = 25; const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 6.2, 8), towerMat); tw.position.set(Math.cos(a) * rr, 3.1, Math.sin(a) * rr); sc.add(tw); const rf = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0xe25a4e, roughness: 0.8, flatShading: true, fog: false })); rf.position.set(tw.position.x, 7.4, tw.position.z); sc.add(rf); }

  /* 해저드/픽업 메시 */
  const snackG = new THREE.Group();
  const snCore = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffb400, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.2 }));
  const snGlow = W.fx3dGlow(0, 0, 0, 0xffd45e, 0.6, 0.16, { parent: snackG }); snackG.add(snCore); snackG.visible = false; sc.add(snackG); Ar.snackMesh = snackG;
  const padG = new THREE.Group();
  const padBase = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0x63c7f5, roughness: 0.5, transparent: true, opacity: 0.75, emissive: 0x1b6fa8, emissiveIntensity: 0.4 })); padBase.position.y = 0.08; padG.add(padBase);
  /* v150: 2D 평면 링 → 입체 3D Torus 아크(굵기 0.09m 관) — 3/4 원호 게이지 그대로 */
  const padRing = new THREE.Mesh(new THREE.TorusGeometry(0.99, 0.09, 6, 24, Math.PI * 1.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide })); padRing.rotation.x = -Math.PI / 2; padRing.position.y = 0.16; padG.add(padRing);
  padG.visible = false; sc.add(padG); Ar.padMesh = padG; Ar.padRing = padRing;
  /* v150: 낙하 충격 예고 — 2D 평면 링(1.1~1.7) → 입체 3D Torus 충격 고리(관 굵기 0.2m · 바깥 반지름 1.6m) */
  const shockMesh = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.2, 8, 44), new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
  shockMesh.rotation.x = -Math.PI / 2; shockMesh.position.y = 0.06; shockMesh.visible = false; sc.add(shockMesh); Ar.shockMesh = shockMesh;

  Ar.fx = W.makeFx3D(sc, W.createFX(sc));   /* v165: 결투장도 Sprite 0 — 3D 파편 퍼사드 */
  Ar.camShake = 0; Ar.camZoom = 0;
  return sc;
};

/* 관중 홉 애니메이션 (InstancedMesh) */
W.updateArenaCrowd = function(dt){
  const Ar = A; if (!Ar.crowd) return;
  const t = Ar.t; const cj = Ar.crowdJump; const jumpH = 0.12 + cj * 0.5;
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), e4 = new THREE.Euler();
  for (let i = 0; i < Ar.crowdData.length; i++) {
    const c = Ar.crowdData[i]; const hop = Math.abs(Math.sin(t * (2.4 + cj * 6) + c.ph)) * jumpH * (0.5 + cj * 0.9);
    p4.set(c.x, c.y + hop + cj * 0.25 * Math.sin(t * 9 + c.ph), c.z); e4.set(cj * 0.25 * Math.sin(t * 12 + c.ph), c.ry, 0); q4.setFromEuler(e4); m4.compose(p4, q4, s4);
    Ar.crowd.setMatrixAt(i, m4);
    for (let k = 0; k < 2; k++) { p4.set(c.x + (k ? 0.19 : -0.19), c.y + hop + 0.35 + cj * 0.2 * Math.sin(t * 9 + c.ph), c.z); m4.compose(p4, q4, s4); Ar.crowdEars.setMatrixAt(i * 2 + k, m4); }
  }
  Ar.crowd.instanceMatrix.needsUpdate = true; Ar.crowdEars.instanceMatrix.needsUpdate = true;
  if (Ar.crowdJump > 0) Ar.crowdJump = Math.max(0, Ar.crowdJump - dt * 1.5);
};

/* v9.2: 결투장 자유 카메라 (오빗 + 줌) */
W.arenaOrbitCam = function(dx, dy){
  const Ar = A; if (!Ar.arenaCam) Ar.arenaCam = { yaw: 0, pitch: 0.56, dist: 0, touched: 0 };
  Ar.arenaCam.yaw = clamp(Ar.arenaCam.yaw - dx * 0.0068, -1.15, 1.15);
  Ar.arenaCam.pitch = clamp(Ar.arenaCam.pitch + dy * 0.0042, 0.34, 1.15);
  Ar.arenaCam.touched = 3.0;
  return W.arenaCamInfo();
};
W.arenaZoom = function(f){
  const Ar = A; if (!Ar.arenaCam) Ar.arenaCam = { yaw: 0, pitch: 0.56, dist: 0, touched: 0 };
  const portrait = window.innerWidth / window.innerHeight < 0.85;
  const base = Ar.arenaCam.dist || (portrait ? 11.4 : 9.8);
  Ar.arenaCam.dist = clamp(base * f, 5.2, 20);
  Ar.arenaCam.touched = 3.0;
  return W.arenaCamInfo();
};
W.arenaCamInfo = function(){ const c = A.arenaCam || { yaw: 0, pitch: 0.56, dist: 0 }; return { yaw: +c.yaw.toFixed(3), pitch: +c.pitch.toFixed(3), dist: +(c.dist || 0).toFixed(2), portrait: window.innerWidth / window.innerHeight < 0.85 }; };

/* v9.2: 펫 원소/역할 아키타입 — 서로 다른 공격·기술 VFX */
W.petArchetype = function(key){
  const def = D.PETS[key]; if (!def) return 'rock';
  if (def.role === '탱커') return 'rock';
  return def.elem === 'fire' ? 'fire' : def.elem === 'moon' ? 'water' : def.elem === 'gold' ? 'electric' : 'leaf';
};
const ARCH_INFO = {
  fire: { ko: '불꽃', col: 0xff7a3c, col2: 0xffd45e, skill: '화염 돌진' }, water: { ko: '물결', col: 0x5fc8ff, col2: 0xd8f6ff, skill: '파도 폭발' },
  leaf: { ko: '나뭇잎', col: 0x7fe08a, col2: 0xd8ffd0, skill: '잎사귀 회오리' }, electric: { ko: '번개', col: 0xffe14a, col2: 0xffffff, skill: '천둥 연쇄' },
  rock: { ko: '바위', col: 0xc9b28a, col2: 0xffe8b8, skill: '대지 강타' }
};
W.ARCH_INFO = ARCH_INFO;
function archLineFx(fx, x1, z1, x2, z2, color, size, count){
  for (let i = 1; i < count; i++) { const u = i / count; fx.burst(x1 + (x2 - x1) * u + rnd(-0.25, 0.25), 1.0 + rnd(-0.2, 0.2), z1 + (z2 - z1) * u + rnd(-0.25, 0.25), { color, count: 1, speed: 0.6, up: 0.3, size: size || 0.26, life: 0.32, tex: 'star_06' }); }
}
function archAtkFx(arch, att, tgt, hx, hz){
  const Ar = A; const fx = Ar.fx; if (!fx) return; const inf = ARCH_INFO[arch] || ARCH_INFO.rock;
  const tx = tgt ? tgt.x : hx, tz = tgt ? tgt.z : hz; const mx = (att.x + tx) / 2, mz = (att.z + tz) / 2;
  if (arch === 'fire') { fx.burst(mx, 1.0, mz, { color: inf.col, count: 14, speed: 3.0, up: 2.2, size: 0.3, life: 0.45, tex: 'flame_02' }); fx.ring(tx, tz, { color: inf.col2, r0: 0.25, r1: 1.5, life: 0.3 }); }
  else if (arch === 'water') { fx.burst(mx, 1.0, mz, { color: inf.col, count: 14, speed: 2.6, up: 2.6, size: 0.28, life: 0.5, tex: 'circle_03' }); fx.ring(tx, tz, { color: inf.col, r0: 0.3, r1: 1.7, life: 0.36 }); }
  else if (arch === 'leaf') { fx.burst(mx, 1.0, mz, { color: inf.col, count: 12, speed: 2.8, up: 1.8, size: 0.28, life: 0.45, tex: 'twirl_01' }); fx.ring(tx, tz, { color: inf.col2, r0: 0.25, r1: 1.4, life: 0.3 }); }
  else if (arch === 'electric') { archLineFx(fx, att.x, att.z, tx, tz, inf.col, 0.24, 8); fx.burst(tx, 1.1, tz, { color: inf.col, count: 8, speed: 2.4, up: 1.6, size: 0.26, life: 0.34, tex: 'star_08' }); }
  else { fx.burst(mx, 0.35, mz, { color: inf.col, count: 12, speed: 2.4, up: 1.4, size: 0.32, life: 0.5, tex: 'smoke_03' }); fx.ring(tx, tz, { color: inf.col2, r0: 0.35, r1: 1.6, life: 0.32 }); Ar.camShake = Math.max(Ar.camShake, 0.16); }
}
/* v9.2: 결투장 기본 공격 (공격! 버튼) — 적중 시 기술 게이지 +22~27% 충전 */
W.arenaAttack = function(){
  const Ar = A; const pf = Ar.playerFighter;
  if (Ar.state !== 'fight' || !pf || pf.ko) return { ok: false, reason: 'state' };
  if (Ar.atkAnimT > 0) return { ok: false, reason: 'busy', gauge: +Ar.skillGauge.toFixed(2) };
  const arch = W.petArchetype(pf.key); const inf = ARCH_INFO[arch] || ARCH_INFO.rock;
  Ar.atkAnimT = 0.24;
  const en = Ar.fighters.filter(o => o.side === 'e' && !o.ko).sort((a, b) => Math.hypot(a.x - pf.x, a.z - pf.z) - Math.hypot(b.x - pf.x, b.z - pf.z))[0];
  const d = en ? Math.hypot(en.x - pf.x, en.z - pf.z) : 99;
  if (en) pf.pet.group.rotation.y = Math.atan2(en.x - pf.x, en.z - pf.z);
  pf.pet.setState('attack', { restart: true }); pf.pet.group.scale.set(1.16, 0.88, 1.1);
  const hx = pf.x + Math.sin(pf.pet.group.rotation.y) * 1.6, hz = pf.z + Math.cos(pf.pet.group.rotation.y) * 1.6;
  /* v9.8-C: 아레나 공격 순간이동 수정 — 근접 사거리(2.7m) 안일 때만 짧게(≤0.7m) 파고들고, 밖이면 제자리 스윙! */
  const MELEE_RANGE = 2.7;
  if (en && d <= MELEE_RANGE) {
    const l = Math.max(0.001, d); const step = Math.max(0, Math.min(0.7, d - 1.2)); if (step > 0.01) { pf.x += (en.x - pf.x) / l * step; pf.z += (en.z - pf.z) / l * step; arClamp(pf); }
    Ar.hitCombo = (Ar.hitCombo || 0) + 1; Ar.comboT = Math.max(Ar.comboT || 0, 1.4);
    const mul = 1.0 + ((Ar.hitCombo % 3) === 0 ? 0.3 : 0);
    doHit(pf, en, mul, { basic: true });
    const gain = 0.22 + ((Ar.hitCombo % 3) === 0 ? 0.05 : 0);
    Ar.skillGauge = clamp((Ar.skillGauge || 0) + gain, 0, 1);
    archAtkFx(arch, pf, en);
    if (Ar.fx) { Ar.fx.burst(hx, 1.0, hz, { color: inf.col, count: 6, speed: 2.2, up: 1.6, size: 0.24, life: 0.34, tex: 'star_01' }); }
    try { window.GameAudio && window.GameAudio.whoosh && window.GameAudio.whoosh(0); } catch (e) {}
    Ar.log.push({ t: Ar.t, atk: pf.key, arch, hit: en.key, gauge: +Ar.skillGauge.toFixed(2), combo: Ar.hitCombo });
    if (Ar.skillGauge >= 0.999) addFloat('기술 준비 완료!', pf.x, 2.35, pf.z, '#ffe033', true, 1.0);
    return { ok: true, hit: true, arch, gauge: +Ar.skillGauge.toFixed(2), combo: Ar.hitCombo };
  }
  archAtkFx(arch, pf, null, hx, hz);
  try { window.GameAudio && window.GameAudio.whoosh && window.GameAudio.whoosh(0); } catch (e) {}
  Ar.log.push({ t: Ar.t, atk: pf.key, arch, hit: null, gauge: +Ar.skillGauge.toFixed(2) });
  return { ok: true, hit: false, arch, gauge: +Ar.skillGauge.toFixed(2), combo: Ar.hitCombo || 0 };
};
/* v9.2: 펫 고유 필살 기술 (기술! 버튼 · 게이지 100%에서만 발동 → 0%로 리셋) */
W.arenaSkill = function(){
  const Ar = A; const pf = Ar.playerFighter;
  if (Ar.state !== 'fight' || !pf || pf.ko) return { ok: false, reason: 'state' };
  if ((Ar.skillGauge || 0) < 0.999) return { ok: false, reason: 'gauge', gauge: +(Ar.skillGauge || 0).toFixed(2) };
  if (Ar.castT > 0) return { ok: false, reason: 'busy' };
  const arch = W.petArchetype(pf.key); const inf = ARCH_INFO[arch] || ARCH_INFO.rock;
  const foes = () => Ar.fighters.filter(o => o.side === 'e' && !o.ko);
  /* v10.8(#41579): 결투장 스킬도 가장 가까운 적 방향으로 자동 회전 */
  try { const _ne = foes().sort((a, b) => Math.hypot(a.x - pf.x, a.z - pf.z) - Math.hypot(b.x - pf.x, b.z - pf.z))[0]; if (_ne) pf.pet.group.rotation.y = Math.atan2(_ne.x - pf.x, _ne.z - pf.z); } catch (e) {}
  const fx = Ar.fx;
  Ar.skillGauge = 0; Ar.castT = 0.55; Ar.castType = arch; Ar.skillCount = (Ar.skillCount || 0) + 1; Ar.lastSkillName = inf.skill; Ar.lastSkillArch = arch;
  pf.pet.setState('attack', { restart: true }); pf.pet.group.scale.set(1.28, 0.78, 1.2);
  addFloat(inf.skill + '!', pf.x, 2.45, pf.z, '#ffe033', true, 1.2);
  let hits = 0;
  if (arch === 'fire') {
    const tgt = foes().sort((a, b) => Math.hypot(a.x - pf.x, a.z - pf.z) - Math.hypot(b.x - pf.x, b.z - pf.z))[0];
    const tx = tgt ? tgt.x : pf.x + Math.sin(pf.pet.group.rotation.y) * 3, tz = tgt ? tgt.z : pf.z + Math.cos(pf.pet.group.rotation.y) * 3;
    const l = Math.hypot(tx - pf.x, tz - pf.z) || 1; const dash = Math.min(Math.max(0, l - 1.1), 3.2); pf.x += (tx - pf.x) / l * dash; pf.z += (tz - pf.z) / l * dash; arClamp(pf);
    if (fx) { fx.ring(tx, tz, { color: inf.col, r0: 0.4, r1: 4.0, life: 0.55 }); fx.ring(tx, tz, { color: inf.col2, r0: 0.3, r1: 2.6, life: 0.4 }); fx.burst(tx, 1.1, tz, { color: inf.col, count: 34, speed: 4.6, up: 3.0, size: 0.4, life: 0.8, tex: 'flame_02' }); archLineFx(fx, pf.x, pf.z, tx, tz, inf.col2, 0.3, 10); }
    for (const o of foes()) if (Math.hypot(o.x - tx, o.z - tz) < 2.9) { doHit(pf, o, 2.2, { perfect: false, skill: true }); hits++; }
    Ar.camShake = Math.max(Ar.camShake, 0.6); Ar.hitstop = Math.max(Ar.hitstop, 0.06);
  } else if (arch === 'water') {
    if (fx) { fx.ring(pf.x, pf.z, { color: inf.col, r0: 0.4, r1: 4.6, life: 0.6 }); fx.ring(pf.x, pf.z, { color: inf.col2, r0: 0.2, r1: 3.2, life: 0.45 }); fx.burst(pf.x, 0.8, pf.z, { color: inf.col, count: 30, speed: 3.6, up: 2.8, size: 0.34, life: 0.7, tex: 'circle_03' }); }
    for (const o of foes()) if (Math.hypot(o.x - pf.x, o.z - pf.z) < 4.3) { doHit(pf, o, 1.8, { skill: true }); hits++; o.state = 'stun'; o.stunT = 0.9; o.pet.group.rotation.z = Math.sin(Ar.t * 22) * 0.08; }
    pf.hp = Math.min(pf.maxHp, pf.hp + Math.ceil(pf.maxHp * 0.12)); addFloat('+' + Math.ceil(pf.maxHp * 0.12), pf.x, 2.0, pf.z, '#8ce690', false);
    Ar.camShake = Math.max(Ar.camShake, 0.35);
  } else if (arch === 'leaf') {
    if (fx) { fx.ring(pf.x, pf.z, { color: inf.col, r0: 0.4, r1: 3.4, life: 0.5 }); fx.ring(pf.x, pf.z, { color: inf.col2, r0: 0.3, r1: 2.4, life: 0.38 }); fx.burst(pf.x, 1.0, pf.z, { color: inf.col, count: 32, speed: 3.4, up: 2.4, size: 0.34, life: 0.7, tex: 'twirl_01' }); }
    for (const o of foes()) if (Math.hypot(o.x - pf.x, o.z - pf.z) < 3.3) { doHit(pf, o, 1.7, { skill: true }); bumpEnemy(o, pf.x, pf.z, 8); hits++; }
    pf.hp = Math.min(pf.maxHp, pf.hp + Math.ceil(pf.maxHp * 0.18)); addFloat('+' + Math.ceil(pf.maxHp * 0.18), pf.x, 2.0, pf.z, '#8ce690', false);
    Ar.camShake = Math.max(Ar.camShake, 0.3);
  } else if (arch === 'electric') {
    const list = foes().sort((a, b) => Math.hypot(a.x - pf.x, a.z - pf.z) - Math.hypot(b.x - pf.x, b.z - pf.z)).slice(0, 3);
    let lastX = pf.x, lastZ = pf.z;
    for (const o of list) { if (fx) { archLineFx(fx, lastX, lastZ, o.x, o.z, inf.col, 0.32, 12); fx.burst(o.x, 1.1, o.z, { color: inf.col2, count: 14, speed: 3.0, up: 2.2, size: 0.32, life: 0.45, tex: 'star_08' }); } doHit(pf, o, 1.9, { skill: true }); o.state = 'stun'; o.stunT = 0.45; hits++; lastX = o.x; lastZ = o.z; }
    Ar.flashI = 0.7; Ar.camShake = Math.max(Ar.camShake, 0.45);
    try { window.GameAudio && window.GameAudio.thud && window.GameAudio.thud(); } catch (e) {}
  } else {
    if (fx) { fx.ring(pf.x, pf.z, { color: inf.col, r0: 0.5, r1: 4.2, life: 0.6 }); fx.ring(pf.x, pf.z, { color: inf.col2, r0: 0.4, r1: 3.0, life: 0.45 }); fx.burst(pf.x, 0.4, pf.z, { color: inf.col, count: 30, speed: 3.8, up: 2.6, size: 0.4, life: 0.7, tex: 'smoke_03' }); fx.burst(pf.x, 1.2, pf.z, { color: inf.col2, count: 18, speed: 3.2, up: 3.0, size: 0.36, life: 0.7, tex: 'star_01' }); }
    for (const o of foes()) if (Math.hypot(o.x - pf.x, o.z - pf.z) < 3.8) { doHit(pf, o, 2.0, { skill: true }); bumpEnemy(o, pf.x, pf.z, 14); hits++; }
    Ar.camShake = Math.max(Ar.camShake, 0.95); Ar.hitstop = Math.max(Ar.hitstop, 0.07);
    try { window.GameAudio && window.GameAudio.thud && window.GameAudio.thud(); } catch (e) {}
  }
  try { window.GameAudio && window.GameAudio.ult && window.GameAudio.ult(); window.GameAudio && window.GameAudio.spell && window.GameAudio.spell(); } catch (e) {}
  Ar.log.push({ t: Ar.t, skill: inf.skill, arch, hits });
  return { ok: true, arch, name: inf.skill, hits, gauge: 0, skillCount: Ar.skillCount };
};
/* v9.2: 기권 — 진행 중인 경기를 패배 처리 (연승 초기화) */
W.arenaForfeit = function(){
  const Ar = A; if (Ar.state !== 'fight' && Ar.state !== 'vs') return { ok: false };
  const pf = Ar.playerFighter;
  if (pf && !pf.ko) { pf.ko = true; pf.state = 'ko'; pf.stateT = 0.9; pf.pet.setState('hurt', { restart: true }); }
  finishArena(false, { forfeit: true });
  if (Ar.result) { Ar.result.forfeit = true; Ar.result.streakBroken = true; Ar.result.hadStreak = Ar.result.hadStreak || 0; }
  return { ok: true, result: Ar.result };
};

/* 전투 생성 */
function makeFighter(side, ent, lane, homeX, z){
  const key = ent.key; const def = D.PETS[key];
  const pet = W.makePet(key, { height: 1.22 });
  W.addPetDecor(pet, D.RARITY[def.rarity], ent.aura || 'none');
  W.addContactShadow(pet, 0.56, 0.7);
  pet.group.position.set(homeX, 0, z);
  pet.group.rotation.y = side === 'p' ? Math.PI / 2 : -Math.PI / 2;
  A.scene.add(pet.group);
  const maxHp = D.petMaxHp(ent);
  return {
    side, key, ent, uid: ent.uid || null, name: def.ko, lvl: ent.lvl || 1, elem: def.elem, rarity: def.rarity,
    maxHp, hp: maxHp, atk: D.petAtk(ent), spd: D.petSpeed(ent),
    x: homeX, z, homeX, hz: z, lane,
    pet, state: 'idle', stateT: 0, cd: 0.8 + lane * 0.35 + (side === 'e' ? 0.3 : 0), target: null,
    ko: false, flashT: 0, knockV: 0, knockX: 0, knockZ: 0, lungeFrom: null, lungeTo: null, dmgMul: 1, focus: false,
    hopPh: Math.random() * 6, hideT: 0, isPlayer: false, atkCd: 0, dashT: 0, dashVX: 0, dashVZ: 0, invuln: 0, bumpT: 0, bumpVX: 0, bumpVZ: 0,
    tele: null, teleCd: 2.6 + Math.random() * 2.6, chargeDir: null, chargeLeft: 0, chargeHit: false, stunT: 0,
    strafeDir: 0, strafeT: 0, retTo: null /* v117(#58855): 적 능동 추적·선회·복귀 지점 */
  };
}
function clearArenaFighters(){
  A.fighters.forEach(f => { try { A.scene.remove(f.pet.group); f.pet.dispose(); } catch (e) {} });
  A.fighters = []; A.playerFighter = null;
  A.sparkleDust.forEach(s => { try { A.scene.remove(s.sp); s.sp.material.dispose(); } catch (e) {} }); A.sparkleDust = []; /* v116(감사 1 #8): KO 스프라이트 머티리얼 dispose */
  if (A.snackMesh) A.snackMesh.visible = false; if (A.padMesh) A.padMesh.visible = false; if (A.shockMesh) A.shockMesh.visible = false;
}
const AR_R = 8.2;
let _arProjV = null; /* v117(#58855): 결투장 카메라 프레이밍 NDC 실측용 임시 벡터 */
const AR_R_SAFE = AR_R - 0.8; /* v10.0: 양쪽 파이터 모두 매 프레임 경계 안쪽(AR_R-0.8)으로 강제 클램프 — 사라지는 상대 0 */
const arClamp = (f) => { if (!f) return; const r = Math.hypot(f.x, f.z); if (r > AR_R_SAFE) { f.x = f.x / r * AR_R_SAFE; f.z = f.z / r * AR_R_SAFE; } if (f.pet && f.pet.group) { f.pet.group.position.x = f.x; f.pet.group.position.z = f.z; f.pet.group.visible = true; } };

/* 컵 도전 시작 */
W.arenaStart = function(cupId, teamUids){
  const Ar = A; const cup = D.CUP_BY_ID[cupId]; if (!cup) return { ok: false, reason: 'cup' };
  if (!D.cupUnlocked(cupId)) return { ok: false, reason: 'locked' };
  if (!Ar.scene) W.buildArenaScene();
  clearArenaFighters();
  Ar.cup = cup; Ar.mode = cup.mode; Ar.round = 1; Ar.result = null; Ar.vsT = Ar.vsDur; Ar.hitstop = 0; Ar.kick = 0; Ar.camZoom = 0; Ar.camShake = 0; Ar.slowmo = 0;
  Ar.rushCd = 0; Ar.swapCd = 0; Ar.dashCd = 0; Ar.heals = 2; Ar.maxHeals = 2; Ar.winT = 0; Ar.loseT = 0;
  Ar.skillGauge = 0; Ar.atkAnimT = 0; Ar.castT = 0; Ar.castType = null; Ar.hitCombo = 0; Ar.lastSkillName = null; Ar.skillCount = 0;
  if (!Ar.arenaCam) Ar.arenaCam = { yaw: 0, pitch: 0.56, dist: 0, touched: 0 };
  Ar.arenaCam.yaw = 0; Ar.arenaCam.pitch = 0.56; Ar.arenaCam.dist = 0; Ar.arenaCam.fx = null; Ar.arenaCam.fz = null; Ar.arenaCam.fd = null;
  Ar.snack = null; Ar.pad = null; Ar.shock = null; Ar.gimmickT = 4.0; Ar.gimmickIdx = 0; Ar.floats = []; Ar.perfectCount = 0; Ar.dashCount = 0; Ar.combo = 0; Ar.comboT = 0; Ar.maxCombo = 0; Ar.flashI = 0;
  Ar.input.x = 0; Ar.input.z = 0; Ar.dashT = 0; Ar.invuln = 0; Ar.playerBump = null; Ar.introDone = false;
  Ar.winSeq = null; Ar.winLift = 0; Ar.resultShown = false;   /* v163: 승리 연출 초기화 */
  try { if (Ar.cam && Ar.cam.view && Ar.cam.view.enabled && Ar.cam.clearViewOffset) Ar.cam.clearViewOffset(); } catch (e) {}
  const g = D.game;
  let uids = (teamUids && teamUids.length ? teamUids : g.party).slice(0, cup.mode);
  let ents = uids.map(D.petByUid).filter(Boolean);
  if (!ents.length) ents = [D.leader()].filter(Boolean);
  if (!ents.length) return { ok: false, reason: 'nopet' };
  Ar.team = ents.map(e => e.uid);
  Ar.bench = g.captured.filter(c => !Ar.team.includes(c.uid)).slice(0, 6).map(c => c.uid);
  if (cup.mode === 1) {
    const pf = makeFighter('p', ents[0], 0, -2.4, 0);
    const ef = makeFighter('e', { key: cup.rival[0].key, lvl: cup.rival[0].lvl, aura: 'none' }, 0, 2.4, 0);
    Ar.fighters.push(pf, ef);
  } else {
    const lanes = [-2.0, 0, 2.0];
    for (let i = 0; i < 3; i++) {
      const pe = ents[i] || ents[ents.length - 1];
      Ar.fighters.push(makeFighter('p', pe, i, -2.6 - (i === 1 ? 0.3 : 0), lanes[i]));
      const rv = cup.rival[i] || cup.rival[cup.rival.length - 1];
      Ar.fighters.push(makeFighter('e', { key: rv.key, lvl: rv.lvl, aura: 'none' }, i, 2.6 + (i === 1 ? 0.3 : 0), lanes[i]));
    }
  }
  // 플레이어가 직접 조종할 대표 전투 펫
  const pf0 = Ar.fighters.find(f => f.side === 'p');
  Ar.playerFighter = pf0; if (pf0) { pf0.focus = true; pf0.isPlayer = true; }
  Ar.fighters.forEach(f => { if (f.side === 'e') f.teleCd = 2.2 + Math.random() * 2.0; });
  Ar.state = 'vs'; Ar.vsT = Ar.vsDur;
  Ar.log = [];
  Ar.petTitle = cup.id;
  try { window.GameAudio && window.GameAudio.setMood && window.GameAudio.setMood('arena'); } catch (e) {}
  return { ok: true, cup: cup.id, mode: cup.mode, player: pf0 ? pf0.key : null };
};

function fighterTarget(f){
  const list = A.fighters.filter(o => o.side !== f.side && !o.ko); if (!list.length) return null;
  // 플레이어가 있으면 적은 플레이어를 우선 노려 공방이 살아난다
  if (f.side === 'e' && A.playerFighter && !A.playerFighter.ko) { const d = Math.hypot(A.playerFighter.x - f.x, A.playerFighter.z - f.z); if (d < 4.2 || A.mode === 1) return A.playerFighter; }
  if (f.lane != null && A.mode === 3) { const same = list.find(o => o.lane === f.lane); if (same && f.side === 'p' && !same.isPlayer) return same; }
  let best = null, bd = 1e9; for (const o of list) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd) { bd = d; best = o; } }
  return best;
}
/* v117(#58855): 적 복귀 지점 — 먼 home 대신 상대(플레이어) 반대편 적정 거리(3m), 구석이면 안쪽으로 당긴다 */
function enemyRetreatPoint(f, tgt){
  if (!tgt || tgt.ko) return { x: 0, z: 0 };
  let dx = f.x - tgt.x, dz = f.z - tgt.z; let d = Math.hypot(dx, dz);
  if (d < 0.2) { dx = -tgt.x || 1; dz = -tgt.z || 0; d = Math.hypot(dx, dz) || 1; }
  let rx = tgt.x + dx / d * 3.0, rz = tgt.z + dz / d * 3.0;
  const rr = Math.hypot(rx, rz), lim = AR_R_SAFE - 0.9;
  if (rr > lim) { const s = lim / rr; rx *= s; rz *= s; }
  return { x: rx, z: rz };
}
function addFloat(text, x, y, z, color, big, life){
  if (A.floats.length > 24) A.floats.shift();
  A.floats.push({ text: String(text), x, y: y || 1.5, z, color: color || '#fff', big: !!big, t: 0, max: life || (big ? 1.15 : 0.85) });
}
function bumpEnemy(f, fromX, fromZ, pow){ const dx = f.x - fromX, dz = f.z - fromZ; const l = Math.hypot(dx, dz) || 1; f.knockV = Math.max(f.knockV, pow || 6); f.knockX = dx / l; f.knockZ = dz / l; }

function doHit(att, tgt, mul, opt){
  opt = opt || {};
  const em = D.elemVs(att.elem, tgt.elem || (D.PETS[tgt.key] || {}).elem || 'leaf');
  const dmg = Math.max(1, Math.round(att.atk * (mul || 1) * em * (0.92 + Math.random() * 0.16)));
  if (tgt.isPlayer) return damagePlayer(dmg, att, { elemHint: em, source: 'hit' });
  tgt.hp = Math.max(0, tgt.hp - dmg);
  tgt.flashT = 0.16; tgt.pet.setState('hurt'); bumpEnemy(tgt, att.x, att.z, opt.perfect ? 12 : 5.8);
  A.hitstop = Math.max(A.hitstop, opt.perfect ? 0.17 : 0.07); A.kick = opt.perfect ? 0.55 : 0.3; A.kickDir = Math.random() < 0.5 ? 1 : -1; A.camShake = opt.perfect ? 0.55 : 0.16;
  if (opt.perfect) { A.camZoom = 1; A.slowmo = 0.38; }
  A.crowdJump = Math.max(A.crowdJump, opt.perfect ? 1.6 : 0.8);
  if (att.side === 'p') { A.combo = (A.comboT > 0 ? A.combo : 0) + 1; A.comboT = 1.6; A.maxCombo = Math.max(A.maxCombo, A.combo); }
  const elA = D.ELEM[att.elem] || D.ELEM.leaf;
  if (A.fx) {
    A.fx.burst((att.x + tgt.x) / 2, 0.95, (att.z + tgt.z) / 2, { color: elA.color, count: opt.perfect ? 22 : 12, speed: opt.perfect ? 4.4 : 3.2, up: 2.6, size: opt.perfect ? 0.36 : 0.28, life: 0.58, tex: opt.perfect ? 'star_08' : 'star_01' });
    A.fx.ring(tgt.x, tgt.z, { color: elA.color, r0: 0.3, r1: opt.perfect ? 2.8 : 1.9, life: 0.4 });
  }
  const Sfx = window.GameAudio; try { if (W.fx3dThrottle('arenaClash', 70)) Sfx && Sfx.clash && Sfx.clash({ heavy: opt.perfect || dmg > att.atk * 1.2, vol: 0.85 }); } catch (e) {}
  addFloat((em > 1.05 ? '▲' : em < 0.95 ? '▼' : '') + dmg, tgt.x, 1.7, tgt.z, opt.perfect ? '#ffe033' : (att.side === 'p' ? '#fff3c4' : '#ff9a8a'), opt.perfect || em > 1.05);
  if (em > 1.05) addFloat('유리!', tgt.x, 2.25, tgt.z, '#8ce690', false, 0.7); else if (em < 0.95) addFloat('불리', tgt.x, 2.25, tgt.z, '#9fb2c8', false, 0.7);
  A.log.push({ t: A.t, att: att.key, tgt: tgt.key, dmg, hp: tgt.hp, em: +em.toFixed(2), perfect: !!opt.perfect });
  if (tgt.hp <= 0) killFighter(tgt);
  return dmg;
}
function damagePlayer(dmg, src, opt){
  const Ar = A; const pf = Ar.playerFighter; if (!pf || pf.ko) return 0;
  if (Ar.invuln > 0 || pf.dashT > 0) { addFloat('회피!', pf.x, 1.8, pf.z, '#8fd3ff', false, 0.7); Ar.log.push({ t: Ar.t, evade: true }); return 0; }
  pf.hp = Math.max(0, pf.hp - dmg); pf.flashT = 0.2; pf.pet.setState('hurt', { restart: true });
  bumpEnemy(pf, src ? src.x : 0, src ? src.z : 0, 5.2);
  Ar.hitstop = Math.max(Ar.hitstop, 0.07); Ar.camShake = 0.3; Ar.kick = 0.3; Ar.kickDir = Math.random() < 0.5 ? 1 : -1;
  Ar.crowdJump = Math.max(Ar.crowdJump, 0.7); Ar.combo = 0;
  addFloat('-' + dmg, pf.x, 1.8, pf.z, '#ff6a5a', true);
  try { if (W.fx3dThrottle('arenaHurtSfx', 140)) window.GameAudio && window.GameAudio.hurt && window.GameAudio.hurt(); } catch (e) {}
  if (D.game.settings.vibration && navigator.vibrate && W.fx3dThrottle('arenaHurtVib', 140)) { try { navigator.vibrate(18); } catch (e) {} }
  Ar.log.push({ t: Ar.t, playerHit: dmg, hp: pf.hp });
  if (pf.hp <= 0) {
    pf.ko = true; pf.state = 'ko'; pf.stateT = 0.9; pf.focus = false; pf.isPlayer = false; pf.tele = null;
    Ar.crowdJump = 1.2;
    if (Ar.fx) { Ar.fx.burst(pf.x, 0.9, pf.z, { color: 0xffe9a8, count: 22, speed: 3.0, up: 3.0, size: 0.32, life: 0.9, tex: 'star_06' }); }
    // 다음 살아있는 아군으로 조종권 이전
    const next = Ar.fighters.find(f => f.side === 'p' && !f.ko);
    if (next) { next.isPlayer = true; next.focus = true; Ar.playerFighter = next; next.state = 'idle'; next.tele = null; addFloat('교대 ' + next.name + '!', next.x, 2.0, next.z, '#8fd3ff', false, 0.9); }
    else Ar.playerFighter = null;
  }
  return dmg;
}
function killFighter(f){
  f.ko = true; f.state = 'ko'; f.stateT = 0.9; f.pet.setState('hurt', { restart: true }); f.tele = null; f.focus = false;
  A.crowdJump = 1.3;
  if (A.fx) { A.fx.burst(f.x, 0.9, f.z, { color: 0xffe9a8, count: 22, speed: 3.0, up: 3.0, size: 0.32, life: 0.9, tex: 'star_06' }); A.fx.ring(f.x, f.z, { color: 0xffd45e, r0: 0.4, r1: 2.6, life: 0.6 }); }
  const sp = W.fx3dSpark(0xffe9a8, 0.3, { own: true, opacity: 0.85 });
  sp.position.set(f.x, 0.35, f.z); A.scene.add(sp); A.sparkleDust.push({ sp, ph: Math.random() * 6 });
  try { window.GameAudio && window.GameAudio.voice && window.GameAudio.voice('ko', { vol: 0.8, gap: 0 }); } catch (e) {}
}

/* 응원 돌진 — 적 텔레그래프(!) 중에 누르면 2× PERFECT COUNTER! */
W.arenaRush = function(){
  const Ar = A; if (Ar.state !== 'fight' || Ar.rushCd > 0) return { ok: false };
  const att = Ar.playerFighter && !Ar.playerFighter.ko ? Ar.playerFighter : Ar.fighters.find(f => f.side === 'p' && !f.ko);
  if (!att) return { ok: false };
  const sig = D.signatureOf(att.ent);
  // 1) PERFECT COUNTER: 텔레그래프 중인 적이 있으면 즉시 반격
  const tele = Ar.fighters.find(f => f.side === 'e' && !f.ko && f.state === 'telegraph');
  if (tele) {
    tele.state = 'stun'; tele.stunT = 1.0; tele.tele = null; tele.teleCd = 3.6 + Math.random() * 2.2;
    Ar.perfectCount++; Ar.rushCd = 3.2; Ar.camZoom = 1; Ar.camShake = 0.6; Ar.flashI = 1;
    addFloat('PERFECT!', tele.x, 2.5, tele.z, '#ffe033', true, 1.3);
    if (Ar.fx) { Ar.fx.burst(tele.x, 1.0, tele.z, { color: 0xffe033, count: 30, speed: 4.0, up: 3.2, size: 0.4, life: 0.9, tex: 'star_08' }); Ar.fx.ring(tele.x, tele.z, { color: 0xffe033, r0: 0.3, r1: 3.4, life: 0.7 }); }
    doHit(att, tele, sig.mult * 2.0, { perfect: true });
    Ar.skillGauge = clamp((Ar.skillGauge || 0) + 0.35, 0, 1);
    addFloat('기술 게이지 +35%!', att.x, 2.15, att.z, '#ffe033', false, 0.9);
    Ar.log.push({ t: Ar.t, counter: true, att: att.key, tgt: tele.key, perfect: true, gauge: +Ar.skillGauge.toFixed(2) });
    try { window.GameAudio && window.GameAudio.parry && window.GameAudio.parry(); window.GameAudio && window.GameAudio.victory && false; } catch (e) {}
    return { ok: true, perfect: true, target: tele.key };
  }
  const tgt = fighterTarget(att); if (!tgt) return { ok: false };
  const col = (D.ELEM[att.elem] || D.ELEM.leaf).color;
  Ar.rushCd = 3.2; Ar.camZoom = 1; Ar.camShake = 0.3; Ar.rushName = sig.name; Ar.rushUnlocked = sig.unlocked;
  att.pet.setState('attack', { restart: true });
  if (Ar.fx) { Ar.fx.burst(att.x, 0.95, att.z, { color: sig.unlocked ? col : 0xffffff, count: sig.unlocked ? 20 : 14, speed: 2.8, up: 2.4, size: 0.32, tex: 'star_08' }); Ar.fx.ring(att.x, att.z, { color: sig.unlocked ? col : 0xffd45e, r0: 0.4, r1: 2.4, life: 0.42 }); }
  doHit(att, tgt, sig.mult, {});
  addFloat(sig.name + '!', att.x, 2.2, att.z, sig.unlocked ? '#ffe033' : '#fff', true, 0.9);
  Ar.log.push({ t: Ar.t, rush: att.key, move: sig.name, unlocked: sig.unlocked, mult: sig.mult });
  try { window.GameAudio && window.GameAudio.voice && window.GameAudio.voice('cheer', { vol: 0.95, gap: 0 }); if (sig.unlocked && window.GameAudio.spell) window.GameAudio.spell(); } catch (e) {}
  return { ok: true, perfect: false, target: tgt.key };
};
/* 회피 대시 — 무적 프레임 + 먼지 퍼프 */
W.arenaDash = function(){
  const Ar = A; const pf = Ar.playerFighter;
  if (Ar.state !== 'fight' || Ar.dashCd > 0 || !pf || pf.ko) return false;
  let dx = Ar.input.x, dz = Ar.input.z;
  if (Math.hypot(dx, dz) < 0.2) { // 입력이 없으면 가장 가까운 적 반대 방향으로
    const en = Ar.fighters.filter(f => f.side === 'e' && !f.ko).sort((a, b) => Math.hypot(a.x - pf.x, a.z - pf.z) - Math.hypot(b.x - pf.x, b.z - pf.z))[0];
    if (en) { dx = pf.x - en.x; dz = pf.z - en.z; } else { dx = -1; dz = 0; }
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  } else { const l = Math.hypot(dx, dz); dx /= l; dz /= l; }
  Ar.dashCd = 1.6; Ar.invuln = 0.42; pf.invuln = 0.42; Ar.dashT = 0.24; Ar.dashVX = dx * 19; Ar.dashVZ = dz * 19; Ar.dashCount++;
  pf.pet.setState('run', { restart: true, timeScale: 1.7 });
  if (Ar.fx) { Ar.fx.burst(pf.x, 0.3, pf.z, { color: 0xf2e7cf, count: 12, speed: 2.4, up: 1.4, size: 0.32, life: 0.5, tex: 'smoke_03' }); Ar.fx.ring(pf.x, pf.z, { color: 0x9fe0ff, r0: 0.3, r1: 1.5, life: 0.35 }); }
  addFloat('회피!', pf.x, 1.9, pf.z, '#9fe0ff', false, 0.6);
  try { window.GameAudio && window.GameAudio.roll && window.GameAudio.roll(); } catch (e) {}
  Ar.log.push({ t: Ar.t, dash: true });
  return true;
};
W.arenaHeal = function(){
  const Ar = A; if (Ar.state !== 'fight' || Ar.heals <= 0) return false;
  const alive = Ar.fighters.filter(f => f.side === 'p' && !f.ko); if (!alive.length) return false;
  alive.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
  const f = alive[0]; const amt = Math.ceil(f.maxHp * 0.3);
  f.hp = Math.min(f.maxHp, f.hp + amt); Ar.heals--;
  if (Ar.fx) { Ar.fx.burst(f.x, 0.9, f.z, { color: 0x8ce690, count: 16, speed: 1.8, up: 2.6, size: 0.3, life: 0.75, tex: 'magic_01' }); Ar.fx.ring(f.x, f.z, { color: 0x8ce690, r0: 0.3, r1: 1.8, life: 0.5 }); }
  addFloat('+' + amt, f.x, 1.8, f.z, '#8ce690', false);
  try { window.GameAudio && window.GameAudio.petHappy && window.GameAudio.petHappy(); } catch (e) {}
  Ar.log.push({ t: Ar.t, heal: f.key, amt });
  return true;
};
W.arenaSwap = function(){
  const Ar = A; if (Ar.state !== 'fight' || Ar.swapCd > 0) return false;
  if (!Ar.bench.length) return false;
  // 유리한 속성의 대기 친구 우선
  const foes = Ar.fighters.filter(f => f.side === 'e' && !f.ko);
  const benchList = Ar.bench.map(D.petByUid).filter(Boolean);
  benchList.sort((a, b) => { const sa = foes.length ? Math.max(...foes.map(fo => D.elemVs(D.PETS[a.key].elem, D.PETS[fo.key].elem))) : 1; const sb = foes.length ? Math.max(...foes.map(fo => D.elemVs(D.PETS[b.key].elem, D.PETS[fo.key].elem))) : 1; return sb - sa; });
  const benchEnt = benchList[0]; if (!benchEnt) return false;
  let out;
  if (Ar.playerFighter && !Ar.playerFighter.ko) out = Ar.playerFighter; else { const alive = Ar.fighters.filter(f => f.side === 'p' && !f.ko); alive.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp)); out = alive[0]; }
  if (!out) return false;
  const lane = out.lane, hx = out.x, hz = out.z;
  if (Ar.fx) { Ar.fx.burst(out.x, 0.95, out.z, { color: 0xd8ecff, count: 18, speed: 2.6, up: 2.4, size: 0.3, tex: 'smoke_03' }); }
  Ar.scene.remove(out.pet.group); out.pet.dispose();
  Ar.bench = Ar.bench.filter(u => u !== benchEnt.uid);
  Ar.team.push(benchEnt.uid);
  const nf = makeFighter('p', benchEnt, lane, hx, hz); nf.x = hx; nf.z = hz; nf.focus = true; nf.cd = 0.5;
  if (out === Ar.playerFighter || out.isPlayer) { nf.isPlayer = true; nf.focus = true; Ar.playerFighter = nf; }
  const idx = Ar.fighters.indexOf(out); Ar.fighters[idx] = nf;
  out.isPlayer = false; out.ko = true; out.state = 'ko'; /* v116(감사 1 #4): 교체로 빠진 전투원은 KO 처리 — 유령 참조·재타격 방지 */
  Ar.swapCd = 2.2;
  if (Ar.fx) { Ar.fx.ring(nf.x, nf.z, { color: 0x8fd3ff, r0: 0.3, r1: 2.0, life: 0.5 }); }
  addFloat('교체 ' + nf.name + '!', nf.x, 2.0, nf.z, '#8fd3ff', false);
  try { window.GameAudio && window.GameAudio.capturePop && window.GameAudio.capturePop(); } catch (e) {}
  Ar.log.push({ t: Ar.t, swap: nf.key });
  return true;
};

function spawnSnack(){
  const Ar = A; const a = Math.random() * TAU, r = 2.8 + Math.random() * 3.4;
  Ar.snack = { x: Math.cos(a) * r, z: Math.sin(a) * r, t: 7.5 };
  if (Ar.snackMesh) { Ar.snackMesh.visible = true; Ar.snackMesh.position.set(Ar.snack.x, 0.95, Ar.snack.z); }
  addFloat('황금 간식 등장!', Ar.snack.x, 2.0, Ar.snack.z, '#ffe033', false, 1.0);
  try { window.GameAudio && window.GameAudio.gem && window.GameAudio.gem(); } catch (e) {}
}
function spawnPad(){
  const Ar = A; const a = Math.random() * TAU, r = 2.4 + Math.random() * 3.2;
  Ar.pad = { x: Math.cos(a) * r, z: Math.sin(a) * r, t: 8.5, ang: Math.random() * TAU };
  if (Ar.padMesh) { Ar.padMesh.visible = true; Ar.padMesh.position.set(Ar.pad.x, 0, Ar.pad.z); }
  addFloat('돌풍 패드!', Ar.pad.x, 1.8, Ar.pad.z, '#8fd3ff', false, 1.0);
}
function spawnShock(){
  const Ar = A; const a = Math.random() * TAU, r = 1.6 + Math.random() * 4.6;
  Ar.shock = { x: Math.cos(a) * r, z: Math.sin(a) * r, r: 1.75, t: 1.35, fired: false };
  if (Ar.shockMesh) { Ar.shockMesh.visible = true; Ar.shockMesh.position.set(Ar.shock.x, 0.07, Ar.shock.z); }
  addFloat('낙하 충격 링!', Ar.shock.x, 1.6, Ar.shock.z, '#ff6a5a', false, 0.9);
}

/* ================================================================== v163(#44259): 펫 전투(결투장) 승리 연출 1.4초
   우승한 순간 — ① 카메라가 승리 펫(화면 정중앙·줌인)으로 부드럽게 포커스 ② 승리 펫이 점프 + 빙글 한 바퀴 + 기쁨 바운스
   ③ LowPolyVFX 각진 3D 폭죽(별 결정 불티 + 색종이 상자 파편) ④ 팡파르 → 1.4초 뒤 트로피 결과 카드(UI.ARENA_WIN_SEQ_MS).
   결과 카드가 뜬 뒤에도 카메라 프레임(lift)으로 승리 펫이 카드 위 여백에 계속 보인다. */
const ARENA_WIN_SEQ_DUR = 1.4;
function arenaWinnerFighter(){
  const Ar = A;
  if (Ar.playerFighter && !Ar.playerFighter.ko) return Ar.playerFighter;
  const alive = Ar.fighters.filter(f => f.side === 'p' && !f.ko);
  return alive[0] || Ar.playerFighter || null;
}
function arenaLowPoly(){
  try { return (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : null; } catch (e) { return null; }
}
function arenaWinFanfare(){
  /* SfxJuice 팡파르 — 상승 아르페지오(upgrade). 없거나 던져도 무해 no-op.
     (GameAudio.victory/jingleWin 은 finishArena·UI.arenaWinFx 가 이미 호출하므로 중복 재생 0) */
  try {
    const J = (typeof window !== 'undefined') ? window.SfxJuice : null; if (!J) return;
    if (typeof J.play === 'function') J.play('upgrade');
    else if (typeof J.upgrade === 'function') J.upgrade();
  } catch (e) {}
}
function startArenaWinSeq(){
  const Ar = A; if (!Ar.scene) return null;
  const w = arenaWinnerFighter(); if (!w) return null;
  const g = w.pet && w.pet.group;
  const seq = {
    t: 0, dur: ARENA_WIN_SEQ_DUR, winner: w,
    baseRy: g && g.rotation ? g.rotation.y : 0,
    baseScale: 1.15,
    bursts: [0, 0.34, 0.68, 1.02], burstIdx: 0, made: 0, vfx: false, nextCheerAt: 0.58
  };
  Ar.winSeq = seq; Ar.winLift = 0;
  Ar.fighters.forEach(f => { if (f !== w && f.pet && f.pet.group && f.pet.group.scale) f.pet.group.scale.set(1, 1, 1); });
  try {
    const LP = arenaLowPoly();
    if (LP && LP.attach && LP.sparks) { LP.attach(Ar.scene); seq.vfx = true; }
  } catch (e) { seq.vfx = false; }
  arenaWinFanfare();
  return seq;
}
function arenaWinBurst(seq){
  const LP = arenaLowPoly(); if (!LP || !seq || !seq.vfx) return 0;
  const w = seq.winner; if (!w) return 0;
  const i = seq.burstIdx;   /* 회차 인덱스는 updateArenaWinSeq 가 올린다 — LowPolyVFX 가 없어도 while 루프가 반드시 끝난다 */
  const festive = [0xffd45e, 0xff8ad0, 0x8fd3ff, 0x8ce690, 0xffe033, 0xff7ac8];
  let made = 0;
  try {
    if (i % 2 === 0) {
      /* 별 결정 불티 — 승리 펫 위에서 둥글게 터지고 사방으로 흩어진다 */
      made += LP.sparks({ x: w.x, y: 1.35, z: w.z }, { count: i === 0 ? 36 : 22, colors: festive, size: 0.17, power: 1.12, speed: 1.15, life: 1.25, spread: 0.3 }) || 0;
      made += LP.sparks({ x: w.x + (i === 0 ? 1.05 : -1.05), y: 1.75, z: w.z + 0.35 }, { count: 14, colors: festive, size: 0.15, power: 1.0, speed: 1.1, life: 1.1, spread: 0.2 }) || 0;
    } else {
      /* 색종이 조각 — 작은 상자 파편이 중력에 떨어지며 3축 회전 */
      made += LP.debris({ x: w.x, y: 2.05, z: w.z }, { count: 24, colors: festive, size: 0.11, power: 0.8, gravity: 6.5, life: 1.6, spread: 0.75, groundY: 0.02, kind: 'box' }) || 0;
    }
  } catch (e) {}
  seq.made += made;
  return made;
}
/* 승리 펫 포즈 — 0~0.50 첫 점프(+0.06~0.80 빙글 2π) → 0.58~1.06 두 번째 점프 → 1.4초 뒤 기쁨 바운스 반복 */
function arenaWinPose(seq, t){
  const TAU2 = Math.PI * 2; const dur = seq.dur;
  let hop = 0, spin = 0, sc = 1;
  if (t <= dur) {
    if (t < 0.5) hop = Math.sin((t / 0.5) * Math.PI) * 0.62;
    else if (t < 0.58) hop = 0;
    else if (t < 1.06) hop = Math.sin(((t - 0.58) / 0.48) * Math.PI) * 0.36;
    else hop = Math.abs(Math.sin((t - 1.06) * 15)) * 0.14 * Math.max(0, 1 - (t - 1.06) / 0.34);
    if (t > 0.06 && t <= 0.8) { const u = (t - 0.06) / 0.74; spin = (1 - Math.pow(1 - u, 3)) * TAU2; }
    if (t < 0.08) sc = 1 - 0.14 * Math.sin((t / 0.08) * Math.PI);                 /* 웅크리기 */
    else if (t >= 0.44 && t < 0.62) sc = 1 + 0.10 * Math.sin(((t - 0.44) / 0.18) * Math.PI); /* 착지 반동 */
    else sc = 1 + 0.03 * Math.sin(t * 9.5);
  } else {
    const u = t - dur;
    hop = Math.abs(Math.sin(u * 5.2)) * 0.16;
    sc = 1 + 0.03 * Math.sin(u * 10.4);
    spin = Math.sin(u * 2.2) * 0.12;
  }
  return { hop: hop, spin: spin, scale: seq.baseScale * sc };
}
function updateArenaWinSeq(dt){
  const Ar = A; const seq = Ar.winSeq; if (!seq) return;
  seq.t += dt;
  const t = seq.t, w = seq.winner, g = w && w.pet && w.pet.group;
  while (seq.burstIdx < seq.bursts.length && t >= seq.bursts[seq.burstIdx]) { arenaWinBurst(seq); seq.burstIdx++; }
  if (!g) return;
  /* 두 번째 점프(0.58초)부터 cheer 를 다시 틀고, 1.4초 뒤에는 1.1초마다 다시 틀어 결과 카드 뒤에서도 계속 기뻐한다 */
  if (t >= seq.nextCheerAt) { seq.nextCheerAt = t + (t < seq.dur ? 0.62 : 1.1); try { w.pet.setState('cheer', { restart: true }); } catch (e) {} }
  const p = arenaWinPose(seq, t);
  g.position.set(w.x, p.hop, w.z);
  if (g.rotation) { g.rotation.y = seq.baseRy + p.spin; g.rotation.x = 0; g.rotation.z = 0; }
  if (g.scale && g.scale.set) g.scale.set(p.scale, p.scale, p.scale);
}

function finishArena(win, opt){
  opt = opt || {};
  const Ar = A; const g = D.game; const cup = Ar.cup; if (!cup) return;
  if (Ar.state === 'win' || Ar.state === 'lose') return;
  Ar.state = win ? 'win' : 'lose';
  Ar.resultForfeit = !!opt.forfeit;
  Ar.crowdJump = 1.6;
  if (win) {
    const first = !g.trophies[cup.id];
    g.streak = Math.max(0, g.streak || 0) + 1; g.bestStreak = Math.max(g.bestStreak || 0, g.streak);
    const streakMult = Math.min(3, g.streak);
    const rareOdds = Math.min(0.65, 0.10 + 0.15 * streakMult);
    g.trophies[cup.id] = true; g.cupsWon[cup.id] = (g.cupsWon[cup.id] || 0) + 1; g.battlesWon += 1;
    const baseCoins = first ? cup.reward.coins : Math.round(cup.reward.coins * 0.5);
    const coins = Math.round(baseCoins * streakMult);
    const treats = first ? cup.reward.treats : Math.max(1, Math.floor(cup.reward.treats / 2));
    g.coins += coins; g.treats += treats; D.trackDaily('coinsEarned', coins);
    let pet = null;
    if (first && cup.reward.pet && !D.hasPet(cup.reward.pet)) { pet = D.grantPet(cup.reward.pet); }
    let bonusPet = null;
    if (Math.random() < rareOdds) {
      const pool = D.PET_KEYS.filter(k => ['rare', 'legendary'].includes(D.PETS[k].rarity) && !D.hasPet(k) && !(first && cup.reward.pet === k));
      if (pool.length) { const bk = pool[(Math.random() * pool.length) | 0]; const be = D.grantPet(bk); if (be && !be.dup) bonusPet = bk; }
      else g.treats += 1;
    }
    if (first && cup.id === 'bronze') D.advanceStory('battle');
    D.save();
    Ar.result = { win: true, cup: cup.id, first, coins, baseCoins, treats, streakMult, streak: g.streak, rareOdds: +rareOdds.toFixed(2), petKey: pet && !pet.dup ? cup.reward.pet : null, dupPet: !!(pet && pet.dup), bonusPet, storyAdvanced: first && cup.id === 'bronze', trainer: cup.trainer ? cup.trainer.name : '', perfectCount: Ar.perfectCount, dashCount: Ar.dashCount, maxCombo: Ar.maxCombo, fighters: Ar.fighters.map(f => ({ side: f.side, key: f.key, name: f.name, hp: f.hp, maxHp: f.maxHp, ko: f.ko })) };
    /* v87: 보상 코인 팝 · 연승 배지 플로팅 (승리 순간 +코인 → 연승 ×N) */
    try {
      const pf = Ar.playerFighter; const fx0 = pf ? pf.x : 0, fz0 = pf ? pf.z : 0;
      addFloat('+' + coins + ' 코인!', fx0, 2.7, fz0, '#FFD45E', true, 1.35);
      if (g.streak >= 2) setTimeout(() => { try { addFloat('연승 ×' + g.streak + '!', fx0, 3.2, fz0, '#3DE0FF', false, 1.15); } catch (e) {} }, 240);
    } catch (e) {}
    if (WIN_HOOK) { try { WIN_HOOK(Ar.result); } catch (e) {} }
  } else {
    const had = g.streak || 0; g.streak = 0; D.save();
    Ar.result = { win: false, forfeit: !!opt.forfeit, cup: cup.id, streakBroken: had > 0, hadStreak: had, trainer: cup.trainer ? cup.trainer.name : '', perfectCount: Ar.perfectCount, dashCount: Ar.dashCount, maxCombo: Ar.maxCombo, fighters: Ar.fighters.map(f => ({ side: f.side, key: f.key, name: f.name, hp: f.hp, maxHp: f.maxHp, ko: f.ko })) };
    if (LOSE_HOOK) { try { LOSE_HOOK(Ar.result); } catch (e) {} }
  }
  if (win) { try { startArenaWinSeq(); } catch (e) {} }   /* v163: 1.4초 승리 연출 시작(카메라·점프/빙글·3D 폭죽·팡파르) */
  try { window.GameAudio && (win ? window.GameAudio.victory && window.GameAudio.victory() : window.GameAudio.koCall && window.GameAudio.koCall()); } catch (e) {}
  if (!win) { try { window.GameAudio && window.GameAudio.defeat && window.GameAudio.defeat(); } catch (e) {} }
  if (win && Ar.fx) for (let i = 0; i < 10; i++) Ar.fx.burst(rand(-2.6, 2.6), 2.1 + Math.random() * 1.3, rand(-2.6, 2.6), { color: [0xffd45e, 0xff8ad0, 0x8fd3ff, 0x8ce690, 0xffe033][i % 5], count: 20, speed: 3.8, up: 4.6, size: 0.36, lpSize: 0.18, life: 1.3, tex: 'star_01' });
  // 우승 펫 환호 점프 + 하트/별 이모트 / 패배 펫 축 처짐
  if (win) { Ar.fighters.filter(f => f.side === 'p' && !f.ko).forEach(f => { try { f.pet.setState('cheer', { restart: true }); } catch (e) {} if (D.UI && D.UI.emoteAt) { D.UI.emoteAt('heart', f.x, 1.9, f.z, Ar.cam, 1.6); setTimeout(() => { try { D.UI.emoteAt('star', f.x, 1.9, f.z, Ar.cam, 1.6); } catch (e) {} }, 350); } }); }
  else { Ar.fighters.filter(f => f.side === 'p').forEach(f => { try { f.pet.group.scale.set(1.12, 0.78, 1.12); } catch (e) {} if (D.UI && D.UI.emoteAt) D.UI.emoteAt('cloud', f.x, 1.9, f.z, Ar.cam, 1.7); }); Ar.camShake = Math.max(Ar.camShake, 0.5); }
}
let WIN_HOOK = null, LOSE_HOOK = null;
W.onArenaEnd = function(winFn, loseFn){ WIN_HOOK = winFn; LOSE_HOOK = loseFn; };

/* ---- 결투장 업데이트 (직접 조종 · AI · 기믹 · 카운터) ---- */
W.updateArena = function(dt){
  const Ar = A; if (!Ar.scene) return;
  try { renderer.toneMappingExposure = 1.0; } catch (e) {} /* v168(#69682): 1.05 과노출 → 1.0 (본게임 낮 기준과 동일 · 옛색감 제거) */
  Ar.t += dt;
  if (Ar.farClouds) Ar.farClouds.rotation.y = Ar.t * 0.006;
  // 화톳불
  if (Ar.braziers) Ar.braziers.forEach((f, i) => { f.material.opacity = 0.8 + 0.18 * Math.sin(Ar.t * 9 + i * 2); f.scale.setScalar(1.1 + 0.14 * Math.sin(Ar.t * 7 + i)); });
  if (Ar.banners) Ar.banners.forEach((b, i) => { b.m.rotation.z = Math.sin(Ar.t * 2.6 + b.ph) * 0.14; b.m.position.y = b.baseY + Math.sin(Ar.t * 1.8 + b.ph) * 0.05; });
  if (Ar.emblem) Ar.emblem.material.opacity = 0.9 + 0.08 * Math.sin(Ar.t * 2);
  // 카메라 연출 값 감쇠
  Ar.kick = Math.max(0, Ar.kick - dt * 2.4); Ar.camShake = Math.max(0, Ar.camShake - dt * 1.7); Ar.camZoom = Math.max(0, Ar.camZoom - dt * 1.7);
  Ar.flashI = Math.max(0, Ar.flashI - dt * 3.2); Ar.slowmo = Math.max(0, Ar.slowmo - dt);
  Ar.rushCd = Math.max(0, Ar.rushCd - dt); Ar.swapCd = Math.max(0, Ar.swapCd - dt); Ar.dashCd = Math.max(0, Ar.dashCd - dt);
  Ar.hitstop = Math.max(0, Ar.hitstop - dt); Ar.invuln = Math.max(0, Ar.invuln - dt); Ar.comboT = Math.max(0, Ar.comboT - dt);
  Ar.atkAnimT = Math.max(0, (Ar.atkAnimT || 0) - dt); Ar.castT = Math.max(0, (Ar.castT || 0) - dt);
  if (Ar.arenaCam && Ar.arenaCam.touched > 0) Ar.arenaCam.touched = Math.max(0, Ar.arenaCam.touched - dt);
  if (Ar.comboT <= 0) { Ar.combo = 0; Ar.hitCombo = 0; }
  Ar.floats.forEach(f => f.t += dt); for (let i = Ar.floats.length - 1; i >= 0; i--) if (Ar.floats[i].t >= Ar.floats[i].max) Ar.floats.splice(i, 1);

  const vwNow = window.innerWidth, vhNow = window.innerHeight;
  const asp = vwNow / vhNow; const portrait = asp < 0.85;
  // 카메라: VS 인트로 팬 → 전투 추적
  if (Ar.state === 'vs') {
    Ar.vsT -= dt; const u = clamp(1 - Ar.vsT / Ar.vsDur, 0, 1); const a = -0.95 + u * 1.9;
    Ar.cam.fov = portrait ? 52 : 44; Ar.cam.aspect = asp; Ar.cam.updateProjectionMatrix();
    Ar.cam.position.set(Math.sin(a) * (portrait ? 10.5 : 9.2), 2.3 + u * 1.5, Math.cos(a) * (portrait ? 10.5 : 9.2) + 0.5);
    Ar.cam.lookAt(0, 1.0, 0);
    if (Ar.vsT <= 0) { Ar.state = 'fight'; Ar.log.push({ t: Ar.t, event: 'fight' }); try { window.GameAudio && window.GameAudio.annFight && window.GameAudio.annFight(); } catch (e) {} }
  } else {
    const sh = Ar.camShake * 0.6; const pf = Ar.playerFighter;
    const ac = Ar.arenaCam || (Ar.arenaCam = { yaw: 0, pitch: 0.56, dist: 0, touched: 0 });
    const baseDist = (portrait ? 11.4 : 9.8);
    const fighting = Ar.state === 'fight' && pf && !pf.ko;
    /* v163(#44259): 승리 상태 — 카메라가 원래 (0,0) 광장 중앙을 보며 멀어져 승리 펫이 구석/화면 밖으로 밀렸다.
       이제 승리 펫을 포커스(정중앙)로 부드럽게 줌인하고, 결과 카드가 뜨면 화면을 위로 밀어 카드 위 여백에 계속 보이게 한다. */
    const winF = (Ar.state === 'win' && Ar.winSeq && Ar.winSeq.winner) ? Ar.winSeq.winner : null;
    /* v117(#58855): 내 펫만 따라가던 카메라 → 생존 플레이어 + 가장 가까운 생존 적의 중간점(약 0.55/0.45) 추적.
       두 펫 간 거리(pairDist)에 따라 baseDist ~ baseDist*1.48 동적 줌아웃으로 세로 화면에서도 둘 다 프레임 안에. */
    let focusX = 0, focusZ = 0, pairDist = 0, foeN = null;
    if (winF) { focusX = winF.x; focusZ = winF.z; }
    if (fighting) {
      let bestD = 1e9;
      for (let k = 0; k < Ar.fighters.length; k++) { const o = Ar.fighters[k]; if (o.side === 'e' && !o.ko) { const od = Math.hypot(o.x - pf.x, o.z - pf.z); if (od < bestD) { bestD = od; foeN = o; } } }
      if (foeN) { pairDist = bestD; const wp = pairDist > 4.6 ? 0.55 - Math.min(0.05, (pairDist - 4.6) * 0.02) : 0.55; focusX = pf.x * wp + foeN.x * (1 - wp); focusZ = pf.z * wp + foeN.z * (1 - wp); }
      else { focusX = pf.x; focusZ = pf.z; }
    }
    // v9.2: 자유 카메라 (오빗 yaw/pitch + 줌 dist) · 드래그 없으면 부드럽게 기본값 복귀
    if (ac.touched <= 0 && Ar.state === 'fight') { ac.yaw += (0 - ac.yaw) * Math.min(1, dt * 0.9); ac.pitch += (0.56 - ac.pitch) * Math.min(1, dt * 0.9); ac.dist += (0 - ac.dist) * Math.min(1, dt * 0.9); }
    if (ac.fx == null || ac.fz == null) { ac.fx = focusX; ac.fz = focusZ; }
    const fk = 1 - Math.exp(-dt * 6.5); ac.fx += (focusX - ac.fx) * fk; ac.fz += (focusZ - ac.fz) * fk;
    const zoomT = fighting ? clamp((pairDist - 2.2) / 4.6, 0, 1) : 0;
    /* v163: 승리 순간 — 승리 펫에게 0.62배(세로)/0.64배(가로) 거리로 부드럽게 줌인(≈7.1m/6.3m) */
    const winZoom = winF ? (portrait ? 0.62 : 0.64) : 0;
    const dynDist = winF ? (baseDist * winZoom) : clamp(baseDist * (1 + 0.48 * zoomT), baseDist, baseDist * 1.48);
    if (ac.fd == null || ac.fd <= 0) ac.fd = baseDist;
    // 자유 카메라(터치 중)에서는 사용자 줌을 존중, 손 뗀 뒤에는 두 펫 프레이밍 거리로 부드럽게 복귀
    const wantD = (ac.touched > 0 && ac.dist > 0 && !winF) ? ac.dist : dynDist;
    ac.fd += (wantD - ac.fd) * Math.min(1, dt * (winF ? 3.4 : 4.2));
    const cd = clamp(ac.fd - Ar.camZoom * 1.4, 5.2, 20);
    Ar.cam.fov = (portrait ? 60 : 45) - Ar.camZoom * 6; Ar.cam.aspect = asp;
    /* v163: 결과 카드가 뜨면(resultShown) 화면 프레임을 위로 35%(세로)/28%(가로) 밀어 승리 펫이 카드 위 여백에 보이게 — 카메라 각도는 그대로 */
    const liftTarget = (winF && Ar.resultShown) ? (portrait ? 0.35 : 0.28) : 0;
    Ar.winLift = (Ar.winLift || 0) + ((liftTarget - (Ar.winLift || 0)) * Math.min(1, dt * 6));
    try {
      if (winF && Ar.winLift > 0.004) Ar.cam.setViewOffset(vwNow, vhNow, 0, Ar.winLift * vhNow, vwNow, vhNow);
      else if (Ar.cam.view && Ar.cam.view.enabled) Ar.cam.clearViewOffset();
    } catch (e) {}
    if (!winF && Ar.winLift) Ar.winLift = 0;
    Ar.cam.updateProjectionMatrix();
    const bx = Math.sin(Ar.t * 37) * sh * 0.4 + Ar.kick * Ar.kickDir * 0.25, by = Math.cos(Ar.t * 41) * sh * 0.3;
    const placeCam = (d) => {
      Ar.cam.position.x = ac.fx + Math.sin(ac.yaw) * d * 0.55 + bx;
      Ar.cam.position.y = Math.max(1.6, 0.9 + Math.sin(ac.pitch) * d - 0.2) + by - Ar.camZoom * 0.2;
      Ar.cam.position.z = Math.cos(ac.yaw) * Math.cos(ac.pitch) * d + ac.fz;
      Ar.cam.lookAt(ac.fx, 0.95, ac.fz);
      Ar.cam.updateMatrixWorld(true);
    };
    let camD = cd; let camFov = Ar.cam.fov;
    placeCam(camD);
    if (fighting && foeN) {
      /* v117(#58855): 두 펫이 화면 밖으로 잘리면 거리(→끝까지 가면 화각)만 늘려 맞춘다 — 세로 화면에서도 둘 다 프레임 안 */
      if (!_arProjV) _arProjV = new THREE.Vector3();
      for (let it = 0; it < 3; it++) {
        let need = 1;
        const pts = [[pf.x, 0.15, pf.z], [pf.x, 1.45, pf.z], [foeN.x, 0.15, foeN.z], [foeN.x, 1.45, foeN.z]];
        for (let q = 0; q < 4; q++) { const p = pts[q]; _arProjV.set(p[0], p[1], p[2]).project(Ar.cam); const m = Math.max(Math.abs(_arProjV.x), Math.abs(_arProjV.y)) / 0.86; if (m > need) need = m; }
        if (need <= 1.01) break;
        if (camD < 20) { camD = Math.min(20, camD * need); placeCam(camD); }
        else { camFov = Math.min(74, 2 * Math.atan(Math.tan(camFov * Math.PI / 360) * need) * 180 / Math.PI); Ar.cam.fov = camFov; Ar.cam.updateProjectionMatrix(); placeCam(camD); }
      }
      /* 넓힌 화각은 다음 프레임 FOV 식에서 다시 기본값부터 계산되므로 상태로만 기록 */
      Ar._camFitFov = camFov;
      /* 거리 보정은 즉시(늘릴 때)·천천히(되돌릴 때) — 두 펫이 잘리지 않으면서 급격한 줌 팝 없음 */
      if (ac.fitD == null || camD > ac.fitD) ac.fitD = camD;
      else ac.fitD += (camD - ac.fitD) * Math.min(1, dt * 2.2);
      if (Math.abs(ac.fitD - camD) > 0.01) placeCam(ac.fitD);
    } else { Ar._camFitFov = 0; ac.fitD = null; }
  }

  // VS 등대기 모션 · v163 승리 연출(1.4초 점프·빙글·바운스)
  if (Ar.state === 'vs' || Ar.state === 'win' || Ar.state === 'lose') {
    const _winSeq = (Ar.state === 'win' && Ar.winSeq) ? Ar.winSeq : null;
    if (_winSeq) updateArenaWinSeq(dt);
    for (let i = 0; i < Ar.fighters.length; i++) {
      const f = Ar.fighters[i]; if (f.ko) continue;
      if (!(_winSeq && f === _winSeq.winner)) f.pet.group.position.set(f.x, Math.abs(Math.sin(Ar.t * 3 + f.hopPh)) * 0.1, f.z);
      f.pet.update(dt); W.spinPetDecor(f.pet, Ar.t + i);
    }
    W.updateArenaCrowd(dt); W.tickShadow(Ar.sun, dt); if (Ar.fx) Ar.fx.update(dt);
    return;
  }
  if (Ar.state !== 'fight') { W.tickShadow(Ar.sun, dt); if (Ar.fx) Ar.fx.update(dt); return; }

  // 슬로우모/힛스톱
  if (Ar.hitstop > 0) { W.updateArenaCrowd(dt); W.tickShadow(Ar.sun, dt); if (Ar.fx) Ar.fx.update(dt); return; }
  const sim = Ar.slowmo > 0 ? dt * 0.35 : dt;

  /* ---------- 기믹 스폰 ---------- */
  Ar.gimmickT -= sim;
  if (Ar.gimmickT <= 0) {
    Ar.gimmickT = Ar.cup && Ar.cup.id !== 'bronze' ? 4.6 + Math.random() * 2.2 : 6.0 + Math.random() * 2.4;
    Ar.gimmickIdx++;
    const high = Ar.cup && Ar.cup.id !== 'bronze';
    if (Ar.snack == null && Ar.pad == null && high && Ar.shock == null && Ar.gimmickIdx % 3 === 0) spawnShock();
    else if (Ar.snack == null && Ar.gimmickIdx % 2 === 1) spawnSnack();
    else if (Ar.pad == null && Ar.shock == null && high) spawnPad();
    else if (Ar.snack == null) spawnSnack();
  }
  // 황금 간식
  if (Ar.snack) {
    Ar.snack.t -= sim; if (Ar.snackMesh) { Ar.snackMesh.position.y = 0.95 + Math.sin(Ar.t * 4) * 0.14; Ar.snackMesh.rotation.y = Ar.t * 2.2; }
    if (Ar.snack.t <= 0) { Ar.snack = null; if (Ar.snackMesh) Ar.snackMesh.visible = false; }
    else {
      for (const f of Ar.fighters) {
        if (f.ko) continue;
        if (Math.hypot(f.x - Ar.snack.x, f.z - Ar.snack.z) < 0.85) {
          if (f.side === 'p') { f.hp = Math.min(f.maxHp, f.hp + Math.ceil(f.maxHp * 0.12)); if (f.isPlayer) Ar.rushCd = 0; addFloat('황금 간식! 필살기 충전!', f.x, 2.1, f.z, '#ffe033', true, 1.1); }
          else { f.hp = Math.min(f.maxHp, f.hp + Math.ceil(f.maxHp * 0.12)); addFloat('앗! 뺏겼다', f.x, 2.0, f.z, '#ffb0a0', false, 0.9); }
          if (Ar.fx) { Ar.fx.burst(Ar.snack.x, 1.0, Ar.snack.z, { color: 0xffd45e, count: 22, speed: 3.0, up: 2.8, size: 0.32, life: 0.8, tex: 'circle_03' }); Ar.fx.ring(Ar.snack.x, Ar.snack.z, { color: 0xffd45e, r0: 0.3, r1: 2.4, life: 0.5 }); }
          try { window.GameAudio && window.GameAudio.coin && window.GameAudio.coin(); } catch (e) {}
          Ar.snack = null; if (Ar.snackMesh) Ar.snackMesh.visible = false; break;
        }
      }
    }
  }
  // 돌풍 패드
  if (Ar.pad) {
    Ar.pad.t -= sim; Ar.pad.ang += sim * 3.2; if (Ar.padRing) Ar.padRing.rotation.z = Ar.pad.ang;
    if (Ar.pad.t <= 0) { Ar.pad = null; if (Ar.padMesh) Ar.padMesh.visible = false; }
    else {
      const ang = Ar.pad.ang; const sx = Math.cos(ang + 1.57), sz = Math.sin(ang + 1.57);
      for (const f of Ar.fighters) {
        if (f.ko || f.bumpT > 0) continue;
        if (Math.hypot(f.x - Ar.pad.x, f.z - Ar.pad.z) < 1.15) {
          f.bumpT = 0.36; f.bumpVX = sx * 14; f.bumpVZ = sz * 14;
          addFloat('휘리릭!', f.x, 1.9, f.z, '#8fd3ff', false, 0.7);
          if (Ar.fx) Ar.fx.burst(f.x, 0.5, f.z, { color: 0x8fd3ff, count: 8, speed: 2.2, up: 1.4, size: 0.26, life: 0.4, tex: 'twirl_01' });
          try { window.GameAudio && window.GameAudio.whoosh && window.GameAudio.whoosh(1); } catch (e) {}
        }
      }
    }
  }
  // 낙하 충격 링 (실버+)
  if (Ar.shock) {
    const s = Ar.shock; s.t -= sim; const u = clamp(1 - s.t / 1.35, 0, 1);
    if (Ar.shockMesh) { Ar.shockMesh.material.opacity = 0.35 + 0.45 * u; Ar.shockMesh.scale.setScalar(0.55 + 0.55 * u); }
    if (s.t <= 0) {
      if (Ar.fx) { Ar.fx.ring(s.x, s.z, { color: 0xff6a5a, r0: 0.4, r1: s.r * 2.0, life: 0.5 }); Ar.fx.burst(s.x, 0.4, s.z, { color: 0xff9a6a, count: 16, speed: 3.0, up: 2.2, size: 0.3, life: 0.6, tex: 'smoke_03' }); }
      for (const f of Ar.fighters) {
        if (f.ko || f.bumpT > 0) continue;
        if (Math.hypot(f.x - s.x, f.z - s.z) < s.r) {
          if (f.isPlayer) damagePlayer(12 + Math.round(Ar.cup ? Ar.cup.reward.coins * 0.02 : 0) + 6, { x: s.x, z: s.z }, { source: 'shock' });
          else { f.hp = Math.max(0, f.hp - 10); f.flashT = 0.16; f.pet.setState('hurt'); bumpEnemy(f, s.x, s.z, 9); addFloat('-10', f.x, 1.7, f.z, '#ff9a6a', false); if (f.hp <= 0) killFighter(f); }
        }
      }
      Ar.shock = null; if (Ar.shockMesh) Ar.shockMesh.visible = false;
      Ar.camShake = Math.max(Ar.camShake, 0.35);
      try { window.GameAudio && window.GameAudio.thud && window.GameAudio.thud(); } catch (e) {}
    }
  }

  /* ---------- 파이터 업데이트 ---------- */
  const playerAttacking = Ar.playerFighter && !Ar.playerFighter.ko && Ar.playerFighter.side === 'p';
  for (let i = 0; i < Ar.fighters.length; i++) {
    const f = Ar.fighters[i];
    // 넉백/돌풍
    if (f.knockV > 0.05) { f.x += f.knockX * f.knockV * sim; f.z += f.knockZ * f.knockV * sim; f.knockV *= Math.pow(0.02, sim); }
    if (f.bumpT > 0) { f.bumpT -= sim; f.x += f.bumpVX * sim; f.z += f.bumpVZ * sim; f.bumpVX *= Math.pow(0.05, sim); f.bumpVZ *= Math.pow(0.05, sim); arClamp(f); }
    if (f.flashT > 0) { f.flashT -= sim; const on = f.flashT > 0; for (let m = 0; m < f.pet.mats.length; m++) { const mm = f.pet.mats[m]; if (mm.emissive) { if (on) { mm.emissive.setHex(0xffffff); mm.emissiveIntensity = 1.0; } else { mm.emissive.setHex(0x000000); mm.emissiveIntensity = 0; } } } }
    if (f.ko) {
      f.stateT -= sim; const u = clamp(1 - f.stateT / 0.9, 0, 1);
      f.pet.group.rotation.z = u * Math.PI * 0.6 * (f.side === 'p' ? 1 : -1); f.pet.group.position.y = Math.max(0, Math.sin(u * Math.PI) * 0.75);
      f.pet.group.position.x = f.x; f.pet.group.position.z = f.z;
      const sh2 = Math.max(0.001, 1 - Math.max(0, (u - 0.55) / 0.45)); f.pet.group.scale.set(sh2, sh2, sh2);
      f.pet.update(sim); continue;
    }
    // 플레이어 직접 조종
    if (f.isPlayer) {
      if (Ar.dashT > 0) {
        Ar.dashT -= sim; f.x += Ar.dashVX * sim; f.z += Ar.dashVZ * sim; f.dashT = Ar.dashT; f.invuln = Ar.invuln;
        f.pet.group.rotation.y = Math.atan2(Ar.dashVX, Ar.dashVZ);
        if (Ar.dashT <= 0) { arClamp(f); }
      } else {
        let ix = Ar.input.x, iz = Ar.input.z; const mag = Math.hypot(ix, iz); if (mag > 1) { ix /= mag; iz /= mag; }
        const spd = 5.4 * f.spd;
        // v9.5 (#39760): 아레나 카메라 yaw 보정 — 화면 위쪽 입력은 언제나 '화면 안쪽(전방)'으로
        const _ay = (Ar.arenaCam && Ar.arenaCam.yaw) || 0, _acy = Math.cos(_ay), _asy = Math.sin(_ay); const wx = ix * _acy + iz * _asy, wz = -ix * _asy + iz * _acy;
        if (mag > 0.08) { f.x += wx * spd * sim; f.z += wz * spd * sim; f.pet.group.rotation.y = Math.atan2(wx, wz); arClamp(f); f.pet.setState('run'); f.pet.play('run', { timeScale: 1.15 }); f.moving = true; }
        else { f.moving = false; if (f.pet.state === 'run') f.pet.setState('idle'); }
      }
      // v9.2: 플레이어 자동 공격 제거 — 오른쪽 '공격!' 버튼으로 직접 콤보를 넣는다 (게이지 충전)
      const hop = f.moving ? Math.abs(Math.sin(Ar.t * 11)) * 0.14 : Math.abs(Math.sin(Ar.t * 3.2 + f.hopPh)) * 0.06;
      f.pet.group.position.set(f.x, hop, f.z);
      f.pet.group.rotation.x = f.flashT > 0 ? Math.sin(f.flashT * 46) * 0.16 : (f.flashT > 0 ? 0 : f.pet.group.rotation.x * Math.max(0, 1 - sim * 12));
      // 공격/기술 순간 스쿼시&스트레치 · 캐스트 도약
      const atkSq = Ar.atkAnimT > 0 ? Math.sin(clamp(Ar.atkAnimT / 0.24, 0, 1) * Math.PI) : 0;
      let scx = 1 + atkSq * 0.22, scy = 1 - atkSq * 0.18, scz = 1 + atkSq * 0.16; let castY = 0;
      if (Ar.castT > 0) { const cu = clamp(Ar.castT / 0.55, 0, 1); castY = Math.sin(cu * Math.PI) * (Ar.castType === 'rock' ? 1.25 : 0.45); scx *= 1 + Math.sin(cu * Math.PI) * 0.2; scy *= 1 + Math.sin(cu * Math.PI) * 0.12; scz *= 1 + Math.sin(cu * Math.PI) * 0.2; }
      if (f.flashT > 0) { scx *= 0.92; scy *= 0.9; }
      f.pet.group.scale.set(scx, scy, scz); if (castY) f.pet.group.position.y = hop + castY;
      f.pet.update(sim); W.spinPetDecor(f.pet, Ar.t + i);
      continue;
    }
    // ---- AI 파이터 ----
    if (f.state === 'stun') { f.stunT -= sim; f.pet.group.rotation.z = Math.sin(Ar.t * 22) * 0.08; f.pet.group.position.set(f.x, Math.abs(Math.sin(Ar.t * 3 + f.hopPh)) * 0.06, f.z); if (f.stunT <= 0) { f.state = 'idle'; f.cd = 0.5; f.pet.group.rotation.z = 0; } f.pet.update(sim); continue; }
    if (f.state === 'telegraph') {
      f.tele.t -= sim; f.pet.group.rotation.y = f.tele.dir ? Math.atan2(f.tele.dir.x, f.tele.dir.z) + Math.PI : Math.atan2((Ar.playerFighter ? Ar.playerFighter.x : 0) - f.x, (Ar.playerFighter ? Ar.playerFighter.z : 0) - f.z);
      f.pet.group.position.set(f.x, Math.abs(Math.sin(Ar.t * 22 + f.hopPh)) * 0.14 + 0.12, f.z);
      f.pet.group.scale.set(1.08 + 0.06 * Math.sin(Ar.t * 26), 0.92, 1.08);
      if (f.tele.t <= 0) {
        if (f.tele.type === 'line') { f.state = 'charging'; f.chargeLeft = (f.tele.dir && f.tele.dir.len) || 3.6; f.chargeHit = false; f.chargeDir = f.tele.dir; f.pet.setState('attack', { restart: true }); } /* v117(#58855): tele.len 부재(undefined→NaN)로 돌진이 영원히 안 끝나던 버그 수정 — 실제 돌진 거리 tele.dir.len 사용 */
        else { // ring 폭발
          if (Ar.fx) { Ar.fx.ring(f.tele.x, f.tele.z, { color: 0xff4a3a, r0: 0.4, r1: f.tele.r * 2, life: 0.45 }); Ar.fx.burst(f.tele.x, 0.5, f.tele.z, { color: 0xff8a6a, count: 14, speed: 2.8, up: 2.0, size: 0.3, life: 0.55, tex: 'smoke_03' }); }
          const pf = Ar.playerFighter; if (pf && !pf.ko && Math.hypot(pf.x - f.tele.x, pf.z - f.tele.z) < f.tele.r) damagePlayer(Math.round(f.atk * 1.25), f, { source: 'ring' });
          Ar.camShake = Math.max(Ar.camShake, 0.3);
          try { window.GameAudio && window.GameAudio.thud && window.GameAudio.thud(); } catch (e) {}
          f.state = 'idle'; f.cd = 0.9; f.tele = null; f.teleCd = 3.8 + Math.random() * 2.4; f.pet.group.scale.set(1, 1, 1);
        }
      }
      f.pet.update(sim); W.spinPetDecor(f.pet, Ar.t + i); continue;
    }
    if (f.state === 'charging') {
      const step = 17 * sim; const d = f.chargeDir; f.x += d.x * step; f.z += d.z * step; f.chargeLeft -= step;
      f.pet.group.position.set(f.x, Math.abs(Math.sin(Ar.t * 24)) * 0.16, f.z); f.pet.group.rotation.y = Math.atan2(d.x, d.z);
      if (Ar.fx && Math.random() < sim * 30) Ar.fx.burst(f.x, 0.4, f.z, { color: 0xffa07a, count: 2, speed: 1.2, up: 1.0, size: 0.24, life: 0.35, tex: 'smoke_03' });
      const pf = Ar.playerFighter;
      if (pf && !pf.ko && !f.chargeHit) {
        // 선분 근접 판정
        const l2 = d.len || 1; const px = pf.x - f.x, pz = pf.z - f.z; const along = px * d.x + pz * d.z; const perp = Math.abs(px * d.z - pz * d.x);
        if (perp < 0.95 && along > -1.4 && along < 1.4) { f.chargeHit = true; if (damagePlayer(Math.round(f.atk * 1.35), f, { source: 'charge' }) > 0) { pf.x += d.x * 1.4; pf.z += d.z * 1.4; arClamp(pf); } }
      }
      arClamp(f);
      const rc = Math.hypot(f.x, f.z);
      /* v117(#58855): 돌진이 경계(AR_R=8.2) 근처에 닿으면 그 자리에서 즉시 끝내고 중심+플레이어 방향으로 미끄러져 나와 구석 체류 0 */
      if (rc > AR_R_SAFE - 1.2) {
        const pf2 = Ar.playerFighter; const pdx = pf2 && !pf2.ko ? pf2.x - f.x : -f.x, pdz = pf2 && !pf2.ko ? pf2.z - f.z : -f.z; const pl = Math.hypot(pdx, pdz) || 1;
        const ex = (-f.x / rc) * 0.65 + (pdx / pl) * 0.35, ez = (-f.z / rc) * 0.65 + (pdz / pl) * 0.35; const el = Math.hypot(ex, ez) || 1;
        f.x += ex / el * 1.1; f.z += ez / el * 1.1; arClamp(f);
        f.pet.group.position.set(f.x, 0.05, f.z);
      }
      if (f.chargeLeft <= 0 || rc > AR_R - 1.6) { f.state = 'idle'; f.cd = 1.1; f.tele = null; f.teleCd = 3.6 + Math.random() * 2.2; f.pet.group.scale.set(1, 1, 1); }
      f.pet.update(sim); W.spinPetDecor(f.pet, Ar.t + i); continue;
    }
    if (f.state === 'return') {
      f.stateT -= sim; const u = clamp(1 - f.stateT / 0.25, 0, 1);
      /* v117(#58855): `homeX/hz` 대신 `retTo`(플레이어 반대편 적정 거리·중심)로 복귀 */
      const rt = f.retTo || { x: f.homeX, z: f.hz };
      f.x = lerp(f.lungeTo.x, rt.x, u); f.z = lerp(f.lungeTo.z, rt.z, u); arClamp(f);
      f.pet.group.position.set(f.x, Math.abs(Math.sin(u * Math.PI)) * 0.28, f.z);
      f.pet.group.rotation.x = -0.22 * (1 - u); f.pet.group.scale.set(1, 1, 1);
      if (f.stateT <= 0) { f.state = 'idle'; f.cd = 1.15 / f.spd; f.pet.group.rotation.x = 0; }
      f.pet.update(sim); continue;
    }
    if (f.state === 'windup') {
      f.stateT -= sim; const w = clamp(1 - f.stateT / 0.26, 0, 1); const sq = Math.sin(w * Math.PI * 0.5);
      f.pet.group.position.set(f.x - (f.side === 'p' ? -1 : 1) * 0.12 * sq, Math.abs(Math.sin(w * Math.PI)) * 0.14, f.z);
      f.pet.group.rotation.x = -0.55 * sq; f.pet.group.rotation.z = 0.12 * sq * (f.side === 'p' ? 1 : -1);
      f.pet.group.scale.set(1 + 0.14 * sq, 1 - 0.24 * sq, 1 + 0.10 * sq);
      if (f.stateT <= 0) {
        f.target = f.target || fighterTarget(f);
        if (f.target && !f.target.ko) {
          f.lungeFrom = { x: f.x, z: f.z };
          const tx = f.target.x, tz = f.target.z; const l = Math.hypot(tx - f.x, tz - f.z) || 1; const reach = Math.min(l, 2.6);
          f.lungeTo = { x: f.x + (tx - f.x) / l * (reach - 0.75), z: f.z + (tz - f.z) / l * (reach - 0.75) };
          f.state = 'lunge'; f.stateT = 0.17; f.pet.setState('attack', { restart: true });
        } else { f.state = 'idle'; f.cd = 0.4; f.pet.group.scale.set(1, 1, 1); f.pet.group.rotation.x = 0; f.pet.group.rotation.z = 0; }
      }
      f.pet.update(sim); continue;
    }
    if (f.state === 'lunge') {
      f.stateT -= sim; const u = clamp(1 - f.stateT / 0.17, 0, 1);
      f.x = lerp(f.lungeFrom.x, f.lungeTo.x, u); f.z = lerp(f.lungeFrom.z, f.lungeTo.z, u);
      f.pet.group.position.set(f.x, Math.abs(Math.sin(u * Math.PI)) * 0.46, f.z);
      f.pet.group.rotation.x = 0.65 * Math.sin(u * Math.PI) + 0.2; f.pet.group.rotation.z = 0; f.pet.group.scale.set(1.10, 0.94, 1.16);
      if (f.stateT <= 0) {
        const tg = f.target;
        if (tg && !tg.ko && Math.hypot(tg.x - f.x, tg.z - f.z) < 1.7) doHit(f, tg, f.dmgMul, {});
        f.dmgMul = 1; f.pet.group.rotation.x = 0; f.pet.group.scale.set(1, 1, 1);
        /* v117(#58855): 복귀는 먼 home 이 아니라 플레이어 반대편 적정 거리(3m) 또는 경기장 중심 → 다시 활발히 교전 */
        if (f.side === 'e') { const tg3 = fighterTarget(f); f.retTo = tg3 ? enemyRetreatPoint(f, tg3) : { x: 0, z: 0 }; f.teleCd -= 1.2; }
        else f.retTo = { x: f.homeX, z: f.hz };
        f.state = 'return'; f.stateT = 0.25; f.target = null;
      }
      f.pet.update(sim); continue;
    }
    // idle AI
    f.cd -= sim;
    const tgtG = fighterTarget(f);
    // 황금 간식 경쟁 (모두 달려든다!)
    if (Ar.snack) {
      const sdx = Ar.snack.x - f.x, sdz = Ar.snack.z - f.z, sl = Math.hypot(sdx, sdz);
      if (sl > 0.2) { const sp = 3.4 * f.spd * sim; f.x += sdx / sl * sp; f.z += sdz / sl * sp; f.pet.group.rotation.y = Math.atan2(sdx, sdz); f.pet.setState('run'); f.pet.play('run', { timeScale: 1.1 }); f.pet.group.position.set(f.x, Math.abs(Math.sin(Ar.t * 9 + f.hopPh)) * 0.14, f.z); f.pet.update(sim); arClamp(f); continue; }
    }
    // 적 텔레그래프 시작
    if (f.side === 'e' && tgtG && tgtG.isPlayer) {
      f.teleCd -= sim;
      if (f.teleCd <= 0 && Math.hypot(tgtG.x - f.x, tgtG.z - f.z) < 7.2) {
        const dist = Math.hypot(tgtG.x - f.x, tgtG.z - f.z) || 1; const dx = (tgtG.x - f.x) / dist, dz = (tgtG.z - f.z) / dist;
        const useLine = Math.random() < 0.55;
        if (useLine) { f.tele = { type: 'line', x: f.x, z: f.z, dir: { x: dx, z: dz, len: Math.max(3.6, dist + 1.8) }, t: 0.95, max: 0.95, r: 0 }; }
        else { f.tele = { type: 'ring', x: tgtG.x, z: tgtG.z, dir: null, t: 1.0, max: 1.0, r: 1.95 }; }
        f.state = 'telegraph'; f.teleT = 0.95;
        if (Ar.fx) { Ar.fx.ring(f.x, f.z, { color: 0xff4a3a, r0: 0.3, r1: 1.4, life: 0.3 }); }
        addFloat('!', f.x, 2.35, f.z, '#ff4a3a', true, 1.0);
        try { window.GameAudio && window.GameAudio.telegraph && window.GameAudio.telegraph(); } catch (e) {}
        f.pet.update(sim); continue;
      }
    }
    // v117(#58855): 적 AI — 제자리 home 복귀 폐지. 플레이어와 적정 교전 거리(2.3~3.8m) 유지 · 선회 · 구석 탈출
    if (f.side === 'e' && tgtG) {
      const dx = tgtG.x - f.x, dz = tgtG.z - f.z, d = Math.hypot(dx, dz) || 1;
      const rr = Math.hypot(f.x, f.z);
      let mvx = 0, mvz = 0, msp = 0;
      if (rr > AR_R_SAFE - 1.2) {
        // 경계·구석: 즉시 중심 + 플레이어 쪽으로 빠져나온다 (구석 체류 0)
        mvx = (-f.x / rr) * 0.7 + (dx / d) * 0.3; mvz = (-f.z / rr) * 0.7 + (dz / d) * 0.3; msp = 4.8 * f.spd;
      } else if (d > 3.8) {
        mvx = dx / d; mvz = dz / d; msp = (d > 6 ? 5.0 : 4.3) * f.spd;
      } else if (d < 2.3) {
        // 너무 가까우면 물러남 — 경계 근처에선 벽으로 밀려나지 않고 안쪽으로 미끄러지며 선회
        if (rr > AR_R_SAFE - 2.4) {
          const bx = -f.x / rr, bz = -f.z / rr; const sdir = f.strafeDir || 1;
          mvx = (-dz / d) * sdir * 0.5 + bx * 0.65 + (-dx / d) * 0.2; mvz = (dx / d) * sdir * 0.5 + bz * 0.65 + (-dz / d) * 0.2;
        } else { mvx = -dx / d; mvz = -dz / d; }
        msp = 2.9 * f.spd;
      } else {
        // 사거리 유지 — 플레이어 주변을 방향을 바꿔가며 선회
        if (!f.strafeDir) f.strafeDir = Math.random() < 0.5 ? -1 : 1;
        f.strafeT = (f.strafeT || 0) - sim;
        if (f.strafeT <= 0) { f.strafeT = 1.5 + Math.random() * 1.7; if (Math.random() < 0.4) f.strafeDir = -f.strafeDir; }
        const pull = (d - 3.05) * 0.45 / d;
        mvx = (-dz / d) * f.strafeDir + dx * pull; mvz = (dx / d) * f.strafeDir + dz * pull; msp = 2.6 * f.spd;
      }
      const ml = Math.hypot(mvx, mvz) || 1; mvx /= ml; mvz /= ml;
      f.x += mvx * msp * sim; f.z += mvz * msp * sim; arClamp(f);
      f.pet.setState('run'); f.pet.play('run', { timeScale: 1.1 });
      f.pet.group.position.set(f.x, Math.abs(Math.sin(Ar.t * 9 + f.hopPh)) * 0.14, f.z);
      f.pet.group.rotation.x = f.flashT > 0 ? Math.sin(f.flashT * 46) * 0.18 : 0; f.pet.group.scale.set(1, 1, 1);
      let ddE = Math.atan2(dx, dz) - f.pet.group.rotation.y; while (ddE > Math.PI) ddE -= TAU; while (ddE < -Math.PI) ddE += TAU; f.pet.group.rotation.y += ddE * Math.min(1, sim * 10);
      // 근접 사거리에서만 일반 공격 (돌진·링 텔레그래프는 위에서 별도 시작)
      if (f.cd <= 0 && d < 3.6) { f.target = tgtG; f.state = 'windup'; f.stateT = 0.26; f.pet.setState('attack', { restart: true }); }
      else if (f.cd <= 0) f.cd = 0.15;
      f.pet.update(sim); W.spinPetDecor(f.pet, Ar.t + i);
      continue;
    }
    // 아군 AI + 기본 복귀
    f.x = lerp(f.x, f.homeX, Math.min(1, sim * 3)); f.z = lerp(f.z, f.hz, Math.min(1, sim * 3));
    f.pet.group.position.set(f.x, Math.abs(Math.sin(Ar.t * 3.4 + f.hopPh)) * 0.08, f.z);
    f.pet.group.rotation.x = f.flashT > 0 ? Math.sin(f.flashT * 46) * 0.18 : 0; f.pet.group.scale.set(1, 1, 1);
    if (tgtG) { let dd = Math.atan2(tgtG.x - f.x, tgtG.z - f.z) - f.pet.group.rotation.y; while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU; f.pet.group.rotation.y += dd * Math.min(1, sim * 8); }
    if (f.side === 'p' && !f.isPlayer && tgtG) {
      // 아군 AI: 가까이 붙어서 자동 공격
      const d = Math.hypot(tgtG.x - f.x, tgtG.z - f.z);
      if (d > 2.0) { const sp = 3.5 * f.spd * sim; f.x += (tgtG.x - f.x) / d * sp; f.z += (tgtG.z - f.z) / d * sp; f.pet.setState('run'); f.pet.play('run', { timeScale: 1.05 }); }
      else if (f.cd <= 0 && f.state === 'idle') { f.target = tgtG; f.state = 'windup'; f.stateT = 0.24; f.pet.setState('attack', { restart: true }); }
      arClamp(f);
    } else if (f.cd <= 0 && f.side === 'e') { f.cd = 0.3; }
    if (f.pet.state !== 'attack' && f.pet.state !== 'run') f.pet.setState('idle');
    f.pet.update(sim); W.spinPetDecor(f.pet, Ar.t + i);
  }
  // 승패 판정
  const pAlive = Ar.fighters.some(f => f.side === 'p' && !f.ko);
  const eAlive = Ar.fighters.some(f => f.side === 'e' && !f.ko);
  if (!eAlive && pAlive) { Ar.winT += dt; if (Ar.winT > 0.85) finishArena(true); }
  else if (!pAlive) { Ar.loseT += dt; if (Ar.loseT > 0.85) finishArena(false); }
  // KO 반짝 먼지
  for (let i = 0; i < Ar.sparkleDust.length; i++) { const s = Ar.sparkleDust[i]; s.sp.material.opacity = 0.55 + 0.35 * Math.sin(Ar.t * 4 + s.ph); s.sp.scale.setScalar(0.26 + 0.08 * Math.sin(Ar.t * 5 + s.ph)); }
  try { (Ar.fighters || []).forEach(arClamp); if (Ar.playerFighter) arClamp(Ar.playerFighter); } catch (e) {}
  W.updateArenaCrowd(dt); W.tickShadow(Ar.sun, dt); if (Ar.fx) Ar.fx.update(sim);
};

/* 결투장 정리 */
W.arenaClear = function(){
  const Ar = A;
  clearArenaFighters();
  Ar.state = 'idle'; Ar.cup = null; Ar.result = null; Ar.log = []; Ar.floats = [];
  try { if (window.GameAudio && window.GameAudio.setMood) window.GameAudio.setMood('day'); } catch (e) {}
};

/* 결투장 상태 스냅샷 (검증용) */
W.arenaState = function(){
  const Ar = A; const pf = Ar.playerFighter;
  return {
    state: Ar.state, cup: Ar.cup ? Ar.cup.id : null, mode: Ar.mode,
    roundText: Ar.cup ? ('ROUND ' + Ar.round + ' · ' + Ar.cup.ko) : '',
    fighters: Ar.fighters.map(f => ({ side: f.side, key: f.key, name: f.name, lvl: f.lvl, hp: f.hp, maxHp: f.maxHp, ko: f.ko, state: f.state, x: +f.x.toFixed(2), z: +f.z.toFixed(2), isPlayer: !!f.isPlayer, tele: f.tele ? f.tele.type : null, elem: f.elem, petState: f.pet.state })),
    player: pf ? { key: pf.key, x: +pf.x.toFixed(2), z: +pf.z.toFixed(2), hp: pf.hp, maxHp: pf.maxHp, invuln: +Ar.invuln.toFixed(2), dashCd: +Ar.dashCd.toFixed(2) } : null,
    rushCd: +Ar.rushCd.toFixed(2), swapCd: +Ar.swapCd.toFixed(2), dashCd: +Ar.dashCd.toFixed(2), heals: Ar.heals, bench: Ar.bench.length,
    dashT: +Ar.dashT.toFixed(2), invuln: +Ar.invuln.toFixed(2),
    gimmicks: { snack: Ar.snack ? { x: +Ar.snack.x.toFixed(1), z: +Ar.snack.z.toFixed(1), t: +Ar.snack.t.toFixed(1) } : null, pad: Ar.pad ? { x: +Ar.pad.x.toFixed(1), z: +Ar.pad.z.toFixed(1), t: +Ar.pad.t.toFixed(1) } : null, shock: Ar.shock ? { x: +Ar.shock.x.toFixed(1), z: +Ar.shock.z.toFixed(1), t: +Ar.shock.t.toFixed(2) } : null },
    telegraphs: Ar.fighters.filter(f => f.side === 'e' && f.state === 'telegraph').map(f => ({ key: f.key, type: f.tele ? f.tele.type : null, x: +f.x.toFixed(1), z: +f.z.toFixed(1), t: +(f.tele ? f.tele.t : 0).toFixed(2), ring: f.tele && f.tele.type === 'ring' ? { x: +f.tele.x.toFixed(1), z: +f.tele.z.toFixed(1), r: f.tele.r } : null })),
    floats: Ar.floats.map(f => ({ text: f.text, big: f.big, color: f.color, x: +f.x.toFixed(1), z: +f.z.toFixed(1), t: +f.t.toFixed(2) })),
    perfectCount: Ar.perfectCount, dashCount: Ar.dashCount, combo: Ar.combo, maxCombo: Ar.maxCombo, crowdJump: +Ar.crowdJump.toFixed(2), crowdCount: Ar.crowdData.length,
    result: Ar.result, log: Ar.log.slice(-14), sparkleDust: Ar.sparkleDust.length, hitstop: +Ar.hitstop.toFixed(3),
    streak: D.game.streak || 0, streakMult: Math.min(3, Math.max(1, D.game.streak || 1)), rushName: Ar.rushName || null, rushUnlocked: !!Ar.rushUnlocked,
    skillGauge: +(Ar.skillGauge || 0).toFixed(3), skillReady: (Ar.skillGauge || 0) >= 0.999, skillCount: Ar.skillCount || 0, lastSkillName: Ar.lastSkillName || null, lastSkillArch: Ar.lastSkillArch || null,
    hitCombo: Ar.hitCombo || 0, atkAnimT: +(Ar.atkAnimT || 0).toFixed(2), castT: +(Ar.castT || 0).toFixed(2), forfeit: !!(Ar.result && Ar.result.forfeit), cam: W.arenaCamInfo(),
    trainer: Ar.cup && Ar.cup.trainer ? Ar.cup.trainer : null, vsT: +Ar.vsT.toFixed(2), camera: Ar.cam.position.toArray().map(v => +v.toFixed(2))
  };
};

})(window.CPL);
