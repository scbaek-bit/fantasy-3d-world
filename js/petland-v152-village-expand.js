/* 🏡 큐브 펫 랜드 v152 병렬 5 — 살아있는 마을 4구역 & 마이홈 8채 (독립 모듈 · 기존 파일 무접촉)
   ────────────────────────────────────────────────────────────────────────────────────────────
   제보 #66823: "지도에 조금만 나가도 그냥 평야야 아무것도 없어 마을도 너무 작고 그러면 다른 사람들 집은?? 놀러가는거는???"
   v161(#44184): "집 안구경도 할수있어야지 그리고 마을안에 있어야지 ㅠㅠ 마을 왜 안키워!! 많이 크게"
     → 밴드 18~46m → 18~49m 대확장 · 외곽 나무 울타리 47.2m 원형(대문 6곳 + 큰 앵커 자연 개구부·경계 기둥) ·
       광장 테두리(22m) → 마이홈 8채 출입구·대문 6곳 연결 보도블록 · 외곽 꽃밭 14곳 · 아치 가로등 8곳 —
       모든 마이홈 8채(중심 26~42.4m · 마당 끝 45.4m)가 확장 안전 마을(r 49m) 안에 들어온다. houses[].inSafeZone === true.
   v162(#68716·#68724 "마을인지 숲인지 경계 모호"): 대문 6곳을 마을↔사냥터 경계 관문으로 확실히 표식 —
     · 상단 석재 아치(석재 2색 교대 7세그먼트 + 목재 코벨 + 금빛 쐐기돌) 위에 로고처럼 솟는 관문 · 아치 좌우 따뜻한 매다는 등불 2 · 문턱 양옆 화로 등불 2
     · 양면 표지판 1메쉬(캔버스 아틀라스): 바깥(사냥터)에서 보면 "마을" · 마을 안에서 보면 "사냥터" (vGateSign 딥틸 현판 앞뒤 12쿼드)
     · 문턱 안쪽 = 밝은 웜스톤 돌길 2줄(46.1~46.7m) ↔ 바깥쪽 = 진한 숲 흙 판 2줄 + 짙은 숲 풀포기(47.7~48.6m) — 전부 기존 InstancedMesh 10콜 재사용

   ■ 빈 평야 ZERO — 반경 18~46m 마을 외곽을 4개 테마 구역으로 채운다 (전부 신규 3D 로우폴리 메쉬 · InstancedMesh)
     ① 달빛 호수 피크닉 & 낚시 부두 (pond 주변): 나무 부두 확장 · 등불 기둥 · 피크닉 매트 · 벤치 · 캠프파이어 · 바위 · 갈대
     ② 카페 & 상점가 꽃길 (cafe~hub): 돌길 징검다리 · 화분/꽃밭 · 아치형 가로등 · 목재 울타리 · 간판
     ③ 모험가의 언덕 (마이홈 단지 · 집 터 8곳): 아기자기한 로우폴리 집 8채(색상·지붕 베리에이션) + 울타리 정원 +
        문패(닉네임 · 대표 펫 표시 데이터 슬롯 + 3D 간판 텍스처) — 자리마다 다름
     ④ 외곽 숲 & 경계 실루엣: 언덕 둔덕 · 바위 · 소나무/활엽수 군집 · 관목 · 들꽃 — 어디를 봐도 휑한 평야 0

   ■ 60fps 최적화
     · 모든 대량 소품은 10개의 공유 단위 지오메트리(상자·원기둥·4각뿔·소나무·20면체·8면체·12면체·화분·아치)의
       InstancedMesh 1개씩으로 합쳐 그린다 → 마을 확장 전체가 InstancedMesh 10콜 + 문패 8 + 불꽃 3.
     · 재질은 전부 MeshLambertMaterial({ flatShading: true }) + 인스턴스 색(instanceColor) — 월드 로우폴리와 같은 결.
       v162: 인스턴스 색·재질 색·발광·문패 캔버스 텍스처를 전부 sRGB→linear 로 변환(본게임 색 파이프라인 1:1) —
       0xFFF1D6 벽 같은 연한 색이 하얗게 들뜨지 않고 본게임 펄드의 또렷한 색감·대비로 보인다.
     · 평면 링 0 · 평면 스프라이트 0 · 평면 판 지오메트리 0 — 전부 입체 로우폴리 지오메트리만 사용.
     · 저사양(CPL.W.lowspec · quality low/ultra · particleScale<=0.5 · autoFps<42 · lowFps · fxPoolScale<=0.5):
       흩뿌림 소품 50% 캡 · 그림자 패스 0 · 울타리/정원 소품 절반 (집 8채는 그대로 — 핵심 기능).
   ■ 배치 규칙
     · 모든 프롭 중심은 반경 18~46m 밴드 안. 기존 15곳 앵커(오락실·카페·결투장·연못·던전 입구·몬스터 캠프 6·유적·풍차·제재소·우물)
       + 몬스터 캠프 15곳 전체(CAMP_DEFS) + 야생 펫 17곳 + 흙길 8개 + petland-world.js 실시간 장애물(나무·바위·소품·부스·솔리드)과
       충돌 0건 (freeSpot 이 사전 검사, collisionReport() 로 사후 검증).
     · petland-world.js 의 실제 좌표(POND·CAFE·DUNGEON·DOCK·ARENA·RUINS…)와 현장 오브젝트만 읽는다 — 기존 파일 무수정.

   ■ 공개 API — window.VillageExpand (별칭 CPL.VillageExpand · CPL.V152VillageExpand)
     plots                             8개 집 터 [ { index, id, ko, x, z, yaw, door, gate, wall, roof, doorColor, accent, yard, resident, nameplate } ]
     assignResidents(peers?, opt?)     WSS 접속 유저/친구 목록 → 집 터 문패 매핑 (인자 없으면 CPL_WSS_MP.status().peers 자동)
                                       · plot 0 = 내 집(닉네임·대표 펫) · 다음 턴 친구 집 · 남는 집은 마을 주민 3채 + 빈 집
     nearestPlot(x, z, r?)             집 문 앞 근접 판정 → { index, id, ko, dist, doorX, doorZ, gateX, gateZ, plot, resident, name, kind } | null
     build(scene)                      씬에 마을 확장 부착(재호출 멱등 · 다른 씬이면 재구축) → THREE.Group
     autoAttach()                      CPL.W.field.scene 이 준비되면 자동 부착(true/false)
     dispose()                         생성한 지오메트리·재질·텍스처 전부 해제 후 그룹 제거
     update(dt)                        캠프파이어 불꽃 흔들림 (0 할당 · dt<=0.05 클램프 · document.hidden 정지)
     stats()                           { version, built, low, plots, instances, instancedMeshes, zones, radius, residents, ... }
     collisionReport()                 앵커 15 + 캠프 15 + 프롯풋 충돌 검사 결과 { hits: [] }
   ──────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var VERSION = 152;
var NAME = 'VillageExpand';
var SEED = 152052;
var TAU = Math.PI * 2;
var D2R = Math.PI / 180;
var BAND_MIN = 18;
var BAND_MAX = 49;            /* v161: 46 → 49 — 초대형 마을 외곽 울타리 47.2m · 꽃밭 45.1m · 보도블록 45.8m 까지 수용 */
var PLOT_CENTER_MAX = 42.4;   /* 집 터 중심 상한 — 마당 반경 3.1m 를 더해도 46m 안 */
var PLOT_CLEAR = 3.15;        /* 집 터 회피 반경 — 마당(3.1m)·울타리(3.0m)까지 장애물과 겹침 0 */
var ROAD_CLEAR = 1.45;        /* 흙길 반폭(1.05~1.3) + 여유 */
var CORRIDOR_HALF = 11.5;     /* petland-world.js 해골 성채 시야 회랑 (북쪽 |x|<11.5, z -92..-13) */
/* v161(#44184): 초대형 안전 마을 — VillageSafeZone(반경 49m + 연못 원)과 같은 값의 사본(독립 모듈 단독 실행용) */
var SAFE_VILLAGE_R = 49;
var SAFE_POND = { x: -30, z: 24, r: 11 };
var OUTER_FENCE_R = 47.2;     /* v161: 외곽 나무 울타리 반지름 — 마이홈 8채 마당(최대 45.4m) 바깥, 안전 구역(49m) 안 */
var OUTER_GATE_DEG = [270, 14, 82, 187, 208, 300];   /* 대문 6곳 (북·동·남·서·북서·북동) — 반경 47.2m 가장자리에서 앵커·야생 스폿과 겹침 0인 각도 */
var OUTER_GATE_HALF = 2.9;    /* 대문 틈 반각(도) — 약 4.8m 폭 */
/* v162(#68716·#68724 마을↔숲/사냥터 경계 모호) — 대문 6곳 경계 표식 팔레트·치수
   · 상단 석재 아치(석재 2색 교대 + 목재 코벨 + 금빛 쐐기돌) · 아치 좌우 따뜻한 매다는 등불 2 · 문턱 양옆 화로 등불 2
   · 양면 표지판(바깥면 "마을" / 안쪽면 "사냥터" — vGateSign 딥틸 현판 위에 캔버스 텍스트 1메쉬)
   · 문턱 밝은 돌길(안쪽 46.1~46.7m 밝은 웜스톤) ↔ 진한 숲 흙·풀 경계 띠(바깥쪽 47.7~48.6m 어두운 흙 + 짙은 풀포기) */
var GATE_BOUNDARY = {
  archA: 0x9AA6AD, archB: 0x87939A, timber: 0x8C5F34, gold: 0xFFD45E,
  lantern: 0xFFE2A0, rod: 0x4A5260, brazier: 0x6E6252, signFrame: 0x0E4B52,
  paver: [0xF7F0DF, 0xEDE4CF, 0xE2D8C0],
  soil: [0x4A3B2B, 0x3A2E22, 0x33281E],
  tuft: [0x2F5C34, 0x3D6E3E, 0x27502D]
};
var GATE_ARCH_Y = 3.06, GATE_ARCH_RISE = 0.95;   /* 아치 스프링 y · 정점까지 솟는 높이 (기둥 2.5m + 등불 2.92m 위) */
/* v170(#44506): 내 카페 입구 앞 시야·동선 확보 — 입구 반경 5.2m 안에는 소품을 놓지 않는다 */
var ENTRANCE_CLEAR = [{ x: -13.1, z: -5.3, r: 5.2 }];
/* v170(#44508): 울타리 충돌 원호 — 원호 반 두께(half) + 캐릭터 반지름이 장애 밴드. 6곳 대문·자연 개구부·집 출입구는 스팬 밖(열림) */
var FENCE_HALF = 0.10;

/* ================================================================ 0) 기존 월드 앵커 15곳 (petland-world.js 실측) */
var ANCHORS = [
  { id: 'arcade',   ko: '오락실',        x: 0,     z: -10.9,  r: 6.6 },   /* 부스 6칸 x -6.2..6.2 · z -9.9..-11.6 */
  { id: 'cafe',     ko: '카페',          x: -16,   z: -6.5,   r: 5.4 },   /* building_tavern_green */
  { id: 'arena',    ko: '결투장',        x: 22.5,  z: 7.8,    r: 8.8 },   /* 기둥 링 6.4 + 관람 여유 · 아치 (15.6,5) */
  { id: 'pond',     ko: '달빛 호수',     x: -30,   z: 24,     r: 7.8 },   /* 연못 r 6.2 + 테두리 돌 · 부두 */
  { id: 'dungeon',  ko: '고대 던전 입구', x: 44,   z: -22,    r: 6.8 },   /* 관문 + 화로 */
  { id: 'camp-n',   ko: '몬스터 캠프 북', x: 0,    z: -30,    r: 5.0 },
  { id: 'camp-e',   ko: '몬스터 캠프 동', x: 34,   z: 6,      r: 5.0 },
  { id: 'camp-w',   ko: '몬스터 캠프 서', x: -34,  z: -4,     r: 5.0 },
  { id: 'camp-s',   ko: '몬스터 캠프 남', x: 4,    z: 34,     r: 5.0 },
  { id: 'camp-nw',  ko: '몬스터 캠프 북서', x: -24, z: -27,   r: 5.0 },
  { id: 'camp-ne',  ko: '몬스터 캠프 북동', x: 27,  z: -24,   r: 6.0 },
  { id: 'ruins',    ko: '고대 유적 초원', x: 34,   z: 32,     r: 7.8 },
  { id: 'windmill', ko: '풍차 언덕',     x: 26.5,  z: -24,    r: 5.8 },
  { id: 'lumber',   ko: '제재소',        x: 38.2,  z: -30.2,  r: 5.0 },
  { id: 'well',     ko: '우물',          x: -15.8, z: 10.6,   r: 2.4 }
];
/* 그 밖에 지켜야 할 월드 시설 (15곳 앵커 외 — 충돌 0 유지) */
var EXTRA_ANCHORS = [
  { id: 'fountain', x: 0,    z: -2.5,  r: 4.5 },
  { id: 'tent',     x: 33.4, z: -20.2, r: 2.8 },
  { id: 'snow',     x: 46,   z: -74,   r: 19.2 }
];
/* petland-wild-v93.js CAMP_DEFS 15곳 (1차 링 6 + 2차 링 8 + 서리 설원 1) */
var CAMP_DEFS = [
  { x: 0, z: -30, boss: false }, { x: 34, z: 6, boss: false }, { x: -34, z: -4, boss: false }, { x: 4, z: 34, boss: false },
  { x: -24, z: -27, boss: false }, { x: 27, z: -24, boss: true },
  { x: -88, z: -70, boss: false }, { x: -93, z: -38, boss: false }, { x: -56, z: -90, boss: false },
  { x: 72, z: -52, boss: false }, { x: 88, z: -30, boss: false },
  { x: 0, z: -68, boss: false }, { x: -18, z: -86, boss: true }, { x: 18, z: -86, boss: true },
  { x: 46, z: -79.5, boss: true, snow: true }
];
/* petland-data.js D.PETS acquire.type==='wild' 17곳 (r 2.8) */
var WILD_SPOTS = [
  [4.6, 10.6], [-25, 24], [-24, -20], [26, -22], [21, -28], [34, 32], [-32, 32], [-26, 33], [-34, -30],
  [-41, 18], [35, -24], [-29, 35], [-28, -40], [-42, -28], [41, -33], [-46, -38], [-38, -46]
];
/* petland-world.js curvePath 흙길 8개 (중심선 폴리라인) — 소품이 길을 막지 않게 */
var ROADS = [
  [[0, 3], [-3.6, 1.2], [-7.6, -2.0], [-11.2, -4.4], [-13.1, -5.3]],
  [[2.2, 3], [6, 2.8], [10, 3.9], [14.2, 4.6]],
  [[-1.5, 4.5], [-5.5, 9], [-11.5, 14.5], [-19, 18.6], [-25.5, 20.6], [-28.8, 23.0]],
  [[-2.5, 0.5], [-5.5, -6], [-10.5, -12.5], [-18, -19.5], [-24, -23.5], [-27.5, -26.5]],
  [[3.5, 0.5], [8.5, -4.5], [15, -11.5], [21.5, -19], [26, -23.5], [29, -25]],
  [[6.5, 3.5], [14, 8.5], [21, 15], [26, 23.5], [29.5, 29], [32.4, 31.6]],
  [[7.8, -4.6], [17, -8.8], [27, -13.6], [36, -18], [41.2, -20.5]],
  [[8.6, 2.0], [10.4, -1.2], [8.4, -4.4]]
];

