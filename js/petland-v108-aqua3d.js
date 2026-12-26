/* 🐾 큐브 펫 랜드 v10.8 — petland-v108-aqua3d.js
   『큐브 펫 아쿠아 먹방』 3D 바다 레이어 (Three.js r149)
   · 100% cute_fish_pack 35종 (assets/models/fish/cute/*.glb) — 구형 fish_pack 7종 근거리 사용 0 (whale.glb 만 먼 안개 실루엣)
   · assets/models/reef/*.glb 25종 — 해저 모래·산호초·다시마 숲(살랑 sway)·암석 아치·난파선
   · 팝 캔디 HSL 색톤 + 3D 눈알 구(Sphere) 그라데이션 CanvasTexture + 표정 5종 + 깜빡임 + Attack 먹방(입 오물오물)
   · 햇빛 기둥(God rays) · 수면 물결 · 깊이 안개(FogExp2) · 기포 파티클 · 군집 물고기 떼(boids) · 포식자 붉은 경계 오라
   · WebGL/GLB 실패 시 안전 폴백: G.a3d.ok=false → 기존 2D 캔버스가 그대로 그림 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, V96 = D.V96, V106 = D.V106;
const V108 = D.V108 = D.V108 || {};
const THREE = window.THREE;

/* ================================================================ 0) 에셋 목록 */
const Q = '?v=37';
const CUTE_BASE = 'assets/models/fish/cute/';
const REEF_BASE = 'assets/models/reef/';
const S = 0.01;                      /* 1px = 0.01 unit (바다 26 x 16 unit) */
const AWW = 2600, AWH = 1600;

/* 게임 아트키 → cute_fish_pack 파일 (전부 cute/*.glb — 구형 fish_pack 사용 0) */
const FISH_MAP = {
  shrimp:  ['tetra', 'cardinal_fish'],
  clown:   ['clownfish', 'zebra_clown_fish'],
  blue_tang: ['blue_tang', 'yellow_tang', 'tang'],
  jelly:   ['butterfly_fish', 'mandarin_fish'],
  turtle:  ['parrot_fish', 'humphead'],
  puffer:  ['puffer', 'cowfish'],
  angler:  ['anglerfish', 'black_lion_fish', 'lionfish'],
  shark:   ['shark', 'tuna', 'red_snapper'],
  orca:    ['goblin_shark', 'sunfish', 'humphead'],
  gold:    ['goldfish', 'blue_goldfish']
};
const CORE_FISH = ['tetra', 'cardinal_fish', 'clownfish', 'zebra_clown_fish', 'blue_tang', 'yellow_tang', 'tang', 'butterfly_fish', 'mandarin_fish', 'parrot_fish', 'humphead', 'puffer', 'cowfish', 'anglerfish', 'black_lion_fish', 'lionfish', 'shark', 'tuna', 'red_snapper', 'goblin_shark', 'sunfish', 'goldfish', 'blue_goldfish'];
/* 35종 전체 (백그라운드 로드) */
const ALL_FISH = CORE_FISH.concat(['armored_catfish', 'betta', 'blobfish', 'coral_grouper', 'flatfish', 'flower_horn', 'koi', 'moorish_idol', 'piranha', 'royal_gramma', 'swordfish', 'turbot', 'yellow_tang', 'cardinal_fish', 'red_snapper'].filter(n => CORE_FISH.indexOf(n) < 0));
const REEF_FILES = ['flat_sand_tile', 'sand_ripple_tile', 'sand_channel_tile', 'turtle_grass_tile', 'seagrass_patch', 'brain_coral', 'table_coral', 'boulder_coral', 'staghorn_coral', 'lettuce_coral', 'sea_fan', 'giant_anemone', 'giant_kelp_stalk', 'kelp_forest_clump', 'kelp_forest', 'sea_lettuce', 'kelp_holdfast', 'reef_wall_straight', 'swim_through_arch', 'reef_wall_overhang', 'reef_wall_corner', 'reef_rock_outcrop', 'reef_boulder_cluster', 'wreck_hull_plate', 'admiralty_anchor'];
const REEF_CORE = ['flat_sand_tile', 'sand_ripple_tile', 'brain_coral', 'table_coral', 'staghorn_coral', 'lettuce_coral', 'sea_fan', 'giant_kelp_stalk', 'kelp_forest_clump', 'kelp_forest', 'swim_through_arch', 'reef_rock_outcrop', 'reef_boulder_cluster', 'wreck_hull_plate', 'admiralty_anchor', 'seagrass_patch', 'giant_anemone'];

/* ================================================================ 1) 상태 */
const A3 = V108.aqua3D = {
  active: false, ok: false, loading: false, failed: false, reason: '',
  renderer: null, scene: null, cam: null, canvas: null, root: null, G: null,
  fishSrc: {}, reefSrc: {}, fishTried: 0, fishReady: 0, fishTotal: ALL_FISH.length, reefReady: 0, reefTotal: REEF_FILES.length,
  coreFishReady: 0, coreReefReady: 0, ents: new Map(), foodEnts: new Map(), rivalEnts: [], friendEnts: new Map(),
  deco: [], hideSpots: [], occluders: [], particles: null, bubblePool: [], rays: [], caustics: [], kelps: [],
  frameNo: 0, frames: 0, lastT: 0, t: 0, timeScale: 1,
  lastEats: 0, chewT: 0, scared: 0, predators: 0, hidden: false, playerExpr: 'normal', heartbeatT: 0,
  audioCtx: null, lastTilt: 0
};

