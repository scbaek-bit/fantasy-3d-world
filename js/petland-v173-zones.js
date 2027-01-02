/* ════════════════════════════════════════════════════════════════════════════
   🗺️ 팡팡 펫 월드 (PANGPANG PET WORLD) — js/petland-v173-zones.js · v173 병렬 1
   "100명 규모 구역별 독립 대형 월드 아키텍처 + 1호 대형 구역 「서리 설원」(r=220m)"
   ────────────────────────────────────────────────────────────────────────────
   배경 (사용자 확정 B안 · 44612 / #71309 / #71314 / #71319 / #71388 / #71391)
     기존 한 r≈100m 접시에 마을·설원·연못·유적·던전을 다 구겨 넣은 "구멍가게" 스케일 →
     100명 규모에서는 꽉 차고 한 번에 전부 올려서 느림.
     → 구역별 독립 대형 월드(r 120~240m) · 한 번에 1구역만 로드 · 구역 전환 시 이전 구역 visible=false.
   신규 독립 모듈 — 기존 JS/CSS/index.html 무접촉(index.html 에 이 스크립트 1줄만 추가).

   ■ 1) 구역 레지스트리 7종 — D.Zones.ZONES / ZONE_BY_ID
        village  마을 광장    안전지대        r=120m  (현재 본게임 필드 = 항상 로드)
        meadow   햇살 들판    Lv.1~3          r=220m  (planned)
        forest   속삭임 숲    Lv.3~6          r=240m  (planned)
        snow     서리 설원    Lv.6~10         r=220m  ★ 이번 실제 playable 1호 대형 구역
        pond     달빛 연못    Lv.4~7          r=200m  (planned)
        ruins    고대 유적    Lv.8~12         r=220m  (planned)
        dungeon  고대 던전    인스턴스        (planned)
        각 구역: id · ko · en · r · lv[2] · kind · status · accent · badge · desc · palette(하늘/안개/태양/반구/앰비언트/노출) · spawn · portal
   ■ 2) 단일 활성 구역 전환기 — enterZone(id) · leaveZone() · currentZone() · zoneRoomKey(id)
        · enterZone('snow'): 마을(필드) 씬의 기존 자식 전부 visible=false 스냅샷 → 서리 설원 그룹만 표시
          (태양·반구·앰비언트·히어로·동반 펫·3D VFX 는 유지) → 메모리/드로우콜 폭증 0.
        · 구역 고유 톤: 스카이 돔(자체 셰이더) + THREE.FogExp2 + 태양 색·세기·각도(설원 az -2.15rad · elev 0.52rad ≈ 30°) + 반구·앰비언트 + 노출.
          마을로 돌아오면 원래 Fog 객체·자식 visible·플레이어 좌표·카메라를 100% 복구하고
          원본 updateField 가 하루 시간대 톤을 다시 계산한다.
        · 지형 높이 함수 heightAt(x,z) — 호수(반경 36m)는 평탄 0, 그 밖은 눈 언덕, r>212m 외곽은 34m 설벽 능선.
        · 경계 충돌: 구역 반경 r(서리 설원 219m) 밖은 W.canWalk 래퍼가 차단 · 마을 충돌(pushOutSolid)은 무시.
        · 구역 안에서는 W.wildUiPaused 래퍼 = true → 마을 몬스터 AI·피해 완전 정지(좌표계가 겹쳐도 투명 몹에게 맞지 않음).
        · 포탈 게이트: 설원 입구(z=52.5)의 얼음 관문. 4.6m 안에서 컨텍스트 [마을로 귀환] 또는 E.
        · 진입 배너: 상단 슬레이트+골드 배너(#v173zBanner) 2.6초 fade-in/out · pointer-events none(중앙 방해 0).
        · WorldHub 모달(#v153WorldModal) 카드 주입 + 월드 맵(#worldMapModal) 카드 주입 → 즉시 워프.
          WorldHub 의 다른 월드 선택 시 자동으로 구역 해제(leaveZone) 후 이동.
   ■ 3) 1호 대형 구역 「서리 설원 (snow, r=220m · Lv.6~10)」 — InstancedMesh 저드로우콜
        · 지형: 극좌표 원반 r=250m(반경 46링 × 64분할 · 높이 heightAt) + 얼어붙은 중앙 호수(반경 36m) + 서리 둑
        · 얼음 결정 첨탑 147기 (InstancedMesh 1콜 · 군락 12곳 + 호숫가)
        · 눈 덮인 전나무 204그루 3단 높이(소 110 · 중 60 · 대 34 · InstancedMesh 3콜 · 꼭대기 눈 캡 버텍스 컬러)
        · 고대 빙하 아치 12기 · 빙하 다리 8기 (InstancedMesh 각 1콜)
        · 서리 수정 64개 (InstancedMesh 1콜 · 발광)
        · 눈보라 입자 160개 (InstancedMesh 1콜 · 플레이어 주변 랩 · 매 프레임 DynamicDrawUsage)
        · 스카이 돔 1 + 포탈(기단·링·문) 3 + 호수·둑 2 + 지형 1 → 본 패스 드로우콜 15콜(그림자 캐스터 7) · 인스턴스 합계 595 · 삼각형 약 4.9만
        · 저사양(low)은 수 60% 캡 (나무 122 · 수정 38 · 눈보라 96 · 아치 7 · 다리 5)
   ■ 4) 공개 API — window.D.Zones (= window.CPL.Zones · CPL.D.Zones · window.V173Zones)
        version · name · ZONES · ZONE_BY_ID · zoneIds() · getZone(id) · zoneRoomKey(id)
        currentZone() · isActive(id) · heightAt(x,z) · SNOW (상수) · planSnow(opt) (순수)
        buildSnowZone(scene, Fd) · snowStats() · enterZone(id, opts) · leaveZone(opts) · portalInfo()
        hubCardHTML(current) · worldMapCardHTML(current) · install() · installCss() · state()
   ※ index.html 한 줄 : <script src="js/petland-v173-zones.js?v=180"></script>  (petland-v171-field-life.js 뒤)
   ════════════════════════════════════════════════════════════════════════════ */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var W = D.W || (D.W = {});
var VERSION = 173;
var NAME = 'Zones';
if (D.Zones && D.Zones.version === VERSION) return;

var THREE = root.THREE || null;
var doc = root.document || null;
var TAU = Math.PI * 2;
var CSS_ID = 'v173ZonesCss';
var BANNER_ID = 'v173zBanner';
var ZONE_KEY_PREFIX = 'cpl-v1/zone/';
var SNOW_ZONE_ATTR = 'data-v173-zone';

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

/* ================================================================ 1) 구역 레지스트리 7종 */
/* palette = 구역 고유 하늘/안개/조명 톤. village 는 null(원래 하루 시간대 사이클 그대로). */
var ZONE_LIST = [
  {
    id: 'village', ko: '마을 광장', en: 'VILLAGE PLAZA', r: 120, lv: [1, 1], kind: 'village', status: 'ready',
    accent: '#E0A020', badge: '안전지대', desc: '분수 광장 · 안전지대 · r=120m',
    safe: true, playable: true, palette: null, spawn: null, portal: null
  },
  {
    id: 'meadow', ko: '햇살 들판', en: 'SUNLIT MEADOW', r: 220, lv: [1, 3], kind: 'field', status: 'planned',
    accent: '#8CC63F', badge: 'Lv.1~3', desc: 'r=220m · Lv.1~3 대형 들판',
    safe: false, playable: false, palette: null, spawn: null, portal: null
  },
  {
    id: 'forest', ko: '속삭임 숲', en: 'WHISPERING FOREST', r: 240, lv: [3, 6], kind: 'field', status: 'planned',
    accent: '#2F8F5B', badge: 'Lv.3~6', desc: 'r=240m · Lv.3~6 대형 숲',
    safe: false, playable: false, palette: null, spawn: null, portal: null
  },
  {
    id: 'snow', ko: '서리 설원', en: 'FROSTFELD', r: 220, lv: [6, 10], kind: 'field', status: 'ready',
    accent: '#58B8E8', badge: '신규 대형 구역', desc: 'r=220m · Lv.6~10 · 신규 대형 구역',
    safe: false, playable: true,
    palette: {
      skyTop: 0x1c3566, skyMid: 0x5f96cf, skyBot: 0xe3f1ff,
      fog: 0xbfdcf2, fogDensity: 0.0072,
      sun: 0xdff1ff, sunInt: 1.18, sunAz: -2.15, sunElev: 0.52,
      hemiSky: 0xd8ecff, hemiGnd: 0x93b4d8, hemiInt: 0.52,
      amb: 0xcfe4ff, ambInt: 0.05, exposure: 0.96
    },
    spawn: { x: 0, z: 46, facing: Math.PI },
    portal: { x: 0, z: 52.5, ctxR: 4.6, ko: '마을로 귀환' }
  },
  {
    id: 'pond', ko: '달빛 연못', en: 'MOONLIT POND', r: 200, lv: [4, 7], kind: 'field', status: 'planned',
    accent: '#3D9BE9', badge: 'Lv.4~7', desc: 'r=200m · Lv.4~7 대형 호수',
    safe: false, playable: false, palette: null, spawn: null, portal: null
  },
  {
    id: 'ruins', ko: '고대 유적', en: 'ANCIENT RUINS', r: 220, lv: [8, 12], kind: 'field', status: 'planned',
    accent: '#A08A5E', badge: 'Lv.8~12', desc: 'r=220m · Lv.8~12 대형 유적',
    safe: false, playable: false, palette: null, spawn: null, portal: null
  },
  {
    id: 'dungeon', ko: '고대 던전', en: 'ANCIENT DUNGEON', r: 0, lv: [1, 12], kind: 'instance', status: 'planned',
    accent: '#6C4BD8', badge: '인스턴스', desc: '층별 인스턴스 던전',
    safe: false, playable: false, palette: null, spawn: null, portal: null
  }
];
var ZONE_BY_ID = {};
(function () { for (var i = 0; i < ZONE_LIST.length; i++) ZONE_BY_ID[ZONE_LIST[i].id] = ZONE_LIST[i]; })();