/* ================================================================ 1) 마이홈 집 터 8곳 (실제 장애물 지도에서 고른 자리) */
var PLOT_DEFS = [
  { id: 'home-1', ko: '해님 언덕',   x: 41,    z: 10.5,  wall: 0xFFF1D6, roof: 0xD9534F, doorColor: 0x7A4A2A, accent: 0xFFD45E, yard: 0xE9DDB8 },
  { id: 'home-2', ko: '꽃바람 언덕', x: 15,    z: 26,    wall: 0xFFE4D2, roof: 0x2E9E8F, doorColor: 0x8A5A32, accent: 0xFF9A5C, yard: 0xE6DFC0 },
  { id: 'home-3', ko: '노을 언덕',   x: 12.2,  z: 39.4,  wall: 0xE6F0FF, roof: 0x3F6FB5, doorColor: 0x5E4630, accent: 0x8FD3FF, yard: 0xE0DCBC },
  { id: 'home-4', ko: '달빛 언덕',   x: -5.6,  z: 41,    wall: 0xF0E8FF, roof: 0x6B4FA8, doorColor: 0x6B4A2E, accent: 0xC8A2FF, yard: 0xE4DDB8 },
  { id: 'home-5', ko: '솔바람 언덕', x: -23,   z: 13,    wall: 0xE8F5E0, roof: 0x3E8E5A, doorColor: 0x7A4A2A, accent: 0x9BE07A, yard: 0xE7DFC0 },
  { id: 'home-6', ko: '별빛 언덕',   x: -38.7, z: 11.7,  wall: 0xFFF3D8, roof: 0xE08A2E, doorColor: 0x8A5A32, accent: 0xFFD45E, yard: 0xEADCB6 },
  { id: 'home-7', ko: '이끼 언덕',   x: -18,   z: -33,   wall: 0xE9F7F2, roof: 0xB5527A, doorColor: 0x6B4A2E, accent: 0xFF7FA8, yard: 0xE2DDB8 },
  { id: 'home-8', ko: '구름 언덕',   x: 26,    z: -5,    wall: 0xE4F4FF, roof: 0x4A9AC7, doorColor: 0x5E4630, accent: 0x63C7F5, yard: 0xE5DFC2 }
];
var ZONES = [
  { id: 'pond',   ko: '달빛 호수 피크닉 & 낚시 부두', theme: 'lake',   band: [18, 46] },
  { id: 'flower', ko: '카페 & 상점가 꽃길',           theme: 'flower', band: [18, 46] },
  { id: 'hill',   ko: '모험가의 언덕 · 마이홈 8채',    theme: 'home',   band: [18, 46] },
  { id: 'border', ko: '외곽 숲 & 경계 실루엣',         theme: 'forest', band: [18, 46] }
];
var VILLAGERS = [
  { name: '몽글이', pet: 'dog',   ko: '강아지' },
  { name: '달이',   pet: 'cat',   ko: '고양이' },
  { name: '보리',   pet: 'bunny', ko: '토끼' },
  { name: '콩이',   pet: 'chick', ko: '병아리' }
];
var VILLAGER_FILL = 3;     /* 친구 집 다음에 채울 마을 주민 집 수 (남는 집은 '빈 집') */
var ELEM_COLOR = { leaf: 0x58c05a, fire: 0xff7043, moon: 0x7aa7ff, gold: 0xffd24a };
var BLOSSOM_COLS = [0xFF7FA8, 0xFFE066, 0x8FD3FF, 0xFFA25C, 0xFFFFFF, 0xC8A2FF];

/* ================================================================ 2-1) v162 본게임 색 파이프라인 정합 — sRGB→linear
   본게임은 THREE r149 legacy 색관리(outputEncoding=sRGBEncoding · 색 변환 없음)라 원본 hex 를 그대로 색에 넣으면
   훨씬 밝고 흐리게(하얗게 들뜬 색으로) 그려진다. 마을 확장 색(인스턴스 색·재질 색·발광)을 sRGB→linear 로 변환해
   본게임 펄드의 또렷하고 깊이 있는 로우폴리 톤에 정확히 맞춘다. */
function srgbLinear(c) {
  try { if (c && typeof c.convertSRGBToLinear === 'function') c.convertSRGBToLinear(); } catch (e) {}
  return c;
}
function linHex(T, hex) {
  return srgbLinear(new T.Color(hex));
}

