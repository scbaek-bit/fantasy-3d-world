/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.0 — 3D 월드 엔진 (타이틀 · 광장 · 카페 · 결투장) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE;
const W = D.W = {};
const TAU = Math.PI * 2;
const clamp = D.clamp;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);

W.ASSETS = { pets: {}, furn: {}, kk: {}, vfx: {}, hero: null };
W.PORTRAITS = {};          // key -> dataURL
W.ready = false;
W.tex = {};

/* ------------------------------------------------------------------ 렌더러 */
const canvas = document.getElementById('scene');
W.canvas = canvas;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.88;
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
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ox = (r % 2 ? cw * 0.5 : 0), jx = (Math.random() - 0.5) * 4, jy = (Math.random() - 0.5) * 4;
    x.fillStyle = pal[(Math.random() * pal.length) | 0];
    x.beginPath();
    const px = ((c * cw + ox + jx) % (w + cw)) - 2, py = r * ch + jy + 2, rw = cw - 5, rh = ch - 5, rr = 8;
    x.roundRect(px, py, rw, rh, rr); x.fill();
    x.strokeStyle = 'rgba(120,96,60,.5)'; x.lineWidth = 2.5; x.stroke();
    if (px + rw > w) { x.beginPath(); x.roundRect(px - w, py, rw, rh, rr); x.fill(); }
  }
}, [6, 6]);
W.tex.plank = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#b97c4a'; x.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const base = ['#c08a55', '#b47d49', '#c79360', '#ab7441'][r % 4];
    x.fillStyle = base; x.fillRect(0, r * rh, w, rh - 2);
    x.fillStyle = 'rgba(110,66,34,.45)'; x.fillRect(0, r * rh + rh - 2, w, 2);
    const split = (r * 53 + 90) % w; x.fillStyle = 'rgba(110,66,34,.35)'; x.fillRect(split, r * rh, 2, rh - 2);
    for (let i = 0; i < 12; i++) { x.strokeStyle = 'rgba(110,66,34,.16)'; x.lineWidth = 1; x.beginPath(); const yy = r * rh + 4 + Math.random() * (rh - 8); x.moveTo(Math.random() * w, yy); x.lineTo(Math.random() * w, yy); x.stroke(); }
  }
}, [4, 3]);
W.tex.wall = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#eddcc0'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(226,208,180,.4)'; x.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 30, 2); }
  x.fillStyle = '#e6d4b4'; x.fillRect(0, h - 34, w, 34);
  x.fillStyle = 'rgba(180,150,110,.4)'; x.fillRect(0, h - 36, w, 4);
}, [3, 1.4]);
W.tex.sand = canvasTex(128, 128, (x, w, h) => {
  x.fillStyle = '#e4cd9c'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 400; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(210,186,134,.5)' : 'rgba(255,248,224,.55)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
}, [8, 8]);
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
  D.PET_KEYS.forEach(k => jobs.push({ label: 'pet ' + k, run: () => loadGLB(loader, D.PETS[k].file).then(g => { W.ASSETS.pets[k] = g; }) }));
  D.FURNITURE.forEach(f => jobs.push({ label: 'furn ' + f.id, run: () => loadGLB(loader, f.file).then(g => { W.ASSETS.furn[f.id] = g; }) }));
  jobs.push({ label: 'hero', run: () => loadGLB(loader, 'assets/heroes/knight.glb').then(g => { W.ASSETS.hero = g; }) });
  jobs.push({ label: 'arch', run: () => loadGLB(loader, 'assets/hall/arch_gate.glb').then(g => { W.ASSETS.arch = g; }) });
  // KayKit 소품 (kk-pack.js base64) — 무대 소품만
  const KK_NEED = ['building_tavern_green', 'building_windmill_green', 'tree_single_a', 'hills_a_trees', 'column', 'pillar', 'banner_red', 'barrel_large', 'crate_a_big', 'torch_lit', 'torch_mounted', 'flag_green', 'sack', 'chest_gold', 'bush' /* 없으면 skip */];
  KK_NEED.forEach(n => {
    if (window.GLB_DATA && window.GLB_DATA['kk/' + n]) jobs.push({ label: 'kk ' + n, run: () => parseGLB(loader, window.GLB_DATA['kk/' + n]).then(g => { W.ASSETS.kk[n] = g; }) });
  });
  // VFX 텍스처
  const tl = new THREE.TextureLoader();
  const vfxList = ['star_01', 'spark_01', 'circle_03', 'smoke_03', 'flame_02', 'light_01', 'magic_01', 'star_06', 'spark_04', 'twirl_01'];
  vfxList.forEach(n => jobs.push({ label: 'vfx ' + n, run: () => new Promise(res => { tl.load('assets/vfx/kenney/' + n + '.webp', t => { t.encoding = THREE.sRGBEncoding; W.ASSETS.vfx[n] = t; res(); }, undefined, () => res()); }) }));

  let done = 0; const total = jobs.length;
  return Promise.all(jobs.map(j => j.run().then(() => { done++; if (onProgress) onProgress(done / total); }, e => { console.warn('[CPL] load failed', j.label, e && e.message); done++; if (onProgress) onProgress(done / total); }))).then(() => true);
};

/* ------------------------------------------------------------------ 펫 모델 팩토리 */
W.makePet = function(key, opt){
  opt = opt || {};
  const g = W.ASSETS.pets[key]; const def = D.PETS[key];
  if (!g || !def) return null;
  const rar = D.RARITY[def.rarity];
  const model = THREE.SkeletonUtils.clone(g.scene);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const rawH = Math.max(0.01, box.max.y - box.min.y);
  const targetH = (opt.height || 0.80) * (opt.rarityScale != null ? opt.rarityScale : rar.scale) * (opt.scale || 1);
  const s = targetH / rawH;
  model.scale.setScalar(s);
  model.position.y = -box.min.y * s;
  const mats = [];
  model.traverse(o => {
    if (o.isMesh || o.isSkinnedMesh) {
      o.castShadow = opt.shadow !== false; o.receiveShadow = false; o.frustumCulled = false;
      if (o.material) {
        const mm = o.material.clone();
        mm.userData = mm.userData || {};
        if (mm.roughness != null) mm.roughness = Math.max(0.42, Math.min(0.85, mm.roughness));
        if (mm.envMapIntensity != null) mm.envMapIntensity = 0.68;
        o.material = mm; mats.push(mm);
      }
    }
  });
  const mixer = new THREE.AnimationMixer(model);
  const byName = {}; (g.animations || []).forEach(c => { byName[c.name] = c; });
  const actions = {};
  const find = (re) => { for (const n in byName) if (re.test(n)) return byName[n]; return null; };
  const cIdle = find(/^idle$/i) || (g.animations || [])[0];
  const cWalk = find(/^walk$/i) || find(/walk/i);
  const cRun = find(/^run$/i) || find(/run/i);
  const cEat = find(/^eat$/i) || find(/eat/i);
  [['idle', cIdle], ['walk', cWalk], ['run', cRun], ['eat', cEat]].forEach(([k, c]) => { if (c) actions[k] = mixer.clipAction(c); });
  if (actions.idle) actions.idle.play();
  const group = new THREE.Group(); group.add(model);
  let current = 'idle';
  const api = {
    key, def, group, model, mixer, actions, height: targetH, scale: s, mats, rawH,
    cur: 'idle', flashT: 0, flashColor: 0xffffff,
    play(name, opt2){
      const a = actions[name] || actions.idle; if (!a) return;
      opt2 = opt2 || {};
      if (api.cur === name && !opt2.restart && a.isRunning()) return;
      const prev = actions[api.cur];
      if (prev && prev !== a) { prev.fadeOut(0.14); }
      a.reset(); a.setLoop(opt2.once ? THREE.LoopOnce : THREE.LoopRepeat, opt2.once ? 1 : Infinity);
      a.clampWhenFinished = !!opt2.once;
      a.timeScale = opt2.timeScale || 1;
      a.fadeIn(0.14).play(); api.cur = name;
    },
    update(dt){ if (mixer) mixer.update(dt); },
    dispose(){ try { mixer && mixer.stopAllAction(); } catch (e) {} try { group.traverse(o => { if (o.geometry && o.userData && o.userData._ownGeo) o.geometry.dispose(); }); } catch (e) {} }
  };
  return api;
};

/* 오라 링 · 글로우 · 왕관 (희귀도/진화 표현) */
W.addPetDecor = function(pet, rarity, aura){
  const g = pet.group; const H = pet.height;
  const glowTex = W.ASSETS.vfx.light_01 || W.ASSETS.vfx.circle_03;
  const sparkTex = W.ASSETS.vfx.spark_01 || glowTex;
  const mkRing = (r0, r1, color, op, y) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 30), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = y || 0.045; g.add(ring); return ring;
  };
  const mkGlow = (color, op, scale) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.y = H * 0.5; sp.scale.setScalar(H * scale); g.add(sp); return sp;
  };
  const out = { ring: null, glow: null, crown: null, sparks: [], auraRing: null, auraGlow: null };
  // 희귀도 차별화
  if (rarity === 'uncommon') out.ring = mkRing(0.30, 0.38, 0x7fe08a, 0.5);
  else if (rarity === 'rare') { out.ring = mkRing(0.32, 0.42, 0x6fb0ff, 0.62); out.crown = W.makeCrown(pet); g.add(out.crown); for (let i = 0; i < 2; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xbfe0ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.2); g.add(sp); out.sparks.push(sp); } }
  else if (rarity === 'legendary') { out.ring = mkRing(0.36, 0.50, 0xffd45e, 0.8); out.glow = mkGlow(0xffd45e, 0.4, 1.8); out.crown = W.makeCrown(pet); g.add(out.crown); }
  else if (rarity === 'mythic') { out.ring = mkRing(0.40, 0.58, 0xff8ad0, 0.84); out.glow = mkGlow(0xff9ad8, 0.42, 1.9); out.crown = W.makeCrown(pet); g.add(out.crown); for (let i = 0; i < 3; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xfff2b8, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.22); g.add(sp); out.sparks.push(sp); } }
  // 진화 오라 (불꽃/달빛/황금)
  const au = D.AURA[aura || 'none'];
  if (au.tier > 0) {
    out.auraRing = mkRing(0.42 + au.tier * 0.04, 0.54 + au.tier * 0.05, au.color, 0.8, 0.07 + au.tier * 0.015);
    out.auraGlow = mkGlow(au.color, 0.34 + au.tier * 0.04, 1.75 + au.tier * 0.15);
    for (let i = 0; i < 1 + au.tier; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: au.color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.18); g.add(sp); out.sparks.push(sp); }
  }
  pet.decor = out; pet.rarity = rarity; pet.aura = aura || 'none';
  return out;
};
W.makeCrown = function(pet){
  const H = pet.height; const rs = clamp(H / 0.92, 0.35, 1.1);
  const grp = new THREE.Group(); grp.name = 'cube_crown';
  const mat = new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.85, roughness: 0.22, emissive: 0x8a5a00, emissiveIntensity: 0.45 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * rs, 0.135 * rs, 0.065 * rs, 10), mat); band.position.y = H + 0.015; grp.add(band);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; const c = new THREE.Mesh(new THREE.ConeGeometry(0.032 * rs, 0.1 * rs, 4), mat); c.position.set(Math.cos(a) * 0.1 * rs, H + 0.09 * rs, Math.sin(a) * 0.1 * rs); grp.add(c); }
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
  _pr = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
  _pr.setPixelRatio(1); _pr.setSize(192, 192, false);
  _pr.outputEncoding = THREE.sRGBEncoding; _pr.toneMapping = THREE.ACESFilmicToneMapping; _pr.toneMappingExposure = 1.1;
  _prScene = new THREE.Scene();
  if (W.envTex) _prScene.environment = W.envTex;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9fd0a8, 0.95); _prScene.add(hemi);
  const dir = new THREE.DirectionalLight(0xfff2d8, 1.25); dir.position.set(2.5, 4, 3.5); _prScene.add(dir);
  const rim = new THREE.DirectionalLight(0x9fd8ff, 0.5); rim.position.set(-3, 2, -3); _prScene.add(rim);
  _prCam = new THREE.PerspectiveCamera(26, 1, 0.05, 30);
}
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
  _prCam.position.set(0.25, h * 0.62, 2.35); _prCam.lookAt(0, h * 0.5, 0);
  _pr.render(_prScene, _prCam);
  let url = null;
  try { url = _pr.domElement.toDataURL('image/png'); } catch (e) {}
  _prScene.remove(pet.group);
  pet.dispose();
  if (url) W.PORTRAITS[key] = url;
  return url;
};
W.renderAllPortraits = function(){
  D.PET_KEYS.forEach(k => { try { W.renderPortrait(k); } catch (e) { console.warn('[CPL] portrait', k, e); } });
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
  m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = opt.shadow !== false; o.receiveShadow = opt.receive !== false; o.frustumCulled = false; if (o.material) { const mm = o.material.clone(); mm.userData = mm.userData || {}; if (mm.envMapIntensity != null) mm.envMapIntensity = 0.42; o.material = mm; } } });
  return { model: m, height: sz.y * s, size: sz.clone().multiplyScalar(s) };
};