/* ================================================================ 2) 눈알 CanvasTexture (표정 5종) */
let _eyeTex = null;
function eyeTexture(kind){
  try {
    if (_eyeTex) return _eyeTex[kind];
    _eyeTex = {};
    const mk = (draw) => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      x.clearRect(0, 0, 128, 128);
      /* 1) 흰자위 + 다크 림 (영롱한 구형 눈알) */
      let g = x.createRadialGradient(56, 52, 8, 64, 64, 62); g.addColorStop(0, '#ffffff'); g.addColorStop(0.72, '#eef8ff'); g.addColorStop(1, '#b9dcf5');
      x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
      x.lineWidth = 5; x.strokeStyle = '#0b1a33'; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.stroke();
      /* 발그레 볼터치(눈 아래) */
      let bl = x.createRadialGradient(64, 118, 2, 64, 118, 30); bl.addColorStop(0, 'rgba(255,120,150,.42)'); bl.addColorStop(1, 'rgba(255,120,150,0)');
      x.fillStyle = bl; x.beginPath(); x.ellipse(64, 118, 30, 12, 0, 0, Math.PI * 2); x.fill();
      draw(x);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t;
    };
    const iris = (x, r, pupil, hi) => {
      /* 사파이어 네이비 → 스카이블루 영롱 홍채 */
      let g = x.createRadialGradient(64, 56, 2, 64, 66, r); g.addColorStop(0, '#aef4ff'); g.addColorStop(0.35, '#37b6ff'); g.addColorStop(0.72, '#1f5bd6'); g.addColorStop(1, '#0c1b56');
      x.fillStyle = g; x.beginPath(); x.arc(64, 64, r, 0, Math.PI * 2); x.fill();
      x.lineWidth = 3; x.strokeStyle = '#071a3a'; x.beginPath(); x.arc(64, 64, r, 0, Math.PI * 2); x.stroke();
      if (pupil > 0) { x.fillStyle = '#050b1c'; x.beginPath(); x.arc(64, 64, pupil, 0, Math.PI * 2); x.fill(); }
      if (hi) { x.fillStyle = 'rgba(255,255,255,.96)'; x.beginPath(); x.arc(64 - r * 0.36, 64 - r * 0.40, r * 0.26, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(64 + r * 0.34, 64 + r * 0.28, r * 0.11, 0, Math.PI * 2); x.fill(); }
    };
    _eyeTex.normal = mk((x) => { iris(x, 40, 19, true); });
    _eyeTex.blink = mk((x) => {
      x.lineWidth = 9; x.strokeStyle = '#0b1a33'; x.lineCap = 'round'; x.beginPath(); x.arc(64, 54, 40, Math.PI * 0.14, Math.PI * 0.86); x.stroke();
      x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(64, 68, 26, Math.PI * 0.2, Math.PI * 0.8); x.stroke();
    });
    _eyeTex.happy = mk((x) => {
      x.lineWidth = 10; x.strokeStyle = '#0b1a33'; x.lineCap = 'round';
      x.beginPath(); x.arc(64, 78, 40, Math.PI * 1.16, Math.PI * 1.84); x.stroke();
      x.lineWidth = 4; x.strokeStyle = '#37b6ff'; x.beginPath(); x.arc(64, 80, 31, Math.PI * 1.2, Math.PI * 1.8); x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(50, 46, 6, 0, Math.PI * 2); x.fill();
    });
    _eyeTex.scared = mk((x) => {
      iris(x, 23, 9, true);
      x.lineWidth = 6; x.strokeStyle = '#0b1a33'; x.lineCap = 'round';
      x.beginPath(); x.moveTo(26, 22); x.lineTo(54, 32); x.moveTo(102, 22); x.lineTo(74, 32); x.stroke();
      /* 땀방울 */
      x.fillStyle = '#8fdcff'; x.strokeStyle = '#1b5b9a'; x.lineWidth = 3; x.beginPath(); x.moveTo(104, 76); x.quadraticCurveTo(116, 96, 104, 106); x.quadraticCurveTo(92, 96, 104, 76); x.closePath(); x.fill(); x.stroke();
    });
    _eyeTex.angry = mk((x) => {
      iris(x, 36, 15, true);
      /* 치켜 올라간 눈매 */
      x.fillStyle = '#0b1a33'; x.beginPath(); x.moveTo(14, 10); x.lineTo(118, 34); x.lineTo(118, 0); x.lineTo(14, 0); x.closePath(); x.fill();
      x.lineWidth = 8; x.strokeStyle = '#0b1a33'; x.lineCap = 'round'; x.beginPath(); x.moveTo(18, 20); x.lineTo(58, 42); x.stroke();
      x.beginPath(); x.moveTo(110, 24); x.lineTo(74, 42); x.stroke();
      x.fillStyle = '#ff5a4a'; x.beginPath(); x.arc(40, 50, 5, 0, Math.PI * 2); x.fill();
    });
    return _eyeTex[kind];
  } catch (e) { return null; }
}

/* ================================================================ 3) 팝 캔디 색톤 + 눈알 구 추출 */
function popCandy(mat){
  try {
    if (!mat.color) return mat;
    const hsl = { h: 0, s: 0, l: 0 }; mat.color.getHSL(hsl);
    const s = Math.min(1, Math.max(hsl.s * 1.48, 0.62));
    const l = Math.min(0.84, Math.max(hsl.l * 1.38 + 0.05, 0.22));
    mat.color.setHSL(hsl.h, s, l);
    mat.roughness = 0.42; mat.metalness = 0.04;
    if (mat.emissive) { mat.emissive.setHSL(hsl.h, s, Math.min(0.5, l * 0.5)); mat.emissiveIntensity = 0.12; }
    mat.needsUpdate = true;
  } catch (e) {}
  return mat;
}
const _eyeRe = /eye|pupil/i;
function prepFishTemplate(gltf, key){
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene); const sz = new THREE.Vector3(); box.getSize(sz);
  const maxDim = Math.max(0.001, sz.x, sz.y, sz.z);
  const norm = 1 / maxDim;
  scene.scale.multiplyScalar(norm); scene.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(scene); const ctr = new THREE.Vector3(); box2.getCenter(ctr);
  scene.position.sub(ctr); scene.updateMatrixWorld(true);
  const eyeInfos = [];
  scene.traverse((o) => {
    if (!o.isMesh && !o.isSkinnedMesh) return;
    o.frustumCulled = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const isEye = mats.some(m => m && (_eyeRe.test(m.name || '') || _eyeRe.test(o.name || '')));
    if (isEye) {
      /* 눈 메시에서 좌/우 클러스터 중심·반지름 추출 (실제 3D 눈 구 배치용) */
      try {
        const pa = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
        if (pa) {
          let sx = 0; for (let i = 0; i < pa.count; i++) sx += pa.getX(i); sx = sx / Math.max(1, pa.count) || 0;
          const clusters = {};
          for (let i = 0; i < pa.count; i++) {
            const gx = pa.getX(i), gy = pa.getY(i), gz = pa.getZ(i);
            const side = gx >= sx ? 'R' : 'L';
            const c = clusters[side] || (clusters[side] = { n: 0, x: 0, y: 0, z: 0, minx: 1e9, maxx: -1e9, miny: 1e9, maxy: -1e9, minz: 1e9, maxz: -1e9 });
            c.n++; c.x += gx; c.y += gy; c.z += gz;
            if (gx < c.minx) c.minx = gx; if (gx > c.maxx) c.maxx = gx;
            if (gy < c.miny) c.miny = gy; if (gy > c.maxy) c.maxy = gy;
            if (gz < c.minz) c.minz = gz; if (gz > c.maxz) c.maxz = gz;
          }
          const keys = Object.keys(clusters);
          keys.forEach((k) => {
            const c = clusters[k]; if (c.n < 3) return;
            const cx = c.x / c.n, cy = c.y / c.n, cz = c.z / c.n;
            const rx = (c.maxx - c.minx) / 2, ry = (c.maxy - c.miny) / 2, rz = (c.maxz - c.minz) / 2;
            const rad = Math.max(rx, ry, rz, 0.0004) * 1.08;
            eyeInfos.push({ parent: o.parent, pos: [cx, cy, cz], r: rad, dir: [k === 'R' ? 1 : -1, -0.42, 0.18], meshName: o.name || '', side: k });
          });
        }
      } catch (e) {}
      o.visible = false; o.userData._isEye = true;
      return;
    }
    const nm = (o.name || '').toLowerCase();
    if (/teeth|tooth/.test(nm)) { /* 이빨까지 팝 캔디로 물들이면 안 됨 */ }
    if (Array.isArray(o.material)) { o.material = o.material.map(m => popCandy(m.clone())); }
    else if (o.material) { o.material = popCandy(o.material.clone()); }
  });
  return { scene: scene, animations: gltf.animations || [], eyeInfos: eyeInfos, key: key };
}
function buildFishEntity(tpl, opts){
  if (!tpl) return null;
  const root = new THREE.Group(); const bank = new THREE.Group(); root.add(bank);
  let model;
  try { model = THREE.SkeletonUtils.clone(tpl.scene); } catch (e) { model = tpl.scene.clone(true); }
  bank.add(model);
  const acts = {}; const mixer = new THREE.AnimationMixer(model);
  (tpl.animations || []).forEach(c => { const nm = (c.name || '').split('|').pop(); if (nm) acts[nm] = mixer.clipAction(c); });
  const ent = { root: root, bank: bank, model: model, mixer: mixer, acts: acts, cur: null, oneShot: 0, eyes: [], expr: null, blinkT: 1 + Math.random() * 4, blinkT2: 0, size: 1, yaw: 0, bankRoll: 0, tpl: tpl, phase: Math.random() * 6.28, glowY: 0.62 };
  /* 3D 눈알 구 — 실제 눈 메시 클러스터 중심에 반구 캡(Sphere) 밀착 */
  try {
    tpl.eyeInfos.forEach((ei) => {
      let parent = null;
      try { parent = ei.meshName ? model.getObjectByName(ei.meshName) : null; } catch (e) {}
      if (parent && parent.parent) parent = parent.parent;
      if (!parent) parent = model;
      const geo = new THREE.SphereGeometry(ei.r, 18, 14);
      const mat = new THREE.MeshStandardMaterial({ map: eyeTexture('normal'), roughness: 0.16, metalness: 0.0, emissive: 0xffffff, emissiveMap: eyeTexture('normal'), emissiveIntensity: 0.32 });
      const sp = new THREE.Mesh(geo, mat);
      sp.position.set(ei.pos[0], ei.pos[1], ei.pos[2]);
      try {
        const d = new THREE.Vector3(ei.dir[0], ei.dir[1], ei.dir[2]).normalize();
        sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
        sp.rotateY(Math.PI); /* SphereGeometry UV 중심(phi=π)을 앞으로 */
      } catch (e) {}
      sp.frustumCulled = false;
      try { parent.add(sp); ent.eyes.push({ mesh: sp, mat: mat }); } catch (e) {}
    });
  } catch (e) {}
  /* 기본 헤엄 클립 */
  try {
    const sn = acts['Swimming_Normal'] || acts['Swimming_Fast'] || Object.values(acts)[0];
    if (sn) { sn.reset(); sn.setLoop(THREE.LoopRepeat, Infinity); sn.play(); ent.cur = sn === acts['Swimming_Normal'] ? 'Swimming_Normal' : (sn === acts['Swimming_Fast'] ? 'Swimming_Fast' : Object.keys(acts).find(k => acts[k] === sn)); }
  } catch (e) {}
  return ent;
}
function setFishClip(ent, name, once, fade){
  try {
    const a = ent.acts && ent.acts[name]; if (!a) return false;
    if (ent.cur === name && !once) return true;
    const prev = ent.acts[ent.cur];
    a.reset(); a.enabled = true; a.setEffectiveWeight(1);
    if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; ent.oneShot = Math.max(0.25, (a.getClip().duration || 0.5)); }
    else { a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; ent.oneShot = 0; }
    if (prev && prev !== a) { try { a.crossFadeFrom(prev, fade || 0.12, false); } catch (e) {} }
    a.play(); ent.cur = name; return true;
  } catch (e) { return false; }
}
function setFishExpr(ent, expr){
  if (!ent || ent.expr === expr) return;
  ent.expr = expr;
  const tx = eyeTexture(expr) || eyeTexture('normal');
  ent.eyes.forEach((e) => { try { e.mat.map = tx; e.mat.emissiveMap = tx; e.mat.needsUpdate = true; } catch (er) {} });
}

