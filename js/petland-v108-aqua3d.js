/* 🐾 큐브 펫 랜드 v10.8 — petland-v108-aqua3d.js
   『큐브 펫 아쿠아 먹방』 3D 바다 레이어 (Three.js r149)
   · 100% cute_fish_pack 35종 (assets/models/fish/cute/*.glb) — whale.glb 404 제거(로드된 cute 템플릿으로 원경 실루엣) · v10.9 3/4 옆 수족관(수면 천장·햇빛 기둥·코스틱·기포·패럴랙스 산호초)
   · v45(?v=45): GollyGames LowPolyCoralReef 30종 (assets/models/golly_reef/*.glb) 전면 교체 — 아치·가라앉은 기둥·보물상자·대합·산호 6종·다시마·해초·해파리·만타·거북·물고기 떼 + light_rays 햇빛 기둥 + bubble_stream 기포 (재질별 버텍스 컬러 병합 = 1 드로우콜/인스턴스)
   · ① 툰 명암만(MeshToonMaterial + 3단계 gradientMap) — 외곽선 ❌ · 림라이트 ❌
   · v46(?v=46, #48246): 덧붙인 커스텀 눈알(구체·홍채 텍스처·볼터치·표정 오버레이) 전부 삭제 → cute_fish_pack GLB 원본 내장 눈 메시·원본 머티리얼 그대로 표시
   · 팝 캔디 HSL 색톤 + Attack 먹방(입 오물오물)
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
const Q = '?v=55';
const CUTE_BASE = 'assets/models/fish/cute/';
const REEF_BASE = 'assets/models/golly_reef/';
const LEGEND_BASE = 'assets/models/fish/legends/'; /* v114(#57801): Mint CC0 해양 대물 6종 lite GLB */
const S = 0.01;                      /* 1px = 0.01 unit (바다 26 x 16 unit) */
const AWW = 18000, AWH = 10000; /* v111(#57334): 8400×4800 → 18000×10000 (면적 4.46×) — v106 AWW/AWH 와 1:1 */
const FOCUS_Y = 0.62;                /* (구) 탑다운 시절 기준 수영 높이 — 사이드뷰에서는 logical y → world Y 로 직접 매핑 */
/* v10.9(?v=40): 3/4 옆 수족관(수중 단면) — logical x→world X, logical y→world Y(높이), z=0 수영 평면 */
const BED_Y = -AWH / 2 * S - 0.2;    /* v111(#57334): 해저 모래 바닥 = -50.2 (v106 AQ_TANK_BOT_W -50.05 + 0.15) */
const SURF_Y = AWH / 2 * S + 2.5;    /* v111(#57334): 수면 천장 = 52.5 (v106 AQ_TANK_TOP_W 52.2 + 0.30) — 넓은 바다 상단 경계 */
const VIEW_H_BASE = 18.25;           /* v106 AQ_VIEW_MAX_HLOG(1825 logical px) = 기존 최대 줌아웃 시야 (world) */
const GROW_ZOOM_START = 77, GROW_ZOOM_END = 136.5;  /* G.size(px): Lv.7 복어 → Lv.14 대왕상어 최종 크기까지 부드럽게 확장 */
const CAM_PITCH = 0.22;              /* 수평선 아래 약 12.6° 내려다보는 3/4 옆뷰 (12~20° 범위) */
const FLOOR_LOOK = 0.16;             /* v116(#58484·#58546): 카메라 하한을 수조 바닥 아래로 16% viewH — Lv.1 첫 화면에서도 해저 바닥이 하단에 보인다 (v106 AQ_FLOOR_LOOK 과 1:1) */
const HIDDEN_OPACITY = 0.70;         /* v116(#58484): 은신 중에도 작은 물고기가 명확히 보이도록 반투명 0.55 → 0.70 */
const HIDDEN_OPACITY_MIN = 0.62;     /* v170(#44551): 숨음 중 내 물고기 투명도 절대 하한 — 이보다 투명해지면 골드 하이라이트와 함께 즉시 복구 */
const HIDDEN_GOLD_EM = 0xFFC24A;     /* v170(#44551): 숨음 중 은은한 골드 하이라이트(자체발광) — 밝은 배경·잔디에 묻히지 않는다 */
const FOG_REF_DIST = 16.2;           /* v95(#55298): 기준 카메라 거리(기본 440×720·zoom 1×) — 안개 밀도를 camZ 에 반비례시켜 어느 줌에서도 z=0 수영 평면의 안개 농도가 같게 유지된다 */
/* v55(#43309): 6챕터 바이옴 — 5스테이지마다 물빛·안개·조명·햇빛 기둥·코스틱 팔레트 로테이션 */
const BIOMES = [
  { name: '산호초 맑은 바다',  bg: 0x0d7fa6, fog: 0x209acc, fogD: 0.022, hemiSky: 0xfff6ed, hemiGround: 0x82b4ef, hemiInt: 0.64, sun: 0xfff3d6, sunInt: 0.87, skirt: 0x118ab4, surface: 0xffffff, ray: 0xffffff, caustic: 0xfffbe0, vignette: 0xffffff, backdrop: 0xffffff, sand: 0xffffff },
  { name: '에메랄드 해초 숲',  bg: 0x0c7a63, fog: 0x1fc79b, fogD: 0.022, hemiSky: 0xeaffd9, hemiGround: 0x6fd0a0, hemiInt: 0.66, sun: 0xf4ffe0, sunInt: 0.86, skirt: 0x0f8f72, surface: 0xd8fff0, ray: 0xeaffd0, caustic: 0xe8ffe0, vignette: 0xd8fff0, backdrop: 0xd6ffe6, sand: 0xf2ffe0 },
  { name: '황금 노을 만',      bg: 0x8a4a1f, fog: 0xf2a24c, fogD: 0.020, hemiSky: 0xffe0b8, hemiGround: 0xff9f6a, hemiInt: 0.66, sun: 0xffd27a, sunInt: 0.95, skirt: 0xb8632c, surface: 0xffd9a0, ray: 0xffd27a, caustic: 0xffe2a8, vignette: 0xffd9a8, backdrop: 0xffd9b0, sand: 0xffe6c4 },
  { name: '깊은 남색 심해',    bg: 0x081440, fog: 0x12307a, fogD: 0.028, hemiSky: 0xa9c4ff, hemiGround: 0x16255c, hemiInt: 0.74, sun: 0x8fb4ff, sunInt: 0.72, skirt: 0x0b1f5c, surface: 0x9fc0ff, ray: 0x9fc8ff, caustic: 0xbcd4ff, vignette: 0x9fb8ff, backdrop: 0x9fb8ff, sand: 0xc8d4f0 },
  { name: '빙하 북극해',        bg: 0x2f7fa8, fog: 0xc9efff, fogD: 0.020, hemiSky: 0xf4fcff, hemiGround: 0xa6dcf0, hemiInt: 0.72, sun: 0xe9f9ff, sunInt: 0.9,  skirt: 0x5fa8cc, surface: 0xe6f8ff, ray: 0xffffff, caustic: 0xf0fbff, vignette: 0xe0f4ff, backdrop: 0xe8f6ff, sand: 0xf0f8ff },
  { name: '신비한 발광 해구',  bg: 0x170a38, fog: 0x3a1c7c, fogD: 0.032, hemiSky: 0xd2a6ff, hemiGround: 0x341a66, hemiInt: 0.78, sun: 0x9d7bff, sunInt: 0.8,  skirt: 0x24105a, surface: 0x9f7bff, ray: 0x7ff3ff, caustic: 0x7ff3ff, vignette: 0xa070ff, backdrop: 0xc89fff, sand: 0xb8a8e8 }
];
function biomeFor(stage){ const i = ((Math.floor((Math.max(1, Math.round(stage || 1)) - 1) / 5) % 6) + 6) % 6; return BIOMES[i]; } /* v84: 31+ 도 5판 단위 6바이옴 무한 순환 */
const W2X = (x) => (x - AWW / 2) * S;
const W2Y = (y) => (AWH / 2 - y) * S; /* v10.9: 2D 화면 위(logical y 작음)=수면 쪽(높은 world Y), 아래=해저 */
/* v115: cm ↔ 3D 메시 크기 단일 함수 — v106(표시 cm·포식 판정)과 같은 식(eff × 3 × S). 플레이어·AI·친구·먹이 전부 이걸 쓴다 */
function fishLenOf(effPx){ try { if (V106 && V106.aquaRel && V106.aquaRel.meshLenOfEff) return V106.aquaRel.meshLenOfEff(effPx); } catch (e) {} return Math.max(0, +effPx || 0) * 3 * S; }
/* v168(69640): 3D 물고기 시각 크기 상한 — 숫자(cm)는 무한히 커지지만 화면 메시 길이는 수조 높이 42% 에서 포화(Soft Cap) */
function capVisLen(len){ try { if (V106 && V106.aquaRel && typeof V106.aquaRel.meshCap === 'function') return V106.aquaRel.meshCap(len); } catch (e) {} return len; }
/* v146(#65465): 바다 배율(치어 출발 정합) — v106 AQ_SEA_K 와 1:1. 먹이·특수 아이템 3D 크기에 곱한다 */
function seaKNow(){ try { return (V106 && V106.aquaRel && typeof V106.aquaRel.seaK === 'function') ? (V106.aquaRel.seaK() || 1) : 1; } catch (e) { return 1; } }

/* v60(#51274): 아트키 ↔ 모델 1:1 — 인덱스·스테이지(seed)에 따라 다른 종으로 바뀌던 대체 목록 제거.
   jelly → golly_reef/jellyfish · turtle → golly_reef/sea_turtle (cute_fish 팩에 같은 종이 없어 golly_reef GLB 를
   물고기 템플릿으로도 함께 로드) · shark → cute/shark · orca(대왕상어) → cute/goblin_shark (저장소에 대왕상어 GLB 없음 →
   가장 큰 심해 포식자 GLB 1:1 고정) */
/* v93(#55037): 내 물고기 → 실제 3D GLB 파일 키 (v106 AQ_FISH_SPECIES 45종·AQ_SPECIES_GLB 와 1:1)
   v114(#57778·#57789): cute_fish_pack 35종 + golly_reef 수생 10종 전부 연결 — 장착 컬렉션 키 fishId_variant 의 fishId 부분 */
const SP_GLB = { clownfish: 'clownfish', tetra: 'tetra', blue_tang: 'blue_tang', yellow_tang: 'yellow_tang', puffer: 'puffer', butterfly: 'butterfly_fish', cowfish: 'cowfish', jelly: 'jellyfish', angler: 'anglerfish', koi: 'koi', turtle: 'sea_turtle', parrot: 'parrot_fish', shark: 'shark', humphead: 'humphead', swordfish: 'swordfish', goblin_shark: 'goblin_shark',
  cardinal_fish: 'cardinal_fish', zebra_clown_fish: 'zebra_clown_fish', tang: 'tang', goldfish: 'goldfish', blue_goldfish: 'blue_goldfish', moorish_idol: 'moorish_idol', royal_gramma: 'royal_gramma', mandarin_fish: 'mandarin_fish', flatfish: 'flatfish', turbot: 'turbot', blobfish: 'blobfish', flower_horn: 'flower_horn', red_snapper: 'red_snapper', piranha: 'piranha', betta: 'betta', lionfish: 'lionfish', black_lion_fish: 'black_lion_fish', coral_grouper: 'coral_grouper', tuna: 'tuna', sunfish: 'sunfish', armored_catfish: 'armored_catfish', fish_angel: 'fish_angel', fish_puffer: 'fish_puffer', fish_school: 'fish_school', fish_striped: 'fish_striped', manta_ray: 'manta_ray', seahorse: 'seahorse', octopus: 'octopus', reef_shark: 'reef_shark',
  /* v114(#57801): 해양 대물 6종 — legends/ lite GLB (fishSrc 키는 golly_reef 와 겹치지 않게 lg_ 접두) */
  whale_shark: 'lg_whale_shark', orca: 'lg_orca', hammerhead: 'lg_hammerhead', dolphin: 'lg_dolphin', giant_manta: 'lg_manta_ray', giant_octopus: 'lg_octopus' };
const LEGEND_FILES = { lg_whale_shark: 'whale_shark', lg_orca: 'orca', lg_hammerhead: 'hammerhead', lg_dolphin: 'dolphin', lg_manta_ray: 'manta_ray', lg_octopus: 'octopus' };
const LEGEND_KEYS = Object.keys(LEGEND_FILES);
/* 대형 포식자 비주얼 스케일 — 고래상어·범고래·귀상어·대왕 만타·대왕문어·돌고래 */
const LEGEND_VIS = { lg_whale_shark: 1.5, lg_orca: 1.42, lg_hammerhead: 1.28, lg_dolphin: 1.16, lg_manta_ray: 1.34, lg_octopus: 1.3 };
const FISH_MAP = {
  shrimp:    ['tetra'],            /* v73: cute/shrimp.glb 없음 → cute/tetra.glb 1:1 — 표시명 '테트라' (v106 AQ_FOOD) */
  clown:     ['clownfish'],
  blue_tang: ['blue_tang'],
  jelly:     ['jellyfish'],        /* golly_reef/jellyfish.glb — 해파리 (butterfly_fish 대체 제거) */
  turtle:    ['sea_turtle'],       /* golly_reef/sea_turtle.glb — 바다거북 (parrot_fish 대체 제거) */
  puffer:    ['puffer'],
  angler:    ['anglerfish'],
  shark:     ['shark'],            /* cute/shark.glb — 진짜 상어 (tuna·red_snapper 대체 제거) */
  orca:      ['goblin_shark'],     /* v73: 대왕상어 — cute/goblin_shark.glb 1:1 고정 (표시명 '대왕상어') */
  gold:      ['goldfish']
};
/* v60(#51274): golly_reef GLB 를 물고기 템플릿(fishSrc)으로도 쓰는 해양 생물 */
const REEF_CREATURES = ['jellyfish', 'sea_turtle', 'manta_ray', 'fish_angel', 'fish_puffer', 'fish_school', 'fish_striped', 'octopus', 'reef_shark', 'seahorse']; /* v93: 만타가오리 · v114(#57778): golly_reef 물고기 7종 추가 → 45종 전부 플레이어 3D 템플릿 */
/* v60(#51292): 대형 포식자 비주얼 스케일 부스트 — 대왕상어(orca→goblin_shark)·상어형님(shark)이 아기 물고기 옆에서 압도적으로 보이게.
   visK 에 녹여 넣어 v106 의 포식·이름표 판정(aqVisKof)과 3D 표시 크기가 1:1 로 일치한다 */
const VIS_BOOST = Object.assign({ shark: 1.18, goblin_shark: 1.34 }, LEGEND_VIS);
const CORE_FISH = ['tetra', 'cardinal_fish', 'clownfish', 'zebra_clown_fish', 'blue_tang', 'yellow_tang', 'tang', 'butterfly_fish', 'mandarin_fish', 'parrot_fish', 'humphead', 'puffer', 'cowfish', 'anglerfish', 'black_lion_fish', 'lionfish', 'shark', 'tuna', 'red_snapper', 'goblin_shark', 'swordfish', 'koi', 'sunfish', 'goldfish', 'blue_goldfish']; /* v93: 스페시ズ(비단잉어) 코어 로드 */
/* 35종 전체 (백그라운드 로드) */
const ALL_FISH = CORE_FISH.concat(['armored_catfish', 'betta', 'blobfish', 'coral_grouper', 'flatfish', 'flower_horn', 'koi', 'moorish_idol', 'piranha', 'royal_gramma', 'swordfish', 'turbot', 'yellow_tang', 'cardinal_fish', 'red_snapper'].filter(n => CORE_FISH.indexOf(n) < 0));
/* v45: GollyGames LowPolyCoralReef v1.0 30종 (demo_reef.glb 제외 — 개별 30종만 가볍게) */
const REEF_FILES = ['reef_arch', 'reef_rock', 'coral_brain', 'coral_branch', 'coral_fan', 'coral_soft', 'coral_table', 'coral_tube', 'kelp', 'seagrass', 'anemone', 'giant_clam', 'wreck_chest', 'amphora', 'column_fallen', 'column_sunken', 'sponge_barrel', 'urchins', 'fish_angel', 'fish_puffer', 'fish_striped', 'fish_school', 'manta_ray', 'sea_turtle', 'reef_shark', 'jellyfish', 'octopus', 'seahorse', 'light_rays', 'bubble_stream'];
const REEF_CORE = ['reef_arch', 'reef_rock', 'coral_brain', 'coral_branch', 'coral_fan', 'coral_soft', 'coral_table', 'coral_tube', 'kelp', 'seagrass', 'anemone', 'giant_clam', 'wreck_chest', 'amphora', 'column_fallen', 'column_sunken', 'sponge_barrel', 'urchins', 'light_rays', 'bubble_stream', 'fish_school', 'manta_ray', 'sea_turtle', 'jellyfish'];
/* 플레이어 레벨 → 아트키 (v106 AQ_TIER_ART 와 동일 순서) */
const TIER_ART = ['clown', 'clown', 'blue_tang', 'blue_tang', 'puffer', 'puffer', 'angler', 'angler', 'shark', 'shark', 'shark', 'orca', 'orca', 'orca'];
function playerArtFor(lv){ return TIER_ART[Math.max(0, Math.min(TIER_ART.length - 1, (lv | 0) - 1))]; }

/* ================================================================ 1) 상태 */
const A3 = V108.aqua3D = {
  active: false, ok: false, loading: false, failed: false, reason: '', gen: 0, webglDead: false, coreDone: false, builds: 0, stops: 0, lastStop: null,
  renderer: null, scene: null, cam: null, canvas: null, root: null, G: null,
  fishSrc: {}, reefSrc: {}, fishTried: 0, fishReady: 0, fishTotal: ALL_FISH.length + LEGEND_KEYS.length, reefReady: 0, reefTotal: REEF_FILES.length,
  coreFishReady: 0, coreReefReady: 0, ents: new Map(), foodEnts: new Map(), rivalEnts: [], friendEnts: new Map(),
  deco: [], hideSpots: [], occluders: [], particles: null, bubblePool: [], rays: [], caustics: [], kelps: [], creatures: [], bubbleCols: [], pendingReef: {}, rayMat: null,
  reefBatches: {}, critBatches: {}, schoolBatches: {}, reefDrawInfo: null, critDrawInfo: null, causticIM: null, causticMat: null, beamIM: null, sparkleIM: null, waveIM: null, pelletIM: null, pelletHaloIM: null, _skinKey: null, _skinInfo: null, _seenSet: null,
  frameNo: 0, frames: 0, lastT: 0, t: 0, timeScale: 1,
  lastEats: 0, chewT: 0, scared: 0, predators: 0, hidden: false, playerExpr: 'normal', heartbeatT: 0,
  audioCtx: null, lastTilt: 0,
  sessionTex: [], sessionGeo: [], playerEnt: null, playerArt: null, playerVar: null, playerVarKey: null, varSparks: [],
  perf: { acc: 0, n: 0, ms: 16.7, dprMul: 1 }, renderInfo: null, _w: 0, _h: 0, _dpr: 0, _toT: null,
  tier183: 0, _t183: null   /* v183 병렬 1: 아쿠아 자체 perfTier 0/1/2 — 22ms 초과 누적 33ms → +1 · 2.5초 쾌속 → −1 · tier≥1 이면 그림자 OFF */
};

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
// Use the skinned eye surfaces themselves. The cute fish GLBs use local
// -Y for the snout and +Z for up, with both eyes in one primitive.
let irisMaterial;
function polishEyes(mesh) {
  const geo = mesh.geometry, pos = geo.attributes.position;
  geo.computeBoundingBox();
  const box = geo.boundingBox, span = box.getSize(new THREE.Vector3());
  if (box.min.x >= 0 || box.max.x <= 0 || !span.y || !span.z) return;
  const center = box.getCenter(new THREE.Vector3());
  const uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getY(i) - center.y) / span.y;
    const v = (pos.getZ(i) - center.z) / span.z;
    uv.setXY(i, u + 0.5, v + 0.5);
    pos.setY(i, center.y + u * span.y * 1.16);
    pos.setZ(i, center.z + v * span.z * 1.13);
  }
  pos.needsUpdate = true;
  geo.setAttribute('uv', uv);
  if (!irisMaterial) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const iris = ctx.createLinearGradient(0, 0, 0, 128);
    iris.addColorStop(0, '#191331'); iris.addColorStop(0.55, '#192957');
    iris.addColorStop(0.84, '#30a9ca'); iris.addColorStop(1, '#112247');
    ctx.fillStyle = iris; ctx.fillRect(0, 0, 128, 128);
    for (const [x, y, r, color] of [[61,53,44,'#121530'],[43,37,18,'#fff'],[83,76,8,'#dcffff']]) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    const map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding;
    irisMaterial = new THREE.MeshBasicMaterial({name:'Eyes', map, side:THREE.DoubleSide});
  }
  mesh.material = irisMaterial;
}
// Paint on the clownfish's moving skin, so the smile follows its jaw.
function clownFace(geo) {
  const p = geo.attributes.position;
  const uv = new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
  for (let i=0; i<p.count; i++) {
    uv.setXY(i, (p.getY(i) + 0.020) / 0.016, (p.getZ(i) + 0.008) / 0.016);
  }
  geo.setAttribute('uv', uv);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0,0,256,256);
  const blush = x.createRadialGradient(157,166,4,157,166,48);
  blush.addColorStop(0,'#ff5797'); blush.addColorStop(1,'#fff');
  x.fillStyle = blush; x.fillRect(0,0,256,256);
  x.strokeStyle = '#481336'; x.lineWidth = 15; x.lineCap = 'round';
  x.beginPath(); x.moveTo(31,177); x.quadraticCurveTo(51,207,80,178); x.stroke();
  const map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding;
  return map;
}
const BANK_Y_SCALE = 1.15; /* buildFishEntity 의 bank.scale.y — 모든 물고기 공통 세로 1.15배 */
/* ================================================================ 3-a-2) v179 병렬3: 물고기 드로우콜 1/마리 병합
   cute fish GLB 는 프리미티브 3~6개(몸통 색별 + Eyes)가 각각 메시 = 드로우콜 3~6. 먹이·라이벌·플레이어가 수십 마리라
   실제 프레임 드로우콜의 최대 원인이었다. 노드별로 프리미티브를 1 지오메트리(버텍스 컬러 + 아틀라스 uv)로 굽는다.
   스키닝(조인트·웨이트)과 노드 애니메이션은 그대로 보존 — 꼬리짓·유영 클립 손실 0. */
let _fishAtlasTex = null, _fishAtlasMat = null;
function fishAtlasTex(){
  if (_fishAtlasTex) return _fishAtlasTex;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
  /* [0..128, 0..128] 클라운피시 얼굴(clownFace 256×256 을 절반 스케일) */
  x.save(); x.beginPath(); x.rect(0, 0, 128, 128); x.clip(); x.scale(0.5, 0.5);
  x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
  { const blush = x.createRadialGradient(157, 166, 4, 157, 166, 48); blush.addColorStop(0, '#ff5797'); blush.addColorStop(1, '#fff');
    x.fillStyle = blush; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#481336'; x.lineWidth = 15; x.lineCap = 'round';
    x.beginPath(); x.moveTo(31, 177); x.quadraticCurveTo(51, 207, 80, 178); x.stroke(); }
  x.restore();
  /* [128..256, 128..256] 눈 홍채(원본 128×128) */
  x.save(); x.beginPath(); x.rect(128, 128, 128, 128); x.clip(); x.translate(128, 128);
  { const iris = x.createLinearGradient(0, 0, 0, 128); iris.addColorStop(0, '#191331'); iris.addColorStop(0.55, '#192957'); iris.addColorStop(0.84, '#30a9ca'); iris.addColorStop(1, '#112247');
    x.fillStyle = iris; x.fillRect(0, 0, 128, 128);
    const dots = [[61, 53, 44, '#121530'], [43, 37, 18, '#fff'], [83, 76, 8, '#dcffff']];
    for (let i = 0; i < dots.length; i++) { x.fillStyle = dots[i][3]; x.beginPath(); x.arc(dots[i][0], dots[i][1], dots[i][2], 0, Math.PI * 2); x.fill(); } }
  x.restore();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.needsUpdate = true;
  _fishAtlasTex = t; return t;
}
function fishAtlasMat(){
  if (_fishAtlasMat) return _fishAtlasMat;
  _fishAtlasMat = new THREE.MeshStandardMaterial({ name: 'FishMerged', map: fishAtlasTex(), vertexColors: true, roughness: 0.52, metalness: 0.04, emissive: 0x000000, emissiveIntensity: 0, color: 0xffffff });
  _fishAtlasMat.userData._fishMerged = true;
  return _fishAtlasMat;
}
function _fClamp01(v){ return v < 0 ? 0 : (v > 1 ? 1 : v); }
function _fishToonMesh(o, key){
  if (!o) return;
  o.frustumCulled = false;
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  const isEye = mats.some(m => m && (_eyeRe.test(m.name || '') || _eyeRe.test(o.name || '')));
  if (isEye) { if (!Array.isArray(o.material)) polishEyes(o); return; }
  const toToon = (m) => {
    const sp = popCandy(m.clone());
    const tm = new THREE.MeshStandardMaterial({ color: sp.color.clone(), roughness: 0.52, metalness: 0.04, emissive: sp.emissive ? sp.emissive.clone() : new THREE.Color(0x000000), emissiveIntensity: 0.14, side: sp.side, transparent: sp.transparent, opacity: sp.opacity, map: sp.map || null });
    tm.name = (m && m.name) || '';
    if (key === 'clownfish' && tm.name === 'Clownfish_Main') tm.map = clownFace(o.geometry);
    try { sp.dispose && sp.dispose(); } catch (e) {}
    return tm;
  };
  if (Array.isArray(o.material)) o.material = o.material.map(toToon);
  else if (o.material) o.material = toToon(o.material);
}
function _mergePrimList(par, list, key, mat){
  const first = list[0];
  const isSkinned = !!first.isSkinnedMesh && !!first.skeleton;
  if (isSkinned) { for (let k = 1; k < list.length; k++) { if (!list[k].isSkinnedMesh || !list[k].skeleton) return null; } }
  const pos = [], nor = [], col = [], uv = [], idx = []; let si = null, sw = null, base = 0;
  if (isSkinned) { si = []; sw = []; }
  const tmpC = new THREE.Color();
  for (let k = 0; k < list.length; k++) {
    const m = list[k]; const g = m.geometry; if (!g || !g.attributes || !g.attributes.position) return null;
    let mtx = null, nmx = null;
    if (isSkinned) {
      if (!g.attributes.skinIndex || !g.attributes.skinWeight) return null;
      const e = m.matrixWorld.elements, f = first.matrixWorld.elements;
      for (let q = 0; q < 16; q++) if (Math.abs(e[q] - f[q]) > 1e-5) return null; /* 프리미티브 로컬 변환이 다르면 병합 보류 */
    } else {
      try { m.updateMatrix(); } catch (e0) {}
      const me = m.matrix && m.matrix.elements;
      if (me && (Math.abs(me[0] - 1) > 1e-5 || Math.abs(me[5] - 1) > 1e-5 || Math.abs(me[10] - 1) > 1e-5 || Math.abs(me[12]) > 1e-5 || Math.abs(me[13]) > 1e-5 || Math.abs(me[14]) > 1e-5)) { mtx = m.matrix; nmx = new THREE.Matrix3().getNormalMatrix(mtx); }
    }
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const mat0 = mats[0]; if (!mat0) return null;
    const nm = mat0.name || '';
    const isEye = mats.some(mm => mm && (_eyeRe.test(mm.name || '') || _eyeRe.test(m.name || '')));
    let vcR = 1, vcG = 1, vcB = 1, faceUv = false, irisUv = false;
    if (isEye) {
      if (!Array.isArray(m.material)) { try { polishEyes(m); } catch (eE) {} }
      const gu0 = g.attributes.uv;
      if (m.material === irisMaterial && gu0 && gu0.count === g.attributes.position.count) irisUv = true;
      else { const sp = popCandy(mat0.clone()); tmpC.copy(sp.color); vcR = tmpC.r; vcG = tmpC.g; vcB = tmpC.b; try { sp.dispose && sp.dispose(); } catch (e5) {} }
    } else {
      const sp = popCandy(mat0.clone()); tmpC.copy(sp.color);
      if (sp.emissive) { vcR = Math.min(1, tmpC.r + sp.emissive.r * 0.10); vcG = Math.min(1, tmpC.g + sp.emissive.g * 0.10); vcB = Math.min(1, tmpC.b + sp.emissive.b * 0.10); }
      else { vcR = tmpC.r; vcG = tmpC.g; vcB = tmpC.b; }
      try { sp.dispose && sp.dispose(); } catch (e6) {}
      if (key === 'clownfish' && nm === 'Clownfish_Main') faceUv = true;
    }
    const pa = g.attributes.position, na = g.attributes.normal; const cnt = pa.count;
    const gu = g.attributes.uv;
    const gi0 = isSkinned ? g.attributes.skinIndex : null, gw0 = isSkinned ? g.attributes.skinWeight : null;
    const vTmp = (mtx || nmx) ? new THREE.Vector3() : null;
    for (let i = 0; i < cnt; i++) {
      let px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i);
      if (mtx) { vTmp.set(px, py, pz).applyMatrix4(mtx); px = vTmp.x; py = vTmp.y; pz = vTmp.z; }
      pos.push(px, py, pz);
      if (na) { let nx = na.getX(i), ny = na.getY(i), nz = na.getZ(i); if (nmx) { vTmp.set(nx, ny, nz).applyMatrix3(nmx).normalize(); nx = vTmp.x; ny = vTmp.y; nz = vTmp.z; } nor.push(nx, ny, nz); } else nor.push(0, 1, 0);
      if (irisUv) { const u = _fClamp01(gu.getX(i)), v = _fClamp01(gu.getY(i)); uv.push(0.5 + u * 0.5, v * 0.5); col.push(1, 1, 1); }
      else if (faceUv) { const fu = _fClamp01((py + 0.020) / 0.016), fv = _fClamp01((pz + 0.008) / 0.016); uv.push(fu * 0.5, 0.5 + fv * 0.5); col.push(vcR, vcG, vcB); }
      else { uv.push(0.0625, 0.9375); col.push(vcR, vcG, vcB); }
      if (isSkinned) { si.push(gi0.getX(i), gi0.getY(i), gi0.getZ(i), gi0.getW(i)); sw.push(gw0.getX(i), gw0.getY(i), gw0.getZ(i), gw0.getW(i)); }
    }
    if (g.index) { const ia = g.index; for (let i = 0; i < ia.count; i++) idx.push(base + ia.getX(i)); }
    else { for (let i = 0; i < cnt; i++) idx.push(base + i); }
    base += cnt;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (isSkinned) { geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); }
  geo.setIndex(base > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  let merged;
  if (isSkinned) {
    merged = new THREE.SkinnedMesh(geo, mat);
    merged.position.copy(first.position); merged.quaternion.copy(first.quaternion); merged.scale.copy(first.scale);
    merged.bindMode = first.bindMode;
    merged.bind(first.skeleton, first.bindMatrix.clone());
  } else {
    merged = new THREE.Mesh(geo, mat);
    merged.position.copy(first.position); merged.quaternion.copy(first.quaternion); merged.scale.copy(first.scale);
  }
  merged.frustumCulled = false; merged.castShadow = true;
  merged.name = (par.name || first.name || 'fish') + '_merged';
  return merged;
}
function mergeFishTemplate(scene, key){
  const mat = fishAtlasMat();
  const groups = [];
  scene.traverse((o) => {
    if (!(o.isMesh || o.isSkinnedMesh) || !o.parent) return;
    const par = o.parent; let rec = null;
    for (let i = 0; i < groups.length; i++) if (groups[i].par === par) { rec = groups[i]; break; }
    if (!rec) { rec = { par: par, list: [] }; groups.push(rec); }
    rec.list.push(o);
  });
  for (let gi = 0; gi < groups.length; gi++) {
    const par = groups[gi].par, list = groups[gi].list;
    if (list.length < 2) { try { _fishToonMesh(list[0], key); } catch (e1) {} continue; }
    let merged = null;
    try { merged = _mergePrimList(par, list, key, mat); } catch (e2) { merged = null; }
    if (merged) {
      for (let k = 0; k < list.length; k++) { try { par.remove(list[k]); } catch (e3) {} }
      par.add(merged);
    } else {
      for (let k = 0; k < list.length; k++) { try { _fishToonMesh(list[k], key); } catch (e4) {} }
    }
  }
  return true;
}
function prepFishTemplate(gltf, key){
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene); const sz = new THREE.Vector3(); box.getSize(sz);
  /* v101(#55767): '화면에 보이는 최장 변' 기준 정규화 — 수영 방향(yaw ±90°: 로컬 z → 화면 가로)과 bank 세로 1.15배를 반영.
     이렇게 하면 모든 종의 3D 화면 최장 변 = 3 × eff logical px (eff = size × visK) 로 통일되어
     표시 cm(aqCmOf) · 이름표 색 · 포식 판정 · '헉! 너무 커!' 와 실제 보이는 크기가 100% 1:1 이 된다.
     (전에는 max(sz.x,sz.y,sz.z) 로만 나눠 — 납작한 바다거북(세로 0.19) · 좁은 해파리(가로 0.61) 가 cm 보다 작아 보였다) */
  const _screenBase = Math.max(0.001, sz.z, sz.y * BANK_Y_SCALE);
  const norm = 1 / _screenBase;
  scene.scale.multiplyScalar(norm); scene.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(scene); const ctr = new THREE.Vector3(); box2.getCenter(ctr);
  const _dims = new THREE.Vector3(); box2.getSize(_dims);
  /* v50(#48535): 눈에 보이는 크기 = 판정 크기 1:1 — 종별 부피(몸집)를 흰동가리 기준으로 정규화.
     날씬한 종(만다린·나비 등)은 같은 길이여도 작아 보여 '작은데 크다고' 오판되던 문제 완치 → 부피 하한 보정 */
  const _refVol = 0.84 * 0.58 * 1.0, _vol = Math.max(0.05, _dims.x * _dims.y * _dims.z);
  const _visBase = Math.max(0.82, Math.min(1.5, Math.pow(_refVol / _vol, 1 / 3)));
  const _visK = Math.min(1.55, _visBase * (VIS_BOOST[key] || 1));  /* v60(#51292): 대형 포식자(상어·대왕상어) 부스트 반영 */
  const _screenK = Math.max(_dims.z, _dims.y * BANK_Y_SCALE); /* 정규화 후 1.0 — 화면 최장 변 / root scale 단위 */
  scene.position.sub(ctr); scene.updateMatrixWorld(true);
  /* v179 병렬3: 프리미티브 병합(1마리 = 1 드로우콜) — 실패 시 기존 다중 메시 경로로 안전 폴백 */
  let _mergedFish = false;
  try { _mergedFish = mergeFishTemplate(scene, key); } catch (eMF) { _mergedFish = false; }
  if (!_mergedFish) {
  scene.traverse((o) => {
    if (!o.isMesh && !o.isSkinnedMesh) return;
    o.frustumCulled = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const isEye = mats.some(m => m && (_eyeRe.test(m.name || '') || _eyeRe.test(o.name || '')));
    if (isEye) {
      if (!Array.isArray(o.material)) polishEyes(o);
      return;
    }
    /* v66(#52295): 본게임 43338 PBR 무드 — ① 툰 → 원본 MeshStandardMaterial(매끈한 PBR) */
    const toToon = (m) => {
      const sp = popCandy(m.clone());
      const tm = new THREE.MeshStandardMaterial({ color: sp.color.clone(), roughness: 0.52, metalness: 0.04, emissive: sp.emissive ? sp.emissive.clone() : new THREE.Color(0x000000), emissiveIntensity: 0.14, side: sp.side, transparent: sp.transparent, opacity: sp.opacity, map: sp.map || null });
      tm.name = (m && m.name) || '';
      if (key === 'clownfish' && tm.name === 'Clownfish_Main') tm.map = clownFace(o.geometry);
      try { sp.dispose && sp.dispose(); } catch (e) {}
      return tm;
    };
    if (Array.isArray(o.material)) { o.material = o.material.map(toToon); }
    else if (o.material) { o.material = toToon(o.material); }
  });
  scene.traverse((o) => { if ((o.isMesh || o.isSkinnedMesh) && !(o.material && o.material.name === 'Eyes')) o.castShadow = true; });
  } else {
    scene.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) o.castShadow = true; });
  }
  return { scene: scene, animations: gltf.animations || [], eyeInfos: [], dims: [_dims.x, _dims.y, _dims.z], visK: _visK, screenK: _screenK, key: key };
}

/* ================================================================ 3-b) GollyGames LowPolyCoralReef 30종
   · ① 툰 명암만: MeshToonMaterial + 3단계 gradientMap (외곽선 ❌ · 림라이트 ❌)
   · 재질별 색을 버텍스 컬러로 구워(merge) 템플릿당 1 메시 = 1 드로우콜 (인스턴스는 지오메트리/재질 공유) */