/* ================================================================== 공용 FX (스프라이트 버스트 · 링) */
W.createFX = function(scene){
  const pool = []; const rings = [];
  const fx = {
    burst(x, y, z, o){
      o = o || {};
      const tex = W.ASSETS.vfx[o.tex || 'star_01'] || W.ASSETS.vfx.circle_03;
      const n = o.count || 10;
      for (let i = 0; i < n; i++) {
        let p = pool.find(q => !q.active);
        if (!p) {
          if (pool.length >= 110) return;
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
          scene.add(sp); p = { sp, active: false }; pool.push(p);
        }
        p.active = true; p.sp.visible = true;
        p.sp.material.map = tex; p.sp.material.color.setHex(o.color != null ? o.color : 0xffe08a); p.sp.material.opacity = 1;
        p.sp.material.rotation = Math.random() * TAU;
        const a = Math.random() * TAU, sp2 = (o.speed || 2.6) * (0.4 + Math.random() * 0.8);
        p.vx = Math.cos(a) * sp2; p.vz = Math.sin(a) * sp2; p.vy = (o.up != null ? o.up : 2.2) * (0.5 + Math.random() * 0.8);
        p.grav = o.grav != null ? o.grav : 5.5; p.life = 0; p.max = (o.life || 0.65) * (0.7 + Math.random() * 0.5);
        p.size = (o.size || 0.28) * (0.6 + Math.random() * 0.7);
        p.sp.position.set(x, y, z); p.sp.scale.setScalar(p.size * 0.6);
        p.spin = (Math.random() - 0.5) * 6;
      }
    },
    ring(x, z, o){
      o = o || {};
      let r = rings.find(q => !q.active);
      if (!r) {
        const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 36), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
        m.rotation.x = -Math.PI / 2; scene.add(m); r = { m, active: false }; rings.push(r);
      }
      r.active = true; r.m.visible = true; r.life = 0; r.max = o.life || 0.45; r.r0 = o.r0 || 0.3; r.r1 = o.r1 || 2.0; r.y = o.y != null ? o.y : 0.06;
      r.m.material.color.setHex(o.color != null ? o.color : 0xffe08a); r.m.material.opacity = o.opacity != null ? o.opacity : 0.9;
      r.m.position.set(x, r.y, z);
    },
    update(dt){
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i]; if (!p.active) continue;
        p.life += dt; if (p.life >= p.max) { p.active = false; p.sp.visible = false; continue; }
        p.vy -= p.grav * dt;
        p.sp.position.x += p.vx * dt; p.sp.position.y += p.vy * dt; p.sp.position.z += p.vz * dt;
        const u = p.life / p.max;
        p.sp.material.opacity = Math.max(0, 1 - u * u);
        p.sp.scale.setScalar(p.size * (0.7 + u * 0.9));
        p.sp.material.rotation += p.spin * dt;
      }
      for (let i = 0; i < rings.length; i++) {
        const r = rings[i]; if (!r.active) continue;
        r.life += dt; const u = r.life / r.max;
        if (u >= 1) { r.active = false; r.m.visible = false; continue; }
        const rad = lerp(r.r0, r.r1, 1 - Math.pow(1 - u, 2));
        r.m.scale.setScalar(rad); r.m.material.opacity = 0.9 * (1 - u);
      }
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

/* ================================================================== 타이틀 무대 */
W.title = { scene: null, cam: null, pets: [], t: 0 };
W.buildTitleScene = function(){
  const T = W.title;
  const sc = new THREE.Scene(); T.scene = sc;
  sc.fog = new THREE.Fog(0xcfeeff, 26, 110);
  if (W.envTex) sc.environment = W.envTex;
  sc.add(makeSky([0x4aa8ee, 0x9edcff, 0xfff3d9]));
  addClouds(sc, 7, 16, 30, 55);
  const hemi = new THREE.HemisphereLight(0xdff2ff, 0x8cc47a, 0.46); sc.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0cf, 1.05); sun.position.set(-5, 10, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -12; sun.shadow.camera.right = 12; sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -8; sun.shadow.camera.near = 1; sun.shadow.camera.far = 40; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.03;
  sc.add(sun);
  const cam = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 260);
  T.cam = cam; T.sun = sun;
  // 땅: 잔디 + 광장 코블
  const grass = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ map: W.tex.grass, roughness: 0.95, envMapIntensity: 0.35 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; sc.add(grass);
  const cob = new THREE.Mesh(new THREE.CircleGeometry(11, 48), new THREE.MeshStandardMaterial({ map: W.tex.cobble, roughness: 0.86, envMapIntensity: 0.35 }));
  cob.rotation.x = -Math.PI / 2; cob.position.set(0, 0.02, -0.4); cob.receiveShadow = true; sc.add(cob);
  // 분수 (돌 대야 + 물 + 기둥 + 위 대야 + 물줄기)
  const stone = new THREE.MeshStandardMaterial({ color: 0xe4dccb, roughness: 0.78, metalness: 0.02 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0xc9c0ab, roughness: 0.82 });
  const F = new THREE.Group(); F.position.set(0, 0, -1.6);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.08, 0.52, 28), stone); basin.position.y = 0.26; basin.castShadow = true; basin.receiveShadow = true; F.add(basin);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.11, 10, 32), stoneDark); rim.rotation.x = Math.PI / 2; rim.position.y = 0.54; F.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.82, 32), new THREE.MeshStandardMaterial({ color: 0x3fb0e6, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.92, envMapIntensity: 1.2 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.5; F.add(water);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.25, 14), stone); stem.position.y = 1.05; stem.castShadow = true; F.add(stem);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.42, 0.3, 20), stone); bowl.position.y = 1.72; bowl.castShadow = true; F.add(bowl);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), stoneDark); top.position.y = 2.02; F.add(top);
  sc.add(F);
  T.fountain = { water, jet: [] };
  // 물줄기 파티클
  for (let i = 0; i < 46; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.85 }));
    d.position.set(0, 2.05, -1.6); sc.add(d); T.fountain.jet.push({ m: d, t: Math.random(), a: Math.random() * TAU, sp: 0.7 + Math.random() * 0.5 });
  }
  // KayKit 소품
  const K = W.ASSETS.kk;
  const put = (name, x, z, opt) => { try { if (!K[name]) return; const o = W.cloneGltf(K[name], opt || {}); o.model.position.x = x; o.model.position.z = z; sc.add(o.model); return o.model; } catch (e) { return null; } };
  put('building_tavern_green', -4.7, -5.4, { h: 3.9, ry: 0.55, center: true });
  put('tree_single_a', 4.9, -4.6, { h: 3.4, ry: 0.4, center: true });
  put('tree_single_a', -6.2, -1.8, { h: 2.6, ry: 1.6, center: true });
  put('hills_a_trees', 1.5, -10.5, { h: 4.6, ry: 0.2, center: true, shadow: false });
  put('column', -2.9, -0.9, { h: 2.5, center: true });
  put('column', 2.9, -0.9, { h: 2.5, center: true });
  put('banner_red', -4.0, -2.4, { h: 2.2, center: true });
  put('barrel_large', 4.6, -1.2, { h: 1.0, ry: 0.5, center: true });
  put('crate_a_big', 5.4, -2.4, { h: 0.95, ry: 0.2, center: true });
  // 타이틀 큐브 펫 8종
  const layout = [['cat', -1.32, 1.25, -0.10], ['bunny', -0.64, 1.2, 0.12], ['chick', 0.64, 1.22, -0.20], ['fox', 1.32, 1.26, 0.18], ['dog', -0.96, 2.32, 0.26], ['penguin', -0.32, 2.34, -0.16], ['panda', 0.32, 2.36, 0.18], ['tiger', 0.96, 2.32, -0.14]];
  T.pets = [];
  layout.forEach(([key, x, z, ry], i) => {
    const pet = W.makePet(key, { height: 0.80 });
    if (!pet) return;
    pet.group.position.set(x, 0, z); pet.group.rotation.y = ry;
    W.addPetDecor(pet, D.PETS[key].rarity, 'none');
    sc.add(pet.group);
    T.pets.push({ pet, x, z, ry, ph: i * 1.13, hopT: Math.random() * 2, double: i % 3 === 0 });
  });
  return sc;
};
W.updateTitle = function(dt){
  const T = W.title; if (!T.scene) return;
  T.t += dt; const t = T.t;
  for (let i = 0; i < T.pets.length; i++) {
    const p = T.pets[i]; const pet = p.pet;
    // 폴짝폴짝 + 좌우 살랑 + 가끔 두 번 점프/한 바퀴
    const hop = Math.abs(Math.sin(t * 2.7 + p.ph));
    let y = hop * (p.double && Math.sin(t * 0.9 + p.ph) > 0.55 ? 0.30 : 0.18);
    let ry = p.ry + Math.sin(t * 1.2 + p.ph) * 0.35;
    if (p.double && Math.sin(t * 0.9 + p.ph) > 0.86) ry += (t * 2.2 + p.ph) % TAU * 0.25;
    pet.group.position.set(p.x + Math.sin(t * 0.8 + p.ph) * 0.16, y, p.z + Math.cos(t * 0.6 + i) * 0.10);
    pet.group.rotation.y = ry; pet.group.rotation.z = Math.sin(t * 2.7 + p.ph) * 0.06;
    pet.update(dt); W.spinPetDecor(pet, t + i);
  }
  // 분수 물줄기
  if (T.fountain) {
    T.fountain.water.material.opacity = 0.82 + 0.08 * Math.sin(t * 2.4);
    for (let i = 0; i < T.fountain.jet.length; i++) {
      const j = T.fountain.jet[i]; j.t += dt * 0.9 * j.sp; if (j.t > 1) { j.t -= 1; j.a = Math.random() * TAU; }
      const u = j.t; const r = (0.15 + u * 1.55); const yy = 2.06 + Math.sin(u * Math.PI) * 0.5 - u * 0.5;
      j.m.position.set(Math.cos(j.a) * r, Math.max(0.52, yy), -1.6 + Math.sin(j.a) * r);
      j.m.material.opacity = 0.8 * (1 - u * 0.6);
    }
  }
  // 카메라 (세로는 좁게, 가로는 살짝 뒤로)
  const asp = window.innerWidth / window.innerHeight;
  const portrait = asp < 0.85;
  const dist = portrait ? 13.2 : 9.0;
  const camY = portrait ? 2.55 : 2.4;
  T.cam.fov = portrait ? 46 : 40; T.cam.aspect = asp; T.cam.updateProjectionMatrix();
  T.cam.position.set(Math.sin(t * 0.22) * 0.35, camY + Math.sin(t * 0.5) * 0.06, dist);
  T.cam.lookAt(0, portrait ? 1.25 : 1.2, 0.45);
};

