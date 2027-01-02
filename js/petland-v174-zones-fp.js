/* ════════════════════════════════════════════════════════════════════════════
   🌲 팡팡 펫 월드 (PANGPANG PET WORLD) — js/petland-v174-zones-fp.js · v174 병렬 1
   "독립 초대형 구역 2호 「속삭임 숲 (r=240m)」 + 3호 「달빛 연못 (r=200m)」 (스샷 대기 0)"
   ────────────────────────────────────────────────────────────────────────────
   v173 zones 모듈(petland-v173-zones.js · D.Zones)의 구역 레지스트리 7종에
   forest · pond 두 구역을 status:'playable' 로 승격하고, 각 구역 고유의
   초대형 3D 월드(InstancedMesh 저드로우콜) · 고유 팔레트 · 귀환 포탈 · WorldHub/월드 맵 카드
   즉시 워프를 독립 모듈 1개로 확장한다. (index.html 은 이 스크립트 1줄만 추가)

   ■ 1) 레지스트리 승격 (v173 D.Zones.ZONES / ZONE_BY_ID 객체를 직접 갱신)
        forest  속삭임 숲  r=240m  Lv.3~6  status:'playable' · playable:true
                팔레트 = 에메랄드-안개 숲 하늘(0x1c5e46→0x6fc08e→0xdff5d0) + FogExp2(0x9fd9b4, 0.0066) + 햇살 틴트
                spawn (0, 46) facing PI · portal (0, 52.5) ctxR 4.6 [마을로 귀환]
        pond    달빛 연못  r=200m  Lv.4~7  status:'playable' · playable:true
                팔레트 = 깊은 남색 달빛 밤하늘(0x080f2c→0x22386c→0x93a9dc) + 은청 FogExp2(0x7f9cd2, 0.0060) + 달빛 태양
                spawn (0, 80) facing PI · portal (0, 86.5) ctxR 4.6 [마을로 귀환]
   ■ 2) 속삭임 숲 — 본 패스 15 드로우콜 (≤18) · InstancedMesh 9콜 · 인스턴스 606
        스카이 돔 1 + 지형 원반 r=268(버텍스 컬러) 1 + 숲속 개울 리본 1
        + 거대 고목 3단 군락(소 150 · 중 80 · 대 30 · InstancedMesh 3콜)
        + 이끼 바위 70 (1콜) + 쓰러진 고목 14 (1콜) + 숲 관문 나무 아치 10 (1콜)
        + 버섯 등불 56 — 줄기 1콜 + 발광 갓 1콜(호박/녹금) + 반딧불이 입자 140 (1콜 · DynamicDrawUsage)
        + 마을 귀환 포탈 3콜(기단·링·문) → 합계 15콜 · 그림자 캐스터 7 · 삼각형 59,144(약 5.9만)
        저사양(low)은 드로우콜 15 유지 · 인스턴스 376(고목 156·바위 42·버섯 34·고목 8·아치 6·반딧불 96)
        지형 heightAtForest(x,z): 개울(중심선 streamZ) 1.6m 함몰 + 스폰 개활지 평탄 + r>232 외곽 숲벽 30m
   ■ 3) 달빛 연못 — 본 패스 15 드로우콜 (≤18) · InstancedMesh 7콜 · 인스턴스 392
        스카이 돔 1 + 지형 원반 r=228(버텍스 컬러) 1 + 중앙 월광 호수 r=68m 1 + 은빛 얕은 둑 1 + 달빛 반사 1
        + 징검다리 돌 24 (1콜) + 연꽃/수련 군락 72 (1콜) + 버드나무 실루엣 44 (1콜)
        + 밤 등불 관문 — 기둥 19 (1콜) + 등불 구슬 19 (1콜) + 갈대 64 (1콜)
        + 별가루/반딧불 입자 150 (1콜 · DynamicDrawUsage) + 마을 귀환 포탈 3콜 → 합계 15콜 · 그림자 캐스터 4 · 삼각형 27,032(약 2.7만)
        저사양(low)은 드로우콜 15 유지 · 인스턴스 265(징검다리 24·연꽃 43·버드나무 26·등불 19·갈대 38·별가루 96)
        지형 heightAtPond(x,z): 호수 r<68 수면 아래 0 · 중앙 달빛 섬(r<8.6, 1.35m) · 징검다리 돌길(groundAt 0.5m)
          · r>190 외곽 밤 숲벽 26m · 호수 안은 징검다리 돌길/달빛 섬 밖으로 못 들어감(pondWalkable)
   ■ 4) v173 런타임 훅 위에 겹쳐 래핑 (원본 파일 무수정 · 체인 위임)
        enterZone/leaveZone/currentZone/isActive/portalInfo/heightAt 를 디스패처로 교체 →
        forest·pond 는 이 모듈, snow·village·기타는 v173 원본으로 위임.
        updateField(구역 톤·가시성 강제·지형 높이·입자·포탈) · canWalk · pushOutSolid · findContext ·
        updateContextLabel · updateLabels · zoneInfo · wildUiPaused · toast · fastTravel · drawMinimap ·
        WorldHub(renderCards/open/toggle/enterWorld/go) · openWorldMap · 카드 클릭/포탈 포인터·E 키 · cpl:world.
        WorldHub 의 기존 테마 월드 'forest'(에메랄드 숲)는 건드리지 않는다 — 우리 카드는 data-v174-zone,
        WorldHub.enterWorld('forest') 는 원본 테마 전환으로 위임. 워프 별칭 = 'v174forest' / 'v174pond'.
   ■ 5) 공개 API — D.Zones.V174 (= D.Zones.zonesFP · D.V174Zones · window.V174Zones)
        version 174 · FOREST · POND · planForest · planPond · heightAtForest · heightAtPond · streamZ · stoneLineX
        groundAt · buildForestZone · buildPondZone · forestStats · pondStats · enterZone · leaveZone
        currentZone · isActive · portalInfo · portalInfoFor · forestHubCardHTML · pondHubCardHTML
        forestWorldMapCardHTML · pondWorldMapCardHTML · hubCardsHTML · worldMapCardsHTML · install · state
   ※ index.html 한 줄 : <script src="js/petland-v174-zones-fp.js?v=174"></script>  (petland-v173-zones.js 뒤)
   ════════════════════════════════════════════════════════════════════════════ */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var W = D.W || (D.W = {});
var Z = D.Zones;
if (!Z || typeof Z.getZone !== 'function' || typeof Z.enterZone !== 'function') return;  /* v173 zones 모듈 필수 */
var VERSION = 174;
var NAME = 'ZonesFP';
var THREE = root.THREE || null;
var doc = root.document || null;
var TAU = Math.PI * 2;
var CSS_ID = 'v174zCss';
var BANNER_ID = 'v174zBanner';
var ZONE_ATTR = 'data-v174-zone';

/* ================================================================ 0) 작은 수학 헬퍼 (순수) */
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function smoothstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function escHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

/* ================================================================ 1) 상수 · 구역 팔레트 · 레지스트리 승격 */
var FOREST = {
  id: 'forest', R: 240, PLAY_R: 239.0, OUT_R: 268, RIM_R: 232,
  STREAM_HALF: 4.6, STREAM_XEND: 232,
  SPAWN: { x: 0, z: 46, facing: Math.PI },
  PORTAL: { x: 0, z: 52.5, ctxR: 4.6, ko: '마을로 귀환' },
  SEED: 0x174F0E57,
  NOMINAL: { treesBig: 30, treesMid: 80, treesSmall: 150, rocks: 70, mushrooms: 56, logs: 14, arches: 10, fireflies: 140 }
};
var POND = {
  id: 'pond', R: 200, PLAY_R: 199.0, OUT_R: 228, RIM_R: 190,
  LAKE_R: 68, ISLET_R: 8.6, ISLET_H: 1.35,
  STONE_Z1: 70, STONE_Z0: 12.5, STONE_STEP: 2.5, STONE_TOP: 0.5,
  SPAWN: { x: 0, z: 80, facing: Math.PI },
  PORTAL: { x: 0, z: 86.5, ctxR: 4.6, ko: '마을로 귀환' },
  SEED: 0x17490D5D,
  NOMINAL: { stones: 24, lotus: 72, willows: 44, reeds: 64, stardust: 150 }
};

var FOREST_PALETTE = {
  skyTop: 0x1c5e46, skyMid: 0x6fc08e, skyBot: 0xdff5d0,
  fog: 0x9fd9b4, fogDensity: 0.0066,
  sun: 0xf5ffd6, sunInt: 1.06, sunAz: 0.95, sunElev: 0.62,
  hemiSky: 0xd9f7d8, hemiGnd: 0x4a7a52, hemiInt: 0.56,
  amb: 0xcff0d0, ambInt: 0.06, exposure: 1.0
};
var POND_PALETTE = {
  skyTop: 0x080f2c, skyMid: 0x22386c, skyBot: 0x93a9dc,
  fog: 0x7f9cd2, fogDensity: 0.0060,
  sun: 0xcfe0ff, sunInt: 0.98, sunAz: 2.35, sunElev: 0.7,
  hemiSky: 0xbfd2ff, hemiGnd: 0x2a3a62, hemiInt: 0.52,
  amb: 0xb8c8ff, ambInt: 0.07, exposure: 0.93
};

(function promoteRegistry() {
  var f = Z.getZone('forest');
  if (f) {
    f.status = 'playable'; f.playable = true; f.palette = FOREST_PALETTE;
    f.spawn = { x: FOREST.SPAWN.x, z: FOREST.SPAWN.z, facing: FOREST.SPAWN.facing };
    f.portal = { x: FOREST.PORTAL.x, z: FOREST.PORTAL.z, ctxR: FOREST.PORTAL.ctxR, ko: FOREST.PORTAL.ko };
  }
  var p = Z.getZone('pond');
  if (p) {
    p.status = 'playable'; p.playable = true; p.palette = POND_PALETTE;
    p.spawn = { x: POND.SPAWN.x, z: POND.SPAWN.z, facing: POND.SPAWN.facing };
    p.portal = { x: POND.PORTAL.x, z: POND.PORTAL.z, ctxR: POND.PORTAL.ctxR, ko: POND.PORTAL.ko };
  }
})();

/* ================================================================ 2) 지형 높이 함수 (순수 · 결정적) */
/* 속삭임 숲 — 개울 중심선 z = -36 + 16 sin(0.033x) + 5 sin(0.011x + 1) */
function streamZ(x) { x = +x || 0; return -36 + 16 * Math.sin(x * 0.033) + 5 * Math.sin(x * 0.011 + 1.0); }
/* 달빛 연못 — 징검다리 돌길 중심선 x = 2.4 sin(0.14 (z - 10)) (남쪽 호숫가 z=70 → 중앙 달빛 섬) */
function stoneLineX(z) { z = +z || 0; return 2.4 * Math.sin((z - 10) * 0.14); }

function forestBaseHeight(x, z) {
  var d = Math.hypot(x, z - FOREST.SPAWN.z);
  var flat = smoothstep(6, 20, d);                                          /* 스폰·포탈 광장은 평탄 */
  var roll = Math.sin(x * 0.028 + 0.7) * Math.cos(z * 0.024 - 0.4) * 1.15 + Math.sin((x - z) * 0.017) * 0.62;
  return roll * flat;
}
function heightAtForest(x, z) {
  x = +x || 0; z = +z || 0;
  var r = Math.hypot(x, z);
  var h = forestBaseHeight(x, z);
  if (Math.abs(x) < FOREST.STREAM_XEND) {
    var d = Math.abs(z - streamZ(x));
    if (d < 7) h -= (1 - smoothstep(3.0, 7.0, d)) * 1.6;                    /* 개울 1.6m 함몰 */
  }
  if (r > FOREST.RIM_R) { var u = clamp((r - FOREST.RIM_R) / (FOREST.OUT_R - FOREST.RIM_R), 0, 1); h += u * u * 30; }
  return h;
}
function heightAtPond(x, z) {
  x = +x || 0; z = +z || 0;
  var r = Math.hypot(x, z);
  var h = 0;
  if (r < POND.ISLET_R + 2.4) h = POND.ISLET_H * (1 - smoothstep(POND.ISLET_R - 1.2, POND.ISLET_R + 2.4, r)); /* 중앙 달빛 섬 */
  if (r > POND.LAKE_R) {
    var flat = smoothstep(7, 22, Math.hypot(x, z - 84));                     /* 입구 광장 평탄 */
    var shore = smoothstep(POND.LAKE_R, POND.LAKE_R + 14, r);
    var dune = Math.sin(x * 0.03 + 0.4) * Math.cos(z * 0.027 - 0.6) * 0.95 + Math.sin((x + z) * 0.015) * 0.5;
    h += dune * shore * flat;
  }
  if (r > POND.RIM_R) { var u = clamp((r - POND.RIM_R) / (POND.OUT_R - POND.RIM_R), 0, 1); h += u * u * 26; }
  return h;
}
/* 히어로·동반 펫이 밟는 실제 바닥 높이 — 달빛 연못은 징검다리 돌 위(0.5m)를 걷는다 */
function groundY(id, x, z) {
  if (id === 'forest') return heightAtForest(x, z);
  if (id === 'pond') {
    var r = Math.hypot(x, z);
    if (r < POND.LAKE_R - 1.0 && r > POND.ISLET_R + 1.6 && z >= 10 && z <= POND.LAKE_R + 1.5 && Math.abs(x - stoneLineX(z)) <= 2.4) return POND.STONE_TOP;
    return heightAtPond(x, z);
  }
  try { if (typeof Z.heightAt === 'function') return Z.heightAt(x, z); } catch (e) {}
  return 0;
}
/* 달빛 연못 보행 판정 — 호수 안은 징검다리 돌길(x = stoneLineX(z) ± 2.4)과 달빛 섬 안쪽만 */
function pondWalkable(x, z) {
  var r = Math.hypot(x, z);
  if (r > POND.PLAY_R) return false;
  if (r >= POND.LAKE_R - 0.8) return true;
  if (r <= POND.ISLET_R + 1.4) return true;
  if (z >= 9 && z <= POND.LAKE_R + 2 && Math.abs(x - stoneLineX(z)) <= 2.4) return true;
  return false;
}

