/* ════════════════════════════════════════════════════════════════════════════
   🌾 팡팡 펫 월드 (PANGPANG PET WORLD) — js/petland-v174-zones-meadow.js · v174 병렬 4
   "독립 초대형 구역 5호 「햇살 들판 (meadow, r=220m · Lv.1~3)」 playable 승격 — 7/7 독립 월드 완성"
   ────────────────────────────────────────────────────────────────────────────
   ■ 신규 독립 모듈 — js/petland-v173-zones.js 의 D.Zones 레지스트리를 '확장'만 한다(원본 파일 무접촉).
     · ZONE_BY_ID.meadow 를 제자리 승격: status 'planned' → 'ready' · playable true · 고유 팔레트/스폰/포탈.
     · D.Zones 공개 API(enterZone·leaveZone·currentZone·isActive·heightAt·portalInfo·state·install)를
       체인 래핑해 meadow 를 v173 「서리 설원」과 대칭으로 다룬다(서리 설원·마을 복귀 100% 보존).
   ■ 1) 「햇살 들판 (meadow, r=220m · Lv.1~3)」 — InstancedMesh 저드로우콜 (본 패스 15콜 ≤ 18)
        · 스카이 돔 1 (맑은 하늘색 낮 하늘 그라디언트 셰이더 · 반경 400 < 카메라 far 560)
        · 완만한 초록 구릉 지형 1 (극좌표 원반 r=250m · heightAt · W.tex.grass 타일)
        · 자연 나무 군락 12곳 + 흩어진 나무 — 3단계 돔 구도(줄기 갈색 + 잎 돔 3층 초록 버텍스 컬러)
          소/중/대 3단 높이 InstancedMesh 3콜. (v172 #44601 재발 금지)
          → 잎·줄기 색은 버텍스 컬러(초록·갈색)로 고정, 인스턴스 컬러는 밝은 초록 틴트만,
            aFade 는 반드시 '그 메시의 인스턴스 수'로 생성하며 티어마다 지오메트리를 따로 복제한다
            (3단이 같은 지오메트리를 공유한 채 aFade 를 덮어쓰면 잎이 통째로 사라진다).
        · 들꽃/풀 벨트 — 풀숲 InstancedMesh 1콜 + 들꽃 InstancedMesh 1콜(군락 밑동·길가·포탈·풍차·이정표·
          야생화 패치에 밀집, 길 중앙은 비움)
        · 바위 1콜 (큰 바위 + 작은 돌 · 인스턴스 컬러 회색)
        · 랜드마크 — 풍차(타워 1콜 + 회전 날개 1콜) · 이정표 1콜
        · 나비 + 민들레 홀씨 입자 1콜 (InstancedMesh · DynamicDrawUsage · 플레이어 주변 ±16m 랩)
        · 마을 귀환 포탈 3콜 (기단·기둥 1 + 골드 링 1 + 빛 디스크 1)
        · 저사양(low)은 수 60% 캡 · 나무/바위 그림자 캐스터 해제
        · 고유 팔레트: 맑은 하늘색 낮 하늘 · 연두빛 먼지 안개(FogExp2 0.0052) · 따뜻한 햇살(고정 각도)
   ■ 2) 구역 진입/이탈 — v173 과 동일 계약
        · enterZone('meadow') : 마을(필드) 씬 자식 visible 스냅샷 → 햇살 들판 그룹만 표시
          (태양·반구·앰비언트·히어로·동반 펫·3D VFX 유지). FogExp2·톤·태양 각도 적용.
        · heightAt(x,z) : 구릉 지형 높이(입구 길 평탄 · 외곽 r>212m 초록 능선). 히어로·동반 펫 y 에 반영.
        · 경계 충돌 r=219m · 마을 충돌(pushOutSolid) 무시 · W.wildUiPaused=true(마을 몹 정지).
        · 포탈 게이트(0, 52.5 · 4.6m) [마을로 귀환] 컨텍스트 · E 키 · pointerdown 캡처.
        · WorldHub(#v153WorldModal) / 월드 맵(#worldMapModal) 카드 주입 → 즉시 워프.
          (meadow 카드는 data-v174-zone="meadow" 고유 속성 — v173 서리 카드·다른 병렬과 무충돌)
        · 다른 월드 선택(cpl:world)·fastTravel·WorldHub.enterWorld 시 자동 해제(또는 위임 전 해제).
        · leaveZone() : Fog 객체·자식 visible·플레이어 좌표·카메라·POND 100% 복구 + occluders 정리.
        · 재진입: 같은 그룹 재사용(중복 빌드 0).
   ■ 3) 공개 API — D.Zones(확장) + window.V174ZonesMeadow (D.V174ZonesMeadow)
        version · name · MEADOW · meadowHeightAt(x,z) · planMeadow(opt) · buildMeadowZone(scene, Fd)
        meadowStats() · meadowHubCardHTML(current) · meadowWorldMapCardHTML(current) · install() · state()
        + D.Zones.enterZone('meadow') / leaveZone() / currentZone() / isActive('meadow') / heightAt / portalInfo
   ※ index.html 한 줄 : <script src="js/petland-v174-zones-meadow.js?v=177"></script>  (petland-v173-zones.js 뒤)
   ════════════════════════════════════════════════════════════════════════════ */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var W = D.W || (D.W = {});
var VERSION = 174;
var NAME = 'ZonesMeadow';
var Z = D.Zones || null;
if (!Z || typeof Z.getZone !== 'function' || typeof Z.enterZone !== 'function') return;
if (root.V174ZonesMeadow && root.V174ZonesMeadow.version === VERSION) return;

var THREE = root.THREE || null;
var doc = root.document || null;
var TAU = Math.PI * 2;
var CSS_ID = 'v174zMeadowCss';
var BANNER_ID = 'v174zBanner';
var MEADOW_ZONE_ATTR = 'data-v174-zone';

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
function now() { return (typeof Date !== 'undefined' && Date.now) ? Date.now() : 0; }
function toast(msg, tone) { try { if (D.UI && typeof D.UI.toast === 'function') D.UI.toast(msg, tone || 'good'); } catch (e) {} }

/* ================================================================ 1) 햇살 들판 상수 · 고유 팔레트 · 높이 함수 */
var MEADOW_PALETTE = {
  /* 맑은 하늘색 낮 하늘 */
  skyTop: 0x2e7fd8, skyMid: 0x86c4f2, skyBot: 0xf3f9dd,
  /* 연두빛 먼지 안개 */
  fog: 0xd2ecb4, fogDensity: 0.0052,
  /* 따뜻한 햇살 (고정 각도) */
  sun: 0xfff1c4, sunInt: 1.34, sunAz: 0.72, sunElev: 0.78,
  hemiSky: 0xe4f5ff, hemiGnd: 0x8cbe66, hemiInt: 0.64,
  amb: 0xfff3d4, ambInt: 0.06, exposure: 1.02
};

var MEADOW = {
  id: 'meadow', R: 220, PLAY_R: 219.0, OUT_R: 250,
  SPAWN: { x: 0, z: 46, facing: Math.PI },
  PORTAL: { x: 0, z: 52.5, ctxR: 4.6, ko: '마을로 귀환' },
  SEED: 0x1743EAD0,
  LANDMARKS: {
    windmill: { x: 64, z: -46 },
    signpost: { x: -11, z: 33 }
  },
  NOMINAL: {
    treesBig: 32, treesMid: 58, treesSmall: 108, groves: 12, patches: 10,
    grass: 640, flowers: 360, rockBig: 14, rockSmall: 54,
    butterflies: 48, seeds: 80
  }
};

/* 구릉 지형 높이 — 중심·입구 길(스폰~포탈)은 평탄 0, y·z 사인 굴곡 ±2.7m, r>212m 외곽은 22m 초록 능선 */
function meadowHeightAt(x, z) {
  x = +x || 0; z = +z || 0;
  var r = Math.sqrt(x * x + z * z);
  var h = 0;
  var open = smoothstep(20, 56, r);
  if (open > 0) {
    var roll = Math.sin(x * 0.027 + 0.6) * Math.cos(z * 0.024 - 0.4) * 1.25 +
      Math.sin((x - z) * 0.014 + 1.1) * 0.75 +
      Math.sin(x * 0.009 + z * 0.011) * 0.6;
    h += roll * open;
  }
  /* 입구 길 평탄 — |x|<5.5, z 34~58 가운데는 z 26~34 / 58~66 구간으로 부드럽게 */
  var corridor = (1 - smoothstep(5.5, 12, Math.abs(x))) * smoothstep(26, 34, z) * (1 - smoothstep(58, 66, z));
  h *= (1 - corridor);
  if (r > 212) { var u = clamp((r - 212) / 38, 0, 1); h += u * u * 22; }
  return h;
}