/* ================================================================ 2) 순수 수학 · 공용 헬퍼 */
function _num(v, d) { v = +v; return isFinite(v) ? v : d; }
function makeRng(seed) {
  var s = (seed >>> 0) || 1;
  return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function distSeg(px, pz, x1, z1, x2, z2) {
  var dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz;
  var t = l2 ? ((px - x1) * dx + (pz - z1) * dz) / l2 : 0;
  t = t < 0 ? 0 : (t > 1 ? 1 : t);
  return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t));
}
function distToRoads(x, z) {
  var m = 1e9;
  for (var r = 0; r < ROADS.length; r++) {
    var pl = ROADS[r];
    for (var i = 0; i < pl.length - 1; i++) {
      var d = distSeg(x, z, pl[i][0], pl[i][1], pl[i + 1][0], pl[i + 1][1]);
      if (d < m) m = d;
    }
  }
  return m;
}
function inCorridor(x, z) { return Math.abs(x) < CORRIDOR_HALF && z < -13 && z > -92; }
function rotXZ(lx, lz, ry) {
  var c = Math.cos(ry), s = Math.sin(ry);
  return [lx * c + lz * s, -lx * s + lz * c];
}
function cleanName(s) {
  if (s == null) return '';
  s = String(s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim();
  if (s.length > 12) s = s.slice(0, 11) + '…';
  return s;
}
function petKoOf(pet) {
  try { if (D.PETS && D.PETS[pet] && D.PETS[pet].ko) return D.PETS[pet].ko; } catch (e) {}
  return '강아지';
}
function petElemOf(pet) {
  try { if (D.PETS && D.PETS[pet] && D.PETS[pet].elem) return D.PETS[pet].elem; } catch (e) {}
  return null;
}
function petColorOf(pet) {
  try {
    if (D.PETS && D.PETS[pet] && D.PETS[pet].elem && ELEM_COLOR[D.PETS[pet].elem]) return ELEM_COLOR[D.PETS[pet].elem];
  } catch (e) {}
  return 0xffd45e;
}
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

/* ================================================================ 3) 상태 · 집 터(plots) · 주민 매핑 */
var state = {
  built: false, group: null, scene: null, low: false,
  batchSummary: [], zoneCounts: {}, flameMeshes: [], boards: [],
  footprints: [], obstacleCount: 0, batchItems: null,
  emblemMesh: null, emblemByIdx: null, campfire: null, gateSign: null,
  lastPeers: undefined, lastSummary: null, animT: 0,
  fenceArcs: []                 /* v170(#44508): 마을 울타리 충돌 원호 목록 (외곽 47.2m · 집 정원 3.0m · 꽃길 22.8m) */
};
var plots = [];

function computePlotFrame(p) {
  p.yaw = Math.atan2(-p.x, -p.z);
  var d = rotXZ(0, 1.45, p.yaw);
  p.door = { x: +(p.x + d[0]).toFixed(3), z: +(p.z + d[1]).toFixed(3) };
  var g = rotXZ(0, 3.05, p.yaw);
  p.gate = { x: +(p.x + g[0]).toFixed(3), z: +(p.z + g[1]).toFixed(3) };
  p.yawDeg = +(p.yaw * 180 / Math.PI).toFixed(1);
  /* v161: 초대형 안전 마을 판정 — 집 중심·문·출입구 모두 안전 구역 안 */
  p.inSafeZone = isInSafeZoneCoord(p.x, p.z) && isInSafeZoneCoord(p.door.x, p.door.z) && isInSafeZoneCoord(p.gate.x, p.gate.z);
}
function isInSafeZoneCoord(x, z) {
  x = _num(x, 0); z = _num(z, 0);
  if (Math.hypot(x, z) <= SAFE_VILLAGE_R) return true;
  return Math.hypot(x - SAFE_POND.x, z - SAFE_POND.z) <= SAFE_POND.r;
}
function resetPlots() {
  plots.length = 0;
  for (var i = 0; i < PLOT_DEFS.length; i++) {
    var def = PLOT_DEFS[i];
    var p = {
      index: i, id: def.id, ko: def.ko,
      x: def.x, z: def.z, yaw: 0, yawDeg: 0,
      door: { x: 0, z: 0 }, gate: { x: 0, z: 0 },
      wall: def.wall, roof: def.roof, doorColor: def.doorColor, accent: def.accent, yard: def.yard,
      resident: null, nameplate: { text: '', sub: '', occupied: false, pet: null, elem: null, kind: 'empty' },
      emblemColor: 0xB9AE97, nudged: false, clearance: 0, inSafeZone: false,
      _px: def.x, _pz: def.z, _board: null, _boardPos: null, _emblemIdx: null,
      _canvas: null, _ctx: null, _tex: null, _faceMat: null
    };
    computePlotFrame(p);
    plots.push(p);
  }
}
function myProfile() {
  var g = D.game || {};
  var name = cleanName(g.playerName);
  var pet = 'dog', petKo = '강아지', id = 'me';
  try {
    var party = g.party || [], cap = g.captured || [];
    var uid = party[0], ent = null;
    for (var i = 0; i < cap.length; i++) if (cap[i] && cap[i].uid === uid) { ent = cap[i]; break; }
    if (!ent && cap.length) ent = cap[0];
    if (ent && ent.key && D.PETS && D.PETS[ent.key]) { pet = ent.key; petKo = D.PETS[ent.key].ko || petKo; }
  } catch (e) {}
  try {
    var mp = root.CPL_WSS_MP;
    if (mp && typeof mp.status === 'function') {
      var st = mp.status();
      if (st && st.myId) id = String(st.myId);
      if (!name && st && st.myName) name = cleanName(st.myName);
    }
  } catch (e) {}
  if (!name) name = '큐비';
  var cls = '';
  try { cls = (g.hero && g.hero.cls) || ''; } catch (e) {}
  return { id: id, name: name, pet: pet, petKo: petKo, cls: cls };
}
function normalizePeers(src, me) {
  var arr = [];
  if (src && typeof src === 'object') {
    if (Object.prototype.toString.call(src) === '[object Array]') arr = src;
    else if (Object.prototype.toString.call(src.peers) === '[object Array]') arr = src.peers;
  } else if (src == null) {
    try {
      var mp = root.CPL_WSS_MP;
      if (mp && typeof mp.status === 'function') {
        var st = mp.status();
        if (st && Object.prototype.toString.call(st.peers) === '[object Array]') arr = st.peers;
      }
    } catch (e) {}
  }
  var out = [], seenId = {}, seenName = {};
  for (var i = 0; i < arr.length && out.length < plots.length - 1; i++) {
    var p = arr[i]; if (!p || typeof p !== 'object') continue;
    var id = p.id != null ? String(p.id) : (p.peer != null ? String(p.peer) : '');
    var name = cleanName(p.disp || p.name || p.nickname || p.nick || '');
    if (!name) continue;
    if (name === me.name) continue;
    if (id && seenId[id]) continue;
    if (seenName[name]) continue;
    var pet = p.lead || p.pet || p.petKey || 'dog';
    if (!D.PETS || !D.PETS[pet]) pet = 'dog';
    var petKo = (D.PETS && D.PETS[pet] && D.PETS[pet].ko) || p.petKo || petKoOf(pet);
    seenId[id] = true; seenName[name] = true;
    out.push({ id: id || ('guest-' + (out.length + 1)), name: name, pet: pet, petKo: petKo, cls: p.cls || '' });
  }
  return out;
}
function nameplateText(res) {
  if (!res || res.kind === 'empty') return { text: '빈 집', sub: '이사 오세요!', occupied: false };
  var sub = (res.petKo || petKoOf(res.pet)) + ' · ' + (res.label || '마을 주민');
  return { text: res.name, sub: sub, occupied: true };
}
function assignResidents(peers, opt) {
  opt = opt || {};
  if (arguments.length > 0) state.lastPeers = peers;
  var src = arguments.length > 0 ? peers : state.lastPeers;
  var me = myProfile();
  var list = normalizePeers(src, me);
  var idx = 0, i;
  var mk = function (kind, r, label, source) {
    return {
      kind: kind, id: r.id || null, name: r.name, pet: r.pet || null, petKo: r.petKo || '',
      cls: r.cls || '', label: label, source: source || null, petLabel: r.petKo ? r.petKo : ''
    };
  };
  /* 0번 집 = 내 집 */
  var res0 = mk('me', me, '내 집', 'local'); plots[0].resident = res0; idx = 1;
  /* 친구 집 — 접속한 WSS 유저 순서대로 */
  for (i = 0; i < list.length && idx < plots.length; i++) {
    var pr = list[i];
    plots[idx].resident = mk('peer', pr, '친구 집', 'wss');
    idx++;
  }
  /* 마을 주민 — 남는 집 앞쪽 3채 */
  for (i = 0; i < VILLAGERS.length && i < VILLAGER_FILL && idx < plots.length; i++) {
    var v = VILLAGERS[i];
    plots[idx].resident = mk('villager', { id: 'villager-' + i, name: v.name, pet: v.pet, petKo: v.ko }, '마을 주민', 'village');
    idx++;
  }
  /* 빈 집 */
  for (; idx < plots.length; idx++) {
    plots[idx].resident = { kind: 'empty', id: null, name: '빈 집', pet: null, petKo: '', cls: '', label: '이사 오세요!', source: null, petLabel: '' };
  }
  /* 문패 데이터 슬롯 + 간판 + 문패 위 보석 색 갱신 */
  for (i = 0; i < plots.length; i++) {
    var pl = plots[i], r = pl.resident;
    var np = nameplateText(r);
    pl.nameplate = { text: np.text, sub: np.sub, occupied: np.occupied, pet: r.pet || null, elem: petElemOf(r.pet), kind: r.kind, color: 0 };
    pl.emblemColor = r.kind === 'empty' ? 0xB9AE97 : petColorOf(r.pet);
    pl.nameplate.color = pl.emblemColor;
    refreshPlotNameplate(pl);
  }
  var counts = { me: 1, peer: list.length, villager: Math.min(VILLAGER_FILL, Math.max(0, VILLAGERS.length), Math.max(0, plots.length - 1 - list.length)), empty: 0 };
  counts.empty = plots.length - counts.me - counts.peer - counts.villager;
  state.lastSummary = {
    assigned: counts.peer, total: plots.length, counts: counts,
    residents: plots.map(function (p) {
      return { index: p.index, id: p.id, ko: p.ko, kind: p.resident.kind, name: p.resident.name, pet: p.resident.pet, petKo: p.resident.petKo || '', label: p.resident.label, source: p.resident.source, occupancy: p.nameplate.text + ' · ' + p.nameplate.sub };
    })
  };
  return state.lastSummary;
}
function residentList() {
  return plots.map(function (p) {
    return { index: p.index, id: p.id, ko: p.ko, kind: p.resident ? p.resident.kind : 'empty', name: p.resident ? p.resident.name : '', pet: p.resident ? p.resident.pet : null, petKo: p.resident ? (p.resident.petKo || '') : '', label: p.resident ? p.resident.label : '', text: p.nameplate.text, sub: p.nameplate.sub };
  });
}
function nearestPlot(x, z, r) {
  x = _num(x, 0); z = _num(z, 0);
  var lim = (r == null) ? 3.4 : +r;
  if (!isFinite(lim)) lim = 3.4;
  if (lim < 0) lim = Infinity;
  var best = null, bd = Infinity;
  for (var i = 0; i < plots.length; i++) {
    var p = plots[i];
    var d = Math.hypot(x - p.door.x, z - p.door.z);
    if (d < bd) { bd = d; best = p; }
  }
  if (!best || bd > lim) return null;
  return {
    index: best.index, id: best.id, ko: best.ko, dist: +bd.toFixed(3),
    x: best.x, z: best.z, doorX: best.door.x, doorZ: best.door.z, gateX: best.gate.x, gateZ: best.gate.z,
    plot: best, resident: best.resident, name: best.resident ? best.resident.name : '', kind: best.resident ? best.resident.kind : 'empty'
  };
}

/* ---- 문패 그리기 (3D 간판 상자 앞면 텍스처 — 캔버스는 문패 텍스트 전용) ---- */
function roundRectPath(ctx, x, y, w, h, r) {
  if (w < 2 * r) r = w / 2; if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function drawNameplate(plot) {
  var cv = plot._canvas, ctx = plot._ctx;
  if (!cv || !ctx) return false;
  var np = plot.nameplate, w = cv.width, h = cv.height;
  var empty = np.kind === 'empty';
  try {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = empty ? '#B8AE98' : '#A9743F'; roundRectPath(ctx, 0, 0, w, h, 18); ctx.fill();
    ctx.fillStyle = empty ? '#EDE6D6' : '#FFF4DA'; roundRectPath(ctx, 7, 7, w - 14, h - 14, 12); ctx.fill();
    ctx.fillStyle = empty ? '#D6CDB9' : '#FFE0A0';
    ctx.fillRect(18, 16, w - 36, 4);
    ctx.fillStyle = empty ? '#D6CDB9' : '#FFE0A0';
    ctx.fillRect(18, h - 20, w - 36, 4);
    var l1 = String(np.text || ''), fs1 = l1.length > 7 ? 30 : (l1.length > 5 ? 34 : 38);
    ctx.fillStyle = empty ? '#8A8272' : '#4A3320';
    ctx.font = '800 ' + fs1 + "px 'Jalnan','Jua',sans-serif";
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(l1, w / 2, 42);
    var l2 = String(np.sub || ''), fs2 = l2.length > 12 ? 17 : 20;
    ctx.fillStyle = empty ? '#A39B8B' : '#8A5A32';
    ctx.font = '700 ' + fs2 + "px 'Jalnan','Jua',sans-serif";
    ctx.fillText(l2, w / 2, 76);
    if (plot._tex) plot._tex.needsUpdate = true;
    return true;
  } catch (e) { return false; }
}
function refreshPlotNameplate(plot) {
  var np = plot.nameplate;
  var b = plot._board;
  if (b) {
    b.userData.line1 = np.text; b.userData.line2 = np.sub; b.userData.kind = np.kind;
    b.userData.occupied = !!np.occupied;
  }
  if (plot._canvas && plot._ctx) drawNameplate(plot);
  if (plot._emblemIdx != null && state.emblemMesh && state.emblemMesh.setColorAt) {
    try {
      var T = root.THREE, col = (state.emblemColor || (state.emblemColor = new T.Color()));
      col.setHex(plot.emblemColor); srgbLinear(col);
      state.emblemMesh.setColorAt(plot._emblemIdx, col);
      if (state.emblemMesh.instanceColor) state.emblemMesh.instanceColor.needsUpdate = true;
    } catch (e) {}
  }
}

/* ================================================================ 4) 장애물 수집 · 배치 판정 */
var obstacles = [];       /* 기존 월드 + 정적 앵커 (배치 제외 대상) */
var placed = [];          /* 이번 빌드에서 우리가 놓은 프롯풋 {x,z,r,zone,kind} */
var batchItems = null;    /* batchName -> item[] */
var zoneCounts = null;
var campfirePos = null;

function collectObstacles() {
  var out = [], i;
  function push(x, z, r, kind) { if (isFinite(x) && isFinite(z) && r > 0) out.push({ x: x, z: z, r: r, kind: kind || 'obs' }); }
  for (i = 0; i < ANCHORS.length; i++) push(ANCHORS[i].x, ANCHORS[i].z, ANCHORS[i].r, 'anchor:' + ANCHORS[i].id);
  for (i = 0; i < EXTRA_ANCHORS.length; i++) push(EXTRA_ANCHORS[i].x, EXTRA_ANCHORS[i].z, EXTRA_ANCHORS[i].r, 'anchor:' + EXTRA_ANCHORS[i].id);
  /* 몬스터 캠프 — wildV93 이 이미 있으면 실제 좌표, 아니면 CAMP_DEFS */
  var camps = null;
  try { if (D.W && D.W.wildV93 && D.W.wildV93.camps && D.W.wildV93.camps.length) camps = D.W.wildV93.camps; } catch (e) {}
  if (camps) { for (i = 0; i < camps.length; i++) push(camps[i].x, camps[i].z, camps[i].boss ? 6.0 : 5.0, 'camp'); }
  else { for (i = 0; i < CAMP_DEFS.length; i++) push(CAMP_DEFS[i].x, CAMP_DEFS[i].z, CAMP_DEFS[i].boss ? 6.0 : 5.0, 'camp'); }
  for (i = 0; i < WILD_SPOTS.length; i++) push(WILD_SPOTS[i][0], WILD_SPOTS[i][1], 2.8, 'wild');
  /* petland-world.js 실시간 장애물 읽기 (기존 씬 무수정 · 읽기 전용) */
  try {
    var f = D.W && D.W.field;
    if (f) {
      var k, q;
      if (f.solids) for (k = 0; k < f.solids.length; k++) { q = f.solids[k]; if (q) push(q.x, q.z, (q.r || 0.4) + 0.25, 'solid'); }
      if (f.booths) for (k = 0; k < f.booths.length; k++) { q = f.booths[k]; if (q) push(q.x, q.z, q.colR || 1.6, 'booth'); }
      if (f.rocks) for (k = 0; k < f.rocks.length; k++) { q = f.rocks[k]; if (q && q.alive !== false) push(q.x, q.z, (q.r || 0.5) + 0.2, 'rock'); }
      if (f.treeCols) for (k = 0; k < f.treeCols.length; k++) { q = f.treeCols[k]; if (q) push(q.x, q.z, q.r || 0.5, 'tree'); }
      if (f.occluders) for (k = 0; k < f.occluders.length; k++) { q = f.occluders[k]; if (q && typeof q.x === 'number' && typeof q.z === 'number') push(q.x, q.z, q.r || 0.8, 'occ'); }
      if (f.v58Props) for (k = 0; k < f.v58Props.length; k++) { q = f.v58Props[k]; if (q) push(q[0], q[1], q[2] || 1.5, 'v58'); }
    }
  } catch (e) {}
  return out;
}
function freeSpot(x, z, rad, tall) {
  var r2 = x * x + z * z;
  var rMax = BAND_MAX - rad - 0.35;   /* 프롯풋 바깥 모서리까지 46m 안 */
  if (r2 < BAND_MIN * BAND_MIN || r2 > rMax * rMax) return false;
  if (tall && inCorridor(x, z)) return false;
  for (var ec = 0; ec < ENTRANCE_CLEAR.length; ec++) {
    var ecx = x - ENTRANCE_CLEAR[ec].x, ecz = z - ENTRANCE_CLEAR[ec].z;
    if (ecx * ecx + ecz * ecz < ENTRANCE_CLEAR[ec].r * ENTRANCE_CLEAR[ec].r) return false;
  }
  if (distToRoads(x, z) < ROAD_CLEAR + rad) return false;
  var i, dx, dz, rr;
  for (i = 0; i < obstacles.length; i++) {
    var o = obstacles[i]; dx = x - o.x; dz = z - o.z; rr = o.r + rad;
    if (dx * dx + dz * dz < rr * rr) return false;
  }
  for (i = 0; i < placed.length; i++) {
    var p = placed[i]; dx = x - p.x; dz = z - p.z; rr = p.r + rad;
    if (dx * dx + dz * dz < rr * rr) return false;
  }
  return true;
}
function reserve(x, z, r, zone, kind) {
  placed.push({ x: +x.toFixed(2), z: +z.toFixed(2), r: +r.toFixed(2), zone: zone, kind: kind });
}
function add(batch, zone, kind, x, y, z, opt) {
  opt = opt || {};
  batchItems[batch].push({
    x: x, y: y, z: z,
    rx: opt.rx || 0, ry: opt.ry || 0, rz: opt.rz || 0,
    sx: opt.sx == null ? 1 : opt.sx, sy: opt.sy == null ? 1 : opt.sy, sz: opt.sz == null ? 1 : opt.sz,
    color: opt.color == null ? 0xffffff : opt.color, zone: zone, kind: kind
  });
  zoneCounts[zone] = (zoneCounts[zone] || 0) + 1;
}
function scatter(zone, kind, n, rad, sampler, tall, place, resMul) {
  var made = 0, tries = 0, maxTries = Math.max(90, n * 70);
  while (made < n && tries < maxTries) {
    tries++;
    var pt = sampler(R);
    if (!pt || !freeSpot(pt.x, pt.z, rad, tall)) continue;
    if (place) place(pt.x, pt.z, made);
    reserve(pt.x, pt.z, rad * (resMul == null ? 1 : resMul), zone, kind);
    made++;
  }
  return made;
}
function findSpot(sampler, rad, tall, tries) {
  for (var t = 0; t < (tries || 100); t++) {
    var pt = sampler(R);
    if (pt && freeSpot(pt.x, pt.z, rad, tall)) return pt;
  }
  return null;
}
function sampleGlobalRing(rMin, rMax) {
  return function (rng) {
    var a = rng() * TAU;
    var rr = Math.sqrt(rMin * rMin + rng() * (rMax * rMax - rMin * rMin));
    return { x: Math.cos(a) * rr, z: Math.sin(a) * rr };
  };
}
function sampleAround(cx, cz, rhoMin, rhoMax) {
  return function (rng) {
    var a = rng() * TAU;
    var rho = Math.sqrt(rhoMin * rhoMin + rng() * (rhoMax * rhoMax - rhoMin * rhoMin));
    return { x: cx + Math.cos(a) * rho, z: cz + Math.sin(a) * rho };
  };
}
/* v170(#44506): 울타리 가장자리 전용 고리 샘플러 — 대문 6곳 시야 회랑(±gatePad°)은 비워 통행·조망을 막지 않는다 */
function sampleRimRing(rMin, rMax, gatePad) {
  return function (rng) {
    for (var t = 0; t < 8; t++) {
      var a = rng() * TAU;
      var rr = Math.sqrt(rMin * rMin + rng() * (rMax * rMax - rMin * rMin));
      var deg = ((a * 180 / Math.PI) % 360 + 360) % 360;
      if (gatePad > 0) {
        var hitGate = false;
        for (var gi = 0; gi < OUTER_GATE_DEG.length; gi++) if (angDistDeg(deg, OUTER_GATE_DEG[gi]) < OUTER_GATE_HALF + gatePad) { hitGate = true; break; }
        if (hitGate) continue;
      }
      return { x: Math.cos(a) * rr, z: Math.sin(a) * rr };
    }
    return null;
  };
}
/* v170(#44508): 원형으로 늘어선 유효 기둥(flags) → 연속 원호 스팬 [a0, a1](도). degs 는 0~360 오름차순.
   시작을 '빈 칸' 뒤로 잡아 360° 를 넘는 스팬은 a1 > 360 으로 표현한다(충돌 판정에서 wrap 처리). */
function circleSpansFromFlags(flags, degs) {
  var n = flags.length, spans = [], i;
  if (!n) return spans;
  var firstGap = -1;
  for (i = 0; i < n; i++) if (!flags[i]) { firstGap = i; break; }
  if (firstGap < 0) return [[degs[0], degs[n - 1]]];
  var cur = null;
  for (var k = 1; k <= n; k++) {
    var idx = (firstGap + k) % n;
    var d = degs[idx] + ((firstGap + k) >= n ? 360 : 0);
    if (flags[idx]) { if (!cur) cur = [d, d]; else cur[1] = d; }
    else if (cur) { if (cur[1] > cur[0] + 0.01) spans.push([+cur[0].toFixed(2), +cur[1].toFixed(2)]); cur = null; }
  }
  if (cur && cur[1] > cur[0] + 0.01) spans.push([+cur[0].toFixed(2), +cur[1].toFixed(2)]);
  return spans;
}
/* v170(#44508): 원호 스팬에서 통로(문·길) 각도 구간을 잘라낸다 — 잘린 자리는 캐릭터가 지나갈 수 있다 */
function subtractSpanCuts(spans, cuts) {
  var i, j, k, sh;
  for (var ci = 0; ci < cuts.length; ci++) {
    var o = cuts[ci].o, h = cuts[ci].h, next = [];
    for (i = 0; i < spans.length; i++) {
      var segs = [[spans[i][0], spans[i][1]]];
      for (sh = -360; sh <= 360; sh += 360) {
        var lo = o + sh - h, hi = o + sh + h, tmp = [];
        for (j = 0; j < segs.length; j++) {
          var a = segs[j][0], b = segs[j][1];
          if (hi <= a || lo >= b) { tmp.push([a, b]); continue; }
          if (lo > a) tmp.push([a, Math.min(lo, b)]);
          if (hi < b) tmp.push([Math.max(hi, a), b]);
        }
        segs = tmp;
      }
      for (k = 0; k < segs.length; k++) if (segs[k][1] - segs[k][0] > 0.25) next.push([+segs[k][0].toFixed(2), +segs[k][1].toFixed(2)]);
    }
    spans = next;
  }
  return spans;
}
/* v170(#44541): 울타리 높이(h) — 점프(jumpY > 0.35) 중 height ≤ 1.1m 인 낮은 울타리는 뛰어넘을 수 있다(외곽 1.32m 는 불가) */
var FENCE_H = { plotFence: 0.92, flowerFence: 0.92, outerFence: 1.32 };
function pushFenceArc(kind, cx, cz, r, spans, h) {
  if (!spans || !spans.length) return;
  var hh = (h != null) ? h : (FENCE_H[kind] != null ? FENCE_H[kind] : 0.92);
  state.fenceArcs.push({ tag: 'v170', kind: kind, x: +cx.toFixed(2), z: +cz.toFixed(2), r: r, half: FENCE_HALF, h: hh, spans: spans });
}

/* ================================================================ 5) 집 터 해석 (실제 장애물 피해 살짝 비켜서기) */
function _plotClearAt(cx, cz, pclr, already) {
  var r2 = cx * cx + cz * cz;
  if (r2 < 20 * 20 || r2 > PLOT_CENTER_MAX * PLOT_CENTER_MAX) return null;
  if (inCorridor(cx, cz)) return null;
  if (distToRoads(cx, cz) < ROAD_CLEAR + pclr) return null;
  var minClear = 1e9;
  for (var o = 0; o < obstacles.length; o++) {
    var ob = obstacles[o]; var d = Math.hypot(cx - ob.x, cz - ob.z) - ob.r - pclr;
    if (d < minClear) minClear = d;
  }
  if (minClear < 0) return null;
  for (var q = 0; q < already.length; q++) if (Math.hypot(cx - already[q].x, cz - already[q].z) < 12) return null;
  return minClear;
}
function resolvePlot(p, already) {
  var cands = [[0, 0]], ring, k, a;
  for (ring = 1; ring <= 4; ring++) {
    for (k = 0; k < 8; k++) { a = k / 8 * TAU + ring * 0.39; cands.push([Math.cos(a) * ring * 1.8, Math.sin(a) * ring * 1.8]); }
  }
  var passes = [PLOT_CLEAR, PLOT_CLEAR * 0.75, 2.2];
  for (var pi = 0; pi < passes.length; pi++) {
    var pclr = passes[pi], best = null;
    for (var i = 0; i < cands.length; i++) {
      var cx = p._px + cands[i][0], cz = p._pz + cands[i][1];
      var mc = _plotClearAt(cx, cz, pclr, already);
      if (mc == null) continue;
      if (i === 0) { best = { x: cx, z: cz, clear: mc, nudged: false }; break; }   /* 기본 자리 우선 */
      if (!best || mc > best.clear) best = { x: cx, z: cz, clear: mc, nudged: true };
    }
    if (best) {
      p.x = +best.x.toFixed(2); p.z = +best.z.toFixed(2); p.nudged = !!best.nudged; p.clearance = +best.clear.toFixed(2);
      computePlotFrame(p);
      return;
    }
  }
  /* 최후 안전망 — 기본 자리 그대로 (실제 장애물이 완전히 막은 경우) */
  p.x = p._px; p.z = p._pz; p.nudged = false; p.clearance = -1;
  computePlotFrame(p);
}

/* ================================================================ 6) 구역별 생성기 */
var R = makeRng(SEED);      /* 현재 빌드의 결정적 난수기 */

function addBench(x, z, faceX, faceZ, zone) {
  var ry = Math.atan2(faceX - x, faceZ - z);
  add('box', zone, 'benchSeat', x, 0.46, z, { ry: ry, sx: 1.5, sy: 0.1, sz: 0.46, color: 0xB07A45 });
  var b = rotXZ(0, -0.21, ry);
  add('box', zone, 'benchBack', x + b[0], 0.82, z + b[1], { ry: ry, sx: 1.5, sy: 0.44, sz: 0.09, color: 0x9C6B3C });
  for (var s = -1; s <= 1; s += 2) {
    var l = rotXZ(0.62 * s, 0, ry);
    add('box', zone, 'benchLeg', x + l[0], 0.22, z + l[1], { ry: ry, sx: 0.1, sy: 0.44, sz: 0.4, color: 0x7A5230 });
  }
  add('box', zone, 'benchArm', x, 0.66, z, { ry: ry, sx: 1.56, sy: 0.06, sz: 0.52, color: 0x8C5F34 });
}
function addCampfire(x, z, zone) {
  var cols = [0x9AA0A8, 0xB5AD99, 0x8C9299, 0xC7C0AE], i;
  for (i = 0; i < 8; i++) {
    var a = i / 8 * TAU + 0.2;
    add('dodeca', zone, 'fireStone', x + Math.cos(a) * 0.66, 0.1, z + Math.sin(a) * 0.66, { ry: a * 1.7, sx: 0.19, sy: 0.15, sz: 0.17, color: cols[i % 4] });
  }
  for (i = 0; i < 3; i++) {
    var a2 = i / 3 * TAU + 0.5;
    add('cyl', zone, 'fireLog', x + Math.cos(a2) * 0.2, 0.16, z + Math.sin(a2) * 0.2, { rx: Math.PI / 2 - 0.32, ry: Math.PI / 2 - a2, sx: 0.17, sy: 0.94, sz: 0.17, color: i % 2 ? 0x7A4A2A : 0x8C5F34 });
  }
  campfirePos = { x: x, z: z };
  zoneCounts[zone] = (zoneCounts[zone] || 0) + 3;   /* 불꽃 3개(개별 메쉬) 포함 */
}

function buildPlot(p, low) {
  var zone = 'hill';
  var yaw = p.yaw;
  function W(lx, lz) { var o = rotXZ(lx, lz, yaw); return [p.x + o[0], p.z + o[1]]; }
  var w0 = W(0, 0);
  /* 마당 흙 패드 (낮은 원기둥 3D) */
  add('cyl', zone, 'yard', w0[0], 0.04, w0[1], { sx: 6.2, sy: 0.08, sz: 6.2, ry: yaw, color: p.yard });
  /* 주춧돌 · 벽체 */
  add('box', zone, 'plinth', w0[0], 0.12, w0[1], { ry: yaw, sx: 3.0, sy: 0.24, sz: 2.7, color: 0xB9AE97 });
  add('box', zone, 'wall', w0[0], 1.19, w0[1], { ry: yaw, sx: 2.7, sy: 1.9, sz: 2.3, color: p.wall });
  /* 지붕 — 4각뿔 (지붕색 베리에이션) */
  add('cone4', zone, 'roof', w0[0], 2.81, w0[1], { ry: yaw + Math.PI / 4, sx: 2.06, sy: 1.4, sz: 2.06, color: p.roof });
  /* 굴뚝 */
  var ch = W(0.78, -0.55);
  add('box', zone, 'chimney', ch[0], 2.95, ch[1], { ry: yaw, sx: 0.34, sy: 0.9, sz: 0.34, color: 0x9C8F7A });
  var chTop = W(0.78, -0.55);
  add('box', zone, 'chimneyCap', chTop[0], 3.43, chTop[1], { ry: yaw, sx: 0.44, sy: 0.08, sz: 0.44, color: 0x8A7E6A });
  /* 문 · 손잡이 · 창문 2개 · 문 앞 디딤돌 */
  var dp = W(0, 1.17);
  add('box', zone, 'door', dp[0], 0.78, dp[1], { ry: yaw, sx: 0.64, sy: 1.08, sz: 0.09, color: p.doorColor });
  var kn = W(0.2, 1.23);
  add('ico', zone, 'doorknob', kn[0], 0.78, kn[1], { sx: 0.055, sy: 0.055, sz: 0.055, color: 0xFFD45E });
  var wl = W(-0.86, 1.16), wr = W(0.86, 1.16);
  add('box', zone, 'window', wl[0], 1.45, wl[1], { ry: yaw, sx: 0.44, sy: 0.44, sz: 0.07, color: 0xFFE08A });
  add('box', zone, 'window', wr[0], 1.45, wr[1], { ry: yaw, sx: 0.44, sy: 0.44, sz: 0.07, color: 0xFFE08A });
  var sp = W(0, 1.42);
  add('box', zone, 'step', sp[0], 0.06, sp[1], { ry: yaw, sx: 0.95, sy: 0.12, sz: 0.5, color: 0xC8BCA0 });
  add('box', zone, 'doorCanopy', dp[0], 1.9, dp[1], { ry: yaw, sx: 1.0, sy: 0.09, sz: 0.34, color: p.roof });
  /* 문패 기둥 + 보석(대표 펫 색) + 간판(개별 메쉬, build 에서 생성) */
  var npp = W(1.12, 1.42);
  add('cyl', zone, 'platePost', npp[0], 0.62, npp[1], { sx: 0.12, sy: 1.24, sz: 0.12, color: 0x8C5F34 });
  p._emblemIdx = batchItems.octa.length;
  add('octa', zone, 'emblem', npp[0], 1.78, npp[1], { ry: yaw, sx: 0.11, sy: 0.16, sz: 0.11, color: p.emblemColor });
  p._boardPos = { x: npp[0], y: 1.45, z: npp[1], ry: yaw };
  /* 문 옆 등불 */
  var lp = W(-1.22, 1.42);
  add('cyl', zone, 'lampPost', lp[0], 0.5, lp[1], { sx: 0.09, sy: 1.0, sz: 0.09, color: 0x4A5260 });
  add('lamp', zone, 'lampBulb', lp[0], 1.08, lp[1], { sx: 0.15, sy: 0.19, sz: 0.15, color: 0xFFF0C4 });
  /* 울타리 정원 — 앞문(90°) 쪽을 비워 출입구, 기둥 사이(짧은 간격)만 가로대로 연결 */
  var fenceAngles = low ? [0, 180, 225, 270, 315] : [0, 30, 60, 120, 150, 180, 210, 240, 270, 300, 330];
  var prev = null, railSegs = [];   /* v170(#44541): 실제로 놓인 가로대 구간(로컬 각도)만 충돌 원호로 만든다 */
  for (var fi = 0; fi < fenceAngles.length; fi++) {
    var fa = fenceAngles[fi] * D2R;
    var fp = W(Math.cos(fa) * 3.0, Math.sin(fa) * 3.0);
    if (!freeSpot(fp[0], fp[1], 0.22, false)) { prev = null; continue; }
    add('box', zone, 'fencePost', fp[0], 0.46, fp[1], { ry: yaw - fa, sx: 0.14, sy: 0.92, sz: 0.14, color: fi % 2 ? 0xA9743F : 0x9C6B3C });
    reserve(fp[0], fp[1], 0.18, zone, 'plotFence');
    if (prev) {
      var dx = fp[0] - prev.x, dz = fp[1] - prev.z, len = Math.hypot(dx, dz);
      if (len > 0.3 && len < 2.45) {
        var mx = (fp[0] + prev.x) / 2, mz = (fp[1] + prev.z) / 2, ry2 = Math.atan2(-dz, dx);
        if (freeSpot(mx, mz, 0.16, false)) {
          add('box', zone, 'fenceRail', mx, 0.72, mz, { ry: ry2, sx: len, sy: 0.07, sz: 0.06, color: 0xA9743F });
          if (!low) add('box', zone, 'fenceRail', mx, 0.42, mz, { ry: ry2, sx: len, sy: 0.06, sz: 0.055, color: 0x9C6B3C });
          railSegs.push([prev.deg, fenceAngles[fi]]);
        }
      }
    }
    prev = { x: fp[0], z: fp[1], deg: fenceAngles[fi] };
  }
  /* v170(#44508): 정원 울타리(반지름 3.0m) 슬라이딩 충돌. v170(#44541): 이제 "기둥+가로대가 실제로 선 구간" 만 막는다 —
     freeSpot 실패로 기둥/가로대가 빠진 자리는 충돌 원호도 없다(보이지 않는 벽 0). 문 방향 큰 틈(60°→120° · len 3.0 > 2.45)은 자동으로 열린다 */
  { var fSpans = [], yawDeg = (yaw * 180 / Math.PI);
    for (var rs2 = 0; rs2 < railSegs.length; rs2++) {
      var a0d = railSegs[rs2][0], a1d = railSegs[rs2][1];
      var w0 = (((a0d - yawDeg) % 360) + 360) % 360;
      fSpans.push([+w0.toFixed(2), +(w0 + (a1d - a0d)).toFixed(2)]);
    }
    pushFenceArc('plotFence', p.x, p.z, 3.0, fSpans, FENCE_H.plotFence);
  }
  /* 울타리 기둥 사이 여유 각도(중간점) — 출입구 쪽은 제외 */
  var sortedF = fenceAngles.slice().sort(function (a, b) { return a - b; });
  var gaps = [];
  for (var gi = 0; gi < sortedF.length; gi++) {
    var a0 = sortedF[gi], a1 = (gi + 1 < sortedF.length) ? sortedF[gi + 1] : sortedF[0] + 360;
    if (a1 - a0 > 45) continue;                 /* 앞문 출입구 큰 틈 */
    var midA = ((a0 + a1) / 2) % 360;
    if (midA > 55 && midA < 125) continue;
    gaps.push(midA);
  }
  function nearestGap(target, used) {
    var bi = -1, bd = 1e9;
    for (var k = 0; k < gaps.length; k++) {
      if (used && used[k]) continue;
      var df = Math.abs(gaps[k] - target); if (df > 180) df = 360 - df;
      if (df < bd) { bd = df; bi = k; }
    }
    if (bi < 0) return null;
    if (used) used[bi] = true;
    return gaps[bi];
  }
  /* 정원 꽃 — 기둥 사이 4곳 (저사양 2곳) */
  var gTargets = low ? [45, 135] : [45, 135, 225, 315], gUsed = {};
  for (var gf = 0; gf < gTargets.length; gf++) {
    var ga = nearestGap(gTargets[gf], gUsed); if (ga == null) continue;
    var gaR = ga * D2R;
    var gp = W(Math.cos(gaR) * 2.6, Math.sin(gaR) * 2.6);
    if (!freeSpot(gp[0], gp[1], 0.3, false)) continue;
    add('ico', zone, 'gardenFlower', gp[0], 0.3, gp[1], { sx: 0.15, sy: 0.14, sz: 0.15, color: p.accent });
    var fo = rotXZ(0.2, 0.12, yaw);
    add('ico', zone, 'gardenFlower', gp[0] + fo[0], 0.24, gp[1] + fo[1], { sx: 0.11, sy: 0.1, sz: 0.11, color: BLOSSOM_COLS[(p.index + gf) % BLOSSOM_COLS.length] });
    add('cyl', zone, 'flowerStem', gp[0], 0.14, gp[1], { sx: 0.05, sy: 0.28, sz: 0.05, color: 0x4C9440 });
  }
  /* 정원 관목 — 좌우 기둥 사이 (저사양 1곳) */
  var bTargets = low ? [0] : [0, 180], bUsed = {};
  for (var gb = 0; gb < bTargets.length; gb++) {
    var ba = nearestGap(bTargets[gb], bUsed); if (ba == null) continue;
    var baR = ba * D2R;
    var bp = W(Math.cos(baR) * 2.4, Math.sin(baR) * 2.4);
    if (!freeSpot(bp[0], bp[1], 0.45, false)) continue;
    add('ico', zone, 'gardenBush', bp[0], 0.3, bp[1], { ry: p.index + gb, sx: 0.62, sy: 0.4, sz: 0.56, color: [0x3B8A4A, 0x459650][(p.index + gb) % 2] });
  }
  /* 문 앞 정원 디딤돌 (저사양 1곳) */
  var stCount = low ? 1 : 2;
  for (var gs = 0; gs < stCount; gs++) {
    var ss = [[0.12, 2.05], [-0.12, 2.8]];
    var stp = W(ss[gs][0], ss[gs][1]);
    if (!freeSpot(stp[0], stp[1], 0.35, false)) continue;
    /* v171(44579): 마당(상면 0.080)과 같은 높이(y 0.035 → 상면 0.070)로 겹쳐 깜빡이던 정원 디딤돌 — 상면을 마당 위 0.02+ 로 올리고 두 개 높이를 0.012 엇갈어 겹침 0 */
    add('cyl', zone, 'gardenStone', stp[0], 0.068 + gs * 0.012, stp[1], { ry: yaw + gs, sx: 0.85, sy: 0.07, sz: 0.76, color: 0xCFC6B2 });
  }
  reserve(p.x, p.z, 3.15, zone, 'house');
}

function genPond(low) {
  var zone = 'pond';
  var P = { x: ANCHORS[3].x, z: ANCHORS[3].z };
  try { var f = D.W && D.W.field; if (f && f.POND) { P.x = _num(f.POND.x, P.x); P.z = _num(f.POND.z, P.z); } } catch (e) {}
  var cap = function (n) { return low ? Math.max(1, Math.ceil(n / 2)) : n; };
  /* 나무 부두 확장 — 부두가 닿는 연못 기슭에서 육지 바깥으로 이어지는 판자 산책로 + 난간 + 끝 등불 */
  var dock = { x1: -23.4, z1: 25.8, x2: -29.3, z2: 25.0 };
  try { var f2 = D.W && D.W.field; if (f2 && f2.DOCK) dock = f2.DOCK; } catch (e) {}
  var maxPlanks = low ? 4 : 6, rho0 = 8.45, lastRho = 0, dockExt = 0;
  /* 부두 쪽(동쪽 0°)부터 시작해 장애물이 없는 방향을 골라 연못 기슭 → 육지로 판자 산책로를 놓는다 */
  var tryAngles = [0, -10, 10, -20, 20, -30, -40, -50, -60, -70, -80, -90, -100, -110, -120, -130, 30, 40, 50, 60, 70, 80, 90, 110, 130, 150, 180, 210];
  var bestDir = null, bestN = 0;
  for (var ta = 0; ta < tryAngles.length; ta++) {
    var dRad = tryAngles[ta] * D2R, tx = Math.cos(dRad), tz = Math.sin(dRad), cnt = 0;
    for (var i2 = 0; i2 < maxPlanks; i2++) {
      var rhoT = rho0 + i2 * 0.86;
      if (!freeSpot(P.x + tx * rhoT, P.z + tz * rhoT, 0.55, false)) break;
      cnt++;
    }
    if (cnt > bestN) { bestN = cnt; bestDir = { x: tx, z: tz }; }
    if (cnt === maxPlanks) break;
  }
  if (bestDir && bestN > 0) {
    var ux = bestDir.x, uz = bestDir.z, nx = -uz, nz = ux;
    var angY = Math.atan2(-uz, ux);
    for (var i = 0; i < bestN; i++) {
      var rho = rho0 + i * 0.86;
      var px = P.x + ux * rho, pz = P.z + uz * rho;
      add('box', zone, 'plank', px, 0.16, pz, { ry: angY, sx: 0.72, sy: 0.12, sz: 1.2, color: i % 2 ? 0x8C5F34 : 0xB07A45 });
      reserve(px, pz, 0.55, zone, 'plank');
      lastRho = rho; dockExt++;
    }
  }
  if (dockExt > 0) {
    var midRho = (rho0 + lastRho) / 2, rlen = (lastRho - rho0) + 0.72;
    var mx = P.x + ux * midRho, mz = P.z + uz * midRho;
    for (var s = -1; s <= 1; s += 2) {
      add('box', zone, 'dockRail', mx + nx * 0.52 * s, 0.84, mz + nz * 0.52 * s, { ry: angY, sx: rlen, sy: 0.07, sz: 0.09, color: 0x8A5A32 });
      var bx = P.x + ux * (lastRho + 0.5) + nx * 0.52 * s, bz = P.z + uz * (lastRho + 0.5) + nz * 0.52 * s;
      add('cyl', zone, 'dockPost', bx, 0.42, bz, { sx: 0.16, sy: 0.8, sz: 0.16, color: 0x8A5A32 });
      add('ico', zone, 'dockPostCap', bx, 0.86, bz, { sx: 0.1, sy: 0.1, sz: 0.1, color: 0xD9B072 });
    }
    /* 산책로 끝 등불 기둥 (1개) */
    var lx = P.x + ux * (lastRho + 0.5) - nx * 0.52, lz = P.z + uz * (lastRho + 0.5) - nz * 0.52;
    add('cyl', zone, 'lanternPole', lx, 0.95, lz, { sx: 0.12, sy: 1.9, sz: 0.12, color: 0x4A5260 });
    add('lamp', zone, 'lanternBulb', lx, 2.0, lz, { sx: 0.17, sy: 0.22, sz: 0.17, color: 0xFFF0C4 });
    add('cone4', zone, 'lanternCap', lx, 2.24, lz, { ry: 0.78, sx: 0.24, sy: 0.16, sz: 0.24, color: 0x3B4350 });
  }
  /* 등불 기둥 4 */
  scatter(zone, 'lantern', cap(4), 0.55, sampleAround(P.x, P.z, 8.6, 13.0), true, function (x, z) {
    add('cyl', zone, 'lanternPole', x, 0.95, z, { sx: 0.12, sy: 1.9, sz: 0.12, color: 0x4A5260 });
    add('lamp', zone, 'lanternBulb', x, 2.0, z, { sx: 0.17, sy: 0.22, sz: 0.17, color: 0xFFF0C4 });
    add('cone4', zone, 'lanternCap', x, 2.24, z, { ry: 0.78, sx: 0.24, sy: 0.16, sz: 0.24, color: 0x3B4350 });
  }, 0.55);
  /* 피크닉 매트 + 바구니 + 접시 3 */
  scatter(zone, 'picnic', cap(3), 1.45, sampleAround(P.x, P.z, 8.8, 12.6), false, function (x, z, k) {
    var ry = R() * TAU;
    var matCols = [0xE76F6F, 0x5FB89A, 0xE5B84B, 0x7C9FE0];
    add('box', zone, 'mat', x, 0.055, z, { ry: ry, sx: 1.95, sy: 0.06, sz: 1.5, color: matCols[k % matCols.length] });
    add('box', zone, 'matStripe', x, 0.105, z, { ry: ry, sx: 1.95, sy: 0.02, sz: 0.34, color: 0xFFF6E4 });   /* v171(44579): 0.09 → 0.105 — 피크닉 매트(상면 0.085) 위 Δ0.03 */
    var b1 = rotXZ(0.55, -0.3, ry);
    add('box', zone, 'basket', x + b1[0], 0.24, z + b1[1], { ry: ry + 0.3, sx: 0.5, sy: 0.34, sz: 0.36, color: 0xB07A45 });
    add('box', zone, 'basketLid', x + b1[0], 0.44, z + b1[1], { ry: ry + 0.3, sx: 0.54, sy: 0.05, sz: 0.4, color: 0x8C5F34 });
    var p1 = rotXZ(-0.5, 0.28, ry), p2 = rotXZ(-0.05, 0.36, ry);
    add('cyl', zone, 'plate', x + p1[0], 0.11, z + p1[1], { sx: 0.42, sy: 0.035, sz: 0.42, color: 0xFFFBF2 });
    add('cyl', zone, 'plate', x + p2[0], 0.11, z + p2[1], { sx: 0.42, sy: 0.035, sz: 0.42, color: 0xFFFBF2 });
    add('ico', zone, 'food', x + p1[0], 0.17, z + p1[1], { sx: 0.11, sy: 0.09, sz: 0.11, color: 0xFF9A5C });
    add('ico', zone, 'food', x + p2[0], 0.17, z + p2[1], { sx: 0.1, sy: 0.08, sz: 0.1, color: 0xFFD45E });
  }, 1);
  /* 벤치 — 연못을 바라보게 */
  scatter(zone, 'bench', cap(3), 0.95, sampleAround(P.x, P.z, 8.8, 12.6), true, function (x, z) { addBench(x, z, P.x, P.z, zone); }, 1);
  /* 캠프파이어 */
  var cf = findSpot(sampleAround(P.x, P.z, 8.4, 11.5), 1.05, false, 140);
  if (cf) { addCampfire(cf.x, cf.z, zone); reserve(cf.x, cf.z, 1.05, zone, 'campfire'); }
  /* 바위 군집 */
  scatter(zone, 'boulder', cap(10), 0.85, sampleAround(P.x, P.z, 8.0, 13.8), false, function (x, z, k) {
    var s = 0.42 + R() * 0.5, cols = [0x9AA3AD, 0x8E97A1, 0xA7B0B8, 0xB8B2A2];
    add('dodeca', zone, 'boulder', x, s * 0.45, z, { rx: (R() - 0.5) * 0.4, ry: R() * TAU, rz: (R() - 0.5) * 0.4, sx: s, sy: s * 0.78, sz: s, color: cols[k % 4] });
  }, 1);
  /* 물가 갈대 (부두 각도 6~64° 비움 · 충돌 없음) */
  var reedN = cap(22);
  for (var k = 0; k < reedN; k++) {
    var ra = (k / reedN) * TAU + 0.31;
    var deg = ((ra * 180 / Math.PI) % 360 + 360) % 360;
    if (deg > 6 && deg < 64) continue;
    var rho = 6.9 + (k % 3) * 0.13;
    var rx = P.x + Math.cos(ra) * rho, rz = P.z + Math.sin(ra) * rho;
    if (rx * rx + rz * rz > (BAND_MAX - 0.3) * (BAND_MAX - 0.3)) continue;
    var rs = 0.55 + ((k * 5) % 7) * 0.09;
    add('cone4', zone, 'reed', rx, rs * 0.5, rz, { ry: k * 1.7, sx: 0.075, sy: rs, sz: 0.075, color: [0x5AA84A, 0x6FBE56, 0x4C9440][k % 3] });
  }
}

function flowerSampler(rng) {
  var a = (96 + rng() * 192) * D2R;            /* 남(90°) → 서(180°) → 북(270°) → 북서 288° */
  var rr = Math.sqrt(18.6 * 18.6 + rng() * (23.5 * 23.5 - 18.6 * 18.6));
  return { x: Math.cos(a) * rr, z: Math.sin(a) * rr };
}
function genFlowerLane(low) {
  var zone = 'flower';
  var cap = function (n) { return low ? Math.max(1, Math.ceil(n / 2)) : n; };
  /* 돌길 징검다리 — 3개 클러스터 (카페 앞 · 상점가 뒤 · 남쪽) */
  var clusters = [
    { a0: 204, a1: 232, r0: 19.6, r1: 21.6, n: low ? 4 : 8 },
    { a0: 256, a1: 280, r0: 19.4, r1: 21.0, n: low ? 3 : 6 },
    { a0: 118, a1: 140, r0: 19.8, r1: 21.6, n: low ? 3 : 6 }
  ];
  for (var c = 0; c < clusters.length; c++) {
    var cl = clusters[c];
    for (var i = 0; i < cl.n; i++) {
      var u = cl.n > 1 ? i / (cl.n - 1) : 0.5;
      var adeg = cl.a0 + (cl.a1 - cl.a0) * u + Math.sin(i * 2.1 + c) * 1.2;
      var rad = cl.r0 + (cl.r1 - cl.r0) * u + Math.cos(i * 1.7 + c) * 0.6;
      var a = adeg * D2R;
      var px = Math.cos(a) * rad, pz = Math.sin(a) * rad;
      var ok = freeSpot(px, pz, 0.5, false);
      var ST_OFF = [[1.6, 0], [-1.6, 0], [0, 0.9], [0, -0.9], [1.6, 0.9], [-1.6, -0.9], [0, 1.8], [0, -1.8], [3.0, 0], [-3.0, 0], [1.6, -1.8], [-1.6, 1.8]];
      for (var t = 0; t < ST_OFF.length && !ok; t++) {
        var aa = (adeg + ST_OFF[t][0]) * D2R, rr = rad + ST_OFF[t][1];
        if (rr < BAND_MIN + 0.6 || rr > 23.6) continue;
        var qx = Math.cos(aa) * rr, qz = Math.sin(aa) * rr;
        if (freeSpot(qx, qz, 0.5, false)) { px = qx; pz = qz; ok = true; }
      }
      if (!ok) continue;
      var ss = 0.9 + ((i + c) % 3) * 0.14;
      add('cyl', zone, 'stepping', px, 0.035, pz, { ry: i * 1.3, sx: ss, sy: 0.07, sz: ss * 0.92, color: [0xCFC6B2, 0xBDB49E, 0xDCD4C0][(i + c) % 3] });
      reserve(px, pz, 0.5, zone, 'stepping');
    }
  }
  /* 화분 10 */
  scatter(zone, 'pot', cap(10), 0.5, flowerSampler, false, function (x, z, k) {
    var s = 0.9 + R() * 0.3;
    add('pot', zone, 'pot', x, 0.21 * s, z, { ry: R() * TAU, sx: s, sy: s, sz: s, color: [0xC96F4A, 0xB85C3C, 0xD98A5E, 0xA65B44][k % 4] });
    add('ico', zone, 'potLeaf', x, 0.5 * s, z, { sx: 0.27 * s, sy: 0.24 * s, sz: 0.27 * s, color: [0x4C9440, 0x5FA84A][k % 2] });
    for (var b = 0; b < 3; b++) {
      var ba = b / 3 * TAU + k;
      add('ico', zone, 'blossom', x + Math.cos(ba) * 0.16 * s, (0.66 + (b % 2) * 0.05) * s, z + Math.sin(ba) * 0.16 * s, { sx: 0.09, sy: 0.09, sz: 0.09, color: BLOSSOM_COLS[(k * 3 + b) % BLOSSOM_COLS.length] });
    }
  }, 1);
  /* 꽃밭 6 */
  scatter(zone, 'bed', cap(6), 1.15, flowerSampler, false, function (x, z, k) {
    var ang = Math.atan2(z, x), ry = ang + Math.PI / 2;
    add('box', zone, 'bed', x, 0.08, z, { ry: ry, sx: 1.6, sy: 0.16, sz: 0.72, color: 0x6E4B2E });
    for (var f = 0; f < 2; f++) {
      var lo = rotXZ(f ? 0.38 : -0.38, 0, ry);
      add('ico', zone, 'bedLeaf', x + lo[0], 0.26, z + lo[1], { sx: 0.3, sy: 0.22, sz: 0.28, color: [0x4C9440, 0x5FA84A][f] });
    }
    for (var b = 0; b < 6; b++) {
      var lx = (b % 3 - 1) * 0.48 + (k % 2 ? 0.06 : -0.06), lz = (b < 3 ? -0.17 : 0.17);
      var o = rotXZ(lx, lz, ry);
      add('ico', zone, 'blossom', x + o[0], 0.37, z + o[1], { sx: 0.095, sy: 0.09, sz: 0.095, color: BLOSSOM_COLS[(k + b) % BLOSSOM_COLS.length] });
    }
  }, 1);
  /* 아치형 가로등 5 */
  scatter(zone, 'archLamp', cap(5), 0.55, flowerSampler, true, function (x, z, k) {
    var ang = Math.atan2(z, x), ry = ang + Math.PI / 2;
    add('cyl', zone, 'lampPole', x, 1.25, z, { sx: 0.1, sy: 2.5, sz: 0.1, color: 0x4A5260 });
    add('torus', zone, 'lampArch', x, 2.5, z, { ry: ry, color: 0x4A5260 });
    var lp = rotXZ(-0.42, 0, ry);
    add('lamp', zone, 'lampLantern', x + lp[0], 2.34, z + lp[1], { sx: 0.15, sy: 0.19, sz: 0.15, color: 0xFFF0C4 });
  }, 1);
  /* 목재 울타리 — 꽃길 바깥 둘레(22.8m) 두 구간 */
  var stretches = [[236, 284, low ? 5.0 : 2.5], [100, 142, low ? 5.0 : 2.5]];
  var flDegs = [], flFlags = [], flRail = [];   /* v170(#44541): 실제로 가로대가 놓인 구간만 충돌 원호로 만든다(저사양 5° 스텝처럼 가로대 없이 기둥만 선 자리의 보이지 않는 벽 0) */
  for (var si = 0; si < stretches.length; si++) {
    var st = stretches[si], prev = null;
    var sDegs = [], sFlags = [], sRail = [];
    for (var ad = st[0]; ad <= st[1] + 0.01; ad += st[2]) {
      var a3 = ad * D2R, fr = 22.8;
      var fx = Math.cos(a3) * fr, fz = Math.sin(a3) * fr;
      var faOk = freeSpot(fx, fz, 0.2, false);
      sDegs.push(ad); sFlags.push(faOk);
      if (!faOk) { prev = null; continue; }
      add('box', zone, 'fencePost', fx, 0.46, fz, { ry: a3, sx: 0.14, sy: 0.92, sz: 0.14, color: (si + Math.round(ad)) % 2 ? 0xA9743F : 0x9C6B3C });
      reserve(fx, fz, 0.18, zone, 'fencePost');
      if (prev) {
        var dx = fx - prev.x, dz = fz - prev.z, len = Math.hypot(dx, dz);
        if (len > 0.3 && len < 2.35) {
          var mx = (fx + prev.x) / 2, mz = (fz + prev.z) / 2, ry2 = Math.atan2(-dz, dx);
          add('box', zone, 'fenceRail', mx, 0.72, mz, { ry: ry2, sx: len, sy: 0.07, sz: 0.06, color: 0xA9743F });
          if (!low) add('box', zone, 'fenceRail', mx, 0.4, mz, { ry: ry2, sx: len, sy: 0.06, sz: 0.055, color: 0x9C6B3C });
          sRail.push([prev.deg, ad]);
        }
      }
      prev = { x: fx, z: fz, deg: ad };
    }
    flDegs.push(sDegs); flFlags.push(sFlags); flRail.push(sRail);
  }
  /* v170(#44508): 꽃길 목재 울타리(22.8m) 충돌 — 실제로 선 기둥 사이만 막고, 길·대문·집 출입구가 지나는 각도는 연다 */
  var flCuts = [{ o: 270, h: 4.5 }];                 /* 북쪽 대문(270°) 보도블록 길 */
  for (var fpi = 0; fpi < plots.length; fpi++) {
    var pg = plots[fpi].gate, pdeg = ((Math.atan2(pg.z, pg.x) * 180 / Math.PI) % 360 + 360) % 360;
    flCuts.push({ o: pdeg, h: 4.2 });
  }
  for (var rdi = 0; rdi < ROADS.length; rdi++) {
    var rpl = ROADS[rdi];
    for (var rsi = 0; rsi < rpl.length - 1; rsi++) {
      var x1 = rpl[rsi][0], z1 = rpl[rsi][1], x2 = rpl[rsi + 1][0], z2 = rpl[rsi + 1][1];
      var rdx = x2 - x1, rdz = z2 - z1, ra = rdx * rdx + rdz * rdz, rb = 2 * (x1 * rdx + z1 * rdz), rc = x1 * x1 + z1 * z1 - 22.8 * 22.8;
      var rdisc = rb * rb - 4 * ra * rc;
      if (ra < 1e-9 || rdisc < 0) continue;
      var rts = [(-rb - Math.sqrt(rdisc)) / (2 * ra), (-rb + Math.sqrt(rdisc)) / (2 * ra)];
      for (var rti = 0; rti < 2; rti++) {
        if (rts[rti] < 0 || rts[rti] > 1) continue;
        var cxp = x1 + rdx * rts[rti], czp = z1 + rdz * rts[rti];
        flCuts.push({ o: ((Math.atan2(czp, cxp) * 180 / Math.PI) % 360 + 360) % 360, h: 4.6 });
      }
    }
  }
  for (var fsi = 0; fsi < flRail.length; fsi++) {
    var fsp = [];
    for (var rsi2 = 0; rsi2 < flRail[fsi].length; rsi2++) fsp.push([flRail[fsi][rsi2][0], flRail[fsi][rsi2][1]]);
    fsp = subtractSpanCuts(fsp, flCuts);
    pushFenceArc('flowerFence', 0, 0, 22.8, fsp, FENCE_H.flowerFence);
  }
  /* 간판 3 */
  scatter(zone, 'sign', cap(3), 0.55, flowerSampler, true, function (x, z, k) {
    var ry = Math.atan2(x, z);
    add('cyl', zone, 'signPost', x, 0.78, z, { sx: 0.09, sy: 1.56, sz: 0.09, color: 0x8C5F34 });
    add('box', zone, 'signBoard', x, 1.5, z, { ry: ry, sx: 1.05, sy: 0.56, sz: 0.09, color: [0xE8A34C, 0x63C7F5, 0xFF8A7A][k % 3] });
    add('box', zone, 'signCap', x, 1.84, z, { ry: ry, sx: 1.18, sy: 0.07, sz: 0.16, color: 0x7A4A2A });
  }, 0.9);
  /* 꽃길 벤치 2 — 광장 쪽을 바라보게 */
  scatter(zone, 'bench', cap(2), 0.95, flowerSampler, true, function (x, z) { addBench(x, z, 0, 0, zone); }, 1);
}

function genBorder(low) {
  var zone = 'border';
  var cap = function (n) { return low ? Math.max(1, Math.ceil(n / 2)) : n; };
  /* 경계 실루엣 — 낮은 언덕 둔덕 */
  scatter(zone, 'hill', cap(5), 3.9, sampleGlobalRing(39, 45), true, function (x, z, k) {
    var s = 3.2 + ((k * 7) % 4) * 0.35;
    add('ico', zone, 'hill', x, 0.25, z, { ry: R() * TAU, sx: s, sy: 1.05 + (k % 3) * 0.2, sz: s * 0.92, color: [0x6FAE55, 0x7CBB5E, 0x63A04C][k % 3] });
  }, 1);
  /* 나무 군집 — 소나무 60% / 둥근 활엽수 40%
     v170(#44506): 마을 안 거대 나무 정리 — 울타리 가장자리 고리(43.8~46.2m)로만 배치하고 대문 6곳 시야 회랑은 비운다 */
  scatter(zone, 'tree', cap(34), 1.55, sampleRimRing(41.5, 46.4, 5.0), true, function (x, z, k) {
    var s = 0.85 + R() * 0.5, pine = (k % 5) < 3;
    add('cyl', zone, 'trunk', x, 0.85 * s, z, { sx: 0.42 * s, sy: 1.7 * s, sz: 0.42 * s, color: k % 2 ? 0x8B5E3C : 0x7E5434 });
    if (pine) add('pine', zone, 'pine', x, 0.55 * s, z, { ry: R() * TAU, sx: s * 1.08, sy: s * 1.05, sz: s * 1.08, color: [0x2E7A46, 0x35884E, 0x2A6E44, 0x3C9456][k % 4] });
    else add('ico', zone, 'roundTree', x, 2.15 * s, z, { ry: R() * TAU, sx: 1.22 * s, sy: 1.08 * s, sz: 1.22 * s, color: [0x4E9B45, 0x5AA84A, 0x469040, 0x66B356][k % 4] });
  }, 0.82);
  /* 바위 */
  scatter(zone, 'boulder', cap(18), 0.85, sampleGlobalRing(20, 45.3), false, function (x, z, k) {
    var s = 0.35 + R() * 0.62;
    add('dodeca', zone, 'boulder', x, s * 0.42, z, { rx: (R() - 0.5) * 0.5, ry: R() * TAU, rz: (R() - 0.5) * 0.5, sx: s, sy: s * 0.74, sz: s, color: [0x9AA3AD, 0x8E97A1, 0xA7B0B8, 0xB0AA9A][k % 4] });
  }, 1);
  /* 관목 — 빈 평야 메우기 */
  scatter(zone, 'bush', cap(44), 0.8, sampleGlobalRing(19, 45.4), false, function (x, z, k) {
    var s = 0.42 + R() * 0.4;
    add('ico', zone, 'bush', x, 0.28 * s, z, { ry: R() * TAU, sx: 1.25 * s, sy: 0.76 * s, sz: 1.15 * s, color: [0x2F7A3F, 0x3B8A4A, 0x357F44, 0x459650][k % 4] });
  }, 1);
  /* 들꽃 포기 — 색 포인트 */
  scatter(zone, 'wildflower', cap(30), 0.32, sampleGlobalRing(18.6, 45.3), false, function (x, z, k) {
    add('ico', zone, 'wildflower', x, 0.24, z, { sx: 0.11, sy: 0.1, sz: 0.11, color: BLOSSOM_COLS[k % BLOSSOM_COLS.length] });
    var a2 = k * 1.3;
    add('ico', zone, 'wildflower', x + Math.cos(a2) * 0.22, 0.2, z + Math.sin(a2) * 0.22, { sx: 0.085, sy: 0.08, sz: 0.085, color: BLOSSOM_COLS[(k + 2) % BLOSSOM_COLS.length] });
  }, 1);
}

/* ================================================================ 6b) v161 초대형 마을 외곽 — 울타리 47.2m · 대문 6 · 보도블록 · 꽃밭 · 가로등 */
function angDistDeg(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
function nearOuterGate(deg) { for (var i = 0; i < OUTER_GATE_DEG.length; i++) if (angDistDeg(deg, OUTER_GATE_DEG[i]) < OUTER_GATE_HALF) return i; return -1; }
function outerBlocked(x, z, rad) {
  var i, a;
  for (i = 0; i < ANCHORS.length; i++) { a = ANCHORS[i]; if (String(a.id).indexOf('camp-') === 0) continue; if (Math.hypot(x - a.x, z - a.z) < a.r + rad + 0.4) return true; }
  for (i = 0; i < EXTRA_ANCHORS.length; i++) { a = EXTRA_ANCHORS[i]; if (Math.hypot(x - a.x, z - a.z) < a.r + rad + 0.4) return true; }
  for (i = 0; i < plots.length; i++) { a = plots[i]; if (Math.hypot(x - a.x, z - a.z) < 3.25 + rad + 0.2) return true; }
  for (i = 0; i < WILD_SPOTS.length; i++) { if (Math.hypot(x - WILD_SPOTS[i][0], z - WILD_SPOTS[i][1]) < 2.8 + rad + 0.05) return true; }
  /* v161: 달빛 연못 + 부두 산책로(반지름 11m)는 남서쪽 호숫가 개구부 — 울타리·꽃밭이 물가를 가로지르지 않는다 */
  if (Math.hypot(x - SAFE_POND.x, z - SAFE_POND.z) < SAFE_POND.r + rad + 0.6) return true;
  return false;
}
function addOuterGatePillar(deg, zone, tall, colorCap) {
  var a = deg * D2R, px = Math.cos(a) * OUTER_FENCE_R, pz = Math.sin(a) * OUTER_FENCE_R;
  if (outerBlocked(px, pz, 0.4)) return false;
  var h = tall || 2.5, col = colorCap == null ? 0xFFD45E : colorCap;
  add('cyl', zone, 'vGatePillar', px, h * 0.5, pz, { sx: 0.34, sy: h, sz: 0.34, color: 0x8C5F34 });
  add('ico', zone, 'vGateTop', px, h + 0.16, pz, { sx: 0.24, sy: 0.26, sz: 0.24, color: col });
  add('lamp', zone, 'vGateLamp', px, h + 0.42, pz, { sx: 0.17, sy: 0.22, sz: 0.17, color: 0xFFF0C4 });
  reserve(px, pz, 0.4, zone, 'vGatePillar');
  return true;
}
function genVillageOuter(low) {
  var zone = 'border';
  var cap = function (n) { return low ? Math.max(1, Math.ceil(n / 2)) : n; };
  var i, a, px, pz, ad;
  /* ① 외곽 나무 울타리 — 반경 47.2m 원형. 대문 6곳과 큰 앵커(유적·던전·제재소) 자리는 자연 개구부로 비운다 */
  var stepDeg = low ? 5.4 : 2.7;
  var N = Math.round(360 / stepDeg);
  var step = 360 / N;
  var valid = [], degs = [];
  for (i = 0; i < N; i++) {
    ad = i * step; a = ad * D2R;
    px = Math.cos(a) * OUTER_FENCE_R; pz = Math.sin(a) * OUTER_FENCE_R;
    valid.push(nearOuterGate(ad) < 0 && !outerBlocked(px, pz, 0.22)); degs.push(ad);
  }
  /* v170(#44508): 외곽 나무 울타리(47.2m) 슬라이딩 충돌 원호 — 기둥·가로대가 실제로 선 구간만 막는다(대문 6곳·자연 개구부는 열림) */
  pushFenceArc('outerFence', 0, 0, OUTER_FENCE_R, circleSpansFromFlags(valid, degs), FENCE_H.outerFence);
  for (i = 0; i < N; i++) {
    if (!valid[i]) continue;
    ad = degs[i]; a = ad * D2R;
    px = Math.cos(a) * OUTER_FENCE_R; pz = Math.sin(a) * OUTER_FENCE_R;
    add('box', zone, 'vFencePost', px, 0.66, pz, { ry: -a, sx: 0.16, sy: 1.32, sz: 0.16, color: (i % 2) ? 0xA9743F : 0x9C6B3C });
    if (!low && i % 2 === 0) add('cone4', zone, 'vFenceCap', px, 1.4, pz, { ry: a + 0.78, sx: 0.13, sy: 0.17, sz: 0.13, color: 0x8C5F34 });
    reserve(px, pz, 0.22, zone, 'vFencePost');
    var j = (i + 1) % N;
    if (valid[j]) {
      var a2 = degs[j] * D2R, qx = Math.cos(a2) * OUTER_FENCE_R, qz = Math.sin(a2) * OUTER_FENCE_R;
      var dx = qx - px, dz = qz - pz, len = Math.hypot(dx, dz);
      if (len > 0.3 && len < 3.2) {
        var mx = (px + qx) / 2, mz = (pz + qz) / 2, ry2 = Math.atan2(-dz, dx);
        add('box', zone, 'vFenceRail', mx, 0.94, mz, { ry: ry2, sx: len, sy: 0.09, sz: 0.08, color: 0xA9743F });
        if (!low) add('box', zone, 'vFenceRail', mx, 0.48, mz, { ry: ry2, sx: len, sy: 0.08, sz: 0.07, color: 0x9C6B3C });
      }
    }
  }
  /* 자연 개구부 가장자리 경계 기둥 — 끊긴 자리 양쪽 끝에 큰 등불 기둥 */
  for (i = 0; i < N; i++) {
    var j2 = (i + 1) % N;
    if (valid[i] !== valid[j2]) {
      var edgeDeg = valid[i] ? degs[i] : degs[j2];
      var tryOff = [0, 1.0, -1.0, 2.0, -2.0];
      for (var e = 0; e < tryOff.length; e++) {
        var ed = edgeDeg + tryOff[e]; var ea = ed * D2R;
        var ex = Math.cos(ea) * OUTER_FENCE_R, ez = Math.sin(ea) * OUTER_FENCE_R;
        if (nearOuterGate(ed) >= 0) continue;
        if (outerBlocked(ex, ez, 0.3)) continue;
        add('cyl', zone, 'vEdgePillar', ex, 0.95, ez, { sx: 0.28, sy: 1.9, sz: 0.28, color: 0x7A5230 });
        add('ico', zone, 'vEdgeCap', ex, 2.02, ez, { sx: 0.2, sy: 0.22, sz: 0.2, color: 0xFFD45E });
        add('lamp', zone, 'vEdgeLamp', ex, 2.26, ez, { sx: 0.15, sy: 0.2, sz: 0.15, color: 0xFFF0C4 });
        reserve(ex, ez, 0.3, zone, 'vEdgePillar');
        break;
      }
    }
  }
  /* ② 대문 6곳 (v162 #68716·#68724 경계 보강) — 경계 기둥 + 상인방 + 딥틸 양면 현판
        + 상단 석재 아치(목재 코벨·금빛 쐐기돌) + 아치 좌우 따뜻한 등불 2 + 문턱 양옆 화로 등불 2
        + 문턱 밝은 돌길(안쪽) ↔ 진한 숲 흙·풀 경계 띠(바깥쪽) — 전부 기존 InstancedMesh 10콜 재사용 */
  var GB = GATE_BOUNDARY;
  for (var gi = 0; gi < OUTER_GATE_DEG.length; gi++) {
    var g = OUTER_GATE_DEG[gi];
    var off = OUTER_GATE_HALF + 0.55;
    addOuterGatePillar(g - off, zone, 2.5, 0xFFD45E);
    addOuterGatePillar(g + off, zone, 2.5, 0xFFD45E);
    var ga = g * D2R, gx = Math.cos(ga) * OUTER_FENCE_R, gz = Math.sin(ga) * OUTER_FENCE_R;
    var span = 2 * Math.sin(off * D2R) * OUTER_FENCE_R + 0.55;
    var gry = -(ga + Math.PI / 2);
    var tx = -Math.sin(ga), tz = Math.cos(ga);      /* 접선(+) 방향 — 대문 폭 방향 */
    var rx = Math.cos(ga), rz = Math.sin(ga);      /* 바깥(+radial) 방향 */
    var halfSpan = Math.sin(off * D2R) * OUTER_FENCE_R;   /* 기둥 중심까지 절반 폭 ≈ 2.84m */
    var gateOpen = !outerBlocked(gx, gz, 0.5);
    if (gateOpen) {
      add('box', zone, 'vGateBeam', gx, 2.62, gz, { ry: gry, sx: span, sy: 0.2, sz: 0.24, color: GB.timber });
      add('box', zone, 'vGateSign', gx, 2.3, gz, { ry: gry, sx: 1.7, sy: 0.5, sz: 0.14, color: GB.signFrame });
      /* ⒜ 상단 석재 아치 — 반타원 7(저사양 5) 세그먼트 + 양끝 목재 코벨 + 정점 금빛 쐐기돌 */
      var segN = low ? 5 : 7;
      for (var si = 0; si < segN; si++) {
        var th0 = -Math.PI / 2 + (Math.PI * si) / segN;
        var th1 = -Math.PI / 2 + (Math.PI * (si + 1)) / segN;
        var s0 = halfSpan * Math.sin(th0), y0 = GATE_ARCH_Y + GATE_ARCH_RISE * Math.cos(th0);
        var s1 = halfSpan * Math.sin(th1), y1 = GATE_ARCH_Y + GATE_ARCH_RISE * Math.cos(th1);
        var ds = s1 - s0, dy = y1 - y0, slen = Math.hypot(ds, dy) + 0.08;
        var sm = (s0 + s1) / 2, ym = (y0 + y1) / 2;
        add('box', zone, 'vGateArch', gx + tx * sm, ym, gz + tz * sm, {
          ry: gry, rz: Math.atan2(dy, ds), sx: slen, sy: 0.27, sz: 0.28,
          color: (si % 2) ? GB.archB : GB.archA
        });
      }
      for (var ci = 0; ci < 2; ci++) {
        var cs = (ci ? 1 : -1) * (halfSpan - 0.12);
        add('box', zone, 'vGateArchCorbel', gx + tx * cs, GATE_ARCH_Y - 0.08, gz + tz * cs, {
          ry: gry, rz: (ci ? -1 : 1) * 0.40, sx: 0.60, sy: 0.2, sz: 0.34, color: GB.timber
        });
      }
      add('ico', zone, 'vGateKeystone', gx, GATE_ARCH_Y + GATE_ARCH_RISE + 0.08, gz, { ry: gry, sx: 0.26, sy: 0.30, sz: 0.24, color: GB.gold });
      /* ⒝ 아치 좌우 따뜻한 매다는 등불 2 — 아치 안쪽(t=±1.40m)에서 수직 봉으로 내건다 */
      var ls = 1.40, lth = Math.asin(ls / halfSpan), ly = GATE_ARCH_Y + GATE_ARCH_RISE * Math.cos(lth);
      for (var li2 = 0; li2 < 2; li2++) {
        var lsd = li2 ? ls : -ls;
        add('box', zone, 'vGateLanternRod', gx + tx * lsd, ly - 0.18, gz + tz * lsd, { ry: gry, sx: 0.055, sy: 0.36, sz: 0.055, color: GB.rod });
        add('lamp', zone, 'vGateArchLantern', gx + tx * lsd, ly - 0.56, gz + tz * lsd, { ry: gry, sx: 0.24, sy: 0.30, sz: 0.24, color: GB.lantern });
      }
    }
    /* ⒞ 문턱 양옆 따뜻한 화로 등불 2 (개구부 안쪽 가장자리, 안전 마을 쪽) */
    for (var bi2 = 0; bi2 < 2; bi2++) {
      var bang = (g + (bi2 ? 1 : -1) * 2.45) * D2R, brr = OUTER_FENCE_R - 0.38;
      var bxp = Math.cos(bang) * brr, bzp = Math.sin(bang) * brr;
      if (outerBlocked(bxp, bzp, 0.24)) continue;
      add('cyl', zone, 'vGateBrazierPost', bxp, 0.47, bzp, { sx: 0.15, sy: 0.94, sz: 0.15, color: GB.brazier });
      add('lamp', zone, 'vGateBrazierFlame', bxp, 1.02, bzp, { sx: 0.22, sy: 0.28, sz: 0.22, color: GB.lantern });
      reserve(bxp, bzp, 0.24, zone, 'vGateBrazier');
    }
    /* ⒟ 문턱 밝은 돌길(안쪽 46.1~46.7m) — 대문 폭을 가로지르는 밝은 웜스톤 2줄 */
    var thrRows = low ? [[46.10, [-1.5, 1.5]], [46.72, [-1.5, 1.5]]] : [[46.10, [-2.2, -1.1, 0, 1.1, 2.2]], [46.72, [-2.2, -1.1, 0, 1.1, 2.2]]];
    for (var tri = 0; tri < thrRows.length; tri++) {
      for (var tci = 0; tci < thrRows[tri][1].length; tci++) {
        var ta2 = (g + thrRows[tri][1][tci]) * D2R, trr = thrRows[tri][0];
        var qxp = Math.cos(ta2) * trr, qzp = Math.sin(ta2) * trr;
        if (outerBlocked(qxp, qzp, 0.34)) continue;
        /* v171(44579): 문턱 돌 2줄(46.10·46.72)이 같은 상면 y=0.09 에서 안쪽 0.4m 가량 겹쳐 z-fighting → 대문을 지날 때마다 밝은 돌이 번쩍였다.
           로컬 X 를 정확히 방사 방향으로 맞추고(ry -ta2) 방사 반지름을 0.28m 로 줄여 두 줄 사이 0.06m 틈을 만든다(겹침 0 · 상면 0.09) */
        add('cyl', zone, 'vGateThreshold', qxp, 0.045, qzp, { ry: -ta2, sx: 0.56, sy: 0.09, sz: 0.74, color: GB.paver[(gi + tri + tci) % GB.paver.length] });
        reserve(qxp, qzp, 0.3, zone, 'vGateThreshold');
      }
    }
    /* ⒠ 진한 숲 흙·풀 경계 띠(바깥쪽 47.7~48.6m) — 어두운 흙 판 2줄 + 짙은 숲 풀포기 */
    var outCols = low ? [-1.4, 1.4] : [-2.2, -0.75, 0.75, 2.2];
    var outRows = [47.70, 48.26];
    for (var ori = 0; ori < outRows.length; ori++) {
      for (var oci = 0; oci < outCols.length; oci++) {
        var oa = (g + outCols[oci]) * D2R, orr = outRows[ori];
        var oxp = Math.cos(oa) * orr, ozp = Math.sin(oa) * orr;
        if (oxp * oxp + ozp * ozp > 48.95 * 48.95 || outerBlocked(oxp, ozp, 0.3)) continue;
        /* v171(44579): 숲 경계 띠 2줄(47.70·48.26)도 같은 상면 0.0445 에서 0.3m 겹침 + 잔디와 Δ0.0445 로 겹쳐 깜빡 — 방사 방향 정렬(ry -oa) · sx 0.48 로 겹침 0 · 상면 0.06(≥0.05) */
        add('cyl', zone, 'vGateForestBand', oxp, 0.03, ozp, { ry: -oa, sx: 0.48, sy: 0.06, sz: 0.72, color: GB.soil[(gi + ori + oci) % GB.soil.length] });
        reserve(oxp, ozp, 0.26, zone, 'vGateForestBand');
      }
    }
    var tuftCols = low ? [-1.5, 1.5] : [-1.9, -0.65, 0.65, 1.9];
    var tuftRows = low ? [48.42] : [48.14, 48.52];
    for (var ti = 0; ti < tuftRows.length; ti++) {
      for (var ui = 0; ui < tuftCols.length; ui++) {
        var ua = (g + tuftCols[ui]) * D2R, urr = tuftRows[ti];
        var uxp = Math.cos(ua) * urr, uzp = Math.sin(ua) * urr;
        if (uxp * uxp + uzp * uzp > 48.95 * 48.95 || outerBlocked(uxp, uzp, 0.26)) continue;
        add('cone4', zone, 'vGateForestTuft', uxp, 0.20, uzp, { ry: ua + ti * 0.6, sx: 0.30, sy: 0.50 + ((gi + ui) % 3) * 0.08, sz: 0.30, color: GB.tuft[(gi + ti + ui) % GB.tuft.length] });
      }
    }
  }
  /* ③ 광장 연결 보도블록 — 광장 테두리(22m) → 마이홈 8채 출입구 · 대문 6곳 */
  var spokeStep = low ? 2.6 : 1.5;
  function paverLine(angDeg, rEnd, rad, kind) {
    var aa = angDeg * D2R, ux = Math.cos(aa), uz = Math.sin(aa), made = 0;
    for (var rr = 22; rr <= rEnd; rr += spokeStep) {
      var x1 = ux * rr, z1 = uz * rr;
      var ox = 0, oz = 0, okp = false;
      var offs = [[0, 0], [1.15, 0.7], [-1.15, 0.7], [0.9, -0.75], [-0.9, -0.75]];
      for (var oi = 0; oi < offs.length; oi++) {
        var tx = -uz * offs[oi][0] + ux * offs[oi][1], tz = ux * offs[oi][0] + uz * offs[oi][1];
        var qx = x1 + tx, qz = z1 + tz;
        if (freeSpot(qx, qz, rad, false)) { ox = qx; oz = qz; okp = true; break; }
      }
      if (!okp) continue;
      var ss = 0.88 + (made % 3) * 0.1;
      add('cyl', zone, kind, ox, 0.035, oz, { ry: aa + made * 0.6, sx: ss, sy: 0.07, sz: ss * 0.84, color: [0xCFC6B2, 0xBDB49E, 0xDCD4C0][made % 3] });
      reserve(ox, oz, rad * 0.8, zone, kind);
      made++;
    }
    return made;
  }
  for (i = 0; i < plots.length; i++) {
    var pl = plots[i];
    var gr = Math.hypot(pl.gate.x, pl.gate.z) - 0.8;
    if (gr > 23) paverLine(Math.atan2(pl.gate.z, pl.gate.x) * 180 / Math.PI, gr, 0.5, 'vPaver');
  }
  for (i = 0; i < OUTER_GATE_DEG.length; i++) paverLine(OUTER_GATE_DEG[i], OUTER_FENCE_R - 1.4, 0.55, 'vGatePaver');
}

/* v170(#44506): 외곽 꽃밭(14)·아치 가로등(8)을 가장자리 나무보다 먼저 배치 — 나무가 꽃밭 자리를 빼앗지 않게 분리 */
function genOuterBedsAndLamps(low) {
  var zone = 'border';
  var cap = function (n) { return low ? Math.max(1, Math.ceil(n / 2)) : n; };
  /* ④ 외곽 꽃밭 — 울타리 안쪽 고리(43.4~45.1m) */
  var bedTarget = low ? 7 : 14, beds = 0;
  for (var bi = 0; bi < 48 && beds < bedTarget; bi++) {
    var bdeg = (bi * 7.5 + 5.2) % 360;
    if (nearOuterGate(bdeg) >= 0) continue;
    var brad = 43.4 + (bi % 3) * 0.85;
    var ba = bdeg * D2R;
    var bxp = Math.cos(ba) * brad, bzp = Math.sin(ba) * brad;
    if (outerBlocked(bxp, bzp, 1.2)) continue;
    if (!freeSpot(bxp, bzp, 1.2, false)) {
      var found = false;
      for (var t2 = 0; t2 < 4 && !found; t2++) {
        var ta = ba + (t2 % 2 ? 1 : -1) * (t2 + 1) * 0.03;
        var tr = brad + (t2 >= 2 ? (t2 === 2 ? 0.7 : -0.7) : 0);
        var tx2 = Math.cos(ta) * tr, tz2 = Math.sin(ta) * tr;
        if (!outerBlocked(tx2, tz2, 1.2) && freeSpot(tx2, tz2, 1.2, false)) { bxp = tx2; bzp = tz2; ba = ta; found = true; }
      }
      if (!found) continue;
    }
    var bry = -(ba + Math.PI / 2);
    add('box', zone, 'vFlowerBed', bxp, 0.09, bzp, { ry: bry, sx: 1.9, sy: 0.18, sz: 0.8, color: 0x6E4B2E });
    for (var lf = 0; lf < 2; lf++) {
      var lo = rotXZ(lf ? 0.5 : -0.5, 0, bry);
      add('ico', zone, 'vBedLeaf', bxp + lo[0], 0.3, bzp + lo[1], { sx: 0.33, sy: 0.24, sz: 0.3, color: [0x4C9440, 0x5FA84A][lf] });
    }
    for (var bf = 0; bf < 6; bf++) {
      var lbx = (bf % 3 - 1) * 0.55 + (beds % 2 ? 0.05 : -0.05), lbz = (bf < 3 ? -0.18 : 0.18);
      var lo2 = rotXZ(lbx, lbz, bry);
      add('ico', zone, 'vBlossom', bxp + lo2[0], 0.42, bzp + lo2[1], { sx: 0.1, sy: 0.095, sz: 0.1, color: BLOSSOM_COLS[(beds * 2 + bf) % BLOSSOM_COLS.length] });
    }
    reserve(bxp, bzp, 1.2, zone, 'vFlowerBed');
    beds++;
  }
  /* ⑤ 외곽 아치 가로등 — 반경 40.6m 고리 */
  var lampTarget = cap(8), lamps = 0;
  for (var li = 0; li < 36 && lamps < lampTarget; li++) {
    var ldeg = (li * 10 + 3.5) % 360;
    if (nearOuterGate(ldeg) >= 0) continue;
    var la = ldeg * D2R, lr = 40.6;
    var lxp = Math.cos(la) * lr, lzp = Math.sin(la) * lr;
    if (!freeSpot(lxp, lzp, 0.55, false)) continue;
    add('cyl', zone, 'vLampPole', lxp, 1.3, lzp, { sx: 0.1, sy: 2.6, sz: 0.1, color: 0x4A5260 });
    add('torus', zone, 'vLampArch', lxp, 2.6, lzp, { ry: -(la + Math.PI / 2), color: 0x4A5260 });
    var lpo = rotXZ(-0.42, 0, -(la + Math.PI / 2));
    add('lamp', zone, 'vLampLantern', lxp + lpo[0], 2.44, lzp + lpo[1], { sx: 0.15, sy: 0.19, sz: 0.15, color: 0xFFF0C4 });
    reserve(lxp, lzp, 0.55, zone, 'vOuterLamp');
    lamps++;
  }
}

/* ================================================================ 7) InstancedMesh 배치 정의 (공유 단위 지오메트리 10종) */
var BATCH_ORDER = ['box', 'cyl', 'cone4', 'pine', 'ico', 'octa', 'lamp', 'dodeca', 'pot', 'torus'];
var BATCH_DEFS = {
  box:    { shadow: true,  receive: true,  color: 0xffffff },
  cyl:    { shadow: true,  receive: true,  color: 0xffffff },
  cone4:  { shadow: true,  receive: true,  color: 0xffffff },
  pine:   { shadow: true,  receive: true,  color: 0xffffff },
  ico:    { shadow: true,  receive: true,  color: 0xffffff },
  octa:   { shadow: false, receive: false, color: 0xffffff },
  lamp:   { shadow: false, receive: false, color: 0xfff0c4, emissive: 0xffcf7a, emissiveIntensity: 0.55 },
  dodeca: { shadow: true,  receive: true,  color: 0xffffff },
  pot:    { shadow: true,  receive: true,  color: 0xffffff },
  torus:  { shadow: true,  receive: true,  color: 0xffffff }
};
function makeGeometry(T, name) {
  switch (name) {
    case 'box': return new T.BoxGeometry(1, 1, 1);
    case 'cyl': return new T.CylinderGeometry(0.5, 0.5, 1, 8);
    case 'cone4': return new T.ConeGeometry(1, 1, 4);
    case 'pine': { var g = new T.ConeGeometry(1, 2.6, 6); g.translate(0, 1.3, 0); return g; }
    case 'ico': return new T.IcosahedronGeometry(1, 0);
    case 'octa': return new T.OctahedronGeometry(1, 0);
    case 'lamp': return new T.OctahedronGeometry(1, 0);
    case 'dodeca': return new T.DodecahedronGeometry(1, 0);
    case 'pot': return new T.CylinderGeometry(0.34, 0.26, 0.42, 8);
    case 'torus': return new T.TorusGeometry(0.42, 0.05, 6, 10, Math.PI);
  }
  return null;
}

/* ================================================================ 8) build / dispose / update / autoAttach */
function generate(low) {
  obstacles = collectObstacles();
  placed = [];
  state.fenceArcs = [];
  batchItems = { box: [], cyl: [], cone4: [], pine: [], ico: [], octa: [], lamp: [], dodeca: [], pot: [], torus: [] };
  zoneCounts = { pond: 0, flower: 0, hill: 0, border: 0 };
  campfirePos = null;
  R = makeRng(SEED);
  var i, resolved = [];
  for (i = 0; i < plots.length; i++) {
    resolvePlot(plots[i], resolved);
    resolved.push(plots[i]);
  }
  for (i = 0; i < plots.length; i++) buildPlot(plots[i], low);
  genPond(low);
  genFlowerLane(low);
  genOuterBedsAndLamps(low);  /* v170(#44506): 꽃밭·가로등 먼저 → 가장자리 나무가 꽃밭 자리를 비켜 배치된다 */
  genBorder(low);
  genVillageOuter(low);        /* v161: 초대형 마을 외곽 울타리·대문·보도블록·꽃밭·가로등 (기존 배치 뒤에 붙여 결정성 유지) */
  state.obstacleCount = obstacles.length;
  state.zoneCounts = zoneCounts;
  state.batchItems = batchItems;
  state.footprints = placed;
}

/* ================================================================ 6c) v162 마을↔숲 경계 양면 표지판 — "마을" | "사냥터" (캔버스 아틀라스 1텍스처 · 1메쉬 · 12쿼드)
   바깥(사냥터)에서 대문으로 들어올 때 보는 면 = "마을"(왼쪽 칸 u 0~0.5) · 마을 안에서 대문을 나설 때 보는 면 = "사냥터"(오른쪽 칸 u 0.5~1). */
function gateSignQuad(pos, nor, uv, idx, cx, cy, cz, rtx, rtz, nx, nz, hw, hh, u0, u1) {
  var b = pos.length / 3;
  pos.push(cx - rtx * hw, cy - hh, cz - rtz * hw, cx + rtx * hw, cy - hh, cz + rtz * hw, cx + rtx * hw, cy + hh, cz + rtz * hw, cx - rtx * hw, cy + hh, cz - rtz * hw);
  for (var i = 0; i < 4; i++) nor.push(nx, 0, nz);
  uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
  idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
}
function buildGateSignMesh(T, texList) {
  var doc = root.document, tex = null;
  if (doc && typeof doc.createElement === 'function' && T.CanvasTexture) {
    try {
      var cv = doc.createElement('canvas'); cv.width = 512; cv.height = 256;
      var ctx = cv.getContext && cv.getContext('2d');
      if (ctx) {
        /* 왼쪽 칸 = 마을 (웜크림 바탕 · 딥틸 글씨 · 금빛 지붕 표식) */
        ctx.fillStyle = '#FFF6E3'; ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#0E4B52'; ctx.fillRect(0, 0, 256, 18); ctx.fillRect(0, 238, 256, 18); ctx.fillRect(0, 0, 14, 256); ctx.fillRect(242, 0, 14, 256);
        ctx.fillStyle = '#FFD45E'; ctx.beginPath(); ctx.moveTo(128, 30); ctx.lineTo(162, 66); ctx.lineTo(94, 66); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0E4B52'; ctx.font = "900 104px 'Jalnan','Jua','Noto Sans KR',sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('마을', 128, 148);
        /* 오른쪽 칸 = 사냥터 (짙은 숲 바탕 · 금빛 글씨 · 잎 표식) */
        ctx.fillStyle = '#23482E'; ctx.fillRect(256, 0, 256, 256);
        ctx.fillStyle = '#FFD45E'; ctx.fillRect(256, 0, 256, 18); ctx.fillRect(256, 238, 256, 18); ctx.fillRect(256, 0, 14, 256); ctx.fillRect(498, 0, 14, 256);
        ctx.fillStyle = '#8CE690'; ctx.beginPath(); ctx.moveTo(384, 28); ctx.lineTo(408, 62); ctx.lineTo(384, 52); ctx.lineTo(360, 62); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFE7A3'; ctx.font = "900 92px 'Jalnan','Jua','Noto Sans KR',sans-serif";
        ctx.fillText('사냥터', 384, 148);
        tex = new T.CanvasTexture(cv);
        texList.push(tex);
      }
    } catch (e) { tex = null; }
  }
  var mat = new T.MeshLambertMaterial(tex ? { map: tex, side: T.DoubleSide } : { color: 0xFFF6E3, side: T.DoubleSide });
  var pos = [], nor = [], uv = [], idx = [];
  var yc = 2.30, hw = 0.79, hh = 0.19;
  for (var gi = 0; gi < OUTER_GATE_DEG.length; gi++) {
    var ga = OUTER_GATE_DEG[gi] * D2R;
    var rx = Math.cos(ga), rz = Math.sin(ga), tx = -Math.sin(ga), tz = Math.cos(ga);
    /* 바깥면(법선 +radial · 현판 바깥쪽 0.078m) — 사냥터에서 보면 "마을" (u 0~0.5) */
    gateSignQuad(pos, nor, uv, idx, rx * (OUTER_FENCE_R + 0.078), yc, rz * (OUTER_FENCE_R + 0.078), -tx, -tz, rx, rz, hw, hh, 0, 0.5);
    /* 안쪽면(법선 -radial · 현판 안쪽 0.078m) — 마을에서 보면 "사냥터" (u 0.5~1) */
    gateSignQuad(pos, nor, uv, idx, rx * (OUTER_FENCE_R - 0.078), yc, rz * (OUTER_FENCE_R - 0.078), tx, tz, -rx, -rz, hw, hh, 0.5, 1);
  }
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  var mesh = new T.Mesh(geo, mat);
  mesh.name = NAME + '_gateSigns';
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.v162 = { kind: 'villageBoundarySign', gates: OUTER_GATE_DEG.length, faces: OUTER_GATE_DEG.length * 2, front: '마을', back: '사냥터' };
  return mesh;
}

/* v170(#44508): 충돌 원호를 필드(petland-world.js · Fd.fenceArcs)에 등록/해제 — world.canWalk · pushOutSolid 가 읽는다 */
function clearFenceCollision() {
  try {
    var f = D.W && D.W.field; if (!f || !Array.isArray(f.fenceArcs)) return 0;
    for (var i = f.fenceArcs.length - 1; i >= 0; i--) { var a = f.fenceArcs[i]; if (a && String(a.tag || '').indexOf('v170') === 0) f.fenceArcs.splice(i, 1); }
  } catch (e) {}
  return 0;
}
function registerFenceCollision() {
  clearFenceCollision();
  try {
    var f = D.W && D.W.field; if (!f) return 0;
    if (!Array.isArray(f.fenceArcs)) f.fenceArcs = [];
    var arcs = state.fenceArcs || [];
    for (var i = 0; i < arcs.length; i++) f.fenceArcs.push(arcs[i]);
    return arcs.length;
  } catch (e) { return 0; }
}
function fenceCollisionList() {
  var out = [];
  for (var i = 0; i < state.fenceArcs.length; i++) {
    var a = state.fenceArcs[i];
    out.push({ kind: a.kind, x: a.x, z: a.z, r: a.r, half: a.half, spans: a.spans.map(function (s) { return [s[0], s[1]]; }) });
  }
  return out;
}

function build(scene) {
  var T = root.THREE;
  if (!T || !scene || typeof scene.add !== 'function') return null;
  if (state.built && state.group && state.group.parent === scene) return state.group;
  if (state.group) dispose();
  var low = isLowSpec();
  state.low = low;
  generate(low);
  var group = new T.Group();
  group.name = NAME;
  var texList = [];
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color();
  var summary = [], total = 0, bi, name, items, i;
  for (bi = 0; bi < BATCH_ORDER.length; bi++) {
    name = BATCH_ORDER[bi];
    items = batchItems[name];
    if (!items || !items.length) continue;
    var def = BATCH_DEFS[name];
    var geo = makeGeometry(T, name);
    var matOpt = { color: linHex(T, def.color == null ? 0xffffff : def.color), flatShading: true };
    if (def.emissive != null) { matOpt.emissive = linHex(T, def.emissive); matOpt.emissiveIntensity = def.emissiveIntensity || 0.5; }
    var mat = new T.MeshLambertMaterial(matOpt);
    var im = new T.InstancedMesh(geo, mat, items.length);
    im.name = NAME + '_' + name;
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      _e.set(it.rx, it.ry, it.rz, 'YXZ');
      _q.setFromEuler(_e);
      _p.set(it.x, it.y, it.z);
      _s.set(it.sx, it.sy, it.sz);
      _m.compose(_p, _q, _s);
      im.setMatrixAt(i, _m);
      _c.setHex(it.color); srgbLinear(_c);
      im.setColorAt(i, _c);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    if (def.shadow && !low) im.castShadow = true;
    im.receiveShadow = !!def.receive;
    im.userData.v152 = { batch: name, count: items.length, zone: items[0].zone };
    group.add(im);
    summary.push({ name: name, count: items.length, castShadow: !!im.castShadow });
    total += items.length;
    if (name === 'octa') state.emblemMesh = im;
  }
  /* 문패 간판 8개 (개별 메쉬 — 집마다 텍스트 텍스처) */
  var boardGeo = new T.BoxGeometry(1.18, 0.44, 0.09);
  var sideMat = new T.MeshLambertMaterial({ color: linHex(T, 0x8C5F34), flatShading: true });
  state.boards = [];
  for (i = 0; i < plots.length; i++) {
    var pl = plots[i]; if (!pl._boardPos) continue;
    var board = makeNameplateBoard(T, pl, boardGeo, sideMat, texList);
    if (!board) continue;
    board.name = NAME + '_nameplate_' + pl.id;
    board.position.set(pl._boardPos.x, pl._boardPos.y, pl._boardPos.z);
    board.rotation.y = pl._boardPos.ry;
    board.castShadow = false; board.receiveShadow = false;
    group.add(board);
    pl._board = board; state.boards.push(board);
  }
  /* v162 마을|사냥터 양면 표지판 1메쉬 (대문 6곳 현판 앞뒤 12쿼드 · 드로우콜 +1) */
  state.gateSign = buildGateSignMesh(T, texList);
  if (state.gateSign) group.add(state.gateSign);
  /* 캠프파이어 불꽃 3개 (애니메이션 개별 메쉬 · 불꽃 스프라이트 0) */
  state.flameMeshes = [];
  if (campfirePos) {
    var flameSpecs = [[0, 0.34, 0, 0.2, 0.52, 0xff7a2e], [0.12, 0.3, 0.08, 0.15, 0.4, 0xffb43c], [-0.1, 0.3, -0.07, 0.14, 0.38, 0xffe07a]];
    for (i = 0; i < flameSpecs.length; i++) {
      var fs = flameSpecs[i];
      var fgeo = new T.ConeGeometry(fs[3], fs[4], 5);
      var fmat = new T.MeshLambertMaterial({ color: linHex(T, fs[5]), emissive: linHex(T, fs[5]), emissiveIntensity: 0.9, flatShading: true });
      var fm = new T.Mesh(fgeo, fmat);
      fm.name = NAME + '_flame_' + i;
      fm.position.set(campfirePos.x + fs[0], fs[1] + 0.12, campfirePos.z + fs[2]);
      fm.userData.v152 = { bx: 1, by: 1, bz: 1 };
      group.add(fm);
      state.flameMeshes.push(fm);
    }
  }
  scene.add(group);
  state.group = group; state.scene = scene;
  state.built = true; state.batchSummary = summary; state.totalInstances = total;
  registerFenceCollision();               /* v170(#44508): 울타리 충돌 원호 → 필드 등록 */
  /* 문패 데이터 슬롯 → 간판/보석 반영 (최신 게임 프로필·접속자 반영) */
  try { assignResidents(state.lastPeers); } catch (e) {}
  return group;
}
function makeNameplateBoard(T, plot, boardGeo, sideMat, texList) {
  var mats = sideMat;
  var doc = root.document;
  if (doc && typeof doc.createElement === 'function' && T.CanvasTexture) {
    try {
      var cv = doc.createElement('canvas');
      cv.width = 256; cv.height = 96;
      var ctx = cv.getContext && cv.getContext('2d');
      if (ctx) {
        var tex = new T.CanvasTexture(cv);
        try { if (T.sRGBEncoding != null) tex.encoding = T.sRGBEncoding; } catch (e0) {}
        var face = new T.MeshLambertMaterial({ map: tex });
        mats = [sideMat, sideMat, sideMat, sideMat, face, face];
        plot._canvas = cv; plot._ctx = ctx; plot._tex = tex; plot._faceMat = face;
        texList.push(tex);
        drawNameplate(plot);
      }
    } catch (e) { mats = sideMat; }
  }
  var mesh = new T.Mesh(boardGeo, mats);
  mesh.userData.line1 = plot.nameplate.text; mesh.userData.line2 = plot.nameplate.sub;
  mesh.userData.kind = plot.nameplate.kind; mesh.userData.occupied = !!plot.nameplate.occupied;
  mesh.userData.plotIndex = plot.index;
  return mesh;
}
function dispose() {
  var g = state.group;
  if (g) {
    if (g.parent && typeof g.parent.remove === 'function') g.parent.remove(g);
    var geos = [], mats = [];
    g.traverse(function (o) {
      if (o.geometry && geos.indexOf(o.geometry) < 0) geos.push(o.geometry);
      var m = o.material;
      if (m) {
        var arr = Object.prototype.toString.call(m) === '[object Array]' ? m : [m];
        for (var k = 0; k < arr.length; k++) if (arr[k] && mats.indexOf(arr[k]) < 0) mats.push(arr[k]);
      }
    });
    for (var i = 0; i < geos.length; i++) { try { if (geos[i].dispose) geos[i].dispose(); } catch (e) {} }
    for (var j = 0; j < mats.length; j++) {
      var mm = mats[j];
      try { if (mm.map && mm.map.dispose) mm.map.dispose(); } catch (e) {}
      try { if (mm.dispose) mm.dispose(); } catch (e) {}
    }
  }
  for (var p = 0; p < plots.length; p++) {
    var pl = plots[p];
    pl._board = null; pl._boardPos = null; pl._emblemIdx = null;
    pl._canvas = null; pl._ctx = null; pl._tex = null; pl._faceMat = null;
  }
  clearFenceCollision();                  /* v170(#44508): 재구축 시 이전 충돌 원호 제거(중복 0) */
  state.group = null; state.scene = null; state.built = false;
  state.flameMeshes = []; state.boards = []; state.emblemMesh = null; state.gateSign = null;
  state.batchSummary = []; state.totalInstances = 0;
  return true;
}
function update(dt) {
  var fl = state.flameMeshes;
  if (!fl || !fl.length) return;
  var d = +dt; if (!isFinite(d) || d <= 0) return;
  if (d > 0.05) d = 0.05;
  var doc = root.document; if (doc && doc.hidden) return;
  state.animT += d;
  var t = state.animT;
  for (var i = 0; i < fl.length; i++) {
    var f = fl[i];
    var k = 1 + Math.sin(t * (7.4 + i * 1.9) + i * 2.1) * 0.17;
    var w = 1 + Math.sin(t * 5.3 + i * 1.3) * 0.08;
    f.scale.set(w, k, w);
    f.rotation.y = t * (1.1 + i * 0.35);
  }
}
function autoAttach() {
  try {
    var T = root.THREE; if (!T) return false;
    var W = D.W, f = W && W.field;
    if (!f || !f.scene) return false;
    if (state.built && state.group && state.group.parent === f.scene) return true;
    build(f.scene);
    return !!(state.group && state.group.parent === f.scene);
  } catch (e) { return false; }
}
var _veHooked = { build: false, update: false };   /* v171(44593): 재시도 루프에서 이중 래핑 0 (다른 모듈이 위에 래퍼를 얹어도 1회만) */
function wrapBuildFieldScene() {
  if (_veHooked.build) return true;
  _veHooked.build = true;
  var W = D.W; if (!W || typeof W.buildFieldScene !== 'function') return false;
  if (W.buildFieldScene.__v152ve) return true;
  var orig = W.buildFieldScene;
  var wrapped = function () { var r = orig.apply(this, arguments); try { autoAttach(); } catch (e) {} return r; };
  wrapped.__v152ve = true; wrapped.__v152veOrig = orig;
  W.buildFieldScene = wrapped;
  return true;
}
function wrapUpdateField() {
  if (_veHooked.update) return true;
  _veHooked.update = true;
  var W = D.W; if (!W || typeof W.updateField !== 'function') return false;
  if (W.updateField.__v152ve) return true;
  var orig = W.updateField;
  var wrapped = function (dt, input) { var r = orig.apply(this, arguments); try { update(dt); } catch (e) {} return r; };
  wrapped.__v152ve = true; wrapped.__v152veOrig = orig;
  W.updateField = wrapped;
  return true;
}

/* ================================================================ 9) stats · collisionReport */
function stats() {
  var out = {
    version: VERSION, name: NAME, built: !!state.built, low: !!state.low,
    plots: plots.length, houses: state.built ? plots.length : 0,
    instancedMeshes: state.batchSummary.length, batches: state.batchSummary.slice(),
    instances: 0, individualMeshes: 0, meshes: 0,
    sprites: 0, rings: 0, planes: 0,
    zones: {}, zoneList: ZONES.map(function (z) { return { id: z.id, ko: z.ko, theme: z.theme }; }),
    obstacles: state.obstacleCount || 0, anchors: ANCHORS.length, camps: CAMP_DEFS.length,
    footprints: placed.length, residents: {}, seed: SEED, band: { min: BAND_MIN, max: BAND_MAX },
    radius: null, lowCaps: { scatter: state.low ? 0.5 : 1, houses: 1 },
    tone: { srgbLinear: true, base: 'petland-world' }   /* v162: 색·발광·문패 텍스처 전부 sRGB→linear 정합 */
  };
  var zc = state.zoneCounts || {};
  for (var k in zc) out.zones[k] = zc[k];
  if (state.group) {
    var inst = 0, indiv = 0, all = 0, sp = 0, rg = 0, pl = 0;
    state.group.traverse(function (o) {
      if (o.isInstancedMesh) { inst += o.count; all++; }
      else if (o.isMesh) { indiv += 1; all++; }
      if (o.isSprite) sp++;
      if (o.isPoints) sp++;
      if (o.geometry && o.geometry.type) {
        var t = o.geometry.type;
        if (t === 'RingGeometry') rg++;
        if (t === 'PlaneGeometry' || t === 'CircleGeometry' || t === 'ShapeGeometry') pl++;
      }
    });
    out.instances = inst; out.individualMeshes = indiv; out.meshes = all;
    out.sprites = sp; out.rings = rg; out.planes = pl;
  }
  if (placed.length) {
    var mn = 1e9, mx = -1e9;
    for (var i = 0; i < placed.length; i++) {
      var r = Math.hypot(placed[i].x, placed[i].z);
      if (r < mn) mn = r; if (r > mx) mx = r;
    }
    out.radius = { min: +mn.toFixed(2), max: +mx.toFixed(2) };
  }
  var cnt = { me: 0, peer: 0, villager: 0, empty: 0 };
  for (var p = 0; p < plots.length; p++) { var kd = plots[p].resident ? plots[p].resident.kind : 'empty'; if (cnt[kd] == null) cnt[kd] = 0; cnt[kd]++; }
  out.residents = cnt;
  out.nudgedPlots = plots.filter(function (q) { return q.nudged; }).length;
  return out;
}
function collisionReport() {
  var hits = [], list = placed, i, j;
  var camps = CAMP_DEFS;
  try { if (D.W && D.W.wildV93 && D.W.wildV93.camps && D.W.wildV93.camps.length) camps = D.W.wildV93.camps; } catch (e) {}
  for (i = 0; i < list.length; i++) {
    var f = list[i];
    for (j = 0; j < ANCHORS.length; j++) {
      var a = ANCHORS[j]; var over = (a.r + f.r) - Math.hypot(f.x - a.x, f.z - a.z);
      if (over > 1e-6) hits.push({ zone: f.zone, kind: f.kind, x: f.x, z: f.z, r: f.r, target: 'anchor:' + a.id, overlap: +over.toFixed(2) });
    }
    for (j = 0; j < camps.length; j++) {
      var c = camps[j]; var cr = c.boss ? 6.0 : 5.0; var over2 = (cr + f.r) - Math.hypot(f.x - c.x, f.z - c.z);
      if (over2 > 1e-6) hits.push({ zone: f.zone, kind: f.kind, x: f.x, z: f.z, r: f.r, target: 'camp:' + j, overlap: +over2.toFixed(2) });
    }
  }
  return { anchors: ANCHORS.length, camps: camps.length, checked: list.length, hits: hits };
}

/* ================================================================ 10) 부팅 · 공개 API */
var booted = false;
function boot() {
  if (booted) return false;
  booted = true;
  try { wrapBuildFieldScene(); wrapUpdateField(); } catch (e) {}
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

resetPlots();
try { assignResidents(); } catch (e) {}

var API = {
  version: VERSION, name: NAME, SEED: SEED,
  BAND: { min: BAND_MIN, max: BAND_MAX },
  zones: ZONES,
  anchorList: ANCHORS,
  campList: CAMP_DEFS,
  wildSpots: WILD_SPOTS,
  roads: ROADS,
  plotDefs: PLOT_DEFS,
  villagers: VILLAGERS,
  plots: plots,
  isInSafeZone: isInSafeZoneCoord,
  safeZone: { radius: SAFE_VILLAGE_R, pond: SAFE_POND },
  outerFence: { radius: OUTER_FENCE_R, gates: OUTER_GATE_DEG, gateHalf: OUTER_GATE_HALF },
  fenceCollision: fenceCollisionList,
  fenceHalf: FENCE_HALF,
  entranceClear: ENTRANCE_CLEAR,
  gateBoundary: { archY: GATE_ARCH_Y, archRise: GATE_ARCH_RISE, lanterns: 'vGateArchLantern', brazier: 'vGateBrazierFlame', signFront: '마을', signBack: '사냥터', threshold: [46.10, 46.72], forestBand: [47.70, 48.52] },
  build: build,
  autoAttach: autoAttach,
  dispose: dispose,
  update: update,
  stats: stats,
  assignResidents: assignResidents,
  nearestPlot: nearestPlot,
  collisionReport: collisionReport,
  nameplateText: nameplateText,
  residentList: residentList,
  isLowSpec: isLowSpec,
  boot: boot,
  _state: state
};
root.VillageExpand = API;
D.VillageExpand = API;
D.V152VillageExpand = API;

/* ---- 자동 부팅 (브라우저에서만 · Node/VM 단위 테스트에서는 호출자가 제어) ---- */
try {
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
    } else { boot(); }
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