/* ================================================================ 3) 구역 배치 계획 (순수 · 결정적) */
function planForest(opts) {
  opts = opts || {};
  var low = !!opts.low;
  var rnd = mulberry32(opts.seed != null ? opts.seed : FOREST.SEED);
  function n(v) { return low ? Math.max(1, Math.round(v * 0.6)) : v; }
  function dStream(x, z) { return Math.abs(x) < FOREST.STREAM_XEND ? Math.abs(z - streamZ(x)) : 999; }
  function blocked(x, z, pad) {
    pad = pad || 0;
    if (Math.hypot(x, z - FOREST.SPAWN.z) < 18 + pad) return true;                          /* 스폰 개활지 + 포탈 광장 */
    if (dStream(x, z) < FOREST.STREAM_HALF + 2.4 + pad) return true;                      /* 개울 + 둑 */
    if (Math.hypot(x, z) > FOREST.R - 8 - pad) return true;                               /* 경계 밖 */
    return false;
  }
  var out = { treesBig: [], treesMid: [], treesSmall: [], rocks: [], mushrooms: [], logs: [], arches: [], groves: [] };
  function tree(arr, x, z, sMin, sMax) {
    if (blocked(x, z, 1.0)) return false;
    arr.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +heightAtForest(x, z).toFixed(2), s: +(sMin + rnd() * (sMax - sMin)).toFixed(3), ry: +(rnd() * TAU).toFixed(3), sy: +(0.92 + rnd() * 0.26).toFixed(3) });
    return true;
  }
  /* 고목 군락 14곳 (대 1 + 중 2 + 소 3) + 흩어진 나무 */
  var NL = low ? 9 : 14;
  for (var i = 0; i < NL; i++) {
    var a = i / NL * TAU + 0.17 + rnd() * 0.25;
    var rad = 62 + (i % 4) * 40 + rnd() * 12;
    var gx = Math.cos(a) * rad, gz = Math.sin(a) * rad;
    if (blocked(gx, gz, 6)) { gx *= 0.78; gz *= 0.78; }
    out.groves.push({ x: +gx.toFixed(1), z: +gz.toFixed(1) });
    tree(out.treesBig, gx, gz, 1.34, 1.7);
    for (var m = 0; m < 2; m++) { var ang = rnd() * TAU, dd = 4 + rnd() * 5; tree(out.treesMid, gx + Math.cos(ang) * dd, gz + Math.sin(ang) * dd, 0.88, 1.12); }
    for (var m2 = 0; m2 < 3; m2++) { var ang2 = rnd() * TAU, dd2 = 5 + rnd() * 7; tree(out.treesSmall, gx + Math.cos(ang2) * dd2, gz + Math.sin(ang2) * dd2, 0.5, 0.68); }
  }
  function scatterTrees(arr, target, sMin, sMax, rMin, rMax, tries) {
    var guard = 0;
    while (arr.length < target && guard++ < tries) {
      var a2 = rnd() * TAU, r2 = rMin + rnd() * (rMax - rMin);
      tree(arr, Math.cos(a2) * r2, Math.sin(a2) * r2, sMin, sMax);
    }
    return arr.length;
  }
  scatterTrees(out.treesBig, n(FOREST.NOMINAL.treesBig), 1.32, 1.7, 78, 226, 600);
  scatterTrees(out.treesMid, n(FOREST.NOMINAL.treesMid), 0.86, 1.12, 48, 228, 1200);
  scatterTrees(out.treesSmall, n(FOREST.NOMINAL.treesSmall), 0.48, 0.68, 34, 230, 1800);

  /* 이끼 바위 70 */
  var RK = n(FOREST.NOMINAL.rocks), g1 = 0;
  while (out.rocks.length < RK && g1++ < 900) {
    var ra = rnd() * TAU, rr = 24 + rnd() * 200;
    var rx = Math.cos(ra) * rr, rz = Math.sin(ra) * rr;
    if (blocked(rx, rz, 0.5)) continue;
    out.rocks.push({ x: +rx.toFixed(2), z: +rz.toFixed(2), y: +heightAtForest(rx, rz).toFixed(2), s: +(0.5 + rnd() * 1.1).toFixed(3), sy: +(0.72 + rnd() * 0.34).toFixed(3), ry: +(rnd() * TAU).toFixed(3) });
  }
  /* 버섯 등불 56 — 개울 둑 55% + 숲 바닥 45% */
  var MS = n(FOREST.NOMINAL.mushrooms), g2 = 0;
  while (out.mushrooms.length < MS && g2++ < 1400) {
    var mx, mz;
    if (out.mushrooms.length < Math.ceil(MS * 0.55)) {
      mx = (rnd() * 2 - 1) * (FOREST.STREAM_XEND - 12);
      mz = streamZ(mx) + (rnd() < 0.5 ? -1 : 1) * (FOREST.STREAM_HALF + 2.9 + rnd() * 4.5);
    } else {
      var ma = rnd() * TAU, mr = 30 + rnd() * 195;
      mx = Math.cos(ma) * mr; mz = Math.sin(ma) * mr;
    }
    if (blocked(mx, mz, 0.2)) continue;
    out.mushrooms.push({ x: +mx.toFixed(2), z: +mz.toFixed(2), y: +heightAtForest(mx, mz).toFixed(2), s: +(0.65 + rnd() * 0.85).toFixed(3), ry: +(rnd() * TAU).toFixed(3), col: out.mushrooms.length % 4 });
  }
  /* 쓰러진 고목 14 */
  var LG = n(FOREST.NOMINAL.logs), g3 = 0;
  while (out.logs.length < LG && g3++ < 300) {
    var la = rnd() * TAU, lr = 34 + rnd() * 188;
    var lx = Math.cos(la) * lr, lz = Math.sin(la) * lr;
    if (blocked(lx, lz, 3.5)) continue;
    out.logs.push({ x: +lx.toFixed(2), z: +lz.toFixed(2), y: +heightAtForest(lx, lz).toFixed(2), s: +(0.85 + rnd() * 0.45).toFixed(3), ry: +(rnd() * TAU).toFixed(3) });
  }
  /* 숲 관문 나무 아치 10 */
  var AR = n(FOREST.NOMINAL.arches);
  for (var ar = 0; ar < AR; ar++) {
    var aa = ar / AR * TAU + 0.41 + rnd() * 0.18;
    var arr2 = 84 + (ar % 4) * 32 + rnd() * 12;
    var ax = Math.cos(aa) * arr2, az = Math.sin(aa) * arr2;
    if (blocked(ax, az, 4)) continue;
    out.arches.push({ x: +ax.toFixed(2), z: +az.toFixed(2), y: +(heightAtForest(ax, az) - 0.1).toFixed(2), sx: +(5.2 + rnd() * 3.4).toFixed(2), sy: +(4.6 + rnd() *2.6).toFixed(2), sz: +(3.4 + rnd() * 1.8).toFixed(2), ry: +(aa + Math.PI / 2 + (rnd() - 0.5) * 0.6).toFixed(3) });
  }

  out.counts = {
    treesBig: out.treesBig.length, treesMid: out.treesMid.length, treesSmall: out.treesSmall.length,
    trees: out.treesBig.length + out.treesMid.length + out.treesSmall.length,
    rocks: out.rocks.length, mushrooms: out.mushrooms.length, logs: out.logs.length, arches: out.arches.length,
    fireflies: low ? 96 : FOREST.NOMINAL.fireflies, groves: out.groves.length
  };
  return out;
}

function planPond(opts) {
  opts = opts || {};
  var low = !!opts.low;
  var rnd = mulberry32(opts.seed != null ? opts.seed : POND.SEED);
  function n(v) { return low ? Math.max(1, Math.round(v * 0.6)) : v; }
  function nearCorridor(x, z) { return Math.abs(x - stoneLineX(z)) < 3.6; }
  function nearSpawn(x, z) { return Math.abs(x) < 9 && z > 58; }
  var out = { stones: [], lotus: [], willows: [], lanterns: [], reeds: [] };

  /* 징검다리 돌 24 — 남쪽 호숫가(z=70) → 중앙 달빛 섬(z=12.5). 저사양도 유지(보행 필수) */
  for (var sz = POND.STONE_Z1; sz >= POND.STONE_Z0 - 0.01; sz -= POND.STONE_STEP) {
    out.stones.push({ x: +stoneLineX(sz).toFixed(2), z: +sz.toFixed(2), y: 0.08, s: +(0.86 + rnd() * 0.2).toFixed(3), ry: +(rnd() * TAU).toFixed(3) });
  }
  /* 연꽃/수련 군락 72 — 호수 안(반경 12~65m), 징검다리 돌길 회피 */
  var LT = n(POND.NOMINAL.lotus), g1 = 0;
  while (out.lotus.length < LT && g1++ < 1800) {
    var la = rnd() * TAU, lr = 12 + rnd() * 52;
    if (out.lotus.length % 2 === 0) lr = 46 + rnd() * 18;                    /* 절반은 호숫가 군락 */
    var lx = Math.cos(la) * lr, lz = Math.sin(la) * lr;
    if (lr > POND.LAKE_R - 3) continue;
    if (nearCorridor(lx, lz)) continue;
    out.lotus.push({ x: +lx.toFixed(2), z: +lz.toFixed(2), y: 0.1, s: +(0.7 + rnd() * 0.8).toFixed(3), ry: +(rnd() * TAU).toFixed(3), col: out.lotus.length % 3 });
  }
  /* 버드나무 실루엣 44 — 호숫가 70% + 외곽 30% */
  var WL = n(POND.NOMINAL.willows), g2 = 0;
  while (out.willows.length < WL && g2++ < 900) {
    var wa = rnd() * TAU;
    var wr = out.willows.length < Math.ceil(WL * 0.7) ? POND.LAKE_R + 5 + rnd() * 17 : 104 + rnd() * 82;
    var wx = Math.cos(wa) * wr, wz = Math.sin(wa) * wr;
    if (nearSpawn(wx, wz)) continue;
    if (Math.hypot(wx, wz) > POND.R - 12) continue;
    if (Math.hypot(wx, wz - 84) < 16) continue;
    out.willows.push({ x: +wx.toFixed(2), z: +wz.toFixed(2), y: +heightAtPond(wx, wz).toFixed(2), s: +(0.9 + rnd() * 0.7).toFixed(3), sy: +(0.9 + rnd() * 0.3).toFixed(3), ry: +(rnd() * TAU).toFixed(3) });
  }
  /* 밤 등불 관문 19 — 호숫가 둘레 13기 + 입구 길 양쪽 6기 */
  var ringN = 14;
  for (var i = 0; i < ringN; i++) {
    var ga = i / ringN * TAU + 0.22;
    var gx = Math.cos(ga) * (POND.LAKE_R + 2.6), gz = Math.sin(ga) * (POND.LAKE_R + 2.6);
    if (Math.abs(gx) < 9 && gz > 55) continue;                               /* 입구 쪽 제외 */
    out.lanterns.push({ x: +gx.toFixed(2), z: +gz.toFixed(2), y: +heightAtPond(gx, gz).toFixed(2), s: +(0.9 + rnd() * 0.25).toFixed(3), ry: +(ga + Math.PI).toFixed(3) });
  }
  var pathZ = [70, 76, 82];
  for (var pz = 0; pz < pathZ.length; pz++) {
    for (var sgn = -1; sgn <= 1; sgn += 2) {
      var px = sgn * 4.6, pzz = pathZ[pz];
      if (Math.hypot(px - POND.PORTAL.x, pzz - POND.PORTAL.z) < 5.2) continue; /* 포탈 기단과 겹침 방지 */
      out.lanterns.push({ x: px, z: pzz, y: +heightAtPond(px, pzz).toFixed(2), s: 1.05, ry: sgn > 0 ? -Math.PI / 2 : Math.PI / 2 });
    }
  }
  /* 갈대 64 — 호숫가 얕은 둑(r 68.4~71.8), 입구 진입로 회피 */
  var RD = n(POND.NOMINAL.reeds), g3 = 0;
  while (out.reeds.length < RD && g3++ < 1200) {
    var ra = rnd() * TAU, rr = POND.LAKE_R + 0.4 + rnd() * 3.4;
    var rx = Math.cos(ra) * rr, rz = Math.sin(ra) * rr;
    if (Math.abs(rx) < 6 && rz > 62) continue;
    out.reeds.push({ x: +rx.toFixed(2), z: +rz.toFixed(2), y: 0.06, s: +(0.75 + rnd() * 0.6).toFixed(3), ry: +(rnd() * TAU).toFixed(3) });
  }

  out.counts = {
    stones: out.stones.length, lotus: out.lotus.length, willows: out.willows.length,
    lanterns: out.lanterns.length, reeds: out.reeds.length, stardust: low ? 96 : POND.NOMINAL.stardust
  };
  return out;
}

/* ================================================================ 4) 상태 */
var active = null;        /* 이 모듈이 활성화한 구역 id ('forest' | 'pond' | null) */
var saved = null;         /* 마을 복귀 스냅샷 */
var built = {};           /* id -> 빌드 결과 */
var bannerTimer = null;
var HOOKED = { update: false, canWalk: false, push: false, find: false, ctx: false, labels: false, zoneInfo: false, fast: false, mini: false, hubCards: false, hubEnter: false, wmOpen: false, events: false, wildPause: false, toast: false };
var state = { enters: 0, leaves: 0, builds: 0, frames: 0, errors: 0, hookErrors: 0, lastError: '', lastEnterAt: 0, lastLeaveAt: 0, banners: 0, css: false };

function now() { return (typeof Date !== 'undefined' && Date.now) ? Date.now() : 0; }
function toast(msg, tone) { try { if (D.UI && typeof D.UI.toast === 'function') D.UI.toast(msg, tone || 'good'); } catch (e) {} }

