/* 🐾 큐브 펫 랜드 v10.8 — petland-v108-aqua3d.js
   『큐브 펫 아쿠아 먹방』 3D 바다 레이어 (Three.js r149)
   · 100% cute_fish_pack 35종 (assets/models/fish/cute/*.glb) — 구형 fish_pack 7종 근거리 사용 0 (whale.glb 만 먼 안개 실루엣)
   · assets/models/reef/*.glb 25종 — 해저 모래·산호초·다시마 숲(살랑 sway)·암석 아치·난파선 (재질별 병합으로 드로우콜 대폭 감소)
   · 팝 캔디 HSL 색톤 + 3D 눈알 구(Sphere) 그라데이션 CanvasTexture + 표정 5종 + 깜빡임 + Attack 먹방(입 오물오물)
   · 햇빛 기둥(God rays) · 수면 물결 · 깊이 안개(FogExp2) · 기포 파티클 · 군집 물고기 떼(boids) · 포식자 붉은 경계 오라
   · WebGL/GLB 실패 시 안전 폴백: G.a3d.ok=false → 기존 2D 캔버스가 그대로 그림
   · v10.8 tech pass: 렌더러 DOM 캔버스 연결, 템플릿 재질 병합 드로우콜 최적화, 화면 밖 스키닝 컬링, 적응형 해상도(dprMul),
     세션 종료 시 텍스처/재질/컨텍스트 정리(재입장 0 누수), 재입장 캐시 즉시 복원, 플레이어 성장 모델 반영, 눈알 방향/크기 보정 */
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
const FOCUS_Y = 0.62;                /* 카메라 기준 수영 높이 — 2D 논리좌표와 3D 투영을 일치 */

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
/* 플레이어 레벨 → 아트키 (v106 AQ_TIER_ART 와 동일 순서) */
const TIER_ART = ['clown', 'clown', 'blue_tang', 'blue_tang', 'puffer', 'puffer', 'angler', 'angler', 'shark', 'shark', 'shark', 'orca', 'orca', 'orca'];
function playerArtFor(lv){ return TIER_ART[Math.max(0, Math.min(TIER_ART.length - 1, (lv | 0) - 1))]; }

/* ================================================================ 1) 상태 */
const A3 = V108.aqua3D = {
  active: false, ok: false, loading: false, failed: false, reason: '', gen: 0, webglDead: false, coreDone: false, builds: 0, stops: 0, lastStop: null,
  renderer: null, scene: null, cam: null, canvas: null, root: null, G: null,
  fishSrc: {}, reefSrc: {}, fishTried: 0, fishReady: 0, fishTotal: ALL_FISH.length, reefReady: 0, reefTotal: REEF_FILES.length,
  coreFishReady: 0, coreReefReady: 0, ents: new Map(), foodEnts: new Map(), rivalEnts: [], friendEnts: new Map(),
  deco: [], hideSpots: [], occluders: [], particles: null, bubblePool: [], rays: [], caustics: [], kelps: [],
  frameNo: 0, frames: 0, lastT: 0, t: 0, timeScale: 1,
  lastEats: 0, chewT: 0, scared: 0, predators: 0, hidden: false, playerExpr: 'normal', heartbeatT: 0,
  audioCtx: null, lastTilt: 0,
  sessionTex: [], sessionGeo: [], eyeGeo: null, playerEnt: null, playerArt: null,
  perf: { acc: 0, n: 0, ms: 16.7, dprMul: 1 }, renderInfo: null, _w: 0, _h: 0, _dpr: 0, _toT: null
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
      /* 1) 흰자위 + 다크 림 (영롱한 구형 눈알) — 자극적인 순백 대신 살짝 푸른 그라데이션 */
      let g = x.createRadialGradient(54, 50, 6, 64, 64, 62); g.addColorStop(0, '#ffffff'); g.addColorStop(0.64, '#e6f5ff'); g.addColorStop(1, '#9fd0f0');
      x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
      x.lineWidth = 6; x.strokeStyle = '#0b1a33'; x.beginPath(); x.arc(64, 64, 59, 0, Math.PI * 2); x.stroke();
      /* 발그레 볼터치(눈 아래) */
      let bl = x.createRadialGradient(64, 118, 2, 64, 118, 30); bl.addColorStop(0, 'rgba(255,120,150,.42)'); bl.addColorStop(1, 'rgba(255,120,150,0)');
      x.fillStyle = bl; x.beginPath(); x.ellipse(64, 118, 30, 12, 0, 0, Math.PI * 2); x.fill();
      draw(x);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t;
    };
    const iris = (x, r, pupil, hi) => {
      /* 사파이어 네이비 → 스카이블루 영롱 홍채 */
      let g = x.createRadialGradient(64, 54, 2, 64, 66, r); g.addColorStop(0, '#c8f8ff'); g.addColorStop(0.30, '#4fc4ff'); g.addColorStop(0.64, '#1f6be0'); g.addColorStop(1, '#0a1a52');
      x.fillStyle = g; x.beginPath(); x.arc(64, 64, r, 0, Math.PI * 2); x.fill();
      x.lineWidth = 3; x.strokeStyle = '#071a3a'; x.beginPath(); x.arc(64, 64, r, 0, Math.PI * 2); x.stroke();
      if (pupil > 0) { x.fillStyle = '#050b1c'; x.beginPath(); x.arc(64, 64, pupil, 0, Math.PI * 2); x.fill(); }
      if (hi) { x.fillStyle = 'rgba(255,255,255,.96)'; x.beginPath(); x.arc(64 - r * 0.36, 64 - r * 0.40, r * 0.26, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(64 + r * 0.34, 64 + r * 0.28, r * 0.11, 0, Math.PI * 2); x.fill(); }
    };
    _eyeTex.normal = mk((x) => { iris(x, 44, 20, true); });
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
      iris(x, 26, 10, true);
      x.lineWidth = 6; x.strokeStyle = '#0b1a33'; x.lineCap = 'round';
      x.beginPath(); x.moveTo(26, 22); x.lineTo(54, 32); x.moveTo(102, 22); x.lineTo(74, 32); x.stroke();
      /* 땀방울 */
      x.fillStyle = '#8fdcff'; x.strokeStyle = '#1b5b9a'; x.lineWidth = 3; x.beginPath(); x.moveTo(104, 76); x.quadraticCurveTo(116, 96, 104, 106); x.quadraticCurveTo(92, 96, 104, 76); x.closePath(); x.fill(); x.stroke();
    });
    _eyeTex.angry = mk((x) => {
      iris(x, 40, 17, true);
      /* 치켜 올라간 눈매 */
      x.fillStyle = '#0b1a33'; x.beginPath(); x.moveTo(14, 10); x.lineTo(118, 34); x.lineTo(118, 0); x.lineTo(14, 0); x.closePath(); x.fill();
      x.lineWidth = 8; x.strokeStyle = '#0b1a33'; x.lineCap = 'round'; x.beginPath(); x.moveTo(18, 20); x.lineTo(58, 42); x.stroke();
      x.beginPath(); x.moveTo(110, 24); x.lineTo(74, 42); x.stroke();
      x.fillStyle = '#ff5a4a'; x.beginPath(); x.arc(40, 50, 5, 0, Math.PI * 2); x.fill();
    });
    return _eyeTex[kind];
  } catch (e) { return null; }
}