/* ================================================================ 2) 햇살 들판 배치 계획 (순수 · 결정적) */
function planMeadow(opts) {
  opts = opts || {};
  var low = !!opts.low;
  var N = MEADOW.NOMINAL;
  var rnd = mulberry32(opts.seed != null ? opts.seed : MEADOW.SEED);
  function n(v) { return low ? Math.max(1, Math.round(v * 0.6)) : v; }
  var LMW = MEADOW.LANDMARKS.windmill, LMS = MEADOW.LANDMARKS.signpost;
  function blocked(x, z, pad) {
    pad = pad || 0;
    var r = Math.hypot(x, z);
    if (r > MEADOW.R - 8) return true;                                            /* 경계 밖 */
    if (Math.hypot(x - MEADOW.PORTAL.x, z - MEADOW.PORTAL.z) < 9 + pad) return true; /* 포탈 광장 */
    if (Math.abs(x) < 6.5 && z > 30 && z < 62) return true;                       /* 입구 길(스폰 통로) */
    if (Math.hypot(x - LMW.x, z - LMW.z) < 12 + pad) return true;                 /* 풍차 터 */
    if (Math.hypot(x - LMS.x, z - LMS.z) < 5 + pad) return true;                  /* 이정표 터 */
    return false;
  }
  function propOk(x, z) {
    if (Math.hypot(x, z) > MEADOW.R - 3) return false;
    if (Math.hypot(x - MEADOW.PORTAL.x, z - MEADOW.PORTAL.z) < 4.2) return false;
    if (Math.abs(x) < 5.4 && z > 31 && z < 62) return false;                      /* 길 중앙 비움 */
    if (Math.hypot(x - LMW.x, z - LMW.z) < 4.4) return false;
    if (Math.hypot(x - LMS.x, z - LMS.z) < 1.2) return false;
    return true;
  }
  var out = { treesBig: [], treesMid: [], treesSmall: [], grass: [], flowers: [], rocks: [], groves: [], patches: [] };

  function addTree(arr, x, z, sMin, sMax) {
    if (blocked(x, z, 1.0)) return false;
    arr.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +meadowHeightAt(x, z).toFixed(2), s: +(sMin + rnd() * (sMax - sMin)).toFixed(3), ry: +(rnd() * TAU).toFixed(3), sy: +(0.9 + rnd() * 0.24).toFixed(3), col: arr.length % 4 });
    return true;
  }

  /* ---- ① 자연 나무 군락 12곳 (빅 1 + 미드 2 + 스몰 3) + 흩어진 나무 ---- */
  var NL = low ? 8 : N.groves;
  for (var i = 0; i < NL; i++) {
    var a = i / NL * TAU + 0.18 + rnd() * 0.3;
    var rad = 66 + (i % 4) * 36 + rnd() * 10;
    var gx = Math.cos(a) * rad, gz = Math.sin(a) * rad;
    if (blocked(gx, gz, 6)) { gx *= 0.82; gz *= 0.82; }
    out.groves.push({ x: +gx.toFixed(1), z: +gz.toFixed(1), r: 11 });
    addTree(out.treesBig, gx, gz, 1.3, 1.55);
    for (var m = 0; m < 2; m++) { var ang = rnd() * TAU, dd = 3 + rnd() * 4.5; addTree(out.treesMid, gx + Math.cos(ang) * dd, gz + Math.sin(ang) * dd, 0.86, 1.05); }
    for (var m2 = 0; m2 < 3; m2++) { var ang2 = rnd() * TAU, dd2 = 4.2 + rnd() * 6; addTree(out.treesSmall, gx + Math.cos(ang2) * dd2, gz + Math.sin(ang2) * dd2, 0.46, 0.62); }
  }
  function scatterTrees(arr, target, sMin, sMax, rMin, rMax, tries) {
    var guard = 0;
    while (arr.length < target && guard++ < tries) {
      var a2 = rnd() * TAU, r2 = rMin + rnd() * (rMax - rMin);
      addTree(arr, Math.cos(a2) * r2, Math.sin(a2) * r2, sMin, sMax);
    }
    return arr.length;
  }
  scatterTrees(out.treesBig, n(N.treesBig), 1.28, 1.56, 88, 206, 900);
  scatterTrees(out.treesMid, n(N.treesMid), 0.84, 1.06, 56, 206, 1200);
  scatterTrees(out.treesSmall, n(N.treesSmall), 0.44, 0.64, 40, 208, 1800);

  /* ---- ② 들꽃/풀 벨트 — 군락 밑동 · 길가 · 포탈 앞 · 풍차/이정표 · 야생화 패치 ---- */
  var GRASS_T = n(N.grass), FLOWER_T = n(N.flowers);
  function addGrass(x, z) {
    if (out.grass.length >= GRASS_T) return false;
    if (!propOk(x, z) || blocked(x, z, 0)) return false;
    out.grass.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +meadowHeightAt(x, z).toFixed(2), s: +(0.8 + rnd() * 0.55).toFixed(3), sy: +(0.85 + rnd() * 0.45).toFixed(3), ry: +(rnd() * TAU).toFixed(3), col: out.grass.length % 5 });
    return true;
  }
  function addFlower(x, z) {
    if (out.flowers.length >= FLOWER_T) return false;
    if (!propOk(x, z) || blocked(x, z, 0)) return false;
    out.flowers.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +meadowHeightAt(x, z).toFixed(2), s: +(0.75 + rnd() * 0.5).toFixed(3), ry: +(rnd() * TAU).toFixed(3), col: out.flowers.length % 6 });
    return true;
  }
  var gi, gj;
  for (gi = 0; gi < out.groves.length; gi++) {                       /* 군락 밑동 벨트 */
    var g0 = out.groves[gi];
    for (gj = 0; gj < 10; gj++) { var ba = rnd() * TAU, bd = 3.2 + rnd() * 8.2; addGrass(g0.x + Math.cos(ba) * bd, g0.z + Math.sin(ba) * bd); }
    for (gj = 0; gj < 5; gj++) { var fa = rnd() * TAU, fd = 3.2 + rnd() * 8.2; addFlower(g0.x + Math.cos(fa) * fd, g0.z + Math.sin(fa) * fd); }
  }
  for (var pz = 33; pz <= 61; pz += 1.25) {                          /* 길가 벨트 */
    for (var side = -1; side <= 1; side += 2) {
      var ex = side * (6.8 + rnd() * 2.6);
      addGrass(ex, pz + rnd() * 0.8);
      if (rnd() < 0.56) addFlower(ex + side * (0.3 + rnd() * 0.8), pz + rnd() * 0.8);
    }
  }
  for (gi = 0; gi < 16; gi++) { var pa = gi / 16 * TAU + rnd() * 0.24, pr = 5.4 + rnd() * 3.4; addGrass(MEADOW.PORTAL.x + Math.cos(pa) * pr, MEADOW.PORTAL.z + Math.sin(pa) * pr); }
  for (gi = 0; gi < 10; gi++) { var pf = gi / 10 * TAU + rnd() * 0.3, pfr = 5.4 + rnd() * 3.4; addFlower(MEADOW.PORTAL.x + Math.cos(pf) * pfr, MEADOW.PORTAL.z + Math.sin(pf) * pfr); }
  for (gi = 0; gi < 22; gi++) { var wa = rnd() * TAU, wd = 4.6 + rnd() * 6.8; addGrass(LMW.x + Math.cos(wa) * wd, LMW.z + Math.sin(wa) * wd); }
  for (gi = 0; gi < 12; gi++) { var wf = rnd() * TAU, wfd = 4.6 + rnd() * 6.8; addFlower(LMW.x + Math.cos(wf) * wfd, LMW.z + Math.sin(wf) * wfd); }
  for (gi = 0; gi < 6; gi++) { var sa = rnd() * TAU, sd = 1.2 + rnd() * 2.0; addGrass(LMS.x + Math.cos(sa) * sd, LMS.z + Math.sin(sa) * sd); }
  for (gi = 0; gi < 4; gi++) { var sf = rnd() * TAU, sfd = 1.2 + rnd() * 2.0; addFlower(LMS.x + Math.cos(sf) * sfd, LMS.z + Math.sin(sf) * sfd); }
  var NP = low ? 6 : N.patches;                                     /* 야생화 패치 10곳 */
  for (gi = 0; gi < NP; gi++) {
    var qa = gi / NP * TAU + 0.35 + rnd() * 0.22, qr = 84 + (gi % 4) * 30 + rnd() * 14;
    var qx = Math.cos(qa) * qr, qz = Math.sin(qa) * qr;
    out.patches.push({ x: +qx.toFixed(1), z: +qz.toFixed(1) });
    for (gj = 0; gj < 10; gj++) { var qd = 0.5 + rnd() * 8, qq = rnd() * TAU; addGrass(qx + Math.cos(qq) * qd, qz + Math.sin(qq) * qd); }
    for (gj = 0; gj < 8; gj++) { var qfd = 0.5 + rnd() * 8, qf = rnd() * TAU; addFlower(qx + Math.cos(qf) * qfd, qz + Math.sin(qf) * qfd); }
  }
  var guard = 0;
  while (out.grass.length < GRASS_T && guard++ < 5000) { var ga = rnd() * TAU, gr = 22 + rnd() * (MEADOW.R - 30); addGrass(Math.cos(ga) * gr, Math.sin(ga) * gr); }
  guard = 0;
  while (out.flowers.length < FLOWER_T && guard++ < 4000) { var fla = rnd() * TAU, flr = 22 + rnd() * (MEADOW.R - 30); addFlower(Math.cos(fla) * flr, Math.sin(fla) * flr); }

  /* ---- ③ 바위 — 큰 바위 14 + 작은 돌(군락 밑동·풍차·이정표 + 흩어짐) ---- */
  var rockBigT = n(N.rockBig), rockSmallT = n(N.rockSmall);
  function addRock(arr, x, z, sMin, sMax, big) {
    if (Math.hypot(x, z) > MEADOW.R - 4) return false;
    if (blocked(x, z, big ? 2.5 : 0.4)) return false;
    arr.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +meadowHeightAt(x, z).toFixed(2), s: +(sMin + rnd() * (sMax - sMin)).toFixed(3), sy: +(big ? 0.72 + rnd() * 0.35 : 0.68 + rnd() * 0.34).toFixed(3), ry: +(rnd() * TAU).toFixed(3), col: arr.length % 4, big: big });
    return true;
  }
  var rBig = [], rSmall = [];
  guard = 0;
  while (rBig.length < rockBigT && guard++ < 600) { var ra = rnd() * TAU, rr = 48 + rnd() * (MEADOW.R - 66); addRock(rBig, Math.cos(ra) * rr, Math.sin(ra) * rr, 0.8, 1.65, true); }
  for (gi = 0; gi < out.groves.length && rSmall.length < rockSmallT; gi++) {
    var g1 = out.groves[gi];
    for (gj = 0; gj < 3 && rSmall.length < rockSmallT; gj++) { var rsa = rnd() * TAU, rsd = 3 + rnd() * 6; addRock(rSmall, g1.x + Math.cos(rsa) * rsd, g1.z + Math.sin(rsa) * rsd, 0.26, 0.52, false); }
  }
  for (gi = 0; gi < 4 && rSmall.length < rockSmallT; gi++) { var rwa = rnd() * TAU, rwd = 4.8 + rnd() * 3.4; addRock(rSmall, LMW.x + Math.cos(rwa) * rwd, LMW.z + Math.sin(rwa) * rwd, 0.26, 0.5, false); }
  for (gi = 0; gi < 3 && rSmall.length < rockSmallT; gi++) { var rsa2 = rnd() * TAU, rsd2 = 1.4 + rnd() * 1.8; addRock(rSmall, LMS.x + Math.cos(rsa2) * rsd2, LMS.z + Math.sin(rsa2) * rsd2, 0.22, 0.4, false); }
  guard = 0;
  while (rSmall.length < rockSmallT && guard++ < 900) { var rsa3 = rnd() * TAU, rsr = 26 + rnd() * (MEADOW.R - 36); addRock(rSmall, Math.cos(rsa3) * rsr, Math.sin(rsa3) * rsr, 0.26, 0.52, false); }
  out.rocks = rBig.concat(rSmall);

  /* ---- ④ 랜드마크 · 입자 수 ---- */
  out.windmill = { x: LMW.x, z: LMW.z, y: +meadowHeightAt(LMW.x, LMW.z).toFixed(2), ry: +Math.atan2(-LMW.x, -LMW.z).toFixed(3) };
  out.signpost = { x: LMS.x, z: LMS.z, y: +meadowHeightAt(LMS.x, LMS.z).toFixed(2), ry: 0.5 };
  out.counts = {
    treesBig: out.treesBig.length, treesMid: out.treesMid.length, treesSmall: out.treesSmall.length,
    trees: out.treesBig.length + out.treesMid.length + out.treesSmall.length,
    grass: out.grass.length, flowers: out.flowers.length,
    rocks: out.rocks.length, rockBig: rBig.length, rockSmall: rSmall.length,
    groves: out.groves.length, patches: out.patches.length,
    butterflies: n(N.butterflies), seeds: n(N.seeds), particles: n(N.butterflies) + n(N.seeds)
  };
  return out;
}

/* ================================================================ 3) 상태 */
var myActive = null;          /* 현재 이 모듈이 띄운 구역 id ('meadow' | null) */
var saved = null;             /* 마을 복귀 스냅샷 */
var built = {};               /* id -> 빌드 결과 */
var bannerTimer = null;
var _bannerEl = null;
var _hubObsTries = 0;
var MHOOKED = { update: false, canWalk: false, push: false, find: false, ctx: false, labels: false, zoneInfo: false, wildPause: false, toast: false, fast: false, mini: false, hubCards: false, hubEnter: false, wmOpen: false, events: false };
var mstate = { enters: 0, leaves: 0, builds: 0, frames: 0, errors: 0, hookErrors: 0, lastError: '', lastEnterAt: 0, lastLeaveAt: 0, banners: 0, css: false };

