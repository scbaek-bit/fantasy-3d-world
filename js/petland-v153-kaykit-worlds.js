/* 🌍 큐브 펫 랜드 v153 병렬 8 — WorldHub ↔ KayKit 333모델 실제 3D 테마 월드 스포너 (window.KayKitWorlds)
   ────────────────────────────────────────────────────────────────────────────────────────────
   사용자 비전 #67422 · #67426: "로블록스 처럼 나중에는 그런 게임 방식으로 확장할거야 게임속 세상"
   · 월드 허브(WorldHub)가 쏘는 `cpl:world` 이벤트를 받아, 필드 씬(scene)에 KayKit CC0 3D 소품을 실제로 배치한다.
   · 독립 모듈(기존 파일 무접촉 · index.html 무접촉 · CSS 0 · Node 전용 검증) — 병합 시 스크립트 1줄만 추가.

   ■ 테마 4종 (cpl:world detail.world / id)
     plaza    🌞 햇살 광장  — 추가 3D 테마 그룹 숨김/제거. 기본 광장 그대로.
     forest   🌲 에메랄드 숲 — KayKitCatalog.loadTheme('forest') → 나무 · 바위 · 덤불
     medieval 🏰 중세 왕국  — KayKitCatalog.loadTheme('medieval') → 성 · 풍차 · 시장 · 가옥 · 가로등(city/streetlight)
     city     🏙️ 모던 시티  — KayKitCatalog.loadTheme('city') → 빌딩 · 도로 · 자동차 · 가로등 · 신호등
     · arcade / aqua 등 필드 월드가 아닌 이벤트는 조용히 무시(현재 테마 유지).

   ■ v158 테마 무드 — 테마 월드 전용 하늘·조명·안개 + 도착 1줄 토스트
     · forest/medieval/city 진입 시 D.W.field 의 fog(color·near·far) · hemi(color·groundColor·intensity) ·
       sun(color·intensity) 에 테마 색 틴트를 0.45초 lerp 로 부드럽게 입힌다(하루 시간대 TOD 계산 뒤에 덧입힘).
     · 진입 직전 plaza 기본값을 100% 스냅샷 저장 → plaza 복귀 시 스냅샷 값 그대로 정확히 원복.
     · 씬/라이트(D.W.field.scene.fog · hemi · sun)가 없으면 예외 없이 조용히 스킵. arcade/aqua 무시 유지.
     · 도착 토스트 1줄: "🌲 에메랄드 숲에 도착했어요!" · "🏰 중세 왕국에 도착했어요!" · "🏙️ 모던 시티에 도착했어요!"

   ■ v162 밝은 낮 톤·질감 정합 — 테마 무드 틴트의 휘도를 본게임 낮 기준 이하로 낮추고(하얗게 들뜸 0),
     테마 소품 PBR 재질을 본게임 필드 기준(envMapIntensity 0.2 · roughness 0.62~0.92 · metalness 0)으로 1회 정렬한다.
   ■ v162 근경 테마 랜드마크 — 반경 10~17m · 플레이어 눈앞 동선을 막지 않는 5곳 (NEAR_PLANS / NEAR_SLOTS)
     · forest   = 거대 나무 4 + 큰 덤불 1 (전면 좌·우 + 양사이드 + 좌전방)
     · medieval = 성문 탑 · 석벽 · 성 · 여관 · 깃발
     · city     = 거대 가로등 · 빌딩 3 · 공원 벤치
     · 앵커마다 대체 앵커(앵글·반경)를 순서대로 검사 · 정적/동적(솔리드·가림체·부스) 장애물·흙길·광장 중앙(r 8.5)을 피한다.
     · 결과는 planNearPositions(theme, opts) 로 결정적 계산 · 외곽 24~44m 배치(planPositions)는 그대로 유지.

   ■ 외곽 안전 링 — 반경 24~44m (중심 거리). 안전지대(r 20) 안쪽 침범 0.
     충돌 회피(정적 + 동적 장애물):
       · 기존 15개 캠프 앵커(CAMP_DEFS, petland-wild-v93.js 와 1:1) — 여유 6.0m
       · 필드 고정 랜드마크(연못·카페·결투장·던전·유적·분수·v58 소품·들판 우물) + 야생 펫 출현 지점 19곳
       · 흙길 — 필드 CatmullRom 흙길 8개(제어점 폴리라인) + 외곽 흙길 스트립 8개 + 성채 시야 회랑
       · 실행 중 동적: Fd.solids(충돌체) · Fd.occluders(기존 나무·바위·구조물)
       · 이미 배치한 소품끼리 겹침 0
     → 황금각(137.5°) 시드 배치 + 최대 44회 재시도. 테마·시드 고정 = 매번 같은 자리(결정적).

   ■ 메모리 · 60fps 철칙 (MobilePerf 호환)
     · 테마당 최대 24개(저사양 low/ultra 12개) 경량 클론 — 원본 GLTF 는 KayKitCatalog 캐시 1벌 공유.
       클론은 geometry·material·texture 를 원본과 공유한다(새 GPU 자원 0). 배치 지점만 감싸는 Group 1개.
     · 테마 전환 시: 이전 그룹을 scene 에서 완전히 떼고 자식 0 · visible=false 로 만든 뒤
       비공유 disposeTree(MobilePerf.disposeTree(group,{skipShared:true}), 없으면 자체 폴백) 실행.
       공유 원본(GLTF 캐시)은 절대 dispose 하지 않는다 → GPU 누수 0 · 재전환 시 재다운로드 0.
     · 배치한 고체 소품은 Fd.solids 에 v153 표식과 함께 등록하고 전환 시 그 표식만 정확히 제거.
     · 평면 링·라인·스프라이트 0개 — Geometry 를 새로 만들지 않는다(오직 KayKit GLTF 클론만).
     · KayKitCatalog · THREE.GLTFLoader · scene 미로드 → 예외 없이 { ok:false, reason } 조용히 반환.
     · 저장 키 · 저장 버전 불변(저장 호출 0). WorldHub 가 이미 저장을 담당한다.

   ■ 공개 API — window.KayKitWorlds (별칭 CPL.KayKitWorlds · CPL.V153KayKitWorlds)
     상수   version · name · MAX_NORMAL(24) · MAX_LOW(12) · RING{min:24,max:44} · SAFE_R(20)
            FIELD_THEMES · CAMP_ANCHORS · LANDMARKS · WILD_PET_SPOTS · PATH_DEFS · SIZES · PLANS
     순수   distToSegment · eligibility · ringBounds · footprintOf · makeRng · buildObstacles
            checkSpot(x,z,footR,obstacles,placed,gap) · planPositions(theme, opts) · capFor(lowSpec?) · isLowSpec()
     실행   applyTheme(themeId, opts?) → Promise<result> · applyFromEvent(detail) · syncFromGame()
            disposeCurrent() · currentTheme() · getGroup() · placedList() · inspect()
            setLowSpec(v|null) · setCap(n|null) · bindEvents() · hookFieldBuild() · boot() · stats
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 153;
var NAME = 'KayKitWorlds';
var GROUP_KIND = 'kaykit-theme';
var MAX_NORMAL = 24;
var MAX_LOW = 12;
var RING = { min: 24, max: 44 };
var SAFE_R = 20;                       /* petland-wild-v93: WILD.safeR = 20 (광장 안전지대) */
var FIELD_THEMES = ['plaza', 'forest', 'medieval', 'city'];
var THEME_SET = { plaza: 1, forest: 1, medieval: 1, city: 1 };
var THEME_PACK = { forest: 'forest', medieval: 'medieval', city: 'city' };
var THEME_LABEL = {
  plaza: { ko: '햇살 광장', emoji: '🌞' },
  forest: { ko: '에메랄드 숲', emoji: '🌲' },
  medieval: { ko: '중세 왕국', emoji: '🏰' },
  city: { ko: '모던 시티', emoji: '🏙️' }
};
/* ================================================================ v158 테마 무드 정의 (색 틴트 = 배율 · TOD 색 위에 곱해 하루 시간대를 보존) */
var MOOD_DUR = 0.45;                   /* 테마 전환 색 보간 시간(초) */
var MOODS = {
  /* v162(본게임 밝은 낮 톤 정합): 테마 색 틴트는 안개·하늘광 명도(휘도)를 본게임 낮 기준(1.0) 위로 올리지 않는다.
     색은 더 짙고 또렷하게(채도 ↑), 밝기는 낮 기준 이하(휘도 ≤ 1.0) — 새 테마가 하얗게 들뜨지 않고
     본게임 낮 풍경과 나란히 서도록. 기존 v158 계약(방향성: 숲 초록·중세 금빛·시티 하늘빛) 유지. */
  forest: {
    toast: '🌲 에메랄드 숲에 도착했어요!',
    fog: [0.78, 1.02, 0.74], fogNear: 0.92, fogFar: 0.88,
    hemiSky: [0.88, 1.02, 0.86], hemiGround: [0.84, 1.04, 0.82], hemiI: 1.01,
    sun: [0.96, 1.02, 0.84], sunI: 1.02
  },
  medieval: {
    toast: '🏰 중세 왕국에 도착했어요!',
    fog: [1.05, 0.94, 0.70], fogNear: 0.94, fogFar: 0.88,
    hemiSky: [1.00, 0.95, 0.82], hemiGround: [1.00, 0.96, 0.84], hemiI: 0.95,
    sun: [1.04, 0.96, 0.80], sunI: 1.03
  },
  city: {
    toast: '🏙️ 모던 시티에 도착했어요!',
    fog: [0.74, 0.94, 1.04], fogNear: 1.03, fogFar: 1.04,
    hemiSky: [0.86, 0.95, 1.04], hemiGround: [0.90, 0.97, 1.02], hemiI: 1.01,
    sun: [0.94, 0.98, 1.04], sunI: 1.01
  }
};
/* ================================================================ v162 본게임 톤·질감 정합 — KayKit 테마 소품 재질을 본게임 필드 PBR 기준으로 1:1 정렬
   본게임 petland-world.js buildFieldScene() 끝의 PBR 정리(비투명 MeshStandardMaterial 전부 envMapIntensity 0.2)와
   같은 기준을 테마 소품에도 적용한다. 클론은 원본 GLTF 재질을 공유하므로(새 GPU 자원 0) 재질당 1회만 값만 맞춘다. */
var TONE = {
  envMapIntensity: 0.20,                  /* 본게임 필드 PBR 기준값 (petland-world.js: env 0.2) */
  roughnessMin: 0.62, roughnessMax: 0.92, /* 본게임 로우폴리 매트 범위(잔디 0.96 · 돌 0.86~0.95 · 목재 0.82~0.9) */
  metalness: 0.0                          /* 비금속 로우폴리 — 금속 반사로 들뜨지 않게 0 */
};
var CAMP_CLEAR = 6.0;                  /* 캠프 앵커 중심 → 소품 가장자리 최소 여유(m) */
var PATH_CLEAR = 0.8;                  /* 흙길 가장자리 → 소품 가장자리 여유(m) */
var PROP_GAP = 1.2;                    /* 소품끼리 최소 간격(m) */
var TRY_MAX = 44;
var GOLDEN = 2.399963229728653;        /* 137.508° (rad) — 황금각 */
var TAU = Math.PI * 2;
var SEED = { forest: 153081, medieval: 153082, city: 153083 };
var THEME_ANGLE = { forest: 0.42, medieval: 1.31, city: 2.24 };
var DEG = Math.PI / 180;