/* ================================================================ 4) WebAudio 미니 사운드 (중독 사운드: 도→레→미→솔→높은 도 / 두근두근 / 쉬이익) */
function actx(){ try { if (!A3.audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; A3.audioCtx = new AC(); } return A3.audioCtx; } catch (e) { return null; } }
function aTone(freq, to, type, dur, vol, delay){
  try {
    const c = actx(); if (!c) return; const t0 = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain(); o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t0); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.1, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) {}
}
function aNoise(f0, f1, dur, vol, delay){
  try {
    const c = actx(); if (!c) return; const t0 = c.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur)); const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(); s.buffer = buf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol || 0.08, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t0); s.stop(t0 + dur + 0.02);
  } catch (e) {}
}
const SCALE = [523.25, 587.33, 659.25, 783.99, 1046.5, 1174.66, 1318.5, 1568.0]; /* 도→레→미→솔→높은도 */
const A3Sfx = {
  eat(combo){ const i = Math.max(0, Math.min(SCALE.length - 1, (combo || 1) - 1)); const f = SCALE[i]; aTone(f, f * 1.28, 'triangle', 0.09, 0.11); aTone(f * 2, f * 2.6, 'sine', 0.06, 0.05, 0.02); aNoise(1600 + i * 180, 900, 0.05, 0.05); },
  boost(){ aNoise(700, 3200, 0.34, 0.09); aTone(300, 1200, 'sine', 0.3, 0.05); },
  heartbeat(){ aTone(64, 44, 'sine', 0.11, 0.16); aTone(58, 40, 'sine', 0.12, 0.12, 0.16); },
  grow(){ [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => aTone(f, f * 1.04, 'triangle', 0.16, 0.08, i * 0.06)); aNoise(2400, 5200, 0.3, 0.05, 0.1); }
};
A3.sfx = A3Sfx;

/* ================================================================ 5) 로더 */
function loadGLB(loader, url){
  return new Promise((resolve) => {
    try { loader.load(url, (g) => resolve(g), undefined, () => resolve(null)); } catch (e) { resolve(null); }
  });
}
function startLoad(G){
  if (A3.loading) return;
  A3.loading = true; A3.failed = false; A3.reason = '';
  const loader = new THREE.GLTFLoader();
  let pendingCore = CORE_FISH.length + REEF_CORE.length; let finishedCore = false;
  const doneCore = () => { pendingCore--; if (pendingCore <= 0 && !finishedCore) { finishedCore = true; onCoreLoaded(); } };
  ALL_FISH.forEach((k) => {
    loadGLB(loader, CUTE_BASE + k + '.glb' + Q).then((gltf) => {
      A3.fishTried++;
      if (gltf) { try { A3.fishSrc[k] = prepFishTemplate(gltf, k); A3.fishReady++; if (CORE_FISH.indexOf(k) >= 0) A3.coreFishReady++; } catch (e) {} }
      if (CORE_FISH.indexOf(k) >= 0) doneCore();
      try { if (A3.active) updateLoadHint(); } catch (e) {}
    });
  });
  REEF_FILES.forEach((k) => {
    loadGLB(loader, REEF_BASE + k + '.glb' + Q).then((gltf) => {
      if (gltf) { try { A3.reefSrc[k] = gltf; A3.reefReady++; if (REEF_CORE.indexOf(k) >= 0) A3.coreReefReady++; } catch (e) {} }
      if (REEF_CORE.indexOf(k) >= 0) doneCore();
    });
  });
  /* 12초 타임아웃 → 실패 폴백 */
  setTimeout(() => { if (!A3.ok && A3.active && !finishedCore) { A3.failed = true; A3.reason = 'timeout'; } }, 14000);
}
function updateLoadHint(){
  /* 로딩 중엔 2D가 그대로 보임 — 준비된 파일 수를 G에만 기록 */
  if (A3.G) A3.G._a3dLoad = { fish: A3.fishReady, reef: A3.reefReady };
}