/* v173 D.Zones 원본 API (체인 래핑용) */
var orig = {
  enterZone: Z.enterZone,
  leaveZone: Z.leaveZone,
  currentZone: Z.currentZone,
  isActive: Z.isActive,
  heightAt: Z.heightAt,
  portalInfo: Z.portalInfo,
  state: Z.state,
  install: Z.install,
  installCss: Z.installCss,
  getZone: Z.getZone,
  zoneRoomKey: Z.zoneRoomKey
};

/* ---- 레지스트리 승격: ZONE_BY_ID.meadow 를 제자리에서 playable 로 ---- */
(function promoteMeadowZone() {
  var z = orig.getZone('meadow');
  if (!z) return;
  z.status = 'ready';
  z.playable = true;
  z.badge = 'Lv.1~3';
  z.desc = 'r=220m · Lv.1~3 대형 들판';
  z.palette = MEADOW_PALETTE;
  z.spawn = { x: MEADOW.SPAWN.x, z: MEADOW.SPAWN.z, facing: MEADOW.SPAWN.facing };
  z.portal = { x: MEADOW.PORTAL.x, z: MEADOW.PORTAL.z, ctxR: MEADOW.PORTAL.ctxR, ko: MEADOW.PORTAL.ko };
})();

/* ================================================================ 4) DOM — CSS 주입 · 진입 배너 */
function installMeadowCss() {
  if (mstate.css) return true;
  if (!doc || !doc.createElement) return false;
  try {
    if (doc.getElementById(CSS_ID)) { mstate.css = true; return true; }
    var st = doc.createElement('style');
    st.id = CSS_ID;
    st.textContent = [
      '#v174zBanner{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 66px);transform:translate(-50%,-10px);opacity:0;pointer-events:none;z-index:57;transition:opacity .45s ease,transform .45s ease;max-width:92vw;}',
      '#v174zBanner.on{opacity:1;transform:translate(-50%,0);}',
      '#v174zBanner .v174z-ban-in{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 30px 9px;background:linear-gradient(180deg,rgba(34,58,26,.95),rgba(20,38,16,.95));border-top:1px solid rgba(250,226,130,.95);border-bottom:1px solid rgba(250,226,130,.55);border-radius:4px;box-shadow:0 10px 26px rgba(0,0,0,.42),inset 0 0 0 1px rgba(250,226,130,.14);}',
      '#v174zBanner .v174z-ban-kicker{font-size:10px;font-weight:700;letter-spacing:.26em;color:#ffe28a;line-height:1.2;white-space:nowrap;}',
      '#v174zBanner .v174z-ban-name{font-size:18px;font-weight:800;letter-spacing:.06em;color:#fbffe8;line-height:1.25;text-shadow:0 1px 6px rgba(0,0,0,.5);}',
      '#v174zBanner .v174z-ban-sub{font-size:10.5px;font-weight:600;letter-spacing:.08em;color:#d6ecc4;line-height:1.2;white-space:nowrap;}',
      '#v174zBanner .v174z-ban-name:before,#v174zBanner .v174z-ban-name:after{content:"";display:inline-block;width:18px;height:1px;background:linear-gradient(90deg,rgba(250,226,130,0),rgba(250,226,130,.9));vertical-align:middle;margin:0 8px;}',
      '#v174zBanner .v174z-ban-name:after{transform:scaleX(-1);}',
      '@media (max-height:560px){#v174zBanner{top:calc(env(safe-area-inset-top,0px) + 38px);}#v174zBanner .v174z-ban-in{padding:5px 22px 6px;}#v174zBanner .v174z-ban-name{font-size:15px;}#v174zBanner .v174z-ban-sub{display:none;}}',
      '.v174z-new{display:inline-block;font-style:normal;font-size:9px;font-weight:800;letter-spacing:.06em;color:#17300c;background:#8cc63f;border-radius:4px;padding:0 4px;margin-left:4px;vertical-align:middle;line-height:1.5;}'
    ].join('\n');
    var host = doc.head || doc.documentElement || doc.body;
    if (!host || !host.appendChild) return false;
    host.appendChild(st);
    mstate.css = true;
    return true;
  } catch (e) { mstate.hookErrors++; return false; }
}

function ensureBanner() {
  if (!doc || !doc.body || !doc.createElement) return null;
  try {
    var el = doc.getElementById(BANNER_ID);
    if (el) return el;
    if (_bannerEl) return _bannerEl;
    el = doc.createElement('div');
    el.id = BANNER_ID;
    el.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(el);
    _bannerEl = el;
    return el;
  } catch (e) { return null; }
}

function showBanner(z) {
  if (!z) return false;
  if (!mstate.css) installMeadowCss();
  var el = ensureBanner();
  if (!el) return false;
  try {
    el.innerHTML = '<div class="v174z-ban-in"><span class="v174z-ban-kicker">NEW ZONE · Lv.' + z.lv[0] + '–' + z.lv[1] + '</span><b class="v174z-ban-name">' + escHtml(z.ko) + '</b><span class="v174z-ban-sub">' + escHtml(z.en) + ' · r=' + z.r + 'm</span></div>';
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    if (bannerTimer) { try { clearTimeout(bannerTimer); } catch (e) {} bannerTimer = null; }
    bannerTimer = setTimeout(function () { try { el.classList.remove('on'); } catch (e) {} bannerTimer = null; }, 2600);
    mstate.banners++;
    return true;
  } catch (e) { return false; }
}
function hideBanner() {
  try { var el = _bannerEl || (doc && doc.getElementById(BANNER_ID)); if (el) el.classList.remove('on'); } catch (e) {}
  if (bannerTimer) { try { clearTimeout(bannerTimer); } catch (e) {} bannerTimer = null; }
}

/* ================================================================ 5) WorldHub · 월드 맵 카드 HTML (순수) */
var MEADOW_EMBLEM_SVG = '<svg class="v153-wh-emblem" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
  '<defs><linearGradient id="v174m-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e7fd8"/><stop offset=".58" stop-color="#86c4f2"/><stop offset="1" stop-color="#f3f9dd"/></linearGradient>' +
  '<linearGradient id="v174m-gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7dc7c"/><stop offset="1" stop-color="#5da43c"/></linearGradient></defs>' +
  '<rect width="160" height="100" fill="url(#v174m-sky)"/>' +
  '<circle cx="122" cy="22" r="17" fill="#fff3b0" opacity=".38"/><circle cx="122" cy="22" r="11" fill="#fff6c4"/>' +
  '<g fill="#ffffff" opacity=".86"><ellipse cx="40" cy="22" rx="13" ry="5"/><ellipse cx="51" cy="20" rx="8" ry="4.2"/><ellipse cx="30" cy="24" rx="7" ry="3.4"/><ellipse cx="86" cy="33" rx="9" ry="3.6"/></g>' +
  '<path d="M0 66 Q34 48 68 60 T160 56 V100 H0 Z" fill="#8fd06a"/>' +
  '<path d="M0 74 Q44 62 88 72 T160 68 V100 H0 Z" fill="url(#v174m-gnd)"/>' +
  '<g><rect x="41" y="58" width="4" height="12" fill="#8b5e3c"/><circle cx="43" cy="53" r="9.5" fill="#4a9a3a"/><circle cx="43" cy="47" r="7" fill="#5eb148"/><circle cx="43" cy="42" r="4.6" fill="#7cc75a"/></g>' +
  '<g><rect x="92" y="58" width="3.4" height="10" fill="#8b5e3c"/><circle cx="93.7" cy="54" r="7.6" fill="#4a9a3a"/><circle cx="93.7" cy="49" r="5.4" fill="#5eb148"/><circle cx="93.7" cy="45" r="3.4" fill="#7cc75a"/></g>' +
  '<g><polygon points="126,72 131,50 136,72" fill="#f2e7cd"/><polygon points="128.6,52 131,44 133.5,52" fill="#c65b3f"/><rect x="130.6" y="62" width="0.9" height="12" fill="#7a5a3a"/><rect x="125.4" y="55" width="11" height="0.9" fill="#7a5a3a"/><rect x="129.6" y="56.5" width="1" height="8" fill="#f8f0dd"/><rect x="131.4" y="56.5" width="1" height="8" fill="#f8f0dd"/></g>' +
  '<g fill="#ffc4dc"><circle cx="20" cy="82" r="1.7"/><circle cx="58" cy="86" r="1.7"/><circle cx="108" cy="84" r="1.6"/></g>' +
  '<g fill="#fff3a8"><circle cx="32" cy="87" r="1.5"/><circle cx="75" cy="82" r="1.5"/><circle cx="146" cy="86" r="1.6"/></g>' +
  '<g fill="#ffffff"><circle cx="45" cy="90" r="1.4"/><circle cx="120" cy="90" r="1.4"/></g>' +
  '</svg>';

function meadowHubCardHTML(current) {
  var z = Z.getZone('meadow');
  var tag = z.badge || ('Lv.' + z.lv[0] + '~' + z.lv[1]);
  return '<button type="button" class="v153-wh-card v174z-hubcard' + (current ? ' current' : '') + '" role="listitem"' +
    ' ' + MEADOW_ZONE_ATTR + '="meadow" data-kind="field"' +
    ' style="--v153-c:#8CC63F;--v153-g1:#B8E986;--v153-g2:#4E9A3A"' +
    (current ? ' aria-current="true"' : '') +
    ' aria-label="' + escHtml(z.ko + ' — ' + z.desc) + '">' +
    '<span class="v153-wh-thumb">' + MEADOW_EMBLEM_SVG + '</span>' +
    '<span class="v153-wh-info">' +
      '<span class="v153-wh-namerow">' +
        '<span class="v153-wh-tag ready">' + escHtml(tag) + '</span>' +
        (current ? '<span class="v153-wh-cur">현재</span>' : '') +
      '</span>' +
      '<b class="v153-wh-name">' + escHtml(z.ko) + '</b>' +
      '<span class="v153-wh-desc">r=' + z.r + 'm · Lv.' + z.lv[0] + '~' + z.lv[1] + '</span>' +
    '</span>' +
  '</button>';
}
function meadowWorldMapCardHTML(current) {
  var z = Z.getZone('meadow');
  return '<button type="button" class="v63-wm-card v174z-wmcard' + (current ? ' is-here' : '') + '"' +
    ' ' + MEADOW_ZONE_ATTR + '="meadow" style="--pin:#8CC63F"' +
    ' aria-label="' + escHtml(z.ko + ' — r=' + z.r + 'm 대형 들판 워프') + '">' +
    '<img src="assets/artpack/milestones/harvest_basket.webp?v=177" alt="" draggable="false">' +
    '<span><b>' + escHtml(z.ko) + '<em class="v174z-new">NEW</em></b><small>r=' + z.r + 'm · 대형 들판 · Lv.' + z.lv[0] + '~' + z.lv[1] + '</small></span>' +
  '</button>';
}

/* ================================================================ 6) 지오메트리 헬퍼 (버텍스 컬러 병합) */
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