function getZone(id) {
  if (id === 'v173snow' || id === 'v173-snow') id = 'snow';
  return Object.prototype.hasOwnProperty.call(ZONE_BY_ID, id) ? ZONE_BY_ID[id] : null;
}
function zoneIds() { return ZONE_LIST.map(function (z) { return z.id; }); }
/* WSS 8인/다수 동시 접속 — 구역 ID 기반 방 키(토픽). 마을 = village. 모르는 id 는 null. */
function zoneRoomKey(id) {
  var z = getZone(id);
  if (!z) return null;
  return ZONE_KEY_PREFIX + z.id;
}

/* ================================================================ 2) 서리 설원 상수 · 지형 높이 함수 */
var SNOW = {
  id: 'snow', R: 220, PLAY_R: 219.0, OUT_R: 250,
  LAKE_R: 36, LAKE_RIM_R: 39.6,
  SPAWN: { x: 0, z: 46, facing: Math.PI },
  PORTAL: { x: 0, z: 52.5, ctxR: 4.6 },
  SEED: 0x1735F00D,
  NOMINAL: { spires: 148, firSmall: 110, firMid: 60, firBig: 34, crystals: 64, arches: 12, bridges: 8, blizzard: 160 }
};
/* 지형 높이 함수 — 호수(반경 36m) 안은 정확히 0(평탄 얼음), 그 밖은 눈 언덕(±2m), r>212m 는 34m 설벽 능선 */
function heightAt(x, z) {
  x = +x || 0; z = +z || 0;
  var r = Math.sqrt(x * x + z * z);
  var h = 0;
  var shore = smoothstep(SNOW.LAKE_R, SNOW.LAKE_R + 24, r);
  if (shore > 0) {
    var dune = Math.sin(x * 0.034 + 1.3) * Math.cos(z * 0.029 - 0.7) * 1.05 + Math.sin((x + z) * 0.016) * 0.7 + Math.sin(x * 0.011 - z * 0.013) * 0.55;
    h += dune * shore;
  }
  if (r > 212) { var u = clamp((r - 212) / 38, 0, 1); h += u * u * 34; }
  return h;
}