let _toonGrad = null;
function toonGrad(){
  if (_toonGrad) return _toonGrad;
  const data = new Uint8Array([22, 22, 22, 255, 96, 96, 96, 255, 196, 196, 196, 255]); /* 3단계 셀: 어둠/중간/밝음 */
  const t = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  _toonGrad = t; return t;
}
const _reefColorCache = {};
function reefColor(srcMat){
  const name = (srcMat && srcMat.name) || 'reef';
  if (_reefColorCache[name]) return _reefColorCache[name];
  const col = new THREE.Color(0.8, 0.8, 0.8);
  try {
    if (srcMat && srcMat.color) { col.copy(srcMat.color); col.convertLinearToSRGB(); }
    const hsl = { h: 0, s: 0, l: 0 }; col.getHSL(hsl);
    const nm = name.toLowerCase();
    if (/seabed|sand/.test(nm)) {
      col.setHSL(hsl.h, Math.min(1, Math.max(hsl.s * 1.1, 0.48)), Math.min(0.92, Math.max(0.74, hsl.l * 1.05)));
    } else if (/^(reef|ruin)/.test(nm)) {
      /* 바위·폐허: 원본 라벤더-블루 톤 유지 + 살짝 맑게 */
      col.setHSL(hsl.h, Math.min(1, Math.max(hsl.s * 1.28, 0.42)), Math.min(0.88, Math.max(0.48, hsl.l * 1.06)));
    } else if (/kelp|eelgrass|urchin/.test(nm)) {
      col.setHSL(hsl.h, Math.min(1, Math.max(hsl.s * 1.25, 0.6)), Math.min(0.82, Math.max(0.44, hsl.l * 1.08)));
    } else {
      /* 산호·조개·물고기: 팝 캔디 파스텔 원색 */
      col.setHSL(hsl.h, Math.min(1, Math.max(hsl.s * 1.24, 0.5)), Math.min(0.82, Math.max(0.42, hsl.l * 1.02)));
    }
    if (srcMat && srcMat.emissive && (srcMat.emissive.r + srcMat.emissive.g + srcMat.emissive.b) > 0.12) {
      const e = srcMat.emissive.clone().convertLinearToSRGB();
      col.lerp(e, 0.5);
      col.getHSL(hsl); col.setHSL(hsl.h, hsl.s, Math.min(0.9, hsl.l + 0.08));
    }
    col.convertSRGBToLinear();
  } catch (e) {}
  _reefColorCache[name] = col; return col;
}
function prepReefTemplate(gltf, key){
  const root = gltf.scene; root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  const pos = [], nor = [], col = [], idx = []; let base = 0, tris = 0;
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return;
    const g = o.geometry; if (!g || !g.attributes || !g.attributes.position) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!mat) return;
    const c = reefColor(mat);
    m4.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m4);
    const pa = g.attributes.position, na = g.attributes.normal; const cnt = pa.count;
    for (let i = 0; i < cnt; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z);
      if (na) { v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); } else nor.push(0, 1, 0);
      col.push(c.r, c.g, c.b);
    }
    if (g.index) { const ia = g.index; for (let i = 0; i < ia.count; i++) idx.push(base + ia.getX(i)); tris += ia.count / 3; }
    else { for (let i = 0; i < cnt; i++) idx.push(base + i); tris += cnt / 3; }
    base += cnt;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(base > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  /* v148(#65816): 원본 GLB 크기 — REEF_CREATURES 를 애니메이션 엔티티로 스폰할 때 같은 월드 크기를 보존한다 */
  const _bb = geo.boundingBox; const _raw = _bb ? [Math.max(0.001, _bb.max.x - _bb.min.x), Math.max(0.001, _bb.max.y - _bb.min.y), Math.max(0.001, _bb.max.z - _bb.min.z)] : [1, 1, 1];
  let mat;
  if (key === 'light_rays') {
    /* 햇빛 기둥: 발광 빔 (additive) — 툰 명암 대상 아님 */
    mat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  } else {
    mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.62, metalness: 0.05 });
  }
  mat.name = key + (key === 'light_rays' ? '_ray' : '_toon');
  return { geo: geo, mat: mat, draws: 1, tris: Math.round(tris), key: key, raw: _raw };
}
/* ================================================================ 3-b-2) v148(#65816): 살아 움직이는 해양 생물(REEF_CREATURES)
   GollyGames 해마·문어·해파리·만타가오리·거북·상어·앤젤/복어/줄무늬/물고기 떼 GLB 는 전부 'idle' 클립을 갖고 있지만
   prepReefTemplate 이 정적 병합 메시로 만들어 클립이 버려졌다 → 해마가 수직으로 딱 멈춰 서 보이던 문제.
   해마를 포함한 REEF_CREATURES 는 prepFishTemplate(애니메이션 보존) 엔티티 + AnimationMixer 로 스폰한다. */
/* v149: 해마 시인성 — 켈프·해초와 비슷한 톤 속에서 옅게 묻히던 해마를 1.22× 확대 + 따뜻한 산호/골드 발광(emissive)으로
   한눈에 띄게 (새 에셋 0 · 템플릿 재질을 클론해 다른 크리처에 번지지 않는다) */
const SEAHORSE_SCALE = 1.22;
const SEAHORSE_TINT = { emissive: 0xFF9A4D, intensity: 0.42, color: 0xFFC27A, colorMix: 0.18 };
function critterScaleFor(name, k){ return name === 'seahorse' ? k * SEAHORSE_SCALE : k; }
/* v160(#44178): 원경 배경 물고기 — 플레이 평면(z=0) 근처를 헤엄치는 장식 물고기는 먹이로 오인된다(라벨 없음·못 먹음).
   배경 크리처·물고기 떼는 물빛에 섞인 반투명 실루엣으로 바꾸고 깊은 쪽(z ≤ -6)으로 물려 '먹이 물고기 ≠ 배경 물고기'를 한눈에 구분한다 */
const FAR_BG_TINT = { col: 0x3fa7d8, mix: 0.5, opacity: 0.6 };
function applyFarBgTint(root){
  if (!root || !root.traverse) return 0;
  let n = 0;
  try {
    const col = new THREE.Color(FAR_BG_TINT.col);
    root.traverse(o => {
      if (!(o.isMesh || o.isSkinnedMesh) || !o.material) return;
      const f = (m) => {
        if (!m) return m;
        const c = m.clone(); /* 원본(공유 템플릿) 재질은 그대로 — 배경용만 복제해서 물빛·반투명 */
        c.transparent = true; c.opacity = Math.min(c.opacity == null ? 1 : c.opacity, FAR_BG_TINT.opacity); c.depthWrite = false; c.fog = true;
        if (c.color) c.color.lerp(col, FAR_BG_TINT.mix);
        n++; return c;
      };
      o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material);
    });
  } catch (e) {}
  return n;
}
function applyCritterTint(name, root){
  if (name !== 'seahorse' || !root || !root.traverse) return 0;
  let n = 0;
  try {
    const em = new THREE.Color(SEAHORSE_TINT.emissive), warm = new THREE.Color(SEAHORSE_TINT.color);
    root.traverse(o => {
      if (!(o.isMesh || o.isSkinnedMesh) || !o.material) return;
      const tint = (m) => {
        if (!m || m.name === 'Eyes' || _eyeRe.test(m.name || '') || !m.emissive) return m;
        const c = m.clone(); /* 해마 전용 재질 — 템플릿(공유) 재질의 색·발광은 그대로 둔다 */
        c.emissive = em.clone(); c.emissiveIntensity = SEAHORSE_TINT.intensity;
        if (c.color) c.color.lerp(warm, SEAHORSE_TINT.colorMix);
        n++;
        return c;
      };
      o.material = Array.isArray(o.material) ? o.material.map(tint) : tint(o.material);
    });
  } catch (e) {}
  return n;
}
function spawnCritter(name, x, y, z, sc, opts, reefTpl){
  try {
    const ft = A3.fishSrc[name]; if (!ft || !A3.scene) return null;
    /* v179 병렬3: 원경 배경 크리처(opts.far)·문어는 개별 엔티티(수십 메시 + mixer = 드로우콜 수백) 대신
       병합 지오메트리(reefSrc) InstancedMesh 배치로 — 해파리 36·물고기떼 55·문어 37 프리미티브 × 개체수 → 템플릿당 1콜 */
    if (opts && (opts.far || name === 'octopus')) {
      const _b0 = spawnCritterBatch(name, x, y, z, sc, opts, reefTpl);
      if (_b0) return _b0;
    }
    const ent = buildFishEntity(ft, { noEyes: true });
    if (!ent || !ent.root) return null;
    const raw = (reefTpl && reefTpl.raw) || [1, 1, 1];
    const dims = ft.dims || [1, 1, 1];
    const normMax = Math.max(0.001, dims[0], dims[1] * 1.15, dims[2]);
    const k = (Math.max(raw[0], raw[1], raw[2]) * (sc || 1)) / normMax;
    ent.root.scale.setScalar(critterScaleFor(name, k));
    const tintN = applyCritterTint(name, ent.root); /* v149: 해마만 따뜻한 산호/골드 발광 */
    const farN = opts.far ? applyFarBgTint(ent.root) : 0; /* v160: 원경 배경 크리처는 물빛 반투명 실루엣 */
    ent.root.position.set(x, y, z);
    const ry = opts.ry != null ? opts.ry : 0;
    ent.root.rotation.y = ry;
    ent.root.traverse(o => { if (o.isMesh || o.isSkinnedMesh) o.frustumCulled = false; });
    A3.scene.add(ent.root);
    const kind = opts.crit || 'drift';
    const rec = { o: ent.root, ent: ent, name: name, kind: kind, x0: x, y0: y, z0: z, ph: opts.ph || (A3.creatures.length * 0.9), amp: opts.amp || 2.4, yaw: ry, animRate: name === 'seahorse' ? 1.25 : (name === 'octopus' ? 0.85 : 1.0), tint: tintN, far: !!opts.far, farMats: farN };
    /* 기본 idle 클립을 즉시 재생 — 첫 프레임부터 살아 있게 */
    try { const sn = ent.acts && (ent.acts['idle'] || ent.acts['Idle'] || ent.acts['Swimming_Normal'] || Object.values(ent.acts)[0]); if (sn) { sn.reset(); sn.setLoop(THREE.LoopRepeat, Infinity); sn.play(); ent.cur = 'idle'; ent.mixer.update(0); } } catch (eA) {}
    A3.creatures.push(rec);
    return ent.root;
  } catch (e) { return null; }
}
/* 인스턴스 스폰 (지오메트리·재질 공유) + 늦게 로드된 템플릿은 큐에 쌓아 로드되면 flush */
function reefSpawn(a){
  const name = a[0], x = a[1], y = a[2], z = a[3], scale = a[4], opts = a[5] || {};
  const tpl = A3.reefSrc[name]; if (!tpl || !A3.scene) return null;
  try {
    const o = new THREE.Mesh(tpl.geo, tpl.mat);
    o.position.set(x, y, z); o.rotation.y = opts.ry != null ? opts.ry : 0;
    o.castShadow = !(name === 'light_rays' || name === 'bubble_stream'); o.receiveShadow = true;
    const sc = scale || 1;
    if (opts.sx != null || opts.sy != null) o.scale.set(sc * (opts.sx || 1), sc * (opts.sy || 1), sc * (opts.sx || 1)); else o.scale.setScalar(sc);
    if (name === 'kelp' && z < -3) o.scale.y *= 0.42 + 0.18 * Math.cos(x * 2);
    o.name = name;
    /* v148(#65816): 해양 생물은 정적 병합 메시 대신 idle 클립이 살아 있는 엔티티로 */
    if (opts.crit || name === 'seahorse' || name === 'octopus') {
      if (REEF_CREATURES.indexOf(name) >= 0 && A3.fishSrc[name]) {
        const _crit = spawnCritter(name, x, y, z, sc, opts, tpl);
        if (_crit) return _crit;
      }
    }
    return reefBatchAdd(name, tpl, o, opts); /* v179 병렬3: 개별 Mesh(정적 산호 743콜) → 템플릿별 InstancedMesh 배치(≤20콜) */
  } catch (e) { return null; }
}
function addReefQ(name, x, y, z, scale, opts){
  const a = [name, x, y, z, scale || 1, opts || {}];
  if (!A3.reefSrc[name]) { const q = A3.pendingReef || (A3.pendingReef = {}); (q[name] = q[name] || []).push(a); return null; }
  return reefSpawn(a);
}
function flushPendingReef(name){
  const q = A3.pendingReef && A3.pendingReef[name]; if (!q || !q.length || !A3.scene) return;
  const arr = q.splice(0, q.length);
  for (let i = 0; i < arr.length; i++) reefSpawn(arr[i]);
}
/* ================================================================ 3-b-3) v179 병렬3: 정적 산호·해초·빛줄기·기포기둥 → 템플릿별 InstancedMesh
   전: 배치 1개 = Mesh 1개 = 드로우콜 1개 (BEFORE 정적 산호 743콜!). 후: 템플릿 1개 = 1콜, 프레임별 시야 안 인스턴스만 채워 count 로 컬링. */
function reefBatchAdd(name, tpl, o, opts){
  const B = A3.reefBatches || (A3.reefBatches = {});
  let b = B[name];
  if (!b) { b = B[name] = { name: name, tpl: tpl, list: [], im: null, cap: 0, sway: false, ray: false, bub: false }; }
  if (opts.sway) b.sway = true;
  if (opts.ray) b.ray = true;
  if (opts.bub != null) b.bub = true;
  const rec = { x: o.position.x, y: o.position.y, z: o.position.z, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z, ry: o.rotation.y, swAmp: opts.sway || 0, ph: (opts.ph != null ? opts.ph : (b.list.length * 0.37) % 6.28), bubPh: (opts.bub != null ? opts.bub : 0), rayRz: (opts.rz || 0), ri: 0 };
  b.list.push(rec);
  if (opts.ray) { rec.ri = A3.rays.length; rec.rayRz = opts.rz || 0; A3.rayMat = tpl.mat; A3.rays.push({ bat: b, rec: rec, i: rec.ri }); }
  if (opts.sway) A3.kelps.push({ bat: b, rec: rec });
  if (opts.bub != null) A3.bubbleCols.push({ bat: b, rec: rec });
  A3.occluders.push(rec);
  reefBatchSync(b);
  return { __reefBatch: true, bat: b, rec: rec };
}
function reefBatchSync(b){
  if (!A3.scene || !b || !b.tpl) return;
  const n = b.list.length; if (!n) return;
  if (b.im && b.cap >= n) return;
  try { if (b.im) { try { A3.scene.remove(b.im); } catch (e0) {} try { b.im.dispose && b.im.dispose(); } catch (e1) {} } } catch (e2) {}
  const cap = Math.max(8, Math.ceil(n * 1.25));
  const im = new THREE.InstancedMesh(b.tpl.geo, b.tpl.mat, cap);
  im.name = 'reefIM:' + b.name; im.frustumCulled = false; im.count = 0; im.visible = false;
  im.castShadow = !(b.name === 'light_rays' || b.name === 'bubble_stream'); im.receiveShadow = true;
  if (b.ray) im.renderOrder = 2;
  A3.scene.add(im); b.im = im; b.cap = cap;
}
function updateReefBatches(t, cx, cy, hx, hy){
  const B = A3.reefBatches; if (!B) return;
  const S = A3._rbScr || (A3._rbScr = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3() });
  const _mob = _aqMob183();   /* v183: 모바일 종별 인스턴스 상한 */
  let draws = 0, inst = 0;
  for (const name in B) {
    const b = B[name], im = b.im; if (!im) continue;
    const _cap183 = _mob ? _aqReefCap183(name) : 0;
    const list = b.list; let k = 0;
    for (let i = 0; i < list.length; i++) {
      const r = list[i]; const az = Math.abs(r.z);
      const mh = hx + az * 0.30 + 1.5, mv = hy + az * 0.45 + 2.2;
      if (r.x < cx - mh || r.x > cx + mh || r.y < cy - mv || r.y > cy + mv) continue;
      if (_cap183 && k >= _cap183) continue;
      let rx = 0, rz = 0, yy = r.y;
      if (r.swAmp > 0) { rx = Math.cos(t * 0.8 + r.ph) * r.swAmp * 0.55; rz = Math.sin(t * 1.05 + r.ph) * r.swAmp; }
      else if (b.ray) { rz = Math.sin(t * 0.35 + r.ri * 1.1) * 0.035 + r.rayRz; }
      if (b.bub) yy = r.y + Math.sin(t * 0.8 + r.bubPh) * 0.07;
      S.p.set(r.x, yy, r.z); S.e.set(rx, r.ry, rz); S.q.setFromEuler(S.e); S.s.set(r.sx, r.sy, r.sz);
      S.m.compose(S.p, S.q, S.s); im.setMatrixAt(k++, S.m);
    }
    if (im.count !== k) im.count = k;
    const vis = k > 0; if (im.visible !== vis) im.visible = vis;
    if (k > 0) { im.instanceMatrix.needsUpdate = true; draws++; inst += k; }
  }
  if (!A3.reefDrawInfo) A3.reefDrawInfo = { draws: 0, inst: 0 };
  A3.reefDrawInfo.draws = draws; A3.reefDrawInfo.inst = inst;
}

/* v179 병렬3: 배경 크리처·문어 병합 배치(InstancedMesh) — 움직임은 기록된 궤도(swimX/drift/seahorse)를 매 프레임 행렬로 재현 */
function spawnCritterBatch(name, x, y, z, sc, opts, reefTpl){
  try {
    const tpl = A3.reefSrc[name]; if (!tpl || !A3.scene) return null;
    const B = A3.critBatches || (A3.critBatches = {});
    let b = B[name];
    if (!b) {
      let mat = tpl.mat;
      if (opts && opts.far) {
        try {
          mat = tpl.mat.clone(); mat.transparent = true; mat.opacity = Math.min(mat.opacity == null ? 1 : mat.opacity, FAR_BG_TINT.opacity); mat.depthWrite = false; mat.fog = true;
          if (mat.color) mat.color.lerp(new THREE.Color(FAR_BG_TINT.col), FAR_BG_TINT.mix);
          A3.sessionMats.push(mat);
        } catch (eM) { mat = tpl.mat; }
      }
      b = B[name] = { name: name, tpl: tpl, mat: mat, list: [], im: null, cap: 0 };
    }
    const raw = (reefTpl && reefTpl.raw) || tpl.raw || [1, 1, 1];
    const scW = critterScaleFor(name, (sc || 1) * (Math.max(raw[0], raw[1], raw[2]) / Math.max(0.001, raw[0], raw[1] * 1.15, raw[2])));
    const rec = { x0: x, y0: y, z0: z, s: scW, ph: (opts && opts.ph) || (A3.creatures.length * 0.9), amp: (opts && opts.amp) || 2.4, yaw: (opts && opts.ry != null) ? opts.ry : 0, kind: (opts && opts.crit) || 'drift', name: name };
    b.list.push(rec);
    critBatchSync(b);
    A3.creatures.push({ o: null, name: name, kind: rec.kind, x0: x, y0: y, z0: z, ph: rec.ph, amp: rec.amp, yaw: rec.yaw, bat: b, rec: rec });
    return { __critBatch: true, bat: b, rec: rec };
  } catch (e) { return null; }
}
function critBatchSync(b){
  if (!A3.scene || !b) return;
  const n = b.list.length; if (!n) return;
  if (b.im && b.cap >= n) return;
  try { if (b.im) { try { A3.scene.remove(b.im); } catch (e0) {} try { b.im.dispose && b.im.dispose(); } catch (e1) {} } } catch (e2) {}
  const cap = Math.max(4, Math.ceil(n * 1.3));
  const im = new THREE.InstancedMesh(b.tpl.geo, b.mat, cap);
  im.name = 'critIM:' + b.name; im.frustumCulled = false; im.count = 0; im.visible = false; im.castShadow = false; im.receiveShadow = false;
  A3.scene.add(im); b.im = im; b.cap = cap;
}
function updateCritBatches(t, dt, cx, cy, hx, hy){
  const B = A3.critBatches; if (!B) return;
  const S = A3._cbScr || (A3._cbScr = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3() });
  let draws = 0, inst = 0;
  const _capC = _aqCritCap183();   /* v185: 모바일 종별 크리처 상한(절약 2 · 자동 3 · 높음 0) */
  for (const name in B) {
    const b = B[name], im = b.im; if (!im) continue;
    const list = b.list; let k = 0;
    for (let i = 0; i < list.length; i++) {
      const c = list[i]; const mx = Math.abs(c.amp || 0) + 6.2;
      if (!(c.x0 > cx - hx - mx && c.x0 < cx + hx + mx && c.y0 > cy - hy - 4.5 && c.y0 < cy + hy + 4.5)) continue;
      if (_capC && k >= _capC) continue;
      let px = c.x0, py = c.y0, rx = 0, ry = c.yaw, rz = 0;
      if (c.kind === 'swimX') {
        const a = t * 0.16 + c.ph;
        px = c.x0 + Math.sin(a) * c.amp; py = c.y0 + Math.sin(t * 0.55 + c.ph) * 0.26;
        const ty = (Math.cos(a) >= 0 ? 1 : -1) * Math.PI / 2;
        let dy = ty - (c.yaw == null ? ty : c.yaw); while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        c.yaw = (c.yaw == null ? ty : c.yaw + dy * Math.min(1, dt * 1.4));
        ry = c.yaw; rz = Math.sin(t * 0.55 + c.ph) * 0.05;
      } else if (c.name === 'seahorse') {
        py = c.y0 + Math.sin(t * 1.35 + c.ph) * 0.30 + Math.sin(t * 0.55 + c.ph) * 0.12;
        px = c.x0 + Math.sin(t * 0.7 + c.ph) * 0.22;
        rz = Math.sin(t * 1.6 + c.ph) * 0.15; rx = Math.cos(t * 1.1 + c.ph) * 0.10; ry = c.yaw + Math.sin(t * 0.9 + c.ph) * 0.32;
      } else {
        py = c.y0 + Math.sin(t * 0.45 + c.ph) * 0.55; px = c.x0 + Math.sin(t * 0.2 + c.ph) * 0.5;
        rz = Math.sin(t * 0.6 + c.ph) * 0.08; ry = c.yaw + Math.sin(t * 0.5 + c.ph) * 0.16;
      }
      S.p.set(px, py, c.z0); S.e.set(rx, ry, rz); S.q.setFromEuler(S.e); S.s.setScalar(c.s);
      S.m.compose(S.p, S.q, S.s); im.setMatrixAt(k++, S.m);
    }
    if (im.count !== k) im.count = k;
    const vis = k > 0; if (im.visible !== vis) im.visible = vis;
    if (k > 0) { im.instanceMatrix.needsUpdate = true; draws++; inst += k; }
  }
  if (!A3.critDrawInfo) A3.critDrawInfo = { draws: 0, inst: 0 };
  A3.critDrawInfo.draws = draws; A3.critDrawInfo.inst = inst;
}
/* v179: 코스틱 InstancedMesh 1콜 갱신 (인스턴스 컬러 밝기 = 기존 opacity·가산 합성 등가) */
function updateCausticsV179(t, cx, cy, hx, hy){
  const im = A3.causticIM, list = A3.caustics; if (!im || !list || !list.length) return;
  const S = A3._cauScr || (A3._cauScr = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color() });
  let k = 0;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (!(c.bx > cx - hx - 4 && c.bx < cx + hx + 4 && c.bz > cy - hy - 4 && c.bz < cy + hy + 4)) continue;
    S.p.set(c.bx + Math.sin(t * 0.3 + c.ph) * 0.8, BED_Y + 0.06, c.bz + Math.cos(t * 0.25 + c.ph) * 0.5);
    S.e.set(-Math.PI / 2, 0, t * 0.07 + c.ph); S.q.setFromEuler(S.e); S.s.setScalar(c.s);
    S.m.compose(S.p, S.q, S.s); im.setMatrixAt(k, S.m);
    const br = 0.2 + 0.11 * Math.sin(t * 1.5 + c.ph); S.c.setRGB(br, br, br); im.setColorAt(k, S.c);
    k++;
  }
  if (im.count !== k) im.count = k;
  const vis = k > 0; if (im.visible !== vis) im.visible = vis;
  if (k > 0) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
}
/* v179: 수면 반짝임 22 → InstancedMesh 1콜 (가산 합성 × 인스턴스 밝기) */
function updateSparklesV179(t, cx, hx){
  const im = A3.sparkleIM, list = A3.surfSparkles; if (!im || !list) return;
  const S = A3._spScr || (A3._spScr = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color() });
  let k = 0;
  for (let i = 0; i < list.length; i++) {
    const q = list[i]; if (q.x0 < cx - hx - 2 || q.x0 > cx + hx + 2) continue;
    const tw = Math.sin(t * q.spd * 2.2 + q.ph); if (!(tw > 0.15)) continue;
    const op = (tw - 0.15) * 0.85;
    S.p.set(q.x0 + Math.sin(t * 0.4 + q.ph) * 0.6, q.y, q.z); S.e.set(0, t * 0.6 + q.ph, 0); S.q.setFromEuler(S.e); S.s.setScalar(q.s);
    S.m.compose(S.p, S.q, S.s); im.setMatrixAt(k, S.m);
    S.c.setRGB(op, op, op); im.setColorAt(k, S.c);
    k++;
  }
  if (im.count !== k) im.count = k;
  const vis = k > 0; if (im.visible !== vis) im.visible = vis;
  if (k > 0) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
}
/* v179: 워터 링 파동 풀 10 → InstancedMesh 1콜 (가산 합성 × 인스턴스 밝기 = 기존 opacity) */
function updateWavesV179(G){
  const im = A3.waveIM; if (!im) return;
  const S = A3._wvScr || (A3._wvScr = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color() });
  const tr = (G.trails || []); let k = 0;
  for (let i = 0; i < tr.length && k < 10; i++) {
    const q = tr[i]; if (!q || q.t < 0) continue;
    const u = Math.min(1, q.t / q.dur);
    S.p.set(W2X(q.x), W2Y(q.y), 0.3 + ((k + 1) % 3) * 0.01); S.s.setScalar(Math.max(0.12, q.r * 0.01 * (1 - 0.12 * u)));
    S.m.compose(S.p, S.q, S.s); im.setMatrixAt(k, S.m);
    try { S.c.set(q.c || '#DFFAFF'); } catch (e) { S.c.setRGB(1, 1, 1); }
    im.setColorAt(k, S.c.multiplyScalar((1 - u) * (1 - u) * 0.92));
    k++;
  }
  if (im.count !== k) im.count = k;
  const vis = k > 0; if (im.visible !== vis) im.visible = vis;
  if (k > 0) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
}
/* v179: 배경 학교 물고기 떼 → 병합 지오메트리 InstancedMesh(종별 1콜). 템플릿이 멀티 메시(병합 실패)면 엔티티 폴백 */
function fishBatchGeo(tpl){
  try {
    if (!tpl || !tpl.scene) return null; let g = null, n = 0;
    tpl.scene.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { n++; if (!g && o.geometry) g = o.geometry; } });
    if (n !== 1 || !g) return null;
    return g;
  } catch (e) { return null; }
}
function schoolBatchAdd(rec, tpl){
  try {
    const geo = fishBatchGeo(tpl);
    if (!geo && tpl && tpl.scene) { /* 폴백: 기존 스킨드 엔티티 그대로 */
      const ent = buildFishEntity(tpl, { noEyes: true }); if (ent) { ent.root.scale.setScalar(rec.s); ent.yaw = rec.yaw; ent.root.position.set(rec.bx, rec.by, rec.z); applyFarBgTint(ent.root); A3.scene.add(ent.root); rec.ent = ent; }
      return;
    }
    if (!geo) return;
    const B = A3.schoolBatches || (A3.schoolBatches = {});
    let b = B[rec.key];
    if (!b) {
      const mat = fishAtlasMat().clone();
      try { mat.transparent = true; mat.opacity = Math.min(mat.opacity == null ? 1 : mat.opacity, FAR_BG_TINT.opacity); mat.depthWrite = false; mat.fog = true; if (mat.color) mat.color.lerp(new THREE.Color(FAR_BG_TINT.col), FAR_BG_TINT.mix); } catch (eM) {}
      A3.sessionMats.push(mat);
      const g2 = geo.clone(); try { g2.deleteAttribute('skinIndex'); g2.deleteAttribute('skinWeight'); } catch (eD) {}
      const im = new THREE.InstancedMesh(g2, mat, 24); im.name = 'schoolIM:' + rec.key; im.frustumCulled = false; im.count = 0; im.visible = false; im.castShadow = false; im.receiveShadow = false;
      A3.scene.add(im); b = B[rec.key] = { key: rec.key, im: im, mat: mat, geo: g2, list: [] };
      A3.sessionGeo.push(g2);
    }
    rec.bat = b; b.list.push(rec);
  } catch (e) {}
}
function updateSchoolV179(t, dt, cx, cy, hx, hy){
  const sc = A3.school || [];
  for (let i = 0; i < sc.length; i++) {
    const e = sc[i]; if (!e) continue;
    const px0 = e.ent ? e.ent.root.position.x : e.bx, py0 = e.ent ? e.ent.root.position.y : e.by;
    const vis = (px0 > cx - hx && px0 < cx + hx && py0 > cy - hy && py0 < cy + hy);
    if (e.ent) {
      if (e.ent.root.visible !== vis) e.ent.root.visible = vis;
      if (!vis) continue;
      const scx = e.school2 ? -3.5 : 1.5, scy = e.school2 ? 2.4 : -0.6;
      e.dir += Math.sin(t * 0.5 + e.phase) * 0.9 * dt;
      let vx = Math.cos(e.dir) * e.spd, vy = Math.sin(e.dir) * e.spd;
      vx += (scx - px0) * 0.35; vy += (scy - py0) * 0.35;
      for (let j = 0; j < sc.length; j++) { if (j === i) continue; const o = sc[j]; const ox = o.ent ? o.ent.root.position.x : o.bx, oy = o.ent ? o.ent.root.position.y : o.by; const d = Math.hypot(px0 - ox, py0 - oy); if (d > 0.01 && d < 0.45) { vx += (px0 - ox) / d * 1.6; vy += (py0 - oy) / d * 1.6; } }
      const pdx = px0 - cx, pdy = py0 - cy; const pd = Math.hypot(pdx, pdy); if (pd < 1.6) { vx += pdx / (pd || 1) * 4.5; vy += pdy / (pd || 1) * 4.5; }
      let nx = px0 + vx * dt, ny = py0 + vy * dt;
      if (Math.abs(nx) > 12.2) { nx = Math.sign(nx) * 12.2; e.dir = Math.PI - e.dir; }
      if (ny < -7.2) { ny = -7.2; e.dir = -e.dir; } if (ny > 6.6) { ny = 6.6; e.dir = -e.dir; }
      e.ent.root.position.set(nx, ny, e.z);
      const tyaw = vx >= 0 ? Math.PI / 2 : -Math.PI / 2; let dy = tyaw - e.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      e.yaw += dy * Math.min(1, dt * 6);
      const pitch = Math.max(-0.5, Math.min(0.5, -(vy / Math.max(20, Math.hypot(vx, vy))) * 0.55));
      e.ent.root.rotation.order = 'YXZ'; e.ent.root.rotation.set(pitch, e.yaw, 0);
      setFishClip(e.ent, (pd < 1.6) ? 'Swimming_Fast' : 'Swimming_Normal');
      e.ent.mixer && e.ent.mixer.update(dt);
      continue;
    }
    if (!vis) { e._vis = false; continue; }
    const scx = e.school2 ? -3.5 : 1.5, scy = e.school2 ? 2.4 : -0.6;
    e.dir += Math.sin(t * 0.5 + e.phase) * 0.9 * dt;
    let vx = Math.cos(e.dir) * e.spd, vy = Math.sin(e.dir) * e.spd;
    vx += (scx - px0) * 0.35; vy += (scy - py0) * 0.35;
    for (let j = 0; j < sc.length; j++) { if (j === i) continue; const o = sc[j]; const ox = o.bx, oy = o.by; const d = Math.hypot(px0 - ox, py0 - oy); if (d > 0.01 && d < 0.45) { vx += (px0 - ox) / d * 1.6; vy += (py0 - oy) / d * 1.6; } }
    const pdx = px0 - cx, pdy = py0 - cy; const pd = Math.hypot(pdx, pdy); if (pd < 1.6) { vx += pdx / (pd || 1) * 4.5; vy += pdy / (pd || 1) * 4.5; }
    let nx = px0 + vx * dt, ny = py0 + vy * dt;
    if (Math.abs(nx) > 12.2) { nx = Math.sign(nx) * 12.2; e.dir = Math.PI - e.dir; }
    if (ny < -7.2) { ny = -7.2; e.dir = -e.dir; } if (ny > 6.6) { ny = 6.6; e.dir = -e.dir; }
    e.bx = nx; e.by = ny;
    const tyaw = vx >= 0 ? Math.PI / 2 : -Math.PI / 2; let dy = tyaw - e.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    e.yaw += dy * Math.min(1, dt * 6);
    e.pitch = Math.max(-0.5, Math.min(0.5, -(vy / Math.max(20, Math.hypot(vx, vy))) * 0.55));
    e._vis = true;
  }
  const B = A3.schoolBatches; if (!B) return;
  const S = A3._schScr || (A3._schScr = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3() });
  for (const key in B) {
    const b = B[key], im = b.im; if (!im) continue;
    const _capS183 = _aqSchoolCap183();   /* v185: 모바일 군집 상한(절약 4 · 자동 8 · 높음 0) */
    let k = 0;
    for (let i = 0; i < b.list.length; i++) {
      const r = b.list[i]; if (!r._vis) continue;
      if (_capS183 && k >= _capS183) break;
      S.p.set(r.bx, r.by, r.z); S.e.set(r.pitch || 0, r.yaw, 0); S.q.setFromEuler(S.e); S.s.setScalar(r.s);
      S.m.compose(S.p, S.q, S.s); im.setMatrixAt(k++, S.m);
    }
    if (im.count !== k) im.count = k;
    const vis = k > 0; if (im.visible !== vis) im.visible = vis;
    if (k > 0) im.instanceMatrix.needsUpdate = true;
  }
}
/* ================================================================ 3-c) v114(#57745·#57748): 4등급 색 변종 3D 재질
   일반 = 원색 그대로 · 희귀 = 실버/진주 사파이어 광택(금속질·매끈·청사파이어 발광)
   전설 = 메탈릭 금색(#FFD14D) + 은은한 골드 스파클 · 신화 = 프레임마다 HSL hue 회전 무지개 홀로그램(0 GC) */