/* 단위 나무(높이 ≈ 6.3m) — 줄기(갈색) + 3단계 돔 잎(초록 3톤) 버텍스 컬러 1콜 */
function buildTreeGeometry() {
  var ico = function () { return new THREE.IcosahedronGeometry(1, 1); };
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(0.28, 0.44, 2.6, 7), y: 1.3, color: 0x8b5e3c },
    { geo: new THREE.CylinderGeometry(0.16, 0.22, 0.9, 5), y: 2.9, color: 0x7a5232 },
    { geo: ico(), y: 3.35, sx: 2.05, sy: 1.5, sz: 2.05, color: 0x4a9a3a },
    { geo: ico(), y: 4.55, sx: 1.5, sy: 1.15, sz: 1.5, color: 0x5eb148 },
    { geo: ico(), y: 5.5, sx: 0.95, sy: 0.82, sz: 0.95, color: 0x7cc75a }
  ]);
}
function buildGrassGeometry() {
  var b = function (r, h) { var g = new THREE.ConeGeometry(r, h, 3, 1, true); g.translate(0, h / 2, 0); return g; };
  return mergeGeos([
    { geo: b(0.1, 0.62), x: -0.09, z: 0.03, rz: 0.22, color: 0xffffff },
    { geo: b(0.09, 0.54), x: 0.08, z: -0.04, rz: -0.2, color: 0xffffff },
    { geo: b(0.08, 0.48), x: 0.0, z: -0.09, rx: 0.16, color: 0xffffff }
  ]);
}
function buildFlowerGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(0.02, 0.028, 0.34, 4, 1, true), y: 0.17, color: 0x4f9a44 },
    { geo: new THREE.ConeGeometry(0.15, 0.1, 5), y: 0.36, color: 0xffffff },
    { geo: new THREE.OctahedronGeometry(0.055, 0), y: 0.43, color: 0xffe066 }
  ]);
}
function buildRockGeometry() { return new THREE.DodecahedronGeometry(1, 0); }

function buildWindmillTowerGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(3.3, 3.7, 0.7, 10), y: 0.35, color: 0x9aa094 },
    { geo: new THREE.CylinderGeometry(2.1, 3.0, 6.2, 10), y: 3.6, color: 0xf2e7cd },
    { geo: new THREE.CylinderGeometry(2.55, 2.62, 0.26, 10), y: 6.72, color: 0x8b5e3c },
    { geo: new THREE.ConeGeometry(2.78, 2.3, 10), y: 7.98, color: 0xc65b3f },
    { geo: new THREE.BoxGeometry(1.15, 2.05, 0.32), y: 1.05, z: 2.74, color: 0x7a5230 },
    { geo: new THREE.BoxGeometry(0.82, 0.86, 0.26), y: 4.35, z: 2.38, color: 0x5f4426 },
    { geo: new THREE.CylinderGeometry(0.44, 0.44, 0.8, 8), y: 6.55, z: 2.7, rx: Math.PI / 2, color: 0x5c4630 }
  ]);
}
function buildWindmillBladesGeometry() {
  var parts = [{ geo: new THREE.CylinderGeometry(0.5, 0.5, 0.25, 8), rx: Math.PI / 2, color: 0x4f3c28 }];
  for (var k = 0; k < 4; k++) {
    var th = k * Math.PI / 2;
    var dx = -Math.sin(th), dy = Math.cos(th);
    parts.push({ geo: new THREE.BoxGeometry(0.2, 5.6, 0.14), x: dx * 2.8, y: dy * 2.8, rz: th, color: 0x7a5a3a });
    parts.push({ geo: new THREE.BoxGeometry(1.05, 3.3, 0.08), x: dx * 4.0, y: dy * 4.0, rz: th, color: 0xf8f0dd });
    parts.push({ geo: new THREE.BoxGeometry(1.25, 0.12, 0.12), x: dx * 5.1, y: dy * 5.1, rz: th, color: 0x8b6a44 });
  }
  return mergeGeos(parts);
}
function buildSignpostGeometry() {
  return mergeGeos([
    { geo: new THREE.DodecahedronGeometry(0.5, 0), y: 0.12, sy: 0.35, color: 0x9aa0a6 },
    { geo: new THREE.DodecahedronGeometry(0.36, 0), x: 0.55, y: 0.08, sy: 0.4, color: 0xa8a292 },
    { geo: new THREE.CylinderGeometry(0.13, 0.19, 3.05, 7), y: 1.52, color: 0x7d5636 },
    { geo: new THREE.BoxGeometry(2.0, 0.5, 0.14), x: 0.42, y: 2.62, color: 0xe8cf9a },
    { geo: new THREE.BoxGeometry(0.36, 0.36, 0.14), x: 1.55, y: 2.62, rz: Math.PI / 4, color: 0xe8cf9a },
    { geo: new THREE.BoxGeometry(1.7, 0.46, 0.14), x: -0.32, y: 2.02, rz: 0.08, color: 0xd8bb84 },
    { geo: new THREE.ConeGeometry(0.3, 0.5, 6), y: 3.28, color: 0xb2623f }
  ]);
}
function buildMeadowPortalBaseGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(3.3, 3.7, 0.42, 12), y: 0.21, color: 0xcfc7a8 },
    { geo: new THREE.CylinderGeometry(2.5, 2.6, 0.14, 12), y: 0.48, color: 0xfff3c0 },
    { geo: new THREE.BoxGeometry(0.8, 3.8, 0.8), x: -3.25, y: 2.1, color: 0xe8dbba },
    { geo: new THREE.BoxGeometry(0.8, 3.8, 0.8), x: 3.25, y: 2.1, color: 0xe8dbba },
    { geo: new THREE.ConeGeometry(0.62, 1.4, 5), x: -3.25, y: 4.7, color: 0xffd966 },
    { geo: new THREE.ConeGeometry(0.62, 1.4, 5), x: 3.25, y: 4.7, color: 0xffd966 }
  ]);
}

function buildMeadowTerrainGeometry(rings, segs, rOut) {
  var pos = [0, meadowHeightAt(0, 0), 0], uv = [0.5, 0.5], idx = [];
  for (var i = 1; i <= rings; i++) {
    var t = i / rings, r = rOut * Math.pow(t, 1.55);
    for (var j = 0; j < segs; j++) {
      var a = j / segs * TAU;
      var x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, meadowHeightAt(x, z), z);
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

/* v172 #44601 재발 금지 — aFade 인스턴스 속성은 항상 '그 메시의 인스턴스 수(count)' 로 만든다.
   W._mkInstFade 가 없거나 길이가 어긋나면 자체 셰이더 훅으로 대체한다. */
function attachInstFade(mesh, count) {
  if (!mesh || !THREE || !count) return null;
  try {
    if (typeof W._mkInstFade === 'function') {
      var a = W._mkInstFade(mesh, count);
      if (a && a.count === count && mesh.count === count) return a;
    }
  } catch (e) {}
  try {
    var arr = new Float32Array(count); arr.fill(1);
    var attr = new THREE.InstancedBufferAttribute(arr, 1);
    if (THREE.DynamicDrawUsage && attr.setUsage) attr.setUsage(THREE.DynamicDrawUsage);
    mesh.geometry.setAttribute('aFade', attr);
    var mat = mesh.material;
    mat.transparent = true;
    mat.onBeforeCompile = function (sh) {
      sh.vertexShader = 'attribute float aFade;\nvarying float v174Fade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  v174Fade = aFade;');
      sh.fragmentShader = 'varying float v174Fade;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.a *= v174Fade;');
    };
    mat.needsUpdate = true;
    return attr;
  } catch (e) { return null; }
}