/* ================================================================ 3) 서리 설원 배치 계획 (순수 · 결정적) */
function planSnow(opts) {
  opts = opts || {};
  var low = !!opts.low;
  var rnd = mulberry32(opts.seed != null ? opts.seed : SNOW.SEED);
  function n(v) { return low ? Math.max(1, Math.round(v * 0.6)) : v; }
  function blocked(x, z, pad) {
    pad = pad || 0;
    var r = Math.hypot(x, z);
    if (r < SNOW.LAKE_R + 2.2 + pad) return true;                              /* 얼음 호수 + 둑 */
    if (Math.hypot(x - SNOW.PORTAL.x, z - SNOW.PORTAL.z) < 9 + pad) return true; /* 포탈 광장 */
    if (Math.abs(x) < 6.5 && z > 30 && z < 62) return true;                     /* 입구 길(스폰 통로) */
    if (r > SNOW.R - 8) return true;                                            /* 경계 밖 */
    return false;
  }
  var out = { firsBig: [], firsMid: [], firsSmall: [], spires: [], crystals: [], arches: [], bridges: [], groves: [], clusters: [] };

  /* ---- 전나무 군락 12곳 (빅 1 + 미드 2 + 스몰 3) + 흩어진 나무 ---- */
  var NL = low ? 8 : 12;
  for (var i = 0; i < NL; i++) {
    var a = i / NL * TAU + 0.21 + rnd() * 0.28;
    var rad = 74 + (i % 4) * 34 + rnd() * 10;
    var gx = Math.cos(a) * rad, gz = Math.sin(a) * rad;
    if (blocked(gx, gz, 6)) { gx *= 0.82; gz *= 0.82; }
    out.groves.push({ x: +gx.toFixed(1), z: +gz.toFixed(1) });
    var addFir = function (arr, ox, oz, sMin, sMax) {
      var x = gx + ox, z = gz + oz;
      if (blocked(x, z, 1.0)) return false;
      arr.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +heightAt(x, z).toFixed(2), s: +(sMin + rnd() * (sMax - sMin)).toFixed(3), ry: +(rnd() * TAU).toFixed(3), sy: +(0.9 + rnd() * 0.28).toFixed(3) });
      return true;
    };
    addFir(out.firsBig, 0, 0, 1.3, 1.55);
    for (var m = 0; m < 2; m++) { var ang = rnd() * TAU, dd = 3 + rnd() * 4; addFir(out.firsMid, Math.cos(ang) * dd, Math.sin(ang) * dd, 0.86, 1.05); }
    for (var m2 = 0; m2 < 3; m2++) { var ang2 = rnd() * TAU, dd2 = 4 + rnd() * 6; addFir(out.firsSmall, Math.cos(ang2) * dd2, Math.sin(ang2) * dd2, 0.45, 0.62); }
  }
  function scatterFir(arr, target, sMin, sMax, rMin, rMax, tries) {
    var guard = 0;
    while (arr.length < target && guard++ < tries) {
      var a2 = rnd() * TAU, r2 = rMin + rnd() * (rMax - rMin);
      var x = Math.cos(a2) * r2, z = Math.sin(a2) * r2;
      if (blocked(x, z, 1.2)) continue;
      arr.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +heightAt(x, z).toFixed(2), s: +(sMin + rnd() * (sMax - sMin)).toFixed(3), ry: +(rnd() * TAU).toFixed(3), sy: +(0.9 + rnd() * 0.28).toFixed(3) });
    }
    return arr.length;
  }
  scatterFir(out.firsBig, n(34), 1.28, 1.56, 90, 206, 400);
  scatterFir(out.firsMid, n(60), 0.84, 1.06, 58, 206, 500);
  scatterFir(out.firsSmall, n(110), 0.44, 0.64, 42, 208, 700);

  /* ---- 얼음 결정 첨탑 — 군락 12곳(각 10~12기) + 호숫가 16기 ---- */
  var CL = low ? 8 : 12;
  for (var c = 0; c < CL; c++) {
    var ca = c / CL * TAU + 0.26 + rnd() * 0.2;
    var cr = 58 + (c % 3) * 32 + rnd() * 12;
    var cx = Math.cos(ca) * cr, cz = Math.sin(ca) * cr;
    out.clusters.push({ x: +cx.toFixed(1), z: +cz.toFixed(1) });
    var cn = low ? 6 : 10 + (c % 3);
    for (var j = 0; j < cn; j++) {
      var sa = rnd() * TAU, sd = 1.2 + rnd() * 8;
      var sx = cx + Math.cos(sa) * sd, sz = cz + Math.sin(sa) * sd;
      if (blocked(sx, sz, 0)) continue;
      out.spires.push({ x: +sx.toFixed(2), z: +sz.toFixed(2), y: +heightAt(sx, sz).toFixed(2), s: +(0.7 + rnd() * 1.9).toFixed(3), h: +(1.8 + rnd() * 3.6).toFixed(3), ry: +(rnd() * TAU).toFixed(3), tilt: +(rnd() * 0.24 - 0.12).toFixed(3), col: j % 4 });
    }
  }
  var shoreN = n(16);
  for (var s = 0; s < shoreN; s++) {
    var sa2 = s / shoreN * TAU + 0.33 + rnd() * 0.12;
    var sr2 = SNOW.LAKE_R + 1.6 + rnd() * 5.2;
    var sx2 = Math.cos(sa2) * sr2, sz2 = Math.sin(sa2) * sr2;
    if (Math.abs(sx2) < 5 && sz2 > 30) continue;   /* 입구 길 비움 */
    out.spires.push({ x: +sx2.toFixed(2), z: +sz2.toFixed(2), y: +heightAt(sx2, sz2).toFixed(2), s: +(0.55 + rnd() * 1.1).toFixed(3), h: +(1.5 + rnd() * 2.2).toFixed(3), ry: +(rnd() * TAU).toFixed(3), tilt: +(rnd() * 0.2 - 0.1).toFixed(3), col: s % 4 });
  }

  /* ---- 서리 수정 64개 — 호숫가 + 첨탑 군락 곁 ---- */
  var CRY = n(64);
  var cg = 0;
  while (out.crystals.length < CRY && cg++ < 500) {
    var useCluster = out.crystals.length >= 26 && out.clusters.length;
    var cxx, czz;
    if (useCluster) {
      var cc = out.clusters[(out.crystals.length + cg) % out.clusters.length];
      var aa = rnd() * TAU, rr = 2 + rnd() * 9;
      cxx = cc.x + Math.cos(aa) * rr; czz = cc.z + Math.sin(aa) * rr;
    } else {
      var la = rnd() * TAU, lr = SNOW.LAKE_R + 0.8 + rnd() * 6.5;
      cxx = Math.cos(la) * lr; czz = Math.sin(la) * lr;
    }
    if (blocked(cxx, czz, 0)) continue;
    out.crystals.push({ x: +cxx.toFixed(2), z: +czz.toFixed(2), y: +heightAt(cxx, czz).toFixed(2), s: +(0.28 + rnd() * 0.5).toFixed(3), h: +(0.4 + rnd() * 0.6).toFixed(3), ry: +(rnd() * TAU).toFixed(3), tilt: +(rnd() * 0.5 - 0.25).toFixed(3) });
  }

  /* ---- 고대 빙하 아치 12기 · 빙하 다리 8기 ---- */
  var AR = n(12);
  for (var ar = 0; ar < AR; ar++) {
    var ga = ar / AR * TAU + 0.42 + rnd() * 0.16;
    var gr = 92 + (ar % 4) * 26 + rnd() * 12;
    var ax = Math.cos(ga) * gr, az = Math.sin(ga) * gr;
    if (blocked(ax, az, 4)) continue;
    out.arches.push({ x: +ax.toFixed(2), z: +az.toFixed(2), y: +heightAt(ax, az).toFixed(2), sx: +(6.5 + rnd() * 4.2).toFixed(2), sy: +(5.6 + rnd() * 3.4).toFixed(2), sz: +(4.6 + rnd() * 2.2).toFixed(2), ry: +(ga + Math.PI / 2 + (rnd() - 0.5) * 0.7).toFixed(3) });
  }
  var BR = n(8);
  for (var br = 0; br < BR; br++) {
    var ba = br / BR * TAU + 0.16 + rnd() * 0.14;
    var brr = 116 + (br % 3) * 28 + rnd() * 14;
    var bx = Math.cos(ba) * brr, bz = Math.sin(ba) * brr;
    if (blocked(bx, bz, 5)) continue;
    out.bridges.push({ x: +bx.toFixed(2), z: +bz.toFixed(2), y: +(heightAt(bx, bz) - 0.55).toFixed(2), s: +(0.85 + rnd() * 0.35).toFixed(3), ry: +(ba + Math.PI / 2 + (rnd() - 0.5) * 0.3).toFixed(3) });
  }

  out.counts = {
    firsBig: out.firsBig.length, firsMid: out.firsMid.length, firsSmall: out.firsSmall.length,
    firs: out.firsBig.length + out.firsMid.length + out.firsSmall.length,
    spires: out.spires.length, crystals: out.crystals.length, arches: out.arches.length, bridges: out.bridges.length,
    blizzard: low ? 96 : SNOW.NOMINAL.blizzard, groves: out.groves.length, clusters: out.clusters.length
  };
  return out;
}

/* ================================================================ 4) 상태 */
var active = null;        /* 현재 활성 독립 구역 id (null = 마을/필드) */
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
      '#v173zBanner{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 66px);transform:translate(-50%,-10px);opacity:0;pointer-events:none;z-index:57;transition:opacity .45s ease,transform .45s ease;max-width:92vw;}',
      '#v173zBanner.on{opacity:1;transform:translate(-50%,0);}',
      '#v173zBanner .v173z-ban-in{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 30px 9px;background:linear-gradient(180deg,rgba(24,31,44,.95),rgba(14,19,29,.95));border-top:1px solid rgba(231,200,115,.92);border-bottom:1px solid rgba(231,200,115,.55);border-radius:4px;box-shadow:0 10px 26px rgba(0,0,0,.42),inset 0 0 0 1px rgba(231,200,115,.12);}',
      '#v173zBanner .v173z-ban-kicker{font-size:10px;font-weight:700;letter-spacing:.26em;color:#e7c873;line-height:1.2;white-space:nowrap;}',
      '#v173zBanner .v173z-ban-name{font-size:18px;font-weight:800;letter-spacing:.06em;color:#f7f2e3;line-height:1.25;text-shadow:0 1px 6px rgba(0,0,0,.5);}',
      '#v173zBanner .v173z-ban-sub{font-size:10.5px;font-weight:600;letter-spacing:.08em;color:#c6d2e2;line-height:1.2;white-space:nowrap;}',
      '#v173zBanner .v173z-ban-name:before,#v173zBanner .v173z-ban-name:after{content:"";display:inline-block;width:18px;height:1px;background:linear-gradient(90deg,rgba(231,200,115,0),rgba(231,200,115,.9));vertical-align:middle;margin:0 8px;}',
      '#v173zBanner .v173z-ban-name:after{transform:scaleX(-1);}',
      '@media (max-height:560px){#v173zBanner{top:calc(env(safe-area-inset-top,0px) + 38px);}#v173zBanner .v173z-ban-in{padding:5px 22px 6px;}#v173zBanner .v173z-ban-name{font-size:15px;}#v173zBanner .v173z-ban-sub{display:none;}}',
      '.v173z-new{display:inline-block;font-style:normal;font-size:9px;font-weight:800;letter-spacing:.06em;color:#2a2110;background:#e7c873;border-radius:4px;padding:0 4px;margin-left:4px;vertical-align:middle;line-height:1.5;}'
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
    el.innerHTML = '<div class="v173z-ban-in"><span class="v173z-ban-kicker">NEW ZONE · Lv.' + z.lv[0] + '–' + z.lv[1] + '</span><b class="v173z-ban-name">' + escHtml(z.ko) + '</b><span class="v173z-ban-sub">' + escHtml(z.en) + ' · r=' + z.r + 'm</span></div>';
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
var SNOW_EMBLEM_SVG = '<svg class="v153-wh-emblem" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
  '<defs><linearGradient id="v173s-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16305c"/><stop offset=".55" stop-color="#5f96cf"/><stop offset="1" stop-color="#dff0ff"/></linearGradient>' +
  '<linearGradient id="v173s-gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4faff"/><stop offset="1" stop-color="#a9d3ee"/></linearGradient></defs>' +
  '<rect width="160" height="100" fill="url(#v173s-sky)"/>' +
  '<ellipse cx="121" cy="24" rx="12" ry="12" fill="#f4f9ff" opacity=".95"/><ellipse cx="116" cy="21" rx="4" ry="3" fill="#ffffff" opacity=".7"/>' +
  '<g fill="#ffffff" opacity=".8"><ellipse cx="36" cy="20" rx="12" ry="4.6"/><ellipse cx="46" cy="18" rx="8" ry="4"/><ellipse cx="27" cy="22" rx="7" ry="3.2"/><ellipse cx="86" cy="30" rx="9" ry="3.4"/></g>' +
  '<path d="M0 62 L28 35 L48 55 L72 26 L98 56 L120 40 L160 66 V100 H0 Z" fill="#7fb3dd" opacity=".85"/>' +
  '<path d="M28 35 L36 44 L28 47 L21 42 Z M72 26 L81 38 L72 42 L64 35 Z M120 40 L128 49 L120 52 L113 46 Z" fill="#f2faff"/>' +
  '<path d="M0 68 Q40 60 80 66 T160 62 V100 H0 Z" fill="url(#v173s-gnd)"/>' +
  '<ellipse cx="80" cy="84" rx="34" ry="9" fill="#8fd0f2"/><ellipse cx="80" cy="83" rx="24" ry="5.4" fill="#c4ecff" opacity=".75"/>' +
  '<g fill="#cdeeff" stroke="#ffffff" stroke-width=".8"><polygon points="22,80 16,80 12,58 19,58"/><polygon points="30,82 25,82 24,66 29,66"/><polygon points="138,80 132,80 128,56 135,56"/><polygon points="146,84 141,84 140,70 145,70"/></g>' +
  '<g fill="#2c5a52"><polygon points="50,70 44,80 56,80"/><polygon points="50,64 43,74 57,74"/><polygon points="108,70 102,80 114,80"/><polygon points="108,63 100,74 116,74"/></g>' +
  '<g fill="#f4faff"><polygon points="50,64 46.5,69.5 53.5,69.5"/><polygon points="108,63 104,69 112,69"/></g>' +
  '<g fill="#a8dcff" opacity=".55"><polygon points="66,88 68,88 74,100 60,100"/><polygon points="94,88 96,88 106,100 90,100"/></g>' +
  '</svg>';

