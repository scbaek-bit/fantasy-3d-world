/* 🏡 v163 병렬 3 — 살아있는 마을 생활감 (등불 · 산책 · 꽃잎/반딧불) — 독립 모듈
   ────────────────────────────────────────────────────────────────────────────────────────────
   "동물의 숲" 감성의 살아있는 마을! 기존 파일(petland-world.js · petland-v152-village-expand.js 등) 무수정 ·
   신규 독립 모듈 1개로만 구현한다(런타임 래핑: W.buildFieldScene · W.updateField · cpl:world).

   ■ v170(#44506) — "이상한 삿갓모자 쓴 npc 는 뭐야 … 다 날려버려. 그리고 npc 가 너무 없는데??? 상인이나 주민"
     · 임시 도형(원기둥 몸통 + 원뿔 삿갓모자) 주민 NPC 생성 코드를 **전량 삭제**했다.
     · 대신 레포의 KayKit CC0 3D 캐릭터 GLB(assets/heroes — knight · barbarian · mage · rogue_hooded · rogue)를
       SkeletonUtils.clone 으로 복제해 **마을 상인·주민 10명**을 배치한다:
         상인 5명(고정 자리) — 카페 바리스타 모카 · 장비 상인 무쇠 · 잡화 상인 루미 · 빵집 상인 밀리 · 펫 돌보미 하늘
         순찰·산책 5명 — 순찰 기사 아엘(광장 한 바퀴) · 주민 몽글이(카페 길) · 달이(호수 길) · 보리(마이홈 길) · 콩이(결투장 길)
       각자 Idle / Walking_A / Cheer / Interact 클립을 블렌드하고, 가끔 짧은 인사 말풍선을 띄운다.
     · GLB 는 world.js W.loadAll 이 이미 로드한 W.ASSETS.heroes 를 재사용(추가 다운로드 0), 없으면 자체 GLTFLoader 폴백.
       재질만 NPC 별로 복제(틴트)하고 지오메트리·텍스처는 공유 → GPU 자원 추가 최소. dispose 때 복제 재질·믹서만 해제.
     · 저사양(lowspec/quality/autoFps)에서는 그림자 캐스터 0 · 플레이어 30m 밖 NPC 는 렌더 제외(그룹 visible=false · 믹서 정지).

   ① 시간대 연동 마을 온기 조명 (window.VillageLife)
      · 하루 시간(D.game.time 0..1) → warmth 0(낮) ~ 1(한밤) 커브.
        해 질 녘(0.56)부터 등불이 서서히 켜지고, 0.86 이후~새벽 0.22 전에는 완전히 켜진다.
      · VillageExpand 가 만든 가로등·대문 등불 InstancedMesh(`VillageExpand_lamp`)의 **공유 재질 1개**의
        emissive 색을 따뜻한 호박색 #FFD080 으로, emissiveIntensity 를 시간대에 맞춰 한 번만 갱신한다
        (등불 50개라도 재질 값 갱신은 1회 · 드로우콜 추가 0).
      · 광장 가로등(Fd.lampMats · Fd.lampGlows)도 같은 호박색·같은 세기로 맞춘다(월드 업데이트 뒤에 적용).
      · PointLight 는 남발하지 않는다 — **2개 풀링**(LIGHT_POOL_SIZE=2)만 두고 플레이어와 가장 가까운
        등불 2곳으로 옮겨 다니며 밤에만 켠다. 낮엔 intensity 0 · visible=false → GPU 부하 최소.

   ② 마을 상인·주민/동네 펫 순찰 & 인사 루프
      · 안전 구역(r ≤ 46m) 안에서 상인·주민 10명(KayKit GLB) + 동네 펫 3마리(강아지·고양이·토끼)가
        상인은 제자리, 주민은 길·광장·마이홈 앞을 천천히 왕복/한 바퀴 산책한다 — 경로는 petland-world.js 의
        실제 흙길 좌표 + 마이홈 보도블록(광장 22m → 대문)을 그대로 쓴다. 모든 경유지·보행 좌표는 r ≤ 46m 로 클램프.
      · 경유지에 닿으면 인사 모션, 플레이어가 3.4m 안에 오면 소소한 환영 한 줄 말풍선
        (인라인 SVG 하트 + 한글 한 줄 · 기능성 폰트 기호/이모지 0).
      · 말풍선은 DOM 1개 풀(#v163vlLayer > #v163vlBubble)을 재사용 · 카메라 투영으로 머리 위에 표시.
      · **LayerLock 존중**: 모달·시트·미니게임·FunLoop 카드가 열려 있으면(v161 전역 잠금과 동일한 열림 상태
        목록) JS 판정 + 주입 CSS(:has 규칙) 이중으로 100% 숨김 · 문구도 비운다 → 유령 말풍선 0.
        모달이 열린 동안에는 인사 트리거 자체를 막는다(닫자마자 뒤늦게 튀어나오는 말풍선 0).

   ③ 마을 꽃잎/반딧불 로우폴리 앰비언스
      · 낮(dayAmt): 연분홍/크림 저폴리 꽃잎 18개가 천천히 흩날림 · 밤(warmth): 따뜻한 금빛 반딧불 16개 부유.
      · **InstancedMesh 1개(34 인스턴스) = 드로우콜 1콜** · 저폴리 8면 OctahedronGeometry 공용 1개 ·
        Sprite 0 · Plane/Ring 0 · 평면 Points 0 · 매 프레임 할당 0(GC 0 · Float/Object 재사용).
      · 꽃잎·반딧불은 플레이어 주변 반경 11m/10m 를 따라다니며, 마을 밖(r > 48m)으로 나가면 서서히 페이드아웃
        (히스테리시스 46/48m · 마을 안에서는 항상 켜짐).

   ④ 저사양/테마 호환
      · dispose() 가 생성한 지오메트리·재질·NPC 복제 재질·믹서를 전부 해제하고 그룹·DOM·주입 스타일을 제거한다 → 누수 0.
      · cpl:world(월드 테마 전환) · buildFieldScene(씬 재구축) 때 dispose → 재부착 · 통계 leak 0.
      · dt 0.05 클램프 · document.hidden 정지 · dt<=0 무시 · THREE/씬/문서 없음 조용히 스킵.

   ■ 공개 API — window.VillageLife (별칭 CPL.VillageLife)
     lightStateAt(time) / warmthAt(time)   순수 시간대 조명 커브
     isLayerLocked(doc)                    v161 LayerLock 열림 상태 판정(동일 목록)
     isInsideVillage(x, z)                 r ≤ 46m 안전 구역 판정
     attach(scene) · autoAttach() · dispose() · tick(dt) · boot() · install()
     walkersInfo() · bubbleInfo() · stats()
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
if (root.VillageLife && root.VillageLife.__v163) return;

var VERSION = 'v170-village-life-2';
var TAU = Math.PI * 2;
var LAMP_COLOR = 0xFFD080;          /* 따뜻한 호박색 온기 등불 */
var LAMP_COLOR_CSS = '#FFD080';
var LAMP_COLOR_DAY = 0xFFCF7A;      /* 낮의 은은한 기본 등불색(VillageExpand 기본값) */
var SAFE_RADIUS = 46;               /* 주민·펫 순찰 안전 구역 반경 (r ≤ 46m) */
var SAFE_EXIT = 48;                 /* 앰비언스 페이드아웃 히스테리시스 */
var PETAL_COUNT = 18;
var FIREFLY_COUNT = 16;
var AMBIENCE_COUNT = PETAL_COUNT + FIREFLY_COUNT;
var LIGHT_POOL_SIZE = 2;            /* 풀링 PointLight 최대 2개 (남발 금지) */
var GREET_RADIUS = 3.4;
var GREET_COOLDOWN = 14;
var BUBBLE_TIME = 2.9;
var BUBBLE_GAP = 2.0;
var PETAL_RADIUS = 11;
var FIREFLY_RADIUS = 10;
var SEED = 163163;
var NPC_CULL_DIST = 30;             /* v170: 플레이어 30m 밖 NPC 는 렌더·믹서 제외 (저사양 60fps) */

/* v161 전역 레이어 잠금(style-v161-layer-lock.css)과 동일한 열림 상태 목록 */
var LOCK_SELECTORS = [
  '.v9-modal.open', '.v9-modal[aria-hidden="false"]', '.v96-modal.open', '.sheet.open', '.modal.open',
  '.mh-modal.on', '[data-modal-open="1"]', '#arcadeHubModal.open', '#arcadePlay.show', '#arcadeResult.show',
  '#arenaUI.show', '#svDraft.on', '#svChest.show', '#hudMenu.open', '#chatDrawer.open', '#creatorScr.open',
  '#menuDrawer.open', '#drawer.open', '#shopPanel.open', '#dialog.open', '#v105SkillSheet.open',
  '#v143SkillSheet.open', '#aquaEggModal.open', '#aquaRoomModal.open', '#dgMapPanel.open',
  '#cplArcadePark', '#cplRetOverlay'
];
var LOCK_BODY_CLASSES = ['v152-fl-open'];
/* v167: 마을(field) 밖 모드 — 던전·오락실·카페·결투장·타이틀. 이 상태에서는 산책 말풍선을 100% 숨김·일시정지한다.
   (petland.js setMode 가 body 에 mode-* 클래스를 토글한다 — 실제 클래스명 실측 확인) */
var NON_FIELD_BODY_CLASSES = ['mode-dungeon', 'mode-arcade', 'mode-cafe', 'mode-arena', 'mode-title', 'mode-boot'];

/* 외곽 대문 6곳 (petland-v152-village-expand.js OUTER_GATE_DEG · 반지름 47.2m) — 대문 등불 위치 폴백 */
var OUTER_GATE_DEG = [270, 14, 82, 187, 208, 300];
var OUTER_FENCE_R = 47.2;