/* ================================================================ 0) 정적 지형 데이터 (게임 소스와 1:1) */
/* petland-wild-v93.js CAMP_DEFS 15개 — [x, z, boss] */
var CAMP_ANCHORS = [
  [0, -30, 0], [34, 6, 0], [-34, -4, 0], [4, 34, 0], [-24, -27, 0], [27, -24, 1],
  [-88, -70, 0], [-93, -38, 0], [-56, -90, 0], [72, -52, 0], [88, -30, 0],
  [0, -68, 0], [-18, -86, 1], [18, -86, 1], [46, -79.5, 1]
];

/* 필드 고정 구조물 — petland-world.js buildFieldScene() 의 blocked() 예약 반경과 동일 */
var LANDMARKS = [
  { name: 'pond', x: -30, z: 24, r: 7.8 },
  { name: 'cafe', x: -16, z: -6.5, r: 5.4 },
  { name: 'arena', x: 22.5, z: 7.8, r: 8.8 },
  { name: 'arenaArch', x: 15.6, z: 5.0, r: 4.6 },
  { name: 'dungeon', x: 44, z: -22, r: 6.8 },
  { name: 'ruins', x: 34, z: 32, r: 7.8 },
  { name: 'arcade', x: 0, z: -10.9, r: 3.8 },
  { name: 'meadowWell', x: 26.5, z: -24, r: 5.8 },
  { name: 'snow', x: 46, z: -74, r: 19.2 },
  { name: 'fountain', x: 0, z: -2.5, r: 3.0 },
  { name: 'forestZone', x: -36, z: -34, r: 7.0 },
  { name: 'meadowZone', x: 30, z: -26, r: 4.0 },
  { name: 'v58Well', x: -15.8, z: 10.6, r: 2.4 },
  { name: 'v58Lumber', x: 33.4, z: -20.2, r: 2.2 },
  { name: 'v58East', x: 38.2, z: -30.2, r: 5.0 },
  { name: 'v58Cart1', x: 22.5, z: -21.0, r: 1.6 },
  { name: 'v58Cart2', x: 36.3, z: -26.3, r: 1.6 },
  { name: 'v58Cart3', x: 30.6, z: -18.8, r: 1.3 }
];

/* petland-data.js D.PETS → acquire.type === 'wild' 19곳 */
var WILD_PET_SPOTS = [
  [4.6, 10.6], [-25.0, 24.0], [-24.0, -20.0], [26.0, -22.0], [21.0, -28.0],
  [34.0, 32.0], [-32.0, 32.0], [-26.0, 33.0], [-34.0, -30.0], [-41.0, 18.0],
  [35.0, -24.0], [-29.0, 35.0], [-28.0, -40.0], [-42.0, -28.0], [41.0, -33.0],
  [-46.0, -38.0], [-38.0, -46.0]
];

/* 흙길 — 필드 CatmullRom(curvePath) 8개 + 외곽 스트립(petland-wild-v93) 8개 + 성채 시야 회랑 */
var PATH_DEFS = [
  { pts: [[0, 3], [-3.6, 1.2], [-7.6, -2.0], [-11.2, -4.4], [-13.1, -5.3]], w: 2.6, name: 'field-cafe' },
  { pts: [[2.2, 3], [6, 2.8], [10, 3.9], [14.2, 4.6]], w: 2.6, name: 'field-arena' },
  { pts: [[-1.5, 4.5], [-5.5, 9], [-11.5, 14.5], [-19, 18.6], [-25.5, 20.6], [-28.8, 23.0]], w: 2.3, name: 'field-pond' },
  { pts: [[-2.5, 0.5], [-5.5, -6], [-10.5, -12.5], [-18, -19.5], [-24, -23.5], [-27.5, -26.5]], w: 2.3, name: 'field-southwest' },
  { pts: [[3.5, 0.5], [8.5, -4.5], [15, -11.5], [21.5, -19], [26, -23.5], [29, -25]], w: 2.3, name: 'field-meadow' },
  { pts: [[6.5, 3.5], [14, 8.5], [21, 15], [26, 23.5], [29.5, 29], [32.4, 31.6]], w: 2.1, name: 'field-ruins' },
  { pts: [[7.8, -4.6], [17, -8.8], [27, -13.6], [36, -18], [41.2, -20.5]], w: 2.2, name: 'field-dungeon' },
  { pts: [[8.6, 2.0], [10.4, -1.2], [8.4, -4.4]], w: 1.5, name: 'field-arena-link' },
  { pts: [[0, -46], [0, -82]], w: 3.8, name: 'outer-north' },
  { pts: [[-42, -42], [-62, -54]], w: 2.8, name: 'outer-sw1' },
  { pts: [[-62, -54], [-86, -68]], w: 2.8, name: 'outer-sw2' },
  { pts: [[-86, -68], [-90, -38]], w: 2.4, name: 'outer-sw3' },
  { pts: [[32, -28], [70, -54]], w: 2.8, name: 'outer-se' },
  { pts: [[-36, 28], [-62, 52]], w: 2.8, name: 'outer-south' },
  { pts: [[0, -40], [-18, -80]], w: 2.4, name: 'outer-nw' },
  { pts: [[0, -40], [18, -80]], w: 2.4, name: 'outer-ne' },
  { pts: [[0, -18], [0, -46]], w: 9.0, name: 'citadel-corridor' }
];

/* KayKit catalog.json 의 size [x,y,z] (원본 단위) — 계획에 쓰는 모델 전부 내장(카탈로그 없이도 순수 계산) */
var SIZES = {
  /* forest (featured 17 중 14) */
  'tree_1_c_color1': [6.69, 7.81, 5.75], 'tree_2_d_color1': [4.74, 8.09, 4.03], 'tree_3_a_color1': [3.09, 3.51, 3.09],
  'tree_1_a_color1': [3.18, 4.16, 3.25], 'tree_4_a_color1': [2.01, 5.27, 2.0], 'tree_2_a_color1': [2.6, 4.67, 2.0],
  'tree_bare_1_a_color1': [1.13, 2.86, 1.03], 'rock_1_j_color1': [3.39, 3.36, 3.76], 'rock_3_a_color1': [0.96, 0.86, 0.81],
  'rock_1_a_color1': [0.58, 0.54, 0.61], 'bush_3_a_color1': [1.03, 0.49, 1.03], 'bush_4_a_color1': [0.58, 0.43, 0.58],
  'bush_1_a_color1': [0.27, 0.23, 0.23], 'bush_2_a_color1': [0.53, 0.53, 0.53],
  /* medieval (featured 37 중 23) */
  'building_castle_blue': [1.98, 3.98, 2.26], 'building_windmill_blue': [1.13, 1.46, 0.82], 'building_market_blue': [1.8, 0.98, 1.32],
  'building_tavern_blue': [1.17, 1.4, 1.33], 'building_church_blue': [1.03, 1.65, 1.16], 'building_tower_a_blue': [0.99, 2.19, 1.15],
  'building_home_a_blue': [0.79, 0.93, 0.85], 'building_home_b_blue': [0.87, 1.28, 1.1], 'building_blacksmith_blue': [1.29, 0.99, 1.25],
  'building_well_blue': [0.65, 0.83, 0.75], 'building_watermill_blue': [1.05, 1.57, 1.24], 'building_lumbermill_blue': [1.37, 1.71, 1.19],
  'building_mine_blue': [1.61, 1.14, 1.92], 'tent': [0.52, 0.52, 0.52], 'flag_blue': [0.06, 0.28, 0.26],
  'barrel': [0.2, 0.21, 0.2], 'crate_a_big': [0.21, 0.21, 0.21], 'wheelbarrow': [0.24, 0.19, 0.51],
  'sack': [0.11, 0.06, 0.16], 'weaponrack': [0.2, 0.24, 0.13], 'trees_a_medium': [1.75, 1.3, 1.81],
  'fence_stone_straight': [0.2, 0.27, 1.15], 'wall_straight': [2, 1.1, 0.8],
  /* city (featured 28 중 27) */
  'building_a': [2, 1.65, 2], 'building_b': [2, 1.65, 2], 'building_c': [2, 2.98, 2], 'building_d': [2, 2.97, 2.02],
  'building_e': [2.01, 2.35, 2], 'building_f': [2.01, 2.35, 2], 'building_g': [2.01, 2.98, 2], 'building_h': [2.01, 3.05, 2],
  'road_straight': [2, 0.1, 2], 'road_corner': [2, 0.1, 2], 'road_junction': [2, 0.1, 2.0], 'road_tsplit': [2, 0.1, 2],
  'road_straight_crossing': [2, 0.1, 2], 'road_corner_curved': [2, 0.1, 2],
  'car_taxi': [0.42, 0.43, 0.94], 'car_police': [0.42, 0.41, 0.94], 'car_sedan': [0.42, 0.37, 0.94],
  'car_hatchback': [0.42, 0.37, 0.81], 'car_stationwagon': [0.42, 0.37, 0.94],
  'streetlight': [0.27, 0.96, 0.07], 'trafficlight_a': [0.17, 0.73, 0.15], 'watertower': [0.5, 0.67, 0.5],
  'bench': [0.4, 0.1, 0.15], 'dumpster': [0.57, 0.32, 0.35], 'firehydrant': [0.14, 0.22, 0.13],
  'box_a': [0.2, 0.18, 0.2], 'bush': [0.19, 0.38, 0.2]
};

/* 테마별 배치 계획 — [모델 id, 역할, 배율, (선택) { pack, turn, jitter, gap, y }]
   순서 = 우선순위. 저사양(12캡)은 앞 12개만 배치되어도 테마 핵심 구성이 모두 들어간다. */