function hubCardHTML(current) {
  var z = getZone('snow');
  return '<button type="button" class="v153-wh-card v173z-hubcard' + (current ? ' current' : '') + '" role="listitem"' +
    ' ' + SNOW_ZONE_ATTR + '="snow" data-kind="field"' +
    ' style="--v153-c:#58B8E8;--v153-g1:#8FD8FF;--v153-g2:#2E6FB8"' +
    (current ? ' aria-current="true"' : '') +
    ' aria-label="' + escHtml(z.ko + ' — ' + z.desc) + '">' +
    '<span class="v153-wh-thumb">' + SNOW_EMBLEM_SVG + '</span>' +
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
function worldMapCardHTML(current) {
  var z = getZone('snow');
  return '<button type="button" class="v63-wm-card v173z-wmcard' + (current ? ' is-here' : '') + '"' +
    ' ' + SNOW_ZONE_ATTR + '="snow" style="--pin:#58B8E8"' +
    ' aria-label="' + escHtml(z.ko + ' — r=' + z.r + 'm 신규 대형 구역 워프') + '">' +
    '<img src="assets/artpack/milestones/snow_badge.webp?v=180" alt="" draggable="false">' +
    '<span><b>' + escHtml(z.ko) + '<em class="v173z-new">NEW</em></b><small>r=' + z.r + 'm · 신규 대형 구역 · Lv.' + z.lv[0] + '~' + z.lv[1] + '</small></span>' +
  '</button>';
}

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

function buildFirGeometry() {
  /* 단위 전나무(높이 ≈ 6.4m) — 줄기 + 3층 잎 + 꼭대기 눈 캡(층마다). 버텍스 컬러로 1드로우콜. */
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(0.24, 0.36, 1.7, 6), y: 0.85, color: 0x5a4536 },
    { geo: new THREE.ConeGeometry(1.78, 2.6, 8), y: 2.55, color: 0x2c5a52 },
    { geo: new THREE.ConeGeometry(1.38, 2.2, 8), y: 4.02, color: 0x33685c },
    { geo: new THREE.ConeGeometry(0.96, 1.95, 8), y: 5.42, color: 0x3c7466 },
    { geo: new THREE.ConeGeometry(0.75, 1.04, 8), y: 3.33, color: 0xeef7ff },
    { geo: new THREE.ConeGeometry(0.58, 0.88, 8), y: 4.68, color: 0xf3faff },
    { geo: new THREE.ConeGeometry(0.4, 0.78, 8), y: 6.005, color: 0xf9fdff }
  ]);
}

function buildBridgeGeometry() {
  /* 빙하 다리 단위(길이 13m) — 상판 + 양끝 기둥 + 눈 덮인 상판. 버텍스 컬러 1드로우콜. */
  return mergeGeos([
    { geo: new THREE.BoxGeometry(13, 0.7, 3.2), y: 3.15, color: 0xbfe3f7 },
    { geo: new THREE.BoxGeometry(13.2, 0.18, 3.3), y: 3.56, color: 0xf4fbff },
    { geo: new THREE.BoxGeometry(1.7, 3.0, 2.7), x: -5.5, y: 1.5, color: 0x9cc9e6 },
    { geo: new THREE.BoxGeometry(1.7, 3.0, 2.7), x: 5.5, y: 1.5, color: 0x9cc9e6 },
    { geo: new THREE.BoxGeometry(1.9, 0.2, 2.9), x: -5.5, y: 3.05, color: 0xf4fbff },
    { geo: new THREE.BoxGeometry(1.9, 0.2, 2.9), x: 5.5, y: 3.05, color: 0xf4fbff }
  ]);
}

function buildPortalBaseGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(3.3, 3.7, 0.42, 12), y: 0.21, color: 0x8fb7d4 },
    { geo: new THREE.CylinderGeometry(2.5, 2.6, 0.14, 12), y: 0.48, color: 0xd9eeff },
    { geo: new THREE.BoxGeometry(0.8, 3.8, 0.8), x: -3.25, y: 2.1, color: 0xa9cde6 },
    { geo: new THREE.BoxGeometry(0.8, 3.8, 0.8), x: 3.25, y: 2.1, color: 0xa9cde6 },
    { geo: new THREE.ConeGeometry(0.62, 1.4, 5), x: -3.25, y: 4.7, color: 0xdff4ff },
    { geo: new THREE.ConeGeometry(0.62, 1.4, 5), x: 3.25, y: 4.7, color: 0xdff4ff }
  ]);
}

function buildTerrainGeometry(rings, segs, rOut) {
  var pos = [0, heightAt(0, 0), 0], uv = [0.5, 0.5], idx = [];
  for (var i = 1; i <= rings; i++) {
    var t = i / rings, r = rOut * Math.pow(t, 1.55);
    for (var j = 0; j < segs; j++) {
      var a = j / segs * TAU;
      var x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, heightAt(x, z), z);
      uv.push(x / 9, z / 9);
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
  geo.computeBoundingSphere();
  return geo;
}

function buildSkyMaterial(p) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(p.skyTop) }, mid: { value: new THREE.Color(p.skyMid) }, bot: { value: new THREE.Color(p.skyBot) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h,0.0,1.0), 0.55)) : mix(mid, bot, pow(clamp(-h,0.0,1.0), 0.5)); gl_FragColor = vec4(c, 1.0); }'
  });
}

function isLowSpec() {
  try { return (W.quality === 'low' || W.quality === 'ultra' || W.lowFps === true || (W.particleScale != null && W.particleScale <= 0.5)); } catch (e) { return false; }
}