/* ================================================================ 5) DOM — CSS 주입 · 진입 배너 */
function installCss() {
  if (!doc || !doc.createElement) return false;
  try {
    if (doc.getElementById(CSS_ID)) { state.css = true; return true; }
    var st = doc.createElement('style');
    st.id = CSS_ID;
    st.textContent = [
      '#v174zBanner{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 66px);transform:translate(-50%,-10px);opacity:0;pointer-events:none;z-index:57;transition:opacity .45s ease,transform .45s ease;max-width:92vw;}',
      '#v174zBanner.on{opacity:1;transform:translate(-50%,0);}',
      '#v174zBanner .v174z-ban-in{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 30px 9px;background:linear-gradient(180deg,rgba(24,31,44,.95),rgba(14,19,29,.95));border-top:1px solid rgba(231,200,115,.92);border-bottom:1px solid rgba(231,200,115,.55);border-radius:4px;box-shadow:0 10px 26px rgba(0,0,0,.42),inset 0 0 0 1px rgba(231,200,115,.12);}',
      '#v174zBanner .v174z-ban-kicker{font-size:10px;font-weight:700;letter-spacing:.26em;color:#e7c873;line-height:1.2;white-space:nowrap;}',
      '#v174zBanner .v174z-ban-name{font-size:18px;font-weight:800;letter-spacing:.06em;color:#f7f2e3;line-height:1.25;text-shadow:0 1px 6px rgba(0,0,0,.5);}',
      '#v174zBanner .v174z-ban-sub{font-size:10.5px;font-weight:600;letter-spacing:.08em;color:#c6d2e2;line-height:1.2;white-space:nowrap;}',
      '#v174zBanner .v174z-ban-name:before,#v174zBanner .v174z-ban-name:after{content:"";display:inline-block;width:18px;height:1px;background:linear-gradient(90deg,rgba(231,200,115,0),rgba(231,200,115,.9));vertical-align:middle;margin:0 8px;}',
      '#v174zBanner .v174z-ban-name:after{transform:scaleX(-1);}',
      '@media (max-height:560px){#v174zBanner{top:calc(env(safe-area-inset-top,0px) + 38px);}#v174zBanner .v174z-ban-in{padding:5px 22px 6px;}#v174zBanner .v174z-ban-name{font-size:15px;}#v174zBanner .v174z-ban-sub{display:none;}}',
      '.v174z-new{display:inline-block;font-style:normal;font-size:9px;font-weight:800;letter-spacing:.06em;color:#2a2110;background:#e7c873;border-radius:4px;padding:0 4px;margin-left:4px;vertical-align:middle;line-height:1.5;}'
    ].join('\n');
    var host = doc.head || doc.documentElement || doc.body;
    if (!host || !host.appendChild) return false;
    host.appendChild(st);
    state.css = true;
    return true;
  } catch (e) { state.hookErrors++; return false; }
}

function ensureBanner() {
  if (!doc || !doc.body || !doc.createElement) return null;
  var el = doc.getElementById(BANNER_ID);
  if (el) return el;
  try {
    el = doc.createElement('div');
    el.id = BANNER_ID;
    el.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(el);
    return el;
  } catch (e) { return null; }
}

function showBanner(z) {
  if (!z) return false;
  if (!state.css) installCss();
  var el = ensureBanner();
  if (!el) return false;
  try {
    el.innerHTML = '<div class="v174z-ban-in"><span class="v174z-ban-kicker">NEW ZONE · Lv.' + z.lv[0] + '–' + z.lv[1] + '</span><b class="v174z-ban-name">' + escHtml(z.ko) + '</b><span class="v174z-ban-sub">' + escHtml(z.en) + ' · r=' + z.r + 'm</span></div>';
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    if (bannerTimer) { try { clearTimeout(bannerTimer); } catch (e) {} bannerTimer = null; }
    bannerTimer = setTimeout(function () { try { el.classList.remove('on'); } catch (e) {} bannerTimer = null; }, 2600);
    state.banners++;
    return true;
  } catch (e) { return false; }
}
function hideBanner() {
  try { var el = doc && doc.getElementById(BANNER_ID); if (el) el.classList.remove('on'); } catch (e) {}
  if (bannerTimer) { try { clearTimeout(bannerTimer); } catch (e) {} bannerTimer = null; }
}

/* ================================================================ 6) WorldHub 모달 · 월드 맵 카드 HTML (순수) */
var FOREST_EMBLEM_SVG = '<svg class="v153-wh-emblem" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
  '<defs><linearGradient id="v174f-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d5e48"/><stop offset=".55" stop-color="#77c795"/><stop offset="1" stop-color="#e3f6d4"/></linearGradient>' +
  '<linearGradient id="v174f-gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9a68"/><stop offset="1" stop-color="#1f5a3d"/></linearGradient></defs>' +
  '<rect width="160" height="100" fill="url(#v174f-sky)"/>' +
  '<circle cx="118" cy="26" r="13" fill="#fdf7c8" opacity=".85"/>' +
  '<g fill="#2c7a52"><polygon points="20,78 32,44 44,78"/><polygon points="36,82 50,40 64,82"/><polygon points="96,80 110,46 124,80"/><polygon points="112,84 126,40 140,84"/><polygon points="70,80 82,50 94,80"/></g>' +
  '<g fill="#3f9a6e"><polygon points="32,50 26,66 38,66"/><polygon points="50,46 42,66 58,66"/><polygon points="110,52 103,68 117,68"/><polygon points="126,46 118,66 134,66"/><polygon points="82,56 75,70 89,70"/></g>' +
  '<path d="M0 76 Q40 68 80 74 T160 70 V100 H0 Z" fill="url(#v174f-gnd)"/>' +
  '<path d="M0 84 Q34 78 60 86 T120 84 T160 88 V100 H0 Z" fill="#3fa2c0" opacity=".85"/>' +
  '<g fill="#ffc24d"><circle cx="66" cy="90" r="2.2"/><circle cx="80" cy="92" r="1.8"/><circle cx="98" cy="90" r="2"/><circle cx="118" cy="91" r="1.8"/></g>' +
  '<g fill="#d9ff9a"><circle cx="48" cy="60" r="1.4"/><circle cx="60" cy="56" r="1.2"/><circle cx="102" cy="62" r="1.3"/></g>' +
  '</svg>';
var POND_EMBLEM_SVG = '<svg class="v153-wh-emblem" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
  '<defs><linearGradient id="v174p-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d26"/><stop offset=".6" stop-color="#243a6e"/><stop offset="1" stop-color="#8fa9dc"/></linearGradient>' +
  '<radialGradient id="v174p-wat" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#9fbdf0"/><stop offset="1" stop-color="#1f3f78"/></radialGradient></defs>' +
  '<rect width="160" height="100" fill="url(#v174p-sky)"/>' +
  '<circle cx="120" cy="22" r="14" fill="#f2f5ff"/><circle cx="115" cy="19" r="4" fill="#dfe6ff" opacity=".7"/>' +
  '<g fill="#eaf0ff"><circle cx="24" cy="16" r="1.4"/><circle cx="48" cy="28" r="1.1"/><circle cx="74" cy="12" r="1.2"/><circle cx="98" cy="30" r="1"/><circle cx="140" cy="40" r="1.2"/><circle cx="36" cy="40" r="1"/></g>' +
  '<path d="M0 58 Q30 50 60 56 T120 52 T160 58 V100 H0 Z" fill="#243a63"/>' +
  '<ellipse cx="80" cy="80" rx="64" ry="20" fill="url(#v174p-wat)"/>' +
  '<ellipse cx="80" cy="80" rx="30" ry="8" fill="#dbe7ff" opacity=".35"/>' +
  '<polygon points="18,62 14,82 22,82" fill="#1e3158"/><ellipse cx="18" cy="58" rx="10" ry="7" fill="#1e3158"/>' +
  '<ellipse cx="22" cy="58" rx="9" ry="6" fill="#2b4a78"/><ellipse cx="14" cy="58" rx="6" ry="5" fill="#35588a"/>' +
  '<g fill="#ffd27a"><circle cx="36" cy="64" r="2"/><circle cx="124" cy="64" r="2"/><circle cx="70" cy="94" r="1.8"/><circle cx="92" cy="95" r="1.8"/></g>' +
  '<g fill="#f4a8d8"><ellipse cx="58" cy="84" rx="5" ry="2"/><ellipse cx="104" cy="86" rx="5" ry="2"/><ellipse cx="80" cy="90" rx="4" ry="1.8"/></g>' +
  '<g fill="#c9d8ff"><ellipse cx="76" cy="76" rx="3" ry="1.6"/><ellipse cx="84" cy="72" rx="3" ry="1.6"/><ellipse cx="80" cy="68" rx="3" ry="1.6"/></g>' +
  '</svg>';

function zoneHubCardHTML(id, current) {
  var z = Z.getZone(id);
  if (!z) return '';
  var forest = id === 'forest';
  var style = forest ? '--v153-c:#2F8F5B;--v153-g1:#8FE8B0;--v153-g2:#1E6B45' : '--v153-c:#3D9BE9;--v153-g1:#A9C8FF;--v153-g2:#1F3A7A';
  return '<button type="button" class="v153-wh-card v174z-hubcard' + (current ? ' current' : '') + '" role="listitem"' +
    ' ' + ZONE_ATTR + '="' + id + '" data-kind="field"' +
    ' style="' + style + '"' +
    (current ? ' aria-current="true"' : '') +
    ' aria-label="' + escHtml(z.ko + ' — ' + z.desc) + '">' +
    '<span class="v153-wh-thumb">' + (forest ? FOREST_EMBLEM_SVG : POND_EMBLEM_SVG) + '</span>' +
    '<span class="v153-wh-info">' +
      '<span class="v153-wh-namerow">' +
        '<span class="v153-wh-tag ready">' + escHtml(z.badge) + '</span>' +
        (current ? '<span class="v153-wh-cur">현재</span>' : '') +
      '</span>' +
      '<b class="v153-wh-name">' + escHtml(z.ko) + '</b>' +
      '<span class="v153-wh-desc">r=' + z.r + 'm · Lv.' + z.lv[0] + '~' + z.lv[1] + '</span>' +
    '</span>' +
  '</button>';
}
function zoneWorldMapCardHTML(id, current) {
  var z = Z.getZone(id);
  if (!z) return '';
  var forest = id === 'forest';
  var img = forest ? 'assets/artpack/milestones/forest_badge.webp?v=174' : 'assets/artpack/suika/moonflower.webp?v=174';
  var pin = forest ? '#2F8F5B' : '#3D9BE9';
  return '<button type="button" class="v63-wm-card v174z-wmcard' + (current ? ' is-here' : '') + '"' +
    ' ' + ZONE_ATTR + '="' + id + '" style="--pin:' + pin + '"' +
    ' aria-label="' + escHtml(z.ko + ' — r=' + z.r + 'm 신규 대형 구역 워프') + '">' +
    '<img src="' + img + '" alt="" draggable="false">' +
    '<span><b>' + escHtml(z.ko) + '<em class="v174z-new">NEW</em></b><small>r=' + z.r + 'm · 신규 대형 구역 · Lv.' + z.lv[0] + '~' + z.lv[1] + '</small></span>' +
  '</button>';
}
function forestHubCardHTML(current) { return zoneHubCardHTML('forest', current); }
function pondHubCardHTML(current) { return zoneHubCardHTML('pond', current); }
function forestWorldMapCardHTML(current) { return zoneWorldMapCardHTML('forest', current); }
function pondWorldMapCardHTML(current) { return zoneWorldMapCardHTML('pond', current); }
function hubCardsHTML(currentId) { return zoneHubCardHTML('forest', currentId === 'forest') + zoneHubCardHTML('pond', currentId === 'pond'); }
function worldMapCardsHTML(currentId) { return zoneWorldMapCardHTML('forest', currentId === 'forest') + zoneWorldMapCardHTML('pond', currentId === 'pond'); }

/* ================================================================ 7) 지오메트리 헬퍼 (버텍스 컬러 병합) */
function mergeGeos(parts) {
  var pos = [], nor = [], uv = [], col = [];
  var m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  for (var i = 0; i < parts.length; i++) {
    var part = parts[i];
    var g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    e.set(part.rx || 0, part.ry || 0, part.rz || 0); q.setFromEuler(e);
    v.set(part.x || 0, part.y || 0, part.z || 0);
    s.set(part.sx != null ? part.sx : 1, part.sy != null ? part.sy : 1, part.sz != null ? part.sz : 1);
    m.compose(v, q, s);
    g.applyMatrix4(m);
    var p = g.attributes.position, nn = g.attributes.normal, u = g.attributes.uv;
    var c = new THREE.Color(part.color != null ? part.color : 0xffffff);
    try { if (c.convertSRGBToLinear) c.convertSRGBToLinear(); } catch (err) {}
    for (var k = 0; k < p.count; k++) {
      pos.push(p.getX(k), p.getY(k), p.getZ(k));
      if (nn) nor.push(nn.getX(k), nn.getY(k), nn.getZ(k)); else nor.push(0, 1, 0);
      if (u) uv.push(u.getX(k), u.getY(k)); else uv.push(0, 0);
      col.push(c.r, c.g, c.b);
    }
  }
  var out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

function buildSkyMaterial(p) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(p.skyTop) }, mid: { value: new THREE.Color(p.skyMid) }, bot: { value: new THREE.Color(p.skyBot) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h,0.0,1.0), 0.55)) : mix(mid, bot, pow(clamp(-h,0.0,1.0), 0.5)); gl_FragColor = vec4(c, 1.0); }'
  });
}