/* 흙길 좌표 (petland-world.js curvePath 실측) + 마이홈 보도블록(광장 22m → 대문) */
var ROAD_CAFE = [[-0.5, 3.4], [-3.6, 1.2], [-7.6, -2.0], [-11.2, -4.4], [-12.3, -4.9]];
var ROAD_POND = [[-1.5, 4.5], [-5.5, 9], [-11.5, 14.5], [-19, 18.6], [-25.5, 20.6], [-27.4, 22.2]];
var ROAD_TRAIL = [[-5.5, 9], [-8.5, 11.7], [-11.5, 14.5], [-14.8, 16.3]];
var ROAD_ARENA = [[2.6, 3.1], [6, 2.8], [10, 3.9], [13.8, 4.6]];
var PLAZA_CENTER = [0, -1.0];
var PLAZA_RING_R = 9.6;

/* v170(#44506): KayKit CC0 3D 캐릭터 GLB — world.js W.loadAll 의 W.ASSETS.heroes 키와 1:1 (추가 다운로드 0) */
var HERO_FILES = {
  knight: 'assets/heroes/knight.glb',
  barbarian: 'assets/heroes/barbarian.glb',
  mage: 'assets/heroes/mage.glb',
  rogue: 'assets/heroes/rogue_hooded.glb',
  ranger: 'assets/heroes/rogue.glb'
};
var NPC_MODELS = ['knight', 'barbarian', 'mage', 'rogue', 'ranger'];
var NPC_CLIPS = ['Idle', 'Walking_A', 'Walking_B', 'Cheer', 'Interact'];

/* v170(#44506): 마을 상인·주민 10명 (KayKit GLB) + 동네 펫 3마리.
   · 상인 5명 = fixed(고정 자리·yaw) · 순찰 기사 + 산책 주민 4명 = route 산책
   · 모델 5종을 각 2명씩 나눠 쓰고 틴트로 구분한다 (knight×2 · barbarian×2 · mage×2 · rogue×2 · ranger×2) */
var WALKER_DEFS = [
  { id: 'villager-1', kind: 'villager', role: '카페 바리스타', name: '모카', model: 'rogue',     tint: 0xC98B5E, height: 1.34, fixed: { x: -12.6, z: -3.2, yaw: 1.15 }, pause: 2.2 },
  { id: 'villager-2', kind: 'villager', role: '장비 상인',     name: '무쇠', model: 'barbarian', tint: 0xD9663F, height: 1.42, fixed: { x: 10.9,  z: 5.6,  yaw: -2.4 }, pause: 2.4 },
  { id: 'villager-3', kind: 'villager', role: '잡화 상인',     name: '루미', model: 'mage',      tint: 0x8FD3FF, height: 1.36, fixed: { x: -5.2,  z: 9.4,  yaw: 2.44 }, pause: 2.5 },
  { id: 'villager-4', kind: 'villager', role: '빵집 상인',     name: '밀리', model: 'ranger',    tint: 0xFFC46B, height: 1.33, fixed: { x: 5.2,   z: 9.4,  yaw: -2.44 }, pause: 2.3 },
  { id: 'villager-5', kind: 'villager', role: '펫 돌보미',     name: '하늘', model: 'rogue',     tint: 0x7FE08A, height: 1.35, fixed: { x: 4.9,   z: 0.3,  yaw: -1.9 }, pause: 2.1 },
  { id: 'villager-6', kind: 'villager', role: '순찰 기사',     name: '아엘', model: 'knight',    tint: null,     height: 1.45, route: 'plaza', speed: 1.30, pause: 2.6, loop: true },
  { id: 'villager-7', kind: 'villager', role: '마을 주민', slot: 0, model: 'mage',      tint: 0xC8A2FF, height: 1.36, route: 'cafe',  speed: 1.15, pause: 2.8, loop: false },
  { id: 'villager-8', kind: 'villager', role: '마을 주민', slot: 1, model: 'ranger',    tint: 0xF29A6B, height: 1.33, route: 'pond',  speed: 1.10, pause: 3.0, loop: false },
  { id: 'villager-9', kind: 'villager', role: '마을 주민', slot: 2, model: 'barbarian', tint: 0x8FCF8A, height: 1.42, route: 'home',  speed: 1.20, pause: 3.2, loop: false },
  { id: 'villager-10', kind: 'villager', role: '마을 주민', slot: 3, model: 'knight',   tint: 0xFFD45E, height: 1.45, route: 'arena', speed: 1.25, pause: 2.6, loop: false },
  /* v171(44593): 동물의 숲처럼 차분한 산책 — 1.1~1.8 m/s · 도착하면 2~5초 쉬어 간다 */
  { id: 'pet-1', kind: 'pet', pet: 'dog',   name: '초코', route: 'plaza', speed: 1.50, pause: 2.0, loop: true },
  { id: 'pet-2', kind: 'pet', pet: 'cat',   name: '루나', route: 'trail', speed: 1.35, pause: 2.2, loop: false },
  { id: 'pet-3', kind: 'pet', pet: 'bunny', name: '솜이', route: 'arena', speed: 1.65, pause: 2.0, loop: false }
];
var DEFAULT_VILLAGERS = ['몽글이', '달이', '보리', '콩이'];
var GREET_LINES = {
  villager: ['어서 오세요! 마을에 온 걸 환영해요', '안녕하세요! 좋은 하루 보내세요', '산책하기 딱 좋은 날이에요', '우리 집에도 놀러 오세요!'],
  dog: ['멍멍! 반가워요!', '같이 산책해요, 멍멍!'],
  cat: ['냐옹~ 안녕하세요', '햇살이 좋네요, 냐옹'],
  bunny: ['깡총! 반가워요', '함께 걸어요, 깡총!']
};