/* ================================================================ 8) 서리 설원 빌드 (Lazy · 첫 진입 때 1회) */
function buildSnowZone(scene, Fd) {
  if (built.snow) return built.snow;
  if (!THREE) return null;
  scene = scene || (W.field && W.field.scene);
  Fd = Fd || W.field;
  if (!scene) return null;
  var zone = getZone('snow');
  var p = zone.palette;
  var low = isLowSpec();
  var plan = planSnow({ low: low });
  var group = new THREE.Group();
  group.name = 'v173Zone-snow';
  group.visible = false;

  /* ---- ① 스카이 돔 (플레이어를 따라다님 · 반경 400 < 카메라 far 560) ---- */
  var sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), buildSkyMaterial(p));
  sky.name = 'v173snow_sky'; sky.frustumCulled = false; sky.renderOrder = -2;
  group.add(sky);

  /* ---- ② 지형 원반 r=250m + 얼어붙은 중앙 호수 ---- */
  var segs = low ? 48 : 64, rings = low ? 36 : 46;
  var terrainGeo = buildTerrainGeometry(rings, segs, SNOW.OUT_R);
  var snowTex = null;
  try {
    if (W.tex && W.tex.snow && W.tex.snow.clone) {
      snowTex = W.tex.snow.clone();
      snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping;
      if (snowTex.repeat && snowTex.repeat.set) snowTex.repeat.set(1, 1);
      snowTex.needsUpdate = true;
    }
  } catch (e) { snowTex = null; }
  var terrain = new THREE.Mesh(terrainGeo, new THREE.MeshStandardMaterial({ color: snowTex ? 0xffffff : 0xe9f5ff, map: snowTex || null, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.5 }));
  terrain.name = 'v173snow_terrain'; terrain.frustumCulled = false; terrain.receiveShadow = true;
  group.add(terrain);

  var lake = new THREE.Mesh(new THREE.CircleGeometry(SNOW.LAKE_R, 56), new THREE.MeshStandardMaterial({ color: 0x9fd5f2, roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.93, envMapIntensity: 1.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  lake.rotation.x = -Math.PI / 2; lake.position.y = 0.07; lake.name = 'v173snow_lake'; lake.frustumCulled = false; lake.receiveShadow = true;
  group.add(lake);
  var rim = new THREE.Mesh(new THREE.RingGeometry(SNOW.LAKE_R, SNOW.LAKE_RIM_R, 56), new THREE.MeshStandardMaterial({ color: 0xf2faff, roughness: 0.7, transparent: true, opacity: 0.82, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.05; rim.name = 'v173snow_lakeRim'; rim.frustumCulled = false;
  group.add(rim);

  /* ---- 공용 인스턴스 배치 헬퍼 ---- */
  var dummy = new THREE.Object3D(), col = new THREE.Color();
  function placeInstanced(geo, mat, list, opts) {
    opts = opts || {};
    if (!list.length) return null;
    var mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.name = opts.name || 'v173snow_inst';
    mesh.frustumCulled = false;
    mesh.castShadow = !!opts.cast; mesh.receiveShadow = !!opts.receive;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      dummy.position.set(it.x, (it.y || 0) + (opts.yOff || 0), it.z);
      dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      if (opts.mode === 'tree') { dummy.scale.set(it.s, it.s * (it.sy || 1), it.s); }
      else if (opts.mode === 'spire') { dummy.rotation.set(it.tilt || 0, it.ry || 0, (it.tilt || 0) * 0.6); dummy.scale.set(it.s, it.h, it.s); }
      else if (opts.mode === 'crystal') { dummy.rotation.set(it.tilt || 0, it.ry || 0, (it.tilt || 0) * 0.5); dummy.scale.set(it.s, it.h, it.s); }
      else if (opts.mode === 'arch') { dummy.scale.set(it.sx, it.sy, it.sz); }
      else if (opts.mode === 'bridge') { var bs = it.s || 1; dummy.scale.set(bs, bs, bs); }
      else { var us = it.s || 1; dummy.scale.set(us, us, us); }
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
  }

  /* ---- ③ 얼음 결정 첨탑 147기 (1콜) — 밑면이 지형에 닿도록 지오메트리를 y 0..1 로 옮긴다 ---- */
  var spireGeo = new THREE.ConeGeometry(1, 1, 5); spireGeo.translate(0, 0.5, 0);
  var spireMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.15, flatShading: true, emissive: 0x1d4f7a, emissiveIntensity: 0.18, envMapIntensity: 1.25 });
  var spires = placeInstanced(spireGeo, spireMat, plan.spires, { name: 'v173snow_spires', cast: true, mode: 'spire', colors: [0xcdeeff, 0xa8dcff, 0xe8f8ff, 0x8ecbf2] });

  /* ---- ④ 눈 덮인 전나무 3단 높이 (3콜) ---- */
  var firGeo = buildFirGeometry();
  var firMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.0, flatShading: true, envMapIntensity: 0.35 });
  var firsSmall = placeInstanced(firGeo, firMat, plan.firsSmall, { name: 'v173snow_firsSmall', cast: true, mode: 'tree' });
  var firsMid = placeInstanced(firGeo, firMat, plan.firsMid, { name: 'v173snow_firsMid', cast: true, mode: 'tree' });
  var firsBig = placeInstanced(firGeo, firMat, plan.firsBig, { name: 'v173snow_firsBig', cast: true, mode: 'tree' });

  /* ---- ⑤ 고대 빙하 아치 12기 · 빙하 다리 8기 (각 1콜) ---- */
  var archMat = new THREE.MeshStandardMaterial({ color: 0xbfe4fa, roughness: 0.16, metalness: 0.2, transparent: true, opacity: 0.92, flatShading: true, envMapIntensity: 1.3, emissive: 0x1a4a72, emissiveIntensity: 0.14 });
  var arches = placeInstanced(new THREE.TorusGeometry(1, 0.16, 6, 18, Math.PI), archMat, plan.arches, { name: 'v173snow_arches', cast: true, mode: 'arch' });
  var bridgeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.22, metalness: 0.18, flatShading: true, envMapIntensity: 1.25 });
  var bridges = placeInstanced(buildBridgeGeometry(), bridgeMat, plan.bridges, { name: 'v173snow_bridges', cast: true, mode: 'bridge' });

  /* ---- ⑥ 서리 수정 64개 (1콜 · 발광) — 팔면체 원점을 밑면으로 옮겨 지형에 박히게 ---- */
  var crystalGeo = new THREE.OctahedronGeometry(1, 0); crystalGeo.translate(0, 1, 0);
  var crystalMat = new THREE.MeshStandardMaterial({ color: 0xd8f6ff, emissive: 0x5fd0ff, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.1, flatShading: true });
  var crystals = placeInstanced(crystalGeo, crystalMat, plan.crystals, { name: 'v173snow_crystals', mode: 'crystal' });

  /* ---- ⑦ 눈보라 입자 1콜 (InstancedMesh 160 · 플레이어 주변 랩) ---- */
  var BL_N = plan.counts.blizzard;
  var blMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false });
  var blizzard = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.085, 0), blMat, BL_N);
  blizzard.name = 'v173snow_blizzard'; blizzard.frustumCulled = false;
  try { if (THREE.DynamicDrawUsage && blizzard.instanceMatrix && blizzard.instanceMatrix.setUsage) blizzard.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } catch (e) {}
  var blData = [];
  var brnd = mulberry32(0x5170B1A2);
  for (var bi = 0; bi < BL_N; bi++) {
    blData.push({ x: (brnd() * 2 - 1) * 15, y: 0.4 + brnd() * 12.6, z: (brnd() * 2 - 1) * 15, sp: 1.3 + brnd() * 1.8, s: 0.7 + brnd() * 1.5, ph: brnd() * TAU, ry: brnd() * TAU });
  }
  for (var bj = 0; bj < BL_N; bj++) {
    var q0 = blData[bj]; dummy.position.set(q0.x, q0.y, q0.z); dummy.rotation.set(0, q0.ry, 0); dummy.scale.set(q0.s, q0.s, q0.s); dummy.updateMatrix(); blizzard.setMatrixAt(bj, dummy.matrix);
  }
  blizzard.instanceMatrix.needsUpdate = true;
  group.add(blizzard);

  /* ---- ⑧ 포탈 게이트 (마을 귀환) — 기단 1 + 링 1 + 문 1 ---- */
  var portalBaseY = heightAt(SNOW.PORTAL.x, SNOW.PORTAL.z);
  var portalGrp = new THREE.Group();
  portalGrp.name = 'v173snow_portal'; portalGrp.position.set(SNOW.PORTAL.x, portalBaseY, SNOW.PORTAL.z);
  var pBase = new THREE.Mesh(buildPortalBaseGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55, metalness: 0.1, flatShading: true, envMapIntensity: 0.7 }));
  pBase.name = 'v173snow_portalBase'; pBase.castShadow = true; pBase.receiveShadow = true; pBase.frustumCulled = false;
  portalGrp.add(pBase);
  var pRing = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.24, 8, 30), new THREE.MeshStandardMaterial({ color: 0xbfeeff, emissive: 0x6fd0ff, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.2 }));
  pRing.position.y = 3.6; pRing.name = 'v173snow_portalRing'; pRing.frustumCulled = false;
  portalGrp.add(pRing);
  var pDisc = new THREE.Mesh(new THREE.CircleGeometry(2.52, 30), new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
  pDisc.position.set(0, 3.6, 0.02); pDisc.name = 'v173snow_portalDisc'; pDisc.frustumCulled = false;
  portalGrp.add(pDisc);
  group.add(portalGrp);

  scene.add(group);

  /* ---- 통계: 메시 수(=본 패스 드로우콜) · 인스턴스 합계 · 삼각형 ---- */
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

  var b = {
    zone: 'snow', group: group, palette: p, low: low, plan: plan,
    fog: new THREE.FogExp2(p.fog, p.fogDensity),
    sky: sky, terrain: terrain, lake: lake, rim: rim,
    spires: spires, firsSmall: firsSmall, firsMid: firsMid, firsBig: firsBig, arches: arches, bridges: bridges, crystals: crystals,
    blizzard: { mesh: blizzard, data: blData, t: 0, windX: -2.6, windZ: 1.1 },
    portal: { grp: portalGrp, ring: pRing, disc: pDisc, x: SNOW.PORTAL.x, z: SNOW.PORTAL.z, y: portalBaseY },
    clusterPts: plan.clusters.slice(),
    stats: {
      zone: 'snow', ko: zone.ko, radius: SNOW.R, playRadius: SNOW.PLAY_R, lakeRadius: SNOW.LAKE_R, terrainOutRadius: SNOW.OUT_R,
      low: low, drawCalls: meshes, meshes: meshes, instancedMeshes: instN, instances: instances,
      shadowCasters: shadowCasters, triangles: tris,
      counts: JSON.parse(JSON.stringify(plan.counts)),
      perMesh: { spires: plan.counts.spires, firsSmall: plan.counts.firsSmall, firsMid: plan.counts.firsMid, firsBig: plan.counts.firsBig, crystals: plan.counts.crystals, arches: plan.counts.arches, bridges: plan.counts.bridges, blizzard: plan.counts.blizzard }
    }
  };
  built.snow = b;
  state.builds++;
  return b;
}