function buildTerrainGeometry(rings, segs, rOut, heightFn, colorHexFn) {
  var pos = [], uv = [], idx = [], col = [];
  var tc = new THREE.Color();
  function pushV(x, z) {
    var h = heightFn(x, z);
    pos.push(x, h, z);
    uv.push(x / 9, z / 9);
    if (colorHexFn) {
      tc.setHex(colorHexFn(x, z, h));
      try { if (tc.convertSRGBToLinear) tc.convertSRGBToLinear(); } catch (e) {}
      col.push(tc.r, tc.g, tc.b);
    }
  }
  pushV(0, 0);
  for (var i = 1; i <= rings; i++) {
    var t = i / rings, r = rOut * Math.pow(t, 1.55);
    for (var j = 0; j < segs; j++) {
      var a = j / segs * TAU;
      pushV(Math.cos(a) * r, Math.sin(a) * r);
    }
  }
  for (var j0 = 0; j0 < segs; j0++) { var j02 = (j0 + 1) % segs; idx.push(0, 1 + j02, 1 + j0); }
  for (var ring = 1; ring < rings; ring++) {
    var a0 = 1 + (ring - 1) * segs, b0 = 1 + ring * segs;
    for (var q = 0; q < segs; q++) {
      var q2 = (q + 1) % segs;
      idx.push(a0 + q, a0 + q2, b0 + q);
      idx.push(a0 + q2, b0 + q2, b0 + q);
    }
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  /* 감기 방향이 아래를 향하면 뒤집는다(노멀 y 합으로 판정) — 위에서 보는 지형은 +y 노멀이어야 한다 */
  try {
    var nrm = geo.attributes.normal, sy = 0;
    for (var k = 0; k < nrm.count; k += 7) sy += nrm.getY(k);
    if (sy < 0) {
      var ia = geo.index.array;
      for (var z0 = 0; z0 < ia.length; z0 += 3) { var tmp = ia[z0 + 1]; ia[z0 + 1] = ia[z0 + 2]; ia[z0 + 2] = tmp; }
      geo.index.needsUpdate = true;
      geo.computeVertexNormals();
    }
  } catch (e) {}
  if (col.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeBoundingSphere();
  return geo;
}

function forestTerrainColor(x, z, h) {
  var r = Math.hypot(x, z);
  if (r > FOREST.RIM_R + 10) return 0x2f5a48;
  if (Math.abs(x) < FOREST.STREAM_XEND && Math.abs(z - streamZ(x)) < 7.2) return 0x3a5a4a;   /* 개울 바닥 짙은 이끼 흙 */
  if (r > FOREST.RIM_R) return 0x35694f;
  var v = Math.sin(x * 0.05) * Math.cos(z * 0.043);
  return v > 0.35 ? 0x58996a : (v < -0.35 ? 0x3f7d56 : 0x4a8a5e);
}
function pondTerrainColor(x, z, h) {
  var r = Math.hypot(x, z);
  if (r <= POND.LAKE_R + 0.5) return r < POND.ISLET_R + 2 ? 0x5a6f9a : 0x223a5c;
  if (r > POND.RIM_R + 10) return 0x1d2c4c;
  if (r > POND.RIM_R) return 0x263a60;
  if (r < POND.LAKE_R + 6) return 0x6a7ea6;                                                 /* 은빛 모래 둑 */
  var v = Math.sin(x * 0.045 + 0.5) * Math.cos(z * 0.04 - 0.3);
  return v > 0.3 ? 0x3d527c : (v < -0.3 ? 0x2c3f66 : 0x34486f);
}

/* ---- 속삭임 숲 지오메트리 ---- */
function buildGreatTreeGeometry() {
  /* 단위 거대 고목(높이 ≈ 9.6m) — 뿌리 플레어 + 줄기 + 5덩이 수관(버텍스 컬러 1콜) */
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(0.62, 1.12, 1.5, 7), y: 0.75, color: 0x4c3a2a },
    { geo: new THREE.CylinderGeometry(0.4, 0.64, 4.8, 7), y: 3.4, color: 0x5e4a36 },
    { geo: new THREE.IcosahedronGeometry(2.35, 0), y: 6.9, color: 0x2c7a52 },
    { geo: new THREE.IcosahedronGeometry(1.85, 0), x: 1.55, y: 5.9, z: 0.5, color: 0x37946a },
    { geo: new THREE.IcosahedronGeometry(1.75, 0), x: -1.5, y: 6.1, z: -0.55, color: 0x27694a },
    { geo: new THREE.IcosahedronGeometry(1.5, 0), x: 0.2, y: 8.35, z: -0.2, color: 0x4aa87a },
    { geo: new THREE.IcosahedronGeometry(1.2, 0), x: -0.7, y: 7.6, z: 1.3, color: 0x3f9a6e }
  ]);
}
function buildMossRockGeometry() {
  return mergeGeos([
    { geo: new THREE.DodecahedronGeometry(1, 0), y: 0.62, sy: 0.85, color: 0x6c7168 },
    { geo: new THREE.DodecahedronGeometry(0.72, 0), x: 0.25, y: 0.95, z: -0.1, sy: 0.45, color: 0x4f9560 }
  ]);
}
function buildLogGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(0.55, 0.64, 6.4, 7), rz: Math.PI / 2, y: 0.6, color: 0x5b4632 },
    { geo: new THREE.BoxGeometry(5.6, 0.2, 0.8), y: 1.12, color: 0x3f8a52 },
    { geo: new THREE.BoxGeometry(1.4, 0.16, 0.7), x: -1.9, y: 1.13, z: 0.1, ry: 0.4, color: 0x4a9c5c }
  ]);
}
function buildRootArchGeometry() {
  return mergeGeos([
    { geo: new THREE.TorusGeometry(1, 0.17, 6, 14, Math.PI), y: 0.02, color: 0x5a4a36 },
    { geo: new THREE.IcosahedronGeometry(0.3, 0), x: -0.62, y: 0.78, color: 0x378f62 },
    { geo: new THREE.IcosahedronGeometry(0.34, 0), x: 0.0, y: 1.02, z: 0.06, color: 0x43a070 },
    { geo: new THREE.IcosahedronGeometry(0.28, 0), x: 0.62, y: 0.78, z: -0.05, color: 0x2f7f58 }
  ]);
}
function buildMushStemGeometry() {
  var g = new THREE.CylinderGeometry(0.15, 0.24, 0.9, 6); g.translate(0, 0.45, 0); return g;
}
function buildMushCapGeometry() {
  var g = new THREE.ConeGeometry(0.58, 0.46, 8); g.translate(0, 1.05, 0); return g;
}
function buildStreamGeometry() {
  /* 숲속 개울 — streamZ(x) 중심선을 따라 흐르는 물결 리본(폭 9.2m) */
  var xEnd = FOREST.STREAM_XEND, N = 64, halfW = FOREST.STREAM_HALF;
  var pos = [], uv = [], idx = [];
  for (var i = 0; i <= N; i++) {
    var x = -xEnd + (2 * xEnd) * (i / N);
    var zc = streamZ(x);
    var slope = (streamZ(x + 1) - streamZ(x - 1)) / 2;
    var len = Math.sqrt(1 + slope * slope);
    var nx = -slope / len, nz = 1 / len;
    var y = forestBaseHeight(x, zc) - 0.6;
    pos.push(x - nx * halfW, y, zc - nz * halfW);
    pos.push(x + nx * halfW, y, zc + nz * halfW);
    uv.push(0, i / N * 8); uv.push(1, i / N * 8);
  }
  for (var j = 0; j < N; j++) {
    var a = j * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/* ---- 달빛 연못 지오메트리 ---- */
function buildSteppingStoneGeometry() {
  var g = new THREE.CylinderGeometry(1, 1.15, 0.42, 7); g.translate(0, 0.21, 0); return g;
}
function buildLotusGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(0.95, 0.95, 0.07, 9), y: 0.035, color: 0x3f9a6e },
    { geo: new THREE.ConeGeometry(0.3, 0.5, 5), y: 0.34, color: 0xf2a6d8 },
    { geo: new THREE.ConeGeometry(0.2, 0.36, 5), x: 0.16, y: 0.44, rz: -0.5, color: 0xf8c8e8 },
    { geo: new THREE.ConeGeometry(0.2, 0.36, 5), x: -0.16, y: 0.44, rz: 0.5, color: 0xf8c8e8 }
  ]);
}
function buildWillowGeometry() {
  /* 단위 버드나무 실루엣(높이 ≈ 5.4m) — 줄기 + 3덩이 수관 + 늘어진 가지 6가닥 */
  var parts = [
    { geo: new THREE.CylinderGeometry(0.28, 0.52, 3.6, 6), y: 1.8, color: 0x3a3350 },
    { geo: new THREE.IcosahedronGeometry(1.85, 0), y: 4.3, sy: 0.72, color: 0x2c4a72 },
    { geo: new THREE.IcosahedronGeometry(1.25, 0), x: 1.35, y: 3.95, sy: 0.68, color: 0x34577f },
    { geo: new THREE.IcosahedronGeometry(1.2, 0), x: -1.3, y: 4.05, sy: 0.7, color: 0x263f66 }
  ];
  for (var i = 0; i < 6; i++) {
    var a = i / 6 * TAU + 0.26;
    parts.push({ geo: new THREE.ConeGeometry(0.16, 2.9, 4), x: Math.cos(a) * 1.7, y: 3.1, z: Math.sin(a) * 1.7, rx: Math.PI - Math.sin(a) * 0.16, rz: Math.cos(a) * 0.16, color: i % 2 ? 0x35587f : 0x2b466e });
  }
  return mergeGeos(parts);
}
function buildLanternPostGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(0.1, 0.16, 2.5, 5), y: 1.25, color: 0x2c3550 },
    { geo: new THREE.BoxGeometry(0.7, 0.1, 0.14), x: 0.26, y: 2.5, color: 0x2c3550 },
    { geo: new THREE.CylinderGeometry(0.2, 0.26, 0.12, 6), y: 0.06, color: 0x1f2740 }
  ]);
}
function buildLanternOrbGeometry() {
  var g = new THREE.SphereGeometry(0.28, 8, 6); g.translate(0.52, 2.28, 0); return g;
}
function buildReedGeometry() {
  return mergeGeos([
    { geo: new THREE.ConeGeometry(0.085, 1.7, 4), y: 0.85, color: 0x4e8a76 },
    { geo: new THREE.ConeGeometry(0.075, 1.45, 4), x: 0.22, z: 0.12, rz: -0.12, y: 0.72, color: 0x5c9a84 },
    { geo: new THREE.ConeGeometry(0.07, 1.25, 4), x: -0.2, z: -0.1, rz: 0.14, y: 0.62, color: 0x46806e },
    { geo: new THREE.ConeGeometry(0.07, 1.55, 4), x: 0.05, z: -0.24, rx: 0.1, y: 0.78, color: 0x68a88e }
  ]);
}