/* ================================================================ 7) 햇살 들판 빌드 (Lazy · 첫 진입 때 1회) */
function buildMeadowZone(scene, Fd) {
  if (built.meadow) return built.meadow;
  if (!THREE) return null;
  scene = scene || (W.field && W.field.scene);
  Fd = Fd || W.field;
  if (!scene) return null;
  var zone = Z.getZone('meadow');
  var p = MEADOW_PALETTE;
  var low = isLowSpec();
  var plan = planMeadow({ low: low });
  var group = new THREE.Group();
  group.name = 'v174Zone-meadow';
  group.visible = false;

  /* ---- ① 스카이 돔 (플레이어 추적 · 반경 400 < 카메라 far 560) ---- */
  var sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), buildSkyMaterial(p));
  sky.name = 'v174meadow_sky'; sky.frustumCulled = false; sky.renderOrder = -2;
  group.add(sky);

  /* ---- ② 완만한 초록 구릉 지형 r=250m ---- */
  var segs = low ? 48 : 64, rings = low ? 36 : 46;
  var terrainGeo = buildMeadowTerrainGeometry(rings, segs, MEADOW.OUT_R);
  var grassTex = null;
  try {
    if (W.tex && W.tex.grass && W.tex.grass.clone) {
      grassTex = W.tex.grass.clone();
      grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
      if (grassTex.repeat && grassTex.repeat.set) grassTex.repeat.set(1, 1);
      grassTex.needsUpdate = true;
    }
  } catch (e) { grassTex = null; }
  var terrain = new THREE.Mesh(terrainGeo, new THREE.MeshStandardMaterial({ color: grassTex ? 0xffffff : 0x8ed066, map: grassTex || null, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.3 }));
  terrain.name = 'v174meadow_terrain'; terrain.frustumCulled = false; terrain.receiveShadow = true;
  group.add(terrain);

  /* ---- 공용 인스턴스 배치 헬퍼 ---- */
  var dummy = new THREE.Object3D(), col = new THREE.Color();
  function placeInstanced(geo, mat, list, opts) {
    opts = opts || {};
    if (!list.length) return null;
    var mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.name = opts.name || 'v174meadow_inst';
    mesh.frustumCulled = false;
    mesh.castShadow = !!opts.cast; mesh.receiveShadow = !!opts.receive;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      dummy.position.set(it.x, (it.y || 0) + (opts.yOff || 0), it.z);
      dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      if (opts.mode === 'tree') { dummy.scale.set(it.s, it.s * (it.sy || 1), it.s); }
      else if (opts.mode === 'rock') { dummy.scale.set(it.s * 1.15, it.s * (it.sy || 0.82), it.s * 1.05); }
      else if (opts.mode === 'tuft') { var ts = it.s || 1; dummy.scale.set(ts, ts * (it.sy || 1), ts); }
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

  /* ---- ③ 나무 3단 높이 (소/중/대 3콜) — 3단계 돔 구도 · 초록 잎/갈색 줄기 버텍스 컬러 ---- */
  var treeGeo = buildTreeGeometry();
  var treeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0.0, flatShading: true, envMapIntensity: 0.3 });
  var treeTints = [0xffffff, 0xf1ffe4, 0xe4f6d6, 0xfff6df];
  var midGeo = treeGeo.clone(), bigGeo = treeGeo.clone();   /* 티어별 지오메트리 분리(aFade 덮어쓰기 방지) */
  var treesSmall = placeInstanced(treeGeo, treeMat, plan.treesSmall, { name: 'v174meadow_treesSmall', cast: !low, mode: 'tree', colors: treeTints });
  var treesMid = placeInstanced(midGeo, treeMat, plan.treesMid, { name: 'v174meadow_treesMid', cast: !low, mode: 'tree', colors: treeTints });
  var treesBig = placeInstanced(bigGeo, treeMat, plan.treesBig, { name: 'v174meadow_treesBig', cast: !low, mode: 'tree', colors: treeTints });

  /* occluder 템플릿 — 진입 때마다 Fd.occluders 에 등록, 이탈 때 제거 */
  var occTpl = [];
  [ [treesSmall, plan.treesSmall, 'treesSmall'], [treesMid, plan.treesMid, 'treesMid'], [treesBig, plan.treesBig, 'treesBig'] ].forEach(function (tier) {
    var mesh = tier[0], list = tier[1];
    if (!mesh) return;
    var attr = attachInstFade(mesh, list.length);
    if (!attr) return;
    for (var oi = 0; oi < list.length; oi++) occTpl.push({ x: list[oi].x, z: list[oi].z, r: 1.5 * list[oi].s + 0.2, attr: attr, i: oi, mesh: mesh, name: tier[2] });
  });

  /* ---- ④ 풀숲 · 들꽃 (각 1콜) ---- */
  var grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.0, flatShading: true, envMapIntensity: 0.22 });
  var grass = placeInstanced(buildGrassGeometry(), grassMat, plan.grass, { name: 'v174meadow_grass', cast: false, receive: false, mode: 'tuft', colors: [0x67b544, 0x7dc457, 0x58a43a, 0x8ed167, 0x74bb4a] });
  var flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.62, metalness: 0.0, flatShading: true, envMapIntensity: 0.3 });
  var flowers = placeInstanced(buildFlowerGeometry(), flowerMat, plan.flowers, { name: 'v174meadow_flowers', cast: false, receive: true, mode: 'tuft', colors: [0xffffff, 0xfff0a0, 0xffbcd8, 0xffb07a, 0xd7b8ff, 0xaee4ff] });

  /* ---- ⑤ 바위 1콜 (큰 바위 + 작은 돌) ---- */
  var rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0, flatShading: true, envMapIntensity: 0.2 });
  var rocks = placeInstanced(buildRockGeometry(), rockMat, plan.rocks, { name: 'v174meadow_rocks', cast: !low, receive: true, mode: 'rock', colors: [0x9aa0a6, 0xb3b8bc, 0x878d94, 0xa8a292] });

  /* ---- ⑥ 풍차(타워 + 회전 날개 2콜) · 이정표(1콜) ---- */
  var windmillGrp = new THREE.Group();
  windmillGrp.name = 'v174meadow_windmill';
  windmillGrp.position.set(plan.windmill.x, plan.windmill.y, plan.windmill.z);
  windmillGrp.rotation.y = plan.windmill.ry;
  var windmillTower = new THREE.Mesh(buildWindmillTowerGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.0, flatShading: true, envMapIntensity: 0.32 }));
  windmillTower.name = 'v174meadow_windmillTower'; windmillTower.castShadow = !low; windmillTower.receiveShadow = true; windmillTower.frustumCulled = false;
  windmillGrp.add(windmillTower);
  var windmillBlades = new THREE.Mesh(buildWindmillBladesGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.78, metalness: 0.0, flatShading: true, envMapIntensity: 0.3 }));
  windmillBlades.name = 'v174meadow_windmillBlades'; windmillBlades.position.set(0, 6.55, 3.2); windmillBlades.castShadow = !low; windmillBlades.frustumCulled = false;
  windmillGrp.add(windmillBlades);
  group.add(windmillGrp);

  var signpost = new THREE.Mesh(buildSignpostGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.0, flatShading: true, envMapIntensity: 0.3 }));
  signpost.name = 'v174meadow_signpost'; signpost.position.set(plan.signpost.x, plan.signpost.y, plan.signpost.z); signpost.rotation.y = plan.signpost.ry;
  signpost.castShadow = !low; signpost.receiveShadow = true; signpost.frustumCulled = false;
  group.add(signpost);

  /* ---- ⑦ 나비 + 민들레 홀씨 입자 1콜 (DynamicDrawUsage · 플레이어 주변 랩) ---- */
  var NB = plan.counts.butterflies, NS = plan.counts.seeds, PT = NB + NS;
  var pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false });
  var particles = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), pMat, PT);
  particles.name = 'v174meadow_particles'; particles.frustumCulled = false;
  try { if (THREE.DynamicDrawUsage && particles.instanceMatrix && particles.instanceMatrix.setUsage) particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } catch (e) {}
  var prnd = mulberry32(0x1745EED5);
  var bfCols = [0xffe066, 0xffb3c7, 0xa8e6ff, 0xfff4e0, 0xd9b8ff, 0xffa94d];
  var pData = [];
  for (var pi0 = 0; pi0 < PT; pi0++) {
    if (pi0 < NB) {
      pData.push({ kind: 0, x: (prnd() * 2 - 1) * 16, z: (prnd() * 2 - 1) * 16 + MEADOW.SPAWN.z, h: 0.9 + prnd() * 1.9, vx: (prnd() * 2 - 1) * 0.5, vz: (prnd() * 2 - 1) * 0.5, ph: prnd() * TAU, ry: prnd() * TAU, s: 0.13 + prnd() * 0.06, col: bfCols[pi0 % bfCols.length] });
    } else {
      pData.push({ kind: 1, x: (prnd() * 2 - 1) * 16, z: (prnd() * 2 - 1) * 16 + MEADOW.SPAWN.z, h: 0.5 + prnd() * 5.2, vh: (prnd() * 2 - 1) * 0.25, wind: 0.7 + prnd() * 0.8, ph: prnd() * TAU, ry: prnd() * TAU, s: 0.03 + prnd() * 0.02, col: 0xfff8e0 });
    }
  }
  for (var pc = 0; pc < PT; pc++) {
    col.setHex(pData[pc].col);
    try { if (col.convertSRGBToLinear) col.convertSRGBToLinear(); } catch (er) {}
    particles.setColorAt(pc, col);
  }
  if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
  group.add(particles);

  /* ---- ⑧ 마을 귀환 포탈 (기단 1 + 골드 링 1 + 빛 디스크 1) ---- */
  var portalBaseY = meadowHeightAt(MEADOW.PORTAL.x, MEADOW.PORTAL.z);
  var portalGrp = new THREE.Group();
  portalGrp.name = 'v174meadow_portal'; portalGrp.position.set(MEADOW.PORTAL.x, portalBaseY, MEADOW.PORTAL.z);
  var pBase = new THREE.Mesh(buildMeadowPortalBaseGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.6, metalness: 0.08, flatShading: true, envMapIntensity: 0.6 }));
  pBase.name = 'v174meadow_portalBase'; pBase.castShadow = true; pBase.receiveShadow = true; pBase.frustumCulled = false;
  portalGrp.add(pBase);
  var pRing = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.24, 8, 30), new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffc94d, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.2 }));
  pRing.position.y = 3.6; pRing.name = 'v174meadow_portalRing'; pRing.frustumCulled = false;
  portalGrp.add(pRing);
  var pDisc = new THREE.Mesh(new THREE.CircleGeometry(2.52, 30), new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
  pDisc.position.set(0, 3.6, 0.02); pDisc.name = 'v174meadow_portalDisc'; pDisc.frustumCulled = false;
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
    zone: 'meadow', group: group, palette: p, low: low, plan: plan,
    fog: new THREE.FogExp2(p.fog, p.fogDensity),
    sky: sky, terrain: terrain,
    treesSmall: treesSmall, treesMid: treesMid, treesBig: treesBig,
    grass: grass, flowers: flowers, rocks: rocks,
    windmill: { grp: windmillGrp, tower: windmillTower, blades: windmillBlades },
    signpost: signpost,
    particles: { mesh: particles, data: pData, t: 0, windX: 1.5, windZ: 0.75 },
    portal: { grp: portalGrp, ring: pRing, disc: pDisc, x: MEADOW.PORTAL.x, z: MEADOW.PORTAL.z, y: portalBaseY },
    grovePts: plan.groves.slice(),
    occTpl: occTpl,
    stats: {
      zone: 'meadow', ko: zone.ko, radius: MEADOW.R, playRadius: MEADOW.PLAY_R, terrainOutRadius: MEADOW.OUT_R,
      low: low, drawCalls: meshes, meshes: meshes, instancedMeshes: instN, instances: instances,
      shadowCasters: shadowCasters, triangles: tris,
      counts: JSON.parse(JSON.stringify(plan.counts)),
      perMesh: { treesSmall: plan.counts.treesSmall, treesMid: plan.counts.treesMid, treesBig: plan.counts.treesBig, grass: plan.counts.grass, flowers: plan.counts.flowers, rocks: plan.counts.rocks, particles: plan.counts.particles, butterflies: plan.counts.butterflies, seeds: plan.counts.seeds, windmill: 2, signpost: 1, portal: 3 },
      occluders: occTpl.length
    }
  };
  updateParticles(b, 0, MEADOW.SPAWN.x, MEADOW.SPAWN.z);
  built.meadow = b;
  mstate.builds++;
  return b;
}

/* ================================================================ 8) 마을 스냅샷 · 가시성 강제 */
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
function enforceVisibility(Fd, b) {
  var ch = Fd.scene.children;
  for (var i = 0; i < ch.length; i++) {
    var c = ch[i];
    if (!c) continue;
    if (isKeptChild(c, Fd, b.group)) continue;
    if (c.visible) c.visible = false;
  }
}

/* ================================================================ 9) 구역 톤 · 프레임 훅 */
function applyTone(Fd, p) {
  if (!p) return;
  if (Fd.scene.fog && Fd.scene.fog.isFogExp2) { Fd.scene.fog.color.setHex(p.fog); Fd.scene.fog.density = p.fogDensity; }
  if (Fd.sun) {
    Fd.sun.color.setHex(p.sun); Fd.sun.intensity = p.sunInt;
    if (p.sunAz != null && Fd.player) {
      var el = p.sunElev != null ? p.sunElev : 0.78, az = p.sunAz, dist = 30;
      var ox = Math.cos(el) * Math.sin(az) * dist, oy = Math.sin(el) * dist, oz = Math.cos(el) * Math.cos(az) * dist;
      if (typeof W.snapShadowTarget === 'function') { try { W.snapShadowTarget(Fd.sun, Fd.player.x, Fd.player.z, ox, oy, oz); } catch (e) {} }
      else { Fd.sun.position.set(Fd.player.x + ox, oy, Fd.player.z + oz); if (Fd.sun.target) { Fd.sun.target.position.set(Fd.player.x, 0, Fd.player.z); try { if (Fd.sun.target.updateMatrixWorld) Fd.sun.target.updateMatrixWorld(); } catch (e) {} } }
    }
  }
  if (Fd.hemi) { Fd.hemi.color.setHex(p.hemiSky); Fd.hemi.groundColor.setHex(p.hemiGnd); Fd.hemi.intensity = p.hemiInt; }
  if (Fd.amb) { Fd.amb.color.setHex(p.amb); Fd.amb.intensity = p.ambInt; }
  if (W.renderer) { try { W.renderer.toneMappingExposure = p.exposure; } catch (e) {} }
}

