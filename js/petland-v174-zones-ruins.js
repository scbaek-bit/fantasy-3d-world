/* ════════════════════════════════════════════════════════════════════════════
   🏛️ 팡팡 펫 월드 (PANGPANG PET WORLD) — js/petland-v174-zones-ruins.js · v174 병렬 2
   "독립 초대형 구역 4호 「고대 유적」(ruins, r=220m · Lv.8~12) 승격 + 서리 설원/고대 유적
    야생 몬스터 스폰 & QuestTame(q7 탐험 / 테이밍·처치) 연동"
   ────────────────────────────────────────────────────────────────────────────
   ■ 1) 고대 유적 (ruins, r=220m · Lv.8~12) — v173 D.Zones 확장 (기존 파일 무접촉)
        · D.Zones.getZone('ruins') 를 status:'ready' · playable:true 로 승격 (팔레트·스폰·포탈 주입)
        · 고유 팔레트: 황금 황혼 하늘(skyTop 0x3a2350 · skyMid 0xc97a3a · skyBot 0xffd9a0)
          + v181(44695) 뿌연 안개 대폭 완화: FogExp2 0xe8b978 · 0.0024(구 0.0062 의 39% — 가까운~중거리 선명)
          + 낮게 누운 황혼 태양(az 2.4 · elev 0.38)
        · v181(44695) "휑하고 뿌옇다" 탈출 — 밀도·랜드마크 강화(저드로우콜 InstancedMesh):
            무너진 신전 열주(광장 둘레 24 + 외곽 방사형 클러스터 6곳) · 부러진 기둥 108 · 잔해 100 ·
            아치 18(광장 둘레 8 + 외곽 10) · 룬 석비 36 · 쓰러진 기둥 마디(드럼) 64 · 오벨리스크 12 ·
            이끼/사암 바위 군락 52 · 계단식 돌바닥 타일 48(마을 포탈→신전 · 던전 대로) · 마른 관목 54 ·
            빛나는 룬 포인트 30(시안/골드) · 먼지 160 · 몬스터 8
        · 본 패스 드로우콜 22콜(≤24):
            스카이 돔 1 · 지형 원반 1 · 신전 광장(계단·룬 인레이 병합) 1 · 제단 룬 기단 1 ·
            마을 귀환 포탈(기단·링·문 = 3콜) · 고대 던전 진입 포탈(기단·링·문 = 3콜) → 직접 메시 10콜 ·
            InstancedMesh 12콜: 기둥·잔해·아치·석비·먼지·몬스터 + v181 드럼·오벨리스크·바위·타일·관목·룬 글로우
          → 22콜 · InstancedMesh 12콜 · 직접 메시 10콜 · 인스턴스 690(저사양 60% 캡)
        · 지형 높이 ruinsHeightAt(x,z) — 신전 광장(r<46m)은 평탄 0, 그 밖은 모래 언덕 ±2.2m,
          r>212m 외곽은 34m 붉은 절벽 능선. D.Zones.heightAt 은 고대 유적 활성 중 ruinsHeightAt 을 반환.
        · 경계: 반경 219m · 마을 충돌(pushOutSolid) 무시 · 구역 안에서는 W.wildUiPaused=true(마을 몹 정지)
        · 포탈 2개:
            마을 귀환 포탈 (0, 52.5) · ctxR 4.6 · [마을로 귀환] → leaveRuins (마을 좌표·안개 100% 복구)
            고대 던전 진입 포탈 (0, -58) · ctxR 4.6 · [고대 던전 입장] → D.app.enterDungeon() (없으면 W.enterDungeon)
        · WorldHub(#v153WorldModal) · 월드 맵(#worldMapModal) 카드 주입(data-v174-ruins="ruins") + 즉시 워프
        · 진입 배너 #v174rBanner (황혼 골드) 2.6초 · pointer-events none · 가로모드 대응
   ■ 2) 서리 설원 / 고대 유적 야생 몬스터 (≤8마리/구역 · 1콜 InstancedMesh)
        · 서리 설원 6마리: 설원 예티(blob/yeti)×4 · 큰 설원 예티(big/yeti)×2
        · 고대 유적 8마리: 꼬마 골렘(flying/goleling)×4 · 해골 오크(big/orc_skull)×2 · 오크 전사(big/orc)×2
        · 기존 마을 몹(W.wildV93.pool)과 완전 분리 — 마을은 wildUiPaused 로 정지, 구역 몹은 자체 배회 AI
        · 로우폴리 합성 지오메트리(몸통·머리·뿔·발·팔 ≈150삼각형) 버텍스 컬러 × 인스턴스 컬러(종족 색)
        · 각 몹 = QuestTame 이 읽는 필드(src·ko·hp·maxHp·active·dying·x·z) + _v173Tamed
          → D.QuestTame.canTame(mob) · offerSnack(mob, snackId) · tryTame(mob, {snackId}) 그대로 동작
        · 포획 가능 몹 5m 안 → 컨텍스트 [테이밍 시도 · 종명] + E 키 → 선호 간식으로 tryTame
        · QuestTame.updateTameBadge 래핑 — 배지 계산 중에만 구역 몹을 pool 에 잠깐 넣었다 빼서
          머리 위 골드 림 배지(#qtTameBadge)가 구역 몹에도 뜬다 (영구 등록 0).
   ■ 3) QuestTame q7 탐험·처치 연동
        · enterZone('snow'|'ruins') 성공 시 QuestTame.notify('explore', 1, { zone }) 호출 (force)
        · 프레임 중 q7 이 현재 퀘스트이고 explore < 1 이면 90프레임 간격으로 다시 notify
        · defeatMob(mob|idx) → dying 처리 + QuestTame.notify('wildKill', 1, { src }) (같은 종 3회 처치 조건)
   ■ 4) 공개 API — window.D.ZonesRuins (= CPL.ZonesRuins · CPL.V174ZonesRuins · window.V174ZonesRuins)
        version · name · RUINS · PALETTE · planRuins · heightAt · ruinsHeightAt
        buildRuinsZone · ruinsStats · snowMobsStats · zoneMobs · ruinsMobs · snowMobs
        canTameNearest · tryTameNearest · defeatMob · notifyExplore
        portalInfoRuins · enterRuins · leaveRuins · hubCardHTML · worldMapCardHTML
        install · installCss · state
   ※ index.html 한 줄 : <script src="js/petland-v174-zones-ruins.js?v=185"></script> (petland-v173-quest-tame.js 뒤)
   ════════════════════════════════════════════════════════════════════════════ */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var W = D.W || (D.W = {});
var VERSION = 174;
var NAME = 'ZonesRuins';
var Z = D.Zones || null;
if (!Z || typeof Z.getZone !== 'function') return;
if (D.ZonesRuins && D.ZonesRuins.version === VERSION) return;

var THREE = root.THREE || null;
var doc = root.document || null;
var TAU = Math.PI * 2;
var CSS_ID = 'v174RuinsCss';
var BANNER_ID = 'v174rBanner';
var RUINS_ATTR = 'data-v174-ruins';

/* v173 원본 참조 (래핑 전) */
var ORIG = {
  enterZone: Z.enterZone, leaveZone: Z.leaveZone, currentZone: Z.currentZone,
  portalInfo: Z.portalInfo, isActive: Z.isActive, heightAt: Z.heightAt
};
var snowHeightAt = Z.heightAt;   /* v173 설원 heightAt — 래핑 전 원본 유지 */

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

/* ================================================================ 1) 고대 유적 상수 · 팔레트 */
var RUINS = {
  id: 'ruins', R: 220, PLAY_R: 219.0, OUT_R: 250,
  PLAZA_R: 34, FLAT_R: 46,
  SPAWN: { x: 0, z: 46, facing: Math.PI },
  PORTAL: { x: 0, z: 52.5, ctxR: 4.6, ko: '마을로 귀환' },
  DUNGEON: { x: 0, z: -58, ctxR: 4.6, ko: '고대 던전 입장' },
  SEED: 0x173A0C1E,
  /* v181(44695): 298 → 690 인스턴스 — 열주·드럼·오벨리스크·바위·타일·관목·룬 글로우로 빈 바닥 제거 */
  NOMINAL: { pillars: 108, rubble: 100, arches: 18, runes: 36, dust: 160, drums: 64, obelisks: 12, rocks: 52, tiles: 48, shrubs: 54, glow: 30 }
};
var RUINS_PALETTE = {
  skyTop: 0x3a2350, skyMid: 0xc97a3a, skyBot: 0xffd9a0,
  /* v181(44695): 0.0062 → 0.0024 (61% 감소) — 100m 32%→5.6% · 200m 79%→20.6% 로 근·중거리 쨍하게 */
  fog: 0xe8b978, fogDensity: 0.0024,
  sun: 0xffc27a, sunInt: 1.25, sunAz: 2.4, sunElev: 0.38,
  hemiSky: 0xffd9a8, hemiGnd: 0xa47a4a, hemiInt: 0.55,
  amb: 0xffe4c0, ambInt: 0.06, exposure: 1.02
};

/* v173 구역 레지스트리의 ruins 항목을 playable 로 승격 (기존 planned → ready) */
var ZONE_OBJ = Z.getZone('ruins');
if (ZONE_OBJ) {
  ZONE_OBJ.status = 'ready';
  ZONE_OBJ.playable = true;
  ZONE_OBJ.accent = '#D9A24A';
  ZONE_OBJ.badge = '신규 대형 구역';
  ZONE_OBJ.desc = 'r=220m · Lv.8~12 · 신규 대형 구역';
  ZONE_OBJ.palette = RUINS_PALETTE;
  ZONE_OBJ.spawn = RUINS.SPAWN;
  ZONE_OBJ.portal = { x: RUINS.PORTAL.x, z: RUINS.PORTAL.z, ctxR: RUINS.PORTAL.ctxR, ko: RUINS.PORTAL.ko };
  ZONE_OBJ.dungeon = { x: RUINS.DUNGEON.x, z: RUINS.DUNGEON.z, ctxR: RUINS.DUNGEON.ctxR, ko: RUINS.DUNGEON.ko };
}

/* 지형 높이 함수 — 광장(r<46m) 평탄 0 · 모래 언덕 ±2.2m · r>212m 외곽 34m 절벽 능선 */
function ruinsHeightAt(x, z) {
  x = +x || 0; z = +z || 0;
  var r = Math.sqrt(x * x + z * z);
  var h = 0;
  var shore = smoothstep(RUINS.FLAT_R, RUINS.FLAT_R + 26, r);
  if (shore > 0) {
    var dune = Math.sin(x * 0.031 + 0.8) * Math.cos(z * 0.027 - 1.1) * 1.15 + Math.sin((x - z) * 0.015) * 0.7 + Math.sin(x * 0.012 + z * 0.010) * 0.5;
    h += dune * shore;
  }
  if (r > 212) { var u = clamp((r - 212) / 38, 0, 1); h += u * u * 34; }
  return h;
}