/* ================================================================ 6) 씬 구성 */
function mkBubbleTex(){
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(24, 22, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.55, 'rgba(200,245,255,.14)'); g.addColorStop(.86, 'rgba(190,240,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(32, 32, 30, 0, Math.PI * 2); x.fill();
  x.lineWidth = 2.4; x.strokeStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(32, 32, 27, 0, Math.PI * 2); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(22, 18, 6, 4, -0.6, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}
function mkRayTex(){
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
  const gl = x.createLinearGradient(0, 0, 0, 256); gl.addColorStop(0, 'rgba(255,246,210,.85)'); gl.addColorStop(0.5, 'rgba(190,245,230,.32)'); gl.addColorStop(1, 'rgba(120,230,220,0)');
  x.fillStyle = gl; x.fillRect(0, 0, 64, 256);
  const g2 = x.createLinearGradient(0, 0, 64, 0); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.5, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalCompositeOperation = 'destination-in'; x.fillStyle = g2; x.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}
function mkCausticTex(){
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 5; i++) { x.strokeStyle = 'rgba(255,255,220,' + (0.5 - i * 0.07) + ')'; x.lineWidth = 3 + i * 0.8; x.beginPath(); x.ellipse(64, 64, 14 + i * 11, 9 + i * 8, i * 0.5, 0, Math.PI * 2); x.stroke(); }
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,230,.5)'); g.addColorStop(1, 'rgba(255,255,230,0)'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}
function mkAuraTex(){
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, 'rgba(255,90,70,.0)'); g.addColorStop(0.45, 'rgba(255,80,60,.55)'); g.addColorStop(0.75, 'rgba(255,60,40,.35)'); g.addColorStop(1, 'rgba(255,40,20,0)');
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

function buildScene(G){
  const root = G.root;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  } catch (e) { A3.failed = true; A3.reason = 'webgl'; return false; }
  if (!renderer || renderer.getContext().isContextLost && renderer.getContext().isContextLost()) { A3.failed = true; A3.reason = 'webgl-lost'; return false; }
  const stage = root.querySelector('.v96-stage') || root;
  const cv = document.createElement('canvas'); cv.className = 'v108-aq3d'; cv.setAttribute('aria-hidden', 'true');
  stage.insertBefore(cv, stage.firstChild);
  const Wp = Math.max(320, window.innerWidth || 390), Hp = Math.max(480, window.innerHeight || 844);
  const dpr = Math.min(2, window.devicePixelRatio || 1, 1700 / Math.max(Wp, Hp));
  renderer.setPixelRatio(dpr); renderer.setSize(Wp, Hp, false);
  try { renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06; } catch (e) {}
  A3.renderer = renderer; A3.canvas = cv;
  const scene = new THREE.Scene(); A3.scene = scene;
  scene.background = new THREE.Color(0x0d6a86);
  scene.fog = new THREE.FogExp2(0x0e7391, 0.026);
  /* 조명: 밝은 열대 태양 + 물빛 반사 */
  const hemi = new THREE.HemisphereLight(0xd9fbff, 0x1d5f66, 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4d6, 1.15); sun.position.set(4, 14, 6); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x59d6ff, 0.5); rim.position.set(-8, 5, -6); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(38, Wp / Hp, 0.1, 120); A3.cam = cam;

  /* ---- 해저 모래 타일 (reef flat_sand_tile / sand_ripple_tile, 4m 규격) ---- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ color: 0xe7d9a8, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.06; scene.add(floor);
  const tiles = ['flat_sand_tile', 'sand_ripple_tile', 'sand_ripple_tile', 'flat_sand_tile', 'sand_ripple_tile', 'turtle_grass_tile'];
  let ti = 0;
  for (let ix = -3; ix <= 3; ix++) for (let iz = -2; iz <= 2; iz++) {
    const nm = tiles[(ti++) % tiles.length]; const src = A3.reefSrc[nm] || A3.reefSrc.flat_sand_tile || A3.reefSrc.sand_ripple_tile;
    if (!src) continue;
    try {
      const t = THREE.SkeletonUtils.clone(src.scene); t.position.set(ix * 4 + (iz % 2 ? 2 : 0) * 0 - 0, 0, iz * 4); t.rotation.y = (ix + iz) % 4 * (Math.PI / 2); scene.add(t);
    } catch (e) {}
  }
  /* ---- 산호초 · 다시마 · 바위 · 아치 · 난파선 ---- */
  const rng = (function(){ let s = 7777; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; })();
  const addReef = (name, x, z, scale, opts) => {
    const src = A3.reefSrc[name]; if (!src) return null; opts = opts || {};
    try {
      const o = THREE.SkeletonUtils.clone(src.scene); o.position.set(x, opts.y || 0, z); o.rotation.y = opts.ry != null ? opts.ry : rng() * 6.28; const sc = scale || 1; o.scale.setScalar(sc); scene.add(o); A3.occluders.push(o);
      if (opts.sway) { A3.kelps.push({ o: o, ph: rng() * 6.28, amp: opts.sway }); }
      if (opts.hide) A3.hideSpots.push({ x: x * 100 + 1300, y: z * 100 + 800, r: opts.hide });
      return o;
    } catch (e) { return null; }
  };
  /* 모래 바닥 장식 (바위/산호초/해초/다시마) — 플레이어 시작점(중앙) 주변은 비워둠 */
  const placed = [];
  const place = (name, count, scaleMin, scaleMax, opt) => {
    const src = A3.reefSrc[name] || A3.reefSrc.reef_rock_outcrop || A3.reefSrc.table_coral; if (!src) return;
    for (let i = 0; i < count; i++) {
      let x, z, tries = 0;
      do { x = (rng() * 2 - 1) * 12.2; z = (rng() * 2 - 1) * 7.2; tries++; } while (tries < 30 && (Math.hypot(x, z) < 2.6 || placed.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.4)));
      placed.push([x, z]); const sc = scaleMin + rng() * (scaleMax - scaleMin);
      addReef(name, x, z, sc, Object.assign({ y: (opt && opt.y) || 0 }, opt || {}));
    }
  };
  place('brain_coral', 5, 0.7, 1.2); place('table_coral', 5, 0.6, 1.1); place('staghorn_coral', 4, 0.6, 1.0);
  place('lettuce_coral', 4, 0.7, 1.2); place('sea_fan', 4, 0.7, 1.2); place('giant_anemone', 3, 0.9, 1.4);
  place('boulder_coral', 4, 0.7, 1.2); place('reef_rock_outcrop', 4, 0.7, 1.3); place('reef_boulder_cluster', 4, 0.8, 1.4);
  place('seagrass_patch', 8, 0.8, 1.5); place('sea_lettuce', 5, 0.8, 1.3); place('kelp_holdfast', 4, 0.8, 1.3);
  place('giant_kelp_stalk', 8, 0.9, 1.35, { sway: 0.06 }); place('kelp_forest_clump', 5, 0.75, 1.05, { sway: 0.045 }); place('kelp_forest', 2, 0.8, 1.0, { sway: 0.035, hide: 130 });
  /* swim_through_arch: 수영 통과 암석 아치 2개 (숨기 스팟) */
  addReef('swim_through_arch', -8.2, -2.6, 1.15, { ry: 0.5, hide: 140 });
  addReef('swim_through_arch', 7.4, 3.6, 1.05, { ry: -1.1, hide: 140 });
  /* 난파선 판자 · 닻 */
  addReef('wreck_hull_plate', 9.2, -4.8, 1.4, { ry: 0.4 }); addReef('wreck_hull_plate', 10.1, -3.6, 1.2, { ry: 1.1, y: 0.1 }); addReef('wreck_hull_plate', 8.3, -5.6, 1.0, { ry: -0.5 });
  addReef('admiralty_anchor', 10.4, -5.2, 1.3, { ry: 0.8, y: 0.15 });
  /* 해저 경계 벽(reef wall) */
  for (let i = 0; i < 6; i++) addReef('reef_wall_straight', -12.5 + i * 5, -7.6, 1.25, { ry: 0 });
  for (let i = 0; i < 5; i++) addReef(i % 2 ? 'reef_wall_overhang' : 'reef_wall_straight', 12.8, -6 + i * 3.2, 1.2, { ry: Math.PI / 2 });
  for (let i = 0; i < 5; i++) addReef('reef_wall_straight', -12.8, -5 + i * 3.0, 1.15, { ry: -Math.PI / 2 });

  /* ---- 햇빛 기둥 (God rays) ---- */
  const rayTex = mkRayTex();
  for (let i = 0; i < 7; i++) {
    const m = new THREE.MeshBasicMaterial({ map: rayTex, color: 0xfff3c4, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2 + (i % 3) * 0.8, 11), m);
    mesh.position.set(-10 + i * 3.4, 4.4, -5 + (i % 4) * 2.6); mesh.rotation.z = (i % 2 ? 1 : -1) * 0.16; mesh.rotation.y = 0.25; scene.add(mesh);
    A3.rays.push({ m: mesh, ph: i * 1.7, base: m.opacity });
  }
  /* ---- 수면 물결(반투명 평면) + 해저 카우스틱 ---- */
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), new THREE.MeshBasicMaterial({ color: 0xa9f3ff, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
  surf.rotation.x = -Math.PI / 2; surf.position.y = 6.2; scene.add(surf); A3.surface = surf;
  const causTex = mkCausticTex();
  for (let i = 0; i < 9; i++) {
    const m = new THREE.MeshBasicMaterial({ map: causTex, color: 0xfff9d0, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); s.rotation.x = -Math.PI / 2; s.position.set((i % 3 - 1) * 7.5, 0.03, (Math.floor(i / 3) - 1) * 4.6); s.scale.setScalar(4.5 + (i % 3) * 1.2); scene.add(s);
    A3.caustics.push({ m: s, ph: i * 2.1, bx: s.position.x, bz: s.position.z });
  }
  /* ---- 수면 위 통통배 (cute/boat.glb) — 수면 연출 소품 ---- */
  loadGLB(new THREE.GLTFLoader(), CUTE_BASE + 'boat.glb' + Q).then((g) => { if (g && A3.active) { try { const b = THREE.SkeletonUtils.clone(g.scene); b.position.set(6.5, 6.15, 2.0); b.rotation.y = 0.6; const bx = new THREE.Box3().setFromObject(b); const bs = new THREE.Vector3(); bx.getSize(bs); const k = 2.6 / Math.max(0.001, Math.max(bs.x, bs.z)); b.scale.multiplyScalar(k); scene.add(b); A3.boat = b; } catch (e) {} } else if (g) { A3._boatTpl = g; } });
  /* ---- 원경 심해 실루엣 (whale.glb — 먼 안개 너머로만, 화풍 충돌 0) ---- */
  loadGLB(new THREE.GLTFLoader(), 'assets/models/fish/whale.glb' + Q).then((g) => { if (g && A3.active) { try { const w = THREE.SkeletonUtils.clone(g.scene); const bx = new THREE.Box3().setFromObject(w); const bs = new THREE.Vector3(); bx.getSize(bs); const k = 7 / Math.max(0.001, bs.x); w.scale.multiplyScalar(k); w.position.set(-13.5, 3.4, -11.5); w.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: 0x0a4d66, transparent: true, opacity: 0.5, depthWrite: false }); } }); scene.add(w); A3.whale = w; } catch (e) {} } });
  /* ---- 기포 파티클 (스프라이트 풀) ---- */
  const bubTex = mkBubbleTex();
  for (let i = 0; i < 36; i++) {
    const m = new THREE.SpriteMaterial({ map: bubTex, transparent: true, opacity: 0, depthWrite: false });
    const sp = new THREE.Sprite(m); sp.scale.setScalar(0.12); sp.visible = false; scene.add(sp); A3.bubblePool.push(sp);
  }
  /* ---- 군집 물고기 떼 (boids 장식용) ---- */
  const school = [];
  for (let i = 0; i < 7; i++) { const e = buildFishEntity(A3.fishSrc.tetra || A3.fishSrc.cardinal_fish || A3.fishSrc.clownfish, {}); if (e) { e.root.scale.setScalar(0.26 + (i % 3) * 0.04); e.yaw = Math.random() * 6.28; e.bx = (rng() * 2 - 1) * 8; e.bz = (rng() * 2 - 1) * 5; e.dir = Math.random() * 6.28; e.spd = 2.2 + rng() * 1.4; e.phase = i * 0.8; scene.add(e.root); school.push(e); } }
  for (let i = 0; i < 6; i++) { const e = buildFishEntity(A3.fishSrc.cardinal_fish || A3.fishSrc.tetra, {}); if (e) { e.root.scale.setScalar(0.24); e.yaw = Math.random() * 6.28; e.bx = -4 + rng() * 3; e.bz = 2 + rng() * 2; e.dir = Math.random() * 6.28; e.spd = 2.0 + rng() * 1.2; e.school2 = true; e.phase = i * 1.1; scene.add(e.root); school.push(e); } }
  A3.school = school;
  A3.auraTex = mkAuraTex();
  A3.ready = true;
  return true;
}