const VAR3D = { common: 0, rare: 1, legendary: 2, mythic: 3 };
let _varC = null;
function varTmpColor(){ if (!_varC) _varC = new THREE.Color(); return _varC; }
function applyVariantMats(ent, vId){
  if (!ent || !ent.model) return;
  ent.varMats = ent.varMats || [];
  const kind = VAR3D[vId] || 0;
  try {
    ent.model.traverse(o => {
      if (!(o.isMesh || o.isSkinnedMesh) || !o.material) return;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (let i = 0; i < list.length; i++) {
        const m = list[i]; if (!m || !m.color) continue;
        if (m.userData && m.userData._fishMerged) {
          /* v179: 병합 물고기 재질 1개(버텍스 컬러 + 아틀라스) — 변종 틴트를 재질 단위로 적용 */
          if (!m.userData._vBase) m.userData._vBase = { col: new THREE.Color(1, 1, 1), h: 0, s: 0, l: 1, em: new THREE.Color(0, 0, 0), ei: 0, rough: 0.52, metal: 0.04 };
          if (ent.varMats.indexOf(m) < 0) ent.varMats.push(m);
          m.color.setHex(kind === 2 ? 0xFFD14D : (kind === 1 ? 0xD9ECFF : 0xffffff));
          m.vertexColors = kind !== 2;
          m.roughness = kind === 2 ? 0.18 : (kind === 1 ? 0.20 : (kind === 3 ? 0.16 : 0.52));
          m.metalness = kind === 2 ? 0.82 : (kind === 1 ? 0.46 : (kind === 3 ? 0.55 : 0.04));
          if (m.emissive) { m.emissive.setHex(kind === 2 ? 0xFFD14D : (kind === 1 ? 0x9FE6FF : 0x000000)); m.emissiveIntensity = kind === 2 ? 0.40 : (kind === 1 ? 0.30 : (kind === 3 ? 0.42 : 0)); }
          m.needsUpdate = true;
          continue;
        }
        if (m.name === 'Eyes') continue;
        if (!m.userData._vBase) {
          const C = varTmpColor(); C.copy(m.color); C.convertLinearToSRGB();
          const H = { h: 0, s: 0, l: 0 }; C.getHSL(H);
          m.userData._vBase = { col: m.color.clone(), h: H.h, s: H.s, l: H.l, em: m.emissive ? m.emissive.clone() : null, ei: (m.emissiveIntensity != null ? m.emissiveIntensity : 0), rough: (m.roughness != null ? m.roughness : 0.52), metal: (m.metalness != null ? m.metalness : 0.04) };
        }
        if (ent.varMats.indexOf(m) < 0) ent.varMats.push(m);
        const B = m.userData._vBase; const C = varTmpColor();
        m.color.copy(B.col); if (m.emissive && B.em) m.emissive.copy(B.em);
        m.roughness = B.rough; m.metalness = B.metal; if (m.emissiveIntensity != null) m.emissiveIntensity = B.ei;
        if (kind === 1) {
          /* 희귀: 실버·진주 — 채도를 살짝 눌러 진주빛으로, 밝기↑, 금속질·매끈, 사파이어 청광 */
          let hh = (B.h + 0.56 * 0.26) % 1; if (hh < 0) hh += 1;
          C.setHSL(hh, Math.min(1, Math.max(0.30, B.s * 0.68 + 0.06)), Math.max(B.l, Math.min(0.90, B.l * 1.12 + 0.10)));
          C.convertSRGBToLinear(); m.color.copy(C);
          m.metalness = 0.46; m.roughness = 0.20;
          if (m.emissive) { C.setHex(0x9FE6FF); C.convertSRGBToLinear(); m.emissive.copy(C).multiplyScalar(0.40); m.emissiveIntensity = 0.30; }
        } else if (kind === 2) {
          /* 전설: 메탈릭 금색 — 골드 단조 색 + 높은 금속도 + 골드 자체 발광(프레임 펄스는 tickVariantMats) */
          C.setHSL(0.125, 0.96, Math.max(0.46, Math.min(0.66, B.l * 0.68 + 0.24))); C.convertSRGBToLinear(); m.color.copy(C);
          m.metalness = 0.82; m.roughness = 0.18;
          if (m.emissive) { C.setHex(0xFFD14D); C.convertSRGBToLinear(); m.emissive.copy(C).multiplyScalar(0.62); m.emissiveIntensity = 0.40; }
        } else if (kind === 3) {
          /* 신화: 홀로그램 — 기준 HSL 은 _vBase 에 보관, hue 회전은 tickVariantMats 에서 매 프레임 */
          m.metalness = 0.55; m.roughness = 0.16;
          if (m.emissive) m.emissiveIntensity = 0.42;
        }
      }
    });
  } catch (e) {}
}
/* 프레임 변종 펄스·무지개 hue 회전 — 할당 0(0 GC): setHSL 숫자만 갱신 */
function tickVariantMats(ent, vId, t){
  const mats = ent && ent.varMats; if (!mats || !mats.length) return;
  if (vId === 'mythic') {
    const shift = (t * 0.20) % 1;
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i]; const B = m.userData._vBase; if (!B) continue;
      let h = (B.h + shift + i * 0.04) % 1; if (h < 0) h += 1;
      m.color.setHSL(h, Math.min(1, Math.max(0.72, B.s * 0.9 + 0.16)), Math.max(0.50, Math.min(0.70, B.l * 0.9 + 0.12)));
      m.color.convertSRGBToLinear();
      if (m.emissive) { let he = h + 0.12; if (he >= 1) he -= 1; m.emissive.setHSL(he, 0.92, 0.55); m.emissive.convertSRGBToLinear(); m.emissiveIntensity = 0.38 + 0.10 * Math.sin(t * 5.5 + i * 1.3); }
    }
  } else if (vId === 'legendary') {
    for (let i = 0; i < mats.length; i++) { const m = mats[i]; if (m.emissiveIntensity != null) m.emissiveIntensity = 0.34 + 0.15 * Math.sin(t * 4.2 + i * 0.9); }
  } else if (vId === 'rare') {
    for (let i = 0; i < mats.length; i++) { const m = mats[i]; if (m.emissiveIntensity != null) m.emissiveIntensity = 0.26 + 0.08 * Math.sin(t * 2.6 + i); }
  }
}
function buildFishEntity(tpl, opts){
  if (!tpl) return null;
  const root = new THREE.Group(); const bank = new THREE.Group(); root.add(bank);
  let model;
  try { model = THREE.SkeletonUtils.clone(tpl.scene); } catch (e) { model = tpl.scene.clone(true); }
  bank.add(model);
  if (!opts?.noEyes) bank.scale.set(1.12, 1.15, 1);
  const acts = {}; const mixer = new THREE.AnimationMixer(model);
  (tpl.animations || []).forEach(c => { const nm = (c.name || '').split('|').pop(); if (nm) acts[nm] = mixer.clipAction(c); });
  const ent = { root: root, bank: bank, model: model, mixer: mixer, acts: acts, cur: null, oneShot: 0, size: 1, yaw: Math.PI / 2, pitch: 0, bankRoll: 0, tpl: tpl, phase: Math.random() * 6.28, glowY: 0.62, vis: true };
  /* 기본 헤엄 클립 */
  try {
    const sn = acts['Swimming_Normal'] || acts['Swimming_Fast'] || Object.values(acts)[0];
    if (sn) { sn.reset(); sn.setLoop(THREE.LoopRepeat, Infinity); sn.play(); ent.cur = sn === acts['Swimming_Normal'] ? 'Swimming_Normal' : (sn === acts['Swimming_Fast'] ? 'Swimming_Fast' : Object.keys(acts).find(k => acts[k] === sn)); }
  } catch (e) {}
  return ent;
}
function disposeEnt(ent){
  if (!ent) return;
  try { if (ent.mixer) { ent.mixer.stopAllAction(); if (ent.mixer.uncacheRoot) ent.mixer.uncacheRoot(ent.model); } } catch (e) {}
  /* v103(#56171): SkeletonUtils.clone 이 만든 스킨드 메시의 boneTexture(8×8 RGBA32F DataTexture)가
     엔티티가 사라져도 GPU 에 남아 '점점 느려져' — 엔티티 제거 시 스켈레톤 boneTexture 까지 반드시 dispose */
  try {
    if (ent.root && ent.root.traverse) ent.root.traverse(o => {
      if (o && o.isSkinnedMesh && o.skeleton) {
        try { if (o.skeleton.dispose) o.skeleton.dispose(); else if (o.skeleton.boneTexture && o.skeleton.boneTexture.dispose) o.skeleton.boneTexture.dispose(); } catch (e2) {}
      }
    });
  } catch (e) {}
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
/* ================================================================ 4) WebAudio 미니 사운드 (중독 사운드: 도→레→미→솔→높은 도 / 두근두근 / 쉬이익) */
function actx(){ try { if (!A3.audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { A3.audioCtx = new AC({ latencyHint: 'playback' }); } catch (e0) { A3.audioCtx = new AC(); } } return A3.audioCtx; } catch (e) { return null; } }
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
  const missingLegend = LEGEND_KEYS.filter(k => !A3.fishSrc[k]);
  if (!missingFish.length && !missingReef.length && !missingLegend.length) { A3.loading = false; if (!A3.coreDone) { A3.coreDone = true; onCoreLoaded(); } return; }
  A3.loading = true; A3.failed = false; A3.reason = '';
  const gen = A3.gen;
  const loader = new THREE.GLTFLoader();
  const coreMissF = missingFish.filter(k => CORE_FISH.indexOf(k) >= 0);
  const coreMissR = missingReef.filter(k => REEF_CORE.indexOf(k) >= 0);
  let pendingCore = coreMissF.length + coreMissR.length;
  let finishedCore = pendingCore === 0;
  if (finishedCore) A3.coreDone = true;
  const doneCore = () => { pendingCore--; if (pendingCore <= 0 && !finishedCore) { finishedCore = true; A3.coreDone = true; onCoreLoaded(); } };
  let pendingAll = missingFish.length + missingReef.length + missingLegend.length;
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
  /* v114(#57801): 해양 대물 6종 lite GLB — 코어 로드 뒤 백그라운드로 합류(실패해도 기존 180종 폴백 유지) */
  missingLegend.forEach((k) => {
    loadGLB(loader, LEGEND_BASE + LEGEND_FILES[k] + '.glb' + Q).then((gltf) => {
      A3.fishTried++;
      if (gltf) { try { A3.fishSrc[k] = prepFishTemplate(gltf, k); A3.fishReady++; } catch (e) {} }
      oneDone();
    });
  });
  missingReef.forEach((k) => {
    loadGLB(loader, REEF_BASE + k + '.glb' + Q).then((gltf) => {
      if (gltf) {
        try {
          A3.reefSrc[k] = prepReefTemplate(gltf, k); A3.reefReady++; if (REEF_CORE.indexOf(k) >= 0) A3.coreReefReady++;
          /* v60(#51274): 해파리·바다거북은 먹이·라이벌·플레이어의 3D 템플릿으로도 사용 — 병합 지오메트리를 먼저 만든 뒤 변환 */
          if (REEF_CREATURES.indexOf(k) >= 0) A3.fishSrc[k] = prepFishTemplate(gltf, k);
          if (A3.scene) flushPendingReef(k);
        } catch (e) {}
      }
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
function mkSparkTex(){
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 1, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2; x.beginPath(); x.moveTo(32, 4); x.lineTo(32, 60); x.moveTo(4, 32); x.lineTo(60, 32); x.stroke();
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
/* v93(#55166): '나' 후광 — 따뜻한 골드 중심 → 아쿠아 외곽 페이드 (경계선 없음) */
function mkHaloTex(){
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,240,196,0.95)'); g.addColorStop(0.36, 'rgba(255,222,150,0.52)'); g.addColorStop(0.68, 'rgba(150,232,255,0.22)'); g.addColorStop(1, 'rgba(140,225,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t;
}
/* v46(#47234): 무지개 변종 전용 무지개 고리 텍스처 (additive 홍채용) */
function mkRainbowTex(){
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const cx = 128, cy = 128;
  for (let i = 0; i < 72; i++) { const a0 = i / 72 * Math.PI * 2, a1 = (i + 2.2) / 72 * Math.PI * 2; x.strokeStyle = 'hsla(' + ((i / 72) * 360) + ',96%,62%,0.95)'; x.lineWidth = 22; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy, 76, a0, a1); x.stroke(); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; x.strokeStyle = 'hsla(' + ((i / 16) * 360) + ',100%,74%,0.55)'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx + Math.cos(a) * 92, cy + Math.sin(a) * 92); x.lineTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116); x.stroke(); }
  const g = x.createRadialGradient(cx, cy, 14, cx, cy, 110); g.addColorStop(0, 'rgba(255,255,255,0.26)'); g.addColorStop(0.6, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 110, 0, 6.29); x.fill();
  const m = x.createRadialGradient(cx, cy, 40, cx, cy, 127); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.72, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalCompositeOperation = 'destination-in'; x.fillStyle = m; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t;
}
/* ================================================================ v165 — 오션 먹방! 잔여 2D Sprite 전수 소탕 (공유 지오메트리 로우폴리 3D 발광)
   기포 124장 · 수면 반짝임 22 · 변종 스파클 3 · 방패 파편 12 · 후광/오라/특수아이템 글로우/황금 아우라 등
   빌보드 THREE.Sprite 를 3D 다면체(구·팔각 별·조각) 메시와 InstancedMesh 1콜(기포)로 교체한다. 2D Sprite 0장. */
const _AQ3D_GEO = {};
function aq3dGeo(kind){
  let g = _AQ3D_GEO[kind];
  if (g) return g;
  if (kind === 'star' || kind === 'shard') g = new THREE.OctahedronGeometry(0.5, 0);
  else g = new THREE.IcosahedronGeometry(0.5, 1);
  try { g.userData.aq3dShared = true; } catch (e) {}
  _AQ3D_GEO[kind] = g; return g;
}
function aq3dDisposeGeos(){
  try { Object.keys(_AQ3D_GEO).forEach(k => { try { _AQ3D_GEO[k] && _AQ3D_GEO[k].dispose && _AQ3D_GEO[k].dispose(); } catch (e) {} delete _AQ3D_GEO[k]; }); } catch (e) {}
}
function aq3dMat(color, opacity){
  /* v166: 3D 다면체 발광 화이트아웃 제거 — NormalBlending 틴트 + 저투명 */
  return new THREE.MeshBasicMaterial({ color: color != null ? color : 0xffffff, transparent: true, opacity: opacity == null ? 0.6 : opacity, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false });
}
function aq3dMesh(kind, color, opacity, size, renderOrder){
  const m = new THREE.Mesh(aq3dGeo(kind || 'orb'), aq3dMat(color, opacity));
  if (size != null) m.scale.setScalar(size);
  m.renderOrder = renderOrder != null ? renderOrder : 5;
  m.userData.aq3d = kind || 'glow';
  return m;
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
  // The camera sees the central band of this distant plane.
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const water = x.createLinearGradient(0, 130, 0, 390);
  ['#bffff5','#52e1e3','#169cc9','#1354a1','#182e73'].forEach((color,i) => water.addColorStop(i/4,color));
  x.fillStyle = water; x.fillRect(0,0,1024,512);
  const pool = x.createRadialGradient(484,168,6,484,168,137);
  pool.addColorStop(0,'rgba(255,255,225,.72)'); pool.addColorStop(1,'rgba(113,255,224,0)');
  x.fillStyle = pool; x.fillRect(0,0,1024,512);
  // Broken wave crests and distant suspended plankton, baked once.
  for (let i = 0; i < 480; i++) {
    const px = (i * 137.51) % 1024, py = 146 + (i * 71.33) % 204;
    x.fillStyle = 'rgba(228,255,254,' + (0.09 + (i % 6) * 0.038) + ')';
    x.beginPath(); x.ellipse(px, py, py < 184 ? 9 : 0.42, 0.55, 0, 0, Math.PI*2); x.fill();
  }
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

/* ================================================================ 3-d) v115: 은신처·랜드마크 절차적 3D PBR 메시 (난파선·나무 판자·나무 상자)
   · v106 AQ_COVERS(logical) 단일 좌표를 그대로 사용 — 게임플레이(은신/차단)와 보이는 메시가 1:1
   · Box/Cylinder/Torus 기본도형만 버텍스 컬러로 병합 = 은신처당 1 드로우콜 (모바일 60fps) · 새 외부 다운로드 0 */
function cPart(acc, geo, pos, rot, scl, hex){
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0));
  m.compose(new THREE.Vector3(pos[0], pos[1], pos[2]), q, new THREE.Vector3(scl[0] || 1, scl[1] || 1, scl[2] || 1));
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const c = new THREE.Color(hex); try { c.convertSRGBToLinear(); } catch (e) {}
  const pa = geo.attributes.position, na = geo.attributes.normal, base = acc.pos.length / 3; const v = new THREE.Vector3();
  for (let i = 0; i < pa.count; i++) {
    v.fromBufferAttribute(pa, i).applyMatrix4(m); acc.pos.push(v.x, v.y, v.z);
    v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); acc.nor.push(v.x, v.y, v.z);
    acc.col.push(c.r, c.g, c.b);
  }
  if (geo.index) { const ia = geo.index; for (let i = 0; i < ia.count; i++) acc.idx.push(base + ia.getX(i)); }
  else { for (let i = 0; i < pa.count; i++) acc.idx.push(base + i); }
  try { geo.dispose(); } catch (e) {}
}
function cBox(acc, w, h, d, x, y, z, rx, ry, rz, hex){ cPart(acc, new THREE.BoxGeometry(w, h, d), [x, y, z], [rx || 0, ry || 0, rz || 0], [1, 1, 1], hex); }
function cCyl(acc, rt, rb, h, seg, x, y, z, rx, ry, rz, hex){ cPart(acc, new THREE.CylinderGeometry(rt, rb, h, seg || 8), [x, y, z], [rx || 0, ry || 0, rz || 0], [1, 1, 1], hex); }
function cArc(acc, R, tube, seg, x, y, z, rx, ry, rz, hex, arc){ cPart(acc, new THREE.TorusGeometry(R, tube, 5, seg || 12, arc || Math.PI), [x, y, z], [rx || 0, ry || 0, rz || 0], [1, 1, 1], hex); }
function accToMeshGeo(acc){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(acc.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(acc.col, 3));
  g.setIndex(acc.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(acc.idx, 1) : new THREE.Uint16BufferAttribute(acc.idx, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
/* 모래 둔덕 — 은신처 원 중심(local y=0)에서 해저 바닥(local y=-gap)까지 닿게 해 '물 위에 떠 있는' 느낌 제거 */
function buildMound(acc, rTop, rBot, gap, topY, hex){
  const h = Math.max(0.4, gap + topY);
  cPart(acc, new THREE.CylinderGeometry(rTop, rBot, h, 11, 1), [0, topY - h / 2, -0.12], [0, 0.35, 0], [1, 1, 1], hex);
}
function buildWreckGeo(acc, gap){
  const W1 = 0x8a5a33, W2 = 0x6b4326, W3 = 0x4a2e1a, W4 = 0x9c6b3f, DARK = 0x24160e, SAND = 0xcbb27c, SAIL = 0xe4d5aa, MOSS = 0x5f7f4a;
  /* v116(#58484): 불투명 모래 둔덕을 낮춰(상단 -1.05, 반경 축소) 은신 중인 물고기를 가리지 않게 — 오픈 프레임 구조 */
  buildMound(acc, 1.55, 2.75, gap, -1.05, SAND);
  /* 용골 + 갈비뼈 반원 아치 5개 (선체 단면을 위에서 본 해골 형태 — 틈으로 작은 물고기가 들어온다) */
  cBox(acc, 4.9, 0.2, 0.3, 0, -0.5, 0, 0, 0, 0, W3);
  const ribX = [-2.05, -1.02, 0, 1.02, 2.05];
  /* v116: 갈비뼈 아치를 뒤쪽 반원(0.55π)만 남겨 앞면은 완전히 열린 오픈 프레임 — 은신 물고기를 가리지 않는다 */
  for (let i = 0; i < ribX.length; i++) cArc(acc, 1.02 - (i === 0 || i === 4 ? 0.12 : 0), 0.1, 12, ribX[i], -0.46, 0, 0, Math.PI / 2, 0, i % 2 ? W2 : W1, Math.PI * 0.55);
  /* 뒤쪽 선체 판자 3줄 (카메라 반대쪽 z=-0.86) */
  cBox(acc, 4.5, 0.3, 0.1, 0, -0.22, -0.86, -0.12, 0, 0, W2);
  cBox(acc, 4.2, 0.3, 0.1, 0, 0.08, -0.95, 0.06, 0, 0.01, W1);
  cBox(acc, 3.6, 0.28, 0.1, 0.15, 0.36, -0.86, 0.28, 0, -0.02, W4);
  /* v116: 앞쪽 판자 2장은 물고기 평면 뒤(z_local ≤ 0.14)로 물려 입구를 완전히 열어 둔다(수영 중 몸을 가리지 않게) */
  cBox(acc, 1.25, 0.26, 0.09, -1.45, 0.16, 0.14, 0, 0.15, 0.24, W4);
  cBox(acc, 1.05, 0.24, 0.09, 1.55, 0.05, 0.12, 0, -0.18, -0.3, W2);
  /* 갑판 일부 · 뱃머리 · 고물 (깊이 축소 — 앞면이 물고기 평면을 넘지 않게) */
  cBox(acc, 2.3, 0.12, 0.62, -0.55, 0.58, -0.16, 0, 0.05, 0.07, W1);
  cBox(acc, 0.24, 1.45, 0.8, -2.45, 0.02, -0.05, 0, 0, 0.42, W3);
  cBox(acc, 0.24, 1.55, 0.8, 2.45, 0.06, -0.05, 0, 0, -0.38, W2);
  /* 부러진 돛대 + 찢어진 돛 */
  cCyl(acc, 0.09, 0.14, 2.8, 7, 0.95, 0.85, 0.18, 0.18, 0, 1.12, W2);
  cCyl(acc, 0.13, 0.17, 0.95, 7, -1.25, 0.42, -0.12, 0.06, 0, -0.22, W3);
  cBox(acc, 1.25, 0.85, 0.05, -0.72, 0.98, -0.32, 0, 0.25, -0.38, SAIL);
  cBox(acc, 0.62, 0.42, 0.05, -0.15, 0.66, -0.36, 0, 0.3, -0.55, SAIL);
  /* 선창 구멍(어두운 입구) + 테두리 */
  cBox(acc, 1.0, 0.6, 0.08, 0.15, 0.02, -0.8, 0, 0, 0, DARK);
  cBox(acc, 1.2, 0.1, 0.12, 0.15, 0.35, -0.78, 0, 0, 0, W4);
  cBox(acc, 1.2, 0.1, 0.12, 0.15, -0.31, -0.78, 0, 0, 0, W4);
  /* 이끼 조각 · 부서진 판자 */
  cBox(acc, 0.7, 0.12, 0.5, -1.4, 0.56, -0.3, 0.3, 0.5, 0.1, MOSS);
  cBox(acc, 0.5, 0.1, 0.4, 1.35, 0.46, -0.45, -0.2, 0.3, -0.1, MOSS);
  cBox(acc, 1.1, 0.16, 0.42, 2.05, -0.98, 0.55, 0.15, 0.4, -0.2, W4);
}
function buildPlankGeo(acc, gap){
  const W1 = 0x8a5a33, W2 = 0x6b4326, W3 = 0x4a2e1a, W4 = 0x9c6b3f, SAND = 0xcbb27c;
  /* v116(#58484): 둔덕 낮춤 · 앞면 판자/통나무를 물고기 평면 뒤·아래로 물려 오픈 프레임(위 지붕 + 뒤 판자)으로 */
  buildMound(acc, 0.8, 1.35, gap, -0.85, SAND);
  /* 걸쳐진 판자 5장 + 통나무 — 아래/사이 공간이 작은 물고기 은신처 */
  cBox(acc, 2.5, 0.16, 0.62, -0.1, 0.52, -0.12, 0.04, 0.08, 0.22, W1);
  cBox(acc, 2.3, 0.15, 0.55, 0.22, 0.16, -0.12, -0.08, -0.15, -0.16, W4); /* v116: 앞쪽 큰 판자를 물고기 평면 뒤로 */
  cBox(acc, 2.05, 0.14, 0.5, -0.35, 0.24, -0.42, 0.1, 0.2, 0.5, W2);
  cBox(acc, 1.7, 0.13, 0.44, 0.55, 0.72, 0.06, -0.06, 0.3, -0.42, W2);
  cBox(acc, 1.4, 0.12, 0.4, -0.75, 0.74, 0.2, 0.12, -0.2, 0.62, W4);
  cPart(acc, new THREE.CylinderGeometry(0.16, 0.19, 2.35, 8), [0.15, -0.5, 0.1], [0.1, 0.05, Math.PI / 2], [1, 1, 1], W3);
  cCyl(acc, 0.11, 0.13, 0.95, 6, -0.95, 0.12, 0.1, 0, 0, -0.2, W3);
  cCyl(acc, 0.11, 0.13, 0.95, 6, 0.95, 0.12, -0.28, 0, 0, 0.16, W3);
}
function buildCrateGeo(acc, gap){
  const W1 = 0x8a5a33, W2 = 0x6b4326, W3 = 0x4a2e1a, W4 = 0x9c6b3f, SAND = 0xcbb27c;
  /* v116(#58484): 둔덕 낮춤 · 앞으로 튀어나온 벽/파편을 뒤로 물려 오픈 프레임 상자(뒤·양옆·지붕만) */
  buildMound(acc, 0.78, 1.3, gap, -0.9, SAND);
  /* 부서진 나무 상자 껍데기 — 앞쪽이 열려 있어 들어가 숨는다 */
  cBox(acc, 1.5, 0.13, 0.8, 0, -0.22, -0.1, 0, 0, 0, W2); /* v116: 바닥판 깊이 축소 — 앞면 열어둠 */
  cBox(acc, 1.5, 0.95, 0.1, 0, 0.3, -0.5, 0, 0, 0, W1);
  cBox(acc, 0.1, 0.95, 0.85, -0.71, 0.3, -0.12, 0, 0, 0, W4);
  cBox(acc, 0.1, 0.72, 0.5, 0.71, 0.42, -0.26, 0, 0, 0, W2);
  cBox(acc, 0.1, 0.72, 0.3, 0.71, 0.42, 0.16, 0, 0, 0, W2);
  cBox(acc, 1.72, 0.13, 1.24, 0.04, 0.86, -0.1, 0.04, 0.04, 0.1, W4);
  cBox(acc, 0.14, 0.9, 0.14, -0.66, 0.3, 0.22, 0, 0, 0.05, W3);
  cBox(acc, 0.16, 0.16, 1.06, -0.62, 0.76, 0, 0, 0, 0, W3);
  cBox(acc, 0.62, 0.6, 0.62, 1.1, -0.25, -0.12, 0, 0.4, 0.05, W1);
  cBox(acc, 0.68, 0.07, 0.1, 1.1, -0.05, -0.12, 0, 0.4, 0.05, W3);
  cBox(acc, 1.1, 0.12, 0.38, -0.3, 0.14, -0.05, 0.2, 0.2, 0.3, W4);
}
/* v135(#43834·#43836): 공중에 뜨던 나무 상자/판자·거대 베이지 둔덕(원기둥 벽) 메시 전면 삭제!
   은신처 58곳은 게임플레이 데이터(AQ_COVERS 원)만 유지하고, 눈에 보이는 것은 해저 바닥(BED_Y)에 바로 붙은
   '낮고 예쁜 산호·해초 클러스터'로 교체 — 시야 100% 개방 · 바닥에 제대로 착지(공중 부양 0) · 물고기 평면 뒤(z≤-0.3) */
const AQ_LOW_CORAL = {
  wreck: ['coral_fan', 'coral_branch', 'coral_table', 'coral_tube', 'seagrass', 'anemone'],
  plank: ['coral_branch', 'coral_soft', 'seagrass', 'anemone', 'coral_tube'],
  crate: ['coral_brain', 'coral_tube', 'seagrass', 'urchins', 'coral_soft']
};
function buildCovers(scene, covs, trackGeo, trackMat, addReefQ){
  if (!covs || !covs.length || !THREE || !scene) return 0;
  let n = 0;
  for (let ci = 0; ci < covs.length; ci++) {
    const c = covs[ci]; const wx = W2X(c.x), wy = W2Y(c.y);
    if (c.kind === 'arch') {
      /* 산호 아치 — 기존 golly_reef/reef_arch(바닥 기준) 통로 안쪽이 은신 구역 · v116: z -0.42→-0.72 (물고기 평면 뒤로) */
      const sc = Math.max(1.25, (c.r / 100) * 1.05);
      addReefQ('reef_arch', wx, BED_Y, -0.72, sc, { ry: c.ry || 0 }); n++;
      continue;
    }
    if (c.kind === 'kelp') {
      /* 해초 수풀 — v135: 너무 큰 다시마(2.2~2.8)를 낮춰(1.35~1.7) 시야 개방 — 해저 바닥에 바로 붙어 자란다 */
      for (let k = 0; k < 2; k++) {
        const a = k * 3.1416 + ci * 0.4; const rr = k === 0 ? 0.12 : 0.55;
        addReefQ('kelp', wx + Math.cos(a) * rr, BED_Y, -0.78 + (k % 2) * 0.34, 1.38 + (k % 2) * 0.3, { sway: 0.045, ry: a * 1.7, ph: k * 0.9 + ci });
      }
      for (let k = 0; k < 2; k++) { const a = k * 3.1416 + 0.6; addReefQ('seagrass', wx + Math.cos(a) * 0.62, BED_Y, -0.4 + (k % 2) * 0.22, 1.55 + (k % 2) * 0.35, { ry: a }); }
      n++; continue;
    }
    /* wreck · plank · crate — 절차적 나무/둔덕 메시 없이, 같은 은신 구역 자리(해저 바닥)에 낮은 산호·해초 클러스터 */
    const mix = AQ_LOW_CORAL[c.kind] || AQ_LOW_CORAL.crate;
    const big = c.kind === 'wreck' ? 1.28 : 1.0;
    const cnt = c.kind === 'wreck' ? 6 : 4;
    for (let k = 0; k < cnt; k++) {
      const nm = mix[k % mix.length];
      const ang = (k / cnt) * 6.2831853 + ci * 1.31 + k * 0.7;
      const rr = (0.18 + ((k * 37 + ci * 17) % 5) * 0.11) * Math.min(1.6, (c.r / 130));
      const sc = (0.82 + ((k * 29 + ci * 7) % 4) * 0.13) * big * (nm === 'seagrass' ? 1.15 : nm === 'coral_table' ? 0.8 : 1);
      const z = -0.34 - (k % 3) * 0.17;
      addReefQ(nm, wx + Math.cos(ang) * rr, BED_Y, z, sc, { ry: ang * 1.9 });
    }
    n++;
  }
  return n;
}

/* v116(Audit2 #4): G.rivals.length 가 줄어들면(방 친구 입장→aqSyncBots 봇 솎아냄 · 난입 퇴장) 꼬리 rivalEnts 의
   유령 메시·붉은 오라를 완전히 제거하고 배열을 줄인다 */
function pruneRivalEnts(n){
  if (!A3.rivalEnts) { A3.rivalEnts = []; return 0; }
  let removed = 0;
  for (let i = n; i < A3.rivalEnts.length; i++) {
    const rec = A3.rivalEnts[i]; A3.rivalEnts[i] = null;
    if (!rec) continue;
    try { if (rec.aura) { try { if (rec.aura.parent) rec.aura.parent.remove(rec.aura); } catch (e1) {} try { if (rec.aura.material) rec.aura.material.dispose(); } catch (e2) {} } } catch (e) {}
    try { disposeEnt(rec.ent); } catch (e) {}
    removed++;
  }
  if (A3.rivalEnts.length > n) A3.rivalEnts.length = n;
  return removed;
}
/* v116(Audit2 #1): 친구 물고기 관계 링 — v115 에서 buildScene 로컬 trackMat 을 참조해 ReferenceError(링 미표시)가 났다.
   세션 재질 배열(A3.sessionMats)에 직접 등록해 stop() 때 dispose 된다 */
function mkFriendRing(scene, wx, wy){
  const ringGeo = new THREE.RingGeometry(0.62, 0.7, 28); A3.sessionGeo.push(ringGeo);
  const rm = new THREE.MeshBasicMaterial({ color: 0x2ce574, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, fog: false });
  A3.sessionMats.push(rm);
  const ring = new THREE.Mesh(ringGeo, rm); ring.position.set(wx, wy, 0.3); if (scene) scene.add(ring);
  return ring;
}
/* ================================================================ 3-d) v148(#65816): 방패 거품 3D 보호막 돔
   평면 2D 링 금지 — 입체 구체(THREE.SphereGeometry) 유리 돔: 시안(#4FF3FF) 프레넬 림 + 회전 빛줄기 + 미세 펄스.
   G.shieldN > 0 인 동안만 표시하고, 0 이 되는 순간(깨짐·종료) 즉시 숨기고 짧은 파편 버스트 */
function shieldShaderMat(){
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uPulse: { value: 1 }, uCol: { value: new THREE.Color(0x4FF3FF) } },
    vertexShader: [
      'varying vec3 vN; varying vec3 vV; varying vec3 vP;',
      'void main(){',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  vN = normalize(normalMatrix * normal);',
      '  vV = normalize(-mv.xyz);',
      '  vP = normalize(position);',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uT; uniform float uPulse; uniform vec3 uCol;',
      'varying vec3 vN; varying vec3 vV; varying vec3 vP;',
      'void main(){',
      '  vec3 N = normalize(vN); vec3 V = normalize(vV);',
      '  float ndv = abs(dot(N, V));',
      '  float rim = pow(1.0 - ndv, 2.0);',
      '  float ang = atan(vP.z, vP.x) + uT * 1.6;',
      '  float band = pow(max(0.0, cos(ang * 2.0)), 14.0) * (0.35 + 0.65 * smoothstep(-0.7, 0.8, vP.y));',
      '  float shine = pow(max(0.0, dot(N, normalize(vec3(0.45, 0.75, 0.5)))), 18.0);',
      '  float a = (rim * 0.80 + band * 0.42 + shine * 0.36 + 0.04) * uPulse * 0.55;',
      '  gl_FragColor = vec4(uCol * (0.26 + rim * 0.58 + band * 0.42 + shine * 0.30), clamp(a, 0.0, 0.55));',
      '}'
    ].join('\n'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false
  });
}
function ensureShieldDome(){
  if (A3.shieldDome && A3.shieldDome.mesh && A3.shieldDome.mesh.parent === A3.scene) return A3.shieldDome;
  if (!A3.scene || !THREE) return null;
  try {
    const geo = new THREE.SphereGeometry(1, 28, 18); A3.sessionGeo.push(geo);
    const mat = shieldShaderMat(); A3.sessionMats.push(mat);
    const mesh = new THREE.Mesh(geo, mat); mesh.visible = false; mesh.renderOrder = 6; mesh.frustumCulled = false; mesh.name = 'shieldDome';
    /* 밝은 테두리 림 — 살짝 큰 뒷면 구체(Additive)가 돔 가장자리를 또렷하게 살린다 */
    const rimMat = new THREE.MeshBasicMaterial({ color: 0xB8FBFF, transparent: true, opacity: 0.10, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false });
    A3.sessionMats.push(rimMat);
    const rim = new THREE.Mesh(geo, rimMat); rim.scale.setScalar(1.045); mesh.add(rim);
    A3.scene.add(mesh);
    A3.shieldDome = { mesh: mesh, mat: mat, rim: rim, rimMat: rimMat };
    A3.shieldOn = false;
  } catch (e) { A3.shieldDome = null; }
  return A3.shieldDome;
}
function aq3dShardBurstSetup(){
  A3.shieldShards = [];
  try {
    for (let i = 0; i < 12; i++) {
      /* v165: 방패 파편 빌보드 → 3D 팔각 결정 조각 메시(공유 지오메트리 + 조각별 own 재질 — 명도·투명도 애니메이션 유지) */
      const m = aq3dMat(0x7FF6FF, 0);
      A3.sessionMats.push(m);
      const sp = new THREE.Mesh(aq3dGeo('shard'), m); sp.visible = false; sp.renderOrder = 7; A3.scene.add(sp);
      A3.shieldShards.push({ sp: sp, vx: 0, vy: 0, t: 0, dur: 0.5, on: false });
    }
  } catch (e) {}
  return A3.shieldShards;
}
function ensureShieldShards(){
  if (A3.shieldShards && A3.shieldShards.length) return A3.shieldShards;
  return aq3dShardBurstSetup();
}
function shieldBurst(wx, wy, R){
  const list = ensureShieldShards(); if (!list) return 0;
  for (let i = 0; i < list.length; i++) {
    const s = list[i]; const a = (i / list.length) * Math.PI * 2 + (i % 3) * 0.21;
    const rr = R * (0.72 + 0.10 * (i % 4));
    s.sp.position.set(wx + Math.cos(a) * rr * 0.85, wy + Math.sin(a) * rr * 0.85, 0.28);
    s.vx = Math.cos(a) * (0.9 + 0.35 * (i % 3)); s.vy = Math.sin(a) * (0.9 + 0.35 * (i % 3)) + 0.25;
    s.t = 0; s.dur = 0.42 + 0.06 * (i % 4); s.on = true; s.sp.visible = true;
    s.sp.scale.setScalar(Math.max(0.10, R * (0.34 + 0.08 * (i % 3))));
    s.sp.material.opacity = 0.95; s.sp.material.color.setHex(i % 3 ? 0x7FF6FF : 0xD6FDFF);
  }
  return list.length;
}
function updateShieldEffects(wx, wy, R, on, dt, t){
  const was = !!A3.shieldOn;
  const d = on ? ensureShieldDome() : A3.shieldDome;
  if (on) {
    if (d) {
      d.mesh.visible = true;
      d.mesh.position.set(wx, wy, 0.16);
      d.mesh.scale.setScalar(R * (1 + 0.035 * Math.sin(t * 4.2)));
      d.mat.uniforms.uT.value = t; d.mat.uniforms.uPulse.value = 0.86 + 0.14 * Math.sin(t * 4.6);
      d.rim.rotation.y = t * 1.25; d.rim.rotation.z = t * 0.6;
      d.rimMat.opacity = 0.07 + 0.05 * Math.sin(t * 5.2);
    }
  } else if (d && d.mesh.visible) {
    d.mesh.visible = false;
    if (was) shieldBurst(wx, wy, R);
  }
  A3.shieldOn = on;
  const list = A3.shieldShards || [];
  for (let i = 0; i < list.length; i++) {
    const s = list[i]; if (!s.on) continue;
    s.t += dt; const u = s.t / s.dur;
    if (u >= 1) { s.on = false; if (s.sp.visible) s.sp.visible = false; continue; }
    s.sp.position.x += s.vx * dt; s.sp.position.y += s.vy * dt - 0.6 * dt * u;
    s.sp.material.opacity = (1 - u) * (1 - u) * 0.95;
    s.sp.scale.setScalar(Math.max(0.04, s.sp.scale.x * (1 - 0.55 * dt)));
  }
}

/* v153 병렬6: 모바일 GPU 병목 패치 헬퍼 — js/petland-v153-perf-fixes.js(window.CPL.PERF_FIXES)가 있으면 위임, 없으면 안전 폴백 */
function _perfFixes(){ try { return (window.CPL && window.CPL.PERF_FIXES) || null; } catch (e) { return null; } }
function _aquaIsMobile(){ try { const pf = _perfFixes(); if (pf && typeof pf.isMobileDevice === 'function') return !!pf.isMobileDevice(W); } catch (e) {} return !!(W && W.isMobile); }
/* v183 병렬 1: 모바일 아쿠아 부하 상한 — 실기기 44717 5fps(목표 dc ≤120 · tri ≤100k · sm ≤35).
   정적 산호·해초는 InstancedMesh 1콜이지만 인스턴스 수만큼 삼각형이 곱해진다(실측 GLB: reef_arch 6.6k · reef_rock 4.4k · anemone 2.4k · 물고기 평균 1.3k).
   → 모바일은 종별 인스턴스 상한으로 삼각형을 줄이고, 화면에 남는 밀도는 유지한다. 데스크톱은 상한 0 = 기존 그대로. */
const AQ183_MOBILE_REEF_CAP = { reef_arch: 1, reef_rock: 1, wreck_chest: 1, column_sunken: 1, column_fallen: 1, giant_clam: 1, anemone: 1, coral_brain: 1, coral_fan: 1, coral_branch: 1, coral_tube: 1, coral_soft: 1, coral_table: 1, urchins: 1, sponge_barrel: 1, amphora: 1, seagrass: 2, kelp: 2, light_rays: 2, bubble_stream: 1 };
const AQ183_MOBILE_FOOD_MAX = 12;   /* 모바일 화면 안 일반 먹이(InstancedMesh) 총 상한 — 종별 1마리 */
const AQ183_MOBILE_SCHOOL_MAX = 4;  /* 모바일 군집 물고기 인스턴스 총 상한 */
const AQ183_MOBILE_CRIT_CAP = 2;    /* 모바일 원경 크리처 종별 인스턴스 상한 */
/* v185: 화질 등급별 모바일 상한 — 절약(low)=v183 초경량 · 자동/보통=중간 복원 · 높음(high)=상한 0(전체 밀도)
   #73365 "그래픽 높음인데 왜 낮음으로 보이지" — 사용자가 고른 높음을 모바일 강제 상한이 무시하지 않게 분리 */
function _aqGfxProfile(){
  try {
    var m = W && W.qualityMode;
    if (m === 'high') return 'high';
    if (m === 'low' || m === 'ultra') return 'low';
    if (m === 'auto' || m === 'mid') return 'std';
    if (W && (W.quality === 'low' || W.quality === 'ultra')) return 'low';
  } catch (e) {}
  return 'std';
}
function _aqMobLevel(){ try { if (!_aquaIsMobile()) return 0; var p = _aqGfxProfile(); return p === 'high' ? 0 : (p === 'low' ? 1 : 2); } catch (e) { return 0; } }
function _aqMob183(){ return _aqMobLevel() >= 1; }
function _aqLow183(){ return _aqMobLevel() === 1; }
function _aqReefCap183(name){ const lvl = _aqMobLevel(); if (lvl === 0) return 0; const c = AQ183_MOBILE_REEF_CAP[name]; const base = c != null ? c : 2; return lvl === 1 ? base : base * 2; }
function _aqCritCap183(){ const lvl = _aqMobLevel(); return lvl === 0 ? 0 : (lvl === 1 ? AQ183_MOBILE_CRIT_CAP : 3); }
function _aqSchoolCap183(){ const lvl = _aqMobLevel(); return lvl === 0 ? 0 : (lvl === 1 ? AQ183_MOBILE_SCHOOL_MAX : 8); }
function _aqFoodPer183(){ const lvl = _aqMobLevel(); return lvl === 0 ? 0 : (lvl === 1 ? 1 : 2); }
function _aqFoodMax183(){ const lvl = _aqMobLevel(); return lvl === 1 ? AQ183_MOBILE_FOOD_MAX : 24; }
/* v170(#44553·#44555): 사용자 화질 설정이 '고화질(high)'이면 아쿠아도 최대 Math.min(devicePixelRatio || 1, 2) 까지 선명하게 그린다.
   PERF_FIXES 의 모바일 DPR 1.75 캡이 '최고화질' 선택보다 우선해 픽셀 계단이 생기던 문제. 그 외 등급(mid·low·ultra·auto)은 기존 캡 유지 */
function _aquaHighQuality(){
  try {
    var mode = (W && W.qualityMode) || null; var tier = null;
    try { var ls = window.CPL_LOWSPEC; if (ls && typeof ls.status === 'function') { var st = ls.status(); tier = st && st.tier; if (!mode) mode = st && st.mode; } } catch (e0) {}
    if (mode === 'high') return true;
    if ((!mode || mode === 'auto') && tier === 'high') return true;
  } catch (e) {}
  return false;
}
/* v171(#71092·#71098 "그리고 느려 느려" · "끊어져 게임이"): 고화질이라도 DPR 2.0(픽셀 4배)까지 올리면
   갤럭시에서 프레임이 끊긴다 → 고화질 기본 상한 1.5 · 중간 1.25 · 저사양 1.0 으로 안정화.
   (v170(#44553) 이 고화질에 DPR 2× 를 열어주면서 픽셀 부하가 78% 늘어난 것이 원인) */
function _aquaDprQualityCap(baseDpr){
  try {
    var b = +baseDpr || 1; var mode = (W && W.qualityMode) || null; var tier = null;
    try { var ls = window.CPL_LOWSPEC; if (ls && typeof ls.status === 'function') { var st = ls.status(); tier = st && st.tier; if (!mode) mode = st && st.mode; } } catch (e0) {}
    /* v185: 절약 1.0 · 자동/보통 1.5 · 높음 min(devicePixelRatio, 2.0) */
    var _p185 = _aqGfxProfile();
    if (_p185 === 'low') return Math.min(b, 1.0);
    if (_p185 === 'high') { var dev = Math.min((+window.devicePixelRatio || 1), 2); return Math.min(Math.max(b, Math.min(dev, 2.0)), 2.0); }
    return Math.min(b, 1.5);
  } catch (e) { return Math.min(+baseDpr || 1, 1.5); }
}

/* v175 병렬5: 아쿠아 3D 저사양 판정 — low/ultra 등급 또는 지속 저FPS(lowFps) 는 그림자 OFF
   v179: 모바일은 항상 true — 아쿠아는 모바일 그림자 패스 0회(밝은 수조 톤 대비로 가독성 유지, 그림자 맵 렌더·샘플링 제거) */
function _aquaLowTier(){
  try {
    /* v185: 높음 등급은 모바일에서도 8Hz 스로틀 실시간 그림자 허용 · 자동/절약은 OFF 유지 */
    if (_aquaIsMobile() && _aqGfxProfile() !== 'high') return true;
    if (W && W.__v183AquaShadowOff === true && _aqGfxProfile() !== 'high') return true;
    if (W && (W.quality === 'low' || W.quality === 'ultra' || W.lowFps === true)) return true;
    var ls = window.CPL_LOWSPEC; if (ls && typeof ls.status === 'function') { var st = ls.status(); if (st && (st.tier === 'low' || st.tier === 'ultra')) return true; }
  } catch (e) {}
  return false;
}
/* v179 병렬3: 뷰포트·DPR·캔버스 CSS 단일 기준 */
function _aqVpW(){ try { return Math.max(1, window.innerWidth || 390); } catch (e) { return 390; } }
function _aqVpH(){ try { const vv = window.visualViewport; if (vv && vv.height > 1) return vv.height; } catch (e) {} return Math.max(1, window.innerHeight || 844); }
/* 3D 캔버스 CSS 박스를 2D 오버레이(aqFit: 100vw × visualViewport px)와 같은 픽셀 박스로 고정 — Android Chrome 주소창이 보일 때
   100vh 가 실제 뷰포트보다 커 3D 화면이 세로로 늘어나고 2D 라벨과 어긋나던 ‘그래픽 깨짐’ 원인 제거 */
function _aqSyncCanvasCss(cv, Wp, Hp){ try { cv.style.setProperty('width', Wp + 'px', 'important'); cv.style.setProperty('height', Hp + 'px', 'important'); cv.style.setProperty('max-width', 'none', 'important'); cv.style.setProperty('max-height', 'none', 'important'); cv.style.aspectRatio = 'auto'; } catch (e) {} }
/* v179 DPR: 모바일 = clamp(devicePixelRatio, 1.25, 1.75) · 적응형 dprMul(0.5~1)을 곱하되 하한 1.25 유지(0.9 DPR 계단현상 방지) */
function _aquaDprV179(mob, baseDpr, dprMul){
  /* v185: 1.0 고정 폐지 — 등급별 DPR(절약 1.0 · 자동/보통 min(dpr,1.5)→저프레임 1.25 · 높음 min(dpr,2.0)→저프레임 1.5) */
  const dev = Math.max(1, +window.devicePixelRatio || 1);
  const m = dprMul == null ? 1 : Math.max(0.5, Math.min(1, +dprMul || 1));
  if (mob) {
    const _p185 = _aqGfxProfile();
    if (_p185 === 'low') return 1.0;
    const _cap185 = _p185 === 'high' ? 2.0 : 1.5;
    const _floor185 = _p185 === 'high' ? 1.5 : 1.25;
    const hi = Math.max(_floor185, Math.min(_cap185, dev));
    return Math.max(_floor185, Math.min(_cap185, hi * m));
  }
  const b = +baseDpr || 1; const d0 = Math.max(Math.min(0.9, b), b * m);
  try { if (_aquaHighQuality()) return Math.max(b * 0.62, d0); } catch (e) {}
  return d0;
}

/* ================================================================ v168(44391): 로블록스 Fish Eat Fish 감성 — 거대 유리 수조 디오라마
   밝은 아쿠아리움 대기실/창문 배경 + 유리 수조 프레임·천장 조명 + 공중 부유 바위섬 3종 + 노란 잠수함 + 침몰선 + 선명한 미역/산호/불가사리.
   전부 로우폴리 병합 Mesh + InstancedMesh(드로우콜 소수) — Sprite 0 · Sakuga 0 · NormalBlending(화이트아웃 0). */
function mkTankLobbyTex(){
  /* v170(#44551·#44565): 하얗게 날아가던 대기실 창문·천장 조명·카운터 배경 → 끊김 없는 수중 에메랄드/하늘 블루 그라디언트.
     흰 띠·직사각형 경계 0 — 수조 위·중간 어디로 올라가도 같은 톤이 이어진다(배경판이 카메라 y 를 따라감). */
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#35a8cc'); g.addColorStop(0.30, '#43bcd9'); g.addColorStop(0.55, '#2f9ac4'); g.addColorStop(0.80, '#2383b1'); g.addColorStop(1, '#1b6f9f');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  /* 은은한 사선 빛줄기 4개 — 흰색이 아니라 옅은 하늘빛 하이라이트 */
  for (let i = 0; i < 4; i++) {
    const bx = 110 + i * 255; const lg = x.createLinearGradient(bx, 0, bx + 80, 512);
    lg.addColorStop(0, 'rgba(186,244,255,.22)'); lg.addColorStop(0.55, 'rgba(186,244,255,.07)'); lg.addColorStop(1, 'rgba(186,244,255,0)');
    x.fillStyle = lg; x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx + 62, 0); x.lineTo(bx + 176, 512); x.lineTo(bx + 66, 512); x.closePath(); x.fill();
  }
  /* 옅은 수중 입자 — 경계 없는 작은 점들(대비 낮게) */
  const rng = seedRng(44551);
  for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(210,250,255,' + (0.05 + rng() * 0.08).toFixed(3) + ')'; x.beginPath(); x.arc(rng() * 1024, rng() * 512, 1 + rng() * 2.4, 0, Math.PI * 2); x.fill(); }
  const tx = new THREE.CanvasTexture(c); try { tx.encoding = THREE.sRGBEncoding; } catch (e) {} return tx;
}
function seedRng(sd){ let s = sd || 1; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
function buildIslandGeo(variant){
  const acc = { pos: [], nor: [], col: [], idx: [] };
  const ROCK = 0x4f7ea6, ROCKD = 0x3a6186, ROCKL = 0x7aabd0, CORAL1 = 0xff6f9c, CORAL2 = 0xff9a4d, CORAL3 = 0xff4d5a, KELP1 = 0x2ecf5a, KELP2 = 0x63e36e;
  const v = ((variant | 0) % 3 + 3) % 3;
  /* 바위섬 본체 — 납작한 윗면 + 아래로 좁아지는 로우폴리 바위 + dangling 조각 */
  cPart(acc, new THREE.CylinderGeometry(1.25, 0.78, 0.62, 7, 1), [0, 0, 0], [0, v * 0.4, 0], [1, 1, 1], ROCK);
  cPart(acc, new THREE.CylinderGeometry(1.12, 1.0, 0.18, 7, 1), [0, 0.36, 0], [0, v * 0.4, 0], [1, 1, 1], ROCKL);
  cPart(acc, new THREE.ConeGeometry(0.72, 0.95, 6, 1), [0.12, -0.72, -0.05], [Math.PI, 0.3, 0], [1, 1, 1], ROCKD);
  cPart(acc, new THREE.ConeGeometry(0.34, 0.6, 5, 1), [-0.62, -0.52, 0.12], [Math.PI, 0.2, 0.1], [1, 1, 1], ROCKD);
  cBox(acc, 0.42, 0.4, 0.5, 0.78, -0.18, -0.08, 0, 0.5, 0.2, ROCK);
  /* v183 병렬 1: 모바일은 섬 101개 × 313tri(31.6k) 를 104tri(~10.5k) 로 — 본체 + 산호 1개만 남긴다(개수·배치는 그대로) */
  if (_aqLow183()) { cCyl(acc, 0.1, 0.15, 0.46, 6, 0.34 - v * 0.16, 0.68, -0.02, 0, 0, -0.12, CORAL2); return accToMeshGeo(acc); } /* v185: 단순 섬은 절약 등급 전용 — 자동/높음은 산호 가득한 원본 지오 */
  /* 산호·해초·불가사리 포인트 (variant 별 배치) */
  cCyl(acc, 0.09, 0.13, 0.52, 6, -0.55 + v * 0.2, 0.72, 0.1, 0.1, 0, 0.15, CORAL1);
  cCyl(acc, 0.07, 0.11, 0.4, 6, -0.32 + v * 0.2, 0.66, 0.06, -0.1, 0, -0.2, CORAL1);
  cCyl(acc, 0.1, 0.15, 0.46, 6, 0.34 - v * 0.16, 0.68, -0.02, 0, 0, -0.12, CORAL2);
  cPart(acc, new THREE.SphereGeometry(0.17, 7, 5), [0.72, 0.56, 0.08], [0, 0, 0], [1, 0.9, 1], CORAL3);
  cCyl(acc, 0.02, 0.11, 0.95, 4, 0.06 + v * 0.12, 0.92, -0.14, 0, 0.4, 0.08, KELP1);
  cCyl(acc, 0.02, 0.1, 0.78, 4, -0.16 + v * 0.1, 0.84, -0.2, 0.05, 1.1, -0.12, KELP2);
  cCyl(acc, 0.02, 0.09, 1.05, 4, 0.86, 0.9, -0.18, 0, 2.0, 0.16, KELP2);
  { const shape = new THREE.Shape(); for (let q = 0; q < 10; q++) { const ang = Math.PI / 2 + q * Math.PI / 5; const rr = q % 2 ? 0.09 : 0.24; if (q === 0) shape.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr); else shape.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } shape.closePath(); const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }); cPart(acc, sg, [-0.7, 0.47, 0.55], [-1.2, 0, v * 0.8], [1, 1, 1], CORAL1); }
  return accToMeshGeo(acc);
}
function buildSubGeo(){
  const acc = { pos: [], nor: [], col: [], idx: [] };
  const Y = 0xffd21e, YD = 0xe0a800, GL = 0x7fe0ff, DK = 0x29507a;
  cPart(acc, new THREE.CylinderGeometry(0.62, 0.62, 1.9, 10, 1), [0, 0, 0], [0, 0, Math.PI / 2], [1, 1, 1], Y);
  cPart(acc, new THREE.SphereGeometry(0.62, 10, 8), [0.95, 0, 0], [0, 0, 0], [1.15, 1, 1], Y);
  cPart(acc, new THREE.CylinderGeometry(0.62, 0.4, 0.6, 10, 1), [-1.22, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 1], Y);
  cBox(acc, 0.62, 0.52, 0.54, 0.05, 0.74, 0, 0, 0, 0, Y);
  cCyl(acc, 0.05, 0.05, 0.42, 6, 0.16, 1.16, 0, 0, 0, 0, DK);
  cBox(acc, 0.16, 0.1, 0.36, 0.16, 1.36, 0, 0, 0, 0, Y);
  for (let i = 0; i < 3; i++) { cPart(acc, new THREE.CylinderGeometry(0.17, 0.17, 0.08, 8), [-0.5 + i * 0.5, 0.05, 0.6], [Math.PI / 2, 0, 0], [1, 1, 1], i === 1 ? GL : DK); cPart(acc, new THREE.CylinderGeometry(0.17, 0.17, 0.08, 8), [-0.5 + i * 0.5, 0.05, -0.6], [Math.PI / 2, 0, 0], [1, 1, 1], DK); }
  cBox(acc, 0.4, 0.14, 1.25, -0.95, -0.05, 0, 0, 0, 0, YD);
  cBox(acc, 0.12, 0.62, 0.8, -1.45, 0.36, 0, 0, 0, 0.2, YD);
  return accToMeshGeo(acc);
}
function buildShipGeo(){
  const acc = { pos: [], nor: [], col: [], idx: [] };
  const H1 = 0x7a4a26, H2 = 0x5c3418, DK = 0x3a2210, SAIL = 0xe9dcb8, MAST = 0x8a6238, M = 0x4f8f5a;
  cBox(acc, 3.6, 0.7, 1.05, 0, 0.15, 0, 0, 0, 0.04, H1);
  cBox(acc, 3.0, 0.34, 0.9, 0, 0.62, 0, 0, 0, 0, H2);
  cBox(acc, 1.5, 0.5, 1.1, 1.5, 0.42, 0, 0, 0, -0.32, H1);
  cBox(acc, 1.1, 0.6, 1.0, -1.6, 0.55, 0, 0, 0, 0.36, H2);
  cBox(acc, 0.7, 0.5, 0.8, -1.75, 1.05, 0, 0, 0, 0.1, H1);
  cCyl(acc, 0.07, 0.1, 2.4, 6, -0.3, 1.55, 0, 0, 0, 0.16, MAST);
  cBox(acc, 1.25, 0.8, 0.06, 0.1, 1.65, 0.06, 0.05, 0.2, -0.1, SAIL);
  cBox(acc, 0.7, 0.5, 0.06, -0.55, 1.15, 0.05, 0, 0.2, 0.3, SAIL);
  cBox(acc, 0.9, 0.3, 0.5, 1.7, 0.15, 0.1, 0.2, 0.4, -0.1, M);
  cBox(acc, 0.8, 1.1, 0.08, 0, -0.2, 0.53, 0, 0, 0, DK);
  cBox(acc, 3.7, 0.1, 1.12, 0, -0.22, 0, 0, 0, 0.04, H2);
  return accToMeshGeo(acc);
}
function buildStarfishGeo(){
  const shape = new THREE.Shape();
  for (let q = 0; q < 10; q++) { const ang = Math.PI / 2 + q * Math.PI / 5; const rr = q % 2 ? 0.16 : 0.46; if (q === 0) shape.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr); else shape.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.10, bevelEnabled: false });
  g.translate(0, 0, -0.05);
  return g;
}
function buildDiorama(scene, trackGeo, trackMat, track){
  const D = { islands: 0, subs: 0, ships: 0, stars: 0, kelps: 0, pillars: 0, lights: 0, back: null };
  const rng = seedRng(168168);
  const vcMat = trackMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.04 }));
  /* 1) 밝은 아쿠아리움 대기실 배경 (먼 벽) */
  try {
    const bd = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(420, 150)), trackMat(new THREE.MeshBasicMaterial({ map: track(mkTankLobbyTex()), color: 0xffffff, depthWrite: false, fog: false, toneMapped: false })));
    bd.position.set(0, 0, -13.5); bd.renderOrder = -19; scene.add(bd); D.back = bd;
  } catch (e) {}
  /* 2) 유리 수조 프레임 기둥 + 천장 조명 패널 (InstancedMesh) */
  try {
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
    const pilGeo = trackGeo(new THREE.BoxGeometry(0.8, 112, 0.45));
    const pilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xcdf4ff, transparent: true, opacity: 0.20, depthWrite: false, fog: false, toneMapped: false }));
    const NP = 21; const pil = new THREE.InstancedMesh(pilGeo, pilMat, NP); pil.frustumCulled = false; pil.renderOrder = -18;
    for (let i = 0; i < NP; i++) { _p.set(-90 + i * 9, (SURF_Y + BED_Y) / 2, -13.6); _s.set(1, 1, 1); _m.compose(_p, _q, _s); pil.setMatrixAt(i, _m); }
    pil.instanceMatrix.needsUpdate = true; scene.add(pil); D.pillars = NP;
    const lGeo = trackGeo(new THREE.BoxGeometry(9, 0.4, 3.2));
    const lMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xbdf2ff, transparent: true, opacity: 0.30, depthWrite: false, fog: false, toneMapped: false }));
    const NL = 48; const lights = new THREE.InstancedMesh(lGeo, lMat, NL); lights.frustumCulled = false; lights.renderOrder = -17;
    let li = 0;
    for (let ix = 0; ix < 16 && li < NL; ix++) for (let iz = 0; iz < 3 && li < NL; iz++) { _p.set(-84 + ix * 11.2, SURF_Y - 1.1, -11 + iz * 6.4); _s.set(1, 1, 1); _m.compose(_p, _q, _s); lights.setMatrixAt(li++, _m); }
    lights.count = li; lights.instanceMatrix.needsUpdate = true; scene.add(lights); D.lights = li;
  } catch (e) {}
  /* 3) 공중 부유 바위섬 3종 — 넓은 바다 전역에 InstancedMesh(3콜) */
  try {
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
    const islList = [];
    for (let v = 0; v < 3; v++) {
      const pts = [];
      for (let ix = 0; ix < 8; ix++) for (let iy = 0; iy < 4; iy++) {
        const x = -82 + ix * 23.5 + (rng() - 0.5) * 9 + (v - 1) * 3.1;
        const y = BED_Y + 8 + iy * 14.5 + (rng() - 0.5) * 5 + (v - 1) * 2.2;
        const z = -8.8 + rng() * 5.2;
        pts.push([x, y, z, 0.44 + rng() * 0.30, rng() * 6.28]);
      }
      /* 시작 화면(플레이어 9000,9610 → world 0,-46.1) 근처 보장 2개 */
      if (v === 0) { pts.push([-2.1, BED_Y + 9.6, -4.4, 0.62, 0.25]); pts.push([2.6, BED_Y + 4.4, -6.2, 0.50, -0.4]); }
      if (v === 1) { pts.push([1.3, BED_Y + 16.4, -6.4, 0.56, 0.7]); pts.push([-3.9, BED_Y + 13.2, -7.4, 0.52, 1.1]); }
      if (v === 2) { pts.push([4.9, BED_Y + 10.2, -7.8, 0.55, 0.4]); }
      const geo = trackGeo(buildIslandGeo(v));
      const im = new THREE.InstancedMesh(geo, vcMat, pts.length); im.frustumCulled = false;
      for (let i = 0; i < pts.length; i++) { const q = pts[i]; _p.set(q[0], q[1], q[2]); _e.set(0, q[4], 0); _q.setFromEuler(_e); _s.setScalar(q[3]); _m.compose(_p, _q, _s); im.setMatrixAt(i, _m); }
      im.instanceMatrix.needsUpdate = true; scene.add(im); D.islands += pts.length;
    }
  } catch (e) {}
  /* 4) 노란 잠수함 7척 + 5) 침몰선 8척 + 6) 불가사리 + 7) 선명한 미역 잎 */
  try {
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
    const subs = [[-3.1, BED_Y + 14.2, -5.4, 0.26, 0.14], [2.4, BED_Y + 28.5, -7.2, 0.30, -0.32], [-6.2, BED_Y + 37, -6.2, 0.27, 0.2], [6.2, BED_Y + 19, -6.8, 0.26, -0.15], [0.8, BED_Y + 50, -7.4, 0.31, 0.4], [-8.2, BED_Y + 46, -5.8, 0.25, 0.1], [9.0, BED_Y + 40, -7.0, 0.28, -0.2]];
    const subGeo = trackGeo(buildSubGeo());
    const subIM = new THREE.InstancedMesh(subGeo, vcMat, subs.length); subIM.frustumCulled = false;
    for (let i = 0; i < subs.length; i++) { const q = subs[i]; _p.set(q[0], q[1], q[2]); _e.set(0, q[4], 0.06); _q.setFromEuler(_e); _s.setScalar(q[3]); _m.compose(_p, _q, _s); subIM.setMatrixAt(i, _m); }
    subIM.instanceMatrix.needsUpdate = true; scene.add(subIM); D.subs = subs.length;

    const ships = [[-4.0, BED_Y + 2.6, -5.0, 0.30, 0.14], [3.6, BED_Y + 2.2, -6.2, 0.27, -0.3], [-16.5, BED_Y + 2.8, -6.0, 0.33, 0.4], [15.0, BED_Y + 2.4, -5.4, 0.31, -0.2], [-30, BED_Y + 3.0, -6.4, 0.34, 0.25], [28, BED_Y + 2.6, -5.8, 0.32, 0.5], [0.6, BED_Y + 2.2, -9.2, 0.34, -0.1], [-44, BED_Y + 2.8, -6.2, 0.32, -0.35]];
    const shipGeo = trackGeo(buildShipGeo());
    const shipIM = new THREE.InstancedMesh(shipGeo, vcMat, ships.length); shipIM.frustumCulled = false;
    for (let i = 0; i < ships.length; i++) { const q = ships[i]; _p.set(q[0], q[1], q[2]); _e.set(0.05, q[4], -0.08); _q.setFromEuler(_e); _s.setScalar(q[3]); _m.compose(_p, _q, _s); shipIM.setMatrixAt(i, _m); }
    shipIM.instanceMatrix.needsUpdate = true; scene.add(shipIM); D.ships = ships.length;

    const starCols = [0xff6f9c, 0xff9a4d, 0xff4d5a, 0xb48cff, 0xffd23a];
    const NS = 44; const starGeo = trackGeo(buildStarfishGeo());
    const starMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.02 }));
    const starIM = new THREE.InstancedMesh(starGeo, starMat, NS); starIM.frustumCulled = false;
    const _c = new THREE.Color();
    for (let i = 0; i < NS; i++) {
      const ix = i % 11, row = Math.floor(i / 11);
      const x = -48 + ix * 9.6 + (rng() - 0.5) * 5, z = -2.6 + row * 1.1 + rng() * 1.4, y = BED_Y + 0.22;
      _p.set(x, y, z); _e.set(-Math.PI / 2 + 0.15, 0, rng() * 6.28); _q.setFromEuler(_e); _s.setScalar(0.42 + rng() * 0.38); _m.compose(_p, _q, _s); starIM.setMatrixAt(i, _m);
      _c.setHex(starCols[i % starCols.length]); starIM.setColorAt(i, _c);
    }
    starIM.instanceMatrix.needsUpdate = true; if (starIM.instanceColor) starIM.instanceColor.needsUpdate = true; scene.add(starIM); D.stars = NS;

    const NK = 84; const kGeo = trackGeo(new THREE.ConeGeometry(0.085, 2.5, 4, 1)); kGeo.translate(0, 1.25, 0);
    const kMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.02 }));
    const kIM = new THREE.InstancedMesh(kGeo, kMat, NK); kIM.frustumCulled = false;
    const kCols = [0x2fd05c, 0x53dd6a, 0x1fb54b, 0x76e87c];
    for (let i = 0; i < NK; i++) {
      const ix = i % 14, row = Math.floor(i / 14);
      const x = -52 + ix * 8 + (rng() - 0.5) * 5.5, z = -5.2 + row * 0.9 + rng() * 0.7, y = BED_Y + 0.05;
      _p.set(x, y, z); _e.set((rng() - 0.5) * 0.24, rng() * 6.28, (rng() - 0.5) * 0.3); _q.setFromEuler(_e); const _ks = 0.55 + rng() * 0.55; _s.set(_ks, _ks * (0.9 + rng() * 0.4), _ks); _m.compose(_p, _q, _s); kIM.setMatrixAt(i, _m);
      _c.setHex(kCols[i % kCols.length]); kIM.setColorAt(i, _c);
    }
    kIM.instanceMatrix.needsUpdate = true; if (kIM.instanceColor) kIM.instanceColor.needsUpdate = true; scene.add(kIM); D.kelps = NK;
  } catch (e) {}
  return D;
}
function buildScene(G){
  const root = G.root;
  const stage = root.querySelector('.v96-stage') || root;
  const cv = document.createElement('canvas'); cv.className = 'v108-aq3d'; cv.setAttribute('aria-hidden', 'true');
  stage.insertBefore(cv, stage.firstChild);
  let renderer;
  const _isMob = _aquaIsMobile();
  const _aqOpts = (function(){ try { const pf = _perfFixes(); if (pf && typeof pf.aquaRendererOptions === 'function') { const o = pf.aquaRendererOptions(_isMob); return { antialias: !!o.antialias, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }; } } catch (e) {} return { antialias: !_isMob, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }; })();
  try {
    /* v153 병렬6: preserveDrawingBuffer true→false(아쿠아 캔버스 readback 0곳 검증) · 모바일 antialias 끔(MSAA 백버퍼 절감) */
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: _aqOpts.antialias, alpha: _aqOpts.alpha, powerPreference: _aqOpts.powerPreference, preserveDrawingBuffer: _aqOpts.preserveDrawingBuffer });
  } catch (e) { try { cv.parentNode && cv.parentNode.removeChild(cv); } catch (er) {} A3.failed = true; A3.reason = 'webgl'; A3.webglDead = true; return false; }
  if (!renderer || (renderer.getContext && renderer.getContext().isContextLost && renderer.getContext().isContextLost())) { try { cv.parentNode && cv.parentNode.removeChild(cv); } catch (er) {} A3.failed = true; A3.reason = 'webgl-lost'; return false; }
  const Wp = Math.max(320, _aqVpW()), Hp = Math.max(480, _aqVpH());
  const _dprBase = _aquaDprQualityCap(Math.min(W.dprCap || 2, window.devicePixelRatio || 1, 1700 / Math.max(Wp, Hp))); /* v90: 모바일 1.5 캡 → v153: 모바일 상한 1.75 · v170(#44555): 고화질 선택 시 DPR 2× 까지 */
  /* v179 병렬3: 모바일 clamp(devicePixelRatio, 1.25, 1.75) — 0.9 DPR 적응 하강으로 계단현상 나던 것을 하한 1.25 로 막는다 */
  const dpr = _aquaDprV179(_isMob, _dprBase, 1);
  renderer.setPixelRatio(dpr); renderer.setSize(Wp, Hp, false); _aqSyncCanvasCss(cv, Wp, Hp);
  A3._w = Wp; A3._h = Hp; A3._dpr = dpr;
  try { renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06; /* v66(#52295): 본게임 43338 ACES + 그림자 */ renderer.shadowMap.enabled = true; renderer.shadowMap.type = (function(){ try { const pf = _perfFixes(); if (pf && typeof pf.aquaShadowType === 'function') return pf.aquaShadowType(THREE, _isMob); } catch (e) {} return _isMob ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; })(); /* v153 병렬6: 모바일 PCFShadowMap */ } catch (e) {}
  /* v175 병렬5: 아쿠아3D 그림자 맵 60Hz 재렌더 차단 — 모바일은 autoUpdate=false + 8프레임(≈8Hz) 주기 needsUpdate, 저사양(low/ultra)은 OFF */
  try {
    const _sms0 = renderer.shadowMap;
    _sms0.autoUpdate = !_isMob;
    if (_isMob && _aquaLowTier()) _sms0.enabled = false;
    if (_isMob) _sms0.needsUpdate = true;
    A3._shMob = _isMob; A3._shF = 0; A3._shQ = undefined;
  } catch (e) {}
  A3.renderer = renderer; A3.canvas = cv;
  A3.perf.acc = 0; A3.perf.n = 0; A3.perf.ms = 16.7; A3.perf.dprMul = 1; A3.lastT = 0;
  A3.tier183 = 0; A3._t183 = { tier: 0, slowAcc: 0, fastAcc: 0 };
  const gen = A3.gen;
  /* v50(#48557): stop()의 forceContextLoss()가 다음 세션 시작 뒤 늦게 도착해 새 세션을 죽이던 버그 —
     이 캔버스/세대(gen)가 아직 현재 세션일 때만 처리한다 */
  try { const _cvGen = gen; cv.addEventListener('webglcontextlost', (e) => { try { e.preventDefault(); } catch (er) {} if (_cvGen !== A3.gen || cv !== A3.canvas) return; A3.ok = false; A3.failed = true; A3.reason = 'webgl-lost'; try { A3.root && A3.root.classList.remove('a3d-on'); } catch (er) {} }, false); } catch (e) {}

  /* 세션 시작 시 배열 초기화 (이전 세션 잔여물 0) */
  A3.rays = []; A3.caustics = []; A3.kelps = []; A3.bubblePool = []; A3.bubbleIM = null; A3.occluders = []; A3.hideSpots = []; A3.school = []; A3.sessionMats = [];
  A3.creatures = []; A3.bubbleCols = []; A3.pendingReef = {}; A3.rayMat = null;

  const scene = new THREE.Scene(); A3.scene = scene;
  /* v10.9(?v=40): 맑은 열대 바닷속 — 청록 수중 안개(깊이감) + 청록 배경 */
  scene.background = new THREE.Color(0x0d7fa6);
  scene.fog = new THREE.FogExp2(0x209acc, 0.022);
  /* 광량 합 ~1.0 — 과노출로 원색이 파스텔로 뜨지 않게 (팝 캔디 산호초 색 살리기) */
  /* ① 툰 명암 전용 조명 — 외곽선/림라이트 없음. 하늘광 + 위쪽 태양광만 (3단계 셀 명암이 또렷하게) */
  const hemi = new THREE.HemisphereLight(0xfff6ed, 0x82b4ef, 0.50); scene.add(hemi); A3.hemi = hemi;
  const sun = new THREE.DirectionalLight(0xfff3d6, 1.30); sun.position.set(4.5, 16, 10); sun.castShadow = true;
  try { const _sms = (function(){ try { const pf = _perfFixes(); if (pf && typeof pf.shadowMapSize === 'function') return pf.shadowMapSize(_isMob); } catch (e) {} return _isMob ? 512 : 1024; })(); /* v153 병렬6: 모바일 512 · 데스크톱 1024 */ sun.shadow.mapSize.set(_sms, _sms); sun.shadow.camera.left = -16; sun.shadow.camera.right = 16; sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -10; sun.shadow.camera.near = 1; sun.shadow.camera.far = 46; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; } catch (e) {}
  scene.add(sun); scene.add(sun.target); sun.target.position.set(0, -2, 0); try { sun.target.updateMatrixWorld(); } catch (e) {} A3.sun = sun;
  const cam = new THREE.PerspectiveCamera(38, Wp / Hp, 0.1, 140); A3.cam = cam; scene.add(cam);

  const XSC = AWW / 2600; /* v93(#55048): 기존 수조(2600) 레이아웃 좌표 → 넓은 바다(8400) 3.23× 확장 계수 */
  const track = (t2) => { A3.sessionTex.push(t2); return t2; };
  const trackGeo = (g2) => { A3.sessionGeo.push(g2); return g2; };
  const trackMat = (m2) => { A3.sessionMats.push(m2); return m2; };

  /* ---- 1) 수중 그라데이션 배경 (먼 배경판, fog 제외) ---- */
  const bdTex = track(mkBackdropTex());
  const backdrop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(560, 360)), trackMat(new THREE.MeshBasicMaterial({ map: bdTex, depthWrite: false, fog: false, toneMapped: false })));
  backdrop.position.set(0, 0, -15); backdrop.renderOrder = -20; scene.add(backdrop); A3.backdrop = backdrop;
  /* v50(#48547): 3D 수조 스커트 — 시야가 어디로 흔들려도 하늘·남색 빈 공간 대신 물빛만 보이게 감싸는 원통 벽 */
  try {
    const skMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x118ab4, side: THREE.BackSide, fog: false, depthWrite: false }));
    /* v111(#57334): 넓은 바다(±90 world · 카메라 z 최대 ~142)를 모두 감싸는 배경 원통 — 하늘·남색 빈 공간 0 */
    const skirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(240, 240, 220, 24, 1, true)), skMat);
    skirt.position.set(0, (SURF_Y + BED_Y) / 2, 0); skirt.renderOrder = -30; scene.add(skirt); A3.skirt = skirt;
  } catch (e) {}

  /* ---- 2) 반짝이는 수면 천장 (y = SURF_Y) — 위로 가면 물결치는 수면이 보인다 ---- */
  const surfTex = track(mkSurfaceTex()); surfTex.wrapS = surfTex.wrapT = THREE.RepeatWrapping; surfTex.repeat.set(38, 30);
  const surfGeo = trackGeo(new THREE.PlaneGeometry(480, 380, 40, 20));
  const surfMat = trackMat(new THREE.MeshBasicMaterial({ map: surfTex, color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }));
  const surf = new THREE.Mesh(surfGeo, surfMat); surf.rotation.x = -Math.PI / 2; surf.position.set(0, SURF_Y, 3); surf.renderOrder = 3; scene.add(surf); A3.surface = surf;
  A3.surfaceBase = new Float32Array(surfGeo.attributes.position.array);

  /* ---- 3) 햇빛 기둥 — GollyGames light_rays.glb (수면에서 내려꽂히는 사선 빛줄기 · additive) ---- */
  /* (아래 5) 배치에서 ray 옵션으로 생성) */

  const shaft = track(mkRayTex());
  const beamGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const beamMat = trackMat(new THREE.MeshBasicMaterial({
    map:shaft, transparent:true, depthWrite:false, opacity:0.07, blending:THREE.AdditiveBlending
  }));
  /* v179: 빛줄기 9개 개별 Mesh → InstancedMesh 1콜 */
  try {
    const _NB = 9; const bm9 = new THREE.InstancedMesh(beamGeo, beamMat, _NB); bm9.name = 'aquaBeams'; bm9.frustumCulled = false; bm9.renderOrder = 1;
    const _bm9 = new THREE.Matrix4(), _bq9 = new THREE.Quaternion(), _bp9 = new THREE.Vector3(), _bs9 = new THREE.Vector3(), _be9 = new THREE.Euler();
    const _bt = SURF_Y - 0.3, _bb = BED_Y + 0.6;
    for (let _ri = 0; _ri < _NB; _ri++) { /* v168: 밝은 유리 수조 — 빛줄기 9줄기로 줄이고 좁게 */
      const x = (-16 + _ri * 4 + (_ri % 3 - 1) * 0.5) * (AWW / 2600);
      /* v60(#51274): 수면(SURF_Y)·해저(BED_Y) 사이 전체에 빛줄기가 닿도록 높이 연동 */
      _bp9.set(x, (_bt + _bb) / 2, -3.2); _be9.set(0, 0, -0.32); _bq9.setFromEuler(_be9); _bs9.set((2.6 + Math.cos(x * 0.32)) * 0.62, _bt - _bb, 1);
      _bm9.compose(_bp9, _bq9, _bs9); bm9.setMatrixAt(_ri, _bm9);
    }
    bm9.instanceMatrix.needsUpdate = true; scene.add(bm9); A3.beamIM = bm9;
  } catch (eBm) {}
  A3.beamMat = beamMat;
  /* ---- 4) 해저 모래 바닥 (① 툰 명암 + 파스텔 피치빛 모래결) + 흔들리는 코스틱 물빛 ---- */
  const sandTex = track(mkSandTex()); sandTex.repeat.set(58, 46);
  const floorMat = trackMat(new THREE.MeshStandardMaterial({ map: sandTex, color: 0xffffff, roughness: 0.92, metalness: 0 }));
  // Fade the far edge into open water instead of a straight horizon.
  const sandGeo = trackGeo(new THREE.PlaneGeometry(480, 460, 1, 28));
  const points = sandGeo.attributes.position;
  const tint = new THREE.BufferAttribute(new Float32Array(points.count * 4), 4);
  for (let i=0; i<points.count; i++) {
    const fade = THREE.MathUtils.smoothstep(points.getY(i), 3, 14);
    tint.setXYZW(i, 1 - fade * 0.9, 1 - fade * 0.45, 1, 1 - fade);
  }
  sandGeo.setAttribute('color', tint);
  floorMat.vertexColors = true; floorMat.transparent = true; floorMat.depthWrite = false;
  const floor = new THREE.Mesh(sandGeo, floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, BED_Y - 0.02, 0); floor.receiveShadow = true; scene.add(floor); A3.floor = floor;
  const causTex = track(mkCausticTex());
  /* v179: 코스틱 15개(개별 재질·메시 = 15콜 + 15재질) → InstancedMesh 1콜 + 인스턴스 컬러 밝기(가산 합성 = opacity 등가) */
  try {
    const NC = 15;
    const cMat = trackMat(new THREE.MeshBasicMaterial({ map: causTex, color: 0xfffbe0, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
    const cim = new THREE.InstancedMesh(trackGeo(new THREE.PlaneGeometry(1, 1)), cMat, NC); cim.name = 'aquaCaustics'; cim.frustumCulled = false; cim.renderOrder = 1; cim.count = 0; cim.visible = false;
    const _c0 = new THREE.Color(0.2, 0.2, 0.2); for (let i = 0; i < NC; i++) cim.setColorAt(i, _c0);
    scene.add(cim); A3.causticIM = cim; A3.causticMat = cMat;
    A3.caustics.length = 0;
    for (let i = 0; i < NC; i++) A3.caustics.push({ i: i, ph: i * 1.7, bx: (i % 5 - 2) * 9.0 * XSC * 0.62, bz: (Math.floor(i / 5) - 1) * 5.2 - 0.6, s: (5.2 + (i % 3) * 1.4) * 1.7 });
  } catch (eCau) {}

  /* ---- 5) GollyGames LowPolyCoralReef 30종 — 3겹 패럴랙스 수조 (플레이 평면 z=0 은 비워 둔다!) ---- */
  const rng = (function(){ let sd = 7777; return () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; }; })();
  const addReef = (name, x, y, z, scale, opts) => addReefQ(name, x * XSC, y, z, scale, opts); /* v93(#55048): 산호·소품 x 좌표 3.23× 확장 */
  const GY = BED_Y;

  /* 5-A. 먼 배경 (z -10 ~ -7.4): 거대 아치·가라앉은 기둥·암초·긴 다시마 숲 — 안개에 부드럽게 잠김 */
  [
    ['reef_arch', -9.8, -9.4, 1.5, 0.15], ['reef_arch', 3.4, -9.6, 1.42, -0.2], ['reef_arch', 11.4, -9.0, 1.32, 0.4],
    ['column_sunken', -4.8, -8.5, 1.95, 0.3], ['column_sunken', 8.2, -8.9, 1.85, -0.6], ['column_sunken', -12.4, -8.2, 1.65, 0.8],
    ['reef_rock', -1.8, -9.0, 1.95, 0.6], ['reef_rock', 6.2, -9.2, 1.8, 2.1], ['reef_rock', -7.4, -8.4, 1.6, 1.2],
    ['wreck_chest', 1.6, -7.6, 1.6, 0.5], ['giant_clam', -6.2, -7.8, 1.6, 0.2], ['giant_clam', 6.8, -8.0, 1.5, -0.4]
  ].forEach(([nm, x, z, sc2, ry]) => addReef(nm, x, GY, z, sc2, { ry: ry }));
  const farMix = ['coral_fan', 'coral_branch', 'coral_table', 'coral_brain', 'coral_tube', 'coral_soft', 'anemone', 'sponge_barrel', 'seagrass', 'urchins'];
  /* v111(#57334): 바다 18000×10000 — 같은 화면 밀도를 유지하도록 먼 산호·다시마 수를 ~2배 보강 */
  for (let i = 0; i < 108; i++) { const nm = farMix[i % farMix.length]; const x = -12.6 + (i % 48) * 0.54 + (rng() - 0.5) * 0.5; const z = -8.9 + rng() * 1.9; addReef(nm, x, GY, z, 1.5 + rng() * 0.6, { ry: rng() * 6.28 }); }
  for (let i = 0; i < 52; i++) { const x = -12.6 + (i % 48) * 0.54 + (rng() - 0.5) * 0.36; const z = -9.3 + rng() * 1.6; const sc2 = 1.95 + rng() * 0.6; addReef('kelp', x, GY, z, sc2, { sway: 0.032, ry: rng() * 6.28, ph: i * 0.8 }); }

  /* 5-B. 중간 산호초 정원 (z -4.8 ~ -2.7): 아치·기둥·대합·보물상자·암포라·산호 6종 다채 */
  [
    ['reef_arch', -10.8, 0, -4.5, 1.3, 0.25], ['reef_arch', -1.6, 0, -4.1, 1.2, -0.15], ['reef_arch', 7.0, 0, -4.4, 1.28, 0.2], ['reef_arch', 12.6, 0, -3.7, 1.12, -0.3],
    ['reef_rock', -5.4, 0, -5.6, 2.1, 0.4], ['reef_rock', 3.9, 0, -5.8, 2.0, 1.3], ['reef_rock', -0.4, 0, -6.6, 2.15, 2.2], ['reef_rock', 8.4, 0, -6.4, 1.95, 0.9], ['reef_rock', -9.2, 0, -5.9, 1.9, 1.7],
    ['column_sunken', -7.8, 0, -3.6, 1.75, 0.5], ['column_sunken', 6.0, 0, -4.2, 1.65, -0.4], ['column_sunken', -13.2, 0, -4.0, 1.6, 0.2], ['column_sunken', 13.0, 0, -4.8, 1.6, 0.9],
    ['reef_rock', -6.6, 0, -3.9, 1.25, 0.9], ['reef_rock', 2.6, 0, -4.5, 1.3, 1.8], ['reef_rock', 9.6, 0, -3.3, 1.15, 0.2],
    ['giant_clam', -4.4, 0, -3.1, 1.3, 0.1], ['giant_clam', 5.4, 0, -3.7, 1.25, -0.2],
    ['wreck_chest', 0.6, 0, -2.7, 1.0, 0.4], ['wreck_chest', 8.6, 0, -3.0, 0.95, -0.5], ['wreck_chest', -8.6, 0, -4.6, 0.9, 1.0],
    ['column_fallen', -9.8, 0, -4.8, 1.02, 0.2], ['column_fallen', 4.4, 0, -4.9, 0.96, 3.3], ['column_sunken', 1.0, 0, -4.8, 1.0, 0.1],
    ['amphora', -3.0, 0, -2.8, 1.25, 0.5], ['amphora', 3.2, 0, -3.0, 1.2, -0.4], ['amphora', 10.8, 0, -4.4, 1.15, 1.2], ['amphora', -6.8, 0, -4.6, 1.1, 2.1],
    ['sponge_barrel', -7.8, 0, -3.0, 1.35, 0.3], ['sponge_barrel', 1.8, 0, -3.4, 1.3, 1.1], ['sponge_barrel', 11.4, 0, -3.0, 1.25, 0.7],
    ['octopus', -5.4, 0, -3.0, 1.7, 0.6], ['octopus', 9.4, 0, -4.3, 1.55, 2.2],
    ['seahorse', -3.8, 3.4, -2.6, 2.4, 0.0], ['seahorse', 6.6, 3.0, -2.8, 2.3, 0.4], ['seahorse', 11.0, 3.8, -3.6, 2.2, 0.2]
  ].forEach(([nm, x, yo, z, sc2, ry]) => addReef(nm, x, GY + (yo || 0), z, sc2, { ry: ry }));
  const midMix = ['coral_brain', 'coral_branch', 'coral_fan', 'coral_soft', 'coral_table', 'coral_tube', 'anemone', 'seagrass', 'urchins'];
  for (let i = 0; i < 120; i++) { const nm = midMix[i % midMix.length]; const x = -12.6 + (i % 32) * 0.81 + (rng() - 0.5) * 0.6; const z = -4.9 + rng() * 2.0; addReef(nm, x, GY, z, 1.45 + rng() * 0.6, { ry: rng() * 6.28 }); }
  for (let i = 0; i < 44; i++) { const x = -12.4 + (i % 40) * 0.64 + (rng() - 0.5) * 0.5; addReef('kelp', x, GY, -4.7 + rng() * 1.4, 1.95 + rng() * 0.55, { sway: 0.045, ph: i * 1.1, ry: rng() * 6.28 }); }

  // Leave a channel between two coral gardens near the spawn point.
  for (const side of [-1, 1]) {
    const cx = side * 2.65;
    addReef('reef_rock',cx,GY,-2.5,1.55,{ry:side});
    addReef('coral_fan',cx,GY+1.25,-2.55,2.25,{ry:side*0.28});
    addReef('coral_branch',cx-side*0.48,GY+0.7,-2.15,1.6,{ry:side});
    addReef('coral_tube',cx-side*0.92,GY,-1.85,1.45,{ry:side});
  }
  /* 5-C. 플레이 평면 바로 뒤 (z -1.35) — 작은 산호·다시마 장식 (v115: 은신처는 AQ_COVERS 단일 좌표 5-H 에서 생성) */
  addReef('reef_arch', -9.4, GY, -1.35, 0.72, { ry: 0.1 });
  [[-2.6, 0.98], [3.8, 0.96], [10.0, 1.0]].forEach(([hx, hs]) => {
    addReef('kelp', hx, GY, -1.35, hs * 1.27, { sway: 0.045, ry: 0.4, ph: hx });
    addReef('kelp', hx + 0.45, GY, -1.55, hs * 1.12, { sway: 0.05, ry: 1.2, ph: hx + 1 });
    addReef('kelp', hx - 0.4, GY, -1.25, hs * 1.06, { sway: 0.05, ry: 2.0, ph: hx + 2 });
    addReef('seagrass', hx + 0.1, GY, -1.3, 1.9, { ry: hs * 2 });
  });
  for (let i = 0; i < 56; i++) { const nm = ['anemone', 'coral_tube', 'coral_soft', 'seagrass', 'urchins', 'coral_brain', 'coral_fan'][i % 7]; addReef(nm, -12.4 + (i % 28) * 0.92 + (rng() - 0.5) * 0.5, GY, -1.6 + rng() * 1.0, 1.2 + rng() * 0.45, { ry: rng() * 6.28 }); }

  /* 5-D. 포그라운드 프레이밍 — 화면 아래 가장자리만 살짝 (플레이 평면을 가리지 않는다) */
  [[-12.9, 1.9, 1.85], [12.9, 1.9, 1.85]].forEach(([fx, fz, sy], i) => { addReef('kelp', fx, GY, fz, 0.95, { sway: 0.05, ry: i * 1.4, sy: sy }); }); /* v179: 반환 객체 대신 opts.sy — 배치 인스턴스에 반영 */
  [-10.4, -6.2, -2.4, 2.6, 6.8, 10.6].forEach((fx, i) => addReef(i % 2 ? 'seagrass' : 'coral_tube', fx, GY, 2.3, 1.55, { ry: i * 1.3 }));
  /* v83: 해초·산호 밀도 보강 — 중경 계단식 해초 군락 */
  for (let i = 0; i < 30; i++) { const x = -12 + (i % 30) * 0.84 + (rng() - 0.5) * 0.5; addReef(i % 2 ? 'seagrass' : 'kelp', x, GY, -2.1 + rng() * 1.1, 1.55 + rng() * 0.5, { ry: rng() * 6.28, sway: i % 2 ? 0 : 0.04, ph: i * 0.7 }); }

  /* 5-E. 햇빛 기둥 (GollyGames light_rays.glb) — 수면(SURF_Y)에서 바닥 쪽으로 내려꽂히는 빛줄기 */
  [[-8.6, -5.2, 3.6, 0.06, 0.5], [-1.8, -3.2, 3.9, -0.05, 0.55], [5.2, -4.6, 3.7, 0.04, 0.5], [11.2, -3.0, 3.5, -0.05, 0.55]].forEach(([rx, rz, rsc, rrot, rsx], i) => {
    addReef('light_rays', rx, SURF_Y - 2.86 * rsc + 0.3, rz, rsc, { ry: (i % 2 ? 0.12 : -0.08), ray: true, sx: rsx, rz: rrot }); /* v179: 기울기(rrot)는 배치 인스턴스 레코드에 저장 */
  });

  /* 5-F. 기포 기둥 (GollyGames bubble_stream.glb) — 해저에서 뽀글뽀글 */
  [[-7.8, -3.4, 1.35], [-1.6, -1.9, 1.2], [4.6, -2.6, 1.3], [9.4, -4.6, 1.4], [-11.6, -5.8, 1.25], [0.9, -5.5, 1.25], [6.8, -6.4, 1.3], [-4.8, -4.6, 1.28], [3.2, -1.7, 1.22], [12.0, -2.6, 1.22], [-12.2, -2.2, 1.25], [-9.6, -6.6, 1.3], [-2.8, -7.3, 1.24], [2.4, -3.4, 1.26], [7.6, -1.8, 1.24], [10.6, -5.8, 1.32], [12.5, -6.9, 1.26], [-6.2, -1.4, 1.22]].forEach(([bx, bz, bs], i) => addReef('bubble_stream', bx, GY + 0.05, bz, bs, { ry: rng() * 6.28, bub: i * 1.3 }));

  /* 5-G. 배경 생명감 — 만타레이 · 바다거북 · 해파리 · 물고기 떼 · 상어 · 엔젤/복어/줄무늬 물고기
     v160(#44178): 전부 원경 배경(far) — 깊은 쪽 z ≤ -5.5 에 물빛 반투명 실루엣으로만 그린다.
     플레이 평면(z≈0) 근처에 먹지도 못하는 물고기가 먹이처럼 헤엄치던 문제 제거(먹이는 z≈0 의 실제 먹이 물고기뿐) */
  [
    ['manta_ray', -4.6, 3.4, -7.2, 1.9, Math.PI / 2, 'swimX', 2.6], ['manta_ray', 5.6, 5.2, -9.6, 1.7, Math.PI / 2, 'swimX', 2.0],
    ['sea_turtle', -8.2, 0.2, -6.6, 1.7, Math.PI / 2, 'swimX', 2.2], ['sea_turtle', 6.6, 1.6, -7.2, 1.6, Math.PI / 2, 'swimX', 1.9],
    ['jellyfish', -6.6, 1.8, -6.2, 1.9, 0, 'drift', 0.8], ['jellyfish', 2.2, 2.6, -6.0, 1.7, 0, 'drift', 0.7], ['jellyfish', 8.6, 1.2, -6.4, 1.8, 0, 'drift', 0.8],
    ['fish_school', -3.2, 0.8, -6.8, 1.7, 0, 'swimX', 3.0], ['fish_school', 4.8, 0.0, -7.8, 1.6, 0, 'swimX', 2.4],
    ['reef_shark', 9.2, 0.6, -8.8, 1.6, -Math.PI / 2, 'swimX', 3.2],
    ['fish_angel', -2.4, 0.6, -6.6, 1.8, 0, 'swimX', 1.6], ['fish_striped', 3.4, 0.9, -6.9, 1.7, 0, 'swimX', 1.5],
    ['fish_puffer', 0.4, -0.2, -7.2, 1.8, 0, 'swimX', 1.3], ['fish_angel', 7.4, 0.3, -6.4, 1.7, 0, 'swimX', 1.4],
    ['fish_striped', -7.0, 1.2, -7.0, 1.7, 0, 'swimX', 1.5], ['fish_puffer', -5.2, 0.0, -6.5, 1.8, 0, 'swimX', 1.2],
    ['seahorse', 4.0, 2.6, -6.2, 2.0, 0, 'drift', 0.4],
    ['manta_ray', -11.8, 4.2, -8.2, 1.8, Math.PI / 2, 'swimX', 2.2], ['sea_turtle', 11.4, 0.8, -6.8, 1.65, Math.PI / 2, 'swimX', 2.0],
    ['jellyfish', -11.2, 2.4, -5.8, 1.8, 0, 'drift', 0.8], ['fish_school', -10.2, 1.4, -6.4, 1.65, 0, 'swimX', 2.6],
    ['reef_shark', -11.0, -0.4, -8.2, 1.55, Math.PI / 2, 'swimX', 3.0], ['fish_angel', -10.6, 0.6, -6.5, 1.7, 0, 'swimX', 1.4],
    ['fish_puffer', 11.6, 0.2, -6.6, 1.8, 0, 'swimX', 1.2], ['seahorse', -11.4, 2.8, -6.4, 1.9, 0, 'drift', 0.4],
    ['fish_striped', 10.2, 1.1, -7.0, 1.7, 0, 'swimX', 1.5]
  ].forEach(([nm, x, yo, z, sc2, ry, kind, amp], i) => addReef(nm, x, GY + yo, z, sc2, { ry: ry, crit: kind, amp: amp, ph: i * 0.9, far: true }));

  /* ---- 5-H) v115 은신처·랜드마크 — v106 AQ_COVERS(logical) 단일 좌표 그대로 3D 메시 생성 (난파선·판자·상자·산호 아치·해초) ---- */
  {
    const covList = (V106 && V106.aquaRel && V106.aquaRel.covers) ? V106.aquaRel.covers() : [];
    A3.hideSpots = covList.map(c => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, r: c.r, safeMaxCm: c.safeMaxCm }));
    A3.coverCount = buildCovers(scene, covList, trackGeo, trackMat, addReefQ);
  }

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
  /* ---- 7) 기포 파티클 — v165: 빌보드 스프라이트 124장 → InstancedMesh 1콜 3D 다면체 기포 ---- */
  A3.bubbleCap = 124;
  try {
    const bubMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xcdf2ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }));
    const bim = new THREE.InstancedMesh(trackGeo(new THREE.IcosahedronGeometry(0.5, 1)), bubMat, A3.bubbleCap);
    bim.frustumCulled = false; bim.renderOrder = 4; bim.count = 0; bim.visible = false;
    const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _bp = new THREE.Vector3(), _bs = new THREE.Vector3(), _bc = new THREE.Color();
    _bp.set(0, -999, 0); _bs.set(0.0001, 0.0001, 0.0001); _bm.compose(_bp, _bq, _bs); _bc.setRGB(0, 0, 0);
    for (let i = 0; i < A3.bubbleCap; i++) { bim.setMatrixAt(i, _bm); bim.setColorAt(i, _bc); }
    bim.instanceMatrix.needsUpdate = true; if (bim.instanceColor) bim.instanceColor.needsUpdate = true;
    scene.add(bim); A3.bubbleIM = bim;
  } catch (e) { A3.bubbleIM = null; A3.vfxErr = String(e && e.stack || e); }
  /* ---- 7-A2) v168(44393): 먹이 폭주! 주황(#FF8A00)·빨강(#FF3B30) 먹이 알갱이 비 — InstancedMesh 1콜 ---- */
  A3.rainCap = 120;
  try {
    const rMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, depthWrite: true, fog: false, toneMapped: false }));
    const rim = new THREE.InstancedMesh(trackGeo(new THREE.IcosahedronGeometry(0.5, 0)), rMat, A3.rainCap);
    rim.frustumCulled = false; rim.count = 0; rim.visible = false; rim.renderOrder = 3;
    const _rm = new THREE.Matrix4(), _rq = new THREE.Quaternion(), _rp = new THREE.Vector3(0, -999, 0), _rs = new THREE.Vector3(0.0001, 0.0001, 0.0001), _rc = new THREE.Color(1, 0.54, 0);
    for (let i = 0; i < A3.rainCap; i++) { _rm.compose(_rp, _rq, _rs); rim.setMatrixAt(i, _rm); rim.setColorAt(i, _rc); }
    rim.instanceMatrix.needsUpdate = true; if (rim.instanceColor) rim.instanceColor.needsUpdate = true;
    scene.add(rim); A3.rainIM = rim;
  } catch (e) { A3.rainIM = null; A3.rainErr = String(e && e.message || e); }
  /* ---- 7-A3) v179 병렬3: 먹이 펠릿(시작 14개+) → InstancedMesh 2콜(구슬 1 + 후광 1) ---- */
  A3.pelletCap = 64;
  try {
    const pm = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
    const pim = new THREE.InstancedMesh(trackGeo(new THREE.SphereGeometry(0.5, 12, 10)), pm, A3.pelletCap); pim.name = 'aquaPellets'; pim.frustumCulled = false; pim.count = 0; pim.visible = false;
    scene.add(pim); A3.pelletIM = pim;
    const hm = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    const him = new THREE.InstancedMesh(aq3dGeo('orb'), hm, A3.pelletCap); him.name = 'aquaPelletHalo'; him.frustumCulled = false; him.renderOrder = 5; him.count = 0; him.visible = false;
    const _pc0 = new THREE.Color(0, 0, 0); for (let i = 0; i < A3.pelletCap; i++) him.setColorAt(i, _pc0);
    scene.add(him); A3.pelletHaloIM = him;
  } catch (ePl) {}
  /* ---- 7-B) v80(§16): 워터 링 파동 풀 10 + 수면 갓레이/코스틱 반짝임 스프라이트 22 ---- */
  /* v179: 10 + 22 개별 Mesh·재질(32콜) → InstancedMesh 각 1콜(가산 합성 × 인스턴스 밝기) */
  A3.wavePool = []; A3.surfSparkles = [];
  try {
    const ringGeo = trackGeo(new THREE.RingGeometry(0.78, 1, 36));
    const wMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
    const wim = new THREE.InstancedMesh(ringGeo, wMat, 10); wim.name = 'aquaWaveRings'; wim.frustumCulled = false; wim.renderOrder = 4; wim.count = 0; wim.visible = false;
    const _w0 = new THREE.Color(0, 0, 0); for (let i = 0; i < 10; i++) wim.setColorAt(i, _w0);
    scene.add(wim); A3.waveIM = wim;
    const spMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    const sim = new THREE.InstancedMesh(aq3dGeo('star'), spMat, 22); sim.name = 'aquaSurfSparkles'; sim.frustumCulled = false; sim.renderOrder = 3; sim.count = 0; sim.visible = false;
    const _s0 = new THREE.Color(0, 0, 0); for (let i = 0; i < 22; i++) sim.setColorAt(i, _s0);
    scene.add(sim); A3.sparkleIM = sim;
    for (let i = 0; i < 22; i++) { /* v165: 수면 반짝임 빌보드 → 3D 팔각 별 */ const sx = (rng() * 2 - 1) * 42, sz = -2.5 + rng() * 5.5; const sy = SURF_Y - 0.25 - rng() * 0.5; const ss = 0.12 + rng() * 0.22; A3.surfSparkles.push({ ph: rng() * 6.2831853, spd: 0.7 + rng() * 1.3, x0: sx, y: sy, z: sz, s: ss }); }
  } catch (e) { A3.vfxErr = String(e && e.stack || e); }
  /* ---- 7-C) v114(#57748): 변종 전용 스파클 3개(전설 골드 · 신화 무지개) — v165: 3D 팔각 별 메시 ---- */
  A3.varSparks = [];
  try {
    for (let i = 0; i < 3; i++) { const sm = trackMat(aq3dMat(0xFFD14D, 0)); const sp = new THREE.Mesh(aq3dGeo('star'), sm); sp.scale.setScalar(0.2); sp.visible = false; sp.renderOrder = 4; scene.add(sp); A3.varSparks.push(sp); }
  } catch (e) { A3.varSparks = []; }
  /* ---- 8) 군집 물고기 떼 (boids 장식용 — v160(#44178): 플레이 평면(z 0) 뒤 -2.4~-0.9 → 원경 z -8.8~-10.4, 작게·물빛 반투명.
     v179 병렬3: 18마리 개별 스킨드 엔티티(각 4~6메시 = 72콜 + mixer 18대) → 병합 지오메트리 InstancedMesh 종별 1콜(2콜).
     먹이(tetra·cardinal)와 같은 종이 플레이 평면을 헤엄쳐 '먹지도 못하는 작은 물고기'로 보이던 문제 제거 — 원경 배치 유지 ---- */
  const school = [];
  for (let i = 0; i < 18; i++) {
    const _k = i < 10 ? (A3.fishSrc.tetra ? 'tetra' : (A3.fishSrc.cardinal_fish ? 'cardinal_fish' : 'clownfish')) : (A3.fishSrc.cardinal_fish ? 'cardinal_fish' : (A3.fishSrc.tetra ? 'tetra' : 'clownfish'));
    const _tpl = A3.fishSrc[_k]; if (!_tpl) continue;
    const rec = i < 10
      ? { key: _k, s: 0.15 + (i % 3) * 0.02, yaw: Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2, bx: (rng() * 2 - 1) * 26, by: (rng() * 2 - 1) * 4, z: -9.4 + rng() * 1.0, dir: Math.random() * 6.28, spd: 2.0 + rng() * 1.2, phase: i * 0.8, school2: false, pitch: 0 }
      : { key: _k, s: 0.14, yaw: Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2, bx: -30 + rng() * 24, by: 1 + rng() * 2.5, z: -9.8 + rng() * 0.9, dir: Math.random() * 6.28, spd: 1.9 + rng() * 1.1, phase: i * 1.1, school2: true, pitch: 0 };
    school.push(rec); schoolBatchAdd(rec, _tpl);
  }
  A3.school = school;
  /* v165: 빌보드 오라 텍스처 생성 폐지 — 모든 오라·후광이 3D 다면체 발광 메시로 교체됨 */
  /* ---- 9) 물빛 비네트 — 카메라에 붙은 화면 오버레이 평면 (드로우콜 1) ---- */
  try {
    const vg = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1, 1)), trackMat(new THREE.MeshBasicMaterial({ map: track(mkVignetteTex()), transparent: true, depthWrite: false, depthTest: false, opacity: 0.9, fog: false })));
    vg.position.set(0, 0, -1); vg.renderOrder = 60; vg.frustumCulled = false; cam.add(vg); A3.vignette = vg;
  } catch (e) {}

  /* ---- v168(44391): 거대 유리 수조 디오라마 — 밝은 대기실·유리 프레임·부유 바위섬·노란 잠수함·침몰선·불가사리·선명한 미역 ---- */
  try { A3.diorama = buildDiorama(scene, trackGeo, trackMat, track); } catch (eD) { A3.diorama = null; A3.dioramaErr = String(eD && eD.message || eD); }

  A3.ready = true; A3.builds++;
  /* v55(#43309): 챕터 바이옴 팔레트 적용 — 물빛·안개·조명·스커트·수면·햇빛 기둥·코스틱·비네트 */
  try {
    const bm = biomeFor(G && G.stage); A3.biome = bm;
    scene.background.setHex(bm.bg);
    if (scene.fog) { scene.fog.color.setHex(bm.fog); scene.fog.density = bm.fogD; }
    hemi.color.setHex(bm.hemiSky); hemi.groundColor.setHex(bm.hemiGround); hemi.intensity = +(bm.hemiInt * 0.78).toFixed(3);
    sun.color.setHex(bm.sun); sun.intensity = +(bm.sunInt * 1.50).toFixed(3);
    if (A3.skirt) A3.skirt.material.color.setHex(bm.skirt);
    if (A3.surface) A3.surface.material.color.setHex(bm.surface);
    if (A3.backdrop) A3.backdrop.material.color.setHex(bm.backdrop);
    if (A3.floor && A3.floor.material && A3.floor.material.color) A3.floor.material.color.setHex(bm.sand);
    if (A3.beamMat) A3.beamMat.color.setHex(bm.ray);
    if (A3.rayMat && A3.rayMat.color) A3.rayMat.color.setHex(bm.ray);
    try { if (A3.causticMat) A3.causticMat.color.setHex(bm.caustic); } catch (e) {}
    if (A3.vignette && A3.vignette.material && A3.vignette.material.color) A3.vignette.material.color.setHex(bm.vignette);
    /* v168(44391): 밝은 유리 수조 톤 — 어두운 심해 팔레트도 밝은 아쿠아리움 수조로 (바이옴 색은 28%만 남겨 구분 유지) */
    try {
      A3.tankTint = { bg: 0x46bde2, fog: 0x66cdec, skirt: 0x3aa7d2, sand: 0xffeecb, ray: 0xfff6dc, hemiSky: 0xffffff, hemiGround: 0xa2d8ef };
      const _tt = A3.tankTint; const _mixT = (c, hex, k) => { c.setHex(hex); c.lerp(new THREE.Color(hex), 1); return c; };
      if (scene.background && scene.background.isColor) { const c = new THREE.Color(bm.bg); c.lerp(new THREE.Color(_tt.bg), 0.86); scene.background.copy(c); }
      if (scene.fog) { const c = new THREE.Color(bm.fog); c.lerp(new THREE.Color(_tt.fog), 0.84); scene.fog.color.copy(c); scene.fog.density = Math.max(0.003, bm.fogD * 0.80); A3.tankFogD = scene.fog.density; }
      hemi.color.setHex(_tt.hemiSky); hemi.groundColor.setHex(_tt.hemiGround); hemi.intensity = 0.70;
      sun.color.setHex(0xfff6e2); sun.intensity = 1.38;
      if (A3.skirt) A3.skirt.material.color.setHex(_tt.skirt);
      if (A3.surface) A3.surface.material.color.setHex(0xdff9ff);
      if (A3.backdrop) A3.backdrop.material.color.setHex(0x9fe0f5);
      if (A3.floor && A3.floor.material && A3.floor.material.color) A3.floor.material.color.setHex(_tt.sand);
      if (A3.beamMat) A3.beamMat.color.setHex(_tt.ray);
      if (A3.rayMat && A3.rayMat.color) A3.rayMat.color.setHex(_tt.ray);
      try { if (A3.causticMat) A3.causticMat.color.setHex(0xfffbe0); } catch (e) {}
      if (A3.vignette && A3.vignette.material && A3.vignette.material.color) A3.vignette.material.color.setHex(0x9fe6ff);
      if (A3.beamMat) { A3.beamMat.opacity = 0.10; }
      if (A3.rayMat && A3.rayMat.opacity != null) { try { A3.rayMat.opacity = 0.16; } catch (eR) {} }
      try { const cbg = new THREE.Color(bm.bg).lerp(new THREE.Color(_tt.bg), 0.86), cfg2 = new THREE.Color(bm.fog).lerp(new THREE.Color(_tt.fog), 0.84); A3.tankPal = { bg: cbg.getHex(), fog: cfg2.getHex(), sand: _tt.sand, skirt: _tt.skirt, surface: 0xdff9ff, ray: _tt.ray, vignette: 0x8fdcf5, backdrop: 0x9fe0f5 }; } catch (ePal) {}
    } catch (eTint) {}
  } catch (e) {}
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
  if (art && String(art).indexOf('sp_') === 0) { const g = SP_GLB[String(art).slice(3)]; if (g && A3.fishSrc[g]) return g; } /* v93(#55037): 장착 물고기 */
  if (art && !FISH_MAP[art] && A3.fishSrc[art]) return art; /* v120(#59620): 먹이 종 파일 키 직접 지정(f.sk) — 이미 로드된 35~51종을 그대로 쓴다 */
  const arr = FISH_MAP[art] || FISH_MAP.clown;
  for (let i = 0; i < arr.length; i++) { const k = arr[(i + (seed | 0)) % arr.length]; if (A3.fishSrc[k]) return k; }
  for (let i = 0; i < arr.length; i++) if (A3.fishSrc[arr[i]]) return arr[i];
  return A3.fishSrc.tetra ? 'tetra' : (Object.keys(A3.fishSrc)[0] || null);
}
/* v177 병렬3 — 물고기 선회·기울임 반응 속도: 좌우 반전 π 회전 0.37s → 0.21s · 기울임·꼬리짓 상향 */
const SWIM_V177_MAX_TURN = 15, SWIM_V177_YAW_K = 20, SWIM_V177_ROLL_K = 14, SWIM_V177_PITCH_K = 12;
const SWIM_V177_BANK_W = 0.042, SWIM_V177_BANK_FREQ = 2.3, SWIM_V177_BOOST_BANK_FREQ = 5.8;
/* v82: 물고기 유영 기울기 자연화 — 프레임률 독립 · 몸집 비례 선회 속도 · 회전 각속도에 비례한 롤(몸 기울기) · atan2 피치 · 전 물고기 미세 반동 */
function swimTilt(ent, vx, vy, dt, opt){
  opt = opt || {}; if (!(dt > 0)) dt = 0.016;
  const k = opt.k != null ? opt.k : 1, sizeK = opt.sizeK != null ? opt.sizeK : 1;
  const spd = Math.hypot(vx || 0, vy || 0);
  const boot = opt.boost ? 1.15 : 1;
  if (spd > (opt.moveTh || 6)) {
    const tyaw = (vx || 0) >= 0 ? Math.PI / 2 : -Math.PI / 2;
    let dy = tyaw - ent.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    /* 초당 최대 회전각(rad/s) 제한 — 큰 물고기일수록 선회가 완만하고, FPS와 무관하게 같은 속도 · v177: 8.4 → 15 */
    const maxTurn = (SWIM_V177_MAX_TURN / (1 + Math.max(0, sizeK - 1) * 0.35)) * k;
    const step = Math.max(-maxTurn * dt, Math.min(maxTurn * dt, dy * Math.min(1, dt * SWIM_V177_YAW_K)));
    ent.yaw += step;
    const angVel = step / dt; /* 실제 회전 각속도(rad/s) */
    const tRoll = Math.max(-0.44, Math.min(0.44, -angVel * 0.078 * boot)); /* 선회 중 몸을 안쪽으로 기울임 — 직진하면 0으로 복원 */
    ent.bankRoll += (tRoll - ent.bankRoll) * Math.min(1, dt * SWIM_V177_ROLL_K);
    const tPitch = Math.max(-0.42, Math.min(0.42, Math.atan2(vy || 0, Math.abs(vx || 0) + 26) * 0.95 * boot));
    ent.pitch += (tPitch - ent.pitch) * Math.min(1, dt * SWIM_V177_PITCH_K);
  } else {
    ent.pitch += (0 - ent.pitch) * Math.min(1, dt * 4.5);
    ent.bankRoll += (0 - ent.bankRoll) * Math.min(1, dt * 5);
  }
  if (ent.bank) { const sw = SWIM_V177_BANK_W + (opt.boost ? 0.03 : 0); const t0 = opt.t != null ? opt.t : 0, ph = ent.phase || 0; ent.bank.rotation.z = Math.sin(t0 * (opt.boost ? SWIM_V177_BOOST_BANK_FREQ : SWIM_V177_BANK_FREQ) + ph) * sw; ent.bank.rotation.x = Math.sin(t0 * 1.35 + ph * 1.7) * 0.02; }
  return spd;
}
/* v127: 플레이어 3D 메시 스케일 벡터 — 먹방 puff(입 오물오물) + 성장 탄성 팝(popF)을 한 자리에서 곱한다.
   popF=1 이면 기존과 동일, popF>1 이면 3D 물고기가 실제로 커졌다가 탄성으로 돌아온다 (v106 aqGrowPopFactor 와 1:1) */