var PLANS = {
  forest: [
    ['tree_1_c_color1', 'tree', 0.95], ['tree_2_d_color1', 'tree', 1.0], ['tree_3_a_color1', 'tree', 1.35],
    ['tree_1_a_color1', 'tree', 1.25], ['tree_4_a_color1', 'tree', 1.5], ['tree_2_a_color1', 'tree', 1.45],
    ['rock_1_j_color1', 'rock', 1.15], ['bush_3_a_color1', 'bush', 2.4], ['bush_4_a_color1', 'bush', 3.2],
    ['rock_3_a_color1', 'rock', 1.9], ['tree_bare_1_a_color1', 'tree', 1.9], ['rock_1_a_color1', 'rock', 2.6],
    ['tree_2_d_color1', 'tree', 0.85], ['tree_1_c_color1', 'tree', 0.8], ['tree_3_a_color1', 'tree', 1.15],
    ['tree_1_a_color1', 'tree', 1.5], ['tree_4_a_color1', 'tree', 1.2], ['tree_2_a_color1', 'tree', 1.7],
    ['bush_1_a_color1', 'bush', 6.5], ['bush_2_a_color1', 'bush', 4.0], ['rock_1_j_color1', 'rock', 0.95],
    ['rock_3_a_color1', 'rock', 2.4], ['tree_bare_1_a_color1', 'tree', 1.5], ['bush_3_a_color1', 'bush', 3.0],
    ['tree_1_a_color1', 'tree', 1.05], ['rock_1_a_color1', 'rock', 3.4], ['tree_4_a_color1', 'tree', 1.0],
    ['bush_4_a_color1', 'bush', 2.6], ['tree_3_a_color1', 'tree', 0.95], ['tree_2_a_color1', 'tree', 1.25],
    ['rock_1_j_color1', 'rock', 1.35], ['bush_2_a_color1', 'bush', 5.0], ['bush_3_a_color1', 'bush', 1.8],
    ['tree_2_d_color1', 'tree', 1.1], ['tree_1_c_color1', 'tree', 0.7], ['rock_3_a_color1', 'rock', 1.5],
    ['bush_1_a_color1', 'bush', 5.2], ['tree_bare_1_a_color1', 'tree', 2.2], ['bush_4_a_color1', 'bush', 3.6],
    ['rock_1_a_color1', 'rock', 2.2]
  ],
  medieval: [
    ['building_castle_blue', 'building', 4.4], ['building_windmill_blue', 'building', 5.0], ['building_market_blue', 'building', 4.4],
    ['building_tavern_blue', 'building', 4.4], ['building_church_blue', 'building', 4.4], ['building_tower_a_blue', 'building', 4.4],
    ['building_home_a_blue', 'building', 4.8], ['building_home_b_blue', 'building', 4.6], ['building_blacksmith_blue', 'building', 4.5],
    ['streetlight', 'lamp', 4.5, { pack: 'city' }], ['streetlight', 'lamp', 4.5, { pack: 'city' }], ['building_well_blue', 'building', 4.4],
    ['building_watermill_blue', 'building', 4.4], ['building_lumbermill_blue', 'building', 4.2], ['building_mine_blue', 'building', 4.0],
    ['building_home_a_blue', 'building', 4.8], ['building_home_b_blue', 'building', 4.6], ['streetlight', 'lamp', 4.5, { pack: 'city' }],
    ['streetlight', 'lamp', 4.5, { pack: 'city' }], ['tent', 'prop', 5.0], ['flag_blue', 'prop', 5.0], ['barrel', 'prop', 5.0],
    ['crate_a_big', 'prop', 4.5], ['wheelbarrow', 'prop', 4.0], ['sack', 'prop', 5.0], ['weaponrack', 'prop', 4.5],
    ['trees_a_medium', 'tree', 2.2], ['fence_stone_straight', 'wall', 4.0], ['wall_straight', 'wall', 4.0],
    ['streetlight', 'lamp', 4.5, { pack: 'city' }], ['streetlight', 'lamp', 4.5, { pack: 'city' }],
    ['flag_blue', 'prop', 5.0], ['crate_a_big', 'prop', 4.5], ['barrel', 'prop', 5.0], ['trees_a_medium', 'tree', 2.2],
    ['building_tower_a_blue', 'building', 4.0], ['fence_stone_straight', 'wall', 4.0], ['tent', 'prop', 4.5],
    ['building_home_a_blue', 'building', 4.4], ['building_home_b_blue', 'building', 4.4], ['streetlight', 'lamp', 4.2, { pack: 'city' }]
  ],
  city: [
    ['building_h', 'building', 3.4], ['building_g', 'building', 3.2], ['building_c', 'building', 3.2], ['building_d', 'building', 3.2],
    ['building_e', 'building', 3.2], ['streetlight', 'street', 4.4], ['car_sedan', 'car', 3.4], ['road_junction', 'road', 2.8],
    ['watertower', 'building', 4.2], ['trafficlight_a', 'street', 4.2], ['car_taxi', 'car', 3.4], ['road_straight', 'road', 2.8],
    ['building_f', 'building', 3.2], ['building_a', 'building', 3.2], ['building_b', 'building', 3.2], ['streetlight', 'street', 4.4],
    ['streetlight', 'street', 4.4], ['car_police', 'car', 3.4], ['car_hatchback', 'car', 3.4], ['road_straight', 'road', 2.8],
    ['road_corner', 'road', 2.8], ['road_tsplit', 'road', 2.8], ['road_straight_crossing', 'road', 2.8],
    ['car_stationwagon', 'car', 3.4], ['bench', 'prop', 3.6], ['dumpster', 'prop', 3.8], ['firehydrant', 'prop', 4.0],
    ['box_a', 'prop', 4.0], ['bush', 'prop', 4.0], ['streetlight', 'street', 4.4], ['building_e', 'building', 3.2],
    ['road_corner_curved', 'road', 2.8], ['car_taxi', 'car', 3.4], ['bench', 'prop', 3.6], ['trafficlight_a', 'street', 4.2],
    ['firehydrant', 'prop', 4.0], ['building_d', 'building', 3.0], ['road_straight', 'road', 2.8], ['streetlight', 'street', 4.4],
    ['car_sedan', 'car', 3.2], ['dumpster', 'prop', 3.4]
  ]
};

/* ================================================================ 0-a) v162 근경 테마 랜드마크 (반경 10~17m · 플레이어 눈앞)
   - 슬롯 순서 = [front-right(전면 우), front-left(전면 좌), right(우측), left(좌측), front-mid(전면 안쪽 우)]
   - 각 앵커 [각도°, 반경m] — 첫 앵커부터 검사해 막히면 다음 앵커로 폴백한다.
   - 실게임 동적 장애물(솔리드·가림체·오락실 부스)까지 피하도록 설계된 좌표:
       front-right  (310°,15.4) = (9.90,-11.80)  · front-left (245°,16.6) = (-7.02,-15.04)
       right        (350°,16.4) = (16.15,-2.85)  · left       (168°,16.8) = (-16.43,3.49)
       front-mid    (292°,15.0) = (5.62,-13.91)
   - 모두 시작 스폰 (0,5.6)보다 z가 작아(전방) – 플레이어 시선 앞쪽, 광장 내부(r 8.5)와 흙길을 막지 않는다. */
var NEAR_RING = { min: 10, max: 17 };
var NEAR_CLEAR = 0.6;                 /* 근경 랜드마크 ↔ 장애물 여유(m) */
var NEAR_GAP = 0.8;                    /* 근경 랜드마크끼리 최소 간격(m) */
var NEAR_PATH_CLEAR = 1.0;             /* 흙길 가장자리 → 근경 랜드마크 여유(m) */
var PLAZA_CLEAR = 8.5;                 /* 광장 중앙 동선(r 8.5) 안쪽은 건드리지 않는다 */
var NEAR_SLOTS = [
  { id: 'front-right', anchors: [[310, 15.4], [311, 15.6], [310, 15.8], [309, 15.2]] },
  { id: 'front-left',  anchors: [[245, 16.6], [245, 16.4], [245, 16.0]] },
  { id: 'right',       anchors: [[350, 16.4], [349, 16.2], [350, 16.2], [349, 16.0]] },
  { id: 'left',        anchors: [[168, 16.8], [167, 16.5], [170, 16.6], [168, 16.4]] },
  { id: 'front-mid',   anchors: [[292, 15.0], [292, 14.8], [293, 14.8], [294, 14.6]] }
];
/* [모델 id, 역할, 배율, (선택) 옵션] — SLOTS 순서와 1:1 (5종). 전부 각 테마 PLANS 에 있는 featured 모델 */
var NEAR_PLANS = {
  forest: [
    ['tree_4_a_color1', 'tree', 1.45], ['tree_2_d_color1', 'tree', 0.84],
    ['tree_1_c_color1', 'tree', 0.77], ['tree_2_a_color1', 'tree', 2.38],
    ['bush_4_a_color1', 'bush', 4.2]
  ],
  medieval: [
    ['building_tower_a_blue', 'building', 2.5], ['wall_straight', 'wall', 1.95],
    ['building_castle_blue', 'building', 2.25], ['building_tavern_blue', 'building', 4.5],
    ['flag_blue', 'prop', 10.0, { turn: 'face' }]
  ],
  city: [
    ['streetlight', 'street', 10.0], ['building_e', 'building', 1.95],
    ['building_h', 'building', 2.5], ['building_c', 'building', 3.05],
    ['bench', 'prop', 6.5, { turn: 'face' }]
  ]
};

/* 경로 → 선분 목록 (모듈 로드 시 1회) */
var SEGMENTS = [];
(function buildSegments() {
  for (var i = 0; i < PATH_DEFS.length; i++) {
    var p = PATH_DEFS[i], pts = p.pts;
    for (var k = 0; k < pts.length - 1; k++) {
      SEGMENTS.push({ x1: pts[k][0], z1: pts[k][1], x2: pts[k + 1][0], z2: pts[k + 1][1], w: p.w, name: p.name });
    }
  }
})();

/* ================================================================ 1) 런타임 상태 */
var stats = {
  boots: 0, binds: 0, hookBuilds: 0, events: 0, ignored: 0, applies: 0, teardown: 0,
  placed: 0, sharedMarked: 0, disposed: 0, skippedShared: 0, solidsAdded: 0, solidsRemoved: 0,
  themeLoads: 0, extraLoads: 0, superseded: 0, errors: 0, blockedNoCatalog: 0,
  moodEnters: 0, moodRestores: 0, moodSkips: 0, moodToasts: 0, toneMaterials: 0
};
var current = null;               /* { theme, group, placed, solids, scene, at } */
var currentThemeId = 'plaza';
var lastReason = '';
var seq = 0;
var _bound = false;
var _booted = false;
var lowSpecOverride = null;       /* null = 자동, true/false = 강제 */
var capOverride = null;           /* null = 자동 (24 / 12) */
var sharedSet = (typeof WeakSet === 'function') ? new WeakSet() : null;
var sharedList = [];
var sourceDone = (typeof WeakSet === 'function') ? new WeakSet() : null;
var sourceList = [];