function updateParticles(b, dt, px, pz) {
  var P = b.particles, m = P.mesh; if (!m) return;
  P.t += dt;
  var arr = P.data, n = arr.length, dummy = P._d || (P._d = new THREE.Object3D());
  var t = P.t;
  for (var i = 0; i < n; i++) {
    var q = arr[i];
    if (q.kind === 0) {
      /* 나비 — 플레이어 주변 ±16m 랩 · 날갯짓(스케일 x) */
      q.x += (q.vx + Math.sin(t * 1.2 + q.ph) * 0.8) * dt;
      q.z += (q.vz + Math.cos(t * 1.0 + q.ph * 1.7) * 0.8) * dt;
      var dx = q.x - px, dz = q.z - pz;
      if (dx > 16) q.x -= 32; else if (dx < -16) q.x += 32;
      if (dz > 16) q.z -= 32; else if (dz < -16) q.z += 32;
      var gy = meadowHeightAt(q.x, q.z);
      var flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + q.ph * 3));
      dummy.position.set(q.x, gy + q.h + Math.sin(t * 2.4 + q.ph) * 0.42, q.z);
      dummy.rotation.set(0, q.ry + Math.sin(t * 0.7 + q.ph) * 0.5, Math.sin(t * 5 + q.ph) * 0.18);
      dummy.scale.set(q.s * (0.5 + flap), q.s * 0.42, q.s * 1.15);
    } else {
      /* 민들레 홀씨 — 바람에 흩날리며 천천히 상승/하강 랩 */
      q.x += (P.windX * q.wind + Math.sin(t * 0.8 + q.ph) * 0.5) * dt;
      q.z += (P.windZ * q.wind + Math.cos(t * 0.7 + q.ph) * 0.5) * dt;
      q.h += q.vh * dt;
      var dx2 = q.x - px, dz2 = q.z - pz;
      if (dx2 > 15) q.x -= 30; else if (dx2 < -15) q.x += 30;
      if (dz2 > 15) q.z -= 30; else if (dz2 < -15) q.z += 30;
      if (q.h < 0.35) { q.h = 0.35; q.vh = Math.abs(q.vh) * 0.6 + 0.05; }
      if (q.h > 6.2) { q.h = 6.2; q.vh = -Math.abs(q.vh); }
      var gy2 = meadowHeightAt(q.x, q.z);
      dummy.position.set(q.x, gy2 + q.h + Math.sin(t * 1.6 + q.ph) * 0.22, q.z);
      dummy.rotation.set(t * 0.5 + q.ph, q.ry + t * 0.8, t * 0.35 + q.ph);
      dummy.scale.set(q.s, q.s, q.s);
    }
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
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

function meadowFrame(dt) {
  var Fd = W.field; if (!Fd || !Fd.scene) return;
  var b = built.meadow; if (!b) return;
  enforceVisibility(Fd, b);
  applyTone(Fd, b.palette);
  var p = Fd.player;
  if (Fd.hero && Fd.hero.group) Fd.hero.group.position.y += meadowHeightAt(p.x, p.z);
  if (Fd.party) for (var i = 0; i < Fd.party.length; i++) { var q = Fd.party[i]; if (q && q.pet && q.pet.group) q.pet.group.position.y += meadowHeightAt(q.x, q.z); }
  if (b.sky) b.sky.position.set(p.x, 0, p.z);
  updateParticles(b, dt, p.x, p.z);
  try {
    if (b.windmill && b.windmill.blades) b.windmill.blades.rotation.z += dt * 1.05;
    if (b.portal.ring) b.portal.ring.rotation.z += dt * 0.35;
    if (b.portal.disc) { b.portal.disc.material.opacity = 0.28 + 0.12 * Math.sin(b.particles.t * 2.4); b.portal.disc.rotation.z -= dt * 0.5; }
  } catch (e) {}
  hideVillageDom();
  mstate.frames++;
}

/* ================================================================ 10) 구역 진입 / 이탈 */
function normId(id) {
  if (id === 'v174meadow' || id === 'v174-meadow' || id === 'v174zonesmeadow' || id === 'sunlit-meadow') return 'meadow';
  return id;
}
function portalInfoMeadow() {
  if (myActive !== 'meadow') return null;
  var Fd = W.field; if (!Fd || !Fd.player) return null;
  var p = Fd.player; var d = Math.hypot(p.x - MEADOW.PORTAL.x, p.z - MEADOW.PORTAL.z);
  return { zone: 'meadow', x: MEADOW.PORTAL.x, z: MEADOW.PORTAL.z, r: MEADOW.PORTAL.ctxR, dist: +d.toFixed(2), inRange: d <= MEADOW.PORTAL.ctxR, label: MEADOW.PORTAL.ko };
}

function registerMeadowOccluders(Fd, b) {
  if (!Fd || !Fd.occluders || !b || !b.occTpl) return 0;
  var n = 0;
  for (var i = 0; i < b.occTpl.length; i++) {
    var t = b.occTpl[i];
    Fd.occluders.push({ kind: 'inst', x: t.x, z: t.z, r: t.r, cur: 1, _last: 1, _hit: false, _flag: false, attrs: [[t.attr, t.i]], mesh: t.mesh, name: t.name, _v174zMeadow: true });
    n++;
  }
  return n;
}
function clearMeadowOccluders(Fd) {
  try {
    if (Fd && Fd.occluders && Fd.occluders.length) {
      Fd.occluders = Fd.occluders.filter(function (o) { return !(o && o._v174zMeadow); });
    }
  } catch (e) {}
}

function broadcastZone(id, from, z) {
  try {
    if (typeof root.dispatchEvent !== 'function') return;
    var detail = { id: id, from: from, r: z ? z.r : 0, ko: z ? z.ko : '마을 광장', at: now(), source: 'v174zonesMeadow' };
    var ev = null;
    try { ev = new root.CustomEvent('cpl:zone', { detail: detail }); } catch (e) { ev = null; }
    if (!ev && root.document && root.document.createEvent) { ev = root.document.createEvent('CustomEvent'); ev.initCustomEvent('cpl:zone', false, false, detail); }
    if (ev) root.dispatchEvent(ev);
  } catch (e) {}
}

function leaveMeadow(opts) {
  opts = opts || {};
  if (myActive !== 'meadow') return { ok: false, reason: 'no-active-zone' };
  var Fd = W.field;
  var prev = 'meadow';
  var prevZone = Z.getZone('meadow');
  myActive = null;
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
    if (built.meadow && built.meadow.group) built.meadow.group.visible = false;
    clearMeadowOccluders(Fd);
  } catch (e) { mstate.errors++; mstate.lastError = String(e && e.stack || e); }
  saved = null;
  hideBanner();
  mstate.leaves++; mstate.lastLeaveAt = now();
  if (!opts.silent) toast('마을로 돌아왔어요', 'good');
  broadcastZone('village', prev, null);
  return { ok: true, id: 'village', from: prev, ko: prevZone ? prevZone.ko : prev, x: Fd && Fd.player ? +Fd.player.x.toFixed(2) : null, z: Fd && Fd.player ? +Fd.player.z.toFixed(2) : null };
}

function enterZone(id, opts) {
  opts = opts || {};
  id = normId(id);
  var z = Z.getZone(id);
  if (!z) return { ok: false, id: id, reason: 'unknown-zone' };
  if (z.id === 'village') {
    if (myActive === 'meadow') return leaveMeadow(opts);
    return orig.enterZone.call(Z, id, opts);
  }
  if (z.id !== 'meadow') {
    /* 미개방 구역(planned/instance 등)으로의 전환 시도는 현재 구역을 유지한 채 상위 체인의 not-built 안내로 위임 */
    if (myActive === 'meadow' && z.playable !== false) leaveMeadow({ silent: true });
    return orig.enterZone.call(Z, id, opts);
  }
  /* ---- meadow ---- */
  if (orig.currentZone && orig.currentZone()) { try { orig.leaveZone({ silent: true }); } catch (e) {} }
  var app = D.app || {};
  if (app.mode !== 'field') {
    try {
      if (app.mode === 'cafe' && typeof app.exitCafe === 'function') app.exitCafe(true);
      else if (app.mode === 'arena' && typeof app.exitArena === 'function') app.exitArena(true);
      else if (app.mode === 'dungeon' && typeof app.exitDungeon === 'function') app.exitDungeon(true);
      else if (app.mode === 'arcade' && typeof app.exitArcade === 'function') app.exitArcade(false);
    } catch (e) {}
  }
  if (app.mode !== 'field') return { ok: false, id: 'meadow', reason: 'not-field', mode: app.mode };
  var Fd = W.field;
  if (!Fd || !Fd.scene || !Fd.player || !THREE) return { ok: false, id: 'meadow', reason: 'no-scene' };
  if (myActive === 'meadow') {
    showBanner(z);
    return { ok: true, id: 'meadow', already: true, r: z.r, zone: z };
  }
  var b = buildMeadowZone(Fd.scene, Fd);
  if (!b) return { ok: false, id: 'meadow', reason: 'build-failed' };

  saved = captureVillage(Fd);
  try { Fd.POND = { x: 99999, z: 99999, r: 0.001 }; } catch (e) {}
  Fd.scene.fog = b.fog;
  b.group.visible = true;
  myActive = 'meadow';
  mstate.enters++; mstate.lastEnterAt = now();

  var sp = MEADOW.SPAWN;
  Fd.player.x = sp.x; Fd.player.z = sp.z; Fd.player.y = 0; Fd.player.vx = 0; Fd.player.vz = 0; Fd.player.vy = 0; Fd.player.facing = sp.facing; Fd.player.jumping = false;
  try { if (typeof W.resetFieldCameraAndBasis === 'function') W.resetFieldCameraAndBasis(); else if (typeof W.resetCam === 'function') W.resetCam(); } catch (e) {}
  enforceVisibility(Fd, b);
  applyTone(Fd, b.palette);
  registerMeadowOccluders(Fd, b);
  if (Fd.hero && Fd.hero.group) Fd.hero.group.position.set(sp.x, meadowHeightAt(sp.x, sp.z), sp.z);
  showBanner(z);
  if (!opts.silent) toast('🌼 ' + z.ko + ' 도착! · r=' + z.r + 'm 대형 구역 — 입구 포탈로 마을에 돌아와요', 'good');
  broadcastZone('meadow', 'village', z);
  return { ok: true, id: 'meadow', zone: z, r: z.r, spawn: { x: sp.x, z: sp.z }, built: true, stats: b.stats };
}

function leaveZone(opts) {
  if (myActive === 'meadow') return leaveMeadow(opts || {});
  return orig.leaveZone.apply(Z, arguments);
}

/* ================================================================ 11) 런타임 훅 (원본·v173 파일 무수정) */
function wrapOnce(obj, key, flag, wrap) {
  if (!obj || typeof obj[key] !== 'function' || MHOOKED[flag]) return false;
  MHOOKED[flag] = true;
  var origFn = obj[key];
  var wrapped = wrap(origFn);
  wrapped.__v174zm = true; wrapped.__orig = origFn;
  obj[key] = wrapped;
  return true;
}

