/* 🐾 큐브 펫 랜드 v10.8 — petland-v108-aqua3d.js
   『큐브 펫 아쿠아 먹방』 3D 바다 레이어 (Three.js r149)
   · 100% cute_fish_pack 35종 (assets/models/fish/cute/*.glb) — whale.glb 404 제거(로드된 cute 템플릿으로 원경 실루엣) · v10.9 3/4 옆 수족관(수면 천장·햇빛 기둥·코스틱·기포·패럴랙스 산호초)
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
const FOCUS_Y = 0.62;                /* (구) 탑다운 시절 기준 수영 높이 — 사이드뷰에서는 logical y → world Y 로 직접 매핑 */
/* v10.9(?v=40): 3/4 옆 수족관(수중 단면) — logical x→world X, logical y→world Y(높이), z=0 수영 평면 */
const BED_Y = -8.2;                  /* 해저 모래 바닥 */
const SURF_Y = 7.35;                 /* 반짝이는 수면 천장 (플레이 최고 높이 7.6 부근 — 위로 헤엄치면 올려다보이는 물수면) */
const CAM_PITCH = 0.22;              /* 수평선 아래 약 12.6° 내려다보는 3/4 옆뷰 (12~20° 범위) */
const W2X = (x) => (x - AWW / 2) * S;
const W2Y = (y) => (AWH / 2 - y) * S; /* v10.9: 2D 화면 위(logical y 작음)=수면 쪽(높은 world Y), 아래=해저 */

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
  const _dims = new THREE.Vector3(); box2.getSize(_dims);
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
  return { scene: scene, animations: gltf.animations || [], eyeInfos: eyeInfos, dims: [_dims.x, _dims.y, _dims.z], key: key };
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
      /* v10.9(?v=40): 밋밋·칙칙한 원본 색 → 광장 화풍의 밝고 발랄한 파스텔 원색 산호초 (모래는 밝은 크림빛) */
      const mname = ((srcMat && srcMat.name) || '').toLowerCase();
      if (isSand) col.setHSL(hsl.h, Math.min(1, Math.max(hsl.s * 1.0, 0.46)), Math.min(0.9, Math.max(0.72, Math.pow(Math.max(0.2, hsl.l), 1.15) * 1.08)));
      else if (mname.indexOf('rock') >= 0) col.setHSL(0.72, 0.56, 0.66); /* 바위: 물빛과 구분되는 부드러운 라벤더 퍼플 파스텔 */
      else if (mname.indexOf('algae') >= 0) col.setHSL(0.38, 0.78, 0.56);  /* 다시마: 쨍한 에메랄드 그린 */
      else if (mname.indexOf('olive') >= 0) col.setHSL(0.16, 0.82, 0.58);
      else if (mname.indexOf('pink') >= 0) col.setHSL(0.92, 0.86, 0.68);   /* 분홍 산호 */
      else if (mname.indexOf('soft') >= 0) col.setHSL(0.80, 0.78, 0.66);   /* 보라 해초 */
      else col.setHSL(hsl.h, Math.min(1, Math.max(hsl.s * 1.4, 0.72)), Math.min(0.76, Math.max(0.52, hsl.l * 1.05))); /* 산호: 주홍·코랄 원색 */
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
  const ent = { root: root, bank: bank, model: model, mixer: mixer, acts: acts, cur: null, oneShot: 0, eyes: [], eyeMat: null, expr: null, blinkT: 1 + Math.random() * 4, blinkT2: 0, size: 1, yaw: Math.PI / 2, pitch: 0, bankRoll: 0, tpl: tpl, phase: Math.random() * 6.28, glowY: 0.62, vis: true };
  /* 3D 눈알 구 — 템플릿 정규화 공간의 눈 클러스터 중심에 밀착. 지오메트리는 공유(단위 구 × scale), 재질은 개체당 1개(좌우 눈 공유) */
  try {
    if (tpl.eyeInfos && tpl.eyeInfos.length && !(opts && opts.noEyes)) {
      if (!A3.eyeGeo) A3.eyeGeo = new THREE.SphereGeometry(1, 14, 10);
      const eyeMat = new THREE.MeshStandardMaterial({ map: eyeTexture('normal'), roughness: 0.18, metalness: 0.0, emissive: 0xffffff, emissiveMap: eyeTexture('normal'), emissiveIntensity: 0.28 });
      ent.eyeMat = eyeMat;
      tpl.eyeInfos.forEach((ei) => {
        const sp = new THREE.Mesh(A3.eyeGeo, eyeMat);
        sp.position.set(ei.pos[0], ei.pos[1], ei.pos[2]);
        /* v10.9(?v=40): 옆모습에서도 또렷하고 사랑스럽게 — 눈알 구를 1.32배 볼록하게 */
        sp.scale.setScalar(ei.r * 1.32);
        /* 홍채(텍스처 중심 = 구의 +X)가 옆(±X) 바깥을 향해 옆뷰 카메라에서 초롱초롱 보이도록 기저 직접 구성 */
        try {
          const sgn = (ei.side === 'L') ? -1 : 1;
          const fwd = new THREE.Vector3(sgn * 0.86, 0.36, 0.36).normalize();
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
  const gl = x.createLinearGradient(0, 0, 0, 256); gl.addColorStop(0, 'rgba(255,250,225,.98)'); gl.addColorStop(0.28, 'rgba(225,252,240,.66)'); gl.addColorStop(0.68, 'rgba(170,246,232,.3)'); gl.addColorStop(1, 'rgba(120,230,220,0)');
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

function mkBackdropTex(){
  /* v10.9(?v=40): 열대 청록 → 깊은 청록 수중 그라데이션 배경 */
  const c = document.createElement('canvas'); c.width = 64; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.00, '#c2fcff'); g.addColorStop(0.09, '#74e9fb'); g.addColorStop(0.28, '#2fc6ea');
  g.addColorStop(0.50, '#17a3d3'); g.addColorStop(0.72, '#0c79ab'); g.addColorStop(0.89, '#075c86'); g.addColorStop(1.00, '#05405f');
  x.fillStyle = g; x.fillRect(0, 0, 64, 512);
  const rg = x.createRadialGradient(32, 24, 2, 32, 24, 160); rg.addColorStop(0, 'rgba(255,255,236,.6)'); rg.addColorStop(1, 'rgba(255,255,236,0)'); x.fillStyle = rg; x.fillRect(0, 0, 64, 300);
  for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.02 + (i % 3) * 0.012) + ')'; x.fillRect(0, 36 + i * 34, 64, 12 + (i % 2) * 10); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t;
}
function mkSandTex(){
  /* v10.9: 밋밋한 황토 탠 → 파스텔 피치빛 모래결 (물결 자국 + 반짝 모래알) */
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#fdeed6'); g.addColorStop(0.5, '#f5ddbd'); g.addColorStop(1, '#efd0aa');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  let s = 991; const rr = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 8; i++) { x.strokeStyle = 'rgba(255,252,242,' + (0.34 + (i % 2) * 0.2) + ')'; x.lineWidth = 2 + (i % 3); x.beginPath(); for (let px = 0; px <= 256; px += 8) { const py = i * 32 + 14 + Math.sin(px * 0.05 + i * 1.7) * 5; if (px === 0) x.moveTo(px, py); else x.lineTo(px, py); } x.stroke(); }
  for (let i = 0; i < 4; i++) { x.strokeStyle = 'rgba(204,158,120,.22)'; x.lineWidth = 1.5; x.beginPath(); for (let px = 0; px <= 256; px += 8) { const py = i * 64 + 22 + Math.cos(px * 0.04 + i) * 4; if (px === 0) x.moveTo(px, py); else x.lineTo(px, py); } x.stroke(); }
  for (let i = 0; i < 340; i++) { x.fillStyle = rr() < 0.5 ? 'rgba(255,253,244,.5)' : 'rgba(190,148,108,.16)'; x.beginPath(); x.arc(rr() * 256, rr() * 256, 0.8 + rr() * 2.0, 0, 6.29); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t;
}
function mkSurfaceTex(){
  /* v10.9: 밝은 물수면 천장 텍스처 — 청록 물결 + 흰 반짝임 (아래에서 올려다보면 반짝이는 수면) */
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 256, 256); bg.addColorStop(0, '#9fefff'); bg.addColorStop(0.5, '#7fe6ff'); bg.addColorStop(1, '#a8f2ff');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i++) {
    const px = (i * 53) % 256, py = (i * 97) % 256, r = 22 + (i % 5) * 15;
    x.strokeStyle = i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(56,180,215,.55)'; x.lineWidth = 2 + (i % 3);
    x.beginPath(); x.ellipse(px, py, r, r * 0.55, (i % 3) * 0.6, 0, 6.29); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.ellipse(px, py, r * 0.62, r * 0.34, (i % 3) * 0.6, 0, 6.29); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t;
}

function buildScene(G){
  const root = G.root;
  const stage = root.querySelector('.v96-stage') || root;
  const cv = document.createElement('canvas'); cv.className = 'v108-aq3d'; cv.setAttribute('aria-hidden', 'true');
  stage.insertBefore(cv, stage.firstChild);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  } catch (e) { try { cv.parentNode && cv.parentNode.removeChild(cv); } catch (er) {} A3.failed = true; A3.reason = 'webgl'; A3.webglDead = true; return false; }
  if (!renderer || (renderer.getContext && renderer.getContext().isContextLost && renderer.getContext().isContextLost())) { try { cv.parentNode && cv.parentNode.removeChild(cv); } catch (er) {} A3.failed = true; A3.reason = 'webgl-lost'; return false; }
  const Wp = Math.max(320, window.innerWidth || 390), Hp = Math.max(480, window.innerHeight || 844);
  const dpr = Math.min(2, window.devicePixelRatio || 1, 1700 / Math.max(Wp, Hp));
  renderer.setPixelRatio(dpr); renderer.setSize(Wp, Hp, false);
  A3._w = Wp; A3._h = Hp; A3._dpr = dpr;
  try { renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = 1.0; } catch (e) {}
  A3.renderer = renderer; A3.canvas = cv;
  A3.perf.acc = 0; A3.perf.n = 0; A3.perf.ms = 16.7; A3.perf.dprMul = 1; A3.lastT = 0;
  const gen = A3.gen;
  try { cv.addEventListener('webglcontextlost', (e) => { try { e.preventDefault(); } catch (er) {} A3.ok = false; A3.failed = true; A3.reason = 'webgl-lost'; try { A3.root && A3.root.classList.remove('a3d-on'); } catch (er) {} }, false); } catch (e) {}

  /* 세션 시작 시 배열 초기화 (이전 세션 잔여물 0) */
  A3.rays = []; A3.caustics = []; A3.kelps = []; A3.bubblePool = []; A3.occluders = []; A3.hideSpots = []; A3.school = []; A3.sessionMats = [];

  const scene = new THREE.Scene(); A3.scene = scene;
  /* v10.9(?v=40): 맑은 열대 바닷속 — 청록 수중 안개(깊이감) + 청록 배경 */
  scene.background = new THREE.Color(0x0d7fa6);
  scene.fog = new THREE.FogExp2(0x1aa1cc, 0.0185);
  /* 광량 합 ~1.0 — 과노출로 원색이 파스텔로 뜨지 않게 (팝 캔디 산호초 색 살리기) */
  const hemi = new THREE.HemisphereLight(0xd8fbff, 0x2b7f96, 0.46); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4d6, 0.54); sun.position.set(4, 16, 9); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x6fe4ff, 0.14); rim.position.set(-8, 6, 5); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(38, Wp / Hp, 0.1, 140); A3.cam = cam; scene.add(cam);

  const track = (t2) => { A3.sessionTex.push(t2); return t2; };
  const trackGeo = (g2) => { A3.sessionGeo.push(g2); return g2; };
  const trackMat = (m2) => { A3.sessionMats.push(m2); return m2; };

  /* ---- 1) 수중 그라데이션 배경 (먼 배경판, fog 제외) ---- */
  const bdTex = track(mkBackdropTex());
  const backdrop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(96, 52)), trackMat(new THREE.MeshBasicMaterial({ map: bdTex, depthWrite: false, fog: false, toneMapped: false })));
  backdrop.position.set(0, 0, -15); backdrop.renderOrder = -20; scene.add(backdrop); A3.backdrop = backdrop;

  /* ---- 2) 반짝이는 수면 천장 (y = SURF_Y) — 위로 가면 물결치는 수면이 보인다 ---- */
  const surfTex = track(mkSurfaceTex()); surfTex.wrapS = surfTex.wrapT = THREE.RepeatWrapping; surfTex.repeat.set(5, 4);
  const surfGeo = trackGeo(new THREE.PlaneGeometry(64, 44, 36, 18));
  const surfMat = trackMat(new THREE.MeshBasicMaterial({ map: surfTex, color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }));
  const surf = new THREE.Mesh(surfGeo, surfMat); surf.rotation.x = -Math.PI / 2; surf.position.set(0, SURF_Y, 3); surf.renderOrder = 3; scene.add(surf); A3.surface = surf;
  A3.surfaceBase = new Float32Array(surfGeo.attributes.position.array);

  /* ---- 3) 사선 햇빛 기둥 (God rays) — 수면에서 수직으로 내리꽂히는 사선 빛줄기 (카메라 정면 +Z 평면) ---- */
  const rayTex = track(mkRayTex());
  const rayDefs = [
    [-11.4, 1.9, -3.4, 0.20], [-8.2, 1.4, -1.8, 0.16], [-4.7, 2.2, -2.8, 0.22], [-1.3, 1.6, -1.4, 0.17],
    [2.3, 2.1, -2.3, 0.21], [5.8, 1.5, -1.5, 0.16], [9.2, 2.2, -3.0, 0.21], [12.2, 1.6, -1.2, 0.15]
  ];
  for (let i = 0; i < rayDefs.length; i++) {
    const [rx, rw, rz, ro] = rayDefs[i];
    const ro2 = ro * 1.55;
    const m = trackMat(new THREE.MeshBasicMaterial({ map: rayTex, color: i % 2 ? 0xe4fff8 : 0xfff8dc, transparent: true, opacity: ro2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(rw + 0.2, 25)), m);
    mesh.position.set(rx, 2.2, rz); mesh.rotation.z = -0.26 + (i % 3 - 1) * 0.06; mesh.renderOrder = 2; scene.add(mesh);
    A3.rays.push({ m: mesh, ph: i * 1.7, base: ro2, bx: rx, rz: mesh.rotation.z });
  }

  /* ---- 4) 해저 모래 바닥 (파스텔 피치빛 모래결) + 흔들리는 코스틱 물빛 ---- */
  const sandTex = track(mkSandTex()); sandTex.repeat.set(8, 6);
  const floorMat = trackMat(new THREE.MeshLambertMaterial({ map: sandTex, color: 0xffffff }));
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(64, 44)), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, BED_Y - 0.02, 0); scene.add(floor); A3.floor = floor;
  const causTex = track(mkCausticTex());
  for (let i = 0; i < 9; i++) {
    const m = trackMat(new THREE.MeshBasicMaterial({ map: causTex, color: 0xfffbe0, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending }));
    const s = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1, 1)), m); s.rotation.x = -Math.PI / 2;
    s.position.set((i % 3 - 1) * 8.2, BED_Y + 0.06, (Math.floor(i / 3) - 1) * 4.4 - 0.6); s.scale.setScalar(5.2 + (i % 3) * 1.4); scene.add(s);
    A3.caustics.push({ m: s, ph: i * 2.1, bx: s.position.x, bz: s.position.z });
  }

  /* ---- 5) 산호초·다시마·바위·아치 — 옆에서 본 3겹 패럴랙스 레이어 (플레이 평면 z=0 은 비워 둔다!) ---- */
  const rng = (function(){ let s = 7777; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; })();
  const addReef = (name, x, y, z, scale, opts) => {
    const src = A3.reefSrc[name]; if (!src) return null; opts = opts || {};
    try {
      const o = src.scene.clone(true); o.position.set(x, y, z); o.rotation.y = opts.ry != null ? opts.ry : rng() * 6.28;
      const sc = scale || 1; o.scale.setScalar(sc); scene.add(o); A3.occluders.push(o);
      if (opts.sway) A3.kelps.push({ o: o, ph: rng() * 6.28, amp: opts.sway });
      if (opts.hide) A3.hideSpots.push({ x: x * 100 + 1300, y: AWH / 2 - (opts.hideY != null ? opts.hideY : y) * 100, r: opts.hide });
      return o;
    } catch (e) { return null; }
  };
  /* 5-A. 먼 산호초 벽 (z -11 ~ -7) — 깊이 안개에 부드럽게 잠기는 파스텔 산호초 탑·다시마 숲 */
  for (let i = 0; i < 10; i++) addReef('reef_wall_straight', -13 + i * 2.6, BED_Y + 0.15, -11.0, 0.7, { ry: 0 });
  /* 산호초 탑: 바위(reef_rock_outcrop)를 계단처럼 쌓고 꼭대기에 알록달록 산호를 심는다 — 옆뷰에서 중간 높이까지 올라오는 입체 산호초 */
  const coralPal = ['staghorn_coral', 'sea_fan', 'brain_coral', 'lettuce_coral', 'table_coral', 'giant_anemone', 'boulder_coral'];
  const coralTower = (x, z, nRock, seed, rockSc) => {
    let y = BED_Y; const rs = rockSc || 0.8;
    for (let k = 0; k < nRock; k++) {
      const nm = k === 0 ? 'reef_rock_outcrop' : 'reef_rock_outcrop';
      addReef(nm, x + Math.sin(seed + k * 2.1) * 0.35, y, z + Math.cos(seed + k * 1.7) * 0.3, rs * (1 - k * 0.05), { ry: seed + k * 1.3 });
      y += 1.38 * rs + 0.12;
    }
    const nC = 3;
    for (let k = 0; k < nC; k++) {
      const nm = coralPal[(Math.floor(seed * 7) + k * 2) % coralPal.length];
      addReef(nm, x + (k - 1) * 0.78 + Math.sin(seed + k) * 0.25, y - 0.25, z + 0.15 + (k % 2) * 0.4, 0.62 + ((k + Math.floor(seed * 3)) % 3) * 0.12, { ry: seed + k * 1.9 });
    }
  };
  /* 먼 층(z -8.6 ~ -7.4): 키 큰 다시마 + 산호초 탑 6개 */
  const farTowers = [[-11.4, -8.5, 4, 1.3], [-6.8, -8.2, 4, 2.7], [-2.2, -8.8, 5, 4.1], [2.6, -8.1, 4, 5.3], [7.0, -8.7, 5, 6.7], [11.2, -8.3, 4, 8.2]];
  farTowers.forEach(([tx, tz, tn, ts]) => coralTower(tx, tz, tn, ts, 0.82));
  for (let i = 0; i < 11; i++) {
    const x = -12.6 + i * 2.45 + (rng() - 0.5) * 0.7; const z = -8.9 + rng() * 1.5;
    if (i % 3 === 0) { const o = addReef('kelp_forest', x, BED_Y, z, 0.5, { sway: 0.035 }); if (o) o.scale.set(0.46, 0.86, 0.46); }
    else { const o = addReef('giant_kelp_stalk', x, BED_Y, z, 0.72, { sway: 0.04 }); if (o) o.scale.set(0.6, (i % 4 === 1 ? 2.75 + (i % 3) * 0.28 : 1.55 + (i % 3) * 0.34), 0.6); }
  }
  addReef('kelp_forest_clump', -9.2, BED_Y, -7.7, 0.6, { sway: 0.04, ry: 0.3 }); addReef('kelp_forest_clump', 4.8, BED_Y, -7.6, 0.58, { sway: 0.04, ry: 1.4 });
  addReef('swim_through_arch', -8.4, BED_Y, -7.9, 0.82, { ry: 0.3 }); addReef('swim_through_arch', 0.2, BED_Y, -8.1, 0.78, { ry: -0.2 }); addReef('swim_through_arch', 9.4, BED_Y, -7.8, 0.82, { ry: 0.35 });
  for (let i = 0; i < 3; i++) addReef('wreck_hull_plate', 7.6 + i * 0.9, BED_Y + 0.4 + i * 0.35, -7.4 + (i % 2) * 0.5, 0.78 - i * 0.08, { ry: 0.6 + i * 0.8 });
  addReef('admiralty_anchor', 11.4, BED_Y + 0.6, -7.1, 0.72, { ry: 0.6 });

  /* 5-B. 중간 산호초 정원 (z -4.4 ~ -2.6) — 산호초 탑 4개 + 다시마 + 바닥 산호/해초 */
  const midTowers = [[-9.6, -3.6, 3, 0.8], [-2.8, -3.9, 4, 2.2], [3.6, -3.4, 3, 3.6], [9.4, -3.7, 4, 5.0]];
  midTowers.forEach(([tx, tz, tn, ts]) => coralTower(tx, tz, tn, ts, 0.76));
  for (let i = 0; i < 10; i++) {
    const x = -12.2 + i * 2.7 + (rng() - 0.5) * 0.8; const z = -4.2 + rng() * 1.5;
    if (i % 2 === 0) { const o = addReef('giant_kelp_stalk', x, BED_Y, z, 0.66, { sway: 0.05 }); if (o) o.scale.set(0.58, 1.15 + (i % 3) * 0.1, 0.58); }
    else { const o = addReef('kelp_forest_clump', x, BED_Y, z, 0.56, { sway: 0.045, ry: rng() * 6.28 }); if (o) o.scale.set(0.58, 0.8, 0.58); }
  }
  const midCoral = ['brain_coral', 'table_coral', 'staghorn_coral', 'lettuce_coral', 'sea_fan', 'giant_anemone', 'boulder_coral', 'sea_lettuce', 'seagrass_patch'];
  for (let i = 0; i < 22; i++) { const nm = midCoral[i % midCoral.length]; const x = -12.2 + (i % 11) * 2.4 + (rng() - 0.5) * 1.2; addReef(nm, x, BED_Y, -4.4 + rng() * 1.7, 0.55 + rng() * 0.35, { ry: rng() * 6.28 }); }
  for (let i = 0; i < 10; i++) { const o = addReef(i % 3 === 0 ? 'turtle_grass_tile' : 'seagrass_patch', -12.5 + i * 2.8 + (rng() - 0.5) * 1.0, BED_Y + 0.02, -5.6 + rng() * 2.4, i % 3 === 0 ? 0.42 : 0.8, { ry: rng() * 6.28 }); }

  /* 5-C. 플레이 평면 바로 뒤 (z -1.35) — 숨기 스팟용 다시마 숲/아치 4곳 */
  const nearHide = [[-9.4, 'kelp_forest_clump', 1.45], [-2.6, 'swim_through_arch', 0.72], [3.8, 'kelp_forest_clump', 1.42], [10.0, 'kelp_forest_clump', 1.48]];
  nearHide.forEach(([hx, nm, hs]) => {
    const isArch = nm === 'swim_through_arch';
    const o = addReef(nm, hx, BED_Y, -1.35, hs, { sway: isArch ? 0 : 0.04, ry: 0.2 });
    if (o && !isArch) o.scale.set(0.66, hs, 0.66);
    A3.hideSpots.push({ x: hx * 100 + 1300, y: AWH / 2 - (isArch ? -6.4 : -5.0) * 100, r: isArch ? 150 : 160 });
  });

  /* 5-D. 포그라운드 프레이밍 — 화면 아래 가장자리만 살짝 (플레이 평면을 가리지 않는다) */
  [[-11.8, 'sea_lettuce', 0.9], [-6.6, 'seagrass_patch', 0.95], [7.2, 'sea_lettuce', 0.9], [12.0, 'seagrass_patch', 0.95]].forEach(([fx, nm, fs]) => addReef(nm, fx, BED_Y, 2.5, fs, { ry: rng() * 6.28 }));
  const kL = addReef('giant_kelp_stalk', -13.5, BED_Y, 1.7, 0.9, { sway: 0.05 }); if (kL) kL.scale.set(0.85, 2.15, 0.85);
  const kR = addReef('giant_kelp_stalk', 13.5, BED_Y, 1.7, 0.9, { sway: 0.05 }); if (kR) kR.scale.set(0.85, 2.15, 0.85);

  /* ---- 6) 수면 위 통통배 (cute/boat.glb) — 수면 연출 소품 ---- */
  loadGLB(new THREE.GLTFLoader(), CUTE_BASE + 'boat.glb' + Q).then((g) => {
    if (!g) return;
    if (!(A3.active && gen === A3.gen && A3.scene === scene)) return;
    try { const b = THREE.SkeletonUtils.clone(g.scene); b.position.set(6.5, SURF_Y + 0.1, -2.5); b.rotation.y = 0.6; const bx = new THREE.Box3().setFromObject(b); const bs = new THREE.Vector3(); bx.getSize(bs); const k = 2.6 / Math.max(0.001, Math.max(bs.x, bs.z)); b.scale.multiplyScalar(k); scene.add(b); A3.boat = b; } catch (e) {}
  });
  /* ---- 6-B) 원경 심해 실루엣 — 이미 로드된 cute_fish_pack 템플릿 재사용 (whale.glb 404 제거!) ---- */
  try {
    const tpl = A3.fishSrc.goblin_shark || A3.fishSrc.sunfish || A3.fishSrc.humphead || A3.fishSrc.shark;
    if (tpl) {
      const w = THREE.SkeletonUtils.clone(tpl.scene); const sil = trackMat(new THREE.MeshBasicMaterial({ color: 0x0b5d80, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
      w.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.material = sil; o.frustumCulled = false; } });
      w.scale.setScalar(6.5); w.position.set(-11, 3.6, -11.5); w.rotation.y = Math.PI / 2; scene.add(w); A3.whale = w;
    }
  } catch (e) {}
  /* ---- 7) 기포 파티클 (스프라이트 풀 64) ---- */
  const bubTex = track(mkBubbleTex());
  for (let i = 0; i < 76; i++) { const m = new THREE.SpriteMaterial({ map: bubTex, transparent: true, opacity: 0, depthWrite: false }); const sp = new THREE.Sprite(m); sp.scale.setScalar(0.12); sp.visible = false; scene.add(sp); A3.bubblePool.push(sp); }
  /* ---- 8) 군집 물고기 떼 (boids 장식용 — 플레이 평면 뒤 z -2.4 ~ -0.9) ---- */
  const school = [];
  const sOpt = { noEyes: true };
  for (let i = 0; i < 7; i++) { const e = buildFishEntity(A3.fishSrc.tetra || A3.fishSrc.cardinal_fish || A3.fishSrc.clownfish, sOpt); if (e) { e.root.scale.setScalar(0.26 + (i % 3) * 0.04); e.yaw = Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2; e.bx = (rng() * 2 - 1) * 8; e.by = (rng() * 2 - 1) * 4; e.z = -2.4 + rng() * 1.1; e.dir = Math.random() * 6.28; e.spd = 2.0 + rng() * 1.2; e.phase = i * 0.8; e.root.position.set(e.bx, e.by, e.z); scene.add(e.root); school.push(e); } }
  for (let i = 0; i < 6; i++) { const e = buildFishEntity(A3.fishSrc.cardinal_fish || A3.fishSrc.tetra, sOpt); if (e) { e.root.scale.setScalar(0.24); e.yaw = Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2; e.bx = -4 + rng() * 3; e.by = 1 + rng() * 2.5; e.z = -2.2 + rng() * 0.9; e.dir = Math.random() * 6.28; e.spd = 1.9 + rng() * 1.1; e.school2 = true; e.phase = i * 1.1; e.root.position.set(e.bx, e.by, e.z); scene.add(e.root); school.push(e); } }
  A3.school = school;
  A3.auraTex = track(mkAuraTex());
  /* ---- 9) 물빛 비네트 — 카메라에 붙은 화면 오버레이 평면 (드로우콜 1) ---- */
  try {
    const vg = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1, 1)), trackMat(new THREE.MeshBasicMaterial({ map: track(mkVignetteTex()), transparent: true, depthWrite: false, depthTest: false, opacity: 0.9, fog: false })));
    vg.position.set(0, 0, -1); vg.renderOrder = 60; vg.frustumCulled = false; cam.add(vg); A3.vignette = vg;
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
  /* --- 실측 프레임 시간(ms) + 적응형 해상도 --- */
  const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const realMs = A3.lastT ? Math.min(600, Math.max(1, nowMs - A3.lastT)) : 16.7; A3.lastT = nowMs;
  const P = A3.perf; P.acc += realMs; P.n++;
  if (P.n >= 20 || (P.n >= 3 && P.acc / P.n > 95)) {
    P.ms = P.acc / P.n; P.acc = 0; P.n = 0;
    if (P.ms > 42 && P.dprMul > 0.5) P.dprMul = Math.max(0.5, P.dprMul * 0.78);
    else if (P.ms < 24 && P.dprMul < 1) P.dprMul = Math.min(1, P.dprMul * 1.1);
  }
  /* --- 화면 크기/논리해상도 동기화 --- */
  const Wp = Math.max(200, window.innerWidth || 390), Hp = Math.max(300, window.innerHeight || 844);
  const baseDpr = Math.min(2, window.devicePixelRatio || 1, 1700 / Math.max(Wp, Hp));
  const dpr = Math.max(0.4, baseDpr * P.dprMul);
  if (A3._w !== Wp || A3._h !== Hp || Math.abs((A3._dpr || 0) - dpr) > 0.012) {
    A3._w = Wp; A3._h = Hp; A3._dpr = dpr;
    renderer.setPixelRatio(dpr); renderer.setSize(Wp, Hp, false); cam.aspect = Wp / Hp; cam.updateProjectionMatrix();
  }

  /* --- v10.9(?v=40): 3/4 옆 수족관 카메라 — logical (x,y) → world (X,Y), z=0 수영 평면을 수평선 아래 ~15° 내려다본다 --- */
  const aw = (G.aqLayout && G.aqLayout.w) || 440, ah = (G.aqLayout && G.aqLayout.h) || 720;
  const scale = G.scale || (aw / 600);
  const viewHpx = ah / Math.max(0.05, scale);
  const viewH = viewHpx * S;
  const fovRad = 38 * Math.PI / 180;
  const H = (viewH * Math.cos(CAM_PITCH)) / (2 * Math.tan(fovRad / 2));   /* z=0 평면까지의 거리 */
  const camYOff = Math.min(H * Math.sin(CAM_PITCH), 5.4);                /* 카메라가 수면(SURF_Y) 위로 올라가지 않게 캡 */
  const cx = (G.camX - AWW / 2) * S, cy = (AWH / 2 - G.camY) * S;
  const shx = G.shake > 0 ? Math.sin(t * 90) * 0.12 * G.shake : 0, shy = G.shake > 0 ? Math.cos(t * 80) * 0.1 * G.shake : 0;
  const camZ = H * Math.cos(CAM_PITCH);
  cam.position.set(cx + shx, cy + camYOff + shy, camZ);
  cam.lookAt(cx + shx, cy + shy, 0);
  cam.fov = 38; cam.near = 0.1; cam.far = Math.max(90, H * 3.2); cam.updateProjectionMatrix();
  const pitchDeg = Math.atan2(camYOff, camZ) * 180 / Math.PI;
  A3.camInfo = { H: +H.toFixed(2), cx: +cx.toFixed(2), cy: +cy.toFixed(2), cz: +cy.toFixed(2), viewHpx: Math.round(viewHpx), pitchDeg: +pitchDeg.toFixed(1) };
  /* 화면 밖 컬링 범위 (월드 단위) */
  const vwU = (aw / Math.max(0.05, scale)) * S, vhU = viewH;
  const hx = vwU * 0.5 + 1.2, hy = vhU * 0.5 + 1.6;
  const inView = (wx, wy) => (wx > cx - hx && wx < cx + hx && wy > cy - hy && wy < cy + hy);

  /* --- 환경 애니메이션 --- */
  for (let i = 0; i < A3.rays.length; i++) { const r = A3.rays[i]; r.m.material.opacity = r.base * (0.72 + 0.28 * Math.sin(t * 0.8 + r.ph)); r.m.position.x = r.bx + Math.sin(t * 0.25 + r.ph) * 0.5; r.m.rotation.z = r.rz + Math.sin(t * 0.4 + r.ph) * 0.045; }
  for (let i = 0; i < A3.kelps.length; i++) { const k = A3.kelps[i]; k.o.rotation.z = Math.sin(t * 1.1 + k.ph) * k.amp; k.o.rotation.x = Math.cos(t * 0.8 + k.ph) * k.amp * 0.6; }
  for (let i = 0; i < A3.caustics.length; i++) { const c = A3.caustics[i]; c.m.position.x = c.bx + Math.sin(t * 0.3 + c.ph) * 0.8; c.m.position.z = c.bz + Math.cos(t * 0.25 + c.ph) * 0.5; c.m.material.opacity = 0.2 + 0.11 * Math.sin(t * 1.5 + c.ph); c.m.rotation.z = t * 0.07 + c.ph; }
  if (A3.surface) {
    const pa = A3.surface.geometry.attributes.position, base = A3.surfaceBase;
    if (pa && base) { for (let i = 0; i < pa.count; i++) { const lx = base[i * 3], lz = base[i * 3 + 1]; pa.setZ(i, Math.sin(lx * 0.42 + t * 1.6) * 0.28 + Math.cos(lz * 0.5 + t * 1.15) * 0.2); } pa.needsUpdate = true; }
    if (A3.surface.material.map) { A3.surface.material.map.offset.x = (t * 0.03) % 1; A3.surface.material.map.offset.y = (t * 0.02) % 1; }
  }
  if (A3.backdrop) { A3.backdrop.position.x = cx * 0.35; A3.backdrop.position.y = cy * 0.35; }
  if (A3.vignette) { const aspV = Wp / Hp; const vhV = 2 * Math.tan(fovRad / 2); A3.vignette.scale.set(vhV * aspV, vhV, 1); }
  if (A3.boat) { A3.boat.position.y = SURF_Y + 0.12 + Math.sin(t * 1.3) * 0.1; A3.boat.rotation.z = Math.sin(t * 0.9) * 0.06; A3.boat.position.x = 6.5 + Math.sin(t * 0.2) * 0.6; }
  if (A3.whale) { A3.whale.position.x = -11 + Math.sin(t * 0.06) * 2.2; A3.whale.position.y = 3.6 + Math.sin(t * 0.3) * 0.4; }

  /* --- 플레이어 (레벨에 따라 모델 성장: 흰동가리 → 파랑돔 → 복어 → 아귀 → 상어 → 범고래) --- */
  const p = G.p;
  const wantArt = playerArtFor(G.lv); A3.playerWantArt = wantArt;
  if (!A3.playerEnt || A3.playerArt !== wantArt) {
    if (A3.playerEnt) { const old = A3.playerEnt; try { A3.playerEnt = null; old.mixer && old.mixer.stopAllAction(); old.eyeMat && old.eyeMat.dispose(); A3.scene.remove(old.root); } catch (e) {} }
    A3.playerArt = null;
    const k = fishFileFor(wantArt, 0); const tpl = A3.fishSrc[k];
    if (tpl) { const ne = buildFishEntity(tpl, {}); if (ne) { ne.yaw = Math.PI / 2; ne.pitch = 0; ne.bankRoll = 0; A3.scene.add(ne.root); A3.playerEnt = ne; A3.playerArt = wantArt; } }
  }
  const pe = A3.playerEnt;
  const pSizePx = G.size;
  if (pe) {
    const len = pSizePx * 3 * S * 0.98; /* 2D 아트 박스(3r)와 동일한 길이 */
    pe.root.scale.setScalar(len);
    const wx = W2X(p.x), wy = W2Y(p.y);
    pe.root.position.set(wx, wy + Math.sin(t * 2.4) * 0.05, 0);
    const spd = Math.hypot(p.vx, p.vy);
    if (spd > 8) {
      const tyaw = p.vx >= 0 ? Math.PI / 2 : -Math.PI / 2;
      let dy = tyaw - pe.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      const turn = dy * Math.min(1, dt * 9); pe.yaw += turn;
      const tpitch = Math.max(-0.62, Math.min(0.62, -(p.vy / Math.max(40, spd)) * 0.65));
      pe.pitch += (tpitch - pe.pitch) * Math.min(1, dt * 8);
      pe.bankRoll += (Math.max(-0.5, Math.min(0.5, -turn * 0.7)) - pe.bankRoll) * Math.min(1, dt * 8);
    } else {
      pe.pitch += (0 - pe.pitch) * Math.min(1, dt * 5);
      pe.bankRoll += (0 - pe.bankRoll) * Math.min(1, dt * 6);
    }
    pe.root.rotation.order = 'YXZ'; pe.root.rotation.set(pe.pitch, pe.yaw, pe.bankRoll);
    pe.bank.rotation.z = Math.sin(t * 1.6) * 0.03; pe.bank.rotation.x = 0;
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
    /* 숨기: 다시마 숲 · 암석 아치 */
    let hid = false; for (const hs of A3.hideSpots) { if (Math.hypot(p.x - hs.x, p.y - hs.y) < hs.r) { hid = true; break; } }
    A3.hidden = hid;
    let expr = 'normal';
    if (hid) expr = 'normal';
    else if (predNear > 0) expr = 'scared';
    else if (G.feverT > 0 || A3.chewT > 0) expr = 'happy';
    pe.blinkT -= dt;
    if (pe.blinkT <= 0) { pe.blinkT = 3 + Math.random() * 2; pe.blinkT2 = 0.15; pe._blinking = true; }
    if (pe.blinkT2 > 0) { pe.blinkT2 -= dt; if (pe.blinkT2 <= 0) pe._blinking = false; }
    const showExpr = (pe._blinking && expr === 'normal') ? 'blink' : expr;
    setFishExpr(pe, showExpr); A3.playerExpr = showExpr; A3.playerMood = expr;
    if (predNear > 0 && !hid) { A3.heartbeatT -= dt; if (A3.heartbeatT <= 0) { A3.heartbeatT = 0.85; A3Sfx.heartbeat(); } } else A3.heartbeatT = 0;
    if (pe.mixer) pe.mixer.update(dt);
  }

  /* --- 먹이 물고기 --- */
  const seenFoods = new Set();
  const splAll = A3.specialPool || (A3.specialPool = []); let spi = 0;
  for (let i = 0; i < G.foods.length; i++) {
    const f = G.foods[i]; if (f.dead) continue;
    if (f.sp) {
      /* v44: 수집 아이템(먹이 펠릿·진주알·보물상자) — 풀링된 발광 3D 메시로 표시 */
      const swx = W2X(f.x), swy = W2Y(f.y);
      if (!inView(swx, swy)) { seenFoods.add(f); continue; }
      seenFoods.add(f);
      let sm = splAll[spi];
      if (!sm) {
        const g = new THREE.Group();
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
        const egg = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12), new THREE.MeshStandardMaterial({ color: 0xffe4f6, emissive: 0xff7ac8, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.1 })); egg.scale.set(0.86, 1.16, 0.86);
        const box = new THREE.Mesh(new THREE.BoxGeometry(1, 0.72, 0.72), new THREE.MeshStandardMaterial({ color: 0xffc83a, emissive: 0x8a4a00, emissiveIntensity: 0.5, roughness: 0.35, metalness: 0.4 }));
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: A3.auraTex || null, color: 0xffe2a0, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
        g.add(sphere); g.add(egg); g.add(box); g.add(halo); g.visible = false; scene.add(g);
        try { A3.sessionGeo.push(sphere.geometry, egg.geometry, box.geometry); A3.sessionMats.push(sphere.material, egg.material, box.material, halo.material); } catch (e) {}
        sm = { g: g, sphere: sphere, egg: egg, box: box, halo: halo }; splAll.push(sm);
      }
      spi++;
      sm.g.visible = true;
      const kind = f.sp; let ssc = 0.26;
      if (kind === 'pellet') { ssc = 0.2 * (1 + 0.18 * Math.sin(t * 6 + f.phase)); sm.sphere.visible = true; sm.egg.visible = false; sm.box.visible = false; sm.sphere.material.color.setHex(0xffe9a8); sm.halo.material.color.setHex(0xffd884); sm.halo.material.opacity = 0.5 + 0.25 * Math.sin(t * 5 + f.phase); sm.halo.scale.setScalar(1.0); }
      else if (kind === 'egg') { ssc = 0.42; sm.sphere.visible = false; sm.egg.visible = true; sm.box.visible = false; sm.halo.material.color.setHex(0xff9ad8); sm.halo.material.opacity = 0.6 + 0.25 * Math.sin(t * 4 + f.phase); sm.halo.scale.setScalar(1.8); sm.egg.rotation.y = t * 1.4; }
      else { ssc = 0.52; sm.sphere.visible = false; sm.egg.visible = false; sm.box.visible = true; sm.halo.material.color.setHex(0xffc83a); sm.halo.material.opacity = 0.6 + 0.25 * Math.sin(t * 4 + f.phase); sm.halo.scale.setScalar(2.2); sm.box.rotation.y = Math.sin(t * 1.6 + f.phase) * 0.45; sm.box.rotation.z = Math.sin(t * 2.1) * 0.08; }
      sm.g.position.set(swx, swy + Math.sin(t * 3 + f.phase) * 0.07, 0); sm.g.scale.setScalar(ssc);
      continue;
    }
    seenFoods.add(f);
    const wx = W2X(f.x), wy = W2Y(f.y);
    const vis = inView(wx, wy);
    let ent = A3.foodEnts.get(f);
    if (!ent) {
      if (!vis) continue;
      const key = f.gold ? 'gold' : f.type; const file = fishFileFor(key, (i + (G.stage | 0)) | 0);
      const tpl = A3.fishSrc[file]; if (!tpl) continue;
      ent = buildFishEntity(tpl, {}); if (!ent) continue;
      ent.file = file; ent.sizePx = f.r; ent.yaw = Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2; ent.pitch = 0; ent.bankRoll = 0;
      ent.root.scale.setScalar(f.r * 3 * S * 0.95); scene.add(ent.root);
      if (f.gold) { try { const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: A3.auraTex || null, color: 0xffd84a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); gs.scale.setScalar(1.7); gs.position.y = 0; ent.root.add(gs); ent.goldAura = gs; } catch (e) {} }
      A3.foodEnts.set(f, ent);
    }
    if (ent.vis !== vis) { ent.vis = vis; ent.root.visible = vis; }
    if (!vis) continue;
    ent.root.position.set(wx, wy + Math.sin(t * 3 + f.phase) * 0.09, 0);
    const spd = Math.hypot(f.vx || 0, f.vy || 0);
    if (spd > 4) {
      const tyaw = (f.vx || 0) >= 0 ? Math.PI / 2 : -Math.PI / 2; let dy = tyaw - ent.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      const turn = dy * Math.min(1, dt * 7); ent.yaw += turn;
      const tp = Math.max(-0.55, Math.min(0.55, -((f.vy || 0) / Math.max(30, spd)) * 0.6)); ent.pitch += (tp - ent.pitch) * Math.min(1, dt * 7);
      ent.bankRoll += (Math.max(-0.4, Math.min(0.4, -turn * 0.5)) - ent.bankRoll) * Math.min(1, dt * 7);
    }
    ent.root.rotation.order = 'YXZ'; ent.root.rotation.set(ent.pitch || 0, ent.yaw, ent.bankRoll || 0);
    ent.bank.rotation.z = 0; ent.bank.rotation.x = 0;
    ent.blinkT -= dt; if (ent.blinkT <= 0) { ent.blinkT = 3 + Math.random() * 2; ent.blinkT2 = 0.15; ent._blinking = true; }
    if (ent.blinkT2 > 0) { ent.blinkT2 -= dt; if (ent.blinkT2 <= 0) ent._blinking = false; }
    const flee = (G.size >= f.r * 1.12) && Math.hypot(p.x - f.x, p.y - f.y) < 105;
    setFishExpr(ent, (ent._blinking && !flee) ? 'blink' : (flee ? 'scared' : 'normal'));
    if (spd > f.def.spd * 1.05) setFishClip(ent, 'Swimming_Fast'); else setFishClip(ent, 'Swimming_Normal');
    if (ent.goldAura) { ent.goldAura.material.opacity = 0.6 + 0.3 * Math.sin(t * 6); ent.goldAura.material.rotation = t * 2; if (f.rainbow) { ent.goldAura.material.color.setHSL((t * 0.6) % 1, 0.9, 0.7); ent.goldAura.scale.setScalar(2.3); } }
    ent.mixer && ent.mixer.update(dt);
  }
  for (let k = spi; k < splAll.length; k++) if (splAll[k].g.visible) splAll[k].g.visible = false;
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
      const src = new THREE.Sprite(new THREE.SpriteMaterial({ map: A3.auraTex, color: 0xff3018, transparent: true, opacity: 0.0, depthWrite: false })); src.scale.setScalar(2.2); src.position.set(0, 0.12, -0.05); ent.root.add(src);
      scene.add(ent.root); rec = { ent: ent, obj: r, objArr: G.rivals, aura: src, file: file, yaw: Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2, pitch: 0, bank: 0 };
      A3.rivalEnts[i] = rec;
    }
    const ent = rec.ent; if (!ent) continue;
    const wx = W2X(r.x), wy = W2Y(r.y);
    const vis = !!r.alive && inView(wx, wy);
    if (ent.root.visible !== vis) ent.root.visible = vis;
    if (!vis) continue;
    ent.root.scale.setScalar(r.size * 3 * S * 0.98);
    ent.root.position.set(wx, wy + Math.sin(t * 2.2 + i) * 0.06, 0);
    const spd = Math.hypot(r.vx || 0, r.vy || 0);
    if (spd > 4) {
      const tyaw = (r.vx || 0) >= 0 ? Math.PI / 2 : -Math.PI / 2; let dy = tyaw - rec.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      const turn = dy * Math.min(1, dt * 6); rec.yaw += turn;
      const tp = Math.max(-0.55, Math.min(0.55, -((r.vy || 0) / Math.max(30, spd)) * 0.6)); rec.pitch += (tp - rec.pitch) * Math.min(1, dt * 6);
      rec.bank += (Math.max(-0.45, Math.min(0.45, -turn * 0.55)) - rec.bank) * Math.min(1, dt * 7);
    }
    ent.root.rotation.order = 'YXZ'; ent.root.rotation.set(rec.pitch || 0, rec.yaw, rec.bank || 0);
    ent.bank.rotation.z = 0; ent.bank.rotation.x = 0;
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
    rec.aura.material.opacity = (bigger && nearP < 560) ? (0.42 + 0.18 * Math.sin(t * 7 + i)) : 0;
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
      const wx = W2X(fr.x), wy = W2Y(fr.y);
      const vis = inView(wx, wy);
      let fe = A3.friendEnts.get(fr);
      if (!fe) {
        if (!vis) continue;
        const file = fishFileFor(fr.art || 'clown', 1); const tpl = A3.fishSrc[file]; if (!tpl) continue;
        const ent = buildFishEntity(tpl, {}); if (!ent) continue; ent.root.scale.setScalar((fr.size || 26) * 3 * S * 0.98); ent.yaw = Math.PI / 2; ent.pitch = 0; scene.add(ent.root);
        let ring = null; try { const ringGeo = new THREE.RingGeometry(0.62, 0.7, 28); A3.sessionGeo.push(ringGeo); ring = new THREE.Mesh(ringGeo, trackMat(new THREE.MeshBasicMaterial({ color: 0x7ff3ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false }))); ring.position.set(wx, wy, 0.3); scene.add(ring); } catch (e) {}
        fe = { ent: ent, ring: ring }; A3.friendEnts.set(fr, fe);
      }
      const ent = fe.ent;
      if (ent.root.visible !== vis) ent.root.visible = vis;
      if (fe.ring) fe.ring.visible = vis;
      if (!vis) continue;
      ent.root.position.set(wx, wy, 0);
      const spd = Math.hypot(fr.vx || 0, fr.vy || 0);
      if (spd > 4) { const tyaw = (fr.vx || 0) >= 0 ? Math.PI / 2 : -Math.PI / 2; let dy = tyaw - ent.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; ent.yaw += dy * Math.min(1, dt * 7); }
      ent.root.rotation.order = 'YXZ'; ent.root.rotation.set(0, ent.yaw, 0);
      ent.root.scale.setScalar((fr.size || 26) * 3 * S * 0.98);
      if (fe.ring) { fe.ring.position.set(wx, wy, 0.3); fe.ring.scale.setScalar((fr.size || 26) * 3 * S * 0.98 * 1.7); }
      setFishExpr(ent, 'happy'); ent.mixer && ent.mixer.update(dt);
    }
    A3.friendEnts.forEach((fe, fr) => { if (!aliveFeed.has(fr)) { try { if (fe.ring) { scene.remove(fe.ring); if (fe.ring.material) fe.ring.material.dispose(); } } catch (e) {} if (fe.ent) disposeEnt(fe.ent); A3.friendEnts.delete(fr); } });
  } catch (e) {}

  /* --- 군집 물고기 떼 (boids — x/y 평면, 플레이 평면 뒤 z 고정) --- */
  const sc = A3.school || [];
  for (let i = 0; i < sc.length; i++) {
    const e = sc[i]; if (!e) continue;
    const px0 = e.root.position.x, py0 = e.root.position.y;
    const vis = inView(px0, py0);
    if (e.root.visible !== vis) e.root.visible = vis;
    if (!vis) continue;
    const scx = e.school2 ? -3.5 : 1.5, scy = e.school2 ? 2.4 : -0.6;
    e.dir += Math.sin(t * 0.5 + e.phase) * 0.9 * dt;
    let vx = Math.cos(e.dir) * e.spd, vy = Math.sin(e.dir) * e.spd;
    vx += (scx - px0) * 0.35; vy += (scy - py0) * 0.35;
    for (let j = 0; j < sc.length; j++) { if (j === i) continue; const o = sc[j].root.position; const d = Math.hypot(px0 - o.x, py0 - o.y); if (d > 0.01 && d < 0.45) { vx += (px0 - o.x) / d * 1.6; vy += (py0 - o.y) / d * 1.6; } }
    const pdx = px0 - cx, pdy = py0 - cy; const pd = Math.hypot(pdx, pdy); if (pd < 1.6) { vx += pdx / (pd || 1) * 4.5; vy += pdy / (pd || 1) * 4.5; }
    let nx = px0 + vx * dt, ny = py0 + vy * dt;
    if (Math.abs(nx) > 12.2) { nx = Math.sign(nx) * 12.2; e.dir = Math.PI - e.dir; }
    if (ny < -7.2) { ny = -7.2; e.dir = -e.dir; } if (ny > 6.6) { ny = 6.6; e.dir = -e.dir; }
    e.root.position.set(nx, ny, e.z);
    const tyaw = vx >= 0 ? Math.PI / 2 : -Math.PI / 2; let dy = tyaw - e.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    e.yaw += dy * Math.min(1, dt * 6);
    const pitch = Math.max(-0.5, Math.min(0.5, -(vy / Math.max(20, Math.hypot(vx, vy))) * 0.55));
    e.root.rotation.order = 'YXZ'; e.root.rotation.set(pitch, e.yaw, 0);
    if (pd < 1.6) setFishExpr(e, 'scared'); else { e.blinkT -= dt; if (e.blinkT <= 0) { e.blinkT = 3 + Math.random() * 2; e.blinkT2 = 0.14; e._blinking = true; } if (e.blinkT2 > 0) { e.blinkT2 -= dt; if (e.blinkT2 <= 0) e._blinking = false; } setFishExpr(e, e._blinking ? 'blink' : 'normal'); }
    setFishClip(e, (pd < 1.6) ? 'Swimming_Fast' : 'Swimming_Normal');
    e.mixer && e.mixer.update(dt);
  }

  /* --- 기포 (게임 기포 + 상승 기포 기둥) --- */
  let bi = 0; const pool = A3.bubblePool;
  const useBubble = (x, y, z, sz, op) => { if (bi >= pool.length) return; const sp = pool[bi++]; sp.visible = true; sp.position.set(x, y, z); sp.scale.setScalar(sz); sp.material.opacity = op; };
  for (let i = 0; i < G.bubbles.length; i++) {
    const b = G.bubbles[i]; const u = Math.min(1, b.t / b.dur); const al = Math.sin(u * Math.PI);
    useBubble(W2X(b.x), W2Y(b.y) + u * 1.2, 0.35, (b.r * S) * 5.5, al * 0.85);
  }
  /* 상승 기포 기둥 — 해저에서 수면까지 뽀글뽀글 */
  for (let i = 0; i < 34; i++) {
    const sp = 0.14 + (i % 5) * 0.032; const ph = (t * sp + i * 0.37) % 1;
    const bx = ((i * 73) % 25 - 12) + Math.sin(t * 1.4 + i) * 0.3, bz = -1.6 + ((i * 37) % 8) * 0.4;
    useBubble(bx, -7.4 + ph * 14.8, bz, 0.11 + (i % 3) * 0.06 + ph * 0.02, Math.sin(ph * Math.PI) * 0.82);
  }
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
  A3.G = G; A3.root = root || G.root || null; A3.active = true; A3.ok = false; A3.frameNo = 0; A3.frames = 0; A3.lastEats = G.eats || 0; A3.chewT = 0;
  A3.playerEnt = null; A3.playerArt = null; A3.foodEnts = new Map(); A3.rivalEnts = []; A3.friendEnts = new Map(); A3.whale = null; A3.boat = null; A3.backdrop = null; A3.floor = null; A3.sessionMats = [];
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
  try { (A3.friendEnts || new Map()).forEach((fe) => { if (fe && fe.ring) { try { if (fe.ring.parent) fe.ring.parent.remove(fe.ring); if (fe.ring.material) fe.ring.material.dispose(); } catch (e) {} } disposeEnt(fe && fe.ent ? fe.ent : fe); }); } catch (e) {}
  try { (A3.rivalEnts || []).forEach((rec) => { if (rec) { try { if (rec.aura) rec.aura.material.dispose(); } catch (e) {} disposeEnt(rec.ent); } }); } catch (e) {}
  try { (A3.specialPool || []).forEach((sm) => { try { if (sm.g && sm.g.parent) sm.g.parent.remove(sm.g); } catch (e) {} [sm.sphere, sm.egg, sm.box].forEach(o => { if (o) { try { o.geometry && o.geometry.dispose && o.geometry.dispose(); } catch (e) {} try { o.material && o.material.dispose && o.material.dispose(); } catch (e) {} } }); try { sm.halo && sm.halo.material && sm.halo.material.dispose && sm.halo.material.dispose(); } catch (e) {} }); } catch (e) {}
  A3.specialPool = [];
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
  try { (A3.sessionMats || []).forEach(mm => { try { mm.dispose && mm.dispose(); } catch (e) {} }); } catch (e) {}
  A3.sessionTex = []; A3.sessionGeo = []; A3.sessionMats = [];
  try { if (A3.renderer) { A3.renderer.dispose(); try { A3.renderer.forceContextLoss(); } catch (e) {} } } catch (e) {}
  let lostAfter = null;
  try { lostAfter = !!(A3.renderer && A3.renderer.getContext && A3.renderer.getContext().isContextLost && A3.renderer.getContext().isContextLost()); } catch (e) {}
  try { if (A3.renderer && A3.renderer.getContext) A3._lastCtx = A3.renderer.getContext(); } catch (e) {}
  /* 중복 stop(나가기 체인에서 2회 호출) 시 이미 정리된 뒤의 값으로 덮어쓰지 않음 */
  if (ctxLost !== null || A3.scene) A3.lastStop = { wasLost: ctxLost, lostAfter: lostAfter, at: Date.now() };
  if (A3.canvas && A3.canvas.parentNode) { try { A3.canvas.parentNode.removeChild(A3.canvas); } catch (e) {} }
  A3.renderer = null; A3.scene = null; A3.cam = null; A3.canvas = null; A3.ready = false;
  A3.playerEnt = null; A3.playerArt = null; A3.foodEnts = new Map(); A3.rivalEnts = []; A3.friendEnts = new Map(); A3.school = []; A3.deco = [];
  A3.rays = []; A3.caustics = []; A3.kelps = []; A3.bubblePool = []; A3.occluders = []; A3.hideSpots = []; A3.boat = null; A3.whale = null; A3.surface = null; A3.surfaceBase = null; A3.backdrop = null; A3.floor = null;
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
    ents: { player: !!pe, foods: A3.foodEnts ? A3.foodEnts.size : 0, specials: (A3.specialPool || []).filter(s => s.g && s.g.visible).length, rivals: (A3.rivalEnts || []).filter(r => r && r.ent && r.ent.root.visible).length, friends: A3.friendEnts ? A3.friendEnts.size : 0, school: (A3.school || []).length },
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