function buildPortalBaseGeometry(c) {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(3.3, 3.7, 0.42, 12), y: 0.21, color: c.base },
    { geo: new THREE.CylinderGeometry(2.5, 2.6, 0.14, 12), y: 0.48, color: c.top },
    { geo: new THREE.BoxGeometry(0.8, 3.8, 0.8), x: -3.25, y: 2.1, color: c.pillar },
    { geo: new THREE.BoxGeometry(0.8, 3.8, 0.8), x: 3.25, y: 2.1, color: c.pillar },
    { geo: new THREE.ConeGeometry(0.62, 1.4, 5), x: -3.25, y: 4.7, color: c.spire },
    { geo: new THREE.ConeGeometry(0.62, 1.4, 5), x: 3.25, y: 4.7, color: c.spire }
  ]);
}
function buildPortalNode(prefix, colors, px, py, pz) {
  var grp = new THREE.Group();
  grp.name = prefix + '_portal'; grp.position.set(px, py, pz);
  var base = new THREE.Mesh(buildPortalBaseGeometry(colors), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55, metalness: 0.1, flatShading: true, envMapIntensity: 0.7 }));
  base.name = prefix + '_portalBase'; base.castShadow = true; base.receiveShadow = true; base.frustumCulled = false;
  grp.add(base);
  var ring = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.24, 8, 30), new THREE.MeshStandardMaterial({ color: colors.ring, emissive: colors.ringEm, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.2 }));
  ring.position.y = 3.6; ring.name = prefix + '_portalRing'; ring.frustumCulled = false;
  grp.add(ring);
  var disc = new THREE.Mesh(new THREE.CircleGeometry(2.52, 30), new THREE.MeshBasicMaterial({ color: colors.disc, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
  disc.position.set(0, 3.6, 0.02); disc.name = prefix + '_portalDisc'; disc.frustumCulled = false;
  grp.add(disc);
  return { grp: grp, base: base, ring: ring, disc: disc };
}

function isLowSpec() {
  try { return (W.quality === 'low' || W.quality === 'ultra' || W.lowFps === true || (W.particleScale != null && W.particleScale <= 0.5)); } catch (e) { return false; }
}

function makePlaceInstanced(group, prefix) {
  var dummy = new THREE.Object3D(), col = new THREE.Color();
  return function placeInstanced(geo, mat, list, opts) {
    opts = opts || {};
    if (!list.length) return null;
    var mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.name = opts.name || (prefix + '_inst');
    mesh.frustumCulled = false;
    mesh.castShadow = !!opts.cast; mesh.receiveShadow = !!opts.receive;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      dummy.position.set(it.x, it.y || 0, it.z);
      dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      if (opts.mode === 'box3') dummy.scale.set(it.sx, it.sy, it.sz);
      else { var us = it.s || 1; dummy.scale.set(us, us * (it.sy || 1), us); }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (opts.colors) {
        col.setHex(opts.colors[(it.col != null ? it.col : i) % opts.colors.length]);
        try { if (col.convertSRGBToLinear) col.convertSRGBToLinear(); } catch (er) {}
        mesh.setColorAt(i, col);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (opts.colors && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
    return mesh;
  };
}

/* ================================================================ 8) 속삭임 숲 빌드 (Lazy · 첫 진입 때 1회) */
function buildForestZone(scene, Fd) {
  if (built.forest) return built.forest;
  if (!THREE) return null;
  scene = scene || (W.field && W.field.scene);
  Fd = Fd || W.field;
  if (!scene) return null;
  var zone = Z.getZone('forest');
  var p = zone.palette;
  var low = isLowSpec();
  var plan = planForest({ low: low });
  var prefix = 'v174forest';
  var group = new THREE.Group();
  group.name = 'v174Zone-forest';
  group.visible = false;

  /* ---- ① 스카이 돔 ---- */
  var sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), buildSkyMaterial(p));
  sky.name = prefix + '_sky'; sky.frustumCulled = false; sky.renderOrder = -2;
  group.add(sky);

  /* ---- ② 지형 원반 r=268 + 버텍스 컬러 ---- */
  var segs = low ? 48 : 60, rings = low ? 36 : 44;
  var terrain = new THREE.Mesh(buildTerrainGeometry(rings, segs, FOREST.OUT_R, heightAtForest, forestTerrainColor),
    new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.35 }));
  terrain.name = prefix + '_terrain'; terrain.frustumCulled = false; terrain.receiveShadow = true;
  group.add(terrain);

  /* ---- ③ 숲속 개울 ---- */
  var stream = new THREE.Mesh(buildStreamGeometry(), new THREE.MeshStandardMaterial({ color: 0x5ab6d0, roughness: 0.16, metalness: 0.18, transparent: true, opacity: 0.84, envMapIntensity: 1.3, side: THREE.DoubleSide, emissive: 0x123c4a, emissiveIntensity: 0.25 }));
  stream.name = prefix + '_stream'; stream.frustumCulled = false; stream.receiveShadow = true;
  group.add(stream);

  var placeInstanced = makePlaceInstanced(group, prefix);

  /* ---- ④ 거대 고목 3단 군락 (3콜) ---- */
  var treeGeo = buildGreatTreeGeometry();
  var treeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0.0, flatShading: true, envMapIntensity: 0.3 });
  var treesSmall = placeInstanced(treeGeo, treeMat, plan.treesSmall, { name: prefix + '_treesSmall', cast: true });
  var treesMid = placeInstanced(treeGeo, treeMat, plan.treesMid, { name: prefix + '_treesMid', cast: true });
  var treesBig = placeInstanced(treeGeo, treeMat, plan.treesBig, { name: prefix + '_treesBig', cast: true });

  /* ---- ⑤ 이끼 바위 (1콜) ---- */
  var rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9, metalness: 0.0, flatShading: true, envMapIntensity: 0.3 });
  var rocks = placeInstanced(buildMossRockGeometry(), rockMat, plan.rocks, { name: prefix + '_rocks', cast: true });

  /* ---- ⑥ 쓰러진 고목 (1콜) ---- */
  var logMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.88, flatShading: true, envMapIntensity: 0.3 });
  var logs = placeInstanced(buildLogGeometry(), logMat, plan.logs, { name: prefix + '_logs', cast: true });

  /* ---- ⑦ 숲 관문 나무 아치 (1콜) ---- */
  var archMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.86, flatShading: true, envMapIntensity: 0.3 });
  var arches = placeInstanced(buildRootArchGeometry(), archMat, plan.arches, { name: prefix + '_arches', cast: true, mode: 'box3' });

  /* ---- ⑧ 버섯 등불 — 줄기 1콜 + 발광 갓 1콜(호박/녹금) ---- */
  var mushStemMat = new THREE.MeshStandardMaterial({ color: 0xe6dab8, roughness: 0.8, flatShading: true, envMapIntensity: 0.3 });
  var mushStems = placeInstanced(buildMushStemGeometry(), mushStemMat, plan.mushrooms, { name: prefix + '_mushStems' });
  var mushCapMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  var mushCaps = placeInstanced(buildMushCapGeometry(), mushCapMat, plan.mushrooms, { name: prefix + '_mushCaps', colors: [0xffb347, 0xffd06a, 0xa8e05a, 0xffc04d] });

  /* ---- ⑨ 반딧불이 입자 1콜 (InstancedMesh 140 · 플레이어 주변 랩 · DynamicDrawUsage) ---- */
  var FF_N = plan.counts.fireflies;
  var ffMat = new THREE.MeshBasicMaterial({ color: 0xd8ff8c, transparent: true, opacity: 0.92, depthWrite: false });
  var fireflies = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.08, 0), ffMat, FF_N);
  fireflies.name = prefix + '_fireflies'; fireflies.frustumCulled = false;
  try { if (THREE.DynamicDrawUsage && fireflies.instanceMatrix && fireflies.instanceMatrix.setUsage) fireflies.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } catch (e) {}
  var ffData = [];
  var frnd = mulberry32(0xF1E5F11E);
  var fdummy = new THREE.Object3D();
  for (var fi = 0; fi < FF_N; fi++) {
    var fq = { x: FOREST.SPAWN.x + (frnd() * 2 - 1) * 16, y: 0.6 + frnd() * 6.4, z: FOREST.SPAWN.z + (frnd() * 2 - 1) * 16, ph: frnd() * TAU, sp: 0.7 + frnd() * 0.9, s: 0.65 + frnd() * 0.9 };
    ffData.push(fq);
    fdummy.position.set(fq.x, fq.y, fq.z); fdummy.rotation.set(0, fq.ph, 0); fdummy.scale.set(fq.s, fq.s, fq.s); fdummy.updateMatrix();
    fireflies.setMatrixAt(fi, fdummy.matrix);
  }
  fireflies.instanceMatrix.needsUpdate = true;
  group.add(fireflies);

  /* ---- ⑩ 마을 귀환 포탈 (기단·링·문 3콜) ---- */
  var portalY = heightAtForest(FOREST.PORTAL.x, FOREST.PORTAL.z);
  var portal = buildPortalNode(prefix, { base: 0x7a6a52, top: 0xcfd8a0, pillar: 0x6b5236, spire: 0xbfe86a, ring: 0xc8f59a, ringEm: 0x6fdc7c, disc: 0xcff7c0 }, FOREST.PORTAL.x, portalY, FOREST.PORTAL.z);
  group.add(portal.grp);

  scene.add(group);

  var stats = computeStats(group, zone, {
    low: low,
    counts: plan.counts,
    perMesh: { treesSmall: plan.counts.treesSmall, treesMid: plan.counts.treesMid, treesBig: plan.counts.treesBig, rocks: plan.counts.rocks, logs: plan.counts.logs, arches: plan.counts.arches, mushrooms: plan.counts.mushrooms, fireflies: plan.counts.fireflies },
    extra: { playRadius: FOREST.PLAY_R, terrainOutRadius: FOREST.OUT_R, streamHalf: FOREST.STREAM_HALF }
  });

  var b = {
    zone: 'forest', group: group, palette: p, low: low, plan: plan,
    fog: new THREE.FogExp2(p.fog, p.fogDensity),
    sky: sky, terrain: terrain, stream: stream,
    treesSmall: treesSmall, treesMid: treesMid, treesBig: treesBig, rocks: rocks, logs: logs, arches: arches,
    mushStems: mushStems, mushCaps: mushCaps,
    fx: { kind: 'fireflies', mesh: fireflies, data: ffData, t: 0 },
    portal: { grp: portal.grp, ring: portal.ring, disc: portal.disc, x: FOREST.PORTAL.x, z: FOREST.PORTAL.z, y: portalY },
    stats: stats
  };
  built.forest = b;
  state.builds++;
  return b;
}

/* ================================================================ 9) 달빛 연못 빌드 (Lazy · 첫 진입 때 1회) */
function buildPondZone(scene, Fd) {
  if (built.pond) return built.pond;
  if (!THREE) return null;
  scene = scene || (W.field && W.field.scene);
  Fd = Fd || W.field;
  if (!scene) return null;
  var zone = Z.getZone('pond');
  var p = zone.palette;
  var low = isLowSpec();
  var plan = planPond({ low: low });
  var prefix = 'v174pond';
  var group = new THREE.Group();
  group.name = 'v174Zone-pond';
  group.visible = false;

  /* ---- ① 스카이 돔 ---- */
  var sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), buildSkyMaterial(p));
  sky.name = prefix + '_sky'; sky.frustumCulled = false; sky.renderOrder = -2;
  group.add(sky);

  /* ---- ② 지형 원반 r=228 (호수 바닥·달빛 섬·은빛 둑·밤 숲벽) ---- */
  var segs = low ? 48 : 60, rings = low ? 36 : 44;
  var terrain = new THREE.Mesh(buildTerrainGeometry(rings, segs, POND.OUT_R, heightAtPond, pondTerrainColor),
    new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.35 }));
  terrain.name = prefix + '_terrain'; terrain.frustumCulled = false; terrain.receiveShadow = true;
  group.add(terrain);

  /* ---- ③ 중앙 월광 호수 r=68m + 은빛 얕은 둑 + 달빛 반사 ---- */
  var water = new THREE.Mesh(new THREE.CircleGeometry(POND.LAKE_R, 56), new THREE.MeshStandardMaterial({ color: 0x3e6ea8, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.9, envMapIntensity: 1.7, emissive: 0x142c5c, emissiveIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.08; water.name = prefix + '_water'; water.frustumCulled = false; water.receiveShadow = true;
  group.add(water);
  var rim = new THREE.Mesh(new THREE.RingGeometry(POND.LAKE_R, POND.LAKE_R + 3.4, 56), new THREE.MeshStandardMaterial({ color: 0xbcd3ff, roughness: 0.6, transparent: true, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.06; rim.name = prefix + '_shallowRim'; rim.frustumCulled = false;
  group.add(rim);
  var moonReflect = new THREE.Mesh(new THREE.CircleGeometry(24, 40), new THREE.MeshBasicMaterial({ color: 0xdfe9ff, transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending }));
  moonReflect.rotation.x = -Math.PI / 2; moonReflect.position.set(-16, 0.1, -14); moonReflect.name = prefix + '_moonReflect'; moonReflect.frustumCulled = false;
  group.add(moonReflect);

  var placeInstanced = makePlaceInstanced(group, prefix);

  /* ---- ④ 징검다리 돌 24 (1콜) — 남쪽 호숫가 z=70 → 중앙 달빛 섬 ---- */
  var stoneMat = new THREE.MeshStandardMaterial({ color: 0x8f9bc0, roughness: 0.72, metalness: 0.05, flatShading: true, emissive: 0x1a2648, emissiveIntensity: 0.25 });
  var stones = placeInstanced(buildSteppingStoneGeometry(), stoneMat, plan.stones, { name: prefix + '_stones', cast: true });

  /* ---- ⑤ 연꽃/수련 군락 72 (1콜) ---- */
  var lotusMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.78, flatShading: true, emissive: 0x2a1c3e, emissiveIntensity: 0.22, envMapIntensity: 0.4 });
  var lotus = placeInstanced(buildLotusGeometry(), lotusMat, plan.lotus, { name: prefix + '_lotus' });

  /* ---- ⑥ 버드나무 실루엣 44 (1콜) ---- */
  var willowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.86, flatShading: true, envMapIntensity: 0.3 });
  var willows = placeInstanced(buildWillowGeometry(), willowMat, plan.willows, { name: prefix + '_willows', cast: true });

  /* ---- ⑦ 밤 등불 관문 — 기둥 19 (1콜) + 등불 구슬 19 (1콜) ---- */
  var postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.7, flatShading: true, envMapIntensity: 0.4 });
  var lanternPosts = placeInstanced(buildLanternPostGeometry(), postMat, plan.lanterns, { name: prefix + '_lanternPosts', cast: true });
  var orbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  var lanternOrbs = placeInstanced(buildLanternOrbGeometry(), orbMat, plan.lanterns, { name: prefix + '_lanternOrbs', colors: [0xffd27a, 0xffbe55, 0xffe29a] });

  /* ---- ⑧ 갈대 64 (1콜) ---- */
  var reedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85, flatShading: true, envMapIntensity: 0.3 });
  var reeds = placeInstanced(buildReedGeometry(), reedMat, plan.reeds, { name: prefix + '_reeds' });

  /* ---- ⑨ 별가루/반딧불 입자 1콜 (InstancedMesh 150 · DynamicDrawUsage) ---- */
  var SD_N = plan.counts.stardust;
  var sdMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.88, depthWrite: false });
  var stardust = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.075, 0), sdMat, SD_N);
  stardust.name = prefix + '_stardust'; stardust.frustumCulled = false;
  try { if (THREE.DynamicDrawUsage && stardust.instanceMatrix && stardust.instanceMatrix.setUsage) stardust.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } catch (e) {}
  var sdData = [];
  var srnd = mulberry32(0x57A2D057);
  var sdummy = new THREE.Object3D();
  for (var si = 0; si < SD_N; si++) {
    var sq = { x: POND.SPAWN.x + (srnd() * 2 - 1) * 16, y: 0.4 + srnd() * 6.6, z: POND.SPAWN.z + (srnd() * 2 - 1) * 16, ph: srnd() * TAU, sp: 0.5 + srnd() * 0.8, s: 0.6 + srnd() * 0.85 };
    sdData.push(sq);
    sdummy.position.set(sq.x, sq.y, sq.z); sdummy.rotation.set(0, sq.ph, 0); sdummy.scale.set(sq.s, sq.s, sq.s); sdummy.updateMatrix();
    stardust.setMatrixAt(si, sdummy.matrix);
  }
  stardust.instanceMatrix.needsUpdate = true;
  group.add(stardust);

  /* ---- ⑩ 마을 귀환 포탈 (기단·링·문 3콜) ---- */
  var portalY = heightAtPond(POND.PORTAL.x, POND.PORTAL.z);
  var portal = buildPortalNode(prefix, { base: 0x5b6f96, top: 0xcfd9ff, pillar: 0x46557a, spire: 0xffe08a, ring: 0xcfe0ff, ringEm: 0x8fb4ff, disc: 0xdfe6ff }, POND.PORTAL.x, portalY, POND.PORTAL.z);
  group.add(portal.grp);

  scene.add(group);

  var stats = computeStats(group, zone, {
    low: low,
    counts: plan.counts,
    perMesh: { stones: plan.counts.stones, lotus: plan.counts.lotus, willows: plan.counts.willows, lanterns: plan.counts.lanterns, reeds: plan.counts.reeds, stardust: plan.counts.stardust },
    extra: { playRadius: POND.PLAY_R, terrainOutRadius: POND.OUT_R, lakeRadius: POND.LAKE_R, isletRadius: POND.ISLET_R }
  });

  var b = {
    zone: 'pond', group: group, palette: p, low: low, plan: plan,
    fog: new THREE.FogExp2(p.fog, p.fogDensity),
    sky: sky, terrain: terrain, water: water, rim: rim, moonReflect: moonReflect,
    stones: stones, lotus: lotus, willows: willows, lanternPosts: lanternPosts, lanternOrbs: lanternOrbs, reeds: reeds,
    fx: { kind: 'stardust', mesh: stardust, data: sdData, t: 0 },
    portal: { grp: portal.grp, ring: portal.ring, disc: portal.disc, x: POND.PORTAL.x, z: POND.PORTAL.z, y: portalY },
    stats: stats
  };
  built.pond = b;
  state.builds++;
  return b;
}