/* ================================================================ 0) 순수 헬퍼 */
function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function wrap01(t) { t = +t; if (!isFinite(t)) t = 0; t = t % 1; return t < 0 ? t + 1 : t; }
function makeRng(seed) {
  var s = (seed >>> 0) || 1;
  return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function smooth01(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
function isLowSpec() {
  try {
    var W = D.W || null;
    if (!W) return false;
    if (W.lowspec === true) return true;
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (W.lowFps === true) return true;
    if (W.fxPoolScale != null && W.fxPoolScale <= 0.5) return true;
  } catch (e) {}
  return false;
}

/* 하루 시간 → 등불 온기(0 낮 ~ 1 한밤). 해 질 녘(0.56)부터 켜지고 새벽 0.22 에 꺼진다. */
function warmthAt(time) {
  var t = wrap01(time);
  if (t >= 0.86 || t < 0.08) return 1;
  if (t >= 0.56 && t < 0.86) return smooth01((t - 0.56) / 0.30);
  if (t >= 0.08 && t < 0.22) return 1 - smooth01((t - 0.08) / 0.14);
  return 0;
}
/* petland-world.js 와 동일한 밤 커브 (참고·통계용) */
function nightAmtAt(time) {
  var t = wrap01(time);
  if (t >= 0.86 || t < 0.08) return 1;
  if (t >= 0.58 && t < 0.86) return smooth01((t - 0.58) / 0.28);
  if (t >= 0.08 && t < 0.20) return 1 - smooth01((t - 0.08) / 0.12);
  return 0;
}
/* 순수 시간대 조명 상태 — 테스트·조회용 */
function lightStateAt(time) {
  var t = wrap01(time);
  var warmth = warmthAt(t);
  var phase = warmth < 0.12 ? 'day' : (warmth > 0.72 ? 'night' : 'dusk');
  return {
    time: t, phase: phase, warmth: +warmth.toFixed(4),
    nightAmt: +nightAmtAt(t).toFixed(4), dayAmt: +(1 - warmth).toFixed(4),
    lampColor: LAMP_COLOR, lampColorCss: LAMP_COLOR_CSS,
    lampIntensity: +(lerp(0.50, 2.05, warmth)).toFixed(3),
    glowOpacity: +(lerp(0.05, 0.62, warmth)).toFixed(3),
    poolIntensity: +(warmth * 1.25).toFixed(3),
    petalAlpha: +(1 - warmth).toFixed(3),
    fireflyAlpha: +warmth.toFixed(3)
  };
}
function isLayerLocked(doc) {
  doc = doc || root.document;
  if (!doc || typeof doc.querySelector !== 'function') return false;
  try {
    var body = doc.body;
    if (body && body.classList) for (var b = 0; b < LOCK_BODY_CLASSES.length; b++) if (body.classList.contains(LOCK_BODY_CLASSES[b])) return true;
    for (var i = 0; i < LOCK_SELECTORS.length; i++) if (doc.querySelector(LOCK_SELECTORS[i])) return true;
  } catch (e) {}
  return false;
}
/* v167: 필드(field)가 아닌 모드인가 — D.app.mode 우선 + body.mode-* 클래스 이중 판정.
   둘 다 아무것도 없으면(단위 테스트·초기 부트) 필드로 간주해 기존 동작을 보존한다. */
function isNonFieldMode(doc) {
  try {
    var app = D.app;
    if (app && typeof app.mode === 'string' && app.mode && app.mode !== 'field') return true;
    doc = doc || root.document;
    var body = doc && doc.body;
    if (body && body.classList) for (var i = 0; i < NON_FIELD_BODY_CLASSES.length; i++) if (body.classList.contains(NON_FIELD_BODY_CLASSES[i])) return true;
  } catch (e) {}
  return false;
}
function isInsideVillage(x, z) {
  var dx = +x, dz = +z; if (!isFinite(dx) || !isFinite(dz)) return false;
  return Math.hypot(dx, dz) <= SAFE_RADIUS;
}

/* ================================================================ 1) 상태 */
function newOwned() { return { geos: [], mats: [], npcMats: [] }; }
var state = {
  booted: false, built: false, scene: null, group: null,
  walkers: [], routes: null, assets: null, amb: null,
  bubble: null, layer: null, styleEl: null,
  lamps: [], lampMesh: null, lampMat: null, pool: [], poolSlots: null, modeObs: null,
  owned: newOwned(),
  t: 0, ambFade: 0, insideVillage: true, lastBubbleT: -1e9,
  light: null, locked: false, active: true,
  projV: null, tmpMat: null,
  lastPetalScale: 0, lastFireflyScale: 0, lampIntensityNow: 0, poolActive: 0,
  buildSeq: 0, npcsLoaded: 0,
  stats: { createdGeos: 0, disposedGeos: 0, createdMats: 0, disposedMats: 0, disposeCalls: 0, rebuilds: 0, ticks: 0, greets: 0, bubblesShown: 0, lockHides: 0 }
};
var W = null;
function world() { try { W = D.W || (D.W = {}); return W; } catch (e) { W = {}; return W; } }
world();

function currentTime() {
  try { if (D.game && typeof D.game.time === 'number' && isFinite(D.game.time)) return D.game.time; } catch (e) {}
  try { var Fd = D.W && D.W.field; if (Fd && typeof Fd.lastTime === 'number') return Fd.lastTime; } catch (e) {}
  return 0.35;
}
function trackGeo(g) { if (g) { state.owned.geos.push(g); state.stats.createdGeos++; } return g; }
function trackMat(m) { if (m) { state.owned.mats.push(m); state.stats.createdMats++; } return m; }
function trackNpcMat(m) { if (m) state.owned.npcMats.push(m); return m; }

/* ================================================================ 2) 경로 (전부 r ≤ 46m) */
function clampRoute(route) {
  var out = [];
  for (var i = 0; i < route.length; i++) {
    var x = +route[i][0], z = +route[i][1];
    var r = Math.hypot(x, z);
    if (r > SAFE_RADIUS) { x = x / r * SAFE_RADIUS; z = z / r * SAFE_RADIUS; }
    out.push([+x.toFixed(3), +z.toFixed(3)]);
  }
  return out;
}
function homeRoute() {
  /* 마이홈 앞 산책 — 보도블록이 깔린 광장 22m 고리 → 주민 집 대문 앞(방사형) */
  var gate = null;
  try {
    var VE = root.VillageExpand || D.VillageExpand;
    if (VE && VE.plots && VE.plots.length) {
      var best = null, fallback = null;
      for (var i = 0; i < VE.plots.length; i++) {
        var pl = VE.plots[i]; if (!pl || !pl.gate) continue;
        var gr0 = Math.hypot(pl.gate.x, pl.gate.z);
        if (gr0 < 24.5) continue;                     /* 보도블록은 대문 반지름 > 23 일 때만 깔린다 */
        if (!fallback) fallback = pl;
        if (pl.resident && pl.resident.kind === 'villager') { best = pl; break; }
      }
      var chosen = best || fallback;
      if (chosen) gate = { x: +chosen.gate.x, z: +chosen.gate.z };
    }
  } catch (e) {}
  if (!gate) {                                        /* 폴백 = 해님 언덕 옆 꽃바람 언덕(15, 26) 대문 (13.48, 23.36) */
    var gr1 = Math.hypot(15, 26); gate = { x: 15 - 15 / gr1 * 3.05, z: 26 - 26 / gr1 * 3.05 };
  }
  var gr = Math.hypot(gate.x, gate.z) || 1; var ux = gate.x / gr, uz = gate.z / gr;
  var endR = Math.max(23.2, gr - 1.5);               /* 대문 앞 1.5m (울타리 밖) */
  var startR = 20.4, midR = startR + (endR - startR) * 0.5;
  return clampRoute([[ux * startR, uz * startR], [ux * midR, uz * midR], [ux * endR, uz * endR]]);
}
function plazaRing() {
  var pts = [];
  for (var i = 0; i < 8; i++) { var a = i / 8 * TAU + 0.35; pts.push([PLAZA_CENTER[0] + Math.cos(a) * PLAZA_RING_R, PLAZA_CENTER[1] + Math.sin(a) * PLAZA_RING_R]); }
  return clampRoute(pts);
}
function buildRoutes() {
  var out = {
    cafe: clampRoute(ROAD_CAFE), pond: clampRoute(ROAD_POND), trail: clampRoute(ROAD_TRAIL),
    arena: clampRoute(ROAD_ARENA), plaza: plazaRing(), home: homeRoute()
  };
  state.routes = out;
  return out;
}

/* ================================================================ 3) 로우폴리 동네 펫 메시 (공유 지오메트리/재질) — 주민은 KayKit GLB */
function createAssets(T) {
  var A = { geo: {}, mat: {} };
  /* v170(#44506): 원기둥 몸통·구 머리·원뿔 삿갓(hat)·팔 막대 임시 도형 주민 = 전량 삭제. 펫만 로우폴리 유지 */
  A.geo.petBody = trackGeo(new T.SphereGeometry(0.26, 7, 5));
  A.geo.petHead = trackGeo(new T.SphereGeometry(0.20, 7, 5));
  A.geo.ear = trackGeo(new T.ConeGeometry(0.09, 0.20, 4));
  A.geo.tail = trackGeo(new T.ConeGeometry(0.085, 0.28, 5));
  var dark = 0x3A2E28;
  var petCol = { dog: 0xC9975B, cat: 0xF2E6D8, bunny: 0xF3ECE2 }, petEar = { dog: 0x8F6238, cat: 0xE2B9C6, bunny: 0xF7D7E2 };
  function lam(c) { return trackMat(new T.MeshLambertMaterial({ color: c, flatShading: true })); }
  A.mat.dark = lam(dark);
  A.mat.pet = {}; A.mat.petEar = {};
  for (var k in petCol) { A.mat.pet[k] = lam(petCol[k]); A.mat.petEar[k] = lam(petEar[k]); }
  return A;
}
function addMesh(T, parent, geo, mat, x, y, z) {
  var m = new T.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = true; m.receiveShadow = false;
  parent.add(m); return m;
}
function makePet(T, A, kind, name) {
  var g = new T.Group(); g.name = 'VillageLife_pet_' + kind;
  var body = addMesh(T, g, A.geo.petBody, A.mat.pet[kind], 0, 0.32, 0); body.scale.set(1.05, 0.92, 1.22);
  var head = addMesh(T, g, A.geo.petHead, A.mat.pet[kind], 0, 0.54, 0.20);
  var earL = addMesh(T, g, A.geo.ear, A.mat.petEar[kind], -0.11, 0.70, 0.17); earL.rotation.z = 0.28;
  var earR = addMesh(T, g, A.geo.ear, A.mat.petEar[kind], 0.11, 0.70, 0.17); earR.rotation.z = -0.28;
  var tail = addMesh(T, g, A.geo.tail, A.mat.pet[kind], 0, 0.40, -0.30); tail.rotation.x = -0.9;
  var nose = addMesh(T, g, A.geo.ear, A.mat.dark, 0, 0.52, 0.39); nose.scale.set(0.45, 0.3, 0.45); nose.rotation.x = Math.PI;
  g.userData = { walkerId: 'pet-' + kind, kind: 'pet', pet: kind, name: name };
  return { group: g, kinds: { pet: kind }, parts: { body: body, head: head, earL: earL, earR: earR, tail: tail }, tail: tail, headY: 0.92 };
}

/* ================================================================ 3b) KayKit GLB 상인/주민 (v170 #44506) */
var heroGltfCache = null, heroGltfPending = null, heroLoader = null;

function findHeroGltf(key) {
  try {
    var A = D.W && D.W.ASSETS;
    if (A && A.heroes && A.heroes[key]) return A.heroes[key];
  } catch (e) {}
  if (heroGltfCache && heroGltfCache[key]) return heroGltfCache[key];
  return null;
}
function finishHeroGltf(key, gltf) {
  if (!heroGltfCache) heroGltfCache = {};
  heroGltfCache[key] = gltf;
  var q = heroGltfPending && heroGltfPending[key];
  if (!q) return;
  heroGltfPending[key] = null;
  for (var i = 0; i < q.cbs.length; i++) { try { q.cbs[i](gltf); } catch (e) {} }
}
/* world.js W.loadAll 이 이미 로드한 W.ASSETS.heroes 를 우선 재사용(다운로드 0).
   아직 로드 중이면 잠시 기다렸다가, 끝내 없으면 자체 GLTFLoader 로 1회 폴백 로드. */
function requestHeroGltf(key, cb) {
  var g = findHeroGltf(key);
  if (g) { cb(g); return true; }
  if (!heroGltfPending) heroGltfPending = {};
  var q = heroGltfPending[key];
  if (!q) q = heroGltfPending[key] = { cbs: [], started: false, tries: 0 };
  q.cbs.push(cb);
  if (q.started) return false;
  var tryStart = function () {
    if (findHeroGltf(key)) { finishHeroGltf(key, findHeroGltf(key)); return; }
    var T = root.THREE;
    var A = D.W && D.W.ASSETS;
    var worldOwns = !!(A && A.heroes);
    if (worldOwns && q.tries < 12 && typeof root.setTimeout === 'function') {
      q.tries++;
      root.setTimeout(tryStart, 350);
      return;
    }
    if (!T || typeof T.GLTFLoader !== 'function' || !HERO_FILES[key]) return;
    q.started = true;
    try {
      if (!heroLoader) heroLoader = new T.GLTFLoader();
      heroLoader.load(HERO_FILES[key], function (gltf) { finishHeroGltf(key, gltf); }, undefined, function () { q.started = false; });
    } catch (e) { q.started = false; }
  };
  tryStart();
  return false;
}
function playNpcClip(npc, name, ts) {
  if (!npc || !npc.mixer || !npc.acts) return false;
  var next = npc.acts[name] || npc.acts.Idle;
  if (!next) return false;
  var key = npc.acts[name] ? name : 'Idle';
  if (npc.cur === key) {
    if (ts) { try { next.timeScale = ts; } catch (e) {} }
    return true;
  }
  var prev = npc.cur ? npc.acts[npc.cur] : null;
  try {
    next.reset();
    next.timeScale = ts || 1;
    if (prev && typeof prev.isRunning === 'function' && prev.isRunning()) {
      next.play();
      if (typeof next.crossFadeFrom === 'function') next.crossFadeFrom(prev, 0.18, false); else prev.stop();
    } else {
      next.play();
      if (typeof next.fadeIn === 'function') next.fadeIn(0.15);
    }
  } catch (e) {}
  npc.cur = key;
  return true;
}
/* KayKit GLB 복제 → 키 정규화 · 재질 복제(틴트·환경광) · 셰도우 · AnimationMixer 클립 준비 */
function buildNpcVisual(T, gltf, def) {
  if (!gltf || !gltf.scene) return null;
  var skel = T.SkeletonUtils;
  var model = null;
  try {
    model = (skel && typeof skel.clone === 'function') ? skel.clone(gltf.scene) : (typeof gltf.scene.clone === 'function' ? gltf.scene.clone(true) : null);
  } catch (e) { model = null; }
  if (!model) return null;
  var targetH = def.height || 1.36;
  try {
    model.updateMatrixWorld(true);
    var box = new T.Box3().setFromObject(model);
    var rawH = Math.max(0.01, box.max.y - box.min.y);
    var sc = targetH / rawH;
    model.scale.setScalar(sc);
    model.position.y = -box.min.y * sc;
  } catch (e) { try { model.scale.setScalar(0.6); } catch (e2) {} }
  var low = isLowSpec();
  var tintCol = null;
  if (def.tint != null && typeof T.Color === 'function') { try { tintCol = new T.Color(def.tint); } catch (e) { tintCol = null; } }
  var ownedMats = [];
  var setupMat = function (src) {
    if (!src) return src;
    var mm = (typeof src.clone === 'function') ? src.clone() : src;
    if (!mm) return mm;
    mm.userData = mm.userData || {};
    if (mm.envMapIntensity != null) mm.envMapIntensity = 0.55;
    if (tintCol && mm.color && typeof mm.color.lerp === 'function') mm.color.lerp(tintCol, mm.map ? 0.55 : 0.42);
    trackNpcMat(mm); ownedMats.push(mm);
    return mm;
  };
  try {
    model.traverse(function (o) {
      if (!(o.isMesh || o.isSkinnedMesh)) return;
      o.castShadow = !low; o.receiveShadow = false; o.frustumCulled = false;
      if (o.material) {
        if (Object.prototype.toString.call(o.material) === '[object Array]') {
          var arr = [];
          for (var mi = 0; mi < o.material.length; mi++) arr.push(setupMat(o.material[mi]));
          o.material = arr;
        } else o.material = setupMat(o.material);
      }
    });
  } catch (e) {}
  var npc = { model: model, mixer: null, acts: {}, cur: '', mats: ownedMats, def: def };
  try {
    if (typeof T.AnimationMixer === 'function' && gltf.animations && gltf.animations.length) {
      var mixer = new T.AnimationMixer(model);
      var byName = {};
      for (var i = 0; i < gltf.animations.length; i++) { var c = gltf.animations[i]; if (c && c.name) byName[c.name] = c; }
      for (var k = 0; k < NPC_CLIPS.length; k++) if (byName[NPC_CLIPS[k]]) npc.acts[NPC_CLIPS[k]] = mixer.clipAction(byName[NPC_CLIPS[k]]);
      npc.mixer = mixer;
    }
  } catch (e) { npc.mixer = null; }
  return npc;
}
function makeNpcHolder(T, def, name) {
  var g = new T.Group(); g.name = 'VillageLife_npc_' + def.id;
  g.userData = { walkerId: def.id, kind: 'villager', role: def.role || '마을 주민', name: name, model: def.model || 'knight' };
  return { group: g, kinds: { villager: true }, parts: {}, tail: null, headY: 1.78, npc: null };
}
function attachNpcModel(T, w, def, seq) {
  var apply = function (gltf) {
    if (!state.built || state.buildSeq !== seq || !w.group) return;
    try {
      var npc = buildNpcVisual(T, gltf, def);
      if (!npc) return;
      w.npc = npc;
      w.group.add(npc.model);
      playNpcClip(npc, 'Idle', 1);
      state.npcsLoaded++;
    } catch (e) {}
  };
  try { requestHeroGltf(def.model || 'knight', apply); } catch (e) {}
}
function villagerName(slot) {
  try {
    var VE = root.VillageExpand || D.VillageExpand;
    if (VE && VE.villagers && VE.villagers[slot] && VE.villagers[slot].name) return String(VE.villagers[slot].name);
  } catch (e) {}
  return DEFAULT_VILLAGERS[slot % DEFAULT_VILLAGERS.length];
}
function createWalkers(T, A, routes) {
  var list = [], vIdx = 0;
  for (var i = 0; i < WALKER_DEFS.length; i++) {
    var def = WALKER_DEFS[i];
    var name, built, route = null;
    if (def.kind === 'villager') {
      name = def.name || villagerName(def.slot != null ? def.slot : vIdx);
      built = makeNpcHolder(T, def, name);
      if (!def.fixed) {
        route = routes[def.route] || routes.plaza;
        if (!route || route.length < 2) route = routes.plaza;
      }
      vIdx++;
    } else {
      name = def.name; built = makePet(T, A, def.pet, name);
      route = routes[def.route] || routes.plaza; if (!route || route.length < 2) continue;
    }
    var fx = def.fixed ? def.fixed.x : (route ? route[0][0] : 0);
    var fz = def.fixed ? def.fixed.z : (route ? route[0][1] : 0);
    var fyaw = def.fixed ? def.fixed.yaw : (route && route.length > 1 ? Math.atan2(route[1][0] - route[0][0], route[1][1] - route[0][1]) : 0);
    var w = {
      id: def.id, def: def, kind: def.kind, role: def.role || (def.kind === 'pet' ? '동네 펫' : '마을 주민'),
      pet: def.pet || null, name: name, model: def.model || null, fixed: def.fixed ? { x: def.fixed.x, z: def.fixed.z, yaw: def.fixed.yaw } : null,
      route: route, loop: !!def.loop, speed: def.speed || 0, pause: def.pause || 2.5,
      x: fx, z: fz, yaw: fyaw, wp: route ? (1 % route.length) : 0, dir: 1,
      waitT: 0, greetT: 0, greetCd: (i * 1.3) % 3, greetCount: 0, lineIdx: i % 2,
      emoteT: 0, emoteCd: 3.2 + (i % 5) * 1.7,
      walkPhase: i * 1.7, group: built.group, parts: built.parts, tail: built.tail, headY: built.headY, npc: null
    };
    built.group.position.set(w.x, 0, w.z);
    built.group.rotation.y = w.yaw;
    list.push(w);
  }
  return list;
}

/* ================================================================ 4) 꽃잎/반딧불 — InstancedMesh 1콜 */
function createAmbience(T) {
  var geo = trackGeo(new T.OctahedronGeometry(1, 0));          /* 저폴리 8면 — 꽃잎·반딧불 공용 1지오메트리 */
  var mat = trackMat(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false }));
  var mesh = new T.InstancedMesh(geo, mat, AMBIENCE_COUNT);
  mesh.name = 'VillageLife_ambience';
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.visible = false;
  var dummy = new T.Object3D();
  var col = new T.Color();
  var petalCols = [0xFFC6D9, 0xFFF1D6, 0xFFD9E6, 0xFFE7C9], fireCols = [0xFFD86B, 0xFFE9A8, 0xFFD080];
  var i;
  for (i = 0; i < PETAL_COUNT; i++) { col.setHex(petalCols[i % petalCols.length]); mesh.setColorAt(i, col); }
  for (i = 0; i < FIREFLY_COUNT; i++) { col.setHex(fireCols[i % fireCols.length]); mesh.setColorAt(PETAL_COUNT + i, col); }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  var rng = makeRng(SEED);
  var petals = [], fireflies = [];
  for (i = 0; i < PETAL_COUNT; i++) {
    petals.push({
      rx: (rng() * 2 - 1) * PETAL_RADIUS * 0.85, rz: (rng() * 2 - 1) * PETAL_RADIUS * 0.85,
      y: 0.4 + rng() * 3.8, vy: 0.26 + rng() * 0.22, ph: rng() * TAU, spin: rng() * TAU,
      spinV: 0.8 + rng() * 1.4, size: 0.07 + rng() * 0.045, sway: 0.6 + rng() * 0.7
    });
  }
  for (i = 0; i < FIREFLY_COUNT; i++) {
    fireflies.push({
      rx: (rng() * 2 - 1) * FIREFLY_RADIUS * 0.85, rz: (rng() * 2 - 1) * FIREFLY_RADIUS * 0.85,
      y: 0.5 + rng() * 1.3, ph: rng() * TAU, A: 0.9 + rng() * 1.1,
      sx: 0.45 + rng() * 0.5, sz: 0.4 + rng() * 0.5, sy: 0.9 + rng() * 0.8, size: 0.045 + rng() * 0.03
    });
  }
  return { mesh: mesh, geo: geo, mat: mat, dummy: dummy, col: col, petals: petals, fireflies: fireflies, rng: rng, writes: 0 };
}
function updateAmbience(dt, t, st, player, inside) {
  var amb = state.amb; if (!amb) return;
  /* 마을 안 = 1 · 마을 밖(r>48) = 0 — 부드러운 페이드 */
  var target = inside ? 1 : 0;
  state.ambFade += (target - state.ambFade) * Math.min(1, dt * 3.2);
  if (state.ambFade < 0.005) state.ambFade = 0;
  var fade = state.ambFade;
  amb.mat.opacity = 0.95 * fade;
  amb.mesh.visible = fade > 0.01;
  if (fade <= 0.01) { state.lastPetalScale = 0; state.lastFireflyScale = 0; return; }
  var dayAmt = (st ? st.dayAmt : 1) * fade, nightAmt = (st ? st.warmth : 0) * fade;
  var d = amb.dummy, px = player.x || 0, pz = player.z || 0, i;
  for (i = 0; i < PETAL_COUNT; i++) {
    var p = amb.petals[i];
    p.y -= p.vy * dt; p.spin += p.spinV * dt;
    if (p.y < 0.1) { p.y = 2.6 + amb.rng() * 1.9; p.rx = (amb.rng() * 2 - 1) * PETAL_RADIUS * 0.85; p.rz = (amb.rng() * 2 - 1) * PETAL_RADIUS * 0.85; }
    var wx = px + p.rx + Math.sin(t * 0.55 + p.ph) * p.sway * 1.4;
    var wz = pz + p.rz + Math.cos(t * 0.47 + p.ph * 1.3) * p.sway * 1.4;
    var wy = p.y + Math.sin(t * 1.2 + p.ph) * 0.10;
    var s = p.size * dayAmt;
    d.position.set(wx, wy, wz); d.rotation.set(p.spin * 0.8, p.spin, p.spin * 0.5); d.scale.set(s * 1.25, s * 0.32, s);
    d.updateMatrix(); amb.mesh.setMatrixAt(i, d.matrix);
  }
  for (i = 0; i < FIREFLY_COUNT; i++) {
    var f = amb.fireflies[i];
    var fx = px + f.rx + Math.sin(t * f.sx + f.ph) * f.A;
    var fz = pz + f.rz + Math.cos(t * f.sz + f.ph * 1.7) * f.A;
    var fy = f.y + Math.sin(t * f.sy + f.ph) * 0.32;
    var fs = f.size * nightAmt * (0.68 + 0.32 * Math.sin(t * 3.1 + f.ph));
    d.position.set(fx, fy, fz); d.rotation.set(0.4 + t * 0.6 + f.ph, t * 0.9 + f.ph, 0); d.scale.set(fs, fs, fs);
    d.updateMatrix(); amb.mesh.setMatrixAt(PETAL_COUNT + i, d.matrix);
  }
  amb.mesh.instanceMatrix.needsUpdate = true;
  amb.writes++;
  state.lastPetalScale = dayAmt; state.lastFireflyScale = nightAmt;
}