/* ================================================================ 2) 유틸 */
function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function num(v, d) { var n = +v; return isFinite(n) ? n : d; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function round2(v) { return Math.round(v * 100) / 100; }
function round3(v) { return Math.round(v * 1000) / 1000; }
function str(e) { try { return String((e && e.message) || e); } catch (e2) { return 'error'; } }
function isFieldTheme(id) { return id != null && own(THEME_SET, String(id)); }
function resultOf(ok, theme, extra) {
  var r = {
    ok: !!ok, theme: theme == null ? '' : String(theme), requested: theme == null ? '' : String(theme),
    placed: 0, cap: capFor(), lowSpec: isLowSpec(), ring: [RING.min, RING.max], reason: '',
    removed: 0, disposed: 0, skippedShared: 0, missing: [], reused: false, hidden: false
  };
  if (extra) for (var k in extra) if (own(extra, k)) r[k] = extra[k];
  return r;
}
function fail(reason, theme, extra) {
  lastReason = reason;
  return resultOf(false, theme, (function () { var o = extra || {}; o.reason = reason; return o; })());
}
function copy(o) { var r = {}; for (var k in o) if (own(o, k)) r[k] = o[k]; return r; }

/* mulberry32 — 결정적 PRNG */
function makeRng(seed) {
  var a = (seed | 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distToSegment(px, pz, x1, z1, x2, z2) {
  var dx = x2 - x1, dz = z2 - z1;
  var l2 = dx * dx + dz * dz;
  var t = l2 ? ((px - x1) * dx + (pz - z1) * dz) / l2 : 0;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t));
}

/* ================================================================ 3) 저사양 · 캡 */
function detectLowSpec() {
  try {
    var ls = root.CPL_LOWSPEC || (D && D.LOWSPEC) || null;
    if (ls) { var t = String(ls.tier || '').toLowerCase(); if (t === 'low' || t === 'ultra') return true; }
    var de = root.document && root.document.documentElement;
    if (de && typeof de.getAttribute === 'function') {
      var a = String(de.getAttribute('data-cpl-lowspec') || '').toLowerCase();
      if (a === 'low' || a === 'ultra') return true;
    }
    var W = D && D.W;
    if (W) {
      var q = String(W.quality || W.graphics || '').toLowerCase();
      if (q === 'low' || q === 'ultra') return true;
      if (num(W.particleScale, 1) <= 0.5) return true;
    }
    var mp = root.MobilePerf;
    if (mp) { var mt = String(mp.tier || mp.quality || '').toLowerCase(); if (mt === 'low' || mt === 'ultra') return true; }
  } catch (e) { /* 감지 실패 = 고사양 취급 */ }
  return false;
}
function isLowSpec() {
  if (lowSpecOverride !== null) return !!lowSpecOverride;
  return detectLowSpec();
}
function capFor(lowSpecArg) {
  if (capOverride !== null) return capOverride;
  var low = (typeof lowSpecArg === 'boolean') ? lowSpecArg : isLowSpec();
  return low ? MAX_LOW : MAX_NORMAL;
}
function setLowSpec(v) {
  if (v === null || v === undefined) lowSpecOverride = null;
  else lowSpecOverride = !!v;
  return isLowSpec();
}
function setCap(n) {
  if (n === null || n === undefined) { capOverride = null; return capFor(); }
  var c = Math.round(+n);
  if (!isFinite(c) || c < 0) c = 0;
  capOverride = Math.min(64, c);
  return capOverride;
}

/* ================================================================ 4) 장애물 · 배치 순수 모델 */
function staticObstacles() {
  var out = [];
  for (var i = 0; i < CAMP_ANCHORS.length; i++) out.push({ x: CAMP_ANCHORS[i][0], z: CAMP_ANCHORS[i][1], r: CAMP_CLEAR, kind: 'camp' });
  for (var j = 0; j < LANDMARKS.length; j++) out.push({ x: LANDMARKS[j].x, z: LANDMARKS[j].z, r: LANDMARKS[j].r, kind: LANDMARKS[j].name });
  for (var k = 0; k < WILD_PET_SPOTS.length; k++) out.push({ x: WILD_PET_SPOTS[k][0], z: WILD_PET_SPOTS[k][1], r: 2.8, kind: 'wildpet' });
  return out;
}
function dynamicObstacles() {
  var out = [];
  try {
    var f = D.W && D.W.field;
    if (!f) return out;
    var i, a;
    if (f.solids && f.solids.length) {
      for (i = 0; i < f.solids.length; i++) {
        a = f.solids[i];
        if (!a || a.v153 || !isFinite(+a.x) || !isFinite(+a.z)) continue;
        out.push({ x: +a.x, z: +a.z, r: Math.max(0.3, num(a.r, 0.5)) + 0.4, kind: 'solid' });
      }
    }
    if (f.occluders && f.occluders.length) {
      for (i = 0; i < f.occluders.length; i++) {
        a = f.occluders[i];
        if (!a || a.v153 || !isFinite(+a.x) || !isFinite(+a.z)) continue;
        out.push({ x: +a.x, z: +a.z, r: Math.max(0.4, num(a.r, 1)) + 0.3, kind: 'occ' });
      }
    }
    /* v162: 광장 오락실 부스(colR)도 근경 랜드마크가 피하도록 동적 장애물에 포함 */
    if (f.booths && f.booths.length) {
      for (i = 0; i < f.booths.length; i++) {
        a = f.booths[i];
        if (!a || !isFinite(+a.x) || !isFinite(+a.z)) continue;
        out.push({ x: +a.x, z: +a.z, r: Math.max(0.6, num(a.colR, 0.8)) + 0.4, kind: 'booth' });
      }
    }
  } catch (e) { stats.errors++; }
  return out;
}
function buildObstacles(extra) {
  var a = staticObstacles();
  var d = dynamicObstacles();
  for (var i = 0; i < d.length; i++) a.push(d[i]);
  if (extra && extra.length) for (var j = 0; j < extra.length; j++) if (extra[j]) a.push(extra[j]);
  return a;
}

function sizeOf(entry) {
  var s = entry && SIZES[entry.id];
  if (!s && entry && entry.size && entry.size.length >= 3) s = entry.size;
  return s || [1, 1, 1];
}
function footprintOf(entry) {
  var s = sizeOf(entry);
  var sc = num(entry && entry.scale, 1);
  var rad = Math.max(+s[0] || 1, +s[2] || 1) * 0.5 * sc;
  var role = entry && entry.role;
  if (role === 'road') rad = Math.max(0.8, rad * 0.85);     /* 평평한 도로 타일 — 불필요하게 넓게 잡지 않는다 */
  return round2(Math.max(0.3, rad));
}
function heightOf(entry) {
  var s = sizeOf(entry);
  return round2((+s[1] || 1) * num(entry && entry.scale, 1));
}

/* 외곽 안전 링 경계 — 중심 거리 [max(24, 20+발자국), 44] */
function ringBounds(footR) {
  var rMin = Math.max(RING.min, SAFE_R + (+footR || 0));
  var rMax = RING.max;
  if (rMin > rMax) { rMin = RING.min; }
  return [rMin, rMax];
}

/* 한 자리 검사 — { ok, reason } */
function checkSpot(x, z, footR, obstacles, placed, gap) {
  var d0 = Math.hypot(x, z);
  if (d0 < RING.min - 1e-6 || d0 > RING.max + 1e-6) return { ok: false, reason: 'ring' };
  if (d0 - footR < SAFE_R - 1e-6) return { ok: false, reason: 'safe-zone' };
  var i;
  if (obstacles) {
    for (i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (!o) continue;
      if (Math.hypot(x - o.x, z - o.z) < (+o.r || 0) + footR) return { ok: false, reason: 'obstacle' };
    }
  }
  if (SEGMENTS) {
    for (i = 0; i < SEGMENTS.length; i++) {
      var s = SEGMENTS[i];
      if (distToSegment(x, z, s.x1, s.z1, s.x2, s.z2) < s.w * 0.5 + footR + PATH_CLEAR) return { ok: false, reason: 'path' };
    }
  }
  if (placed && placed.length) {
    var g = (gap == null) ? PROP_GAP : gap;
    for (i = 0; i < placed.length; i++) {
      var p = placed[i];
      if (Math.hypot(x - p.x, z - p.z) < footR + (+p.footR || 0) + g) return { ok: false, reason: 'overlap' };
    }
  }
  return { ok: true, reason: '' };
}

function defaultTurn(role) {
  if (role === 'tree' || role === 'bush' || role === 'rock' || role === 'prop') return 'random';
  if (role === 'road' || role === 'car') return 'tangent';
  return 'face';                                     /* building · lamp · wall · street */
}
function normalizeEntry(theme, raw, k) {
  var id = String(raw[0]);
  var role = String(raw[1] || 'prop');
  var scale = num(raw[2], 1);
  var opt = raw[3] || {};
  var e = {
    index: k, id: id, role: role, scale: scale,
    pack: opt.pack || THEME_PACK[theme] || theme,
    turn: opt.turn || defaultTurn(role),
    jitter: (opt.jitter === undefined) ? (role === 'tree' || role === 'bush' || role === 'rock' || role === 'car' || role === 'prop') : !!opt.jitter,
    gap: (opt.gap !== undefined) ? +opt.gap : (role === 'road' ? 0.4 : (role === 'car' ? 0.8 : PROP_GAP)),
    y: (opt.y !== undefined) ? +opt.y : ((role === 'road' || role === 'car') ? 0.05 : 0),
    cast: opt.cast !== undefined ? !!opt.cast : !(role === 'road')
  };
  e.key = e.pack + '/' + e.id.toLowerCase();
  e.size = SIZES[e.id] || [1, 1, 1];
  return e;
}
function entryJitter(e, rng) {
  if (!e.jitter) return 1;
  return 0.92 + rng() * 0.18;
}

/* 순수 배치 — THREE 없이 좌표만 계산한다. 결정적(시드 고정). */
function planPositions(theme, opts) {
  opts = opts || {};
  var plan = PLANS[theme];
  if (!plan) return [];
  var cap = (opts.cap != null) ? Math.max(0, Math.min(64, Math.round(+opts.cap) || 0)) : capFor(opts.lowSpec);
  var obstacles = opts.obstacles || buildObstacles();
  var rng = makeRng((opts.seed != null ? +opts.seed : SEED[theme]) || 1);
  var placed = [];
  var baseAng = THEME_ANGLE[theme] || 0;
  for (var k = 0; k < plan.length && placed.length < cap; k++) {
    var e = normalizeEntry(theme, plan[k], k);
    var jit = entryJitter(e, rng);
    var sc = round3(e.scale * jit);
    var sized = { id: e.id, role: e.role, scale: sc, size: e.size };
    var footR = footprintOf(sized);
    var b = ringBounds(footR);
    var span = Math.max(0.01, b[1] - b[0]);
    var a0 = baseAng + k * GOLDEN + (rng() - 0.5) * 0.42;
    var baseR = b[0] + rng() * span;
    var hit = null, ang = 0, rr = 0;
    for (var t = 0; t < TRY_MAX; t++) {
      ang = a0 + t * 0.83;                                   /* 47.5° 씩 넓게 재탐색 */
      rr = b[0] + (((baseR - b[0]) + t * 2.93) % span);
      var x = Math.cos(ang) * rr, z = Math.sin(ang) * rr;
      if (checkSpot(x, z, footR, obstacles, placed, e.gap).ok) { hit = { x: x, z: z }; break; }
    }
    if (!hit) continue;
    var ry;
    if (e.turn === 'random') ry = rng() * TAU;
    else if (e.turn === 'tangent') ry = -ang;
    else ry = ang - Math.PI / 2;                             /* +Z 정면이 광장 중심을 향하게 */
    placed.push({
      index: k, id: e.id, pack: e.pack, key: e.key, role: e.role,
      x: round2(hit.x), z: round2(hit.z), r: round2(rr), angle: round3(ang),
      footR: footR, scale: sc, height: heightOf(sized), ry: round3(ry), y: e.y, cast: e.cast, gap: e.gap
    });
  }
  return placed;
}

/* ================================================================ 4-b) v162 근경 랜드마크 — 눈앞 10~17m 배치 (순수 · 결정적) */
function checkNearSpot(x, z, footR, obstacles, placed, gap) {
  var d0 = Math.hypot(x, z);
  if (d0 < NEAR_RING.min - 1e-6 || d0 > NEAR_RING.max + 1e-6) return { ok: false, reason: 'near-ring' };
  if (d0 - footR < PLAZA_CLEAR - 1e-6) return { ok: false, reason: 'plaza-clear' };
  var i;
  if (obstacles) {
    for (i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (!o) continue;
      if (Math.hypot(x - o.x, z - o.z) < (+o.r || 0) + footR + NEAR_CLEAR) return { ok: false, reason: 'obstacle' };
    }
  }
  if (SEGMENTS) {
    for (i = 0; i < SEGMENTS.length; i++) {
      var s = SEGMENTS[i];
      if (distToSegment(x, z, s.x1, s.z1, s.x2, s.z2) < s.w * 0.5 + footR + NEAR_PATH_CLEAR) return { ok: false, reason: 'path' };
    }
  }
  if (placed && placed.length) {
    var g = (gap == null) ? NEAR_GAP : gap;
    for (i = 0; i < placed.length; i++) {
      var p = placed[i];
      if (Math.hypot(x - p.x, z - p.z) < footR + (+p.footR || 0) + g) return { ok: false, reason: 'overlap' };
    }
  }
  return { ok: true, reason: '' };
}
function planNearPositions(theme, opts) {
  opts = opts || {};
  var plan = NEAR_PLANS[theme];
  if (!plan) return [];
  var obstacles = opts.obstacles || buildObstacles();
  var rng = makeRng(((opts.seed != null ? +opts.seed : SEED[theme]) || 1) + 700);
  var placed = [];
  for (var k = 0; k < plan.length && k < NEAR_SLOTS.length; k++) {
    var slot = NEAR_SLOTS[k];
    var e = normalizeEntry(theme, plan[k], 1000 + k);
    var sc = round3(e.scale);                          /* 근경 랜드마크는 지터 없이 계획 배율 그대로(결정적) */
    var sized = { id: e.id, role: e.role, scale: sc, size: e.size };
    var footR = footprintOf(sized);
    var chosen = null;
    for (var ai = 0; ai < slot.anchors.length; ai++) {
      var a = slot.anchors[ai];
      var ang = a[0] * DEG, rr = a[1];
      var x = Math.cos(ang) * rr, z = Math.sin(ang) * rr;
      if (checkNearSpot(x, z, footR, obstacles, placed, NEAR_GAP).ok) { chosen = { x: x, z: z, ang: ang, rr: rr }; break; }
    }
    if (!chosen) continue;
    var ry;
    if (e.turn === 'random') ry = rng() * TAU;
    else if (e.turn === 'tangent') ry = -chosen.ang;
    else ry = chosen.ang - Math.PI / 2;                /* +Z 정면이 광장 중심을 향하게 */
    placed.push({
      index: 1000 + k, id: e.id, pack: e.pack, key: e.key, role: e.role,
      x: round2(chosen.x), z: round2(chosen.z), r: round2(chosen.rr), angle: round3(chosen.ang),
      footR: footR, scale: sc, height: heightOf(sized), ry: round3(ry), y: e.y, cast: e.cast, gap: e.gap,
      near: true, slot: slot.id
    });
  }
  return placed;
}

/* ================================================================ 5) 공유 자원 표시 · 비공유 dispose */
function sharedAdd(res) {
  if (!res || (typeof res !== 'object' && typeof res !== 'function')) return false;
  try {
    if (sharedSet) { if (sharedSet.has(res)) return false; sharedSet.add(res); }
    else { if (sharedList.indexOf(res) >= 0) return false; sharedList.push(res); }
    res.userData = res.userData || {};
    res.userData._v153Shared = true;
    stats.sharedMarked++;
    return true;
  } catch (e) { return false; }
}
function isSharedRes(res) {
  if (!res || (typeof res !== 'object' && typeof res !== 'function')) return false;
  try {
    if (sharedSet && sharedSet.has(res)) return true;
    if (!sharedSet && sharedList.indexOf(res) >= 0) return true;
    if (res.userData && (res.userData._v153Shared === true || res.userData.shared === true)) return true;
  } catch (e) {}
  return false;
}
function markSharedAll(res) {
  if (!res || typeof res !== 'object') return;
  sharedAdd(res);
  try {
    var MP = root.MobilePerf;
    if (MP && typeof MP.markShared === 'function') MP.markShared(res);
  } catch (e) {}
}
function eachMaterial(m, fn) {
  if (!m) return;
  if (Array.isArray(m)) { for (var i = 0; i < m.length; i++) eachMaterial(m[i], fn); return; }
  if (typeof m === 'object') fn(m);
}
function eachTextureOf(m, fn) {
  if (!m || typeof m !== 'object') return;
  for (var k in m) {
    if (!own(m, k)) continue;
    var v;
    try { v = m[k]; } catch (e) { continue; }
    if (v && v.isTexture) fn(v);
  }
  try {
    if (m.uniforms && typeof m.uniforms === 'object') {
      for (var u in m.uniforms) {
        var uv = m.uniforms[u] && m.uniforms[u].value;
        if (uv && uv.isTexture) fn(uv);
      }
    }
  } catch (e2) {}
}
function walkTree(obj, fn) {
  if (!obj) return;
  try {
    if (typeof obj.traverse === 'function') { obj.traverse(fn); return; }
    fn(obj);
    var ch = obj.children || [];
    for (var i = 0; i < ch.length; i++) walkTree(ch[i], fn);
  } catch (e) {}
}
/* 원본 GLTF(scene)의 자원을 공유로 등록 — dispose 대상에서 제외된다 */
function registerSource(scene) {
  if (!scene) return 0;
  try {
    if (sourceDone) { if (sourceDone.has(scene)) return 0; sourceDone.add(scene); }
    else { if (sourceList.indexOf(scene) >= 0) return 0; sourceList.push(scene); }
  } catch (e) {}
  var n = 0;
  walkTree(scene, function (node) {
    if (!node) return;
    if (node.geometry) { markSharedAll(node.geometry); n++; }
    eachMaterial(node.material, function (m) {
      markSharedAll(m); n++;
      eachTextureOf(m, function (t) { markSharedAll(t); n++; });
    });
  });
  return n;
}
function disposeMaterialTextures(m, out) {
  eachTextureOf(m, function (t) {
    if (isSharedRes(t)) { out.skipped++; return; }
    try { if (typeof t.dispose === 'function') { t.dispose(); out.textures++; } } catch (e) { out.errors++; }
  });
}
/* 자체 폴백 비공유 dispose — 공유(GLTF 캐시) 자원은 절대 건드리지 않는다 */
function ownDisposeTree(group) {
  var out = { nodes: 0, geometries: 0, materials: 0, textures: 0, skipped: 0, errors: 0, via: 'own' };
  walkTree(group, function (node) {
    if (!node || typeof node !== 'object') return;
    out.nodes++;
    try {
      if (node.geometry) {
        if (isSharedRes(node.geometry)) out.skipped++;
        else if (typeof node.geometry.dispose === 'function') { node.geometry.dispose(); out.geometries++; }
      }
    } catch (e) { out.errors++; }
    eachMaterial(node.material, function (m) {
      if (isSharedRes(m)) { out.skipped++; return; }
      disposeMaterialTextures(m, out);
      try { if (typeof m.dispose === 'function') { m.dispose(); out.materials++; } } catch (e2) { out.errors++; }
    });
  });
  return out;
}
function disposeGroup(group) {
  if (!group) return { nodes: 0, geometries: 0, materials: 0, textures: 0, skipped: 0, errors: 0, via: 'none' };
  var out = null;
  var MP = root.MobilePerf;
  if (MP && typeof MP.disposeTree === 'function') {
    try {
      var r = MP.disposeTree(group, { skipShared: true });
      if (r && typeof r === 'object') {
        out = { nodes: num(r.nodes, 0), geometries: num(r.geometries, 0), materials: num(r.materials, 0), textures: num(r.textures, 0), skipped: num(r.skipped, 0), errors: num(r.errors, 0), via: 'MobilePerf' };
      }
    } catch (e) { out = null; }
  }
  if (!out) out = ownDisposeTree(group);
  stats.disposed += out.geometries + out.materials + out.textures;
  stats.skippedShared += out.skipped;
  return out;
}
/* 그룹 완전 제거: scene 에서 떼고 · 자식 0 · visible=false */
function detachGroup(group, scene) {
  try { if (group.parent && typeof group.parent.remove === 'function') group.parent.remove(group); } catch (e) {}
  try { if (group.parent && typeof scene.remove === 'function') scene.remove(group); } catch (e2) {}
  try { group.visible = false; } catch (e3) {}
  try { if (group.children && group.children.length) group.children.length = 0; } catch (e4) {}
  try { group.parent = null; } catch (e5) {}
}

/* ================================================================ 6) 테마 그룹 해제 */
function removeOwnSolids(list) {
  var n = 0;
  try {
    var f = D.W && D.W.field;
    var solids = f && f.solids;
    if (list && list.length && solids && solids.length) {
      for (var i = solids.length - 1; i >= 0; i--) {
        var s = solids[i];
        if (s && s.v153 && list.indexOf(s) >= 0) { solids.splice(i, 1); n++; }
      }
    }
  } catch (e) { stats.errors++; }
  stats.solidsRemoved += n;
  return n;
}
function teardownCurrent() {
  var info = { removed: 0, disposed: 0, skipped: 0, via: '', solidsRemoved: 0, geometries: 0, materials: 0, textures: 0 };
  if (!current) return info;
  var cur = current;
  current = null;
  currentThemeId = 'plaza';
  info.solidsRemoved = removeOwnSolids(cur.solids);
  var res = disposeGroup(cur.group);
  detachGroup(cur.group, cur.scene);
  info.disposed = res.geometries + res.materials + res.textures;
  info.skipped = res.skipped;
  info.geometries = res.geometries; info.materials = res.materials; info.textures = res.textures;
  info.via = res.via;
  info.removed = 1;
  stats.teardown++;
  return info;
}
/* scene 에 남은 우리 테마 그룹 흔적 청소(방어적) */
function sweepOrphans(scene) {
  var n = 0;
  try {
    if (!scene || !scene.children) return 0;
    for (var i = scene.children.length - 1; i >= 0; i--) {
      var c = scene.children[i];
      if (c && c.userData && c.userData.v153 && c.userData.kind === GROUP_KIND) {
        disposeGroup(c); detachGroup(c, scene); n++;
      }
    }
  } catch (e) {}
  return n;
}

/* ================================================================ 7) 씬 · 클론 */
function resolveScene(opts) {
  try {
    if (opts && opts.scene) return opts.scene;
    var f = D.W && D.W.field;
    return (f && f.scene) || null;
  } catch (e) { return null; }
}
function cloneModel(gltf) {
  try {
    if (!gltf) return null;
    var src = gltf.scene || gltf;
    if (!src || typeof src.clone !== 'function') return null;
    registerSource(src);
    var c = src.clone(true);
    if (!c) return null;
    return c;
  } catch (e) { stats.errors++; return null; }
}

/* ================================================================ 8) 적용 */
function collectExtras(theme, map) {
  var plan = PLANS[theme] || [], keys = [], seen = {};
  for (var i = 0; i < plan.length; i++) {
    var e = normalizeEntry(theme, plan[i], i);
    if (e.pack === THEME_PACK[theme]) continue;
    if (map[e.key] || seen[e.key]) continue;
    seen[e.key] = 1; keys.push(e.key);
  }
  return keys;
}
function buildModelMap(theme, res) {
  var map = {};
  var list = (res && res.models) || [];
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (!m || !m.id) continue;
    var pack = m.pack || THEME_PACK[theme];
    var key = pack + '/' + String(m.id).toLowerCase();
    if (!map[key] && m.gltf) map[key] = m;
  }
  return map;
}
function registerSolids(placed) {
  var added = [];
  try {
    var f = D.W && D.W.field;
    var solids = f && f.solids;
    if (!solids || !solids.length && !Array.isArray(solids)) return added;
    for (var i = 0; i < placed.length; i++) {
      var p = placed[i];
      if (p.role === 'road') continue;
      var sr = Math.max(0.32, round2(p.footR * 0.72));
      if (p.role === 'car') sr = Math.max(0.9, round2(p.footR * 0.8));
      if (p.role === 'lamp' || p.role === 'street') sr = Math.max(0.3, sr);
      var s = { x: p.x, z: p.z, r: sr, kind: 'theme-' + p.role, v153: true };
      solids.push(s); added.push(s);
    }
    stats.solidsAdded += added.length;
  } catch (e) { stats.errors++; }
  return added;
}