function computeStats(group, zone, extra) {
  var meshes = 0, instN = 0, instances = 0, shadowCasters = 0, tris = 0;
  group.traverse(function (o) {
    if (!o.isMesh) return;
    meshes++;
    if (o.castShadow) shadowCasters++;
    var cnt = o.isInstancedMesh ? o.count : 1;
    if (o.isInstancedMesh) { instN++; instances += o.count; }
    try {
      var g2 = o.geometry; var t3 = g2.index ? g2.index.count / 3 : g2.attributes.position.count / 3;
      tris += Math.round(t3 * cnt);
    } catch (e) {}
  });
  extra = extra || {};
  var st = {
    zone: zone.id, ko: zone.ko, radius: zone.r, playRadius: extra.playRadius || zone.r, low: !!extra.low,
    drawCalls: meshes, meshes: meshes, instancedMeshes: instN, instances: instances,
    shadowCasters: shadowCasters, triangles: tris,
    counts: JSON.parse(JSON.stringify(extra.counts || {})), perMesh: extra.perMesh || {}
  };
  if (extra.extra) for (var k in extra.extra) if (Object.prototype.hasOwnProperty.call(extra.extra, k)) st[k] = extra.extra[k];
  return st;
}

/* ================================================================ 10) 마을 스냅샷 · 가시성 강제 */
function isFxObject(c) {
  var n = c && c.name ? String(c.name) : '';
  return n.indexOf('LowPolyVFX') === 0 || n.indexOf('CPL_') === 0 || n.indexOf('v144_fb_') === 0;
}
function isPartyGroup(c, Fd) {
  var arr = (Fd && Fd.party) || [];
  for (var i = 0; i < arr.length; i++) { var q = arr[i]; if (q && q.pet && q.pet.group === c) return true; }
  return false;
}
function isKeptChild(c, Fd, zoneGroup) {
  if (!c) return false;
  if (c === zoneGroup) return true;
  if (c === Fd.sun || c === Fd.hemi || c === Fd.amb) return true;
  if (Fd.hero && c === Fd.hero.group) return true;
  if (isPartyGroup(c, Fd)) return true;
  if (isFxObject(c)) return true;
  return false;
}
function captureVillage(Fd) {
  var snap = [];
  var ch = Fd.scene.children.slice();
  for (var i = 0; i < ch.length; i++) snap.push({ o: ch[i], v: ch[i].visible });
  return {
    x: Fd.player.x, z: Fd.player.z, y: Fd.player.y || 0, facing: Fd.player.facing,
    camYaw: Fd.camYaw, camPitch: Fd.camPitch, camDist: Fd.camDist, camTouched: Fd.camTouched,
    fog: Fd.scene.fog, pond: Fd.POND, vis: snap
  };
}
function enforceZoneVisibility(Fd, b) {
  var ch = Fd.scene.children;
  for (var i = 0; i < ch.length; i++) {
    var c = ch[i];
    if (!c) continue;
    if (isKeptChild(c, Fd, b.group)) continue;
    if (c.visible) c.visible = false;
  }
}

/* ================================================================ 11) 구역 톤 · 프레임 훅 */
function applyTone(Fd, p) {
  if (!p) return;
  if (Fd.scene.fog && Fd.scene.fog.isFogExp2) { Fd.scene.fog.color.setHex(p.fog); Fd.scene.fog.density = p.fogDensity; }
  if (Fd.sun) {
    Fd.sun.color.setHex(p.sun); Fd.sun.intensity = p.sunInt;
    if (p.sunAz != null && Fd.player) {
      var el = p.sunElev != null ? p.sunElev : 0.52, az = p.sunAz, dist = 30;
      var ox = Math.cos(el) * Math.sin(az) * dist, oy = Math.sin(el) * dist, oz = Math.cos(el) * Math.cos(az) * dist;
      if (typeof W.snapShadowTarget === 'function') { try { W.snapShadowTarget(Fd.sun, Fd.player.x, Fd.player.z, ox, oy, oz); } catch (e) {} }
      else { Fd.sun.position.set(Fd.player.x + ox, oy, Fd.player.z + oz); if (Fd.sun.target) { Fd.sun.target.position.set(Fd.player.x, 0, Fd.player.z); try { if (Fd.sun.target.updateMatrixWorld) Fd.sun.target.updateMatrixWorld(); } catch (e) {} } }
    }
  }
  if (Fd.hemi) { Fd.hemi.color.setHex(p.hemiSky); Fd.hemi.groundColor.setHex(p.hemiGnd); Fd.hemi.intensity = p.hemiInt; }
  if (Fd.amb) { Fd.amb.color.setHex(p.amb); Fd.amb.intensity = p.ambInt; }
  if (W.renderer) { try { W.renderer.toneMappingExposure = p.exposure; } catch (e) {} }
}

function updateFx(b, dt, px, pz) {
  var B = b.fx, m = B.mesh; if (!m) return;
  B.t += dt;
  var arr = B.data, n = arr.length;
  var d = B._d || (B._d = new THREE.Object3D());
  var t = B.t;
  for (var i = 0; i < n; i++) {
    var q = arr[i];
    if (B.kind === 'fireflies') {
      q.x += Math.sin(t * 0.8 + q.ph) * dt * q.sp;
      q.z += Math.cos(t * 0.66 + q.ph * 1.3) * dt * q.sp;
      q.y += Math.sin(t * 1.15 + q.ph * 2.1) * dt * 0.55;
      if (q.y < 0.45) q.y = 0.45 + (i % 5) * 0.06;
      if (q.y > 8) q.y = 7.6 - (i % 4) * 0.1;
    } else {
      q.y += q.sp * dt * 0.5;
      q.x += Math.sin(t * 0.5 + q.ph) * dt * 0.5;
      q.z += Math.cos(t * 0.44 + q.ph) * dt * 0.5;
      if (q.y > 8) { q.y = 0.35 + (i % 6) * 0.08; q.x = px + (((i * 29) % 32) - 16); q.z = pz + (((i * 47) % 32) - 16); }
    }
    var dx = q.x - px, dz = q.z - pz;
    if (dx > 16) q.x -= 32; else if (dx < -16) q.x += 32;
    if (dz > 16) q.z -= 32; else if (dz < -16) q.z += 32;
    var sc = q.s * (0.58 + 0.42 * Math.abs(Math.sin(t * (B.kind === 'fireflies' ? 2.3 : 1.8) + q.ph)));
    d.position.set(q.x, q.y, q.z);
    d.rotation.set(0, q.ph + t * 0.5, 0);
    d.scale.set(sc, sc, sc);
    d.updateMatrix();
    m.setMatrixAt(i, d.matrix);
  }
  m.instanceMatrix.needsUpdate = true;
}

var _mhCtxEl = null;
function hideVillageDom() {
  try {
    var Fd = W.field;
    if (Fd && Fd.boothLayer && Fd.boothLayer.style && Fd.boothLayer.style.display !== 'none') Fd.boothLayer.style.display = 'none';
    if (doc && doc.getElementById) {
      if (!_mhCtxEl || !_mhCtxEl.isConnected) _mhCtxEl = doc.getElementById('v152mhCtx');
      if (_mhCtxEl && _mhCtxEl.classList && _mhCtxEl.classList.contains('show')) _mhCtxEl.classList.remove('show');
    }
  } catch (e) {}
}

/* 마을 updateField 원본 뒤에 매 프레임 실행 — 구역 톤·높이·입자·포탈·가시성 강제 */
function zoneFrame(dt) {
  var Fd = W.field; if (!Fd || !Fd.scene) return;
  var b = built[active]; if (!b) return;
  enforceZoneVisibility(Fd, b);
  applyTone(Fd, b.palette);
  var p = Fd.player;
  /* 지형 높이 — 히어로·동반 펫을 숲 언덕 / 징검다리 돌 위에 올린다 */
  if (Fd.hero && Fd.hero.group) Fd.hero.group.position.y += groundY(active, p.x, p.z);
  if (Fd.party) for (var i = 0; i < Fd.party.length; i++) { var q = Fd.party[i]; if (q && q.pet && q.pet.group) q.pet.group.position.y += groundY(active, q.x, q.z); }
  /* 스카이 돔 = 플레이어 추적(카메라 far 560 안 유지) */
  if (b.sky) b.sky.position.set(p.x, 0, p.z);
  updateFx(b, dt, p.x, p.z);
  try {
    if (b.moonReflect) b.moonReflect.material.opacity = 0.12 + 0.07 * Math.sin(b.fx.t * 1.4);
    if (b.portal.ring) b.portal.ring.rotation.z += dt * 0.35;
    if (b.portal.disc) { b.portal.disc.material.opacity = 0.28 + 0.12 * Math.sin(b.fx.t * 2.4); b.portal.disc.rotation.z -= dt * 0.5; }
  } catch (e) {}
  hideVillageDom();
  state.frames++;
}

/* ================================================================ 12) 구역 진입 / 이탈 */
function portalInfoFor(id) {
  var z = Z.getZone(id); if (!z || !z.portal) return null;
  var Fd = W.field; if (!Fd || !Fd.player) return null;
  var p = Fd.player, po = z.portal;
  var d = Math.hypot(p.x - po.x, p.z - po.z);
  return { zone: id, x: po.x, z: po.z, r: po.ctxR, dist: +d.toFixed(2), inRange: d <= po.ctxR, label: po.ko || '마을로 귀환' };
}

function leaveZone(opts) {
  opts = opts || {};
  if (!active) return { ok: false, reason: 'no-active-zone' };
  var Fd = W.field;
  var prev = active;
  var prevZone = Z.getZone(prev);
  active = null;
  var restorePos = !opts.keepPosition;
  try {
    if (saved && Fd && Fd.scene) {
      if (Fd.scene.fog !== saved.fog) Fd.scene.fog = saved.fog;
      for (var i = 0; i < saved.vis.length; i++) { var en = saved.vis[i]; if (en && en.o) en.o.visible = en.v; }
      Fd.POND = saved.pond;
      if (restorePos && Fd.player) {
        Fd.player.x = saved.x; Fd.player.z = saved.z; Fd.player.y = saved.y; Fd.player.facing = saved.facing;
        Fd.player.vx = 0; Fd.player.vz = 0; Fd.player.vy = 0; Fd.player.jumping = false;
        Fd.camYaw = saved.camYaw; Fd.camPitch = saved.camPitch; Fd.camDist = saved.camDist; Fd.camTouched = saved.camTouched;
        try { if (typeof W.resetFieldCameraAndBasis === 'function') W.resetFieldCameraAndBasis(); } catch (e) {}
      }
    }
  } catch (e) { state.errors++; state.lastError = String(e && e.stack || e); }
  saved = null;
  hideBanner();
  state.leaves++; state.lastLeaveAt = now();
  if (!opts.silent) toast('마을로 돌아왔어요', 'good');
  broadcastZone('village', prev, null);
  return { ok: true, id: 'village', from: prev, ko: prevZone ? prevZone.ko : prev, x: Fd && Fd.player ? +Fd.player.x.toFixed(2) : null, z: Fd && Fd.player ? +Fd.player.z.toFixed(2) : null };
}

function broadcastZone(id, from, z) {
  try {
    if (typeof root.dispatchEvent !== 'function') return;
    var detail = { id: id, from: from, r: z ? z.r : 0, ko: z ? z.ko : '마을 광장', at: now(), source: 'v174zones' };
    var ev = null;
    try { ev = new root.CustomEvent('cpl:zone', { detail: detail }); } catch (e) { ev = null; }
    if (!ev && root.document && root.document.createEvent) { ev = root.document.createEvent('CustomEvent'); ev.initCustomEvent('cpl:zone', false, false, detail); }
    if (ev) root.dispatchEvent(ev);
  } catch (e) {}
}

function enterOurZone(id, opts) {
  opts = opts || {};
  var z = Z.getZone(id);
  if (!z) return { ok: false, id: id, reason: 'unknown-zone' };
  var app = D.app || {};
  if (app.mode !== 'field') {
    try {
      if (app.mode === 'cafe' && typeof app.exitCafe === 'function') app.exitCafe(true);
      else if (app.mode === 'arena' && typeof app.exitArena === 'function') app.exitArena(true);
      else if (app.mode === 'dungeon' && typeof app.exitDungeon === 'function') app.exitDungeon(true);
      else if (app.mode === 'arcade' && typeof app.exitArcade === 'function') app.exitArcade(false);
    } catch (e) {}
  }
  if (app.mode !== 'field') return { ok: false, id: z.id, reason: 'not-field', mode: app.mode };
  var Fd = W.field;
  if (!Fd || !Fd.scene || !Fd.player || !THREE) return { ok: false, id: z.id, reason: 'no-scene' };
  if (active === z.id) {
    showBanner(z);
    return { ok: true, id: z.id, already: true, r: z.r, zone: z };
  }
  var prevOwn = active;
  if (active) leaveZone({ silent: true });
  /* 다른 대형 구역(서리 설원 등)에서 바로 넘어오는 경우 — 먼저 마을 복구 후 진입 */
  var prevZoneId = prevOwn || 'village';
  try {
    var otherZone = (typeof origCurrent === 'function') ? origCurrent.call(Z) : null;
    if (otherZone) {
      if (!prevOwn) prevZoneId = otherZone;
      if (typeof origLeave === 'function') origLeave.call(Z, { silent: true });
    }
  } catch (e) {}
  var b = z.id === 'forest' ? buildForestZone(Fd.scene, Fd) : buildPondZone(Fd.scene, Fd);
  if (!b) return { ok: false, id: z.id, reason: 'build-failed' };

  saved = captureVillage(Fd);
  /* 마을 연못 웨이드 판정 무력화(같은 좌표계라 호수 근처에서 첨벙임 방지) — 이탈 시 복구 */
  try { Fd.POND = { x: 99999, z: 99999, r: 0.001 }; } catch (e) {}
  Fd.scene.fog = b.fog;
  b.group.visible = true;
  active = z.id;
  state.enters++; state.lastEnterAt = now();

  /* 스폰 배치 · 카메라 기준 재정렬 */
  var sp = z.spawn || (z.id === 'forest' ? FOREST.SPAWN : POND.SPAWN);
  Fd.player.x = sp.x; Fd.player.z = sp.z; Fd.player.y = 0; Fd.player.vx = 0; Fd.player.vz = 0; Fd.player.vy = 0; Fd.player.facing = sp.facing; Fd.player.jumping = false;
  try { if (typeof W.resetFieldCameraAndBasis === 'function') W.resetFieldCameraAndBasis(); else if (typeof W.resetCam === 'function') W.resetCam(); } catch (e) {}
  enforceZoneVisibility(Fd, b);
  applyTone(Fd, b.palette);
  if (Fd.hero && Fd.hero.group) Fd.hero.group.position.set(sp.x, groundY(z.id, sp.x, sp.z), sp.z);
  showBanner(z);
  if (!opts.silent) toast((z.id === 'forest' ? '🌲 ' : '🌙 ') + z.ko + ' 도착! · r=' + z.r + 'm 대형 구역 — 입구 포탈로 마을에 돌아와요', 'good');
  broadcastZone(z.id, prevZoneId, z);
  return { ok: true, id: z.id, zone: z, r: z.r, spawn: { x: sp.x, z: sp.z }, built: true, stats: b.stats };
}