/* ================================================================ 3) 팝 캔디 색톤 + 눈알 구 추출 + 산호초 템플릿 병합 */
function popCandy(mat){
  try {
    if (!mat || !mat.color) return mat;
    const hsl = { h: 0, s: 0, l: 0 };
    /* glTF 색은 선형값 → 표시(sRGB) 공간에서 채도를 올려야 팝 캔디 원색이 나온다 */
    mat.color.convertLinearToSRGB(); mat.color.getHSL(hsl);
    /* glTF 물고기 색은 어둡고 탁한 선형값 → 표시(sRGB) 공간에서 밝기·채도를 올려 팝 캔디 색으로. 어두운 검은 띠는 그대로 둠 */
    const s = hsl.s < 0.12 ? hsl.s : Math.min(1, Math.max(hsl.s * 1.7 + 0.1, 0.6)); /* 무채색(회색·흑백 줄무늬)은 채도를 올리지 않음(빨간색으로 변질 방지) */
    let l;
    if (hsl.s < 0.12) l = hsl.l > 0.4 ? Math.min(0.9, hsl.l * 1.6 + 0.1) : Math.min(0.9, hsl.l * 1.06); /* 회색조: 밝은 쪽(흰 줄무늬)은 흰색으로, 어두운 쪽(검은 띠)은 유지 */
    else l = hsl.l < 0.25 ? Math.min(0.9, hsl.l * 1.06) : Math.min(0.74, hsl.l * 1.45 + 0.12);
    mat.color.setHSL(hsl.h, s, l); mat.color.convertSRGBToLinear();
    mat.roughness = 0.42; mat.metalness = 0.04;
    if (mat.emissive) { mat.emissive.setHSL(hsl.h, s, Math.min(0.42, l * 0.42)); mat.emissive.convertSRGBToLinear(); mat.emissiveIntensity = 0.12; }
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
  const rootInv = new THREE.Matrix4().copy(scene.matrixWorld).invert();
  scene.traverse((o) => {
    if (!o.isMesh && !o.isSkinnedMesh) return;
    o.frustumCulled = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const isEye = mats.some(m => m && (_eyeRe.test(m.name || '') || _eyeRe.test(o.name || '')));
    if (isEye) {
      /* 눈 메시에서 좌/우 클러스터 중심·반지름 추출 (템플릿 루트 정규화 공간 기준) */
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
          const l2r = new THREE.Matrix4().multiplyMatrices(rootInv, o.matrixWorld);
          const sc = l2r.getMaxScaleOnAxis();
          const keys = Object.keys(clusters);
          keys.forEach((k) => {
            const c = clusters[k]; if (c.n < 3) return;
            const v = new THREE.Vector3(c.x / c.n, c.y / c.n, c.z / c.n).applyMatrix4(l2r);
            const rx = (c.maxx - c.minx) / 2, ry = (c.maxy - c.miny) / 2, rz = (c.maxz - c.minz) / 2;
            const rad = Math.max(rx, ry, rz, 0.0004) * sc * 1.04;
            eyeInfos.push({ pos: [v.x, v.y, v.z], r: rad, side: k, meshName: o.name || '' });
          });
        }
      } catch (e) {}
      o.visible = false; o.userData._isEye = true;
      return;
    }
    if (Array.isArray(o.material)) { o.material = o.material.map(m => popCandy(m.clone())); }
    else if (o.material) { o.material = popCandy(o.material.clone()); }
  });
  return { scene: scene, animations: gltf.animations || [], eyeInfos: eyeInfos, key: key };
}

/* 산호초 GLB: 프리미티브 수가 많아(켈프숲 232개 등) 한 인스턴스가 드로우콜 수백 개를 만든다.
   → 템플릿 로드 시 노드 변환을 구움(bake) + 재질별로 하나의 BufferGeometry 로 병합 (인스턴스는 지오메트리/재질 공유). */