/* v162: 테마 소품 재질 1회 톤 정렬 — 원본 GLTF 재질 공유를 그대로 두고 값만 본게임 필드 기준으로 맞춘다.
   fake THREE 등 값이 없는 재질은 조용히 건너뛴다(예외 0). */
function tuneThemeMaterial(mat) {
  var n = 0;
  if (!mat) return 0;
  var list = (mat.length != null && typeof mat !== 'string') ? mat : [mat];
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (!m || typeof m !== 'object') continue;
    var ud = m.userData || (m.userData = {});
    if (ud._v162Tone === true) continue;
    try {
      if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
        if (m.envMapIntensity == null || typeof m.envMapIntensity === 'number') { m.envMapIntensity = TONE.envMapIntensity; n++; }
        if (typeof m.roughness === 'number' && isFinite(m.roughness)) { m.roughness = Math.max(TONE.roughnessMin, Math.min(TONE.roughnessMax, m.roughness)); n++; }
        if (typeof m.metalness === 'number' && isFinite(m.metalness)) { m.metalness = Math.min(m.metalness, TONE.metalness); n++; }
      }
    } catch (e) { /* 값이 막힌 재질은 그대로 */ }
    ud._v162Tone = true;
    if (n) { stats.toneMaterials++; try { m.needsUpdate = true; } catch (e2) {} }
  }
  return n;
}
function finalizeApply(theme, opts, mySeq, td, map, sceneFallback) {
  if (mySeq !== seq) { stats.superseded++; return fail('superseded', theme, { removed: td.removed, disposed: td.disposed, skippedShared: td.skipped }); }
  var THREE = root.THREE;
  var scene = resolveScene(opts) || sceneFallback;
  if (!scene) return fail('no-scene', theme, { removed: td.removed, disposed: td.disposed, skippedShared: td.skipped });
  var cap = capFor(opts.lowSpec);
  var obstacles = (opts && opts.obstacles) ? opts.obstacles : buildObstacles();
  /* v162: 근경 랜드마크(10~17m · 5종) 먼저 + 외곽 테마 소품(24~44m · cap 24/12) */
  var near = planNearPositions(theme, { obstacles: obstacles, seed: opts.seed });
  var outer = planPositions(theme, { cap: cap, obstacles: obstacles, lowSpec: opts.lowSpec, seed: opts.seed });
  var planned = near.concat(outer);
  var group;
  try { group = new THREE.Group(); } catch (e) { return fail('no-three-group', theme); }
  try {
    group.name = 'v153-kaykit-worlds-' + theme;
    group.userData = { v153: true, kind: GROUP_KIND, theme: theme, count: 0, ring: [RING.min, RING.max], lowSpec: isLowSpec(), cap: cap };
  } catch (e2) {}
  var placed = [], missing = [], i;
  for (i = 0; i < planned.length; i++) {
    var p = planned[i];
    var m = map[p.key];
    if (!m || !m.gltf) { missing.push(p.id); continue; }
    var clone = cloneModel(m.gltf);
    if (!clone) { missing.push(p.id); continue; }
    try {
      var holder = new THREE.Group();
      holder.name = 'v153-' + theme + '-' + p.id;
      if (holder.position && typeof holder.position.set === 'function') holder.position.set(p.x, p.y, p.z);
      if (holder.rotation) holder.rotation.y = p.ry;
      if (holder.scale && typeof holder.scale.setScalar === 'function') holder.scale.setScalar(p.scale);
      holder.userData = { v153: true, kind: 'theme-prop', theme: theme, modelId: p.id, role: p.role, footR: p.footR };
      holder.add(clone);
      walkTree(clone, function (n) {
        if (!n || !(n.isMesh || n.isSkinnedMesh)) return;
        try { n.castShadow = !!p.cast; n.receiveShadow = true; } catch (e3) {}
        try { tuneThemeMaterial(n.material); } catch (e5) {}
      });
      group.add(holder);
      placed.push(p);
    } catch (e4) { stats.errors++; missing.push(p.id); }
  }
  if (!placed.length) {
    disposeGroup(group); detachGroup(group, scene);
    return fail('no-clone', theme, { removed: td.removed, disposed: td.disposed, skippedShared: td.skipped, missing: missing });
  }
  try { group.userData.count = placed.length; } catch (e5) {}
  try { scene.add(group); } catch (e6) { disposeGroup(group); return fail('scene-add-failed', theme, {}); }
  var solids = registerSolids(placed);
  current = { theme: theme, group: group, placed: placed, solids: solids, scene: scene, at: Date.now() };
  currentThemeId = theme;
  stats.applies++;
  stats.placed += placed.length;
  try {
    var MP = root.MobilePerf;
    if (MP && typeof MP.requestShadowUpdate === 'function') MP.requestShadowUpdate();
  } catch (e7) {}
  lastReason = '';
  var roles = {};
  for (i = 0; i < placed.length; i++) roles[placed[i].role] = (roles[placed[i].role] || 0) + 1;
  var nearPlaced = 0;
  for (i = 0; i < placed.length; i++) if (placed[i].near) nearPlaced++;
  return resultOf(true, theme, {
    reason: '', placed: placed.length, cap: cap, roles: roles, missing: missing,
    nearPlaced: nearPlaced, nearCap: near.length, outerPlaced: placed.length - nearPlaced,
    removed: td.removed, disposed: td.disposed, skippedShared: td.skipped,
    positions: placed.map(function (q) { return { id: q.id, x: q.x, z: q.z, r: q.r, role: q.role, near: !!q.near, nearSlot: q.slot || '' }; }),
    source: (opts && opts.source) || 'api', at: current.at
  });
}