function hookUpdate() {
  return wrapOnce(W, 'updateField', 'update', function (origFn) {
    return function (dt) {
      var r = origFn.apply(this, arguments);
      if (myActive !== 'meadow') return r;
      try {
        var am = (root.CPL && root.CPL.ActiveMode) || D.ActiveMode;
        if (am && typeof am.isMainWorldPaused === 'function' && am.isMainWorldPaused()) return r;
        meadowFrame(+dt || 0.016);
      } catch (e) { mstate.errors++; mstate.lastError = String(e && e.stack || e); }
      return r;
    };
  });
}
function hookCanWalk() {
  return wrapOnce(W, 'canWalk', 'canWalk', function (origFn) {
    return function (x, z) {
      if (myActive === 'meadow') return Math.hypot(x, z) <= MEADOW.PLAY_R;
      return origFn.apply(this, arguments);
    };
  });
}
function hookPushOut() {
  return wrapOnce(W, 'pushOutSolid', 'push', function (origFn) {
    return function (x, z) {
      if (myActive === 'meadow') return [x, z];
      return origFn.apply(this, arguments);
    };
  });
}
function hookFindContext() {
  return wrapOnce(W, 'findContext', 'find', function (origFn) {
    return function () {
      if (myActive === 'meadow') {
        var Fd = W.field; var p = Fd && Fd.player; var ctx = null;
        if (p) {
          var d = Math.hypot(p.x - MEADOW.PORTAL.x, p.z - MEADOW.PORTAL.z);
          if (d <= MEADOW.PORTAL.ctxR) ctx = { type: 'v174portal', zone: 'meadow', name: '마을로 귀환', d: d };
        }
        try { if (Fd) Fd.ctx = ctx; } catch (e) {}
        return ctx;
      }
      return origFn.apply(this, arguments);
    };
  });
}
function hookContextLabel() {
  var UI = D.UI; if (!UI || typeof UI.updateContextLabel !== 'function' || MHOOKED.ctx) return false;
  MHOOKED.ctx = true;
  var origFn = UI.updateContextLabel;
  var wrapped = function () {
    if (myActive === 'meadow' && D.app && D.app.mode === 'field' && doc) {
      try {
        var btn = doc.getElementById('btnContext'); if (!btn) return;
        var ctx = W.findContext ? W.findContext() : null;
        if (!ctx || ctx.type !== 'v174portal') { btn.classList.remove('show'); btn._ctxKey = null; return; }
        var txt = '마을로 귀환';
        var key = 'v174portal:' + txt;
        if (btn._ctxKey !== key) {
          btn._ctxKey = key; btn.setAttribute('data-type', 'v174portal');
          btn.innerHTML = (UI.icon ? UI.icon('door') : '') + '<span id="ctxLabel">' + txt + '</span>';
          btn.classList.remove('bounce'); void btn.offsetWidth; btn.classList.add('bounce');
        }
        btn.classList.add('show');
        return;
      } catch (e) { mstate.errors++; }
    }
    return origFn.apply(this, arguments);
  };
  wrapped.__v174zm = true; wrapped.__orig = origFn;
  UI.updateContextLabel = wrapped;
  return true;
}
function hookLabels() {
  var UI = D.UI; if (!UI || typeof UI.updateLabels !== 'function' || MHOOKED.labels) return false;
  MHOOKED.labels = true;
  var origFn = UI.updateLabels;
  var wrapped = function () {
    if (myActive === 'meadow') {
      try {
        var pe = UI._poiEls || []; for (var i = 0; i < pe.length; i++) { if (pe[i] && pe[i].el && pe[i].el.style.opacity !== '0') pe[i].el.style.opacity = '0'; }
        var we = UI._wildEls || []; for (var j = 0; j < we.length; j++) { if (we[j] && we[j].style.opacity !== '0') we[j].style.opacity = '0'; }
      } catch (e) {}
      return;
    }
    return origFn.apply(this, arguments);
  };
  wrapped.__v174zm = true; wrapped.__orig = origFn;
  UI.updateLabels = wrapped;
  return true;
}
function hookZoneInfo() {
  var A = D.UI && D.UI.arcade; if (!A || typeof A.zoneInfo !== 'function' || MHOOKED.zoneInfo) return false;
  MHOOKED.zoneInfo = true;
  var origFn = A.zoneInfo;
  var wrapped = function () {
    if (myActive === 'meadow') {
      var g = D.game || {}; var day = (g.daily && g.daily.day) || 1;
      var zz = Z.getZone('meadow');
      return { zone: zz.ko, id: 'meadow', day: day, phase: '맑음', text: zz.ko + ' · ' + day + '일차' };
    }
    return origFn.apply(this, arguments);
  };
  wrapped.__v174zm = true; wrapped.__orig = origFn;
  A.zoneInfo = wrapped;
  return true;
}
function hookWildPause() {
  return wrapOnce(W, 'wildUiPaused', 'wildPause', function (origFn) {
    return function () {
      if (myActive === 'meadow') return true;
      return origFn.apply(this, arguments);
    };
  });
}
function hookToast() {
  var UI = D.UI; if (!UI || typeof UI.toast !== 'function' || MHOOKED.toast) return false;
  MHOOKED.toast = true;
  var origFn = UI.toast;
  var wrapped = function (msg, tone) {
    if (myActive === 'meadow' && typeof msg === 'string' && msg.indexOf('안전 구역') >= 0) return;
    return origFn.apply(this, arguments);
  };
  wrapped.__v174zm = true; wrapped.__orig = origFn;
  UI.toast = wrapped;
  return true;
}
function hookFastTravel() {
  return wrapOnce(W, 'fastTravel', 'fast', function (origFn) {
    return function (id) {
      var nid = normId(id);
      if (nid === 'meadow') return enterZone('meadow', { via: 'fastTravel' });
      if (myActive === 'meadow') leaveMeadow({ silent: true });
      return origFn.apply(this, arguments);
    };
  });
}
function hookMinimap() {
  return wrapOnce(W, 'drawMinimap', 'mini', function (origFn) {
    return function (ctx, size) {
      if (myActive === 'meadow') { drawMeadowMinimap(ctx, size); return; }
      return origFn.apply(this, arguments);
    };
  });
}
function drawMeadowMinimap(ctx, size) {
  try {
    var b = built.meadow; var Fd = W.field; var p = Fd.player;
    var R = MEADOW.R + 10; var s = size / (R * 2); var m = function (v) { return size / 2 + v * s; };
    ctx.clearRect(0, 0, size, size);
    ctx.save(); ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 1, 0, TAU); ctx.clip();
    ctx.fillStyle = '#bfe0f7'; ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#a8de7c'; ctx.beginPath(); ctx.arc(size / 2, size / 2, MEADOW.R * s, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#6fb850'; ctx.lineWidth = Math.max(1, 2 * s); ctx.stroke();
    if (b) {
      /* 나무 군락 */
      ctx.fillStyle = '#4f9a3a';
      for (var i = 0; i < b.grovePts.length; i++) { var c = b.grovePts[i]; ctx.beginPath(); ctx.arc(m(c.x), m(c.z), Math.max(2, 6.2 * s), 0, TAU); ctx.fill(); }
      /* 풍차 (주황 사각) */
      var wm = b.plan.windmill;
      ctx.fillStyle = '#e08a3c'; ctx.fillRect(m(wm.x) - Math.max(2.5, 4.6 * s), m(wm.z) - Math.max(2.5, 4.6 * s), Math.max(5, 9.2 * s), Math.max(5, 9.2 * s));
      /* 이정표 (갈색 점) */
      var sp = b.plan.signpost;
      ctx.fillStyle = '#8b5e3c'; ctx.beginPath(); ctx.arc(m(sp.x), m(sp.z), Math.max(2, 3.4 * s), 0, TAU); ctx.fill();
    }
    /* 포탈 (골드) */
    ctx.fillStyle = '#e7c873'; ctx.strokeStyle = '#3b2f12'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(m(MEADOW.PORTAL.x), m(MEADOW.PORTAL.z), Math.max(3, 5.2 * s), 0, TAU); ctx.fill(); ctx.stroke();
    /* 플레이어 점 */
    var pulse = 0.6 + 0.4 * Math.sin((Fd.t || 0) * 5);
    ctx.fillStyle = 'rgba(232,88,74,' + (0.7 + 0.3 * pulse) + ')'; ctx.beginPath(); ctx.arc(m(p.x), m(p.z), Math.max(3, 5 * s), 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(m(p.x), m(p.z), Math.max(1.2, 2 * s), 0, TAU); ctx.fill();
    ctx.restore();
  } catch (e) { mstate.errors++; }
}

/* 월드허브 카드 주입 · enterWorld 래핑 */
function injectHubCard() {
  if (!doc || !doc.getElementById) return false;
  var grid = doc.getElementById('v153WhGrid'); if (!grid) return false;
  try {
    var cur = myActive === 'meadow';
    var sel = '[' + MEADOW_ZONE_ATTR + '="meadow"]';
    var ex = grid.querySelector ? grid.querySelector(sel) : null;
    if (ex) {
      if (ex.classList) ex.classList.toggle('current', cur);
      return true;
    }
    if (typeof grid.insertAdjacentHTML === 'function') grid.insertAdjacentHTML('beforeend', meadowHubCardHTML(cur));
    return true;
  } catch (e) { return false; }
}
function hookHubCards() {
  var WH = root.WorldHub || D.WorldHub; if (!WH || typeof WH.renderCards !== 'function' || MHOOKED.hubCards) return false;
  MHOOKED.hubCards = true;
  var origRender = WH.renderCards;
  var wRender = function () { var r = origRender.apply(this, arguments); try { injectHubCard(); } catch (e) {} return r; };
  wRender.__v174zm = true; wRender.__orig = origRender;
  WH.renderCards = wRender;
  ['open', 'toggle'].forEach(function (k) {
    if (typeof WH[k] !== 'function') return;
    var o2 = WH[k];
    var w2 = function () { var r = o2.apply(this, arguments); try { injectHubCard(); } catch (e) {} return r; };
    w2.__v174zm = true; w2.__orig = o2; WH[k] = w2;
  });
  return true;
}
function hookHubEnter() {
  var WH = root.WorldHub || D.WorldHub; if (!WH || typeof WH.enterWorld !== 'function' || MHOOKED.hubEnter) return false;
  MHOOKED.hubEnter = true;
  var origEnter = WH.enterWorld;
  var wrapped = function (id, opts) {
    var nid = normId(id);
    if (nid === 'meadow') return enterZone('meadow', opts || {});
    if (myActive === 'meadow') leaveMeadow({ silent: true });
    return origEnter.apply(this, arguments);
  };
  wrapped.__v174zm = true; wrapped.__orig = origEnter;
  WH.enterWorld = wrapped;
  try { WH.go = function (id, opts) { return wrapped.call(WH, id, opts); }; } catch (e) {}
  return true;
}

/* 월드 맵(#worldMapModal) 카드 주입 */
function injectWorldMapCard() {
  if (!doc || !doc.getElementById) return false;
  var list = doc.getElementById('worldMapList'); if (!list) return false;
  try {
    var sel = '[' + MEADOW_ZONE_ATTR + '="meadow"]';
    if (list.querySelector && list.querySelector(sel)) {
      var ex = list.querySelector(sel);
      if (ex.classList) ex.classList.toggle('is-here', myActive === 'meadow');
      return true;
    }
    if (typeof list.insertAdjacentHTML === 'function') list.insertAdjacentHTML('beforeend', meadowWorldMapCardHTML(myActive === 'meadow'));
    return true;
  } catch (e) { return false; }
}
function hookWorldMapOpen() {
  var A = D.UI && D.UI.arcade; if (!A || typeof A.openWorldMap !== 'function' || MHOOKED.wmOpen) return false;
  MHOOKED.wmOpen = true;
  var origFn = A.openWorldMap;
  var wrapped = function () {
    var r = origFn.apply(this, arguments);
    try { injectWorldMapCard(); } catch (e) {}
    return r;
  };
  wrapped.__v174zm = true; wrapped.__orig = origFn;
  A.openWorldMap = wrapped;
  return true;
}