/* ================================================================ 9) 마을 스냅샷 · 가시성 강제 */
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

/* ================================================================ 10) 구역 톤 · 프레임 훅 */
function applyTone(Fd, p) {
  if (!p) return;
  if (Fd.scene.fog && Fd.scene.fog.isFogExp2) { Fd.scene.fog.color.setHex(p.fog); Fd.scene.fog.density = p.fogDensity; }
  if (Fd.sun) {
    Fd.sun.color.setHex(p.sun); Fd.sun.intensity = p.sunInt;
    /* 구역 고유 태양 각도(하루 시간대 경로 대신 고정) — 그림자 텍셀 스냅 유지 */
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

function updateBlizzard(b, dt, px, pz) {
  var B = b.blizzard, m = B.mesh; if (!m) return;
  B.t += dt;
  var arr = B.data, n = arr.length;
  var dummy = B._d || (B._d = new THREE.Object3D());
  for (var i = 0; i < n; i++) {
    var q = arr[i];
    q.x += (B.windX + Math.sin(B.t * 0.9 + q.ph) * 0.9) * dt;
    q.y -= q.sp * dt;
    q.z += (B.windZ + Math.cos(B.t * 0.7 + q.ph) * 0.9) * dt;
    var dx = q.x - px, dz = q.z - pz;
    if (dx > 15) q.x -= 30; else if (dx < -15) q.x += 30;
    if (dz > 15) q.z -= 30; else if (dz < -15) q.z += 30;
    if (q.y < 0.1) { q.y = 12.8 + (i % 7) * 0.12; q.x = px + (((i * 37) % 30) - 15); q.z = pz + (((i * 53) % 30) - 15); }
    dummy.position.set(q.x, q.y, q.z);
    dummy.rotation.set(0, q.ry + B.t * 0.6, 0);
    dummy.scale.set(q.s, q.s, q.s);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
  }
  m.instanceMatrix.needsUpdate = true;
}

var _mhCtxEl = null, _boothLayerSeen = null;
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

/* 마을 updateField 원본 뒤에 매 프레임 실행 — 구역 톤·높이·눈보라·포탈·가시성 강제 */
function zoneFrame(dt) {
  var Fd = W.field; if (!Fd || !Fd.scene) return;
  var b = built[active]; if (!b) return;
  enforceZoneVisibility(Fd, b);
  applyTone(Fd, b.palette);
  var p = Fd.player;
  /* 지형 높이 — 히어로·동반 펫을 눈 언덕 위에 올린다 */
  if (Fd.hero && Fd.hero.group) Fd.hero.group.position.y += heightAt(p.x, p.z);
  if (Fd.party) for (var i = 0; i < Fd.party.length; i++) { var q = Fd.party[i]; if (q && q.pet && q.pet.group) q.pet.group.position.y += heightAt(q.x, q.z); }
  /* 스카이 돔 = 플레이어 추적(카메라 far 560 안 유지) */
  if (b.sky) b.sky.position.set(p.x, 0, p.z);
  updateBlizzard(b, dt, p.x, p.z);
  /* 포탈 게이트 회전·맥동 */
  try {
    if (b.portal.ring) b.portal.ring.rotation.z += dt * 0.35;
    if (b.portal.disc) { b.portal.disc.material.opacity = 0.28 + 0.12 * Math.sin(b.blizzard.t * 2.4); b.portal.disc.rotation.z -= dt * 0.5; }
  } catch (e) {}
  hideVillageDom();
  state.frames++;
}

/* ================================================================ 11) 구역 진입 / 이탈 */
function portalInfo() {
  if (active !== 'snow') return null;
  var Fd = W.field; if (!Fd || !Fd.player) return null;
  var p = Fd.player; var d = Math.hypot(p.x - SNOW.PORTAL.x, p.z - SNOW.PORTAL.z);
  return { zone: 'snow', x: SNOW.PORTAL.x, z: SNOW.PORTAL.z, r: SNOW.PORTAL.ctxR, dist: +d.toFixed(2), inRange: d <= SNOW.PORTAL.ctxR, label: '마을로 귀환' };
}

function leaveZone(opts) {
  opts = opts || {};
  if (!active) return { ok: false, reason: 'no-active-zone' };
  var Fd = W.field;
  var prev = active;
  var prevZone = getZone(prev);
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

function enterZone(id, opts) {
  opts = opts || {};
  var z = getZone(id);
  if (!z) return { ok: false, id: id, reason: 'unknown-zone' };
  if (z.id === 'village') return active ? leaveZone(opts) : { ok: false, id: 'village', reason: 'already-village' };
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
  if (!z.playable) {
    toast('「' + z.ko + '」 대형 구역은 다음 업데이트에서 열려요!', 'warn');
    return { ok: false, id: z.id, reason: 'not-built', name: z.ko, r: z.r };
  }
  if (active === z.id) {
    showBanner(z);
    return { ok: true, id: z.id, already: true, r: z.r, zone: z };
  }
  if (active) leaveZone({ silent: true });
  var b = z.id === 'snow' ? buildSnowZone(Fd.scene, Fd) : null;
  if (!b) return { ok: false, id: z.id, reason: 'build-failed' };

  saved = captureVillage(Fd);
  /* 마을 연못 웨이드 판정 무력화(같은 좌표계라 호수 근처에서 첨벙임 방지) — 이탈 시 복구 */
  try { Fd.POND = { x: 99999, z: 99999, r: 0.001 }; } catch (e) {}
  Fd.scene.fog = b.fog;
  b.group.visible = true;
  active = z.id;
  state.enters++; state.lastEnterAt = now();

  /* 스폰 배치 · 카메라 기준 재정렬 */
  var sp = z.spawn || SNOW.SPAWN;
  Fd.player.x = sp.x; Fd.player.z = sp.z; Fd.player.y = 0; Fd.player.vx = 0; Fd.player.vz = 0; Fd.player.vy = 0; Fd.player.facing = sp.facing; Fd.player.jumping = false;
  try { if (typeof W.resetFieldCameraAndBasis === 'function') W.resetFieldCameraAndBasis(); else if (typeof W.resetCam === 'function') W.resetCam(); } catch (e) {}
  enforceZoneVisibility(Fd, b);
  applyTone(Fd, b.palette);
  if (Fd.hero && Fd.hero.group) Fd.hero.group.position.set(sp.x, heightAt(sp.x, sp.z), sp.z);
  showBanner(z);
  if (!opts.silent) toast('❄️ ' + z.ko + ' 도착! · r=' + z.r + 'm 대형 구역 — 입구 포탈로 마을에 돌아와요', 'good');
  broadcastZone(z.id, 'village', z);
  return { ok: true, id: z.id, zone: z, r: z.r, spawn: { x: sp.x, z: sp.z }, built: true, stats: b.stats };
}

function currentZone() { return active; }

function broadcastZone(id, from, z) {
  try {
    if (typeof root.dispatchEvent !== 'function') return;
    var detail = { id: id, from: from, r: z ? z.r : 0, ko: z ? z.ko : '마을 광장', at: now(), source: 'v173zones' };
    var ev = null;
    try { ev = new root.CustomEvent('cpl:zone', { detail: detail }); } catch (e) { ev = null; }
    if (!ev && root.document && root.document.createEvent) { ev = root.document.createEvent('CustomEvent'); ev.initCustomEvent('cpl:zone', false, false, detail); }
    if (ev) root.dispatchEvent(ev);
  } catch (e) {}
}

/* ================================================================ 12) 런타임 훅 (원본 파일 무수정) */
function wrapOnce(obj, key, flag, wrap) {
  if (!obj || typeof obj[key] !== 'function' || HOOKED[flag]) return false;
  HOOKED[flag] = true;
  var orig = obj[key];
  var wrapped = wrap(orig);
  wrapped.__v173z = true; wrapped.__orig = orig;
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
        var zz = getZone(active);
        var r = zz && zz.r ? zz.r - 1.0 : SNOW.PLAY_R;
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
      if (active === 'snow') {
        var Fd = W.field; var p = Fd && Fd.player;
        var ctx = null;
        if (p) {
          var d = Math.hypot(p.x - SNOW.PORTAL.x, p.z - SNOW.PORTAL.z);
          if (d <= SNOW.PORTAL.ctxR) ctx = { type: 'v173portal', zone: 'snow', name: '마을로 귀환', d: d };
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
    if (active === 'snow' && D.app && D.app.mode === 'field' && doc) {
      try {
        var btn = doc.getElementById('btnContext'); if (!btn) return;
        var ctx = W.findContext ? W.findContext() : null;
        if (!ctx || ctx.type !== 'v173portal') { btn.classList.remove('show'); btn._ctxKey = null; return; }
        var txt = '마을로 귀환';
        var key = 'v173portal:' + txt;
        if (btn._ctxKey !== key) {
          btn._ctxKey = key; btn.setAttribute('data-type', 'v173portal');
          btn.innerHTML = (UI.icon ? UI.icon('door') : '') + '<span id="ctxLabel">' + txt + '</span>';
          btn.classList.remove('bounce'); void btn.offsetWidth; btn.classList.add('bounce');
        }
        btn.classList.add('show');
        return;
      } catch (e) { state.errors++; }
    }
    return orig.apply(this, arguments);
  };
  wrapped.__v173z = true; wrapped.__orig = orig;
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
  wrapped.__v173z = true; wrapped.__orig = orig;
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
      var zz = getZone(active);
      return { zone: zz.ko, id: zz.id, day: day, phase: '한파', text: zz.ko + ' · ' + day + '일차' };
    }
    return orig.apply(this, arguments);
  };
  wrapped.__v173z = true; wrapped.__orig = orig;
  A.zoneInfo = wrapped;
  return true;
}

function hookWildPause() {
  /* 마을 몬스터 AI·피해 완전 정지 — 설원 좌표가 마을 좌표계와 겹쳐도 투명 몹에게 맞지 않는다 (v93·v171 이 W.wildUiPaused 를 공통으로 본다) */
  return wrapOnce(W, 'wildUiPaused', 'wildPause', function (orig) {
    return function () {
      if (active) return true;
      return orig.apply(this, arguments);
    };
  });
}

function hookToast() {
  /* 설원에서는 마을 안전구역 경계 토스트(반경 49m)가 뜨지 않게 — 구역 좌표가 마을 좌표와 겹치는 데서 오는 오안내 차단 */
  var UI = D.UI; if (!UI || typeof UI.toast !== 'function' || HOOKED.toast) return false;
  HOOKED.toast = true;
  var orig = UI.toast;
  var wrapped = function (msg, tone) {
    if (active === 'snow' && typeof msg === 'string' && msg.indexOf('안전 구역') >= 0) return;
    return orig.apply(this, arguments);
  };
  wrapped.__v173z = true; wrapped.__orig = orig;
  UI.toast = wrapped;
  return true;
}

function hookFastTravel() {
  return wrapOnce(W, 'fastTravel', 'fast', function (orig) {
    return function (id) {
      if (id === 'v173snow' || id === 'v173-snow' || id === 'snow') return enterZone('snow', { via: 'fastTravel' });
      if (active) leaveZone({ silent: true });
      return orig.apply(this, arguments);
    };
  });
}

function hookMinimap() {
  return wrapOnce(W, 'drawMinimap', 'mini', function (orig) {
    return function (ctx, size) {
      if (active === 'snow') { drawSnowMinimap(ctx, size); return; }
      return orig.apply(this, arguments);
    };
  });
}

function drawSnowMinimap(ctx, size) {
  try {
    var b = built.snow; var Fd = W.field; var p = Fd.player;
    var R = SNOW.R + 10; var s = size / (R * 2); var m = function (v) { return size / 2 + v * s; };
    ctx.clearRect(0, 0, size, size);
    ctx.save(); ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 1, 0, TAU); ctx.clip();
    ctx.fillStyle = '#b9d9f0'; ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#eef8ff'; ctx.beginPath(); ctx.arc(size / 2, size / 2, SNOW.R * s, 0, TAU); ctx.fill();
    /* 얼어붙은 호수 */
    ctx.fillStyle = '#8fd0f2'; ctx.beginPath(); ctx.arc(m(0), m(0), SNOW.LAKE_R * s, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, 1.4 * s); ctx.stroke();
    /* 첨탑 군락 */
    if (b) {
      ctx.fillStyle = 'rgba(120,196,236,.85)';
      for (var i = 0; i < b.clusterPts.length; i++) { var c = b.clusterPts[i]; ctx.beginPath(); ctx.arc(m(c.x), m(c.z), Math.max(1.6, 4.6 * s), 0, TAU); ctx.fill(); }
    }
    /* 포탈 게이트 (골드) */
    ctx.fillStyle = '#e7c873'; ctx.strokeStyle = '#3b2f12'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(m(SNOW.PORTAL.x), m(SNOW.PORTAL.z), Math.max(3, 5.2 * s), 0, TAU); ctx.fill(); ctx.stroke();
    /* 플레이어 점 */
    var pulse = 0.6 + 0.4 * Math.sin((Fd.t || 0) * 5);
    ctx.fillStyle = 'rgba(232,88,74,' + (0.7 + 0.3 * pulse) + ')'; ctx.beginPath(); ctx.arc(m(p.x), m(p.z), Math.max(3, 5 * s), 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(m(p.x), m(p.z), Math.max(1.2, 2 * s), 0, TAU); ctx.fill();
    ctx.restore();
  } catch (e) { state.errors++; }
}

/* WorldHub 카드 주입 · enterWorld 래핑 */
function injectHubCard() {
  if (!doc || !doc.getElementById) return false;
  var grid = doc.getElementById('v153WhGrid'); if (!grid) return false;
  try {
    var cur = active === 'snow';
    var ex = grid.querySelector ? grid.querySelector('[' + SNOW_ZONE_ATTR + '="snow"]') : null;
    if (ex) {
      if (ex.classList) ex.classList.toggle('current', cur);
      return true;
    }
    if (typeof grid.insertAdjacentHTML === 'function') grid.insertAdjacentHTML('beforeend', hubCardHTML(cur));
    return true;
  } catch (e) { return false; }
}
function hookHubCards() {
  var WH = root.WorldHub || D.WorldHub; if (!WH || typeof WH.renderCards !== 'function' || HOOKED.hubCards) return false;
  HOOKED.hubCards = true;
  var orig = WH.renderCards;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { injectHubCard(); } catch (e) {}
    return r;
  };
  wrapped.__v173z = true; wrapped.__orig = orig;
  WH.renderCards = wrapped;
  /* API.open/toggle 도 감싼다(버튼 클릭은 내부 toggle → 아래 버블 리스너가 동기 주입) */
  ['open', 'toggle'].forEach(function (k) {
    if (typeof WH[k] !== 'function') return;
    var o2 = WH[k];
    var w2 = function () { var r = o2.apply(this, arguments); try { injectHubCard(); } catch (e) {} return r; };
    w2.__v173z = true; w2.__orig = o2; WH[k] = w2;
  });
  return true;
}
function hookHubEnter() {
  var WH = root.WorldHub || D.WorldHub; if (!WH || typeof WH.enterWorld !== 'function' || HOOKED.hubEnter) return false;
  HOOKED.hubEnter = true;
  var orig = WH.enterWorld;
  var wrapped = function (id, opts) {
    if (id === 'snow' || id === 'v173snow' || id === 'v173-snow') return enterZone('snow', opts || {});
    if (active && !(opts && opts.__v173keep)) leaveZone({ silent: true });
    return orig.apply(this, arguments);
  };
  wrapped.__v173z = true; wrapped.__orig = orig;
  WH.enterWorld = wrapped;
  try { WH.go = function (id, opts) { return wrapped.call(WH, id, opts); }; } catch (e) {}
  return true;
}

/* 월드 맵(#worldMapModal) 카드 주입 */
function injectWorldMapCard() {
  if (!doc || !doc.getElementById) return false;
  var list = doc.getElementById('worldMapList'); if (!list) return false;
  try {
    if (list.querySelector && list.querySelector('[' + SNOW_ZONE_ATTR + '="snow"]')) {
      var ex = list.querySelector('[' + SNOW_ZONE_ATTR + '="snow"]');
      if (ex.classList) ex.classList.toggle('is-here', active === 'snow');
      return true;
    }
    if (typeof list.insertAdjacentHTML === 'function') list.insertAdjacentHTML('beforeend', worldMapCardHTML(active === 'snow'));
    return true;
  } catch (e) { return false; }
}
function hookWorldMapOpen() {
  var A = D.UI && D.UI.arcade; if (!A || typeof A.openWorldMap !== 'function' || HOOKED.wmOpen) return false;
  HOOKED.wmOpen = true;
  var orig = A.openWorldMap;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { injectWorldMapCard(); } catch (e) {}
    return r;
  };
  wrapped.__v173z = true; wrapped.__orig = orig;
  A.openWorldMap = wrapped;
  return true;
}