function applyPlaza(opts) {
  seq++;                                              /* 진행 중 로드 무효화 */
  var td = teardownCurrent();
  var scene = resolveScene(opts);
  var swept = sweepOrphans(scene);
  currentThemeId = 'plaza';
  stats.applies++;
  lastReason = '';
  return resultOf(true, 'plaza', {
    placed: 0, hidden: true, removed: td.removed + swept, disposed: td.disposed, skippedShared: td.skipped,
    source: (opts && opts.source) || 'api', roles: {}, missing: [], positions: []
  });
}

function applyThemeCore(themeId, opts) {
  opts = opts || {};
  try {
    var theme = (themeId == null) ? '' : String(themeId);
    if (!isFieldTheme(theme)) {
      stats.ignored++;
      return Promise.resolve(fail('unknown-theme', theme));
    }
    if (theme === 'plaza') return Promise.resolve(applyPlaza(opts));
    /* 같은 테마 재요청 — 같은 scene 에 이미 떠 있으면 재사용 */
    if (!opts.force && current && current.theme === theme && current.group && current.group.parent &&
        current.scene === resolveScene(opts)) {
      var reuse = resultOf(true, theme, {
        placed: current.placed.length, reused: true, source: opts.source || 'api',
        positions: current.placed.map(function (q) { return { id: q.id, x: q.x, z: q.z, r: q.r, role: q.role }; })
      });
      return Promise.resolve(reuse);
    }
    var mySeq = ++seq;
    var td = teardownCurrent();
    var tdInfo = { removed: td.removed, disposed: td.disposed, skipped: td.skipped, skippedShared: td.skipped };

    var KC = root.KayKitCatalog;
    if (!KC) { stats.blockedNoCatalog++; return Promise.resolve(fail('no-kaykit-catalog', theme, tdInfo)); }
    var THREE = root.THREE;
    if (!THREE || typeof THREE.GLTFLoader !== 'function') return Promise.resolve(fail('no-gltf-loader', theme, tdInfo));
    var scene0 = resolveScene(opts);
    if (!scene0) return Promise.resolve(fail('no-scene', theme, tdInfo));
    if (typeof THREE.Group !== 'function') return Promise.resolve(fail('no-three-group', theme, tdInfo));

    stats.themeLoads++;
    var chain = Promise.resolve();
    if (typeof KC.isReady === 'function' && !KC.isReady()) {
      if (typeof KC.loadCatalog !== 'function') return Promise.resolve(fail('catalog-not-ready', theme, tdInfo));
      chain = chain.then(function () { return KC.loadCatalog(); }).then(null, function (err) {
        var e = new Error('catalog-load-failed: ' + str(err)); e.v153Reason = 'catalog-load-failed'; throw e;
      }).then(function () {
        if (typeof KC.isReady === 'function' && !KC.isReady()) { var e2 = new Error('catalog-not-ready'); e2.v153Reason = 'catalog-not-ready'; throw e2; }
      });
    }
    return chain.then(function () {
      if (typeof KC.loadTheme !== 'function') { var e3 = new Error('no-loadTheme'); e3.v153Reason = 'no-load-theme'; throw e3; }
      return KC.loadTheme(theme);
    }).then(function (res) {
      if (mySeq !== seq) { stats.superseded++; return fail('superseded', theme, tdInfo); }
      if (!res || !res.models || !res.models.length) return fail('no-models', theme, tdInfo);
      var map = buildModelMap(theme, res);
      var extras = collectExtras(theme, map);
      if (!extras.length) return finalizeApply(theme, opts, mySeq, td, map, scene0);
      return Promise.all(extras.map(function (key) {
        var slash = key.indexOf('/');
        var pack = key.slice(0, slash), id = key.slice(slash + 1);
        if (typeof KC.loadModel !== 'function') return null;
        stats.extraLoads++;
        return Promise.resolve().then(function () { return KC.loadModel(pack, id); }).then(function (gltf) {
          if (gltf) map[key] = { id: id, pack: pack, gltf: gltf, key: key, size: SIZES[id] || null };
        }, function () { /* 보조 모델 실패는 조용히 건너뛴다 */ });
      })).then(function () {
        return finalizeApply(theme, opts, mySeq, td, map, scene0);
      });
    }).then(null, function (err) {
      if (mySeq !== seq) { stats.superseded++; return fail('superseded', theme, tdInfo); }
      stats.errors++;
      var reason = (err && err.v153Reason) ? err.v153Reason : 'theme-load-failed';
      var f = fail(reason, theme, tdInfo);
      f.error = str(err);
      return f;
    });
  } catch (e) {
    stats.errors++;
    return Promise.resolve(fail('exception', themeId, { error: str(e) }));
  }
}