function fishScaleVec(len, puff, popF){
  const k = (popF > 0) ? popF : 1;
  return [len * k, len * (1 + puff * 0.11) * k, len * (1 - puff * 0.06) * k];
}
/* v134: 라이벌 인간미 3D 반영 — 성향별 선회 완만도 · 멈칫(느린 지느러미) · 급부스트 회피(빠른 지느러미) */
function rivalTurnK(r){ const k = r && r.trait; return k === 'hunter' ? 1.12 : k === 'hider' ? 0.95 : k === 'drifter' ? 0.70 : 0.90; }
function rivalAnimRate(r){ if (!r) return 1; if (r.hangT > 0) return 0.30; if (r.evadeT > 0) return 1.60; return 1; }
const _swimTmp = { yaw: 0, pitch: 0, bankRoll: 0, bank: null, phase: 0 };
/* ================================================================ 7-b) v141(#43897): 3D 물고기 머리 꼭대기 → 화면 CSS px 투영 (2D 이름표 밀착)
   기존 2D 선형 근사(aqScreen)는 ① 3D 캔버스의 실제 표시 박스(100vw×100vh)와 카메라가 쓰는 innerWidth/innerHeight 가
   다른 기기(하단 주소창·툴바)에서 세로로 어긋나고 ② 원근 투영이 비선형(중심에서 멀수록 압축)이라, 축소·확대할수록
   이름표가 물고기에서 수십~100px 위 허공으로 떴다. 여기서는 frame() 이 실제로 세운 카메라와 같은 수식(위치·pitch·
   fov 38·aspect)으로 월드 점을 NDC 로 투영하고, 캔버스의 '실제 표시 박스(CSS px)'로 환산한다 → 이름표가 화면에서
   물고기 머리 꼭대기와 정확히 같은 자리에 온다(줌·크기·기기 무관). */