const _reefMats = {};
function reefMat(srcMat){
  try {
    const c = srcMat && srcMat.color ? srcMat.color : null;
    const key = ((srcMat && srcMat.name) || 'reef') + '|' + (c ? c.getHexString() : 'ffffff');
    if (_reefMats[key]) return _reefMats[key];
    const col = c ? c.clone() : new THREE.Color(0.8, 0.8, 0.8);
    try {
      const hsl = { h: 0, s: 0, l: 0 };
      col.convertLinearToSRGB(); col.getHSL(hsl);
      /* 밝은 파스텔 원본 → 중간 명도를 살짝 눌러(거듭제곱) 원색이 살도록, 흰색은 흰색 유지. 모래는 더 진한 황금빛으로 */
      const isSand = /sand/i.test((srcMat && srcMat.name) || '');
      col.setHSL(hsl.h, Math.min(1, Math.max(hsl.s * (isSand ? 1.08 : 1.3), 0.5)), Math.min(0.92, Math.max(0.08, Math.pow(hsl.l, isSand ? 2.15 : 1.7))));
      col.convertSRGBToLinear();
    } catch (e) {}
    const mat = new THREE.MeshLambertMaterial({ color: col });
    mat.name = (srcMat && srcMat.name) || 'reef';
    _reefMats[key] = mat; return mat;
  } catch (e) { return new THREE.MeshLambertMaterial({ color: 0x88aa88 }); }
}
function prepReefTemplate(gltf){
  const root = gltf.scene; root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return;
    const g = o.geometry; if (!g || !g.attributes || !g.attributes.position) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!mat) return;
    const mkey = (mat.uuid || mat.name || 'm');
    let b = buckets.get(mkey);
    if (!b) { b = { mat: mat, pos: [], nor: [], uv: [], idx: [], base: 0 }; buckets.set(mkey, b); }
    m4.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m4);
    const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv;
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(m4); b.pos.push(v.x, v.y, v.z);
      if (na) { v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); b.nor.push(v.x, v.y, v.z); } else b.nor.push(0, 1, 0);
      if (ua) b.uv.push(ua.getX(i), ua.getY(i)); else b.uv.push(0, 0);
    }
    if (g.index) { const ia = g.index; for (let i = 0; i < ia.count; i++) b.idx.push(b.base + ia.getX(i)); }
    else { for (let i = 0; i < pa.count; i++) b.idx.push(b.base + i); }
    b.base += pa.count;
  });
  const group = new THREE.Group(); let tris = 0, draws = 0;
  buckets.forEach((b) => {
    if (!b.base || !b.idx.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.setIndex(b.base > 65535 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    tris += b.idx.length / 3; draws++;
    const mesh = new THREE.Mesh(geo, reefMat(b.mat)); mesh.frustumCulled = true; mesh.name = (b.mat.name || 'reef') + '_merged';
    group.add(mesh);
  });
  return { scene: group, draws: draws, tris: tris };
}

function buildFishEntity(tpl, opts){
  if (!tpl) return null;
  const root = new THREE.Group(); const bank = new THREE.Group(); root.add(bank);
  let model;
  try { model = THREE.SkeletonUtils.clone(tpl.scene); } catch (e) { model = tpl.scene.clone(true); }
  bank.add(model);
  const acts = {}; const mixer = new THREE.AnimationMixer(model);
  (tpl.animations || []).forEach(c => { const nm = (c.name || '').split('|').pop(); if (nm) acts[nm] = mixer.clipAction(c); });
  const ent = { root: root, bank: bank, model: model, mixer: mixer, acts: acts, cur: null, oneShot: 0, eyes: [], eyeMat: null, expr: null, blinkT: 1 + Math.random() * 4, blinkT2: 0, size: 1, yaw: 0, bankRoll: 0, tpl: tpl, phase: Math.random() * 6.28, glowY: 0.62, vis: true };
  /* 3D 눈알 구 — 템플릿 정규화 공간의 눈 클러스터 중심에 밀착. 지오메트리는 공유(단위 구 × scale), 재질은 개체당 1개(좌우 눈 공유) */
  try {
    if (tpl.eyeInfos && tpl.eyeInfos.length && !(opts && opts.noEyes)) {
      if (!A3.eyeGeo) A3.eyeGeo = new THREE.SphereGeometry(1, 14, 10);
      const eyeMat = new THREE.MeshStandardMaterial({ map: eyeTexture('normal'), roughness: 0.18, metalness: 0.0, emissive: 0xffffff, emissiveMap: eyeTexture('normal'), emissiveIntensity: 0.28 });
      ent.eyeMat = eyeMat;
      tpl.eyeInfos.forEach((ei) => {
        const sp = new THREE.Mesh(A3.eyeGeo, eyeMat);
        sp.position.set(ei.pos[0], ei.pos[1], ei.pos[2]);
        sp.scale.setScalar(ei.r);
        /* 홍채(텍스처 중심 = 구의 +X)가 바깥+위+앞 쪽을 향하고, 눈 그림의 위쪽(속눈썹)이 등쪽(+Y)을 향하도록 기저 직접 구성 */
        try {
          const sgn = (ei.side === 'L') ? -1 : 1;
          const fwd = new THREE.Vector3(sgn * 0.62, 0.66, 0.42).normalize();
          const up = new THREE.Vector3(0, 1, 0).addScaledVector(fwd, -fwd.y).normalize();
          const zAx = new THREE.Vector3().crossVectors(fwd, up).normalize();
          sp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fwd, up, zAx));
        } catch (e) {}
        sp.frustumCulled = false;
        model.add(sp); ent.eyes.push({ mesh: sp, mat: eyeMat });
      });
    }
  } catch (e) {}
  /* 기본 헤엄 클립 */
  try {
    const sn = acts['Swimming_Normal'] || acts['Swimming_Fast'] || Object.values(acts)[0];
    if (sn) { sn.reset(); sn.setLoop(THREE.LoopRepeat, Infinity); sn.play(); ent.cur = sn === acts['Swimming_Normal'] ? 'Swimming_Normal' : (sn === acts['Swimming_Fast'] ? 'Swimming_Fast' : Object.keys(acts).find(k => acts[k] === sn)); }
  } catch (e) {}
  return ent;
}
function disposeEnt(ent){
  if (!ent) return;
  try { if (ent.mixer) ent.mixer.stopAllAction(); } catch (e) {}
  try { if (ent.eyeMat) ent.eyeMat.dispose(); } catch (e) {}
  try { if (ent.root && ent.root.parent) ent.root.parent.remove(ent.root); } catch (e) {}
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
function startLoad(){
  if (A3.loading) return;
  const missingFish = ALL_FISH.filter(k => !A3.fishSrc[k]);
  const missingReef = REEF_FILES.filter(k => !A3.reefSrc[k]);
  if (!missingFish.length && !missingReef.length) { A3.loading = false; if (!A3.coreDone) { A3.coreDone = true; onCoreLoaded(); } return; }
  A3.loading = true; A3.failed = false; A3.reason = '';
  const gen = A3.gen;
  const loader = new THREE.GLTFLoader();
  const coreMissF = missingFish.filter(k => CORE_FISH.indexOf(k) >= 0);
  const coreMissR = missingReef.filter(k => REEF_CORE.indexOf(k) >= 0);
  let pendingCore = coreMissF.length + coreMissR.length;
  let finishedCore = pendingCore === 0;
  if (finishedCore) A3.coreDone = true;
  const doneCore = () => { pendingCore--; if (pendingCore <= 0 && !finishedCore) { finishedCore = true; A3.coreDone = true; onCoreLoaded(); } };
  let pendingAll = missingFish.length + missingReef.length;
  const oneDone = () => {
    pendingAll--;
    if (pendingAll <= 0) { A3.loading = false; clearTimeout(A3._toT); A3._toT = null; }
    if (gen === A3.gen && A3.active) { try { updateLoadHint(); } catch (e) {} }
  };
  missingFish.forEach((k) => {
    loadGLB(loader, CUTE_BASE + k + '.glb' + Q).then((gltf) => {
      A3.fishTried++;
      if (gltf) { try { A3.fishSrc[k] = prepFishTemplate(gltf, k); A3.fishReady++; if (CORE_FISH.indexOf(k) >= 0) A3.coreFishReady++; } catch (e) {} }
      if (CORE_FISH.indexOf(k) >= 0) doneCore();
      oneDone();
    });
  });
  missingReef.forEach((k) => {
    loadGLB(loader, REEF_BASE + k + '.glb' + Q).then((gltf) => {
      if (gltf) { try { A3.reefSrc[k] = prepReefTemplate(gltf); A3.reefReady++; if (REEF_CORE.indexOf(k) >= 0) A3.coreReefReady++; } catch (e) {} }
      if (REEF_CORE.indexOf(k) >= 0) doneCore();
      oneDone();
    });
  });
  /* 14초 타임아웃 → 실패 폴백 (2D 유지) */
  clearTimeout(A3._toT);
  A3._toT = setTimeout(() => { if (A3.active && !A3.ok && !A3.coreDone) { A3.failed = true; A3.reason = 'timeout'; } }, 14000);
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
/* 깊은 물빛 가장자리 비네트 — 가운데는 투명, 화면 끝이 청록 물색으로 잠김 */
function mkVignetteTex(){
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 40, 128, 128, 190);
  g.addColorStop(0, 'rgba(10,86,116,0)'); g.addColorStop(0.55, 'rgba(10,86,116,0)'); g.addColorStop(0.82, 'rgba(8,70,100,0.26)'); g.addColorStop(1, 'rgba(6,54,82,0.58)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

function buildScene(G){
  const root = G.root;
  const stage = root.querySelector('.v96-stage') || root;
  const cv = document.createElement('canvas'); cv.className = 'v108-aq3d'; cv.setAttribute('aria-hidden', 'true');
  stage.insertBefore(cv, stage.firstChild);
  let renderer;
  try {
    /* 렌더러가 DOM에 붙은 cv를 직접 그려야 화면에 나옴 (기본 생성 캔버스는 DOM 밖) */
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  } catch (e) { try { cv.parentNode && cv.parentNode.removeChild(cv); } catch (er) {} A3.failed = true; A3.reason = 'webgl'; A3.webglDead = true; return false; }
  if (!renderer || (renderer.getContext && renderer.getContext().isContextLost && renderer.getContext().isContextLost())) { try { cv.parentNode && cv.parentNode.removeChild(cv); } catch (er) {} A3.failed = true; A3.reason = 'webgl-lost'; return false; }
  const Wp = Math.max(320, window.innerWidth || 390), Hp = Math.max(480, window.innerHeight || 844);
  const dpr = Math.min(2, window.devicePixelRatio || 1, 1700 / Math.max(Wp, Hp));
  renderer.setPixelRatio(dpr); renderer.setSize(Wp, Hp, false);
  A3._w = Wp; A3._h = Hp; A3._dpr = dpr;
  /* ACES 필름 톤매핑은 채도를 크게 깎아 파스텔로 만듬 → 원색 팝 캔디용 NoToneMapping */
  try { renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = 1.0; } catch (e) {}
  A3.renderer = renderer; A3.canvas = cv;
  A3.perf.acc = 0; A3.perf.n = 0; A3.perf.ms = 16.7; A3.perf.dprMul = 1; A3.lastT = 0;
  const gen = A3.gen;
  try { cv.addEventListener('webglcontextlost', (e) => { try { e.preventDefault(); } catch (er) {} A3.ok = false; A3.failed = true; A3.reason = 'webgl-lost'; try { A3.root && A3.root.classList.remove('a3d-on'); } catch (er) {} }, false); } catch (e) {}

  const scene = new THREE.Scene(); A3.scene = scene;
  /* 깊은 바다 느낌: 진한 청록 배경 + 옅은 안개 (이전엔 과다한 안개·노출로 전체가 뿌옇게 뜸) */
  scene.background = new THREE.Color(0x0b4e6e);
  scene.fog = new THREE.FogExp2(0x0a4460, 0.011);
  /* 조명: 열대 태양 + 물빛 반사 (합산 광량 ~1.0 으로 낮춰 원색이 살도록) */
  const hemi = new THREE.HemisphereLight(0xcff6ff, 0x245e6e, 0.42); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2cc, 0.62); sun.position.set(3.5, 12, 5.5); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x49ccff, 0.22); rim.position.set(-7, 4, -5); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(38, Wp / Hp, 0.1, 120); A3.cam = cam;

  const track = (t2) => { A3.sessionTex.push(t2); return t2; };
  const trackGeo = (g2) => { A3.sessionGeo.push(g2); return g2; };

  /* ---- 해저 모래 바닥 + 타일 (reef flat_sand_tile / sand_ripple_tile) ---- */
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(30, 20)), reefMat({ color: new THREE.Color(0.83, 0.75, 0.52), name: 'sand_floor' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.06; scene.add(floor);
  const tiles = ['flat_sand_tile', 'sand_ripple_tile', 'sand_ripple_tile', 'flat_sand_tile', 'sand_ripple_tile', 'turtle_grass_tile'];
  let ti = 0;
  for (let ix = -3; ix <= 3; ix++) for (let iz = -2; iz <= 2; iz++) {
    const nm = tiles[(ti++) % tiles.length]; const src = A3.reefSrc[nm] || A3.reefSrc.flat_sand_tile || A3.reefSrc.sand_ripple_tile;
    if (!src) continue;
    try {
      const t = src.scene.clone(true); t.position.set(ix * 4, 0, iz * 4); t.rotation.y = ((ix + iz) % 4) * (Math.PI / 2); t.scale.setScalar(1.03); scene.add(t);
    } catch (e) {}
  }
  /* ---- 산호초 · 다시마 · 바위 · 아치 · 난파선 ---- */
  const rng = (function(){ let s = 7777; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; })();
  const addReef = (name, x, z, scale, opts) => {
    const src = A3.reefSrc[name]; if (!src) return null; opts = opts || {};
    try {
      const o = src.scene.clone(true); o.position.set(x, opts.y || 0, z); o.rotation.y = opts.ry != null ? opts.ry : rng() * 6.28; const sc = scale || 1; o.scale.setScalar(sc); scene.add(o); A3.occluders.push(o);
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

  /* ---- 햇빛 기둥 (God rays) — 카메라가 위에서 내려다보므로 바닥에 드는 사선 빛줄기로 그린다 ---- */
  const rayTex = track(mkRayTex());
  for (let i = 0; i < 7; i++) {
    const m = new THREE.MeshBasicMaterial({ map: rayTex, color: 0xffe6a0, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.9 + (i % 3) * 0.5, 12.5)), m);
    mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = -0.52 + (i % 2 ? 0.12 : 0);
    mesh.position.set(-10 + i * 3.4, 0.12 + (i % 3) * 0.015, -5 + (i % 4) * 2.6);
    scene.add(mesh);
    A3.rays.push({ m: mesh, ph: i * 1.7, base: m.opacity, bx: mesh.position.x });
  }
  /* ---- 수면 물결(옅은 반투명 평면) + 해저 카우스틱 ---- */
  const surf = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(34, 24)), new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.03, depthWrite: false, side: THREE.DoubleSide }));
  surf.rotation.x = -Math.PI / 2; surf.position.y = 6.2; scene.add(surf); A3.surface = surf;
  const causTex = track(mkCausticTex());
  for (let i = 0; i < 9; i++) {
    const m = new THREE.MeshBasicMaterial({ map: causTex, color: 0xfff6c8, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1, 1)), m); s.rotation.x = -Math.PI / 2; s.position.set((i % 3 - 1) * 7.5, 0.05, (Math.floor(i / 3) - 1) * 4.6); s.scale.setScalar(4.5 + (i % 3) * 1.2); scene.add(s);
    A3.caustics.push({ m: s, ph: i * 2.1, bx: s.position.x, bz: s.position.z });
  }
  /* ---- 수면 위 통통배 (cute/boat.glb) — 수면 연출 소품 ---- */
  loadGLB(new THREE.GLTFLoader(), CUTE_BASE + 'boat.glb' + Q).then((g) => {
    if (!g) return;
    if (!(A3.active && gen === A3.gen && A3.scene === scene)) return;
    try { const b = THREE.SkeletonUtils.clone(g.scene); b.position.set(6.5, 6.15, 2.0); b.rotation.y = 0.6; const bx = new THREE.Box3().setFromObject(b); const bs = new THREE.Vector3(); bx.getSize(bs); const k = 2.6 / Math.max(0.001, Math.max(bs.x, bs.z)); b.scale.multiplyScalar(k); scene.add(b); A3.boat = b; } catch (e) {}
  });
  /* ---- 원경 심해 실루엣 (whale.glb — 먼 안개 너머로만, 화풍 충돌 0) ---- */
  loadGLB(new THREE.GLTFLoader(), 'assets/models/fish/whale.glb' + Q).then((g) => {
    if (!g) return;
    if (!(A3.active && gen === A3.gen && A3.scene === scene)) return;
    try {
      const w = THREE.SkeletonUtils.clone(g.scene); const bx = new THREE.Box3().setFromObject(w); const bs = new THREE.Vector3(); bx.getSize(bs); const k = 7 / Math.max(0.001, bs.x); w.scale.multiplyScalar(k); w.position.set(-13.5, 3.4, -11.5);
      w.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: 0x0a4d66, transparent: true, opacity: 0.5, depthWrite: false }); } });
      scene.add(w); A3.whale = w;
    } catch (e) {}
  });
  /* ---- 기포 파티클 (스프라이트 풀) ---- */
  const bubTex = track(mkBubbleTex());
  for (let i = 0; i < 36; i++) {
    const m = new THREE.SpriteMaterial({ map: bubTex, transparent: true, opacity: 0, depthWrite: false });
    const sp = new THREE.Sprite(m); sp.scale.setScalar(0.12); sp.visible = false; scene.add(sp); A3.bubblePool.push(sp);
  }
  /* ---- 군집 물고기 떼 (boids 장식용) ---- */
  const school = [];
  const sOpt = { noEyes: true }; /* 작은 배경 물고기 떼는 눈알 구 생략 (드로우콜 절약) */
  for (let i = 0; i < 7; i++) { const e = buildFishEntity(A3.fishSrc.tetra || A3.fishSrc.cardinal_fish || A3.fishSrc.clownfish, sOpt); if (e) { e.root.scale.setScalar(0.26 + (i % 3) * 0.04); e.yaw = Math.random() * 6.28; e.bx = (rng() * 2 - 1) * 8; e.bz = (rng() * 2 - 1) * 5; e.dir = Math.random() * 6.28; e.spd = 2.2 + rng() * 1.4; e.phase = i * 0.8; e.root.position.set(e.bx, 0.45, e.bz); scene.add(e.root); school.push(e); } }
  for (let i = 0; i < 6; i++) { const e = buildFishEntity(A3.fishSrc.cardinal_fish || A3.fishSrc.tetra, sOpt); if (e) { e.root.scale.setScalar(0.24); e.yaw = Math.random() * 6.28; e.bx = -4 + rng() * 3; e.bz = 2 + rng() * 2; e.dir = Math.random() * 6.28; e.spd = 2.0 + rng() * 1.2; e.school2 = true; e.phase = i * 1.1; e.root.position.set(e.bx, 0.45, e.bz); scene.add(e.root); school.push(e); } }
  A3.school = school;
  A3.auraTex = track(mkAuraTex());
  /* ---- 물빛 비네트 (카메라를 따라다니는 화면 오버레이 평면 — 드로우콜 1) ---- */
  try {
    const vg = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: track(mkVignetteTex()), transparent: true, depthWrite: false, depthTest: false, opacity: 0.95 }));
    vg.rotation.x = -Math.PI / 2; vg.position.set(0, 10, 0); vg.renderOrder = 60; vg.frustumCulled = false; scene.add(vg); A3.vignette = vg;
  } catch (e) {}
  A3.ready = true; A3.builds++;
  return true;
}