/* WorldHub 모달은 내부 지역함수 renderCards/open 을 직접 부르므로 class/자식 변화를 관찰해 meadow 카드도 주입 */
function observeHubModal() {
  if (!doc || !doc.getElementById || !root.MutationObserver) return false;
  var modal = doc.getElementById('v153WorldModal'); if (!modal) return false;
  if (modal.__v174zmObs) return true;
  modal.__v174zmObs = true;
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
  if (myActive !== 'meadow') return false;
  var pi = portalInfoMeadow(); if (!pi || !pi.inRange) return false;
  if (e) {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  }
  leaveZone({ via: 'portal' });
  return true;
}
function hookEvents() {
  if (MHOOKED.events || !doc || !doc.addEventListener) return false;
  MHOOKED.events = true;
  /* window 캡처 click — v173 doc 캡처보다 먼저 실행된다.
     · meadow 카드 클릭 → 월드허브/월드맵 닫고 즉시 워프
     · 다른 구역(v173 서리) 카드 클릭 전에 meadow 활성이면 먼저 해제(스냅샷 정합) */
  if (typeof root.addEventListener === 'function') {
    try {
      root.addEventListener('click', function (e) {
        var t = e && e.target; if (!t || !t.closest) return;
        var card = t.closest('[' + MEADOW_ZONE_ATTR + '="meadow"]');
        if (card) {
          if (e.preventDefault) e.preventDefault();
          if (e.stopPropagation) e.stopPropagation();
          try { var WH = root.WorldHub || D.WorldHub; if (WH && typeof WH.close === 'function') WH.close(); } catch (er) {}
          try { if (D.UI && D.UI.arcade && typeof D.UI.arcade.closeWorldMap === 'function') D.UI.arcade.closeWorldMap(); } catch (er) {}
          var viaMeadow = (card.closest && card.closest('#worldMapModal')) ? 'worldMap' : 'worldHub';
          /* 전체 디스패처 경유 — 고대 유적 등 상위 모듈이 활성이면 먼저 정리한 뒤 진입 */
          if (Z && typeof Z.enterZone === 'function') Z.enterZone('meadow', { via: viaMeadow });
          else enterZone('meadow', { via: viaMeadow });
          return;
        }
        var other = t.closest('[data-v173-zone]');
        if (other && myActive === 'meadow') {
          var oid = other.getAttribute('data-v173-zone');
          if (oid && oid !== 'meadow') leaveMeadow({ silent: true, keepPosition: false });
        }
      }, true);
    } catch (er) {}
  }
  /* WorldHub 모달 열림 뒤 버블 단계 — meadow 카드 동기 주입(MutationObserver 백업) */
  doc.addEventListener('click', function () {
    try {
      var m = doc.getElementById('v153WorldModal');
      if (m && m.classList && m.classList.contains('open')) injectHubCard();
    } catch (e) {}
  }, false);
  /* 컨텍스트 버튼 pointerdown 캡처 — 햇살 들판 포탈이면 마을 귀환 */
  doc.addEventListener('pointerdown', function (e) {
    if (myActive !== 'meadow') return;
    var t = e && e.target; if (!t || !t.closest) return;
    if (!t.closest('#btnContext')) return;
    tryPortalInteract(e);
  }, true);
  /* E 키 캡처 — 햇살 들판 포탈 앞에서만 가로챈다 */
  try {
    root.addEventListener('keydown', function (e) {
      if (myActive !== 'meadow') return;
      if (!e || (e.code !== 'KeyE' && e.key !== 'e' && e.key !== 'E')) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      tryPortalInteract(e);
    }, true);
  } catch (er) {}
  /* WorldHub 다른 월드 선택(cpl:world) 시 햇살 들판 자동 해제(좌표는 유지) */
  try {
    root.addEventListener('cpl:world', function (e) {
      var d = e && e.detail; if (myActive !== 'meadow' || !d || d.source !== 'worldHub') return;
      if (d.id === 'meadow') return;
      leaveMeadow({ silent: true, keepPosition: true });
    });
  } catch (er) {}
  return true;
}

/* ================================================================ 12) 설치 · 공개 API */
function installMeadowHooks() {
  try { installMeadowCss(); } catch (e) { mstate.hookErrors++; }
  try { hookUpdate(); } catch (e) { mstate.hookErrors++; }
  try { hookCanWalk(); } catch (e) { mstate.hookErrors++; }
  try { hookPushOut(); } catch (e) { mstate.hookErrors++; }
  try { hookFindContext(); } catch (e) { mstate.hookErrors++; }
  try { hookContextLabel(); } catch (e) { mstate.hookErrors++; }
  try { hookLabels(); } catch (e) { mstate.hookErrors++; }
  try { hookZoneInfo(); } catch (e) { mstate.hookErrors++; }
  try { hookWildPause(); } catch (e) { mstate.hookErrors++; }
  try { hookToast(); } catch (e) { mstate.hookErrors++; }
  try { hookFastTravel(); } catch (e) { mstate.hookErrors++; }
  try { hookMinimap(); } catch (e) { mstate.hookErrors++; }
  try { hookHubCards(); } catch (e) { mstate.hookErrors++; }
  try { hookHubEnter(); } catch (e) { mstate.hookErrors++; }
  try { scheduleHubObserve(); } catch (e) { mstate.hookErrors++; }
  try { hookWorldMapOpen(); } catch (e) { mstate.hookErrors++; }
  try { hookEvents(); } catch (e) { mstate.hookErrors++; }
  return mstate.hookErrors === 0;
}

function meadowStats() {
  var b = built.meadow; return b ? JSON.parse(JSON.stringify(b.stats)) : null;
}

function stateInfo() {
  var base = (typeof orig.state === 'function') ? (orig.state() || {}) : {};
  var out = {};
  for (var k in base) out[k] = base[k];
  var act = myActive || base.active || null;
  var z = act ? Z.getZone(act) : null;
  out.version = VERSION;
  out.baseVersion = base.version;
  out.module = 'js/petland-v174-zones-meadow.js';
  out.active = act;
  out.zone = z ? z.ko : null;
  out.radius = z ? z.r : 0;
  out.built = !!(base.built || built.meadow);
  out.low = built.meadow ? built.meadow.low : (base.low != null ? base.low : null);
  out.enters = (base.enters || 0) + mstate.enters;
  out.leaves = (base.leaves || 0) + mstate.leaves;
  out.builds = (base.builds || 0) + mstate.builds;
  out.frames = (base.frames || 0) + mstate.frames;
  out.errors = (base.errors || 0) + mstate.errors;
  out.hookErrors = (base.hookErrors || 0) + mstate.hookErrors;
  out.lastError = mstate.lastError || base.lastError || null;
  out.banners = (base.banners || 0) + mstate.banners;
  out.css = !!(base.css || mstate.css);
  out.meadow = {
    active: myActive === 'meadow', built: !!built.meadow, low: built.meadow ? built.meadow.low : null,
    enters: mstate.enters, leaves: mstate.leaves, builds: mstate.builds, frames: mstate.frames,
    errors: mstate.errors, hookErrors: mstate.hookErrors, lastError: mstate.lastError || null,
    banners: mstate.banners, css: mstate.css,
    hooked: { update: MHOOKED.update, canWalk: MHOOKED.canWalk, push: MHOOKED.push, find: MHOOKED.find, ctx: MHOOKED.ctx, labels: MHOOKED.labels, zoneInfo: MHOOKED.zoneInfo, wildPause: MHOOKED.wildPause, toast: MHOOKED.toast, fast: MHOOKED.fast, mini: MHOOKED.mini, hubCards: MHOOKED.hubCards, hubEnter: MHOOKED.hubEnter, wmOpen: MHOOKED.wmOpen, events: MHOOKED.events }
  };
  return out;
}

/* ---- D.Zones 공개 API 확장 (체인 래핑) ---- */
Z.version = VERSION;
Z.baseVersion = 173;
Z.meadowModule = 'js/petland-v174-zones-meadow.js';
Z.getZone = function (id) { return orig.getZone(normId(id)); };
Z.zoneRoomKey = function (id) { return orig.zoneRoomKey(normId(id)); };
Z.enterZone = enterZone;
Z.leaveZone = leaveZone;
Z.returnToVillage = leaveZone;
Z.currentZone = function () { return myActive || orig.currentZone(); };
Z.isActive = function (id) { id = normId(id); if (id === 'meadow') return myActive === 'meadow'; return orig.isActive(id); };
Z.heightAt = function (x, z, zoneId) { if (zoneId === 'meadow' || (zoneId == null && myActive === 'meadow')) return meadowHeightAt(x, z); return orig.heightAt(x, z); };
Z.portalInfo = function () { if (myActive === 'meadow') return portalInfoMeadow(); return orig.portalInfo(); };
Z.state = stateInfo;
Z.installCss = function () { var r = (typeof orig.installCss === 'function') ? orig.installCss() : false; try { installMeadowCss(); } catch (e) {} return r || mstate.css; };
Z.install = function () { var r = (typeof orig.install === 'function') ? orig.install() : false; try { installMeadowHooks(); } catch (e) {} return !!r && mstate.hookErrors === 0; };
Z.meadowHeightAt = meadowHeightAt;
Z.planMeadow = planMeadow;
Z.MEADOW = MEADOW;
Z.MEADOW_PALETTE = MEADOW_PALETTE;
Z.buildMeadowZone = buildMeadowZone;
Z.meadowStats = meadowStats;
Z.meadowHubCardHTML = meadowHubCardHTML;
Z.meadowWorldMapCardHTML = meadowWorldMapCardHTML;

var API = {
  version: VERSION, name: NAME, module: 'js/petland-v174-zones-meadow.js',
  MEADOW: MEADOW, PALETTE: MEADOW_PALETTE, ZONE_ATTR: MEADOW_ZONE_ATTR, CSS_ID: CSS_ID, BANNER_ID: BANNER_ID,
  heightAt: meadowHeightAt, planMeadow: planMeadow, buildMeadowZone: buildMeadowZone, meadowStats: meadowStats,
  portalInfo: portalInfoMeadow, enterZone: enterZone, leaveZone: leaveZone,
  hubCardHTML: meadowHubCardHTML, worldMapCardHTML: meadowWorldMapCardHTML,
  installCss: installMeadowCss, install: installMeadowHooks, state: stateInfo
};

D.V174ZonesMeadow = API;
try { root.V174ZonesMeadow = API; } catch (e) {}
if (typeof module !== 'undefined' && module.exports) { try { module.exports = Z; } catch (e) {} }

/* 즉시 설치 — 이 스크립트는 petland-v173-zones.js 뒤(</body> 앞)에서 로드된다 */
try { installMeadowHooks(); } catch (e) { mstate.hookErrors++; }
try {
  if (doc && doc.readyState === 'loading' && doc.addEventListener) doc.addEventListener('DOMContentLoaded', function () { try { installMeadowHooks(); } catch (e) {} });
  else if (doc) { try { installMeadowHooks(); } catch (e) {} }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