function aq3dCamStateFor(o){ /* o = { camX, camY, scale, aw, ah, innerW, innerH } — frame() 과 1:1 순수 계산 */
  const aw = o.aw || 440, ah = o.ah || 720;
  const sc = Math.max(0.05, o.scale || (aw / 600));
  const viewHpx = ah / sc; const viewH = viewHpx * S;
  const tanHalf = Math.tan((38 * Math.PI / 180) / 2);
  const H = viewH * Math.cos(CAM_PITCH) / (2 * tanHalf);
  const camOff = Math.min(H * Math.sin(CAM_PITCH), 5.4);
  const camZ = H * Math.cos(CAM_PITCH);
  const cx = (o.camX - AWW / 2) * S, cy = (AWH / 2 - o.camY) * S;
  return { cx: cx, cy: cy, camOff: camOff, camZ: camZ, tanHalf: tanHalf, aspect: (o.innerW || 390) / (o.innerH || 844) };
}
function aq3dProjCss(wx, wy, wz, cam, rect){
  if (!cam) return null;
  const L = Math.hypot(cam.camOff, cam.camZ) || 1;
  const dy = -cam.camOff / L, dz = -cam.camZ / L;      /* 보는 방향(단위, lookAt 대상 - 카메라) */
  const vx = wx - cam.cx, vy = wy - (cam.cy + cam.camOff), vz = (wz || 0) - cam.camZ;
  const depth = vy * dy + vz * dz;                      /* 시선 깊이 */
  if (!(depth > 0.001)) return null;
  const ay = vy * (-dz) + vz * dy;                      /* 카메라 위쪽 성분 */
  const tan = cam.tanHalf || Math.tan((38 * Math.PI / 180) / 2);
  const ndcX = vx / (depth * tan * (cam.aspect || 1));
  const ndcY = ay / (depth * tan);
  const r = rect || { left: 0, top: 0, width: 390, height: 844 };
  return { x: r.left + (ndcX * 0.5 + 0.5) * r.width, y: r.top + (1 - (ndcY * 0.5 + 0.5)) * r.height, ndcX: ndcX, ndcY: ndcY, depth: depth };
}
/* v179 병렬3: 일반 먹이 물고기 → 병합 지오메트리 InstancedMesh(종별 1콜). 스킨드 개체(1마리 1콜 × 수십) 대신.
   황금/무지개/폭주금색(오라 부착)과 병합 불가 템플릿은 기존 스킨드 엔티티 경로 유지(꼬리짓·Attack 클립 100%). */