/* ================================================================ 5) 온기 조명 — 공유 emissiveIntensity + 등불 2개 풀링 */
function fallbackLamps() {
  var raw = [[-6.5, 2.66, 4.5], [6.5, 2.66, 4.5], [-6.5, 2.72, -4.2], [6.5, 2.72, -4.2]]; /* 광장 가로등 4 */
  for (var i = 0; i < OUTER_GATE_DEG.length; i++) {
    var a = OUTER_GATE_DEG[i] * Math.PI / 180;
    raw.push([Math.cos(a) * OUTER_FENCE_R, 2.92, Math.sin(a) * OUTER_FENCE_R]);            /* 대문 등불 6 */
  }
  var list = [];
  for (var k = 0; k < raw.length; k++) list.push({ x: raw[k][0], y: raw[k][1], z: raw[k][2] });
  return list;
}
function findVillageLamps(scene, T) {
  state.lamps = []; state.lampMesh = null; state.lampMat = null;
  var found = null;
  try { scene.traverse(function (o) { if (!found && o && o.isInstancedMesh && o.name === 'VillageExpand_lamp') found = o; }); } catch (e) {}
  if (found && found.count > 0 && typeof found.getMatrixAt === 'function' && typeof T.Matrix4 === 'function') {
    try {
      var m = new T.Matrix4(), arr = [];
      for (var i = 0; i < found.count; i++) {
        found.getMatrixAt(i, m); var e = m.elements;
        var x = e[12], y = e[13], z = e[14];
        if (isFinite(x) && isFinite(y) && isFinite(z)) arr.push({ x: x, y: y, z: z });
      }
      if (arr.length) { state.lamps = arr; state.lampMesh = found; state.lampMat = found.material; return arr.length; }
    } catch (err) {}
  }
  state.lamps = fallbackLamps();
  return -1;
}
/* v171(44579): 풀링 등불 안정화 상수 — 기존에는 매 프레임 최근접 2곳을 다시 골라 등불 사이를 달릴 때
   빛이 순간이동 · 껐다 켜지며(swapping/popping) 화면이 번쩍였다.
   · 교체는 새 등불이 지금 등불보다 4m 넘게 가까울 때만, 꺼진(level <= 0.02) 뒤에만 한다
   · intensity 는 level(0..1) 로 부드럽게 수렴(약 0.4초)
   · 현재 등불이 18m 넘게 멀어졌다면(카메라 뒤로 한참 빠지거나 순간이동·맵 워프) 조명이 이미 화면 밖 → 페이드 없이 즉시 교체(팝 0) */