/* ================================================================== 필드(광장) 월드 */
const F = W.field = {
  scene: null, cam: null, fx: null, t: 0,
  player: { x: 0, z: 5.6, y: 0, vy: 0, facing: Math.PI, speed: 0, jumping: false },
  hero: null, heroActions: {}, heroCur: '',
  party: [], wild: [], night: false, nightAmt: 0,
  sun: null, hemi: null, amb: null, fireflies: null,
  ctx: null, labels: [],
  POND: { x: -16, z: 12, r: 4.5 }, CAFE: { x: -16, z: -6.5, doorX: -13.1, doorZ: -5.3 }, ARENA: { x: 15.6, z: 5.0, dx: 14.2, dz: 4.6 }, FOREST: { x: -17, z: -18 }, MEADOW: { x: 15, z: -16 }, FOUNTAIN: { x: 0, z: -2.5, r: 2.25 }
};

W.buildFieldScene = function(){
  const Fd = F;
  const sc = new THREE.Scene(); Fd.scene = sc;
  sc.fog = new THREE.Fog(0xd6ecff, 38, 115);
  if (W.envTex) sc.environment = W.envTex;
  sc.add(makeSky([0x4aa8ee, 0xa8e0ff, 0xfff4dd]));
  Fd.sky = sc.children[sc.children.length - 1];
  addClouds(sc, 8, 18, 34, 70);
  Fd.hemi = new THREE.HemisphereLight(0xdff2ff, 0x8cc47a, 0.34); sc.add(Fd.hemi);
  Fd.amb = new THREE.AmbientLight(0xffffff, 0.06); sc.add(Fd.amb);
  const sun = new THREE.DirectionalLight(0xfff0cf, 0.84); sun.position.set(-16, 26, 12); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc2 = 30; sun.shadow.camera.left = -sc2; sun.shadow.camera.right = sc2; sun.shadow.camera.top = sc2; sun.shadow.camera.bottom = -sc2; sun.shadow.camera.near = 1; sun.shadow.camera.far = 80; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.04;
  sc.add(sun); sc.add(sun.target); Fd.sun = sun;
  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 300);
  Fd.cam = cam;
  // 땅
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ map: W.tex.grass, roughness: 0.96, envMapIntensity: 0.35 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; sc.add(grass);
  const cob = new THREE.Mesh(new THREE.CircleGeometry(11.2, 56), new THREE.MeshStandardMaterial({ map: W.tex.cobble, roughness: 0.86, envMapIntensity: 0.35 }));
  cob.rotation.x = -Math.PI / 2; cob.position.y = 0.02; cob.receiveShadow = true; sc.add(cob);
  // 길
  const sandMat = new THREE.MeshStandardMaterial({ map: W.tex.sand, roughness: 0.95, envMapIntensity: 0.35 });
  const path = (x1, z1, x2, z2, w) => {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, w), sandMat);
    m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dz, dx); m.position.set((x1 + x2) / 2, 0.03, (z1 + z2) / 2); m.receiveShadow = true; sc.add(m);
  };
  path(0, 0, -14, -5.2, 2.4); path(0, 0, 14.2, 4.6, 2.4); path(0, 0, -13.5, 11.5, 2.0); path(0, 0, -13, -14, 2.0); path(0, 0, 12.5, -12.5, 2.0);
  // 분수 (필드)
  const stone = new THREE.MeshStandardMaterial({ color: 0xd9cfba, roughness: 0.8, envMapIntensity: 0.4 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0xbdb199, roughness: 0.84, envMapIntensity: 0.4 });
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
  // KayKit 소품
  const K = W.ASSETS.kk;
  const put = (name, x, z, opt) => { try { if (!K[name]) return null; const o = W.cloneGltf(K[name], opt || {}); o.model.position.x = x; o.model.position.z = z; sc.add(o.model); return o.model; } catch (e) { return null; } };
  // 카페 건물
  put('building_tavern_green', Fd.CAFE.x, Fd.CAFE.z, { h: 4.6, ry: 1.15, center: true });
  // 카페 앞 간판 나무판 + 화분
  put('barrel_large', -13.6, -8.2, { h: 1.0, ry: 0.4, center: true });
  put('barrel_large', -17.4, -3.6, { h: 1.0, ry: 1.1, center: true });
  put('sack', -14.2, -4.2, { h: 0.7, ry: 0.3, center: true });
  // 결투장 아치 + 투기장 플랫폼
  if (W.ASSETS.arch) { const a = W.cloneGltf(W.ASSETS.arch, { h: 4.4, center: true }); a.model.position.set(Fd.ARENA.x, 0, Fd.ARENA.z); a.model.rotation.y = -1.9; sc.add(a.model); }
  put('column', 13.6, 2.6, { h: 3.0, center: true });
  put('column', 13.6, 7.4, { h: 3.0, center: true });
  put('banner_red', 12.9, 2.0, { h: 2.4, center: true });
  put('torch_mounted', 14.9, 2.9, { h: 1.2, center: true });
  const arenaFloor = new THREE.Mesh(new THREE.CircleGeometry(6.2, 40), new THREE.MeshStandardMaterial({ map: W.tex.sand, roughness: 0.92, envMapIntensity: 0.35 }));
  arenaFloor.rotation.x = -Math.PI / 2; arenaFloor.position.set(22.5, 0.04, 7.8); arenaFloor.receiveShadow = true; sc.add(arenaFloor);
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; put('column', 22.5 + Math.cos(a) * 6.4, 7.8 + Math.sin(a) * 6.4, { h: 2.5, center: true }); }
  put('chest_gold', 21.5, 12.4, { h: 0.8, ry: 0.4, center: true });
  // 연못
  const pd = Fd.POND;
  const pond = new THREE.Mesh(new THREE.CircleGeometry(pd.r - 0.15, 44), new THREE.MeshStandardMaterial({ color: 0x58c2ee, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.9, envMapIntensity: 1.5 }));
  pond.rotation.x = -Math.PI / 2; pond.position.set(pd.x, 0.05, pd.z); sc.add(pond); Fd.pondMesh = pond;
  const pondRim = new THREE.Mesh(new THREE.TorusGeometry(pd.r - 0.05, 0.22, 8, 44), new THREE.MeshStandardMaterial({ color: 0xcdbf9c, roughness: 0.9 }));
  pondRim.rotation.x = Math.PI / 2; pondRim.position.set(pd.x, 0.08, pd.z); sc.add(pondRim);
  for (let i = 0; i < 4; i++) { const a = i * 1.7; const pad = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12), new THREE.MeshStandardMaterial({ color: 0x5fc45e, roughness: 0.7 })); pad.rotation.x = -Math.PI / 2; pad.position.set(pd.x + Math.cos(a) * 2.4, 0.075, pd.z + Math.sin(a) * 2.4); sc.add(pad); }
  // 나무다리
  const dockMat = new THREE.MeshStandardMaterial({ color: 0xb07a45, roughness: 0.85 });
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.72), dockMat); p.position.set(-13.0 - i * 0.55, 0.16, 15.6 + i * 0.13); p.rotation.y = 0.22; p.castShadow = true; p.receiveShadow = true; sc.add(p); }
  // 속삭임 숲
  const fr = Fd.FOREST;
  [[-23, -16, 4.6], [-19.5, -23, 4.9], [-13, -22.5, 4.2], [-24, -21.5, 4.4], [-11, -17.2, 3.4], [-20.5, -11, 3.6], [-15.5, -12.2, 3.2], [-26, -13.5, 4.0]].forEach(([x, z, h], i) => put('tree_single_a', x, z, { h, ry: i * 0.8, center: true }));
  put('hills_a_trees', -19, -28, { h: 6.0, ry: 0.3, center: true, shadow: false });
  // 바위
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.9, flatShading: true });
  [[-21.8, -20.2, 1.3], [-18.2, -12.5, 0.9], [-22.5, -16.4, 1.0]].forEach(([x, z, s]) => { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat); r.position.set(x, s * 0.55, z); r.rotation.set(0.4, x, 0.2); r.castShadow = true; r.receiveShadow = true; sc.add(r); });
  // 햇살 들판
  put('building_windmill_green', 21.5, -20.5, { h: 5.4, ry: 0.9, center: true });
  put('hills_a_trees', 12, -26, { h: 5.2, ry: 1.4, center: true, shadow: false });
  put('flag_green', 11.5, -12.5, { h: 1.6, center: true });
  const flowerCols = [0xff7fa8, 0xffe066, 0x8fd3ff, 0xffa25c, 0xffffff];
  for (let i = 0; i < 46; i++) {
    const a = (i * 2.4) % TAU, rr = 3 + ((i * 37) % 55) / 9; const x = Fd.MEADOW.x + Math.cos(a) * rr, z = Fd.MEADOW.z + Math.sin(a) * rr * 0.85;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 5), new THREE.MeshStandardMaterial({ color: 0x4f9e46 })); stem.position.set(x, 0.15, z); sc.add(stem);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshStandardMaterial({ color: flowerCols[i % flowerCols.length], roughness: 0.6 })); head.position.set(x, 0.34, z); sc.add(head);
  }
  // 광장 소품 (깔끔하게)
  put('crate_a_big', 9.8, 7.8, { h: 0.9, ry: 0.3, center: true });
  put('barrel_large', 10.6, 9.0, { h: 0.95, ry: 0.8, center: true });
  put('flag_green', 0, 12.8, { h: 2.0, center: true });
  put('tree_single_a', 7.5, 11.2, { h: 2.8, ry: 0.5, center: true });
  put('tree_single_a', -7.8, 10.6, { h: 2.6, ry: 1.7, center: true });
  // 가로등 (발광 구 + 은은한 조명)
  const lampPos = [[-6.5, 4.5], [6.5, 4.5], [-6.5, -4.2], [6.5, -4.2]];
  lampPos.forEach(([x, z]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.5, 8), new THREE.MeshStandardMaterial({ color: 0x4a5260, roughness: 0.5, metalness: 0.5 })); pole.position.set(x, 1.25, z); pole.castShadow = true; sc.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffd88a, emissiveIntensity: 0.6, roughness: 0.4 })); bulb.position.set(x, 2.62, z); sc.add(bulb);
  });
  // 반딧불 (밤)
  const ffGeo = new THREE.BufferGeometry(); const ffN = 90; const ffPos = new Float32Array(ffN * 3);
  for (let i = 0; i < ffN; i++) { ffPos[i * 3] = rand(-26, 26); ffPos[i * 3 + 1] = rand(0.4, 2.2); ffPos[i * 3 + 2] = rand(-26, 26); }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const fireflies = new THREE.Points(ffGeo, new THREE.PointsMaterial({ map: W.ASSETS.vfx.spark_01 || null, color: 0xfff2a0, size: 0.32, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  sc.add(fireflies); Fd.fireflies = fireflies;
  // 광장 꾸밈: 분수 둘레 꽃밭 · 벤치 · 시장 노점 · 화분
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x7d5634, roughness: 0.9, envMapIntensity: 0.3 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f9447, roughness: 0.85, envMapIntensity: 0.3 });
  const petal = [0xff7fa8, 0xffe066, 0x8fd3ff, 0xffa25c, 0xffffff];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.39; const rx = Math.cos(a) * 3.55, rz = -2.5 + Math.sin(a) * 3.55;
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 0.62), bedMat); bed.position.set(rx, 0.17, rz); bed.rotation.y = -a + Math.PI / 2; bed.castShadow = true; bed.receiveShadow = true; sc.add(bed);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), leafMat); bush.position.set(rx, 0.44, rz); bush.scale.set(1.9, 0.6, 0.78); bush.rotation.y = -a + Math.PI / 2; bush.castShadow = true; sc.add(bush);
    for (let k = 0; k < 5; k++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 6), new THREE.MeshStandardMaterial({ color: petal[(i + k) % petal.length], roughness: 0.55 })); const off = (k - 2) * 0.28; fl.position.set(rx + Math.cos(-a + Math.PI / 2) * off, 0.64, rz + Math.sin(-a + Math.PI / 2) * off); sc.add(fl); }
  }
  // 벤치 (나무 체어 확대 배치)
  const benchFurn = W.ASSETS.furn.chair;
  if (benchFurn) [[-8.5, 4.2, 0.6], [8.5, 4.2, -0.6], [-4.0, 8.8, 0.3], [4.4, 8.8, -0.3]].forEach(([x, z, ry]) => { try { const o = W.cloneGltf(benchFurn, { h: 0.95, ry, center: true }); o.model.position.set(x, 0, z); sc.add(o.model); } catch (e) {} });
  // 시장 노점 2개 (줄무늬 천막 + 과일 상자) — 광장 남쪽 입구 근처
  const mkStall = (x, z, ry, c1, c2) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const wood = new THREE.MeshStandardMaterial({ color: 0xb07a45, roughness: 0.85 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.1), wood); top.position.y = 0.96; top.castShadow = true; top.receiveShadow = true; g.add(top);
    [[-1.0, -0.45], [1.0, -0.45], [-1.0, 0.45], [1.0, 0.45]].forEach(([px, pz]) => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), wood); leg.position.set(px, 0.47, pz); leg.castShadow = true; g.add(leg); });
    for (let i = 0; i < 6; i++) { const awn = new THREE.Mesh(new THREE.BoxGeometry(2.4 / 6, 0.08, 1.5), new THREE.MeshStandardMaterial({ color: i % 2 ? c1 : c2, roughness: 0.8 })); awn.position.set(-1.0 + (i + 0.5) * (2.4 / 6), 1.95, 0.1); awn.rotation.x = 0.16; awn.castShadow = true; g.add(awn); }
    [[-0.95, -0.45, 0.14], [0.95, -0.45, 0.14], [-0.95, 0.45, 0.14], [0.95, 0.45, 0.14]].forEach(([px, pz]) => { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.05, 6), wood); pole.position.set(px, 1.45, pz * 1.5 + 0.15); g.add(pole); });
    // 과일 더미
    [[-0.62, 0xff8a5c], [-0.2, 0xffd45e], [0.24, 0x8ad86a], [0.64, 0xff7fa8]].forEach(([px, col]) => { for (let k = 0; k < 4; k++) { const fr = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })); fr.position.set(px + (k % 2 ? 0.11 : -0.05), 1.11 + (k > 1 ? 0.14 : 0), 0.12 + (k % 3 - 1) * 0.14); fr.castShadow = true; g.add(fr); } });
    sc.add(g);
  };
  mkStall(-5.4, 7.6, 0.5, 0xff8a7a, 0xfff8ec);
  mkStall(5.6, 7.9, -0.5, 0x63c7f5, 0xfff8ec);
  // 화분 (플라자 모서리)
  W.FURNITURE && null;
  const plantFurn = W.ASSETS.furn.plant;
  if (plantFurn) [[-11.2, 2.4], [11.2, -1.2], [-2.5, 12.2], [2.5, 12.2]].forEach(([x, z], i) => { try { const o = W.cloneGltf(plantFurn, { h: 1.15, ry: i * 1.1, center: true }); o.model.position.set(x, 0, z); sc.add(o.model); } catch (e) {} });

  // 북쪽 배경: 언덕 · 나무 숲 가장자리 (세로 화면 시야 중앙)
  [[-6.2, -13.2, 4.6], [-2.2, -15.6, 5.2], [2.6, -14.2, 4.4], [6.4, -12.6, 4.0], [-9.2, -15.5, 4.8], [9.6, -14.8, 4.6]].forEach(([x, z, h], i) => put('tree_single_a', x, z, { h, ry: i * 1.1 + 0.4, center: true }));
  put('hills_a_trees', -1.0, -24.5, { h: 8.0, ry: 0.5, center: true, shadow: false });
  put('hills_a_trees', 8.0, -23.0, { h: 7.0, ry: 1.6, center: true, shadow: false });
  put('hills_a_trees', -10.0, -22.5, { h: 7.2, ry: 2.4, center: true, shadow: false });
  // 먼 언덕 (부드러운 초록 돔)
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x6fae5c, roughness: 1, envMapIntensity: 0.2 });
  [[-26, -34, 16, 7], [10, -40, 22, 8], [30, -30, 14, 6], [-4, -44, 20, 6]].forEach(([x, z, r, h]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillMat); m.position.set(x, -0.5, z); m.scale.y = h / r; sc.add(m); });
  // 광장 바깥 화단 링 & 나무 (숲/들판으로 이어지는 입구)
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU + 0.14; if ((i % 5) === 0) continue;
    const rx = Math.cos(a) * 10.9, rz = Math.sin(a) * 10.9;
    if (Math.abs(rx) < 2.6 && (rz > 8 || rz < -8)) continue;
    if (Math.abs(rz) < 2.6 && (rx > 8 || rx < -8)) continue;
    const st2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.34, 5), new THREE.MeshStandardMaterial({ color: 0x3f8a3c })); st2.position.set(rx, 0.17, rz); sc.add(st2);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: petal[i % petal.length], roughness: 0.55 })); fl.position.set(rx, 0.4, rz); sc.add(fl);
  }
  [[-10.4, 6.2, 3.2], [10.6, 6.4, 3.0], [-10.8, -5.6, 3.4], [10.8, -5.4, 3.1], [-6.6, 10.4, 2.7], [7.4, 10.2, 2.6]].forEach(([x, z, h], i) => put('tree_single_a', x, z, { h, ry: i * 0.7 + 0.3, center: true }));
  // 히어로
  Fd.hero = W.makeHero();
  if (Fd.hero) sc.add(Fd.hero.group);
  Fd.fx = W.createFX(sc);
  Fd.labels = []; // UI에서 채움
  return sc;
};