function onCoreLoaded(){
  if (!A3.active || !A3.G) return;
  if (A3.ok) return;
  if (A3.fishReady <= 0) { A3.failed = true; A3.reason = 'glb-failed'; A3.ok = false; return; }
  if (!A3.scene && !buildScene(A3.G)) { A3.ok = false; return; }
  A3.ok = true; A3.failed = false; A3.reason = '';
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
function frame(dt){
  const G = A3.G; if (!G || !A3.active) return;
  if (!A3.ok) { updateLoadHint(); return; }
  A3.frames++; A3.t += dt;
  const t = A3.t;
  const scene = A3.scene, cam = A3.cam, renderer = A3.renderer;
  /* --- 실측 프레임 시간(ms) + 적응형 해상도: 느리면 렌더 dpr 을 낮추고 쾌적하면 되돌림 --- */
  const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const realMs = A3.lastT ? Math.min(600, Math.max(1, nowMs - A3.lastT)) : 16.7; A3.lastT = nowMs;
  const P = A3.perf; P.acc += realMs; P.n++;
  if (P.n >= 20 || (P.n >= 3 && P.acc / P.n > 95)) {
    P.ms = P.acc / P.n; P.acc = 0; P.n = 0;
    if (P.ms > 42 && P.dprMul > 0.5) P.dprMul = Math.max(0.5, P.dprMul * 0.78);
    else if (P.ms < 24 && P.dprMul < 1) P.dprMul = Math.min(1, P.dprMul * 1.1);
  }
  /* --- 화면 크기/논리해상도 동기화 (프레임마다 Vector2 생성 없이 상태 추적) --- */
  const Wp = Math.max(200, window.innerWidth || 390), Hp = Math.max(300, window.innerHeight || 844);
  const baseDpr = Math.min(2, window.devicePixelRatio || 1, 1700 / Math.max(Wp, Hp));
  const dpr = Math.max(0.4, baseDpr * P.dprMul);
  if (A3._w !== Wp || A3._h !== Hp || Math.abs((A3._dpr || 0) - dpr) > 0.012) {
    A3._w = Wp; A3._h = Hp; A3._dpr = dpr;
    renderer.setPixelRatio(dpr); renderer.setSize(Wp, Hp, false); cam.aspect = Wp / Hp; cam.updateProjectionMatrix();
  }

  /* --- 카메라: 자동 성장 줌아웃 + 수동 확대/축소(zoomMul) — 수영 높이(FOCUS_Y) 기준면을 2D 논리좌표에 1:1 대응 --- */
  const aw = (G.aqLayout && G.aqLayout.w) || 440, ah = (G.aqLayout && G.aqLayout.h) || 720;
  const scale = G.scale || (aw / 600);
  const viewHpx = ah / Math.max(0.05, scale);
  const fov = 38 * Math.PI / 180, tilt = 0.30;
  const H = (viewHpx * S * 0.5) / (Math.tan(fov / 2) * Math.cos(tilt));
  const cx = (G.camX - AWW / 2) * S, cz = (G.camY - AWH / 2) * S;
  const shx = G.shake > 0 ? Math.sin(t * 90) * 0.12 * G.shake : 0, shz = G.shake > 0 ? Math.cos(t * 80) * 0.1 * G.shake : 0;
  cam.position.set(cx + shx, FOCUS_Y + H * Math.cos(tilt), cz + H * Math.sin(tilt) + shz);
  cam.lookAt(cx + shx, FOCUS_Y, cz + shz);
  cam.fov = 38; cam.far = Math.max(130, H * 4); cam.updateProjectionMatrix();
  A3.camInfo = { H: +H.toFixed(2), cx: +cx.toFixed(2), cz: +cz.toFixed(2), viewHpx: Math.round(viewHpx) };
  /* 화면 밖 컬링 범위 (월드 단위) */
  const vwU = (aw / Math.max(0.05, scale)) * S, vhU = (ah / Math.max(0.05, scale)) * S;
  const hx = vwU * 0.5 + 1.0, hz = vhU * 0.5 + 1.3;
  const inView = (wx, wz) => (wx > cx - hx && wx < cx + hx && wz > cz - hz && wz < cz + hz);

  /* --- 환경 애니메이션 --- */
  for (let i = 0; i < A3.rays.length; i++) { const r = A3.rays[i]; r.m.material.opacity = r.base * (0.72 + 0.28 * Math.sin(t * 0.7 + r.ph)); r.m.position.x = r.bx + Math.sin(t * 0.3 + r.ph) * 0.35; }
  for (let i = 0; i < A3.kelps.length; i++) { const k = A3.kelps[i]; k.o.rotation.z = Math.sin(t * 1.1 + k.ph) * k.amp; k.o.rotation.x = Math.cos(t * 0.8 + k.ph) * k.amp * 0.6; }
  for (let i = 0; i < A3.caustics.length; i++) { const c = A3.caustics[i]; c.m.position.x = c.bx + Math.sin(t * 0.32 + c.ph) * 0.9; c.m.position.z = c.bz + Math.cos(t * 0.27 + c.ph) * 0.7; c.m.material.opacity = 0.13 + 0.07 * Math.sin(t * 1.4 + c.ph); c.m.rotation.z = t * 0.06 + c.ph; }
  if (A3.surface) A3.surface.position.x = Math.sin(t * 0.2) * 0.6;
  if (A3.vignette) { const rV = Math.max(0.05, (FOCUS_Y + H * Math.cos(tilt) - 10) / H); A3.vignette.position.set(cx + shx, 10, cz + H * Math.sin(tilt) * (1 - rV)); A3.vignette.scale.set(vwU * rV * 1.04, vhU * rV * 1.04, 1); }
  if (A3.boat) { A3.boat.position.y = 6.15 + Math.sin(t * 1.3) * 0.08; A3.boat.rotation.z = Math.sin(t * 0.9) * 0.05; A3.boat.position.x = 6.5 + Math.sin(t * 0.2) * 0.5; }
  if (A3.whale) { A3.whale.position.x = -13.5 + Math.sin(t * 0.08) * 1.6; }

  /* --- 플레이어 (레벨에 따라 모델 성장: 흰동가리 → 파랑돔 → 복어 → 아귀 → 상어 → 범고래) --- */
  const p = G.p;
  const wantArt = playerArtFor(G.lv); A3.playerWantArt = wantArt;
  if (!A3.playerEnt || A3.playerArt !== wantArt) {
    if (A3.playerEnt) { const old = A3.playerEnt; try { A3.playerEnt = null; old.mixer && old.mixer.stopAllAction(); old.eyeMat && old.eyeMat.dispose(); A3.scene.remove(old.root); } catch (e) {} }
    A3.playerArt = null;
    const k = fishFileFor(wantArt, 0); const tpl = A3.fishSrc[k];
    if (tpl) { const ne = buildFishEntity(tpl, {}); if (ne) { ne.yaw = A3._lastPlayerYaw || 0; A3.scene.add(ne.root); A3.playerEnt = ne; A3.playerArt = wantArt; A3._lastPlayerYaw = 0; } }
  }
  if (A3.playerEnt) A3._lastPlayerYaw = A3.playerEnt.yaw;
  const pe = A3.playerEnt;
  const pSizePx = G.size;
  if (pe) {
    const len = pSizePx * 3 * S * 0.98; /* 2D 아트 박스(3r)와 동일한 길이 */
    pe.root.scale.setScalar(len);
    const wx = (p.x - AWW / 2) * S, wz = (p.y - AWH / 2) * S;
    pe.root.position.set(wx, 0.72 + Math.sin(t * 2.4) * 0.05, wz);
    const spd = Math.hypot(p.vx, p.vy);
    let yaw = pe.yaw;
    if (spd > 8) yaw = Math.atan2(p.vx, p.vy);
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

  /* --- 먹이 물고기 (화면 밖은 스킵: 스키닝/믹서/드로우콜 절약) --- */
  const seenFoods = new Set();
  for (let i = 0; i < G.foods.length; i++) {
    const f = G.foods[i]; if (f.dead) continue; seenFoods.add(f);
    const wx = (f.x - AWW / 2) * S, wz = (f.y - AWH / 2) * S;
    const vis = inView(wx, wz);
    let ent = A3.foodEnts.get(f);
    if (!ent) {
      if (!vis) continue;
      const key = f.gold ? 'gold' : f.type; const file = fishFileFor(key, (i + (G.stage | 0)) | 0);
      const tpl = A3.fishSrc[file]; if (!tpl) continue;
      ent = buildFishEntity(tpl, {}); if (!ent) continue;
      ent.file = file; ent.sizePx = f.r; ent.root.scale.setScalar(f.r * 3 * S * 0.95); scene.add(ent.root);
      if (f.gold) { try { const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: A3.auraTex || null, color: 0xffd84a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); gs.scale.setScalar(1.9); gs.position.y = 0; ent.root.add(gs); ent.goldAura = gs; } catch (e) {} }
      A3.foodEnts.set(f, ent);
    }
    if (ent.vis !== vis) { ent.vis = vis; ent.root.visible = vis; }
    if (!vis) continue;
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
  /* 사라진 먹이 정리 (+ 개체 재질/스프라이트 해제) */
  A3.foodEnts.forEach((ent, f) => {
    if (f.dead || !seenFoods.has(f)) {
      try { if (ent.goldAura && ent.goldAura.material) ent.goldAura.material.dispose(); } catch (e) {}
      disposeEnt(ent); A3.foodEnts.delete(f);
    }
  });

  /* --- 라이벌 8마리 --- */
  if (!A3.rivalEnts) A3.rivalEnts = [];
  for (let i = 0; i < G.rivals.length; i++) {
    const r = G.rivals[i];
    let rec = A3.rivalEnts[i];
    if (!rec || rec.obj !== r) {
      if (rec) { try { if (rec.aura) rec.aura.material.dispose(); } catch (e) {} disposeEnt(rec.ent); }
      const file = fishFileFor(r.art, i + (G.stage | 0)); const tpl = A3.fishSrc[file]; if (!tpl) continue;
      const ent = buildFishEntity(tpl, {}); if (!ent) continue;
      const src = new THREE.Sprite(new THREE.SpriteMaterial({ map: A3.auraTex, color: 0xff3018, transparent: true, opacity: 0.0, depthWrite: false })); src.scale.setScalar(2.2); src.position.set(0, 0.12, 0); ent.root.add(src);
      scene.add(ent.root); rec = { ent: ent, obj: r, objArr: G.rivals, aura: src, file: file, yaw: Math.random() * 6.28, bank: 0 };
      A3.rivalEnts[i] = rec;
    }
    const ent = rec.ent; if (!ent) continue;
    const wx = (r.x - AWW / 2) * S, wz = (r.y - AWH / 2) * S;
    const vis = !!r.alive && inView(wx, wz);
    if (ent.root.visible !== vis) ent.root.visible = vis;
    if (!vis) continue;
    ent.root.scale.setScalar(r.size * 3 * S * 0.98);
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
    rec.aura.material.opacity = (bigger && nearP < 560) ? (0.42 + 0.18 * Math.sin(t * 7 + i)) : 0;
    rec.aura.scale.setScalar(bigger ? 2.8 : 1.9);
    if (r.squash > 0.05) setFishClip(ent, 'Attack', true, 0.05); else if (spd > r.spd * 1.02) setFishClip(ent, 'Swimming_Fast'); else setFishClip(ent, 'Swimming_Normal');
    ent.mixer && ent.mixer.update(dt);
  }

  /* --- 친구 방(PeerJS) 동료 물고기 --- */
  try {
    const frs = V106.aquaRoom ? V106.aquaRoom.list() : [];
    const aliveFeed = new Set();
    for (const fr of frs) {
      aliveFeed.add(fr);
      const wx = (fr.x - AWW / 2) * S, wz = (fr.y - AWH / 2) * S;
      const vis = inView(wx, wz);
      let fe = A3.friendEnts.get(fr);
      if (!fe) {
        if (!vis) continue;
        const file = fishFileFor(fr.art || 'clown', 1); const tpl = A3.fishSrc[file]; if (!tpl) continue;
        const ent = buildFishEntity(tpl, {}); if (!ent) continue; ent.root.scale.setScalar((fr.size || 26) * 3 * S * 0.98); scene.add(ent.root);
        try { const ringGeo = new THREE.RingGeometry(0.5, 0.58, 28); A3.sessionGeo.push(ringGeo); const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x7ff3ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; ent.root.add(ring); } catch (e) {}
        A3.friendEnts.set(fr, ent); fe = ent;
      }
      if (fe.root.visible !== vis) fe.root.visible = vis;
      if (!vis) continue;
      fe.root.position.set(wx, 0.7, wz);
      const vyaw = Math.atan2(fr.vx || 0, fr.vy || 0); let dy = vyaw - fe.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      if (Math.hypot(fr.vx || 0, fr.vy || 0) > 4) { fe.yaw += dy * Math.min(1, dt * 7); fe.root.rotation.y = fe.yaw; }
      fe.root.scale.setScalar((fr.size || 26) * 3 * S * 0.98);
      setFishExpr(fe, 'happy'); fe.mixer && fe.mixer.update(dt);
    }
    A3.friendEnts.forEach((ent, fr) => { if (!aliveFeed.has(fr)) { disposeEnt(ent); A3.friendEnts.delete(fr); } });
  } catch (e) {}

  /* --- 군집 물고기 떼 (boids: 응집 + 분산 + 플레이어 회피, 화면 밖 컬링) --- */
  const sc = A3.school || [];
  for (let i = 0; i < sc.length; i++) {
    const e = sc[i]; if (!e) continue;
    const px0 = e.root.position.x, pz0 = e.root.position.z;
    const vis = inView(px0, pz0);
    if (e.root.visible !== vis) e.root.visible = vis;
    if (!vis) continue;
    const scx = e.school2 ? -3.5 : 1.5, scz = e.school2 ? 2.5 : -1.0;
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
  for (let i = 0; i < 14; i++) { const ph = (t * (0.25 + (i % 4) * 0.05) + i * 0.37) % 1; const bx = ((i * 73) % 23 - 11) + Math.sin(t + i) * 0.2, bz = ((i * 51) % 13 - 6); useBubble(bx, 0.2 + ph * 5.6, bz, 0.09 + (i % 3) * 0.05, Math.sin(ph * Math.PI) * 0.7); }
  for (let i = bi; i < pool.length; i++) if (pool[i].visible) pool[i].visible = false;

  /* --- 렌더 --- */
  try {
    renderer.render(scene, cam);
    const ri = renderer.info.render;
    A3.renderInfo = { calls: ri.calls, tris: ri.triangles, dpr: +dpr.toFixed(2), ms: +P.ms.toFixed(1), fps: +(1000 / (P.ms || 16.7)).toFixed(1), dprMul: +P.dprMul.toFixed(2), geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures };
  } catch (e) { A3.failed = true; A3.reason = 'render:' + e; }
}

/* ================================================================ 8) 시작 · 정지 · 상태 */
function start(G, root){
  stop();
  A3.G = G; A3.root = root || G.root || null; A3.active = true; A3.ok = false; A3.frameNo = 0; A3.lastEats = G.eats || 0; A3.chewT = 0;
  A3.playerEnt = null; A3.playerArt = null; A3.foodEnts = new Map(); A3.rivalEnts = []; A3.friendEnts = new Map();
  A3.failed = false; A3.reason = ''; A3.renderInfo = null;
  if (!THREE || !THREE.GLTFLoader) { A3.failed = true; A3.reason = 'no-three'; A3.active = false; return { ok: false, failed: true, reason: A3.reason }; }
  if (A3.webglDead) { A3.failed = true; A3.reason = 'webgl'; return { ok: false, failed: true, reason: 'webgl' }; }
  const handle = { get ok(){ return A3.ok; }, get failed(){ return A3.failed; }, get reason(){ return A3.reason; } };
  G.a3d = handle;
  /* 템플릿 캐시가 이미 준비됐으면(재입장) 씬을 즉시 구성 — 재로딩 0 */
  if (A3.coreDone && A3.fishReady > 0) {
    if (buildScene(G)) {
      A3.ok = true; A3.failed = false; A3.reason = '';
      try { if (A3.root) A3.root.classList.add('a3d-on'); } catch (e) {}
      try { G.a3dOk = true; } catch (e) {}
    }
  }
  if (!A3.ok && !A3.webglDead) startLoad();
  return handle;
}
function stop(){
  A3.gen++; A3.active = false; A3.ok = false; A3.ready = false; A3.stops++;
  try { if (A3.root) A3.root.classList.remove('a3d-on'); } catch (e) {}
  let ctxLost = null;
  try { if (A3.renderer && A3.renderer.getContext && A3.renderer.getContext().isContextLost) ctxLost = A3.renderer.getContext().isContextLost(); } catch (e) {}
  /* 세션 전용 스프라이트/재질/텍스처/지오메트리 해제 — 템플릿(fishSrc/reefSrc) 공유분은 캐시로 유지 */
  try { A3.playerEnt && disposeEnt(A3.playerEnt); } catch (e) {}
  try { (A3.foodEnts || new Map()).forEach((ent) => { try { if (ent.goldAura && ent.goldAura.material) ent.goldAura.material.dispose(); } catch (e) {} disposeEnt(ent); }); } catch (e) {}
  try { (A3.friendEnts || new Map()).forEach((ent) => disposeEnt(ent)); } catch (e) {}
  try { (A3.rivalEnts || []).forEach((rec) => { if (rec) { try { if (rec.aura) rec.aura.material.dispose(); } catch (e) {} disposeEnt(rec.ent); } }); } catch (e) {}
  try { (A3.school || []).forEach((ent) => disposeEnt(ent)); } catch (e) {}
  try { (A3.bubblePool || []).forEach((sp) => { try { if (sp.material) sp.material.dispose(); } catch (e) {} }); } catch (e) {}
  try { (A3.rays || []).forEach((r) => { try { r.m && r.m.material && r.m.material.dispose(); } catch (e) {} }); } catch (e) {}
  try { (A3.caustics || []).forEach((c) => { try { c.m && c.m.material && c.m.material.dispose(); } catch (e) {} }); } catch (e) {}
  try { (A3.occluders || []).forEach(() => {}); } catch (e) {}
  try { if (A3.surface && A3.surface.material) A3.surface.material.dispose(); } catch (e) {}
  try { if (A3.vignette && A3.vignette.material) A3.vignette.material.dispose(); } catch (e) {}
  try { if (A3.scene) A3.scene.traverse(o => { if ((o.isMesh) && o.material && !o.material.__keep) { /* 템플릿 공유 재질은 유지, 병합 산호초/용기 재질만 */ if (o.userData && o.userData._own && o.material.dispose) o.material.dispose(); } }); } catch (e) {}
  try { A3.sessionTex.forEach(tx => { try { tx.dispose && tx.dispose(); } catch (e) {} }); } catch (e) {}
  try { A3.sessionGeo.forEach(g => { try { g.dispose && g.dispose(); } catch (e) {} }); } catch (e) {}
  A3.sessionTex = []; A3.sessionGeo = [];
  try { if (A3.whale) A3.whale.traverse(o => { if (o.isMesh && o.material) o.material.dispose(); }); } catch (e) {}
  try { if (A3.renderer) { A3.renderer.dispose(); try { A3.renderer.forceContextLoss(); } catch (e) {} } } catch (e) {}
  let lostAfter = null;
  try { lostAfter = !!(A3.renderer && A3.renderer.getContext && A3.renderer.getContext().isContextLost && A3.renderer.getContext().isContextLost()); } catch (e) {}
  try { if (A3.renderer && A3.renderer.getContext) A3._lastCtx = A3.renderer.getContext(); } catch (e) {}
  /* 중복 stop(나가기 체인에서 2회 호출) 시 이미 정리된 뒤의 값으로 덮어쓰지 않음 */
  if (ctxLost !== null || A3.scene) A3.lastStop = { wasLost: ctxLost, lostAfter: lostAfter, at: Date.now() };
  if (A3.canvas && A3.canvas.parentNode) { try { A3.canvas.parentNode.removeChild(A3.canvas); } catch (e) {} }
  A3.renderer = null; A3.scene = null; A3.cam = null; A3.canvas = null; A3.ready = false;
  A3.playerEnt = null; A3.playerArt = null; A3.foodEnts = new Map(); A3.rivalEnts = []; A3.friendEnts = new Map(); A3.school = []; A3.deco = [];
  A3.rays = []; A3.caustics = []; A3.kelps = []; A3.bubblePool = []; A3.occluders = []; A3.hideSpots = []; A3.boat = null; A3.whale = null; A3.surface = null;
  A3.G = null; A3.root = null; A3._w = 0; A3._h = 0; A3._dpr = 0; A3.lastT = 0; A3.renderInfo = null; A3.vignette = null;
}
function status(){
  const pe = A3.playerEnt;
  return {
    ok: !!A3.ok, active: !!A3.active, failed: !!A3.failed, reason: A3.reason || '',
    loading: !!A3.loading && !A3.ok, fishReady: A3.fishReady, fishTotal: A3.fishTotal, reefReady: A3.reefReady, reefTotal: A3.reefTotal,
    coreFishReady: A3.coreFishReady, coreReefReady: A3.coreReefReady, coreDone: !!A3.coreDone, gen: A3.gen, builds: A3.builds, stops: A3.stops,
    fishFiles: Object.keys(A3.fishSrc), reefFiles: Object.keys(A3.reefSrc),
    frames: A3.frames, cam: A3.camInfo || null,
    ents: { player: !!pe, foods: A3.foodEnts ? A3.foodEnts.size : 0, rivals: (A3.rivalEnts || []).filter(r => r && r.ent && r.ent.root.visible).length, friends: A3.friendEnts ? A3.friendEnts.size : 0, school: (A3.school || []).length },
    school: (A3.school || []).length, godRays: A3.rays ? A3.rays.length : 0, caustics: A3.caustics ? A3.caustics.length : 0, kelps: A3.kelps ? A3.kelps.length : 0, reefObjects: A3.occluders ? A3.occluders.length : 0, hideSpots: A3.hideSpots ? A3.hideSpots.length : 0,
    player: pe ? { expr: A3.playerExpr, mood: A3.playerMood, clip: pe.cur, yaw: +pe.yaw.toFixed(2), bank: +pe.bankRoll.toFixed(2), eyes: pe.eyes.length, scale: +pe.root.scale.x.toFixed(3), art: A3.playerArt, file: pe.tpl ? pe.tpl.key : null } : null,
    scared: A3.scared || 0, predators: A3.predators || 0, hidden: !!A3.hidden, waterSurface: !!A3.surface, boat: !!A3.boat, whale: !!A3.whale,
    eyeTex: _eyeTex ? Object.keys(_eyeTex) : [],
    expression: A3.playerExpr || 'normal',
    render: A3.renderInfo || null, dprMul: +(A3.perf ? A3.perf.dprMul : 1).toFixed(2), webglDead: !!A3.webglDead,
    reefDraws: Object.keys(A3.reefSrc).reduce((n, k) => n + (A3.reefSrc[k] && A3.reefSrc[k].draws || 0), 0)
  };
}
V108.aqua3D.start = start; V108.aqua3D.stop = stop; V108.aqua3D.frame = frame; V108.aqua3D.status = status; V108.aqua3D.faceStatus = V108.aqua3D.status;
if (V106) { V106.aqua3D = V108.aqua3D; }
/* 테스트 편의: 표정 강제 + 프로브 */
V108.aquaDebug = {
  status(){ return status(); },
  forceExpr(k){ const pe = A3.playerEnt; if (pe) { setFishExpr(pe, k); A3.playerExpr = k; } return A3.playerExpr; },
  setZoom(m){ const G = A3.G; if (G) G.zoomMul = Math.max(0.72, Math.min(1.5, +m || 1)); return G ? G.zoomMul : null; },
  info(){ return { ok: A3.ok, cam: A3.camInfo, frames: A3.frames, fish: A3.fishReady, reef: A3.reefReady, reason: A3.reason, render: A3.renderInfo, lastStop: A3.lastStop, builds: A3.builds, stops: A3.stops, gen: A3.gen, note: 'cute_fish_pack only' }; },
  perf(){ return { render: A3.renderInfo, dprMul: A3.perf.dprMul, lastStop: A3.lastStop }; },
  playerArtFor: playerArtFor, wantArt(){ return A3.playerWantArt; },
  lastCtxLost(){ try { return !!(A3._lastCtx && A3._lastCtx.isContextLost && A3._lastCtx.isContextLost()); } catch (e) { return null; } }
};
})(window.CPL);