function onCoreLoaded(){
  if (!A3.active || !A3.G) return;
  if (A3.ok) return;
  if (!A3.renderer && !buildScene(A3.G)) { A3.ok = false; return; }
  A3.ok = true; A3.reason = '';
  try { if (A3.root) A3.root.classList.add('a3d-on'); } catch (e) {}
  try { if (A3.G) A3.G.a3dOk = true; } catch (e) {}
}

/* ================================================================ 7) 프레임 */
function fishFileFor(art, seed){
  const arr = FISH_MAP[art] || FISH_MAP.clown;
  for (let i = 0; i < arr.length; i++) { const k = arr[(i + (seed | 0)) % arr.length]; if (A3.fishSrc[k]) return k; }
  for (let i = 0; i < arr.length; i++) if (A3.fishSrc[arr[i]]) return arr[i];
  return A3.fishSrc.tetra ? 'tetra' : (Object.keys(A3.fishSrc)[0] || null);
}
function ensureEnt(ent, tpl, lenUnits){
  if (!ent || !tpl) return ent;
  if (ent.root.parent !== A3.scene) A3.scene.add(ent.root);
  return ent;
}
function frame(dt){
  const G = A3.G; if (!G || !A3.active) return;
  if (!A3.ok) { updateLoadHint(); return; }
  A3.frames++; A3.t += dt;
  const t = A3.t;
  const scene = A3.scene, cam = A3.cam, renderer = A3.renderer;
  /* --- 화면 크기/논리해상도 동기화 --- */
  const Wp = Math.max(200, window.innerWidth || 390), Hp = Math.max(300, window.innerHeight || 844);
  const dpr = Math.min(2, window.devicePixelRatio || 1, 1700 / Math.max(Wp, Hp));
  if (renderer.getSize(new THREE.Vector2()).x !== Wp || renderer.getSize(new THREE.Vector2()).y !== Hp || Math.abs(renderer.getPixelRatio() - dpr) > 0.01) renderer.setPixelRatio(dpr);
  if (A3._w !== Wp || A3._h !== Hp) { A3._w = Wp; A3._h = Hp; renderer.setSize(Wp, Hp, false); cam.aspect = Wp / Hp; cam.updateProjectionMatrix(); }

  /* --- 카메라: 자동 성장 줌아웃 + 수동 확대/축소(zoomMul) --- */
  const aw = (G.aqLayout && G.aqLayout.w) || 440, ah = (G.aqLayout && G.aqLayout.h) || 720;
  const scale = G.scale || (aw / 600);
  const viewHpx = ah / Math.max(0.05, scale);
  const fov = 38 * Math.PI / 180, tilt = 0.30;
  const H = (viewHpx * S * 0.5) / (Math.tan(fov / 2) * Math.cos(tilt));
  const cx = (G.camX - AWW / 2) * S, cz = (G.camY - AWH / 2) * S;
  const shx = G.shake > 0 ? Math.sin(t * 90) * 0.12 * G.shake : 0, shz = G.shake > 0 ? Math.cos(t * 80) * 0.1 * G.shake : 0;
  cam.position.set(cx + shx, H * Math.cos(tilt), cz + H * Math.sin(tilt) + shz);
  cam.lookAt(cx + shx, 0.1, cz + shz);
  cam.fov = 38; cam.far = Math.max(130, H * 4); cam.updateProjectionMatrix();
  A3.camInfo = { H: +H.toFixed(2), cx: +cx.toFixed(2), cz: +cz.toFixed(2), viewHpx: Math.round(viewHpx) };

  /* --- 환경 애니메이션 --- */
  for (let i = 0; i < A3.rays.length; i++) { const r = A3.rays[i]; r.m.material.opacity = r.base * (0.72 + 0.28 * Math.sin(t * 0.7 + r.ph)); r.m.position.x += Math.sin(t * 0.35 + r.ph) * 0.0012; }
  for (let i = 0; i < A3.kelps.length; i++) { const k = A3.kelps[i]; k.o.rotation.z = Math.sin(t * 1.1 + k.ph) * k.amp; k.o.rotation.x = Math.cos(t * 0.8 + k.ph) * k.amp * 0.6; }
  for (let i = 0; i < A3.caustics.length; i++) { const c = A3.caustics[i]; c.m.position.x = c.bx + Math.sin(t * 0.32 + c.ph) * 0.9; c.m.position.z = c.bz + Math.cos(t * 0.27 + c.ph) * 0.7; c.m.material.opacity = 0.2 + 0.12 * Math.sin(t * 1.4 + c.ph); c.m.rotation.z = t * 0.06 + c.ph; }
  if (A3.surface) A3.surface.position.x = Math.sin(t * 0.2) * 0.6;
  if (A3.boat) { A3.boat.position.y = 6.15 + Math.sin(t * 1.3) * 0.08; A3.boat.rotation.z = Math.sin(t * 0.9) * 0.05; A3.boat.position.x = 6.5 + Math.sin(t * 0.2) * 0.5; }
  if (A3.whale) { A3.whale.position.x = -13.5 + Math.sin(t * 0.08) * 1.6; }

  /* --- 플레이어 --- */
  const p = G.p;
  if (!A3.playerEnt) {
    const k = fishFileFor('clown', 0); const tpl = A3.fishSrc[k];
    if (tpl) { A3.playerEnt = buildFishEntity(tpl, {}); if (A3.playerEnt) A3.scene.add(A3.playerEnt.root); }
  }
  const pe = A3.playerEnt;
  const pSizePx = G.size;
  if (pe) {
    const tplLen = 1; const len = pSizePx * 3 * S * 0.98; /* 2D 아트 박스(3r)와 동일한 길이 */
    pe.root.scale.setScalar(len);
    const wx = (p.x - AWW / 2) * S, wz = (p.y - AWH / 2) * S;
    pe.root.position.set(wx, 0.72 + Math.sin(t * 2.4) * 0.05, wz);
    const spd = Math.hypot(p.vx, p.vy);
    let yaw = pe.yaw;
    if (spd > 8) yaw = Math.atan2(p.vx, p.vy); else if (spd > 0.01) yaw = pe.yaw;
    let dy = yaw - pe.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    const turn = dy * Math.min(1, dt * 9); pe.yaw += turn;
    pe.root.rotation.y = pe.yaw;
    /* 부드러운 뱅크 롤 + 피치 (수직 이동도 자연스럽게) */
    const bankT = Math.max(-0.55, Math.min(0.55, -turn * 9)); pe.bankRoll += (bankT - pe.bankRoll) * Math.min(1, dt * 8);
    pe.bank.rotation.z = pe.bankRoll + Math.sin(t * 1.6) * 0.03;
    pe.bank.rotation.x = Math.max(-0.35, Math.min(0.35, (p.vy / 260) * 0.35));
    pe.root.visible = true;
    /* 클립: 먹방(Attack) > 부스트/빠름(Fast) > 기본(Normal) */
    if (G.eats !== A3.lastEats) { A3.lastEats = G.eats; A3.chewT = 0.42; A3Sfx.eat(G.combo || 1); setFishClip(pe, 'Attack', true, 0.04); }
    if (A3.chewT > 0) { A3.chewT -= dt; if (A3.chewT <= 0) setFishClip(pe, 'Swimming_Normal', false, 0.15); }
    else if (G.boostT > 0) setFishClip(pe, 'Swimming_Fast', false, 0.1);
    else setFishClip(pe, 'Swimming_Normal', false, 0.2);
    /* 표정: 포식자 접근(놀람/도망) · 먹방/피버(신남) · 평소 */
    const scareR = 3.3; let pred = 0, predNear = 0;
    for (const r of G.rivals) { if (!r.alive) continue; if (r.size >= G.size * 1.22) { const d = Math.hypot(r.x - p.x, r.y - p.y) * S; if (d < scareR + r.size * S * 2) { pred++; if (d < scareR) predNear++; } } }
    A3.predators = pred; A3.scared = predNear;
    /* 숨기: 암석 아치 · 다시마 숲 */
    let hid = false; for (const hs of A3.hideSpots) { if (Math.hypot(p.x - hs.x, p.y - hs.y) < hs.r) { hid = true; break; } }
    A3.hidden = hid;
    let expr = 'normal';
    if (hid) expr = 'normal';
    else if (predNear > 0) expr = 'scared';
    else if (G.feverT > 0 || A3.chewT > 0) expr = 'happy';
    /* 깜빡임 3~5초마다 0.15초 */
    pe.blinkT -= dt;
    if (pe.blinkT <= 0) { pe.blinkT = 3 + Math.random() * 2; pe.blinkT2 = 0.15; pe._blinking = true; }
    if (pe.blinkT2 > 0) { pe.blinkT2 -= dt; if (pe.blinkT2 <= 0) pe._blinking = false; }
    const showExpr = (pe._blinking && expr === 'normal') ? 'blink' : expr;
    setFishExpr(pe, showExpr); A3.playerExpr = showExpr; A3.playerMood = expr;
    /* 포식자 접근 심장 두근…두근… */
    if (predNear > 0 && !hid) { A3.heartbeatT -= dt; if (A3.heartbeatT <= 0) { A3.heartbeatT = 0.85; A3Sfx.heartbeat(); } } else A3.heartbeatT = 0;
    if (pe.mixer) pe.mixer.update(dt);
  }

  /* --- 먹이 물고기 --- */
  const seenFoods = new Set();
  for (let i = 0; i < G.foods.length; i++) {
    const f = G.foods[i]; if (f.dead) continue; seenFoods.add(f);
    let ent = A3.foodEnts.get(f);
    if (!ent) {
      const key = f.gold ? 'gold' : f.type; const file = fishFileFor(key, (i + (G.stage | 0)) | 0);
      const tpl = A3.fishSrc[file]; if (!tpl) continue;
      ent = buildFishEntity(tpl, {}); if (!ent) continue;
      ent.file = file; ent.sizePx = f.r; ent.root.scale.setScalar(f.r * 3 * S * 0.95); scene.add(ent.root);
      if (f.gold) { try { const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: A3.auraTex || null, color: 0xffd84a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); gs.scale.setScalar(1.9); gs.position.y = 0; ent.root.add(gs); ent.goldAura = gs; } catch (e) {} }
      A3.foodEnts.set(f, ent);
    }
    const wx = (f.x - AWW / 2) * S, wz = (f.y - AWH / 2) * S;
    ent.root.position.set(wx, 0.5 + Math.sin(t * 3 + f.phase) * 0.09, wz);
    const spd = Math.hypot(f.vx || 0, f.vy || 0);
    let yaw = ent.yaw; if (spd > 4) yaw = Math.atan2(f.vx, f.vy);
    let dy = yaw - ent.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    ent.yaw += dy * Math.min(1, dt * 7); ent.root.rotation.y = ent.yaw;
    ent.bank.rotation.z = Math.max(-0.4, Math.min(0.4, -dy * 3));
    /* 표정: 도망칠 때 놀람, 평소 초롱초롱 */
    ent.blinkT -= dt; if (ent.blinkT <= 0) { ent.blinkT = 3 + Math.random() * 2; ent.blinkT2 = 0.15; ent._blinking = true; }
    if (ent.blinkT2 > 0) { ent.blinkT2 -= dt; if (ent.blinkT2 <= 0) ent._blinking = false; }
    const flee = (G.size >= f.r * 1.12) && Math.hypot(p.x - f.x, p.y - f.y) < 105;
    setFishExpr(ent, (ent._blinking && !flee) ? 'blink' : (flee ? 'scared' : 'normal'));
    if (spd > f.def.spd * 1.05) setFishClip(ent, 'Swimming_Fast'); else setFishClip(ent, 'Swimming_Normal');
    if (ent.goldAura) { ent.goldAura.material.opacity = 0.6 + 0.3 * Math.sin(t * 6); ent.goldAura.material.rotation = t * 2; }
    ent.mixer && ent.mixer.update(dt);
  }
  /* 사라진 먹이 정리 */
  A3.foodEnts.forEach((ent, f) => { if (f.dead || !seenFoods.has(f)) { try { scene.remove(ent.root); } catch (e) {} A3.foodEnts.delete(f); } });

  /* --- 라이벌 8마리 --- */
  if (!A3.rivalEnts) A3.rivalEnts = [];
  for (let i = 0; i < G.rivals.length; i++) {
    const r = G.rivals[i]; const key = 'rv' + i;
    let rec = A3.rivalEnts[i];
    if (!rec || rec.g !== G.rivals) { /* respawn 시 교체 감지 */ }
    if (!rec || rec.obj !== r) {
      if (rec && rec.ent) { try { scene.remove(rec.ent.root); } catch (e) {} }
      const file = fishFileFor(r.art, i + (G.stage | 0)); const tpl = A3.fishSrc[file]; if (!tpl) continue;
      const ent = buildFishEntity(tpl, {}); if (!ent) continue;
      const src = new THREE.Sprite(new THREE.SpriteMaterial({ map: A3.auraTex, color: 0xff5a3c, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending })); src.scale.setScalar(2.2); src.position.set(0, 0.12, 0); ent.root.add(src);
      scene.add(ent.root); rec = { ent: ent, obj: r, objArr: G.rivals, aura: src, file: file, yaw: Math.random() * 6.28, bank: 0 };
      A3.rivalEnts[i] = rec;
    }
    const ent = rec.ent; if (!ent) continue;
    const alive = r.alive; ent.root.visible = alive; if (!alive) continue;
    ent.root.scale.setScalar(r.size * 3 * S * 0.98);
    const wx = (r.x - AWW / 2) * S, wz = (r.y - AWH / 2) * S;
    ent.root.position.set(wx, 0.62 + Math.sin(t * 2.2 + i) * 0.06, wz);
    const spd = Math.hypot(r.vx || 0, r.vy || 0); let yaw = rec.yaw; if (spd > 4) yaw = Math.atan2(r.vx, r.vy);
    let dy = yaw - rec.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    rec.yaw += dy * Math.min(1, dt * 6); ent.root.rotation.y = rec.yaw;
    const bankT = Math.max(-0.5, Math.min(0.5, -dy * 3)); rec.bank += (bankT - rec.bank) * Math.min(1, dt * 7); ent.bank.rotation.z = rec.bank;
    const bigger = r.size >= G.size * 1.22; const smaller = G.size >= r.size * 1.22;
    const nearP = Math.hypot(r.x - p.x, r.y - p.y);
    ent.blinkT -= dt; if (ent.blinkT <= 0) { ent.blinkT = 3 + Math.random() * 2.5; ent.blinkT2 = 0.15; ent._blinking = true; }
    if (ent.blinkT2 > 0) { ent.blinkT2 -= dt; if (ent.blinkT2 <= 0) ent._blinking = false; }
    let rexpr = 'normal';
    if (bigger && nearP < 520) rexpr = 'angry';
    else if (smaller && nearP < 260) rexpr = 'scared';
    else if (r.squash > 0.05) rexpr = 'happy';
    if (ent._blinking && rexpr === 'normal') rexpr = 'blink';
    setFishExpr(ent, rexpr);
    /* 포식자 붉은 경계 오라 */
    rec.aura.material.opacity = (bigger && nearP < 560) ? (0.45 + 0.25 * Math.sin(t * 7 + i)) : 0;
    rec.aura.scale.setScalar(bigger ? 2.6 : 1.8);
    if (r.squash > 0.05) setFishClip(ent, 'Attack', true, 0.05); else if (spd > r.spd * 1.02) setFishClip(ent, 'Swimming_Fast'); else setFishClip(ent, 'Swimming_Normal');
    ent.mixer && ent.mixer.update(dt);
  }

  /* --- 친구 방(PeerJS) 동료 물고기 --- */
  try {
    const frs = V106.aquaRoom ? V106.aquaRoom.list() : [];
    const aliveFeed = new Set();
    for (const fr of frs) {
      aliveFeed.add(fr);
      let fe = A3.friendEnts.get(fr);
      if (!fe) {
        const file = fishFileFor(fr.art || 'clown', 1); const tpl = A3.fishSrc[file]; if (!tpl) continue;
        const ent = buildFishEntity(tpl, {}); if (!ent) continue; ent.root.scale.setScalar((fr.size || 26) * 3 * S * 0.98); scene.add(ent.root);
        try { const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.58, 28), new THREE.MeshBasicMaterial({ color: 0x7ff3ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; ent.root.add(ring); } catch (e) {}
        fe = buildFishEntity && ent; A3.friendEnts.set(fr, ent); fe = ent;
      }
      fe.root.position.set((fr.x - AWW / 2) * S, 0.7, (fr.y - AWH / 2) * S);
      const vyaw = Math.atan2(fr.vx || 0, fr.vy || 0); let dy = vyaw - fe.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      if (Math.hypot(fr.vx || 0, fr.vy || 0) > 4) { fe.yaw += dy * Math.min(1, dt * 7); fe.root.rotation.y = fe.yaw; }
      fe.root.scale.setScalar((fr.size || 26) * 3 * S * 0.98);
      setFishExpr(fe, 'happy'); fe.mixer && fe.mixer.update(dt);
    }
    A3.friendEnts.forEach((ent, fr) => { if (!aliveFeed.has(fr)) { try { scene.remove(ent.root); } catch (e) {} A3.friendEnts.delete(fr); } });
  } catch (e) {}

  /* --- 군집 물고기 떼 (boids: 응집 + 분산 + 플레이어 회피) --- */
  const sc = A3.school || [];
  for (let i = 0; i < sc.length; i++) {
    const e = sc[i]; if (!e) continue;
    const scx = e.school2 ? -3.5 : 1.5, scz = e.school2 ? 2.5 : -1.0;
    const px0 = e.root.position.x, pz0 = e.root.position.z;
    e.dir += Math.sin(t * 0.5 + e.phase) * 0.9 * dt;
    let vx = Math.cos(e.dir) * e.spd, vz = Math.sin(e.dir) * e.spd;
    vx += (scx - px0) * 0.35; vz += (scz - pz0) * 0.35;
    for (let j = 0; j < sc.length; j++) { if (j === i) continue; const o = sc[j].root.position; const d = Math.hypot(px0 - o.x, pz0 - o.z); if (d > 0.01 && d < 0.45) { vx += (px0 - o.x) / d * 1.6; vz += (pz0 - o.z) / d * 1.6; } }
    const pdx = px0 - cx, pdz = pz0 - cz; const pd = Math.hypot(pdx, pdz); if (pd < 1.6) { vx += pdx / (pd || 1) * 4.5; vz += pdz / (pd || 1) * 4.5; }
    let nx = px0 + vx * dt, nz = pz0 + vz * dt;
    if (Math.abs(nx) > 11.5) { nx = Math.sign(nx) * 11.5; e.dir = Math.PI - e.dir; }
    if (Math.abs(nz) > 6.8) { nz = Math.sign(nz) * 6.8; e.dir = -e.dir; }
    e.root.position.set(nx, 0.45 + Math.sin(t * 2 + e.phase) * 0.1, nz);
    const yaw = Math.atan2(vx, vz); let dy = yaw - e.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    e.yaw += dy * Math.min(1, dt * 6); e.root.rotation.y = e.yaw; e.bank.rotation.z = Math.max(-0.4, Math.min(0.4, -dy * 2.4));
    if (pd < 1.6) setFishExpr(e, 'scared'); else { e.blinkT -= dt; if (e.blinkT <= 0) { e.blinkT = 3 + Math.random() * 2; e.blinkT2 = 0.14; e._blinking = true; } if (e.blinkT2 > 0) { e.blinkT2 -= dt; if (e.blinkT2 <= 0) e._blinking = false; } setFishExpr(e, e._blinking ? 'blink' : 'normal'); }
    setFishClip(e, (pd < 1.6) ? 'Swimming_Fast' : 'Swimming_Normal');
    e.mixer && e.mixer.update(dt);
  }

  /* --- 기포 (게임 기포 + 상승 기포 기둥) --- */
  let bi = 0; const pool = A3.bubblePool;
  const useBubble = (x, y, z, sz, op) => { if (bi >= pool.length) return; const sp = pool[bi++]; sp.visible = true; sp.position.set(x, y, z); sp.scale.setScalar(sz); sp.material.opacity = op; };
  for (let i = 0; i < G.bubbles.length; i++) {
    const b = G.bubbles[i]; const u = Math.min(1, b.t / b.dur); const al = Math.sin(u * Math.PI);
    useBubble((b.x - AWW / 2) * S, 0.55 + u * 1.4, (b.y - AWH / 2) * S, (b.r * S) * 5.5, al * 0.85);
  }
  for (let i = 0; i < 14; i++) { const ph = (t * (0.25 + (i % 4) * 0.05) + i * 0.37) % 1; const bx = ((i * 73) % 23 - 11) + Math.sin(t + i) * 0.2, bz = ((i * 51) % 13 - 6); useBubble(bx, 0.2 + ph * 5.6, bz, 0.08 + (i % 3) * 0.05, Math.sin(ph * Math.PI) * 0.7); }
  for (let i = bi; i < pool.length; i++) if (pool[i].visible) pool[i].visible = false;

  /* --- 렌더 --- */
  try { renderer.render(scene, cam); } catch (e) { A3.failed = true; A3.reason = 'render:' + e; }
}