/* 히어로 (KayKit knight — 18클립 슬림본) */
W.makeHero = function(){
  const g = W.ASSETS.hero; if (!g) return null;
  const model = THREE.SkeletonUtils.clone(g.scene);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model); const rawH = Math.max(0.01, box.max.y - box.min.y);
  const s = 1.42 / rawH; model.scale.setScalar(s); model.position.y = -box.min.y * s;
  model.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; if (o.material) { const mm = o.material.clone(); mm.userData = mm.userData || {}; if (mm.envMapIntensity != null) mm.envMapIntensity = 0.75; o.material = mm; } } });
  const mixer = new THREE.AnimationMixer(model);
  const acts = {}; const byName = {}; (g.animations || []).forEach(c => byName[c.name] = c);
  ['Idle', 'Walking_A', 'Running_A', 'Jump_Full_Short', 'Cheer', 'Interact'].forEach(n => { if (byName[n]) acts[n] = mixer.clipAction(byName[n]); });
  if (acts.Idle) acts.Idle.play();
  const group = new THREE.Group(); group.add(model);
  return { group, model, mixer, acts, cur: 'Idle', height: 1.42,
    play(n){ const a = acts[n] || acts.Idle; if (!a) return; if (this.cur === n) return; try { acts[this.cur] && acts[this.cur].fadeOut(0.12); } catch (e) {} a.reset().fadeIn(0.12).play(); this.cur = n; },
    update(dt){ if (mixer) mixer.update(dt); } };
};

/* 야생 큐브 펫 배치 (아직 친구가 되지 않은 친구들) */
W.spawnWildPets = function(){
  const Fd = F; const sc = Fd.scene;
  // 기존 제거
  Fd.wild.forEach(w => { try { sc.remove(w.pet.group); w.pet.dispose(); } catch (e) {} });
  Fd.wild = [];
  D.PET_KEYS.forEach(k => {
    const def = D.PETS[k]; if (def.acquire.type !== 'wild') return;
    if (D.hasPet(k)) return;
    const pet = W.makePet(k, { height: 0.78 }); if (!pet) return;
    pet.group.position.set(def.acquire.x, 0, def.acquire.z);
    W.addPetDecor(pet, def.rarity, 'none');
    sc.add(pet.group);
    Fd.wild.push({ key: k, def, pet, x: def.acquire.x, z: def.acquire.z, night: !!def.acquire.night, ph: Math.random() * 6, born: Fd.t });
  });
};

/* 동반 펫 (파티 최대 3) */
W.spawnPartyPets = function(){
  const Fd = F; const sc = Fd.scene;
  Fd.party.forEach(p => { try { sc.remove(p.pet.group); p.pet.dispose(); } catch (e) {} });
  Fd.party = [];
  const g = D.game;
  (g.party || []).slice(0, 3).forEach((uid, slot) => {
    const ent = D.petByUid(uid); if (!ent) return;
    const pet = W.makePet(ent.key, { height: 0.80 }); if (!pet) return;
    W.addPetDecor(pet, ent.rarity || D.PETS[ent.key].rarity, ent.aura);
    sc.add(pet.group);
    Fd.party.push({ uid, ent, pet, slot, x: Fd.player.x, z: Fd.player.z + 0.8 + slot * 0.7, ph: slot * 1.7, hopT: Math.random() });
  });
};