function fishBatchMat(tpl){
  try { let mat = null; tpl.scene.traverse((o) => { if (!mat && (o.isMesh || o.isSkinnedMesh) && o.material) mat = Array.isArray(o.material) ? o.material[0] : o.material; }); return mat; } catch (e) { return null; }
}
function foodBatchOf(file, tpl){
  const B = A3.foodBatches || (A3.foodBatches = {});
  let b = B[file];
  if (b) return b;
  const geo = fishBatchGeo(tpl); if (!geo) return null;
  const g2 = geo.clone(); try { g2.deleteAttribute('skinIndex'); g2.deleteAttribute('skinWeight'); } catch (eD) {}
  const cap = 96;
  const im = new THREE.InstancedMesh(g2, fishBatchMat(tpl) || fishAtlasMat(), cap);
  im.name = 'foodIM:' + file; im.frustumCulled = false; im.count = 0; im.visible = false; im.castShadow = false; im.receiveShadow = false;
  if (!A3.scene) return null;
  A3.scene.add(im); try { A3.sessionGeo.push(g2); } catch (eS) {}
  b = B[file] = { im: im, n: 0, cap: cap, geo: g2 };
  return b;
}
function resetFoodBatchesV179(){ const B = A3.foodBatches; if (!B) return; for (const k in B) B[k].n = 0; }
function finalizeFoodBatchesV179(){
  const B = A3.foodBatches; if (!B) return; let draws = 0;
  for (const k in B) { const b = B[k], im = b.im; const c = Math.min(b.cap, b.n); if (im.count !== c) im.count = c; const v = c > 0; if (im.visible !== v) im.visible = v; if (c > 0) { im.instanceMatrix.needsUpdate = true; draws++; } }
  A3.foodBatchDraws = draws;
}
/* v179: frame() 밖 헬퍼 — 프레임 본문 new THREE.* 0 유지 */
function ensureSkinHalo(colorHex, opacity){
  if (A3.skinSprite && A3.skinKey === 'halo') return A3.skinSprite;
  if (A3.skinSprite) { try { A3.scene.remove(A3.skinSprite); if (A3.skinSprite.material) A3.skinSprite.material.dispose(); } catch (e) {} }
  const sm = aq3dMat(colorHex == null ? 0xFFE9BC : colorHex, opacity == null ? 0.12 : opacity);
  A3.sessionMats.push(sm); A3.skinSprite = new THREE.Mesh(aq3dGeo('orb'), sm); A3.skinSprite.renderOrder = 5; A3.scene.add(A3.skinSprite); A3.skinKey = 'halo';
  return A3.skinSprite;
}
function pruneFoodEntsV179(seenFoods){
  const dead = [];
  A3.foodEnts.forEach((ent, f) => { if (f.dead || !seenFoods.has(f)) dead.push([f, ent]); });
  for (let i = 0; i < dead.length; i++) { const f = dead[i][0], ent = dead[i][1]; try { if (ent.goldAura && ent.goldAura.material) ent.goldAura.material.dispose(); } catch (e) {} disposeEnt(ent); A3.foodEnts.delete(f); }
}
function finalizePelletsV179(){
  const pn = Math.min(A3.pelletCap || 64, A3._pelN || 0); const pim = A3.pelletIM, him = A3.pelletHaloIM;
  if (pim) { if (pim.count !== pn) pim.count = pn; const v = pn > 0; if (pim.visible !== v) pim.visible = v; if (pn > 0) pim.instanceMatrix.needsUpdate = true; }
  if (him) { if (him.count !== pn) him.count = pn; const v = pn > 0; if (him.visible !== v) him.visible = v; if (pn > 0) { him.instanceMatrix.needsUpdate = true; if (him.instanceColor) him.instanceColor.needsUpdate = true; } }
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
  /* v183 병렬 1: 아쿠아 자체 perfTier 0/1/2 — v182 러시와 같은 임계(22ms 초과 누적 ≥33ms → +1 · 2.5초 쾌속 → −1).
     5fps(191ms)면 첫 느린 프레임에 즉시 tier 1 → 다음 프레임 tier 2 → 그림자 OFF·파티클/원경 감축이 바로 걸린다. */
  { const _T18 = A3._t183 || (A3._t183 = { tier: 0, slowAcc: 0, fastAcc: 0 });
    if (realMs > 22) { _T18.slowAcc += realMs; _T18.fastAcc = 0; }
    else { _T18.fastAcc += realMs; if (_T18.slowAcc > 0) _T18.slowAcc = Math.max(0, _T18.slowAcc - realMs * 0.5); }
    if (_T18.slowAcc >= 33 && _T18.tier < 2) { _T18.tier++; _T18.slowAcc = 0; _T18.fastAcc = 0; }
    else if (_T18.fastAcc >= 2500 && _T18.tier > 0) { _T18.tier--; _T18.fastAcc = 0; _T18.slowAcc = 0; }   /* 회복 시 잔여 slowAcc 초기화 — 다음 프레임에 곧바로 다시 오르는 진동 방지 */
    A3.tier183 = _T18.tier;
  }
  /* --- 화면 크기/논리해상도 동기화 --- */
  const Wp = Math.max(200, _aqVpW()), Hp = Math.max(300, _aqVpH());
  const _baseDprRaw = _aquaDprQualityCap(Math.min(W.dprCap || 2, window.devicePixelRatio || 1, 1700 / Math.max(Wp, Hp))); /* v90: 모바일 1.5 캡 → v153: 모바일 상한 1.75 · v170(#44555): 고화질 선택 시 최대 DPR 2× */
  const baseDpr = (function(){ try { const pf = _perfFixes(); if (pf && typeof pf.dprCap === 'function') return _aquaDprQualityCap(pf.dprCap(Math.min(W.dprCap || 2, window.devicePixelRatio || 1, 1700 / Math.max(Wp, Hp)), _aquaIsMobile())); } catch (e) {} return Math.min(_baseDprRaw, _aquaIsMobile() ? 1.75 : 2); })();
  /* v179 병렬3: 모바일 clamp(devicePixelRatio,1.25,1.75) 유지 + 적응형 dprMul — 하한 1.25 로 0.9 DPR 계단현상 방지 */
  const dpr = _aquaDprV179(_aquaIsMobile(), baseDpr, P.dprMul);
  if (A3._w !== Wp || A3._h !== Hp || Math.abs((A3._dpr || 0) - dpr) > 0.012) {
    A3._w = Wp; A3._h = Hp; A3._dpr = dpr;
    renderer.setPixelRatio(dpr); renderer.setSize(Wp, Hp, false); _aqSyncCanvasCss(A3.canvas, Wp, Hp); cam.aspect = Wp / Hp; cam.updateProjectionMatrix();
  }

  /* --- v10.9(?v=40): 3/4 옆 수족관 카메라 — logical (x,y) → world (X,Y), z=0 수영 평면을 수평선 아래 ~15° 내려다본다 --- */
  const aw = (G.aqLayout && G.aqLayout.w) || 440, ah = (G.aqLayout && G.aqLayout.h) || 720;
  let scale = G.scale || (aw / 600);
  /* v60(#51274): 성장 연동 확장 줌아웃 — 플레이어가 커질수록(G.size 77 → 136.5) 수조 천장(SURF_Y 15.5)을 함께 활용해
     viewH 상한을 18.25 → 23.25 world(+27%) 로 넓힌다. 2D 이름표(aqScreen)와 1:1 정합을 위해 확장 배율은 G.scale 에
     되반영하고, 카메라는 수면 천장(SURF_Y-0.30)·해저 바닥(BED_Y+0.15) 클램프 안에서만 움직인다(수면 위로 절대 안 올라감). */
  const TANK_TOP = SURF_Y - 0.30, TANK_BOT = BED_Y + 0.15, TANK_H = TANK_TOP - TANK_BOT;
  const _gzP = Math.max(0, Math.min(1, ((G.size || 0) - GROW_ZOOM_START) / (GROW_ZOOM_END - GROW_ZOOM_START)));
  const _gzEase = _gzP * _gzP * (3 - 2 * _gzP);
  const growZoom = 1 + (TANK_H / VIEW_H_BASE - 1) * _gzEase;   /* 1 → 1.274 */
  const growOn = (G.autoZoom == null) && growZoom > 1.0005; /* v92(#54991): v106 autoZoom(하한 0.22×) × 수동 zoomMul 이 이미 G.scale 에 반영 → 성장 확장 줌아웃 이중 적용 금지 */
  if (growOn) {
    scale = scale / growZoom;
    try { if (Math.abs((G.scale || 0) - scale) > 0.0002) G.scale = scale; } catch (e) {}
  }
  /* v50(#48547): 고레벨(200cm+)에서도 시야가 수면 위 하늘·해저 밖 남색을 절대 비추지 못하게 강제 클램프 */
  let viewHpx = ah / Math.max(0.05, scale);
  let viewH = viewHpx * S;
  /* v127(#58549): 최소 축소(최대 시야)에서도 해저 바닥이 항상 하단 FLOOR_LOOK 만큼 보이게 — 상한을 (수조 높이)/(1-FLOOR_LOOK) 로 확장(v106 AQ_VIEW_MAX_LOG 와 1:1) */
  const maxViewH = (V106 && V106.aquaRel && V106.aquaRel.viewMaxW) ? V106.aquaRel.viewMaxW : (TANK_H / (1 - FLOOR_LOOK));
  if (viewH > maxViewH) { viewH = maxViewH; viewHpx = viewH / S; }
  const fovRad = 38 * Math.PI / 180;
  const H = (viewH * Math.cos(CAM_PITCH)) / (2 * Math.tan(fovRad / 2));   /* z=0 평면까지의 거리 */
  const camYOff = Math.min(H * Math.sin(CAM_PITCH), 5.4);                /* 카메라가 수면(SURF_Y) 위로 올라가지 않게 캡 */
  let cx = (G.camX - AWW / 2) * S; let cy = (AWH / 2 - G.camY) * S;
  /* v150(#66552): 카메라 좌표 NaN/Infinity 방어 — 물고기·카메라가 화면 밖으로 튀지 않게 */
  if (!isFinite(cx) || !isFinite(cy)) { cx = 0; cy = (TANK_TOP + TANK_BOT) / 2; try { G.camX = AWW / 2; G.camY = AWH / 2 - cy / S; } catch (eC) {} }
  {
    /* v116(#58484·#58546): 하단 여유 FLOOR_LOOK — 카메라 중심이 수조 바닥 아래로 viewH×0.16 더 내려가 해저 모래가 화면 하단에 보인다 (v106 aqCamLimits 와 1:1) */
    const half = viewH / 2; const loY = TANK_BOT + half - viewH * FLOOR_LOOK, hiY = TANK_TOP - half;
    /* v127(#58549): 최대 시야에서 loY≈hiY — 부동소수점으로 loY>hiY 가 되어도 (TANK_TOP+TANK_BOT)/2 가 아니라 두 한계의 중간으로 */
    const ncy = loY > hiY ? (loY + hiY) / 2 : Math.max(loY, Math.min(hiY, cy));
    if (growOn) {
      /* 확장 시야: 천장/바닥 클램프된 중심을 2D 레이어(G.camY)에도 되돌려 이름표·화면 좌표를 1:1 유지 */
      if (Math.abs(ncy - cy) > 0.0005) { try { G.camY = AWH / 2 - ncy / S; } catch (e) {} }
      const halfW = (aw / Math.max(0.05, scale)) * S * 0.5, wx0 = AWW * S * 0.5;
      const ncx = halfW >= wx0 ? 0 : Math.max(-wx0 + halfW, Math.min(wx0 - halfW, cx));
      if (Math.abs(ncx - cx) > 0.0005) { try { G.camX = ncx / S + AWW / 2; } catch (e) {} }
      cy = ncy; cx = ncx;
    } else cy = ncy;
  }
  const shx = G.shake > 0 ? Math.sin(t * 90) * 0.12 * G.shake : 0, shy = G.shake > 0 ? Math.cos(t * 80) * 0.1 * G.shake : 0;
  const camZ = H * Math.cos(CAM_PITCH);
  cam.position.set(cx + shx, cy + camYOff + shy, camZ);
  cam.lookAt(cx + shx, cy + shy, 0);
  /* v170(#44565): 수중 그라디언트 배경판이 카메라 y 를 따라간다 — 위로 올라가도 흰 띠·경계 없이 같은 톤이 이어진다 */
  try { if (A3.diorama && A3.diorama.back) A3.diorama.back.position.y = cy + shy; } catch (eBd) {}
  /* v179 병렬3: near=0.1 · far=90~566 (비율 900~5600×) → 깊이 정밀도 붕괴로 먼 산호·물고기 Z-fighting(깜빡임) → near=0.3H · far=H+250 (비율 4~35×) */
  cam.fov = 38; cam.near = Math.max(0.2, H * 0.3); cam.far = Math.max(60, H + 250); cam.updateProjectionMatrix();
  /* v141(#43897): 이번 프레임의 실제 카메라 상태 — 이름표(labelAnchors)가 같은 값으로 투영한다(shake 포함) */
  { const _cn = A3.camNow || (A3.camNow = {}); _cn.cx = cx + shx; _cn.cy = cy + shy; _cn.camOff = camYOff; _cn.camZ = camZ; _cn.tanHalf = Math.tan(fovRad / 2); _cn.aspect = cam.aspect || (Wp / Hp); } /* v179: 프레임별 객체 할당 0 */
  /* v95(#55298): 아쿠아 줌아웃 안개 완치 — 멀리 축소할수록 카메라 거리(H ≈ camZ)가 멀어져 FogExp2 가 '나'와 주변 물고기까지 뿌옇게 삼키던 버그.
     FogExp2 밀도를 카메라 거리에 반비례(× FOG_REF_DIST / H)시켜 수영 평면(z=0)의 안개 광학 농도 density×H 를 항상 일정하게 맞춘다 → 0.12× 까지 줌아웃해도 나·주변은 쨍하게, 먼 산호초만 은은하게. */
  if (scene.fog) {
    const _bd = A3.tankFogD || ((A3.biome && A3.biome.fogD) || 0.022);
    scene.fog.density = Math.max(0.0004, Math.min(0.09, _bd * (FOG_REF_DIST / Math.max(1, H))));
  }
  /* v93(#55048): 넓은 바다 — 그림자 카메라(±16)가 플레이어를 따라가게 */
  if (A3.sun) { A3.sun.position.set(cx + 4.5, cy + 16, 10); A3.sun.target.position.set(cx, cy - 2, 0); try { A3.sun.target.updateMatrixWorld(); } catch (e) {} }
  const pitchDeg = Math.atan2(camYOff, camZ) * 180 / Math.PI;
  { const _inf = A3.camInfo || (A3.camInfo = { tank: {} }); _inf.H = +H.toFixed(2); _inf.cx = +cx.toFixed(2); _inf.cy = +cy.toFixed(2); _inf.cz = +cy.toFixed(2); _inf.viewHpx = Math.round(viewHpx); _inf.viewH = +viewH.toFixed(2); _inf.pitchDeg = +pitchDeg.toFixed(1); _inf.growZoom = +growZoom.toFixed(3); _inf.tank.top = TANK_TOP; _inf.tank.bot = TANK_BOT; _inf.fogD = scene.fog ? +scene.fog.density.toFixed(5) : null; _inf.zoomEff = +(G.zoomEff || 1).toFixed(3); }
  /* 화면 밖 컬링 범위 (월드 단위) */
  const vwU = (aw / Math.max(0.05, scale)) * S, vhU = viewH;
  const hx = vwU * 0.5 + 1.2, hy = vhU * 0.5 + 1.6;
  const inView = (wx, wy) => (wx > cx - hx && wx < cx + hx && wy > cy - hy && wy < cy + hy);

  /* --- v89: FRENZY 골든 수조 빛 — 바이옴 팔레트를 황금빛으로 부드럽게 보간/원복 --- */
  try {
    const fzGoal = (G.frenzy && !G.over) ? 1 : 0;
    A3.fzAmt = (A3.fzAmt || 0) + (fzGoal - (A3.fzAmt || 0)) * Math.min(1, dt * 5.5);
    const fz = A3.fzAmt;
    /* v89: FRENZY 황금 수조 빛 DOM 오버레이 (screen 합성) */
    try {
      if (!A3.fzGlowEl || !A3.fzGlowEl.parentNode) { const st0 = A3.canvas && A3.canvas.parentNode; if (st0) { const el0 = document.createElement('div'); el0.className = 'a3-fz-glow'; el0.setAttribute('aria-hidden', 'true'); st0.appendChild(el0); A3.fzGlowEl = el0; } }
      if (A3.fzGlowEl) { const _fzOp = (Math.max(0, Math.min(1, fz)) * 0.16).toFixed(3); if (A3._fzOp !== _fzOp) { A3._fzOp = _fzOp; A3.fzGlowEl.style.opacity = _fzOp; } } /* v91: 화면 전체 노랑 → 은은한 가장자리 틴트(≤0.16) · v150: 값이 바뀔 때만 DOM 쓰기 */
    } catch (e3) {}
    const bm = A3.biome;
    if (bm) {
      if (!A3._fzc) { A3._fzc = new THREE.Color(); A3._fzc2 = new THREE.Color(); }
      const c0 = A3._fzc, c1 = A3._fzc2;
      if (fz > 0.003) {
        /* v91(?v=92): 과한 노란 클리핑 → 따뜻한 햇살 골드로 절제 (보간량 ×0.38 · 강도 소폭만) */
        const pulse = 0.90 + 0.10 * Math.sin(t * 9);
        const fzl = fz * 0.38;
        if (A3.sun) { c0.setHex(bm.sun); c1.setHex(0xffdf8a); A3.sun.color.copy(c0).lerp(c1, fzl); A3.sun.intensity = +(bm.sunInt * 1.50 * (1 + fz * 0.16 * pulse)).toFixed(3); }
        if (A3.hemi) { c0.setHex(bm.hemiSky); c1.setHex(0xfff3d0); A3.hemi.color.copy(c0).lerp(c1, fzl); c0.setHex(bm.hemiGround); c1.setHex(0xf0c060); A3.hemi.groundColor.copy(c0).lerp(c1, fzl); A3.hemi.intensity = +(bm.hemiInt * 0.78 * (1 + fz * 0.10)).toFixed(3); }
        const _tp = A3.tankPal || bm;
        if (scene.fog) { c0.setHex(_tp.fog != null ? _tp.fog : bm.fog); c1.setHex(0xfff0b0); scene.fog.color.copy(c0).lerp(c1, fz * 0.32); }
        if (scene.background && scene.background.isColor) { c0.setHex(_tp.bg != null ? _tp.bg : bm.bg); c1.setHex(0xfff0b0); scene.background.copy(c0).lerp(c1, fz * 0.28); }
        if (A3.surface && A3.surface.material) { c0.setHex(_tp.surface != null ? _tp.surface : bm.surface); c1.setHex(0xfff2c0); A3.surface.material.color.copy(c0).lerp(c1, fzl); }
        if (A3.floor && A3.floor.material && A3.floor.material.color) { c0.setHex(_tp.sand != null ? _tp.sand : bm.sand); c1.setHex(0xffedb8); A3.floor.material.color.copy(c0).lerp(c1, fz * 0.30); }
        if (A3.vignette && A3.vignette.material && A3.vignette.material.color) { c0.setHex(_tp.vignette != null ? _tp.vignette : bm.vignette); c1.setHex(0xf4b63f); A3.vignette.material.color.copy(c0).lerp(c1, fz * 0.50); }
        if (A3.backdrop && A3.backdrop.material && A3.backdrop.material.color) { c0.setHex(_tp.backdrop != null ? _tp.backdrop : bm.backdrop); c1.setHex(0xe6cc80); A3.backdrop.material.color.copy(c0).lerp(c1, fz * 0.28); }
        if (A3.skirt && A3.skirt.material && A3.skirt.material.color) { c0.setHex(_tp.skirt != null ? _tp.skirt : bm.skirt); c1.setHex(0xd9c070); A3.skirt.material.color.copy(c0).lerp(c1, fz * 0.28); }
        if (A3.rayMat && A3.rayMat.color) { c0.setHex(_tp.ray != null ? _tp.ray : bm.ray); c1.setHex(0xffe08a); A3.rayMat.color.copy(c0).lerp(c1, fzl); }
        try { if (A3.causticMat) { c0.setHex(0xfffbe0); c1.setHex(0xffdf80); A3.causticMat.color.copy(c0).lerp(c1, fzl); } } catch (e2) {}
        A3._fzWas = true;
      } else if (A3._fzWas) {
        /* v168: FRENZY 종료 후 밝은 유리 수조 팔레트로 복귀 (tankPal 우선) */
        const _tp = A3.tankPal;
        A3._fzWas = false;
        if (_tp) {
          if (A3.sun) { A3.sun.color.setHex(0xfffbe8); A3.sun.intensity = 1.55; }
          if (A3.hemi) { A3.hemi.color.setHex(0xffffff); A3.hemi.groundColor.setHex(0xa9dcf5); A3.hemi.intensity = 0.78; }
          if (scene.fog) scene.fog.color.setHex(_tp.fog);
          if (scene.background && scene.background.isColor) scene.background.setHex(_tp.bg);
          if (A3.surface && A3.surface.material) A3.surface.material.color.setHex(_tp.surface);
          if (A3.floor && A3.floor.material && A3.floor.material.color) A3.floor.material.color.setHex(_tp.sand);
          if (A3.vignette && A3.vignette.material && A3.vignette.material.color) A3.vignette.material.color.setHex(_tp.vignette);
          if (A3.backdrop && A3.backdrop.material && A3.backdrop.material.color) A3.backdrop.material.color.setHex(_tp.backdrop);
          if (A3.skirt && A3.skirt.material && A3.skirt.material.color) A3.skirt.material.color.setHex(_tp.skirt);
          if (A3.rayMat && A3.rayMat.color) A3.rayMat.color.setHex(_tp.ray);
          try { if (A3.causticMat) A3.causticMat.color.setHex(0xfffbe0); } catch (e2) {}
        } else {
          if (A3.sun) { A3.sun.color.setHex(bm.sun); A3.sun.intensity = +(bm.sunInt * 1.50).toFixed(3); }
          if (A3.hemi) { A3.hemi.color.setHex(bm.hemiSky); A3.hemi.groundColor.setHex(bm.hemiGround); A3.hemi.intensity = +(bm.hemiInt * 0.78).toFixed(3); }
          if (scene.fog) scene.fog.color.setHex(bm.fog);
          if (scene.background && scene.background.isColor) scene.background.setHex(bm.bg);
          if (A3.surface && A3.surface.material) A3.surface.material.color.setHex(bm.surface);
          if (A3.floor && A3.floor.material && A3.floor.material.color) A3.floor.material.color.setHex(bm.sand);
          if (A3.vignette && A3.vignette.material && A3.vignette.material.color) A3.vignette.material.color.setHex(bm.vignette);
          if (A3.backdrop && A3.backdrop.material && A3.backdrop.material.color) A3.backdrop.material.color.setHex(bm.backdrop);
          if (A3.skirt && A3.skirt.material && A3.skirt.material.color) A3.skirt.material.color.setHex(bm.skirt);
          if (A3.rayMat && A3.rayMat.color) A3.rayMat.color.setHex(bm.ray);
          try { if (A3.causticMat) A3.causticMat.color.setHex(bm.caustic); } catch (e2) {}
        }
      }
    }
  } catch (e) { A3.fzErr = String(e && e.message || e); }

  /* --- 환경 애니메이션 (① 툰 명암 수조) --- */
  if (A3.rayMat) A3.rayMat.opacity = (0.032 + 0.014 * Math.sin(t * 0.9) + 0.006 * Math.sin(t * 2.7)) + 0.018 * (A3.fzAmt || 0); /* v80: 햇빛 기둥 미세 변조 · v91 FRENZY 광선 절제 */
  /* v80(§16): 수면 갓레이/코스틱 반짝임 — 수면 부근 트윙클 스프라이트 */
  /* v150: 화면 밖 장식(수면 반짝임·켈프·기포·코스틱·크리처)은 갱신·렌더 스킵 — 저사양 폰 FPS↑ (off-screen culling) */
  updateSparklesV179(t, cx, hx);
  updateReefBatches(t, cx, cy, hx, hy); /* v179: 빛줄기·켈프 흔들림·기포기둥 — InstancedMesh 배치 갱신(전: 개별 Mesh 200+개) */
  updateCritBatches(t, dt, cx, cy, hx, hy); /* v179: 원경 배경 크리처·문어 — 병합 인스턴스 배치 갱신 */
  for (let i = 0; i < (A3.creatures || []).length; i++) {
    const c = A3.creatures[i]; const o = c.o; if (!o) continue;
    { const _mx = Math.abs(c.amp || 0) + 6.2; const _cx0 = (c.x0 != null ? c.x0 : o.position.x), _cy0 = (c.y0 != null ? c.y0 : o.position.y); const _cIn = (_cx0 > cx - hx - _mx && _cx0 < cx + hx + _mx && _cy0 > cy - hy - 4.5 && _cy0 < cy + hy + 4.5); if (o.visible !== _cIn) o.visible = _cIn; if (!_cIn) continue; }
    if (c.ent && c.ent.mixer) { try { c.ent.mixer.update(dt * (c.animRate || 1)); } catch (eM) {} }
    const a = t * 0.16 + c.ph;
    if (c.kind === 'swimX') {
      o.position.x = c.x0 + Math.sin(a) * c.amp;
      o.position.y = c.y0 + Math.sin(t * 0.55 + c.ph) * 0.26;
      const ty = (Math.cos(a) >= 0 ? 1 : -1) * Math.PI / 2;
      let dy = ty - (c.yaw == null ? ty : c.yaw); while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      c.yaw = (c.yaw == null ? ty : c.yaw + dy * Math.min(1, dt * 1.4));
      o.rotation.y = c.yaw; o.rotation.z = Math.sin(t * 0.55 + c.ph) * 0.05;
    } else if (c.name === 'seahorse') {
      /* v148(#65816): 해마 — 제자리 상하 부유(bob) + S자 기울기 + 미세 앞뒤 흔들림(꼬리·지느러미는 idle 클립이 펄럭임) */
      o.position.y = c.y0 + Math.sin(t * 1.35 + c.ph) * 0.30 + Math.sin(t * 0.55 + c.ph) * 0.12;
      o.position.x = c.x0 + Math.sin(t * 0.7 + c.ph) * 0.22;
      o.rotation.z = Math.sin(t * 1.6 + c.ph) * 0.15;
      o.rotation.x = Math.cos(t * 1.1 + c.ph) * 0.10;
      o.rotation.y = c.yaw + Math.sin(t * 0.9 + c.ph) * 0.32;
    } else {
      o.position.y = c.y0 + Math.sin(t * 0.45 + c.ph) * 0.55;
      o.position.x = c.x0 + Math.sin(t * 0.2 + c.ph) * 0.5;
      o.rotation.z = Math.sin(t * 0.6 + c.ph) * 0.08;
      if (c.ent) o.rotation.y = c.yaw + Math.sin(t * 0.5 + c.ph) * 0.16;
    }
  }
  /* v179: 기포 기둥 18개는 updateReefBatches 의 bubble_stream 배치가 그린다(개별 Mesh 순회 제거) */
  updateCausticsV179(t, cx, cy, hx, hy);
  if (A3.surface) {
    const pa = A3.surface.geometry.attributes.position, base = A3.surfaceBase;
    if (pa && base) { for (let i = 0; i < pa.count; i++) { const lx = base[i * 3], lz = base[i * 3 + 1]; pa.setZ(i, Math.sin(lx * 0.42 + t * 1.6) * 0.28 + Math.cos(lz * 0.5 + t * 1.15) * 0.2); } pa.needsUpdate = true; }
    if (A3.surface.material.map) { A3.surface.material.map.offset.x = (t * 0.03) % 1; A3.surface.material.map.offset.y = (t * 0.02) % 1; }
  }
  if (A3.backdrop) { A3.backdrop.position.x = cx * 0.35; A3.backdrop.position.y = cy * 0.35; }
  if (A3.diorama && A3.diorama.back) { A3.diorama.back.position.x = cx * 0.42; A3.diorama.back.position.y = cy * 0.98; }
  if (A3.vignette) { const aspV = Wp / Hp; const vhV = 2 * Math.tan(fovRad / 2); A3.vignette.scale.set(vhV * aspV, vhV, 1); }
  if (A3.boat) { A3.boat.position.y = SURF_Y + 0.12 + Math.sin(t * 1.3) * 0.1; A3.boat.rotation.z = Math.sin(t * 0.9) * 0.06; A3.boat.position.x = 6.5 + Math.sin(t * 0.2) * 0.6; }
  if (A3.whale) { A3.whale.position.x = -11 + Math.sin(t * 0.06) * 2.2; A3.whale.position.y = 3.6 + Math.sin(t * 0.3) * 0.4; }

  /* --- 플레이어 (레벨에 따라 모델 성장: 흰동가리 → 파랑돔 → 복어 → 아귀 → 상어 → 대왕상어) --- */
  const p = G.p;
  /* v93(#55037): 장착 물고기(aquaSkin)의 실제 3D GLB 모델로 플레이어 렌더 — 부화/장착 즉시 교체
     v114(#57745·#57748): 키는 fishId_variant 컬렉션 키 → 종(fishId)으로 GLB 선택 + 변종(variant)으로 재질 변색 */
  if (A3._skinKey !== G.aquaSkin) { A3._skinKey = G.aquaSkin; A3._skinInfo = (function(){ const k = G.aquaSkin; if (!k) return null; try { if (V106 && V106.aquaVariants && V106.aquaVariants.parse) return V106.aquaVariants.parse(k); } catch (e) {} const s = String(k); const i = s.lastIndexOf('_'); if (i > 0) { const v = s.slice(i + 1); if (v === 'common' || v === 'rare' || v === 'legendary' || v === 'mythic') return { fishId: s.slice(0, i), variant: v }; } return { fishId: s, variant: 'common' }; })(); } /* v179: 스킨 문자열 파싱 캐시 — 프레임 할당 0 */
  const _skinInfo = A3._skinInfo;
  const _skinBase = _skinInfo ? _skinInfo.fishId : null;
  const _skinVar = _skinInfo ? _skinInfo.variant : 'common';
  const _spG = (_skinBase && SP_GLB[_skinBase] && A3.fishSrc[SP_GLB[_skinBase]]) ? _skinBase : null;
  const wantVar = _spG ? _skinVar : 'common';
  /* v146(#65465): "크기만 커져야해 변하는게 아니라" — 고른 종의 GLB 가 아직 없을 때 레벨별 티어 물고기(흰동가리→파랑돔→…→대왕상어)로
     변신하던 폴백을 제거. 선택 종 템플릿이 도착하면 그 종으로 1회 바뀔 뿐, 레벨을 타고 종이 바뀌지 않는다 */
  const wantArt = _spG ? ('sp_' + _spG) : playerArtFor(1); A3.playerWantArt = wantArt; A3.playerSpecies = _spG; A3.playerVariant = wantVar; A3.playerVarKey = _skinInfo && _spG ? (_spG + '_' + _skinVar) : null;
  const _wantFile = fishFileFor(wantArt, 0);
  /* v135(#43838): '나' 물고기 사라짐 원천 방지 — (1) 새 엔티티를 먼저 만들고 성공했을 때만 교체(실패 시 기존 유지)
     (2) 템플릿 객체가 바뀌면(늦게 로드된 전설 GLB 등) 재교체 (3) 템플릿이 아직 없으면 선택한 종을 유지하고 절대 dispose 하지 않는다 */
  const _tplNow = (_wantFile && A3.fishSrc[_wantFile]) || null;
  if ((!A3.playerEnt || A3.playerArt !== wantArt || A3.playerVar !== wantVar || A3.playerEnt.tpl !== _tplNow) && _tplNow) {
    let _ne = null;
    try { _ne = buildFishEntity(_tplNow, {}); } catch (eN) { _ne = null; }
    if (_ne) {
      if (A3.playerEnt) { const old = A3.playerEnt; A3.playerEnt = null; try { disposeEnt(old); if (old._fogMats) old._fogMats.forEach(m => { try { m.dispose(); } catch (e3) {} }); } catch (e) {} }
      const ne = _ne;
      ne.yaw = Math.PI / 2; ne.pitch = 0; ne.bankRoll = 0;
      /* v95(#55298): 플레이어 물고기 전용 재질 클론 + material.fog = false — 어느 줌에서도 '나'는 안개에 뿌옇게 먹히지 않는다 */
      try {
        const fogMats = [];
        ne.model.traverse(o => {
          if (!(o.isMesh || o.isSkinnedMesh) || !o.material) return;
          if (Array.isArray(o.material)) o.material = o.material.map(m => { const c = m.clone(); c.fog = false; c.needsUpdate = true; fogMats.push(c); return c; });
          else { const c = o.material.clone(); c.fog = false; c.needsUpdate = true; o.material = c; fogMats.push(c); }
        });
        ne._fogMats = fogMats;
        /* v115: 은신 중 반투명 표시(0.55)용 — transparent 를 미리 켜 두고 opacity 만 전환 */
        try { fogMats.forEach(m => { if (m && m.name !== 'Eyes') { m.transparent = true; m.opacity = 1; m.depthWrite = true; m.visible = true; m.userData._v170Em = (m.emissive && m.emissive.getHex) ? m.emissive.getHex() : null; m.userData._v170EmI = (m.emissiveIntensity != null) ? m.emissiveIntensity : 1; } }); } catch (e5) {}
      } catch (e2) {}
      /* v114(#57745·#57748): 변종 재질 — 희귀 진주/전설 금색/신화 홀로그램 (일반은 원색 그대로) */
      try { applyVariantMats(ne, wantVar); } catch (e4) {}
      try { ne.root.visible = true; if (ne.bank) ne.bank.visible = true; if (ne.model) ne.model.visible = true; } catch (e6) {}
      A3.scene.add(ne.root); A3.playerEnt = ne; A3.playerArt = wantArt; A3.playerVar = wantVar; A3._hidVis = null;
    }
  }
  const pe = A3.playerEnt;
  const pSizePx = G.size;
  if (pe) {
    /* v135(#43838): 매 프레임 가시성 불변식 — 씬 소속·루트/내부 visible·유한한 스케일을 강제 복구해 본체 실종 0 */
    try {
      if (pe.root.parent !== A3.scene) A3.scene.add(pe.root);
      if (pe.root.visible !== true) pe.root.visible = true;
      if (pe.bank && pe.bank.visible !== true) pe.bank.visible = true;
      if (pe.model && pe.model.visible !== true) pe.model.visible = true;
    } catch (eG) {}
    let _rawLen = fishLenOf(pSizePx * ((pe.tpl && pe.tpl.visK) || 1)); /* v50: 판정 크기(size)와 1:1 — 종별 몸집 보정 visK 적용 · v115: 단일 함수 fishLenOf */
    if (!(_rawLen > 0) || !isFinite(_rawLen)) _rawLen = fishLenOf(26); /* v135: 비정상 size 방어 — 0/NaN 스케일로 사라짐 0 */
    /* v168(69640): 시각 크기 상한 — 숫자(cm)는 계속 커지지만 3D 메시는 수조 높이 42% 를 넘지 않는다 */
    let len = capVisLen(_rawLen);
    A3.visCapInfo = { raw: +_rawLen.toFixed(3), capped: +len.toFixed(3), ratio: +(_rawLen > 0 ? len / _rawLen : 1).toFixed(3), capped_: len < _rawLen - 1e-4 };
    const puff = Math.sin(Math.PI * Math.min(1, Math.max(0, (A3.chewT || 0) / 0.42)));
    /* v127(#58565): 포식 성장 scale 팝 — v106 aqGrowPopFactor 를 그대로 곱해 3D 메시가 탄성 있게 확대됐다 복원 */
    let _popF = 1;
    try { if (V106 && V106.aquaRel && V106.aquaRel.growPopFactor) _popF = V106.aquaRel.growPopFactor(G.growPopAmp || 0, G.growPopT || 0); } catch (e) {}
    A3.growPopF = _popF;
    pe.root.scale.set(len * _popF, len * (1 + puff * 0.11) * _popF, len * (1 - puff * 0.06) * _popF); /* v179: 배열 할당 0 (fishScaleVec 와 동일 식) */
    const wx = W2X(p.x), wy = W2Y(p.y);
    pe.root.position.set(wx, wy + Math.sin(t * 2.4) * 0.05, 0);
    const spd = Math.hypot(p.vx, p.vy);
    if (spd > 8) {
      /* v82: 선회 각속도에 비례한 롤 + atan2 피치 + 몸집 비례 선회 속도 (부스트 중엔 더 날렵하게 기울임) */
      /* v114(#57726): 속도 커브 반영 — 작은 물고기는 더 날래게, 큰 물고기는 묵직하게 선회 */
      swimTilt(pe, p.vx, p.vy, dt, { t: t, k: 1.55 * Math.max(0.78, Math.min(1.22, G.speedScale || 1)), sizeK: Math.max(1, (pe.tpl && pe.tpl.visK) || 1), boost: G.boostT > 0 }); /* v106(#56948): 선회 1.08→1.55 — 조작 반응속도 상향 */
    } else {
      // Turn slightly toward the viewer at rest without changing swim direction.
      const restingYaw = Math.sin(pe.yaw) >= 0 ? 1.18 : -1.18;
      pe.yaw += Math.atan2(Math.sin(restingYaw - pe.yaw), Math.cos(restingYaw - pe.yaw)) * Math.min(1, dt * 3.6);
      swimTilt(pe, 0, 0, dt, { t: t, k: 1, sizeK: 1 });
    }
    pe.root.rotation.order = 'YXZ'; pe.root.rotation.set(pe.pitch, pe.yaw, pe.bankRoll);
    pe.root.visible = true;
    /* v115: 은신처 안(작은 물고기) — v106 단일 판정 G.hidden 을 그대로 써서 반투명(0.55)으로 은은하게 표시 */
    const _hidNow = !!G.hidden;
    if (A3._hidVis !== _hidNow) {
      A3._hidVis = _hidNow; A3.hidden = _hidNow;
      try { if (pe._fogMats) pe._fogMats.forEach(m => { if (!m || m.name === 'Eyes') return; m.opacity = _hidNow ? HIDDEN_OPACITY : 1; m.depthWrite = !_hidNow;
        /* v170(#44551): 숨음 중엔 은은한 골드 자체발광으로 내 물고기를 또렷하게(해제 시 원래 emissive 복원) */
        if (m.emissive && m.userData && m.userData._v170Em != null) { if (_hidNow) { m.emissive.setHex(HIDDEN_GOLD_EM); m.emissiveIntensity = 0.42; } else { m.emissive.setHex(m.userData._v170Em); m.emissiveIntensity = m.userData._v170EmI; } }
      }); } catch (e8) {}
    }
    /* v135(#43838): 매 프레임 불변식 재확인 — 은신 중에도 0.70 미만 0(완전 투명 0), 다른 경로로 opacity 가 내려가면 즉시 복구 */
    try { const _hidOp = _hidNow ? Math.max(HIDDEN_OPACITY_MIN, HIDDEN_OPACITY) : 1; if (pe._fogMats) pe._fogMats.forEach(m => { if (!m || m.name === 'Eyes') return; if (m.visible === false) m.visible = true; if (!(m.opacity >= _hidOp - 0.001)) m.opacity = _hidOp; if (m.depthWrite === _hidNow) m.depthWrite = !_hidNow; }); } catch (e9) {}
    /* v75(#53507): 플레이어 주변 골드 발광 링(A3.playerRing) 완전 제거 — 링을 만들지도 표시하지도 않는다 (골드 '나 · XXcm' 배지는 v106 2D 라벨로 그대로 유지) */
    A3.playerRing = null;
    /* 클립: 먹방(Attack) > 부스트/빠름(Fast) > 기본(Normal) */
    if (G.eats !== A3.lastEats) { A3.lastEats = G.eats; A3.chewT = 0.42; A3Sfx.eat(G.combo || 1); setFishClip(pe, 'Attack', true, 0.04); }
    if (A3.chewT > 0) { A3.chewT -= dt; if (A3.chewT <= 0) setFishClip(pe, 'Swimming_Normal', false, 0.15); }
    else if (G.boostT > 0) setFishClip(pe, 'Swimming_Fast', false, 0.1);
    else setFishClip(pe, 'Swimming_Normal', false, 0.2);
    /* 포식자 접근(심장 소리) · 숨기: 다시마 숲 · 암석 아치 — v46(#48246): 표정 눈 오버레이 삭제 */
    const scareR = 3.3; let pred = 0, predNear = 0;
    /* v101(#55767): 심장 소리·천적 수 — size 비율(1.22×) 대신 표시 cm 단일 기준(V106.aquaRel.rel)으로 판정 */
    for (let ri = 0; ri < G.rivals.length; ri++) {
      const r = G.rivals[ri]; if (!r.alive) continue;
      const rl = (V106 && V106.aquaRel) ? V106.aquaRel.rel(G, r, ri) : null;
      if (rl ? rl.dangerous : (r.size >= G.size * 1.22)) {
        const d = Math.hypot(r.x - p.x, r.y - p.y) * S;
        if (d < scareR + (rl ? rl.rEff : r.size) * S * 2) { pred++; if (d < scareR) predNear++; }
      }
    }
    A3.predators = pred; A3.scared = predNear;
    const hid = _hidNow; A3.hidden = hid;
    if (predNear > 0 && !hid) { A3.heartbeatT -= dt; if (A3.heartbeatT <= 0) { A3.heartbeatT = 0.85; A3Sfx.heartbeat(); } } else A3.heartbeatT = 0;
    if (pe.mixer) pe.mixer.update(dt * (G.boostT > 0 ? 1.35 : (spd > 170 ? 1.12 : 1))); /* v177: 부스트·고속 헤엄 때 꼬리짓도 빠르게 */
    /* v165: '나' 은근한 후광 — 빌보드 → 3D 다면체 발광 메시(색·투명도·크기 애니메이션 유지) */
    {
      const _HS = ensureSkinHalo(G.boostT > 0 ? 0xBFF6FF : 0xFFE9BC, 0.12); /* v179: new THREE.Mesh 를 frame 밖 헬퍼로 — 프레임 본문 THREE 할당 0 */ _HS.visible = true; _HS.position.set(wx, wy + Math.sin(t * 2.4) * 0.05, -0.04);
      /* v170(#44555): 후광이 작은 물고기 주변에 거대한 회색 원(0.7 world)으로 보이던 것 → 몸집 비례(1.25×)로 조이고 더 투명하게 */
      _HS.scale.setScalar(Math.max(0.16, len * 1.25)); _HS.rotation.z = Math.sin(t * 0.8) * 0.16;
      _HS.material.opacity = _hidNow ? (0.20 + 0.04 * Math.sin(t * 5.2)) : (0.085 + 0.02 * Math.sin(t * 3.1));
      _HS.material.color.setHex(_hidNow ? 0xFFD45E : (G.boostT > 0 ? 0xBFF6FF : (G.feverT > 0 ? 0xFFF0C0 : 0xFFE9BC)));   /* v170(#44551): 숨음 중엔 은은한 골드 하이라이트로 내 물고기가 배경에 묻히지 않게 */
      /* v114(#57748): 변종별 후광 — 희귀 사파이어 · 전설 금색 · 신화에는 프레임마다 무지개 hue 회전 */
      if (wantVar === 'rare') { _HS.material.color.setHex(0x9FE6FF); }
      else if (wantVar === 'legendary') { _HS.material.color.setHex(0xFFD14D); _HS.material.opacity = 0.14 + 0.03 * Math.sin(t * 4.2); }
      else if (wantVar === 'mythic') { _HS.material.color.setHSL((t * 0.20) % 1, 0.92, 0.68); _HS.material.opacity = 0.14 + 0.03 * Math.sin(t * 5); }
      /* 변종 재질 펄스(골드/사파이어)·신화 홀로그램 hue 회전 (0 GC) */
      try { tickVariantMats(pe, wantVar, t); } catch (e6) {}
      /* 전설 골드 스파클 · 신화 무지개 스파클 3개 — 그 밖의 변종은 숨김 */
      if (A3.varSparks && A3.varSparks.length) {
        const showSp = (wantVar === 'legendary' || wantVar === 'mythic');
        for (let si = 0; si < A3.varSparks.length; si++) {
          const spk = A3.varSparks[si];
          if (!showSp) { if (spk.visible) spk.visible = false; continue; }
          const a = t * (1.3 + si * 0.22) + si * 2.094;
          const rr = Math.max(0.5, len * 1.15) + Math.sin(t * 2.1 + si * 1.7) * len * 0.16;
          spk.visible = true;
          spk.position.set(wx + Math.cos(a) * rr, wy + Math.sin(a * 1.31 + si * 1.1) * rr * 0.62, 0.05);
          spk.scale.setScalar(Math.max(0.12, len * (0.42 + 0.16 * Math.sin(t * 5.2 + si * 2.1))));
          spk.material.opacity = 0.72 + 0.24 * Math.sin(t * 4.4 + si * 1.9);
          if (wantVar === 'mythic') spk.material.color.setHSL((t * 0.20 + si * 0.333) % 1, 0.95, 0.72);
          else spk.material.color.setHex(0xFFD14D);
        }
      }
    }
    /* v170(#44553): 방패 거품 — 화면을 덮던 거대 회색 원 → 몸집에 딱 맞는 작은 시안 유리 보호막(len × 0.80)으로 축소 */
    try { updateShieldEffects(wx, wy + Math.sin(t * 2.4) * 0.05, Math.max(0.18, len * 0.80), (G.shieldN || 0) > 0, dt, t); } catch (eSh) {}
  }

  /* --- 먹이 물고기 --- */
  const seenFoods = A3._seenSet || (A3._seenSet = new Set()); seenFoods.clear(); /* v179: 프레임 Set 할당 0 */
  A3._pelN = 0; A3._fbN183 = 0; resetFoodBatchesV179();
  const splAll = A3.specialPool || (A3.specialPool = []); let spi = 0;
  for (let i = 0; i < G.foods.length; i++) {
    const f = G.foods[i]; if (f.dead) continue;
    if (f.sp) {
      if (f.sp === 'rain') { seenFoods.add(f); continue; } /* v168(44393): 폭주 알갱이는 A3.rainIM(InstancedMesh 1콜) 전담 */
      /* v179 병렬3: 먹이 펠릿(시작 14개+)은 InstancedMesh 2콜(구슬 1 + 후광 1) — 전: 펠릿마다 그룹(구슬+후광=2콜 → 28콜) */
      if (f.sp === 'pellet') {
        seenFoods.add(f);
        const pwx = W2X(f.x), pwy = W2Y(f.y);
        if (inView(pwx, pwy)) {
          const pim = A3.pelletIM, him = A3.pelletHaloIM; const pn = (A3._pelN = (A3._pelN || 0) + 1) - 1; const capP = A3.pelletCap || 64;
          if ((pim || him) && pn < capP) {
            const ps = A3._pelScr || (A3._pelScr = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color() });
            const pssc = 0.2 * (1 + 0.18 * Math.sin(t * 6 + f.phase)) * seaKNow();
            const pyy = pwy + Math.sin(t * 3 + f.phase) * 0.07;
            if (pim) { ps.p.set(pwx, pyy, 0); ps.s.setScalar(pssc); ps.m.compose(ps.p, ps.q, ps.s); pim.setMatrixAt(pn, ps.m); }
            if (him) { ps.p.set(pwx, pyy, 0); ps.s.setScalar(pssc * 0.6); ps.m.compose(ps.p, ps.q, ps.s); him.setMatrixAt(pn, ps.m); const hop = 0.12 + 0.04 * Math.sin(t * 5 + f.phase); ps.c.setRGB(1 * hop, 0.847 * hop, 0.518 * hop); him.setColorAt(pn, ps.c); }
          }
        }
        continue;
      }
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
        /* v89: 황금 보물 조개 — 반구 껍데기 + 진주 */
        const shellGeo = new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
        const shell = new THREE.Mesh(shellGeo, new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xa86a00, emissiveIntensity: 0.6, roughness: 0.26, metalness: 0.55 }));
        shell.position.y = -0.22;
        const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfffbe8, emissive: 0xfff0b0, emissiveIntensity: 0.95, roughness: 0.15, metalness: 0.1 }));
        pearl.position.y = -0.02;
        /* v103(#55892): 바다 특수 아이템 3종 — 자석 진주(청록 진주+자석 고리) · 방패 거품(초록 거품) · 별가사리(5각 황금 별) */
        const magnet = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshStandardMaterial({ color: 0x7ff3ff, emissive: 0x1cb8e8, emissiveIntensity: 0.95, roughness: 0.18, metalness: 0.35 }));
        const magnetRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.08, 8, 28), new THREE.MeshStandardMaterial({ color: 0xdffaff, emissive: 0x5fe6ff, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.4 }));
        const shield = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), new THREE.MeshStandardMaterial({ color: 0x9cffb0, emissive: 0x2ecc71, emissiveIntensity: 0.55, transparent: true, opacity: 0.42, roughness: 0.1, metalness: 0.05, depthWrite: false }));
        const shieldCore = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshBasicMaterial({ color: 0xeafff0 }));
        const starShape = new THREE.Shape();
        for (let q = 0; q < 10; q++) { const ang = -Math.PI / 2 + q * Math.PI / 5; const rr = q % 2 ? 0.34 : 0.78; if (q === 0) starShape.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr); else starShape.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
        starShape.closePath();
        const star = new THREE.Mesh(new THREE.ShapeGeometry(starShape), new THREE.MeshStandardMaterial({ color: 0xffd45e, emissive: 0xff9a1f, emissiveIntensity: 0.78, roughness: 0.28, metalness: 0.4, side: THREE.DoubleSide }));
        const halo = aq3dMesh('orb', 0xffe2a0, 0.14, 1, 5); /* v165: 특수 아이템 후광 빌보드 → 3D 다면체 발광 */
        /* v168(44391): 3D 보물 상자 — 나무 몸통·뚜껑·금장 밴드·자물쇠 (풀 1회 생성, 보물상자일 때만 표시) */
        const chest = new THREE.Group();
        const _cWoodG = new THREE.BoxGeometry(0.96, 0.56, 0.62), _cLidG = new THREE.BoxGeometry(1.0, 0.26, 0.66), _cBandG = new THREE.BoxGeometry(0.08, 0.62, 0.68), _cLockG = new THREE.BoxGeometry(0.18, 0.2, 0.06), _cTrimG = new THREE.BoxGeometry(1.02, 0.07, 0.70);
        const _cWoodM = new THREE.MeshStandardMaterial({ color: 0x9a5a22, roughness: 0.72, metalness: 0.05, emissive: 0x3a1c00, emissiveIntensity: 0.25 });
        const _cGoldM = new THREE.MeshStandardMaterial({ color: 0xffc83a, roughness: 0.32, metalness: 0.55, emissive: 0x8a5200, emissiveIntensity: 0.55 });
        const cBase = new THREE.Mesh(_cWoodG, _cWoodM); cBase.position.y = -0.08;
        const cLid = new THREE.Mesh(_cLidG, _cWoodM); cLid.position.set(0, 0.30, -0.02); cLid.rotation.x = -0.38;
        const cBand1 = new THREE.Mesh(_cBandG, _cGoldM); cBand1.position.set(-0.30, 0.0, 0);
        const cBand2 = new THREE.Mesh(_cBandG, _cGoldM); cBand2.position.set(0.30, 0.0, 0);
        const cLock = new THREE.Mesh(_cLockG, _cGoldM); cLock.position.set(0, 0.08, 0.34);
        const cTrim = new THREE.Mesh(_cTrimG, _cGoldM); cTrim.position.y = -0.34;
        chest.add(cBase, cLid, cBand1, cBand2, cLock, cTrim); chest.visible = false; g.add(chest);
        const _spGeos = [sphere.geometry, egg.geometry, box.geometry, shellGeo, pearl.geometry, magnet.geometry, magnetRing.geometry, shield.geometry, shieldCore.geometry, star.geometry, _cWoodG, _cLidG, _cBandG, _cLockG, _cTrimG];
        const _spMats = [sphere.material, egg.material, box.material, shell.material, pearl.material, magnet.material, magnetRing.material, shield.material, shieldCore.material, star.material, halo.material, _cWoodM, _cGoldM];
        g.add(sphere); g.add(egg); g.add(box); g.add(shell); g.add(pearl); g.add(magnet); g.add(magnetRing); g.add(shield); g.add(shieldCore); g.add(star); g.add(halo); g.visible = false; scene.add(g);
        try { A3.sessionGeo.push.apply(A3.sessionGeo, _spGeos); A3.sessionMats.push.apply(A3.sessionMats, _spMats); } catch (e) {}
        sm = { g: g, sphere: sphere, egg: egg, box: box, shell: shell, pearl: pearl, magnet: magnet, magnetRing: magnetRing, shield: shield, shieldCore: shieldCore, star: star, halo: halo, chest: chest, chestLid: cLid, geos: _spGeos, mats: _spMats }; splAll.push(sm);
      }
      spi++;
      sm.g.visible = true;
      const kind = f.sp; let ssc = 0.26;
      if (sm.shell) sm.shell.visible = false; if (sm.pearl) sm.pearl.visible = false; if (sm.chest) sm.chest.visible = false;
      if (sm.magnet) sm.magnet.visible = false; if (sm.magnetRing) sm.magnetRing.visible = false; if (sm.shield) sm.shield.visible = false; if (sm.shieldCore) sm.shieldCore.visible = false; if (sm.star) sm.star.visible = false;
      if (kind === 'pellet') { ssc = 0.2 * (1 + 0.18 * Math.sin(t * 6 + f.phase)); sm.sphere.visible = true; sm.egg.visible = false; sm.box.visible = false; sm.sphere.material.color.setHex(0xffe9a8); sm.halo.material.color.setHex(0xffd884); sm.halo.material.opacity = 0.12 + 0.04 * Math.sin(t * 5 + f.phase); sm.halo.scale.setScalar(0.6); }
      else if (kind === 'egg') { ssc = 0.42; sm.sphere.visible = false; sm.egg.visible = true; sm.box.visible = false; sm.halo.material.color.setHex(0xff9ad8); sm.halo.material.opacity = 0.14 + 0.04 * Math.sin(t * 4 + f.phase); sm.halo.scale.setScalar(1.0); sm.egg.rotation.y = t * 1.4; }
      else if (kind === 'shell') { /* v89: 황금 보물 조개 — 반짝이는 황금 껍데기 + 진주 */ ssc = 0.66; sm.sphere.visible = false; sm.egg.visible = false; sm.box.visible = false; if (sm.shell) sm.shell.visible = true; if (sm.pearl) sm.pearl.visible = true; sm.halo.material.color.setHex(0xffe066); sm.halo.material.opacity = 0.16 + 0.04 * Math.sin(t * 5 + f.phase); sm.halo.scale.setScalar(1.45); if (sm.shell) sm.shell.rotation.y = t * 0.8; if (sm.pearl) sm.pearl.position.y = -0.02 + 0.06 * Math.sin(t * 4 + f.phase); }
      else if (kind === 'magnet') { /* v103(#55892): 자석 진주 — 청록 진주 + 회전하는 자석 고리 */ ssc = 0.82; sm.sphere.visible = false; sm.egg.visible = false; sm.box.visible = false; if (sm.magnet) { sm.magnet.visible = true; sm.magnet.scale.setScalar(1 + 0.07 * Math.sin(t * 5 + f.phase)); } if (sm.magnetRing) { sm.magnetRing.visible = true; sm.magnetRing.rotation.z = t * 2.2; sm.magnetRing.rotation.x = Math.sin(t * 1.7) * 0.4; } sm.halo.material.color.setHex(0x7ff3ff); sm.halo.material.opacity = 0.16 + 0.04 * Math.sin(t * 5 + f.phase); sm.halo.scale.setScalar(1.35); }
      else if (kind === 'shield') { /* v103(#55892): 방패 거품 — 초록 반투명 거품 + 흰 핵 */ ssc = 0.8; sm.sphere.visible = false; sm.egg.visible = false; sm.box.visible = false; if (sm.shield) { sm.shield.visible = true; sm.shield.scale.setScalar(1 + 0.05 * Math.sin(t * 4 + f.phase)); } if (sm.shieldCore) { sm.shieldCore.visible = true; sm.shieldCore.scale.setScalar(1 + 0.1 * Math.sin(t * 6 + f.phase)); } sm.halo.material.color.setHex(0x8ce690); sm.halo.material.opacity = 0.14 + 0.04 * Math.sin(t * 4 + f.phase); sm.halo.scale.setScalar(1.45); }
      else if (kind === 'star') { /* v103(#55892): 별가사리 — 5각 황금 별 */ ssc = 0.68; sm.sphere.visible = false; sm.egg.visible = false; sm.box.visible = false; if (sm.star) { sm.star.visible = true; sm.star.rotation.z = Math.sin(t * 2.1 + f.phase) * 0.35 + t * 0.7; sm.star.scale.setScalar(1 + 0.08 * Math.sin(t * 5 + f.phase)); } sm.halo.material.color.setHex(0xffd45e); sm.halo.material.opacity = 0.16 + 0.04 * Math.sin(t * 5 + f.phase); sm.halo.scale.setScalar(1.4); }
      else if (kind === 'chest') { /* v168(44391): 3D 보물 상자 — 금장 나무 상자, 살짝 둥실 */ ssc = 0.86; sm.sphere.visible = false; sm.egg.visible = false; sm.box.visible = false; if (sm.chest) { sm.chest.visible = true; sm.chest.rotation.y = Math.sin(t * 1.4 + f.phase) * 0.22; if (sm.chestLid) sm.chestLid.rotation.x = -0.38 + Math.sin(t * 3 + f.phase) * 0.06; } sm.halo.material.color.setHex(0xffd45e); sm.halo.material.opacity = 0.16 + 0.04 * Math.sin(t * 4 + f.phase); sm.halo.scale.setScalar(1.55); }
      else { ssc = 0.52; sm.sphere.visible = false; sm.egg.visible = false; sm.box.visible = true; sm.halo.material.color.setHex(0xffc83a); sm.halo.material.opacity = 0.14 + 0.04 * Math.sin(t * 4 + f.phase); sm.halo.scale.setScalar(1.2); sm.box.rotation.y = Math.sin(t * 1.6 + f.phase) * 0.45; sm.box.rotation.z = Math.sin(t * 2.1) * 0.08; }
      sm.g.position.set(swx, swy + Math.sin(t * 3 + f.phase) * 0.07, 0); sm.g.scale.setScalar(ssc * seaKNow()); /* v146(#65465): 특수 아이템도 바다 배율 1:1 */
      continue;
    }
    seenFoods.add(f);
    const wx = W2X(f.x), wy = W2Y(f.y);
    const vis = inView(wx, wy);
    let ent = A3.foodEnts.get(f);
    /* v179 병렬3: 일반 먹이 물고기 = InstancedMesh(종별 1콜) — 스킨드 개체(수십 콜) 대신 */
    if (!ent) {
      const key = f.sk || (f.gold ? 'gold' : f.type); const file = fishFileFor(key, (i + (G.stage | 0)) | 0);
      const tpl = file ? A3.fishSrc[file] : null; if (!tpl) continue;
      if (!(f.gold || f.fzGold || f.rainbow) && fishBatchGeo(tpl)) {
        if (f._bf == null) { f._bf = { yaw: Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2, pitch: 0, bankRoll: 0, bank: null, phase: f.phase || 0 }; const _bArr0 = FISH_MAP[f.gold ? 'gold' : f.type]; f._bK = (_bArr0 && A3.fishSrc[_bArr0[0]] && A3.fishSrc[_bArr0[0]].visK) || 1; }
        if (vis) {
          const _fb = foodBatchOf(file, tpl);
          /* v183: 모바일은 일반 먹이 배치를 종별 1마리·총 12마리로 제한(삼각형 상한) — 남는 먹이는 그리지 않고 건넌다(스킨드 폴백 생성 금지) */
          const _mobF = _aqMob183(); const _fbCap = _mobF ? _aqFoodPer183() : (_fb ? _fb.cap : 0);
          if (_fb && _fb.n < _fbCap && (!_mobF || (A3._fbN183 || 0) < _aqFoodMax183())) {
            const _rec = f._bf;
            swimTilt(_rec, f.vx || 0, f.vy || 0, dt, { t: t + (f.phase || 0) * 0.3, k: 0.95, sizeK: 0.9, moveTh: 4 });
            const _fsc = fishLenOf(f.r * (f._bK || 1) * seaKNow());
            const _FS = A3._fbScr || (A3._fbScr = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3() });
            _FS.p.set(wx, wy + Math.sin(t * 3 + f.phase) * 0.09, 0); _FS.e.set(_rec.pitch || 0, _rec.yaw, _rec.bankRoll || 0); _FS.q.setFromEuler(_FS.e); _FS.s.setScalar(_fsc);
            _FS.m.compose(_FS.p, _FS.q, _FS.s); _fb.im.setMatrixAt(_fb.n++, _FS.m); A3._fbN183 = (A3._fbN183 || 0) + 1;
            continue;
          }
          if (_mobF) continue;
        } else continue;
      }
      if (!vis) continue;
      ent = buildFishEntity(tpl, {}); if (!ent) continue;
      ent.file = file; ent.sizePx = f.r; ent.yaw = Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2; ent.pitch = 0; ent.bankRoll = 0;
      /* v120(#59620): 종(f.sk)마다 visK 가 달라도 화면 크기 = 기존 타입 기준 eff(표시 cm) 1:1 — 종만 바뀌고 크기 밸런스는 그대로 */
      const _bArr = FISH_MAP[f.gold ? 'gold' : f.type]; const _bK = (_bArr && A3.fishSrc[_bArr[0]] && A3.fishSrc[_bArr[0]].visK) || 1;
      ent.bK = _bK; /* v146(#65465): 바다 배율(seaK)을 매 프레임 곱해 크기 갱신 */
      ent.root.scale.setScalar(fishLenOf(f.r * _bK * seaKNow())); scene.add(ent.root);
      if (f.gold || f.fzGold) { try { const gs = new THREE.Mesh(aq3dGeo('orb'), aq3dMat(f.rainbow ? 0xffffff : (f.sapphire ? 0x66d0ff : (f.fzGold ? 0xffe066 : 0xffd84a)), 0.16)); /* v165: 황금/무지개 오라 빌보드 → 3D 다면체 발광 */ gs.scale.setScalar(f.rainbow ? 0.9 : (f.fzGold ? 0.6 : 0.7)); gs.position.y = 0; gs.renderOrder = 5; ent.root.add(gs); ent.goldAura = gs; } catch (e) {} }
      A3.foodEnts.set(f, ent);
    }
    if (ent.vis !== vis) { ent.vis = vis; ent.root.visible = vis; }
    if (!vis) continue;
    /* v146(#65465): 치어 출발 바다 배율 — 표시 cm(aqFoodEff)과 3D 메시 크기 1:1 */
    { const _fe = f.r * (ent.bK || 1) * seaKNow(); if (!(Math.abs((ent._fe || 0) - _fe) < 0.01)) { ent._fe = _fe; ent.root.scale.setScalar(fishLenOf(_fe)); } }
    ent.root.position.set(wx, wy + Math.sin(t * 3 + f.phase) * 0.09, 0);
    const spd = Math.hypot(f.vx || 0, f.vy || 0);
    swimTilt(ent, f.vx || 0, f.vy || 0, dt, { t: t + (f.phase || 0) * 0.3, k: 0.95, sizeK: 0.9, moveTh: 4 });
    ent.root.rotation.order = 'YXZ'; ent.root.rotation.set(ent.pitch || 0, ent.yaw, ent.bankRoll || 0);
    if (spd > f.def.spd * 1.05) setFishClip(ent, 'Swimming_Fast'); else setFishClip(ent, 'Swimming_Normal');
    if (ent.goldAura) {
      /* v46(#47234): 황금 변종 = 금빛 오라 펄스 · 무지개 변종 = 회전하는 무지개 고리(눈에 확 띄게) · v89 FRENZY 황금 먹이 = 금빛 오라 */
      if (f.rainbow) { ent.goldAura.material.color.setHex(0xffffff); ent.goldAura.rotation.z = t * 1.5; ent.goldAura.material.opacity = 0.16 + 0.04 * Math.sin(t * 5); ent.goldAura.scale.setScalar(0.9 + 0.08 * Math.sin(t * 5)); }
      else if (f.fzGold) { ent.goldAura.material.color.setHex(0xffe066); ent.goldAura.rotation.z = t * 3; ent.goldAura.material.opacity = 0.16 + 0.04 * Math.sin(t * 9 + (f.phase || 0)); ent.goldAura.scale.setScalar(0.62 + 0.06 * Math.sin(t * 9 + (f.phase || 0))); }
      else { ent.goldAura.material.color.setHex(f.sapphire ? 0x66d0ff : 0xffd84a); ent.goldAura.rotation.z = t * 2; ent.goldAura.material.opacity = 0.15 + 0.04 * Math.sin(t * 6); ent.goldAura.scale.setScalar(0.7 + 0.05 * Math.sin(t * 6)); }
    }
    ent.mixer && ent.mixer.update(dt);
  }
  for (let k = spi; k < splAll.length; k++) if (splAll[k].g.visible) splAll[k].g.visible = false;
  pruneFoodEntsV179(seenFoods);
  finalizePelletsV179();
  finalizeFoodBatchesV179();

  /* --- 라이벌 8마리 --- */
  if (!A3.rivalEnts) A3.rivalEnts = [];
  for (let i = 0; i < G.rivals.length; i++) {
    const r = G.rivals[i];
    let rec = A3.rivalEnts[i];
    if (!rec || rec.obj !== r) {
      if (rec) { try { if (rec.aura) rec.aura.material.dispose(); } catch (e) {} disposeEnt(rec.ent); }
      const file = fishFileFor(r.art, i + (G.stage | 0)); const tpl = A3.fishSrc[file]; if (!tpl) continue;
      const ent = buildFishEntity(tpl, {}); if (!ent) continue;
      const src = aq3dMesh('orb', 0xff3018, 0.0, 2.2, 5); /* v165: 라이벌 경고 오라 빌보드 → 3D 다면체 발광 */ src.position.set(0, 0.12, -0.05); ent.root.add(src);
      scene.add(ent.root); rec = { ent: ent, obj: r, objArr: G.rivals, aura: src, file: file, yaw: Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2, pitch: 0, bank: 0 };
      A3.rivalEnts[i] = rec;
    }
    const ent = rec.ent; if (!ent) continue;
    const wx = W2X(r.x), wy = W2Y(r.y);
    const vis = !!r.alive && inView(wx, wy);
    if (ent.root.visible !== vis) ent.root.visible = vis;
    if (!vis) continue;
    ent.root.scale.setScalar(capVisLen(fishLenOf(r.size * ((ent.tpl && ent.tpl.visK) || 1))));
    /* v134: 멈칫 중엔 미세한 제자리 부유 — 사람처럼 잠깐 망설이는 느낌 */
    ent.root.position.set(wx, wy + Math.sin(t * 2.2 + i) * 0.06 + (r.hangT > 0 ? Math.sin(t * 11 + i * 1.7) * 0.025 : 0), 0);
    const spd = Math.hypot(r.vx || 0, r.vy || 0);
    /* v82: 라이벌 — 몸집(크기)이 클수록 선회·기울임이 완만 · v134: 성향별(e.g. 유유자적형 완만·헌터형 민첩) */
    _swimTmp.yaw = rec.yaw; _swimTmp.pitch = rec.pitch; _swimTmp.bankRoll = rec.bank; _swimTmp.bank = ent.bank; _swimTmp.phase = ent.phase || 0;
    swimTilt(_swimTmp, r.vx || 0, r.vy || 0, dt, { t: t + i * 0.4, k: 0.98 * rivalTurnK(r), sizeK: Math.max(1, (r.size || 32) / 34), moveTh: 4 });
    rec.yaw = _swimTmp.yaw; rec.pitch = _swimTmp.pitch; rec.bank = _swimTmp.bankRoll;
    ent.root.rotation.order = 'YXZ'; ent.root.rotation.set(rec.pitch || 0, rec.yaw, rec.bank || 0);
    /* v71(#52766) · v101(#55767): 붉은 오라 경고도 표시 cm 단일 기준과 1:1 — rivalCm > playerCm 이면 천적 (자체 cm 계산 복제 제거) */
    const _rel8 = (V106 && V106.aquaRel) ? V106.aquaRel.rel(G, r, i) : null;
    const bigger = _rel8 ? _rel8.dangerous : false;
    const nearP = Math.hypot(r.x - p.x, r.y - p.y);
    /* v103(#55892): 큰 천적 돌진 예고(!)·돌진 중엔 붉은 오라를 강하게 점멸 */
    if (r.dashPhase) {
      const _warn = r.dashPhase === 'warn';
      rec.aura.material.color.setHex(_warn ? 0xffb020 : 0xff3018);
      rec.aura.material.opacity = _warn ? (0.14 + 0.05 * Math.sin(t * 18 + i)) : 0.16;
      rec.aura.scale.setScalar(_warn ? 1.1 : 1.25);
    } else {
      /* v147: 큰 천적은 시야에 들어온 순간부터 붉은 오라가 펄스한다(기존 nearP<560 제한 제거 — 줌아웃한 고레벨에서도 일관) */
      rec.aura.material.color.setHex(0xff3018);
      rec.aura.material.opacity = bigger ? (0.14 + 0.04 * Math.sin(t * 7 + i)) : 0;
      rec.aura.scale.setScalar(bigger ? 0.9 : 0.62);
    }
    if (r.squash > 0.05) setFishClip(ent, 'Attack', true, 0.05); else if (r.evadeT > 0 || spd > r.spd * 1.02) setFishClip(ent, 'Swimming_Fast'); else setFishClip(ent, 'Swimming_Normal');
    /* v134: 멈칫=0.3× 느린 꼬리짓 · 급부스트 회피=1.6× 빠른 꼬리짓 */
    ent.mixer && ent.mixer.update(dt * rivalAnimRate(r));
  }
  /* v116(Audit2 #4): 라이벌 수가 줄면 꼬리 엔트리 제거 — 유령 물고기·오라 0 */
  if (A3.rivalEnts.length > G.rivals.length) { try { pruneRivalEnts(G.rivals.length); } catch (e) {} }

  /* --- v107: 같은 아쿠아 방 실제 친구 물고기 — 링 색 = 나와의 cm 관계(초록=먹이 · 노랑=대등 · 빨강=위협) --- */
  try {
    const frs = V106.aquaRoom ? V106.aquaRoom.list() : [];
    const aliveFeed = new Set();
    for (const fr of frs) {
      const fkey = fr.id || fr.name || ('f@' + fr.x + ',' + fr.y);
      aliveFeed.add(fkey);
      const wx = W2X(fr.x), wy = W2Y(fr.y);
      const vis = inView(wx, wy);
      let fe = A3.friendEnts.get(fkey);
      if (!fe) {
        if (!vis) continue;
        const file = fishFileFor(fr.art || 'clown', 1); const tpl = A3.fishSrc[file]; if (!tpl) continue;
        const ent = buildFishEntity(tpl, {}); if (!ent) continue; ent.root.scale.setScalar(fishLenOf((fr.size || 26) * ((tpl.visK) || 1))); ent.yaw = Math.PI / 2; ent.pitch = 0; scene.add(ent.root);
        let ring = null; try { ring = mkFriendRing(scene, wx, wy); } catch (e) {} /* v116(Audit2 #1): trackMat is not defined 완치 — A3.sessionMats 등록 */
        fe = { ent: ent, ring: ring }; A3.friendEnts.set(fkey, fe);
      }
      const ent = fe.ent;
      if (ent.root.visible !== vis) ent.root.visible = vis;
      if (fe.ring) fe.ring.visible = vis;
      if (!vis) continue;
      ent.root.position.set(wx, wy, 0);
      const spd = Math.hypot(fr.vx || 0, fr.vy || 0);
      if (spd > 4) { const tyaw = (fr.vx || 0) >= 0 ? Math.PI / 2 : -Math.PI / 2; let dy = tyaw - ent.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; ent.yaw += dy * Math.min(1, dt * 7); }
      ent.root.rotation.order = 'YXZ'; ent.root.rotation.set(0, ent.yaw, 0);
      ent.root.scale.setScalar(capVisLen(fishLenOf((fr.size || 26) * ((ent.tpl && ent.tpl.visK) || 1))));
      const frel = fr.rel || 'equal'; const rcol = frel === 'danger' ? 0xff4d4f : frel === 'eat' ? 0x2ce574 : 0xffe169;
      if (fe.ring) { try { fe.ring.material.color.setHex(rcol); fe.ring.material.opacity = frel === 'danger' ? (0.78 + 0.2 * Math.sin(t * 8)) : 0.85; } catch (e) {} fe.ring.position.set(wx, wy, 0.3); fe.ring.scale.setScalar(capVisLen(fishLenOf((fr.size || 26) * ((ent.tpl && ent.tpl.visK) || 1))) * 0.98 * 1.7); }
      ent.mixer && ent.mixer.update(dt);
    }
    A3.friendEnts.forEach((fe, fr) => { if (!aliveFeed.has(fr)) { try { if (fe.ring) { scene.remove(fe.ring); if (fe.ring.geometry) fe.ring.geometry.dispose(); if (fe.ring.material) fe.ring.material.dispose(); } } catch (e) {} if (fe.ent) disposeEnt(fe.ent); A3.friendEnts.delete(fr); } });
  } catch (e) {}

  /* --- 군집 물고기 떼 (boids — x/y 평면, 플레이 평면 뒤 z 고정) — v179: InstancedMesh 배치 --- */
  updateSchoolV179(t, dt, cx, cy, hx, hy);

  /* --- v168(44393): 먹이 폭주 알갱이 비 — InstancedMesh 1콜 (주황 #FF8A00 · 빨강 #FF3B30) --- */
  {
    const rim = A3.rainIM, rcap = A3.rainCap || 120;
    if (rim) {
      const rs = A3._rainScr || (A3._rainScr = { m4: new THREE.Matrix4(), p: new THREE.Vector3(), s: new THREE.Vector3(), q: new THREE.Quaternion(), c: new THREE.Color() });
      let rn = 0;
      for (let i = 0; i < G.foods.length && rn < rcap; i++) {
        const f = G.foods[i]; if (f.dead || f.sp !== 'rain') continue;
        const rwx = W2X(f.x), rwy = W2Y(f.y); if (!inView(rwx, rwy)) continue;
        rs.p.set(rwx, rwy, 0.28); const rsc = 0.26 * (1 + 0.16 * Math.sin(t * 9 + f.phase)); rs.s.set(rsc, rsc, rsc); rs.m4.compose(rs.p, rs.q, rs.s); rim.setMatrixAt(rn, rs.m4);
        rs.c.set(f.rainCol || '#FF8A00'); try { rs.c.convertSRGBToLinear(); } catch (eC) {} rim.setColorAt(rn, rs.c); rn++;
      }
      if (rim.count !== rn) { rim.count = rn; rim.visible = rn > 0; }
      if (rn > 0) { rim.instanceMatrix.needsUpdate = true; if (rim.instanceColor) rim.instanceColor.needsUpdate = true; }
      A3.rainLive = rn;
    }
  }
  /* --- 기포 (게임 기포 + 상승 기포 기둥) — v165: Sprite 124장 → InstancedMesh 1콜 3D 다면체 기포 --- */
  let bi = 0; const bim = A3.bubbleIM, bcap = A3.bubbleCap || 124;
  const _bsc = bim ? (A3._bubScr || (A3._bubScr = { m4: new THREE.Matrix4(), p: new THREE.Vector3(), s: new THREE.Vector3(), q: new THREE.Quaternion(), c: new THREE.Color() })) : null;
  const useBubble = (x, y, z, sz, op) => {
    if (!bim || bi >= bcap) return;
    const i = bi++;
    _bsc.p.set(x, y, z); _bsc.s.setScalar(sz); _bsc.m4.compose(_bsc.p, _bsc.q, _bsc.s); bim.setMatrixAt(i, _bsc.m4);
    const k = op < 0 ? 0 : (op > 1 ? 1 : op); _bsc.c.setRGB(0.80 * k, 0.96 * k, 1.0 * k); bim.setColorAt(i, _bsc.c);
  };
  for (let i = 0; i < G.bubbles.length; i++) {
    const b = G.bubbles[i]; const u = Math.min(1, b.t / b.dur); const al = Math.sin(u * Math.PI);
    /* v170(#44555): 먹기·부스트·방패 때 화면을 덮던 거대 회색 반투명 원형 구체 → 작고 투명한 진짜 기포로 축소(최대 0.20 world ≈ 4cm) */
    const bsz = Math.min(0.20, Math.max(0.03, (b.r * S) * 1.25));
    useBubble(W2X(b.x), W2Y(b.y) + u * 1.2, 0.35, bsz, Math.min(0.55, al * 0.55));
  }
  /* 상승 기포 기둥 — 해저에서 수면까지 뽀글뽀글 (v170(#44555): 크기·투명도 축소로 시야 가림 0) */
  for (let i = 0; i < 56; i++) {
    const sp = 0.12 + (i % 5) * 0.03; const ph = (t * sp + i * 0.37) % 1;
    const bx = ((i * 73) % 25 - 12) + Math.sin(t * 1.4 + i) * 0.3, bz = -1.6 + ((i * 37) % 8) * 0.4;
    useBubble(bx, -7.4 + ph * 14.8, bz, 0.045 + (i % 4) * 0.018 + ph * 0.010, Math.sin(ph * Math.PI) * 0.46);
  }
  if (bim) {
    if (bim.count !== bi) { bim.count = bi; bim.visible = bi > 0; }
    if (bi > 0) { bim.instanceMatrix.needsUpdate = true; if (bim.instanceColor) bim.instanceColor.needsUpdate = true; }
  }

  /* v80(§16): 워터 링 파동 — v179: InstancedMesh 1콜 */
  updateWavesV179(G);

  /* v175 병렬5: 아쿠아3D 그림자 — 모바일 autoUpdate=false 고정 + 8프레임(≈8Hz)마다 1회만 갱신 · 저사양(low/ultra·저FPS) OFF */
  /* v183 병렬 1: perfTier(tier183) ≥ 1 이면 모바일·데스크톱 모두 그림자 패스를 끈다(데스크톱 tier 0 은 기존 계약 그대로).
     tier 가 0 으로 돌아오면 데스크톱은 다시 켜고 1회 갱신한다. */
  try {
    const _smk = renderer.shadowMap;
    const _shT183 = (A3.tier183 | 0) >= 1;
    if (_smk && (A3._shMob || _shT183 || A3._shQ183)) {   /* _shQ183: 데스크톱도 tier 가 0 으로 돌아오면 다시 켜야 하므로 복귀까지 블록 유지 */
      if (A3._shQ === undefined || _shT183 !== !!A3._shQ183 || (A3.frames % 20) === 1) {
        const _lt = _aquaLowTier() || _shT183;
        A3._shQ183 = _shT183;
        if (A3._shQ !== _lt) { A3._shQ = _lt; if (_smk.enabled !== !_lt) { _smk.enabled = !_lt; if (!_lt) _smk.needsUpdate = true; } }
      }
      if (A3._shMob) {
        if (_smk.autoUpdate !== false) _smk.autoUpdate = false;
        if (A3._shQ) A3._shF = 0;
        else if ((A3._shF = (A3._shF || 0) + 1) >= 8) { _smk.needsUpdate = true; A3._shF = 0; }
      }
    }
  } catch (e) {}
  /* --- 렌더 --- */
  try {
    renderer.render(scene, cam);
    const ri = renderer.info.render;
    { const _ri = A3.renderInfo || (A3.renderInfo = {}); _ri.calls = ri.calls; _ri.tris = ri.triangles; _ri.dpr = +dpr.toFixed(2); _ri.ms = +P.ms.toFixed(1); _ri.fps = +(1000 / (P.ms || 16.7)).toFixed(1); _ri.dprMul = +P.dprMul.toFixed(2); _ri.geo = renderer.info.memory.geometries; _ri.tex = renderer.info.memory.textures; }
  } catch (e) { A3.failed = true; A3.reason = 'render:' + e; }
}