/* ---- v173 API 디스패처 (원본은 아래에서 캡처) ---- */
var origEnter = Z.enterZone;
var origLeave = Z.leaveZone;
var origCurrent = Z.currentZone;
var origIsActive = Z.isActive;
var origPortalInfo = Z.portalInfo;
var origHeightAt = Z.heightAt;

function normalizeId(id) {
  if (id === 'forest' || id === 'v174forest' || id === 'v174-forest' || id === 'v174z-forest') return 'forest';
  if (id === 'pond' || id === 'v174pond' || id === 'v174-pond' || id === 'v174z-pond') return 'pond';
  return null;
}
function dispatchEnter(id, opts) {
  var zid = normalizeId(id);
  if (zid) return enterOurZone(zid, opts || {});
  if (id === 'village') { if (active) return leaveZone(opts || {}); return origEnter.apply(this, arguments); }
  if (active) {
    var tz = null;
    try { tz = Z.getZone(id); } catch (e) {}
    /* snow 나 다른 모듈이 연 playable 구역으로 갈 때만 먼저 이탈 — planned 구역은 v173 처럼 안내만 */
    if (id === 'snow' || id === 'v173snow' || id === 'v173-snow' || (tz && tz.playable && zid !== active)) leaveZone({ silent: true });
  }
  return origEnter.apply(this, arguments);
}
function dispatchLeave(opts) {
  if (active) return leaveZone(opts || {});
  return origLeave.apply(this, arguments);
}
function currentZone() { return active || (typeof origCurrent === 'function' ? origCurrent() : null); }
function isActive(id) {
  var zid = normalizeId(id) || id;
  if (active && active === zid) return true;
  try { return typeof origIsActive === 'function' ? !!origIsActive.call(Z, id) : false; } catch (e) { return false; }
}
function portalInfo() {
  if (active) return portalInfoFor(active);
  return typeof origPortalInfo === 'function' ? origPortalInfo.apply(Z, arguments) : null;
}
function heightAtDispatch(x, z) {
  if (active === 'forest') return heightAtForest(x, z);
  if (active === 'pond') return heightAtPond(x, z);
  return typeof origHeightAt === 'function' ? origHeightAt.apply(Z, arguments) : 0;
}

/* ================================================================ 13) 런타임 훅 (v173 래퍼 위에 겹쳐 래핑) */
function wrapOnce(obj, key, flag, wrap) {
  if (!obj || typeof obj[key] !== 'function' || HOOKED[flag]) return false;
  HOOKED[flag] = true;
  var orig = obj[key];
  var wrapped = wrap(orig);
  wrapped.__v174z = true; wrapped.__orig = orig;
  obj[key] = wrapped;
  return true;
}

function hookUpdate() {
  return wrapOnce(W, 'updateField', 'update', function (orig) {
    return function (dt) {
      var r = orig.apply(this, arguments);
      if (!active) return r;
      try {
        var am = (root.CPL && root.CPL.ActiveMode) || D.ActiveMode;
        if (am && typeof am.isMainWorldPaused === 'function' && am.isMainWorldPaused()) return r;
        zoneFrame(+dt || 0.016);
      } catch (e) { state.errors++; state.lastError = String(e && e.stack || e); }
      return r;
    };
  });
}

function hookCanWalk() {
  return wrapOnce(W, 'canWalk', 'canWalk', function (orig) {
    return function (x, z) {
      if (active) {
        if (active === 'pond') return pondWalkable(x, z);
        var zz = Z.getZone(active);
        var r = zz && zz.r ? zz.r - 1.0 : FOREST.PLAY_R;
        return Math.hypot(x, z) <= r;
      }
      return orig.apply(this, arguments);
    };
  });
}

function hookPushOut() {
  return wrapOnce(W, 'pushOutSolid', 'push', function (orig) {
    return function (x, z) {
      if (active) return [x, z];   /* 마을 충돌(울타리·바위·건물)은 구역 안에서 무시 */
      return orig.apply(this, arguments);
    };
  });
}

function hookFindContext() {
  return wrapOnce(W, 'findContext', 'find', function (orig) {
    return function () {
      if (active) {
        var Fd = W.field; var p = Fd && Fd.player;
        var ctx = null;
        if (p) {
          var po = Z.getZone(active).portal;
          var d = Math.hypot(p.x - po.x, p.z - po.z);
          if (d <= po.ctxR) ctx = { type: 'v174portal', zone: active, name: po.ko || '마을로 귀환', d: d };
        }
        try { if (Fd) Fd.ctx = ctx; } catch (e) {}
        return ctx;
      }
      return orig.apply(this, arguments);
    };
  });
}

function hookContextLabel() {
  var UI = D.UI; if (!UI || typeof UI.updateContextLabel !== 'function' || HOOKED.ctx) return false;
  HOOKED.ctx = true;
  var orig = UI.updateContextLabel;
  var wrapped = function () {
    if (active && D.app && D.app.mode === 'field' && doc) {
      try {
        var btn = doc.getElementById('btnContext'); if (!btn) return;
        var ctx = W.findContext ? W.findContext() : null;
        if (!ctx || ctx.type !== 'v174portal') { btn.classList.remove('show'); btn._ctxKey = null; return; }
        var txt = ctx.name || '마을로 귀환';
        var key = 'v174portal:' + txt;
        if (btn._ctxKey !== key) {
          btn._ctxKey = key; btn.setAttribute('data-type', 'v174portal');
          btn.innerHTML = (UI.icon ? UI.icon('door') : '') + '<span id="ctxLabel">' + txt + '</span>';
          btn.classList.remove('bounce'); void btn.offsetWidth; btn.classList.add('bounce');
        }
        btn.classList.add('show');
        return;
      } catch (e) { state.errors++; }
    }
    return orig.apply(this, arguments);
  };
  wrapped.__v174z = true; wrapped.__orig = orig;
  UI.updateContextLabel = wrapped;
  return true;
}

function hookLabels() {
  var UI = D.UI; if (!UI || typeof UI.updateLabels !== 'function' || HOOKED.labels) return false;
  HOOKED.labels = true;
  var orig = UI.updateLabels;
  var wrapped = function () {
    if (active) {
      try {
        var pe = UI._poiEls || []; for (var i = 0; i < pe.length; i++) { if (pe[i] && pe[i].el && pe[i].el.style.opacity !== '0') pe[i].el.style.opacity = '0'; }
        var we = UI._wildEls || []; for (var j = 0; j < we.length; j++) { if (we[j] && we[j].style.opacity !== '0') we[j].style.opacity = '0'; }
      } catch (e) {}
      return;
    }
    return orig.apply(this, arguments);
  };
  wrapped.__v174z = true; wrapped.__orig = orig;
  UI.updateLabels = wrapped;
  return true;
}

function hookZoneInfo() {
  var A = D.UI && D.UI.arcade; if (!A || typeof A.zoneInfo !== 'function' || HOOKED.zoneInfo) return false;
  HOOKED.zoneInfo = true;
  var orig = A.zoneInfo;
  var wrapped = function () {
    if (active) {
      var g = D.game || {}; var day = (g.daily && g.daily.day) || 1;
      var zz = Z.getZone(active);
      return { zone: zz.ko, id: zz.id, day: day, phase: active === 'forest' ? '숲' : '달빛', text: zz.ko + ' · ' + day + '일차' };
    }
    return orig.apply(this, arguments);
  };
  wrapped.__v174z = true; wrapped.__orig = orig;
  A.zoneInfo = wrapped;
  return true;
}

function hookWildPause() {
  /* 마을 몬스터 AI·피해 완전 정지 — 구역 좌표가 마을 좌표계와 겹쳐도 투명 몹에게 맞지 않는다 */
  return wrapOnce(W, 'wildUiPaused', 'wildPause', function (orig) {
    return function () {
      if (active) return true;
      return orig.apply(this, arguments);
    };
  });
}

function hookToast() {
  /* 구역에서는 마을 안전구역 경계 토스트(반경 49m)가 뜨지 않게 — 구역 좌표가 마을 좌표와 겹치는 데서 오는 오안내 차단 */
  var UI = D.UI; if (!UI || typeof UI.toast !== 'function' || HOOKED.toast) return false;
  HOOKED.toast = true;
  var orig = UI.toast;
  var wrapped = function (msg, tone) {
    if (active && typeof msg === 'string' && msg.indexOf('안전 구역') >= 0) return;
    return orig.apply(this, arguments);
  };
  wrapped.__v174z = true; wrapped.__orig = orig;
  UI.toast = wrapped;
  return true;
}

function hookFastTravel() {
  return wrapOnce(W, 'fastTravel', 'fast', function (orig) {
    return function (id) {
      if (id === 'v174forest' || id === 'v174-forest' || id === 'v174pond' || id === 'v174-pond') return enterOurZone(normalizeId(id), { via: 'fastTravel' });
      /* 마을 POI 'forest'/'pond' 는 기존 마을 빠른 이동 — 우리 구역이 열려 있으면 먼저 닫고 원본으로 위임 */
      if (active) leaveZone({ silent: true });
      return orig.apply(this, arguments);
    };
  });
}

function hookMinimap() {
  return wrapOnce(W, 'drawMinimap', 'mini', function (orig) {
    return function (ctx, size) {
      if (active) { drawZoneMinimap(ctx, size); return; }
      return orig.apply(this, arguments);
    };
  });
}

function drawZoneMinimap(ctx, size) {
  try {
    var Fd = W.field; if (!Fd || !Fd.player) return;
    var p = Fd.player; var id = active; var b = built[id]; var z = Z.getZone(id);
    var R = z.r + 10; var s = size / (R * 2); var m = function (v) { return size / 2 + v * s; };
    ctx.clearRect(0, 0, size, size);
    ctx.save(); ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 1, 0, TAU); ctx.clip();
    if (id === 'forest') {
      ctx.fillStyle = '#8fcfa6'; ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#dff3d2'; ctx.beginPath(); ctx.arc(size / 2, size / 2, z.r * s, 0, TAU); ctx.fill();
      /* 숲속 개울 */
      ctx.strokeStyle = '#5ab6d0'; ctx.lineWidth = Math.max(1.2, 9 * s); ctx.beginPath();
      for (var x = -FOREST.STREAM_XEND; x <= FOREST.STREAM_XEND; x += 12) {
        var sx = m(x), sz = m(streamZ(x));
        if (x === -FOREST.STREAM_XEND) ctx.moveTo(sx, sz); else ctx.lineTo(sx, sz);
      }
      ctx.stroke();
      /* 고목 군락 */
      if (b && b.plan && b.plan.groves) {
        ctx.fillStyle = 'rgba(44,122,82,.85)';
        for (var i = 0; i < b.plan.groves.length; i++) { var g = b.plan.groves[i]; ctx.beginPath(); ctx.arc(m(g.x), m(g.z), Math.max(1.6, 5 * s), 0, TAU); ctx.fill(); }
      }
    } else {
      ctx.fillStyle = '#182a4d'; ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#243a63'; ctx.beginPath(); ctx.arc(size / 2, size / 2, z.r * s, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3e6ea8'; ctx.beginPath(); ctx.arc(m(0), m(0), POND.LAKE_R * s, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#bcd3ff'; ctx.lineWidth = Math.max(1, 1.2 * s); ctx.stroke();
      /* 중앙 달빛 섬 */
      ctx.fillStyle = '#9fb6e6'; ctx.beginPath(); ctx.arc(m(0), m(0), POND.ISLET_R * s, 0, TAU); ctx.fill();
      /* 징검다리 돌 */
      ctx.fillStyle = '#cfd8f2';
      for (var zz = POND.STONE_Z1; zz >= POND.STONE_Z0 - 0.01; zz -= POND.STONE_STEP) {
        ctx.beginPath(); ctx.arc(m(stoneLineX(zz)), m(zz), Math.max(1.2, 2.2 * s), 0, TAU); ctx.fill();
      }
    }
    /* 포탈 게이트 (골드) */
    var po = z.portal;
    ctx.fillStyle = '#e7c873'; ctx.strokeStyle = '#3b2f12'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(m(po.x), m(po.z), Math.max(3, 5.2 * s), 0, TAU); ctx.fill(); ctx.stroke();
    /* 플레이어 점 */
    var pulse = 0.6 + 0.4 * Math.sin((Fd.t || 0) * 5);
    ctx.fillStyle = 'rgba(232,88,74,' + (0.7 + 0.3 * pulse) + ')'; ctx.beginPath(); ctx.arc(m(p.x), m(p.z), Math.max(3, 5 * s), 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(m(p.x), m(p.z), Math.max(1.2, 2 * s), 0, TAU); ctx.fill();
    ctx.restore();
  } catch (e) { state.errors++; }
}