/* 필드 업데이트 (dt: 시뮬레이션 초) */
W.updateField = function(dt, input){
  const Fd = F; Fd.t += dt; const t = Fd.t;
  const p = Fd.player;
  // 하루 시간
  const g = D.game;
  g.time = (g.time + dt / 720) % 1;
  const nt = g.time;
  let nightAmt = 0;
  if (nt > 0.62 && nt < 0.88) nightAmt = Math.sin((nt - 0.62) / 0.26 * Math.PI); // 황혼→밤
  else if (nt >= 0.88 || nt < 0.08) nightAmt = 1;
  else if (nt >= 0.08 && nt < 0.2) nightAmt = 1 - (nt - 0.08) / 0.12;
  Fd.nightAmt = clamp(nightAmt, 0, 1); Fd.night = Fd.nightAmt > 0.55;
  // 낮/밤 조명
  const na = Fd.nightAmt;
  Fd.sun.intensity = lerp(0.84, 0.26, na); Fd.sun.color.setHex(na > 0.5 ? 0x9db8ff : 0xfff0cf);
  Fd.hemi.intensity = lerp(0.34, 0.24, na); Fd.amb.intensity = lerp(0.06, 0.06, na);
  Fd.scene.fog.color.setRGB(lerp(0.84, 0.12, na), lerp(0.93, 0.17, na), lerp(1.0, 0.32, na));
  Fd.scene.fog.near = lerp(38, 26, na); Fd.scene.fog.far = lerp(115, 85, na);
  renderer.toneMappingExposure = lerp(0.88, 0.84, na);
  if (Fd.fireflies) Fd.fireflies.material.opacity = na * (0.65 + 0.3 * Math.sin(t * 3));
  // 히어로 이동
  let ix = input.x, iz = input.z; const mag = Math.hypot(ix, iz);
  if (mag > 1) { ix /= mag; iz /= mag; }
  const spd = 4.6;
  const moving = mag > 0.08;
  if (moving) {
    const nx = p.x + ix * spd * dt, nz = p.z + iz * spd * dt;
    if (W.canWalk(nx, p.z)) p.x = nx;
    if (W.canWalk(p.x, nz)) p.z = nz;
    p.facing = Math.atan2(ix, iz);
  }
  p.speed = moving ? spd * Math.min(1, mag) : 0;
  // 점프
  if (p.jumping) { p.vy -= 22 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; p.jumping = false; } }
  if (Fd.hero) {
    Fd.hero.group.position.set(p.x, p.y, p.z);
    let want = p.facing; let d = want - Fd.hero.group.rotation.y;
    while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    Fd.hero.group.rotation.y += d * Math.min(1, dt * 12);
    if (!p.jumping) Fd.hero.play(moving ? 'Running_A' : 'Idle');
    Fd.hero.update(dt);
  }
  // 동반 펫 따라오기
  for (let i = 0; i < Fd.party.length; i++) {
    const q = Fd.party[i]; const offA = p.facing + Math.PI + (i === 0 ? -0.5 : (i === 1 ? 0.5 : 0)) ; const back = i === 0 ? 1.15 : 1.7; const side = i === 0 ? -0.6 : (i === 1 ? 0.75 : 0);
    const tx = p.x + Math.sin(p.facing) * -back + Math.cos(p.facing) * side;
    const tz = p.z + Math.cos(p.facing) * -back - Math.sin(p.facing) * side;
    const dx = tx - q.x, dz = tz - q.z; const dist = Math.hypot(dx, dz);
    if (dist > 0.35) { const k = Math.min(dist, (2.0 + dist * 2.6) * dt); q.x += dx / dist * k; q.z += dz / dist * k; }
    const hop = Math.abs(Math.sin(t * 5.2 + q.ph)) * (dist > 0.5 ? 0.18 : 0.05);
    q.pet.group.position.set(q.x, hop, q.z);
    const face = Math.atan2(dx, dz); let dd = (dist > 0.5 ? face : p.facing) - q.pet.group.rotation.y;
    while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU;
    q.pet.group.rotation.y += dd * Math.min(1, dt * 8);
    q.pet.play(dist > 0.6 ? 'run' : 'idle'); q.pet.update(dt); W.spinPetDecor(q.pet, t + i);
  }
  // 야생 펫 — 도망·장난 돌진 + 3번 흔들기 포획 연출
  const cap = Fd.capture;
  for (let i = 0; i < Fd.wild.length; i++) {
    const w = Fd.wild[i]; const vis = w.night ? Fd.night : true;
    w.pet.group.visible = vis;
    if (!vis) continue;
    if (cap && cap.key === w.key) {
      // 흔들… 흔들… (점점 커지는 좌우 흔들림)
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
      // 간식을 받을 준비: 제자리에서 폴짝폴짝
      hopY = Math.abs(Math.sin(t * 6 + w.ph)) * 0.16;
      w.pet.group.rotation.y = Math.atan2(dxp, dzp);
    } else if (dPl < 5.2) {
      // 놀란 야생 친구: 폴짝 도망치거나(희귀할수록 빠르게) 장난스레 돌진
      const rare = D.RARITY[w.def.rarity].rank >= 3;
      const sp = rare ? 2.3 : 1.6;
      const lunge = Math.sin(t * 1.4 + w.ph) > 0.72;
      const dirX = lunge ? dxp / dPl : -dxp / dPl, dirZ = lunge ? dzp / dPl : -dzp / dPl;
      w.x += dirX * sp * dt * (lunge ? 1.5 : 1); w.z += dirZ * sp * dt * (lunge ? 1.5 : 1);
      // 집 근처로 제한
      const hx = w.def.acquire.x, hz = w.def.acquire.z; const hd = Math.hypot(w.x - hx, w.z - hz);
      if (hd > 2.8) { w.x = hx + (w.x - hx) / hd * 2.8; w.z = hz + (w.z - hz) / hd * 2.8; }
      hopY = Math.abs(Math.sin(t * (lunge ? 9 : 6.5) + w.ph)) * (lunge ? 0.24 : 0.16);
      w.pet.group.rotation.y = Math.atan2(dirX, dirZ);
    } else {
      const act = Math.sin(t * 0.7 + w.ph) * 0.9;
      w.x = w.def.acquire.x + Math.cos(act) * 0.55; w.z = w.def.acquire.z + Math.sin(act) * 0.55;
      w.pet.group.rotation.y = t * 0.5 + w.ph;
    }
    w.pet.group.position.set(w.x, hopY, w.z);
    w.pet.update(dt); W.spinPetDecor(w.pet, t + i);
  }
  // 분수 물줄기
  if (Fd.fountain) for (let i = 0; i < Fd.fountain.jet.length; i++) {
    const j = Fd.fountain.jet[i]; j.t += dt * 0.9 * j.sp; if (j.t > 1) { j.t -= 1; j.a = Math.random() * TAU; }
    const u = j.t; const r = 0.15 + u * 1.5; const yy = 1.99 + Math.sin(u * Math.PI) * 0.48 - u * 0.5;
    j.m.position.set(fo0.x + Math.cos(j.a) * r, Math.max(0.5, yy), fo0.z + Math.sin(j.a) * r);
    j.m.material.opacity = 0.8 * (1 - u * 0.6);
  }
  // 카메라 팔로우 (부드럽게)
  const asp = window.innerWidth / window.innerHeight; const portrait = asp < 0.85;
  Fd.cam.fov = portrait ? 64 : 50; Fd.cam.aspect = asp; Fd.cam.updateProjectionMatrix();
  const back = portrait ? 8.0 : 6.6, height = portrait ? 5.2 : 4.1;
  const want = { x: p.x, y: height, z: p.z + back };
  Fd.cam.position.x = lerp(Fd.cam.position.x, want.x, Math.min(1, dt * 4)); Fd.cam.position.y = lerp(Fd.cam.position.y, want.y, Math.min(1, dt * 4)); Fd.cam.position.z = lerp(Fd.cam.position.z, want.z, Math.min(1, dt * 4));
  Fd.cam.lookAt(p.x, 1.1, p.z - 2.4);
  if (Fd.fx) Fd.fx.update(dt);
};
const fo0 = { x: 0, z: -2.5 };
W.canWalk = function(x, z){
  if (Math.abs(x) > 27 || Math.abs(z) > 27) return false;
  const Fd = F;
  if (Math.hypot(x - Fd.FOUNTAIN.x, z - Fd.FOUNTAIN.z) < Fd.FOUNTAIN.r) return false;
  if (Math.hypot(x - Fd.POND.x, z - Fd.POND.z) < Fd.POND.r - 0.1) return false;
  if (Math.hypot(x - Fd.CAFE.x, z - Fd.CAFE.z) < 3.0) return false;
  // 투기장 기둥
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; if (Math.hypot(x - (22.5 + Math.cos(a) * 6.4), z - (7.8 + Math.sin(a) * 6.4)) < 0.45) return false; }
  if (Math.hypot(x - (-14.6), z - 16.1) < 0.9) return false; // 나무다리 통행은 허용
  return true;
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
  Fd.ctx = best;
  return best;
};

/* 미니맵 그리기 (2D) */
W.drawMinimap = function(ctx, size){
  const Fd = F; const s = size / 54; // -27..27
  const m = (x) => size / 2 + x * s;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 1, 0, TAU); ctx.clip();
  ctx.fillStyle = Fd.night ? '#2f4a57' : '#8fd06a'; ctx.fillRect(0, 0, size, size);
  // 숲
  ctx.fillStyle = Fd.night ? '#24443a' : '#5faa4f';
  [[-17, -18, 8.5], [-22, -15, 4], [-13, -21, 4]].forEach(([x, z, r]) => { ctx.beginPath(); ctx.arc(m(x), m(z), r * s, 0, TAU); ctx.fill(); });
  // 들판
  ctx.fillStyle = Fd.night ? '#3a5037' : '#c8e474'; ctx.beginPath(); ctx.arc(m(15), m(-16), 7.5 * s, 0, TAU); ctx.fill();
  // 연못
  ctx.fillStyle = Fd.night ? '#2d6a8c' : '#59c2ee'; ctx.beginPath(); ctx.arc(m(Fd.POND.x), m(Fd.POND.z), Fd.POND.r * s, 0, TAU); ctx.fill();
  // 광장
  ctx.fillStyle = Fd.night ? '#6d6a62' : '#efe0bb'; ctx.beginPath(); ctx.arc(m(0), m(0), 13.4 * s, 0, TAU); ctx.fill();
  // 투기장
  ctx.fillStyle = '#d8b98a'; ctx.beginPath(); ctx.arc(m(22.5), m(7.8), 6.2 * s, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8f7a55'; ctx.lineWidth = 1.5; ctx.stroke();
  // 카페
  ctx.fillStyle = '#e08a5c'; ctx.fillRect(m(Fd.CAFE.x) - 3.2 * s, m(Fd.CAFE.z) - 3.2 * s, 6.4 * s, 6.4 * s);
  // 분수
  ctx.fillStyle = '#7fd4f5'; ctx.beginPath(); ctx.arc(m(0), m(-2.5), 1.9 * s, 0, TAU); ctx.fill();
  // 야생 펫 점
  const pulse = 0.6 + 0.4 * Math.sin(Fd.t * 5);
  Fd.wild.forEach(w => {
    if (w.night && !Fd.night) return;
    ctx.fillStyle = w.night ? 'rgba(160,220,255,' + (0.5 + 0.5 * pulse) + ')' : 'rgba(255,214,90,' + (0.55 + 0.45 * pulse) + ')';
    ctx.beginPath(); ctx.arc(m(w.x), m(w.z), 2.4, 0, TAU); ctx.fill();
  });
  // 플레이어 화살표
  const px = m(Fd.player.x), pz = m(Fd.player.z);
  ctx.translate(px, pz); ctx.rotate(-Fd.player.facing + Math.PI);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1b2436'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4.5, 5); ctx.lineTo(0, 2.5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  // N 마크
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', size / 2, 11);
};