var POOL_SWAP_MARGIN = 4.0, POOL_OUT_RANGE = 18.0, POOL_FADE_RATE = 10;
function applyLighting(st, t, player, dt) {
  var Fd = (D.W && D.W.field) || null;
  /* 공유 emissiveIntensity — 마을의 모든 등불(가로등·대문·광장)이 같은 값 1개를 공유한다 */
  var sharedI = st.lampIntensity + 0.10 * Math.sin(t * 2.9) * st.warmth;
  var warm = st.warmth > 0.02;
  /* ① VillageExpand 가로등·대문 등불 — 공유 재질 1개의 emissiveIntensity (드로우콜 추가 0) */
  var lm = state.lampMat;
  if (lm) {
    if (lm.emissive && typeof lm.emissive.setHex === 'function') { try { lm.emissive.setHex(warm ? LAMP_COLOR : LAMP_COLOR_DAY); } catch (e) {} }
    lm.emissiveIntensity = sharedI;
  }
  state.lampIntensityNow = sharedI;
  /* ② 광장 가로등 (petland-world.js) — 같은 호박색·같은 세기로 정합 */
  if (Fd) {
    var mats = Fd.lampMats;
    if (mats && mats.length) for (var i = 0; i < mats.length; i++) {
      var mm = mats[i]; if (!mm) continue;
      if (mm.emissive && typeof mm.emissive.setHex === 'function') { try { mm.emissive.setHex(warm ? LAMP_COLOR : 0xFFD88A); } catch (e) {} }
      mm.emissiveIntensity = sharedI;
    }
    var glows = Fd.lampGlows;
    if (glows && glows.length) for (var gi = 0; gi < glows.length; gi++) {
      var g = glows[gi]; if (!g || !g.material) continue;
      g.material.opacity = st.glowOpacity;
      if (g.material.color && typeof g.material.color.setHex === 'function') { try { g.material.color.setHex(LAMP_COLOR); } catch (e) {} }
    }
  }
  /* ③ PointLight 2개 풀링 — v171(44579): 히스테리시스(±4m) + intensity 페이드(lerp) + 교체 시 페이드아웃→재배치→페이드인 */
  var pool = state.pool, lamps = state.lamps, p = player || { x: 0, z: 0 };
  if (pool && pool.length) {
    var warmOn = st.warmth > 0.03;
    var step = (dt != null && +dt > 0 && isFinite(+dt)) ? Math.min(0.05, +dt) : 0.016;
    if (!state.poolSlots || state.poolSlots.length !== pool.length) {
      state.poolSlots = [];
      for (var si = 0; si < pool.length; si++) state.poolSlots.push({ lamp: -1, swapTo: -1, level: 0, fadeIn: false });
    }
    var slots = state.poolSlots, nP = pool.length, nL = lamps.length, k;
    function poolDist2(idx) { var Q = lamps[idx]; var qx = Q.x - p.x, qz = Q.z - p.z; return qx * qx + qz * qz; }
    var reserved = {};
    for (k = 0; k < nP; k++) { var sk = slots[k]; if (sk.lamp >= nL) sk.lamp = -1; if (sk.swapTo >= nL) sk.swapTo = -1; if (sk.lamp >= 0) reserved[sk.lamp] = true; if (sk.swapTo >= 0) reserved[sk.swapTo] = true; }
    for (k = 0; k < nP; k++) {
      var slot = slots[k];
      if (!warmOn || slot.swapTo >= 0) continue;   /* 낮: 배치 판단 없이 조용히 꺼진다 · 교체 페이드아웃 중: 유지 */
      var cur = slot.lamp, best = -1, bestD = 1e18;
      for (var li = 0; li < nL; li++) {
        if (li === cur || reserved[li]) continue;
        var d2 = poolDist2(li); if (d2 < bestD) { bestD = d2; best = li; }
      }
      if (cur < 0) {
        if (best >= 0) { slot.lamp = best; reserved[best] = true; slot.level = 0; slot.fadeIn = false; }
      } else {
        var curD = Math.sqrt(poolDist2(cur)), bestR = Math.sqrt(bestD);
        if (curD > POOL_OUT_RANGE) { if (best >= 0 && bestR < curD - 0.01) { slot.lamp = best; reserved[best] = true; } }   /* 18m 밖(카메라 뒤·맵 워프) = 이미 안 보임 → 더 가까운 등불로 즉시 교체(팝 0) */
        else if (best >= 0 && bestR < curD - POOL_SWAP_MARGIN) { slot.swapTo = best; reserved[best] = true; }  /* ±4m 히스테리시스 */
      }
    }
    for (k = 0; k < nP; k++) {
      var s2 = slots[k], pl = pool[k]; if (!pl) continue;
      /* 교체 신호 → 먼저 페이드아웃, 완전히 꺼진(<=0.02) 순간 새 등불로 갈아탄 뒤 페이드인 */
      if (s2.swapTo >= 0 && s2.level <= 0.02) { s2.lamp = s2.swapTo; s2.swapTo = -1; s2.level = 0; s2.fadeIn = true; }
      var lampNow = (s2.lamp >= 0 && s2.lamp < nL) ? lamps[s2.lamp] : null;
      var on = !!(warmOn && lampNow && s2.swapTo < 0);
      if (on) {
        if (s2.level <= 0.02 && !s2.fadeIn) s2.level = 1;   /* 꺼진 상태에서의 첫 점등(밤 시작)은 즉시 */
        else { s2.level += (1 - s2.level) * Math.min(1, step * POOL_FADE_RATE); if (s2.level > 0.995) { s2.level = 1; s2.fadeIn = false; } }
      } else {
        s2.level += (0 - s2.level) * Math.min(1, step * POOL_FADE_RATE);
        if (s2.level < 0.02) s2.level = 0;
      }
      if (s2.level > 0.004 && lampNow) {
        pl.position.set(lampNow.x, lampNow.y + 0.12, lampNow.z);
        pl.distance = 8.5;
        pl.intensity = st.poolIntensity * s2.level * (0.92 + 0.08 * Math.sin(t * 2.7 + k * 1.9));
        pl.visible = true;
      } else { pl.intensity = 0; pl.visible = false; }
    }
    state.poolActive = warmOn ? Math.min(pool.length, lamps.length) : 0;
  }
}