/* ================================================================ 2) 고대 유적 배치 계획 (순수 · 결정적) */
function planRuins(opts) {
  opts = opts || {};
  var low = !!opts.low;
  var rnd = mulberry32(opts.seed != null ? opts.seed : RUINS.SEED);
  function n(v) { return low ? Math.max(1, Math.round(v * 0.6)) : v; }
  function blocked(x, z, pad) {
    pad = pad || 0;
    var r = Math.hypot(x, z);
    if (r < RUINS.PLAZA_R + 5 + pad) return true;                                    /* 신전 광장 + 계단 둘레 */
    if (Math.hypot(x - RUINS.PORTAL.x, z - RUINS.PORTAL.z) < 9.5 + pad) return true;  /* 마을 귀환 포탈 광장 */
    if (Math.hypot(x - RUINS.DUNGEON.x, z - RUINS.DUNGEON.z) < 10.5 + pad) return true; /* 던전 포탈 광장 */
    if (Math.abs(x) < 6.5 && z > 30 && z < 62) return true;                          /* 입구 길 */
    if (Math.abs(x) < 6.5 && z > -64 && z < -40) return true;                        /* 던전 통로 */
    if (r > RUINS.R - 8) return true;                                                 /* 경계 밖 */
    return false;
  }
  var out = { pillars: [], rubble: [], arches: [], runes: [], dust: [], colonnade: [], drums: [], obelisks: [], rocks: [], tiles: [], shrubs: [], glow: [] };

  /* ---- 광장 열주 (반지름 43m) — v181: 16 → 24기로 밀도 강화 ---- */
  var CO = low ? 16 : 24;
  for (var c = 0; c < CO; c++) {
    var ca = c / CO * TAU + 0.12;
    var cx = Math.cos(ca) * 43, cz = Math.sin(ca) * 43;
    if (Math.abs(cx) < 8.5) continue;   /* 남북 통로 비움 */
    if (Math.hypot(cx - RUINS.PORTAL.x, cz - RUINS.PORTAL.z) < 10) continue;
    if (Math.hypot(cx - RUINS.DUNGEON.x, cz - RUINS.DUNGEON.z) < 11) continue;
    out.colonnade.push({ x: +cx.toFixed(2), z: +cz.toFixed(1) });
    out.pillars.push({
      x: +cx.toFixed(2), z: +cz.toFixed(2), y: +ruinsHeightAt(cx, cz).toFixed(2),
      s: +(1.45 + rnd() * 0.4).toFixed(3), h: +(5.4 + rnd() * 2.6).toFixed(3),
      ry: +(rnd() * TAU).toFixed(3), tilt: +((rnd() - 0.5) * 0.1).toFixed(3), col: c % 4
    });
  }

  /* ---- v181: 외곽 방사형 "무너진 신전 열주" 클러스터 6곳 — 두 줄 열주(안쪽 온전 2기 + 바깥 부러진 기둥) ---- */
  var CLUSTERS = low ? 4 : 6;
  for (var cl = 0; cl < CLUSTERS; cl++) {
    var cla = cl / CLUSTERS * TAU + 0.62;
    var clr = 78 + (cl % 3) * 26;
    var ccx = Math.cos(cla) * clr, ccz = Math.sin(cla) * clr;
    var tang = cla + Math.PI / 2, tx = Math.cos(tang), tz = Math.sin(tang);
    var nx = Math.cos(cla), nz = Math.sin(cla);
    for (var row = -1; row <= 1; row += 2) {
      for (var ci = 0; ci < 4; ci++) {
        var off = (ci - 1.5) * 6.4;
        var px = ccx + tx * off + nx * row * 3.4, pz = ccz + tz * off + nz * row * 3.4;
        if (blocked(px, pz, 2.2)) continue;
        var intact = (row < 0 && ci % 2 === 0) || (row > 0 && rnd() < 0.18);
        out.pillars.push({
          x: +px.toFixed(2), z: +pz.toFixed(2), y: +ruinsHeightAt(px, pz).toFixed(2),
          s: +(1.35 + rnd() * 0.35).toFixed(3), h: +(intact ? (5.2 + rnd() * 2.8) : (1.5 + rnd() * 2.4)).toFixed(3),
          ry: +(tang + (rnd() - 0.5) * 0.14).toFixed(3), tilt: +((rnd() - 0.5) * 0.16).toFixed(3), col: out.pillars.length % 4
        });
      }
    }
  }

  var targetP = n(RUINS.NOMINAL.pillars);
  var guard = 0;
  while (out.pillars.length < targetP && guard++ < 1800) {
    var a = rnd() * TAU, r = 52 + rnd() * 154;
    var x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z, 2.2)) continue;
    var broken = rnd() < 0.45;
    out.pillars.push({
      x: +x.toFixed(2), z: +z.toFixed(2), y: +ruinsHeightAt(x, z).toFixed(2),
      s: +(1.25 + rnd() * 0.65).toFixed(3), h: +(broken ? (1.6 + rnd() * 2.2) : (4.6 + rnd() * 3.2)).toFixed(3),
      ry: +(rnd() * TAU).toFixed(3), tilt: +((rnd() - 0.5) * 0.22).toFixed(3), col: (out.pillars.length) % 4
    });
  }

  /* ---- 기둥 잔해(파편) 100개 — 기둥 곁 ---- */
  var RB = n(RUINS.NOMINAL.rubble);
  var guard2 = 0;
  while (out.rubble.length < RB && guard2++ < 1800) {
    var base = out.pillars[(out.rubble.length * 7 + guard2) % out.pillars.length];
    if (!base) break;
    var ra = rnd() * TAU, rd = 1.4 + rnd() * 4.6;
    var rx = base.x + Math.cos(ra) * rd, rz = base.z + Math.sin(ra) * rd;
    if (Math.hypot(rx, rz) < RUINS.PLAZA_R + 3 || Math.hypot(rx, rz) > RUINS.R - 8) continue;
    if (Math.hypot(rx - RUINS.PORTAL.x, rz - RUINS.PORTAL.z) < 7 || Math.hypot(rx - RUINS.DUNGEON.x, rz - RUINS.DUNGEON.z) < 8) continue;
    out.rubble.push({
      x: +rx.toFixed(2), z: +rz.toFixed(2), y: +ruinsHeightAt(rx, rz).toFixed(2),
      s: +(0.45 + rnd() * 0.95).toFixed(3), ry: +(rnd() * TAU).toFixed(3), rx: +(rnd() * TAU).toFixed(3), rz: +(rnd() * TAU).toFixed(3), col: out.rubble.length % 3
    });
  }

  /* ---- v181: 쓰러진 기둥 마디(원주 토막) 64개 — 기둥 곁에 누운 드럼 ---- */
  var DR = n(RUINS.NOMINAL.drums);
  var guard4 = 0;
  while (out.drums.length < DR && guard4++ < 2200) {
    var db = out.pillars[(out.drums.length * 5 + guard4) % out.pillars.length];
    if (!db) break;
    var da = rnd() * TAU, dd = 1.9 + rnd() * 5.2;
    var dx = db.x + Math.cos(da) * dd, dz = db.z + Math.sin(da) * dd;
    if (blocked(dx, dz, 0.5)) continue;
    out.drums.push({
      x: +dx.toFixed(2), z: +dz.toFixed(2), y: +ruinsHeightAt(dx, dz).toFixed(2),
      s: +(0.85 + rnd() * 0.75).toFixed(3), ry: +(rnd() * TAU).toFixed(3), rx: +((rnd() - 0.5) * 0.22).toFixed(3), rz: +((rnd() - 0.5) * 0.22).toFixed(3), col: out.drums.length % 3
    });
  }

  /* ---- 고대 아치 게이트 18기 — v181: 광장 둘레 8기(r=52) + 외곽 방사형 10기 ---- */
  var AR = n(RUINS.NOMINAL.arches);
  for (var i = 0; i < AR; i++) {
    var aa, ax, az;
    if (i < 8) {
      aa = i / 8 * TAU + 0.38;
      ax = Math.cos(aa) * 52; az = Math.sin(aa) * 52;
    } else {
      var outer = Math.max(1, AR - 8);
      aa = (i - 8) / outer * TAU + 0.38 + rnd() * 0.14;
      var arr = 78 + ((i - 8) % 4) * 26 + rnd() * 10;
      ax = Math.cos(aa) * arr; az = Math.sin(aa) * arr;
    }
    if (blocked(ax, az, 5)) continue;
    out.arches.push({
      x: +ax.toFixed(2), z: +az.toFixed(2), y: +ruinsHeightAt(ax, az).toFixed(2),
      sx: +(3.8 + rnd() * 2.2).toFixed(2), sy: +(3.2 + rnd() * 1.9).toFixed(2), sz: +(2.4 + rnd() * 1.2).toFixed(2),
      ry: +(aa + Math.PI / 2 + (rnd() - 0.5) * 0.6).toFixed(3)
    });
  }

  /* ---- v181: 오벨리스크 12기 — 신전 대로 양쪽 6기 + 외곽 8방향 랜드마크 6기 ---- */
  var OB = n(RUINS.NOMINAL.obelisks);
  var obSpots = [
    { x: -8.6, z: 40.5 }, { x: 8.6, z: 40.5 }, { x: -8.6, z: 46.5 }, { x: 8.6, z: 46.5 },
    { x: -8.6, z: -40.5 }, { x: 8.6, z: -40.5 },
    { x: 95.4, z: 19.4 }, { x: -95.4, z: -19.4 }, { x: 19.4, z: -128.0 }, { x: -19.4, z: 128.0 },
    { x: 128.0, z: 19.4 }, { x: -128.0, z: -19.4 }
  ];
  for (var ob = 0; ob < OB && ob < obSpots.length; ob++) {
    var osx = obSpots[ob].x, osz = obSpots[ob].z;
    if (Math.hypot(osx, osz) > RUINS.R - 12) continue;
    out.obelisks.push({
      x: +osx.toFixed(2), z: +osz.toFixed(2), y: +ruinsHeightAt(osx, osz).toFixed(2),
      s: +(1.05 + rnd() * 0.3).toFixed(3), h: +(7.2 + rnd() * 2.2).toFixed(3),
      ry: +(Math.atan2(-osx, -osz) + (rnd() - 0.5) * 0.1).toFixed(3), col: ob % 2
    });
  }

  /* ---- 룬 석비 36기 — 광장 둘레 16 + 필드 20 ---- */
  var RING = low ? 10 : 16;
  for (var k = 0; k < RING; k++) {
    var ka = k / RING * TAU + 0.26;
    var kx = Math.cos(ka) * 37.4, kz = Math.sin(ka) * 37.4;
    if (Math.abs(kx) < 8) continue;
    out.runes.push({ x: +kx.toFixed(2), z: +kz.toFixed(2), y: 0, s: +(0.95 + rnd() * 0.25).toFixed(3), h: +(2.4 + rnd() * 0.8).toFixed(3), ry: +(ka + Math.PI).toFixed(3), col: k % 2 });
  }
  var fieldR = n(20);
  var guard3 = 0;
  while (out.runes.length < RING + fieldR && guard3++ < 900) {
    var fa = rnd() * TAU, fr = 56 + rnd() * 138;
    var fx = Math.cos(fa) * fr, fz = Math.sin(fa) * fr;
    if (blocked(fx, fz, 1.6)) continue;
    out.runes.push({ x: +fx.toFixed(2), z: +fz.toFixed(2), y: +ruinsHeightAt(fx, fz).toFixed(2), s: +(0.8 + rnd() * 0.4).toFixed(3), h: +(1.9 + rnd() * 1.4).toFixed(3), ry: +(rnd() * TAU).toFixed(3), col: out.runes.length % 2 });
  }

  /* ---- v181: 이끼/사암 바위 군락 52개 — 광장 바깥에서 외곽까지 ---- */
  var RK = n(RUINS.NOMINAL.rocks);
  var guard5 = 0;
  while (out.rocks.length < RK && guard5++ < 1800) {
    var rka = rnd() * TAU, rkr = 46 + rnd() * 154;
    var rkx = Math.cos(rka) * rkr, rkz = Math.sin(rka) * rkr;
    if (blocked(rkx, rkz, 1.2)) continue;
    out.rocks.push({
      x: +rkx.toFixed(2), z: +rkz.toFixed(2), y: +ruinsHeightAt(rkx, rkz).toFixed(2),
      s: +(0.9 + rnd() * 1.9).toFixed(3), ry: +(rnd() * TAU).toFixed(3), col: out.rocks.length % 3
    });
  }

  /* ---- v181: 계단식 돌바닥 타일 48장 — 마을 포탈 → 신전 대로(21) · 던전 대로(27) ---- */
  var TL = n(RUINS.NOMINAL.tiles);
  var tileRow = 0, tcol;
  for (var tz1 = 40.5; tz1 <= 49.6 && out.tiles.length < TL; tz1 += 1.5, tileRow++) {
    for (tcol = -1; tcol <= 1 && out.tiles.length < TL; tcol++) {
      var tgx = tcol * 4.3, tgz = tz1;
      out.tiles.push({ x: +tgx.toFixed(2), z: +tgz.toFixed(2), y: +ruinsHeightAt(tgx, tgz).toFixed(2), s: 1, ry: +(((tileRow + tcol) % 2) * (Math.PI / 2)).toFixed(3), col: (tileRow + tcol + 3) % 3 });
    }
  }
  for (var tz2 = -40.5; tz2 >= -53.1 && out.tiles.length < TL; tz2 -= 1.5, tileRow++) {
    for (tcol = -1; tcol <= 1 && out.tiles.length < TL; tcol++) {
      var tgx2 = tcol * 4.3, tgz2 = tz2;
      out.tiles.push({ x: +tgx2.toFixed(2), z: +tgz2.toFixed(2), y: +ruinsHeightAt(tgx2, tgz2).toFixed(2), s: 1, ry: +(((tileRow + tcol) % 2) * (Math.PI / 2)).toFixed(3), col: (tileRow + tcol + 3) % 3 });
    }
  }

  /* ---- v181: 마른 관목·사막 풀 54포기 ---- */
  var SH = n(RUINS.NOMINAL.shrubs);
  var guard6 = 0;
  while (out.shrubs.length < SH && guard6++ < 1800) {
    var sha = rnd() * TAU, shr = 46 + rnd() * 156;
    var shx = Math.cos(sha) * shr, shz = Math.sin(sha) * shr;
    if (blocked(shx, shz, 0.4)) continue;
    out.shrubs.push({
      x: +shx.toFixed(2), z: +shz.toFixed(2), y: +ruinsHeightAt(shx, shz).toFixed(2),
      s: +(0.8 + rnd() * 1.25).toFixed(3), ry: +(rnd() * TAU).toFixed(3), col: out.shrubs.length % 3
    });
  }

  /* ---- v181: 빛나는 룬 포인트(시안/골드) 30개 — 광장 룬 링 8 + 오벨리스크 꼭대기 6 + 석비 꼭대기 16 ---- */
  var GL = n(RUINS.NOMINAL.glow);
  for (var gi = 0; gi < 8 && out.glow.length < GL; gi++) {
    var ga = gi / 8 * TAU + 0.39, gr = 24.2;
    out.glow.push({ x: +(Math.cos(ga) * gr).toFixed(2), z: +(Math.sin(ga) * gr).toFixed(2), y: 1.38, s: +(0.95 + (gi % 2) * 0.25).toFixed(2), ry: +(gi * 0.7).toFixed(3), col: gi % 2 });
  }
  for (var go = 0; go < out.obelisks.length && out.glow.length < GL && go < 6; go++) {
    var ob0 = out.obelisks[go];
    out.glow.push({ x: ob0.x, z: ob0.z, y: +(ob0.y + ob0.h + 0.34).toFixed(2), s: +(1.25 + (go % 2) * 0.25).toFixed(2), ry: +(go * 1.1).toFixed(3), col: 1 });
  }
  for (var gr2 = out.runes.length - 1; gr2 >= 0 && out.glow.length < GL; gr2--) {
    var rn = out.runes[gr2];
    out.glow.push({ x: rn.x, z: rn.z, y: +(rn.y + rn.h + 0.42).toFixed(2), s: +(0.85 + (out.glow.length % 3) * 0.14).toFixed(2), ry: +(out.glow.length * 0.9).toFixed(3), col: out.glow.length % 2 });
  }

  out.counts = {
    pillars: out.pillars.length, colonnade: out.colonnade.length, rubble: out.rubble.length,
    arches: out.arches.length, runes: out.runes.length, dust: low ? 96 : RUINS.NOMINAL.dust,
    drums: out.drums.length, obelisks: out.obelisks.length, rocks: out.rocks.length,
    tiles: out.tiles.length, shrubs: out.shrubs.length, glow: out.glow.length
  };
  return out;
}

/* ================================================================ 3) 상태 */
var activeRuins = false;
var savedRuins = null;
var builtRuins = null;
var mobs = { snow: null, ruins: null };
var bannerTimer = null;
var HOOKED = { update: false, canWalk: false, push: false, find: false, ctx: false, labels: false, zoneInfo: false, fast: false, mini: false, hubEnter: false, cards: false, wmOpen: false, events: false, wildPause: false, toast: false, exitDg: false, tameBadge: false, zoneHooks: false, install: false };
var state = { enters: 0, leaves: 0, builds: 0, frames: 0, errors: 0, hookErrors: 0, lastError: '', lastEnterAt: 0, lastLeaveAt: 0, banners: 0, css: false, exploreNotifies: 0, tames: 0, kills: 0 };

function now() { return (typeof Date !== 'undefined' && Date.now) ? Date.now() : 0; }
function toast(msg, tone) { try { if (D.UI && typeof D.UI.toast === 'function') D.UI.toast(msg, tone || 'good'); } catch (e) {} }
function questTame() { try { return D.QuestTame || root.QuestTame || null; } catch (e) { return null; } }