/* WorldHub 모달은 내부 지역함수 renderCards/open 을 직접 부르므로 API 래핑만으로는 부족 — 모달 class/자식 변화를 관찰해 카드를 주입한다 */
var _hubObsTries = 0;
function observeHubModal() {
  if (!doc || !doc.getElementById || !root.MutationObserver) return false;
  var modal = doc.getElementById('v153WorldModal'); if (!modal) return false;
  if (modal.__v173zObs) return true;
  modal.__v173zObs = true;
  try {
    var mo = new root.MutationObserver(function () {
      try { if (modal.classList && modal.classList.contains('open')) injectHubCard(); } catch (e) {}
    });
    mo.observe(modal, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    if (modal.classList && modal.classList.contains('open')) injectHubCard();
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
  if (active !== 'snow') return false;
  var pi = portalInfo(); if (!pi || !pi.inRange) return false;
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
    var card = t.closest('[' + SNOW_ZONE_ATTR + ']');
    if (!card) return;
    var id = card.getAttribute(SNOW_ZONE_ATTR);
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    try { var WH = root.WorldHub || D.WorldHub; if (WH && typeof WH.close === 'function') WH.close(); } catch (er) {}
    try { if (D.UI && D.UI.arcade && typeof D.UI.arcade.closeWorldMap === 'function') D.UI.arcade.closeWorldMap(); } catch (er) {}
    if (id === 'snow') {
      var viaSnow = (card.closest && card.closest('#worldMapModal')) ? 'worldMap' : 'worldHub';
      /* v174 구역 모듈이 Z.enterZone 디스패처를 씌운 뒤에는 카드 클릭도 전체 체인으로 위임 —
         들판·숲·연못·유적이 활성이면 그 구역을 먼저 정리한 뒤 서리 설원으로 전환한다 */
      var Zsnow = (D && D.Zones) || null;
      if (Zsnow && typeof Zsnow.enterZone === 'function') Zsnow.enterZone('snow', { via: viaSnow });
      else enterZone('snow', { via: viaSnow });
    }
  }, true);
  /* WorldHub 모달 열림 뒤 버블 단계 — 버튼 클릭(내부 toggle)으로 열린 직후 카드를 동기 주입(MutationObserver 백업) */
  doc.addEventListener('click', function () {
    try {
      var m = doc.getElementById('v153WorldModal');
      if (m && m.classList && m.classList.contains('open')) injectHubCard();
    } catch (e) {}
  }, false);
  /* 컨텍스트 버튼 pointerdown 캡처 — 설원 포탈이면 마을 귀환 */
  doc.addEventListener('pointerdown', function (e) {
    if (active !== 'snow') return;
    var t = e && e.target; if (!t || !t.closest) return;
    if (!t.closest('#btnContext')) return;
    tryPortalInteract(e);
  }, true);
  /* E 키 캡처 — 설원 포탈 앞에서만 가로챈다 */
  try {
    root.addEventListener('keydown', function (e) {
      if (active !== 'snow') return;
      if (!e || (e.code !== 'KeyE' && e.key !== 'e' && e.key !== 'E')) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      tryPortalInteract(e);
    }, true);
  } catch (er) {}
  /* WorldHub 다른 월드 선택(내부 enterWorld → 'cpl:world' 브로드캐스트) 시 구역 자동 해제 */
  try {
    root.addEventListener('cpl:world', function (e) {
      var d = e && e.detail; if (!active || !d || d.source !== 'worldHub') return;
      if (d.id === 'snow') return;
      leaveZone({ silent: true, keepPosition: true });
    });
  } catch (er) {}
  return true;
}