/* ================================================================ 6) 말풍선 (DOM 1개 풀 · LayerLock 이중 잠금) */
function buildLockCss() {
  var states = LOCK_SELECTORS.join(', ');
  var modeSel = [];
  for (var mi = 0; mi < NON_FIELD_BODY_CLASSES.length; mi++) modeSel.push('html body.' + NON_FIELD_BODY_CLASSES[mi] + ' #v163vlLayer#v163vlLayer');
  var line = 'html body:has(' + states + ') #v163vlLayer#v163vlLayer,\nhtml body.v152-fl-open #v163vlLayer#v163vlLayer,\n' + modeSel.join(',\n');
  return '' +
    '/* v163 병렬 3 — 마을 주민 말풍선 레이어 (전역 레이어 잠금과 동일한 열림 상태에서 100% 숨김) */\n' +
    '#v163vlLayer{position:fixed;left:0;top:0;right:0;bottom:0;z-index:28;pointer-events:none;overflow:hidden;}\n' +
    '#v163vlLayer .v163vl-bubble{position:absolute;left:0;top:0;display:none;align-items:center;gap:5px;max-width:68vw;padding:6px 11px;border-radius:14px;' +
    'background:rgba(255,250,240,.96);border:2px solid ' + LAMP_COLOR_CSS + ';color:#0E4B52;font-weight:800;font-size:13px;line-height:1.36;letter-spacing:-.01em;' +
    'white-space:nowrap;word-break:keep-all;box-shadow:0 4px 14px rgba(14,75,82,.18);transform:translate(-50%,-100%);}\n' +
    '#v163vlLayer .v163vl-ico{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;flex:0 0 15px;}\n' +
    '#v163vlLayer .v163vl-txt{display:inline-block;}\n' +
    line + '{display:none !important;visibility:hidden !important;opacity:0 !important;pointer-events:none !important;}\n';
}
function ensureStyle(doc) {
  if (!doc || typeof doc.createElement !== 'function') return null;
  if (state.styleEl && state.styleEl.parentNode) return state.styleEl;
  try {
    var el = doc.getElementById ? doc.getElementById('v163vlStyle') : null;
    if (!el) {
      el = doc.createElement('style'); el.id = 'v163vlStyle';
      el.textContent = buildLockCss();
      var host = doc.head || doc.documentElement; if (host) host.appendChild(el);
    }
    state.styleEl = el; return el;
  } catch (e) { return null; }
}
function ensureLayer(doc) {
  if (!doc || typeof doc.createElement !== 'function') return null;
  if (state.layer && state.layer.parentNode && state.bubble) return state.layer;
  try {
    var layer = doc.getElementById ? doc.getElementById('v163vlLayer') : null;
    if (!layer) {
      layer = doc.createElement('div'); layer.id = 'v163vlLayer'; layer.setAttribute('aria-hidden', 'true');
      var host = doc.body || doc.documentElement; if (host) host.appendChild(layer);
    }
    var b = layer.querySelector ? layer.querySelector('#v163vlBubble') : null;
    if (!b) {
      b = doc.createElement('div'); b.id = 'v163vlBubble'; b.className = 'v163vl-bubble';
      b.setAttribute('role', 'status');
      b.innerHTML = '<span class="v163vl-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" focusable="false"><path d="M12 20.6c-.4 0-.8-.1-1.1-.4C8.6 18.2 3 14.1 3 8.9 3 5.7 5.4 3.4 8.4 3.4c1.4 0 2.7.6 3.6 1.7.9-1.1 2.2-1.7 3.6-1.7 3 0 5.4 2.3 5.4 5.5 0 5.2-5.6 9.3-7.9 11.3-.3.3-.7.4-1.1.4z" fill="#FF8FA8"/></svg></span><span class="v163vl-txt"></span>';
      layer.appendChild(b);
    }
    b.style.display = 'none';
    state.layer = layer;
    state.bubble = { el: b, textEl: b.querySelector ? b.querySelector('.v163vl-txt') : null, walker: null, t: 0, dur: 0, visible: false };
    return layer;
  } catch (e) { return null; }
}
function hideBubble() {
  var bb = state.bubble; if (!bb) return;
  bb.visible = false; bb.walker = null; bb.t = 0;
  if (bb.textEl) bb.textEl.textContent = '';              /* 유령 문구 0 */
  if (bb.el) bb.el.style.display = 'none';
}
function updateBubblePos() {
  var bb = state.bubble; if (!bb || !bb.visible || !bb.walker) return false;
  var Fd = D.W && D.W.field, cam = Fd && Fd.cam;
  if (!cam || !state.projV || typeof state.projV.project !== 'function') return true; /* 카메라 없으면 문구만 */
  state.projV.set(bb.walker.x, bb.walker.headY || 1.9, bb.walker.z);
  state.projV.project(cam);
  var p = state.projV;
  if (!(p.z < 1) || p.x < -1.05 || p.x > 1.05 || p.y < -1.05 || p.y > 1.05) { hideBubble(); return false; } /* 화면 밖 = 숨김 */
  var w = root.innerWidth || 390, h = root.innerHeight || 800;
  var _sx = (p.x * 0.5 + 0.5) * w, _sy = (-p.y * 0.5 + 0.5) * h;
  /* v172 병렬 5 (#44622): 말풍선을 상단 중앙 안전 구역(top 18%~52%)으로 클램프 — 하단 ULT·스킬 버튼 / 조이스틱 침범 0 */
  try { var _U = D.UI; if (_U && typeof _U.worldBubbleSafe === 'function') { var _sf = _U.worldBubbleSafe(_sx, _sy, w, h, (bb.el.offsetWidth || 150), (bb.el.offsetHeight || 34)); _sx = _sf.x; _sy = _sf.y; } } catch (e) {}
  bb.el.style.left = Math.round(_sx) + 'px';
  bb.el.style.top = Math.round(_sy) + 'px';
  return true;
}
function showBubble(walker, text) {
  if (isLayerLocked(root.document) || isNonFieldMode(root.document)) { hideBubble(); return false; }    /* LayerLock 존중 + 마을 밖 모드(던전·오락실·카페·결투장·타이틀) 표시 0 */
  /* v172 병렬 5 (#44612·#44622): 월드 말풍선은 전역 동시 최대 1개 — 새 주민 말풍선이 요정·펫 말풍선을 교체 */
  try { if (D.UI && typeof D.UI.clearWorldBubble === 'function') D.UI.clearWorldBubble(); } catch (e) {}
  if (!state.layer || !state.bubble) ensureLayer(root.document);
  var bb = state.bubble; if (!bb || !bb.el) return false;
  bb.walker = walker; bb.t = 0; bb.dur = BUBBLE_TIME; bb.visible = true;
  if (bb.textEl) bb.textEl.textContent = text;
  bb.el.style.display = 'flex';
  if (state.layer) state.layer.style.display = '';
  state.stats.bubblesShown++;
  updateBubblePos();
  return true;
}
function updateBubble(dt) {
  var bb = state.bubble; if (!bb || !bb.visible) return;
  if (isLayerLocked(root.document) || isNonFieldMode(root.document)) { hideBubble(); state.stats.lockHides++; return; }
  bb.t += dt;
  if (bb.t >= bb.dur) { hideBubble(); return; }
  updateBubblePos();
}
function greetingLine(w) {
  var lines = GREET_LINES[w.kind === 'pet' ? w.pet : 'villager'] || GREET_LINES.villager;
  var idx = (w.lineIdx + w.greetCount) % lines.length;
  return lines[idx];
}
function walkerOnScreen(w) {
  var Fd = D.W && D.W.field, cam = Fd && Fd.cam;
  if (!cam || !state.projV || typeof state.projV.project !== 'function') return true;
  state.projV.set(w.x, w.headY || 1.9, w.z); state.projV.project(cam);
  var p = state.projV;
  return p.z < 1 && p.x >= -1.05 && p.x <= 1.05 && p.y >= -1.05 && p.y <= 1.05;
}