/* ================================================================ 4) DOM — CSS · 배너 */
function installCss() {
  if (!doc || !doc.createElement) return false;
  try {
    if (doc.getElementById(CSS_ID)) { state.css = true; return true; }
    var st = doc.createElement('style');
    st.id = CSS_ID;
    st.textContent = [
      '#v174rBanner{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 66px);transform:translate(-50%,-10px);opacity:0;pointer-events:none;z-index:57;transition:opacity .45s ease,transform .45s ease;max-width:92vw;}',
      '#v174rBanner.on{opacity:1;transform:translate(-50%,0);}',
      '#v174rBanner .v174r-ban-in{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 30px 9px;background:linear-gradient(180deg,rgba(46,28,18,.96),rgba(24,14,10,.96));border-top:1px solid rgba(240,196,110,.95);border-bottom:1px solid rgba(240,196,110,.5);border-radius:4px;box-shadow:0 10px 26px rgba(0,0,0,.45),inset 0 0 0 1px rgba(240,196,110,.14);}',
      '#v174rBanner .v174r-ban-kicker{font-size:10px;font-weight:700;letter-spacing:.26em;color:#f0c46e;line-height:1.2;white-space:nowrap;}',
      '#v174rBanner .v174r-ban-name{font-size:18px;font-weight:800;letter-spacing:.06em;color:#fff3dc;line-height:1.25;text-shadow:0 1px 6px rgba(0,0,0,.5);}',
      '#v174rBanner .v174r-ban-sub{font-size:10.5px;font-weight:600;letter-spacing:.08em;color:#e6c9a0;line-height:1.2;white-space:nowrap;}',
      '#v174rBanner .v174r-ban-name:before,#v174rBanner .v174r-ban-name:after{content:"";display:inline-block;width:18px;height:1px;background:linear-gradient(90deg,rgba(240,196,110,0),rgba(240,196,110,.9));vertical-align:middle;margin:0 8px;}',
      '#v174rBanner .v174r-ban-name:after{transform:scaleX(-1);}',
      '@media (max-height:560px){#v174rBanner{top:calc(env(safe-area-inset-top,0px) + 38px);}#v174rBanner .v174r-ban-in{padding:5px 22px 6px;}#v174rBanner .v174r-ban-name{font-size:15px;}#v174rBanner .v174r-ban-sub{display:none;}}',
      '.v174r-new{display:inline-block;font-style:normal;font-size:9px;font-weight:800;letter-spacing:.06em;color:#2a1a08;background:#f0c46e;border-radius:4px;padding:0 4px;margin-left:4px;vertical-align:middle;line-height:1.5;}'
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
    el = doc.createElement('div'); el.id = BANNER_ID; el.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(el); return el;
  } catch (e) { return null; }
}
function showBanner(z) {
  if (!z) return false;
  if (!state.css) installCss();
  var el = ensureBanner();
  if (!el) return false;
  try {
    el.innerHTML = '<div class="v174r-ban-in"><span class="v174r-ban-kicker">NEW ZONE · Lv.' + z.lv[0] + '–' + z.lv[1] + '</span><b class="v174r-ban-name">' + escHtml(z.ko) + '</b><span class="v174r-ban-sub">' + escHtml(z.en) + ' · r=' + z.r + 'm</span></div>';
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

/* ================================================================ 5) WorldHub · 월드 맵 카드 (순수 HTML) */
var RUINS_EMBLEM_SVG = '<svg class="v153-wh-emblem" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
  '<defs><linearGradient id="v174r-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2350"/><stop offset=".55" stop-color="#c97a3a"/><stop offset="1" stop-color="#ffd9a0"/></linearGradient>' +
  '<linearGradient id="v174r-gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6c188"/><stop offset="1" stop-color="#a97b4a"/></linearGradient></defs>' +
  '<rect width="160" height="100" fill="url(#v174r-sky)"/>' +
  '<circle cx="112" cy="56" r="19" fill="#ffe4a6" opacity=".92"/><circle cx="112" cy="56" r="27" fill="#ffcf7a" opacity=".22"/>' +
  '<path d="M0 70 Q36 62 72 68 T160 64 V100 H0 Z" fill="url(#v174r-gnd)"/>' +
  '<g fill="#8a6238"><rect x="22" y="44" width="9" height="34"/><rect x="20" y="41" width="13" height="4"/><rect x="40" y="54" width="8" height="24"/><rect x="130" y="48" width="9" height="30"/><rect x="128" y="45" width="13" height="4"/></g>' +
  '<g fill="#6f8a4a" opacity=".85"><rect x="22" y="70" width="9" height="5"/><rect x="130" y="72" width="9" height="4"/></g>' +
  '<path d="M62 82 L62 60 Q80 40 98 60 L98 82 L88 82 L88 64 Q80 54 72 64 L72 82 Z" fill="#b8915a"/>' +
  '<g fill="#f0c46e" opacity=".9"><rect x="78" y="74" width="4" height="8"/><circle cx="80" cy="52" r="3"/></g>' +
  '<ellipse cx="42" cy="90" rx="22" ry="4" fill="#8a6238" opacity=".45"/><ellipse cx="118" cy="92" rx="24" ry="4" fill="#8a6238" opacity=".45"/>' +
  '</svg>';

function ruinsHubCardHTML(current) {
  var z = Z.getZone('ruins');
  return '<button type="button" class="v153-wh-card v174r-hubcard' + (current ? ' current' : '') + '" role="listitem"' +
    ' ' + RUINS_ATTR + '="ruins" data-kind="field"' +
    ' style="--v153-c:#D9A24A;--v153-g1:#FFD9A0;--v153-g2:#8A4A22"' +
    (current ? ' aria-current="true"' : '') +
    ' aria-label="' + escHtml(z.ko + ' — ' + z.desc) + '">' +
    '<span class="v153-wh-thumb">' + RUINS_EMBLEM_SVG + '</span>' +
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
function ruinsWorldMapCardHTML(current) {
  var z = Z.getZone('ruins');
  return '<button type="button" class="v63-wm-card v174r-wmcard' + (current ? ' is-here' : '') + '"' +
    ' ' + RUINS_ATTR + '="ruins" style="--pin:#D9A24A"' +
    ' aria-label="' + escHtml(z.ko + ' — r=' + z.r + 'm 신규 대형 구역 워프') + '">' +
    '<img src="assets/artpack/milestones/desert_badge.webp?v=185" alt="" draggable="false">' +
    '<span><b>' + escHtml(z.ko) + '<em class="v174r-new">NEW</em></b><small>r=' + z.r + 'm · 신규 대형 구역 · Lv.' + z.lv[0] + '~' + z.lv[1] + '</small></span>' +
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

/* 단위 기둥(높이 1 · 밑면 y=0) — 기단 + 이끼 띠 + 원기둥 몸통 + 이끼 패치 + 머리 장식 */
function buildPillarGeometry() {
  return mergeGeos([
    { geo: new THREE.BoxGeometry(1.5, 0.12, 1.5), y: 0.06, color: 0xa8865a },
    { geo: new THREE.CylinderGeometry(0.5, 0.55, 0.1, 8), y: 0.17, color: 0x6f8a4a },     /* 이끼 띠 */
    { geo: new THREE.CylinderGeometry(0.4, 0.47, 0.72, 8), y: 0.58, color: 0xd9bb8c },
    { geo: new THREE.BoxGeometry(0.5, 0.14, 0.5), x: 0.18, y: 0.46, color: 0x7c9652 },      /* 이끼 패치 */
    { geo: new THREE.BoxGeometry(0.34, 0.12, 0.34), x: -0.3, y: 0.72, color: 0x6f8a4a },
    { geo: new THREE.CylinderGeometry(0.54, 0.46, 0.08, 8), y: 0.94, color: 0xc7a878 },
    { geo: new THREE.BoxGeometry(1.24, 0.08, 1.24), y: 0.985, color: 0xe0c79a }
  ]);
}

/* 고대 아치 게이트 단위(폭 2.3 · 높이 2.3) — 두 기둥 + 반원 아치 + 이끼 밑동 */
function buildArchGeometry() {
  return mergeGeos([
    { geo: new THREE.BoxGeometry(0.3, 1.12, 0.3), x: -1.0, y: 0.56, color: 0xd2b280 },
    { geo: new THREE.BoxGeometry(0.3, 1.12, 0.3), x: 1.0, y: 0.56, color: 0xd2b280 },
    { geo: new THREE.BoxGeometry(0.36, 0.2, 0.36), x: -1.0, y: 0.1, color: 0x6f8a4a },
    { geo: new THREE.BoxGeometry(0.36, 0.2, 0.36), x: 1.0, y: 0.1, color: 0x6f8a4a },
    { geo: new THREE.TorusGeometry(1.0, 0.17, 6, 16, Math.PI), y: 1.12, color: 0xc9a672 },
    { geo: new THREE.BoxGeometry(0.3, 0.3, 0.36), y: 2.24, color: 0xe6cd9c }               /* 쐐기돌 */
  ]);
}

/* 룬 석비 단위(높이 1) — 사각 밑돌 + 비석 + 발광 룬 띠 */
function buildRuneGeometry() {
  return mergeGeos([
    { geo: new THREE.BoxGeometry(0.72, 0.12, 0.72), y: 0.06, color: 0xa8865a },
    { geo: new THREE.CylinderGeometry(0.24, 0.38, 0.72, 4), y: 0.48, ry: Math.PI / 4, color: 0xd4b282 },
    { geo: new THREE.BoxGeometry(0.44, 0.1, 0.44), y: 0.5, color: 0xffdf8c },
    { geo: new THREE.ConeGeometry(0.24, 0.16, 4), y: 0.92, ry: Math.PI / 4, color: 0xf0d49a }
  ]);
}

/* v181(44695) — 기둥 잔해 단위: 버텍스 컬러를 가진 사암 파편 2조각
   (예전에는 원시 DodecahedronGeometry 를 stoneMat(vertexColors:true) 에 그대로 물려 color 속성이 없었다 —
    #44601 흰 줄기 누락과 같은 유형이라 색 상실을 막기 위해 mergeGeos 로 버텍스 컬러를 채운다) */
function buildRubbleGeometry() {
  return mergeGeos([
    { geo: new THREE.DodecahedronGeometry(0.72, 0), color: 0xffffff },
    { geo: new THREE.OctahedronGeometry(0.3, 0), x: 0.5, y: 0.18, z: 0.26, color: 0xe0e0e0 }
  ]);
}

/* v181(44695) — 쓰러진 기둥 마디(드럼) 단위: 옆으로 누운 원주 토막(축 = 로컬 X) + 이끼 홈 */
function buildDrumGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(0.5, 0.54, 1.12, 10), rz: Math.PI / 2, y: 0.5, color: 0xd9bb8c },
    { geo: new THREE.CylinderGeometry(0.42, 0.42, 1.16, 10), rz: Math.PI / 2, y: 0.5, color: 0xe6cfa6 },
    { geo: new THREE.BoxGeometry(0.2, 0.1, 0.34), x: 0.06, y: 0.9, color: 0x7c9652 },
    { geo: new THREE.BoxGeometry(0.14, 0.08, 0.26), x: -0.34, y: 0.86, color: 0x6f8a4a }
  ]);
}

/* v181(44695) — 오벨리스크 단위(높이 1 · 밑면 y=0): 기단 + 네모뿔 기둥 + 룬 밴드 + 금빛 꼭대기 */
function buildObeliskGeometry() {
  return mergeGeos([
    { geo: new THREE.BoxGeometry(0.72, 0.08, 0.72), y: 0.04, color: 0xa8865a },
    { geo: new THREE.BoxGeometry(0.56, 0.1, 0.56), y: 0.13, color: 0xbf9a66 },
    { geo: new THREE.CylinderGeometry(0.2, 0.34, 0.68, 4), y: 0.52, ry: Math.PI / 4, color: 0xd4b282 },
    { geo: new THREE.BoxGeometry(0.42, 0.07, 0.42), y: 0.58, color: 0xffdf8c },
    { geo: new THREE.BoxGeometry(0.38, 0.06, 0.38), y: 0.8, color: 0x8ff2ff },
    { geo: new THREE.ConeGeometry(0.22, 0.16, 4), y: 0.92, ry: Math.PI / 4, color: 0xf2cf82 }
  ]);
}

/* v181(44695) — 이끼/사암 바위 군락 단위: 큰 바위 1 + 작은 바위 2 + 이끼 덮개 */
function buildRockGeometry() {
  return mergeGeos([
    { geo: new THREE.DodecahedronGeometry(0.62, 0), y: 0.36, color: 0xcbb083 },
    { geo: new THREE.DodecahedronGeometry(0.4, 0), x: 0.62, y: 0.24, z: 0.18, ry: 0.6, color: 0xb99b6f },
    { geo: new THREE.DodecahedronGeometry(0.34, 0), x: -0.5, y: 0.2, z: -0.3, ry: 1.3, color: 0xa98a5e },
    { geo: new THREE.BoxGeometry(0.56, 0.08, 0.46), x: -0.06, y: 0.82, ry: 0.3, color: 0x7c9652 }
  ]);
}

/* v181(44695) — 계단식 돌바닥 타일 단위(1.35m): 아래 단 + 위 단 + 룬 인레이 */
function buildTileGeometry() {
  return mergeGeos([
    { geo: new THREE.BoxGeometry(1.46, 0.1, 1.46), y: 0.05, color: 0xa9855a },
    { geo: new THREE.BoxGeometry(1.2, 0.07, 1.2), y: 0.13, color: 0xd4ae74 },
    { geo: new THREE.BoxGeometry(0.42, 0.03, 0.42), y: 0.175, color: 0xf0d49a }
  ]);
}

/* v181(44695) — 마른 관목·사막 풀 단위: 마른 가지 2 + 관목 뭉치 + 모래빛 풀잎 */
function buildShrubGeometry() {
  return mergeGeos([
    { geo: new THREE.ConeGeometry(0.07, 0.72, 4), x: -0.16, y: 0.36, rz: 0.32, color: 0x9a7b4c },
    { geo: new THREE.ConeGeometry(0.06, 0.58, 4), x: 0.14, y: 0.29, rz: -0.38, color: 0x8f6f44 },
    { geo: new THREE.IcosahedronGeometry(0.33, 0), y: 0.6, color: 0xb39a5e },
    { geo: new THREE.ConeGeometry(0.3, 0.3, 5), y: 0.15, color: 0xb7a45f },
    { geo: new THREE.ConeGeometry(0.2, 0.24, 4), x: 0.3, y: 0.12, z: -0.16, color: 0xa8974f }
  ]);
}

/* 신전 광장 — 원형 광장판 + 3단 계단 + 룬 인레이 토러스 (병합 1콜) */
function buildPlazaGeometry() {
  var parts = [
    { geo: new THREE.CylinderGeometry(38.4, 39.4, 0.34, 48), y: 0.17, color: 0xa9855a },
    { geo: new THREE.CylinderGeometry(36.2, 37.2, 0.3, 48), y: 0.46, color: 0xbf9a66 },
    { geo: new THREE.CircleGeometry(RUINS.PLAZA_R, 56), rx: -Math.PI / 2, y: 0.64, color: 0xd4ae74 }
  ];
  /* 광장 룬 인레이 링 2겹 (납작한 토러스) */
  var ring1 = new THREE.TorusGeometry(30.5, 0.22, 4, 44); ring1.rotateX(Math.PI / 2);
  var ring2 = new THREE.TorusGeometry(18.5, 0.2, 4, 36); ring2.rotateX(Math.PI / 2);
  parts.push({ geo: ring1, y: 0.68, color: 0xf2cf82 });
  parts.push({ geo: ring2, y: 0.68, color: 0xe6b96a });
  /* 8방향 룬 표석 (납작한 원뿔) */
  for (var i = 0; i < 8; i++) {
    var a = i / 8 * TAU + 0.39, r = 24.2;
    parts.push({ geo: new THREE.ConeGeometry(0.9, 0.36, 4), x: Math.cos(a) * r, y: 0.8, z: Math.sin(a) * r, ry: a, color: 0xffdf8c });
  }
  return mergeGeos(parts);
}

/* 제단 룬 기단 — 3층 원형 단 + 중앙 제단 + 룬 발광판 (병합 1콜) */
function buildAltarGeometry() {
  var ring = new THREE.TorusGeometry(2.6, 0.18, 4, 36); ring.rotateX(Math.PI / 2);
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(6.4, 6.8, 0.5, 28), y: 0.25, color: 0xb48f5e },
    { geo: new THREE.CylinderGeometry(4.8, 5.2, 0.5, 24), y: 0.75, color: 0xc7a46f },
    { geo: new THREE.CylinderGeometry(3.2, 3.5, 0.5, 20), y: 1.25, color: 0xd9b780 },
    { geo: ring, y: 1.53, color: 0xffe08a },
    { geo: new THREE.BoxGeometry(1.9, 0.9, 1.9), y: 1.95, color: 0xb08a5a },
    { geo: new THREE.BoxGeometry(2.1, 0.14, 2.1), y: 2.44, color: 0xf2cf82 },
    { geo: new THREE.OctahedronGeometry(0.45, 0), y: 3.0, color: 0xfff0b8 },
    { geo: new THREE.BoxGeometry(0.5, 1.3, 0.5), x: -2.2, y: 2.2, color: 0xc7a46f },
    { geo: new THREE.BoxGeometry(0.5, 1.3, 0.5), x: 2.2, y: 2.2, color: 0xc7a46f },
    { geo: new THREE.BoxGeometry(0.5, 1.3, 0.5), z: -2.2, y: 2.2, color: 0xc7a46f },
    { geo: new THREE.BoxGeometry(0.5, 1.3, 0.5), z: 2.2, y: 2.2, color: 0xc7a46f }
  ]);
}