/* ================================================================ 8) 시작 · 정지 · 상태 */
function start(G, root){
  stop();
  A3.G = G; A3.root = root || G.root || null; A3.active = true; A3.ok = false; A3.frameNo = 0; A3.frames = 0; A3.lastEats = G.eats || 0; A3._shQ = undefined; A3._shF = 0; A3.chewT = 0; A3.fzAmt = 0; A3._fzWas = false;
  A3.playerEnt = null; A3.playerArt = null; A3.playerVar = null; A3.playerVarKey = null; A3.playerRing = null; A3.foodEnts = new Map(); A3.rivalEnts = []; A3.friendEnts = new Map(); A3.whale = null; A3.boat = null; A3.backdrop = null; A3.floor = null; A3.sessionMats = [];
  A3.shieldDome = null; A3.shieldOn = false; A3.shieldShards = [];
  A3._hidVis = null; A3.hidden = false; A3.coverCount = 0;
  A3.failed = false; A3.reason = ''; A3.renderInfo = null;
  A3.diorama = null; A3.dioramaErr = null; A3.rainIM = null; A3.rainErr = null; A3.rainLive = 0; A3.visCapInfo = null; A3.tankPal = null; A3.tankFogD = 0;
  A3.reefBatches = {}; A3.critBatches = {}; A3.schoolBatches = {}; A3.foodBatches = {}; A3.reefDrawInfo = null; A3.critDrawInfo = null; A3.causticIM = null; A3.causticMat = null; A3.beamIM = null; A3.sparkleIM = null; A3.waveIM = null; A3.pelletIM = null; A3.pelletHaloIM = null; A3._skinKey = null; A3._skinInfo = null; A3._seenSet = null;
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
  try { (A3.specialPool || []).forEach((sm) => { try { if (sm.g && sm.g.parent) sm.g.parent.remove(sm.g); } catch (e) {} try { (sm.geos || []).forEach(gg => { try { gg && gg.dispose && gg.dispose(); } catch (e2) {} }); (sm.mats || []).forEach(mm => { try { mm && mm.dispose && mm.dispose(); } catch (e2) {} }); } catch (e2) {} [sm.sphere, sm.egg, sm.box].forEach(o => { if (o) { try { o.geometry && o.geometry.dispose && o.geometry.dispose(); } catch (e2) {} try { o.material && o.material.dispose && o.material.dispose(); } catch (e2) {} } }); try { sm.halo && sm.halo.material && sm.halo.material.dispose && sm.halo.material.dispose(); } catch (e2) {} }); } catch (e) {}
  A3.specialPool = [];
  try { (A3.school || []).forEach((ent) => { if (ent && ent.ent) disposeEnt(ent.ent); }); } catch (e) {}
  /* v179: 인스턴스 배치 해제(인스턴스 버퍼만 — 공유 지오·재질은 템플릿/세션 배열이 정리) */
  try { for (const _bk in (A3.reefBatches || {})) { const _im = A3.reefBatches[_bk] && A3.reefBatches[_bk].im; if (_im) { try { if (_im.parent) _im.parent.remove(_im); _im.dispose && _im.dispose(); } catch (e) {} } } } catch (e) {}
  try { for (const _bk in (A3.critBatches || {})) { const _im = A3.critBatches[_bk] && A3.critBatches[_bk].im; if (_im) { try { if (_im.parent) _im.parent.remove(_im); _im.dispose && _im.dispose(); } catch (e) {} } } } catch (e) {}
  try { for (const _bk in (A3.schoolBatches || {})) { const _im = A3.schoolBatches[_bk] && A3.schoolBatches[_bk].im; if (_im) { try { if (_im.parent) _im.parent.remove(_im); _im.dispose && _im.dispose(); } catch (e) {} } } } catch (e) {}
  try { [A3.causticIM, A3.beamIM, A3.sparkleIM, A3.waveIM, A3.pelletIM, A3.pelletHaloIM].forEach((_im) => { if (_im) { try { if (_im.parent) _im.parent.remove(_im); _im.dispose && _im.dispose(); } catch (e) {} } }); } catch (e) {}
  try { for (const _bk in (A3.foodBatches || {})) { const _im = A3.foodBatches[_bk] && A3.foodBatches[_bk].im; if (_im) { try { if (_im.parent) _im.parent.remove(_im); _im.dispose && _im.dispose(); } catch (e) {} } } } catch (e) {}
  try { (A3.bubblePool || []).forEach((sp) => { try { if (sp.material) sp.material.dispose(); } catch (e) {} }); } catch (e) {}
  try { aq3dDisposeGeos(); } catch (e) {}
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
  A3.playerEnt = null; A3.playerArt = null; A3.playerVar = null; A3.playerVarKey = null; A3.playerRing = null; A3.foodEnts = new Map(); A3.rivalEnts = []; A3.friendEnts = new Map(); A3.school = []; A3.deco = [];
  A3.varSparks = [];
  A3.rays = []; A3.caustics = []; A3.kelps = []; A3.bubblePool = []; A3.bubbleIM = null; A3.occluders = []; A3.hideSpots = []; A3.boat = null; A3.whale = null; A3.surface = null; A3.surfaceBase = null; A3.backdrop = null; A3.floor = null;
  A3.wavePool = []; A3.surfSparkles = [];
  A3.creatures = []; A3.bubbleCols = []; A3.pendingReef = {}; A3.rayMat = null;
  A3.reefBatches = {}; A3.critBatches = {}; A3.schoolBatches = {}; A3.foodBatches = {}; A3.reefDrawInfo = null; A3.critDrawInfo = null; A3.causticIM = null; A3.causticMat = null; A3.beamIM = null; A3.sparkleIM = null; A3.waveIM = null; A3.pelletIM = null; A3.pelletHaloIM = null; A3._skinKey = null; A3._skinInfo = null; A3._seenSet = null;
  A3.shieldDome = null; A3.shieldOn = false; A3.shieldShards = []; A3.shieldShardTex = null;
  A3.diorama = null; A3.rainIM = null; A3.rainLive = 0; A3.visCapInfo = null; A3.tankPal = null;
  A3.skinSprite = null; A3.skinKey = null; A3.skirt = null; A3._hidVis = null; A3.hidden = false; A3.coverCount = 0;
  A3.G = null; A3.root = null; A3._w = 0; A3._h = 0; A3._dpr = 0; A3.lastT = 0; A3.renderInfo = null; A3.vignette = null; A3.fzAmt = 0; A3._fzWas = false; try { if (A3.fzGlowEl && A3.fzGlowEl.parentNode) A3.fzGlowEl.parentNode.removeChild(A3.fzGlowEl); } catch (e) {} A3.fzGlowEl = null;
}
function status(){
  const pe = A3.playerEnt;
  return {
    ok: !!A3.ok, active: !!A3.active, failed: !!A3.failed, reason: A3.reason || '',
    loading: !!A3.loading && !A3.ok, fishReady: A3.fishReady, fishTotal: A3.fishTotal, reefReady: A3.reefReady, reefTotal: A3.reefTotal,
    coreFishReady: A3.coreFishReady, coreReefReady: A3.coreReefReady, coreDone: !!A3.coreDone, gen: A3.gen, builds: A3.builds, stops: A3.stops,
    fishFiles: Object.keys(A3.fishSrc), reefFiles: Object.keys(A3.reefSrc),
    frames: A3.frames, cam: A3.camInfo || null, world: { aww: AWW, awh: AWH, surfY: +SURF_Y.toFixed(2), bedY: +BED_Y.toFixed(2) }, species: A3.playerSpecies || null, variant: A3.playerVariant || null, skinVariant: A3.playerVariant || null, halo: !!(A3.skinSprite && A3.skinSprite.visible),
    variant3d: { variant: A3.playerVariant || null, varKey: A3.playerVarKey || null, mats: (A3.playerEnt && A3.playerEnt.varMats ? A3.playerEnt.varMats.length : 0), sparks: (A3.varSparks || []).length, sparksVisible: (A3.varSparks || []).filter(s => s.visible).length, col: (A3.playerEnt && A3.playerEnt.varMats && A3.playerEnt.varMats[0] && A3.playerEnt.varMats[0].color) ? '#' + A3.playerEnt.varMats[0].color.getHexString() : null, metal: (A3.playerEnt && A3.playerEnt.varMats && A3.playerEnt.varMats[0] && A3.playerEnt.varMats[0].metalness != null) ? +A3.playerEnt.varMats[0].metalness.toFixed(2) : null, rough: (A3.playerEnt && A3.playerEnt.varMats && A3.playerEnt.varMats[0] && A3.playerEnt.varMats[0].roughness != null) ? +A3.playerEnt.varMats[0].roughness.toFixed(2) : null },
    ents: { player: !!pe, foods: A3.foodEnts ? A3.foodEnts.size : 0, specials: (A3.specialPool || []).filter(s => s.g && s.g.visible).length, rivals: (A3.rivalEnts || []).filter(r => r && r.ent && r.ent.root.visible).length, friends: A3.friendEnts ? A3.friendEnts.size : 0, school: (A3.school || []).length },
    school: (A3.school || []).length, godRays: A3.rays ? A3.rays.length : 0, caustics: A3.caustics ? A3.caustics.length : 0, kelps: A3.kelps ? A3.kelps.length : 0, reefObjects: A3.occluders ? A3.occluders.length : 0, hideSpots: A3.hideSpots ? A3.hideSpots.length : 0,
    /* v179 병렬3: 인스턴스 배치 실측 — reefDrawInfo.draws(정적 산호 배치 콜) · critDrawInfo(원경 크리처) · 탱크 IM 목록 */
    inst: { reef: A3.reefDrawInfo || null, crit: A3.critDrawInfo || null, reefBatches: Object.keys(A3.reefBatches || {}).length, critBatches: Object.keys(A3.critBatches || {}).length, schoolBatches: Object.keys(A3.schoolBatches || {}).length, causticIM: !!A3.causticIM, beamIM: !!A3.beamIM, sparkleIM: !!A3.sparkleIM, waveIM: !!A3.waveIM, pelletIM: !!A3.pelletIM, critterLive: (A3.creatures || []).filter(c => c && c.o).length, critterBatched: (A3.creatures || []).filter(c => c && !c.o).length, foodBatches: Object.keys(A3.foodBatches || {}).length, foodBatchDraws: A3.foodBatchDraws || 0 },
    player: pe ? { expr: A3.chewT > 0 ? 'chew' : 'normal', mood: 'normal', clip: pe.cur, yaw: +pe.yaw.toFixed(2), bank: +pe.bankRoll.toFixed(2), eyes: 'glb-iris', scale: +pe.root.scale.x.toFixed(3), art: A3.playerArt, species: A3.playerSpecies || null, variant: A3.playerVariant || null, file: pe.tpl ? pe.tpl.key : null, halo: !!(A3.skinSprite && A3.skinSprite.visible), haloOp: A3.skinSprite && A3.skinSprite.material ? +A3.skinSprite.material.opacity.toFixed(2) : null } : null,
    shield: A3.shieldDome ? { visible: !!A3.shieldDome.mesh.visible, on: !!A3.shieldOn, scale: +(A3.shieldDome.mesh.scale.x || 0).toFixed(3), shards: (A3.shieldShards || []).filter(s => s.on).length } : { visible: false, on: !!A3.shieldOn, scale: 0, shards: (A3.shieldShards || []).filter(s => s.on).length },
    /* v168(44391·44393·69640): 유리 수조 디오라마 · 먹이 폭주 비(InstancedMesh) · 시각 크기 상한 */
    diorama: A3.diorama ? { islands: A3.diorama.islands, subs: A3.diorama.subs, ships: A3.diorama.ships, stars: A3.diorama.stars, kelps: A3.diorama.kelps, pillars: A3.diorama.pillars, lights: A3.diorama.lights, back: !!A3.diorama.back } : null, dioramaErr: A3.dioramaErr || null,
    rain: { instanced: !!A3.rainIM, cap: A3.rainCap || 0, live: A3.rainLive || 0, err: A3.rainErr || null },
    visCap: A3.visCapInfo || null, tankPal: A3.tankPal || null,
    critters: (A3.creatures || []).length, critterEnts: (A3.creatures || []).filter(c => c.ent).length, critterMix: (A3.creatures || []).filter(c => c.ent && c.ent.mixer && c.ent.mixer.time > 0).length,
    scared: A3.scared || 0, predators: A3.predators || 0, hidden: !!A3.hidden, hiddenOpacity: HIDDEN_OPACITY, growPopF: +(A3.growPopF || 1).toFixed(4), hideId: (A3.G && A3.G.hideId) || null, coverCount: A3.coverCount || 0, coverBuild: A3.coverBuild || null, playerRing: false /* v75(#53507): 발광 링 제거 */, waterSurface: !!A3.surface, boat: !!A3.boat, whale: !!A3.whale,
    eyeTex: [],
    expression: 'normal', skin: (A3.G && A3.G.aquaSkin) || null, rare: (A3.G && A3.G.rareN) || 0, frenzyAmt: +(A3.fzAmt || 0).toFixed(2), fzErr: A3.fzErr || null, light: (A3.sun ? { sun: A3.sun.color.getHexString(), sunI: +A3.sun.intensity.toFixed(2), fog: (A3.scene && A3.scene.fog) ? A3.scene.fog.color.getHexString() : null, bg: (A3.scene && A3.scene.background && A3.scene.background.getHexString) ? A3.scene.background.getHexString() : null } : null),
    render: A3.renderInfo || null, dprMul: +(A3.perf ? A3.perf.dprMul : 1).toFixed(2), webglDead: !!A3.webglDead,
    biome: A3.biome ? { name: A3.biome.name, bg: '#' + A3.biome.bg.toString(16).padStart(6, '0'), fog: '#' + A3.biome.fog.toString(16).padStart(6, '0'), fogD: A3.biome.fogD } : null,
    reefDraws: Object.keys(A3.reefSrc).reduce((n, k) => n + (A3.reefSrc[k] && A3.reefSrc[k].draws || 0), 0)
  };
}
V108.aqua3D.start = start; V108.aqua3D.stop = stop; V108.aqua3D.frame = frame; V108.aqua3D.status = status; V108.aqua3D.faceStatus = V108.aqua3D.status;
/* v179: 현재 3D 캔버스 DPR (2D 오버레이 1:1 매칭용) */ V108.aqua3D.dprNow = function(){ try { return +A3._dpr || 0; } catch (e) { return 0; } };
/* v52(#14): 종별 몸집 보정 visK 조회 (v106 포식 판정에서 사용) */
V108.aqua3D.fishLenOf = fishLenOf; /* v115: cm ↔ 3D 메시 크기 단일 함수 노출 */
V108.aqua3D.visKFor = function(art, seed){ try { const k = fishFileFor(art || 'clown', seed || 0); return (k && A3.fishSrc[k] && A3.fishSrc[k].visK) || 1; } catch (e) { return 1; } };
/* v135: visK 가 '최종값'인지 — 3D 가동 중엔 템플릿이 실제로 로드된 뒤에만 true (로드 전 visK=1 로 봇 시작 크기를 고정하지 않게) */
V108.aqua3D.visKReady = function(art, seed){ try { if (!A3.active) return true; const k = fishFileFor(art || 'clown', seed || 0); return !!(k && A3.fishSrc[k]); } catch (e) { return true; } };
V108.aqua3D.biomeFor = biomeFor; V108.aqua3D.BIOMES = BIOMES;
V108.aqua3D.playerVisKFor = function(lv, sp){ try { const art = (sp && SP_GLB[sp] && A3.fishSrc[SP_GLB[sp]]) ? ('sp_' + sp) : playerArtFor(1); const k = fishFileFor(art, 0); return (k && A3.fishSrc[k] && A3.fishSrc[k].visK) || 1; } catch (e) { return 1; } };
/* v73(#53201): 아트키 → 실제 3D GLB 키 1:1 조회 (이름·모델 일치 검증용) */
V108.aqua3D.modelFor = function(art, seed){ try { return fishFileFor(art || 'clown', seed || 0); } catch (e) { return null; } };
V108.aqua3D.fishMap = function(){ try { return JSON.parse(JSON.stringify(FISH_MAP)); } catch (e) { return null; } };
/* v141(#43897): 이름표 앵커 — 3D 물고기 머리 꼭대기의 화면 CSS px 좌표(플레이어·라이벌).
   v106 aqDrawLabels 가 이 값을 2D 캔버스의 실제 표시 박스로 환산해 이름표를 머리 꼭대기 6~10px 위에 붙인다. */