/* WorldHub 카드 주입 · enterWorld 래핑 */
function injectHubCards() {
  if (!doc || !doc.getElementById) return false;
  var grid = doc.getElementById('v153WhGrid'); if (!grid) return false;
  try {
    var ids = ['forest', 'pond'];
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i]; var cur = active === id;
      var ex = grid.querySelector ? grid.querySelector('[' + ZONE_ATTR + '="' + id + '"]') : null;
      if (ex) { if (ex.classList) ex.classList.toggle('current', cur); continue; }
      if (typeof grid.insertAdjacentHTML === 'function') grid.insertAdjacentHTML('beforeend', zoneHubCardHTML(id, cur));
    }
    return true;
  } catch (e) { return false; }
}
function hookHubCards() {
  var WH = root.WorldHub || D.WorldHub; if (!WH || typeof WH.renderCards !== 'function' || HOOKED.hubCards) return false;
  HOOKED.hubCards = true;
  var orig = WH.renderCards;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { injectHubCards(); } catch (e) {}
    return r;
  };
  wrapped.__v174z = true; wrapped.__orig = orig;
  WH.renderCards = wrapped;
  ['open', 'toggle'].forEach(function (k) {
    if (typeof WH[k] !== 'function') return;
    var o2 = WH[k];
    var w2 = function () { var r = o2.apply(this, arguments); try { injectHubCards(); } catch (e) {} return r; };
    w2.__v174z = true; w2.__orig = o2; WH[k] = w2;
  });
  return true;
}
function hookHubEnter() {
  var WH = root.WorldHub || D.WorldHub; if (!WH || typeof WH.enterWorld !== 'function' || HOOKED.hubEnter) return false;
  HOOKED.hubEnter = true;
  var orig = WH.enterWorld;
  var wrapped = function (id, opts) {
    if (id === 'v174forest' || id === 'v174-forest' || id === 'v174pond' || id === 'v174-pond') return enterOurZone(normalizeId(id), opts || {});
    /* WorldHub 기존 테마 월드 'forest'(에메랄드 숲) 는 원본 그대로 — 우리 구역이 열려 있으면 먼저 닫는다 */
    if (active) leaveZone({ silent: true });
    var r = orig.apply(this, arguments);
    try { injectHubCards(); } catch (e) {}
    return r;
  };
  wrapped.__v174z = true; wrapped.__orig = orig;
  WH.enterWorld = wrapped;
  try { WH.go = function (id, opts) { return wrapped.call(WH, id, opts); }; } catch (e) {}
  return true;
}

/* 월드 맵(#worldMapModal) 카드 주입 */
function injectWorldMapCards() {
  if (!doc || !doc.getElementById) return false;
  var list = doc.getElementById('worldMapList'); if (!list) return false;
  try {
    var ids = ['forest', 'pond'];
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i]; var cur = active === id;
      var ex = list.querySelector ? list.querySelector('[' + ZONE_ATTR + '="' + id + '"]') : null;
      if (ex) { if (ex.classList) ex.classList.toggle('is-here', cur); continue; }
      if (typeof list.insertAdjacentHTML === 'function') list.insertAdjacentHTML('beforeend', zoneWorldMapCardHTML(id, cur));
    }
    return true;
  } catch (e) { return false; }
}
function hookWorldMapOpen() {
  var A = D.UI && D.UI.arcade; if (!A || typeof A.openWorldMap !== 'function' || HOOKED.wmOpen) return false;
  HOOKED.wmOpen = true;
  var orig = A.openWorldMap;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { injectWorldMapCards(); } catch (e) {}
    return r;
  };
  wrapped.__v174z = true; wrapped.__orig = orig;
  A.openWorldMap = wrapped;
  return true;
}

/* WorldHub 모달은 내부 지역함수 renderCards/open 을 직접 부르므로 API 래핑만으로는 부족 — 모달 class/자식 변화를 관찰해 카드를 주입한다 */
var _hubObsTries = 0;
function observeHubModal() {
  if (!doc || !doc.getElementById || !root.MutationObserver) return false;
  var modal = doc.getElementById('v153WorldModal'); if (!modal) return false;
  if (modal.__v174zObs) return true;
  modal.__v174zObs = true;
  try {
    var mo = new root.MutationObserver(function () {
      try { if (modal.classList && modal.classList.contains('open')) injectHubCards(); } catch (e) {}
    });
    mo.observe(modal, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    if (modal.classList && modal.classList.contains('open')) injectHubCards();
    return true;
  } catch (e) { return false; }
}
function scheduleHubObserve() {
  if (observeHubModal()) return true;
  if (_hubObsTries++ >= 12) return false;
  try { setTimeout(function () { scheduleHubObserve(); }, _hubObsTries < 4 ? 120 : 600); } catch (e) {}
  return false;
}

/* 포탈 상호작용 — 컨텍스트 버튼(캡처) · E 키(캡처) */
function tryPortalInteract(e) {
  if (!active) return false;
  var pi = portalInfoFor(active); if (!pi || !pi.inRange) return false;
  if (e && e.preventDefault) e.preventDefault();
  if (e && e.stopPropagation) e.stopPropagation();
  if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
  leaveZone({ via: 'portal' });
  return true;
}
function hookEvents() {
  if (HOOKED.events || !doc || !doc.addEventListener) return false;
  HOOKED.events = true;
  /* 구역 카드 클릭 (WorldHub 카드 · 월드 맵 카드) */
  doc.addEventListener('click', function (e) {
    var t = e && e.target; if (!t || !t.closest) return;
    var card = t.closest('[' + ZONE_ATTR + ']');
    if (!card) return;
    var id = card.getAttribute(ZONE_ATTR);
    if (id !== 'forest' && id !== 'pond') return;
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    try { var WH = root.WorldHub || D.WorldHub; if (WH && typeof WH.close === 'function') WH.close(); } catch (er) {}
    try { if (D.UI && D.UI.arcade && typeof D.UI.arcade.closeWorldMap === 'function') D.UI.arcade.closeWorldMap(); } catch (er) {}
    var viaCard = (card.closest && card.closest('#worldMapModal')) ? 'worldMap' : 'worldHub';
    /* 전체 디스패처 경유 — 들판·유적 등 다른 구역 모듈이 활성이면 먼저 정리한 뒤 진입 */
    if (Z && typeof Z.enterZone === 'function') Z.enterZone(id, { via: viaCard });
    else enterOurZone(id, { via: viaCard });
  }, true);
  /* WorldHub 모달 열림 뒤 버블 단계 — 버튼 클릭(내부 toggle)으로 열린 직후 카드를 동기 주입(MutationObserver 백업) */
  doc.addEventListener('click', function () {
    try {
      var m = doc.getElementById('v153WorldModal');
      if (m && m.classList && m.classList.contains('open')) injectHubCards();
    } catch (e) {}
  }, false);
  /* 컨텍스트 버튼 pointerdown 캡처 — 구역 포탈이면 마을 귀환 */
  doc.addEventListener('pointerdown', function (e) {
    if (!active) return;
    var t = e && e.target; if (!t || !t.closest) return;
    if (!t.closest('#btnContext')) return;
    tryPortalInteract(e);
  }, true);
  /* E 키 캡처 — 구역 포탈 앞에서만 가로챈다 */
  try {
    root.addEventListener('keydown', function (e) {
      if (!active) return;
      if (!e || (e.code !== 'KeyE' && e.key !== 'e' && e.key !== 'E')) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      tryPortalInteract(e);
    }, true);
  } catch (er) {}
  /* WorldHub 다른 월드 선택(cpl:world 브로드캐스트 · detail.id = 월드 테마 id) 시 구역 자동 해제 */
  try {
    root.addEventListener('cpl:world', function (e) {
      var d = e && e.detail; if (!active || !d || d.source !== 'worldHub') return;
      leaveZone({ silent: true, keepPosition: true });
    });
  } catch (er) {}
  return true;
}

/* ================================================================ 14) 설치 · 공개 API */
function install() {
  try { installCss(); } catch (e) { state.hookErrors++; }
  try { hookUpdate(); } catch (e) { state.hookErrors++; }
  try { hookCanWalk(); } catch (e) { state.hookErrors++; }
  try { hookPushOut(); } catch (e) { state.hookErrors++; }
  try { hookFindContext(); } catch (e) { state.hookErrors++; }
  try { hookContextLabel(); } catch (e) { state.hookErrors++; }
  try { hookLabels(); } catch (e) { state.hookErrors++; }
  try { hookZoneInfo(); } catch (e) { state.hookErrors++; }
  try { hookWildPause(); } catch (e) { state.hookErrors++; }
  try { hookToast(); } catch (e) { state.hookErrors++; }
  try { hookFastTravel(); } catch (e) { state.hookErrors++; }
  try { hookMinimap(); } catch (e) { state.hookErrors++; }
  try { hookHubCards(); } catch (e) { state.hookErrors++; }
  try { hookHubEnter(); } catch (e) { state.hookErrors++; }
  try { scheduleHubObserve(); } catch (e) { state.hookErrors++; }
  try { hookWorldMapOpen(); } catch (e) { state.hookErrors++; }
  try { hookEvents(); } catch (e) { state.hookErrors++; }
  /* 디스패처 부착은 install 과 무관하게 1회 — install 재호출에도 유지 */
  return state.hookErrors === 0;
}

function forestStats() { var b = built.forest; return b ? JSON.parse(JSON.stringify(b.stats)) : null; }
function pondStats() { var b = built.pond; return b ? JSON.parse(JSON.stringify(b.stats)) : null; }
function stateInfo() {
  var z = active ? Z.getZone(active) : null;
  return {
    version: VERSION, active: active, zone: z ? z.ko : null, radius: z ? z.r : 0,
    built: { forest: !!built.forest, pond: !!built.pond },
    low: active && built[active] ? built[active].low : null,
    enters: state.enters, leaves: state.leaves, builds: state.builds, frames: state.frames,
    errors: state.errors, hookErrors: state.hookErrors, lastError: state.lastError || null,
    banners: state.banners, css: state.css,
    hooked: { update: HOOKED.update, canWalk: HOOKED.canWalk, push: HOOKED.push, find: HOOKED.find, ctx: HOOKED.ctx, labels: HOOKED.labels, zoneInfo: HOOKED.zoneInfo, wildPause: HOOKED.wildPause, toast: HOOKED.toast, fast: HOOKED.fast, mini: HOOKED.mini, hubCards: HOOKED.hubCards, hubEnter: HOOKED.hubEnter, wmOpen: HOOKED.wmOpen, events: HOOKED.events },
    hubObserved: !!(doc && doc.getElementById && doc.getElementById('v153WorldModal') && doc.getElementById('v153WorldModal').__v174zObs)
  };
}

var API = {
  version: VERSION, name: NAME, module: 'js/petland-v174-zones-fp.js',
  FOREST: FOREST, POND: POND, ZONE_ATTR: ZONE_ATTR, CSS_ID: CSS_ID, BANNER_ID: BANNER_ID,
  streamZ: streamZ, stoneLineX: stoneLineX,
  heightAtForest: heightAtForest, heightAtPond: heightAtPond, groundAt: groundY, pondWalkable: pondWalkable,
  planForest: planForest, planPond: planPond,
  buildForestZone: buildForestZone, buildPondZone: buildPondZone,
  forestStats: forestStats, pondStats: pondStats,
  enterZone: dispatchEnter, leaveZone: dispatchLeave, returnToVillage: dispatchLeave,
  currentZone: currentZone, isActive: isActive, portalInfo: portalInfo, portalInfoFor: portalInfoFor,
  forestHubCardHTML: forestHubCardHTML, pondHubCardHTML: pondHubCardHTML,
  forestWorldMapCardHTML: forestWorldMapCardHTML, pondWorldMapCardHTML: pondWorldMapCardHTML,
  hubCardsHTML: hubCardsHTML, worldMapCardsHTML: worldMapCardsHTML,
  installCss: installCss, install: install, state: stateInfo
};

/* D.Zones(v173) 확장 — 디스패처 + 신규 API 부착 */
Z.enterZone = dispatchEnter;
Z.leaveZone = dispatchLeave;
Z.returnToVillage = dispatchLeave;
Z.currentZone = currentZone;
Z.isActive = isActive;
Z.portalInfo = portalInfo;
Z.heightAt = heightAtDispatch;
Z.forestStats = forestStats;
Z.pondStats = pondStats;
Z.planForest = planForest;
Z.planPond = planPond;
Z.buildForestZone = buildForestZone;
Z.buildPondZone = buildPondZone;
Z.heightAtForest = heightAtForest;
Z.heightAtPond = heightAtPond;
Z.groundAt = groundY;
Z.FOREST = FOREST;
Z.POND = POND;
Z.forestHubCardHTML = forestHubCardHTML;
Z.pondHubCardHTML = pondHubCardHTML;
Z.forestWorldMapCardHTML = forestWorldMapCardHTML;
Z.pondWorldMapCardHTML = pondWorldMapCardHTML;
Z.hubCardsHTML = hubCardsHTML;
Z.worldMapCardsHTML = worldMapCardsHTML;
Z.V174 = API;
Z.zonesFP = API;
D.V174Zones = API;
try { root.V174Zones = API; } catch (e) {}
if (typeof module !== 'undefined' && module.exports) { try { module.exports = API; } catch (e) {} }

/* 즉시 설치 — 이 스크립트는 </body> 앞(petland-v173-zones.js 뒤)에서 로드된다 */
try { install(); } catch (e) { state.hookErrors++; }
try {
  if (doc && doc.readyState === 'loading' && doc.addEventListener) doc.addEventListener('DOMContentLoaded', function () { try { install(); } catch (e) {} });
  else if (doc) { try { install(); } catch (e) {} }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