/* ================================================================== 내 카페 (실내) */
const C = W.cafe = {
  scene: null, cam: null, fx: null, t: 0,
  pets: [], visitors: [], furnGroup: null, furnMeshes: [],
  tipTimers: {}, coins: [], fedT: 0, bounce: [],
  W: 14.6, D: 10.4
};
W.buildCafeScene = function(){
  const Cf = C; const sc = new THREE.Scene(); Cf.scene = sc;
  sc.background = new THREE.Color(0xf3e2c6);
  if (W.envTex) sc.environment = W.envTex;
  const cam = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 120); Cf.cam = cam;
  const hemi = new THREE.HemisphereLight(0xfff4e2, 0xc79a6d, 0.4); sc.add(hemi);
  const amb = new THREE.AmbientLight(0xffe9d0, 0.06); sc.add(amb);
  const sun = new THREE.DirectionalLight(0xffe7c4, 0.85); sun.position.set(2.5, 9, 7.5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -9; sun.shadow.camera.right = 9; sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -9; sun.shadow.camera.near = 1; sun.shadow.camera.far = 40; sun.shadow.bias = -0.0014; sun.shadow.normalBias = 0.03;
  sc.add(sun); Cf.sun = sun;
  const p1 = new THREE.PointLight(0xffc27a, 0.75, 12, 2); p1.position.set(-3.2, 2.9, 0.5); sc.add(p1);
  const p2 = new THREE.PointLight(0xffd08c, 0.7, 12, 2); p2.position.set(3.2, 2.9, -1.2); sc.add(p2);
  Cf.plights = [p1, p2];
  const HW = Cf.W / 2, HD = Cf.D / 2; // 7.3, 5.2
  // 바닥 (플랭크)
  const floorTex = W.tex.plank.clone(); floorTex.needsUpdate = true; floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(5, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(Cf.W, Cf.D), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78, envMapIntensity: 0.35 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
  // 벽 (뒤 + 좌 + 우) — 따뜻한 아이보리
  const wallMat = new THREE.MeshStandardMaterial({ map: (() => { const t = W.tex.wall.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1.6); return t; })(), roughness: 0.92, envMapIntensity: 0.25 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(Cf.W, 4.2), wallMat); back.position.set(0, 2.1, -HD); back.receiveShadow = true; sc.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(Cf.D, 4.2), wallMat); left.rotation.y = Math.PI / 2; left.position.set(-HW, 2.1, 0); left.receiveShadow = true; sc.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(Cf.D, 4.2), wallMat); right.rotation.y = -Math.PI / 2; right.position.set(HW, 2.1, 0); right.receiveShadow = true; sc.add(right);
  // 바닥 걸레받이
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xcf9a64, roughness: 0.7 });
  const bt = new THREE.Mesh(new THREE.BoxGeometry(Cf.W, 0.22, 0.12), trimMat); bt.position.set(0, 0.11, -HD + 0.06); sc.add(bt);
  const lt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, Cf.D), trimMat); lt.position.set(-HW + 0.06, 0.11, 0); sc.add(lt);
  const rt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, Cf.D), trimMat); rt.position.set(HW - 0.06, 0.11, 0); sc.add(rt);
  // 창문 (뒤벽) — 햇살 가득한 풍경
  const winTex = canvasTex(256, 160, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fc8f8'); g.addColorStop(0.6, '#c9ecff'); g.addColorStop(1, '#bfe08a');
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
  Cf.fx = W.createFX(sc);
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
    const opt = {};
    if (def.size && def.size.h) opt.h = def.size.h; else if (def.size && def.size.w) opt.w = def.size.w; else opt.h = 1;
    if (id === 'rug') opt.w = 2.6;
    const o = W.cloneGltf(gltf, opt);
    const lv = (g.furniture[id] && g.furniture[id].lv) || 1;
    const wrap = new THREE.Group();
    o.model.position.x = 0; o.model.position.z = 0;
    if (id === 'rug') { o.model.rotation.x = 0; o.model.position.y = Math.max(0.03, o.model.position.y + 0.02); }
    wrap.add(o.model);
    if (def.golden) { o.model.traverse(m => { if (m.isMesh && m.material && m.material.color) { m.material.color.lerp(new THREE.Color(0xffd45e), 0.35); if (m.material.emissive) { m.material.emissive = new THREE.Color(0x7a5200); m.material.emissiveIntensity = 0.25; } } }); }
    if (lv > 1) { wrap.scale.setScalar(1 + (lv - 1) * 0.07); }
    wrap.position.set(pos.x, 0, pos.z);
    wrap.rotation.y = kind === 'corner' ? (pos.x < 0 ? 0.5 : -0.5) : (id === 'chair' ? (idx % 2 ? 0.4 : -0.4) : 0);
    Cf.furnGroup.add(wrap);
    Cf.furnMeshes.push({ id, slot, wrap, pos, lv, bounce: id === newId ? 1 : 0 });
  });
};

/* 카페 입장: 수집한 펫들이 돌아다니고, 손님 펫이 놀러 옴 */
W.spawnCafePets = function(){
  const Cf = C; if (!Cf.petsGroup) return;
  while (Cf.petsGroup.children.length) { const ch = Cf.petsGroup.children.pop(); Cf.petsGroup.remove(ch); }
  Cf.pets.forEach(p => { try { p.pet.dispose(); } catch (e) {} });
  Cf.pets = []; Cf.visitors = [];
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
    Cf.visitors.push({ pet, x: px, z: pz, tx: px, tz: pz, wait: rand(0.5, 2), ph: i * 2.1 });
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
  if (Cf.plights) { Cf.plights[0].intensity = 0.68 + 0.08 * Math.sin(t * 5.2); Cf.plights[1].intensity = 0.64 + 0.08 * Math.sin(t * 4.3 + 1); }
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
      // 새 목표
      p.tx = rand(-4.8, 4.8); p.tz = rand(-2.8, 3.0); p.wait = rand(1.6, 4.2);
      if (Math.hypot(p.tx - p.x, p.tz - p.z) < 0.8) p.wait = 0.4;
    }
    const dx = p.tx - p.x, dz = p.tz - p.z, dist = Math.hypot(dx, dz);
    let moving = false;
    if (dist > 0.15) { const sp = 1.5; const k = Math.min(dist, sp * dt); p.x += dx / dist * k; p.z += dz / dist * k; moving = true;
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
      g.coins += amt; g.totalTips += amt; g.tipsCollected += 1;
      if (Cf.fx) { Cf.fx.burst(p.x, 0.9 + hop, p.z, { color: 0xffd45e, count: 8, speed: 1.4, up: 2.2, size: 0.24, life: 0.55, tex: 'circle_03' }); Cf.fx.ring(p.x, p.z, { color: 0xffd45e, r0: 0.2, r1: 1.2, life: 0.4 }); }
      if (typeof W.onTip === 'function') W.onTip(amt, p.x, p.z);
    }
  }
  // 손님 펫
  for (let i = 0; i < Cf.visitors.length; i++) {
    const v = Cf.visitors[i]; v.wait -= dt;
    if (v.wait <= 0) { v.tx = rand(-5.2, 5.2); v.tz = rand(-3.0, 3.4); v.wait = rand(2, 4.5); }
    const dx = v.tx - v.x, dz = v.tz - v.z, dist = Math.hypot(dx, dz); let moving = false;
    if (dist > 0.15) { const k = Math.min(dist, 1.2 * dt); v.x += dx / dist * k; v.z += dz / dist * k; moving = true; let dd = Math.atan2(dx, dz) - v.pet.group.rotation.y; while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU; v.pet.group.rotation.y += dd * Math.min(1, dt * 7); }
    v.pet.group.position.set(v.x, Math.abs(Math.sin(t * 4.6 + v.ph)) * (moving ? 0.13 : 0.04), v.z);
    v.pet.play(moving ? 'walk' : 'idle'); v.pet.update(dt); W.spinPetDecor(v.pet, t + i * 2);
  }
  // 카메라 (실내를 꽉 채우는 따뜻한 프레이밍)
  const asp = window.innerWidth / window.innerHeight; const portrait = asp < 0.85;
  Cf.cam.fov = portrait ? 66 : 46; Cf.cam.aspect = asp; Cf.cam.updateProjectionMatrix();
  Cf.cam.position.set(Math.sin(t * 0.25) * 0.25, portrait ? 6.0 : 4.9, portrait ? 12.2 : 10.2);
  Cf.cam.lookAt(0, portrait ? 0.85 : 1.0, portrait ? 0.4 : -0.6);
  renderer.toneMappingExposure = 0.86;
  if (Cf.fx) Cf.fx.update(dt);
};

/* ================================================================== 결투장 */
const A = W.arena = {
  scene: null, cam: null, fx: null, t: 0,
  state: 'idle', cup: null, mode: 1, vsT: 0,
  fighters: [], team: [], bench: [], round: 1, result: null,
  hitstop: 0, kick: 0, kickDir: 1, rushCd: 0, swapCd: 0, heals: 2, maxHeals: 2,
  sparkleDust: [], winT: 0, loseT: 0, log: []
};
W.buildArenaScene = function(){
  const Ar = A; const sc = new THREE.Scene(); Ar.scene = sc;
  sc.fog = new THREE.Fog(0xd4ecff, 30, 90);
  if (W.envTex) sc.environment = W.envTex;
  sc.add(makeSky([0x3f9fe8, 0xa4ddff, 0xfff0d2]));
  const hemi = new THREE.HemisphereLight(0xe6f4ff, 0xd9b98a, 0.42); sc.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.15); sun.position.set(-5, 11, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -11; sun.shadow.camera.right = 11; sun.shadow.camera.top = 11; sun.shadow.camera.bottom = -11; sun.shadow.camera.near = 1; sun.shadow.camera.far = 40; sun.shadow.bias = -0.0014; sun.shadow.normalBias = 0.03;
  sc.add(sun);
  const cam = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 420); Ar.cam = cam;
  // 모래 바닥
  const sandTex = W.tex.sand.clone(); sandTex.needsUpdate = true; sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping; sandTex.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9.6, 48), new THREE.MeshStandardMaterial({ map: sandTex, color: 0xf2d5a4, roughness: 0.92, envMapIntensity: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
  // 중앙 원형 마크
  const mark = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.45, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
  mark.rotation.x = -Math.PI / 2; mark.position.y = 0.02; sc.add(mark);
  // 콜로세움 벽 (안쪽이 보이게 DoubleSide)
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(9.7, 9.7, 2.6, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8cbb2, roughness: 0.88, side: THREE.BackSide, envMapIntensity: 0.3 }));
  wall.position.y = 1.3; wall.receiveShadow = true; sc.add(wall);
  // 기둥 12개
  const colMat = new THREE.MeshStandardMaterial({ color: 0xe2d7c0, roughness: 0.82, envMapIntensity: 0.35 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.26; const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 4.2, 12), colMat); col.position.set(Math.cos(a) * 9.5, 2.1, Math.sin(a) * 9.5); col.castShadow = true; sc.add(col); const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.28, 1.0), colMat); cap.position.set(Math.cos(a) * 9.5, 4.25, Math.sin(a) * 9.5); sc.add(cap); }
  // 현수막 (빨강/파랑)
  const banR = new THREE.MeshStandardMaterial({ color: 0xe25a4e, roughness: 0.8, side: THREE.DoubleSide });
  const banB = new THREE.MeshStandardMaterial({ color: 0x4f8fe0, roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.55; const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), i % 2 ? banR : banB); b.position.set(Math.cos(a) * 9.45, 2.6, Math.sin(a) * 9.45); b.lookAt(0, 2.6, 0); sc.add(b); }
  // 화톳불 (양쪽)
  [[-6.4, 0.0], [6.4, 0.0]].forEach(([x, z]) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0x7a6a58, roughness: 0.9 })); base.position.set(x, 0.25, z); sc.add(base);
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.flame_02 || null, color: 0xffa03c, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); fl.position.set(x, 0.95, z); fl.scale.setScalar(1.15); sc.add(fl); (Ar.flames = Ar.flames || []).push(fl);
  });
  Ar.fx = W.createFX(sc);
  Ar.camShake = 0; Ar.camZoom = 0;
  return sc;
};

/* 전투 생성 */
function makeFighter(side, ent, lane, homeX, z){
  const key = ent.key; const def = D.PETS[key];
  const pet = W.makePet(key, { height: 1.22 });
  W.addPetDecor(pet, def.rarity, ent.aura || 'none');
  pet.group.position.set(homeX, 0, z);
  pet.group.rotation.y = side === 'p' ? Math.PI / 2 : -Math.PI / 2;
  A.scene.add(pet.group);
  return {
    side, key, ent, uid: ent.uid || null, name: def.ko, lvl: ent.lvl || 1,
    maxHp: D.petMaxHp(ent), hp: D.petMaxHp(ent), atk: D.petAtk(ent), spd: D.petSpeed(ent),
    x: homeX, z, homeX, hz: z, lane,
    pet, state: 'idle', stateT: 0, cd: 0.8 + lane * 0.35 + (side === 'e' ? 0.3 : 0), target: null,
    ko: false, flashT: 0, knockV: 0, knockX: 0, knockZ: 0, lungeFrom: null, lungeTo: null, dmgMul: 1, focus: lane === 0,
    hopPh: Math.random() * 6, hideT: 0
  };
}
function clearArenaFighters(){
  A.fighters.forEach(f => { try { A.scene.remove(f.pet.group); f.pet.dispose(); } catch (e) {} });
  A.fighters = [];
  A.sparkleDust.forEach(s => { try { A.scene.remove(s.sp); } catch (e) {} }); A.sparkleDust = [];
}