/* ================================================================ 8.5) v158 테마 무드 — 하늘·조명·안개 틴트 + plaza 스냅샷 원복 + 도착 토스트 */
var MOOD_KEYS = ['fogR', 'fogG', 'fogB', 'fogNear', 'fogFar', 'hemiR', 'hemiG', 'hemiB', 'hemiGr', 'hemiGg', 'hemiGb', 'hemiI', 'sunR', 'sunG', 'sunB', 'sunI'];
var mood = {
  theme: 'plaza', active: false, prog: 1, from: null,
  snapshot: null, refs: null, lastBase: null, lastOut: null, hookW: null,
  transitions: 0, restores: 0, frames: 0, skips: 0, toasts: 0, errors: 0
};

function moodColorRGB(c, r, g, b) {
  try { if (c && typeof c.setRGB === 'function') { c.setRGB(r, g, b); return; } } catch (e) {}
  try { if (c) { c.r = r; c.g = g; c.b = b; } } catch (e2) {}
}
function readMoodValues(L) {
  return {
    fogR: +L.fog.color.r, fogG: +L.fog.color.g, fogB: +L.fog.color.b,
    fogNear: +L.fog.near, fogFar: +L.fog.far,
    hemiR: +L.hemi.color.r, hemiG: +L.hemi.color.g, hemiB: +L.hemi.color.b,
    hemiGr: +L.hemi.groundColor.r, hemiGg: +L.hemi.groundColor.g, hemiGb: +L.hemi.groundColor.b,
    hemiI: +L.hemi.intensity,
    sunR: +L.sun.color.r, sunG: +L.sun.color.g, sunB: +L.sun.color.b,
    sunI: +L.sun.intensity
  };
}
function writeMoodValues(L, v) {
  moodColorRGB(L.fog.color, v.fogR, v.fogG, v.fogB);
  try { L.fog.near = v.fogNear; L.fog.far = v.fogFar; } catch (e) {}
  moodColorRGB(L.hemi.color, v.hemiR, v.hemiG, v.hemiB);
  moodColorRGB(L.hemi.groundColor, v.hemiGr, v.hemiGg, v.hemiGb);
  try { L.hemi.intensity = v.hemiI; } catch (e2) {}
  moodColorRGB(L.sun.color, v.sunR, v.sunG, v.sunB);
  try { L.sun.intensity = v.sunI; } catch (e3) {}
}
/* D.W.field 의 현재 씬·안개·라이트 — 하나라도 없으면 null (조용히 스킵) */
function fieldLights() {
  try {
    var f = D.W && D.W.field;
    if (!f || !f.scene) return null;
    var fog = f.scene.fog, hemi = f.hemi, sun = f.sun;
    if (!fog || !fog.color || !hemi || !hemi.color || !hemi.groundColor || !sun || !sun.color) return null;
    if (!isFinite(+fog.near) || !isFinite(+fog.far) || !isFinite(+hemi.intensity) || !isFinite(+sun.intensity)) return null;
    var cols = [fog.color, hemi.color, hemi.groundColor, sun.color];
    for (var i = 0; i < cols.length; i++) {
      if (!isFinite(+cols[i].r) || !isFinite(+cols[i].g) || !isFinite(+cols[i].b)) return null;
    }
    return { scene: f.scene, fog: fog, hemi: hemi, sun: sun };
  } catch (e) { return null; }
}
function sameMoodRefs(L) {
  return !!(mood.refs && L && mood.refs.scene === L.scene && mood.refs.fog === L.fog && mood.refs.hemi === L.hemi && mood.refs.sun === L.sun);
}
function captureMoodSnapshot(L) {
  return { scene: L.scene, fog: L.fog, hemi: L.hemi, sun: L.sun, values: readMoodValues(L) };
}
/* 기준값 읽기 — updateField 가 새로 써 주지 않았으면(직전에 우리가 쓴 값 그대로면) 저장해 둔 기준값을 쓴다(틴트 중첩 0) */
function readMoodBase(L) {
  var cur = readMoodValues(L);
  if (!mood.lastOut || !mood.lastBase || !sameMoodRefs(L)) return cur;
  var out = {};
  for (var i = 0; i < MOOD_KEYS.length; i++) {
    var k = MOOD_KEYS[i];
    out[k] = (Math.abs(cur[k] - mood.lastOut[k]) < 1e-9) ? mood.lastBase[k] : cur[k];
  }
  return out;
}
function moodClampColor(v) { return v < 0 ? 0 : (v > 2 ? 2 : v); }
function moodTargetValues(theme, base) {
  var m = own(MOODS, theme) ? MOODS[theme] : null;
  if (!m) return null;
  var t = {
    fogR: moodClampColor(base.fogR * m.fog[0]), fogG: moodClampColor(base.fogG * m.fog[1]), fogB: moodClampColor(base.fogB * m.fog[2]),
    fogNear: Math.max(1, base.fogNear * m.fogNear), fogFar: Math.max(2, base.fogFar * m.fogFar),
    hemiR: moodClampColor(base.hemiR * m.hemiSky[0]), hemiG: moodClampColor(base.hemiG * m.hemiSky[1]), hemiB: moodClampColor(base.hemiB * m.hemiSky[2]),
    hemiGr: moodClampColor(base.hemiGr * m.hemiGround[0]), hemiGg: moodClampColor(base.hemiGg * m.hemiGround[1]), hemiGb: moodClampColor(base.hemiGb * m.hemiGround[2]),
    hemiI: base.hemiI * m.hemiI,
    sunR: moodClampColor(base.sunR * m.sun[0]), sunG: moodClampColor(base.sunG * m.sun[1]), sunB: moodClampColor(base.sunB * m.sun[2]),
    sunI: base.sunI * m.sunI
  };
  if (t.fogFar <= t.fogNear) t.fogFar = t.fogNear + 1;
  return t;
}
/* D.W.updateField 를 1회 래핑 — 하루 시간대(TOD) 계산 뒤에 테마 무드를 덧입힌다 */
var _moodHookDone = false;   /* v171(44593): 테마 전환 · 재호출 때도 이중 래핑 0 (모듈 스코프 1회) */
function ensureMoodHook() {
  try {
    var W = D.W;
    if (_moodHookDone) { if (W && W.updateField && W.updateField.__v153kwMoodHooked) { mood.hookW = W; return true; } return false; }
    if (!W || typeof W.updateField !== 'function') return false;
    if (W.updateField.__v153kwMoodHooked) { mood.hookW = W; _moodHookDone = true; return true; }
    var orig = W.updateField;
    var wrapped = function (dt) {
      var r = orig.apply(this, arguments);
      try { tickMood(typeof dt === 'number' && isFinite(dt) ? dt : 0); } catch (e) { mood.errors++; }
      return r;
    };
    wrapped.__v153kwMoodHooked = true;
    wrapped.__v153kwMoodOrig = orig;
    W.updateField = wrapped;
    mood.hookW = W; _moodHookDone = true;
    return true;
  } catch (e2) { mood.errors++; return false; }
}
function moodHooked() {
  try { return !!(D.W && D.W.updateField && D.W.updateField.__v153kwMoodHooked === true); } catch (e) { return false; }
}
/* 프레임 보간 — prog 0→1 을 0.45초에 걸쳐 lerp, prog 1 이후엔 매 프레임 목표 틴트 유지 */
function tickMood(dt) {
  if (!mood.active) return false;
  var L = fieldLights();
  if (!L) return false;
  if (!sameMoodRefs(L)) {
    /* 씬/라이트가 새로 만들어졌으면(새로고침 복원 등) 새 기준선으로 다시 스냅샷 */
    mood.snapshot = captureMoodSnapshot(L);
    mood.refs = { scene: L.scene, fog: L.fog, hemi: L.hemi, sun: L.sun };
    mood.lastBase = null; mood.lastOut = null;
    mood.from = readMoodValues(L);
    mood.prog = 0;
  }
  var base = readMoodBase(L);
  var target = moodTargetValues(mood.theme, base);
  if (!target) return false;
  if (mood.prog < 1) {
    var step = (dt > 0 ? dt : 0) / MOOD_DUR;
    mood.prog = Math.min(1, mood.prog + step);
  }
  var a = clamp(mood.prog, 0, 1);
  var out = {}, i, k;
  if (a >= 1 || !mood.from) {
    for (i = 0; i < MOOD_KEYS.length; i++) { k = MOOD_KEYS[i]; out[k] = target[k]; }
  } else {
    for (i = 0; i < MOOD_KEYS.length; i++) { k = MOOD_KEYS[i]; out[k] = mood.from[k] + (target[k] - mood.from[k]) * a; }
  }
  writeMoodValues(L, out);
  mood.lastBase = base; mood.lastOut = out;
  mood.frames++;
  return true;
}
function moodToastText(theme) {
  var m = own(MOODS, theme) ? MOODS[theme] : null;
  return (m && m.toast) || '';
}
function shouldToastMood(theme, opts) {
  if (!theme || theme === 'plaza' || !moodToastText(theme)) return false;
  if (opts && (opts.silent === true || opts.toast === false)) return false;
  var src = String((opts && opts.source) || '');
  if (src === 'boot' || src === 'scene-rebuild') return false;
  return true;
}
function showMoodToast(theme) {
  var text = moodToastText(theme);
  if (!text) return false;
  try {
    var UI = D.UI;
    if (UI && typeof UI.toast === 'function') {
      UI.toast(text, 'good');
      mood.toasts++; stats.moodToasts++;
      return true;
    }
  } catch (e) { mood.errors++; }
  return false;
}
/* 테마 진입 — plaza 기준값 스냅샷 후 0.45초 보간 시작 (+ 도착 토스트 1줄) */
function startMood(theme, opts) {
  opts = opts || {};
  if (!theme || theme === 'plaza' || !own(MOODS, theme)) {
    if (theme === 'plaza') stopMood();
    return { ok: false, theme: theme || '', reason: 'no-mood' };
  }
  ensureMoodHook();
  var toasted = false;
  if (shouldToastMood(theme, opts)) toasted = showMoodToast(theme);
  var L = fieldLights();
  if (!L) {
    mood.skips++; stats.moodSkips++;
    return { ok: false, theme: theme, reason: 'no-lights', toast: toasted };
  }
  if (!sameMoodRefs(L)) {
    mood.snapshot = captureMoodSnapshot(L);        /* plaza 기본 외형·조명·안개 값 100% 스냅샷 */
    mood.refs = { scene: L.scene, fog: L.fog, hemi: L.hemi, sun: L.sun };
    mood.lastBase = null; mood.lastOut = null;
  } else if (!mood.snapshot) {
    mood.snapshot = captureMoodSnapshot(L);
  }
  mood.from = readMoodValues(L);
  mood.theme = theme;
  mood.active = true;
  mood.prog = 0;
  mood.transitions++;
  stats.moodEnters++;
  var hooked = moodHooked();
  if (!hooked) tickMood(MOOD_DUR);               /* updateField 훅이 없으면 즉시 적용 */
  return { ok: true, theme: theme, toast: toasted, hooked: hooked, prog: mood.prog };
}
/* plaza 복귀 — 스냅샷 값 그대로 정확히 원복하고 무드 해제 */
function stopMood() {
  var restored = false;
  if (mood.active || mood.snapshot) {
    try {
      var L = fieldLights();
      if (L && mood.snapshot && sameMoodRefs(L)) {
        writeMoodValues(L, mood.snapshot.values);
        restored = true; mood.restores++; stats.moodRestores++;
      }
    } catch (e) { mood.errors++; }
  }
  mood.theme = 'plaza'; mood.active = false; mood.prog = 1; mood.from = null;
  mood.snapshot = null; mood.refs = null; mood.lastBase = null; mood.lastOut = null;
  return { ok: true, theme: 'plaza', restored: restored };
}
function moodInfo() {
  return {
    theme: mood.theme, active: mood.active, prog: round3(mood.prog), dur: MOOD_DUR,
    hasSnapshot: !!mood.snapshot, hasLights: !!fieldLights(), hooked: moodHooked(),
    transitions: mood.transitions, restores: mood.restores, frames: mood.frames, skips: mood.skips, toasts: mood.toasts, errors: mood.errors,
    snapshot: mood.snapshot ? copy(mood.snapshot.values) : null
  };
}
/* applyTheme 공개 래퍼 — 성공 시 무드 진입, plaza/실패(그룹 없음) 시 정확 원복 */
function applyTheme(themeId, opts) {
  var p;
  try { p = applyThemeCore(themeId, opts); } catch (e) { p = Promise.resolve(fail('exception', themeId, { error: str(e) })); }
  return Promise.resolve(p).then(function (r) {
    try {
      if (r && r.ok) {
        if (r.theme && r.theme !== 'plaza') {
          if (r.reused) ensureMoodHook();
          else startMood(r.theme, opts || {});
        } else if (r.theme === 'plaza') {
          stopMood();
        }
      } else if (!current && (!mood.active || mood.theme !== 'plaza')) {
        stopMood();
      }
    } catch (e2) { mood.errors++; }
    return r;
  });
}