/* 포탈 기단 — 마을 귀환(골드) · 고대 던전(보라) 공용 구조 */
function buildPortalBaseGeometry(theme) {
  var stone = theme === 'dungeon' ? 0x8f7a96 : 0xb18a5a;
  var stone2 = theme === 'dungeon' ? 0xb7a3c4 : 0xd9bb8c;
  var glow = theme === 'dungeon' ? 0xd9b8ff : 0xffe08a;
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(3.3, 3.7, 0.42, 12), y: 0.21, color: stone },
    { geo: new THREE.CylinderGeometry(2.5, 2.6, 0.14, 12), y: 0.48, color: stone2 },
    { geo: new THREE.BoxGeometry(0.8, 3.8, 0.8), x: -3.25, y: 2.1, color: stone2 },
    { geo: new THREE.BoxGeometry(0.8, 3.8, 0.8), x: 3.25, y: 2.1, color: stone2 },
    { geo: new THREE.ConeGeometry(0.62, 1.4, 5), x: -3.25, y: 4.7, color: glow },
    { geo: new THREE.ConeGeometry(0.62, 1.4, 5), x: 3.25, y: 4.7, color: glow }
  ]);
}

/* 포탈 링(토러스) + 문(원판) */
function buildPortalRing(theme) {
  if (theme === 'dungeon') {
    return new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.24, 8, 30), new THREE.MeshStandardMaterial({ color: 0xd9b8ff, emissive: 0x8a5cff, emissiveIntensity: 0.95, roughness: 0.25, metalness: 0.2 }));
  }
  return new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.24, 8, 30), new THREE.MeshStandardMaterial({ color: 0xffe4a8, emissive: 0xf0a840, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.2 }));
}
function buildPortalDisc(theme) {
  return new THREE.Mesh(new THREE.CircleGeometry(2.52, 30), new THREE.MeshBasicMaterial({ color: theme === 'dungeon' ? 0xc9a6ff : 0xffe2a2, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
}

/* 지형 원반(높이 함수) — v173 buildTerrainGeometry 일반화 */
function buildTerrainGeometry(rings, segs, rOut, heightFn) {
  var pos = [0, heightFn(0, 0), 0], uv = [0.5, 0.5], idx = [];
  for (var i = 1; i <= rings; i++) {
    var t = i / rings, r = rOut * Math.pow(t, 1.55);
    for (var j = 0; j < segs; j++) {
      var a = j / segs * TAU;
      var x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, heightFn(x, z), z);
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

function stoneMat() {
  return new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.04, flatShading: true, emissive: 0x2a1606, emissiveIntensity: 0.2, envMapIntensity: 0.45 });
}

/* ================================================================ 7) 야생 몬스터 정의 · 계획 (순수) */
var MOB_DEFS = {
  'blob/yeti':       { ko: '설원 예티',    hp: 64,  size: 1.05, color: 0xe6f4ff, spd: 0.95 },
  'big/yeti':        { ko: '큰 설원 예티', hp: 120, size: 1.42, color: 0xa9d6f5, spd: 0.78 },
  'flying/goleling': { ko: '꼬마 골렘',    hp: 84,  size: 1.0,  color: 0xe0c187, spd: 1.12 },
  'big/orc_skull':   { ko: '해골 오크',    hp: 108, size: 1.28, color: 0xd8cdb2, spd: 0.95 },
  'big/orc':         { ko: '오크 전사',    hp: 128, size: 1.36, color: 0xa8b970, spd: 0.85 }
};
var MOB_ROSTER = {
  snow:  ['blob/yeti', 'blob/yeti', 'blob/yeti', 'blob/yeti', 'big/yeti', 'big/yeti'],
  ruins: ['flying/goleling', 'flying/goleling', 'flying/goleling', 'flying/goleling', 'big/orc_skull', 'big/orc_skull', 'big/orc', 'big/orc']
};
var MOB_SEED = { snow: 0x1745A0D1, ruins: 0x174B0E55 };

function planMobs(zone, opts) {
  opts = opts || {};
  var low = !!opts.low;
  var roster = MOB_ROSTER[zone] || [];
  var target = low ? Math.min(roster.length, 5) : Math.min(roster.length, 8);
  var rnd = mulberry32(opts.seed != null ? opts.seed : (MOB_SEED[zone] || 1));
  function blocked(x, z) {
    var r = Math.hypot(x, z);
    if (r > RUINS.R - 14) return true;
    if (zone === 'snow') {
      if (r < 48) return true;                                                /* 얼음 호수 + 둑 */
      if (Math.hypot(x, z - 52.5) < 11) return true;                          /* 포탈 광장 */
      if (Math.abs(x) < 7 && z > 29 && z < 63) return true;                   /* 입구 길 */
    } else {
      if (r < 48) return true;                                                /* 신전 광장 + 열주 */
      if (Math.hypot(x, z - RUINS.PORTAL.z) < 11) return true;
      if (Math.hypot(x, z - RUINS.DUNGEON.z) < 12) return true;
      if (Math.abs(x) < 7 && z > 29 && z < 63) return true;
      if (Math.abs(x) < 7 && z < -39 && z > -65) return true;
    }
    return false;
  }
  var out = [], tries = 0;
  while (out.length < target && tries++ < 500) {
    var wantIdx = out.length;
    var src = roster[wantIdx % roster.length];
    if (low) { /* 저사양: 종족 비율 유지 — 앞쪽부터 3/4/1/1 비율로 자른다 */ src = roster[wantIdx]; }
    var def = MOB_DEFS[src] || { ko: '야생 몬스터', hp: 60, size: 1, color: 0xdddddd, spd: 1 };
    var a = rnd() * TAU, r = 54 + rnd() * 140;
    var x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z)) continue;
    var tooClose = false;
    for (var i = 0; i < out.length; i++) if (Math.hypot(out[i].x - x, out[i].z - z) < 11) { tooClose = true; break; }
    if (tooClose) continue;
    out.push({
      idx: out.length, zone: zone, src: src, ko: def.ko, hp: def.hp, maxHp: def.hp, size: def.size,
      color: def.color, spd: def.spd, x: +x.toFixed(2), z: +z.toFixed(2), homeX: +x.toFixed(2), homeZ: +z.toFixed(2),
      tx: +x.toFixed(2), tz: +z.toFixed(2), waitT: 0.4 + rnd() * 1.8, phase: +(rnd() * TAU).toFixed(3),
      ry: +(rnd() * TAU).toFixed(3), roam: +(5 + rnd() * 4).toFixed(2)
    });
  }
  return out;
}

/* 로우폴리 몬스터 합성 지오메트리(≈150삼각형 · 회white 그레이스케일 → 인스턴스 컬러로 종족 색) */
function buildMonsterGeometry() {
  return mergeGeos([
    { geo: new THREE.DodecahedronGeometry(0.62, 0), y: 0.84, color: 0xf0f0f0 },              /* 몸통 */
    { geo: new THREE.IcosahedronGeometry(0.4, 0), y: 1.46, color: 0xffffff },                 /* 머리 */
    { geo: new THREE.BoxGeometry(0.42, 0.3, 0.2), z: 0.42, y: 0.94, color: 0xe2e2e2 },         /* 배 */
    { geo: new THREE.ConeGeometry(0.12, 0.34, 5), x: -0.28, y: 1.8, color: 0xd8d8d8 },         /* 뿔 L */
    { geo: new THREE.ConeGeometry(0.12, 0.34, 5), x: 0.28, y: 1.8, color: 0xd8d8d8 },          /* 뿔 R */
    { geo: new THREE.BoxGeometry(0.26, 0.22, 0.36), x: -0.28, z: 0.04, y: 0.11, color: 0xc2c2c2 }, /* 발 L */
    { geo: new THREE.BoxGeometry(0.26, 0.22, 0.36), x: 0.28, z: 0.04, y: 0.11, color: 0xc2c2c2 },  /* 발 R */
    { geo: new THREE.BoxGeometry(0.18, 0.52, 0.18), x: -0.68, y: 0.9, color: 0xd2d2d2 },       /* 팔 L */
    { geo: new THREE.BoxGeometry(0.18, 0.52, 0.18), x: 0.68, y: 0.9, color: 0xd2d2d2 }         /* 팔 R */
  ]);
}

function groundAt(zone, x, z) {
  if (zone === 'snow') return (typeof snowHeightAt === 'function' ? snowHeightAt(x, z) : 0);
  return ruinsHeightAt(x, z);
}

/* 몹 인스턴스 메시 생성 — 각 구역 1콜 */
function buildMobMesh(zone, low) {
  var defs = planMobs(zone, { low: low });
  if (!defs.length || !THREE) return null;
  var geo = buildMonsterGeometry();
  var mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.0, flatShading: true, envMapIntensity: 0.35, emissive: 0x1a1006, emissiveIntensity: 0.14 });
  var mesh = new THREE.InstancedMesh(geo, mat, defs.length);
  mesh.name = 'v174' + zone + '_mobs';
  mesh.frustumCulled = false;
  mesh.castShadow = false; mesh.receiveShadow = false;
  try { if (THREE.DynamicDrawUsage && mesh.instanceMatrix && mesh.instanceMatrix.setUsage) mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } catch (e) {}
  var mobsList = [], dummy = new THREE.Object3D(), col = new THREE.Color();
  for (var i = 0; i < defs.length; i++) {
    var d = defs[i];
    var m = {
      id: zone + '-mob-' + i, idx: i, zone: zone, src: d.src, ko: d.ko, name: d.ko,
      hp: d.hp, maxHp: d.maxHp, x: d.x, z: d.z, y: groundAt(zone, d.x, d.z),
      homeX: d.homeX, homeZ: d.homeZ, tx: d.tx, tz: d.tz, waitT: d.waitT, phase: d.phase, ry: d.ry, roam: d.roam,
      size: d.size, spd: d.spd, color: d.color,
      active: true, dying: false, dieT: 0, tamed: false, _v173Tamed: false
    };
    mobsList.push(m);
    dummy.position.set(m.x, m.y, m.z); dummy.rotation.set(0, m.ry, 0); dummy.scale.setScalar(m.size);
    dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    col.setHex(d.color); try { if (col.convertSRGBToLinear) col.convertSRGBToLinear(); } catch (er) {}
    if (mesh.setColorAt) mesh.setColorAt(i, col);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return { zone: zone, mesh: mesh, mobs: mobsList, low: low };
}

/* ================================================================ 8) 고대 유적 빌드 (Lazy · 1회) */
function isLowSpec() {
  try { return (W.quality === 'low' || W.quality === 'ultra' || W.lowFps === true || (W.particleScale != null && W.particleScale <= 0.5)); } catch (e) { return false; }
}