/* ================================================================ 8) 시작 · 정지 · 상태 */
function start(G, root){
  stop();
  A3.G = G; A3.root = root || G.root || null; A3.active = true; A3.ok = false; A3.frameNo = 0; A3.lastEats = G.eats || 0; A3.chewT = 0;
  A3.playerEnt = null; A3.foodEnts = new Map(); A3.rivalEnts = []; A3.friendEnts = new Map();
  if (!THREE || !THREE.GLTFLoader) { A3.failed = true; A3.reason = 'no-three'; A3.active = false; return { ok: false, failed: true, reason: A3.reason }; }
  if (A3.failed && A3.reason === 'webgl') { return { ok: false, failed: true, reason: 'webgl' }; }
  startLoad(G);
  const handle = { get ok(){ return A3.ok; }, get failed(){ return A3.failed; }, get reason(){ return A3.reason; } };
  G.a3d = handle;
  return handle;
}
function stop(){
  A3.active = false; A3.ok = false; A3.ready = false;
  try { if (A3.root) A3.root.classList.remove('a3d-on'); } catch (e) {}
  try { if (A3.scene) { A3.scene.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { try { if (o.geometry) o.geometry.dispose(); } catch (e) {} } }); } } catch (e) {}
  try { if (A3.renderer) { A3.renderer.dispose(); try { A3.renderer.forceContextLoss(); } catch (e) {} } } catch (e) {}
  if (A3.canvas && A3.canvas.parentNode) { try { A3.canvas.parentNode.removeChild(A3.canvas); } catch (e) {} }
  A3.renderer = null; A3.scene = null; A3.cam = null; A3.canvas = null; A3.ready = false;
  A3.playerEnt = null; A3.foodEnts = new Map(); A3.rivalEnts = []; A3.friendEnts = new Map(); A3.school = []; A3.deco = [];
  A3.rays = []; A3.caustics = []; A3.kelps = []; A3.bubblePool = []; A3.occluders = []; A3.hideSpots = []; A3.boat = null; A3.whale = null; A3.surface = null;
  A3.G = null; A3.root = null; A3.loading = false; A3._w = 0; A3._h = 0; A3.aqua3d = A3.aqua3d || {};
}
function status(){
  const G = A3.G;
  const pe = A3.playerEnt;
  return {
    ok: !!A3.ok, active: !!A3.active, failed: !!A3.failed, reason: A3.reason || '',
    loading: !!A3.loading && !A3.ok, fishReady: A3.fishReady, fishTotal: A3.fishTotal, reefReady: A3.reefReady, reefTotal: A3.reefTotal,
    coreFishReady: A3.coreFishReady, coreReefReady: A3.coreReefReady,
    fishFiles: Object.keys(A3.fishSrc), reefFiles: Object.keys(A3.reefSrc),
    frames: A3.frames, cam: A3.camInfo || null,
    ents: { player: !!pe, foods: A3.foodEnts ? A3.foodEnts.size : 0, rivals: (A3.rivalEnts || []).filter(r => r && r.ent && r.ent.root.visible).length, friends: A3.friendEnts ? A3.friendEnts.size : 0, school: (A3.school || []).length },
    school: (A3.school || []).length, godRays: A3.rays ? A3.rays.length : 0, caustics: A3.caustics ? A3.caustics.length : 0, kelps: A3.kelps ? A3.kelps.length : 0, reefObjects: A3.occluders ? A3.occluders.length : 0, hideSpots: A3.hideSpots ? A3.hideSpots.length : 0,
    player: pe ? { expr: A3.playerExpr, mood: A3.playerMood, clip: pe.cur, yaw: +pe.yaw.toFixed(2), bank: +pe.bankRoll.toFixed(2), eyes: pe.eyes.length, scale: +pe.root.scale.x.toFixed(3) } : null,
    scared: A3.scared || 0, predators: A3.predators || 0, hidden: !!A3.hidden, waterSurface: !!A3.surface, boat: !!A3.boat, whale: !!A3.whale,
    eyeTex: _eyeTex ? Object.keys(_eyeTex) : [],
    expression: A3.playerExpr || 'normal'
  };
}
V108.aqua3D.start = start; V108.aqua3D.stop = stop; V108.aqua3D.frame = frame; V108.aqua3D.status = status; V108.aqua3D.faceStatus = V108.aqua3D.status;
if (V106) { V106.aqua3D = V108.aqua3D; }
/* 테스트 편의: 표정 강제 + 프로브 */
V108.aquaDebug = {
  status(){ return status(); },
  forceExpr(k){ const pe = A3.playerEnt; if (pe) { setFishExpr(pe, k); A3.playerExpr = k; } return A3.playerExpr; },
  setZoom(m){ const G = A3.G; if (G) G.zoomMul = Math.max(0.72, Math.min(1.5, +m || 1)); return G ? G.zoomMul : null; },
  info(){ return { ok: A3.ok, cam: A3.camInfo, frames: A3.frames, fish: A3.fishReady, reef: A3.reefReady, reason: A3.reason, note: 'cute_fish_pack only' }; }
};
})(window.CPL);