/* ================================================================ 7) 상인·주민·펫 산책 & 인사 */
function nextWaypoint(w) {
  var n = w.route.length;
  if (w.loop) { w.wp = (w.wp + 1) % n; return; }
  var nw = w.wp + w.dir;
  if (nw >= n) { w.dir = -1; nw = n - 2; }
  else if (nw < 0) { w.dir = 1; nw = 1; }
  w.wp = nw < 0 ? 0 : (nw >= n ? n - 1 : nw);
}
function updateWalkers(dt, t, player, greetBlocked) {
  dt = +dt; if (!(dt > 0) || !isFinite(dt)) dt = 0.016; if (dt > 0.05) dt = 0.05;   /* v171: dt 상한 0.05s 가드 — 긴 프레임에도 순간이동·폭주 0 */
  var list = state.walkers;
  for (var i = 0; i < list.length; i++) {
    var w = list[i], route = w.route;
    w.greetCd = Math.max(0, w.greetCd - dt);
    var moving = false;
    if (w.greetT > 0) { w.greetT = Math.max(0, w.greetT - dt); if (w.greetT === 0) w.greetCd = Math.max(w.greetCd, 2.5); }
    else if (w.fixed) {
      /* v170: 고정 상인 — 제자리 대기, 가끔 손짓/만지작(Interact) 클립 */
      if (w.emoteT > 0) w.emoteT = Math.max(0, w.emoteT - dt);
      else {
        w.emoteCd = Math.max(0, (w.emoteCd == null ? 3.2 : w.emoteCd) - dt);
        if (w.emoteCd <= 0 && !greetBlocked) { w.emoteT = 1.5; w.emoteCd = 7.5 + (i % 5) * 1.9; }
      }
    }
    else if (w.waitT > 0) { w.waitT = Math.max(0, w.waitT - dt); }
    else if (route) {
      var tp = route[w.wp] || route[0];
      var dx = tp[0] - w.x, dz = tp[1] - w.z, d = Math.hypot(dx, dz);
      if (d < 0.26) {
        nextWaypoint(w); w.waitT = w.pause;
        w.greetT = 0.9;                                 /* 도착 인사 모션 */
      } else {
        var step = Math.min(d, w.speed * dt);
        var nx = w.x + dx / d * step, nz = w.z + dz / d * step;
        var rr = Math.hypot(nx, nz);
        if (rr > SAFE_RADIUS) { nx = nx / rr * SAFE_RADIUS; nz = nz / rr * SAFE_RADIUS; nextWaypoint(w); } /* r ≤ 46m 클램프 */
        w.x = nx; w.z = nz; moving = true;
        var ty = Math.atan2(dx, dz), dy = ty - w.yaw;
        while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
        w.yaw += dy * Math.min(1, dt * 6.5);
      }
    }
    /* 플레이어 접근 → 환영 한 줄 말풍선 (모달 열림 중에는 트리거 자체를 막는다) */
    if (!greetBlocked && w.greetCd <= 0) {
      var pd = Math.hypot((player.x || 0) - w.x, (player.z || 0) - w.z);
      if (pd <= GREET_RADIUS && state.t - state.lastBubbleT >= BUBBLE_GAP && !(state.bubble && state.bubble.visible) && walkerOnScreen(w)) {
        if (showBubble(w, greetingLine(w))) {
          w.greetT = 1.5; w.greetCd = GREET_COOLDOWN; w.greetCount++; state.lastBubbleT = state.t; state.stats.greets++;
        }
      }
    }
    w.walkPhase += dt * (moving ? w.speed * 6.2 : 2.2);
    if (w.kind === 'villager') {
      /* v170: KayKit GLB 상인·주민 — 클립 블렌드 + 거리 컬링 + 믹서 진행 (절차적 부위 변형 없음) */
      var pdx = (player.x || 0) - w.x, pdz = (player.z || 0) - w.z;
      w.group.visible = (pdx * pdx + pdz * pdz) < NPC_CULL_DIST * NPC_CULL_DIST;
      if (w.npc) {
        if (w.group.visible && w.npc.mixer) { try { w.npc.mixer.update(dt); } catch (e) {} }
        var clip = 'Idle', ts = 1;
        if (w.greetT > 0) { clip = 'Cheer'; ts = 1.1; }
        else if (w.fixed && w.emoteT > 0) { clip = 'Interact'; ts = 1; }
        else if (moving) { clip = 'Walking_A'; ts = 0.82 + Math.min(1.4, w.speed) * 0.28; }
        playNpcClip(w.npc, clip, ts);
      }
      w.group.position.set(w.x, 0, w.z);
      w.group.rotation.y = w.yaw;
      continue;
    }
    /* 동네 펫 — 기존 로우폴리 절차 모션 */
    var gy = 0, p = w.parts;
    if (w.greetT > 0) {
      var gk = Math.sin(w.greetT * 12.0);
      gy = Math.abs(Math.sin(w.greetT * 10.0)) * 0.24;
      if (p.tail) p.tail.rotation.y = gk * 0.85;
      if (p.head) p.head.rotation.z = gk * 0.12;
    } else {
      gy = moving ? Math.abs(Math.sin(w.walkPhase)) * 0.10 : Math.abs(Math.sin(w.walkPhase * 0.5)) * 0.02;
      if (p.tail) p.tail.rotation.y = Math.sin(t * 4 + i) * 0.5;
      if (p.head) p.head.rotation.z = 0;
    }
    w.group.position.set(w.x, gy, w.z);
    w.group.rotation.y = w.yaw;
  }
}

/* ================================================================ 8) attach / tick / dispose */
function attach(scene) {
  var T = root.THREE;
  if (!T || !scene || typeof scene.add !== 'function') return null;
  if (state.built && state.group && state.group.parent === scene) return state.group;
  if (state.group) dispose();
  state.buildSeq++;
  var seq = state.buildSeq;
  var group = new T.Group(); group.name = 'VillageLife';
  var assets = createAssets(T);
  var routes = buildRoutes();
  var walkers = createWalkers(T, assets, routes);
  for (var i = 0; i < walkers.length; i++) group.add(walkers[i].group);
  var amb = createAmbience(T); group.add(amb.mesh);
  var pool = [];
  for (var pi = 0; pi < LIGHT_POOL_SIZE; pi++) {
    var pl = new T.PointLight(LAMP_COLOR, 0, 8.5, 2);
    pl.name = 'VillageLife_pool' + pi; pl.visible = false; pl.castShadow = false;
    group.add(pl); pool.push(pl);
  }
  scene.add(group);
  state.group = group; state.scene = scene; state.built = true;
  state.assets = assets; state.routes = routes; state.walkers = walkers; state.amb = amb; state.pool = pool; state.poolSlots = null;
  state.npcsLoaded = 0;
  state.t = 0; state.ambFade = 0; state.insideVillage = true; state.lastBubbleT = -1e9;
  state.projV = (typeof T.Vector3 === 'function') ? new T.Vector3(0, 0, 0) : null;
  state.tmpMat = (typeof T.Matrix4 === 'function') ? new T.Matrix4() : null;
  findVillageLamps(scene, T);
  ensureStyle(root.document); ensureLayer(root.document);
  try { watchModeClass(); } catch (e) {}
  state.light = lightStateAt(currentTime());
  applyLighting(state.light, 0, (D.W && D.W.field && D.W.field.player) || { x: 0, z: 0 });
  /* v170: 상인·주민 KayKit GLB 비주얼 부착 (W.ASSETS.heroes 재사용 — 준비돼 있으면 즉시) */
  for (var wi = 0; wi < walkers.length; wi++) {
    if (walkers[wi].kind === 'villager') attachNpcModel(T, walkers[wi], walkers[wi].def, seq);
  }
  return group;
}
function dispose() {
  hideBubble();
  var g = state.group;
  if (g && g.parent && typeof g.parent.remove === 'function') g.parent.remove(g);
  /* v170: NPC GLB 비주얼 — 복제 재질·믹서만 해제(공유 지오메트리·텍스처는 건드리지 않는다) */
  for (var wi = 0; wi < state.walkers.length; wi++) {
    var np = state.walkers[wi].npc;
    if (!np) continue;
    try { if (np.mixer) { np.mixer.stopAllAction(); if (typeof np.mixer.uncacheRoot === 'function') np.mixer.uncacheRoot(np.model); } } catch (e) {}
    state.walkers[wi].npc = null;
  }
  var gs = state.owned.geos, ms = state.owned.mats, i;
  for (i = 0; i < gs.length; i++) { try { if (gs[i] && typeof gs[i].dispose === 'function') { gs[i].dispose(); state.stats.disposedGeos++; } } catch (e) {} }
  for (i = 0; i < ms.length; i++) { try { if (ms[i] && typeof ms[i].dispose === 'function') { ms[i].dispose(); state.stats.disposedMats++; } } catch (e) {} }
  var nms = state.owned.npcMats || [];
  for (i = 0; i < nms.length; i++) { try { if (nms[i] && typeof nms[i].dispose === 'function') nms[i].dispose(); } catch (e) {} }
  state.owned = newOwned();
  try { if (state.layer && state.layer.parentNode) state.layer.parentNode.removeChild(state.layer); } catch (e) {}
  try { if (state.styleEl && state.styleEl.parentNode) state.styleEl.parentNode.removeChild(state.styleEl); } catch (e) {}
  state.layer = null; state.styleEl = null; state.bubble = null;
  state.group = null; state.scene = null; state.built = false;
  state.walkers = []; state.assets = null; state.amb = null; state.pool = []; state.poolSlots = null;
  state.npcsLoaded = 0;
  try { if (state.modeObs) { state.modeObs.disconnect(); state.modeObs = null; } } catch (e) {}
  state.lamps = []; state.lampMesh = null; state.lampMat = null; state.light = null;
  state.t = 0; state.ambFade = 0; state.insideVillage = true; state.lastBubbleT = -1e9;
  state.lastPetalScale = 0; state.lastFireflyScale = 0; state.lampIntensityNow = 0; state.poolActive = 0;
  state.stats.disposeCalls++;
  return true;
}
function tick(dt) {
  if (!state.built) { if (!autoAttach()) return null; }
  /* v172 병렬 5 (#71271): 본게임 3D 정지(2D 미니게임·아쿠아) 중에는 마을 주민·앰비언스·등불 업데이트 0 */
  try { var _amp = root.CPL && root.CPL.ActiveMode; if (_amp && _amp.isMainWorldPaused && _amp.isMainWorldPaused()) { if (state.bubble && state.bubble.visible) hideBubble(); if (state.layer) state.layer.style.display = 'none'; return state.light; } } catch (e) {}
  var d = +dt; if (!(d > 0) || !isFinite(d)) return state.light;      /* dt<=0 · NaN 무시 */
  if (d > 0.05) d = 0.05;                                             /* 프레임 클램프 */
  var doc = root.document;
  if (doc && doc.hidden) { hideBubble(); return state.light; }
  state.stats.ticks++;
  var Fd = (D.W && D.W.field) || null;
  var p = (Fd && Fd.player && isFinite(Fd.player.x) && isFinite(Fd.player.z)) ? Fd.player : { x: 0, z: 0 };
  state.t += d; var t = state.t;
  var locked = isLayerLocked(doc);
  var active = !isNonFieldMode(doc);          /* v167: 던전·오락실·카페·결투장·타이틀 = 일시정지(산책·인사·말풍선 0) */
  state.locked = locked; state.active = active;
  if (locked || !active) {
    if (state.bubble && state.bubble.visible) { hideBubble(); state.stats.lockHides++; }
    if (state.layer) state.layer.style.display = 'none';
  } else if (state.layer && state.layer.style.display === 'none') state.layer.style.display = '';
  var st = lightStateAt(currentTime());
  state.light = st;
  applyLighting(st, t, p, d);   /* v171(44579): dt 전달 — 등불 풀링 페이드(lerp) */
  var r = Math.hypot(p.x || 0, p.z || 0);
  if (r <= SAFE_RADIUS) state.insideVillage = true; else if (r > SAFE_EXIT) state.insideVillage = false;
  if (active) updateAmbience(d, t, st, p, state.insideVillage);   /* v167: 마을 밖 모드 = 산책·앰비언스·인사 전부 일시정지 */
  if (active) updateWalkers(d, t, p, locked);
  else if (state.bubble && state.bubble.visible) hideBubble();
  updateBubble(d);
  return st;
}
function autoAttach() {
  try {
    var T = root.THREE; if (!T) return false;
    var f = D.W && D.W.field; if (!f || !f.scene) return false;
    if (state.built && state.group && state.group.parent === f.scene) return true;
    if (state.built) dispose();
    attach(f.scene);
    return !!(state.group && state.group.parent === f.scene);
  } catch (e) { return false; }
}