function buildRuinsZone(scene, Fd) {
  if (builtRuins) return builtRuins;
  if (!THREE) return null;
  scene = scene || (W.field && W.field.scene);
  Fd = Fd || W.field;
  if (!scene) return null;
  var p = RUINS_PALETTE;
  var low = isLowSpec();
  var plan = planRuins({ low: low });
  var group = new THREE.Group();
  group.name = 'v174Zone-ruins';
  group.visible = false;

  /* ---- ① 스카이 돔 ---- */
  var sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), buildSkyMaterial(p));
  sky.name = 'v174r_sky'; sky.frustumCulled = false; sky.renderOrder = -2;
  group.add(sky);

  /* ---- ② 지형 원반 r=250m (모래 언덕 · 외곽 절벽) ---- */
  var segs = low ? 48 : 64, rings = low ? 36 : 46;
  var terrainGeo = buildTerrainGeometry(rings, segs, RUINS.OUT_R, ruinsHeightAt);
  var terrain = new THREE.Mesh(terrainGeo, new THREE.MeshStandardMaterial({ color: 0xd9b47a, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.32 }));
  terrain.name = 'v174r_terrain'; terrain.frustumCulled = false; terrain.receiveShadow = true;
  group.add(terrain);

  /* ---- ③ 신전 광장 (원형 광장 + 3단 계단 + 룬 인레이) ---- */
  var plaza = new THREE.Mesh(buildPlazaGeometry(), stoneMat());
  plaza.name = 'v174r_plaza'; plaza.frustumCulled = false; plaza.receiveShadow = true;
  group.add(plaza);

  /* ---- 공용 인스턴스 배치 헬퍼 ---- */
  var dummy = new THREE.Object3D(), col = new THREE.Color();
  function placeInstanced(geo, mat, list, opts) {
    opts = opts || {};
    if (!list.length) return null;
    var mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.name = opts.name || 'v174r_inst';
    mesh.frustumCulled = false;
    mesh.castShadow = !!opts.cast; mesh.receiveShadow = !!opts.receive;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      dummy.position.set(it.x, (it.y || 0), it.z);
      if (opts.mode === 'pillar') {
        dummy.rotation.set(it.tilt || 0, it.ry || 0, (it.tilt || 0) * 0.7);
        dummy.scale.set(it.s, it.h, it.s);
      } else if (opts.mode === 'arch') {
        dummy.rotation.set(0, it.ry || 0, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
      } else if (opts.mode === 'rune') {
        dummy.rotation.set(0, it.ry || 0, 0);
        dummy.scale.set(it.s, it.h, it.s);
      } else if (opts.mode === 'rubble') {
        dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
        var rs = it.s || 1; dummy.scale.set(rs, rs * 0.8, rs);
      } else {
        dummy.rotation.set(0, it.ry || 0, 0);
        var us = it.s || 1; dummy.scale.set(us, us, us);
      }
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

  /* ---- ④ 부러진 거대 석조 기둥 (InstancedMesh 1콜 · 이끼 톤) ---- */
  var pillars = placeInstanced(buildPillarGeometry(), stoneMat(), plan.pillars, {
    name: 'v174r_pillars', cast: true, mode: 'pillar', colors: [0xfff4e2, 0xf1e0c0, 0xe6efd4, 0xffe8c8]
  });

  /* ---- ⑤ 기둥 잔해 (InstancedMesh 1콜 · v181: 버텍스 컬러 사암 파편 지오메트리) ---- */
  var rubble = placeInstanced(buildRubbleGeometry(), stoneMat(), plan.rubble, {
    name: 'v174r_rubble', mode: 'rubble', colors: [0xd9bb8c, 0xc7a878, 0x8fa060]
  });

  /* ---- ⑥ 고대 아치 게이트 (InstancedMesh 1콜) ---- */
  var arches = placeInstanced(buildArchGeometry(), stoneMat(), plan.arches, {
    name: 'v174r_arches', cast: true, mode: 'arch', colors: [0xfff0d8, 0xe9d5b0]
  });

  /* ---- ⑦ 제단 룬 기단 (병합 1콜) ---- */
  var altar = new THREE.Mesh(buildAltarGeometry(), stoneMat());
  altar.name = 'v174r_altar'; altar.frustumCulled = false; altar.castShadow = true; altar.receiveShadow = true;
  altar.position.set(0, 0.64, 0);
  group.add(altar);

  /* ---- ⑧ 룬 석비 (InstancedMesh 1콜) ---- */
  var runes = placeInstanced(buildRuneGeometry(), stoneMat(), plan.runes, {
    name: 'v174r_runes', cast: true, mode: 'rune', colors: [0xfff2d8, 0xe8d2a6]
  });

  /* ---- ⑧-b v181(44695): 쓰러진 기둥 마디(드럼) (InstancedMesh 1콜) ---- */
  var drums = placeInstanced(buildDrumGeometry(), stoneMat(), plan.drums, {
    name: 'v174r_drums', mode: 'rubble', colors: [0xfff0d8, 0xefdcc0, 0xe2d2b0]
  });

  /* ---- ⑧-c v181(44695): 오벨리스크 (InstancedMesh 1콜) ---- */
  var obelisks = placeInstanced(buildObeliskGeometry(), stoneMat(), plan.obelisks, {
    name: 'v174r_obelisks', cast: true, mode: 'rune', colors: [0xfff0d0, 0xf2dcae]
  });

  /* ---- ⑧-d v181(44695): 이끼/사암 바위 군락 (InstancedMesh 1콜) ---- */
  var rocks = placeInstanced(buildRockGeometry(), stoneMat(), plan.rocks, {
    name: 'v174r_rocks', mode: 'uniform', colors: [0xffffff, 0xf0e2c8, 0xe4ddc4]
  });

  /* ---- ⑧-e v181(44695): 계단식 돌바닥 타일 (InstancedMesh 1콜 · 신전 대로) ---- */
  var tiles = placeInstanced(buildTileGeometry(), stoneMat(), plan.tiles, {
    name: 'v174r_tiles', receive: true, mode: 'uniform', colors: [0xffffff, 0xf3e3c2, 0xe6d2ac]
  });

  /* ---- ⑧-f v181(44695): 마른 관목·사막 풀 (InstancedMesh 1콜) ---- */
  var shrubs = placeInstanced(buildShrubGeometry(), stoneMat(), plan.shrubs, {
    name: 'v174r_shrubs', mode: 'uniform', colors: [0xffffff, 0xe9e0c0, 0xd9d0a8]
  });

  /* ---- ⑧-g v181(44695): 빛나는 룬 포인트 — 시안/골드 (InstancedMesh 1콜 · 발광) ---- */
  var glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, fog: false });
  var glow = placeInstanced(new THREE.OctahedronGeometry(0.24, 0), glowMat, plan.glow, {
    name: 'v174r_glow', mode: 'uniform', colors: [0x8ff2ff, 0xffe08a]
  });

  /* ---- ⑨ 사막/황혼 빛 먼지 입자 (InstancedMesh 1콜 · 160 · 플레이어 주변 랩) ---- */
  var DU_N = plan.counts.dust;
  var dustMat = new THREE.MeshBasicMaterial({ color: 0xffe0a8, transparent: true, opacity: 0.58, depthWrite: false });
  var dustMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.075, 0), dustMat, DU_N);
  dustMesh.name = 'v174r_dust'; dustMesh.frustumCulled = false;
  try { if (THREE.DynamicDrawUsage && dustMesh.instanceMatrix && dustMesh.instanceMatrix.setUsage) dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } catch (e) {}
  var dustData = [];
  var drnd = mulberry32(0x174D0571);
  for (var di = 0; di < DU_N; di++) {
    dustData.push({ x: (drnd() * 2 - 1) * 15, y: 0.4 + drnd() * 9.5, z: (drnd() * 2 - 1) * 15, sp: 0.5 + drnd() * 0.9, s: 0.7 + drnd() * 1.5, ph: drnd() * TAU, ry: drnd() * TAU });
  }
  for (var dj = 0; dj < DU_N; dj++) {
    var q0 = dustData[dj]; dummy.position.set(q0.x, q0.y, q0.z); dummy.rotation.set(0, q0.ry, 0); dummy.scale.set(q0.s, q0.s, q0.s); dummy.updateMatrix(); dustMesh.setMatrixAt(dj, dummy.matrix);
  }
  dustMesh.instanceMatrix.needsUpdate = true;
  group.add(dustMesh);

  /* ---- ⑩ 마을 귀환 포탈 (기단 1 + 링 1 + 문 1) ---- */
  var pvGrp = new THREE.Group(); pvGrp.name = 'v174r_portalVillage'; pvGrp.position.set(RUINS.PORTAL.x, 0, RUINS.PORTAL.z);
  var pvBase = new THREE.Mesh(buildPortalBaseGeometry('village'), stoneMat()); pvBase.name = 'v174r_portalVillageBase'; pvBase.castShadow = true; pvBase.receiveShadow = true; pvBase.frustumCulled = false; pvGrp.add(pvBase);
  var pvRing = buildPortalRing('village'); pvRing.position.y = 3.6; pvRing.name = 'v174r_portalVillageRing'; pvRing.frustumCulled = false; pvGrp.add(pvRing);
  var pvDisc = buildPortalDisc('village'); pvDisc.position.set(0, 3.6, 0.02); pvDisc.name = 'v174r_portalVillageDisc'; pvDisc.frustumCulled = false; pvGrp.add(pvDisc);
  group.add(pvGrp);

  /* ---- ⑪ 고대 던전 진입 포탈 (기단 1 + 링 1 + 문 1) ---- */
  var pdGrp = new THREE.Group(); pdGrp.name = 'v174r_portalDungeon'; pdGrp.position.set(RUINS.DUNGEON.x, 0, RUINS.DUNGEON.z);
  var pdBase = new THREE.Mesh(buildPortalBaseGeometry('dungeon'), stoneMat()); pdBase.name = 'v174r_portalDungeonBase'; pdBase.castShadow = true; pdBase.receiveShadow = true; pdBase.frustumCulled = false; pdGrp.add(pdBase);
  var pdRing = buildPortalRing('dungeon'); pdRing.position.y = 3.6; pdRing.name = 'v174r_portalDungeonRing'; pdRing.frustumCulled = false; pdGrp.add(pdRing);
  var pdDisc = buildPortalDisc('dungeon'); pdDisc.position.set(0, 3.6, 0.02); pdDisc.name = 'v174r_portalDungeonDisc'; pdDisc.frustumCulled = false; pdGrp.add(pdDisc);
  group.add(pdGrp);

  /* ---- ⑫ 구역 몬스터 (InstancedMesh 1콜 · ≤8마리) ---- */
  var mobPack = buildMobMesh('ruins', low);
  if (mobPack) { mobPack.mesh.name = 'v174ruins_mobs'; group.add(mobPack.mesh); }

  scene.add(group);

  /* ---- 통계 ---- */
  var meshes = 0, instN = 0, instances = 0, shadowCasters = 0, tris = 0;
  group.traverse(function (o) {
    if (!o.isMesh) return;
    meshes++;
    if (o.castShadow) shadowCasters++;
    var cnt = o.isInstancedMesh ? o.count : 1;
    if (o.isInstancedMesh) { instN++; instances += o.count; }
    try { var g2 = o.geometry; var t3 = g2.index ? g2.index.count / 3 : g2.attributes.position.count / 3; tris += Math.round(t3 * cnt); } catch (e) {}
  });

  var b = {
    zone: 'ruins', group: group, palette: p, low: low, plan: plan,
    fog: new THREE.FogExp2(p.fog, p.fogDensity),
    sky: sky, terrain: terrain, plaza: plaza, pillars: pillars, rubble: rubble, arches: arches, altar: altar, runes: runes,
    drums: drums, obelisks: obelisks, rocks: rocks, tiles: tiles, shrubs: shrubs, glow: glow,
    dust: { mesh: dustMesh, data: dustData, t: 0, windX: 1.25, windZ: -0.65 },
    portalVillage: { grp: pvGrp, ring: pvRing, disc: pvDisc, x: RUINS.PORTAL.x, z: RUINS.PORTAL.z },
    portalDungeon: { grp: pdGrp, ring: pdRing, disc: pdDisc, x: RUINS.DUNGEON.x, z: RUINS.DUNGEON.z },
    mobPack: mobPack,
    stats: {
      zone: 'ruins', ko: ZONE_OBJ ? ZONE_OBJ.ko : '고대 유적', radius: RUINS.R, playRadius: RUINS.PLAY_R, plazaRadius: RUINS.PLAZA_R, terrainOutRadius: RUINS.OUT_R,
      low: low, drawCalls: meshes, meshes: meshes, instancedMeshes: instN, instances: instances,
      shadowCasters: shadowCasters, triangles: tris,
      counts: { pillars: plan.counts.pillars, rubble: plan.counts.rubble, arches: plan.counts.arches, runes: plan.counts.runes, dust: plan.counts.dust, mobs: mobPack ? mobPack.mobs.length : 0,
        drums: plan.counts.drums, obelisks: plan.counts.obelisks, rocks: plan.counts.rocks, tiles: plan.counts.tiles, shrubs: plan.counts.shrubs, glow: plan.counts.glow },
      perMesh: { pillars: plan.counts.pillars, rubble: plan.counts.rubble, arches: plan.counts.arches, runes: plan.counts.runes, dust: plan.counts.dust, mobs: mobPack ? mobPack.mobs.length : 0,
        drums: plan.counts.drums, obelisks: plan.counts.obelisks, rocks: plan.counts.rocks, tiles: plan.counts.tiles, shrubs: plan.counts.shrubs, glow: plan.counts.glow }
    }
  };
  builtRuins = b;
  state.builds++;

  /* 몬스터 런타임 등록 */
  if (mobPack) mobs.ruins = { zone: 'ruins', mesh: mobPack.mesh, mobs: mobPack.mobs, stats: { zone: 'ruins', drawCalls: 1, instancedMeshes: 1, instances: mobPack.mobs.length, mobs: mobPack.mobs.length, low: low } };
  return b;
}

/* ================================================================ 9) 마을 스냅샷 · 가시성 */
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
function enforceRuinsVisibility(Fd, b) {
  var ch = Fd.scene.children;
  for (var i = 0; i < ch.length; i++) {
    var c = ch[i];
    if (!c) continue;
    if (isKeptChild(c, Fd, b.group)) {
      if (c === Fd.hero && Fd.hero.group) Fd.hero.group.visible = true;
      continue;
    }
    if (c.visible) c.visible = false;
  }
}

/* ================================================================ 10) 톤 · 프레임 훅 */
function applyTone(Fd, p) {
  if (!p) return;
  if (Fd.scene.fog && Fd.scene.fog.isFogExp2) { Fd.scene.fog.color.setHex(p.fog); Fd.scene.fog.density = p.fogDensity; }
  if (Fd.sun) {
    Fd.sun.color.setHex(p.sun); Fd.sun.intensity = p.sunInt;
    if (p.sunAz != null && Fd.player) {
      var el = p.sunElev != null ? p.sunElev : 0.38, az = p.sunAz, dist = 30;
      var ox = Math.cos(el) * Math.sin(az) * dist, oy = Math.sin(el) * dist, oz = Math.cos(el) * Math.cos(az) * dist;
      if (typeof W.snapShadowTarget === 'function') { try { W.snapShadowTarget(Fd.sun, Fd.player.x, Fd.player.z, ox, oy, oz); } catch (e) {} }
      else { Fd.sun.position.set(Fd.player.x + ox, oy, Fd.player.z + oz); if (Fd.sun.target) { Fd.sun.target.position.set(Fd.player.x, 0, Fd.player.z); try { if (Fd.sun.target.updateMatrixWorld) Fd.sun.target.updateMatrixWorld(); } catch (e) {} } }
    }
  }
  if (Fd.hemi) { Fd.hemi.color.setHex(p.hemiSky); Fd.hemi.groundColor.setHex(p.hemiGnd); Fd.hemi.intensity = p.hemiInt; }
  if (Fd.amb) { Fd.amb.color.setHex(p.amb); Fd.amb.intensity = p.ambInt; }
  if (W.renderer) { try { W.renderer.toneMappingExposure = p.exposure; } catch (e) {} }
}