function applyFromEvent(detail) {
  stats.events++;
  var d = detail || {};
  var id = null;
  if (d.world != null && isFieldTheme(d.world)) id = String(d.world);
  else if (d.id != null && isFieldTheme(d.id)) id = String(d.id);
  else { stats.ignored++; return Promise.resolve({ ok: false, reason: 'not-field-world', ignored: true, world: d.world != null ? d.world : (d.id != null ? d.id : null) }); }
  return applyTheme(id, { source: 'cpl:world' });
}

function gameTheme() {
  try {
    var WH = root.WorldHub || D.WorldHub;
    if (WH && typeof WH.getTheme === 'function') {
      var t = WH.getTheme();
      if (isFieldTheme(t)) return String(t);
    }
    var g = D.game;
    var s = g && g.worldHub;
    if (s && isFieldTheme(s.theme)) return String(s.theme);
  } catch (e) {}
  return 'plaza';
}
function syncFromGame(opts) {
  var o = { source: 'sync' };
  if (opts) for (var k in opts) if (own(opts, k)) o[k] = opts[k];
  return applyTheme(gameTheme(), o);
}

/* ================================================================ 9) 이벤트 · 훅 · 부팅 */
function bindEvents() {
  if (_bound) return true;
  if (typeof root.addEventListener !== 'function') return false;
  try {
    root.addEventListener('cpl:world', function (ev) {
      try {
        var p = applyFromEvent(ev && ev.detail);
        if (p && typeof p.then === 'function') p.then(null, function () { stats.errors++; });
      } catch (e) { stats.errors++; }
    });
    _bound = true; stats.binds++;
    return true;
  } catch (e2) { stats.errors++; return false; }
}
function hookFieldBuild() {
  try {
    var W = D.W;
    if (!W || typeof W.buildFieldScene !== 'function') return false;
    if (W.buildFieldScene.__v153kwHooked) return true;
    var orig = W.buildFieldScene;
    var wrapped = function () {
      var r = orig.apply(this, arguments);
      try {
        ensureMoodHook();
        var scNow = resolveScene();
        /* v155: 새로고침 복원 — 부팅 시 첫 buildFieldScene 은 D.load 이후라 저장 테마(worldHub.theme)가 gameTheme() 에 있다.
           currentThemeId 는 아직 'plaza' 이므로 비어 있으면 gameTheme() 에서 이어받아 3D 테마 월드를 되살린다. */
        var t = currentThemeId;
        if (!t || t === 'plaza') t = gameTheme();
        if (t && t !== 'plaza' && (!current || (scNow && current.scene !== scNow))) {
          applyTheme(t, { force: true, source: 'scene-rebuild' });
        }
      } catch (e) { stats.errors++; }
      return r;
    };
    wrapped.__v153kwHooked = true;
    wrapped.__v153kwOrig = orig;
    W.buildFieldScene = wrapped;
    try { ensureMoodHook(); } catch (e3) {}
    stats.hookBuilds++;
    return true;
  } catch (e2) { stats.errors++; return false; }
}
function boot() {
  bindEvents();
  hookFieldBuild();
  try {
    var t = gameTheme();
    if (t && t !== 'plaza' && !current) {
      var p = applyTheme(t, { source: 'boot', silent: true });
      if (p && typeof p.then === 'function') p.then(null, function () { stats.errors++; });
    }
  } catch (e) { stats.errors++; }
  if (!_booted) { _booted = true; stats.boots++; }
  return true;
}

/* ================================================================ 10) 조회 */
function currentTheme() { return currentThemeId; }
function getGroup() { return current ? current.group : null; }
function placedList() { return current ? current.placed.slice() : []; }
function disposeCurrent() { seq++; var td = teardownCurrent(); stopMood(); return td; }
function inspect() {
  var g = current && current.group;
  var meshes = 0, lines = 0, sprites = 0, points = 0, rings = 0, geoms = 0, mats = 0, unshared = 0;
  if (g) {
    walkTree(g, function (n) {
      if (!n) return;
      if (n.isMesh || n.isSkinnedMesh) meshes++;
      if (n.isLine || n.isLineSegments || /^Line/.test(String(n.type || ''))) lines++;
      if (n.isSprite) sprites++;
      if (n.isPoints) points++;
      if (n.geometry) {
        geoms++;
        var tn = String((n.geometry && (n.geometry.type || n.geometry.name)) || '');
        if (/ring|circle/i.test(tn)) rings++;
        if (!isSharedRes(n.geometry)) unshared++;
      }
      eachMaterial(n.material, function (m) { mats++; if (!isSharedRes(m)) unshared++; });
    });
  }
  return {
    version: VERSION, name: NAME, theme: currentThemeId, hasGroup: !!g, groupParented: !!(g && g.parent),
    placed: current ? current.placed.length : 0, cap: capFor(), lowSpec: isLowSpec(),
    meshes: meshes, lines: lines, sprites: sprites, points: points, rings: rings, geometries: geoms, materials: mats, unshared: unshared,
    solids: current ? current.solids.length : 0, lastReason: lastReason, mood: moodInfo(), stats: copy(stats)
  };
}

/* ================================================================ 11) 공개 API */
var API = {
  version: VERSION, name: NAME,
  MAX_NORMAL: MAX_NORMAL, MAX_LOW: MAX_LOW, RING: RING, SAFE_R: SAFE_R, PROP_GAP: PROP_GAP,
  CAMP_CLEAR: CAMP_CLEAR, PATH_CLEAR: PATH_CLEAR, TRY_MAX: TRY_MAX,
  FIELD_THEMES: FIELD_THEMES.slice(), THEME_PACK: copy(THEME_PACK), THEME_LABEL: copy(THEME_LABEL),
  CAMP_ANCHORS: CAMP_ANCHORS, LANDMARKS: LANDMARKS, WILD_PET_SPOTS: WILD_PET_SPOTS, PATH_DEFS: PATH_DEFS, SEGMENTS: SEGMENTS,
  SIZES: SIZES, PLANS: PLANS,
  NEAR_RING: NEAR_RING, NEAR_CLEAR: NEAR_CLEAR, NEAR_GAP: NEAR_GAP, NEAR_PATH_CLEAR: NEAR_PATH_CLEAR, PLAZA_CLEAR: PLAZA_CLEAR,
  NEAR_SLOTS: NEAR_SLOTS, NEAR_PLANS: NEAR_PLANS, checkNearSpot: checkNearSpot, planNearPositions: planNearPositions,
  MOOD_DUR: MOOD_DUR, MOODS: MOODS,
  TONE: TONE, tuneThemeMaterial: tuneThemeMaterial,
  moodInfo: moodInfo, startMood: startMood, stopMood: stopMood, ensureMoodHook: ensureMoodHook,
  stats: stats,
  makeRng: makeRng, distToSegment: distToSegment, staticObstacles: staticObstacles, dynamicObstacles: dynamicObstacles,
  buildObstacles: buildObstacles, sizeOf: sizeOf, footprintOf: footprintOf, heightOf: heightOf, ringBounds: ringBounds,
  checkSpot: checkSpot, planPositions: planPositions, normalizeEntry: normalizeEntry,
  isLowSpec: isLowSpec, capFor: capFor, setLowSpec: setLowSpec, setCap: setCap,
  isSharedRes: isSharedRes, disposeGroup: disposeGroup, ownDisposeTree: ownDisposeTree,
  applyTheme: applyTheme, applyFromEvent: applyFromEvent, syncFromGame: syncFromGame,
  currentTheme: currentTheme, getGroup: getGroup, placedList: placedList, disposeCurrent: disposeCurrent, inspect: inspect,
  bindEvents: bindEvents, hookFieldBuild: hookFieldBuild, boot: boot
};
root.KayKitWorlds = API;
D.KayKitWorlds = API;
D.V153KayKitWorlds = API;

/* ---- 자동 부팅 (브라우저 문서가 있을 때만) ---- */
try {
  var doc0 = root.document;
  if (doc0) {
    if (doc0.readyState === 'loading' && typeof doc0.addEventListener === 'function') doc0.addEventListener('DOMContentLoaded', function () { boot(); });
    else boot();
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