/* ================================================================ 13) 설치 · 공개 API */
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
  return state.hookErrors === 0;
}

function snowStats() {
  var b = built.snow; return b ? JSON.parse(JSON.stringify(b.stats)) : null;
}
function stateInfo() {
  var z = active ? getZone(active) : null;
  return {
    version: VERSION, active: active, zone: z ? z.ko : null, radius: z ? z.r : 0,
    built: !!built.snow, low: built.snow ? built.snow.low : null,
    enters: state.enters, leaves: state.leaves, builds: state.builds, frames: state.frames,
    errors: state.errors, hookErrors: state.hookErrors, lastError: state.lastError || null,
    banners: state.banners, css: state.css,
    hooked: { update: HOOKED.update, canWalk: HOOKED.canWalk, push: HOOKED.push, find: HOOKED.find, ctx: HOOKED.ctx, labels: HOOKED.labels, zoneInfo: HOOKED.zoneInfo, wildPause: HOOKED.wildPause, toast: HOOKED.toast, fast: HOOKED.fast, mini: HOOKED.mini, hubCards: HOOKED.hubCards, hubEnter: HOOKED.hubEnter, wmOpen: HOOKED.wmOpen, events: HOOKED.events },
    hubObserved: !!(doc && doc.getElementById && doc.getElementById('v153WorldModal') && doc.getElementById('v153WorldModal').__v173zObs)
  };
}

var API = {
  version: VERSION, name: NAME, module: 'js/petland-v173-zones.js',
  ZONES: ZONE_LIST, ZONE_BY_ID: ZONE_BY_ID, SNOW: SNOW, ZONE_KEY_PREFIX: ZONE_KEY_PREFIX,
  CSS_ID: CSS_ID, BANNER_ID: BANNER_ID,
  zoneIds: zoneIds, getZone: getZone, zoneRoomKey: zoneRoomKey,
  heightAt: heightAt, planSnow: planSnow,
  currentZone: currentZone, isActive: function (id) { return active === (id === 'v173snow' ? 'snow' : id); },
  buildSnowZone: buildSnowZone, snowStats: snowStats, portalInfo: portalInfo,
  enterZone: enterZone, leaveZone: leaveZone, returnToVillage: leaveZone,
  hubCardHTML: hubCardHTML, worldMapCardHTML: worldMapCardHTML,
  installCss: installCss, install: install, state: stateInfo
};

D.Zones = API;
D.V173Zones = API;
if (D.D && D.D !== D) D.D.Zones = API;
try { root.V173Zones = API; } catch (e) {}
if (typeof module !== 'undefined' && module.exports) { try { module.exports = API; } catch (e) {} }

/* 즉시 설치 — 이 스크립트는 </body> 앞(모든 게임 모듈 뒤)에서 로드된다 */
try { install(); } catch (e) { state.hookErrors++; }
try {
  if (doc && doc.readyState === 'loading' && doc.addEventListener) doc.addEventListener('DOMContentLoaded', function () { try { install(); } catch (e) {} });
  else if (doc) { try { install(); } catch (e) {} }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