/* ================================================================ 9) 런타임 훅 (기존 파일 무수정) */
/* v171(44593): 중복 래핑 차단 — 다른 모듈이 W.updateField 위에 나중에 래퍼를 얹으면
   `W.updateField.__v163vl` 플래그가 가려져 재래핑되면서 tick 이 프레임당 2~4회 돌아 NPC 가 폭주했다.
   모듈 스코프 1회 플래그(_flHooks)로 이 모듈은 딱 한 번만 감싼다(래퍼 플래그는 호환용으로 유지). */
var _flHooks = { build: false, update: false };
function wrapBuildFieldScene() {
  if (_flHooks.build) return true;
  var Wr = D.W; if (!Wr || typeof Wr.buildFieldScene !== 'function' || Wr.buildFieldScene.__v163vl) { _flHooks.build = true; return false; }
  var orig = Wr.buildFieldScene;
  var wrapped = function () { var r = orig.apply(this, arguments); try { autoAttach(); } catch (e) {} return r; };
  wrapped.__v163vl = true; wrapped.__v163vlOrig = orig;
  Wr.buildFieldScene = wrapped;
  _flHooks.build = true;
  return true;
}
function wrapUpdateField() {
  if (_flHooks.update) return true;
  var Wr = D.W; if (!Wr || typeof Wr.updateField !== 'function' || Wr.updateField.__v163vl) { _flHooks.update = true; return false; }
  var orig = Wr.updateField;
  /* v172 병렬 5 (#71271): 원본 updateField 가 일시정지로 건너뛰면 tick 도 돌리지 않는다(2D·아쿠아 미니게임 중 마을 NPC 업데이트 0) */
  var wrapped = function (dt) { var r = orig.apply(this, arguments); try { var _am = root.CPL && root.CPL.ActiveMode; if (!(_am && _am.isMainWorldPaused && _am.isMainWorldPaused())) tick(dt); } catch (e) {} return r; };
  wrapped.__v163vl = true; wrapped.__v163vlOrig = orig;
  Wr.updateField = wrapped;
  _flHooks.update = true;
  return true;
}
function onWorldTheme() {
  /* cpl:world 테마 전환 — 기존 앰비언스·등불 풀을 완전히 해제 후 재부착 (GPU 누수 0) */
  try {
    if (!state.built) return false;
    dispose(); state.stats.rebuilds++;
    autoAttach();
    return state.built;
  } catch (e) { return false; }
}
/* v167: 모드 전환(body class 변경) 즉시 말풍선을 거둔다 — 던전에서는 updateField(tick)가 아예 돌지 않으므로
   class 변경을 감시해 그 순간 hideBubble + 레이어 display none. (실제 표시 차단은 주입 CSS 가 이중으로 보장) */
function watchModeClass() {
  try {
    if (state.modeObs || typeof root.MutationObserver !== 'function') return false;
    var doc = root.document; if (!doc || !doc.body) return false;
    var obs = new root.MutationObserver(function () {
      try {
        if (isNonFieldMode(doc)) {
          if (state.bubble && state.bubble.visible) { hideBubble(); state.stats.lockHides++; }
          if (state.layer) state.layer.style.display = 'none';
        }
      } catch (e) {}
    });
    obs.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
    state.modeObs = obs;
    return true;
  } catch (e) { return false; }
}
function boot() {
  if (state.booted) return false;
  state.booted = true;
  try { watchModeClass(); } catch (e) {}
  try { wrapBuildFieldScene(); wrapUpdateField(); } catch (e) {}
  try { if (root.addEventListener) root.addEventListener('cpl:world', onWorldTheme); } catch (e) {}
  if (typeof root.setTimeout === 'function') {
    var tries = 0;
    var step = function () {
      try { wrapBuildFieldScene(); wrapUpdateField(); } catch (e) {}
      if (autoAttach()) return;
      if (++tries < 40) root.setTimeout(step, 700);
    };
    root.setTimeout(step, 500);
  }
  return true;
}

/* ================================================================ 10) 조회 · 공개 API */
function walkersInfo() {
  var out = [];
  for (var i = 0; i < state.walkers.length; i++) {
    var w = state.walkers[i];
    out.push({
      id: w.id, kind: w.kind, role: w.role, model: w.model || null, pet: w.pet, name: w.name, x: +w.x.toFixed(3), z: +w.z.toFixed(3),
      r: +Math.hypot(w.x, w.z).toFixed(3), wp: w.wp, dir: w.dir, yaw: +w.yaw.toFixed(3),
      fixed: !!w.fixed, hasModel: !!w.npc, clip: w.npc ? w.npc.cur : null,
      waitT: +w.waitT.toFixed(2), greetT: +w.greetT.toFixed(2), greetCd: +w.greetCd.toFixed(2),
      greetCount: w.greetCount, route: w.route ? w.route.map(function (q) { return [q[0], q[1]]; }) : null
    });
  }
  return out;
}
function bubbleInfo() {
  var bb = state.bubble;
  return {
    exists: !!bb, visible: !!(bb && bb.visible),
    text: bb && bb.textEl ? bb.textEl.textContent : '',
    display: bb && bb.el ? (bb.el.style.display || '') : '',
    walkerId: bb && bb.walker ? bb.walker.id : null,
    t: bb ? +(bb.t || 0).toFixed(2) : 0,
    locked: isLayerLocked(root.document),
    layerDisplay: state.layer ? (state.layer.style.display || '') : ''
  };
}
function stats() {
  var lively = 0, pets = 0;
  for (var i = 0; i < state.walkers.length; i++) { if (state.walkers[i].kind === 'villager') lively++; else pets++; }
  return {
    version: VERSION, booted: !!state.booted, built: !!state.built,
    sceneAttached: !!(state.group && state.group.parent === state.scene),
    t: +state.t.toFixed(3),
    walkers: state.walkers.length, villagers: lively, pets: pets,
    npcs: lively, npcsLoaded: state.npcsLoaded, npcModels: NPC_MODELS.length,
    petals: PETAL_COUNT, fireflies: FIREFLY_COUNT, ambienceCount: AMBIENCE_COUNT,
    instancedMeshes: state.amb && state.amb.mesh ? 1 : 0, ambienceDrawCalls: state.amb && state.amb.mesh && state.amb.mesh.visible ? 1 : 0,
    sprites: 0, planes: 0, rings: 0, points: 0,
    pointLights: state.pool.length, lightPoolSize: LIGHT_POOL_SIZE, poolActive: state.poolActive,
    lamps: state.lamps.length, lampSource: state.lampMesh ? 'VillageExpand_lamp' : 'fallback',
    lampIntensity: +(+state.lampIntensityNow || 0).toFixed(3),
    light: state.light || null,
    ambFade: +state.ambFade.toFixed(3), insideVillage: !!state.insideVillage,
    petalScale: +state.lastPetalScale.toFixed(3), fireflyScale: +state.lastFireflyScale.toFixed(3),
    bubble: bubbleInfo(), lockHides: state.stats.lockHides, greets: state.stats.greets, bubblesShown: state.stats.bubblesShown,
    created: { geos: state.stats.createdGeos, mats: state.stats.createdMats },
    disposed: { geos: state.stats.disposedGeos, mats: state.stats.disposedMats },
    /* 누수 = 생성 - 해제 - 현재 부착 중 살아있는 수 (항상 0 이어야 한다) */
    leak: {
      geos: state.stats.createdGeos - state.stats.disposedGeos - state.owned.geos.length,
      mats: state.stats.createdMats - state.stats.disposedMats - state.owned.mats.length
    },
    liveGeos: state.owned.geos.length, liveMats: state.owned.mats.length,
    npcMats: state.owned.npcMats.length,
    disposeCalls: state.stats.disposeCalls, rebuilds: state.stats.rebuilds, ticks: state.stats.ticks
  };
}

var API = {
  version: VERSION, __v163: true, __v170: true,
  LAMP_COLOR: LAMP_COLOR, LAMP_COLOR_CSS: LAMP_COLOR_CSS,
  SAFE_RADIUS: SAFE_RADIUS, SAFE_EXIT: SAFE_EXIT,
  PETAL_COUNT: PETAL_COUNT, FIREFLY_COUNT: FIREFLY_COUNT, AMBIENCE_COUNT: AMBIENCE_COUNT,
  LIGHT_POOL_SIZE: LIGHT_POOL_SIZE, GREET_RADIUS: GREET_RADIUS, BUBBLE_TIME: BUBBLE_TIME,
  NPC_CULL_DIST: NPC_CULL_DIST, HERO_FILES: HERO_FILES, NPC_MODELS: NPC_MODELS, NPC_CLIPS: NPC_CLIPS,
  LOCK_SELECTORS: LOCK_SELECTORS, LOCK_BODY_CLASSES: LOCK_BODY_CLASSES,
  NON_FIELD_BODY_CLASSES: NON_FIELD_BODY_CLASSES, isNonFieldMode: isNonFieldMode,
  WALKER_DEFS: WALKER_DEFS, GREET_LINES: GREET_LINES,
  warmthAt: warmthAt, nightAmtAt: nightAmtAt, lightStateAt: lightStateAt,
  isLayerLocked: isLayerLocked, isInsideVillage: isInsideVillage, isLowSpec: isLowSpec,
  attach: attach, autoAttach: autoAttach, dispose: dispose, tick: tick,
  hideBubble: hideBubble, update: tick, boot: boot, install: boot,
  walkersInfo: walkersInfo, bubbleInfo: bubbleInfo, stats: stats,
  lockCss: buildLockCss, onWorldTheme: onWorldTheme,
  _state: state
};
root.VillageLife = API;
D.VillageLife = API;

/* ---- 자동 부팅 (브라우저에서만 · Node/VM 단위 테스트에서는 호출자가 제어) ---- */
try {
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    } else { boot(); }
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