/* 컵 도전 시작 (UI에서 호출) */
W.arenaStart = function(cupId, teamUids){
  const Ar = A; const cup = D.CUP_BY_ID[cupId]; if (!cup) return { ok: false, reason: 'cup' };
  if (!D.cupUnlocked(cupId)) return { ok: false, reason: 'locked' };
  if (!Ar.scene) W.buildArenaScene();
  clearArenaFighters();
  Ar.cup = cup; Ar.mode = cup.mode; Ar.round = 1; Ar.result = null; Ar.vsT = 0; Ar.hitstop = 0; Ar.kick = 0; Ar.camZoom = 0; Ar.camShake = 0;
  Ar.rushCd = 0; Ar.swapCd = 0; Ar.heals = 2; Ar.maxHeals = 2; Ar.winT = 0; Ar.loseT = 0;
  const g = D.game;
  // 플레이어 팀: 지정 uid → 없으면 파티
  let uids = (teamUids && teamUids.length ? teamUids : g.party).slice(0, cup.mode);
  let ents = uids.map(D.petByUid).filter(Boolean);
  if (!ents.length) ents = [D.leader()].filter(Boolean);
  if (!ents.length) return { ok: false, reason: 'nopet' };
  Ar.team = ents.map(e => e.uid);
  Ar.bench = g.captured.filter(c => !Ar.team.includes(c.uid)).slice(0, 6).map(c => c.uid);
  if (cup.mode === 1) {
    const lanes = [0];
    Ar.fighters.push(makeFighter('p', ents[0], 0, -2.05, 0));
    Ar.fighters.push(makeFighter('e', { key: cup.rival[0].key, lvl: cup.rival[0].lvl, aura: 'none' }, 0, 2.05, 0));
  } else {
    const lanes = [-1.9, 0, 1.9];
    for (let i = 0; i < 3; i++) {
      const pe = ents[i] || ents[ents.length - 1];
      Ar.fighters.push(makeFighter('p', pe, i, -2.05 - (i === 1 ? 0.35 : 0), lanes[i]));
      const rv = cup.rival[i] || cup.rival[cup.rival.length - 1];
      Ar.fighters.push(makeFighter('e', { key: rv.key, lvl: rv.lvl, aura: 'none' }, i, 2.05 + (i === 1 ? 0.35 : 0), lanes[i]));
    }
  }
  Ar.state = 'vs'; Ar.vsT = 2.2;
  Ar.log = [];
  return { ok: true, cup: cup.id, mode: cup.mode };
};

function fighterTarget(f){ const list = A.fighters.filter(o => o.side !== f.side && !o.ko); if (!list.length) return null; if (f.lane != null && A.mode === 3) { const same = list.find(o => o.lane === f.lane); if (same) return same; } let best = null, bd = 1e9; for (const o of list) { const d = Math.abs(o.z - f.z) + Math.abs(o.x - f.x) * 0.2; if (d < bd) { bd = d; best = o; } } return best; }
function doHit(att, tgt, mul){
  const dmg = Math.max(1, Math.round(att.atk * (mul || 1) * (0.92 + Math.random() * 0.16)));
  tgt.hp = Math.max(0, tgt.hp - dmg);
  tgt.flashT = 0.16; tgt.knockV = 5.8; tgt.knockX = Math.sign(tgt.x - att.x) || 1; tgt.knockZ = 0;
  A.hitstop = 0.075; A.kick = 0.32; A.kickDir = Math.random() < 0.5 ? 1 : -1; A.camShake = 0.18;
  const el = D.ELEM[D.PETS[tgt.key].elem] || D.ELEM.leaf;
  const elA = D.ELEM[D.PETS[att.key].elem] || D.ELEM.leaf;
  if (A.fx) {
    A.fx.burst((att.x + tgt.x) / 2, 0.85, tgt.z, { color: elA.color, count: 12, speed: 3.2, up: 2.4, size: 0.28, life: 0.55, tex: 'star_01' });
    A.fx.ring(tgt.x, tgt.z, { color: elA.color, r0: 0.3, r1: 1.9, life: 0.36 });
  }
  const Sfx = window.GameAudio; try { Sfx && Sfx.clash && Sfx.clash({ heavy: dmg > att.atk * 1.2, vol: 0.85 }); } catch (e) {}
  A.log.push({ t: A.t, att: att.key, tgt: tgt.key, dmg, hp: tgt.hp });
  if (tgt.hp <= 0) killFighter(tgt);
  return dmg;
}
function killFighter(f){
  f.ko = true; f.state = 'ko'; f.stateT = 0.9; f.pet.play('idle');
  if (A.fx) { A.fx.burst(f.x, 0.9, f.z, { color: 0xffe9a8, count: 22, speed: 3.0, up: 3.0, size: 0.32, life: 0.9, tex: 'star_06' }); A.fx.ring(f.x, f.z, { color: 0xffd45e, r0: 0.4, r1: 2.6, life: 0.6 }); }
  // 반짝이는 먼지 영구 잔류 (KO 자리)
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.ASSETS.vfx.spark_01 || null, color: 0xffe9a8, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  sp.position.set(f.x, 0.35, f.z); sp.scale.setScalar(0.3); A.scene.add(sp);
  A.sparkleDust.push({ sp, ph: Math.random() * 6 });
  try { window.GameAudio && window.GameAudio.voice && window.GameAudio.voice('ko', { vol: 0.8, gap: 0 }); } catch (e) {}
}

W.arenaRush = function(){
  const Ar = A; if (Ar.state !== 'fight' || Ar.rushCd > 0) return false;
  const att = Ar.fighters.find(f => f.side === 'p' && !f.ko && f.focus) || Ar.fighters.find(f => f.side === 'p' && !f.ko);
  if (!att) return false;
  const tgt = fighterTarget(att); if (!tgt) return false;
  const sig = D.signatureOf(att.ent);
  const col = (D.ELEM[D.PETS[att.key].elem] || D.ELEM.leaf).color;
  Ar.rushCd = 3.2; Ar.camZoom = 1; Ar.camShake = 0.3; Ar.rushName = sig.name; Ar.rushUnlocked = sig.unlocked;
  att.state = 'lunge'; att.stateT = 0; att.target = tgt; att.dmgMul = sig.mult; att.rushT = 0.3;
  att.lungeFrom = { x: att.x, z: att.z }; att.lungeTo = { x: tgt.x + (att.side === 'p' ? -0.85 : 0.85), z: tgt.z };
  if (Ar.fx) { Ar.fx.burst(att.x, 0.9, att.z, { color: sig.unlocked ? col : 0xffffff, count: sig.unlocked ? 20 : 14, speed: 2.8, up: 2.4, size: 0.32, tex: 'star_08' }); Ar.fx.ring(att.x, att.z, { color: sig.unlocked ? col : 0xffd45e, r0: 0.4, r1: 2.4, life: 0.42 }); }
  Ar.log.push({ t: Ar.t, rush: att.key, move: sig.name, unlocked: sig.unlocked, mult: sig.mult });
  try { window.GameAudio && window.GameAudio.voice && window.GameAudio.voice('cheer', { vol: 0.95, gap: 0 }); if (sig.unlocked && window.GameAudio.spell) window.GameAudio.spell(); } catch (e) {}
  return true;
};
W.arenaHeal = function(){
  const Ar = A; if (Ar.state !== 'fight' || Ar.heals <= 0) return false;
  const alive = Ar.fighters.filter(f => f.side === 'p' && !f.ko); if (!alive.length) return false;
  alive.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
  const f = alive[0]; const amt = Math.ceil(f.maxHp * 0.28);
  f.hp = Math.min(f.maxHp, f.hp + amt); Ar.heals--;
  if (Ar.fx) { Ar.fx.burst(f.x, 0.9, f.z, { color: 0x8ce690, count: 16, speed: 1.8, up: 2.6, size: 0.3, life: 0.75, tex: 'magic_01' }); Ar.fx.ring(f.x, f.z, { color: 0x8ce690, r0: 0.3, r1: 1.8, life: 0.5 }); }
  try { window.GameAudio && window.GameAudio.petHappy && window.GameAudio.petHappy(); } catch (e) {}
  Ar.log.push({ t: Ar.t, heal: f.key, amt });
  return true;
};
W.arenaSwap = function(){
  const Ar = A; if (Ar.state !== 'fight' || Ar.swapCd > 0) return false;
  // 벤치에서 건강한 친구로 교체 (1:1은 출전 pet 교체, 3:3은 가장 피곤한 아군 교체)
  if (!Ar.bench.length) return false;
  const benchEnt = Ar.bench.map(D.petByUid).filter(Boolean)[0]; if (!benchEnt) return false;
  let out;
  if (Ar.mode === 1) out = Ar.fighters.find(f => f.side === 'p' && !f.ko);
  else { const alive = Ar.fighters.filter(f => f.side === 'p' && !f.ko); alive.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp)); out = alive[0]; }
  if (!out) return false;
  const lane = out.lane, hx = out.homeX, hz = out.hz;
  if (Ar.fx) { Ar.fx.burst(out.x, 0.9, out.z, { color: 0xd8ecff, count: 18, speed: 2.6, up: 2.4, size: 0.3, tex: 'smoke_03' }); }
  Ar.scene.remove(out.pet.group); out.pet.dispose();
  Ar.bench = Ar.bench.filter(u => u !== benchEnt.uid);
  Ar.team.push(benchEnt.uid);
  const nf = makeFighter('p', benchEnt, lane, hx, hz); nf.focus = true; nf.cd = 0.5;
  const idx = Ar.fighters.indexOf(out); Ar.fighters[idx] = nf;
  Ar.swapCd = 2.2;
  if (Ar.fx) { Ar.fx.ring(nf.x, nf.z, { color: 0x8fd3ff, r0: 0.3, r1: 2.0, life: 0.5 }); }
  try { window.GameAudio && window.GameAudio.capturePop && window.GameAudio.capturePop(); } catch (e) {}
  Ar.log.push({ t: Ar.t, swap: nf.key });
  return true;
};

function finishArena(win){
  const Ar = A; const g = D.game; const cup = Ar.cup;
  Ar.state = win ? 'win' : 'lose';
  if (win) {
    const first = !g.trophies[cup.id];
    g.streak = Math.max(0, g.streak || 0) + 1; g.bestStreak = Math.max(g.bestStreak || 0, g.streak);
    const streakMult = Math.min(3, g.streak);              // 연승 ×1 / ×2 / ×3
    const rareOdds = Math.min(0.65, 0.10 + 0.15 * streakMult); // 연승이 높을수록 희귀 친구 추가 확률 ↑
    g.trophies[cup.id] = true; g.cupsWon[cup.id] = (g.cupsWon[cup.id] || 0) + 1; g.battlesWon += 1;
    const baseCoins = first ? cup.reward.coins : Math.round(cup.reward.coins * 0.5);
    const coins = Math.round(baseCoins * streakMult);
    const treats = first ? cup.reward.treats : Math.max(1, Math.floor(cup.reward.treats / 2));
    g.coins += coins; g.treats += treats;
    let pet = null;
    if (first && cup.reward.pet && !D.hasPet(cup.reward.pet)) { pet = D.grantPet(cup.reward.pet); }
    // 연승 희귀 친구 보너스 (도감에 없는 rare/legendary 한 마리)
    let bonusPet = null;
    if (Math.random() < rareOdds) {
      const pool = D.PET_KEYS.filter(k => ['rare', 'legendary'].includes(D.PETS[k].rarity) && !D.hasPet(k) && !(first && cup.reward.pet === k));
      if (pool.length) { const bk = pool[(Math.random() * pool.length) | 0]; const be = D.grantPet(bk); if (be && !be.dup) bonusPet = bk; }
      else g.treats += 1;
    }
    if (first && cup.id === 'bronze') D.advanceStory('battle');
    D.save();
    Ar.result = { win: true, cup: cup.id, first, coins, baseCoins, treats, streakMult, streak: g.streak, rareOdds: +rareOdds.toFixed(2), petKey: pet && !pet.dup ? cup.reward.pet : null, dupPet: !!(pet && pet.dup), bonusPet, storyAdvanced: first && cup.id === 'bronze', trainer: cup.trainer ? cup.trainer.name : '' };
    if (WIN_HOOK) { try { WIN_HOOK(Ar.result); } catch (e) {} }
  } else {
    const had = g.streak || 0; g.streak = 0; D.save();
    Ar.result = { win: false, cup: cup.id, streakBroken: had > 0, hadStreak: had, trainer: cup.trainer ? cup.trainer.name : '' };
    if (LOSE_HOOK) { try { LOSE_HOOK(Ar.result); } catch (e) {} }
  }
  try { window.GameAudio && (win ? window.GameAudio.victory && window.GameAudio.victory() : window.GameAudio.koCall && window.GameAudio.koCall()); } catch (e) {}
}
let WIN_HOOK = null, LOSE_HOOK = null;
W.onArenaEnd = function(winFn, loseFn){ WIN_HOOK = winFn; LOSE_HOOK = loseFn; };