V108.aqua3D.labelAnchors = function(){
  try {
    const G = A3.G; if (!G || !A3.ok || !A3.camNow || !A3.canvas) return null;
    const rect = A3.canvas.getBoundingClientRect ? A3.canvas.getBoundingClientRect() : null;
    if (!rect || !(rect.width > 0) || !(rect.height > 0)) return null;
    const cam = A3.camNow;
    /* v183 병렬 1: 매 프레임 객체·배열 할당 0 — 스크래치(_anScr) 재사용 (반환 구조·값은 동일) */
    const out = A3._anScr || (A3._anScr = { rect: { left: 0, top: 0, width: 0, height: 0 }, player: null, rivals: [] });
    out.rect.left = rect.left; out.rect.top = rect.top; out.rect.width = rect.width; out.rect.height = rect.height;
    const fill = function(dst, entity, yScale){
      if (!entity || !entity.root || !entity.tpl) return null;
      const pos = entity.root.position;
      const dimY = (entity.tpl.dims && entity.tpl.dims[1]) || 0.5;
      const halfH = 0.5 * Math.abs(yScale || 0) * dimY * 1.15;   /* buildFishEntity 의 bank.scale.y(1.15) 반영 — 실제 3D 몸 높이의 반 */
      const c = aq3dProjCss(pos.x, pos.y, 0, cam, rect);
      const t = aq3dProjCss(pos.x, pos.y + halfH, 0, cam, rect);
      if (!c || !t) return null;
      dst.x = c.x; dst.y = c.y; dst.topY = t.y; dst.halfH = halfH;
      return dst;
    };
    const pe = A3.playerEnt;
    if (pe && pe.root) out.player = fill(out.player || (out.player = {}), pe, pe.root.scale ? pe.root.scale.y : 0); else out.player = null;
    const re = A3.rivalEnts || []; const rv = out.rivals; rv.length = re.length;
    for (let i = 0; i < re.length; i++) {
      const rec = re[i];
      if (!rec || !rec.ent || !rec.ent.root || rec.ent.root.visible === false) { rv[i] = undefined; continue; }   /* 화면 밖 컬링된 라이벌은 앵커 없음 → 2D 폴백 */
      rv[i] = fill(rv[i] || (rv[i] = {}), rec.ent, rec.ent.root.scale ? rec.ent.root.scale.y : 0) || undefined;
    }
    return out;
  } catch (e) { return null; }
};
if (V106) { V106.aqua3D = V108.aqua3D; }
/* 테스트 편의: 표정 강제 + 프로브 */
V108.aquaDebug = {
  /* v183 병렬 1: 아쿠아 perfTier(tier183)·모바일 상한·그림자 상태 검증 훅 */
  v185: { profile: _aqGfxProfile, mobLevel: _aqMobLevel, reefCap: _aqReefCap183, critCap: _aqCritCap183, schoolCap: _aqSchoolCap183, foodPer: _aqFoodPer183, foodMax: _aqFoodMax183, dprQualityCap: _aquaDprQualityCap, dprV179: _aquaDprV179, lowTier: _aquaLowTier, islandTris: function(v){ try { const g = buildIslandGeo(v); return g.index ? g.index.count / 3 : ((g.attributes && g.attributes.position) ? g.attributes.position.count / 3 : 0); } catch (e) { return 0; } } },
  v183: { islandTris: function(v){ try { const g = buildIslandGeo(v); return g.index ? g.index.count / 3 : ((g.attributes && g.attributes.position) ? g.attributes.position.count / 3 : 0); } catch (e) { return 0; } }, reefCap: _aqReefCap183, mob183: _aqMob183, tier: function(){ return A3.tier183 | 0; }, shadowState: function(){ const r = A3.renderer; return r && r.shadowMap ? { enabled: !!r.shadowMap.enabled, autoUpdate: !!r.shadowMap.autoUpdate, _shQ: A3._shQ } : null; }, setTier: function(t){ if (!A3._t183) A3._t183 = { tier: 0, slowAcc: 0, fastAcc: 0 }; A3._t183.tier = t | 0; A3.tier183 = t | 0; return A3.tier183; } },
  /* v179 병렬3: 드로우콜·그림자·DPR·Z-fighting 단위 검증용 내부 훅 */
  v179: { A3: A3, mergeFishTemplate: mergeFishTemplate, fishAtlasMat: fishAtlasMat, fishAtlasTex: fishAtlasTex, _fClamp01: _fClamp01, _fishToonMesh: _fishToonMesh, _mergePrimList: _mergePrimList, _aquaDprV179: _aquaDprV179, _aquaDprQualityCap: _aquaDprQualityCap, _aquaLowTier: _aquaLowTier, _aqVpH: _aqVpH, _aqVpW: _aqVpW, _aquaIsMobile: _aquaIsMobile, _aqSyncCanvasCss: _aqSyncCanvasCss, reefBatchAdd: reefBatchAdd, reefBatchSync: reefBatchSync, updateReefBatches: updateReefBatches, spawnCritterBatch: spawnCritterBatch, updateCritBatches: updateCritBatches, fishBatchGeo: fishBatchGeo, schoolBatchAdd: schoolBatchAdd, updateSchoolV179: updateSchoolV179, updateSparklesV179: updateSparklesV179, updateWavesV179: updateWavesV179, updateCausticsV179: updateCausticsV179, applyVariantMats: applyVariantMats, popCandy: popCandy, prepareFishTemplate: prepFishTemplate, prepareReefTemplate: prepReefTemplate, spawnCritter: spawnCritter, reefSpawn: reefSpawn, buildScene: buildScene, ensureSkinHalo: ensureSkinHalo, finalizePelletsV179: finalizePelletsV179 },
  status(){ return status(); },
  /* v141(#43897): 이름표 투영 순수 함수(노드 테스트용) */
  camStateFor(o){ return aq3dCamStateFor(o || {}); },
  projCss(wx, wy, wz, cam, rect){ return aq3dProjCss(wx, wy, wz, cam, rect); },
  /* v52(#14): 종별 몸집 보정 visK 노출 — 포식 판정을 시각 크기와 1:1 일치 */
  visKFor(art, seed){ try { const k = fishFileFor(art || 'clown', seed || 0); return (k && A3.fishSrc[k] && A3.fishSrc[k].visK) || 1; } catch (e) { return 1; } },
  playerVisKFor(lv, sp){ try { const art = (sp && SP_GLB[sp] && A3.fishSrc[SP_GLB[sp]]) ? ('sp_' + sp) : playerArtFor(1); const k = fishFileFor(art, 0); return (k && A3.fishSrc[k] && A3.fishSrc[k].visK) || 1; } catch (e) { return 1; } },
  modelFor(art, seed){ try { return fishFileFor(art || 'clown', seed || 0); } catch (e) { return null; } },
  fishMap(){ try { return JSON.parse(JSON.stringify(FISH_MAP)); } catch (e) { return null; } },
  /* v114: 변종 3D 재질 단위 검증용 */
  var3d(){ return { defs: VAR3D, apply: applyVariantMats, tick: tickVariantMats, spGlb: Object.assign({}, SP_GLB), reefCreatures: REEF_CREATURES.slice() }; },
  visKs(){ const o = {}; try { Object.keys(A3.fishSrc).forEach(k => { o[k] = +(A3.fishSrc[k].visK || 1).toFixed(2); }); } catch (e) {} return o; },
  forceExpr(k){ return 'normal'; /* v46(#48246): 표정 눈 오버레이 삭제 — GLB 원본 눈 그대로 */ },
  setZoom(m){ const G = A3.G; if (G) { G.zoomMul = G.zoomTarget = Math.max(0.08, Math.min(2.0, +m || 1)); } return G ? G.zoomMul : null; }, /* v111: 수동 0.08~2.0 */
  info(){ return { ok: A3.ok, cam: A3.camInfo, frames: A3.frames, fish: A3.fishReady, reef: A3.reefReady, reason: A3.reason, render: A3.renderInfo, lastStop: A3.lastStop, builds: A3.builds, stops: A3.stops, gen: A3.gen, note: 'golly_reef 30 + cute_fish 35 + toon 3-band' }; },
  perf(){ return { render: A3.renderInfo, dprMul: A3.perf.dprMul, lastStop: A3.lastStop }; },
  playerArtFor: playerArtFor, wantArt(){ return A3.playerWantArt; }, species(){ return A3.playerSpecies || null; }, variant(){ return A3.playerVariant || null; }, variants3d(){ return { variant: A3.playerVariant || null, varKey: A3.playerVarKey || null, mats: (A3.playerEnt && A3.playerEnt.varMats ? A3.playerEnt.varMats.length : 0), sparks: (A3.varSparks || []).length, sparksVisible: (A3.varSparks || []).filter(s => s.visible).length, mat: (A3.playerEnt && A3.playerEnt.varMats && A3.playerEnt.varMats[0]) ? { col: '#' + A3.playerEnt.varMats[0].color.getHexString(), metal: +A3.playerEnt.varMats[0].metalness.toFixed(2), rough: +A3.playerEnt.varMats[0].roughness.toFixed(2), em: A3.playerEnt.varMats[0].emissive ? '#' + A3.playerEnt.varMats[0].emissive.getHexString() : null, emI: A3.playerEnt.varMats[0].emissiveIntensity } : null }; }, spGlb(){ return Object.assign({}, SP_GLB); }, spCount(){ return Object.keys(SP_GLB).length; },
  /* v46(#48246): GLB 원본 눈 메시 복원 검증 — 플레이어 모델에서 eye/pupil 메시 개수·표시·재질 */
  eyes(){ const pe = A3.playerEnt; if (!pe || !pe.model) return null; const out = []; pe.model.traverse(o => { if (!(o.isMesh || o.isSkinnedMesh)) return; const mats = Array.isArray(o.material) ? o.material : [o.material]; const isEye = mats.some(m => m && (_eyeRe.test(m.name || '') || _eyeRe.test(o.name || ''))); if (isEye) out.push({ name: o.name || '', matName: (mats[0] && mats[0].name) || '', matType: mats[0] ? mats[0].type : '', visible: o.visible !== false, col: mats[0] && mats[0].color ? '#' + mats[0].color.getHexString() : null, map: !!(mats[0] && mats[0].map) }); }); let added = 0; pe.model.traverse(o => { if (o.isMesh && !o.userData._isEye && /eye|pupil/i.test(o.name || '')) added++; }); return { count: out.length, eyes: out, eyeMat: pe.eyeMat ? true : false, eyeGeo: A3.eyeGeo ? true : false, extraEyeSpheres: !!pe.eyes && pe.eyes.length ? pe.eyes.length : 0 }; },
  /* v115: 은신처 절차적 메시 단위 검증 — Three 메시 지오메트리가 NaN 없이 생성되는지 */
  coverGeo(kind, gap){ try { const acc = { pos: [], nor: [], col: [], idx: [] }; if (kind === 'wreck') buildWreckGeo(acc, gap == null ? 5.0 : gap); else if (kind === 'plank') buildPlankGeo(acc, gap == null ? 3.5 : gap); else buildCrateGeo(acc, gap == null ? 4.0 : gap); let bad = 0, mn = 1e9, mx = -1e9, frontBlock = 0, maxFrontZ = -9, maxBandY = -9, fp = []; for (let i = 0; i < acc.pos.length; i += 3) { const x = acc.pos[i], y = acc.pos[i + 1], z = acc.pos[i + 2]; if (!isFinite(x) || !isFinite(y) || !isFinite(z)) bad++; if (x < mn) mn = x; if (x > mx) mx = x; if (y > -0.34 && y < 0.60) { if (z > maxFrontZ) maxFrontZ = z; if (z > 0.36) { frontBlock++; if (y > maxBandY) maxBandY = y; if (fp.length < 4) fp.push([+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)]); } } } return { kind: kind, verts: acc.pos.length / 3, tris: acc.idx.length / 3, bad: bad, min: +mn.toFixed(2), max: +mx.toFixed(2), cols: acc.col.length / 3, frontBlock: frontBlock, maxFrontZ: +maxFrontZ.toFixed(2), fp: fp }; } catch (e) { return { err: String(e) }; } },
  /* v116(Audit2 #1): 친구 관계 링 경로 단위 검증 — trackMat 참조 없이 세션 재질에 등록되는지 */
  testFriendRing(){ try { const sc = new THREE.Scene(); const og = A3.sessionGeo, om = A3.sessionMats; A3.sessionGeo = []; A3.sessionMats = []; let ring = null, err = null; try { ring = mkFriendRing(sc, 1.25, -0.5); } catch (e) { err = String(e && e.message || e); } const out = { err: err, ok: !!ring, color: ring && ring.material ? '#' + ring.material.color.getHexString() : null, opacity: ring && ring.material ? ring.material.opacity : null, transparent: !!(ring && ring.material && ring.material.transparent), inScene: !!(ring && ring.parent === sc), geos: A3.sessionGeo.length, mats: A3.sessionMats.length, doubleSide: !!(ring && ring.material && ring.material.side === THREE.DoubleSide) }; try { if (ring && ring.geometry) ring.geometry.dispose(); if (ring && ring.material) ring.material.dispose(); } catch (e2) {} A3.sessionGeo = og; A3.sessionMats = om; return out; } catch (e) { return { err: String(e && e.message || e) }; } },
  pruneRivalEnts(n){ return pruneRivalEnts(n); }, rivalEntsLen(){ return A3.rivalEnts ? A3.rivalEnts.length : 0; }, hiddenOpacity(){ return HIDDEN_OPACITY; }, floorLook(){ return FLOOR_LOOK; }, fishScaleVec: fishScaleVec,
  /* v134: 3D 인간미 반영 단일 검증 — 성향별 선회 완만도·멈칫/회피 꼬리짓 속도 */
  rivalTurnK: rivalTurnK, rivalAnimRate: rivalAnimRate,
  /* v127: 3D 카메라 시야 상한·바닥 클램프 단일 검증 — v106 AQ_VIEW_MAX_LOG 와 1:1 */
  viewMaxW(){ return (SURF_Y - 0.30 - (BED_Y + 0.15)) / (1 - FLOOR_LOOK); },
  camClamp(vh, cy){ const top = SURF_Y - 0.30, bot = BED_Y + 0.15, half = vh / 2; const lo = bot + half - vh * FLOOR_LOOK, hi = top - half; const y = lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, cy)); return { lo: lo, hi: hi, y: y, fixed: lo > hi, span: Math.abs(hi - lo) }; },
  /* v115·v116·v135: buildCovers 경로 검증 — 절차적 나무/둔덕 메시 0 · 은신처 전부 해저 바닥(BED_Y)에 붙은 산호/해초로만 구성 */
  testBuildCovers(){ try { const sc = new THREE.Scene(); const geos = [], mats = [], reefs = [], ys = []; const covs = (V106 && V106.aquaRel && V106.aquaRel.covers) ? V106.aquaRel.covers() : []; const n = buildCovers(sc, covs, (g) => { geos.push(g); return g; }, (m) => { mats.push(m); return m; }, (name, x, y, z, scale) => { reefs.push(name); ys.push(y); return null; }); let meshes = 0, tris = 0, bad = 0; sc.traverse(o => { if (o.isMesh) { meshes++; const g = o.geometry; tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3; const pa = g.attributes.position; for (let i = 0; i < Math.min(pa.count, 400); i++) if (!isFinite(pa.getX(i)) || !isFinite(pa.getY(i)) || !isFinite(pa.getZ(i))) bad++; } }); geos.forEach(g => { try { g.dispose(); } catch (e) {} }); mats.forEach(m => { try { m.dispose(); } catch (e) {} }); const air = ys.filter(y => !(Math.abs(y - BED_Y) < 1e-6)).length; const kinds = AQ_LOW_CORAL.wreck.concat(AQ_LOW_CORAL.plank, AQ_LOW_CORAL.crate, ['kelp', 'seagrass', 'reef_arch']); const unknown = reefs.filter(nm => kinds.indexOf(nm) < 0); return { coverCount: n, meshes: meshes, tris: Math.round(tris), reefs: reefs.length, reefKinds: Array.from(new Set(reefs)), bad: bad, airborne: air, unknownReefs: unknown, coverMeshLeft: meshes }; } catch (e) { return { err: String(e && e.stack || e) }; } },
  fishLenOf(effPx){ return fishLenOf(effPx); },
  /* v135: 플레이어 3D 메시 실체 검증 — 루트 표시·재질 opacity·월드 바운딩 박스(가시 크기) */
  playerProbe(){ try { const pe = A3.playerEnt; if (!pe || !pe.root) return { ent: false }; const box = new THREE.Box3().setFromObject(pe.root); const sz = new THREE.Vector3(); box.getSize(sz); const mats = []; let meshes = 0; pe.root.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { meshes++; const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m) mats.push({ op: m.opacity == null ? null : +m.opacity.toFixed(2), tr: !!m.transparent, vis: m.visible !== false, name: m.name || '' }); }); } }); return { ent: true, inScene: !!(pe.root.parent === A3.scene), visible: pe.root.visible !== false, scale: +pe.root.scale.x.toFixed(4), box: [+sz.x.toFixed(3), +sz.y.toFixed(3), +sz.z.toFixed(3)], meshes: meshes, minOp: mats.length ? Math.min.apply(null, mats.map(m => m.op == null ? 1 : m.op)) : null, hidden: !!A3.hidden, hidVis: A3._hidVis, file: pe.tpl ? pe.tpl.key : null, clip: pe.cur || null }; } catch (e) { return { err: String(e && e.message || e) }; } },
  lastCtxLost(){ try { return !!(A3._lastCtx && A3._lastCtx.isContextLost && A3._lastCtx.isContextLost()); } catch (e) { return null; } },
  /* v148(#65816): 살아 움직이는 해양 생물(해마 등) · 방패 돔 검증용 프로브 */
  critters(){ try { return (A3.creatures || []).map(c => ({ name: c.name || '', kind: c.kind || '', hasEnt: !!c.ent, mixerTime: c.ent && c.ent.mixer ? +c.ent.mixer.time.toFixed(3) : 0, clip: c.ent ? c.ent.cur : null, scale: c.o ? +c.o.scale.x.toFixed(3) : 0, y: c.o ? +c.o.position.y.toFixed(3) : 0, rz: c.o ? +c.o.rotation.z.toFixed(3) : 0, x: c.o ? +c.o.position.x.toFixed(3) : 0 })); } catch (e) { return []; } },
  shieldProbe(){ try { const d = A3.shieldDome; return { dome: !!d, visible: !!(d && d.mesh.visible), on: !!A3.shieldOn, radius: d ? +(d.mesh.scale.x || 0).toFixed(3) : 0, pos: d ? [+d.mesh.position.x.toFixed(2), +d.mesh.position.y.toFixed(2)] : null, shards: (A3.shieldShards || []).filter(s => s.on).length, geom: d && d.mesh.geometry ? d.mesh.geometry.type : null }; } catch (e) { return { err: String(e && e.message || e) }; } },
  /* v149: 해마 시인성(스케일 1.22× + 산호/골드 발광) 단위 검증용 프로브 */
  seahorseLook(){ try { return { scale: SEAHORSE_SCALE, emissive: '#' + new THREE.Color(SEAHORSE_TINT.emissive).getHexString(), intensity: SEAHORSE_TINT.intensity, color: '#' + new THREE.Color(SEAHORSE_TINT.color).getHexString(), colorMix: SEAHORSE_TINT.colorMix }; } catch (e) { return { err: String(e && e.message || e) }; } },
  critterProbe(name, x, y, z, sc){ try { const n = name || 'seahorse'; return spawnCritter(n, x == null ? 0 : x, y == null ? 4 : y, z == null ? -2.6 : z, sc == null ? 2.4 : sc, { ry: 0 }, A3.reefSrc[n] || null); } catch (e) { return null; } }
};
})(window.CPL);

/* v144 병렬 3: 『오션 먹방!』 물고기 고유 특성 · 몸집 성장 배지 모듈 자동 로드 — 아쿠아 전용.
   petland-v106-games.js · index.html 무접촉을 지키기 위해, index.html 이 이미 로드하는 아쿠아 전용 파일(이 파일)이
   js/petland-aqua-traits.js 와 style-v144-aqua-traits.css 를 스스로 주입한다(공개 API CPL.V106.aqua* 만 사용). */
(function(){
  try {
    if (window.__CPL_AQUA_TRAITS_BOOT__) return; window.__CPL_AQUA_TRAITS_BOOT__ = true;
    if (typeof document === 'undefined' || !document || !document.head || !document.head.appendChild) return;
    var q = (typeof document.querySelector === 'function') ? document.querySelector.bind(document) : null;
    if (!q || !q('link[data-aqua-traits]')) {
      var lk = document.createElement('link'); lk.id = 'aquaTraitsCss'; lk.rel = 'stylesheet'; lk.href = 'style-v144-aqua-traits.css?v=185';
      lk.setAttribute('data-aqua-traits', '1'); document.head.appendChild(lk);
    }
    if (!q || !q('script[data-aqua-traits]')) {
      var sc = document.createElement('script'); sc.src = 'js/petland-aqua-traits.js?v=185';
      sc.setAttribute('data-aqua-traits', '1'); sc.async = true; document.head.appendChild(sc);
    }
  } catch (e) {}
})();