function updateDust(b, dt, px, pz) {
  var A = b.dust, m = A.mesh; if (!m) return;
  A.t += dt;
  var arr = A.data, n = arr.length;
  var dummy = A._d || (A._d = new THREE.Object3D());
  for (var i = 0; i < n; i++) {
    var q = arr[i];
    q.x += (A.windX + Math.sin(A.t * 0.7 + q.ph) * 0.6) * dt;
    q.z += (A.windZ + Math.cos(A.t * 0.5 + q.ph) * 0.6) * dt;
    q.y += Math.sin(A.t * 1.1 + q.ph) * 0.28 * dt;
    if (q.y < 0.25) q.y = 9.9;
    var dx = q.x - px, dz = q.z - pz;
    if (dx > 15) q.x -= 30; else if (dx < -15) q.x += 30;
    if (dz > 15) q.z -= 30; else if (dz < -15) q.z += 30;
    dummy.position.set(q.x, q.y, q.z);
    dummy.rotation.set(0, q.ry + A.t * 0.4, 0);
    dummy.scale.set(q.s, q.s, q.s);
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

/* ================================================================ 11) 몬스터 배회 AI · 테이밍 · 처치 */
function mobsOf(zone) {
  var pack = mobs[zone];
  return (pack && pack.mobs) ? pack.mobs : [];
}
function respawnMobs(zone) {
  var list = mobsOf(zone);
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (m.tamed || m._v173Tamed) { m.tamed = true; m.active = false; continue; }
    if (!m.active || m.dying) { m.active = true; m.dying = false; m.dieT = 0; m.hp = m.maxHp; m.x = m.homeX; m.z = m.homeZ; m.tx = m.homeX; m.tz = m.homeZ; }
  }
  if (zone === 'ruins' && mobs.ruins) updateMobs('ruins', 0.0001, 0, 0);
  if (zone === 'snow' && mobs.snow) updateMobs('snow', 0.0001, 0, 0);
}
function updateMobs(zone, dt, px, pz) {
  var pack = mobs[zone]; if (!pack || !pack.mesh) return;
  var list = pack.mobs, mesh = pack.mesh, n = list.length;
  var dummy = pack._d || (pack._d = new THREE.Object3D());
  var t = (state.frames + state.enters) * 0.016;
  for (var i = 0; i < n; i++) {
    var m = list[i];
    if (m._v173Tamed && !m.tamed) { m.tamed = true; m.active = false; }
    if (m.dying) {
      m.dieT += dt;
      var k = clamp(1 - m.dieT / 0.7, 0, 1);
      m.y = groundAt(zone, m.x, m.z);
      dummy.position.set(m.x, m.y + (1 - k) * 1.3, m.z);
      dummy.rotation.set(0, m.ry, 0);
      dummy.scale.setScalar(Math.max(0.001, m.size * k));
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      if (m.dieT >= 0.7) { m.dying = false; m.active = false; m.dead = true; }
      continue;
    }
    if (!m.active || m.tamed) {
      dummy.position.set(m.x, -50, m.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.0001);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      continue;
    }
    /* 배회: 목표점까지 이동 → 도착하면 잠시 쉬고 새 목표 */
    m.waitT -= dt;
    var dxT = m.tx - m.x, dzT = m.tz - m.z, dT = Math.hypot(dxT, dzT);
    if (m.waitT <= 0 || dT < 0.3) {
      if (dT < 0.3) { m.waitT = 1.4 + ((i * 0.37 + t * 0.11) % 2.2); }
      var ang = (m.phase + i * 1.7 + Math.floor(t * 3 + i) * 0.9) % TAU;
      var dist = 2 + ((i * 1.3 + m.phase) % m.roam);
      var nx = m.homeX + Math.cos(ang) * dist, nz = m.homeZ + Math.sin(ang) * dist;
      var nr = Math.hypot(nx, nz);
      if (nr < RUINS.R - 14) { m.tx = nx; m.tz = nz; }
      if (m.waitT < 0) m.waitT = 1.2;
    } else {
      var step = Math.min(dT, m.spd * dt);
      m.x += dxT / dT * step; m.z += dzT / dT * step;
      m.ry = Math.atan2(dxT, dzT);
    }
    m.y = groundAt(zone, m.x, m.z);
    var bob = Math.sin(t * 2.2 + m.phase) * 0.1 * m.size;
    dummy.position.set(m.x, m.y + bob, m.z);
    dummy.rotation.set(0, m.ry, 0);
    dummy.scale.setScalar(m.size);
    dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function hasTameSnack() {
  try {
    var qt = questTame(); var s = (qt && typeof qt.ensureState === 'function') ? qt.ensureState() : null;
    if (s && s.materials && ((s.materials.captureSnack | 0) > 0 || (s.materials.rareSnack | 0) > 0)) return true;
    var g = D.game || {}; if ((g.snacks | 0) > 0) return true;
  } catch (e) {}
  return false;
}
function canTameNearest(zone) {
  if (!zone) zone = activeRuins ? 'ruins' : ((Z.currentZone && Z.currentZone() === 'snow') ? 'snow' : null);
  if (!zone) return null;
  var Fd = W.field, p = Fd && Fd.player; if (!p) return null;
  var qt = questTame(); if (!qt || typeof qt.canTame !== 'function') return null;
  var list = mobsOf(zone), best = null, bd = 1e9;
  var snackReady = hasTameSnack();
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (!m.active || m.dying || m._v173Tamed) continue;
    var d = Math.hypot(m.x - p.x, m.z - p.z);
    if (d > 5.2 || d >= bd) continue;
    var c = null; try { c = qt.canTame(m); } catch (e) { c = null; }
    if (!c || !c.can) {
      /* 선호 간식만 있으면 확정 포획 가능 — 포획 간식 보유 시에만 문맥 노출 */
      if (!snackReady) continue;
      var sp = (c && c.species) || null;
      if (!sp || !sp.snack) continue;
      var c2 = null; try { c2 = qt.canTame(m, { snackId: sp.snack }); } catch (e) { c2 = null; }
      if (!c2 || !c2.can) continue;
      c = c2;
    }
    bd = d; best = { mob: m, dist: +d.toFixed(2), check: c };
  }
  return best;
}
function tryTameNearest(zone, opts) {
  opts = opts || {};
  var near = canTameNearest(zone);
  if (!near) return { ok: false, reason: 'none' };
  var qt = questTame(); if (!qt || typeof qt.tryTame !== 'function') return { ok: false, reason: 'noQuestTame' };
  var sp = near.check.species || {};
  var snackId = opts.snackId || sp.snack || null;
  var res = null;
  try { res = qt.tryTame(near.mob, { snackId: snackId, rng: opts.rng, force: opts.force, free: opts.free, rareSnack: opts.rareSnack }); } catch (e) { res = { ok: false, reason: 'error' }; }
  if (res && res.reason === 'noSnack') toast('포획 간식이 부족해요 — 퀘스트·상점에서 모아 보세요', 'warn');
  if (res && res.ok) { near.mob._v173Tamed = true; near.mob.tamed = true; near.mob.active = false; state.tames++; }
  return res;
}
function defeatMob(mobOrIdx, opts) {
  opts = opts || {};
  var zone = activeRuins ? 'ruins' : ((Z.currentZone && Z.currentZone() === 'snow') ? 'snow' : null);
  var list = zone ? mobsOf(zone) : [];
  var m = null;
  if (typeof mobOrIdx === 'number') m = list[mobOrIdx] || null;
  else if (mobOrIdx && mobOrIdx.zone) m = mobOrIdx;
  else if (mobOrIdx) { for (var i = 0; i < list.length; i++) if (list[i] === mobOrIdx) { m = list[i]; break; } }
  if (!m || !m.active || m.dying || m.tamed) return { ok: false, reason: 'noMob' };
  m.hp = 0; m.dying = true; m.dieT = 0;
  state.kills++;
  var qt = questTame(); var res = null;
  try { res = (qt && typeof qt.notify === 'function') ? qt.notify('wildKill', 1, { src: m.src }) : null; } catch (e) {}
  return { ok: true, src: m.src, ko: m.ko, zone: m.zone, notify: res ? { changed: (res.changed || []).length, questId: res.questId || null } : null };
}

function notifyExplore(zone, force) {
  if (zone !== 'snow' && zone !== 'ruins') return null;
  var qt = questTame(); if (!qt || typeof qt.notify !== 'function') return null;
  try {
    if (!force) {
      var q = (typeof qt.currentQuest === 'function') ? qt.currentQuest() : null;
      if (!q || q.id !== 'q7') return null;
      var p = (typeof qt.progressOf === 'function') ? qt.progressOf('q7') : null;
      if (p && (p.explore | 0) >= 1) return null;
    }
    var res = qt.notify('explore', 1, { zone: zone });
    if (res && res.ok) state.exploreNotifies++;
    return res;
  } catch (e) { state.errors++; return null; }
}

/* ================================================================ 12) 프레임 — 고대 유적 / 설원 몹 */
function ruinsFrame(dt) {
  var Fd = W.field; if (!Fd || !Fd.scene) return;
  var b = builtRuins; if (!b) return;
  enforceRuinsVisibility(Fd, b);
  applyTone(Fd, b.palette);
  var p = Fd.player;
  if (Fd.hero && Fd.hero.group) Fd.hero.group.position.y += ruinsHeightAt(p.x, p.z);
  if (Fd.party) for (var i = 0; i < Fd.party.length; i++) { var q = Fd.party[i]; if (q && q.pet && q.pet.group) q.pet.group.position.y += ruinsHeightAt(q.x, q.z); }
  if (b.sky) b.sky.position.set(p.x, 0, p.z);
  updateDust(b, dt, p.x, p.z);
  try {
    if (b.portalVillage.ring) b.portalVillage.ring.rotation.z += dt * 0.35;
    if (b.portalVillage.disc) { b.portalVillage.disc.material.opacity = 0.28 + 0.12 * Math.sin(b.dust.t * 2.2); b.portalVillage.disc.rotation.z -= dt * 0.45; }
    if (b.portalDungeon.ring) b.portalDungeon.ring.rotation.z -= dt * 0.4;
    if (b.portalDungeon.disc) { b.portalDungeon.disc.material.opacity = 0.3 + 0.14 * Math.sin(b.dust.t * 2.7 + 1.2); b.portalDungeon.disc.rotation.z += dt * 0.55; }
  } catch (e) {}
  updateMobs('ruins', dt, p.x, p.z);
  hideVillageDom();
  /* q7 탐험 자동 판정 — 90프레임 간격 재확인 */
  if (state.frames % 90 === 45) notifyExplore('ruins', false);
  state.frames++;
}

var lastSnowEnter = -1;
function snowMobsFrame(dt) {
  var Fd = W.field; if (!Fd || !Fd.player) return;
  /* v173 내부 경로(fastTravel·WorldHub·카드 클릭)로 진입한 경우도 프레임에서 포착 */
  var zst = (typeof Z.state === 'function') ? Z.state() : null;
  var enters = zst ? (zst.enters | 0) : 0;
  if (!mobs.snow || lastSnowEnter !== enters) {
    lastSnowEnter = enters;
    ensureSnowMobs();
    if (mobs.snow) respawnMobs('snow');
    notifyExplore('snow', true);
  }
  if (mobs.snow) updateMobs('snow', dt, Fd.player.x, Fd.player.z);
  if (state.frames % 90 === 20) notifyExplore('snow', false);
}

function ensureSnowMobs() {
  if (mobs.snow) return mobs.snow;
  if (!THREE) return null;
  var Fd = W.field; if (!Fd || !Fd.scene) return null;
  var snowGroup = null;
  for (var i = 0; i < Fd.scene.children.length; i++) { var c = Fd.scene.children[i]; if (c && c.name === 'v173Zone-snow') { snowGroup = c; break; } }
  if (!snowGroup) return null;
  var pack = buildMobMesh('snow', isLowSpec());
  if (!pack) return null;
  pack.mesh.name = 'v174snow_mobs';
  snowGroup.add(pack.mesh);
  mobs.snow = { zone: 'snow', mesh: pack.mesh, mobs: pack.mobs, group: snowGroup, stats: { zone: 'snow', drawCalls: 1, instancedMeshes: 1, instances: pack.mobs.length, mobs: pack.mobs.length, low: pack.low } };
  return mobs.snow;
}

/* ================================================================ 13) 진입 / 이탈 */
function portalInfoRuins() {
  if (!activeRuins) return null;
  var Fd = W.field; if (!Fd || !Fd.player) return null;
  var p = Fd.player;
  var dV = Math.hypot(p.x - RUINS.PORTAL.x, p.z - RUINS.PORTAL.z);
  var dD = Math.hypot(p.x - RUINS.DUNGEON.x, p.z - RUINS.DUNGEON.z);
  var isD = dD < dV;
  var px = isD ? RUINS.DUNGEON.x : RUINS.PORTAL.x, pz = isD ? RUINS.DUNGEON.z : RUINS.PORTAL.z;
  var pr = isD ? RUINS.DUNGEON.ctxR : RUINS.PORTAL.ctxR;
  var d = isD ? dD : dV;
  return {
    zone: 'ruins', portal: isD ? 'dungeon' : 'village', dungeon: isD,
    x: px, z: pz, r: pr, dist: +d.toFixed(2), inRange: d <= pr,
    label: isD ? RUINS.DUNGEON.ko : RUINS.PORTAL.ko
  };
}

function broadcastZone(id, from, z) {
  try {
    if (typeof root.dispatchEvent !== 'function') return;
    var detail = { id: id, from: from, r: z ? z.r : 0, ko: z ? z.ko : '마을 광장', at: now(), source: 'v174ruins' };
    var ev = null;
    try { ev = new root.CustomEvent('cpl:zone', { detail: detail }); } catch (e) { ev = null; }
    if (!ev && root.document && root.document.createEvent) { ev = root.document.createEvent('CustomEvent'); ev.initCustomEvent('cpl:zone', false, false, detail); }
    if (ev) root.dispatchEvent(ev);
  } catch (e) {}
}

function leaveRuins(opts) {
  opts = opts || {};
  if (!activeRuins) return { ok: false, reason: 'no-active-zone' };
  var Fd = W.field;
  var prev = 'ruins';
  var prevZone = Z.getZone('ruins');
  activeRuins = false;
  var restorePos = !opts.keepPosition;
  try {
    if (savedRuins && Fd && Fd.scene) {
      if (Fd.scene.fog !== savedRuins.fog) Fd.scene.fog = savedRuins.fog;
      for (var i = 0; i < savedRuins.vis.length; i++) { var en = savedRuins.vis[i]; if (en && en.o) en.o.visible = en.v; }
      Fd.POND = savedRuins.pond;
      if (restorePos && Fd.player) {
        Fd.player.x = savedRuins.x; Fd.player.z = savedRuins.z; Fd.player.y = savedRuins.y; Fd.player.facing = savedRuins.facing;
        Fd.player.vx = 0; Fd.player.vz = 0; Fd.player.vy = 0; Fd.player.jumping = false;
        Fd.camYaw = savedRuins.camYaw; Fd.camPitch = savedRuins.camPitch; Fd.camDist = savedRuins.camDist; Fd.camTouched = savedRuins.camTouched;
        try { if (typeof W.resetFieldCameraAndBasis === 'function') W.resetFieldCameraAndBasis(); } catch (e) {}
      }
    }
  } catch (e) { state.errors++; state.lastError = String(e && e.stack || e); }
  if (builtRuins && builtRuins.group) builtRuins.group.visible = false;
  savedRuins = null;
  hideBanner();
  state.leaves++; state.lastLeaveAt = now();
  if (!opts.silent) toast('마을로 돌아왔어요', 'good');
  broadcastZone('village', prev, null);
  return { ok: true, id: 'village', from: prev, ko: prevZone ? prevZone.ko : prev, x: Fd && Fd.player ? +Fd.player.x.toFixed(2) : null, z: Fd && Fd.player ? +Fd.player.z.toFixed(2) : null };
}

function enterDungeonFromRuins() {
  var app = D.app || {};
  if (typeof app.enterDungeon === 'function') {
    try { return app.enterDungeon(); } catch (e) { state.errors++; }
  }
  if (typeof W.enterDungeon === 'function') {
    try {
      var r = W.enterDungeon();
      if (typeof app.setMode === 'function') app.setMode('dungeon');
      else app.mode = 'dungeon';
      return r;
    } catch (e) { state.errors++; }
  }
  return null;
}

function enterRuins(opts) {
  opts = opts || {};
  var z = Z.getZone('ruins');
  if (!z) return { ok: false, id: 'ruins', reason: 'unknown-zone' };
  var app = D.app || {};
  if (app.mode !== 'field') {
    try {
      if (app.mode === 'cafe' && typeof app.exitCafe === 'function') app.exitCafe(true);
      else if (app.mode === 'arena' && typeof app.exitArena === 'function') app.exitArena(true);
      else if (app.mode === 'dungeon' && typeof app.exitDungeon === 'function') app.exitDungeon(true);
      else if (app.mode === 'arcade' && typeof app.exitArcade === 'function') app.exitArcade(false);
    } catch (e) {}
  }
  if (app.mode !== 'field') return { ok: false, id: 'ruins', reason: 'not-field', mode: app.mode };
  var Fd = W.field;
  if (!Fd || !Fd.scene || !Fd.player || !THREE) return { ok: false, id: 'ruins', reason: 'no-scene' };
  if (activeRuins) {
    showBanner(z);
    return { ok: true, id: 'ruins', already: true, r: z.r, zone: z };
  }
  /* 서리 설원 등 v173 구역이 활성이면 먼저 원복 */
  if (ORIG.currentZone() ) { try { ORIG.leaveZone({ silent: true }); } catch (e) {} }
  var b = buildRuinsZone(Fd.scene, Fd);
  if (!b) return { ok: false, id: 'ruins', reason: 'build-failed' };

  savedRuins = captureVillage(Fd);
  try { Fd.POND = { x: 99999, z: 99999, r: 0.001 }; } catch (e) {}
  Fd.scene.fog = b.fog;
  b.group.visible = true;
  activeRuins = true;
  state.enters++; state.lastEnterAt = now();
  respawnMobs('ruins');

  var sp = z.spawn || RUINS.SPAWN;
  Fd.player.x = sp.x; Fd.player.z = sp.z; Fd.player.y = 0; Fd.player.vx = 0; Fd.player.vz = 0; Fd.player.vy = 0; Fd.player.facing = sp.facing; Fd.player.jumping = false;
  try { if (typeof W.resetFieldCameraAndBasis === 'function') W.resetFieldCameraAndBasis(); else if (typeof W.resetCam === 'function') W.resetCam(); } catch (e) {}
  enforceRuinsVisibility(Fd, b);
  applyTone(Fd, b.palette);
  if (Fd.hero && Fd.hero.group) Fd.hero.group.position.set(sp.x, ruinsHeightAt(sp.x, sp.z), sp.z);
  updateMobs('ruins', 0.0001, sp.x, sp.z);
  showBanner(z);
  if (!opts.silent) toast('🏛️ ' + z.ko + ' 도착! · r=' + z.r + 'm 대형 구역 — 유적 몬스터를 테이밍하고 고대 던전으로!', 'good');
  notifyExplore('ruins', true);
  broadcastZone('ruins', 'village', z);
  return { ok: true, id: 'ruins', zone: z, r: z.r, spawn: { x: sp.x, z: sp.z }, built: true, stats: JSON.parse(JSON.stringify(b.stats)) };
}

function onSnowEntered(r, opts) {
  try { var zst = (typeof Z.state === 'function') ? Z.state() : null; lastSnowEnter = zst ? (zst.enters | 0) : lastSnowEnter; } catch (e) {}
  ensureSnowMobs();
  if (mobs.snow) respawnMobs('snow');
  notifyExplore('snow', true);
}

function isRuinsId(id) {
  return id === 'ruins' || id === 'v174ruins' || id === 'v174-ruins' || id === 'v173ruins' || id === 'ancient-ruins';
}
function isSnowId(id) {
  return id === 'snow' || id === 'v173snow' || id === 'v173-snow';
}

/* ================================================================ 14) 런타임 훅 */
function wrapOnce(obj, key, flag, wrap) {
  if (!obj || typeof obj[key] !== 'function' || HOOKED[flag]) return false;
  HOOKED[flag] = true;
  var orig = obj[key];
  var wrapped = wrap(orig);
  wrapped.__v174r = true; wrapped.__v174rOrig = orig;
  obj[key] = wrapped;
  return true;
}

function hookUpdate() {
  return wrapOnce(W, 'updateField', 'update', function (orig) {
    return function (dt) {
      var r = orig.apply(this, arguments);
      try {
        if (!HOOKED.tameBadge) hookTameBadge();
        var am = (root.CPL && root.CPL.ActiveMode) || D.ActiveMode;
        if (am && typeof am.isMainWorldPaused === 'function' && am.isMainWorldPaused()) return r;
        var app = D.app || {};
        if (app.mode && app.mode !== 'field') return r;
        if (activeRuins) ruinsFrame(+dt || 0.016);
        else if (Z.currentZone && Z.currentZone() === 'snow') snowMobsFrame(+dt || 0.016);
      } catch (e) { state.errors++; state.lastError = String(e && e.stack || e); }
      return r;
    };
  });
}

function hookZoneHooks() {
  if (HOOKED.zoneHooks) return false;
  HOOKED.zoneHooks = true;
  Z.enterZone = function (id, opts) {
    if (isRuinsId(id)) return enterRuins(opts);
    if (id === 'village') { if (activeRuins) return leaveRuins(opts); return ORIG.enterZone.apply(Z, arguments); }
    var zz = null; try { zz = Z.getZone(id); } catch (e) { zz = null; }
    if (!zz || zz.playable === false) return ORIG.enterZone.apply(Z, arguments);
    if (activeRuins) { try { leaveRuins({ silent: true }); } catch (e) {} }
    var r = ORIG.enterZone.apply(Z, arguments);
    if (r && r.ok && isSnowId(id)) { try { onSnowEntered(r, opts); } catch (e) { state.errors++; } }
    return r;
  };
  Z.leaveZone = function (opts) {
    if (activeRuins) return leaveRuins(opts);
    return ORIG.leaveZone.apply(Z, arguments);
  };
  Z.currentZone = function () {
    if (activeRuins) return 'ruins';
    return ORIG.currentZone.apply(Z, arguments);
  };
  Z.portalInfo = function () {
    if (activeRuins) return portalInfoRuins();
    return ORIG.portalInfo.apply(Z, arguments);
  };
  Z.isActive = function (id) {
    if (isRuinsId(id)) return activeRuins;
    return ORIG.isActive.apply(Z, arguments);
  };
  Z.heightAt = function (x, z) {
    if (activeRuins) return ruinsHeightAt(x, z);
    return ORIG.heightAt.apply(Z, arguments);
  };
  return true;
}

function hookCanWalk() {
  return wrapOnce(W, 'canWalk', 'canWalk', function (orig) {
    return function (x, z) {
      if (activeRuins) return Math.hypot(x, z) <= RUINS.PLAY_R;
      return orig.apply(this, arguments);
    };
  });
}
function hookPushOut() {
  return wrapOnce(W, 'pushOutSolid', 'push', function (orig) {
    return function (x, z) {
      if (activeRuins) return [x, z];
      return orig.apply(this, arguments);
    };
  });
}
function hookFindContext() {
  return wrapOnce(W, 'findContext', 'find', function (orig) {
    return function () {
      var Fd = W.field;
      if (activeRuins) {
        var p = Fd && Fd.player, ctx = null;
        if (p) {
          var dV = Math.hypot(p.x - RUINS.PORTAL.x, p.z - RUINS.PORTAL.z);
          var dD = Math.hypot(p.x - RUINS.DUNGEON.x, p.z - RUINS.DUNGEON.z);
          if (dV <= RUINS.PORTAL.ctxR) ctx = { type: 'v174portal', zone: 'ruins', portal: 'village', name: RUINS.PORTAL.ko, d: dV };
          else if (dD <= RUINS.DUNGEON.ctxR) ctx = { type: 'v174portal', zone: 'ruins', portal: 'dungeon', name: RUINS.DUNGEON.ko, d: dD };
          else {
            var near = canTameNearest('ruins');
            if (near) ctx = { type: 'v174tame', zone: 'ruins', name: '테이밍 시도 · ' + near.mob.ko, d: near.dist, mob: near.mob };
          }
        }
        try { if (Fd) Fd.ctx = ctx; } catch (e) {}
        return ctx;
      }
      var r = orig.apply(this, arguments);
      if (!r && Z.currentZone && Z.currentZone() === 'snow') {
        var near2 = canTameNearest('snow');
        if (near2) {
          var c2 = { type: 'v174tame', zone: 'snow', name: '테이밍 시도 · ' + near2.mob.ko, d: near2.dist, mob: near2.mob };
          try { if (Fd) Fd.ctx = c2; } catch (e) {}
          return c2;
        }
      }
      return r;
    };
  });
}

function renderContextButton(btn, ctx, UI) {
  var txt = ctx.name;
  var key = ctx.type + ':' + txt;
  if (btn._ctxKey !== key) {
    btn._ctxKey = key; btn.setAttribute('data-type', ctx.type);
    var ic = (ctx.type === 'v174tame') ? (UI.icon ? UI.icon('paw') : '') : (UI.icon ? UI.icon('door') : '');
    btn.innerHTML = ic + '<span id="ctxLabel">' + escHtml(txt) + '</span>';
    btn.classList.remove('bounce'); void btn.offsetWidth; btn.classList.add('bounce');
  }
  btn.classList.add('show');
}
function hideContextButton(btn) { btn.classList.remove('show'); btn._ctxKey = null; }

function hookContextLabel() {
  var UI = D.UI; if (!UI || typeof UI.updateContextLabel !== 'function' || HOOKED.ctx) return false;
  HOOKED.ctx = true;
  var orig = UI.updateContextLabel;
  var wrapped = function () {
    var mode = D.app && D.app.mode;
    if (mode === 'field' && doc) {
      try {
        if (activeRuins) {
          var btn = doc.getElementById('btnContext'); if (!btn) return;
          var ctx = W.findContext ? W.findContext() : null;
          if (!ctx || (ctx.type !== 'v174portal' && ctx.type !== 'v174tame')) { hideContextButton(btn); return; }
          renderContextButton(btn, ctx, UI);
          return;
        }
        if (Z.currentZone && Z.currentZone() === 'snow') {
          var ctx2 = W.findContext ? W.findContext() : null;
          if (ctx2 && ctx2.type === 'v174tame') {
            var btn2 = doc.getElementById('btnContext'); if (!btn2) return;
            renderContextButton(btn2, ctx2, UI);
            return;
          }
        }
      } catch (e) { state.errors++; }
    }
    return orig.apply(this, arguments);
  };
  wrapped.__v174r = true; wrapped.__v174rOrig = orig;
  UI.updateContextLabel = wrapped;
  return true;
}

function hookLabels() {
  var UI = D.UI; if (!UI || typeof UI.updateLabels !== 'function' || HOOKED.labels) return false;
  HOOKED.labels = true;
  var orig = UI.updateLabels;
  var wrapped = function () {
    if (activeRuins) {
      try {
        var pe = UI._poiEls || []; for (var i = 0; i < pe.length; i++) { if (pe[i] && pe[i].el && pe[i].el.style.opacity !== '0') pe[i].el.style.opacity = '0'; }
        var we = UI._wildEls || []; for (var j = 0; j < we.length; j++) { if (we[j] && we[j].style.opacity !== '0') we[j].style.opacity = '0'; }
      } catch (e) {}
      return;
    }
    return orig.apply(this, arguments);
  };
  wrapped.__v174r = true; wrapped.__v174rOrig = orig;
  UI.updateLabels = wrapped;
  return true;
}

function hookZoneInfo() {
  var A = D.UI && D.UI.arcade; if (!A || typeof A.zoneInfo !== 'function' || HOOKED.zoneInfo) return false;
  HOOKED.zoneInfo = true;
  var orig = A.zoneInfo;
  var wrapped = function () {
    if (activeRuins) {
      var g = D.game || {}; var day = (g.daily && g.daily.day) || 1;
      var zz = Z.getZone('ruins');
      return { zone: zz.ko, id: 'ruins', day: day, phase: '황혼', text: zz.ko + ' · ' + day + '일차' };
    }
    return orig.apply(this, arguments);
  };
  wrapped.__v174r = true; wrapped.__v174rOrig = orig;
  A.zoneInfo = wrapped;
  return true;
}

function hookWildPause() {
  return wrapOnce(W, 'wildUiPaused', 'wildPause', function (orig) {
    return function () {
      if (activeRuins) return true;
      return orig.apply(this, arguments);
    };
  });
}

function hookToast() {
  var UI = D.UI; if (!UI || typeof UI.toast !== 'function' || HOOKED.toast) return false;
  HOOKED.toast = true;
  var orig = UI.toast;
  var wrapped = function (msg, tone) {
    if (activeRuins && typeof msg === 'string' && msg.indexOf('안전 구역') >= 0) return;
    return orig.apply(this, arguments);
  };
  wrapped.__v174r = true; wrapped.__v174rOrig = orig;
  UI.toast = wrapped;
  return true;
}

function hookFastTravel() {
  return wrapOnce(W, 'fastTravel', 'fast', function (orig) {
    return function (id) {
      if (isRuinsId(id)) return enterRuins({ via: 'fastTravel' });
      if (activeRuins) leaveRuins({ silent: true });
      return orig.apply(this, arguments);
    };
  });
}

function hookMinimap() {
  return wrapOnce(W, 'drawMinimap', 'mini', function (orig) {
    return function (ctx, size) {
      if (activeRuins) { drawRuinsMinimap(ctx, size); return; }
      return orig.apply(this, arguments);
    };
  });
}

function drawRuinsMinimap(ctx, size) {
  try {
    var b = builtRuins; var Fd = W.field; var p = Fd.player;
    var R = RUINS.R + 10; var s = size / (R * 2); var m = function (v) { return size / 2 + v * s; };
    ctx.clearRect(0, 0, size, size);
    ctx.save(); ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 1, 0, TAU); ctx.clip();
    ctx.fillStyle = '#8a5a36'; ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#e2c084'; ctx.beginPath(); ctx.arc(size / 2, size / 2, RUINS.R * s, 0, TAU); ctx.fill();
    /* 신전 광장 */
    ctx.fillStyle = '#c79a5c'; ctx.beginPath(); ctx.arc(m(0), m(0), RUINS.PLAZA_R * s, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = Math.max(1, 1.2 * s); ctx.stroke();
    /* 기둥 점 */
    if (b) {
      ctx.fillStyle = 'rgba(90,60,34,.8)';
      var pp = b.plan.pillars;
      for (var i = 0; i < pp.length; i++) { ctx.beginPath(); ctx.arc(m(pp[i].x), m(pp[i].z), Math.max(1.2, 2.6 * s), 0, TAU); ctx.fill(); }
    }
    /* 포탈: 마을(골드) · 던전(보라) */
    ctx.fillStyle = '#ffd76a'; ctx.strokeStyle = '#3b2a10'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(m(RUINS.PORTAL.x), m(RUINS.PORTAL.z), Math.max(3, 5 * s), 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b48cff';
    ctx.beginPath(); ctx.arc(m(RUINS.DUNGEON.x), m(RUINS.DUNGEON.z), Math.max(3, 5 * s), 0, TAU); ctx.fill(); ctx.stroke();
    /* 플레이어 점 */
    var pulse = 0.6 + 0.4 * Math.sin((Fd.t || 0) * 5);
    ctx.fillStyle = 'rgba(232,88,74,' + (0.7 + 0.3 * pulse) + ')'; ctx.beginPath(); ctx.arc(m(p.x), m(p.z), Math.max(3, 5 * s), 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(m(p.x), m(p.z), Math.max(1.2, 2 * s), 0, TAU); ctx.fill();
    ctx.restore();
  } catch (e) { state.errors++; }
}

/* ---- WorldHub · 월드 맵 카드 주입 + API 래핑 ---- */
function injectRuinsHubCard() {
  if (!doc || !doc.getElementById) return false;
  var grid = doc.getElementById('v153WhGrid'); if (!grid) return false;
  try {
    var cur = !!activeRuins;
    var ex = grid.querySelector ? grid.querySelector('[' + RUINS_ATTR + '="ruins"]') : null;
    if (ex) { if (ex.classList) ex.classList.toggle('current', cur); return true; }
    if (typeof grid.insertAdjacentHTML === 'function') grid.insertAdjacentHTML('beforeend', ruinsHubCardHTML(cur));
    return true;
  } catch (e) { return false; }
}
function hookCards() {
  var WH = root.WorldHub || D.WorldHub;
  if (!WH || typeof WH.renderCards !== 'function' || HOOKED.cards) return false;
  HOOKED.cards = true;
  var orig = WH.renderCards;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { injectRuinsHubCard(); } catch (e) {}
    return r;
  };
  wrapped.__v174r = true; wrapped.__v174rOrig = orig;
  WH.renderCards = wrapped;
  ['open', 'toggle'].forEach(function (k) {
    if (typeof WH[k] !== 'function') return;
    var o2 = WH[k];
    var w2 = function () { var r = o2.apply(this, arguments); try { injectRuinsHubCard(); } catch (e) {} return r; };
    w2.__v174r = true; w2.__v174rOrig = o2; WH[k] = w2;
  });
  return true;
}
function hookHubEnter() {
  var WH = root.WorldHub || D.WorldHub; if (!WH || typeof WH.enterWorld !== 'function' || HOOKED.hubEnter) return false;
  HOOKED.hubEnter = true;
  var orig = WH.enterWorld;
  var wrapped = function (id, opts) {
    if (isRuinsId(id)) return enterRuins(opts || {});
    if (activeRuins) leaveRuins({ silent: true });
    return orig.apply(this, arguments);
  };
  wrapped.__v174r = true; wrapped.__v174rOrig = orig;
  WH.enterWorld = wrapped;
  try { WH.go = function (id, opts) { return wrapped.call(WH, id, opts); }; } catch (e) {}
  return true;
}
function injectRuinsWorldMapCard() {
  if (!doc || !doc.getElementById) return false;
  var list = doc.getElementById('worldMapList'); if (!list) return false;
  try {
    var ex = list.querySelector ? list.querySelector('[' + RUINS_ATTR + '="ruins"]') : null;
    if (ex) { if (ex.classList) ex.classList.toggle('is-here', activeRuins); return true; }
    if (typeof list.insertAdjacentHTML === 'function') list.insertAdjacentHTML('beforeend', ruinsWorldMapCardHTML(activeRuins));
    return true;
  } catch (e) { return false; }
}
function hookWorldMapOpen() {
  var A = D.UI && D.UI.arcade; if (!A || typeof A.openWorldMap !== 'function' || HOOKED.wmOpen) return false;
  HOOKED.wmOpen = true;
  var orig = A.openWorldMap;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try { injectRuinsWorldMapCard(); } catch (e) {}
    return r;
  };
  wrapped.__v174r = true; wrapped.__v174rOrig = orig;
  A.openWorldMap = wrapped;
  return true;
}
var _hubObsTries = 0;
function observeHubModal() {
  if (!doc || !doc.getElementById || !root.MutationObserver) return false;
  var modal = doc.getElementById('v153WorldModal'); if (!modal) return false;
  if (modal.__v174rObs) return true;
  modal.__v174rObs = true;
  try {
    var mo = new root.MutationObserver(function () {
      try { if (modal.classList && modal.classList.contains('open')) injectRuinsHubCard(); } catch (e) {}
    });
    mo.observe(modal, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    if (modal.classList && modal.classList.contains('open')) injectRuinsHubCard();
    return true;
  } catch (e) { return false; }
}
function scheduleHubObserve() {
  if (observeHubModal()) return true;
  if (_hubObsTries++ >= 12) return false;
  try { setTimeout(function () { scheduleHubObserve(); }, _hubObsTries < 4 ? 120 : 600); } catch (e) {}
  return false;
}

/* ---- 테이밍 배지: QuestTame.updateTameBadge 계산 중에만 구역 몹을 pool 에 주입 ---- */
function hookTameBadge() {
  var qt = questTame(); if (!qt || typeof qt.updateTameBadge !== 'function' || HOOKED.tameBadge) return false;
  HOOKED.tameBadge = true;
  var orig = qt.updateTameBadge;
  var wrapped = function () {
    var WILD = W.wildV93;
    var pool = (WILD && Array.isArray(WILD.pool)) ? WILD.pool : null;
    var injected = [];
    try {
      var zone = activeRuins ? 'ruins' : ((Z.currentZone && Z.currentZone() === 'snow') ? 'snow' : null);
      if (zone && pool) {
        var list = mobsOf(zone);
        for (var i = 0; i < list.length; i++) { var m = list[i]; if (m.active && !m.dying && !m._v173Tamed) { pool.push(m); injected.push(m); } }
      }
      return orig.apply(this, arguments);
    } finally {
      for (var j = 0; j < injected.length; j++) {
        var idx = pool.lastIndexOf(injected[j]);
        if (idx >= 0) pool.splice(idx, 1);
      }
    }
  };
  wrapped.__v174r = true; wrapped.__v174rOrig = orig;
  qt.updateTameBadge = wrapped;
  return true;
}

/* ---- 던전 종료 훅: 고대 유적에서 던전에 다녀오면 던전 포탈 앞으로 ---- */
function hookExitDungeon() {
  var app = D.app; if (!app || typeof app.exitDungeon !== 'function' || HOOKED.exitDg) return false;
  HOOKED.exitDg = true;
  var orig = app.exitDungeon;
  var wrapped = function () {
    var r = orig.apply(this, arguments);
    try {
      if (activeRuins && W.field && W.field.player) {
        var p = W.field.player;
        p.x = RUINS.DUNGEON.x; p.z = RUINS.DUNGEON.z + 5; p.y = 0; p.facing = 0; p.vx = 0; p.vz = 0;
        try { if (typeof W.resetFieldCameraAndBasis === 'function') W.resetFieldCameraAndBasis(); } catch (e) {}
      }
    } catch (e) {}
    return r;
  };
  wrapped.__v174r = true; wrapped.__v174rOrig = orig;
  app.exitDungeon = wrapped;
  return true;
}

/* ---- 포탈·테이밍 상호작용 ---- */
function getCtx() {
  var Fd = W.field;
  try { return (W.findContext && W.findContext()) || (Fd && Fd.ctx) || null; } catch (e) { return null; }
}
function interactFromContext(e) {
  var mode = D.app && D.app.mode;
  if (mode !== 'field') return false;
  if (activeRuins) {
    var ctx = getCtx(); if (!ctx) return false;
    if (ctx.type === 'v174portal' && ctx.portal === 'village') {
      if (e && e.preventDefault) e.preventDefault(); if (e && e.stopPropagation) e.stopPropagation(); if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      leaveRuins({ via: 'portal' }); return true;
    }
    if (ctx.type === 'v174portal' && ctx.portal === 'dungeon') {
      if (e && e.preventDefault) e.preventDefault(); if (e && e.stopPropagation) e.stopPropagation(); if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      var r = enterDungeonFromRuins();
      if (r) toast('고대 던전으로 들어갑니다!', 'good');
      return true;
    }
    if (ctx.type === 'v174tame') {
      if (e && e.preventDefault) e.preventDefault(); if (e && e.stopPropagation) e.stopPropagation(); if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      tryTameNearest('ruins'); return true;
    }
    return false;
  }
  if (Z.currentZone && Z.currentZone() === 'snow') {
    var c2 = getCtx();
    if (c2 && c2.type === 'v174tame') {
      if (e && e.preventDefault) e.preventDefault(); if (e && e.stopPropagation) e.stopPropagation(); if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      tryTameNearest('snow'); return true;
    }
  }
  return false;
}

function hookEvents() {
  if (HOOKED.events || !doc || !doc.addEventListener) return false;
  HOOKED.events = true;
  /* 구역 카드 클릭 (캡처) */
  doc.addEventListener('click', function (e) {
    var t = e && e.target; if (!t || !t.closest) return;
    var card = t.closest('[' + RUINS_ATTR + ']');
    if (!card) return;
    var id = card.getAttribute(RUINS_ATTR);
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    try { var WH = root.WorldHub || D.WorldHub; if (WH && typeof WH.close === 'function') WH.close(); } catch (er) {}
    try { if (D.UI && D.UI.arcade && typeof D.UI.arcade.closeWorldMap === 'function') D.UI.arcade.closeWorldMap(); } catch (er) {}
    if (isRuinsId(id)) {
      var viaRuins = (card.closest && card.closest('#worldMapModal')) ? 'worldMap' : 'worldHub';
      if (Z && typeof Z.enterZone === 'function') Z.enterZone('ruins', { via: viaRuins });
      else enterRuins({ via: viaRuins });
    }
  }, true);
  /* WorldHub 모달 열림 직후 동기 주입 (버블) */
  doc.addEventListener('click', function () {
    try {
      var m = doc.getElementById('v153WorldModal');
      if (m && m.classList && m.classList.contains('open')) injectRuinsHubCard();
    } catch (e) {}
  }, false);
  /* 컨텍스트 버튼 pointerdown(캡처) */
  doc.addEventListener('pointerdown', function (e) {
    if (!activeRuins && !(Z.currentZone && Z.currentZone() === 'snow')) return;
    var t = e && e.target; if (!t || !t.closest) return;
    if (!t.closest('#btnContext')) return;
    interactFromContext(e);
  }, true);
  /* E 키(캡처) */
  try {
    root.addEventListener('keydown', function (e) {
      if (!activeRuins && !(Z.currentZone && Z.currentZone() === 'snow')) return;
      if (!e || (e.code !== 'KeyE' && e.key !== 'e' && e.key !== 'E')) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      interactFromContext(e);
    }, true);
  } catch (er) {}
  /* WorldHub 다른 월드 선택 시 고대 유적 자동 해제 */
  try {
    root.addEventListener('cpl:world', function (e) {
      var d = e && e.detail; if (!activeRuins || !d || d.source !== 'worldHub') return;
      if (isRuinsId(d.id)) return;
      leaveRuins({ silent: true, keepPosition: true });
    });
  } catch (er) {}
  return true;
}

/* ================================================================ 15) 설치 · 공개 API */
function install() {
  try { installCss(); } catch (e) { state.hookErrors++; }
  try { hookZoneHooks(); } catch (e) { state.hookErrors++; }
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
  try { hookCards(); } catch (e) { state.hookErrors++; }
  try { hookHubEnter(); } catch (e) { state.hookErrors++; }
  try { scheduleHubObserve(); } catch (e) { state.hookErrors++; }
  try { hookWorldMapOpen(); } catch (e) { state.hookErrors++; }
  try { hookTameBadge(); } catch (e) { state.hookErrors++; }
  try { hookExitDungeon(); } catch (e) { state.hookErrors++; }
  try { hookEvents(); } catch (e) { state.hookErrors++; }
  HOOKED.install = true;
  return state.hookErrors === 0;
}

function ruinsStats() { return builtRuins ? JSON.parse(JSON.stringify(builtRuins.stats)) : null; }
function snowMobsStats() { return mobs.snow ? { stats: JSON.parse(JSON.stringify(mobs.snow.stats)), mobs: mobs.snow.mobs.map(function (m) { return { src: m.src, ko: m.ko, hp: m.hp, maxHp: m.maxHp, active: m.active, tamed: m.tamed }; }) } : null; }
function stateInfo() {
  var z = activeRuins ? Z.getZone('ruins') : null;
  return {
    version: VERSION, name: NAME, active: activeRuins ? 'ruins' : (ORIG.currentZone() || null), activeRuins: activeRuins,
    zone: z ? z.ko : (ORIG.currentZone() === 'snow' ? '서리 설원' : null),
    radius: z ? z.r : 0,
    built: !!builtRuins, low: builtRuins ? builtRuins.low : null,
    enters: state.enters, leaves: state.leaves, builds: state.builds, frames: state.frames,
    errors: state.errors, hookErrors: state.hookErrors, lastError: state.lastError || null,
    banners: state.banners, css: state.css, exploreNotifies: state.exploreNotifies, tames: state.tames, kills: state.kills,
    mobs: { snow: mobsOf('snow').length, ruins: mobsOf('ruins').length },
    hooked: { update: HOOKED.update, canWalk: HOOKED.canWalk, push: HOOKED.push, find: HOOKED.find, ctx: HOOKED.ctx, labels: HOOKED.labels, zoneInfo: HOOKED.zoneInfo, wildPause: HOOKED.wildPause, toast: HOOKED.toast, fast: HOOKED.fast, mini: HOOKED.mini, hubEnter: HOOKED.hubEnter, cards: HOOKED.cards, wmOpen: HOOKED.wmOpen, events: HOOKED.events, exitDg: HOOKED.exitDg, tameBadge: HOOKED.tameBadge, zoneHooks: HOOKED.zoneHooks }
  };
}

var API = {
  version: VERSION, name: NAME, module: 'js/petland-v174-zones-ruins.js',
  RUINS: RUINS, RUINS_PALETTE: RUINS_PALETTE, PALETTE: RUINS_PALETTE, RUINS_ATTR: RUINS_ATTR,
  CSS_ID: CSS_ID, BANNER_ID: BANNER_ID,
  MOB_DEFS: MOB_DEFS, MOB_ROSTER: MOB_ROSTER,
  planRuins: planRuins, planMobs: planMobs,
  ruinsHeightAt: ruinsHeightAt, heightAt: ruinsHeightAt,
  buildRuinsZone: buildRuinsZone, ruinsStats: ruinsStats, snowMobsStats: snowMobsStats,
  zoneMobs: mobsOf, ruinsMobs: function () { return mobsOf('ruins'); }, snowMobs: function () { return mobsOf('snow'); },
  canTameNearest: canTameNearest, tryTameNearest: tryTameNearest, defeatMob: defeatMob, notifyExplore: notifyExplore,
  portalInfoRuins: portalInfoRuins,
  enterRuins: enterRuins, enterZone: enterRuins, leaveRuins: leaveRuins, leaveZone: leaveRuins,
  hubCardHTML: ruinsHubCardHTML, worldMapCardHTML: ruinsWorldMapCardHTML,
  installCss: installCss, install: install, state: stateInfo
};

D.ZonesRuins = API;
D.V174ZonesRuins = API;
try { root.V174ZonesRuins = API; } catch (e) {}
try { if (D.D && D.D !== D) D.D.ZonesRuins = API; } catch (e) {}
if (typeof module !== 'undefined' && module.exports) { try { module.exports = API; } catch (e) {} }

/* 즉시 설치 + DOM 준비 시 재시도(멱등) */
try { install(); } catch (e) { state.hookErrors++; }
try {
  if (doc && doc.readyState === 'loading' && doc.addEventListener) doc.addEventListener('DOMContentLoaded', function () { try { install(); } catch (e) {} });
  else if (doc) { try { install(); } catch (e) {} }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