W.updateArena = function(dt){
  const Ar = A; if (!Ar.scene) return;
  Ar.t += dt;
  // 화톳불 일렁임
  if (Ar.flames) Ar.flames.forEach((f, i) => { f.material.opacity = 0.8 + 0.18 * Math.sin(Ar.t * 9 + i * 2); f.scale.setScalar(1.05 + 0.14 * Math.sin(Ar.t * 7 + i)); });
  // 카메라 연출
  Ar.kick = Math.max(0, Ar.kick - dt * 2.4); Ar.camShake = Math.max(0, Ar.camShake - dt * 1.6); Ar.camZoom = Math.max(0, Ar.camZoom - dt * 1.8);
  Ar.rushCd = Math.max(0, Ar.rushCd - dt); Ar.swapCd = Math.max(0, Ar.swapCd - dt);
  const asp = window.innerWidth / window.innerHeight; const portrait = asp < 0.85;
  Ar.cam.fov = (portrait ? 62 : 44) - Ar.camZoom * 6; Ar.cam.aspect = asp; Ar.cam.updateProjectionMatrix();
  const sh = Ar.camShake * 0.5;
  Ar.cam.position.set(Math.sin(Ar.t * 37) * sh * 0.35, (portrait ? 3.3 : 3.0) + Math.cos(Ar.t * 41) * sh * 0.25, (portrait ? 9.9 : 8.8) - Ar.camZoom * 0.6);
  Ar.cam.lookAt(0, 0.9, 0);
  if (Ar.state === 'vs') {
    Ar.vsT -= dt;
    if (Ar.vsT <= 0) { Ar.state = 'fight'; Ar.log.push({ t: Ar.t, event: 'fight' }); try { window.GameAudio && window.GameAudio.annFight && window.GameAudio.annFight(); } catch (e) {} }
  }
  // 전투 시뮬레이션 (hitstop 중 정지)
  if (Ar.hitstop > 0) { Ar.hitstop -= dt; }
  else if (Ar.state === 'fight') {
    const pd = dd => {}; // noop
    for (let i = 0; i < Ar.fighters.length; i++) {
      const f = Ar.fighters[i];
      // 넉백
      if (f.knockV > 0.05) { f.x += f.knockX * f.knockV * dt; f.knockV *= Math.pow(0.02, dt); if (Math.abs(f.x - f.homeX) > 1.6) { f.knockV = 0; } }
      if (f.flashT > 0) { f.flashT -= dt; const on = f.flashT > 0; for (let m = 0; m < f.pet.mats.length; m++) { const mm = f.pet.mats[m]; if (mm.emissive) { if (on) { mm.emissive.setHex(0xffffff); mm.emissiveIntensity = 1.0; } else { mm.emissive.setHex(0x000000); mm.emissiveIntensity = 0; } } } }
      if (f.state === 'ko') {
        f.stateT -= dt;
        // 데굴데굴 튕겨 넘어지며 사라짐 (넉백 반동)
        const u = clamp(1 - f.stateT / 0.9, 0, 1);
        f.pet.group.rotation.z = u * Math.PI * 0.6 * (f.side === 'p' ? 1 : -1); f.pet.group.position.y = Math.max(0, Math.sin(u * Math.PI) * 0.75);
        f.pet.group.position.x = f.x; f.pet.group.position.z = f.z;
        const sh = Math.max(0.001, 1 - Math.max(0, (u - 0.55) / 0.45)); f.pet.group.scale.set(sh, sh, sh);
        f.pet.update(dt);
        continue;
      }
      // 복귀 (공격 후 뒤로 물러나며 반동 자세)
      if (f.state === 'return') {
        f.stateT -= dt; const u = clamp(1 - f.stateT / 0.25, 0, 1);
        f.x = lerp(f.lungeTo.x, f.homeX, u); f.z = lerp(f.lungeTo.z, f.hz, u);
        f.pet.group.position.set(f.x, Math.abs(Math.sin(u * Math.PI)) * 0.28, f.z);
        f.pet.group.rotation.x = -0.22 * (1 - u);
        f.pet.group.scale.set(1, 1, 1);
        if (f.stateT <= 0) { f.state = 'idle'; f.cd = 1.15 / f.spd; f.pet.group.rotation.x = 0; }
        f.pet.update(dt); continue;
      }
      if (f.state === 'windup') {
        // 예비 동작: 웅크리며 뒤로 젖힘 (스쿼시 & 리콜)
        f.stateT -= dt; const w = clamp(1 - f.stateT / 0.26, 0, 1);
        const sq = Math.sin(w * Math.PI * 0.5);
        f.pet.group.position.set(f.x - (f.side === 'p' ? -1 : 1) * 0.12 * sq, Math.abs(Math.sin(w * Math.PI)) * 0.14, f.z);
        f.pet.group.rotation.x = -0.55 * sq; f.pet.group.rotation.z = 0.12 * sq * (f.side === 'p' ? 1 : -1);
        f.pet.group.scale.set(1 + 0.14 * sq, 1 - 0.24 * sq, 1 + 0.10 * sq);
        if (f.stateT <= 0) {
          f.target = f.target || fighterTarget(f);
          if (f.target && !f.target.ko) {
            f.lungeFrom = { x: f.x, z: f.z }; f.lungeTo = { x: f.target.x + (f.side === 'p' ? -0.85 : 0.85), z: f.target.z };
            f.state = 'lunge'; f.stateT = 0.17;
          } else { f.state = 'idle'; f.cd = 0.4; f.pet.group.scale.set(1, 1, 1); f.pet.group.rotation.x = 0; f.pet.group.rotation.z = 0; }
        }
        f.pet.update(dt); continue;
      }
      if (f.state === 'lunge') {
        // 돌진: 몸을 앞으로 뻗고 발사체처럼 점프
        f.stateT -= dt; const u = clamp(1 - f.stateT / 0.17, 0, 1);
        f.x = lerp(f.lungeFrom.x, f.lungeTo.x, u); f.z = lerp(f.lungeFrom.z, f.lungeTo.z, u);
        f.pet.group.position.set(f.x, Math.abs(Math.sin(u * Math.PI)) * 0.46, f.z);
        f.pet.group.rotation.x = 0.65 * Math.sin(u * Math.PI) + 0.2;
        f.pet.group.rotation.z = 0;
        f.pet.group.scale.set(1.10, 0.94, 1.16 + (f.rushT > 0 ? 0.18 : 0));
        if (f.stateT <= 0) {
          const tg = f.target;
          if (tg && !tg.ko) doHit(f, tg, f.dmgMul);
          f.dmgMul = 1; f.rushT = 0; f.pet.group.rotation.x = 0; f.pet.group.scale.set(1, 1, 1);
          f.state = 'return'; f.stateT = 0.25; f.target = null;
        }
        f.pet.update(dt); continue;
      }
      // idle
      f.cd -= dt;
      f.x = lerp(f.x, f.homeX, Math.min(1, dt * 3));
      f.z = lerp(f.z, f.hz, Math.min(1, dt * 3));
      f.pet.group.position.set(f.x, Math.abs(Math.sin(Ar.t * 3.4 + f.hopPh)) * 0.08, f.z);
      f.pet.group.rotation.x = f.flashT > 0 ? Math.sin(f.flashT * 46) * 0.18 : 0;
      f.pet.group.rotation.y = f.side === 'p' ? Math.PI / 2 : -Math.PI / 2;
      if (f.flashT > 0) { f.pet.group.scale.set(1.12, 0.9, 1.12); } else { f.pet.group.scale.set(1, 1, 1); }
      if (f.cd <= 0) { const tg = fighterTarget(f); if (tg) { f.target = tg; f.state = 'windup'; f.stateT = 0.26; f.pet.play('run', { restart: true, timeScale: 1.4 }); } else f.cd = 0.3; }
      f.pet.update(dt); W.spinPetDecor(f.pet, Ar.t + i);
    }
    // 승패 판정
    const pAlive = Ar.fighters.some(f => f.side === 'p' && !f.ko);
    const eAlive = Ar.fighters.some(f => f.side === 'e' && !f.ko);
    if (!eAlive && pAlive) { Ar.winT += dt; if (Ar.winT > 0.75) finishArena(true); }
    else if (!pAlive) { Ar.loseT += dt; if (Ar.loseT > 0.75) finishArena(false); }
  } else {
    // VS / 결과: 대기 모션
    for (let i = 0; i < Ar.fighters.length; i++) { const f = Ar.fighters[i]; if (f.ko) continue; f.pet.group.position.set(f.x, Math.abs(Math.sin(Ar.t * 3 + f.hopPh)) * 0.1, f.z); f.pet.update(dt); W.spinPetDecor(f.pet, Ar.t + i); }
  }
  // KO 반짝 먼지
  for (let i = 0; i < Ar.sparkleDust.length; i++) { const s = Ar.sparkleDust[i]; s.sp.material.opacity = 0.55 + 0.35 * Math.sin(Ar.t * 4 + s.ph); s.sp.scale.setScalar(0.26 + 0.08 * Math.sin(Ar.t * 5 + s.ph)); }
  if (Ar.fx) Ar.fx.update(dt);
};


/* 결투장 정리 */
W.arenaClear = function(){
  const Ar = A;
  clearArenaFighters();
  Ar.state = 'idle'; Ar.cup = null; Ar.result = null; Ar.log = [];
};

/* 결투장 상태 스냅샷 (검증용) */
W.arenaState = function(){
  const Ar = A;
  return {
    state: Ar.state, cup: Ar.cup ? Ar.cup.id : null, mode: Ar.mode,
    roundText: Ar.cup ? ('ROUND ' + Ar.round + ' · ' + Ar.cup.ko) : '',
    fighters: Ar.fighters.map(f => ({ side: f.side, key: f.key, name: f.name, lvl: f.lvl, hp: f.hp, maxHp: f.maxHp, ko: f.ko, state: f.state, x: +f.x.toFixed(2), z: +f.z.toFixed(2) })),
    rushCd: +Ar.rushCd.toFixed(2), swapCd: +Ar.swapCd.toFixed(2), heals: Ar.heals, bench: Ar.bench.length,
    result: Ar.result, log: Ar.log.slice(-12), sparkleDust: Ar.sparkleDust.length, hitstop: +Ar.hitstop.toFixed(3),
    streak: D.game.streak || 0, streakMult: Math.min(3, Math.max(1, D.game.streak || 1)), rushName: Ar.rushName || null, rushUnlocked: !!Ar.rushUnlocked,
    trainer: Ar.cup && Ar.cup.trainer ? Ar.cup.trainer : null, vsT: +Ar.vsT.toFixed(2)
  };
};

})(window.CPL);
